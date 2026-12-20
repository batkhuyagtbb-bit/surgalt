/* surgalt.mn — лабораторийн хөдөлгүүр «rfg»: хөргөлтийн технологи ба кондиционерийн систем (их сургуулийн инженерийн түвшин).
   Нийтлэг сан: хөргөлтийн бодисын шинж — Пэнг–Робинсоны куб тэгшитгэл (PR-EOS, α(T) Соаве маягийн) + идеал хийн c_p(T):
   ханасан даралт (фугитивийн тэнцэл, Ньютон), ханасан шингэн/уурын энтальпи, энтропи, эзлэхүүн, хэт халсан ба хэт критик муж h(T,p), s(T,p),
   IIR лавлах (h′(0 °C) = 200 кЖ/кг, s′(0 °C) = 1 кЖ/кг·К); R134a, R410A, R32, R290, R744, R717, R404A, R23, R407C (glide).
   Психрометр — ASHRAE Fundamentals ch.1 (Hyland–Wexler p_ws, W, h, v, t_wb, t_dp), p = 101.325·(1 − 2.25577·10⁻⁵·z)^5.2559.
   cyc  — хоёр шатлалт (флаш сав/завсрын хөргөгч), эдийн засагчтай (economizer) винт, каскад (R744/R717, R23/R404A), CO₂ транскритик;
          p–h диаграмм дээр нэг шатлалттай харьцуулалт, завсрын даралт/каскадын T/газ хөргөгчийн даралтын оновчлол;
   comp — поршент (хор зай → λ_V = 1 − c((p₂/p₁)^(1/n) − 1)), scroll, винт (суурилагдсан v_i, дутуу/илүү шахалт), η_V, η_is, гарах T,
          хүчин чадлын тохируулга (цилиндр, слайд хавхлага, VSD), AHRI 540 10 коэффициентийн муруй (хамгийн бага квадратаар), индикаторын диаграмм;
   hx   — ууршуулагч ба конденсатор: бүсчилсэн T–A профиль, ΔT_lm, UA, TXV-ийн статик/нээлтийн хэт халалт, EEV, цан ба гэсгээлт,
          агаарын хөргөлттэй конденсаторын TD, бохирдол, нууц гэмтлийн оношилгоо (8 шинж тэмдэг);
   prop — p–T ханалтын муруй, p–h, эзлэхүүний хүчин чадал, COP, T₂, GWP (IPCC AR5), ODP, ISO 817 аюулгүйн анги, glide, сонголтын даалгавар;
   vent — AHU: холилт, шүүлтүүр, хавтант/эргэдэг рекуператор (ε_s, ε_lat), хөлдөлт ба хамгаалалт, калорифер, уурын чийгшүүлэгч, VAV,
          жилийн хэмнэлт (Улаанбаатарын цагийн бин);
   hvac — 4 бүстэй барилгын 24 цагийн симуляци (2 зангилаат RC загвар, нар, хүн, гэрэл), чиллер + хөргөх цамхаг + AHU + VAV, SAT reset;
   psy  — интерактив психрометрийн диаграмм, процессууд (халаалт, хөргөлт-хатаалт ADP/BF, уур/усан чийгшүүлэлт, холилт), психрометр;
   ctrl — хүйтэн агуулахын удирдлага: термостат, pump-down, EEV-ийн PID ба MSS, конденсаторын сэнсний шатлал, гэсгээлт, LP/HP/тосны реле, гэмтэл;
   eff  — чиллерийн COP/EER, AHRI 550/590 IPLV/NPLV, ESEER, хэсэгчилсэн ачаалал, конденсаторын усны reset, чөлөөт хөргөлт, жилийн кВт·ц, TEWI.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр/материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед л зурна. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, K0 = 273.15, SQ2 = Math.SQRT2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
const money = (v) => { if (!Number.isFinite(v)) return "—"; const a = Math.abs(v), s = v < 0 ? "−" : ""; return a >= 1e9 ? s + (a / 1e9).toFixed(2) + " тэрбум" : a >= 1e6 ? s + (a / 1e6).toFixed(1) + " сая" : s + Math.round(a / 1000) + " мянга"; };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
function bisect(f, a, b, n = 60) { let fa = f(a); for (let i = 0; i < n; i++) { const m = (a + b) / 2, fm = f(m); if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
}
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
const setCol = (X, m, hex) => { if (m.userData.c !== hex) { m.userData.c = hex; m.color.copy(X.col(hex)); } };
const setEm = (X, m, hex, i) => { if (m.userData.e !== hex + i) { m.userData.e = hex + i; m.emissive.copy(X.col(hex)); m.emissiveIntensity = i; } };
// pipe(X, [[x,y,z],…], r, mat, parent) — шулуун хэсгүүдээс тогтсон хоолой (булангуудад бөмбөрцөг)
function pipe(X, pts, r, m, parent) {
  const P = parent || X.g, out = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], c = X.cyl(r, r, 1, m, { seg: 12 }); P.add(c); seg(c, a[0], a[1], a[2], b[0], b[1], b[2]); out.push(c); }
  for (let i = 1; i < pts.length - 1; i++) { const s = X.sphere(r, m, { seg: 12 }); P.add(s); s.position.set(...pts[i]); out.push(s); }
  return out;
}
// Сэнсний далбаа (n ширхэг), z тэнхлэгийг тойрон эргэнэ
function fanRotor(X, r, n, c, hub = "#1f2937") {
  const g = new T.Group(); const h = X.cyl(r * 0.18, r * 0.18, r * 0.22, hub); h.rotation.x = Math.PI / 2; h.position.z = r * 0.11; g.add(h);
  for (let i = 0; i < n; i++) { const piv = new T.Group(); piv.rotation.z = i * TAU / n; g.add(piv); const bl = X.box(r * 0.36, r * 0.8, 0.03, c); bl.position.set(0, r * 0.16, 0); bl.rotation.y = 0.45; piv.add(bl); }
  return g;
}
// Ламельтай дулаан солилцуурын текстур
function finTex(X, bag, tube = "#b87333", fin = "#c7d2de") {
  const [cv, c] = canvas(256, 64); c.fillStyle = fin; c.fillRect(0, 0, 256, 64); c.strokeStyle = "#7c8a9c"; c.lineWidth = 1.2;
  for (let i = 0; i < 256; i += 4) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.stroke(); }
  c.strokeStyle = tube; c.lineWidth = 3; for (let j = 8; j < 64; j += 16) { c.beginPath(); c.moveTo(0, j); c.lineTo(256, j); c.stroke(); }
  const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; bag.push(t); return t;
}
// Хэвтээ сав/бөмбөр (кожух-хоолойт солилцуур, ресивер): x тэнхлэгийн дагуу
function barrel(X, L, r, m, parent) {
  const g = new T.Group(); const b = X.cyl(r, r, L, m, { seg: 28 }); b.rotation.z = Math.PI / 2; b.position.x = L / 2; g.add(b);
  for (const s of [-1, 1]) { const h = X.sphere(r, m, { seg: 24 }); h.scale.set(0.35, 1, 1); h.position.x = s * L / 2; g.add(h); }
  (parent || X.g).add(g); return g;
}
// Босоо сав (дугуй таглаатай)
function tank(X, r, h, m) {
  const g = new T.Group(); g.add(X.cyl(r, r, h, m, { seg: 28 }));
  for (const y of [0, h]) { const s = X.sphere(r, m, { seg: 24 }); s.scale.y = 0.4; s.position.y = y; g.add(s); }
  return g;
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs, bg, grid, tc, over}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.2, b = o.b ?? fs * 2.4, t = o.t ?? 8, r = o.r ?? 10, pw = w - l - r, ph = h - t - b;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.1 || Math.abs(ya) * 0.1 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#0b1220"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "rgba(148,163,184,.22)"; c.font = F(fs, 600);
  const xt = o.xt || ticks(xa, xb, o.nx || 5), yt = o.yt || ticks(ya, yb, o.ny || 3), tc = o.tc || "#94a3b8";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = tc; c.fillText(o.yf ? o.yf(v) : String(v), X0 - 5, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = tc; c.fillText(o.xf ? o.xf(v) : String(v), xx, Y0 + ph + 3); }
  c.strokeStyle = "rgba(148,163,184,.6)"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#f43f5e"; c.lineWidth = 2; c.setLineDash([7, 5]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 5 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 3 : Y0 + 4 + (ln.row || 0) * fs * 0.95, { f: F(fs * 0.85, 700), c: ln.c || "#f43f5e", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top" });
  }
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#38bdf8"; c.lineWidth = s.w || 2.5; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let st = false; for (const p of s.pts) { if (!Number.isFinite(p[1]) || !Number.isFinite(p[0])) { st = false; continue; } const X1 = sx(p[0]), Y1 = sy(p[1]); if (st) c.lineTo(X1, Y1); else { c.moveTo(X1, Y1); st = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.62, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs * 0.9, 700), c: tc, a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.55, { f: F(fs * 0.9, 700), c: tc, a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// Хүснэгт маягийн мэдээллийн хайрцаг (канвас дээр)
function infoBox(c, x, y, w, L, o = {}) {
  const lh = o.lh || 28, h = L.length * lh + 14; c.fillStyle = o.bg || "rgba(15,23,42,.92)"; rr(c, x, y, w, h, 10); c.fill(); c.strokeStyle = "#334155"; c.lineWidth = 1.5; c.stroke();
  L.forEach(([a, b, cc], i) => { txt(c, a, x + 12, y + 7 + lh * (i + 0.5), { f: F(o.fs || 17, 700), c: "#94a3b8" }); txt(c, b, x + w - 12, y + 7 + lh * (i + 0.5), { f: FM(o.fs || 17, 700), c: cc || "#e2e8f0", a: "right" }); });
  return h;
}
// Манометр/заагчийн нүүр: 270° хуваарь
function gauge(X, r, bag, o = {}) {
  const g = new T.Group(), S = 256, [cv, c] = canvas(S, S), tex = ctex(cv); bag.push(tex);
  const bd = X.cyl(r * 1.08, r * 1.08, 0.12, o.rim || "#334155", { r: 0.4, m: 0.5, seg: 32 }); bd.rotation.x = Math.PI / 2; bd.position.z = -0.12; g.add(bd);
  const face = new T.Mesh(new T.CircleGeometry(r, 40), basic(X, { map: tex })); face.position.z = 0.004; g.add(face);
  const nd = new T.Group(); nd.position.z = 0.02; g.add(nd); const nb = X.box(r * 0.05, r * 0.85, 0.012, o.needle || "#dc2626"); nb.position.y = -r * 0.12; nd.add(nb);
  const cap = X.cyl(r * 0.08, r * 0.08, 0.03, "#111827"); cap.rotation.x = Math.PI / 2; cap.position.z = 0.02; g.add(cap);
  const G = { g, face, lo: 0, hi: 1, key: "",
    draw(lo, hi, unit, title, zones = []) {
      const key = [lo, hi, unit, title, JSON.stringify(zones)].join("|"); if (key === G.key) return; G.key = key; G.lo = lo; G.hi = hi;
      const cx = S / 2, cy = S / 2, r0 = S * 0.47, ang = (v) => (-225 + 270 * (v - lo) / (hi - lo)) * D2R;
      c.clearRect(0, 0, S, S); c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(cx, cy, r0, 0, TAU); c.fill();
      c.lineWidth = S * 0.03; c.strokeStyle = o.ring || "#1e3a8a"; c.beginPath(); c.arc(cx, cy, r0 - S * 0.015, 0, TAU); c.stroke();
      for (const [a, b, zc] of zones) { c.strokeStyle = zc; c.lineWidth = S * 0.04; c.beginPath(); c.arc(cx, cy, r0 * 0.83, ang(a), ang(b)); c.stroke(); }
      const tk = ticks(lo, hi, 6); c.strokeStyle = "#0f172a";
      for (const v of tk) { const a = ang(v); c.lineWidth = 2.6; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0 * 0.92, cy + Math.sin(a) * r0 * 0.92); c.lineTo(cx + Math.cos(a) * r0 * 0.76, cy + Math.sin(a) * r0 * 0.76); c.stroke();
        txt(c, String(v), cx + Math.cos(a) * r0 * 0.6, cy + Math.sin(a) * r0 * 0.6, { f: F(S * 0.07, 800), a: "center" }); }
      txt(c, unit, cx, cy + r0 * 0.32, { f: F(S * 0.065, 800), a: "center" }); if (title) txt(c, title, cx, cy + r0 * 0.55, { f: F(S * 0.055, 700), a: "center", c: "#334155" });
      tex.needsUpdate = true;
    },
    set(v) { nd.rotation.z = -(-135 + 270 * clamp((v - G.lo) / (G.hi - G.lo), -0.02, 1.02)) * D2R; } };
  return G;
}
// Урсгалын бөөмс: paths = [[[x,y,z],…],…]; path бүр өөрийн материал, хурд, харагдалттай
function flow(X, paths, bag, o = {}) {
  const geo = new T.SphereGeometry(1, 8, 6); bag.push(geo); const m4 = new T.Matrix4();
  const P = paths.map((pts) => {
    const sg = []; let L = 0; for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (l < 1e-6) continue; sg.push({ a, b, l, s0: L }); L += l; }
    const n = clamp(Math.round(L * (o.dens || 3)), 3, 90), mat = basic(X, { c: o.c || "#38bdf8" }); bag.push(mat);
    const im = new T.InstancedMesh(geo, mat, n); im.frustumCulled = false; X.g.add(im);
    return { sg, L, n, im, mat, off: 0, v: 0, on: false, r: o.r || 0.05, shown: true };
  });
  function place(p) {
    for (let j = 0; j < p.n; j++) {
      let s = (j / p.n * p.L + p.off) % p.L; if (s < 0) s += p.L; let G = p.sg[0]; for (const q of p.sg) if (q.s0 <= s) G = q; const u = (s - G.s0) / G.l, k = p.on ? p.r : 0;
      m4.makeScale(k, k, k); m4.setPosition(lerp(G.a[0], G.b[0], u), lerp(G.a[1], G.b[1], u), lerp(G.a[2], G.b[2], u)); p.im.setMatrixAt(j, m4);
    }
    p.im.instanceMatrix.needsUpdate = true;
  }
  P.forEach(place);
  return { P,
    set(i, v, hex, r) { const p = P[i]; if (!p) return; p.v = v; if (hex) setCol(X, p.mat, hex); if (r) p.r = r; const on = Math.abs(v) > 1e-4; if (on !== p.on) { p.on = on; place(p); } },
    tick(dt) { for (const p of P) { if (!p.on) continue; p.off = (p.off + p.v * dt) % p.L; place(p); } } };
}

/* ======================= хөргөлтийн бодисын шинж (Пэнг–Робинсон) ======================= */
// Tc (К), pc (кПа), ω — ацентрик хүчин зүйл, cp — идеал хийн c_p = c₀ + c₁·(T − 300) кЖ/кг·К; GWP — IPCC AR5 (100 жил)
const RD = {
  R134a: { n: "R134a", M: 102.03, Tc: 374.21, pc: 4059.3, w: 0.3268, cp: [0.853, 0.0016], gwp: 1300, odp: 0, safe: "A1", col: "#7dd3fc", tmin: -60, use: "автомашины кондиционер, чиллер, дунд температурын хөргөлт" },
  R410A: { n: "R410A", M: 72.58, Tc: 344.49, pc: 4901.2, w: 0.296, cp: [0.80, 0.0012], gwp: 1924, odp: 0, safe: "A1", col: "#f9a8d4", tmin: -60, use: "хуваагдмал кондиционер, дулааны насос (халагдаж буй)" },
  R32: { n: "R32", M: 52.02, Tc: 351.26, pc: 5782, w: 0.2769, cp: [0.822, 0.0012], gwp: 677, odp: 0, safe: "A2L", col: "#a5b4fc", tmin: -60, use: "шинэ хуваагдмал кондиционер, дулааны насос" },
  R290: { n: "R290", M: 44.1, Tc: 369.89, pc: 4251.2, w: 0.1521, cp: [1.68, 0.005], gwp: 3, odp: 0, safe: "A3", col: "#f87171", tmin: -60, use: "плагин витрин, жижиг дулааны насос (цэнэг ≤ 150 г / 500 г)" },
  R744: { n: "R744 (CO₂)", M: 44.01, Tc: 304.13, pc: 7377.3, w: 0.2239, cp: [0.846, 0.0009], gwp: 1, odp: 0, safe: "A1", col: "#94a3b8", tmin: -56, use: "супермаркетын транскритик, каскадын нам шат, халуун ус" },
  R717: { n: "R717 (NH₃)", M: 17.03, Tc: 405.4, pc: 11333, w: 0.2560, cp: [2.16, 0.0012], gwp: 0, odp: 0, safe: "B2L", col: "#e5e7eb", tmin: -70, use: "махны үйлдвэр, хөлдөөх агуулах, мөсний талбай" },
  R404A: { n: "R404A", M: 97.6, Tc: 345.27, pc: 3729, w: 0.293, cp: [0.84, 0.0015], gwp: 3943, odp: 0, safe: "A1", col: "#fb923c", tmin: -60, use: "хуучин нам температурын хөргөлт (EU-д хоригдсон)" },
  R23: { n: "R23", M: 70.01, Tc: 299.29, pc: 4832, w: 0.263, cp: [0.73, 0.0012], gwp: 12400, odp: 0, safe: "A1", col: "#cbd5e1", tmin: -95, use: "хэт нам температурын каскад (−80 °C)" },
  R407C: { n: "R407C", M: 86.2, Tc: 359.35, pc: 4632, w: 0.363, cp: [0.83, 0.0014], gwp: 1624, odp: 0, safe: "A1", col: "#a3e635", tmin: -60, glide: 7.2, use: "R22-ыг орлох (зеотроп холимог, glide ≈ 5–7 K)" },
};
const REFS = ["R134a", "R410A", "R32", "R290", "R744", "R717"];
function cubic(a2, a1, a0) {
  const q = (3 * a1 - a2 * a2) / 9, r = (9 * a2 * a1 - 27 * a0 - 2 * a2 * a2 * a2) / 54, D = q * q * q + r * r;
  if (D >= 0) { const s = Math.sqrt(D); return [Math.cbrt(r + s) + Math.cbrt(r - s) - a2 / 3]; }
  const th = Math.acos(clamp(r / Math.sqrt(-q * q * q), -1, 1)), m = 2 * Math.sqrt(-q);
  return [m * Math.cos(th / 3) - a2 / 3, m * Math.cos((th + TAU) / 3) - a2 / 3, m * Math.cos((th + 2 * TAU) / 3) - a2 / 3].sort((a, b) => a - b);
}
const RC = {};
function ref(k) {
  if (RC[k]) return RC[k];
  const d = RD[k] || RD.R134a, R = 8.314462 / d.M, Tc = d.Tc, pc = d.pc, ac = 0.45724 * R * R * Tc * Tc / pc, b = 0.0778 * R * Tc / pc, kap = 0.37464 + 1.54226 * d.w - 0.26992 * d.w * d.w;
  const aT = (Tk) => { const s = 1 + kap * (1 - Math.sqrt(Tk / Tc)); return [ac * s * s, -ac * kap * s / Math.sqrt(Tk * Tc)]; };
  const roots = (Tk, p) => { const a = aT(Tk)[0], A = a * p / (R * R * Tk * Tk), B = b * p / (R * Tk); return { A, B, Z: cubic(-(1 - B), A - 3 * B * B - 2 * B, -(A * B - B * B - B * B * B)).filter((z) => z > B + 1e-10) }; };
  const LG = (Z, B) => Math.log((Z + (1 + SQ2) * B) / (Z + (1 - SQ2) * B));
  const lnphi = (Z, A, B) => Z - 1 - Math.log(Z - B) - A / (2 * SQ2 * B) * LG(Z, B);
  const c0 = d.cp[0] - 300 * d.cp[1], c1 = d.cp[1];
  const hig = (Tk) => c0 * (Tk - K0) + c1 / 2 * (Tk * Tk - K0 * K0);
  const sig = (Tk, p) => c0 * Math.log(Tk / K0) + c1 * (Tk - K0) - R * Math.log(p / 100);
  const hraw = (Tk, Z, B) => { const [a, da] = aT(Tk); return hig(Tk) + R * Tk * (Z - 1) + (Tk * da - a) / (2 * SQ2 * b) * LG(Z, B); };
  const sraw = (Tk, p, Z, B) => { const da = aT(Tk)[1]; return sig(Tk, p) + R * Math.log(Z - B) + da / (2 * SQ2 * b) * LG(Z, B); };
  function satAt(Tk) {
    let p = pc * Math.exp(5.373 * (1 + d.w) * (1 - Tc / Tk));
    for (let i = 0; i < 200; i++) {
      const r = roots(Tk, p); if (r.Z.length < 2) { p *= r.Z[0] < 0.3 ? 0.96 : 1.04; continue; }
      const zl = r.Z[0], zv = r.Z[r.Z.length - 1], f = lnphi(zl, r.A, r.B) - lnphi(zv, r.A, r.B), st = clamp(f / Math.max(1e-6, zv - zl), -0.4, 0.4);
      p *= 1 + st; if (Math.abs(st) < 1e-10) break;
    }
    const r = roots(Tk, p), zl = r.Z[0], zv = r.Z[r.Z.length - 1]; return { p, zl, zv, B: r.B };
  }
  // ханалтын хүснэгт (T алхам ≈ 0.5–0.7 К), критик цэгээр хаана
  const N = 220, t0 = d.tmin, t1 = Tc - K0 - 0.35, dt = (t1 - t0) / (N - 1), tb = { t: [], lp: [], hf: [], hg: [], sf: [], sg: [], vg: [], vf: [] };
  for (let i = 0; i < N; i++) { const t = t0 + i * dt, Tk = t + K0, s = satAt(Tk);
    tb.t.push(t); tb.lp.push(Math.log(s.p)); tb.hf.push(hraw(Tk, s.zl, s.B)); tb.hg.push(hraw(Tk, s.zv, s.B)); tb.sf.push(sraw(Tk, s.p, s.zl, s.B)); tb.sg.push(sraw(Tk, s.p, s.zv, s.B));
    tb.vf.push(s.zl * R * Tk / s.p); tb.vg.push(s.zv * R * Tk / s.p); }
  // IIR лавлах: h′(0 °C) = 200 кЖ/кг, s′(0 °C) = 1 кЖ/кг·К
  const i0 = clamp((0 - t0) / dt, 0, N - 1.001), j0 = Math.floor(i0), u0 = i0 - j0, oh = 200 - lerp(tb.hf[j0], tb.hf[j0 + 1], u0), os = 1 - lerp(tb.sf[j0], tb.sf[j0 + 1], u0);
  for (const key of ["hf", "hg"]) tb[key] = tb[key].map((v) => v + oh); for (const key of ["sf", "sg"]) tb[key] = tb[key].map((v) => v + os);
  // критик цэг (дугуйг хаана)
  { const r = roots(Tc, pc), z = r.Z[r.Z.length - 1]; tb.hc = hraw(Tc, z, r.B) + oh; tb.sc = sraw(Tc, pc, z, r.B) + os; }
  const ip = (arr, t) => { const x = (t - t0) / dt; if (x <= 0) return arr[0] + (arr[1] - arr[0]) * x; if (x >= N - 1) return arr[N - 1]; const j = Math.floor(x); return lerp(arr[j], arr[j + 1], x - j); };
  const O = Object.assign({}, d, { key: k, R, Tcc: Tc - K0, tb, tmax: t1,
    psat: (t) => Math.exp(ip(tb.lp, Math.min(t, t1))),
    tsat(p) { const lp = Math.log(Math.max(p, 1e-3)); if (lp <= tb.lp[0]) return t0 + (lp - tb.lp[0]) / (tb.lp[1] - tb.lp[0]) * dt; if (lp >= tb.lp[N - 1]) return t1;
      let a = 0, bb = N - 1; while (bb - a > 1) { const m = (a + bb) >> 1; if (tb.lp[m] > lp) bb = m; else a = m; } return t0 + (a + (lp - tb.lp[a]) / (tb.lp[a + 1] - tb.lp[a])) * dt; },
    hf: (t) => ip(tb.hf, t), hg: (t) => ip(tb.hg, t), sf: (t) => ip(tb.sf, t), sg: (t) => ip(tb.sg, t), vg: (t) => ip(tb.vg, t), vf: (t) => ip(tb.vf, t),
    L: (t) => Math.max(0, ip(tb.hg, t) - ip(tb.hf, t)),
    // нэг фазын төлөв (T, p): {h, s, v, Z}
    st(t, p) { const Tk = t + K0, r = roots(Tk, p); let Z;
      if (r.Z.length === 1) Z = r.Z[0];
      else if (Tk < Tc) Z = p > O.psat(t) ? r.Z[0] : r.Z[r.Z.length - 1];
      else { const zl = r.Z[0], zv = r.Z[r.Z.length - 1]; Z = lnphi(zl, r.A, r.B) < lnphi(zv, r.A, r.B) ? zl : zv; }
      return { h: hraw(Tk, Z, r.B) + oh, s: sraw(Tk, p, Z, r.B) + os, v: Z * R * Tk / p, Z }; },
    pTv: (t, v) => { const Tk = t + K0, a = aT(Tk)[0]; return R * Tk / (v - b) - a / (v * v + 2 * b * v - b * b); },
    h: (t, p) => O.st(t, p).h, s: (t, p) => O.st(t, p).s, v: (t, p) => O.st(t, p).v,
    // (p, h) → {t, x} ; x < 0 — хэт хөргөсөн шингэн, x > 1 — хэт халсан уур
    tPH(p, h) { if (p < pc * 0.985) { const ts = O.tsat(p), f = O.hf(ts), gg = O.hg(ts);
        if (h >= f && h <= gg) return { t: ts, x: (h - f) / Math.max(1e-6, gg - f) };
        if (h > gg) return { t: bisect((t) => O.h(t, p) - h, ts, ts + 260, 36), x: 1.01 };
        return { t: bisect((t) => O.h(t, p) - h, t0 - 40, ts, 36), x: -0.01 }; }
      return { t: bisect((t) => O.h(t, p) - h, t0 - 40, 260, 38), x: NaN }; },
    tPS(p, s) { if (p < pc * 0.985) { const ts = O.tsat(p), f = O.sf(ts), gg = O.sg(ts);
        if (s >= f && s <= gg) return { t: ts, x: (s - f) / Math.max(1e-6, gg - f) };
        if (s > gg) return { t: bisect((t) => O.s(t, p) - s, ts, ts + 300, 36), x: 1.01 };
        return { t: bisect((t) => O.s(t, p) - s, t0 - 40, ts, 36), x: -0.01 }; }
      return { t: bisect((t) => O.s(t, p) - s, t0 - 40, 300, 38), x: NaN }; },
    // 1-р цэг (p₁, h₁)-ээс p₂ хүртэл изэнтроп шахалт → h₂ₛ
    hIs(p1, h1, p2) { const a = O.tPH(p1, h1), s1 = a.x > 0 && a.x < 1 ? lerp(O.sf(a.t), O.sg(a.t), a.x) : O.s(a.t, p1), b2 = O.tPS(p2, s1);
      return b2.x > 0 && b2.x < 1 ? lerp(O.hf(b2.t), O.hg(b2.t), b2.x) : O.h(b2.t, p2); },
    // хэт халсан уур (T₀ + SH) — h, v
    sup(te, sh) { const p = O.psat(te); if (sh < 0.05) return { h: O.hg(te), v: O.vg(te), s: O.sg(te), p }; const q = O.st(te + sh, p); return { h: q.h, v: q.v, s: q.s, p }; },
    // хурдан ойролцоо хэт халсан уур (хүснэгтээр): h ≈ h″ + c_p·SH, v ≈ v″·T₁/T₀
    supF(te, sh) { const Tk = te + K0, p = O.psat(te), cpv = (d.cp[0] + d.cp[1] * (Tk + sh / 2 - 300)) * (1 + 2.2 * p / pc); return { h: O.hg(te) + cpv * sh, v: O.vg(te) * (Tk + sh) / Tk, p }; },
    // glide (зеотроп): нэг даралтад dew − bubble, K
    glide: (t) => d.glide ? d.glide * Math.pow(clamp((Tc - K0 - t) / (Tc - K0 + 20), 0, 2), 0.35) : 0,
  });
  return (RC[k] = O);
}
// Нэг шатлалт энгийн цикл (лавлах/харьцуулалт): te, tc, SH, SC, η_is → {h1..h4, p, COP, q0, w, T2, VCC}
function cyc1(Rk, te, tc, sh = 5, sc = 3, eta = 0.7) {
  const R = typeof Rk === "string" ? ref(Rk) : Rk, pe = R.psat(te), pcd = R.psat(Math.min(tc, R.tmax)), s1 = R.sup(te, sh);
  const h1 = s1.h, h2s = R.hIs(pe, h1, pcd), h2 = h1 + (h2s - h1) / eta, h3 = sc > 0.05 ? R.h(tc - sc, pcd) : R.hf(tc), h4 = h3;
  const q0 = h1 - h4, w = h2 - h1, T2 = R.tPH(pcd, h2).t;
  return { R, te, tc, pe, pc: pcd, h1, h2, h2s, h3, h4, q0, w, COP: q0 / Math.max(1e-6, w), T2, v1: s1.v, VCC: q0 / s1.v, PR: pcd / pe, COPc: (te + K0) / Math.max(0.5, tc - te) };
}

/* ======================= психрометр (ASHRAE Fundamentals, ch.1) ======================= */
const pws = (t) => { const Tk = clamp(t, -100, 200) + K0;
  return (t >= 0 ? Math.exp(-5.8002206e3 / Tk + 1.3914993 - 4.8640239e-2 * Tk + 4.1764768e-5 * Tk * Tk - 1.4452093e-8 * Tk ** 3 + 6.5459673 * Math.log(Tk))
    : Math.exp(-5.6745359e3 / Tk + 6.3925247 - 9.677843e-3 * Tk + 6.2215701e-7 * Tk * Tk + 2.0747825e-9 * Tk ** 3 - 9.484024e-13 * Tk ** 4 + 4.1635019 * Math.log(Tk))) / 1000; }; // кПа
const patm = (z) => 101.325 * Math.pow(1 - 2.25577e-5 * z, 5.2559);
const PUB = patm(1350); // Улаанбаатар ≈ 86.1 кПа (стандарт агаар мандал)
const Wpv = (pv, p) => 0.621945 * pv / Math.max(0.05, p - pv);
const Wtr = (t, rh, p = PUB) => Wpv(clamp(rh, 0, 1) * pws(t), p);
const hTW = (t, W) => 1.006 * t + W * (2501 + 1.86 * t);
const tHW = (h, W) => (h - 2501 * W) / (1.006 + 1.86 * W);
const vTW = (t, W, p = PUB) => 0.287042 * (t + K0) * (1 + 1.607858 * W) / p;
const pvW = (W, p = PUB) => p * W / (0.621945 + W);
const rhTW = (t, W, p = PUB) => pvW(W, p) / pws(t);
const tdpW = (W, p = PUB) => { const pv = Math.max(1e-4, pvW(W, p)); return bisect((t) => pws(t) - pv, -80, 100, 50); };
const Wwb = (t, tw, p = PUB) => { const Ws = Wpv(pws(tw), p); return tw >= 0 ? ((2501 - 2.326 * tw) * Ws - 1.006 * (t - tw)) / (2501 + 1.86 * t - 4.186 * tw) : ((2830 - 0.24 * tw) * Ws - 1.006 * (t - tw)) / (2830 + 1.86 * t - 2.1 * tw); };
const twbW = (t, W, p = PUB) => bisect((tw) => Wwb(t, tw, p) - W, -60, t, 46);
const rhoAir = (t, p = PUB) => p / (0.287 * (t + K0));
const air = (t, W, p = PUB) => ({ t, W, p, rh: rhTW(t, W, p), h: hTW(t, W), v: vTW(t, W, p), tdp: tdpW(W, p), twb: twbW(t, W, p) });
// Улаанбаатарын цаг уур: сарын дундаж T (°C), харьцангуй чийгшил (%), өдрийн хэлбэлзлийн хагас далайц (K)
const UBT = [-21.3, -16.4, -7.0, 2.0, 9.6, 15.6, 18.2, 16.0, 9.5, 1.2, -9.6, -18.6], UBRH = [75, 70, 55, 42, 40, 50, 60, 63, 55, 55, 66, 74], UBA = [6, 7, 7.5, 7.5, 7.5, 7, 6, 6, 7, 7, 6, 5.5];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// 8760 цагийн нийлэг жил (сийдтэй): {t, wb, rh}
let YEAR = null;
function ubYear() {
  if (YEAR) return YEAR; const r = rng(1350), out = []; let dev = 0;
  for (let m = 0; m < 12; m++) for (let d = 0; d < MDAYS[m]; d++) { dev = 0.7 * dev + gss(r) * 2.6;
    for (let h = 0; h < 24; h++) { const t = UBT[m] + dev + UBA[m] * Math.cos(TAU * (h - 15) / 24), rh = clamp(UBRH[m] / 100 * (1 - 0.35 * Math.cos(TAU * (h - 15) / 24)), 0.12, 1), W = Wtr(t, rh);
      out.push({ t, rh, W, m }); } }
  for (const o of out) o.wb = twbW(o.t, o.W);
  return (YEAR = out);
}

/* ---------- p–h диаграмм (лог p) ---------- */
// L — [{pts:[[h, p, "шошго"?],…], c, w, dash, close}], o — {iso:[t…], title, fs, sub}
function phPlot(c, x, y, w, h, R, L, o = {}) {
  const tlo = Math.max(R.tmin, o.tlo ?? -50);
  let ha = R.hf(tlo), hb = R.hg((tlo + R.tmax) / 2), pa = R.psat(tlo), pb = R.pc;
  for (const l of L) for (const q of l.pts) { if (!Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue; ha = Math.min(ha, q[0]); hb = Math.max(hb, q[0]); pa = Math.min(pa, q[1]); pb = Math.max(pb, q[1]); }
  const dh = hb - ha; ha -= dh * 0.06; hb += dh * 0.1; const lpa = Math.log10(pa * 0.75), lpb = Math.log10(pb * 1.3);
  const yt = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].map((v) => Math.log10(v)).filter((v) => v > lpa && v < lpb);
  const fs = o.fs || 18;
  const gp = gplot(c, x, y, w, h, [], { xr: [ha, hb], yr: [lpa, lpb], fs, bg: "#0f172a", xl: "h, кЖ/кг", yl: "p, кПа (лог)", nx: 6, yt, yf: (v) => String(Math.round(10 ** v)) });
  const sx = gp.sx, sy = (p) => gp.sy(Math.log10(Math.max(1e-3, p)));
  c.save(); c.beginPath(); c.rect(gp.X0, gp.Y0, gp.pw, gp.ph); c.clip();
  // ханалтын бөмбөгөр
  c.lineWidth = 2.6; c.strokeStyle = "#e2e8f0"; c.beginPath(); const n = 48;
  for (let i = 0; i <= n; i++) { const t = lerp(tlo, R.tmax, i / n); i ? c.lineTo(sx(R.hf(t)), sy(R.psat(t))) : c.moveTo(sx(R.hf(t)), sy(R.psat(t))); }
  c.lineTo(sx(R.tb.hc), sy(R.pc)); for (let i = n; i >= 0; i--) { const t = lerp(tlo, R.tmax, i / n); c.lineTo(sx(R.hg(t)), sy(R.psat(t))); } c.stroke();
  c.fillStyle = "#fde68a"; c.beginPath(); c.arc(sx(R.tb.hc), sy(R.pc), 4, 0, TAU); c.fill();
  // изотермүүд
  for (const ti of o.iso || []) {
    const P = []; const ps = R.psat(Math.min(ti, R.tmax)), sub = ti < R.Tcc;
    for (let i = 0; i <= 40; i++) { const p = 10 ** lerp(lpa, lpb, i / 40); if (sub && i && P.length && P[P.length - 1][1] < ps && p > ps) { P.push([R.hg(ti), ps], [R.hf(ti), ps]); } if (!sub || Math.abs(p / ps - 1) > 0.01) P.push([R.h(ti, p), p]); }
    c.strokeStyle = "rgba(250,204,21,.55)"; c.lineWidth = 1.6; c.setLineDash([5, 4]); c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(sx(q[0]), sy(q[1])) : c.moveTo(sx(q[0]), sy(q[1])))); c.stroke(); c.setLineDash([]);
    const q = P[P.length - 1]; if (q) txt(c, `${ti} °C`, sx(q[0]) - 4, sy(q[1]) + 12, { f: F(fs * 0.8, 700), c: "#facc15", a: "right" });
  }
  for (const l of L) {
    c.strokeStyle = l.c || "#f87171"; c.lineWidth = l.w || 4; c.lineJoin = "round"; c.setLineDash(l.dash || []); c.beginPath();
    l.pts.forEach((q, i) => (i ? c.lineTo(sx(q[0]), sy(q[1])) : c.moveTo(sx(q[0]), sy(q[1])))); if (l.close) c.closePath(); c.stroke(); c.setLineDash([]);
    for (const q of l.pts) if (q[2]) { c.fillStyle = l.c || "#fde047"; c.beginPath(); c.arc(sx(q[0]), sy(q[1]), 6, 0, TAU); c.fill(); txt(c, q[2], sx(q[0]) + (q[3] ?? 10), sy(q[1]) + (q[4] ?? -14), { f: F(fs * 1.05, 800), c: "#fde047", a: "center", halo: "#0f172a" }); }
  }
  if (o.over) o.over(sx, sy, gp);
  c.restore();
  if (o.title) txt(c, o.title, gp.X0 + 10, gp.Y0 + 16, { f: F(fs * 1.1, 800), c: "#e2e8f0" });
  return { sx, sy, gp };
}
// Хагас герметик поршент компрессор: {g, fan, heads[]}; сорох (−1.0, 1.0, 0), шахах (0.55, 1.55, 0) — локал координат
function semiHerm(X, hex, fan) {
  const g = new T.Group(), body = X.mat(hex || "#2f4f6f", { m: 0.35, r: 0.45 }), fm = X.mat("#475569", { m: 0.5, r: 0.4 }), brass = X.mat("#b8862b", { m: 0.7, r: 0.35 });
  const mot = X.cyl(0.42, 0.42, 1.3, body, { seg: 24 }); mot.rotation.z = Math.PI / 2; mot.position.set(0, 0.55, 0); g.add(mot);
  const cap = X.sphere(0.42, body, { seg: 20 }); cap.scale.set(0.3, 1, 1); cap.position.set(-1.3, 0.55, 0); g.add(cap);
  for (let i = 0; i < 5; i++) { const r = X.cyl(0.445, 0.445, 0.05, fm, { seg: 24 }); r.rotation.z = Math.PI / 2; r.position.set(-0.2 - i * 0.22, 0.55, 0); g.add(r); }
  g.add(X.box(1.1, 1.0, 0.95, body)); g.children[g.children.length - 1].position.set(0.55, 0.02, 0);
  const heads = [];
  for (const [hx, rz] of [[0.3, 0.32], [0.8, -0.32]]) { const hd = X.box(0.42, 0.3, 0.62, fm); hd.position.set(hx, 0.98, 0); hd.rotation.z = rz; g.add(hd); heads.push(hd);
    for (let k = 0; k < 3; k++) { const f = X.box(0.44, 0.03, 0.64, fm); f.position.set(hx + Math.sin(-rz) * 0.0, 1.0 + 0.09 * k, 0); f.rotation.z = rz; g.add(f); } }
  const sv = X.box(0.22, 0.22, 0.22, brass); sv.position.set(-1.0, 0.95, 0); g.add(sv);
  const dv = X.box(0.22, 0.22, 0.22, brass); dv.position.set(0.55, 1.33, 0); g.add(dv);
  const tb = X.box(0.4, 0.34, 0.14, "#111827"); tb.position.set(-0.6, 0.4, 0.42); g.add(tb);
  for (const x of [-1.1, 0.9]) { const ft = X.box(0.22, 0.12, 1.1, "#374151"); ft.position.set(x, -0.25, 0); g.add(ft); }
  const og = X.cyl(0.07, 0.07, 0.04, "#fde68a", { e: "#a16207", ei: 0.3 }); og.rotation.x = Math.PI / 2; og.position.set(0.55, 0.3, 0.49); g.add(og);
  let fr = null; if (fan) { const fg = new T.Group(); fg.position.set(0.55, 1.65, 0); fg.rotation.x = -Math.PI / 2; g.add(fg);
    const ring = X.cyl(0.36, 0.36, 0.08, "#64748b", { open: true, seg: 24 }); ring.rotation.x = Math.PI / 2; fg.add(ring); fr = fanRotor(X, 0.34, 4, "#94a3b8"); fg.add(fr); }
  return { g, fan: fr, heads };
}
// Ламельтай ууршуулагч (агаар хөргөгч): {g, fans[], coilM}; урд тал +z, хоолойн холбоос баруун талд
function unitCooler(X, w, h, d, nf, bag, coilHex = "#dbeafe") {
  const g = new T.Group(), sh = X.mat("#e8ecf1", { r: 0.45, m: 0.2 });
  g.add(X.box(w, 0.12, d, sh)); const top = X.box(w, 0.12, d, sh); top.position.y = h - 0.12; g.add(top);
  for (const s of [-1, 1]) { const e = X.box(0.1, h, d, sh); e.position.x = s * (w / 2 - 0.05); g.add(e); }
  const ft = finTex(X, bag); ft.repeat.set(w * 1.5, h * 1.2);
  const coilM = own(X, coilHex, { map: ft, r: 0.5, m: 0.3 }); bag.push(coilM);
  const coil = X.box(w - 0.2, h - 0.24, 0.3, coilM); coil.position.set(0, 0.12, -d / 2 + 0.2); g.add(coil);
  const front = X.box(w - 0.2, h - 0.24, 0.05, sh); front.position.set(0, 0.12, d / 2 - 0.03); g.add(front);
  const fans = [], r = Math.min(h * 0.36, (w - 0.4) / nf * 0.42);
  for (let i = 0; i < nf; i++) { const fx = -w / 2 + (i + 0.5) * w / nf;
    const ring = X.cyl(r * 1.12, r * 1.12, 0.1, "#334155", { open: true, seg: 28 }); ring.rotation.x = Math.PI / 2; ring.position.set(fx, h / 2, d / 2 + 0.05); g.add(ring);
    const fr = fanRotor(X, r, 4, "#475569"); fr.position.set(fx, h / 2, d / 2 - 0.02); g.add(fr); fans.push(fr);
  }
  return { g, fans, coilM, coil };
}
// Хавтант дулаан солилцуур (кассет)
function plateHX(X, n = 12, hh = 2.2) {
  const g = new T.Group(), fr = X.mat("#475569", { m: 0.5, r: 0.4 }), pl = X.mat("#cbd5e1", { m: 0.8, r: 0.25 });
  for (const z of [-0.42, 0.42]) { const f = X.box(0.9, hh + 0.3, 0.1, fr); f.position.z = z; g.add(f); }
  for (let i = 0; i < n; i++) { const p = X.box(0.78, hh, 0.035, pl); p.position.set(0, 0.15, -0.34 + i * 0.68 / (n - 1)); g.add(p); }
  for (const y of [0.35, hh - 0.05]) for (const x of [-0.3, 0.3]) { const b = X.cyl(0.03, 0.03, 1.0, fr); b.rotation.x = Math.PI / 2; b.position.set(x, y, -0.5); g.add(b); }
  return g;
}

/* ======================= cyc — хоёр шатлалт, каскад, CO₂ цикл ======================= */
const PAIRS = { co2: ["R744", "R717"], r23: ["R23", "R404A"] };
const SYSN = { "2st": "Хоёр шатлалт · флаш сав", eco: "Эдийн засагчтай винт", cas: "Каскад", tc: "CO₂ транскритик" };
function cycSolve(P, xo) {
  const x = clamp((xo ?? P.x) / 100, 0.02, 0.98), Q0 = 100, eta = P.eta, te = P.te, tc = P.tc;
  if (P.sys === "cas") {
    const L = ref(PAIRS[P.pair][0]), H = ref(PAIRS[P.pair][1]), dT = 5;
    const tm = clamp(te + (tc - te) * x, te + 6, Math.min(L.tmax - 3 - dT / 2, tc - 8)), tcL = tm + dT / 2, teH = tm - dT / 2;
    const peL = L.psat(te), pcL = L.psat(tcL), s1 = L.sup(te, 5), L1 = s1.h, L2 = L1 + (L.hIs(peL, L1, pcL) - L1) / eta, L3 = L.hf(tcL);
    const mL = Q0 / (L1 - L3), Qcas = mL * (L2 - L3);
    const peH = H.psat(teH), pcH = H.psat(Math.min(tc, H.tmax)), s1h = H.sup(teH, 5), H1 = s1h.h, H2 = H1 + (H.hIs(peH, H1, pcH) - H1) / eta, H3 = H.hf(tc);
    const mH = Qcas / (H1 - H3), WL = mL * (L2 - L1), WH = mH * (H2 - H1), W = WL + WH;
    return { sys: "cas", R: L, R2: H, xv: tm, COP: Q0 / W, W, Q0, mL, mH, WL, WH, Qc: mH * (H2 - H3), pe: peL, pm: pcL, pm2: peH, pc: pcH, T2L: L.tPH(pcL, L2).t, T2H: H.tPH(pcH, H2).t, Vl: mL * s1.v * 3600, Vh: mH * s1h.v * 3600,
      dia: [{ R: L, L: [{ pts: [[L1, peL, "1"], [L2, pcL, "2"], [L3, pcL, "3", -12], [L3, peL, "4", -12, 18]], c: "#38bdf8", close: true }] }, { R: H, L: [{ pts: [[H1, peH, "5"], [H2, pcH, "6"], [H3, pcH, "7", -12], [H3, peH, "8", -12, 18]], c: "#f97316", close: true }] }] };
  }
  if (P.sys === "tc") {
    const R = ref("R744"), pe = R.psat(te), pg = 7500 + 5500 * x, s1 = R.sup(te, 5), h1 = s1.h, h2 = h1 + (R.hIs(pe, h1, pg) - h1) / eta, h3 = R.h(tc, pg);
    const q0 = Math.max(0, h1 - h3), m = q0 > 1 ? Q0 / q0 : NaN, W = m * (h2 - h1), x4 = R.tPH(pe, h3).x;
    return { sys: "tc", R, xv: pg / 100, COP: q0 > 1 ? q0 / (h2 - h1) : 0, W, Q0, mL: m, mH: m, pe, pm: R.psat(Math.min(5, R.tmax)), pc: pg, T2H: R.tPH(pg, h2).t, T2L: NaN, Vl: m * s1.v * 3600, Vh: NaN, x4, sub: pg < R.pc, h3,
      popt: ((2.778 - 0.0157 * te) * tc + (0.381 * te - 9.34)), dia: [{ R, iso: [tc], L: [{ pts: [[h1, pe, "1"], [h2, pg, "2"], [h3, pg, "3", -12], [h3, pe, "4", -12, 18]], c: "#22d3ee", close: true }] }] };
  }
  const R = ref(P.ref), pe = R.psat(te), pc = R.psat(Math.min(tc, R.tmax)), pm = pe * Math.pow(pc / pe, x), tm = R.tsat(pm);
  const s1 = R.sup(te, 5), h1 = s1.h, h2 = h1 + (R.hIs(pe, h1, pm) - h1) / eta, h5 = R.hf(tc);
  if (P.sys === "eco") {
    const h9 = R.hg(tm), t7 = Math.min(tm + 5, tc - 1), h7 = t7 < tc - 1.5 ? R.h(t7, pc) : h5, m = Q0 / (h1 - h7), me = m * (h5 - h7) / Math.max(1, h9 - h5);
    const hm = (m * h2 + me * h9) / (m + me), h4 = hm + (R.hIs(pm, hm, pc) - hm) / eta, W = m * (h2 - h1) + (m + me) * (h4 - hm);
    return { sys: "eco", R, xv: pm / Math.sqrt(pe * pc), tm, COP: Q0 / W, W, Q0, mL: m, mH: m + me, me, pe, pm, pc, T2L: R.tPH(pm, h2).t, T2H: R.tPH(pc, h4).t, Vl: m * s1.v * 3600, Vh: NaN, t7,
      dia: [{ R, L: [{ pts: [[h1, pe, "1"], [h2, pm, "2"], [hm, pm, "m", 0, 22], [h4, pc, "4"], [h5, pc, "5", 0, -14], [h7, pc, "7", -14], [h7, pe, "8", -12, 18]], c: "#a3e635", close: true },
        { pts: [[h5, pc], [h5, pm, "6", -14, 16], [h9, pm, "9", 0, 22], [hm, pm]], c: "#facc15", w: 3, dash: [8, 5] }] }] };
  }
  const h3 = R.hg(tm), h4 = h3 + (R.hIs(pm, h3, pc) - h3) / eta, h7 = R.hf(tm), mL = Q0 / (h1 - h7), mH = mL * (h2 - h7) / Math.max(1, h3 - h5);
  const WL = mL * (h2 - h1), WH = mH * (h4 - h3), W = WL + WH, s3v = R.vg(tm);
  return { sys: "2st", R, xv: pm / Math.sqrt(pe * pc), tm, COP: Q0 / W, W, WL, WH, Q0, mL, mH, pe, pm, pc, T2L: R.tPH(pm, h2).t, T2H: R.tPH(pc, h4).t, Vl: mL * s1.v * 3600, Vh: mH * s3v * 3600, xf: R.tPH(pm, h5).x,
    dia: [{ R, L: [{ pts: [[h1, pe, "1"], [h2, pm, "2"], [h3, pm, "3", 0, 22], [h4, pc, "4"], [h5, pc, "5", -12], [h5, pm, "6", -14, 16], [h7, pm, "7", -14], [h7, pe, "8", -12, 18]], c: "#f472b6", close: true }] }] };
}
function cycSingle(P) {
  const R = P.sys === "cas" ? ref(PAIRS[P.pair][1]) : P.sys === "tc" ? ref("R404A") : ref(P.ref), tc = P.sys === "tc" ? P.tc + 5 : P.tc;
  if (P.te < R.tmin + 1) return null; const c = cyc1(R, P.te, Math.min(tc, R.tmax - 1), 5, 0, P.eta); return c;
}
function CYC(X) {
  const p = X.p, bag = [];
  const cuM = X.mat("#c2773a", { m: 0.75, r: 0.32 }), insM = X.mat("#111827", { r: 0.85 }), steel = X.mat("#94a3b8", { m: 0.6, r: 0.35 }), brass = X.mat("#b8862b", { m: 0.7, r: 0.35 }), vesM = X.mat("#5b7a99", { m: 0.4, r: 0.4 });
  /* ---------- суурь хүрээ ---------- */
  X.add(X.box(10.6, 0.25, 4.6, "#334155", { m: 0.4 }), 0.4, 0, -0.6);
  for (const z of [-2.85, 1.65]) X.add(X.box(10.6, 0.12, 0.2, "#f59e0b"), 0.4, 0.25, z);
  /* ---------- компрессорууд ---------- */
  const C1 = semiHerm(X, "#1e40af", true), C2 = semiHerm(X, "#9f1239", false);
  X.add(C1.g, -2.0, 0.5, 0.5); X.add(C2.g, 1.6, 0.5, 0.5);
  X.tag(C1.g.children[0], "Нам шатны (booster) компрессор — p₀ → p_m"); X.tag(C2.g.children[0], "Өндөр шатны компрессор — p_m → p_к");
  /* ---------- флаш сав / хавтант ДС ---------- */
  const ft = tank(X, 0.5, 3.2, vesM); X.add(ft, -0.1, 0.55, -1.9); X.tag(ft.children[0], "Флаш сав (нээлттэй завсрын хөргөгч) — p_m даралтад шингэн ба уурыг салгана");
  const lvlG = X.add(X.cyl(0.06, 0.06, 2.6, X.glass(), { seg: 12 }), 0.48, 0.85, -1.6);
  const lvl = X.add(X.cyl(0.045, 0.045, 1, own(X, "#60a5fa", { e: "#1d4ed8", ei: 0.3 }), { seg: 10 }), 0.48, 0.85, -1.6); bag.push(lvl.material);
  X.tag(lvlG, "Түвшин заагч шил — флаш савны шингэний түвшин");
  const phx = plateHX(X, 12, 2.4); X.add(phx, -0.1, 0.4, -1.9); X.tag(phx.children[0], "Хавтант дулаан солилцуур");
  /* ---------- конденсатор, ресивер ---------- */
  const cd = barrel(X, 4.4, 0.45, X.mat("#64748b", { m: 0.5, r: 0.35 })); cd.position.set(4.6, 3.3, -2.0);
  for (const x of [3.0, 6.2]) X.add(X.box(0.12, 2.9, 0.12, steel), x, 0.25, -2.0);
  for (const [x, y] of [[3.6, 3.75], [5.6, 2.85]]) { const nz = X.cyl(0.12, 0.12, 0.3, "#0ea5e9"); X.add(nz, x, y - (y < 3 ? 0.3 : 0), -2.0); }
  X.tag(cd.children[0], "Кожух-хоолойт конденсатор (хоолойгоор хөргөх ус 30 → 35 °C)");
  const rcv = barrel(X, 3.0, 0.35, vesM); rcv.position.set(4.6, 1.0, -2.0); X.tag(rcv.children[0], "Шингэний ресивер");
  /* ---------- ууршуулагч ---------- */
  const UC = unitCooler(X, 3.0, 1.8, 1.0, 2, bag); X.add(UC.g, -5.9, 4.0, -2.4); X.tag(UC.coil, "Ууршуулагч (агаар хөргөгч) — хүйтэн агуулахын ачаалал Q₀ = 100 кВт");
  for (const x of [-7.2, -4.6]) X.add(X.box(0.12, 4.0, 0.12, steel), x, 0, -2.4);
  /* ---------- хоолой ба урсгал ---------- */
  const PTH = [
    [[-4.3, 5.0, -2.25], [-3.0, 5.0, -2.25], [-3.0, 1.75, -2.25], [-3.0, 1.75, 0.5], [-3.0, 1.45, 0.5]],
    [[-3.0, 1.75, 0.5], [-3.0, 1.75, 1.4], [0.6, 1.75, 1.4], [0.6, 1.75, 0.5], [0.6, 1.45, 0.5]],
    [[-1.45, 1.85, 0.5], [-1.45, 2.25, 0.5], [-1.45, 2.25, -1.9], [-0.6, 2.25, -1.9]],
    [[-0.1, 4.0, -1.9], [-0.1, 4.45, -1.9], [0.6, 4.45, -1.9], [0.6, 4.45, 0.5], [0.6, 1.75, 0.5]],
    [[2.15, 1.85, 0.5], [2.15, 3.95, 0.5], [2.15, 3.95, -2.0], [3.0, 3.95, -2.0], [3.0, 3.75, -2.0]],
    [[6.3, 2.85, -2.0], [6.3, 1.35, -2.0], [3.2, 1.0, -2.0], [1.4, 1.0, -2.0], [1.4, 2.8, -2.0], [0.4, 2.8, -1.95]],
    [[0.3, 0.6, -1.9], [0.3, 0.6, -3.05], [-4.6, 0.6, -3.05], [-4.6, 4.5, -3.05], [-4.6, 4.5, -2.6], [-4.4, 4.5, -2.6]],
  ];
  const PR = [0.11, 0.08, 0.06, 0.09, 0.06, 0.05, 0.06], PM = [insM, insM, cuM, cuM, cuM, cuM, insM];
  PTH.forEach((pts, i) => { if (i === 5) { pipe(X, pts.slice(0, 2), PR[i], PM[i]); pipe(X, pts.slice(2), PR[i], PM[i]); } else pipe(X, pts, PR[i], PM[i]); });
  const FL = flow(X, PTH, bag, { dens: 3.2, r: 0.065 });
  const v1 = X.add(X.box(0.26, 0.3, 0.26, brass), 1.4, 1.75, -2.0), v2 = X.add(X.box(0.26, 0.3, 0.26, brass), -4.6, 2.5, -3.05);
  X.tag(v1, "Дросселийн хавхлага V1 (p_к → p_m)"); X.tag(v2, "Дросселийн хавхлага V2 (p_m → p₀)");
  const bv = X.add(X.box(0.24, 0.24, 0.24, X.mat("#dc2626", { r: 0.4 })), -1.2, 1.63, 1.4); X.tag(bv, "Нам шатны тойрох (bypass) хавхлага — нэг компрессорын схемд нээлттэй");
  /* ---------- манометрийн самбар, HMI ---------- */
  const brd = new T.Group(); X.add(brd, 5.3, 0, 1.7); brd.add(X.box(2.9, 0.2, 0.8, "#475569")); const pnl = X.box(2.9, 3.4, 0.14, "#e2e8f0"); pnl.position.set(0, 0.2, -0.1); brd.add(pnl);
  const G = [0, 1, 2].map((i) => { const gg = gauge(X, 0.36, bag, { needle: i === 2 ? "#dc2626" : "#1d4ed8", ring: ["#1d4ed8", "#ca8a04", "#b91c1c"][i] }); gg.g.position.set(-0.9 + 0.9 * i, 2.85, 0.02); brd.add(gg.g); return gg; });
  const hmi = X.screen(2.5, 1.25, { px: 420, bg: "#04130d", fg: "#7dffb2", align: "left" }); hmi.mesh.position.set(0, 1.35, 0.0); brd.add(hmi.mesh);
  X.tag(pnl, "Манометрийн самбар: p₀ · p_m · p_к (илүүдэл, бар) ба HMI");
  const mon = X.monitor({ w: 4.4, h: 2.7 }); X.add(mon.g, -5.4, 0, 1.9); X.tag(mon.mesh, "p–h диаграмм — одоогийн цикл (тасархай — нэг шатлалт)");
  const lb = { c1: X.label("", [-2.2, 2.4, 0.9]), c2: X.label("", [1.6, 2.4, 0.9]), ft: X.label("", [-0.1, 4.9, -1.7]), cd: X.label("", [4.6, 4.2, -1.8]), ev: X.label("Ууршуулагч", [-5.9, 6.2, -2.2]) };
  /* ---------- төлөв ---------- */
  const st = { on: false, k: 0, pe: 0, pm: 0, pc: 0, drawK: "", t: 0, scrT: 0, rec: 0, opt: null };
  let S = null, S1 = null, rnd = rng(7);
  const Pm = () => ({ sys: p.sys, ref: p.ref, pair: p.pair, te: +p.te, tc: +p.tc, x: +p.x, eta: +p.eta });
  const peq = () => { const R = S.sys === "cas" ? S.R2 : S.R; return R.psat(Math.min(20, R.tmax)); };
  const xName = () => p.sys === "cas" ? "Каскадын завсрын T, °C" : p.sys === "tc" ? "Газ хөргөгчийн даралт, бар" : "p_m / √(p₀·p_к)";
  function curve() {
    const pts = []; let best = null;
    for (let x = 5; x <= 95.01; x += 5) { const s = cycSolve(Pm(), x); if (!Number.isFinite(s.COP)) continue; pts.push([+s.xv.toFixed(3), +s.COP.toFixed(3)]); if (!best || s.COP > best.COP) best = { x, xv: s.xv, COP: s.COP }; }
    X.plotSet(1, pts); st.best = best;
    const xs = pts.map((q) => q[0]); X.chartCfg({ x: xName(), xr: [Math.min(...xs), Math.max(...xs)] });
  }
  function solve() { S = cycSolve(Pm()); S1 = cycSingle(Pm()); }
  function config() {
    const s = p.sys, one = s === "eco" || s === "tc";
    C1.g.visible = !one; ft.visible = lvl.visible = lvlG.visible = s === "2st" || s === "tc"; phx.visible = !ft.visible;
    C2.g.children[0].userData.tag = s === "eco" ? "Винт компрессор (эдийн засагчийн порттой, p_m-д уур шахна)" : s === "tc" ? "CO₂ транскритик компрессор (p₀ → p_газ хөргөгч, 75–130 бар)" : s === "cas" ? `Өндөр шатны компрессор (${S.R2.n})` : "Өндөр шатны компрессор — p_m → p_к";
    C1.g.children[0].userData.tag = s === "cas" ? `Нам шатны компрессор (${S.R.n}) — каскадын бага шат` : "Нам шатны (booster) компрессор — p₀ → p_m";
    phx.children[0].userData.tag = s === "cas" ? "Каскад конденсатор-ууршуулагч: нам шатны бодис конденсацлагдаж, өндөр шатных ууршина" : "Эдийн засагч (хавтант ДС): шингэнийг хэт хөргөж, уурыг винтийн завсрын порт руу";
    ft.children[0].userData.tag = s === "tc" ? "Флаш сав (≈ 35 бар) — флаш хийг тойруулах хавхлагаар сорох руу" : "Флаш сав (нээлттэй завсрын хөргөгч) — p_m даралтад шингэн ба уурыг салгана";
    cd.children[0].userData.tag = s === "tc" ? "Газ хөргөгч — хэт критик CO₂-ыг конденсацгүйгээр хөргөнө (T₃ = гаралтын T)" : "Кожух-хоолойт конденсатор (хоолойгоор хөргөх ус)";
    setL(lb.c1, s === "cas" ? `Нам шат · ${S.R.n}` : "Нам шатны компрессор"); setL(lb.c2, s === "eco" ? "Винт + эдийн засагч" : s === "tc" ? "CO₂ компрессор" : s === "cas" ? `Өндөр шат · ${S.R2.n}` : "Өндөр шатны компрессор");
    setL(lb.ft, s === "cas" ? "Каскад ДС" : s === "eco" ? "Эдийн засагч" : "Флаш сав"); setL(lb.cd, s === "tc" ? "Газ хөргөгч" : "Конденсатор"); lb.c1.show(!one);
    const gmax = (pp) => { const b = pp / 100; return b < 8 ? 10 : b < 16 ? 20 : b < 25 ? 30 : b < 40 ? 50 : b < 80 ? 100 : 160; };
    const pc = S.pc, pmv = s === "cas" ? S.pm2 : S.pm;
    G[0].draw(-1, gmax(S.pe * 1.6), "бар", "p₀ сорох", []); G[1].draw(-1, gmax(Math.max(pmv, S.pm) * 1.4), "бар", s === "cas" ? "p_m (2 бодис)" : "p_m завсрын", []);
    G[2].draw(-1, gmax(pc * 1.25), "бар", s === "tc" ? "p газ хөргөгч" : "p_к", [[gmax(pc * 1.25) * 0.85, gmax(pc * 1.25), "#ef4444"]]);
  }
  function drawPH() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `p–h · ${SYSN[S.sys]}`, 20, 28, { f: F(26, 800), c: "#e2e8f0" });
    txt(c, `COP = ${nf(S.COP, 2)}` + (S1 ? `   (нэг шатлалт ${nf(S1.COP, 2)})` : ""), W - 20, 28, { f: F(24, 800), c: "#fde047", a: "right" });
    const two = S.dia.length > 1, w2 = two ? (W - 16) / 2 : W - 16;
    S.dia.forEach((D, i) => {
      const L = D.L.slice(); if (!two && p.single && S1 && S1.R === D.R) L.unshift({ pts: [[S1.h1, S1.pe], [S1.h2, S1.pc], [S1.h3, S1.pc], [S1.h4, S1.pe]], c: "#94a3b8", w: 2.5, dash: [9, 6], close: true });
      phPlot(c, 8 + i * w2, 48, w2, H - 56, D.R, L, { fs: two ? 15 : 18, title: D.R.n, iso: D.iso, tlo: Math.min(+p.te - 10, D.R.tmax - 40) });
    });
    if (!st.on) { c.fillStyle = "rgba(2,6,23,.55)"; c.fillRect(0, 48, W, H - 48); txt(c, "Систем зогссон — «Асаах»", W / 2, H / 2, { f: F(34, 800), c: "#fca5a5", a: "center" }); }
    mon.refresh();
  }
  function drawHMI() {
    const on = st.on, n = (v, d) => on ? nf(v * (1 + gss(rnd) * 0.003), d) : "—";
    hmi.set([`Q0 ${n(S.Q0, 0)} кВт  N ${n(S.W, 1)} кВт`, `COP ${n(S.COP, 2)}`, `ṁ ${n(S.mL, 3)}/${n(S.mH, 3)} кг/с`, `T2 ${S.sys === "tc" || S.sys === "eco" ? "" : n(S.T2L, 0) + "/"}${n(S.T2H, 0)} °C`, S.sys === "tc" ? `p_gc ${nf(S.pc / 100, 1)} бар  T3 ${p.tc}°C` : `T_m ${nf(S.sys === "cas" ? S.xv : S.tm, 1)} °C`]);
  }
  function setFlows() {
    const on = st.on, s = S.sys, k = on ? 1 : 0, sp = (m) => k * clamp(0.9 + m * 2, 0.9, 3.2);
    const cL = "#38bdf8", cS = "#60a5fa", cHot = "#ef4444", cMid = "#facc15", cLiq = "#f59e0b", cM2 = "#22d3ee";
    const A = [sp(S.mL), s === "eco" || s === "tc" ? sp(S.mL) : 0, s === "2st" || s === "cas" ? sp(S.mL) : 0, sp(s === "eco" ? (S.me || 0) : s === "tc" ? S.mL * 0.3 : S.mH), sp(S.mH), sp(S.mH), sp(S.mL)];
    const Cc = [cS, cS, s === "cas" ? "#f97316" : "#fb923c", s === "cas" ? cM2 : cMid, cHot, cLiq, s === "cas" ? "#7dd3fc" : cL];
    A.forEach((v, i) => FL.set(i, v, Cc[i]));
  }
  function record() {
    if (!st.on) { X.note("Эхлээд системийг асаана уу", true); return; }
    const e = () => 1 + gss(rnd) * 0.006;
    X.row([SYSN[S.sys], S.sys === "cas" ? `${S.R.n}/${S.R2.n}` : S.R.n, nf(+p.te, 0), nf(+p.tc, 0), S.sys === "tc" ? `${nf(S.xv, 1)} бар` : S.sys === "cas" ? `${nf(S.xv, 1)} °C` : `${nf(S.pm / 100, 2)} бар`, nf(S.W * e(), 2), nf(S.COP * e(), 3), S1 ? nf(S1.COP, 3) : "—", nf(Math.max(S.T2L || -99, S.T2H), 0)]);
    X.plot(0, +S.xv.toFixed(3), +(S.COP * e()).toFixed(3)); st.rec++; X.step(3);
  }
  function optimize() {
    curve(); const b = st.best; if (!b) return; X.setParam("x", b.x); onParam("x"); X.step(4);
    const R = S.R, pe = S.pe, pc = S.pc, geo = Math.sqrt(pe * pc);
    const tip = S.sys === "tc" ? `Liao (2000)-ийн корреляци: p_opt ≈ ${nf(S.popt, 1)} бар (T₃ = ${p.tc} °C, T₀ = ${p.te} °C).` : S.sys === "cas" ? `Каскадын T-ийг ихэвчлэн T_m ≈ (T₀ + T_к)/2 + 5…10 K орчимд сонгодог: ${nf((+p.te + +p.tc) / 2, 0)} °C.` : `Геометр дундаж √(p₀p_к) = ${nf(geo / 100, 2)} бар (T = ${nf(R.tsat(geo), 1)} °C) — оновчтой p_m нь түүнээс бага зэрэг өндөр гарна.`;
    X.result(`<b>Оновчлол (${SYSN[S.sys]}).</b> COP-ийн оргил ${nf(b.COP, 3)} — ${xName()} = ${nf(b.xv, S.sys === "2st" || S.sys === "eco" ? 2 : 1)}. ${tip} ` + (S1 ? `Нэг шатлалт циклтэй харьцуулахад ${b.COP > S1.COP ? "хэмнэлт" : "алдагдал"} ${nf(Math.abs(b.COP / S1.COP - 1) * 100, 1)} %, шахалтын T₂: ${nf(S1.T2, 0)} → ${nf(Math.max(S.T2L || -99, S.T2H), 0)} °C.` : ""));
  }
  function onParam(k) {
    solve(); config(); curve(); setFlows(); st.drawK = "";
    if (k === "sys") { X.plotSet(0, []); X.result(null); X.step(0); }
    if (k === "te" || k === "tc") X.step(5);
    if (k === "single") X.step(5);
  }
  const I = {
    title: "Хоёр шатлалт, каскад ба CO₂ транскритик хөргөлтийн цикл",
    goal: "Нам температурын (−30…−50 °C) хөргөлтөд хэрэглэдэг <b>хоёр шатлалт (флаш сав)</b>, <b>эдийн засагчтай винт</b>, <b>каскад (R744/R717, R23/R404A)</b> ба <b>CO₂ транскритик</b> циклийг p–h диаграмм дээр байгуулж, завсрын даралт/каскадын температур/газ хөргөгчийн даралтыг оновчилж, нэг шатлалт циклтэй COP, шахалтын температураар харьцуулна.",
    kit: ["Үйлдвэрийн хөргөлтийн стенд Q₀ = 100 кВт (2 хагас герметик компрессор, тойрох хавхлага)", "Флаш сав (түвшний шил) / хавтант эдийн засагч / каскадын ДС", "Кожух-хоолойт конденсатор (газ хөргөгч), ресивер", "Агаар хөргөгч ууршуулагч", "3 манометр (p₀, p_m, p_к), термопар, Кориолисын урсгал хэмжигч", "p–h диаграммын дэлгэц (Пэнг–Робинсоны шинж)"],
    theory: `<p><b>Хоёр шатлалт (нээлттэй флаш сав):</b> ṁ<sub>L</sub> = Q₀/(h₁ − h₇); флаш савны тэнцэл ṁ<sub>H</sub>(h₃ − h₆) = ṁ<sub>L</sub>(h₂ − h₇); N = ṁ<sub>L</sub>(h₂ − h₁) + ṁ<sub>H</sub>(h₄ − h₃); COP = Q₀/N. Завсрын даралтын анхны таамаг p<sub>m</sub> ≈ √(p₀·p<sub>к</sub>). Шатыг π = p<sub>к</sub>/p₀ > 8–10 эсвэл T₂ > 130…150 °C (NH₃) үед хэрэглэнэ.</p>
<p><b>Эдийн засагч (винт):</b> шингэний хэсэг ṁ<sub>e</sub>-г p<sub>m</sub> хүртэл дросселлож ДС-т ууршуулан үндсэн урсгалыг T<sub>m</sub> + 5 K хүртэл хэт хөргөнө: ṁ<sub>e</sub>(h₉ − h₆) = ṁ(h₅ − h₇); уур винтийн завсрын портоор орно (h<sub>m</sub> — холилт).</p>
<p><b>Каскад:</b> нам шат (R744/R23) нь каскад ДС-т конденсацлагдаж, өндөр шат (R717/R404A) ууршина: ṁ<sub>H</sub>(h₅ − h₈) = ṁ<sub>L</sub>(h₂ − h₃); ΔT<sub>каскад</sub> = 5 K. CO₂-ын конденсацын T &lt; T<sub>кр</sub> = 31 °C байх ёстой.</p>
<p><b>CO₂ транскритик:</b> p<sub>газ</sub> &gt; p<sub>кр</sub> = 73.8 бар үед газ хөргөгчид конденсац болохгүй — h₃ = h(T₃, p) нь даралтаас хамаарна, иймд COP(p) нь оргилтой. Liao: p<sub>opt</sub> [бар] = (2.778 − 0.0157·T₀)·T₃ + 0.381·T₀ − 9.34.</p>
<p>Шинж чанар: Пэнг–Робинсоны тэгшитгэл p = RT/(v − b) − a(T)/(v² + 2bv − b²), ханалт — фугитивийн тэнцэл, IIR лавлах h′(0 °C) = 200 кЖ/кг. Шахалт изэнтроп s₁ = s₂ₛ, h₂ = h₁ + (h₂ₛ − h₁)/η<sub>is</sub>.</p>`,
    safety: "NH₃ (B2L) — хортой, хурц үнэртэй: агааржуулалт, хийн мэдрэгч (25/150 ppm), амьсгалын хамгаалалт. CO₂ систем 90–130 бар — даралтын аюулгүйн хавхлага, зогсолтын үед даралт 57 бар (20 °C) хүрч болно. Флаш савны түвшин хэт өсвөл шингэн цохилт. Шахах хоолой 100–150 °C — халуун.",
    steps: ["Схем (хоёр шатлалт, эдийн засагч, каскад, CO₂) ба хөргөлтийн бодисыг сонгож бүрэлдэхүүнийг (компрессор, флаш сав/ДС, конденсатор, ууршуулагч) танина.",
      "«Асаах» — манометрүүд тогтворжихыг хүлээж p₀, p_m, p_к-г уншина.",
      "p–h диаграмм дээр 1…8 цэгийг тодорхойлж ṁ_L, ṁ_H, N, COP-ийг гараар шалгана.",
      "Завсрын түвшинг (x) 3–5 утгаар өөрчилж «Бүртгэх» — COP(x) графикийг байгуулна.",
      "«Оновчлох» — COP-ийн оргилыг олж √(p₀p_к) дүрэм (эсвэл Liao-ийн корреляци)-тай харьцуулна.",
      "«Нэг шатлалттай харьцуулах»-ыг асааж T₀ (−20 → −50 °C) өөрчлөхөд хоёр шатлалт/каскад хэзээ ашигтай болохыг дүгнэнэ."],
    params: [
      { k: "sys", n: "Систем", opts: [["2st", "Хоёр шатлалт — флаш сав"], ["eco", "Эдийн засагчтай винт"], ["cas", "Каскад"], ["tc", "CO₂ транскритик"]], v: "2st" },
      { k: "ref", n: "Бодис (хоёр шатлалт / эдийн засагч)", opts: [["R717", "R717 (аммиак)"], ["R404A", "R404A"], ["R290", "R290 (пропан)"], ["R134a", "R134a"]], v: "R717" },
      { k: "pair", n: "Каскадын хос (нам / өндөр)", opts: [["co2", "R744 / R717"], ["r23", "R23 / R404A"]], v: "co2" },
      { k: "te", n: "Ууршилтын температур T₀", u: "°C", min: -50, max: 0, step: 1, v: -35 },
      { k: "tc", n: "Конденсац T_к / газ хөргөгчийн гаралт T₃", u: "°C", min: 25, max: 50, step: 1, v: 35 },
      { k: "x", n: "Завсрын түвшин x (p_m, T_каскад, p_газ)", u: "%", min: 5, max: 95, step: 1, v: 50 },
      { k: "eta", n: "Компрессорын изэнтроп АҮК η_is", min: 0.55, max: 0.85, step: 0.01, v: 0.7 },
      { k: "single", n: "Нэг шатлалттай харьцуулах (p–h дээр)", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "opt", n: "Оновчлох", icon: "play" }],
    chart: { x: "p_m / √(p₀·p_к)", y: "COP", type: "both", series: [{ n: "хэмжсэн", c: "#2563eb" }, { n: "загвар COP(x)", c: "#e11d48" }] },
    cols: ["Схем", "Бодис", "T₀, °C", "T_к, °C", "Завсрын", "N, кВт", "COP", "COP₁ шат", "T₂ max, °C"],
    view: { pos: [0.4, 7.0, 17.2], target: [0, 2.6, -0.6] },
    reset() {
      Object.assign(st, { on: false, rec: 0, drawK: "", t: 0 }); rnd = rng(7); solve(); config(); curve(); X.plotSet(0, []);
      st.pe = st.pm = st.pc = peq(); setFlows(); X.result(null); X.act("run", { n: "Асаах", icon: "play", on: false }); drawPH(); drawHMI(); X.step(0);
    },
    onParam,
    onAction(k) {
      if (k === "run") { st.on = !st.on; X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); setFlows(); st.drawK = ""; if (st.on) X.step(1); return; }
      if (k === "rec") record();
      if (k === "opt") { if (!st.on) I.onAction("run"); optimize(); }
    },
    tick(dt, tt) {
      const a = 1 - Math.exp(-dt / 1.4), pq = peq();
      const tg = st.on ? [S.pe, S.sys === "cas" ? S.pm2 : S.pm, S.pc] : [pq, pq, pq];
      st.pe = lerp(st.pe, tg[0], a); st.pm = lerp(st.pm, tg[1], a); st.pc = lerp(st.pc, tg[2], a);
      const j = st.on ? Math.sin(tt * 37) * 0.004 : 0; [st.pe, st.pm, st.pc].forEach((v, i) => G[i].set((v - PUB) / 100 * (1 + j)));
      if (st.on && Math.abs(st.pc / S.pc - 1) < 0.01) X.step(2);
      FL.tick(dt);
      if (C1.fan) C1.fan.rotation.z += dt * (st.on && C1.g.visible ? 30 : 0); UC.fans.forEach((f) => (f.rotation.z += dt * (st.on ? 18 : 0)));
      const sh = st.on ? Math.sin(tt * 90) * 0.006 : 0; C1.g.position.y = 0.5 + sh; C2.g.position.y = 0.5 - sh;
      const lv = S.sys === "tc" ? 0.45 : clamp(0.35 + 0.3 * (S.xf || 0.2), 0.2, 0.8); lvl.scale.y = 2.6 * (st.on ? lv : 0.6);
      setCol(X, UC.coilM, st.on && +p.te < -5 ? "#f1f5f9" : "#dbeafe");
      st.scrT += dt; if (st.scrT > 0.5) { st.scrT = 0; drawHMI(); const key = [S.sys, S.COP.toFixed(4), st.on, p.single].join("|"); if (key !== st.drawK) { st.drawK = key; drawPH(); } }
    },
    read() {
      const on = st.on, s = S.sys, b = (v) => nf((v - PUB) / 100, 2);
      return [["Систем", SYSN[s] + (s === "cas" ? ` · ${S.R.n}/${S.R2.n}` : ` · ${S.R.n}`)], ["p₀ / p_m / p_к (манометр)", `${b(st.pe)} / ${b(st.pm)} / ${b(st.pc)}`, "бар"],
        [s === "tc" ? "Газ хөргөгчийн даралт" : s === "cas" ? "Каскадын T_m" : "Завсрын T_m (ханалт)", s === "tc" ? nf(S.xv, 1) : nf(s === "cas" ? S.xv : S.tm, 1), s === "tc" ? "бар" : "°C"],
        ["ṁ нам / өндөр шат", on ? `${nf(S.mL, 3)} / ${nf(S.mH, 3)}` : "—", "кг/с"], ["Сорох эзлэхүүн V₁ (нам/өндөр)", on ? `${nf(S.Vl, 0)} / ${nf(S.Vh, 0)}` : "—", "м³/ц"],
        ["Шахалтын T₂ (нам / өндөр)", on ? `${nf(S.T2L, 0)} / ${nf(S.T2H, 0)}` : "—", "°C"], ["Хөргөх чадал Q₀", on ? nf(S.Q0, 0) : "0", "кВт"], ["Компрессорын чадал N", on ? nf(S.W, 2) : "0", "кВт"],
        ["COP / нэг шатлалт", on ? `${nf(S.COP, 3)} / ${S1 ? nf(S1.COP, 3) : "—"}` : "—"], ["Нэг шатлалтын T₂ / π", S1 ? `${nf(S1.T2, 0)} °C / ${nf(S1.PR, 1)}` : "—"],
        ["Оновчтой x (загвар)", st.best ? `${nf(st.best.xv, 2)} → COP ${nf(st.best.COP, 3)}` : "—"], ...(s === "tc" ? [["Liao p_opt / дэд критик", `${nf(S.popt, 1)} бар / ${S.sub ? "тийм" : "үгүй"}`]] : [])];
    },
    busy: () => st.on && Math.abs(st.pc / S.pc - 1) > 0.01,
    snap: () => ({ on: st.on, rec: st.rec }),
    load(s) { if (!s) return; st.on = !!s.on; st.rec = s.rec || 0; solve(); config(); curve(); setFlows(); X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); st.drawK = ""; drawPH(); },
    dispose() { bag.forEach((m) => m.dispose && m.dispose()); bag.length = 0; },
  };
  shadow(X.g); return I;
}

/* ======================= comp — хөргөлтийн компрессор ======================= */
// Хамгийн бага квадрат (Хаусхолдерын QR): A — m×n мөрүүд, b — m → x
function lsq(A, b) {
  const m = A.length, n = A[0].length, R = A.map((r) => r.slice()), y = b.slice();
  for (let k = 0; k < n; k++) {
    let s = 0; for (let i = k; i < m; i++) s += R[i][k] * R[i][k]; s = Math.sqrt(s); if (!s) continue;
    const a = R[k][k] > 0 ? -s : s, v = new Array(m).fill(0); for (let i = k; i < m; i++) v[i] = R[i][k]; v[k] -= a;
    let vn = 0; for (let i = k; i < m; i++) vn += v[i] * v[i]; if (!vn) continue;
    for (let j = k; j < n; j++) { let d = 0; for (let i = k; i < m; i++) d += v[i] * R[i][j]; d = 2 * d / vn; for (let i = k; i < m; i++) R[i][j] -= d * v[i]; }
    let d = 0; for (let i = k; i < m; i++) d += v[i] * y[i]; d = 2 * d / vn; for (let i = k; i < m; i++) y[i] -= d * v[i];
  }
  const x = new Array(n).fill(0); for (let k = n - 1; k >= 0; k--) { let s = y[k]; for (let j = k + 1; j < n; j++) s -= R[k][j] * x[j]; x[k] = Math.abs(R[k][k]) > 1e-12 ? s / R[k][k] : 0; }
  return x;
}
const a540 = (S, D) => [1, S, D, S * S, S * D, D * D, S * S * S, D * S * S, S * D * D, D * D * D];
const CTYP = {
  rec: { n: "Поршент (хагас герметик, 4 цил.)", V: 67, rpm: 1450, cc: "цилиндр унтраах (25 % алхам)" },
  scr: { n: "Scroll (герметик)", V: 30, rpm: 2900, cc: "VSD давтамж хувиргагч" },
  scw: { n: "Винт (хагас герметик, тос шахалттай)", V: 300, rpm: 2950, cc: "слайд хавхлага" },
};
// Компрессорын загвар (EN 12900: SH = 10 K, SC = 0 K)
function compM(P, te = P.te, tc = P.tc, capO) {
  const R = ref(P.ref), C = CTYP[P.type], cap = (capO ?? P.cap) / 100, lk = P.leak / 100, SH = 10;
  const pe = R.psat(te), pc = R.psat(Math.min(tc, R.tmax)), PR = pc / pe, s1 = R.sup(te, SH), h1 = s1.h, h2s = R.hIs(pe, h1, pc), h4 = R.hf(tc);
  const cp0 = R.cp[0] + R.cp[1] * (te + SH + K0 - 300), k = cp0 / (cp0 - R.R), n = 1 + (k - 1) * 0.85;
  let ev, ei, f = cap, lc = 1, wi = NaN, pi = NaN;
  if (P.type === "rec") {
    f = Math.max(0.25, Math.round(cap * 4) / 4); const c = P.cl / 100;
    lc = 1 - c * (Math.pow(PR, 1 / n) - 1);
    ev = Math.max(0, lc * 0.965 * (te + SH + K0) / (te + SH + K0 + 4 + 0.6 * PR) * (1 - lk * (0.25 + 0.06 * PR)));
    ei = clamp(0.86 - 0.32 / PR - 0.012 * PR, 0.3, 0.8) * (1 - 0.45 * lk);
  } else {
    const vi = P.vi, pr = Math.max(PR, 1.01); pi = Math.pow(vi, k);
    const ws = k / (k - 1) * (Math.pow(pr, (k - 1) / k) - 1); wi = k / (k - 1) * (Math.pow(vi, k - 1) - 1) + (pr - pi) / vi;
    const evi = clamp(ws / wi, 0.2, 1);
    if (P.type === "scr") { f = clamp(cap, 0.25, 1.0); ev = (0.98 - 0.011 * PR) * (1 - 0.07 * (1 - f)) * (1 - lk * (0.3 + 0.05 * PR)); ei = evi * 0.8 * (1 - 0.15 * (1 - f) ** 2) * (1 - 0.45 * lk); }
    else { f = clamp(cap, 0.1, 1.0); ev = (0.95 - 0.012 * PR) * (1 - lk * (0.25 + 0.04 * PR)); ei = evi * 0.82 * (0.5 + 0.5 * Math.pow(f, 0.7)) * (1 - 0.4 * lk); }
    ev = Math.max(0, ev); ei = clamp(ei, 0.15, 0.85);
  }
  const Vh = C.V / 3600, m = ev * Vh * f / s1.v, h2 = h1 + (h2s - h1) / ei, Ps = m * (h2s - h1) / ei;
  let Pel = Ps / 0.9;
  if (P.type === "rec") Pel += Vh * 3600 * 0.004 * (1 - f) * 4 * 0.25; // унтраасан цилиндрийн үрэлт
  if (P.type === "scr") Pel /= 0.97;                                     // инвертерийн алдагдал
  const Q = m * (h1 - h4), T2 = R.tPH(pc, h2).t;
  return { R, te, tc, pe, pc, PR, k, n, ev, ei, lc, m, Q, Pel, COP: Q / Math.max(1e-6, Pel), T2, h1, h2, h2s, h4, v1: s1.v, f, wi, pi, vi: P.vi, ok: PR < 25 && T2 < 175 && pe > 5 };
}
function COMP(X) {
  const p = X.p, bag = [];
  const cuM = X.mat("#c2773a", { m: 0.75, r: 0.32 }), insM = X.mat("#111827", { r: 0.85 }), steel = X.mat("#94a3b8", { m: 0.6, r: 0.35 }), brass = X.mat("#b8862b", { m: 0.7, r: 0.35 });
  X.add(X.box(13.4, 0.3, 5.0, "#334155", { m: 0.4 }), 0, 0, -0.6);
  /* ---------- калориметр, тос тусгаарлагч, конденсатор ---------- */
  const cal = tank(X, 0.7, 2.6, X.mat("#e2e8f0", { m: 0.3, r: 0.4 })); X.add(cal, -3.4, 0.5, -2.2); X.tag(cal.children[0], "Хоёрдогч шингэний калориметр (EN 13771-1): Q₀ = ṁ·(h₁ − h₄)-ийг цахилгаан халаагчийн чадлаар шалгана");
  X.add(X.text("КАЛОРИМЕТР", { w: 1.2, size: 48, color: "#1e293b" }), -3.4, 2.2, -1.49);
  const osep = tank(X, 0.32, 2.0, X.mat("#3f6212", { m: 0.3, r: 0.45 })); X.add(osep, 3.2, 0.5, -2.0); X.tag(osep.children[0], "Тос тусгаарлагч — шахах хийнээс тосыг салгаж картерт буцаана");
  const cnd = barrel(X, 3.0, 0.42, X.mat("#64748b", { m: 0.5, r: 0.35 })); cnd.position.set(5.2, 3.2, -2.2); X.tag(cnd.children[0], "Усан хөргөлттэй конденсатор (T_к-г усны урсгалаар тогтооно)");
  for (const x of [4.0, 6.4]) X.add(X.box(0.12, 2.8, 0.12, steel), x, 0.3, -2.2);
  const cor = new T.Group(); X.add(cor, 1.6, 0.8, -3.0); cor.add(X.tube([[-0.5, 0, 0], [-0.5, 0.9, 0.0], [-0.2, 1.3, 0], [0.2, 1.3, 0], [0.5, 0.9, 0], [0.5, 0, 0]], 0.06, "#cbd5e1", { m: 0.7 }));
  { const hb = X.box(0.5, 0.36, 0.3, "#1e3a8a"); hb.position.set(0, 0.9, 0.12); cor.add(hb); } X.tag(cor.children[0], "Кориолисын массын урсгал хэмжигч (шингэний шугам)");
  const ev = X.add(X.box(0.24, 0.3, 0.24, brass), -2.7, 1.4, -3.0); X.tag(ev, "Тохируулах хавхлага (SH = 10 K-д барина)");
  /* ---------- компрессорын загварууд ---------- */
  const RECg = new T.Group(), SCRg = new T.Group(), SCWg = new T.Group(); X.add(RECg, 0.6, 0.55, 0); X.add(SCRg, 0.6, 0.3, 0); X.add(SCWg, 0.6, 0.3, 0);
  const SHm = semiHerm(X, "#1e40af", false); RECg.add(SHm.g); X.tag(SHm.g.children[0], "Хагас герметик поршент компрессор 4 цил. (Vh = 67 м³/ц, 1450 эрг/мин)");
  pipe(X, [[-1.0, 1.15, 0], [-1.3, 1.15, 0], [-1.3, 1.05, 0]], 0.08, insM, RECg); pipe(X, [[0.55, 1.55, 0], [1.0, 1.85, 0]], 0.06, cuM, RECg);
  // поршент: зүсэлттэй нэг цилиндр (боловсролын загвар)
  const cut = new T.Group(); X.add(cut, -2.3, 0.3, 1.3); RECg.userData.cut = cut;
  cut.add(X.box(1.1, 0.5, 0.9, "#475569"));
  const crank = new T.Group(); crank.position.set(0, 0.85, 0); cut.add(crank); { const dk = X.cyl(0.32, 0.32, 0.1, "#64748b", { m: 0.6 }); dk.rotation.x = Math.PI / 2; crank.add(dk); const pin = X.cyl(0.05, 0.05, 0.2, "#e5e7eb", { m: 0.8 }); pin.rotation.x = Math.PI / 2; pin.position.set(0.2, 0, 0.05); crank.add(pin); }
  const cylG = X.cyl(0.3, 0.3, 1.0, X.glass(), { seg: 24, open: true }); cylG.position.y = 1.5; cut.add(cylG);
  const piston = X.cyl(0.28, 0.28, 0.3, "#9ca3af", { m: 0.7, r: 0.3 }); cut.add(piston);
  const rod = X.box(0.07, 1, 0.07, "#cbd5e1", { m: 0.7 }); cut.add(rod);
  const vplate = X.box(0.7, 0.08, 0.7, "#334155"); vplate.position.y = 2.5; cut.add(vplate);
  const flS = X.box(0.18, 0.02, 0.24, "#22d3ee"), flD = X.box(0.18, 0.02, 0.24, "#f43f5e"); flS.position.set(-0.14, 2.49, 0); flD.position.set(0.14, 2.6, 0); cut.add(flS, flD);
  X.tag(cylG, "Зүсэлттэй цилиндр: поршень, бүлүүр, сорох (цэнхэр) ба шахах (улаан) хавтгай хавхлага, хор зай (дээд цэг)");
  X.label("Зүсэлт: цилиндр", [-2.3, 3.0, 1.3]);
  // scroll — босоо герметик бүрхүүл, дээд хэсэг тунгалаг
  SCRg.add(X.cyl(0.6, 0.6, 2.0, X.mat("#0f766e", { m: 0.35, r: 0.45 }), { seg: 32 })); { const d = X.sphere(0.6, X.mat("#0f766e", { m: 0.35, r: 0.45 })); d.scale.y = 0.3; SCRg.add(d); }
  const dome = X.cyl(0.6, 0.6, 0.55, X.glass(), { seg: 32 }); dome.position.y = 2.0; SCRg.add(dome);
  const fixS = [], orbS = [], spiral = (ph, e) => { const P = []; for (let i = 0; i <= 70; i++) { const th = i / 70 * 5.2 * Math.PI, r = 0.03 + 0.032 * th; P.push([Math.cos(th + ph) * r + e[0], 2.25, Math.sin(th + ph) * r + e[1]]); } return P; };
  const fixT = X.tube(spiral(0, [0, 0]), 0.022, "#cbd5e1", { m: 0.6, seg: 140 }); SCRg.add(fixT); fixS.push(fixT);
  const orbT = X.tube(spiral(Math.PI, [0, 0]), 0.022, "#f59e0b", { m: 0.5, seg: 140 }); const orbG = new T.Group(); orbG.add(orbT); SCRg.add(orbG); orbS.push(orbT);
  { const tp = X.cyl(0.6, 0.6, 0.04, "#334155"); tp.position.y = 2.55; SCRg.add(tp); }
  X.tag(SCRg.children[0], "Scroll компрессор: тогтмол (саарал) ба тойрог хөдөлгөөнт (шар) спираль — 3 хос хаалттай хөндий v_i ≈ 2.6");
  pipe(X, [[-0.6, 1.2, 0], [-1.3, 1.2, 0], [-1.3, 1.3, 0]], 0.08, insM, SCRg); pipe(X, [[0, 2.57, 0], [0, 2.4, 0], [1.0, 2.1, 0]], 0.06, cuM, SCRg);
  // винт — хос ротор, тунгалаг их бие
  const rotor = (r, nl, tw, c) => { const g = new T.Group(), m = X.mat(c, { m: 0.6, r: 0.3 }); for (let i = 0; i < 16; i++) { for (let j = 0; j < nl; j++) { const piv = new T.Group(); piv.position.x = -1.0 + i * 2.0 / 15; piv.rotation.x = j * TAU / nl + i * tw; const b = X.box(0.13, r, 0.09, m); piv.add(b); g.add(piv); } } const sh = X.cyl(r * 0.3, r * 0.3, 2.4, m); sh.rotation.z = Math.PI / 2; sh.position.x = 1.2; g.add(sh); return g; };
  const male = rotor(0.3, 4, 0.16, "#cbd5e1"), fem = rotor(0.34, 6, -0.107, "#94a3b8"); male.position.set(0, 1.0, 0.3); fem.position.set(0, 1.0, -0.34); SCWg.add(male, fem);
  const hous = X.box(2.3, 1.45, 1.6, X.glass()); hous.position.set(0, 0.28, 0); SCWg.add(hous);
  { const mt = X.cyl(0.55, 0.55, 1.6, X.mat("#7c2d12", { m: 0.35, r: 0.45 }), { seg: 28 }); mt.rotation.z = Math.PI / 2; mt.position.set(-1.15, 1.0, 0); SCWg.add(mt); }
  const slide = X.box(0.9, 0.12, 0.3, "#f43f5e"); slide.position.set(0.5, 0.3, 0); SCWg.add(slide);
  X.tag(hous, "Винт компрессор: эрэгтэй (4 шүд) ба эмэгтэй (6 шүд) ротор, улаан — слайд хавхлага (хүчин чадал, v_i)"); X.tag(slide, "Слайд хавхлага — сорох хөндийн эхлэлийг хойшлуулж хүчин чадлыг 10–100 % тохируулна");
  pipe(X, [[-1.3, 1.6, 0], [-1.3, 1.3, 0]], 0.08, insM, SCWg); pipe(X, [[1.15, 1.0, 0], [1.0, 1.4, 0], [1.0, 2.1, 0]], 0.06, cuM, SCWg);
  /* ---------- хоолой, урсгал ---------- */
  const PTH = [
    [[-3.4, 3.3, -2.2], [-3.4, 3.6, -2.2], [-0.7, 3.6, -2.2], [-0.7, 3.6, 0], [-0.7, 1.4, 0]],
    [[1.6, 2.4, 0], [1.6, 2.4, -2.0], [2.9, 2.4, -2.0], [3.2, 2.85, -2.0], [3.2, 3.6, -2.0], [3.6, 3.6, -2.2], [3.8, 3.6, -2.2]],
    [[6.5, 2.75, -2.2], [6.5, 0.8, -2.2], [6.5, 0.8, -3.0], [-2.7, 0.8, -3.0], [-2.7, 2.4, -3.0], [-2.75, 2.4, -2.6]],
  ];
  pipe(X, PTH[0], 0.1, insM); pipe(X, PTH[1], 0.06, cuM); pipe(X, PTH[2], 0.05, cuM);
  pipe(X, [[-0.7, 1.4, 0], [-0.7, 1.3, 0]], 0.1, insM);
  const FL = flow(X, PTH, bag, { dens: 3, r: 0.06 });
  /* ---------- багаж ---------- */
  const brd = new T.Group(); X.add(brd, 5.4, 0.3, 1.5); brd.add(X.box(3.0, 3.6, 0.16, "#e2e8f0"));
  const G = [0, 1].map((i) => { const gg = gauge(X, 0.42, bag, { needle: i ? "#dc2626" : "#1d4ed8", ring: i ? "#b91c1c" : "#1d4ed8" }); gg.g.position.set(-0.7 + 1.4 * i, 2.85, 0.1); brd.add(gg.g); return gg; });
  const pa = X.screen(2.7, 1.6, { px: 440, bg: "#0b1020", fg: "#fde047", align: "left" }); pa.mesh.position.set(0, 1.25, 0.09); brd.add(pa.mesh);
  X.tag(pa.mesh, "Чадлын анализатор ба хэмжилтийн систем: U, I, P, ṁ, T₁, T₂");
  const mon = X.monitor({ w: 4.4, h: 2.7 }); X.add(mon.g, -5.6, 0.3, 2.0); X.tag(mon.mesh, "Индикаторын диаграмм (p–V) ба компрессорын муруй (AHRI 540)");
  const lbW = X.label("", [0.6, 3.4, 0.4], { cls: "hot" }); lbW.show(false);
  /* ---------- төлөв ---------- */
  const st = { on: false, sp: 0, th: 0, pe: 0, pc: 0, scrT: 0, key: "", fit: null, prog: null, rec: 0 };
  let S = null, rnd = rng(11);
  const Pm = () => ({ type: p.type, ref: p.ref, te: +p.te, tc: +p.tc, cl: +p.cl, vi: +p.vi, cap: +p.cap, leak: +p.leak });
  const peq = () => S.R.psat(Math.min(22, S.R.tmax));
  function curves() {
    const a = [], b = [], c = [];
    for (let tc = 20; tc <= 65; tc += 2.5) { const m = compM(Pm(), +p.te, tc); if (!m.ok) continue; a.push([+m.PR.toFixed(3), +m.ev.toFixed(4)]); b.push([+m.PR.toFixed(3), +m.ei.toFixed(4)]); }
    X.plotSet(2, a); X.plotSet(3, b);
  }
  function solve() { S = compM(Pm()); }
  function config() { RECg.visible = RECg.userData.cut.visible = p.type === "rec"; SCRg.visible = p.type === "scr"; SCWg.visible = p.type === "scw"; slide.position.x = 0.5 - 0.9 * (1 - S.f);
    const R = S.R, gm = (b) => b < 8 ? 10 : b < 16 ? 20 : b < 25 ? 30 : 50; G[0].draw(-1, gm(R.psat(12) / 100), "бар", "сорох p₁"); G[1].draw(-1, gm(R.psat(Math.min(62, R.tmax)) / 100), "бар", "шахах p₂", [[gm(R.psat(Math.min(62, R.tmax)) / 100) * 0.85, gm(R.psat(Math.min(62, R.tmax)) / 100), "#ef4444"]]); }
  function drawMon(phase) {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `${CTYP[p.type].n} · ${S.R.n}`, 18, 26, { f: F(24, 800), c: "#e2e8f0" });
    // индикаторын диаграмм (p–V, нормчилсон Vs = 1)
    const p1 = S.pe, p2 = S.pc, w1 = W * 0.5;
    const pts = [], n = S.n; let Vmax;
    if (p.type === "rec") {
      const cl = +p.cl / 100, V1 = 1 + cl, Vd = V1 * Math.pow(p1 / p2, 1 / n), Vr = cl * Math.pow(p2 * 1.05 / (p1 * 0.97), 1 / n); Vmax = V1 * 1.05;
      for (let i = 0; i <= 30; i++) { const V = lerp(V1, Vd, i / 30); pts.push([V, p1 * 0.97 * Math.pow(V1 / V, n)]); }
      pts.push([Vd * 0.97, p2 * 1.06], [cl, p2 * 1.04]); for (let i = 0; i <= 20; i++) { const V = lerp(cl, Vr, i / 20); pts.push([V, p2 * 1.04 * Math.pow(cl / V, n)]); } pts.push([V1, p1 * 0.97], [V1, p1 * 0.97]);
    } else {
      const vi = S.vi, k = S.k, Vb = 1 / vi; Vmax = 1.05;
      pts.push([0.02, p1], [1, p1]); for (let i = 0; i <= 30; i++) { const V = lerp(1, Vb, i / 30); pts.push([V, p1 * Math.pow(1 / V, k)]); }
      pts.push([Vb, p2], [0.02, p2], [0.02, p1]);
    }
    const pmx = Math.max(p2 * 1.15, ...pts.map((q) => q[1])) * 1.05;
    const gp = gplot(c, 8, 44, w1 - 8, H - 50, [{ pts: pts.map((q) => [q[0], q[1] / 100]), c: "#38bdf8", w: 3.5 }], { xr: [0, Vmax], yr: [0, pmx / 100], fs: 16, bg: "#0f172a", xl: "V / V_s", yl: "p, бар (абс)",
      lines: [{ y: p2 / 100, n: "p₂", c: "#f87171" }, { y: p1 / 100, n: "p₁", c: "#60a5fa" }] });
    if (st.on && pts.length) { const q = pts[Math.floor(phase * (pts.length - 1)) % pts.length]; c.fillStyle = "#fde047"; c.beginPath(); c.arc(gp.sx(q[0]), gp.sy(q[1] / 100), 9, 0, TAU); c.fill(); }
    const tag = p.type === "rec" ? `λ_c = 1 − c((p₂/p₁)^(1/n) − 1) = ${nf(S.lc, 3)}` : `π_i = v_i^k = ${nf(S.pi, 2)} · π = ${nf(S.PR, 2)} → ${S.PR > S.pi * 1.03 ? "дутуу шахалт" : S.PR < S.pi * 0.97 ? "илүү шахалт" : "тохирсон"}`;
    txt(c, tag, gp.X0 + 8, gp.Y0 + 14, { f: F(16, 700), c: "#fde047" });
    // компрессорын муруй (map): Q₀(T₀, T_к) өнгөөр, хүрээ ба ажлын цэг
    const x0 = w1 + 4, mw = W - x0 - 8, F2 = st.fit;
    const g2 = gplot(c, x0, 44, mw, H - 50, [], { xr: [-40, 10], yr: [20, 65], fs: 16, bg: "#0f172a", xl: "T₀ (сорох dew), °C", yl: "T_к (шахах dew), °C" });
    if (st.mapImg) { const im = st.mapImg; c.save(); c.globalAlpha = 0.85; for (const q of im) { c.fillStyle = q.c; c.fillRect(g2.sx(q.s - 2.5), g2.sy(q.d + 2.5), g2.sx(q.s + 2.5) - g2.sx(q.s - 2.5) + 0.5, g2.sy(q.d - 2.5) - g2.sy(q.d + 2.5) + 0.5); } c.restore();
      for (const q of im) txt(c, q.t, g2.sx(q.s), g2.sy(q.d), { f: F(12, 800), c: "#0f172a", a: "center" }); }
    else txt(c, "«AHRI 540 муруй» товчоор зураглана", g2.X0 + g2.pw / 2, g2.Y0 + g2.ph / 2, { f: F(18, 700), c: "#94a3b8", a: "center" });
    c.fillStyle = "#f43f5e"; c.beginPath(); c.arc(g2.sx(+p.te), g2.sy(+p.tc), 10, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
    if (F2) txt(c, `Q₀ (AHRI 540): ${nf(F2.qAt, 2)} кВт, загвар ${nf(S.Q, 2)} кВт`, x0 + mw - 10, 26, { f: F(16, 700), c: "#a7f3d0", a: "right" });
    mon.refresh();
  }
  function drawPA() {
    const on = st.on && st.sp > 0.9, e = () => 1 + gss(rnd) * 0.004, U = 400, I = on ? S.Pel * 1000 / (1.732 * U * 0.86) : 0;
    pa.set([`U ${U} В  I ${nf(I * e(), 1)} А`, `P ${on ? nf(S.Pel * e(), 2) : "0.00"} кВт  cosφ 0.86`, `ṁ ${on ? nf(S.m * 3600 * e(), 1) : "0.0"} кг/ц`, `T1 ${nf(+p.te + 10, 1)}  T2 ${on ? nf(S.T2, 1) : "—"} °C`, `Q0 ${on ? nf(S.Q * e(), 2) : "—"} кВт`]);
  }
  function record(auto) {
    if (!st.on) { X.note("Компрессорыг асаана уу", true); return false; }
    if (!S.ok) { X.note("Ажлын цэг компрессорын хүрээнээс гадуур (π эсвэл T₂ хэт их) — бүртгэхгүй", true); return false; }
    const e = () => 1 + gss(rnd) * 0.006, ev = S.ev * e(), ei = S.ei * e();
    X.row([CTYP[p.type].n.split(" ")[0], S.R.n, nf(+p.te, 0), nf(+p.tc, 0), nf(S.PR, 2), nf(S.m * 3600 * e(), 1), nf(ev, 3), nf(ei, 3), nf(S.Q * e(), 2), nf(S.Pel * e(), 2), nf(S.COP, 2), nf(S.T2 + gss(rnd) * 0.3, 1)]);
    X.plot(0, +S.PR.toFixed(3), +ev.toFixed(4)); X.plot(1, +S.PR.toFixed(3), +ei.toFixed(4)); st.rec++; X.step(3); if (+p.cap < 100) X.step(5); return true;
  }
  function fitMap() {
    const A = [], bQ = [], bP = [], im = [], all = [];
    for (let s = -40; s <= 10; s += 5) for (let d = 20; d <= 65; d += 5) { const m = compM(Pm(), s, d); if (!m.ok || d - s < 15) continue; A.push(a540(s, d)); bQ.push(m.Q * 1000); bP.push(m.Pel * 1000); all.push([s, d, m]); }
    if (A.length < 12) { X.note("Хүрээнд цэг хангалтгүй — өөр бодис сонгоно уу", true); return; }
    const cQ = lsq(A, bQ), cP = lsq(A, bP), ev = (cc, s, d) => a540(s, d).reduce((a, v, i) => a + v * cc[i], 0);
    let er = 0; for (const [s, d, m] of all) er = Math.max(er, Math.abs(ev(cQ, s, d) / (m.Q * 1000) - 1));
    const qmx = Math.max(...bQ);
    for (const [s, d, m] of all) { const t = m.Q * 1000 / qmx; im.push({ s, d, c: `hsl(${200 - 190 * t},75%,${45 + 15 * t}%)`, t: nf(m.Q, m.Q < 10 ? 1 : 0) }); }
    st.mapImg = im; st.fit = { cQ, cP, er, qAt: ev(cQ, +p.te, +p.tc) / 1000 };
    const fmtC = (c) => c.map((v, i) => `C${i + 1} = ${Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(4) : v.toPrecision(6)}`).join("; ");
    X.result(`<b>AHRI 540 10 коэффициентийн муруй (${CTYP[p.type].n}, ${S.R.n}, SH 10 K, SC 0 K).</b> X = C1 + C2·S + C3·D + C4·S² + C5·S·D + C6·D² + C7·S³ + C8·D·S² + C9·S·D² + C10·D³ (S — сорох, D — шахах ханалтын T, °C), ${A.length} цэгээр хамгийн бага квадрат (QR).<br><b>Q₀, Вт:</b> ${fmtC(cQ)}<br><b>N, Вт:</b> ${fmtC(cP)}<br>Хамгийн их хазайлт ${nf(er * 100, 2)} %. Одоогийн цэгт Q₀ = ${nf(st.fit.qAt, 2)} кВт (загвар ${nf(S.Q, 2)} кВт), N = ${nf(ev(cP, +p.te, +p.tc) / 1000, 2)} кВт.`);
    X.step(4); st.key = "";
  }
  function stopProg() { if (st.prog) { st.prog = null; X.act("sweep", { n: "T_к 25→60 °C", icon: "play", on: false }); } }
  function onParam(k) { solve(); config(); curves(); st.key = ""; if (k === "ref" || k === "type") { st.mapImg = null; st.fit = null; st.pe = st.pc = peq(); X.result(null); } if (k === "cap") X.step(5); if (k === "leak" && +p.leak > 0) X.step(5); }
  const I = {
    title: "Хөргөлтийн компрессор: эзлэхүүний ба изэнтроп ашигт үйл, хүчин чадлын тохируулга, AHRI 540",
    goal: "Компрессорын туршилтын стенд (калориметр) дээр <b>поршент, scroll, винт</b> компрессорын массын урсгал, хөргөх чадал, цахилгаан чадал, шахалтын температурыг хэмжиж <b>η<sub>V</sub>, η<sub>is</sub></b>-ийг шахалтын харьцаанаас хамааруулан байгуулна; хор зай, суурилагдсан эзлэхүүний харьцаа v<sub>i</sub>, нэвчилт, хүчин чадлын тохируулгын нөлөөг судалж, <b>AHRI 540</b> 10 коэффициентийн муруйг гаргана.",
    kit: ["Хагас герметик поршент компрессор 4 цил. (67 м³/ц) + зүсэлттэй цилиндрийн загвар", "Scroll компрессор (30 м³/ц, VSD)", "Тос шахалттай винт компрессор (300 м³/ц, слайд хавхлага)", "Хоёрдогч шингэний калориметр (EN 13771-1)", "Тос тусгаарлагч, усан конденсатор, Кориолисын урсгал хэмжигч", "Сорох/шахах манометр, Pt100 мэдрэгч, чадлын анализатор"],
    theory: `<p>Массын урсгал ṁ = η<sub>V</sub>·V̇<sub>h</sub>/v₁; хөргөх чадал Q₀ = ṁ(h₁ − h₄); чадал N = ṁ(h₂ₛ − h₁)/η<sub>is</sub>; COP = Q₀/N<sub>цахилгаан</sub>; гарах T₂ = T(p₂, h₁ + (h₂ₛ − h₁)/η<sub>is</sub>).</p>
<p><b>Поршент:</b> хор зайн (c = V<sub>c</sub>/V<sub>s</sub>) нөлөө λ<sub>c</sub> = 1 − c[(p₂/p₁)<sup>1/n</sup> − 1]; бодит η<sub>V</sub> = λ<sub>c</sub>·λ<sub>дроссель</sub>·λ<sub>халалт</sub>·λ<sub>нэвчилт</sub>. π ихсэхэд λ<sub>c</sub> → 0 (хязгаар π<sub>max</sub> = (1 + 1/c)<sup>n</sup>).</p>
<p><b>Scroll, винт:</b> суурилагдсан эзлэхүүний харьцаа v<sub>i</sub> → дотоод даралтын харьцаа π<sub>i</sub> = v<sub>i</sub><sup>k</sup>. π ≠ π<sub>i</sub> үед дутуу/илүү шахалтын алдагдал: w = k/(k−1)·p₁v₁(v<sub>i</sub><sup>k−1</sup> − 1) + (p₂ − p₁v<sub>i</sub><sup>k</sup>)v₁/v<sub>i</sub>; η<sub>vi</sub> = w<sub>s</sub>/w.</p>
<p><b>Хүчин чадлын тохируулга:</b> цилиндр унтраах (25/50/75 %), слайд хавхлага (10–100 %, хэсэгчилсэн ачаалалд η буурна), VSD (ṁ ~ n, бага хурдад нэвчилт ихсэнэ). <b>AHRI 540</b> (EN 12900): X = C1 + C2S + C3D + C4S² + C5SD + C6D² + C7S³ + C8DS² + C9SD² + C10D³.</p>`,
    safety: "Компрессорыг сорох хавхлага хаалттай ажиллуулахгүй (вакуум, моторын хэт халалт). Шахах хоолой 80–140 °C. Тос тусгаарлагч ба конденсатор даралтан дор — аюулгүйн хавхлагатай. Тэжээл 400 В — самбарыг онгойлгохгүй. R717, R290 сонгосон үед хийн мэдрэгч ба агааржуулалт.",
    steps: ["Компрессорын төрөл, хөргөлтийн бодисыг сонгож бүтэц (цилиндр, спираль, ротор)-ыг танина.",
      "«Асаах» — сорох/шахах даралт, T₂ тогтворжихыг хүлээж индикаторын диаграммыг ажиглана.",
      "T₀, T_к-г тогтоож Q₀, N, ṁ-ийг уншаад η_V, η_is-ийг гараар тооцно.",
      "«T_к 25→60 °C» — шахалтын харьцааг өөрчилж η_V(π), η_is(π) муруйг байгуулна (хор зай, v_i-ийн нөлөө).",
      "«AHRI 540 муруй» — компрессорын муруй (map)-ыг тааруулж 10 коэффициент ба хазайлтыг гаргана.",
      "Хүчин чадлын тохируулга (25–100 %), нэвчилтийн гэмтлийг оруулж Q₀, N, COP, T₂-ийн өөрчлөлтийг дүгнэнэ."],
    params: [
      { k: "type", n: "Компрессорын төрөл", opts: [["rec", "Поршент (4 цил.)"], ["scr", "Scroll (VSD)"], ["scw", "Винт (слайд хавхлага)"]], v: "rec" },
      { k: "ref", n: "Хөргөлтийн бодис", opts: [["R404A", "R404A"], ["R134a", "R134a"], ["R290", "R290"], ["R32", "R32"], ["R717", "R717"]], v: "R404A" },
      { k: "te", n: "Ууршилтын T₀ (сорох dew)", u: "°C", min: -40, max: 10, step: 1, v: -10 },
      { k: "tc", n: "Конденсацын T_к (шахах dew)", u: "°C", min: 25, max: 60, step: 1, v: 45 },
      { k: "cl", n: "Хор зай c (поршент)", u: "%", min: 2, max: 10, step: 0.5, v: 4 },
      { k: "vi", n: "Суурилагдсан эзлэхүүний харьцаа v_i (scroll/винт)", min: 1.8, max: 5, step: 0.1, v: 2.6 },
      { k: "cap", n: "Хүчин чадлын тохируулга (цилиндр / VSD / слайд)", u: "%", min: 10, max: 100, step: 5, v: 100 },
      { k: "leak", n: "Гэмтэл: хавхлага/роторын нэвчилт", u: "%", min: 0, max: 30, step: 5, v: 0 },
    ],
    actions: [{ k: "run", n: "Асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "sweep", n: "T_к 25→60 °C", icon: "play" }, { k: "map", n: "AHRI 540 муруй", icon: "play" }],
    chart: { x: "Шахалтын харьцаа π = p₂/p₁", y: "η_V, η_is", type: "both", yr: [0, 1], series: [{ n: "η_V хэмжсэн", c: "#2563eb" }, { n: "η_is хэмжсэн", c: "#e11d48" }, { n: "η_V загвар", c: "#93c5fd" }, { n: "η_is загвар", c: "#fda4af" }] },
    cols: ["Төрөл", "Бодис", "T₀", "T_к", "π", "ṁ, кг/ц", "η_V", "η_is", "Q₀, кВт", "N, кВт", "COP", "T₂, °C"],
    view: { pos: [0.2, 7.0, 17.6], target: [0, 2.3, -0.6] },
    reset() {
      Object.assign(st, { on: false, sp: 0, rec: 0, key: "", fit: null, mapImg: null }); stopProg(); rnd = rng(11); solve(); config(); curves(); X.plotSet(0, []); X.plotSet(1, []);
      st.pe = st.pc = peq(); X.result(null); X.act("run", { n: "Асаах", icon: "play", on: false }); drawMon(0); drawPA(); X.step(0);
    },
    onParam,
    onAction(k) {
      if (k === "run") { st.on = !st.on; if (!st.on) stopProg(); X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); if (st.on) X.step(1); return; }
      if (k === "rec") record(false);
      if (k === "map") fitMap();
      if (k === "sweep") { if (st.prog) { stopProg(); return; } if (!st.on) I.onAction("run"); st.prog = { L: [25, 30, 35, 40, 45, 50, 55, 60], i: 0, w: 0 }; X.setParam("tc", 25); onParam("tc"); X.act("sweep", { n: "Зогсоох", icon: "stop", on: true }); }
    },
    tick(dt) {
      st.sp = lerp(st.sp, st.on ? 1 : 0, 1 - Math.exp(-dt / 0.6)); const a = 1 - Math.exp(-dt / 0.9), pq = peq();
      st.pe = lerp(st.pe, st.on ? S.pe : pq, a); st.pc = lerp(st.pc, st.on ? S.pc : pq, a); G[0].set((st.pe - PUB) / 100); G[1].set((st.pc - PUB) / 100);
      const ss = st.on && Math.abs(st.pc / S.pc - 1) < 0.01; if (ss) X.step(2);
      const w = st.sp * (p.type === "scr" ? 4 * S.f : p.type === "scw" ? 6 * S.f : 2.5); st.th += dt * w * TAU;
      if (p.type === "rec") { const th = st.th, cr = 0.2, yc = 0.85 + Math.sin(th) * cr, xc = Math.cos(th) * cr, L = 1.05, yp = yc + Math.sqrt(Math.max(0.01, L * L - xc * xc));
        crank.rotation.z = th; piston.position.y = yp; seg(rod, xc, yc, 0.05, 0, yp + 0.1, 0.05); rod.scale.x = rod.scale.z = 1;
        const up = Math.cos(th) > 0; flS.rotation.z = up ? 0 : -0.5; flD.rotation.z = up && Math.sin(th) > 0.6 ? 0.5 : 0; flD.position.y = 2.6; }
      if (p.type === "scr") { orbG.position.set(Math.cos(st.th) * 0.05, 0, Math.sin(st.th) * 0.05); }
      if (p.type === "scw") { male.rotation.x = st.th; fem.rotation.x = -st.th * 4 / 6; }
      FL.set(0, st.sp * 1.6 * S.f, "#60a5fa"); FL.set(1, st.sp * 2.2 * S.f, "#ef4444"); FL.set(2, st.sp * 0.8 * S.f, "#f59e0b"); FL.tick(dt);
      if (st.prog && st.on) { const P = st.prog; P.w += dt; if (ss && P.w > 1.2) { record(true); P.i++; P.w = 0; if (P.i >= P.L.length) { stopProg(); X.step(3);
        const r = X.rows.filter((q) => q[1] === S.R.n).map((q) => [+q[4], +q[6]]); if (r.length > 2) { const f = X.linfit(r); if (f) X.result(`<b>Дүгнэлт.</b> η<sub>V</sub> ≈ ${nf(f.b, 3)} ${f.a < 0 ? "−" : "+"} ${nf(Math.abs(f.a), 4)}·π (R² = ${nf(f.r2, 3)}): π-г 1-ээр ихэсгэхэд η<sub>V</sub> ${nf(Math.abs(f.a) * 100, 1)} %-иар буурна. ${p.type === "rec" ? `Хор зай c = ${p.cl} % үед онолын хязгаар π<sub>max</sub> = (1 + 1/c)<sup>n</sup> ≈ ${nf(Math.pow(1 + 100 / +p.cl, S.n), 0)}.` : `η<sub>is</sub>-ийн оргил π ≈ π<sub>i</sub> = v<sub>i</sub><sup>k</sup> = ${nf(S.pi, 2)} орчимд.`}`); } }
        else { X.setParam("tc", P.L[P.i]); onParam("tc"); } } }
      const wn = !st.on ? "" : !S.ok ? "Хүрээнээс гадуур!" : S.T2 > (S.R.key === "R717" ? 135 : 120) ? `T₂ = ${nf(S.T2, 0)} °C — тосны задрал!` : S.ev < 0.35 ? "η_V маш бага" : "";
      setL(lbW, wn); lbW.show(!!wn);
      st.scrT += dt; if (st.scrT > 0.25) { st.scrT = 0; drawPA(); const ph = st.on ? (st.th / TAU) % 1 : 0, key = [Pm().type, S.COP.toFixed(4), st.on, Math.round(ph * 12), !!st.mapImg].join("|"); if (key !== st.key) { st.key = key; drawMon(ph); } }
    },
    read() {
      const on = st.on;
      return [["Компрессор / хяналт", `${CTYP[p.type].n} · ${CTYP[p.type].cc}`], ["Сорох / шахах (манометр)", `${nf((st.pe - PUB) / 100, 2)} / ${nf((st.pc - PUB) / 100, 2)}`, "бар"], ["Шахалтын харьцаа π", nf(S.PR, 2)],
        ["Ажлын эзлэхүүн × хүчин чадал", `${CTYP[p.type].V} м³/ц × ${nf(S.f * 100, 0)} %`], ["Сорох уурын v₁", nf(S.v1 * 1000, 1), "дм³/кг"], ["Массын урсгал ṁ", on ? nf(S.m * 3600, 1) : "0", "кг/ц"],
        ["η_V / η_is", `${nf(S.ev, 3)} / ${nf(S.ei, 3)}`], ...(p.type === "rec" ? [["λ_c (хор зай) / n", `${nf(S.lc, 3)} / ${nf(S.n, 3)}`]] : [["π_i = v_i^k / k", `${nf(S.pi, 2)} / ${nf(S.k, 3)}`]]),
        ["Хөргөх чадал Q₀", on ? nf(S.Q, 2) : "0", "кВт"], ["Цахилгаан чадал N", on ? nf(S.Pel, 2) : "0", "кВт"], ["COP", on ? nf(S.COP, 2) : "—"], ["Шахалтын температур T₂", on ? nf(S.T2, 1) : "—", "°C"],
        ["AHRI 540 (Q₀) хазайлт", st.fit ? `${nf(st.fit.er * 100, 2)} %` : "—"]];
    },
    busy: () => !!st.prog || (st.on && Math.abs(st.pc / S.pc - 1) > 0.01),
    snap: () => ({ on: st.on, rec: st.rec }),
    load(s) { if (!s) return; st.on = !!s.on; st.rec = s.rec || 0; solve(); config(); curves(); X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); st.key = ""; },
    dispose() { bag.forEach((m) => m.dispose && m.dispose()); bag.length = 0; },
  };
  shadow(X.g); return I;
}

/* ======================= hx — ууршуулагч, конденсатор, TXV/EEV ======================= */
const HXF = { none: "Гэмтэлгүй", under: "Дутуу цэнэг (60 %)", over: "Илүү цэнэг (130 %)", restr: "Хуурайшуулагч шүүлтүүр бөглөрсөн", nc: "Конденсацгүй хий (агаар)", cfan: "Конденсаторын 1 сэнс эвдэрсэн", efan: "Ууршуулагчийн сэнс эвдэрсэн", bulb: "TXV-ийн колбын цэнэг алдагдсан" };
// Тогтворжсон төлөв: P = {ref, tr, ta, valve, shs, foul, f (гэмтэл), frost (мм), def}
function hxSolve(P) {
  const R = ref(P.ref), f = P.f, chg = f === "under" ? 0.6 : f === "over" ? 1.3 : 1, V = 12 / 3600, eta = 0.66;
  const ra = rhoAir(P.tr), rc = rhoAir(P.ta), d = P.frost;
  const Ve = (f === "efan" ? 0.12 : 1) * 3500 / 3600 * Math.max(0.3, 1 - 0.06 * d * d), Ce = Ve * ra * 1.006, UAe = 1.4 * (f === "efan" ? 0.45 : 1) / (1 + 0.45 * d);
  const Vc = (f === "cfan" ? 0.55 : 1) * 4200 / 3600, Cc = Vc * rc * 1.006, flood = Math.max(0, chg - 1) * 0.9, UAc = 0.8 * (1 - 0.6 * P.foul / 100) * (1 - flood) * (f === "cfan" ? 0.75 : 1);
  const SC0 = chg > 1 ? 4 + 30 * (chg - 1) : Math.max(0, 4 - 14 * (1 - chg)), flash = chg < 1 ? Math.min(0.75, (1 - chg) * 1.6) : 0;
  const Kv = (f === "restr" ? 0.22 : f === "bulb" ? 0.12 : 1) * (1 - flash) * 0.0026; // кг/с / √кПа (100 % нээлт)
  const dpNC = f === "nc" ? 160 : 0;
  let Tc = P.ta + 12, o = null;
  const evapAt = (Te, Tc_, hard) => {
    const pe = R.psat(Te), pc = R.psat(Math.min(Tc_, R.tmax)) + dpNC, mvx = Kv * Math.sqrt(Math.max(1, pc - pe - (f === "restr" ? 0.35 * (pc - pe) : 0)));
    const SC = Math.max(0, SC0 - (f === "restr" ? 0 : 0)), h4 = SC > 0.2 ? R.h(Tc_ - SC, pc) : R.hf(Tc_) + flash * 0.25 * R.L(Tc_);
    const v1 = R.supF(Te, 6).v, PR = pc / pe, ev = clamp(0.95 - 0.012 * PR, 0.3, 0.95), mc = ev * V / v1, u = mc / mvx;
    let SH, m;
    if (u <= 1 || hard) { m = Math.min(mc, mvx); SH = P.valve === "eev" && f !== "bulb" ? P.shs : P.shs + 4 * Math.min(u, 1); if (u > 1) SH += 25 * (u - 1); }
    else { m = mvx; SH = 0; }
    return { pe, pc, m, mc, mvx, u, SH, SC, h4, v1, ev, PR };
  };
  const qAir = (Te, SH) => { const fsh = clamp(SH / Math.max(1, P.tr - Te) * 0.9, 0, 0.85), NTU = UAe * (1 - fsh) / Ce; return { Q: (1 - Math.exp(-NTU)) * Ce * (P.tr - Te), fsh }; };
  for (let it = 0; it < 22; it++) {
    // 1) хавхлага хангалттай гэж үзэж дулааны тэнцлээр T₀
    let Te = bisect((te) => { const e = evapAt(te, Tc, true), h1 = R.supF(te, e.SH).h; return qAir(te, e.SH).Q - e.m * (h1 - e.h4); }, -55, P.tr - 0.3, 24);
    let e = evapAt(Te, Tc, true), starved = false;
    if (e.u > 1) { // 2) хавхлага хязгаарлана: ṁ_comp(T₀) = ṁ_хавхлага
      starved = true; Te = bisect((te) => { const q = evapAt(te, Tc, true); return q.mc - q.mvx; }, -60, Te, 24); e = evapAt(Te, Tc, true); e.m = e.mvx;
      const qtp = e.m * (R.hg(Te) - e.h4), qmax = Ce * (P.tr - Te) * (1 - Math.exp(-UAe / Ce)), ftp = qtp >= qmax ? 1 : -Math.log(Math.max(1e-6, 1 - qtp / (Ce * (P.tr - Te)))) * Ce / UAe;
      e.SH = clamp((P.tr - Te) * (1 - Math.exp(-0.45 * (1 - Math.min(1, ftp)) * UAe / Ce)), 0.5, P.tr - Te - 0.3);
    }
    const s1 = R.sup(Te, e.SH), h1 = s1.h, h2 = h1 + (R.hIs(e.pe, h1, e.pc) - h1) / eta, Qe = e.m * (h1 - e.h4), W = e.m * (h2 - h1), Qc = Qe + 0.9 * W;
    const TcN = P.ta + Qc / ((1 - Math.exp(-UAc / Cc)) * Cc) + (f === "nc" ? 0 : 0);
    o = { R, Te, Tc, ...e, starved, h1, h2, Qe, W, Qc, Ce, Cc, UAe, UAc, Ve, Vc, T2: R.tPH(e.pc, h2).t, flood, chg, Wel: W / 0.88 + 0.12 + 0.18, fsh: qAir(Te, e.SH).fsh };
    const nTc = clamp(lerp(Tc, TcN, 0.75), P.ta + 1, R.tmax - 2); if (Math.abs(nTc - Tc) < 0.03) { Tc = nTc; break; } Tc = nTc;
  }
  o.Tc = Tc; o.tco = P.tr - o.Qe / o.Ce; o.tca = P.ta + o.Qc / o.Cc; o.TD = Tc - P.ta; o.dTe = P.tr - o.Te; o.TcP = R.tsat(o.pc); o.T3 = Tc - o.SC;
  const lm = (a, b) => Math.abs(a - b) < 1e-3 ? a : (a - b) / Math.log(a / b);
  o.lmE = lm(P.tr - o.Te, Math.max(0.05, o.tco - o.Te)); o.lmC = lm(Math.max(0.05, Tc - P.ta), Math.max(0.05, Tc - o.tca)); o.UAeEff = o.Qe / Math.max(0.05, o.lmE); o.UAcEff = o.Qc / Math.max(0.05, o.lmC);
  o.bub = o.SC < 1 || f === "restr"; o.dTdr = f === "restr" ? 4 + 0.05 * (o.pc - o.pe) / 10 : 0.2;
  return o;
}
function HX(X) {
  const p = X.p, bag = [];
  const cuM = X.mat("#c2773a", { m: 0.75, r: 0.32 }), insM = X.mat("#111827", { r: 0.85 }), brass = X.mat("#b8862b", { m: 0.7, r: 0.35 }), panel = X.mat("#f1f5f9", { r: 0.5 });
  /* ---------- хүйтэн агуулах ---------- */
  X.add(X.box(6.4, 0.25, 4.4, panel), -4.7, 0, -1.0); X.add(X.box(6.4, 0.2, 4.4, panel), -4.7, 4.6, -1.0);
  X.add(X.box(6.4, 4.6, 0.2, panel), -4.7, 0.2, -3.1); X.add(X.box(0.2, 4.6, 4.4, panel), -7.8, 0.2, -1.0); X.add(X.box(0.2, 4.6, 4.4, panel), -1.6, 0.2, -1.0);
  X.tag(X.add(X.box(6.0, 4.4, 0.06, X.glass()), -4.7, 0.25, 1.15), "Хүйтэн агуулах (сургалтын тунгалаг хана) — дулаалгатай сэндвич хавтан 100 мм");
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) X.add(X.box(1.0, 0.7, 0.9, ["#d97706", "#a16207", "#b45309"][(i + j) % 3], { r: 0.8 }), -6.6 + i * 1.3, 0.25 + j * 0.72, -0.2);
  const UC = unitCooler(X, 3.2, 1.4, 1.1, 2, bag); X.add(UC.g, -4.7, 3.0, -2.45); X.tag(UC.coil, "Агаар хөргөгч ууршуулагч (ламелийн алхам 6 мм)");
  const frostM = own(X, "#f8fafc", { op: 0, r: 0.9 }); bag.push(frostM); const frostL = X.add(X.box(3.0, 1.16, 0.34, frostM), -4.7, 3.12, -2.47);
  const heatM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0 }); bag.push(heatM); for (const y of [3.3, 3.75, 4.2]) X.add(X.box(3.0, 0.04, 0.04, heatM), -4.7, y, -2.72);
  X.tag(frostL, "Цан — ламелийн хооронд хуримтлагдаж агаарын урсгал ба UA-г бууруулна");
  const tray = X.add(X.box(3.2, 0.08, 1.1, "#94a3b8", { m: 0.5 }), -4.7, 2.92, -2.45); X.tag(tray, "Ус зайлуулах тавиур (гэсгээлтийн ус)");
  const drops = []; for (let i = 0; i < 8; i++) { const d0 = X.add(X.sphere(0.04, "#7dd3fc", { seg: 8 }), -5.9 + i * 0.35, 2.9, -2.2); d0.visible = false; drops.push(d0); }
  const rScr = X.screen(1.1, 0.42, { px: 220, bg: "#020617", fg: "#7dd3fc" }); X.add(rScr.mesh, -2.4, 3.6, 1.2); X.tag(rScr.mesh, "Агуулахын температурын заагч");
  /* ---------- конденсацын агрегат ---------- */
  const CU = new T.Group(); X.add(CU, 5.3, 0.3, -1.9);
  const sh = X.mat("#cbd5e1", { m: 0.25, r: 0.45 }); CU.add(X.box(4.2, 0.15, 2.2, "#334155"));
  const ft = finTex(X, bag); ft.repeat.set(6, 3); const ccM = own(X, "#cbd5e1", { map: ft, r: 0.55, m: 0.3 }); bag.push(ccM);
  const ccoil = X.box(4.0, 2.4, 0.2, ccM); ccoil.position.set(0, 0.15, -1.0); CU.add(ccoil); X.tag(ccoil, "Агаарын хөргөлттэй конденсатор (2 сэнс, 4200 м³/ц)");
  const top = X.box(4.2, 0.1, 2.2, sh); top.position.y = 2.6; CU.add(top);
  const fans = []; for (const x of [-1.0, 1.0]) { const ring = X.cyl(0.85, 0.85, 0.1, "#334155", { open: true, seg: 28 }); ring.rotation.x = Math.PI / 2; ring.position.set(x, 1.4, -0.75); CU.add(ring); const fr = fanRotor(X, 0.8, 4, "#475569"); fr.position.set(x, 1.4, -0.82); CU.add(fr); fans.push(fr); }
  X.tag(fans[0], "Конденсаторын сэнс 1"); X.tag(fans[1], "Конденсаторын сэнс 2");
  const comp = X.cyl(0.32, 0.32, 1.1, "#1f2937", { m: 0.35, r: 0.45 }); comp.position.set(-1.2, 0.15, 0.4); CU.add(comp); X.tag(comp, "Scroll компрессор (12 м³/ц)");
  const rcv = barrel(X, 1.6, 0.2, X.mat("#5b7a99", { m: 0.4 }), CU); rcv.position.set(0.8, 0.45, 0.6); X.tag(rcv.children[0], "Шингэний ресивер");
  const drier = X.cyl(0.1, 0.1, 0.55, "#64748b", { m: 0.5 }); drier.rotation.z = Math.PI / 2; X.add(drier, -0.4, 1.0, 0.6); X.tag(drier, "Хуурайшуулагч шүүлтүүр — бөглөрвөл өмнө/хойно ΔT үүснэ");
  const sgM = own(X, "#fbbf24", { r: 0.1, e: "#78350f", ei: 0.25 }); bag.push(sgM); const sgl = X.add(new T.Mesh(new T.CircleGeometry(0.09, 20), sgM), -1.1, 1.0, 0.72); X.tag(sgl, "Харах шил — бөмбөлөг: дутуу цэнэг эсвэл шүүлтүүр бөглөрөлт");
  const txv = new T.Group(); X.add(txv, -2.6, 3.4, -2.3); { const b = X.box(0.3, 0.28, 0.28, brass); b.position.y = -0.14; txv.add(b); const hd = X.cyl(0.17, 0.17, 0.08, "#9ca3af", { m: 0.6 }); hd.position.y = 0.14; txv.add(hd); }
  const eev = new T.Group(); X.add(eev, -2.6, 3.4, -2.3); { const b = X.box(0.3, 0.28, 0.28, brass); b.position.y = -0.14; eev.add(b); const mt = X.cyl(0.14, 0.14, 0.45, "#111827"); mt.position.y = 0.14; eev.add(mt); }
  X.tag(txv.children[0], "TXV — колбын даралт = SH-ийн хэмжүүр, пүрш = статик SH"); X.tag(eev.children[0], "EEV — алхамт мотортой, SH-ийг контроллер (PID) барина");
  /* ---------- хоолой, урсгал ---------- */
  const PTH = [
    [[-3.1, 3.7, -2.3], [-1.3, 3.7, -2.3], [-1.3, 3.7, -0.4], [3.2, 3.7, -0.4], [3.2, 1.0, -1.5], [3.2, 1.0, -1.5]],
    [[3.2, 1.55, -1.5], [3.2, 2.2, -2.6], [5.0, 2.2, -2.75]],
    [[6.4, 0.7, -2.75], [6.4, 0.75, -1.3], [4.4, 0.75, -1.3], [3.6, 1.3, -1.3], [2.4, 1.3, -1.3], [2.4, 3.4, -1.3], [-1.3, 3.4, -1.3], [-1.3, 3.4, -2.3], [-2.45, 3.4, -2.3]],
    [[-2.75, 3.3, -2.3], [-3.1, 3.3, -2.3], [-6.3, 3.4, -2.25], [-6.3, 3.7, -2.25], [-3.1, 3.7, -2.3]],
  ];
  pipe(X, PTH[0].slice(0, 4), 0.1, insM); pipe(X, [[3.2, 3.7, -0.4], [3.2, 1.55, -0.4], [3.2, 1.55, -1.5]], 0.1, insM); pipe(X, PTH[1], 0.06, cuM); pipe(X, PTH[2].slice(1), 0.05, cuM);
  const FL = flow(X, PTH, bag, { dens: 3, r: 0.06 });
  const AIR = flow(X, [[[-4.7, 3.7, -1.3], [-4.7, 3.7, 0.4], [-4.7, 1.8, 0.6]], [[-6.2, 3.7, -1.3], [-6.2, 3.7, 0.3], [-6.4, 1.8, 0.4]], [[3.4, 1.7, -2.6], [3.4, 1.7, -0.3], [3.4, 2.4, 0.8]], [[5.4, 1.7, -2.6], [5.4, 1.7, -0.3], [5.4, 2.4, 0.8]]], bag, { dens: 2.2, r: 0.07 });
  /* ---------- багаж ---------- */
  const brd = new T.Group(); X.add(brd, 6.8, 0.3, 0.9); brd.rotation.y = -0.45; brd.add(X.box(2.6, 0.12, 0.6, "#475569")); const bp = X.box(2.6, 3.0, 0.1, "#e2e8f0"); bp.position.set(0, 0.12, 0.1); brd.add(bp);
  const G = [0, 1].map((i) => { const gg = gauge(X, 0.42, bag, { needle: i ? "#dc2626" : "#1d4ed8", ring: i ? "#b91c1c" : "#1d4ed8" }); gg.g.position.set(-0.6 + 1.2 * i, 2.45, 0.2); brd.add(gg.g); return gg; });
  const tScr = X.screen(2.3, 1.2, { px: 420, bg: "#04130d", fg: "#7dffb2", align: "left" }); tScr.mesh.position.set(0, 1.05, 0.16); brd.add(tScr.mesh); X.tag(tScr.mesh, "Термометр: T сорох, T шингэн, агаарын T орох/гарах");
  const mon = X.monitor({ w: 3.6, h: 2.25 }); X.add(mon.g, 0.0, 0.1, 2.9); X.tag(mon.mesh, "T–A профиль (ууршуулагч, конденсатор), хавхлагын шинж, оношилгоо");
  const lbW = X.label("", [-4.7, 5.2, -1.0], { cls: "hot" }); lbW.show(false); X.label("Агаар хөргөгч", [-4.7, 4.75, -2.0]); X.label("Конденсацын агрегат", [5.3, 3.3, -1.5]);
  /* ---------- төлөв ---------- */
  const st = { on: false, def: 0, drip: 0, th: 0, Te: 0, Tc: 0, SH: 0, SC: 0, m: 0, Qe: 0, frost: 0, hid: null, fast: false, plotT: 0, scrT: 0, monK: "", rec: 0, tr: 0, kwh: 0 };
  let S = null, rnd = rng(23);
  const Pm = () => ({ ref: p.ref, tr: +p.tr, ta: +p.ta, valve: p.valve, shs: +p.shs, foul: +p.foul, f: p.fault === "hid" ? (st.hid || "none") : p.fault, frost: st.frost });
  const fK = () => Pm().f;
  function solve() { S = hxSolve(Pm()); }
  function eq() { const R = S.R, t = (+p.tr + +p.ta) / 2; return { Te: R.tsat(R.psat(+p.tr)), Tc: R.tsat(R.psat(t)) }; }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, on = st.on && !st.def, D = S, tr = +p.tr, ta = +p.ta; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const half = (W - 24) / 2, ph = H * 0.52;
    txt(c, "Ууршуулагч: T–A", 14, 22, { f: F(22, 800), c: "#93c5fd" }); txt(c, "Конденсатор: T–A", 18 + half, 22, { f: F(22, 800), c: "#fca5a5" });
    if (on) {
      const fsh = D.fsh, Te = st.Te, A = []; for (let i = 0; i <= 20; i++) { const x = i / 20; A.push([x, Te + D.SH * clamp((x - (1 - fsh)) / Math.max(0.01, fsh), 0, 1) ** 1.5]); }
      gplot(c, 6, 38, half, ph, [{ pts: [[0, tr], [1, D.tco]], c: "#38bdf8", w: 3 }, { pts: A, c: "#f472b6", w: 3.5 }], { xr: [0, 1], yr: [Math.min(Te, D.tco) - 4, tr + 4], fs: 15, bg: "#0f172a", xl: "A / A_нийт", yl: "T, °C",
        over: (sx, sy) => txt(c, `ΔT_lm = ${nf(D.lmE, 1)} K · UA = ${nf(D.UAeEff * 1000, 0)} Вт/К · Q₀ = ${nf(D.Qe, 2)} кВт`, sx(0.02), sy(tr + 2.5), { f: F(15, 700), c: "#fde047" }) });
      const Tc = st.Tc, B = [[0, D.T2], [0.12, Tc], [0.85 - D.flood * 0.6, Tc], [1, Tc - D.SC]];
      gplot(c, 12 + half, 38, half, ph, [{ pts: [[1, ta], [0, D.tca]], c: "#fb923c", w: 3 }, { pts: B, c: "#f87171", w: 3.5 }], { xr: [0, 1], yr: [ta - 4, Math.min(D.T2, Tc + 40) + 4], fs: 15, bg: "#0f172a", xl: "A / A_нийт", yl: "T, °C",
        over: (sx, sy) => txt(c, `TD = T_к − T_гадна = ${nf(D.TD, 1)} K · ΔT_lm = ${nf(D.lmC, 1)} K`, sx(0.03), sy(ta - 2), { f: F(15, 700), c: "#fde047" }) });
    } else txt(c, st.def ? "ГЭСГЭЭЛТ — компрессор зогссон" : "Систем зогссон", W / 2, 38 + ph / 2, { f: F(30, 800), c: "#fca5a5", a: "center" });
    // хавхлагын шинж
    const y2 = 44 + ph, h2 = H - y2 - 6, sh0 = +p.shs, ev = p.valve === "eev";
    const vline = ev ? [[sh0, 0], [sh0, 100]] : [[sh0, 0], [sh0 + 4, 100], [sh0 + 10, 100]];
    const u = on ? clamp(D.u * 100, 0, 100) : 0;
    gplot(c, 6, y2, half, h2, [{ pts: vline, c: "#a3e635", w: 3 }, { pts: on ? [[st.SH, u]] : [], c: "#fde047", dots: 8, line: false }], { xr: [0, Math.max(20, sh0 + 12)], yr: [0, 110], fs: 14, bg: "#0f172a", xl: "SH, K", yl: "нээлт, %",
      over: (sx, sy) => txt(c, ev ? "EEV: SH = SP (PID)" : "TXV: статик SH + 4 K нээлтийн SH", sx(0.5), sy(103), { f: F(14, 700), c: "#a3e635" }) });
    const L = [["p₀ / p_к, бар", on ? `${nf((S.R.psat(st.Te) - PUB) / 100, 2)} / ${nf((S.R.psat(st.Tc) + (fK() === "nc" ? 160 : 0) - PUB) / 100, 1)}` : "—"], ["SH / SC, K", on ? `${nf(st.SH, 1)} / ${nf(st.SC, 1)}` : "—"],
      ["ΔT ууршуулагч / TD", on ? `${nf(tr - st.Te, 1)} / ${nf(st.Tc - ta, 1)} K` : "—"], ["Харах шил", on ? (D.bub ? "бөмбөлөгтэй" : "тунгалаг") : "—", on && D.bub ? "#fca5a5" : null], ["ΔT шүүлтүүр", on ? `${nf(D.dTdr, 1)} K` : "—", on && D.dTdr > 2 ? "#fca5a5" : null]];
    infoBox(c, 18 + half, y2 + 4, half - 14, L, { fs: 16, lh: Math.min(30, (h2 - 18) / 5) });
    mon.refresh();
  }
  function drawScr() {
    const on = st.on && !st.def, n = (v) => nf(v + gss(rnd) * 0.08, 1);
    tScr.set([`T1 сорох  ${on ? n(st.Te + st.SH) : n(+p.tr)} °C`, `T3 шингэн ${on ? n(st.Tc - st.SC) : n(+p.ta)} °C`, `Агаар ${nf(+p.tr, 1)} → ${on ? n(S.tco) : "—"}`, `Конд ${nf(+p.ta, 1)} → ${on ? n(S.tca) : "—"}`]);
    rScr.set(`${nfs(st.tr, 1)}°C`);
  }
  function record() {
    if (!st.on || st.def) { X.note("Систем ажиллаж байх үед бүртгэнэ", true); return; }
    const e = () => gss(rnd) * 0.1, f = fK();
    X.row([p.fault === "hid" ? "?" : HXF[f].split(" ")[0], p.valve.toUpperCase(), nf(+p.tr, 0), nf(+p.ta, 0), `${nf((S.pe - PUB) / 100 + e() * 0.1, 2)} / ${nf((S.pc - PUB) / 100 + e() * 0.2, 1)}`, nf(st.SH + e(), 1), nf(st.SC + e(), 1), nf(st.Tc - +p.ta + e(), 1), nf(S.Qe, 2), nf(S.UAeEff * 1000, 0), nf(st.frost, 2), nf(S.T2, 0)]);
    st.rec++; X.step(2);
  }
  function check() {
    if (p.fault !== "hid" || !st.hid) { X.note("Эхлээд «Нууц гэмтэл» товчоор санамсаргүй гэмтэл оруулна уу", true); return; }
    const ok = p.ans === st.hid;
    X.result(`<b>Оношилгоо: ${ok ? "ЗӨВ ✔" : "буруу ✘"}.</b> Нууц гэмтэл — <b>${HXF[st.hid]}</b>. Шинж: p₀ ${nf((S.pe - PUB) / 100, 2)} бар, p_к ${nf((S.pc - PUB) / 100, 1)} бар, SH ${nf(S.SH, 1)} K, SC ${nf(S.SC, 1)} K, TD ${nf(S.TD, 1)} K, ΔT_ууршуулагч ${nf(S.dTe, 1)} K, харах шил ${S.bub ? "бөмбөлөгтэй" : "тунгалаг"}, T₂ ${nf(S.T2, 0)} °C. ` +
      ({ under: "Дутуу цэнэг: p₀ ба p_к бага, SH их, SC ≈ 0, бөмбөлөг.", over: "Илүү цэнэг: SC их, p_к өндөр (конденсатор шингэнээр дүүрнэ), SH хэвийн.", restr: "Бөглөрөлт: шүүлтүүрийн өмнө/хойно ΔT > 2 K, SH их, SC хэвийн/их, бөмбөлөг.", nc: "Конденсацгүй хий: p_к нь T₃ + SC-тэй тохирохгүй өндөр, SC хэвийн.", cfan: "Конденсаторын сэнс: TD > 20 K, p_к өндөр, COP буурна.", efan: "Ууршуулагчийн сэнс: ΔT_ууршуулагч их, p₀ бага, SH бага (шингэн буцах аюул).", bulb: "Колбын цэнэг алдагдсан: хавхлага хаагдаж p₀ маш бага, SH маш их." }[st.hid] || ""));
    X.step(5); X.note(ok ? "Зөв оношиллоо!" : "Буруу — шинж тэмдгүүдийг дахин харьцуул", !ok);
  }
  function onParam(k) {
    if (k === "fault" && p.fault !== "hid") st.hid = null; if (k === "fault" && p.fault !== "none") X.step(5);
    solve(); st.monK = ""; if (k === "valve") X.step(3);
    txv.visible = p.valve === "txv"; eev.visible = p.valve === "eev";
  }
  const I = {
    title: "Ууршуулагч ба конденсатор: ΔT_lm, UA, хэт халалт (TXV/EEV), цан ба гэсгээлт, оношилгоо",
    goal: "Хүйтэн агуулахын хөргөлтийн системд <b>ууршуулагч ба агаарын хөргөлттэй конденсаторын</b> дулааны тэнцэл, ΔT<sub>lm</sub>, UA-г хэмжиж; <b>TXV ба EEV</b>-ийн хэт халалтын шинж, <b>цан хуримтлал</b> (UA ба агаарын урсгалын бууралт), <b>гэсгээлт</b>, конденсаторын даралт ↔ орчны температур (TD 10–15 K), бохирдлыг судалж, <b>нууц гэмтлийг шинж тэмдгээр оношилно</b>.",
    kit: ["Хүйтэн агуулах (сэндвич хавтан), агаар хөргөгч ууршуулагч 2 сэнстэй, цахилгаан гэсгээгч", "Конденсацын агрегат: scroll компрессор, 2 сэнстэй конденсатор, ресивер, шүүлтүүр, харах шил", "TXV (дотоод тэнцвэржүүлэлттэй) ба EEV (алхамт мотор + контроллер)", "Манометрийн коллектор, хавчаартай термометрүүд (T сорох, T шингэн, агаар)", "T–A профиль ба оношилгооны дэлгэц"],
    theory: `<p><b>Дулааны тэнцэл:</b> агаарын тал Q = ṁ<sub>а</sub>c<sub>p</sub>(t<sub>1</sub> − t<sub>2</sub>), хөргөгчийн тал Q₀ = ṁ(h₁ − h₄). Q = UA·ΔT<sub>lm</sub>, ΔT<sub>lm</sub> = (ΔT<sub>1</sub> − ΔT<sub>2</sub>)/ln(ΔT<sub>1</sub>/ΔT<sub>2</sub>); фазын шилжилттэй солилцуурт ε = 1 − e<sup>−NTU</sup>, NTU = UA/C<sub>агаар</sub>.</p>
<p><b>Хэт халалт:</b> SH = T<sub>сорох</sub> − T₀. TXV: колбын даралт p<sub>b</sub> = p<sub>sat</sub>(T₀ + SH) ба пүрш/ууршилтын даралтын тэнцвэр — нээлт ∝ (SH − SH<sub>статик</sub>), бүрэн нээлтэд ≈ 4 K нэмэгдэнэ. EEV: SH-ийг PID-ээр тогтоосон утгад барина (MSS хүртэл бууруулж болно). Ууршуулагчийн SH бүс нь талбайн нэг хэсгийг «эзэлж» UA-г бууруулна.</p>
<p><b>Конденсатор:</b> T<sub>к</sub> ≈ T<sub>гадна</sub> + TD, TD = 10–15 K (хэвийн). Бохирдол, сэнсний гэмтэл → TD өснө. Илүү цэнэг → шингэн конденсаторын хэсгийг дүүргэж SC өснө. <b>Цан:</b> гадаргуугийн T &lt; 0 °C ба T &lt; t<sub>dp</sub> үед; агаарын эсэргүүцэл өсч V̇ буурна → T₀ буурна; гэсгээлт (цахилгаан халаагч) — T<sub>ороомог</sub> ≈ +8 °C хүртэл.</p>
<p><b>Оношилгооны хүснэгт:</b> дутуу цэнэг (p₀↓, SH↑, SC↓, бөмбөлөг) · илүү цэнэг (SC↑, p<sub>к</sub>↑) · шүүлтүүр бөглөрөл (ΔT<sub>шүүлтүүр</sub>↑, SH↑) · конденсацгүй хий (p<sub>к</sub>↑, SC хэвийн) · конд. сэнс (TD↑) · ууршуулагчийн сэнс (ΔT↑, SH↓) · колбын цэнэг (p₀↓↓, SH↑↑).</p>`,
    safety: "Гэсгээх халаагч 230 В — агрегатыг тасалсны дараа үйлчилнэ. Хүйтэн агуулахад ганцаараа удаан бүү бай, хаалганы дотор онгойлгох бариул шалга. Манометрийн шланг залгахад нүдний шил, бээлий. Конденсаторын сэнсний сүлжээг нээхгүй.",
    steps: ["Агуулахын T, орчны T, хавхлагын төрлийг сонгож «Асаах» — тогтворжихыг хүлээнэ.",
      "Ууршуулагч ба конденсаторын дулааны тэнцэл, ΔT_lm, UA-г T–A профилээс тооцно.",
      "TXV-ийн статик SH-ийг өөрчилж SH, Q₀, UA-ийн өөрчлөлтийг «Бүртгэх».",
      "Хавхлагыг EEV болгож SH-ийн тогтоосон утгыг бууруулахад Q₀ хэрхэн өсөхийг харьцуулна.",
      "Хэдэн цаг ажиллуулж цан хуримтлахад T₀, Q₀ буурахыг ажиглаад «Гэсгээх».",
      "«Нууц гэмтэл» — шинж тэмдгээр оношилж хариултаа сонгоод «Шалгах»."],
    params: [
      { k: "ref", n: "Хөргөлтийн бодис", opts: [["R404A", "R404A"], ["R134a", "R134a"], ["R290", "R290"]], v: "R404A" },
      { k: "tr", n: "Агуулахын агаарын T (ууршуулагчийн орох)", u: "°C", min: -25, max: 12, step: 1, v: 2 },
      { k: "ta", n: "Гаднах агаарын T (конденсатор)", u: "°C", min: 10, max: 43, step: 1, v: 30 },
      { k: "valve", n: "Өргөсгөх хавхлага", opts: [["txv", "TXV (терморегуляторт)"], ["eev", "EEV (электрон)"]], v: "txv" },
      { k: "shs", n: "SH: TXV статик / EEV тогтоосон", u: "K", min: 2, max: 12, step: 0.5, v: 5 },
      { k: "foul", n: "Конденсаторын бохирдол", u: "%", min: 0, max: 60, step: 5, v: 0 },
      { k: "fault", n: "Гэмтэл оруулах", opts: [["none", "Гэмтэлгүй"], ["under", "Дутуу цэнэг"], ["over", "Илүү цэнэг"], ["restr", "Шүүлтүүр бөглөрсөн"], ["nc", "Конденсацгүй хий"], ["cfan", "Конд. сэнс эвдэрсэн"], ["efan", "Ууршуулагчийн сэнс эвдэрсэн"], ["bulb", "TXV колбын цэнэг алдагдсан"], ["hid", "Нууц (санамсаргүй)"]], v: "none" },
      { k: "ans", n: "Миний онош (нууц гэмтэлд)", opts: [["under", "Дутуу цэнэг"], ["over", "Илүү цэнэг"], ["restr", "Шүүлтүүр бөглөрсөн"], ["nc", "Конденсацгүй хий"], ["cfan", "Конд. сэнс"], ["efan", "Ууршуулагчийн сэнс"], ["bulb", "TXV колбын цэнэг"]], v: "under" },
    ],
    actions: [{ k: "run", n: "Асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "def", n: "Гэсгээх", icon: "play" }, { k: "fast", n: "×10 хурдасгах", icon: "play" }, { k: "hid", n: "Нууц гэмтэл", icon: "play" }, { k: "chk", n: "Шалгах", icon: "play" }],
    chart: { x: "Хугацаа, ц", y: "T₀ °C · SH K · Q₀ кВт · цан мм", type: "line", series: [{ n: "T₀", c: "#2563eb" }, { n: "SH", c: "#16a34a" }, { n: "Q₀", c: "#e11d48" }, { n: "цан", c: "#94a3b8" }] },
    cols: ["Гэмтэл", "Хавхлага", "T_агуулах", "T_гадна", "p₀ / p_к, бар", "SH, K", "SC, K", "TD, K", "Q₀, кВт", "UA_у, Вт/К", "Цан, мм", "T₂, °C"],
    view: { pos: [-0.4, 9.6, 15.6], target: [-0.4, 2.0, -1.0] },
    reset() {
      Object.assign(st, { on: false, def: 0, drip: 0, frost: 0, hid: null, fast: false, plotT: 0, t: 0, monK: "", rec: 0, kwh: 0 }); rnd = rng(23); solve(); const q = eq();
      st.Te = q.Te; st.Tc = q.Tc; st.SH = 0; st.SC = 0; st.tr = +p.tr; X.plotClear(); X.result(null);
      X.act("run", { n: "Асаах", icon: "play", on: false }); X.act("fast", { n: "×10 хурдасгах", on: false }); txv.visible = p.valve === "txv"; eev.visible = !txv.visible; drawMon(); drawScr(); X.step(0);
    },
    onParam,
    onAction(k) {
      if (k === "run") { st.on = !st.on; X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); if (st.on) X.step(0); st.monK = ""; }
      if (k === "rec") record();
      if (k === "fast") { st.fast = !st.fast; X.act("fast", { n: st.fast ? "Хэвийн хурд" : "×10 хурдасгах", on: st.fast }); }
      if (k === "def") { if (!st.on) { X.note("Систем ажиллаж байх үед гэсгээнэ", true); return; } st.def = 1; X.note("Цахилгаан гэсгээлт: соленоид хаагдаж (pump-down), халаагч асав"); X.step(4); }
      if (k === "hid") { const ks = Object.keys(HXF).filter((q) => q !== "none"); st.hid = ks[Math.floor(rnd() * ks.length)]; X.setParam("fault", "hid"); solve(); st.monK = ""; if (!st.on) I.onAction("run"); X.note("Нууц гэмтэл оруулав — шинж тэмдгийг уншиж онош сонгоно уу"); X.result(null); }
      if (k === "chk") check();
    },
    tick(dt) {
      const sp = st.fast ? 1200 : 120, ds = dt * sp, a = 1 - Math.exp(-ds / 150); st.t += ds;
      // цан ба гэсгээлт
      const Ts = st.Te + 2, Wair = Wtr(+p.tr, 0.85), Ws = Wpv(pws(Math.min(Ts, 0)), PUB);
      if (st.on && !st.def && Ts < 0) st.frost = Math.min(4, st.frost + Math.max(0, Wair - Ws) * 1000 * 0.9 * (fK() === "efan" ? 1.6 : 1) * ds / 3600);
      if (st.def === 1) { st.frost = Math.max(0, st.frost - 6 * ds / 3600); if (st.frost <= 0) { st.def = 2; st.drip = 300; } }
      else if (st.def === 2) { st.drip -= ds; if (st.drip <= 0) { st.def = 0; X.note("Гэсгээлт дууслаа — ус зайлуулсны дараа хөргөлт сэргэв"); } }
      if (Math.abs(st.frost - (st.lastF || 0)) > 0.04) { st.lastF = st.frost; solve(); }
      const run = st.on && !st.def, q = eq();
      st.Te = lerp(st.Te, run ? S.Te : st.def ? Math.min(10, st.Te + ds / 60) : q.Te, run ? a : a * 0.5); st.Tc = lerp(st.Tc, run ? S.Tc : q.Tc, a);
      st.SH = lerp(st.SH, run ? S.SH : 0, a); st.SC = lerp(st.SC, run ? S.SC : 0, a);
      st.tr = lerp(st.tr, +p.tr + (st.def ? 3 : 0), 1 - Math.exp(-ds / 1800));
      if (run && Math.abs(st.Te - S.Te) < 0.2) X.step(1);
      if (st.frost > 1.5) X.step(4);
      if (st.on && (st.plotT += ds) > 240) { st.plotT = 0; const th = st.t / 3600; X.plot(0, +th.toFixed(3), +st.Te.toFixed(2)); X.plot(1, +th.toFixed(3), +st.SH.toFixed(2)); X.plot(2, +th.toFixed(3), +(run ? S.Qe : 0).toFixed(3)); X.plot(3, +th.toFixed(3), +st.frost.toFixed(3)); }
      // хөдөлгөөн
      const fe = run && fK() !== "efan" ? 1 : 0; UC.fans.forEach((f) => (f.rotation.z += dt * 20 * fe));
      fans.forEach((f, i) => (f.rotation.z += dt * 16 * (run && !(fK() === "cfan" && i === 1) ? 1 : 0)));
      FL.set(0, run ? 1.6 : 0, "#60a5fa"); FL.set(1, run ? 2 : 0, "#ef4444"); FL.set(2, run ? 0.9 : 0, S.bub ? "#fde68a" : "#f59e0b"); FL.set(3, run ? 1.2 : 0, "#7dd3fc"); FL.tick(dt);
      AIR.set(0, fe * 2, "#bfdbfe"); AIR.set(1, fe * 2, "#bfdbfe"); AIR.set(2, run ? 2.4 : 0, "#fed7aa"); AIR.set(3, run && fK() !== "cfan" ? 2.4 : 0, "#fed7aa"); AIR.tick(dt);
      frostM.opacity = clamp(st.frost / 3, 0, 0.92); frostL.visible = st.frost > 0.03; setEm(X, heatM, "#ef4444", st.def === 1 ? 1.6 : 0);
      st.drT = (st.drT || 0) + dt; drops.forEach((d0, i) => { d0.visible = st.def > 0; if (d0.visible) d0.position.y = 2.9 - ((st.drT * 1.4 + i * 0.37) % 1) * 2.6; });
      setCol(X, sgM, run && S.bub ? "#f1f5f9" : "#fbbf24"); setCol(X, ccM, `rgb(${Math.round(lerp(203, 140, +p.foul / 60))},${Math.round(lerp(213, 118, +p.foul / 60))},${Math.round(lerp(225, 84, +p.foul / 60))})`);
      G[0].set((S.R.psat(st.Te) - PUB) / 100); G[1].set((S.R.psat(st.Tc) + (run && fK() === "nc" ? 160 : 0) - PUB) / 100);
      const w = st.def ? "Гэсгээлт явагдаж байна" : run && S.SH < 1.5 ? "SH ≈ 0 — шингэн компрессор руу буцаж байна!" : run && S.Tc - +p.ta > 22 ? "TD хэт их — конденсаторыг шалга" : run && st.frost > 2.5 ? "Цан их — гэсгээх шаардлагатай" : run && S.SH > 18 ? "SH хэт их — ууршуулагч өлсөж байна" : "";
      setL(lbW, w); lbW.show(!!w);
      st.scrT += dt; if (st.scrT > 0.4) { st.scrT = 0; drawScr(); const key = [st.Te.toFixed(1), st.Tc.toFixed(1), st.SH.toFixed(1), st.def, st.on, p.valve, p.shs, S.Qe.toFixed(2)].join("|"); if (key !== st.monK) { st.monK = key; drawMon(); } }
    },
    read() {
      const run = st.on && !st.def, R = S.R;
      if (!G[0].key) { G[0].draw(-1, R.key === "R134a" ? 10 : 20, "бар", "p₀"); G[1].draw(-1, R.key === "R134a" ? 30 : 40, "бар", "p_к"); }
      return [["Ууршилт T₀ / конденсац T_к", `${nfs(st.Te, 1)} / ${nf(st.Tc, 1)}`, "°C"], ["Хэт халалт SH / хэт хөргөлт SC", `${nf(st.SH, 1)} / ${nf(st.SC, 1)}`, "K"],
        ["ΔT ууршуулагч (t_агаар − T₀)", run ? nf(+p.tr - st.Te, 1) : "—", "K"], ["TD конденсатор (T_к − t_гадна)", run ? nf(st.Tc - +p.ta, 1) : "—", "K"],
        ["Q₀ / Q_к", run ? `${nf(S.Qe, 2)} / ${nf(S.Qc, 2)}` : "—", "кВт"], ["ΔT_lm у / к", run ? `${nf(S.lmE, 1)} / ${nf(S.lmC, 1)}` : "—", "K"], ["UA ууршуулагч / конденсатор", run ? `${nf(S.UAeEff * 1000, 0)} / ${nf(S.UAcEff * 1000, 0)}` : "—", "Вт/К"],
        ["Агаарын урсгал у / к", `${nf(S.Ve * 3600, 0)} / ${nf(S.Vc * 3600, 0)}`, "м³/ц"], ["Хавхлагын нээлт", run ? nf(clamp(S.u, 0, 1.5) * 100, 0) : "—", "%"], ["Цан", nf(st.frost, 2), "мм"],
        ["Шахалт T₂ / COP", run ? `${nf(S.T2, 0)} °C / ${nf(S.Qe / S.Wel, 2)}` : "—"], ["Төлөв", st.def === 1 ? "гэсгээлт" : st.def === 2 ? "ус зайлуулалт" : st.on ? "хөргөлт" : "зогссон"]];
    },
    busy: () => st.on,
    snap: () => ({ on: st.on, def: st.def, frost: +st.frost.toFixed(3), hid: st.hid, t: Math.round(st.t) }),
    load(s) { if (!s) return; st.on = !!s.on; st.def = s.def || 0; st.frost = fin(+s.frost); st.hid = s.hid || null; st.t = fin(+s.t); solve(); X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); st.monK = ""; },
    dispose() { bag.forEach((m) => m.dispose && m.dispose()); bag.length = 0; },
  };
  shadow(X.g); return I;
}

/* ======================= prop — хөргөлтийн бодисын шинж ======================= */
const PREFS = ["R134a", "R410A", "R32", "R290", "R744", "R717", "R407C"];
const SAFE = { A1: "A1 — хоргүй, шатдаггүй", A2L: "A2L — хоргүй, бага шатамхай", A3: "A3 — хоргүй, өндөр шатамхай", B2L: "B2L — хортой, бага шатамхай" };
// Стандарт цикл (SH 5 K, SC 3 K, η_is 0.7); R744 нь T_к > 28 °C үед транскритик (Liao p_opt, T₃ = T_к)
function stdCyc(k, te, tc) {
  const R = ref(k);
  if (R.key === "R744" && tc > 27) { const pe = R.psat(te), pg = clamp(((2.778 - 0.0157 * te) * tc + (0.381 * te - 9.34)) * 100, 7500, 14000), s1 = R.sup(te, 5), h1 = s1.h, h2s = R.hIs(pe, h1, pg), h2 = h1 + (h2s - h1) / 0.7, h3 = R.h(tc, pg);
    const q0 = h1 - h3; return { R, te, tc, pe, pc: pg, h1, h2, h3, h4: h3, q0, w: h2 - h1, COP: q0 / (h2 - h1), T2: R.tPH(pg, h2).t, v1: s1.v, VCC: q0 / s1.v, PR: pg / pe, trans: true }; }
  return cyc1(R, te, Math.min(tc, R.tmax - 1), 5, 3, 0.7);
}
const METR = { vcc: ["VCC, кЖ/м³", (c) => c.VCC], cop: ["COP (η_is = 0.7)", (c) => c.COP], pc: ["p_к, бар (абс)", (c) => c.pc / 100], t2: ["T₂, °C", (c) => c.T2], gwp: ["GWP₁₀₀ (AR5)", (c) => c.R.gwp], pr: ["π = p_к/p₀", (c) => c.PR] };
const TASKS = [
  { q: "Супермаркетын төв систем: хөлдөөх −30 °C ба хөргөх −8 °C, хүн олонтой худалдааны танхим, EU F-gas: GWP < 150.", ok: ["R744"], why: "R744 — A1 (хүн олонтой газарт аюулгүй), GWP 1; транскритик/бустер схем. R717 B2L тул олон нийтийн барилгад хориотой, R290 их цэнэгтэй төв системд A3 тул хязгаарлагдана." },
  { q: "Мах боловсруулах үйлдвэрийн хөлдөөх агуулах 500 кВт, тусдаа машины өрөө, мэргэшсэн ажилтан, эрчим хүчний үр ашиг чухал.", ok: ["R717"], why: "R717 — хамгийн өндөр COP, q₀ ≈ 1100 кЖ/кг, GWP 0, хямд; хортой (B2L) тул машины өрөө, хийн мэдрэгч, яаралтай агааржуулалт заавал." },
  { q: "Орон сууцны хуваагдмал кондиционер 3.5 кВт, хүн амьдардаг өрөө, GWP < 750 шаардлагатай.", ok: ["R32", "R290"], why: "R32 (A2L, GWP 677) — өндөр VCC, жижиг хоолой; R290 (A3, GWP 3) цэнэгийн хязгаартай (IEC 60335-2-40) боломжтой. R410A GWP 1924 тул шаардлага хангахгүй." },
  { q: "Плагин хөргөгч витрин (дэлгүүр), цэнэг ≤ 150 г, GWP < 150.", ok: ["R290"], why: "R290 — GWP 3, сайн COP, бага цэнэгээр A3 бодисыг IEC 60335-2-89-д зөвшөөрнө." },
  { q: "Хуучин R22 системийг (тосыг POE болгож) орлуулах — даралт, хүчин чадал R22-той ойролцоо, температурын glide-ыг хүлээн зөвшөөрнө.", ok: ["R407C"], why: "R407C — R22-той ойролцоо даралт/хүчин чадал, A1; зеотроп (glide ≈ 5–7 K) тул шингэн фазаар цэнэглэнэ, гоожилтын дараа найрлага өөрчлөгдөнө." },
  { q: "Улаанбаатарт −30 °C-д ажиллах агаарын дулааны насосоор 65 °C халуун ус бэлтгэх.", ok: ["R744", "R290"], why: "R744 — хэт критик газ хөргөгчид усыг 10 → 65 °C хүртэл их ΔT-ээр халаахад тохирно (Lorenz цикл); R290 — нам T-д сайн, 65 °C хүрнэ." },
  { q: "Хуучин автомашины кондиционерт засвар хийх (анхны бодис), дунд даралттай систем.", ok: ["R134a"], why: "R134a — автомашины анхны бодис (шинэ загварт R1234yf, GWP < 1). Даралт бага, хоолой/шланг уян." },
];
function PROP(X) {
  const p = X.p, bag = [];
  /* ---------- баллоны тавиур ---------- */
  X.add(X.box(7.0, 0.2, 1.4, "#475569"), 4.25, 0, -2.4); X.add(X.box(7.0, 0.12, 0.12, "#94a3b8", { m: 0.6 }), 4.25, 2.0, -1.75);
  const cyls = PREFS.map((k, i) => {
    const d = RD[k], g = new T.Group(); X.add(g, 1.4 + i * 0.95, 0.2, -2.4);
    const m = own(X, d.col, { r: 0.4, m: 0.2 }); bag.push(m); const b = X.cyl(0.38, 0.38, 2.0, m, { seg: 24 }); g.add(b);
    const dm = X.sphere(0.38, m, { seg: 20 }); dm.scale.y = 0.6; dm.position.y = 2.0; g.add(dm);
    const vlv = X.cyl(0.1, 0.1, 0.3, "#b8862b", { m: 0.7 }); vlv.position.y = 2.2; g.add(vlv); const cap = X.cyl(0.22, 0.2, 0.32, "#334155", { open: true }); cap.position.y = 2.15; g.add(cap);
    const t = X.text(d.n.split(" ")[0], { w: 0.66, size: 60, color: "#0f172a", bg: "#f8fafc", bold: true }); t.position.set(0, 1.35, 0.385); g.add(t);
    const s = X.text(d.safe, { w: 0.4, size: 60, color: d.safe.startsWith("B") ? "#7f1d1d" : d.safe === "A3" ? "#b91c1c" : "#14532d", bg: "#fef3c7", bold: true }); s.position.set(0, 0.95, 0.385); g.add(s);
    X.tag(b, `${d.n}: ${SAFE[d.safe]}, GWP ${d.gwp} — дарж сонгох`, () => { X.setParam("ref", k); onParam("ref"); });
    return { g, m };
  });
  /* ---------- термостат ванн ба p–T эс ---------- */
  const bath = new T.Group(); X.add(bath, -0.6, 0.2, 1.0);
  bath.add(X.box(2.8, 0.25, 1.8, "#cbd5e1", { m: 0.3 })); for (const [x, w] of [[-1.35, 0.1], [1.35, 0.1]]) { const s = X.box(w, 1.7, 1.8, "#e2e8f0"); s.position.set(x, 0.25, 0); bath.add(s); }
  { const bk = X.box(2.8, 1.7, 0.1, "#e2e8f0"); bk.position.set(0, 0.25, -0.85); bath.add(bk); const fr = X.box(2.6, 1.6, 0.04, X.glass()); fr.position.set(0, 0.3, 0.88); bath.add(fr); }
  const bathM = own(X, "#38bdf8", { op: 0.28, r: 0.1 }); bag.push(bathM); const bl = X.box(2.6, 1.35, 1.6, bathM); bl.position.y = 0.27; bath.add(bl);
  X.tag(bl, "Термостат ванн (−40…+60 °C) — хөргөлтийн бодисын эсийг тогтмол температурт барина");
  const cell = X.cyl(0.26, 0.26, 1.15, X.glass(), { seg: 24 }); cell.position.set(0, 0.35, 0.1); bath.add(cell);
  const liqM = own(X, "#fbbf24", { op: 0.75, r: 0.15, e: "#92400e", ei: 0.25 }); bag.push(liqM); const liq = X.cyl(0.235, 0.235, 1, liqM, { seg: 24 }); liq.position.set(0, 0.37, 0.1); bath.add(liq);
  const men = X.cyl(0.236, 0.236, 0.015, "#fef3c7", { e: "#fde68a", ei: 0.6 }); bath.add(men);
  X.tag(cell, "Даралтын шилэн эс (50 % дүүргэлт 20 °C-д): хоёр фаз байхад p = p_sat(T)");
  const bub = X.bubbles({ parent: bath, x: 0, z: 0.1, r: 0.16, y0: 0.4, y1: () => men.position.y, size: 0.025, n: 30, speed: 0.6, color: "#fff7ed" });
  { const tube = X.tube([[0, 1.5, 0.1], [0, 2.3, 0.1], [0.5, 2.6, 0.2]], 0.03, "#94a3b8", { m: 0.7 }); bath.add(tube); }
  const gg = gauge(X, 0.45, bag, { needle: "#dc2626", ring: "#1e3a8a" }); gg.g.position.set(0.75, 2.75, 0.3); bath.add(gg.g);
  const dsp = X.screen(1.5, 0.75, { px: 320, bg: "#04130d", fg: "#7dffb2", align: "left" }); dsp.mesh.position.set(-0.75, 2.5, 0.35); bath.add(dsp.mesh);
  { const st0 = X.box(1.7, 0.9, 0.12, "#1f2937"); st0.position.set(-0.75, 2.05, 0.27); bath.add(st0); const pole = X.box(0.1, 1.0, 0.1, "#475569"); pole.position.set(-0.75, 1.05, 0.27); bath.add(pole); }
  X.tag(dsp.mesh, "Даралт мэдрэгч (0–160 бар абс) ба Pt100 термометр");
  const mon = X.monitor({ w: 4.6, h: 2.8 }); X.add(mon.g, -4.6, 0.2, 1.2); X.tag(mon.mesh, "Шинж чанарын дэлгэц: p–T, p–h, харьцуулалт");
  const lbB = X.label("", [-0.6, 4.1, 1.0]);
  /* ---------- төлөв ---------- */
  const st = { tb: 20, key: "", task: -1, scrT: 0, rec: 0 };
  let C = null;
  const R = () => ref(p.ref);
  function cell20() { const r = R(), t = Math.min(20, r.tmax - 3); return 2 / (1 / r.vf(t) + 1 / r.vg(t)); }
  function cellState(t) {
    const r = R(), v = cell20();
    if (t < r.tmax) { const vf = r.vf(t), vg = r.vg(t); if (v > vf && v < vg) { const xl = (vg - v) / (vg - vf); return { p: r.psat(t), lv: clamp(xl * vf / v, 0, 1), two: true }; }
      if (v <= vf) return { p: Math.max(r.psat(t), r.pTv(t, v)), lv: 1, two: false, full: true }; }
    return { p: r.pTv(t, v), lv: 0.5, two: false, sc: t >= r.Tcc };
  }
  function bars() { const [nm, fn] = METR[p.metric]; X.chartCfg({ y: nm, x: "Хөргөлтийн бодис" }); X.bars(PREFS.map((k) => { const c = stdCyc(k, +p.te, +p.tc); return [RD[k].n.split(" ")[0], +fin(fn(c)).toFixed(3), RD[k].col === "#e5e7eb" ? "#9ca3af" : RD[k].col]; })); }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, r = R(); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (p.view === "pt") {
      txt(c, "Ханалтын даралт p(T) — 7 бодис (лог хуваарь)", 18, 26, { f: F(24, 800), c: "#e2e8f0" });
      const S = PREFS.map((k) => { const q = ref(k), P = []; for (let t = -50; t <= Math.min(60, q.tmax); t += 2) P.push([t, Math.log10(q.psat(t))]); if (q.tmax < 60) P.push([q.tmax, Math.log10(q.pc)]); return { pts: P, c: q.col === "#e5e7eb" ? "#f8fafc" : q.col, w: k === p.ref ? 5 : 2.2 }; });
      const r7 = ref("R407C"); S.push({ pts: Array.from({ length: 28 }, (_, i) => { const t = -50 + i * 4; return [t - r7.glide(t) / 2, Math.log10(r7.psat(t))]; }), c: "#a3e635", w: 1.5, dash: [6, 4] });
      const cs = cellState(st.tb);
      gplot(c, 8, 44, W - 16, H - 52, S, { xr: [-50, 60], yr: [Math.log10(20), Math.log10(15000)], fs: 17, bg: "#0f172a", xl: "T, °C", yl: "p, кПа (абс)", yt: [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].map(Math.log10), yf: (v) => String(Math.round(10 ** v)),
        over: (sx, sy) => { PREFS.forEach((k, i) => { const q = ref(k), t = Math.min(52, q.tmax - 1); txt(c, q.n.split(" ")[0], sx(t) + 4, sy(Math.log10(q.psat(t))) - 2 - (k === "R410A" ? 14 : 0), { f: F(15, 800), c: q.col === "#e5e7eb" ? "#f8fafc" : q.col }); });
          c.fillStyle = "#fde047"; c.beginPath(); c.arc(sx(st.tb), sy(Math.log10(cs.p)), 9, 0, TAU); c.fill(); txt(c, "эс", sx(st.tb) + 12, sy(Math.log10(cs.p)) + 12, { f: F(16, 800), c: "#fde047" }); } });
    } else if (p.view === "ph") {
      const cy = C, L = cy && !cy.trans ? [{ pts: [[cy.h1, cy.pe, "1"], [cy.h2, cy.pc, "2"], [cy.h3, cy.pc, "3", -12], [cy.h4, cy.pe, "4", -12, 18]], c: "#f472b6", close: true }] : cy ? [{ pts: [[cy.h1, cy.pe, "1"], [cy.h2, cy.pc, "2"], [cy.h3, cy.pc, "3", -12], [cy.h4, cy.pe, "4", -12, 18]], c: "#22d3ee", close: true }] : [];
      phPlot(c, 8, 8, W - 16, H - 16, r, L, { fs: 18, title: `${r.n}: p–h, изотерм −20/0/20/40 °C`, iso: [-20, 0, 20, 40].filter((t) => t < r.tmax || r.key === "R744"), tlo: -45 });
    } else {
      const [nm, fn] = METR[p.metric], V = PREFS.map((k) => [k, fin(fn(stdCyc(k, +p.te, +p.tc)))]), mx = Math.max(...V.map((q) => q[1]), 1e-6);
      txt(c, `${nm} · T₀ = ${p.te} °C, T_к = ${p.tc} °C`, 18, 26, { f: F(24, 800), c: "#e2e8f0" });
      const bw = (W - 80) / V.length;
      V.forEach(([k, v], i) => { const x = 50 + i * bw, h = (H - 150) * v / mx, q = ref(k); c.fillStyle = q.col === "#e5e7eb" ? "#cbd5e1" : q.col; c.fillRect(x + bw * 0.15, H - 60 - h, bw * 0.7, h);
        if (k === p.ref) { c.strokeStyle = "#fde047"; c.lineWidth = 4; c.strokeRect(x + bw * 0.15, H - 60 - h, bw * 0.7, h); }
        txt(c, nf(v, v >= 100 ? 0 : 2), x + bw / 2, H - 72 - h, { f: F(19, 800), c: "#e2e8f0", a: "center" }); txt(c, q.n.split(" ")[0], x + bw / 2, H - 38, { f: F(20, 800), c: "#94a3b8", a: "center" }); txt(c, q.safe, x + bw / 2, H - 14, { f: F(16, 700), c: q.safe === "A1" ? "#86efac" : "#fca5a5", a: "center" }); });
    }
    mon.refresh();
  }
  function drawDsp() {
    const r = R(), cs = cellState(st.tb);
    dsp.set([`${r.n.split(" ")[0]}  T = ${nfs(st.tb, 1)} °C`, `p = ${nf(cs.p / 100, 2)} бар абс`, `   ${nf((cs.p - PUB) / 100, 2)} бар (ман)`, cs.sc ? "ХЭТ КРИТИК" : cs.full ? "ШИНГЭНЭЭР ДҮҮРСЭН!" : `ханасан, glide ${nf(r.glide(st.tb), 1)} K`]);
    gg.set((cs.p - PUB) / 100); return cs;
  }
  function record(k = p.ref, quiet) {
    const c = stdCyc(k, +p.te, +p.tc), r = c.R;
    X.row([r.n.split(" ")[0], nf(c.pe / 100, 2), nf(c.pc / 100, 1) + (c.trans ? "*" : ""), nf(c.PR, 2), nf(c.q0, 1), nf(c.VCC, 0), nf(c.COP, 2), nf(c.T2, 0), String(r.gwp), r.safe, nf(r.Tcc, 1)]);
    st.rec++; if (!quiet) X.step(2); return c;
  }
  function onParam(k) {
    C = stdCyc(p.ref, +p.te, +p.tc); st.key = ""; bars();
    cyls.forEach((q, i) => { q.g.position.y = PREFS[i] === p.ref ? 0.35 : 0.2; setEm(X, q.m, RD[PREFS[i]].col, PREFS[i] === p.ref ? 0.35 : 0); });
    setCol(X, liqM, RD[p.ref].col === "#e5e7eb" ? "#e0f2fe" : RD[p.ref].col);
    { const r = R(), mx = r.key === "R744" ? 160 : r.psat(50) / 100 < 16 ? 20 : r.psat(50) / 100 < 25 ? 30 : 50; gg.draw(-1, mx, "бар", r.n.split(" ")[0], [[mx * 0.85, mx, "#ef4444"]]); }
    setL(lbB, `${R().n} · T_кр = ${nf(R().Tcc, 1)} °C · p_кр = ${nf(R().pc / 100, 1)} бар`);
    if (k === "tb") X.step(1); if (k === "view" || k === "metric") X.step(3); if (k === "ref") X.step(0);
  }
  const I = {
    title: "Хөргөлтийн бодисын шинж: p–T, p–h, хүчин чадал, COP, GWP, аюулгүй байдал, glide",
    goal: "R134a, R410A, R32, R290, R744 (CO₂), R717 (NH₃), R407C-ийн <b>ханасан даралт–температур</b>, <b>p–h диаграмм</b>, <b>эзлэхүүний хүчин чадал</b>, ижил нөхцөлд COP, шахалтын температур, <b>GWP (AR5), ODP, ISO 817 аюулгүйн анги</b>, критик цэг, зеотроп <b>glide</b>-ийг харьцуулж, хэрэглээний нөхцөлд тохирох бодис сонгох даалгавар гүйцэтгэнэ.",
    kit: ["7 хөргөлтийн бодисын баллон (AHRI өнгөний кодоор)", "Термостат ванн −40…+60 °C", "Шилэн даралтын эс (160 бар), даралт мэдрэгч, Pt100", "Манометр (илүүдэл даралт, Улаанбаатар p_атм ≈ 86 кПа)", "Шинж чанарын дэлгэц (Пэнг–Робинсон, IIR лавлах)"],
    theory: `<p><b>Ханалт:</b> хоёр фаз зэрэгцэн оршвол даралт зөвхөн температураас хамаарна: p = p<sub>sat</sub>(T) (Клапейрон–Клаузиус: d ln p/d(1/T) = −L/R). Критик цэгээс (T<sub>кр</sub>, p<sub>кр</sub>) дээш шингэн/уурын ялгаа алга — CO₂-ын T<sub>кр</sub> = 31 °C тул халуун уур амьсгалд транскритик ажиллана.</p>
<p><b>Эзлэхүүний хүчин чадал</b> VCC = q₀/v₁ = ρ₁(h₁ − h₄), кЖ/м³ — ижил компрессорын эзлэхүүнээр хэдий хэмжээний хөргөлт гаргахыг заана (R744 ≫ R32 > R410A > R717 > R290 > R134a). COP = (h₁ − h₄)/(h₂ − h₁).</p>
<p><b>Байгаль орчин:</b> ODP (R11 = 1), GWP₁₀₀ (CO₂ = 1, IPCC AR5): R134a 1300, R410A 1924, R32 677, R407C 1624, R290 3, R744 1, R717 0. Кигалийн нэмэлт, EU F-gas 517/2014 → бага GWP-тэй бодис руу шилжинэ.</p>
<p><b>Аюулгүйн анги (ISO 817 / ASHRAE 34):</b> A/B — хоргүй/хортой, 1/2L/2/3 — шатахгүй/бага/дунд/өндөр шатамхай. EN 378 цэнэгийн хязгаар. <b>Зеотроп холимог</b> (R407C): нэг даралтад буцлах (bubble) ба шүүдрийн (dew) T ялгаатай — glide; шингэн фазаар цэнэглэнэ.</p>
<p>Хаалттай эсэд хэт их дүүргэвэл халахад шингэн бүх эзлэхүүнийг эзэлж даралт огцом өснө — баллоныг 80 %-иас илүү дүүргэхгүй.</p>`,
    safety: "Баллоныг 50 °C-аас дээш халаахгүй, босоо хадгална. R290 (A3), R32 (A2L) — оч, гал хориотой; R717 — хортой, үнэр мэдрэгдмэгц гарна; R744 — хаалттай өрөөнд хүчилтөрөгчийг шахаж амьсгал боогдуулна (5000 ppm хязгаар). Шилэн даралтын эсийг хамгаалалтын хаалтын ард ажиллуулна.",
    steps: ["Баллон дээр дарж/параметрээр бодисыг сонгож аюулгүйн анги, GWP-г танина.",
      "Ванны температурыг −40 → +50 °C өөрчилж эсийн даралтыг уншаад p–T муруйтай харьцуулна (CO₂ 31 °C-аас дээш).",
      "«Бүртгэх» / «Бүгдийг харьцуулах» — T₀, T_к-д p₀, p_к, π, q₀, VCC, COP, T₂-ийг хүснэгтэд гаргана.",
      "Дэлгэцийг p–h ба харьцуулах горимд шилжүүлж VCC, COP, GWP-ийн баганат графикийг шинжилнэ.",
      "R407C-ийн glide-ыг p–T диаграмм дээрх bubble/dew шугамаар тайлбарлана.",
      "«Даалгавар» — хэрэглээний нөхцөлд бодис сонгож «Шалгах»."],
    params: [
      { k: "ref", n: "Хөргөлтийн бодис", opts: PREFS.map((k) => [k, RD[k].n]), v: "R134a" },
      { k: "tb", n: "Ванны температур (эс)", u: "°C", min: -40, max: 50, step: 1, v: 20 },
      { k: "view", n: "Дэлгэц", opts: [["pt", "p–T ханалтын муруй"], ["ph", "p–h диаграмм"], ["cmp", "Баганат харьцуулалт"]], v: "pt" },
      { k: "metric", n: "Харьцуулах үзүүлэлт", opts: [["vcc", "Эзлэхүүний хүчин чадал VCC"], ["cop", "COP"], ["pc", "Конденсацын даралт"], ["t2", "Шахалтын T₂"], ["gwp", "GWP"], ["pr", "Шахалтын харьцаа"]], v: "vcc" },
      { k: "te", n: "Харьцуулах T₀", u: "°C", min: -30, max: 10, step: 1, v: -10 },
      { k: "tc", n: "Харьцуулах T_к (CO₂: газ хөргөгчийн гаралт)", u: "°C", min: 25, max: 55, step: 1, v: 40 },
      { k: "ans", n: "Даалгаврын хариулт", opts: PREFS.map((k) => [k, RD[k].n]), v: "R134a" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "all", n: "Бүгдийг харьцуулах", icon: "play" }, { k: "task", n: "Даалгавар", icon: "play" }, { k: "chk", n: "Шалгах", icon: "play" }],
    chart: { x: "Хөргөлтийн бодис", y: "VCC, кЖ/м³", type: "line", series: [{ n: "" }] },
    cols: ["Бодис", "p₀, бар", "p_к, бар", "π", "q₀, кЖ/кг", "VCC, кЖ/м³", "COP", "T₂, °C", "GWP", "Анги", "T_кр, °C"],
    view: { pos: [0.6, 6.4, 15.6], target: [0.6, 2.0, -0.6] },
    reset() { st.tb = +p.tb; st.task = -1; st.rec = 0; onParam(); X.result(null); drawMon(); drawDsp(); X.step(0); },
    onParam,
    onAction(k) {
      if (k === "rec") record();
      if (k === "all") { PREFS.forEach((q) => record(q, true)); X.setParam("view", "cmp"); onParam("view"); X.step(2); X.step(3);
        const cs = PREFS.map((q) => stdCyc(q, +p.te, +p.tc)), b = cs.reduce((a, c) => c.COP > a.COP ? c : a), v = cs.reduce((a, c) => c.VCC > a.VCC ? c : a);
        X.result(`<b>Харьцуулалт (T₀ = ${p.te} °C, T_к = ${p.tc} °C).</b> Хамгийн өндөр COP — ${b.R.n} (${nf(b.COP, 2)}), хамгийн их VCC — ${v.R.n} (${nf(v.VCC, 0)} кЖ/м³). R744 транскритик (*) тул COP бага боловч VCC маш их → жижиг компрессор, нимгэн хоолой; R717-ийн T₂ хамгийн өндөр — 2 шатлалт/тосны хөргөлт шаардана.`); }
      if (k === "task") { st.task = (st.task + 1 + Math.floor(Math.random() * (TASKS.length - 1))) % TASKS.length; X.result(`<b>Даалгавар ${st.task + 1}.</b> ${TASKS[st.task].q}<br>Хариултаа «Даалгаврын хариулт»-аас сонгоод «Шалгах».`); X.step(5); }
      if (k === "chk") { if (st.task < 0) { X.note("Эхлээд «Даалгавар» товч дарна уу", true); return; } const T0 = TASKS[st.task], ok = T0.ok.includes(p.ans), r = RD[p.ans];
        X.result(`<b>${ok ? "Зөв ✔" : "Тохиромжгүй ✘"}</b> — таны сонголт ${r.n}: ${SAFE[r.safe]}, GWP ${r.gwp}, T_кр ${nf(ref(p.ans).Tcc, 1)} °C.<br><b>Тайлбар:</b> ${T0.why}`); X.note(ok ? "Зөв сонголт!" : "Шаардлагыг дахин уншаарай", !ok); }
    },
    tick(dt, tt) {
      st.tb = lerp(st.tb, +p.tb, 1 - Math.exp(-dt / 1.2)); const heat = +p.tb - st.tb;
      setCol(X, bathM, st.tb < 0 ? "#93c5fd" : st.tb > 30 ? "#fca5a5" : "#7dd3fc");
      st.scrT += dt; if (st.scrT > 0.2) { st.scrT = 0; const cs = drawDsp(); const lv = cs.sc ? 1 : cs.lv; liq.scale.y = Math.max(0.02, lv * 1.1); men.visible = cs.two; men.position.y = 0.37 + lv * 1.1;
        liqM.opacity = cs.sc ? 0.4 + 0.1 * Math.sin(tt * 6) : 0.75; bub.set(cs.two && heat > 0.3 ? clamp(heat / 8, 0.1, 1) : 0);
        const key = [p.view, p.ref, p.metric, p.te, p.tc, p.view === "pt" ? st.tb.toFixed(0) : ""].join("|"); if (key !== st.key) { st.key = key; drawMon(); } }
    },
    read() {
      const r = R(), cs = cellState(st.tb), c = C;
      return [["Бодис / анги", `${r.n} · ${r.safe}`], ["M / T_кр / p_кр", `${nf(r.M, 1)} г/моль · ${nf(r.Tcc, 1)} °C · ${nf(r.pc / 100, 1)} бар`], ["Эсийн T / p (абс)", `${nfs(st.tb, 1)} °C / ${nf(cs.p / 100, 2)} бар`],
        ["Эсийн төлөв", cs.sc ? "хэт критик (ялгаа алга)" : cs.full ? "шингэнээр дүүрсэн — аюултай!" : `хоёр фаз, шингэн ${nf(cs.lv * 100, 0)} %`], ["Хэвийн буцлах T (101.3 кПа)", nfs(r.tsat(101.325), 1), "°C"],
        ["L(T₀) далд дулаан", nf(r.L(+p.te), 1), "кЖ/кг"], ["p₀ / p_к", `${nf(c.pe / 100, 2)} / ${nf(c.pc / 100, 1)}${c.trans ? " (газ хөргөгч)" : ""}`, "бар"], ["q₀ / VCC", `${nf(c.q0, 1)} кЖ/кг / ${nf(c.VCC, 0)} кЖ/м³`],
        ["COP / T₂", `${nf(c.COP, 2)} / ${nf(c.T2, 0)} °C`], ["GWP₁₀₀ / ODP", `${r.gwp} / ${r.odp}`], ["Glide (T₀ үед)", nf(r.glide(+p.te), 1), "K"], ["Хэрэглээ", r.use]];
    },
    snap: () => ({ task: st.task }),
    load(s) { if (!s) return; st.task = s.task ?? -1; onParam(); },
    dispose() { bag.forEach((m) => m.dispose && m.dispose()); bag.length = 0; },
  };
  shadow(X.g); return I;
}

/* ======================= vent — агаар бэлтгэх төхөөрөмж (AHU), рекуператор ======================= */
const HRT = { none: { n: "Рекуператоргүй", es: 0, el: 0, lim: 99, dp: 0 }, plate: { n: "Хавтант (эсрэг/хөндлөн урсгал)", es: 0.7, el: 0, lim: 0, dp: 160 }, wheel: { n: "Эргэдэг ротор (конденсацын)", es: 0.78, el: 0.12, lim: -10, dp: 130 }, ent: { n: "Энтальпийн ротор (сорбц)", es: 0.78, el: 0.7, lim: -18, dp: 140 } };
const tcol = (t) => { const u = clamp((t + 30) / 65, 0, 1); return `hsl(${Math.round(220 - 220 * u)},80%,${Math.round(55 + 8 * Math.sin(u * 3))}%)`; };
// AHU-ийн тогтворжсон тооцоо: P = {tout, rh, hr, oa, load, tsup, hum, prot, fz (хөлдөлт 0..1), filt (0..1)}
function ahuCalc(P) {
  const H = HRT[P.hr], win = P.tout < 15, tra = win ? 21 : 24, md = P.load / (1.006 * 10), Woa = Wtr(P.tout, P.rh / 100);
  // бүсийн ачаалал: дотоод 60 % + хүрээлэх 40 %·(t_гадна − t_өрөө)/6
  const fr = [0.4, 0.35, 0.25], Qz = fr.map((f) => f * P.load * (0.6 + 0.4 * (P.tout - tra) / 6));
  const zm = Qz.map((q, i) => { const mx = fr[i] * md; if (q <= 0) return 0.3 * mx; if (P.tsup >= tra - 1) return mx; return clamp(q / (1.006 * (tra - P.tsup)), 0.3 * mx, mx); });
  const m = zm.reduce((a, b) => a + b, 0), moa = m * P.oa / 100, mrc = m - moa;
  let Wsup = Woa, Wra = Woa + 0.0007; // буцах агаар = нийлүүлэх + хүн/үйл ажиллагааны чийг
  let o;
  for (let it = 0; it < 6; it++) {
    const tdpRA = tdpW(Wra), lim = H.lim, risk = H.es > 0 && P.tout < tra && tdpRA > H.lim;
    const ex0 = tra - H.es * (tra - P.tout), frostRisk = risk && ex0 < lim;
    let es = H.es * (1 - 0.65 * P.fz), byp = 0;
    if (frostRisk && P.prot) { const eA = (tra - lim) / Math.max(0.1, tra - P.tout); byp = clamp(1 - eA / Math.max(0.01, es), 0, 1); es = Math.min(es, eA); }
    const el = H.el * (1 - 0.65 * P.fz) * (H.es ? es / H.es : 0);
    const t1 = P.tout + es * (tra - P.tout), W1 = Woa + el * (Wra - Woa), tex = tra - es * (tra - P.tout) * (moa / Math.max(1e-6, moa));
    const hm = (moa * hTW(t1, W1) + mrc * hTW(tra, Wra)) / Math.max(1e-6, m), Wm = (moa * W1 + mrc * Wra) / Math.max(1e-6, m), tm = tHW(hm, Wm);
    let t2 = tm, W2 = Wm, Qh = 0, Qc = 0, cond = 0;
    if (tm < P.tsup - 0.05) { Qh = m * (1.006 + 1.86 * Wm) * (P.tsup - tm); t2 = P.tsup; }
    else if (tm > P.tsup + 0.05) { const adp = 9, Wadp = Wtr(adp, 1), f = clamp((tm - P.tsup) / Math.max(0.5, tm - adp), 0, 1); t2 = P.tsup; W2 = Wm > Wadp ? Wm - f * (Wm - Wadp) : Wm; Qc = m * (hm - hTW(t2, W2)); cond = m * (Wm - W2) * 3600; }
    const Wt = P.hum > 0 ? Wtr(tra, P.hum / 100) - 0.0007 : 0; let Qhum = 0, W3 = W2;
    if (P.hum > 0 && W2 < Wt) { W3 = Wt; Qhum = m * (Wt - W2) * 2680; }
    Wsup = W3; const WraN = W3 + 0.0007;
    const rho = rhoAir(P.tsup), V = m / rho, dpF = 60 + 190 * P.filt, dpHR = H.dp * (1 + 3 * P.fz) * (1 - 0.4 * byp), dpS = dpF + dpHR + 80 + (Qc > 0 ? 130 : 60) + 350, dpE = dpHR + 50 + 300;
    const Pfan = V * dpS / 0.62 / 1000 + (moa / rho) * dpE / 0.62 / 1000;
    o = { m, md, moa, mrc, V, Vd: md / rho, tra, Wra, Woa, t1, W1, tex, tm, Wm, t2, W2, W3, Qh, Qc, Qhum, cond, es, el, byp, frostRisk, ex0, lim, tdpRA, dpF, dpHR, dpS, Pfan, zm, Qz, zmax: fr.map((f) => f * md), Qrec: moa * (hTW(t1, W1) - hTW(P.tout, Woa)) };
    if (Math.abs(WraN - Wra) < 1e-6) break; Wra = WraN;
  }
  o.rhSup = rhTW(o.t2, o.W3); o.rhRoom = rhTW(o.tra, o.W3 + 0.0007);
  return o;
}
function VENT(X) {
  const p = X.p, bag = [];
  const shell = X.mat("#cbd5e1", { m: 0.35, r: 0.45 }), dark = X.mat("#334155", { m: 0.4, r: 0.5 }), duct = X.mat("#d1d5db", { m: 0.7, r: 0.3 });
  /* ---------- AHU их бие (2 давхар) ---------- */
  const X0 = -7.2, X1 = 3.4, Z = -1.7, D = 1.8;
  X.add(X.box(X1 - X0 + 0.2, 0.3, D + 0.2, "#475569"), (X0 + X1) / 2, 0, Z);
  X.add(X.box(X1 - X0, 0.08, D, shell), (X0 + X1) / 2, 0.3, Z); X.add(X.box(X1 - X0, 0.08, D, shell), (X0 + X1) / 2, 1.88, Z); X.add(X.box(X1 - X0, 0.08, D, shell), (X0 + X1) / 2, 3.46, Z);
  X.add(X.box(X1 - X0, 3.2, 0.06, shell), (X0 + X1) / 2, 0.3, Z - D / 2);
  X.tag(X.add(X.box(X1 - X0, 3.16, 0.04, X.glass()), (X0 + X1) / 2, 0.32, Z + D / 2), "AHU — тунгалаг (сургалтын) үйлчилгээний хаалга: доод давхар — нийлүүлэх, дээд — гаргах агаар");
  for (const x of [X0, X1]) X.add(X.box(0.08, 3.2, D, shell), x, 0.3, Z);
  for (const x of [-6.2, -5.0, -3.2, -2.2, 0.4, 2.2]) X.add(X.box(0.05, 3.16, 0.05, dark), x, 0.32, Z + D / 2 + 0.02);
  // жалюзи
  for (const y of [0.5, 0.75, 1.0, 1.25, 1.5, 2.1, 2.35, 2.6, 2.85, 3.1]) { const l = X.box(0.06, 0.04, D - 0.1, "#64748b"); l.rotation.z = 0.5; X.add(l, X0 - 0.05, y, Z); }
  X.label("Гадна агаар →", [X0 - 0.3, 1.1, Z + 1.2]); X.label("← Гаргах агаар", [X0 - 0.3, 3.0, Z + 1.2]);
  // гадна агаарын хаалт
  const dmp = []; for (let i = 0; i < 4; i++) { const b = X.box(0.04, 0.34, D - 0.12, "#94a3b8", { m: 0.5 }); b.position.set(-6.5, 0.42 + i * 0.36, Z); X.g.add(b); dmp.push(b); }
  X.tag(dmp[1], "Гадна агаарын хаалт (min OA)");
  // шүүлтүүр (уутан F7 + G4)
  for (let i = 0; i < 4; i++) { const f = X.box(1.0, 0.3, D - 0.2, "#fef3c7", { r: 0.9 }); f.position.set(-5.6, 0.42 + i * 0.36, Z); X.g.add(f); }
  const filtM = own(X, "#fde68a", { r: 0.9 }); bag.push(filtM); const filt = X.add(X.box(0.12, 1.5, D - 0.1, filtM), -6.1, 0.35, Z); X.tag(filt, "Шүүлтүүр G4 + уутан F7 (ISO 16890) — бохирдох тусам Δp 60 → 250 Па");
  const fg = gauge(X, 0.26, bag, { needle: "#dc2626", ring: "#334155" }); X.add(fg.g, -5.6, 2.6, Z + D / 2 + 0.16); fg.draw(0, 400, "Па", "Δp шүүлтүүр", [[250, 400, "#ef4444"]]);
  // рекуператор: хавтант (ромб) ба ротор
  const plTex = (() => { const [cv, c] = canvas(128, 128); c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, 128, 128); c.strokeStyle = "#64748b"; for (let i = 0; i < 128; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.stroke(); } const t = ctex(cv); bag.push(t); return t; })();
  const plM = own(X, "#ffffff", { map: plTex, m: 0.6, r: 0.3 }); bag.push(plM);
  const plate = X.box(1.5, 1.5, D - 0.2, plM); plate.geometry.translate(0, -0.75, 0); plate.rotation.z = Math.PI / 4; X.add(plate, -4.1, 1.9, Z); X.tag(plate, "Хавтант рекуператор: хоёр урсгал холилдохгүй, ε_s ≈ 0.6–0.75, хөлдөлтийн хязгаар ~0 °C");
  const whTex = (() => { const [cv, c] = canvas(256, 256); c.fillStyle = "#b45309"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "rgba(255,237,213,.5)"; for (let r = 10; r < 128; r += 8) { c.beginPath(); c.arc(128, 128, r, 0, TAU); c.stroke(); } for (let a = 0; a < 16; a++) { c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 128 * Math.cos(a / 16 * TAU), 128 + 128 * Math.sin(a / 16 * TAU)); c.stroke(); } const t = ctex(cv); bag.push(t); return t; })();
  const wheel = new T.Group(); X.add(wheel, -4.1, 1.9, Z); { const w = X.cyl(1.45, 1.45, 0.35, own(X, "#ffffff", { map: whTex, m: 0.3, r: 0.5 }), { seg: 40 }); bag.push(w.material); w.rotation.z = Math.PI / 2; w.position.x = 0.17; wheel.add(w); }
  X.tag(wheel.children[0], "Эргэдэг рекуператор (ротор 10 эрг/мин): ε_s ≈ 0.75–0.85; сорбц бүрээстэй бол чийг ч шилжүүлнэ");
  const hrM = own(X, "#64748b", {}); bag.push(hrM);
  // холих хаалт (давхар хооронд)
  const rdm = []; for (let i = 0; i < 3; i++) { const b = X.box(0.28, 0.04, D - 0.12, "#94a3b8", { m: 0.5 }); b.position.set(-3.0 + i * 0.3, 1.92, Z); X.g.add(b); rdm.push(b); } X.tag(rdm[1], "Эргэлтийн (холих) хаалт — буцах агаарын хэсгийг нийлүүлэх рүү");
  // калориферууд
  const ft = finTex(X, bag, "#b45309"); ft.repeat.set(2, 3);
  const hcM = own(X, "#fecaca", { map: ft, m: 0.3, r: 0.5, e: "#ef4444", ei: 0 }); bag.push(hcM); X.tag(X.add(X.box(0.3, 1.45, D - 0.1, hcM), -1.95, 0.38, Z), "Халаах калорифер (халуун ус 70/50 °C) — хөлдөлтийн термостаттай");
  const ccM = own(X, "#bfdbfe", { map: ft, m: 0.3, r: 0.5, e: "#3b82f6", ei: 0 }); bag.push(ccM); X.tag(X.add(X.box(0.4, 1.45, D - 0.1, ccM), -1.2, 0.38, Z), "Хөргөх калорифер (хүйтэн ус 7/12 °C) — хатаалт, конденсатын тавиур");
  X.add(X.box(0.7, 0.06, D - 0.1, "#94a3b8", { m: 0.5 }), -1.2, 0.34, Z);
  // уурын чийгшүүлэгч
  const lance = X.cyl(0.05, 0.05, D - 0.3, "#e5e7eb", { m: 0.7 }); lance.rotation.x = Math.PI / 2; X.add(lance, -0.2, 0.7, Z + (D - 0.3) / 2); X.tag(lance, "Уурын чийгшүүлэгч (электрод уурын генератор) — изотерм чийгшүүлэлт");
  const steam = X.bubbles({ x: -0.2, z: Z, r: 0.6, y0: 0.72, y1: 1.6, size: 0.05, n: 40, speed: 0.6, color: "#f1f5f9" });
  // сэнсүүд (plug fan)
  const fanS = new T.Group(), fanE = new T.Group(); X.add(fanS, 1.3, 1.1, Z); X.add(fanE, 1.3, 2.68, Z);
  for (const [fg2, c] of [[fanS, "#1d4ed8"], [fanE, "#64748b"]]) { const r0 = new T.Group(); r0.rotation.y = Math.PI / 2; fg2.add(r0); const rot = fanRotor(X, 0.62, 7, c); r0.add(rot); fg2.userData.rot = rot;
    const mt = X.cyl(0.25, 0.25, 0.6, "#111827"); mt.rotation.z = Math.PI / 2; mt.position.x = 0.45; fg2.add(mt); }
  X.tag(fanS.userData.rot, "Нийлүүлэх plug сэнс (EC мотор)"); X.tag(fanE.userData.rot, "Гаргах сэнс");
  X.label("Рекуператор", [-4.1, 3.9, Z]); X.label("Халаах/хөргөх", [-1.6, 3.9, Z]); X.label("Сэнс", [1.3, 3.9, Z]);
  /* ---------- суваг ба VAV ---------- */
  pipe(X, [[X1, 1.1, Z], [4.1, 1.1, Z], [4.1, 4.5, Z], [7.7, 4.5, Z]], 0.36, duct); pipe(X, [[X1, 2.68, Z], [3.75, 2.68, Z], [3.75, 4.9, Z]], 0.3, duct);
  X.label("Буцах агаар ↓", [3.75, 5.2, Z]);
  const vav = [0, 1, 2].map((i) => { const x = 5.0 + i * 1.1, g = new T.Group(); X.add(g, x, 3.3, Z); g.add(X.box(0.7, 0.6, 0.7, "#e5e7eb", { m: 0.4 })); const bl = X.box(0.6, 0.03, 0.5, "#ef4444"); bl.position.y = 0.3; g.add(bl);
    const dr = X.cyl(0.16, 0.16, 0.9, duct); dr.position.y = 0.6; g.add(dr); const df = X.box(0.6, 0.06, 0.6, "#f8fafc"); df.position.y = -0.06; g.add(df);
    X.tag(g.children[0], `VAV хайрцаг ${i + 1} (бүс ${["Өмнөд", "Баруун", "Дотоод"][i]}) — хаалт урсгалыг 30–100 % тохируулна`); X.label(`VAV${i + 1}`, [x, 3.1, Z + 0.5]); return bl; });
  /* ---------- урсгал ---------- */
  const yS = 1.1, yE = 2.68, zf = Z + 0.45;
  const AP = [
    [[X0 - 0.4, yS, zf], [-4.9, yS, zf]], [[-4.9, yS, zf], [-3.3, yS, zf]], [[-3.3, yS, zf], [-2.2, yS, zf]], [[-2.2, yS, zf], [X1, yS, zf], [4.1, yS, zf], [4.1, 4.5, Z + 0.4], [7.6, 4.5, Z + 0.4]],
    [[3.75, 4.9, zf], [3.75, yE, zf], [-3.0, yE, zf]], [[-2.6, yE, zf - 0.2], [-2.6, yS + 0.1, zf - 0.2]], [[-3.0, yE, zf], [-4.9, yE, zf]], [[-4.9, yE, zf], [X0 - 0.5, yE, zf]],
  ];
  const AF = flow(X, AP, bag, { dens: 2.4, r: 0.07 });
  const scr = X.screen(1.5, 0.75, { px: 300, bg: "#020617", fg: "#7dd3fc", align: "left" }); X.add(scr.mesh, -7.6, 4.2, -1.0); X.tag(scr.mesh, "Цаг агаарын станц: гадна агаарын T, φ");
  X.add(X.box(0.1, 3.8, 0.1, "#475569"), -7.6, 0, -1.08);
  const mon = X.monitor({ w: 4.4, h: 2.7 }); X.add(mon.g, 4.9, 0.3, 2.0); X.tag(mon.mesh, "BMS: AHU-ийн мнемосхем ба психрометрийн процесс");
  const lbW = X.label("", [-4.1, 4.4, Z + 0.6], { cls: "hot" }); lbW.show(false);
  /* ---------- төлөв ---------- */
  const st = { on: false, fz: 0, filt: 0.15, key: "", scrT: 0, sp: 0, prog: null, rec: 0 };
  let A = null;
  const Pm = (o = {}) => Object.assign({ tout: +p.tout, rh: +p.rh, hr: p.hr, oa: +p.oa, load: +p.load, tsup: +p.tsup, hum: +p.hum, prot: !!p.prot, fz: st.fz, filt: st.filt }, o);
  function solve() { A = ahuCalc(Pm()); }
  function curves() {
    const a = [], b = [], c = [];
    for (let t = -35; t <= 35; t += 5) { const q = ahuCalc(Pm({ tout: t, rh: t < 0 ? 75 : 45, fz: 0 })), q0 = ahuCalc(Pm({ tout: t, rh: t < 0 ? 75 : 45, hr: "none", fz: 0 })); a.push([t, +q.Qh.toFixed(2)]); b.push([t, +q0.Qh.toFixed(2)]); c.push([t, +q.Qc.toFixed(2)]); }
    X.plotSet(1, a); X.plotSet(2, b); X.plotSet(3, c);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, on = st.on; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `AHU · ${HRT[p.hr].n}`, 16, 24, { f: F(24, 800), c: "#e2e8f0" }); txt(c, on ? `V = ${nf(A.V * 3600, 0)} м³/ц · OA ${p.oa} %` : "ЗОГССОН", W - 16, 24, { f: F(22, 800), c: on ? "#a7f3d0" : "#fca5a5", a: "right" });
    // мнемосхем
    const y0 = 52, bh = 150, sx = (i) => 24 + i * ((W - 48) / 6);
    const St = [["Гадна", +p.tout, A.Woa], ["Рекуп.", A.t1, A.W1], ["Холилт", A.tm, A.Wm], ["Калорифер", A.t2, A.W2], ["Чийгш.", A.t2, A.W3], ["Нийлүүлэх", A.t2 + (on ? A.dpS / 1200 : 0), A.W3], ["Гаргах", A.tex, A.Wra]];
    St.forEach(([n, t, Wv], i) => { const x = sx(i); c.fillStyle = on ? tcol(t) : "#334155"; rr(c, x - 60, y0, 120, bh, 12); c.fill();
      txt(c, n, x, y0 + 22, { f: F(18, 800), c: "#0f172a", a: "center" }); txt(c, `${nfs(t, 1)} °C`, x, y0 + 60, { f: FM(24, 800), c: "#0f172a", a: "center" });
      txt(c, `${nf(Wv * 1000, 2)} г/кг`, x, y0 + 94, { f: FM(17, 700), c: "#0f172a", a: "center" }); txt(c, `φ ${nf(clamp(rhTW(t, Wv), 0, 1) * 100, 0)} %`, x, y0 + 124, { f: FM(17, 700), c: "#0f172a", a: "center" }); });
    // психрометрийн жижиг диаграмм
    const g2 = gplot(c, 10, y0 + bh + 14, W * 0.55, H - y0 - bh - 22, [0.2, 0.4, 0.6, 0.8, 1].map((r) => ({ pts: Array.from({ length: 31 }, (_, i) => { const t = -35 + i * 2.2; return [t, Wtr(t, r) * 1000]; }), c: r === 1 ? "#e2e8f0" : "rgba(148,163,184,.5)", w: r === 1 ? 2.5 : 1.2 })),
      { xr: [-35, 35], yr: [0, 16], fs: 15, bg: "#0f172a", xl: "t, °C", yl: "x, г/кг" });
    if (on) { const P0 = [[+p.tout, A.Woa], [A.t1, A.W1], [A.tm, A.Wm], [A.t2, A.W2], [A.t2, A.W3]]; c.save(); c.beginPath(); c.rect(g2.X0, g2.Y0, g2.pw, g2.ph); c.clip(); c.strokeStyle = "#fde047"; c.lineWidth = 3; c.beginPath(); P0.forEach(([t, w], i) => (i ? c.lineTo(g2.sx(t), g2.sy(w * 1000)) : c.moveTo(g2.sx(t), g2.sy(w * 1000)))); c.stroke();
      P0.forEach(([t, w], i) => { c.fillStyle = "#fde047"; c.beginPath(); c.arc(g2.sx(t), g2.sy(w * 1000), 6, 0, TAU); c.fill(); txt(c, "OHMCS"[i], g2.sx(t) + 8, g2.sy(w * 1000) - 10, { f: F(15, 800), c: "#fde047" }); });
      c.fillStyle = "#f472b6"; c.beginPath(); c.arc(g2.sx(A.tra), g2.sy(A.Wra * 1000), 6, 0, TAU); c.fill(); c.restore(); }
    infoBox(c, W * 0.57 + 6, y0 + bh + 14, W * 0.43 - 16, [["ε_s / ε_x", `${nf(A.es, 2)} / ${nf(A.el, 2)}`], ["Q рекуп.", `${nf(A.Qrec, 1)} кВт`], ["Q халаах/хөргөх", `${nf(A.Qh, 1)} / ${nf(A.Qc, 1)} кВт`], ["Q чийгш.", `${nf(A.Qhum, 1)} кВт`], ["Δp шүүлт. / сэнс", `${nf(A.dpF, 0)} / ${nf(A.dpS, 0)} Па`], ["P сэнс", `${nf(A.Pfan, 2)} кВт`], ["Хөлдөлт", A.frostRisk ? (p.prot ? `хамгаалалт: bypass ${nf(A.byp * 100, 0)} %` : "ЭРСДЭЛТЭЙ!") : "эрсдэлгүй", A.frostRisk && !p.prot ? "#fca5a5" : null]], { fs: 15, lh: 27 });
    mon.refresh();
  }
  function record() {
    if (!st.on) { X.note("AHU-г асаана уу", true); return; }
    X.row([nf(+p.tout, 0), nf(+p.rh, 0), HRT[p.hr].n.split(" ")[0], nf(A.es, 2), nf(A.t1, 1), nf(A.tm, 1), nf(A.Qh, 1), nf(A.Qc, 1), nf(A.Qhum, 1), nf(A.V * 3600, 0), nf(A.Pfan, 2), A.frostRisk ? (p.prot ? "bypass" : "ХӨЛДӨНӨ") : "—"]);
    X.plot(0, +p.tout, +A.Qh.toFixed(2)); st.rec++; X.step(2);
  }
  function year() {
    const Y = ubYear(), c0 = Pm({ fz: 0 }); let eH = 0, eH0 = 0, eC = 0, eF = 0, eHum = 0, hrs = 0, fh = 0;
    for (let i = 0; i < Y.length; i++) { const h = i % 24; if (h < 7 || h >= 20) continue; const y = Y[i]; if (Math.floor(i / 24) % 7 >= 5) continue; hrs++;
      const q = ahuCalc(Object.assign({}, c0, { tout: y.t, rh: y.rh * 100 })), q0 = ahuCalc(Object.assign({}, c0, { tout: y.t, rh: y.rh * 100, hr: "none" }));
      eH += q.Qh; eH0 += q0.Qh; eC += q.Qc; eF += q.Pfan - q0.Pfan; eHum += q.Qhum; if (q.frostRisk) fh++; }
    const save = (eH0 - eH) / 1000, cost = save * 1000 * 75 - eF * 230;
    X.result(`<b>Жилийн тооцоо (Улаанбаатар, ажлын өдөр 07–20 ц, ${hrs} ц).</b> Халаах калорифер: рекуператоргүй ${nf(eH0 / 1000, 1)} МВт·ц → ${HRT[p.hr].n}: ${nf(eH / 1000, 1)} МВт·ц (хэмнэлт ${nf(save, 1)} МВт·ц, ${nf(save / Math.max(1e-6, eH0 / 1000) * 100, 0)} %). Рекуператорын нэмэлт Δp-ийн сэнсний эрчим ${nf(eF / 1000, 1)} МВт·ц. Хөргөлт ${nf(eC / 1000, 1)}, чийгшүүлэлт ${nf(eHum / 1000, 1)} МВт·ц. Хөлдөлтийн эрсдэлтэй ${fh} цаг${p.prot ? " (bypass-аар хамгаалсан)" : ""}. Цэвэр хэмнэлт ≈ ${money(cost)} ₮/жил (дулаан 75 ₮/кВт·ц, цахилгаан 230 ₮/кВт·ц).`);
    X.step(5);
  }
  function stopProg() { if (st.prog) { st.prog = null; X.act("sweep", { n: "t_гадна −35→+30", icon: "play", on: false }); } }
  function onParam(k) { solve(); curves(); st.key = ""; plate.visible = p.hr === "plate"; wheel.visible = p.hr === "wheel" || p.hr === "ent"; if (k === "hr") X.step(3); if (k === "prot" || (k === "tout" && +p.tout < -10)) X.step(4); }
  const I = {
    title: "Агаар бэлтгэх төхөөрөмж (AHU): холилт, рекуператор, калорифер, чийгшүүлэгч, VAV",
    goal: "Хоёр давхар AHU-д <b>гадна/буцах агаарын холилт (min OA)</b>, <b>хавтант ба эргэдэг рекуператорын</b> мэдрэгдэх/энтальпийн ε, хөлдөлт ба түүний хамгаалалт, халаах/хөргөх калорифер, уурын чийгшүүлэгч, шүүлтүүрийн Δp, <b>ачааллаас нийлүүлэх агаарын хэмжээ</b>, VAV хайрцгийн байрлалыг тооцож, Улаанбаатарын цаг агаарт рекуператорын <b>жилийн хэмнэлтийг</b> үнэлнэ.",
    kit: ["2 давхар AHU (нийлүүлэх/гаргах) — тунгалаг үйлчилгээний хаалгатай", "Хавтант рекуператор / эргэдэг ротор / энтальпийн ротор", "Шүүлтүүр G4 + F7, дифференциал манометр", "Халаах (70/50 °C) ба хөргөх (7/12 °C) калорифер, уурын чийгшүүлэгч", "EC plug сэнс ×2, 3 VAV хайрцаг", "Цаг агаарын станц, BMS дэлгэц"],
    theory: `<p><b>Агаарын хэмжээ ачааллаас:</b> ṁ = Q<sub>мэдр</sub>/(c<sub>p</sub>(t<sub>өрөө</sub> − t<sub>нийл</sub>)), V̇ = ṁ/ρ; Улаанбаатарт ρ ≈ 1.0 кг/м³ (p ≈ 86 кПа) — далайн түвшнээс 15 % бага тул ижил ṁ-д V̇ их.</p>
<p><b>Холилт:</b> h<sub>M</sub> = (ṁ<sub>OA</sub>h<sub>OA</sub> + ṁ<sub>RA</sub>h<sub>RA</sub>)/ṁ, x<sub>M</sub> мөн адил. <b>Рекуператор</b> (тэнцвэртэй урсгал): t₂ = t₁ + ε<sub>s</sub>(t<sub>RA</sub> − t₁), x₂ = x₁ + ε<sub>x</sub>(x<sub>RA</sub> − x₁); Q<sub>сэргээх</sub> = ṁ<sub>OA</sub>(h₂ − h₁).</p>
<p><b>Хөлдөлт:</b> гаргах агаар t<sub>ex</sub> = t<sub>RA</sub> − ε(t<sub>RA</sub> − t<sub>OA</sub>) нь шүүдрийн цэгээс доош ба 0 °C-аас бага болбол конденсат хөлдөнө (хавтант ≈ 0 °C, ротор ≈ −10 °C, энтальпийн ротор ≈ −18 °C). Хамгаалалт — bypass/роторын хурд бууруулах: ε<sub>зөвш</sub> = (t<sub>RA</sub> − t<sub>lim</sub>)/(t<sub>RA</sub> − t<sub>OA</sub>).</p>
<p><b>Калорифер:</b> Q = ṁc<sub>p</sub>Δt; хөргөх-хатаах: гаралт нь холилтын цэг ба ADP-г холбосон шулуун дээр. <b>Чийгшүүлэгч:</b> ṁ<sub>уур</sub> = ṁ(x<sub>зорилт</sub> − x). <b>Сэнс:</b> P = V̇·Δp/η; шүүлтүүр 60 → 250 Па.</p>`,
    safety: "AHU-г тасалж түгжсэний дараа (LOTO) хаалгыг нээнэ — plug сэнс инерцээр эргэнэ. Уурын чийгшүүлэгч 100 °C. Халаах калориферын хөлдөлтийн термостатыг (5 °C) унтраахгүй — Улаанбаатарт −35 °C-д хэдхэн минутад хоолой хагарна. Ротор эргэлдэж байхад гар хийхгүй.",
    steps: ["Гадна агаарын нөхцөл, ачаалал, min OA-г тохируулж «Асаах» — нийлүүлэх агаарын хэмжээ ба VAV-ийн байрлалыг уншина.",
      "Мнемосхемээс станц бүрийн t, x, φ-г уншиж холилт, калориферын дулааныг гараар шалгана.",
      "«Бүртгэх» / «t_гадна −35→+30» — Q_халаах(t_гадна) муруйг рекуператортой/гүй харьцуулна.",
      "Рекуператорын төрлийг (хавтант, ротор, энтальпийн) сольж ε_s, ε_x, чийгшүүлэлтийн ачааллыг харьцуулна.",
      "−30 °C-д хөлдөлтийн хамгаалалтыг унтраах/асаах — bypass, ε-ийн бууралт, Δp-ийн өсөлтийг ажиглана.",
      "«Жилийн хэмнэлт» — Улаанбаатарын цагийн бинээр МВт·ц ба ₮ хэмнэлтийг тооцно."],
    params: [
      { k: "tout", n: "Гадна агаарын T", u: "°C", min: -35, max: 35, step: 1, v: -20 },
      { k: "rh", n: "Гадна агаарын φ", u: "%", min: 15, max: 100, step: 5, v: 75 },
      { k: "hr", n: "Рекуператор", opts: Object.entries(HRT).map(([k, v]) => [k, v.n]), v: "plate" },
      { k: "oa", n: "Гадна агаарын хувь (min OA)", u: "%", min: 15, max: 100, step: 5, v: 40 },
      { k: "load", n: "Бүсийн мэдрэгдэх ачаалал (зуны тооцоот)", u: "кВт", min: 10, max: 80, step: 5, v: 40 },
      { k: "tsup", n: "Нийлүүлэх агаарын T (тохируулга)", u: "°C", min: 13, max: 28, step: 0.5, v: 18 },
      { k: "hum", n: "Өрөөний φ зорилт (0 — чийгшүүлэгчгүй)", u: "%", min: 0, max: 45, step: 5, v: 30 },
      { k: "prot", n: "Рекуператорын хөлдөлтийн хамгаалалт", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "sweep", n: "t_гадна −35→+30", icon: "play" }, { k: "year", n: "Жилийн хэмнэлт", icon: "play" }, { k: "filt", n: "Шүүлтүүр солих", icon: "play" }],
    chart: { x: "Гадна агаарын T, °C", y: "Q, кВт", type: "both", xr: [-35, 35], series: [{ n: "Q_халаах хэмжсэн", c: "#2563eb" }, { n: "Q_халаах (рекуп.)", c: "#e11d48" }, { n: "Q_халаах (рекуп.-гүй)", c: "#94a3b8" }, { n: "Q_хөргөх", c: "#0ea5e9" }] },
    cols: ["t_гадна", "φ, %", "Рекуп.", "ε_s", "t рекуп., °C", "t_холилт", "Q_хал, кВт", "Q_хөрг, кВт", "Q_чийг, кВт", "V, м³/ц", "P_сэнс, кВт", "Хөлдөлт"],
    view: { pos: [-0.6, 7.4, 17.4], target: [-0.6, 2.4, -0.8] },
    reset() { Object.assign(st, { on: false, fz: 0, filt: 0.15, key: "", sp: 0, rec: 0 }); stopProg(); onParam(); X.plotSet(0, []); X.result(null); X.act("run", { n: "Асаах", icon: "play", on: false }); drawMon(); X.step(0); },
    onParam,
    onAction(k) {
      if (k === "run") { st.on = !st.on; X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); if (st.on) X.step(0); else stopProg(); st.key = ""; }
      if (k === "rec") record();
      if (k === "year") year();
      if (k === "filt") { st.filt = 0.02; solve(); X.note("Шүүлтүүрийг солив — Δp ≈ 60 Па"); st.key = ""; }
      if (k === "sweep") { if (st.prog) { stopProg(); return; } if (!st.on) I.onAction("run"); st.prog = { L: [-35, -25, -15, -5, 5, 15, 25, 30], i: 0, w: 0 }; X.setParam("tout", -35); onParam("tout"); X.act("sweep", { n: "Зогсоох", icon: "stop", on: true }); }
    },
    tick(dt, tt) {
      st.sp = lerp(st.sp, st.on ? 1 : 0, 1 - Math.exp(-dt / 0.8)); const on = st.on;
      if (on) { st.filt = Math.min(1, st.filt + dt * 0.002); if (A.frostRisk && !p.prot && HRT[p.hr].es) st.fz = Math.min(1, st.fz + dt / 30); else st.fz = Math.max(0, st.fz - dt / 60); }
      if ((st.solT = (st.solT || 0) + dt) > 0.5) { st.solT = 0; solve(); }
      fanS.userData.rot.rotation.z += dt * 25 * st.sp; fanE.userData.rot.rotation.z += dt * 22 * st.sp; wheel.rotation.x += dt * 1.0 * st.sp * (1 - A.byp);
      dmp.forEach((b) => (b.rotation.z = on ? (1 - +p.oa / 100) * 1.2 : 1.45)); rdm.forEach((b) => (b.rotation.z = on ? (+p.oa / 100) * 1.3 : 0));
      vav.forEach((b, i) => (b.rotation.z = on ? (1 - A.zm[i] / A.zmax[i]) * 1.3 : 1.5));
      const sv = 2.6 * st.sp * (A.m / A.md), cl = [+p.tout, A.t1, A.tm, A.t2, A.tra, A.tra, A.tra, A.tex];
      cl.forEach((t, i) => AF.set(i, i === 5 ? sv * (1 - +p.oa / 100) : sv, tcol(t))); AF.tick(dt);
      setEm(X, hcM, "#ef4444", on && A.Qh > 0.1 ? clamp(A.Qh / 60, 0.15, 1.2) : 0); setEm(X, ccM, "#3b82f6", on && A.Qc > 0.1 ? clamp(A.Qc / 40, 0.15, 1.2) : 0);
      steam.set(on && A.Qhum > 0.05 ? 0.8 : 0); setCol(X, filtM, `rgb(${Math.round(lerp(253, 120, st.filt))},${Math.round(lerp(230, 100, st.filt))},${Math.round(lerp(138, 60, st.filt))})`);
      setCol(X, plM, st.fz > 0.05 ? "#e0f2fe" : "#ffffff"); fg.set(on ? A.dpF : 0);
      if (st.prog && on) { const P = st.prog; P.w += dt; if (P.w > 1.0) { record(); P.i++; P.w = 0; if (P.i >= P.L.length) { stopProg(); X.step(2); } else { X.setParam("tout", P.L[P.i]); onParam("tout"); } } }
      const w = !on ? "" : A.frostRisk && !p.prot && st.fz > 0.2 ? "Рекуператор хөлдөж байна!" : st.filt > 0.85 ? "Шүүлтүүр бохир (Δp > 220 Па)" : A.tm < 5 && A.Qh > 0 ? "Холилт < 5 °C — калориферын хөлдөлтийн эрсдэл" : "";
      setL(lbW, w); lbW.show(!!w);
      st.scrT += dt; if (st.scrT > 0.5) { st.scrT = 0; scr.set([`t = ${nfs(+p.tout, 1)} °C`, `φ = ${p.rh} %  x=${nf(A.Woa * 1000, 2)}`, `p = ${nf(PUB, 1)} кПа`]);
        const key = [on, A.Qh.toFixed(1), A.Qc.toFixed(1), A.es.toFixed(2), A.dpF.toFixed(0), p.hr, p.oa, A.frostRisk].join("|"); if (key !== st.key) { st.key = key; drawMon(); } }
    },
    read() {
      const on = st.on;
      return [["Агаарын хэмжээ (тооцоот / одоо)", `${nf(A.Vd * 3600, 0)} / ${nf(A.V * 3600, 0)}`, "м³/ц"], ["Гадна / буцах агаар", `${nf(A.moa, 2)} / ${nf(A.mrc, 2)}`, "кг/с"],
        ["Рекуператор ε_s / ε_x", `${nf(A.es, 2)} / ${nf(A.el, 2)}`], ["t рекуп.-ын дараа / гаргах", `${nfs(A.t1, 1)} / ${nfs(A.tex, 1)}`, "°C"], ["Холилтын t / x", `${nfs(A.tm, 1)} °C / ${nf(A.Wm * 1000, 2)} г/кг`],
        ["Сэргээсэн дулаан", nf(A.Qrec, 1), "кВт"], ["Q халаах / хөргөх", on ? `${nf(A.Qh, 1)} / ${nf(A.Qc, 1)}` : "—", "кВт"], ["Чийгшүүлэлт Q / конденсат", on ? `${nf(A.Qhum, 1)} кВт / ${nf(A.cond, 1)} кг/ц` : "—"],
        ["Өрөөний φ", nf(A.rhRoom * 100, 0), "%"], ["Δp шүүлтүүр / нийт", `${nf(A.dpF, 0)} / ${nf(A.dpS, 0)}`, "Па"], ["Сэнсний чадал (2 сэнс)", on ? nf(A.Pfan, 2) : "0", "кВт"],
        ["VAV байрлал 1/2/3", A.zm.map((m, i) => nf(m / A.zmax[i] * 100, 0)).join(" / "), "%"], ["Хөлдөлт", A.frostRisk ? (p.prot ? `хамгаалсан (bypass ${nf(A.byp * 100, 0)} %)` : `эрсдэл! ${nf(st.fz * 100, 0)} %`) : "үгүй"]];
    },
    busy: () => !!st.prog || st.on,
    snap: () => ({ on: st.on, fz: +st.fz.toFixed(3), filt: +st.filt.toFixed(3) }),
    load(s) { if (!s) return; st.on = !!s.on; st.fz = fin(+s.fz); st.filt = fin(+s.filt, 0.15); solve(); X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); st.key = ""; },
    dispose() { bag.forEach((m) => m.dispose && m.dispose()); bag.length = 0; },
  };
  shadow(X.g); return I;
}

/* ======================= hvac — барилгын HVAC системийн 24 цагийн симуляци ======================= */
// Барилга 24 × 14 м, 1 давхар, h = 3.2 м: 4 бүс (Өмнөд, Баруун, Зүүн, Төв+хойд). UA — хана U 0.35, цонх U 1.6, нэвчилт 0.2 1/ц
const ZONES = [
  { n: "Өмнөд", A: 120, win: 30.7, face: [0, -1], UA: 65 + 26, mx: [-6, 6], mz: [1.0, 3.5] },
  { n: "Баруун", A: 54, win: 11.5, face: [-1, 0], UA: 24.5 + 12, mx: [-6, -3], mz: [-3.5, 1.0] },
  { n: "Зүүн", A: 54, win: 11.5, face: [1, 0], UA: 24.5 + 12, mx: [3, 6], mz: [-3.5, 1.0] },
  { n: "Төв", A: 108, win: 7.7, face: [0, 1], UA: 23 + 23, mx: [-3, 3], mz: [-3.5, 1.0] },
];
const SEAS = { sum: { n: "Зун (7-р сар)", dec: 21.5, tm: 21, amp: 7.5, rh: 0.5 }, spr: { n: "Хавар (4-р сар)", dec: 9.4, tm: 6, amp: 8, rh: 0.4 } };
const SCHED = { off: { n: "Оффис 08–18", a: 8, b: 18 }, sch: { n: "Сургууль 08–14", a: 8, b: 14 }, h24: { n: "24 цаг (диспетчер)", a: 0, b: 24 } };
function wx(P, h) {
  const S = SEAS[P.season], t = S.tm + S.amp * Math.cos(TAU * (h - 15) / 24), W = Wtr(S.tm, S.rh * 1.1), lat = 47.9 * D2R, dc = S.dec * D2R, H = (h - 12.6) * 15 * D2R; // нарны цаг ≈ +0.6 ц
  const sU = Math.sin(lat) * Math.sin(dc) + Math.cos(lat) * Math.cos(dc) * Math.cos(H), sE = -Math.cos(dc) * Math.sin(H), sN = Math.sin(dc) * Math.cos(lat) - Math.cos(dc) * Math.sin(lat) * Math.cos(H);
  const up = sU > 0.02, dni = up ? 960 * Math.pow(0.72, Math.pow(1 / sU, 0.678)) : 0, dhi = up ? 110 * Math.sqrt(sU) : 0;
  const Iv = ZONES.map((z) => up ? dni * Math.max(0, z.face[0] * sE + z.face[1] * sN) + dhi * 0.5 + 0.2 * (dni * sU + dhi) * 0.5 : 0);
  return { t, W: Math.min(W, Wtr(t, 1)), twb: twbW(t, Math.min(W, Wtr(t, 1))), sU, sE, sN, Iv };
}
const WXC = new Map();
function wxC(P, h) { const k = P.season + "|" + Math.round(h * 30); let w = WXC.get(k); if (!w) { if (WXC.size > 3000) WXC.clear(); w = wx(P, Math.round(h * 30) / 30); WXC.set(k, w); } return w; }
function occF(P, h) { const s = SCHED[P.sched]; if (h < s.a || h >= s.b) return 0; return P.sched === "h24" ? 0.5 : (h >= 12 && h < 13 ? 0.6 : 1); }
function hvacDesign(P) {
  const z = ZONES.map((Z) => { const q = Z.A * (75 / 10 + 9 + P.eq) + Z.win * P.shgc * 520 + Z.UA * 8; return { q, mmax: 1.25 * q / (1006 * (24 - 13)) }; });
  const mdes = z.reduce((a, b) => a + b.mmax, 0), qch = 1.25 * (z.reduce((a, b) => a + b.q, 0) + mdes * 0.25 * 1006 * 8 + 15000);
  return { z, mdes, qch, Pfd: mdes / 1.0 * 1000 / 0.62 };
}
function hvacNew(P) { const D = hvacDesign(P); return { D, T: ZONES.map(() => P.tset + 1), Tm: ZONES.map(() => P.tset + 1), sat: 13, h: 0, u: ZONES.map(() => 0), mz: ZONES.map(() => 0), on: false, E: { ch: 0, fan: 0, pump: 0, tw: 0, rh: 0, ph: 0, cool: 0 }, cf: { ok: 0, all: 0, dh: 0 }, last: null }; }
// dt секундын алхам (≤ 120 с)
function hvacStep(S, P, dt) {
  const h = S.h % 24, w = wxC(P, h), occ = occF(P, h), s = SCHED[P.sched], on = P.sched === "h24" || (h >= s.a - 1 && h < s.b), D = S.D;
  const tc = on ? P.tset : 28, th = on ? P.tset - 3 : 15; S.on = on;
  let mtot = 0, Qcc = 0, Qrh = 0, maxU = 0; const Tret = ZONES.reduce((a, Z, i) => a + S.T[i] * Z.A, 0) / ZONES.reduce((a, Z) => a + Z.A, 0) + 0.5;
  // агаар холих, эдийн засагч
  const ppl = ZONES.reduce((a, Z) => a + Z.A / 10 * occ, 0), oaMin = on ? 1.0 * (0.010 * ppl + 0.0003 * 336) : 0;
  const mEst = on ? Math.max(D.mdes * P.vmin / 100, S.mz.reduce((a, b) => a + b, 0)) : 0;
  let foa = mEst > 0 ? clamp(oaMin / mEst, 0, 1) : 0;
  if (on && P.econ && w.t < Tret - 1) foa = Math.max(foa, clamp((Tret - S.sat) / Math.max(0.5, Tret - w.t), 0, 1));
  const Tmix = foa * w.t + (1 - foa) * Tret, Wret = Math.max(w.W, 0.008), Wmix = foa * w.W + (1 - foa) * Wret;
  ZONES.forEach((Z, i) => {
    const T0 = S.T[i], Ca = Z.A * 16000, Cm = Z.A * 150000, Hm = Z.A * 9;
    const qs = Z.win * P.shgc * w.Iv[i], qp = Z.A / 10 * occ * 75, ql = Z.A * 9 * (occ > 0 ? 0.9 : 0.1), qe = Z.A * P.eq * (occ > 0 ? 1 : 0.3), qint = qp + ql + qe;
    let m = 0, Ts = S.sat, qh = 0;
    if (on) { const mmax = D.z[i].mmax, mmin = mmax * P.vmin / 100, uc = clamp((T0 - (tc - 0.5)) / 1.5, 0, 1), uh = clamp((th + 0.5 - T0) / 1.5, 0, 1);
      S.u[i] = lerp(S.u[i], uc, Math.min(1, dt / 120)); m = mmin + S.u[i] * (mmax - mmin); maxU = Math.max(maxU, S.u[i]);
      if (uh > 0) { Ts = S.sat + uh * (35 - S.sat); qh = m * 1006 * (Ts - S.sat); } }
    else S.u[i] = 0;
    S.mz[i] = m; mtot += m; Qrh += qh;
    const Qhv = m * 1006 * (Ts - T0);
    const dTa = (Z.UA * (w.t - T0) + 0.5 * qint + 0.35 * qs + Hm * (S.Tm[i] - T0) + Qhv) / Ca, dTm = (Hm * (T0 - S.Tm[i]) + 0.65 * qs + 0.5 * qint) / Cm;
    S.T[i] = T0 + dTa * dt; S.Tm[i] += dTm * dt;
    if (occ > 0) { S.cf.all += dt; if (Math.abs(S.T[i] - P.tset) <= 1.0) S.cf.ok += dt; else S.cf.dh += (Math.abs(S.T[i] - P.tset) - 1) * dt / 3600; }
  });
  // хөргөх калорифер ба чиллер
  let Qph = 0, Wch = 0, Pp = 0, Ptw = 0, Pfan = 0, cop = NaN, plr = 0;
  if (on && mtot > 0) {
    if (Tmix > S.sat) { const Wsup = Math.min(Wmix, Wtr(S.sat - 1, 1)); Qcc = mtot * (hTW(Tmix, Wmix) - hTW(S.sat, Wsup)) * 1000; } else Qph = mtot * 1006 * (S.sat - Tmix);
    Pfan = D.Pfd * Math.max(0.12, Math.pow(mtot / D.mdes, P.sat ? 2.4 : 2.0));
    if (Qcc > 500) { plr = Qcc / D.qch; const tcw = Math.max(18, w.twb + 4), Tcd = tcw + 5 * Math.min(1, plr) + 2, Te = 5; cop = 0.6 * (Te + K0) / (Tcd - Te) * (1 - 0.3 * (1 - Math.min(1, plr)) ** 2);
      if (plr < 0.15) cop *= 1 - 0.25 * (1 - plr / 0.15); Wch = Qcc / cop; Pp = 0.035 * D.qch; Ptw = 0.012 * (Qcc + Wch); }
  }
  // SAT reset (trim & respond)
  if (on) { if (P.sat) { S.rt = (S.rt || 0) + dt; if (S.rt >= 600) { S.rt = 0; if (maxU < 0.7) S.sat = Math.min(18, S.sat + 0.5); else if (maxU > 0.9) S.sat = Math.max(13, S.sat - 0.5); } } else S.sat = 13; }
  const k = dt / 3.6e6; S.E.ch += Wch * k; S.E.fan += Pfan * k; S.E.pump += Pp * k; S.E.tw += Ptw * k; S.E.rh += (Qrh + Qph) * k; S.E.cool += Qcc * k;
  S.last = { w, occ, on, Tmix, foa, mtot, Qcc, Qrh: Qrh + Qph, Wch, Pfan, Pp, Ptw, cop, plr, Tret };
  S.h += dt / 3600;
}
function hvacDay(P) {
  const S = hvacNew(P); for (let i = 0; i < 48 * 30; i++) hvacStep(S, P, 120); // 2 өдөр урьдчилан
  S.h = 0; S.E = { ch: 0, fan: 0, pump: 0, tw: 0, rh: 0, ph: 0, cool: 0 }; S.cf = { ok: 0, all: 0, dh: 0 }; const init = JSON.parse(JSON.stringify({ T: S.T, Tm: S.Tm, sat: S.sat, u: S.u }));
  const H = []; for (let i = 0; i < 24 * 30; i++) { hvacStep(S, P, 120); if (i % 5 === 4) { const L = S.last; H.push({ h: S.h, to: L.w.t, T: S.T.slice(), sat: S.sat, Qcc: L.Qcc / 1000, P: (L.Wch + L.Pfan + L.Pp + L.Ptw) / 1000, rh: L.Qrh / 1000, ch: L.Wch / 1000, fan: L.Pfan / 1000, pt: (L.Pp + L.Ptw) / 1000 }); } }
  return { S, H, init };
}
function HVAC(X) {
  const p = X.p, bag = [];
  /* ---------- барилгын загвар (1:20) ---------- */
  X.add(X.box(12.6, 0.3, 7.6, "#94a3b8"), 0, 0, 0);
  const fl = ZONES.map((Z, i) => { const m = own(X, "#e2e8f0", { r: 0.7 }); bag.push(m); const w = Z.mx[1] - Z.mx[0], d = Z.mz[1] - Z.mz[0]; const b = X.add(X.box(w - 0.06, 0.06, d - 0.06, m), (Z.mx[0] + Z.mx[1]) / 2, 0.3, (Z.mz[0] + Z.mz[1]) / 2); X.tag(b, `Бүс «${Z.n}» — ${Z.A} м², цонх ${Z.win} м²`); return m; });
  const wall = X.mat("#f1f5f9", { r: 0.6 }), part = X.mat("#cbd5e1", { op: 0.55 });
  X.add(X.box(12.2, 1.4, 0.15, wall), 0, 0.36, -3.55); X.add(X.box(0.15, 1.4, 7.2, wall), -6.05, 0.36, 0); X.add(X.box(0.15, 1.4, 7.2, wall), 6.05, 0.36, 0);
  X.add(X.box(12.0, 0.9, 0.06, part), 0, 0.36, 1.0); X.add(X.box(0.06, 0.9, 4.5, part), -3, 0.36, -1.25); X.add(X.box(0.06, 0.9, 4.5, part), 3, 0.36, -1.25);
  const winM = own(X, "#bae6fd", { op: 0.5, r: 0.05, e: "#fde68a", ei: 0 }); bag.push(winM);
  const winW = own(X, "#bae6fd", { op: 0.5, r: 0.05, e: "#fde68a", ei: 0 }), winE = own(X, "#bae6fd", { op: 0.5, r: 0.05, e: "#fde68a", ei: 0 }); bag.push(winW, winE);
  for (let i = 0; i < 6; i++) X.add(X.box(1.5, 1.0, 0.06, winM), -5 + i * 2, 0.5, 3.6);
  X.add(X.box(12.2, 0.2, 0.15, wall), 0, 0.36, 3.6); X.add(X.box(12.2, 0.2, 0.15, wall), 0, 1.5, 3.6);
  for (let i = 0; i < 2; i++) { X.add(X.box(0.06, 1.0, 1.6, winW), -6.08, 0.5, -2.4 + i * 2.2); X.add(X.box(0.06, 1.0, 1.6, winE), 6.08, 0.5, -2.4 + i * 2.2); }
  X.tag(X.add(X.box(0.4, 0.02, 0.4, "#fde68a"), -5.8, 1.7, 3.3), "Өмнөд фасад (+z) — нарны ачаалал хамгийн их 12–14 цагт");
  // хүмүүс
  const pplM = X.mat("#475569", { r: 0.6 }), ppl = []; ZONES.forEach((Z, i) => { const n = Math.round(Z.A / 30); for (let k = 0; k < n; k++) { const g = new T.Group(); g.add(X.cyl(0.1, 0.12, 0.45, pplM)); const hd = X.sphere(0.09, "#fcd34d"); hd.position.y = 0.53; g.add(hd); X.add(g, lerp(Z.mx[0] + 0.6, Z.mx[1] - 0.6, (k + 0.5) / n), 0.36, (Z.mz[0] + Z.mz[1]) / 2 + (k % 2 ? 0.5 : -0.5)); ppl.push(g); } });
  // VAV ба суваг
  const duct = X.mat("#d1d5db", { m: 0.7, r: 0.3 });
  pipe(X, [[-7.2, 2.4, -1.25], [4.5, 2.4, -1.25]], 0.14, duct); pipe(X, [[0, 2.4, -1.25], [0, 2.4, 2.25]], 0.12, duct);
  const vavB = ZONES.map((Z, i) => { const x = i === 0 ? 0 : i === 1 ? -4.5 : i === 2 ? 4.5 : 0, z = i === 0 ? 2.25 : -1.25 + (i === 3 ? 0.0 : 0); const g = new T.Group(); X.add(g, x + (i === 3 ? -1.2 : 0), 2.0, z);
    g.add(X.box(0.5, 0.3, 0.4, "#e5e7eb", { m: 0.4 })); const bl = X.box(0.42, 0.02, 0.34, "#ef4444"); bl.position.y = 0.15; g.add(bl); const dr = X.cyl(0.05, 0.05, 1.1, duct); dr.position.y = -1.1; g.add(dr);
    X.tag(g.children[0], `VAV — бүс «${Z.n}»`); return bl; });
  // AHU, чиллер, цамхаг
  const ahu = X.add(X.box(1.4, 1.6, 2.0, "#94a3b8", { m: 0.3 }), -7.2, 0.3, -1.25); X.tag(ahu, "AHU: холих хаалт (эдийн засагч), шүүлтүүр, хөргөх калорифер, VFD сэнс");
  const afan = fanRotor(X, 0.45, 5, "#1d4ed8"); afan.rotation.y = Math.PI / 2; X.add(afan, -6.48, 1.1, -1.25);
  const chl = new T.Group(); X.add(chl, 7.0, 0.3, -2.4); { const a = barrel(X, 1.6, 0.3, X.mat("#2563eb", { m: 0.4 }), chl); a.position.set(0, 0.35, 0); a.rotation.y = Math.PI / 2; const b = barrel(X, 1.6, 0.3, X.mat("#16a34a", { m: 0.4 }), chl); b.position.set(0, 0.95, 0); b.rotation.y = Math.PI / 2;
    const c = X.cyl(0.25, 0.25, 0.7, "#334155"); c.position.set(0, 1.25, 0); chl.add(c); }
  X.tag(chl.children[0].children[0], "Усан хөргөлттэй винт чиллер (ууршуулагч 7/12 °C, конденсатор)");
  const tw = new T.Group(); X.add(tw, 7.0, 0.3, 1.6); tw.add(X.box(1.3, 1.6, 1.3, "#cbd5e1", { m: 0.2 })); { const st0 = X.cyl(0.55, 0.62, 0.5, "#94a3b8", { open: true }); st0.position.y = 1.6; tw.add(st0); }
  const twf = fanRotor(X, 0.5, 4, "#475569"); twf.rotation.x = -Math.PI / 2; twf.position.y = 1.9; tw.add(twf); X.tag(tw.children[0], "Хөргөх цамхаг: T_ус = t_нойтон + approach (4 K)");
  pipe(X, [[6.4, 0.65, -2.4], [5.8, 0.65, -2.4], [5.8, 2.4, -2.4], [4.5, 2.4, -1.25]], 0.07, X.mat("#2563eb", { m: 0.5 })); pipe(X, [[7.0, 1.25, -1.6], [7.0, 1.25, 0.95]], 0.07, X.mat("#16a34a", { m: 0.5 }));
  const sun = X.add(X.sphere(0.45, own(X, "#fde047", { e: "#facc15", ei: 1.4 })), 0, 6, 8); bag.push(sun.material); X.tag(sun, "Нар (Улаанбаатар, 47.9° хойд өргөрөг)");
  const clk = X.screen(1.6, 0.5, { px: 260, bg: "#020617", fg: "#fde047" }); X.add(clk.mesh, -2.0, 4.6, -3.4);
  const mon = X.monitor({ w: 4.6, h: 2.6 }); X.add(mon.g, 2.2, 0.3, -3.3); X.tag(mon.mesh, "BMS: 24 цагийн эрчим хүчний профиль ба KPI");
  const zl = ZONES.map((Z) => X.label("", [(Z.mx[0] + Z.mx[1]) / 2, 1.3, (Z.mz[0] + Z.mz[1]) / 2]));
  /* ---------- төлөв ---------- */
  const st = { S: null, run: false, day: null, plotT: 0, scrT: 0, key: "", rec: 0 };
  const Pm = () => ({ season: p.season, tset: +p.tset, sat: !!p.sat, econ: !!p.econ, shgc: +p.shgc, eq: +p.eq, vmin: +p.vmin, sched: p.sched });
  const tz = (t) => `hsl(${Math.round(clamp(220 - (t - 19) * 26, 0, 220))},75%,60%)`;
  function plotDay(H) { X.plotSet(0, H.map((q) => [+q.h.toFixed(2), +q.to.toFixed(2)])); for (let i = 0; i < 4; i++) X.plotSet(i + 1, H.map((q) => [+q.h.toFixed(2), +q.T[i].toFixed(2)])); X.plotSet(5, H.map((q) => [+q.h.toFixed(2), +q.sat.toFixed(2)])); }
  function kpi(S) { const E = S.E, tot = E.ch + E.fan + E.pump + E.tw; return { tot, E, cop: E.cool / Math.max(1e-6, E.ch), cf: S.cf.all ? S.cf.ok / S.cf.all * 100 : 100, dh: S.cf.dh }; }
  function finish(day) {
    const K = kpi(day.S), E = K.E; st.day = day;
    X.row([SEAS[p.season].n.split(" ")[0], SCHED[p.sched].n.split(" ")[0], `${p.tset} °C`, p.sat ? "тийм" : "үгүй", p.econ ? "тийм" : "үгүй", nf(+p.shgc, 2), nf(E.ch, 0), nf(E.fan, 0), nf(E.pump + E.tw, 0), nf(K.tot, 0), nf(E.rh, 0), nf(K.cf, 0)]);
    X.result(`<b>24 цагийн дүн (${SEAS[p.season].n}, ${SCHED[p.sched].n}).</b> Хөргөлт ${nf(E.cool, 0)} кВт·ц, чиллер ${nf(E.ch, 0)} кВт·ц (дундаж COP ${nf(K.cop, 2)}), сэнс ${nf(E.fan, 0)}, насос+цамхаг ${nf(E.pump + E.tw, 0)} → нийт цахилгаан <b>${nf(K.tot, 0)} кВт·ц</b>; дахин халаалт ${nf(E.rh, 0)} кВт·ц (дулаан). Ажлын цагийн тав тух (T_тох ± 1 K): <b>${nf(K.cf, 0)} %</b>, хазайлт ${nf(K.dh, 1)} K·ц. ${p.sat ? "SAT reset нь сэнсийг их, чиллерийг бага ачаална — хоёулаа хэмнэлт." : "SAT reset-ийг асааж харьцуул."} ${p.econ ? "" : "Эдийн засагч (чөлөөт хөргөлт) өглөө/оройн сэрүүнд ашигтай."}`);
    st.rec++; X.step(4); st.key = "";
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const S = st.S, L = S && S.last, hh = S ? S.h % 24 : 0, D = st.day;
    txt(c, `BMS · ${SEAS[p.season].n} · ${String(Math.floor(hh)).padStart(2, "0")}:${String(Math.floor((hh % 1) * 60)).padStart(2, "0")}`, 16, 24, { f: F(24, 800), c: "#e2e8f0" });
    const Hs = D ? D.H : [], ser = [{ pts: Hs.map((q) => [q.h, q.ch]), c: "#38bdf8", w: 3 }, { pts: Hs.map((q) => [q.h, q.fan]), c: "#a3e635", w: 3 }, { pts: Hs.map((q) => [q.h, q.pt]), c: "#f59e0b", w: 3 }, { pts: Hs.map((q) => [q.h, q.rh]), c: "#f87171", w: 2.5, dash: [6, 4] }];
    gplot(c, 8, 40, W * 0.6, H - 46, ser, { xr: [0, 24], fs: 15, bg: "#0f172a", xl: "цаг", yl: "кВт", xt: [0, 4, 8, 12, 16, 20, 24], lines: S ? [{ x: hh, c: "#fde047" }] : [],
      over: (sx, sy, X0, Y0) => [["чиллер", "#38bdf8"], ["сэнс", "#a3e635"], ["насос+цамхаг", "#f59e0b"], ["дахин халаалт", "#f87171"]].forEach(([n, cc], i) => txt(c, n, X0 + 8 + i * 120, Y0 + 14, { f: F(14, 800), c: cc })) });
    const K = D ? kpi(D.S) : null, x0 = W * 0.6 + 16;
    infoBox(c, x0, 44, W - x0 - 10, [["T гадна / нойтон", L ? `${nf(L.w.t, 1)} / ${nf(L.w.twb, 1)} °C` : "—"], ["SAT / OA хувь", L ? `${nf(S.sat, 1)} °C / ${nf(L.foa * 100, 0)} %` : "—"], ["ṁ агаар", L ? `${nf(L.mtot, 2)} кг/с` : "—"],
      ["Q хөргөлт / PLR", L ? `${nf(L.Qcc / 1000, 1)} кВт / ${nf(L.plr * 100, 0)} %` : "—"], ["COP чиллер", L && Number.isFinite(L.cop) ? nf(L.cop, 2) : "—"], ["Өдрийн нийт", K ? `${nf(K.tot, 0)} кВт·ц` : "—"], ["Тав тух", K ? `${nf(K.cf, 0)} %` : "—"]], { fs: 15, lh: 30 });
    mon.refresh();
  }
  function show(S) {
    if (!S) return; const L = S.last, hh = S.h % 24;
    ZONES.forEach((Z, i) => { setCol(X, fl[i], tz(S.T[i])); setL(zl[i], `${Z.n} ${nf(S.T[i], 1)}°C · VAV ${nf(S.u[i] * 100, 0)}%`); vavB[i].rotation.z = (1 - (S.mz[i] / S.D.z[i].mmax || 0)) * 1.3; });
    const w = L ? L.w : wx(Pm(), hh); sun.visible = w.sU > 0; if (w.sU > 0) sun.position.set(-w.sE * 7, 1 + w.sU * 7, w.sN * -7 + 0.5);
    setEm(X, winM, "#fde68a", clamp(w.Iv[0] / 600, 0, 1)); setEm(X, winW, "#fde68a", clamp(w.Iv[1] / 600, 0, 1)); setEm(X, winE, "#fde68a", clamp(w.Iv[2] / 600, 0, 1));
    const occ = occF(Pm(), hh); ppl.forEach((g, k) => (g.visible = occ > 0 && (k % 5) / 5 < occ));
    clk.set(`${String(Math.floor(hh)).padStart(2, "0")}:${String(Math.floor((hh % 1) * 60)).padStart(2, "0")}  ${nfs(w.t, 1)}°C`);
  }
  function startRun() { const d = hvacDay(Pm()); st.day = null; st.S = hvacNew(Pm()); Object.assign(st.S, { T: d.init.T.slice(), Tm: d.init.Tm.slice(), sat: d.init.sat, u: d.init.u.slice(), h: 0 }); X.plotClear(); st.H = []; st.run = true; X.act("run", { n: "Зогсоох", icon: "stop", on: true }); X.step(1); }
  function stopRun() { st.run = false; X.act("run", { n: "Симуляци (24 ц)", icon: "play", on: false }); }
  function onParam(k) { if (st.run) stopRun(); st.S = hvacNew(Pm()); st.S.h = 8; const d = hvacDay(Pm()); Object.assign(st.S, { T: d.init.T.slice(), Tm: d.init.Tm.slice() }); show(st.S); st.key = ""; if (k === "sat" || k === "econ") X.step(3); if (k === "shgc" || k === "eq") X.step(2); }
  const I = {
    title: "Барилгын HVAC системийн 24 цагийн симуляци: чиллер – цамхаг – AHU – VAV",
    goal: "4 бүстэй оффисын барилгын (24 × 14 м) <b>дулааны масс, нарны цацраг, хүн, гэрэлтүүлэг, тоног төхөөрөмжийн</b> ачааллыг цаг тутамд загварчилж, <b>VAV + AHU + усан хөргөлттэй чиллер + хөргөх цамхаг</b>-ийн ажиллагаа, <b>нийлүүлэх агаарын T-ийн reset</b>, эдийн засагч, хуваарийн нөлөөг өдрийн <b>нийт кВт·ц ба дулааны тав тухаар</b> үнэлнэ.",
    kit: ["Барилгын 1:20 загвар (4 бүс, цонх S/W/E/N)", "AHU (эдийн засагч, хөргөх калорифер, VFD сэнс), 4 VAV хайрцаг (дахин халаагчтай)", "Усан хөргөлттэй винт чиллер, хөргөх цамхаг, насосууд", "Нарны байрлал (47.9° N), цаг агаарын өдрийн муруй", "BMS: эрчим хүчний профиль, KPI"],
    theory: `<p><b>Бүсийн загвар (2 зангилаа RC):</b> C<sub>а</sub>dT/dt = UA(T<sub>гадна</sub> − T) + 0.5Q<sub>дотоод</sub> + 0.35Q<sub>нар</sub> + H<sub>m</sub>(T<sub>m</sub> − T) + ṁc<sub>p</sub>(T<sub>нийл</sub> − T); C<sub>m</sub>dT<sub>m</sub>/dt = H<sub>m</sub>(T − T<sub>m</sub>) + 0.65Q<sub>нар</sub> + 0.5Q<sub>дотоод</sub> — дулааны масс оргил ачааллыг хойшлуулж бууруулна.</p>
<p><b>Нар:</b> sin α = sin φ sin δ + cos φ cos δ cos H; фасад дээрх цацраг I = DNI·cos θ + диффуз; Q<sub>нар</sub> = A<sub>цонх</sub>·SHGC·I.</p>
<p><b>VAV:</b> хөргөлтийн хэрэгцээгээр урсгал ṁ<sub>min</sub>…ṁ<sub>max</sub>, хүйтэн үед ṁ<sub>min</sub> + дахин халаалт. <b>SAT reset</b> (trim & respond): хамгийн их VAV &lt; 70 % бол SAT +0.5 K (≤ 18 °C), &gt; 90 % бол −0.5 K (≥ 13 °C). Сэнс P ∝ (ṁ/ṁ<sub>d</sub>)<sup>2.4</sup> (статик даралтын reset).</p>
<p><b>Чиллер:</b> COP = 0.6·T<sub>e</sub>/(T<sub>к</sub> − T<sub>e</sub>)·f(PLR), T<sub>к</sub> = t<sub>нойтон</sub> + approach + range·PLR + 2 K; Улаанбаатарын хуурай агаарт t<sub>нойтон</sub> бага тул COP өндөр. <b>Эдийн засагч:</b> t<sub>гадна</sub> &lt; t<sub>буцах</sub> үед гадна агаарын хувийг ихэсгэнэ.</p>`,
    safety: "Бодит барилгад BMS-ийн тохиргоог өөрчлөхөөс өмнө тав тух, агааржуулалтын хамгийн бага хэмжээ (EN 16798, ASHRAE 62.1)-г хангасан эсэхийг шалгана. Чиллерийн хамгаалалт (ууршуулагчийн хөлдөлт, урсгалын реле)-ыг унтраахгүй.",
    steps: ["Улирал, хуваарь, тохируулах T-г сонгож бүсүүд, VAV, AHU, чиллер, цамхгийг танина.",
      "«Симуляци (24 ц)» — бүсийн T, VAV-ийн байрлал, нар, хүмүүсийн өөрчлөлтийг ажиглана (эсвэл «Шууд тооцох»).",
      "SHGC (сүүдэрлэлт) ба тоног төхөөрөмжийн ачааллыг өөрчилж оргил ачаалал, бүсийн хэт халалтыг харьцуулна.",
      "SAT reset, эдийн засагчийг асааж/унтрааж кВт·ц-ийг харьцуулна.",
      "Хувилбар бүрийн дүнг хүснэгтэд бүртгэж хамгийн хэмнэлттэй, тав тухтайг сонгоно."],
    params: [
      { k: "season", n: "Улирал (тооцоот өдөр)", opts: Object.entries(SEAS).map(([k, v]) => [k, v.n]), v: "sum" },
      { k: "sched", n: "Хуваарь (occupancy)", opts: Object.entries(SCHED).map(([k, v]) => [k, v.n]), v: "off" },
      { k: "tset", n: "Хөргөлтийн тохируулах T", u: "°C", min: 22, max: 26, step: 0.5, v: 24 },
      { k: "sat", n: "Нийлүүлэх агаарын T-ийн reset (13→18 °C)", bool: true, v: true },
      { k: "econ", n: "Эдийн засагч (чөлөөт хөргөлт)", bool: true, v: true },
      { k: "shgc", n: "Цонхны SHGC (сүүдэрлэлт)", min: 0.25, max: 0.7, step: 0.05, v: 0.5 },
      { k: "eq", n: "Тоног төхөөрөмжийн ачаалал", u: "Вт/м²", min: 5, max: 30, step: 1, v: 12 },
      { k: "vmin", n: "VAV-ийн хамгийн бага урсгал", u: "%", min: 20, max: 50, step: 5, v: 30 },
    ],
    actions: [{ k: "run", n: "Симуляци (24 ц)", icon: "play", pri: true }, { k: "fast", n: "Шууд тооцох", icon: "play" }],
    chart: { x: "Цаг", y: "T, °C", type: "line", xr: [0, 24], series: [{ n: "T гадна", c: "#94a3b8" }, { n: "Өмнөд", c: "#e11d48" }, { n: "Баруун", c: "#f59e0b" }, { n: "Зүүн", c: "#16a34a" }, { n: "Төв", c: "#2563eb" }, { n: "SAT", c: "#7c3aed" }] },
    cols: ["Улирал", "Хуваарь", "T_тох", "SAT reset", "Эдийн з.", "SHGC", "Чиллер, кВт·ц", "Сэнс", "Насос+цамхаг", "Нийт, кВт·ц", "Дахин халаалт", "Тав тух, %"],
    view: { pos: [0, 10.5, 12.5], target: [0, 1.0, -0.2] },
    reset() { st.run = false; st.day = null; st.rec = 0; X.plotClear(); X.result(null); onParam(); stopRun(); drawMon(); X.step(0); },
    onParam,
    onAction(k) {
      if (k === "run") { if (st.run) stopRun(); else startRun(); }
      if (k === "fast") { stopRun(); const d = hvacDay(Pm()); st.S = d.S; plotDay(d.H); finish(d); show(d.S); X.step(1); }
    },
    tick(dt) {
      if (st.run && st.S) { const S = st.S, n = Math.max(1, Math.round(dt * 1800 / 60)); for (let i = 0; i < n; i++) hvacStep(S, Pm(), 60);
        if ((st.plotT += dt * 1800) >= 900) { st.plotT = 0; const L = S.last; st.H.push({ h: S.h, to: L.w.t, T: S.T.slice(), sat: S.sat, ch: L.Wch / 1000, fan: L.Pfan / 1000, pt: (L.Pp + L.Ptw) / 1000, rh: L.Qrh / 1000 }); plotDay(st.H); st.day = { H: st.H, S }; }
        if (S.h >= 24) { stopRun(); finish({ S, H: st.H }); } }
      if (st.S) { afan.rotation.z += dt * 20 * (st.S.on ? 1 : 0); twf.rotation.z += dt * 18 * (st.S.last && st.S.last.Qcc > 500 ? 1 : 0); }
      st.scrT += dt; if (st.scrT > 0.3) { st.scrT = 0; show(st.S); const key = [st.S && st.S.h.toFixed(1), st.rec, st.run].join("|"); if (key !== st.key) { st.key = key; drawMon(); } }
    },
    read() {
      const S = st.S, L = S && S.last, K = st.day ? kpi(st.day.S) : null;
      return [["Цаг / улирал", S ? `${nf(S.h % 24, 2)} ц · ${SEAS[p.season].n}` : "—"], ["T гадна / нойтон", L ? `${nf(L.w.t, 1)} / ${nf(L.w.twb, 1)}` : "—", "°C"],
        ["Бүсийн T (Ө/Б/З/Т)", S ? S.T.map((t) => nf(t, 1)).join(" / ") : "—", "°C"], ["VAV байрлал", S ? S.u.map((u, i) => nf(S.mz[i] / S.D.z[i].mmax * 100, 0)).join(" / ") : "—", "%"],
        ["SAT / OA хувь", L ? `${nf(S.sat, 1)} °C / ${nf(L.foa * 100, 0)} %` : "—"], ["Агаарын урсгал", L ? nf(L.mtot / 1.0 * 3600, 0) : "—", "м³/ц"], ["Хөргөлтийн ачаалал / PLR", L ? `${nf(L.Qcc / 1000, 1)} кВт / ${nf(L.plr * 100, 0)} %` : "—"],
        ["Чиллер COP / чадал", L && L.Wch > 0 ? `${nf(L.cop, 2)} / ${nf(L.Wch / 1000, 1)} кВт` : "—"], ["Сэнс / насос+цамхаг", L ? `${nf(L.Pfan / 1000, 1)} / ${nf((L.Pp + L.Ptw) / 1000, 1)} кВт` : "—"],
        ["Тооцоот ṁ / чиллер", S ? `${nf(S.D.mdes, 2)} кг/с / ${nf(S.D.qch / 1000, 0)} кВт` : "—"], ["Өдрийн нийт цахилгаан", K ? nf(K.tot, 0) : "—", "кВт·ц"], ["Тав тух (±1 K)", K ? nf(K.cf, 0) : "—", "%"]];
    },
    busy: () => st.run,
    snap: () => ({ rec: st.rec }),
    load(s) { if (!s) return; st.rec = s.rec || 0; onParam(); },
    dispose() { bag.forEach((m) => m.dispose && m.dispose()); bag.length = 0; },
  };
  shadow(X.g); return I;
}

/* ======================= psy — психрометрийн диаграмм ба процессууд ======================= */
const PROC = { heat: "Мэдрэгдэх халаалт", cool: "Хөргөлт-хатаалт (ADP, BF)", steam: "Уураар чийгшүүлэх", spray: "Усаар (адиабат) чийгшүүлэх", mix: "Хоёр урсгалын холилт", psy: "Психрометрээр хэмжих" };
function psyProc(P) {
  const p = patm(P.alt), W1 = Wtr(P.t1, P.rh1 / 100, p), s1 = air(P.t1, W1, p), m = P.m;
  let t2 = P.t1, W2 = W1, extra = {};
  if (P.proc === "heat") { t2 = Math.max(P.t1, P.t2); }
  else if (P.proc === "cool") { const adp = Math.min(P.t2, P.t1 - 0.5), Wa = Wtr(adp, 1, p), bf = clamp(P.k, 0, 1); t2 = adp + bf * (P.t1 - adp); W2 = W1 > Wa ? Wa + bf * (W1 - Wa) : W1; extra = { adp, wet: W1 > Wa }; }
  else if (P.proc === "steam") { const Wt = Wtr(P.t1, P.rh2 / 100, p); W2 = Math.max(W1, Wt); const h2 = s1.h + (W2 - W1) * 2676; t2 = tHW(h2, W2); }
  else if (P.proc === "spray") { const tw = s1.twb, e = clamp(P.k, 0, 1); t2 = P.t1 - e * (P.t1 - tw); W2 = Wwb(t2, tw, p); extra = { tw }; }
  else if (P.proc === "mix") { const Wb = Wtr(P.t2, P.rh2 / 100, p), k = clamp(P.k, 0, 1), hm = (1 - k) * s1.h + k * hTW(P.t2, Wb); W2 = (1 - k) * W1 + k * Wb; t2 = tHW(hm, W2); extra = { tb: P.t2, Wb, fog: W2 > Wtr(t2, 1, p) }; }
  if (P.proc === "mix" && extra.fog) { const h = hTW(t2, W2); t2 = bisect((t) => hTW(t, Wtr(t, 1, p)) - h, -40, 60, 40); W2 = Wtr(t2, 1, p); }
  const s2 = air(t2, W2, p), Q = m * (s2.h - s1.h), dW = m * (W2 - W1) * 3600;
  const SHR = P.proc === "cool" ? (m * 1.006 * (s1.t - s2.t)) / Math.max(1e-6, -Q) : NaN;
  // психрометр: p_v = p_ws(t_wb) − A·p·(t − t_wb), A = 6.6·10⁻⁴ 1/K (агааржуулсан)
  const A = 6.6e-4, pvT = pws(s1.twb) - A * p * (P.t1 - s1.twb), pv0 = pws(s1.twb) - A * 101.325 * (P.t1 - s1.twb);
  return { p, s1, s2, Q, dW, SHR, m, extra, rhPsy: pvT / pws(P.t1), rhSea: pv0 / pws(P.t1) };
}
// Психрометрийн диаграммыг канвас дээр зурна: o = {x, y, w, h, tr:[a,b], wr:[0,b], fs, pts:[[t,W,шошго]], line:[[t,W],…]}
function psyChart(c, p, o) {
  const [ta, tb] = o.tr, wb = o.wmax, fs = o.fs || 16;
  const g = gplot(c, o.x, o.y, o.w, o.h, [], { xr: [ta, tb], yr: [0, wb], fs, bg: o.bg || "#0f172a", xl: "t, °C (хуурай)", yl: "x, г/кг", nx: 7, ny: 6 });
  c.save(); c.beginPath(); c.rect(g.X0, g.Y0, g.pw, g.ph); c.clip();
  // энтальпийн шугам
  c.strokeStyle = "rgba(250,204,21,.28)"; c.lineWidth = 1;
  for (let h = -20; h <= 140; h += 10) { c.beginPath(); let st = false; for (let t = ta; t <= tb; t += 1) { const W = (h - 1.006 * t) / (2501 + 1.86 * t); if (W < 0 || W * 1000 > wb + 2) { st = false; continue; } if (W > Wtr(t, 1, p)) { st = false; continue; } st ? c.lineTo(g.sx(t), g.sy(W * 1000)) : c.moveTo(g.sx(t), g.sy(W * 1000)); st = true; } c.stroke();
    const t0 = bisect((t) => hTW(t, Wtr(t, 1, p)) - h, -40, 60, 30); if (t0 > ta + 1 && t0 < tb - 1 && Wtr(t0, 1, p) * 1000 < wb) txt(c, `${h}`, g.sx(t0) - 4, g.sy(Wtr(t0, 1, p) * 1000) - 6, { f: F(fs * 0.7, 700), c: "rgba(250,204,21,.8)", a: "right" }); }
  // φ муруйнууд
  for (let r = 0.1; r <= 1.001; r += 0.1) { c.strokeStyle = r > 0.99 ? "#e2e8f0" : "rgba(125,211,252,.45)"; c.lineWidth = r > 0.99 ? 2.6 : 1.1; c.beginPath(); let st = false;
    for (let t = ta; t <= tb; t += 0.5) { const W = Wtr(t, r, p) * 1000; if (W > wb + 3) break; st ? c.lineTo(g.sx(t), g.sy(W)) : c.moveTo(g.sx(t), g.sy(W)); st = true; } c.stroke();
    if (r < 0.95 && Math.round(r * 10) % 2 === 0) { const t = bisect((tt) => Wtr(tt, r, p) * 1000 - wb * 0.85, ta, tb + 30, 30); if (t < tb) txt(c, `${Math.round(r * 100)}%`, g.sx(t) + 3, g.sy(wb * 0.85), { f: F(fs * 0.72, 700), c: "rgba(125,211,252,.9)" }); } }
  if (o.sea) { c.setLineDash([6, 5]); c.strokeStyle = "rgba(248,113,113,.7)"; c.lineWidth = 1.6; c.beginPath(); let st = false; for (let t = ta; t <= tb; t += 0.5) { const W = Wtr(t, 1, 101.325) * 1000; if (W > wb + 3) break; st ? c.lineTo(g.sx(t), g.sy(W)) : c.moveTo(g.sx(t), g.sy(W)); st = true; } c.stroke(); c.setLineDash([]); }
  if (o.line && o.line.length > 1) { c.strokeStyle = "#f472b6"; c.lineWidth = 4; c.beginPath(); o.line.forEach(([t, W], i) => (i ? c.lineTo(g.sx(t), g.sy(W * 1000)) : c.moveTo(g.sx(t), g.sy(W * 1000)))); c.stroke(); }
  for (const [t, W, n, cc] of o.pts || []) { c.fillStyle = cc || "#fde047"; c.beginPath(); c.arc(g.sx(t), g.sy(W * 1000), fs * 0.38, 0, TAU); c.fill(); if (n) txt(c, n, g.sx(t) + fs * 0.5, g.sy(W * 1000) - fs * 0.6, { f: F(fs * 0.95, 800), c: cc || "#fde047", halo: "#0f172a" }); }
  c.restore(); return g;
}
function PSY(X) {
  const p = X.p, bag = [];
  const ductM = own(X, "#93c5fd", { op: 0.3, r: 0.1, side: true }); bag.push(ductM);
  /* ---------- агааржуулалтын сургалтын суваг ---------- */
  X.add(X.box(11.6, 0.2, 1.6, "#475569"), -1.0, 0, -1.6); for (const x of [-6.2, -1.0, 4.2]) X.add(X.box(0.12, 1.4, 0.12, "#64748b"), x, 0.2, -1.6);
  const duct = X.box(10.4, 1.1, 1.1, ductM); X.add(duct, -1.0, 1.6, -1.6); X.tag(duct, "Тунгалаг сургалтын суваг 300 × 300 мм (агаарын урсгал ṁ)");
  for (const [y, z] of [[1.6, -1.05], [1.6, -2.15], [2.7, -1.05], [2.7, -2.15]]) X.add(X.box(10.4, 0.05, 0.05, "#334155", { m: 0.5 }), -1.0, y - 0.025, z);
  for (const x of [-6.2, -4.9, -3.4, -1.8, -0.2, 1.2, 2.6, 4.2]) { X.add(X.box(0.06, 0.06, 1.16, "#475569"), x, 1.57, -1.6); X.add(X.box(0.06, 0.06, 1.16, "#475569"), x, 2.67, -1.6); X.add(X.box(0.06, 1.1, 0.06, "#475569"), x, 1.6, -1.03); }
  const fan = new T.Group(); X.add(fan, -6.3, 2.15, -1.6); { const r = X.cyl(0.6, 0.6, 0.3, "#334155", { open: true, seg: 28 }); r.rotation.z = Math.PI / 2; fan.add(r); const rot = fanRotor(X, 0.55, 5, "#1d4ed8"); rot.rotation.y = Math.PI / 2; fan.add(rot); fan.userData.rot = rot; }
  X.tag(fan.userData.rot, "Тэнхлэгийн сэнс (давтамжаар тохируулна)");
  const hcM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0 }); bag.push(hcM); const heater = new T.Group(); X.add(heater, -4.2, 1.7, -1.6); for (let i = 0; i < 4; i++) { const c0 = X.tube([[0, 0.1 + i * 0.22, -0.45], [0.1, 0.1 + i * 0.22, 0], [0, 0.1 + i * 0.22, 0.45]], 0.03, hcM); heater.add(c0); }
  X.tag(heater.children[0], "Цахилгаан халаагч (1–3 кВт) — мэдрэгдэх халаалт, x = const");
  const ft = finTex(X, bag); ft.repeat.set(1, 2); const ccM = own(X, "#bfdbfe", { map: ft, m: 0.3, r: 0.5, e: "#3b82f6", ei: 0 }); bag.push(ccM);
  X.tag(X.add(X.box(0.35, 1.0, 1.0, ccM), -2.6, 1.65, -1.6), "Хөргөх ороомог (шууд ууршилттай) — ADP ба bypass factor");
  const drip = []; for (let i = 0; i < 5; i++) { const d0 = X.add(X.sphere(0.035, "#38bdf8", { seg: 8 }), -2.6, 1.6, -1.95 + i * 0.18); d0.visible = false; drip.push(d0); }
  X.add(X.box(0.5, 0.06, 1.0, "#94a3b8", { m: 0.5 }), -2.6, 1.55, -1.6);
  const lance = X.cyl(0.04, 0.04, 1.0, "#e5e7eb", { m: 0.7 }); lance.rotation.x = Math.PI / 2; X.add(lance, -1.0, 1.85, -1.1); X.tag(lance, "Уурын чийгшүүлэгч — изотерм (t ≈ const, x ↑)");
  const steam = X.bubbles({ x: -1.0, z: -1.6, r: 0.35, y0: 1.86, y1: 2.55, size: 0.04, n: 30, speed: 0.5, color: "#f8fafc" });
  const noz = []; for (let i = 0; i < 3; i++) { const n0 = X.add(X.cyl(0.04, 0.06, 0.12, "#64748b"), 0.4, 2.6, -1.9 + i * 0.3); noz.push(n0); }
  X.tag(noz[1], "Усан шүршигч (адиабат) — t_нойтон ≈ const, ε = (t₁ − t₂)/(t₁ − t_н)");
  const mist = X.bubbles({ x: 0.4, z: -1.6, r: 0.35, y0: 1.1, y1: 2.55, size: 0.025, n: 40, speed: -0.3, color: "#bae6fd" });
  const side = X.box(1.0, 1.0, 1.6, ductM); X.add(side, 1.9, 1.65, -0.45); X.tag(side, "Холих хайрцаг — 2-р урсгалын оролт (хаалттай тохируулна)");
  const mixD = X.box(0.04, 0.9, 0.9, "#94a3b8", { m: 0.5 }); X.add(mixD, 1.9, 1.7, 0.3);
  // мэдрэгчийн станцууд
  const sens = [[-5.4, "1"], [3.6, "2"]].map(([x, n]) => { const g = new T.Group(); X.add(g, x, 2.7, -1.0); g.add(X.box(0.8, 0.5, 0.12, "#111827")); const s = X.screen(0.74, 0.42, { px: 200, bg: "#04130d", fg: "#7dffb2", align: "left" }); s.mesh.position.set(0, 0.25, 0.065); g.add(s.mesh);
    const pr = X.cyl(0.03, 0.03, 0.6, "#94a3b8"); pr.position.set(0, -0.6, -0.4); g.add(pr); X.tag(g.children[0], `Станц ${n}: t ба φ мэдрэгч (багтаамжийн)`); return s; });
  // Ассманы психрометр
  const psy = new T.Group(); X.add(psy, -4.2, 0.2, 1.6); psy.add(X.cyl(0.35, 0.4, 0.1, "#334155")); { const pole = X.cyl(0.04, 0.04, 1.4, "#94a3b8"); psy.add(pole); }
  const head = new T.Group(); head.position.y = 1.5; psy.add(head); head.add(X.cyl(0.14, 0.14, 0.35, "#cbd5e1", { m: 0.7 }));
  const thW = []; for (const [s, c] of [[-1, "#ef4444"], [1, "#3b82f6"]]) { const th = X.cyl(0.03, 0.03, 0.9, X.glass()); th.position.set(s * 0.12, -0.9, 0); head.add(th); const bulb = X.sphere(0.05, c); bulb.position.set(s * 0.12, -0.95, 0); head.add(bulb); thW.push(bulb); }
  { const wick = X.cyl(0.055, 0.055, 0.14, "#f8fafc", { r: 1 }); wick.position.set(0.12, -0.98, 0); head.add(wick); }
  X.tag(head.children[0], "Ассманы агааржуулсан психрометр: хуурай (улаан) ба нойтон (цэнхэр, даавуутай) термометр, 2.5 м/с");
  const pScr = X.screen(1.2, 0.5, { px: 260, bg: "#020617", fg: "#fde68a", align: "left" }); X.add(pScr.mesh, -4.2, 2.4, 1.62);
  const mon = X.monitor({ w: 4.6, h: 2.9 }); X.add(mon.g, 3.9, 0.1, 1.9); mon.g.rotation.y = -0.2; X.tag(mon.mesh, "Психрометрийн диаграмм (ASHRAE, p = f(өндөр))");
  const FLs = flow(X, [[[-6.0, 2.15, -1.6], [-1.6, 2.15, -1.6]], [[-1.6, 2.15, -1.6], [4.2, 2.15, -1.6]], [[1.9, 2.15, 0.6], [1.9, 2.15, -1.2]]], bag, { dens: 3, r: 0.06 });
  const ov = X.overlay({ title: "Психрометрийн диаграмм — дарж төлөв сонгоно", w: 360, h: 300, hidden: true });
  /* ---------- төлөв ---------- */
  const st = { on: false, spin: 0, meas: 0, key: "", scrT: 0, rec: 0 };
  let R = null;
  const Pm = () => ({ alt: +p.alt, t1: +p.t1, rh1: +p.rh1, proc: p.proc, t2: +p.t2, rh2: +p.rh2, k: +p.k, m: +p.m });
  const rng2 = () => { const a = Math.min(R.s1.t, R.s2.t, p.proc === "mix" ? +p.t2 : 99, R.s1.tdp), b = Math.max(R.s1.t, R.s2.t, p.proc === "mix" ? +p.t2 : -99); return [Math.floor(Math.min(-10, a - 5) / 5) * 5, Math.ceil(Math.max(35, b + 5) / 5) * 5]; };
  function chartSide() {
    const [ta, tb] = rng2(), p0 = R.p, wmax = Math.max(15, Math.ceil(Math.max(R.s1.W, R.s2.W, Wtr(Math.min(tb, 30), 1, p0)) * 1000 / 5) * 5 + 2);
    X.chartCfg({ xr: [ta, tb], yr: [0, wmax] });
    [1, 0.8, 0.6, 0.4, 0.2].forEach((r, i) => { const P = []; for (let t = ta; t <= tb; t += 1) { const W = Wtr(t, r, p0) * 1000; if (W > wmax) break; P.push([t, +W.toFixed(3)]); } X.plotSet(i, P); });
    const L = [[R.s1.t, R.s1.W]]; if (p.proc === "cool" && R.extra.wet) L.push([R.s2.t, R.s2.W], [R.extra.adp, Wtr(R.extra.adp, 1, p0)]); else if (p.proc === "mix") L.splice(0, 1, [R.s1.t, R.s1.W], [R.s2.t, R.s2.W], [R.extra.tb, R.extra.Wb]); else L.push([R.s2.t, R.s2.W]);
    X.plotSet(5, p.proc === "psy" ? [] : L.map(([t, W]) => [+t.toFixed(2), +(W * 1000).toFixed(3)]));
    const S = []; for (let t = ta; t <= tb; t += 1) { const W = Wtr(t, 1, 101.325) * 1000; if (W > wmax) break; S.push([t, +W.toFixed(3)]); } X.plotSet(6, S);
  }
  function procLine() { const p0 = R.p; if (p.proc === "psy") return []; if (p.proc === "mix") return [[R.s1.t, R.s1.W], [R.s2.t, R.s2.W], [R.extra.tb, R.extra.Wb]]; if (p.proc === "cool" && R.extra.wet) return [[R.s1.t, R.s1.W], [R.s2.t, R.s2.W], [R.extra.adp, Wtr(R.extra.adp, 1, p0)]]; return [[R.s1.t, R.s1.W], [R.s2.t, R.s2.W]]; }
  function ptsList() { const L = [[R.s1.t, R.s1.W, "1"]]; if (p.proc !== "psy") L.push([R.s2.t, R.s2.W, p.proc === "mix" ? "M" : "2", "#f472b6"]); if (p.proc === "mix") L.push([R.extra.tb, R.extra.Wb, "B", "#a3e635"]); if (p.proc === "cool" && R.extra.wet) L.push([R.extra.adp, Wtr(R.extra.adp, 1, R.p), "ADP", "#38bdf8"]); return L; }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const [ta, tb] = rng2(), wmax = Math.max(15, Math.ceil(Math.max(R.s1.W, R.s2.W, Wtr(Math.min(tb, 30), 1, R.p)) * 1000 / 5) * 5 + 2);
    txt(c, `${PROC[p.proc]} · p = ${nf(R.p, 1)} кПа (${p.alt} м)`, 16, 24, { f: F(24, 800), c: "#e2e8f0" });
    const g = psyChart(c, R.p, { x: 6, y: 40, w: W * 0.68, h: H - 46, tr: [ta, tb], wmax, fs: 16, line: procLine(), pts: ptsList(), sea: true });
    const s1 = R.s1, s2 = R.s2, x0 = W * 0.68 + 12;
    infoBox(c, x0, 44, W - x0 - 8, [["", "1        2"], ["t, °C", `${nf(s1.t, 1).padStart(6)} ${nf(s2.t, 1).padStart(6)}`], ["φ, %", `${nf(s1.rh * 100, 0).padStart(6)} ${nf(s2.rh * 100, 0).padStart(6)}`], ["x, г/кг", `${nf(s1.W * 1000, 2).padStart(6)} ${nf(s2.W * 1000, 2).padStart(6)}`],
      ["h, кЖ/кг", `${nf(s1.h, 1).padStart(6)} ${nf(s2.h, 1).padStart(6)}`], ["t_н, °C", `${nf(s1.twb, 1).padStart(6)} ${nf(s2.twb, 1).padStart(6)}`], ["t_ш, °C", `${nf(s1.tdp, 1).padStart(6)} ${nf(s2.tdp, 1).padStart(6)}`], ["v, м³/кг", `${nf(s1.v, 3).padStart(6)} ${nf(s2.v, 3).padStart(6)}`],
      ["Q, кВт", nf(R.Q, 2)], ["Δx·ṁ, кг/ц", nf(R.dW, 2)], ...(p.proc === "cool" ? [["SHR", nf(R.SHR, 2)]] : p.proc === "psy" ? [["φ (p_UB / p_0)", `${nf(R.rhPsy * 100, 1)} / ${nf(R.rhSea * 100, 1)} %`]] : [])], { fs: 14, lh: 26 });
    txt(c, "-- φ = 100 % далайн түвшинд", g.X0 + 10, g.Y0 + 14, { f: F(14, 700), c: "rgba(248,113,113,.9)" });
    mon.refresh();
  }
  function drawOv() {
    if (ov.el.hidden) return; const c = ov.ctx; c.clearRect(0, 0, ov.W, ov.H);
    const [ta, tb] = rng2(), wmax = Math.max(15, Math.ceil(Math.max(R.s1.W, R.s2.W, Wtr(Math.min(tb, 30), 1, R.p)) * 1000 / 5) * 5 + 2);
    st.ovg = psyChart(c, R.p, { x: 0, y: 0, w: ov.W, h: ov.H, tr: [ta, tb], wmax, fs: 10, line: procLine(), pts: ptsList(), bg: "#0f172a" }); st.ovr = { ta, tb, wmax };
  }
  ov.cv.addEventListener("pointerdown", (e) => {
    const g = st.ovg, r = ov.cv.getBoundingClientRect(); if (!g) return; const x = (e.clientX - r.left) * ov.W / r.width, y = (e.clientY - r.top) * ov.H / r.height;
    const t = st.ovr.ta + (x - g.X0) / g.pw * (st.ovr.tb - st.ovr.ta), W = (g.Y0 + g.ph - y) / g.ph * st.ovr.wmax / 1000; if (!(t > st.ovr.ta && t < st.ovr.tb && W > 0)) return;
    const rh = clamp(rhTW(t, W, R.p) * 100, 5, 100); X.setParam("t1", Math.round(t)); X.setParam("rh1", Math.round(rh)); onParam("t1"); X.step(1); X.sync();
  });
  function drawSens() { const e = () => st.on ? gss(Math.random) * 0.05 : 0; sens[0].set([`t ${nf(R.s1.t + e(), 1)} °C`, `φ ${nf(R.s1.rh * 100, 0)} %`]); sens[1].set(st.on ? [`t ${nf(R.s2.t + e(), 1)} °C`, `φ ${nf(Math.min(100, R.s2.rh * 100), 0)} %`] : ["—", "—"]); }
  function record() {
    if (p.proc === "psy") { st.meas = 3; X.row([PROC.psy, nf(R.s1.t, 1), nf(R.s1.twb, 1), nf(R.p, 1), `${nf(R.rhPsy * 100, 1)} %`, `${nf(R.rhSea * 100, 1)} %`, nf(R.s1.W * 1000, 2), nf(R.s1.h, 1), nf(R.s1.tdp, 1), "—", "—"]); X.step(4); return; }
    if (!st.on) { X.note("Сэнсийг асаана уу", true); return; }
    X.row([PROC[p.proc], `${nf(R.s1.t, 1)} → ${nf(R.s2.t, 1)}`, `${nf(R.s1.rh * 100, 0)} → ${nf(Math.min(100, R.s2.rh * 100), 0)} %`, nf(R.p, 1), `${nf(R.s1.W * 1000, 2)} → ${nf(R.s2.W * 1000, 2)}`, `${nf(R.s1.h, 1)} → ${nf(R.s2.h, 1)}`, nf(R.s2.twb, 1), nf(R.s2.tdp, 1), nf(R.Q, 2), nf(R.dW, 2), Number.isFinite(R.SHR) ? nf(R.SHR, 2) : "—"]);
    st.rec++; X.step(3);
  }
  function onParam(k) { R = psyProc(Pm()); chartSide(); st.key = ""; drawOv(); if (k === "proc") X.step(2); if (k === "alt") X.step(5); }
  const I = {
    title: "Психрометрийн диаграмм: агаарын төлөв, халаах, хөргөх-хатаах, чийгшүүлэх, холих процесс",
    goal: "Чийглэг агаарын төлөвийн үзүүлэлтүүд (t, φ, x, h, t<sub>ш</sub>, t<sub>н</sub>, v)-ийг <b>интерактив психрометрийн диаграмм</b> дээр тодорхойлж, сургалтын сувагт <b>мэдрэгдэх халаалт, хөргөлт-хатаалт (ADP, bypass factor), уураар ба усаар чийгшүүлэх, хоёр урсгалын холилт</b>-ыг хэмжиж; Ассманы психрометрээр φ-г тодорхойлж, <b>Улаанбаатарын өндрийн (1350 м, p ≈ 86 кПа)</b> нөлөөг тооцно.",
    kit: ["Тунгалаг агааржуулалтын суваг, тэнхлэгийн сэнс", "Цахилгаан халаагч, хөргөх ороомог (конденсатын тавиур), уурын ба усан чийгшүүлэгч", "Холих хайрцаг (2-р урсгал)", "t/φ мэдрэгчтэй 2 станц", "Ассманы агааржуулсан психрометр", "Психрометрийн диаграммын дэлгэц ба интерактив цонх"],
    theory: `<p><b>Төлөв:</b> x = 0.622·p<sub>v</sub>/(p − p<sub>v</sub>), φ = p<sub>v</sub>/p<sub>ws</sub>(t), h = 1.006t + x(2501 + 1.86t) кЖ/кг, v = 0.287(t + 273.15)(1 + 1.608x)/p; p<sub>ws</sub> — Hyland–Wexler (ASHRAE). Агаар мандлын даралт p = 101.325(1 − 2.256·10⁻⁵z)<sup>5.256</sup> — 1350 м-т ≈ 86.1 кПа: ижил t, φ-д x нь далайн түвшнийхээс ≈ 18 % их.</p>
<p><b>Процессууд:</b> халаалт — x = const, Q = ṁ(h₂ − h₁); хөргөлт-хатаалт — гаралт ADP ба оролтыг холбосон шулуун дээр: t₂ = t<sub>ADP</sub> + BF(t₁ − t<sub>ADP</sub>), SHR = Q<sub>мэдр</sub>/Q<sub>нийт</sub>; уураар чийгшүүлэх — t ≈ const; усаар (адиабат) — t<sub>н</sub> ≈ const, ε = (t₁ − t₂)/(t₁ − t<sub>н</sub>); холилт — 1 ба B цэгийг холбосон шулуун дээр массын харьцаагаар (тойргоос гадуур бол манан).</p>
<p><b>Психрометр:</b> p<sub>v</sub> = p<sub>ws</sub>(t<sub>н</sub>) − A·p·(t − t<sub>н</sub>), A = 6.6·10⁻⁴ К⁻¹ (агааржуулсан) — p-г 101.3 кПа гэж авбал Улаанбаатарт φ-г хэдэн хувиар буруу тооцно.</p>`,
    safety: "Цахилгаан халаагчийг сэнсгүй асаахгүй (хэт халалт). Уурын хоолой 100 °C. Конденсат, шүршсэн ус цахилгаан тоноглол руу гоожихгүй байх. Психрометрийн мөнгөн устай термометрийг хагалахгүй — спирттэй эсвэл дижитал хэрэглэнэ.",
    steps: ["Өндөр (даралт), оролтын агаарын t₁, φ₁-ийг тохируулж (эсвэл интерактив диаграмм дээр дарж) төлөвийн бүх үзүүлэлтийг уншина.",
      "Сэнсийг асааж станц 1, 2-ийн заалтыг ажиглана.",
      "Процессыг сонгож (халаах, хөргөх-хатаах, чийгшүүлэх, холих) параметрийг тохируулна.",
      "«Бүртгэх» — 1 → 2 төлөв, Q, конденсат/ус, SHR-ийг хүснэгтэд оруулж диаграмм дээр шалгана.",
      "Психрометрээр t, t_н-г хэмжиж φ-г p_UB ба 101.3 кПа-аар тооцож алдааг харьцуулна.",
      "Өндрийг 0 → 3000 м өөрчилж φ = 100 % муруй ба x, v-ийн өөрчлөлтийг дүгнэнэ."],
    params: [
      { k: "alt", n: "Далайн түвшнээс дээш өндөр", u: "м", min: 0, max: 3000, step: 50, v: 1350 },
      { k: "t1", n: "Оролтын агаар t₁", u: "°C", min: -30, max: 45, step: 1, v: 30 },
      { k: "rh1", n: "Оролтын агаар φ₁", u: "%", min: 5, max: 100, step: 1, v: 45 },
      { k: "proc", n: "Процесс", opts: Object.entries(PROC), v: "cool" },
      { k: "t2", n: "t₂: халаах гаралт / ADP / 2-р урсгалын t", u: "°C", min: -30, max: 60, step: 1, v: 8 },
      { k: "rh2", n: "φ₂: чийгшүүлэх зорилт / 2-р урсгалын φ", u: "%", min: 5, max: 100, step: 1, v: 50 },
      { k: "k", n: "BF (хөргөх) / ε (шүршигч) / 2-р урсгалын хувь", min: 0, max: 1, step: 0.01, v: 0.15 },
      { k: "m", n: "Агаарын массын урсгал ṁ", u: "кг/с", min: 0.1, max: 2, step: 0.05, v: 0.5 },
    ],
    actions: [{ k: "run", n: "Сэнс асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "psy", n: "Психрометрээр хэмжих", icon: "play" }, { k: "ov", n: "Интерактив диаграмм", icon: "play" }],
    chart: { x: "t, °C", y: "x, г/кг", type: "line", series: [{ n: "φ 100 %", c: "#0f172a" }, { n: "80", c: "#64748b" }, { n: "60", c: "#94a3b8" }, { n: "40", c: "#cbd5e1" }, { n: "20", c: "#e2e8f0" }, { n: "процесс", c: "#e11d48" }, { n: "100 % (0 м)", c: "#f59e0b" }] },
    cols: ["Процесс", "t, °C", "φ", "p, кПа", "x, г/кг", "h, кЖ/кг", "t_н₂", "t_ш₂", "Q, кВт", "Δx·ṁ, кг/ц", "SHR"],
    view: { pos: [-0.6, 8.6, 12.8], target: [-0.6, 1.8, -1.0] },
    reset() { st.on = false; st.rec = 0; st.meas = 0; onParam(); X.result(null); X.act("run", { n: "Сэнс асаах", icon: "play", on: false }); drawMon(); drawSens(); pScr.set([`t  ${nf(R.s1.t, 1)} °C`, `tн ${nf(R.s1.twb, 1)} °C`]); X.step(0); },
    onParam,
    onAction(k) {
      if (k === "run") { st.on = !st.on; X.act("run", { n: st.on ? "Сэнс зогсоох" : "Сэнс асаах", icon: st.on ? "stop" : "play", on: st.on }); if (st.on) X.step(1); }
      if (k === "rec") record();
      if (k === "psy") { X.setParam("proc", "psy"); onParam("proc"); st.spin = 2.5; record(); const e = (R.rhSea - R.rhPsy) * 100;
        X.result(`<b>Психрометр.</b> t = ${nf(R.s1.t, 1)} °C, t<sub>н</sub> = ${nf(R.s1.twb, 1)} °C, p = ${nf(R.p, 1)} кПа → φ = ${nf(R.rhPsy * 100, 1)} %. Хэрэв p = 101.3 кПа (далайн түвшин) гэж бодвол φ = ${nf(R.rhSea * 100, 1)} % — алдаа ${nfs(e, 1)} %-ийн нэгж. Иймд Улаанбаатарт психрометрийн хүснэгтийг ${nf(R.p, 0)} кПа-д тохируулсныг хэрэглэнэ.`); }
      if (k === "ov") { ov.show(ov.el.hidden); drawOv(); X.step(0); }
    },
    tick(dt, tt) {
      const on = st.on; fan.userData.rot.rotation.x += dt * 25 * (on ? 1 : 0);
      const pr = p.proc; setEm(X, hcM, "#ef4444", on && pr === "heat" ? 1.6 : 0); setEm(X, ccM, "#3b82f6", on && pr === "cool" ? 0.7 : 0);
      steam.set(on && pr === "steam" && R.dW > 0 ? 0.8 : 0); mist.set(on && pr === "spray" && +p.k > 0.02 ? 0.9 : 0); mixD.rotation.y = pr === "mix" ? -1.2 * +p.k : 0;
      drip.forEach((d0, i) => { d0.visible = on && pr === "cool" && R.extra.wet; if (d0.visible) d0.position.y = 1.55 - ((tt * 0.8 + i * 0.23) % 1) * 1.2; });
      FLs.set(0, on ? 2.2 * +p.m / 0.5 : 0, tcol(R.s1.t)); FLs.set(1, on ? 2.2 * +p.m / 0.5 : 0, tcol(R.s2.t)); FLs.set(2, on && pr === "mix" ? 1.6 : 0, tcol(+p.t2)); FLs.tick(dt);
      if (st.spin > 0) { st.spin -= dt; head.rotation.y += dt * 12; }
      thW[1].scale.setScalar(1 + 0.15 * Math.sin(tt * 4) * (st.spin > 0 ? 1 : 0));
      st.scrT += dt; if (st.scrT > 0.4) { st.scrT = 0; drawSens(); pScr.set([`t  ${nf(R.s1.t, 1)} °C`, `tн ${nf(R.s1.twb, 1)} °C`]);
        const key = [JSON.stringify(Pm()), on].join("|"); if (key !== st.key) { st.key = key; drawMon(); drawOv(); } }
    },
    read() {
      const s1 = R.s1, s2 = R.s2;
      return [["Агаар мандлын даралт p", nf(R.p, 2), "кПа"], ["Төлөв 1: t / φ / x", `${nf(s1.t, 1)} °C / ${nf(s1.rh * 100, 0)} % / ${nf(s1.W * 1000, 2)} г/кг`], ["Төлөв 1: h / v", `${nf(s1.h, 1)} кЖ/кг / ${nf(s1.v, 3)} м³/кг`],
        ["Төлөв 1: t_н / t_ш", `${nf(s1.twb, 1)} / ${nf(s1.tdp, 1)}`, "°C"], ["Төлөв 2: t / φ / x", p.proc === "psy" ? "—" : `${nf(s2.t, 1)} °C / ${nf(Math.min(100, s2.rh * 100), 0)} % / ${nf(s2.W * 1000, 2)} г/кг`],
        ["Төлөв 2: h / t_н / t_ш", p.proc === "psy" ? "—" : `${nf(s2.h, 1)} / ${nf(s2.twb, 1)} / ${nf(s2.tdp, 1)}`], ["Дулаан Q = ṁ·Δh", p.proc === "psy" ? "—" : nf(R.Q, 2), "кВт"],
        ["Ус: конденсат(−) / нэмсэн(+)", p.proc === "psy" ? "—" : nf(R.dW, 2), "кг/ц"], ["SHR / ADP", p.proc === "cool" ? `${nf(R.SHR, 2)} / ${nf(R.extra.adp, 1)} °C` : "—"],
        ["Эзлэхүүний урсгал V̇₁", nf(+p.m * s1.v * 3600, 0), "м³/ц"], ["Психрометр φ (p_UB / 101.3)", `${nf(R.rhPsy * 100, 1)} / ${nf(R.rhSea * 100, 1)}`, "%"], ...(p.proc === "mix" && R.extra.fog ? [["Анхааруулга", "холилт манан үүсгэнэ!"]] : [])];
    },
    snap: () => ({ on: st.on }),
    load(s) { if (!s) return; st.on = !!s.on; onParam(); },
    dispose() { bag.forEach((m) => m.dispose && m.dispose()); bag.length = 0; },
  };
  shadow(X.g); return I;
}

/* ======================= ctrl — хүйтэн агуулахын хөргөлтийн автомат удирдлага ======================= */
const CF = { none: "Гэмтэлгүй", cfan: "Конденсаторын 2 сэнс эвдэрсэн", eevs: "EEV гацсан (15 %)", efan: "Ууршуулагчийн сэнс эвдэрсэн", leak: "Хөргөгч алдагдаж байна", oil: "Тосны насос эвдэрсэн", sol: "Соленоид хавхлага нэвчдэг" };
function ctrlNew(P) {
  const R = ref("R404A");
  return { R, t: 0, Tr: P.tset + 1, Tp: P.tset + 1, Te: P.tset + 1, Tc: P.tamb + 2, SH: 8, shBuf: new Float32Array(20), bi: 0, u: 30, I: 30, comp: false, sol: true, call: true, fans: 0, fst: 0, def: 0, dT: 0, Tcoil: P.tset, frost: 0, lastDef: 0,
    off: 999, run: 0, starts: [], alarm: "", oilT: 0, dpo: 0, chg: 1, stuck: NaN, E: 0, rt: 0, tt: 0, shS: 0, shS2: 0, shN: 0, door: false, nz: rng(77), hist: [] };
}
function ctrlStep(S, P, dt) {
  const R = S.R, f = P.fault, K = 1;
  // термостат → соленоид (pump-down)
  const cutIn = P.tset + P.diff, cutOut = P.tset;
  if (S.def === 0) { if (S.Tr >= cutIn) S.call = true; else if (S.Tr <= cutOut) S.call = false; }
  S.sol = S.def === 0 && S.call;
  const solFlow = S.sol ? 1 : f === "sol" ? 0.12 : 0;
  // даралтын реле
  const pe = R.psat(S.Te), pLPo = R.psat(P.tset - 18), pLPi = R.psat(P.tset - 6), pHP = R.psat(55);
  if (S.comp && pe < pLPo) { S.comp = false; S.off = 0; S.lp = true; }
  if (!S.comp && !S.alarm && S.off >= 180 && pe > pLPi && S.def !== 2 && S.def !== 3) { S.comp = true; S.run = 0; S.starts.push(S.t); S.lp = false; }
  if (S.comp && R.psat(S.Tc) > pHP) { S.comp = false; S.alarm = "HP"; S.off = 0; }
  S.dpo = S.comp ? lerp(S.dpo, f === "oil" ? 0.4 : 2.4, Math.min(1, dt / 4)) : lerp(S.dpo, 0, Math.min(1, dt / 3));
  if (S.comp && S.run > 5 && S.dpo < 0.7) { S.oilT += dt; if (S.oilT > 90) { S.comp = false; S.alarm = "OIL"; S.off = 0; } } else S.oilT = 0;
  if (S.comp) S.run += dt; else S.off += dt;
  // гэсгээлт
  const defDue = P.dfr === "timer" ? S.t - S.lastDef > 6 * 3600 : P.dfr === "dem" ? S.frost > 1.6 : false;
  if (S.def === 0 && (defDue || S.manDef)) { S.def = 1; S.dT = 0; S.manDef = false; }
  if (S.def === 1) { S.dT += dt; if (!S.comp || S.dT > 300) { S.def = 2; S.dT = 0; } }
  else if (S.def === 2) { S.dT += dt; if (S.Tcoil >= 10 || S.dT > 1800) { S.def = 3; S.dT = 0; S.lastDef = S.t; } }
  else if (S.def === 3) { S.dT += dt; if (S.dT > 180) { S.def = 4; S.dT = 0; S.call = true; } }
  else if (S.def === 4) { S.dT += dt; if (S.Tcoil < -5 || S.dT > 120) { S.def = 0; } }
  // EEV — PID хэт халалтын
  const eFan = f !== "efan" && (S.def === 0 || S.def === 1), UAe = (eFan ? 1.0 : 0.2) / (1 + 0.45 * S.frost);
  if (S.comp && S.sol) { const e = S.SH - P.shset, P0 = P.kp * e, uu = P0 + S.I; if (!((uu >= 100 && e > 0) || (uu <= 0 && e < 0))) S.I += P.kp * e * dt / Math.max(5, P.ti); S.I = clamp(S.I, 0, 100); S.u = clamp(P0 + S.I, 0, 100); }
  else { S.u = 0; S.I = 30; }
  if (f === "eevs") { if (!Number.isFinite(S.stuck)) S.stuck = 15; S.u = S.sol ? S.stuck : 0; } else S.stuck = NaN;
  if (f === "leak") S.chg = Math.max(0.35, S.chg - dt / 3600 * 0.3); else S.chg = Math.min(1, S.chg + dt / 600);
  // хөргөгчийн тал
  const pc = R.psat(S.Tc), hl = R.hf(S.Tc - 3), L = Math.max(20, R.hg(S.Te) - hl), flash = S.chg < 0.8 ? (0.8 - S.chg) * 2 : 0;
  const mv = (S.u / 100 * (S.sol ? 1 : 0) + (S.comp ? 0 : 0)) * 0.0021 * Math.sqrt(Math.max(1, pc - pe)) * (1 - Math.min(0.9, flash)) + solFlow * (S.sol ? 0 : 0.0009 * Math.sqrt(Math.max(1, pc - pe)));
  const v1 = R.supF(S.Te, Math.max(0, S.SH)).v, PR = pc / pe, mc = S.comp ? clamp(0.95 - 0.012 * PR, 0.3, 0.95) * 24 / 3600 / v1 : 0;
  const Qcap = UAe * Math.max(0, S.Tr - S.Te), fr = Qcap > 1e-3 ? mv * L / Qcap : 2, Qe = Math.min(Qcap, mv * L);
  S.Te += (Qe / L - mc) / 0.004 * dt * 0.02 + (S.comp ? 0 : (S.Tr - S.Te) * dt / (S.sol || f === "sol" ? 40 : 400));
  S.Te = clamp(S.Te, -50, Math.max(S.Tr, S.Tc - 1));
  const SHt = fr >= 1 ? 0 : Math.max(0, S.Tr - S.Te) * (1 - Math.exp(-2.5 * (1 - fr)));
  S.shBuf[S.bi] = SHt; S.bi = (S.bi + 1) % S.shBuf.length; const SHd = S.shBuf[S.bi];
  const mss = 3.2, nzA = S.comp ? 0.12 + 1.8 * Math.max(0, mss - S.SH) : 0;
  S.SH += ((S.comp ? SHd : 0) - S.SH) * Math.min(1, dt / 20) + gss(S.nz) * nzA * Math.sqrt(dt) * 0.35; S.SH = Math.max(0, S.SH);
  // конденсатор: сэнсний шатлал (T_к тохируулга 35 °C)
  const W = S.comp ? Math.max(0.2, Qe) / Math.max(1.2, 0.5 * (S.Te + K0) / Math.max(8, S.Tc - S.Te)) : 0, Qc = Qe + 0.9 * W, nMax = f === "cfan" ? 1 : 3;
  S.fst += dt; if (S.fst > 20) { if (S.Tc > 36 && S.fans < nMax) { S.fans++; S.fst = 0; } else if (S.Tc < 32 && S.fans > (S.comp ? 0 : -1) && S.fans > 0) { S.fans--; S.fst = 0; } }
  if (S.fans > nMax) S.fans = nMax; if (!S.comp && S.off > 60) S.fans = 0;
  const TcT = P.tamb + Qc / (0.35 * S.fans + 0.07) * (S.comp ? 1 : 0.15); S.Tc += (Math.max(TcT, P.tamb) - S.Tc) * Math.min(1, dt / 35);
  // өрөө ба бүтээгдэхүүн
  const door = S.door ? 1 : 0, Qload = 0.08 * (P.tamb - S.Tr) + door * 2.8 * Math.max(0, P.tamb - S.Tr) / 40 + (eFan ? 0.25 : 0) + (S.def === 2 ? 0.6 : 0);
  S.Tr += (Qload - Qe + 0.25 * (S.Tp - S.Tr)) / 380 * dt; S.Tp += 0.25 * (S.Tr - S.Tp) / 3200 * dt;
  // ороомгийн T ба цан
  if (S.def === 2) { const q = 2.0 - (S.Tcoil >= 0 && S.frost > 0 ? 1.6 : 0) - 0.05 * (S.Tcoil - S.Tr); S.Tcoil += q / 6 * dt; if (S.Tcoil >= 0) S.frost = Math.max(0, S.frost - dt / 3600 * 5); }
  else S.Tcoil += ((S.comp && S.sol ? S.Te + 1.5 : S.Tr) - S.Tcoil) * Math.min(1, dt / 30);
  if (S.comp && S.Tcoil < 0) { const Wa = Wtr(S.Tr, 0.85 + 0.1 * door), Ws = Wpv(pws(S.Tcoil), PUB); S.frost = Math.min(4, S.frost + Math.max(0, Wa - Ws) * 1000 * (0.35 + 3 * door) * (eFan ? 1 : 1.8) * dt / 3600); }
  // энерги ба KPI
  S.E += (W + (eFan ? 0.15 : 0) + 0.25 * S.fans + (S.def === 2 ? 2.0 : 0)) * dt / 3600; if (S.comp) S.rt += dt; S.tt += dt;
  if (S.comp && S.sol && S.run > 120) { S.shS += S.SH * dt; S.shS2 += S.SH * S.SH * dt; S.shN += dt; }
  S.Qe = Qe; S.W = W; S.mv = mv; S.mc = mc; S.t += dt; S.starts = S.starts.filter((q) => S.t - q < 3600);
}
function CTRLM(X) {
  const p = X.p, bag = [];
  const panel = X.mat("#f1f5f9", { r: 0.5 }), cuM = X.mat("#c2773a", { m: 0.75, r: 0.32 }), insM = X.mat("#111827", { r: 0.85 }), brass = X.mat("#b8862b", { m: 0.7, r: 0.35 });
  /* ---------- хүйтэн агуулах ---------- */
  X.add(X.box(5.6, 0.25, 4.2, panel), -5.0, 0, -1.2); X.add(X.box(5.6, 0.2, 4.2, panel), -5.0, 4.0, -1.2); X.add(X.box(5.6, 4.0, 0.2, panel), -5.0, 0.2, -3.2); X.add(X.box(0.2, 4.0, 4.2, panel), -7.7, 0.2, -1.2);
  X.add(X.box(0.2, 4.0, 4.2, panel), -2.3, 0.2, -1.2);
  X.tag(X.add(X.box(3.4, 3.9, 0.05, X.glass()), -6.0, 0.25, 0.88), "Хүйтэн агуулах 20 м³ (сургалтын тунгалаг хана)");
  const door = new T.Group(); X.add(door, -4.3, 0.25, 0.9); { const d0 = X.box(1.9, 3.6, 0.16, X.mat("#e2e8f0", { r: 0.5 })); d0.position.x = 0.95; door.add(d0); const hd = X.box(0.08, 0.6, 0.1, "#475569"); hd.position.set(1.7, 1.6, 0.12); door.add(hd); }
  X.tag(door.children[0], "Хаалга — «Хаалга нээх» товчийг дарж байх хооронд нээлттэй (нэвчих агаар, чийг)");
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) X.add(X.box(0.9, 0.6, 0.8, ["#0ea5e9", "#e11d48", "#f59e0b"][(i + j) % 3], { r: 0.8 }), -7.0 + i * 1.0, 0.25 + j * 0.62, -2.4);
  const UC = unitCooler(X, 2.8, 1.2, 1.0, 2, bag); X.add(UC.g, -4.8, 2.6, -2.55); X.tag(UC.coil, "Агаар хөргөгч ууршуулагч + цахилгаан гэсгээгч");
  const frostM = own(X, "#f8fafc", { op: 0, r: 0.9 }); bag.push(frostM); const frostL = X.add(X.box(2.6, 0.96, 0.32, frostM), -4.8, 2.72, -2.85);
  const heatM = own(X, "#7f1d1d", { e: "#ef4444", ei: 0 }); bag.push(heatM); for (const y of [2.85, 3.25]) X.add(X.box(2.6, 0.04, 0.04, heatM), -4.8, y, -3.0);
  const eev = new T.Group(); X.add(eev, -3.1, 3.0, -2.4); { const b = X.box(0.28, 0.26, 0.26, brass); b.position.y = -0.13; eev.add(b); const mt = X.cyl(0.12, 0.12, 0.42, "#111827"); mt.position.y = 0.13; eev.add(mt); } X.tag(eev.children[1], "EEV (алхамт мотор, 480 алхам) — PID хэт халалтын удирдлага");
  const shs = X.add(X.cyl(0.04, 0.04, 0.3, "#475569"), -3.3, 3.5, -2.3); shs.rotation.z = Math.PI / 2; X.tag(shs, "Сорох хоолойн Pt1000 мэдрэгч ба даралт хувиргагч (SH = T₁ − T₀(p))");
  const rScr = X.screen(0.9, 0.36, { px: 200, bg: "#020617", fg: "#7dd3fc" }); X.add(rScr.mesh, -2.8, 3.3, 0.95);
  /* ---------- конденсацын агрегат ---------- */
  const CU = new T.Group(); X.add(CU, 3.4, 0.25, -2.2); CU.add(X.box(4.2, 0.15, 1.8, "#334155"));
  const comp = semiHerm(X, "#1e40af", false); comp.g.position.set(-0.6, 0.15, 0); comp.g.scale.setScalar(0.8); CU.add(comp.g); X.tag(comp.g.children[0], "Хагас герметик компрессор (24 м³/ц, тосны насостой)");
  const rcv = barrel(X, 1.6, 0.22, X.mat("#5b7a99", { m: 0.4 }), CU); rcv.position.set(1.1, 0.45, 0.4);
  const cond = new T.Group(); cond.position.set(0, 1.6, -0.3); CU.add(cond); const ftx = finTex(X, bag); ftx.repeat.set(5, 2);
  { const cc = X.box(4.0, 0.5, 1.2, own(X, "#cbd5e1", { map: ftx, m: 0.3, r: 0.5 })); bag.push(cc.material); cond.add(cc); for (const x of [-1.6, 1.6]) { const l = X.box(0.1, 1.5, 0.1, "#64748b"); l.position.set(x, -1.45, 0); cond.add(l); } }
  const cfans = [-1.3, 0, 1.3].map((x, i) => { const ring = X.cyl(0.55, 0.55, 0.12, "#334155", { open: true, seg: 24 }); ring.position.set(x, 0.5, 0); cond.add(ring); const r0 = fanRotor(X, 0.52, 4, "#475569"); r0.rotation.x = -Math.PI / 2; r0.position.set(x, 0.58, 0); cond.add(r0); X.tag(ring, `Конденсаторын сэнс ${i + 1} (шатлалт: T_к > 36 °C → +1, < 32 °C → −1)`); return r0; });
  const sw = [["LP", "#1d4ed8"], ["HP", "#dc2626"], ["OIL", "#a16207"]].map(([n, c], i) => { const b = X.box(0.28, 0.36, 0.2, c); b.position.set(-1.9 + i * 0.36, 0.9, 0.85); CU.add(b); X.tag(b, n === "LP" ? "LP прессостат: pump-down, тасрах T₀ = T_тох − 18 °C" : n === "HP" ? "HP прессостат: p_к > p_sat(55 °C) — гараар сэргээнэ" : "Тосны даралтын дифференциал реле: Δp < 0.7 бар 90 с → зогсооно"); return b; });
  const solV = X.box(0.22, 0.3, 0.22, brass); solV.position.set(1.7, 0.75, 0.75); CU.add(solV); { const coil = X.box(0.26, 0.24, 0.26, "#111827"); coil.position.set(1.7, 1.05, 0.75); CU.add(coil); X.tag(coil, "Соленоид хавхлага (шингэний шугам) — термостатаар нээгдэж/хаагдана (pump-down)"); }
  pipe(X, [[5.1, 1.0, -1.45], [5.1, 3.4, -1.45], [-1.5, 3.4, -1.45], [-1.5, 3.4, -2.4], [-3.0, 3.4, -2.4]], 0.05, cuM);
  pipe(X, [[-3.3, 3.75, -2.35], [-1.2, 3.75, -2.35], [-1.2, 3.75, -1.8], [2.1, 3.75, -1.8], [2.1, 1.2, -2.2]], 0.1, insM);
  const FL = flow(X, [[[5.1, 1.0, -1.45], [5.1, 3.4, -1.45], [-1.5, 3.4, -1.45], [-1.5, 3.4, -2.4], [-3.0, 3.4, -2.4]], [[-3.3, 3.75, -2.35], [-1.2, 3.75, -2.35], [-1.2, 3.75, -1.8], [2.1, 3.75, -1.8], [2.1, 1.2, -2.2]]], bag, { dens: 2.5, r: 0.06 });
  /* ---------- удирдлагын самбар ---------- */
  const cab = new T.Group(); X.add(cab, 6.4, 0.25, 0.9); cab.rotation.y = -0.5; cab.add(X.box(2.2, 3.4, 0.5, "#e5e7eb"));
  const ctl = X.screen(1.5, 0.7, { px: 300, bg: "#020617", fg: "#f87171" }); ctl.mesh.position.set(0, 2.6, 0.26); cab.add(ctl.mesh); X.tag(ctl.mesh, "Хүйтэн агуулахын контроллер (термостат, гэсгээлт, сэнс, дохиолол)");
  const drv = X.screen(1.5, 0.6, { px: 300, bg: "#04130d", fg: "#7dffb2", align: "left" }); drv.mesh.position.set(0, 1.75, 0.26); cab.add(drv.mesh); X.tag(drv.mesh, "EEV драйвер: SH, нээлт, T₀");
  const LED = ["компр.", "сэнс", "гэсг.", "соленоид", "дохио"].map((n, i) => { const m = own(X, "#334155", { e: "#22c55e", ei: 0 }); bag.push(m); const s = X.sphere(0.08, m); s.position.set(-0.8 + i * 0.4, 1.15, 0.27); cab.add(s); const t = X.text(n, { w: 0.38, size: 40, color: "#334155" }); t.position.set(-0.8 + i * 0.4, 0.98, 0.26); cab.add(t); return m; });
  const G = [0, 1].map((i) => { const g0 = gauge(X, 0.3, bag, { needle: i ? "#dc2626" : "#1d4ed8", ring: i ? "#b91c1c" : "#1d4ed8" }); g0.g.position.set(-0.5 + i * 1.0, 0.5, 0.3); cab.add(g0.g); g0.draw(-1, i ? 30 : 10, "бар", i ? "p_к" : "p₀"); return g0; });
  const mon = X.monitor({ w: 4.2, h: 2.4 }); X.add(mon.g, 0.6, 0.1, 2.7); X.tag(mon.mesh, "Трендийн дэлгэц: T_өрөө, T₀, SH, EEV нээлт, T_к, компрессор");
  const lbW = X.label("", [-4.8, 4.7, -1.2], { cls: "hot" }); lbW.show(false);
  /* ---------- төлөв ---------- */
  const st = { S: null, on: false, fast: false, plotT: 0, scrT: 0, hT: 0, key: "", rec: 0 };
  const Pm = () => ({ tset: +p.tset, diff: +p.diff, shset: +p.shset, kp: +p.kp, ti: +p.ti, dfr: p.dfr, tamb: +p.tamb, fault: p.fault });
  const DEFN = ["", "pump-down", "халаалт", "ус зайлуулах", "сэнсний саатал"];
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, S = st.S, hs = S.hist; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `Тренд · сүүлийн ${nf(Math.min(180, (hs.length ? (S.t - hs[0][0]) / 60 : 0)), 0)} мин`, 16, 22, { f: F(22, 800), c: "#e2e8f0" });
    const t0 = hs.length ? hs[0][0] / 60 : 0, t1 = Math.max(t0 + 10, S.t / 60);
    const ser = [1, 2, 3, 5].map((k, i) => ({ pts: hs.map((q) => [q[0] / 60, q[k]]), c: ["#38bdf8", "#60a5fa", "#a3e635", "#f87171"][i], w: 2.6 }));
    gplot(c, 8, 34, W - 16, H * 0.62, ser, { xr: [t0, t1], yr: [-45, 50], fs: 15, bg: "#0f172a", xl: "", yl: "°C / K", lines: [{ y: +p.tset, c: "#38bdf8", n: "T_тох" }, { y: +p.tset + +p.diff, c: "#0ea5e9" }],
      over: (sx, sy, X0, Y0) => [["T өрөө", "#38bdf8"], ["T₀", "#60a5fa"], ["SH", "#a3e635"], ["T_к", "#f87171"]].forEach(([n, cc], i) => txt(c, n, X0 + 8 + i * 90, Y0 + 14, { f: F(14, 800), c: cc })) });
    gplot(c, 8, 34 + H * 0.62, W - 16, H * 0.38 - 36, [{ pts: hs.map((q) => [q[0] / 60, q[4]]), c: "#fde047", w: 2.2 }, { pts: hs.map((q) => [q[0] / 60, q[6] ? 100 : 0]), c: "rgba(34,197,94,.7)", w: 1.6 }],
      { xr: [t0, t1], yr: [0, 105], fs: 14, bg: "#0f172a", xl: "мин", yl: "%", over: (sx, sy, X0, Y0) => txt(c, "EEV нээлт (шар) · компрессор (ногоон)", X0 + 8, Y0 + 12, { f: F(13, 800), c: "#fde047" }) });
    mon.refresh();
  }
  function drawCtl() {
    const S = st.S, alarm = S.alarm || (S.comp && S.SH < 1 ? "LIQ" : "");
    ctl.set([`${nfs(S.Tr, 1)}°C`, S.def ? `DEF ${DEFN[S.def]}` : alarm ? `ALARM ${alarm}` : st.on ? (S.call ? "хөргөж байна" : "тохирсон") : "OFF"]);
    drv.set([`SH ${nf(S.SH, 1)} K  SP ${nf(+p.shset, 1)}`, `EEV ${nf(S.u, 0)} %  T0 ${nfs(S.Te, 1)}`]);
    rScr.set(`${nfs(S.Tr, 1)}°C`);
  }
  function kpis() { const S = st.S, m = S.shN ? S.shS / S.shN : NaN, sd = S.shN ? Math.sqrt(Math.max(0, S.shS2 / S.shN - m * m)) : NaN; return { duty: S.tt ? S.rt / S.tt * 100 : 0, m, sd, st: S.starts.length }; }
  function record() {
    const S = st.S, K = kpis();
    X.row([nf(S.t / 3600, 2), CF[p.fault].split(" ")[0], `${p.tset}/${p.diff}`, `${p.kp}/${p.ti}`, nf(S.Tr, 1), nf(S.Te, 1), Number.isFinite(K.m) ? `${nf(K.m, 1)} ± ${nf(K.sd, 2)}` : "—", nf(K.duty, 0), String(K.st), nf(S.E, 2), nf(S.frost, 2), S.alarm || "—"]);
    st.rec++; X.step(5);
  }
  function onParam(k) { if (k === "fault") { X.step(5); if (p.fault === "none" && st.S) st.S.chg = Math.max(st.S.chg, 0.6); } if (k === "kp" || k === "ti" || k === "shset") X.step(2); if (k === "dfr") X.step(3); }
  const I = {
    title: "Хүйтэн агуулахын хөргөлтийн удирдлага: термостат, EEV-ийн PID (MSS), сэнсний шатлал, гэсгээлт, хамгаалалт",
    goal: "Хүйтэн агуулахын хөргөлтийн системийн <b>термостат (дифференциал) + pump-down</b>, <b>EEV-ээр хэт халалтын PID</b> (тогтворжих хамгийн бага хэт халалт — MSS), <b>конденсаторын даралтын сэнсний шатлал</b>, <b>цагаар/хэрэгцээгээр гэсгээлт</b>, <b>LP/HP/тосны даралтын реле</b>-ийн ажиллагааг динамик симуляцаар судалж, тохиргоог оновчилж, гэмтлийн үеийн хамгаалалтыг шалгана.",
    kit: ["Хүйтэн агуулах 20 м³, бүтээгдэхүүн 1 т", "Агаар хөргөгч ууршуулагч (2 сэнс, 2 кВт цахилгаан гэсгээгч)", "EEV + драйвер (PID, сорох хоолойн Pt1000 ба даралт хувиргагч)", "Хагас герметик компрессор, 3 сэнстэй конденсатор, ресивер, соленоид хавхлага", "LP, HP прессостат, тосны дифференциал реле", "Контроллер (термостат, гэсгээлт, дохиолол), трендийн дэлгэц"],
    theory: `<p><b>Термостат ба pump-down:</b> T ≥ T<sub>тох</sub> + Δ үед соленоид нээгдэнэ, T ≤ T<sub>тох</sub> үед хаагдана; компрессор ууршуулагчийг шавхаж p₀ &lt; LP<sub>cut-out</sub> үед зогсоно, p₀ &gt; LP<sub>cut-in</sub> үед асна (богино циклийн хамгаалалт ≥ 3 мин). Соленоид нэвчвэл зогсолтын үед p₀ өсч компрессор байн байн асна.</p>
<p><b>EEV-ийн PID:</b> u = K<sub>p</sub>·e + (K<sub>p</sub>/T<sub>i</sub>)∫e dt, e = SH − SH<sub>SP</sub>. Ууршуулагч нь цэвэр саатал (≈ 20 с) + инерцтэй объект — K<sub>p</sub> их, T<sub>i</sub> бага бол хэлбэлзэнэ. SH-ийг MSS (≈ 3 K) -аас доош буулгавал ууршилт тогтворгүй болж шингэн компрессор руу буцна; SH их бол ууршуулагчийн талбай дутуу ашиглагдаж T₀ буурна (COP ↓).</p>
<p><b>Конденсатор:</b> T<sub>к</sub> &gt; 36 °C → сэнс +1, &lt; 32 °C → −1 (20 с саатал) — өвөл даралтыг хэт бууруулахгүй (EEV-ийн Δp хадгална). <b>Гэсгээлт:</b> pump-down → халаагч (T<sub>ороомог</sub> ≥ 10 °C эсвэл 30 мин) → ус зайлуулах (3 мин) → сэнсний саатал (T<sub>ороомог</sub> &lt; −5 °C). Хэрэгцээгээр (цангийн зузаан) гэсгээх нь цагаар гэсгээхээс эрчим хэмнэнэ.</p>`,
    safety: "Удирдлагын самбарыг тасалж түгжсэний дараа нээнэ (230/400 В). HP ба тосны релег гүүрдэж (bypass) болохгүй — компрессор эвдэрнэ. Гэсгээгч халаагч ажиллаж байхад ууршуулагчид хүрэхгүй. Хүйтэн агуулахад орохдоо хаалганы аюулгүйн бариулыг шалгана.",
    steps: ["Тохируулах T, дифференциал, SH-ийн SP-г оруулж «Асаах» — термостат ба pump-down-ийн мөчлөгийг трендээс ажиглана.",
      "Өрөөний T тогтворжсоны дараа ажлын мөчлөг (duty), цагт асах тоог «Бүртгэх».",
      "K_p, T_i, SH SP-г өөрчилж SH-ийн хэлбэлзэл, MSS-ээс доош буулгахад шингэн буцах дохиог ажиглана.",
      "Гэсгээлтийн горимыг (цагаар/хэрэгцээгээр) сонгож, «Хаалга нээх»-ээр цан хуримтлуулж гэсгээлтийн дарааллыг шалгана.",
      "Гаднах T-г өөрчилж конденсаторын сэнсний шатлалын ажиллагааг ажиглана.",
      "Гэмтэл оруулж (конд. сэнс, тос, алдагдал, соленоид…) хамгаалалтын реле, шинж тэмдгийг бүртгэж «Реле сэргээх»."],
    params: [
      { k: "tset", n: "Агуулахын тохируулах T (cut-out)", u: "°C", min: -25, max: 5, step: 1, v: -18 },
      { k: "diff", n: "Термостатын дифференциал Δ", u: "K", min: 1, max: 6, step: 0.5, v: 2 },
      { k: "shset", n: "EEV: SH-ийн тохируулга (SP)", u: "K", min: 1, max: 12, step: 0.5, v: 6 },
      { k: "kp", n: "PID: K_p", u: "%/K", min: 0.5, max: 15, step: 0.5, v: 3 },
      { k: "ti", n: "PID: T_i", u: "с", min: 10, max: 300, step: 5, v: 90 },
      { k: "dfr", n: "Гэсгээлт", opts: [["timer", "Цагаар (6 ц тутам)"], ["dem", "Хэрэгцээгээр (цан > 1.6 мм)"], ["off", "Унтраалттай"]], v: "timer" },
      { k: "tamb", n: "Гаднах агаарын T (конденсатор)", u: "°C", min: -20, max: 40, step: 1, v: 25 },
      { k: "fault", n: "Гэмтэл оруулах", opts: Object.entries(CF), v: "none" },
    ],
    actions: [{ k: "run", n: "Асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "def", n: "Гараар гэсгээх", icon: "play" }, { k: "door", n: "Хаалга нээх (дарж байх)", icon: "play", hold: true }, { k: "rst", n: "Реле сэргээх", icon: "play" }, { k: "fast", n: "×10 хурдасгах", icon: "play" }],
    chart: { x: "Хугацаа, мин", y: "°C / K", type: "line", series: [{ n: "T өрөө", c: "#2563eb" }, { n: "T₀", c: "#0ea5e9" }, { n: "SH", c: "#16a34a" }, { n: "T_к", c: "#e11d48" }] },
    cols: ["t, ц", "Гэмтэл", "T_тох/Δ", "Kp/Ti", "T_өрөө", "T₀", "SH дундаж ± σ", "Duty, %", "Асалт/ц", "кВт·ц", "Цан, мм", "Реле"],
    view: { pos: [0.2, 9.6, 16.0], target: [0, 1.9, -0.8] },
    reset() { st.S = ctrlNew(Pm()); st.on = false; st.fast = false; st.plotT = 0; st.rec = 0; X.plotClear(); X.result(null); X.act("run", { n: "Асаах", icon: "play", on: false }); X.act("fast", { n: "×10 хурдасгах", on: false }); drawCtl(); drawMon(); X.step(0); },
    onParam,
    onAction(k, down) {
      const S = st.S;
      if (k === "run") { st.on = !st.on; if (!st.on) { S.comp = false; S.call = false; } else { S.off = 999; S.call = true; } X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); if (st.on) X.step(0); }
      if (k === "rec") record();
      if (k === "def") { if (!st.on) { X.note("Эхлээд асаана уу", true); return; } S.manDef = true; X.step(3); }
      if (k === "door") { S.door = !!down; if (down) X.step(3); }
      if (k === "rst") { if (S.alarm) { X.note(`${S.alarm} реле сэргээгдлээ`); S.alarm = ""; S.off = 180; X.step(5); } else X.note("Идэвхтэй дохиолол алга"); }
      if (k === "fast") { st.fast = !st.fast; X.act("fast", { n: st.fast ? "Хэвийн хурд (×60)" : "×10 хурдасгах", on: st.fast }); }
    },
    tick(dt) {
      const S = st.S, P = Pm(), sim = dt * (st.fast ? 600 : 60), n = Math.max(1, Math.ceil(sim / 1.0)), h = sim / n;
      if (st.on) { const wasAl = S.alarm; for (let i = 0; i < n; i++) ctrlStep(S, P, h); if (S.alarm && !wasAl) X.note(`Хамгаалалт: ${S.alarm === "HP" ? "өндөр даралтын реле (HP)" : "тосны даралтын реле"} компрессорыг зогсоолоо — шалтгааныг арилгаад «Реле сэргээх»`, true);
        if (Math.abs(S.Tr - P.tset - P.diff / 2) < P.diff) X.step(1); if (S.def) X.step(4);
        st.hT += sim; if (st.hT >= 20) { st.hT = 0; S.hist.push([S.t, S.Tr, S.Te, S.SH, S.u, S.Tc, S.comp ? 1 : 0]); while (S.hist.length && S.t - S.hist[0][0] > 3 * 3600) S.hist.shift(); }
        st.plotT += sim; if (st.plotT >= 30) { st.plotT = 0; const tm = +(S.t / 60).toFixed(2); X.plot(0, tm, +S.Tr.toFixed(2)); X.plot(1, tm, +S.Te.toFixed(2)); X.plot(2, tm, +S.SH.toFixed(2)); X.plot(3, tm, +S.Tc.toFixed(2)); } }
      // харагдац
      const run = st.on && S.comp, eF = p.fault !== "efan" && (S.def === 0 || S.def === 1) && st.on;
      UC.fans.forEach((f) => (f.rotation.z += dt * 18 * (eF ? 1 : 0))); cfans.forEach((f, i) => (f.rotation.z += dt * 16 * (i < S.fans ? 1 : 0)));
      FL.set(0, run && S.sol ? 1.0 : 0, "#f59e0b"); FL.set(1, run ? 1.6 : 0, "#60a5fa"); FL.tick(dt);
      door.rotation.y = lerp(door.rotation.y, S.door ? -1.3 : 0, 1 - Math.exp(-dt / 0.3));
      frostM.opacity = clamp(S.frost / 3, 0, 0.92); frostL.visible = S.frost > 0.03; setEm(X, heatM, "#ef4444", S.def === 2 ? 1.6 : 0);
      [run, S.fans > 0, S.def > 0, S.sol && st.on, !!S.alarm].forEach((on, i) => setEm(X, LED[i], i === 4 ? "#ef4444" : i === 2 ? "#f59e0b" : "#22c55e", on ? 1.4 : 0));
      G[0].set((S.R.psat(S.Te) - PUB) / 100); G[1].set((S.R.psat(S.Tc) - PUB) / 100);
      comp.g.position.y = 0.15 + (run ? Math.sin(S.t * 50) * 0.004 : 0);
      const w = S.alarm ? `ДОХИОЛОЛ: ${S.alarm}` : run && S.SH < 1 ? "SH ≈ 0 — шингэн буцаж байна (MSS-ээс доош)" : S.starts.length > 10 ? `Богино цикл: ${S.starts.length} асалт/ц` : S.frost > 2.5 ? "Цан их!" : p.fault === "leak" && S.chg < 0.7 ? "Хөргөгч дутуу — SH их, T₀ бага" : "";
      setL(lbW, w); lbW.show(!!w);
      st.scrT += dt; if (st.scrT > 0.35) { st.scrT = 0; drawCtl(); const key = [S.hist.length, st.on].join("|"); if (key !== st.key) { st.key = key; drawMon(); } }
    },
    read() {
      const S = st.S, K = kpis();
      return [["Хугацаа (симуляци)", `${nf(S.t / 3600, 2)} ц`], ["T өрөө / бүтээгдэхүүн", `${nfs(S.Tr, 1)} / ${nfs(S.Tp, 1)}`, "°C"], ["Термостат (cut-in / cut-out)", `${nfs(+p.tset + +p.diff, 1)} / ${nfs(+p.tset, 1)} °C · ${S.call ? "хэрэгцээтэй" : "хангагдсан"}`],
        ["Компрессор / соленоид", `${S.comp ? "АЖИЛЛАЖ" : "зогссон"} / ${S.sol ? "нээлттэй" : "хаалттай"}`], ["T₀ / p₀ (ман)", `${nfs(S.Te, 1)} °C / ${nf((S.R.psat(S.Te) - PUB) / 100, 2)} бар`],
        ["SH / SP / EEV нээлт", `${nf(S.SH, 1)} / ${nf(+p.shset, 1)} K / ${nf(S.u, 0)} %`], ["T_к / сэнс", `${nf(S.Tc, 1)} °C / ${S.fans} ш`], ["Q₀ / N", `${nf(S.Qe || 0, 2)} / ${nf(S.W || 0, 2)} кВт`],
        ["Тосны Δp", nf(S.dpo, 2), "бар"], ["Цан / гэсгээлт", `${nf(S.frost, 2)} мм · ${S.def ? DEFN[S.def] : "—"}`], ["Duty / асалт цагт", `${nf(K.duty, 0)} % / ${K.st}`],
        ["SH дундаж ± σ", Number.isFinite(K.m) ? `${nf(K.m, 2)} ± ${nf(K.sd, 2)}` : "—", "K"], ["Эрчим хүч", nf(S.E, 2), "кВт·ц"], ["Дохиолол", S.alarm || (S.lp ? "LP (pump-down)" : "—")]];
    },
    busy: () => st.on,
    snap: () => ({ on: st.on, t: Math.round(st.S.t), Tr: +st.S.Tr.toFixed(2), Tp: +st.S.Tp.toFixed(2), frost: +st.S.frost.toFixed(3), alarm: st.S.alarm }),
    load(s) { if (!s) return; st.S = ctrlNew(Pm()); Object.assign(st.S, { t: fin(+s.t), Tr: fin(+s.Tr, +p.tset), Tp: fin(+s.Tp, +p.tset), frost: fin(+s.frost), alarm: s.alarm || "" }); st.on = !!s.on; X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); },
    dispose() { bag.forEach((m) => m.dispose && m.dispose()); bag.length = 0; },
  };
  shadow(X.g); return I;
}

/* ======================= eff — хөргөлтийн системийн эрчим хүчний үр ашиг ======================= */
const CHT = {
  scw: { n: "Винт, тогтмол хурд (слайд хавхлага)", eta: 0.56, a: 0.45, pmin: 0.15 },
  cen: { n: "Төвөөс зугтах, IGV", eta: 0.64, a: 0.45, pmin: 0.3 },
  cvsd: { n: "Төвөөс зугтах, VSD", eta: 0.61, a: 0.1, pmin: 0.15, vsd: true },
  svsd: { n: "Винт, VSD", eta: 0.53, a: 0.12, pmin: 0.12, vsd: true },
};
const APPS = { off: { n: "Оффис (зуны хөргөлт)", base: 0, sch: true }, dc: { n: "Дата төв (жилийн турш, 60 % суурь)", base: 0.6, sch: false }, ind: { n: "Үйлдвэрийн процесс (35 % суурь)", base: 0.35, sch: false } };
// Чиллерийн COP: Карно × η(PLR, өргөлт), ууршуулагч/конденсаторын approach нь ачааллаар өөрчлөгдөнө
function chCOP(type, plr, tcw, chws) {
  const C = CHT[type], L = clamp(plr, 0.02, 1.05), Lp = Math.max(L, C.pmin);
  const f = (q) => { const Te = chws - 1.5 - 1.0 * q, Tco = tcw + 6 * q, Tc = Tco + 1 + q, lift = Tc - Te, cc = (Te + K0) / Math.max(4, lift);
    let eta = C.eta * (1 - C.a * (1 - q) ** 2); if (type === "cvsd") eta *= 1 - 0.006 * Math.max(0, lift - 22) * (1 - q); if (C.vsd) eta *= 1 + (type === "cvsd" ? 0.3 : 0.18) * (1 - q) * clamp((30 - lift) / 15, 0, 1); if (type === "cen") eta -= 0.5 * Math.max(0, 0.35 - q);
    return { cop: Math.max(0.5, eta * cc), Te, Tc, lift, Tco }; };
  const r = f(Lp); if (L >= C.pmin) return r;
  if (type === "cen") return Object.assign({}, r, { cop: r.cop * L / Lp, hgbp: true }); // халуун хийн bypass: чадал PLR_min-ийн түвшинд
  return Object.assign({}, r, { cop: r.cop * (1 - 0.25 * (1 - L / C.pmin)), cyc: true });
}
const AHRI = [[1, 29.4, 0.01], [0.75, 23.9, 0.42], [0.5, 18.3, 0.45], [0.25, 18.3, 0.12]], EURO = [[1, 30, 0.03], [0.75, 26, 0.33], [0.5, 22, 0.41], [0.25, 18, 0.23]];
function plv(type, chws, tcwDes) {
  const iplv = AHRI.reduce((a, [l, t, w]) => a + w * chCOP(type, l, t, 6.7).cop, 0), eseer = EURO.reduce((a, [l, t, w]) => a + w * chCOP(type, l, t, 7).cop, 0);
  const nplv = AHRI.reduce((a, [l, , w]) => a + w * chCOP(type, l, l >= 0.5 ? 18.3 + (tcwDes - 18.3) * (l - 0.5) / 0.5 : 18.3, chws).cop, 0);
  return { iplv, nplv, eseer, full: chCOP(type, 1, 29.4, 6.7).cop };
}
// Жилийн тооцоо (Улаанбаатар, 8760 ц)
function annual(P, type = P.ctype) {
  const Y = ubYear(), A = APPS[P.app], Qd = P.qdes, chwr = P.chws + 5, bins = new Map(); let Eq = 0, Ech = 0, Eaux = 0, hFull = 0, hPart = 0, hMech = 0, hOn = 0;
  for (let i = 0; i < Y.length; i++) {
    const y = Y[i], hr = i % 24, wd = Math.floor(i / 24) % 7 < 5; let fr = A.base + (1 - A.base) * clamp((y.t - 12) / 20, 0, 1);
    if (A.sch && (!wd || hr < 8 || hr >= 19)) fr = 0; if (A.sch && y.t < 14) fr = 0;
    const b = Math.floor(y.t / 2) * 2; if (!bins.has(b)) bins.set(b, [0, 0, 0, 0]); const B = bins.get(b);
    if (fr < 0.03) { B[3]++; continue; } hOn++;
    const Q = fr * Qd; Eq += Q; let Qm = Q, aux = 0.03 * Qd;
    if (P.fc !== "none") { const Tf = P.fc === "dry" ? y.t + 4 : (y.t > -15 ? y.wb + 5.5 : 99); const ff = clamp((chwr - Tf) / 5, 0, 1); Qm = Q * (1 - ff); aux += ff > 0 ? 0.015 * Q * ff : 0; if (ff >= 1) { hFull++; B[0]++; } else if (ff > 0) { hPart++; B[1]++; } else { hMech++; B[2]++; } }
    else { hMech++; B[2]++; }
    if (Qm > 0.5) { const tcw = P.reset ? Math.max(15, y.wb + 4) : Math.max(P.tcw, y.wb + 4), c = chCOP(type, Qm / Qd, tcw, P.chws); const W = Qm / c.cop; Ech += W; aux += 0.012 * (Qm + W); }
    Eaux += aux;
  }
  const E = Ech + Eaux, charge = 0.25 * Qd, gwp = 1300, tewi = gwp * charge * 0.03 * 15 + gwp * charge * 0.2 + 15 * E * 1.05;
  return { Eq, Ech, Eaux, E, seer: Eq / Math.max(1, Ech), sseer: Eq / Math.max(1, E), hFull, hPart, hMech, hOn, bins, cost: E * 230, co2: E * 1.05 / 1000, tewi: tewi / 1000, charge };
}
function EFF(X) {
  const p = X.p, bag = [];
  const blue = X.mat("#2563eb", { m: 0.4, r: 0.4 }), green = X.mat("#16a34a", { m: 0.4, r: 0.4 }), purple = X.mat("#7c3aed", { m: 0.4, r: 0.4 }), steel = X.mat("#94a3b8", { m: 0.6, r: 0.35 });
  X.add(X.box(14.6, 0.25, 6.0, "#64748b", { m: 0.2 }), 0.3, 0, -0.5);
  /* ---------- чиллер ---------- */
  const CH = new T.Group(); X.add(CH, 0.6, 0.25, -1.6);
  const ev = barrel(X, 4.4, 0.5, X.mat("#1e40af", { m: 0.4, r: 0.4 }), CH); ev.position.set(0, 0.75, 0.0); X.tag(ev.children[0], "Ууршуулагч (кожух-хоолойт, CHW 12 → 7 °C)");
  const cd = barrel(X, 4.4, 0.45, X.mat("#15803d", { m: 0.4, r: 0.4 }), CH); cd.position.set(0, 1.85, -0.2); X.tag(cd.children[0], "Конденсатор (CW 29.4 → 35 °C)");
  for (const x of [-1.8, 1.8]) { const l = X.box(0.2, 0.75, 1.2, "#334155"); l.position.set(x, 0, 0); CH.add(l); }
  const cen = new T.Group(); cen.position.set(0.4, 2.35, 0); CH.add(cen); { const vol = new T.Mesh(new T.TorusGeometry(0.45, 0.18, 12, 30), X.mat("#cbd5e1", { m: 0.7, r: 0.3 })); vol.rotation.y = Math.PI / 2; vol.position.y = 0.5; cen.add(vol); const mt = X.cyl(0.38, 0.38, 1.6, "#1e3a8a", { m: 0.4 }); mt.rotation.z = Math.PI / 2; mt.position.set(-1.0, 0.5, 0); cen.add(mt); }
  const scw = new T.Group(); scw.position.set(0.4, 2.35, 0); CH.add(scw); { const hs = X.box(1.8, 0.7, 0.8, "#cbd5e1", { m: 0.6 }); hs.position.y = 0.05; scw.add(hs); const mt = X.cyl(0.36, 0.36, 1.2, "#7c2d12", { m: 0.4 }); mt.rotation.z = Math.PI / 2; mt.position.set(-1.4, 0.4, 0); scw.add(mt); }
  X.tag(cen.children[0], "Төвөөс зугтах компрессор (volute + IGV / VSD)"); X.tag(scw.children[0], "Винт компрессор (слайд хавхлага / VSD)");
  const vsd = X.add(X.box(0.9, 2.2, 0.7, "#1f2937"), 3.6, 0.25, -1.3); X.tag(vsd, "Давтамж хувиргагч (VSD) — хэсэгчилсэн ачаалалд эргэлтийг бууруулна");
  const hmi = X.screen(1.6, 0.8, { px: 320, bg: "#04130d", fg: "#7dffb2", align: "left" }); X.add(hmi.mesh, -1.9, 2.3, -0.9); X.add(X.box(1.8, 1.0, 0.1, "#111827"), -1.9, 1.8, -0.97); X.add(X.box(0.1, 1.8, 0.1, "#334155"), -1.9, 0.25, -0.97);
  X.tag(hmi.mesh, "Чиллерийн HMI: PLR, COP, ECWT, LCHWT");
  /* ---------- хөргөх цамхаг, хуурай хөргөгч, ДС ---------- */
  const tw = new T.Group(); X.add(tw, 6.3, 0.25, -1.6); tw.add(X.box(1.8, 2.4, 1.8, "#e2e8f0", { m: 0.2 })); { const st0 = X.cyl(0.75, 0.85, 0.6, "#94a3b8", { open: true }); st0.position.y = 2.4; tw.add(st0); }
  const twf = fanRotor(X, 0.7, 5, "#475569"); twf.rotation.x = -Math.PI / 2; twf.position.y = 2.8; tw.add(twf); X.tag(tw.children[0], "Хөргөх цамхаг: T_CW ≥ t_нойтон + approach");
  const rain = X.bubbles({ parent: tw, r: 0.6, y0: 0.4, y1: 2.2, size: 0.03, n: 40, speed: -1.2, color: "#7dd3fc" });
  const dry = new T.Group(); X.add(dry, -5.4, 0.25, -2.4); { const ftx = finTex(X, bag); ftx.repeat.set(4, 1); const m = own(X, "#cbd5e1", { map: ftx, m: 0.3, r: 0.5 }); bag.push(m);
    for (const s of [-1, 1]) { const c0 = X.box(3.0, 1.6, 0.12, m); c0.position.set(0, 0.2, s * 0.45); c0.rotation.x = s * 0.35; dry.add(c0); } const tp = X.box(3.0, 0.1, 1.4, "#94a3b8"); tp.position.y = 1.75; dry.add(tp); }
  const dfans = [-1, 0, 1].map((x) => { const r0 = fanRotor(X, 0.42, 4, "#475569"); r0.rotation.x = -Math.PI / 2; r0.position.set(x, 1.9, 0); dry.add(r0); return r0; }); X.tag(dry.children[0], "Хуурай хөргөгч (гликоль) — чөлөөт хөргөлт: T_гадна + 4 K ≤ T_CHW");
  const phx = plateHX(X, 10, 1.4); X.add(phx, -2.6, 0.25, 0.2); X.tag(phx.children[0], "Чөлөөт хөргөлтийн хавтант ДС (цамхаг/гликоль ↔ CHW)");
  const pumps = [[-1.2, 0.6, "#2563eb", "CHW насос"], [4.6, 0.4, "#16a34a", "CW насос"]].map(([x, z, c, n]) => { const g = new T.Group(); X.add(g, x, 0.25, z); const v = X.cyl(0.3, 0.3, 0.3, c, { m: 0.4 }); v.rotation.x = Math.PI / 2; v.position.y = 0.4; g.add(v); const mt = X.cyl(0.2, 0.2, 0.6, "#334155"); mt.rotation.z = Math.PI / 2; mt.position.set(-0.45, 0.4, 0); g.add(mt); X.tag(v, n); return g; });
  // хоолой
  const P1 = [[-1.6, 1.0, -1.6], [-1.6, 1.0, 0.6], [-1.2, 0.65, 0.6], [-1.2, 1.0, 2.2], [3.0, 1.0, 2.2]], P2 = [[3.0, 1.3, 2.2], [3.0, 1.3, -0.9], [2.8, 1.0, -1.4]];
  const P3 = [[2.8, 2.1, -1.8], [5.6, 2.1, -1.8], [5.6, 2.4, -1.6]], P4 = [[6.3, 0.5, -0.7], [4.6, 0.5, 0.4], [4.6, 0.5, -1.0], [2.8, 1.75, -1.8]];
  const P5 = [[-4.0, 1.4, -2.4], [-2.6, 1.4, -2.4], [-2.6, 1.4, -0.2]], P6 = [[-2.6, 0.6, 0.6], [-4.0, 0.6, 0.6], [-4.0, 0.6, -2.0]];
  pipe(X, P1, 0.09, blue); pipe(X, P2, 0.09, blue); pipe(X, P3, 0.09, green); pipe(X, P4, 0.09, green); const fcp = [...pipe(X, P5, 0.07, purple), ...pipe(X, P6, 0.07, purple)];
  X.label("CHW → хэрэглэгч (7 °C)", [3.0, 1.9, 2.2]);
  const FL = flow(X, [P1, P2, P3, P4, P5, P6], bag, { dens: 2.6, r: 0.07 });
  const mon = X.monitor({ w: 4.4, h: 2.7 }); X.add(mon.g, -5.0, 0.25, 1.6); mon.g.rotation.y = 0.15; X.tag(mon.mesh, "Хэсэгчилсэн ачааллын муруй ба жилийн бин (Улаанбаатар)");
  const lbW = X.label("", [0.6, 4.2, -1.6], { cls: "hot" }); lbW.show(false);
  /* ---------- төлөв ---------- */
  const st = { on: false, sp: 0, prog: null, ann: null, key: "", scrT: 0, rec: 0, sw: 0 };
  let C = null;
  const Pm = () => ({ ctype: p.ctype, qdes: +p.qdes, plr: +p.plr, tcw: +p.tcw, chws: +p.chws, fc: p.fc, reset: !!p.reset, app: p.app });
  function solve() { const P = Pm(); C = chCOP(P.ctype, P.plr / 100, P.tcw, P.chws); C.Q = P.qdes * P.plr / 100; C.W = C.Q / C.cop; C.kwt = 3.517 / C.cop; C.pl = plv(P.ctype, P.chws, P.tcw); }
  function curves() {
    const a = [], b = []; for (let l = 10; l <= 100; l += 5) { const L = l / 100; a.push([l, +chCOP(p.ctype, L, L >= 0.5 ? 18.3 + 11.1 * (L - 0.5) / 0.5 : 18.3, 6.7).cop.toFixed(3)]); b.push([l, +chCOP(p.ctype, L, +p.tcw, +p.chws).cop.toFixed(3)]); }
    X.plotSet(1, a); X.plotSet(2, b);
  }
  function config() { const v = CHT[p.ctype]; cen.visible = p.ctype === "cen" || p.ctype === "cvsd"; scw.visible = !cen.visible; vsd.visible = !!v.vsd; dry.visible = p.fc === "dry"; phx.visible = p.fc !== "none"; fcp.forEach((m) => (m.visible = p.fc !== "none")); }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `${CHT[p.ctype].n}`, 16, 24, { f: F(22, 800), c: "#e2e8f0" });
    const pl = C.pl; txt(c, `IPLV ${nf(pl.iplv, 2)} · NPLV ${nf(pl.nplv, 2)} · ESEER ${nf(pl.eseer, 2)}`, W - 16, 24, { f: F(20, 800), c: "#fde047", a: "right" });
    const A = [], B = []; for (let l = 10; l <= 100; l += 5) { const L = l / 100; A.push([l, chCOP(p.ctype, L, L >= 0.5 ? 18.3 + 11.1 * (L - 0.5) / 0.5 : 18.3, 6.7).cop]); B.push([l, chCOP(p.ctype, L, +p.tcw, +p.chws).cop]); }
    gplot(c, 8, 40, W * 0.48, H - 46, [{ pts: A, c: "#38bdf8", w: 3 }, { pts: B, c: "#f87171", w: 3 }, { pts: [[+p.plr, C.cop]], c: "#fde047", dots: 9, line: false }], { xr: [10, 100], yr: [0, 14], fs: 15, bg: "#0f172a", xl: "PLR, %", yl: "COP",
      over: (sx, sy, X0, Y0) => { txt(c, "AHRI (ECWT reset)", X0 + 8, Y0 + 14, { f: F(14, 800), c: "#38bdf8" }); txt(c, `ECWT = ${p.tcw} °C`, X0 + 8, Y0 + 32, { f: F(14, 800), c: "#f87171" }); } });
    const x0 = W * 0.5, an = st.ann;
    if (an) { const ks = [...an.bins.keys()].sort((a, b) => a - b), mx = Math.max(...ks.map((k) => an.bins.get(k).reduce((a, b) => a + b, 0)));
      const g = gplot(c, x0, 40, W - x0 - 8, H - 46, [], { xr: [-42, 36], yr: [0, mx * 1.1], fs: 14, bg: "#0f172a", xl: "t_гадна, °C (2 K бин)", yl: "цаг/жил" });
      for (const k of ks) { const B0 = an.bins.get(k); let y = 0; [["#22c55e", 0], ["#a3e635", 1], ["#38bdf8", 2], ["#334155", 3]].forEach(([cc, j]) => { const h = B0[j]; if (!h) return; c.fillStyle = cc; c.fillRect(g.sx(k) + 1, g.sy(y + h), g.sx(k + 2) - g.sx(k) - 2, g.sy(y) - g.sy(y + h)); y += h; }); }
      [["бүтэн чөлөөт", "#22c55e"], ["хэсэгчилсэн", "#a3e635"], ["механик", "#38bdf8"], ["унтарсан", "#64748b"]].forEach(([n, cc], i) => txt(c, n, g.X0 + 8, g.Y0 + 14 + i * 18, { f: F(13, 800), c: cc })); }
    else txt(c, "«Жилийн тооцоо» → Улаанбаатарын цагийн бин", x0 + (W - x0) / 2, H / 2, { f: F(18, 700), c: "#94a3b8", a: "center" });
    mon.refresh();
  }
  function record(tag) {
    if (!st.on) { X.note("Чиллерийг асаана уу", true); return; }
    const e = () => 1 + gss(Math.random) * 0.005;
    X.row([tag || "ажлын цэг", CHT[p.ctype].n.split(",")[0], nf(+p.plr, 0), nf(+p.tcw, 1), nf(+p.chws, 1), nf(C.Q, 0), nf(C.W * e(), 1), nf(C.cop * e(), 2), nf(C.kwt, 3), nf(C.lift, 1), C.hgbp ? "HGBP" : C.cyc ? "цикл" : "—"]);
    X.plot(0, +p.plr, +(C.cop * e()).toFixed(3)); st.rec++; X.step(1);
  }
  function doYear() {
    const a = st.ann = annual(Pm()); st.key = "";
    X.result(`<b>Жилийн тооцоо (Улаанбаатар, ${APPS[p.app].n}, Q<sub>d</sub> = ${p.qdes} кВт).</b> Хөргөлт ${nf(a.Eq / 1000, 0)} МВт·ц; чиллер ${nf(a.Ech / 1000, 0)} + туслах (насос, цамхаг, сэнс) ${nf(a.Eaux / 1000, 0)} = <b>${nf(a.E / 1000, 0)} МВт·ц</b>. Улирлын EER (чиллер) ${nf(a.seer, 2)}, системийн ${nf(a.sseer, 2)}. ` +
      (p.fc !== "none" ? `Чөлөөт хөргөлт: бүтэн ${a.hFull} ц, хэсэгчилсэн ${a.hPart} ц, механик ${a.hMech} ц. ` : "Чөлөөт хөргөлтгүй. ") + `Өртөг ≈ ${money(a.cost)} ₮/жил (230 ₮/кВт·ц), CO₂ ${nf(a.co2, 0)} т/жил (1.05 кг/кВт·ц). TEWI (15 жил, R134a ${nf(a.charge, 0)} кг, алдагдал 3 %/жил) ≈ ${nf(a.tewi, 0)} т CO₂-экв — ${nf(15 * a.E * 1.05 / 1000 / a.tewi * 100, 0)} % нь шууд бус (цахилгаан).`);
    X.step(3); if (p.fc !== "none") X.step(4);
  }
  function compare() {
    const L = Object.keys(CHT).map((k) => [k, annual(Pm(), k), plv(k, +p.chws, +p.tcw)]); const best = L.reduce((a, b) => b[1].E < a[1].E ? b : a);
    X.result(`<b>Компрессорын төрлийн харьцуулалт (жилийн, ${APPS[p.app].n}).</b><br>` + L.map(([k, a, q]) => `${CHT[k].n}: IPLV ${nf(q.iplv, 2)}, жилийн ${nf(a.E / 1000, 0)} МВт·ц, ${money(a.cost)} ₮`).join("<br>") + `<br>Хамгийн хэмнэлттэй — <b>${CHT[best[0]].n}</b>: VSD нь Улаанбаатарын хүйтэн, хуурай агаарт (бага ECWT, бага өргөлт) хэсэгчилсэн ачаалалд хамгийн их хэмнэнэ.`);
    X.bars(L.map(([k, a]) => [CHT[k].n.split(",")[0] + (CHT[k].vsd ? " VSD" : ""), +(a.E / 1000).toFixed(1), CHT[k].vsd ? "#16a34a" : "#2563eb"])); X.chartCfg({ y: "Жилийн цахилгаан, МВт·ц", x: "Чиллер" }); st.bars = true; X.step(5);
  }
  function stopProg() { if (st.prog) { st.prog = null; X.act("iplv", { n: "IPLV тест (AHRI 550/590)", icon: "play", on: false }); } }
  function onParam(k) { solve(); config(); if (!st.bars) curves(); st.key = ""; if (k === "reset" || k === "fc" || k === "chws" || k === "app") { st.ann = null; } if (k === "ctype") X.step(2); }
  const I = {
    title: "Хөргөлтийн системийн үр ашиг: COP/EER, IPLV/NPLV, хэсэгчилсэн ачаалал, чөлөөт хөргөлт, жилийн эрчим хүч, TEWI",
    goal: "Усан хөргөлттэй чиллерийн <b>COP/EER, кВт/тонн</b>-ыг ачаалал ба хөргөх усны температураас хамааруулан хэмжиж, <b>AHRI 550/590 IPLV/NPLV</b> (1/42/45/12 %), Eurovent ESEER-ийг тооцно; <b>конденсаторын усны reset</b>, <b>VSD компрессор</b>, <b>чөлөөт хөргөлт</b> (хуурай хөргөгч/цамхаг)-ийн нөлөөг <b>Улаанбаатарын 8760 цагийн</b> цаг агаараар жилийн кВт·ц, өртөг, CO₂, TEWI-гаар үнэлнэ.",
    kit: ["Усан хөргөлттэй чиллер (винт / төвөөс зугтах, IGV эсвэл VSD)", "Хөргөх цамхаг, CW ба CHW насос", "Хуурай хөргөгч (гликоль) ба чөлөөт хөргөлтийн хавтант ДС", "Дулааны энергийн тоолуур (CHW), цахилгаан чадлын анализатор", "Цаг агаарын өгөгдөл: Улаанбаатар (t, t_нойтон), BMS"],
    theory: `<p><b>Үр ашиг:</b> COP = Q₀/N, EER (Вт/Вт) = COP, кВт/тонн = 3.517/COP. Чиллерийн COP = η·T<sub>e</sub>/(T<sub>к</sub> − T<sub>e</sub>); T<sub>к</sub> нь орох хөргөх усны T (ECWT)-ээс хамаарна — ECWT 1 K буурахад COP ≈ 2–3 % өснө (condenser relief).</p>
<p><b>IPLV/NPLV (AHRI 550/590):</b> IPLV = 0.01A + 0.42B + 0.45C + 0.12D (A, B, C, D — 100/75/50/25 % ачаалал дахь COP; ECWT 29.4/23.9/18.3/18.3 °C, LCHWT 6.7 °C). NPLV — ижил жин, төслийн нөхцөлд. ESEER (Eurovent) = 0.03A + 0.33B + 0.41C + 0.23D (30/26/22/18 °C).</p>
<p><b>Хэсэгчилсэн ачаалал:</b> слайд хавхлага/IGV — η буурна; VSD — бага өргөлтөд эргэлтийг бууруулж COP огцом өснө; PLR<sub>min</sub>-ээс доош — цикл/халуун хийн bypass. <b>Чөлөөт хөргөлт:</b> T<sub>гадна</sub> + approach ≤ T<sub>CHW</sub> үед компрессоргүй; T<sub>CHW</sub>-г өндөрсгөх (дата төв 12–16 °C) нь цагийг нэмэгдүүлнэ.</p>
<p><b>TEWI</b> = GWP·m·L·n + GWP·m(1 − α) + n·E<sub>жил</sub>·β (EN 378): β = 1.05 кг CO₂/кВт·ц (Монголын нүүрсний эх үүсвэр) тул шууд бус ялгарал давамгайлна.</p>`,
    safety: "Чиллерийн хамгаалалт (ууршуулагчийн усны урсгалын реле, хөлдөлтийн хамгаалалт, LP/HP)-ыг унтраахгүй. Улаанбаатарын өвөлд цамхаг ба гадна хоолойг хөлдөлтөөс хамгаална (гликоль, халаагч, ус зайлуулалт). Насос, сэнсний эргэх хэсэгт LOTO-гүй ажиллахгүй.",
    steps: ["Компрессорын төрөл, тооцоот чадлыг сонгож «Асаах» — COP, кВт/тонн, өргөлтийг уншина.",
      "Ачаалал (PLR) ба ECWT-г өөрчилж хэсэгчилсэн ачааллын муруйг «Бүртгэх».",
      "«IPLV тест» — AHRI 550/590-ийн 4 цэгээр IPLV/NPLV/ESEER-ийг тооцно.",
      "«Жилийн тооцоо» — Улаанбаатарын 8760 цагаар кВт·ц, өртөг, CO₂, TEWI.",
      "Чөлөөт хөргөлт (хуурай хөргөгч/цамхаг), CHW-ийн T, CW reset-ийн нөлөөг харьцуулна.",
      "«Төрлүүдийг харьцуулах» — винт/төвөөс зугтах, IGV/VSD-ийн жилийн эрчим хүчийг харьцуулж сонголт хийнэ."],
    params: [
      { k: "ctype", n: "Чиллерийн компрессор", opts: Object.entries(CHT).map(([k, v]) => [k, v.n]), v: "scw" },
      { k: "app", n: "Хэрэглээ (ачааллын профиль)", opts: Object.entries(APPS).map(([k, v]) => [k, v.n]), v: "dc" },
      { k: "qdes", n: "Тооцоот хөргөх чадал", u: "кВт", min: 200, max: 2000, step: 50, v: 800 },
      { k: "plr", n: "Одоогийн ачаалал PLR", u: "%", min: 10, max: 100, step: 5, v: 75 },
      { k: "tcw", n: "Орох хөргөх ус ECWT (тооцоот)", u: "°C", min: 15, max: 32, step: 0.5, v: 29.5 },
      { k: "chws", n: "Хүйтэн усны гаралт LCHWT", u: "°C", min: 5, max: 16, step: 0.5, v: 7 },
      { k: "fc", n: "Чөлөөт хөргөлт", opts: [["none", "Байхгүй"], ["dry", "Хуурай хөргөгч (гликоль)"], ["tower", "Цамхаг + хавтант ДС"]], v: "dry" },
      { k: "reset", n: "Хөргөх усны reset (ECWT = t_нойтон + 4, ≥ 15 °C)", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Асаах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "iplv", n: "IPLV тест (AHRI 550/590)", icon: "play" }, { k: "year", n: "Жилийн тооцоо", icon: "play" }, { k: "cmp", n: "Төрлүүдийг харьцуулах", icon: "play" }],
    chart: { x: "PLR, %", y: "COP", type: "both", xr: [10, 100], series: [{ n: "хэмжсэн", c: "#2563eb" }, { n: "AHRI (ECWT reset)", c: "#0ea5e9" }, { n: "ECWT тогтмол", c: "#e11d48" }] },
    cols: ["Тест", "Төрөл", "PLR, %", "ECWT, °C", "LCHWT, °C", "Q₀, кВт", "N, кВт", "COP", "кВт/т", "Өргөлт, K", "Тэмдэглэл"],
    view: { pos: [0.4, 10.0, 15.6], target: [0.4, 1.6, -0.9] },
    reset() { Object.assign(st, { on: false, sp: 0, ann: null, key: "", rec: 0, bars: false }); stopProg(); X.plotClear(); solve(); config(); curves(); X.result(null); X.act("run", { n: "Асаах", icon: "play", on: false }); drawMon(); X.step(0); },
    onParam,
    onAction(k) {
      if (k === "run") { st.on = !st.on; X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); if (!st.on) stopProg(); else X.step(0); }
      if (k === "rec") record();
      if (k === "year") doYear();
      if (k === "cmp") compare();
      if (k === "iplv") { if (st.prog) { stopProg(); return; } if (st.bars) { st.bars = false; X.bars(null); X.chartCfg({ y: "COP", x: "PLR, %" }); curves(); } if (!st.on) I.onAction("run"); X.setParam("chws", 6.5); st.prog = { i: 0, w: 0, res: [] }; X.act("iplv", { n: "Тестийг зогсоох", icon: "stop", on: true }); }
    },
    tick(dt, tt) {
      st.sp = lerp(st.sp, st.on ? 1 : 0, 1 - Math.exp(-dt / 0.8));
      if (st.prog && st.on) { const P = st.prog, pt = AHRI[P.i]; if (P.w === 0) { X.setParam("plr", pt[0] * 100); X.setParam("tcw", pt[1]); onParam("plr"); } P.w += dt;
        if (P.w > 1.2) { record(`AHRI ${pt[0] * 100} %`); P.res.push(C.cop); P.i++; P.w = 0; if (P.i >= AHRI.length) { stopProg(); const ip = AHRI.reduce((a, q, i) => a + q[2] * P.res[i], 0), pl = C.pl;
          X.result(`<b>IPLV тест.</b> A = ${nf(P.res[0], 2)}, B = ${nf(P.res[1], 2)}, C = ${nf(P.res[2], 2)}, D = ${nf(P.res[3], 2)} → IPLV = 0.01A + 0.42B + 0.45C + 0.12D = <b>${nf(ip, 2)}</b> (${nf(3.517 / ip, 3)} кВт/т). Бүтэн ачааллын COP ${nf(pl.full, 2)}-тай харьцуулахад ${nf((ip / pl.full - 1) * 100, 0)} % өндөр — улирлын ихэнх хугацаа хэсэгчилсэн ачаалал, бага ECWT-д өнгөрдөг. NPLV (ECWT ${p.tcw} °C, LCHWT ${p.chws} °C) = ${nf(pl.nplv, 2)}, ESEER = ${nf(pl.eseer, 2)}.`); X.step(2); } } }
      const on = st.sp > 0.05, fcOn = p.fc !== "none" && on;
      twf.rotation.z += dt * 14 * st.sp * clamp(+p.plr / 100 + 0.2, 0, 1); dfans.forEach((f) => (f.rotation.z += dt * 16 * (fcOn && p.fc === "dry" ? 1 : 0)));
      rain.set(on ? 0.7 : 0); cen.children[0].rotation.x += dt * 8 * st.sp;
      const v = 1.8 * st.sp; FL.set(0, v, "#60a5fa"); FL.set(1, v, "#93c5fd"); FL.set(2, v, "#4ade80"); FL.set(3, v, "#86efac"); FL.set(4, fcOn ? v : 0, "#c084fc"); FL.set(5, fcOn ? v : 0, "#a78bfa"); FL.tick(dt);
      const w = !st.on ? "" : C.hgbp ? "PLR < 30 % — халуун хийн bypass (COP огцом буурна)" : C.cyc ? "PLR < PLR_min — асаалт/унтраалтын цикл" : +p.tcw < 18 && p.ctype === "cen" ? "Бага ECWT — IGV төвөөс зугтахад surge эрсдэл" : "";
      setL(lbW, w); lbW.show(!!w);
      st.scrT += dt; if (st.scrT > 0.4) { st.scrT = 0; hmi.set(st.on ? [`PLR ${nf(+p.plr, 0)} %  Q ${nf(C.Q, 0)} кВт`, `COP ${nf(C.cop, 2)}  ${nf(C.kwt, 3)} кВт/т`, `ECWT ${nf(+p.tcw, 1)}  LCHWT ${nf(+p.chws, 1)}`] : ["ЗОГССОН", "", ""]);
        const key = [JSON.stringify(Pm()), !!st.ann].join("|"); if (key !== st.key) { st.key = key; drawMon(); } }
    },
    read() {
      const pl = C.pl, a = st.ann;
      return [["Чиллер", CHT[p.ctype].n], ["Q₀ / N", st.on ? `${nf(C.Q, 0)} / ${nf(C.W, 1)}` : "—", "кВт"], ["COP / кВт/тонн", `${nf(C.cop, 2)} / ${nf(C.kwt, 3)}`], ["T₀ / T_к / өргөлт", `${nf(C.Te, 1)} / ${nf(C.Tc, 1)} / ${nf(C.lift, 1)}`, "°C/K"],
        ["CW гаралт", nf(C.Tco, 1), "°C"], ["IPLV / NPLV / ESEER", `${nf(pl.iplv, 2)} / ${nf(pl.nplv, 2)} / ${nf(pl.eseer, 2)}`], ["Бүтэн ачааллын COP (AHRI)", nf(pl.full, 2)],
        ["Жилийн цахилгаан", a ? `${nf(a.E / 1000, 0)} МВт·ц` : "—"], ["Улирлын EER (чиллер/систем)", a ? `${nf(a.seer, 2)} / ${nf(a.sseer, 2)}` : "—"], ["Чөлөөт хөргөлт (бүтэн/хэсэг)", a ? `${a.hFull} / ${a.hPart} ц` : "—"],
        ["Өртөг / CO₂", a ? `${money(a.cost)} ₮ / ${nf(a.co2, 0)} т` : "—"], ["TEWI (15 жил)", a ? nf(a.tewi, 0) : "—", "т CO₂-экв"]];
    },
    busy: () => !!st.prog,
    snap: () => ({ on: st.on }),
    load(s) { if (!s) return; st.on = !!s.on; solve(); config(); curves(); X.act("run", { n: st.on ? "Зогсоох" : "Асаах", icon: st.on ? "stop" : "play", on: st.on }); st.key = ""; },
    dispose() { bag.forEach((m) => m.dispose && m.dispose()); bag.length = 0; },
  };
  shadow(X.g); return I;
}

/* ======================= бүртгэл ======================= */
const ME = { cyc: CYC, comp: COMP, hx: HX, prop: PROP, vent: VENT, hvac: HVAC, psy: PSY, ctrl: CTRLM, eff: EFF };
SG.sim("rfg", (X, mode, sub) => (ME[mode] || ME.cyc)(X, sub));
})();
