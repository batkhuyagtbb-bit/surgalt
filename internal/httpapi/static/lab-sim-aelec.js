/* surgalt.mn — лабораторийн хөдөлгүүр «aelec»: автомашины электрон систем — 1-р хөдөлгүүр (их сургуулийн «Автомашины цахилгаан, электрон
   тоноглол», «Хөдөлгүүрийн удирдлагын систем», «Идэвхтэй ба идэвхгүй аюулгүй байдлын электроник», «Автомашины сүлжээ» хөтөлбөрийн түвшин).
   wiring — 12 В-ын сургалтын самбар: реле (ISO 30/87/85/86), ISO 8820-3 гал хамгаалагч, ISO 6722 утас; схемээр утас холбох, резистив
            сүлжээний зангилааны шинжилгээ (Гауссын арга, Нортоны эквивалент аккумулятор), чийдэнгийн R(U) ба гэрлийн урсгал ~ U^3.4,
            ΔU = I·ρ·L/S, утасны дулааны тэнцвэр, гал хамгаалагчийн дулааны I²t загвар (утсыг хамгаалах зохицуулалт), муу масс,
            унтах горимын гүйдэл (сул гүйдэл) хайх: амперметр + гал хамгаалагч сугалах / мВ уналт → аккумулятор тэсэх хоног
   ecu    — ECU-ийн тохируулга (калибровк): speed-density m = VE·p·V/(R·T), 12×9 VE ба асаалтын зураг (bilinear), цацах хугацаа ба
            ачааллын хувь, өргөн зурвасын λ (саатал + инерц), битүү контурын PI (STFT), λ-аар VE засах (autotune), MBT ба тогшилтын хил
            (октан), тогшилтын хаалттай удирдлага, сул явалтын PI + асаалтын нөөц, эргэлтийн хязгаарлагч (түлш таслалт, гистерезис)
   abs    — ABS-ийн удирдлагын логик: 4 дугуйн загвар (далд Эйлер), Бурхардтын μ(λ), лавлах хурдны үнэлгээ, Bosch маягийн фазын
            машин (барих/сулруулах/нэмэх/импульсээр нэмэх; −a, +a, +A, λ₁ босго), гидромодуляторын оролт/гаралтын хавхлага (√Δp урсгал),
            хойд тэнхлэгийн select-low, GMA (хазайлтын моментын хоцрогдол), split-μ хазайлт, MFDD (UN R13-H), ε = z/k, шүдэт цагирагийн дохио
   airbag — SRS электроник: мөргөлтийн импульс (сургалтын хэлбэр) → 10 кГц түүвэр, CFC 60 маягийн шүүлтүүр (SAE J211 зарчим), ΔV интеграл,
            ΔV(t) хилийн муруй / тогтмол / оргил g алгоритм, урд бүсийн мэдрэгч, safing (тусдаа гулсах цонхны ΔV), 127 мм − 30 мс дүрэм,
            оройтсон асаалтын хориг, сценарийн матриц; асаагуурын хэлхээний оношилгоо (2–3 Ом, спираль кабель, богино холбогч), DTC
   can    — CAN (ISO 11898-1/-2): бит түвшний CBFF фрейм (SOF…IFS), 5 битийн чихэлт, CRC-15 (0x4599), wired-AND арбитраж, үйл явдалд
            суурилсан шин (давтамжтай мессеж, саатал, ачаалал %), TEC/REC → error passive → bus-off (+ сэргэлт), төгсгөлийн резистор
            (60 Ом), τ = R·C ба түүвэрлэх цэг дэх V_diff, H–L богино, DBC-ээр дохио тайлах (Intel, factor/offset)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32. Канвасыг ≤ 10 Гц-ээр
   л зурна; tick дотор геометр, материал үүсгэхгүй. Норматив, загварын тоонууд — сургалтын утга (theory-д тэмдэглэсэн). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GV = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const pickOf = (tbl, k, d) => (Object.prototype.hasOwnProperty.call(tbl, k) ? k : d);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hex2 = (v) => (v & 255).toString(16).toUpperCase().padStart(2, "0");
const hex3 = (v) => (v & 0x7ff).toString(16).toUpperCase().padStart(3, "0");
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
// own() — өөрчлөгддөг (emissive, opacity) материал: X.mat нь хуваалцсан кэш тул түүнийг өөрчилж болохгүй
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.vc) m.vertexColors = true; return m;
};
const mt = (X, c, o) => (typeof c === "string" ? X.mat(c, o || {}) : c);
const cylA = (X, r, len, c, ax = "y", seg = 20, r2) => { const g = new T.CylinderGeometry(r2 ?? r, r, len, seg); if (ax === "x") g.rotateZ(Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); return new T.Mesh(g, mt(X, c)); };
const boxC = (X, w, h, d, c) => new T.Mesh(new T.BoxGeometry(w, h, d), mt(X, c));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const nowS = () => performance.now() / 1000; // busy-гийн бодит цаг (кадрын dt хязгаарлалтаас үл хамаарна)
const low = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
function cmap(t, out) { t = clamp(t, 0, 1); const S = [[0.19, 0.27, 0.73], [0.12, 0.62, 0.92], [0.16, 0.80, 0.55], [0.75, 0.88, 0.22], [0.98, 0.70, 0.13], [0.86, 0.18, 0.12]];
  const f = t * (S.length - 1), i = Math.min(S.length - 2, Math.floor(f)), u = f - i; out[0] = lerp(S[i][0], S[i + 1][0], u); out[1] = lerp(S[i][1], S[i + 1][1], u); out[2] = lerp(S[i][2], S[i + 1][2], u); return out; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// wrapLines — measureText-ээр үгээр мөр хуваана (ганц урт үгийг «…»-ээр таслана); fitTxt — фонтыг min хүртэл багасгаж, дараа нь таслан багтаана
function wrapLines(c, s, maxW, font) {
  c.font = font; const out = []; let cur = "";
  for (const w of String(s).split(" ")) { const t = cur ? cur + " " + w : w; if (!cur || c.measureText(t).width <= maxW) cur = t; else { out.push(cur); cur = w; } }
  if (cur) out.push(cur);
  return out.map((l) => { if (c.measureText(l).width <= maxW) return l; let x = l; while (x.length > 1 && c.measureText(x + "…").width > maxW) x = x.slice(0, -1); return x + "…"; });
}
function fitTxt(c, s, x, y, maxW, o = {}) {
  const mk = (p) => (o.mono ? FM(p) : F(p, o.w || 700)); let p = o.px || 18; s = String(s); c.font = mk(p);
  while (p > (o.min || 16) && c.measureText(s).width > maxW) { p--; c.font = mk(p); }
  if (c.measureText(s).width > maxW) { while (s.length > 1 && c.measureText(s + "…").width > maxW) s = s.slice(0, -1); s += "…"; }
  txt(c, s, x, y, { f: mk(p), c: o.c, a: o.a }); return p;
}
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line, step}], {xr, yr, xl, yl, lines, fs, bg}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const bd of o.bands || []) { c.fillStyle = bd.c; c.fillRect(X0, sy(bd.y1), pw, sy(bd.y0) - sy(bd.y1)); }
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); s.pts.forEach((p, i) => { const X1 = sx(p[0]), Y1 = sy(p[1]); if (!i) c.moveTo(X1, Y1); else if (s.step) { c.lineTo(X1, sy(s.pts[i - 1][1])); c.lineTo(X1, Y1); } else c.lineTo(X1, Y1); }); c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}

/* ---------- 3D туслах ---------- */
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// заагч багаж: 270° шкал; нүүр +z тийш → {g, set(v), dispose()}
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max || 250, min = o.min || 0, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256), span = max - min;
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const st = o.step || span / 5;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, (-225 + 270 * (o.red - min) / span) * D2R, 45 * D2R); c.stroke(); }
  for (let v = min; v <= max + 1e-9; v += st / 5) { const a = (-135 + 270 * (v - min) / span) * D2R, maj = Math.abs((v - min) / st - Math.round((v - min) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = min; v <= max + 1e-9; v += st) { const a = (-135 + 270 * (v - min) / span) * D2R; c.fillText(String(+v.toFixed(2)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(20, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "", 0, 52);
  const tex = ctex(cv), fm = new T.MeshBasicMaterial({ map: tex, toneMapped: false }), face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), fm); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018 * r / 0.3, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  return { g, set(v) { const cur = clamp(fin(v, min), min - 0.02 * span, max + 0.04 * span); needle.rotation.z = -(-135 + 270 * (cur - min) / span) * D2R; } };
}
// дарах бай: харагдахгүй (opacity 0) том бөмбөрцөг — нэг хуруугаар дарахад ≥ 0.4 дм
function hitBall(X, r, shared) { const m = new T.Mesh(new T.SphereGeometry(r, 10, 8), shared); m.renderOrder = 5; return m; }
const hitMat = () => new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
// Гауссын арилгалт (хэсэгчилсэн сонголттой): A (n×n мөрөөр), b → x; ганц матрицад хадгална
function gsolve(A, b, n, x) {
  for (let k = 0; k < n; k++) {
    let p = k, mx = Math.abs(A[k * n + k]); for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i * n + k]); if (v > mx) { mx = v; p = i; } }
    if (mx < 1e-15) { A[k * n + k] = 1e-12; } else if (p !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[k]; b[k] = b[p]; b[p] = t; }
    const d = A[k * n + k];
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / d; if (!f) continue; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k]; }
  }
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i]; }
  return x;
}

const M = {};

/* ======================= wiring — 12 В хэлхээ: реле, гал хамгаалагч, утас, ΔU, муу масс, сул гүйдэл ======================= */
// ISO 6722 (нимгэн ханатай): S мм² → [R'₂₀ мОм/м (дээд хязгаарт ойр), гадна D мм] — сургалтын утга
const WIRE = { "0.35": [52.0, 1.3], "0.5": [37.1, 1.6], "0.75": [24.7, 1.9], "1": [18.5, 2.1], "1.5": [12.7, 2.4], "2.5": [7.6, 3.0], "4": [4.71, 3.7], "6": [3.14, 4.3] };
// ISO 8820-3 мини хавтгай гал хамгаалагч: In → [өнгө, хүйтэн R мОм] (өнгө — стандартын код, R — үйлдвэрийн хүснэгтэд ойр сургалтын утга)
const FUSE = { "5": ["#d6b98c", 17.5], "7.5": ["#8b5a2b", 11.5], "10": ["#dc2626", 7.8], "15": ["#2563eb", 5.0], "20": ["#facc15", 3.7], "25": ["#e5e7eb", 2.9], "30": ["#16a34a", 2.3] };
const FCL = { A: ["A (85 °C)", 85], B: ["B (100 °C)", 100], C: ["C (125 °C)", 125] };
const WFAULT = { rand: "Санамсаргүй (нууц)", none: "Гэмтэлгүй", gnd: "Массын муу холбоос (G1)", conn: "Чийдэнгийн холбогчийн исэлдэлт", bcm: "BCM унтахгүй (F4)", glove: "Бээлийн тасгийн гэрэл асаалттай (F5)", amp: "Өсгөгчийн асаах утас (F6)" };
const WMP = { bat: "Аккумуляторын клемм (+/−)", feed: "Тэжээлийн уналт: АКБ+ → чийдэн+", gnd: "Массын уналт: чийдэн− → АКБ−", lamp: "Чийдэнгийн клемм дээрх U", fuse: "Сонгосон гал хамгаалагчийн мВ", amp: "Амперметр АКБ−-д цуваа (нийт гүйдэл)" };
// зангилаа: 0 АКБ− (суурь), 1 АКБ+, 2 шин, 3–8 F1…F6 гаралт, 9 реле 30, 10 реле 87, 11 чийдэн+, 12 чийдэн−, 13 G1 масс, 14 унтр. оролт,
// 15 унтр. гаралт, 16 реле 86, 17 реле 85, 18 дохио+, 19 тэжээлийн утасны дунд цэг (богино холбоо оруулах)
const WN = 20;
const REQ = [[3, 9, "F1 → реле 30"], [10, 11, "реле 87 → чийдэн+ (тэжээлийн утас)"], [4, 14, "F2 → унтраалга"], [15, 16, "унтраалга → реле 86"], [17, 13, "реле 85 → масс G1"], [12, 13, "чийдэн− → масс G1"]];
const WTERM = { 3: ["F1 гаралт", -5.05, 2.72], 4: ["F2 гаралт", -4.55, 2.72], 9: ["Реле 30", -1.55, 2.95], 10: ["Реле 87", -0.45, 2.95], 16: ["Реле 86", -0.45, 4.35], 17: ["Реле 85", -1.55, 4.35], 14: ["Унтраалга (оролт)", -1.55, 1.15], 15: ["Унтраалга (гаралт)", -0.45, 1.15], 11: ["Чийдэнгийн «+»", 3.55, 2.35], 12: ["Чийдэнгийн «−»", 4.45, 2.35], 13: ["Масс G1 (их бие)", 1.6, 0.85] };

