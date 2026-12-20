/* surgalt.mn — лабораторийн хөдөлгүүр «ren»: сэргээгдэх эрчим хүчний системүүд (их сургуулийн «Сэргээгдэх эрчим хүч» хөтөлбөр).
   pv  — PV массив: цуваа/зэрэгцээ string, нэг диодын загвар (20 эсийн дэд цуваа + bypass диод), G ба NOCT, сүүдрийн олон оргилт P–V,
         MPPT P&O алхмаар, нарны байрлал (Улаанбаатар 47.9°N), налуу/азимут, өдрийн гарц, инвертерийн DC/AC харьцаа, хайчлалт
   sth — нарны дулааны систем: хавтгай ба вакуум хоолойт коллектор (ISO 9806: η₀, a₁, a₂), 8 давхаргат хуримтлуур бак,
         дифференциал термостат, өдрийн симуляци, нарны хувь, f-chart (Duffie–Beckman), хөлдөлт/гликоль, зогсонги температур
   wtg — салхин турбины систем: Cp(λ, β) гадаргуу, чадлын муруй, MPPT (k·ω²) ба pitch PI удирдлага, өндрийн профиль (power/log),
         агаарын нягт (өндөрлөг), Вейбулл k, c → AEP, CF, турбулент (TI)-ийн нөлөө, IEC 61400-12 bin арга
   hpp — усан цахилгаан станц: P = ρgQHη, даралтат хоолойн алдагдал (Дарси–Вейсбах, Swamee–Jain), турбины сонголт nq-ээр,
         хэсэгчилсэн ачааллын η, Тома σ ба соролтын өндөр, усны инерц Tw, хурдны регулятор (droop + PI), арлын горим, усан сан
   geo — геотермаль: ханасан усны хүснэгт, single-flash (сепараторын T оновчлол, Баумангийн дүрэм, цахиурын индекс), бинар ORC
         (ажлын бие, пинч), газрын дулааны солилцуурын урт (шугам эх үүсвэр), нөөцийн хуучрал 30 жилээр
   bio — биомасс: чийг, үнс, илчлэг (ДИ = ДИ_хуурай(1−w) − 2.44w), шаталтын стехиометр, λ ба CO/тоос, хийжүүлэгчийн ER → syngas,
         CHP-ийн энергийн тэнцэл, түлшний зарцуулалт, шүүлтүүр
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том байгууламжийг масштабтай загвараар үзүүлнэ). Шуугиан — сийдтэй rng.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед, хязгаарлагдсан давтамжтай (gate) дахин зурна. */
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
// гүйдлийн «импульс» (зам дагуу хөдлөх бөмбөлгүүд): {mesh, set(on, speed), tick(dt)} — нэг InstancedMesh
function pulses(X, pts, n = 24, r = 0.07, hex = "#fde047") {
  const V = pts.map((p) => new T.Vector3(...p)), Ls = [0]; for (let i = 1; i < V.length; i++) Ls.push(Ls[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = Ls[Ls.length - 1] || 1, im = new T.InstancedMesh(new T.SphereGeometry(r, 10, 8), basic(X, { c: hex, op: 0.95, add: true }), n);
  im.renderOrder = 5; const m4 = new T.Matrix4(), v = new T.Vector3(); let ph = 0, on = false, sp = 1, lim = tot;
  const at = (d) => { let i = 1; while (i < Ls.length - 1 && Ls[i] < d) i++; const u = (d - Ls[i - 1]) / Math.max(1e-6, Ls[i] - Ls[i - 1]); v.lerpVectors(V[i - 1], V[i], clamp(u, 0, 1)); return v; };
  const P = { mesh: im, set(o, s = 1, upTo) { on = o; sp = s; lim = upTo != null ? clamp(upTo, 0, 1) * tot : tot; },
    tick(dt) { if (!on) { if (P._v) { for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; P._v = false; } return; }
      P._v = true; ph = (ph + dt * sp) % 1;
      for (let i = 0; i < n; i++) { const d = ((i / n + ph) % 1) * tot; if (d > lim) m4.makeScale(0, 0, 0); else { const p = at(d); m4.makeScale(1, 1, 1); m4.setPosition(p.x, p.y, p.z); } im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); } return P;
}
const fmtT = (s) => { s = Math.max(0, s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${String(h % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`; };

/* ---------- нар, уур амьсгал (Улаанбаатар 47.92°N, 106.92°E, UTC+8) ---------- */
const DEG = Math.PI / 180, LAT = 47.92, LON = 106.92;
const MON = ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"];
const DOY = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344];           // сарын «онцлог өдөр» (Klein)
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const TA_UB = [-21.6, -16.6, -7.4, 1.2, 8.3, 14.9, 17.0, 15.0, 8.0, -0.6, -11.1, -19.0];  // сарын дундаж агаарын T, °C (ойролцоо)
const DTA_UB = [12, 14, 14, 14, 13, 12, 11, 11, 13, 14, 13, 12];                  // хоногийн хэлбэлзэл, K
const KT_UB = [0.78, 0.8, 0.76, 0.7, 0.66, 0.6, 0.55, 0.58, 0.66, 0.72, 0.74, 0.74]; // нарлаг хугацааны хувь (ойролцоо, ~2900 ц/жил)
const MOPTS = MON.map((n, i) => [String(i), n]);
const taAt = (h, m) => TA_UB[m] + DTA_UB[m] / 2 * Math.sin(TAU * (h - 9) / 24);   // 15 цагт хамгийн дулаан
const decl = (n) => 23.45 * DEG * Math.sin(TAU * (284 + n) / 365);
const SOLC = (LON - 120) / 15;                                                      // орон нутгийн цаг → нарны цаг (≈ −0.87 ц)
// нарны байрлал: cz = cos θz, az — өмнөдөөс, баруун тийш (+), el — өндрийн өнцөг
function sunAt(n, hClock, lat = LAT) {
  const d = decl(n), w = (hClock + SOLC - 12) * 15 * DEG, p = lat * DEG;
  const cz = Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(w), z = Math.acos(clamp(cz, -1, 1)), sz = Math.max(1e-6, Math.sin(z));
  const az = (w < 0 ? -1 : 1) * Math.acos(clamp((cz * Math.sin(p) - Math.sin(d)) / (sz * Math.cos(p)), -1, 1));
  return { cz, z, az, el: Math.PI / 2 - z, d };
}
// цэлмэг тэнгэрийн GHI (Haurwitz), сарнисан хэсэг (Erbs); kt — нарлаг хугацааны хувь: kt·цэлмэг + (1 − kt)·бүрхэг (25 %, бүгд сарнисан)
function irr(n, s, kt = 1) {
  if (s.cz <= 0.02) return { ghi: 0, dni: 0, dhi: 0 };
  const gc = 1098 * s.cz * Math.exp(-0.057 / s.cz), i0 = 1367 * (1 + 0.033 * Math.cos(TAU * n / 365)) * s.cz, k = clamp(gc / i0, 0, 1);
  const kd = k <= 0.22 ? 1 - 0.09 * k : k <= 0.8 ? 0.9511 - 0.1604 * k + 4.388 * k * k - 16.638 * k ** 3 + 12.336 * k ** 4 : 0.165;
  const ghi = gc * (kt + (1 - kt) * 0.25), dhi = gc * (kt * kd + (1 - kt) * 0.25); return { ghi, dhi, dni: (ghi - dhi) / s.cz };
}
// налуу гадаргууд тусах цацраг (изотроп загвар, ASHRAE IAM b₀ = 0.05)
function poa(s, ir, tilt, azim, alb = 0.2) {
  if (!ir.ghi) return { G: 0, b: 0, ci: 0 };
  const b = tilt * DEG, ci = s.cz * Math.cos(b) + Math.sin(s.z) * Math.sin(b) * Math.cos(s.az - azim * DEG);
  const iam = ci > 0.05 ? clamp(1 - 0.05 * (1 / ci - 1), 0, 1) : 0, Gb = ir.dni * Math.max(0, ci) * iam;
  return { G: Gb + ir.dhi * (1 + Math.cos(b)) / 2 + alb * ir.ghi * (1 - Math.cos(b)) / 2, b: Gb, ci };
}
const albM = (m) => (m <= 2 || m >= 10 ? 0.6 : 0.2);                                // өвөл цастай (альбедо 0.6)
// хүснэгтээс шугаман интерполяц [[x, y], …] (x өсөх)
function interp(tb, x) { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) { const [a, b] = tb[i - 1], [c, d] = tb[i]; return b + (d - b) * (x - a) / (c - a); } return tb[tb.length - 1][1]; }
// Гамма функц (Lanczos)
function gammaF(z) { if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gammaF(1 - z)); z -= 1; const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  let x = c[0]; for (let i = 1; i < g + 2; i++) x += c[i] / (z + i); const t = z + g + 0.5; return Math.sqrt(TAU) * t ** (z + 0.5) * Math.exp(-t) * x; }
// нар (гэрэлтэх бөмбөлөг + туяа): {g, set(el, az)}
function sunBall(X, cx = 0, cz = 0, Rr = 9) {
  const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(0.42, 20, 14), basic(X, { c: "#fff4c2" })));
  const halo = new T.Mesh(new T.SphereGeometry(0.85, 20, 14), basic(X, { c: "#ffd76a", op: 0.28, add: true })); g.add(halo); X.g.add(g);
  return { g, set(el, az) { g.visible = el > -0.03; g.position.set(cx - Rr * Math.cos(el) * Math.sin(az), Math.max(0.3, Rr * Math.sin(el)), cz + Rr * Math.cos(el) * Math.cos(az)); } };
}
// нарны замын бөмбөлөг (тавцан дээрх загвар): өмнөд = +z, зүүн = +x; {g, set(el, az), path(n)}
function skyDome(X, x, z, r = 0.9) {
  const g = new T.Group(); X.add(g, x, 0, z); g.add(X.cyl(r * 1.12, r * 1.18, 0.08, "#334155", { seg: 36 }));
  const dome = new T.Mesh(new T.SphereGeometry(r, 32, 12, 0, TAU, 0, Math.PI / 2), own(X, "#dbeafe", { op: 0.16, r: 0.1 })); dome.position.y = 0.08; dome.renderOrder = 4; g.add(dome);
  [["Ө", 0, 1], ["Х", 0, -1], ["З", 1, 0], ["Б", -1, 0]].forEach(([s, dx, dz]) => { const t = X.text(s, { w: 0.2, size: 64, color: "#f8fafc" }); t.rotation.x = -Math.PI / 2; t.position.set(dx * r * 1.04, 0.09, dz * r * 1.04); g.add(t); });
  const dot = new T.Group(); g.add(dot); dot.add(new T.Mesh(new T.SphereGeometry(0.075, 14, 10), basic(X, { c: "#fff4c2" }))); dot.add(new T.Mesh(new T.SphereGeometry(0.15, 14, 10), basic(X, { c: "#ffc940", op: 0.35, add: true })));
  const ray = rod(X, 0.008, "#f59e0b"); g.add(ray); X.tag(dome, "Нарны замын загвар (Улаанбаатар 47.9°N): шар цэг — нарны байрлал, шугам — тухайн өдрийн зам");
  let pm = null; const at = (el, az) => [-r * Math.cos(el) * Math.sin(az), 0.08 + r * Math.sin(el), r * Math.cos(el) * Math.cos(az)];
  return { g, set(el, az) { const p = at(el, az); dot.visible = ray.visible = el > -0.02; dot.position.set(...p); seg(ray, 0, 0.08, 0, ...p); },
    path(n) { if (pm) { g.remove(pm); pm.geometry.dispose(); } const pts = []; for (let h = 0; h <= 24; h += 0.25) { const s = sunAt(n, h); if (s.el > -0.01) pts.push(at(s.el, s.az)); } if (pts.length < 2) { pm = null; return; } pm = X.tube(pts, 0.012, "#f59e0b", { seg: 80 }); g.add(pm); } };
}
// температурын өнгө (хүйтэн цэнхэр → улаан)
function tcol(t, a = 0, b = 90) { const u = clamp((t - a) / (b - a), 0, 1); const h = (1 - u) * 230; return `hsl(${h.toFixed(0)},80%,${(48 + 6 * Math.sin(u * Math.PI)).toFixed(0)}%)`; }
// усны материал (тунгалаг, гялалзсан)
const waterM = (X, hex = "#3b82c4", op = 0.72) => { const m = own(X, hex, { r: 0.12, m: 0.1, op }); m.side = T.DoubleSide; return m; };
// хоолой (хоёр цэг) — шулуун цилиндр
function pipe(X, a, b, r = 0.06, c = "#94a3b8", o) { const m = rod(X, r, c, o || { m: 0.6, r: 0.35 }); seg(m, ...a, ...b); X.g.add(m); return m; }
// HMI самбар (зогсоолтой) — {g, scr, draw(fn)}
function hmi(X, w, h, x, z, ry = 0, o = {}) { const b = board(X, w, h, Object.assign({ bg: "#0b1220", frame: "#1f2937", y: 1.0 }, o)); X.add(b.g, x, 0, z, ry); return b; }
// утаа/уур (бөөмс): {set(rate, col?), tick(dt)} — нэг InstancedMesh
function plume(X, x, y, z, o = {}) {
  const n = o.n || 40, mm = own(X, o.c || "#e5e7eb", { r: 1, op: o.op ?? 0.35 }), im = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), mm, n); im.renderOrder = 7; X.g.add(im);
  const P = Array.from({ length: n }, (_, i) => ({ a: i / n, ox: 0, oz: 0 })), m4 = new T.Matrix4(); let rate = 0;
  return { mesh: im, mat: mm, set(r, hex) { rate = clamp(r, 0, 1); if (hex && mm._h !== hex) { mm._h = hex; mm.color.copy(X.col(hex)); } },
    tick(dt) { for (let i = 0; i < n; i++) { const p = P[i]; p.a += dt * (o.sp || 0.35); if (p.a > 1) { p.a -= 1; p.ox = (Math.random() - 0.5) * 0.3; p.oz = (Math.random() - 0.5) * 0.3; }
      const on = i < n * rate, s = on ? (o.s0 || 0.15) + p.a * (o.s1 || 0.6) : 0;
      m4.makeScale(s, s, s); m4.setPosition(x + p.ox + p.a * (o.dx || 0.8), y + p.a * (o.h || 3), z + p.oz); im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; } };
}
// ир (3 ширхэг, эргэлтийн тэнхлэг +z) — салхин турбин, сэнс
function rotorBlades(X, n, len, wid, hex = "#f8fafc") {
  const hub = new T.Group(), pitch = [];
  for (let i = 0; i < n; i++) { const arm = new T.Group(); arm.rotation.z = i * TAU / n; hub.add(arm); const pv = new T.Group(); arm.add(pv);
    const sh = new T.Shape(); sh.moveTo(-wid * 0.35, 0); sh.lineTo(wid * 0.65, 0.08 * len); sh.lineTo(wid * 0.4, len); sh.lineTo(-wid * 0.1, len); sh.lineTo(-wid * 0.35, 0.1 * len);
    const geo = new T.ExtrudeGeometry(sh, { depth: wid * 0.12, bevelEnabled: false }); geo.translate(0, 0, -wid * 0.06);
    const bl = new T.Mesh(geo, X.mat(hex, { r: 0.35 })); pv.add(bl); pitch.push(pv); }
  return { hub, pitch };
}

const ME = {};

/* ======================= pv — PV массив: string, сүүдэр, bypass, MPPT, өдрийн гарц ======================= */
// 60 эсийн моно-Si модуль (3 дэд цуваа × 20 эс, тус бүр bypass диодтой); өгөгдлийн хуудасны ердийн утгууд
const MOD = { Voc: 40.6, Isc: 10.25, nid: 1.1, Rs: 0.25, al: 0.0005, be: -0.0029, ga: -0.0037, NOCT: 45, A: 1.65, kd: 0.15 };
const SHADE = [["none", "Сүүдэргүй"], ["cell", "1 дэд цуваа (навч, шувууны баас)"], ["mod", "1 модуль бүтэн (шон)"], ["part", "Яндангийн сүүдэр (7 дэд цуваа)"], ["row", "Эгнээ хоорондын (арын эгнээнүүд)"], ["snow", "Цас (бүх модулийн доод ирмэг)"]];
function subP(Tc) { const Vt = 8.617e-5 * (Tc + 273.15), a = MOD.nid * 20 * Vt, k = 1 + MOD.al * (Tc - 25), vo = MOD.Voc / 3 * (1 + MOD.be * (Tc - 25)); return { a, k, I0: MOD.Isc * k / Math.expm1(vo / a), rs: MOD.Rs / 3 }; }
// дэд цувааны хүчдэл: I < I_ph — нэг диодын загвар; I > I_ph — урвуу хазайлт (bypass диод нээгдвэл −0.45 В)
function vSub(I, Iph, s, byp) { const v = I < Iph ? s.a * Math.log1p((Iph - I) / s.I0) - I * s.rs : -(I - Iph) * 4 - I * s.rs; return Math.max(v, byp ? -0.45 : -24); }
// цуваа: groups = [[I_ph, тоо]] → {I[], V[]} (V буурна)
function strIV(groups, s, byp) { const Im = Math.max(...groups.map((g) => g[0])) * 0.9999, I = [], V = [], N = 260;
  for (let j = 0; j <= N; j++) { const i = Im * j / N; let v = 0; for (const [ip, c] of groups) v += c * vSub(i, ip, s, byp); I.push(i); V.push(v); } return { I, V }; }
function iAt(c, v) { const V = c.V, n = V.length; if (v >= V[0]) return 0; if (v <= V[n - 1]) return c.I[n - 1]; let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (V[m] >= v) lo = m; else hi = m; } return c.I[lo] + (c.I[hi] - c.I[lo]) * (V[lo] - v) / (V[lo] - V[hi] || 1e-9); }
const PSTC = (() => { const c = strIV([[MOD.Isc, 3]], subP(25), true); let pm = 0; c.I.forEach((i, j) => (pm = Math.max(pm, i * c.V[j]))); return pm; })();

ME.pv = (X) => {
  const R = rng(4711), gT = gate(5), gC = gate(4), VMIN = 200, VMAX = 850, VDC = 1000;
  let Vref = 520, Vp = 0, Pp = 0, dir = 1, auto = false, day = null, cache = null, ck = "", trace = [], effA = 0, effN = 0, dirty = true, chartK = "pv", stT = 0, lastChk = "";
  const ns = () => +X.p.Ns, np = () => +X.p.Np, Pstc = () => PSTC * ns() * np() / 1000, Pacr = () => Pstc() / +X.p.dcac;
  function env() { if (day) return { G: day.G, Ta: day.Ta, Tc: day.Tc, f: day.fs };
    const G = +X.p.G, Ta = +X.p.Ta; return { G, Ta, Tc: Ta + (MOD.NOCT - 20) / 800 * G, f: +X.p.sh / 100 }; }
  function curve() {
    const e = env(), sh = X.p.shade, byp = !!X.p.byp, key = [e.G.toFixed(1), e.Tc.toFixed(2), ns(), np(), sh, e.f.toFixed(3), byp].join("|");
    if (key === ck && cache) return cache;
    const s = subP(e.Tc), ip = MOD.Isc * s.k / 1000, N3 = ns() * 3, f = e.f, kd = MOD.kd;
    const Gs = e.G * (1 - f * (1 - kd)), Gr = e.G * (1 - (1 - kd) * clamp(f / 0.1, 0, 1)), Gn = e.G * (1 - clamp(f / 0.1, 0, 1));
    let S = [[e.G, N3]], Nn = [[e.G, N3]], nSh = 0;
    if (sh === "cell") { S = [[e.G, N3 - 1], [Gs, 1]]; nSh = 1; }
    else if (sh === "mod") { S = [[e.G, N3 - 3], [Gs, 3]]; nSh = 3; }
    else if (sh === "part") { nSh = Math.min(N3, 7); S = [[e.G, N3 - nSh], [Gs, nSh]]; }
    else if (sh === "row") Nn = [[Gr, N3]];
    else if (sh === "snow") { S = [[Gn, N3]]; Nn = [[Gn, N3]]; }
    const toI = (gs) => gs.filter((g) => g[1] > 0).map(([g, c]) => [Math.max(1e-4, ip * g), c]);
    const cS = strIV(toI(S), s, byp), cN = np() > 1 ? strIV(toI(Nn), s, byp) : null, Voc = Math.max(cS.V[0], cN ? cN.V[0] : 0, 1);
    const Ia = (v) => iAt(cS, v) + (cN ? (np() - 1) * iAt(cN, v) : 0), V = [], I = [], P = [];
    for (let j = 0; j <= 240; j++) { const v = Voc * j / 240, i = Ia(v); V.push(v); I.push(i); P.push(v * i); }
    let k = 0; P.forEach((p, j) => { if (p > P[k]) k = j; });
    let pk = 0; for (let j = 1; j < 240; j++) if (P[j] > P[j - 1] && P[j] >= P[j + 1] && P[j] > 0.03 * P[k]) pk++;
    cache = { V, I, P, Voc, Isc: I[0], Pm: P[k], Vm: V[k], Im: I[k], pk: Math.max(1, pk), Ia, cS, s, e, nSh, ipSh: nSh ? ip * Gs : null, FF: P[k] / Math.max(1e-6, Voc * I[0]) };
    ck = key; return cache;
  }
  const idle = (c) => c.Voc < VMIN + 20 || c.e.G < 8;          // инвертер асахгүй (U_start)
  function op() { const c = curve(); if (idle(c)) return { V: c.Voc, I: 0, P: 0, c }; const v = clamp(Vref, VMIN, Math.min(VMAX, c.Voc)), i = c.Ia(v); return { V: v, I: i, P: v * i, c }; }
  function inv(pdc) { const pr = Pacr() * 1000, x = pdc / Math.max(pr, 1e-6), eta = x > 0.005 ? clamp(0.982 - 0.0045 / x - 0.008 * x, 0, 0.982) : 0; return { eta, pac: Math.min(pdc * eta, pr), clip: Math.max(0, pdc * eta - pr), x }; }
  function hot(o) { const c = o.c; if (X.p.byp || !c.nSh || !o.I) return 0; const iS = iAt(c.cS, o.V); if (iS <= c.ipSh) return 0; return -vSub(iS, c.ipSh, c.s, false) * iS; }
  // P&O: ΔP > 0 бол чиглэлээ хадгална, үгүй бол эргүүлнэ
  function mpptStep() {
    const c = curve(); if (idle(c)) return false;
    const P = op().P, dP = P - Pp, dV = Vref - Vp;
    if (dV !== 0) dir = dP >= 0 ? Math.sign(dV) : -Math.sign(dV);
    Vp = Vref; Pp = P; Vref = clamp(Vref + dir * +X.p.dV, VMIN, Math.min(VMAX, c.Voc));
    trace.push([Vp, P / 1000]); if (trace.length > 40) trace.shift();
    effA += P / Math.max(1, c.Pm); effN++; if (effN > 200) { effA *= 0.5; effN *= 0.5; }
    return true;
  }
  function scan() { const c = curve(); if (idle(c)) return; let best = VMIN, bp = -1; for (let j = 0; j <= 240; j++) { const v = c.V[j]; if (v < VMIN || v > VMAX) continue; if (c.P[j] > bp) { bp = c.P[j]; best = v; } } Vref = best; Vp = best - +X.p.dV; Pp = 0; trace = []; }
  // хурдан загвар: өдрийн хувийн гарц, кВт·ц/кВтp (сүүдэргүй, MPP)
  function dayYield(m, tilt, az) { const n = DOY[m]; let E = 0, H = 0;
    for (let k = 0; k < 96; k++) { const h = k / 4 + 0.125, s = sunAt(n, h); if (s.cz <= 0.02) continue; const p = poa(s, irr(n, s, KT_UB[m]), tilt, az, albM(m)), Tc = taAt(h, m) + (MOD.NOCT - 20) / 800 * p.G;
      E += p.G / 1000 * (1 + MOD.ga * (Tc - 25)) * 0.25; H += p.G / 1000 * 0.25; } return { E, H }; }
  function dayEnv() {
    const d = day, s = sunAt(d.n, d.h), p = poa(s, irr(d.n, s, KT_UB[d.m]), +X.p.tilt, +X.p.az, albM(d.m)); d.s = s;
    d.G = p.G; d.Ta = taAt(d.h, d.m); d.Tc = d.Ta + (MOD.NOCT - 20) / 800 * p.G;
    if (X.p.shade === "row") { const cd = Math.cos(s.az - +X.p.az * DEG), al = Math.atan2(Math.tan(Math.max(s.el, 0.001)), Math.max(cd, 1e-3)), b = +X.p.tilt * DEG;
      d.fs = s.el > 0 && cd > 0.05 ? clamp(1 - 2 * Math.sin(al) / Math.max(1e-3, Math.sin(al + b)), 0, 1) : 0; }   // GCR = 0.5
    else d.fs = +X.p.sh / 100;
  }
  function dayStart() {
    const m = +X.p.month, n = DOY[m], ws = Math.acos(clamp(-Math.tan(LAT * DEG) * Math.tan(decl(n)), -1, 1)) / DEG / 15;
    day = { m, n, h: 12 - ws - SOLC - 0.3, h1: 12 + ws - SOLC + 0.3, Edc: 0, Eac: 0, Eclip: 0, Em: 0, H: 0, lastH: -1, pk: 0, G: 0, Ta: 0, Tc: 0, fs: 0 };
    day.lastH = Math.floor(day.h); dayEnv(); auto = true; X.act("auto", { on: true }); X.act("day", { on: true, n: "Өдрийг зогсоох" });
    X.clearRows(); chartK = "day"; setChart(); X.step(5);
    X.note(`${MON[m]} (${n}-р өдөр): нар ${fmtT((12 - ws - SOLC) * 3600)}-д мандаж ${fmtT((12 + ws - SOLC) * 3600)}-д жаргана, үдийн өндөр ${nf(90 - LAT + decl(n) / DEG, 1)}°. 1 сек ≈ 1 цаг.`);
  }
  function dayEnd(done) {
    const d = day; day = null; X.act("day", { on: false, n: "Өдрийн симуляци" }); ck = "";
    if (!done || !d) return;
    const Yf = d.Eac / Pstc(), PR = d.H > 0 ? Yf / d.H : 0;
    X.result(`<b>${MON[d.m]}, налуу ${X.p.tilt}°, азимут ${X.p.az}°:</b> H<sub>POA</sub> = ${nf(d.H, 2)} кВт·ц/м², E<sub>DC</sub> = ${nf(d.Edc, 1)} кВт·ц, E<sub>AC</sub> = <b>${nf(d.Eac, 1)} кВт·ц</b>
      (хувийн гарц Y<sub>f</sub> = ${nf(Yf, 2)} кВт·ц/кВтp), PR = Y<sub>f</sub>/Y<sub>r</sub> = <b>${nf(PR * 100, 1)} %</b> (IEC 61724). MPP-тэй харьцуулахад MPPT-ийн алдагдал ${nf((1 - d.Edc / Math.max(1e-6, d.Em)) * 100, 1)} %,
      инвертерийн хайчлалт ${nf(d.Eclip, 1)} кВт·ц (${nf(d.Eclip / Math.max(1e-6, d.Eac + d.Eclip) * 100, 1)} %; DC/AC = ${X.p.dcac}). Сүүдрийн горим: ${SHADE.find((s) => s[0] === X.p.shade)[1]}.`);
    X.step(6);
  }
  function tiltOpt() {
    const m = +X.p.month, az = +X.p.az, A = [], Mo = []; let bm = [0, -1], ba = [0, -1];
    for (let t = 0; t <= 90; t += 5) { const e = dayYield(m, t, az).E; let ea = 0; for (let k = 0; k < 12; k++) ea += dayYield(k, t, az).E * MDAYS[k]; Mo.push([t, e]); A.push([t, ea / 365]); if (e > bm[1]) bm = [t, e]; if (ea / 365 > ba[1]) ba = [t, ea / 365]; }
    chartK = "tilt"; X.chartCfg({ x: "Налуу β, °", y: "Гарц, кВт·ц/кВтp/өдөр", type: "line", series: [{ n: MON[m], c: "#f59e0b" }, { n: "Жилийн дундаж", c: "#2563eb" }], xr: [0, 90], yr: null, lines: [{ x: ba[0], n: `β_опт ≈ ${ba[0]}°`, c: "#2563eb" }] });
    X.plotSet(0, Mo); X.plotSet(1, A);
    X.row([`Налуу оновчлол (${MON[m]})`, "—", "—", "—", "—", "—", "—", "—", "—", `β_сар ${bm[0]}° · β_жил ${ba[0]}°`]);
    X.note(`${MON[m]}-д хамгийн их гарц β ≈ ${bm[0]}° (${nf(bm[1], 2)} кВт·ц/кВтp·өдөр); жилийн хувьд β ≈ ${ba[0]}° (${nf(ba[1] * 365, 0)} кВт·ц/кВтp·жил). Өвөл нар нам → эгц налуу, цасны альбедо 0.6 нэмэр болно.`);
    X.step(4);
  }
  function check() {
    const n = ns(), vocC = n * MOD.Voc * (1 + MOD.be * (-40 - 25)), s70 = subP(70), c70 = strIV([[MOD.Isc * s70.k * 0.8, 3 * n]], s70, true);
    let vm70 = 0, pm = 0; c70.I.forEach((i, j) => { if (i * c70.V[j] > pm) { pm = i * c70.V[j]; vm70 = c70.V[j]; } });
    const iscA = np() * MOD.Isc * 1.25, dc = +X.p.dcac, ok1 = vocC <= VDC, ok2 = vm70 >= VMIN, ok3 = dc >= 1.05 && dc <= 1.4, ok4 = iscA <= 60;
    const ok = (b) => (b ? "✔" : "✘");
    X.result(`<b>Загварын шалгалт (IEC 62548):</b><br>${ok(ok1)} U<sub>oc</sub>(−40 °C) = ${n}·${MOD.Voc}·(1 + β·(−65)) = <b>${nf(vocC, 0)} В</b> ≤ ${VDC} В<br>
      ${ok(ok2)} U<sub>mp</sub>(T<sub>эс</sub> 70 °C, 800 Вт/м²) = <b>${nf(vm70, 0)} В</b> ≥ MPPT доод хязгаар ${VMIN} В<br>${ok(ok4)} I<sub>sc</sub>·1.25 = ${nf(iscA, 1)} А ≤ 60 А (MPPT оролт)<br>
      ${ok(ok3)} DC/AC = ${dc} (зөвлөмж 1.05–1.4)<br>${ok1 && ok2 && ok3 && ok4 ? "<b>Загвар тэнцлээ.</b>" : "<b>Засах шаардлагатай</b> — цувааны модулийн тоо (Ns) эсвэл инвертерийн чадлыг өөрчил."}`);
    lastChk = ok1 && ok2 && ok3 && ok4 ? "OK" : "FAIL"; X.step(0);
  }

  /* ---------------------------- 3D: PV талбай ---------------------------- */
  X.add(X.box(15.8, 0.03, 7.0, "#b8c2a6", { r: 0.95 }), 0, -0.025, 0);
  const [mcv, mc] = canvas(160, 256);
  mc.fillStyle = "#d5dbe2"; mc.fillRect(0, 0, 160, 256);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) { const x = 6 + i * 25, y = 6 + j * 24.6; mc.fillStyle = (i >> 1) % 2 ? "#13275f" : "#16306f"; mc.fillRect(x, y, 23, 22.6); mc.fillStyle = "#7f93b8"; mc.fillRect(x + 7, y, 1.2, 22.6); mc.fillRect(x + 15, y, 1.2, 22.6); }
  mc.fillStyle = "#e2e8f0"; [56, 106].forEach((x) => mc.fillRect(x - 1, 4, 2, 248));
  const mtex = ctex(mcv);
  const mN = own(X, "#ffffff", { r: 0.22, m: 0.25, map: mtex }), mS = own(X, "#5f6876", { r: 0.5, map: mtex }), mH = own(X, "#ffd0c4", { r: 0.3, map: mtex, e: "#ff3b1f", ei: 0 });
  const stripSh = own(X, "#0b1020", { op: 0.55 }), stripSn = own(X, "#f8fafc", { r: 0.9 });
  const PW = 0.5, PL = 0.8, frameG = new T.BoxGeometry(PW, 0.035, PL), planeG = new T.PlaneGeometry(PW * 0.96, PL * 0.97), stripG = new T.PlaneGeometry(PW * 0.96, 1); stripG.translate(0, 0.5, 0);
  const frameM = X.mat("#aeb6c0", { m: 0.7, r: 0.3 }), rows = [];
  for (let r = 0; r < 4; r++) {
    const rg = new T.Group(); rg.position.z = 1.45 - r * 1.35; X.g.add(rg); const row = { g: rg, mods: [], posts: [] };
    const beam = X.cyl(0.035, 0.035, 1, "#6b7280", { m: 0.7, r: 0.35, seg: 10 }); beam.rotation.z = Math.PI / 2; beam.position.y = 0.6; rg.add(beam); row.beam = beam;
    [0, 4, 8, 12, 16, 19].forEach((i) => { const p = X.box(0.07, 0.6, 0.07, "#6b7280", { m: 0.6 }); p.position.set(-7.2 + i * 0.52, 0, 0); rg.add(p); row.posts.push([i, p]); });
    for (let i = 0; i < 20; i++) {
      const pv = new T.Group(); pv.rotation.order = "YXZ"; pv.position.set(-7.2 + i * 0.52, 0.64, 0); rg.add(pv);
      pv.add(new T.Mesh(frameG, frameM)); const pl = new T.Mesh(planeG, mN); pl.rotation.x = -Math.PI / 2; pl.position.y = 0.019; pv.add(pl);
      const st = new T.Mesh(stripG, stripSh); st.rotation.x = -Math.PI / 2; st.position.set(0, 0.022, PL * 0.485); st.visible = false; pv.add(st);
      X.tag(pl, `String ${r + 1}, модуль ${i + 1}: 60 эс, 3 bypass диод, P_STC ≈ ${nf(PSTC, 0)} Вт`); row.mods.push({ pv, pl, st });
    }
    rows.push(row);
  }
  const leaf = new T.Mesh(new T.CircleGeometry(0.09, 14), X.mat("#3f6212", { r: 0.8 })); leaf.scale.set(1, 1.6, 1); leaf.rotation.x = -Math.PI / 2; leaf.position.set(-0.17, 0.024, 0.2); rows[0].mods[0].pv.add(leaf); X.tag(leaf, "Навч — нэг дэд цувааг (20 эс) хаана");
  const pole = new T.Group(); X.add(pole, -7.7, 0, 2.7); pole.add(X.cyl(0.07, 0.09, 4.4, "#6b4f35", { r: 0.8 })); const xa = X.box(1.2, 0.08, 0.08, "#6b4f35"); xa.position.y = 4.1; pole.add(xa); X.tag(pole, "Цахилгааны шон — нэг модулийг бүтэн сүүдэрлэнэ");
  const chim = new T.Group(); X.add(chim, -6.3, 0, 3.0); chim.add(X.box(0.55, 2.6, 0.55, "#9a3412", { r: 0.85 })); const cc = X.box(0.65, 0.12, 0.65, "#57534e"); cc.position.y = 2.6; chim.add(cc); X.tag(chim, "Яндан — хэд хэдэн модулийн дэд цувааг сүүдэрлэнэ");
  const sun = skyDome(X, 5.9, 0.3, 0.85); let pathN = -1;
  const invG = cabinet(X, 1.0, 1.5, 0.45, "#e5e7eb"); X.add(invG, 4.4, 0, 2.2); X.tag(invG, "Сүлжээний инвертер (3 фаз, MPPT 200–850 В, U_dc max 1000 В, η_max 98.2 %)");
  const invS = X.screen(0.74, 0.44, { px: 320, bg: "#06140e", fg: "#86efac" }); invS.mesh.position.set(4.4, 1.0, 2.43); X.g.add(invS.mesh);
  const invL = lamp(X, "#22c55e", 0.05); invL.g.position.set(4.8, 1.36, 2.43); X.g.add(invL.g);
  const grid = new T.Group(); X.add(grid, 6.9, 0, 2.5); grid.add(X.box(0.9, 1.0, 0.7, "#64748b", { m: 0.3 })); const gb = X.text("0.4 кВ сүлжээ", { w: 0.9, size: 44, color: "#0f172a", bg: "#facc15" }); gb.position.set(0, 0.7, 0.36); grid.add(gb); X.tag(grid, "Холболтын цэг (тоолуур, 0.4 кВ)");
  const dcP = [[3.0, 0.2, 1.45], [3.6, 0.05, 1.9], [4.1, 0.2, 2.2]], acP = [[4.75, 0.2, 2.2], [5.9, 0.05, 2.45], [6.5, 0.4, 2.5]];
  X.g.add(X.tube(dcP, 0.04, "#7f1d1d", { seg: 20 })); X.g.add(X.tube(acP, 0.045, "#111827", { seg: 20 }));
  const dcPul = pulses(X, dcP, 10, 0.05, "#fde047"), acPul = pulses(X, acP, 10, 0.05, "#67e8f9"); X.g.add(dcPul.mesh, acPul.mesh);
  const pyr = new T.Group(); X.add(pyr, 3.5, 0, 0.3); pyr.add(X.cyl(0.03, 0.03, 1.3, "#94a3b8", { m: 0.6 })); const ph = new T.Group(); ph.rotation.order = "YXZ"; ph.position.y = 1.3; pyr.add(ph);
  ph.add(X.cyl(0.12, 0.12, 0.05, "#e5e7eb")); const dome = new T.Mesh(new T.SphereGeometry(0.07, 14, 8, 0, TAU, 0, Math.PI / 2), X.glass()); dome.position.y = 0.05; ph.add(dome); X.tag(pyr, "Пиранометр (ISO 9060 A анги) модулийн хавтгайд + эсийн температур мэдрэгч (Pt100)");
  const hm = hmi(X, 4.0, 2.5, 5.0, -2.6, -0.2); X.tag(hm.scr.mesh, "Мониторингийн HMI: I–V трейсер, P–V муруй, MPPT-ийн ажлын цэг");
  const lblA = X.label("", [-2.5, 2.2, 1.2]), lblI = X.label("", [4.4, 2.0, 2.2]);
  [pole, chim, invG, grid].forEach(shadow);

  function layout() {
    const t = +X.p.tilt * DEG, az = -X.p.az * DEG, n = ns(), sh = X.p.shade, f = day ? day.fs : +X.p.sh / 100, o = op(), ht = hot(o);
    rows.forEach((row, r) => { row.g.visible = r < np(); row.beam.scale.y = n * 0.52; row.beam.position.x = -7.2 + (n - 1) * 0.26; row.posts.forEach(([i, p]) => (p.visible = i < n));
      row.mods.forEach((m, i) => { m.pv.visible = i < n; m.pv.rotation.set(t, az, 0);
        const shaded = r === 0 && ((sh === "mod" && i === 0) || (sh === "part" && i < 3) || (sh === "cell" && i === 0)) && f > 0.01;
        m.pl.material = shaded ? (ht > 5 ? mH : sh === "cell" ? mN : mS) : mN;
        const strip = (sh === "row" && r > 0) || sh === "snow"; m.st.visible = strip && f > 0.005; m.st.material = sh === "snow" ? stripSn : stripSh; m.st.scale.y = Math.max(0.001, f * PL * 0.97); }); });
    mH.emissiveIntensity = clamp(ht / 60, 0, 1.6);
    leaf.visible = sh === "cell" && +X.p.sh > 5; pole.visible = sh === "mod"; chim.visible = sh === "part"; ph.rotation.set(t, az, 0);
  }
  function setChart() {
    if (chartK === "day" && day) { X.chartCfg({ x: "Цаг (орон нутгийн)", y: "Чадал, кВт", type: "line", series: [{ n: "P_MPP (боломжит)", c: "#f59e0b" }, { n: "P_DC (MPPT)", c: "#16a34a" }, { n: "P_AC", c: "#2563eb" }], xr: [Math.floor(day.h), Math.ceil(day.h1)], yr: [0, Pstc() * 1.05], lines: [{ y: Pacr(), n: "P_AC,ном (хайчлалт)", c: "#dc2626" }] }); return; }
    if (chartK === "tilt") return;
    const c = curve(), o = op();
    X.chartCfg({ x: "U, В", y: "P, кВт", type: "line", series: [{ n: "P–V (массив)", c: "#f59e0b" }, { n: "MPPT мөр", c: "#db2777", type: "scatter" }, { n: "Ажлын цэг", c: "#111827", type: "scatter" }], xr: [0, Math.max(100, c.Voc * 1.03)], yr: [0, Math.max(0.1, c.Pm / 1000 * 1.15)], lines: [{ x: VMIN, n: "MPPT", c: "#94a3b8" }, { x: VMAX, c: "#94a3b8" }] });
    X.plotSet(0, c.V.filter((_, j) => j % 2 === 0).map((v, j) => [v, c.P[j * 2] / 1000])); X.plotSet(1, trace.slice()); X.plotSet(2, [[o.V, o.P / 1000]]);
  }
  function meas(tag) {
    const c = curve(), o = op(), n = () => 1 + 0.004 * R.g();
    X.row([tag || `${X.p.shade === "none" ? "I–V" : "Сүүдэр"} ${X.p.byp ? "" : "(bypass тасарсан)"}`.trim(), nf(c.e.G * n(), 0), nf(c.e.Tc, 1), nf(c.Voc * n(), 1), nf(c.Isc * n(), 2), nf(c.Vm * n(), 1), nf(c.Pm / 1000 * n(), 3), nf(c.FF, 3), c.pk, nf(o.P / 1000, 3)]);
  }
  function drawHMI() {
    const c = curve(), o = op(), iv = inv(o.P), ht = hot(o);
    hm.scr.set((g, W, H) => {
      txt(g, "PV МАССИВ — I–V трейсер · MPPT (P&O)", 22, 28, { f: F(26, 800), c: "#e2e8f0" });
      const Vx = Math.max(100, c.Voc * 1.03);
      gplot(g, 6, 52, 650, 300, [{ pts: c.V.map((v, j) => [v, c.I[j]]), c: "#60a5fa", w: 3 }], { dark: true, fs: 17, xr: [0, Vx], yr: [0, Math.max(1, c.Isc * 1.15)], yl: "I, А",
        over: (sx, sy) => { g.fillStyle = "#f472b6"; g.beginPath(); g.arc(sx(o.V), sy(o.I), 8, 0, TAU); g.fill(); } });
      gplot(g, 6, 356, 650, 300, [{ pts: c.V.map((v, j) => [v, c.P[j] / 1000]), c: "#fbbf24", w: 3 }, { pts: trace, c: "#f472b6", line: false, dots: 4 }], { dark: true, fs: 17, xr: [0, Vx], yr: [0, Math.max(0.1, c.Pm / 1000 * 1.18)], xl: "U, В", yl: "P, кВт",
        lines: [{ x: VMIN, c: "#475569" }, { x: VMAX, c: "#475569" }], over: (sx, sy) => { g.strokeStyle = "#f8fafc"; g.lineWidth = 3; g.beginPath(); g.arc(sx(o.V), sy(o.P / 1000), 10, 0, TAU); g.stroke(); g.fillStyle = "#22c55e"; g.beginPath(); g.arc(sx(c.Vm), sy(c.Pm / 1000), 6, 0, TAU); g.fill(); } });
      const L = [["G_POA", `${nf(c.e.G, 0)} Вт/м²`], ["T_эс", `${nf(c.e.Tc, 1)} °C`], ["U_oc / I_sc", `${nf(c.Voc, 0)} В / ${nf(c.Isc, 1)} А`], ["P_max (глобал)", `${nf(c.Pm / 1000, 2)} кВт`], ["Оргилын тоо", String(c.pk)],
        ["MPPT U / P", `${nf(o.V, 0)} В / ${nf(o.P / 1000, 2)} кВт`], ["η_MPPT", `${nf(o.P / Math.max(1, c.Pm) * 100, 1)} %`], ["P_AC / η_инв", `${nf(iv.pac / 1000, 2)} кВт / ${nf(iv.eta * 100, 1)} %`]];
      L.forEach(([a, b], i) => { txt(g, a, 676, 84 + i * 66, { f: F(19, 700), c: "#94a3b8" }); txt(g, b, 676, 110 + i * 66, { f: FM(24), c: i === 6 && o.P / Math.max(1, c.Pm) < 0.9 ? "#f87171" : "#f8fafc" }); });
      if (day) chip(g, `${fmtT(day.h * 3600)} · ${MON[day.m]}`, 676, 40, "#2563eb", "#fff", 18);
      if (ht > 5) chip(g, `HOT-SPOT ${nf(ht, 0)} Вт`, 400, 30, "#dc2626", "#fff", 18);
      if (idle(c)) chip(g, "ИНВЕРТЕР ЗОГССОН (U < U_start)", 300, 200, "#b45309", "#fff", 20);
    });
    setL(invS, idle(c) ? ["STANDBY", `Udc ${nf(c.Voc, 0)} В`, "—"] : [`Udc ${nf(o.V, 0)} В`, `Pdc ${nf(o.P / 1000, 2)} кВт`, `Pac ${nf(iv.pac / 1000, 2)} кВт${iv.clip > 1 ? " CLIP" : ""}`]);
    invL.set(!idle(c), iv.clip > 1 ? "#f59e0b" : "#22c55e");
    setL(lblA, `${ns()}×${np()} модуль · ${nf(Pstc(), 2)} кВтp · G ${nf(c.e.G, 0)} Вт/м² · Tэс ${nf(c.e.Tc, 1)} °C`);
    setL(lblI, `DC/AC ${X.p.dcac} · ${nf(iv.pac / 1000, 2)} кВт`);
  }

  const I = {
    title: "PV массив: цуваа/зэрэгцээ холболт, цацраг ба температур, сүүдэр ба bypass диод, MPPT (P&O), налуу ба өдрийн гарц, DC/AC харьцаа",
    goal: "Сүлжээнд холбогдсон PV системийн <b>массивын түвшинд</b> (цуваа Ns × зэрэгцээ Np) I–V ба P–V муруйг трейсерээр хэмжиж, <b>цацраг G ба эсийн температур (NOCT)</b>-ын нөлөөг тогтоох; хэсэгчилсэн сүүдэрт <b>bypass диод</b> олон оргилт P–V үүсгэдгийг ба диод тасарсан үеийн hot-spot-ыг ажиглах; <b>MPPT P&O</b> алгоритмыг алхам алхмаар ажиллуулж локал оргилд «гацах»-ыг глобал сканаар засах; Улаанбаатарын (47.9°N) нарны байрлалаар <b>налуу/азимут</b>-ыг оновчилж, өдрийн кВт·ц гарц, PR, инвертерийн <b>хайчлалт (DC/AC)</b>-ыг тооцоолох. (Ганц эсийн I–V — «Нарны зай» туршилтад.)",
    kit: ["PV массив: 60 эсийн моно-Si модуль (U_oc 40.6 В, I_sc 10.25 А, P_STC ≈ " + nf(PSTC, 0) + " Вт, β_Uoc −0.29 %/K, NOCT 45 °C), тулгуур", "Сүлжээний инвертер (MPPT 200–850 В, U_dc,max 1000 В)", "I–V трейсер (багтаамжит ачаалал)", "Пиранометр ба эсийн температурын мэдрэгч (Pt100)", "Сүүдрийн загварууд: навч, шон, яндан, эгнээ, цас", "Мониторингийн HMI"],
    theory: "<p><b>Нэг диодын загвар</b> (дэд цуваа 20 эс): I = I<sub>ph</sub> − I<sub>0</sub>·(e<sup>(U + I·R<sub>s</sub>)/(n·N<sub>c</sub>·U<sub>T</sub>)</sup> − 1), U<sub>T</sub> = kT/q; I<sub>ph</sub> = I<sub>sc</sub>·(G/1000)·(1 + α·(T<sub>c</sub> − 25)); U<sub>oc</sub>(T) = U<sub>oc,STC</sub>·(1 + β·(T<sub>c</sub> − 25)), β ≈ −0.29 %/K; P<sub>max</sub> ≈ −0.37 %/K.</p>" +
      "<p><b>Эсийн температур (NOCT):</b> T<sub>c</sub> = T<sub>a</sub> + (NOCT − 20)/800·G. <b>Массив:</b> U = Σ U<sub>модуль</sub> (цуваа), I = Σ I<sub>string</sub> (зэрэгцээ); P<sub>STC</sub> = N<sub>s</sub>·N<sub>p</sub>·P<sub>мод</sub>.</p>" +
      "<p><b>Сүүдэр ба bypass диод:</b> сүүдэртэй дэд цувааны I<sub>ph</sub> бага → цувааны гүйдэл түүнээс их бол дэд цуваа урвуу хазайлтад орж bypass диод (≈ −0.45 В) нээгдэнэ → P–V дээр <b>олон оргил</b>. Диод тасарвал эс урвуу хүчдэлд чадал шингээж <b>hot-spot</b> (P = |U<sub>r</sub>|·I) үүснэ. Портрет байрлалд доод ирмэгийн сүүдэр (эгнээ, цас) бүх дэд цувааг зэрэг хаадаг.</p>" +
      "<p><b>MPPT P&O:</b> ΔP·ΔU > 0 бол ижил чиглэлд, үгүй бол эсрэг чиглэлд ΔU алхам; том алхам — хурдан хөтлөх ч тогтворжсон хэлбэлзэл ихтэй. Олон оргилтой үед локал оргилд гацдаг → үе үе <b>глобал скан</b>.</p>" +
      "<p><b>Нарны байрлал:</b> δ = 23.45°·sin(360·(284 + n)/365), ω = 15°·(t<sub>нар</sub> − 12), cos θ<sub>z</sub> = sin φ·sin δ + cos φ·cos δ·cos ω; налуу гадаргуу: cos θ = cos θ<sub>z</sub>·cos β + sin θ<sub>z</sub>·sin β·cos(γ<sub>s</sub> − γ); G<sub>POA</sub> = DNI·cos θ·IAM + DHI·(1 + cos β)/2 + ρ·GHI·(1 − cos β)/2 (цэлмэг тэнгэр — Haurwitz, сарнисан — Erbs, цас ρ = 0.6).</p>" +
      "<p><b>Гүйцэтгэл:</b> Y<sub>f</sub> = E<sub>AC</sub>/P<sub>STC</sub>, Y<sub>r</sub> = H<sub>POA</sub>/1 кВт/м², PR = Y<sub>f</sub>/Y<sub>r</sub> (IEC 61724). <b>DC/AC</b> = P<sub>STC</sub>/P<sub>AC,ном</sub> — 1.1–1.35 эдийн засгийн хувьд оновчтой, их бол үд дунд хайчлалт. Загвар: U<sub>oc</sub>(T<sub>min</sub>) ≤ U<sub>dc,max</sub>, U<sub>mp</sub>(T<sub>max</sub>) ≥ U<sub>MPPT,min</sub> (IEC 62548).</p>",
    safety: "PV модуль гэрэлд үргэлж хүчдэлтэй (1000 В хүртэл DC) — DC тасалгуурыг нээж, MC4 холбогчийг ачаалалтай үед бүү салга (нум). DC нум унтардаггүй тул галын эрсдэлтэй. Hot-spot-той модуль 100 °C-аас дээш халж болно. Дээвэр дээр уналтаас хамгаалах бүс. I–V трейсерийг зөвхөн тасалсан string-д залгана.",
    steps: ["Загварыг шалгах: Ns-ийг өөрчилж U_oc(−40 °C) ≤ 1000 В, U_mp(70 °C) ≥ 200 В болгох", "STC-тэй ойролцоо нөхцөлд I–V хэмжиж U_oc, I_sc, P_max, FF-ыг бүртгэх", "G ба T_a-г өөрчилж U_oc, I_sc, P_max-ын хамаарлыг хэмжих", "Сүүдэр оруулж P–V-ийн олон оргилыг ажиглаж bypass диодыг тасалж hot-spot-ыг харах", "MPPT-г алхмаар ажиллуулж локал оргилд гацахыг харж глобал сканаар засах; налуу оновчлох", "Сонгосон сард өдрийн симуляци хийх", "Өдрийн кВт·ц, PR, хайчлалтыг DC/AC-ийн хоёр утгад харьцуулах"],
    params: [
      { k: "Ns", n: "Цувааны модулийн тоо Ns", min: 6, max: 20, step: 1, v: 16 },
      { k: "Np", n: "Зэрэгцээ string Np", min: 1, max: 4, step: 1, v: 2 },
      { k: "G", n: "Цацраг G (гар горим)", u: "Вт/м²", min: 50, max: 1100, step: 10, v: 900 },
      { k: "Ta", n: "Агаарын температур T_a", u: "°C", min: -40, max: 40, step: 1, v: 20 },
      { k: "shade", n: "Сүүдэр", opts: SHADE, v: "none" },
      { k: "sh", n: "Сүүдрийн хэмжээ", u: "%", min: 0, max: 100, step: 5, v: 60 },
      { k: "byp", n: "Bypass диод бүрэн (тасарсан бол — гэмтэл)", bool: true, v: true },
      { k: "dV", n: "MPPT алхам ΔU", u: "В", min: 1, max: 25, step: 1, v: 6 },
      { k: "tilt", n: "Налуу β", u: "°", min: 0, max: 90, step: 1, v: 40 },
      { k: "az", n: "Азимут γ (өмнөд = 0, баруун +)", u: "°", min: -90, max: 90, step: 5, v: 0 },
      { k: "month", n: "Сар (өдрийн симуляци)", opts: MOPTS, v: "5" },
      { k: "dcac", n: "DC/AC харьцаа", min: 0.8, max: 1.6, step: 0.05, v: 1.2 },
    ],
    actions: [{ k: "meas", n: "I–V хэмжих (трейсер)", icon: "search", pri: true }, { k: "step", n: "MPPT 1 алхам", icon: "play" }, { k: "auto", n: "MPPT авто", icon: "zap" }, { k: "scan", n: "Глобал скан", icon: "search" },
      { k: "day", n: "Өдрийн симуляци", icon: "timer" }, { k: "tilt", n: "Налуу оновчлох", icon: "check" }, { k: "check", n: "Загвар шалгах", icon: "check" }],
    chart: { x: "U, В", y: "P, кВт", type: "line", series: [{ n: "P–V" }] },
    cols: ["Горим", "G, Вт/м²", "T_эс, °C", "U_oc, В", "I_sc, А", "U_mp, В", "P_max, кВт", "FF", "Оргил", "P_MPPT, кВт"],
    view: { pos: [-0.6, 8.2, 13.8], target: [-0.8, 0.7, -0.4] },
    reset() { auto = false; if (day) dayEnd(false); day = null; trace = []; effA = effN = 0; const c = curve(); Vref = clamp(c.Voc * 0.7, VMIN, VMAX); Vp = Vref - 5; Pp = 0; dir = 1; chartK = "pv"; ck = "";
      X.act("auto", { on: false }); X.act("day", { on: false, n: "Өдрийн симуляци" }); X.result(null); setChart(); layout(); dirty = true; },
    onParam(k) {
      if (k === "Ns" || k === "Np" || k === "dcac") { if (lastChk) check(); }
      if (k === "G" || k === "Ta") X.step(2);
      if ((k === "shade" || k === "byp") && X.p.shade !== "none") X.step(3);
      if (k === "byp" && !X.p.byp) X.note("Гэмтэл: bypass диод тасарлаа. Сүүдэртэй дэд цуваа урвуу хүчдэлд орж чадал шингээнэ (hot-spot) — P–V дахь шат алга болж нийт чадал огцом буурна.", true);
      if (k === "shade" && X.p.shade === "row" && np() < 2) X.note("Эгнээ хоорондын сүүдэр зөвхөн арын эгнээнүүдэд (Np ≥ 2) нөлөөлнө.");
      if (chartK === "tilt" && (k === "tilt" || k === "az" || k === "month")) chartK = "pv";
      if (k !== "dV" && chartK !== "day") { trace = []; }
      ck = ""; if (chartK !== "day") setChart(); layout(); dirty = true;
    },
    onAction(k) {
      if (k === "meas") { meas(); X.step(1); if (curve().pk > 1) X.note(`P–V муруйд ${curve().pk} оргил илэрлээ — глобал MPP ${nf(curve().Vm, 0)} В дээр.`); }
      else if (k === "step") { if (!mpptStep()) X.note("Инвертер асахгүй: U_oc < U_start (цуваа богино эсвэл гэрэл сул).", true); else X.note(`P&O: U = ${nf(Vp, 0)} В, P = ${nf(Pp / 1000, 3)} кВт → дараагийн U* = ${nf(Vref, 0)} В (${dir > 0 ? "+" : "−"}${X.p.dV} В).`); X.step(4); }
      else if (k === "auto") { auto = !auto; X.act("auto", { on: auto }); X.step(4); }
      else if (k === "scan") { scan(); X.note(`Глобал скан: ${VMIN}–${VMAX} В мужийг шүүрдэж U* = ${nf(Vref, 0)} В (P_max ${nf(curve().Pm / 1000, 2)} кВт) — сканы хугацаанд гарц ~1–2 с алдагдана.`); meas("Глобал скан"); X.step(4); }
      else if (k === "day") { if (day) dayEnd(false); else dayStart(); }
      else if (k === "tilt") tiltOpt();
      else if (k === "check") check();
      if (chartK === "pv") setChart(); layout(); dirty = true;
    },
    tick(dt) {
      if (day) { day.h += dt; dayEnv();
        const o = op(), c = o.c, iv = inv(o.P), dh = dt;
        day.Edc += o.P / 1000 * dh; day.Eac += iv.pac / 1000 * dh; day.Eclip += iv.clip / 1000 * dh; day.Em += c.Pm / 1000 * dh; day.H += c.e.G / 1000 * dh;
        if (gC(dt)) { X.plot(0, day.h, c.Pm / 1000); X.plot(1, day.h, o.P / 1000); X.plot(2, day.h, iv.pac / 1000); }
        if (Math.floor(day.h) > day.lastH) { day.lastH = Math.floor(day.h); meas(`${String(day.lastH).padStart(2, "0")}:00${day.fs > 0.01 && X.p.shade === "row" ? ` (сүүдэр ${nf(day.fs * 100, 0)} %)` : ""}`); }
        if (day.h >= day.h1) dayEnd(true);
        dirty = true; layout();
      }
      stT += dt; if (auto && stT > 0.1) { stT = 0; if (mpptStep()) dirty = true; }
      const s = day?.s || (() => { const n = DOY[+X.p.month]; return { el: (90 - LAT) * DEG + decl(n), az: 0 }; })(); sun.set(s.el, s.az); const pn = day ? day.n : DOY[+X.p.month]; if (pn !== pathN) { pathN = pn; sun.path(pn); }
      const o = op(), iv = inv(o.P); dcPul.set(o.P > 10, 0.2 + o.P / Math.max(1, Pstc() * 1000) * 1.2); acPul.set(iv.pac > 10, 0.2 + iv.pac / Math.max(1, Pstc() * 1000) * 1.2); dcPul.tick(dt); acPul.tick(dt);
      if (gT(dt) || (dirty && gC(dt))) { dirty = false; drawHMI(); if (chartK === "pv") setChart(); }
    },
    read() {
      const c = curve(), o = op(), iv = inv(o.P), ht = hot(o), n = ns(), vocC = n * MOD.Voc * (1 + MOD.be * (-65));
      const r = [["G_POA / T_эс", `${nf(c.e.G, 0)} Вт/м² / ${nf(c.e.Tc, 1)} °C`], ["U_oc / I_sc (массив)", `${nf(c.Voc, 1)} В / ${nf(c.Isc, 2)} А`], ["P_max (глобал) · U_mp", `${nf(c.Pm / 1000, 3)} кВт · ${nf(c.Vm, 0)} В`],
        ["FF · оргилын тоо", `${nf(c.FF, 3)} · ${c.pk}`], ["MPPT: U* / P", idle(c) ? "зогссон (U < U_start)" : `${nf(o.V, 0)} В / ${nf(o.P / 1000, 3)} кВт`], ["η_MPPT (агшин / дундаж)", `${nf(o.P / Math.max(1, c.Pm) * 100, 1)} % / ${effN ? nf(effA / effN * 100, 1) : "—"} %`],
        ["P_STC массив · P_AC,ном", `${nf(Pstc(), 2)} кВтp · ${nf(Pacr(), 2)} кВт`], ["P_AC · η_инв", `${nf(iv.pac / 1000, 3)} кВт · ${nf(iv.eta * 100, 1)} %${iv.clip > 1 ? " (хайчлалт)" : ""}`],
        ["U_oc(−40 °C) ≤ 1000 В", `${nf(vocC, 0)} В ${vocC <= 1000 ? "✔" : "✘ хэтэрнэ!"}`], ["Hot-spot (сүүдэртэй дэд цуваа)", ht > 0.5 ? `${nf(ht, 0)} Вт ⚠` : "—"]];
      if (day) r.push(["Цаг · E_AC (өнөөдөр)", `${fmtT(day.h * 3600)} · ${nf(day.Eac, 2)} кВт·ц`], ["H_POA · PR (явц)", `${nf(day.H, 2)} кВт·ц/м² · ${day.H > 0.05 ? nf(day.Eac / Pstc() / day.H * 100, 1) : "—"} %`]);
      return r;
    },
    busy: () => !!day || auto,
    snap: () => ({ Vref, auto, trace }),
    load(s) { if (!s) return; Vref = fin(+s.Vref, Vref); auto = !!s.auto; trace = Array.isArray(s.trace) ? s.trace.slice(-40) : []; X.act("auto", { on: auto }); setChart(); layout(); dirty = true; },
  };
  return I;
};

/* ======================= sth — нарны дулааны коллектор, хуримтлуур бак ======================= */
// ISO 9806 (нийт талбайд): η = η₀ − a₁·ΔT/G − a₂·ΔT²/G; c — дулаан багтаамж кЖ/(м²·K); sky — шөнийн цацрагийн хөргөлт, K
const COLL = { fpc: { n: "Хавтгай (сонгомол бүрхүүл)", e0: 0.78, a1: 3.6, a2: 0.014, c: 7, sky: 5 }, etc: { n: "Вакуум хоолой (heat-pipe)", e0: 0.65, a1: 1.3, a2: 0.006, c: 12, sky: 1 }, ung: { n: "Шилгүй (EPDM, усан сан)", e0: 0.85, a1: 15, a2: 0, c: 10, sky: 8 } };
const FLUID = { w: { n: "Ус", cp: 4.19, fz: 0 }, pg30: { n: "Пропиленгликоль 30 %", cp: 3.9, fz: -13 }, pg40: { n: "Пропиленгликоль 40 %", cp: 3.75, fz: -21 }, pg50: { n: "Пропиленгликоль 50 %", cp: 3.6, fz: -33 } };
const DRAW = [0, 0, 0, 0, 0, 0.02, 0.06, 0.12, 0.09, 0.05, 0.04, 0.04, 0.05, 0.04, 0.03, 0.03, 0.04, 0.05, 0.08, 0.1, 0.08, 0.05, 0.02, 0.01]; // ус хэрэглээний хоногийн хуваарь
const NT = 8, TILT_S = 55, TCOLD = 6, TUSE = 45;

ME.sth = (X) => {
  const R = rng(3301), gT = gate(5), gC = gate(3);
  let Tc = 10, Tn = [], pump = false, aux = false, run = false, t = 5 * 3600, dayN = 1, frozen = false, slush = false, pfail = false, iso = [], Q = { sol: 0, aux: 0, load: 0, loss: 0, frz: 0 }, days = [], lastHr = -1, chartK = "day", dirty = true, nz = 1, qNow = 0, etaNow = 0, Gnow = 0, TaNow = 0, stag = 0;
  const col = () => COLL[X.p.type] || COLL.fpc, fl = () => FLUID[X.p.fluid] || FLUID.w, A = () => +X.p.A, V = () => +X.p.V, mon = () => +X.p.month;
  const mdot = () => 40 / 3600 * A() * 1.02;                 // 40 л/(ц·м²) — бага урсгалтай (low-flow) систем, кг/с
  const UAt = () => 1.2 + 0.005 * V();                          // бакны дулаан алдагдал, Вт/K
  function tstag(G, Ta) { const c = col(); if (c.a2 < 1e-6) return Ta + c.e0 * G / c.a1; return Ta + (-c.a1 + Math.sqrt(c.a1 * c.a1 + 4 * c.a2 * c.e0 * G)) / (2 * c.a2); }
  function envAt(sec) { const m = mon(), n = DOY[m], h = sec / 3600, s = sunAt(n, h), p = poa(s, irr(n, s, KT_UB[m]), TILT_S, 0, albM(m)); return { s, G: p.G, ci: p.ci, Ta: taAt(h, m) }; }
  const qColl = (G, Tm, Ta) => { const c = col(), d = Tm - Ta; return A() * (c.e0 * G - c.a1 * d - c.a2 * d * Math.abs(d)); };
  function initTank(Tb = 22, Tt = 48) { Tn = Array.from({ length: NT }, (_, i) => lerp(Tb, Tt, (i / (NT - 1)) ** 1.6)); }
  // нэг алхам (dt, с): коллектор (багтаамжтай), шилжүүлэгч ороомог (ε = 0.6), бак (8 давхарга, дээш урсгал), хэрэглээ, нэмэлт халаагч
  function stepSim(dt) {
    const e = envAt(t), c = col(), f = fl(), C = c.c * 1000 * A(), mc = mdot() * f.cp * 1000, eps = 0.6, Mn = V() / NT * 4186;
    const TaE = e.Ta - (e.G < 30 ? c.sky : 0);
    // дифференциал термостат + хэт халалт + хөлдөлтөөс хамгаалах
    const dT = Tc - Tn[0], on = +X.p.dTon, off = Math.max(1, on / 3);
    if (frozen || pfail) pump = false;
    else if (Tn[NT - 1] > 90) pump = false;
    else if (X.p.fluid === "w" && Tc < 4) pump = true;
    else if (!pump && dT > on) pump = true;
    else if (pump && dT < off) pump = false;
    if (slush) pump = false;
    let qhx = 0;
    if (pump) { const Tout = (Tc - eps * Tn[0] / 2) / (1 - eps / 2); qhx = eps * mc * (Tout - Tn[0]); }
    const qu = qColl(e.G * Math.max(0, Math.min(1, e.ci > 0 ? 1 : 0.6)), Tc, TaE) - (e.G > 0 ? 0 : 0);
    Tc += (qu - qhx) * dt / C; Tc = fin(Tc, e.Ta);
    // хөлдөлт
    if (Tc < f.fz && !frozen) { if (X.p.fluid === "w") { frozen = true; X.note(`Коллектор хөлдөж хагарлаа! T = ${nf(Tc, 1)} °C (${MON[mon()]}, ${fmtT(t)}). Ус ашиглахад насосоор бакны дулааныг шавхаж хамгаална — насос гэмтэвэл хамгаалалтгүй. Гликоль хэрэглэ.`, true); X.row([`${fmtT(t)} ХӨЛДӨЛТ`, nf(e.G, 0), nf(e.Ta, 1), nf(Tc, 1), `${nf(Tn[NT - 1], 0)} / ${nf(Tn[0], 0)}`, "—", "хагарал", "—"]); }
      else if (!slush) { slush = true; X.note(`${f.n}: ${nf(Tc, 1)} °C < хөлдөх цэг ${f.fz} °C — зутан болж урсгал зогслоо (тэлэлтийн сав байгаа тул хагарахгүй). Илүү өндөр концентраци сонго.`, true); } }
    if (slush && Tc > f.fz + 3) slush = false;
    // бак: ороомог доод 2 давхаргад
    Tn[0] += qhx * 0.65 * dt / Mn; Tn[1] += qhx * 0.35 * dt / Mn;
    // хэрэглээ (хольцын хавхлагаар 45 °C), хүйтэн ус доороос орж бүх давхарга дээш шилжинэ
    const hr = Math.floor(t / 3600) % 24, mL = +X.p.Vd * DRAW[hr] / 3600 * dt, Tt = Tn[NT - 1];   // кг (= л) энэ алхамд
    const mt = Tt > TUSE ? mL * (TUSE - TCOLD) / Math.max(1, Tt - TCOLD) : mL, need = mL * 4.186 * (TUSE - TCOLD) * 1000;
    const got = mt * 4.186 * (Math.min(Tt, TUSE + 99) - TCOLD) * 1000, short = Math.max(0, need - Math.min(need, got));
    const fr = mt / (Mn / 4186); for (let i = NT - 1; i > 0; i--) Tn[i] += fr * (Tn[i - 1] - Tn[i]); Tn[0] += fr * (TCOLD - Tn[0]);
    // нэмэлт цахилгаан халаагч (3 кВт, 6-р давхарга), термостат T_set
    const ts = +X.p.Tset; if (Tn[NT - 2] < ts - 3) aux = true; else if (Tn[NT - 2] > ts) aux = false;
    const qa = aux ? 3000 : 0; Tn[NT - 2] += qa * dt / Mn;
    // алдагдал, хөвөлтөөр холилдох (урвуу давхаргыг тэгшитгэнэ)
    let ql = 0; for (let i = 0; i < NT; i++) { const q = UAt() / NT * (Tn[i] - 18); Tn[i] -= q * dt / Mn; ql += q; }
    for (let k = 0; k < 2; k++) for (let i = 0; i < NT - 1; i++) if (Tn[i] > Tn[i + 1]) { const m = (Tn[i] + Tn[i + 1]) / 2; Tn[i] = Tn[i + 1] = m; }
    Q.sol += Math.max(0, qhx) * dt; Q.frz += Math.max(0, -qhx) * dt; Q.aux += qa * dt; Q.load += need; Q.loss += ql * dt; Q.short = (Q.short || 0) + short;
    qNow = qhx; Gnow = e.G; TaNow = e.Ta; etaNow = e.G > 50 ? Math.max(0, qhx) / (A() * e.G) : 0; stag = Math.max(stag, Tc);
    t += dt; return e;
  }
  const solarFrac = (q) => (q.load > 1 ? clamp(1 - q.aux / q.load, 0, 1) : 0);
  // f-chart (Duffie–Beckman): сар бүрийн нарны хувь
  function fchart() {
    const c = col(), FRta = c.e0 * 0.94, FRUL = c.a1 + c.a2 * 40, out = []; let sL = 0, sF = 0;
    for (let m = 0; m < 12; m++) {
      const n = DOY[m]; let H = 0; for (let k = 0; k < 96; k++) { const h = k / 4 + 0.125, s = sunAt(n, h); if (s.cz <= 0.02) continue; H += poa(s, irr(n, s, KT_UB[m]), TILT_S, 0, albM(m)).G * 900; }
      const N = MDAYS[m], Ta = TA_UB[m], L = +X.p.Vd * 4186 * (TUSE - TCOLD) * N, dt = N * 86400;
      let Xf = A() * FRUL * (100 - Ta) * dt / L, Yf = A() * FRta * H * N / L;
      Xf *= ((V() / A()) / 75) ** -0.25 * (11.6 + 1.18 * TUSE + 3.86 * TCOLD - 2.32 * Ta) / (100 - Ta);
      const f = clamp(1.029 * Yf - 0.065 * Xf - 0.245 * Yf * Yf + 0.0018 * Xf * Xf + 0.0215 * Yf ** 3, 0, 1);
      out.push({ m, f, X: Xf, Y: Yf, L: L / 3.6e9, H: H / 3.6e6 }); sL += L; sF += f * L;
    }
    return { mo: out, F: sF / sL };
  }
  function isoPt() {
    const c = col(), G = 900, Ta = 25, Tin = +X.p.Tin, mc = 0.02 * A() * fl().cp * 1000; let Tm = Tin + 2;
    for (let k = 0; k < 40; k++) { const q = qColl(G, Tm, Ta), To = Tin + q / mc; Tm = 0.5 * Tm + 0.5 * (Tin + To) / 2; }
    const q = qColl(G, Tm, Ta), x = (Tm - Ta) / G, eta = q / (A() * G) * (1 + 0.006 * R.g()) + 0.003 * R.g();
    iso.push([x, eta]); X.row([`ISO 9806: T_in ${Tin} °C`, G, Ta, nf(Tm, 1), `T_out ${nf(Tin + q / mc, 1)}`, "ṁ 0.02 кг/(с·м²)", `η ${nf(eta, 3)}`, `x ${nf(x, 4)}`]);
    // хамгийн бага квадратын арга: η = b₀ + b₁x + b₂x² → η₀ = b₀, a₁ = −b₁, a₂ = −b₂/G
    let fit = null;
    if (iso.length >= 3) { const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0]; iso.forEach(([x, y]) => { const p = [1, x, x * x]; for (let i = 0; i < 3; i++) { B[i] += p[i] * y; for (let j = 0; j < 3; j++) S[i][j] += p[i] * p[j]; } });
      const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
      const D = det(S); if (Math.abs(D) > 1e-14) { const b = [0, 1, 2].map((k) => det(S.map((r, i) => r.map((v, j) => (j === k ? B[i] : v)))) / D); fit = { e0: b[0], a1: -b[1] * 1, a2: -b[2] / G }; } }
    else if (iso.length === 2) { const [[x1, y1], [x2, y2]] = iso, s = (y2 - y1) / (x2 - x1 || 1e-9); fit = { e0: y1 - s * x1, a1: -s, a2: 0 }; }
    return { eta, x, fit };
  }

  /* ---------------------------- 3D ---------------------------- */
  X.add(X.box(15.8, 0.03, 7.0, "#c9ced6", { r: 0.95 }), 0, -0.025, 0);
  const frame = new T.Group(); X.add(frame, -4.3, 0, 0.2); X.tag(frame, "Коллекторын тавиур (налуу 55° — өвлийн нарыг илүү авна)");
  const tiltG = new T.Group(); tiltG.position.set(0, 1.05, 0.3); tiltG.rotation.x = TILT_S * DEG; frame.add(tiltG);
  [-3.1, 3.1].forEach((x) => { const l = X.box(0.08, 1.9, 0.08, "#64748b", { m: 0.6 }); l.position.set(x, 0, -0.35); frame.add(l); const s = X.box(0.08, 0.08, 1.6, "#64748b", { m: 0.6 }); s.position.set(x, 0.05, 0.3); frame.add(s); });
  const [acv, ac] = canvas(128, 256); ac.fillStyle = "#141b2e"; ac.fillRect(0, 0, 128, 256); ac.strokeStyle = "#b45309"; ac.lineWidth = 3; for (let i = 0; i < 9; i++) { ac.beginPath(); ac.moveTo(10 + i * 13.5, 8); ac.lineTo(10 + i * 13.5, 248); ac.stroke(); }
  ac.lineWidth = 7; [10, 246].forEach((y) => { ac.beginPath(); ac.moveTo(4, y); ac.lineTo(124, y); ac.stroke(); });
  const absM = own(X, "#ffffff", { r: 0.35, m: 0.3, map: ctex(acv) }), ungM = own(X, "#1f2937", { r: 0.8 });
  const panels = [], tubeG = new T.CylinderGeometry(0.045, 0.045, 1.9, 12), tubeIn = new T.CylinderGeometry(0.022, 0.022, 1.85, 8), gl = X.glass(), absTubeM = X.mat("#0f172a", { r: 0.3, m: 0.4 });
  for (let i = 0; i < 6; i++) {
    const p = new T.Group(); p.position.set(-2.75 + i * 1.1, 0, 0); tiltG.add(p);
    const fpc = new T.Group(); p.add(fpc); fpc.add(X.box(1.04, 0.09, 2.0, "#94a3b8", { m: 0.6, r: 0.35 }));
    const ab = new T.Mesh(new T.PlaneGeometry(0.96, 1.92), absM); ab.rotation.x = -Math.PI / 2; ab.position.y = 0.092; fpc.add(ab);
    const gz = new T.Mesh(new T.PlaneGeometry(0.98, 1.94), gl); gz.rotation.x = -Math.PI / 2; gz.position.y = 0.1; fpc.add(gz);
    const etc = new T.Group(); p.add(etc);
    for (let k = 0; k < 9; k++) { const tb = new T.Mesh(tubeG, gl); tb.rotation.x = Math.PI / 2; tb.position.set(-0.44 + k * 0.11, 0.07, 0.05); etc.add(tb); const ti = new T.Mesh(tubeIn, absTubeM); ti.rotation.x = Math.PI / 2; ti.position.copy(tb.position); etc.add(ti); }
    const hdr = X.cyl(0.07, 0.07, 1.08, "#cbd5e1", { m: 0.6, seg: 12 }); hdr.rotation.z = Math.PI / 2; hdr.position.set(0.54, 0.07, -1.0); etc.add(hdr);
    const ung = new T.Mesh(new T.BoxGeometry(1.02, 0.03, 1.96), ungM); ung.position.y = 0.02; p.add(ung);
    X.tag(p, "Нарны коллектор (≈ 2 м² бүр)"); panels.push({ p, fpc, etc, ung });
  }
  // бак: хагас тунгалаг гадар + 8 өнгөт давхарга
  const tank = new T.Group(); X.add(tank, 1.4, 0, -0.6); X.tag(tank, "Хуримтлуур бак (давхаржсан, дотор нь нарны ороомог ба 3 кВт цахилгаан халаагч)");
  tank.add(X.cyl(0.62, 0.62, 0.12, "#475569", { m: 0.4 }));
  const shell = X.cyl(0.6, 0.6, 3.2, own(X, "#e2e8f0", { r: 0.3, op: 0.22 }), { seg: 32, open: true }); shell.position.y = 0.12; shell.renderOrder = 3; tank.add(shell);
  const lid = new T.Mesh(new T.SphereGeometry(0.6, 32, 10, 0, TAU, 0, Math.PI / 2), X.mat("#cbd5e1", { m: 0.5, r: 0.35 })); lid.scale.y = 0.35; lid.position.y = 3.32; tank.add(lid);
  const layM = [], layG = new T.CylinderGeometry(0.55, 0.55, 3.18 / NT * 0.97, 28); layG.translate(0, 3.18 / NT * 0.485, 0);
  for (let i = 0; i < NT; i++) { const m = own(X, "#3b82f6", { r: 0.4, op: 0.85 }); layM.push(m); const s = new T.Mesh(layG, m); s.position.y = 0.13 + i * 3.18 / NT; tank.add(s); }
  const coil = []; for (let k = 0; k <= 60; k++) { const a = k / 60 * TAU * 4; coil.push([Math.cos(a) * 0.38, 0.3 + k / 60 * 0.8, Math.sin(a) * 0.38]); }
  const coilM = X.tube(coil, 0.035, "#b45309", { seg: 120 }); tank.add(coilM); X.tag(coilM, "Нарны ороомог (шилжүүлэгч ε ≈ 0.6)");
  const heaterM = own(X, "#7f1d1d", { e: "#ff4d1a", ei: 0 }), heater = X.cyl(0.03, 0.03, 0.7, heaterM, { seg: 8 }); heater.rotation.z = Math.PI / 2; heater.position.set(-0.15, 0.13 + 6.3 * 3.18 / NT, 0); tank.add(heater);
  // насосны станц + удирдлага
  const pst = new T.Group(); X.add(pst, 3.1, 0, -0.2); X.tag(pst, "Насосны станц: эргэлтийн насос, тэлэлтийн сав, аюулгүйн хавхлага (6 бар), урсгал хэмжигч");
  pst.add(X.rbox(0.9, 1.5, 0.35, 0.05, "#1f2937")); const imp = new T.Group(); imp.position.set(0, 0.6, 0.2); pst.add(imp); const pd = X.cyl(0.18, 0.18, 0.06, "#dc2626", { seg: 18 }); pd.rotation.x = Math.PI / 2; imp.add(pd); const pb = X.box(0.3, 0.05, 0.07, "#f8fafc"); pb.position.z = 0.04; imp.add(pb);
  const exv = X.cyl(0.22, 0.22, 0.6, "#dc2626", { r: 0.35 }); exv.position.set(0.75, 0, 0.1); pst.add(exv);
  const ctl = X.device({ w: 1.0, h: 0.7, d: 0.3, color: "#f1f5f9", screen: { w: 0.82, h: 0.38, y: 0.45, px: 300, bg: "#04130c", fg: "#86efac" }, label: "ΔT удирдлага", labelY: 0.1 }); X.add(ctl.g, 3.1, 1.6, -0.2);
  const pL = lamp(X, "#22c55e", 0.05), fL = lamp(X, "#ef4444", 0.05); pL.g.position.set(3.55, 2.15, -0.04); fL.g.position.set(3.55, 1.95, -0.04); X.g.add(pL.g, fL.g);
  // хоолой: коллекторын дээд коллектор → бак (ороомог) → насос → коллекторын доод
  const hot = [[-1.0, 1.95, -0.25], [0.2, 2.3, -0.4], [0.9, 1.0, -0.4], [1.1, 0.75, -0.3]], cold = [[1.15, 0.35, -0.2], [2.4, 0.25, -0.1], [2.9, 0.6, -0.05], [2.6, 0.12, 0.6], [-1.0, 0.12, 1.3], [-1.3, 0.4, 1.25]];
  X.g.add(X.tube(hot, 0.05, "#b91c1c", { seg: 40 }), X.tube(cold, 0.05, "#1d4ed8", { seg: 60 }));
  const pH = pulses(X, hot, 12, 0.06, "#fca5a5"), pC = pulses(X, cold, 16, 0.06, "#93c5fd"); X.g.add(pH.mesh, pC.mesh);
  // халуун усны цорго
  const tap = new T.Group(); X.add(tap, 4.4, 0, 1.8); tap.add(X.box(0.9, 0.9, 0.6, "#e5e7eb", { r: 0.4 })); const sp = X.cyl(0.04, 0.04, 0.5, "#cbd5e1", { m: 0.85 }); sp.rotation.x = Math.PI / 2; sp.position.set(0, 1.3, 0.1); tap.add(sp);
  const stand = X.cyl(0.04, 0.04, 0.45, "#cbd5e1", { m: 0.85 }); stand.position.set(0, 0.9, -0.12); tap.add(stand); const stream = X.cyl(0.025, 0.02, 0.38, waterM(X, "#93c5fd", 0.7), { seg: 8 }); stream.position.set(0, 0.92, 0.34); tap.add(stream); X.tag(tap, "Халуун усны хэрэглээ (хольцын хавхлагаар 45 °C)");
  X.g.add(X.tube([[1.4, 3.4, -0.6], [2.6, 3.0, 0.6], [4.4, 1.4, 1.6]], 0.035, "#b91c1c", { seg: 30 }));
  const sun = skyDome(X, 0.4, 2.4, 0.8), hm = hmi(X, 3.6, 2.3, 5.6, -2.3, -0.2); let pathN = -1; X.tag(hm.scr.mesh, "SCADA: коллектор, бакны давхаргууд, насос, нарны хувь");
  const lblC = X.label("", [-4.3, 3.0, 0.2]), lblT = X.label("", [1.4, 4.0, -0.6]);
  shadow(frame); shadow(pst); shadow(tap);

  function layout() { const n = clamp(Math.round(A() / 2), 1, 6), ty = X.p.type; panels.forEach((q, i) => { q.p.visible = i < n; q.fpc.visible = ty === "fpc"; q.etc.visible = ty === "etc"; q.ung.visible = ty === "ung"; q.p.position.x = (i - (n - 1) / 2) * 1.1; }); }
  function setChart() {
    if (chartK === "eta") { const c = col(), xs = []; for (let x = 0; x <= 0.2; x += 0.005) xs.push(x);
      X.chartCfg({ x: "(T_m − T_a)/G, м²·K/Вт", y: "η", type: "line", series: [{ n: "Хавтгай", c: "#2563eb" }, { n: "Вакуум хоолой", c: "#16a34a" }, { n: "Шилгүй", c: "#94a3b8" }, { n: "Хэмжилт (G = 900)", c: "#e11d48", type: "scatter" }], xr: [0, 0.2], yr: [0, 0.9], lines: [] });
      [COLL.fpc, COLL.etc, COLL.ung].forEach((k, i) => X.plotSet(i, xs.map((x) => [x, k.e0 - k.a1 * x - k.a2 * 900 * x * x]).filter((p) => p[1] > -0.05))); X.plotSet(3, iso.slice()); return; }
    if (chartK === "fc") { const fc = fchart(); X.chartCfg({ x: "Сар", y: "Нарны хувь f, %", type: "bar", series: [], lines: [{ y: fc.F * 100, n: `Жилийн F = ${nf(fc.F * 100, 0)} %`, c: "#dc2626" }], xr: null, yr: [0, 100] });
      X.bars(fc.mo.map((o) => [String(o.m + 1), +(o.f * 100).toFixed(1), o.f > 0.8 ? "#16a34a" : o.f > 0.4 ? "#f59e0b" : "#2563eb"])); return; }
    X.chartCfg({ x: "Хугацаа, ц", y: "T, °C", type: "line", series: [{ n: "T_колл", c: "#dc2626" }, { n: "T_бак дээд", c: "#f59e0b" }, { n: "T_бак доод", c: "#2563eb" }, { n: "T_a", c: "#64748b" }, { n: "G/10", c: "#facc15" }], xr: null, yr: null, lines: [{ y: +X.p.Tset, n: "T_set", c: "#94a3b8" }] });
  }
  function rec(tag) { const sf = solarFrac(Q); X.row([tag || `${fmtT(t)} (${dayN}-р өдөр)`, nf(Gnow, 0), nf(TaNow, 1), nf(Tc, 1), `${nf(Tn[NT - 1], 1)} / ${nf(Tn[0], 1)}`, frozen ? "ХӨЛДСӨН" : pfail ? "ГЭМТЭЛ" : pump ? "АЖИЛЛАЖ" : "зогс", `${nf(etaNow, 2)} / ${nf(qNow / 1000, 2)} кВт`, `${nf(sf * 100, 0)} %`]); }
  function drawHMI() {
    const ser = [{ pts: hist.c, c: "#f87171", w: 3 }, { pts: hist.t, c: "#fbbf24", w: 3 }, { pts: hist.b, c: "#60a5fa", w: 3 }, { pts: hist.a, c: "#94a3b8", w: 2 }];
    hm.scr.set((g, W, H) => {
      txt(g, `НАРНЫ ДУЛААНЫ СИСТЕМ · ${col().n}`, 22, 28, { f: F(25, 800), c: "#e2e8f0" });
      gplot(g, 6, 50, 700, 420, ser, { dark: true, fs: 17, yl: "T, °C", xl: "цаг", lines: [{ y: +X.p.Tset, c: "#64748b" }] });
      // бакны давхаргын багана
      const x0 = 740, y0 = 70, hh = 380; g.strokeStyle = "#cbd5e1"; g.lineWidth = 2; g.strokeRect(x0, y0, 90, hh);
      Tn.forEach((v, i) => { g.fillStyle = tcol(v, 5, 85); g.fillRect(x0 + 2, y0 + hh - (i + 1) * hh / NT + 1, 86, hh / NT - 2); txt(g, nf(v, 0) + "°", x0 + 100, y0 + hh - (i + 0.5) * hh / NT, { f: FM(18), c: "#e2e8f0" }); });
      txt(g, "бак", x0 + 45, y0 + hh + 22, { f: F(17, 700), c: "#94a3b8", a: "center" });
      const L = [[`${fmtT(t)} · ${MON[mon()]}`, "#93c5fd"], [`G ${nf(Gnow, 0)} Вт/м²  T_a ${nf(TaNow, 1)} °C`, "#f8fafc"], [`T_колл ${nf(Tc, 1)} °C  ΔT ${nf(Tc - Tn[0], 1)} K`, "#fca5a5"], [`Q ${nf(qNow / 1000, 2)} кВт  η ${nf(etaNow, 2)}`, "#fbbf24"], [`Нарны хувь f ${nf(solarFrac(Q) * 100, 0)} %  Q_aux ${nf(Q.aux / 3.6e6, 1)} кВт·ц`, "#86efac"]];
      L.forEach(([s, c], i) => txt(g, s, 22, 500 + i * 34, { f: FM(21), c }));
      chip(g, frozen ? "ХӨЛДСӨН" : slush ? "ЗУТАН" : pfail ? "НАСОС ГЭМТЭЛ" : pump ? "НАСОС ON" : "НАСОС OFF", 740, 500, frozen || pfail ? "#dc2626" : slush ? "#b45309" : pump ? "#16a34a" : "#475569", "#fff", 20);
      if (aux) chip(g, "AUX 3 кВт", 740, 545, "#b45309", "#fff", 20);
      if (Tc > 120) chip(g, `ЗОГСОНГИ ${nf(Tc, 0)} °C`, 740, 590, "#7c2d12", "#fff", 18);
    });
    setL(ctl.scr, [`Tк ${nf(Tc, 0)}° Tб ${nf(Tn[0], 0)}°`, `ΔT ${nf(Tc - Tn[0], 1)} K ${pump ? "P1 ON" : "P1 OFF"}`]);
    setL(lblC, `${col().n} · ${A()} м² · T ${nf(Tc, 0)} °C · η ${nf(etaNow, 2)}`); setL(lblT, `${V()} л · дээд ${nf(Tn[NT - 1], 0)} °C / доод ${nf(Tn[0], 0)} °C`);
  }
  const hist = { c: [], t: [], b: [], a: [] }, hpush = (k, v) => { hist[k].push([t / 3600, v]); if (hist[k].length > 300) hist[k].shift(); };

  const I = {
    title: "Нарны дулааны систем: коллекторын ашигт үйлийн муруй, давхаржсан хуримтлуур бак, дифференциал термостат, нарны хувь (f-chart), хөлдөлт",
    goal: "Хавтгай, вакуум хоолойт ба шилгүй <b>коллекторын ашигт үйл</b>-ийг ISO 9806-ийн аргаар (T<sub>in</sub>-ийг өөрчилж) хэмжиж η₀, a₁, a₂-г тодорхойлох; <b>дифференциал термостат</b>-тай халуун усны системийг Улаанбаатарын цаг агаарт өдрөөр симуляцлан <b>бакны давхаржилт</b>, насосны ажиллагаа, нэмэлт халаагчийн зарцуулалт, <b>нарны хувь</b>-ийг тооцоолох; <b>f-chart</b>-аар жилийн нарны хувийг гаргах; өвлийн шөнө <b>хөлдөлт</b>, насос гэмтсэн үеийн <b>зогсонги температур</b>-ыг шалгаж гликолийн концентрацийг сонгох.",
    kit: ["Коллекторууд: хавтгай (η₀ 0.78, a₁ 3.6, a₂ 0.014), вакуум хоолой (0.65 / 1.3 / 0.006), шилгүй EPDM", "Хуримтлуур бак 100–1000 л, нарны ороомог, 3 кВт цахилгаан халаагч", "Насосны станц, тэлэлтийн сав, аюулгүйн хавхлага, урсгал хэмжигч", "Дифференциал термостат (Pt1000 × 3)", "Пиранометр, ISO 9806 туршилтын стенд (T_in тогтворжуулагч)", "Пропиленгликоль 30–50 %"],
    theory: "<p><b>Коллекторын ашигт үйл</b> (ISO 9806, тогтвортой горим): η = Q/(A·G) = η₀ − a₁·(T<sub>m</sub> − T<sub>a</sub>)/G − a₂·(T<sub>m</sub> − T<sub>a</sub>)²/G, T<sub>m</sub> = (T<sub>in</sub> + T<sub>out</sub>)/2; Q = ṁ·c<sub>p</sub>·(T<sub>out</sub> − T<sub>in</sub>). Хавтгай — η₀ өндөр, a₁ их (хүйтэнд муу); вакуум хоолой — конвекцийн алдагдалгүй тул a₁ бага, өвөл давуу.</p>" +
      "<p><b>Зогсонги температур</b> (η = 0): ΔT = (−a₁ + √(a₁² + 4·a₂·η₀·G))/(2·a₂) — хавтгайд ≈ 160–200 °C, вакуумд 250–300 °C; гликоль 170 °C-аас дээш задарна.</p>" +
      "<p><b>Бакны давхаржилт</b> (N давхаргат загвар): m<sub>i</sub>·c·dT<sub>i</sub>/dt = Q<sub>ороомог,i</sub> + ṁ<sub>хэрэгл</sub>·c·(T<sub>i−1</sub> − T<sub>i</sub>) − (UA/N)·(T<sub>i</sub> − T<sub>өрөө</sub>) + Q<sub>aux,i</sub>; урвуу давхаргыг хөвөлтөөр холино. Ороомог: Q = ε·ṁ·c<sub>p</sub>·(T<sub>колл,гар</sub> − T<sub>доод</sub>). Сайн давхаржилт → коллектор хүйтэн ус авч η өндөр.</p>" +
      "<p><b>Дифференциал термостат:</b> насос ON, хэрэв T<sub>колл</sub> − T<sub>доод</sub> &gt; ΔT<sub>on</sub> (4–10 K); OFF, хэрэв &lt; ΔT<sub>off</sub> ≈ ΔT<sub>on</sub>/3; бакны дээд &gt; 90 °C бол хориг; ус хэрэглэвэл T<sub>колл</sub> &lt; 4 °C үед хөлдөлтөөс хамгаалах эргэлт (бакны дулааныг алдана).</p>" +
      "<p><b>Нарны хувь:</b> f = 1 − Q<sub>aux</sub>/Q<sub>ачаалал</sub>. <b>f-chart</b> (Duffie–Beckman, шингэн систем): X = A·F<sub>R</sub>U<sub>L</sub>·(100 − T̄<sub>a</sub>)·Δt/L, Y = A·F<sub>R</sub>(τα)·H̄<sub>T</sub>·N/L, f = 1.029Y − 0.065X − 0.245Y² + 0.0018X² + 0.0215Y³; бакны (V/A ≠ 75 л/м²) ба ХУС-ны залруулгатай.</p>",
    safety: "Коллектор ба хоолой 100 °C-аас дээш халж, уур үүсэж болно — нарлаг өдөр системийг цэнэглэхгүй (коллекторыг бүрхэнэ). Аюулгүйн хавхлага (6 бар), тэлэлтийн сав заавал. Гликольтой системд хүнсний (пропилен) гликоль, ундны устай давхар хананы шилжүүлэгч. Legionella: долоо хоногт нэг удаа ≥ 60 °C. Дээвэр дээр уналтаас хамгаалах.",
    steps: ["ISO 9806 стенд дээр T_in-ийг 3–5 утгаар өөрчилж η-г хэмжих", "Хэмжилтээс η₀, a₁, a₂-г тааруулж үйлдвэрийн утгатай харьцуулах; коллекторын төрлүүдийг харьцуулах", "Сонгосон сард өдрийн симуляци ажиллуулж насосны асаалт, бакны давхаржилтыг ажиглах", "ΔT_on, бакны эзэлхүүн, талбайг өөрчилж нарны хувийн өөрчлөлтийг бүртгэх", "f-chart-аар жилийн нарны хувийг тооцоолох", "1-р сарын шөнө (−30 °C) хөлдөлтийг шалгаж шингэнийг сонгох", "Насосны гэмтэл оруулж зогсонги температурыг ажиглах"],
    params: [
      { k: "type", n: "Коллекторын төрөл", opts: Object.entries(COLL).map(([k, v]) => [k, v.n]), v: "fpc" },
      { k: "A", n: "Коллекторын талбай A", u: "м²", min: 2, max: 12, step: 1, v: 4 },
      { k: "V", n: "Бакны эзэлхүүн", u: "л", min: 100, max: 1000, step: 50, v: 300 },
      { k: "Vd", n: "Халуун ус (45 °C)", u: "л/хоног", min: 50, max: 500, step: 10, v: 200 },
      { k: "month", n: "Сар (Улаанбаатар)", opts: MOPTS, v: "3" },
      { k: "fluid", n: "Дулаан зөөгч", opts: Object.entries(FLUID).map(([k, v]) => [k, v.n + (v.fz ? ` (${v.fz} °C)` : "")]), v: "pg40" },
      { k: "dTon", n: "Термостат ΔT_on", u: "K", min: 3, max: 15, step: 1, v: 7 },
      { k: "Tset", n: "Нэмэлт халаагч T_set", u: "°C", min: 40, max: 70, step: 1, v: 50 },
      { k: "Tin", n: "ISO тест: оролтын T_in", u: "°C", min: 10, max: 95, step: 5, v: 25 },
    ],
    actions: [{ k: "run", n: "Өдөр симуляцлах", icon: "play", pri: true }, { k: "iso", n: "ISO 9806 тест цэг", icon: "search" }, { k: "fc", n: "f-chart (жил)", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "plus" }, { k: "night", n: "Өвлийн шөнө (−30 °C)", icon: "timer" }, { k: "pfail", n: "Насосны гэмтэл", icon: "bolt" }],
    chart: { x: "Хугацаа, ц", y: "T, °C", type: "line", series: [{ n: "T" }] },
    cols: ["Цаг / горим", "G, Вт/м²", "T_a, °C", "T_колл, °C", "T_бак дээд / доод, °C", "Насос", "η / Q", "f / x"],
    view: { pos: [0.0, 7.0, 12.6], target: [-0.4, 1.4, -0.6] },
    reset() { initTank(); Tc = 10; t = 5 * 3600; dayN = 1; run = false; pump = aux = frozen = slush = pfail = false; iso = []; Q = { sol: 0, aux: 0, load: 0, loss: 0, frz: 0, short: 0 }; stag = 0; Object.keys(hist).forEach((k) => (hist[k] = [])); lastHr = -1; chartK = "day";
      const e = envAt(t); Tc = e.Ta; X.act("run", { on: false, n: "Өдөр симуляцлах" }); X.act("pfail", { on: false }); X.result(null); setChart(); layout(); dirty = true; },
    onParam(k) {
      if (k === "type") { iso = []; if (chartK === "eta") setChart(); const c = col(); X.note(`${c.n}: η₀ ${c.e0}, a₁ ${c.a1}, a₂ ${c.a2}; зогсонги T (G 1000, T_a 30 °C) ≈ ${nf(tstag(1000, 30), 0)} °C.`); X.step(1); }
      if (k === "A" || k === "type") layout();
      if (k === "fluid") { frozen = false; slush = false; }
      if (k === "month" && !run) { const e = envAt(t); Tc = e.Ta; }
      if (k === "A" || k === "V" || k === "dTon" || k === "Vd") X.step(3);
      if (chartK === "fc") setChart();
      dirty = true;
    },
    onAction(k) {
      if (k === "run") { run = !run; if (run && chartK !== "day") { chartK = "day"; setChart(); } X.act("run", { on: run, n: run ? "Түр зогсоох" : "Өдөр симуляцлах" }); if (run) X.step(2); }
      else if (k === "iso") { if (chartK !== "eta") { chartK = "eta"; setChart(); } const r = isoPt(); X.plotSet(3, iso.slice()); X.step(0);
        if (r.fit) { X.result(`<b>ISO 9806 тааруулга</b> (${iso.length} цэг): η₀ = <b>${nf(r.fit.e0, 3)}</b>, a₁ = <b>${nf(r.fit.a1, 2)}</b> Вт/(м²K), a₂ = <b>${nf(r.fit.a2, 4)}</b> Вт/(м²K²) — үйлдвэрийн утга ${col().e0} / ${col().a1} / ${col().a2}. ${iso.length < 4 ? "Нарийвчлалд ≥ 4 цэг (T_in 4 утга) хэрэгтэй." : ""}`); X.step(1); } }
      else if (k === "fc") { chartK = "fc"; setChart(); const fc = fchart(); const w = fc.mo.reduce((a, o) => (o.f < a.f ? o : a));
        X.result(`<b>f-chart:</b> жилийн нарны хувь F = <b>${nf(fc.F * 100, 0)} %</b> (${col().n}, ${A()} м², ${V()} л, ${X.p.Vd} л/хоног). Хамгийн бага — ${MON[w.m]} (${nf(w.f * 100, 0)} %, X = ${nf(w.X, 1)}, Y = ${nf(w.Y, 2)}); жилийн ачаалал ${nf(fc.mo.reduce((a, o) => a + o.L, 0), 2)} МВт·ц.`);
        X.row(["f-chart (жил)", "—", "—", "—", "—", "—", `F ${nf(fc.F * 100, 0)} %`, fc.mo.map((o) => Math.round(o.f * 100)).join("/")]); X.step(4); }
      else if (k === "rec") rec();
      else if (k === "night") { X.setParam("month", "0"); t = Math.floor(t / 86400) * 86400 + 22 * 3600; initTank(30, 50); Tc = taAt(22, 0); run = true; frozen = slush = false; X.act("run", { on: true, n: "Түр зогсоох" }); if (chartK !== "day") { chartK = "day"; setChart(); }
        X.note(`1-р сарын шөнө: T_a ≈ ${nf(taAt(4, 0), 0)} °C, тунгалаг тэнгэрийн цацрагаар коллектор ${col().sky} K илүү хөрнө. Дулаан зөөгч: ${fl().n}.`); X.step(5); }
      else if (k === "pfail") { pfail = !pfail; X.act("pfail", { on: pfail }); if (pfail) { X.note(`Гэмтэл: насос зогслоо. Нартай үед коллектор зогсонги температурт (≈ ${nf(tstag(Math.max(Gnow, 800), TaNow), 0)} °C) хүрнэ — гликоль задарч, уур үүснэ.`, true); X.step(6); } }
      dirty = true;
    },
    tick(dt) {
      const e0 = envAt(t); sun.set(e0.s.el, e0.s.az); if (DOY[mon()] !== pathN) { pathN = DOY[mon()]; sun.path(pathN); }
      if (run) { const span = dt * 3600, n = Math.max(1, Math.ceil(span / 30)); for (let i = 0; i < n; i++) stepSim(span / n);
        const hr = Math.floor(t / 3600); if (hr !== lastHr) { lastHr = hr; hpush("c", Tc); hpush("t", Tn[NT - 1]); hpush("b", Tn[0]); hpush("a", TaNow);
          if (chartK === "day") { X.plot(0, t / 3600, Tc); X.plot(1, t / 3600, Tn[NT - 1]); X.plot(2, t / 3600, Tn[0]); X.plot(3, t / 3600, TaNow); X.plot(4, t / 3600, Gnow / 10); }
          if (hr % 2 === 0) rec(); }
        if (t >= dayN * 86400) { const sf = solarFrac(Q); days.push(sf); X.result(`<b>${dayN}-р өдөр (${MON[mon()]}):</b> нарнаас Q<sub>sol</sub> = ${nf(Q.sol / 3.6e6, 2)} кВт·ц, нэмэлт халаагч ${nf(Q.aux / 3.6e6, 2)} кВт·ц, ачаалал ${nf(Q.load / 3.6e6, 2)} кВт·ц, бакны алдагдал ${nf(Q.loss / 3.6e6, 2)} кВт·ц${Q.frz > 1e5 ? `, хөлдөлтөөс хамгаалахад ${nf(Q.frz / 3.6e6, 2)} кВт·ц` : ""} → нарны хувь <b>f = ${nf(sf * 100, 0)} %</b>; хамгийн их T_колл ${nf(stag, 0)} °C.`); dayN++; Q = { sol: 0, aux: 0, load: 0, loss: 0, frz: 0, short: 0 }; stag = 0; X.step(3); }
        dirty = true; }
      if (!run && !pfail) { /* сул үед коллекторыг орчны тэнцвэрт аажим ойртуулна */ }
      const on = pump && run; pH.set(on, 0.5); pC.set(on, 0.5); pH.tick(dt); pC.tick(dt); imp.rotation.z -= on ? dt * 14 : 0;
      const hr = Math.floor(t / 3600) % 24; stream.visible = run && DRAW[hr] > 0.03;
      heaterM.emissiveIntensity = aux && run ? 1.6 : 0; pL.set(on, "#22c55e"); fL.set(frozen || pfail || slush, frozen ? "#ef4444" : "#f59e0b");
      if (gT(dt) || (dirty && gC(dt))) { dirty = false; Tn.forEach((v, i) => { const c = tcol(v, 5, 85); if (layM[i]._c !== c) { layM[i]._c = c; layM[i].color.set(c).convertSRGBToLinear(); } }); drawHMI(); }
    },
    read() {
      const c = col(), sf = solarFrac(Q), e = envAt(t);
      return [["Цаг · сар", `${fmtT(t)} · ${MON[mon()]} (${dayN}-р өдөр)`], ["G (55°) · T_a", `${nf(e.G, 0)} Вт/м² · ${nf(e.Ta, 1)} °C`], ["T_колл · ΔT (колл − доод)", `${nf(Tc, 1)} °C · ${nf(Tc - Tn[0], 1)} K`],
        ["Насос", frozen ? "хөлдсөн (хагарал)" : slush ? "зутан — урсгалгүй" : pfail ? "гэмтэл" : pump ? `ON · ṁ ${nf(mdot() * 3600, 0)} кг/ц` : "OFF"], ["Q_ашигтай · η", `${nf(qNow / 1000, 2)} кВт · ${nf(etaNow, 3)}`],
        ["Бак: дээд / дунд / доод", `${nf(Tn[NT - 1], 1)} / ${nf(Tn[3], 1)} / ${nf(Tn[0], 1)} °C`], ["Давхаржилт ΔT_бак", nf(Tn[NT - 1] - Tn[0], 1), "K"], ["Нэмэлт халаагч", aux ? "ON 3 кВт" : "OFF"],
        ["Өдрийн Q_sol / Q_aux", `${nf(Q.sol / 3.6e6, 2)} / ${nf(Q.aux / 3.6e6, 2)} кВт·ц`], ["Нарны хувь f (өнөөдөр)", nf(sf * 100, 0), "%"],
        ["Зогсонги T (G 1000, 30 °C)", nf(tstag(1000, 30), 0), "°C"], ["Хөлдөх цэг", `${fl().fz} °C (${fl().n})`]];
    },
    busy: () => run,
    snap: () => ({ Tc, Tn, t, dayN, pump, aux, frozen, pfail, run, iso, Q }),
    load(s) { if (!s) return; Tc = fin(+s.Tc, Tc); if (Array.isArray(s.Tn) && s.Tn.length === NT) Tn = s.Tn.map((v) => fin(+v, 20)); t = fin(+s.t, t); dayN = s.dayN | 0 || 1; pump = !!s.pump; aux = !!s.aux; frozen = !!s.frozen; pfail = !!s.pfail; run = !!s.run; iso = Array.isArray(s.iso) ? s.iso : []; if (s.Q) Q = Object.assign({ sol: 0, aux: 0, load: 0, loss: 0, frz: 0, short: 0 }, s.Q);
      X.act("run", { on: run, n: run ? "Түр зогсоох" : "Өдөр симуляцлах" }); X.act("pfail", { on: pfail }); setChart(); dirty = true; },
  };
  return I;
};

/* ======================= wtg — салхин турбины систем: Cp(λ, β), удирдлага, профиль, AEP ======================= */
const WT = { t15: { n: "1.5 МВт · D 77 м", P: 1500, D: 77, nmin: 9.7, nmax: 18.3 }, t20: { n: "2.0 МВт · D 90 м", P: 2000, D: 90, nmin: 8.8, nmax: 15.7 }, t35: { n: "3.45 МВт · D 126 м", P: 3450, D: 126, nmin: 5.3, nmax: 13.0 } };
const TERR = { gobi: { n: "Говь, элсэрхэг тал (z₀ 0.005 м)", z0: 0.005, a: 0.11 }, step: { n: "Тал хээр (z₀ 0.03 м)", z0: 0.03, a: 0.14 }, hill: { n: "Толгодтой, бут (z₀ 0.1 м)", z0: 0.1, a: 0.18 }, forest: { n: "Ой, хот захын (z₀ 0.5 м)", z0: 0.5, a: 0.25 } };
const WCTL = [["mppt", "Хувьсах хурд: MPPT + pitch"], ["stall", "Тогтмол хурд, stall (β = 2°)"], ["pf", "Гэмтэл: pitch гацсан (β = 0)"]];
// Хейерийн (Slootweg) Cp(λ, β) ойролцоолол — 3 иртэй хэвтээ тэнхлэгт турбин
function cpF(l, b) { if (!(l > 0.2)) return 0; const q = 1 / (l + 0.08 * b) - 0.035 / (b ** 3 + 1); if (!(q > 0)) return 0; const li = 1 / q; return Math.max(0, 0.5176 * (116 / li - 0.4 * b - 5) * Math.exp(-21 / li) + 0.0068 * l); }
const [LOPT, CPMX] = (() => { let bl = 0, bc = 0; for (let l = 2; l <= 14; l += 0.01) { const c = cpF(l, 0); if (c > bc) { bc = c; bl = l; } } return [bl, bc]; })();
const ETA_W = 0.93, SCL = 0.052;   // механик → цахилгаан (дамжуулга, генератор, хувиргагч); 3D масштаб (нэгж/м)

ME.wtg = (X) => {
  const R = rng(9137), gT = gate(5), gC = gate(4), gP = gate(8);
  let run = false, simT = 0, w = 0, beta = 0, integ = 0, nTurb = 0, vAvg = 0, gust = -1, st = "run", tripMsg = "", Pe = 0, vNow = 0, Ta = 0, Tg = 0, bins = [], chartK = "pc", dirty = true, pcCache = null, pcKey = "", ts = { v: [], p: [], b: [], n: [] }, Emwh = 0;
  const tb = () => WT[X.p.model] || WT.t20, tr = () => TERR[X.p.terr] || TERR.step, ctl = () => X.p.ctl;
  const Rr = () => tb().D / 2, Ar = () => Math.PI * Rr() ** 2, wmin = () => tb().nmin * TAU / 60, wmax = () => tb().nmax * TAU / 60, Pr = () => tb().P * 1000;
  // агаарын нягт: ОУСА-ийн даралт өндрөөр, хуурай агаар
  const rhoF = () => { const p = 101325 * (1 - 2.25577e-5 * +X.p.alt) ** 5.25588; return p / (287.05 * (+X.p.Tair + 273.15)); };
  const vLog = (h) => +X.p.V10 * Math.log(h / tr().z0) / Math.log(10 / tr().z0), vPow = (h) => +X.p.V10 * (h / 10) ** tr().a;
  const vHub = () => vLog(+X.p.hub);
  const Jr = () => 2 * 4.0 * Pr() / wmax() ** 2;       // инерцийн тогтмол H ≈ 4 с
  const Kopt = () => 0.5 * rhoF() * Math.PI * Rr() ** 5 * CPMX / LOPT ** 3;
  const wFix = () => LOPT * 7.5 / Rr();
  // тогтворжсон ажлын цэг (v, ρ): бүс 2 — MPPT (λ_опт), 2.5 — ω_max, 3 — pitch (P = P_ном)
  function stat(v, rho = rhoF(), c = ctl()) {
    const t = tb(), R0 = Rr(), A = Ar(), Pn = Pr(), o = { v, w: 0, l: 0, b: 0, cp: 0, P: 0, reg: "зогс" };
    if (v < 3 || v > 25) { o.reg = v < 3 ? "cut-in-ээс доош" : "cut-out (> 25 м/с)"; return o; }
    if (c === "stall") { const ww = wFix(), l = ww * R0 / v, cp = cpF(l, 2); return { v, w: ww, l, b: 2, cp, P: 0.5 * rho * A * v ** 3 * cp * ETA_W, reg: "stall" }; }
    let ww = clamp(LOPT * v / R0, wmin(), wmax()), l = ww * R0 / v, cp = cpF(l, 0), P = 0.5 * rho * A * v ** 3 * cp * ETA_W, b = 0, reg = ww >= wmax() - 1e-6 ? "2.5 (ω_max)" : ww <= wmin() + 1e-6 ? "1.5 (ω_min)" : "2 (MPPT)";
    if (P > Pn) {
      if (c === "pf") { return { v, w: ww, l, b: 0, cp, P: P > Pn * 1.08 ? 0 : Pn, reg: P > Pn * 1.08 ? "ХУРД ХЭТЭРСЭН → зогсоол" : "3 (pitch-гүй)" }; }
      ww = wmax(); l = ww * R0 / v; let lo = 0, hi = 45; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (0.5 * rho * A * v ** 3 * cpF(l, m) * ETA_W > Pn) lo = m; else hi = m; }
      b = (lo + hi) / 2; cp = cpF(l, b); P = Pn; reg = "3 (pitch)";
    }
    return { v, w: ww, l, b, cp, P, reg };
  }
  // P(v) хүснэгт (0…30 м/с, 0.05 алхам) — нягт/загвар/удирдлага өөрчлөгдөхөд л дахин тооцно
  let ptK = "", ptT = null, aeK = "", aeC = null;
  function pStat(v) { const key = [X.p.model, X.p.alt, X.p.Tair, X.p.ctl].join("|"); if (key !== ptK) { ptK = key; ptT = new Float64Array(601); for (let i = 0; i <= 600; i++) ptT[i] = stat(i * 0.05).P; }
    if (!(v > 0)) return 0; if (v >= 30) return 0; const u = v / 0.05, i = Math.floor(u), f = u - i; return ptT[i] + (ptT[Math.min(600, i + 1)] - ptT[i]) * f; }
  // турбулентийн нөлөө: 10 минутын дундаж чадал = ∫P(u)·N(u; v, σ = TI·v) du
  function pTI(v, ti = +X.p.TI / 100) { if (ti < 0.005) return pStat(v); const s = Math.max(0.05, ti * v); let a = 0, wsum = 0; for (let k = -12; k <= 12; k++) { const u = v + s * k / 4, g = Math.exp(-0.5 * (k / 4) ** 2); if (u <= 0) continue; a += pStat(u) * g; wsum += g; } return a / wsum; }
  function pcurve() { const key = [X.p.model, X.p.alt, X.p.Tair, X.p.TI, X.p.ctl].join("|"); if (key === pcKey) return pcCache; const S = [], Ti = []; for (let v = 0; v <= 28; v += 0.5) { S.push([v, pStat(v) / 1000]); Ti.push([v, pTI(v) / 1000]); } pcKey = key; return (pcCache = { S, Ti }); }
  function weib() { const k = +X.p.k, Vm = vHub(), c = Vm / gammaF(1 + 1 / k); return { k, c, Vm, f: (v) => (v <= 0 ? 0 : (k / c) * (v / c) ** (k - 1) * Math.exp(-((v / c) ** k))) }; }
  function aep() { pStat(1); const key = [ptK, X.p.V10, X.p.hub, X.p.terr, X.p.k, X.p.TI].join("|"); if (key === aeK && aeC) return aeC; aeK = key; return (aeC = aep0()); }
  function aep0() { const W = weib(); let E = 0, Es = 0, hrs = 0; for (let v = 0.25; v < 30; v += 0.5) { const f = W.f(v) * 0.5; E += pTI(v) * f; Es += pStat(v) * f; if (v >= 3 && v <= 25) hrs += f; } const AEP = E * 8760 * 0.97 / 1e6; return { AEP, AEPs: Es * 8760 * 0.97 / 1e6, CF: AEP / (tb().P / 1000 * 8760), W, hrs: hrs * 8760, Pd: 0.5 * rhoF() * W.c ** 3 * gammaF(1 + 3 / W.k) }; }

  /* ---------------------------- 3D ---------------------------- */
  X.add(X.box(15.8, 0.03, 7.0, "#a3b18a", { r: 0.95 }), 0, -0.025, 0);
  const tw = new T.Group(); X.add(tw, -3.0, 0, -1.0); X.tag(tw, "Цамхаг (ган, конус) — тулгуурын өндөр нь роторын төв H");
  tw.add(X.cyl(0.62, 0.62, 0.12, "#9ca3af", { seg: 24 }));
  const tower = X.cyl(0.13, 0.24, 1, "#eef2f5", { r: 0.45, seg: 20 }); tw.add(tower);
  const yawG = new T.Group(); yawG.rotation.y = -0.9; tw.add(yawG);
  const nac = new T.Group(); yawG.add(nac); const nb = X.rbox(0.42, 0.42, 1.05, 0.08, "#f8fafc", { r: 0.4 }); nb.position.set(0, -0.12, -0.25); nac.add(nb); X.tag(nb, "Гондол: гол гол, хурд нэмэгдүүлэгч, генератор (DFIG), хувиргагч, yaw ба pitch хөтлүүр");
  const cups = new T.Group(); cups.position.set(0, 0.42, -0.6); nac.add(cups); const cm = X.cyl(0.01, 0.01, 0.16, "#475569"); cm.position.y = -0.16; cups.add(cm); for (let i = 0; i < 3; i++) { const a = X.box(0.18, 0.012, 0.012, "#475569"); a.rotation.y = i * TAU / 3; a.position.y = 0; cups.add(a); const cp = X.sphere(0.03, "#111827", { seg: 8 }); cp.position.set(Math.cos(i * TAU / 3) * 0.09, 0, -Math.sin(i * TAU / 3) * 0.09); cups.add(cp); }
  const vane = X.box(0.02, 0.06, 0.16, "#475569"); vane.position.set(0.1, 0.36, -0.68); nac.add(vane);
  const spin = new T.Group(); spin.position.z = 0.36; nac.add(spin);
  const rb = rotorBlades(X, 3, 1, 0.09, "#c9d2dc"); spin.add(rb.hub); rb.pitch.forEach((pv) => { const tp = X.box(0.05, 0.14, 0.014, "#dc2626"); tp.position.set(0.012, 0.84, 0); pv.add(tp); });
  const cone = new T.Mesh(new T.SphereGeometry(0.17, 18, 12), X.mat("#e5e7eb", { r: 0.35 })); cone.scale.z = 1.4; spin.add(cone); X.tag(rb.hub, "Ротор: 3 ир, pitch өнцөг β (ир бүр өөрийн тэнхлэгээр эргэнэ)");
  // хэмжилтийн цамхаг ба өндрийн профилийн сумнууд
  const mast = new T.Group(); X.add(mast, -6.7, 0, 1.0); mast.add(X.cyl(0.035, 0.045, 150 * SCL, "#94a3b8", { m: 0.6, seg: 8 })); X.tag(mast, "Хэмжилтийн цамхаг (150 м): 10–140 м өндөрт анемометр");
  const HTS = [10, 30, 60, 100, 140], arrows = HTS.map((h) => { const g = new T.Group(); g.position.y = h * SCL; g.rotation.y = -0.9 + Math.PI; mast.add(g); const sh = X.cyl(0.025, 0.025, 1, "#2563eb", { seg: 8 }); sh.rotation.x = Math.PI / 2; g.add(sh); const hd = new T.Mesh(new T.ConeGeometry(0.07, 0.18, 10), X.mat("#2563eb")); hd.rotation.x = Math.PI / 2; g.add(hd);
    const lb = X.text(`${h} м`, { w: 0.42, size: 40, color: "#0f172a", bg: "#f8fafc" }); lb.position.set(-0.32, 0.12, 0); lb.rotation.y = 0.9 - Math.PI; g.add(lb); return { g, sh, hd }; });
  // салхины урсгал (зурвас бөөмс)
  const NW = 120, wim = new T.InstancedMesh(new T.BoxGeometry(0.035, 0.035, 1), basic(X, { c: "#0ea5e9", op: 0.32 }), NW); wim.renderOrder = 6; X.g.add(wim);
  const WP = Array.from({ length: NW }, () => ({ u: R() * 12 - 6, h: 0.3 + R() ** 1.3 * 8.5, s: R() * 14 })), qW = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -0.9), m4 = new T.Matrix4(), vp = new T.Vector3(), vs = new T.Vector3();
  const fdir = new T.Vector3(Math.sin(-0.9), 0, Math.cos(-0.9)), side = new T.Vector3(Math.cos(-0.9), 0, -Math.sin(-0.9));
  // гэр (харьцуулах хэмжээ), дэд станц, SCADA
  const ger = new T.Group(); X.add(ger, 1.4, 0, 2.5); ger.add(X.lathe([[0.001, 0.42], [0.36, 0.3], [0.36, 0], [0.001, 0]], "#f5f5f4", { seg: 24 })); const door = X.box(0.12, 0.2, 0.02, "#ea580c"); door.position.set(0, 0, 0.36); ger.add(door); X.tag(ger, "Гэр (≈ 6 м) — хэмжээ харьцуулах");
  const sub = cabinet(X, 1.0, 0.9, 0.7, "#cbd5e1"); X.add(sub, 0.4, 0, -2.4); X.tag(sub, "Хайрцагт дэд станц 0.69/35 кВ");
  X.g.add(X.tube([[-3.0, 0.06, -1.0], [-1.4, 0.03, -2.0], [-0.1, 0.06, -2.4]], 0.035, "#111827", { seg: 20 })); const cp_ = pulses(X, [[-3.0, 0.08, -1.0], [-1.4, 0.05, -2.0], [-0.1, 0.08, -2.4]], 10, 0.05, "#fde047"); X.g.add(cp_.mesh);
  const hm = hmi(X, 4.2, 2.6, 5.2, -1.8, -0.25); X.tag(hm.scr.mesh, "SCADA: салхи, чадал, pitch, эргэлт, Cp–λ ажлын цэг");
  const lblT = X.label("", [-3.0, 7.5, -1.0]); const stL = lamp(X, "#22c55e", 0.08); stL.g.position.set(-3.0, 0.6, -0.76); X.g.add(stL.g);
  shadow(tw); shadow(ger); shadow(sub);

  function layout() { const H = +X.p.hub * SCL; tower.scale.y = H - 0.25; yawG.position.y = H; rb.hub.scale.setScalar(Rr() * SCL); cone.scale.set(Rr() * SCL / 2, Rr() * SCL / 2, Rr() * SCL * 0.7); nac.scale.setScalar(clamp(tb().P / 2000, 0.8, 1.3));
    HTS.forEach((h, i) => { const v = vLog(h), L = v * 0.16; arrows[i].sh.scale.y = L; arrows[i].sh.position.z = L / 2; arrows[i].hd.position.z = L + 0.09; }); }
  function setChart() {
    if (chartK === "cp") { X.chartCfg({ x: "λ = ωR/v", y: "C_p", type: "line", series: [0, 2, 5, 10, 15, 20].map((b, i) => ({ n: `β ${b}°`, c: ["#2563eb", "#16a34a", "#f59e0b", "#e11d48", "#7c3aed", "#64748b"][i] })).concat([{ n: "Ажлын цэг", c: "#111827", type: "scatter" }]), xr: [0, 14], yr: [0, 0.6], lines: [{ y: 16 / 27, n: "Бецийн хязгаар 0.593", c: "#dc2626" }] });
      [0, 2, 5, 10, 15, 20].forEach((b, i) => { const p = []; for (let l = 0.5; l <= 14; l += 0.25) p.push([l, cpF(l, b)]); X.plotSet(i, p); }); return; }
    if (chartK === "ts") { X.chartCfg({ x: "t, с", y: "v м/с · P×0.01 кВт · β° · n rpm", type: "line", series: [{ n: "v, м/с", c: "#0891b2" }, { n: "P/100, кВт", c: "#16a34a" }, { n: "β, °", c: "#e11d48" }, { n: "n, rpm", c: "#7c3aed" }], xr: null, yr: [0, 40], lines: [] }); return; }
    if (chartK === "prof") { const pw = [], lg = []; for (let h = 5; h <= 200; h += 5) { pw.push([vPow(h), h]); lg.push([vLog(h), h]); }
      X.chartCfg({ x: "v, м/с", y: "Өндөр, м", type: "line", series: [{ n: `Зэрэгт (α ${tr().a})`, c: "#2563eb" }, { n: `Логарифм (z₀ ${tr().z0} м)`, c: "#e11d48" }], xr: null, yr: [0, 200], lines: [{ y: +X.p.hub, n: "H_төв", c: "#64748b" }] }); X.plotSet(0, pw); X.plotSet(1, lg); return; }
    const pc = pcurve(), W = weib(), fmax = Math.max(...pc.S.map((p) => W.f(p[0])), 1e-6);
    X.chartCfg({ x: "v_төв, м/с", y: "P, МВт", type: "line", series: [{ n: "Тогтворжсон", c: "#2563eb" }, { n: `TI ${X.p.TI} %`, c: "#16a34a" }, { n: "Вейбулл f(v) (масштаб)", c: "#f59e0b" }, { n: "Bin (хэмжсэн)", c: "#e11d48", type: "scatter" }], xr: [0, 28], yr: [0, tb().P / 1000 * 1.25], lines: [{ x: W.Vm, n: "v̄", c: "#94a3b8" }] });
    X.plotSet(0, pc.S.map(([v, p]) => [v, p / 1000])); X.plotSet(1, pc.Ti.map(([v, p]) => [v, p / 1000])); X.plotSet(2, pc.S.map(([v]) => [v, W.f(v) / fmax * tb().P / 1000 * 0.9])); X.plotSet(3, bins.slice());
  }
  function rec(tag) { const o = run ? { v: vNow, w, l: w * Rr() / Math.max(0.1, vNow), b: beta, cp: cpF(w * Rr() / Math.max(0.1, vNow), beta), P: Pe, reg: st } : stat(vHub());
    X.row([tag || (run ? `t = ${nf(simT, 0)} с` : "Тогтворжсон"), nf(o.v, 2), nf(rhoF(), 3), nf(o.l, 2), nf(o.b, 1), nf(o.w * 60 / TAU, 1), nf(o.cp, 3), nf(o.P / 1000, 0), String(o.reg || "")]); }
  function trip(msg) { st = "estop"; tripMsg = msg; X.note(msg, true); rec("АВАРИЙН ЗОГСООЛ"); }
  // динамик: ротор J·dω/dt = T_aero − T_ген; PI pitch; турбулент (1-р эрэмбийн шүүлтүүр)
  function stepDyn(dt) {
    simT += dt; const tau = 6; nTurb += -nTurb / tau * dt + Math.sqrt(2 * dt / tau) * R.g();
    let g = 0; if (gust >= 0) { gust += dt; const Tg_ = 10.5, Vg = clamp(0.35 * vHub() + 3, 4, 9); g = gust < Tg_ ? -0.37 * Vg * Math.sin(3 * Math.PI * gust / Tg_) * (1 - Math.cos(TAU * gust / Tg_)) : 0; if (gust >= Tg_) gust = -1; }
    vNow = Math.max(0, vHub() * (1 + +X.p.TI / 100 * nTurb) + g); vAvg += (vNow - vAvg) * dt / 10;
    const rho = rhoF(), Rm = Rr(), A = Ar(), J = Jr(), wM = wmax(), Pn = Pr(), c = ctl();
    if (st === "run" && vAvg > 25) { st = "cutout"; X.note(`Cut-out: 10 с дундаж ${nf(vAvg, 1)} м/с > 25 м/с — ирийг далбаа (β 90°) руу эргүүлж зогсооно.`); rec("CUT-OUT"); }
    if (st === "cutout" && vAvg < 20) { st = "run"; X.note("Салхи 20 м/с-ээс буурав — дахин асаана."); }
    const l = w * Rm / Math.max(0.3, vNow), cp = cpF(l, beta), Pa = 0.5 * rho * A * vNow ** 3 * cp; Ta = Pa / Math.max(w, 0.05);
    if (st !== "run") { beta = Math.min(90, beta + 7 * dt); Tg = w > 0.02 ? Math.min(Pn / ETA_W / Math.max(w, 0.2), 0.3 * Pn / Math.max(w, 0.2)) : 0; }
    else if (c === "stall") { const wf = wFix(); beta = 2; if (vNow > 3 || w > 0.5 * wf) { Tg = Ta + (w - wf) * J * 4; } else Tg = 0; }   // асинхрон генератор: хурдыг сүлжээ барина
    else {
      const T2 = Kopt() * w * w, Tr = Pn / ETA_W / Math.max(w, 0.05);
      Tg = w < wmin() ? T2 * (w / wmin()) ** 4 : w > 0.95 * wM ? Math.min(Tr, T2 + (w - 0.95 * wM) / (0.05 * wM) * Math.max(0, Tr - T2)) : Math.min(T2, Tr);
      if (vNow < 3 && w < wmin()) Tg = 0;
      if (c === "pf") beta = 0;
      else { const e = w - wM; integ = clamp(integ + e * dt, -0.02, 3); const cmd = clamp(30 * e + 14 * integ, 0, 45); beta += clamp(cmd - beta, -8 * dt, 8 * dt); if (beta < 0.01 && e < 0) integ = Math.max(integ, 0); }
      if (w > 1.2 * wM) trip(`Хурд хэтэрлээ: n = ${nf(w * 60 / TAU, 1)} rpm > 1.2·n_max. Аварийн зогсоол (ирийг далбаа руу + механик тоормос). ${c === "pf" ? "Шалтгаан — pitch хөтлүүр гацсан." : ""}`);
    }
    w = Math.max(0, w + (Ta - Tg) * dt / J); Pe = Math.max(0, Tg * w * ETA_W); if (st !== "run" && c !== "stall") Pe = Math.min(Pe, 0.3 * Pn);
    Emwh += Pe * dt / 3.6e9;
  }
  function drawHMI() {
    const o = run ? { v: vNow, w, b: beta, P: Pe } : stat(vHub()), l = o.w * Rr() / Math.max(0.3, o.v), cp = cpF(l, o.b);
    hm.scr.set((g, W, H) => {
      txt(g, `ТУРБИН ${tb().n} · ${run ? (st === "run" ? "АЖИЛЛАЖ БАЙНА" : st === "cutout" ? "CUT-OUT" : "АВАРИЙН ЗОГСООЛ") : "ТОГТВОРЖСОН ГОРИМ"}`, 22, 28, { f: F(24, 800), c: st === "estop" ? "#f87171" : "#e2e8f0" });
      gplot(g, 6, 52, 600, 330, [{ pts: ts.v, c: "#22d3ee", w: 2.5 }, { pts: ts.p, c: "#4ade80", w: 3 }, { pts: ts.b, c: "#fb7185", w: 2.5 }, { pts: ts.n, c: "#a78bfa", w: 2.5 }], { dark: true, fs: 16, yr: [0, 40], xl: "t, с  (v м/с · P/100 кВт · β° · n rpm)" });
      const cps = []; for (let x = 0.5; x <= 14; x += 0.25) cps.push([x, cpF(x, 0)]); const cpb = []; if (o.b > 0.5) for (let x = 0.5; x <= 14; x += 0.25) cpb.push([x, cpF(x, o.b)]);
      gplot(g, 610, 52, 410, 330, [{ pts: cps, c: "#60a5fa", w: 3 }, { pts: cpb, c: "#fb7185", w: 2.5, dash: [8, 6] }], { dark: true, fs: 16, xr: [0, 14], yr: [0, 0.6], xl: "λ", yl: "Cp", lines: [{ y: 16 / 27, c: "#f87171" }],
        over: (sx, sy) => { g.fillStyle = "#facc15"; g.beginPath(); g.arc(sx(clamp(l, 0, 14)), sy(cp), 9, 0, TAU); g.fill(); } });
      const L = [[`v ${nf(o.v, 1)} м/с`, "#22d3ee"], [`P ${nf(o.P / 1000, 0)} кВт`, "#4ade80"], [`β ${nf(o.b, 1)}°`, "#fb7185"], [`n ${nf(o.w * 60 / TAU, 1)} rpm`, "#a78bfa"], [`λ ${nf(l, 2)}  Cp ${nf(cp, 3)}`, "#facc15"], [`ρ ${nf(rhoF(), 3)} кг/м³`, "#e2e8f0"]];
      L.forEach(([s, c], i) => txt(g, s, 24 + (i % 3) * 330, 420 + Math.floor(i / 3) * 44, { f: FM(27), c }));
      const a = aep(); txt(g, `AEP ≈ ${nf(a.AEP, 0)} МВт·ц/жил · CF ${nf(a.CF * 100, 1)} % · v̄_төв ${nf(a.W.Vm, 2)} м/с (k ${a.W.k}, c ${nf(a.W.c, 2)})`, 24, 520, { f: F(21, 700), c: "#cbd5e1" });
      if (run) txt(g, `Үйлдвэрлэсэн ${nf(Emwh * 1000, 1)} кВт·ц · t ${nf(simT, 0)} с`, 24, 560, { f: F(20, 700), c: "#94a3b8" });
    });
    setL(lblT, `${nf(o.v, 1)} м/с · ${nf(o.P / 1000, 0)} кВт · β ${nf(o.b, 1)}° · ${nf(o.w * 60 / TAU, 1)} rpm`);
  }

  const I = {
    title: "Салхин турбины систем: Cp(λ, β), чадлын муруй, MPPT ба pitch удирдлага, өндрийн профиль, Вейбулл → AEP, CF, турбулент",
    goal: "Хэвтээ тэнхлэгт 3 иртэй турбины <b>Cp(λ, β)</b> гадаргуугаас чадлын муруйг (cut-in, нэрлэсэн, cut-out) гаргаж бүс 2 (<b>MPPT</b>: T = k·ω²) ба бүс 3 (<b>pitch PI</b>)-ын удирдлагыг динамик загвараар ажиглах; өндрийн <b>салхины профиль</b> (зэрэгт ба логарифм хууль), өндөрлөг газрын <b>агаарын нягт</b>-ын нөлөөг тооцоолох; <b>Вейбулл (k, c)</b> тархалтаар жилийн гарц (AEP), чадлын коэффициент (CF)-ийг тодорхойлох; <b>турбулент</b> чадлын муруйг хэрхэн өөрчлөхийг IEC 61400-12-ийн bin аргаар шалгах; pitch-ийн гэмтэл, шуурга (EOG)-ын үед хамгаалалтыг турших. (Салхин хоолойн загвар туршилт — «Салхин турбин» табад.)",
    kit: ["Салхин турбин: 1.5 / 2.0 / 3.45 МВт, хувьсах хурдтай DFIG, pitch хөтлүүр", "Хэмжилтийн цамхаг 10–140 м (аяга анемометр, салхины заагч, термометр, барометр)", "Гондолын анемометр, SCADA (10 минутын дундаж)", "Чадлын анализатор (0.69 кВ)", "Вейбуллын анализ, IEC 61400-12-1 bin арга"],
    theory: "<p><b>Салхины чадал:</b> P = ½·ρ·A·v³·C<sub>p</sub>(λ, β)·η, λ = ω·R/v; Бецийн хязгаар C<sub>p</sub> ≤ 16/27 = 0.593. Энд: C<sub>p</sub> = 0.5176·(116/λ<sub>i</sub> − 0.4β − 5)·e<sup>−21/λ<sub>i</sub></sup> + 0.0068λ, 1/λ<sub>i</sub> = 1/(λ + 0.08β) − 0.035/(β³ + 1) → C<sub>p,max</sub> = " + nf(CPMX, 3) + " (λ<sub>опт</sub> = " + nf(LOPT, 2) + ").</p>" +
      "<p><b>Удирдлага:</b> бүс 2 — генераторын момент T<sub>g</sub> = k<sub>опт</sub>·ω², k<sub>опт</sub> = ½ρπR⁵C<sub>p,max</sub>/λ<sub>опт</sub>³ (λ-г оновчтойд барина); бүс 2.5 — ω = ω<sub>max</sub>; бүс 3 — T<sub>g</sub> = P<sub>ном</sub>/ω, PI pitch: β = K<sub>p</sub>·e + K<sub>i</sub>·∫e (e = ω − ω<sub>max</sub>, 8°/с хязгаар). Тогтмол хурдны stall турбин — C<sub>p</sub> бага λ-д өөрөө буурч чадлыг хязгаарлана. Динамик: J·dω/dt = T<sub>aero</sub> − T<sub>g</sub>.</p>" +
      "<p><b>Профиль:</b> v(h) = v<sub>ref</sub>·(h/h<sub>ref</sub>)<sup>α</sup> эсвэл v(h) = v<sub>ref</sub>·ln(h/z<sub>0</sub>)/ln(h<sub>ref</sub>/z<sub>0</sub>). <b>Агаарын нягт:</b> ρ = p/(R<sub>d</sub>·T), p = 101325·(1 − 2.256·10<sup>−5</sup>·z)<sup>5.256</sup> — 1500 м өндөрт ≈ 1.05 кг/м³ (−14 %); өвлийн −25 °C-т +18 %.</p>" +
      "<p><b>Вейбулл:</b> f(v) = (k/c)·(v/c)<sup>k−1</sup>·e<sup>−(v/c)<sup>k</sup></sup>, v̄ = c·Γ(1 + 1/k); P<sub>нягт</sub> = ½ρc³Γ(1 + 3/k). AEP = 8760·Σ P(v<sub>i</sub>)·f(v<sub>i</sub>)·Δv·ашиглалт(0.97); CF = AEP/(8760·P<sub>ном</sub>). <b>Турбулент</b> TI = σ<sub>v</sub>/v̄: P̄(v) = ∫P(u)·N(u; v, σ)du — нэрлэсэн хурдны орчимд чадлыг бууруулж, cut-in орчимд нэмнэ; ядаргааны ачаалал өснө. IEC 61400-12-1: салхийг ρ<sub>0</sub> = 1.225-д хөрвүүлнэ: v<sub>n</sub> = v·(ρ/ρ<sub>0</sub>)<sup>1/3</sup>, 0.5 м/с-ийн bin.</p>",
    safety: "Турбин ажиллаж байхад цамхагт авирахгүй (тоормос + роторын түгжээ, LOTO). Ир мөстөх үед мөс шидэгдэх аюултай бүс (≈ 1.5·(H + D)). Аянга, 25 м/с-ээс дээш салхинд гондолд ажиллахыг хориглоно. Хүчдэл 0.69/35 кВ — дэд станцад зөвхөн эрхтэй хүн.",
    steps: ["Cp–λ гадаргууг харж λ_опт, Cp_max-ийг тодорхойлох; β-ийн нөлөөг дүгнэх", "Газар нутаг ба тулгуурын өндрийг өөрчилж салхины профайлыг харьцуулах", "Өндөр ба температураас агаарын нягтыг тооцоолж чадлын муруйд нөлөөг үнэлэх", "Динамик загварыг ажиллуулж бүс 2 (MPPT) ба бүс 3 (pitch)-ын шилжилтийг ажиглах", "Шуурга (EOG) ба pitch-ийн гэмтлийг оруулж хамгаалалтыг шалгах", "Вейбулл k, c-ээр AEP, CF тооцоолох; хоёр загварыг харьцуулах", "IEC bin аргаар турбулентийн нөлөөг хэмжих"],
    params: [
      { k: "model", n: "Турбины загвар", opts: Object.entries(WT).map(([k, v]) => [k, v.n]), v: "t20" },
      { k: "V10", n: "Дундаж салхи 10 м-т", u: "м/с", min: 2, max: 12, step: 0.1, v: 5.8 },
      { k: "hub", n: "Роторын төвийн өндөр H", u: "м", min: 50, max: 140, step: 5, v: 90 },
      { k: "terr", n: "Газрын гадаргуу", opts: Object.entries(TERR).map(([k, v]) => [k, v.n]), v: "step" },
      { k: "k", n: "Вейбуллын хэлбэр k", min: 1.2, max: 3.5, step: 0.1, v: 2.0 },
      { k: "TI", n: "Турбулентийн эрчим TI", u: "%", min: 0, max: 25, step: 1, v: 12 },
      { k: "alt", n: "Газрын өндөр (д.т.д)", u: "м", min: 0, max: 2500, step: 50, v: 1500 },
      { k: "Tair", n: "Агаарын температур", u: "°C", min: -35, max: 35, step: 1, v: 0 },
      { k: "ctl", n: "Удирдлага / гэмтэл", opts: WCTL, v: "mppt" },
    ],
    actions: [{ k: "run", n: "Динамик загвар", icon: "play", pri: true }, { k: "gust", n: "Шуурга (EOG)", icon: "zap" }, { k: "bins", n: "Bin арга (IEC 61400-12)", icon: "search" }, { k: "aep", n: "AEP тооцох", icon: "check" }, { k: "cp", n: "Cp–λ / профиль", icon: "search" }, { k: "rst", n: "Аварийг сэргээх", icon: "reset" }],
    chart: { x: "v, м/с", y: "P, МВт", type: "line", series: [{ n: "P" }] },
    cols: ["Горим", "v_төв, м/с", "ρ, кг/м³", "λ", "β, °", "n, rpm", "Cp", "P, кВт", "Бүс / тайлбар"],
    view: { pos: [-0.2, 5.6, 12.6], target: [-1.6, 3.4, -0.8] },
    reset() { run = false; simT = 0; st = "run"; beta = 0; integ = 0; nTurb = 0; gust = -1; bins = []; Emwh = 0; const o = stat(vHub()); w = o.w || 0.3 * wmin(); vAvg = vHub(); beta = o.b; Object.keys(ts).forEach((k) => (ts[k] = [])); chartK = "pc";
      X.act("run", { on: false, n: "Динамик загвар" }); X.result(null); setChart(); layout(); dirty = true; },
    onParam(k) {
      if (k === "hub" || k === "terr" || k === "V10") { layout(); if (k !== "V10") X.step(1); if (chartK === "pc" || chartK === "prof") setChart(); }
      if (k === "alt" || k === "Tair") { X.step(2); X.note(`ρ = ${nf(rhoF(), 3)} кг/м³ (далайн түвшний 1.225-аас ${nf((rhoF() / 1.225 - 1) * 100, 1)} %) → ижил салхинд чадал ижил хувиар өөрчлөгдөнө.`); }
      if (k === "model") { layout(); const o = stat(vHub()); if (!run) w = o.w; }
      if (k === "ctl" && X.p.ctl === "pf") X.note("Гэмтэл: pitch хөтлүүр гацсан (β = 0). Нэрлэсэн чадлаас дээш салхинд ротор хурдасч хамгаалалт ажиллана.", true);
      if (k === "TI") bins = [];
      if (chartK === "pc" || chartK === "prof" || chartK === "cp") setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { on: run, n: run ? "Зогсоох" : "Динамик загвар" }); if (run) { chartK = "ts"; setChart(); X.step(3); } else { chartK = "pc"; setChart(); } }
      else if (k === "gust") { if (!run) { run = true; X.act("run", { on: true, n: "Зогсоох" }); chartK = "ts"; setChart(); } gust = 0; X.note(`IEC 61400-1 EOG: 10.5 с-ийн шуурга, хэлбэлзэл ≈ ${nf(clamp(0.35 * vHub() + 3, 4, 9), 1)} м/с — pitch удирдлага хурдыг хэрхэн барьж буйг ажигла.`); X.step(4); }
      else if (k === "bins") {
        const W = weib(), rho = rhoF(), B = new Map(); for (let i = 0; i < 700; i++) { const v = W.c * (-Math.log(1 - R() * 0.999)) ** (1 / W.k); if (v > 27) continue; const p = pTI(v) * (1 + 0.025 * R.g()), vn = v * (rho / 1.225) ** (1 / 3), b = Math.round(vn * 2) / 2; const a = B.get(b) || [0, 0, 0]; a[0] += vn; a[1] += p; a[2]++; B.set(b, a); }
        bins = [...B.entries()].filter(([, a]) => a[2] >= 3).sort((a, b) => a[0] - b[0]).map(([, a]) => [a[0] / a[2], a[1] / a[2] / 1e6]);
        chartK = "pc"; setChart(); X.row([`Bin арга (${bins.length} bin, TI ${X.p.TI} %)`, nf(W.Vm, 2), nf(rho, 3), "—", "—", "—", "—", "—", "v_n = v(ρ/1.225)^⅓"]);
        X.note(`700 ширхэг 10 минутын бичлэгийг 0.5 м/с bin-д хуваав (≥ 3 бичлэгтэй bin). Нягтын хөрвүүлэлттэй тул хэмжсэн муруй баталгаат (ρ₀ = 1.225) муруйтай харьцуулагдана; TI ${X.p.TI} % нэрлэсэн хурдны «өвдөг»-ийг тэгшилнэ.`); X.step(6); }
      else if (k === "aep") { const a = aep(); chartK = "pc"; setChart();
        X.result(`<b>AEP</b> (${tb().n}, H ${X.p.hub} м, ${tr().n}): v̄<sub>төв</sub> = ${nf(a.W.Vm, 2)} м/с (10 м-т ${X.p.V10}), Вейбулл k = ${a.W.k}, c = ${nf(a.W.c, 2)} м/с, ρ = ${nf(rhoF(), 3)} кг/м³, чадлын нягт ${nf(a.Pd, 0)} Вт/м².<br>
          AEP = <b>${nf(a.AEP, 0)} МВт·ц/жил</b> (турбулентгүй ${nf(a.AEPs, 0)}), CF = <b>${nf(a.CF * 100, 1)} %</b>, ажиллах цаг ${nf(a.hrs, 0)} ц/жил (ашиглалт 97 %). ${a.CF < 0.25 ? "CF бага — өндөр тулгуур эсвэл том ротор сонго." : a.CF > 0.4 ? "Маш сайн талбай." : ""}`);
        X.row([`AEP: ${nf(a.AEP, 0)} МВт·ц, CF ${nf(a.CF * 100, 1)} %`, nf(a.W.Vm, 2), nf(rhoF(), 3), "—", "—", "—", "—", nf(a.AEP / 8.76, 0), `k ${a.W.k} · H ${X.p.hub} м`]); X.step(5); }
      else if (k === "cp") { chartK = chartK === "cp" ? "prof" : "cp"; setChart(); X.step(chartK === "cp" ? 0 : 1); }
      else if (k === "rst") { if (st === "estop") { st = "run"; beta = 0; integ = 0; X.note("Аварийн зогсоолыг сэргээв (шалтгааныг арилгасан эсэхийг шалга)."); } else X.note("Турбин хэвийн."); }
      dirty = true;
    },
    tick(dt) {
      if (run) { const n = Math.max(1, Math.ceil(dt / 0.02)); for (let i = 0; i < n; i++) stepDyn(dt / n);
        if (gP(dt)) { const ad = (k, y) => { ts[k].push([simT, y]); if (ts[k].length > 240) ts[k].shift(); }; ad("v", vNow); ad("p", Pe / 1e5); ad("b", beta); ad("n", w * 60 / TAU);
          if (chartK === "ts") { X.plot(0, simT, vNow); X.plot(1, simT, Pe / 1e5); X.plot(2, simT, beta); X.plot(3, simT, w * 60 / TAU); } }
        if (Math.floor(simT / 5) !== Math.floor((simT - dt) / 5)) rec(); dirty = true;
      } else { const o = stat(vHub()); w += ((o.w || 0) - w) * Math.min(1, dt * 0.8); beta += (o.b - beta) * Math.min(1, dt * 2); vNow = vHub(); Pe = o.P; }
      spin.rotation.z -= w * dt * 0.9; rb.pitch.forEach((p) => (p.rotation.y = -beta * DEG)); cups.rotation.y += dt * vNow * 1.4;
      const Vh = vHub(); for (let i = 0; i < NW; i++) { const p = WP[i], vh = vLog(Math.max(2, p.h / SCL)) * (run ? vNow / Math.max(0.5, Vh) : 1); p.s += dt * vh * 0.28; if (p.s > 14) { p.s -= 14; p.u = R() * 12 - 6; }
        vp.set(-3.0, p.h, -1.0).addScaledVector(side, p.u).addScaledVector(fdir, 7 - p.s); vs.set(1, 1, 0.2 + vh * 0.05); m4.compose(vp, qW, vs); wim.setMatrixAt(i, m4); } wim.instanceMatrix.needsUpdate = true;
      cp_.set(Pe > 1000, 0.3 + Pe / Pr()); cp_.tick(dt); stL.set(true, st === "estop" ? "#ef4444" : st === "cutout" ? "#f59e0b" : Pe > 1000 ? "#22c55e" : "#64748b");
      if (gT(dt) || (dirty && gC(dt))) { dirty = false; drawHMI(); }
    },
    read() {
      const o = run ? { v: vNow, w, b: beta, P: Pe, reg: st === "run" ? (beta > 0.5 ? "3 (pitch)" : w >= wmax() * 0.98 ? "2.5" : "2 (MPPT)") : st } : stat(vHub()), l = o.w * Rr() / Math.max(0.3, o.v), cp = cpF(l, o.b), a = aep();
      return [["v_төв (H " + X.p.hub + " м)", `${nf(o.v, 2)} м/с${run ? ` · 10 с дундаж ${nf(vAvg, 1)}` : ""}`], ["ρ агаар", nf(rhoF(), 3), "кг/м³"], ["λ · Cp", `${nf(l, 2)} · ${nf(cp, 3)} (max ${nf(CPMX, 3)})`],
        ["β pitch", nf(o.b, 1), "°"], ["n ротор", `${nf(o.w * 60 / TAU, 1)} rpm (${tb().nmin}–${tb().nmax})`], ["P_цахилгаан", nf(o.P / 1000, 0), "кВт"], ["Бүс", String(o.reg)],
        ["P_салхи = ½ρAv³", nf(0.5 * rhoF() * Ar() * o.v ** 3 / 1000, 0), "кВт"], ["v_10 → v_H (зэрэгт / лог)", `${X.p.V10} → ${nf(vPow(+X.p.hub), 2)} / ${nf(vLog(+X.p.hub), 2)} м/с`],
        ["Вейбулл c · v̄", `${nf(a.W.c, 2)} · ${nf(a.W.Vm, 2)} м/с`], ["AEP · CF", `${nf(a.AEP, 0)} МВт·ц · ${nf(a.CF * 100, 1)} %`], ["Чадлын нягт", nf(a.Pd, 0), "Вт/м²"]].concat(run ? [["Үйлдвэрлэсэн", nf(Emwh * 1000, 1), "кВт·ц"]] : []);
    },
    busy: () => run,
    snap: () => ({ run, simT, w, beta, st, bins, chartK }),
    load(s) { if (!s) return; run = !!s.run; simT = fin(+s.simT, 0); w = fin(+s.w, w); beta = fin(+s.beta, 0); st = ["run", "cutout", "estop"].includes(s.st) ? s.st : "run"; bins = Array.isArray(s.bins) ? s.bins : []; chartK = ["pc", "cp", "ts", "prof"].includes(s.chartK) ? s.chartK : "pc";
      X.act("run", { on: run, n: run ? "Зогсоох" : "Динамик загвар" }); setChart(); layout(); dirty = true; },
  };
  return I;
};

/* ======================= hpp — усан цахилгаан станц: гидравлик, турбины сонголт, регулятор, усан сан ======================= */
// η_т(Q/Q_d) — ердийн муруй (ESHA, Paish); nq(H) — статистик хувийн хурд (de Siervo & de Leva-гаас, метр систем)
const TURB = {
  pelton: { n: "Пелтон (идэвхт)", tb: [[0.04, 0], [0.1, 0.79], [0.2, 0.87], [0.3, 0.895], [0.4, 0.905], [0.6, 0.912], [0.8, 0.91], [1, 0.9], [1.15, 0.88]], H: [100, 1800], qnl: 0.03, nq: (H) => 24.4 / H ** 0.243 },
  francis: { n: "Фрэнсис (урвалын)", tb: [[0.1, 0], [0.2, 0.4], [0.3, 0.6], [0.4, 0.74], [0.5, 0.82], [0.6, 0.88], [0.7, 0.92], [0.8, 0.94], [0.9, 0.935], [1, 0.92], [1.15, 0.88]], H: [15, 700], qnl: 0.12, nq: (H) => 991 / H ** 0.625 },
  kaplan: { n: "Каплан (давхар тохируулга)", tb: [[0.08, 0], [0.15, 0.7], [0.2, 0.78], [0.3, 0.86], [0.4, 0.9], [0.5, 0.915], [0.6, 0.925], [0.7, 0.93], [0.8, 0.93], [0.9, 0.925], [1, 0.91], [1.15, 0.88]], H: [2, 70], qnl: 0.08, nq: (H) => 652 / H ** 0.486 },
  prop: { n: "Пропеллер (тогтмол ир)", tb: [[0.25, 0], [0.3, 0.2], [0.4, 0.42], [0.5, 0.6], [0.6, 0.74], [0.7, 0.84], [0.8, 0.9], [0.9, 0.92], [1, 0.9], [1.15, 0.82]], H: [2, 40], qnl: 0.25, nq: (H) => 652 / H ** 0.486 },
};
// хэрэглээний бүс (Q м³/с, H м) — ойролцоо хүрээ
const TENV = { pelton: [[0.02, 60], [0.02, 1800], [10, 1800], [60, 600], [30, 150], [3, 60], [0.02, 60]], francis: [[0.3, 10], [0.3, 300], [5, 700], [50, 700], [800, 250], [800, 20], [100, 10], [0.3, 10]], kaplan: [[1, 2], [1, 20], [10, 60], [100, 70], [1000, 40], [1000, 5], [100, 2], [1, 2]] };
const SITE_Z = 1300, HATM = 10.33 * (1 - 2.2558e-5 * SITE_Z) ** 5.2559;

ME.hpp = (X) => {
  const R = rng(5150), gT = gate(5), gC = gate(4), gP = gate(8);
  let run = false, st = null, chartK = "eta", dirty = true, day = null, simT = 0, ts = { f: [], p: [], g: [], h: [] }, peak = { w: 0, h: 0, wl: 0 }, alarm = "";
  const Qd = () => +X.p.Qd, Hg = () => +X.p.Hg, x0 = () => +X.p.load / 100;
  const tKey = () => { if (X.p.turb !== "auto") return X.p.turb; const H = Hg(), Q = Qd(); return H >= 250 || (H >= 150 && Q < 4) ? "pelton" : H >= 25 ? "francis" : "kaplan"; };
  const turb = () => TURB[tKey()];
  function hyd(Q, H = Hg()) { const D = +X.p.D, A = Math.PI * D * D / 4, V = Q / A, Re = V * D / 1.1e-6, eps = 0.1e-3, f = Re < 2300 ? 64 / Math.max(Re, 1) : 0.25 / Math.log10(eps / (3.7 * D) + 5.74 / Re ** 0.9) ** 2;
    const hf = f * +X.p.L / D * V * V / 19.62, hm = 1.0 * V * V / 19.62; return { V, Re, f, hf, hm, Hn: H - hf - hm }; }
  function suit(k = tKey(), H = Hg()) { const r = TURB[k].H; return H >= r[0] && H <= r[1] ? 1 : H >= r[0] * 0.6 && H <= r[1] * 1.4 ? 0.9 : 0.7; }
  function plant(x, H = Hg(), k = tKey()) { const Q = Qd() * x, h = hyd(Q, H), et = interp(TURB[k].tb, x) * suit(k, H), eg = 0.975 - 0.03 * (1 - Math.min(x, 1)) ** 2;
    return Object.assign(h, { x, Q, et, eg, P: 1000 * 9.81 * Q * Math.max(0, h.Hn) * et * eg / 1e6, Ph: 1000 * 9.81 * Q * H / 1e6 }); }
  // хувийн хурд, синхрон хурд, роторын диаметр, Тома σ, соролтын өндөр
  function speed() {
    const k = tKey(), tt = TURB[k], H = Math.max(1, hyd(Qd()).Hn), Q = Qd(); let z = 1;
    if (k === "pelton") { const nq1 = tt.nq(H); for (z = 1; z < 6; z++) if (nq1 * H ** 0.75 / Math.sqrt(Q / z) >= 375) break; }
    const nT = tt.nq(H) * H ** 0.75 / Math.sqrt(Q / z), p = Math.max(1, Math.round(3000 / nT)), n = 3000 / p, nq = n * Math.sqrt(Q / z) / H ** 0.75;
    const nqe = nq / 333; let Dr = 0, sg = 0;
    if (k === "pelton") Dr = 38.9 * Math.sqrt(H) / n; else if (k === "francis") { Dr = 84.5 * (0.31 + 2.488 * nqe) * Math.sqrt(H) / n; sg = 7.54e-5 * nq ** 1.41; } else { Dr = 84.5 * (0.79 + 1.602 * nqe) * Math.sqrt(H) / n; sg = 6.4e-5 * nq ** 1.46; }
    const Hs = k === "pelton" ? null : HATM - 0.24 - sg * H;
    return { k, z, p, n, nq, nqT: tt.nq(H), Dr, sg, Hs, H };
  }
  const Tw = () => { const h = hyd(Qd()); return (X.p.surge ? 0.15 : 1) * +X.p.L * h.V / (9.81 * Hg()); };
  const fpL = () => { const h = hyd(Qd()); return clamp((h.hf + h.hm) / Hg(), 0, 0.6); };
  // динамик (нэгж хэмжээ): q̇ = (1 − h − f_p·q²)/T_w, h = (q/G)², P_m = A_t·h·(q − q_nl); 2H·ω̇ = (P_m − P_e)/(1+ω) − D·ω
  function dynInit() {
    const fp = fpL(), qnl = turb().qnl, At = 1 / (1 - qnl), G = clamp(x0(), 0.05, 1), q = G / Math.sqrt(1 + fp * G * G);
    const qf = 1 / Math.sqrt(1 + fp), Pf = At * qf * qf * (qf - qnl), Pm = At * (q / G) ** 2 * (q - qnl);
    st = { G, q, w: 0, I: 0, Gset: G, Pl: Pm, Pm, Pf, fp, qnl, At, h: (q / G) ** 2, h0: (q / G) ** 2, isl: X.p.mode === "isl", wg: 0, defl: 0, trip: false };
    peak = { w: 0, h: st.h, wl: 0 }; simT = 0; Object.keys(ts).forEach((k) => (ts[k] = []));
  }
  function stepDyn(dt) {
    const s = st, Twv = Math.max(0.05, Tw()), Hm = 3.5, Dd = 0.5, Rd = +X.p.droop / 100, Kp = +X.p.Kp, Ki = Kp / Math.max(1, 4 * Twv);
    const fe = s.isl ? s.w : s.wg;
    const e = -fe - Rd * (s.G - s.Gset); s.I = clamp(s.I + Ki * e * dt, -1, 1); const Gc = clamp(s.Gset + Kp * e + s.I, 0, 1);
    const closeR = tKey() === "pelton" ? 0.05 : 0.12;                                 // Пелтон: зүүг удаан хааж, дефлектороор тийрэлтийг хазайлгана
    s.G = clamp(s.G + clamp((Gc - s.G) / 0.2 * dt, -closeR * dt, 0.12 * dt), 0, 1);
    const Ge = Math.max(s.G, 0.01); s.h = (s.q / Ge) ** 2; s.q = Math.max(0, s.q + (1 - s.h - s.fp * s.q * s.q) / Twv * dt);
    if (tKey() === "pelton") s.defl = clamp(s.defl + (s.isl && s.w > 0.01 ? 1 : -0.5) * dt * 3, 0, 1);
    s.Pm = s.At * s.h * Math.max(0, s.q - s.qnl) * (1 - 0.95 * s.defl);
    if (s.isl) { const Pe = s.Pl * (1 + 1.5 * s.w); s.w += ((s.Pm - Pe) / (1 + s.w) - Dd * s.w) / (2 * Hm) * dt; } else s.w = s.wg;
    peak.w = Math.max(peak.w, s.w); peak.wl = Math.min(peak.wl, s.w); peak.h = Math.max(peak.h, s.h);
    if (s.w > 0.45 && !s.trip) { s.trip = true; alarm = "ХУРД ХЭТЭРСЭН (> 145 %) — механик хамгаалалт ажиллаж, түргэн хаалт"; X.note(alarm, true); }
    if (s.trip) { s.Gset = 0; s.I = -1; }
    simT += dt;
  }
  const PMW = (pu) => pu / Math.max(1e-6, st ? st.Pf : 1) * plant(1).P;
  // өдрийн горим: оргилын хуваарь, өдрийн тохируулгатай усан сан
  const SCHED = (h) => ((h >= 7 && h < 11) || (h >= 17 && h < 22) ? 1.0 : 0.25);
  const Ares = () => Qd() * 86400 * 0.5 / (0.06 * Hg());

  /* ---------------------------- 3D ---------------------------- */
  X.add(X.box(15.8, 0.03, 7.0, "#a8a29e", { r: 0.95 }), 0, -0.025, 0);
  const hill = X.box(4.0, 2.2, 6.8, "#78716c", { r: 0.95 }); X.add(hill, -6.0, 0, -0.05);
  const resM = waterM(X, "#2f6fa8", 0.82), res = new T.Mesh(new T.BoxGeometry(3.4, 1, 6.4), resM); res.geometry.translate(0, 0.5, 0); res.position.set(-6.1, 2.2, -0.05); X.g.add(res); X.tag(res, "Усан сан (өдрийн тохируулгатай)");
  const damS = new T.Shape(); damS.moveTo(-0.6, 0); damS.lineTo(0.55, 0); damS.lineTo(0.12, 3.7); damS.lineTo(-0.22, 3.7); damS.lineTo(-0.6, 0);
  const dam = new T.Mesh(new T.ExtrudeGeometry(damS, { depth: 6.6, bevelEnabled: false }), X.mat("#cbd5e1", { r: 0.85 })); dam.position.set(-4.2, 0, -3.35); X.g.add(dam); X.tag(dam, "Бетон таталгат далан, усны хаалт (оролтын сараалж)");
  const surge = X.cyl(0.32, 0.32, 3.2, "#9ca3af", { m: 0.4, seg: 20 }); X.add(surge, -2.7, 0, -0.6); X.tag(surge, "Тэгшитгэх сав (surge tank) — T_w-г богиносгож, гидравлик цохилтыг сааруулна");
  let pen = null; const penPts = [[-4.0, 2.9, -0.6], [-2.7, 2.15, -0.6], [-1.2, 1.2, -0.6], [0.3, 0.6, -0.6], [1.1, 0.55, -0.6]];
  const penP = pulses(X, penPts, 16, 0.05, "#93c5fd"); X.g.add(penP.mesh);
  // станцын барилга (урд талгүй — дотор нь харагдана)
  const ph = new T.Group(); X.add(ph, 1.9, 0, -0.6); X.tag(ph, "Станцын машины танхим");
  [[3.4, 3.0, 0.12, 0, 0, -1.3], [0.12, 3.0, 2.6, -1.7, 0, 0], [0.12, 3.0, 2.6, 1.7, 0, 0]].forEach(([w, h, d, x, y, z]) => { const b = X.box(w, h, d, "#e7e5e4", { r: 0.8 }); b.position.set(x, y, z); ph.add(b); });
  const roof = X.box(3.6, 0.12, 2.8, "#57534e"); roof.position.set(0, 3.0, -0.1); ph.add(roof); const crane = X.box(3.3, 0.14, 0.16, "#f59e0b"); crane.position.set(0, 2.7, -0.2); ph.add(crane);
  const runner = new T.Group(); runner.position.set(0, 0.62, 0); ph.add(runner);
  // Фрэнсис: спираль камер, ротор, сорох хоолой
  const fr = new T.Group(); ph.add(fr); const spir = new T.Mesh(new T.TorusGeometry(0.62, 0.2, 12, 36), X.mat("#475569", { m: 0.6, r: 0.35 })); spir.rotation.x = Math.PI / 2; spir.position.y = 0.62; fr.add(spir);
  const dtb = X.cyl(0.28, 0.42, 0.55, "#64748b", { m: 0.5, seg: 20 }); dtb.position.y = 0.0; fr.add(dtb); X.tag(spir, "Спираль камер, чиглүүлэгч аппарат (wicket gate)");
  const frR = new T.Group(); for (let i = 0; i < 13; i++) { const b = X.box(0.05, 0.16, 0.34, "#d4a017", { m: 0.8, r: 0.25 }); b.position.set(Math.cos(i / 13 * TAU) * 0.24, 0, Math.sin(i / 13 * TAU) * 0.24); b.rotation.y = -i / 13 * TAU + 0.6; frR.add(b); } frR.add(X.cyl(0.12, 0.12, 0.18, "#b8860b", { m: 0.8 })); fr.add(frR); frR.position.y = 0.55;
  // Каплан/пропеллер: босоо тэнхлэгт сэнс
  const kp = new T.Group(); ph.add(kp); const thr = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 0.5, 28, 1, true), own(X, "#64748b", { m: 0.5, op: 0.45, side: true })); thr.position.y = 0.55; kp.add(thr);
  const kpR = new T.Group(); kpR.position.y = 0.55; kp.add(kpR); kpR.add(X.sphere(0.14, "#b8860b", { seg: 14 })); const kb = []; for (let i = 0; i < 5; i++) { const pv = new T.Group(); pv.rotation.y = i / 5 * TAU; kpR.add(pv); const b = X.box(0.38, 0.03, 0.2, "#d4a017", { m: 0.8 }); b.position.x = 0.24; pv.add(b); kb.push(b); } X.tag(thr, "Каплан ротор: ирийн өнцөг тохируулагдана (давхар тохируулга)");
  // Пелтон: хэвтээ тэнхлэгт дугуй, хошуу, тийрэлт
  const pe = new T.Group(); ph.add(pe); const pwh = new T.Group(); pwh.position.set(0, 0.75, 0); pe.add(pwh); pwh.add(new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.08, 28), X.mat("#9ca3af", { m: 0.7 })).rotateX(Math.PI / 2));
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, b = X.box(0.12, 0.1, 0.18, "#d4a017", { m: 0.8 }); b.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48 - 0.05, 0); b.rotation.z = a; pwh.add(b); }
  const noz = X.cyl(0.08, 0.05, 0.5, "#475569", { m: 0.6 }); noz.rotation.z = Math.PI / 2; noz.position.set(-0.95, 0.25, 0); pe.add(noz); const jet = X.cyl(0.04, 0.04, 0.45, waterM(X, "#bfdbfe", 0.8), { seg: 10 }); jet.rotation.z = Math.PI / 2; jet.position.set(-0.47, 0.25, 0); pe.add(jet);
  const defl = X.box(0.08, 0.2, 0.16, "#dc2626"); defl.position.set(-0.4, 0.4, 0); pe.add(defl); X.tag(pwh, "Пелтон дугуй (хувин), хошуу — зүү, дефлектор (улаан)");
  // генератор (бүх төрөлд)
  const gen = new T.Group(); gen.position.set(0, 1.25, 0); ph.add(gen); gen.add(X.cyl(0.62, 0.62, 0.62, "#1e3a8a", { m: 0.4, seg: 32 })); const gtop = X.cyl(0.4, 0.4, 0.06, "#e5e7eb", { m: 0.6 }); gtop.position.y = 0.62; gen.add(gtop);
  const gmk = X.box(0.35, 0.03, 0.06, "#dc2626"); gmk.position.y = 0.66; const gspin = new T.Group(); gspin.position.y = 0; gspin.add(gmk); gen.add(gspin); const shaft = X.cyl(0.06, 0.06, 0.7, "#c7ccd4", { m: 0.85 }); shaft.position.y = -0.62; gen.add(shaft); X.tag(gen, "Синхрон генератор (50 Гц, p хос туйл), өдөөлт");
  // ус гаргах суваг
  const tail = new T.Mesh(new T.BoxGeometry(5.0, 0.12, 1.0), waterM(X, "#3b82c4", 0.8)); tail.position.set(5.2, 0.06, 1.6); X.g.add(tail); const tch = X.box(5.2, 0.1, 1.2, "#78716c"); X.add(tch, 5.2, -0.01, 1.6);
  const tP = pulses(X, [[2.2, 0.16, 0.6], [3.0, 0.16, 1.6], [7.6, 0.16, 1.6]], 14, 0.05, "#e0f2fe"); X.g.add(tP.mesh);
  const xf = cabinet(X, 0.9, 1.1, 0.8, "#94a3b8"); X.add(xf, 4.3, 0, 0.1); X.tag(xf, "Өргөгч трансформатор 10.5/110 кВ");
  const gov = X.device({ w: 1.1, h: 1.7, d: 0.5, color: "#e5e7eb", screen: { w: 0.9, h: 0.55, y: 1.25, px: 320, bg: "#03140c", fg: "#86efac" }, label: "Хурдны регулятор", labelY: 0.25 }); X.add(gov.g, 4.0, 0, -1.9); X.tag(gov.g, "Электрон-гидравлик хурдны регулятор (PI + droop), сервомотор");
  const hm = hmi(X, 3.6, 2.3, 5.3, -2.2, -0.25); X.tag(hm.scr.mesh, "SCADA: давтамж, чадал, чиглүүлэгчийн нээлт, даралт");
  const lblP = X.label("", [1.9, 3.6, -0.6]), lblR = X.label("", [-6.1, 4.4, -0.05]); const alL = lamp(X, "#ef4444", 0.07); alL.g.position.set(4.35, 1.55, -1.63); X.g.add(alL.g);
  [ph, xf, gov.g].forEach(shadow);

  function layout() {
    const k = tKey(); fr.visible = k === "francis"; kp.visible = k === "kaplan" || k === "prop"; pe.visible = k === "pelton"; surge.visible = !!X.p.surge;
    kb.forEach((b) => (b.rotation.x = k === "kaplan" ? (0.25 + 0.5 * x0()) : 0.45));
    if (pen) { X.g.remove(pen); pen.geometry.dispose(); } pen = X.tube(penPts, clamp(+X.p.D * 0.045, 0.05, 0.3), "#6b7280", { seg: 60, m: 0.6 }); X.g.add(pen); X.tag(pen, `Даралтат хоолой: L ${X.p.L} м, D ${X.p.D} м (ган, ε 0.1 мм)`);
  }
  function setRes(lv) { res.scale.y = clamp(lv, 0.15, 1.5); }
  function setChart() {
    if (chartK === "eta") { const ser = Object.entries(TURB).map(([k, t], i) => ({ n: t.n.split(" ")[0], c: ["#7c3aed", "#2563eb", "#16a34a", "#f59e0b"][i] })).concat([{ n: "Ажлын цэг", c: "#111827", type: "scatter" }]);
      X.chartCfg({ x: "Q/Q_d", y: "η_турбин", type: "line", series: ser, xr: [0, 1.15], yr: [0, 1], lines: [] }); Object.values(TURB).forEach((t, i) => X.plotSet(i, t.tb.slice())); const p = plant(x0()); X.plotSet(4, [[x0(), p.et]]); return; }
    if (chartK === "sel") { const s = speed(), Q = Qd(), H = Hg(), l = (v) => Math.log10(v);
      X.chartCfg({ x: "lg Q, м³/с", y: "lg H, м", type: "line", series: [{ n: "Пелтон", c: "#7c3aed" }, { n: "Фрэнсис", c: "#2563eb" }, { n: "Каплан", c: "#16a34a" }, { n: "Таны станц", c: "#dc2626", type: "scatter" }], xr: [-2, 3], yr: [0, 3.3], lines: [] });
      ["pelton", "francis", "kaplan"].forEach((k, i) => X.plotSet(i, TENV[k].map(([q, h]) => [l(q), l(h)]))); X.plotSet(3, [[l(Q), l(H)]]); return s; }
    if (chartK === "day") { X.chartCfg({ x: "Цаг", y: "P, МВт · Δz×10, м", type: "line", series: [{ n: "P, МВт", c: "#2563eb" }, { n: "Түвшний өөрчлөлт ×10, м", c: "#0891b2" }, { n: "Q, м³/с", c: "#94a3b8" }], xr: [0, 24], yr: null, lines: [] }); return; }
    X.chartCfg({ x: "t, с", y: "Δf ×10 Гц · P % · G % · h %", type: "line", series: [{ n: "Δf×10, Гц", c: "#dc2626" }, { n: "P, %", c: "#2563eb" }, { n: "Нээлт G, %", c: "#16a34a" }, { n: "Даралт h, %", c: "#7c3aed" }], xr: null, yr: null, lines: [{ y: 0, c: "#94a3b8" }] });
  }
  function rec(tag) { const p = plant(x0()), s = speed(); X.row([tag || `Q/Q_d ${nf(x0() * 100, 0)} %`, nf(p.Q, 2), nf(p.Hn, 1), nf((p.hf + p.hm) / Hg() * 100, 2), nf(p.et * 100, 1), nf(p.P, 2), `${TURB[s.k].n.split(" ")[0]} nq ${nf(s.nq, 0)}`, run && st ? nf(50 * (1 + st.w), 3) : "50.000"]); }
  function drawHMI() {
    const p = plant(x0()), s = speed(), sd = run && st;
    hm.scr.set((g, W, H) => {
      txt(g, `УЦС · ${TURB[s.k].n} · ${nf(plant(1).P, 1)} МВт`, 22, 28, { f: F(24, 800), c: "#e2e8f0" });
      if (sd) gplot(g, 6, 52, 640, 380, [{ pts: ts.f, c: "#f87171", w: 3 }, { pts: ts.p, c: "#60a5fa", w: 2.5 }, { pts: ts.g, c: "#4ade80", w: 2.5 }, { pts: ts.h, c: "#c084fc", w: 2.5 }], { dark: true, fs: 16, xl: "t, с (Δf×10 Гц · P% · G% · h%)", lines: [{ y: 100, c: "#334155" }] });
      else { const ser = Object.entries(TURB).map(([k, t], i) => ({ pts: t.tb, c: ["#c084fc", "#60a5fa", "#4ade80", "#fbbf24"][i], w: k === s.k ? 4.5 : 2 }));
        gplot(g, 6, 52, 640, 380, ser, { dark: true, fs: 16, xr: [0, 1.15], yr: [0, 1], xl: "Q/Q_d", yl: "η_т", over: (sx, sy) => { g.fillStyle = "#f8fafc"; g.beginPath(); g.arc(sx(x0()), sy(p.et), 9, 0, TAU); g.fill(); } }); }
      const L = [["H_бр / H_цэвэр", `${nf(Hg(), 0)} / ${nf(p.Hn, 1)} м`], ["Q · V_хоолой", `${nf(p.Q, 1)} м³/с · ${nf(p.V, 2)} м/с`], ["Алдагдал h_f", `${nf((p.hf + p.hm) / Hg() * 100, 2)} %`], ["η_т · η_г", `${nf(p.et * 100, 1)} · ${nf(p.eg * 100, 1)} %`],
        ["P", `${nf(sd ? PMW(st.Pm) : p.P, 2)} МВт`], ["n · nq", `${nf(s.n, 0)} rpm · ${nf(s.nq, 0)}`], ["T_w", `${nf(Tw(), 2)} с`], ["f", sd ? `${nf(50 * (1 + st.w), 3)} Гц` : "50.000 Гц"]];
      L.forEach(([a, b], i) => { txt(g, a, 672, 70 + i * 58, { f: F(18, 700), c: "#94a3b8" }); txt(g, b, 672, 94 + i * 58, { f: FM(22), c: "#f8fafc" }); });
      if (sd && st.isl) chip(g, "АРЛЫН ГОРИМ", 24, 470, "#b45309", "#fff", 18); else if (sd) chip(g, "СҮЛЖЭЭНД ХОЛБОГДСОН", 24, 470, "#1d4ed8", "#fff", 18);
      if (alarm) chip(g, alarm.slice(0, 44), 24, 520, "#dc2626", "#fff", 17);
      if (s.Hs != null && s.Hs < -6) chip(g, `КАВИТАЦИ: H_s = ${nf(s.Hs, 1)} м`, 330, 470, "#7c2d12", "#fff", 17);
    });
    setL(gov.scr, sd ? [`f ${nf(50 * (1 + st.w), 2)} Гц`, `G ${nf(st.G * 100, 0)} % R ${X.p.droop}%`] : [`G ${nf(x0() * 100, 0)} %`, `R ${X.p.droop} % Kp ${X.p.Kp}`]);
    setL(lblP, `${TURB[s.k].n.split(" ")[0]} · ${nf(sd ? PMW(st.Pm) : p.P, 2)} МВт · ${nf(s.n, 0)} rpm`);
    setL(lblR, day ? `Түвшин ${day.dz >= 0 ? "+" : ""}${nf(day.dz, 2)} м · ${fmtT(day.h * 3600)}` : `H_бр ${Hg()} м · Q_d ${Qd()} м³/с`);
  }

  const I = {
    title: "Усан цахилгаан станц: P = ρgQHη, даралтат хоолойн алдагдал, турбины сонголт (nq), хэсэгчилсэн ачааллын η, хурдны регулятор, усан сангийн горим",
    goal: "Даралт ба зарцуулалтаас <b>цэвэр даралт</b> (Дарси–Вейсбах, Swamee–Jain), <b>чадал P = ρ·g·Q·H<sub>n</sub>·η</b>-г тооцоолох; <b>хувийн хурд nq</b>-ээр Пелтон / Фрэнсис / Каплан турбиныг сонгож синхрон хурд, туйлын тоо, роторын диаметр, <b>Тома σ</b> ба соролтын өндрийг гаргах; турбин бүрийн <b>хэсэгчилсэн ачааллын η</b>-г харьцуулах; усны инерцийн хугацаа <b>T<sub>w</sub></b>-тэй хурдны <b>регулятор (droop + PI)</b>-ын тогтворжилтыг арлын/сүлжээний горимд ачааллын алхам ба <b>ачаалал хаялт</b>-аар шалгах; <b>өдрийн оргилын горим</b>-д усан сангийн түвшин ба гарцыг тооцоолох. (Гидравлик цохилтын долгионы туршилт — «Гидравлик цохилт» табад.)",
    kit: ["Усан сан, далан, усны хаалт ба сараалж", "Ган даралтат хоолой (ε 0.1 мм), тэгшитгэх сав", "Турбин: Пелтон / Фрэнсис / Каплан / пропеллер (модель)", "Синхрон генератор 50 Гц, өргөгч трансформатор", "Электрон-гидравлик хурдны регулятор, сервомотор", "Даралт, зарцуулалт (ультрасоник), давтамж хэмжигч, SCADA"],
    theory: "<p><b>Чадал:</b> P = ρ·g·Q·H<sub>n</sub>·η<sub>т</sub>·η<sub>г</sub>; H<sub>n</sub> = H<sub>бр</sub> − h<sub>f</sub> − h<sub>m</sub>, h<sub>f</sub> = f·(L/D)·V²/(2g), 1/√f — Swamee–Jain: f = 0.25/[lg(ε/(3.7D) + 5.74/Re<sup>0.9</sup>)]²; h<sub>m</sub> = ΣK·V²/(2g). Эдийн засгийн хувьд h<sub>f</sub> ≈ 2–5 % H.</p>" +
      "<p><b>Хувийн хурд:</b> n<sub>q</sub> = n·√Q/H<sup>3/4</sup> (rpm, м³/с, м): Пелтон 3–30 (тийрэлт бүрт), Фрэнсис 20–120, Каплан 90–300. Синхрон хурд n = 60·f/p. Пелтоны дугуй D ≈ 38.9·√H/n. <b>Кавитаци:</b> σ = (H<sub>atm</sub> − H<sub>v</sub> − H<sub>s</sub>)/H; Фрэнсис σ ≈ 7.54·10<sup>−5</sup>·n<sub>q</sub><sup>1.41</sup>, Каплан 6.4·10<sup>−5</sup>·n<sub>q</sub><sup>1.46</sup> → H<sub>s</sub> = H<sub>atm</sub> − H<sub>v</sub> − σ·H (сөрөг бол роторыг доод усны түвшнээс доош суулгана; " + SITE_Z + " м өндөрт H<sub>atm</sub> ≈ " + nf(HATM, 2) + " м).</p>" +
      "<p><b>Усны инерц:</b> T<sub>w</sub> = L·V/(g·H) — чиглүүлэгчийг нээхэд эхлээд даралт буурч чадал <i>түр буурна</i> (минимум фазын бус систем: (1 − T<sub>w</sub>s)/(1 + 0.5T<sub>w</sub>s)). Механик хугацаа T<sub>m</sub> = 2H. Тогтвортой тохиргоо: K<sub>p</sub> бага, T<sub>i</sub> ≈ 4·T<sub>w</sub>; T<sub>w</sub> &gt; 3 с бол тэгшитгэх сав.</p>" +
      "<p><b>Droop:</b> ΔP/P<sub>ном</sub> = −(Δf/f<sub>0</sub>)/R — R = 4 % бол 0.1 Гц уналтад +5 % чадал. <b>Ачаалал хаялт:</b> хурд 30–50 % өснө, хаалтын хугацаа T<sub>c</sub>-ээр даралт ΔH ≈ 2·L·V/(g·T<sub>c</sub>) (Мишо) — Пелтон дефлектороор тийрэлтийг хазайлгаж зүүг удаан хаадаг тул даралт бараг өсөхгүй.</p>",
    safety: "Турбины танхимд ажиллахын өмнө усны хаалт ба чиглүүлэгчийг түгжиж (LOTO), даралтат хоолойг хоослоно. Генератор 10.5 кВ — газардуулга, хүчдэлгүйг шалгах. Ачаалал хаялтын туршилтыг зөвхөн хурд хэтрэлтийн хамгаалалт ажилд бэлэн үед. Доод усанд гэнэт ус нэмэгдэхээс сэрэмжлүүлэх дохио.",
    steps: ["H_бр, Q_d, хоолойн L, D-г оруулж цэвэр даралт ба алдагдлыг тооцоолох; D-г өөрчилж алдагдлыг ≤ 3 % болгох", "nq-ээр турбин сонгож туйлын тоо, синхрон хурд, σ, H_s-ийг тодорхойлох", "Турбин бүрийн η муруйг хэмжиж хэсэгчилсэн ачааллыг харьцуулах", "Динамик загварыг арлын горимд ажиллуулж +10 % ачааллын алхамд давтамжийн хазайлтыг бүртгэх", "L (T_w) ба K_p-г өөрчилж тогтворгүй болох хилийг олох; тэгшитгэх савны нөлөө", "Ачаалал хаялт хийж хурд ба даралтын өсөлтийг хэмжих (Пелтон ↔ Фрэнсис)", "Өдрийн оргилын горимыг загварчилж усан сангийн түвшин, МВт·ц-ийг тооцоолох"],
    params: [
      { k: "Hg", n: "Бохир даралт H_бр", u: "м", min: 5, max: 800, step: 5, v: 120 },
      { k: "Qd", n: "Тооцооны зарцуулалт Q_d", u: "м³/с", min: 0.5, max: 150, step: 0.5, v: 20 },
      { k: "L", n: "Даралтат хоолойн урт L", u: "м", min: 50, max: 4000, step: 50, v: 800 },
      { k: "D", n: "Хоолойн диаметр D", u: "м", min: 0.4, max: 8, step: 0.1, v: 2.6 },
      { k: "turb", n: "Турбин", opts: [["auto", "Автомат (nq-ээр)"], ...Object.entries(TURB).map(([k, t]) => [k, t.n])], v: "auto" },
      { k: "load", n: "Нээлт / ачаалал Q/Q_d", u: "%", min: 10, max: 110, step: 5, v: 80 },
      { k: "droop", n: "Droop R", u: "%", min: 2, max: 10, step: 0.5, v: 4 },
      { k: "Kp", n: "Регуляторын олз K_p", min: 0.5, max: 10, step: 0.5, v: 2 },
      { k: "mode", n: "Горим", opts: [["grid", "Сүлжээнд холбогдсон"], ["isl", "Арлын (тусгаар)"]], v: "isl" },
      { k: "surge", n: "Тэгшитгэх сав", bool: true, v: false },
    ],
    actions: [{ k: "sel", n: "Турбин сонгох (nq)", icon: "search", pri: true }, { k: "eta", n: "η муруй хэмжих", icon: "search" }, { k: "run", n: "Динамик (регулятор)", icon: "play" }, { k: "ld", n: "Ачаалал +10 %", icon: "plus" }, { k: "rej", n: "Ачаалал хаях", icon: "bolt" }, { k: "day", n: "Өдрийн горим", icon: "timer" }],
    chart: { x: "Q/Q_d", y: "η", type: "line", series: [{ n: "η" }] },
    cols: ["Горим", "Q, м³/с", "H_n, м", "h_f, %", "η_т, %", "P, МВт", "Турбин · nq", "f, Гц"],
    view: { pos: [0.8, 7.0, 13.4], target: [0.0, 1.5, -0.6] },
    reset() { run = false; st = null; day = null; alarm = ""; chartK = "eta"; setRes(1); X.act("run", { on: false, n: "Динамик (регулятор)" }); X.act("day", { on: false }); X.result(null); setChart(); layout(); dirty = true; },
    onParam(k) {
      if (["Hg", "Qd", "L", "D", "turb", "surge"].includes(k)) { layout(); if (run) dynInit(); X.step(0); }
      if (k === "D" || k === "L") { const h = hyd(Qd()); if ((h.hf + h.hm) / Hg() > 0.08) X.note(`Хоолойн алдагдал ${nf((h.hf + h.hm) / Hg() * 100, 1)} % — хэт их (V = ${nf(h.V, 1)} м/с). D-г нэмэгдүүл (зөвлөмж V ≈ 3–5 м/с).`); }
      if (k === "turb" && X.p.turb !== "auto" && suit() < 1) X.note(`${turb().n} нь H = ${Hg()} м-т тохиромжгүй (хүрээ ${turb().H[0]}–${turb().H[1]} м) — η буурна${tKey() !== "pelton" ? ", кавитацийн эрсдэл" : ""}.`, true);
      if (k === "mode" && st) { st.isl = X.p.mode === "isl"; st.w = st.isl ? st.w : 0; }
      if (k === "load" && st) { st.Gset = clamp(x0(), 0.05, 1); if (!st.isl) X.step(3); }
      if (k === "Kp" || k === "surge" || k === "L") X.step(4);
      if (chartK === "eta" || chartK === "sel") setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "sel") { chartK = "sel"; setChart(); const s = speed(), p = plant(1);
        X.result(`<b>Турбины сонголт:</b> H<sub>n</sub> = ${nf(s.H, 1)} м, Q = ${Qd()} м³/с, P ≈ ${nf(p.P, 2)} МВт → <b>${TURB[s.k].n}</b>${s.k === "pelton" ? ` (${s.z} тийрэлт)` : ""}. Статистик n<sub>q</sub> ≈ ${nf(s.nqT, 0)} → n ≈ ${nf(s.nqT * s.H ** 0.75 / Math.sqrt(Qd() / s.z), 0)} rpm → синхрон <b>n = ${nf(s.n, 1)} rpm</b> (p = ${s.p} хос туйл, ${2 * s.p} туйл), бодит n<sub>q</sub> = <b>${nf(s.nq, 0)}</b>; роторын D ≈ ${nf(s.Dr, 2)} м.
          ${s.Hs != null ? `Тома σ = ${nf(s.sg, 3)} → H<sub>s</sub> = ${nf(HATM, 2)} − 0.24 − σ·H = <b>${nf(s.Hs, 2)} м</b> ${s.Hs < 0 ? "(роторыг доод усны түвшнээс доош суулгана)" : ""}.` : "Пелтон — кавитацийн σ шаардлагагүй, дугуйг доод уснаас дээш."}`);
        rec("Сонголт"); X.step(1); }
      else if (k === "eta") { chartK = "eta"; setChart(); [0.2, 0.4, 0.6, 0.8, 1.0].forEach((x) => { const p = plant(x); X.row([`η хэмжилт ${nf(x * 100, 0)} %`, nf(p.Q * (1 + 0.005 * R.g()), 2), nf(p.Hn, 1), nf((p.hf + p.hm) / Hg() * 100, 2), nf(p.et * 100 * (1 + 0.004 * R.g()), 1), nf(p.P, 2), TURB[tKey()].n.split(" ")[0], "50.000"]); }); X.step(2); }
      else if (k === "run") { run = !run; if (run) { dynInit(); chartK = "dyn"; setChart(); X.step(3); } else { st = null; chartK = "eta"; setChart(); } X.act("run", { on: run, n: run ? "Динамик зогсоох" : "Динамик (регулятор)" }); }
      else if (k === "ld") { if (!run) I.onAction("run"); if (st.isl) { st.Pl *= 1.1; X.note(`Арлын горим: ачаалал +10 % (${nf(PMW(st.Pl), 2)} МВт). T_w = ${nf(Tw(), 2)} с — эхлээд давтамж унаж, регулятор нээлтийг нэмнэ.`); } else { const v = Math.min(110, +X.p.load + 10); X.setParam("load", v); st.Gset = clamp(v / 100, 0.05, 1); X.note(`Сүлжээ: чадлын даалгавар +10 % → ${v} %. Нээлтийг нэмэхэд T_w-ийн улмаас чадал эхлээд түр буурна.`); }
        peak = { w: 0, h: st.h, wl: 0 }; X.step(3); }
      else if (k === "rej") { if (!run) I.onAction("run"); const h0 = st.h, P0 = PMW(st.Pm); st.isl = true; st.Pl = 0; peak = { w: 0, h: h0, wl: 0 }; st.h0 = h0; X.note(`Ачаалал хаялт: ${nf(P0, 2)} МВт → 0 (таслуур нээгдэв). Хурд ба даралтын оргилыг ажигла.`, true); X.step(5);
        setTimeout(() => { if (!st) return; const dh = (peak.h / h0 - 1) * 100, dw = peak.w * 100, tc = 1 / (tKey() === "pelton" ? 0.05 : 0.12), mi = 2 * +X.p.L * hyd(Qd() * x0()).V / (9.81 * tc) / Hg() * 100;
          X.result(`<b>Ачаалал хаялт</b> (${TURB[tKey()].n}): хурдны өсөлт <b>${nf(dw, 1)} %</b> (${nf(50 * (1 + peak.w), 2)} Гц), даралтын өсөлт (хатуу баганын загвар) <b>${nf(dh, 1)} %</b>; Мишогийн үнэлгээ ΔH ≈ 2LV/(gT<sub>c</sub>) = ${nf(mi, 1)} % (T<sub>c</sub> = ${nf(tc, 1)} с). ${tKey() === "pelton" ? "Дефлектор тийрэлтийг хазайлгасан тул даралт бага." : "Хаалтын хугацааг уртасгавал даралт буурах ч хурд өснө — тэгшитгэх сав."}`);
          rec("Ачаалал хаялт"); }, 6000); }
      else if (k === "day") { if (day) { day = null; X.act("day", { on: false }); chartK = "eta"; setChart(); } else { day = { h: 0, dz: 0, E: 0, Pmax: 0, zmin: 0, zmax: 0, last: -1 }; run = false; st = null; X.act("run", { on: false, n: "Динамик (регулятор)" }); X.act("day", { on: true }); chartK = "day"; setChart(); X.clearRows(); X.step(6);
        X.note(`Оргилын горим: 07–11 ба 17–22 цагт Q_d, бусад үед 25 % (экологийн доод урсгал). Цутгах урсгал 0.55·Q_d, усан сангийн талбай ${nf(Ares() / 1e6, 2)} км². 1 сек ≈ 1 цаг.`); } }
      dirty = true;
    },
    tick(dt) {
      if (run && st) { const n = Math.max(1, Math.ceil(dt / 0.01)); for (let i = 0; i < n; i++) stepDyn(dt / n);
        if (gP(dt)) { const ad = (k, y) => { ts[k].push([simT, y]); if (ts[k].length > 260) ts[k].shift(); }, f10 = st.w * 500, pp = st.Pm / st.Pf * 100, gg = st.G * 100, hh = st.h / Math.max(1e-6, st.h0) * 100;
          ad("f", f10 + 100); ad("p", pp); ad("g", gg); ad("h", hh); if (chartK === "dyn") { X.plot(0, simT, f10); X.plot(1, simT, pp); X.plot(2, simT, gg); X.plot(3, simT, hh); } }
        if (Math.floor(simT / 4) !== Math.floor((simT - dt) / 4)) rec(`t = ${nf(simT, 0)} с`); dirty = true; }
      if (day) { const h0 = day.h; day.h += dt; const x = SCHED(Math.floor(day.h) % 24), H = Hg() + day.dz, p = plant(x, H), Qin = 0.55 * Qd();
        day.dz += (Qin - p.Q) * dt * 3600 / Ares(); day.E += p.P * dt; day.Pmax = Math.max(day.Pmax, p.P); day.zmin = Math.min(day.zmin, day.dz); day.zmax = Math.max(day.zmax, day.dz); setRes(1 + day.dz / (0.12 * Hg()));
        if (gC(dt)) { X.plot(0, day.h, p.P); X.plot(1, day.h, day.dz * 10); X.plot(2, day.h, p.Q); }
        if (Math.floor(day.h / 2) !== Math.floor(h0 / 2)) X.row([`${fmtT(day.h * 3600)} (Δz ${nf(day.dz, 2)} м)`, nf(p.Q, 1), nf(p.Hn, 1), nf((p.hf + p.hm) / H * 100, 2), nf(p.et * 100, 1), nf(p.P, 2), `E ${nf(day.E, 1)} МВт·ц`, "50.000"]);
        if (day.h >= 24) { X.result(`<b>Өдрийн оргилын горим:</b> E = <b>${nf(day.E, 1)} МВт·ц</b>, P<sub>max</sub> ${nf(day.Pmax, 2)} МВт, ашиглалтын коэффициент ${nf(day.E / (24 * plant(1).P) * 100, 0)} %; усан сангийн түвшин ${nf(day.zmin, 2)} … +${nf(day.zmax, 2)} м (H-ийн ${nf((day.zmax - day.zmin) / Hg() * 100, 1)} %). Оргил үед өндөр үнэтэй цахилгаан — «нөөц» усыг шөнө хуримтлуулна.`); day = null; X.act("day", { on: false }); }
        dirty = true; }
      const sd = run && st, wv = sd ? 1 + st.w : 1, xv = sd ? st.q : day ? SCHED(Math.floor(day.h) % 24) : x0();
      frR.rotation.y -= dt * 6 * wv; kpR.rotation.y -= dt * 6 * wv; pwh.rotation.z -= dt * 6 * wv; gspin.rotation.y -= dt * 6 * wv;
      jet.visible = xv > 0.03; jet.scale.set(clamp(xv, 0.3, 1.2), 1, clamp(xv, 0.3, 1.2)); defl.position.y = sd && st.defl > 0.2 ? 0.27 : 0.4;
      penP.set(xv > 0.02, 0.2 + xv * 0.8); tP.set(xv > 0.02, 0.15 + xv * 0.6); penP.tick(dt); tP.tick(dt); alL.set(!!alarm || (sd && Math.abs(st.w) > 0.01), alarm ? "#ef4444" : "#f59e0b");
      if (gT(dt) || (dirty && gC(dt))) { dirty = false; drawHMI(); if (chartK === "eta") { const p = plant(x0()); X.plotSet(4, [[x0(), p.et]]); } }
    },
    read() {
      const p = plant(x0()), s = speed(), sd = run && st;
      const r = [["H_бр → H_цэвэр", `${Hg()} → ${nf(p.Hn, 2)} м`], ["Хоолой: V · Re · f", `${nf(p.V, 2)} м/с · ${nf(p.Re / 1e6, 2)}·10⁶ · ${nf(p.f, 4)}`], ["h_f + h_m", `${nf(p.hf + p.hm, 2)} м (${nf((p.hf + p.hm) / Hg() * 100, 2)} %)`],
        ["Q · η_т · η_г", `${nf(p.Q, 2)} м³/с · ${nf(p.et * 100, 1)} % · ${nf(p.eg * 100, 1)} %`], ["P (гидр. P_h)", `${nf(p.P, 3)} МВт (${nf(p.Ph, 2)})`], ["Турбин", `${TURB[s.k].n}${s.k === "pelton" ? ` · ${s.z} тийрэлт` : ""}`],
        ["n_синхрон · туйл · nq", `${nf(s.n, 1)} rpm · ${2 * s.p} · ${nf(s.nq, 0)}`], ["Роторын D", nf(s.Dr, 2), "м"], ["σ · H_s", s.Hs == null ? "— (идэвхт)" : `${nf(s.sg, 3)} · ${nf(s.Hs, 2)} м`], ["T_w (усны инерц)", `${nf(Tw(), 2)} с${Tw() > 3 ? " ⚠ тэгшитгэх сав" : ""}`]];
      if (sd) r.push(["f · Δf", `${nf(50 * (1 + st.w), 3)} Гц · ${nf(st.w * 50, 3)}`], ["Нээлт G · P_m", `${nf(st.G * 100, 1)} % · ${nf(PMW(st.Pm), 2)} МВт`], ["Даралт h (оргил)", `${nf(st.h / st.h0 * 100, 1)} % (${nf(peak.h / st.h0 * 100, 1)} %)`]);
      if (day) r.push(["Цаг · Δz · E", `${fmtT(day.h * 3600)} · ${nf(day.dz, 2)} м · ${nf(day.E, 1)} МВт·ц`]);
      return r;
    },
    busy: () => run || !!day,
    snap: () => ({ chartK }),
    load(s) { if (s && ["eta", "sel"].includes(s.chartK)) { chartK = s.chartK; setChart(); } dirty = true; },
    dispose() { run = false; st = null; },
  };
  return I;
};

/* ======================= geo — геотермаль: flash, ORC, газрын дулааны солилцуур, нөөцийн хуучрал ======================= */
// ханасан усны хүснэгт: T °C, p кПа, h' h'' кЖ/кг, s' s'' кЖ/(кг·K) (IAPWS-IF97-оос, бөөрөнхийлсөн)
const SAT = [[10, 1.228, 42.0, 2519.2, 0.151, 8.899], [20, 2.339, 83.9, 2537.4, 0.2965, 8.666], [40, 7.384, 167.5, 2573.5, 0.5724, 8.2557], [60, 19.94, 251.1, 2608.8, 0.8313, 7.9082], [80, 47.39, 334.9, 2643.0, 1.0759, 7.6111], [100, 101.42, 419.2, 2675.6, 1.3072, 7.3541], [120, 198.67, 503.8, 2705.9, 1.5279, 7.1291],
  [140, 361.53, 589.2, 2733.5, 1.7392, 6.9293], [160, 618.23, 675.5, 2757.4, 1.9426, 6.7491], [180, 1002.8, 763.1, 2777.2, 2.1392, 6.5843], [200, 1554.9, 852.3, 2792.0, 2.3305, 6.4302], [220, 2319.6, 943.6, 2801.3, 2.5177, 6.2840], [240, 3346.9, 1037.6, 2803.0, 2.7020, 6.1406], [260, 4692.3, 1135.0, 2796.6, 2.8849, 5.9998], [280, 6416.6, 1236.7, 2779.9, 3.0685, 5.8546], [300, 8587.9, 1345.0, 2749.6, 3.2552, 5.7059], [320, 11284, 1462.2, 2700.6, 3.4494, 5.5362]];
const satC = (k) => SAT.map((r) => [r[0], r[k]]);
const SATP = satC(1).map(([t, p]) => [t, Math.log(p)]), SHF = satC(2), SHG = satC(3), SSF = satC(4), SSG = satC(5);
const pSat = (t) => Math.exp(interp(SATP, t)), hF = (t) => interp(SHF, t), hG = (t) => interp(SHG, t), sF = (t) => interp(SSF, t), sG = (t) => interp(SSG, t);
// ORC ажлын бие: T_cr, T_b (°C), L_b кЖ/кг (буцлах цэгт), c_p шингэн
const ORCF = { ib: { n: "Изобутан (R600a)", Tc: 134.7, Tb: -11.7, Lb: 366, cp: 2.4, gwp: 3, safe: "A3 (шатамхай)" }, np: { n: "н-Пентан (R601)", Tc: 196.6, Tb: 36.1, Lb: 358, cp: 2.3, gwp: 5, safe: "A3 (шатамхай)" },
  r245: { n: "R245fa", Tc: 154.0, Tb: 15.1, Lb: 196, cp: 1.32, gwp: 858, safe: "B1" }, r134: { n: "R134a", Tc: 101.1, Tb: -26.1, Lb: 217, cp: 1.43, gwp: 1430, safe: "A1" } };
const SOIL = { sand: { n: "Хуурай элс, хайрга", k: 0.7, a: 0.5e-6 }, clay: { n: "Чийгтэй шавар", k: 1.6, a: 0.6e-6 }, wet: { n: "Устай элс", k: 2.4, a: 0.9e-6 }, gran: { n: "Боржин чулуулаг", k: 3.0, a: 1.3e-6 } };
const E1 = (x) => (x < 1 ? -0.5772 - Math.log(x) + x - x * x / 4 + x ** 3 / 18 : Math.exp(-x) / x * (1 / (1 + 1 / x)));

ME.geo = (X) => {
  const R = rng(6619), gT = gate(4), gC = gate(4);
  let chartK = "opt", dirty = true, yrs = null, last = null, scale = false;
  const sys = () => X.p.sys, Tr = () => +X.p.Tres, mw = () => +X.p.m, fl = () => ORCF[X.p.fluid] || ORCF.ib, so = () => SOIL[X.p.soil] || SOIL.clay;
  const Tcd = () => clamp(+X.p.Tamb + 15, 25, 60);                 // агаарын хөргөлттэй конденсатор
  const CQ = (T) => 10 ** (5.19 - 1309 / (T + 273.15)), CA = (T) => 10 ** (4.52 - 731 / (T + 273.15)); // кварц ба аморф цахиур, мг/кг
  // нэг шатлалт flash
  function flash(Ts = +X.p.Tsep, T = Tr(), m = mw()) {
    const hw = hF(T), Tsp = Math.min(Ts, T - 1), x = clamp((hw - hF(Tsp)) / (hG(Tsp) - hF(Tsp)), 0, 1), ms = x * m, Tc = Tcd();
    const h1 = hG(Tsp), s1 = sG(Tsp), x2s = clamp((s1 - sF(Tc)) / (sG(Tc) - sF(Tc)), 0, 1), h2s = hF(Tc) + x2s * (hG(Tc) - hF(Tc));
    let eta = 0.85, h2 = h1; for (let k = 0; k < 4; k++) { h2 = h1 - eta * (h1 - h2s); const x2 = clamp((h2 - hF(Tc)) / (hG(Tc) - hF(Tc)), 0, 1); eta = 0.85 * (1 + x2) / 2; }   // Bauman: 1 % чийг → −1 % η
    const Wg = ms * (h1 - h2) * 0.975 / 1000, par = 0.06 * Wg + 0.02 * ms * 2.2 / 1000 * 30, W = Math.max(0, Wg - par);   // МВт; 6 % хөргөлт/насос, NCG эжектор
    const ssi = CQ(T) / Math.max(0.05, 1 - x) / CA(Tsp), Q = m * (hw - hF(25)) / 1000;
    return { Ts: Tsp, x, ms, h1, h2, h2s, x2s, eta, Wg, W, ssi, p: pSat(Tsp), hw, Q, effU: W / Math.max(1e-6, m * ((hw - hF(25)) - 298.15 * (sF(T) - sF(25))) / 1000) };
  }
  // бинар ORC: пинч ба ууршуулах температур
  function orc(Tev = +X.p.Tev, f = fl(), T = Tr(), m = mw()) {
    const Tc = Tcd(), Te = Math.min(Tev, f.Tc - 5, T - 10), L = f.Lb * Math.max(0, (f.Tc - Te) / (f.Tc - f.Tb)) ** 0.38, phi = L / (L + f.cp * Math.max(0, Te - Tc)), cpb = 4.25;
    if (Te <= Tc + 5) return { Te, W: 0, Q: 0, Tout: T, phi, eta: 0, Wg: 0, L };
    const Tpp = Te + 8, Qe = m * cpb * Math.max(0, T - Tpp); let Q = Qe / Math.max(0.2, phi), Tout = T - Q / (m * cpb);
    if (Tout < 55) { Tout = 55; Q = m * cpb * (T - 55); }
    const eta = 0.6 * (1 - (Tc + 273.15) / (Te + 273.15)) * (1 - 0.25 * clamp((Te - (f.Tc - 30)) / 30, 0, 1)), Wg = Q * eta / 1000, fan = 0.004 * (Q - Q * eta) / 1000 * (1 + clamp(+X.p.Tamb, -30, 30) / 40), W = Math.max(0, Wg * 0.94 - fan);
    return { Te, W, Wg, Q: Q / 1000, Tout, phi, eta, L, fan };
  }
  // газрын дулааны солилцуурын урт (шугам эх үүсвэр, ASHRAE маягийн хоёр хугацаат)
  function ghe(years = 25) {
    const s = so(), Qh = +X.p.Qh * 1000, Tf = -3, Tg = 3, rb = 0.075, Rb = 0.1, Tsup = 45, COP = clamp(0.5 * (Tsup + 273.15) / (Tsup - Tf), 2.5, 5.5), Qg = Qh * (1 - 1 / COP), FLH = 3200;
    const Rg = (t) => E1(rb * rb / (4 * s.a * t)) / (4 * Math.PI * s.k), mo = 30 * 86400, Y = (n) => n * 365 * 86400, qa = Qg * FLH / 8760;
    const L = (Qg * (Rb + Rg(mo)) + qa * (Rg(Y(years)) - Rg(mo))) / (Tg - Tf), nb = Math.ceil(L / 150);
    const tf = (n) => Tg - (Qg * (Rb + Rg(mo)) + qa * (Rg(Y(Math.max(n, 0.1))) - Rg(mo))) / L;    // жилийн хамгийн бага шингэний T
    return { L, nb, COP, Qg, qsp: Qh / L, tf, Tg, s, FLH, Ee: Qh * FLH / COP / 3.6e9 * 3.6 };
  }
  // нөөцийн хуучрал: даралтын уналт (буцаан шахалтгүй) ба хүйтэн усны нэвтрэлт (буцаан шахалттай)
  function life(n) { const r = +X.p.reinj / 100, tbt = 18 / (0.3 + r), meff = mw() * (1 - 0.35 * (1 - r) * (1 - Math.exp(-n / 6))), dT = n > tbt ? r * 0.22 * (Tr() - 70) * (1 - Math.exp(-(n - tbt) / 8)) : 0, T = Tr() - dT;
    const W = sys() === "orc" ? orc(+X.p.Tev, fl(), T, meff).W : flash(+X.p.Tsep, T, meff).W; return { n, T, meff, W, tbt }; }
  const plant = () => (sys() === "orc" ? orc() : flash());

  /* ---------------------------- 3D ---------------------------- */
  X.add(X.box(15.8, 0.03, 7.0, "#c2b59b", { r: 0.95 }), 0, -0.025, 0);
  const gFl = new T.Group(), gOr = new T.Group(), gGh = new T.Group(), gW = new T.Group(); X.g.add(gFl, gOr, gGh, gW);
  // цооногийн ам (Christmas tree) ба буцаан шахах цооног
  const tree = (x, z, hex, tag) => { const g = new T.Group(); g.position.set(x, 0, z); gW.add(g); g.add(X.box(1.0, 0.12, 1.0, "#78716c"));
    const st = X.cyl(0.1, 0.1, 1.5, hex, { m: 0.6 }); g.add(st); [0.5, 0.95].forEach((y) => { const v = X.cyl(0.17, 0.17, 0.12, "#dc2626", { seg: 14 }); v.position.y = y; g.add(v); const hw = X.box(0.4, 0.04, 0.04, "#111827"); hw.position.y = y + 0.1; g.add(hw); });
    const arm = X.cyl(0.07, 0.07, 0.8, hex, { m: 0.6 }); arm.rotation.z = Math.PI / 2; arm.position.set(0.4, 1.2, 0); g.add(arm); X.tag(g, tag); return g; };
  tree(-6.6, -1.6, "#9ca3af", "Үйлдвэрлэлийн цооног (1.5–3 км): ам дээр даралт, энтальпи, зарцуулалт хэмжинэ");
  tree(-6.6, 2.0, "#64748b", "Буцаан шахах цооног — хөргөсөн уусмалыг нөөц рүү буцаана (даралтыг барина)");
  const wplume = plume(X, -6.6, 1.6, -1.6, { n: 22, h: 2.0, s0: 0.06, s1: 0.32, op: 0.22 });
  // сепаратор, уурын турбин-генератор, хөргөх цамхаг
  const sep = X.cyl(0.45, 0.45, 2.2, "#cbd5e1", { m: 0.5, seg: 24 }); sep.position.set(-4.2, 0, -1.6); gFl.add(sep); const sepT = new T.Mesh(new T.SphereGeometry(0.45, 20, 10, 0, TAU, 0, Math.PI / 2), X.mat("#cbd5e1", { m: 0.5 })); sepT.position.set(-4.2, 2.2, -1.6); gFl.add(sepT); X.tag(sep, "Циклон сепаратор: уур / уусмал (T_sep, p_sep)");
  const tb = new T.Group(); tb.position.set(-1.0, 0, -1.6); gFl.add(tb); tb.add(X.box(2.4, 0.5, 1.0, "#475569")); const tcas = X.cyl(0.38, 0.5, 1.2, "#16a34a", { m: 0.5, seg: 24 }); tcas.rotation.z = Math.PI / 2; tcas.position.set(-0.5, 0.95, 0); tb.add(tcas); const gn = X.cyl(0.45, 0.45, 0.9, "#1e3a8a", { m: 0.4 }); gn.rotation.z = Math.PI / 2; gn.position.set(0.65, 0.95, 0); tb.add(gn); X.tag(tb, "Уурын турбин (ханасан уур) — генератор, доор нь конденсатор");
  const ctw = X.lathe([[1.0, 0], [0.7, 1.4], [0.62, 2.0], [0.72, 2.6], [0.001, 2.6]], "#e7e5e4", { seg: 32 }); ctw.position.set(1.9, 0, -1.8); gFl.add(ctw); X.tag(ctw, "Хөргөх цамхаг (конденсатын усыг хөргөнө)");
  const cplume = plume(X, 1.9, 2.6, -1.8, { n: 26, h: 2.2, s0: 0.2, s1: 0.5, op: 0.2 });
  gW.add(X.tube([[-6.2, 1.2, -1.6], [-5.2, 1.4, -1.6], [-4.6, 1.2, -1.6]], 0.08, "#9ca3af")); const stP = X.tube([[-4.2, 2.6, -1.6], [-3.0, 2.2, -1.6], [-1.5, 1.3, -1.6]], 0.08, "#f8fafc"); gFl.add(stP);
  const brP = X.tube([[-4.0, 0.2, -1.4], [-5.0, 0.15, 0.4], [-6.2, 0.15, 1.8]], 0.06, "#b45309"); gW.add(brP);
  const pSt = pulses(X, [[-4.2, 2.6, -1.6], [-3.0, 2.2, -1.6], [-1.5, 1.3, -1.6]], 10, 0.07, "#f8fafc"), pBr = pulses(X, [[-4.0, 0.25, -1.4], [-5.0, 0.2, 0.4], [-6.2, 0.2, 1.8]], 12, 0.06, "#f59e0b"); gFl.add(pSt.mesh); gW.add(pBr.mesh);
  // ORC: ууршуулагч/урьдчилан халаагч, турбин, агаарын конденсатор (сэнсүүд)
  [[-3.0, 0.4, 1.0], [-3.0, 0.4, 1.9]].forEach(([x, y, z], i) => { const sh = X.cyl(0.32, 0.32, 2.0, i ? "#0e7490" : "#b45309", { m: 0.5 }); sh.rotation.z = Math.PI / 2; sh.position.set(x, y, z); gOr.add(sh); X.tag(sh, i ? "Урьдчилан халаагч (уусмал → ажлын бие)" : "Ууршуулагч (пинч ΔT ≥ 8 K)"); });
  const ot = X.cyl(0.3, 0.42, 0.9, "#7c3aed", { m: 0.5 }); ot.rotation.z = Math.PI / 2; ot.position.set(-0.6, 0.6, 1.5); gOr.add(ot); X.tag(ot, "ORC турбин (органик ажлын бие) + генератор");
  const acc = new T.Group(); acc.position.set(2.0, 0, 1.4); gOr.add(acc); [-0.9, 0.9].forEach((x) => [-0.6, 0.6].forEach((z) => { const l = X.box(0.08, 1.6, 0.08, "#64748b"); l.position.set(x, 0, z); acc.add(l); }));
  const deck = X.box(2.2, 0.3, 1.6, "#94a3b8", { m: 0.5 }); deck.position.y = 1.6; acc.add(deck); X.tag(deck, "Агаарын хөргөлттэй конденсатор (ACC) — сэнс");
  const fans = [-0.55, 0.55].map((x) => { const f = new T.Group(); f.position.set(x, 1.93, 0); acc.add(f); for (let k = 0; k < 4; k++) { const b = X.box(0.6, 0.02, 0.12, "#1f2937"); b.rotation.y = k * Math.PI / 4; f.add(b); } return f; });
  const oP = pulses(X, [[-2.0, 0.4, 1.0], [-1.0, 0.6, 1.5], [1.2, 1.7, 1.4], [1.0, 0.3, 1.9], [-2.0, 0.4, 1.9]], 14, 0.05, "#c4b5fd"); gOr.add(oP.mesh);
  gOr.add(X.tube([[-6.2, 1.2, -1.6], [-4.8, 0.5, 0.0], [-4.0, 0.4, 1.0]], 0.06, "#b45309"));
  // GSHP: хөрсний огтлол + U-хоолой, байшин, дулааны насос
  const soilM = own(X, "#8b6b4a", { op: 0.35, r: 0.9 }), blk = new T.Mesh(new T.BoxGeometry(3.2, 2.6, 2.4), soilM); blk.position.set(-4.4, 1.3, 0.4); gGh.add(blk); X.tag(blk, "Хөрсний огтлол (загвар): босоо цооног 100–200 м, U-хоолой, бентонитоор дүүргэсэн");
  const halos = [], hM = own(X, "#3b82f6", { op: 0.3 }); for (let i = 0; i < 4; i++) { const x = -5.4 + i * 0.68; gGh.add(X.tube([[x - 0.06, 2.6, 0.4], [x - 0.06, 0.15, 0.4], [x + 0.06, 0.15, 0.4], [x + 0.06, 2.6, 0.4]], 0.025, i % 2 ? "#2563eb" : "#dc2626", { seg: 20 }));
    const h = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 2.4, 16, 1, true), hM); h.position.set(x, 1.35, 0.4); gGh.add(h); halos.push(h); }
  const house = new T.Group(); house.position.set(-0.8, 0, 0.6); gGh.add(house); house.add(X.box(2.2, 1.4, 1.8, "#f5f5f4")); const rf = new T.Mesh(new T.CylinderGeometry(0.0001, 1.6, 0.9, 4, 1), X.mat("#9a3412")); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.8; rf.position.y = 1.85; house.add(rf); X.tag(house, "Байшин — дулаан хангамж (шалны халаалт 35–45 °C)");
  const hp = X.rbox(0.7, 1.0, 0.6, 0.05, "#e5e7eb"); hp.position.set(1.4, 0, 0.2); house.add(hp); X.tag(hp, "Газрын дулааны насос (brine/water)");
  const gP = pulses(X, [[-4.4, 2.65, 0.4], [-2.5, 0.25, 0.8], [0.6, 0.3, 0.8]], 10, 0.05, "#93c5fd"); gGh.add(gP.mesh);
  const hm = hmi(X, 3.8, 2.4, 5.6, -1.9, -0.25); X.tag(hm.scr.mesh, "HMI: T–s диаграмм, T–Q (пинч), солилцуурын T");
  const lblW = X.label("", [-6.6, 2.6, -1.6]), lblP = X.label("", [-1.0, 3.0, -0.4]);
  [gFl, gOr, house].forEach(shadow);

  function layout() { const s = sys(); gFl.visible = s === "flash"; gOr.visible = s === "orc"; gGh.visible = s === "ghe"; gW.visible = s !== "ghe"; brP.visible = s !== "ghe"; }
  function setChart() {
    if (chartK === "yrs") { X.chartCfg({ x: "Жил", y: sys() === "ghe" ? "T_шингэн, °C" : "Ẇ, МВт · T/10, °C", type: "line", series: sys() === "ghe" ? [{ n: "T_f,min", c: "#2563eb" }] : [{ n: "Ẇ_цэвэр, МВт", c: "#16a34a" }, { n: "T_нөөц/10", c: "#dc2626" }, { n: "ṁ/10, кг/с", c: "#64748b" }], xr: [0, sys() === "ghe" ? 25 : 30], yr: null, lines: sys() === "ghe" ? [{ y: -3, n: "T_f доод хязгаар", c: "#dc2626" }] : [] }); return; }
    if (sys() === "flash") { const P = [], S = []; for (let t = 100; t <= Tr() - 5; t += 2.5) { const f = flash(t); P.push([t, f.W]); S.push([t, f.ssi * 10]); }
      X.chartCfg({ x: "T_sep, °C", y: "Ẇ_цэвэр, МВт", type: "line", series: [{ n: "Ẇ_цэвэр", c: "#16a34a" }, { n: "SSI×10 (цахиур)", c: "#f59e0b" }, { n: "Ажлын цэг", c: "#111827", type: "scatter" }], xr: [100, Math.max(110, Tr())], yr: null, lines: [{ y: 10, n: "SSI = 1", c: "#dc2626" }] });
      X.plotSet(0, P); X.plotSet(1, S); const f = flash(); X.plotSet(2, [[f.Ts, f.W]]); return; }
    if (sys() === "orc") { X.chartCfg({ x: "T_ev, °C", y: "Ẇ_цэвэр, МВт", type: "line", series: Object.values(ORCF).map((f, i) => ({ n: f.n.split(" ")[0], c: ["#2563eb", "#16a34a", "#f59e0b", "#7c3aed"][i] })).concat([{ n: "Ажлын цэг", c: "#111827", type: "scatter" }]), xr: [50, 170], yr: null, lines: [] });
      Object.values(ORCF).forEach((f, i) => { const P = []; for (let t = 50; t <= Math.min(170, f.Tc - 5, Tr() - 10); t += 2.5) P.push([t, orc(t, f).W]); X.plotSet(i, P); }); const o = orc(); X.plotSet(4, [[o.Te, o.W]]); return; }
    const g = ghe(), P = []; for (let n = 0; n <= 25; n += 0.5) P.push([n, g.tf(n)]);
    X.chartCfg({ x: "Жил", y: "T_f,min, °C", type: "line", series: [{ n: "Солилцуурын шингэн T", c: "#2563eb" }], xr: [0, 25], yr: null, lines: [{ y: -3, n: "Хязгаар −3 °C", c: "#dc2626" }, { y: g.Tg, n: "T_газар", c: "#94a3b8" }] }); X.plotSet(0, P);
  }
  function rec(tag) { const s = sys();
    if (s === "flash") { const f = flash(); X.row([tag || "Single-flash", Tr(), mw(), nf(f.Ts, 0), `x ${nf(f.x, 3)}`, nf(f.W, 2), nf(f.effU * 100, 1) + " % (η_II)", `p ${nf(f.p, 0)} кПа · SSI ${nf(f.ssi, 2)}`]); }
    else if (s === "orc") { const o = orc(); X.row([tag || `ORC ${fl().n.split(" ")[0]}`, Tr(), mw(), nf(o.Te, 0), `φ ${nf(o.phi, 2)}`, `${nf(o.Q, 1)} / ${nf(o.W, 2)}`, nf(o.eta * 100, 1) + " %", `T_гарах ${nf(o.Tout, 0)} °C`]); }
    else { const g = ghe(); X.row([tag || "GSHP солилцуур", nf(g.Tg, 0), "—", "T_f −3", `COP ${nf(g.COP, 2)}`, `${nf(g.Qg / 1000, 1)} кВт`, `${nf(g.qsp, 0)} Вт/м`, `L ${nf(g.L, 0)} м · ${g.nb} цооног (${g.s.n})`]); }
  }
  function drawHMI() {
    const s = sys();
    hm.scr.set((g, W, H) => {
      if (s === "flash") { const f = flash(), dome = [], dome2 = []; SAT.forEach((r) => { dome.push([r[4], r[0]]); dome2.unshift([r[5], r[0]]); });
        txt(g, "SINGLE-FLASH: T–s диаграмм", 22, 28, { f: F(24, 800), c: "#e2e8f0" });
        const Tc = Tcd(), s2 = sF(Tc) + clamp((f.h2 - hF(Tc)) / (hG(Tc) - hF(Tc)), 0, 1) * (sG(Tc) - sF(Tc));
        gplot(g, 6, 50, 640, 420, [{ pts: dome.concat(dome2), c: "#94a3b8", w: 2 }, { pts: [[sF(Tr()), Tr()], [sF(Tr()) + f.x * (sG(f.Ts) - sF(f.Ts)) * 0.35, f.Ts]], c: "#f59e0b", w: 3, dash: [8, 6] }, { pts: [[sF(f.Ts), f.Ts], [sG(f.Ts), f.Ts]], c: "#38bdf8", w: 3 }, { pts: [[sG(f.Ts), f.Ts], [s2, Tc]], c: "#4ade80", w: 4 }, { pts: [[s2, Tc], [sF(Tc), Tc]], c: "#60a5fa", w: 3 }],
          { dark: true, fs: 16, xr: [0, 9], yr: [0, 330], xl: "s, кЖ/(кг·K)", yl: "T, °C" });
        const L = [`T_res ${Tr()} °C · h ${nf(f.hw, 0)} кЖ/кг`, `T_sep ${nf(f.Ts, 0)} °C · p ${nf(f.p / 1000, 2)} МПа`, `x = ${nf(f.x, 3)} · ṁ_уур ${nf(f.ms, 1)} кг/с`, `η_т (Bauman) ${nf(f.eta * 100, 1)} %`, `Ẇ ${nf(f.W, 2)} МВт`, `SSI ${nf(f.ssi, 2)}${f.ssi > 1 ? " ⚠" : ""}`];
        L.forEach((t, i) => txt(g, t, 660, 80 + i * 60, { f: FM(19), c: i === 5 && f.ssi > 1 ? "#f87171" : "#f8fafc" })); }
      else if (s === "orc") { const o = orc(), Tc = Tcd();
        txt(g, `БИНАР ORC · ${fl().n}: T–Q (пинч)`, 22, 28, { f: F(24, 800), c: "#e2e8f0" });
        const Qp = o.Q * (1 - o.phi);
        gplot(g, 6, 50, 640, 420, [{ pts: [[0, o.Tout], [o.Q, Tr()]], c: "#f87171", w: 4 }, { pts: [[0, Tc], [Qp, o.Te], [o.Q, o.Te]], c: "#60a5fa", w: 4 }, { pts: [[0, Tc], [o.Q, Tc]], c: "#94a3b8", w: 2, dash: [6, 6] }],
          { dark: true, fs: 16, xr: [0, Math.max(1, o.Q)], yr: [0, Tr() + 10], xl: "Q, МВт", yl: "T, °C" });
        const L = [`T_ev ${nf(o.Te, 0)} °C · T_cond ${nf(Tc, 0)} °C`, `φ (ууршилт/нийт) ${nf(o.phi, 2)}`, `Q ${nf(o.Q, 1)} МВт · T_гарах ${nf(o.Tout, 0)} °C`, `η_цикл ${nf(o.eta * 100, 1)} %`, `Ẇ ${nf(o.W, 2)} МВт`, `T_cr ${fl().Tc} °C · ${fl().safe}`];
        L.forEach((t, i) => txt(g, t, 660, 80 + i * 60, { f: FM(19), c: "#f8fafc" })); }
      else { const gg = ghe(), P = []; for (let n = 0; n <= 25; n += 0.5) P.push([n, gg.tf(n)]);
        txt(g, "ГАЗРЫН ДУЛААНЫ СОЛИЛЦУУР (GSHP)", 22, 28, { f: F(24, 800), c: "#e2e8f0" });
        gplot(g, 6, 50, 640, 420, [{ pts: P, c: "#60a5fa", w: 4 }], { dark: true, fs: 16, xr: [0, 25], xl: "жил", yl: "T_f,min, °C", lines: [{ y: -3, c: "#f87171" }] });
        const L = [`Q_h ${X.p.Qh} кВт · COP ${nf(gg.COP, 2)}`, `Q_газар ${nf(gg.Qg / 1000, 1)} кВт`, `L = ${nf(gg.L, 0)} м`, `${gg.nb} × 150 м цооног`, `q' ${nf(gg.qsp, 0)} Вт/м (Q_h)`, `${gg.s.n} · k ${gg.s.k}`];
        L.forEach((t, i) => txt(g, t, 660, 80 + i * 60, { f: FM(19), c: "#f8fafc" })); }
      if (yrs) chip(g, `${nf(yrs.n, 1)}-р жил`, 24, 500, "#2563eb", "#fff", 20);
    });
    const p = plant(); setL(lblW, s === "ghe" ? "" : `${Tr()} °C · ${mw()} кг/с · h ${nf(hF(Tr()), 0)} кЖ/кг`); setL(lblP, s === "ghe" ? `L ${nf(ghe().L, 0)} м · COP ${nf(ghe().COP, 2)}` : `Ẇ_цэвэр ${nf(p.W, 2)} МВт`);
  }

  const I = {
    title: "Геотермаль эрчим хүч: цооногийн энтальпи, single-flash ба бинар ORC станц, газрын дулааны солилцуурын урт, нөөцийн хуучрал",
    goal: "Цооногийн <b>температур/энтальпи</b>-аас single-flash станцын <b>сепараторын температурыг оновчилж</b> (уурын хэсэг x, Баумангийн дүрэм, <b>цахиурын хуримтлалын индекс</b>) цэвэр чадлыг тооцоолох; бага температуртай нөөцөд <b>бинар ORC</b>-ын ажлын бие ба ууршуулах температурыг пинчийн нөхцөлөөр сонгох; дулааны насосны <b>газрын солилцуурын уртыг</b> хөрсний дулаан дамжуулалтаар тооцоолж Улаанбаатарын хүйтэн хөрсөнд 25 жилийн хөргөлтийг үнэлэх; <b>буцаан шахалт</b>-ын хувиар нөөцийн 30 жилийн хуучралыг загварчлах. (Дулааны насосны COP-ын цикл — «Дулааны насос» табад.)",
    kit: ["Үйлдвэрлэлийн ба буцаан шахах цооног, амны арматур (даралт, T, энтальпи — хоёр фазын урсгал хэмжигч)", "Циклон сепаратор, уурын турбин, конденсатор, хөргөх цамхаг, NCG эжектор", "Бинар ORC модуль (ууршуулагч, урьдчилан халаагч, турбин, ACC)", "Газрын солилцуур: босоо U-хоолой, дулаан дамжуулалтын тест (TRT)", "Ханасан усны хүснэгт (IAPWS-IF97)"],
    theory: "<p><b>Flash:</b> h<sub>w</sub> = h'(T<sub>res</sub>); x = (h<sub>w</sub> − h'(T<sub>sep</sub>))/h<sub>fg</sub>(T<sub>sep</sub>); ṁ<sub>уур</sub> = x·ṁ; турбин: h<sub>2s</sub> = h'(T<sub>c</sub>) + x<sub>2s</sub>·h<sub>fg</sub>, x<sub>2s</sub> = (s''(T<sub>sep</sub>) − s'(T<sub>c</sub>))/s<sub>fg</sub>; Bauman: η<sub>т</sub> = η<sub>хуурай</sub>·(1 + x̄)/2; Ẇ = ṁ<sub>уур</sub>·(h<sub>1</sub> − h<sub>2</sub>)·η<sub>г</sub> − туслах хэрэглээ. T<sub>sep</sub> бага → уур их, гэхдээ уурын энталь бага → <b>оновчтой T<sub>sep</sub> ≈ (T<sub>res</sub> + T<sub>c</sub>)/2</b>.</p>" +
      "<p><b>Цахиур:</b> нөөцөд кварцтай тэнцвэрт: lg C = 5.19 − 1309/T (Fournier); flash-ийн дараа C/(1 − x); аморф цахиурын уусах чадвар lg C = 4.52 − 731/T; SSI = C/C<sub>аморф</sub> &gt; 1 → хоолой, буцаан шахах цооногт хуримтлал → T<sub>sep</sub>-ийн доод хязгаар.</p>" +
      "<p><b>Бинар ORC:</b> пинч: уусмалын T ≥ T<sub>ev</sub> + ΔT<sub>pp</sub>; ууршилтын хувь φ = L/(L + c<sub>p</sub>·(T<sub>ev</sub> − T<sub>c</sub>)) (Ватсон: L = L<sub>b</sub>·((T<sub>cr</sub> − T)/(T<sub>cr</sub> − T<sub>b</sub>))<sup>0.38</sup>); Q = ṁc<sub>p</sub>(T<sub>res</sub> − T<sub>pp</sub>)/φ; η ≈ 0.6·(1 − T<sub>c</sub>/T<sub>ev</sub>). T<sub>ev</sub> өндөр → η өсөх ч авах дулаан буурна → оновч. Агаарын хөргөлт: хүйтэн агаарт T<sub>c</sub> бага (Монголын давуу тал).</p>" +
      "<p><b>Газрын солилцуур</b> (шугам эх үүсвэр): R<sub>g</sub>(t) = E<sub>1</sub>(r<sub>b</sub>²/(4αt))/(4πk); L = [q<sub>max</sub>·(R<sub>b</sub> + R<sub>g</sub>(1 сар)) + q̄·(R<sub>g</sub>(25 жил) − R<sub>g</sub>(1 сар))]/(T<sub>g</sub> − T<sub>f,min</sub>); Q<sub>газар</sub> = Q<sub>h</sub>·(1 − 1/COP). Зөвхөн халаалтад (тэнцвэргүй) газар жил ирэх тусам хөрнө. VDI 4640: 20–80 Вт/м.</p>",
    safety: "Цооногийн ам 2–10 МПа, 150–300 °C — хамгаалалтын хаалт, гэнэтийн уурын гарц (blowout preventer). H₂S хий (ялгаралт, мэдрэгч, хийн маск). Изобутан, пентан шатамхай — Ex бүс, хийн мэдрэгч. Буцаан шахалтын даралтаар газар хөдлөл үүсч болно (хяналт).",
    steps: ["Цооногийн температур ба зарцуулалтаар ам дээрх энтальпийг хэмжих", "Single-flash: T_sep-ийг өөрчилж x, Ẇ-г хэмжиж оновчтой T_sep-ийг олох", "Цахиурын индекс SSI ≤ 1 нөхцөлөөр T_sep-ийн доод хязгаарыг тогтоох", "Бага T-тэй нөөцөд ORC: ажлын бие ба T_ev-ийг сонгож пинчийг шалгах", "Агаарын температурын (өвөл/зун) нөлөөг Ẇ-д үнэлэх", "Газрын солилцуурын уртыг хөрсний төрлөөр тооцоолох", "Буцаан шахалтын хувиар 30 жилийн хуучралыг загварчлах"],
    params: [
      { k: "sys", n: "Систем", opts: [["flash", "Single-flash станц"], ["orc", "Бинар ORC станц"], ["ghe", "Газрын дулааны насос (солилцуур)"]], v: "flash" },
      { k: "Tres", n: "Нөөцийн температур T_res", u: "°C", min: 90, max: 300, step: 5, v: 240 },
      { k: "m", n: "Цооногийн зарцуулалт ṁ", u: "кг/с", min: 10, max: 150, step: 5, v: 60 },
      { k: "Tsep", n: "Сепараторын T_sep", u: "°C", min: 100, max: 220, step: 2, v: 150 },
      { k: "fluid", n: "ORC ажлын бие", opts: Object.entries(ORCF).map(([k, f]) => [k, `${f.n} (T_cr ${f.Tc} °C)`]), v: "ib" },
      { k: "Tev", n: "ORC ууршуулах T_ev", u: "°C", min: 60, max: 160, step: 2, v: 100 },
      { k: "Tamb", n: "Агаарын температур", u: "°C", min: -30, max: 30, step: 1, v: 5 },
      { k: "reinj", n: "Буцаан шахалт", u: "%", min: 0, max: 100, step: 5, v: 80 },
      { k: "Qh", n: "GSHP: барилгын дулааны ачаалал", u: "кВт", min: 5, max: 200, step: 5, v: 30 },
      { k: "soil", n: "GSHP: хөрс/чулуулаг", opts: Object.entries(SOIL).map(([k, s]) => [k, `${s.n} (k ${s.k} Вт/мK)`]), v: "clay" },
    ],
    actions: [{ k: "test", n: "Цооног турших", icon: "search", pri: true }, { k: "opt", n: "Оновчлох / тооцох", icon: "check" }, { k: "cmp", n: "Ажлын бие харьцуулах", icon: "search" }, { k: "yrs", n: "30 жилийн симуляци", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "T_sep, °C", y: "Ẇ, МВт", type: "line", series: [{ n: "Ẇ" }] },
    cols: ["Горим", "T_res, °C", "ṁ, кг/с", "T_sep / T_ev, °C", "x / φ / COP", "Q / Ẇ, МВт", "η", "Тайлбар"],
    view: { pos: [0.0, 7.2, 13.0], target: [-1.2, 1.3, -0.4] },
    reset() { yrs = null; chartK = "opt"; X.act("yrs", { on: false }); X.result(null); layout(); setChart(); dirty = true; },
    onParam(k) {
      if (k === "sys") { layout(); yrs = null; chartK = "opt"; X.act("yrs", { on: false }); }
      if (k === "Tsep") { const f = flash(); if (f.ssi > 1 && !scale) { scale = true; X.note(`SSI = ${nf(f.ssi, 2)} > 1: T_sep ${X.p.Tsep} °C-т уусмал аморф цахиураар хэт ханасан — хоолой, буцаан шахах цооногт хуримтлал үүснэ!`, true); } if (f.ssi <= 1) scale = false; X.step(1); }
      if (k === "Tev" || k === "fluid") { const o = orc(); if (+X.p.Tev > fl().Tc - 5) X.note(`${fl().n}: T_ev ≤ T_cr − 5 = ${nf(fl().Tc - 5, 0)} °C (субкритик) хязгаарлагдлаа.`); X.step(3); if (o.W <= 0) X.note("Цэвэр чадал 0 — T_ev хэт бага (конденсатортой ойр) эсвэл нөөц хэт хүйтэн."); }
      if (k === "Tamb") X.step(4); if (k === "soil" || k === "Qh") X.step(5); if (k === "reinj") X.step(6);
      if (chartK === "opt") setChart(); dirty = true;
    },
    onAction(k) {
      const s = sys();
      if (k === "test") { if (s === "ghe") { const g = ghe(); X.row(["TRT (дулааны хариу тест)", nf(g.Tg, 1), "—", "—", `k ${nf(g.s.k * (1 + 0.04 * R.g()), 2)} Вт/мK`, "—", `R_b ${nf(0.1 * (1 + 0.05 * R.g()), 3)} мK/Вт`, "48 ц, 6 кВт тогтмол халаалт"]); X.step(5); }
        else { const hw = hF(Tr()) * (1 + 0.01 * R.g()), pw = pSat(Tr()) * 0.6; X.row(["Цооногийн туршилт", Tr(), nf(mw() * (1 + 0.02 * R.g()), 1), "—", `h ${nf(hw, 0)} кЖ/кг`, nf(mw() * (hw - hF(25)) / 1000, 1) + " МВт_th", "—", `p_ам ≈ ${nf(pw / 1000, 2)} МПа, кварцын геотермометр ${nf(CQ(Tr()), 0)} мг/кг`]); X.step(0); } }
      else if (k === "opt") { chartK = "opt"; setChart();
        if (s === "flash" && Tr() < 110) X.note("Single-flash-д T_res ≥ 110 °C хэрэгтэй — бага температурт бинар ORC сонго.", true); else if (s === "flash") { let b = null; for (let t = 100; t <= Tr() - 5; t += 1) { const f = flash(t); if (!b || f.W > b.W) b = f; } let bs = null; for (let t = 100; t <= Tr() - 5; t += 1) { const f = flash(t); if (f.ssi <= 1 && (!bs || f.W > bs.W)) bs = f; }
          X.result(`<b>Single-flash оновчлол</b> (T<sub>res</sub> ${Tr()} °C, ṁ ${mw()} кг/с, T<sub>c</sub> ${nf(Tcd(), 0)} °C): термодинамик оновч T<sub>sep</sub> = <b>${nf(b.Ts, 0)} °C</b> (x = ${nf(b.x, 3)}, Ẇ = ${nf(b.W, 2)} МВт); (T<sub>res</sub> + T<sub>c</sub>)/2 = ${nf((Tr() + Tcd()) / 2, 0)} °C.
            ${bs ? `Цахиурын нөхцөлтэй (SSI ≤ 1): T<sub>sep</sub> = <b>${nf(bs.Ts, 0)} °C</b>, Ẇ = ${nf(bs.W, 2)} МВт (−${nf((1 - bs.W / Math.max(1e-6, b.W)) * 100, 1)} %).` : "SSI ≤ 1 нөхцөл хангагдахгүй — pH тохируулга эсвэл бинар станц."}`); X.setParam("Tsep", Math.round((bs || b).Ts / 2) * 2); setChart(); X.step(1); X.step(2); }
        else if (s === "orc") { let b = null; Object.entries(ORCF).forEach(([key, f]) => { for (let t = 50; t <= Math.min(170, f.Tc - 5, Tr() - 10); t += 1) { const o = orc(t, f); if (!b || o.W > b.W) b = Object.assign(o, { key, f }); } });
          X.result(b && b.W > 0 ? `<b>ORC оновчлол</b> (T<sub>res</sub> ${Tr()} °C, T<sub>агаар</sub> ${X.p.Tamb} °C → T<sub>c</sub> ${nf(Tcd(), 0)} °C): хамгийн их Ẇ — <b>${b.f.n}</b>, T<sub>ev</sub> = <b>${nf(b.Te, 0)} °C</b>, Ẇ = ${nf(b.W, 2)} МВт, η = ${nf(b.eta * 100, 1)} %, уусмал ${nf(b.Tout, 0)} °C-т буцна. Эгзэгтэй температур нөөцөөс ~30–40 K доош ажлын бие тохиромжтой.` : "Цэвэр чадал гарахгүй — нөөц хэт хүйтэн.");
          if (b && b.W > 0) { X.setParam("fluid", b.key); X.setParam("Tev", Math.round(b.Te / 2) * 2); } setChart(); X.step(3); }
        else { const g = ghe(); X.result(`<b>Газрын солилцуур</b> (${g.s.n}, k = ${g.s.k} Вт/(м·K), T<sub>g</sub> = ${g.Tg} °C): Q<sub>h</sub> = ${X.p.Qh} кВт, COP ≈ ${nf(g.COP, 2)} → Q<sub>газар</sub> = ${nf(g.Qg / 1000, 1)} кВт; шаардлагатай урт <b>L = ${nf(g.L, 0)} м</b> (${g.nb} × 150 м цооног, хоорондоо ≥ 6 м), хувийн ачаалал ${nf(g.Qg / g.L, 0)} Вт/м газраас. 25 жилийн дараа T<sub>f,min</sub> = ${nf(g.tf(25), 1)} °C — зун нарны коллектороор цэнэглэвэл хөргөлт буурна.`); rec(); X.step(5); } }
      else if (k === "cmp") { if (s === "ghe") { Object.entries(SOIL).forEach(([key, so_]) => { const old = X.p.soil; X.p.soil = key; const g = ghe(); X.row([`Хөрс: ${so_.n}`, nf(g.Tg, 0), "—", "T_f −3", `COP ${nf(g.COP, 2)}`, `${nf(g.Qg / 1000, 1)} кВт`, `${nf(g.qsp, 0)} Вт/м`, `L ${nf(g.L, 0)} м · ${g.nb} цооног`]); X.p.soil = old; }); X.step(5); }
        else Object.entries(ORCF).forEach(([key, f]) => { let b = null; for (let t = 50; t <= Math.min(170, f.Tc - 5, Tr() - 10); t += 1) { const o = orc(t, f); if (!b || o.W > b.W) b = o; } if (b) X.row([`ORC ${f.n}`, Tr(), mw(), nf(b.Te, 0), `φ ${nf(b.phi, 2)}`, `${nf(b.Q, 1)} / ${nf(b.W, 2)}`, nf(b.eta * 100, 1) + " %", `T_cr ${f.Tc} °C · GWP ${f.gwp} · ${f.safe}`]); }), X.step(3); }
      else if (k === "yrs") { if (yrs) { yrs = null; X.act("yrs", { on: false }); } else { yrs = { n: 0, last: -1, E: 0, W0: s === "ghe" ? 0 : plant().W }; chartK = "yrs"; setChart(); X.act("yrs", { on: true }); X.step(6); } }
      else if (k === "rec") rec();
      dirty = true;
    },
    tick(dt) {
      if (yrs) { const s = sys(), n0 = yrs.n; yrs.n += dt * 3; const n = yrs.n, lim = s === "ghe" ? 25 : 30;
        if (s === "ghe") { const g = ghe(); X.plot(0, n, g.tf(n)); { const c = tcol(g.tf(n), -6, 4); if (hM._c !== c) { hM._c = c; hM.color.set(c).convertSRGBToLinear(); } } }
        else { const L = life(n); yrs.E += L.W * dt * 3 * 8760 * 0.92 / 1000; X.plot(0, n, L.W); X.plot(1, n, L.T / 10); X.plot(2, n, L.meff / 10); }
        if (Math.floor(n / 5) !== Math.floor(n0 / 5)) { if (s === "ghe") { const g = ghe(); X.row([`${Math.floor(n)}-р жил`, nf(g.Tg, 0), "—", "—", `COP ${nf(g.COP, 2)}`, "—", "—", `T_f,min ${nf(g.tf(n), 2)} °C`]); } else { const L = life(n); X.row([`${Math.floor(n)}-р жил`, nf(L.T, 1), nf(L.meff, 1), "—", "—", nf(L.W, 2), "—", n > L.tbt ? "хүйтэн усны нэвтрэлт" : "даралтын уналт"]); } }
        if (n >= lim) { if (s !== "ghe") { const L = life(lim); X.result(`<b>30 жилийн хуучрал</b> (буцаан шахалт ${X.p.reinj} %): Ẇ ${nf(yrs.W0, 2)} → ${nf(L.W, 2)} МВт (${nf((L.W / Math.max(1e-6, yrs.W0) - 1) * 100, 0)} %), T<sub>res</sub> ${Tr()} → ${nf(L.T, 1)} °C, ṁ ${mw()} → ${nf(L.meff, 1)} кг/с; хүйтэн нэвтрэлтийн хугацаа ≈ ${nf(L.tbt, 0)} жил; нийт ${nf(yrs.E, 0)} ГВт·ц. Буцаан шахалт даралтыг барина, гэвч цооногийн зай бага бол хүйтэн ус эрт нэвтэрнэ → нэмэлт цооног.`); }
          yrs = null; X.act("yrs", { on: false }); }
        dirty = true; }
      const s = sys(), p = plant(), on = s !== "ghe";
      wplume.set(on ? 0.4 + 0.4 * (s === "flash" ? 1 : 0.2) : 0); wplume.tick(dt); cplume.set(s === "flash" ? clamp(p.W / 20, 0.2, 1) : 0); cplume.tick(dt);
      pSt.set(s === "flash" && p.W > 0.05, 0.6); pSt.tick(dt); pBr.set(on, 0.4); pBr.tick(dt); oP.set(s === "orc" && p.W > 0.01, 0.5); oP.tick(dt); gP.set(s === "ghe", 0.5); gP.tick(dt);
      fans.forEach((f) => (f.rotation.y += dt * (s === "orc" ? 9 : 0))); tcas.rotation.x += dt * (s === "flash" ? 8 : 0);
      if (gT(dt) || (dirty && gC(dt))) { dirty = false; drawHMI(); if (chartK === "opt" && s !== "ghe") setChart(); }
    },
    read() {
      const s = sys();
      if (s === "ghe") { const g = ghe(); return [["Барилгын ачаалал · COP", `${X.p.Qh} кВт · ${nf(g.COP, 2)}`], ["Газраас авах Q", nf(g.Qg / 1000, 2), "кВт"], ["Хөрс · k · α", `${g.s.n} · ${g.s.k} Вт/мK · ${g.s.a * 1e6} мм²/с`], ["T_газар · T_f,min", `${g.Tg} · −3 °C`], ["Шаардлагатай урт L", nf(g.L, 0), "м"], ["Цооногийн тоо (150 м)", String(g.nb)], ["Хувийн ачаалал", `${nf(g.Qg / g.L, 0)} Вт/м (газар)`], ["T_f 25 жилийн дараа", nf(g.tf(25), 2), "°C"], ["Цахилгаан зарцуулалт", nf(+X.p.Qh * g.FLH / g.COP / 1000, 1), "МВт·ц/жил"]]; }
      const f = flash(), o = orc(), L = yrs ? life(yrs.n) : null;
      return [["Цооног: T · h · p_ханалт", `${Tr()} °C · ${nf(f.hw, 0)} кЖ/кг · ${nf(pSat(Tr()) / 1000, 2)} МПа`], ["Дулааны чадал (25 °C хүртэл)", nf(f.Q, 1), "МВт_th"], ["T_cond (агаар + 15 K)", nf(Tcd(), 0), "°C"],
        ["Flash: x · ṁ_уур", `${nf(f.x, 3)} · ${nf(f.ms, 1)} кг/с`], ["Flash: Ẇ_цэвэр · η_II", `${nf(f.W, 2)} МВт · ${nf(f.effU * 100, 1)} %`], ["SSI (аморф цахиур)", `${nf(f.ssi, 2)}${f.ssi > 1 ? " ⚠ хуримтлал" : " ✔"}`],
        ["ORC: T_ev · φ", `${nf(o.Te, 0)} °C · ${nf(o.phi, 2)}`], ["ORC: Q · η · Ẇ", `${nf(o.Q, 1)} МВт · ${nf(o.eta * 100, 1)} % · ${nf(o.W, 2)} МВт`], ["ORC: уусмал буцах T", nf(o.Tout, 0), "°C"]].concat(L ? [["Жил · T_res · Ẇ", `${nf(L.n, 1)} · ${nf(L.T, 1)} °C · ${nf(L.W, 2)} МВт`]] : []);
    },
    busy: () => !!yrs,
    snap: () => ({ chartK }),
    load(s) { if (s && s.chartK === "opt") { chartK = "opt"; setChart(); } dirty = true; },
  };
  return I;
};

/* ======================= bio — биомасс: түлшний шинж, шаталт ба хийжүүлэлт, CHP, ялгарал ======================= */
// элементийн шинжилгээ (хуурай, %), үнс %, HHV_хуурай МДж/кг, анхдагч чийг %
const BFUEL = { chip: { n: "Модны жижиглэсэн түлш (нарс)", C: 50.5, H: 6.1, O: 42.6, N: 0.2, S: 0.02, A: 0.6, HHV: 20.2, w: 35 }, pel: { n: "Модны пеллет (EN plus A1)", C: 50.3, H: 6.0, O: 43.0, N: 0.1, S: 0.01, A: 0.5, HHV: 20.1, w: 8 },
  straw: { n: "Улаанбуудайн сүрэл", C: 46.5, H: 5.8, O: 40.5, N: 0.6, S: 0.1, A: 6.5, HHV: 18.6, w: 15 }, dung: { n: "Аргал (үхрийн хатсан баас)", C: 38.0, H: 5.0, O: 30.0, N: 1.6, S: 0.3, A: 25.1, HHV: 15.0, w: 12 },
  sax: { n: "Заг (говийн бут)", C: 48.0, H: 5.9, O: 40.3, N: 0.8, S: 0.05, A: 4.9, HHV: 18.5, w: 18 } };
const FILT = { none: { n: "Шүүлтүүргүй", e: 0 }, cyc: { n: "Циклон", e: 0.75 }, mcyc: { n: "Олон циклон", e: 0.85 }, esp: { n: "Цахилгаан шүүлтүүр (ESP)", e: 0.98 }, bag: { n: "Даавуун шүүлтүүр", e: 0.995 } };
const LIM = { CO: 500, PM: 50, NOx: 500 };   // мг/Нм³, 6 % O₂ (MCP 2015/2193-ийн жишээ, 1–5 МВт)

ME.bio = (X) => {
  const R = rng(8080), gT = gate(4), gC = gate(4);
  let chartK = "lam", dirty = true, anal = null, chips = [];
  const fu = () => BFUEL[X.p.fuel] || BFUEL.chip, w = () => +X.p.w / 100, mode = () => X.p.mode, lam = () => +X.p.lam, ER = () => +X.p.ER;
  const lhvD = (f = fu()) => f.HHV - 21.98 * f.H / 100;                         // МДж/кг хуурай
  const lhvAR = (f = fu(), ww = w()) => lhvD(f) * (1 - ww) - 2.44 * ww;        // ДИ = ДИ_хуурай(1 − w) − 2.44w
  const Ast = (f = fu()) => 11.51 * f.C / 100 + 34.3 * (f.H / 100 - f.O / 800) + 4.31 * f.S / 100; // кг агаар/кг хуурай
  // шаталт (1 кг хуурай түлшинд)
  function comb(L = lam(), f = fu(), ww = w()) {
    const A = Ast(f), wd = ww / (1 - ww), CO2 = 3.664 * f.C / 100, H2O = 8.937 * f.H / 100 + wd, N2 = 0.767 * L * A + f.N / 100, O2 = 0.233 * (L - 1) * A, SO2 = 2 * f.S / 100;
    const Vd = CO2 / 1.977 + N2 / 1.2506 + O2 / 1.429 + SO2 / 2.93, Vw = Vd + H2O / 0.804, o2 = O2 / 1.429 / Vd * 100, co2 = CO2 / 1.977 / Vd * 100;
    const corr = (21 - 6) / Math.max(0.5, 21 - o2), coppm = (60 + 6000 * Math.exp(-(L - 1) / 0.12) + 40 * Math.exp((L - 1.9) / 0.25)) * (1 + 3 * Math.max(0, ww - 0.35));
    const CO = coppm * 1.25 * corr, mfg = CO2 + H2O + N2 + O2 + SO2, Ein = lhvAR(f, ww) / (1 - ww), Tst = +X.p.Tst;
    const qst = mfg * 1.08 * (Tst - 15) / 1000 / Ein, qco = coppm * 1e-6 * Vd * 12.63 / Ein, qc = f.A / 100 * 0.05 * 32.8 * (1 + 4 * Math.exp(-(L - 1) / 0.1)) / Ein, qr = 0.015;
    const eta = clamp(1 - qst - qco - qc - qr, 0, 0.99), PMr = f.A / 100 * 0.3 * 1e6 / Vd * corr, PM = PMr * (1 - (FILT[X.p.filt] || FILT.none).e), NOx = f.N / 100 * 0.3 * 46 / 14 * 1e6 / Vd * corr;
    const Tad = 15 + Ein * 1000 * (1 - qco - qc) / (mfg * 1.25);
    return { L, A, Vd, Vw, o2, co2, coppm, CO, mfg, qst, qco, qc, qr, eta, PMr, PM, NOx, Ein, Tad };
  }
  // хийжүүлэгч (доошоо урсгалтай): ER → syngas найрлага (хуурай эзэлхүүн %)
  function gasif(er = ER(), f = fu(), ww = w()) {
    const d = er - 0.28, dw = ww - 0.12; let CO = 24 - 40 * d - 25 * dw, H2 = 17 - 30 * d + 10 * dw, CH4 = 2.5 - 6 * d, CO2 = 11 + 25 * d + 30 * dw;
    CO = Math.max(0.5, CO); H2 = Math.max(0.5, H2); CH4 = Math.max(0.2, CH4); CO2 = Math.max(1, CO2); const N2 = Math.max(10, 100 - CO - H2 - CH4 - CO2);
    const LHVg = (12.63 * CO + 10.79 * H2 + 35.81 * CH4) / 100, air = er * Ast(f), Y = air * 0.767 / 1.2506 / (N2 / 100), Ein = lhvAR(f, ww) / (1 - ww), CGE = clamp(Y * LHVg / Ein, 0, 0.9);
    const Tg = 650 + 1600 * (er - 0.2) - 800 * (ww - 0.1), tar = 0.05 + 3 * Math.exp(-(Tg - 700) / 60);
    return { CO, H2, CH4, CO2, N2, LHVg, Y, CGE, Tg, tar, Ein, air };
  }
  // CHP тэнцэл (түлшний оролтын хувь)
  function chp() {
    const Pf = +X.p.Pf, mfuel = Pf / Math.max(0.5, lhvAR()) ;   // кг/с нойтон
    if (mode() === "gas") { const g = gasif(), el = g.CGE * 0.33, th = g.CGE * 0.45, eng = g.CGE - el - th; return { Pf, mfuel, el, th, loss: [["Хийжүүлэлт (1 − CGE)", 1 - g.CGE], ["Хөдөлгүүрийн алдагдал", eng]], g }; }
    const c = comb(), el = c.eta * 0.24, th = c.eta - el - 0.02 * c.eta; return { Pf, mfuel, el, th, loss: [["Утааны алдагдал", c.qst], ["Дутуу шаталт (CO + C)", c.qco + c.qc], ["Цацраг", c.qr], ["Конденсатор/турбин", c.eta - el - th]], c };
  }

  /* ---------------------------- 3D ---------------------------- */
  X.add(X.box(15.8, 0.03, 7.0, "#bdb6a6", { r: 0.95 }), 0, -0.025, 0);
  const pile = X.lathe([[1.3, 0], [0.9, 0.5], [0.35, 1.0], [0.001, 1.1]], "#8b5a2b", { seg: 24, r: 1 }); X.add(pile, -6.6, 0, 1.4); const pileM = pile.material; X.tag(pile, "Түлшний талбай (чийг, үнсийг дээжлэн шинжилнэ)");
  const belt = X.box(3.6, 0.08, 0.5, "#374151"); belt.rotation.z = 0.42; X.add(belt, -4.6, 1.05, 1.0); X.tag(belt, "Тэжээлийн туузан дамжуулагч (шнек тун тохируулна)");
  const NC = 26, cim = new T.InstancedMesh(new T.BoxGeometry(0.12, 0.07, 0.1), X.mat("#a0703a"), NC); X.g.add(cim); chips = Array.from({ length: NC }, (_, i) => i / NC); const m4 = new T.Matrix4(), q4 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), 0.42), vv = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  // шатаах зуух + уурын бойлер
  const gB = new T.Group(), gG = new T.Group(); X.g.add(gB, gG);
  const furn = X.rbox(2.4, 2.4, 1.8, 0.06, "#7c2d12", { r: 0.8 }); furn.position.set(-2.2, 0, 0.2); gB.add(furn); X.tag(furn, "Шаталтын камер (хөдөлгөөнт сараалж), анхдагч/хоёрдогч агаар — λ");
  const win = new T.Mesh(new T.PlaneGeometry(0.9, 0.5), basic(X, { c: "#ff8a1f" })); win.position.set(-2.2, 0.7, 1.11); gB.add(win);
  const flG = new T.Group(); flG.position.set(-2.2, 0.35, 0.3); gB.add(flG); const flM = basic(X, { c: "#ff9d3d", op: 0.55, add: true }), fl2M = basic(X, { c: "#ffd27a", op: 0.6, add: true });
  const flames = [[-0.5, 0], [0, 0.2], [0.5, -0.1], [-0.2, -0.3], [0.3, 0.35]].map(([x, z], i) => { const c = new T.Mesh(new T.ConeGeometry(0.22, 1.0, 12, 1, true), i % 2 ? fl2M : flM); c.position.set(x, 0.5, z); flG.add(c); return c; });
  const drum = X.cyl(0.32, 0.32, 2.2, "#94a3b8", { m: 0.6 }); drum.rotation.z = Math.PI / 2; drum.position.set(-2.2, 2.75, 0.2); gB.add(drum); X.tag(drum, "Уурын бөмбөр (4 МПа, 400 °C хэт халаагч)");
  const conv = X.box(0.9, 2.6, 1.4, "#57534e"); conv.position.set(-0.4, 0, 0.2); gB.add(conv); X.tag(conv, "Конвектив хэсэг, экономайзер — утааны T");
  const turb = new T.Group(); turb.position.set(1.0, 0, 2.2); gB.add(turb); turb.add(X.box(1.8, 0.4, 0.8, "#475569")); const tc = X.cyl(0.25, 0.38, 0.8, "#16a34a", { m: 0.5 }); tc.rotation.z = Math.PI / 2; tc.position.set(-0.3, 0.75, 0); turb.add(tc); const gn = X.cyl(0.32, 0.32, 0.6, "#1e3a8a", { m: 0.4 }); gn.rotation.z = Math.PI / 2; gn.position.set(0.5, 0.75, 0); turb.add(gn); X.tag(turb, "Уурын турбин — генератор (CHP), гаргалтын дулаан → дулааны сүлжээ");
  // хийжүүлэгч + хийн хөдөлгүүр
  const rea = X.cyl(0.55, 0.55, 2.6, "#64748b", { m: 0.5 }); rea.position.set(-2.4, 0.5, 0.2); gG.add(rea); const cone = X.cyl(0.55, 0.15, 0.5, "#475569", { m: 0.5 }); cone.rotation.x = Math.PI; cone.position.set(-2.4, 0.5, 0.2); gG.add(cone); X.tag(rea, "Доошоо урсгалтай (downdraft) хийжүүлэгч: хатаах → пиролиз → исэлдэх (хоолой) → ангижрах; ER");
  const hop = X.cyl(0.7, 0.4, 0.6, "#334155"); hop.position.set(-2.4, 3.1, 0.2); gG.add(hop); const thrM = own(X, "#7f1d1d", { e: "#ff5a1f", ei: 1 }); const thrR = new T.Mesh(new T.TorusGeometry(0.57, 0.06, 8, 30), thrM); thrR.rotation.x = Math.PI / 2; thrR.position.set(-2.4, 1.2, 0.2); gG.add(thrR);
  const cyc = X.cyl(0.25, 0.25, 1.4, "#94a3b8", { m: 0.5 }); cyc.position.set(-0.9, 0.3, 0.2); gG.add(cyc); const cyc2 = X.cyl(0.25, 0.06, 0.4, "#94a3b8"); cyc2.rotation.x = Math.PI; cyc2.position.set(-0.9, 0.3, 0.2); gG.add(cyc2); X.tag(cyc, "Хий цэвэрлэгээ: циклон, скруббер, давирхайн шүүлтүүр");
  const eng = new T.Group(); eng.position.set(1.0, 0, 1.9); gG.add(eng); eng.add(X.rbox(1.6, 0.9, 0.9, 0.06, "#15803d")); const fw = X.cyl(0.35, 0.35, 0.1, "#111827"); fw.rotation.z = Math.PI / 2; fw.position.set(0.85, 0.5, 0); eng.add(fw); X.tag(eng, "Хийн поршент хөдөлгүүр-генератор (syngas), утаа ба хөргөлтийн дулааг ашиглана");
  const flare = new T.Mesh(new T.ConeGeometry(0.1, 0.45, 10, 1, true), basic(X, { c: "#ffb347", op: 0.7, add: true })); flare.position.set(-0.9, 2.2, -1.0); gG.add(flare); gG.add(X.cyl(0.04, 0.04, 2.0, "#64748b").translateX(-0.9).translateZ(-1.0));
  X.g.add(X.tube([[-1.85, 1.2, 0.2], [-1.2, 1.4, 0.2], [-0.9, 1.0, 0.2]], 0.06, "#78716c"));
  // шүүлтүүр, яндан, утааны шинжлүүр
  const esp = X.box(1.0, 1.8, 1.0, "#cbd5e1"); X.add(esp, 1.4, 0, -1.4); X.tag(esp, "Тоосны шүүлтүүр (сонголтоор: циклон / ESP / даавуун)");
  const chim = X.cyl(0.22, 0.3, 5.2, "#9ca3af", { m: 0.4 }); X.add(chim, 2.8, 0, -1.6); X.tag(chim, "Яндан (утааны шинжлүүрийн цэг)");
  X.g.add(X.tube([[-0.4, 2.4, -0.3], [0.6, 2.2, -1.2], [1.0, 1.6, -1.4]], 0.12, "#57534e"), X.tube([[1.9, 0.6, -1.4], [2.5, 0.4, -1.6]], 0.12, "#57534e"));
  const smoke = plume(X, 2.8, 5.3, -1.6, { n: 36, h: 2.6, s0: 0.1, s1: 0.55, op: 0.3, dx: 1.4 });
  const ana = X.device({ w: 1.3, h: 0.9, d: 0.5, color: "#fef3c7", screen: { w: 1.1, h: 0.5, y: 0.6, px: 340, bg: "#04120b", fg: "#86efac" }, label: "Утааны шинжлүүр", labelY: 0.15 }); X.add(ana.g, 3.9, 0, -0.6, -0.3); X.tag(ana.g, "Утааны хийн шинжлүүр: O₂, CO₂, CO, NOx, T_утаа, тоос");
  const dhP = pulses(X, [[1.9, 0.3, 2.2], [4.0, 0.2, 2.6], [7.4, 0.2, 2.6]], 12, 0.06, "#f87171"); X.g.add(dhP.mesh, X.tube([[1.9, 0.25, 2.2], [4.0, 0.15, 2.6], [7.4, 0.15, 2.6]], 0.06, "#b91c1c"));
  const hm = hmi(X, 3.8, 2.4, 5.7, -1.9, -0.25); X.tag(hm.scr.mesh, "HMI: энергийн тэнцэл (Sankey), ялгарал, syngas");
  const lblF = X.label("", [-4.8, 2.1, 1.3]), lblB = X.label("", [-2.2, 3.6, 0.2]);
  [gB, gG, esp].forEach(shadow);

  function layout() { const g = mode() === "gas"; gB.visible = !g; gG.visible = g; const c = 0.35 + 0.65 * (1 - clamp(w() / 0.6, 0, 1)); pileM.color.setRGB(0.55 * c, 0.35 * c, 0.17 * c); }
  function setChart() {
    if (chartK === "er") { const P = { CO: [], H2: [], CH4: [], CO2: [], L: [], C: [] }; for (let e = 0.15; e <= 0.5; e += 0.01) { const g = gasif(e); P.CO.push([e, g.CO]); P.H2.push([e, g.H2]); P.CH4.push([e, g.CH4]); P.CO2.push([e, g.CO2]); P.L.push([e, g.LHVg * 5]); P.C.push([e, g.CGE * 100]); }
      X.chartCfg({ x: "ER (агаарын харьцаа)", y: "Хийн найрлага, % · LHV×5 · CGE %", type: "line", series: [{ n: "CO", c: "#dc2626" }, { n: "H₂", c: "#2563eb" }, { n: "CH₄", c: "#16a34a" }, { n: "CO₂", c: "#64748b" }, { n: "LHV×5, МДж/Нм³", c: "#f59e0b" }, { n: "CGE, %", c: "#7c3aed" }], xr: [0.15, 0.5], yr: [0, 90], lines: [{ x: ER(), c: "#111827" }] });
      ["CO", "H2", "CH4", "CO2", "L", "C"].forEach((k, i) => X.plotSet(i, P[k])); return; }
    if (chartK === "bal") { const b = chp(); X.chartCfg({ x: "", y: "Түлшний энергийн %", type: "bar", series: [], lines: [], xr: null, yr: [0, 100] });
      X.bars([["Цахилгаан", +(b.el * 100).toFixed(1), "#2563eb"], ["Дулаан", +(b.th * 100).toFixed(1), "#dc2626"], ...b.loss.map(([n, v]) => [n.split(" ")[0], +(v * 100).toFixed(1), "#94a3b8"])]); return; }
    if (chartK === "w") { const P = [], E = []; for (let x = 0; x <= 60; x += 2) { P.push([x, lhvAR(fu(), x / 100)]); E.push([x, comb(lam(), fu(), x / 100).eta * 20]); }
      X.chartCfg({ x: "Чийг w, %", y: "ДИ_ажлын, МДж/кг · η×20", type: "line", series: [{ n: "ДИ = ДИ_хуурай(1−w) − 2.44w", c: "#b45309" }, { n: "η_бойлер ×20", c: "#2563eb" }], xr: [0, 60], yr: [0, 22], lines: [{ x: +X.p.w, c: "#111827" }] }); X.plotSet(0, P); X.plotSet(1, E); return; }
    const E = [], C = []; for (let l = 1.05; l <= 3.0; l += 0.05) { const c = comb(l); E.push([l, c.eta * 100]); C.push([l, Math.min(100, c.CO / 50)]); }
    X.chartCfg({ x: "λ (илүүдэл агаар)", y: "η, % · CO/50 мг/Нм³", type: "line", series: [{ n: "η_бойлер, %", c: "#2563eb" }, { n: "CO/50 (6 % O₂)", c: "#dc2626" }, { n: "Ажлын цэг", c: "#111827", type: "scatter" }], xr: [1, 3], yr: [0, 100], lines: [{ y: LIM.CO / 50, n: "CO хязгаар", c: "#f59e0b" }] });
    X.plotSet(0, E); X.plotSet(1, C); const c = comb(); X.plotSet(2, [[c.L, c.eta * 100]]);
  }
  function rec(tag) { const b = chp(), f = fu();
    if (mode() === "gas") { const g = b.g; X.row([tag || `Хийжүүлэгч ER ${ER()}`, `${X.p.w} %`, nf(lhvAR(), 2), `CO ${nf(g.CO, 1)} H₂ ${nf(g.H2, 1)} CH₄ ${nf(g.CH4, 1)} %`, `${nf(g.LHVg, 2)} МДж/Нм³`, nf(g.CGE * 100, 1), `${nf(b.el * 100, 1)} / ${nf(b.th * 100, 1)}`, `T ${nf(g.Tg, 0)} °C, давирхай ${nf(g.tar, 2)} г/Нм³`, nf(b.mfuel * 3.6, 2)]); }
    else { const c = b.c; X.row([tag || `Шаталт λ ${nf(c.L, 2)}`, `${X.p.w} %`, nf(lhvAR(), 2), `O₂ ${nf(c.o2, 1)} CO₂ ${nf(c.co2, 1)} %`, `CO ${nf(c.CO, 0)} · тоос ${nf(c.PM, 0)} мг/Нм³`, nf(c.eta * 100, 1), `${nf(b.el * 100, 1)} / ${nf(b.th * 100, 1)}`, `NOx ${nf(c.NOx, 0)} мг/Нм³ · ${f.n.split(" ")[0]}`, nf(b.mfuel * 3.6, 2)]); }
  }
  function drawHMI() {
    const b = chp(), g = mode() === "gas";
    hm.scr.set((cx, W, H) => {
      txt(cx, g ? "ХИЙЖҮҮЛЭГЧ + ХИЙН ХӨДӨЛГҮҮР (CHP)" : "БИОМАССЫН БОЙЛЕР + УУРЫН ТУРБИН (CHP)", 22, 28, { f: F(24, 800), c: "#e2e8f0" });
      // Sankey маягийн туузан тэнцэл
      const x0 = 30, y0 = 70, Hh = 360; let y = y0; cx.fillStyle = "#f59e0b"; cx.fillRect(x0, y0, 60, Hh); txt(cx, `Түлш ${nf(b.Pf, 1)} МВт`, x0, y0 + Hh + 24, { f: F(18, 800), c: "#fbbf24" });
      const parts = [["Цахилгаан", b.el, "#60a5fa"], ["Дулаан", b.th, "#f87171"], ...b.loss.map(([n, v]) => [n, v, "#64748b"])];
      parts.forEach(([n, v, c]) => { const h = Math.max(2, v * Hh); cx.fillStyle = c; cx.globalAlpha = 0.85; cx.beginPath(); cx.moveTo(x0 + 60, y); cx.bezierCurveTo(x0 + 220, y, x0 + 220, y + (y - y0) * 0.2, x0 + 360, y + (y - y0) * 0.2); cx.lineTo(x0 + 360, y + (y - y0) * 0.2 + h); cx.bezierCurveTo(x0 + 220, y + (y - y0) * 0.2 + h, x0 + 220, y + h, x0 + 60, y + h); cx.closePath(); cx.fill(); cx.globalAlpha = 1;
        txt(cx, `${n} ${nf(v * 100, 1)} %`, x0 + 370, y + (y - y0) * 0.2 + h / 2, { f: F(17, 700), c: "#e2e8f0" }); y += h; });
      const L = g ? [`ER ${ER()} · T ${nf(b.g.Tg, 0)} °C`, `CO ${nf(b.g.CO, 1)} H₂ ${nf(b.g.H2, 1)} CH₄ ${nf(b.g.CH4, 1)} %`, `LHV ${nf(b.g.LHVg, 2)} МДж/Нм³`, `CGE ${nf(b.g.CGE * 100, 1)} %`, `Давирхай ${nf(b.g.tar, 2)} г/Нм³`]
        : [`λ ${nf(b.c.L, 2)} · O₂ ${nf(b.c.o2, 1)} %`, `CO ${nf(b.c.CO, 0)} мг/Нм³`, `Тоос ${nf(b.c.PM, 0)} мг/Нм³`, `NOx ${nf(b.c.NOx, 0)} мг/Нм³`, `η_бойлер ${nf(b.c.eta * 100, 1)} %`];
      L.forEach((t, i) => txt(cx, t, 700, 90 + i * 56, { f: FM(19), c: "#f8fafc" }));
      txt(cx, `Түлш ${nf(b.mfuel * 3.6, 2)} т/ц · ${nf(b.mfuel * 86.4, 1)} т/хоног · ДИ ${nf(lhvAR(), 2)} МДж/кг`, 22, 600, { f: F(19, 700), c: "#cbd5e1" });
      if (!g && (b.c.CO > LIM.CO || b.c.PM > LIM.PM)) chip(cx, b.c.CO > LIM.CO ? "CO ХЯЗГААР ХЭТЭРСЭН" : "ТООС ХЯЗГААР ХЭТЭРСЭН", 700, 400, "#dc2626", "#fff", 18);
    });
    if (!g) { const c = b.c; setL(ana.scr, [`O2 ${nf(c.o2, 1)}% CO2 ${nf(c.co2, 1)}%`, `CO ${nf(c.CO, 0)} PM ${nf(c.PM, 0)}`]); } else setL(ana.scr, [`syngas ${nf(b.g.LHVg, 2)} МДж/Нм³`, `CO ${nf(b.g.CO, 0)}% H2 ${nf(b.g.H2, 0)}%`]);
    setL(lblF, `${fu().n} · w ${X.p.w} % · ДИ ${nf(lhvAR(), 2)} МДж/кг`); setL(lblB, `${nf(b.el * b.Pf, 2)} МВт_э · ${nf(b.th * b.Pf, 2)} МВт_д`);
  }

  const I = {
    title: "Биомасс эрчим хүч: түлшний чийг, үнс, илчлэг, шаталт (λ) ба хийжүүлэлт (ER), CHP-ийн энергийн тэнцэл, ялгарал, түлшний зарцуулалт",
    goal: "Биотүлшний (мод, пеллет, сүрэл, <b>аргал</b>, заг) <b>чийг, үнс, илчлэг</b>-ийг шинжилж ажлын илчлэгийг <b>ДИ = ДИ<sub>хуурай</sub>(1 − w) − 2.44w</b>-ээр тооцоолох; элементийн найрлагаас <b>стехиометрийн агаар</b>, утааны эзэлхүүнийг гаргаж <b>илүүдэл агаар λ</b>-ийн CO, O₂, бойлерын η-д үзүүлэх нөлөөг (U хэлбэрийн муруй) тогтоох, O₂-ийн тохируулгаар оновчлох; <b>хийжүүлэгчийн ER</b>-ээс syngas-ын найрлага, LHV, хүйтэн хийн η (CGE)-г гаргах; <b>CHP</b>-ийн цахилгаан/дулааны тэнцэл, <b>ялгарал</b> (CO, тоос, NOx)-ыг хязгаартай харьцуулж шүүлтүүр сонгох; түлшний зарцуулалтыг тооцоолох. (Биохийн реактор, бомбон калориметрийн туршилт — бусад табад.)",
    kit: ["Түлшний дээж: жижиглэсэн мод, пеллет, сүрэл, аргал, заг", "Хатаах шүүгээ (105 °C), муфель зуух (550 °C), бомбон калориметр", "1–10 МВт сараалжтай бойлер + уурын турбин (CHP) / доошоо урсгалтай хийжүүлэгч + хийн хөдөлгүүр", "Утааны хийн шинжлүүр (O₂, CO₂, CO, NOx), тоосны изокинетик дээж авагч", "Циклон, ESP, даавуун шүүлтүүр"],
    theory: "<p><b>Илчлэг:</b> ДИ<sub>хуурай</sub> = ДД<sub>хуурай</sub> − 21.98·H (H — хуурай массын хувь); ажлын: <b>ДИ = ДИ<sub>хуурай</sub>·(1 − w) − 2.44·w</b> МДж/кг (2.44 — 25 °C-ийн усны ууршилтын дулаан). Чийг 50 % бол илчлэг хоёр дахин буурна.</p>" +
      "<p><b>Стехиометр:</b> A<sub>st</sub> = 11.51·C + 34.3·(H − O/8) + 4.31·S кг/кг (модонд ≈ 6.1); утаа: CO₂ = 3.664·C, H₂O = 8.94·H + w/(1−w), N₂ = 0.767·λ·A<sub>st</sub>, O₂ = 0.233·(λ − 1)·A<sub>st</sub>; O₂ ≈ 21·(λ − 1)/λ %. Ялгарлыг 6 % O₂-д хөрвүүлнэ: C<sub>6</sub> = C·(21 − 6)/(21 − O₂).</p>" +
      "<p><b>Бойлерын η</b> (урвуу арга): η = 1 − q<sub>утаа</sub> − q<sub>CO</sub> − q<sub>C</sub> − q<sub>цацраг</sub>, q<sub>утаа</sub> = m<sub>утаа</sub>·c<sub>p</sub>·(T<sub>утаа</sub> − T<sub>а</sub>)/ДИ. λ бага → CO, дутуу шаталт; λ их → утааны алдагдал → оновчтой λ ≈ 1.4–1.7 (сараалж).</p>" +
      "<p><b>Хийжүүлэлт:</b> ER = агаар/стехиометр (0.2–0.4); исэлдэлт C + O₂ → CO₂, ангижрах C + CO₂ → 2CO, C + H₂O → CO + H₂. ER өсөхөд T өсч давирхай буурах ч N₂, CO₂ нэмэгдэж LHV буурна. LHV<sub>хий</sub> = 12.63·CO + 10.79·H₂ + 35.81·CH₄ (МДж/Нм³, эзэлхүүний хувиар); CGE = Y·LHV<sub>хий</sub>/ДИ<sub>түлш</sub>.</p>" +
      "<p><b>CHP:</b> η<sub>э</sub> + η<sub>д</sub> ≤ η<sub>бойлер</sub>; түлшний зарцуулалт ṁ = P<sub>түлш</sub>/ДИ. Тоос = үнс × нисдэг хэсэг (≈ 30 %)/V<sub>утаа</sub> × (1 − η<sub>шүүлтүүр</sub>).</p>",
    safety: "Хийжүүлэгчийн хий CO агуулна (үхлийн хортой) — CO мэдрэгч, агааржуулалт, гал асаахын өмнө азотоор үлээх. Тоос (модны) тэсрэх аюултай — оч, статик цэнэг. Бойлерын даралтат сав — аюулгүйн хавхлага. Халуун үнс, давирхай — түлэгдэх.",
    steps: ["Түлшний дээжийн чийг, үнс, илчлэгийг шинжлэх", "Чийгийг өөрчилж ажлын илчлэгийн өөрчлөлтийг томьёогоор шалгах", "λ-г өөрчилж O₂, CO, η-г утааны шинжлүүрээр хэмжих", "O₂-ийн тохируулгаар оновчтой λ-г тогтоох", "Хийжүүлэгчид ER-ийг өөрчилж syngas-ын найрлага, CGE-г бүртгэх", "CHP-ийн энергийн тэнцэл ба түлшний зарцуулалтыг тооцоолох", "Тоос, CO-г хязгаартай харьцуулж шүүлтүүр сонгох"],
    params: [
      { k: "fuel", n: "Биотүлш", opts: Object.entries(BFUEL).map(([k, f]) => [k, f.n]), v: "chip" },
      { k: "w", n: "Чийг w (ажлын масс)", u: "%", min: 5, max: 60, step: 1, v: 35 },
      { k: "mode", n: "Технологи", opts: [["comb", "Шатаах зуух + уурын турбин"], ["gas", "Хийжүүлэгч + хийн хөдөлгүүр"]], v: "comb" },
      { k: "lam", n: "Илүүдэл агаар λ", min: 1.05, max: 3.0, step: 0.05, v: 1.6 },
      { k: "ER", n: "Хийжүүлэгчийн ER", min: 0.15, max: 0.5, step: 0.01, v: 0.28 },
      { k: "Pf", n: "Түлшний чадал (оролт)", u: "МВт", min: 0.5, max: 20, step: 0.5, v: 5 },
      { k: "Tst", n: "Утааны температур", u: "°C", min: 90, max: 260, step: 5, v: 160 },
      { k: "filt", n: "Тоосны шүүлтүүр", opts: Object.entries(FILT).map(([k, f]) => [k, `${f.n}${f.e ? ` (η ${f.e * 100} %)` : ""}`]), v: "mcyc" },
    ],
    actions: [{ k: "anal", n: "Түлш шинжлэх", icon: "search", pri: true }, { k: "scan", n: "λ / ER скан", icon: "search" }, { k: "o2", n: "O₂ тохируулга (оновчлох)", icon: "zap" }, { k: "bal", n: "Энергийн тэнцэл", icon: "check" }, { k: "dry", n: "Түлш хатаах (−10 %)", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "λ", y: "η", type: "line", series: [{ n: "η" }] },
    cols: ["Горим", "Чийг", "ДИ, МДж/кг", "Хий / утаа, %", "Ялгарал / LHV", "η / CGE, %", "Цахилг./дулаан, %", "Тайлбар", "Түлш, т/ц"],
    view: { pos: [0.2, 7.2, 13.2], target: [-0.6, 1.6, -0.2] },
    reset() { anal = null; chartK = mode() === "gas" ? "er" : "lam"; X.result(null); layout(); setChart(); dirty = true; },
    onParam(k) {
      if (k === "fuel") { X.setParam("w", fu().w); X.note(`${fu().n}: C ${fu().C} %, H ${fu().H} %, O ${fu().O} %, үнс ${fu().A} %, ДД_хуурай ${fu().HHV} МДж/кг; ердийн чийг ${fu().w} %.`); }
      if (k === "mode") { chartK = mode() === "gas" ? "er" : "lam"; if (mode() === "gas" && w() > 0.25) X.note("Доошоо урсгалтай хийжүүлэгчид чийг ≤ 20–25 % байх ёстой — эс бөгөөс T буурч давирхай ихэснэ.", true); }
      if (k === "w") { X.step(1); if (chartK !== "w" && chartK !== "bal") chartK = "w"; }
      if (k === "lam") X.step(2); if (k === "ER") X.step(4); if (k === "filt") X.step(6);
      layout(); setChart(); dirty = true;
    },
    onAction(k) {
      const f = fu();
      if (k === "anal") { const wm = +X.p.w * (1 + 0.015 * R.g()), am = f.A * (1 + 0.03 * R.g()), hh = f.HHV * (1 + 0.004 * R.g()); anal = { wm, am, hh };
        X.row(["Түлшний шинжилгээ", `${nf(wm, 1)} %`, nf(lhvAR(), 2), `C ${f.C} H ${f.H} O ${f.O} N ${f.N} %`, `үнс ${nf(am, 2)} % (хуурай)`, "—", "—", `ДД_хуурай ${nf(hh, 2)} МДж/кг (бомбон калориметр), A_st ${nf(Ast(), 2)} кг/кг`, "—"]);
        X.result(`<b>Түлшний шинжилгээ</b> (${f.n}): чийг w = ${nf(wm, 1)} % (105 °C-т хатааж), үнс ${nf(am, 2)} % (550 °C), ДД<sub>хуурай</sub> = ${nf(hh, 2)} МДж/кг → ДИ<sub>хуурай</sub> = ${nf(lhvD(), 2)} → <b>ДИ<sub>ажлын</sub> = ${nf(lhvD(), 2)}·(1 − ${nf(w(), 2)}) − 2.44·${nf(w(), 2)} = ${nf(lhvAR(), 2)} МДж/кг</b>. Стехиометрийн агаар ${nf(Ast(), 2)} кг/кг хуурай түлш.`); X.step(0); }
      else if (k === "scan") { chartK = mode() === "gas" ? "er" : "lam"; setChart(); if (mode() === "gas") [0.2, 0.25, 0.3, 0.35, 0.4].forEach((e) => { const old = X.p.ER; X.p.ER = e; rec(`ER скан ${e}`); X.p.ER = old; }); else [1.2, 1.4, 1.6, 1.8, 2.2].forEach((l) => { const old = X.p.lam; X.p.lam = l; rec(`λ скан ${l}`); X.p.lam = old; }); X.step(mode() === "gas" ? 4 : 2); }
      else if (k === "o2") { if (mode() === "gas") { let b = null; for (let e = 0.2; e <= 0.45; e += 0.01) { const g = gasif(e); if (g.tar <= 1 && (!b || g.CGE > b.g.CGE)) b = { e, g }; } if (b) { X.setParam("ER", +b.e.toFixed(2)); X.note(`Оновчтой ER ≈ ${nf(b.e, 2)}: CGE ${nf(b.g.CGE * 100, 1)} %, давирхай ${nf(b.g.tar, 2)} г/Нм³ (≤ 1), T ${nf(b.g.Tg, 0)} °C.`); } else X.note("Давирхай ≤ 1 г/Нм³ нөхцөл хангагдахгүй — чийгийг бууруул.", true); }
        else { let b = null; for (let l = 1.1; l <= 3; l += 0.01) { const c = comb(l); if (c.CO <= LIM.CO && (!b || c.eta > b.c.eta)) b = { l, c }; } if (b) { X.setParam("lam", +(Math.round(b.l * 20) / 20).toFixed(2)); X.note(`O₂ тохируулга: λ ≈ ${nf(b.l, 2)} (O₂ ${nf(b.c.o2, 1)} %) — CO ≤ ${LIM.CO} мг/Нм³ нөхцөлтэй хамгийн их η = ${nf(b.c.eta * 100, 1)} %.`); } else X.note(`CO ≤ ${LIM.CO} мг/Нм³ нөхцөл хангагдахгүй (чийг ${X.p.w} % хэт их) — түлшийг хатаа.`, true); }
        setChart(); rec("Оновчлол"); X.step(3); }
      else if (k === "bal") { chartK = "bal"; setChart(); const b = chp(), Pe = b.el * b.Pf, Pt = b.th * b.Pf;
        X.result(`<b>CHP тэнцэл</b> (${mode() === "gas" ? "хийжүүлэгч + хийн хөдөлгүүр" : "бойлер + уурын турбин"}): түлш ${b.Pf} МВт → цахилгаан <b>${nf(Pe, 2)} МВт</b> (${nf(b.el * 100, 1)} %), дулаан <b>${nf(Pt, 2)} МВт</b> (${nf(b.th * 100, 1)} %), нийт η = ${nf((b.el + b.th) * 100, 1)} %. Түлш ${nf(b.mfuel * 3.6, 2)} т/ц = ${nf(b.mfuel * 86.4, 1)} т/хоног (${nf(b.mfuel * 3.6 * 5000 / 1000, 0)} мян. т / 5000 ц-ийн улирал). Цахилгаан/дулааны харьцаа σ = ${nf(b.el / Math.max(1e-6, b.th), 2)}.`); rec("Тэнцэл"); X.step(5); }
      else if (k === "dry") { const nw = Math.max(5, +X.p.w - 10), dm = (w() - nw / 100) / (1 - nw / 100); X.setParam("w", nw); X.note(`Утааны хаягдал дулаанаар хатаав: w → ${nw} %; 1 кг нойтон түлшнээс ${nf(dm, 3)} кг ус ууршуулахад ≈ ${nf(dm * 2.6, 2)} МДж (хатаагчийн η 0.9). ДИ = ${nf(lhvAR(), 2)} МДж/кг.`); I.onParam("w", nw); X.step(1); }
      else if (k === "rec") rec();
      dirty = true;
    },
    tick(dt, t) {
      const b = chp(), g = mode() === "gas", c = b.c, tt = t || 0;
      for (let i = 0; i < NC; i++) { chips[i] = (chips[i] + dt * 0.08 * (+X.p.Pf / 5)) % 1; const u = chips[i]; vv.set(-6.2 + u * 3.3, 0.35 + u * 1.45 + 0.07, 1.0); m4.compose(vv, q4, one); cim.setMatrixAt(i, m4); } cim.instanceMatrix.needsUpdate = true;
      if (!g) { const fs = clamp(0.6 + (lam() - 1.0) * 0.4, 0.4, 1.4) * (1 - clamp(w() - 0.3, 0, 0.3)); flames.forEach((m, i) => { const k = fs * (0.85 + 0.15 * Math.sin(tt * 17 + i * 2) + 0.08 * Math.sin(tt * 29 + i)); m.scale.set(1, Math.max(0.05, k), 1); });
        const dark = clamp(c.CO / 3000 + c.PM / 300, 0, 1); smoke.set(0.5 + 0.5 * dark, dark > 0.5 ? "#57534e" : dark > 0.2 ? "#a8a29e" : "#e5e7eb"); tc.rotation.x += dt * 8; }
      else { thrM.emissiveIntensity = clamp((b.g.Tg - 600) / 300, 0.2, 2); flare.scale.y = 0.8 + 0.2 * Math.sin(tt * 13); smoke.set(0.25, "#e5e7eb"); fw.rotation.x += dt * 12; }
      smoke.tick(dt); dhP.set(true, 0.3 + b.th); dhP.tick(dt);
      if (gT(dt) || (dirty && gC(dt))) { dirty = false; drawHMI(); }
    },
    read() {
      const f = fu(), b = chp(), base = [["ДИ_хуурай / ажлын", `${nf(lhvD(), 2)} / ${nf(lhvAR(), 2)} МДж/кг`], ["Чийг · үнс", `${X.p.w} % · ${f.A} % (хуурай)`], ["A_st (стехиометр)", nf(Ast(), 2), "кг/кг"]];
      if (mode() === "gas") { const g = b.g; return base.concat([["ER · T_хийжүүлэлт", `${ER()} · ${nf(g.Tg, 0)} °C`], ["Syngas CO/H₂/CH₄/CO₂/N₂", `${nf(g.CO, 1)}/${nf(g.H2, 1)}/${nf(g.CH4, 1)}/${nf(g.CO2, 1)}/${nf(g.N2, 1)} %`], ["LHV хий · гарц", `${nf(g.LHVg, 2)} МДж/Нм³ · ${nf(g.Y, 2)} Нм³/кг`], ["CGE (хүйтэн хийн η)", nf(g.CGE * 100, 1), "%"], ["Давирхай", nf(g.tar, 2), "г/Нм³"],
        ["P_э / P_д", `${nf(b.el * b.Pf, 2)} / ${nf(b.th * b.Pf, 2)} МВт`], ["Түлшний зарцуулалт", `${nf(b.mfuel * 3.6, 2)} т/ц`]]); }
      return base.concat([["λ · O₂ · CO₂ (хуурай)", `${nf(c(b).L, 2)} · ${nf(b.c.o2, 1)} % · ${nf(b.c.co2, 1)} %`], ["Утааны эзэлхүүн (хуурай)", nf(b.c.Vd, 2), "Нм³/кг"], ["CO (6 % O₂)", `${nf(b.c.CO, 0)} мг/Нм³ ${b.c.CO > LIM.CO ? "✘" : "✔"}`], ["Тоос: түүхий → шүүсэн", `${nf(b.c.PMr, 0)} → ${nf(b.c.PM, 0)} мг/Нм³ ${b.c.PM > LIM.PM ? "✘" : "✔"}`], ["NOx (NO₂)", nf(b.c.NOx, 0), "мг/Нм³"],
        ["Алдагдал: утаа / CO+C", `${nf(b.c.qst * 100, 1)} / ${nf((b.c.qco + b.c.qc) * 100, 2)} %`], ["η_бойлер · T_адиабат", `${nf(b.c.eta * 100, 1)} % · ${nf(b.c.Tad, 0)} °C`], ["P_э / P_д", `${nf(b.el * b.Pf, 2)} / ${nf(b.th * b.Pf, 2)} МВт`], ["Түлшний зарцуулалт", `${nf(b.mfuel * 3.6, 2)} т/ц · ${nf(b.mfuel * 86.4, 1)} т/хоног`]]);
      function c(x) { return x.c; }
    },
    busy: () => false,
    snap: () => ({ chartK }),
    load(s) { if (s && ["lam", "er", "bal", "w"].includes(s.chartK)) { chartK = s.chartK; setChart(); } dirty = true; },
  };
  return I;
};

L.sim("ren", (X, mode, sub) => (ME[mode] || ME.pv)(X, sub));
})();
