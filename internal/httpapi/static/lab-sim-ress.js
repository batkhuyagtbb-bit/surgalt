/* surgalt.mn — лабораторийн хөдөлгүүр «ress»: сэргээгдэх эрчим хүчний систем түвшний инженерчлэл (их сургуулийн «Сэргээгдэх эрчим хүч» хөтөлбөр).
   ess   — батерейн хуримтлуурын систем (BESS): SOC, C-rate, эргэх ашигт үйл (PCS + трансформатор + HVAC), цикл/календарийн хуучрал,
           оргил ачаалал тэгшлэх ба тарифын арбитражийн 24 цагийн диспетчер, BMS-ийн давхар хамгаалалт, PHS ба flywheel-тэй харьцуулалт
   hyb   — арлын hybrid систем PV–салхи–дизель–батерей: цагийн тэнцэл, load-following ↔ cycle-charging, LPSP, F = F₀·P_r + F₁·P,
           төлөөлөх 12 өдрөөр 8760 цагийн хураангуй, хэмжээ оновчлох скан, LCOE, CO₂
   gti   — сүлжээнд холбогдох инвертер: DC холбоосын MPPT (P&O, хэсэгчилсэн сүүдэр), SRF-PLL, P–Q чадавхи, Volt–VAR, Европын/CEC η,
           арлын горимоос хамгаалах (OUV/OUF, ROCOF, SFS, NDZ), LVRT, гаралтын гүйдлийн THD, IEEE 1547 / IEC 61727 цонх
   yield — үйлдвэрлэл, үр ашгийн шинжилгээ: мониторингийн сарын гарц, CF, PR (IEC 61724-1), хувийн гарц, алдагдлын waterfall,
           Rd %/жил (YoY), string-ийн харьцуулалтаар гэмтэл илрүүлэх, LCOE, NPV, IRR, эргэн төлөгдөх хугацаа, тарифын мэдрэмж
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том байгууламжийг масштабтай загвараар үзүүлнэ). Хэмжилтийн шуугиан — сийдтэй
   санамсаргүй тоо (хамтрагчид ижил үр дүн). Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед, хязгаарлагдсан давтамжтай зурна.
   Эсийн түвшний цэнэг/ялгаралт (circ.bat), суперконденсатор (circ.rc), H-гүүр/SPWM (pe.inv), микрогридийн droop (model.grid)-ийг энд давхардуулаагүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, SQ3 = Math.sqrt(3), W50 = TAU * 50;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// сийдтэй санамсаргүй тоо (mulberry32) ба Гауссын шуугиан — хамтрагчид ижил дараалал авна
function rng(seed) { let s = (seed >>> 0) || 1; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }; r.seed = (v) => { s = (v >>> 0) || 1; }; return r; }


/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FONT = (px, w) => F(px, w);
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots}], {xr, yr, logx, logy, xl, yl, lines, fs, dark}) — самбар / HMI дээрх график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, dk = !!o.dark;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), Cc = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - Cc) / (D - Cc) * ph;
  c.save(); c.fillStyle = o.bg || (dk ? "#0b1220" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dk ? "#1e293b" : "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.01, 0.1, 1, 10, 100, 1000, 1e4, 1e5].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya && v <= yb) : ticks(ya, yb, o.ny || 4));
  const lc = dk ? "#94a3b8" : "#475569";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = lc; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = lc; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dk ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { pen = false; continue; } if (pen) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: dk ? "#0b1220" : "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: dk ? "#cbd5e1" : "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// өнгөт шошготой хайрцаг (HMI/самбарын тэмдэглэгээ)
function chip(c, s, x, y, bg, fg = "#ffffff", fs = 16) { c.font = F(fs, 800); const w = c.measureText(s).width + fs; rr(c, x, y - fs * 0.75, w, fs * 1.5, fs * 0.4); c.fillStyle = bg; c.fill(); txt(c, s, x + fs / 2, y, { f: F(fs, 800), c: fg }); return w; }

/* ---------- 3D туслахууд ---------- */
// хөлтэй / хананд өлгөх самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  if (o.legs !== false) [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// гэрэлт дохио: {g, set(on, hex?)} — материалын emissive-г л өөрчилнө
function lamp(X, hex = "#22c55e", r = 0.09, o = {}) {
  const m = own(X, hex, { r: 0.3, e: hex, ei: 0 }), g = new T.Group();
  const base = X.cyl(r * 1.25, r * 1.25, 0.06, "#1f2937", { seg: 16 }); base.rotation.x = Math.PI / 2; g.add(base);
  const lens = new T.Mesh(new T.SphereGeometry(r, 16, 10, 0, TAU, 0, Math.PI / 2), m); lens.rotation.x = Math.PI / 2; lens.position.z = 0.06; g.add(lens);
  let st = null, hc = hex;
  return { g, m, set(on, hx) { const c = hx || hex; if (st === on && hc === c) return; st = on; if (hc !== c) { hc = c; m.color.copy(X.col(c)); m.emissive.copy(X.col(c)); } m.emissiveIntensity = on ? (o.ei || 1.6) : 0.02; } };
}
// самбарын аналог хэмжүүр: {g, set(0..1)} — нүүр +z, канвасыг нэг удаа зурна
function meter(X, title, o = {}) {
  const w = o.w || 0.9, h = o.h || 0.75, g = new T.Group();
  const fr = X.box(w, h, 0.18, o.frame || "#1f2937", { r: 0.5 }); fr.position.set(0, -h / 2, -0.095); g.add(fr);
  const [cv, c] = canvas(256, 214); c.fillStyle = "#fbfbf5"; c.fillRect(0, 0, 256, 214);
  c.translate(128, 170); c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 118, -Math.PI * 0.8, -Math.PI * 0.2); c.stroke();
  const sc = o.scale || [0, 1], n = 10;
  for (let i = 0; i <= n * 5; i++) { const a = -Math.PI * 0.8 + (i / (n * 5)) * Math.PI * 0.6, l = i % 5 ? 8 : 16; c.lineWidth = i % 5 ? 1.2 : 2.4; c.beginPath(); c.moveTo(Math.cos(a) * 118, Math.sin(a) * 118); c.lineTo(Math.cos(a) * (118 - l), Math.sin(a) * (118 - l)); c.stroke(); }
  c.font = F(17, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i <= n; i += 2) { const a = -Math.PI * 0.8 + (i / n) * Math.PI * 0.6, v = sc[0] + (sc[1] - sc[0]) * i / n; c.fillText(String(+v.toPrecision(3)), Math.cos(a) * 86, Math.sin(a) * 86); }
  if (o.red != null) { const a = -Math.PI * 0.8 + o.red * Math.PI * 0.6; c.strokeStyle = "#dc2626"; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 112, a, -Math.PI * 0.2); c.stroke(); }
  c.font = F(26, 800); c.fillText(title, 0, -36);
  const face = new T.Mesh(new T.PlaneGeometry(w * 0.9, h * 0.9), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.005; g.add(face);
  const pv = new T.Group(); pv.position.set(0, -h * 0.45 + h * 0.9 * (44 / 214), 0.012); g.add(pv);
  const ng = new T.BoxGeometry(0.012, h * 0.62, 0.004); ng.translate(0, h * 0.31, 0);
  const needle = new T.Mesh(ng, X.mat("#b91c1c", { r: 0.4 })); pv.add(needle);
  let lastA = 99;
  return { g, set(f) { const a = 0.3 * Math.PI * (1 - 2 * clamp(fin(f), -0.02, 1.05)); if (Math.abs(a - lastA) > 1e-4) { lastA = a; needle.rotation.z = a; } } };
}
// аппаратын шүүгээ (хаалганы заадас, бариултай)
function cabinet(X, w, h, d, hex = "#d4d9df", o = {}) {
  const g = new T.Group(); g.add(X.rbox(w, h, d, 0.04, hex, { r: 0.55, m: 0.15 }));
  const nd = o.doors || 1, dw = w / nd;
  for (let i = 0; i < nd; i++) {
    const s = X.box(0.012, h * 0.94, 0.01, "#6b7280"); s.position.set(-w / 2 + dw * i + 0.02, h * 0.03, d / 2 + 0.004); if (i) g.add(s);
    const hd = X.box(0.05, 0.28, 0.05, "#374151", { m: 0.5 }); hd.position.set(-w / 2 + dw * (i + 1) - 0.12, h * 0.48, d / 2 + 0.02); g.add(hd);
  }
  if (o.plinth !== false) { const p = X.box(w, 0.12, d * 0.96, "#1f2937"); g.add(p); }
  return g;
}
// фарфор изолятор (ребертэй): өндөр h
function bushing(X, h, r = 0.08, hex = "#8a5a3c") {
  const pts = [[0.001, 0]], n = Math.max(3, Math.round(h / (r * 1.3)));
  for (let i = 0; i < n; i++) { const y0 = h * i / n, y1 = h * (i + 0.5) / n; pts.push([r, y0], [r * 1.9, y0 + (y1 - y0) * 0.45], [r * 1.9, y0 + (y1 - y0) * 0.7], [r, y1]); }
  pts.push([r * 0.7, h], [0.001, h]);
  const g = new T.Group(); g.add(X.lathe(pts, hex, { r: 0.25, seg: 18 }));
  const cap = X.cyl(r * 0.55, r * 0.55, r * 1.6, "#c8ccd2", { m: 0.85, r: 0.25, seg: 12 }); cap.position.y = h; g.add(cap);
  return g;
}
// тостой хүчний трансформаторын загвар: {g, tank, tankM, inner, hv[], lv[], radiators, tap}
function xfmrModel(X, o = {}) {
  const g = new T.Group(), W = o.w || 2.4, H = o.h || 2.2, D = o.d || 1.3, hex = o.c || "#5b6b78";
  const tankM = own(X, hex, { r: 0.55, m: 0.25 });
  const tank = X.rbox(W, H, D, 0.05, tankM); tank.position.y = 0.25; g.add(tank);
  const lid = X.box(W + 0.14, 0.07, D + 0.14, hex, { r: 0.5, m: 0.3 }); lid.position.y = H + 0.25; g.add(lid);
  const base = X.box(W * 0.9, 0.25, D * 0.7, "#2b3440", { m: 0.4 }); g.add(base);
  [-1, 1].forEach((s) => { const wl = X.cyl(0.13, 0.13, 0.08, "#111827", { seg: 14 }); wl.rotation.x = Math.PI / 2; wl.position.set(s * W * 0.32, 0.13, D * 0.36); g.add(wl); });
  // радиаторууд (хоёр тал)
  const radiators = new T.Group(), fg = new T.BoxGeometry(0.04, H * 0.78, D * 0.5), fm = X.mat(hex, { r: 0.5, m: 0.25 });
  [-1, 1].forEach((s) => { for (let i = 0; i < 9; i++) { const f = new T.Mesh(fg, fm); f.position.set(s * (W / 2 + 0.12 + i * 0.075), 0.25 + H * 0.5, 0); radiators.add(f); }
    [0.25 + H * 0.12, 0.25 + H * 0.88].forEach((y) => { const p = X.cyl(0.05, 0.05, 0.8, hex, { m: 0.3, seg: 10 }); p.rotation.z = Math.PI / 2; p.position.set(s * (W / 2 + 0.38), y, 0); radiators.add(p); }); });
  g.add(radiators);
  // консерватор
  const cons = X.cyl(0.26, 0.26, W * 0.7, hex, { m: 0.3, r: 0.45, seg: 24 }); cons.rotation.z = Math.PI / 2; cons.position.set(W * 0.35, H + 0.25 + 0.55, -D * 0.32); g.add(cons);
  [-0.25, 0.25].forEach((x) => { const s = X.box(0.08, 0.42, 0.08, hex); s.position.set(x * W, H + 0.3, -D * 0.32); g.add(s); });
  const gauge = X.cyl(0.1, 0.1, 0.03, "#f8fafc", { seg: 18 }); gauge.rotation.z = Math.PI / 2; gauge.position.set(W * 0.7 + 0.02, H + 0.8, -D * 0.32); g.add(gauge);
  // оролтууд: ӨХ (3) ба НХ (4)
  const hv = [], lv = [];
  [-1, 0, 1].forEach((i) => { const b = bushing(X, o.hvH || 1.0, 0.07); b.position.set(i * W * 0.28, H + 0.29, -D * 0.05); g.add(b); hv.push(b); });
  [-1.5, -0.5, 0.5, 1.5].forEach((i) => { const b = bushing(X, 0.42, 0.06, "#7a4d33"); b.position.set(i * W * 0.17, H + 0.29, D * 0.34); g.add(b); lv.push(b); });
  // салаа сэлгэгч (ПБВ) ба паспорт
  const tap = new T.Group(); tap.position.set(-W * 0.38, H + 0.29, D * 0.08); g.add(tap);
  tap.add(X.cyl(0.12, 0.12, 0.12, "#374151", { seg: 16 })); const hnd = X.box(0.32, 0.05, 0.06, "#facc15"); hnd.position.y = 0.14; tap.add(hnd);
  const np = X.text(o.plate || "ТМ-1000/6", { w: 0.9, size: 44, color: "#0f172a", bg: "#e5e7eb" }); np.position.set(0, 0.25 + H * 0.72, D / 2 + 0.012); g.add(np);
  // дотоод: соронзон хүрээ (3 мөч) ба ороомгууд
  const inner = new T.Group(); inner.position.y = 0.3; g.add(inner);
  const coreM = X.mat("#7c8590", { m: 0.6, r: 0.45 }), lw = 0.2, ch = H * 0.82;
  [-1, 0, 1].forEach((i) => { const leg = X.box(lw, ch, lw, coreM); leg.position.set(i * W * 0.3, 0.05, 0); inner.add(leg);
    const lvW = X.cyl(lw * 0.95, lw * 0.95, ch * 0.62, "#b45309", { m: 0.6, r: 0.35, seg: 24 }); lvW.position.set(i * W * 0.3, 0.05 + ch * 0.19, 0); inner.add(lvW);
    const hvW = X.cyl(lw * 1.45, lw * 1.45, ch * 0.66, own(X, "#d97706", { m: 0.55, r: 0.35, op: 0.75 }), { seg: 24, open: true }); hvW.position.set(i * W * 0.3, 0.05 + ch * 0.17, 0); inner.add(hvW); });
  [0.0, ch - 0.02].forEach((y) => { const yk = X.box(W * 0.6 + lw, lw, lw, coreM); yk.position.set(0, y + 0.05 - (y ? 0 : 0.0), 0); inner.add(yk); });
  inner.visible = false;
  return { g, tank, tankM, inner, hv, lv, radiators, tap, W, H, D, topY: H + 0.29 };
}
// гадна хашаа (тулгуур + 2 хөндлөвч)
function fence(X, x0, z0, x1, z1, o = {}) {
  const g = new T.Group(), n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / (o.step || 1.4))), h = o.h || 1.4, cm = X.mat(o.c || "#f59e0b", { r: 0.5 });
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n), p = X.cyl(0.035, 0.04, h, cm, { seg: 8 }); p.position.set(x, 0, z); g.add(p); }
  [h * 0.55, h * 0.95].forEach((y) => { const r = X.cyl(0.02, 0.02, 1, cm, { seg: 8 }); seg(r, x0, y, z0, x1, y, z1); g.add(r); });
  return g;
}

/* ---------- энэ хөдөлгүүрийн нэмэлт туслахууд ---------- */
const sum = (a) => a.reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0);
const stair = (a, dx = 1) => { const o = []; a.forEach((v, i) => { o.push([i * dx, v]); o.push([(i + 1) * dx, v]); }); return o; };
const crf = (i, n) => (i <= 1e-9 ? 1 / Math.max(1, n) : (i * (1 + i) ** n) / ((1 + i) ** n - 1));   // хөрөнгө оруулалтын нөхөн төлөлтийн коэффициент
const MN = ["1-р", "2-р", "3-р", "4-р", "5-р", "6-р", "7-р", "8-р", "9-р", "10-р", "11-р", "12-р"];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const hhmm = (h) => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), m = Math.floor((h - H) * 60); return `${String(H).padStart(2, "0")}:${String(m).padStart(2, "0")}`; };
const mln = (v) => nf(v / 1e6, Math.abs(v) >= 1e9 ? 0 : 1);   // ₮ → сая ₮
// чиглэлтэй урсгалын импульс (зам дагуу): {mesh, set(on, speed, hex?), tick(dt)}; speed < 0 — эсрэг чиглэл
function flow(X, pts, n = 20, r = 0.06, hex = "#fde047") {
  const V = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, mt = basic(X, { c: hex, op: 0.95, add: true }), im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), mt, n);
  im.renderOrder = 5; const m4 = new T.Matrix4(), v = new T.Vector3(); let ph = 0, on = false, sp = 1, hc = hex, vis = true;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const P = { mesh: im, set(o, s = 1, hx) { on = !!o && Math.abs(s) > 1e-3; sp = s; if (hx && hx !== hc) { hc = hx; mt.color.copy(X.col(hx)); } },
    tick(dt) {
      if (!on) { if (vis) { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; vis = false; } return; }
      vis = true; ph = (((ph + dt * sp) % 1) + 1) % 1;
      for (let i = 0; i < n; i++) { const p = at(((i / n + ph) % 1) * tot); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  P.tick(0); return P;
}
// PV модулийн нүүрний текстур (эсүүд, шугамууд) — нэг удаа зурна
function pvTex(X, o = {}) {
  const [cv, c] = canvas(256, 160), nx = o.nx || 12, ny = o.ny || 6;
  c.fillStyle = "#cbd5e1"; c.fillRect(0, 0, 256, 160); c.fillStyle = o.bg || "#0f2a5c"; c.fillRect(4, 4, 248, 152);
  const cw = 248 / nx, chh = 152 / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { c.fillStyle = (i + j) % 2 ? "#1d3f86" : "#1a3a7c"; c.fillRect(5 + i * cw, 5 + j * chh, cw - 2, chh - 2); c.fillStyle = "rgba(226,232,240,.55)"; c.fillRect(5 + i * cw, 5 + j * chh + chh * 0.48, cw - 2, 1.2); }
  c.fillStyle = "rgba(255,255,255,.08)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(140, 0); c.lineTo(40, 160); c.lineTo(0, 160); c.fill();
  return ctex(cv);
}
// налуу ширээн дээрх PV модулийн эгнээ: {g, panels[], top} — нүүр +z (урагш) ба дээш
function pvRow(X, n, tex, o = {}) {
  const g = new T.Group(), w = o.w || 0.9, d = o.d || 0.55, rows = o.rows || 2, tilt = o.tilt ?? 0.62, y = o.y ?? 0.5;
  const table = new T.Group(); table.position.set(0, y, 0); table.rotation.x = tilt; g.add(table);
  const fm = X.mat("#94a3b8", { m: 0.7, r: 0.35 }), tm = new T.MeshStandardMaterial({ map: tex, roughness: 0.22, metalness: 0.35 });
  const fg = new T.BoxGeometry(w * 0.98, 0.03, d * 0.98), pg = new T.PlaneGeometry(w * 0.96, d * 0.96), panels = [];
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w, z = (r - (rows - 1) / 2) * d;
    const f = new T.Mesh(fg, fm); f.position.set(x, 0, z); table.add(f);
    const p = new T.Mesh(pg, tm); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.017, z); table.add(p); panels.push(p);
  }
  const L = n * w, hb = Math.sin(tilt) * d * rows / 2;
  [-0.45, 0, 0.45].forEach((k) => { const xx = k * L * 0.9; [[-1, y + hb], [1, y - hb]].forEach(([s, hh]) => { const leg = X.cyl(0.03, 0.03, Math.max(0.05, hh), "#64748b", { m: 0.6, seg: 8 }); leg.position.set(xx, 0, s * Math.cos(tilt) * d * rows / 2 * 0.85); g.add(leg); }); });
  return { g, panels, table, L };
}
// салхин турбин (нүүр +z): {g, rotor, nac, blades[]}
function windTurbine(X, H = 5, Rr = 1.7, o = {}) {
  const g = new T.Group(), wm = X.mat(o.c || "#f1f5f9", { r: 0.45, m: 0.1 });
  g.add(X.cyl(0.08, 0.15, H, wm, { seg: 18 }));
  const base = X.cyl(0.3, 0.34, 0.1, "#9ca3af", { seg: 18 }); g.add(base);
  const nac = new T.Group(); nac.position.y = H; g.add(nac);
  const body = X.rbox(0.34, 0.3, 0.8, 0.08, wm); body.position.set(0, -0.08, -0.1); nac.add(body);
  const rotor = new T.Group(); rotor.position.set(0, 0.07, 0.36); nac.add(rotor);
  const hub = X.sphere(0.14, wm, { seg: 16 }); hub.scale.z = 1.4; rotor.add(hub);
  const bg = new T.BoxGeometry(0.13, Rr, 0.03); bg.translate(0, Rr / 2 + 0.08, 0);
  const pos = bg.attributes.position; for (let i = 0; i < pos.count; i++) { const yy = pos.getY(i), k = 1 - 0.65 * clamp((yy - 0.08) / Rr, 0, 1); pos.setX(i, pos.getX(i) * k); } pos.needsUpdate = true; bg.computeVertexNormals();
  const blades = [0, 1, 2].map((i) => { const b = new T.Mesh(bg, wm); b.rotation.z = (i * TAU) / 3; rotor.add(b); return b; });
  return { g, rotor, nac, blades, H };
}
// утаа / уур (instanced): {mesh, set(rate 0..1, hex?), tick(dt)}
function puffs(X, at, n = 26, o = {}) {
  const mt = new T.MeshBasicMaterial({ color: X.col(o.c || "#6b7280"), transparent: true, opacity: o.op ?? 0.35, depthWrite: false, toneMapped: false });
  const im = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), mt, n); im.renderOrder = 6; const m4 = new T.Matrix4(), r = rng(o.seed || 5);
  const P = Array.from({ length: n }, (_, i) => ({ t: i / n * 2.5, x: 0, z: 0, s: 0 })); let rate = 0;
  return { mesh: im, set(v, hex) { rate = clamp(v, 0, 1); if (hex) mt.color.copy(X.col(hex)); },
    tick(dt) { const life = o.life || 2.5;
      P.forEach((p, i) => { p.t += dt; if (p.t > life) { if (r() < rate) { p.t = 0; p.x = (r() - 0.5) * 0.08; p.z = (r() - 0.5) * 0.08; } else p.t = life + 1; }
        if (p.t > life) m4.makeScale(0, 0, 0); else { const k = p.t / life, s = (o.size || 0.12) * (0.4 + 1.6 * k); m4.makeScale(s, s, s); m4.setPosition(at[0] + p.x + k * (o.drift || 0.5), at[1] + k * (o.rise || 1.6), at[2] + p.z); }
        im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; } };
}
// гэр (ачааллын бүлэг) — цонхны гэрэл: {g, win}
function ger(X, s = 1, winM) {
  const g = new T.Group(); g.add(X.cyl(0.55 * s, 0.55 * s, 0.42 * s, "#f8fafc", { r: 0.8, seg: 24 }));
  const roof = new T.Mesh(new T.ConeGeometry(0.6 * s, 0.32 * s, 24), X.mat("#e2e8f0", { r: 0.85 })); roof.position.y = 0.58 * s; g.add(roof);
  const crown = X.cyl(0.1 * s, 0.1 * s, 0.05 * s, "#ea580c", { seg: 14 }); crown.position.y = 0.72 * s; g.add(crown);
  const door = X.box(0.2 * s, 0.3 * s, 0.03, "#ea580c"); door.position.set(0, 0, 0.55 * s); g.add(door);
  const win = new T.Mesh(new T.PlaneGeometry(0.16 * s, 0.1 * s), winM); win.position.set(0.32 * s, 0.24 * s, 0.45 * s); win.rotation.y = 0.6; g.add(win);
  const ring = X.cyl(0.56 * s, 0.56 * s, 0.04 * s, "#b45309", { seg: 24 }); ring.position.y = 0.3 * s; g.add(ring);
  return { g, win };
}
// 10 кВ-ын тулгуур (хөндлөвч, тусгаарлагч)
function pole(X, h = 3.2) {
  const g = new T.Group(); g.add(X.cyl(0.07, 0.09, h, "#8b6b4a", { r: 0.9, seg: 12 }));
  const arm = X.box(1.2, 0.08, 0.08, "#475569", { m: 0.5 }); arm.position.y = h - 0.3; g.add(arm);
  [-0.5, 0, 0.5].forEach((x) => { const ins = X.cyl(0.04, 0.05, 0.16, "#7a4d33", { seg: 10 }); ins.position.set(x, h - 0.22, 0); g.add(ins); });
  return g;
}
// HMI толгой (гарчиг, төлөвийн тэмдэг, цаг)
function hmiHead(c, W, title, chipTxt, chipC, right) {
  c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 54); txt(c, title, 18, 28, { f: F(26, 800), c: "#e2e8f0" });
  let x = W - 18; if (right) { c.font = FM(24); const w = c.measureText(right).width; txt(c, right, W - 18, 28, { f: FM(24), c: "#93c5fd", a: "right" }); x -= w + 16; }
  if (chipTxt) { c.font = F(20, 800); const w = c.measureText(chipTxt).width + 20; chip(c, chipTxt, x - w, 28, chipC || "#16a34a", "#ffffff", 20); }
}
// тоон заалтын нүд (HMI)
function kv(c, x, y, k, v, col = "#e2e8f0", fs = 22) { txt(c, k, x, y, { f: F(fs * 0.78, 700), c: "#94a3b8" }); txt(c, v, x, y + fs * 1.05, { f: FM(fs * 1.1), c: col }); }

const ME = {};

/* ======================= ess — батерейн хуримтлуурын систем (BESS) ======================= */
// Химийн төрөл: OCV(s) = a + b·s + c·ln(s + 0.005) − d·ln(1.005 − s) (VRFB — Нернстийн тэгшитгэл), rf — 1C-д I²R алдагдлын хувь,
// N100 — 100 % DoD-д SOH 80 % хүртэлх цикл, kD — DoD-ийн зэрэг (N = N100·DoD^−kD), cal — 25 °C-д календарийн хуучрал %/жил^0.75
const CHEM = {
  lfp: { n: "LFP (LiFePO₄), 280 А·ц призм эс", Ah: 280, v0: 3.2, vmax: 3.65, vwarn: 3.6, vmin: 2.5, ns: 416, oc: [3.28, 0.05, 0.02, 0.03], rf: 0.02, ce: 0.998, N100: 6000, kD: 1.25, cal: 1.5, Tw: 45, Tmax: 55, cmax: 1, dens: 160, kg: 6.2, pump: 0 },
  nmc: { n: "NMC 622, 120 А·ц уут эс", Ah: 120, v0: 3.65, vmax: 4.2, vwarn: 4.15, vmin: 3.0, ns: 364, oc: [3.7, 0.4, 0.04, 0.008], rf: 0.017, ce: 0.996, N100: 3500, kD: 1.45, cal: 2.4, Tw: 42, Tmax: 50, cmax: 2, dens: 240, kg: 4.4, pump: 0 },
  vrfb: { n: "Ванадийн урсгалт батерей (VRFB)", Ah: 1000, v0: 1.4, vmax: 1.6, vwarn: 1.57, vmin: 1.1, ns: 700, nernst: 1.4, rf: 0.07, ce: 0.97, N100: 20000, kD: 0.15, cal: 0.3, Tw: 38, Tmax: 42, cmax: 0.5, dens: 25, kg: 40, pump: 0.025 },
};
function ocvC(c, s) {
  if (c.nernst) { const S = clamp(s, 0.02, 0.98); return c.nernst + 0.0514 * Math.log(S / (1 - S)) + 3 * Math.max(0, s - 0.98); }
  const [a, b, cc, d] = c.oc, S = clamp(s, 0.002, 1.15);
  return a + b * S + cc * Math.log(S + 0.005) - d * Math.log(Math.max(1.005 - S, 0.002)) + 4 * Math.max(0, S - 1);
}
const ESS_PROF = { ci: "Үйлдвэр/худалдааны фидер", res: "Орон сууцны фидер (оройн оргил)", ev: "Цахилгаан тээврийн цэнэглэх төв" };
const ESS_WIN = { "10-95": [0.1, 0.95], "0-100": [0.02, 1.0], "20-80": [0.2, 0.8] };
const zone3 = (h) => (h >= 17 && h < 22 ? 2 : h >= 6 && h < 17 ? 1 : 0);   // 3 бүсийн тариф: шөнө 22–06, өдөр 06–17, оргил 17–22
function essShape(kind, h) {
  const g = (m, s) => Math.exp(-(((h - m) / s) ** 2));
  if (kind === "res") return 0.36 + 0.2 * g(8, 1.5) + 0.64 * g(19.5, 2.0) + 0.1 * g(13, 3);
  if (kind === "ev") return 0.2 + 0.55 * g(8.5, 1.0) + 0.8 * g(18, 1.3) + 0.25 * g(13, 1.5);
  return 0.42 + 0.5 * (1 / (1 + Math.exp(-(h - 7.5) * 1.6)) - 1 / (1 + Math.exp(-(h - 18.5) * 1.4))) + 0.14 * g(11, 1.2) + 0.1 * g(19, 1.0);
}
const ESS_MAX = {}; for (const k of Object.keys(ESS_PROF)) { let m = 0; for (let i = 0; i < 960; i++) m = Math.max(m, essShape(k, i / 40)); ESS_MAX[k] = m; }