M.wiring = (X) => {
  const P = X.p; let seed = newSeed();
  const S = { con: [], err: 0, sel: -1, sw: false, horn: false, park: false, tp: 0, pulled: [0, 0, 0, 0, 0, 0], blown: [0, 0, 0, 0, 0, 0], th: [0, 0, 0, 0, 0, 0], fil: 0.08, Tw: 25, short: false, tsh: 0, tBlow: null, smoke: 0, fault: "none", hist: [], diagOk: null, rel: false, V: new Float64Array(WN), I: 0, Ilamp: 0, meas: null, maxT: 25, tt: 0, Iw: 0 };
  const nU = WN - 1, GA = new Float64Array(nU * nU), GB = new Float64Array(nU), GX = new Float64Array(nU);
  const cfg = () => ({ S: pickOf(WIRE, String(P.ws), "1.5"), L: num(P.wl, 0.5, 8, 3), In: pickOf(FUSE, String(P.fu), "10"), Ta: num(P.ta, -30, 85, 25), cls: pickOf(FCL, P.cls, "B"), sc: pickOf({ hard: 1, soft: 1 }, P.sc, "soft"), acc: num(P.acc, 1, 600, 60) });
  function pickFault() { const k = pickOf(WFAULT, P.flt, "rand"); if (k !== "rand") return k; const r = rng(seed)(); return ["none", "gnd", "conn", "bcm", "glove", "amp"][Math.min(5, Math.floor(r * 6))]; }
  const has = (a, b) => S.con.some((c) => (c[0] === a && c[1] === b) || (c[0] === b && c[1] === a));
  const done = (i) => has(REQ[i][0], REQ[i][1]);
  const rWire = (Sk, Lm, Tc) => WIRE[Sk][0] * 1e-3 * Lm * (1 + 0.00393 * (Tc - 20));
  const Rf = (k) => FUSE[k][1] * 1e-3;
  const FR = () => [cfg().In, "5", "15", "10", "7.5", "15"];
  const fuseOn = (i) => !S.pulled[i] && !S.blown[i];
  const lampOn = () => S.sw && S.rel && done(0) && done(1) && done(5) && fuseOn(0); // чийдэн бодитоор тэжээлтэй
  // ---- зангилааны шинжилгээ: G·U = I (Нортон: АКБ = U₀/R_i гүйдлийн эх ∥ R_i) ----
  function stamp(a, b, R) { if (!(R > 0) || !Number.isFinite(R)) return; const g = 1 / R; if (a) GA[(a - 1) * nU + a - 1] += g; if (b) GA[(b - 1) * nU + b - 1] += g; if (a && b) { GA[(a - 1) * nU + b - 1] -= g; GA[(b - 1) * nU + a - 1] -= g; } }
  const lampR = (U) => 3.17 * Math.pow(clamp(Math.abs(U), 0.3, 16) / 13.2, 0.4); // H4 55 Вт @ 13.2 В: I ~ U^0.6
  function bcmI() { if (S.fault === "bcm" && S.park) return 0.21; if (!S.park) return 1.2; return S.tp < 1200 ? 1.2 * Math.exp(-S.tp / 400) + 0.022 : 0.022; }
  function solve() {
    const c = cfg(), Ri = 0.008, U0 = 12.6, fr = FR();
    let ul = S.V[11] - S.V[12] || 12; S.rel = false;
    for (let pass = 0; pass < 2; pass++) {
      for (let it = 0; it < 5; it++) {
        GA.fill(0); GB.fill(0);
        stamp(1, 0, Ri); GB[0] += U0 / Ri;
        stamp(1, 2, 0.0014);
        for (let i = 0; i < 6; i++) if (fuseOn(i)) stamp(2, 3 + i, Rf(fr[i]));
        if (done(0)) stamp(3, 9, rWire("1.5", 0.3, 25) + 0.002);
        if (S.rel) stamp(9, 10, 0.005);
        if (done(1)) { const r = rWire(c.S, c.L, S.Tw) / 2; stamp(10, 19, r + 0.002); stamp(19, 11, r + (S.fault === "conn" ? 0.15 : 0.002)); }
        if (done(2)) stamp(4, 14, rWire("0.5", 0.3, 25)); if (S.sw) stamp(14, 15, 0.02); if (done(3)) stamp(15, 16, rWire("0.5", 0.3, 25)); stamp(16, 17, 80); if (done(4)) stamp(17, 13, rWire("0.5", 0.4, 25));
        const rl = lampR(ul) * S.fil; stamp(11, 12, rl / 2);
        if (done(5)) stamp(12, 13, rWire(c.S, 0.5, 25) + 0.002);
        if (S.horn) { stamp(5, 18, 0.01); stamp(18, 13, 2.6); }
        stamp(6, 13, 12.6 / bcmI()); stamp(8, 13, S.fault === "amp" && S.park ? 36 : 3150); if (S.fault === "glove") stamp(7, 13, 36);
        stamp(13, 0, 0.0005 + (S.fault === "gnd" ? 0.25 : 0.001));
        if (S.short && done(1)) stamp(19, 13, c.sc === "hard" ? 0.01 : 0.6);
        for (let k = 1; k < WN; k++) GA[(k - 1) * nU + k - 1] += 1e-9; // хөвөгч зангилааны тогтвортой байдал
        gsolve(GA, GB, nU, GX); S.V[0] = 0; for (let k = 1; k < WN; k++) S.V[k] = fin(GX[k - 1], 0);
        const nu = S.V[11] - S.V[12]; if (Math.abs(nu - ul) < 1e-4) break; ul = nu;
      }
      const coil = S.V[16] - S.V[17], want = coil > 7.5; if (want === S.rel) break; S.rel = want;
    }
    S.I = (12.6 - S.V[1]) / 0.008; S.Ilamp = (S.V[11] - S.V[12]) / Math.max(1e-6, lampR(S.V[11] - S.V[12]) * S.fil / 2);
  }
  const fuseI = (i) => fuseOn(i) ? (S.V[2] - S.V[3 + i]) / Rf(FR()[i]) : 0;
  // ---- гал хамгаалагчийн дулааны загвар: dθ/dt = ((I/I_min)² − θ)/τ, I_min = 1.2·In·(1 − 0.0035(T_a − 23)), τ(r) — ISO 8820-3 муж ----
  function fuseStep(i, dt) {
    if (!fuseOn(i)) return; const c = cfg(), In = +FR()[i], Imin = 1.2 * In * (1 - 0.0035 * (c.Ta - 23)), r = Math.abs(fuseI(i)) / Imin, eq = r * r;
    const tau = 2 + 58 * Math.exp(-Math.max(0, r - 1) * 3);
    if (eq > 1 && S.th[i] < 1) { const tb = tau * Math.log((eq - S.th[i]) / (eq - 1)); if (tb <= dt) { S.th[i] = 1; S.blown[i] = 1; S.tBlow = { i, t: S.tsh + tb, I: Math.abs(fuseI(i)) }; X.note(`F${i + 1} (${FR()[i]} А) тасарлаа: I ≈ ${nf(S.tBlow.I, 1)} А`, true); return; } }
    S.th[i] = eq + (S.th[i] - eq) * Math.exp(-dt / tau);
  }
  // ---- утасны дулаан: c'·dT/dt = I²R'(T) − h·πD·(T − T_a) ----
  function wireStep(dt) {
    const c = cfg(), [Rp, D] = WIRE[c.S], I = done(1) ? Math.abs((S.V[10] - S.V[19]) / Math.max(1e-6, rWire(c.S, c.L, S.Tw) / 2 + 0.002)) : 0;
    const Sm = +c.S * 1e-6, cp = Sm * 8960 * 385 * 1.5, hP = 14 * Math.PI * D * 1e-3, q = I * I * Rp * 1e-3 * (1 + 0.00393 * (S.Tw - 20));
    const eq = c.Ta + q / hP, tau = cp / hP; S.Tw = eq + (S.Tw - eq) * Math.exp(-dt / tau); S.Tw = clamp(S.Tw, -40, 1100); S.maxT = Math.max(S.maxT, S.Tw); S.Iw = I;
  }
  function minBlow() { const c = cfg(), fr = FR(); let m = Infinity; for (let i = 0; i < 6; i++) { if (!fuseOn(i)) continue; const Imin = 1.2 * +fr[i] * (1 - 0.0035 * (c.Ta - 23)), r = Math.abs(fuseI(i)) / Imin, eq = r * r; if (eq > 1) m = Math.min(m, (2 + 58 * Math.exp(-(r - 1) * 3)) * Math.log((eq - S.th[i]) / (eq - 1))); } return m; }
  const ampacity = (Sk, Ta, Tl) => { const [Rp, D] = WIRE[Sk]; return Math.sqrt(Math.max(0, Tl - Ta) * 14 * Math.PI * D * 1e-3 / (Rp * 1e-3 * (1 + 0.00393 * (Tl - 20)))); };

  /* ---- 3D: сургалтын самбар (хэвлэсэн схемтэй канвас), эд ангиуд ---- */
  const PZ = -2.2, PW = 13.2, PH = 5.0, PY = 0.35;
  const panel = X.rbox(PW + 0.3, PH + 0.3, 0.16, 0.06, "#334155", { r: 0.5 }); X.add(panel, 0, PY - 0.15, PZ - 0.1);
  const [pcv, pc] = canvas(2048, 776), ptex = ctex(pcv), pmat = new T.MeshBasicMaterial({ map: ptex, toneMapped: false });
  const pface = new T.Mesh(new T.PlaneGeometry(PW, PH), pmat); pface.position.set(0, PY + PH / 2, PZ); X.g.add(pface);
  X.tag(pface, "Автомашины цахилгааны сургалтын самбар: хэвлэсэн схем (ISO 30/87/85/86 реле, F1…F6, G1 масс)");
  const px = (x) => (x + PW / 2) / PW * 2048, py = (y) => (PY + PH - y) / PH * 776;
  function drawPanel() {
    const c = pc; c.fillStyle = "#e8edf3"; c.fillRect(0, 0, 2048, 776); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1;
    for (let x = 0; x < 2048; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 776); c.stroke(); } for (let y = 0; y < 776; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(2048, y); c.stroke(); }
    txt(c, "12 В гэрэлтүүлэг ба дохионы хэлхээ — сургалтын самбар", 30, 34, { f: F(34, 800), c: "#0f172a" });
    c.setLineDash([10, 8]); c.lineWidth = 4;
    for (const [a, b, n] of REQ) { const A = WTERM[a], B = WTERM[b]; c.strokeStyle = a === 12 || b === 13 ? "#78350f" : "#b91c1c"; c.beginPath(); c.moveTo(px(A[1]), py(A[2])); c.lineTo(px(A[1]), py(lerp(A[2], B[2], 0.5))); c.lineTo(px(B[1]), py(lerp(A[2], B[2], 0.5))); c.lineTo(px(B[1]), py(B[2])); c.stroke(); }
    c.setLineDash([]);
    const SH = { 3: "F1", 4: "F2", 9: "30", 10: "87", 16: "86", 17: "85", 14: "1", 15: "2", 11: "+", 12: "−", 13: "" };
    for (const k in WTERM) { const t = WTERM[k]; txt(c, SH[k], px(t[1]) + 26, py(t[2]) + 30, { f: F(24, 800), c: "#1e293b", a: "left" }); }
    txt(c, "Унтраалга", px(-1.0), py(0.95) + 34, { f: F(22, 700), c: "#1e293b", a: "center" }); txt(c, "Чийдэнгийн холбогч", px(4.0), py(2.0) + 30, { f: F(22, 700), c: "#1e293b", a: "center" });
    const fr = FR(); for (let i = 0; i < 6; i++) txt(c, `F${i + 1} ${fr[i]}А`, px(-5.05 + i * 0.5), py(4.68), { f: F(20, 800), c: "#0f172a", a: "center" });
    txt(c, "F1 гэрэл · F2 реле ороомог · F3 дохио · F4 BCM · F5 салоны гэрэл · F6 радио/өсгөгч", px(-4.1), py(1.7), { f: F(20, 700), c: "#334155", a: "center" });
    txt(c, "Реле: 85–86 ороомог (≈ 80 Ом), 30–87 хэвийн нээлттэй контакт", px(-1.0), py(4.95), { f: F(20, 700), c: "#334155", a: "center" });
    txt(c, "H4 55 Вт × 2", px(4.0), py(4.95), { f: F(22, 800), c: "#334155", a: "center" }); txt(c, "Дохио ≈ 5 А", px(5.6), py(0.62), { f: F(20, 800), c: "#334155", a: "center" });
    txt(c, "⏚ G1", px(1.6), py(0.45), { f: F(26, 800), c: "#78350f", a: "center" });
    ptex.needsUpdate = true;
  }
  drawPanel();
  // гал хамгаалагчийн хайрцаг
  const fbx = X.rbox(3.3, 1.35, 0.4, 0.06, "#1f2937", { r: 0.5 }); X.add(fbx, -3.8, 3.15, PZ + 0.02); X.tag(fbx, "Гал хамгаалагчийн хайрцаг (шин 2, F1…F6 — ISO 8820-3 мини)");
  const fuseG = [], fuseM = [], hm = hitMat();
  for (let i = 0; i < 6; i++) {
    const g = new T.Group(); g.position.set(-5.05 + i * 0.5, 3.55, PZ + 0.45); X.g.add(g);
    const m = own(X, FUSE[FR()[i]][0], { r: 0.35, op: 0.92 }); fuseM.push(m); const b = boxC(X, 0.3, 0.36, 0.12, m); g.add(b);
    const blade = boxC(X, 0.24, 0.2, 0.04, X.mat("#d1d5db", { m: 0.9, r: 0.25 })); blade.position.y = -0.27; g.add(blade);
    const h = hitBall(X, 0.24, hm); g.add(h); X.tag(h, `F${i + 1}: дарж сугална / буцааж хийнэ`, () => toggleFuse(i)); fuseG.push(g);
  }
  // реле
  const relay = X.rbox(0.9, 0.9, 0.8, 0.06, "#111827", { r: 0.5 }); X.add(relay, -1.0, 3.2, PZ + 0.02); X.tag(relay, "Мини ISO реле: 85–86 ороомог, 30–87 хэвийн нээлттэй контакт (татах ≥ 7.5 В, сургалтын)");
  const relLed = own(X, "#3f3f46", { e: "#22c55e", ei: 0 }); const rl = X.sphere(0.07, relLed); X.add(rl, -1.0, 4.18, PZ + 0.45);
  // унтраалга
  const swB = X.rbox(0.9, 0.7, 0.3, 0.05, "#e5e7eb", { r: 0.5 }); X.add(swB, -1.0, 1.25, PZ + 0.02);
  const lever = new T.Group(); lever.position.set(-1.0, 1.6, PZ + 0.35); X.g.add(lever); const lv = X.cyl(0.07, 0.09, 0.45, "#111827"); lv.rotation.x = Math.PI / 2; lv.position.z = 0.2; lever.add(lv);
  X.tag(swB, "Гэрлийн унтраалга (реле ороомгийг удирдана) — дарж асаана/унтраана", () => I.onAction("sw"));
  // гэрлийн чийдэн (тусгал + шил) ба гэрлийн туяа
  const lensM = own(X, "#fef9c3", { e: "#fde68a", ei: 0 }), beamM = new T.MeshBasicMaterial({ color: X.col("#fff3b0"), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const beamG = new T.ConeGeometry(0.55, 1.8, 24, 1, true); beamG.rotateX(-Math.PI / 2); beamG.translate(0, 0, 0.9);
  [3.1, 4.9].forEach((x) => { const bowl = X.lathe([[0.02, 0], [0.4, 0.06], [0.62, 0.32], [0.66, 0.42]], "#cbd5e1", { m: 0.9, r: 0.2 }); bowl.rotation.x = Math.PI / 2; X.add(bowl, x, 3.75, PZ + 0.05);
    const lens = X.cyl(0.64, 0.64, 0.05, lensM, { seg: 32 }); lens.rotation.x = Math.PI / 2; X.add(lens, x, 3.75, PZ + 0.5); X.tag(lens, "H4 чийдэн 55 Вт (13.2 В): гэрлийн урсгал Φ ≈ Φ₀·(U/13.2)^3.4");
    const bm = new T.Mesh(beamG, beamM); bm.position.set(x, 3.75, PZ + 0.52); X.g.add(bm); });
  const lc = X.rbox(1.4, 0.4, 0.3, 0.04, "#374151"); X.add(lc, 4.0, 2.2, PZ + 0.02);
  // дохио
  const horn = X.lathe([[0.08, 0], [0.18, 0.2], [0.42, 0.5], [0.46, 0.56]], "#111827", { r: 0.4 }); horn.rotation.x = Math.PI / 2; X.add(horn, 5.6, 1.4, PZ + 0.05); X.tag(horn, "Дохио ≈ 2.6 Ом (≈ 5 А), F3 15 А");
  // BCM, салоны гэрэл, өсгөгч (урьдчилан холбосон)
  const bcm = X.rbox(0.9, 0.6, 0.3, 0.05, "#0f766e"); X.add(bcm, -5.0, 1.0, PZ + 0.02); X.tag(bcm, "BCM (их биеийн удирдлагын блок): сэрүүн ≈ 1.2 А, унтах горимд ≈ 22 мА (20 мин дараа)");
  const glv = X.rbox(0.6, 0.4, 0.25, 0.04, "#a16207"); X.add(glv, -3.8, 1.05, PZ + 0.02); X.tag(glv, "Бээлийн тасгийн гэрэл 5 Вт (F5) — хаалганы унтраалгаар");
  const amp = X.rbox(0.8, 0.5, 0.3, 0.04, "#4b5563"); X.add(amp, -2.7, 1.0, PZ + 0.02); X.tag(amp, "Радио/өсгөгч (F6): санах ойн гүйдэл ≈ 4 мА");
  const g1 = X.cyl(0.16, 0.2, 0.25, "#a3a3a3", { m: 0.8, r: 0.3 }); g1.rotation.x = Math.PI / 2; X.add(g1, 1.6, 0.85, PZ + 0.05);
  // аккумулятор (ширээн дээр) ба үндсэн кабель
  const batG = new T.Group(); X.add(batG, -6.2, 0, 0.9); batG.add(X.rbox(2.4, 1.7, 1.5, 0.06, "#1f2937", { r: 0.6 }));
  const pp = X.cyl(0.14, 0.16, 0.22, "#b91c1c", { m: 0.5 }); pp.position.set(0.7, 1.7, 0.3); batG.add(pp); const pn = X.cyl(0.13, 0.15, 0.22, "#111827", { m: 0.5 }); pn.position.set(-0.7, 1.7, 0.3); batG.add(pn);
  X.tag(batG, "Аккумулятор 12 В 60 А·ц (U₀ = 12.6 В, R_i ≈ 8 мОм — сургалтын)");
  X.g.add(X.tube([[-5.5, 1.92, 1.2], [-5.4, 2.6, 0.4], [-4.8, 3.0, PZ + 0.6], [-3.9, 3.2, PZ + 0.25]], 0.07, "#b91c1c"));
  X.g.add(X.tube([[-6.9, 1.92, 1.2], [-7.0, 1.4, 0.2], [-6.4, 0.6, PZ + 0.6], [1.6, 0.6, PZ + 0.4], [1.6, 0.85, PZ + 0.2]], 0.07, "#111827"));
  // урьдчилан холбосон утаснууд
  [[-4.05, 3.15, -5.0, 1.3], [-3.55, 3.15, -3.8, 1.25], [-3.05, 3.15, -2.7, 1.25], [-5.0, 0.7, 1.6, 0.85], [-3.8, 0.85, 1.6, 0.85], [-2.7, 0.75, 1.6, 0.85], [-4.3, 3.15, 5.6, 1.6], [5.6, 1.2, 1.6, 0.85]].forEach(([x1, y1, x2, y2]) => X.g.add(X.tube([[x1, y1, PZ + 0.25], [lerp(x1, x2, 0.3), Math.min(y1, y2) - 0.25, PZ + 0.3], [lerp(x1, x2, 0.7), Math.min(y1, y2) - 0.25, PZ + 0.3], [x2, y2, PZ + 0.25]], 0.03, "#475569")));
  // холбох цэгүүд (дарах бай)
  const termM = {}, termH = {};
  for (const k in WTERM) { const t = WTERM[k], m = own(X, "#d4d4d8", { m: 0.8, r: 0.3, e: "#f59e0b", ei: 0 }); termM[k] = m; const s = X.sphere(0.11, m, { seg: 14 }); X.add(s, t[1], t[2], PZ + 0.3);
    const h = hitBall(X, 0.24, hm); X.add(h, t[1], t[2], PZ + 0.3); X.tag(h, t[0] + " — утас холбох цэг", () => pickTerm(+k)); termH[k] = h; }
  const wireMesh = []; let feedMesh = null; const feedM = own(X, "#dc2626", { r: 0.45, e: "#ff3b00", ei: 0 }), gndM = own(X, "#5b3a1a", { r: 0.5 }), sigM = own(X, "#2563eb", { r: 0.5 });
  function wirePath(a, b) { const A = WTERM[a], B = WTERM[b], z = PZ + 0.3, zo = PZ + 0.62, my = lerp(A[2], B[2], 0.5); return [[A[1], A[2], z], [A[1], A[2], zo], [A[1], my, zo], [B[1], my, zo], [B[1], B[2], zo], [B[1], B[2], z]]; }
  function buildWires() {
    for (const m of wireMesh) { m.geometry.dispose(); X.g.remove(m); } wireMesh.length = 0; feedMesh = null;
    for (const [a, b] of S.con) { const pts = wirePath(a, b).map((p) => new T.Vector3(...p)); const curve = new T.CatmullRomCurve3(pts, false, "catmullrom", 0.1);
      const isFeed = (a === 10 && b === 11) || (a === 11 && b === 10), isG = a === 13 || b === 13 || a === 12 || b === 12;
      const m = new T.Mesh(new T.TubeGeometry(curve, 40, isFeed ? 0.055 : 0.04, 8, false), isFeed ? feedM : isG ? gndM : sigM); X.g.add(m); wireMesh.push(m); if (isFeed) { feedMesh = m; X.tag(m, "Тэжээлийн утас (ISO 6722): огтлол, урт — параметрээр"); } }
  }
  function pickTerm(k) {
    if (S.sel < 0) { S.sel = k; termM[k].emissiveIntensity = 1.2; X.note(`«${WTERM[k][0]}» сонгогдлоо — хоёр дахь цэгийг дарна уу`); return; }
    const a = S.sel; termM[a].emissiveIntensity = 0; S.sel = -1; if (a === k) return;
    const r = REQ.findIndex((q) => (q[0] === a && q[1] === k) || (q[0] === k && q[1] === a));
    if (r < 0) { S.err++; X.note(`Схемд «${WTERM[a][0]} → ${WTERM[k][0]}» холболт байхгүй (алдаа ${S.err})`, true); return; }
    if (done(r)) { X.note("Энэ утас аль хэдийн холбогдсон"); return; }
    S.con.push([REQ[r][0], REQ[r][1]]); buildWires(); X.note("Холбогдлоо: " + REQ[r][2]); afterWire();
  }
  function afterWire() { const n = REQ.filter((_, i) => done(i)).length; if (n === REQ.length) { X.step(0); X.note(`Схем бүрэн угсрагдлаа (буруу оролдлого: ${S.err})`); } solve(); }
  function toggleFuse(i) { if (S.blown[i] && !S.pulled[i]) { S.pulled[i] = 1; X.note(`F${i + 1} (тасарсан) сугаллаа — «Гал хамгаалагч солих»-оор шинийг хийнэ`); } else { S.pulled[i] = S.pulled[i] ? 0 : 1; if (!S.pulled[i]) { S.blown[i] = 0; S.th[i] = 0; } X.note(`F${i + 1} ${S.pulled[i] ? "сугаллаа" : "буцааж хийлээ"}`); }
    if (S.park && S.pulled[i]) X.step(3); solve(); }
  // мультиметр
  const mmG = new T.Group(); X.add(mmG, 5.3, 0, 1.6); mmG.rotation.x = -0.5; mmG.add(X.rbox(1.6, 2.4, 0.4, 0.12, "#facc15", { r: 0.5 }));
  const mscr = X.screen(1.3, 0.75, { px: 512, bg: "#c7d2c3" }); mscr.mesh.position.set(0, 1.85, 0.21); mmG.add(mscr.mesh);
  const knob = X.cyl(0.32, 0.32, 0.1, "#111827"); knob.rotation.x = Math.PI / 2; knob.position.set(0, 0.95, 0.22); mmG.add(knob); X.tag(mmG, "Тоон мультиметр (DC В, мВ, А/мА) — хэмжих цэгийг параметрээр");
  const probes = []; let probeK = ""; function buildProbes() { const pk = `${P.mp}|${P.fs}`; if (pk === probeK && probes.length) return; probeK = pk; for (const m of probes) { m.geometry.dispose(); X.g.remove(m); } probes.length = 0;
    const mp = pickOf(WMP, P.mp, "feed"), at = { bat: [[-5.5, 1.92, 1.2], [-6.9, 1.92, 1.2]], feed: [[-5.5, 1.92, 1.2], [3.55, 2.35, PZ + 0.35]], gnd: [[4.45, 2.35, PZ + 0.35], [-6.9, 1.92, 1.2]], lamp: [[3.55, 2.35, PZ + 0.35], [4.45, 2.35, PZ + 0.35]], fuse: [[-5.05 + num(P.fs, 1, 6, 1) * 0.5 - 0.6, 3.75, PZ + 0.55], [-5.05 + num(P.fs, 1, 6, 1) * 0.5 - 0.4, 3.75, PZ + 0.55]], amp: [[-6.9, 1.92, 1.2], [-7.2, 0.4, 1.6]] }[mp];
    [["#dc2626", at[0]], ["#111827", at[1]]].forEach(([cc, p], j) => { const m = X.tube([[5.3 + (j ? 0.3 : -0.3), 0.5, 1.9], [lerp(5.3, p[0], 0.5), 0.3 + Math.max(p[1], 1.2), lerp(1.9, p[2], 0.5) + 0.4], p], 0.025, cc); X.g.add(m); probes.push(m); }); }
  // утаа (тусгаарлага задрах үед)
  const NSM = low() ? 40 : 80, smPos = new Float32Array(NSM * 3), smG = new T.BufferGeometry(); smG.setAttribute("position", new T.BufferAttribute(smPos, 3));
  const smM = new T.PointsMaterial({ color: X.col("#9ca3af"), size: 0.16, transparent: true, opacity: 0, depthWrite: false }); const smoke = new T.Points(smG, smM); X.g.add(smoke);
  const smR = rng(77); const smP = Array.from({ length: NSM }, () => ({ x: 0, y: -9, z: 0, v: 0 }));

  /* ---- хэмжилт, дүгнэлт ---- */
  function measure() {
    solve(); const mp = pickOf(WMP, P.mp, "feed"), V = S.V; let v, u, nt = "";
    if (mp === "bat") { v = V[1] - V[0]; u = "В"; }
    else if (mp === "feed") { v = V[1] - V[11]; u = "В"; nt = v <= 0.5 ? "≤ 0.5 В — хэвийн" : "> 0.5 В — тэжээлийн талд эсэргүүцэл их"; }
    else if (mp === "gnd") { v = V[12] - V[0]; u = "В"; nt = v <= 0.2 ? "≤ 0.2 В — хэвийн" : "> 0.2 В — массын холболт муу"; }
    else if (mp === "lamp") { v = V[11] - V[12]; u = "В"; nt = `Φ ≈ ${nf(100 * Math.pow(Math.max(0, v) / 13.2, 3.4), 0)} % (13.2 В-той харьцуулахад)`; }
    else if (mp === "fuse") { const i = num(P.fs, 1, 6, 1) - 1; v = fuseOn(i) ? (V[2] - V[3 + i]) * 1000 : NaN; u = "мВ"; nt = fuseOn(i) ? `F${i + 1} ${FR()[i]} А, R ≈ ${FUSE[FR()[i]][1]} мОм → I ≈ ${nf(v / FUSE[FR()[i]][1] * 1000, 0)} мА` : "гал хамгаалагч байхгүй"; }
    else { v = S.I; u = "А"; if (Math.abs(v) < 2) { v *= 1000; u = "мА"; } nt = S.park ? (S.tp < 1200 ? `модуль сэрүүн (${nf((1200 - S.tp) / 60, 0)} мин дараа унтана)` : `унтах горим: ${nf(Math.abs(S.I) * 1000, 0)} мА → ${nf(30 / Math.max(1e-4, Math.abs(S.I)) / 24, 0)} хоног`) : "ажиллагааны гүйдэл"; }
    S.meas = { mp, v, u }; X.row([S.park ? "Зогсоол" : S.sw ? "Гэрэл асаалттай" : "Гэрэл унтарсан", WMP[mp].split(":")[0], +nf(v, u === "мВ" || u === "мА" ? 1 : 3), u, nt]);
    S.hist.push([mp, +fin(v).toFixed(4), S.sw ? 1 : 0, S.park ? 1 : 0]); if (S.hist.length > 40) S.hist.shift();
    if ((mp === "feed" || mp === "gnd") && S.sw && S.rel) X.step(1); if (mp === "gnd" || mp === "feed") X.step(2);
  }
  function verdict() {
    const c = cfg(), n = REQ.filter((_, i) => done(i)).length, fr = FR(), In = +fr[0], Tl = FCL[c.cls][1], Ia = ampacity(c.S, c.Ta, Tl), Ifuse = 1.2 * In * (1 - 0.0035 * (c.Ta - 23));
    const ok = Ifuse <= Ia, dU = S.V[1] - S.V[11], dG = S.V[12], lampU = S.V[11] - S.V[12], phi = 100 * Math.pow(Math.max(0, lampU) / 13.2, 3.4);
    let h = `<b>Угсралт:</b> ${n}/${REQ.length} утас, буруу оролдлого ${S.err}. `;
    if (S.sw && S.rel) h += `<b>Гэрэл:</b> I ≈ ${nf(S.Ilamp, 2)} А, тэжээлийн уналт ${nf(dU, 2)} В, массын уналт ${nf(dG, 2)} В, чийдэн дээр ${nf(lampU, 2)} В → Φ ≈ ${nf(phi, 0)} %. `;
    h += `<br><b>Утас ба гал хамгаалагч:</b> ${c.S} мм² (${FCL[c.cls][0]}, T<sub>a</sub> = ${c.Ta} °C) зөвшөөрөгдөх гүйдэл ≈ ${nf(Ia, 1)} А; F1 ${In} А-ийн тасрахгүй дээд гүйдэл ≈ ${nf(Ifuse, 1)} А → ${ok ? "гал хамгаалагч утсыг <b>хамгаална</b>" : "<b>хамгаалахгүй</b>: хагас богино холболтод утас гал хамгаалагчаас түрүүлж халж болзошгүй"}. `;
    if (S.Ilamp > 0.5) h += S.Ilamp > 0.8 * In ? `Ачаалал ${nf(S.Ilamp, 1)} А &gt; 0.8·In — гал хамгаалагч хэт ачаалалтай (хөгширч тасарна). ` : "";
    if (S.maxT > Tl) h += `<b>Анхаар:</b> утасны T хамгийн их ${nf(S.maxT, 0)} °C &gt; ${Tl} °C ангийн хязгаар. `;
    if (S.tBlow) h += `F${S.tBlow.i + 1} ${nf(S.tBlow.I, 0)} А гүйдлээр тасарсан. `;
    if (S.park) h += `<br><b>Зогсоол:</b> ${S.tp >= 1200 ? `унтах горимын гүйдэл ${nf(Math.abs(S.I) * 1000, 0)} мА (хэвийн ≤ 50 мА) → 60 А·ц аккумулятор (50 % хүртэл) ≈ ${nf(30 / Math.max(1e-4, Math.abs(S.I)) / 24, 0)} хоног тэснэ.` : "модулиуд хараахан унтаагүй — хүлээнэ."}`;
    if (S.diagOk != null) h += `<br><b>Онош:</b> ${S.diagOk ? "зөв ✔" : "буруу ✘"} (жинхэнэ гэмтэл: ${WFAULT[S.fault]}).`;
    X.result(h);
  }
  function setChart() {
    const cv = P.cv || "tI", c = cfg(); X.plotClear();
    if (cv === "tI") { X.chartCfg({ x: "I / In", y: "t, с (log)", type: "line", logy: true, xr: [1, 10], yr: [0.001, 1000], lines: [], series: [{ n: `${c.In} А, T_a = ${c.Ta} °C`, c: "#2563eb" }, { n: "ISO 8820-3 муж (доод)", c: "#94a3b8" }, { n: "ISO 8820-3 муж (дээд)", c: "#64748b" }] });
      const a = [], Imin = 1.2 * (1 - 0.0035 * (c.Ta - 23)); for (let k = 1.0; k <= 10; k += 0.05) { const r = k / Imin; if (r <= 1.0005) continue; const tau = 2 + 58 * Math.exp(-(r - 1) * 3); a.push([+k.toFixed(2), +(tau * Math.log(r * r / (r * r - 1))).toPrecision(4)]); } X.plotSet(0, a);
      X.plotSet(1, [[1.35, 0.75], [2, 0.15], [3.5, 0.02], [6, 0.005]]); X.plotSet(2, [[1.35, 600], [2, 5], [3.5, 0.5], [6, 0.1]]); }
    else if (cv === "dU") { X.chartCfg({ x: "S, мм²", y: "ΔU тэжээл, В", type: "both", logy: false, xr: [0, 6.5], yr: null, lines: [{ y: 0.5, n: "0.5 В", c: "#e11d48" }], series: [{ n: `L = ${c.L} м, I ≈ 8 А`, c: "#2563eb" }] });
      X.plotSet(0, Object.keys(WIRE).map((k) => [+k, +(8 * WIRE[k][0] * 1e-3 * c.L * 1.1).toFixed(3)])); }
    else if (cv === "Tw") X.chartCfg({ x: "t, с", y: "T утас, °C", type: "line", logy: false, xr: null, yr: null, lines: [{ y: FCL[c.cls][1], n: "ангийн хязгаар", c: "#e11d48" }], series: [{ n: "Тэжээлийн утас", c: "#ea580c" }] });
    else X.chartCfg({ x: "t, мин", y: "I, мА", type: "line", logy: false, xr: null, yr: null, lines: [{ y: 50, n: "50 мА", c: "#e11d48" }], series: [{ n: "Нийт гүйдэл (зогсоол)", c: "#7c3aed" }] });
  }
  let dispK = "";
  function drawMeter() {
    const mp = pickOf(WMP, P.mp, "feed"), V = S.V; let v, u;
    if (mp === "bat") { v = V[1]; u = "V DC"; } else if (mp === "feed") { v = V[1] - V[11]; u = "V DC"; } else if (mp === "gnd") { v = V[12]; u = "V DC"; } else if (mp === "lamp") { v = V[11] - V[12]; u = "V DC"; }
    else if (mp === "fuse") { const i = num(P.fs, 1, 6, 1) - 1; v = fuseOn(i) ? (V[2] - V[3 + i]) * 1000 : NaN; u = "mV DC"; } else { v = S.I; u = "A DC"; if (Math.abs(v) < 2) { v *= 1000; u = "mA DC"; } }
    const s = Number.isFinite(v) ? v.toFixed(Math.abs(v) >= 100 ? 1 : Math.abs(v) >= 10 ? 2 : 3) : "OL", k = s + u; if (k === dispK) return; dispK = k;
    mscr.set((c, W, H) => { c.fillStyle = "#c7d2c3"; c.fillRect(0, 0, W, H); txt(c, s, W - 24, H * 0.48, { f: FM(110), c: "#111827", a: "right" }); txt(c, u, W - 24, H * 0.86, { f: F(34, 800), c: "#111827", a: "right" }); txt(c, S.park ? "ЗОГСООЛ" : "", 20, 30, { f: F(26, 800), c: "#334155" }); });
  }
  function resetAll() {
    S.con = []; S.err = 0; S.sel = -1; S.sw = false; S.horn = false; S.park = false; S.tp = 0; S.pulled.fill(0); S.blown.fill(0); S.th.fill(0); S.fil = 0.08; S.Tw = cfg().Ta; S.maxT = S.Tw; S.short = false; S.tsh = 0; S.tBlow = null; S.smoke = 0; S.hist = []; S.diagOk = null; S.meas = null;
    for (const k in termM) termM[k].emissiveIntensity = 0; S.fault = pickFault(); buildWires(); buildProbes(); solve(); dispK = ""; drawMeter(); setChart(); X.clearRows(); S.tt = 0;
  }

  const I = {
    title: "Автомашины 12 В хэлхээ: реле, гал хамгаалагч (ISO 8820-3), утасны огтлол (ISO 6722), хүчдэлийн уналт, муу масс, сул гүйдэл",
    goal: "Сургалтын самбар дээр гэрлийн хэлхээг <b>реле (30/87/85/86)</b>-ээр схемийн дагуу угсарч, утасны <b>огтлол ба урт</b>, <b>гал хамгаалагч</b>-ийг сонгох; ачаалалтай үед <b>тэжээлийн ба массын талын хүчдэлийн уналт</b>-ыг хэмжиж, гэрлийн урсгалд үзүүлэх нөлөөг үнэлэх; <b>хагас богино холболт</b>-оор гал хамгаалагч утсыг хамгаалж буйг (I²t) шалгах; машиныг унтуулж <b>сул гүйдэл (parasitic draw)</b>-ийг гал хамгаалагч сугалах ба мВ уналтын аргаар хайж, нуугдмал гэмтлийг оношлох.",
    kit: ["Сургалтын самбар: гал хамгаалагчийн хайрцаг F1…F6 (ISO 8820-3 мини), мини ISO реле, гэрлийн унтраалга", "H4 55 Вт гэрэл × 2, дохио (≈ 5 А), BCM, салоны гэрэл, радио/өсгөгч", "Аккумулятор 12 В 60 А·ц, үндсэн кабель 25 мм², их биеийн масс G1", "ISO 6722 утас 0.35…6 мм² (A/B/C дулааны анги)", "Тоон мультиметр (DC В, мВ, 10 А / мА муж)", "Нөөц гал хамгаалагч, сугалагч хавчаар"],
    theory: "<p><b>Зангилааны шинжилгээ:</b> хэлхээг G·U = I хэлбэрээр (G — дамжуулалтын матриц, 19 зангилаа) Гауссын аргаар бодно; аккумулятор — Нортоны эквивалент (U₀/R<sub>i</sub> ∥ R<sub>i</sub>, R<sub>i</sub> ≈ 8 мОм). Чийдэнгийн утас шугаман бус: I ~ U<sup>0.6</sup> ⇒ R(U) = R₀(U/13.2)<sup>0.4</sup> (давтан бодно), хүйтэн утаслаг ≈ 1/12 R — асаах үеийн цохилт гүйдэл. Гэрлийн урсгал Φ ≈ Φ₀(U/13.2)<sup>3.4</sup>: 0.5 В уналт ≈ 12 % бага гэрэл.</p>" +
      "<p><b>Утас:</b> ΔU = I·ρL/S = I·R'·L, R'(T) = R'₂₀(1 + 0.00393(T − 20)); ISO 6722-ийн R'₂₀ (0.5 мм² ≈ 37.1, 1.5 мм² ≈ 12.7 мОм/м). Дулааны тэнцвэр c'·dT/dt = I²R' − h·πD(T − T<sub>a</sub>), h ≈ 14 Вт/(м²·К) (сургалтын); тусгаарлагын ангийн хязгаар A 85, B 100, C 125 °C. Хүчдэлийн уналтын зөвлөмж: тэжээл ≤ 0.5 В, масс ≤ 0.2 В (сургалтын, үйлдвэрийн гарын авлагаас хамаарна).</p>" +
      "<p><b>Гал хамгаалагч (ISO 8820-3 зарчим):</b> дулааны загвар dθ/dt = ((I/I<sub>min</sub>)² − θ)/τ, θ = 1 үед тасарна; I<sub>min</sub> ≈ 1.2·In·(1 − 0.0035(T<sub>a</sub> − 23)); их гүйдэлд I²t ≈ τ·I<sub>min</sub>² (адиабат). Стандартын муж: 135 % → 0.75–600 с, 200 % → 0.15–5 с, 350 % → 0.02–0.5 с, 600 % → 0.005–0.1 с. <b>Гал хамгаалагч утсыг хамгаална</b>: I<sub>min</sub> ≤ утасны зөвшөөрөгдөх гүйдэл; ачаалал ≤ 0.8·In.</p>" +
      "<p><b>Сул гүйдэл:</b> түлхүүр сугалж, хаалга түгжсэний дараа модулиуд унтах хүртэл (энд 20 мин) хүлээж, амперметрийг АКБ−-д цуваа холбоно; гал хамгаалагчийг нэг нэгээр сугалах эсвэл гал хамгаалагч дээрх мВ-ыг хэмжиж I = U/R-ээр олно. Тэсэх хоног ≈ 0.5·C/(I·24) (50 % SOC-д асаалт эргэлзээтэй — сургалтын). Хэвийн ≤ 20–50 мА.</p>",
    safety: "Хэлхээг угсрах, задлахдаа гэрэл, унтраалгыг унтраана; богино холболтын туршилтыг зөвхөн гал хамгаалагчтай, хамгаалалтын шилтэй хийнэ. Гал хамгаалагчийг их номиналаар бүү соль — утас шатаж гал гарна. Амперметрийг АКБ−-д цуваа холбохдоо 10 А мужаас эхэлнэ; асаагчийг эргүүлэхгүй (мультиметрийн гал хамгаалагч тасарна). Хүчилтэй аккумуляторын дэргэд оч гаргахгүй, бөгж, цаг тайлна.",
    steps: ["Схемийн дагуу 6 утсыг холбоно (цэгийг дараалан дарах эсвэл «Дараагийн утас»)", "Гэрлийг асааж тэжээл ба массын хүчдэлийн уналтыг хэмжинэ", "Уналтын хэмжилтээр муу холбоосыг (масс/холбогч) олж, огтлол, уртын нөлөөг харьцуулна", "Машиныг унтуулж сул гүйдлийг хэмжин гал хамгаалагч сугалж эх үүсвэрийг хайна", "Хагас/хатуу богино холболтоор гал хамгаалагч–утасны зохицуулалтыг шалгаж, оношоо шалгуулна"],
    params: [
      { k: "ws", n: "Тэжээлийн утасны огтлол (ISO 6722)", opts: Object.keys(WIRE).map((k) => [k, k + " мм²"]), v: "1.5" },
      { k: "wl", n: "Тэжээлийн утасны урт", u: "м", min: 0.5, max: 8, step: 0.5, v: 3 },
      { k: "fu", n: "F1 гал хамгаалагч", opts: Object.keys(FUSE).map((k) => [k, k + " А"]), v: "15" },
      { k: "cls", n: "Утасны дулааны анги", opts: Object.entries(FCL).map(([k, v]) => [k, v[0]]), v: "B" },
      { k: "ta", n: "Орчны температур", u: "°C", min: -30, max: 85, step: 5, v: 25 },
      { k: "mp", n: "Мультиметрийн хэмжих цэг", opts: Object.entries(WMP), v: "feed" },
      { k: "fs", n: "мВ хэмжих гал хамгаалагч (F№)", min: 1, max: 6, step: 1, v: 4 },
      { k: "sc", n: "Богино холболтын төрөл", opts: [["soft", "Хагас (≈ 0.6 Ом, нүүрсжсэн тусгаарлага)"], ["hard", "Хатуу (≈ 0.01 Ом, их биед шүргэсэн)"]], v: "soft" },
      { k: "flt", n: "Нуугдмал гэмтэл", opts: Object.entries(WFAULT), v: "rand" },
      { k: "dg", n: "Таны онош", opts: [["none", "Гэмтэлгүй"], ["gnd", "Массын муу холбоос (G1)"], ["conn", "Чийдэнгийн холбогч"], ["bcm", "BCM (F4)"], ["glove", "Бээлийн тасгийн гэрэл (F5)"], ["amp", "Өсгөгч (F6)"]], v: "none" },
      { k: "acc", n: "Хугацааны хурдасгал", u: "×", min: 1, max: 600, step: 1, v: 60 },
      { k: "cv", n: "График", opts: [["tI", "Гал хамгаалагчийн t–I шинж"], ["dU", "ΔU ↔ огтлол"], ["Tw", "Утасны температур (хугацаа)"], ["park", "Зогсоолын гүйдэл (хугацаа)"]], v: "tI" },
    ],
    actions: [{ k: "next", n: "Дараагийн утсыг холбох", icon: "plus" }, { k: "sw", n: "Гэрэл асаах/унтраах", pri: true, icon: "bolt" }, { k: "horn", n: "Дохио (дарж байх)", hold: true, icon: "zap" }, { k: "meas", n: "Хэмжих", icon: "rec" },
      { k: "park", n: "Машиныг түгжиж унтуулах", icon: "timer" }, { k: "fuse", n: "F№ сугалах / хийх", icon: "minus" }, { k: "short", n: "Богино холболт оруулах", icon: "fire" }, { k: "repl", n: "Гал хамгаалагч солих", icon: "reset" }, { k: "diag", n: "Онош шалгах", icon: "check" }],
    chart: { x: "I / In", y: "t, с", type: "line", logy: true, series: [{ n: "t–I" }] },
    cols: ["Төлөв", "Хэмжилт", "Утга", "Нэгж", "Тайлбар"],
    view: { pos: [0.2, 6.0, 14.4], target: [0, 2.3, -1.0] },
    reset() { resetAll(); X.result(null); },
    onParam(k) {
      if (k === "flt") { seed = newSeed(); S.fault = pickFault(); S.diagOk = null; X.note("Гэмтлийн тохиргоо шинэчлэгдлээ"); }
      if (k === "fu") { fuseM[0].color.copy(X.col(FUSE[cfg().In][0])); S.blown[0] = 0; S.th[0] = 0; drawPanel(); }
      if (k === "mp" || k === "fs") { buildProbes(); dispK = ""; }
      if (k === "ta" && !S.sw) S.Tw = cfg().Ta;
      if (k !== "cv") solve(); setChart();
    },
    onAction(k, down) {
      if (k === "horn") { S.horn = !!down; solve(); return; }
      if (k === "next") { const r = REQ.findIndex((_, i) => !done(i)); if (r < 0) { X.note("Бүх утас холбогдсон"); return; } S.con.push([REQ[r][0], REQ[r][1]]); buildWires(); X.note("Холбогдлоо: " + REQ[r][2]); afterWire(); }
      else if (k === "sw") { if (S.park) { S.park = false; S.tp = 0; X.note("Машин сэрлээ (зогсоол дууслаа)"); } S.sw = !S.sw; if (S.sw) S.fil = Math.min(S.fil, 0.08); solve(); X.act("sw", { on: S.sw }); if (S.sw && !S.rel) X.note(REQ.slice(2, 5).every((_, i) => done(i + 2)) ? "Реле татсангүй — ороомгийн хэлхээ/F2-ыг шалгана уу" : "Ороомгийн хэлхээ (F2 → унтраалга → 86, 85 → масс) бүрэн биш", true); }
      else if (k === "meas") { measure(); drawMeter(); }
      else if (k === "park") { S.sw = false; S.horn = false; S.short = false; S.park = true; S.tp = 0; solve(); X.act("sw", { on: false }); X.note("Түлхүүр сугалж, хаалга түгжив — модулиуд 20 минутын дараа унтана (хурдасгалаар)"); X.plotClear(); setChart(); }
      else if (k === "fuse") { toggleFuse(num(P.fs, 1, 6, 1) - 1); }
      else if (k === "short") { if (!done(1)) { X.note("Эхлээд тэжээлийн утсыг (87 → чийдэн+) холбоно уу", true); return; } S.short = !S.short; S.tsh = 0; S.tBlow = null; solve(); X.act("short", { on: S.short }); if (S.short) { X.step(4); X.note(cfg().sc === "hard" ? "Хатуу богино: утас их биед шүргэв" : "Хагас богино: тусгаарлага нүүрсжиж ≈ 0.6 Ом гүйдэл алдаж байна", true); } }
      else if (k === "repl") { const i = S.blown.findIndex((b) => b); if (i < 0) { X.note("Тасарсан гал хамгаалагч алга"); return; } if (S.short) { X.note("Эхлээд богино холболтыг арилгана уу — шинэ гал хамгаалагч мөн тасарна", true); return; } S.blown[i] = 0; S.pulled[i] = 0; S.th[i] = 0; S.fil = 0.08; solve(); X.note(`F${i + 1}-ийг ижил номиналаар солив`); }
      else if (k === "diag") { const g = pickOf({ none: 1, gnd: 1, conn: 1, bcm: 1, glove: 1, amp: 1 }, P.dg, "none"); S.diagOk = g === S.fault; X.note(S.diagOk ? "Онош зөв!" : "Онош буруу — хэмжилтээ давтана уу", !S.diagOk); X.step(4); }
      verdict();
    },
    tick(dt) {
      const d = clamp(dt, 0, 0.05), c = cfg();
      // шилжилтийн үе (асаах цохилт, 2 с-ийн дотор тасрах гал хамгаалагч) — бодит хугацаа, 2 мс-ийн дэд алхам; бусад үед хурдасгалтай том алхам (экспоненциал шийд нь яг)
      // fast: зөвхөн чийдэн бодитоор тэжээлтэй (реле татсан, F1 бүтэн, хэлхээ бүрэн) асах цохилтын үе эсвэл ≤ 2 с-д тасрах гал хамгаалагч
      const fast = (lampOn() && S.fil < 0.95) || minBlow() < 2, sim = d * (fast ? 1 : c.acc), h = fast ? 0.002 : Math.max(0.002, sim / 4), n = Math.min(fast ? 60 : 4, Math.ceil(sim / h));
      for (let k = 0; k < n; k++) {
        const on = lampOn(); S.fil = on ? 1 - (1 - S.fil) * Math.exp(-h / 0.015) : 0.08 + (S.fil - 0.08) * Math.exp(-h / 0.08);
        solve(); for (let i = 0; i < 6; i++) fuseStep(i, h); wireStep(h); if (S.park) S.tp += h; if (S.short) S.tsh += h;
      }
      if (S.park && S.tp >= 1200 && !S._slept) { S._slept = true; X.note("Модулиуд унтах горимд шилжлээ — сул гүйдлийг хэмжинэ үү"); }
      if (!S.park) S._slept = false;
      const lu = S.V[11] - S.V[12], phi = Math.pow(Math.max(0, lu) / 13.2, 3.4) * clamp((S.fil - 0.3) / 0.7, 0, 1);
      lensM.emissiveIntensity = phi * 2.4; beamM.opacity = phi * 0.22; relLed.emissiveIntensity = S.rel ? 2 : 0; lever.rotation.x = S.sw ? -0.5 : 0.5;
      feedM.emissiveIntensity = clamp((S.Tw - 70) / 150, 0, 1.6);
      for (let i = 0; i < 6; i++) { const g = fuseG[i]; g.position.z = PZ + 0.45 + (S.pulled[i] ? 0.5 : 0); g.position.y = 3.55 + (S.pulled[i] ? 0.25 : 0); fuseM[i].opacity = S.blown[i] ? 0.45 : 0.92; }
      // утаа: T > 120 °C (PVC задрал)
      const smk = clamp((S.Tw - 120) / 80, 0, 1); smM.opacity = smk * 0.55; S.smoke = smk;
      if (smk > 0 && feedMesh) { for (let i = 0; i < NSM; i++) { const p = smP[i]; if (p.y < 0 || p.y > 4.5) { p.x = lerp(-0.45, 3.55, smR()); p.y = lerp(2.4, 3.0, smR()); p.z = PZ + 0.65; p.v = 0.3 + smR() * 0.5; } p.y += p.v * d; p.x += Math.sin(p.y * 3 + i) * 0.004; smPos[i * 3] = p.x; smPos[i * 3 + 1] = p.y; smPos[i * 3 + 2] = p.z; } smG.attributes.position.needsUpdate = true; }
      if (S.sw || S.short) S.tt += sim;
      if (I._g(d)) { drawMeter();
        if (P.cv === "Tw" && (S.sw || S.short)) X.plot(0, +S.tt.toFixed(1), +S.Tw.toFixed(1));
        if (P.cv === "park" && S.park) X.plot(0, +(S.tp / 60).toFixed(2), +(Math.abs(S.I) * 1000).toFixed(1)); }
    },
    _g: gate(8),
    read() {
      const c = cfg(); return [["U АКБ", nf(S.V[1], 2), "В"], ["I нийт", Math.abs(S.I) < 2 ? nf(Math.abs(S.I) * 1000, 0) + " мА" : nf(S.I, 2) + " А"], ["Реле", S.rel ? "татсан" : "сулласан"], ["I гэрэл", nf(S.Ilamp, 2), "А"],
        ["ΔU тэжээл / масс", `${nf(S.V[1] - S.V[11], 2)} / ${nf(S.V[12], 2)}`, "В"], ["Φ / Φ₀", nf(100 * Math.pow(Math.max(0, S.V[11] - S.V[12]) / 13.2, 3.4) * clamp((S.fil - 0.3) / 0.7, 0, 1), 0), "%"],
        ["T утас (" + c.S + " мм²)", nf(S.Tw, 0), "°C"], ["F1 θ", nf(S.th[0] * 100, 0), "%"], ["Зогсоол", S.park ? nf(S.tp / 60, 1) + " мин" : "—"]];
    },
    // busy: чийдэн бодитоор асаж буй цохилтын үе; богино холболтоор гүйдэл гүйж, утас тэнцвэрт хүрээгүй (≈ 5τ) үе; модулиуд унтах хүртэлх зогсоол
    busy: () => (S.short && S.Iw > 0.5 && S.tsh < 400) || (S.park && S.tp < 1300) || (lampOn() && S.fil < 0.95),
    snap: () => ({ seed, con: S.con.map((c) => REQ.findIndex((q) => q[0] === c[0] && q[1] === c[1])), err: S.err, sw: S.sw, park: S.park, tp: +S.tp.toFixed(1), pulled: S.pulled.slice(), blown: S.blown.slice(), th: S.th.map((v) => +fin(v).toFixed(4)), fil: +S.fil.toFixed(4),
      Tw: +S.Tw.toFixed(2), maxT: +S.maxT.toFixed(1), tsh: +S.tsh.toFixed(2), tt: +S.tt.toFixed(1), tb: S.tBlow ? [S.tBlow.i, +S.tBlow.t.toFixed(3), +S.tBlow.I.toFixed(1)] : null, fault: S.fault, short: S.short, diag: S.diagOk }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (+s.seed >>> 0) || seed;
      // утасны бүтэц өөрчлөгдсөн үед л TubeGeometry-г дахин үүсгэнэ
      const con = []; if (Array.isArray(s.con)) for (const r of s.con.slice(0, REQ.length)) { const i = clamp(r | 0, 0, REQ.length - 1); if (!con.some((q) => q[0] === REQ[i][0] && q[1] === REQ[i][1])) con.push([REQ[i][0], REQ[i][1]]); }
      const same = con.length === S.con.length && con.every((q, k) => q[0] === S.con[k][0] && q[1] === S.con[k][1]); if (!same) { S.con = con; buildWires(); }
      const sw0 = S.sw, sh0 = S.short;
      S.err = clamp(+s.err || 0, 0, 999); S.sw = !!s.sw; S.park = !!s.park; S.tp = num(s.tp, 0, 1e5, 0); S.short = !!s.short;
      for (let i = 0; i < 6; i++) { S.pulled[i] = Array.isArray(s.pulled) && s.pulled[i] ? 1 : 0; S.blown[i] = Array.isArray(s.blown) && s.blown[i] ? 1 : 0; S.th[i] = S.blown[i] ? 1 : Array.isArray(s.th) ? num(s.th[i], 0, 1, S.th[i]) : S.th[i]; }
      S.Tw = num(s.Tw, -40, 1000, S.Tw); S.maxT = Math.max(S.Tw, num(s.maxT, -40, 1100, S.maxT)); S.fil = num(s.fil, 0.05, 1, S.fil); S.tsh = num(s.tsh, 0, 1e6, S.tsh); S.tt = num(s.tt, 0, 1e7, S.tt);
      S.tBlow = Array.isArray(s.tb) ? { i: clamp(s.tb[0] | 0, 0, 5), t: num(s.tb[1], 0, 1e6, 0), I: num(s.tb[2], 0, 1e4, 0) } : null;
      S.fault = pickOf({ none: 1, gnd: 1, conn: 1, bcm: 1, glove: 1, amp: 1 }, s.fault, "none"); S.diagOk = s.diag == null ? null : !!s.diag;
      buildProbes(); solve(); if (sw0 !== S.sw) X.act("sw", { on: S.sw }); if (sh0 !== S.short) X.act("short", { on: S.short }); drawMeter(); // дүгнэлтийг (res) цөм snapshot-оос сэргээнэ
    },
    dispose() { for (const m of wireMesh) m.geometry.dispose(); for (const m of probes) m.geometry.dispose(); [feedM, gndM, sigM, lensM, relLed, ...fuseM, ...Object.values(termM)].forEach((m) => m.dispose()); hm.dispose(); beamM.dispose(); beamG.dispose(); pmat.dispose(); ptex.dispose(); smG.dispose(); smM.dispose(); },
  };
  return I;
};

/* ======================= ecu — ECU-ийн тохируулга: VE ба асаалтын зураг, λ, PI засвар, тогшилт, сул явалт, хязгаарлагч ======================= */
const RPM = [800, 1200, 1600, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5750, 6500], KPA = [20, 30, 40, 50, 60, 70, 80, 90, 100], NR = RPM.length, NK = KPA.length, NC = NR * NK;
// 2.0 л, 4 цилиндр, атмосферын бензин (сургалтын): V_h, R, T_орох, AFR_ст, H_u, η_i, инжектор 250 см³/мин (≈ 3.1 г/с), үхсэн хугацаа, инерц
const EC = { Vd: 0.002, Rg: 287, Tin: 308, AFR: 14.7, Hu: 43.5e6, eta: 0.37, q: 3.1e-3, td: 0.9e-3, J: 0.14 };
const ECOP = { map: "Динамометр: тогтмол эргэлт (зураг тохируулах)", idle: "Сул явалт (PI + асаалтын нөөц)", rev: "Эргэлтийн хязгаарлагч (сул араанд WOT)" };
const RON = { 91: "RON 91", 95: "RON 95", 98: "RON 98" };
const idxOf = (ax, v) => { let i = 0; while (i < ax.length - 2 && v > ax[i + 1]) i++; return [i, clamp((v - ax[i]) / (ax[i + 1] - ax[i]), 0, 1)]; };
function bil(tab, n, p) { const [i, u] = idxOf(RPM, n), [j, w] = idxOf(KPA, p), a = tab[j * NR + i], b = tab[j * NR + i + 1], c = tab[(j + 1) * NR + i], d = tab[(j + 1) * NR + i + 1]; return lerp(lerp(a, b, u), lerp(c, d, u), w); }
const fmepE = (n) => { const N = n / 1000; return 0.75 + 0.12 * N + 0.035 * N * N; };
const fLam = (l) => l < 0.88 ? 1 - 1.6 * (0.88 - l) ** 2 : l <= 1 ? 1 - 1.1 * (l - 0.88) ** 2 : (0.984 / l) * (1 - 0.3 * (l - 1)) * (l > 1.35 ? Math.max(0, 1 - (l - 1.35) / 0.15) : 1);
const mbtOf = (n, p) => 10 + 20 * Math.pow(n / 6500, 0.6) + 16 * (1 - p / 100);

M.ecu = (X) => {
  const P = X.p; let seed = newSeed();
  const VEt = new Float32Array(NC), VE = new Float32Array(NC), IG = new Float32Array(NC), VE0 = new Float32Array(NC), IG0 = new Float32Array(NC);
  let hump = { a: 0.04, n: 3000, p: 60 };
  function buildTruth() {
    const r = rng(seed); hump = { a: 0.03 + 0.04 * r(), n: 2200 + 2600 * r(), p: 45 + 40 * r() };
    const ph = [r() * TAU, r() * TAU];
    for (let j = 0; j < NK; j++) for (let i = 0; i < NR; i++) { const k = j * NR + i, n = RPM[i], p = KPA[j]; VEt[k] = veTrue(n, p);
      VE0[k] = clamp(VEt[k] * (1 + 0.09 * Math.sin(ph[0] + n / 1500) * Math.cos(ph[1] + p / 23) + 0.05 * (r() - 0.5)), 0.3, 1.2);
      IG0[k] = Math.round(mbtOf(n, p) + (p >= 70 && n < 3500 ? 3 + 3 * r() : -4 + 6 * r())); }
  }
  function veTrue(n, p) { return clamp((0.80 + 0.12 * Math.exp(-(((n - 4400) / 1900) ** 2)) - 0.10 * Math.exp(-(((n - 800) / 800) ** 2)) - 0.03 * Math.exp(-(((n - 2800) / 450) ** 2)) + hump.a * Math.exp(-(((n - hump.n) / 900) ** 2) - ((p - hump.p) / 25) ** 2)) * (1 - 0.22 * Math.pow(1 - p / 100, 1.6)), 0.3, 1.1); }
  const cfg = () => ({ op: pickOf(ECOP, P.op, "map"), n: num(P.n, 800, 6500, 2500), p: num(P.mp, 20, 100, 60), lw: num(P.lw, 0.75, 1.05, 0.88), ron: +pickOf(RON, String(P.ron), "95"), cl: !!P.cl, kc: !!P.kc, kp: num(P.kp, 0, 1.0, 0.15), ki: num(P.ki, 0, 6, 1.2), nl: num(P.nl, 4500, 7200, 6300), hy: num(P.hy, 20, 500, 150), ni: num(P.ni, 600, 1100, 800), rs: num(P.rs, 0, 15, 6), ac: !!P.ac, ff: !!P.ff, view: pickOf({ ve: 1, ig: 1, err: 1 }, P.view, "ve") });
  const klOf = (n, p, ron) => mbtOf(n, p) + 14 - 26 * (p / 100) * (1 - 0.5 * n / 6500) + 1.6 * (ron - 95);
  const lamT = (p, lw) => p <= 80 ? 1 : p >= 90 ? lw : lerp(1, lw, (p - 80) / 10);
  // ---- хөдөлгүүрийн төлөв (5 мс алхам) ----
  const DL = 120; const E = { t: 0, n: 2500, w: 0, p: 60, pc: 60, la: 1, lm: 1, buf: new Float32Array(DL), bi: 0, stft: 0, ie: 0, rt: 0, kn: 0, kev: 0, dmg: 0, M: 0, ti: 0, duty: 0, egt: 600, th: 20, fuel: true, cut: 0, d: 0.12, ii: 0, mf: 0, kAmp: 0, ac: 0 };
  function engine(dt, c) {
    const n = E.n, p = E.pc, ve = bil(VE, n, p), vt = veTrue(n, p), T = EC.Tin, mAir = vt * p * 1000 * (EC.Vd / 4) / (EC.Rg * T), mEcu = ve * p * 1000 * (EC.Vd / 4) / (EC.Rg * T);
    const lt = lamT(p, c.lw), clOn = c.cl && p < 80 && c.op !== "rev" && E.t > 0.3;
    const corr = clOn ? clamp(c.kp * (E.lm - lt) + E.stft, -0.25, 0.25) : 0;
    const mf = E.fuel ? mEcu / (EC.AFR * lt) * (1 + corr) : 0; E.mf = mf;
    E.la = mf > 0 ? clamp(mAir / (EC.AFR * mf), 0.5, 2.5) : 2.5;
    // λ-зонд: тээврийн саатал (2 мөчлөг + 50 мс) ба 80 мс инерц
    const delay = 0.05 + 2 * 120 / Math.max(400, n), lag = Math.min(DL - 1, Math.round(delay / 0.005)); E.buf[E.bi] = E.la; const old = E.buf[(E.bi - lag + DL * 4) % DL]; E.bi = (E.bi + 1) % DL;
    E.lm += (old - E.lm) * (1 - Math.exp(-dt / 0.08));
    if (clOn) E.stft = clamp(E.stft + c.ki * (E.lm - lt) * dt, -0.25, 0.25); else E.stft *= Math.exp(-dt / 0.5);
    // асаалт ба тогшилт
    const mbt = mbtOf(n, p), kl = klOf(n, p, c.ron); let th = bil(IG, n, p);
    if (c.op === "idle") th = Math.min(mbt, mbt - c.rs + clamp(0.012 * (c.ni - n), -8, c.rs));
    th -= E.rt; E.th = th;
    const ex = th - kl, cyc = n / 120 * 4 * dt; E.kAmp *= Math.exp(-dt / 0.05);
    if (ex > 0 && E.fuel) { const pk = 1 - Math.exp(-ex / 1.5), r = KR(); E.kev += cyc * pk; if (r < cyc * pk) { E.kn++; E.kAmp = Math.min(1, 0.3 + ex / 6); if (c.kc) E.rt = Math.min(12, E.rt + 1.5); } E.dmg += ex * ex * dt * (c.kc ? 0.2 : 1); }
    if (c.kc) E.rt = Math.max(0, E.rt - 0.6 * dt); else E.rt = 0;
    const g = Math.max(0.3, 1 - 0.00035 * (th - mbt) ** 2), Wi = 4 * (E.fuel && mf > 0 ? (mAir / EC.AFR) * EC.Hu * EC.eta * fLam(E.la) * g : 0); // агаараар хязгаарлагдсан, λ-ийн нөлөө fLam-д
    const loss = (fmepE(n) + 0.9 * (100 - p) / 100) * 1e5 * EC.Vd;
    E.M = (Wi - loss) / (4 * Math.PI);
    E.ti = mf > 0 ? (mf / EC.q + EC.td) * 1000 : 0; E.duty = E.ti / (120 / n * 1000) * 100;
    E.egt = clamp(380 + 380 * p / 100 + 0.05 * n + 300 * (E.la - 0.88) * p / 100 + 7 * Math.max(0, mbt - th), 250, 1150);
  }
  let KR = rng(seed ^ 0x77);
  function stepDyn(dt, c) {
    if (c.op === "map") { E.n = c.n; E.p = c.p; }
    else if (c.op === "idle") { const e = c.ni - E.n; E.ii = clamp(E.ii + e * dt * 0.0008, -0.3, 0.6); E.d = clamp(0.1 + 0.0006 * e + E.ii + (c.ac && c.ff ? 0.12 : 0), 0, 1); E.p = 22 + 58 * E.d; }
    else { const wot = E.t < 3; E.p = wot ? 98 : 22 + 58 * clamp(0.1 + 0.0006 * (c.ni - E.n) + E.ii, 0, 1); if (!wot) E.ii = clamp(E.ii + (c.ni - E.n) * dt * 0.0008, -0.3, 0.6); }
    E.pc += (E.p - E.pc) * (1 - Math.exp(-dt / 0.12));
    if (c.op === "rev") { // түлш таслалт: n ≥ n_lim → тасална, n ≤ n_lim − гистерезис → сэргээнэ; шийдвэр нэг мөчлөгийн дараа хэрэгжинэ
      const want = E.cut ? E.n > c.nl - c.hy : E.n >= c.nl; if (want !== !!E.cut) { E.cut = want ? 1 : 0; E.cutT = E.t + 120 / Math.max(500, E.n); }
      if (E.cutT != null && E.t >= E.cutT) { E.fuel = !E.cut; E.cutT = null; }
      if (E.t >= 3 && E.n > 1500) E.fuel = false; else if (E.t >= 3) E.fuel = true;
    } else E.fuel = true;
    engine(dt, c);
    if (c.op !== "map") { const Ml = c.op === "idle" ? 4 + (c.ac ? 12 : 0) : 2; E.ac = c.ac; E.n = clamp(E.n + (E.M - Ml) / EC.J * dt * 60 / TAU, 0, 7600); if (E.n < 350 && c.op === "idle") { E.stall = true; E.n = 0; } }
    E.t += dt;
  }

  /* ---- 3D: стенд дээрх хөдөлгүүр, динамометр, ECU, зөөврийн компьютер, зургийн гадаргуу ---- */
  const eg = new T.Group(); X.add(eg, -5.2, 0, -1.2);
  const base = X.box(4.6, 0.3, 2.4, "#374151"); eg.add(base);
  const blk = X.rbox(2.4, 1.7, 1.3, 0.08, "#64748b", { m: 0.4, r: 0.5 }); blk.position.set(0, 0.6, 0); eg.add(blk); X.tag(blk, "2.0 л, 4 цилиндр, атмосферын бензин хөдөлгүүр (сургалтын загвар)");
  const head = X.rbox(2.5, 0.55, 1.2, 0.06, "#94a3b8", { m: 0.5, r: 0.4 }); head.position.set(0, 2.3, 0); eg.add(head);
  const vc = X.rbox(2.3, 0.35, 0.9, 0.12, "#b91c1c", { r: 0.35 }); vc.position.set(0, 2.85, 0); eg.add(vc);
  const plen = X.cyl(0.32, 0.32, 2.4, "#cbd5e1", { m: 0.6 }); plen.rotation.z = Math.PI / 2; plen.position.set(1.2, 2.6, 1.15); eg.add(plen); X.tag(plen, "Сорох коллектор: MAP мэдрэгч (p, кПа), T_орох ≈ 35 °C");
  for (let i = 0; i < 4; i++) { const r = X.tube([[-0.9 + i * 0.6, 2.4, 0.55], [-0.9 + i * 0.6, 2.55, 0.95], [-0.9 + i * 0.6, 2.6, 1.15]], 0.1, "#cbd5e1"); eg.add(r); }
  const thb = X.cyl(0.26, 0.26, 0.4, "#475569", { m: 0.7 }); thb.rotation.z = Math.PI / 2; thb.position.set(1.4, 2.6, 1.15); eg.add(thb);
  const thPl = boxC(X, 0.03, 0.46, 0.46, X.mat("#e5e7eb", { m: 0.8 })); thPl.position.set(1.62, 2.6, 1.15); eg.add(thPl); X.tag(thb, "Дроссель (электрон, ETC) ба сул явалтын агаар (IAC)");
  for (let i = 0; i < 4; i++) eg.add(X.tube([[-0.9 + i * 0.6, 1.9, -0.6], [-0.9 + i * 0.6, 1.6, -1.0], [lerp(-0.9 + i * 0.6, 0.3, 0.6), 1.2, -1.15], [0.6, 0.9, -1.2]], 0.09, "#78716c"));
  const dp = X.tube([[0.6, 0.9, -1.2], [1.6, 0.7, -1.25], [2.4, 0.6, -1.25]], 0.12, "#57534e"); eg.add(dp);
  const lsens = X.cyl(0.07, 0.07, 0.45, "#a3a3a3", { m: 0.7 }); lsens.position.set(1.5, 0.75, -1.25); eg.add(lsens); X.tag(lsens, "Өргөн зурвасын λ-зонд (LSU маягийн): λ = 0.65…∞, саатал ≈ 2 мөчлөг + 50 мс");
  const ks = X.cyl(0.12, 0.12, 0.12, "#facc15", { m: 0.5 }); ks.rotation.x = Math.PI / 2; ks.position.set(-0.4, 1.0, 0.66); eg.add(ks); X.tag(ks, "Тогшилтын мэдрэгч (пьезо, ≈ 6–7 кГц хэлбэлзэл)");
  const fw = new T.Group(); fw.position.set(-1.35, 1.1, 0); eg.add(fw); const fwm = cylA(X, 0.75, 0.12, X.mat("#52525b", { m: 0.8, r: 0.3 }), "x", 32); fw.add(fwm); const mk = boxC(X, 0.14, 0.2, 0.06, X.mat("#f8fafc")); mk.position.set(-0.04, 0.6, 0); fw.add(mk);
  const shaft = cylA(X, 0.08, 0.9, "#9ca3af", "x"); shaft.position.set(-1.85, 1.1, 0); eg.add(shaft);
  const dyno = cylA(X, 0.7, 1.0, X.mat("#1e3a8a", { m: 0.3, r: 0.5 }), "x", 28); dyno.position.set(-2.7, 1.1, 0); eg.add(dyno); X.tag(dyno, "Динамометр (эргэлт барих, моментыг хэмжих)");
  const ecuB = X.rbox(1.6, 0.35, 1.1, 0.06, "#1f2937", { m: 0.4 }); X.add(ecuB, -4.6, 0, 2.2); X.tag(ecuB, "ECU (хөдөлгүүрийн удирдлагын блок): тохируулгын санах ой, CAN/K-шугамаар зөөврийн компьютерт");
  X.g.add(X.tube([[-4.6, 0.36, 1.7], [-4.8, 0.6, 0.6], [-5.6, 0.8, -0.3]], 0.05, "#111827")); X.g.add(X.tube([[-3.8, 0.2, 2.2], [-1, 0.25, 2.6], [2.2, 0.3, 1.0], [3.6, 0.4, -1.9]], 0.04, "#1d4ed8"));
  const mon = X.monitor({ w: 4.6, h: 2.8 }); X.add(mon.g, 4.6, 0, -2.6); mon.g.rotation.y = -0.25; X.tag(mon.mesh, "Тохируулгын программ: VE/асаалтын хүснэгт, шууд өгөгдөл, тогшилтын дохио");
  // зургийн гадаргуу
  const MX = { x0: -1.4, dx: 0.42, z0: 2.6, dz: -0.42, y0: 0.5 };
  const plin = X.box(NR * 0.42 + 0.3, MX.y0 - 0.02, NK * 0.42 + 0.3, "#1e293b", { r: 0.6 }); X.add(plin, MX.x0 + (NR - 1) * 0.21, 0, MX.z0 - (NK - 1) * 0.21);
  const sg = new T.BufferGeometry(), spos = new Float32Array(NC * 3), scol = new Float32Array(NC * 3), sidx = [];
  for (let j = 0; j < NK - 1; j++) for (let i = 0; i < NR - 1; i++) { const a = j * NR + i; sidx.push(a, a + 1, a + NR, a + 1, a + NR + 1, a + NR); }
  sg.setIndex(sidx); sg.setAttribute("position", new T.BufferAttribute(spos, 3)); sg.setAttribute("color", new T.BufferAttribute(scol, 3));
  const smat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: T.DoubleSide }), surf = new T.Mesh(sg, smat); X.g.add(surf);
  const wmat = new T.MeshBasicMaterial({ color: X.col("#0f172a"), wireframe: true, transparent: true, opacity: 0.35 }), wire = new T.Mesh(sg, wmat); X.g.add(wire);
  X.tag(surf, "Тохируулгын зураг: x — эргэлт (800…6500), z — MAP (20…100 кПа), өндөр/өнгө — VE, асаалт эсвэл VE-ийн алдаа");
  const opM = own(X, "#fde047", { e: "#facc15", ei: 1.2 }), op = X.sphere(0.11, opM); X.g.add(op);
  const cellM = new T.MeshBasicMaterial({ color: X.col("#f472b6"), wireframe: true }), cell = new T.Mesh(new T.BoxGeometry(0.42, 0.5, 0.42), cellM); X.g.add(cell);
  X.label("n, мин⁻¹ →", [MX.x0 + NR * 0.42 - 0.6, 0.6, MX.z0 + 0.5]); X.label("MAP, кПа ↑", [MX.x0 - 0.7, 0.6, MX.z0 - NK * 0.42 + 0.4]);
  const lbOp = X.label("", op, { cls: "big" });
  const c3 = [0, 0, 0], yOf = (k, v) => v === "ve" ? MX.y0 + (VE[k] - 0.3) * 3.2 : v === "ig" ? MX.y0 + Math.max(0, IG[k] + 5) * 0.05 : MX.y0 + 0.6 + clamp(VE[k] / VEt[k] - 1, -0.25, 0.25) * 4;
  function paintSurf() {
    const v = cfg().view;
    for (let j = 0; j < NK; j++) for (let i = 0; i < NR; i++) { const k = j * NR + i; spos[k * 3] = MX.x0 + i * MX.dx; spos[k * 3 + 1] = yOf(k, v); spos[k * 3 + 2] = MX.z0 + j * MX.dz;
      const t = v === "ve" ? (VE[k] - 0.4) / 0.7 : v === "ig" ? (IG[k] + 5) / 50 : 0.5 + clamp(VE[k] / VEt[k] - 1, -0.15, 0.15) / 0.3; cmap(t, c3);
      const kn = v === "ig" && IG[k] > klOf(RPM[i], KPA[j], cfg().ron); scol[k * 3] = s2l(kn ? 0.95 : c3[0]); scol[k * 3 + 1] = s2l(kn ? 0.1 : c3[1]); scol[k * 3 + 2] = s2l(kn ? 0.75 : c3[2]); }
    sg.attributes.position.needsUpdate = true; sg.attributes.color.needsUpdate = true; sg.computeVertexNormals(); sg.computeBoundingSphere();
  }
  const near = () => { const [i, u] = idxOf(RPM, E.n), [j, w] = idxOf(KPA, E.pc); return [u > 0.5 ? i + 1 : i, w > 0.5 ? j + 1 : j]; };
  let monK = "";
  function drawMon(force) {
    const c = cfg(), [ci, cj] = near(), key = `${Math.round(E.n / 10)}|${Math.round(E.pc)}|${E.lm.toFixed(3)}|${(E.stft * 1000) | 0}|${E.kn}|${ci},${cj}|${c.view}|${E.rt.toFixed(1)}|${E.kAmp.toFixed(2)}`; if (!force && key === monK) return; monK = key;
    const g = mon.ctx, W = mon.W, H = mon.H, isIg = c.view === "ig"; g.fillStyle = "#0b1020"; g.fillRect(0, 0, W, H);
    txt(g, isIg ? "Асаалтын зураг, °ТДЦ-ээс өмнө" : c.view === "err" ? "VE зураг: тохируулгын алдаа, %" : "VE зураг, %", 16, 22, { f: F(22, 800), c: "#e2e8f0" });
    const x0 = 70, y0 = 44, cw = 46, ch = 36;
    for (let j = NK - 1; j >= 0; j--) { const yy = y0 + (NK - 1 - j) * ch; txt(g, String(KPA[j]), x0 - 8, yy + ch / 2, { f: F(16, 700), c: "#94a3b8", a: "right" });
      for (let i = 0; i < NR; i++) { const k = j * NR + i, xx = x0 + i * cw, v = isIg ? IG[k] : c.view === "err" ? (VE[k] / VEt[k] - 1) * 100 : VE[k] * 100;
        const t = isIg ? (IG[k] + 5) / 50 : c.view === "err" ? 0.5 + clamp(v / 30, -0.5, 0.5) : (VE[k] - 0.4) / 0.7; cmap(t, c3); g.fillStyle = `rgb(${c3[0] * 255 | 0},${c3[1] * 255 | 0},${c3[2] * 255 | 0})`; g.fillRect(xx, yy, cw - 2, ch - 2);
        if (isIg && IG[k] > klOf(RPM[i], KPA[j], c.ron)) { g.strokeStyle = "#f0abfc"; g.lineWidth = 3; g.strokeRect(xx + 2, yy + 2, cw - 6, ch - 6); }
        txt(g, nf(v, c.view === "err" ? 0 : isIg ? 0 : 0), xx + cw / 2 - 1, yy + ch / 2, { f: F(16, 800), c: "#0b1020", a: "center" }); } }
    for (let i = 0; i < NR; i++) txt(g, String(RPM[i] / 100 | 0), x0 + i * cw + cw / 2, y0 + NK * ch + 12, { f: F(16, 700), c: "#94a3b8", a: "center" });
    txt(g, "n ×100 мин⁻¹", x0 + NR * cw / 2, y0 + NK * ch + 34, { f: F(16, 700), c: "#94a3b8", a: "center" });
    g.strokeStyle = "#f472b6"; g.lineWidth = 4; g.strokeRect(x0 + ci * cw - 2, y0 + (NK - 1 - cj) * ch - 2, cw + 2, ch + 2);
    const [ii, uu] = idxOf(RPM, E.n), [jj, ww] = idxOf(KPA, E.pc); g.fillStyle = "#fde047"; g.beginPath(); g.arc(x0 + (ii + uu) * cw + cw / 2, y0 + (NK - 1 - (jj + ww)) * ch + ch / 2, 7, 0, TAU); g.fill();
    const X2 = 650, lt = lamT(E.pc, c.lw); let y = 40; const L2 = (a, b, col) => { txt(g, a, X2, y, { f: F(20, 700), c: "#94a3b8" }); txt(g, b, W - 16, y, { f: F(22, 800), c: col || "#e2e8f0", a: "right" }); y += 30; };
    L2("n / MAP", `${nf(E.n, 0)} / ${nf(E.pc, 0)} кПа`); L2("λ зорилт / хэмж.", `${nf(lt, 3)} / ${nf(E.lm, 3)}`, Math.abs(E.lm - lt) > 0.03 ? "#fca5a5" : "#86efac");
    L2("STFT", `${E.stft >= 0 ? "+" : ""}${nf(E.stft * 100, 1)} %`, c.cl ? "#e2e8f0" : "#64748b"); L2("t_inj / ачаалал", `${nf(E.ti, 2)} мс / ${nf(E.duty, 0)} %`, E.duty > 85 ? "#fca5a5" : null);
    L2("θ / MBT / KL", `${nf(E.th, 1)} / ${nf(mbtOf(E.n, E.pc), 1)} / ${nf(klOf(E.n, E.pc, c.ron), 1)}°`); L2("Тогшилт / хоцрооо", `${E.kn} / −${nf(E.rt, 1)}°`, E.kn ? "#f0abfc" : null);
    L2("Момент", `${nf(E.M, 1)} Н·м`); L2("Яндангийн T", `${nf(E.egt, 0)} °C`, E.egt > 950 ? "#fca5a5" : null);
    // тогшилтын мэдрэгчийн дохио (нэг цилиндрийн цонх, 6.5 кГц хэлбэлзэл + шуугиан)
    const kx = X2, ky = H - 150, kw = W - X2 - 16, kh = 130; g.fillStyle = "#020617"; g.fillRect(kx, ky, kw, kh); g.strokeStyle = "#334155"; g.strokeRect(kx, ky, kw, kh);
    g.strokeStyle = "#38bdf8"; g.lineWidth = 2; g.beginPath(); const kr = rng((E.kn * 7919 + 13) >>> 0);
    for (let s = 0; s <= 200; s++) { const tt = s / 200, burst = E.kAmp * Math.exp(-Math.max(0, tt - 0.35) / 0.12) * (tt > 0.35 ? 1 : 0), v = (kr() - 0.5) * 0.18 + burst * Math.sin(tt * 2 * Math.PI * 26); const yy = ky + kh / 2 - v * kh * 0.45; if (!s) g.moveTo(kx + tt * kw, yy); else g.lineTo(kx + tt * kw, yy); }
    g.stroke(); txt(g, "Тогшилтын мэдрэгч: цонх 10…70 °ТДЦ-ээс хойш", kx + 8, ky + 14, { f: F(16, 700), c: "#94a3b8" });
    mon.refresh();
  }
  function setChart() {
    const c = cfg(), cv = P.cv || "lam"; X.plotClear();
    if (cv === "lam") X.chartCfg({ x: "t, с", y: "λ / STFT", type: "line", xr: null, yr: null, lines: [], series: [{ n: "λ хэмжсэн", c: "#2563eb" }, { n: "λ зорилт", c: "#16a34a" }, { n: "1 + STFT", c: "#e11d48" }] });
    else if (cv === "n") X.chartCfg({ x: "t, с", y: "n, мин⁻¹", type: "line", xr: null, yr: null, lines: c.op === "rev" ? [{ y: c.nl, n: "n_lim", c: "#e11d48" }] : [{ y: c.ni, n: "n_зорилт", c: "#16a34a" }], series: [{ n: "Эргэлт", c: "#7c3aed" }] });
    else if (cv === "ve") { const [, j] = near(); X.chartCfg({ x: "n, мин⁻¹", y: "VE", type: "both", xr: [700, 6600], yr: null, lines: [], series: [{ n: `Таны зураг (MAP ${KPA[j]})`, c: "#2563eb" }, { n: "Жинхэнэ (стенд)", c: "#94a3b8" }] });
      X.plotSet(0, RPM.map((n, i) => [n, +VE[j * NR + i].toFixed(3)])); X.plotSet(1, RPM.map((n, i) => [n, +VEt[j * NR + i].toFixed(3)])); }
    else { const [, j] = near(); X.chartCfg({ x: "n, мин⁻¹", y: "θ, °", type: "both", xr: [700, 6600], yr: null, lines: [], series: [{ n: `Таны зураг (MAP ${KPA[j]})`, c: "#2563eb" }, { n: "MBT", c: "#16a34a" }, { n: `Тогшилтын хил (${c.ron})`, c: "#e11d48" }] });
      X.plotSet(0, RPM.map((n, i) => [n, IG[j * NR + i]])); X.plotSet(1, RPM.map((n) => [n, +mbtOf(n, KPA[j]).toFixed(1)])); X.plotSet(2, RPM.map((n) => [n, +klOf(n, KPA[j], c.ron).toFixed(1)])); }
  }
  // тохируулгын оноо: бүх нүдний λ-ийн алдаа (нээлттэй контур), тогшилттой нүд, MBT-ээс алдсан момент
  function score() {
    const c = cfg(); let se = 0, kn = 0, tl = 0, cnt = 0;
    for (let j = 0; j < NK; j++) for (let i = 0; i < NR; i++) { const k = j * NR + i, n = RPM[i], p = KPA[j], e = VEt[k] / VE[k] - 1; se += e * e; const kl = klOf(n, p, c.ron), mbt = mbtOf(n, p), best = Math.min(mbt, kl - 2);
      if (IG[k] > kl) kn++; else tl += Math.max(0, 1 - Math.max(0.3, 1 - 0.00035 * (IG[k] - mbt) ** 2) / Math.max(0.3, 1 - 0.00035 * (best - mbt) ** 2)); cnt++; }
    const rms = Math.sqrt(se / cnt) * 100, tlm = tl / cnt * 100, sc = clamp(Math.round(100 - 6 * rms - 1.5 * kn - 8 * tlm), 0, 100);
    return { rms, kn, tlm, sc };
  }
  function verdict(sc) {
    const c = cfg(), s = sc || score(); let h = `<b>Тохируулгын оноо: ${s.sc}/100</b> — VE-ийн λ алдаа RMS ${nf(s.rms, 1)} % (зорилт ≤ 3 %), тогшилтын хилээс давсан асаалтын нүд ${s.kn} (зорилт 0), MBT/хилээс алдсан момент дунджаар ${nf(s.tlm, 2)} %.`;
    if (E.dmg > 2) h += ` <b>Анхаар:</b> тогшилтын хуримтлагдсан индекс ${nf(E.dmg, 1)} — бүлүүрийн ирмэг, цагираг гэмтэх эрсдэл${c.kc ? "" : " (тогшилтын удирдлага унтраалттай)"}.`;
    if (c.op === "rev" && E.revMax) h += `<br><b>Хязгаарлагч:</b> n_lim = ${c.nl}, гистерезис ${c.hy} мин⁻¹ → хамгийн их ${nf(E.revMax, 0)} мин⁻¹ (давалт ${nf(E.revMax - c.nl, 0)}), хэлбэлзэл ≈ ${nf(E.revF, 1)} Гц. Түлш таслах шийдвэр нэг мөчлөгийн дараа хэрэгжих тул давалт гарна; бага гистерезис → давтамж их, чичиргээ.`;
    if (c.op === "idle" && E.idleMin) h += `<br><b>Сул явалт:</b> зорилт ${c.ni}, A/C асахад хамгийн бага ${nf(E.idleMin, 0)} мин⁻¹${E.stall ? " — <b>унтарсан</b>" : ""}; асаалтын нөөц ${c.rs}° нь моментыг хурдан нэмэх боломж (агаарын замаас хурдан); A/C-ийн урьдчилсан нэмэгдэл ${c.ff ? "асаалттай" : "унтраалттай"} — ачаалал орохоос өмнө агаарыг нэмж уналтыг багасгана.`;
    X.result(h);
  }
  function applyCell(kind, v) {
    const [i, j] = near(), k = j * NR + i;
    if (kind === "ve") VE[k] = clamp(VE[k] * (1 + v), 0.3, 1.2); else IG[k] = clamp(IG[k] + v, -10, 55);
    paintSurf(); drawMon(true); if (P.cv === "ve" || P.cv === "ig") setChart(); X.step(1);
  }
  function autotune() {
    const c = cfg(); if (c.op === "rev") { X.note("Хязгаарлагчийн горимд VE засахгүй", true); return; }
    if (E.t < 1.0) { X.note("λ тогтворжтол (≈ 1 с) хүлээнэ үү", true); return; }
    const lt = lamT(E.pc, c.lw), f = clamp((E.lm / lt) * (1 + E.stft), 0.7, 1.4), [i, u] = idxOf(RPM, E.n), [j, w] = idxOf(KPA, E.pc);
    [[0, 0, (1 - u) * (1 - w)], [1, 0, u * (1 - w)], [0, 1, (1 - u) * w], [1, 1, u * w]].forEach(([a, b, wt]) => { const k = (j + b) * NR + i + a; VE[k] = clamp(VE[k] * (1 + (f - 1) * wt), 0.3, 1.2); });
    E.stft = 0; E.ie = 0; X.note(`VE засвар: ×${nf(f, 3)} (4 нүдэнд жинлэж)`); paintSurf(); drawMon(true); if (P.cv === "ve") setChart(); X.step(1);
  }
  // хамтын snap-ийн ажиллагааны төлөв: [түлхүүр, min, max] (дагагч удирдагчийн ажиллагааг үргэлжлүүлнэ)
  const ERK = [["t", 0, 1e6], ["n", 0, 7600], ["p", 0, 110], ["pc", 0, 110], ["la", 0.5, 2.5], ["lm", 0.3, 2.5], ["stft", -0.25, 0.25], ["ii", -0.3, 0.6], ["rt", 0, 12], ["kn", 0, 1e7], ["kev", 0, 1e9], ["dmg", 0, 1e9], ["d", 0, 1],
    ["th", -60, 80], ["M", -1e4, 1e4], ["ti", 0, 1e3], ["duty", 0, 1e4], ["egt", 0, 1200], ["mf", 0, 1], ["kAmp", 0, 1], ["revMax", 0, 1e4], ["revF", 0, 1e4], ["idleMin", 0, 1e4], ["crossings", 0, 1e7], ["lastCross", 0, 1e6]];
  let busyTo = 0, stepAcc = 0; // busyTo — бодит цагийн дуусах мөч, с
  function resetRun() { Object.assign(E, { t: 0, stft: 0, ii: 0, rt: 0, kn: 0, kev: 0, dmg: 0, stall: false, cut: 0, cutT: null, fuel: true, revMax: 0, revF: 0, idleMin: 0, crossings: 0, lastCross: 0, rows: 0 }); const c = cfg(); E.n = c.op === "map" ? c.n : c.op === "idle" ? c.ni : c.ni; E.p = E.pc = c.op === "map" ? c.p : 30; E.lm = E.la = 1; E.buf.fill(1); X.plotClear(); setChart(); }
  function resetMaps() { VE.set(VE0); IG.set(IG0); paintSurf(); }

  const I = {
    title: "ECU-ийн тохируулга: speed-density, VE ба асаалтын 3D зураг, зорилтот λ, PI засвар, тогшилтын хил, сул явалт, эргэлтийн хязгаарлагч",
    goal: "Стенд дээрх хөдөлгүүрийн ECU-ийн <b>VE (эзлэхүүний ашигт үйл)</b> ба <b>асаалтын өнцгийн</b> 12×9 зургийг нүдээр засаж, ачаалал–эргэлтийн цэгүүдээр явж <b>өргөн зурвасын λ</b>-аар шалгах; <b>битүү контурын PI засвар (STFT)</b>-ын олшруулгыг тохируулах, STFT-ээр VE-г засах (autotune); асаалтыг <b>MBT</b> ба <b>тогшилтын хил</b>-ийн (октан) аль бага нь хүртэл тавих; <b>сул явалт</b>, <b>эргэлтийн хязгаарлагч</b>-ийг тохируулж, тохируулгын оноо авах.",
    kit: ["Хөдөлгүүрийн стенд, динамометр (тогтмол эргэлтийн горим)", "ECU (тохируулгын санах ойтой), зөөврийн компьютер — тохируулгын программ", "Өргөн зурвасын λ хэмжигч (LSU маягийн зонд)", "MAP, IAT, эргэлтийн мэдрэгч; тогшилтын пьезо мэдрэгч", "Инжектор 250 см³/мин (3 бар), электрон дроссель", "Түлш: RON 91 / 95 / 98"],
    theory: "<p><b>Speed-density:</b> m<sub>агаар</sub> = VE·p<sub>MAP</sub>·V<sub>h</sub>/(i·R·T<sub>орох</sub>) (цилиндр тутамд), m<sub>түлш</sub> = m<sub>агаар</sub>/(AFR<sub>ст</sub>·λ<sub>зорилт</sub>)·(1 + STFT); цацах хугацаа t<sub>i</sub> = m<sub>түлш</sub>/q<sub>инж</sub> + t₀, ачааллын хувь = t<sub>i</sub>/(120/n) (≤ 85 %). VE зураг буруу бол λ<sub>бодит</sub> = λ<sub>зорилт</sub>·VE<sub>жинхэнэ</sub>/VE<sub>зураг</sub>. Хүснэгтийг bilinear интерполяцаар уншина.</p>" +
      "<p><b>λ ба момент:</b> λ ≈ 0.86–0.9-д момент хамгийн их (баяжуулалт), λ = 1 — гурван үйлчилгээт катализаторын цонх (хэсэгчилсэн ачаалалд битүү контур), WOT-д нээлттэй контур (λ<sub>WOT</sub>) ба яндангийн T-ийн хамгаалалт (≤ 950 °C, сургалтын). <b>PI засвар:</b> STFT += K<sub>i</sub>·(λ<sub>хэмж</sub> − λ<sub>зорилт</sub>)·dt, засвар = K<sub>p</sub>·e + STFT (±25 %); зондын тээврийн саатал ≈ 2 мөчлөг + 50 мс тул олшруулга их бол хэлбэлзэнэ. <b>Autotune:</b> VE<sub>шинэ</sub> = VE·(λ<sub>хэмж</sub>/λ<sub>зорилт</sub>)·(1 + STFT) — ойрын 4 нүдэнд жингээр.</p>" +
      "<p><b>Асаалт:</b> M/M<sub>MBT</sub> ≈ 1 − 0.00035·(θ − θ<sub>MBT</sub>)²; тогшилтын хил θ<sub>KL</sub>(n, ачаалал, октан) — их ачаалал, бага эргэлтэд MBT-ээс доор («тогшилтоор хязгаарлагдсан»). Тохируулгын дүрэм: θ = min(θ<sub>MBT</sub>, θ<sub>KL</sub> − 2…3°). Тогшилтын удирдлага: тогшилт бүрт −1.5°, дараа нь 0.6°/с-ээр сэргээнэ. Бүх загварын коэффициент — сургалтын утга (стенд бүрт хэмжиж тогтооно).</p>" +
      "<p><b>Сул явалт:</b> IAC-ийн PI (удаан агаарын зам, коллекторын τ ≈ 0.12 с) + асаалтын нөөц (θ = θ<sub>MBT</sub> − нөөц, хурдан момент). <b>Хязгаарлагч:</b> n ≥ n<sub>lim</sub> → түлш таслах, n ≤ n<sub>lim</sub> − гистерезис → сэргээх; шийдвэр дараагийн мөчлөгт хэрэгжинэ (давалт).</p>",
    safety: "Стенд дээрх хөдөлгүүрийн эргэх хэсэг (маховик, гол, муфт) хаалттай байна; яндангийн хийг гадагш соруулна (CO). Бүрэн ачаалал, их эргэлтэд хөргөлт, тосны даралт, яндангийн T-ийг хянана; тогшилт сонсогдвол ачааллыг тэр дор нь бууруулна. Тохируулгыг ECU-д бичихээс өмнө нөөц хуулбар хадгална; бичих явцад тэжээлийг тасалдуулахгүй.",
    steps: ["Динамометрийн горимд n, MAP-ийг өөрчилж λ-ийн зөрүүг ажиглана", "VE нүдийг гараар (±2 %) эсвэл λ-аар (autotune) засна", "Асаалтын зургийг MBT ба тогшилтын хилтэй тулгаж засна (октан сольж үзнэ)", "PI олшруулга, сул явалт (A/C), хязгаарлагчийн гистерезисийг туршина", "«Тохируулгыг үнэлэх»-ээр оноогоо авч дүгнэнэ"],
    params: [
      { k: "op", n: "Ажлын горим", opts: Object.entries(ECOP), v: "map" },
      { k: "n", n: "Эргэлт (динамометр)", u: "мин⁻¹", min: 800, max: 6500, step: 50, v: 2500 },
      { k: "mp", n: "Ачаалал MAP (дроссель)", u: "кПа", min: 20, max: 100, step: 1, v: 60 },
      { k: "lw", n: "λ зорилт — бүрэн ачаалал (WOT)", min: 0.75, max: 1.05, step: 0.01, v: 0.88 },
      { k: "ron", n: "Түлшний октан", opts: Object.entries(RON), v: "95" },
      { k: "cl", n: "Битүү контур (λ = 1 PI засвар)", bool: true, v: true },
      { k: "kp", n: "PI: K_p", min: 0, max: 1.0, step: 0.05, v: 0.15 },
      { k: "ki", n: "PI: K_i", u: "1/с", min: 0, max: 6, step: 0.1, v: 1.2 },
      { k: "kc", n: "Тогшилтын хаалттай удирдлага", bool: true, v: true },
      { k: "ni", n: "Сул явалтын зорилт", u: "мин⁻¹", min: 600, max: 1100, step: 25, v: 800 },
      { k: "rs", n: "Асаалтын нөөц (сул явалт)", u: "°", min: 0, max: 15, step: 1, v: 6 },
      { k: "ac", n: "Агааржуулагч (A/C) — ачаалал +12 Н·м", bool: true, v: false },
      { k: "ff", n: "A/C урьдчилсан агаарын нэмэгдэл (feedforward)", bool: true, v: false },
      { k: "nl", n: "Хязгаарлагч n_lim", u: "мин⁻¹", min: 4500, max: 7200, step: 50, v: 6300 },
      { k: "hy", n: "Хязгаарлагчийн гистерезис", u: "мин⁻¹", min: 20, max: 500, step: 10, v: 150 },
      { k: "view", n: "Харуулах зураг", opts: [["ve", "VE"], ["ig", "Асаалтын өнцөг"], ["err", "VE-ийн алдаа (жинхэнэтэй)"]], v: "ve" },
      { k: "cv", n: "График", opts: [["lam", "λ ба STFT (хугацаа)"], ["n", "Эргэлт n(t)"], ["ve", "VE мөр ↔ жинхэнэ"], ["ig", "Асаалтын мөр ↔ MBT, KL"]], v: "lam" },
    ],
    actions: [{ k: "vp", n: "VE +2 %", icon: "plus" }, { k: "vm", n: "VE −2 %", icon: "minus" }, { k: "ip", n: "Асаалт +1°", icon: "plus" }, { k: "im", n: "Асаалт −1°", icon: "minus" },
      { k: "at", n: "λ-аар VE засах (autotune)", pri: true, icon: "zap" }, { k: "rec", n: "Цэгийг бүртгэх", icon: "rec" }, { k: "run", n: "Туршилтыг дахин эхлүүлэх", icon: "play" }, { k: "chk", n: "Тохируулгыг үнэлэх", icon: "check" }, { k: "base", n: "Анхны зураг сэргээх", icon: "reset" }],
    chart: { x: "t, с", y: "λ", type: "line", series: [{ n: "λ" }] },
    cols: ["Горим", "n", "MAP", "VE, %", "λ зорилт", "λ хэмж.", "STFT, %", "θ, °", "MBT / KL", "M, Н·м", "t_i, мс"],
    view: { pos: [-0.4, 7.8, 14.2], target: [-0.6, 1.2, -0.6] },
    reset() { seed = newSeed(); KR = rng(seed ^ 0x77); buildTruth(); resetMaps(); resetRun(); drawMon(true); X.result(null); busyTo = nowS() + 8; },
    onParam(k) {
      if (k !== "view" && k !== "cv") busyTo = nowS() + 8;
      if (k === "op") { resetRun(); X.step(3); } else if (k === "view" || k === "ron") { paintSurf(); drawMon(true); }
      if (k === "cv" || k === "op" || k === "ron" || k === "n" || k === "mp") setChart();
      if (k === "n" || k === "mp") X.step(0);
    },
    onAction(k) {
      if (k !== "rec" && k !== "chk") busyTo = nowS() + 8;
      if (k === "vp") applyCell("ve", 0.02); else if (k === "vm") applyCell("ve", -0.02); else if (k === "ip") applyCell("ig", 1); else if (k === "im") applyCell("ig", -1);
      else if (k === "at") autotune();
      else if (k === "rec") { const c = cfg(); X.row([ECOP[c.op].split(":")[0].split(" (")[0], Math.round(E.n), Math.round(E.pc), +(bil(VE, E.n, E.pc) * 100).toFixed(1), +lamT(E.pc, c.lw).toFixed(3), +E.lm.toFixed(3), +(E.stft * 100).toFixed(1), +E.th.toFixed(1), `${nf(mbtOf(E.n, E.pc), 1)} / ${nf(klOf(E.n, E.pc, c.ron), 1)}`, +E.M.toFixed(1), +E.ti.toFixed(2)]); X.step(0); }
      else if (k === "run") resetRun();
      else if (k === "chk") { const s = score(); verdict(s); X.step(4); X.row(["Үнэлгээ", "—", "—", `RMS ${nf(s.rms, 1)}`, "—", "—", "—", `KL> ${s.kn}`, "—", `−${nf(s.tlm, 2)} %`, `${s.sc}/100`]); }
      else if (k === "base") { resetMaps(); drawMon(true); setChart(); X.note("Үндсэн (буруу) зургийг сэргээлээ"); }
    },
    tick(dt) {
      const d = clamp(dt, 0, 0.05), c = cfg();
      // тогтмол 5 мс-ийн алхмыг хуримтлуулагчаар (дэлгэцийн давтамжаас үл хамаарна), кадр бүрт ≤ 12 алхам
      stepAcc += d; let ns = 0; while (stepAcc >= 0.005 && ns < 12) { stepAcc -= 0.005; ns++; } if (ns >= 12) stepAcc = Math.min(stepAcc, 0.005);
      for (let s = 0; s < ns; s++) { const n0 = E.n; stepDyn(0.005, c);
        if (c.op === "rev") { E.revMax = Math.max(E.revMax || 0, E.n); if (E.t > 0.5 && E.t < 3 && n0 < c.nl - c.hy / 2 && E.n >= c.nl - c.hy / 2) { E.crossings++; if (E.lastCross) E.revF = 1 / Math.max(0.005, E.t - E.lastCross); E.lastCross = E.t; } if (E.t > 6) { verdict(); resetRun(); } }
        if (c.op === "idle" && c.ac && E.t > 1) E.idleMin = E.idleMin ? Math.min(E.idleMin, E.n) : E.n; }
      fw.rotation.x += E.n / 60 * TAU * d * 0.02; dyno.rotation.x = fw.rotation.x; shaft.rotation.x = fw.rotation.x; thPl.rotation.z = -(E.pc - 20) / 80 * 1.3;
      const [ii, uu] = idxOf(RPM, E.n), [jj, ww] = idxOf(KPA, E.pc), k00 = jj * NR + ii; const yy = lerp(lerp(spos[k00 * 3 + 1], spos[(k00 + 1) * 3 + 1], uu), lerp(spos[(k00 + NR) * 3 + 1], spos[(k00 + NR + 1) * 3 + 1], uu), ww);
      op.position.set(MX.x0 + (ii + uu) * MX.dx, yy + 0.14, MX.z0 + (jj + ww) * MX.dz); const [ci, cj] = near(); cell.position.set(MX.x0 + ci * MX.dx, spos[(cj * NR + ci) * 3 + 1], MX.z0 + cj * MX.dz);
      opM.emissive.copy(E.kAmp > 0.2 ? KC1 : KC0);
      if (I._g(d)) { drawMon(); setL(lbOp, `${nf(E.n, 0)} мин⁻¹ · ${nf(E.pc, 0)} кПа · λ ${nf(E.lm, 3)}`);
        const cv = P.cv || "lam"; if (cv === "lam") { X.plot(0, +E.t.toFixed(2), +E.lm.toFixed(3)); X.plot(1, +E.t.toFixed(2), +lamT(E.pc, c.lw).toFixed(3)); X.plot(2, +E.t.toFixed(2), +(1 + E.stft).toFixed(3)); } else if (cv === "n") X.plot(0, +E.t.toFixed(2), Math.round(E.n)); }
    },
    _g: gate(8),
    read() { const c = cfg(); return [["n / MAP", `${nf(E.n, 0)} / ${nf(E.pc, 0)}`, "мин⁻¹ / кПа"], ["VE (зураг / жинхэнэ)", `${nf(bil(VE, E.n, E.pc) * 100, 1)} / ${nf(veTrue(E.n, E.pc) * 100, 1)}`, "%"], ["λ зорилт / хэмж.", `${nf(lamT(E.pc, c.lw), 3)} / ${nf(E.lm, 3)}`], ["STFT", nf(E.stft * 100, 1), "%"],
      ["t_i / ачаалал", `${nf(E.ti, 2)} мс / ${nf(E.duty, 0)} %`], ["θ / θ_MBT / θ_KL", `${nf(E.th, 1)} / ${nf(mbtOf(E.n, E.pc), 1)} / ${nf(klOf(E.n, E.pc, c.ron), 1)}`, "°"], ["Тогшилт", `${E.kn} (−${nf(E.rt, 1)}°)`], ["Момент", nf(E.M, 1), "Н·м"], ["Яндан T", nf(E.egt, 0), "°C"]]; },
    // busy: өөрчлөлт (параметр, зураг засвар, дахин эхлүүлэлт)-ийн дараах шилжилтийн үе (≈ 8 с: λ-ийн саатал, PI, сул явалт, хязгаарлагчийн 6 с-ийн мөчлөг);
    // тогтворжсон эсвэл PI хэлбэлзлээр хэзээ ч тогтворжихгүй үед false — дагагч өөрөө үргэлжлүүлнэ
    busy: () => nowS() < busyTo,
    snap: () => ({ seed, ve: Array.from(VE, (v) => +v.toFixed(4)), ig: Array.from(IG, (v) => +v.toFixed(1)),
      r: ERK.map(([k]) => +fin(E[k]).toPrecision(7)), b: [E.fuel ? 1 : 0, E.stall ? 1 : 0, E.cut ? 1 : 0], ct: E.cutT == null ? null : +E.cutT.toFixed(4) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = (+s.seed >>> 0) || seed; let mapCh = false;
      if (sd !== seed) { seed = sd; KR = rng(seed ^ 0x77); buildTruth(); VE.set(VE0); IG.set(IG0); mapCh = true; } // бүтэц (жинхэнэ зураг) өөрчлөгдсөн үед л
      if (Array.isArray(s.ve) && s.ve.length === NC) for (let k = 0; k < NC; k++) { const v = num(s.ve[k], 0.3, 1.2, VE[k]); if (Math.abs(v - VE[k]) > 5e-5) { VE[k] = v; mapCh = true; } }
      if (Array.isArray(s.ig) && s.ig.length === NC) for (let k = 0; k < NC; k++) { const v = num(s.ig[k], -10, 55, IG[k]); if (Math.abs(v - IG[k]) > 0.05) { IG[k] = v; mapCh = true; } }
      if (mapCh) paintSurf();
      // ажиллагааны төлөв: удирдагчийн t, n, λ, STFT … -ээс үргэлжилнэ (t = 0-ээс дахин эхлэхгүй)
      if (Array.isArray(s.r) && s.r.length === ERK.length) {
        const t0 = E.t; ERK.forEach(([k, a, b], i) => { E[k] = num(s.r[i], a, b, E[k]); }); E.kn = Math.round(E.kn); E.crossings = Math.round(E.crossings);
        if (Array.isArray(s.b) && s.b.length === 3) { E.fuel = !!s.b[0]; E.stall = !!s.b[1]; E.cut = s.b[2] ? 1 : 0; }
        E.cutT = s.ct == null ? null : num(s.ct, 0, 1e6, null);
        if (E.t + 0.5 < t0) E.buf.fill(E.la); // удирдагч дахин эхлүүлсэн: λ-зондын саатлын буфер
      }
      if (mapCh) drawMon(true);
    },
    dispose() { sg.dispose(); smat.dispose(); wmat.dispose(); opM.dispose(); cellM.dispose(); cell.geometry.dispose(); },
  };
  const KC0 = X.col("#facc15"), KC1 = X.col("#d946ef");
  buildTruth(); VE.set(VE0); IG.set(IG0); paintSurf();
  return I;
};

