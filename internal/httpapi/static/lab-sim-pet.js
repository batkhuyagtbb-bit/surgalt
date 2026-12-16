/* surgalt.mn — лабораторийн хөдөлгүүр «pet»: газрын тосны инженерчлэл (их сургуулийн бакалавр/магистрын түвшин).
   poro     — гелийн порозиметр (Бойлийн хууль, Vg, φ, ширхгийн нягт), Хасслерын баригч дахь хийн нэвчилт, Клинкенбергийн засвар, Форхаймер (API RP 40)
   archie   — цөмийн цахилгаан шинж: Rw (Арпс), Ro, F = a/φᵐ, сүвэрхэг хавтангаар усгүйжүүлэх, I = Sw⁻ⁿ, Уаксман–Смитс, 2/4 электрод
   pvt      — давхаргын тосны PVT: CCE (P–V хугарал, Y-функц, c_o), дифференциал ялгаралт (Bo, Rs, Bg, Bt, μo), Стэндинг / Вазкес–Бэггс / Бэггс–Робинсон
   relperm  — усаар түрэх туршилт: 1D хязгаарлагдмал эзлэхүүн (100 нүд), Корей kr, fw, Бакли–Леверетт, Вельжийн шүргэгч, M, капилляр төгсгөлийн нөлөө
   log      — каротажийн тайлал: нуугдмал давхаргын загвар → GR/SP/CAL/RT/RXO/RHOB/NPHI/DT (босоо ялгах чадвар, угаагдал), Vsh, φ, Sw, cut-off, net pay, HPV
   welltest — даралт буурах/сэргээх (KVD): Лапласын шийд (хуримтлал + скин + хагарал/битүү хил), Стефестийн урвуу, Хорнер, Бурдегийн уламжлал
   ipr      — зангилааны шинжилгээ: Вогелийн нийлмэл IPR, 50 сегментийн VLP (дрейф-флакс hold-up, Стэндингийн PVT), Гилбертийн штуцер, газлифт
   srp      — штангат гүний насос: 4 холбоост механизмын кинематик, 20 элементийн штангийн долгион, насосны хавхлага/хийн шахалт, динамограмм, момент
   sim      — 2D хоёр фазын IMPES симулятор (5 цэгийн даралт SOR, урсгалын дээд талын ханалт), цооногийн сүлжээ, түүхэнд тохируулах
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм, тавцангийн гадаргуу y = 0; талбайн байгууламжийг масштабтай зүсэлт-диорамаар үзүүлнэ.
   Хэмжилтийн шуугиан нь туршилт бүрийн үрээр (seed) тодорхойлогдох псевдо-санамсаргүй тоо; кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GW = 9.81, PATM = 101.325;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const ne = (v, d = 2) => (v == null || !Number.isFinite(v)) ? "—" : v.toExponential(d).replace("e-", "·10⁻").replace("e+", "·10^").replace(/\^(\d+)/, (m, p) => p === "0" ? "" : "^" + p);
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s3 = T ? new T.Vector3() : null, _p3 = T ? new T.Vector3() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const bar = (X, w, d, c, o) => { const g = new T.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 12 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// олон өнгөт шкал: stops [[0,"#.."],[0.5,"#.."],[1,"#.."]]
const ramp = (stops, t) => { t = clamp(t, 0, 1); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0] || 1)); return stops[stops.length - 1][1]; };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (параметр өөрчлөгдөхөд дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// детерминист псевдо-санамсаргүй тоо (mulberry32) + Гауссын шуугиан — хэмжилтийн шуугиан туршилт бүрийн үрээр давтагдана
function mkRng(seed) {
  let s = (seed >>> 0) || 1;
  const u = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const g = () => { let a = 0; while (!a) a = u(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(TAU * u()); };
  return { u, g, n: (sd = 1) => g() * sd, r: (a, b) => a + (b - a) * u(), seed(v) { s = (v >>> 0) || 1; } };
}
const hseed = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const newSeed = () => 1 + Math.floor(Math.random() * 2147483000);
// хоёр хуваах аргаар язгуур олох
function bisect(f, a, b, it = 60) { let fa = f(a); for (let i = 0; i < it; i++) { const m = (a + b) / 2, fm = f(m); if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
const logTicks = (a, b) => { const out = []; for (let e = Math.floor(lg(a)); e <= Math.ceil(lg(b)); e++) for (const m of [1, 2, 5]) { const v = m * 10 ** e; if (v >= a * 0.999 && v <= b * 1.001) out.push(+v.toPrecision(6)); } return out; };
const tlab = (v) => { const a = Math.abs(v); return a !== 0 && (a >= 1e5 || a < 1e-3) ? v.toExponential(0) : String(+v.toPrecision(6)); };
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs, bg, dark}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v, dark = !!o.dark;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; if (o.logx && p[0] <= 0) continue; if (o.logy && p[1] <= 0) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya) && !o.logy) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : (o.logx ? 1 : 0); xb = o.logx ? xa * 10 : xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? (o.logy ? ya / 2 : ya - 1) : (o.logy ? 1 : 0); yb = o.logy ? ya * 10 : ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb), rev = !!o.revx;
  const sx = (v) => rev ? X0 + pw - (fx(v) - A) / (B - A) * pw : X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => o.revy ? Y0 + (fy(v) - C) / (D - C) * ph : Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || (dark ? "#0b1222" : "#ffffff"); c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = dark ? "#1e293b" : "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? logTicks(xa, xb) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? logTicks(ya, yb) : ticks(ya, yb, o.ny || 4));
  const tc = dark ? "#94a3b8" : "#475569";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = tc; c.fillText(tlab(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = tc; c.fillText(tlab(v), xx, Y0 + ph + 4); }
  c.strokeStyle = dark ? "#475569" : "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { if (!Number.isFinite(p[1]) || (o.logy && p[1] <= 0) || (o.logx && p[0] <= 0)) { pen = false; continue; } if (pen) c.lineTo(sx(p[0]), sy(p[1])); else { c.moveTo(sx(p[0]), sy(p[1])); pen = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1]) || (o.logy && p[1] <= 0)) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: dark ? "#0b1222" : "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  const lc = dark ? "#cbd5e1" : "#334155";
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: lc, a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: lc, a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// жижиг тайлбар (legend) — [[нэр, өнгө, тасархай?], …]
function legend(c, items, x, y, o = {}) {
  const fs = o.fs || 15; c.font = F(fs, 700); let cx = x;
  for (const [n, col, dash] of items) { c.strokeStyle = col; c.lineWidth = 3; c.setLineDash(dash ? [7, 5] : []); c.beginPath(); c.moveTo(cx, y); c.lineTo(cx + 22, y); c.stroke(); c.setLineDash([]); txt(c, n, cx + 27, y, { f: F(fs, 700), c: o.c || "#334155" }); cx += 40 + c.measureText(n).width; }
}

/* ---------- 3D туслах ---------- */
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// жижиг тэмдэглэлийн хуудас (суурьтай)
function plate(X, str, o = {}) {
  const g = new T.Group(), t = X.text(str, { w: o.w || 1.6, size: o.size || 54, color: o.color || "#0f172a", bg: o.bg || "#fef3c7" });
  const h = t.geometry.parameters.height, w = t.geometry.parameters.width;
  const bk = X.box(w + 0.08, h + 0.08, 0.04, o.frame || "#475569"); bk.position.set(0, 0.25, -0.03); g.add(bk);
  t.position.set(0, 0.25 + (h + 0.08) / 2, 0.0); g.add(t);
  const st = X.box(0.06, 0.25, 0.06, "#64748b"); st.position.set(0, 0, -0.03); g.add(st);
  const ft = X.box(0.5, 0.03, 0.3, "#475569"); ft.position.set(0, 0, -0.03); g.add(ft);
  return g;
}
// манометр (Бурдоны хоолойт): {g, set(v)} — нүүр +z тийш, төв нь g-ийн эх; 0…max хуваарь 270°
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max || 1, g = new T.Group();
  const body = X.cyl(r, r, 0.14, o.body || "#2b3340", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.07; g.add(body);
  const bez = new T.Mesh(new T.TorusGeometry(r * 0.97, 0.025, 8, 36), X.mat("#c7ccd4", { m: 0.9, r: 0.2 })); bez.position.z = 0.07; g.add(bez);
  const [cv, c] = canvas(256, 256);
  c.fillStyle = "#fbfbf7"; c.beginPath(); c.arc(128, 128, 128, 0, TAU); c.fill(); c.translate(128, 128);
  const a0 = -Math.PI * 0.75, a1 = Math.PI * 0.75, nt = o.div || 10;
  if (o.red != null) { c.strokeStyle = "#dc2626"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 104, -Math.PI / 2 + lerp(a0, a1, o.red / max), -Math.PI / 2 + a1); c.stroke(); }
  for (let i = 0; i <= nt * 5; i++) { const a = lerp(a0, a1, i / (nt * 5)), big = i % 5 === 0, l = big ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = big ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 112, -Math.cos(a) * 112); c.lineTo(Math.sin(a) * (112 - l), -Math.cos(a) * (112 - l)); c.stroke(); }
  c.font = F(21, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 0; i <= nt; i += (nt > 6 ? 2 : 1)) { const a = lerp(a0, a1, i / nt); c.fillText(tlab(+(max * i / nt).toPrecision(4)), Math.sin(a) * 74, -Math.cos(a) * 74); }
  c.font = F(17, 700); c.fillStyle = "#475569"; c.fillText(o.unit || "МПа", 0, 46); if (o.label) { c.font = F(13, 700); c.fillText(o.label, 0, 68); }
  const face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: ctex(cv), toneMapped: false })); face.position.z = 0.072; g.add(face);
  const ng = new T.BoxGeometry(0.016, r * 0.8, 0.006); ng.translate(0, r * 0.8 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.08; g.add(needle);
  const hub = X.cyl(0.026, 0.026, 0.02, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.078; g.add(hub);
  if (o.stem !== false) { const st = X.cyl(0.035, 0.035, o.stem || 0.22, "#c9a44c", { m: 0.85, r: 0.3 }); st.position.y = -r - (o.stem || 0.22) + 0.02; g.add(st); }
  let cur = -1;
  return { g, needle, set(v) { const f = clamp(fin(v) / max, -0.02, 1.04); if (Math.abs(f - cur) < 1e-4) return; cur = f; needle.rotation.z = -lerp(a0, a1, f); } };
}
// бөмбөлөг хавхлага (бариултай): {g, set(нээлттэй)} — урсгал x тэнхлэгийн дагуу
function valve(X, o = {}) {
  const g = new T.Group(), s = o.s || 1;
  const b = X.rbox(0.22 * s, 0.2 * s, 0.2 * s, 0.03, o.c || "#b8a04a", { m: 0.85, r: 0.3 }); b.position.y = -0.1 * s; g.add(b);
  const st = X.cyl(0.025 * s, 0.025 * s, 0.12 * s, "#9ca3af", { m: 0.8 }); st.position.y = 0.08 * s; g.add(st);
  const hg = new T.Group(); hg.position.y = 0.2 * s; g.add(hg);
  const h = X.box(0.42 * s, 0.035 * s, 0.07 * s, o.hc || "#dc2626", { r: 0.5 }); h.position.x = 0.17 * s; hg.add(h);
  let on = null;
  return { g, set(v) { if (on === !!v) return; on = !!v; hg.rotation.y = on ? 0 : Math.PI / 2; } };
}
// даралттай хийн баллон (регулятортой): {g, reg}
function bottle(X, o = {}) {
  const g = new T.Group(), r = o.r || 0.42, h = o.h || 3.6, c = o.c || "#1f2937";
  g.add(X.cyl(r, r, h, c, { r: 0.45, m: 0.3, seg: 28 }));
  const sh = X.lathe([[r, 0], [r * 0.8, r * 0.45], [r * 0.4, r * 0.75], [r * 0.3, r * 0.85]], c, { r: 0.45, m: 0.3 }); sh.position.y = h; g.add(sh);
  const vb = X.cyl(0.11, 0.11, 0.32, "#b8a04a", { m: 0.85, r: 0.3 }); vb.position.y = h + r * 0.85; g.add(vb);
  const ring = X.cyl(r * 1.02, r * 1.02, 0.08, "#64748b", { m: 0.6 }); ring.position.y = h * 0.55; g.add(ring);
  if (o.band) { const bd = X.cyl(r * 1.01, r * 1.01, 0.28, o.band, { r: 0.5 }); bd.position.y = h * 0.86; g.add(bd); }
  if (o.label) { const t = X.text(o.label, { w: r * 1.6, size: 60, color: o.lc || "#ffffff" }); t.position.set(0, h * 0.7, r + 0.01); g.add(t); }
  const reg = new T.Group(); reg.position.set(0, h + r * 0.85 + 0.26, 0); g.add(reg);
  reg.add(X.cyl(0.13, 0.13, 0.24, "#c7ccd4", { m: 0.85, r: 0.25 }));
  const knob = X.cyl(0.12, 0.12, 0.1, "#111827"); knob.rotation.x = Math.PI / 2; knob.position.set(0, 0.12, 0.18); reg.add(knob);
  const g1 = gauge(X, { r: 0.13, max: o.g1 || 25, unit: "МПа", stem: false }); g1.g.position.set(-0.2, 0.2, 0.06); g1.g.rotation.y = 0.3; reg.add(g1.g); g1.set((o.g1 || 25) * 0.6);
  const g2 = gauge(X, { r: 0.13, max: o.g2 || 1, unit: "МПа", stem: false }); g2.g.position.set(0.2, 0.2, 0.06); g2.g.rotation.y = -0.3; reg.add(g2.g);
  return { g, reg, out: g2, topY: h + r * 0.85 + 0.4 };
}
// хоолой (муруй) X.g координатаар
const pipe = (X, pts, r = 0.035, c = "#9ca3af", o = {}) => X.add(X.tube(pts, r, c, Object.assign({ m: 0.7, r: 0.3 }, o)), 0, 0, 0);
// хөнгөн цагаан тавиур
function tray(X, w, d, c = "#94a3b8") { const g = new T.Group(); g.add(X.box(w, 0.05, d, c, { m: 0.5, r: 0.4 })); [[0, d / 2], [0, -d / 2]].forEach(([x, z]) => { const e = X.box(w, 0.1, 0.04, c, { m: 0.5, r: 0.4 }); e.position.set(x, 0, z); g.add(e); }); [-w / 2, w / 2].forEach((x) => { const e = X.box(0.04, 0.1, d, c, { m: 0.5, r: 0.4 }); e.position.x = x; g.add(e); }); return g; }
// хүч/урсгалын сум (+y чиглэлтэй; суурь y=0)
function arrow(X, len, c = "#dc2626", r = 0.05) {
  const g = new T.Group(), m = typeof c === "string" ? X.mat(c, { r: 0.4 }) : c;
  const sh = new T.Mesh(new T.CylinderGeometry(r, r, len, 10), m); sh.position.y = len / 2; g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.4, r * 5, 14), m); hd.position.y = len + r * 2.5; g.add(hd);
  return g;
}
// литологийн канвас бүтэц (давтагддаг): sand | shale | lime | dol | coal | tight | silt | salt
const LITH = { sand: "#e3c98f", shale: "#7d8a80", lime: "#b9c6cf", dol: "#c9b7a6", coal: "#2b2623", tight: "#bda888", silt: "#a8a07e", soil: "#8a6a48", cap: "#8b8f8a" };
function lithoTex(kind, hex, seed = 7) {
  const [cv, c] = canvas(128, 128), R = mkRng(seed); c.fillStyle = hex || LITH[kind] || "#999"; c.fillRect(0, 0, 128, 128);
  if (kind === "sand" || kind === "tight" || kind === "silt") { for (let i = 0; i < (kind === "silt" ? 260 : 170); i++) { c.fillStyle = R.u() < 0.5 ? "rgba(90,60,20,.35)" : "rgba(255,255,255,.35)"; c.beginPath(); c.arc(R.u() * 128, R.u() * 128, kind === "silt" ? 1 : 1.6, 0, TAU); c.fill(); } if (kind === "silt") { c.strokeStyle = "rgba(40,40,30,.3)"; for (let y = 16; y < 128; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(50, y); c.moveTo(70, y); c.lineTo(128, y); c.stroke(); } } }
  else if (kind === "shale") { c.strokeStyle = "rgba(30,35,30,.45)"; c.lineWidth = 2; for (let y = 6; y < 128; y += 12) { const o = (y / 12 % 2) * 30; c.beginPath(); c.moveTo(o, y); c.lineTo(o + 40, y); c.moveTo(o + 60, y); c.lineTo(o + 100, y); c.stroke(); } }
  else if (kind === "lime" || kind === "dol") { c.strokeStyle = "rgba(40,50,60,.45)"; c.lineWidth = 2; for (let y = 0; y < 128; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(128, y); c.stroke(); const o = (y / 32 % 2) * 32; for (let x = o; x < 128; x += 64) { c.beginPath(); if (kind === "dol") { c.moveTo(x, y); c.lineTo(x + 16, y + 32); } else { c.moveTo(x, y); c.lineTo(x, y + 32); } c.stroke(); } } }
  else if (kind === "coal") { c.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < 30; i++) c.fillRect(R.u() * 128, R.u() * 128, 14, 2); }
  else if (kind === "soil") { for (let i = 0; i < 120; i++) { c.fillStyle = R.u() < 0.5 ? "rgba(40,25,10,.35)" : "rgba(255,240,200,.25)"; c.fillRect(R.u() * 128, R.u() * 128, 3, 2); } }
  const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
// давхаргат зүсэлт-блок: layers [{y0, y1, kind, c}] — цооногийн тэнхлэг (wx, wz) орчим урд талдаа нээлттэй ховилтой (зүсэлт)
function earthBlock(X, layers, o = {}) {
  const g = new T.Group(), W = o.w || 6, D = o.d || 3, wx = o.wx ?? 0, slot = o.slot ?? 0.5, x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2, texs = {};
  for (const ly of layers) {
    const key = ly.kind + (ly.c || ""), base = texs[key] ||= lithoTex(ly.kind, ly.c), h = ly.y1 - ly.y0; if (h <= 0.001) continue;
    const mk = (w, d, x, z) => { if (w <= 0.001 || d <= 0.001) return; const t = base.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, (w + d) / 1.2), Math.max(0.15, h / 1.2)); const m = own(X, "#ffffff", { r: 0.95, map: t }); const b = X.box(w, h, d, m); b.position.set(x, ly.y0, z); g.add(b); if (ly.tag) X.tag(b, ly.tag); return b; };
    mk(wx - slot - x0, D, (x0 + wx - slot) / 2, 0); mk(x1 - wx - slot, D, (wx + slot + x1) / 2, 0); mk(2 * slot, D / 2 - slot * 0.2, wx, (z0 + (-slot * 0.2)) / 2);
  }
  Object.values(texs).forEach((t) => t.dispose());
  return g;
}
// хаалттай цооногийн обсадын хоолой (тунгалаг хагас) — зүсэлтэд харагдана
const tubeMat = (X, hex, op = 0.35) => own(X, hex, { r: 0.15, m: 0.2, op, side: true });

const PE = {};
// mover() — объектыг нумаар зөөх дараалал (үйлдлийн үед л вектор үүсгэнэ, кадр бүрд биш)
function mover() {
  const Q = [];
  return {
    go(o, to, dur = 1, hgt = 0.6, cb) { Q.push({ o, a: null, b: new T.Vector3(...to), t: 0, dur, hgt, cb }); },
    tick(dt) { if (!Q.length) return; const m = Q[0]; if (!m.a) m.a = m.o.position.clone(); m.t += dt; const u = ease(m.t / m.dur); m.o.position.lerpVectors(m.a, m.b, u); m.o.position.y += Math.sin(u * Math.PI) * m.hgt; if (m.t >= m.dur) { Q.shift(); m.o.position.copy(m.b); m.cb?.(); } },
    get busy() { return Q.length > 0; }, clear() { Q.length = 0; },
  };
}

/* ======================= poro — гелийн порозиметр, хийн нэвчилт (Клинкенберг) ======================= */
PE.poro = (X) => {
  const CORE = {
    tams: { n: "Тамсагийн элсэн чулуу (φ 17 %, 45 мД)", phi: 0.17, k: 45, rg: 2.645, gam: 0.02, c: "#d9c08a", min: "кварц-хээрийн жоншит (аркоз)" },
    tight: { n: "Нягт элсэн чулуу (8 %, 0.4 мД)", phi: 0.08, k: 0.4, rg: 2.66, gam: 0.05, c: "#b9a58a", min: "кварц, цементжсэн" },
    lime: { n: "Шохойн чулуу (12 %, 6 мД)", phi: 0.12, k: 6, rg: 2.71, gam: 0.015, c: "#dcd9cc", min: "кальцит" },
    berea: { n: "Берегийн жишиг элсэн чулуу (20 %, 200 мД)", phi: 0.2, k: 200, rg: 2.65, gam: 0.01, c: "#e9d2a2", min: "кварц" },
    shaly: { n: "Шаварлаг алевролит (14 %, 1.5 мД)", phi: 0.14, k: 1.5, rg: 2.69, gam: 0.04, c: "#9c9480", min: "кварц + иллит/каолинит" },
  };
  const VREF = 25.0, VCELL = 60.0, MU_N2 = 0.0176, M_N2 = 0.028013, RGAS = 8.314, TK = 293.15, AIRRHO = PATM * 1e3 * M_N2 / (RGAS * TK);
  const R = mkRng(1);
  const core = () => CORE[X.p.core] || CORE.tams;
  // дээжүүд: нэг төрлийн цөмөөс 3 дээж (φ, k бага зэрэг ялгаатай)
  let plugs = [], pi = 0;
  function makePlugs() {
    const c = core(); plugs = [-0.07, 0.0, 0.075].map((f, i) => {
      const phi = clamp(c.phi * (1 + f + R.n(0.015)), 0.02, 0.35), k = c.k * (phi / c.phi) ** 4 * Math.exp(R.n(0.08));
      const d = 3.80 + R.n(0.008), Lc = 4.6 + R.u() * 0.9, Vb = Math.PI * d * d * Lc / 4, Vg = Vb * (1 - phi), rg = c.rg + R.n(0.004);
      return { i, phi, k, d, L: Lc, Vb, Vg, rg, m: Vg * rg, b: 0.777 * k ** -0.39 };
    });
    pi = 0;
  }
  const plug = () => plugs[pi];

  /* ---- 3D: гелийн порозиметр ---- */
  const PX = -4.7, PZ = -0.35, HX = 0.6, HY = 1.25, HZ = -0.35, BMX = 4.95, BMZ = 0.45;
  const steel = "#c3c9d1", steelM = X.mat(steel, { m: 0.85, r: 0.28 });
  const por = new T.Group(); X.add(por, PX, 0, PZ);
  por.add(X.rbox(3.1, 0.95, 1.8, 0.1, "#e8ecf1", { r: 0.5 }));
  X.tag(por.children[0], "Гелийн порозиметр (Бойлийн хууль): жишиг камер V_ref = 25.0 см³, дээжийн камер V_cell = 60.0 см³");
  const pscr = X.screen(1.25, 0.42, { px: 360, bg: "#07130d", fg: "#7dffb2", init: "0.00 кПа" }); pscr.mesh.position.set(-0.55, 0.55, 0.935); por.add(pscr.mesh);
  const pbz = X.rbox(1.35, 0.52, 0.04, 0.03, "#111827"); pbz.position.set(-0.55, 0.29, 0.9); por.add(pbz);
  const ptxt = X.text("He ПОРОЗИМЕТР", { w: 0.9, size: 48, color: "#334155" }); ptxt.position.set(0.75, 0.66, 0.905); por.add(ptxt);
  const refC = X.cyl(0.3, 0.3, 0.95, steelM, { seg: 28 }); refC.position.set(-0.85, 0.95, -0.25); por.add(refC);
  X.tag(refC, "Жишиг камер V_ref = 25.0 см³ — гелиэр P₁ хүртэл дүүргэнэ");
  const cellC = X.cyl(0.44, 0.44, 0.9, steelM, { seg: 32 }); cellC.position.set(0.75, 0.95, -0.2); por.add(cellC);
  X.tag(cellC, "Дээжийн камер (матрицын аяга) V_cell = 60.0 см³");
  const lid = new T.Group(); lid.position.set(0.75, 1.85, -0.2); por.add(lid);
  lid.add(X.cyl(0.5, 0.5, 0.12, "#9aa3ad", { m: 0.85, r: 0.3 })); const lk = X.cyl(0.07, 0.07, 0.22, "#111827"); lk.position.y = 0.12; lid.add(lk);
  [-0.85, 0.75].forEach((x) => { const cp = X.cyl(0.08, 0.08, 0.14, "#9aa3ad", { m: 0.85 }); cp.position.set(x, x < 0 ? 1.9 : 1.97, x < 0 ? -0.25 : -0.2); por.add(cp); });
  por.add(X.tube([[-0.85, 2.0, -0.25], [-0.85, 2.18, -0.25], [-0.1, 2.18, -0.25], [0.32, 2.18, -0.2], [0.32, 1.7, -0.2], [0.45, 1.55, -0.2]], 0.035, "#b8bfc8", { m: 0.8, r: 0.3 }));
  const v1 = valve(X, { s: 0.85 }); v1.g.position.set(-1.35, 2.15, -0.25); por.add(v1.g);
  const v2 = valve(X, { s: 0.85, hc: "#2563eb" }); v2.g.position.set(-0.1, 2.32, -0.25); por.add(v2.g);
  const v3 = valve(X, { s: 0.7, hc: "#16a34a" }); v3.g.position.set(1.3, 1.62, -0.2); por.add(v3.g);
  por.add(X.tube([[-1.35, 2.18, -0.25], [-1.7, 2.18, -0.25], [-1.75, 2.18, -0.8], [-1.9, 2.4, -1.25]], 0.03, "#9ca3af", { m: 0.7 }));
  X.label("V1 (He)", [PX - 1.35, 2.55, PZ - 0.25]); X.label("V2 тэлэлт", [PX - 0.1, 2.7, PZ - 0.25]);
  const he = bottle(X, { c: "#7c4a26", h: 3.2, r: 0.36, label: "He", g1: 20, g2: 1.6 }); X.add(he.g, PX - 2.1, 0, PZ - 1.55); X.tag(he.g, "Гелийн баллон (хүрэн), регулятор 0–1.6 МПа");
  he.out.set(0.75);
  // жишиг ган цилиндрүүд
  const bil = new T.Group(); X.add(bil, -6.6, 0, 1.75); bil.add(tray(X, 1.6, 0.8));
  const BILV = [10.0, 20.0, 30.0];
  BILV.forEach((v, i) => { const h = v / (Math.PI * 1.9 * 1.9) / 10; const b = X.cyl(0.19, 0.19, h, steelM, { seg: 24 }); b.position.set(-0.5 + i * 0.5, 0.05, 0); bil.add(b); const t = X.text(v.toFixed(1), { w: 0.3, size: 50, color: "#0f172a" }); t.position.set(-0.5 + i * 0.5, 0.06, 0.33); t.rotation.x = -Math.PI / 2; bil.add(t); });
  X.tag(bil, "Жишиг ган цилиндрүүд 10.0 / 20.0 / 30.0 см³ (камерын эзлэхүүнийг шалгах)");
  const billet = X.cyl(0.19, 0.19, 30 / (Math.PI * 1.9 * 1.9) / 10, steelM, { seg: 24 }); billet.visible = false; X.g.add(billet);
  // цөмийн дээжийн тавиур
  const ctray = new T.Group(); X.add(ctray, -2.15, 0, 1.85); ctray.add(tray(X, 1.9, 0.9, "#7c8796"));
  X.tag(ctray, "Цөмийн дээжүүд Ø38 мм (Сокслетоор цэвэрлэж 105 °C-т хатаасан)");
  const plugM = own(X, core().c, { r: 0.92 }), plugGeo = new T.CylinderGeometry(0.19, 0.19, 1, 28); plugGeo.translate(0, 0.5, 0);
  const trayPlugs = [0, 1, 2].map((i) => { const m = new T.Mesh(plugGeo, plugM); m.position.set(-2.15 - 0.6 + i * 0.6, 0.05, 1.85); X.g.add(m); const t = X.text(String(i + 1), { w: 0.22, size: 56 }); t.position.set(-2.15 - 0.6 + i * 0.6, 0.06, 2.22); t.rotation.x = -Math.PI / 2; X.g.add(t); return m; });
  const cur = new T.Mesh(plugGeo, plugM); X.g.add(cur); X.tag(cur, "Идэвхтэй дээж");
  // штангенциркуль
  const cal = new T.Group(); X.add(cal, -3.6, 0.03, 2.4, 0.2);
  cal.add(X.box(1.6, 0.03, 0.12, "#d5dbe2", { m: 0.85, r: 0.25 })); const j1 = X.box(0.06, 0.03, 0.4, "#d5dbe2", { m: 0.85 }); j1.position.set(-0.77, 0, -0.2); cal.add(j1);
  const j2 = X.box(0.2, 0.04, 0.42, "#c0c7cf", { m: 0.85 }); j2.position.set(-0.3, 0, -0.18); cal.add(j2); X.tag(cal, "Штангенциркуль (0.02 мм)");
  // жин
  const bal = X.device({ w: 1.3, h: 0.4, d: 1.5, color: "#e9edf3", screen: { w: 0.9, h: 0.2, y: 0.23, bg: "#0b1a12" } }); X.add(bal.g, 6.4, 0, -1.2);
  const pan = X.cyl(0.42, 0.42, 0.03, "#d0d6dd", { m: 0.85, r: 0.25 }); X.add(pan, 6.4, 0.42, -1.35); X.tag(bal.g, "Аналитик жин (0.001 г)");
  bal.scr.set("0.000 г");

  /* ---- 3D: Хасслерын цөм баригч, хажуугийн шахалтын насос, N₂, хөөсөн зарцуулалт хэмжигч ---- */
  const hold = new T.Group(); X.add(hold, HX, HY, HZ);
  const hb = X.cyl(0.42, 0.42, 2.0, steelM, { seg: 32 }); hb.rotation.z = -Math.PI / 2; hold.add(hb);
  [0, 2.0].forEach((x) => { const ec = X.cyl(0.5, 0.5, 0.18, "#8b949e", { m: 0.85, r: 0.3, seg: 32 }); ec.rotation.z = -Math.PI / 2; ec.position.x = x ? x : -0.18; hold.add(ec);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, bo = X.cyl(0.035, 0.035, 0.3, "#475569", { m: 0.7 }); bo.rotation.z = -Math.PI / 2; bo.position.set(x ? x - 0.06 : -0.24, Math.sin(a) * 0.4, Math.cos(a) * 0.4); hold.add(bo); } });
  X.tag(hb, "Хасслерын цөм баригч: резинэн ханцуйвч, хажуугийн (confining) шахалт 2–20 МПа");
  [0.3, 1.7].forEach((x) => { const st = X.box(0.12, HY - 0.3, 0.6, "#475569", { m: 0.5 }); st.position.set(HX + x, 0, HZ); X.g.add(st); const cr = X.box(0.5, 0.08, 0.6, "#475569"); cr.position.set(HX + x, HY - 0.36, HZ); X.g.add(cr); });
  const hpump = new T.Group(); X.add(hpump, 1.3, 0, 1.6);
  hpump.add(X.rbox(1.2, 0.5, 0.7, 0.06, "#b91c1c", { r: 0.5 }));
  const lever = new T.Group(); lever.position.set(0.4, 0.55, 0); hpump.add(lever); const lv = X.box(0.06, 0.06, 0.06, "#111827"); lever.add(lv); const lb = X.cyl(0.03, 0.03, 0.9, "#9ca3af", { m: 0.8 }); lb.rotation.z = Math.PI / 2 + 0.3; lb.position.set(-0.43, 0.13, 0); lever.add(lb);
  const gConf = gauge(X, { r: 0.28, max: 25, unit: "МПа", label: "хажуугийн", red: 20 }); gConf.g.position.set(-0.3, 0.92, 0.1); hpump.add(gConf.g);
  X.tag(hpump, "Хажуугийн шахалтын гар насос (гидравлик тос) + манометр 0–25 МПа");
  pipe(X, [[1.3 - 0.1, 0.5, 1.4], [1.3, 0.8, 0.8], [1.6, 1.25, 0.1], [1.8, 1.25 + 0.42, HZ]], 0.025, "#1f2937", { r: 0.6, m: 0.1 });
  const n2 = bottle(X, { c: "#1f2937", h: 3.4, r: 0.4, label: "N₂", g1: 20, g2: 1.0 }); X.add(n2.g, -1.55, 0, -2.45); X.tag(n2.g, "Азотын баллон (хар), бууруулах регулятор");
  pipe(X, [[-1.55, n2.topY, -2.25], [-1.2, n2.topY + 0.1, -1.6], [-0.6, HY + 0.6, -0.9], [-0.4, HY, HZ], [HX - 0.18, HY, HZ]], 0.03, "#9ca3af");
  const gIn = gauge(X, { r: 0.26, max: 700, unit: "кПа", label: "оролт (абс)", div: 7 }); gIn.g.position.set(-0.45, HY + 0.62, HZ + 0.05); X.g.add(gIn.g);
  const gOut = gauge(X, { r: 0.22, max: 500, unit: "кПа", label: "гаралт", div: 5 }); gOut.g.position.set(HX + 2.75, HY + 0.58, HZ + 0.05); X.g.add(gOut.g);
  const bpr = X.cyl(0.14, 0.14, 0.42, "#b8a04a", { m: 0.85, r: 0.3 }); bpr.position.set(HX + 3.05, HY - 0.2, HZ); X.g.add(bpr); X.tag(bpr, "Эргэх даралтын тохируулагч (BPR)");
  pipe(X, [[HX + 2.2, HY, HZ], [HX + 2.75, HY, HZ], [HX + 3.05, HY + 0.22, HZ], [HX + 3.05, HY + 0.22, HZ]], 0.03, "#9ca3af");
  pipe(X, [[HX + 3.05, HY - 0.2, HZ], [HX + 3.1, 0.6, HZ + 0.2], [BMX - 0.2, 0.35, BMZ], [BMX, 0.42, BMZ]], 0.025, "#f1f5f9", { r: 0.4, m: 0 });
  // хөөсөн зарцуулалт хэмжигч
  const bm = new T.Group(); X.add(bm, BMX, 0, BMZ);
  bm.add(X.cyl(0.3, 0.34, 0.08, "#334155")); const bst = X.cyl(0.03, 0.03, 3.2, "#9ca3af", { m: 0.8 }); bst.position.set(-0.35, 0, -0.1); bm.add(bst);
  const BTY0 = 0.55, BTY1 = 3.05, BTR = 0.12;
  const btube = X.cyl(BTR, BTR, BTY1 - BTY0, X.glass, { open: true, seg: 24 }); btube.position.y = BTY0; btube.renderOrder = 2; bm.add(btube);
  const [mcv, mc] = canvas(64, 512); mc.clearRect(0, 0, 64, 512); mc.strokeStyle = "#0f172a"; mc.fillStyle = "#0f172a"; mc.font = F(20, 700);
  for (let i = 0; i <= 50; i++) { const y = 500 - i * 9.6, big = i % 10 === 0; mc.lineWidth = big ? 2.4 : 1.2; mc.beginPath(); mc.moveTo(0, y); mc.lineTo(big ? 28 : 16, y); mc.stroke(); if (big) mc.fillText(String(i / 10 * 2), 32, y + 2); }
  const mk = new T.Mesh(new T.CylinderGeometry(BTR * 1.02, BTR * 1.02, BTY1 - BTY0 - 0.1, 24, 1, true, -0.4, 1.1), new T.MeshBasicMaterial({ map: ctex(mcv), transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
  mk.position.y = (BTY0 + BTY1) / 2 - 0.02; mk.renderOrder = 3; bm.add(mk);
  const bulb = X.sphere(0.17, "#111827", { seg: 16 }); bulb.scale.y = 1.4; bulb.position.set(0.3, 0.62, 0); bm.add(bulb);
  bm.add(X.tube([[0.3, 0.62, 0], [0.12, 0.6, 0], [0.0, 0.58, 0]], 0.04, "#111827"));
  const film = new T.Mesh(new T.CylinderGeometry(BTR * 0.96, BTR * 0.96, 0.012, 24), own(X, "#e0f2fe", { op: 0.75, r: 0.05, e: "#7dd3fc", ei: 0.4 })); film.position.y = BTY0 + 0.05; film.renderOrder = 4; bm.add(film);
  X.tag(bm, "Хөөсөн хальсан зарцуулалт хэмжигч (савангийн хальс V/t)");
  const sw = X.device({ w: 1.1, h: 0.36, d: 0.9, color: "#1e293b", screen: { w: 0.85, h: 0.2, y: 0.2, bg: "#081018", fg: "#fde047" } }); X.add(sw.g, 6.25, 0, 1.75, -0.3); X.tag(sw.g, "Секундомер");
  sw.scr.set("0.00 с");
  const mon = X.monitor({ w: 3.4, h: 2.0 }); X.add(mon.g, 2.4, 0, -2.75); X.tag(mon.g, "Монитор: Клинкенбергийн график ба порозиметрийн үр дүн");
  X.label("Порозиметр", [PX + 0.2, 2.75, PZ]); X.label("Хасслерын баригч", [HX + 1.0, HY + 0.85, HZ]); X.label("Хөөсөн хэмжигч", [BMX, 3.4, BMZ]);
  const lblP = X.label("", [PX - 0.55, 1.35, PZ + 0.95], { cls: "big" });

  /* ---- төлөв, тооцоо ---- */
  let st = "idle", tq = 0, at = "tray", P1m = 0, Pnow = 0, P2eq = 0, tExp = 0, por1 = null, calib = null, vMeas = null, fl = null, flDone = null, pts = [], fit = null, conf = 0, confT = 0, cyc = 0, filmY = 0, Q = 0;
  const mv = mover();
  const kAt = (p, sig) => p.k * Math.exp(-core().gam * (sig - 3));
  // Форхаймер + Клинкенберг: массын урсгалын нягт G (кг/м²с) → атмосферийн даралтад Q (см³/с)
  function flowQ(p, P1, P2, sig) {
    const kL = kAt(p, sig), Pm = (P1 + P2) / 2 / PATM, kg = kL * (1 + p.b / Pm), kSI = kg * 9.869e-16, A = Math.PI * (p.d / 200) ** 2, Lm = p.L / 100;
    const beta = 6.15e10 * kL ** -1.55 * 3.2808, mu = MU_N2 * 1e-3, Phi = ((P1 * 1e3) ** 2 - (P2 * 1e3) ** 2) * M_N2 / (2 * RGAS * TK * Lm);
    const a = beta, b = mu / kSI, G = (-b + Math.sqrt(b * b + 4 * a * Phi)) / (2 * a);
    return { Qa: G * A / AIRRHO * 1e6, kg, kL, Pm, G, fd: 1 - (mu / kSI * G) / Phi };
  }
  const kgFrom = (Qa, P1, P2, p) => { const A = Math.PI * (p.d / 2) ** 2, a1 = P1 / PATM, a2 = P2 / PATM; return 2 * MU_N2 * Qa * 1 * p.L / (A * (a1 * a1 - a2 * a2)) * 1000; };
  function doFit() {
    const P = pts.filter((q) => q.pi === pi);
    fit = null;
    if (P.length >= 2) { const f = X.linfit(P.map((q) => [1 / q.Pm, q.kg])); if (f && f.b > 0) fit = { kL: f.b, b: f.a / f.b, r2: f.r2, n: P.length }; }
    X.plotSet(0, P.map((q) => [+(1 / q.Pm).toFixed(4), +q.kg.toPrecision(4)]).sort((a, b) => a[0] - b[0]));
    X.chartCfg({ lines: fit ? [{ y: +fit.kL.toPrecision(4), n: "k_L = " + nf(fit.kL, fit.kL < 1 ? 3 : 2) + " мД", c: "#e11d48" }] : [] });
    if (fit && fit.n >= 3) X.step(5);
    summary(); drawMon();
  }
  function summary() {
    const p = plug(), parts = [];
    if (por1) parts.push(`Дээж №${pi + 1}: V<sub>b</sub> = ${nf(por1.Vb, 2)} см³, V<sub>g</sub> = ${nf(por1.Vg, 2)} см³ → <b>φ = ${nf(por1.phi * 100, 1)} %</b>, ρ<sub>g</sub> = <b>${nf(por1.rg, 3)} г/см³</b> (${por1.rg > 2.69 ? "кальцит ≈ 2.71 — карбонат" : por1.rg > 2.67 ? "шаварлаг эрдэс нэмэгдсэн" : "кварц ≈ 2.65"})` + (por1.early ? ` ⚠️ P₂-ийг ${nf(por1.t, 0)} с-т уншсан — дулааны тэнцвэржилт дуусаагүй (≥ 20 с)` : ""));
    if (fit) {
      const ph = por1 ? por1.phi : core().phi, rqi = 0.0314 * Math.sqrt(fit.kL / ph), fzi = rqi / (ph / (1 - ph));
      parts.push(`Клинкенберг: <b>k<sub>L</sub> = ${nf(fit.kL, fit.kL < 1 ? 3 : 2)} мД</b>, b = ${nf(fit.b, 3)} атм (Хейд: 0.777·k<sub>L</sub><sup>−0.39</sup> = ${nf(0.777 * fit.kL ** -0.39, 3)} атм), R² = ${fit.r2.toFixed(4)}; RQI = ${nf(rqi, 3)} мкм, FZI = ${nf(fzi, 3)} мкм` + (fit.n < 3 ? " — ≥ 3 цэг авбал найдвартай." : "."));
      const fd = pts.filter((q) => q.pi === pi).reduce((m, q) => Math.max(m, q.fd), 0); if (fd > 0.05) parts.push(`⚠️ Их зарцуулалтад Форхаймерын инерцийн нөлөө ${nf(fd * 100, 0)} % — k<sub>g</sub> бага гарна; даралтын зөрүүг багасга.`);
    }
    if (calib) parts.push(`Шалгалт: жишиг ${calib.V.toFixed(1)} см³ → хэмжсэн ${nf(calib.Vg, 2)} см³ (алдаа ${nf((calib.Vg / calib.V - 1) * 100, 2)} %).`);
    X.result(parts.length ? parts.join("<br>") : null);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const p = plug();
    txt(c, "He-порозиметр", 24, 34, { f: F(30, 800), c: "#e2e8f0" });
    const L1 = [["Дээж", `№${pi + 1} · ${core().n.split(" (")[0]}`], ["d × L", `${nf(p.d, 2)} × ${nf(p.L, 2)} см`], ["m_хуурай", `${p.m.toFixed(3)} г`], ["V_b", `${nf(p.Vb, 2)} см³`], ["P₁ / P₂", por1 ? `${nf(por1.P1, 2)} / ${nf(por1.P2, 2)} кПа` : "—"], ["V_g", por1 ? `${nf(por1.Vg, 2)} см³` : "—"], ["φ", por1 ? `${nf(por1.phi * 100, 2)} %` : "—"], ["ρ_g", por1 ? `${nf(por1.rg, 3)} г/см³` : "—"]];
    L1.forEach(([a, b], i) => { txt(c, a, 24, 84 + i * 44, { f: F(22, 600), c: "#94a3b8" }); txt(c, b, 150, 84 + i * 44, { f: FM(22, 700), c: "#7dffb2" }); });
    const P = pts.filter((q) => q.pi === pi).map((q) => [1 / q.Pm, q.kg]);
    const S = [{ pts: P, c: "#38bdf8", dots: 7, line: false }];
    if (fit) { const x1 = Math.max(1, ...P.map((q) => q[0])) * 1.1; S.push({ pts: [[0, fit.kL], [x1, fit.kL * (1 + fit.b * x1)]], c: "#f43f5e", w: 2.5, dash: [10, 6] }); }
    const ky = P.length ? Math.max(...P.map((q) => q[1])) * 1.15 : kAt(p, conf || 3) * 1.6;
    gplot(c, 470, 20, W - 490, H - 30, S, { xr: [0, Math.max(1.05, ...P.map((q) => q[0] * 1.1))], yr: [0, ky], dark: true, fs: 20, xl: "1/P̄m, 1/атм", yl: "k_g, мД",
      over: (sx, sy) => { if (fit) txt(c, `k_L = ${nf(fit.kL, fit.kL < 1 ? 3 : 2)} мД, b = ${nf(fit.b, 3)} атм`, sx(0) + 12, sy(fit.kL) + 24, { f: F(22, 800), c: "#fda4af", halo: "#0b1222", hw: 5 }); } });
    mon.refresh();
  }
  function placeCur() {
    const p = plug(), h = p.L / 10; cur.scale.set(p.d / 3.8, h, p.d / 3.8);
    trayPlugs.forEach((m, i) => { m.scale.set(1, plugs[i].L / 10, 1); m.visible = !(i === pi && at !== "tray"); });
    if (at === "tray") { cur.visible = false; } else cur.visible = true;
  }
  const trayPos = () => [-2.15 - 0.6 + pi * 0.6, 0.05, 1.85], balPos = [6.4, 0.45, -1.35], cellPos = [PX + 0.75, 1.0, PZ - 0.2], holdPos = [HX + 0.75, HY, HZ];
  function toCell(useBillet) {
    const o = useBillet ? billet : cur;
    lid.position.y = 2.35; at = useBillet ? at : "cell";
    if (useBillet) { billet.visible = true; billet.position.set(-6.6 + 0.5, 0.05, 1.75); }
    else { cur.visible = true; cur.rotation.set(0, 0, 0); cur.position.set(...trayPos()); trayPlugs[pi].visible = false; }
    if (!useBillet) mv.go(cur, balPos, 0.9, 0.7, () => { bal.scr.set(plug().m.toFixed(3) + " г"); X.step(0); });
    mv.go(o, cellPos, useBillet ? 1.3 : 1.1, 0.9, () => { lid.position.y = 1.85; bal.scr.set("0.000 г"); });
  }
  function startExpand(useBillet) {
    if (st !== "idle" || mv.busy) { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    if (at === "hold") { X.note("Дээж Хасслерын баригчид байна — эхлээд «Дараагийн дээж» эсвэл урсгалыг дуусга", true); return; }
    vMeas = { billet: !!useBillet, Vs: useBillet ? 30.0 : plug().Vg };
    if (useBillet) { cur.visible = false; trayPlugs.forEach((m, i) => (m.visible = true)); at = "tray"; }
    toCell(useBillet); st = "load"; tq = 0;
  }
  function startFlow() {
    if (st === "fill" || st === "load" || mv.busy) { X.note("Порозиметрийн хэмжилт дуусахыг хүлээнэ үү", true); return; }
    if (st === "exp") { st = "idle"; v2.set(false); v3.set(true); X.note("Порозиметрийн камерыг агааржуулав (V3)"); }
    if (st === "flow") { st = "idle"; X.act("flow", { on: false, n: "N₂ урсгал эхлүүлэх" }); X.note("Хийн урсгалыг зогсоож, дараа нь хажуугийн шахалтыг сулласан"); confT = 0; return; }
    if (+X.p.pin <= +X.p.pback + 2) { X.note("Оролтын даралт эргэх даралтаас их байх ёстой (ΔP > 2 кПа)", true); return; }
    billet.visible = false; lid.position.y = 1.85;
    const go = () => { at = "hold"; st = "conf"; tq = 0; X.note("Эхлээд хажуугийн шахалт өгч байна — дараа нь хий"); };
    if (at !== "hold") { if (at === "tray") { cur.visible = true; cur.position.set(...trayPos()); trayPlugs[pi].visible = false; } else lid.position.y = 2.35;
      mv.go(cur, [HX - 1.6, HY + 0.4, HZ + 0.9], 1.0, 0.6, () => { lid.position.y = 1.85; cur.rotation.set(0, 0, -Math.PI / 2); }); mv.go(cur, holdPos, 0.8, 0.1, go); }
    else go();
    X.act("flow", { on: true, n: "Урсгал зогсоох" });
  }
  function newFlowPoint() {
    const p = plug(), P1 = +X.p.pin, P2 = +X.p.pback, f = flowQ(p, P1, P2, conf);
    const Qm = f.Qa * (1 + R.n(0.01));
    const VM = [1, 2, 5, 10, 20, 50, 100].filter((v) => v / Qm <= 60); const Vm = VM.length ? VM[VM.length - 1] : 1;
    const tSim = Vm / Qm;
    fl = { P1, P2, Qa: f.Qa, Qm, Vm, tSim, tAnim: clamp(tSim / 6, 1.4, 5), kgT: f.kg, Pm: (P1 + P2) / 2 / PATM, fd: f.fd, t: 0, done: false };
    Q = Qm; flDone = null;
  }
  function recordFlow() {
    const f = flDone; if (!f) { X.note("Хөөсөн хальсны хугацааг хэмжиж дуусаагүй байна (эсвэл энэ хэмжилт бүртгэгдсэн)", true); return; }
    const p = plug(), kg = kgFrom(f.Qm, f.P1, f.P2, p); flDone = null;
    pts.push({ pi, P1: f.P1, P2: f.P2, Q: f.Qm, Pm: f.Pm, kg, fd: f.fd });
    X.row([+f.P1.toFixed(1), +f.P2.toFixed(1), +f.Qm.toPrecision(4), +f.Pm.toFixed(3), +kg.toPrecision(4)]); X.step(4);
    doFit(); X.sync();
  }
  function recordPor() {
    if (!vMeas || (st !== "exp" && st !== "idle") || !P2eq) { X.note("Эхлээд «Тэлэлт» хийнэ үү", true); return; }
    if (vMeas.done) { X.note("Энэ тэлэлтийг аль хэдийн бүртгэсэн — дахин тэлүүлнэ үү", true); return; }
    const P2 = Pnow, Vg = VCELL - VREF * (P1m - P2) / P2;
    if (vMeas.billet) { calib = { V: vMeas.Vs, Vg }; X.step(1); X.note(`Жишиг ${vMeas.Vs.toFixed(1)} см³ → ${nf(Vg, 2)} см³`); }
    else { const p = plug(), Vb = Math.PI * (p.d + R.n(0.002)) ** 2 * (p.L + R.n(0.002)) / 4; por1 = { P1: P1m, P2, Vg, Vb, phi: (Vb - Vg) / Vb, rg: (p.m + R.n(0.0006)) / Vg, t: tExp, early: tExp < 20 }; X.step(2); X.step(3); }
    vMeas.done = true; summary(); drawMon(); X.sync();
  }
  function nextSample() {
    if (st !== "idle" && st !== "flow") { X.note("Хэмжилт явагдаж байна", true); return; }
    if (st === "flow") { st = "idle"; X.act("flow", { on: false, n: "N₂ урсгал эхлүүлэх" }); }
    mv.clear(); pi = (pi + 1) % plugs.length; at = "tray"; por1 = null; vMeas = null; fl = flDone = null; P2eq = 0; Pnow = 0; conf = 0; confT = 0; fit = null; billet.visible = false; lid.position.y = 1.85;
    placeCur(); doFit(); X.note(`Дээж №${pi + 1}: d = ${nf(plug().d, 2)} см, L = ${nf(plug().L, 2)} см`);
  }

  const I = {
    title: "Цөмийн сүвэрхэг чанар (гелийн порозиметр, Бойлийн хууль) ба хийн нэвчимтгий чанар (Клинкенбергийн засвар)",
    goal: "Цөмийн цилиндр дээжийн ширхгийн эзлэхүүнийг гелийн тэлэлтээр хэмжиж <b>үр ашигт сүвэрхэг φ</b>, ширхгийн нягтыг тодорхойлох; Хасслерын цөм баригчид азот нэвтрүүлж дундаж даралтын хэд хэдэн утганд хийн нэвчилт k<sub>g</sub>-г хэмжин <b>Клинкенбергийн шулуунаас</b> шингэний эквивалент нэвчилт k<sub>L</sub>-ийг олох (API RP 40).",
    kit: ["Гелийн порозиметр (жишиг ба дээжийн камер, даралтын мэдрэгч 0.01 кПа)", "Жишиг ган цилиндрүүд", "Штангенциркуль, жин 0.001 г", "Хасслерын цөм баригч (хажуугийн шахалт 2–3 МПа)", "N₂ баллон, тохируулагч", "Хөөсөн зарцуулалт хэмжигч", "Цөмийн дээж Ø38 мм (Сокслетоор цэвэрлэж хатаасан)"],
    theory: "<p><b>Бойлийн хууль (изотерм тэлэлт).</b> Жишиг камерыг P₁ хүртэл гелиэр дүүргэж дээжтэй камер руу тэлүүлэхэд P₁·V<sub>ref</sub> = P₂·(V<sub>ref</sub> + V<sub>cell</sub> − V<sub>g</sub>) (манометрийн даралт) → <b>V<sub>g</sub> = V<sub>cell</sub> − V<sub>ref</sub>·(P₁ − P₂)/P₂</b>. Гели жижиг молекултай, шингээгдэхгүй тул хамгийн нарийн сүвэнд нэвтэрнэ — холбоотой (үр ашигт) сүвийг хэмжинэ. V<sub>ref</sub> = 25.0 см³, V<sub>cell</sub> = 60.0 см³.</p>" +
      "<p><b>Сүвэрхэг ба нягт.</b> V<sub>b</sub> = πd²L/4; <b>φ = (V<sub>b</sub> − V<sub>g</sub>)/V<sub>b</sub></b>; ширхгийн нягт ρ<sub>g</sub> = m/V<sub>g</sub> (кварц 2.65, кальцит 2.71, доломит 2.87 г/см³ — эрдсийн найрлагын үнэгүй шалгуур).</p>" +
      "<p><b>Шахагдах хийн Дарсийн хууль.</b> <b>k<sub>g</sub> = 2·μ·Q<sub>b</sub>·P<sub>b</sub>·L / (A·(P₁² − P₂²))</b> [Д; см³/с, сП, см, см², атм], Q<sub>b</sub> — P<sub>b</sub> (атмосферийн) даралтад хэмжсэн зарцуулалт; μ<sub>N₂</sub> = 0.0176 сП (20 °C).</p>" +
      "<p><b>Клинкенбергийн гулсалт.</b> Нарийн сүвэнд хийн молекулын чөлөөт гүйлтийн урт сүвний хэмжээтэй дөхөж ханан дээр «гулсана»: <b>k<sub>g</sub> = k<sub>L</sub>·(1 + b/P̄<sub>m</sub>)</b>, P̄<sub>m</sub> = (P₁ + P₂)/2 → k<sub>g</sub> – 1/P̄<sub>m</sub> шулууны огтлол = k<sub>L</sub>, налалт = k<sub>L</sub>·b. Хейдийн корреляци: b ≈ 0.777·k<sub>L</sub><sup>−0.39</sup> атм (= 11.4·k<sup>−0.39</sup> psi) — нягт чулуулагт b их.</p>" +
      "<p><b>Форхаймер.</b> Их хурдад инерцийн эсэргүүцэл: −dP/dx = μv/k + βρv² (β ≈ 6.15·10¹⁰·k<sup>−1.55</sup> 1/фут) — өндөр нэвчилттэй дээжинд ΔP их үед k<sub>g</sub> бодитоос бага гарна. Хажуугийн шахалт: k = k₀·e<sup>−γ(σ − 3 МПа)</sup>, γ = 0.01–0.05 1/МПа. Козени–Карман: k ∝ φ³/(1 − φ)²; урсгалын бүсийн индекс FZI = RQI/φ<sub>z</sub>, RQI = 0.0314·√(k/φ) мкм.</p>",
    safety: "Даралттай баллон, шугамыг бэхлэх; хажуугийн шахалтыг хийн даралтаас өмнө өгч, дараа нь сулла; азот битүү өрөөнд хүчилтөрөгч шахна — агааржуулалт.",
    steps: ["Дээжийн диаметр, урт, хуурай массыг хэмжинэ", "Жишиг цилиндрээр камерын эзлэхүүнийг шалгана", "Жишиг камерыг ~700 кПа хүртэл гелиэр дүүргэж P1-ийг бүртгээд дээжийн камер руу тэлүүлж P2-ийг уншина", "φ, ширхгийн нягтыг тооцоолно", "Дээжийг Хасслерын баригчид хийж 4–5 дундаж даралтад Q, P1, P2-ийг хэмжинэ", "kg–1/Pm шулуунаас kL, b-г олно"],
    params: [
      { k: "core", n: "Цөмийн дээж", opts: Object.entries(CORE).map(([k, v]) => [k, v.n]), v: "tams" },
      { k: "p1", n: "Жишиг камерын даралт P₁", u: "кПа", min: 300, max: 900, step: 10, v: 700 },
      { k: "pin", n: "Оролтын даралт (абс)", u: "кПа", min: 120, max: 600, step: 5, v: 200 },
      { k: "pback", n: "Эргэх даралт (абс)", u: "кПа", min: 101, max: 400, step: 1, v: 101 },
      { k: "conf", n: "Хажуугийн шахалт σ", u: "МПа", min: 2, max: 20, step: 0.5, v: 3 },
    ],
    actions: [{ k: "exp", n: "Тэлэлт (V2 нээх)", pri: true, icon: "play" }, { k: "cal", n: "Жишиг цилиндрээр шалгах", icon: "play" }, { k: "flow", n: "N₂ урсгал эхлүүлэх", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "pen" }, { k: "next", n: "Дараагийн дээж", icon: "reset" }],
    chart: { x: "1/P̄m, 1/атм", y: "k_g, мД", type: "scatter", fit: true, series: [{ n: "k_g", c: "#2563eb" }] },
    cols: ["P1, кПа", "P2, кПа", "Q, см³/с", "Pm, атм", "kg, мД"],
    view: { pos: [0.3, 7.0, 14.8], target: [0, 1.2, -0.3] },
    reset() {
      R.seed(hseed("poro:" + X.p.core)); makePlugs(); plugM.color.copy(X.col(core().c));
      st = "idle"; tq = 0; at = "tray"; P1m = Pnow = P2eq = 0; tExp = 0; por1 = calib = vMeas = fl = flDone = fit = null; pts = []; conf = 0; confT = 0; Q = 0; filmY = 0;
      mv.clear(); billet.visible = false; lid.position.y = 1.85; v1.set(false); v2.set(false); v3.set(true);
      placeCur(); X.plotClear(); X.chartCfg({ lines: [] }); X.result(null); X.act("flow", { on: false, n: "N₂ урсгал эхлүүлэх" }); bal.scr.set("0.000 г"); sw.scr.set("0.00 с"); drawMon();
    },
    onParam(k) {
      if (k === "core") { I.reset(); X.clearRows(); X.note(core().n + ": шинэ дээжүүд тавиурт"); }
      if (k === "conf" && st === "flow") { X.note("Хажуугийн шахалт өөрчлөгдлөө — нэвчилт буурна/өснө"); confT = 0; st = "conf"; tq = 0; }
      if ((k === "pin" || k === "pback") && st === "flow") newFlowPoint();
    },
    onAction(k) {
      if (k === "exp") startExpand(false);
      else if (k === "cal") startExpand(true);
      else if (k === "flow") startFlow();
      else if (k === "rec") { if (st === "flow") recordFlow(); else recordPor(); }
      else if (k === "next") nextSample();
    },
    tick(dt) {
      mv.tick(dt);
      if (st === "load") { if (!mv.busy) { st = "fill"; tq = 0; v1.set(true); v2.set(false); v3.set(false); P1m = +X.p.p1 + R.n(0.05); } }
      else if (st === "fill") {
        tq += dt; Pnow = P1m * ease(tq / 1.4);
        if (tq >= 1.4) { Pnow = P1m; v1.set(false); if (tq >= 1.9) { st = "exp"; tq = 0; tExp = 0; v2.set(true); const Vs = vMeas.Vs; P2eq = P1m * VREF / (VREF + VCELL - Vs); vMeas.done = false; } }
      } else if (st === "exp") {
        tExp += dt * 2.2; Pnow = P2eq + (P1m - P2eq) * Math.exp(-tExp / 0.45) - 0.011 * P2eq * Math.exp(-tExp / 5) + R.n(0.05);
        if (tExp > 45) { st = "idle"; }
      } else if (st === "conf") {
        tq += dt; const tgt = +X.p.conf; conf = lerp(conf, tgt, clamp(dt * 2.5, 0, 1)); lever.rotation.z = Math.sin(tq * 9) * 0.35;
        if (Math.abs(conf - tgt) < 0.05 || tq > 2.5) { conf = tgt; lever.rotation.z = 0; st = "flow"; newFlowPoint(); }
      } else if (st === "flow" && fl) {
        fl.t += dt; const u = clamp(fl.t / fl.tAnim, 0, 1); filmY = u;
        sw.scr.set((fl.tSim * u).toFixed(2) + " с");
        if (u >= 1 && !fl.done) { fl.done = true; flDone = Object.assign({}, fl); X.note(`Хальс ${fl.Vm} см³ замыг ${fl.tSim.toFixed(2)} с-т туулав → Q = ${fl.Qm.toPrecision(3)} см³/с`); }
        if (fl.t > fl.tAnim + 2.5) { const keep = fl; newFlowPoint(); if (keep.done) { fl.t = 0; } }
      }
      if (st !== "flow" && st !== "conf" && conf > 0 && at !== "hold") conf = Math.max(0, conf - dt * 6);
      gConf.set(conf); gIn.set(st === "flow" || st === "conf" ? (st === "flow" ? +X.p.pin : 101) : 101); gOut.set(st === "flow" ? +X.p.pback - 101 : 0);
      film.position.y = BTY0 + 0.05 + filmY * (BTY1 - BTY0 - 0.15);
      setL(pscr, (st === "fill" || st === "exp" || P2eq ? Pnow.toFixed(2) : "0.00") + " кПа");
      setL(lblP, st === "exp" ? `t = ${tExp.toFixed(0)} с ${tExp < 20 ? "(тэнцвэржиж байна…)" : "✓"}` : st === "fill" ? "P₁ дүүргэж байна" : "");
    },
    read() {
      const p = plug(), r = por1 || {};
      return [["P₁", P1m ? nf(P1m, 2) : "—", "кПа"], ["P₂", P2eq ? nf(Pnow, 2) : "—", "кПа"], ["V_g", nf(r.Vg, 2), "см³"], ["V_b", nf(r.Vb ?? p.Vb, 2), "см³"], ["φ", r.phi != null ? nf(r.phi * 100, 1) : "—", "%"], ["ρ_g", nf(r.rg, 3), "г/см³"],
        ["Q", fl ? fl.Qm.toPrecision(3) : "—", "см³/с"], ["k_g", flDone ? kgFrom(flDone.Qm, flDone.P1, flDone.P2, p).toPrecision(3) : "—", "мД"], ["k_L", fit ? fit.kL.toPrecision(3) : "—", "мД"], ["b", fit ? nf(fit.b, 3) : "—", "атм"]];
    },
    busy: () => st !== "idle" || mv.busy,
    snap: () => ({ pts, pi, por1, calib }),
    load(s) {
      if (!s) return; pts = Array.isArray(s.pts) ? s.pts.map((q) => ({ pi: +q.pi || 0, P1: +q.P1 || 0, P2: +q.P2 || 0, Q: +q.Q || 0, Pm: +q.Pm || 1, kg: +q.kg || 0, fd: +q.fd || 0 })) : [];
      pi = clamp(+s.pi || 0, 0, plugs.length - 1); por1 = s.por1 && typeof s.por1 === "object" ? s.por1 : null; calib = s.calib && typeof s.calib === "object" ? s.calib : null; placeCur(); doFit();
    },
  };
  shadow(por); shadow(hold);
  return I;
};

/* ======================= archie — формацийн фактор, эсэргүүцлийн индекс, Арчийн m, n ======================= */
PE.archie = (X) => {
  const SETS = {
    clean: { n: "Цэвэр элсэн чулуу", phi: [0.09, 0.13, 0.16, 0.19, 0.23, 0.27], a: 1, m: 1.95, qv: 0, c: "#e2c98f", sw0: 0.1 },
    shaly: { n: "Шаварлаг элсэн чулуу", phi: [0.1, 0.14, 0.17, 0.2, 0.23, 0.26], a: 1, m: 1.85, qv: 0.06, c: "#a89c80", sw0: 0.22 },
    vuggy: { n: "Ан цавт (вугтай) шохойн чулуу", phi: [0.06, 0.09, 0.12, 0.15, 0.18, 0.21], a: 1, m: 2.4, qv: 0, c: "#d9d6c8", sw0: 0.12 },
  };
  const WET = { ww: { n: "Усанд норгодог (water-wet)", nn: 2.0, lam: 0.9 }, mixed: { n: "Холимог норголт", nn: 2.6, lam: 0.7 }, ow: { n: "Тосонд норгодог (oil-wet)", nn: 4.0, lam: 0.6 } };
  const PCST = [0, 35, 70, 140, 280, 550, 1000, 1500];
  const R = mkRng(1);
  const set = () => SETS[X.p.set] || SETS.clean, wet = () => WET[X.p.wet] || WET.ww;
  const D = 3.8, LEN = 5.0, AR = Math.PI * D * D / 4; // см
  let plugs = [];
  function makePlugs() {
    const s = set();
    plugs = s.phi.map((p0, i) => {
      const phi = clamp(p0 + R.n(0.004), 0.03, 0.35), Vb = AR * LEN, Vp = Vb * phi, rg = s === SETS.vuggy ? 2.71 : 2.65;
      const qv = s.qv ? s.qv / Math.max(0.06, phi) * (1 + R.n(0.05)) : 0;
      return { i, phi, Vb, Vp, mdry: Vb * (1 - phi) * rg, qv, Pd: 20 * (0.2 / phi) ** 1.5, swir: clamp(s.sw0 + 0.9 * (0.24 - phi), 0.06, 0.5), mErr: Math.exp(R.n(0.02)), cErr: 0.03 + 0.05 * R.u() };
    });
  }
  // давсны уусмал: NaCl г/л → ppm, нягт, Rw (24 °C, Бейтман–Конен ойролцоолол) → Арпсын засвар
  const brine = (S, Tc) => { const rho = 0.998 + 0.000695 * S, ppm = S * 1000 / rho, rw24 = 0.0123 + 3647.5 / ppm ** 0.955; return { rho, ppm, rw: rw24 * (24 + 21.5) / (Tc + 21.5), rw24 }; };
  const Bws = (rw) => 4.6 * (1 - 0.6 * Math.exp(-0.77 / rw)); // С/м per мэкв/мл (25 °C)
  const nEff = (sw) => { const w = X.p.wet; return w === "ow" ? 4 + 2 * clamp((1 - sw) / 0.8, 0, 1) : wet().nn; };
  // жинхэнэ Ro, Rt (Ом·м): цэвэр — Арчи, шаварлаг — Уаксман–Смитс
  function trueRt(p, sw) {
    const s = set(), b = brine(+X.p.sal, +X.p.T), F = s.a / p.phi ** s.m, n = nEff(sw);
    if (!p.qv) return F * b.rw * sw ** -n;
    const Cw = 1 / b.rw, B = Bws(b.rw) * (+X.p.T + 21.5) / 46.5, Ct = sw ** n * (Cw + B * p.qv / sw) / F;
    return 1 / Ct;
  }
  const swEq = (p, pc) => pc <= p.Pd ? 1 : p.swir + (1 - p.swir) * (p.Pd / pc) ** wet().lam;

  /* ---- 3D ---- */
  const CX = -0.4, CZ = 0.2, steelM = X.mat("#c3c9d1", { m: 0.85, r: 0.28 }), silver = X.mat("#e5e7eb", { m: 0.95, r: 0.15 });
  // цахилгаан эсэргүүцлийн үүр
  const cell = new T.Group(); X.add(cell, CX, 0, CZ);
  cell.add(X.rbox(2.6, 0.18, 1.1, 0.05, "#1f2937", { r: 0.6 }));
  [-1.15, 1.15].forEach((x) => { const p = X.box(0.12, 1.1, 0.12, "#64748b", { m: 0.6 }); p.position.set(x, 0.18, -0.35); cell.add(p); });
  const cBar = X.box(2.5, 0.12, 0.16, "#475569", { m: 0.6 }); cBar.position.set(0, 1.28, -0.35); cell.add(cBar);
  const scr = X.cyl(0.04, 0.04, 1.4, "#9ca3af", { m: 0.85 }); scr.rotation.z = -Math.PI / 2; scr.position.set(-1.1, 0.72, 0); cell.add(scr);
  const knob = X.cyl(0.13, 0.13, 0.1, "#111827"); knob.rotation.z = -Math.PI / 2; knob.position.set(-1.25, 0.72, 0); cell.add(knob);
  const PLY = 0.72, sleeve = X.cyl(0.24, 0.24, 0.56, "#111827", { r: 0.7, seg: 28 }); sleeve.rotation.z = -Math.PI / 2; sleeve.position.set(-0.36, PLY, 0); cell.add(sleeve);
  X.tag(sleeve, "Резинэн ханцуйвч — дээжийн хажуугаар гүйдэл гоожихоос хамгаална");
  const eL = X.cyl(0.23, 0.23, 0.06, silver, { seg: 28 }); eL.rotation.z = -Math.PI / 2; eL.position.set(-0.39, PLY, 0); cell.add(eL);
  const eR = X.cyl(0.23, 0.23, 0.06, silver, { seg: 28 }); eR.rotation.z = -Math.PI / 2; eR.position.set(0.17, PLY, 0); cell.add(eR);
  X.tag(eL, "Мөнгөн гүйдлийн электрод (A, B)");
  const rings = [-0.14, 0.12].map((x) => { const r = new T.Mesh(new T.TorusGeometry(0.245, 0.018, 8, 32), silver); r.rotation.y = Math.PI / 2; r.position.set(x, PLY, 0); cell.add(r); return r; });
  const pushR = X.box(0.4, 0.3, 0.3, "#334155", { m: 0.5 }); pushR.position.set(0.43, PLY - 0.15, 0); cell.add(pushR);
  X.tag(cell, "Цөмийн эсэргүүцлийн үүр (2/4 электрод), хавчаартай");
  const lcr = X.device({ w: 2.0, h: 1.0, d: 1.4, color: "#e8ecf1", screen: { w: 1.5, h: 0.5, y: 0.62, bg: "#071018", fg: "#7dd3fc", px: 420 }, knobs: [[-0.6, 0.18], [0.0, 0.18], [0.6, 0.18, "#dc2626"]] });
  X.add(lcr.g, CX - 2.6, 0, CZ - 0.9, 0.25); X.tag(lcr.g, "LCR метр (100 Гц – 10 кГц)");
  X.wire([CX - 0.4, PLY + 0.25, CZ], [CX - 1.62, 0.55, CZ - 0.75], "#dc2626", { sag: 0.4 }); X.wire([CX + 0.2, PLY + 0.25, CZ], [CX - 1.62, 0.4, CZ - 0.95], "#111827", { sag: 0.6 });
  // кондуктометр + уусмал
  const bk = X.vessel("beaker", { r: 0.42, h: 0.9, color: "#cfe8ff", level: 0.7, op: 0.45 }); X.add(bk.g, -3.6, 0, 1.75); X.tag(bk.g, "NaCl уусмал (давхаргын усны загвар)");
  const prb = X.cyl(0.05, 0.05, 1.3, "#111827"); X.add(prb, -3.6, 0.15, 1.75);
  const cm = X.device({ w: 1.0, h: 0.4, d: 0.9, color: "#334155", screen: { w: 0.8, h: 0.22, y: 0.24, bg: "#071018", fg: "#86efac" } }); X.add(cm.g, -4.75, 0, 2.0, 0.4); X.tag(cm.g, "Кондуктометр (температурын засвартай)");
  X.wire([-3.6, 1.45, 1.75], [-4.7, 0.42, 1.8], "#111827", { sag: 0.2 });
  // вакуум ханалтын хонх
  const VX = -6.0, VZ = -0.8;
  X.add(X.cyl(0.95, 0.95, 0.12, "#64748b", { m: 0.6 }), VX, 0, VZ);
  const bell = X.lathe([[0.86, 0], [0.86, 0.9], [0.8, 1.2], [0.6, 1.42], [0.3, 1.55], [0.12, 1.58], [0.12, 1.72], [0.001, 1.72]], X.glass, { seg: 36 }); bell.renderOrder = 2; X.add(bell, VX, 0.12, VZ);
  X.tag(bell, "Вакуум ханалтын хонх: дээжийг вакуумдаад уусмалаар ханаана");
  const vdish = X.cyl(0.6, 0.6, 0.18, X.glass, { open: true }); X.add(vdish, VX, 0.12, VZ);
  const vbr = X.cyl(0.58, 0.58, 0.14, own(X, "#cfe8ff", { op: 0.5 })); X.add(vbr, VX, 0.13, VZ);
  const vp = X.rbox(1.1, 0.7, 0.8, 0.08, "#1e3a8a", { r: 0.5 }); X.add(vp, VX + 0.3, 0, VZ - 1.55); X.tag(vp, "Вакуум насос");
  pipe(X, [[VX + 0.3, 0.6, VZ - 1.2], [VX + 0.5, 0.4, VZ - 0.7], [VX + 0.8, 0.08, VZ - 0.3]], 0.03, "#7f1d1d", { m: 0, r: 0.6 });
  const vg = gauge(X, { r: 0.2, max: 100, unit: "кПа", label: "вакуум", stem: false }); vg.g.position.set(VX + 0.3, 1.0, VZ - 1.2); X.g.add(vg.g);
  const vst = X.box(0.05, 0.3, 0.05, "#64748b"); vst.position.set(VX + 0.3, 0.7, VZ - 1.25); X.g.add(vst);
  // сүвэрхэг хавтант капилляр даралтын сав
  const PVX = 2.5, PVZ = -0.6;
  const pv = new T.Group(); X.add(pv, PVX, 0, PVZ);
  pv.add(X.cyl(0.75, 0.75, 0.9, steelM, { seg: 36 })); const pvl = X.cyl(0.85, 0.85, 0.16, "#8b949e", { m: 0.85, r: 0.3, seg: 36 }); pvl.position.y = 0.9; pv.add(pvl);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, b = X.cyl(0.05, 0.05, 0.24, "#374151", { m: 0.7 }); b.position.set(Math.cos(a) * 0.74, 0.86, Math.sin(a) * 0.74); pv.add(b); }
  const pvg = gauge(X, { r: 0.26, max: 1.6, unit: "МПа", label: "Pc (N₂)" }); pvg.g.position.set(0.0, 1.55, 0.2); pv.add(pvg.g);
  const drip = X.vessel("cyl", { r: 0.12, h: 0.9, color: "#cfe8ff", level: 0.05, marks: 10 }); X.add(drip.g, PVX + 1.05, 0, PVZ + 0.55); X.tag(drip.g, "Шахагдан гарсан уусмалын хэмжих цилиндр");
  pipe(X, [[PVX + 0.7, 0.15, PVZ + 0.2], [PVX + 1.0, 0.2, PVZ + 0.5], [PVX + 1.05, 0.92, PVZ + 0.55]], 0.025, "#f1f5f9", { m: 0, r: 0.4 });
  X.tag(pv, "Сүвэрхэг хавтант капилляр даралтын үүр (0–1.5 МПа): керамик хавтан зөвхөн усыг нэвтрүүлнэ");
  const n2 = bottle(X, { c: "#1f2937", h: 3.0, r: 0.34, label: "N₂", g1: 20, g2: 1.6 }); X.add(n2.g, PVX + 0.4, 0, PVZ - 1.7);
  pipe(X, [[PVX + 0.4, n2.topY, PVZ - 1.5], [PVX + 0.2, 1.8, PVZ - 0.6], [PVX, 1.06, PVZ]], 0.03, "#9ca3af");
  // жин
  const bal = X.device({ w: 1.3, h: 0.4, d: 1.5, color: "#e9edf3", screen: { w: 0.9, h: 0.2, y: 0.23, bg: "#0b1a12" } }); X.add(bal.g, 4.9, 0, 1.3);
  const pan = X.cyl(0.42, 0.42, 0.03, "#d0d6dd", { m: 0.85, r: 0.25 }); X.add(pan, 4.9, 0.42, 1.15); X.tag(bal.g, "Аналитик жин (0.001 г)"); bal.scr.set("0.000 г");
  // дээжийн тавиур (шошготой)
  const TRX = -2.3, TRZ = 2.25, plugGeo = new T.CylinderGeometry(0.19, 0.19, 0.5, 26); plugGeo.translate(0, 0.25, 0);
  const plugM = own(X, set().c, { r: 0.9 }), wetM = own(X, mix(set().c, "#4b5563", 0.35), { r: 0.6 });
  X.add(tray(X, 3.4, 0.8, "#7c8796"), TRX, 0, TRZ);
  const tplugs = [], tlabels = [];
  for (let i = 0; i < 6; i++) { const m = new T.Mesh(plugGeo, plugM); m.position.set(TRX - 1.4 + i * 0.56, 0.05, TRZ); X.g.add(m); tplugs.push(m); const t = X.text("№6 27%", { w: 0.52, size: 48 }); t.position.set(TRX - 1.4 + i * 0.56, 0.07, TRZ + 0.32); t.rotation.x = -Math.PI / 2; X.g.add(t); tlabels.push(t); }
  X.tag(tplugs[0], "Цөмийн дээжүүд (өөр өөр φ) — №1…6");
  const cur = new T.Mesh(plugGeo, wetM); cur.visible = false; X.g.add(cur);
  const mon = X.monitor({ w: 3.0, h: 1.85 }); X.add(mon.g, 5.3, 0, -1.7, -0.35); X.tag(mon.g, "Монитор: lg F – lg φ ба lg I – lg Sw");
  X.label("Эсэргүүцлийн үүр", [CX, 1.75, CZ]); X.label("Вакуум ханалт", [VX, 2.2, VZ]); X.label("Сүвэрхэг хавтан (Pc)", [PVX, 2.2, PVZ]);
  const lblT = X.label("", [PVX, 2.55, PVZ], { cls: "big" });

  /* ---- төлөв ---- */
  let st = "idle", tq = 0, ip = -1, ro = [], des = [], lastR = null, swNow = 1, swT = 1, pcNow = 0, days = 0, wgh = null, rtNow = null, pos = "tray", logSw = null, fitF = null, fitI = null;
  const mv = mover();
  const cellPos = [CX - 0.33, PLY - 0.19 + 0.0, CZ];
  function placeTray() { tplugs.forEach((m, i) => (m.visible = !(i === ip && pos !== "tray"))); }
  function meas(rt) {
    // LCR-ийн уншилт: R = r·L/A (Ом); 2 электродод контактын + туйлшралын алдаа
    const p = plugs[ip], Rtrue = rt * (LEN / 100) / (AR / 1e4), two = X.p.el === "2", f = +X.p.f;
    let e = 1; if (two) e *= 1 + p.cErr + (f <= 100 ? 0.04 : f >= 10000 ? -0.005 : 0); else e *= f >= 10000 ? 0.996 : 1;
    const Rm = Rtrue * e * (1 + R.n(0.008));
    return { R: Rm, r: Rm * (AR / 1e4) / (LEN / 100) };
  }
  function doFits() {
    const a = ro.map((q) => [Math.log10(q.phi), q.F]);
    fitF = null; if (a.length >= 2) { const f = X.linfit(a.map(([x, y]) => [x, Math.log10(y)])); if (f) fitF = { m: -f.a, a: 10 ** f.b, r2: f.r2 }; }
    const b = des.filter((q) => q.sw < 0.999).map((q) => [Math.log10(q.sw), q.I]);
    fitI = null; if (b.length >= 2) { const f = X.linfit(b.map(([x, y]) => [x, Math.log10(y)])); if (f) fitI = { n: -f.a, c: 10 ** f.b, r2: f.r2 }; }
  }
  function plot() {
    doFits();
    if (X.p.cv === "I") X.plotSet(0, des.filter((q) => q.sw < 0.999).map((q) => [+Math.log10(q.sw).toFixed(4), +q.I.toPrecision(4)]).sort((x, y) => x[0] - y[0]));
    else X.plotSet(0, ro.map((q) => [+Math.log10(q.phi).toFixed(4), +q.F.toPrecision(4)]).sort((x, y) => x[0] - y[0]));
    summary(); drawMon();
  }
  function chartMode() {
    if (X.p.cv === "I") X.chartCfg({ x: "lg Sw", y: "I = Rt/Ro (лог)", type: "scatter", logy: true, fit: true, series: [{ n: "I – Sw", c: "#e11d48" }] });
    else X.chartCfg({ x: "lg φ", y: "F = Ro/Rw (лог)", type: "scatter", logy: true, fit: true, series: [{ n: "F – φ", c: "#2563eb" }] });
    plot();
  }
  function summary() {
    const b = brine(+X.p.sal, +X.p.T), parts = [];
    if (fitF) parts.push(`F – φ: <b>a = ${nf(fitF.a, 2)}, m = ${nf(fitF.m, 2)}</b> (R² = ${fitF.r2.toFixed(3)}, ${ro.length} дээж)` + (X.p.set === "shaly" && +X.p.sal < 60 ? " — ⚠️ давс багатай уусмалд шаварлаг дээжийн илүүдэл дамжуулалт F-ийг бууруулж m<sub>илэрхий</sub>-г бага гаргана (Уаксман–Смитс)." : X.p.set === "vuggy" ? " — вугууд холбоогүй тул гүйдлийн зам мушгиа ихтэй: m &gt; 2." : ""));
    if (fitI) parts.push(`I – Sw: <b>n = ${nf(fitI.n, 2)}</b> (R² = ${fitI.r2.toFixed(3)})` + (X.p.wet === "ow" ? " — тосонд норгодог: усны давхарга тасарч n их, бага Sw-д муруйлт." : ""));
    if (X.p.el === "2" && ro.length) parts.push("ℹ️ 2 электродын горимд контактын эсэргүүцэл (+3…8 %) R-ийг өсгөнө — 4 электродоор шалгаж үзээрэй.");
    if (logSw) parts.push(`Каротаж: φ = ${logSw.phi}, R<sub>t</sub> = ${logSw.rt} Ом·м, R<sub>w</sub>(${logSw.T} °C) = ${nf(logSw.rw, 3)} Ом·м → <b>S<sub>w</sub> = ${nf(logSw.sw * 100, 1)} %</b> (тохируулсан a, m, n) ба ${nf(logSw.sw2 * 100, 1)} % (a = 1, m = n = 2) → S<sub>o</sub>-ийн зөрүү ${(logSw.sw2 >= logSw.sw ? "+" : "−") + nf(Math.abs(logSw.sw2 - logSw.sw) * 100, 1)} ханалтын нэгж (n = 2 гэж үзвэл тосыг ${logSw.sw2 < logSw.sw ? "хэтрүүлж" : "дутуу"} үнэлнэ).`);
    X.result(parts.length ? parts.join("<br>") : null);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const hw = W / 2;
    const P1 = ro.map((q) => [q.phi, q.F]), S1 = [{ pts: P1, c: "#38bdf8", dots: 7, line: false }];
    if (fitF) S1.push({ pts: [[0.03, fitF.a * 0.03 ** -fitF.m], [0.4, fitF.a * 0.4 ** -fitF.m]], c: "#f43f5e", w: 2.5, dash: [9, 6] });
    gplot(c, 6, 40, hw - 12, H - 46, S1, { logx: true, logy: true, xr: [0.04, 0.4], yr: [2, 500], dark: true, fs: 18, xl: "φ", yl: "F" });
    txt(c, fitF ? `F = ${nf(fitF.a, 2)}/φ^${nf(fitF.m, 2)}` : "F = a/φᵐ", 70, 24, { f: F(24, 800), c: "#e2e8f0" });
    const P2 = des.filter((q) => q.sw < 0.999).map((q) => [q.sw, q.I]), S2 = [{ pts: P2, c: "#fb7185", dots: 7, line: false }];
    if (fitI) S2.push({ pts: [[0.05, fitI.c * 0.05 ** -fitI.n], [1, fitI.c]], c: "#facc15", w: 2.5, dash: [9, 6] });
    gplot(c, hw + 6, 40, hw - 12, H - 46, S2, { logx: true, logy: true, xr: [0.05, 1], yr: [1, 1000], dark: true, fs: 18, xl: "Sw", yl: "I" });
    txt(c, fitI ? `I = Sw^−${nf(fitI.n, 2)}` : "I = Sw⁻ⁿ", hw + 70, 24, { f: F(24, 800), c: "#e2e8f0" });
    mon.refresh();
  }
  function measureRo() {
    if (st !== "idle" || mv.busy) { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    if (des.length || pcNow > 0) { X.note("Усгүйжүүлэлт эхэлсэн — «Эхнээс» дарж Ro-ийн цувааг шинээр эхлүүлнэ үү", true); return; }
    ip = (ip + 1) % 6; pos = "move"; swNow = swT = 1; placeTray(); cur.visible = true; cur.rotation.set(0, 0, 0);
    cur.position.set(TRX - 1.4 + ip * 0.56, 0.05, TRZ);
    mv.go(cur, [VX, 0.2, VZ], 1.0, 1.4, () => { st = "vac"; tq = 0; }); st = "move";
  }
  function startDesat() {
    if (st !== "idle" || mv.busy) { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    if (ip < 0 || !ro.some((q) => q.i === ip)) { X.note("Эхлээд Ro-г хэмжсэн дээж хэрэгтэй", true); return; }
    const nx = PCST.find((v) => v > +X.p.pc + 1); if (nx == null) { X.note("Хамгийн их даралт 1.5 МПа-д хүрсэн", true); return; }
    X.setParam("pc", nx); goPlate();
  }
  function goPlate() { if (pos === "plate") { pcNow = +X.p.pc; return; } cur.rotation.set(0, 0, 0); mv.go(cur, [PVX, 0.3, PVZ], 1.2, 1.4, () => { pos = "plate"; pcNow = +X.p.pc; cur.visible = false; X.step(3); }); pos = "move"; }
  function weigh() {
    if (st !== "idle" || mv.busy) { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    if (ip < 0 || pos === "tray") { X.note("Дээж сонгогдоогүй байна", true); return; }
    const p = plugs[ip], b = brine(+X.p.sal, +X.p.T);
    cur.visible = true; if (pos === "plate") cur.position.set(PVX, 1.0, PVZ);
    const go2 = () => {
      const m = p.mdry + b.rho * p.Vp * swNow + R.n(0.0007), sw = (m - p.mdry) / (b.rho * p.Vp);
      bal.scr.set(m.toFixed(3) + " г");
      mv.go(cur, [cellPos[0], cellPos[1], cellPos[2]], 1.0, 0.9, () => { cur.rotation.set(0, 0, -Math.PI / 2); cur.position.set(CX - 0.33, PLY, CZ); pos = "cell";
        // профилын жигд бус байдал: тэнцвэржээгүй үед уртын дагуу Sw өөр
        const dlt = clamp((swNow - swT) * 1.6, 0, 0.5); let rs = 0; for (let k = 0; k < 10; k++) { const s = clamp(swNow + dlt * (k / 9 - 0.5), 0.02, 1); rs += trueRt(p, s); } rs /= 10;
        rtNow = meas(rs); wgh = { m, sw, swTrue: swNow, R: rtNow.R, rt: rtNow.r, eq: Math.abs(swNow - swT) < 0.01, pc: pcNow }; lcrShow(rtNow.R); X.step(4); bal.scr.set("0.000 г"); });
    };
    mv.go(cur, [4.9, 0.45, 1.15], 1.0, 0.9, go2); pos = "move";
  }
  function record() {
    if (st !== "idle" || mv.busy) { X.note("Хэмжилт дуусахыг хүлээнэ үү", true); return; }
    const b = brine(+X.p.sal, +X.p.T);
    if (pcNow <= 0 && lastR && !ro.some((q) => q.i === lastR.i)) {
      const p = plugs[lastR.i], F = lastR.r / b.rw; ro.push({ i: lastR.i, phi: p.phi, ro: lastR.r, F });
      X.row([`№${lastR.i + 1}`, +p.phi.toFixed(3), +lastR.r.toPrecision(4), +F.toPrecision(4), 1, +lastR.r.toPrecision(4), 1]); X.step(1); if (ro.length >= 3) X.step(2);
    } else if (wgh && !wgh.done) {
      const r0 = ro.find((q) => q.i === ip); if (!r0) { X.note("Энэ дээжийн Ro бүртгэгдээгүй", true); return; }
      const I = wgh.rt / r0.ro; des.push({ sw: wgh.sw, I, rt: wgh.rt, pc: wgh.pc }); wgh.done = true;
      X.row([`№${ip + 1} Pc ${wgh.pc}`, +plugs[ip].phi.toFixed(3), +r0.ro.toPrecision(4), +r0.F.toPrecision(4), +wgh.sw.toFixed(3), +wgh.rt.toPrecision(4), +I.toPrecision(4)]);
      if (!wgh.eq) X.note("⚠️ Тэнцвэржилт дуусаагүй үед жигнэсэн — Sw их, профил жигд бус", true);
      if (des.length >= 3) X.step(4);
      // үргэлжлүүлэн хавтан дээр буцаана
      if (PCST.some((v) => v > pcNow)) { cur.rotation.set(0, 0, 0); mv.go(cur, [PVX, 0.3, PVZ], 1.1, 1.3, () => { pos = "plate"; cur.visible = false; }); pos = "move"; }
    } else { X.note("Бүртгэх шинэ хэмжилт алга — Ro хэмжих эсвэл жигнэх", true); return; }
    plot(); X.sync();
  }
  function computeLog() {
    if (!fitF || !fitI) { X.note("a, m (≥ 2 Ro) ба n (≥ 2 шат)-ийг эхлээд тодорхойлно уу", true); return; }
    const T0 = 65, b = brine(+X.p.sal, T0), phi = 0.18, rt = 15;
    const sw = (fitF.a * b.rw / (phi ** fitF.m * rt)) ** (1 / fitI.n), sw2 = (1 * b.rw / (phi ** 2 * rt)) ** 0.5;
    logSw = { phi, rt, T: T0, rw: b.rw, sw: clamp(sw, 0, 1), sw2: clamp(sw2, 0, 1) }; X.step(5); summary(); X.sync();
  }
  function lcrShow(Rm) { lcr.scr.set([`R = ${Rm < 1000 ? Rm.toFixed(2) : (Rm / 1000).toFixed(3) + "k"} Ω`, `${+X.p.f >= 1000 ? +X.p.f / 1000 + " кГц" : X.p.f + " Гц"} · ${X.p.el}-эл`]); }

  const I = {
    title: "Цөмийн цахилгаан шинж: формацийн фактор, эсэргүүцлийн индекс, Арчийн m ба n",
    goal: "Давсны уусмалаар 100 % ханасан цөмүүдийн эсэргүүцэл R<sub>o</sub>-г хэмжиж <b>формацийн фактор F = R<sub>o</sub>/R<sub>w</sub></b>-ийн φ-ээс хамаарлаар цементацийн илтгэгч <b>m</b>-ийг, сүвэрхэг хавтангаар шингэнийг шатлан шахан гаргаж <b>эсэргүүцлийн индекс I – S<sub>w</sub></b>-ээр ханалтын илтгэгч <b>n</b>-ийг тодорхойлж, каротажийн R<sub>t</sub>-ээс усны ханалтыг тооцоолох.",
    kit: ["2/4 электродтой цөмийн эсэргүүцлийн үүр, LCR метр (1 кГц)", "NaCl уусмал, кондуктометр", "Вакуум ханалтын төхөөрөмж", "Сүвэрхэг хавтант капилляр даралтын үүр (0–1.5 МПа)", "Аналитик жин", "5–6 цөмийн дээж өөр өөр φ-тэй"],
    theory: "<p><b>Уусмалын эсэргүүцэл.</b> R<sub>w</sub>-г давсжилт (NaCl, ppm) ба температураас: 24 °C-т R<sub>w</sub> ≈ 0.0123 + 3647.5/ppm<sup>0.955</sup>; Арпсын засвар <b>R₂ = R₁·(T₁ + 21.5)/(T₂ + 21.5)</b> (°C). Дээжийн хувийн эсэргүүцэл <b>R = r·A/L</b> (r — хэмжсэн Ом).</p>" +
      "<p><b>Формацийн фактор (Арчи, 1942).</b> <b>F = R<sub>o</sub>/R<sub>w</sub> = a/φ<sup>m</sup></b> → lg F = lg a − m·lg φ. Элсэн чулуу: a ≈ 0.62–1, m ≈ 1.8–2.15; вугтай карбонат m 2.5 ба түүнээс дээш (холбоогүй сүв гүйдэлд оролцохгүй). m — сүвний геометр, мушгиа (цементжилт).</p>" +
      "<p><b>Эсэргүүцлийн индекс.</b> <b>I = R<sub>t</sub>/R<sub>o</sub> = S<sub>w</sub><sup>−n</sup></b>; усанд норгодог чулуулагт n ≈ 2, тосонд норгодогт 3–8 (усны тасралтгүй хальс тасарна). Ханалтыг жингээр: <b>S<sub>w</sub> = (m − m<sub>хуурай</sub>)/(ρ<sub>w</sub>·V<sub>p</sub>)</b>. Сүвэрхэг хавтангаар капилляр даралт P<sub>c</sub>-г шатлан өгч тэнцвэржүүлнэ (Брукс–Корей: S<sub>w</sub> = S<sub>wir</sub> + (1 − S<sub>wir</sub>)(P<sub>d</sub>/P<sub>c</sub>)<sup>λ</sup>).</p>" +
      "<p><b>Арчийн тэгшитгэл:</b> <b>S<sub>w</sub> = [a·R<sub>w</sub>/(φ<sup>m</sup>·R<sub>t</sub>)]<sup>1/n</sup></b>. <b>Шаварлаг чулуулаг (Уаксман–Смитс):</b> C<sub>o</sub> = (C<sub>w</sub> + B·Q<sub>v</sub>)/F* — шаврын илүүдэл дамжуулалт давс багатай усанд F-ийг бууруулна (m<sub>илэрхий</sub> бага). 2 электродын хэмжилтэд контактын эсэргүүцэл нэмэгдэнэ — 4 электрод (гүйдэл A–B, хүчдэл M–N) үүнийг арилгана.</p>",
    safety: "Цахилгаан хэмжилтийн үед электрод, уусмалд гар хүрэхгүй; вакуум, даралттай үүрийг заавраар ажиллуулах; давсны уусмал зэврүүлнэ — багажийг угаана.",
    steps: ["Уусмалын Rw-г кондуктометрээр хэмжиж температурын засвар хийнэ", "Ханасан цөм бүрийн Ro-г хэмжиж F-ийг тооцоолно", "lg F – lg φ шулуунаас a, m-ийг олно", "Нэг цөмийг сүвэрхэг хавтан дээр даралтыг шатлан өсгөж усгүйжүүлэн шат бүрт масс, Rt-г хэмжинэ", "lg I – lg Sw-ээс n-ийг олно", "Өгөгдсөн каротажийн Rt, φ-ээр Sw-г тооцоолно"],
    params: [
      { k: "set", n: "Чулуулгийн цуглуулга", opts: Object.entries(SETS).map(([k, v]) => [k, v.n]), v: "clean" },
      { k: "sal", n: "Уусмалын давсжилт (NaCl)", u: "г/л", min: 5, max: 200, step: 1, v: 30 },
      { k: "T", n: "Температур", u: "°C", min: 15, max: 90, step: 1, v: 25 },
      { k: "pc", n: "Капилляр даралтын шат Pc", u: "кПа", min: 0, max: 1500, step: 5, v: 0 },
      { k: "wet", n: "Норголт", opts: Object.entries(WET).map(([k, v]) => [k, v.n]), v: "ww" },
      { k: "f", n: "Давтамж", opts: [["100", "100 Гц"], ["1000", "1 кГц"], ["10000", "10 кГц"]], v: "1000" },
      { k: "el", n: "Электродын схем", opts: [["2", "2 электрод"], ["4", "4 электрод"]], v: "2" },
      { k: "cv", n: "График", opts: [["F", "lg F – lg φ (m)"], ["I", "lg I – lg Sw (n)"]], v: "F" },
    ],
    actions: [{ k: "ro", n: "Ro хэмжих (дараагийн дээж)", pri: true, icon: "play" }, { k: "desat", n: "Усгүйжүүлэх шат (+Pc)", icon: "play" }, { k: "weigh", n: "Жигнэх + Rt", icon: "pen" }, { k: "rec", n: "Бүртгэх", icon: "pen" }, { k: "log", n: "Каротажийн Sw тооцох", icon: "play" }],
    chart: { x: "lg φ", y: "F = Ro/Rw (лог)", type: "scatter", logy: true, fit: true, series: [{ n: "F – φ", c: "#2563eb" }] },
    cols: ["Дээж", "φ", "Ro, Ом·м", "F", "Sw", "Rt, Ом·м", "I"],
    view: { pos: [0.2, 6.9, 14.2], target: [-0.4, 1.0, -0.1] },
    reset() {
      R.seed(hseed("archie:" + X.p.set)); makePlugs(); plugM.color.copy(X.col(set().c)); wetM.color.copy(X.col(mix(set().c, "#4b5563", 0.35)));
      tlabels.forEach((t, i) => { const cv = t.material.map.image, c = cv.getContext("2d"); c.clearRect(0, 0, cv.width, cv.height); c.font = F(Math.round(cv.height * 0.42), 800); c.fillStyle = "#0f172a"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(`№${i + 1} ${Math.round(plugs[i].phi * 100)}%`, cv.width / 2, cv.height / 2); t.material.map.needsUpdate = true; });
      st = "idle"; tq = 0; ip = -1; ro = []; des = []; lastR = null; swNow = swT = 1; pcNow = 0; days = 0; wgh = null; rtNow = null; pos = "tray"; logSw = null; fitF = fitI = null;
      mv.clear(); cur.visible = false; placeTray(); X.setParam("pc", 0); rings.forEach((r) => (r.visible = X.p.el === "4"));
      lcr.scr.set(["R = — Ω", "LCR"]); bal.scr.set("0.000 г"); drip.setLevel(0.03); vg.set(0); pvg.set(0); chartMode(); X.result(null);
      const b = brine(+X.p.sal, +X.p.T); cm.scr.set(`${(1 / b.rw * 10).toFixed(1)} мСм/см`);
    },
    onParam(k) {
      if (k === "set") { I.reset(); X.clearRows(); }
      else if (k === "cv") chartMode();
      else if (k === "el") { rings.forEach((r) => (r.visible = X.p.el === "4")); X.note(X.p.el === "4" ? "4 электрод: гүйдлийг A–B, хүчдэлийг M–N цагирагаар — контактын алдаагүй" : "2 электрод: контактын эсэргүүцэл орно"); }
      else if (k === "sal" || k === "T") { const b = brine(+X.p.sal, +X.p.T); cm.scr.set(`${(1 / b.rw * 10).toFixed(1)} мСм/см`); if (ro.length) X.note("Уусмал/температур өөрчлөгдсөн — Ro цувааг шинээр хэмжих хэрэгтэй", true); }
      else if (k === "pc") { if (pos === "plate") pcNow = +X.p.pc; }
    },
    onAction(k) {
      if (k === "ro") measureRo(); else if (k === "desat") startDesat(); else if (k === "weigh") weigh(); else if (k === "rec") record(); else if (k === "log") computeLog();
    },
    tick(dt) {
      mv.tick(dt);
      if (st === "vac") {
        tq += dt; vg.set(Math.min(95, tq * 60)); vbr.scale.y = 1;
        if (tq > 1.6) { st = "idle"; vg.set(0); X.step(0); mv.go(cur, [cellPos[0], cellPos[1], cellPos[2]], 1.0, 1.2, () => {
          cur.rotation.set(0, 0, -Math.PI / 2); cur.position.set(CX - 0.33, PLY, CZ); pos = "cell"; const p = plugs[ip]; lastR = Object.assign({ i: ip }, meas(trueRt(p, 1))); lcrShow(lastR.R); }); }
      }
      if (pos === "plate") {
        const p = ip >= 0 ? plugs[ip] : null;
        if (p) { swT = swEq(p, pcNow); const tau = 2.2; days += dt; swNow += (swT - swNow) * (1 - Math.exp(-dt / tau)); drip.setLevel(clamp(0.03 + (1 - swNow) * p.Vp / 12, 0, 0.95)); }
      }
      pvg.set(pcNow / 1000);
      setL(lblT, pcNow > 0 ? `Pc = ${pcNow} кПа · ${Math.abs(swNow - swT) < 0.01 ? "тэнцвэржсэн ✓" : "шингэн гарч байна…"}` : "");
    },
    read() {
      const b = brine(+X.p.sal, +X.p.T), r0 = ro.find((q) => q.i === ip), cR = wgh ? wgh.R : lastR ? lastR.R : null, cr = wgh ? wgh.rt : lastR ? lastR.r : null;
      return [["Rw (T)", nf(b.rw, 4), "Ом·м"], ["R (LCR)", cR ? cR.toPrecision(4) : "—", "Ом"], ["Ro/Rt", cr ? cr.toPrecision(4) : "—", "Ом·м"], ["F", r0 ? r0.F.toPrecision(4) : lastR ? (lastR.r / b.rw).toPrecision(4) : "—"],
        ["I", wgh && r0 ? (wgh.rt / r0.ro).toPrecision(3) : "—"], ["Sw", wgh ? nf(wgh.sw, 3) : pcNow > 0 ? "≈" + nf(swNow, 2) : "1.00"],
        ["a, m", fitF ? `${nf(fitF.a, 2)}, ${nf(fitF.m, 2)}` : "—", fitF ? `R² ${fitF.r2.toFixed(3)}` : ""], ["n", fitI ? nf(fitI.n, 2) : "—", fitI ? `R² ${fitI.r2.toFixed(3)}` : ""]];
    },
    busy: () => st !== "idle" || mv.busy || (pcNow > 0 && Math.abs(swNow - swT) > 0.01),
    snap: () => ({ ro, des, logSw }),
    load(s) { if (!s) return; ro = Array.isArray(s.ro) ? s.ro.map((q) => ({ i: +q.i || 0, phi: +q.phi || 0.1, ro: +q.ro || 1, F: +q.F || 1 })) : []; des = Array.isArray(s.des) ? s.des.map((q) => ({ sw: +q.sw || 1, I: +q.I || 1, rt: +q.rt || 1, pc: +q.pc || 0 })) : []; logSw = s.logSw || null; plot(); },
  };
  shadow(cell); shadow(pv);
  return I;
};

/* ======================= pvt — давхаргын тосны PVT: CCE ба дифференциал ялгаралт ======================= */
PE.pvt = (X) => {
  const OILS = {
    tams: { n: "Тамсаг (API 39, Rs 45 м³/м³, парафинлаг)", api: 39, rsb: 45, wax: 38, off: { pb: 0.05, bo: 0.018, mu: 0.07 } },
    zuun: { n: "Зүүнбаян (API 29, Rs 20)", api: 29, rsb: 20, wax: 0, off: { pb: -0.06, bo: -0.012, mu: 0.08 } },
    light: { n: "Хөнгөн тос (API 42, Rs 150)", api: 42, rsb: 150, wax: 0, off: { pb: 0.04, bo: 0.015, mu: -0.05 } },
    heavy: { n: "Хүнд тос (API 18, Rs 10)", api: 18, rsb: 10, wax: 0, off: { pb: -0.045, bo: 0.004, mu: 0.07 } },
  };
  const PSI = 145.038, SCF = 5.615, VSAT = 40.0, VMAX = 400;
  const R = mkRng(1);
  const oil = () => OILS[X.p.oil] || OILS.tams;
  /* ---- корреляцууд (талбайн нэгж) ---- */
  function model() {
    const o = oil(), gg = +X.p.gg, TF = +X.p.T * 1.8 + 32, TR = TF + 459.67, API = o.api, go = 141.5 / (API + 131.5), RsbF = o.rsb * SCF;
    const ex = 10 ** (0.00091 * TF - 0.0125 * API);
    const PbStd = 18.2 * ((RsbF / gg) ** 0.83 * ex - 1.4) / PSI; // МПа
    const RsStdF = (Pm) => gg * ((Pm * PSI / 18.2 + 1.4) / ex) ** (1 / 0.83); // scf/STB
    const BoStd = (RsF) => 0.9759 + 0.00012 * (RsF * Math.sqrt(gg / go) + 1.25 * TF) ** 1.2;
    const Pb = PbStd * (1 + o.off.pb);
    const RsF = (P) => P >= Pb ? RsbF : Math.max(0, Math.min(RsbF, RsStdF(P * PbStd / Pb)));
    const A = (-1433 + 5 * RsbF + 17.2 * TF - 1180 * gg + 12.61 * API) / 1e5;
    const Bob = BoStd(RsbF) * (1 + o.off.bo);
    const Bo = (P) => P >= Pb ? Bob * (P / Pb) ** -A : BoStd(RsF(P)) * (1 + o.off.bo);
    const Tpc = 169.2 + 349.5 * gg - 74 * gg * gg, Ppc = 756.8 - 131 * gg - 3.6 * gg * gg;
    const Z = (P) => { const ppr = P * PSI / Ppc, tpr = TR / Tpc; return Math.max(0.3, 1 - 3.52 * ppr / 10 ** (0.9813 * tpr) + 0.274 * ppr * ppr / 10 ** (0.8157 * tpr)); };
    const Bg = (P) => 0.02827 * Z(P) * TR / Math.max(P * PSI, 14.7);
    const Rs = (P) => RsF(P) / SCF; // м³/м³
    const Bt = (P) => P >= Pb ? Bo(P) : Bo(P) + (o.rsb - Rs(P)) * Bg(P);
    const Xv = 10 ** (3.0324 - 0.02023 * API) * TF ** -1.163, muod = 10 ** Xv - 1;
    const muSat = (RsFv) => 10.715 * (RsFv + 100) ** -0.515 * muod ** (5.44 * (RsFv + 150) ** -0.338);
    const mu = (P) => { let m; if (P >= Pb) { const p = P * PSI, mm = 2.6 * p ** 1.187 * Math.exp(-11.513 - 8.98e-5 * p); m = muSat(RsbF) * (P / Pb) ** mm; } else m = muSat(RsF(P)); return m * (1 + o.off.mu); };
    const rho = (P) => (62.4 * go + 0.0136 * RsF(P) * gg) / Bo(P) * 16.0185;
    // Стэндингийн «цэвэр» таамаг (харьцуулах)
    const std = { Pb: PbStd, Bob: BoStd(RsbF), muob: muSat(RsbF) };
    return { o, gg, TF, API, go, Pb, Bob, A, Bo, Bg, Rs, Bt, mu, muod, rho, Z, std, co: (P) => A / Math.max(P, 0.1) };
  }
  let M = model();

  /* ---- 3D: агаарын термостат + PVT үүр, насос, газометр, вискозиметр ---- */
  const OX = -2.6, OZ = -0.3, steelM = X.mat("#c3c9d1", { m: 0.85, r: 0.28 });
  const ov = new T.Group(); X.add(ov, OX, 0, OZ);
  const ovM = X.mat("#dfe4ea", { r: 0.5, m: 0.1 });
  [[-1.75, 1.7, 0], [1.75, 1.7, 0]].forEach(([x]) => { const w = X.box(0.1, 3.4, 2.0, ovM); w.position.x = x; ov.add(w); });
  const top = X.box(3.6, 0.12, 2.0, ovM); top.position.y = 3.4; ov.add(top); const bot = X.box(3.6, 0.15, 2.0, ovM); ov.add(bot);
  const back = X.box(3.5, 3.4, 0.08, X.mat("#cbd5e1")); back.position.set(0, 0, -0.96); ov.add(back);
  const door = X.box(3.4, 3.2, 0.04, own(X, "#e0f2fe", { op: 0.16, r: 0.05 })); door.position.set(0, 0.12, 1.0); door.renderOrder = 2; ov.add(door);
  [-1.7, 1.7].forEach((x) => { const f = X.box(0.08, 3.3, 0.08, "#475569"); f.position.set(x, 0.1, 1.0); ov.add(f); });
  const fan = new T.Group(); fan.position.set(1.15, 2.7, -0.85); ov.add(fan); for (let i = 0; i < 4; i++) { const b = X.box(0.08, 0.5, 0.02, "#94a3b8"); b.rotation.z = i * Math.PI / 2; fan.add(b); }
  const ots = X.screen(1.0, 0.3, { px: 260, bg: "#120808", fg: "#fca5a5", init: "72.0 °C" }); ots.mesh.position.set(-0.9, 3.0, 1.03); ov.add(ots.mesh);
  X.tag(ov, "Агаарын термостат (20–150 °C, ±0.1 °C) — шилэн хаалгатай");
  // эргэлдэх тавцан + үүр
  const rock = new T.Group(); rock.position.set(-0.2, 1.65, 0.1); ov.add(rock);
  const cradle = X.box(0.3, 0.3, 1.2, "#475569", { m: 0.5 }); cradle.position.set(0, -1.4, -0.3); ov.add(cradle);
  const ax = X.cyl(0.06, 0.06, 1.3, "#9ca3af", { m: 0.8 }); ax.rotation.x = Math.PI / 2; ax.position.set(0, 0, -0.65); rock.add(ax);
  const cell = X.cyl(0.42, 0.42, 2.3, steelM, { seg: 32 }); cell.position.y = -1.15; rock.add(cell);
  const cap1 = X.cyl(0.5, 0.5, 0.2, "#8b949e", { m: 0.85, seg: 32 }); cap1.position.y = 1.15; rock.add(cap1);
  const cap2 = X.cyl(0.5, 0.5, 0.2, "#8b949e", { m: 0.85, seg: 32 }); cap2.position.y = -1.35; rock.add(cap2);
  const winF = X.box(0.42, 1.95, 0.08, "#374151", { m: 0.6 }); winF.position.set(0, -1.0, 0.39); rock.add(winF);
  const [wcv, wc] = canvas(96, 448), wtex = ctex(wcv);
  const wpl = new T.Mesh(new T.PlaneGeometry(0.3, 1.82), new T.MeshBasicMaterial({ map: wtex, toneMapped: false })); wpl.position.set(0, -0.07, 0.435); rock.add(wpl);
  X.tag(cell, "Цонхтой PVT үүр (0–70 МПа, мөнгөн усгүй поршент): сапфир цонхоор хийн бүрхүүл, бөмбөлөг харагдана");
  // мотортой поршент насос
  const PPX = 1.0, PPZ = 0.2;
  const pp = new T.Group(); X.add(pp, PPX, 0, PPZ);
  pp.add(X.rbox(2.4, 0.7, 1.0, 0.08, "#334155", { r: 0.5 }));
  const pcyl = X.cyl(0.24, 0.24, 1.8, steelM, { seg: 24 }); pcyl.rotation.z = -Math.PI / 2; pcyl.position.set(-0.9, 0.98, 0); pp.add(pcyl);
  const prod = X.cyl(0.07, 0.07, 1.2, "#e5e7eb", { m: 0.9 }); prod.rotation.z = -Math.PI / 2; pp.add(prod);
  const mot = X.cyl(0.28, 0.28, 0.6, "#1d4ed8", { r: 0.4, seg: 24 }); mot.rotation.z = -Math.PI / 2; mot.position.set(1.1, 0.98, 0); pp.add(mot);
  const pps = X.screen(1.3, 0.34, { px: 360, bg: "#071018", fg: "#7dffb2", init: "" }); pps.mesh.position.set(0, 0.36, 0.51); pp.add(pps.mesh);
  X.tag(pp, "Мотортой поршент насос (эзлэхүүний нарийвчлал 0.01 см³)");
  pipe(X, [[PPX - 0.9, 0.98, PPZ], [PPX - 1.4, 0.98, PPZ], [OX + 1.6, 0.4, OZ + 0.4], [OX - 0.2, 0.2, OZ + 0.1]], 0.03, "#9ca3af");
  const pt = X.device({ w: 1.3, h: 0.5, d: 0.6, color: "#e8ecf1", screen: { w: 1.05, h: 0.3, y: 0.28, bg: "#071018", fg: "#fde047", px: 320 } }); X.add(pt.g, OX + 0.2, 3.46, OZ + 0.3);
  X.tag(pt.g, "Даралтын мэдрэгч (0–70 МПа, 0.01 МПа)");
  // газометр
  const GX = 4.0, GZ = -0.6;
  const gs = new T.Group(); X.add(gs, GX, 0, GZ); gs.add(X.cyl(0.6, 0.65, 0.12, "#334155"));
  const gcyl = X.cyl(0.42, 0.42, 2.6, X.glass, { open: true, seg: 28 }); gcyl.position.y = 0.12; gcyl.renderOrder = 2; gs.add(gcyl);
  const gwat = X.cyl(0.4, 0.4, 1.4, own(X, "#bfdbfe", { op: 0.45 })); gwat.position.y = 0.12; gs.add(gwat);
  const gbell = X.cyl(0.34, 0.34, 1.6, own(X, "#e2e8f0", { op: 0.55, m: 0.3, r: 0.2 }), { seg: 24 }); gbell.position.y = 0.4; gs.add(gbell);
  const gscr = X.screen(0.9, 0.3, { px: 260, bg: "#071018", fg: "#7dffb2", init: "0 см³" }); gscr.mesh.position.set(0, 2.95, 0.05); gs.add(gscr.mesh);
  X.tag(gs, "Газометр — ялгарсан хийн эзлэхүүнийг стандарт нөхцөлд (15.6 °C, 0.101 МПа) хэмжинэ");
  pipe(X, [[OX + 0.2, 3.4, OZ], [OX + 0.6, 3.7, OZ], [GX - 0.6, 3.5, GZ], [GX - 0.1, 2.9, GZ]], 0.025, "#9ca3af");
  // унах бөмбөлөгт вискозиметр
  const VX = 6.0, VZ = 0.5;
  const vs = new T.Group(); X.add(vs, VX, 0, VZ); vs.add(X.box(1.2, 0.1, 0.8, "#334155"));
  const vt = new T.Group(); vt.position.set(0, 0.25, 0); vt.rotation.z = 0.6; vs.add(vt);
  const vtube = X.cyl(0.1, 0.1, 2.4, own(X, "#fde68a", { op: 0.45, r: 0.1 }), { seg: 16 }); vtube.renderOrder = 2; vt.add(vtube);
  const vball = X.sphere(0.075, "#111827", { seg: 14 }); vball.position.y = 2.25; vt.add(vball);
  const vsup = X.box(0.08, 1.1, 0.08, "#64748b"); vsup.position.set(-0.4, 0.1, -0.2); vs.add(vsup);
  const vscr = X.screen(0.9, 0.28, { px: 260, bg: "#071018", fg: "#7dd3fc", init: "μ —" }); vscr.mesh.position.set(0.1, 0.25, 0.41); vs.add(vscr.mesh);
  X.tag(vs, "Өндөр даралтын унах бөмбөлөгт вискозиметр (Гёпплер)");
  const dma = X.device({ w: 1.1, h: 0.55, d: 0.9, color: "#f1f5f9", screen: { w: 0.85, h: 0.26, y: 0.34, bg: "#071018", fg: "#fbbf24" } }); X.add(dma.g, 3.8, 0, 1.6, -0.3); X.tag(dma.g, "Нягт хэмжигч (DMA, хэлбэлзэх U-хоолой)");
  const mon = X.monitor({ w: 2.8, h: 1.7 }); X.add(mon.g, 1.3, 0, -2.4, 0.1); X.tag(mon.g, "Монитор: P–V муруй / DL-ийн Bo, Rs, μo");
  X.label("PVT үүр (термостатад)", [OX, 3.95, OZ]); X.label("Газометр", [GX, 3.5, GZ]); X.label("Вискозиметр", [VX, 2.2, VZ]);

  /* ---- төлөв ---- */
  let mode = "cce", P = 25, V = 0, Vo = 0, eqf = 1, nucl = false, dss = 0.6, agit = 0, st = "idle", tq = 0, P0 = 0, P1t = 0, cce = [], dl = [], muLast = null, rsCell = 0, gasCum = 0, Vsto = null, est = null, rockA = 0, vballT = -1, gasShown = 0, waxWarn = false;
  const Vliq = (p) => p >= M.Pb ? VSAT * (p / M.Pb) ** -M.A : VSAT * (p / M.Pb) ** -M.A;
  const VstoT = () => VSAT / M.Bob;
  // тэнцвэрийн бүх эзлэхүүн (CCE): Vsat·Bt/Bob
  const Veq = (p) => VSAT * M.Bt(p) / M.Bob;
  function updVol() {
    if (mode === "cce") {
      const vl = Vliq(P);
      if (P >= M.Pb) { V = vl; Vo = vl; }
      else { const ve = Veq(P), f = nucl ? eqf : 0; V = vl + f * (ve - vl); Vo = VSAT * M.Bo(P) / M.Bob + (1 - f) * (vl - VSAT * M.Bo(P) / M.Bob); if (Vo > V) Vo = V; }
    } else {
      // DL: үүрэнд үлдсэн тос (rsCell-ийг харгалзан) + ялгараагүй хий
      const vs = VstoT(), RsEq = M.Rs(P);
      const free = Math.max(0, rsCell - RsEq) * (nucl ? eqf : 0); // м³/м³ стандарт, үүрэнд ялгарсан хий
      Vo = vs * M.Bo(Math.max(P, 0.1)) * (P >= M.Pb ? 1 : 1) + (1 - (nucl ? eqf : 0)) * Math.max(0, rsCell - RsEq) * vs * 0.0035;
      V = Vo + free * vs * M.Bg(P);
    }
  }
  function drawWin() {
    const c = wc, W = 96, H = 448; c.fillStyle = "#0b0f16"; c.fillRect(0, 0, W, H);
    const k = H / Math.max(140, V * 1.05), hs = clamp(V, 0, 135) * k, hg = clamp(V - Vo, 0, V) * k;
    c.fillStyle = "#64748b"; c.fillRect(0, hs, W, H - hs); c.fillStyle = "#94a3b8"; c.fillRect(0, hs, W, 6); // поршень
    const oilC = mix("#b45309", "#78350f", clamp((oil().api - 18) / -24 + 1, 0, 1) * 0.5);
    const g1 = c.createLinearGradient(0, 0, 0, hs); g1.addColorStop(0, "#d97706"); g1.addColorStop(1, oilC); c.fillStyle = g1; c.fillRect(0, hg, W, Math.max(0, hs - hg));
    if (hg > 0.5) { c.fillStyle = "rgba(226,232,240,0.35)"; c.fillRect(0, 0, W, hg); c.fillStyle = "#fde68a"; c.fillRect(0, hg - 1.5, W, 3); }
    const nb = P < M.Pb && nucl ? Math.round((agit > 0 ? 40 : 10 * (1 - eqf) + 2)) : P < M.Pb - 0.05 && !nucl ? 0 : 0;
    c.fillStyle = "rgba(255,255,255,0.75)"; for (let i = 0; i < nb; i++) { const x = ((i * 37 + tq * 13 * (i % 3 + 1)) % W), y = hg + ((i * 61 + (tq * 90 * (1 + i % 4)) | 0) % Math.max(4, hs - hg)); c.beginPath(); c.arc(x, hs - (y - hg), 1.6 + (i % 3), 0, TAU); c.fill(); }
    c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 1; for (let i = 0; i <= 14; i++) { c.beginPath(); c.moveTo(0, i * 10 * k); c.lineTo(i % 5 ? 10 : 18, i * 10 * k); c.stroke(); }
    wtex.needsUpdate = true;
  }
  // Pb-ийн үнэлгээ: дээд хэсэгт V = a + bP, доод хэсэгт V = c + d/P; хамгийн бага SSE-тэй хуваалт
  function estimate() {
    const d = cce.slice().sort((a, b) => b.P - a.P); est = null; if (d.length < 4) return;
    let best = null;
    for (let s = 2; s <= d.length - 2; s++) {
      const top = d.slice(0, s), bot = d.slice(s);
      const f1 = X.linfit(top.map((q) => [q.P, q.V])), f2 = X.linfit(bot.map((q) => [1 / q.P, q.V])); if (!f1 || !f2) continue;
      const sse = top.reduce((a, q) => a + (q.V - (f1.b + f1.a * q.P)) ** 2, 0) + bot.reduce((a, q) => a + (q.V - (f2.b + f2.a / q.P)) ** 2, 0);
      if (!best || sse < best.sse) best = { s, f1, f2, sse };
    }
    if (!best) return;
    const g = (p) => (best.f1.b + best.f1.a * p) - (best.f2.b + best.f2.a / p), lo = d[best.s].P, hi = d[best.s - 1].P;
    let pb = (g(lo) * g(hi) < 0) ? bisect(g, lo, hi) : (lo + hi) / 2;
    const vs = best.f1.b + best.f1.a * pb, co = -best.f1.a / vs;
    est = { Pb: pb, Vsat: vs, co };
  }
  function rebuild() {
    X.clearRows();
    if (mode === "cce") {
      estimate();
      const d = cce.slice().sort((a, b) => b.P - a.P), vs = est ? est.Vsat : (d[0] ? d[0].V : VSAT);
      d.forEach((q) => { const vr = q.V / vs, Y = est && q.P < est.Pb && vr > 1.0005 ? (est.Pb - q.P) / (q.P * (vr - 1)) : null; X.row([+q.P.toFixed(2), +vr.toFixed(4), Y != null ? +Y.toFixed(3) : "—", "—", "—", q.mu != null ? +q.mu.toFixed(3) : "—"]); });
      X.plotSet(0, d.map((q) => [+q.P.toFixed(3), +(q.V / vs).toFixed(4)]).sort((a, b) => a[0] - b[0]));
      X.chartCfg({ lines: est ? [{ x: +est.Pb.toFixed(2), n: "Pb ≈ " + est.Pb.toFixed(2), c: "#e11d48" }] : [] });
      if (est) X.step(2);
    } else {
      const fin = Vsto != null, vs = fin ? Vsto : null;
      const d = dl.slice().sort((a, b) => b.P - a.P), gTot = d.reduce((a, q) => a + q.gas, 0);
      let rem = gTot; const out = [];
      d.forEach((q) => { rem -= q.gas; const Rs = fin ? (rem + q.gas - q.gas) / vs / 1 : null; out.push({ q, Rs: fin ? Math.max(0, rem) / vs : null, Bo: fin ? q.Vo / vs : null }); });
      // Rs(P) = энэ шатнаас доош ялгарах нийт хий / V_STO
      out.forEach((r, i) => { const below = d.slice(i + 1).reduce((a, q) => a + q.gas, 0); r.Rs = fin ? below / vs : null; });
      out.forEach((r) => X.row([+r.q.P.toFixed(2), +(r.q.Vo / VSAT).toFixed(4), "—", r.Rs != null ? +r.Rs.toFixed(2) : "…", r.Bo != null ? +r.Bo.toFixed(4) : "…", r.q.mu != null ? +r.q.mu.toFixed(3) : "—"]));
      X.plotSet(0, out.filter((r) => r.Bo != null).map((r) => [+r.q.P.toFixed(3), +r.Bo.toFixed(4)]).sort((a, b) => a[0] - b[0]));
      X.plotSet(1, out.filter((r) => r.Rs != null).map((r) => [+r.q.P.toFixed(3), +(r.Rs / 100).toFixed(4)]).sort((a, b) => a[0] - b[0]));
      X.plotSet(2, d.filter((q) => q.mu != null).map((q) => [+q.P.toFixed(3), +q.mu.toFixed(4)]).sort((a, b) => a[0] - b[0]));
      dlRes = out;
    }
    summary(); drawMon();
  }
  let dlRes = [];
  function summary() {
    const s = M.std, parts = [];
    if (mode === "cce" && est) parts.push(`CCE: P–V муруйн хугарал → <b>P<sub>b</sub> ≈ ${est.Pb.toFixed(2)} МПа</b> (Стэндинг: ${s.Pb.toFixed(2)} МПа, зөрүү ${nf((est.Pb / s.Pb - 1) * 100, 1)} %); V<sub>sat</sub> = ${est.Vsat.toFixed(2)} см³; <b>c<sub>o</sub> = ${(est.co * 1e3).toFixed(2)}·10⁻³ МПа⁻¹</b>.` + (cce.some((q) => q.ne) ? " ⚠️ Зарим цэгийг сэгсрэлгүй уншсан — хэт ханалт (supersaturation) Pb-г бага гаргана." : ""));
    if (mode === "dl" && Vsto != null) { const r0 = dlRes.find((r) => r.q.P >= M.Pb - 0.01 && r.Bo) || dlRes[0]; const bob = dlRes.reduce((m, r) => Math.max(m, r.Bo || 0), 0), rsb = dlRes.reduce((m, r) => Math.max(m, r.Rs || 0), 0);
      parts.push(`DL дууссан: V<sub>STO</sub> = ${Vsto.toFixed(2)} см³ (15.6 °C). <b>B<sub>ob</sub> ≈ ${bob.toFixed(3)}</b> (Стэндинг ${s.Bob.toFixed(3)}), <b>R<sub>sb</sub> ≈ ${rsb.toFixed(1)} м³/м³</b>, μ<sub>ob</sub> (Бэггс–Робинсон) = ${s.muob.toFixed(2)} мПа·с. Агшилт 1/B<sub>o</sub> = ${(1 / bob).toFixed(3)} — давхаргын 1 м³ тос гадаргад ${(1 / bob).toFixed(2)} м³ болно.`); X.step(4); X.step(5); }
    else if (mode === "dl" && dl.length) parts.push(`DL: ${dl.length} шат, нийт ялгарсан хий ${(dl.reduce((a, q) => a + q.gas, 0)).toFixed(0)} см³ (ст.) — B<sub>o</sub>, R<sub>s</sub>-ийг 0.1 МПа хүртэл бууруулж V<sub>STO</sub> хэмжсэний дараа тооцно.`);
    if (waxWarn) parts.push("⚠️ Тамсагийн тос парафинлаг: парафин тунах температур ≈ 35–40 °C — үүрийг хөргөвөл парафин тунаж хэмжилтийг гажуудуулна.");
    X.result(parts.length ? parts.join("<br>") : null);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (mode === "cce") {
      const d = cce.slice().sort((a, b) => a.P - b.P);
      txt(c, "CCE: P – V", 24, 30, { f: F(28, 800), c: "#e2e8f0" });
      gplot(c, 10, 50, W - 20, H - 56, [{ pts: d.map((q) => [q.P, q.V]), c: "#38bdf8", dots: 6, w: 2 }], { dark: true, fs: 20, xl: "P, МПа", yl: "V, см³", lines: est ? [{ x: est.Pb, n: "Pb", c: "#f43f5e" }] : [] });
    } else {
      txt(c, "Дифференциал ялгаралт", 24, 30, { f: F(28, 800), c: "#e2e8f0" });
      const S = [{ pts: dlRes.filter((r) => r.Bo).map((r) => [r.q.P, r.Bo]), c: "#fbbf24", dots: 6, w: 2 }, { pts: dlRes.filter((r) => r.Rs != null).map((r) => [r.q.P, r.Rs / 100]), c: "#38bdf8", dots: 6, w: 2 }, { pts: dl.filter((q) => q.mu != null).map((q) => [q.P, q.mu]), c: "#f472b6", dots: 6, w: 2 }];
      gplot(c, 10, 50, W - 20, H - 56, S, { dark: true, fs: 20, xl: "P, МПа", yl: "Bo · Rs/100 · μo" });
      legend(c, [["Bo", "#fbbf24"], ["Rs/100", "#38bdf8"], ["μo", "#f472b6"]], 420, 30, { fs: 20, c: "#e2e8f0" });
    }
    mon.refresh();
  }
  function chartMode() {
    if (mode === "cce") X.chartCfg({ x: "P, МПа", y: "Vrel = V/Vsat", type: "both", logy: false, series: [{ n: "Vrel", c: "#2563eb" }], lines: [] });
    else X.chartCfg({ x: "P, МПа", y: "Bo, м³/м³ · Rs/100 · μo, мПа·с", type: "both", series: [{ n: "Bo", c: "#d97706" }, { n: "Rs/100", c: "#2563eb" }, { n: "μo", c: "#db2777" }], lines: [] });
    rebuild();
  }
  function fill() {
    M = model(); P = Math.max(0.1, +X.p.P); nucl = P < M.Pb; eqf = 1; dss = 0.3 + 0.7 * R.u(); rsCell = M.Rs(P) > 0 ? oil().rsb : 0; rsCell = oil().rsb; gasCum = 0; Vsto = null;
    if (mode === "dl" && P < M.Pb) { /* хоёр фазтай эхэлбэл эхний шатанд хийг гаргана */ }
    gasShown = 0; updVol(); P0 = P1t = P; waxWarn = oil().wax && +X.p.T <= oil().wax + 6;
  }
  function depress() {
    if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    const dp = +X.p.dp; if (P - dp < 0.1 - 1e-6) { if (P > 0.1001) { P1t = 0.1; } else { X.note("Атмосферийн даралтад хүрсэн", true); return; } } else P1t = P - dp;
    if (mode === "cce" && Veq(P1t) > VMAX * 0.97) { X.note("Үүрийн эзлэхүүн (400 см³) хүрэлцэхгүй — CCE-г дуусгана", true); return; }
    st = "dep"; tq = 0; P0 = P; X.step(1);
  }
  function agitate() { if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; } st = "agit"; tq = 0; agit = 1; }
  function bleed() {
    if (mode !== "dl") { X.note("Хий гаргах нь дифференциал ялгаралтын (DL) горимд", true); return; }
    if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    if (P >= M.Pb || !nucl) { X.note("Хийн бүрхүүл алга — Pb-ээс доош бууруулж сэгсрэнэ", true); return; }
    const vs = VstoT(), RsEq = M.Rs(P), lib = Math.max(0, rsCell - RsEq) * eqf; // м³/м³
    const gas = lib * vs * (1 + R.n(0.005)); rsCell -= lib; gasCum += gas;
    st = "bleed"; tq = 0; bleedG = gas;
    if (eqf < 0.99) X.note("⚠️ Сэгсрээгүй — тэнцвэрийн хий бүрэн ялгараагүй, дараагийн шатанд шилжинэ", true);
  }
  let bleedG = 0;
  function measMu() {
    if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    const mu = (mode === "dl" ? M.mu(P) * (rsCell < oil().rsb ? 1 : 1) : M.mu(Math.max(P, P < M.Pb && !nucl ? M.Pb : P))) * (1 + R.n(0.012));
    muLast = { P, mu }; st = "visc"; tq = 0; vballT = 0; X.step(5);
  }
  function record() {
    if (st !== "idle") { X.note("Тэнцвэржихийг хүлээнэ үү", true); return; }
    const mu = muLast && Math.abs(muLast.P - P) < 1e-6 ? muLast.mu : null;
    if (mode === "cce") {
      if (cce.some((q) => Math.abs(q.P - P) < 1e-6)) { X.note("Энэ даралтын цэг бүртгэгдсэн", true); return; }
      cce.push({ P, V: V + R.n(0.02), mu, ne: P < M.Pb && (!nucl || eqf < 0.99) });
    } else {
      if (dl.some((q) => Math.abs(q.P - P) < 1e-6)) { X.note("Энэ шат бүртгэгдсэн", true); return; }
      if (P < M.Pb && rsCell - M.Rs(P) > 0.05 * oil().rsb) { X.note("Эхлээд хийг гаргана уу (тэнцвэрт хий үлдсэн байна)", true); return; }
      dl.push({ P, Vo: Vo + R.n(0.02), gas: bleedG, mu }); bleedG = 0;
      if (P <= 0.1001) { Vsto = VstoT() * (1 + R.n(0.002)); X.note(`Үлдэгдэл тосыг 15.6 °C хүртэл хөргөж V_STO = ${Vsto.toFixed(2)} см³ хэмжлээ`); }
      X.step(3);
    }
    rebuild(); X.sync();
  }
  function switchMode() {
    if (st !== "idle") { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү", true); return; }
    mode = mode === "cce" ? "dl" : "cce"; X.act("sw", { n: mode === "cce" ? "DL горим руу" : "CCE горим руу" });
    X.setParam("P", Math.max(+X.p.P, Math.ceil(M.Pb + 3))); fill(); chartMode(); X.note(mode === "cce" ? "Тогтмол найрлагын тэлэлт (CCE): хий үүрэнд үлдэнэ" : "Дифференциал ялгаралт (DL): шат бүрт хийг гаргана");
  }

  const I = {
    title: "Давхаргын шингэний PVT шинжилгээ: тогтмол найрлагын тэлэлт (CCE), дифференциал хий ялгаралт",
    goal: "PVT үүрэнд давхаргын тосны дээжийг давхаргын температурт шатлан тэлүүлж P–V муруйн хугарлаас <b>ханалтын даралт P<sub>b</sub></b>, тосны шахагдах чанар c<sub>o</sub>-г; дифференциал ялгаралтаар <b>B<sub>o</sub>, R<sub>s</sub>, μ<sub>o</sub></b>-ийн даралтаас хамаарлыг тодорхойлж, Стэндингийн корреляцитай харьцуулах.",
    kit: ["Цонхтой өндөр даралтын PVT үүр (0–70 МПа, 20–150 °C) мөнгөн усгүй поршент насостой", "Агаарын термостат", "Газометр", "Өндөр даралтын унах бөмбөлөгт вискозиметр", "Нягт хэмжигч (DMA)", "Давхаргын тосны ёроолын дээж", "Катетометр"],
    theory: "<p><b>CCE (тогтмол найрлагын тэлэлт).</b> Харьцангуй эзлэхүүн <b>V<sub>rel</sub> = V/V<sub>b</sub></b>. P<sub>b</sub>-ээс дээш тос зөвхөн шахагдах чанараараа тэлнэ: <b>c<sub>o</sub> = −(1/V)(∂V/∂P)</b> (1–3·10⁻³ МПа⁻¹); доош уусмал хий ялгарч эзлэхүүн огцом өснө — P–V муруйн <b>хугарал = P<sub>b</sub></b>. Y-функц: <b>Y = (P<sub>b</sub> − P)/(P·(V<sub>rel</sub> − 1))</b> нь P-ээс шугаман — хэмжилтийн цэгийг тэгшлэх, P<sub>b</sub>-г шалгахад хэрэглэнэ.</p>" +
      "<p><b>Дифференциал ялгаралт (DL).</b> P<sub>b</sub>-ээс доош шат бүрт тэнцвэржүүлээд ялгарсан хийг тогтмол даралтад гаргаж газометрээр хэмжинэ; эцэст нь 0.1 МПа, 15.6 °C-т үлдэгдэл тос V<sub>STO</sub>. <b>R<sub>s</sub>(P)</b> = доош шатуудад ялгарах хийн нийлбэр / V<sub>STO</sub>; <b>B<sub>o</sub> = V<sub>тос</sub>(P,T)/V<sub>STO</sub></b>; нийт эзлэхүүний коэффициент <b>B<sub>t</sub> = B<sub>o</sub> + (R<sub>sb</sub> − R<sub>s</sub>)·B<sub>g</sub></b>; <b>B<sub>g</sub> = Z·T·P<sub>sc</sub>/(T<sub>sc</sub>·P)</b>.</p>" +
      "<p><b>Стэндингийн корреляци</b> (psia, scf/STB, °F): <b>P<sub>b</sub> = 18.2·[(R<sub>s</sub>/γ<sub>g</sub>)<sup>0.83</sup>·10<sup>(0.00091·T − 0.0125·API)</sup> − 1.4]</b>; <b>B<sub>o</sub> = 0.9759 + 0.00012·[R<sub>s</sub>·(γ<sub>g</sub>/γ<sub>o</sub>)<sup>0.5</sup> + 1.25·T]<sup>1.2</sup></b>; API = 141.5/γ<sub>o</sub> − 131.5. P<sub>b</sub>-ээс дээш c<sub>o</sub> (Вазкес–Бэггс) = (−1433 + 5R<sub>sb</sub> + 17.2T − 1180γ<sub>g</sub> + 12.61API)/(10⁵·P).</p>" +
      "<p><b>Зуурамтгай чанар.</b> Бэггс–Робинсон: хийгүй тос μ<sub>od</sub> = 10<sup>X</sup> − 1, X = 10<sup>(3.0324 − 0.02023·API)</sup>·T<sup>−1.163</sup>; хийтэй μ = A·μ<sub>od</sub><sup>B</sup>, A = 10.715(R<sub>s</sub> + 100)<sup>−0.515</sup>, B = 5.44(R<sub>s</sub> + 150)<sup>−0.338</sup>; P<sub>b</sub>-ээс дээш μ өснө (Вазкес–Бэггс) — <b>μ<sub>o</sub> нь P<sub>b</sub>-д хамгийн бага</b>. Z-ийг Папай + Саттоны псевдо-критик параметрээр.</p>",
    safety: "70 МПа хүртэл даралт — хамгаалалтын хаалт, нүдний шил; үүрийг халааж байхдаа битүү эзлэхүүнд даралт огцом өснө; ялгарсан хий шатамхай — сорох шүүгээ, оч үүсгэхгүй.",
    steps: ["Дээжийг үүрэнд шилжүүлж давхаргын температур, даралтад тэнцвэржүүлнэ", "Даралтыг шатлан бууруулж эзлэхүүнийг бүртгэнэ (CCE)", "P–V муруйн хугарлаас Pb-г олно", "Pb-ээс доош шат бүрт сэгсэрч тэнцвэржүүлээд хийг тогтмол даралтад гаргаж газометрээр хэмжинэ", "Шат бүрийн Bo, Rs, μo-г тооцоолно", "Стэндингийн корреляцитай харьцуулна"],
    params: [
      { k: "oil", n: "Тосны дээж", opts: Object.entries(OILS).map(([k, v]) => [k, v.n]), v: "tams" },
      { k: "T", n: "Давхаргын температур T", u: "°C", min: 40, max: 120, step: 1, v: 72 },
      { k: "P", n: "Үүрийн эхний даралт", u: "МПа", min: 0.1, max: 40, step: 0.5, v: 25 },
      { k: "gg", n: "Хийн харьцангуй нягт γg", u: "", min: 0.6, max: 1.1, step: 0.01, v: 0.8 },
      { k: "dp", n: "Даралтын шат", opts: [["0.5", "0.5 МПа"], ["1", "1 МПа"], ["2", "2 МПа"]], v: "2" },
    ],
    actions: [{ k: "dep", n: "Даралт бууруулах (шат)", pri: true, icon: "play" }, { k: "agit", n: "Сэгсрэх (тэнцвэржүүлэх)", icon: "reset" }, { k: "bleed", n: "Хий гаргах (DL шат)", icon: "drop" }, { k: "visc", n: "Зуурамтгай хэмжих", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "pen" }, { k: "sw", n: "DL горим руу", icon: "reset" }],
    chart: { x: "P, МПа", y: "Vrel = V/Vsat", type: "both", series: [{ n: "Vrel", c: "#2563eb" }] },
    cols: ["P, МПа", "Vrel", "Y", "Rs, м³/м³", "Bo, м³/м³", "μo, мПа·с"],
    view: { pos: [0.6, 6.4, 14.2], target: [0.4, 1.7, -0.4] },
    reset() {
      R.seed(hseed("pvt:" + X.p.oil)); mode = "cce"; st = "idle"; tq = 0; agit = 0; cce = []; dl = []; dlRes = []; muLast = null; est = null; bleedG = 0; vballT = -1; rockA = 0;
      fill(); X.act("sw", { n: "DL горим руу" }); chartMode(); X.result(null); ots.set(`${(+X.p.T).toFixed(1)} °C`); vscr.set("μ —"); gscr.set("0 см³"); drawWin();
      if (waxWarn) X.note("Парафин тунах температурт ойрхон — анхаар", true);
    },
    onParam(k) {
      if (k === "oil" || k === "gg") { I.reset(); X.clearRows(); X.note(`${oil().n}: Стэндингийн Pb ≈ ${M.std.Pb.toFixed(2)} МПа (лаб. утга ялгаатай)`); }
      else if (k === "T") { const cnt = cce.length + dl.length; I.reset(); X.clearRows(); if (cnt) X.note("Температур өөрчлөгдсөн — дээжийг шинээр тэнцвэржүүлэв"); }
      else if (k === "P" && st === "idle" && !cce.length && !dl.length) { fill(); drawWin(); }
    },
    onAction(k) {
      if (k === "dep") depress(); else if (k === "agit") agitate(); else if (k === "bleed") bleed(); else if (k === "visc") measMu(); else if (k === "rec") record(); else if (k === "sw") switchMode();
    },
    tick(dt) {
      tq += dt;
      if (st === "dep") {
        const u = clamp(tq / 1.3, 0, 1); P = lerp(P0, P1t, ease(u));
        if (!nucl && P < M.Pb - dss) { nucl = true; eqf = 0.5; }
        if (u >= 1) { P = P1t; st = "idle"; if (nucl) eqf = mode === "dl" ? 0.55 : 0.6; }
        updVol();
      } else if (st === "agit") {
        rockA = Math.sin(tq * 7) * 0.26; if (P < M.Pb) { nucl = true; eqf = Math.min(1, eqf + dt * 0.6); } updVol();
        if (tq > 2.0) { st = "idle"; agit = 0; rockA = 0; eqf = P < M.Pb ? 1 : eqf; updVol(); }
      } else if (st === "bleed") {
        const u = clamp(tq / 1.4, 0, 1); gasShown = lerp(gasShown, gasCum, clamp(dt * 3, 0, 1)); updVol();
        if (u >= 1) { st = "idle"; gasShown = gasCum; updVol(); }
      } else if (st === "visc") {
        vballT = clamp(tq / clamp(0.6 + (muLast ? muLast.mu : 1) * 0.6, 0.8, 5), 0, 1); vball.position.y = lerp(2.25, -0.0, vballT);
        if (vballT >= 1) { st = "idle"; vscr.set(`μ = ${muLast.mu.toFixed(3)} мПа·с`); }
      }
      rock.rotation.z = rockA; fan.rotation.z += dt * 12;
      const pos = clamp((V - 30) / 370, 0, 1); prod.position.set(-1.3 + pos * 1.1 + 0.6, 0.98, 0);
      setL(pps, [`V = ${V.toFixed(2)} см³`, mode === "cce" ? "CCE" : `DL · хий ${gasCum.toFixed(0)} см³`]);
      setL(pt.scr, `P = ${P.toFixed(2)} МПа`);
      setL(gscr, `${gasShown.toFixed(0)} см³ (ст.)`); gbell.position.y = 0.4 + clamp(gasShown / 2500, 0, 1) * 0.9;
      setL(dma.scr, `${(M.rho(Math.max(P, 0.1)) / 1000).toFixed(4)} г/см³`);
      if (Math.floor(tq * 8) !== Math.floor((tq - dt) * 8)) drawWin();
    },
    read() {
      const vg = Math.max(0, V - Vo), last = dlRes.find((r) => Math.abs(r.q.P - P) < 1e-6);
      return [["P үүр", P.toFixed(2), "МПа"], ["T", (+X.p.T).toFixed(1), "°C"], ["V нийт", V.toFixed(2), "см³"], ["Хийн бүрхүүл", vg.toFixed(2), "см³"], ["Pb (үнэлгээ)", est ? est.Pb.toFixed(2) : "—", "МПа"], ["c_o", est ? (est.co * 1e3).toFixed(2) + "·10⁻³" : "—", "1/МПа"],
        ["Rs", last && last.Rs != null ? last.Rs.toFixed(1) : "—", "м³/м³"], ["Bo", last && last.Bo != null ? last.Bo.toFixed(4) : "—"], ["Bg", P < M.Pb ? M.Bg(P).toFixed(5) : "—", "м³/м³"], ["ρo", (M.rho(Math.max(P, 0.1))).toFixed(1), "кг/м³"], ["μo", muLast ? muLast.mu.toFixed(3) : "—", "мПа·с"], ["API", String(oil().api)]];
    },
    busy: () => st !== "idle",
    snap: () => ({ mode, cce, dl, Vsto, P }),
    load(s) {
      if (!s) return; mode = s.mode === "dl" ? "dl" : "cce"; cce = Array.isArray(s.cce) ? s.cce.map((q) => ({ P: +q.P || 0, V: +q.V || 0, mu: q.mu == null ? null : +q.mu, ne: !!q.ne })) : [];
      dl = Array.isArray(s.dl) ? s.dl.map((q) => ({ P: +q.P || 0, Vo: +q.Vo || 0, gas: +q.gas || 0, mu: q.mu == null ? null : +q.mu })) : []; Vsto = s.Vsto == null ? null : +s.Vsto; P = +s.P || P; updVol(); chartMode(); drawWin();
    },
  };
  return I;
};

/* ======================= relperm — харьцангуй нэвчилт, усаар түрэх туршилт (Бакли–Леверетт, Вельж) ======================= */
PE.relperm = (X) => {
  const NC = 100, LCORE = 7.5, DCORE = 3.8, ACORE = Math.PI * DCORE * DCORE / 4, PHI = 0.21, KABS = 0.15, VB = ACORE * LCORE, VP = VB * PHI;
  const R = mkRng(1);
  const S = new Float64Array(NC), SORc = new Float64Array(NC), FF = new Float64Array(NC + 1);
  const P = () => ({ muo: +X.p.muo, muw: +X.p.muw * (X.p.poly ? 10 : 1), swc: +X.p.swc, sor: +X.p.sor, nw: +X.p.nw, no: +X.p.no, krw0: +X.p.krw0, kro0: X.p.wet === "ow" ? 0.85 : 1.0 });
  let pp = P();
  const swn = (s, sor) => clamp((s - pp.swc) / (1 - pp.swc - sor), 0, 1);
  const krw = (s, sor = pp.sor) => pp.krw0 * swn(s, sor) ** pp.nw;
  const kro = (s, sor = pp.sor) => pp.kro0 * (1 - swn(s, sor)) ** pp.no;
  const fw = (s, sor = pp.sor) => { const a = krw(s, sor) / pp.muw, b = kro(s, sor) / pp.muo; return a + b > 0 ? a / (a + b) : 1; };
  const lamT = (s, sor = pp.sor) => krw(s, sor) / pp.muw + kro(s, sor) / pp.muo;
  // Вельжийн шүргэгч ба онолын муруй
  let BL = null;
  function theory() {
    pp = P(); const a = pp.swc, b = 1 - pp.sor, n = 600, ds = (b - a) / n;
    const Sg = [], Fg = [], Dg = [];
    for (let i = 0; i <= n; i++) { const s = a + i * ds; Sg.push(s); Fg.push(fw(s)); }
    for (let i = 0; i <= n; i++) Dg.push((Fg[Math.min(n, i + 1)] - Fg[Math.max(0, i - 1)]) / ((Math.min(n, i + 1) - Math.max(0, i - 1)) * ds));
    let jf = 1, best = 0; for (let i = 1; i <= n; i++) { const v = Fg[i] / (Sg[i] - a); if (v > best) { best = v; jf = i; } }
    const swf = Sg[jf], ffr = Fg[jf], pvbt = (swf - a) / ffr, dmax = Math.max(...Dg);
    const rf = [[0, 0], [pvbt, pvbt / (1 - a) * 100]], wc = [[0, 0], [pvbt, 0], [pvbt, ffr * 100]];
    for (let i = jf + 1; i < n; i += 3) { const d = Dg[i]; if (!(d > 1e-9)) continue; const pvi = 1 / d; if (pvi > 5) continue; const sbar = Sg[i] + pvi * (1 - Fg[i]); rf.push([pvi, (sbar - a) / (1 - a) * 100]); wc.push([pvi, Fg[i] * 100]); }
    rf.sort((x, y) => x[0] - y[0]); wc.sort((x, y) => x[0] - y[0]);
    const rfAt = (pv) => { if (pv <= pvbt) return pv / (1 - a) * 100; for (let i = 1; i < rf.length; i++) if (rf[i][0] >= pv) return lerp(rf[i - 1][1], rf[i][1], (pv - rf[i - 1][0]) / (rf[i][0] - rf[i - 1][0] || 1)); return rf[rf.length - 1][1]; };
    const M = (pp.krw0 / pp.muw) / (pp.kro0 / pp.muo), ED = 1 - pp.sor / (1 - a);
    // профиль t-д: S(x) = x_D = PVI·f'(S)
    BL = { Sg, Fg, Dg, swf, ffr, pvbt, rf, wc, rfAt, M, ED, dmax, sbarBt: a + pvbt, jf };
  }

  /* ---- 3D: түрэлтийн суурилуулалт ---- */
  const CBX = 0.0, CY = 1.55, CZ = 0.0, CL = 2.6, CR = 0.3;
  const cab = new T.Group(); X.add(cab, CBX, 0, CZ - 0.2);
  const fr = X.mat("#475569", { m: 0.5, r: 0.4 });
  [[-2.1, -0.9], [2.1, -0.9], [-2.1, 0.9], [2.1, 0.9]].forEach(([x, z]) => { const p = X.box(0.08, 3.0, 0.08, fr); p.position.set(x, 0, z); cab.add(p); });
  const ctop = X.box(4.3, 0.1, 1.9, X.mat("#cbd5e1", { r: 0.5 })); ctop.position.y = 3.0; cab.add(ctop); cab.add(X.box(4.3, 0.12, 1.9, X.mat("#cbd5e1", { r: 0.5 })));
  const cback = X.box(4.2, 2.9, 0.05, X.mat("#e2e8f0")); cback.position.set(0, 0.1, -0.92); cab.add(cback);
  const cglass = X.box(4.2, 2.9, 0.03, own(X, "#e0f2fe", { op: 0.12, r: 0.05 })); cglass.position.set(0, 0.1, 0.93); cglass.renderOrder = 2; cab.add(cglass);
  const cts = X.screen(0.9, 0.28, { px: 240, bg: "#120808", fg: "#fca5a5", init: "60.0 °C" }); cts.mesh.position.set(-1.4, 2.7, 0.96); cab.add(cts.mesh);
  X.tag(cab, "Термостатын шүүгээ (давхаргын температур)");
  // цөм баригч (тунгалаг ханцуйвч) + цөм
  const hold = new T.Group(); hold.position.set(-CL / 2, CY, CZ); X.g.add(hold);
  const hsl = X.cyl(CR + 0.1, CR + 0.1, CL, own(X, "#dbeafe", { op: 0.28, r: 0.05, m: 0.1 }), { seg: 36 }); hsl.rotation.z = -Math.PI / 2; hsl.renderOrder = 2; hold.add(hsl);
  [0, CL].forEach((x) => { const e = X.cyl(CR + 0.2, CR + 0.2, 0.22, "#8b949e", { m: 0.85, r: 0.3, seg: 32 }); e.rotation.z = -Math.PI / 2; e.position.x = x ? x : -0.22; hold.add(e); });
  const [ccv, cc] = canvas(4, 256), ctx2 = ctex(ccv);
  const core = new T.Mesh(new T.CylinderGeometry(CR, CR, CL, 36, 1, false), new T.MeshStandardMaterial({ map: ctx2, roughness: 0.85 })); core.geometry.translate(0, CL / 2, 0); core.rotation.z = -Math.PI / 2; hold.add(core);
  X.tag(core, "Цөм Ø38×75 мм (масштабтай): өнгө = усны ханалт Sw (шар — тос, цэнхэр — ус)");
  [0.5, CL - 0.5].forEach((x) => { const st = X.box(0.14, CY - 0.45, 0.5, "#475569", { m: 0.5 }); st.position.set(-CL / 2 + x, 0.12, CZ); X.g.add(st); });
  // хос поршент насос
  const pumps = [0, 1].map((i) => {
    const g = new T.Group(); X.add(g, -5.4 + i * 1.1, 0, -0.6); g.add(X.rbox(0.9, 0.6, 0.9, 0.06, "#334155", { r: 0.5 }));
    const cy = X.cyl(0.2, 0.2, 2.2, own(X, i ? "#fde68a" : "#bfdbfe", { op: 0.55, r: 0.1 }), { seg: 20 }); cy.position.y = 0.6; cy.renderOrder = 2; g.add(cy);
    const pist = X.cyl(0.19, 0.19, 0.12, "#111827"); g.add(pist);
    const rd = X.cyl(0.04, 0.04, 2.6, "#e5e7eb", { m: 0.9 }); rd.position.y = 0.6; g.add(rd);
    const hd = X.box(0.5, 0.12, 0.3, "#64748b", { m: 0.5 }); g.add(hd);
    const sc = X.screen(0.7, 0.22, { px: 200, bg: "#071018", fg: "#7dffb2", init: i ? "тос" : "ус" }); sc.mesh.position.set(0, 0.42, 0.46); g.add(sc.mesh);
    return { g, pist, hd, sc, f: 0.95 };
  });
  X.tag(pumps[0].g, "Тогтмол зарцуулалтын поршент насос (ус)"); X.tag(pumps[1].g, "Поршент насос (тос — Swc тогтоох)");
  pipe(X, [[-5.4, 2.85, -0.6], [-5.0, 3.1, -0.4], [-3.0, 2.2, 0], [-CL / 2 - 0.5, CY, CZ], [-CL / 2 - 0.22, CY, CZ]], 0.03, "#93c5fd", { r: 0.3, m: 0.2 });
  pipe(X, [[-4.3, 2.85, -0.6], [-4.0, 3.0, -0.5], [-3.2, 2.4, -0.1], [-2.6, CY + 0.1, CZ]], 0.025, "#fbbf24", { r: 0.3, m: 0.2 });
  // Δp дамжуулагч
  const dpt = X.device({ w: 1.2, h: 0.6, d: 0.5, color: "#1e40af", screen: { w: 0.95, h: 0.3, y: 0.36, bg: "#071018", fg: "#fde047", px: 300 } }); X.add(dpt.g, 0, CY + 0.75, CZ - 0.45);
  X.tag(dpt.g, "Даралтын зөрүүний дамжуулагч (0–1 МПа)");
  pipe(X, [[-CL / 2 + 0.1, CY + 0.35, CZ], [-CL / 2 + 0.1, CY + 0.95, CZ - 0.2], [-0.6, CY + 1.0, CZ - 0.45]], 0.018, "#9ca3af");
  pipe(X, [[CL / 2 - 0.1, CY + 0.35, CZ], [CL / 2 - 0.1, CY + 0.95, CZ - 0.2], [0.6, CY + 1.0, CZ - 0.45]], 0.018, "#9ca3af");
  // эргэх даралтын тохируулагч + бюретка
  const bpr = X.cyl(0.16, 0.16, 0.5, "#b8a04a", { m: 0.85, r: 0.3 }); bpr.rotation.z = -Math.PI / 2; X.add(bpr, CL / 2 + 0.45, CY, CZ); X.tag(bpr, "Эргэх даралтын тохируулагч (BPR)");
  const SBX = 3.9, SBZ = 0.4, SBY0 = 0.35, SBH = 2.4, SBR = 0.2;
  const sbs = new T.Group(); X.add(sbs, SBX, 0, SBZ); sbs.add(X.cyl(0.45, 0.5, 0.1, "#334155"));
  const sbt = X.cyl(SBR, SBR, SBH, X.glass, { open: true, seg: 24 }); sbt.position.y = SBY0; sbt.renderOrder = 2; sbs.add(sbt);
  const wcol = X.cyl(SBR * 0.94, SBR * 0.94, 1, own(X, "#60a5fa", { op: 0.7, r: 0.1 }), { seg: 20 }); wcol.position.y = SBY0; wcol.renderOrder = 1; sbs.add(wcol);
  const ocol = X.cyl(SBR * 0.94, SBR * 0.94, 1, own(X, "#d97706", { op: 0.78, r: 0.1 }), { seg: 20 }); ocol.renderOrder = 1; sbs.add(ocol);
  const [bcv, bc] = canvas(64, 512); bc.strokeStyle = "#0f172a"; bc.fillStyle = "#0f172a"; bc.font = F(18, 700);
  for (let i = 0; i <= 40; i++) { const y = 506 - i * 12.5, big = i % 5 === 0; bc.lineWidth = big ? 2.2 : 1.1; bc.beginPath(); bc.moveTo(0, y); bc.lineTo(big ? 26 : 14, y); bc.stroke(); if (big) bc.fillText(String(i), 30, y + 1); }
  const smk = new T.Mesh(new T.CylinderGeometry(SBR * 1.03, SBR * 1.03, SBH - 0.04, 24, 1, true, -0.5, 1.2), new T.MeshBasicMaterial({ map: ctex(bcv), transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
  smk.position.y = SBY0 + SBH / 2; smk.renderOrder = 3; sbs.add(smk);
  X.tag(sbs, "Ялгагч бюретка (40 см³): тос дээр, ус доор — эзлэхүүнийг 0.05 см³ нарийвчлалтай уншина");
  pipe(X, [[CL / 2 + 0.7, CY, CZ], [SBX - 0.4, CY + 0.9, SBZ - 0.2], [SBX, SBY0 + SBH + 0.25, SBZ], [SBX, SBY0 + SBH + 0.05, SBZ]], 0.025, "#e5e7eb", { r: 0.4, m: 0 });
  const mon = X.monitor({ w: 3.0, h: 1.8 }); X.add(mon.g, 4.9, 0, -2.0, -0.35); X.tag(mon.g, "Монитор: ханалтын профиль Sw(x) ба Б–Л-ийн онол");
  X.label("Цөм баригч", [0, CY + 0.6, CZ + 0.4]); X.label("Хос насос", [-4.85, 3.3, -0.6]); X.label("Бюретка", [SBX, SBY0 + SBH + 0.5, SBZ]);
  const lblF = X.label("", [0, 3.4, 0.3], { cls: "big" });

  /* ---- төлөв ---- */
  let run = false, pvi = 0, Np = 0, Wp = 0, dp = 0, fwOut = 0, rec = [], hist = [], lastRec = { pvi: 0, Np: 0, Wp: 0 }, bt = null, rf2 = null, ff = 1, tMin = 0, dripT = 0, sampT = 0;
  function initCore() {
    pp = P(); theory();
    const ce = clamp((0.5 - +X.p.rate) / 0.3, 0, 1);
    for (let i = 0; i < NC; i++) { S[i] = pp.swc; SORc[i] = i >= NC - 8 ? Math.min(0.6, pp.sor + 0.28 * ce * (1 - (NC - 1 - i) / 8)) : pp.sor; }
    pvi = Np = Wp = dp = fwOut = 0; tMin = 0; rec = []; hist = []; lastRec = { pvi: 0, Np: 0, Wp: 0 }; bt = null; rf2 = null;
    dp = deltaP(); drawCore(); drawMon();
  }
  function deltaP() { let s = 0; for (let i = 0; i < NC; i++) s += 1 / Math.max(1e-6, lamT(S[i], SORc[i])); const q = +X.p.rate / 60; return q / (KABS * ACORE) * s * (LCORE / NC) * PATM; } // кПа
  function stepPV(dTau) {
    // тогтвортой байдлын хязгаар (CFL)
    const lim = 0.85 / (NC * Math.max(1e-6, BL.dmax * 1.3)); let left = dTau;
    while (left > 1e-12) {
      const h = Math.min(left, lim); left -= h;
      FF[0] = 1; for (let i = 0; i < NC; i++) FF[i + 1] = fw(S[i], SORc[i]);
      for (let i = 0; i < NC; i++) S[i] = clamp(S[i] - h * NC * (FF[i + 1] - FF[i]), pp.swc, 1 - SORc[i]);
      const fo = FF[NC]; Wp += fo * h * VP; Np += (1 - fo) * h * VP; pvi += h; fwOut = fo;
      if (!bt && fo > 0.01) { bt = { pvi, rf: Np / (VP * (1 - pp.swc)) * 100 }; X.note(`Ус нэвтрэлт: ${pvi.toFixed(3)} PV, RF = ${bt.rf.toFixed(1)} %`); X.step(3); }
      if (!rf2 && pvi >= 2) rf2 = Np / (VP * (1 - pp.swc)) * 100;
    }
  }
  function drawCore() {
    for (let j = 0; j < 256; j++) { const i = clamp(Math.floor((1 - j / 256) * NC), 0, NC - 1), s = (S[i] - pp.swc) / Math.max(0.05, 1 - pp.swc - pp.sor); cc.fillStyle = ramp([[0, "#b45309"], [0.35, "#d6a24a"], [0.65, "#5b9bd5"], [1, "#1d4ed8"]], s); cc.fillRect(0, j, 4, 1); }
    ctx2.needsUpdate = true;
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `Sw(x) · PVI = ${pvi.toFixed(2)}`, 24, 30, { f: F(28, 800), c: "#e2e8f0" });
    const num = []; for (let i = 0; i < NC; i++) num.push([(i + 0.5) / NC, S[i]]);
    const th = []; if (BL && pvi > 0) { // онолын профиль: x_D = PVI·f'(S), S ≥ Swf
      for (let i = BL.Sg.length - 2; i >= BL.jf; i -= 4) { const x = pvi * BL.Dg[i]; if (x <= 1.05) th.push([x, BL.Sg[i]]); }
      const xf = pvi * BL.Dg[BL.jf]; if (xf < 1) { th.push([xf, BL.swf], [xf, pp.swc], [1, pp.swc]); } }
    gplot(c, 10, 50, W - 20, H - 56, [{ pts: th, c: "#f43f5e", w: 2.5, dash: [10, 6] }, { pts: num, c: "#38bdf8", w: 3.5 }], { xr: [0, 1], yr: [0, 1], dark: true, fs: 20, xl: "x/L", yl: "Sw", lines: [{ y: 1 - pp.sor, n: "1 − Sor", c: "#94a3b8" }, { y: pp.swc, n: "Swc", c: "#94a3b8" }] });
    legend(c, [["тоон (100 нүд)", "#38bdf8"], ["Б–Л", "#f43f5e", true]], 470, 30, { fs: 20, c: "#e2e8f0" });
    mon.refresh();
  }
  function chartMode() {
    const v = X.p.cv;
    if (v === "kr") { X.chartCfg({ x: "Sw", y: "kr", type: "line", series: [{ n: "krw", c: "#2563eb" }, { n: "kro", c: "#d97706" }], lines: [], xr: [0, 1], yr: [0, 1] });
      const a = [], b = []; for (let i = 0; i <= 60; i++) { const s = i / 60; a.push([+s.toFixed(3), +krw(s).toFixed(4)]); b.push([+s.toFixed(3), +kro(s).toFixed(4)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (v === "fw") { X.chartCfg({ x: "Sw", y: "fw", type: "line", series: [{ n: "fw", c: "#2563eb" }, { n: "Вельжийн шүргэгч", c: "#e11d48" }], lines: [{ x: +BL.swf.toFixed(3), n: "Swf", c: "#e11d48" }, { x: +BL.sbarBt.toFixed(3), n: "S̄w", c: "#16a34a" }], xr: [0, 1], yr: [0, 1] });
      const a = []; for (let i = 0; i <= 80; i++) { const s = i / 80; a.push([+s.toFixed(3), +fw(s).toFixed(4)]); } X.plotSet(0, a); const sl = BL.ffr / (BL.swf - pp.swc); X.plotSet(1, [[+pp.swc.toFixed(3), 0], [+(pp.swc + 1 / sl).toFixed(3), 1]]); }
    else { X.chartCfg({ x: "PVI (сүвний эзлэхүүн)", y: "RF, % · усжилт, %", type: "line", series: [{ n: "RF хэмж.", c: "#2563eb" }, { n: "RF Б–Л", c: "#93c5fd" }, { n: "усжилт хэмж.", c: "#e11d48" }, { n: "усжилт Б–Л", c: "#fda4af" }], lines: [], xr: [0, 3], yr: [0, 100] });
      X.plotSet(1, BL.rf.filter((p) => p[0] <= 3).map((p) => [+p[0].toFixed(3), +p[1].toFixed(2)])); X.plotSet(3, BL.wc.filter((p) => p[0] <= 3).map((p) => [+p[0].toFixed(3), +p[1].toFixed(2)]));
      X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(2, hist.map((h) => [h[0], h[2]])); }
  }
  function summary() {
    const parts = [`Зуурамтгайн харьцаа <b>M = ${nf(BL.M, 2)}</b> (${BL.M < 1 ? "M &lt; 1 — поршень маягийн түрэлт" : BL.M < 10 ? "дунд — тогтвортой бус фронт" : "M ≫ 1 — эрт нэвтрэлт, урт усжилтын «сүүл»"}); Вельж: S<sub>wf</sub> = ${nf(BL.swf, 3)}, f<sub>wf</sub> = ${nf(BL.ffr, 3)}, PVI<sub>bt</sub> = ${nf(BL.pvbt, 3)}, S̄<sub>w</sub> = ${nf(BL.sbarBt, 3)}; E<sub>D</sub> = 1 − S<sub>or</sub>/(1 − S<sub>wc</sub>) = ${nf(BL.ED * 100, 1)} %.`];
    if (bt) parts.push(`Хэмжсэн нэвтрэлт: <b>${bt.pvi.toFixed(3)} PV</b> (онол ${BL.pvbt.toFixed(3)}), RF<sub>bt</sub> = <b>${bt.rf.toFixed(1)} %</b> (онол ${(BL.pvbt / (1 - pp.swc) * 100).toFixed(1)} %)` + (rf2 != null ? `; 2 PV-д RF = <b>${rf2.toFixed(1)} %</b> (онол ${BL.rfAt(2).toFixed(1)} %).` : "."));
    if (+X.p.rate < 0.5) parts.push("⚠️ Бага хурдад капилляр төгсгөлийн нөлөө: гаралтын үзүүрт тос саатаж RF 2–4 %-иар бага гарна (Rapoport–Leas: L·v·μ ≥ 1).");
    if (X.p.poly) parts.push("Полимер: μ<sub>w</sub> ×10 → M буурч фронт хурцлаг, нэвтрэлт хойшилно.");
    X.result(parts.join("<br>"));
  }
  function record() {
    if (pvi <= 0) { X.note("Эхлээд ус шахна уу", true); return; }
    const np = Np + R.n(0.05), wp = Wp + R.n(0.05), dN = np - lastRec.Np, dW = wp - lastRec.Wp, f = dN + dW > 1e-6 ? clamp(dW / (dN + dW), 0, 1) : 0;
    X.row([+pvi.toFixed(3), +np.toFixed(2), +wp.toFixed(2), +f.toFixed(3), +(dp * (1 + R.n(0.005))).toFixed(2), +(np / (VP * (1 - pp.swc)) * 100).toFixed(2)]);
    rec.push({ pvi, np, wp, f, dp }); lastRec = { pvi, Np: np, Wp: wp }; X.step(2); if (pvi >= 2) X.step(4); X.sync();
  }
  function applyPreset() {
    const w = X.p.wet;
    if (w === "ww") { X.setParam("nw", 3); X.setParam("no", 2.2); X.setParam("krw0", 0.3); X.setParam("swc", 0.25); }
    else if (w === "ow") { X.setParam("nw", 2); X.setParam("no", 4); X.setParam("krw0", 0.7); X.setParam("swc", 0.15); }
  }

  const I = {
    title: "Харьцангуй нэвчилт ба усаар түрэх туршилт: Бакли–Леверетт, Вельжийн арга",
    goal: "Тосоор ханасан (S<sub>wc</sub>-тэй) цөмөөр тогтмол хурдаар ус шахаж гарсан тос, усны эзлэхүүн, даралтын уналтыг бүртгэн <b>ус нэвтрэх үе, түрэлтийн үр ашиг</b>-ийг тодорхойлох; Корейн загварын <b>k<sub>rw</sub>, k<sub>ro</sub></b> муруй, <b>фракцийн урсгалын f<sub>w</sub></b> муруй дээр Вельжийн шүргэгчээр фронтын ханалтыг олж, зуурамтгайн харьцаа ба норголтын нөлөөг судлах.",
    kit: ["Цөмийн түрэлтийн суурилуулалт: Хасслерын баригч, тогтмол зарцуулалтын хос поршент насос, даралтын зөрүү мэдрэгч, эргэх даралтын тохируулагч", "Фракц цуглуулагч/ялгагч бюретка", "Термостат", "Давхаргын ус, тос (эсвэл жишиг керосин)", "Цөм Ø38×75 мм"],
    theory: "<p><b>Корейн загвар.</b> S<sub>wn</sub> = (S<sub>w</sub> − S<sub>wc</sub>)/(1 − S<sub>wc</sub> − S<sub>or</sub>); <b>k<sub>rw</sub> = k<sub>rw</sub>°·S<sub>wn</sub><sup>n<sub>w</sub></sup></b>; <b>k<sub>ro</sub> = k<sub>ro</sub>°·(1 − S<sub>wn</sub>)<sup>n<sub>o</sub></sup></b>. Усанд норгодог: n<sub>w</sub> ≈ 3, n<sub>o</sub> ≈ 2, k<sub>rw</sub>° бага (0.2–0.4); тосонд норгодог: n<sub>w</sub> ≈ 2, n<sub>o</sub> ≈ 4, k<sub>rw</sub>° их.</p>" +
      "<p><b>Фракцийн урсгал</b> (хэвтээ, P<sub>c</sub>-гүй): <b>f<sub>w</sub> = 1/(1 + (k<sub>ro</sub>/k<sub>rw</sub>)·(μ<sub>w</sub>/μ<sub>o</sub>))</b>. <b>Бакли–Леверетт:</b> (dx/dt)<sub>S<sub>w</sub></sub> = (q/(A·φ))·df<sub>w</sub>/dS<sub>w</sub> — өндөр ханалт хурдан хөдлөх «олон утга»-ыг үсрэлт (шок фронт) засна.</p>" +
      "<p><b>Вельжийн арга.</b> (S<sub>wc</sub>, 0)-ээс f<sub>w</sub> муруйд татсан шүргэгч → фронтын ханалт S<sub>wf</sub>, түүний f<sub>w</sub> = 1 огтлол → фронтын ард дундаж S̄<sub>w</sub>; нэвтрэлт <b>PVI<sub>bt</sub> = 1/(df<sub>w</sub>/dS<sub>w</sub>)<sub>f</sub></b>; нэвтрэлтийн дараа S̄<sub>w</sub> = S<sub>w2</sub> + PVI·(1 − f<sub>w2</sub>), PVI = 1/f′<sub>w</sub>(S<sub>w2</sub>). Нөхөлт <b>RF = (S̄<sub>w</sub> − S<sub>wc</sub>)/(1 − S<sub>wc</sub>)</b>.</p>" +
      "<p><b>Хөдөлгөөнт чанарын харьцаа</b> M = (k<sub>rw</sub>°/μ<sub>w</sub>)/(k<sub>ro</sub>°/μ<sub>o</sub>): M &lt; 1 — поршень маягийн түрэлт. Түрэлтийн үр ашиг <b>E<sub>D</sub> = 1 − S<sub>or</sub>/(1 − S<sub>wc</sub>)</b>. Даралтын уналт Δp = (q·L/(k·A))·⟨1/λ<sub>t</sub>⟩, λ<sub>t</sub> = k<sub>rw</sub>/μ<sub>w</sub> + k<sub>ro</sub>/μ<sub>o</sub>; JBN аргаар Δp ба олборлолтын түүхээс k<sub>r</sub>-г буцааж олно. Тоон шийд: 100 нүдтэй 1D хязгаарлагдмал эзлэхүүн, урсгалын дээд талын жин, CFL.</p>",
    safety: "Даралттай шугам, халсан цөм баригчтай болгоомжтой ажиллах; керосин/тос шатамхай; хажуугийн шахалтыг эхэлж өгөх.",
    steps: ["Цөмийг усаар ханааж k-г хэмжээд тосоор түрж Swc-г тогтооно", "Ус шахах хурдыг тохируулж туршилтыг эхлүүлнэ", "Тодорхой хугацаанд гарсан тос, усны эзлэхүүн, Δp-г бүртгэнэ", "Ус нэвтрэх үеийг тэмдэглэж 2–5 PV хүртэл үргэлжлүүлнэ", "RF–PVI, усжилт–PVI муруйг байгуулна", "fw муруй дээр шүргэгч татаж Swf, S̄w-г олж туршилттай тулгана"],
    params: [
      { k: "muo", n: "Тосны зуурамтгай μo", u: "мПа·с", min: 0.5, max: 100, step: 0.5, v: 5 },
      { k: "muw", n: "Усны зуурамтгай μw", u: "мПа·с", min: 0.3, max: 1, step: 0.05, v: 0.6 },
      { k: "swc", n: "Swc", u: "", min: 0.1, max: 0.4, step: 0.01, v: 0.25 },
      { k: "sor", n: "Sor", u: "", min: 0.1, max: 0.4, step: 0.01, v: 0.28 },
      { k: "nw", n: "Корейн илтгэгч nw", u: "", min: 1.5, max: 5, step: 0.1, v: 3 },
      { k: "no", n: "Корейн илтгэгч no", u: "", min: 1.5, max: 5, step: 0.1, v: 2.2 },
      { k: "krw0", n: "krw° (Sor үед)", u: "", min: 0.1, max: 0.8, step: 0.01, v: 0.3 },
      { k: "wet", n: "Норголтын бэлдэц", opts: [["ww", "Усанд норгодог"], ["ow", "Тосонд норгодог"], ["custom", "Гараар"]], v: "ww" },
      { k: "rate", n: "Шахалтын хурд q", u: "см³/мин", min: 0.2, max: 5, step: 0.1, v: 1 },
      { k: "poly", n: "Полимер (μw ×10)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["rf", "RF ба усжилт – PVI"], ["kr", "kr – Sw"], ["fw", "fw – Sw, Вельж"]], v: "rf" },
    ],
    actions: [{ k: "run", n: "Ус шахах", pri: true, icon: "play" }, { k: "rec", n: "Фракц бүртгэх", icon: "pen" }, { k: "ff", n: "Хурдасгах ×10", icon: "play" }, { k: "core", n: "Цөмийг шинэчлэх", icon: "reset" }],
    chart: { x: "PVI (сүвний эзлэхүүн)", y: "RF, % · усжилт, %", type: "line", series: [{ n: "RF хэмж.", c: "#2563eb" }, { n: "RF Б–Л", c: "#93c5fd" }, { n: "усжилт хэмж.", c: "#e11d48" }, { n: "усжилт Б–Л", c: "#fda4af" }], xr: [0, 3], yr: [0, 100] },
    cols: ["PVI", "Np, см³", "Wp, см³", "fw", "Δp, кПа", "RF, %"],
    view: { pos: [0.2, 6.2, 12.8], target: [-0.4, 1.6, -0.2] },
    reset() { R.seed(hseed("relperm")); run = false; ff = 1; X.act("run", { on: false, n: "Ус шахах" }); X.act("ff", { on: false }); initCore(); chartMode(); summary(); pumps.forEach((p) => (p.f = 0.95)); },
    onParam(k) {
      if (k === "cv") { chartMode(); return; }
      if (k === "wet") { applyPreset(); }
      else if (["nw", "no", "krw0", "swc"].includes(k) && X.p.wet !== "custom") X.setParam("wet", "custom");
      if (pvi > 0 && k !== "rate") { X.note("Параметр өөрчлөгдсөн — цөмийг Swc төлөвт шинэчлэв", true); run = false; X.act("run", { on: false, n: "Ус шахах" }); }
      if (k === "rate" && pvi > 0) { theory(); summary(); return; }
      initCore(); chartMode(); summary();
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { on: run, n: run ? "Зогсоох" : "Ус шахах" }); if (run) X.step(1); }
      else if (k === "rec") record();
      else if (k === "ff") { ff = ff === 1 ? 10 : 1; X.act("ff", { on: ff > 1 }); }
      else if (k === "core") { run = false; X.act("run", { on: false, n: "Ус шахах" }); initCore(); chartMode(); summary(); X.clearRows(); X.step(0); X.note("Цөмийг усаар ханааж, тосоор түрж Swc-д хүргэв"); }
    },
    tick(dt, t) {
      if (run) {
        const q = +X.p.rate, dTau = dt * 0.12 * ff * clamp(q, 0.5, 2) / 1; stepPV(dTau); tMin += dTau * VP / q;
        dp = deltaP() * (1 + 0.004 * Math.sin(t * 7));
        sampT += dTau; if (sampT >= 0.03) { sampT = 0; hist.push([+pvi.toFixed(3), +(Np / (VP * (1 - pp.swc)) * 100).toFixed(2), +(fwOut * 100).toFixed(2)]); if (hist.length > 400) hist.shift(); if (X.p.cv === "rf") { X.plot(0, hist[hist.length - 1][0], hist[hist.length - 1][1]); X.plot(2, hist[hist.length - 1][0], hist[hist.length - 1][2]); } }
        pumps[0].f = Math.max(0.05, pumps[0].f - dTau * 0.08);
        dripT += dt; if (dripT > 0.5) { dripT = 0; X.drop([SBX, SBY0 + SBH + 0.05, SBZ], SBY0 + (Wp + Np) / 40 * SBH, fwOut > 0.5 ? "#60a5fa" : "#d97706"); }
        if (pvi > 5) { run = false; X.act("run", { on: false, n: "Ус шахах" }); X.note("5 PV хүрлээ — туршилт дууслаа"); X.step(5); }
        if (Math.floor(t * 6) !== Math.floor((t - dt) * 6)) { drawCore(); drawMon(); summary(); }
      }
      pumps.forEach((p) => { const y = 0.65 + p.f * 2.0; p.pist.position.y = y; p.hd.position.y = y + 2.0 * 0.0 + 0.1 + 0.5; });
      const hw = clamp(Wp / 40, 0, 1) * SBH, ho = clamp(Np / 40, 0, 1) * SBH; wcol.scale.y = Math.max(0.001, hw); ocol.scale.y = Math.max(0.001, ho); ocol.position.y = SBY0 + hw; wcol.visible = hw > 0.002; ocol.visible = ho > 0.002;
      setL(dpt.scr, `Δp ${dp.toFixed(2)} кПа`); setL(pumps[0].sc, `${(+X.p.rate).toFixed(1)} см³/мин`);
      setL(lblF, run || pvi > 0 ? `PVI ${pvi.toFixed(2)} · t ${tMin.toFixed(0)} мин · усжилт ${(fwOut * 100).toFixed(0)} %` : "");
    },
    read() {
      return [["PVI", pvi.toFixed(3)], ["Np (тос)", Np.toFixed(2), "см³"], ["Wp (ус)", Wp.toFixed(2), "см³"], ["Усжилт", (fwOut * 100).toFixed(1), "%"], ["Δp", dp.toFixed(2), "кПа"], ["M", nf(BL.M, 2)], ["Swf (Вельж)", nf(BL.swf, 3)],
        ["PVI_bt", bt ? bt.pvi.toFixed(3) : "—", bt ? "" : `онол ${BL.pvbt.toFixed(3)}`], ["RF_bt", bt ? bt.rf.toFixed(1) : "—", "%"], ["RF @2 PV", rf2 != null ? rf2.toFixed(1) : "—", "%"], ["Sor хүрсэн", pvi > 0 ? (1 - (pp.swc + Np / VP)).toFixed(3) : "—"]];
    },
    busy: () => run,
    snap: () => ({ rec, bt, rf2 }),
    load(s) { if (!s) return; rec = Array.isArray(s.rec) ? s.rec : []; bt = s.bt || null; rf2 = s.rf2 ?? null; summary(); },
  };
  shadow(cab);
  return I;
};


/* ---------- шинэ горимуудын нийтлэг туслах ---------- */
// Гауссын шүүлтүүр (багажийн босоо ялгах чадвар): src → dst, sig — дээжээр
function gsmooth(src, dst, sig) {
  const n = src.length, hw = Math.max(1, Math.ceil(sig * 3)), K = new Float32Array(hw * 2 + 1); let ks = 0;
  for (let j = -hw; j <= hw; j++) { K[j + hw] = Math.exp(-0.5 * (j / sig) ** 2); ks += K[j + hw]; }
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = -hw; j <= hw; j++) { const k = i + j; if (k < 0 || k >= n) continue; s += src[k] * K[j + hw]; w += K[j + hw]; } dst[i] = s / w; }
  return dst;
}
// өнгөний LUT (шугаман орон зайн THREE.Color) — кадр бүрд Color үүсгэхгүй
function lut(X, stops, n = 64) { const a = []; for (let i = 0; i < n; i++) a.push(X.col(ramp(stops, i / (n - 1)))); return a; }
const lutAt = (L, t) => L[Math.round(clamp(fin(t), 0, 1) * (L.length - 1))];
// хүнд машин (каротаж/утсан татлагын станц): {g, drum} — ар тал −x, бөмбөр арын тавцан дээр
function truck(X, o = {}) {
  const g = new T.Group(), c = o.c || "#1d4ed8";
  const ch = X.box(3.0, 0.22, 1.15, "#1f2937", { m: 0.5, r: 0.5 }); ch.position.y = 0.34; g.add(ch);
  [[-1.05, 0.5], [-1.05, -0.5], [0.95, 0.5], [0.95, -0.5]].forEach(([x, z]) => { const w = X.cyl(0.3, 0.3, 0.22, "#111827", { r: 0.8, seg: 20 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); g.add(w); const hb = X.cyl(0.12, 0.12, 0.24, "#9ca3af", { m: 0.8, seg: 12 }); hb.rotation.x = Math.PI / 2; hb.position.copy(w.position); g.add(hb); });
  const cab = X.rbox(0.85, 0.95, 1.15, 0.1, "#f1f5f9", { r: 0.4 }); cab.position.set(1.05, 0.45, 0); g.add(cab);
  const ws = X.box(0.02, 0.4, 0.95, own(X, "#1e3a5f", { r: 0.1, m: 0.3 })); ws.position.set(1.48, 0.92, 0); g.add(ws);
  const body = X.rbox(1.75, 1.1, 1.18, 0.05, c, { r: 0.45 }); body.position.set(-0.08, 0.45, 0); g.add(body);
  const stripe = X.box(1.76, 0.08, 1.19, "#f8fafc"); stripe.position.set(-0.08, 0.8, 0); g.add(stripe);
  if (o.label) { const t = X.text(o.label, { w: 1.3, size: 56, color: "#ffffff" }); t.position.set(-0.08, 1.2, 0.6); g.add(t); }
  const deck = X.box(0.95, 0.06, 1.15, "#475569", { m: 0.5 }); deck.position.set(-1.45, 0.45, 0); g.add(deck);
  [-0.5, 0.5].forEach((z) => { const p = X.box(0.7, 0.75, 0.05, "#64748b", { m: 0.5 }); p.position.set(-1.45, 0.5, z); g.add(p); });
  const drum = new T.Group(); drum.position.set(-1.45, 0.92, 0); g.add(drum);
  const core = X.cyl(0.3, 0.3, 0.85, o.cable || "#a16207", { m: 0.5, r: 0.45, seg: 24 }); core.rotation.x = Math.PI / 2; core.position.z = 0.425; drum.add(core);
  [-0.43, 0.43].forEach((z) => { const f = X.cyl(0.4, 0.4, 0.04, "#334155", { m: 0.6, seg: 24 }); f.rotation.x = Math.PI / 2; f.position.z = z + 0.02; drum.add(f); });
  const spk = X.box(0.74, 0.06, 0.02, "#e2e8f0"); spk.position.z = 0.47; drum.add(spk);
  return { g, drum };
}
// хэрчсэн зүсэлт-блок: урд тал нь openY-ээс дээш тайрагдсан (давхаргын дээд гадаргуу харагдана)
// layers [{y0, y1, kind, c, tag}] · o: {w, d, zc (тайрсан хавтгай), openY}
function stepBlock(X, layers, o = {}) {
  const g = new T.Group(), W = o.w || 6, D = o.d || 3, zc = o.zc ?? 0, openY = o.openY ?? 0, z0 = -D / 2, z1 = D / 2, texs = {};
  for (const ly of layers) {
    const h = ly.y1 - ly.y0; if (h <= 0.001) continue;
    const base = texs[ly.kind + (ly.c || "")] ||= lithoTex(ly.kind, ly.c);
    const mk = (d, z) => { const t = base.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, (W + d) / 1.2), Math.max(0.15, h / 1.2)); const b = X.box(W, h, d, own(X, "#ffffff", { r: 0.95, map: t })); b.position.set(0, ly.y0, z); g.add(b); if (ly.tag) X.tag(b, ly.tag); return b; };
    if (ly.y1 <= openY + 1e-6) mk(D, 0); else mk(zc - z0, (z0 + zc) / 2);
  }
  Object.values(texs).forEach((t) => t.dispose());
  return g;
}

/* ======================= 5. КАРОТАЖИЙН ТАЙЛАЛ ======================= */
PE.log = (X) => {
  const D0 = 1480, D1 = 1600, DZ = 0.1, NS = Math.round((D1 - D0) / DZ) + 1, BIT = 216, RMF = 0.5, RSH = 3, KEYS = ["gr", "sp", "cal", "rt", "rxo", "rhob", "nphi", "dt"];
  const MA = { sand: { rho: 2.65, dt: 55.5, n: -0.035, nm: "элсэн чулуу" }, lime: { rho: 2.71, dt: 47.5, n: 0, nm: "шохойн чулуу" }, dol: { rho: 2.87, dt: 43.5, n: 0.035, nm: "доломит" } };
  // нуугдмал давхаргын загвар: [төрөл, зузаан м, φ, Vsh]; контакт — [давхаргын индекс, харьцангуй байрлал]
  const WELLS = {
    tams: { rw: 0.14, grc: 30, grs: 125, ma: "sand", a: 0.81, m: 2, n: 2, owc: [7, 0.55], goc: null,
      L: [["shale", 6], ["sand", 8, 0.21, 0.08], ["shale", 5], ["sand", 11, 0.24, 0.05], ["calc", 1.4], ["sand", 6, 0.22, 0.07], ["shale", 9], ["sand", 13, 0.23, 0.06], ["shale", 7], ["coal", 1.2], ["shale", 6], ["silt", 4, 0.15, 0.32], ["shale", 8], ["sand", 10, 0.2, 0.07], ["shale", 40]] },
    gas: { rw: 0.08, grc: 28, grs: 120, ma: "sand", a: 0.81, m: 2, n: 2, owc: [7, 0.6], goc: [3, 0.45],
      L: [["shale", 5], ["sand", 7, 0.2, 0.08], ["shale", 4], ["sand", 14, 0.25, 0.04], ["shale", 3], ["sand", 6, 0.22, 0.06], ["shale", 8], ["sand", 14, 0.23, 0.05], ["shale", 6], ["coal", 1], ["shale", 7], ["sand", 9, 0.21, 0.08], ["shale", 40]] },
    shaly: { rw: 0.12, grc: 35, grs: 130, ma: "sand", a: 0.81, m: 2, n: 2, owc: [7, 0.5], goc: null,
      L: [["shale", 5], ["sand", 9, 0.19, 0.22], ["shale", 4], ["sand", 12, 0.2, 0.18], ["silt", 3, 0.13, 0.38], ["sand", 7, 0.17, 0.28], ["shale", 8], ["sand", 12, 0.21, 0.2], ["shale", 8], ["coal", 1], ["shale", 6], ["sand", 8, 0.18, 0.25], ["shale", 9], ["sand", 10, 0.19, 0.2], ["shale", 40]] },
    carb: { rw: 0.05, grc: 15, grs: 110, ma: "lime", a: 1, m: 2.1, n: 2, owc: [6, 0.5], goc: null,
      L: [["shale", 6], ["lime", 10, 0.15, 0.04], ["tight", 2.5, 0.03, 0.03], ["dol", 12, 0.19, 0.03], ["lime", 6, 0.12, 0.05], ["shale", 5], ["dol", 14, 0.2, 0.02], ["tight", 2, 0.03, 0.02], ["lime", 9, 0.14, 0.05], ["shale", 6], ["dol", 10, 0.18, 0.03], ["shale", 40]] },
  };
  const LK = { sand: "sand", shale: "shale", calc: "lime", coal: "coal", silt: "silt", lime: "lime", dol: "dol", tight: "tight" };
  const LN = { sand: "Элсэн чулуу (коллектор)", shale: "Аргиллит (шавар)", calc: "Кальцитжсан нягт үе", coal: "Нүүрс", silt: "Алевролит (шаварлаг)", lime: "Шохойн чулуу", dol: "Доломит", tight: "Нягт шохойн чулуу" };
  const R = mkRng(1);
  const C = {}, RAW = {}, REC = {}; KEYS.forEach((k) => { C[k] = new Float32Array(NS); RAW[k] = new Float32Array(NS); REC[k] = new Float32Array(NS).fill(NaN); });
  const TR = { vsh: new Float32Array(NS), phi: new Float32Array(NS), sw: new Float32Array(NS), hc: new Uint8Array(NS) };
  const IN = { vsh: new Float32Array(NS).fill(NaN), phi: new Float32Array(NS).fill(NaN), sw: new Float32Array(NS).fill(NaN), pay: new Uint8Array(NS), gas: new Uint8Array(NS), bad: new Uint8Array(NS), coal: new Uint8Array(NS) };
  let WL = [], WP = WELLS.tams, OWC = 0, GOC = null;
  const dep = (i) => D0 + i * DZ, idx = (z) => clamp(Math.round((z - D0) / DZ), 0, NS - 1);

  function build() {
    WP = WELLS[X.p.well] || WELLS.tams; const r = mkRng(hseed("log:" + X.p.well)); WL = []; let d = D0;
    WP.L.forEach((ly, i) => { if (d >= D1 + 1) return; const k = ly[0], th = i === WP.L.length - 1 ? D1 + 2 - d : ly[1] * r.r(0.88, 1.12);
      WL.push({ top: d, bot: d + th, k, phi: ly[2] ?? (k === "coal" ? 0.05 : 0.03), vsh: ly[3] ?? (k === "shale" ? r.r(0.82, 1) : k === "coal" ? 0.1 : 0.03), wash: k === "shale" && r.u() < 0.55 ? r.r(18, 90) : k === "coal" ? 70 : 0, grj: r.r(-6, 6) }); d += th; });
    const ct = (c) => c ? WL[c[0]].top + c[1] * (WL[c[0]].bot - WL[c[0]].top) : null;
    OWC = ct(WP.owc); GOC = ct(WP.goc);
    const T_F = (z) => (15 + 0.035 * z) * 1.8 + 32, K = 61 + 0.133 * T_F(1540), SSP = -K * lg(RMF / WP.rw);
    let li = 0;
    for (let i = 0; i < NS; i++) {
      const z = dep(i); while (li < WL.length - 1 && z >= WL[li].bot) li++;
      const L = WL[li], k = L.k, ma = MA[k === "dol" ? "dol" : (k === "lime" || k === "calc" || k === "tight") ? "lime" : "sand"];
      const res = (k === "sand" || k === "silt" || k === "lime" || k === "dol") && L.phi >= 0.06, phi = L.phi, vsh = L.vsh;
      let sw = 1, hc = 0;
      if (res) { const h = OWC - z; if (h > 0) { const swi = clamp(0.12 + 0.9 * vsh + (0.2 - phi) * 0.8, 0.1, 0.7); sw = swi + (1 - swi) * (1.2 / (h + 1.2)); hc = GOC != null && z < GOC ? 2 : 1; } }
      TR.vsh[i] = vsh; TR.phi[i] = phi; TR.sw[i] = sw; TR.hc[i] = hc;
      const sxo = hc ? 1 - (hc === 2 ? 0.45 : 0.35) * (1 - sw) : 1, rhc = hc === 2 ? 0.22 : 0.75, hi = hc === 2 ? 0.25 : 0.95, vm = Math.max(0, 1 - phi - vsh);
      const cond = (s, rwx) => phi ** WP.m * s ** WP.n / (WP.a * rwx) + vsh * s / RSH;
      if (k === "coal") { RAW.gr[i] = 22; RAW.rhob[i] = 1.35; RAW.nphi[i] = 0.55; RAW.dt[i] = 125; RAW.rt[i] = 350; RAW.rxo[i] = 300; RAW.sp[i] = 0; }
      else {
        const igr = Math.log2(Math.max(vsh, 0) / 0.33 + 1) / 2;
        RAW.gr[i] = (k === "calc" || k === "tight") ? WP.grc * 0.6 : WP.grc + igr * (WP.grs - WP.grc) + (k === "shale" ? L.grj * 1.5 : L.grj * 0.4);
        RAW.rhob[i] = vm * ma.rho + vsh * 2.45 + phi * (sxo * 1.05 + (1 - sxo) * rhc);
        RAW.nphi[i] = phi * (sxo + (1 - sxo) * hi) + vsh * 0.36 + ma.n * vm;
        RAW.dt[i] = vm * ma.dt + vsh * 100 + phi * 189 * (hc === 2 ? 1.12 : 1);
        RAW.rt[i] = clamp(1 / cond(sw, WP.rw), 0.3, 3000); RAW.rxo[i] = clamp(1 / cond(sxo, RMF), 0.3, 3000);
        RAW.sp[i] = SSP * (1 - Math.min(1, vsh)) * (res ? (hc ? 0.85 : 1) : 0.4);
      }
      RAW.cal[i] = BIT + (L.wash || 0) + (res ? -5 : 0);
      const ex = RAW.cal[i] - BIT - 25; if (ex > 0) { const f = clamp(ex / 120, 0, 0.5); RAW.rhob[i] -= f * (RAW.rhob[i] - 1.15); RAW.nphi[i] += f * 0.15; }
    }
    // багажийн ялгах чадвар (см): GR 0.6 м, Rt 1.5 м, Rxo 0.5 м, RHOB 0.4 м, NPHI 0.6 м, DT 0.6 м, SP 2.5 м
    const sg = (m) => m / 2.355 / DZ, lrt = new Float32Array(NS), tmp = new Float32Array(NS);
    gsmooth(RAW.gr, C.gr, sg(0.6)); gsmooth(RAW.sp, C.sp, sg(2.5)); gsmooth(RAW.cal, C.cal, sg(0.3)); gsmooth(RAW.rhob, C.rhob, sg(0.4)); gsmooth(RAW.nphi, C.nphi, sg(0.6)); gsmooth(RAW.dt, C.dt, sg(0.6));
    for (let i = 0; i < NS; i++) lrt[i] = Math.log10(RAW.rt[i]); gsmooth(lrt, tmp, sg(1.5)); for (let i = 0; i < NS; i++) C.rt[i] = 10 ** tmp[i];
    for (let i = 0; i < NS; i++) lrt[i] = Math.log10(RAW.rxo[i]); gsmooth(lrt, tmp, sg(0.5)); for (let i = 0; i < NS; i++) C.rxo[i] = 10 ** tmp[i];
  }

  /* ---- 3D: каротажийн станц, цооногийн зүсэлт ---- */
  const BX = -3, BW = 8, BD = 3, TOP = 4.0, YT = 3.4, YB = 0.25;
  const yOf = (z) => z < D0 ? TOP - 0.05 - z / D0 * (TOP - 0.05 - YT) : YT - (z - D0) / (D1 - D0) * (YT - YB);
  let blk = null;
  function buildBlock() {
    if (blk) kill(blk);
    const ls = [{ y0: 0, y1: YB, kind: "shale" }];
    for (const l of WL) { const y1 = yOf(Math.max(D0, l.top)), y0 = yOf(Math.min(D1, l.bot)); if (y1 - y0 > 0.002) ls.push({ y0: Math.max(YB, y0), y1, kind: LK[l.k], tag: LN[l.k] }); }
    ls.push({ y0: YT, y1: TOP - 0.18, kind: "cap", tag: "Дээд хучаас (1480 м хүртэл, масштабгүй)" }, { y0: TOP - 0.18, y1: TOP, kind: "soil", tag: "Хөрс" });
    blk = earthBlock(X, ls, { w: BW, d: BD, wx: 0, slot: 0.34 }); X.add(blk, BX, 0, 0); shadow(blk);
  }
  const mud = X.cyl(0.21, 0.21, TOP - YB, own(X, "#7c5a3a", { op: 0.32, r: 0.3 }), { seg: 20, open: true }); mud.position.set(BX, YB, 0); mud.renderOrder = 2; X.g.add(mud);
  X.tag(mud, "Цооног Ø216 мм (шавар уусмалтай), хучаасгүй интервал");
  const csg = X.cyl(0.25, 0.25, TOP - YT + 0.02, tubeMat(X, "#94a3b8", 0.5), { seg: 24, open: true }); csg.position.set(BX, YT, 0); csg.renderOrder = 2; X.g.add(csg); X.tag(csg, "Гадаргын обсадын хоолой");
  // амны тоноглол, тулгуур, дугуй
  const wh = new T.Group(); X.add(wh, BX, TOP, 0);
  wh.add(X.cyl(0.34, 0.34, 0.12, "#64748b", { m: 0.7, r: 0.35 })); const wh2 = X.cyl(0.2, 0.2, 0.42, "#ef4444", { m: 0.4, r: 0.45 }); wh2.position.y = 0.12; wh.add(wh2);
  const wh3 = X.cyl(0.28, 0.28, 0.08, "#64748b", { m: 0.7 }); wh3.position.y = 0.54; wh.add(wh3); const lub = X.cyl(0.1, 0.1, 0.5, "#cbd5e1", { m: 0.8, r: 0.25 }); lub.position.y = 0.62; wh.add(lub);
  X.tag(wh, "Цооногийн ам: превентор, кабелийн тосон битүүмжлэл");
  const SH = [BX, TOP + 2.7, 0], SL = [BX + 0.9, TOP + 0.28, 0.0], legM = X.mat("#f59e0b", { m: 0.5, r: 0.45 });
  [[BX - 1.0, TOP, -0.8], [BX + 1.0, TOP, -0.8], [BX, TOP, 1.0]].forEach((p) => { const l = rod(X, 0.045, legM); seg(l, p[0], p[1], p[2], SH[0], SH[1] - 0.15, SH[2]); X.g.add(l); });
  const shv = new T.Mesh(new T.TorusGeometry(0.24, 0.045, 10, 28), X.mat("#334155", { m: 0.7, r: 0.3 })); shv.position.set(SH[0] + 0.24, SH[1], SH[2]); X.g.add(shv); X.tag(shv, "Дээд блок-дугуй (гүний тоолууртай)");
  const shl = new T.Mesh(new T.TorusGeometry(0.2, 0.04, 10, 24), X.mat("#334155", { m: 0.7, r: 0.3 })); shl.position.set(SL[0], SL[1] + 0.2, SL[2]); X.g.add(shl);
  const shlb = X.box(0.08, 0.3, 0.08, "#475569"); shlb.position.set(SL[0], TOP, 0); X.g.add(shlb);
  const tr = truck(X, { c: "#1d4ed8", label: "КАРОТАЖ" }); X.add(tr.g, BX + 3.3, TOP, -0.1); X.tag(tr.g, "Каротажийн станц: лебёдка (7 км кабель), гүний тоолуур, бичлэгийн компьютер");
  const cabM = X.mat("#111827", { r: 0.5 });
  const cab1 = rod(X, 0.014, cabM); seg(cab1, BX + 3.3 - 1.45, TOP + 1.25, 0, SL[0], SL[1] + 0.4, 0); X.g.add(cab1);
  const cab2 = rod(X, 0.014, cabM); seg(cab2, SL[0] - 0.2, SL[1] + 0.2, 0, SH[0] + 0.48, SH[1], 0); X.g.add(cab2);
  const cab3 = rod(X, 0.012, cabM); X.g.add(cab3);
  // багажийн цуваа (масштабгүй): Акустик, нягт (сарвуу+каверномер), нейтрон, эсэргүүцэл, GR
  const tool = new T.Group(); X.g.add(tool);
  const TS = [[0, 0.2, "#65a30d", "Акустик (DT)"], [0.2, 0.42, "#94a3b8", "Литологи-нягт (Cs-137)"], [0.42, 0.58, "#eab308", "Компенсацит нейтрон (Am-Be)"], [0.58, 0.83, "#2563eb", "Индукц/латеролог (Rt, Rxo)"], [0.83, 0.96, "#ea580c", "Гамма (GR)"], [0.96, 1.06, "#1f2937", "Кабелийн толгой"]];
  TS.forEach(([a, b, c, n]) => { const s = X.cyl(0.07, 0.07, b - a, c, { m: 0.6, r: 0.35, seg: 16 }); s.position.y = a; tool.add(s); X.tag(s, n); if (c === "#2563eb") for (let y = a + 0.04; y < b; y += 0.05) { const rg = X.cyl(0.075, 0.075, 0.012, "#e5e7eb", { m: 0.9, seg: 16 }); rg.position.y = y; tool.add(rg); } });
  const nose = new T.Mesh(new T.ConeGeometry(0.07, 0.1, 16), X.mat("#475569", { m: 0.7 })); nose.rotation.x = Math.PI; nose.position.y = -0.05; tool.add(nose);
  const pad = X.box(0.05, 0.16, 0.08, "#0f172a", { m: 0.4 }); pad.position.set(-0.1, 0.24, 0); tool.add(pad);
  const arms = [-1, 1].map((s) => { const a = new T.Group(); a.position.set(0, 0.38, 0); tool.add(a); const b = X.box(0.022, 0.24, 0.022, "#cbd5e1", { m: 0.8 }); b.position.y = -0.24; a.add(b); a.userData.s = s; return a; });
  X.tag(arms[0].children[0], "Каверномерын сарвуу (цооногийн диаметр)");
  // хэрэгслүүд: эх үүсвэрийн сав, калибровкийн блок, монитор
  const src = new T.Group(); X.add(src, 2.6, 0, 1.9); src.add(X.cyl(0.32, 0.36, 0.8, "#facc15", { r: 0.5, m: 0.2 })); const srcl = X.cyl(0.34, 0.34, 0.08, "#1f2937"); srcl.position.y = 0.8; src.add(srcl);
  const trf = X.text("☢ Cs-137 · Am-Be", { w: 0.7, size: 46, color: "#111827" }); trf.position.set(0, 0.45, 0.365); src.add(trf);
  X.tag(src, "Цацраг идэвхт эх үүсвэрийн хамгаалалтын сав (хар тугалга) — дозиметртэй, зай барих");
  const calb = X.box(0.9, 0.5, 0.6, "#cbd5e1", { r: 0.5, m: 0.3 }); X.add(calb, 3.8, 0, 2.0); X.tag(calb, "Калибровкийн блок (хөнгөн цагаан/магни — нягтын жишиг)");
  const mon = X.monitor({ w: 3.4, h: 2.1 }); X.add(mon.g, 4.7, 0, -1.4, -0.3); X.tag(mon.g, "Бичлэгийн дэлгэц: диаграмм ба кросс-плот");
  X.label("Каротажийн станц", [BX + 3.3, TOP + 1.9, 0]); X.label("Блок-дугуй", [SH[0], SH[1] + 0.45, 0]); X.label("Багажийн цуваа", tool);
  const lblD = X.label("", [BX + 0.9, TOP + 3.3, 0.3], { cls: "big" });
  const ov = X.overlay({ title: "Каротажийн диаграмм (товшиж гүн сонгоно)", w: 360, h: 470 });

  /* ---- төлөв ---- */
  let ph = "idle", tz = 0, recTop = NS - 1, cur = 1520, run = 0, calcd = false, mv = 0, drawT = 0, RSHe = RSH, S = null, zones = [];
  ov.cv.addEventListener("pointerdown", (e) => { const r = ov.cv.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * ov.H; if (y < 46) return; cur = clamp(D0 + (y - 46) / (ov.H - 50) * (D1 - D0), D0, D1); drawAll(); X.sync(); });

  function resetRec() { KEYS.forEach((k) => REC[k].fill(NaN)); recTop = NS - 1; calcd = false; IN.vsh.fill(NaN); IN.phi.fill(NaN); IN.sw.fill(NaN); IN.pay.fill(0); IN.gas.fill(0); S = null; zones = []; }
  function recSample(i) {
    const v = +X.p.spd, k = Math.sqrt(v / 9);
    REC.gr[i] = C.gr[i] + R.n(5 * k); REC.sp[i] = C.sp[i] + R.n(0.8); REC.cal[i] = C.cal[i] + R.n(1);
    REC.rt[i] = C.rt[i] * (1 + R.n(0.03)); REC.rxo[i] = C.rxo[i] * (1 + R.n(0.04)); REC.rhob[i] = C.rhob[i] + R.n(0.015); REC.nphi[i] = C.nphi[i] + R.n(0.01 * k); REC.dt[i] = C.dt[i] + R.n(1);
  }
  const vshOf = (gr) => { const I = clamp((gr - +X.p.grc) / (+X.p.grs - +X.p.grc), 0, 1); return X.p.vm === "ter" ? 0.083 * (2 ** (3.7 * I) - 1) : X.p.vm === "lin" ? I : 0.33 * (2 ** (2 * I) - 1); };
  // нэг түвшний тайлал → {vsh, phiD, phiN, phi, sw, gas, bad}
  function interp(i) {
    const gr = REC.gr[i]; if (!Number.isFinite(gr)) return null;
    const ma = MA[X.p.ma], vsh = clamp(vshOf(gr), 0, 1), a = +X.p.a, m = +X.p.m, n = +X.p.n, rw = +X.p.rw;
    const phiD = (ma.rho - REC.rhob[i]) / (ma.rho - 1.0), phiN = REC.nphi[i] - ma.n, pDsh = (ma.rho - 2.45) / (ma.rho - 1), pNsh = 0.36 - ma.n;
    const dc = phiD - vsh * pDsh, nc = phiN - vsh * pNsh, bad = REC.cal[i] - BIT > 40;
    let dd = 0, nd = 0; for (let j = Math.max(0, i - 3); j <= Math.min(NS - 1, i + 3); j++) if (Number.isFinite(REC.rhob[j])) { dd += (ma.rho - REC.rhob[j]) / (ma.rho - 1) - REC.nphi[j] + ma.n; nd++; }
    const coal = REC.rhob[i] < 1.9 && REC.nphi[i] > 0.4, gas = !bad && !coal && nd && dd / nd - vsh * (pDsh - pNsh) > 0.04 && vsh < 0.5;
    let phi = gas ? Math.sqrt((dc * dc + nc * nc) / 2) : (dc + nc) / 2;
    if (bad) phi = (REC.dt[i] - ma.dt) / (189 - ma.dt) - vsh * (100 - ma.dt) / (189 - ma.dt);
    phi = coal ? 0 : clamp(phi, 0, 0.45); const rt = REC.rt[i];
    let sw = 1;
    if (phi > 0.005) { if (X.p.swm === "sim") { const pm = phi ** m, c = vsh / RSHe; sw = (a * rw / (2 * pm)) * (Math.sqrt(c * c + 4 * pm / (a * rw * rt)) - c); } else sw = (a * rw / (phi ** m * rt)) ** (1 / n); }
    return { vsh, phiD, phiN, phi, sw: coal ? 1 : clamp(sw, 0, 1), gas, bad, coal };
  }
  function calc() {
    let nrec = 0; for (let i = 0; i < NS; i++) if (Number.isFinite(REC.gr[i])) nrec++;
    if (nrec < NS * 0.3) { X.note("Эхлээд интервалын дийлэнхийг бичнэ үү (каротаж)", true); return false; }
    const shR = []; for (let i = 0; i < NS; i++) if (Number.isFinite(REC.gr[i]) && vshOf(REC.gr[i]) > 0.8) shR.push(REC.rt[i]); shR.sort((p, q) => p - q); RSHe = shR.length ? shR[shR.length >> 1] : RSH;
    const cv = +X.p.cvsh, cp = +X.p.cphi, cs = +X.p.csw;
    let gross = 0, net = 0, pay = 0, sp = 0, ssw = 0, hpvO = 0, hpvG = 0, pBase = null, gBase = null, tot = 0;
    for (let i = 0; i < NS; i++) {
      const q = interp(i); if (!q) { IN.vsh[i] = IN.phi[i] = IN.sw[i] = NaN; IN.pay[i] = 0; continue; }
      IN.vsh[i] = q.vsh; IN.phi[i] = q.phi; IN.sw[i] = q.sw; IN.gas[i] = q.gas ? 1 : 0; IN.bad[i] = q.bad ? 1 : 0; IN.coal[i] = q.coal ? 1 : 0; tot += DZ;
      const sand = q.vsh < cv, res = sand && q.phi > cp, isPay = res && q.sw < cs; IN.pay[i] = isPay ? 1 : 0;
      if (sand) gross += DZ; if (res) net += DZ;
      if (isPay) { pay += DZ; sp += q.phi * DZ; ssw += q.phi * q.sw * DZ; const h = q.phi * (1 - q.sw) * DZ; if (q.gas) { hpvG += h; gBase = dep(i); } else hpvO += h; pBase = dep(i); }
    }
    S = { gross, net, pay, tot, ng: gross > 0 ? pay / gross : 0, phiP: pay > 0 ? sp / pay : null, swP: sp > 0 ? ssw / sp : null, hpvO, hpvG, hpv: hpvO + hpvG, owc: pBase, goc: gBase };
    calcd = true; X.step(2); X.step(3); X.step(4); X.step(5); summary(); chartMode(); drawAll(); return true;
  }
  function zonation() {
    if (!calcd && !calc()) return;
    const cls = (i) => !Number.isFinite(IN.vsh[i]) ? -1 : IN.coal[i] ? 5 : IN.vsh[i] >= +X.p.cvsh ? 0 : IN.phi[i] <= +X.p.cphi ? 1 : IN.pay[i] ? (IN.gas[i] ? 3 : 2) : 4;
    const CN = ["шавар", "нягт", "тос (pay)", "хий (pay)", "ус", "нүүрс"]; zones = [];
    let s = 0; for (let i = 1; i <= NS; i++) { if (i < NS && cls(i) === cls(s)) continue; if (cls(s) >= 0 && (i - s) * DZ >= 0.8) zones.push([s, i - 1, cls(s)]); s = i; }
    // жижиг завсрыг нэгтгэх
    const mg = []; for (const z of zones) { const p = mg[mg.length - 1]; if (p && p[2] === z[2] && z[0] - p[1] < 12) p[1] = z[1]; else mg.push(z.slice()); }
    zones = mg; X.clearRows();
    for (const [a, b, c] of zones.slice(0, 40)) {
      const av = (arr) => { let s2 = 0, n2 = 0; for (let i = a; i <= b; i++) if (Number.isFinite(arr[i])) { s2 += arr[i]; n2++; } return n2 ? s2 / n2 : NaN; };
      X.row([`${dep(a).toFixed(1)}–${dep(b).toFixed(1)}`, +av(REC.gr).toFixed(0), +av(REC.rt).toFixed(2), +av(REC.rhob).toFixed(3), +av(REC.nphi).toFixed(3), +av(IN.vsh).toFixed(2), +av(IN.phi).toFixed(3), +av(IN.sw).toFixed(2), CN[c]]);
    }
    X.note(`Автомат зончлол: ${zones.length} давхарга ялгав`); X.sync();
  }
  function pick() {
    const i = idx(cur), q = interp(i); if (!q) { X.note("Курсорын гүнд бичлэг алга", true); return; }
    const pay = q.vsh < +X.p.cvsh && q.phi > +X.p.cphi && q.sw < +X.p.csw;
    X.row([+cur.toFixed(1), +REC.gr[i].toFixed(0), +REC.rt[i].toFixed(2), +REC.rhob[i].toFixed(3), +REC.nphi[i].toFixed(3), +q.vsh.toFixed(2), +q.phi.toFixed(3), +q.sw.toFixed(2), pay ? (q.gas ? "хий ✓" : "тос ✓") : "—"]);
    X.step(2);
  }
  function summary() {
    if (!S) { X.result(ph === "idle" && recTop === NS - 1 ? null : `Бичигдсэн: ${(((NS - 1 - recTop) * DZ)).toFixed(1)} м / ${(D1 - D0)} м. Бүрэн бичлэгийн дараа «Тайлал хийх».`); return; }
    const stoO = 1e6 * S.hpvO / 1.2, parts = [`Брутто (V<sub>sh</sub> &lt; ${X.p.cvsh}): <b>${S.gross.toFixed(1)} м</b>, нетто коллектор: ${S.net.toFixed(1)} м, <b>net pay = ${S.pay.toFixed(1)} м</b>, N/G = ${(S.ng * 100).toFixed(0)} %; pay-ийн дундаж φ = ${S.phiP != null ? S.phiP.toFixed(3) : "—"}, S<sub>w</sub> = ${S.swP != null ? S.swP.toFixed(2) : "—"}.`,
      `HPV = Σφ(1−S<sub>w</sub>)h = <b>${S.hpv.toFixed(2)} м</b> (тос ${S.hpvO.toFixed(2)}, хий ${S.hpvG.toFixed(2)}); жишээ: A = 1 км², B<sub>o</sub> = 1.2 үед STOIIP = A·HPV/B<sub>o</sub> ≈ <b>${(stoO / 1000).toFixed(0)} мян.м³</b>.`];
    const tc = [GOC != null ? `ГТК ${GOC.toFixed(1)} м` : null, `ТУК ${OWC.toFixed(1)} м`].filter(Boolean).join(", ");
    parts.push(`Тайлалаар: ${S.goc != null ? `хийн доод хил ≈ ${S.goc.toFixed(1)} м, ` : ""}pay-ийн доод хил ≈ ${S.owc != null ? S.owc.toFixed(1) + " м" : "—"}. Нуугдмал загвар: ${tc}.`);
    if (X.p.ma !== WP.ma) parts.push(`⚠️ Сонгосон матриц (${MA[X.p.ma].nm}) нь кросс-плотын цэгүүдтэй зөрж байна — φ<sub>D</sub>, φ<sub>N</sub> хоёр зөрнө.`);
    if (Math.abs(+X.p.rw - WP.rw) / WP.rw > 0.25) parts.push("💡 Усан үеийн R<sub>wa</sub> = φ<sup>m</sup>·R<sub>t</sub>/a (эсвэл Пикеттийн усны шугам) R<sub>w</sub>-ээс ялгаатай байна — R<sub>w</sub>-г засна уу.");
    X.result(parts.join("<br>"));
  }

  /* ---- зурах ---- */
  const TK = { t1: [0, 92], dc: [92, 128], t2: [128, 212], t3: [212, 292], t4: [292, 360] };
  function drawTracks(c, W, H) {
    const y0 = 46, hh = H - 50, py = (z) => y0 + (z - D0) / (D1 - D0) * hh, sx = W / 360;
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); c.save(); c.scale(sx, 1);
    const curve = (arr, x0, x1, a, b, col, o = {}) => { c.strokeStyle = col; c.lineWidth = o.w || 1.2; c.setLineDash(o.dash || []); c.beginPath(); let pen = false; const f = o.log ? (v) => (lg(v) - lg(a)) / (lg(b) - lg(a)) : (v) => (v - a) / (b - a);
      for (let i = 0; i < NS; i++) { const v = arr[i]; if (!Number.isFinite(v)) { pen = false; continue; } const x = x0 + clamp(f(v), -0.02, 1.02) * (x1 - x0), y = py(dep(i)); if (pen) c.lineTo(x, y); else { c.moveTo(x, y); pen = true; } } c.stroke(); c.setLineDash([]); };
    // сүлжээ
    for (const k in TK) { const [a, b] = TK[k]; c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(a + 0.5, y0, b - a - 1, hh); }
    for (let z = D0; z <= D1; z += 10) { const y = py(z); c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(0, y); c.lineTo(360, y); c.stroke(); txt(c, String(z), 110, y, { f: F(10, 700), a: "center", c: "#475569" }); }
    for (const v of [2, 20, 200]) { const x = TK.t2[0] + (lg(v) - lg(0.2)) / 4 * 84; c.strokeStyle = "#f1f5f9"; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + hh); c.stroke(); }
    // T3 хийн кроссовер
    if (true) { const [a, b] = TK.t3; for (let i = 0; i < NS; i++) { const rb = REC.rhob[i], nn = REC.nphi[i]; if (!Number.isFinite(rb)) continue; const xd = a + (rb - 1.95) / 1.0 * (b - a), xn = a + (0.45 - nn) / 0.6 * (b - a); if (xn > xd + 1) { c.fillStyle = "rgba(250,204,21,.75)"; c.fillRect(xd, py(dep(i)) - 0.6, xn - xd, 1.4); } } }
    // T4 тайлал
    if (calcd) { const [a, b] = TK.t4; for (let i = 0; i < NS; i++) { const v = IN.vsh[i]; if (!Number.isFinite(v)) continue; const y = py(dep(i)) - 0.6; c.fillStyle = "rgba(100,116,139,.55)"; c.fillRect(a, y, v * (b - a - 10), 1.4); if (IN.pay[i]) { c.fillStyle = IN.gas[i] ? "#ef4444" : "#16a34a"; c.fillRect(b - 9, y, 8, 1.4); } }
      curve(IN.phi, a, b - 10, 0, 0.4, "#2563eb"); curve(IN.sw, a, b - 10, 0, 1, "#0f766e", { dash: [3, 2] }); }
    curve(REC.cal, TK.t1[0], TK.t1[1], 150, 350, "#0f172a", { dash: [2, 2], w: 1 }); curve(REC.sp, TK.t1[0], TK.t1[1], -80, 20, "#dc2626", { dash: [5, 3] }); curve(REC.gr, TK.t1[0], TK.t1[1], 0, 150, "#16a34a", { w: 1.4 });
    curve(REC.rxo, TK.t2[0], TK.t2[1], 0.2, 2000, "#2563eb", { log: true, dash: [4, 3] }); curve(REC.rt, TK.t2[0], TK.t2[1], 0.2, 2000, "#dc2626", { log: true, w: 1.5 });
    curve(REC.nphi, TK.t3[0], TK.t3[1], 0.45, -0.15, "#2563eb", { dash: [4, 3] }); curve(REC.rhob, TK.t3[0], TK.t3[1], 1.95, 2.95, "#dc2626", { w: 1.4 });
    // толгой
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 360, y0 - 1);
    const hd = (x, l1, l2, l3, col) => { txt(c, l1, x, 9, { f: F(9.5, 800), c: col[0], a: "center" }); txt(c, l2, x, 21, { f: F(9.5, 800), c: col[1], a: "center" }); if (l3) txt(c, l3, x, 33, { f: F(9.5, 800), c: col[2], a: "center" }); };
    hd(46, "GR 0–150 API", "SP −80…20 мВ", "CAL 150–350 мм", ["#16a34a", "#dc2626", "#0f172a"]); hd(110, "Гүн", "м", "", ["#334155", "#64748b"]);
    hd(170, "Rt 0.2–2000", "Rxo (тасархай)", "Ом·м, лог", ["#dc2626", "#2563eb", "#64748b"]); hd(252, "RHOB 1.95–2.95", "NPHI 0.45…−0.15", "■ кроссовер", ["#dc2626", "#2563eb", "#ca8a04"]);
    hd(326, "Vsh ▒ φ (0–0.4)", "Sw (0–1) ┆", "■ pay", ["#475569", "#2563eb", "#16a34a"]);
    // курсор, багаж
    const yc = py(cur); c.strokeStyle = "#e11d48"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, yc); c.lineTo(360, yc); c.stroke(); txt(c, cur.toFixed(1), 110, yc - 7, { f: F(10, 800), a: "center", c: "#e11d48", halo: "#fff", hw: 3 });
    if (tz >= D0 && tz <= D1) { const yt = py(tz); c.fillStyle = "#f59e0b"; c.beginPath(); c.moveTo(92, yt); c.lineTo(99, yt - 5); c.lineTo(99, yt + 5); c.fill(); }
    c.restore();
  }
  function drawAll() {
    drawTracks(ov.ctx, ov.W, ov.H);
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    c.drawImage(ov.cv, 8, 8, Math.round((H - 16) * ov.W / ov.H), H - 16);
    const x0 = Math.round((H - 16) * ov.W / ov.H) + 24, w = W - x0 - 10, ma = MA[X.p.ma], pts = [];
    for (let i = 0; i < NS; i += 4) if (Number.isFinite(REC.rhob[i])) pts.push([REC.nphi[i], REC.rhob[i]]);
    const LN2 = (k) => [0, 0.4].map((p) => [p * (1 - MA[k].n) + MA[k].n, MA[k].rho - (MA[k].rho - 1) * p]);
    gplot(c, x0, 8, w, H * 0.62, [{ pts: LN2("sand"), c: "#facc15", w: 2 }, { pts: LN2("lime"), c: "#60a5fa", w: 2 }, { pts: LN2("dol"), c: "#c084fc", w: 2 }, { pts, c: "#34d399", line: false, dots: 2.2 }],
      { dark: true, fs: 15, xr: [-0.05, 0.45], yr: [1.9, 2.95], revy: true, xl: "NPHI (шохойн чулууны нэгж)", yl: "RHOB, г/см³" });
    legend(c, [["элсэн", "#facc15"], ["шохой", "#60a5fa"], ["доломит", "#c084fc"]], x0 + 70, H * 0.62 + 2, { fs: 13, c: "#cbd5e1" });
    const q = interp(idx(cur)), L2 = [`Курсор ${cur.toFixed(1)} м`, q ? `Vsh ${q.vsh.toFixed(2)}  φ ${q.phi.toFixed(3)}  Sw ${q.sw.toFixed(2)}` : "бичлэг алга", S ? `Net pay ${S.pay.toFixed(1)} м · HPV ${S.hpv.toFixed(2)} м` : ph === "log" ? `Бичиж байна… ${tz.toFixed(1)} м` : "—"];
    L2.forEach((s, i) => txt(c, s, x0 + 6, H * 0.7 + 30 + i * 46, { f: F(28, 800), c: i ? "#e2e8f0" : "#fde047" }));
    mon.refresh();
  }
  function chartMode() {
    if (X.p.cv === "pk") {
      const a = +X.p.a, m = +X.p.m, n = +X.p.n, rw = +X.p.rw, ln = (sw) => { const o = []; for (let p = -1.5; p <= -0.4; p += 0.05) o.push([+p.toFixed(3), +(lg(a * rw) - m * p - n * lg(sw)).toFixed(3)]); return o; };
      X.chartCfg({ x: "lg φe", y: "lg Rt", type: "scatter", series: [{ n: "өгөгдөл", c: "#16a34a" }, { n: "Sw = 1 (усны шугам)", c: "#2563eb" }, { n: "Sw = 0.5", c: "#f59e0b" }, { n: "Sw = 0.25", c: "#dc2626" }, { n: "курсор", c: "#e11d48" }], xr: [-1.5, -0.4], yr: [-1, 3], lines: [] });
      X.plotSet(1, ln(1)); X.plotSet(2, ln(0.5)); X.plotSet(3, ln(0.25));
      const pts = []; if (calcd) for (let i = 0; i < NS; i += 3) if (IN.phi[i] > 0.03 && IN.vsh[i] < +X.p.cvsh) pts.push([+lg(IN.phi[i]).toFixed(3), +lg(REC.rt[i]).toFixed(3)]);
      X.plotSet(0, pts); const q = interp(idx(cur)); if (q && q.phi > 0.03) X.plotSet(4, [[+lg(q.phi).toFixed(3), +lg(REC.rt[idx(cur)]).toFixed(3)]]);
    } else {
      const LN2 = (k) => { const o = []; for (let p = 0; p <= 0.4001; p += 0.025) o.push([+(p * (1 - MA[k].n) + MA[k].n).toFixed(3), +(MA[k].rho - (MA[k].rho - 1) * p).toFixed(3)]); return o; };
      X.chartCfg({ x: "NPHI, v/v (шохойн чулууны нэгж)", y: "RHOB, г/см³", type: "scatter", series: [{ n: "өгөгдөл", c: "#16a34a" }, { n: "элсэн чулуу", c: "#ca8a04" }, { n: "шохойн чулуу", c: "#2563eb" }, { n: "доломит", c: "#7c3aed" }, { n: "курсор", c: "#e11d48" }], xr: [-0.05, 0.45], yr: [1.9, 2.95], lines: [] });
      X.plotSet(1, LN2("sand")); X.plotSet(2, LN2("lime")); X.plotSet(3, LN2("dol"));
      const pts = []; for (let i = 0; i < NS; i += 3) if (Number.isFinite(REC.rhob[i])) pts.push([+REC.nphi[i].toFixed(3), +REC.rhob[i].toFixed(3)]); X.plotSet(0, pts);
      const i = idx(cur); if (Number.isFinite(REC.rhob[i])) X.plotSet(4, [[+REC.nphi[i].toFixed(3), +REC.rhob[i].toFixed(3)]]);
    }
  }
  function placeTool() {
    const y = yOf(tz) - 0.5; tool.position.set(BX, Math.min(y, TOP + 0.35), 0);
    seg(cab3, SH[0], SH[1], 0, BX, tool.position.y + 1.06, 0);
    const i = idx(tz), cal = ph === "log" || (tz >= D0 && tz <= D1) ? C.cal[i] : BIT - 30, ang = clamp((cal - 150) / 200, 0, 1) * 0.9 + 0.05;
    arms.forEach((a) => (a.rotation.z = a.userData.s * (tz > 5 ? ang : 0.02)));
    tr.drum.rotation.z = -tz / 25;
  }
  function startRun() {
    if (ph === "log" || ph === "down") { ph = ph === "log" ? "pause" : ph; X.act("run", { on: false, n: "Үргэлжлүүлэх" }); return; }
    if (ph === "pause") { ph = "log"; X.act("run", { on: true, n: "Түр зогсоох" }); return; }
    run++; R.seed(hseed("logrun:" + X.p.well) + run * 7919); resetRec(); X.clearRows(); ph = "down"; X.act("run", { on: true, n: "Түр зогсоох" }); X.note("Багажийг ёроол (1600 м) хүртэл буулгаж байна…");
  }

  const I = {
    title: "Цооногийн геофизикийн судалгааны тайлал: шаварлаг, сүвэрхэг, усны ханалт, үр ашигт зузаан",
    goal: "Цооногт каротажийн багаж буулгаж <b>GR, SP, каверномер, эсэргүүцэл (гүн/бага), нягт RHOB, нейтрон NPHI, акустик DT</b> муруй бичиж, давхаргыг ялган <b>V<sub>sh</sub>, φ, S<sub>w</sub></b>-г тооцоолж, cut-off утгаар <b>цэвэр бүтээмжит зузаан (net pay)</b> болон нүүрсустөрөгчийн багтаамжийг тодорхойлох; хий–тос–усны контактыг олох.",
    kit: ["Каротажийн станц (лебёдка, кабель, гүний тоолуур)", "Багажийн холбоос: гамма, индукц/латеролог, литологи-нягт, компенсацит нейтрон, акустик, каверномер", "Калибровкийн блок", "Тайлалын программ", "Кросс-плот диаграмм"],
    theory: "<p><b>Шаварлаг.</b> I<sub>GR</sub> = (GR − GR<sub>cl</sub>)/(GR<sub>sh</sub> − GR<sub>cl</sub>); Ларионов (хуучин чулуулаг): <b>V<sub>sh</sub> = 0.33·(2<sup>2·I<sub>GR</sub></sup> − 1)</b>; Терциерийн чулуулаг: V<sub>sh</sub> = 0.083·(2<sup>3.7·I<sub>GR</sub></sup> − 1).</p>" +
      "<p><b>Сүвэрхэг.</b> Нягтын: <b>φ<sub>D</sub> = (ρ<sub>ma</sub> − ρ<sub>b</sub>)/(ρ<sub>ma</sub> − ρ<sub>f</sub>)</b> (ρ<sub>ma</sub>: элсэн чулуу 2.65, шохойн чулуу 2.71, доломит 2.87 г/см³; ρ<sub>f</sub> 1.0–1.1). Шаврын засвар: φ<sub>e</sub> = φ<sub>D</sub> − V<sub>sh</sub>·φ<sub>Dsh</sub>. Нейтрон–нягт: шингэнтэй үед φ = (φ<sub>D</sub> + φ<sub>N</sub>)/2; хийтэй (кроссовер, φ<sub>N</sub> &lt; φ<sub>D</sub>) үед <b>φ = √((φ<sub>D</sub>² + φ<sub>N</sub>²)/2)</b>. Акустик (Уайли): φ<sub>S</sub> = (Δt − Δt<sub>ma</sub>)/(Δt<sub>f</sub> − Δt<sub>ma</sub>) — угаагдсан (каверномер их) хэсэгт нягтын оронд.</p>" +
      "<p><b>Усны ханалт.</b> Арчи: <b>S<sub>w</sub> = [a·R<sub>w</sub>/(φ<sup>m</sup>·R<sub>t</sub>)]<sup>1/n</sup></b>; шаварлаг элсэнд Симанду: S<sub>w</sub> = (a·R<sub>w</sub>/2φ<sup>m</sup>)·[√((V<sub>sh</sub>/R<sub>sh</sub>)² + 4φ<sup>m</sup>/(a·R<sub>w</sub>·R<sub>t</sub>)) − V<sub>sh</sub>/R<sub>sh</sub>]. R<sub>w</sub>-г усан үеэс: R<sub>wa</sub> = φ<sup>m</sup>·R<sub>t</sub>/a, эсвэл SP-ээс: <b>SSP = −K·lg(R<sub>mf</sub>/R<sub>we</sub>)</b>, K = 61 + 0.133·T(°F). Угаагдсан бүсийн S<sub>xo</sub>-г R<sub>xo</sub>-оос — S<sub>xo</sub> − S<sub>w</sub> нь хөдөлгөөнт нүүрсустөрөгч. Пикеттийн график: lg R<sub>t</sub> = lg(a·R<sub>w</sub>) − m·lg φ − n·lg S<sub>w</sub> — усны шугамын налуу −m.</p>" +
      "<p><b>Cut-off ба нөөц.</b> V<sub>sh</sub> &lt; 0.4, φ &gt; 0.08–0.10, S<sub>w</sub> &lt; 0.6 → net pay. <b>HPV = Σ φ·(1 − S<sub>w</sub>)·h</b>; STOIIP = 7758·A·HPV/B<sub>o</sub> (талбайн нэгж) эсвэл SI-д <b>A·HPV/B<sub>o</sub></b>. Ганц муруй хангалтгүй: GR элс/шаврыг, сүвэрхгийн муруй нягт/сүвэрхгийг, эсэргүүцэл ус/нүүрсустөрөгчийг ялгана; хий нь нейтрон–нягтын кроссовероор илэрнэ; ТУК — сүвэрхэг тогтмол байхад R<sub>t</sub> огцом буурах түвшин.</p>",
    safety: "Нягт, нейтроны багаж цацраг идэвхт эх үүсвэртэй (Cs-137, Am-Be) — зай барих, хамгаалалтын сав, дозиметр; кабелийн татлагын шугамд зогсохгүй; цооногийн амны даралтын хяналт.",
    steps: ["Багажийг ёроолд буулгаж калибровкийг шалгана", "Дээш татаж бичлэг хийнэ", "GR-ээр цэвэр ба шаварлаг шугамыг сонгож Vsh-г тооцоолно", "Нягт-нейтроноор φ, литологийг тодорхойлж хийн нөлөөг (crossover) тэмдэглэнэ", "Усан үеэс Rw-г (Rwa эсвэл SP) олж Sw-г тооцоолно", "Cut-off тавьж net pay, HPV-ийг нийлбэрчилнэ"],
    params: [
      { k: "well", n: "Цооног / коллектор", opts: [["tams", "Тамсагийн элсэн чулуун коллектор (тос+ус)"], ["gas", "Хийн малгайтай давхарга"], ["shaly", "Шаварлаг элс"], ["carb", "Карбонат"]], v: "tams" },
      { k: "grc", n: "GR цэвэр (GRcl)", u: "API", min: 10, max: 60, step: 1, v: 25 },
      { k: "grs", n: "GR шавар (GRsh)", u: "API", min: 80, max: 160, step: 1, v: 120 },
      { k: "vm", n: "Vsh томьёо", opts: [["old", "Ларионов (хуучин чулуулаг)"], ["ter", "Ларионов (Терциер)"], ["lin", "Шугаман IGR"]], v: "old" },
      { k: "ma", n: "Матриц", opts: [["sand", "Элсэн чулуу (2.65)"], ["lime", "Шохойн чулуу (2.71)"], ["dol", "Доломит (2.87)"]], v: "sand" },
      { k: "rw", n: "Rw", u: "Ом·м", min: 0.02, max: 1, step: 0.005, v: 0.12 },
      { k: "a", n: "a (тортуозын коэф.)", u: "", min: 0.6, max: 1, step: 0.01, v: 0.81 },
      { k: "m", n: "m (цементжилт)", u: "", min: 1.6, max: 2.4, step: 0.05, v: 2 },
      { k: "n", n: "n (ханалтын илтгэгч)", u: "", min: 1.6, max: 2.6, step: 0.05, v: 2 },
      { k: "swm", n: "Sw загвар", opts: [["arch", "Арчи"], ["sim", "Симанду (шаварлаг)"]], v: "arch" },
      { k: "cvsh", n: "Cut-off Vsh", u: "", min: 0.2, max: 0.6, step: 0.01, v: 0.4 },
      { k: "cphi", n: "Cut-off φ", u: "", min: 0.04, max: 0.15, step: 0.005, v: 0.09 },
      { k: "csw", n: "Cut-off Sw", u: "", min: 0.4, max: 0.7, step: 0.01, v: 0.6 },
      { k: "spd", n: "Бичлэгийн хурд", u: "м/мин", min: 5, max: 20, step: 1, v: 9 },
      { k: "cv", n: "График", opts: [["nd", "Нейтрон–нягтын кросс-плот"], ["pk", "Пикеттийн график"]], v: "nd" },
    ],
    actions: [{ k: "run", n: "Каротаж бичих", pri: true, icon: "play" }, { k: "up", n: "Курсор ▲", hold: true }, { k: "dn", n: "Курсор ▼", hold: true }, { k: "pick", n: "Курсорын утга бүртгэх", icon: "pen" }, { k: "calc", n: "Тайлал хийх" }, { k: "xp", n: "Кросс-плот / Пикетт" }, { k: "zone", n: "Автомат зончлол" }],
    chart: { x: "NPHI, v/v (шохойн чулууны нэгж)", y: "RHOB, г/см³", type: "scatter", series: [{ n: "өгөгдөл", c: "#16a34a" }, { n: "элсэн чулуу", c: "#ca8a04" }, { n: "шохойн чулуу", c: "#2563eb" }, { n: "доломит", c: "#7c3aed" }, { n: "курсор", c: "#e11d48" }], xr: [-0.05, 0.45], yr: [1.9, 2.95] },
    cols: ["Гүн, м", "GR", "Rt", "RHOB", "NPHI", "Vsh", "φ", "Sw", "Pay"],
    view: { pos: [1.8, 7.0, 12.8], target: [-2.0, 2.6, 0] },
    reset() { ph = "idle"; tz = 0; mv = 0; run = 0; build(); buildBlock(); resetRec(); X.act("run", { on: false, n: "Каротаж бичих" }); placeTool(); chartMode(); drawAll(); summary(); },
    onParam(k) {
      if (k === "well") { ph = "idle"; tz = 0; build(); buildBlock(); resetRec(); X.clearRows(); X.act("run", { on: false, n: "Каротаж бичих" }); placeTool(); chartMode(); drawAll(); summary(); return; }
      if (k === "spd") return;
      if (calcd && k !== "cv") calc(); else { chartMode(); drawAll(); }
    },
    onAction(k, down) {
      if (k === "up" || k === "dn") { mv = down === false ? 0 : (k === "up" ? -1 : 1); if (down === undefined) { cur = clamp(cur + (k === "up" ? -0.5 : 0.5), D0, D1); mv = 0; drawAll(); } return; }
      if (k === "run") startRun();
      else if (k === "pick") pick();
      else if (k === "calc") calc();
      else if (k === "xp") { X.setParam("cv", X.p.cv === "nd" ? "pk" : "nd"); chartMode(); }
      else if (k === "zone") zonation();
    },
    tick(dt) {
      if (ph === "down") { tz += dt * 420; if (tz >= D1 + 1) { tz = D1 + 1; ph = "log"; X.step(0); X.note("Ёроолд хүрлээ: калибровк хэвийн — дээш татаж бичлэг эхэллээ"); } }
      else if (ph === "log") { tz -= dt * (+X.p.spd) / 9 * 5; while (recTop >= 0 && dep(recTop) >= tz) { recSample(recTop); recTop--; } if (tz <= D0 - 1) { ph = "up"; X.step(1); X.note("Интервал бичигдлээ — «Тайлал хийх» дарна уу"); summary(); chartMode(); } }
      else if (ph === "up") { tz -= dt * 420; if (tz <= 0) { tz = 0; ph = "idle"; X.act("run", { on: false, n: "Дахин бичих" }); } }
      if (mv) { cur = clamp(cur + mv * dt * 8, D0, D1); }
      placeTool();
      drawT += dt; if (drawT > (ph === "log" ? 0.25 : 0.15) && (ph !== "idle" || mv)) { drawT = 0; drawAll(); if (ph === "log") chartMode(); else if (mv && Math.random() < 0.5) chartMode(); }
      setL(lblD, ph === "idle" ? "" : `${ph === "log" ? "Бичлэг" : ph === "pause" ? "Зогссон" : ph === "down" ? "Буулгаж байна" : "Татаж байна"} · ${tz.toFixed(1)} м · ${(+X.p.spd)} м/мин`);
    },
    read() {
      const i = idx(cur), has = Number.isFinite(REC.gr[i]), q = interp(i), fl = !q ? "—" : q.coal ? "нүүрс (RHOB < 1.9)" : q.vsh >= +X.p.cvsh ? "шавар" : q.phi <= +X.p.cphi ? "нягт" : q.sw < +X.p.csw ? (q.gas ? "ХИЙ (кроссовер)" : "ТОС") : "ус";
      const rows = [["Курсорын гүн", cur.toFixed(1), "м"], ["GR", has ? REC.gr[i].toFixed(0) : "—", "API"], ["Rt / Rxo", has ? `${REC.rt[i].toFixed(2)} / ${REC.rxo[i].toFixed(2)}` : "—", "Ом·м"], ["RHOB / NPHI", has ? `${REC.rhob[i].toFixed(3)} / ${REC.nphi[i].toFixed(3)}` : "—"], ["CAL / DT", has ? `${REC.cal[i].toFixed(0)} мм / ${REC.dt[i].toFixed(0)} мкс/фт` : "—"],
        ["Vsh", q ? q.vsh.toFixed(2) : "—"], ["φD / φN", q ? `${q.phiD.toFixed(3)} / ${q.phiN.toFixed(3)}` : "—"], ["φe", q ? q.phi.toFixed(3) : "—", q?.bad ? "акустикаар (угаагдал)" : ""], ["Sw", q ? q.sw.toFixed(2) : "—"], ["Rwa = φᵐRt/a", q && q.phi > 0.05 ? (q.phi ** +X.p.m * REC.rt[i] / +X.p.a).toFixed(3) : "—", "Ом·м"], ["Шингэн", fl]];
      if (S) rows.push(["Брутто / нетто pay", `${S.gross.toFixed(1)} / ${S.pay.toFixed(1)}`, "м"], ["N/G", (S.ng * 100).toFixed(0), "%"], ["φ̄ / S̄w (pay)", S.phiP != null ? `${S.phiP.toFixed(3)} / ${S.swP.toFixed(2)}` : "—"], ["HPV", S.hpv.toFixed(2), "м"]);
      return rows;
    },
    busy: () => ph === "log" || ph === "down" || ph === "up",
    snap: () => ({ ph, tz, recTop, cur, run, calcd }),
    load(s) {
      if (!s) return; cur = s.cur ?? cur;
      if (s.run && (s.run !== run || s.recTop < recTop)) { if (s.run !== run) { run = s.run; R.seed(hseed("logrun:" + X.p.well) + run * 7919); resetRec(); } while (recTop > s.recTop && recTop >= 0) { recSample(recTop); recTop--; } }
      ph = s.ph || ph; tz = s.tz ?? tz; if (s.calcd && !calcd) calc(); placeTool(); chartMode(); drawAll(); summary();
    },
  };
  return I;
};


/* ---------- Бесселийн функц (A&S 9.8, масштабтай), Стефестийн урвуу, E1 ---------- */
const pol = (t, c) => { let s = 0; for (let i = c.length - 1; i >= 0; i--) s = s * t + c[i]; return s; };
function bI0s(x) { if (x <= 3.75) { const t = (x / 3.75) ** 2; return pol(t, [1, 3.5156229, 3.0899424, 1.2067492, 0.2659732, 0.0360768, 0.0045813]) * Math.exp(-x); } return pol(3.75 / x, [0.39894228, 0.01328592, 0.00225319, -0.00157565, 0.00916281, -0.02057706, 0.02635537, -0.01647633, 0.00392377]) / Math.sqrt(x); }
function bI1s(x) { if (x <= 3.75) { const t = (x / 3.75) ** 2; return x * pol(t, [0.5, 0.87890594, 0.51498869, 0.15084934, 0.02658733, 0.00301532, 0.00032411]) * Math.exp(-x); } return pol(3.75 / x, [0.39894228, -0.03988024, -0.00362018, 0.00163801, -0.01031555, 0.02282967, -0.02895312, 0.01787654, -0.00420059]) / Math.sqrt(x); }
function bK0s(x) { if (x <= 2) { const t = (x / 2) ** 2; return (-Math.log(x / 2) * bI0s(x) * Math.exp(x) + pol(t, [-0.57721566, 0.4227842, 0.23069756, 0.0348859, 0.00262698, 0.0001075, 0.0000074])) * Math.exp(x); } return pol(2 / x, [1.25331414, -0.07832358, 0.02189568, -0.01062446, 0.00587872, -0.0025154, 0.00053208]) / Math.sqrt(x); }
function bK1s(x) { if (x <= 2) { const t = (x / 2) ** 2; return (Math.log(x / 2) * bI1s(x) * Math.exp(x) + pol(t, [1, 0.15443144, -0.67278579, -0.18156897, -0.01919402, -0.00110404, -0.00004686]) / x) * Math.exp(x); } return pol(2 / x, [1.25331414, 0.23498619, -0.0365562, 0.01504268, -0.00780353, 0.00325614, -0.00068245]) / Math.sqrt(x); }
const STV = (() => { const N = 12, h = N / 2, V = []; const f = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  for (let i = 1; i <= N; i++) { let s = 0; for (let k = Math.floor((i + 1) / 2); k <= Math.min(i, h); k++) s += k ** h * f(2 * k) / (f(h - k) * f(k) * f(k - 1) * f(i - k) * f(2 * k - i)); V.push((((i + h) % 2) ? -1 : 1) * s); } return V; })();
function stehfest(Fs, t) { const a = Math.LN2 / t; let s = 0; for (let i = 0; i < 12; i++) s += STV[i] * Fs(a * (i + 1)); return s * a; }
function E1(x) { if (x <= 0) return 30; if (x > 50) return 0; if (x <= 1) return -0.5772157 - Math.log(x) + x - x * x / 4 + x ** 3 / 18 - x ** 4 / 96 + x ** 5 / 600; return Math.exp(-x) / x * (x * x + 2.334733 * x + 0.250621) / (x * x + 3.330657 * x + 1.681534); }
// босоо фонтаны арматур (christmas tree): {g, wing (гаргалгааны цэг, локал), top, gauge}
function xtree(X, o = {}) {
  const g = new T.Group(), red = o.c || "#dc2626", steel = X.mat("#94a3b8", { m: 0.8, r: 0.3 });
  g.add(X.cyl(0.34, 0.36, 0.14, steel)); const hs = X.cyl(0.22, 0.22, 0.3, "#64748b", { m: 0.7 }); hs.position.y = 0.14; g.add(hs);
  const fl = (y) => { const f = X.cyl(0.2, 0.2, 0.05, steel); f.position.y = y; g.add(f); };
  const vb = (y, n) => { const b = X.rbox(0.26, 0.24, 0.26, 0.03, red, { r: 0.45, m: 0.3 }); b.position.y = y; g.add(b); const hw = new T.Mesh(new T.TorusGeometry(0.13, 0.018, 8, 20), X.mat("#111827", { m: 0.5 })); hw.position.set(0, y + 0.12, 0.2); g.add(hw); X.tag(b, n); };
  fl(0.44); vb(0.49, "Доод мастер хаалт"); fl(0.73); vb(0.78, "Дээд мастер хаалт"); fl(1.02);
  const cr = X.box(0.3, 0.26, 0.3, "#475569", { m: 0.6 }); cr.position.y = 1.07; g.add(cr); X.tag(cr, "Загалмай (cross)");
  const wing = X.cyl(0.07, 0.07, 0.55, steel); wing.rotation.z = -Math.PI / 2; wing.position.set(0.15, 1.2, 0); g.add(wing);
  const wv = X.rbox(0.2, 0.2, 0.2, 0.03, red, { r: 0.45 }); wv.position.set(0.45, 1.1, 0); g.add(wv); X.tag(wv, "Хажуугийн (wing) хаалт");
  fl(1.33); vb(1.38, "Свабын хаалт"); const cap = X.cyl(0.16, 0.16, 0.1, steel); cap.position.y = 1.62; g.add(cap);
  return { g, wing: [0.72, 1.2, 0], top: 1.72 };
}

/* ======================= 6. ДАРАЛТ СЭРГЭЭХ (KVD) ======================= */
PE.welltest = (X) => {
  const RW = 0.1, BO = 1.2, PI0 = 25, R = mkRng(1);
  const CS = { low: 0.05, med: 0.25, high: 1.0 }, CN = { low: "бага", med: "дунд", high: "их" };
  let HS = 1, TR = null; // жинхэнэ (нуугдмал) давхарга
  function truth() {
    if (X.p.hide) { const r = mkRng(hseed("wt-hide") + HS); const b = ["inf", "fault", "closed"][Math.floor(r.u() * 3)];
      return { k: +(10 ** r.r(0.7, 2.4)).toFixed(1), s: +r.r(-2, 12).toFixed(1), bnd: b, dist: Math.round(r.r(70, 260)), C: CS[X.p.C], pi: +r.r(21, 28).toFixed(2), h: +X.p.h, phi: +X.p.phi, mu: +X.p.mu, ct: +X.p.ct, q: +X.p.q }; }
    return { k: +X.p.k, s: +X.p.skin, bnd: X.p.bnd, dist: +X.p.dist, C: CS[X.p.C], pi: PI0, h: +X.p.h, phi: +X.p.phi, mu: +X.p.mu, ct: +X.p.ct, q: +X.p.q };
  }
  // талбайн нэгж рүү: ft, STB/d, psi⁻¹, bbl/psi
  const fu = (t) => ({ hf: t.h * 3.2808, qs: t.q * 6.2898, ctp: t.ct / 145.038, rwf: RW * 3.2808, Cb: t.C * 6.2898 / 145.038 });
  let U = null, CD = 1, TD1 = 1, PD1 = 1, rD = 1, qlim = false;
  function prep() {
    TR = truth(); U = fu(TR);
    CD = 0.8936 * U.Cb / (TR.phi * U.ctp * U.hf * U.rwf ** 2);
    TD1 = 0.0002637 * TR.k / (TR.phi * TR.mu * U.ctp * U.rwf ** 2); // tD 1 цагт
    PD1 = 141.2 * U.qs * BO * TR.mu / (TR.k * U.hf) / 145.038; // МПа нэг pD-д
    rD = TR.dist / RW; qlim = false;
    const d1 = dpAt(+X.p.tp); if (d1 > 0.65 * TR.pi) { const f = 0.65 * TR.pi / d1; TR.q = +(TR.q * f).toFixed(1); U = fu(TR); PD1 *= f; qlim = true; }
  }
  // Лапласын шийд: хуримтлал + скин + хил
  function pwdL(s) {
    const a = Math.sqrt(s); let pr;
    if (TR.bnd === "closed" && rD * a < 300) { const b = rD * a, e = Math.exp(-2 * b + a), rr = bK1s(b) / bI1s(b);
      const num = bK0s(a) * Math.exp(-a) + e * rr * bI0s(a) * Math.exp(a - a) , den = bK1s(a) * Math.exp(-a) - e * rr * bI1s(a);
      pr = num / (s * a * den);
    } else { const k1 = bK1s(a), k0 = bK0s(a); let img = 0; if (TR.bnd === "fault") { const b = 2 * rD * a; img = b < 700 ? bK0s(b) * Math.exp(-(b - a)) : 0; }
      pr = (k0 + img) / (s * a * k1); }
    const z = s * pr + TR.s; return z / (s * (1 + CD * s * z));
  }
  const dpAt = (th) => th <= 0 ? 0 : PD1 * stehfest(pwdL, TD1 * th); // Δp (МПа) th цагт
  const pDD = (t) => TR.pi - dpAt(t);
  const pBU = (tp, dt) => TR.pi - dpAt(tp + dt) + dpAt(dt);

  /* ---- 3D ---- */
  const BX = -2.6, BW = 8, BD = 3.2, TOP = 4.0, RY0 = 0.6, RY1 = 1.3;
  const blk = stepBlock(X, [{ y0: 0, y1: RY0, kind: "shale", tag: "Доод талын аргиллит" }, { y0: RY0, y1: RY1, kind: "sand", tag: "Бүтээмжит давхарга (элсэн чулуу)" }, { y0: RY1, y1: 2.0, kind: "shale", tag: "Хучаас аргиллит" }, { y0: 2.0, y1: 3.0, kind: "silt", tag: "Алевролит" }, { y0: 3.0, y1: 3.8, kind: "shale" }, { y0: 3.8, y1: TOP, kind: "soil", tag: "Хөрс" }], { w: BW, d: BD, zc: 0, openY: RY1 });
  X.add(blk, BX, 0, 0); shadow(blk);
  const PW = 128, PHh = 52, [pcv, pc] = canvas(PW, PHh), ptex = ctex(pcv), pimg = pc.createImageData(PW, PHh);
  const pmap = new T.Mesh(new T.PlaneGeometry(BW, BD / 2), new T.MeshBasicMaterial({ map: ptex, transparent: true, opacity: 0.92, toneMapped: false, depthWrite: false })); pmap.rotation.x = -Math.PI / 2; pmap.position.set(BX, RY1 + 0.006, BD / 4); pmap.renderOrder = 2; X.g.add(pmap);
  X.tag(pmap, "Даралтын юүлүүр: Δp(r, t) — өнгө нь цооногоос тархах даралтын бууралт (лог хуваарь)");
  const SC = (BW / 2) / 600; // дм/м
  const fault = X.box(0.04, RY1 - RY0 + 0.3, BD / 2, own(X, "#dc2626", { op: 0.35, r: 0.4, side: true })); fault.position.set(BX, RY0 - 0.15, BD / 4); fault.renderOrder = 3; X.g.add(fault); X.tag(fault, "Битүү хагарал (нэвчилтгүй хил)");
  const ring = new T.Mesh(new T.TorusGeometry(1, 0.025, 6, 64, Math.PI), X.mat("#7c3aed", { r: 0.4 })); ring.rotation.x = -Math.PI / 2; ring.position.set(BX, RY1 + 0.02, 0); X.g.add(ring); X.tag(ring, "Битүү хил (дугуй тэжээлийн муж)");
  const csg = X.cyl(0.12, 0.12, TOP - RY0 + 0.2, tubeMat(X, "#94a3b8", 0.45), { seg: 24, open: true }); csg.position.set(BX, RY0 - 0.2, 0); csg.renderOrder = 2; X.g.add(csg); X.tag(csg, "Пайдлагын обсад (зүсэлт)");
  const tbg = X.cyl(0.05, 0.05, TOP - RY1 + 0.25, tubeMat(X, "#cbd5e1", 0.55), { seg: 16, open: true }); tbg.position.set(BX, RY1 - 0.25, 0); tbg.renderOrder = 2; X.g.add(tbg); X.tag(tbg, "Шахуургын хоолой (НКТ)");
  const pk = X.cyl(0.115, 0.115, 0.08, "#334155"); pk.position.set(BX, RY1 + 0.05, 0); X.g.add(pk); X.tag(pk, "Пакер");
  const perfM = X.mat("#111827", { r: 0.6 });
  for (let i = 0; i < 10; i++) { const a = i * 2.4, y = RY0 + 0.12 + (i / 9) * (RY1 - RY0 - 0.24), p = rod(X, 0.018, perfM); seg(p, BX + Math.cos(a) * 0.1, y, Math.sin(a) * 0.1 + 0.02, BX + Math.cos(a) * 0.32, y - 0.02, Math.abs(Math.sin(a)) * 0.32 + 0.02); X.g.add(p); }
  // урсгалын сумнууд (давхаргын дээд гадаргуу дээр)
  const arM = X.mat("#f59e0b", { r: 0.4, e: "#b45309" }), arws = [];
  for (let i = 0; i < 8; i++) { const a = new T.Group(), sh = arrow(X, 0.32, arM, 0.025); sh.rotation.z = Math.PI / 2; a.add(sh); const ang = (i / 7) * Math.PI; a.position.set(BX, RY1 + 0.05, 0); a.rotation.y = -ang; a.userData.ang = ang; X.g.add(a); arws.push(a); }
  const tree = xtree(X); X.add(tree.g, BX, TOP, 0); X.tag(tree.g.children[1], "Цооногийн амны тоноглол");
  const lub = X.cyl(0.07, 0.07, 1.4, "#e5e7eb", { m: 0.7, r: 0.3 }); lub.position.set(BX, TOP + tree.top, 0); X.g.add(lub); X.tag(lub, "Лубрикатор (даралтын туршилттай)");
  const LT = TOP + tree.top + 1.4, lsh = new T.Mesh(new T.TorusGeometry(0.14, 0.03, 8, 20), X.mat("#334155", { m: 0.6 })); lsh.position.set(BX + 0.14, LT + 0.12, 0); X.g.add(lsh);
  const sline = rod(X, 0.006, X.mat("#e5e7eb", { m: 0.9 })); X.g.add(sline);
  const sl = truck(X, { c: "#b45309", label: "СЛИКЛАЙН", cable: "#cbd5e1" }); X.add(sl.g, BX + 3.0, TOP, -0.2); X.tag(sl.g, "Утсан татлагын (slickline) лебёдка");
  const sl2 = rod(X, 0.006, X.mat("#e5e7eb", { m: 0.9 })); seg(sl2, BX + 3.0 - 1.45, TOP + 1.2, -0.2, BX + 0.28, LT + 0.12, 0); X.g.add(sl2);
  const gaugeT = new T.Group(); X.g.add(gaugeT); gaugeT.add(X.cyl(0.032, 0.032, 0.34, "#d1d5db", { m: 0.9, r: 0.2, seg: 14 })); const gn = new T.Mesh(new T.ConeGeometry(0.032, 0.06, 14), X.mat("#9ca3af", { m: 0.9 })); gn.rotation.x = Math.PI; gn.position.y = -0.03; gaugeT.add(gn);
  X.tag(gaugeT, "Гүний электрон манометр-термометр (санах ойтой)");
  const whg = gauge(X, { r: 0.2, max: 25, unit: "МПа", label: "амны" }); whg.g.position.set(BX - 0.3, TOP + 1.25, 0.12); X.g.add(whg.g);
  // туршилтын сепаратор
  const SX = 4.1, SZ = 1.3, sep = new T.Group(); X.add(sep, SX, 0, SZ);
  const sv = X.cyl(0.42, 0.42, 2.0, "#e2e8f0", { m: 0.4, r: 0.35, seg: 28 }); sv.rotation.z = Math.PI / 2; sv.position.set(1.0, 0.95, 0); sep.add(sv);
  [-0.7, 0.7].forEach((x) => { const l = X.box(0.1, 0.55, 0.6, "#475569"); l.position.set(x, 0, 0); sep.add(l); });
  const sg = X.box(0.9, 0.12, 0.02, own(X, "#93c5fd", { op: 0.6 })); sg.position.set(0, 0.95, 0.43); sep.add(sg);
  const sdev = X.device({ w: 0.9, h: 0.55, d: 0.3, color: "#0f172a", screen: { w: 0.78, h: 0.32, y: 0.3, bg: "#071018", fg: "#7dffb2", px: 260 } }); sdev.g.position.set(0, 1.4, 0.1); sep.add(sdev.g);
  X.tag(sep, "Туршилтын сепаратор: тос, хий, усны дебит хэмжүүр");
  pipe(X, [[BX + 0.75, TOP + 1.2, 0], [BX + 1.1, TOP + 1.0, 0.9], [BX + 3.6, TOP + 0.35, 1.0], [BX + 4.15, TOP - 0.3, 1.1], [BX + 4.2, 1.3, 1.2], [SX - 1.3, 0.95, SZ], [SX - 1.05, 0.95, SZ]], 0.04, "#64748b");
  const scr = X.screen(1.0, 0.36, { px: 300, bg: "#071018", fg: "#fde047" }); scr.mesh.position.set(BX - 0.9, TOP + 1.0, 0.3); X.g.add(scr.mesh);
  const mon = X.monitor({ w: 3.4, h: 1.9 }); X.add(mon.g, 5.0, 0, -1.6, -0.35); X.tag(mon.g, "Тайлалын дэлгэц: Хорнер ба log–log оношилгоо");
  X.label("Сликлайн", [BX + 3.0, TOP + 1.8, 0]); X.label("Давхарга", [BX - 2.5, RY1 + 0.15, BD / 2]); X.label("Гүний манометр", gaugeT); X.label("Сепаратор", [SX, 1.9, SZ]);
  const lblS = X.label("", [BX, LT + 0.8, 0.2], { cls: "big" });

  /* ---- төлөв ---- */
  let ph = "idle", tF = 0, tp = 0, dT = 0, pwf0 = 0, ff = 1, nextS = 0, dd = [], bu = [], fit = null, gp = PI0, drift = 0, mapT = 0, ffr = 0, nextRow = 0, hid = 0;
  const T0 = 0.001, RATE = Math.LN10 * 0.42;
  const gaugeN = () => X.p.res === "strain" ? 0.01 : 0.0005;
  function meas(p) { return p + R.n(gaugeN()) + drift; }
  function startFlow() {
    prep(); R.seed(hseed("wt") + (++hid) * 131); dd = []; bu = []; fit = null; tF = 0; dT = 0; drift = 0; nextS = -3; ph = "flow"; X.clearRows();
    X.act("flow", { on: true }); X.act("shut", { disabled: false }); X.step(0); X.note(qlim ? `Давхарга ${X.p.q} м³/хон өгөх чадваргүй — дебитийг ${TR.q} м³/хон болгож хязгаарлав` : `Цооног ${TR.q} м³/хон дебитээр ажиллаж эхэллээ (tp = ${X.p.tp} ц)`, qlim);
    chartMode(); summary();
  }
  function shutIn() {
    if (ph !== "flow") { X.note("Эхлээд цооногийг ажиллуулна уу", true); return; }
    tp = tF; pwf0 = pDD(tp); ph = "shut"; dT = 0; nextS = -3; nextRow = -2.5; X.act("flow", { on: false }); X.act("shut", { disabled: true }); X.step(1); X.step(2);
    X.note(`Цооногийг хаалаа: tp = ${tp.toFixed(1)} ц, p_wf(Δt=0) = ${pwf0.toFixed(3)} МПа`); chartMode();
  }
  // Бурдегийн уламжлал (L — лог-зай), x = ln te
  function deriv(P, L) {
    const n = P.length, out = new Array(n).fill(NaN);
    for (let i = 1; i < n - 1; i++) { let j = i - 1, k = i + 1; while (j > 0 && P[i].x - P[j].x < L) j--; while (k < n - 1 && P[k].x - P[i].x < L) k++;
      const dl = P[i].x - P[j].x, dr = P[k].x - P[i].x; if (dl <= 0 || dr <= 0) continue;
      out[i] = ((P[i].y - P[j].y) / dl * dr + (P[k].y - P[i].y) / dr * dl) / (dl + dr); }
    return out;
  }
  function buDer() { const P = bu.map((b) => ({ x: Math.log(tp * b.dt / (tp + b.dt)), y: b.p - pwf0 })); const d = deriv(P, +X.p.L); bu.forEach((b, i) => (b.der = d[i])); }
  function ddDer() { const P = dd.map((b) => ({ x: Math.log(b.t), y: TR.pi - b.p })); const d = deriv(P, +X.p.L); dd.forEach((b, i) => (b.der = d[i])); }
  function doFit() {
    if (bu.length < 8) { X.note("Даралт сэргээх муруй хангалтгүй — хаалтын дараа хүлээнэ үү", true); return; }
    const a = +X.p.lt1, b = +X.p.lt2, pts = bu.filter((q) => lg(q.dt) >= Math.min(a, b) && lg(q.dt) <= Math.max(a, b)).map((q) => [lg((tp + q.dt) / q.dt), q.p]);
    if (pts.length < 3) { X.note("Сонгосон Δt мужид 3-аас цөөн цэг байна", true); return; }
    const f = X.linfit(pts); if (!f || !(f.a < 0)) { X.note("Шулуун олдсонгүй — мужаа өөрчилнө үү", true); return; }
    const m = -f.a, pst = f.b, p1 = pst - m * lg(tp + 1), mp = m * 145.038;
    const k = 162.6 * U.qs * BO * TR.mu / (mp * U.hf), s = 1.151 * ((p1 - pwf0) / m - lg(k / (TR.phi * TR.mu * U.ctp * U.rwf ** 2)) + 3.23);
    const dps = 0.87 * m * s, fe = (pst - pwf0 - dps) / (pst - pwf0), J = TR.q / (pst - pwf0), ri = 0.0325 * Math.sqrt(k * tp / (TR.phi * TR.mu * U.ctp)) / 3.2808;
    // хагарал: уламжлал хавтгай түвшнээс 1.5 дахин өссөн хугацаа
    buDer(); const plat = m / Math.LN10; let dx = null; for (const q of bu) if (lg(q.dt) > Math.max(a, b) && q.der > 1.5 * plat) { dx = tp * q.dt / (tp + q.dt); break; }
    const dist = dx ? 0.01217 * Math.sqrt(k * dx / (TR.phi * TR.mu * U.ctp)) / 3.2808 : null;
    fit = { m, pst, p1, k, s, dps, fe, J, ri, kh: k * TR.h, dist, r2: f.r2, a: Math.min(a, b), b: Math.max(a, b) };
    X.step(4); X.step(5); chartMode(); summary(); X.sync();
  }
  function summary() {
    if (!fit) { X.result(ph === "idle" ? null : ph === "flow" ? `Даралт буурах үе: t = ${tF.toFixed(2)} ц, p<sub>wf</sub> = ${gp.toFixed(3)} МПа. Цооногийг хааж (KVD) сэргэлтийг бичнэ.` : `Даралт сэргээх: Δt = ${dT.toFixed(2)} ц. log–log дээр хуримтлалын нэгж налуу дууссаны дараах хавтгай уламжлалын мужийг Хорнерын шулуунд сонгоно.`); return; }
    const wsEnd = (60 + 3.5 * TR.s) * CD / TD1, parts = [`Хорнер: m = <b>${fit.m.toFixed(4)} МПа/цикл</b>, p* = <b>${fit.pst.toFixed(3)} МПа</b>, p<sub>1ц</sub> = ${fit.p1.toFixed(3)} МПа (R² = ${fit.r2.toFixed(4)}).`,
      `k = 162.6·qBμ/(m·h) = <b>${fit.k.toFixed(1)} мД</b>, kh = ${fit.kh.toFixed(0)} мД·м; s = <b>${fit.s.toFixed(2)}</b>; Δp<sub>skin</sub> = 0.87·m·s = <b>${fit.dps.toFixed(2)} МПа</b>; FE = ${(fit.fe * 100).toFixed(0)} %; J = ${fit.J.toFixed(2)} м³/хон/МПа; r<sub>i</sub> ≈ ${fit.ri.toFixed(0)} м${fit.dist ? `; хагарал хүртэл ≈ <b>${fit.dist.toFixed(0)} м</b>` : ""}.`];
    if (Math.pow(10, fit.a) < wsEnd) parts.push(`⚠️ Сонгосон муж Δt = ${(10 ** fit.a).toFixed(2)} ц-аас эхэлж байна — хуримтлалын нөлөө ≈ ${wsEnd.toFixed(1)} ц хүртэл үргэлжилдэг тул k, s алдаатай.`);
    if (X.p.hide) parts.push(`Жинхэнэ: k = ${TR.k} мД (${((fit.k / TR.k - 1) * 100).toFixed(0)} %), s = ${TR.s} (зөрүү ${(fit.s - TR.s).toFixed(1)}), хил: ${{ inf: "хязгааргүй", fault: `хагарал ${TR.dist} м`, closed: `битүү ${TR.dist} м` }[TR.bnd]}, p<sub>i</sub> = ${TR.pi} МПа.`);
    if (fit.s > 2) parts.push(`💡 Хүчлээр боловсруулбал (s → 0) Δp<sub>skin</sub> ${fit.dps.toFixed(1)} МПа-ийг буцаан олж, ижил депрессэд дебит ≈ ×${(1 / Math.max(0.2, fit.fe)).toFixed(2)} өснө.`);
    X.result(parts.join("<br>"));
  }
  function chartMode() {
    if (X.p.cv === "hor") {
      const ln = [], hx = (l) => +lg((tp + 10 ** l) / 10 ** l).toFixed(4);
      if (tp > 0) ln.push({ x: hx(Math.max(+X.p.lt1, +X.p.lt2)), n: "Δt₂", c: "#7c3aed" }, { x: hx(Math.min(+X.p.lt1, +X.p.lt2)), n: "Δt₁", c: "#7c3aed" });
      X.chartCfg({ x: "lg((tp + Δt)/Δt) — Хорнерын хугацаа", y: "p_ws, МПа", type: "line", logy: false, series: [{ n: "p_ws", c: "#2563eb" }, { n: "Хорнерын шулуун", c: "#e11d48" }, { n: "сонгосон муж", c: "#7c3aed" }], lines: ln, xr: null, yr: null });
      X.plotSet(0, bu.map((b) => [+lg((tp + b.dt) / b.dt).toFixed(4), +b.p.toFixed(4)]));
      if (fit) { const xm = Math.max(...bu.map((b) => lg((tp + b.dt) / b.dt))); X.plotSet(1, [[0, +fit.pst.toFixed(4)], [+xm.toFixed(3), +(fit.pst - fit.m * xm).toFixed(4)]]); }
      X.plotSet(2, bu.filter((b) => lg(b.dt) >= Math.min(+X.p.lt1, +X.p.lt2) && lg(b.dt) <= Math.max(+X.p.lt1, +X.p.lt2)).map((b) => [+lg((tp + b.dt) / b.dt).toFixed(4), +b.p.toFixed(4)]));
    } else {
      buDer(); ddDer();
      X.chartCfg({ x: "lg Δt, ц", y: "Δp, Δp′ (МПа, лог)", type: "line", logy: true, series: [{ n: "Δp (KVD)", c: "#2563eb" }, { n: "Δp′ (KVD)", c: "#e11d48" }, { n: "Δp (буурах)", c: "#93c5fd" }, { n: "Δp′ (буурах)", c: "#fda4af" }], lines: [], xr: [-3, 3], yr: [0.001, 100] });
      X.plotSet(0, bu.filter((b) => b.p - pwf0 > 1e-4).map((b) => [+lg(b.dt).toFixed(3), +(b.p - pwf0).toPrecision(4)])); X.plotSet(1, bu.filter((b) => b.der > 1e-4).map((b) => [+lg(b.dt).toFixed(3), +b.der.toPrecision(4)]));
      X.plotSet(2, dd.filter((b) => TR.pi - b.p > 1e-4).map((b) => [+lg(b.t).toFixed(3), +(TR.pi - b.p).toPrecision(4)])); X.plotSet(3, dd.filter((b) => b.der > 1e-4).map((b) => [+lg(b.t).toFixed(3), +b.der.toPrecision(4)]));
    }
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const hp = bu.map((b) => [(tp + b.dt) / b.dt, b.p]), fl = fit ? [[1, fit.pst], [Math.max(10, ...hp.map((p) => p[0])), fit.pst - fit.m * lg(Math.max(10, ...hp.map((p) => p[0])))]] : [];
    gplot(c, 6, 40, W / 2 - 12, H - 50, [{ pts: hp, c: "#60a5fa", w: 2, line: false, dots: 3 }, { pts: fl, c: "#f43f5e", w: 2.5 }], { dark: true, fs: 17, logx: true, revx: true, xl: "(tp+Δt)/Δt", yl: "p_ws, МПа" });
    const s1 = bu.filter((b) => b.p - pwf0 > 1e-4).map((b) => [b.dt, b.p - pwf0]), s2 = bu.filter((b) => b.der > 1e-4).map((b) => [b.dt, b.der]), s3 = dd.filter((b) => TR.pi - b.p > 1e-4).map((b) => [b.t, TR.pi - b.p]), s4 = dd.filter((b) => b.der > 1e-4).map((b) => [b.t, b.der]);
    gplot(c, W / 2 + 6, 40, W / 2 - 12, H - 50, [{ pts: s3, c: "#334155", w: 2 }, { pts: s4, c: "#7f1d1d", w: 2 }, { pts: s1, c: "#60a5fa", w: 2.5 }, { pts: s2, c: "#f43f5e", w: 2.5, line: false, dots: 3 }], { dark: true, fs: 17, logx: true, logy: true, xr: [1e-3, 1e3], yr: [1e-3, 100], xl: "Δt, ц", yl: "Δp, Δp′" });
    txt(c, "Хорнер", 90, 20, { f: F(24, 800), c: "#e2e8f0" }); txt(c, "log–log: Δp ба Бурдегийн Δp′", W / 2 + 90, 20, { f: F(24, 800), c: "#e2e8f0" });
    mon.refresh();
  }
  function drawMap() {
    const sh = ph === "shut" || ph === "done", d = pimg.data, tD0 = ph === "flow" ? tF : 0, img = TR.bnd === "fault", xf = TR.dist, mx = TR.k > 0 ? PD1 : 1;
    for (let j = 0; j < PHh; j++) for (let i = 0; i < PW; i++) {
      const xm = ((i + 0.5) / PW - 0.5) * 1200, zm = (j + 0.5) / PHh * 600 * (BD / 2) / (BW / 2), r = Math.max(RW, Math.hypot(xm, zm)), ri = Math.hypot(xm - 2 * xf, zm);
      const ev = (t) => t <= 0 ? 0 : 0.5 * E1(r * r / (4 * TD1 * t * RW * RW)) + (img ? 0.5 * E1(ri * ri / (4 * TD1 * t * RW * RW)) : 0);
      let pd = sh ? ev(tp + dT) - ev(dT) : ev(tD0); if (img && xm > xf) pd = 0;
      const v = clamp(lg(Math.max(pd * mx, 1e-4)) / 4 + 1, 0, 1), o = (j * PW + i) * 4, [r1, g1, b1] = hex2rgb(ramp([[0, "#1e3a8a"], [0.35, "#0ea5e9"], [0.6, "#facc15"], [0.8, "#f97316"], [1, "#b91c1c"]], v));
      d[o] = r1; d[o + 1] = g1; d[o + 2] = b1; d[o + 3] = pd * mx > 1e-4 ? 235 : 70;
    }
    pc.putImageData(pimg, 0, 0); ptex.needsUpdate = true;
  }
  function geo() {
    fault.visible = TR.bnd === "fault"; fault.position.x = BX + TR.dist * SC; ring.visible = TR.bnd === "closed"; ring.scale.set(TR.dist * SC, TR.dist * SC, 1);
    if (X.p.hide) { fault.visible = ring.visible = false; }
  }
  function newTest() { ph = "idle"; prep(); geo(); dd = []; bu = []; fit = null; tF = tp = dT = 0; gp = TR.pi; X.act("flow", { on: false }); X.act("shut", { disabled: true }); chartMode(); drawMon(); drawMap(); summary(); }

  const I = {
    title: "Цооногийн гидродинамик судалгаа: даралт буурах / сэргээх муруй, Хорнерын арга, скин",
    goal: "Цооногийг тогтмол дебитээр ажиллуулаад хааж ёроолын <b>даралт сэргээх муруйг (ДСМ/KVD)</b> гүний манометрээр бичиж, Хорнерын график ба log–log уламжлалын оношилгоогоор <b>нэвчилт k, скин s, давхаргын даралт p*</b>, цооногийн нөлөөллийн үе, хил хязгаарыг (хагарал) тодорхойлох; бүтээмжийн коэффициент, скиний улмаас алдсан даралтыг үнэлэх.",
    kit: ["Гүний электрон манометр-термометр (кварц, 0.01 кПа)", "Утсан татлагын (slickline) лебёдка, лубрикатор", "Сепаратор, дебит хэмжүүр", "Амны хаалт", "Тайлалын программ (Хорнер, типийн муруй)"],
    theory: "<p><b>Даралт буурах</b> (талбайн нэгж): p<sub>wf</sub> = p<sub>i</sub> − m·[lg t + lg(k/(φ·μ·c<sub>t</sub>·r<sub>w</sub>²)) − 3.23 + 0.87·s], <b>m = 162.6·q·B·μ/(k·h)</b> (psi/цикл; q — STB/хон, h — фут). Дэлгэцэнд SI (МПа, м³/хон, мД) — дотооддоо хөрвүүлнэ, B<sub>o</sub> = 1.2, r<sub>w</sub> = 0.1 м.</p>" +
      "<p><b>Даралт сэргээх (Хорнер):</b> <b>p<sub>ws</sub> = p* − m·lg((t<sub>p</sub> + Δt)/Δt)</b>; k = 162.6·qBμ/(m·h); <b>s = 1.151·[(p<sub>1ц</sub> − p<sub>wf(Δt=0)</sub>)/m − lg(k/(φμc<sub>t</sub>r<sub>w</sub>²)) + 3.23]</b>; Δp<sub>skin</sub> = 0.87·m·s; урсгалын үр ашиг FE = (p* − p<sub>wf</sub> − Δp<sub>skin</sub>)/(p* − p<sub>wf</sub>).</p>" +
      "<p><b>Цооногийн хуримтлал:</b> log–log дээр нэгж налуу, C = q·B·Δt/(24·Δp); «бөгтөр»-өөс ≈ 1.5 лог цикл дараа дуусна. <b>Уламжлал</b> Δp′ = dΔp/d ln Δt: хавтгай — радиал урсгал; хагас лог налуу хоёр дахин өсөх — битүү хагарал, d = 0.01217·√(k·Δt<sub>x</sub>/(φ·μ·c<sub>t</sub>)); хожуу нэгж налуу — битүү хил. Судалгааны радиус <b>r<sub>i</sub> = 0.0325·√(k·t/(φ·μ·c<sub>t</sub>))</b>.</p>" +
      "<p><b>Загвар:</b> шугаман эх үүсвэрийн Лапласын шийд p̄<sub>wD</sub> = (s·p̄ + S)/(s·[1 + C<sub>D</sub>·s·(s·p̄ + S)]), p̄ = K<sub>0</sub>(√s)/(s·√s·K<sub>1</sub>(√s)) (+ хагаралд дүрс цооног K<sub>0</sub>(2d<sub>D</sub>√s), битүү хилд I/K-ийн хослол), Стефестийн урвуу хувиргалт (N = 12), сэргэлтэд суперпозиц. Манометрийн шуугиан: кварц ±0.0005 МПа, тензо ±0.01 МПа + дрейф — уламжлалыг L = 0.1–0.3 зөөлрүүлэлтээр тооцно.</p>",
    safety: "Лубрикаторын даралтын туршилт; өндөр даралттай амны тоноглол; утсан татлагын доор зогсохгүй; хий ялгарах үед оч үүсгэхгүй.",
    steps: ["Гүний манометрийг перфорацийн түвшинд буулгана", "Цооногийг тогтмол дебитээр tp хугацаанд ажиллуулж pwf-г бичнэ", "Цооногийг хааж даралт сэргэхийг бичнэ", "log–log график дээр Δp, уламжлалыг байгуулж урсгалын горимуудыг ялгана", "Хорнерын шулуун хэсгийг сонгож m, p*, p1hr-ийг уншина", "k, s, Δp_skin, FE, ri-г тооцоолно"],
    params: [
      { k: "k", n: "Нэвчилт k", u: "мД", min: 1, max: 500, step: 1, v: 40 },
      { k: "h", n: "Давхаргын зузаан h", u: "м", min: 3, max: 40, step: 1, v: 12 },
      { k: "skin", n: "Скин s", u: "", min: -4, max: 20, step: 0.5, v: 5 },
      { k: "q", n: "Дебит q", u: "м³/хон", min: 5, max: 200, step: 1, v: 40 },
      { k: "mu", n: "Зуурамтгай μ", u: "мПа·с", min: 0.5, max: 20, step: 0.1, v: 3 },
      { k: "phi", n: "Сүвэрхэг φ", u: "", min: 0.08, max: 0.3, step: 0.01, v: 0.17 },
      { k: "ct", n: "Нийт шахагдал ct", u: "1/МПа", min: 0.0005, max: 0.003, step: 0.0001, v: 0.0015 },
      { k: "C", n: "Цооногийн хуримтлал C", opts: [["low", "Бага (0.05 м³/МПа)"], ["med", "Дунд (0.25 м³/МПа)"], ["high", "Их (1.0 м³/МПа)"]], v: "med" },
      { k: "bnd", n: "Хил", opts: [["inf", "Хязгааргүй"], ["fault", "Битүү хагарал"], ["closed", "Битүү хил (дугуй)"]], v: "inf" },
      { k: "dist", n: "Хил хүртэлх зай", u: "м", min: 50, max: 500, step: 10, v: 120 },
      { k: "tp", n: "Ажиллах хугацаа tp", u: "ц", min: 12, max: 240, step: 6, v: 72 },
      { k: "res", n: "Манометр", opts: [["quartz", "Кварц (±0.0005 МПа)"], ["strain", "Тензо (±0.01 МПа + дрейф)"]], v: "quartz" },
      { k: "L", n: "Уламжлалын зөөлрүүлэлт L", u: "", min: 0, max: 0.5, step: 0.05, v: 0.2 },
      { k: "lt1", n: "Хорнерын муж: lg Δt₁", u: "lg ц", min: -2, max: 3, step: 0.05, v: 1.2 },
      { k: "lt2", n: "Хорнерын муж: lg Δt₂", u: "lg ц", min: -2, max: 3, step: 0.05, v: 1.9 },
      { k: "hide", n: "Нуугдмал давхарга (k, s, хил санамсаргүй)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["ll", "log–log: Δp ба Δp′"], ["hor", "Хорнерын график"]], v: "ll" },
    ],
    actions: [{ k: "flow", n: "Олборлолт эхлүүлэх", pri: true, icon: "play" }, { k: "shut", n: "Цооногийг хаах (KVD)" }, { k: "ff", n: "Хурдасгах ×4", icon: "play" }, { k: "fit", n: "Хорнерын шулуун татах", icon: "pen" }, { k: "rec", n: "Заалт бүртгэх", icon: "pen" }, { k: "acid", n: "Хүчлээр боловсруулах" }, { k: "frac", n: "Гидро хагарал (s ≈ −4)" }],
    chart: { x: "lg Δt, ц", y: "Δp, Δp′ (МПа, лог)", type: "line", logy: true, series: [{ n: "Δp (KVD)", c: "#2563eb" }, { n: "Δp′ (KVD)", c: "#e11d48" }, { n: "Δp (буурах)", c: "#93c5fd" }, { n: "Δp′ (буурах)", c: "#fda4af" }], xr: [-3, 3], yr: [0.001, 100] },
    cols: ["Δt, ц", "pws, МПа", "Хорнерын хугацаа", "Δp", "Δp′"],
    view: { pos: [1.2, 7.4, 12.8], target: [-1.2, 2.4, 0] },
    reset() { ff = 1; X.act("ff", { on: false }); X.clearRows(); newTest(); },
    onParam(k) {
      if (k === "cv" || k === "L") { chartMode(); drawMon(); return; }
      if (k === "lt1" || k === "lt2") { chartMode(); return; }
      if (k === "res") return;
      if (k === "hide" && X.p.hide) HS = newSeed();
      if (ph !== "idle") X.note("Давхаргын параметр өөрчлөгдсөн — шинэ туршилт эхлүүлнэ үү", true);
      newTest();
    },
    onAction(k) {
      if (k === "flow") { if (ph === "flow") return; startFlow(); }
      else if (k === "shut") shutIn();
      else if (k === "ff") { ff = ff === 1 ? 4 : 1; X.act("ff", { on: ff > 1 }); }
      else if (k === "fit") { X.setParam("cv", "hor"); doFit(); }
      else if (k === "rec") { if (ph !== "shut" || !bu.length) { X.note("Сэргэлтийн үед бүртгэнэ", true); return; } buDer(); const b = bu[bu.length - 1]; X.row([+dT.toPrecision(4), +gp.toFixed(4), +((tp + dT) / Math.max(dT, 1e-6)).toPrecision(4), +(gp - pwf0).toFixed(4), Number.isFinite(b.der) ? +b.der.toFixed(4) : "—"]); }
      else if (k === "acid" || k === "frac") {
        const sNew = k === "frac" ? -4 : +R.r(-1, 0).toFixed(1);
        if (X.p.hide) { X.note(`Боловсруулалт хийв — жинхэнэ скин өөрчлөгдсөн, дахин туршина уу`); X.setParam("hide", false); }
        X.setParam("skin", sNew); X.note(k === "frac" ? "Гидро хагарал: s ≈ −4 — дахин туршилт хийж үр дүнг баталгаажуулна" : `Хүчлээр боловсруулав: s → ${sNew}`); newTest();
      }
    },
    tick(dt, tt) {
      const r = RATE * ff * dt;
      if (ph === "flow") {
        tF = Math.max(T0, tF + r * Math.max(tF, T0)); gp = meas(pDD(tF)); drift = X.p.res === "strain" ? 0.00005 * tF : 0;
        while (lg(tF) >= nextS) { if (nextS > -3.05 || dd.length === 0) dd.push({ t: 10 ** nextS, p: meas(pDD(10 ** nextS)) }); nextS += 0.1; }
        if (tF >= +X.p.tp) { tF = +X.p.tp; shutIn(); }
      } else if (ph === "shut") {
        dT = Math.max(T0, dT + r * Math.max(dT, T0)); drift = X.p.res === "strain" ? 0.00005 * (tp + dT) : 0; gp = meas(pBU(tp, dT));
        while (lg(dT) >= nextS) { const t = 10 ** nextS; bu.push({ dt: t, p: meas(pBU(tp, t)) }); nextS += 0.1; }
        if (lg(dT) >= nextRow) { buDer(); const b = bu[bu.length - 1]; if (b) X.row([+b.dt.toPrecision(3), +b.p.toFixed(4), +((tp + b.dt) / b.dt).toPrecision(4), +(b.p - pwf0).toFixed(4), Number.isFinite(bu[bu.length - 2]?.der) ? +bu[bu.length - 2].der.toFixed(4) : "—"]); nextRow += 1 / 3; }
        if (dT >= Math.max(4 * tp, 100)) { ph = "done"; X.note("Сэргэлт бүрэн — Хорнерын шулууныг сонгож тайлна уу"); X.step(3); }
      }
      // 3D
      const fl = ph === "flow"; ffr = lerp(ffr, fl ? 1 : 0, Math.min(1, dt * 3));
      arws.forEach((a, i) => { const u = ((tt * 0.4 + i * 0.37) % 1); const rr = 2.6 - u * 2.3; a.position.set(BX + Math.cos(a.userData.ang) * rr, RY1 + 0.05, Math.sin(a.userData.ang) * rr * 0.5); a.visible = ffr > 0.3; });
      whg.set(ph === "shut" || ph === "done" ? gp - 13 : fl ? Math.max(0.5, gp - 15) : TR.pi - 13);
      const gy = RY1 + 0.08; gaugeT.position.set(BX, gy, 0); seg(sline, BX, LT, 0, BX, gy + 0.34, 0);
      mapT += dt; if (mapT > 0.3 && ph !== "idle") { mapT = 0; drawMap(); drawMon(); if (ph === "flow") ddDer(); chartMode(); summary(); }
      setL(scr, [`p ${gp.toFixed(4)} МПа`, `T ${(70 + (fl ? 0.4 * ffr : 0)).toFixed(2)} °C`]);
      setL(sdev.scr, fl ? [`q ${(TR.q * (1 + 0.004 * Math.sin(tt * 3))).toFixed(1)} м³/хон`, "тос · хий · ус"] : ["q 0.0 м³/хон", ph === "idle" ? "бэлэн" : "хаалттай"]);
      setL(lblS, ph === "flow" ? `Олборлолт: t = ${tF.toFixed(tF < 1 ? 3 : 1)} ц` : ph === "shut" ? `KVD: Δt = ${dT.toFixed(dT < 1 ? 3 : 1)} ц` : ph === "done" ? "KVD дууссан" : "");
    },
    read() {
      const pr = [["Манометр p", gp.toFixed(4), "МПа"], ["Температур", (70).toFixed(1), "°C"], ["Дебит", ph === "flow" ? TR.q.toFixed(0) : "0", "м³/хон"], ["Хугацаа", ph === "flow" ? `t = ${tF.toFixed(2)}` : ph === "idle" ? "—" : `Δt = ${dT.toFixed(2)} (tp ${tp.toFixed(1)})`, "ц"]];
      if (fit) pr.push(["m", fit.m.toFixed(4), "МПа/цикл"], ["k", fit.k.toFixed(1), "мД"], ["kh", fit.kh.toFixed(0), "мД·м"], ["Скин s", fit.s.toFixed(2)], ["Δp_skin", fit.dps.toFixed(2), "МПа"], ["p*", fit.pst.toFixed(3), "МПа"], ["FE", (fit.fe * 100).toFixed(0), "%"], ["PI (J)", fit.J.toFixed(2), "м³/хон/МПа"], ["ri", fit.ri.toFixed(0), "м"], ["Хагарал хүртэл", fit.dist ? fit.dist.toFixed(0) : "—", "м"]);
      else pr.push(["C_D", CD.toFixed(0)], ["Хуримтлалын төгсгөл ≈", ((60 + 3.5 * Math.max(X.p.hide ? 0 : TR.s, 0)) * CD / TD1).toFixed(1), "ц"]);
      return pr;
    },
    busy: () => ph === "flow" || ph === "shut",
    snap: () => ({ ph, tF, tp, dT, pwf0, dd, bu, fit, hid, HS }),
    load(s) { if (!s) return; HS = s.HS || HS; prep(); geo(); ph = s.ph; tF = s.tF; tp = s.tp; dT = s.dT; pwf0 = s.pwf0; dd = s.dd || []; bu = s.bu || []; fit = s.fit || null; hid = s.hid || hid; nextS = Math.ceil(lg(Math.max(ph === "flow" ? tF : dT, T0)) * 10) / 10; chartMode(); drawMon(); drawMap(); summary(); },
  };
  return I;
};


/* ======================= 7. IPR–VLP ЗАНГИЛААНЫ ШИНЖИЛГЭЭ ======================= */
PE.ipr = (X) => {
  const GG = 0.75, GO = 0.85, RHOW = 1050, ZF = 0.88, SIG = 0.025, EPS = 4.6e-5, NSEG = 50, R = mkRng(1);
  const RG = ["хөөсөн (bubble)", "поршинон (slug)", "цагираган (annular)", "нэг фазын шингэн"];
  const P = () => ({ pr: +X.p.pr, pb: Math.min(+X.p.pb, +X.p.pr), J: +X.p.J * 7 / (7 + +X.p.skin), d: +X.p.id / 1000, L: +X.p.dep, pwh: +X.p.pwh, wc: +X.p.wc / 100, gor: +X.p.gor, gl: +X.p.gl * 1000, ch: +X.p.ch });
  let pp = P();
  const qb = () => pp.J * (pp.pr - pp.pb), qmax = () => qb() + pp.J * pp.pb / 1.8;
  const qIPR = (pwf) => pwf >= pp.pb ? Math.max(0, pp.J * (pp.pr - pwf)) : qb() + pp.J * pp.pb / 1.8 * (1 - 0.2 * pwf / pp.pb - 0.8 * (pwf / pp.pb) ** 2);
  const pIPR = (q) => { if (q <= qb()) return pp.pr - q / pp.J; const y = (q - qb()) / (pp.J * pp.pb / 1.8); if (y >= 1) return 0; return pp.pb * (-0.2 + Math.sqrt(0.04 + 3.2 * (1 - y))) / 1.6; };
  // Стэндингийн PVT (Pb-д тохируулсан)
  const Rs = (p) => pp.gor * Math.min(1, ((p + 0.177) / (pp.pb + 0.177))) ** 1.2048;
  const Bo = (rs, Tc) => 0.9759 + 0.00012 * (rs * 5.615 * Math.sqrt(GG / GO) + 1.25 * (Tc * 1.8 + 32)) ** 1.2;
  // нэг цэгийн градиент: p МПа, Tc °C, q м³/хон (шингэн), gasExtra м³/хон (газлифт) → {g Па/м, HL, reg, vm}
  function grad(p, Tc, q, gx) {
    const qo = q * (1 - pp.wc), qw = q * pp.wc, rs = Rs(p), bo = Bo(rs, Tc), A = Math.PI * pp.d * pp.d / 4, TK = Tc + 273.15;
    const ro = (1000 * GO + 1.2236 * rs * GG) / bo, qlr = qo * bo + qw, rl = qlr > 0 ? (qo * bo * ro + qw * RHOW) / qlr : RHOW;
    const gstd = Math.max(0, qo * (pp.gor - rs)) + gx, bg = ZF * TK / 288.7 * (0.101325 / Math.max(p, 0.1)), rg = Math.max(p, 0.1) * 1e6 * 0.0217 / (ZF * 8.314 * TK);
    const vsl = qlr / 86400 / A, vsg = gstd * bg / 86400 / A, vm = vsl + vsg;
    let HL = 1, reg = 3;
    if (vsg > 1e-6) {
      const lam = vsg / vm, vcr = 3.1 * (SIG * GW * (rl - rg) / (rg * rg)) ** 0.25;
      if (vsg > vcr) { reg = 2; HL = Math.max(1 - lam, 0.02) * 1.0 + 0.04; }
      else { const vd = lam < 0.25 ? 1.53 * (GW * SIG * (rl - rg) / (rl * rl)) ** 0.25 : 0.35 * Math.sqrt(GW * pp.d * (rl - rg) / rl); reg = lam < 0.25 ? 0 : 1; HL = 1 - clamp(vsg / (1.2 * vm + vd), 0, 0.97); }
      HL = clamp(HL, 1 - vsg / vm, 1);
    }
    const lamL = vm > 0 ? vsl / vm : 1, rns = rl * lamL + rg * (1 - lamL), rm = rl * HL + rg * (1 - HL), mul = (3 * (1 - pp.wc) + 0.5 * pp.wc) * 1e-3, mum = mul * lamL + 1.5e-5 * (1 - lamL);
    const Re = rns * vm * pp.d / mum, f = Re < 2300 ? 64 / Math.max(Re, 1) : 0.25 / lg(EPS / (3.7 * pp.d) + 5.74 / Re ** 0.9) ** 2;
    return { g: rm * GW + f * rns * vm * vm / (2 * pp.d), HL, reg, vm, vsl, vsg };
  }
  // VLP: амнаас (pwh) ёроол руу 50 сегментээр
  const prof = { p: new Float32Array(NSEG + 1), HL: new Float32Array(NSEG + 1), reg: new Uint8Array(NSEG + 1), vm: new Float32Array(NSEG + 1) };
  function vlp(q, pwh, keep) {
    const dz = pp.L / NSEG, Tr = 20 + 0.03 * pp.L, zgl = 0.8 * pp.L; let p = pwh;
    for (let i = 0; i < NSEG; i++) {
      const z = i * dz, Tc = 20 + (Tr - 20) * (z + dz / 2) / pp.L, gx = pp.gl > 0 && z < zgl ? pp.gl : 0;
      const g1 = grad(p, Tc, q, gx), pm = p + g1.g * dz / 2e6, g2 = grad(pm, Tc, q, gx);
      if (keep) { prof.p[i] = p; prof.HL[i] = g2.HL; prof.reg[i] = g2.reg; prof.vm[i] = g2.vm; }
      p += g2.g * dz * 1e-6;
    }
    if (keep) { prof.p[NSEG] = p; prof.HL[NSEG] = prof.HL[NSEG - 1]; prof.reg[NSEG] = prof.reg[NSEG - 1]; prof.vm[NSEG] = prof.vm[NSEG - 1]; }
    return p;
  }
  // Гилбертийн штуцер: pwh (psi) = 435·R^0.546·q/S^1.89
  const glr = (q) => pp.gor * (1 - pp.wc) + (q > 0 ? pp.gl / q : 0);
  const pChoke = (q) => 435 * (glr(q) * 5.615 / 1000) ** 0.546 * (q * 6.2898) / (pp.ch / 25.4 * 64) ** 1.89 / 145.038;
  const pwhOf = (q) => Math.max(pp.pwh, pChoke(q));
  let OP = null, VMIN = null;
  function solve() {
    pp = P(); const qm = qmax(), N = 48, g = (q) => pIPR(q) - vlp(q, pwhOf(q));
    // VLP-ийн минимум (амны тогтмол даралтад)
    let mn = Infinity, qmn = 0; const qs = Math.max(qm * 1.6, 300); for (let i = 1; i <= 40; i++) { const q = qs * i / 40, p = vlp(q, pp.pwh); if (p < mn) { mn = p; qmn = q; } } VMIN = { q: qmn, p: mn };
    OP = null; let prev = g(qm * 0.995), qp = qm * 0.995;
    for (let i = N - 1; i >= 1; i--) { const q = qm * i / N, v = g(q); if (prev < 0 && v >= 0) { const qo = bisect(g, q, qp, 30); OP = { q: qo, pwf: pIPR(qo), pwh: pwhOf(qo) }; break; } prev = v; qp = q; }
    if (OP) { vlp(OP.q, OP.pwh, true); OP.stable = OP.q >= VMIN.q; }
    else vlp(Math.max(qm * 0.05, 1), pp.pwh, true);
  }
  const vlpCurve = (pwhF) => { const o = [], qm = qmax() * 1.25; for (let i = 1; i <= 36; i++) { const q = qm * i / 36, p = vlp(q, pwhF(q)); o.push([+q.toFixed(2), +p.toFixed(3)]); } return o; };

  /* ---- 3D ---- */
  const BX = -2.6, BW = 7, BD = 3, TOP = 4.4, RY0 = 0.45, RY1 = 1.15, yOf = (z) => TOP - 0.1 - z / pp.L * (TOP - 0.1 - (RY0 + RY1) / 2);
  const blk = stepBlock(X, [{ y0: 0, y1: RY0, kind: "shale" }, { y0: RY0, y1: RY1, kind: "sand", tag: "Бүтээмжит элсэн чулуу (p_r)" }, { y0: RY1, y1: 1.9, kind: "shale", tag: "Аргиллит" }, { y0: 1.9, y1: 3.0, kind: "silt" }, { y0: 3.0, y1: 4.2, kind: "shale" }, { y0: 4.2, y1: TOP, kind: "soil" }], { w: BW, d: BD, zc: 0, openY: RY1 });
  X.add(blk, BX, 0, 0); shadow(blk);
  const csg = X.cyl(0.22, 0.22, TOP - RY0 + 0.25, tubeMat(X, "#94a3b8", 0.28), { seg: 28, open: true }); csg.position.set(BX, RY0 - 0.25, 0); csg.renderOrder = 2; X.g.add(csg); X.tag(csg, "Пайдлагын обсад Ø146 мм (зүсэлт)");
  const ann = X.cyl(0.2, 0.2, 1, own(X, "#e2e8f0", { op: 0.25, r: 0.2 }), { seg: 24, open: true }); ann.position.set(BX, 0, 0); ann.renderOrder = 1; X.g.add(ann); X.tag(ann, "Хоолой хоорондын зай: газлифтийн шахсан хий");
  const TR_ = 0.1, tbg = X.cyl(TR_, TR_, TOP - RY1 + 0.15, X.glass, { seg: 24, open: true }); tbg.position.set(BX, RY1 - 0.15, 0); tbg.renderOrder = 3; X.g.add(tbg); X.tag(tbg, "Шахуургын хоолой (тунгалаг загвар): хий-шингэний урсгалын горим");
  const liq = X.cyl(TR_ * 0.9, TR_ * 0.9, TOP - RY1 + 0.15, own(X, "#b45309", { op: 0.45, r: 0.2 }), { seg: 20 }); liq.position.set(BX, RY1 - 0.15, 0); liq.renderOrder = 2; X.g.add(liq);
  const pk = X.cyl(0.21, 0.21, 0.08, "#334155"); pk.position.set(BX, RY1 + 0.02, 0); X.g.add(pk); X.tag(pk, "Пакер");
  const mand = X.box(0.08, 0.3, 0.1, "#0ea5e9", { m: 0.5 }); mand.position.set(BX + 0.13, 0, 0); X.g.add(mand); X.tag(mand, "Газлифтийн мандрель ба хавхлага (0.8·L гүнд)");
  const perfM = X.mat("#111827", { r: 0.6 });
  for (let i = 0; i < 10; i++) { const a = i * 2.4, y = RY0 + 0.1 + (i / 9) * (RY1 - RY0 - 0.2), p = rod(X, 0.02, perfM); seg(p, BX + Math.cos(a) * 0.2, y, Math.abs(Math.sin(a)) * 0.2, BX + Math.cos(a) * 0.42, y - 0.02, Math.abs(Math.sin(a)) * 0.42); X.g.add(p); }
  const arM = X.mat("#f59e0b", { r: 0.4, e: "#b45309" }), arws = [];
  for (let i = 0; i < 7; i++) { const a = new T.Group(), sh = arrow(X, 0.3, arM, 0.025); sh.rotation.z = Math.PI / 2; a.add(sh); a.userData.ang = (i + 0.5) / 7 * Math.PI; a.rotation.y = -a.userData.ang; X.g.add(a); arws.push(a); }
  // хоолой доторх хий (instanced): хөөс / поршин / цагираг
  const NB = 70, bub = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), own(X, "#f8fafc", { op: 0.85, r: 0.15 }), NB); bub.renderOrder = 4; X.g.add(bub);
  const BP = Array.from({ length: NB }, (_, i) => ({ u: i / NB, x: (R.u() - 0.5) * 0.1, z: (R.u() - 0.5) * 0.1, s: R.r(0.6, 1.2) }));
  const glb = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), own(X, "#bae6fd", { op: 0.8 }), 24); glb.renderOrder = 4; X.g.add(glb);
  const GLP = Array.from({ length: 24 }, (_, i) => ({ u: i / 24, a: R.u() * TAU }));
  _m4.makeScale(1e-4, 1e-4, 1e-4); for (let i = 0; i < NB; i++) bub.setMatrixAt(i, _m4); for (let i = 0; i < 24; i++) glb.setMatrixAt(i, _m4);
  const tree = xtree(X); X.add(tree.g, BX, TOP, 0);
  const chk = new T.Group(); chk.position.set(BX + 0.95, TOP + 1.2, 0); X.g.add(chk);
  const chb = X.cyl(0.11, 0.11, 0.3, "#475569", { m: 0.7 }); chb.rotation.z = Math.PI / 2; chb.position.x = -0.15; chk.add(chb);
  const chn = X.cyl(0.04, 0.04, 0.22, "#9ca3af", { m: 0.8 }); chn.position.y = 0.08; chk.add(chn);
  const chw = new T.Mesh(new T.TorusGeometry(0.1, 0.02, 8, 18), X.mat("#111827")); chw.rotation.x = Math.PI / 2; chw.position.y = 0.3; chk.add(chw);
  X.tag(chk, "Тохируулдаг штуцер (Гилберт)");
  const gWH = gauge(X, { r: 0.18, max: 6, unit: "МПа", label: "p амны" }); gWH.g.position.set(BX + 0.6, TOP + 1.6, 0.05); X.g.add(gWH.g);
  const scrB = X.screen(1.0, 0.34, { px: 300, bg: "#071018", fg: "#7dffb2" }); scrB.mesh.position.set(BX - 0.75, RY1 + 0.3, 0.35); X.g.add(scrB.mesh); X.tag(scrB.mesh, "Гүний манометр (p_wf)");
  // сепаратор, хий шахах компрессор
  const SX = 3.0, SZ = 1.1, sep = new T.Group(); X.add(sep, SX, 0, SZ);
  sep.add(X.cyl(0.5, 0.5, 2.6, "#e2e8f0", { m: 0.4, r: 0.35, seg: 28 })); const sh2 = X.sphere(0.5, "#e2e8f0", { m: 0.4, r: 0.35 }); sh2.position.y = 2.6; sh2.scale.y = 0.5; sep.add(sh2);
  const lg1 = X.cyl(0.06, 0.06, 1.6, X.glass, { seg: 12, open: true }); lg1.position.set(0.45, 0.3, 0.3); lg1.renderOrder = 2; sep.add(lg1);
  const sw_ = X.cyl(0.05, 0.05, 1, own(X, "#60a5fa", { op: 0.8 }), { seg: 10 }); sw_.position.set(0.45, 0.3, 0.3); sep.add(sw_); const so_ = X.cyl(0.05, 0.05, 1, own(X, "#b45309", { op: 0.85 }), { seg: 10 }); so_.position.set(0.45, 0.3, 0.3); sep.add(so_);
  const sdev = X.device({ w: 1.0, h: 0.6, d: 0.3, color: "#0f172a", screen: { w: 0.88, h: 0.36, y: 0.32, bg: "#071018", fg: "#7dffb2", px: 300 } }); sdev.g.position.set(0, 2.0, 0.5); sep.add(sdev.g);
  X.tag(sep, "Туршилтын сепаратор (тос/ус/хий хэмжүүр, түвшний шил)");
  pipe(X, [[BX + 1.1, TOP + 1.2, 0], [BX + 1.6, TOP + 1.0, 0.9], [BX + 3.4, TOP + 0.3, 1.0], [BX + 3.55, TOP - 0.4, 1.05], [BX + 3.6, 1.6, 1.1], [SX - 0.8, 1.8, SZ], [SX - 0.5, 1.8, SZ]], 0.045, "#64748b");
  const comp = X.rbox(1.2, 0.8, 0.8, 0.06, "#0369a1", { r: 0.5 }); X.add(comp, 4.2, 0, -1.2); X.tag(comp, "Хий шахах компрессор (газлифт)");
  const glv = valve(X, { c: "#0ea5e9" }); glv.g.position.set(BX - 0.9, TOP + 0.55, 0.3); X.g.add(glv.g);
  pipe(X, [[4.2, 0.8, -1.2], [2.2, 1.0, -1.25], [BX + 3.9, TOP - 0.2, -1.2], [BX + 1, TOP + 0.6, -1.0], [BX - 0.9, TOP + 0.45, 0.0], [BX - 0.9, TOP + 0.45, 0.3], [BX - 0.22, TOP + 0.35, 0.05]], 0.03, "#0ea5e9", { r: 0.4, m: 0.2 });
  const mon = X.monitor({ w: 3.2, h: 1.9 }); X.add(mon.g, 5.4, 0, -1.6, -0.35); X.tag(mon.g, "Зангилааны шинжилгээ: IPR ∩ VLP, хоолой дахь даралтын профиль");
  X.label("Шахуургын хоолой", [BX + 0.5, 3.0, 0.3]); X.label("Давхарга", [BX - 2.4, RY1 + 0.15, BD / 2]); X.label("Штуцер", [BX + 0.95, TOP + 1.65, 0]); X.label("Сепаратор", [SX, 3.3, SZ]);
  const lblS = X.label("", [BX, TOP + 2.4, 0.2], { cls: "big" });

  /* ---- төлөв ---- */
  let tests = [], fitJ = null, sweep = null, testing = null, qNow = 0, sepO = 0, sepW = 0, drawT = 0;
  function plot() {
    const ipr = []; for (let i = 0; i <= 40; i++) { const pw = pp.pr * (1 - i / 40); ipr.push([+qIPR(pw).toFixed(2), +pw.toFixed(3)]); }
    X.plotSet(0, ipr); X.plotSet(1, vlpCurve(() => pp.pwh)); X.plotSet(2, vlpCurve(pwhOf));
    if (fitJ) { const o = [], sv = pp.J; pp.J = fitJ; for (let i = 0; i <= 40; i++) { const pw = pp.pr * (1 - i / 40); o.push([+qIPR(pw).toFixed(2), +pw.toFixed(3)]); } pp.J = sv; X.plotSet(3, o); } else X.plotSet(3, []);
    X.plotSet(4, OP ? [[+OP.q.toFixed(2), +OP.pwf.toFixed(3)]] : []);
    if (sweep) sweep.forEach((s, i) => X.plotSet(5 + i, s.curve)); else for (let i = 0; i < 3; i++) X.plotSet(5 + i, []);
    for (let i = 0; i < 8; i++) X.plotSet(8 + i, tests[i] ? [[tests[i].q, tests[i].pwf]] : []);
  }
  function chartInit() {
    const ser = [{ n: "IPR (Вогель)", c: "#2563eb" }, { n: "VLP (p_wh)", c: "#e11d48" }, { n: "VLP + штуцер", c: "#f59e0b" }, { n: "IPR (тестээр)", c: "#16a34a" }, { n: "ажлын цэг", c: "#7c3aed" }];
    for (let i = 0; i < 3; i++) ser.push({ n: "", c: ["#94a3b8", "#64748b", "#334155"][i] }); for (let i = 0; i < 8; i++) ser.push({ n: "", c: "#0f172a" });
    X.chartCfg({ x: "q, м³/хон (шингэн)", y: "p_wf, МПа", type: "line", series: ser, xr: null, yr: [0, Math.max(30, pp.pr + 2)] });
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const ipr = [], qm = qmax(); for (let i = 0; i <= 30; i++) { const pw = pp.pr * (1 - i / 30); ipr.push([qIPR(pw), pw]); }
    gplot(c, 8, 44, W * 0.6 - 8, H - 54, [{ pts: ipr, c: "#60a5fa", w: 3 }, { pts: vlpCurve(pwhOf), c: "#fbbf24", w: 3 }, { pts: tests.map((t) => [t.q, t.pwf]), c: "#e2e8f0", line: false, dots: 5 }, { pts: OP ? [[OP.q, OP.pwf]] : [], c: "#f43f5e", line: false, dots: 9 }], { dark: true, fs: 17, xr: [0, qm * 1.25], yr: [0, pp.pr * 1.15 + 2], xl: "q, м³/хон", yl: "p_wf, МПа" });
    txt(c, "IPR ∩ VLP", 90, 22, { f: F(26, 800), c: "#e2e8f0" });
    const pr = []; for (let i = 0; i <= NSEG; i++) pr.push([prof.p[i], i / NSEG * pp.L]);
    gplot(c, W * 0.6 + 8, 44, W * 0.4 - 16, H - 54, [{ pts: pr, c: "#34d399", w: 3 }], { dark: true, fs: 16, revy: true, yr: [0, pp.L], xl: "p, МПа", yl: "гүн, м" });
    txt(c, OP ? `${OP.stable ? "тогтвортой" : "ТОГТВОРГҮЙ"} · ${RG[prof.reg[NSEG]]}` : "ФОНТАН ЗОГССОН", W * 0.6 + 20, 22, { f: F(22, 800), c: OP ? (OP.stable ? "#86efac" : "#fbbf24") : "#f87171" });
    mon.refresh();
  }
  function suggest() { if (OP && OP.stable) return "Байгалийн фонтан"; if (pp.gl > 0 && OP) return "Газлифт (ажиллаж байна)"; return pp.wc > 0.7 || qmax() > 150 ? "ЭЦН (их шингэн)" : pp.pr < 12 ? "ШГН (савлуур)" : "Газлифт"; }
  function summary() {
    const parts = [];
    if (OP) parts.push(`Ажлын цэг: <b>q = ${OP.q.toFixed(1)} м³/хон</b>, p<sub>wf</sub> = ${OP.pwf.toFixed(2)} МПа, p<sub>wh</sub> = ${OP.pwh.toFixed(2)} МПа (${pChoke(OP.q) > pp.pwh ? "штуцер хязгаарлаж байна" : "шугамын даралт"}); депресс ${(pp.pr - OP.pwf).toFixed(2)} МПа. ${OP.stable ? "VLP-ийн минимумаас баруун тал — тогтвортой." : `⚠️ VLP-ийн минимумаас (q ≈ ${VMIN.q.toFixed(0)} м³/хон) зүүн тал — шингэн хуримтлагдаж, «heading» горимд орно.`}`);
    else parts.push(`<b>IPR ба VLP огтлолцохгүй — цооног байгалийн аргаар урсахгүй</b> (VLP-ийн минимум ${VMIN.p.toFixed(1)} МПа &gt; IPR). Санал: ${suggest()}.`);
    parts.push(`J = ${pp.J.toFixed(2)} м³/хон/МПа (скинтэй), q<sub>b</sub> = ${qb().toFixed(1)}, q<sub>max</sub> (AOF) = ${qmax().toFixed(1)} м³/хон.` + (fitJ ? ` Туршилтаар J = <b>${fitJ.toFixed(2)}</b> (${((fitJ / pp.J - 1) * 100).toFixed(1)} %).` : ""));
    if (sweep) parts.push("Хоолойн хэмжээ: " + sweep.map((s) => `Ø${s.id} мм → ${s.q != null ? s.q.toFixed(1) + " м³/хон" : "урсахгүй"}`).join("; ") + ".");
    if (pp.wc > 0.6 && !OP) parts.push("💡 Усжилт өсөхөд хольцын нягт нэмэгдэж VLP дээшилнэ — хиймэл өргөлтөд шилжих үе.");
    X.result(parts.join("<br>"));
  }
  function upd() { solve(); plot(); drawMon(); summary(); placeFlow(); }
  function placeFlow() {
    mand.position.y = yOf(0.8 * pp.L) - 0.15; const ga = pp.gl > 0; ann.visible = ga; ann.position.y = yOf(0.8 * pp.L); ann.scale.y = TOP - ann.position.y; glv.set(ga);
    chw.rotation.z = pp.ch / 20 * TAU;
  }
  function flowTest() {
    if (testing) return; if (tests.length >= 8) { X.note("8 туршилт хүрлээ — «Эхнээс» дарна уу", true); return; }
    testing = { t: 0, dur: R.r(10, 20), q0: qNow }; X.act("test", { on: true, n: "Тогтворжиж байна…" }); X.note(`Штуцер ${pp.ch} мм — горим тогтворжиж байна`);
  }
  function finishTest() {
    const q = OP ? OP.q * (1 + R.n(0.015)) : 0, pwf = OP ? OP.pwf + R.n(0.04) : pp.pr - 0.0, pwh = OP ? OP.pwh + R.n(0.02) : 0;
    tests.push({ ch: pp.ch, q: +q.toFixed(2), pwf: +pwf.toFixed(3), pwh: +pwh.toFixed(3) }); X.row([pp.ch, +q.toFixed(1), +pwf.toFixed(2), +pwh.toFixed(2), +(pp.wc * 100).toFixed(0), +(pp.pr - pwf).toFixed(2)]);
    testing = null; X.act("test", { on: false, n: "Горимын туршилт" }); X.step(0); if (tests.length >= 3) X.step(1); plot(); drawMon(); X.sync();
    if (!OP) X.note("Цооног урсахгүй байна — дебит 0", true);
  }
  function fitIPR() {
    const T2 = tests.filter((t) => t.q > 0.5); if (T2.length < 2) { X.note("Дор хаяж 2 өөр штуцерын туршилт хэрэгтэй", true); return; }
    const sv = pp.J; pp.J = 1; let a = 0, b = 0; for (const t of T2) { const g = qIPR(t.pwf); a += t.q * g; b += g * g; } pp.J = sv; fitJ = a / b; X.step(1); X.step(2); plot(); summary(); X.sync();
  }
  function doSweep() {
    const id0 = X.p.id; sweep = [];
    for (const id of ["50.3", "62", "76"]) { X.p.id = id; solve(); sweep.push({ id, q: OP ? OP.q : null, curve: vlpCurve(pwhOf) }); }
    X.p.id = id0; upd(); X.step(2); X.step(3);
  }

  const I = {
    title: "Цооногийн бүтээмж: урсацын муруй (IPR, Вогель), өргөх хоолойн муруй (VLP), зангилааны шинжилгээ",
    goal: "Олон горимын туршилтын (дебит – ёроолын даралт) өгөгдлөөр <b>бүтээмжийн коэффициент J</b> ба Вогелийн <b>IPR</b> муруйг байгуулах; шахуургын хоолойн диаметр, амны даралт, усжилт, хийн хүчин зүйлээс хамаарах <b>VLP</b> муруйтай огтлолцуулж ажлын цэгийг олох; скин, давхаргын даралтын уналт, хоолойн хэмжээ, газлифтийн нөлөөг үнэлж олборлолтын аргыг сонгох.",
    kit: ["Олборлох цооногийн загвар (тунгалаг шахуургын хоолой, хий-шингэний урсгал харагдана)", "Амны штуцер, манометр", "Гүний манометр", "Сепаратор, дебит хэмжигч", "Хий шахах шугам (газлифтийн хавхлага)", "Зангилааны шинжилгээний программ"],
    theory: "<p><b>Урсац (IPR).</b> p<sub>wf</sub> ≥ P<sub>b</sub> үед <b>q = J·(p<sub>r</sub> − p<sub>wf</sub>)</b>; Дарсийн J = 2π·k·h/(B·μ·(ln(r<sub>e</sub>/r<sub>w</sub>) − 0.75 + s)) (талбайн нэгжид k·h/(141.2·B·μ·(…))). Скин J-г (ln(r<sub>e</sub>/r<sub>w</sub>) − 0.75)/(ln(r<sub>e</sub>/r<sub>w</sub>) − 0.75 + s) дахин бууруулна (Стэндингийн FE; энд ln − 0.75 ≈ 7). <b>Вогель</b> (p<sub>r</sub> ≤ P<sub>b</sub>): q/q<sub>max</sub> = 1 − 0.2·(p<sub>wf</sub>/p<sub>r</sub>) − 0.8·(p<sub>wf</sub>/p<sub>r</sub>)²; нийлмэл (p<sub>r</sub> &gt; P<sub>b</sub>): q<sub>b</sub> = J·(p<sub>r</sub> − P<sub>b</sub>), <b>q<sub>max</sub> = q<sub>b</sub> + J·P<sub>b</sub>/1.8</b>. Фетковичийн хэлбэр: q = C·(p<sub>r</sub>² − p<sub>wf</sub>²)<sup>n</sup>.</p>" +
      "<p><b>Өргөлт (VLP).</b> p<sub>wf</sub> = p<sub>wh</sub> + ∫(ρ<sub>m</sub>·g + f·ρ<sub>m</sub>·v²/(2d))dz, хольцын нягт <b>ρ<sub>m</sub> = ρ<sub>L</sub>·H<sub>L</sub> + ρ<sub>g</sub>·(1 − H<sub>L</sub>)</b>. Энд 50 сегментээр амнаас доош алхаж, сегмент бүрд Стэндингийн R<sub>s</sub>(p), B<sub>o</sub>, хийн B<sub>g</sub> = Z·T·p<sub>sc</sub>/(p·T<sub>sc</sub>), дрейф-флаксын hold-up H<sub>L</sub> = 1 − v<sub>sg</sub>/(C<sub>0</sub>·v<sub>m</sub> + v<sub>d</sub>) (C<sub>0</sub> = 1.2; хөөсөнд v<sub>d</sub> = 1.53·(gσΔρ/ρ<sub>L</sub>²)<sup>¼</sup>, поршинд 0.35·√(gdΔρ/ρ<sub>L</sub>)), цагираган горимд хальтралтгүй, үрэлтийн f — Свами–Жайн.</p>" +
      "<p><b>Ажлын цэг</b> = IPR ∩ VLP; VLP-ийн минимумаас зүүн тал — шингэн хуримтлалын/«heading»-ийн тогтворгүй муж. <b>Газлифт</b> ρ<sub>m</sub>-г бууруулж оновчтой GLR хүртэл дебитийг өсгөнө. <b>Штуцер (Гилберт):</b> p<sub>wh</sub> = 435·R<sup>0.546</sup>·q/S<sup>1.89</sup> (psi, R — Мфут³/барр, q — барр/хон, S — 1/64 дюйм).</p>",
    safety: "Амны тоноглолын даралтын ангиллыг хэтрүүлэхгүй; штуцер солихдоо шугамыг хааж даралтыг суллах; хий шахах шугам өндөр даралттай.",
    steps: ["Штуцерийг 3–4 хэмжээгээр сольж тогтворжсон дебит, ёроолын даралтыг бүртгэнэ", "J, qmax-ийг тооцож IPR муруйг байгуулна", "Хоолойн диаметр, амны даралтаар VLP муруйг байгуулна", "Ажлын цэгийг олж хэмжсэн дебиттэй тулгана", "Скин, усжилт, давхаргын даралт өөрчлөгдөхөд ажлын цэг хэрхэн шилжихийг судална", "Фонтан зогсох нөхцөлд газлифт / гүний насос сонгоно"],
    params: [
      { k: "pr", n: "Давхаргын даралт pr", u: "МПа", min: 8, max: 30, step: 0.5, v: 18 },
      { k: "pb", n: "Ханалтын даралт Pb", u: "МПа", min: 2, max: 20, step: 0.5, v: 9 },
      { k: "J", n: "Бүтээмжийн коэф. J (s = 0)", u: "м³/хон/МПа", min: 1, max: 40, step: 0.5, v: 8 },
      { k: "skin", n: "Скин s", u: "", min: -4, max: 15, step: 0.5, v: 2 },
      { k: "id", n: "Хоолойн дотоод диаметр", opts: [["50.3", "50.3 мм (2⅜″)"], ["62", "62 мм (2⅞″)"], ["76", "76 мм (3½″)"]], v: "62" },
      { k: "dep", n: "Цооногийн гүн", u: "м", min: 1000, max: 3000, step: 50, v: 2100 },
      { k: "pwh", n: "Шугамын (амны) даралт pwh", u: "МПа", min: 0.5, max: 5, step: 0.1, v: 1.2 },
      { k: "wc", n: "Усжилт", u: "%", min: 0, max: 95, step: 1, v: 10 },
      { k: "gor", n: "Хийн хүчин зүйл GOR", u: "м³/м³", min: 10, max: 300, step: 5, v: 150 },
      { k: "gl", n: "Газлифтийн хий", u: "10³ м³/хон", min: 0, max: 40, step: 1, v: 0 },
      { k: "ch", n: "Штуцер", u: "мм", min: 4, max: 20, step: 1, v: 8 },
    ],
    actions: [{ k: "test", n: "Горимын туршилт", pri: true, icon: "play" }, { k: "fit", n: "IPR байгуулах (тестээр)", icon: "pen" }, { k: "sweep", n: "Хоолойн хэмжээ харьцуулах" }, { k: "dep", n: "Давхаргын даралт −1 МПа" }, { k: "gl", n: "Газлифт асаах/унтраах" }],
    chart: { x: "q, м³/хон (шингэн)", y: "p_wf, МПа", type: "line", series: [{ n: "IPR (Вогель)", c: "#2563eb" }, { n: "VLP (p_wh)", c: "#e11d48" }], yr: [0, 30] },
    cols: ["Штуцер, мм", "q, м³/хон", "pwf, МПа", "pwh, МПа", "Усжилт, %", "Δp, МПа"],
    view: { pos: [1.4, 7.6, 13.4], target: [-0.8, 2.6, 0] },
    reset() { tests = []; fitJ = null; sweep = null; testing = null; X.clearRows(); X.act("test", { on: false, n: "Горимын туршилт" }); R.seed(hseed("ipr")); pp = P(); chartInit(); upd(); qNow = OP ? OP.q : 0; },
    onParam(k) {
      if (k !== "ch" && k !== "gl") { sweep = sweep && k === "id" ? sweep : null; }
      if (k === "pr" || k === "pb" || k === "J" || k === "skin") { fitJ = null; if (tests.length) { tests = []; X.clearRows(); X.note("Давхаргын шинж өөрчлөгдсөн — туршилтын цэгүүд шинэчлэгдэнэ", true); } X.step(4); }
      if (k === "wc" || k === "gl") X.step(4);
      if (k === "pr") chartInit(); upd();
      if (!OP && (k === "gl" || k === "wc")) X.step(5);
    },
    onAction(k) {
      if (k === "test") flowTest();
      else if (k === "fit") fitIPR();
      else if (k === "sweep") doSweep();
      else if (k === "dep") { if (+X.p.pr - 1 < 8) { X.note("Доод хязгаар 8 МПа", true); return; } X.setParam("pr", +X.p.pr - 1); I.onParam("pr"); X.note(`Давхаргын даралт ${X.p.pr} МПа болж буурав`); }
      else if (k === "gl") { X.setParam("gl", +X.p.gl > 0 ? 0 : 15); upd(); X.step(5); X.note(+X.p.gl > 0 ? "Газлифт: 15·10³ м³/хон хий шахаж байна" : "Газлифт унтарсан"); }
    },
    tick(dt, t) {
      const target = OP ? OP.q : 0, unst = OP && OP.q < VMIN.q * 1.3, sl = unst ? 0.08 : OP ? 0.03 : 0;
      qNow += (target - qNow) * Math.min(1, dt / 4); const qs = Math.max(0, qNow * (1 + sl * Math.sin(t * 2.1) * Math.sin(t * 0.7 + 1)));
      if (testing) { testing.t += dt; if (testing.t >= testing.dur) finishTest(); }
      // хоолой доторх урсгал
      const yb = RY1, yt = TOP + 1.0, vm = OP ? prof.vm[NSEG >> 1] : 0, sp = clamp(vm * 0.18, 0, 1.2) * (qs / Math.max(target, 1e-3) || 0);
      for (let i = 0; i < NB; i++) {
        const b = BP[i]; b.u = (b.u + dt * sp * (0.6 + 0.4 * b.s) / (yt - yb)) % 1; const y = yb + b.u * (yt - yb), zi = clamp(Math.round((TOP - 0.1 - y) / (TOP - 0.1 - yb) * NSEG), 0, NSEG), rg = OP ? prof.reg[zi] : 3, hl = prof.HL[zi];
        let sx = 0.012 * b.s, sy = sx; if (rg === 1) { sx = 0.07; sy = 0.12 + (1 - hl) * 0.25; if (i % 3) sx = sy = 0; } else if (rg === 2) { sx = 0.06; sy = 0.25; if (i % 2) sx = sy = 0; } else if (rg === 3 || !OP) sx = sy = 0; else sx = sy = (0.01 + (1 - hl) * 0.03) * b.s;
        _p3.set(BX + (rg === 0 ? b.x * 0.9 : 0), y, rg === 0 ? b.z * 0.9 : 0); _s3.set(sx || 1e-4, sy || 1e-4, sx || 1e-4); _q.identity(); _m4.compose(_p3, _q, _s3); bub.setMatrixAt(i, _m4);
      }
      bub.instanceMatrix.needsUpdate = true;
      const ga = pp.gl > 0, ym = yOf(0.8 * pp.L); for (let i = 0; i < 24; i++) { const g = GLP[i]; g.u = (g.u + dt * 0.6) % 1; const y = ym + 0.1 + g.u * 0.35, s = ga ? 0.018 : 1e-4; _p3.set(BX + 0.12 - g.u * 0.1, y, Math.sin(g.a) * 0.03); _s3.set(s, s, s); _q.identity(); _m4.compose(_p3, _q, _s3); glb.setMatrixAt(i, _m4); }
      glb.instanceMatrix.needsUpdate = true;
      arws.forEach((a, i) => { const u = (t * 0.35 + i * 0.29) % 1, rr = 2.4 - u * 2.0; a.position.set(BX + Math.cos(a.userData.ang) * rr, RY1 + 0.04, Math.sin(a.userData.ang) * rr * 0.55); a.visible = qs > 1; });
      // сепаратор
      sepO = clamp(sepO + dt * qs * (1 - pp.wc) / 4000, 0, 0.55); sepW = clamp(sepW + dt * qs * pp.wc / 4000, 0, 0.5); if (sepO + sepW > 0.9) { sepO *= 0.5; sepW *= 0.5; }
      sw_.scale.y = Math.max(0.001, sepW * 1.6); so_.scale.y = Math.max(0.001, sepO * 1.6); so_.position.y = 0.3 + sepW * 1.6;
      gWH.set(OP ? OP.pwh * (1 + sl * 0.5 * Math.sin(t * 2.1)) : pp.pwh);
      drawT += dt; if (drawT > 0.2) { drawT = 0;
        setL(scrB, [`p_wf ${(OP ? OP.pwf : pp.pr).toFixed(2)} МПа`, `T ${(20 + 0.03 * pp.L).toFixed(0)} °C`]);
        setL(sdev.scr, [`q_ш ${qs.toFixed(1)} м³/хон`, `тос ${(qs * (1 - pp.wc)).toFixed(1)} · ус ${(qs * pp.wc).toFixed(1)}`]);
        setL(lblS, testing ? `Тогтворжилт ${testing.t.toFixed(0)}/${testing.dur.toFixed(0)} с · q ${qs.toFixed(1)}` : OP ? `${RG[prof.reg[NSEG]]} (ёроол) · ${RG[prof.reg[0]]} (ам)` : "Фонтан зогссон");
      }
    },
    read() {
      const q = OP ? OP.q : 0, qo = q * (1 - pp.wc), rs = Rs(pp.pwh);
      return [["q тос / ус", `${qo.toFixed(1)} / ${(q * pp.wc).toFixed(1)}`, "м³/хон"], ["q хий", ((qo * pp.gor + pp.gl) / 1000).toFixed(2), "10³ м³/хон"], ["p_wf", OP ? OP.pwf.toFixed(2) : "—", "МПа"], ["p_wh", OP ? OP.pwh.toFixed(2) : pp.pwh.toFixed(2), "МПа"], ["Депресс", OP ? (pp.pr - OP.pwf).toFixed(2) : "—", "МПа"],
        ["J (скинтэй)", pp.J.toFixed(2), "м³/хон/МПа"], ["q_max (AOF)", qmax().toFixed(1), "м³/хон"], ["Ажлын q", OP ? OP.q.toFixed(1) : "урсахгүй", "м³/хон"], ["Горим (ёроол/ам)", OP ? `${RG[prof.reg[NSEG]].split(" ")[0]} / ${RG[prof.reg[0]].split(" ")[0]}` : "—"],
        ["Тогтвортой байдал", OP ? (OP.stable ? "тогтвортой" : "heading эрсдэлтэй (VLP min-ээс зүүн)") : "фонтан зогссон"], ["VLP минимум", `${VMIN.q.toFixed(0)} м³/хон · ${VMIN.p.toFixed(1)} МПа`], ["Санал", suggest()], ["Rs (амны)", rs.toFixed(0), "м³/м³"]];
    },
    busy: () => !!testing,
    snap: () => ({ tests, fitJ, sweep: sweep ? sweep.map((s) => ({ id: s.id, q: s.q })) : null }),
    load(s) { if (!s) return; tests = s.tests || []; fitJ = s.fitJ ?? null; if (s.sweep) doSweep(); else upd(); },
  };
  return I;
};


/* ======================= 8. ШТАНГАТ ГҮНИЙ НАСОС (САВЛУУР) ======================= */
PE.srp = (X) => {
  // савлуурын 4 холбоост механизм (API C-228D-173-74 загварын харьцаа, дюйм): A, C, I, P, H, G, R
  const GA = 111, GC = 96.05, GI = 96, GP = 114, GH = 228.5, GG = 114.5, GR = 37;
  const ES = 2.06e11, RHOS = 7850, NE = 20, DTS = 0.002, R = mkRng(1);
  const RODS = { 19: { d: 19.05, A: 2.85e-4, w: 2.3 }, 22: { d: 22.2, A: 3.88e-4, w: 3.1 } };
  const CONDN = { normal: "Хэвийн", gas: "Хийн нөлөө", pound: "Шингэн дутах (fluid pound)", tv: "Шахах (TV) хавхлагын алдагдал", sv: "Сорох (SV) хавхлагын алдагдал", part: "Штанг тасарсан", wax: "Парафин (үрэлт)" };
  const NK = 720, PSI = new Float64Array(NK), XPR = new Float64Array(NK), TFK = new Float64Array(NK);
  let psiMin = 0, psiMax = 0, thB = 0, kS = 1;
  function solvePsi(th) {
    const kx = -GI + GR * Math.cos(th), ky = GG + GR * Math.sin(th), f = (ps) => { const ex = -GC * Math.cos(ps) - kx, ey = GH - GC * Math.sin(ps) - ky; return ex * ex + ey * ey - GP * GP; };
    return bisect(f, -0.9, 0.9, 40);
  }
  function kin() {
    psiMin = 9; psiMax = -9; for (let i = 0; i < NK; i++) { const p = solvePsi(i / NK * TAU); PSI[i] = p; if (p < psiMin) { psiMin = p; thB = i / NK * TAU; } psiMax = Math.max(psiMax, p); }
    kS = +X.p.S / (GA * 0.0254 * (psiMax - psiMin));
    for (let i = 0; i < NK; i++) XPR[i] = kS * GA * 0.0254 * (PSI[i] - psiMin);
    for (let i = 0; i < NK; i++) TFK[i] = (XPR[(i + 1) % NK] - XPR[(i + NK - 1) % NK]) / (2 * TAU / NK);
  }
  const kAt = (A, th) => { const f = ((th % TAU) + TAU) % TAU / TAU * NK, i = Math.floor(f) % NK, j = (i + 1) % NK, w = f - Math.floor(f); return A[i] * (1 - w) + A[j] * w; };

  /* ---- штанг, насосны загвар ---- */
  const u = new Float64Array(NE + 1), v = new Float64Array(NE + 1), mN = new Float64Array(NE + 1), kE = new Float64Array(NE), wB = new Float64Array(NE + 1), AE = new Float64Array(NE), TE = new Float64Array(NE);
  let S = null, cond = "normal", hidCond = null;
  function setup() {
    const L = +X.p.L, hd = Math.min(+X.p.hd, L - 5), wc = +X.p.wc / 100, rho = 850 * (1 - wc) + 1080 * wc, Ap = Math.PI * (+X.p.pl / 1000) ** 2 / 4, dz = L / NE;
    cond = hidCond || X.p.cond;
    const part = cond === "part", ne = part ? 9 : NE, rf = rho / RHOS;
    for (let e = 0; e < NE; e++) { const r = X.p.rod === "t2219" ? RODS[e < NE * 0.45 ? 22 : 19] : RODS[X.p.rod]; AE[e] = r.A; kE[e] = ES * r.A / dz; TE[e] = r.w; }
    mN.fill(0); wB.fill(0); for (let e = 0; e < NE; e++) { const m = TE[e] * dz; mN[e] += m / 2; mN[e + 1] += m / 2; }
    for (let i = 0; i <= NE; i++) wB[i] = mN[i] * GW * (1 - rf);
    const pd = rho * GW * L / 1e6 + 0.5, pin = rho * GW * (L - hd) / 1e6 + 0.3, Fo = Ap * (pd - pin) * 1e6;
    let Wr = 0, Wrf = 0, erS = 0; for (let e = 0; e < NE; e++) { Wr += TE[e] * dz * GW; erS += dz / (ES * AE[e]); } Wrf = Wr * (1 - rf);
    const er = Fo * erS, et = X.p.anch ? 0 : Fo * L / (ES * 1.16e-3), N = +X.p.N, Sx = +X.p.S, alpha = Sx * N * N / 1790;
    const qcap = cond === "pound" ? 0.5 * Ap * Sx * N * 1440 : Math.max(0.5, 0.12 * (L - hd)), sup = qcap / (1440 * N * Ap);
    const gf = cond === "gas" ? Math.max(0.45, +X.p.gas / 100) : +X.p.gas / 100;
    S = { L, hd, wc, rho, Ap, pd, pin, Fo, Wr, Wrf, er, et, alpha, ne, sup, gf, N, Sx, part,
      PPm: Fo + Wr * (1 + alpha), MPm: Wr * (1 - alpha - 0.127 * rho / 1000), cTV: cond === "tv" ? 0.22 : 0, cSV: cond === "sv" ? 0.18 : 0, fw: cond === "wax" ? 260 : 0, plow: 0.25 };
    // статик тэнцвэр (шингэний ачааны тал)
    let T = Fo * 0.5; u[NE] = 0; for (let i = NE - 1; i >= 0; i--) { T += wB[i + 1]; u[i] = u[i + 1] - T / kE[i]; }
    const o = u[0] + kAt(XPR, th); for (let i = 0; i <= NE; i++) { u[i] -= o; v[i] = 0; }
    pc = { VL: 0.048, PV: S.pd * 0.002, pc: S.pd, Fp: Fo * 0.5, tv: false, sv: false, inS: 0, inNet: 0, yRef: null, ymin: 1e9, yb: 0 };
  }
  let pc = null;
  const UCL = 0.05, VGM = 0.002;
  // насосны камер: p·V = const хий + шингэн, хавхлагын логик
  function pump(yp, dt) {
    const s = S, c = pc; if (c.yRef == null) c.yRef = yp;
    const V = UCL + Math.max(-UCL * 0.7, yp - c.yRef);
    if (s.cTV && c.pc < s.pd) c.VL += s.cTV * dt * Math.sqrt(clamp((s.pd - c.pc) / s.pd, 0, 1));
    if (s.cSV && c.pc > s.pin) { const d = s.cSV * dt * Math.sqrt(clamp((c.pc - s.pin) / s.pd, 0, 1)); c.VL -= d; c.inNet -= d; }
    c.VL = clamp(c.VL, 0, V - VGM * 0.5);
    let Vg = Math.max(V - c.VL, VGM * 0.5); c.pc = c.PV / Vg; c.sv = false; c.tv = false;
    if (c.pc < s.pin) {
      const need = V - c.VL - c.PV / s.pin;
      if (need > 0) { if (c.inS < s.sup) { const dl = Math.min(need * (1 - s.gf), s.sup - c.inS); c.VL += dl; c.inS += dl; c.inNet += dl; c.PV += (need - dl) * s.pin; c.pc = s.pin; }
        else { const nl = V - c.VL - c.PV / s.plow; if (nl > 0) c.PV += nl * s.plow; c.pc = Math.max(s.plow, c.PV / Math.max(V - c.VL, VGM * 0.5)); } c.sv = true; }
    }
    Vg = Math.max(V - c.VL, VGM * 0.5); c.pc = Math.max(c.pc, c.PV / Vg);
    if (c.pc > s.pd) { if (V - c.VL > VGM) c.PV = s.pd * (V - c.VL); else { c.VL = V - VGM; c.PV = s.pd * VGM; } c.pc = s.pd; c.tv = true; }
    return s.Ap * (s.pd - c.pc) * 1e6;
  }
  /* ---- 3D ---- */
  const TOP = 2.4, WX = -0.3, BX = -2.5, sc = 0.0175, yOf = (z) => TOP - 0.1 - z / S.L * (TOP - 0.5);
  const blk = earthBlock(X, [{ y0: 0, y1: 0.55, kind: "sand", tag: "Бүтээмжит давхарга" }, { y0: 0.55, y1: 1.2, kind: "shale" }, { y0: 1.2, y1: 1.7, kind: "silt" }, { y0: 1.7, y1: 2.25, kind: "shale" }, { y0: 2.25, y1: TOP, kind: "soil", tag: "Хөрс" }], { w: 7.5, d: 3, wx: WX - BX, slot: 0.55 });
  X.add(blk, BX, 0, 0); shadow(blk);
  const csg = X.cyl(0.2, 0.2, TOP - 0.1, tubeMat(X, "#94a3b8", 0.3), { seg: 24, open: true }); csg.position.set(WX, 0.1, 0); csg.renderOrder = 2; X.g.add(csg); X.tag(csg, "Пайдлагын обсад (зүсэлт)");
  const tbg = X.cyl(0.085, 0.085, TOP + 0.2, X.glass, { seg: 18, open: true }); tbg.position.set(WX, 0.3, 0); tbg.renderOrder = 3; X.g.add(tbg); X.tag(tbg, "Шахуургын хоолой Ø73 мм");
  const flv = X.cyl(0.19, 0.19, 1, own(X, "#b45309", { op: 0.4 }), { seg: 24, open: true }); flv.position.set(WX, 0.1, 0); flv.renderOrder = 1; X.g.add(flv); X.tag(flv, "Хоолой хоорондын шингэний динамик түвшин");
  const rodM = X.mat("#cbd5e1", { m: 0.85, r: 0.3 }), rodS = X.cyl(0.025, 0.025, TOP - 0.45, rodM, { seg: 10 }); X.g.add(rodS); X.tag(rodS, "Штангийн цуваа");
  const dpump = X.cyl(0.075, 0.075, 0.35, "#64748b", { m: 0.7 }); dpump.position.set(WX, 0.25, 0); X.g.add(dpump); X.tag(dpump, "Гүний насос (L гүнд)");
  const ring = new T.Mesh(new T.TorusGeometry(0.15, 0.02, 6, 24), X.mat("#22d3ee", { e: "#0891b2" })); ring.rotation.x = Math.PI / 2; ring.visible = false; X.g.add(ring);
  const wh = new T.Group(); X.add(wh, WX, TOP, 0); wh.add(X.cyl(0.3, 0.3, 0.12, "#64748b", { m: 0.7 })); const tee = X.box(0.3, 0.25, 0.3, "#475569", { m: 0.6 }); tee.position.y = 0.12; wh.add(tee);
  const stb = X.cyl(0.12, 0.1, 0.25, "#b8a04a", { m: 0.8, r: 0.3 }); stb.position.y = 0.37; wh.add(stb); X.tag(stb, "Сальник (stuffing box)");
  const fl = X.cyl(0.05, 0.05, 0.6, "#64748b", { m: 0.7 }); fl.rotation.z = -Math.PI / 2; fl.position.set(0.15, 0.25, 0); wh.add(fl);
  // савлуурын машин
  const U = new T.Group(); X.add(U, WX, TOP, 0);
  const O = [-GA * sc, GH * sc], CC = [-(GA + GI) * sc, GG * sc], steel = X.mat("#475569", { m: 0.6, r: 0.4 }), yel = X.mat("#f59e0b", { m: 0.3, r: 0.45 });
  const base = X.box((GA + GI + 40) * sc - 0.4, 0.14, 0.9, steel); base.position.set(-(GA + GI + 40) * sc / 2 - 0.25, 0, 0); U.add(base);
  [[-0.38, 0.32], [0.38, 0.32], [-0.38, -0.32], [0.38, -0.32]].forEach(([dx, dz]) => { const l = rod(X, 0.05, yel); seg(l, O[0] + dx, 0.12, dz, O[0], O[1] - 0.08, dz * 0.25); U.add(l); });
  const sad = X.box(0.2, 0.16, 0.3, steel); sad.position.set(O[0], O[1] - 0.12, 0); U.add(sad);
  const beam = new T.Group(); beam.position.set(O[0], O[1], 0); U.add(beam);
  const bm = X.box((GA + GC) * sc, 0.2, 0.14, yel); bm.position.set(((GA - GC) / 2) * sc, -0.02, 0); beam.add(bm); X.tag(bm, "Балансир (walking beam)");
  const hs = new T.Shape(), Ra = GA * sc + 0.05; hs.absarc(0, 0, Ra, -0.47, 0.47, false); hs.absarc(0, 0, Ra - 0.28, 0.47, -0.47, true);
  const hh = new T.Mesh(new T.ExtrudeGeometry(hs, { depth: 0.24, bevelEnabled: false, curveSegments: 20 }), yel); hh.position.z = -0.12; beam.add(hh); X.tag(hh, "Толгой (horsehead)");
  const eqb = X.box(0.16, 0.16, 0.5, steel); eqb.position.set(-GC * sc, -0.16, 0); beam.add(eqb); X.tag(eqb, "Эквалайзер");
  const red = X.rbox(0.9, 0.75, 0.6, 0.05, "#334155", { r: 0.45 }); red.position.set(CC[0] + 0.05, CC[1] - 0.55, 0); U.add(red); X.tag(red, "Редуктор (228·10³ дюйм·фунт = 25.8 кН·м)");
  const rst = X.box(0.5, CC[1] - 0.55, 0.5, steel); rst.position.set(CC[0] + 0.05, 0, 0); U.add(rst);
  const crank = new T.Group(); crank.position.set(CC[0], CC[1], 0); U.add(crank);
  const cws = [];
  [-0.38, 0.38].forEach((z) => { const a = X.box(GR * sc * 2.1, 0.14, 0.06, steel); a.position.set(GR * sc * 0.5, -0.07, z); crank.add(a); const cw = X.box(0.42, 0.34, 0.1, "#1f2937", { m: 0.5, r: 0.5 }); cw.position.set(-0.3, -0.17, z); crank.add(cw); cws.push(cw); X.tag(cw, "Эсрэг жин (байрлалыг тохируулна)"); });
  const pit = [-0.32, 0.32].map(() => { const r = rod(X, 0.035, steel); U.add(r); return r; });
  const mot = X.cyl(0.22, 0.22, 0.55, "#1d4ed8", { m: 0.4, r: 0.4 }); mot.rotation.x = Math.PI / 2; mot.position.set(CC[0] - 0.85, 0.45, 0.1); U.add(mot); X.tag(mot, "Цахилгаан хөдөлгүүр");
  const msh = X.cyl(0.14, 0.14, 0.06, "#111827"); msh.rotation.x = Math.PI / 2; msh.position.set(CC[0] - 0.85, 0.45, 0.42); U.add(msh);
  const gsh = X.cyl(0.32, 0.32, 0.06, "#111827"); gsh.rotation.x = Math.PI / 2; gsh.position.set(CC[0] + 0.05, CC[1] - 0.45, 0.33); U.add(gsh);
  const belt = rod(X, 0.03, X.mat("#0f172a", { r: 0.8 })); seg(belt, CC[0] - 0.85, 0.45, 0.45, CC[0] + 0.05, CC[1] - 0.45, 0.36); U.add(belt);
  const bri = [-0.06, 0.06].map(() => { const r = rod(X, 0.012, X.mat("#111827", { m: 0.6 })); U.add(r); return r; });
  const carr = X.box(0.4, 0.06, 0.16, steel); U.add(carr); const lc = X.cyl(0.07, 0.07, 0.08, "#16a34a", { m: 0.4 }); U.add(lc); X.tag(lc, "Динамограф: ачааллын мэдрэгч (carrier bar дээр)");
  const prod = X.cyl(0.022, 0.022, 2.0, X.mat("#e5e7eb", { m: 0.95, r: 0.15 }), { seg: 12 }); U.add(prod); X.tag(prod, "Өнгөлсөн шток (polished rod)");
  // томруулсан насос (тунгалаг загвар)
  const PX = 3.3, PZ = 1.0, PY0 = 0.35, PH = 2.5, pm = new T.Group(); X.add(pm, PX, 0, PZ);
  pm.add(X.cyl(0.4, 0.45, 0.12, "#334155"));
  const bar = X.cyl(0.24, 0.24, PH, X.glass, { seg: 28, open: true }); bar.position.y = PY0; bar.renderOrder = 3; pm.add(bar); X.tag(bar, "Гүний насос (томруулсан): цилиндр, плунжер, хавхлагууд");
  const chL = X.cyl(0.22, 0.22, 1, own(X, "#b45309", { op: 0.6 }), { seg: 24 }); chL.position.y = PY0 + 0.25; chL.renderOrder = 2; pm.add(chL);
  const chG = X.cyl(0.22, 0.22, 1, own(X, "#e0f2fe", { op: 0.35 }), { seg: 24 }); chG.renderOrder = 2; pm.add(chG);
  const plg = new T.Group(); pm.add(plg); const plb = X.cyl(0.21, 0.21, 0.7, X.mat("#9ca3af", { m: 0.9, r: 0.2 }), { seg: 24 }); plg.add(plb); X.tag(plb, "Плунжер Ø" + "44 мм");
  const prd = X.cyl(0.04, 0.04, 1.2, rodM); prd.position.y = 0.7; plg.add(prd);
  const tvb = X.sphere(0.09, "#dc2626", { m: 0.4, seg: 16 }); plg.add(tvb); X.tag(tvb, "Шахах (travelling) хавхлагын бөмбөлөг");
  const svs = X.cyl(0.2, 0.2, 0.08, "#475569", { m: 0.7 }); svs.position.y = PY0 + 0.08; pm.add(svs);
  const svb = X.sphere(0.1, "#2563eb", { m: 0.4, seg: 16 }); pm.add(svb); X.tag(svb, "Сорох (standing) хавхлагын бөмбөлөг");
  const pmSc = X.screen(1.0, 0.3, { px: 300, bg: "#071018", fg: "#7dffb2" }); pmSc.mesh.position.set(0, PY0 + PH + 0.35, 0.05); pm.add(pmSc.mesh);
  const tank = new T.Group(); X.add(tank, 4.7, 0, 1.6); tank.add(X.cyl(0.55, 0.55, 1.6, own(X, "#cbd5e1", { op: 0.4, r: 0.2 }), { seg: 28, open: true })); const tl = X.cyl(0.53, 0.53, 1, own(X, "#78350f", { op: 0.85 }), { seg: 28 }); tank.add(tl); X.tag(tank, "Хэмжилтийн сав (дебит)");
  const echo = X.device({ w: 0.6, h: 0.35, d: 0.3, color: "#0f766e", screen: { w: 0.5, h: 0.2, y: 0.2, bg: "#071018", fg: "#5eead4", px: 200 } }); X.add(echo.g, WX + 0.6, TOP, 0.9); X.tag(echo.g, "Эхолот (шингэний түвшин хэмжигч)");
  const mon = X.monitor({ w: 3.0, h: 1.8 }); X.add(mon.g, 5.3, 0, -1.6, -0.35); X.tag(mon.g, "Динамограмм ба редукторын момент");
  X.label("Савлуур", [CC[0] + WX, TOP + 4.6, 0]); X.label("Насос (томруулсан)", [PX, PY0 + PH + 0.8, PZ]); X.label("Хэмжилтийн сав", [4.7, 1.9, 1.6]);
  const lblS = X.label("", [WX - 1.8, TOP + 5.3, 0.3], { cls: "big" });

  /* ---- төлөв, интеграц ---- */
  let run = false, th = 0, simT = 0, smpT = 0, cur = [], pcur = [], tcur = [], last = null, cards = 0, M = 0, tankV = 0, prodM = null, lvlM = null, echoT = -1, myst = false, drawT = 0, inStroke = 0, filC = [];
  const Mof = () => (0.35 + 1.3 * +X.p.cw / 100) * 72e3 * (+X.p.S / 2.5);
  function substep(dt) {
    const s = S, ne = s.ne, w = run ? TAU * s.N / 60 : 0, th0 = th; th += w * dt;
    const x0 = kAt(XPR, th), xOld = kAt(XPR, th0); u[0] = -x0; v[0] = -(x0 - xOld) / dt;
    const yb = -s.et * (1 - clamp(pc.Fp / s.Fo, 0, 1)), yp = -u[ne] - yb;
    pc.Fp = s.part ? 0 : pump(yp, dt);
    for (let i = 1; i <= ne; i++) {
      let F = wB[i] - kE[i - 1] * (u[i] - u[i - 1]) + (i < ne ? kE[i] * (u[i + 1] - u[i]) : pc.Fp);
      F -= 1.0 * mN[i] * v[i] + s.fw * Math.tanh(v[i] / 0.05);
      v[i] += F / mN[i] * dt;
    }
    for (let i = 1; i <= ne; i++) u[i] += v[i] * dt;
    const prl = kE[0] * (u[1] - u[0]);
    smpT += dt; if (smpT >= 0.025 && run) { smpT = 0; cur.push([x0, prl / 1000 + R.n(0.3)]); pcur.push([yp, pc.Fp / 1000]); tcur.push([th, prl]); }
    pc.ymin = Math.min(pc.ymin, yp);
    // цохилтын төгсгөл (доод цэг)
    if (run && Math.floor((th - thB) / TAU) !== Math.floor((th0 - thB) / TAU)) endStroke();
    return prl;
  }
  let prlNow = 0;
  function endStroke() {
    const s = S; pc.yRef = pc.ymin; pc.ymin = 1e9;
    if (skipC) { skipC = false; pc.inS = 0; pc.inNet = 0; cur = []; pcur = []; tcur = []; return; } const fill = s.sup > 0 ? clamp(pc.inS / Math.max(1e-3, Math.max(...pcur.map((p) => p[0])) - Math.min(...pcur.map((p) => p[0]))), 0, 1) : 0;
    const qn = pc.inNet * s.Ap * s.N * 1440; pc.inS = 0; pc.inNet = 0;
    if (cur.length > 20) {
      let PP = -1e9, MP = 1e9, ar = 0; for (let i = 0; i < cur.length; i++) { const a = cur[i], b = cur[(i + 1) % cur.length]; PP = Math.max(PP, a[1]); MP = Math.min(MP, a[1]); ar += a[0] * b[1] - b[0] * a[1]; }
      const xs = pcur.map((p) => p[0]), Sp = Math.max(...xs) - Math.min(...xs), work = Math.abs(ar) / 2 * 1000, prhp = work * s.N / 60 / 1000;
      tcHold = tcur; M = Mof(); const tq = torque(tcur, M), Qth = s.Ap * Sp * s.N * 1440, hyd = Math.max(0, qn) * s.rho * GW * s.hd / 86400 / 1000;
      last = { card: cur, pcard: pcur, tcur, tq, PP, MP, Sp, prhp, Q: Math.max(0, qn), Qth, fill: s.part ? 0 : clamp(Math.max(0, qn) / Math.max(Qth, 1e-6), 0, 1), fillC: fill, hyd, eff: prhp > 0 ? hyd / (prhp / 0.8) : 0 };
      cards++; if (cards === 1) X.step(1); plotCard(); drawMon(); summary();
    }
    cur = []; pcur = []; tcur = [];
  }
  // редукторын цэвэр момент: T = TF·PRL − M·sin(θ − θb)
  function torque(tc, Mc) {
    let up = 0, dn = 0, mx = 0; const pts = [];
    for (const [t, prl] of tc) { const tf = kAt(TFK, t), Tn = tf * prl - Mc * Math.sin(t - thB); pts.push([((t - thB) % TAU + TAU) % TAU / D2R, Tn / 1000, tf * prl / 1000, Mc * Math.sin(t - thB) / 1000]); if (tf >= 0) up = Math.max(up, Tn); else dn = Math.max(dn, Tn); mx = Math.max(mx, Math.abs(Tn)); }
    pts.sort((a, b) => a[0] - b[0]); return { pts, up, dn, PT: mx };
  }
  function balance() {
    if (!last) { X.note("Эхлээд динамограмм бичнэ үү", true); return; }
    const f = (Mc) => { const t = torque(last.tcur, Mc); return t.up - t.dn; };
    const Mb = bisect(f, 5e3, 300e3, 40), pos = clamp(((Mb / (72e3 * (+X.p.S / 2.5))) - 0.35) / 1.3 * 100, 0, 100);
    X.setParam("cw", Math.round(pos)); M = Mof(); last.tq = torque(last.tcur, M); plotCard(); drawMon(); summary(); X.step(3);
    X.note(`Тэнцвэржүүлэлт: эсрэг жин ${Math.round(pos)} % (M = ${(Mb / 1000).toFixed(1)} кН·м)${pos <= 0 || pos >= 100 ? " — хязгаарт хүрсэн" : ""}`);
  }
  let tcHold = [];
  function ideal() { const s = S, W = s.Wrf / 1000, F = s.Fo / 1000, d = s.er + s.et; return [[0, W], [d, W + F], [s.Sx, W + F], [s.Sx - d, W], [0, W]]; }
  function plotCard() {
    if (X.p.cv === "tq") {
      X.chartCfg({ x: "Кривошипийн өнцөг (доод цэгээс), °", y: "Момент, кН·м", type: "line", series: [{ n: "цэвэр момент", c: "#e11d48" }, { n: "штангийн ачааны", c: "#2563eb" }, { n: "эсрэг жингийн", c: "#16a34a" }], xr: [0, 360], yr: null, lines: [{ y: 25.8, n: "редукторын хүчин чадал", c: "#7c3aed" }, { y: -25.8, c: "#7c3aed" }] });
      if (last) { X.plotSet(0, last.tq.pts.map((p) => [+p[0].toFixed(1), +p[1].toFixed(2)])); X.plotSet(1, last.tq.pts.map((p) => [+p[0].toFixed(1), +p[2].toFixed(2)])); X.plotSet(2, last.tq.pts.map((p) => [+p[0].toFixed(1), +p[3].toFixed(2)])); }
      return;
    }
    X.chartCfg({ x: "Шилжилт, м", y: "Ачаалал, кН", type: "line", series: [{ n: "өнгөлсөн штокийн динамограмм", c: "#2563eb" }, { n: "идеал параллелограмм", c: "#94a3b8" }, { n: "насосны (гүний) карт", c: "#e11d48" }], xr: [0, Math.max(3.2, S.Sx + 0.3)], yr: null, lines: [] });
    X.plotSet(1, ideal().map((p) => [+p[0].toFixed(3), +p[1].toFixed(2)]));
    if (last) { const c = last.card.map((p) => [+p[0].toFixed(3), +p[1].toFixed(2)]); c.push(c[0]); X.plotSet(0, c); X.plotSet(2, last.pcard.map((p) => [+(p[0] - Math.min(...last.pcard.map((q) => q[0]))).toFixed(3), +p[1].toFixed(2)])); }
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const cd = last ? last.card.concat([last.card[0]]) : [];
    gplot(c, 6, 44, W * 0.58, H - 54, [{ pts: ideal(), c: "#475569", w: 2, dash: [8, 6] }, { pts: cd, c: "#38bdf8", w: 3 }, { pts: cur, c: "#fde047", w: 2 }], { dark: true, fs: 17, xr: [0, S.Sx * 1.08], xl: "шилжилт, м", yl: "ачаалал, кН" });
    txt(c, "Динамограмм", 80, 22, { f: F(26, 800), c: "#e2e8f0" });
    if (last) { gplot(c, W * 0.6 + 4, 44, W * 0.4 - 10, H - 54, [{ pts: last.tq.pts.map((p) => [p[0], p[1]]), c: "#f43f5e", w: 3 }, { pts: last.tq.pts.map((p) => [p[0], p[3]]), c: "#4ade80", w: 2 }], { dark: true, fs: 15, xr: [0, 360], xl: "θ, °", yl: "T, кН·м", lines: [{ y: 25.8, c: "#a78bfa" }] }); txt(c, `PT ${(last.tq.PT / 1000).toFixed(1)} кН·м`, W * 0.62, 22, { f: F(24, 800), c: "#fda4af" }); }
    mon.refresh();
  }
  function summary() {
    const s = S, parts = [`Миллс: α = S·N²/1790 = ${s.alpha.toFixed(3)}; F<sub>o</sub> = ρgH<sub>дин</sub>A<sub>p</sub> = <b>${(s.Fo / 1000).toFixed(1)} кН</b>, W<sub>r</sub> = ${(s.Wr / 1000).toFixed(1)} кН (шингэнд ${(s.Wrf / 1000).toFixed(1)}); PPRL ≈ <b>${(s.PPm / 1000).toFixed(1)}</b>, MPRL ≈ <b>${(s.MPm / 1000).toFixed(1)} кН</b>; e<sub>r</sub> = ${(s.er * 100).toFixed(1)} см${s.et ? `, e<sub>t</sub> = ${(s.et * 100).toFixed(1)} см (бэхлэгдээгүй)` : ""}.`];
    if (last) {
      const ar = AE[0], gm = (793e6 / 4 + 0.5625 * last.MP * 1000 / ar) * 1.0, st = last.PP * 1000 / ar;
      parts.push(`Хэмжсэн: PPRL = <b>${last.PP.toFixed(1)} кН</b>, MPRL = <b>${last.MP.toFixed(1)} кН</b>, S<sub>p</sub> = ${last.Sp.toFixed(2)} м, Q = ${last.Q.toFixed(1)} м³/хон (онол ${last.Qth.toFixed(1)}), дүүргэлт <b>${(last.fill * 100).toFixed(0)} %</b>; PRHP = ${last.prhp.toFixed(2)} кВт, PT = ${(last.tq.PT / 1000).toFixed(1)} кН·м (${(last.tq.PT / 25.8e3 * 100).toFixed(0)} % хүчин чадал), штангийн хүчдэл ${(st / gm * 100).toFixed(0)} % Гудман.`);
      parts.push(`Момент: өгсөх оргил ${(last.tq.up / 1000).toFixed(1)}, уруудах ${(last.tq.dn / 1000).toFixed(1)} кН·м — ${Math.abs(last.tq.up - last.tq.dn) < 0.12 * Math.max(last.tq.up, last.tq.dn) ? "тэнцвэртэй" : last.tq.up > last.tq.dn ? "эсрэг жин хөнгөн (жинг гадагш)" : "эсрэг жин хүнд (жинг дотогш)"}.`);
      if (last.fill < 0.8 && !s.part) parts.push("⚠️ Дүүргэлт бага — уруудах үед ачаалал оройтож/огцом унана: шингэн дутах эсвэл хийн нөлөө. N-ийг бууруулах, хий тусгаарлагч.");
    }
    X.result(parts.join("<br>"));
  }
  function place(prl) {
    const p = kAt(PSI, th); beam.rotation.z = p;
    const E = [O[0] - GC * sc * Math.cos(p) + 0.16 * Math.sin(p), O[1] - GC * sc * Math.sin(p) - 0.16 * Math.cos(p)], K = [CC[0] + GR * sc * Math.cos(th), CC[1] + GR * sc * Math.sin(th)];
    crank.rotation.z = th; pit.forEach((r, i) => seg(r, K[0], K[1], i ? 0.32 : -0.32, E[0], E[1], i ? 0.25 : -0.25));
    const cy = 0.78 + GA * sc * (p - psiMin);
    bri.forEach((r, i) => seg(r, 0, O[1], i ? 0.06 : -0.06, 0, cy + 0.05, i ? 0.06 : -0.06)); carr.position.set(0, cy, 0); lc.position.set(0, cy - 0.08, 0); prod.position.set(0, cy - 1.9, 0);
    cws.forEach((w) => (w.position.x = -0.12 - 0.42 * (+X.p.cw / 100)));
    const dy = (cy - 0.78) * 0.25; rodS.position.set(WX, 0.42 + dy, 0);
    flv.scale.y = Math.max(0.01, yOf(S.hd) - 0.1);
    // томруулсан насос
    const ys = Math.max(1e-3, S.Sx), yrel = clamp((-u[S.ne] - (pc.yRef ?? 0)) / ys, -0.05, 1.1), py = PY0 + 0.25 + yrel * (PH - 1.15);
    plg.position.y = py; tvb.position.y = pc.tv ? 0.05 : -0.04; svb.position.y = PY0 + 0.16 + (pc.sv ? 0.12 : 0);
    const chH = Math.max(0.001, py - PY0 - 0.25), lf = clamp(pc.VL / Math.max(UCL + Math.max(0, -u[S.ne] - (pc.yRef ?? 0)), 1e-3), 0, 1);
    chL.scale.y = Math.max(0.001, chH * lf); chG.position.y = PY0 + 0.25 + chH * lf; chG.scale.y = Math.max(0.001, chH * (1 - lf)); chG.visible = chH * (1 - lf) > 0.01;
  }
  let skipC = false;
  function startCond() { setup(); skipC = run; last = null; cur = []; pcur = []; tcur = []; cards = 0; }
  function warm() { for (let i = 0; i < 1500; i++) substep(DTS); }
  const recRow = () => { if (!last) { X.note("Эхлээд динамограмм бичигдэх хүртэл (1 цохилт) хүлээнэ үү", true); return; } X.row([+S.N, +last.PP.toFixed(1), +last.MP.toFixed(1), +last.Q.toFixed(1), +last.fill.toFixed(2), +(last.tq.PT / 1000).toFixed(1), +last.prhp.toFixed(2)]); X.step(2); X.sync(); };

  const I = {
    title: "Штангат гүний насосны төхөөрөмж (савлуур): динамограмм, ачаалал, тэнцвэржүүлэлт",
    goal: "Савлуур машин (станок-качалка)-ын кинематик, штангийн цуваа, гүний насосны ажиллагааг судалж, <b>динамографаар</b> өнгөлсөн штокийн ачаалал–шилжилтийн муруйг бичих; хамгийн их/бага ачаалал, эсрэг жингийн тэнцвэр, редукторын момент, насосны <b>дүүргэлт, бүтээмж</b>-ийг тооцож, динамограммын хэлбэрээр гэмтлийг (хийн нөлөө, шингэн дутах, хавхлагын алдагдал, штанг тасрах) оношлох.",
    kit: ["Савлуур машин (API C-228D-173-74 загвар), цахилгаан хөдөлгүүр, редуктор, кривошип-эсрэг жин", "Өнгөлсөн шток, сальник", "Штангийн цуваа 19/22 мм", "Гүний насос (плунжер 44 мм, сорох/шахах хавхлага) тунгалаг загвар", "Динамограф (ачааллын мэдрэгч + байрлалын мэдрэгч)", "Эхолот (шингэний түвшин)"],
    theory: "<p><b>Насосны бүтээмж</b> Q = A<sub>p</sub>·S<sub>p</sub>·N·1440·η<sub>v</sub> (м³/хон). Шингэний ачаа <b>F<sub>o</sub> = ρ·g·H<sub>дин</sub>·A<sub>p</sub></b>. Штангийн жин агаарт W<sub>r</sub> = q<sub>r</sub>·g·L, шингэнд W<sub>rf</sub> = W<sub>r</sub>·(1 − ρ<sub>f</sub>/ρ<sub>s</sub>).</p>" +
      "<p><b>Миллсийн хурдатгалын коэф.</b> α = S·N²/1790 (S — м, N — цох/мин) [= S·N²/70500, S — дюйм]. <b>PPRL = F<sub>o</sub> + W<sub>r</sub>·(1 + α)</b>; <b>MPRL = W<sub>r</sub>·(1 − α − 0.127·γ<sub>f</sub>)</b> (API RP 11L нь F<sub>o</sub>/S·k<sub>r</sub>, N/N<sub>o</sub> хэмжээсгүй бүлгээр нарийвчилна). Эсрэг жингийн нөлөө CBE = (PPRL + MPRL)/2; оргил момент PT ≈ (PPRL − MPRL)·S/4; өнгөлсөн штокийн чадал PRHP = картын талбай × N; гидравлик чадал = Q·ρ·g·H; өргөлтийн ашигт үйлийн коэф. = гидр./PRHP.</p>" +
      "<p><b>Плунжерийн цохилт</b> S<sub>p</sub> = S − (e<sub>r</sub> + e<sub>t</sub>) + хэт гүйлт; e<sub>r</sub> = F<sub>o</sub>·L/(E·A<sub>r</sub>), бэхлэгдээгүй хоолойд e<sub>t</sub> = F<sub>o</sub>·L/(E·A<sub>t</sub>). Штангийн хүчдэл σ = PPRL/A<sub>r</sub> ↔ Гудманы зөвшөөрөгдөх σ<sub>a</sub> = (T/4 + 0.5625·σ<sub>min</sub>)·SF.</p>" +
      "<p><b>Динамограммын хэлбэр:</b> идеал — параллелограмм (налуу нь сунал); хийн нөлөө — уруудахдаа ачаалал аажим (бөөрөнхий) буурна; шингэн дутах — уруудах цохилтын хожуу хэсэгт огцом уналт; TV алдагдал — ачаалал удаан авах, өгсөх төгсгөлд алдах; SV алдагдал — уруудахад эрт буулгах/оройтох; штанг тасрах — нам, хавтгай карт. <b>Загвар:</b> кривошип-балансирын 4 холбоост механизмын кинематик, 20 элементтэй штангийн долгионы тэгшитгэл (Гиббс, сааруулалттай), насосны камерт p·V = const хий + шингэн ба хавхлагын логик; ачааллын мэдрэгчийн шуугиан ±0.3 кН.</p>",
    safety: "Савлуурын хөдлөх хэсэг, эсрэг жингийн бүсэд хашлагагүй орохгүй; засвар хийхдээ хөдөлгүүрийг салгаж тоормос, түгжээ тавих (LOTO); сальникаас тос, хий алдагдахыг хянах.",
    steps: ["Цооногийн гүн, насосны диаметр, штангийн бүрдэл, цохилтын урт, тоог оруулна", "Савлуурыг ажиллуулж динамограмм бичнэ", "PPRL, MPRL-ийг уншиж тооцоотой тулгана", "Эсрэг жинг шилжүүлж өгсөх/уруудах гүйдэл (момент)-ийг тэнцүүлнэ", "Дебитийг хэмжиж дүүргэлтийн коэффициентийг тооцоолно", "Гэмтлийн хувилбаруудыг сонгож динамограммын хэлбэрээр таниж сурна"],
    params: [
      { k: "L", n: "Насосны гүн L", u: "м", min: 600, max: 2400, step: 50, v: 1500 },
      { k: "hd", n: "Динамик түвшин H_дин", u: "м", min: 300, max: 2300, step: 25, v: 1200 },
      { k: "pl", n: "Плунжер", opts: [["32", "32 мм"], ["38", "38 мм"], ["44", "44 мм"], ["57", "57 мм"]], v: "44" },
      { k: "S", n: "Цохилтын урт S", opts: [["1.2", "1.2 м"], ["1.8", "1.8 м"], ["2.5", "2.5 м"], ["3.0", "3.0 м"]], v: "2.5" },
      { k: "N", n: "Цохилтын тоо N", u: "цох/мин", min: 3, max: 12, step: 0.5, v: 6 },
      { k: "rod", n: "Штанг", opts: [["19", "19 мм"], ["22", "22 мм"], ["t2219", "Шаталсан 22–19"]], v: "22" },
      { k: "wc", n: "Усжилт", u: "%", min: 0, max: 95, step: 1, v: 30 },
      { k: "gas", n: "Насосны оролт дахь чөлөөт хий", u: "%", min: 0, max: 60, step: 1, v: 5 },
      { k: "cw", n: "Эсрэг жингийн байрлал", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "cond", n: "Нөхцөл", opts: [["normal", "Хэвийн"], ["gas", "Хийн нөлөө"], ["pound", "Шингэн дутах"], ["tv", "TV алдагдал"], ["sv", "SV алдагдал"], ["part", "Штанг тасарсан"], ["wax", "Парафин (Тамсаг)"]], v: "normal" },
      { k: "anch", n: "Хоолойн бэхэлгээ (анкер)", bool: true, v: true },
      { k: "cv", n: "График", opts: [["card", "Динамограмм"], ["tq", "Редукторын момент"]], v: "card" },
    ],
    actions: [{ k: "run", n: "Савлуур асаах", pri: true, icon: "play" }, { k: "rec", n: "Карт бүртгэх", icon: "pen" }, { k: "prod", n: "Дебит хэмжих (сав)" }, { k: "echo", n: "Түвшин буудах (эхолот)" }, { k: "bal", n: "Автомат тэнцвэржүүлэх" }, { k: "mys", n: "Нууц гэмтэл" }],
    chart: { x: "Шилжилт, м", y: "Ачаалал, кН", type: "line", series: [{ n: "өнгөлсөн штокийн динамограмм", c: "#2563eb" }, { n: "идеал параллелограмм", c: "#94a3b8" }, { n: "насосны (гүний) карт", c: "#e11d48" }], xr: [0, 3.2] },
    cols: ["N, цох/мин", "PPRL, кН", "MPRL, кН", "Q, м³/хон", "ηдүүр", "PT, кН·м", "PRHP, кВт"],
    view: { pos: [2.2, 7.4, 15.2], target: [-1.0, 3.3, 0] },
    reset() { run = false; myst = false; hidCond = null; X.act("run", { on: false, n: "Савлуур асаах" }); X.act("mys", { on: false, n: "Нууц гэмтэл" }); R.seed(hseed("srp")); kin(); th = thB; startCond(); warm(); tankV = 0; prodM = lvlM = null; M = Mof(); plotCard(); drawMon(); summary(); place(0); },
    onParam(k) {
      if (k === "cv") { plotCard(); return; }
      if (k === "cw") { M = Mof(); if (last) { last.tq = torque(last.tcur, M); } plotCard(); drawMon(); summary(); return; }
      if (k === "cond" && myst) return;
      if (k === "S") kin();
      startCond(); if (!run) warm(); plotCard(); drawMon(); summary();
      if (k === "cond") X.step(5);
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { on: run, n: run ? "Зогсоох" : "Савлуур асаах" }); if (run) { X.step(0); cur = []; pcur = []; tcur = []; } }
      else if (k === "rec") recRow();
      else if (k === "prod") { if (!last) { X.note("Савлуур ажиллаж байх үед хэмжинэ", true); return; } prodM = last.Q * (1 + R.n(0.03)); X.note(`Хэмжилтийн сав: Q ≈ ${prodM.toFixed(1)} м³/хон, η_дүүр = ${(prodM / last.Qth).toFixed(2)}`); X.step(4); }
      else if (k === "echo") { echoT = 0; ring.visible = true; lvlM = S.hd * (1 + R.n(0.01)); }
      else if (k === "bal") balance();
      else if (k === "mys") {
        if (!myst) { const ks = ["gas", "pound", "tv", "sv", "part", "wax"]; hidCond = ks[Math.floor(R.u() * ks.length)]; myst = true; X.setParam("cond", "normal"); startCond(); if (!run) I.onAction("run"); X.act("mys", { on: true, n: "Оношоо шалгах" }); X.note("Нууц гэмтэл суулгав — динамограммаар оношлоод «Нөхцөл»-д сонгож, «Оношоо шалгах» дарна уу"); }
        else { const ok = X.p.cond === hidCond; X.note(ok ? `Зөв! ${CONDN[hidCond]}` : `Буруу — жинхэнэ нь: ${CONDN[hidCond]}`, !ok); myst = false; X.setParam("cond", hidCond); hidCond = null; X.act("mys", { on: false, n: "Нууц гэмтэл" }); startCond(); X.step(5); }
      }
    },
    tick(dt) {
      const n = Math.min(40, Math.ceil(dt / DTS)); for (let i = 0; i < n; i++) prlNow = substep(dt / n);
      place(prlNow);
      if (run && last) { tankV += dt * last.Q / 86400 * 600; if (tankV > 1) tankV = 0; } tl.scale.y = Math.max(0.001, tankV * 1.5);
      if (echoT >= 0) { echoT += dt; const yy = TOP - echoT * 1.5; ring.position.set(WX, Math.max(yy, yOf(S.hd)), 0); if (yy < yOf(S.hd)) { if (echoT < 99) X.note(`Эхолот: динамик түвшин ≈ ${lvlM.toFixed(0)} м (насос ${S.L} м, гүйдэл ${(S.L - lvlM).toFixed(0)} м)`); echoT = -1; ring.visible = false; X.step(4); } }
      drawT += dt; if (drawT > 0.3) { drawT = 0; if (run) drawMon();
        setL(pmSc, [`${pc.sv ? "SV нээлттэй" : "SV хаалттай"} · ${pc.tv ? "TV нээлттэй" : "TV хаалттай"}`, `p_кам ${pc.pc.toFixed(1)} МПа`]);
        setL(echo.scr, lvlM ? `${lvlM.toFixed(0)} м` : "—");
        setL(lblS, run ? `N ${S.N} · PRL ${(prlNow / 1000 + R.n(0.3)).toFixed(1)} кН${myst ? " · нууц гэмтэл" : ""}` : "");
      }
    },
    read() {
      const x = kAt(XPR, th), l = last, Ar = AE[0];
      const r = [["Ачаалал (шууд)", (prlNow / 1000).toFixed(1), "кН"], ["Байрлал", x.toFixed(2), "м"], ["PPRL / MPRL", l ? `${l.PP.toFixed(1)} / ${l.MP.toFixed(1)}` : "—", "кН"], ["Миллсээр", `${(S.PPm / 1000).toFixed(1)} / ${(S.MPm / 1000).toFixed(1)}`, "кН"], ["CBE", l ? ((l.PP + l.MP) / 2).toFixed(1) : "—", "кН"]];
      if (l) { const gm = 793e6 / 4 + 0.5625 * l.MP * 1000 / Ar;
        r.push(["Редукторын момент", `${(l.tq.PT / 1000).toFixed(1)} (${(l.tq.PT / 25.8e3 * 100).toFixed(0)} %)`, "кН·м"], ["Штангийн хүчдэл", (l.PP * 1000 / Ar / gm * 100).toFixed(0), "% Гудман"], ["Sp", l.Sp.toFixed(2), "м"], ["Дүүргэлт", (l.fill * 100).toFixed(0), "%"], ["Q онол / бодит", `${l.Qth.toFixed(1)} / ${l.Q.toFixed(1)}`, "м³/хон"], ["Хөдөлгүүрийн чадал", (l.prhp / 0.8).toFixed(2), "кВт"], ["Системийн ашигт үйл", (l.eff * 100).toFixed(0), "%"]); }
      if (prodM != null) r.push(["Сав: Q хэмж.", prodM.toFixed(1), "м³/хон"]); if (lvlM != null) r.push(["Эхолот H_дин", lvlM.toFixed(0), "м"]);
      r.push(["Нөхцөл", myst ? "?" : CONDN[cond]]);
      return r;
    },
    busy: () => run,
    snap: () => ({ run, th, cards }),
    load(s) { if (!s) return; if (!!s.run !== run) I.onAction("run"); th = s.th ?? th; },
  };
  return I;
};


/* ======================= 9. ОРДЫН 2D ХОЁР ФАЗЫН IMPES СИМУЛЯТОР ======================= */
// res2d(cfg) — дахин ашиглагдах загвар (нуугдмал «түүхэн» загварт ч мөн ашиглана)
// cfg: {n, k: Float64Array (мД), phi, seal: Uint8Array (зүүн-баруун нүүрний битүүмж, x-нүүр), wells:[{i,j,t:'P'|'I'}], qi, pwf, muo, kr:{swc,sor,nw,no,krw0,kro0}, aq}
function res2d(cfg) {
  const n = cfg.n, NC = n * n, DX = 50, H = 10, V = DX * DX * H, MUW = 0.5, BO = 1.2, PAQ = 20, kr = cfg.kr;
  const PIMAX = 35, ctl = new Uint8Array(NC), wiw = new Float64Array(NC), lw = kr.krw0 / MUW, p = new Float64Array(NC).fill(PAQ), sw = new Float64Array(NC).fill(kr.swc), tx = new Float64Array(NC), ty = new Float64Array(NC), lt = new Float64Array(NC), fwc = new Float64Array(NC), wi = new Float64Array(NC), qinj = new Float64Array(NC), isP = new Uint8Array(NC);
  const swn = (s) => clamp((s - kr.swc) / (1 - kr.swc - kr.sor), 0, 1), krw = (s) => kr.krw0 * swn(s) ** kr.nw, kro = (s) => kr.kro0 * (1 - swn(s)) ** kr.no;
  const fw = (s) => { const a = krw(s) / MUW, b = kro(s) / cfg.muo; return a + b > 0 ? a / (a + b) : 1; };
  let dfm = 0; for (let i = 1; i < 200; i++) { const s = kr.swc + (1 - kr.swc - kr.sor) * i / 200, d = (fw(s + 1e-3) - fw(s - 1e-3)) / 2e-3; dfm = Math.max(dfm, d); }
  // геометрийн дамжуулалт (м³/хон/МПа · мПа·с): 0.08527·k·A/L, гармоник дундаж
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = j * n + i, k = cfg.k;
    if (i < n - 1) tx[c] = cfg.seal && cfg.seal[c] ? 0 : 0.08527 * 2 * k[c] * k[c + 1] / (k[c] + k[c + 1]) * H * DX / DX;
    if (j < n - 1) ty[c] = 0.08527 * 2 * k[c] * k[c + n] / (k[c] + k[c + n]) * H * DX / DX; }
  const nInj = cfg.wells.filter((w) => w.t === "I").length, nPr = cfg.wells.filter((w) => w.t === "P").length;
  for (const w of cfg.wells) { const c = w.j * n + w.i; const wv = 0.08527 * TAU * cfg.k[c] * H / Math.log(0.2 * DX / 0.1); if (w.t === "I") { qinj[c] += cfg.qi; wiw[c] = wv; } else { isP[c] = 1; wi[c] = wv; } }
  const taq = 0.08527 * 50 * H * 2;
  const qIn = (c) => !qinj[c] ? 0 : ctl[c] ? Math.max(0, wiw[c] * lw * (PIMAX - p[c])) : qinj[c];
  const M = { pmax: PIMAX, pinj: 0, nctl: 0, n, p, sw, t: 0, cum: { inj: 0, aq: 0, o: 0, w: 0 }, rate: { o: 0, w: 0, inj: 0, aq: 0 }, bt: {}, ok: nPr > 0 || cfg.aq, stoiip: NC * V * cfg.phi * (1 - kr.swc) / BO, w0: NC * V * cfg.phi * kr.swc, fw, nInj, nPr, wells: cfg.wells, V, BO, iters: 0 };
  function pressure() {
    for (let c = 0; c < NC; c++) { lt[c] = krw(sw[c]) / MUW + kro(sw[c]) / cfg.muo; fwc[c] = fw(sw[c]); }
    for (let pass = 0; pass < 3; pass++) { solveP(); let sw2 = false;
      for (let c = 0; c < NC; c++) { if (!qinj[c]) continue; if (!ctl[c] && p[c] + qinj[c] / (wiw[c] * lw) > PIMAX) { ctl[c] = 1; sw2 = true; } else if (ctl[c] && wiw[c] * lw * (PIMAX - p[c]) > qinj[c] * 1.0001) { ctl[c] = 0; sw2 = true; } }
      if (!sw2) break; }
    let pm = 0, nc = 0; for (let c = 0; c < NC; c++) if (qinj[c]) { pm = Math.max(pm, ctl[c] ? PIMAX : p[c] + qinj[c] / (wiw[c] * lw)); nc += ctl[c]; } M.pinj = pm; M.nctl = nc;
  }
  function solveP() {
    let it = 0;
    for (; it < 600; it++) { let dm = 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const c = j * n + i; let a = 0, b = 0; if (qinj[c]) { if (ctl[c]) { a += wiw[c] * lw; b += wiw[c] * lw * PIMAX; } else b += qinj[c]; }
        if (i > 0) { const t = tx[c - 1] * (lt[c] + lt[c - 1]) / 2; a += t; b += t * p[c - 1]; }
        if (i < n - 1) { const t = tx[c] * (lt[c] + lt[c + 1]) / 2; a += t; b += t * p[c + 1]; }
        if (j > 0) { const t = ty[c - n] * (lt[c] + lt[c - n]) / 2; a += t; b += t * p[c - n]; }
        if (j < n - 1) { const t = ty[c] * (lt[c] + lt[c + n]) / 2; a += t; b += t * p[c + n]; }
        if (isP[c]) { const t = wi[c] * lt[c]; a += t; b += t * cfg.pwf; }
        if (cfg.aq && j === 0) { const t = taq * lt[c]; a += t; b += t * PAQ; }
        if (a <= 0) continue; const pn = p[c] + 1.85 * (b / a - p[c]); dm = Math.max(dm, Math.abs(pn - p[c])); p[c] = pn; }
      if (dm < 2e-5) break; }
    M.iters = it;
  }
  const dsw = new Float64Array(NC), out = new Float64Array(NC);
  // нэг алхам: дотооддоо CFL-ээр хуваана; dtD — өдөр
  M.step = (dtD) => {
    if (!M.ok) return 0;
    pressure(); dsw.fill(0); out.fill(0); let qo = 0, qw = 0, qa = 0, qi = 0;
    const flux = (c, d, t) => { if (!t) return; const F = t * (lt[c] + lt[d]) / 2 * (p[c] - p[d]); const up = F > 0 ? c : d, wv = F * fwc[up]; dsw[c] -= wv; dsw[d] += wv; if (F > 0) out[c] += F; else out[d] -= F; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = j * n + i; if (i < n - 1) flux(c, c + 1, tx[c]); if (j < n - 1) flux(c, c + n, ty[c]); }
    for (let c = 0; c < NC; c++) {
      if (qinj[c]) { const q = qIn(c); dsw[c] += q; qi += q; }
      if (isP[c]) { const q = wi[c] * lt[c] * Math.max(0, p[c] - cfg.pwf); dsw[c] -= q * fwc[c]; out[c] += q; qw += q * fwc[c]; qo += q * (1 - fwc[c]); }
      if (cfg.aq && c < n) { const q = taq * lt[c] * (PAQ - p[c]); if (q > 0) { dsw[c] += q; qa += q; } }
    }
    // CFL: гарах урсгал·f'max ≤ 0.5·φV
    let tot = 1e-9; for (let c = 0; c < NC; c++) tot = Math.max(tot, out[c]); const outMax = tot * Math.max(1, dfm);
    const dt = Math.min(dtD, 0.5 * cfg.phi * V / outMax);
    for (let c = 0; c < NC; c++) sw[c] = clamp(sw[c] + dsw[c] * dt / (cfg.phi * V), kr.swc, 1 - kr.sor + 1e-6);
    M.t += dt; M.rate = { o: qo, w: qw, inj: qi, aq: qa };
    M.cum.inj += qi * dt; M.cum.aq += qa * dt; M.cum.o += qo * dt; M.cum.w += qw * dt;
    for (const w of cfg.wells) if (w.t === "P") { const c = w.j * n + w.i; if (fwc[c] > 0.01 && M.bt[c] == null) M.bt[c] = M.t; }
    return dt;
  };
  M.advance = (days) => { let t = 0, k = 0; while (t < days - 1e-6 && k < 4000) { const d = M.step(days - t); if (!d) break; t += d; k++; } return k; };
  M.avgP = () => { let s = 0; for (let c = 0; c < NC; c++) s += p[c]; return s / NC; };
  M.water = () => { let s = 0; for (let c = 0; c < NC; c++) s += sw[c]; return s * V * cfg.phi; };
  M.wc = () => { const q = M.rate.o + M.rate.w; return q > 0 ? M.rate.w / q : 0; };
  M.pressure = pressure;
  return M;
}

PE.sim = (X) => {
  const R = mkRng(1), KR = { ww: { swc: 0.2, sor: 0.25, nw: 3, no: 2, krw0: 0.3, kro0: 1 }, ow: { swc: 0.15, sor: 0.2, nw: 2, no: 4, krw0: 0.7, kro0: 0.85 } };
  let n = 15, K = null, REG = null, SEAL = null, wells = [], Mo = null, HM = null, KT = 1, hist = null, histDirty = true, idleT = 0;
  const PHI = 0.2;
  function field() {
    n = +X.p.grid; const NC = n * n, r = mkRng(hseed("simk:" + X.p.kf + n)), z = new Float64Array(NC);
    K = new Float64Array(NC); REG = new Uint8Array(NC); SEAL = new Uint8Array(NC);
    if (X.p.kf === "ln") { for (let c = 0; c < NC; c++) z[c] = r.g(); for (let pass = 0; pass < 3; pass++) { const z2 = z.slice(); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0, m = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= n || b >= n) continue; s += z2[b * n + a]; m++; } z[j * n + i] = s / m; } }
      let mu = 0, sd = 0; for (const v of z) mu += v / NC; for (const v of z) sd += (v - mu) ** 2 / NC; sd = Math.sqrt(sd) || 1; const sg = -Math.log(1 - +X.p.vdp);
      for (let c = 0; c < NC; c++) { const zz = (z[c] - mu) / sd; K[c] = 50 * Math.exp(sg * zz); REG[c] = zz > 0 ? 1 : 0; } }
    else if (X.p.kf === "chan") { for (let c = 0; c < NC; c++) K[c] = 30; for (let i = 0; i < n; i++) { const jc = Math.round(n * 0.5 + Math.sin(i / n * TAU * 1.2) * n * 0.25); for (let d = -1; d <= 0; d++) { const j = clamp(jc + d, 0, n - 1); K[j * n + i] = 500; REG[j * n + i] = 1; } } }
    else { for (let c = 0; c < NC; c++) { K[c] = 50; const i = c % n, j = (c / n) | 0; REG[c] = X.p.kf === "fault" ? (i >= n / 2 ? 1 : 0) : (i + j > n ? 1 : 0); } if (X.p.kf === "fault") { const ic = Math.floor(n / 2) - 1; for (let j = 0; j < Math.round(n * 0.72); j++) SEAL[j * n + ic] = 1; } }
  }
  function pattern() {
    const p = X.p.pat, m = n - 1, c = Math.floor(n / 2); if (p === "custom") return;
    if (p === "five") wells = [{ i: 0, j: 0, t: "I" }, { i: m, j: 0, t: "I" }, { i: 0, j: m, t: "I" }, { i: m, j: m, t: "I" }, { i: c, j: c, t: "P" }];
    else if (p === "line") wells = [2, c, m - 2].flatMap((j) => [{ i: 0, j, t: "I" }, { i: m, j, t: "P" }]);
    else { const a = Math.round(n / 3), b = m - a; wells = [[0, 0], [c, 0], [m, 0], [0, c], [m, c], [0, m], [c, m], [m, m]].map(([i, j]) => ({ i, j, t: "I" })).concat([[a, a], [b, a], [a, b], [b, b]].map(([i, j]) => ({ i, j, t: "P" }))); }
  }
  const kOf = (mult) => { const k = K.slice(); for (let c = 0; c < k.length; c++) if (REG[c]) k[c] *= mult; return k; };
  const cfgOf = (mult) => ({ n, k: kOf(mult), phi: PHI, seal: SEAL, wells, qi: +X.p.qi, pwf: +X.p.bhp, muo: +X.p.muo, kr: KR[X.p.kr], aq: !!X.p.aq });
  function newModel() { Mo = res2d(cfgOf(+X.p.km)); series = []; rowY = 1; lastS = 0; qoMax = 1; Mo.pressure(); X.clearRows(); buildCells(); placeWells(); colorize(); plot(); summary(); }
  function makeHist() {
    if (!X.p.hist) { hist = null; return; } KT = +(0.5 + mkRng(hseed("simKT:" + X.p.kf + n)).u() * 2.5).toFixed(2); HM = res2d(cfgOf(KT)); hist = []; if (!HM.ok) return;
    for (let y = 1; y <= 20; y++) { HM.advance(365); hist.push([y, clamp(HM.wc() * 100 * (1 + R.n(0.03)), 0, 100)]); }
  }

  /* ---- 3D: ширээн дээрх давхаргын блок ---- */
  const SW = 5.6, SY = 1.35, SX0 = -1.4, SZ0 = 0.2, slab = new T.Group(); X.add(slab, SX0, SY, SZ0); slab.rotation.x = 0.1;
  const stand = X.rbox(SW + 0.6, SY - 0.05, SW * 0.55, 0.06, "#334155", { r: 0.5 }); X.add(stand, SX0, 0, SZ0 - 0.3); X.tag(stand, "Ордын макетын тавиур");
  const plate = X.box(SW + 0.3, 0.08, SW + 0.3, "#1e293b", { m: 0.3 }); plate.position.y = -0.1; slab.add(plate);
  const cellG = new T.BoxGeometry(1, 1, 1); cellG.translate(0, 0.5, 0);
  let cells = null, NCm = 0; const SWL = lut(X, [[0, "#d97706"], [0.45, "#facc15"], [0.7, "#38bdf8"], [1, "#1d4ed8"]]), PL = lut(X, [[0, "#1e3a8a"], [0.35, "#22c55e"], [0.7, "#facc15"], [1, "#dc2626"]]), KL = lut(X, [[0, "#57534e"], [0.5, "#a3e635"], [1, "#f0fdf4"]]);
  function buildCells() {
    if (cells && NCm === n * n) return; if (cells) { slab.remove(cells); cells.material.dispose(); cells.dispose?.(); }
    NCm = n * n; cells = new T.InstancedMesh(cellG, new T.MeshStandardMaterial({ roughness: 0.55, transparent: true, opacity: 0.93 }), NCm); slab.add(cells); X.tag(cells, "Торон загварын нүд (50×50×10 м): өнгө — Sw / даралт / k");
    const s = SW / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { _p3.set(-SW / 2 + (i + 0.5) * s, 0, -SW / 2 + (j + 0.5) * s); _s3.set(s * 0.94, 0.22, s * 0.94); _q.identity(); _m4.compose(_p3, _q, _s3); cells.setMatrixAt(j * n + i, _m4); cells.setColorAt(j * n + i, SWL[0]); }
    cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true;
  }
  const faultM = X.box(0.04, 0.5, 1, own(X, "#dc2626", { op: 0.5, side: true })); slab.add(faultM); X.tag(faultM, "Битүү хагарал");
  const prodM = X.mat("#16a34a", { r: 0.4 }), injM = X.mat("#2563eb", { r: 0.4 }), POOL = 40, pool = [];
  for (let i = 0; i < POOL; i++) { const g = new T.Group(); const st = X.cyl(0.035, 0.035, 0.9, prodM, { seg: 10 }); g.add(st); const cap = X.cyl(0.08, 0.08, 0.06, prodM, { seg: 12 }); cap.position.y = 0.9; g.add(cap);
    const bm = new T.Group(); bm.position.set(-0.06, 1.05, 0); const b = X.box(0.32, 0.035, 0.04, "#f59e0b"); b.position.x = 0.04; bm.add(b); g.add(bm); const post = X.box(0.04, 0.12, 0.04, "#475569"); post.position.set(-0.06, 0.93, 0); g.add(post);
    g.visible = false; slab.add(g); pool.push({ g, st, cap, bm, post }); X.tag(st, "Цооног"); }
  const curM = X.box(1, 0.04, 1, own(X, "#fde047", { op: 0.6, e: "#facc15" })); slab.add(curM); X.tag(curM, "Курсор (байрлуулах нүд)");
  const mon = X.monitor({ w: 3.0, h: 1.8 }); X.add(mon.g, 4.6, 0, -1.6, -0.35); X.tag(mon.g, "Олборлолтын динамик: qo, усжилт, RF");
  const lblT = X.label("", [SX0, SY + 2.0, SZ0 - 1], { cls: "big" });
  function placeWells() {
    const s = SW / n; pool.forEach((w, k) => { const W = wells[k]; w.g.visible = !!W; if (!W) return; const pr = W.t === "P"; w.st.material = w.cap.material = pr ? prodM : injM; w.bm.visible = w.post.visible = pr; w.g.position.set(-SW / 2 + (W.i + 0.5) * s, 0.22, -SW / 2 + (W.j + 0.5) * s); w.st.userData.tag = pr ? `Олборлох цооног (${W.i + 1}, ${W.j + 1}) — p_wf = ${X.p.bhp} МПа` : `Шахах цооног (${W.i + 1}, ${W.j + 1}) — ${X.p.qi} м³/хон`; });
    const ci = clamp(+X.p.cx - 1, 0, n - 1), cj = clamp(+X.p.cy - 1, 0, n - 1); curM.scale.set(s, 1, s); curM.position.set(-SW / 2 + (ci + 0.5) * s, 0.24, -SW / 2 + (cj + 0.5) * s); curM.visible = X.p.pat === "custom";
    faultM.visible = X.p.kf === "fault"; faultM.scale.z = SW * 0.72; faultM.position.set(-SW / 2 + Math.floor(n / 2) * s, 0, -SW / 2 + SW * 0.36);
  }
  function colorize() {
    if (!Mo) return; const mv = X.p.map, NC = n * n; let pa = Infinity, pb = -Infinity; if (mv === "p") for (let c = 0; c < NC; c++) { pa = Math.min(pa, Mo.p[c]); pb = Math.max(pb, Mo.p[c]); }
    const kr = KR[X.p.kr], k = Mo && mv === "k" ? kOf(+X.p.km) : null;
    for (let c = 0; c < NC; c++) { const col = mv === "p" ? lutAt(PL, (Mo.p[c] - pa) / ((pb - pa) || 1)) : mv === "k" ? lutAt(KL, (lg(k[c]) - 1) / 2) : lutAt(SWL, (Mo.sw[c] - kr.swc) / (1 - kr.swc - kr.sor)); cells.setColorAt(c, col); }
    cells.instanceColor.needsUpdate = true;
  }
  /* ---- төлөв ---- */
  let run = false, series = [], ref = null, rowY = 1, lastS = 0, qoMax = 1, drawT = 0;
  const STO = () => Mo.stoiip;
  function sample() {
    const y = Mo.t / 365, rf = Mo.cum.o / Mo.BO / STO() * 100; qoMax = Math.max(qoMax, Mo.rate.o);
    series.push({ y, qo: Mo.rate.o / Mo.BO, qw: Mo.rate.w, wc: Mo.wc() * 100, rf, np: Mo.cum.o / Mo.BO, p: Mo.avgP() });
    if (series.length > 600) series.shift();
  }
  function plot() {
    X.plotSet(0, series.map((s) => [+s.y.toFixed(3), +s.wc.toFixed(2)])); X.plotSet(1, series.map((s) => [+s.y.toFixed(3), +s.rf.toFixed(2)])); X.plotSet(2, series.map((s) => [+s.y.toFixed(3), +(s.qo * Mo.BO / qoMax * 100).toFixed(2)]));
    X.plotSet(3, ref ? ref.map((s) => [s.y, s.wc]) : []); X.plotSet(4, ref ? ref.map((s) => [s.y, s.rf]) : []); X.plotSet(5, hist ? hist.map((h) => [h[0], +h[1].toFixed(2)]) : []);
  }
  function misfit() { if (!hist || !series.length) return null; let s = 0, m = 0; for (const [y, w] of hist) { const q = series.find((p) => p.y >= y); if (!q) break; s += (q.wc - w) ** 2; m++; } return m ? Math.sqrt(s / m) : null; }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const S = [{ pts: series.map((s) => [s.y, s.wc]), c: "#38bdf8", w: 3 }, { pts: series.map((s) => [s.y, s.rf]), c: "#4ade80", w: 3 }, { pts: series.map((s) => [s.y, s.qo * Mo.BO / qoMax * 100]), c: "#fbbf24", w: 3 }];
    if (ref) S.push({ pts: ref.map((s) => [s.y, s.wc]), c: "#38bdf8", w: 2, dash: [8, 6] }, { pts: ref.map((s) => [s.y, s.rf]), c: "#4ade80", w: 2, dash: [8, 6] });
    if (hist) S.push({ pts: hist, c: "#f43f5e", line: false, dots: 5 });
    gplot(c, 8, 50, W - 16, H - 60, S, { dark: true, fs: 17, xr: [0, Math.max(5, Math.ceil(Mo.t / 365 / 5) * 5)], yr: [0, 100], xl: "хугацаа, жил", yl: "%" });
    legend(c, [["усжилт", "#38bdf8"], ["RF", "#4ade80"], ["qo/qmax", "#fbbf24"], ["түүх", "#f43f5e"]], 90, 24, { fs: 17, c: "#cbd5e1" });
    mon.refresh();
  }
  function summary() {
    if (!Mo.ok) { X.result("⚠️ Олборлох цооног (эсвэл усан хангамж) алга — даралтын тэгшитгэл шийдгүй. Цооног байрлуулна уу."); return; }
    const s = series[series.length - 1], bts = Object.values(Mo.bt), ea = sweep();
    const parts = [`STOIIP = ΣA·h·φ·(1 − S<sub>wc</sub>)/B<sub>o</sub> = <b>${(STO() / 1000).toFixed(0)} мян.м³</b>; цооног: ${Mo.nPr} олборлох, ${Mo.nInj} шахах.`];
    if (s) parts.push(`t = ${s.y.toFixed(1)} жил: q<sub>o</sub> = ${s.qo.toFixed(0)} м³/хон, усжилт <b>${s.wc.toFixed(0)} %</b>, N<sub>p</sub> = ${(s.np / 1000).toFixed(1)} мян.м³, <b>RF = ${s.rf.toFixed(1)} %</b>, p̄ = ${s.p.toFixed(1)} МПа; талбайн хамралт E<sub>A</sub> ≈ ${(ea * 100).toFixed(0)} %${bts.length ? `; ус нэвтрэлт ${(Math.min(...bts) / 365).toFixed(1)} жилд` : ""}.`);
    if (ref) { const r = ref[ref.length - 1]; parts.push(`Жишиг хувилбар: ${r.y.toFixed(1)} жилд RF = ${r.rf.toFixed(1)} %, усжилт ${r.wc.toFixed(0)} %.`); }
    const mf = misfit(); if (mf != null) parts.push(`Түүхэн усжилттай тохирол: RMS = <b>${mf.toFixed(1)} %</b> ${mf < 4 ? "✓ сайн тохирсон (гэхдээ шийд ганц биш!)" : "— k-ийн үржүүлэгчийг өөрчилнө"}.`);
    if (X.p.kf === "chan" || X.p.kf === "ln") parts.push("💡 Ус өндөр нэвчилттэй замаар түрүүлж нэвтэрнэ — дундаж k биш, нэгэн төрлийн бус байдал хамралтыг удирдана.");
    X.result(parts.join("<br>"));
  }
  const sweep = () => { const kr = KR[X.p.kr]; let m = 0; for (let c = 0; c < n * n; c++) if (Mo.sw[c] > kr.swc + 0.1) m++; return m / (n * n); };
  function toggleWell(t) {
    const i = clamp(+X.p.cx - 1, 0, n - 1), j = clamp(+X.p.cy - 1, 0, n - 1), k = wells.findIndex((w) => w.i === i && w.j === j);
    if (X.p.pat !== "custom") X.setParam("pat", "custom");
    if (k >= 0) { const was = wells[k].t; wells.splice(k, 1); if (was !== t) wells.push({ i, j, t }); } else { if (wells.length >= POOL) { X.note("Цооногийн тоо хэтэрлээ", true); return; } wells.push({ i, j, t }); }
    run = false; X.act("run", { on: false, n: "Ажиллуулах" }); newModel(); histDirty = true; idleT = 0; X.step(1);
  }
  function advance(days) {
    const k = Mo.advance(days); if (!k) return;
    while (Mo.t / 365 >= lastS + 0.25) { lastS += 0.25; sample(); }
    while (Mo.t / 365 >= rowY) { const s = series[series.length - 1]; X.row([rowY, +s.qo.toFixed(1), +s.qw.toFixed(1), +s.wc.toFixed(1), +(s.np / 1000).toFixed(2), +s.rf.toFixed(2), +s.p.toFixed(2)]); rowY++; }
  }

  const I = {
    title: "Газрын тосны ордын гидродинамик загварчлал: 2D хоёр фазын (тос–ус) симулятор, усаар нөхөх систем",
    goal: "Нэвчилт, сүвэрхгийн тархалттай 2D торон загвар дээр олборлох/шахах цооног байрлуулж (таван цэгийн, эгнээний, захын схем) <b>даралт ба ханалтын талбарын</b> хувьслыг IMPES аргаар тооцоолох; <b>дебит, усжилт, нефть өгөлт</b>-ийн динамикийг гарган, нэгэн төрлийн бус байдал, цооногийн сүлжээ, шахалтын хэмжээ, зуурамтгайн харьцааны нөлөөг харьцуулж, түүхэн өгөгдөлд тохируулах (history matching).",
    kit: ["Ордын 3D макет (давхаргын блок, цооногууд)", "Симуляторын ажлын станц", "Геологийн загварын оролт (k, φ, h газрын зураг)", "PVT ба харьцангуй нэвчилтийн хүснэгт", "Цооногийн түүхэн өгөгдөл"],
    theory: "<p><b>Массын тэнцвэр + Дарси:</b> ∇·(λ<sub>t</sub>·k·∇p) = q<sub>t</sub> + c<sub>t</sub>·φ·∂p/∂t; <b>λ<sub>t</sub> = k<sub>rw</sub>/μ<sub>w</sub> + k<sub>ro</sub>/μ<sub>o</sub></b>. Ханалт: <b>φ·∂S<sub>w</sub>/∂t + ∇·(f<sub>w</sub>·u<sub>t</sub>) = q<sub>w</sub></b>. Энд шахагдахгүй (c<sub>t</sub> → 0) хувилбар: 1 давхарга, нүд 50×50×10 м, φ = 0.2.</p>" +
      "<p><b>IMPES:</b> даралтыг далд аргаар (5 цэгийн схем, гармоник дундаж дамжуулалт <b>T = k·h·Δy/(μ·Δx)</b>, SOR давталт) шийдэж, ханалтыг урсгалын дээд талын (upstream) жингээр ил аргаар шинэчилнэ; тогтвортой байдлын нөхцөл <b>Δt ≤ φ·V/(q·f′<sub>w,max</sub>)</b> (CFL). Цооног (Пиисмэн): <b>q = (2π·k·h·λ/(ln(r<sub>o</sub>/r<sub>w</sub>) + s))·(p<sub>нүд</sub> − p<sub>wf</sub>)</b>, r<sub>o</sub> = 0.2·Δx. Шахах цооног дебитээр удирдагдах боловч ёроолын даралт нь ан цавшилтын даралтын хязгаар (35 МПа)-д хүрвэл даралтаар удирдагдана.</p>" +
      "<p><b>Нөөц ба нөхөлт:</b> STOIIP = Σ A·h·φ·(1 − S<sub>wc</sub>)/B<sub>o</sub>; <b>RF = N<sub>p</sub>/STOIIP = E<sub>D</sub>·E<sub>A</sub>·E<sub>V</sub></b>. Нөхөн шахалтын харьцаа VRR = шахсан/олборлосон (давхаргын эзлэхүүнээр). Массын тэнцвэрийн шалгалт: алдаа = (орсон − гарсан − хуримтлал)/орсон. Дайкстра–Парсонсын V-ээр лог-хэвийн k-ийн тархалт: σ<sub>ln k</sub> = −ln(1 − V).</p>",
    safety: "Виртуал загварчлал — тусгай аюулгүй ажиллагаа шаардахгүй; бодит ордод шахалтын даралт давхаргын ан цавшилтын даралтаас хэтрэхгүй байх зарчмыг баримтална.",
    steps: ["Нэвчилтийн талбарыг сонгоно (нэгэн төрлийн / суваглалтай / хагаралтай)", "Цооногуудыг торон дээр байрлуулж төрлийг (олборлох/шахах) заана", "Дебит эсвэл ёроолын даралтын хязгаарыг оруулна", "Симуляцийг ажиллуулж даралт, ханалтын зургийг ажиглана", "Дебит, усжилт, RF-ийн муруйг бүртгэж хувилбаруудыг харьцуулна", "Түүхэн усжилтын өгөгдөлд k-ийн үржүүлэгчээр тохируулна"],
    params: [
      { k: "kf", n: "Нэвчилтийн талбар", opts: [["homo", "Нэгэн төрлийн 50 мД"], ["ln", "Лог-хэвийн (Дайкстра–Парсонс)"], ["chan", "Өндөр k-тэй суваг"], ["fault", "Битүү хагарал"]], v: "homo" },
      { k: "vdp", n: "Дайкстра–Парсонс V", u: "", min: 0.3, max: 0.9, step: 0.05, v: 0.6 },
      { k: "pat", n: "Цооногийн схем", opts: [["five", "Таван цэгийн"], ["line", "Эгнээний (line drive)"], ["peri", "Захын (peripheral)"], ["custom", "Гараар (курсороор)"]], v: "five" },
      { k: "muo", n: "Тосны зуурамтгай μo", u: "мПа·с", min: 1, max: 50, step: 1, v: 5 },
      { k: "qi", n: "Шахалт (цооног бүр)", u: "м³/хон", min: 0, max: 300, step: 5, v: 120 },
      { k: "bhp", n: "Олборлох цооногийн p_wf", u: "МПа", min: 2, max: 15, step: 0.5, v: 6 },
      { k: "kr", n: "kr бэлдэц", opts: [["ww", "Усанд норгодог"], ["ow", "Тосонд норгодог"]], v: "ww" },
      { k: "grid", n: "Тор", opts: [["15", "15×15"], ["25", "25×25"]], v: "15" },
      { k: "spd", n: "Симуляцийн хурд", u: "жил/с", min: 0.25, max: 4, step: 0.25, v: 1 },
      { k: "aq", n: "Усан хангамж (өмнөд хил)", bool: true, v: false },
      { k: "km", n: "k-ийн үржүүлэгч (тохируулах бүс)", u: "", min: 0.2, max: 5, step: 0.1, v: 1 },
      { k: "hist", n: "Түүхэн усжилт харуулах", bool: true, v: false },
      { k: "map", n: "Газрын зураг", opts: [["sw", "Усны ханалт Sw"], ["p", "Даралт p"], ["k", "Нэвчилт lg k"]], v: "sw" },
      { k: "cx", n: "Курсор i", u: "", min: 1, max: 25, step: 1, v: 8 },
      { k: "cy", n: "Курсор j", u: "", min: 1, max: 25, step: 1, v: 8 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", pri: true, icon: "play" }, { k: "prod", n: "Олборлох байрлуулах" }, { k: "inj", n: "Шахах байрлуулах" }, { k: "yr", n: "1 жил алхах" }, { k: "rst", n: "Симуляц шинэчлэх", icon: "reset" }, { k: "cmp", n: "Жишиг болгон хадгалах", icon: "pen" }],
    chart: { x: "Хугацаа, жил", y: "%: усжилт, RF, qo/qmax", type: "line", series: [{ n: "усжилт", c: "#2563eb" }, { n: "RF", c: "#16a34a" }, { n: "qo/qmax", c: "#f59e0b" }, { n: "жишиг усжилт", c: "#93c5fd" }, { n: "жишиг RF", c: "#86efac" }, { n: "түүх (усжилт)", c: "#e11d48" }], xr: [0, 20], yr: [0, 100] },
    cols: ["Жил", "qo, м³/хон", "qw, м³/хон", "Усжилт, %", "Np, мян.м³", "RF, %", "p дундаж, МПа"],
    view: { pos: [0.6, 8.2, 10.6], target: [0.2, 1.4, -0.2] },
    reset() { run = false; ref = null; X.act("run", { on: false, n: "Ажиллуулах" }); KT = +(0.5 + mkRng(hseed("simKT")).u() * 2.5).toFixed(2); R.seed(hseed("simh")); field(); pattern(); newModel(); },
    onParam(k) {
      idleT = 0; if (k !== "km") histDirty = true;
      if (k === "map") { colorize(); return; }
      if (k === "spd") return;
      if (k === "cx" || k === "cy") { placeWells(); return; }
      if (k === "hist") { histDirty = true; if (X.p.hist) X.step(5); return; }
      if (k === "kf" || k === "vdp" || k === "grid") { field(); if (k === "grid") pattern(); X.step(0); }
      if (k === "pat") { pattern(); X.step(1); }
      if (k === "qi" || k === "bhp") X.step(2);
      if (k === "km" && X.p.hist) X.step(5);
      run = false; X.act("run", { on: false, n: "Ажиллуулах" }); newModel();
    },
    onAction(k) {
      if (k === "run") { if (!Mo.ok) { summary(); return; } run = !run; X.act("run", { on: run, n: run ? "Түр зогсоох" : "Ажиллуулах" }); if (run) X.step(3); }
      else if (k === "prod") toggleWell("P");
      else if (k === "inj") toggleWell("I");
      else if (k === "yr") { advance(365); colorize(); plot(); drawMon(); summary(); X.step(3); }
      else if (k === "rst") { run = false; X.act("run", { on: false, n: "Ажиллуулах" }); newModel(); }
      else if (k === "cmp") { if (!series.length) { X.note("Эхлээд симуляц ажиллуулна уу", true); return; } ref = series.map((s) => ({ y: +s.y.toFixed(3), wc: +s.wc.toFixed(2), rf: +s.rf.toFixed(2) })); X.note("Энэ хувилбарыг жишиг болгон хадгаллаа — параметр өөрчилж харьцуулна уу"); plot(); X.step(4); summary(); }
    },
    tick(dt, t) {
      if (run && Mo.ok) { advance(+X.p.spd * 365 * dt); if (Mo.t / 365 >= 30) { run = false; X.act("run", { on: false, n: "Ажиллуулах" }); X.note("30 жил хүрлээ"); } }
      idleT += dt; if (histDirty && idleT > 0.4) { histDirty = false; makeHist(); plot(); drawMon(); summary(); }
      pool.forEach((w, k) => { if (w.g.visible && wells[k]?.t === "P") w.bm.rotation.z = run ? Math.sin(t * 4 + k) * 0.35 : 0; });
      drawT += dt; if (drawT > 0.15 && (run || drawT > 1)) { drawT = 0; colorize(); plot(); drawMon(); summary(); }
      const s = series[series.length - 1];
      setL(lblT, Mo.ok ? `t = ${(Mo.t / 365).toFixed(1)} жил · усжилт ${s ? s.wc.toFixed(0) : 0} % · RF ${s ? s.rf.toFixed(1) : 0} %` : "Цооног байрлуулна уу");
    },
    read() {
      const s = series[series.length - 1], inP = Mo.cum.o + Mo.cum.w, acc = Mo.water() - Mo.w0, inn = Mo.cum.inj + Mo.cum.aq, mbe = inn > 0 ? (inn - Mo.cum.w - acc) / inn * 100 : 0, mf = misfit(), bts = Object.values(Mo.bt);
      return [["Хугацаа", (Mo.t / 365).toFixed(2), "жил"], ["qo / qw", s ? `${s.qo.toFixed(0)} / ${s.qw.toFixed(0)}` : "—", "м³/хон"], ["Шахалт", Mo.rate.inj.toFixed(0) + (X.p.aq ? ` (+${Mo.rate.aq.toFixed(0)} хангамж)` : ""), "м³/хон"], ["Усжилт", s ? s.wc.toFixed(1) : "—", "%"],
        ["Np", s ? (s.np / 1000).toFixed(1) : "0", "мян.м³"], ["RF", s ? s.rf.toFixed(2) : "0", "%"], ["p дундаж", Mo.avgP().toFixed(2), "МПа"], ["VRR", inP > 0 ? (inn / inP).toFixed(3) : "—"], ["Массын тэнцвэрийн алдаа", mbe.toExponential(1), "%"],
        ["Ус нэвтрэлт", bts.length ? bts.map((b) => (b / 365).toFixed(1)).join(", ") : "—", "жил"], ["Талбайн хамралт E_A", (sweep() * 100).toFixed(0), "%"], ["Түүхтэй RMS", mf != null ? mf.toFixed(1) : "—", "%"], ["Шахах цооногийн p_bh (max)", `${Mo.pinj.toFixed(1)}${Mo.nctl ? ` (${Mo.nctl} нь ${Mo.pmax} МПа-д хязгаарлагдсан)` : ""}`, "МПа"], ["SOR давталт", String(Mo.iters)]];
    },
    busy: () => run,
    snap: () => ({ wells, ref, t: Mo.t }),
    load(s) {
      if (!s) return; ref = s.ref || null; const same = Array.isArray(s.wells) && JSON.stringify(s.wells) === JSON.stringify(wells);
      if (!same && Array.isArray(s.wells)) { wells = s.wells; newModel(); } else if (s.t < Mo.t - 1) newModel();
      if (s.t > Mo.t + 0.01) advance(s.t - Mo.t); colorize(); plot(); drawMon(); summary();
    },
  };
  return I;
};

L.sim("pet", (X, mode, sub) => (PE[mode] || PE.poro)(X, sub));
})();