ME.ess = (X) => {
  const R = rng(7101), NZ = Array.from({ length: 97 }, () => R.g()), gT = gate(5), gH = gate(2.5);
  const ch = () => CHEM[X.p.chem] || CHEM.lfp, En = () => +X.p.E, Pn = () => +X.p.P, win = () => ESS_WIN[X.p.win] || ESS_WIN["10-95"];
  const Lpk = () => +X.p.Lpk, price = (h) => [+X.p.tn, +X.p.td, +X.p.tp][zone3(h)];
  const Lat = (h) => { const i = clamp(Math.floor(((h % 24) + 24) % 24 * 4), 0, 95); return Lpk() * essShape(X.p.prof, ((h % 24) + 24) % 24) / ESS_MAX[X.p.prof] * (1 + 0.025 * NZ[i]); };
  // ---- төлөв
  let run = false, tH = 0, soc = 0.5, Tc = 25, off = 0.005, trip = "", warn = "", eoc = "", alarms = [], hist = [], riso = 2000, gas = 0, supp = -1, flash = 0;
  let acc = null, plan0 = null, sweepD = null, ageD = null, cmpD = null, pLive = 0, auxLive = 0, dirty = true, cmpT = 0, phsL = 0.5, fwE = 0.5;
  const resetAcc = () => (acc = { ein: 0, eout: 0, aux: 0, c0: 0, c1: 0, pk0: 0, pk1: 0, edc: 0 });

  // ---- ашигт үйлийн гинжин хэлхээ: PCS η(x) = x/(x + p₀ + k·x²), трансформатор, эсийн I²R
  function eff(a, s, T) {
    const c = ch(), x = clamp(a / Pn(), 0, 1.2), C = a / En();
    const ep = x > 1e-4 ? x / (x + 0.004 + 0.012 * x * x) : 0, et = x > 1e-4 ? x / (x + 0.0012 + 0.008 * x * x) : 0;
    const lr = clamp(c.rf * C * (c.v0 / Math.max(0.5, ocvC(c, s))) * (1 + 0.02 * Math.max(0, 25 - T)), 0, 0.3);
    return { ep, et, lr, ac: ep * et };
  }
  // нэг алхам: p — AC чадал (МВт, + ялгаралт), буцаах: бодит p, ΔSOC, эс дэх дулаан q (МВт), химийн чадал pc
  function stepB(p, s, T, dt, lo, hi) {
    const c = ch(), E = En(), a = Math.abs(p); if (a < 1e-6) return { p: 0, ds: 0, q: 0, pc: 0, e: null };
    const e = eff(a, s, T); let pc = p > 0 ? a / Math.max(0.3, e.ac * (1 - e.lr)) : -a * e.ac * (1 - e.lr) * c.ce;
    let ds = (-pc * dt) / E, k = 1;
    if (ds < 0 && s + ds < lo) k = clamp((s - lo) / -ds, 0, 1); if (ds > 0 && s + ds > hi) k = clamp((hi - s) / ds, 0, 1);
    p *= k; pc *= k; ds *= k;
    return { p, ds, q: Math.abs(pc) * e.lr, pc, e };
  }
  const auxP = (q, T, pAbs, hvacOk = true) => { // МВт: суурь (BMS, гэрэлтүүлэг, хяналт) + HVAC (COP 3) + VRFB-ийн насос
    const E = En(), Ta = +X.p.Ta, base = E * 0.0011, hv = hvacOk ? (Math.max(0, q * 1000 + 0.12 * E * (Ta - 25)) / 3 + 0.06 * E * Math.max(0, 15 - Ta) / 1.0) / 1000 : 0;
    return base + hv + ch().pump * pAbs;
  };
  // ---- удирдлагын хууль (BTM: сүлжээ рүү экспортгүй)
  function ctl(h, s, L, lo, hi, pm) {
    const st = X.p.strat, z = zone3(((h % 24) + 24) % 24), thr = (+X.p.thr / 100) * Lpk(); let p = 0;
    if (st === "arb") { if (z === 2) p = pm; else if (z === 0) p = -pm; }
    else if (st === "peak") { if (L > thr) p = Math.min(pm, L - thr); else if (L < thr * 0.97 && z !== 2) p = -Math.min(pm, thr * 0.97 - L) * (z === 0 ? 1 : 0.5); }
    else { if (z === 2) p = pm; else if (L > thr) p = Math.min(pm, L - thr); else if (z === 0) p = -Math.min(pm, Math.max(0, thr * 0.97 - L)); }
    p = Math.min(p, L * 0.98);
    if (p > 0 && s <= lo + 1e-4) p = 0; if (p < 0 && s >= hi - 1e-4) p = 0;
    return p;
  }
  // ---- 24 цагийн төлөвлөгөө (идеал нөхцөл, T = 25 °C, 15 мин алхам; 2 дахь өдрийг тогтворжсон гэж авна)
  function plan() {
    const [lo, hi] = win(), dt = 0.25, out = { L: [], G: [], P: [], S: [], pr: [] }; let s = lo, ein = 0, eout = 0, aux = 0, edc = 0, c0 = 0, c1 = 0, socA = 0;
    for (let d = 0; d < 2; d++) for (let i = 0; i < 96; i++) {
      const h = i * dt, L = Lat(h), p0 = ctl(h, s, L, lo, hi, Pn()), r = stepB(p0, s, 25, dt, lo, hi), ax = auxP(r.q, 25, Math.abs(r.p)), G = L - r.p + ax;
      s += r.ds; if (d === 1) { out.L.push(L); out.G.push(G); out.P.push(r.p); out.S.push(s); out.pr.push(price(h));
        if (r.p < 0) ein += -r.p * dt; else eout += r.p * dt; aux += ax * dt; if (r.pc > 0) edc += r.pc * dt; c0 += L * dt * price(h) * 1000; c1 += G * dt * price(h) * 1000; socA += s / 96; }
    }
    const pk0 = Math.max(...out.L), pk1 = Math.max(...out.G), dem = (pk0 - pk1) * 1000 * +X.p.dem, sav = (c0 - c1) * 365 + dem * 12;
    const efc = edc / Math.max(1e-6, En() * (hi - lo)), capex = En() * 1000 * +X.p.cE * 1000, om = 0.015 * capex;
    const lcos = eout > 0 ? (capex * crf(0.08, 15) + om + ein * 1000 * +X.p.tn * 365) / (eout * 1000 * 365) : Infinity;
    return Object.assign(out, { ein, eout, aux, edc, c0, c1, pk0, pk1, dem, sav, efc, socA, capex, lcos, pb: sav > 0 ? capex / (sav - om) : Infinity, rte: ein > 0 ? eout / (ein + aux) : 0 });
  }
  // ---- бүрэн циклийн туршилт: c — C-rate (PCS-ийн чадлаар хязгаарлагдана)
  function cycleTest(cr, T = 25) {
    const [lo, hi] = win(), E = En(), p = Math.min(cr * E, Pn() * 1.0); let s = lo, ein = 0, eout = 0, aux = 0, tch = 0, tdis = 0, qh = 0, edcIn = 0, edcOut = 0, guard = 0;
    const dt = Math.max(0.005, (hi - lo) / Math.max(0.05, p / E) / 120);
    while (s < hi - 1e-6 && guard++ < 4000) { const r = stepB(-p, s, T, dt, lo, hi); if (Math.abs(r.ds) < 1e-9) break; s += r.ds; ein += -r.p * dt; edcIn += -r.pc * dt; const ax = auxP(r.q, T, -r.p); aux += ax * dt; qh += r.q * dt; tch += dt; }
    guard = 0; while (s > lo + 1e-6 && guard++ < 4000) { const r = stepB(p, s, T, dt, lo, hi); if (Math.abs(r.ds) < 1e-9) break; s += r.ds; eout += r.p * dt; edcOut += r.pc * dt; const ax = auxP(r.q, T, r.p); aux += ax * dt; qh += r.q * dt; tdis += dt; }
    const etaDC = edcIn > 0 ? edcOut / edcIn : 0, rteAC = ein > 0 ? eout / ein : 0;
    return { c: p / E, p, ein, eout, aux, tch, tdis, etaDC, etaPT: Math.sqrt(Math.max(0, rteAC / Math.max(1e-6, etaDC))), rteAC, rte: ein + aux > 0 ? eout / (ein + aux) : 0, qh };
  }
  // ---- хуучралын төсөөлөл: календарийн (Аррениус, t^0.75) + циклийн (Вёлер, DoD^kD)
  function aging(pl) {
    const c = ch(), [lo, hi] = win(), dod = hi - lo, T = X.p.flt === "hvac" ? Math.max(25, +X.p.Ta + 8) : 25 + 2 * pl.efc, kT = 2 ** ((T - 25) / 10);
    const cr = Pn() / En(), kc = 1 + 0.4 * Math.max(0, cr - 0.5), perCyc = (0.2 * dod ** c.kD) / c.N100 * kc * Math.max(1, kT), cyc = pl.efc * 365;
    const kS = 1 + 0.8 * (pl.socA - 0.5), cal = [], cy = [], soh = []; let eol = Infinity;
    for (let y = 0; y <= 20; y += 0.25) { const lc = (c.cal / 100) * kT * kS * y ** 0.75, lk = perCyc * cyc * y, sh = 1 - lc - lk; if (y % 1 === 0) { cal.push([y, (1 - lc) * 100]); cy.push([y, (1 - lk) * 100]); soh.push([y, sh * 100]); } if (sh <= 0.8 && !Number.isFinite(eol)) eol = y; }
    return { cal, cy, soh, eol, T, cyc, dod, perCyc };
  }
  // ---- технологийн харьцуулалт (ижил P, E, өдөрт 1 цикл)
  function compare() {
    const E = En(), P = Pn(), c = ch(), ct = cycleTest(P / E), pl = plan_(), ag = aging(pl), usd = 3450, Hh = 300;
    const life = (n) => Math.min(25, n);
    const rows = [
      { n: `BESS — ${c.n.split(",")[0]}`, rte: ct.rte, resp: "50–200 мс", dur: `${nf(E / P, 1)} ц`, cyc: `${nf(c.N100 * 0.8 ** -c.kD, 0)} @80 % DoD`, sd: "0.05–0.1 %/өдөр", cE: +X.p.cE * 1000 * E * 1000, cP: 0, life: life(Number.isFinite(ag.eol) ? ag.eol : 25), om: 0.015, note: `${nf((E * 1000) / c.dens * 1.6, 0)} т эс` },
      { n: "PHS — усан хуримтлуур (H = 300 м)", rte: 0.92 * 0.91 * 0.97 * 0.97 * 0.995, resp: "1–3 мин (хувьсах хурдтай < 30 с)", dur: "6–24 ц", cyc: "> 20 000 (50–80 жил)", sd: "≈ 0 (ууршилт)", cE: 60 * usd * E * 1000, cP: 1900 * usd * P * 1000, life: 50, om: 0.01, note: `V = ${nf((E * 3.6e9) / (1000 * 9.81 * Hh * 0.9), 0)} м³ ус` },
      { n: "Flywheel — нисдэг дугуй (25 кВт·ц/нэгж)", rte: 0.86 * Math.max(0.2, 1 - 0.04 * (E / P) * 0.5), resp: "< 10 мс", dur: "0.25 ц (15 мин)", cyc: "> 100 000", sd: "≈ 4–5 %/ц (вакуум, соронзон тулгуур)", cE: 3500 * usd * E * 1000, cP: 300 * usd * P * 1000, life: 20, om: 0.02, note: `${nf((E * 1000) / 25, 0)} нэгж` },
    ];
    rows.forEach((r) => { const cap = r.cE + r.cP, eout = E * 1000 * 0.9 * 365; r.cap = cap; r.lcos = (cap * crf(0.08, r.life) + r.om * cap + (eout / Math.max(0.2, r.rte)) * +X.p.tn) / eout; });
    return rows;
  }
  let PL = null; const plan_ = () => PL || (PL = plan());

  /* ---------------------- 3D: BESS контейнер, PCS, трансформатор, HMI ---------------------- */
  const pad = X.box(15.6, 0.05, 6.6, "#a8a29e", { r: 0.95 }); X.add(pad, 0, 0, 0);
  const CL = 6.4, CH = 2.4, CD = 2.3, cx = -4.2, cz = -0.9, wm = own(X, "#eef2f5", { r: 0.55, m: 0.2 });
  const cont = new T.Group(); X.add(cont, cx, 0.05, cz);
  [[CL, 0.12, CD, 0, 0, 0], [CL + 0.1, 0.1, CD + 0.1, 0, CH, 0], [CL, CH, 0.06, 0, 0, -CD / 2], [0.06, CH, CD, -CL / 2, 0, 0], [0.06, CH, CD, CL / 2, 0, 0], [CL, 0.22, 0.08, 0, CH - 0.22, CD / 2]].forEach(([w, h, d, x, y, z]) => { const b = X.box(w, h, d, wm); b.position.set(x, y, z); cont.add(b); });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const p = X.box(0.14, CH + 0.1, 0.14, "#64748b", { m: 0.4 }); p.position.set(a * (CL / 2 - 0.04), 0, b * (CD / 2 - 0.04)); cont.add(p); });
  const stripe = X.box(CL + 0.02, 0.12, 0.02, "#16a34a"); stripe.position.set(0, CH - 0.42, -CD / 2 - 0.03); cont.add(stripe);
  X.tag(cont.children[2], "20 футын BESS контейнер (IP54, хананд дулаалгатай, EN 13501 галд тэсвэртэй)");
  // хажуугийн хаалганууд (3 хос) — нээлттэй
  const doors = []; for (let b = 0; b < 3; b++) { const bx = -CL / 2 + (CL / 3) * (b + 0.5), dw = CL / 6 - 0.03;
    [-1, 1].forEach((s) => { const hg = new T.Group(); hg.position.set(bx + s * (CL / 6), 0.12, CD / 2); cont.add(hg); const lf = X.box(dw, CH - 0.36, 0.05, wm); lf.position.set(-s * dw / 2, 0, 0.025); hg.add(lf); const hd = X.box(0.04, 0.24, 0.05, "#475569"); hd.position.set(-s * (dw - 0.1), 1.0, 0.07); hg.add(hd); hg.rotation.y = s * 1.75; doors.push(hg); }); }
  // тавиурууд (6), модулиуд, SOC-ийн гэрэлт зурвас, тавиурын BMS (BCU)
  const rackM = own(X, "#334155", { r: 0.5, m: 0.3 }), modM = own(X, "#cbd5e1", { r: 0.5, m: 0.2 }), modG = new T.BoxGeometry(0.66, 0.19, 0.04);
  const barM = own(X, "#22c55e", { e: "#22c55e", ei: 1.4 }), barG = new T.BoxGeometry(0.06, 1, 0.03); barG.translate(0, 0.5, 0);
  const racks = []; for (let i = 0; i < 6; i++) {
    const g = new T.Group(); g.position.set(-CL / 2 + 0.6 + i * ((CL - 1.2) / 5), 0.12, -CD / 2 + 0.5); cont.add(g);
    g.add(X.box(0.82, 2.0, 0.7, rackM)); for (let k = 0; k < 8; k++) { const m = new T.Mesh(modG, modM); m.position.set(-0.04, 0.16 + k * 0.22, 0.36); g.add(m); }
    const bar = new T.Mesh(barG, barM); bar.position.set(0.37, 0.16, 0.37); bar.scale.y = 1.7 * 0.5; g.add(bar);
    const bcu = lamp(X, "#22c55e", 0.04); bcu.g.position.set(0.3, 1.92, 0.36); g.add(bcu.g); X.tag(g.children[0], `Тавиур ${i + 1}: 8 модуль × 52 эс (цуваа), тавиурын BMS (BCU), DC контактор, гал хамгаалагч`);
    racks.push({ g, bar, bcu });
  }
  const sup = X.cyl(0.12, 0.12, 0.8, "#dc2626", { m: 0.3, seg: 16 }); sup.position.set(CL / 2 - 0.3, 0.12, CD / 2 - 0.55); cont.add(sup); X.tag(sup, "Аэрозол/Novec 1230 гал унтраах систем (NFPA 855, UL 9540A)");
  const gasD = lamp(X, "#f59e0b", 0.05); gasD.g.position.set(CL / 2 - 0.08, 1.9, 0); gasD.g.rotation.y = -Math.PI / 2; cont.add(gasD.g);
  const beacon = lamp(X, "#ef4444", 0.1, { ei: 2.4 }); beacon.g.rotation.x = -Math.PI / 2; beacon.g.position.set(CL / 2 - 0.3, CH + 0.1, CD / 2 - 0.3); cont.add(beacon.g);
  const fog = puffs(X, [0, 0.4, 0], 30, { c: "#f8fafc", op: 0.45, size: 0.25, rise: 1.6, drift: 1.8, life: 3 }); fog.mesh.position.set(-0.9, 0, 0); cont.add(fog.mesh);
  // дээврийн HVAC (2) — сэнс эргэнэ
  const fans = [-1.6, 1.6].map((x) => { const u = X.rbox(1.1, 0.42, 0.9, 0.05, "#d1d5db", { r: 0.5 }); u.position.set(x, CH + 0.1, -0.2); cont.add(u); X.tag(u, "HVAC (дээврийн агааржуулагч, COP ≈ 3): эсийн температурыг 25 ± 3 °C-д барина");
    const f = new T.Group(); f.position.set(x, CH + 0.54, -0.2); cont.add(f); for (let k = 0; k < 4; k++) { const b = X.box(0.08, 0.02, 0.34, "#334155"); b.rotation.y = (k * Math.PI) / 2; b.position.set(0, 0, 0); b.geometry.translate(0, 0, 0.17); f.add(b); }
    const ring = new T.Mesh(new T.TorusGeometry(0.36, 0.025, 6, 24), X.mat("#475569")); ring.rotation.x = Math.PI / 2; f.add(ring); return f; });
  const cscr = X.screen(2.2, 0.2, { px: 512, bg: "#0b1220", fg: "#86efac" }); cscr.mesh.position.set(0, CH - 0.11, CD / 2 + 0.045); cont.add(cscr.mesh);
  // PCS (хоёр чиглэлт инвертер) ба трансформатор
  const pcs = cabinet(X, 1.8, 2.1, 0.9, "#e5e7eb", { doors: 2 }); X.add(pcs, 0.3, 0.05, -1.6); X.tag(pcs, "PCS — хоёр чиглэлт 3 фазын инвертер (1500 В DC / 690 В AC), сүлжээг дагагч/бүрдүүлэгч горим");
  const pscr = X.screen(0.9, 0.5, { px: 320, bg: "#04110c" }); pscr.mesh.position.set(0.3, 1.45, -1.13); X.g.add(pscr.mesh);
  const pfan = new T.Group(); pfan.position.set(0.3, 2.2, -1.6); X.g.add(pfan); for (let k = 0; k < 3; k++) { const b = X.box(0.06, 0.02, 0.3, "#1f2937"); b.geometry.translate(0, 0, 0.15); b.rotation.y = (k * TAU) / 3; pfan.add(b); }
  const xf = xfmrModel(X, { w: 1.5, h: 1.4, d: 0.9, plate: "0.69/10 кВ · 2.5 МВА", hvH: 0.6 }); xf.g.scale.setScalar(0.7); X.add(xf.g, 2.7, 0.05, -1.7); X.tag(xf.tank, "Өсгөх трансформатор 0.69/10 кВ (Dyn11)");
  const pl = pole(X, 3.4); X.add(pl, 4.4, 0, -2.6); X.tag(pl.children[0], "10 кВ-ын түгээх шугам (сүлжээний холболтын цэг, PCC)");
  const cabPts = [[cx + CL / 2 - 0.2, 0.25, cz - 0.4], [-0.9, 0.12, -0.9], [-0.3, 0.12, -1.1], [0.3, 0.5, -1.12], [1.5, 0.12, -1.0], [2.5, 0.3, -1.25], [2.7, 1.4, -1.7], [3.7, 2.4, -2.3], [4.4, 3.2, -2.6]];
  X.g.add(X.tube(cabPts.slice(0, 6), 0.05, "#111827", { seg: 60 })); X.g.add(X.tube(cabPts.slice(6), 0.025, "#334155", { seg: 30 }));
  const fl = flow(X, cabPts, 26, 0.065); X.g.add(fl.mesh);
  // HMI самбар
  const hmi = board(X, 3.9, 2.4, { y: 0.9, px: 1024, bg: "#0b1220" }); X.add(hmi.g, 5.75, 0, -2.0); X.tag(hmi.scr.mesh, "EMS/SCADA HMI: SOC, чадал, эсийн хүчдэл, температур, тусгаарлалт, дохиолол");
  // харьцуулах загварууд: PHS (дээд/доод усан сан) ба flywheel
  const phs = new T.Group(); X.add(phs, 5.9, 0.05, 1.7);
  const hill = X.box(1.6, 0.9, 1.1, "#a3a380", { r: 0.95 }); hill.position.set(0.7, 0, -0.2); phs.add(hill);
  const basin = (x, y, z, w, d) => [[w, 0.26, 0.05, 0, -d / 2], [w, 0.26, 0.05, 0, d / 2], [0.05, 0.26, d, -w / 2, 0], [0.05, 0.26, d, w / 2, 0], [w, 0.03, d, 0, 0]].forEach(([a, b, cc, dx, dz]) => { const m = X.box(a, b, cc, "#78716c", { r: 0.9 }); m.position.set(x + dx, y, z + dz); phs.add(m); });
  basin(0.7, 0.9, -0.2, 1.2, 0.8); basin(-1.0, 0, 0.35, 1.3, 0.8);
  const wM = own(X, "#3b82f6", { r: 0.15, m: 0.1, op: 0.85 }), wUp = X.box(1.14, 1, 0.74, wM), wLo = X.box(1.24, 1, 0.74, wM);
  wUp.position.set(0.7, 0.93, -0.2); wLo.position.set(-1.0, 0.03, 0.35); phs.add(wUp, wLo);
  phs.add(X.tube([[0.2, 0.95, -0.1], [-0.2, 0.55, 0.05], [-0.4, 0.18, 0.2]], 0.05, "#475569", { seg: 20 }));
  const ph = X.box(0.34, 0.3, 0.3, "#e5e7eb"); ph.position.set(-0.45, 0.0, 0.25); phs.add(ph); X.tag(ph, "Усан хуримтлуур станц (PHS): насос-турбин, урвуу Francis (η_RT ≈ 75–80 %)");
  const lblPhs = X.label("", [5.9, 1.6, 1.7]);
  const fw = new T.Group(); X.add(fw, 3.2, 0.05, 1.7);
  fw.add(X.cyl(0.42, 0.45, 0.12, "#475569", { seg: 24 }));
  const fwCase = X.cyl(0.4, 0.4, 0.9, own(X, "#cbd5e1", { op: 0.35, r: 0.2 }), { seg: 28 }); fwCase.position.y = 0.12; fwCase.renderOrder = 2; fw.add(fwCase); X.tag(fwCase, "Flywheel: вакуум хайрцаг, нүүрстөрөгч ширхэгт ротор, соронзон тулгуур (E = ½·I·ω²)");
  const rot = new T.Group(); rot.position.y = 0.55; fw.add(rot); const disk = X.cyl(0.33, 0.33, 0.22, "#1f2937", { m: 0.6, seg: 28 }); disk.position.y = -0.11; rot.add(disk);
  const mark = X.box(0.08, 0.235, 0.32, "#f59e0b"); mark.position.set(0, -0.117, 0.15); rot.add(mark);
  const lblFw = X.label("", [3.2, 1.3, 1.7]);
  const lblC = X.label("", [cx, 3.2, cz]), lblP = X.label("", [0.3, 2.65, -1.6]), lblX = X.label("", [2.7, 2.2, -1.7]);

  /* ---------------------- HMI зураг ---------------------- */
  function drawHMI() {
    const c = ch(), st = trip ? ["ТАСАРСАН", "#dc2626"] : warn ? ["АНХААРУУЛГА", "#f59e0b"] : eoc ? ["ЦЭНЭГ ДУУССАН", "#0891b2"] : ["ХЭВИЙН", "#16a34a"];
    hmi.scr.set((g, W, H) => {
      hmiHead(g, W, `BESS ${nf(En(), 1)} МВт·ц / ${nf(Pn(), 2)} МВт · ${c.n.split(",")[0]}`, st[0], st[1], `${hhmm(tH)} · өдөр ${Math.floor(tH / 24) + 1}`);
      const V = ocvC(c, soc), cols = [["SOC", nf(soc * 100, 1) + " %", soc < win()[0] + 0.03 || soc > 0.99 ? "#fbbf24" : "#86efac"], ["P (AC)", (pLive >= 0 ? "+" : "") + nf(pLive, 2) + " МВт", pLive > 0.01 ? "#fca5a5" : pLive < -0.01 ? "#93c5fd" : "#e2e8f0"],
        ["U (DC)", nf(V * c.ns, 0) + " В", "#e2e8f0"], ["T эс", nf(Tc, 1) + " °C", Tc > c.Tw ? "#f87171" : "#e2e8f0"], ["U эс max/min", `${nf(cellV(1), 3)}/${nf(cellV(-1), 3)}`, cellV(1) > c.vwarn ? "#f87171" : "#e2e8f0"],
        ["R_iso", riso >= 1000 ? nf(riso / 1000, 2) + " МОм" : nf(riso, 0) + " кОм", riso < isoW() ? "#f87171" : "#e2e8f0"], ["Хий (H₂/CO)", nf(gas, 0) + " ppm", gas > 30 ? "#f87171" : "#e2e8f0"], ["Aux", nf(auxLive * 1000, 0) + " кВт", "#e2e8f0"]];
      cols.forEach(([k, v, cc], i) => kv(g, 22 + (i % 2) * 190, 78 + Math.floor(i / 2) * 78, k, v, cc, 24));
      const pts = (f) => hist.map((r) => [r[0] - Math.max(0, Math.floor(tH / 24)) * 24, f(r)]).filter((p) => p[0] >= 0);
      const Ps = plan_();
      gplot(g, 400, 64, W - 410, (H - 120) * 0.56, [{ pts: stair(Ps.L, 0.25), c: "#64748b", w: 2, dash: [6, 5] }, { pts: pts((r) => r[2]), c: "#f8fafc", w: 3 }, { pts: pts((r) => r[3]), c: "#f472b6", w: 3 }],
        { xr: [0, 24], dark: true, fs: 17, xt: [0, 6, 12, 18, 24], yl: "МВт", lines: [{ y: (+X.p.thr / 100) * Lpk(), c: "#f59e0b", n: "оргилын босго" }, { x: tH % 24, c: "#38bdf8" }] });
      gplot(g, 400, 64 + (H - 120) * 0.56, W - 410, (H - 120) * 0.44, [{ pts: pts((r) => r[4] * 100), c: "#4ade80", w: 3 }, { pts: pts((r) => r[5]), c: "#fbbf24", w: 2 }], { xr: [0, 24], yr: [0, 100], dark: true, fs: 17, xt: [0, 6, 12, 18, 24], yl: "SOC %, T °C", lines: [{ y: win()[0] * 100, c: "#64748b" }, { y: win()[1] * 100, c: "#64748b" }] });
      txt(g, "— ачаалал (төлөв.)   — сүлжээ (BESS-тэй)   — батерей P   — SOC   — T", 400 + 60, H - 46, { f: F(16, 700), c: "#94a3b8" });
      const al = alarms.slice(-3).reverse(); g.fillStyle = "#111827"; g.fillRect(0, H - 30 - 26 * Math.max(1, al.length) - 8, 392, 26 * Math.max(1, al.length) + 38);
      if (!al.length) txt(g, "Дохиолол байхгүй", 18, H - 40, { f: F(18, 700), c: "#64748b" });
      al.forEach((a, i) => txt(g, `${a[0]} ${a[1]}`, 14, H - 40 - i * 26, { f: F(17, 700), c: a[2] || "#fca5a5" }));
    });
  }
  const isoW = () => (100 * ocvC(ch(), 0.5) * ch().ns) / 1000, isoT = () => (50 * ocvC(ch(), 0.5) * ch().ns) / 1000; // кОм: 100 Ом/В анхааруулга, 50 Ом/В тасралт (IEC 61557-8)
  function cellV(sg) { const c = ch(), C = pLive / En(), ir = c.rf * C * c.v0; return ocvC(c, soc + (sg * off) / 2) - ir; }
  const badS = () => X.p.flt === "ovc" || X.p.flt === "ovc2", measVmax = () => cellV(1) - (badS() ? 0.35 : 0);
  function alarm(m, col) { alarms.push([hhmm(tH), m, col]); if (alarms.length > 30) alarms.shift(); }
  function doTrip(m) { if (trip) return; trip = m; alarm("TRIP: " + m, "#f87171"); X.note("BMS/хамгаалалт: " + m + " — DC контактор нээгдэж PCS зогслоо.", true); X.row([`TRIP ${hhmm(tH)}`, nf(pLive / En(), 2), "—", "—", "—", "—", "—", "—", m]); X.step(6); }

  /* ---------------------- график ---------------------- */
  function setChart() {
    X.bars(null);
    const gv = X.p.gv, P = plan_();
    if (gv === "soc") { X.chartCfg({ x: "Цаг", y: "SOC, % · T, °C", type: "line", series: [{ n: "SOC (бодит ажиллагаа)", c: "#16a34a" }, { n: "SOC (төлөвлөгөө)", c: "#86efac" }, { n: "T эс", c: "#f59e0b" }], xr: [0, 24], yr: [0, 100], lines: [{ y: win()[0] * 100, n: "SOC min", c: "#64748b" }, { y: win()[1] * 100, n: "SOC max", c: "#64748b" }] });
      const d0 = Math.floor(tH / 24) * 24; X.plotSet(0, hist.filter((r) => r[0] >= d0).map((r) => [r[0] - d0, r[4] * 100])); X.plotSet(1, P.S.map((s, i) => [i * 0.25 + 0.25, s * 100])); X.plotSet(2, hist.filter((r) => r[0] >= d0).map((r) => [r[0] - d0, r[5]])); }
    else if (gv === "ocv") { const c = ch(), C = Pn() / En(), ir = c.rf * C * c.v0, a = [], b = [], o = []; for (let s = 0.02; s <= 1.0001; s += 0.02) { o.push([s * 100, ocvC(c, s)]); a.push([s * 100, ocvC(c, s) + ir]); b.push([s * 100, ocvC(c, s) - ir]); }
      X.chartCfg({ x: "SOC, %", y: "Эсийн хүчдэл, В", type: "line", series: [{ n: "OCV", c: "#334155" }, { n: `Цэнэглэх (${nf(C, 2)}C)`, c: "#2563eb" }, { n: `Ялгаруулах (${nf(C, 2)}C)`, c: "#dc2626" }], xr: [0, 100], yr: [c.vmin, c.vmax + 0.1], lines: [{ y: c.vmax, n: "U_max (BMS)", c: "#dc2626" }, { y: c.vwarn, n: "анхааруулга", c: "#f59e0b" }] });
      X.plotSet(0, o); X.plotSet(1, a); X.plotSet(2, b); }
    else if (gv === "rte" && sweepD) { X.chartCfg({ x: "C-rate, 1/ц", y: "Ашигт үйл, %", type: "line", series: [{ n: "η_DC (эс)", c: "#16a34a" }, { n: "RTE_AC (PCS+Тр)", c: "#2563eb" }, { n: "RTE систем (aux-тай)", c: "#dc2626" }], xr: [0, sweepD[sweepD.length - 1].c * 1.05], yr: null, lines: [] });
      X.plotSet(0, sweepD.map((r) => [r.c, r.etaDC * 100])); X.plotSet(1, sweepD.map((r) => [r.c, r.rteAC * 100])); X.plotSet(2, sweepD.map((r) => [r.c, r.rte * 100])); }
    else if (gv === "age" && ageD) { X.chartCfg({ x: "Жил", y: "SOH, %", type: "line", series: [{ n: "Календарийн", c: "#f59e0b" }, { n: "Циклийн", c: "#7c3aed" }, { n: "Нийт SOH", c: "#dc2626" }], xr: [0, 20], yr: [50, 101], lines: [{ y: 80, n: "EOL 80 %", c: "#111827" }] });
      X.plotSet(0, ageD.cal); X.plotSet(1, ageD.cy); X.plotSet(2, ageD.soh); }
    else if (gv === "cmp" && cmpD) { X.chartCfg({ x: "", y: "LCOS, ₮/кВт·ц", type: "bar", series: [], lines: [], xr: null, yr: null }); X.bars(cmpD.map((r, i) => [r.n.split("—")[0].trim(), +r.lcos.toFixed(0), ["#16a34a", "#2563eb", "#f59e0b"][i]])); }
    else { X.chartCfg({ x: "Цаг", y: "Чадал, МВт", type: "line", series: [{ n: "Ачаалал", c: "#64748b" }, { n: "Сүлжээ (BESS-тэй, төлөвлөгөө)", c: "#2563eb" }, { n: "Батерей P (+ ялгаралт)", c: "#db2777" }, { n: "Сүлжээ (бодит ажиллагаа)", c: "#16a34a" }], xr: [0, 24], yr: null, lines: [{ y: (+X.p.thr / 100) * Lpk(), n: "оргилын босго", c: "#f59e0b" }] });
      X.plotSet(0, stair(P.L, 0.25)); X.plotSet(1, stair(P.G, 0.25)); X.plotSet(2, stair(P.P, 0.25)); const d0 = Math.floor(tH / 24) * 24; X.plotSet(3, hist.filter((r) => r[0] >= d0).map((r) => [r[0] - d0, r[2]])); }
  }

  /* ---------------------- үйлдлүүд ---------------------- */
  function rowCycle(r, tag) { X.row([tag || `Бүрэн цикл ${nf(r.c, 2)}C`, nf(r.c, 2), nf(r.ein, 3), nf(r.eout, 3), nf(r.etaDC * 100, 1), nf(r.etaPT * 100, 1), nf(r.rteAC * 100, 1), nf(r.rte * 100, 1), `t_ц ${nf(r.tch, 2)} ц, t_я ${nf(r.tdis, 2)} ц, aux ${nf(r.aux * 1000, 0)} кВт·ц, дулаан ${nf(r.qh * 1000, 0)} кВт·ц`]); }
  function dayReport() {
    const P = plan_(), a = acc, rte = a.ein > 0 ? a.eout / (a.ein + a.aux) : 0;
    X.row([`Өдөр ${Math.floor((tH - 0.01) / 24) + 1}: ${{ peak: "оргил тэгшлэх", arb: "арбитраж", mix: "хосолсон" }[X.p.strat]}`, nf(Pn() / En(), 2), nf(a.ein, 2), nf(a.eout, 2), "—", "—", "—", nf(rte * 100, 1), `оргил ${nf(a.pk0, 2)} → ${nf(a.pk1, 2)} МВт, зардал ${mln(a.c0)} → ${mln(a.c1)} сая ₮`]);
    X.result(`<b>24 цагийн диспетчер (${{ peak: "оргил тэгшлэх", arb: "тарифын арбитраж", mix: "хосолсон" }[X.p.strat]}):</b> оргил ачаалал ${nf(a.pk0, 2)} → <b>${nf(a.pk1, 2)} МВт</b> (−${nf((1 - a.pk1 / Math.max(1e-6, a.pk0)) * 100, 0)} %), цэнэглэсэн ${nf(a.ein, 2)} МВт·ц, ялгаруулсан ${nf(a.eout, 2)} МВт·ц, aux ${nf(a.aux, 2)} МВт·ц → системийн RTE ${nf(rte * 100, 1)} %.
      Эрчим хүчний зардал ${mln(a.c0)} → ${mln(a.c1)} сая ₮/өдөр; жилийн хэмнэлт (энерги + чадлын төлбөр) ≈ <b>${mln(P.sav)} сая ₮</b>, CAPEX ${mln(P.capex)} сая ₮ → эргэн төлөгдөх ${Number.isFinite(P.pb) && P.pb > 0 ? nf(P.pb, 1) + " жил" : "төлөгдөхгүй"}; LCOS ≈ ${nf(P.lcos, 0)} ₮/кВт·ц; EFC ${nf(P.efc, 2)} цикл/өдөр.`);
    X.step(3);
  }
  function startRun() {
    if (trip) { X.note("Систем тасарсан төлөвт байна — шалтгааныг арилгаад «Дохиолол хүлээн авах»-ыг дарна уу.", true); return; }
    run = !run; X.act("run", { on: run, n: run ? "Зогсоох" : "24 цагийн диспетчер" });
    if (run && (!acc || tH % 24 < 0.01)) { resetAcc(); if (tH === 0) soc = win()[0]; }
    if (run) X.step(2);
  }
  const I = {
    title: "Батерейн хуримтлуурын систем (BESS): SOC, C-rate, эргэх ашигт үйл, хуучрал, оргил тэгшлэх ба арбитражийн диспетчер, BMS хамгаалалт",
    goal: "Контейнер төрлийн <b>BESS</b>-ийн (эс → модуль → тавиур → PCS → трансформатор) эрчим хүчний урсгалыг систем түвшинд судлах: <b>C-rate</b>-ээс хамаарах эргэх ашигт үйл (<b>RTE</b>)-ийг эс, PCS, трансформатор, HVAC-ийн алдагдлаар задлах; 24 цагийн <b>оргил тэгшлэх</b> ба <b>тарифын арбитраж</b>-ийн диспетчерийг ажиллуулж оргил ачаалал, зардлын хэмнэлт, эргэн төлөгдөх хугацаа, LCOS-ийг тооцоолох; <b>цикл ба календарийн хуучрал</b>-аар ашиглалтын хугацааг (SOH 80 %) төсөөлөх; <b>BMS</b>-ийн хамгаалалтын давхаргыг (хэт цэнэг, температур, тусгаарлалт, хий) гэмтэл оруулж шалгах; <b>усан хуримтлуур станц (PHS)</b>, <b>flywheel</b>-тэй техник-эдийн засгийн харьцуулалт хийх.",
    kit: ["20 футын BESS контейнер: 6 тавиур × 8 модуль, тавиурын BMS (BCU), системийн BMS (BAU)", "PCS — хоёр чиглэлт инвертер 1500 В DC / 690 В AC, өсгөх трансформатор 0.69/10 кВ", "HVAC (дээврийн), хий мэдрэгч (H₂/CO), аэрозол гал унтраах, тусгаарлалтын хяналтын төхөөрөмж (IMD)", "EMS/SCADA HMI, чадлын анализатор, тарифын тоолуур", "Харьцуулах загвар: PHS (дээд/доод усан сан), flywheel"],
    theory: "<p><b>Үндсэн хэмжигдэхүүн:</b> SOC = Q/Q<sub>н</sub>; ашиглах энерги E<sub>ash</sub> = E<sub>н</sub>·(SOC<sub>max</sub> − SOC<sub>min</sub>)·SOH; C-rate = P/E<sub>н</sub> (0.5C — 2 цагийн систем); үргэлжлэх хугацаа t = E/P. Эсийн хүчдэл U = OCV(SOC) ± I·R<sub>i</sub>; LFP-ийн OCV муруй хавтгай (3.2–3.35 В) тул SOC-ийг кулон тоолуур + Калманы шүүлтүүрээр тооцно.</p>" +
      "<p><b>Эргэх ашигт үйл:</b> RTE = E<sub>гарсан,AC</sub> / (E<sub>орсон,AC</sub> + E<sub>aux</sub>) = η<sub>DC</sub>·η<sub>PCS</sub><sup>2</sup>·η<sub>Тр</sub><sup>2</sup>·(1 − aux); эсийн I²R алдагдал C-rate-тай пропорциональ (P<sub>алд</sub>/P ≈ r·C), PCS-ийн η(x) = x/(x + p<sub>0</sub> + k·x²) — бага ачаалалд буурна ⇒ RTE(C) нь дунд C-rate-д хамгийн их. Ердийн утга: η<sub>DC</sub> 94–97 %, AC RTE 85–90 %, VRFB 65–75 %.</p>" +
      "<p><b>Диспетчер:</b> оргил тэгшлэх — P<sub>б</sub> = min(P<sub>н</sub>, L − P<sub>босго</sub>); арбитраж — хямд (шөнө 22–06) цагт цэнэглэж, оргил (17–22) цагт ялгаруулна: ашигтай байх нөхцөл c<sub>оргил</sub>·RTE > c<sub>шөнө</sub>. Жилийн хэмнэлт = Σ(L − G)·c·365 + ΔP<sub>max</sub>·c<sub>чадал</sub>·12; LCOS = (CAPEX·CRF + O&M + E<sub>цэнэг</sub>·c)/E<sub>ялгарсан</sub>, CRF = i(1+i)<sup>n</sup>/((1+i)<sup>n</sup> − 1).</p>" +
      "<p><b>Хуучрал:</b> SOH = 1 − Q<sub>кал</sub> − Q<sub>цикл</sub>; Q<sub>кал</sub> = k<sub>кал</sub>·2<sup>(T−25)/10</sup>·f(SOC)·t<sup>0.75</sup> (Аррениус); Q<sub>цикл</sub> = 0.2·N<sub>EFC</sub>/N(DoD), N(DoD) = N<sub>100</sub>·DoD<sup>−k</sup> (Вёлерийн муруй). Ашиглалтын төгсгөл (EOL) — SOH = 80 %.</p>" +
      "<p><b>BMS ба аюулгүй байдал:</b> эсийн U<sub>max</sub>/U<sub>min</sub>, T, гүйдэл, тусгаарлалт (IMD, IEC 61557-8: ≥ 100 Ом/В), хий (H₂/CO) — анхааруулга → чадал бууруулах (derate) → контактор нээх; тэнцвэржүүлэлт: идэвхгүй (резистор, 50–200 мА) ба идэвхтэй (1–5 А). Стандарт: IEC 62619, IEC 62933, UL 9540/9540A, NFPA 855. <b>PHS:</b> E = ρ·g·H·V·η; <b>flywheel:</b> E = ½·I·ω², өөрөө цэнэг алдалт их ⇒ богино хугацааны (давтамжийн) үйлчилгээнд.</p>",
    safety: "Контейнерт орохын өмнө хий мэдрэгчийн заалтыг шалгаж агааржуулна; DC шин 1500 В — тусгаарлагдсан багаж, нуман цохилтын хувцас (NFPA 70E); гал унтраах систем ажилласан бол хүчилтөрөгчийн хэмжээг хэмжилгүй орохгүй; гэмтсэн модулийг галд тэсвэртэй хайрцагт тусгаарлана; LOTO журмыг мөрдөнө.",
    steps: ["Химийн төрөл, E, P-г сонгож C-rate, үргэлжлэх хугацааг тодорхойлно", "C-rate-ийн мужид бүрэн циклийн туршилт хийж RTE-ийг (эс, PCS, aux) задална", "Ачааллын профайл, тарифыг сонгоод 24 цагийн диспетчерийг ажиллуулна", "Стратеги (оргил тэгшлэх ↔ арбитраж)-ийг харьцуулж хэмнэлт, эргэн төлөгдөхийг тооцно", "DoD-ийн цонх, температураар хуучрал, EOL-ийг төсөөлнө", "PHS ба flywheel-тэй LCOS, RTE, хариу үйлдлийг харьцуулна", "Гэмтэл (тэнцвэргүй эс, HVAC, мэдрэгч, тусгаарлалт) оруулж BMS-ийн хамгаалалтыг шалгана"],
    params: [
      { k: "chem", n: "Батерейн төрөл", opts: Object.entries(CHEM).map(([k, v]) => [k, v.n]), v: "lfp" },
      { k: "E", n: "Нэрлэсэн энерги E", u: "МВт·ц", min: 0.5, max: 20, step: 0.5, v: 4 },
      { k: "P", n: "PCS-ийн чадал P", u: "МВт", min: 0.25, max: 10, step: 0.25, v: 2 },
      { k: "win", n: "SOC-ийн цонх", opts: [["10-95", "10–95 % (стандарт)"], ["0-100", "2–100 % (бүрэн)"], ["20-80", "20–80 % (хуучрал багасгах)"]], v: "10-95" },
      { k: "strat", n: "Диспетчерийн стратеги", opts: [["peak", "Оргил ачаалал тэгшлэх"], ["arb", "Тарифын арбитраж"], ["mix", "Хосолсон"]], v: "peak" },
      { k: "prof", n: "Ачааллын профайл", opts: Object.entries(ESS_PROF), v: "ci" },
      { k: "Lpk", n: "Оргил ачаалал", u: "МВт", min: 1, max: 30, step: 0.5, v: 6 },
      { k: "thr", n: "Оргилын босго", u: "% P_max", min: 50, max: 100, step: 1, v: 80 },
      { k: "Ta", n: "Гадна агаарын температур", u: "°C", min: -30, max: 45, step: 1, v: 25 },
      { k: "bal", n: "Эсийн тэнцвэржүүлэлт", opts: [["off", "Байхгүй"], ["pas", "Идэвхгүй (0.1 А резистор)"], ["act", "Идэвхтэй (2 А)"]], v: "pas" },
      { k: "flt", n: "Гэмтэл оруулах", opts: [["none", "Гэмтэлгүй"], ["imb", "Модулийн SOC-ийн зөрүү 8 %"], ["hvac", "HVAC эвдэрсэн"], ["ovc", "BMS-ийн хүчдэлийн мэдрэгч/SOC алдаатай"], ["ovc2", "BMS мэдрэгч + хоёрдогч OVP хоёулаа гэмтсэн"], ["iso", "DC тусгаарлалт муудаж байна"]], v: "none" },
      { k: "tn", n: "Тариф: шөнө 22–06 (жишээ)", u: "₮/кВт·ц", min: 50, max: 400, step: 5, v: 110 },
      { k: "td", n: "Тариф: өдөр 06–17 (жишээ)", u: "₮/кВт·ц", min: 80, max: 600, step: 5, v: 220 },
      { k: "tp", n: "Тариф: оргил 17–22 (жишээ)", u: "₮/кВт·ц", min: 100, max: 900, step: 5, v: 400 },
      { k: "dem", n: "Чадлын төлбөр (жишээ)", u: "₮/кВт·сар", min: 0, max: 40000, step: 500, v: 12000 },
      { k: "cE", n: "BESS CAPEX (PCS-тэй, жишээ)", u: "мян ₮/кВт·ц", min: 400, max: 2500, step: 50, v: 1100 },
      { k: "spd", n: "Симуляцийн хурд", opts: [["0.5", "0.5 ц/с"], ["1", "1 ц/с"], ["2", "2 ц/с"], ["4", "4 ц/с"]], v: "1" },
      { k: "gv", n: "График", opts: [["day", "24 цагийн чадлын тэнцэл"], ["soc", "SOC ба температур"], ["ocv", "Эсийн OCV, U(SOC)"], ["rte", "RTE ↔ C-rate"], ["age", "Хуучрал (SOH)"], ["cmp", "LCOS: BESS ↔ PHS ↔ flywheel"]], v: "day" },
    ],
    actions: [{ k: "run", n: "24 цагийн диспетчер", icon: "play", pri: true }, { k: "cyc", n: "Бүрэн циклийн туршилт", icon: "bolt" }, { k: "swp", n: "RTE ↔ C-rate скан", icon: "search" },
      { k: "age", n: "Хуучрал төсөөлөх", icon: "timer" }, { k: "cmp", n: "PHS / flywheel-тэй харьцуулах", icon: "board" }, { k: "ack", n: "Дохиолол хүлээн авах", icon: "reset" }],
    chart: { x: "Цаг", y: "Чадал, МВт", type: "line", series: [{ n: "Ачаалал" }] },
    cols: ["Туршилт / горим", "C-rate", "E орсон, МВт·ц", "E гарсан, МВт·ц", "η_DC, %", "η_PCS·Тр, %", "RTE_AC, %", "RTE (aux), %", "Тайлбар"],
    view: { pos: [0.2, 8.2, 17.2], target: [0, 1.1, -0.4] },
    reset() {
      run = false; tH = 0; soc = win()[0]; Tc = 25; off = X.p.flt === "imb" ? 0.08 : 0.005; trip = warn = eoc = ""; alarms = []; hist = []; riso = X.p.flt === "iso" ? 900 : 2000; gas = 0; supp = -1; pLive = 0; auxLive = 0;
      sweepD = ageD = cmpD = null; PL = null; resetAcc(); X.act("run", { on: false, n: "24 цагийн диспетчер" }); X.result(null); setChart(); dirty = true;
    },
    onParam(k) {
      PL = null;
      if (k === "flt") { off = X.p.flt === "imb" ? Math.max(off, 0.08) : off; if (X.p.flt === "iso") riso = Math.min(riso, 900); if (X.p.flt !== "none") X.step(6);
        X.note({ none: "Гэмтэлгүй горим.", imb: "Нэг модулийн SOC 8 %-иар өндөр: цэнэглэхэд түүний эс U_max-д эрт хүрч бүх систем зогсоно → ашиглах энерги буурна. Тэнцвэржүүлэлтийг ажигла.", hvac: "HVAC унтарсан: эсийн дулаан гадагшлахгүй — температур өсөж BMS чадлыг бууруулж, эцэст нь тасална.", ovc: "BMS-ийн хүчдэлийн хэмжилт −0.35 В, SOC тооцоо −15 % алдаатай: анхдагч хамгаалалт ажиллахгүй. Хоёрдогч (бие даасан) OVP л аварна.", ovc2: "Анхдагч BMS ба хоёрдогч OVP хоёулаа ажиллахгүй: эсүүд хэт цэнэглэгдэж электролит задарна — хий мэдрэгч, гал унтраах систем сүүлийн хамгаалалт болно.", iso: "DC шины тусгаарлалтын эсэргүүцэл аажим буурч байна (чийг, гэмтсэн кабель): IMD 100 Ом/В-д анхааруулж, 50 Ом/В-д тасална." }[X.p.flt], X.p.flt !== "none"); }
      if (k === "chem" || k === "E" || k === "P") { const c = ch(); if (Pn() / En() > c.cmax + 1e-9) X.note(`C-rate ${nf(Pn() / En(), 2)} нь ${c.n.split(",")[0]}-ийн зөвшөөрөгдөх ${c.cmax}C-ээс их — эсийн гүйдэл, халалт, хуучрал хурдсана!`, true); X.step(0); }
      if (k === "strat" || k === "thr" || k === "prof") X.step(3);
      if (k === "win") X.step(4);
      setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "run") startRun();
      else if (k === "cyc") { const c = ch(), r = cycleTest(Pn() / En()); rowCycle(r); X.note(`${nf(r.c, 2)}C: η_DC ${nf(r.etaDC * 100, 1)} %, AC RTE ${nf(r.rteAC * 100, 1)} %, aux-тай ${nf(r.rte * 100, 1)} %. Алдагдлын задаргаа: эс ${nf((1 - r.etaDC) * 100, 1)} %, PCS+Тр ${nf((1 - r.etaPT * r.etaPT) * 100, 1)} %, HVAC/BMS ${nf((r.aux / Math.max(1e-6, r.ein + r.aux)) * 100, 1)} %.`); if (Pn() / En() > c.cmax) X.note("Анхаар: C-rate эсийн зөвшөөрөгдөх хязгаараас их!", true); X.step(1); }
      else if (k === "swp") { const cm = Math.min(ch().cmax * 1.2, Pn() / En()), out = []; for (let i = 1; i <= 10; i++) out.push(cycleTest((cm * i) / 10)); sweepD = out; let b = out[0]; out.forEach((r) => { if (r.rte > b.rte) b = r; }); out.filter((_, i) => i % 3 === 0 || i === 9).forEach((r) => rowCycle(r, `Скан ${nf(r.c, 2)}C`));
        X.note(`RTE хамгийн их нь ${nf(b.c, 2)}C-д ${nf(b.rte * 100, 1)} %: бага C-rate-д PCS-ийн сул явалт, HVAC-ийн тогтмол хэрэглээ давамгайлж, их C-rate-д эсийн I²R алдагдал өснө.`); X.setParam("gv", "rte"); X.step(1); }
      else if (k === "age") { const P = plan_(); ageD = aging(P); X.row([`Хуучрал (${X.p.win} %)`, nf(Pn() / En(), 2), "—", "—", "—", "—", "—", "—", `EFC ${nf(P.efc, 2)}/өдөр, DoD ${nf(ageD.dod * 100, 0)} %, T ${nf(ageD.T, 0)} °C → EOL ${Number.isFinite(ageD.eol) ? nf(ageD.eol, 1) + " жил" : "> 20 жил"}`]);
        X.note(`SOH 80 %-д хүрэх хугацаа: ${Number.isFinite(ageD.eol) ? nf(ageD.eol, 1) + " жил" : "20-оос дээш жил"} (жилд ${nf(ageD.cyc, 0)} EFC). Календарийн хуучрал T ба дундаж SOC-оос, циклийн хуучрал DoD-оос хүчтэй хамаарна — SOC-ийн цонхыг 20–80 % болгоод дахин тооцоол.`); X.setParam("gv", "age"); X.step(4); }
      else if (k === "cmp") { cmpD = compare(); cmpT = 0; cmpD.forEach((r) => X.row([r.n, nf(Pn() / En(), 2), "—", "—", "—", "—", "—", nf(r.rte * 100, 1), `хариу ${r.resp}; хугацаа ${r.dur}; цикл ${r.cyc}; өөрөө цэнэг алдалт ${r.sd}; CAPEX ${mln(r.cap)} сая ₮; LCOS ${nf(r.lcos, 0)} ₮/кВт·ц; ${r.note}`]));
        const best = cmpD.reduce((a, b) => (b.lcos < a.lcos ? b : a));
        X.result(`<b>Технологийн харьцуулалт</b> (${nf(Pn(), 2)} МВт / ${nf(En(), 1)} МВт·ц, өдөрт 1 цикл): ${cmpD.map((r) => `${r.n.split("—")[0].trim()} — RTE ${nf(r.rte * 100, 0)} %, LCOS ${nf(r.lcos, 0)} ₮/кВт·ц`).join("; ")}. Энэ хэмжээнд хамгийн хямд: <b>${best.n.split("—")[0].trim()}</b>. PHS нь олон цагийн (6–24 ц), том хэмжээний (100+ МВт) хуримтлалд, flywheel нь секунд-минутын давтамжийн тохируулгад, BESS нь 1–4 цагийн шилжүүлэлт ба хурдан хариу үйлдэлд тохиромжтой.`);
        X.setParam("gv", "cmp"); X.step(5); }
      else if (k === "ack") {
        const c = ch(); if (!trip && !warn) { X.note("Идэвхтэй дохиолол алга."); return; }
        if (badS() && (soc > 1 || gas > 20)) { X.note("Хэт цэнэглэгдсэн эсүүд хэвээр, хий ялгарсаар байна — гэмтлийг («Гэмтэлгүй») арилгаж, засварын баг модулийг солих хүртэл дахин асаахгүй.", true); return; }
        if (Tc > c.Tw - 3) { X.note(`Эсийн температур ${nf(Tc, 1)} °C — ${c.Tw - 3} °C-аас доош хөрөхийг хүлээнэ үү (HVAC-ийг засна).`, true); return; }
        if (riso < isoW()) { X.note("Тусгаарлалтын эсэргүүцэл хэт бага хэвээр — гэмтлийг олж засаагүй байна.", true); return; }
        trip = warn = ""; supp = -1; gas = Math.min(gas, 5); if (soc > 1) soc = 1; alarm("Дохиолол хүлээн авав", "#86efac"); X.note("Дохиолол хүлээн авлаа — систем дахин бэлэн."); }
      setChart(); dirty = true;
    },
    tick(dt) {
      const c = ch(), [lo, hi] = win();
      if (run) {
        const dH = dt * +X.p.spd, n = Math.max(1, Math.ceil(dH / (1 / 60))), h = dH / n;
        for (let i = 0; i < n; i++) {
          const L = Lat(tH), fault = X.p.flt, sEst = soc - (badS() ? 0.15 : 0);
          let pm = Pn(); warn = "";
          if (Tc > c.Tw) { pm *= clamp(1 - (Tc - c.Tw) / (c.Tmax - c.Tw), 0.1, 0.5); warn = `T ${nf(Tc, 0)} °C > ${c.Tw} °C — derate`; }
          if (cellV(1) > c.vwarn && !badS()) warn = "U_эс анхааруулга";
          if (riso < isoW()) warn = `R_iso ${nf(riso, 0)} кОм < 100 Ом/В`;
          // цэнэглэлтийн төгсгөл: хамгийн өндөр эсийн хүчдэлээр (хэмжсэн) эсвэл SOC тооцоогоор
          const topV = measVmax() >= c.vmax - 0.02, full = sEst + off / 2 >= hi - 1e-4 || topV, empty = sEst - off / 2 <= lo + 1e-4;
          eoc = topV && !trip ? "эсийн U_max" : "";
          let p = trip ? 0 : ctl(tH, sEst, L, lo - 1, 2, pm);
          if (p < 0 && full) p = 0; if (p > 0 && empty) p = 0;
          const hiLim = badS() ? 1.15 : hi + off, r = stepB(p, soc, Tc, h, lo - off, Math.max(hiLim, soc));
          soc = clamp(soc + r.ds, 0, 1.15);
          // дулааны тэнцэл: C_th·dT/dt = q + UA·(Ta − T) − Q_HVAC
          const E = En(), Cth = 1.75 * E * (c.kg / 6.2), UA = 0.12 * E, qk = r.q * 1000 + (soc > 1 ? 60 * (soc - 1) * E : 0), hvOk = fault !== "hvac";
          if (hvOk) Tc += (25 + 0.3 * qk / Math.max(1, E) - Tc) * clamp(h / 0.3, 0, 1); else Tc += ((qk + UA * (+X.p.Ta - Tc)) / Cth) * h;
          Tc = clamp(Tc, -30, 140);
          // тэнцвэржүүлэлт (цэнэглэлтийн төгсгөлд, U > 3.4 В LFP / 4.0 В NMC орчим)
          const bi = { off: 0, pas: 0.1, act: 2 }[X.p.bal] || 0; if (bi && soc > hi - 0.15 && off > 0.002) off = Math.max(0.002, off - (bi / c.Ah) * h);
          if (fault === "iso") riso = Math.max(25, riso - riso * 0.45 * h); else riso = Math.min(2000, riso + 300 * h);
          if (cellV(1) > c.vmax + 0.08) gas += 900 * h * (1 + 10 * (cellV(1) - c.vmax - 0.08)); else gas = Math.max(0, gas - 30 * h);
          // хамгаалалтын давхаргууд
          if (!trip) {
            if (measVmax() >= c.vmax + 0.01) doTrip(`Эсийн хэт хүчдэл U_max ${nf(measVmax(), 3)} В (анхдагч BMS)`);
            else if (cellV(1) >= c.vmax + 0.15 && fault !== "ovc2") doTrip(`Хоёрдогч бие даасан OVP: U ${nf(cellV(1), 2)} В — BMS-ийн хэмжилт алдаатай байв!`);
            else if (Tc >= c.Tmax) doTrip(`Эсийн хэт халалт ${nf(Tc, 1)} °C ≥ ${c.Tmax} °C`);
            else if (riso <= isoT()) doTrip(`Тусгаарлалт R_iso ${nf(riso, 0)} кОм < 50 Ом/В (IMD)`);
            else if (cellV(-1) <= c.vmin) doTrip("Эсийн хэт бага хүчдэл");
          }
          if (gas > 100 && supp < 0) { supp = 0; doTrip(`Хий мэдрэгч ${nf(gas, 0)} ppm — гал унтраах систем ажиллав`); alarm("Аэрозол суллав, агааржуулалт", "#fbbf24"); }
          pLive = r.p; auxLive = auxP(r.q, Tc, Math.abs(r.p), hvOk);
          const G = L - r.p + auxLive, pr = price(tH);
          if (acc) { if (r.p < 0) acc.ein += -r.p * h; else acc.eout += r.p * h; acc.aux += auxLive * h; acc.c0 += L * h * pr * 1000; acc.c1 += G * h * pr * 1000; acc.pk0 = Math.max(acc.pk0, L); acc.pk1 = Math.max(acc.pk1, G); }
          const prevDay = Math.floor(tH / 24); tH += h;
          if (!hist.length || tH - hist[hist.length - 1][0] >= 0.25) { hist.push([tH, L, G, r.p, soc, Tc]); if (hist.length > 400) hist.shift(); }
          if (Math.floor(tH / 24) > prevDay) { dayReport(); run = false; X.act("run", { on: false, n: "Дараагийн өдөр" }); hist = hist.filter((q) => q[0] >= tH - 0.01); break; }
        }
        if (gH(dt)) setChart();
      } else { pLive = 0; auxLive = auxP(0, Tc, 0, X.p.flt !== "hvac"); }
      if (supp >= 0) supp += dt;
      // 3D
      const dis = pLive > 0.005, chg = pLive < -0.005;
      fl.set(dis || chg, (dis ? 1 : -1) * (0.15 + Math.abs(pLive) / Math.max(0.5, Pn()) * 0.5), dis ? "#fb7185" : "#60a5fa"); fl.tick(dt);
      const sc = clamp(soc, 0, 1); racks.forEach((rk, i) => { const s2 = clamp(sc + (i === 2 ? off / 2 : i === 4 ? -off / 2 : 0), 0, 1.1); rk.bar.scale.y = Math.max(0.01, 1.7 * s2); rk.bcu.set(true, trip ? "#ef4444" : warn ? "#f59e0b" : "#22c55e"); });
      barM.emissive.copy(X.col(trip ? "#ef4444" : sc < lo + 0.05 ? "#f59e0b" : "#22c55e")); barM.color.copy(barM.emissive);
      const hvOn = X.p.flt !== "hvac"; fans.forEach((f) => (f.rotation.y += dt * (hvOn ? 9 + Math.abs(pLive) * 3 : 0)));
      pfan.rotation.y += dt * (Math.abs(pLive) > 0.005 ? 12 : 1.5);
      flash += dt; beacon.set((!!trip || !!warn) && Math.sin(flash * 9) > 0, trip ? "#ef4444" : "#f59e0b"); gasD.set(gas > 30, gas > 100 ? "#ef4444" : "#f59e0b");
      fog.set(supp >= 0 && supp < 12 ? 1 : 0); fog.tick(dt);
      // PHS ба flywheel — BESS-ийн чадлын дохиог дагана (харьцуулалтын горимд)
      if (cmpD) { cmpT += dt; phsL = clamp(phsL - pLive / Math.max(0.5, Pn()) * dt * 0.03, 0.05, 0.95); }
      wUp.scale.y = Math.max(0.01, 0.22 * phsL); wLo.scale.y = Math.max(0.01, 0.22 * (1 - phsL));
      fwE = clamp(fwE - pLive / Math.max(0.5, Pn()) * dt * 0.08 - fwE * 0.01 * dt, 0.02, 1); rot.rotation.y += dt * 30 * Math.sqrt(fwE);
      if (gT(dt) || dirty) {
        dirty = false; drawHMI();
        setL(cscr, [`BESS ${nf(En(), 1)} МВт·ц · SOC ${nf(soc * 100, 0)} % · ${trip ? "TRIP" : warn ? "WARN" : "OK"}`]);
        setL(pscr, [`PCS ${dis ? "ЯЛГАРАЛТ" : chg ? "ЦЭНЭГЛЭЛТ" : "БЭЛЭН"}`, `${nf(pLive * 1000, 0)} кВт`, `η ${nf(eff(Math.abs(pLive) || 1e-3, soc, Tc).ep * 100, 1)} %`]);
        lblC.set(`SOC ${nf(soc * 100, 0)} % · ${dis ? "+" : ""}${nf(pLive, 2)} МВт · ${nf(Tc, 0)} °C${trip ? " · TRIP" : warn ? " · ⚠" : ""}`);
        lblP.set(`PCS ${nf(Math.abs(pLive) / Pn() * 100, 0)} % · ${dis ? "→ сүлжээ" : chg ? "← сүлжээ" : "сул"}`);
        lblX.set(`${hhmm(tH)} · L ${nf(Lat(tH), 2)} МВт · ${[+X.p.tn, +X.p.td, +X.p.tp][zone3(tH % 24)]} ₮/кВт·ц`);
        lblPhs.set(cmpD ? `PHS: дээд сан ${nf(phsL * 100, 0)} %` : "PHS (харьцуулалт)"); lblFw.set(cmpD ? `Flywheel ${nf(fwE * 100, 0)} %` : "Flywheel");
      }
    },
    read() {
      const c = ch(), P = plan_(), [lo, hi] = win();
      return [["SOC (бодит / BMS-ийн тооцоо)", `${nf(soc * 100, 1)} / ${nf((soc - (badS() ? 0.15 : 0)) * 100, 1)} %`], ["Чадал P (AC)", nf(pLive, 3), "МВт"], ["C-rate (нэрлэсэн)", nf(Pn() / En(), 2), "1/ц"],
        ["Ашиглах энерги", nf(En() * (hi - lo), 2), "МВт·ц"], ["DC хүчдэл / эсийн тоо", `${nf(ocvC(c, soc) * c.ns, 0)} В / ${c.ns}s`], ["Эсийн U max / min", `${nf(cellV(1), 3)} / ${nf(cellV(-1), 3)} В`],
        ["Эсийн T / гадна", `${nf(Tc, 1)} / ${X.p.Ta} °C`], ["Aux (HVAC+BMS)", nf(auxLive * 1000, 1), "кВт"], ["R_iso (IMD)", nf(riso, 0), "кОм"],
        ["BMS төлөв", trip ? "TRIP: " + trip : warn || eoc || "Хэвийн"], ["Төлөвлөгөө: оргил", `${nf(P.pk0, 2)} → ${nf(P.pk1, 2)} МВт`], ["Төлөвлөгөө: RTE / EFC", `${nf(P.rte * 100, 1)} % / ${nf(P.efc, 2)} цикл/өдөр`],
        ["Жилийн хэмнэлт / эргэн төлөгдөх", `${mln(P.sav)} сая ₮ / ${Number.isFinite(P.pb) && P.pb > 0 ? nf(P.pb, 1) + " жил" : "—"}`], ["LCOS", nf(P.lcos, 0), "₮/кВт·ц"]];
    },
    busy: () => run,
    snap: () => ({ run, tH, soc, Tc, off, trip, riso, gas, hist: hist.slice(-120) }),
    load(s) { if (!s) return; run = !!s.run; tH = fin(+s.tH); soc = clamp(fin(+s.soc, 0.5), 0, 1.15); Tc = fin(+s.Tc, 25); off = fin(+s.off, 0.005); trip = String(s.trip || ""); riso = fin(+s.riso, 2000); gas = fin(+s.gas); hist = Array.isArray(s.hist) ? s.hist : []; if (!acc) resetAcc(); X.act("run", { on: run, n: run ? "Зогсоох" : "24 цагийн диспетчер" }); setChart(); dirty = true; },
  };
  shadow(cont); shadow(pcs); shadow(xf.g); shadow(phs);
  return I;
};