/* ======================= abs — ABS-ийн удирдлагын логик: гулсалт, μ(λ), модулятор, select-low, GMA, split-μ ======================= */
// Бурхардтын μ(λ) = c₁(1 − e^(−c₂λ)) − c₃λ (Burckhardt 1993-ын коэффициент)
const SURF = { dry: ["Хуурай асфальт", 1.2801, 23.99, 0.52, "#3f3f46"], wet: ["Нойтон асфальт", 0.857, 33.822, 0.347, "#1f2937"], cob: ["Нойтон чулуун зам", 0.4004, 33.708, 0.1204, "#57534e"], snow: ["Нягт цас", 0.1946, 94.129, 0.0646, "#e2e8f0"], ice: ["Мөс", 0.05, 306.39, 0, "#bfdbfe"] };
const muB = (s, l) => s[1] * (1 - Math.exp(-s[2] * l)) - s[3] * l, dmuB = (s, l) => s[1] * s[2] * Math.exp(-s[2] * l) - s[3];
const muPk = (s) => { let m = 0; for (let l = 0.005; l <= 1; l += 0.005) m = Math.max(m, muB(s, l)); return m; };
// седан (сургалтын): m, L, a, b, h, tw, I_z, r, J_урд/хойд, k_тоормос Н·м/бар (нэг дугуй), C_α (тэнхлэг)
const VH = { m: 1500, L: 2.65, a: 1.06, b: 1.59, h: 0.55, tw: 1.55, Iz: 2500, r: 0.31, J: [1.0, 1.0, 0.9, 0.9], k: [25, 25, 10, 10], Cf: 80000, Cr: 90000 };
const PHN = ["", "Нэмэх", "Барих", "Сулруулах", "Барих", "Хурдан нэмэх", "Импульс нэмэх"];
const WN4 = ["ЗУ", "БУ", "ЗХ", "БХ"]; // зүүн урд, баруун урд, зүүн хойд, баруун хойд