/* ======================= hyb — арлын hybrid систем PV–салхи–дизель–батерей ======================= */
// Сарын дундаж: kt — тунгалгийн индекс, v — 10 м-ийн салхины хурд (м/с), Ta — агаарын температур (°C) — жишээ утга (NASA POWER-тэй ойролцоо)
const HSITE = {
  gobi: { n: "Говийн сум (43.6° ш.ө., 1470 м)", lat: 43.6, alt: 1470, kt: [0.66, 0.68, 0.67, 0.65, 0.65, 0.64, 0.6, 0.61, 0.66, 0.68, 0.67, 0.65], v: [4.4, 4.8, 5.8, 6.6, 6.3, 5.5, 4.9, 4.7, 5.1, 5.3, 5.0, 4.5], Ta: [-15, -10, -1, 8, 15, 21, 23, 21, 14, 5, -5, -13] },
  east: { n: "Дорнод тал (48.1°, 750 м)", lat: 48.1, alt: 750, kt: [0.6, 0.63, 0.63, 0.6, 0.58, 0.55, 0.52, 0.53, 0.58, 0.6, 0.58, 0.57], v: [4.6, 4.9, 5.8, 6.8, 6.4, 5.2, 4.4, 4.4, 5.0, 5.6, 5.5, 4.8], Ta: [-21, -16, -5, 6, 14, 20, 22, 20, 12, 3, -9, -18] },
  khangai: { n: "Хангайн сум (47.5°, 1800 м)", lat: 47.5, alt: 1800, kt: [0.58, 0.62, 0.62, 0.6, 0.57, 0.54, 0.5, 0.51, 0.57, 0.6, 0.57, 0.55], v: [2.6, 2.9, 3.6, 4.3, 4.2, 3.5, 3.0, 2.9, 3.2, 3.4, 3.1, 2.7], Ta: [-24, -20, -9, 1, 8, 14, 16, 14, 7, -2, -13, -21] },
};
const HCOST = { pv: 2.4e6, wt: 4.8e6, dg: 0.95e6, eb: 1.2e6, inv: 0.45e6, i: 0.08 };   // ₮/кВт эсвэл ₮/кВт·ц (жишээ), хөнгөлөлтийн хүү 8 %
const DG_F0 = 0.08145, DG_F1 = 0.246, DIESEL_KWH = 9.9, CO2L = 2.68;                 // л/ц/кВт_н, л/ц/кВт, кВт·ц/л, кг CO₂/л

ME.hyb = (X) => {
  const gT = gate(5), gH = gate(2);
  const site = () => HSITE[X.p.site] || HSITE.gobi, mon = () => clamp(+X.p.mon | 0, 0, 11);
  const cfgNow = (o = {}) => Object.assign({ pv: +X.p.pv, wt: +X.p.wt, dg: +X.p.dg, eb: +X.p.eb, strat: X.p.strat, flt: X.p.flt, fp: +X.p.fp }, o);
  // ---- цаг агаар (сар бүрийн төлөөлөх өдөр, сийдтэй)
  const WX = {};
  function wx(m) {
    const k = X.p.site + m; if (WX[k]) return WX[k];
    const S = site(), r = rng(1000 + m * 37 + Object.keys(HSITE).indexOf(X.p.site) * 101), n = 15 + [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m];
    const dec = (23.45 * Math.sin((TAU * (284 + n)) / 365) * Math.PI) / 180, phi = (S.lat * Math.PI) / 180, beta = phi, I0 = 1367 * (1 + 0.033 * Math.cos((TAU * n) / 365));
    const dayF = clamp(1 + 0.1 * r.g(), 0.7, 1.12), vF = Math.exp(0.3 * r.g() - 0.045), alb = S.Ta[m] < -3 ? 0.6 : 0.2, G = [], Ta = [], v = [], Gh = [];
    for (let h = 0; h < 24; h++) {
      const w = ((h + 0.5 - 12) * 15 * Math.PI) / 180, sa = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(w);
      let ghi = 0, poa = 0;
      if (sa > 0.02) { const kt = clamp(S.kt[m] * dayF * (1 + 0.07 * r.g()), 0.15, 0.8); ghi = I0 * sa * kt; const kd = kt < 0.22 ? 1 - 0.09 * kt : kt < 0.8 ? 0.95 - 0.16 * kt + 4.39 * kt * kt - 16.6 * kt ** 3 + 12.3 * kt ** 4 : 0.165;
        const ct = Math.sin(phi - beta) * Math.sin(dec) + Math.cos(phi - beta) * Math.cos(dec) * Math.cos(w), rb = clamp(Math.max(0, ct) / sa, 0, 5);
        poa = ghi * (1 - kd) * rb + ghi * kd * (1 + Math.cos(beta)) / 2 + ghi * alb * (1 - Math.cos(beta)) / 2; }
      G.push(poa); Gh.push(ghi); Ta.push(S.Ta[m] + 5 * Math.sin((TAU * (h - 9)) / 24));
      v.push(Math.max(0, S.v[m] * vF * (1 + 0.22 * Math.sin((TAU * (h - 9)) / 24)) * (1 + 0.12 * r.g())));
    }
    return (WX[k] = { G, Gh, Ta, v, alt: S.alt });
  }
  // ---- ачаалал (кВт): өглөө, оройн оргил; өвөл гэрэлтүүлэг ба халаалтын туслах тоноглолоор их
  function load(m) {
    const sf = 1 + 0.22 * Math.cos((TAU * m) / 12), r = rng(500 + m), sh = [];
    for (let h = 0; h < 24; h++) { const g = (c, s) => Math.exp(-(((h + 0.5 - c) / s) ** 2)); sh.push((0.5 + 0.28 * g(8, 1.5) + 0.75 * g(19.5, 2.2) + 0.2 * g(13, 2.5)) * (1 + 0.03 * r.g())); }
    const k = (+X.p.Ld * sf) / sum(sh); return sh.map((x) => x * k);
  }
  const pvP = (kw, G, Ta) => { const Tc = Ta + (G * (45 - 20)) / 800; return Math.max(0, kw * (G / 1000) * (1 - 0.0037 * (Tc - 25)) * 0.86); };
  const rho = (alt, Ta) => 1.225 * Math.exp(-alt / 8400) * (288 / (273 + Ta));
  // чадлын муруй: нягтын засвар — эквивалент хурд v_eq = v_h·(ρ/ρ₀)^(1/3) (IEC 61400-12-1)
  const wtCurve = (v, r = 1.225) => { const vh = v * (30 / 10) ** 0.14, ve = vh * Math.cbrt(r / 1.225); if (vh > 25 || ve < 3) return 0; return clamp((ve ** 3 - 27) / (11 ** 3 - 27), 0, 1); };
  const wtP = (kw, v, Ta, alt) => kw * wtCurve(v, rho(alt, Ta));
  const fuelLh = (Pr, P) => (P > 0 ? DG_F0 * Pr + DG_F1 * P : 0);

  // ---- нэг өдрийн цагийн тэнцэл: rec = true бол цаг бүрийн бичлэг
  function simDay(cfg, m, s, rec) {
    const w = wx(m), Ld = load(m), E = cfg.eb * (cfg.flt === "bat" ? 0.5 : 1), eta = Math.sqrt(0.92), pb = 0.5 * E, smin = 0.2, SP = 0.8;
    const Pr = cfg.flt === "dg" ? 0 : cfg.dg, Pmin = 0.3 * Pr; let on = false, starts = 0, hrs = 0, fuel = 0;
    const T = { L: 0, pv: 0, wt: 0, dg: 0, dis: 0, ch: 0, dump: 0, un: 0 }, R = [];
    for (let h = 0; h < 24; h++) {
      const L = Ld[h], ppv = pvP(cfg.pv, w.G[h], w.Ta[h]) * (cfg.flt === "soil" ? 0.7 : 1), pw = cfg.flt === "wtg" ? 0 : wtP(cfg.wt, w.v[h], w.Ta[h], w.alt), net = L - ppv - pw;
      const dmax = E > 0 ? Math.min(pb, Math.max(0, (s - smin) * E * eta)) : 0, cmax = E > 0 ? Math.min(pb, Math.max(0, ((1 - s) * E) / eta)) : 0;
      let pg = 0, pbat = 0, dump = 0, un = 0, want = false;
      if (net > 0 && Pr > 0) want = net > dmax + 1e-6 || (cfg.strat === "cc" && on && s < SP);
      if (want) {
        pg = cfg.strat === "cc" ? Pr : clamp(net, Pmin, Pr); const rest = net - pg;
        if (rest > 0) { pbat = Math.min(rest, dmax); un = rest - pbat; } else { const c = Math.min(-rest, cmax); pbat = -c; dump = -rest - c; }
      } else if (net > 0) { pbat = Math.min(net, dmax); un = net - pbat; }
      else { const c = Math.min(-net, cmax); pbat = -c; dump = -net - c; }
      const s0 = s; if (E > 0) s = clamp(s + (pbat > 0 ? -pbat / eta / E : (-pbat * eta) / E), 0, 1);
      if (want && !on) starts++; on = want; const f = want ? fuelLh(Pr, pg) : 0; if (want) hrs++; fuel += f;
      T.L += L; T.pv += ppv; T.wt += pw; T.dg += pg; T.dump += dump; T.un += un; if (pbat > 0) T.dis += pbat; else T.ch += -pbat;
      if (rec) R.push({ h, L, ppv, pw, pg, pbat, dump, un, s0, s1: s, f, G: w.G[h], v: w.v[h], Ta: w.Ta[h], on: want });
    }
    return Object.assign(T, { s, starts, hrs, fuel, R });
  }
  // ---- жилийн хураангуй: 12 төлөөлөх өдөр × хоногийн тоо (8760 ц-ийн ойролцоо), SOC-ийг өдрөөс өдөрт дамжуулна
  function year(cfg) {
    const Y = { L: 0, pv: 0, wt: 0, dg: 0, dis: 0, ch: 0, dump: 0, un: 0, fuel: 0, hrs: 0, starts: 0, mo: [] }; let s = 0.6;
    for (let m = 0; m < 12; m++) { let r = null; for (let k = 0; k < 3; k++) { r = simDay(cfg, m, s); s = r.s; } const d = MDAYS[m];
      for (const q of ["L", "pv", "wt", "dg", "dis", "ch", "dump", "un", "fuel", "hrs", "starts"]) Y[q] += r[q] * d; Y.mo.push({ L: r.L * d, pv: r.pv * d, wt: r.wt * d, dg: r.dg * d, un: r.un * d, fuel: r.fuel * d }); }
    const served = Y.L - Y.un, inv = cfg.eb > 0 ? Math.max(Math.max(...load(0)) * 1.1, 0.5 * cfg.eb) : 0;
    const lifeDG = clamp(15000 / Math.max(1, Y.hrs), 3, 20), lifeB = cfg.eb > 0 ? clamp((3000 * cfg.eb * 0.8) / Math.max(1, Y.dis), 3, 15) : 15;
    const cap = { pv: cfg.pv * HCOST.pv, wt: cfg.wt * HCOST.wt, dg: cfg.dg * HCOST.dg, eb: cfg.eb * HCOST.eb, inv: inv * HCOST.inv };
    const ann = cap.pv * crf(HCOST.i, 25) + cap.wt * crf(HCOST.i, 20) + cap.dg * crf(HCOST.i, lifeDG) + cap.eb * crf(HCOST.i, lifeB) + cap.inv * crf(HCOST.i, 12);
    const om = 0.012 * cap.pv + 0.025 * cap.wt + 0.015 * cap.eb + Y.hrs * cfg.dg * 25, fuelC = Y.fuel * cfg.fp;
    return Object.assign(Y, { served, rf: served > 0 ? 1 - Y.dg / served : 0, lpsp: Y.L > 0 ? Y.un / Y.L : 0, exc: Y.pv + Y.wt > 0 ? Y.dump / (Y.pv + Y.wt + Y.dg) : 0, co2: (Y.fuel * CO2L) / 1000,
      capex: cap.pv + cap.wt + cap.dg + cap.eb + cap.inv, ann: ann + om + fuelC, lcoe: served > 0 ? (ann + om + fuelC) / served : Infinity, fuelC, lifeDG, lifeB, npc: (ann + om + fuelC) / crf(HCOST.i, 20) });
  }
  // ---- хэмжээ оновчлох скан: PV × батерей (салхи, дизель тогтмол), LPSP ≤ хязгаар
  function optimize() {
    const Lav = +X.p.Ld / 24, pvs = [0, 1, 2, 3, 4, 5, 6].map((k) => Math.round((k * Lav * 1.0) / 10) * 10), ebs = [0, 3, 6, 9, 12].map((k) => Math.round((k * Lav) / 50) * 50), lim = +X.p.lim / 100, res = [];
    let best = null;
    for (const eb of ebs) for (const pv of pvs) { const y = year(cfgNow({ pv, eb, flt: "none" })); const r = { pv, eb, lcoe: y.lcoe, lpsp: y.lpsp, rf: y.rf, fuel: y.fuel }; res.push(r); if (y.lpsp <= lim + 1e-9 && (!best || y.lcoe < best.lcoe)) best = r; }
    return { res, best, pvs, ebs };
  }

  /* ---------------------- 3D: арлын микрогрид ---------------------- */
  const pad = X.box(15.6, 0.05, 6.6, "#a8b38c", { r: 0.95 }); X.add(pad, 0, 0, 0);
  const tex = pvTex(X), rows = [-0.9, 0.35, 1.6].map((z) => { const r = pvRow(X, 6, tex, { w: 0.85, d: 0.5, rows: 2, tilt: 0.75, y: 0.45 }); X.add(r.g, -4.8, 0.05, z); X.tag(r.panels[0], "PV массив (налуу = өргөрөг, урагш): модуль 550 Вт, γ = −0.37 %/°C, NOCT 45 °C"); return r; });
  const wts = [-7.2, -4.8, -2.4].map((x) => { const t = windTurbine(X, 4.6, 1.15, { c: "#cbd5e1" }); X.add(t.g, x, 0.05, -2.9); X.tag(t.g.children[0], "Салхин турбин (30 м-ийн тулгуур, v_эхлэх 3 м/с, v_н 11 м/с, v_зогсох 25 м/с)"); return t; });
  const gen = new T.Group(); X.add(gen, 6.7, 0.05, -1.3);
  const canopy = X.rbox(1.1, 1.15, 2.1, 0.06, "#eab308", { r: 0.5, m: 0.2 }); gen.add(canopy); X.tag(canopy, "Дизель генератор (дуу намсгагч бүрээстэй), F = F₀·P_н + F₁·P");
  const grill = X.box(0.9, 0.8, 0.03, "#1f2937"); grill.position.set(0, 0.15, 1.06); gen.add(grill);
  const stack = X.cyl(0.07, 0.07, 0.7, "#57534e", { m: 0.6, seg: 12 }); stack.position.set(0.25, 1.15, -0.6); gen.add(stack);
  const gfan = new T.Group(); gfan.position.set(0, 0.55, 1.09); gen.add(gfan); for (let k = 0; k < 5; k++) { const b = X.box(0.06, 0.34, 0.02, "#9ca3af"); b.geometry.translate(0, 0.17, 0); b.rotation.z = (k * TAU) / 5; gfan.add(b); }
  const gLamp = lamp(X, "#22c55e", 0.06); gLamp.g.position.set(-0.4, 0.95, 1.06); gen.add(gLamp.g);
  const smoke = puffs(X, [6.95, 1.95, -1.9], 28, { c: "#4b5563", op: 0.32, size: 0.1, rise: 1.8, drift: -0.6 }); X.g.add(smoke.mesh);
  const tank = X.cyl(0.4, 0.4, 1.5, "#b91c1c", { m: 0.3, seg: 20 }); tank.rotation.z = Math.PI / 2; tank.position.set(7.45, 0.45, 0.6); X.g.add(tank); X.tag(tank, "Түлшний сав (давхар ханатай)");
  const bat = new T.Group(); X.add(bat, 3.4, 0.05, -1.9);
  bat.add(X.rbox(2.0, 1.15, 0.95, 0.04, "#f1f5f9", { r: 0.5 })); X.tag(bat.children[0], "Батерейн хуримтлуур (LFP) + хоёр чиглэлт инвертер");
  const socBg = X.box(1.6, 0.14, 0.02, "#1f2937"); socBg.position.set(0, 0.75, 0.48); bat.add(socBg);
  const socM = own(X, "#22c55e", { e: "#22c55e", ei: 1.4 }), socG = new T.BoxGeometry(1, 0.1, 0.02); socG.translate(0.5, 0, 0); const socBar = new T.Mesh(socG, socM); socBar.position.set(-0.78, 0.82, 0.5); bat.add(socBar);
  const inv = cabinet(X, 0.8, 1.6, 0.6, "#e5e7eb"); X.add(inv, 5.0, 0.05, -2.0); X.tag(inv, "Микрогридийн хянагч (EMS) + сүлжээ бүрдүүлэгч инвертер");
  const iscr = X.screen(0.6, 0.34, { px: 256, bg: "#04110c" }); iscr.mesh.position.set(5.0, 1.2, -1.69); X.g.add(iscr.mesh);
  const winM = own(X, "#fde68a", { e: "#fbbf24", ei: 0 }), gers = [[1.1, 1.45], [2.6, 1.55], [4.1, 1.45], [1.8, 2.65], [3.3, 2.75], [4.8, 2.6]].map(([x, z]) => { const g = ger(X, 0.9, winM); X.add(g.g, x, 0.05, z); X.tag(g.g.children[0], "Ачаалал: сумын төв (айл өрх, сургууль, эмнэлэг)"); return g; });
  const bus = X.box(0.5, 1.3, 0.4, "#64748b", { m: 0.3 }); X.add(bus, 0.6, 0.05, -0.7); X.tag(bus, "0.4 кВ-ын AC шин (холболтын самбар)");
  const flows = {
    pv: flow(X, [[-2.3, 0.25, 0.3], [-0.6, 0.2, -0.2], [0.6, 0.7, -0.5]], 14, 0.05, "#facc15"),
    wt: flow(X, [[-2.8, 0.2, -2.7], [-1.0, 0.2, -1.4], [0.6, 0.9, -0.7]], 14, 0.05, "#38bdf8"),
    bat: flow(X, [[0.6, 0.6, -0.5], [2.4, 0.2, -1.4], [3.4, 0.6, -1.4]], 12, 0.05, "#a78bfa"),
    dg: flow(X, [[6.2, 0.4, -0.8], [3.0, 0.15, -0.3], [0.6, 0.5, -0.5]], 16, 0.05, "#fb923c"),
    ld: flow(X, [[0.6, 0.5, -0.5], [1.6, 0.15, 0.6], [3.0, 0.15, 1.2], [4.3, 0.2, 2.0]], 16, 0.05, "#4ade80"),
  };
  Object.values(flows).forEach((f) => X.g.add(f.mesh));
  X.g.add(X.tube([[-2.3, 0.08, 0.3], [-0.6, 0.06, -0.2], [0.6, 0.06, -0.7]], 0.03, "#1f2937")); X.g.add(X.tube([[0.6, 0.06, -0.7], [2.4, 0.06, -1.4], [3.4, 0.06, -1.5]], 0.03, "#1f2937")); X.g.add(X.tube([[6.2, 0.06, -0.8], [3.0, 0.06, -0.3], [0.6, 0.06, -0.6]], 0.03, "#1f2937"));
  const sun = X.sphere(0.45, basic(X, { c: "#fde047" }), { seg: 20 }); X.g.add(sun);
  const hmi = board(X, 3.8, 2.3, { y: 0.9, px: 1024, bg: "#0b1220" }); X.add(hmi.g, 1.0, 0, -2.75); X.tag(hmi.scr.mesh, "EMS HMI: цагийн тэнцэл, SOC, генераторын төлөв, түлш");
  const lblW = X.label("", [-4.9, 5.4, -2.9]), lblG = X.label("", [6.7, 2.7, -1.3]), lblB = X.label("", [3.4, 1.9, -1.9]), lblL = X.label("", [3.0, 1.5, 2.1]), lblP = X.label("", [-4.8, 1.7, 0.4]);

  // ---- төлөв
  let run = false, tH = 0, day = null, Y = null, OPT = null, cmp = null, base = null, soc0 = 0.6, dirty = true, live = null;
  const recalc = () => { day = simDay(cfgNow(), mon(), soc0, true); };
  function liveAt(t) { if (!day) recalc(); const h = clamp(Math.floor(t), 0, 23), r = day.R[h], f = t - h; return Object.assign({}, r, { s: lerp(r.s0, r.s1, clamp(f, 0, 1)) }); }

  function drawHMI() {
    const r = live || liveAt(tH), cf = cfgNow(), up = tH;
    hmi.scr.set((g, W, H) => {
      hmiHead(g, W, `Микрогрид EMS · ${site().n.split(" (")[0]} · ${MN[mon()]} сар`, cf.strat === "cc" ? "CYCLE-CHARGING" : "LOAD-FOLLOWING", cf.strat === "cc" ? "#7c3aed" : "#0891b2", hhmm(tH));
      const items = [["Ачаалал", nf(r.L, 0) + " кВт", "#e2e8f0"], ["PV", nf(r.ppv, 0) + " кВт", "#facc15"], ["Салхи", `${nf(r.pw, 0)} кВт · ${nf(r.v, 1)} м/с`, "#38bdf8"], ["Дизель", r.on ? `${nf(r.pg, 0)} кВт · ${nf(r.f, 1)} л/ц` : "ЗОГССОН", r.on ? "#fb923c" : "#64748b"],
        ["Батерей", `${r.pbat >= 0 ? "+" : ""}${nf(r.pbat, 0)} кВт`, "#a78bfa"], ["SOC", nf(r.s * 100, 0) + " %", r.s < 0.25 ? "#f87171" : "#86efac"], ["Хаягдал/дутагдал", `${nf(r.dump, 0)} / ${nf(r.un, 0)} кВт`, r.un > 0.5 ? "#f87171" : "#e2e8f0"], ["Өдрийн түлш", nf(sum(day.R.filter((q) => q.h < up).map((q) => q.f)) + (r.on ? r.f * (up - Math.floor(up)) : 0), 0) + " л", "#fdba74"]];
      items.forEach(([k, v, cc], i) => kv(g, 20 + (i % 2) * 196, 78 + Math.floor(i / 2) * 76, k, v, cc, 23));
      const upto = (f) => day.R.filter((q) => q.h <= up).map((q) => [q.h + 0.5, f(q)]);
      const ymax = Math.max(10, ...day.R.map((q) => Math.max(q.L, q.ppv + q.pw + q.pg + Math.max(0, q.pbat)))) * 1.08;
      gplot(g, 404, 62, W - 414, H - 120, [{ pts: day.R.map((q) => [q.h + 0.5, q.L]), c: "#475569", w: 2, dash: [6, 5] }, { pts: upto((q) => q.ppv), c: "#facc15", w: 3 }, { pts: upto((q) => q.pw), c: "#38bdf8", w: 3 }, { pts: upto((q) => q.pg), c: "#fb923c", w: 3 }, { pts: upto((q) => q.pbat), c: "#a78bfa", w: 3 }, { pts: upto((q) => q.s1 * ymax), c: "#4ade80", w: 2, dash: [3, 4] }],
        { xr: [0, 24], yr: [Math.min(0, ...day.R.map((q) => q.pbat)) * 1.1, ymax], dark: true, fs: 17, xt: [0, 6, 12, 18, 24], yl: "кВт", lines: [{ x: tH, c: "#e2e8f0" }] });
      txt(g, "ачаалал · PV · салхи · дизель · батерей · SOC (тасархай)", 404 + 60, H - 34, { f: F(16, 700), c: "#94a3b8" });
      if (Y) { g.fillStyle = "#111827"; g.fillRect(0, H - 96, 396, 96); txt(g, `Жил: RF ${nf(Y.rf * 100, 0)} %  LPSP ${nf(Y.lpsp * 100, 2)} %`, 16, H - 70, { f: F(19, 800), c: "#86efac" }); txt(g, `LCOE ${nf(Y.lcoe, 0)} ₮/кВт·ц · ${nf(Y.fuel / 1000, 1)} м³ түлш`, 16, H - 38, { f: F(19, 800), c: "#fde68a" }); }
    });
  }
  function setChart() {
    X.bars(null);
    const gv = X.p.gv;
    if (gv === "month" && Y) { X.chartCfg({ x: "Сар", y: "Эрчим хүч, МВт·ц/сар", type: "line", series: [{ n: "Ачаалал", c: "#475569" }, { n: "PV", c: "#eab308" }, { n: "Салхи", c: "#0284c7" }, { n: "Дизель", c: "#ea580c" }, { n: "Хангагдаагүй", c: "#dc2626" }], xr: [1, 12], yr: null, lines: [] });
      ["L", "pv", "wt", "dg", "un"].forEach((k, i) => X.plotSet(i, Y.mo.map((q, m) => [m + 1, q[k] / 1000]))); }
    else if (gv === "fuel") { const Pr = Math.max(10, +X.p.dg), a = [], b = []; for (let x = 0.1; x <= 1.0001; x += 0.05) { a.push([x * 100, fuelLh(Pr, x * Pr) / Pr]); b.push([x * 100, fuelLh(Pr, x * Pr) / (x * Pr)]); }
      X.chartCfg({ x: "Генераторын ачаалал P/P_н, %", y: "л/(ц·кВт_н)  ба  л/кВт·ц", type: "line", series: [{ n: "Түлшний зарцуулалт F/P_н", c: "#ea580c" }, { n: "Хувийн зарцуулалт F/P", c: "#7c3aed" }], xr: [0, 100], yr: [0, 1.2], lines: [{ x: 30, n: "P_min 30 %", c: "#dc2626" }] });
      X.plotSet(0, a); X.plotSet(1, b); }
    else if (gv === "opt" && OPT) { X.chartCfg({ x: "PV, кВт", y: "LCOE, ₮/кВт·ц", type: "line", series: OPT.ebs.map((e, i) => ({ n: `Батерей ${e} кВт·ц`, c: PALH[i % PALH.length] })), xr: null, yr: null, lines: OPT.best ? [{ x: OPT.best.pv, n: "оновчтой", c: "#16a34a" }] : [] });
      OPT.ebs.forEach((e, i) => X.plotSet(i, OPT.res.filter((r) => r.eb === e && r.lpsp <= +X.p.lim / 100 + 1e-9 && Number.isFinite(r.lcoe)).map((r) => [r.pv, r.lcoe]))); }
    else { if (!day) recalc(); X.chartCfg({ x: "Цаг", y: "Чадал, кВт", type: "line", series: [{ n: "Ачаалал", c: "#475569" }, { n: "PV", c: "#eab308" }, { n: "Салхи", c: "#0284c7" }, { n: "Дизель", c: "#ea580c" }, { n: "Батерей (+ ялгаралт)", c: "#7c3aed" }, { n: "Хаягдал", c: "#94a3b8" }, { n: "Хангагдаагүй", c: "#dc2626" }], xr: [0, 24], yr: null, lines: [] });
      X.plotSet(0, stair(day.R.map((q) => q.L))); X.plotSet(1, stair(day.R.map((q) => q.ppv))); X.plotSet(2, stair(day.R.map((q) => q.pw))); X.plotSet(3, stair(day.R.map((q) => q.pg))); X.plotSet(4, stair(day.R.map((q) => q.pbat))); X.plotSet(5, stair(day.R.map((q) => q.dump))); X.plotSet(6, stair(day.R.map((q) => q.un))); }
  }
  const PALH = ["#64748b", "#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed"];
  const rowY = (tag, c, y, note) => X.row([tag, nf(c.pv, 0), nf(c.wt, 0), nf(c.dg, 0), nf(c.eb, 0), nf(y.fuel, 0), nf(y.rf * 100, 1), nf(y.lpsp * 100, 2), Number.isFinite(y.lcoe) ? nf(y.lcoe, 0) : "—", note || ""]);
  function doYear() {
    const c = cfgNow(); Y = year(c); base = base || year(cfgNow({ pv: 0, wt: 0, eb: 0, dg: Math.max(c.dg, Math.ceil((Math.max(...load(0)) * 1.15) / 10) * 10), flt: "none" }));
    rowY(`Жил (${c.strat === "cc" ? "CC" : "LF"})`, c, Y, `PV ${nf(Y.pv / 1000, 0)} · салхи ${nf(Y.wt / 1000, 0)} · ДЦ ${nf(Y.dg / 1000, 0)} МВт·ц; ${nf(Y.hrs, 0)} моточас, ${nf(Y.starts, 0)} асаалт; хаягдал ${nf(Y.exc * 100, 1)} %; CO₂ ${nf(Y.co2, 0)} т`);
    X.result(`<b>Жилийн хураангуй (12 төлөөлөх өдөр × хоногийн тоо = 8760 ц):</b> ачаалал ${nf(Y.L / 1000, 0)} МВт·ц, сэргээгдэх эх үүсвэрийн хувь <b>RF = ${nf(Y.rf * 100, 1)} %</b>, LPSP = <b>${nf(Y.lpsp * 100, 2)} %</b>, түлш ${nf(Y.fuel, 0)} л/жил (зөвхөн дизельтэй үед ${nf(base.fuel, 0)} л), CO₂ ${nf(Y.co2, 0)} т (−${nf(base.co2 - Y.co2, 0)} т).
      Хөрөнгө оруулалт ${mln(Y.capex)} сая ₮, жилийн нийт зардал ${mln(Y.ann)} сая ₮ (түлш ${mln(Y.fuelC)}) → <b>LCOE = ${nf(Y.lcoe, 0)} ₮/кВт·ц</b> (зөвхөн дизель: ${nf(base.lcoe, 0)} ₮/кВт·ц). Генераторын нас ${nf(Y.lifeDG, 1)} жил, батерейн нас ${nf(Y.lifeB, 1)} жил (дамжуулсан энергиэр).`);
    X.setParam("gv", "month"); X.step(3);
  }
  const I = {
    title: "Hybrid PV–салхи–дизель–батерей арлын систем: цагийн тэнцэл, диспетчерийн стратеги, LPSP, түлшний муруй, хэмжээ оновчлол, LCOE",
    goal: "Төвлөрсөн сүлжээнээс тусгаарлагдсан сумын төвийн <b>hybrid микрогрид</b>-ийн цаг бүрийн эрчим хүчний тэнцлийг (ачаалал = PV + салхи + дизель ± батерей − хаягдал + дутагдал) загварчлах; <b>load-following</b> ба <b>cycle-charging</b> диспетчерийг харьцуулах; дизелийн <b>түлшний муруй</b> F = F₀·P<sub>н</sub> + F₁·P-ийн хэсэгчилсэн ачааллын үр ашгийг үнэлэх; 12 төлөөлөх өдрөөр жилийн хураангуйг (RF, <b>LPSP</b>, түлш, CO₂) гаргах; PV ба батерейн хэмжээг <b>сканнердаж</b> LPSP-ийн хязгаар дотор хамгийн бага <b>LCOE</b>-г олох.",
    kit: ["PV массив (налуу = өргөрөг), салхин турбинууд (30 м)", "Дизель генератор + түлшний сав, батерейн хуримтлуур (LFP) + сүлжээ бүрдүүлэгч инвертер", "Микрогридийн хянагч (EMS), 0.4 кВ-ын шин, ачаалал (айл өрх, нийтийн байгууллага)", "Цаг уурын өгөгдөл (GHI, салхи, температур), түлшний тоолуур, тоолуурууд"],
    theory: "<p><b>Эх үүсвэрүүд:</b> PV: P = P<sub>pk</sub>·(G<sub>POA</sub>/1000)·[1 + γ(T<sub>c</sub> − 25)]·η<sub>BOS</sub>, T<sub>c</sub> = T<sub>a</sub> + G·(NOCT − 20)/800; налуу гадаргуугийн цацраг G<sub>POA</sub> = G<sub>b</sub>·R<sub>b</sub> + G<sub>d</sub>(1 + cos β)/2 + G·ρ(1 − cos β)/2 (Эрбсийн задаргаа). Салхи: v<sub>h</sub> = v<sub>10</sub>·(h/10)<sup>α</sup>, α ≈ 0.14; P = P<sub>н</sub>·(v³ − v<sub>эх</sub>³)/(v<sub>н</sub>³ − v<sub>эх</sub>³)·ρ/ρ₀, ρ = 1.225·e<sup>−z/8400</sup>·288/T (өндөрлөгт 15–20 % бага).</p>" +
      "<p><b>Дизель:</b> F = F₀·P<sub>н</sub> + F₁·P (л/ц), F₀ = 0.0815, F₁ = 0.246 л/(ц·кВт) ⇒ бага ачаалалд хувийн зарцуулалт F/P огцом өснө; P<sub>min</sub> ≈ 30 % (нүүрстөрөгч хуримтлагдах «wet stacking»). η = P/(F·9.9 кВт·ц/л); CO₂ = 2.68 кг/л.</p>" +
      "<p><b>Диспетчер:</b> цэвэр ачаалал P<sub>net</sub> = L − P<sub>PV</sub> − P<sub>WT</sub>. <i>Load-following</i> — генератор зөвхөн P<sub>net</sub>-ийг хангах хэмжээгээр ажиллаж батерейг цэнэглэхгүй (бага ачаалал, олон цаг). <i>Cycle-charging</i> — асвал нэрлэсэн чадлаар ажиллаж илүүдлээр батерейг SOC<sub>sp</sub> = 80 % хүртэл цэнэглэнэ (цөөн цаг, өндөр η, батерейн дамжуулалт их). Батерей SOC ∈ [20, 100] %, η<sub>RT</sub> = 92 %, 0.5C.</p>" +
      "<p><b>Үзүүлэлтүүд:</b> LPSP = ΣE<sub>дутагдал</sub>/ΣE<sub>ачаалал</sub>; RF = 1 − E<sub>ДЦ</sub>/E<sub>хангасан</sub>; хаягдал (excess) энерги; LCOE = (Σ CAPEX<sub>i</sub>·CRF(i, n<sub>i</sub>) + O&M + түлш)/E<sub>хангасан</sub>, CRF = i(1+i)<sup>n</sup>/((1+i)<sup>n</sup> − 1), i = 8 %; генераторын нас 15 000 моточас, батерейн нас дамжуулсан энергиэр (3000 EFC). <b>Хэмжээ оновчлол</b> — HOMER-ийн хайлтын орон зайн аргаар PV × батерейг сканнердаж LPSP ≤ хязгаартай хамгийн бага LCOE (NPC)-г сонгоно.</p>",
    safety: "Дизель генераторын утааны хий (CO) — битүү өрөөнд ажиллуулахгүй; түлшний савны орчинд гал гаргахгүй, асгаралтын тавиуртай; PV массивын DC хэлхээ нарны гэрэлд үргэлж хүчдэлтэй; салхин турбинд салхи 15 м/с-ээс их үед авирахгүй, тоормослож түгжинэ; батерейн контейнерийн гал унтраах систем.",
    steps: ["Байршил, сар, ачааллыг сонгож төлөөлөх өдрийн цагийн тэнцлийг гаргана", "Өдрийн диспетчерийг ажиллуулж PV, салхи, дизель, батерейн урсгал, SOC-ийг ажиглана", "Дизелийн түлшний муруй, хэсэгчилсэн ачааллын хувийн зарцуулалтыг шинжилнэ", "Жилийн хураангуй (8760 ц) — RF, LPSP, түлш, CO₂, LCOE-г тооцно", "Load-following ба cycle-charging стратегийг харьцуулна", "PV × батерейн хэмжээг сканнердаж LPSP-ийн хязгаар дахь хамгийн бага LCOE-г олно", "Гэмтэл (дизель, турбин, тоос, батерей) оруулж LPSP-д үзүүлэх нөлөөг үнэлнэ"],
    params: [
      { k: "site", n: "Байршил", opts: Object.entries(HSITE).map(([k, v]) => [k, v.n]), v: "gobi" },
      { k: "mon", n: "Төлөөлөх өдөр (сар)", opts: MN.map((n, i) => [String(i), n + " сар"]), v: "6" },
      { k: "Ld", n: "Өдрийн хэрэглээ", u: "кВт·ц/өдөр", min: 500, max: 8000, step: 100, v: 2400 },
      { k: "pv", n: "PV хүчин чадал", u: "кВт", min: 0, max: 1500, step: 10, v: 300 },
      { k: "wt", n: "Салхин турбин", u: "кВт", min: 0, max: 900, step: 50, v: 150 },
      { k: "dg", n: "Дизель генератор P_н", u: "кВт", min: 0, max: 600, step: 10, v: 200 },
      { k: "eb", n: "Батерейн багтаамж", u: "кВт·ц", min: 0, max: 4000, step: 50, v: 800 },
      { k: "strat", n: "Диспетчерийн стратеги", opts: [["lf", "Load-following (LF)"], ["cc", "Cycle-charging (CC)"]], v: "lf" },
      { k: "fp", n: "Дизель түлшний үнэ (хүргэлттэй)", u: "₮/л", min: 2000, max: 6000, step: 50, v: 3400 },
      { k: "lim", n: "LPSP-ийн хязгаар (оновчлол)", opts: [["0", "0 %"], ["0.5", "0.5 %"], ["1", "1 %"], ["2", "2 %"], ["5", "5 %"]], v: "1" },
      { k: "flt", n: "Гэмтэл оруулах", opts: [["none", "Гэмтэлгүй"], ["dg", "Дизель генератор эвдэрсэн"], ["wtg", "Салхин турбин зогссон"], ["soil", "PV тоос, цас (−30 %)"], ["bat", "Батерейн тал нь тасарсан"]], v: "none" },
      { k: "spd", n: "Симуляцийн хурд", opts: [["0.5", "0.5 ц/с"], ["1", "1 ц/с"], ["2", "2 ц/с"], ["4", "4 ц/с"]], v: "1" },
      { k: "gv", n: "График", opts: [["day", "Цагийн тэнцэл (өдөр)"], ["month", "Сарын эрчим хүч (жил)"], ["fuel", "Дизелийн түлшний муруй"], ["opt", "Оновчлол: LCOE(PV, батерей)"]], v: "day" },
    ],
    actions: [{ k: "run", n: "Өдрийн диспетчер", icon: "play", pri: true }, { k: "year", n: "Жилийн хураангуй (8760 ц)", icon: "board" }, { k: "cmp", n: "LF ↔ CC харьцуулах", icon: "shuffle" },
      { k: "opt", n: "Хэмжээ оновчлох (скан)", icon: "search" }, { k: "apply", n: "Оновчтой хэмжээг хэрэглэх", icon: "check" }, { k: "fuel", n: "Түлшний муруй хэмжих", icon: "fire" }],
    chart: { x: "Цаг", y: "Чадал, кВт", type: "line", series: [{ n: "Ачаалал" }] },
    cols: ["Тохиргоо", "PV, кВт", "Салхи, кВт", "ДЦ, кВт", "Батерей, кВт·ц", "Түлш, л", "RF, %", "LPSP, %", "LCOE, ₮/кВт·ц", "Тайлбар"],
    view: { pos: [0.4, 8.6, 16.8], target: [0, 1.6, -0.5] },
    reset() { run = false; tH = 0; soc0 = 0.6; Y = OPT = cmp = base = null; live = null; for (const k in WX) delete WX[k]; recalc(); X.act("run", { on: false, n: "Өдрийн диспетчер" }); X.act("apply", { disabled: true }); X.result(null); setChart(); dirty = true; },
    onParam(k) {
      if (k === "site") for (const q in WX) delete WX[q];
      if (k !== "gv" && k !== "spd" && k !== "lim") { recalc(); Y = null; if (k !== "fp") base = null; }
      if (k === "mon" || k === "site" || k === "Ld") X.step(0);
      if (k === "flt" && X.p.flt !== "none") { X.step(6); const y = year(cfgNow()); X.note(`Гэмтэл: ${{ dg: "дизель генератор ажиллахгүй", wtg: "салхин турбин зогссон", soil: "PV гарц 30 % буурсан", bat: "батерейн багтаамж 50 %" }[X.p.flt]} → жилийн LPSP ${nf(y.lpsp * 100, 2)} %, RF ${nf(y.rf * 100, 1)} %.`, y.lpsp > +X.p.lim / 100); }
      setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "run") { run = !run; if (run && tH >= 23.99) { tH = 0; soc0 = day ? day.s : soc0; recalc(); } X.act("run", { on: run, n: run ? "Зогсоох" : "Өдрийн диспетчер" }); X.setParam("gv", "day"); X.step(1); }
      else if (k === "year") doYear();
      else if (k === "cmp") { const a = year(cfgNow({ strat: "lf" })), b = year(cfgNow({ strat: "cc" })); cmp = { a, b };
        rowY("Load-following", cfgNow(), a, `${nf(a.hrs, 0)} моточас, ${nf(a.starts, 0)} асаалт, дундаж ачаалал ${nf((a.dg / Math.max(1, a.hrs) / Math.max(1, +X.p.dg)) * 100, 0)} %, батерейн дамжуулалт ${nf(a.dis / 1000, 0)} МВт·ц`);
        rowY("Cycle-charging", cfgNow(), b, `${nf(b.hrs, 0)} моточас, ${nf(b.starts, 0)} асаалт, дундаж ачаалал ${nf((b.dg / Math.max(1, b.hrs) / Math.max(1, +X.p.dg)) * 100, 0)} %, батерейн дамжуулалт ${nf(b.dis / 1000, 0)} МВт·ц`);
        const w = a.lcoe <= b.lcoe ? "Load-following" : "Cycle-charging";
        X.note(`${w} хямд: LF ${nf(a.lcoe, 0)} ↔ CC ${nf(b.lcoe, 0)} ₮/кВт·ц, түлш ${nf(a.fuel, 0)} ↔ ${nf(b.fuel, 0)} л. CC генераторыг өндөр ачаалалд (сайн η) цөөн цаг ажиллуулж, батерейг илүү элэгдүүлнэ; LF нь PV/салхи их үед илүү.`); X.step(4); }
      else if (k === "opt") { OPT = optimize(); X.act("apply", { disabled: !OPT.best });
        if (OPT.best) { const b = OPT.best; X.row([`Оновчтой (LPSP ≤ ${X.p.lim} %)`, nf(b.pv, 0), X.p.wt, X.p.dg, nf(b.eb, 0), nf(b.fuel, 0), nf(b.rf * 100, 1), nf(b.lpsp * 100, 2), nf(b.lcoe, 0), `${OPT.res.length} хувилбар сканнердсан`]);
          X.note(`Оновчтой: PV ${b.pv} кВт, батерей ${b.eb} кВт·ц → LCOE ${nf(b.lcoe, 0)} ₮/кВт·ц, RF ${nf(b.rf * 100, 0)} %. «Оновчтой хэмжээг хэрэглэх»-ээр тохируулна уу.`); }
        else X.note(`LPSP ≤ ${X.p.lim} %-ийг хангах хувилбар олдсонгүй — дизелийн чадал эсвэл салхийг нэмнэ үү.`, true);
        X.setParam("gv", "opt"); X.step(5); }
      else if (k === "apply") { if (!OPT?.best) return; X.setParam("pv", OPT.best.pv); X.setParam("eb", OPT.best.eb); recalc(); doYear(); X.note("Оновчтой хэмжээг хэрэглэлээ — жилийн хураангуйг дахин тооцов."); }
      else if (k === "fuel") { const Pr = Math.max(10, +X.p.dg); [0.1, 0.25, 0.3, 0.5, 0.75, 1.0].forEach((x) => { const F = fuelLh(Pr, x * Pr); X.row([`ДЦ ${nf(x * 100, 0)} % ачаалал`, "—", "—", nf(Pr, 0), "—", nf(F, 1) + " л/ц", "—", "—", "—", `${nf(F / (x * Pr), 3)} л/кВт·ц, η = ${nf((x * Pr) / (F * DIESEL_KWH) * 100, 1)} %`]); });
        X.setParam("gv", "fuel"); X.note(`${Pr} кВт генератор: сул явалтад ч F₀·P_н = ${nf(DG_F0 * Pr, 1)} л/ц зарцуулна. 25 % ачаалалд хувийн зарцуулалт ${nf(fuelLh(Pr, 0.25 * Pr) / (0.25 * Pr), 2)} л/кВт·ц, 100 %-д ${nf(fuelLh(Pr, Pr) / Pr, 2)} л/кВт·ц.`); X.step(2); }
      setChart(); dirty = true;
    },
    tick(dt) {
      if (run) { tH += dt * +X.p.spd;
        if (tH >= 24) { tH = 24 - 1e-6; run = false; X.act("run", { on: false, n: "Дараагийн өдөр" }); const d = day;
          X.row([`Өдөр: ${MN[mon()]} сар (${X.p.strat === "cc" ? "CC" : "LF"})`, X.p.pv, X.p.wt, X.p.dg, X.p.eb, nf(d.fuel, 0), nf((1 - d.dg / Math.max(1, d.L - d.un)) * 100, 1), nf((d.un / Math.max(1, d.L)) * 100, 2), "—", `PV ${nf(d.pv, 0)}, салхи ${nf(d.wt, 0)}, ДЦ ${nf(d.dg, 0)} кВт·ц; ${d.hrs} моточас, ${d.starts} асаалт; хаягдал ${nf(d.dump, 0)} кВт·ц`]); X.step(1); }
        if (gH(dt)) setChart(); }
      live = liveAt(tH); const r = live, sc = Math.max(1, +X.p.Ld / 24);
      // нар: цагийн өнцгөөр нумаар (зүүнээс баруун тийш харагдана)
      const w = ((tH - 12) * 15 * Math.PI) / 180, el = Math.max(-0.3, Math.cos(w) * 0.85 - 0.15); sun.position.set(-7 * Math.sin(w), 1.2 + 6.2 * Math.max(0, el), -4.2); sun.visible = el > 0 && r.G > 5;
      wts.forEach((t, i) => { t.g.visible = i < Math.ceil(+X.p.wt / 100); t.rotor.rotation.z -= dt * (X.p.flt === "wtg" ? 0 : r.pw > 0 ? 2 + r.v * 0.6 : r.v > 1.5 ? 0.6 : 0); });
      rows.forEach((rw, i) => (rw.g.visible = i < Math.ceil(+X.p.pv / 150)));
      gen.visible = +X.p.dg > 0; gfan.rotation.z += dt * (r.on ? 25 : 0); smoke.set(r.on ? 0.3 + 0.7 * (r.pg / Math.max(1, +X.p.dg)) : 0); smoke.tick(dt); gLamp.set(true, X.p.flt === "dg" ? "#ef4444" : r.on ? "#22c55e" : "#64748b");
      bat.visible = +X.p.eb > 0; socBar.scale.x = Math.max(0.01, 1.56 * r.s); socM.emissive.copy(X.col(r.s < 0.25 ? "#f59e0b" : "#22c55e")); socM.color.copy(socM.emissive);
      winM.emissiveIntensity = (tH < 7.5 || tH > 18) ? 1.8 * (1 - r.un / Math.max(1e-6, r.L)) : 0.15;
      flows.pv.set(r.ppv > 1, 0.2 + r.ppv / sc * 0.2); flows.wt.set(r.pw > 1, 0.2 + r.pw / sc * 0.2); flows.dg.set(r.pg > 1, 0.2 + r.pg / sc * 0.2); flows.bat.set(Math.abs(r.pbat) > 1, (r.pbat > 0 ? -1 : 1) * (0.2 + Math.abs(r.pbat) / sc * 0.2)); flows.ld.set(r.L - r.un > 1, 0.2 + r.L / sc * 0.15, r.un > 0.5 ? "#f87171" : "#4ade80");
      Object.values(flows).forEach((f) => f.tick(dt));
      if (gT(dt) || dirty) { dirty = false; drawHMI();
        setL(iscr, [`SOC ${nf(r.s * 100, 0)} %`, `${r.pbat >= 0 ? "ЯЛГ" : "ЦЭН"} ${nf(Math.abs(r.pbat), 0)} кВт`]);
        lblW.set(`Салхи ${nf(r.v, 1)} м/с → ${nf(r.pw, 0)} кВт`); lblG.set(X.p.flt === "dg" ? "ДЦ: ЭВДЭРСЭН" : r.on ? `ДЦ ${nf(r.pg, 0)} кВт · ${nf(r.f, 1)} л/ц` : "ДЦ: зогссон"); lblB.set(`SOC ${nf(r.s * 100, 0)} % · ${r.pbat >= 0 ? "+" : ""}${nf(r.pbat, 0)} кВт`);
        lblL.set(`${hhmm(tH)} · ачаалал ${nf(r.L, 0)} кВт${r.un > 0.5 ? ` · ДУТАГДАЛ ${nf(r.un, 0)}` : ""}`); lblP.set(`PV ${nf(r.ppv, 0)} кВт · G ${nf(r.G, 0)} Вт/м²`); }
    },
    read() {
      const r = live || liveAt(tH), d = day, y = Y;
      return [["Цаг / сар", `${hhmm(tH)} · ${MN[mon()]} сар`], ["Ачаалал / цэвэр ачаалал", `${nf(r.L, 0)} / ${nf(r.L - r.ppv - r.pw, 0)} кВт`], ["PV (G_POA, T_a)", `${nf(r.ppv, 0)} кВт (${nf(r.G, 0)} Вт/м², ${nf(r.Ta, 0)} °C)`], ["Салхи (v₁₀)", `${nf(r.pw, 0)} кВт (${nf(r.v, 1)} м/с)`],
        ["Дизель", r.on ? `${nf(r.pg, 0)} кВт · ${nf(r.f, 1)} л/ц (${nf((r.pg / Math.max(1, +X.p.dg)) * 100, 0)} %)` : "зогссон"], ["Батерей / SOC", `${nf(r.pbat, 0)} кВт / ${nf(r.s * 100, 0)} %`],
        ["Хаягдал / дутагдал", `${nf(r.dump, 0)} / ${nf(r.un, 0)} кВт`], ["Өдөр: түлш / моточас", `${nf(d.fuel, 0)} л / ${d.hrs} ц (${d.starts} асаалт)`], ["Өдөр: RF / LPSP", `${nf((1 - d.dg / Math.max(1, d.L - d.un)) * 100, 1)} % / ${nf((d.un / Math.max(1, d.L)) * 100, 2)} %`],
        ["Жил: RF / LPSP", y ? `${nf(y.rf * 100, 1)} % / ${nf(y.lpsp * 100, 2)} %` : "— («Жилийн хураангуй»)"], ["Жил: түлш / CO₂", y ? `${nf(y.fuel, 0)} л / ${nf(y.co2, 0)} т` : "—"], ["LCOE / NPC", y ? `${nf(y.lcoe, 0)} ₮/кВт·ц / ${mln(y.npc)} сая ₮` : "—"]];
    },
    busy: () => run,
    snap: () => ({ run, tH, soc0 }),
    load(s) { if (!s) return; run = !!s.run; tH = clamp(fin(+s.tH), 0, 24 - 1e-6); soc0 = clamp(fin(+s.soc0, 0.6), 0, 1); recalc(); X.act("run", { on: run, n: run ? "Зогсоох" : "Өдрийн диспетчер" }); setChart(); dirty = true; },
  };
  shadow(gen); shadow(bat); shadow(inv); rows.forEach((r) => shadow(r.g)); wts.forEach((t) => shadow(t.g));
  return I;
};