M.abs = (X) => {
  const P = X.p, K = 1.2, DT = 0.001, TC = 0.005;
  const cfg = () => ({ sl: pickOf(SURF, P.sl, "dry"), sr: pickOf(SURF, P.sr, "dry"), v0: num(P.v0, 30, 130, 100) / 3.6, abs: !!P.abs, l1: num(P.l1, 0.05, 0.35, 0.15), gma: !!P.gma, drv: !!P.drv, pm: num(P.pm, 60, 180, 140), sm: num(P.sm, 0.02, 1, 0.1) });
  let S = null, runs = [], run = false, acc = 0;
  function fresh() {
    const c = cfg(), sf = [SURF[c.sl], SURF[c.sr], SURF[c.sl], SURF[c.sr]];
    return { c, sf, t: 0, v: c.v0, s: 0, psi: 0, r: 0, beta: 0, y: 0, ax: 0, w: VH.J.map(() => c.v0 / VH.r), p: [0, 0, 0, 0], ph: [1, 1, 1, 1], tph: [0, 0, 0, 0], vw0: [c.v0, c.v0, c.v0, c.v0], aw: [0, 0, 0, 0], lam: [0, 0, 0, 0], mu: [0, 0, 0, 0], Fx: [0, 0, 0, 0], Fz: [0, 0, 0, 0], inl: [1, 1, 1, 1], out: [0, 0, 0, 0],
      vref: c.v0, dec: 9, tc: 0, cyc: 0, t0abs: -1, steer: 0, tb: 0, psiMax: 0, sb: null, se: null, done: false, tr: [], mu0: [], pmp: 0, absOn: false, kpk: [muPk(sf[0]), muPk(sf[1])] };
  }
  // далд Эйлер (Ньютон + хашилт): J(ω − ω₀)/dt = μ(λ(ω))·F_z·r − M_b
  function wheel(i, S, Mb) {
    const J = VH.J[i], r = VH.r, v = Math.max(S.v, 0.3), Fz = S.Fz[i], sf = S.sf[i], w0 = S.w[i];
    const f = (w) => { const l = clamp((v - w * r) / v, 0, 1); return J * (w - w0) / DT - muB(sf, l) * Fz * r + Mb; };
    if (f(0) >= 0) return 0;
    let lo = 0, hi = Math.max(w0, v / r) + 1, w = clamp(w0, lo, hi);
    for (let k = 0; k < 10; k++) { const fv = f(w); if (fv > 0) hi = w; else lo = w; const l = clamp((v - w * r) / v, 0, 1), df = J / DT + dmuB(sf, l) * Fz * r * r / v; let wn = w - fv / df; if (!(wn > lo && wn < hi)) wn = (lo + hi) / 2; if (Math.abs(wn - w) < 1e-7) { w = wn; break; } w = wn; }
    return w;
  }
  // ABS ECU (5 мс): лавлах хурд, гулсалт, дугуйн хурдатгал → фаз → хавхлага
  function ecu(S) {
    const c = S.c, vw = S.w.map((w) => w * VH.r); let mx = 0; for (const x of vw) mx = Math.max(mx, x);
    const alim = clamp(1.25 * S.dec + 1.5, 2, 13), vr0 = S.vref; S.vref = clamp(mx, S.vref - alim * TC, S.vref + 2 * TC); S.dec += ((vr0 - S.vref) / TC - S.dec) * 0.05;
    for (let i = 0; i < 4; i++) { const a = (vw[i] - S.vw0[i]) / TC; S.aw[i] += (a - S.aw[i]) * 0.6; S.vw0[i] = vw[i]; }
    if (!c.abs || S.vref < 1.67) { for (let i = 0; i < 4; i++) { S.inl[i] = 1; S.out[i] = 0; S.ph[i] = 1; } S.absOn = false; return; }
    const A1 = -12, A2 = 6, A3 = 25, l1 = c.l1;
    const chan = (i, sl, aw) => { // нэг сувгийн фазын машин (Bosch маягийн хялбаршуулсан)
      let ph = S.ph[i]; S.tph[i] += TC; const t = S.tph[i], set = (q) => { if (q !== ph) { if (q === 3 && i === 0) S.cyc++; ph = q; S.tph[i] = 0; if (S.t0abs < 0) S.t0abs = S.t; } };
      if (ph === 1) { if (aw < A1) set(2); }
      else if (ph === 2) { if (sl > l1) set(3); else if (aw > A2) set(6); }
      else if (ph === 3) { if (aw > A1) set(4); }
      else if (ph === 4) { if (aw < A1 && sl > l1) set(3); else if (aw > A3) set(5); else if (aw < A2 && sl < l1 * 0.5 && t > 0.03) set(6); }
      else if (ph === 5) { if (aw < A3) set(6); }
      else if (ph === 6) { if (aw < A1) set(sl > l1 * 0.6 ? 3 : 2); }
      S.ph[i] = ph; const tt = S.tph[i];
      return ph === 1 || ph === 5 ? [1, 0] : ph === 3 ? [0, 1] : ph === 6 ? [tt % 0.03 < 0.006 ? 1 : 0, 0] : [0, 0];
    };
    for (let i = 0; i < 2; i++) { const sl = S.vref > 0.5 ? (S.vref - vw[i]) / S.vref : 0, [a, b] = chan(i, sl, S.aw[i]); S.inl[i] = a; S.out[i] = b; }
    // хойд тэнхлэг: select-low — удаан дугуйн дохиогоор хоёуланд нэг тушаал
    const lo = vw[2] < vw[3] ? 2 : 3, slr = S.vref > 0.5 ? (S.vref - vw[lo]) / S.vref : 0, [a, b] = chan(2, slr, S.aw[lo]); S.ph[3] = S.ph[2]; S.inl[2] = S.inl[3] = a; S.out[2] = S.out[3] = b;
    S.absOn = S.t0abs >= 0;
  }
  function step(S) {
    const c = S.c, pm = c.pm * Math.min(1, S.t / 0.2), m = VH.m, g = GV;
    const dz = m * Math.max(0, -S.ax) * VH.h / VH.L / 2; S.Fz[0] = S.Fz[1] = m * g * VH.b / VH.L / 2 + dz; S.Fz[2] = S.Fz[3] = Math.max(200, m * g * VH.a / VH.L / 2 - dz);
    if (Math.round(S.t / DT) % 5 === 0) ecu(S);
    // гидромодулятор: оролтын хавтгай (хэвийн нээлттэй), гаралтын (хэвийн хаалттай), Q ~ √Δp
    for (let i = 0; i < 4; i++) {
      let cap = Infinity; if (c.gma && i < 2 && S.t0abs >= 0) { const o = 1 - i; if (S.ph[o] > 1) cap = S.p[o] + 15 + 80 * (S.t - S.t0abs); }
      if (S.inl[i] && !S.out[i]) S.p[i] = Math.min(S.p[i] + 280 * Math.sqrt(Math.max(0, pm - S.p[i])) * DT, cap, pm);
      if (S.out[i]) S.p[i] = Math.max(1, S.p[i] - 300 * Math.sqrt(Math.max(0, S.p[i] - 1)) * DT);
      if (!S.inl[i] && !S.out[i] && S.p[i] > cap) S.p[i] = cap;
      S.w[i] = wheel(i, S, VH.k[i] * S.p[i]);
      const l = clamp((S.v - S.w[i] * VH.r) / Math.max(S.v, 0.3), 0, 1); S.lam[i] = l; S.mu[i] = muB(S.sf[i], l); S.Fx[i] = S.mu[i] * S.Fz[i];
    }
    S.pmp = S.out.some((o) => o) || S.absOn ? 1 : 0;
    const Fx = S.Fx[0] + S.Fx[1] + S.Fx[2] + S.Fx[3] + 0.36 * S.v * S.v + 0.012 * m * g;
    S.ax = -Fx / m; const v1 = Math.max(0, S.v + S.ax * DT);
    // хазайлт: дугуйн хүч (дугуйн жолоодлогын загвар, хажуугийн чадвар κ = √(1 − (F_x/μF_z)²))
    const kap = (i) => S.w[i] * VH.r < 0.05 * S.v ? 0.05 : Math.sqrt(Math.max(0.0025, 1 - (S.Fx[i] / (S.kpk[i % 2] * S.Fz[i])) ** 2));
    const kf = (kap(0) + kap(1)) / 2, kr = (kap(2) + kap(3)) / 2, Mz = (S.Fx[0] + S.Fx[2] - S.Fx[1] - S.Fx[3]) * VH.tw / 2;
    if (S.v > 2) {
      const del = c.drv && S.t > 0.3 ? clamp(-0.9 * S.psi - 0.15 * S.r, -0.12, 0.12) : 0, vv = S.v;
      const muF = (S.kpk[0] + S.kpk[1]) / 2 * (S.Fz[0] + S.Fz[1]), muR = (S.kpk[0] + S.kpk[1]) / 2 * (S.Fz[2] + S.Fz[3]);
      const Fyf = clamp(-VH.Cf * kf * (S.beta + VH.a * S.r / vv - del), -muF * kf, muF * kf), Fyr = clamp(-VH.Cr * kr * (S.beta - VH.b * S.r / vv), -muR * kr, muR * kr);
      S.beta += ((Fyf + Fyr) / (m * vv) - S.r) * DT; S.r += (VH.a * Fyf - VH.b * Fyr + Mz) / VH.Iz * DT; S.beta = clamp(S.beta, -1.2, 1.2);
    } else S.r *= 0.98;
    S.psi += S.r * DT; S.y += S.v * Math.sin(S.psi + S.beta) * DT; S.s += (S.v + v1) / 2 * Math.cos(S.psi + S.beta) * DT;
    const vk = S.v * 3.6, v0k = c.v0 * 3.6; if (!S.sb && vk <= 0.8 * v0k) S.sb = [vk, S.s]; if (!S.se && vk <= 0.1 * v0k) S.se = [vk, S.s];
    S.v = v1; S.t += DT; S.psiMax = Math.max(S.psiMax, Math.abs(S.psi)); if (S.lam[0] < 0.2 && S.lam[1] < 0.2) S.steer += DT; S.tb += DT;
    if (Math.round(S.t / DT) % 10 === 0 && S.tr.length < 4000) S.tr.push([+S.t.toFixed(3), +(S.v * 3.6).toFixed(2), +(S.w[0] * VH.r * 3.6).toFixed(2), +(S.w[1] * VH.r * 3.6).toFixed(2), +(S.w[2] * VH.r * 3.6).toFixed(2), +S.p[0].toFixed(1), +S.p[1].toFixed(1), +S.p[2].toFixed(1), S.ph[0], +S.lam[0].toFixed(3), +S.mu[0].toFixed(3)]);
    if (S.v < 0.3 || S.t > 60) S.done = true;
  }
  const summ = (S) => { const c = S.c, mf = S.sb && S.se && S.se[1] > S.sb[1] ? (S.sb[0] ** 2 - S.se[0] ** 2) / (25.92 * (S.se[1] - S.sb[1])) : NaN, k = Math.min(S.kpk[0], S.kpk[1]);
    return { sl: c.sl, sr: c.sr, v0: Math.round(c.v0 * 3.6), abs: c.abs, l1: c.l1, gma: c.gma, drv: c.drv, s: S.s, mfdd: mf, eps: mf / GV / k, psi: S.psiMax / D2R, y: S.y, steer: S.tb > 0 ? S.steer / S.tb * 100 : 0, f: S.cyc / Math.max(0.1, S.t) }; };

  /* ---- 3D: зам (гүйдэг канвас), машин, том дугуйн угсралт, модулятор, дэлгэц ---- */
  const RW = 5.0, RL = 6.0, RX0 = -7.8, CX = -3.2;
  const [rcv, rc] = canvas(2048, 256), rtex = ctex(rcv); rtex.wrapS = T.RepeatWrapping; rtex.repeat.set(RL / 64, 1);
  const rmat = new T.MeshStandardMaterial({ map: rtex, roughness: 0.85 }), road = new T.Mesh(new T.PlaneGeometry(RL * K, RW * K), rmat); road.rotation.x = -Math.PI / 2; road.position.set(RX0 + RL * K / 2, 0.01, 0); X.g.add(road);
  X.tag(road, "Туршилтын зам: зүүн ба баруун талын гадаргууг тусад нь сонгоно (split-μ)");
  const pxm = 32, pzm = 256 / RW, rz = (z) => (z + RW / 2) * pzm;
  function paintStrip(u0, u1) { const c = S ? S.c : cfg(); for (let u = u0; u < u1; u += 0.5) { const x = ((u % 64) + 64) % 64 * pxm; rc.fillStyle = SURF[c.sl][4]; rc.fillRect(x, 0, pxm * 0.5 + 1, 128); rc.fillStyle = SURF[c.sr][4]; rc.fillRect(x, 128, pxm * 0.5 + 1, 128);
    if (Math.floor(u / 3) % 2 === 0) { rc.fillStyle = "#f8fafc"; rc.fillRect(x, 126, pxm * 0.5 + 1, 4); } rc.fillStyle = "#fde047"; rc.fillRect(x, 4, pxm * 0.5 + 1, 5); rc.fillRect(x, 247, pxm * 0.5 + 1, 5); } }
  let cleared = 0; const lastMark = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const car = new T.Group(); X.add(car, CX, 0, 0);
  // машины эх цэг — хүндийн төв (урд тэнхлэгээс a = 1.06 м хойш); урд бампер +1.96 м, хойд −2.54 м
  const cb = X.rbox(4.5 * K, 0.7 * K, 1.75 * K, 0.12, own(X, "#1d4ed8", { m: 0.45, r: 0.35 })); cb.position.set(-0.29 * K, 0.22 * K, 0); car.add(cb);
  const cab = X.rbox(2.3 * K, 0.55 * K, 1.5 * K, 0.15, own(X, "#1e293b", { r: 0.2, op: 0.85 })); cab.position.set(-0.55 * K, 0.92 * K, 0); car.add(cab);
  X.tag(cb, "Сорилын машин 1500 кг (1:1 → 1.2 дм/м), 4 сувгийн ABS (урд тус бүр, хойд select-low)");
  const cwG = new T.CylinderGeometry(0.31 * K, 0.31 * K, 0.22 * K, 20); cwG.rotateX(Math.PI / 2); const cwM = X.mat("#111827", { r: 0.9 }), cwS = boxC(X, 0.5 * K, 0.06, 0.23 * K, X.mat("#cbd5e1", { m: 0.7 }));
  const cw = [[VH.a, -1], [VH.a, 1], [-VH.b, -1], [-VH.b, 1]].map(([x, sd]) => { const g = new T.Group(); g.position.set(x * K, 0.31 * K, sd * VH.tw / 2 * K); car.add(g); const sp = new T.Group(); g.add(sp); sp.add(new T.Mesh(cwG, cwM)); const s2 = cwS.clone(); sp.add(s2); return sp; });
  // том дугуй: дугуй, диск, суппорт, шүдэт цагираг (48 шүд, InstancedMesh), мэдрэгч
  const WX = 1.6, WY = 1.45, WZ = 0.9, big = new T.Group(); X.add(big, WX, WY, WZ);
  const spin = new T.Group(); big.add(spin); const post = X.box(0.5, WY, 0.5, "#475569", { m: 0.4 }); X.add(post, WX, 0, WZ - 0.6);
  const tire = cylA(X, 1.25, 0.75, X.mat("#18181b", { r: 0.95 }), "z", 40); spin.add(tire); const rim = cylA(X, 0.78, 0.78, X.mat("#cbd5e1", { m: 0.85, r: 0.25 }), "z", 32); spin.add(rim);
  const disc = cylA(X, 0.72, 0.08, X.mat("#9ca3af", { m: 0.8, r: 0.35 }), "z", 36); disc.position.z = 0.55; spin.add(disc);
  const tg = new T.BoxGeometry(0.06, 0.09, 0.07), tm = X.mat("#d4d4d8", { m: 0.8, r: 0.3 }), teeth = new T.InstancedMesh(tg, tm, 48), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3(1, 1, 1);
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; e4.set(0, 0, a); q4.setFromEuler(e4); v4.set(Math.cos(a + Math.PI / 2) * -0.42, Math.sin(a + Math.PI / 2) * 0.42, 0.68); m4.compose(v4, q4, s4); teeth.setMatrixAt(i, m4); } spin.add(teeth);
  const ring = cylA(X, 0.38, 0.08, X.mat("#a1a1aa", { m: 0.8 }), "z", 32); ring.position.z = 0.68; spin.add(ring);
  const calM = own(X, "#b91c1c", { r: 0.4, e: "#ff5a1f", ei: 0 }), cal = X.rbox(0.4, 0.55, 0.32, 0.05, calM); cal.position.set(0, 0.5, 0.42); big.add(cal); X.tag(cal, "Суппорт: M_b = k·p (урд 25 Н·м/бар нэг дугуйд — сургалтын)");
  const sens = X.cyl(0.07, 0.07, 0.45, "#0f172a"); sens.position.set(0, -0.92, 0.68); big.add(sens); X.tag(sens, "Идэвхтэй дугуйн хурдны мэдрэгч (Холл/MR, 7/14 мА гүйдлийн дохио), z = 48 шүд: f = z·ω/2π");
  X.tag(tire, "Зүүн урд дугуй (томруулсан): эргэлт ω, гулсалт λ = (v − ωr)/v");
  // модулятор
  const mod = new T.Group(); X.add(mod, 5.3, 0, 1.2); mod.add(X.rbox(2.0, 1.1, 1.3, 0.06, "#cbd5e1", { m: 0.7, r: 0.3 }));
  X.tag(mod.children[0], "Гидромодулятор (HCU): 4 оролтын (хэвийн нээлттэй) + 4 гаралтын (хэвийн хаалттай) соленоид, буцаах насос, бага даралтын хуримтлуур");
  const solM = []; for (let i = 0; i < 8; i++) { const m = own(X, "#475569", { r: 0.4, e: i < 4 ? "#22c55e" : "#ef4444", ei: 0 }); solM.push(m); const s = X.cyl(0.14, 0.14, 0.3, m); s.position.set(-0.75 + (i % 4) * 0.5, 1.1, i < 4 ? -0.3 : 0.3); mod.add(s); X.tag(s, `${WN4[i % 4]} ${i < 4 ? "оролтын" : "гаралтын"} хавхлага`); }
  const pumpG = new T.Group(); pumpG.position.set(1.25, 0.55, 0); mod.add(pumpG); const pmot = cylA(X, 0.3, 0.6, X.mat("#1f2937", { m: 0.4 }), "x", 20); pumpG.add(pmot); const pfan = boxC(X, 0.05, 0.5, 0.08, X.mat("#f59e0b")); pfan.position.x = 0.33; pumpG.add(pfan);
  X.tag(pmot, "Буцаах насосны цахилгаан мотор (ABS ажиллах үед)");
  X.g.add(X.tube([[4.3, 0.9, 1.2], [3.2, 1.2, 1.4], [2.3, 1.9, 1.35], [1.75, 1.95, 1.32]], 0.035, "#a16207"));
  const gp = gauge(X, { r: 0.42, max: 180, step: 30, unit: "бар", red: 150 }); X.add(gp.g, 4.0, 2.75, 1.25); X.tag(gp.g.children[0], "ЗУ дугуйн тоормосны даралт");
  // 7.0 × 3.0 дм → 1024 × 439 px: график, тайлбар, мэдрэгчийн дохио бүгд канваст багтана (зам x ≤ −0.6, самбар x ≥ −0.1 — давхцахгүй)
  const bd = board(X, 7.0, 3.0, { y: 1.15, px: 1024 }); X.add(bd.g, 3.4, 0, -2.7); X.tag(bd.scr.mesh, "ABS ECU-ийн өгөгдөл: v, дугуйн хурд, даралт, фаз, мэдрэгчийн дохио");
  const lb = X.label("", car, { cls: "big" });
  let bdK = "";
  function drawBoard() {
    if (!S) return; const key = `${S.tr.length}|${run}`; if (key === bdK) return; bdK = key;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const tr = S.tr, n = tr.length, t1 = n ? tr[n - 1][0] : 0, t0 = Math.max(0, t1 - 2.5);
      const sel = (k) => { const a = []; for (let i = Math.max(0, n - 260); i < n; i++) if (tr[i][0] >= t0) a.push([tr[i][0], tr[i][k]]); return a; };
      fitTxt(c, `${SURF[S.c.sl][0]} / ${SURF[S.c.sr][0]} · ABS ${S.c.abs ? "асаалттай" : "унтраалттай"} · t = ${nf(S.t, 2)} с · s = ${nf(S.s, 1)} м`, 16, 22, W - 32, { px: 22, w: 800, c: "#e2e8f0" });
      const g1h = Math.min(330, H - 40 - 70); // доор нь тайлбарын мөр (y ≈ g1 + 20)
      gplot(c, 6, 40, 560, g1h, [{ pts: sel(1), c: "#f8fafc", w: 3 }, { pts: sel(2), c: "#38bdf8", w: 2 }, { pts: sel(3), c: "#f472b6", w: 2 }, { pts: sel(4), c: "#a3e635", w: 1.5, dash: [5, 4] }], { xr: [t0, t0 + 2.5], yr: [0, Math.ceil(S.c.v0 * 3.6 / 20) * 20 + 5], xl: "t, с", yl: "км/ц", fs: 17, bg: "#111827", grid: "#1f2937", fg: "#cbd5e1", lc: "#cbd5e1" });
      gplot(c, 570, 40, 450, 230, [{ pts: sel(5), c: "#38bdf8", w: 2.5 }, { pts: sel(6), c: "#f472b6", w: 2 }, { pts: sel(7), c: "#a3e635", w: 1.5 }], { xr: [t0, t0 + 2.5], yr: [0, 180], yl: "p, бар", fs: 17, bg: "#111827", grid: "#1f2937", fg: "#cbd5e1", lc: "#cbd5e1" });
      fitTxt(c, "v (цагаан) · ЗУ (цэнхэр) · БУ (ягаан) · ЗХ (ногоон)", 14, 40 + g1h + 20, 550, { px: 18, c: "#cbd5e1" });
      fitTxt(c, `ЗУ фаз: ${S.c.abs ? PHN[S.ph[0]] || "—" : "ABS-гүй"}  λ = ${nf(S.lam[0], 2)}  μ = ${nf(S.mu[0], 2)}`, 580, 290, W - 590, { px: 19, w: 800, c: "#fde047" });
      fitTxt(c, `Мөчлөг ${S.cyc} · ψ = ${nf(S.psi / D2R, 1)}° · y = ${nf(S.y, 2)} м`, 580, 318, W - 590, { px: 19, c: "#e2e8f0" });
      // идэвхтэй мэдрэгчийн гүйдлийн дохио (сүүлийн 20 мс): 7 / 14 мА, f = 48·ω/2π; хайрцгийн дээд 24 px — тайлбарын мөр (долгионтой давхцахгүй)
      const f = 48 * S.w[0] / TAU, x0 = 580, y0 = 340, w = 430, h = Math.min(80, H - 350); c.fillStyle = "#020617"; c.fillRect(x0, y0, w, h); c.strokeStyle = "#22d3ee"; c.lineWidth = 2; c.beginPath();
      for (let k = 0; k <= 300; k++) { const tt = k / 300 * 0.02, hi = f > 1 ? ((tt * f) % 1) < 0.5 : false, yy = y0 + h - 10 - (hi ? h - 40 : 4); if (!k) c.moveTo(x0 + k / 300 * w, yy); else c.lineTo(x0 + k / 300 * w, yy); } c.stroke();
      txt(c, `Мэдрэгч: ${nf(f, 0)} Гц (14/7 мА)`, x0 + 6, y0 + 12, { f: F(16, 700), c: "#94a3b8" });
    });
  }
  function setChart() {
    const cv = P.cv || "v", c = cfg(); X.plotClear();
    if (cv === "v") { X.chartCfg({ x: "t, с", y: "км/ц", type: "line", xr: null, yr: null, lines: [], series: [{ n: "Машины v", c: "#0f172a" }, { n: "ЗУ дугуй", c: "#2563eb" }, { n: "БУ дугуй", c: "#db2777" }, { n: "ЗХ дугуй", c: "#65a30d" }] }); if (S) { const st = Math.max(1, Math.ceil(S.tr.length / 500)); for (let k = 1; k <= 4; k++) X.plotSet(k - 1, S.tr.filter((_, i) => i % st === 0).map((r) => [r[0], r[k]])); } }
    else if (cv === "p") { X.chartCfg({ x: "t, с", y: "p, бар", type: "line", xr: null, yr: null, lines: [], series: [{ n: "ЗУ", c: "#2563eb" }, { n: "БУ", c: "#db2777" }, { n: "Хойд (select-low)", c: "#65a30d" }] }); if (S) { const st = Math.max(1, Math.ceil(S.tr.length / 500)); for (let k = 0; k < 3; k++) X.plotSet(k, S.tr.filter((_, i) => i % st === 0).map((r) => [r[0], r[5 + k]])); } }
    else if (cv === "mu") { X.chartCfg({ x: "λ", y: "μ", type: "both", xr: [0, 1], yr: [0, 1.3], lines: [{ x: c.l1, n: "λ₁", c: "#e11d48" }], series: [{ n: SURF[c.sl][0], c: "#0f172a" }, { n: SURF[c.sr][0], c: "#64748b" }, { n: "ЗУ ажлын цэг", c: "#2563eb" }] });
      const a = [], b = []; for (let l = 0; l <= 1.0001; l += 0.02) { a.push([+l.toFixed(2), +muB(SURF[c.sl], l).toFixed(3)]); b.push([+l.toFixed(2), +muB(SURF[c.sr], l).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b);
      if (S) { const st = Math.max(1, Math.ceil(S.tr.length / 300)); X.plotSet(2, S.tr.filter((_, i) => i % st === 0).map((r) => [r[9], r[10]])); } }
    else { X.chartCfg({ x: "Сорил", y: "Зогсох зам, м", type: "line", series: [], xr: null, yr: null, lines: [] }); X.bars(runs.slice(-8).map((r) => [`${SURF[r.sl][0].split(" ")[0]}${r.sl !== r.sr ? "/" + SURF[r.sr][0].split(" ")[0] : ""} ${r.abs ? "ABS" : "—"}`, +r.s.toFixed(1), r.abs ? "#2563eb" : "#dc2626"])); }
  }
  function finish() {
    run = false; X.act("go", { n: "Тоормослох", icon: "play" }); const s = summ(S); runs.push(s); if (runs.length > 30) runs.shift();
    X.row([`${SURF[s.sl][0]}${s.sl !== s.sr ? " / " + SURF[s.sr][0] : ""}`, s.v0, s.abs ? "тийм" : "үгүй", s.abs ? s.l1 : "—", s.gma ? "тийм" : "үгүй", +nf(s.s, 1), +nf(s.mfdd, 2), +nf(s.eps, 2), +nf(s.psi, 1), +nf(s.y, 2), +nf(s.steer, 0), s.abs ? +nf(s.f, 1) : "—"]);
    X.step(1); if (runs.some((r) => r.abs) && runs.some((r) => !r.abs)) X.step(2); if (s.sl !== s.sr) X.step(3); setChart(); verdict();
  }
  function verdict() {
    if (!runs.length) return; const s = runs[runs.length - 1]; const sp = s.sl !== s.sr;
    let h = `<b>${SURF[s.sl][0]}${sp ? " / " + SURF[s.sr][0] : ""}</b>, v₀ = ${s.v0} км/ц, ABS ${s.abs ? `асаалттай (λ₁ = ${s.l1}${sp ? ", GMA " + (s.gma ? "тийм" : "үгүй") : ""})` : "<b>унтраалттай</b>"}: зогсох зам <b>${nf(s.s, 1)} м</b>, MFDD = ${nf(s.mfdd, 2)} м/с² (z = ${nf(s.mfdd / GV, 2)}), барьцалдалтын ашиглалт ε = z/k ≈ ${nf(s.eps, 2)}${s.abs ? (s.eps >= 0.75 ? " ≥ 0.75 ✔ (UN R13-H Хавсралт 6-ийн зарчим)" : " &lt; 0.75 ✘ — λ₁-ийг тааруулна") : ""}; урд дугуй эргэлдсэн (жолоодох боломжтой) хугацаа ${nf(s.steer, 0)} %; хазайлт ψ<sub>max</sub> = ${nf(s.psi, 1)}°, хажуу шилжилт ${nf(s.y, 2)} м.`;
    const pair = runs.filter((r) => r.sl === s.sl && r.sr === s.sr && r.v0 === s.v0 && r.abs !== s.abs).pop();
    if (pair) { const a = s.abs ? s : pair, b = s.abs ? pair : s; h += `<br>Харьцуулалт: ABS-тэй ${nf(a.s, 1)} м / ABS-гүй ${nf(b.s, 1)} м (${nf((b.s - a.s) / b.s * 100, 0)} % богино); ABS-гүй үед дугуй түгжигдэж μ нь оргилоос гулсалтын утга руу унаж, хажуугийн хүч алга болно.`; }
    if (sp) h += ` <b>Split-μ:</b> хоёр талын тоормосны хүчний ялгаа хазайлтын момент M<sub>z</sub> = (F<sub>x,З</sub> − F<sub>x,Б</sub>)·b/2 үүсгэнэ; GMA урд өндөр μ-тэй дугуйн даралтын өсөлтийг удаашруулж, жолоочид засах хугацаа өгнө.`;
    X.result(h);
  }
  // хамтын snap: ажиллаж буй сорилын динамик төлөв (S.tr-ийг илгээхгүй — дагагч өөрийн бичлэгийг үргэлжлүүлнэ)
  const SSC = [["t", 0, 61], ["v", 0, 60], ["s", 0, 2000], ["psi", -7, 7], ["r", -20, 20], ["beta", -1.2, 1.2], ["y", -200, 200], ["ax", -40, 40], ["vref", 0, 60], ["dec", -100, 100], ["cyc", 0, 1e6], ["t0abs", -1, 61], ["steer", 0, 61], ["tb", 0, 61], ["psiMax", 0, 7], ["pmp", 0, 1]];
  const SAR = [["w", 0, 400], ["p", 0, 200], ["ph", 1, 6], ["tph", 0, 100], ["vw0", 0, 60], ["aw", -1e4, 1e4], ["lam", 0, 1], ["mu", -1, 2], ["Fx", -1e5, 1e5], ["Fz", 0, 1e5], ["inl", 0, 1], ["out", 0, 1]];
  function stSnap() { if (!S) return null; const o = { done: S.done ? 1 : 0, ab: S.absOn ? 1 : 0, sb: S.sb ? S.sb.map((v) => +v.toFixed(3)) : null, se: S.se ? S.se.map((v) => +v.toFixed(3)) : null };
    for (const [k] of SSC) o[k] = +fin(S[k]).toPrecision(8); for (const [k] of SAR) o[k] = S[k].map((v) => +fin(v).toPrecision(7)); return o; }
  function stLoad(st) {
    for (const [k, a, b] of SSC) S[k] = num(st[k], a, b, S[k]); S.cyc = Math.round(S.cyc);
    for (const [k, a, b] of SAR) if (Array.isArray(st[k]) && st[k].length === 4) for (let i = 0; i < 4; i++) S[k][i] = num(st[k][i], a, b, S[k][i]);
    for (let i = 0; i < 4; i++) { S.ph[i] = clamp(Math.round(S.ph[i]), 1, 6); S.inl[i] = S.inl[i] ? 1 : 0; S.out[i] = S.out[i] ? 1 : 0; }
    const pr = (q) => (Array.isArray(q) && q.length === 2 ? [num(q[0], 0, 200, 0), num(q[1], 0, 2000, 0)] : null); S.sb = pr(st.sb); S.se = pr(st.se); S.done = !!st.done; S.absOn = !!st.ab;
    while (S.tr.length && S.tr[S.tr.length - 1][0] > S.t + 1e-9) S.tr.pop();
  }
  function resetRun() { S = fresh(); acc = 0; cleared = 0; paintStrip(-8, 20); cleared = 20; for (const L of lastMark) L[2] = 0; rtex.needsUpdate = true; bdK = ""; drawBoard(); setChart(); }

  const I = {
    title: "ABS-ийн удирдлагын логик: гулсалт λ, Бурхардтын μ(λ), модуляторын барих/сулруулах/нэмэх фаз, select-low, GMA, split-μ",
    goal: "Дөрвөн дугуйтай машиныг өөр өөр гадаргуу дээр <b>ABS-тэй ба ABS-гүй</b> огцом тоормослож, дугуйн хурдны мэдрэгчийн дохиогоор ECU <b>лавлах хурд</b> ба <b>гулсалт λ</b>-ийг үнэлж, <b>гидромодуляторын</b> оролт/гаралтын хавхлагаар даралтыг барих, сулруулах, нэмэх мөчлөгийг ажиглах; <b>гулсалтын босго λ₁</b>-ийг тохируулж зогсох зам, MFDD, барьцалдалтын ашиглалт ε-ийг харьцуулах; <b>хоёр өөр гадаргуу (split-μ)</b> дээр хазайлтын момент ба GMA-ийн нөлөөг үнэлэх.",
    kit: ["Сорилын машин 1500 кг, 4 сувгийн ABS (урд тус бүр, хойд select-low)", "Гидромодулятор: 8 соленоид хавхлага, буцаах насос, хуримтлуур", "Идэвхтэй дугуйн хурдны мэдрэгч, 48 шүдтэй цагираг", "Туршилтын зам: хуурай/нойтон асфальт, чулуун зам, цас, мөс (split-μ)", "Мэдээлэл бүртгэгч (1 кГц), дугуйн даралтын мэдрэгч"],
    theory: "<p><b>Дугуй:</b> J·dω/dt = F<sub>x</sub>·r − M<sub>b</sub>, m·dv/dt = −ΣF<sub>x</sub>, λ = (v − ωr)/v, F<sub>x</sub> = μ(λ)·F<sub>z</sub>; ачааллын шилжилт ΔF<sub>z</sub> = m·|a|·h/L. Бурхардт: μ = c₁(1 − e<sup>−c₂λ</sup>) − c₃λ — оргил нь λ ≈ 0.1–0.2 (хуурай), мөсөнд λ → 0. Дугуйн тэгшитгэл хурдан (τ ~ мс) тул далд Эйлер аргаар бодно.</p>" +
      "<p><b>ECU:</b> бодит v-г мэдэхгүй — <b>лавлах хурд</b> v<sub>ref</sub>-ийг хамгийн хурдан дугуйгаар, удаашралын хязгаартай налуугаар үнэлнэ; λ<sub>ref</sub> = (v<sub>ref</sub> − v<sub>w</sub>)/v<sub>ref</sub>. Фаз (Bosch маягийн): дугуйн удаашрал &lt; −a → <b>барих</b>; λ &gt; λ₁ → <b>сулруулах</b> (гаралтын хавхлага нээгдэж насос шингэнийг буцаана); удаашрал арилмагц барих; хурдатгал &gt; +A → хурдан нэмэх; &lt; +a → <b>импульсээр нэмэх</b>. Энд −a = −12, +a = 6, +A = 25 м/с² (сургалтын). 6 км/ц-ээс доош ABS идэвхгүй.</p>" +
      "<p><b>Хойд тэнхлэг select-low:</b> хоёр хойд дугуйд бага хурдтайгаар нэг тушаал — хажуугийн тогтвортой байдал. <b>GMA:</b> split-μ үед өндөр μ-тэй урд дугуйн даралтыг p<sub>бага</sub> + 15 + 80·t бар хүртэл хязгаарлана. Хазайлт: дугуйн хажуугийн чадвар κ = √(1 − (F<sub>x</sub>/μF<sub>z</sub>)²) (түгжигдсэн дугуй ≈ 0) бүхий хоёр тэнхлэгийн загвар.</p>" +
      "<p><b>Үнэлгээ (UN R13-H зарчим):</b> MFDD = (v<sub>b</sub>² − v<sub>e</sub>²)/(25.92·(s<sub>e</sub> − s<sub>b</sub>)), v<sub>b</sub> = 0.8v₀, v<sub>e</sub> = 0.1v₀ (км/ц, м); ε = z<sub>ABS</sub>/k ≥ 0.75 (k — гадаргуугийн оргил μ). Бүх машины ба хавхлагын тоо — сургалтын утга.</p>",
    safety: "Сорилыг хаалттай талбайд, хамгаалалтын бүс, аваарын зогсоох төхөөрөмжтэй хийнэ; split-μ сорилд хажуугийн аюулгүйн бүс ≥ 3 м. Гидромодуляторыг засахдаа тоормосны шингэнийг (DOT 4) арьс, нүдэнд хүргэхгүй, системийг сканнераар хийн гаргана. Дугуйн мэдрэгчийн завсар ба цагирагийг цэвэр байлгана.",
    steps: ["Гадаргуу ба хурдыг сонгож ABS-гүйгээр тоормослон дугуй түгжигдэхийг ажиглана", "ABS-тэйгээр давтаж фаз, даралтын мөчлөг, мэдрэгчийн дохиог үзнэ", "Зогсох зам, MFDD, ε, жолоодлогыг харьцуулна", "Хоёр өөр гадаргуу (split-μ) дээр GMA-тай/гүй хазайлтыг харьцуулна", "λ₁ босгыг өөрчилж оновчтой утгыг олж дүгнэнэ"],
    params: [
      { k: "sl", n: "Зүүн талын гадаргуу", opts: Object.entries(SURF).map(([k, v]) => [k, v[0]]), v: "dry" },
      { k: "sr", n: "Баруун талын гадаргуу", opts: Object.entries(SURF).map(([k, v]) => [k, v[0]]), v: "dry" },
      { k: "v0", n: "Анхны хурд", u: "км/ц", min: 30, max: 130, step: 5, v: 100 },
      { k: "abs", n: "ABS асаалттай", bool: true, v: true },
      { k: "l1", n: "Гулсалтын босго λ₁", min: 0.05, max: 0.35, step: 0.01, v: 0.15 },
      { k: "gma", n: "GMA (хазайлтын моментын хоцрогдол)", bool: true, v: true },
      { k: "drv", n: "Жолооч эсрэг жолоодно", bool: true, v: false },
      { k: "pm", n: "Гол цилиндрийн даралт (огцом)", u: "бар", min: 60, max: 180, step: 5, v: 140 },
      { k: "sm", n: "Удаашруулалт (бодит хугацааны хувь)", u: "×", min: 0.02, max: 1, step: 0.02, v: 0.1 },
      { k: "cv", n: "График", opts: [["v", "Машин ба дугуйн хурд"], ["p", "Тоормосны даралт"], ["mu", "μ–λ муруй ба ажлын цэг"], ["s", "Зогсох зам (сорилууд)"]], v: "v" },
    ],
    actions: [{ k: "go", n: "Тоормослох", pri: true, icon: "play" }, { k: "fast", n: "Шууд тооцох", icon: "rec" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "t, с", y: "км/ц", type: "line", series: [{ n: "v" }] },
    cols: ["Гадаргуу", "v₀", "ABS", "λ₁", "GMA", "s, м", "MFDD", "ε", "ψ_max, °", "y, м", "Жолоодлого, %", "Мөчлөг, Гц"],
    view: { pos: [-0.6, 8.8, 13.6], target: [-0.4, 0.8, -0.4] },
    reset() { run = false; X.act("go", { n: "Тоормослох", icon: "play" }); resetRun(); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } if (k === "sm") return; run = false; X.act("go", { n: "Тоормослох", icon: "play" }); resetRun(); if (k === "sl" || k === "sr") X.step(0); },
    onAction(k) {
      if (k === "go") { if (!S || S.done) resetRun(); run = !run; X.act("go", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play" }); if (run) X.step(0); }
      else if (k === "fast") { if (!S || S.done) resetRun(); run = false; let n = 0; while (!S.done && n++ < 70000) step(S); finish(); paintStrip(S.s - 4, S.s + 8); rtex.needsUpdate = true; bdK = ""; drawBoard(); }
      else if (k === "chk") { if (!runs.length) { X.note("Эхлээд нэг сорил гүйцээнэ үү", true); return; } verdict(); X.step(4); }
    },
    tick(dt) {
      const d = clamp(dt, 0, 0.05), c = cfg();
      if (run && S && !S.done) { acc += d * c.sm; let k = 0; while (acc >= DT && !S.done && k++ < 3000) { step(S); acc -= DT; } if (S.done) finish(); }
      if (!S) return;
      // зам гүйлгэх, тоормосны ул мөр (λ > 0.3)
      rtex.offset.x = (S.s - (CX - RX0) / K) / 64;
      if (S.s + 8 > cleared) { paintStrip(cleared, S.s + 8); cleared = S.s + 8; rtex.needsUpdate = true; }
      for (let i = 0; i < 4; i++) { const ox = i < 2 ? VH.a : -VH.b, oz = (i % 2 ? 1 : -1) * VH.tw / 2, ps = S.psi, u = S.s + ox * Math.cos(ps) + oz * Math.sin(ps), z = clamp(S.y * -1 + (-ox * Math.sin(ps) + oz * Math.cos(ps)), -RW / 2, RW / 2), L = lastMark[i];
        if (S.lam[i] > 0.3 && S.v > 0.5 && L[2]) { const x0 = ((L[0] % 64) + 64) % 64 * pxm, x1 = ((u % 64) + 64) % 64 * pxm; if (Math.abs(x1 - x0) < 120) { rc.strokeStyle = "rgba(10,10,10,0.55)"; rc.lineWidth = 6; rc.beginPath(); rc.moveTo(x0, rz(L[1])); rc.lineTo(x1, rz(z)); rc.stroke(); rtex.needsUpdate = true; } }
        L[0] = u; L[1] = z; L[2] = 1; }
      car.position.z = clamp(-S.y, -RW / 2, RW / 2) * K; car.rotation.y = S.psi;
      for (let i = 0; i < 4; i++) cw[i].rotation.z -= S.w[i] * d * c.sm * 0.6;
      spin.rotation.z -= S.w[0] * d * c.sm * 0.6; calM.emissiveIntensity = clamp(S.p[0] / 150, 0, 1) * 0.9; gp.set(S.p[0]);
      for (let i = 0; i < 4; i++) { solM[i].emissiveIntensity = S.inl[i] ? 0 : 1.6; solM[4 + i].emissiveIntensity = S.out[i] ? 1.8 : 0; }
      if (S.pmp && run) pumpG.rotation.x += d * 30;
      if (I._g(d)) { drawBoard(); setL(lb, `${nf(S.v * 3.6, 0)} км/ц · ${nf(S.s, 1)} м${S.c.abs ? " · ЗУ: " + (PHN[S.ph[0]] || "") : ""}`);
        if (run) { const r = S.tr[S.tr.length - 1]; if (r) { const cv = P.cv || "v"; if (cv === "v") for (let k = 1; k <= 4; k++) X.plot(k - 1, r[0], r[k]); else if (cv === "p") for (let k = 0; k < 3; k++) X.plot(k, r[0], r[5 + k]); else if (cv === "mu") X.plot(2, r[9], r[10]); } } }
    },
    _g: gate(8),
    read() { if (!S) return []; return [["v / s", `${nf(S.v * 3.6, 1)} км/ц / ${nf(S.s, 2)} м`], ["v_ref (ECU)", nf(S.vref * 3.6, 1), "км/ц"], ["λ ЗУ / БУ / хойд", `${nf(S.lam[0], 2)} / ${nf(S.lam[1], 2)} / ${nf(Math.max(S.lam[2], S.lam[3]), 2)}`], ["p ЗУ / БУ / хойд", `${nf(S.p[0], 0)} / ${nf(S.p[1], 0)} / ${nf(S.p[2], 0)}`, "бар"],
      ["Фаз ЗУ", S.c.abs ? PHN[S.ph[0]] || "—" : "ABS-гүй"], ["a_x", nf(S.ax, 2), "м/с²"], ["ψ / y", `${nf(S.psi / D2R, 1)}° / ${nf(S.y, 2)} м`], ["Мөчлөг (ЗУ)", String(S.cyc)]]; },
    busy: () => run && !!S && !S.done,
    snap: () => ({ run, st: stSnap(), runs: runs.map((r) => [r.sl, r.sr, r.v0, r.abs ? 1 : 0, r.l1, r.gma ? 1 : 0, r.drv ? 1 : 0, +fin(r.s).toFixed(2), +fin(r.mfdd).toFixed(3), +fin(r.eps).toFixed(3), +fin(r.psi).toFixed(2), +fin(r.y).toFixed(3), +fin(r.steer).toFixed(1), +fin(r.f).toFixed(2)]) }),
    load(s) {
      if (!s || typeof s !== "object") return; runs = [];
      if (Array.isArray(s.runs)) for (const a of s.runs.slice(-30)) { if (!Array.isArray(a) || a.length < 14) continue; const v = a.map((x) => +x || 0);
        runs.push({ sl: pickOf(SURF, a[0], "dry"), sr: pickOf(SURF, a[1], "dry"), v0: clamp(v[2], 30, 130), abs: !!v[3], l1: clamp(v[4], 0.05, 0.35), gma: !!v[5], drv: !!v[6], s: clamp(v[7], 0, 2000), mfdd: clamp(v[8], 0, 15), eps: clamp(v[9], 0, 2), psi: clamp(v[10], 0, 360), y: clamp(v[11], -100, 100), steer: clamp(v[12], 0, 100), f: clamp(v[13], 0, 100) }); }
      // удирдагчийн сорилын төлвийг үргэлжлүүлнэ: шинэ сорил (t ухарсан / дууссанаас эхэлсэн) үед л resetRun
      const st = s.st && typeof s.st === "object" ? s.st : null;
      if (st) { const t = num(st.t, 0, 61, 0); if (!S || t + 0.05 < S.t || (S.done && !st.done)) resetRun(); stLoad(st); bdK = ""; }
      const r1 = !!s.run && !!S && !S.done; if (r1 !== run) { run = r1; X.act("go", { n: run ? "Түр зогсоох" : S && S.t > 0 && !S.done ? "Үргэлжлүүлэх" : "Тоормослох", icon: run ? "pause" : "play" }); }
      if (runs.length) verdict();
    },
    dispose() { rtex.dispose(); rmat.dispose(); road.geometry.dispose(); cwG.dispose(); tg.dispose(); teeth.dispose?.(); calM.dispose(); solM.forEach((m) => m.dispose()); cb.material.dispose?.(); cab.material.dispose?.(); },
  };
  return I;
};

/* ======================= airbag — SRS электроник: асаах шийдвэр (ΔV, safing, 127 мм − 30 мс), асаагуурын хэлхээ, DTC ======================= */
// Мөргөлтийн импульс — хагас синусын бүрэлдэхүүнүүд [A g, t₀ мс, T мс] (жишиг хурдад), u — урд бүсийн мэдрэгч; сургалтын хэлбэр (бодит сорилын бичлэг биш)
const SCN = {
  wall: { n: "Хатуу хана (бүтэн урд)", v: 56, c: [[16, 0, 20], [36, 13, 62]], u: [[45, 0, 8]], crash: true },
  pole: { n: "Шон (төвд, зөөлөн эхлэлтэй)", v: 32, c: [[9, 0, 26], [26, 18, 48]], u: [[40, 0, 10]], crash: true },
  odb: { n: "Хэв гажих саад, 40 % давхцал (ODB)", v: 64, c: [[10, 0, 30], [22, 18, 90]], u: [[20, 0, 12]], crash: true },
  hole: { n: "Нүх / хашлага мөргөх (асаахгүй)", v: 0, c: [[18, 0, 6], [-6, 6, 8]], u: [[10, 0, 5]] },
  slam: { n: "Хаалга хаах, алх цохих (асаахгүй)", v: 0, c: [[80, 0, 1.2]], u: [], ring: 30 },
};
const ALG = { dvt: "ΔV(t) хилийн муруй: ΔV ≥ V₀ + k·t", dvc: "ΔV тогтмол босго: ΔV ≥ V₀", peak: "Хурдатгалын оргил: a_f ≥ a_th" };
const SFLT = { rand: "Санамсаргүй (нууц)", none: "Гэмтэлгүй", open: "Спираль кабель тасарсан", hiR: "Холбогчийн исэлдэлт (+3.5 Ом)", loR: "Богино холбогч хаагдсан хэвээр", sg: "Утас их биед шүргэсэн (масс)", mod: "Дэрний асаагуур дотроо тасарсан" };
const SPART = { clock: "Спираль кабель", conn: "Холбогч (CPA түгжээ)", wire: "Утасны багц", mod: "Дэрний модуль" };
const SMETH = { scan: "Сканнер: SRS блокийн хэлхээний R ба DTC", sim: "Дэрийг салгаж 2.2 Ом дуураймал залгаад уншуулах", clk: "Спираль кабелийг тусад нь омметрээр (хоёр үзүүрээр)", ohm: "Дэрний модулийг омметрээр шууд хэмжих" };
const MATRIX = [["wall", 56, "must"], ["wall", 40, "must"], ["wall", 25, "must"], ["wall", 20, "grey"], ["wall", 14, "no"], ["pole", 32, "must"], ["odb", 64, "must"], ["hole", 0, "no"], ["slam", 0, "no"]];
const AN = 1501, ADT = 1e-4; // 0…150 мс, 10 кГц

M.airbag = (X) => {
  const P = X.p; let seed = newSeed();
  const A = { raw: new Float32Array(AN), f: new Float32Array(AN), dv: new Float32Array(AN), du: new Float32Array(AN), sw: new Float32Array(AN), xo: new Float32Array(AN) };
  const cfg = () => ({ sc: pickOf(SCN, P.sc, "wall"), v: num(P.v, 8, 70, 56), alg: pickOf(ALG, P.alg, "dvt"), V0: num(P.V0, 1, 15, 3.5), k: num(P.k, 0, 0.6, 0.2), ath: num(P.ath, 5, 60, 20), vs: num(P.vs, 0.5, 8, 3), safe: !!P.safe, up: !!P.up, cfc: !!P.cfc, lo: num(P.lo, 30, 80, 45), sm: num(P.sm, 0.01, 0.2, 0.04) });
  // импульс үүсгэх → шүүх → интеграл; xo — бүсгүй зорчигчийн машинтай харьцангуй шилжилт ∬a dt²
  function build(sc, v, c, out) {
    const s = SCN[sc], f0 = s.v ? v / s.v : 1, r = rng((seed ^ (sc.length * 977) ^ Math.round(v * 13)) >>> 0), fq = [250 + 300 * r(), 520 + 300 * r(), 900 + 200 * r()], am = [1.5 + 2 * r(), 1 + 1.5 * r(), 0.8 * r()], ph = [r() * TAU, r() * TAU, r() * TAU];
    const fc = 100, w = Math.tan(Math.PI * fc * ADT), q = Math.SQRT2, nn = 1 / (1 + q * w + w * w), b0 = w * w * nn, b1 = 2 * b0, a1 = 2 * (w * w - 1) * nn, a2 = (1 - q * w + w * w) * nn;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, dv = 0, du = 0, vr = 0, xo = 0; const W = Math.round(0.02 / ADT);
    for (let i = 0; i < AN; i++) {
      const tm = i * ADT * 1000; let a = 0, u = 0;
      for (const [Ag, t0, T] of s.c) if (tm >= t0 && tm <= t0 + T) a += Ag * Math.sin(Math.PI * (tm - t0) / T);
      for (const [Ag, t0, T] of s.u) if (tm >= t0 && tm <= t0 + T) u += Ag * Math.sin(Math.PI * (tm - t0) / T);
      const act = s.v ? f0 : 1, env = s.crash ? clamp(tm / 3, 0, 1) * (tm < (s.c[s.c.length - 1][1] + s.c[s.c.length - 1][2]) ? 1 : 0.2) : Math.exp(-tm / 6);
      let vib = 0; for (let k = 0; k < 3; k++) vib += am[k] * Math.sin(TAU * fq[k] * tm / 1000 + ph[k]); vib = vib * env * (s.crash ? act : 1) + (r() - 0.5) * 0.6;
      if (s.ring) vib += s.ring * Math.exp(-tm / 1.5) * Math.sin(TAU * 1.5 * tm);
      const ar = (a * act + vib) * GV; out.raw[i] = ar;
      const y = b0 * ar + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = ar; y2 = y1; y1 = y; const af = c.cfc ? y : ar; out.f[i] = af;
      dv += af * ADT; out.dv[i] = dv * 3.6; du += u * act * GV * ADT; out.du[i] = du * 3.6;
      out.sw[i] = (i ? out.sw[i - 1] : 0) + af * ADT * 3.6 - (i >= W ? out.f[i - W] * ADT * 3.6 : 0);
      vr += (a * act) * GV * ADT; xo += vr * ADT; out.xo[i] = xo * 1000;
    }
  }
  // шийдвэр: үндсэн алгоритм ∧ safing (түгжинэ) ∧ t ≤ хоригийн хугацаа
  function decide(c, ar) {
    let ts = null, tu = false, tf = null, t127 = null;
    for (let i = 0; i < AN; i++) {
      const tm = i * ADT * 1000; if (t127 == null && ar.xo[i] >= 127) t127 = tm;
      if (ts == null && ar.sw[i] >= c.vs) ts = tm; if (c.up && tm <= 20 && ar.du[i] >= 3) tu = true;
      if (tf != null) continue; const sens = tu && c.alg === "dvt";
      const hit = c.alg === "peak" ? ar.f[i] >= c.ath * GV : c.alg === "dvc" ? ar.dv[i] >= c.V0 * (tu ? 0.5 : 1) : ar.dv[i] >= (sens ? 0.5 * c.V0 + 0.6 * c.k * tm : c.V0 + c.k * tm);
      if (hit && (!c.safe || ts != null) && tm <= c.lo) tf = tm;
    }
    return { tf, ts, tu, t127, ttf: t127 != null ? t127 - 30 : null };
  }
  const klass = (sc, v) => !SCN[sc].crash ? "no" : v >= 25 ? "must" : v <= 16 ? "no" : "grey";
  const outcome = (cls, d) => { if (cls === "no") return d.tf == null ? ["ok", "Асаагаагүй — зөв"] : ["bad", "Буруу асалт (inadvertent)"];
    if (d.tf == null) return cls === "grey" ? ["ok", "Асаагаагүй (саарал бүс — зөвшөөрнө)"] : ["bad", "Асаах ёстой байтал асаагаагүй"];
    if (d.ttf == null || d.tf <= d.ttf + 2) return ["ok", "Цагтаа асав"]; return cls === "grey" ? ["bad", "Хожуу асав (саарал бүс — аюултай)"] : d.tf <= d.ttf + 10 ? ["late", "Хожуу асав (≤ 10 мс)"] : ["bad", "Хэт хожуу асав"]; };
  // асаагуурын хэлхээ
  const L = { fault: "none", dtc: [], hist: [], repl: 0, viol: 0, lampT: 0, R: 2.75, ok: true, sq: 2.2 };
  function pickFault() { const k = pickOf(SFLT, P.flt, "rand"); if (k !== "rand") return k; const r = rng(seed ^ 0x51)(); return ["none", "open", "hiR", "loR", "sg", "mod"][Math.min(5, Math.floor(r * 6))]; }
  function loop(withSim) { const f = L.fault, sq = withSim ? 2.2 : f === "mod" ? Infinity : L.sq, clk = f === "open" ? Infinity : 0.25, con = f === "hiR" ? 3.6 : 0.1; if (f === "loR" && !withSim) return 0.3; return sq + clk + con + 0.15; }
  function monitor() { const R = loop(false); L.R = R; const d = []; if (L.fault === "sg") d.push(["B0001-11", "Жолоочийн урд дэр, 1-р шат — масс руу богино"]); else if (!Number.isFinite(R) || R > 20) d.push(["B0001-13", "Жолоочийн урд дэр, 1-р шат — хэлхээ тасарсан"]); else if (R > 4.0) d.push(["B0001-1B", "Хэлхээний R босгоос их"]); else if (R < 1.5) d.push(["B0001-1A", "Хэлхээний R босгоос бага"]);
    L.dtc = d; L.ok = !d.length; for (const x of d) if (!L.hist.includes(x[0])) L.hist.push(x[0]); }

  /* ---- 3D: бүхээгийн зүсэлт (1 дм = 15 см), жолооны хүрд, дэр, зорчигч, SRS блок, спираль кабель, дэлгэц ---- */
  const KS = 1 / 1.5, ig = new T.Group(); X.add(ig, 0, 0, 0.2);
  const dash = X.rbox(1.7, 3.7, 4.6, 0.12, "#1f2937", { r: 0.7 }); dash.position.set(-6.9, 0, 0); ig.add(dash); X.tag(dash, "Хуйвалдааны самбар (зүсэлт)");
  const floor = X.box(7.4, 0.08, 4.6, "#334155"); floor.position.set(-3.9, 0, 0); ig.add(floor);
  const col = X.tube([[-6.2, 3.0, 0], [-5.6, 3.5, 0], [-5.05, 3.9, 0]], 0.13, "#374151"); ig.add(col);
  const swG = new T.Group(); swG.position.set(-4.95, 4.0, 0); swG.rotation.z = -0.45; ig.add(swG);
  const rimG = new T.TorusGeometry(1.27, 0.11, 10, 40); rimG.rotateY(Math.PI / 2); const rimM = new T.Mesh(rimG, X.mat("#18181b", { r: 0.7 })); swG.add(rimM);
  const hub = cylA(X, 0.55, 0.32, X.mat("#27272a", { r: 0.6 }), "x", 28); swG.add(hub); X.tag(hub, "Жолооны хүрдний дэрний модуль (асаагуур ≈ 2.2 Ом + хийн генератор)");
  for (let i = 0; i < 3; i++) { const sp = boxC(X, 0.08, 1.2, 0.16, X.mat("#3f3f46")); sp.position.set(0, -0.6 * Math.cos(i * TAU / 3 + Math.PI), 0.6 * Math.sin(i * TAU / 3 + Math.PI)); sp.rotation.x = -(i * TAU / 3 + Math.PI); swG.add(sp); }
  // спираль кабель (хавтгай Архимедийн мушгиа)
  const cp = []; for (let k = 0; k <= 400; k++) { const a = k / 400 * TAU * 5, rr = 0.25 + 0.035 * a / TAU * 1.0; cp.push(-0.25, rr * Math.cos(a), rr * Math.sin(a)); }
  const clkG = new T.BufferGeometry(); clkG.setAttribute("position", new T.Float32BufferAttribute(cp, 3)); const clkM = new T.LineBasicMaterial({ color: X.col("#f59e0b") }); const clk = new T.Line(clkG, clkM); swG.add(clk);
  const clkHit = cylA(X, 0.5, 0.1, own(X, "#f59e0b", { op: 0.15 }), "x", 24); clkHit.position.x = -0.25; swG.add(clkHit); X.tag(clkHit, "Спираль кабель (clockspring): хүрд эргэхэд асаагуурын хэлхээг тасралтгүй дамжуулна, ≈ 0.25 Ом");
  // дэр (хөөлт: scale + vertex шилжилт)
  const bagG = new T.SphereGeometry(1, 28, 18), bagM = new T.MeshStandardMaterial({ color: X.col("#f8fafc"), roughness: 0.7, transparent: true, opacity: 0.88 }), bag = new T.Mesh(bagG, bagM); bag.position.set(-4.75, 4.15, 0.2); bag.scale.setScalar(0.001); ig.add(bag); X.tag(bag, "Дэр ≈ 60 л: хийн генератор асаахаас ≈ 30 мс-т дүүрнэ");
  // зорчигч (Hybrid III-ийн хялбар дүрс — механик загвар биш, зөвхөн ∬a dt² шилжилтийг харуулна)
  const occ = new T.Group(); occ.position.set(-2.1, 0, 0.2); ig.add(occ);
  const seat = X.rbox(1.6, 0.5, 1.6, 0.1, "#475569"); seat.position.set(0.2, 1.4, 0); ig.add(seat); seat.position.x = -1.9; const sb = X.rbox(0.4, 2.6, 1.6, 0.1, "#475569"); sb.position.set(-1.0, 1.8, 0.2); sb.rotation.z = 0.2; ig.add(sb);
  const torso = X.rbox(0.9, 2.0, 1.2, 0.3, "#fbbf24", { r: 0.6 }); torso.position.set(0, 1.95, 0); torso.rotation.z = 0.12; occ.add(torso);
  const head = X.sphere(0.48, "#fbbf24"); head.position.set(-0.2, 4.45, 0); occ.add(head); X.tag(torso, "Бүсгүй зорчигчийн харьцангуй шилжилт x(t) = ∬a(t)dt² (127 мм дүрмийн утга)");
  const ghostM = new T.MeshBasicMaterial({ color: X.col("#ef4444"), transparent: true, opacity: 0.18, depthWrite: false }), ghost = new T.Mesh(new T.SphereGeometry(0.48, 16, 12), ghostM); ghost.position.set(-2.3 - 1.27 * KS, 4.45, 0.2); ig.add(ghost);
  X.tag(ghost, "127 мм шилжилтийн байрлал (5 инч): дэр энэ мөчөөс 30 мс-ийн өмнө асах ёстой");
  const pret = X.cyl(0.18, 0.18, 0.6, own(X, "#64748b", { e: "#f97316", ei: 0 })); pret.position.set(-1.2, 0.7, 1.3); ig.add(pret); X.tag(pret, "Бүс чангалагч (пиротехник, тусдаа асаагуурын хэлхээ)");
  // SRS блок (зүсэлт): ПХБ, акселерометр, safing, нөөц конденсатор, МК
  const ecu = new T.Group(); X.add(ecu, -3.2, 0, 2.6); ecu.add(X.rbox(1.8, 0.35, 1.3, 0.05, own(X, "#94a3b8", { op: 0.35, m: 0.5 })));
  const pcb = X.box(1.6, 0.04, 1.1, "#166534"); pcb.position.y = 0.08; ecu.add(pcb);
  const accC = X.box(0.25, 0.08, 0.25, "#111827"); accC.position.set(-0.45, 0.12, -0.2); ecu.add(accC); X.tag(accC, "Үндсэн акселерометр (MEMS, ±50…100 g, 10 кГц түүвэр)");
  const safM = own(X, "#1e3a8a", { e: "#22c55e", ei: 0 }), safC = X.box(0.22, 0.08, 0.22, safM); safC.position.set(-0.45, 0.12, 0.25); ecu.add(safC); X.tag(safC, "Safing мэдрэгч (бие даасан): гулсах 20 мс цонхны ΔV ≥ V_s үед түгжинэ");
  const cap = X.cyl(0.14, 0.14, 0.32, "#0ea5e9"); cap.position.set(0.35, 0.12, -0.25); ecu.add(cap); X.tag(cap, "Энерги нөөцлөх конденсатор (≈ 25 В): тэжээл тасарсны дараа ч асаах чадвартай — АКБ салгаад ≥ 1 мин хүлээнэ");
  const mcu = X.box(0.35, 0.06, 0.35, "#0f172a"); mcu.position.set(0.3, 0.12, 0.25); ecu.add(mcu); X.tag(mcu, "Микроконтроллер: алгоритм, DTC, асаах драйвер (тогтмол гүйдлийн, хоёр шатлалт)");
  X.tag(ecu.children[0], "SRS блок (тунель дээр, хүндийн төвд ойр)");
  const upf = X.box(0.4, 0.3, 0.3, "#7c2d12"); X.add(upf, -7.3, 1.4, 2.2); X.tag(upf, "Урд бүсийн мэдрэгч (upfront, радиаторын хүрээ): зөөлөн мөргөлтийг эрт илрүүлнэ");
  X.g.add(X.tube([[-3.2, 0.3, 2.0], [-4.2, 0.5, 1.2], [-5.6, 2.6, 0.5], [-5.2, 3.8, 0.2]], 0.035, "#facc15"));
  X.g.add(X.tube([[-3.9, 0.2, 2.5], [-5.5, 0.4, 2.6], [-7.1, 1.4, 2.3]], 0.03, "#facc15"));
  // хөтөлбөрийн самбар (SRS гэрэл) ба сканнер
  const lampM = own(X, "#450a0a", { e: "#ef4444", ei: 0 }), lamp = X.box(0.5, 0.32, 0.04, lampM); X.add(lamp, -6.3, 3.0, 2.53); X.tag(lamp, "SRS анхааруулах гэрэл: асаахад 6 с шалгаад, гэмтэлгүй бол унтарна");
  const scan = new T.Group(); X.add(scan, 5.8, 0, 2.4); scan.rotation.x = -0.35; scan.add(X.rbox(2.2, 1.6, 0.3, 0.1, "#1f2937", { r: 0.5 }));
  const sscr = X.screen(1.9, 1.25, { px: 512, bg: "#0b1220" }); sscr.mesh.position.set(0, 0.85, 0.16); scan.add(sscr.mesh); X.tag(scan.children[0], "Оношилгооны сканнер: SRS блокийн DTC, хэлхээний R, төлөв");
  // 7.2 × 4.0 дм → 1024 × 569 px: 3 график + 6 мөр тайлбар бүгд канваст багтана (самбар x 0.1…7.3, z −2.6 — бусад объектоос ард)
  const bd = board(X, 7.2, 4.0, { y: 1.1, px: 1024 }); X.add(bd.g, 3.7, 0, -2.6); X.tag(bd.scr.mesh, "Мөргөлтийн импульс: a(t), ΔV ба босгын муруй, safing, зорчигчийн шилжилт, TTF");
  const lbT = X.label("", [-3.6, 6.3, 0.2], { cls: "big" });

  /* ---- төлөв, дүрслэл ---- */
  let D = null, C = null, play = false, tc = 0, runs = [], bdK = "", scK = "", matRes = null;
  function recompute() { C = cfg(); build(C.sc, C.v, C, A); D = decide(C, A); D.cls = klass(C.sc, C.v); D.out = outcome(D.cls, D); D.dep = D.tf != null && L.ok; }
  function drawBoard() {
    const key = `${C.sc}|${C.v}|${C.alg}|${C.V0}|${C.k}|${C.ath}|${C.vs}|${C.safe}|${C.up}|${C.cfc}|${C.lo}|${Math.round(tc * 10)}`; if (key === bdK) return; bdK = key;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      const tS = `t = ${nf(tc, 1)} мс`; c.font = F(20, 800); const tW = c.measureText(tS).width;
      fitTxt(c, `${SCN[C.sc].n}${SCN[C.sc].crash ? ", " + C.v + " км/ц" : ""} · ΔV нийт ≈ ${nf(A.dv[AN - 1], 1)} км/ц · ${ALG[C.alg].split(":")[0]}`, 14, 22, W - 14 - tW - 24 - 14, { px: 21, w: 800, c: "#e2e8f0" });
      const gt = 36, gh = Math.round((H - gt - 12) * 0.52), g3 = gt + gh + 6, g3h = H - g3 - 6; // дээд 2 график, доод зүүн график, доод баруун тайлбар — H-аас хамаарна
      const ra = [], fa = [], dv = [], th = [], sw = [], xo = []; for (let i = 0; i < AN; i += 5) { const t = i * ADT * 1000; ra.push([t, A.raw[i] / GV]); fa.push([t, A.f[i] / GV]); dv.push([t, A.dv[i]]); th.push([t, C.alg === "dvt" ? C.V0 + C.k * t : C.alg === "dvc" ? C.V0 : NaN]); sw.push([t, A.sw[i]]); xo.push([t, A.xo[i]]); }
      const vl = [{ x: tc, c: "#fde047" }]; if (D.ttf != null) vl.push({ x: D.ttf, c: "#22c55e" }); if (D.tf != null) vl.push({ x: D.tf, c: "#ef4444" });
      gplot(c, 4, gt, 510, gh, [{ pts: ra, c: "#64748b", w: 1 }, { pts: fa, c: "#38bdf8", w: 2.5 }], { xr: [0, 150], xl: "t, мс", yl: "a, g", fs: 16, bg: "#111827", grid: "#1f2937", fg: "#cbd5e1", lc: "#cbd5e1", lines: vl.concat(C.alg === "peak" ? [{ y: C.ath, c: "#f472b6" }] : []) });
      const ymax = Math.max(10, Math.ceil(A.dv[Math.min(AN - 1, 800)] / 10) * 10);
      gplot(c, 514, gt, 506, gh, [{ pts: dv, c: "#f8fafc", w: 2.5 }, { pts: th.filter((p) => Number.isFinite(p[1])), c: "#f472b6", w: 2, dash: [8, 5] }, { pts: sw, c: "#22c55e", w: 1.5 }], { xr: [0, 80], yr: [0, ymax], xl: "t, мс", yl: "ΔV, км/ц", fs: 16, bg: "#111827", grid: "#1f2937", fg: "#cbd5e1", lc: "#cbd5e1", lines: vl.concat([{ y: C.vs, c: "#16a34a" }]) });
      gplot(c, 4, g3, 510, g3h, [{ pts: xo, c: "#fbbf24", w: 2.5 }], { xr: [0, 150], yr: [0, 300], xl: "t, мс", yl: "x зорчигч, мм", fs: 16, bg: "#111827", grid: "#1f2937", fg: "#cbd5e1", lc: "#cbd5e1", lines: [{ y: 127, c: "#ef4444" }].concat(vl) });
      // тайлбар: баруун доод хэсэг (x 530…W−12), мөр бүрийг measureText-ээр хувааж, багтахгүй бол фонтыг 16 px хүртэл багасгана
      const o = D.out, oc = o[0] === "ok" ? "#86efac" : o[0] === "late" ? "#fcd34d" : "#fca5a5", tx0 = 530, tw = W - tx0 - 12, items = [];
      const ln = (s, col2) => items.push([s, col2 || "#e2e8f0"]);
      ln(`127 мм хүрэх: ${D.t127 != null ? nf(D.t127, 1) + " мс" : "хүрэхгүй"} → TTF = ${D.ttf != null ? nf(D.ttf, 1) + " мс" : "—"}`, "#86efac");
      ln(`Safing түгжсэн: ${D.ts != null ? nf(D.ts, 1) + " мс" : "үгүй"}${C.safe ? "" : " (унтраалттай)"}`); ln(`Урд бүсийн мэдрэгч: ${C.up ? (D.tu ? "илрүүлсэн (мэдрэмтгий муруй)" : "илрүүлээгүй") : "байхгүй"}`);
      ln(`Асаах тушаал: ${D.tf != null ? nf(D.tf, 1) + " мс" : "гараагүй"}${D.tf != null && !L.ok ? " — хэлхээ гэмтэлтэй, дэр асаагүй!" : ""}`, D.tf != null && !L.ok ? "#fca5a5" : null);
      ln(`Ангилал: ${D.cls === "must" ? "асаах ёстой" : D.cls === "no" ? "асаахгүй байх ёстой" : "саарал бүс (16–25 км/ц)"}`); ln(o[1], oc);
      for (let px = 20; px >= 16; px--) { // бүх мөр (хуваасны дараа) доод хэсэгт багтах хамгийн том фонт
        const fnt = F(px, 700), lh = Math.round(px * 1.42), L2 = items.map(([s, cc]) => [wrapLines(c, s, tw, fnt), cc]), nL = L2.reduce((a, q) => a + q[0].length, 0);
        if (nL * lh + (items.length - 1) * 4 <= H - g3 - 18 || px === 16) { let y = g3 + 6 + lh / 2; for (const [ls, cc] of L2) { for (const l of ls) { if (y > H - 8) break; txt(c, l, tx0, y, { f: fnt, c: cc }); y += lh; } y += 4; } break; }
      }
      txt(c, tS, W - 14, 22, { f: F(20, 800), c: "#fde047", a: "right" });
    });
  }
  function drawScan() {
    const key = `${L.fault}|${L.dtc.map((d) => d[0]).join()}|${L.hist.join()}|${nf(L.R, 2)}|${L.lampOn ? 1 : 0}|${L.last || ""}`; if (key === scK) return; scK = key;
    sscr.set((c, W, H) => { c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, "SRS — оношилгоо", 14, 22, { f: F(24, 800), c: "#93c5fd" });
      fitTxt(c, `Хэлхээний R: ${Number.isFinite(L.R) ? nf(L.R, 2) + " Ом" : "∞ (тасархай)"} (хэвийн 1.5–4.0)`, 14, 60, W - 28, { px: 19, c: "#e2e8f0" });
      let y = 96; if (!L.dtc.length) { txt(c, "Идэвхтэй DTC алга", 14, y, { f: F(20, 800), c: "#86efac" }); y += 30; } else for (const d of L.dtc) { txt(c, d[0], 14, y, { f: FM(20), c: "#fca5a5" }); fitTxt(c, d[1], 14, y + 24, W - 28, { px: 16, w: 600, c: "#fecaca" }); y += 54; }
      // доод хэсэг: сүүлийн хэмжилт (≤ 2 мөр) ба түүх — measureText-ээр 512 px-ийн өргөнд хуваана
      const mw = W - 28, fnt = F(17, 700), la = L.last ? wrapLines(c, L.last, mw, fnt).slice(0, 2) : [], hi = wrapLines(c, "Түүх: " + (L.hist.length ? L.hist.join(", ") : "—"), mw, fnt).slice(0, 2);
      let yb = H - 18 - (la.length - 1) * 23; la.forEach((l, i) => txt(c, l, 14, yb + i * 23, { f: fnt, c: "#fde047" }));
      yb = (la.length ? yb - 32 : H - 18) - (hi.length - 1) * 23; hi.forEach((l, i) => txt(c, l, 14, Math.max(y + 4, yb + i * 23), { f: fnt, c: "#cbd5e1" })); });
  }
  function setChart() {
    const cv = P.cv || "dv"; X.plotClear();
    if (cv === "a") { X.chartCfg({ x: "t, мс", y: "a, g", type: "line", logy: false, xr: [0, 150], yr: null, lines: [], series: [{ n: "a (түүхий)", c: "#94a3b8" }, { n: "a_f (CFC 60 маягийн)", c: "#2563eb" }] }); const r = [], f = []; for (let i = 0; i < AN; i += 5) { r.push([+(i / 10).toFixed(1), +(A.raw[i] / GV).toFixed(2)]); f.push([+(i / 10).toFixed(1), +(A.f[i] / GV).toFixed(2)]); } X.plotSet(0, r); X.plotSet(1, f); }
    else if (cv === "dv") { X.chartCfg({ x: "t, мс", y: "ΔV, км/ц", type: "line", logy: false, xr: [0, 100], yr: null, lines: D.tf != null ? [{ x: D.tf, n: "асаалт", c: "#e11d48" }] : [], series: [{ n: "ΔV", c: "#0f172a" }, { n: "Босго", c: "#db2777" }, { n: "Safing (20 мс)", c: "#16a34a" }] });
      const a = [], b = [], s = []; for (let i = 0; i <= 1000; i += 5) { const t = i / 10; a.push([t, +A.dv[i].toFixed(2)]); if (C.alg !== "peak") b.push([t, +(C.alg === "dvt" ? C.V0 + C.k * t : C.V0).toFixed(2)]); s.push([t, +A.sw[i].toFixed(2)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, s); }
    else if (cv === "x") { X.chartCfg({ x: "t, мс", y: "x, мм", type: "line", logy: false, xr: [0, 150], yr: [0, 400], lines: [{ y: 127, n: "127 мм", c: "#e11d48" }], series: [{ n: "Зорчигчийн шилжилт", c: "#ca8a04" }] }); const a = []; for (let i = 0; i < AN; i += 10) a.push([i / 10, +A.xo[i].toFixed(1)]); X.plotSet(0, a); }
    else { X.chartCfg({ x: "Сценари", y: "t_асаах − TTF, мс", type: "line", logy: false, series: [], xr: null, yr: null, lines: [] }); if (matRes) X.bars(matRes.map((m) => [m.lab, m.d.tf != null && m.d.ttf != null ? +(m.d.tf - m.d.ttf).toFixed(1) : m.d.tf != null ? 50 : 0, m.o[0] === "ok" ? "#16a34a" : m.o[0] === "late" ? "#f59e0b" : "#dc2626"])); }
  }
  function runMatrix() {
    const c = cfg(), tmp = { raw: new Float32Array(AN), f: new Float32Array(AN), dv: new Float32Array(AN), du: new Float32Array(AN), sw: new Float32Array(AN), xo: new Float32Array(AN) }; matRes = [];
    for (const [sc, v, cls] of MATRIX) { build(sc, v, c, tmp); const d = decide(c, tmp), o = outcome(cls, d); matRes.push({ sc, v, cls, d, o, lab: `${sc === "wall" ? "Хана" : sc === "pole" ? "Шон" : sc === "odb" ? "ODB" : sc === "hole" ? "Нүх" : "Хаалга"}${v ? " " + v : ""}` });
      X.row([SCN[sc].n.split(" (")[0], v || "—", +nf(tmp.dv[AN - 1], 1), d.ttf != null ? +nf(d.ttf, 1) : "—", d.tf != null ? +nf(d.tf, 1) : "—", d.ts != null ? +nf(d.ts, 1) : "—", o[1], ALG[c.alg].split(":")[0]]); }
    const ok = matRes.filter((m) => m.o[0] === "ok").length, late = matRes.filter((m) => m.o[0] === "late").length, sc = Math.round((ok + 0.5 * late) / matRes.length * 100);
    X.result(`<b>Сценарийн матриц: ${ok}/${matRes.length} зөв${late ? `, ${late} хожуу` : ""} → ${sc} оноо.</b> Алгоритм: ${esc(ALG[c.alg])}${c.alg === "dvt" ? ` (V₀ = ${c.V0} км/ц, k = ${c.k} км/ц/мс)` : c.alg === "dvc" ? ` (V₀ = ${c.V0})` : ` (a_th = ${c.ath} g)`}, safing ${c.safe ? `V_s = ${c.vs} км/ц` : "унтраалттай"}, урд мэдрэгч ${c.up ? "тийм" : "үгүй"}, шүүлтүүр ${c.cfc ? "тийм" : "үгүй"}, хориг ${c.lo} мс.` +
      `<br>${matRes.filter((m) => m.o[0] !== "ok").map((m) => `${m.lab}: ${m.o[1]}`).join("; ") || "Бүх тохиолдол хангагдсан."} Тогтмол ΔV босго нь бага хурдны ханад буруу асдаг, оргил g нь богино цохилтод хууртдаг; зөөлөн мөргөлтийг (шон, ODB) цагт нь илрүүлэхэд урд бүсийн мэдрэгч хэрэгтэй.`);
    X.step(3); if (P.cv === "mat") setChart();
    return sc;
  }
  function diagMeasure() {
    const m = pickOf(SMETH, P.meth, "scan"), bat = !!P.bat;
    if (m === "ohm") { L.viol++; L.last = "ХОРИОТОЙ: омметрийн гүйдэл асаагуурыг асааж болзошгүй!"; X.note("Асаагуурыг (дэрний модулийг) омметрээр хэзээ ч хэмжихгүй — зөвхөн SRS блок эсвэл дуураймалаар!", true); X.row(["Хэмжилт", "—", "—", "—", "—", "—", "Аюулгүй ажиллагааны зөрчил", SMETH[m]]); drawScan(); return; }
    if ((m === "sim" || m === "clk") && !bat) { L.viol++; X.note("Модулийг салгахаас өмнө АКБ-ийн хасахыг салгаж ≥ 1 мин хүлээнэ (нөөц конденсатор)!", true); }
    let R, nt;
    if (m === "scan") { monitor(); R = L.R; nt = L.dtc.length ? L.dtc.map((d) => d[0]).join(", ") : "DTC алга"; }
    else if (m === "sim") { R = L.fault === "sg" ? 0 : loop(true); nt = "2.2 Ом дуураймалтай: " + (R > 1.5 && R < 4.0 ? "хэвийн → гэмтэл дэрний модульд" : "хэвийн бус → гэмтэл кабель/холбогчид"); if (L.fault === "loR") { R = loop(true); nt = "дуураймалтай хэвийн — холбогчийн богино холбогч модулийн талд хаагдсан"; } }
    else { R = L.fault === "open" ? Infinity : 0.25; nt = Number.isFinite(R) ? "спираль кабель хэвийн (≈ 0.25 Ом)" : "спираль кабель тасархай"; }
    L.last = `${SMETH[m].split(":")[0]}: ${Number.isFinite(R) ? nf(R, 2) + " Ом" : "∞"}`; X.row(["Хэмжилт", "—", "—", "—", "—", "—", nt, `${SMETH[m].split(":")[0]} → ${Number.isFinite(R) ? nf(R, 2) + " Ом" : "∞"}`]); X.step(4); drawScan();
  }
  function lampTick(d) { L.lampT += d; L.lampOn = L.lampT < 6 || !L.ok; lampM.emissiveIntensity = L.lampOn ? 2.2 : 0; }
  function resetAll() { L.fault = pickFault(); L.hist = []; L.repl = 0; L.viol = 0; L.lampT = 0; L.last = ""; L.sq = 2.1 + 0.3 * rng(seed ^ 0x99)(); monitor(); recompute(); tc = 0; play = false; X.act("go", { n: "Мөргөлт эхлүүлэх", icon: "play" }); bdK = ""; scK = ""; drawBoard(); drawScan(); setChart(); }

  const I = {
    title: "Airbag (SRS) электроник: мөргөлтийн дохио → ΔV, асаах шийдвэр, safing, 127 мм − 30 мс дүрэм, асаагуурын хэлхээ ба DTC",
    goal: "SRS блокийн акселерометрийн дохиог (10 кГц, шүүлтүүртэй) <b>ΔV</b> болгон интегралчилж, асаах алгоритмын <b>босго</b>, <b>safing</b>, <b>урд бүсийн мэдрэгч</b>, хожуу асаалтын хоригийг тохируулан хана, шон, ODB мөргөлтөд <b>цагтаа (TTF = t₁₂₇ − 30 мс)</b> асааж, нүх, хаалга хаах зэрэг <b>буруу асалтаас</b> сэргийлэх; сценарийн матрицаар алгоритмаа үнэлэх; <b>асаагуурын хэлхээ</b>-ний эсэргүүцлийг аюулгүй аргаар хэмжиж, DTC-ээр гэмтлийг олж засах.",
    kit: ["SRS блок: MEMS акселерометр, бие даасан safing мэдрэгч, микроконтроллер, энерги нөөцлөх конденсатор", "Урд бүсийн (upfront) мэдрэгч", "Жолооны хүрдний дэрний модуль, спираль кабель (clockspring), бүс чангалагч", "Оношилгооны сканнер (SRS DTC), 2.2 Ом асаагуурын дуураймал", "Мөргөлтийн импульсийн өгөгдөл (сургалтын хэлбэр)"],
    theory: "<p><b>Дохио:</b> a(t) → 10 кГц түүвэр → 100 Гц-ийн 2-р эрэмбийн Баттервортын бага давтамжийн шүүлтүүр (SAE J211 CFC 60-ийн зурвасын зарчим, бодит хугацааны) → ΔV(t) = ∫a<sub>f</sub>dt. Бүсгүй зорчигчийн машинтай харьцангуй шилжилт x(t) = ∬a dt².</p>" +
      "<p><b>127 мм − 30 мс дүрэм:</b> дэр бүрэн дүүрэхэд ≈ 30 мс шаардлагатай тул зорчигч 127 мм (5 инч) урагшлахаас 30 мс-ийн өмнө асаах ёстой: TTF = t<sub>127</sub> − 30 мс. Хожуу асаалт (зорчигч дэрэнд ойртсон үед) гэмтээх тул <b>хориг</b>-ийн хугацаанаас хойш асаахгүй.</p>" +
      "<p><b>Алгоритм:</b> (1) ΔV(t) ≥ V₀ + k·t — эрт үед бага босго, цаг өнгөрөх тусам өсөх «хурдны хилийн муруй»; урд бүсийн мэдрэгч эхний 20 мс-т ΔV<sub>урд</sub> ≥ 3 км/ц бол мэдрэмтгий муруй (0.5V₀ + 0.6k·t). (2) Тогтмол ΔV босго — бага хурдны мөргөлтөд буруу асдаг. (3) Оргил g — богино цохилтод хууртдаг. <b>Safing:</b> бие даасан мэдрэгчийн 20 мс цонхны ΔV ≥ V<sub>s</sub> үед түгжинэ; асаалт = үндсэн ∧ safing (нэг цэгийн гэмтлээс хамгаална). Асаахгүй муж ≤ 16 км/ц, асаах ≥ 25 км/ц (хатуу хана, сургалтын); бүх импульс, босго — сургалтын утга.</p>" +
      "<p><b>Асаагуурын хэлхээ:</b> асаагуур ≈ 2–3 Ом (энд 2.1–2.4) + спираль кабель ≈ 0.25 + холбогч, утас; SRS блок оношилгооны бага гүйдлээр (асаахгүй гүйдлээс хамаагүй бага) байнга хэмжинэ: &lt; 1.5 Ом → B0001-1A, &gt; 4.0 → B0001-1B, тасархай → B0001-13, масс руу → B0001-11 (SAE J2012-ийн бүтэц; ангилал — сургалтын). Холбогчийн <b>богино холбогч</b> салгасан үед асаагуурын хоёр үзүүрийг холбож статик цэнэгээс хамгаална; CPA түгжээ бүрэн хаагдаагүй бол хэлхээ «богино» харагдана.</p>",
    safety: "SRS-тэй ажиллахын өмнө гал асаалтыг унтрааж, АКБ-ийн хасахыг салгаад нөөц конденсатор цэнэгээ алдтал ≥ 1 мин (үйлдвэрийн заавраар 1–10 мин) хүлээнэ. Асаагуур, дэрний модулийг омметр, туршилтын гэрлээр ХЭЗЭЭ Ч хэмжихгүй — зөвхөн SRS блок эсвэл дуураймалаар. Асаагаагүй дэрний модулийг нүүрийг нь дээш харуулж, биеэс холдуулан зөөнө; халаах, цохихгүй. Асаагдсан модулийг үйлдвэрийн зааврын дагуу устгана.",
    steps: ["Хана 56 км/ц-ээр импульс, ΔV, зорчигчийн шилжилт, TTF-тэй танилцана", "Алгоритм, V₀, k, safing-ийг тохируулж нэг сценарийг (удаашруулж) тоглуулна", "Бага хурдны хана, нүх, хаалга хаахад буруу асалт гарахгүйг шалгана", "«Сценарийн матриц»-аар алгоритмаа бүрэн үнэлнэ", "Асаагуурын хэлхээг аюулгүй аргаар хэмжиж, DTC-ийн шалтгааныг засаж арилгана"],
    params: [
      { k: "sc", n: "Сценари", opts: Object.entries(SCN).map(([k, v]) => [k, v.n]), v: "wall" },
      { k: "v", n: "Мөргөлтийн хурд (мөргөлтийн сценарид)", u: "км/ц", min: 8, max: 70, step: 1, v: 56 },
      { k: "alg", n: "Асаах алгоритм", opts: Object.entries(ALG), v: "dvt" },
      { k: "V0", n: "ΔV босго V₀", u: "км/ц", min: 1, max: 15, step: 0.5, v: 3.5 },
      { k: "k", n: "Муруйн налуу k", u: "км/ц/мс", min: 0, max: 0.6, step: 0.01, v: 0.2 },
      { k: "ath", n: "Оргил g босго (3-р алгоритм)", u: "g", min: 5, max: 60, step: 1, v: 20 },
      { k: "safe", n: "Safing мэдрэгч (AND)", bool: true, v: true },
      { k: "vs", n: "Safing босго V_s (20 мс цонх)", u: "км/ц", min: 0.5, max: 8, step: 0.5, v: 3 },
      { k: "up", n: "Урд бүсийн мэдрэгч", bool: true, v: true },
      { k: "cfc", n: "Шүүлтүүр (CFC 60 маягийн, 100 Гц)", bool: true, v: true },
      { k: "lo", n: "Хожуу асаалтын хориг", u: "мс", min: 30, max: 80, step: 1, v: 45 },
      { k: "sm", n: "Удаашруулалт", u: "×", min: 0.01, max: 0.2, step: 0.01, v: 0.04 },
      { k: "flt", n: "Хэлхээний гэмтэл", opts: Object.entries(SFLT), v: "rand" },
      { k: "bat", n: "АКБ салгаж ≥ 1 мин хүлээсэн", bool: true, v: false },
      { k: "meth", n: "Хэмжих арга", opts: Object.entries(SMETH), v: "scan" },
      { k: "part", n: "Солих эд анги", opts: Object.entries(SPART), v: "clock" },
      { k: "cv", n: "График", opts: [["dv", "ΔV ба босго"], ["a", "Хурдатгал (түүхий / шүүсэн)"], ["x", "Зорчигчийн шилжилт"], ["mat", "Матриц: t_асаах − TTF"]], v: "dv" },
    ],
    actions: [{ k: "go", n: "Мөргөлт эхлүүлэх", pri: true, icon: "play" }, { k: "mat", n: "Сценарийн матриц", icon: "board" }, { k: "rec", n: "Үр дүн бүртгэх", icon: "rec" }, { k: "meas", n: "Хэлхээ хэмжих", icon: "eye" }, { k: "fix", n: "Эд анги солих", icon: "reset" }, { k: "clr", n: "DTC арилгах", icon: "check" }],
    chart: { x: "t, мс", y: "ΔV, км/ц", type: "line", series: [{ n: "ΔV" }] },
    cols: ["Сценари", "v, км/ц", "ΔV нийт", "TTF, мс", "Асаалт, мс", "Safing, мс", "Үр дүн", "Алгоритм / арга"],
    view: { pos: [-0.2, 7.6, 15.6], target: [-0.2, 2.2, -0.4] },
    reset() { seed = newSeed(); resetAll(); X.result(null); },
    onParam(k) {
      if (k === "flt") { seed = newSeed(); L.fault = pickFault(); L.lampT = 0; monitor(); }
      if (["meth", "part", "bat", "sm"].includes(k)) return;
      recompute(); tc = 0; play = false; X.act("go", { n: "Мөргөлт эхлүүлэх", icon: "play" }); bdK = ""; drawBoard(); drawScan(); setChart(); if (k === "alg" || k === "V0" || k === "k") X.step(1);
    },
    onAction(k) {
      if (k === "go") { if (tc >= 150) tc = 0; play = !play; X.act("go", { n: play ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: play ? "pause" : "play" }); X.step(0); }
      else if (k === "mat") runMatrix();
      else if (k === "rec") { const c = C, d = D; runs.push([c.sc, c.v, d.out[0]]); X.row([SCN[c.sc].n.split(" (")[0], SCN[c.sc].crash ? c.v : "—", +nf(A.dv[AN - 1], 1), d.ttf != null ? +nf(d.ttf, 1) : "—", d.tf != null ? +nf(d.tf, 1) : "—", d.ts != null ? +nf(d.ts, 1) : "—", d.out[1] + (d.tf != null && !L.ok ? " (хэлхээ гэмтэлтэй!)" : ""), ALG[c.alg].split(":")[0]]); if (!SCN[c.sc].crash || c.v < 20) X.step(2); }
      else if (k === "meas") diagMeasure();
      else if (k === "fix") { const p = pickOf(SPART, P.part, "clock"), need = { open: "clock", hiR: "conn", loR: "conn", sg: "wire", mod: "mod" }[L.fault];
        if (!P.bat) { L.viol++; X.note("Эд анги солихоос өмнө АКБ салгаж ≥ 1 мин хүлээнэ!", true); }
        L.repl++; if (need && p === need) { L.fault = "none"; X.note(`${SPART[p]} солигдлоо — хэлхээ сэргэв`); } else X.note(need ? `${SPART[p]} солисон ч гэмтэл арилсангүй (илүү зардал)` : "Гэмтэл байхгүй байсан", true); monitor(); recompute(); drawScan(); drawBoard(); }
      else if (k === "clr") { monitor(); L.lampT = 0; if (L.ok) { X.note("DTC арилгагдлаа — SRS гэрэл 6 с шалгаад унтарна"); L.last = "Идэвхтэй DTC алга"; X.step(4);
          X.result(`<b>SRS засвар:</b> солисон эд анги ${L.repl}, аюулгүй ажиллагааны зөрчил ${L.viol}. Түүхэн DTC: ${L.hist.join(", ") || "—"}. Хэлхээний R = ${nf(L.R, 2)} Ом (1.5–4.0 муж) — дэр асах чадвартай.`); }
        else { X.note("Гэмтэл идэвхтэй хэвээр — DTC дахин бүртгэгдэв", true); L.last = "DTC дахин бүртгэгдэв"; } drawScan(); }
    },
    tick(dt) {
      const d = clamp(dt, 0, 0.05); lampTick(d); if (!D) return;
      if (play) { tc = Math.min(150, tc + d * 1000 * C.sm); if (tc >= 150) { play = false; X.act("go", { n: "Дахин тоглуулах", icon: "play" }); } }
      const i = Math.min(AN - 1, Math.round(tc / 0.1)), xo = Math.min(A.xo[i], 400);
      occ.position.x = -2.1 - xo / 100 * KS; occ.rotation.z = clamp(xo / 1000, 0, 0.35);
      const fire = D.dep && D.tf != null && tc >= D.tf + 2, fu = fire ? clamp((tc - D.tf - 2) / 30, 0, 1) : 0, vent = fire ? clamp((tc - D.tf - 60) / 60, 0, 0.5) : 0, sc = fu * (1 - vent);
      bag.scale.set(Math.max(0.001, 0.55 * sc + 0.001), Math.max(0.001, 1.25 * sc), Math.max(0.001, 1.25 * sc)); bag.position.x = -4.75 + 0.5 * sc;
      safM.emissiveIntensity = D.ts != null && tc >= D.ts ? 1.8 : 0; pret.material.emissiveIntensity = fire ? 1.5 : 0;
      const shake = tc > 0 && tc < 120 && SCN[C.sc].crash ? Math.sin(tc * 2.1) * 0.02 * Math.min(1, A.raw[i] / (30 * GV)) : 0; ig.position.x = shake;
      if (I._g(d)) { drawBoard(); drawScan(); setL(lbT, `t = ${nf(tc, 1)} мс · x = ${nf(A.xo[i], 0)} мм${fire ? " · дэр " + nf(fu * 100, 0) + " %" : ""}`); }
    },
    _g: gate(10),
    read() { if (!D) return []; const i = Math.min(AN - 1, Math.round(tc / 0.1)); return [["t", nf(tc, 1), "мс"], ["a_f", nf(A.f[i] / GV, 1), "g"], ["ΔV(t)", nf(A.dv[i], 2), "км/ц"], ["x зорчигч", nf(A.xo[i], 0), "мм"], ["TTF", D.ttf != null ? nf(D.ttf, 1) : "—", "мс"], ["Асаах t", D.tf != null ? nf(D.tf, 1) : "—", "мс"], ["Safing", D.ts != null ? nf(D.ts, 1) + " мс" : "нээлттэй"], ["Хэлхээний R", Number.isFinite(L.R) ? nf(L.R, 2) : "∞", "Ом"], ["SRS гэрэл", L.lampOn ? "асаалттай" : "унтарсан"]]; },
    busy: () => play,
    snap: () => ({ seed, fault: L.fault, hist: L.hist.slice(0, 8), repl: L.repl, viol: L.viol, tc: +tc.toFixed(1), play, lt: +Math.min(L.lampT, 7).toFixed(2), last: String(L.last || "").slice(0, 90) }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (+s.seed >>> 0) || seed;
      if (sd !== seed) { seed = sd; resetAll(); } // seed (нууц гэмтэл, асаагуурын R) өөрчлөгдсөн үед л бүгдийг шинэчилнэ
      const f0 = L.fault; L.fault = pickOf(SFLT, s.fault, "none"); if (L.fault === "rand") L.fault = "none"; L.hist = Array.isArray(s.hist) ? s.hist.slice(0, 8).map((x) => String(x).slice(0, 12)).filter((x) => /^B0001-1[13AB]$/.test(x)) : [];
      L.repl = clamp(+s.repl || 0, 0, 99); L.viol = clamp(+s.viol || 0, 0, 99); tc = num(s.tc, 0, 150, tc); L.lampT = num(s.lt, 0, 7, L.lampT); if (typeof s.last === "string") L.last = s.last.slice(0, 90);
      monitor(); if (f0 !== L.fault || !D) recompute(); // гэмтэл өөрчлөгдвөл л асаах шийдвэрийг дахин тооцно (параметрийг onParam аль хэдийн тооцсон)
      const p1 = !!s.play && tc < 150; if (p1 !== play) { play = p1; X.act("go", { n: play ? "Түр зогсоох" : tc >= 150 ? "Дахин тоглуулах" : tc > 0 ? "Үргэлжлүүлэх" : "Мөргөлт эхлүүлэх", icon: play ? "pause" : "play" }); }
      if (!play) { drawBoard(); drawScan(); } // тоглож буй үед tick 10 Гц-ээр (түлхүүрээр) зурна
    },
    dispose() { rimG.dispose(); clkG.dispose(); clkM.dispose(); bagG.dispose(); bagM.dispose(); ghostM.dispose(); ghost.geometry.dispose(); lampM.dispose(); safM.dispose(); },
  };
  return I;
};

/* ======================= can — CAN шин: бит түвшний фрейм, чихэлт, CRC-15, арбитраж, алдааны тоолуур, физик давхарга, DBC ======================= */
const CNODE = [["ECM", "#2563eb", -6.0], ["TCM", "#7c3aed", -3.4], ["ABS", "#dc2626", -0.8], ["BCM", "#0d9488", 1.8], ["IPC", "#ca8a04", 4.4], ["Шинжлэгч", "#64748b", 6.3]];
// сургалтын DBC: [ID, нэр, зангилаа, DLC, үе мс, [[дохио, эхлэх бит, урт, factor, offset, нэгж], …]] — Intel (little-endian)
const DBC = [
  [0x0A0, "ECM_Engine", 0, 8, 10, [["EngSpeed", 0, 16, 0.25, 0, "мин⁻¹"], ["CoolantT", 16, 8, 1, -40, "°C"], ["Throttle", 24, 8, 0.392157, 0, "%"], ["EngTorque", 32, 12, 0.5, -500, "Н·м"]]],
  [0x0B4, "ABS_Speed", 2, 8, 20, [["VehSpeed", 0, 16, 0.01, 0, "км/ц"], ["WhlSpdFL", 16, 16, 0.01, 0, "км/ц"], ["BrakeSw", 32, 1, 1, 0, ""]]],
  [0x1A0, "TCM_Gear", 1, 4, 50, [["Gear", 0, 4, 1, 0, ""], ["OilTemp", 8, 8, 1, -40, "°C"], ["TqReq", 16, 16, 0.1, 0, "Н·м"]]],
  [0x2C0, "BCM_Lights", 3, 2, 100, [["LowBeam", 0, 1, 1, 0, ""], ["TurnInd", 1, 2, 1, 0, ""], ["DoorOpen", 3, 4, 1, 0, ""]]],
  [0x3E0, "IPC_Status", 4, 6, 200, [["FuelLvl", 0, 8, 0.4, 0, "%"], ["Odometer", 8, 24, 0.1, 0, "км"]]],
  [0x5F0, "BCM_Extra (нэмэлт урсгал)", 3, 8, 0, []],
];
const UCODE = { 0: "U0100 — ECM-тэй холбоо тасарсан", 1: "U0101 — TCM-тэй холбоо тасарсан", 2: "U0121 — ABS-тэй холбоо тасарсан", 3: "U0140 — BCM-тэй холбоо тасарсан" };
const BR = { 125: "125 кбит/с", 250: "250 кбит/с", 500: "500 кбит/с", 1000: "1 Мбит/с" };
const PAT = { z: "00 00 … (их чихэлт)", f: "FF FF …", a: "AA 55 …", inc: "01 02 03 …", rpm: "ECM: EngSpeed = 3000 мин⁻¹" };
const CTAIL = [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]; // CRC-del, ACK (хүлээн авагч давамгай), ACK-del, EOF ×7, IFS ×3
// CBFF бит үүсгэгч: SOF, ID[10:0], RTR, IDE, r0, DLC, өгөгдөл, CRC-15 (0x4599) → 5 битийн чихэлт; raw/st/stf — бэлэн буфер
function canBits(id, dlc, data, raw, st, stf) {
  let n = 0; const put = (v, w) => { for (let k = w - 1; k >= 0; k--) raw[n++] = (v >> k) & 1; };
  raw[n++] = 0; put(id & 0x7ff, 11); raw[n++] = 0; raw[n++] = 0; raw[n++] = 0; put(dlc, 4); for (let b = 0; b < dlc; b++) put(data[b] & 255, 8);
  let crc = 0; for (let i = 0; i < n; i++) { const nx = raw[i] ^ ((crc >> 14) & 1); crc = (crc << 1) & 0x7fff; if (nx) crc ^= 0x4599; }
  put(crc, 15); const nRaw = n; let m = 0, run = 0, last = -1, ns = 0;
  for (let i = 0; i < nRaw; i++) { const b = raw[i]; st[m] = b; stf[m++] = 0; if (b === last) run++; else { run = 1; last = b; } if (run === 5 && i < nRaw) { const sb = 1 - b; st[m] = sb; stf[m++] = 1; ns++; last = sb; run = 1; } }
  for (let k = 0; k < 13; k++) { st[m] = CTAIL[k]; stf[m++] = 2; }
  return { nRaw, n: m, ns, crc };
}
const sigGet = (data, s0, len) => { let v = 0; for (let k = 0; k < len; k++) { const b = s0 + k; if (data[b >> 3] >> (b & 7) & 1) v += 2 ** k; } return v; };
const sigPut = (data, s0, len, v) => { v = Math.max(0, Math.round(v)); for (let k = 0; k < len; k++) { const b = s0 + k, bit = Math.floor(v / 2 ** k) & 1; if (bit) data[b >> 3] |= 1 << (b & 7); else data[b >> 3] &= ~(1 << (b & 7)); } };

M.can = (X) => {
  const P = X.p; let seed = newSeed(), R = rng(seed);
  const cfg = () => ({ br: +pickOf(BR, String(P.br), "500"), len: num(P.len, 2, 60, 15), t1: !!P.t1, t2: !!P.t2, hl: !!P.hl, ber: num(P.ber, 0, 30, 0) / 100, rec: !!P.rec, ex: num(P.ex, 0, 20, 0), ts: num(P.ts, 1, 1000, 20), id: clamp(Math.round(num(P.id, 0, 2047, 0x123)), 0, 2047), dlc: clamp(Math.round(num(P.dlc, 0, 8, 8)), 0, 8), pat: pickOf(PAT, P.pat, "inc"), cid: clamp(Math.round(num(P.cid, 0, 2047, 0x0A0)), 0, 2047), sp: num(P.sp, 60, 90, 87.5) / 100, scope: pickOf({ an: 1, diff: 1, arb: 1, bits: 1 }, P.scope, "an"), dec: clamp(Math.round(num(P.dec, 0, 4, 0)), 0, 4) });
  // физик давхарга (ISO 11898-2): R_eq, C_шин, τ, түүвэрлэх цэг дэх V_diff, ойлт
  function phys(c) {
    const nT = (c.t1 ? 1 : 0) + (c.t2 ? 1 : 0), Rn = 30000 / 5, Req = 1 / (nT / 120 + 1 / Rn), C = 60e-12 * c.len + 5 * 40e-12, tau = Req * C, Tb = 1 / (c.br * 1000);
    const vsp = 2.0 * Math.exp(-c.sp * Tb / tau), tpd = c.len / 2e8, gam = (2 - nT) / 2, ring = 0.9 * gam * Math.exp(-c.sp * Tb / Math.max(1e-9, 8 * tpd)), lmax = Math.max(1, (c.sp * Tb - 2 * 250e-9) / 2 * 2e8);
    const Rm = c.hl ? 0.2 : 1 / (nT / 120 + 1 / Rn);
    return { nT, Req, C, tau, Tb, vsp, ring, gam, tpd, lmax, Rm, bad: c.hl || vsp + ring > 0.5, arbBad: c.len > lmax };
  }
  // ---- шин (үйл явдалд суурилсан; хугацаа мкс) ----
  const MS = DBC.map((m) => ({ id: m[0], n: m[1], node: m[2], dlc: m[3], per: m[4], sig: m[5], data: new Uint8Array(8), next: 0, pend: false, rel: 0, maxLat: 0, miss: 0, cnt: 0, lastRx: 0 }));
  const ND = CNODE.map(() => ({ tec: 0, rec: 0, st: 0, offT: 0, txOk: 0, txErr: 0 })); // st: 0 идэвхтэй, 1 passive, 2 bus-off
  const RAW = new Uint8Array(140), ST = new Uint8Array(200), STF = new Uint8Array(200), LB = new Uint8Array(200), LBF = new Uint8Array(200);
  const TR = Array.from({ length: 16 }, () => ({ t: 0, id: 0, dlc: 0, d: new Uint8Array(8), node: 0, lat: 0, err: 0 })); let trI = 0, trN = 0;
  const B = { t: 0, busy: 0, win: [], ld: 0, errs: 0, frames: 0, arbLoss: 0, lastN: 0, lastId: -1, inj: null, run: true, ldT: 0, ldBusy: 0, hist: [] };
  let PH = phys(cfg()), arb = null, bld = null;
  const bitUs = () => 1e6 / (cfg().br * 1000);
  function fill(m, tsec) { const d = m.data; d.fill(0);
    if (m.id === 0x0A0) { sigPut(d, 0, 16, (1500 + 1500 * (0.5 + 0.5 * Math.sin(0.7 * tsec))) / 0.25); sigPut(d, 16, 8, 90 + 40); sigPut(d, 24, 8, (20 + 15 * Math.sin(0.7 * tsec)) / 0.392157); sigPut(d, 32, 12, (500 + 80 + 60 * Math.sin(0.7 * tsec)) / 0.5); }
    else if (m.id === 0x0B4) { const v = 40 + 30 * Math.sin(0.25 * tsec); sigPut(d, 0, 16, v / 0.01); sigPut(d, 16, 16, v * 1.003 / 0.01); sigPut(d, 32, 1, Math.sin(0.25 * tsec) < -0.6 ? 1 : 0); }
    else if (m.id === 0x1A0) { sigPut(d, 0, 4, 2 + Math.round(2 + 2 * Math.sin(0.25 * tsec))); sigPut(d, 8, 8, 80 + 40); sigPut(d, 16, 16, 900); }
    else if (m.id === 0x2C0) { sigPut(d, 0, 1, 1); sigPut(d, 1, 2, Math.floor(tsec * 1.5) % 2); }
    else if (m.id === 0x3E0) { sigPut(d, 0, 8, 62 / 0.4); sigPut(d, 8, 24, 123456.7 / 0.1); }
    else for (let b = 0; b < 8; b++) d[b] = (b * 37 + Math.floor(tsec * 1000)) & 255; }
  function errInc(tx, ack) { const n = ND[tx]; if (!(ack && n.st === 1)) n.tec += 8; n.txErr++; for (let i = 0; i < ND.length; i++) if (i !== tx && ND[i].st < 2) ND[i].rec = Math.min(255, ND[i].rec + 1); B.errs++; upd(); }
  function upd() { for (let i = 0; i < ND.length; i++) { const n = ND[i]; if (n.st === 2) continue; if (n.tec > 255) { n.st = 2; n.offT = B.t; X.note(`${CNODE[i][0]}: bus-off (TEC > 255)`, true); } else n.st = n.tec > 127 || n.rec > 127 ? 1 : 0; } }
  function busRun(tEnd) {
    const c = cfg(), bu = bitUs(); let it = 0;
    while (B.t < tEnd && it++ < 500) {
      for (let i = 0; i < ND.length; i++) { const n = ND[i]; if (n.st === 2 && c.rec && B.t - n.offT >= 1408 * bu) { n.st = 0; n.tec = 0; n.rec = 0; } }
      let next = Infinity;
      // идэвхгүй урсгал (per = 0): next = B.t — асаахад хуучин next-ээс болж хуримтлагдсан burst / худал 100 % ачаалал гарахгүй
      for (const m of MS) { const per = m.id === 0x5F0 ? c.ex : m.per; if (!per) { m.pend = false; m.next = B.t; continue; } if (!m.pend && B.t >= m.next) { m.pend = true; m.rel = m.next; fill(m, B.t / 1e6); m.next += per * 1000; } if (!m.pend) next = Math.min(next, m.next); }
      if (B.inj && B.t >= B.inj.at) B.inj.pend = true; else if (B.inj) next = Math.min(next, B.inj.at);
      // арбитраж: идэвхтэй зангилаануудын хүлээгдэж буй фреймээс хамгийн бага ID (wired-AND)
      let win = null, cont = 0;
      for (const m of MS) if (m.pend && ND[m.node].st < 2) { cont++; if (!win || m.id < win.id) win = m; }
      if (B.inj && B.inj.pend && ND[5].st < 2) { cont++; if (!win || B.inj.id < win.id) win = B.inj; }
      if (!win) { B.t = Math.min(tEnd, Math.max(B.t + bu, next)); continue; }
      if (cont > 1) B.arbLoss += cont - 1;
      const f = canBits(win.id, win.dlc, win.data, RAW, ST, STF), dur = f.n * bu, tx = win === B.inj ? 5 : win.node;
      const acked = ND.some((n, i) => i !== tx && n.st < 2);
      let fail = PH.bad || (PH.arbBad && cont > 1) || !acked;
      if (!fail && tx === 2 && c.ber > 0 && R() < c.ber) fail = true;
      if (fail) { const eb = c.hl ? 1 : 2 + Math.floor(R() * (f.n - 14)); B.t += (eb + 17 + (ND[tx].st === 1 ? 8 : 0)) * bu; errInc(tx, !acked); B.busy += (eb + 17) * bu; if (trN < 99999) { const r = TR[trI]; r.t = B.t; r.id = win.id; r.dlc = win.dlc; r.d.set(win.data); r.node = tx; r.lat = 0; r.err = 1; trI = (trI + 1) % TR.length; trN++; } continue; }
      B.t += dur; B.busy += dur; B.frames++; const n = ND[tx]; n.tec = Math.max(0, n.tec - 1); n.txOk++; for (let i = 0; i < ND.length; i++) if (i !== tx && ND[i].st < 2) ND[i].rec = Math.max(0, ND[i].rec - 1); upd();
      win.pend = false; const lat = (B.t - win.rel) / 1000; if (win !== B.inj) { win.maxLat = Math.max(win.maxLat, lat); win.cnt++; win.lastRx = B.t; const per = win.id === 0x5F0 ? c.ex : win.per; if (lat > per) win.miss++; } else B.inj = null;
      for (let b = 0; b < f.n; b++) { LB[b] = ST[b]; LBF[b] = STF[b]; } B.lastN = f.n; B.lastId = win.id;
      const r = TR[trI]; r.t = B.t; r.id = win.id; r.dlc = win.dlc; r.d.set(win.data); r.node = tx; r.lat = lat; r.err = 0; trI = (trI + 1) % TR.length; trN++;
      spawn(tx);
    }
    // ачаалал: 100 мс-ийн гулсах цонх (шины хугацаа)
    B.ldBusy += B.busy; B.busy = 0; if (B.t - B.ldT >= 100000) { B.ld = clamp(B.ldBusy / (B.t - B.ldT) * 100, 0, 100); B.ldT = B.t; B.ldBusy = 0; B.hist.push([+(B.t / 1000).toFixed(1), +B.ld.toFixed(1), ND[2].tec, ND[2].rec]); if (B.hist.length > 400) B.hist.shift(); }
  }
  // хамтын load: өөрийн шины бүх цаг хугацааны талбарыг Δ мкс-ээр шилжүүлнэ (хуримтлагдсан burst, худал U-код гаргахгүй)
  function shiftT(dl) { if (!dl || !Number.isFinite(dl)) return; B.t += dl; B.ldT += dl; for (const m of MS) { m.next += dl; m.rel += dl; m.lastRx += dl; } for (const n of ND) n.offT += dl; if (B.inj) { B.inj.at += dl; B.inj.rel += dl; } for (const r of TR) r.t += dl; for (const h of B.hist) h[0] = +(h[0] + dl / 1000).toFixed(1); }
  let busyTo = 0, lastErrs = 0, chT = 0; // бодит цаг, с
  const lostU = () => { const out = []; for (const m of MS) { if (!m.per || m.node > 3) continue; const lim = Math.max(10 * m.per, 500) * 1000; if (B.t > lim && B.t - m.lastRx > lim && !out.includes(UCODE[m.node])) out.push(UCODE[m.node]); } return out; };

  /* ---- 3D: ECU-ууд, мушгимал хос утас, төгсгөлийн резистор, фреймийн цэгүүд, дэлгэц, омметр ---- */
  const BY = 0.55, BZ = 0.9, X0 = -7.2, X1 = 6.9;
  const helix = (ph) => { const pts = []; for (let k = 0; k <= 260; k++) { const x = lerp(X0, X1, k / 260), a = x / 0.32 * TAU + ph; pts.push(new T.Vector3(x, BY + 0.05 * Math.cos(a), BZ + 0.05 * Math.sin(a))); } return new T.CatmullRomCurve3(pts); };
  const hG = new T.TubeGeometry(helix(0), 520, 0.028, 6, false), lG = new T.TubeGeometry(helix(Math.PI), 520, 0.028, 6, false);
  const hM = own(X, "#facc15", { r: 0.5 }), lM = own(X, "#16a34a", { r: 0.5 }); const canH = new T.Mesh(hG, hM), canL = new T.Mesh(lG, lM); X.g.add(canH, canL);
  X.tag(canH, "CAN-H (шар) ба CAN-L (ногоон) — мушгимал хос, Z₀ ≈ 120 Ом, ≈ 60 пФ/м"); X.tag(canL, "CAN-L (ногоон): рецессив 2.5 В, давамгай ≈ 1.5 В");
  for (let x = X0 + 0.5; x < X1; x += 2.2) { const p = X.box(0.12, BY - 0.05, 0.12, "#475569"); X.add(p, x, 0, BZ); }
  const ledM = [], ecuG = [];
  CNODE.forEach(([n, c, x], i) => { const g = new T.Group(); X.add(g, x, 0, -0.6); ecuG.push(g);
    const b = X.rbox(i === 5 ? 1.0 : 1.5, 0.75, 1.0, 0.08, c, { r: 0.5 }); g.add(b); X.tag(b, i === 5 ? "Шинжлэгч (CAN интерфейс): фрейм илгээх, хүлээн авах, ACK өгнө" : `${n} — CAN зангилаа (контроллер + ISO 11898-2 трансивер)`);
    const m = own(X, "#22c55e", { e: "#22c55e", ei: 1.6 }); ledM.push(m); const l = X.sphere(0.09, m); l.position.set(0.5, 0.8, 0.3); g.add(l);
    const t = X.text(n, { w: i === 5 ? 0.9 : 1.1, size: 64, color: "#ffffff", bg: "rgba(0,0,0,0)" }); t.position.set(0, 0.45, 0.505); g.add(t);
    X.g.add(X.tube([[x - 0.06, 0.5, -0.1], [x - 0.06, BY, 0.4], [x - 0.03, BY, BZ]], 0.025, "#facc15")); X.g.add(X.tube([[x + 0.06, 0.5, -0.1], [x + 0.06, BY, 0.4], [x + 0.03, BY, BZ]], 0.025, "#16a34a")); });
  const lbl = CNODE.map(([n], i) => X.label("", [CNODE[i][2], 1.25, -0.6]));
  const hm = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), tM = [own(X, "#d6b98c", { r: 0.5, op: 1 }), own(X, "#d6b98c", { r: 0.5, op: 1 })];
  const term = [X0 + 0.05, X1 - 0.05].map((x, i) => { const g = new T.Group(); X.add(g, x, BY, BZ); const r = cylA(X, 0.11, 0.55, tM[i], "x", 16); g.add(r);
    [-0.12, 0, 0.12].forEach((o, k) => { const band = cylA(X, 0.115, 0.04, X.mat(["#8b5a2b", "#dc2626", "#8b5a2b"][k]), "x", 16); band.position.x = o; g.add(band); });
    const h = new T.Mesh(new T.SphereGeometry(0.28, 10, 8), hm); g.add(h); X.tag(h, `Төгсгөлийн резистор 120 Ом (${i ? "IPC" : "ECM"} тал) — дарж салгах/холбох`, () => { X.setParam(i ? "t2" : "t1", !X.p[i ? "t2" : "t1"]); I.onParam(i ? "t2" : "t1"); }); return g; });
  // фреймийн цэгүүд: илгээгчээс хоёр тийш тархана
  const NP = 48, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pG = new T.BufferGeometry(); pG.setAttribute("position", new T.BufferAttribute(pPos, 3)); pG.setAttribute("color", new T.BufferAttribute(pCol, 3));
  const pM = new T.PointsMaterial({ size: 0.28, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }), pts = new T.Points(pG, pM); pts.renderOrder = 4; X.g.add(pts);
  const PP = Array.from({ length: NP }, () => ({ x: 0, v: 0, life: 0 })); let pk = 0;
  const NCOL = CNODE.map((c) => X.col(c[1]));
  function spawn(tx) { if (cfg().ts > 200 && R() > 0.15) return; for (let s = -1; s <= 1; s += 2) { const i = pk, p = PP[i]; pk = (pk + 1) % NP; p.x = CNODE[tx][2]; p.v = s * 9; p.life = 1; const c = NCOL[tx]; pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b; } pG.attributes.color.needsUpdate = true; }
  const bd = board(X, 7.6, 2.9, { y: 1.15, px: 1024 }); X.add(bd.g, 2.9, 0, -2.6); X.tag(bd.scr.mesh, "Осциллограф ба CAN шинжлэгчийн дэлгэц");
  const om = new T.Group(); X.add(om, -5.6, 0, 2.5); om.rotation.x = -0.45; om.add(X.rbox(1.5, 2.1, 0.35, 0.1, "#f97316", { r: 0.5 })); const oscr = X.screen(1.25, 0.7, { px: 512, bg: "#c7d2c3" }); oscr.mesh.position.set(0, 1.55, 0.18); om.add(oscr.mesh); X.tag(om.children[0], "Омметр: OBD холбогчийн 6 (CAN-H) ба 14 (CAN-L) хооронд, тэжээлгүй үед");
  let omV = null;
  function drawOhm() { oscr.set((c, W, H) => { c.fillStyle = "#c7d2c3"; c.fillRect(0, 0, W, H); const s = omV == null ? "----" : omV > 1e4 ? "OL" : omV >= 1000 ? (omV / 1000).toFixed(2) + "k" : omV.toFixed(1); txt(c, s, W - 20, H * 0.5, { f: FM(96), c: "#111827", a: "right" }); txt(c, "Ω", W - 20, H * 0.86, { f: F(34, 800), c: "#111827", a: "right" }); }); }

  /* ---- дэлгэц ---- */
  function drawBoard() {
    const c = cfg(); PH = phys(c);
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); const sx = 8, sy = 34, sw = 600, sh = 300; g.fillStyle = "#020617"; g.fillRect(sx, sy, sw, sh); g.strokeStyle = "#1e293b"; g.lineWidth = 1;
      for (let k = 1; k < 10; k++) { g.beginPath(); g.moveTo(sx + k * sw / 10, sy); g.lineTo(sx + k * sw / 10, sy + sh); g.stroke(); } for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(sx, sy + k * sh / 8); g.lineTo(sx + sw, sy + k * sh / 8); g.stroke(); }
      const nb = Math.min(B.lastN || 0, 26), bits = LB;
      if (c.scope === "an" || c.scope === "diff") {
        txt(g, c.scope === "an" ? `CAN-H / CAN-L, ${BR[c.br]}, эхний ${nb} бит (ID 0x${hex3(B.lastId)})` : `V_diff = H − L, түүвэрлэх цэг ${nf(c.sp * 100, 1)} %`, 10, 18, { f: F(19, 800), c: "#e2e8f0" });
        const vy = (v) => sy + sh - (v + 0.5) / 5 * sh, pH = [], pL = [], pD = [], bad = [], NS = 40, js = Math.round(c.sp * NS); let vend = 0;
        for (let bi = 0; bi < nb; bi++) { const dom = bits[bi] === 0, prevDom = bi > 0 && bits[bi - 1] === 0, v0 = vend;
          for (let j = 0; j <= NS; j++) { const tt = j / NS * PH.Tb; let v;
            if (c.hl) v = 0.02; else if (dom) v = 2.0 - (2.0 - v0) * Math.exp(-tt / 25e-9); else v = v0 * Math.exp(-tt / PH.tau) + (prevDom && PH.gam > 0 ? 0.9 * PH.gam * Math.exp(-tt / (8 * PH.tpd)) * Math.cos(TAU * tt / (4 * PH.tpd)) : 0);
            if (j === NS) { vend = v; break; } const x = sx + (bi + j / NS) / nb * sw; pD.push([x, v]); pH.push([x, 2.5 + v / 2]); pL.push([x, 2.5 - v / 2]);
            if (j === js) { const read = v > 0.9 ? 0 : v < 0.5 ? 1 : -1; if (read !== bits[bi]) bad.push([x, v]); } } }
        const line = (arr, col, f) => { g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); arr.forEach((p, i) => (i ? g.lineTo(p[0], f(p[1])) : g.moveTo(p[0], f(p[1])))); g.stroke(); };
        if (c.scope === "an") { line(pH, "#facc15", vy); line(pL, "#22c55e", vy); [1.5, 2.5, 3.5].forEach((v) => txt(g, v + " В", sx + sw - 6, vy(v) - 10, { f: F(16, 700), c: "#94a3b8", a: "right" })); }
        else { const vy2 = (v) => sy + sh - (v + 0.5) / 3 * sh; line(pD, "#38bdf8", vy2); [[0.5, "#f472b6"], [0.9, "#f472b6"]].forEach(([v, col]) => { g.strokeStyle = col; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(sx, vy2(v)); g.lineTo(sx + sw, vy2(v)); g.stroke(); g.setLineDash([]); txt(g, v + " В", sx + sw - 6, vy2(v) - 10, { f: F(16, 700), c: col, a: "right" }); });
          g.fillStyle = "#ef4444"; for (const p of bad) { g.beginPath(); g.arc(p[0], vy2(p[1]), 6, 0, TAU); g.fill(); } }
        for (let b = 0; b < nb; b++) txt(g, String(bits[b]), sx + (b + 0.5) / nb * sw, sy + sh - 12, { f: FM(16), c: LBF[b] === 1 ? "#f472b6" : "#64748b", a: "center" });
      } else if (c.scope === "arb") {
        txt(g, "Арбитраж (wired-AND): 0 — давамгай, 1 — рецессив", 10, 18, { f: F(19, 800), c: "#e2e8f0" });
        if (!arb) txt(g, "«Арбитраж» товчийг дарна уу", sx + 20, sy + 40, { f: F(20, 700), c: "#94a3b8" });
        else { const rows = [[`Шинжлэгч 0x${hex3(arb.a)}`, arb.ba], [`ECM 0x${hex3(arb.b)}`, arb.bb], ["Шин", arb.bus]], cw = sw / 13;
          rows.forEach(([n, bs], r) => { txt(g, n, sx + 6, sy + 30 + r * 80, { f: F(18, 800), c: "#e2e8f0" }); for (let k = 0; k < 12; k++) { const lost = (r === 0 && arb.loser === "a" || r === 1 && arb.loser === "b") && k > arb.at, x = sx + (k + 0.5) * cw + 20; g.fillStyle = k === arb.at && r < 2 ? "#7c2d12" : "#0f172a"; g.fillRect(x - cw / 2 + 2, sy + 44 + r * 80, cw - 4, 40); txt(g, lost ? "·" : String(bs[k]), x, sy + 64 + r * 80, { f: FM(22), c: lost ? "#475569" : bs[k] ? "#94a3b8" : "#facc15", a: "center" }); } });
          // тайлбар: осциллографын талбайн (sw) өргөнд хувааж, доод 2 мөрт (баруун баганын TEC мөртэй давхцахгүй)
          const an = arb.at < 0 ? "ID ижил — арбитраж шийдэгдэхгүй (стандартаар хориотой)" : `SOF + ID[10…0]: ${arb.at}-р битэд ${arb.loser === "a" ? "шинжлэгч" : "ECM"} рецессив илгээж давамгай уншив → ялагдаж хүлээн авагч болов`;
          const al = wrapLines(g, an, sw - 12, F(16, 700)).slice(0, 2); al.forEach((l, i) => txt(g, l, sx + 6, sy + sh - 16 - (al.length - 1 - i) * 20, { f: F(16, 700), c: "#fde047" })); }
      } else {
        const f = bld; txt(g, f ? `Фрейм 0x${hex3(f.id)} DLC ${f.dlc}: ${f.n} бит (чихэлт ${f.ns}), CRC-15 = 0x${f.crc.toString(16).toUpperCase().padStart(4, "0")}` : "Фрейм угсраагүй", 10, 18, { f: F(19, 800), c: "#e2e8f0" });
        if (f) { const per = 36, cw = sw / per; for (let b = 0; b < f.n; b++) { const r = Math.floor(b / per), k = b % per, x = sx + k * cw, y = sy + 8 + r * 50; g.fillStyle = f.stf[b] === 1 ? "#be185d" : f.stf[b] === 2 ? "#334155" : b === 0 ? "#065f46" : b <= 11 ? "#1e3a8a" : b < f.nIdEnd ? "#3730a3" : "#0f172a"; g.fillRect(x + 1, y, cw - 2, 40); txt(g, String(f.st[b]), x + cw / 2, y + 20, { f: FM(18), c: "#f8fafc", a: "center" }); }
          // тайлбар: ■ бүр өөрийн өнгөөр, sw өргөнд мөр шилжүүлнэ
          const LEG = [["#065f46", "SOF"], ["#1e3a8a", "ID"], ["#3730a3", "RTR/IDE/r0/DLC"], ["#0f172a", "өгөгдөл, CRC"], ["#be185d", "чихэлтийн бит"], ["#334155", "CRC-del, ACK, EOF, IFS"]];
          g.font = F(16, 700); let lx = sx + 4, ly = sy + sh - 36; for (const [col, nm] of LEG) { const wv = 20 + g.measureText(nm).width + 14; if (lx + wv > sx + sw) { lx = sx + 4; ly += 22; }
            g.fillStyle = col; g.fillRect(lx, ly - 7, 14, 14); g.strokeStyle = "#94a3b8"; g.lineWidth = 1; g.strokeRect(lx + 0.5, ly - 6.5, 13, 13); txt(g, nm, lx + 20, ly, { f: F(16, 700), c: "#94a3b8" }); lx += wv; } }
      }
      // баруун тал: мөрөөр, зангилааны тоолуур
      // толгой мөр: W − rx өргөнд багтаана (багтахгүй бол t-г хасна — t нь уншилтын самбарт бий)
      const rx = 620, hw = W - rx - 8, h1 = `Шин: ${BR[c.br]}, ${nf(c.len, 0)} м, ачаалал ${nf(B.ld, 1)} %, t = ${nf(B.t / 1000, 0)} мс`; g.font = F(16, 800);
      fitTxt(g, g.measureText(h1).width <= hw ? h1 : `Шин: ${BR[c.br]}, ${nf(c.len, 0)} м, ачаалал ${nf(B.ld, 1)} %`, rx, 18, hw, { px: 18, w: 800, c: "#e2e8f0" });
      let y = 44; for (let k = 0; k < 8; k++) { const r = TR[(trI - 1 - k + TR.length * 4) % TR.length]; if (k >= trN) break; const d = Array.from(r.d.subarray(0, r.dlc), hex2).join(" ");
        txt(g, `${nf(r.t / 1000, 1).padStart(7)} ${hex3(r.id)} [${r.dlc}] ${d}`, rx, y, { f: FM(16), c: r.err ? "#fca5a5" : "#cbd5e1" }); y += 21; }
      y += 6; for (let i = 0; i < ND.length; i++) { const n = ND[i]; txt(g, `${CNODE[i][0].padEnd(8)} TEC ${String(n.tec).padStart(3)} REC ${String(n.rec).padStart(3)} ${["идэвхтэй", "PASSIVE", "BUS-OFF"][n.st]}`, rx, y, { f: FM(16), c: ["#86efac", "#fde047", "#fca5a5"][n.st] }); y += 20; }
      const u = lostU(); txt(g, u.length ? "IPC: " + u[0] : "IPC: холбооны алдаа алга", rx, y + 6, { f: F(16, 700), c: u.length ? "#fca5a5" : "#86efac" });
      txt(g, `τ = R·C = ${nf(PH.tau * 1e9, 0)} нс, V_diff(SP) ≈ ${nf(PH.vsp + Math.max(0, PH.ring), 2)} В${PH.bad ? " → бит алдаа" : ""}, L_max ≈ ${nf(PH.lmax, 0)} м`, 10, H - 14, { f: F(17, 700), c: PH.bad || PH.arbBad ? "#fca5a5" : "#94a3b8" });
    });
  }
  function build() { const c = cfg(), d = new Uint8Array(8); for (let b = 0; b < 8; b++) d[b] = c.pat === "z" ? 0 : c.pat === "f" ? 255 : c.pat === "a" ? (b % 2 ? 0x55 : 0xAA) : c.pat === "inc" ? b + 1 : 0; if (c.pat === "rpm") sigPut(d, 0, 16, 3000 / 0.25);
    const raw = new Uint8Array(140), st = new Uint8Array(200), stf = new Uint8Array(200), f = canBits(c.id, c.dlc, d, raw, st, stf); let k = 0, nIdEnd = 0; for (let b = 0; b < f.n; b++) { if (stf[b] !== 1) k++; if (k === 19 + 1) { nIdEnd = b; break; } }
    bld = { id: c.id, dlc: c.dlc, d, st, stf, n: f.n, ns: f.ns, crc: f.crc, nIdEnd: nIdEnd || 19 }; return bld; }
  function mkArb(a, b) { const ba = [0], bb = [0]; for (let k = 10; k >= 0; k--) { ba.push((a >> k) & 1); bb.push((b >> k) & 1); } const bus = ba.map((v, k) => v & bb[k]);
    let at = -1; for (let k = 0; k < 12; k++) if (ba[k] !== bb[k]) { at = k; break; } return { a, b, ba, bb, bus, at, loser: at < 0 ? "" : ba[at] ? "a" : "b" }; }
  function doArb() { const c = cfg(), a = c.id, b = c.cid; arb = mkArb(a, b); const at = arb.at;
    const f = build(); B.inj = { id: f.id, dlc: f.dlc, data: f.d, node: 5, at: B.t, pend: false, rel: B.t }; const ecm = MS.find((m) => m.id === 0x0A0); if (b === 0x0A0 && ecm) { ecm.next = B.t; } X.setParam("scope", "arb"); X.step(1);
    X.row(["Арбитраж", `0x${hex3(a)} ↔ 0x${hex3(b)}`, "—", "—", "—", "—", "—", "—", at < 0 ? "ижил ID — алдаа" : `${at}-р бит: ${arb.loser === "a" ? "шинжлэгч" : "ECM"} ялагдав`]); }
  function setChart() {
    const cv = P.cv || "load", c = cfg(); X.plotClear();
    if (cv === "load") { X.chartCfg({ x: "t (шин), мс", y: "%", type: "line", xr: null, yr: [0, 100], lines: [], series: [{ n: "Шины ачаалал", c: "#2563eb" }] }); X.plotSet(0, B.hist.map((h) => [h[0], h[1]])); }
    else if (cv === "tec") { X.chartCfg({ x: "t (шин), мс", y: "тоолуур", type: "line", xr: null, yr: [0, 300], lines: [{ y: 127, n: "passive", c: "#f59e0b" }, { y: 255, n: "bus-off", c: "#e11d48" }], series: [{ n: "ABS TEC", c: "#dc2626" }, { n: "ABS REC", c: "#64748b" }] }); X.plotSet(0, B.hist.map((h) => [h[0], h[2]])); X.plotSet(1, B.hist.map((h) => [h[0], h[3]])); }
    else if (cv === "lat") { X.chartCfg({ x: "Мессеж", y: "Хамгийн их саатал, мс", type: "line", series: [], xr: null, yr: null, lines: [] }); X.bars(MS.filter((m) => m.cnt).map((m) => [`${hex3(m.id)}`, +m.maxLat.toFixed(2), m.miss ? "#dc2626" : "#2563eb"])); }
    else { X.chartCfg({ x: "Шины урт, м", y: "V_diff(SP), В", type: "line", xr: [2, 60], yr: [0, 2.2], lines: [{ y: 0.5, n: "рецессив ≤ 0.5 В", c: "#e11d48" }], series: [{ n: "2 резистор", c: "#16a34a" }, { n: "1 резистор", c: "#f59e0b" }, { n: "резисторгүй", c: "#dc2626" }] });
      for (let k = 0; k < 3; k++) { const a = []; for (let L2 = 2; L2 <= 60; L2 += 2) { const ph = phys({ ...c, len: L2, t1: k < 2, t2: k < 1, hl: false }); a.push([L2, +Math.min(2.2, ph.vsp + Math.max(0, ph.ring)).toFixed(3)]); } X.plotSet(k, a); } }
  }
  function verdict() {
    const c = cfg(), off = ND.filter((n) => n.st === 2).length, u = lostU(); let h = `<b>Шин:</b> ${BR[c.br]}, ${c.len} м, резистор ${PH.nT}/2 (омметрээр ≈ ${PH.Rm >= 1000 ? nf(PH.Rm / 1000, 1) + " кОм" : nf(PH.Rm, 1) + " Ом"}), ачаалал ${nf(B.ld, 1)} %, амжилттай фрейм ${B.frames}, алдааны фрейм ${B.errs}, арбитрт ялагдсан ${B.arbLoss}.`;
    h += ` τ = ${nf(PH.tau * 1e9, 0)} нс → түүвэрлэх цэгт рецессив битийн V<sub>diff</sub> ≈ ${nf(PH.vsp + Math.max(0, PH.ring), 2)} В ${PH.bad ? "&gt; 0.5 В — <b>бит алдаа</b> (давамгай гэж уншина)" : "≤ 0.5 В — хэвийн"}${PH.arbBad ? `; шины урт L<sub>max</sub> ≈ ${nf(PH.lmax, 0)} м-ээс их — арбитрын үед алдаа` : ""}.`;
    if (c.hl) h += " <b>CAN-H ↔ CAN-L богино:</b> V<sub>diff</sub> ≈ 0 — давамгай бит гарахгүй, бүх илгээгч бит алдаа → TEC +8 → bus-off.";
    if (off) h += ` <b>Bus-off:</b> ${ND.map((n, i) => n.st === 2 ? CNODE[i][0] : null).filter(Boolean).join(", ")}${c.rec ? " (128×11 рецессив битийн дараа сэргэнэ)" : " (автомат сэргээлтгүй)"}.`;
    if (c.ber > 0) h += ` ABS-ийн холбогчийн алдааны магадлал p = ${nf(c.ber * 100, 0)} %: TEC-ийн дундаж өөрчлөлт 8p − (1 − p) = ${nf(8 * c.ber - (1 - c.ber), 2)} фрейм тутамд → ${8 * c.ber - (1 - c.ber) > 0 ? "өсөж bus-off болно (p &gt; 1/9 ≈ 11 %)" : "тогтвортой (p &lt; 11 %)"}.`;
    const late = MS.filter((m) => m.miss); if (late.length) h += ` Хугацаа хэтэрсэн мессеж: ${late.map((m) => hex3(m.id)).join(", ")} — бага тэргүүлэх (их ID) мессеж ачаалал ихтэй үед хүлээнэ.`;
    if (u.length) h += ` IPC: ${u.join("; ")}.`;
    X.result(h);
  }
  function decodeRow() { const c = cfg(), m = MS[c.dec]; if (!m.cnt) { X.note("Энэ мессеж хараахан ирээгүй", true); return; } const d = m.data;
    const s = m.sig.map(([n, s0, len, f, o, u]) => { const raw = sigGet(d, s0, len); return `${n} = ${raw}·${f}${o ? (o > 0 ? "+" : "") + o : ""} = ${nf(raw * f + o, 2)} ${u}`; }).join("; ");
    X.row(["DBC тайлах", "0x" + hex3(m.id), m.dlc, Array.from(d.subarray(0, m.dlc), hex2).join(" "), "—", "—", "—", "—", s || "дохиогүй"]); X.step(3); }
  function resetAll() { R = rng(seed); B.t = 0; B.busy = 0; B.ld = 0; B.ldT = 0; B.ldBusy = 0; B.errs = 0; B.frames = 0; B.arbLoss = 0; B.lastN = 0; B.inj = null; B.hist = []; trI = 0; trN = 0; arb = null; omV = null;
    MS.forEach((m, i) => { m.next = i * 700; m.pend = false; m.maxLat = 0; m.miss = 0; m.cnt = 0; m.lastRx = 0; }); ND.forEach((n) => { n.tec = 0; n.rec = 0; n.st = 0; n.txOk = 0; n.txErr = 0; }); PH = phys(cfg()); build(); drawBoard(); drawOhm(); setChart(); }

  const I = {
    title: "CAN шин (ISO 11898): фреймийн бүтэц, бит чихэлт, CRC-15, wired-AND арбитраж, алдааны тоолуур ба bus-off, 60 Ом, DBC",
    goal: "5 ECU-тэй <b>CAN</b> шин дээр <b>бит түвшний фрейм</b> (SOF…EOF) угсарч <b>бит чихэлт</b>, <b>CRC-15</b>-ыг шалгах; хоёр зангилааг зэрэг илгээлгэж <b>wired-AND арбитраж</b>-ийг бит бүрээр үзэх; <b>төгсгөлийн резистор</b> салгах, урт, хурдыг өөрчилж CAN-H/CAN-L долгион ба түүвэрлэх цэг дэх V<sub>diff</sub>-ийг осциллографаар шинжлэх, <b>омметрээр 60 Ом</b> шалгах; холбогчийн гэмтэл ба <b>H–L богино</b> холболтоор <b>TEC/REC → error passive → bus-off</b>-ыг ажиглах; <b>шины ачаалал</b>, саатал, <b>DBC</b>-ээр дохио тайлахыг эзэмших.",
    kit: ["CAN зангилаа: ECM, TCM, ABS, BCM, IPC (контроллер + ISO 11898-2 трансивер)", "Мушгимал хос утас (≈ 120 Ом, 60 пФ/м), 2 × 120 Ом төгсгөлийн резистор", "CAN шинжлэгч (интерфейс), сургалтын DBC файл", "2 сувгийн осциллограф (CAN-H, CAN-L, ялгавар)", "Омметр (OBD 6–14 хооронд)"],
    theory: "<p><b>Фрейм (CBFF, ISO 11898-1):</b> SOF(1) · ID(11) · RTR · IDE · r0 · DLC(4) · өгөгдөл(0–64) · CRC(15) · CRC-del · ACK · ACK-del · EOF(7) · IFS(3) = 47 + 8·DLC бит + чихэлт. <b>Чихэлт:</b> SOF-оос CRC-ийн төгсгөл хүртэл ижил 5 битийн дараа эсрэг бит; хамгийн их ⌊(34 + 8·DLC − 1)/4⌋. <b>CRC-15:</b> x¹⁵ + x¹⁴ + x¹⁰ + x⁸ + x⁷ + x⁴ + x³ + 1 (0x4599).</p>" +
      "<p><b>Арбитраж:</b> давамгай 0 нь рецессив 1-ийг дарна (wired-AND); ID-ийг MSB-ээс илгээж, рецессив илгээгээд давамгай уншсан зангилаа ялагдаж хүлээн авагч болно — бага ID өндөр тэргүүлэлтэй, мэдээлэл алдагдахгүй. Бага тэргүүлэлтэй мессежийн саатал ачааллаар өснө.</p>" +
      "<p><b>Физик давхарга (ISO 11898-2):</b> рецессив V<sub>diff</sub> ≈ 0 (H = L = 2.5 В), давамгай ≈ 2 В (H 3.5, L 1.5); хүлээн авагч &lt; 0.5 В → рецессив, &gt; 0.9 В → давамгай. Давамгайгаас рецессив руу буух нь R<sub>экв</sub>·C<sub>шин</sub> хугацааны тогтмолоор (2 × 120 ∥ = 60 Ом); резисторгүй бол τ ихсэж, ойлт (Γ = 1) үүснэ. Арбитрын хязгаар: 2·(t<sub>шугам</sub> + t<sub>трансивер</sub>) &lt; түүвэрлэх цэг → 1 Мбит/с-д ≈ 40 м. Омметр (тэжээлгүй): 60 Ом хэвийн, 120 — нэг резистор алга, кОм — хоёулаа, ≈ 0 — богино. Зангилааны оролтын R ≈ 30 кОм, C ≈ 40 пФ — сургалтын.</p>" +
      "<p><b>Алдааны удирдлага:</b> илгээх алдаа TEC += 8, хүлээн авах REC += 1, амжилттай −1; &gt; 127 → error passive, TEC &gt; 255 → bus-off (128 × 11 рецессив битийн дараа сэргэнэ). Үе үе гэмтэлтэй зангилаа p &gt; 1/9 үед bus-off-д орно. Хүлээн авагч мессеж тасрахад U-код (U0100 ECM, U0101 TCM, U0121 ABS, U0140 BCM — SAE J2012). <b>DBC:</b> физик = raw·factor + offset, Intel байтын дараалал.</p>",
    safety: "Шинэд осциллограф, шинжлэгчийг гал асаалт унтарсан үед холбоно; осциллографын «масс»-ыг зөвхөн их бие/OBD 4–5-д. Эсэргүүцлийг тэжээлгүй (АКБ салгасан, модулиуд унтсан) үед хэмжинэ. Ажиллаж буй машины шинэ рүү фрейм илгээхдээ аюулгүйн системийн (ABS, EPS, airbag) мессежийг дуурайхгүй — зөвхөн стенд дээр.",
    steps: ["Шинжлэгчээр фрейм угсарч чихэлт, CRC-15, битийн тоог шалгана", "Арбитражийг (өөр ID-тай ECM) бит бүрээр шинжилнэ", "Резистор салгах, урт/хурдыг өөрчилж долгион, V_diff, омметрийн утгыг харьцуулна", "DBC-ээр мессеж тайлж, ачаалал, саатлыг үнэлнэ", "ABS-ийн холбогчийн алдаа, H–L богиноор TEC/REC, bus-off-ыг ажиглаж дүгнэнэ"],
    params: [
      { k: "br", n: "Битийн хурд", opts: Object.entries(BR), v: "500" },
      { k: "len", n: "Шины урт", u: "м", min: 2, max: 60, step: 1, v: 15 },
      { k: "t1", n: "Төгсгөлийн резистор (ECM тал)", bool: true, v: true },
      { k: "t2", n: "Төгсгөлийн резистор (IPC тал)", bool: true, v: true },
      { k: "sp", n: "Түүвэрлэх цэг", u: "%", min: 60, max: 90, step: 2.5, v: 87.5 },
      { k: "hl", n: "CAN-H ↔ CAN-L богино", bool: true, v: false },
      { k: "ber", n: "ABS холбогчийн алдааны магадлал", u: "%", min: 0, max: 30, step: 1, v: 0 },
      { k: "rec", n: "Bus-off-оос автомат сэргээлт", bool: true, v: true },
      { k: "ex", n: "Нэмэлт урсгал 0x5F0 (үе, 0 = үгүй)", u: "мс", min: 0, max: 20, step: 0.5, v: 0 },
      { k: "ts", n: "Шины хугацаа: 1 с бодит =", u: "мс", min: 1, max: 1000, step: 1, v: 20 },
      { k: "id", n: "Фреймийн ID (аравтаар)", min: 0, max: 2047, step: 1, v: 291 },
      { k: "dlc", n: "DLC", min: 0, max: 8, step: 1, v: 8 },
      { k: "pat", n: "Өгөгдөл", opts: Object.entries(PAT), v: "inc" },
      { k: "cid", n: "Өрсөлдөгч ECM-ийн ID (аравтаар)", min: 0, max: 2047, step: 1, v: 160 },
      { k: "scope", n: "Осциллограф", opts: [["an", "CAN-H / CAN-L"], ["diff", "V_diff ба түүвэрлэх цэг"], ["arb", "Арбитраж (бит бүрээр)"], ["bits", "Угсарсан фреймийн битүүд"]], v: "an" },
      { k: "dec", n: "DBC тайлах мессеж", opts: DBC.slice(0, 5).map((m, i) => [i, `0x${hex3(m[0])} ${m[1]}`]), v: 0 },
      { k: "cv", n: "График", opts: [["load", "Шины ачаалал"], ["tec", "ABS-ийн TEC/REC"], ["lat", "Мессежийн хамгийн их саатал"], ["vd", "V_diff(SP) ↔ урт"]], v: "load" },
    ],
    actions: [{ k: "bld", n: "Фрейм угсрах", icon: "plus" }, { k: "send", n: "Илгээх", pri: true, icon: "play" }, { k: "arb", n: "Арбитраж: ECM-тэй зэрэг", icon: "shuffle" }, { k: "ohm", n: "Эсэргүүцэл хэмжих (тэжээлгүй)", icon: "eye" },
      { k: "dbc", n: "DBC-ээр тайлах", icon: "tag" }, { k: "run", n: "Шин зогсоох/ажиллуулах", icon: "pause" }, { k: "rst", n: "Тоолуур тэглэх", icon: "reset" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "t, мс", y: "%", type: "line", series: [{ n: "Ачаалал" }] },
    cols: ["Үйлдэл", "ID", "DLC", "Өгөгдөл", "Чихэлт", "Бит", "Хугацаа, мкс", "CRC-15", "Тайлбар"],
    view: { pos: [0, 7.4, 15.2], target: [0, 1.0, -0.6] },
    reset() { seed = newSeed(); B.run = true; resetAll(); X.result(null); chT = nowS(); busyTo = chT + 6; lastErrs = 0; },
    onParam(k) {
      if (k !== "cv" && k !== "scope" && k !== "dec") { chT = nowS(); busyTo = chT + 6; }
      PH = phys(cfg()); if (k === "t1" || k === "t2") X.step(2);
      if (k === "id" || k === "dlc" || k === "pat") build(); if (k === "cv" || k === "len" || k === "br" || k === "t1" || k === "t2" || k === "sp") setChart(); if (k === "ber" || k === "hl") X.step(4);
      drawBoard();
    },
    onAction(k) {
      if (k !== "chk" && k !== "dbc") { chT = nowS(); busyTo = chT + 6; }
      if (k === "bld") { const f = build(); X.setParam("scope", "bits"); X.row(["Угсралт", "0x" + hex3(f.id), f.dlc, Array.from(f.d.subarray(0, f.dlc), hex2).join(" ") || "—", f.ns, f.n, +(f.n * bitUs()).toFixed(1), "0x" + f.crc.toString(16).toUpperCase().padStart(4, "0"), `${PAT[cfg().pat]}`]); X.step(0); drawBoard(); }
      else if (k === "send") { const f = bld || build(); B.inj = { id: f.id, dlc: f.dlc, data: f.d, node: 5, at: B.t, pend: false, rel: B.t }; X.note(`0x${hex3(f.id)} илгээх дараалалд орлоо (ID бага бол түрүүлнэ)`); X.step(0); }
      else if (k === "arb") { doArb(); drawBoard(); }
      else if (k === "ohm") { PH = phys(cfg()); omV = PH.Rm; drawOhm(); X.row(["Омметр 6–14", "—", "—", "—", "—", "—", "—", "—", `${omV >= 1000 ? nf(omV / 1000, 2) + " кОм" : nf(omV, 1) + " Ом"} → ${cfg().hl ? "H–L богино" : PH.nT === 2 ? "хэвийн (2 × 120 ∥)" : PH.nT === 1 ? "нэг резистор алга" : "хоёр резистор алга"}`]); X.step(2); }
      else if (k === "dbc") decodeRow();
      else if (k === "run") { B.run = !B.run; X.act("run", { n: B.run ? "Шин зогсоох" : "Шин ажиллуулах", icon: B.run ? "pause" : "play" }); }
      else if (k === "rst") { ND.forEach((n) => { n.tec = 0; n.rec = 0; n.st = 0; }); B.errs = 0; X.note("TEC/REC тэглэгдлээ (контроллерыг дахин эхлүүлсэн)"); }
      else if (k === "chk") { verdict(); X.step(4); setChart(); }
      drawBoard();
    },
    tick(dt) {
      const d = clamp(dt, 0, 0.05), c = cfg();
      if (B.run) busRun(B.t + d * c.ts * 1000);
      // алдааны тоолуур өсөж буй (TEC → passive → bus-off) үйл явц: өөрчлөлтөөс хойш ≤ 30 с хүртэл sync үргэлжилнэ
      if (B.errs !== lastErrs) { lastErrs = B.errs; const tn = nowS(); if (tn - chT < 30) busyTo = Math.max(busyTo, tn + 1.5); }
      for (const p of PP) { if (p.life <= 0) continue; p.x += p.v * d; p.life -= d * 0.9; if (p.x < X0 || p.x > X1) p.life = 0; }
      for (let i = 0; i < NP; i++) { const p = PP[i]; pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.life > 0 ? BY + 0.12 : -5; pPos[i * 3 + 2] = BZ; } pG.attributes.position.needsUpdate = true;
      tM[0].opacity = c.t1 ? 1 : 0.2; tM[1].opacity = c.t2 ? 1 : 0.2;
      if (I._g(d)) { for (let i = 0; i < ND.length; i++) { const st = ND[i].st; ledM[i].emissive.copy(st === 0 ? LC[0] : st === 1 ? LC[1] : LC[2]); ledM[i].color.copy(ledM[i].emissive); setL(lbl[i], `TEC ${ND[i].tec}`); }
        drawBoard(); const cv = P.cv || "load"; if (B.run && B.hist.length && (cv === "load" || cv === "tec")) { const h = B.hist[B.hist.length - 1]; if (h !== I._lh) { I._lh = h; if (cv === "load") X.plot(0, h[0], h[1]); else { X.plot(0, h[0], h[2]); X.plot(1, h[0], h[3]); } } } }
    },
    _g: gate(4),
    read() { const c = cfg(); return [["Шин t", nf(B.t / 1000, 1), "мс"], ["Ачаалал", nf(B.ld, 1), "%"], ["Фрейм / алдаа", `${B.frames} / ${B.errs}`], ["Резистор / R_омм", `${PH.nT} / ${PH.Rm >= 1000 ? nf(PH.Rm / 1000, 1) + " кОм" : nf(PH.Rm, 1) + " Ом"}`], ["τ = R·C", nf(PH.tau * 1e9, 0), "нс"], ["V_diff(SP) рецессив", nf(PH.vsp + Math.max(0, PH.ring), 2), "В"], ["ABS TEC / REC", `${ND[2].tec} / ${ND[2].rec}`], ["Бит хугацаа", nf(1e6 / (c.br * 1000), 2), "мкс"]]; },
    // busy: шин өөрөө тасралтгүй ажилладаг тул зөвхөн удирдагчийн өөрчлөлтийн дараах ≈ 6 с, мөн алдааны тоолуур өсөж буй (≤ 30 с) үйл явцын үед true
    busy: () => B.run && nowS() < busyTo,
    snap: () => ({ seed, run: B.run, t: Math.round(B.t), nd: ND.map((n) => [n.tec, n.rec, n.st]), fr: B.frames, er: B.errs, al: B.arbLoss, ld: +B.ld.toFixed(2), arb: arb ? [arb.a, arb.b] : null, om: omV == null ? null : +omV.toFixed(2) }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (+s.seed >>> 0) || seed;
      if (sd !== seed) { seed = sd; resetAll(); } // seed өөрчлөгдсөн үед л шинээр эхэлнэ; бусад үед өөрийн шинийг удирдагчийн цагт шилжүүлж үргэлжлүүлнэ
      shiftT(num(s.t, 0, 1e12, B.t) - B.t);
      if (Array.isArray(s.nd)) s.nd.slice(0, ND.length).forEach((a, i) => { if (!Array.isArray(a)) return; ND[i].tec = Math.round(num(a[0], 0, 300, ND[i].tec)); ND[i].rec = Math.round(num(a[1], 0, 255, ND[i].rec)); ND[i].st = clamp(a[2] | 0, 0, 2); });
      B.frames = num(s.fr, 0, 1e9, B.frames); B.errs = num(s.er, 0, 1e9, B.errs); B.arbLoss = num(s.al, 0, 1e9, B.arbLoss); B.ld = num(s.ld, 0, 100, B.ld); lastErrs = B.errs;
      if (Array.isArray(s.arb) && s.arb.length === 2) { const a = clamp(Math.round(num(s.arb[0], 0, 2047, 0)), 0, 2047), b = clamp(Math.round(num(s.arb[1], 0, 2047, 0)), 0, 2047); if (!arb || arb.a !== a || arb.b !== b) arb = mkArb(a, b); } else if (s.arb === null) arb = null;
      const om = s.om == null ? null : num(s.om, 0, 1e7, null); if (om !== omV) { omV = om; drawOhm(); }
      if (typeof s.run === "boolean" && s.run !== B.run) { B.run = s.run; X.act("run", { n: B.run ? "Шин зогсоох" : "Шин ажиллуулах", icon: B.run ? "pause" : "play" }); }
      if (!B.run) drawBoard(); // ажиллаж буй үед самбарыг tick 4 Гц-ээр зурна (load хөнгөн)
    },
    dispose() { hG.dispose(); lG.dispose(); pG.dispose(); pM.dispose(); hm.dispose(); },
  };
  const LC = [X.col("#22c55e"), X.col("#facc15"), X.col("#ef4444")];
  return I;
};

L.sim("aelec", (X, mode, sub) => (M[mode] || M.wiring)(X, sub));
})();