/* ======================= gti — сүлжээнд холбогдох инвертер (систем түвшин) ======================= */
// Сүлжээний стандартын тохиргоо: хүчдэл [pu, хугацаа с], давтамж [Гц, с], LVRT муруй [[t, U_min], …] (null — LVRT шаардлагагүй)
const GSTD = {
  ieee: { n: "IEEE 1547-2018 (Cat II, 50 Гц-д шилжүүлсэн)", ov: [[1.2, 0.16], [1.1, 2.0]], uv: [[0.45, 0.16], [0.7, 10]], of: [[52, 0.16], [51.2, 300]], uf: [[47, 0.16], [48.8, 300]], rocof: 2.0,
    lvrt: [[0, 0.3], [0.32, 0.3], [0.32, 0.45], [3, 0.45], [3, 0.65], [10, 0.65]], k: 0, isl: 2.0 },
  iec: { n: "IEC 61727 / IEC 62116 (LVRT-гүй)", ov: [[1.35, 0.05], [1.1, 2.0]], uv: [[0.5, 0.1], [0.85, 2.0]], of: [[51, 0.2]], uf: [[49, 0.2]], rocof: 0, lvrt: null, k: 0, isl: 2.0 },
  rfg: { n: "EN 50549-1 / ENTSO-E RfG (тип B)", ov: [[1.15, 0.1], [1.1, 3.0]], uv: [[0.15, 0.15], [0.85, 3.0]], of: [[52, 0.1]], uf: [[47.5, 0.1]], rocof: 2.0,
    lvrt: [[0, 0.05], [0.15, 0.05], [0.15, 0.7], [1.5, 0.85], [3, 0.85]], k: 2, isl: 2.0 },
};
const TOPO = { "2l": { n: "2 түвшний IGBT (Si)", p0: 0.0045, k1: 0.011, k2: 0.012, vmin: 620 }, "3l": { n: "3 түвшний T-type IGBT", p0: 0.004, k1: 0.0065, k2: 0.0095, vmin: 620 }, sic: { n: "SiC MOSFET 2 түвшин", p0: 0.003, k1: 0.0042, k2: 0.008, vmin: 620 } };
const EU_W = [[0.05, 0.03], [0.1, 0.06], [0.2, 0.13], [0.3, 0.1], [0.5, 0.48], [1, 0.2]], CEC_W = [[0.1, 0.04], [0.2, 0.05], [0.3, 0.12], [0.5, 0.21], [0.75, 0.53], [1, 0.05]];
const SN_GTI = 100; // кВА — инвертерийн нэрлэсэн чадал

ME.gti = (X) => {
  const gT = gate(6);
  const topo = () => TOPO[X.p.topo] || TOPO["2l"], std = () => GSTD[X.p.std] || GSTD.ieee;
  // ---- PV модуль (550 Вт): ил хэлбэрийн нэг диодын ойролцоолол I = I_sc[1 − C₁(e^{V/(C₂V_oc)} − 1)]
  const M = { Isc: 14.0, Voc: 49.6, Imp: 13.2, Vmp: 41.6 }, C2 = (M.Vmp / M.Voc - 1) / Math.log(1 - M.Imp / M.Isc), C1 = (1 - M.Imp / M.Isc) * Math.exp(-M.Vmp / (C2 * M.Voc));
  const modP = (G, Tc) => ({ Isc: Math.max(1e-4, (M.Isc * G) / 1000 * (1 + 0.0005 * (Tc - 25))), Voc: Math.max(1, M.Voc * (1 - 0.0027 * (Tc - 25)) * (1 + 0.045 * Math.log(Math.max(G, 5) / 1000))) });
  const modV = (m, I) => (I >= m.Isc ? -0.7 : C2 * m.Voc * Math.log(1 + (1 - I / m.Isc) / C1));
  let Gnow = 850, curve = [], Pmp = 0, Vmp = 0, Voc = 0, cKey = "";
  function buildCurve() {
    const G = Math.max(5, Gnow), Ta = +X.p.Ta, Tc = Ta + (G * 25) / 800, Ns = +X.p.ns, Np = +X.p.np, nsh = Math.round((Ns * +X.p.shade) / 100);
    const key = [nf(G, 1), Ta, Ns, Np, nsh].join("|"); if (key === cKey) return; cKey = key;
    const u = modP(G, Tc), s = modP(G * 0.2, Tc - 5), pts = [];
    for (let i = 0; i <= 240; i++) { const I = (u.Isc * i) / 240 * 0.9999, V = (Ns - nsh) * modV(u, I) + nsh * modV(s, I); if (V > 0) pts.push([V, I * Np, V * I * Np]); }
    pts.sort((a, b) => a[0] - b[0]); curve = pts; Pmp = 0; Vmp = 0; for (const p of pts) if (p[2] > Pmp) { Pmp = p[2]; Vmp = p[0]; } Voc = pts.length ? pts[pts.length - 1][0] : 0;
  }
  const Pat = (V) => { const c = curve; if (!c.length || V >= c[c.length - 1][0]) return 0; if (V <= c[0][0]) return c[0][2] * (V / Math.max(1, c[0][0])); let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m][0] <= V) lo = m; else hi = m; } const t = (V - c[lo][0]) / Math.max(1e-9, c[hi][0] - c[lo][0]); return lerp(c[lo][2], c[hi][2], t); };
  const vocCold = () => +X.p.ns * M.Voc * (1 - 0.0027 * (Math.min(+X.p.Ta, 25) - 25)) * 1.0;
  // ---- ашигт үйл: P_алд = p₀ + k₁·(U_dc/700)·p + k₂·p² (нэгжээр)
  const etaAt = (p, Vdc = 700) => { const t = topo(); return p > 1e-4 ? p / (p + t.p0 + t.k1 * (Vdc / 700) * p + t.k2 * p * p) : 0; };
  const euro = (Vdc) => sum(EU_W.map(([p, w]) => w * etaAt(p, Vdc))), cec = (Vdc) => sum(CEC_W.map(([p, w]) => w * etaAt(p, Vdc)));
  // ---- сүлжээний тал: V_pcc ≈ V_g + R·P + X·Q (pu, инвертерийн суурь), Volt–VAR/Volt–Watt-ийн давталт
  const vvQ = (V) => (V <= 0.92 ? 0.44 : V < 0.98 ? (0.44 * (0.98 - V)) / 0.06 : V <= 1.02 ? 0 : V < 1.08 ? (-0.44 * (V - 1.02)) / 0.06 : -0.44);
  const vwP = (V) => (V <= 1.06 ? 1 : V >= 1.1 ? 0.2 : 1 - (0.8 * (V - 1.06)) / 0.04);
  function gridOp(pAvail) {
    const Z = 1 / +X.p.scr, xr = +X.p.xr, Rg = Z / Math.sqrt(1 + xr * xr), Xg = Rg * xr, Vg = +X.p.vg, mode = X.p.qm; let V = Vg, P = pAvail, Q = 0, lim = 1;
    for (let i = 0; i < 40; i++) {
      let q = mode === "pf" ? -P * Math.tan(Math.acos(0.95)) : mode === "vv" || mode === "vvw" ? vvQ(V) : 0;
      lim = mode === "vvw" ? vwP(V) : 1; let p = Math.min(pAvail, lim);
      if (mode === "vv" || mode === "vvw") p = Math.min(p, Math.sqrt(Math.max(0, 1 - q * q))); else q = Math.sign(q) * Math.min(Math.abs(q), Math.sqrt(Math.max(0, 1 - p * p)));
      const Vn = Vg + Rg * p + Xg * q; V = lerp(V, Vn, 0.5); P = p; Q = q;
    }
    return { V, P, Q, Vg, Rg, Xg, curtail: pAvail - P, lim };
  }
  // ---- төлөв
  let mppt = true, Vref = 600, dir = 1, pPrev = 0, itT = 0, scanT = 0, traj = [], effT = 0, effAcc = [0, 0], test = "none", trace = null, ndz = null, thdD = null, effD = null, brk = true, flashT = 0, dirty = true, op = null, simT = 0, tripMsg = "";

  // ---- PLL (SRF-PLL, PI: K_p = 2ζω_n, K_i = ω_n², ζ = 0.707)
  function pllSim() {
    const ev = X.p.pev, wn = TAU * +X.p.bw, kp = 2 * 0.707 * wn, ki = wn * wn, dt = 5e-5, N = 6000, w0 = TAU * 50, tE = 0.05, out = [], fr = [];
    let th = 0, thh = 0, integ = 0, settle = null, maxE = 0, rip = [Infinity, -Infinity], fRip = [Infinity, -Infinity];
    for (let i = 0; i < N; i++) {
      const t = i * dt, on = t >= tE, wg = w0 + (ev === "freq" && on ? TAU * 1.0 : 0); th += wg * dt;
      const thg = th + (ev === "phase" && on ? (30 * Math.PI) / 180 : 0);
      let vq = Math.sin(thg - thh); if (ev === "harm" && on) vq += 0.05 * Math.sin(6 * w0 * t); if (ev === "unbal" && on) vq += 0.1 * Math.sin(2 * w0 * t + 0.4);
      const piO = kp * vq + integ; integ += ki * vq * dt; thh += (w0 + piO) * dt;
      let e = ((thg - thh) * 180) / Math.PI; e = ((((e + 180) % 360) + 360) % 360) - 180; const f = (w0 + piO) / TAU;
      if (on) { maxE = Math.max(maxE, Math.abs(e)); if (Math.abs(e) > 2) settle = null; else if (settle == null) settle = t - tE; }
      if (t > 0.25) { rip[0] = Math.min(rip[0], e); rip[1] = Math.max(rip[1], e); fRip[0] = Math.min(fRip[0], f); fRip[1] = Math.max(fRip[1], f); }
      if (i % 20 === 0) { out.push([t * 1000, e]); fr.push([t * 1000, f]); }
    }
    return { e: out, f: fr, maxE, settle, rip: rip[1] - rip[0], fRip: fRip[1] - fRip[0], kp, ki };
  }
  // ---- арлын горим: RLC ачаалал (Q_f = 1), инвертер — тогтмол P гүйдлийн эх үүсвэр, SFS-ийн эерэг эргэх холбоо
  function islandSim(dP, dQ, meth, fine = true) {
    const S = std(), P = clamp(op ? op.P : 1, 0.05, 1), Pl = P * (1 + dP), Qf = 1, QL0 = Qf * Pl + (dQ * P) / 2, QC0 = Qf * Pl - (dQ * P) / 2, dt = fine ? 0.002 : 0.005, tO = 0.2, tEnd = fine ? 3.0 : 2.4;
    let f = 50, V = op ? op.V : 1, Vt = V, tr = null, cnt = {}, fPrev = 50, rc = 0; const out = [];
    const feq = (Qinv, VV) => { let a = 30, b = 80; for (let k = 0; k < 40; k++) { const m = (a + b) / 2, g = VV * VV * (QL0 * (50 / m) - QC0 * (m / 50)) - Qinv; if (g > 0) a = m; else b = m; } return (a + b) / 2; };
    for (let t = 0; t <= tEnd + 1e-9; t += dt) {
      if (t >= tO && !tr) {
        Vt = clamp(Math.sqrt(P / Math.max(0.05, Pl)), 0, 2);
        const th = meth === "sfs" ? (Math.PI / 2) * (0.01 + 0.05 * (f - 50)) : 0, Qinv = P * Math.tan(clamp(th, -1.3, 1.3));
        const fe = feq(Qinv, V); f += (fe - f) * clamp(dt / 0.04, 0, 1); V += (Vt - V) * clamp(dt / 0.02, 0, 1);
        const rocof = (f - fPrev) / dt; fPrev = f;
        const chk = (k, c, tc) => { cnt[k] = c ? (cnt[k] || 0) + dt : 0; if (cnt[k] >= tc - 1e-9 && !tr) tr = { t: t - tO, why: k }; };
        S.ov.forEach(([v, tc], i) => chk(`U > ${v} pu`, V > v, tc)); S.uv.forEach(([v, tc], i) => chk(`U < ${v} pu`, V < v, tc));
        S.of.forEach(([v, tc]) => chk(`f > ${v} Гц`, f > v, tc)); S.uf.forEach(([v, tc]) => chk(`f < ${v} Гц`, f < v, tc));
        if (meth === "rocof") { rc = Math.abs(rocof) > 1.0 ? rc + dt : 0; if (rc >= 0.1 && !tr) tr = { t: t - tO, why: "ROCOF > 1 Гц/с" }; }
      }
      if (fine && Math.round(t / dt) % 5 === 0) out.push([t * 1000, f, V]);
    }
    return { tr, out, ok: !!tr && tr.t <= S.isl };
  }
  // ---- LVRT: хүчдэлийн уналт, RfG-ийн реактив гүйдэл I_q = K·(0.9 − U), I ≤ 1.1 pu
  function lvrtSim() {
    const S = std(), Vr = +X.p.dip, Td = +X.p.dipT / 1000, t0 = 0.2, dt = 0.002, ref = S.lvrt || GSTD.rfg.lvrt, P0 = clamp(op ? op.P : 1, 0, 1), out = [];
    const Vt = (t) => (t < t0 ? 1 : t < t0 + Td ? Vr : t < t0 + Td + 0.3 ? lerp(Vr, 0.9, (t - t0 - Td) / 0.3) : Math.min(1, 0.9 + (t - t0 - Td - 0.3) * 0.1));
    const curveAt = (tt) => { if (tt < 0) return 0; let u = ref[ref.length - 1][1]; for (let i = 0; i < ref.length - 1; i++) { const a = ref[i], b = ref[i + 1]; if (tt >= a[0] && tt <= b[0]) { u = b[0] === a[0] ? Math.max(a[1], b[1]) : lerp(a[1], b[1], (tt - a[0]) / (b[0] - a[0])); break; } } return u; };
    let below = false, trip = null, cnt = {};
    for (let t = 0; t <= 3.0 + 1e-9; t += dt) {
      const V = Vt(t), tt = t - t0; if (tt >= 0 && V < curveAt(tt) - 1e-6) below = true;
      if (!trip) { const chk = (k, c, tc) => { cnt[k] = c ? (cnt[k] || 0) + dt : 0; if (cnt[k] >= tc - 1e-9 && !trip) trip = { t: tt, why: k }; };
        if (S.lvrt) { if (tt >= 0 && V < curveAt(tt) - 1e-6) trip = { t: tt, why: "LVRT муруйгаас доош" }; S.ov.forEach(([v, tc]) => chk(`U > ${v}`, V > v, tc)); }
        else { S.uv.forEach(([v, tc]) => chk(`U < ${v} pu`, V < v, tc)); } }
      const k = S.k || 0, iq = trip ? 0 : k ? clamp(k * Math.max(0, 0.9 - V), 0, 1.0) : 0, ip = trip ? 0 : Math.min(P0 / Math.max(0.1, V), Math.sqrt(Math.max(0, 1.1 * 1.1 - iq * iq)));
      if (Math.round(t / dt) % 4 === 0) out.push([t * 1000, V, curveAt(tt), iq, ip]);
    }
    return { out, below, trip, ref };
  }
  // ---- гаралтын гүйдлийн гармоник: dead-time (5, 7, 11, 13), сүлжээний арын гажилт, PWM-ийн долгион, LCL резонанс
  function thdCalc() {
    const fsw = +X.p.fsw * 1000, hsw = fsw / 50, lg = 1 / +X.p.scr, f = X.p.filt, L1 = f === "L" ? 0.1 : 0.05, L2 = f === "L" ? 0 : 0.03, Cf = f === "L" ? 0 : 0.05, thv = +X.p.thdv / 100, td = 2e-6, lvl = X.p.topo === "3l" ? 0.5 : 1;
    const hres = Cf ? Math.sqrt((L1 + L2 + lg) / (L1 * (L2 + lg) * Cf)) : Infinity, damp = f === "LCLd" ? 4 : 18;
    const amp = (h) => (Cf ? Math.min(damp, 1 / Math.max(1e-3, Math.abs(1 - (h / hres) ** 2))) : 1), Lt = L1 + L2 + lg;
    const bg = { 3: 0.15, 5: 0.6, 7: 0.45, 11: 0.25, 13: 0.2, 17: 0.1, 19: 0.08, 23: 0.05, 25: 0.04 }, dtc = { 5: 1, 7: 1, 11: 1, 13: 1, 17: 0.6, 19: 0.6 };
    const H = [3, 5, 7, 11, 13, 17, 19, 23, 25].map((h) => { const vdt = dtc[h] ? ((4 / Math.PI) * td * fsw * 1.3 * dtc[h]) / h : 0, vb = thv * (bg[h] || 0); const I = (Math.hypot(vdt, vb) / (h * Lt)) * amp(h); return { h, I: I * 100, lim: h < 11 ? 4 : h < 17 ? 2 : h < 23 ? 1.5 : 0.6 }; });
    const isw = ((lvl * 0.9) / (hsw * L1 + 1e-9)) * 0.5 * (Cf ? Math.min(1, (hres / hsw) ** 2 * 1.5) : 1) * 100;
    H.push({ h: Math.round(hsw), I: isw, lim: 0.3, sw: true });
    const tdd = Math.sqrt(sum(H.map((q) => q.I * q.I))), p = op && op.P > 0.05 ? Math.min(1, op.P) : 1;
    return { H, tdd, thd: tdd / p, hres, p, ok: tdd <= 5 && H.every((q) => q.I <= q.lim) };
  }

  /* ---------------------- 3D: PV массив → инвертер → PCC → сүлжээ ---------------------- */
  const pad = X.box(15.6, 0.05, 6.6, "#b5b3a8", { r: 0.95 }); X.add(pad, 0, 0, 0);
  const tex = pvTex(X), rows = [-1.4, 0.0].map((z) => { const r = pvRow(X, 6, tex, { w: 0.85, d: 0.5, rows: 2, tilt: 0.75, y: 0.45 }); X.add(r.g, -5.2, 0.05, z); X.tag(r.panels[0], "PV string-үүд: N_s модуль × N_p зэрэгцээ (550 Вт, V_oc 49.6 В, I_sc 14 А)"); return r; });
  const shM = new T.MeshBasicMaterial({ color: X.col("#0b0f1a"), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
  const shades = rows.map((r) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1.0), shM); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.035, 0); r.table.add(m); m.renderOrder = 4; return m; });
  const tree = new T.Group(); X.add(tree, -7.3, 0.05, 1.9); tree.add(X.cyl(0.08, 0.12, 1.4, "#7c5a3a", { seg: 10 })); const crown = X.sphere(0.75, "#3f7d3a", { seg: 14 }); crown.position.y = 1.9; tree.add(crown); X.tag(crown, "Мод — модулийн хэсэгчилсэн сүүдэр (bypass диод, олон оргилтой P–V)");
  const comb = X.rbox(0.7, 0.8, 0.3, 0.03, "#e5e7eb"); X.add(comb, -2.1, 0.5, -2.0); X.tag(comb, "DC нэгтгэх хайрцаг (string-ийн гал хамгаалагч, SPD, DC таслуур)");
  const invG = new T.Group(); X.add(invG, -0.5, 0.05, -2.0);
  const invB = X.rbox(1.3, 1.9, 0.6, 0.05, "#f8fafc", { r: 0.4 }); invG.add(invB); X.tag(invB, "Сүлжээнд холбогдох 3 фазын инвертер 100 кВА (MPPT, PLL, P–Q, хамгаалалт)");
  for (let k = 0; k < 9; k++) { const fin_ = X.box(0.04, 1.4, 0.4, "#9ca3af", { m: 0.7, r: 0.35 }); fin_.position.set(0.68 + k * 0.05, 0.25, -0.05); invG.add(fin_); }
  const iscr = X.screen(0.8, 0.45, { px: 320, bg: "#04110c" }); iscr.mesh.position.set(0, 1.35, 0.31); invG.add(iscr.mesh);
  const leds = [["#22c55e", "RUN"], ["#f59e0b", "GRID"], ["#ef4444", "FAULT"]].map(([c], i) => { const l = lamp(X, c, 0.05); l.g.position.set(-0.3 + i * 0.3, 0.95, 0.31); invG.add(l.g); return l; });
  const ifan = new T.Group(); ifan.position.set(0, 0.35, 0.31); invG.add(ifan); for (let k = 0; k < 5; k++) { const b = X.box(0.05, 0.2, 0.02, "#334155"); b.geometry.translate(0, 0.1, 0); b.rotation.z = (k * TAU) / 5; ifan.add(b); }
  const brkB = X.rbox(0.6, 0.8, 0.3, 0.03, "#cbd5e1"); X.add(brkB, 0.9, 0.6, -2.1); X.tag(brkB, "PCC-ийн таслуур (арлын горимын туршилтад сүлжээг салгана)");
  const lever = X.box(0.08, 0.3, 0.06, "#dc2626"); lever.geometry.translate(0, 0.15, 0); lever.position.set(0.9, 1.0, -1.92); X.g.add(lever);
  const xf = xfmrModel(X, { w: 1.4, h: 1.2, d: 0.8, plate: "0.4/10 кВ · 160 кВА", hvH: 0.5 }); xf.g.scale.setScalar(0.6); X.add(xf.g, 2.5, 0.05, -2.1);
  const pl = pole(X, 3.2); X.add(pl, 3.7, 0, -2.8);
  const rlc = new T.Group(); X.add(rlc, 0.9, 0.05, 0.9); X.tag(rlc, "RLC ачааллын банк (IEEE 1547.1 / IEC 62116: Q_f = 1, P_ачаалал = P_инв)");
  [["R", "#b91c1c"], ["L", "#b45309"], ["C", "#1d4ed8"]].forEach(([n, c], i) => { const b = X.rbox(0.7, 1.0, 0.6, 0.04, "#e5e7eb"); b.position.x = (i - 1) * 0.8; rlc.add(b); const t = X.text(n, { w: 0.3, size: 64, color: c, bold: true }); t.position.set((i - 1) * 0.8, 0.7, 0.31); rlc.add(t); });
  const tbl = X.box(2.4, 0.5, 1.2, "#cbd5e1", { r: 0.6 }); X.add(tbl, 3.7, 0.05, 1.6);
  const osc = X.device({ w: 2.0, h: 1.25, d: 0.9, color: "#334155", screen: { w: 1.7, h: 0.92, y: 0.7, bg: "#030712", px: 640 }, knobs: [[-0.8, 0.1], [-0.55, 0.1]], label: "" }); X.add(osc.g, 3.7, 0.55, 1.6); X.tag(osc.g.children[0], "Осциллограф / чадлын анализатор (U, I, f, THD, P, Q)");
  const hmi = board(X, 3.6, 2.3, { y: 0.9, px: 1024, bg: "#0b1220" }); X.add(hmi.g, 5.7, 0, -1.9); X.tag(hmi.scr.mesh, "Инвертерийн HMI: P–V муруй ба MPPT, P–Q чадавхи, хамгаалалтын төлөв");
  const fDC = flow(X, [[-2.6, 0.5, -1.0], [-2.1, 0.5, -1.85], [-1.6, 0.3, -1.9], [-1.0, 0.4, -1.9]], 12, 0.05, "#facc15"), fAC = flow(X, [[0.1, 0.4, -1.9], [0.9, 0.5, -1.9], [1.8, 0.3, -1.95], [2.5, 1.1, -2.1], [3.7, 3.0, -2.8]], 14, 0.05, "#4ade80"), fLD = flow(X, [[0.9, 0.4, -1.9], [0.9, 0.15, -0.6], [0.9, 0.4, 0.6]], 10, 0.05, "#f472b6");
  [fDC, fAC, fLD].forEach((f) => X.g.add(f.mesh));
  X.g.add(X.tube([[-2.6, 0.1, -1.0], [-2.1, 0.1, -1.9], [-1.0, 0.1, -1.9]], 0.03, "#7f1d1d")); X.g.add(X.tube([[0.1, 0.1, -1.9], [1.8, 0.1, -1.9], [2.5, 0.2, -2.1]], 0.035, "#111827")); X.g.add(X.tube([[0.9, 0.1, -1.9], [0.95, 0.08, -0.6], [0.9, 0.1, 0.6]], 0.03, "#111827"));
  const lblI = X.label("", [-0.5, 2.6, -2.0]), lblA = X.label("", [-5.2, 1.6, -0.6]), lblG = X.label("", [2.5, 2.1, -2.1]), lblR = X.label("", [0.9, 1.6, 0.9]);

  // ---- HMI ба осциллограф
  function drawHMI() {
    const o = op || {}, S = std();
    hmi.scr.set((g, W, H) => {
      hmiHead(g, W, `GTI 100 кВА · ${topo().n}`, tripMsg ? "TRIP" : brk ? "СҮЛЖЭЭНД" : "АРАЛ", tripMsg ? "#dc2626" : brk ? "#16a34a" : "#f59e0b", `${S.n.split(" (")[0]}`);
      const pv = curve.map((p) => [p[0], p[2] / 1000]), vm = topo().vmin;
      gplot(g, 6, 60, W * 0.56, H - 66, [{ pts: pv, c: "#facc15", w: 3 }, { pts: traj.map((p) => [p[0], p[1] / 1000]), c: "#38bdf8", w: 0, line: false, dots: 3 }, { pts: [[Vref, Pat(Vref) / 1000]], c: "#f43f5e", line: false, dots: 9 }],
        { xr: [0, Math.max(800, Voc * 1.05)], yr: [0, Math.max(20, Pmp / 1000 * 1.15)], dark: true, fs: 17, xl: "U_dc, В", yl: "P_dc, кВт", lines: [{ x: vm, n: "MPPT min", c: "#f59e0b" }, { x: 1000, n: "1000 В", c: "#ef4444" }, { x: Vmp, c: "#22c55e" }] });
      const x0 = W * 0.58, cw = W - x0 - 10, cy = 60 + (H - 60) * 0.36, R = Math.min(cw * 0.42, (H - 60) * 0.32), cx = x0 + R + 30;
      g.strokeStyle = "#475569"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, Math.PI / 2); g.stroke(); g.beginPath(); g.moveTo(cx, cy - R - 8); g.lineTo(cx, cy + R + 8); g.moveTo(cx - 8, cy); g.lineTo(cx + R + 12, cy); g.stroke();
      g.strokeStyle = "#64748b"; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(cx, cy - 0.44 * R); g.lineTo(cx + R, cy - 0.44 * R); g.moveTo(cx, cy + 0.44 * R); g.lineTo(cx + R, cy + 0.44 * R); g.stroke(); g.setLineDash([]);
      if (o.P != null) { g.fillStyle = "#f43f5e"; g.beginPath(); g.arc(cx + o.P * R, cy - o.Q * R, 8, 0, TAU); g.fill(); g.strokeStyle = "#f43f5e"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + o.P * R, cy - o.Q * R); g.stroke(); }
      txt(g, "P", cx + R + 14, cy, { f: F(18, 800), c: "#cbd5e1" }); txt(g, "+Q (өгөх)", cx + 6, cy - R - 2, { f: F(15, 700), c: "#cbd5e1", b: "bottom" }); txt(g, "−Q (авах)", cx + 6, cy + R + 4, { f: F(15, 700), c: "#cbd5e1", b: "top" });
      txt(g, "±0.44 pu", cx + R - 4, cy - 0.44 * R - 4, { f: F(14, 700), c: "#94a3b8", a: "right", b: "bottom" });
      const ly = 60 + (H - 60) * 0.74; [["P / Q", `${nf((o.P || 0) * SN_GTI, 1)} кВт / ${nf((o.Q || 0) * SN_GTI, 1)} квар`], ["U_pcc", `${nf(o.V, 3)} pu`], ["η · MPPT", `${nf(o.eta * 100, 1)} % · ${nf(effT * 100, 1)} %`]].forEach(([k, v], i) => kv(g, x0 + 8, ly + i * 46 - 24, k, v, "#e2e8f0", 18));
    });
  }
  function drawScope() {
    osc.scr.set((g, W, H) => {
      g.strokeStyle = "rgba(148,163,184,.18)"; g.lineWidth = 1; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo((W * i) / 10, 0); g.lineTo((W * i) / 10, H); g.stroke(); } for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(0, (H * i) / 8); g.lineTo(W, (H * i) / 8); g.stroke(); }
      const ttl = (s) => txt(g, s, 10, 18, { f: F(18, 800), c: "#e2e8f0" });
      if (test === "pll" && trace) { ttl(`PLL: фазын алдаа, ° (BW ${X.p.bw} Гц)`); gplot(g, 0, 26, W, H - 26, [{ pts: trace.e, c: "#facc15", w: 2 }], { dark: true, bg: "#030712", fs: 14, xr: [0, 300], yr: [-35, 35], xl: "мс" }); }
      else if (test === "isl" && trace) { ttl(`Арлын горим: f (шар), U·50 (цэнхэр)`); gplot(g, 0, 26, W, H - 26, [{ pts: trace.out.map((p) => [p[0], p[1]]), c: "#facc15", w: 2 }, { pts: trace.out.map((p) => [p[0], p[2] * 50]), c: "#38bdf8", w: 2 }], { dark: true, bg: "#030712", fs: 14, xr: [0, 3000], yr: [44, 56], xl: "мс", lines: trace.tr ? [{ x: (trace.tr.t + 0.2) * 1000, c: "#ef4444", n: "trip" }] : [] }); }
      else if (test === "lvrt" && trace) { ttl("LVRT: U (цэнхэр), муруй (улаан), I_q (ягаан)"); gplot(g, 0, 26, W, H - 26, [{ pts: trace.out.map((p) => [p[0], p[1]]), c: "#38bdf8", w: 2 }, { pts: trace.out.filter((p) => p[0] >= 200).map((p) => [p[0], p[2]]), c: "#ef4444", w: 2, dash: [6, 4] }, { pts: trace.out.map((p) => [p[0], p[3]]), c: "#f472b6", w: 2 }], { dark: true, bg: "#030712", fs: 14, xr: [0, 3000], yr: [0, 1.2], xl: "мс" }); }
      else { const o = op || { P: 0, Q: 0 }, phi = Math.atan2(o.Q || 0, Math.max(1e-3, o.P || 0)), D = thdD || thdCalc(), a = [], b = [];
        for (let i = 0; i <= 200; i++) { const t = (i / 200) * 0.04, w = TAU * 50 * t; a.push([t * 1000, Math.sin(w)]); let iv = Math.hypot(o.P || 0, o.Q || 0) * Math.sin(w + phi); D.H.forEach((q) => { if (!q.sw) iv += (q.I / 100) * Math.sin(q.h * w + q.h); else iv += (q.I / 100) * Math.sin(q.h * w); }); b.push([t * 1000, iv]); }
        ttl(`U_a (шар), I_a (ногоон) · THD_i ${nf(D.thd, 1)} %`); gplot(g, 0, 26, W, H - 26, [{ pts: a, c: "#facc15", w: 2 }, { pts: b, c: "#4ade80", w: 2 }], { dark: true, bg: "#030712", fs: 14, xr: [0, 40], yr: [-1.3, 1.3], xl: "мс" }); }
    });
  }
  function setChart() {
    X.bars(null);
    const gv = X.p.gv;
    if (gv === "eff") { const pts = (V) => { const a = []; for (let p = 0.02; p <= 1.0001; p += 0.02) a.push([p * 100, etaAt(p, V) * 100]); return a; };
      X.chartCfg({ x: "P/P_н, %", y: "η, %", type: "line", series: [{ n: "U_dc = 620 В", c: "#16a34a" }, { n: "U_dc = 750 В", c: "#2563eb" }, { n: "U_dc = 950 В", c: "#dc2626" }, { n: "Хэмжилт", c: "#111827", type: "scatter" }], xr: [0, 100], yr: [90, 100], lines: [{ y: euro(750) * 100, n: `η_EU ${nf(euro(750) * 100, 2)} %`, c: "#7c3aed" }] });
      X.plotSet(0, pts(620)); X.plotSet(1, pts(750)); X.plotSet(2, pts(950)); X.plotSet(3, effD || []); }
    else if (gv === "pq") { const a = [], v = []; for (let k = 0; k <= 90; k++) { const t = (k / 90) * Math.PI - Math.PI / 2; a.push([Math.cos(t), Math.sin(t)]); }
      for (let V = 0.88; V <= 1.12001; V += 0.005) v.push([V, vvQ(V)]);
      X.chartCfg({ x: "U, pu (Volt–VAR) · P, pu (чадавхи)", y: "Q, pu", type: "line", series: [{ n: "S = 1 pu тойрог", c: "#94a3b8" }, { n: "Volt–VAR (IEEE 1547 Cat B)", c: "#2563eb" }, { n: "Ажлын цэг (P, Q)", c: "#dc2626", type: "scatter" }, { n: "Ажлын цэг (U, Q)", c: "#7c3aed", type: "scatter" }], xr: [0, 1.15], yr: [-1.05, 1.05], lines: [{ y: 0.44, c: "#64748b" }, { y: -0.44, c: "#64748b" }] });
      X.plotSet(0, a); X.plotSet(1, v); X.plotSet(2, op ? [[op.P, op.Q]] : []); X.plotSet(3, op ? [[op.V, op.Q]] : []); }
    else if (gv === "isl" && ndz) { X.chartCfg({ x: "ΔP, %", y: "ΔQ, %", type: "scatter", series: [{ n: "≤ 2 с илэрсэн", c: "#16a34a" }, { n: "NDZ — илрээгүй", c: "#dc2626" }], xr: [-32, 32], yr: [-11, 11], lines: [] });
      X.plotSet(0, ndz.filter((q) => q.ok).map((q) => [q.dP, q.dQ])); X.plotSet(1, ndz.filter((q) => !q.ok).map((q) => [q.dP, q.dQ])); }
    else if (gv === "lvrt" && trace && test === "lvrt") { X.chartCfg({ x: "t, мс", y: "pu", type: "line", series: [{ n: "U_pcc", c: "#2563eb" }, { n: "LVRT муруй (доод хязгаар)", c: "#dc2626" }, { n: "I_q (реактив)", c: "#db2777" }, { n: "I_p (идэвхтэй)", c: "#16a34a" }], xr: [0, 3000], yr: [0, 1.25], lines: [] });
      X.plotSet(0, trace.out.map((p) => [p[0], p[1]])); X.plotSet(1, trace.out.filter((p) => p[0] >= 200).map((p) => [p[0], p[2]])); X.plotSet(2, trace.out.map((p) => [p[0], p[3]])); X.plotSet(3, trace.out.map((p) => [p[0], p[4]])); }
    else if (gv === "pll" && trace && test === "pll") { X.chartCfg({ x: "t, мс", y: "Фазын алдаа, °  ·  f̂ − 50, Гц×10", type: "line", series: [{ n: "θ_сүлжээ − θ̂", c: "#ea580c" }, { n: "(f̂ − 50)·10", c: "#2563eb" }], xr: [0, 300], yr: null, lines: [{ y: 2, c: "#94a3b8" }, { y: -2, c: "#94a3b8" }] });
      X.plotSet(0, trace.e); X.plotSet(1, trace.f.map((p) => [p[0], (p[1] - 50) * 10])); }
    else if (gv === "thd") { const D = thdD || thdCalc(); X.chartCfg({ x: "", y: "I_h / I_н, % (TDD)", type: "bar", series: [], lines: [{ y: 4, n: "h < 11: 4 %", c: "#dc2626" }], xr: null, yr: null });
      X.bars(D.H.map((q) => [q.sw ? `${q.h} (PWM)` : String(q.h), +q.I.toFixed(3), q.I > q.lim ? "#dc2626" : "#2563eb"])); }
    else { X.chartCfg({ x: "U_dc, В", y: "P_dc, кВт", type: "line", series: [{ n: "P–V муруй (массив)", c: "#eab308" }, { n: "MPPT-ийн зам", c: "#2563eb", type: "scatter" }, { n: "Одоогийн цэг", c: "#dc2626", type: "scatter" }], xr: [0, Math.max(800, Voc * 1.05)], yr: null, lines: [{ x: topo().vmin, n: "MPPT min", c: "#f59e0b" }, { x: 1000, n: "U_dc max", c: "#dc2626" }] });
      X.plotSet(0, curve.filter((_, i) => i % 2 === 0).map((p) => [p[0], p[2] / 1000])); X.plotSet(1, traj.map((p) => [p[0], p[1] / 1000])); X.plotSet(2, [[Vref, Pat(Vref) / 1000]]); }
  }
  // ---- үйлдлүүд
  function doEff() {
    const Vn = clamp(Vmp || 750, topo().vmin, 950), rows = [0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1.0]; effD = rows.map((p) => [p * 100, etaAt(p, Vn) * 100 * (1 + 0.0005 * Math.sin(p * 31))]);
    rows.forEach((p) => X.row([`η @ ${nf(p * 100, 0)} %`, nf(p * SN_GTI, 1), nf(Vn, 0), nf(etaAt(p, Vn) * 100, 2), "—", "—", `P_алд ${nf(p * SN_GTI * (1 / etaAt(p, Vn) - 1), 2)} кВт`]));
    const ce = (cec(620) + cec(750) + cec(950)) / 3;
    X.result(`<b>Ашигт үйл (${topo().n}):</b> η<sub>max</sub> ≈ ${nf(Math.max(...[0.2, 0.3, 0.4, 0.5, 0.6].map((p) => etaAt(p, Vn))) * 100, 2)} %, Европын η<sub>EU</sub> = 0.03η₅ + 0.06η₁₀ + 0.13η₂₀ + 0.10η₃₀ + 0.48η₅₀ + 0.20η₁₀₀ = <b>${nf(euro(Vn) * 100, 2)} %</b> (U<sub>dc</sub> ${nf(Vn, 0)} В); CEC η = 0.04η₁₀ + 0.05η₂₀ + 0.12η₃₀ + 0.21η₅₀ + 0.53η₇₅ + 0.05η₁₀₀, гурван хүчдэлийн дундаж (620/750/950 В) = <b>${nf(ce * 100, 2)} %</b>. Бага ачаалалд тогтмол алдагдал (p₀), их ачаалалд I²R давамгайлна; өндөр U<sub>dc</sub>-д сэлгэлтийн алдагдал өснө.`);
    X.setParam("gv", "eff"); X.step(3);
  }
  function doIsl() {
    const S = std(), m = X.p.ai, r = islandSim(+X.p.dP / 100, +X.p.dQ / 100, m); test = "isl"; trace = r; brk = false; flashT = 0;
    const map = []; for (let a = -30; a <= 30.01; a += 7.5) for (let b = -10; b <= 10.01; b += 2.5) { const q = islandSim(a / 100, b / 100, m, false); map.push({ dP: a, dQ: b, ok: q.ok }); } ndz = map;
    const nd = map.filter((q) => !q.ok).length;
    X.row([`Арал ΔP ${X.p.dP} %, ΔQ ${X.p.dQ} %`, nf((op ? op.P : 1) * SN_GTI, 1), "—", "—", r.tr ? nf(r.tr.t * 1000, 0) + " мс" : "—", r.ok ? "тэнцсэн" : "NDZ!", `${{ pas: "идэвхгүй OUV/OUF", rocof: "ROCOF", sfs: "идэвхтэй SFS" }[m]}; ${r.tr ? r.tr.why : "илрээгүй (≤ " + S.isl + " с шаардлага)"}; NDZ ${nd}/${map.length} цэг`]);
    tripMsg = r.tr ? "Арлын горим: " + r.tr.why : ""; X.note(r.ok ? `Арлын горим ${nf(r.tr.t * 1000, 0)} мс-д илэрч инвертер зогслоо (${r.tr.why}).` : `ИЛРЭЭГҮЙ: ΔP, ΔQ бага тул U, f цонх дотор үлдэв (NDZ). Идэвхтэй арга (SFS) эсвэл ROCOF-ыг сонго.`, !r.ok);
    X.setParam("gv", "isl"); X.step(4);
  }
  function doLvrt() {
    const S = std(), r = lvrtSim(); test = "lvrt"; trace = r; const rode = !r.trip, need = !r.below, ok = need ? rode : true;
    X.row([`LVRT U_ret ${nf(+X.p.dip, 2)} pu, ${X.p.dipT} мс`, nf((op ? op.P : 1) * SN_GTI, 1), "—", "—", r.trip ? nf(r.trip.t * 1000, 0) + " мс" : "—", ok ? "тэнцсэн" : "ЗӨРЧИЛ", `${need ? "муруйгаас дээш — холбоотой үлдэх ёстой" : "муруйгаас доош — салгахыг зөвшөөрнө"}; ${rode ? "үлдсэн" + (S.k ? ", I_q = " + S.k + "·(0.9 − U)" : "") : "тасарсан: " + r.trip.why}`]);
    X.note(ok ? (rode ? `Инвертер уналтыг даван туулж${S.k ? " реактив гүйдлээр хүчдэлийг дэмжив" : ""}.` : "Уналт LVRT муруйгаас доош — салгах нь зөвшөөрөгдөнө.") : `Стандарт (${S.n.split(" (")[0]}) LVRT шаарддаггүй тул хамгаалалт ${r.trip.t * 1000 | 0} мс-д тасалсан — сүлжээний дүрэм (RfG)-ийн шаардлагыг хангахгүй!`, !ok);
    X.setParam("gv", "lvrt"); X.step(5);
  }
  function doThd() {
    thdD = thdCalc(); const D = thdD; test = "thd";
    X.row([`THD (${{ L: "L", LCL: "LCL", LCLd: "LCL + идэвхтэй сааруулалт" }[X.p.filt]}, ${X.p.fsw} кГц)`, nf(D.p * SN_GTI, 1), "—", "—", "—", D.ok ? "тэнцсэн" : "хэтэрсэн", `TDD ${nf(D.tdd, 2)} %, THD_i (${nf(D.p * 100, 0)} %) ${nf(D.thd, 2)} %, h_res ${Number.isFinite(D.hres) ? nf(D.hres, 1) : "—"}, PWM ${nf(D.H[D.H.length - 1].I, 3)} %`]);
    X.note(`TDD ${nf(D.tdd, 2)} % (IEEE 1547 ≤ 5 %): ${D.ok ? "хязгаар дотор" : "хязгаар хэтэрсэн — шүүлтүүр/сэлгэлтийн давтамжийг өөрчил"}. Бага чадалд THD_i = TDD/(P/P_н) өснө; сул сүлжээ (бага SCR) LCL резонансыг ${Number.isFinite(D.hres) ? nf(D.hres, 1) + "-р эрэмбэд" : ""} шилжүүлнэ.`, !D.ok);
    X.setParam("gv", "thd"); X.step(6);
  }
  const I = {
    title: "Сүлжээнд холбогдох инвертер: MPPT, PLL синхрончлол, P–Q ба Volt–VAR, Европын/CEC ашигт үйл, арлын горимоос хамгаалах, LVRT, THD",
    goal: "PV массивын <b>DC холбоосын MPPT</b>-ийг (P&O, хэсэгчилсэн сүүдэрт олон оргил) ажиллуулж string-ийн хүчдэлийн цонхыг шалгах; <b>SRF-PLL</b>-ийн зурвасын өргөнийг фазын үсрэлт, давтамжийн алхам, гармоник/тэгш бус байдалд тохируулах; <b>P–Q</b> чадавхи, <b>Volt–VAR/Volt–Watt</b>-аар PCC-ийн хүчдэлийн өсөлтийг хязгаарлах; <b>Европын ба CEC ашигт үйл</b>-ийг хэмжих; <b>арлын горимоос хамгаалах</b> (OUV/OUF, ROCOF, SFS)-ын илрүүлэлтгүй муж (NDZ)-ийг зураглах; <b>LVRT</b> муруй ба реактив гүйдлийн дэмжлэгийг шалгах; гаралтын гүйдлийн <b>THD/TDD</b>-ийг IEEE 1547 / IEC 61727-ийн хязгаартай харьцуулах.",
    kit: ["PV массив (string N_s × N_p), DC нэгтгэх хайрцаг", "3 фазын 100 кВА сүлжээнд холбогдох инвертер (Si IGBT / T-type / SiC)", "PCC таслуур, RLC ачааллын банк (арлын туршилт), 0.4/10 кВ трансформатор", "Сүлжээний симулятор (хүчдэлийн уналт, давтамж, фаз), осциллограф, чадлын анализатор"],
    theory: "<p><b>MPPT:</b> P&O — ΔP·ΔV > 0 бол ижил чиглэлд, үгүй бол эсрэг: V<sub>ref</sub> ← V<sub>ref</sub> ± ΔV; алхам их — хурдан ч MPP орчим хэлбэлзэнэ. Сүүдэрт bypass диодоор олон оргил үүсч P&O орон нутгийн оргилд гацна → үечилсэн глобал скан. MPPT-ийн цонх: U<sub>dc,min</sub> ≥ 1.1·√2·U<sub>LL</sub> ≈ 620 В (400 В сүлжээ), хүйтэнд U<sub>oc</sub>·N<sub>s</sub> ≤ 1000 В; η<sub>MPPT</sub> = P/P<sub>mpp</sub>.</p>" +
      "<p><b>PLL:</b> SRF-PLL — v<sub>q</sub> = U·sin(θ − θ̂) → PI → ω̂; K<sub>p</sub> = 2ζω<sub>n</sub>, K<sub>i</sub> = ω<sub>n</sub>², ζ = 0.707. Өндөр зурвас — хурдан (фазын үсрэлтийг хурдан мөрдөнө) ч 2ω (тэгш бус) ба 6ω (5/7-р гармоник) долгион нэвтэрнэ; бага зурвас — шүүнэ ч удаан.</p>" +
      "<p><b>P–Q:</b> S² = P² + Q², IEEE 1547 — |Q| ≥ 0.44 pu; Volt–VAR (Cat B): 0.92/0.98/1.02/1.08 pu ↔ +0.44/0/0/−0.44 pu; Volt–Watt 1.06 → 1.10 pu: 100 → 20 %; PCC хүчдэлийн өсөлт ΔU ≈ R·P + X·Q (pu), SCR = S<sub>sc</sub>/S<sub>н</sub>. <b>Ашигт үйл:</b> η<sub>EU</sub> = 0.03η<sub>5</sub> + 0.06η<sub>10</sub> + 0.13η<sub>20</sub> + 0.10η<sub>30</sub> + 0.48η<sub>50</sub> + 0.20η<sub>100</sub>; η<sub>CEC</sub> = 0.04η<sub>10</sub> + 0.05η<sub>20</sub> + 0.12η<sub>30</sub> + 0.21η<sub>50</sub> + 0.53η<sub>75</sub> + 0.05η<sub>100</sub>.</p>" +
      "<p><b>Арлын горим:</b> сүлжээ тасрахад U = U₀·√(P<sub>инв</sub>/P<sub>ачаалал</sub>), f нь RLC-ийн реактив тэнцлээр Δf ≈ f₀·ΔQ/(2Q<sub>f</sub>) шилжинэ; ΔP, ΔQ бага бол U, f цонх дотор үлдэнэ (NDZ). Идэвхтэй SFS: θ = (π/2)(c<sub>f0</sub> + K·Δf) — эерэг эргэх холбоо f-ийг цонхноос гаргана. IEEE 1547 / IEC 62116: ≤ 2 с. <b>LVRT:</b> муруйгаас дээш уналтад холбоотой үлдэж, RfG-д I<sub>q</sub> = K·(0.9 − U)·I<sub>н</sub>, K = 2. <b>THD:</b> TDD = √ΣI<sub>h</sub>²/I<sub>н</sub> ≤ 5 %, h &lt; 11: 4 %, 11–17: 2 %; dead-time → 5, 7, 11, 13; LCL резонанс f<sub>res</sub> = (1/2π)·√((L₁+L₂+L<sub>g</sub>)/(L₁(L₂+L<sub>g</sub>)C)).</p>",
    safety: "PV массив гэрэлд үргэлж хүчдэлтэй (≤ 1000 В DC) — DC таслуурыг ачаалалтай үед бүү нээ; инвертерийн DC холбоосын конденсатор салгасны дараа ≥ 5 мин цэнэгтэй; арлын горимын туршилтыг тусгаарлагдсан стенд дээр, RLC банкийг хамгаалалтын хаалттай хийнэ; сүлжээний симуляторын хүчдэлийн уналтын туршилтад хэмжих хэрэгслийн категори (CAT III) зөв байх.",
    steps: ["String-ийн тохиргоог (N_s, N_p) MPPT цонх ба хүйтний V_oc-оор шалгана", "MPPT-ийг ажиллуулж P&O-ийн алхам, сүүдэр, үүлний нөлөөг ажиглана", "PLL-ийн зурвасын өргөнийг фазын үсрэлт, гармоникийн туршилтаар тохируулна", "Ашигт үйлийг 5–100 %-д хэмжиж η_EU, η_CEC-ийг тооцно", "Арлын горимын туршилт (ΔP, ΔQ) хийж NDZ-ийг зураглана", "Хүчдэлийн уналтын (LVRT) туршилт хийж стандартын муруйтай харьцуулна", "Гүйдлийн гармоник, TDD-г шүүлтүүр, сэлгэлтийн давтамж, SCR-аар үнэлнэ"],
    params: [
      { k: "G", n: "Цацраг G (массивын хавтгайд)", u: "Вт/м²", min: 100, max: 1100, step: 10, v: 850 },
      { k: "Ta", n: "Агаарын температур", u: "°C", min: -35, max: 45, step: 1, v: 20 },
      { k: "ns", n: "String-д модуль N_s", min: 12, max: 24, step: 1, v: 17 },
      { k: "np", n: "Зэрэгцээ string N_p", min: 6, max: 16, step: 1, v: 12 },
      { k: "shade", n: "Сүүдэртэй модуль", u: "%", min: 0, max: 60, step: 5, v: 0 },
      { k: "cloud", n: "Үүл (G хэлбэлзэнэ)", bool: true, v: false },
      { k: "alg", n: "MPPT алгоритм", opts: [["po", "P&O"], ["scan", "P&O + глобал скан (30 с)"]], v: "po" },
      { k: "dv", n: "P&O алхам ΔV", u: "В", min: 1, max: 20, step: 1, v: 5 },
      { k: "topo", n: "Инвертерийн топологи", opts: Object.entries(TOPO).map(([k, v]) => [k, v.n]), v: "3l" },
      { k: "qm", n: "Реактив чадлын горим", opts: [["pf1", "cos φ = 1"], ["pf", "cos φ = 0.95 (авах)"], ["vv", "Volt–VAR"], ["vvw", "Volt–VAR + Volt–Watt"]], v: "pf1" },
      { k: "scr", n: "Сүлжээний SCR", min: 2, max: 25, step: 0.5, v: 6 },
      { k: "xr", n: "Сүлжээний X/R", opts: [["0.5", "0.5 (0.4 кВ кабель)"], ["1.5", "1.5 (агаарын шугам)"], ["5", "5 (трансформатор)"]], v: "0.5" },
      { k: "vg", n: "Фидерийн хүчдэл (PV-гүй)", u: "pu", min: 0.94, max: 1.08, step: 0.005, v: 1.02 },
      { k: "std", n: "Сүлжээний стандарт", opts: Object.entries(GSTD).map(([k, v]) => [k, v.n]), v: "ieee" },
      { k: "bw", n: "PLL-ийн зурвас", u: "Гц", min: 2, max: 100, step: 1, v: 25 },
      { k: "pev", n: "PLL-ийн туршилт", opts: [["phase", "Фазын үсрэлт +30°"], ["freq", "Давтамжийн алхам +1 Гц"], ["harm", "5/7-р гармоник 5 %"], ["unbal", "Тэгш бус хүчдэл 10 %"]], v: "phase" },
      { k: "dP", n: "Арал: ΔP (ачаалал − инв.)", u: "%", min: -30, max: 30, step: 1, v: 0 },
      { k: "dQ", n: "Арал: ΔQ", u: "%", min: -10, max: 10, step: 0.5, v: 1 },
      { k: "ai", n: "Арлын горим илрүүлэх арга", opts: [["pas", "Идэвхгүй (OUV/OUF)"], ["rocof", "ROCOF + OUV/OUF"], ["sfs", "Идэвхтэй SFS"]], v: "pas" },
      { k: "dip", n: "LVRT: үлдэгдэл хүчдэл", u: "pu", min: 0, max: 0.9, step: 0.05, v: 0.3 },
      { k: "dipT", n: "LVRT: үргэлжлэх хугацаа", u: "мс", min: 50, max: 3000, step: 50, v: 250 },
      { k: "filt", n: "Гаралтын шүүлтүүр", opts: [["L", "L (0.1 pu)"], ["LCL", "LCL"], ["LCLd", "LCL + идэвхтэй сааруулалт"]], v: "LCL" },
      { k: "fsw", n: "Сэлгэлтийн давтамж", u: "кГц", min: 4, max: 32, step: 1, v: 10 },
      { k: "thdv", n: "Сүлжээний хүчдэлийн THD_u", u: "%", min: 0, max: 6, step: 0.5, v: 2 },
      { k: "gv", n: "График", opts: [["pv", "P–V ба MPPT"], ["eff", "η(P) — EU/CEC"], ["pq", "P–Q ба Volt–VAR"], ["pll", "PLL-ийн хариу"], ["isl", "Арлын NDZ зураглал"], ["lvrt", "LVRT"], ["thd", "Гармоникийн спектр"]], v: "pv" },
    ],
    actions: [{ k: "mppt", n: "MPPT ажиллуулах", icon: "play", pri: true }, { k: "pll", n: "PLL туршилт", icon: "zap" }, { k: "eff", n: "Ашигт үйл хэмжих (EU/CEC)", icon: "search" },
      { k: "isl", n: "Арлын горимын туршилт", icon: "stop" }, { k: "lvrt", n: "Хүчдэлийн уналт (LVRT)", icon: "bolt" }, { k: "thd", n: "Гармоникийн шинжилгээ", icon: "board" }],
    chart: { x: "U_dc, В", y: "P_dc, кВт", type: "line", series: [{ n: "P–V" }] },
    cols: ["Туршилт", "P, кВт", "U_dc, В", "η, %", "t_trip", "Дүгнэлт", "Тайлбар"],
    view: { pos: [0.2, 7.6, 15.6], target: [0, 1.2, -0.6] },
    reset() { mppt = true; Gnow = +X.p.G; cKey = ""; buildCurve(); Vref = clamp(Voc * 0.85, topo().vmin, 1000); dir = -1; pPrev = 0; traj = []; effAcc = [0, 0]; effT = 0; test = "none"; trace = ndz = thdD = effD = null; brk = true; tripMsg = ""; simT = 0;
      X.act("mppt", { on: true, n: "MPPT зогсоох" }); X.result(null); setChart(); dirty = true; },
    onParam(k) {
      if (["G", "Ta", "ns", "np", "shade"].includes(k)) { Gnow = +X.p.G; cKey = ""; buildCurve(); X.step(0);
        const vc = vocCold(); if (k === "ns" || k === "Ta") { if (vc > 1000) X.note(`Хүйтэнд (${Math.min(+X.p.Ta, 25)} °C) V_oc = ${nf(vc, 0)} В > 1000 В — инвертерийн DC оролт гэмтэнэ! N_s-ийг багасга.`, true); else if (Vmp < topo().vmin) X.note(`V_mpp = ${nf(Vmp, 0)} В < MPPT-ийн доод хязгаар ${topo().vmin} В — MPP-д хүрэхгүй (чадлын алдагдал). N_s-ийг нэмэгдүүл.`, true); } }
      if (k === "shade" && +X.p.shade > 0) X.step(1);
      if (k === "topo") { effD = null; X.step(3); } if (k === "qm" || k === "scr" || k === "vg") X.step(2);
      if (["filt", "fsw", "thdv", "scr"].includes(k)) thdD = null;
      setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "mppt") { mppt = !mppt; X.act("mppt", { on: mppt, n: mppt ? "MPPT зогсоох" : "MPPT ажиллуулах" }); if (mppt) { traj = []; effAcc = [0, 0]; brk = true; tripMsg = ""; } X.setParam("gv", "pv"); X.step(1); }
      else if (k === "pll") { const r = pllSim(); test = "pll"; trace = r;
        X.row([`PLL ${X.p.bw} Гц: ${{ phase: "фаз +30°", freq: "f +1 Гц", harm: "гармоник 5 %", unbal: "тэгш бус 10 %" }[X.p.pev]}`, "—", "—", "—", r.settle != null ? nf(r.settle * 1000, 0) + " мс" : "> 250 мс", `max ${nf(r.maxE, 1)}°`, `K_p ${nf(r.kp, 0)}, K_i ${nf(r.ki, 0)}; тогтвортой долгион ${nf(r.rip, 2)}° (p-p), f̂ ${nf(r.fRip, 3)} Гц (p-p)`]);
        X.note(r.rip > 2 ? `Зурвас ${X.p.bw} Гц өндөр: ${nf(r.rip, 1)}° долгион нэвтэрч байна (гүйдлийн гармоник нэмэгдэнэ). Бууруул эсвэл DSOGI/MAF шүүлтүүр хэрэглэ.` : r.settle == null || r.settle > 0.1 ? `Зурвас ${X.p.bw} Гц бага — тогтворжих хугацаа удаан (${r.settle != null ? nf(r.settle * 1000, 0) + " мс" : "> 250 мс"}).` : `Тохиромжтой: тогтворжих ${nf(r.settle * 1000, 0)} мс, долгион ${nf(r.rip, 2)}°.`);
        X.setParam("gv", "pll"); X.step(2); }
      else if (k === "eff") doEff();
      else if (k === "isl") doIsl();
      else if (k === "lvrt") doLvrt();
      else if (k === "thd") doThd();
      setChart(); dirty = true;
    },
    tick(dt) {
      simT += dt; const t0 = topo();
      if (X.p.cloud) { const gn = +X.p.G * (0.62 + 0.38 * (0.5 + 0.5 * Math.cos(simT * 0.45) * Math.cos(simT * 0.17))); if (Math.abs(gn - Gnow) > 4) { Gnow = gn; buildCurve(); } } else if (Gnow !== +X.p.G) { Gnow = +X.p.G; buildCurve(); }
      const vmax = Math.min(1000, Voc), vmin = t0.vmin;
      // MPPT (10 Гц): P&O, чадлын хязгаар (Volt–Watt/S_н) — V_ref-ийг U_oc тийш шилжүүлж бууруулна
      itT += dt; if (mppt && brk && !tripMsg) while (itT >= 0.1) { itT -= 0.1;
        const P = Pat(Vref), pac = (P * etaAt(P / 1000 / SN_GTI, Vref)) / 1000 / SN_GTI, g = gridOp(Math.min(1, pac));
        if (pac > g.P + 0.002) { Vref = Math.min(vmax, Vref + +X.p.dv); dir = 1; }
        else { if (P < pPrev) dir = -dir; Vref = clamp(Vref + dir * +X.p.dv, vmin, Math.max(vmin + 1, vmax)); }
        pPrev = P; traj.push([Vref, Pat(Vref)]); if (traj.length > 50) traj.shift();
        if (X.p.alg === "scan") { scanT += 0.1; if (scanT >= 30) { scanT = 0; let bv = Vref, bp = -1; for (let v = vmin; v <= vmax; v += 5) { const pp = Pat(v); if (pp > bp) { bp = pp; bv = v; } } Vref = bv; X.note(`Глобал скан: MPP ${nf(bv, 0)} В, ${nf(bp / 1000, 1)} кВт.`); } }
        const pm = Pmp > 0 ? clamp(Pat(Vref) / Pmp, 0, 1) : 0; effAcc[0] += pm; effAcc[1] += 1; if (effAcc[1] > 300) { effAcc[0] *= 0.5; effAcc[1] *= 0.5; } effT = effAcc[0] / Math.max(1, effAcc[1]);
      } else itT = 0;
      const Pdc = mppt && brk && !tripMsg ? Pat(Vref) : 0, eta = etaAt(Pdc / 1000 / SN_GTI, Vref), g = gridOp(Math.min(1, (Pdc * eta) / 1000 / SN_GTI));
      op = { Pdc, eta, P: Pdc > 0 ? g.P : 0, Q: Pdc > 0 ? g.Q : 0, V: g.V, curt: g.curtail };
      // 3D
      const run_ = op.P > 0.005; ifan.rotation.z += dt * (run_ ? 6 + op.P * 20 : 0);
      leds[0].set(run_); leds[1].set(brk); leds[2].set(!!tripMsg || vocCold() > 1000);
      fDC.set(run_, 0.2 + op.P * 0.6); fDC.tick(dt); fAC.set(run_ && brk, 0.2 + op.P * 0.6); fAC.tick(dt); fLD.set(run_ || !brk, 0.3); fLD.tick(dt);
      if (!brk) { flashT += dt; lever.rotation.x = -0.9; if (flashT > 4) { brk = true; tripMsg = ""; X.note("PCC таслуур дахин залгагдлаа — инвертер 5 мин хүлээлтийн дараа (стандарт: 20 с–5 мин) дахин холбогдоно."); } } else lever.rotation.x = 0;
      const nsh = Math.round((+X.p.ns * +X.p.shade) / 100) / Math.max(1, +X.p.ns); shades.forEach((m, i) => { m.visible = nsh > 0 && i === 0; m.scale.set(Math.max(0.01, 5.1 * nsh), 1, 1); m.position.x = -2.55 + 2.55 * nsh; });
      if (gT(dt) || dirty) { dirty = false; drawHMI(); drawScope();
        setL(iscr, [tripMsg ? "TRIP" : run_ ? `${nf(op.P * SN_GTI, 1)} кВт` : "ХҮЛЭЭЛТ", `U_dc ${nf(Vref, 0)} В`, `η ${nf(op.eta * 100, 1)} %`]);
        lblI.set(`P ${nf(op.P * SN_GTI, 1)} кВт · Q ${nf(op.Q * SN_GTI, 1)} квар · U_pcc ${nf(op.V, 3)} pu${op.curt > 0.005 ? " · хязгаарласан" : ""}`);
        lblA.set(`G ${nf(Gnow, 0)} Вт/м² · P_mpp ${nf(Pmp / 1000, 1)} кВт @ ${nf(Vmp, 0)} В`); lblG.set(brk ? `Сүлжээ ${nf(+X.p.vg, 3)} pu · SCR ${X.p.scr}` : "PCC НЭЭЛТТЭЙ (арал)");
        lblR.set(test === "isl" && trace ? (trace.tr ? `илэрсэн ${nf(trace.tr.t * 1000, 0)} мс` : "NDZ — илрээгүй!") : "RLC ачаалал (Q_f = 1)");
        if (X.p.gv === "pv" || X.p.gv === "pq") setChart(); }
    },
    read() {
      const o = op || { P: 0, Q: 0, V: 1, eta: 0, Pdc: 0 }, D = thdD || thdCalc();
      return [["G / T_cell", `${nf(Gnow, 0)} Вт/м² / ${nf(+X.p.Ta + (Gnow * 25) / 800, 1)} °C`], ["Массив: P_mpp @ V_mpp", `${nf(Pmp / 1000, 2)} кВт @ ${nf(Vmp, 0)} В`], ["V_oc (одоо / хүйтэнд)", `${nf(Voc, 0)} / ${nf(vocCold(), 0)} В`],
        ["V_ref · P_dc", `${nf(Vref, 0)} В · ${nf(o.Pdc / 1000, 2)} кВт`], ["η_MPPT (дундаж)", nf(effT * 100, 2), "%"], ["η инвертер / η_EU", `${nf(o.eta * 100, 2)} / ${nf(euro(clamp(Vref, 620, 950)) * 100, 2)} %`],
        ["P / Q (AC)", `${nf(o.P * SN_GTI, 1)} кВт / ${nf(o.Q * SN_GTI, 1)} квар`], ["cos φ", nf(o.P / Math.max(1e-6, Math.hypot(o.P, o.Q)), 3)], ["U_pcc", nf(o.V, 4), "pu"], ["Хязгаарласан чадал", nf((o.curt || 0) * SN_GTI, 1), "кВт"],
        ["THD_i / TDD", `${nf(D.thd, 2)} / ${nf(D.tdd, 2)} %`], ["PCC / төлөв", brk ? (tripMsg || "холбогдсон") : "нээлттэй — " + (tripMsg || "арал")]];
    },
    busy: () => mppt,
    snap: () => ({ mppt, Vref, brk, tripMsg }),
    load(s) { if (!s) return; mppt = !!s.mppt; Vref = clamp(fin(+s.Vref, 700), 100, 1000); brk = s.brk !== false; tripMsg = String(s.tripMsg || ""); X.act("mppt", { on: mppt, n: mppt ? "MPPT зогсоох" : "MPPT ажиллуулах" }); dirty = true; },
  };
  shadow(invG); shadow(rlc); shadow(xf.g); rows.forEach((r) => shadow(r.g)); shadow(tree);
  return I;
};

/* ======================= yield — үйлдвэрлэл, үр ашгийн шинжилгээ (PV парк / салхин парк) ======================= */
// Сарын төлөөлөх өдрийн налуу гадаргуугийн цацраг (шуугиангүй): G[24] Вт/м², Ta[24] °C
function poaDay(S, m) {
  const n = 15 + [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m], dec = (23.45 * Math.sin((TAU * (284 + n)) / 365) * Math.PI) / 180, phi = (S.lat * Math.PI) / 180, beta = phi - 0.09;
  const I0 = 1367 * (1 + 0.033 * Math.cos((TAU * n) / 365)), kt = S.kt[m], kd = clamp(0.95 - 0.16 * kt + 4.39 * kt * kt - 16.6 * kt ** 3 + 12.3 * kt ** 4, 0.15, 1), alb = S.Ta[m] < -3 ? 0.6 : 0.2, G = [], Ta = [];
  for (let h = 0; h < 24; h++) {
    const w = ((h + 0.5 - 12) * 15 * Math.PI) / 180, sa = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(w); let poa = 0;
    if (sa > 0.02) { const ghi = I0 * sa * kt, ct = Math.sin(phi - beta) * Math.sin(dec) + Math.cos(phi - beta) * Math.cos(dec) * Math.cos(w), rb = clamp(Math.max(0, ct) / sa, 0, 5);
      poa = ghi * (1 - kd) * rb + (ghi * kd * (1 + Math.cos(beta))) / 2 + (ghi * alb * (1 - Math.cos(beta))) / 2; }
    G.push(poa); Ta.push(S.Ta[m] + 5 * Math.sin((TAU * (h - 9)) / 24));
  }
  return { G, Ta };
}
const YFLT = [["none", "Гэмтэлгүй"], ["one", "Нэг нэгж тасарсан (string-ийн гал хамгаалагч / турбин зогссон)"], ["part", "Нэг нэгж ~10 % бага (bypass диод богино / yaw алдаа)"], ["grp", "Бүлэг нэгж аажим муудсан (PID / ирний ирмэгийн элэгдэл)"], ["inv", "Инвертер/хувиргагч халж чадал хязгаарласан"]];

ME.yield = (X) => {
  const gT = gate(4);
  const isPV = () => X.p.type !== "wind", site = () => HSITE[X.p.site] || HSITE.gobi, cap = () => +X.p.cap;
  // ---- PV: цагийн загвар (12 төлөөлөх өдөр) → сарын H_POA, E_dc, температурын алдагдал, хязгаарлалт (clipping)
  const PVL = { iam: 0.025, lowG: 0.01, mism: 0.015, shade: 0.02, dcw: 0.012, ac: 0.01, avail: 0.01 };
  const WTL = { wake: 0.08, avail: 0.03, elec: 0.02, perf: 0.02, hyst: 0.005 };
  function pvModel(fault) {
    const S = site(), Pdc = cap() * 1000, Pac = Pdc / +X.p.dcac, etaI = 0.982, soil = +X.p.soil / 100, mo = [];
    for (let m = 0; m < 12; m++) {
      const d = poaDay(S, m), D = MDAYS[m]; let H = 0, Enom = 0, Etemp = 0, Eclip = 0, Eac = 0, Tw = 0;
      for (let h = 0; h < 24; h++) { const G = d.G[h]; if (G <= 0) continue; const Tc = d.Ta[h] + (G * 25) / 800, nom = (Pdc * G) / 1000, ft = 1 - 0.0037 * (Tc - 25);
        const pre = nom * (1 - PVL.iam) * (1 - soil) * ft * (1 - PVL.lowG) * (1 - PVL.mism) * (1 - PVL.shade) * (1 - PVL.dcw) * etaI, lim = Pac * (fault === "inv" && G > 700 ? 0.95 : 1), ac = Math.min(pre, lim);
        H += G / 1000; Enom += nom; Etemp += nom * (1 - PVL.iam) * (1 - soil) * (1 - ft); Eclip += pre - ac; Eac += ac; Tw += Tc * G; }
      mo.push({ H: H * D, Enom: (Enom * D) / 1000, Etemp: (Etemp * D) / 1000, Eclip: (Eclip * D) / 1000, Eac: (Eac * D * (1 - PVL.ac) * (1 - PVL.avail)) / 1000, Tc: Tw / Math.max(1, H * 1000), Ta: S.Ta[m] });
    }
    return mo;
  }
  // ---- салхи: Вейбулл (k = 2), 80 м-ийн тэнхлэг, нягтын засвартай 2 МВт-ын чадлын муруй
  const wtc = (v) => (v < 3 || v > 25 ? 0 : clamp((v ** 3 - 27) / (11.5 ** 3 - 27), 0, 1));
  function wtModel(fault) {
    const S = site(), n = Math.max(1, Math.round(cap() / 2)), mo = [];
    for (let m = 0; m < 12; m++) {
      const vh = S.v[m] * (80 / 10) ** 0.14, c = vh / 0.8862, rho = 1.225 * Math.exp(-S.alt / 8400) * (288 / (273 + S.Ta[m])), k = 2, D = MDAYS[m] * 24; let cf = 0, cfr = 0;
      for (let v = 0.25; v < 30; v += 0.5) { const f = (k / c) * (v / c) ** (k - 1) * Math.exp(-((v / c) ** k)) * 0.5; cf += f * wtc(v * Math.cbrt(rho / 1.225)); cfr += f * Math.min(wtc(v * Math.cbrt(rho / 1.225)), fault === "inv" ? 0.8 : 1); }
      const ice = S.Ta[m] < -5 ? (X.p.site === "khangai" ? 0.03 : 0.01) : 0, gross = n * 2 * cf * D;
      mo.push({ H: vh, Enom: gross, Etemp: gross * ice, Eclip: n * 2 * (cf - cfr) * D, Eac: n * 2 * cfr * D * (1 - WTL.wake) * (1 - WTL.avail) * (1 - WTL.elec) * (1 - WTL.perf) * (1 - WTL.hyst) * (1 - ice), Tc: 0, Ta: S.Ta[m], rho });
    }
    return mo;
  }
  const fMul = (f) => (f === "one" ? 1 - 1 / 240 : f === "part" ? 1 - 0.1 / 240 : f === "grp" ? 1 - (6 * 0.14) / 24 : 1);
  // ---- мониторингийн өгөгдөл: хүлээгдэж буй (P50, ±Rd 0.5 %/жил) ↔ хэмжсэн (бодит Rd, гэмтэл, шуугиан, хязгаарлалт)
  function data() {
    const yr = +X.p.yr, curt = +X.p.curt / 100, R = rng(4400 + yr * 7 + Object.keys(HSITE).indexOf(X.p.site) * 31 + (isPV() ? 0 : 999));
    const base = isPV() ? pvModel("none") : wtModel("none"), real = isPV() ? pvModel(X.p.flt) : wtModel(X.p.flt), dExp = (1 - 0.005) ** (yr - 1), dReal = (1 - +X.p.rd / 100) ** (yr - 1), fm = fMul(X.p.flt);
    const mo = base.map((b, m) => { const r = real[m], cm = curt * (isPV() ? (m >= 3 && m <= 8 ? 1.3 : 0.6) : (m >= 2 && m <= 5 ? 1.4 : 0.8)), meas = r.Eac * dReal * fm * (1 - cm) * (1 + 0.02 * R.g());
      return { m, H: b.H, exp: b.Eac * dExp, meas, curtE: r.Eac * dReal * fm * cm, Tc: b.Tc, Ta: b.Ta, Enom: b.Enom, Etemp: b.Etemp, Eclip: r.Eclip }; });
    const E = sum(mo.map((q) => q.meas)), Ex = sum(mo.map((q) => q.exp)), H = sum(mo.map((q) => q.H)), P = cap();
    const Yf = (E * 1000) / (P * 1000), Yr = H, PR = isPV() ? Yf / Math.max(1e-6, Yr) : NaN, CF = E / (P * 8760);
    const Tw = isPV() ? sum(mo.map((q) => q.Tc * q.H)) / Math.max(1e-6, H) : 0, PRc = isPV() ? PR / (1 - 0.0037 * (Tw - 25)) : NaN;
    return { mo, E, Ex, H, Yf, Yr, PR, CF, PRc, Tw, curtE: sum(mo.map((q) => q.curtE)), dReal, dExp, base, real };
  }
  let D0 = null; const dat = () => D0 || (D0 = data());
  // ---- алдагдлын задаргаа (waterfall)
  function waterfall() {
    const d = dat(), mo = d.mo, nom = sum(mo.map((q) => q.Enom)), yr = +X.p.yr, L = [];
    if (isPV()) { let e = nom; const add = (n, f) => { const l = e * f; L.push([n, l]); e -= l; };
      add("Ойлт, IAM", PVL.iam); add("Тоос, цас", +X.p.soil / 100); L.push(["Температур", sum(mo.map((q) => q.Etemp))]); e -= L[L.length - 1][1];
      add("Бага цацраг", PVL.lowG); add("Mismatch", PVL.mism); add("Сүүдэр (эгнээ хоорондын)", PVL.shade); add("DC кабель", PVL.dcw); add("Инвертер (η_EU)", 1 - 0.982);
      L.push(["Хязгаарлалт (clipping)", sum(mo.map((q) => q.Eclip))]); e -= L[L.length - 1][1]; add("AC, трансформатор", PVL.ac); add("Бэлэн байдал", PVL.avail);
      add("Хуучрал", 1 - d.dReal); L.push(["Сүлжээний хязгаарлалт", d.curtE]); e -= d.curtE; const gap = e - d.E; L.push(["Гэмтэл/тайлбаргүй", Math.max(0, gap)]); return { nom, L, net: d.E, unit: "МВт·ц" }; }
    let e = nom; const add = (n, f) => { const l = e * f; L.push([n, l]); e -= l; };
    L.push(["Мөсжилт", sum(mo.map((q) => q.Etemp))]); e -= L[0][1]; add("Сэрвээний (wake)", WTL.wake); add("Бэлэн байдал", WTL.avail); add("Цахилгааны алдагдал", WTL.elec); add("Чадлын муруйн гүйцэтгэл", WTL.perf); add("Өндөр салхины гистерезис", WTL.hyst);
    L.push(["Хувиргагчийн хязгаар", sum(mo.map((q) => q.Eclip))]); e -= L[L.length - 1][1]; add("Хуучрал", 1 - d.dReal); L.push(["Сүлжээний хязгаарлалт", d.curtE]); e -= d.curtE; L.push(["Гэмтэл/тайлбаргүй", Math.max(0, e - d.E)]);
    return { nom, L, net: d.E, unit: "МВт·ц" };
  }
  // ---- олон жилийн PR → Rd (шугаман регресс ба YoY медиан)
  function degr() {
    const yr = Math.max(+X.p.yr, 1), R = rng(77 + Object.keys(HSITE).indexOf(X.p.site)), d = dat(), base = isPV() ? d.PR / Math.max(1e-6, d.dReal) : d.CF / Math.max(1e-6, d.dReal), pts = [];
    for (let t = 1; t <= yr; t++) pts.push([t, base * (1 - +X.p.rd / 100) ** (t - 1) * (1 + 0.012 * R.g()) * 100]);
    if (pts.length < 2) return { pts, ok: false };
    const n = pts.length, mx = sum(pts.map((p) => p[0])) / n, my = sum(pts.map((p) => p[1])) / n, sxx = sum(pts.map((p) => (p[0] - mx) ** 2)), b = sum(pts.map((p) => (p[0] - mx) * (p[1] - my))) / sxx, a = my - b * mx;
    const res = Math.sqrt(sum(pts.map((p) => (p[1] - a - b * p[0]) ** 2)) / Math.max(1, n - 2)), se = res / Math.sqrt(sxx), yoy = pts.slice(1).map((p, i) => (p[1] / pts[i][1] - 1) * 100).sort((x, y) => x - y);
    return { pts, ok: n >= 3, a, b, rd: (-b / a) * 100, se: (se / a) * 100, yoy: yoy.length ? -yoy[Math.floor(yoy.length / 2)] : NaN };
  }
  // ---- string / турбин хоорондын харьцуулалт: харьцаа = нэгж/медиан, робаст z = (x − медиан)/(1.4826·MAD)
  function scan() {
    const R = rng(911 + +X.p.yr), N = 24, f = X.p.flt, u = [];
    for (let i = 0; i < N; i++) { let v = 1 + 0.012 * R.g(); if (f === "one" && i === 7) v = isPV() ? 0.002 : 0; if (f === "part" && i === 15) v *= isPV() ? 0.9 : 0.95; if (f === "grp" && i >= 18) v *= isPV() ? 0.8 + 0.02 * (23 - i) : 0.96 - 0.004 * (23 - i); u.push(v); }
    const s = u.slice().sort((a, b) => a - b), med = (s[11] + s[12]) / 2, mad = (() => { const dv = u.map((x) => Math.abs(x - med)).sort((a, b) => a - b); return (dv[11] + dv[12]) / 2; })();
    const out = u.map((v, i) => ({ i, v, r: v / med, z: (v - med) / Math.max(1e-6, 1.4826 * mad) })), flag = out.filter((q) => q.r < 0.95 || (q.z < -4 && q.r < 0.97));
    const inv = [1, 1, 1, 1].map((x, i) => x * (1 + 0.006 * R.g()) * (f === "inv" && i === 2 ? 0.94 : 1));
    return { out, flag, med, inv };
  }
  // ---- эдийн засаг: NPV, IRR, LCOE, эргэн төлөгдөх
  function econ(o = {}) {
    const N = isPV() ? 25 : 20, r = +X.p.disc / 100 + (o.dr || 0), capex = cap() * +X.p.capex * 1e6 * (o.cm || 1), d = dat(), E1 = (sum(d.base.map((q) => q.Eac)) * (o.ym || 1)) * (1 - +X.p.curt / 100 * 0.9), tar = +X.p.tar * (o.tm || 1);
    let npv = -capex, cum = -capex, dcum = -capex, pb = Infinity, dpb = Infinity, sE = 0, sC = capex; const cash = [[0, -capex / 1e9]], flows = [-capex];
    for (let t = 1; t <= N; t++) { const E = E1 * (1 - +X.p.rd / 100) ** (t - 1), om = (+X.p.om / 100) * capex * 1.02 ** (t - 1), cf = E * 1000 * tar - om, df = (1 + r) ** t;
      npv += cf / df; const c0 = cum; cum += cf; if (c0 < 0 && cum >= 0) pb = t - 1 + -c0 / cf; const d0 = dcum; dcum += cf / df; if (d0 < 0 && dcum >= 0) dpb = t - 1 + -d0 / (cf / df);
      sE += (E * 1000) / df; sC += om / df; cash.push([t, dcum / 1e9]); flows.push(cf); }
    const npvAt = (i) => flows.reduce((s, f, t) => s + f / (1 + i) ** t, 0); let a = -0.9, b = 1.0, irr = NaN; if (npvAt(a) > 0 && npvAt(b) < 0) { for (let k = 0; k < 80; k++) { const m = (a + b) / 2; if (npvAt(m) > 0) a = m; else b = m; } irr = (a + b) / 2; }
    return { npv, irr, pb, dpb, lcoe: sC / Math.max(1, sE), capex, E1, cash, N, rev1: E1 * 1000 * tar };
  }

  /* ---------------------- 3D: PV парк / салхин парк, цаг уурын станц, SCADA ---------------------- */
  const pad = X.box(15.6, 0.05, 6.6, "#b8b48f", { r: 0.95 }); X.add(pad, 0, 0, 0);
  const tex = pvTex(X), pvRows = [-2.1, -0.95, 0.2, 1.35].map((z) => { const r = pvRow(X, 8, tex, { w: 0.78, d: 0.46, rows: 2, tilt: 0.7, y: 0.42 }); X.add(r.g, -3.7, 0.05, z); X.tag(r.panels[0], "PV парк: эгнээ бүр 2 × 8 модуль (string), налуу ≈ өргөрөг"); return r; });
  const hot = X.sphere(0.12, basic(X, { c: "#ff3b1f", op: 0.85, add: true }), { seg: 12 }); hot.scale.y = 0.3; hot.visible = false; X.g.add(hot);
  const wts = [-6.3, -3.6, -0.9].map((x) => { const t = windTurbine(X, 5.2, 1.3, { c: "#e2e8f0" }); X.add(t.g, x, 0.05, -2.4); X.tag(t.g.children[0], "2 МВт салхин турбин (80 м тэнхлэг, pitch/yaw удирдлагатай)"); return t; });
  const house = new T.Group(); X.add(house, 2.4, 0.05, -2.2); house.add(X.rbox(2.0, 1.4, 1.3, 0.05, "#e7e5e4")); const roof = X.box(2.2, 0.1, 1.5, "#57534e"); roof.position.y = 1.4; house.add(roof);
  const door = X.box(0.4, 0.9, 0.03, "#475569"); door.position.set(-0.5, 0, 0.66); house.add(door); X.tag(house.children[0], "Удирдлагын байр: SCADA, мониторингийн сервер, 35 кВ-ын хуваарилах байгууламж");
  const mast = new T.Group(); X.add(mast, 0.9, 0.05, -2.8); mast.add(X.cyl(0.03, 0.04, 2.6, "#94a3b8", { m: 0.6, seg: 8 }));
  const pyr = X.sphere(0.09, own(X, "#f8fafc", { op: 0.7 }), { seg: 12 }); pyr.position.set(0.25, 2.0, 0); mast.add(pyr); const arm = X.box(0.5, 0.03, 0.03, "#64748b"); arm.position.set(0.12, 1.95, 0); mast.add(arm); X.tag(pyr, "Цаг уурын станц: POA пиранометр (ISO 9060 A анги), модулийн T, анемометр");
  const cups = new T.Group(); cups.position.set(0, 2.62, 0); mast.add(cups); for (let k = 0; k < 3; k++) { const a = X.box(0.25, 0.02, 0.02, "#475569"); a.geometry.translate(0.125, 0, 0); a.rotation.y = (k * TAU) / 3; cups.add(a); const c = X.sphere(0.05, "#1f2937", { seg: 8 }); c.position.set(Math.cos((k * TAU) / 3) * 0.25, 0, -Math.sin((k * TAU) / 3) * 0.25); cups.add(c); }
  const invSt = X.rbox(1.3, 1.0, 0.8, 0.04, "#f1f5f9"); X.add(invSt, 0.4, 0.05, -0.8); X.tag(invSt, "Инвертерийн станц (4 × 2.5 МВА төв инвертер) + 0.69/35 кВ трансформатор");
  const smon = X.screen(1.4, 0.85, { px: 512, bg: "#0b1220" }); const sStand = X.box(0.08, 0.9, 0.08, "#475569"); X.add(sStand, 1.1, 0.05, 1.5); smon.mesh.position.set(1.1, 1.35, 1.55); X.g.add(smon.mesh); X.tag(smon.mesh, "String/турбины мониторинг: 24 нэгжийн харьцангуй гарц");
  const hmi = board(X, 3.9, 2.4, { y: 0.9, px: 1024, bg: "#0b1220" }); X.add(hmi.g, 5.6, 0, -1.9); X.tag(hmi.scr.mesh, "Гүйцэтгэлийн хяналтын самбар: E, PR, CF, Yf, сарын гарц");
  const drone = new T.Group(); drone.visible = false; X.g.add(drone); drone.add(X.box(0.3, 0.08, 0.3, "#111827")); const props = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const p = X.cyl(0.13, 0.13, 0.01, own(X, "#94a3b8", { op: 0.5 }), { seg: 12 }); p.position.set(a * 0.2, 0.06, b * 0.2); drone.add(p); return p; });
  const cam = X.box(0.08, 0.08, 0.1, "#f59e0b"); cam.position.y = -0.08; drone.add(cam);
  const fl = flow(X, [[-0.5, 0.3, -0.3], [0.4, 0.4, -0.8], [1.6, 0.3, -1.6], [2.4, 0.6, -2.2]], 12, 0.05, "#4ade80"); X.g.add(fl.mesh);
  const lblA = X.label("", [-3.7, 1.6, -0.4]), lblW = X.label("", [0.9, 3.1, -2.8]), lblS = X.label("", [1.1, 2.0, 1.5]);

  let S0 = null, droneT = -1, dirty = true, sim = 0, loaded = false;
  function drawHMI() {
    const d = dat(), pv = isPV();
    hmi.scr.set((g, W, H) => {
      hmiHead(g, W, `${pv ? "PV парк" : "Салхин парк"} ${nf(cap(), 1)} МВт · ${site().n.split(" (")[0]} · ${X.p.yr}-р жил`, X.p.flt === "none" ? "ХЭВИЙН" : "ШАЛГАХ", X.p.flt === "none" ? "#16a34a" : "#f59e0b", "IEC 61724-1");
      const tiles = [["E жил", nf(d.E / 1000, 2) + " ГВт·ц", "#e2e8f0"], ["Хүлээгдэж (P50)", nf(d.Ex / 1000, 2) + " ГВт·ц", "#94a3b8"], ["CF", nf(d.CF * 100, 1) + " %", "#86efac"], ["Yf", nf(d.Yf, 0) + " кВт·ц/кВт", "#fde68a"],
        pv ? ["PR / PR_T", `${nf(d.PR * 100, 1)} / ${nf(d.PRc * 100, 1)} %`, d.PR < 0.75 ? "#f87171" : "#86efac"] : ["Хязгаарлалт", nf(d.curtE, 0) + " МВт·ц", "#fca5a5"], ["Зөрүү", `${nf((d.E / Math.max(1e-6, d.Ex) - 1) * 100, 1)} %`, d.E < d.Ex * 0.97 ? "#f87171" : "#86efac"]];
      tiles.forEach(([k, v, c], i) => kv(g, 20 + (i % 2) * 196, 78 + Math.floor(i / 2) * 80, k, v, c, 23));
      const x0 = 410, y0 = 70, w = W - x0 - 20, h = H - y0 - 70, mx = Math.max(1, ...d.mo.map((q) => Math.max(q.exp, q.meas))) * 1.1, bw = w / 12;
      g.strokeStyle = "#1e293b"; for (let k = 0; k <= 4; k++) { const yy = y0 + h - (h * k) / 4; g.beginPath(); g.moveTo(x0, yy); g.lineTo(x0 + w, yy); g.stroke(); txt(g, nf((mx * k) / 4, 0), x0 - 6, yy, { f: F(14, 700), c: "#64748b", a: "right" }); }
      d.mo.forEach((q, m) => { const xx = x0 + m * bw; g.fillStyle = "#334155"; g.fillRect(xx + bw * 0.12, y0 + h - (h * q.exp) / mx, bw * 0.36, (h * q.exp) / mx); g.fillStyle = q.meas < q.exp * 0.95 ? "#f87171" : "#38bdf8"; g.fillRect(xx + bw * 0.5, y0 + h - (h * q.meas) / mx, bw * 0.36, (h * q.meas) / mx);
        txt(g, String(m + 1), xx + bw / 2, y0 + h + 14, { f: F(15, 700), c: "#94a3b8", a: "center" }); });
      txt(g, "Сарын гарц, МВт·ц: хүлээгдэж (саарал) ↔ хэмжсэн (цэнхэр/улаан)", x0, H - 26, { f: F(16, 700), c: "#94a3b8" });
      if (S0) { g.fillStyle = "#111827"; g.fillRect(0, H - 96, 400, 96); txt(g, `Скан: ${S0.flag.length} нэгж хэвийн бус`, 16, H - 70, { f: F(19, 800), c: S0.flag.length ? "#fca5a5" : "#86efac" }); txt(g, S0.flag.length ? S0.flag.slice(0, 4).map((q) => `#${q.i + 1} (${nf(q.r * 100, 0)} %)`).join(", ") : "бүх нэгж ±5 % дотор", 16, H - 38, { f: F(17, 700), c: "#e2e8f0" }); }
    });
  }
  function drawStr() {
    smon.set((g, W, H) => { txt(g, isPV() ? "String-ийн гүйдэл / медиан" : "Турбины гарц / медиан", 10, 20, { f: F(22, 800), c: "#e2e8f0" });
      const s = S0, bw = (W - 20) / 24; if (!s) { txt(g, "«Нэгжүүдийг харьцуулах»-ыг дарна уу", 10, H / 2, { f: F(20, 700), c: "#64748b" }); return; }
      s.out.forEach((q) => { const hh = (H - 70) * clamp(q.r, 0, 1.1) / 1.1, bad = q.r < 0.95 || (q.z < -4 && q.r < 0.97); g.fillStyle = bad ? "#ef4444" : "#22c55e"; g.fillRect(10 + q.i * bw + 2, H - 30 - hh, bw - 4, hh); });
      const y95 = H - 30 - ((H - 70) * 0.95) / 1.1; g.strokeStyle = "#f59e0b"; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(10, y95); g.lineTo(W - 10, y95); g.stroke(); g.setLineDash([]); txt(g, "95 %", W - 12, y95 - 10, { f: F(16, 800), c: "#f59e0b", a: "right" }); });
  }
  function setChart() {
    X.bars(null);
    const gv = X.p.gv, d = dat();
    if (gv === "pr") { X.chartCfg({ x: "Сар", y: isPV() ? "PR, %" : "CF, %", type: "line", series: isPV() ? [{ n: "PR (хэмжсэн)", c: "#2563eb" }, { n: "PR_T (25 °C-д засварласан)", c: "#16a34a" }, { n: "T_cell (жинлэсэн), °C", c: "#f59e0b" }] : [{ n: "CF (хэмжсэн)", c: "#2563eb" }, { n: "CF (хүлээгдэж)", c: "#94a3b8" }], xr: [1, 12], yr: null, lines: [] });
      if (isPV()) { X.plotSet(0, d.mo.map((q) => [q.m + 1, ((q.meas * 1000) / (cap() * 1000) / Math.max(1e-6, q.H)) * 100])); X.plotSet(1, d.mo.map((q) => [q.m + 1, ((q.meas * 1000) / (cap() * 1000) / Math.max(1e-6, q.H) / (1 - 0.0037 * (q.Tc - 25))) * 100])); X.plotSet(2, d.mo.map((q) => [q.m + 1, q.Tc])); }
      else { X.plotSet(0, d.mo.map((q) => [q.m + 1, (q.meas / (cap() * MDAYS[q.m] * 24)) * 100])); X.plotSet(1, d.mo.map((q) => [q.m + 1, (q.exp / (cap() * MDAYS[q.m] * 24)) * 100])); } }
    else if (gv === "wf") { const w = waterfall(); X.chartCfg({ x: "", y: `Алдагдал, % (нэрлэсэн ${nf(w.nom, 0)} МВт·ц-аас)`, type: "bar", series: [], lines: [], xr: null, yr: null }); X.bars(w.L.map(([n, v]) => [n, +((v / w.nom) * 100).toFixed(2), n.startsWith("Гэмтэл") ? "#dc2626" : n.startsWith("Сүлжээ") || n.startsWith("Хуучрал") ? "#f59e0b" : "#2563eb"])); }
    else if (gv === "deg") { const r = degr(); X.chartCfg({ x: "Ашиглалтын жил", y: isPV() ? "PR, %" : "CF, %", type: "line", series: [{ n: "Жилийн утга", c: "#2563eb", type: "scatter" }, { n: "Шугаман регресс", c: "#dc2626" }], xr: [0.5, Math.max(3, +X.p.yr) + 0.5], yr: null, lines: [] });
      X.plotSet(0, r.pts); X.plotSet(1, r.ok ? [[1, r.a + r.b], [+X.p.yr, r.a + r.b * +X.p.yr]] : []); }
    else if (gv === "str") { const s = S0 || scan(); X.chartCfg({ x: "", y: "Нэгж / медиан, %", type: "bar", series: [], lines: [{ y: 95, n: "95 %", c: "#f59e0b" }], xr: null, yr: null }); X.bars(s.out.map((q) => [`${q.i + 1}`, +(q.r * 100).toFixed(1), q.r < 0.95 || (q.z < -4 && q.r < 0.97) ? "#dc2626" : "#16a34a"])); }
    else if (gv === "cash") { const e = econ(); X.chartCfg({ x: "Жил", y: "Хуримтлагдсан дисконтолсон мөнгөн урсгал, тэрбум ₮", type: "line", series: [{ n: `Тариф ${X.p.tar} ₮/кВт·ц`, c: "#2563eb" }, { n: "Тариф −20 %", c: "#dc2626" }, { n: "Тариф +20 %", c: "#16a34a" }], xr: [0, e.N], yr: null, lines: [{ y: 0, c: "#111827" }] });
      X.plotSet(0, e.cash); X.plotSet(1, econ({ tm: 0.8 }).cash); X.plotSet(2, econ({ tm: 1.2 }).cash); }
    else if (gv === "sens") { const ks = [-30, -20, -10, 0, 10, 20, 30], f = (o) => ks.map((k) => [k, econ(o(k / 100)).npv / 1e9]);
      X.chartCfg({ x: "Параметрийн өөрчлөлт, %", y: "NPV, тэрбум ₮", type: "line", series: [{ n: "Тариф", c: "#2563eb" }, { n: "Гарц (кВт·ц)", c: "#16a34a" }, { n: "CAPEX", c: "#dc2626" }, { n: "Хүү (±% цэг ×0.1)", c: "#7c3aed" }], xr: [-30, 30], yr: null, lines: [{ y: 0, c: "#111827" }] });
      X.plotSet(0, f((k) => ({ tm: 1 + k }))); X.plotSet(1, f((k) => ({ ym: 1 + k }))); X.plotSet(2, f((k) => ({ cm: 1 + k }))); X.plotSet(3, f((k) => ({ dr: k / 10 }))); }
    else { X.chartCfg({ x: "Сар", y: "Эрчим хүч, МВт·ц", type: "line", series: [{ n: "Хүлээгдэж буй (P50 загвар)", c: "#64748b" }, { n: "Хэмжсэн (тоолуур)", c: "#2563eb" }, { n: "Сүлжээний хязгаарлалт", c: "#f59e0b" }], xr: [1, 12], yr: null, lines: [] });
      X.plotSet(0, d.mo.map((q) => [q.m + 1, q.exp])); X.plotSet(1, loaded ? d.mo.map((q) => [q.m + 1, q.meas]) : []); X.plotSet(2, loaded ? d.mo.map((q) => [q.m + 1, q.curtE]) : []); }
  }
  const unitN = () => (isPV() ? "string" : "турбин");
  const I = {
    title: "Сэргээгдэх эрчим хүчний үйлдвэрлэл, үр ашгийн шинжилгээ: CF, PR, алдагдлын задаргаа, хуучрал, гэмтэл илрүүлэх, LCOE, NPV, IRR",
    goal: "Ашиглалтад байгаа <b>PV парк</b> эсвэл <b>салхин паркийн</b> мониторингийн (SCADA) өгөгдлөөр сарын гарцыг P50 загвартай харьцуулж <b>CF</b>, <b>хувийн гарц Y<sub>f</sub></b>, <b>PR</b> (температураар засварласан PR<sub>T</sub>)-ийг IEC 61724-1-ээр тооцох; нэрлэсэн энергиэс цэвэр гарц хүртэлх <b>алдагдлын waterfall</b>-ийг задлах; олон жилийн PR-аар <b>хуучрал R<sub>d</sub> %/жил</b>-ийг регресс ба YoY аргаар үнэлэх; string/турбин хоорондын <b>харьцуулалтаар гэмтэл</b> илрүүлэх; <b>LCOE, NPV, IRR</b>, эргэн төлөгдөх хугацаа, тарифын <b>мэдрэмжийн шинжилгээ</b> хийх.",
    kit: ["PV парк (эгнээ, string, төв инвертер) эсвэл 2 МВт-ын турбинууд", "Цаг уурын станц (POA пиранометр, модулийн температур, анемометр)", "SCADA / мониторингийн сервер, тоолуур (0.2S анги), string-ийн гүйдлийн хяналт", "Дулааны камертай дрон (IEC TS 62446-3)", "Санхүүгийн загвар (хүснэгт)"],
    theory: "<p><b>IEC 61724-1 үзүүлэлт:</b> лавлах гарц Y<sub>r</sub> = H<sub>POA</sub>/G<sub>STC</sub> (ц), эцсийн гарц Y<sub>f</sub> = E<sub>AC</sub>/P<sub>DC,STC</sub> (кВт·ц/кВт), гүйцэтгэлийн харьцаа PR = Y<sub>f</sub>/Y<sub>r</sub> (ердийн 0.75–0.85); температураар засварласан PR<sub>T</sub> = PR/[1 + γ(T<sub>cell</sub> − 25)] (γ = −0.37 %/°C) — улирлын хэлбэлзлийг арилгана. Хүчин чадлын коэффициент CF = E/(P<sub>н</sub>·8760): PV 14–20 %, салхи 25–40 %.</p>" +
      "<p><b>Алдагдлын задаргаа (PV):</b> ойлт (IAM) → тоос → температур → бага цацраг → mismatch → сүүдэр → DC кабель → инвертер → хязгаарлалт (DC/AC харьцаа) → AC/трансформатор → бэлэн байдал → хуучрал → сүлжээний хязгаарлалт. <b>Салхи:</b> E<sub>gross</sub> = N·Σf(v)·P(v)·8760, Вейбулл f(v) = (k/c)(v/c)<sup>k−1</sup>e<sup>−(v/c)<sup>k</sup></sup>, v<sub>h</sub> = v<sub>10</sub>(h/10)<sup>α</sup>; сэрвээ 6–12 %, бэлэн байдал 2–4 %, мөсжилт.</p>" +
      "<p><b>Хуучрал:</b> PR<sub>t</sub> = PR<sub>1</sub>·(1 − R<sub>d</sub>)<sup>t−1</sup>; R<sub>d</sub>-ийг шугаман регрессийн налуугаар (R<sub>d</sub> = −b/a) эсвэл жил дараалсан харьцааны медианаар (YoY, NREL RdTools) үнэлнэ; ердийн c-Si 0.4–0.8 %/жил. <b>Гэмтэл илрүүлэх:</b> нэг инвертерийн string-үүдийг медиантай харьцуулж харьцаа &lt; 95 % эсвэл робаст z = (x − медиан)/(1.4826·MAD) &lt; −3 бол хэвийн бус; 0 — гал хамгаалагч/холбогч, ~90 % — bypass диод, бүлгээр буурвал PID, тоос.</p>" +
      "<p><b>Эдийн засаг:</b> NPV = −CAPEX + Σ(E<sub>t</sub>·тариф − O&M<sub>t</sub>)/(1+r)<sup>t</sup>; IRR — NPV = 0 байх r; LCOE = (CAPEX + ΣO&M<sub>t</sub>/(1+r)<sup>t</sup>)/ΣE<sub>t</sub>/(1+r)<sup>t</sup>; энгийн ба дисконтолсон эргэн төлөгдөх хугацаа; мэдрэмж (spider) — тариф, гарц, CAPEX, хүүгийн ±30 %.</p>",
    safety: "PV парк дотор DC хүчдэл ≤ 1500 В — string-ийн хэмжилтийг тусгаарлагдсан хавчаараар, холбогчийг ачаалалтай үед салгахгүй; дулааны камертай дроны нислэгийг агаарын зайн зөвшөөрөл, ≥ 600 Вт/м² цацрагт хийнэ; турбинд авирах үед уналтаас хамгаалах хэрэгсэл, роторыг түгжинэ.",
    steps: ["Мониторингийн өгөгдлийг татаж сарын гарцыг P50-тай харьцуулна", "CF, Y_f, PR, PR_T-г тооцоолж улирлын хэлбэлзлийг тайлбарлана", "Алдагдлын waterfall-ыг задлан хамгийн их алдагдлыг тодорхойлно", "Олон жилийн өгөгдлөөр R_d-г регресс ба YoY-аар үнэлнэ", "String/турбин хоорондын харьцуулалт, дроны дулааны зургаар гэмтлийг олно", "LCOE, NPV, IRR, эргэн төлөгдөх хугацааг тооцно", "Тариф, гарц, CAPEX-ийн мэдрэмжийн шинжилгээ хийнэ"],
    params: [
      { k: "type", n: "Станцын төрөл", opts: [["pv", "PV парк"], ["wind", "Салхин парк (2 МВт турбин)"]], v: "pv" },
      { k: "site", n: "Байршил", opts: Object.entries(HSITE).map(([k, v]) => [k, v.n]), v: "gobi" },
      { k: "cap", n: "Хүчин чадал (PV — DC)", u: "МВт", min: 1, max: 100, step: 1, v: 10 },
      { k: "yr", n: "Ашиглалтын жил", min: 1, max: 12, step: 1, v: 5 },
      { k: "dcac", n: "DC/AC харьцаа (PV)", min: 1.0, max: 1.5, step: 0.05, v: 1.25 },
      { k: "soil", n: "Тоос, цасны алдагдал (PV)", u: "%", min: 0, max: 12, step: 0.5, v: 3 },
      { k: "curt", n: "Сүлжээний хязгаарлалт", u: "%", min: 0, max: 30, step: 1, v: 4 },
      { k: "rd", n: "Бодит хуучрал R_d", u: "%/жил", min: 0.1, max: 2.0, step: 0.1, v: 0.7 },
      { k: "flt", n: "Гэмтэл оруулах", opts: YFLT, v: "none" },
      { k: "tar", n: "Худалдан авах тариф (жишээ)", u: "₮/кВт·ц", min: 100, max: 600, step: 5, v: 300 },
      { k: "capex", n: "Хөрөнгө оруулалт (жишээ)", u: "сая ₮/МВт", min: 1000, max: 7000, step: 50, v: 2600 },
      { k: "om", n: "O&M зардал", u: "% CAPEX/жил", min: 0.5, max: 4, step: 0.1, v: 1.5 },
      { k: "disc", n: "Хөнгөлөлтийн хүү (WACC)", u: "%", min: 3, max: 16, step: 0.5, v: 10 },
      { k: "gv", n: "График", opts: [["month", "Сарын гарц: P50 ↔ хэмжсэн"], ["pr", "PR / CF сар бүр"], ["wf", "Алдагдлын waterfall"], ["deg", "Хуучрал (регресс)"], ["str", "Нэгжийн харьцуулалт"], ["cash", "Мөнгөн урсгал"], ["sens", "Мэдрэмж (spider)"]], v: "month" },
    ],
    actions: [{ k: "load", n: "Мониторингийн өгөгдөл татах", icon: "dl", pri: true }, { k: "kpi", n: "KPI тооцох (CF, PR)", icon: "check" }, { k: "wf", n: "Алдагдлын задаргаа", icon: "board" },
      { k: "deg", n: "Хуучрал үнэлэх", icon: "timer" }, { k: "scan", n: "Нэгжүүдийг харьцуулах + дрон", icon: "search" }, { k: "fin", n: "NPV / IRR / LCOE", icon: "zap" }],
    chart: { x: "Сар", y: "МВт·ц", type: "line", series: [{ n: "P50" }] },
    cols: ["Мөр", "H_POA кВт·ц/м² / v_h м/с", "E хүлээгдэж, МВт·ц", "E хэмжсэн, МВт·ц", "PR / CF, %", "Y_f, кВт·ц/кВт", "Тайлбар"],
    view: { pos: [0.2, 8.4, 16.4], target: [0, 1.2, -0.6] },
    reset() { D0 = null; S0 = null; droneT = -1; loaded = false; hot.visible = false; drone.visible = false; X.result(null); setChart(); dirty = true; },
    onParam(k) {
      if (k === "type") { X.setParam("capex", isPV() ? 2600 : 4500); X.setParam("tar", isPV() ? 300 : 330); X.setParam("rd", isPV() ? 0.7 : 0.4); }
      if (k !== "gv") { D0 = null; if (k === "flt" || k === "yr" || k === "type") { S0 = null; hot.visible = false; } }
      if (k === "flt" && X.p.flt !== "none") X.note("Гэмтэл оруулсан — станцын нийт гарцад бага нөлөөлж болох тул KPI, waterfall, нэгжийн харьцуулалтаар илрүүлнэ үү.");
      if (k === "tar" || k === "capex" || k === "disc") X.step(6);
      setChart(); dirty = true;
    },
    onAction(k) {
      const d = dat(), pv = isPV();
      if (k === "load") { loaded = true; d.mo.forEach((q) => X.row([`${MN[q.m]} сар`, nf(q.H, pv ? 0 : 2), nf(q.exp, 0), nf(q.meas, 0), pv ? nf(((q.meas * 1000) / (cap() * 1000) / Math.max(1e-6, q.H)) * 100, 1) : nf((q.meas / (cap() * MDAYS[q.m] * 24)) * 100, 1), nf((q.meas * 1000) / (cap() * 1000), 1), `${(q.meas / Math.max(1e-6, q.exp) - 1) * 100 >= 0 ? "+" : ""}${nf((q.meas / Math.max(1e-6, q.exp) - 1) * 100, 1)} %${q.curtE > 1 ? `, хязгаарлалт ${nf(q.curtE, 0)}` : ""}`]));
        X.setParam("gv", "month"); X.step(0); X.note(`${X.p.yr}-р жилийн 12 сарын өгөгдөл: нийт ${nf(d.E, 0)} МВт·ц (P50: ${nf(d.Ex, 0)}).`); }
      else if (k === "kpi") { X.row(["Жил — нийт", nf(d.H, pv ? 0 : 2), nf(d.Ex, 0), nf(d.E, 0), pv ? nf(d.PR * 100, 1) : nf(d.CF * 100, 1), nf(d.Yf, 0), pv ? `CF ${nf(d.CF * 100, 1)} %, PR_T ${nf(d.PRc * 100, 1)} %, T_cell ${nf(d.Tw, 1)} °C` : `CF ${nf(d.CF * 100, 1)} %, бүрэн ачааллын цаг ${nf(d.CF * 8760, 0)}`]);
        const mo = d.mo.map((q) => ({ m: q.m, pr: pv ? (q.meas * 1000) / (cap() * 1000) / Math.max(1e-6, q.H) : q.meas / (cap() * MDAYS[q.m] * 24) })), hi = mo.reduce((a, b) => (b.pr > a.pr ? b : a)), lo = mo.reduce((a, b) => (b.pr < a.pr ? b : a));
        X.result(pv ? `<b>KPI (IEC 61724-1):</b> E = ${nf(d.E, 0)} МВт·ц, Y<sub>r</sub> = ${nf(d.Yr, 0)} ц, Y<sub>f</sub> = <b>${nf(d.Yf, 0)} кВт·ц/кВт</b>, <b>PR = ${nf(d.PR * 100, 1)} %</b> (PR<sub>T</sub> = ${nf(d.PRc * 100, 1)} %), <b>CF = ${nf(d.CF * 100, 1)} %</b>. PR хамгийн их ${MN[hi.m]} сард (${nf(hi.pr * 100, 1)} %, хүйтэн модуль), хамгийн бага ${MN[lo.m]} сард (${nf(lo.pr * 100, 1)} % — ${lo.m >= 4 && lo.m <= 8 ? "халуун, хязгаарлалт" : "цас, бага нар"}). P50-тай зөрүү ${nf((d.E / d.Ex - 1) * 100, 1)} %.`
          : `<b>KPI:</b> E = ${nf(d.E, 0)} МВт·ц, <b>CF = ${nf(d.CF * 100, 1)} %</b>, бүрэн ачааллын ${nf(d.CF * 8760, 0)} цаг, хувийн гарц ${nf(d.Yf, 0)} кВт·ц/кВт. Хамгийн салхитай ${MN[hi.m]} сар (CF ${nf(hi.pr * 100, 0)} %), хамгийн бага ${MN[lo.m]} сар (${nf(lo.pr * 100, 0)} %). P50-тай зөрүү ${nf((d.E / d.Ex - 1) * 100, 1)} %.`);
        X.setParam("gv", "pr"); X.step(1); }
      else if (k === "wf") { const w = waterfall(); let e = w.nom; X.row(["Нэрлэсэн (STC/брутто)", "—", "—", nf(w.nom, 0), "100", "—", pv ? "H_POA × P_DC" : "Вейбулл × чадлын муруй"]);
        w.L.forEach(([n, v]) => { e -= v; if (v > 0.5) X.row([`− ${n}`, "—", "—", nf(e, 0), nf((e / w.nom) * 100, 1), "—", `${nf(v, 0)} МВт·ц (${nf((v / w.nom) * 100, 2)} %)`]); });
        const top = w.L.slice().sort((a, b) => b[1] - a[1])[0]; X.note(`Хамгийн их алдагдал: ${top[0]} (${nf((top[1] / w.nom) * 100, 1)} %). Цэвэр гарц ${nf(w.net, 0)} МВт·ц = нэрлэсэний ${nf((w.net / w.nom) * 100, 1)} %.`); X.setParam("gv", "wf"); X.step(2); }
      else if (k === "deg") { const r = degr(); if (!r.ok) { X.note("R_d-г найдвартай үнэлэхэд дор хаяж 3 жилийн өгөгдөл хэрэгтэй — «Ашиглалтын жил»-ийг нэмэгдүүл.", true); X.setParam("gv", "deg"); setChart(); return; }
        X.row([`Хуучрал (${X.p.yr} жил)`, "—", "—", "—", nf(r.a + r.b, 1), "—", `R_d регресс ${nf(r.rd, 2)} ± ${nf(r.se * 1.96, 2)} %/жил (95 %), YoY медиан ${nf(r.yoy, 2)} %/жил; бодит ${X.p.rd} %/жил`]);
        X.note(`R_d ≈ ${nf(r.rd, 2)} %/жил (95 % итгэлийн муж ±${nf(r.se * 1.96, 2)}). ${r.rd > 1 ? "Баталгааны (0.5–0.7 %/жил) хэмжээнээс их — PID, LID/LeTID, гэмтлийг шалга." : "Хэвийн мужид."} Цөөн жил, их шуугиантай үед тодорхойгүй байдал их.`); X.setParam("gv", "deg"); X.step(3); }
      else if (k === "scan") { S0 = scan(); droneT = 0; drone.visible = true;
        S0.flag.forEach((q) => X.row([`${unitN()} #${q.i + 1}`, "—", "—", "—", nf(q.r * 100, 1), "—", `робаст z = ${nf(q.z, 1)} — ${q.r < 0.05 ? (pv ? "гүйдэлгүй: гал хамгаалагч/холбогч тасарсан" : "турбин зогссон") : q.r < 0.93 && q.i < 18 ? (pv ? "bypass диод богино, нэг дэд хэсэг ажиллахгүй" : "yaw/pitch алдаа") : pv ? "PID (сөрөг туйлын ойролцоо string-үүд)" : "ирний ирмэгийн элэгдэл"}`]));
        const iv = S0.inv, im = iv.slice().sort((a, b) => a - b)[1], badI = iv.findIndex((v) => v < im * 0.97);
        if (badI >= 0) X.row([`Инвертер #${badI + 1}`, "—", "—", "—", nf((iv[badI] / im) * 100, 1), "—", "Нэгжүүд хэвийн боловч AC гаралт бага — инвертер халж чадал хязгаарласан (шүүлтүүр, сэнс)"]);
        X.note(S0.flag.length || badI >= 0 ? `${S0.flag.length} ${unitN()}${badI >= 0 ? " + 1 инвертер" : ""} хэвийн бус. Станцын нийт гарцад ${nf((1 - fMul(X.p.flt)) * 100, 2)} %-ийн нөлөөтэй — зөвхөн нэгжийн түвшинд илэрнэ.` : "Бүх нэгж медианаас ±5 % дотор — гэмтэл илрээгүй.", !!(S0.flag.length || badI >= 0));
        X.setParam("gv", "str"); X.step(4); }
      else if (k === "fin") { const e = econ(), lo = econ({ tm: 0.8 }), hi2 = econ({ tm: 1.2 }); let be = NaN; { let a = 0.2, b = 3; if (econ({ tm: a }).npv < 0 && econ({ tm: b }).npv > 0) { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (econ({ tm: m }).npv < 0) a = m; else b = m; } be = ((a + b) / 2) * +X.p.tar; } }
        X.row(["Санхүүгийн загвар", "—", "—", nf(e.E1, 0), "—", "—", `NPV ${nf(e.npv / 1e9, 2)} тэрбум ₮, IRR ${Number.isFinite(e.irr) ? nf(e.irr * 100, 1) + " %" : "—"}, LCOE ${nf(e.lcoe, 0)} ₮/кВт·ц, эргэн төлөгдөх ${Number.isFinite(e.pb) ? nf(e.pb, 1) : "—"} / ${Number.isFinite(e.dpb) ? nf(e.dpb, 1) : "—"} жил`]);
        X.result(`<b>Эдийн засаг (${e.N} жил, WACC ${X.p.disc} %):</b> CAPEX ${nf(e.capex / 1e9, 1)} тэрбум ₮, 1-р жилийн гарц ${nf(e.E1, 0)} МВт·ц, орлого ${nf(e.rev1 / 1e9, 2)} тэрбум ₮/жил. <b>NPV = ${nf(e.npv / 1e9, 2)} тэрбум ₮</b>, <b>IRR = ${Number.isFinite(e.irr) ? nf(e.irr * 100, 1) + " %" : "—"}</b>, <b>LCOE = ${nf(e.lcoe, 0)} ₮/кВт·ц</b>, энгийн эргэн төлөгдөх ${Number.isFinite(e.pb) ? nf(e.pb, 1) + " жил" : "—"}, дисконтолсон ${Number.isFinite(e.dpb) ? nf(e.dpb, 1) + " жил" : "—"}.
          Тарифын мэдрэмж: −20 % → NPV ${nf(lo.npv / 1e9, 2)}, +20 % → ${nf(hi2.npv / 1e9, 2)} тэрбум ₮; NPV = 0 болох (break-even) тариф ≈ <b>${Number.isFinite(be) ? nf(be, 0) : "—"} ₮/кВт·ц</b> (= LCOE-той ойролцоо, O&M-ийн өсөлт ба хуучралаар зөрнө).`);
        X.setParam("gv", X.p.gv === "cash" ? "sens" : "cash"); X.step(5); X.step(6); }
      setChart(); dirty = true;
    },
    tick(dt) {
      sim += dt; const pv = isPV(), d = dat();
      pvRows.forEach((r) => (r.g.visible = pv)); wts.forEach((t) => { t.g.visible = !pv; t.rotor.rotation.z -= dt * 2.2; });
      cups.rotation.y += dt * 8; fl.set(true, 0.3); fl.tick(dt);
      if (droneT >= 0) { droneT += dt; const T6 = 7, u = clamp(droneT / T6, 0, 1);
        if (pv) { const row = Math.min(3, Math.floor(u * 4)), f = (u * 4) % 1, x = -6.8 + 6.2 * (row % 2 ? 1 - f : f); drone.position.set(x, 2.0 + 0.05 * Math.sin(sim * 7), [-2.1, -0.95, 0.2, 1.35][row]); }
        else { const a = u * TAU; drone.position.set(-3.6 + 3.2 * Math.cos(a), 3.6, -2.4 + 1.2 * Math.sin(a)); }
        props.forEach((p) => (p.rotation.y += dt * 60));
        if (droneT > T6) { droneT = -1; drone.visible = false; if (S0 && pv && S0.flag.length) { const q = S0.flag[0], row = pvRows[q.i % 4]; const pn = row.panels[(q.i * 3) % row.panels.length]; pn.getWorldPosition(hot.position); hot.position.y += 0.03; hot.visible = true; X.note(`Дроны дулааны зураг: ${unitN()} #${q.i + 1}-ийн модулиуд ${q.r < 0.05 ? "бүхэлдээ" : "хэсэгчлэн"} халуун (ΔT ≈ ${q.r < 0.05 ? 3 : 12} K) — IEC TS 62446-3.`); } } }
      hot.scale.setScalar(1 + 0.15 * Math.sin(sim * 5)); hot.scale.y = 0.3;
      if (gT(dt) || dirty) { dirty = false; drawHMI(); drawStr();
        lblA.set(pv ? `PV ${nf(cap(), 0)} МВт · Y_f ${nf(d.Yf, 0)} кВт·ц/кВт · PR ${nf(d.PR * 100, 1)} %` : `Салхи ${nf(cap(), 0)} МВт (${Math.round(cap() / 2)} турбин) · CF ${nf(d.CF * 100, 1)} %`);
        lblW.set(`${site().n.split(" (")[0]} · ${pv ? `H_POA ${nf(d.H, 0)} кВт·ц/м²` : `v_80м ${nf(sum(d.mo.map((q) => q.H)) / 12, 1)} м/с`}`);
        lblS.set(S0 ? `${S0.flag.length} ${unitN()} хэвийн бус` : `${unitN()} мониторинг`); }
    },
    read() {
      const d = dat(), e = econ(), pv = isPV(), w = waterfall();
      return [["Жилийн гарц (хэмжсэн / P50)", `${nf(d.E, 0)} / ${nf(d.Ex, 0)} МВт·ц`], [pv ? "H_POA (Y_r)" : "v_h дундаж (80 м)", pv ? nf(d.H, 0) : nf(sum(d.mo.map((q) => q.H)) / 12, 2), pv ? "кВт·ц/м²" : "м/с"], ["Хувийн гарц Y_f", nf(d.Yf, 0), "кВт·ц/кВт"],
        ["CF", nf(d.CF * 100, 2), "%"], ["PR / PR_T", pv ? `${nf(d.PR * 100, 1)} / ${nf(d.PRc * 100, 1)} %` : "— (салхи)"], ["Алдагдал (нэрлэсэнээс)", nf((1 - w.net / w.nom) * 100, 1), "%"], ["Хязгаарлалт", nf(d.curtE, 0), "МВт·ц"],
        ["Хуучралын коэф. (бодит)", nf(d.dReal * 100, 2), "%"], ["Хэвийн бус нэгж", S0 ? String(S0.flag.length) : "— (скан)"], ["LCOE", nf(e.lcoe, 0), "₮/кВт·ц"], ["NPV", nf(e.npv / 1e9, 2), "тэрбум ₮"], ["IRR", Number.isFinite(e.irr) ? nf(e.irr * 100, 1) : "—", "%"], ["Эргэн төлөгдөх (энгийн / дискон.)", `${Number.isFinite(e.pb) ? nf(e.pb, 1) : "—"} / ${Number.isFinite(e.dpb) ? nf(e.dpb, 1) : "—"} жил`]];
    },
    busy: () => droneT >= 0,
    snap: () => ({ loaded, scanned: !!S0 }),
    load(s) { if (!s) return; loaded = !!s.loaded; if (s.scanned) S0 = scan(); setChart(); dirty = true; },
  };
  shadow(house); pvRows.forEach((r) => shadow(r.g)); wts.forEach((t) => shadow(t.g));
  return I;
};

L.sim("ress", (X, mode, sub) => (ME[mode] || ME.ess)(X, sub));
})();
