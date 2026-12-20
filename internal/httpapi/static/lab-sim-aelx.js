/* surgalt.mn — лабораторийн хөдөлгүүр «aelx»: автомашины цахилгаан, электроник — 2-р хөдөлгүүр (их сургуулийн «Автомашины цахилгаан,
   электрон тоноглол», «Техник оношилгоо», «Цахилгаан ба эрлийз тээврийн хэрэгсэл» хөтөлбөрийн түвшин). aelec-ээс ялгаатай өнцөг:
   sens   — мэдрэгчийн стенд: NTC (ECT) Стейнхарт–Харт 3 цэгийн тохируулга ба хос мужтай pull-up, MAP-ийн ratiometric шугаман шинж
            (өндөрлөгийн BARO), 60−2 шүдэт дугуйн индуктив (далайц ~ n, завсар) ба Холл мэдрэгч, хос замтай TPS (A+B = 5 В зөрүүний шалгалт,
            замын элэгдэл), цирконы λ-зонд (Нернст + CO/O₂ тэнцвэр, R_i(T), халаагч); утасны гэмтэл → ECU-ийн муж шалгалт, debounce,
            SAE J2012 DTC, орлуулах утга (fail-safe), нуугдмал гэмтлийн онош
   charge — цэнэглэх систем: сарвуут роторт генератор (ханалттай Φ(I_f), E ~ n·Φ, коммутацийн реактив X_s = ωL_s) → 6 импульсийн гүүр,
            I(n) шинж 13.5 В-д (ISO 8854 зарчим), тохируулагчийн PI ба T-ийн нөхөлт, B+ пульсаци (6f), диод тасрах/богиносох, сул оосор;
            хүчилт-хар тугалган АКБ: эс бүрийн нягт (ареометр, T-ийн засвар), OCV = Σ(SG + 0.84), гадаргуугийн цэнэг, SAE J537 CCA сорил
            (−18 °C, 30 с, ≥ 7.2 В), цахилгааны баланс (жолоодлогын профайл)
   obd    — OBD-II оношилгоо (SAE J1979 / ISO 15031): Mode 01 PID, 02 freeze frame, 03/07 DTC, 04 арилгах, 06 мониторын үр дүн; бэлэн
            байдлын монитор ба идэвхжих нөхцөл, 2 аяллын логик, MIL; seeded гэмтэл (вакуум алдагдал, MAF бохирдол, удаан λ-зонд, ороомог/лаа,
            термостат) → STFT/LTFT (сул явалт ба ачаалал), гал алдалтын тоолуур, таамаглал → сорил (утаа, MAF ↔ тооцоо, λ хариу, ороомог
            солих, IR) → засвар → drive cycle-ээр баталгаажуулах, буруу эд ангийн зардал
   ev     — HV батарейн систем: 96s эс (OCV(SOC) + R), идэвхгүй тэнцвэржүүлэлт, SOC = кулон тоолол + OCV засвар, BMS-ийн хязгаар;
            контакторын дараалал ба precharge τ = R·C (95 % ≈ 3τ, цохилт гүйдэл, гагнагдалт), тусгаарлагын хяналт ≥ 500 Ом/В (UN R100
            Хавсралт 4A маягийн хэмжилт, ISO 6469-3), HVIL, идэвхтэй/идэвхгүй цэнэг алдалт, LOTO ба «хүчдэлгүйг баталгаажуулах»
            (live–dead–live); PMSM-ийн моментын удирдлага, SVPWM ↔ SPWM, сул соронзон бүс, regen-ийн хязгаар (SOC, T)
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32. Канвасыг ≤ 10 Гц-ээр
   л зурна; tick дотор геометр, материал үүсгэхгүй. Норматив, загварын бүх тоо — сургалтын утга (тодорхой үйлдвэрлэгчийн паспорт биш). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const pickOf = (tbl, k, d) => (Object.prototype.hasOwnProperty.call(tbl, k) ? k : d);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hex2 = (v) => (v & 255).toString(16).toUpperCase().padStart(2, "0");
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
// own() — өөрчлөгддөг (emissive, opacity, өнгө) материал: X.mat нь хуваалцсан кэш тул түүнийг өөрчилж болохгүй
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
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
const low = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
// материалын өнгийг cmap(t)-ээр (sRGB → шугаман) — tick дотор шинэ объектгүй
const setCm = (m, t, b) => { cmap(t, b); m.setRGB(s2l(b[0]), s2l(b[1]), s2l(b[2])); };
function cmap(t, out) { t = clamp(t, 0, 1); const S = [[0.19, 0.27, 0.73], [0.12, 0.62, 0.92], [0.16, 0.80, 0.55], [0.75, 0.88, 0.22], [0.98, 0.70, 0.13], [0.86, 0.18, 0.12]];
  const f = t * (S.length - 1), i = Math.min(S.length - 2, Math.floor(f)), u = f - i; out[0] = lerp(S[i][0], S[i + 1][0], u); out[1] = lerp(S[i][1], S[i + 1][1], u); out[2] = lerp(S[i][2], S[i + 1][2], u); return out; }
// хүснэгтийн шугаман интерполяц: tab = [[x, y], …] (x өсөх)
function tabI(tab, x) { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) return lerp(tab[i - 1][1], tab[i][1], (x - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0])); return tab[tab.length - 1][1]; }
function tabInv(tab, y) { if (y <= tab[0][1]) return tab[0][0]; for (let i = 1; i < tab.length; i++) if (y <= tab[i][1]) return lerp(tab[i - 1][0], tab[i][0], (y - tab[i - 1][1]) / Math.max(1e-9, tab[i][1] - tab[i - 1][1])); return tab[tab.length - 1][0]; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px) => `700 ${px}px ui-monospace, Menlo, Consolas, monospace`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// wrapLines — measureText-ээр үгээр мөр хуваана (ганц урт үгийг «…»-ээр таслана)
function wrapLines(c, s, maxW, font) {
  c.font = font; const out = []; let cur = "";
  for (const w of String(s).split(" ")) { const t = cur ? cur + " " + w : w; if (!cur || c.measureText(t).width <= maxW) cur = t; else { out.push(cur); cur = w; } }
  if (cur) out.push(cur);
  return out.map((l) => { if (c.measureText(l).width <= maxW) return l; let x = l; while (x.length > 1 && c.measureText(x + "…").width > maxW) x = x.slice(0, -1); return x + "…"; });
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
// хар фонтой графикийн өнгөний тохиргоо
const DK = { bg: "#111827", grid: "#1f2937", fg: "#cbd5e1", lc: "#cbd5e1" };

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
// заагч багаж: 270° шкал; нүүр +z тийш → {g, set(v)}; тусдаа текстур/материал — dispose() шаардлагатай
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max ?? 250, min = o.min || 0, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256), span = max - min;
  c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const st = o.step || span / 5;
  if (o.red != null) { c.strokeStyle = "#ef4444"; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 108, (-225 + 270 * (o.red - min) / span) * D2R, 45 * D2R); c.stroke(); }
  for (let v = min; v <= max + 1e-9; v += st / 5) { const a = (-135 + 270 * (v - min) / span) * D2R, maj = Math.abs((v - min) / st - Math.round((v - min) / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(22, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = min; v <= max + 1e-9; v += st) { const a = (-135 + 270 * (v - min) / span) * D2R; c.fillText(String(+v.toFixed(2)), Math.sin(a) * 78, -Math.cos(a) * 78); }
  c.font = F(20, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "", 0, 52);
  const tex = ctex(cv), fm = new T.MeshBasicMaterial({ map: tex, toneMapped: false }), fg = new T.CircleGeometry(r * 0.93, 40), face = new T.Mesh(fg, fm); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018 * r / 0.3, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  return { g, set(v) { const cur = clamp(fin(v, min), min - 0.02 * span, max + 0.04 * span); needle.rotation.z = -(-135 + 270 * (cur - min) / span) * D2R; }, dispose() { tex.dispose(); fm.dispose(); fg.dispose(); ng.dispose(); } };
}
// дарах бай: харагдахгүй (opacity 0) бөмбөрцөг — нэг хуруугаар дарахад ≥ 0.4 дм
const hitMat = () => new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
function hitBall(X, r, shared) { const m = new T.Mesh(new T.SphereGeometry(r, 10, 8), shared); m.renderOrder = 5; return m; }

const M = {};

/* ======================= sens — автомашины мэдрэгчийн стенд: шинж, утасны гэмтэл, ECU-ийн хариу ======================= */
const SNK = { ntc: "ECT (NTC)", map: "MAP", ckp: "CKP: индуктив/Холл", tps: "TPS (хос зам)", o2: "λ-зонд (ZrO₂)" };
const SWF = { none: "Гэмтэлгүй", open: "Сигнал тасарсан", sg: "Сигнал → масс", sv: "Сигнал → 5 В", hr: "Холбогч R ≈ 1.5 кОм" };
const SHID = { rand: "Санамсаргүй (нууц)", none: "Гэмтэлгүй", ect: "ECT холбогч исэлдсэн", map: "MAP-ийн масс муу", gap: "CKP завсар их", tps: "TPS замын элэгдэл", o2h: "λ халаагч тасарсан" };
const SDTC = { P0117: "ECT хэлхээ — бага оролт", P0118: "ECT хэлхээ — өндөр оролт", P0107: "MAP хэлхээ — бага", P0108: "MAP хэлхээ — өндөр", P0335: "CKP «A» — дохиогүй", P0336: "CKP «A» — муж/гүйцэтгэл",
  P0122: "TPS «A» — бага", P0123: "TPS «A» — өндөр", P0222: "TPS «B» — бага", P0223: "TPS «B» — өндөр", P2135: "TPS A/B зөрүү", P0131: "λ B1S1 — бага хүчдэл", P0132: "λ B1S1 — өндөр хүчдэл", P0134: "λ B1S1 — идэвхгүй", P0135: "λ B1S1 халаагч" };
const SOWN = { P0117: "ntc", P0118: "ntc", P0107: "map", P0108: "map", P0335: "ckp", P0336: "ckp", P0122: "tps", P0123: "tps", P0222: "tps", P0223: "tps", P2135: "tps", P0131: "o2", P0132: "o2", P0134: "o2", P0135: "o2" };
// Стейнхарт–Харт: 1/T = A + B·lnR + C·(lnR)³ — 3 цэгээс шийднэ (Крамерын дүрэм)
function shFit(p) {
  const a = p.map(([Tc, R]) => { const l = Math.log(R); return [1, l, l * l * l, 1 / (Tc + 273.15)]; });
  const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det3(a.map((r) => r.slice(0, 3))); if (!Number.isFinite(D) || Math.abs(D) < 1e-30) return null;
  const col = (k) => det3(a.map((r) => r.slice(0, 3).map((v, j) => (j === k ? r[3] : v)))) / D;
  return [col(0), col(1), col(2)];
}
const shT = (c, R) => 1 / (c[0] + c[1] * Math.log(R) + c[2] * Math.log(R) ** 3) - 273.15;
function shR(c, Tc) { const [A, B, C] = c, y = (A - 1 / (Tc + 273.15)) / C, x = Math.sqrt((B / (3 * C)) ** 3 + y * y / 4); return Math.exp(Math.cbrt(x - y / 2) - Math.cbrt(x + y / 2)); }
// сургалтын ECT мэдрэгч: −20 °C 15.4 кОм, 20 °C 2.5 кОм, 100 °C 186 Ом (паспорт биш)
const SH0 = shFit([[-20, 15400], [20, 2500], [100, 186]]);
const RHI = 3480, RLO = 3480 * 348 / (3480 + 348); // хос мужтай pull-up: хүйтэнд 3.48 кОм, халуунд ∥ 348 Ом
// λ-зонд: Нернст U = RT/(4F)·ln(0.209/p_O₂); электрод дээр CO + ½O₂ ⇌ CO₂ тэнцвэр (ΔG° ≈ −282.4 + 0.0868·T кЖ/моль)
function nernst(lam, Tk) {
  const a = 0.003 + 0.209 * Math.max(0, lam - 1) / lam, b = 0.006 + 0.35 * Math.max(0, 1 - lam), Kp = Math.exp((282400 - 86.8 * Tk) / (8.314 * Tk));
  const pO2 = Math.max(0, a - b / 2) + (0.13 / (Kp * Math.max(1e-6, b - 2 * a))) ** 2;
  return clamp(8.314 * Tk / (4 * 96485) * Math.log(0.209 / Math.max(1e-30, pO2)), -0.05, 1.1);
}
// 60−2 шүдэт дугуйн соронзон дамжуулалтын уламжлал (шүдний Гауссын «товгор»): индуктив ЦХХ ~ −dP/dθ
function vrShape(th) {
  const pitch = TAU / 60, w = 0.42 * pitch, k0 = Math.round(th / pitch); let d = 0;
  for (let k = k0 - 2; k <= k0 + 2; k++) { const kk = ((k % 60) + 60) % 60; if (kk >= 58) continue; const x = (th - k * pitch) / w; d += -2 * x / w * Math.exp(-x * x); }
  return -d * w * 1.45;
}
function hallShape(th) { const pitch = TAU / 60, k = Math.round(th / pitch), kk = ((k % 60) + 60) % 60; return kk < 58 && Math.abs(th - k * pitch) < pitch * 0.25 ? 1 : 0; }

M.sens = (X) => {
  const P = X.p; let seed = newSeed();
  const S = { Tb: 20, Ts: 20, p: 86.5, n: 0, th: 0, vth: 0, o2mn: 9, o2mx: -9, o2w: 0, al: 0, lam: 1, Tsen: 200, o2: 0.45, t: 0, hot: false, wf: null, hid: "none", deb: {}, dtc: [], buf: new Float32Array(300), bi: 0, bt: 0, pts: { ntc: [], map: [], ckp: [], tps: [], o2: [] }, ntcPts: [], sw: null, tol: 1, diag: null, fit: null, rec: [] };
  const cfg = () => ({ sn: pickOf(SNK, P.sn, "ntc"), tb: num(P.tb, -30, 130, 20), alt: pickOf({ sea: 1, ub: 1 }, P.alt, "ub"), vac: num(P.vac, 0, 80, 0), vref: num(P.vref, 4.8, 5.2, 5.0), n: num(P.n, 0, 6000, 800), gap: num(P.gap, 0.3, 2.0, 0.8), ckt: pickOf({ vr: 1, hall: 1 }, P.ckt, "vr"),
    al: num(P.al, 0, 100, 0), lam: num(P.lam, 0.8, 1.2, 1.0), osc: !!P.osc, htr: !!P.htr, tex: num(P.tex, 150, 850, 350), dual: !!P.dual, wf: pickOf(SWF, P.wf, "open"), acc: num(P.acc, 1, 10, 4) });
  function pickHid() { const k = pickOf(SHID, P.hid, "rand"); if (k !== "rand") return k; const r = rng(seed ^ 0x5e)(); return ["none", "ect", "map", "gap", "tps", "o2h"][Math.min(5, Math.floor(r * 6))]; }
  const baro = () => (cfg().alt === "sea" ? 101.3 : 86.5);
  const wfOn = (sn) => (S.wf && S.wf.sn === sn ? S.wf.k : "none");
  const gapEff = () => cfg().gap + (S.hid === "gap" ? 1.1 : 0);
  // ---- мэдрэгч бүрийн гаралт → ECU-ийн оролт (V) ба ECU-ийн тайлбар ----
  const R_ntc = (Tc) => shR(SH0, Tc) * S.tol;
  function inNtc() {
    const c = cfg(), f = wfOn("ntc"), Rs = R_ntc(S.Ts) + (S.hid === "ect" ? 1200 : 0) + (f === "hr" ? 1500 : 0), Rpu = c.dual && S.hot ? RLO : RHI;
    let u = f === "open" ? 5 : f === "sg" ? 0 : f === "sv" ? 5 : 5 * Rs / (Rs + Rpu); u = clamp(u, 0, 5);
    // ECU-ийн тайлбар: U → 5 В (тасархай / 5 В-д богино) ⇒ R → ∞ ⇒ хамгийн хүйтэн −40 °C (P0118); U → 0 (масс руу богино) ⇒ R → 0 ⇒ NTC-ийн хамгийн халуун +150 °C (P0117)
    const Rm = u >= 4.999 ? Infinity : Rpu * u / Math.max(1e-6, 5 - u), Te = !Number.isFinite(Rm) ? -40 : Rm <= 1 ? 150 : fin(shT(SH0, Rm), 150);
    return { u, Rs, Rpu, Rm, v: clamp(Te, -40, 150) };
  }
  function inMap() {
    const c = cfg(), f = wfOn("map"), us = c.vref * (0.01 * S.p - 0.12) + (S.hid === "map" ? 0.25 : 0);
    let u = f === "open" ? 0 : f === "sg" ? 0 : f === "sv" ? 5 : f === "hr" ? us * 47 / 48.5 : us; u = clamp(u, 0, 5);
    return { u, v: (u / c.vref + 0.12) / 0.01, vAbs: (u / 5 + 0.12) / 0.01 };
  }
  const vrAmp = () => { const c = cfg(), k = wfOn("ckp") === "hr" && c.ckt === "vr" ? 10 / 11.5 : 1; return 0.0075 * S.n * Math.exp(-(gapEff() - 0.5) / 0.6) * k; };
  function inCkp() {
    const c = cfg(), f = c.ckt === "vr" ? wfOn("ckp") : "none", fh = c.ckt === "hall" ? wfOn("ckp") : "none", A = vrAmp(), thr = 0.3;
    const vrOk = f !== "open" && f !== "sg" && f !== "sv" && A >= thr && S.n > 20, hallOk = fh !== "open" && fh !== "sg" && fh !== "sv" && gapEff() <= 1.6;
    const ok = c.ckt === "vr" ? vrOk : hallOk && S.n > 0.5, marg = c.ckt === "vr" && vrOk && A < 1.6 * thr;
    return { A, thr, ok, marg, v: ok ? S.n : 0, u: c.ckt === "vr" ? (vrOk ? A : 0) : fh === "open" || fh === "sv" ? 5 : fh === "sg" ? 0 : 5 };
  }
  function inTps() {
    const f = wfOn("tps"), wear = S.hid === "tps" && S.al > 18 && S.al < 21.5;
    let u1 = 0.5 + 0.04 * S.al, u2 = 4.5 - 0.04 * S.al; if (wear) u1 = 0.05;
    if (f === "open" || f === "sg") u1 = 0; else if (f === "sv") u1 = 5; else if (f === "hr") u1 *= 47 / 48.5;
    return { u: u1, u1, u2, v: (u1 - 0.5) / 0.04, v2: (4.5 - u2) / 0.04 };
  }
  function inO2() {
    const f = wfOn("o2"), Ri = 250 * Math.exp(11000 * (1 / (S.Tsen + 273.15) - 1 / 1073)) + (f === "hr" ? 1500 : 0), Rb = 470e3;
    let u = (S.o2 / Ri + 0.45 / Rb) / (1 / Ri + 1 / Rb);
    if (f === "open") u = 0.45; else if (f === "sg") u = 0; else if (f === "sv") u = 5;
    return { u, Ri, v: u > 0.6 ? "баян" : u < 0.3 ? "ядуу" : "—" };
  }
  const IN = { ntc: inNtc, map: inMap, ckp: inCkp, tps: inTps, o2: inO2 };
  // ---- ECU: муж шалгалт + debounce → DTC (идэвхтэй / хадгалсан) ----
  function setCode(code, on, dt, lim) { const d = S.deb; d[code] = on ? (d[code] || 0) + dt : 0; let e = S.dtc.find((x) => x.c === code);
    if (on && d[code] >= lim) { if (!e) { if (S.dtc.length >= 12) S.dtc.shift(); e = { c: code, act: true, t: +S.t.toFixed(1) }; S.dtc.push(e); X.note(`ECU: ${code} — ${SDTC[code]}`, true); } e.act = true; }
    else if (!on && e) e.act = false; }
  function ecu(dt) {
    const c = cfg(), a = inNtc(), m = inMap(), k = inCkp(), t = inTps(), o = inO2();
    setCode("P0117", a.u < 0.15, dt, 0.5); setCode("P0118", a.u > 4.85, dt, 0.5);
    if (c.dual) { if (!S.hot && a.v > 55 && a.u < 4.85) S.hot = true; else if (S.hot && (a.v < 45 || a.u > 4.85)) S.hot = false; } else S.hot = false;
    setCode("P0107", m.u < 0.1, dt, 0.5); setCode("P0108", m.u > 4.9, dt, 0.5);
    setCode("P0335", S.n > 100 && !k.ok, dt, 1.0); setCode("P0336", k.marg && S.n > 100, dt, 1.5);
    setCode("P0122", t.u1 < 0.2, dt, 0.1); setCode("P0123", t.u1 > 4.8, dt, 0.5); setCode("P0222", t.u2 < 0.2, dt, 0.5); setCode("P0223", t.u2 > 4.8, dt, 0.5);
    setCode("P2135", t.u1 >= 0.2 && t.u1 <= 4.8 && Math.abs(t.u1 + t.u2 - 5) > 0.3, dt, 0.2);
    // идэвхжилт: битүү контурыг дуурайсан λ-хэлбэлзэлтэй үед 2 с-ийн цонхонд U-ийн далайц ≥ 0.15 В байх ёстой
    S.o2mn = Math.min(S.o2mn, o.u); S.o2mx = Math.max(S.o2mx, o.u); S.o2w += dt; if (S.o2w >= 2) { S.o2in = c.osc && o.u < 1.2 && S.o2mx - S.o2mn < 0.15; S.o2w = 0; S.o2mn = 9; S.o2mx = -9; }
    setCode("P0131", o.u < 0.03, dt, 2); setCode("P0132", o.u > 1.2, dt, 0.5); setCode("P0134", !!S.o2in, dt, 4); setCode("P0135", c.htr && S.hid === "o2h", dt, 2);
  }
  const act = (sn) => S.dtc.some((e) => e.act && SOWN[e.c] === sn);
  function subst(sn) {
    if (!act(sn)) return "";
    if (sn === "ntc") return "ECT-ийн орлуулах утга ≈ 80 °C (IAT ба хугацааны загвар), хөргөлтийн сэнс байнга асна";
    if (sn === "map") return "MAP-ийн орлуулах: α-N (TPS ба эргэлтээр тооцоолсон ачаалал)";
    if (sn === "ckp") return "Орлуулах утгагүй: асаалт, цацалт хийгдэхгүй (хөдөлгүүр асахгүй)";
    if (sn === "tps") return S.dtc.some((e) => e.act && e.c === "P2135") || S.dtc.some((e) => e.act && (e.c === "P0222" || e.c === "P0223")) && S.dtc.some((e) => e.act && (e.c === "P0122" || e.c === "P0123")) ? "Limp-home: дроссель пүршээр ≈ 7 %, n ≤ 1500" : "Нөгөө замаар ажиллана, чадал хязгаарлагдсан";
    return "Нээлттэй контур (λ-засваргүй), λ-мониторыг хориглоно";
  }

  /* ---- 3D: стенд ---- */
  const hm = hitMat(), disp = [], gs = [];
  const bench = X.rbox(15.6, 0.2, 3.0, 0.05, "#d6d3d1", { r: 0.8 }); X.add(bench, 0, 0, 0.6);
  // 1) халаах ванн + NTC
  const bath = new T.Group(); X.add(bath, -6.2, 0.2, 0.6);
  const glassM = own(X, "#dbeafe", { op: 0.28, r: 0.1, side: 1 }); disp.push(glassM); const tank = boxC(X, 1.7, 1.5, 1.3, glassM); tank.position.y = 0.75; bath.add(tank);
  const liqM = own(X, "#60a5fa", { op: 0.7, r: 0.2 }); disp.push(liqM); const liq = boxC(X, 1.6, 1.15, 1.2, liqM); liq.position.y = 0.6; bath.add(liq);
  const coilM = own(X, "#7f1d1d", { e: "#ff4d1a", ei: 0, m: 0.6 }); disp.push(coilM); const coil = new T.Mesh(new T.TorusGeometry(0.42, 0.04, 8, 32), coilM); coil.rotation.x = Math.PI / 2; coil.position.y = 0.25; bath.add(coil);
  const ntcB = cylA(X, 0.09, 1.1, X.mat("#b45309", { m: 0.7, r: 0.3 }), "y", 16); ntcB.position.set(0.35, 1.05, 0); bath.add(ntcB); const ntcC = X.rbox(0.3, 0.26, 0.26, 0.04, "#111827"); ntcC.position.set(0.35, 1.6, 0); bath.add(ntcC);
  const thr = cylA(X, 0.03, 1.3, "#e5e7eb", "y", 10); thr.position.set(-0.4, 1.0, 0.2); bath.add(thr);
  X.tag(tank, "Термостат ванн (гликоль): лавлах термометр, NTC ECT мэдрэгч (дарж сонгоно)", () => selectSn("ntc"));
  // 2) MAP + гар вакуум насос
  const mapB = X.rbox(0.8, 0.5, 0.6, 0.06, "#1f2937"); X.add(mapB, -3.9, 0.2, 0.9); X.tag(mapB, "MAP мэдрэгч (абсолют даралт, 3 утас: 5 В, сигнал, масс) — дарж сонгоно", () => selectSn("map"));
  const pump = new T.Group(); X.add(pump, -3.9, 0.2, -0.2); const pb = cylA(X, 0.18, 1.2, X.mat("#dc2626", { r: 0.45 }), "x", 16); pb.position.y = 0.2; pump.add(pb);
  const ph = cylA(X, 0.05, 0.8, "#9ca3af", "x", 8); ph.position.set(-0.8, 0.2, 0); pump.add(ph); X.tag(pb, "Гар вакуум насос (манометртэй)");
  X.g.add(X.tube([[-3.3, 0.4, -0.2], [-3.1, 0.7, 0.3], [-3.6, 0.55, 0.9]], 0.035, "#334155"));
  const vpost = X.cyl(0.04, 0.04, 0.35, "#64748b"); X.add(vpost, -3.9, 0.68, 0.95);
  const vg = gauge(X, { r: 0.36, min: 0, max: 110, step: 10, unit: "кПа абс" }); X.add(vg.g, -3.9, 1.38, 0.95); disp.push(vg);
  // 3) 60−2 шүдэт дугуй, индуктив ба Холл мэдрэгч
  const wh = new T.Group(); X.add(wh, -1.0, 1.6, 0.6); const disc = cylA(X, 0.9, 0.12, X.mat("#71717a", { m: 0.8, r: 0.3 }), "z", 40); wh.add(disc);
  const tg = new T.BoxGeometry(0.1, 0.14, 0.12), teeth = new T.InstancedMesh(tg, X.mat("#a1a1aa", { m: 0.85, r: 0.3 }), 58), m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3(1, 1, 1);
  for (let i = 0; i < 58; i++) { const a = i / 60 * TAU; e4.set(0, 0, a); q4.setFromEuler(e4); v4.set(-Math.sin(a) * 0.96, Math.cos(a) * 0.96, 0); m4.compose(v4, q4, s4); teeth.setMatrixAt(i, m4); } wh.add(teeth); disp.push(tg);
  const shaft = cylA(X, 0.06, 0.9, "#9ca3af", "z", 10); shaft.position.set(-1.0, 1.6, 0.15); X.g.add(shaft);
  const mot = cylA(X, 0.32, 0.8, X.mat("#1d4ed8", { r: 0.4 }), "z", 20); mot.position.set(-1.0, 1.6, -0.35); X.g.add(mot);
  const ped = X.box(0.5, 1.08, 0.5, "#475569"); X.add(ped, -1.0, 0.2, -0.35);
  const vr = cylA(X, 0.1, 0.4, X.mat("#111827", { r: 0.4 }), "y", 14); vr.position.set(-1.0, 0.36, 0.6); X.g.add(vr); X.tag(vr, "Индуктив (VR) эргэлтийн мэдрэгч: ороомог + соронз, 2 утас — дарж сонгоно", () => selectSn("ckp"));
  const hall = cylA(X, 0.09, 0.5, X.mat("#2563eb", { r: 0.4 }), "x", 14); hall.position.set(0.33, 1.6, 0.6); X.g.add(hall); X.tag(hall, "Холлын мэдрэгч (идэвхтэй, 3 утас, open-collector)", () => selectSn("ckp"));
  X.tag(disc, "60−2 шүдэт дугуй (58 шүд + 2 шүдгүй зай — TDC-ийн жишиг)", () => selectSn("ckp"));
  // 4) дроссель + TPS
  const tb = new T.Group(); X.add(tb, 1.9, 0.2, 0.6); const bore = cylA(X, 0.45, 0.5, X.mat("#cbd5e1", { m: 0.7, r: 0.3 }), "z", 28); bore.position.y = 1.0; tb.add(bore);
  const plate = cylA(X, 0.4, 0.03, X.mat("#e5e7eb", { m: 0.8, r: 0.2 }), "z", 28); plate.position.y = 1.0; tb.add(plate);
  const tps = X.rbox(0.4, 0.55, 0.3, 0.05, "#111827"); tps.position.set(0.6, 0.72, 0); tb.add(tps); X.tag(tps, "Хос замтай TPS (A: 0.5→4.5 В, B: 4.5→0.5 В) — дарж сонгоно", () => selectSn("tps"));
  const tbase = X.box(0.6, 0.75, 0.6, "#475569"); tb.add(tbase); X.tag(bore, "Электрон дроссель (ETC) — TPS-ийн шүүрдэлтийн сорил", () => selectSn("tps"));
  // 5) λ-зонд + калибровкийн шатаагч (λ тохируулдаг)
  const ex = new T.Group(); X.add(ex, 4.5, 0.2, 0.6); const pipe = cylA(X, 0.22, 1.8, X.mat("#78716c", { m: 0.6, r: 0.4 }), "x", 20); pipe.position.y = 0.9; ex.add(pipe);
  const flM = own(X, "#1e293b", { e: "#f97316", ei: 0.2 }); disp.push(flM); const fl = cylA(X, 0.2, 0.06, flM, "x", 20); fl.position.set(-0.92, 0.9, 0); ex.add(fl);
  const o2 = cylA(X, 0.07, 0.6, X.mat("#a3a3a3", { m: 0.8, r: 0.3 }), "y", 14); o2.position.set(0.3, 1.25, 0); ex.add(o2); const o2h = X.rbox(0.18, 0.18, 0.18, 0.03, "#111827"); o2h.position.set(0.3, 1.55, 0); ex.add(o2h);
  const exs = X.box(0.4, 0.7, 0.4, "#475569"); exs.position.set(0.5, 0, 0); ex.add(exs); X.tag(o2, "Цирконы λ-зонд (халаагчтай, 4 утас): Нернстийн эс — дарж сонгоно", () => selectSn("o2")); X.tag(pipe, "Калибровкийн шатаагчийн хоолой: λ ба яндангийн T-г тохируулна", () => selectSn("o2"));
  // сонгосон мэдрэгчийн тэмдэг
  const selM = own(X, "#facc15", { e: "#facc15", ei: 1.4 }); disp.push(selM); const selG = new T.TorusGeometry(0.55, 0.04, 8, 40); disp.push(selG); const sel = new T.Mesh(selG, selM); sel.rotation.x = Math.PI / 2; X.g.add(sel);
  const SELX = { ntc: [-6.2, 0.6], map: [-3.9, 0.9], ckp: [-1.0, 0.6], tps: [1.9, 0.6], o2: [4.5, 0.6] };
  // ECU симулятор + breakout box + осциллограф
  const ecuB = X.rbox(1.4, 0.4, 0.9, 0.06, "#0f766e"); X.add(ecuB, 6.6, 0.2, 0.9); X.tag(ecuB, "ECU симулятор: 5 В лавлах, pull-up/pull-down, АЦХ 10 бит, DTC-ийн логик");
  const bob = X.rbox(1.4, 0.3, 0.9, 0.06, "#f8fafc"); X.add(bob, 6.6, 0.6, 0.9); X.tag(bob, "Breakout box: сигналын утсыг таслах, масс/5 В руу богиносгох, цуваа R оруулах");
  const ledM = own(X, "#3f3f46", { e: "#ef4444", ei: 0 }); disp.push(ledM); const led = X.sphere(0.07, ledM); X.add(led, 7.1, 0.95, 1.2);
  [[-5.4, 2.0], [-3.5, 0.9], [-0.9, 0.35], [2.5, 1.0], [4.8, 1.8]].forEach(([x, y], i) => X.g.add(X.tube([[x, y, 0.6 + (i % 2) * 0.1], [lerp(x, 6.0, 0.5), 0.35, 1.9], [6.0, 0.55, 1.2]], 0.025, i % 2 ? "#334155" : "#64748b")));
  const bd = board(X, 8.6, 2.7, { y: 1.7, px: 1280 }); X.add(bd.g, 0.6, 0, -2.6); X.tag(bd.scr.mesh, "Осциллограф ба ECU-ийн өгөгдөл: дохио, уншсан утга, DTC, орлуулах утга");

  /* ---- дэлгэц ---- */
  const tmp = [];
  function drawScope() {
    const c = cfg(), sn = c.sn, inp = IN[sn]();
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); const sx = 10, sy = 38, sw = 780, sh = H - 60;
      let title = "", pts1 = tmp, pts2 = null; tmp.length = 0; let yr = [0, 5], xr = [0, 6], xl = "t, с", lines = [];
      if (sn === "ckp") {
        const A = vrAmp(), n = Math.max(1, S.n), Tr = 60 / n, span = 1.1 * Tr, isVR = c.ckt === "vr", f = wfOn("ckp"); xr = [0, span * 1000]; xl = "t, мс";
        const tooth = (S.th % TAU + TAU) % TAU;
        for (let i = 0; i <= 600; i++) { const tt = i / 600 * span, th = tooth + tt / Tr * TAU; let v = isVR ? A * vrShape(th) : (hallShape(th) ? 0.25 : 5);
          if (isVR && (f === "open" || f === "sg" || f === "sv" || S.n < 1)) v = f === "sv" ? 5 : 0; if (!isVR && (f === "open" || f === "sv" || gapEff() > 1.6)) v = 5; if (!isVR && f === "sg") v = 0; tmp.push([tt * 1000, v]); }
        const am = isVR ? Math.max(1, A * 1.3) : 6; yr = isVR ? [-am, am] : [-0.5, 6]; if (isVR) lines = [{ y: 0.3, c: "#f472b6" }, { y: -0.3, c: "#f472b6" }];
        title = `${isVR ? "Индуктив" : "Холл"}: n = ${nf(S.n, 0)} мин⁻¹, завсар ${nf(gapEff(), 2)} мм${isVR ? `, U_оргил ≈ ${nf(A, 2)} В (босго 0.3 В)` : ""}`;
      } else {
        const N = S.buf.length; for (let i = 0; i < N; i++) { const v = S.buf[(S.bi + i) % N]; tmp.push([i * 0.02, v]); }
        yr = sn === "o2" ? [-0.1, 1.2] : [-0.2, 5.2]; if (sn === "o2") lines = [{ y: 0.45, c: "#64748b" }];
        if (sn === "tps" && S.swData) { pts2 = S.swData.b; }
        title = sn === "ntc" ? `ECT: сигнал U (pull-up ${S.hot && c.dual ? "∥ 348 Ом" : "3.48 кОм"})` : sn === "map" ? `MAP: сигнал U, тэжээл ${nf(c.vref, 2)} В` : sn === "tps" ? (S.swData ? "TPS шүүрдэлт: A (шар) ба B (цэнхэр)" : "TPS A: сигнал U") : `λ-зонд: U, T_зонд ≈ ${nf(S.Tsen, 0)} °C`;
        if (sn === "tps" && S.swData) { tmp.length = 0; for (const p of S.swData.a) tmp.push(p); xr = [0, 6]; }
      }
      txt(g, title, sx, 18, { f: F(19, 800), c: "#e2e8f0" });
      const ser = [{ pts: pts1, c: "#facc15", w: 2.5 }]; if (pts2) ser.push({ pts: pts2, c: "#38bdf8", w: 2.5 });
      gplot(g, sx, sy, sw, sh, ser, { xr, yr, xl, yl: "U, В", fs: 17, lines, ...DK });
      // баруун тал: ECU
      const rx = 810; let y = 22; const L2 = (a, b, col) => { txt(g, a, rx, y, { f: F(18, 700), c: "#94a3b8" }); txt(g, b, W - 14, y, { f: F(19, 800), c: col || "#e2e8f0", a: "right" }); y += 27; };
      txt(g, `ECU: ${SNK[sn]}`, rx, y, { f: F(20, 800), c: "#f8fafc" }); y += 30;
      if (sn === "ntc") { L2("T ванн / мэдрэгч", `${nf(S.Tb, 1)} / ${nf(S.Ts, 1)} °C`); L2("R мэдрэгч", inp.Rs >= 1000 ? nf(inp.Rs / 1000, 2) + " кОм" : nf(inp.Rs, 0) + " Ом"); L2("U оролт", nf(inp.u, 3) + " В"); L2("ECU-ийн T", nf(inp.v, 1) + " °C", Math.abs(inp.v - S.Ts) > 3 ? "#fca5a5" : "#86efac"); }
      else if (sn === "map") { L2("p абс (BARO " + nf(baro(), 1) + ")", nf(S.p, 1) + " кПа"); L2("U сигнал", nf(inp.u, 3) + " В"); L2("ECU (ratiometric)", nf(inp.v, 1) + " кПа", Math.abs(inp.v - S.p) > 2 ? "#fca5a5" : "#86efac"); L2("5.00 В гэж үзвэл", nf(inp.vAbs, 1) + " кПа"); }
      else if (sn === "ckp") { L2("n дугуй", nf(S.n, 0) + " мин⁻¹"); L2("f шүд", nf(S.n / 60 * 60, 0) + " Гц"); L2("Синхрон (60−2)", inp.ok ? (inp.marg ? "тогтворгүй" : "OK") : "алга", inp.ok && !inp.marg ? "#86efac" : "#fca5a5"); L2("ECU n", nf(inp.v, 0) + " мин⁻¹"); }
      else if (sn === "tps") { L2("α дроссель", nf(S.al, 1) + " %"); L2("U_A / U_B", `${nf(inp.u1, 2)} / ${nf(inp.u2, 2)} В`); L2("U_A + U_B", nf(inp.u1 + inp.u2, 2) + " В", Math.abs(inp.u1 + inp.u2 - 5) > 0.3 ? "#fca5a5" : "#86efac"); L2("ECU α (A/B)", `${nf(inp.v, 1)} / ${nf(inp.v2, 1)} %`); }
      else { L2("λ / T_яндан", `${nf(S.lam, 3)} / ${nf(c.tex, 0)} °C`); L2("U_Нернст / U_оролт", `${nf(S.o2, 3)} / ${nf(inp.u, 3)} В`); L2("R_i (ZrO₂)", inp.Ri > 1e5 ? nf(inp.Ri / 1e3, 0) + " кОм" : nf(inp.Ri, 0) + " Ом"); L2("ECU", inp.v); }
      y += 6; txt(g, "DTC (идэвхтэй ● / хадгалсан ○):", rx, y, { f: F(18, 800), c: "#e2e8f0" }); y += 26;
      if (!S.dtc.length) { txt(g, "алга", rx, y, { f: F(18, 700), c: "#86efac" }); y += 24; }
      for (const e of S.dtc.slice(-5)) { txt(g, `${e.act ? "●" : "○"} ${e.c} ${SDTC[e.c]}`, rx, y, { f: F(17, 700), c: e.act ? "#fca5a5" : "#94a3b8" }); y += 23; }
      const sb = subst(sn); if (sb) { const wds = sb.split(" "); let ln = "", yy = H - 52; g.fillStyle = "#7c2d12"; g.fillRect(rx - 6, yy - 16, W - rx, 56); for (const w of wds) { if ((ln + " " + w).length > 44) { txt(g, ln, rx, yy, { f: F(17, 700), c: "#fde68a" }); yy += 22; ln = w; } else ln = ln ? ln + " " + w : w; } txt(g, ln, rx, yy, { f: F(17, 700), c: "#fde68a" }); }
    });
  }
  function setChart() {
    const c = cfg(), sn = c.sn, pts = S.pts[sn]; X.plotClear();
    if (sn === "ntc") { X.chartCfg({ x: "T, °C", y: "U, В", type: "both", logy: false, xr: [-40, 130], yr: [0, 5], lines: [], series: [{ n: "3.48 кОм pull-up", c: "#94a3b8" }, { n: "Хос муж (∥ 348 Ом > 55 °C)", c: "#16a34a" }, { n: "Хэмжсэн", c: "#e11d48" }] });
      const a = [], b = []; for (let Tc = -40; Tc <= 130; Tc += 5) { const R = R_ntc(Tc); a.push([Tc, +(5 * R / (R + RHI)).toFixed(3)]); b.push([Tc, +(5 * R / (R + (Tc > 55 ? RLO : RHI))).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (sn === "map") { X.chartCfg({ x: "p абс, кПа", y: "U, В", type: "both", logy: false, xr: [10, 110], yr: [0, 5], lines: [{ x: baro(), n: "BARO", c: "#f59e0b" }], series: [{ n: `Шинж (V_s = ${nf(c.vref, 2)} В)`, c: "#2563eb" }, { n: "Хэмжсэн", c: "#e11d48" }] });
      X.plotSet(0, [[15, +(c.vref * (0.15 - 0.12)).toFixed(3)], [110, +(c.vref * (1.1 - 0.12)).toFixed(3)]]); }
    else if (sn === "ckp") { X.chartCfg({ x: "n, мин⁻¹", y: "U_оргил, В", type: "both", logy: true, xr: [50, 6000], yr: [0.02, 60], lines: [{ y: 0.3, n: "босго 0.3 В", c: "#e11d48" }], series: [{ n: `VR, завсар ${nf(gapEff(), 1)} мм`, c: "#2563eb" }, { n: "VR, завсар 0.5 мм", c: "#94a3b8" }, { n: "Хэмжсэн", c: "#e11d48" }] });
      const a = [], b = []; for (const n of [50, 100, 150, 200, 300, 500, 800, 1200, 2000, 3000, 4500, 6000]) { a.push([n, +(0.0075 * n * Math.exp(-(gapEff() - 0.5) / 0.6)).toPrecision(3)]); b.push([n, +(0.0075 * n).toPrecision(3)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (sn === "tps") { X.chartCfg({ x: "α, %", y: "U, В", type: "both", logy: false, xr: [0, 100], yr: [0, 5], lines: [], series: [{ n: "Зам A", c: "#ca8a04" }, { n: "Зам B", c: "#0284c7" }, { n: "Хэмжсэн A", c: "#e11d48" }] });
      X.plotSet(0, [[0, 0.5], [100, 4.5]]); X.plotSet(1, [[0, 4.5], [100, 0.5]]); }
    else { X.chartCfg({ x: "λ", y: "U, В", type: "both", logy: false, xr: [0.8, 1.2], yr: [-0.05, 1.0], lines: [{ x: 1, n: "λ = 1", c: "#64748b" }], series: [{ n: `Нернст, ${nf(S.Tsen, 0)} °C`, c: "#2563eb" }, { n: "Нернст, 800 °C", c: "#94a3b8" }, { n: "Хэмжсэн (ECU оролт)", c: "#e11d48" }] });
      const a = [], b = []; for (let l = 0.8; l <= 1.2001; l += 0.005) { a.push([+l.toFixed(3), +nernst(l, S.Tsen + 273.15).toFixed(3)]); b.push([+l.toFixed(3), +nernst(l, 1073).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); }
    X.plotSet(sn === "map" ? 1 : 2, pts.slice());
  }
  function measure() {
    const c = cfg(), sn = c.sn, inp = IN[sn](); let phys, xv, yv, ecuS, extra = "";
    if (sn === "ntc") { phys = `T = ${nf(S.Ts, 1)} °C`; xv = +S.Ts.toFixed(1); yv = +inp.u.toFixed(3); ecuS = `${nf(inp.v, 1)} °C`; extra = `R = ${inp.Rs >= 1000 ? nf(inp.Rs / 1000, 3) + " кОм" : nf(inp.Rs, 1) + " Ом"}`;
      if (S.ntcPts.length >= 40) S.ntcPts.shift(); S.ntcPts.push([+S.Ts.toFixed(2), +inp.Rs.toFixed(1)]); }
    else if (sn === "map") { phys = `p = ${nf(S.p, 1)} кПа`; xv = +S.p.toFixed(1); yv = +inp.u.toFixed(3); ecuS = `${nf(inp.v, 1)} кПа`; extra = `V_s = ${nf(c.vref, 2)} В`; }
    else if (sn === "ckp") { phys = `n = ${nf(S.n, 0)} мин⁻¹`; xv = Math.max(50, Math.round(S.n)); yv = c.ckt === "vr" ? +Math.max(0.02, vrAmp()).toPrecision(3) : 5; ecuS = inp.ok ? `${nf(inp.v, 0)} мин⁻¹` : "синхронгүй"; extra = `${c.ckt === "vr" ? "U_оргил" : "Холл"}, завсар ${nf(gapEff(), 2)} мм`; }
    else if (sn === "tps") { phys = `α = ${nf(S.al, 1)} %`; xv = +S.al.toFixed(1); yv = +inp.u1.toFixed(3); ecuS = `${nf(inp.v, 1)} %`; extra = `U_B = ${nf(inp.u2, 3)} В, Σ = ${nf(inp.u1 + inp.u2, 2)} В`; }
    else { phys = `λ = ${nf(S.lam, 3)}`; xv = +S.lam.toFixed(3); yv = +inp.u.toFixed(3); ecuS = inp.v; extra = `T_зонд ${nf(S.Tsen, 0)} °C, R_i ${inp.Ri > 1e5 ? nf(inp.Ri / 1e3, 0) + " кОм" : nf(inp.Ri, 0) + " Ом"}`; }
    const arr = S.pts[sn]; if (arr.length >= 60) arr.shift(); arr.push([xv, yv]);
    const codes = S.dtc.filter((e) => e.act && SOWN[e.c] === sn).map((e) => e.c).join(", ") || "OK";
    X.row([SNK[sn], phys, +inp.u.toFixed(3), ecuS, extra, codes + (wfOn(sn) !== "none" ? ` (${SWF[wfOn(sn)]})` : "")]);
    setChart(); if (arr.length >= 5) X.step(0);
  }
  // автомат шүүрдэлт: физик хэмжигдэхүүнийг алхмаар өөрчилж тогтворжсоны дараа бүртгэнэ (цэгийн тоо ≤ 15)
  const SWL = { ntc: [-20, 0, 20, 40, 60, 80, 100, 120], map: [0, 10, 20, 30, 40, 50, 60, 70], ckp: [60, 100, 150, 200, 300, 500, 1000, 2000, 4000, 6000], o2: [0.9, 0.94, 0.97, 0.99, 1.0, 1.01, 1.03, 1.06, 1.1] };
  function startSweep() {
    const sn = cfg().sn; if (S.sw) { S.sw = null; X.act("sw", { n: "Автомат шүүрдэлт", icon: "play" }); X.note("Шүүрдэлт зогслоо"); return; }
    if (sn === "tps") { S.sw = { sn, i: 0, t: 0, tps: true }; S.swData = { a: [], b: [] }; }
    else { if (sn === "o2" && S.Tsen < 350) X.note("λ-зонд хүйтэн (< 350 °C) — халаагч асаах эсвэл T_яндан нэмнэ үү", true); S.sw = { sn, i: 0, t: 0, list: SWL[sn].slice(0, 15) }; }
    X.act("sw", { n: "Шүүрдэлт зогсоох", icon: "stop" });
  }
  function swTarget() { const w = S.sw; if (!w || w.tps) return null; return w.list[w.i]; }
  function swTick(h) {
    const w = S.sw; if (!w) return; w.t += h;
    if (w.tps) { const ph = w.t / 3, a = ph <= 1 ? ph * 100 : Math.max(0, (2 - ph) * 100); S.al = clamp(a, 0, 100); if (w.t - (w.lt || 0) >= 0.02 && S.swData.a.length < 320) { w.lt = w.t; const t = inTps(); S.swData.a.push([+w.t.toFixed(2), +t.u1.toFixed(3)]); S.swData.b.push([+w.t.toFixed(2), +t.u2.toFixed(3)]); }
      if (w.t >= 6) { S.sw = null; X.act("sw", { n: "Автомат шүүрдэлт", icon: "play" }); const drop = S.swData.a.some((p, i) => i > 2 && p[1] < 0.3 && S.swData.a[i - 1][1] > 0.4); X.note(drop ? "Шүүрдэлтэд A замын тасалдал илэрлээ!" : "Шүүрдэлт: тасалдалгүй", drop); X.row(["TPS шүүрдэлт", "α 0→100→0 %, 6 с", "—", drop ? "тасалдал" : "жигд", "A, B зам осциллограммаар", drop ? "замын элэгдэл (dead spot)" : "OK"]); X.step(2); } return; }
    const sn = w.sn, done = sn === "ntc" ? Math.abs(S.Ts - w.list[w.i]) < 0.4 && w.t > 1 : sn === "map" ? w.t > 1.5 : sn === "ckp" ? w.t > 2.5 : w.t > 1.2;
    if (done) { measure(); w.i++; w.t = 0; if (w.i >= w.list.length) { S.sw = null; X.act("sw", { n: "Автомат шүүрдэлт", icon: "play" }); X.note("Шүүрдэлт дууслаа"); } }
  }
  function fitSH() {
    const p = S.ntcPts.slice().sort((a, b) => a[0] - b[0]); if (p.length < 3 || p[p.length - 1][0] - p[0][0] < 40) { X.note("S–H-д ≥ 3 цэг, ΔT ≥ 40 °C хэрэгтэй (ECT-г хэмжинэ)", true); return; }
    const lo = p[0], hi = p[p.length - 1], mid = p.reduce((b, q) => (Math.abs(q[0] - (lo[0] + hi[0]) / 2) < Math.abs(b[0] - (lo[0] + hi[0]) / 2) ? q : b), p[1]);
    const cf = shFit([lo, mid, hi]); if (!cf) { X.note("Тэгшитгэлийн систем доройтсон — өөр цэг сонгоно уу", true); return; }
    const Bv = Math.log(lo[1] / hi[1]) / (1 / (lo[0] + 273.15) - 1 / (hi[0] + 273.15)); let eSH = 0, eB = 0;
    for (let Tc = -40; Tc <= 130; Tc += 2) { const R = R_ntc(Tc), tB = 1 / (1 / (lo[0] + 273.15) + Math.log(R / lo[1]) / Bv) - 273.15; eSH = Math.max(eSH, Math.abs(shT(cf, R) - Tc)); eB = Math.max(eB, Math.abs(tB - Tc)); }
    S.fit = { A: cf[0], B: cf[1], C: cf[2], Bv, eSH, eB, pts: [lo, mid, hi] }; X.step(1);
    X.row(["S–H тохируулга", `${nf(lo[0], 1)} / ${nf(mid[0], 1)} / ${nf(hi[0], 1)} °C`, "—", `A = ${cf[0].toExponential(4)}`, `B = ${cf[1].toExponential(4)}, C = ${cf[2].toExponential(4)}`, `алдаа S–H ≤ ${nf(eSH, 2)} °C, B-загвар ≤ ${nf(eB, 1)} °C`]); verdict();
  }
  function verdict() {
    const f = S.fit; let h = "";
    if (f) h += `<b>Стейнхарт–Харт:</b> A = ${f.A.toExponential(4)}, B = ${f.B.toExponential(4)}, C = ${f.C.toExponential(4)} (цэг: ${f.pts.map((q) => nf(q[0], 0) + " °C").join(", ")}). −40…130 °C мужид хамгийн их алдаа: S–H ${nf(f.eSH, 2)} °C, хоёр цэгийн B-загвар (B = ${nf(f.Bv, 0)} К) ${nf(f.eB, 1)} °C — гуравдагч гишүүн C нь өргөн мужийн шугаман бус байдлыг нөхнө.<br>`;
    const ds = S.dtc.map((e) => `${e.c}${e.act ? "" : " (хадгалсан)"}`); if (ds.length) h += `<b>DTC:</b> ${ds.join(", ")}. `;
    if (S.diag != null) h += `<b>Онош:</b> ${S.diag ? "зөв ✔" : "буруу ✘"} (нуугдмал гэмтэл: ${SHID[S.hid]}).`;
    X.result(h || null);
  }
  function selectSn(k) { X.setParam("sn", k); I.onParam("sn"); }
  function resetAll() {
    const c = cfg(); S.tol = 1 + 0.02 * (rng(seed)() * 2 - 1); S.hid = pickHid(); S.Tb = S.Ts = c.tb; S.p = baro() - c.vac; S.n = c.n; S.al = c.al; S.lam = c.lam; S.Tsen = c.htr && S.hid !== "o2h" ? 780 : c.tex; S.o2 = nernst(S.lam, S.Tsen + 273.15);
    S.t = 0; S.wf = null; S.deb = {}; S.dtc = []; S.buf.fill(0); S.bi = 0; S.bt = 0; for (const k in S.pts) S.pts[k] = []; S.ntcPts = []; S.sw = null; S.swData = null; S.diag = null; S.fit = null; S.hot = false; S.o2in = false; S.o2w = 0; S.o2mn = 9; S.o2mx = -9;
    X.act("sw", { n: "Автомат шүүрдэлт", icon: "play" }); X.act("flt", { n: "Гэмтэл оруулах", on: false }); X.clearRows(); setChart(); drawScope();
  }

  const I = {
    title: "Автомашины мэдрэгчийн стенд: NTC (Стейнхарт–Харт), MAP, индуктив ба Холл, хос TPS, λ-зонд — утасны гэмтэл ба ECU-ийн хариу",
    goal: "Хөдөлгүүрийн удирдлагын үндсэн мэдрэгчүүдийн <b>статик шинж</b>-ийг стенд дээр физик хэмжигдэхүүнийг өөрчилж хэмжих: ECT-ийн <b>NTC</b>-г 3 температурт хэмжиж <b>Стейнхарт–Харт</b>-ын коэффициентийг тооцох ба хос мужтай pull-up-ын нарийвчлалыг үнэлэх; <b>MAP</b>-ийн ratiometric шинж ба өндөрлөгийн BARO; 60−2 дугуйн <b>индуктив</b> мэдрэгчийн далайц ~ эргэлт ба завсрын нөлөө, <b>Холл</b> мэдрэгчийн тэгш өнцөгт дохио; хос замтай <b>TPS</b>-ийн шүүрдэлт ба A/B зөрүүний шалгалт; цирконы <b>λ-зонд</b>-ийн Нернстийн үсрэлт ба халаалт. Сигналын утсыг <b>таслах, масс/5 В руу богиносгох</b>, холбогчийн R оруулж ECU-ийн <b>муж шалгалт, DTC, орлуулах утга</b>-ыг ажиглаж, нуугдмал гэмтлийг оношлох.",
    kit: ["Термостат ванн (гликоль, −30…130 °C) ба лавлах термометр, ECT (NTC) мэдрэгч", "MAP мэдрэгч, гар вакуум насос (манометртэй)", "60−2 шүдэт дугуй, хурд тохируулагчтай мотор; индуктив (VR) ба Холлын мэдрэгч, завсрын щуп", "Электрон дроссель, хос замтай TPS", "Цирконы λ-зонд (халаагчтай), калибровкийн шатаагч", "ECU симулятор (5 В лавлах, АЦХ, DTC), breakout box, 2 сувгийн осциллограф, мультиметр"],
    theory: "<p><b>NTC:</b> 1/T = A + B·lnR + C·(lnR)³ (Стейнхарт–Харт); гурван (T, R) цэгээс шугаман 3×3 системээр A, B, C-г олно. Хоёр цэгийн B-загвар (1/T = 1/T₁ + ln(R/R₁)/B) өргөн мужид хэдэн °C алдана. ECU: U = 5·R/(R + R<sub>pu</sub>); өндөр T-д R бага тул мэдрэмж буурна — <b>хос мужтай pull-up</b> (3.48 кОм → ∥ 348 Ом, ≈ 55/45 °C гистерезис) халуун мужийн °C/LSB-г сайжруулна. Мэдрэгч ба холбогчийн цуваа R нэмэгдвэл ECU «хүйтэн» гэж уншина (баяжуулалт, сэнс асахгүй).</p>" +
      "<p><b>MAP:</b> U = V<sub>s</sub>·(0.01·p − 0.12) (p кПа абс, сургалтын шинж); ECU V<sub>s</sub>-ийг хэмжиж <b>ratiometric</b> тооцох тул тэжээлийн хэлбэлзэл даралтын алдаа болохгүй. Хөдөлгүүр зогссон үед MAP = BARO (далайн түвшин 101.3, Улаанбаатар ≈ 86.5 кПа). Мэдрэгчийн масс муу бол сигнал дээр офсет нэмэгдэнэ.</p>" +
      "<p><b>Эргэлтийн мэдрэгч:</b> индуктив — e = −N·dΦ/dt = −N·(dΦ/dθ)·ω: далайц эргэлттэй пропорциональ, завсар ихсэхэд экспоненциалаар буурна; асаагуураар эргүүлэх (≈ 150–250 мин⁻¹) үед босгоос (≈ 0.3 В) доош бол синхрон алдагдаж асахгүй. Шүдгүй зай (60−2) дээр дамжуулалтын өөрчлөлт их тул далайц, үе ихэснэ — ECU шүдний үеийн харьцаагаар (> 2) TDC-ийн жишгийг олно. Холл — идэвхтэй, тэгш өнцөгт 0/5 В (open-collector, ECU-ийн pull-up), 0 мин⁻¹-д ч ажилладаг, завсрын хязгаартай.</p>" +
      "<p><b>Хос TPS:</b> U<sub>A</sub> = 0.5 + 0.04·α, U<sub>B</sub> = 4.5 − 0.04·α ⇒ U<sub>A</sub> + U<sub>B</sub> = 5 В; |Σ − 5| &gt; 0.3 В → P2135. Замын элэгдэл (dead spot) статик хэмжилтээр олдохгүй — <b>шүүрдэлтийг осциллографаар</b> харна. <b>λ-зонд:</b> U = RT/(4F)·ln(0.209/p<sub>O₂</sub>); электрод дээр CO + ½O₂ ⇌ CO₂ тэнцвэр тул λ = 1 орчим p<sub>O₂</sub> хэдэн зэрэглэлээр үсэрнэ (баян ≈ 0.8–0.9 В, ядуу ≈ 0.05–0.1 В). ZrO₂-ийн дотоод эсэргүүцэл R<sub>i</sub> ~ e<sup>E/kT</sup> тул &lt; ≈ 350 °C-д ECU-ийн 0.45 В-ын хэвийсэн хүчдэл давамгайлна (идэвхгүй).</p>" +
      "<p><b>ECU-ийн хариу (SAE J2012 код):</b> сигнал хүчинтэй мужаас гарвал (ж. нь &lt; 0.15 эсвэл &gt; 4.85 В) debounce хугацааны дараа DTC (ECT P0117/P0118, MAP P0107/P0108, CKP P0335/P0336, TPS P0122/P0123/P0222/P0223/P2135, λ P0131/P0132/P0134/P0135) тавьж, <b>орлуулах утга</b> (ECT ≈ 80 °C загвар + сэнс, MAP → α-N, TPS → limp-home, λ → нээлттэй контур; CKP-д орлуулах утга байхгүй). Pull-up хэлхээ тасарвал «өндөр», pull-down хэлхээ тасарвал «бага» код гарна. Жишээ нь ECT (NTC, pull-up): сигнал тасархай → U ≈ 5 В → R → ∞ → ECU −40 °C (P0118); сигнал масс руу богино → U ≈ 0 → R → 0 → ECU +150 °C (P0117). Бүх шинж, босго — сургалтын утга.</p>",
    safety: "Халуун ванн (≥ 60 °C) ба шатаагчийн хоолойд гараар хүрэхгүй, хамгаалалтын бээлий, нүдний шил хэрэглэнэ. Эргэлдэх шүдэт дугуйн хаалтыг хаана; завсар тохируулахдаа моторыг зогсооно. Breakout box-оор богино холболтыг зөвхөн ECU-ийн хамгаалалттай (гүйдэл хязгаарласан) сигналын утсанд хийнэ — тэжээлийн 12 В-ыг сигналын утсанд хэзээ ч бүү холбо. Мэдрэгчийн холбогчийг гал асаалт унтарсан үед салгана; мультиметрийн щупээр холбогчийн тээглүүрийг тэлэхгүй (back-probe).",
    steps: ["Мэдрэгч бүрийг сонгож физик хэмжигдэхүүнийг өөрчлөн шинжийн муруйг хэмжинэ (≥ 5 цэг)", "ECT-г 3 температурт хэмжиж Стейнхарт–Харт-ын A, B, C-г тооцоолно", "Индуктив мэдрэгчийн далайцыг эргэлт, завсараар; TPS-ийг шүүрдэлтээр шалгана", "Утасны гэмтэл (тасралт, масс/5 В, R) оруулж ECU-ийн DTC, орлуулах утгыг бүртгэнэ", "Нуугдмал гэмтлийг хэмжилтээр олж оношоо шалгуулна"],
    params: [
      { k: "sn", n: "Мэдрэгч", opts: Object.entries(SNK), v: "ntc" },
      { k: "tb", n: "Ванны T (ECT)", u: "°C", min: -30, max: 130, step: 5, v: 20 },
      { k: "dual", n: "Хос мужтай pull-up (ECT)", bool: true, v: false },
      { k: "acc", n: "Дулааны хурдасгал (ванн)", u: "×", min: 1, max: 10, step: 1, v: 4 },
      { k: "alt", n: "Өндөрлөг (BARO)", opts: [["sea", "Далайн түвшин"], ["ub", "Улаанбаатар 1350 м"]], v: "ub" },
      { k: "vac", n: "Вакуум (MAP)", u: "кПа", min: 0, max: 80, step: 1, v: 0 },
      { k: "vref", n: "Мэдрэгчийн тэжээл V_s", u: "В", min: 4.8, max: 5.2, step: 0.05, v: 5.0 },
      { k: "n", n: "Дугуйн эргэлт (CKP)", u: "мин⁻¹", min: 0, max: 6000, step: 10, v: 800 },
      { k: "gap", n: "Агаарын завсар (CKP)", u: "мм", min: 0.3, max: 2.0, step: 0.1, v: 0.8 },
      { k: "ckt", n: "ECU-д холбосон CKP", opts: [["vr", "Индуктив (VR)"], ["hall", "Холл"]], v: "vr" },
      { k: "al", n: "Дросселийн нээлт (TPS)", u: "%", min: 0, max: 100, step: 1, v: 0 },
      { k: "lam", n: "Шатаагчийн λ", min: 0.8, max: 1.2, step: 0.005, v: 1.0 },
      { k: "osc", n: "λ-ийн хэлбэлзэл ±3 %, 1 Гц", bool: true, v: false },
      { k: "tex", n: "Яндангийн T (λ-зонд)", u: "°C", min: 150, max: 850, step: 10, v: 350 },
      { k: "htr", n: "λ-зондын халаагч", bool: true, v: true },
      { k: "wf", n: "Утасны гэмтлийн төрөл", opts: Object.entries(SWF).filter(([k]) => k !== "none"), v: "open" },
      { k: "hid", n: "Нуугдмал гэмтэл", opts: Object.entries(SHID), v: "rand" },
      { k: "dg", n: "Таны онош", opts: Object.entries(SHID).filter(([k]) => k !== "rand"), v: "none" },
    ],
    actions: [{ k: "meas", n: "Хэмжих (цэг бүртгэх)", pri: true, icon: "rec" }, { k: "sw", n: "Автомат шүүрдэлт", icon: "play" }, { k: "flt", n: "Гэмтэл оруулах", icon: "zap" },
      { k: "fit", n: "S–H коэффициент тооцох", icon: "plus" }, { k: "clr", n: "DTC арилгах", icon: "reset" }, { k: "diag", n: "Онош шалгах", icon: "check" }],
    chart: { x: "T, °C", y: "U, В", type: "both", series: [{ n: "U" }] },
    cols: ["Мэдрэгч", "Физик утга", "U оролт, В", "ECU уншсан", "Нэмэлт", "Төлөв / DTC"],
    view: { pos: [0.2, 6.4, 13.8], target: [0.2, 1.7, -0.6] },
    reset() { seed = newSeed(); resetAll(); X.result(null); },
    onParam(k) {
      const c = cfg();
      if (k === "hid") { seed = newSeed(); S.hid = pickHid(); S.diag = null; S.dtc = []; S.deb = {}; X.note("Нуугдмал гэмтлийн тохиргоо шинэчлэгдлээ"); }
      if (k === "sn") { S.buf.fill(0); S.swData = null; if (S.sw && !S.sw.tps) { S.sw = null; X.act("sw", { n: "Автомат шүүрдэлт", icon: "play" }); } }
      if (k === "alt" || k === "vref" || k === "gap" || k === "sn" || k === "tex" || k === "htr" || k === "dual") setChart();
      if (k === "ckt" && c.sn === "ckp") setChart();
      drawScope();
    },
    onAction(k) {
      const c = cfg();
      if (k === "meas") measure();
      else if (k === "sw") startSweep();
      else if (k === "flt") { if (S.wf) { X.note(`Гэмтэл арилгалаа (${SNK[S.wf.sn]}: ${SWF[S.wf.k]})`); S.wf = null; X.act("flt", { n: "Гэмтэл оруулах", on: false }); }
        else { S.wf = { sn: c.sn, k: c.wf }; X.note(`${SNK[c.sn]}: ${SWF[c.wf]}`, true); X.act("flt", { n: "Гэмтэл арилгах", on: true }); X.step(3); } }
      else if (k === "fit") fitSH();
      else if (k === "clr") { S.dtc = S.dtc.filter((e) => e.act); S.deb = {}; X.note(S.dtc.length ? "Идэвхтэй гэмтлийн код дахин бүртгэгдлээ" : "DTC арилгагдлаа", !!S.dtc.length); }
      else if (k === "diag") { const g = pickOf(SHID, P.dg, "none"); S.diag = g === S.hid; X.note(S.diag ? "Онош зөв!" : "Онош буруу — хэмжилтээ давтана уу", !S.diag); X.step(4); X.row(["Онош", SHID[g], "—", "—", "—", S.diag ? "зөв" : "буруу"]); }
      verdict(); drawScope();
    },
    tick(dt) {
      const d = clamp(dt, 0, 0.05), c = cfg(), n = Math.max(1, Math.ceil(d / 0.01)), h = d / n;
      for (let s = 0; s < n; s++) {
        S.t += h; swTick(h);
        const tT = S.sw && S.sw.sn === "ntc" ? swTarget() : c.tb, tV = S.sw && S.sw.sn === "map" ? swTarget() : c.vac, tN = S.sw && S.sw.sn === "ckp" ? swTarget() : c.n, tL = S.sw && S.sw.sn === "o2" ? swTarget() : c.lam, ha = h * c.acc;
        S.Tb += clamp(tT - S.Tb, -3 * ha, 3 * ha); S.Ts += (S.Tb - S.Ts) * (1 - Math.exp(-ha / 4));
        S.p += (baro() - tV - S.p) * (1 - Math.exp(-h / 0.3)); S.n += (tN - S.n) * (1 - Math.exp(-h / 0.5)); S.th += S.n / 60 * TAU * h;
        if (!(S.sw && S.sw.tps)) S.al += (c.al - S.al) * (1 - Math.exp(-h / 0.08));
        S.lam = tL * (1 + (c.osc ? 0.03 * Math.sin(TAU * S.t) : 0)); const Tg = c.htr && S.hid !== "o2h" ? Math.max(c.tex, 780) : c.tex; S.Tsen += (Tg - S.Tsen) * (1 - Math.exp(-h / 8));
        const tr = 0.06 * Math.exp(clamp(2500 * (1 / (S.Tsen + 273.15) - 1 / 1053), -2, 4)); S.o2 += (nernst(S.lam, S.Tsen + 273.15) - S.o2) * (1 - Math.exp(-h / tr));
        ecu(h); S.bt += h; if (S.bt >= 0.02) { S.bt -= 0.02; S.buf[S.bi] = IN[c.sn]().u; S.bi = (S.bi + 1) % S.buf.length; }
      }
      setCm(liqM.color, (S.Tb + 30) / 160, C3); S.vth += Math.min(S.n, 300) / 60 * TAU * d; coilM.emissiveIntensity = S.Tb < c.tb - 0.5 ? 1.6 : 0; vg.set(S.p);
      wh.rotation.z = -(S.vth % TAU); plate.rotation.x = S.al / 100 * 1.4; setCm(flM.emissive, 1 - (S.lam - 0.8) / 0.4, C3); flM.emissiveIntensity = 0.6;
      const sp = SELX[c.sn]; sel.position.set(sp[0], 0.23, sp[1]); ledM.emissiveIntensity = S.dtc.some((e) => e.act) ? 2 : 0;
      if (I._g(d)) { drawScope(); if (c.sn === "o2" && I._k !== (S.Tsen / 25 | 0)) { I._k = S.Tsen / 25 | 0; setChart(); } }
    },
    _g: gate(8), _k: -1,
    read() { const c = cfg(), inp = IN[c.sn](); return [["Мэдрэгч", SNK[c.sn]], ["U оролт", nf(inp.u, 3), "В"], ["T ванн / ECT", `${nf(S.Tb, 1)} / ${nf(inNtc().v, 1)}`, "°C"], ["MAP / ECU", `${nf(S.p, 1)} / ${nf(inMap().v, 1)}`, "кПа"], ["n / VR U_оргил", `${nf(S.n, 0)} / ${nf(vrAmp(), 2)}`, "мин⁻¹ / В"], ["TPS A / B", `${nf(inTps().u1, 2)} / ${nf(inTps().u2, 2)}`, "В"], ["λ / U_λ", `${nf(S.lam, 3)} / ${nf(inO2().u, 3)}`], ["DTC", S.dtc.filter((e) => e.act).map((e) => e.c).join(", ") || "—"]]; },
    busy: () => !!S.sw || Math.abs(S.Tb - cfg().tb) > 0.5,
    snap: () => ({ seed, hid: S.hid, wf: S.wf ? [S.wf.sn, S.wf.k] : null, dtc: S.dtc.map((e) => [e.c, e.act ? 1 : 0]), ntc: S.ntcPts.slice(-20), diag: S.diag, Tb: +S.Tb.toFixed(1) }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; resetAll(); }
      S.hid = pickOf(SHID, s.hid, "none"); if (S.hid === "rand") S.hid = "none";
      S.wf = Array.isArray(s.wf) && Object.prototype.hasOwnProperty.call(SNK, s.wf[0]) && Object.prototype.hasOwnProperty.call(SWF, s.wf[1]) && s.wf[1] !== "none" ? { sn: s.wf[0], k: s.wf[1] } : null;
      S.dtc = Array.isArray(s.dtc) ? s.dtc.slice(0, 12).filter((a) => Array.isArray(a) && Object.prototype.hasOwnProperty.call(SDTC, a[0])).map((a) => ({ c: a[0], act: !!a[1], t: 0 })) : [];
      S.ntcPts = Array.isArray(s.ntc) ? s.ntc.slice(-20).filter((a) => Array.isArray(a)).map((a) => [num(a[0], -40, 150, 20), num(a[1], 10, 1e6, 2500)]) : [];
      S.diag = s.diag == null ? null : !!s.diag; const tb = num(s.Tb, -30, 130, S.Tb); if (Math.abs(tb - S.Tb) > 2) S.Tb = S.Ts = tb;
      X.act("flt", { n: S.wf ? "Гэмтэл арилгах" : "Гэмтэл оруулах", on: !!S.wf }); if (cfg().sn === "ntc" && S.ntcPts.length !== (I._ln || 0)) { I._ln = S.ntcPts.length; setChart(); } drawScope(); verdict();
    },
    dispose() { disp.forEach((m) => m.dispose()); hm.dispose(); },
  };
  const C3 = [0, 0, 0];
  return I;
};

/* ======================= charge — генератор (шулуутгагч, тохируулагч, I(n)), АКБ (нягт, OCV, J537), цахилгааны баланс ======================= */
// 14 В / ≈ 120 А сарвуут роторт генератор (сургалтын): туйлын хос p, E_LL = k_e·n·φ(I_f), L_s, өдөөлтийн R_f ба τ_f, диодын U₀ ба r_d
const AG = { p: 6, ke: 0.01064, Ls: 165e-6, Rf: 2.8, tf: 0.06, Vd0: 0.7, rd: 0.0035, Rs: 0.03, eta: 0.6 };
const GFLT = { rand: "Санамсаргүй (нууц)", none: "Гэмтэлгүй", dopen: "Диод D1 тасарсан", dshort: "Диод D1 богино", reg: "Тохируулагч гацсан", belt: "Оосор суларсан", brush: "Сойз элэгдсэн", bcell: "АКБ: нэг эс сул", bage: "АКБ: хөгшрөлт" };
const GLOAD = [["l1", "Гэрэл 2×55 Вт", 130], ["l2", "Үлээгүүр 200 Вт", 200], ["l3", "Шил халаагч 180 Вт", 180], ["l4", "Сэнс 300 Вт", 300]];
const CCA = 540, CAH = 60, ZS = 0.012;
const phiF = (If) => Math.tanh(If / 2.5) / Math.tanh(2); // ханалттай соронзон урсгал (I_f = 5 А-д 1)
// 6 импульсийн гүүрийн гаралтын хэлбэр (нэг цахилгаан үе) → нормчилсон пульсаци out[], [k_r, коммутацийн коэффициент]
function bridge(f, out) {
  const N = out.length; let sh = 0, sf = 0;
  for (let i = 0; i < N; i++) { const th = i / N * TAU, a = Math.sin(th), b = Math.sin(th - TAU / 3), c = Math.sin(th + TAU / 3), h = Math.max(a, b, c) - Math.min(a, b, c);
    const v = f === "dopen" ? Math.max(b, c) - Math.min(a, b, c) : f === "dshort" ? h * (1 - 0.6 * Math.max(0, -a)) : h; out[i] = v; sh += h; sf += v; }
  const mf = sf / N; for (let i = 0; i < N; i++) out[i] = (out[i] - mf) / mf;
  return [1.35 * sf / sh, f === "dopen" ? 1.45 : f === "dshort" ? 2.4 : 1];
}

M.charge = (X) => {
  const P = X.p; let seed = newSeed();
  const RIP = new Float32Array(120), RIP0 = new Float32Array(120); let KR = 1.35, MF = 1, RPP = 0.14;
  const S = { ne: 0, na: 0, If: 0, D: 0, Di: 0, U: 12.6, Id: 0, IL: 0, Ib: 0, soc: 0.8, vs: 0, th: 0, run: false, flt: "none", wc: 0, cca: null, hy: [null, null, null, null, null, null], diag: null, t: 0, ta: 0, ccaRes: null, bal: null, inRes: null };
  const cfg = () => ({ ne: num(P.ne, 0, 6000, 800), rat: num(P.rat, 2.2, 3.2, 2.8), cp: num(P.cp, 0, 150, 0), ta: num(P.ta, -30, 50, 20), soc: num(P.soc, 10, 100, 80) / 100, cell: clamp(Math.round(num(P.cell, 1, 6, 1)), 1, 6),
    tm: num(P.tm, 1, 600, 60), cv: pickOf({ In: 1, ut: 1, soc: 1, cca: 1 }, P.cv, "In"), ld: GLOAD.map(([k]) => !!P[k]) });
  function pickFlt() { const k = pickOf(GFLT, P.flt, "rand"); if (k !== "rand") return k; const r = rng(seed ^ 0x3c)(); return ["none", "dopen", "dshort", "reg", "belt", "brush", "bcell", "bage"][Math.min(7, Math.floor(r * 8))]; }
  const vset = (Tc) => clamp(14.2 - 0.010 * (Tc - 25), 13.6, 14.8);
  const ifMax = () => (S.flt === "brush" ? 0.45 : 1);
  const cellSG = (i) => 1.120 + 0.145 * S.soc - (S.flt === "bcell" && i === S.wc ? 0.065 : 0);
  const ocv = () => { let s = 0; for (let i = 0; i < 6; i++) s += cellSG(i) + 0.84; return s + S.vs; };
  // дотоод R (цэнэг алдах), цэнэг авах эквивалент R (хийжилт, SOC ба хүйтний нөлөө) — сургалтын загвар
  const riB = (Tc) => 0.0030 * (S.flt === "bage" ? 1.8 : 1) * Math.exp(0.018 * (25 - Tc)) * (1 + 0.8 * (1 - S.soc) ** 2) + (S.flt === "bcell" ? 0.0025 : 0);
  const rcB = (Tc) => (0.022 + 0.30 * S.soc ** 6) * Math.exp(0.03 * Math.max(0, 15 - Tc)) * (S.flt === "bage" ? 1.5 : 1);
  const batI = (U, Tc, E) => (U >= E ? (U - E) / rcB(Tc) : (U - E) / riB(Tc));
  // гүүрийн дундаж: U_d = k_r·E_LL − (3/π)·ωL_s·I_d·m − 2(U₀ + r_d·I_d) − R_s·I_d → I_d(U)
  function altI(U, na, If) { if (na < 50) return 0; const w = TAU * AG.p * na / 60, nm = KR * AG.ke * na * phiF(If) - 2 * AG.Vd0 - U; return nm > 0 ? nm / (3 / Math.PI * w * AG.Ls * MF + 2 * AG.rd + AG.Rs) : 0; }
  const loadW = (c) => { let w = S.ne > 50 ? 280 : 0; for (let i = 0; i < GLOAD.length; i++) if (c.ld[i]) w += GLOAD[i][2]; return w; };
  // B+ зангилаа: I_ген(U) = I_ачаалал(U) + I_АКБ(U) — монотон тул хоёртын хуваалт (36 давталт)
  function node(c) {
    const E = ocv(), PL = loadW(c); let lo = 4, hi = 20;
    for (let k = 0; k < 36; k++) { const U = (lo + hi) / 2, f = altI(U, S.na, S.If) - PL / 182.25 * U - (U > 6 ? c.cp : 0) - batI(U, c.ta, E); if (f > 0) lo = U; else hi = U; }
    const U = (lo + hi) / 2; S.U = U; S.Id = altI(U, S.na, S.If); S.IL = PL / 182.25 * U + (U > 6 ? c.cp : 0); S.Ib = batI(U, c.ta, E);
  }
  function refit() { [KR, MF] = bridge(S.flt, RIP); let a = 9, b = -9; for (let i = 0; i < RIP.length; i++) { a = Math.min(a, RIP[i]); b = Math.max(b, RIP[i]); } RPP = b - a; }

  /* ---- 3D: стенд — хөтлөгч мотор, оосор, зүсэлттэй генератор, АКБ, ареометр, нүүрсэн реостат, хэрэглэгчид, осциллограф ---- */
  const disp = [], hm = hitMat(); disp.push(hm);
  const bench = X.rbox(15.6, 0.2, 3.0, 0.05, "#d6d3d1", { r: 0.8 }); X.add(bench, 0, 0, 0.6);
  const AX = -3.9, AY = 1.2, MXp = -6.6;
  const mot = cylA(X, 0.5, 1.3, X.mat("#1d4ed8", { r: 0.4 }), "z", 24); mot.position.set(MXp, AY, 0.3); X.g.add(mot); X.tag(mot, "Хөтлөгч мотор (давтамж хувиргагчтай): хөдөлгүүрийн эргэлтийг дуурайна");
  const mstand = X.box(1.1, AY - 0.2 - 0.5, 1.0, "#475569"); X.add(mstand, MXp, 0.2, 0.3);
  const pul1 = cylA(X, 0.42, 0.14, X.mat("#52525b", { m: 0.8, r: 0.3 }), "z", 28); pul1.position.set(MXp, AY, 1.05); X.g.add(pul1);
  const pul2 = cylA(X, 0.17, 0.14, X.mat("#a1a1aa", { m: 0.8, r: 0.3 }), "z", 20); pul2.position.set(AX, AY, 1.05); X.g.add(pul2);
  const bpts = []; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i / 12 * Math.PI; bpts.push(new T.Vector3(MXp + Math.cos(a) * 0.45, AY + Math.sin(a) * 0.45, 1.05)); } for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; bpts.push(new T.Vector3(AX + Math.cos(a) * 0.2, AY + Math.sin(a) * 0.2, 1.05)); }
  const beltG = new T.TubeGeometry(new T.CatmullRomCurve3(bpts, true), 120, 0.035, 6, true); disp.push(beltG); const belt = new T.Mesh(beltG, X.mat("#111827", { r: 0.9 })); X.g.add(belt); X.tag(belt, "Олон шугамт (poly-V) оосор: дамрын харьцаа i = n_ген / n_хөд");
  // генератор: тунгалаг их бие, статор, сарвуут ротор, гүүр, тохируулагч
  const shellM = own(X, "#cbd5e1", { op: 0.25, m: 0.6, r: 0.3, side: 1 }); disp.push(shellM); const shell = cylA(X, 0.8, 0.95, shellM, "z", 32); shell.position.set(AX, AY, 0.5); X.g.add(shell);
  const astand = X.box(0.9, AY - 0.2 - 0.75, 0.9, "#475569"); X.add(astand, AX, 0.2, 0.5);
  const statG = new T.TorusGeometry(0.62, 0.1, 10, 36); disp.push(statG); const stat = new T.Mesh(statG, X.mat("#b45309", { m: 0.7, r: 0.35 })); stat.position.set(AX, AY, 0.5); X.g.add(stat); X.tag(stat, "Статор: 3 фазын ороомог (од холболт), 36 ховил");
  const rot = new T.Group(); rot.position.set(AX, AY, 0.5); X.g.add(rot);
  rot.add(cylA(X, 0.3, 0.55, X.mat("#3f3f46", { m: 0.7, r: 0.35 }), "z", 20)); rot.add(cylA(X, 0.05, 1.3, "#9ca3af", "z", 10));
  const clG = new T.BoxGeometry(0.16, 0.2, 0.42); disp.push(clG); const claws = new T.InstancedMesh(clG, X.mat("#52525b", { m: 0.8, r: 0.3 }), 12);
  { const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3(1, 1, 1); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; e4.set(0, 0, a); q4.setFromEuler(e4); v4.set(-Math.sin(a) * 0.42, Math.cos(a) * 0.42, i % 2 ? 0.08 : -0.08); m4.compose(v4, q4, s4); claws.setMatrixAt(i, m4); } }
  rot.add(claws); X.tag(rot.children[0], "Сарвуут ротор (12 туйл = 6 хос): өдөөлтийн ороомог, гулсах цагираг ба сойзоор I_f");
  const dioM = []; for (let i = 0; i < 6; i++) { const m = own(X, "#334155", { e: "#22c55e", ei: 0, m: 0.5 }); dioM.push(m); disp.push(m); const a = (i / 6) * Math.PI + 0.25, dd = cylA(X, 0.07, 0.14, m, "z", 12); dd.position.set(AX + Math.cos(a) * 0.55, AY + Math.sin(a) * 0.55, -0.05); X.g.add(dd); X.tag(dd, `Диод D${i + 1} (${i < 3 ? "дээд, B+" : "доод, масс"} тал) — 6 диодын гүүр`); }
  const plateG = new T.TorusGeometry(0.55, 0.06, 6, 24, Math.PI); disp.push(plateG); const plateM = new T.Mesh(plateG, X.mat("#94a3b8", { m: 0.8, r: 0.3 })); plateM.position.set(AX, AY, -0.12); plateM.rotation.z = 0.25; X.g.add(plateM);
  const regB = X.rbox(0.5, 0.3, 0.3, 0.04, "#111827"); X.add(regB, AX, AY + 0.8, -0.05); X.tag(regB, "Олон үйлдэлт тохируулагч: U_тохир(T) = 14.2 − 0.010·(T − 25) В, сойзны хос, D+ / L гаралт");
  const lampM = own(X, "#3f3f46", { e: "#ef4444", ei: 0 }); disp.push(lampM); const lamp = X.sphere(0.09, lampM); X.add(lamp, AX + 0.4, AY + 1.0, -0.05); X.tag(lamp, "Цэнэглэлтийн хяналтын гэрэл (D+/L)");
  // АКБ: тунгалаг сав, 6 эс (электролитийн өнгө), хавтангууд
  const BX = -0.6, BZ = 0.75, caseM = own(X, "#e2e8f0", { op: 0.22, r: 0.2, side: 1 }); disp.push(caseM); const bcase = boxC(X, 2.6, 1.5, 1.3, caseM); bcase.position.set(BX, 0.95, BZ); X.g.add(bcase);
  X.tag(bcase, "АКБ 12 В 60 А·ц, CCA 540 А (SAE J537) — 6 эс, хүхрийн хүчлийн электролит (сургалтын)");
  const elM = []; for (let i = 0; i < 6; i++) { const m = own(X, "#7dd3fc", { op: 0.55, r: 0.2 }); elM.push(m); disp.push(m); const e = boxC(X, 0.38, 1.05, 1.15, m); e.position.set(BX - 1.05 + i * 0.42, 0.78, BZ); X.g.add(e); }
  const plG = new T.BoxGeometry(0.02, 0.9, 1.0); disp.push(plG); const plates = new T.InstancedMesh(plG, X.mat("#3f3f46", { r: 0.8 }), 36);
  { const m4 = new T.Matrix4(); for (let i = 0; i < 36; i++) { m4.makeTranslation(BX - 1.2 + Math.floor(i / 6) * 0.42 + (i % 6) * 0.055, 0.75, BZ); plates.setMatrixAt(i, m4); } } X.g.add(plates);
  const tpos = X.cyl(0.1, 0.12, 0.2, "#b91c1c", { m: 0.5 }); X.add(tpos, BX + 1.0, 1.7, BZ - 0.3); const tneg = X.cyl(0.09, 0.11, 0.2, "#111827", { m: 0.5 }); X.add(tneg, BX - 1.0, 1.7, BZ - 0.3);
  const frM = own(X, "#e0f2fe", { op: 0, r: 0.3 }); disp.push(frM); const frost = boxC(X, 2.64, 1.54, 1.34, frM); frost.position.set(BX, 0.95, BZ); X.g.add(frost);
  X.g.add(X.tube([[BX + 1.0, 1.9, BZ - 0.3], [BX + 0.2, 2.5, 0.0], [AX + 0.6, AY + 0.9, -0.2], [AX + 0.45, AY + 0.55, -0.1]], 0.05, "#b91c1c"));
  X.g.add(X.tube([[BX - 1.0, 1.9, BZ - 0.3], [BX - 1.6, 1.0, 0.1], [AX + 0.5, 0.25, 0.2], [AX, 0.35, 0.5]], 0.05, "#111827"));
  // ареометр (сонгосон эсийн дээр): шилэн хоолой, резин бөмбөлөг, хөвүүр
  const hyd = new T.Group(); X.g.add(hyd); const hgM = own(X, "#e0f2fe", { op: 0.3, r: 0.1, side: 1 }); disp.push(hgM); const hglass = cylA(X, 0.12, 1.3, hgM, "y", 18); hglass.position.y = 0.65; hyd.add(hglass);
  const bulb = X.sphere(0.2, "#7f1d1d", { seg: 16 }); bulb.position.y = 1.45; hyd.add(bulb); const noz = cylA(X, 0.03, 0.5, "#1f2937", "y", 8); noz.position.y = -0.2; hyd.add(noz);
  const hliqM = own(X, "#7dd3fc", { op: 0.5 }); disp.push(hliqM); const hliq = cylA(X, 0.1, 0.9, hliqM, "y", 16); hliq.position.y = 0.48; hyd.add(hliq);
  const flo = X.lathe([[0.0, 0], [0.07, 0.05], [0.08, 0.25], [0.03, 0.34], [0.02, 0.75]], "#f8fafc", { seg: 16 }); hyd.add(flo); const fband = cylA(X, 0.025, 0.04, "#dc2626", "y", 8); flo.add(fband); fband.position.y = 0.6;
  X.tag(hglass, "Ареометр (хөвүүрт): электролитийн хувийн жин SG, 26.7 °C-д засварлана");
  // нүүрсэн реостат + амперметр, вольтметр
  const cp = X.rbox(1.6, 1.2, 1.0, 0.08, "#f59e0b", { r: 0.5 }); X.add(cp, 2.4, 0.2, 0.8); X.tag(cp, "Нүүрсэн реостат (carbon pile) — тохируулах ачаалал, J537 сорилд тогтмол гүйдэл");
  const gA = gauge(X, { r: 0.34, min: 0, max: 600, step: 100, unit: "А" }); X.add(gA.g, 2.0, 1.0, 1.32); disp.push(gA); const gV = gauge(X, { r: 0.34, min: 0, max: 16, step: 2, unit: "В", red: 14.8 }); X.add(gV.g, 2.8, 1.0, 1.32); disp.push(gV);
  X.g.add(X.tube([[2.2, 1.4, 0.6], [1.5, 2.2, 0.3], [BX + 1.0, 1.95, BZ - 0.3]], 0.03, "#dc2626")); X.g.add(X.tube([[2.6, 1.4, 0.6], [1.6, 2.4, 0.1], [BX - 1.0, 1.95, BZ - 0.3]], 0.03, "#111827"));
  // хэрэглэгчдийн самбар
  const lp = X.rbox(2.0, 1.6, 0.2, 0.05, "#334155"); X.add(lp, 4.9, 0.2, 0.1); const ldM = [];
  GLOAD.forEach(([k, n], i) => { const m = own(X, "#3f3f46", { e: "#fde047", ei: 0 }); ldM.push(m); disp.push(m); const s = X.sphere(0.16, m); X.add(s, 4.4 + (i % 2) * 1.0, 0.75 + Math.floor(i / 2) * 0.6, 0.25);
    const h = hitBall(X, 0.24, hm); X.add(h, 4.4 + (i % 2) * 1.0, 0.75 + Math.floor(i / 2) * 0.6, 0.3); X.tag(h, `${n} — дарж асаана/унтраана`, () => { X.setParam(k, !P[k]); I.onParam(k); }); });
  X.tag(lp, "Хэрэглэгчид: гэрэл, үлээгүүр, шил халаагч, сэнс (+ ECU, асаалт, насос 280 Вт)");
  const ecuW = X.rbox(1.0, 0.5, 0.7, 0.05, "#0f766e"); X.add(ecuW, 6.6, 0.2, 0.8); X.tag(ecuW, "Хэмжих блок: U, I (шунт 3 суваг), I_f, оосрын гулсалтын тахометр");
  const bd = board(X, 8.6, 2.7, { y: 1.75, px: 1280 }); X.add(bd.g, 0.8, 0, -2.6); X.tag(bd.scr.mesh, "Осциллограф (B+ AC-хослол) ба хэмжих системийн өгөгдөл");
  const lbS = X.label("", [AX, AY + 1.35, 0.5]);

  /* ---- дэлгэц, график ---- */
  let bdK = "";
  function drawBoard(force) {
    const c = cfg(), key = `${(S.U * 100) | 0}|${S.Id | 0}|${S.na / 20 | 0}|${(S.soc * 1000) | 0}|${S.cca ? S.cca.t | 0 : -1}|${S.flt}|${(S.If * 20) | 0}`; if (!force && key === bdK) return; bdK = key;
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); const fel = AG.p * S.na / 60, Tp = fel > 1 ? 1 / fel : 0.02, pp = RPP * S.Id * ZS; const pts = TMP; pts.length = 0;
      for (let i = 0; i <= 360; i++) { const k = i % RIP.length; pts.push([+(i / 120 * Tp * 1000).toFixed(3), RIP[k] * S.Id * ZS]); }
      const am = Math.max(0.15, pp * 0.75);
      txt(g, `B+ пульсаци (AC): ${nf(pp, 2)} В p-p · f_эл = ${nf(fel, 0)} Гц, 6·f_эл = ${nf(6 * fel, 0)} Гц`, 12, 20, { f: F(19, 800), c: "#e2e8f0" });
      gplot(g, 8, 36, 760, H - 50, [{ pts, c: "#facc15", w: 2.5 }], { xr: [0, Math.max(0.1, 3 * Tp * 1000)], yr: [-am, am], xl: "t, мс (3 цахилгаан үе)", yl: "ΔU, В", fs: 17, lines: [{ y: 0.25, c: "#f472b6" }, { y: -0.25, c: "#f472b6" }], ...DK });
      const rx = 790; let y = 22; const L2 = (a, b, col) => { txt(g, a, rx, y, { f: F(18, 700), c: "#94a3b8" }); txt(g, b, W - 14, y, { f: F(19, 800), c: col || "#e2e8f0", a: "right" }); y += 27; };
      if (S.cca) { txt(g, "SAE J537 CCA сорил: −18 °C, 540 А, 30 с", rx, y, { f: F(19, 800), c: "#fde047" }); y += 30; L2("t", nf(S.cca.t, 1) + " с"); L2("U", nf(S.cca.U, 2) + " В", S.cca.U < 7.2 ? "#fca5a5" : "#86efac"); L2("Шалгуур", "U₃₀ ≥ 7.2 В"); return; }
      L2("n хөд / n ген", `${nf(S.ne, 0)} / ${nf(S.na, 0)} мин⁻¹`); L2("U (B+)", nf(S.U, 2) + " В", S.U > 14.9 ? "#fca5a5" : S.U < 13.2 && S.ne > 300 ? "#fde68a" : "#86efac"); L2("U тохир (T " + nf(c.ta, 0) + " °C)", nf(vset(c.ta), 2) + " В");
      L2("I ген / I ачаалал", `${nf(S.Id, 1)} / ${nf(S.IL, 1)} А`); L2("I АКБ", `${S.Ib >= 0 ? "+" : ""}${nf(S.Ib, 1)} А`, S.Ib < -0.5 ? "#fca5a5" : "#86efac"); L2("I_f / D", `${nf(S.If, 2)} А / ${nf(S.D * 100, 0)} %`);
      L2("SOC / OCV", `${nf(S.soc * 100, 1)} % / ${nf(ocv(), 2)} В`); L2("Гадаргуугийн U", nf(S.vs, 2) + " В");
    });
  }
  const TMP = [];
  function setChart() {
    const c = cfg(); X.plotClear();
    if (c.cv === "In") { X.chartCfg({ x: "n ген, мин⁻¹", y: "I, А", type: "both", logy: false, xr: [0, 12000], yr: [0, 160], lines: [], series: [{ n: "Бүрэн өдөөлт, 13.5 В", c: "#2563eb" }, { n: "Хэмжсэн (ажлын цэг)", c: "#e11d48" }, { n: "Гэмтэлгүй (жишиг)", c: "#94a3b8" }] }); curveIn(); }
    else if (c.cv === "ut") X.chartCfg({ x: "t, с", y: "U, В / I/10, А", type: "line", logy: false, xr: null, yr: null, lines: [], series: [{ n: "U (B+)", c: "#2563eb" }, { n: "I АКБ / 10", c: "#16a34a" }, { n: "I ген / 10", c: "#f59e0b" }] });
    else if (c.cv === "soc") { X.chartCfg({ x: "SOC, %", y: "OCV, В", type: "both", logy: false, xr: [0, 100], yr: [11.6, 12.9], lines: [], series: [{ n: "OCV = Σ(SG + 0.84)", c: "#2563eb" }, { n: "Хэмжсэн (OCV / ареометр)", c: "#e11d48" }] });
      X.plotSet(0, [[0, +(6 * (1.12 + 0.84)).toFixed(3)], [100, +(6 * (1.265 + 0.84)).toFixed(3)]]); X.plotSet(1, (S.socPts || []).slice()); }
    else { X.chartCfg({ x: "t, с", y: "U, В", type: "line", logy: false, xr: [0, 30], yr: [0, 13], lines: [{ y: 7.2, n: "7.2 В", c: "#e11d48" }], series: [{ n: "J537: U(t) @ 540 А, −18 °C", c: "#2563eb" }] }); if (S.ccaRes) X.plotSet(0, S.ccaRes.pts.slice()); }
  }
  function curveIn() {
    const a = [], b = [], fl = S.flt; for (let n = 0; n <= 12000; n += 400) a.push([n, +altI(13.5, n, 13.5 * ifMax() / AG.Rf).toFixed(1)]);
    const k0 = KR, m0 = MF; [KR, MF] = bridge("none", RIP0); for (let n = 0; n <= 12000; n += 400) b.push([n, +altI(13.5, n, 13.5 / AG.Rf).toFixed(1)]); KR = k0; MF = m0; void fl;
    X.plotSet(0, a); X.plotSet(2, b);
  }
  function inTest() {
    const If = 13.5 * ifMax() / AG.Rf, cut = (13.5 + 2 * AG.Vd0) / (KR * AG.ke * phiF(If)), i18 = altI(13.5, 1800, If), i60 = altI(13.5, 6000, If);
    S.inRes = { cut, i18, i60 }; X.row(["I–n (13.5 В)", `n₀ ≈ ${nf(cut, 0)}`, "13.5", `${nf(i18, 1)} @1800`, "—", `${nf(i60, 1)} @6000`, "100 %", "—", "—"]);
    X.setParam("cv", "In"); setChart(); X.step(0); verdict();
  }
  function measure() {
    const c = cfg(), pp = RPP * S.Id * ZS; X.row([`${nf(S.ne, 0)} / ${nf(S.na, 0)}`, nf(S.U, 2), nf(S.Id, 1), nf(S.IL, 1), (S.Ib >= 0 ? "+" : "") + nf(S.Ib, 1), `${nf(S.If, 2)} / ${nf(S.D * 100, 0)} %`, nf(pp, 2), nf(S.soc * 100, 1), `${nf(c.ta, 0)} °C`]);
    if (c.cv === "In") X.plot(1, Math.round(S.na), +S.Id.toFixed(1)); if (S.ne > 300) X.step(0); if (pp > 0.5) X.note("Пульсаци > 0.5 В p-p — шулуутгагчийн диод гэмтэлтэй байж болзошгүй", true);
  }
  function hydro() {
    const c = cfg(), i = c.cell - 1, Tc = c.ta, rd = cellSG(i) - 0.0007 * (Tc - 26.7), cor = rd + 0.0007 * (Tc - 26.7); S.hy[i] = cor;
    const soc = clamp((cor - 1.120) / 0.145, 0, 1); (S.socPts = S.socPts || []).push([+(soc * 100).toFixed(1), +(6 * (cor + 0.84)).toFixed(3)]); if (S.socPts.length > 30) S.socPts.shift();
    X.row([`Эс ${i + 1}`, `SG ${rd.toFixed(3)}`, `${nf(Tc, 0)} °C`, `→ ${cor.toFixed(3)} (26.7 °C)`, "—", "—", "—", nf(soc * 100, 0), "ареометр"]);
    const got = S.hy.filter((v) => v != null); if (got.length === 6) { const sp = Math.max(...got) - Math.min(...got); X.note(sp >= 0.05 ? `Эсүүдийн SG-ийн зөрүү ${sp.toFixed(3)} ≥ 0.050 — сул эс: АКБ солих` : `Эсүүдийн зөрүү ${sp.toFixed(3)} < 0.050 — жигд`, sp >= 0.05); X.step(1); }
    if (c.cv === "soc") setChart();
  }
  function ocvMeas() {
    const c = cfg(); if (S.ne > 50 || c.cp > 0 || c.ld.some((v) => v)) { X.note("OCV-г хөдөлгүүр зогссон, ачаалалгүй үед хэмжинэ", true); return; }
    const U = ocv(), soc = clamp((U / 6 - 1.96) / 0.145, 0, 1); (S.socPts = S.socPts || []).push([+(soc * 100).toFixed(1), +U.toFixed(3)]); if (S.socPts.length > 30) S.socPts.shift();
    X.row(["OCV", nf(U, 3), "—", "—", "—", "—", "—", nf(soc * 100, 0), S.vs > 0.05 ? `гадаргуугийн цэнэг ≈ ${nf(S.vs, 2)} В!` : "тогтвортой"]);
    X.note(S.vs > 0.05 ? "Гадаргуугийн цэнэгтэй — OCV хэт өндөр, SOC-ийг хэтрүүлнэ" : `OCV ${nf(U, 2)} В → SOC ≈ ${nf(soc * 100, 0)} %`, S.vs > 0.05); X.step(1); if (c.cv === "soc") setChart();
  }
  function ccaStart() {
    if (S.cca) return; if (S.ne > 50) { X.note("J537: хөдөлгүүр/моторыг зогсооно уу", true); return; }
    const ok = S.soc >= 0.95; if (!ok) X.note("J537: АКБ бүрэн цэнэглэгдээгүй (SOC < 95 %) — дүн хүчингүй, зөвхөн жишээ", true);
    S.cca = { t: 0, U: ocv(), pts: [], ok, E0: ocv(), lt: -1 }; X.setParam("cv", "cca"); setChart(); X.note("АКБ −18 °C-д тогтворжсон (камер) — 540 А-ийн разряд эхэллээ");
  }
  function ccaStep(h) {
    const s = S.cca, Ri = riB(-18), Rp = 0.25 * Ri; s.t = Math.min(30, s.t + h); S.soc = Math.max(0, S.soc - CCA * h / 3600 / CAH);
    s.U = Math.max(0, ocv() - S.vs - CCA * (Ri + Rp * (1 - Math.exp(-s.t / 8)))); if (s.t - s.lt >= 0.5 && s.pts.length < 80) { s.lt = s.t; s.pts.push([+s.t.toFixed(1), +s.U.toFixed(3)]); X.plot(0, +s.t.toFixed(1), +s.U.toFixed(3)); }
    if (s.t >= 30) { const Iest = (s.E0 - S.vs - 7.2) / (Ri + Rp * (1 - Math.exp(-30 / 8))); S.ccaRes = { U30: s.U, pass: s.U >= 7.2, Iest, ok: s.ok, pts: s.pts }; S.cca = null;
      X.row(["J537 CCA", nf(S.ccaRes.U30, 2), "540 А", "30 с", "−18 °C", "—", "—", nf(S.soc * 100, 0), `${S.ccaRes.pass ? "тэнцсэн" : "тэнцээгүй"}, CCA ≈ ${nf(Iest, 0)} А${s.ok ? "" : " (SOC < 95 %)"}`]); X.step(2); verdict(); }
  }
  function balance() {
    const c = cfg(), V = vset(c.ta), If = V * ifMax() / AG.Rf, PL = loadW({ ...c }) + (S.ne > 50 ? 0 : 280), IL = PL / 182.25 * V + c.cp, E = ocv(), prof = [[750, 0.4, "сул явалт"], [1500, 0.35, "хот"], [2500, 0.25, "зам"]]; let avg = 0, nmin = null;
    const seg = prof.map(([n, w, nm]) => { const Imax = altI(V, n * c.rat, If), acc = batI(V, c.ta, E), ib = Imax >= IL + acc ? acc : Imax - IL; avg += w * ib; return `${nm} ${n}: I_max ${nf(Imax, 0)} А, АКБ ${ib >= 0 ? "+" : ""}${nf(ib, 1)} А`; });
    for (let n = 500; n <= 4000; n += 25) if (altI(V, n * c.rat, If) >= IL) { nmin = n; break; }
    S.bal = { avg, nmin, IL, seg }; X.row(["Баланс", nf(V, 2), "—", nf(IL, 1), (avg >= 0 ? "+" : "") + nf(avg, 1), "—", "—", "—", `${avg >= 0 ? "эерэг" : "СӨРӨГ"}: ${nf(avg, 1)} А·ц/ц`]); X.step(3); verdict();
  }
  function verdict() {
    const c = cfg(); let h = "";
    if (S.inRes) h += `<b>I–n шинж (13.5 В, бүрэн өдөөлт):</b> эхлэх эргэлт n₀ ≈ ${nf(S.inRes.cut, 0)} мин⁻¹, 1800-д ${nf(S.inRes.i18, 0)} А, 6000-д ${nf(S.inRes.i60, 0)} А (номинал ≈ 120 А, сургалтын) — их эргэлтэд I → k·E/(ωL_s) ханана (коммутацийн реактив).<br>`;
    if (S.hy.some((v) => v != null)) { const got = S.hy.filter((v) => v != null), sp = got.length > 1 ? Math.max(...got) - Math.min(...got) : 0; h += `<b>Ареометр:</b> ${S.hy.map((v, i) => v == null ? "—" : `${i + 1}: ${v.toFixed(3)}`).join(", ")}${got.length > 1 ? `; зөрүү ${sp.toFixed(3)} ${sp >= 0.05 ? "≥ 0.050 → сул эс" : "< 0.050"}` : ""}.<br>`; }
    if (S.ccaRes) h += `<b>SAE J537:</b> 540 А, 30 с, −18 °C → U₃₀ = ${nf(S.ccaRes.U30, 2)} В ${S.ccaRes.pass ? "≥" : "<"} 7.2 В — ${S.ccaRes.pass ? "тэнцсэн" : "<b>тэнцээгүй</b>"}; бодит CCA ≈ ${nf(S.ccaRes.Iest, 0)} А${S.ccaRes.ok ? "" : " (SOC < 95 % — стандартын нөхцөл хангагдаагүй)"}.<br>`;
    if (S.bal) h += `<b>Цахилгааны баланс</b> (ачаалал ${nf(S.bal.IL, 0)} А @ ${nf(vset(c.ta), 1)} В): ${S.bal.seg.join("; ")} → дундаж ${S.bal.avg >= 0 ? "+" : ""}${nf(S.bal.avg, 1)} А (${S.bal.avg >= 0 ? "АКБ цэнэглэгдэнэ" : "<b>АКБ цэнэгээ алдана</b>"}); тэнцвэрийн хамгийн бага эргэлт ${S.bal.nmin ? nf(S.bal.nmin, 0) + " мин⁻¹" : "&gt; 4000"}.<br>`;
    if (S.diag != null) h += `<b>Онош:</b> ${S.diag ? "зөв ✔" : "буруу ✘"} (жинхэнэ: ${GFLT[S.flt]}).`;
    X.result(h || null);
  }
  function resetAll() {
    const c = cfg(); S.flt = pickFlt(); S.wc = Math.floor(rng(seed ^ 0x71)() * 6); refit(); S.soc = c.soc; S.vs = 0; S.ne = 0; S.na = 0; S.If = 0; S.D = 0; S.Di = 0; S.run = false; S.cca = null; S.ccaRes = null; S.bal = null; S.inRes = null; S.hy.fill(null); S.socPts = []; S.diag = null; S.t = 0;
    node(c); X.act("run", { n: "Мотор асаах", icon: "play", on: false }); X.clearRows(); setChart(); drawBoard(true);
  }

  const I = {
    title: "Цэнэглэх систем: генераторын шулуутгагч ба I(n) шинж, тохируулагч (T-ийн нөхөлт), АКБ-ийн нягт, OCV, SAE J537 CCA, цахилгааны баланс",
    goal: "Стенд дээр генераторыг хөтлөгч мотороор эргүүлж <b>гүйдэл–эргэлтийн шинж</b> (13.5 В, бүрэн өдөөлт), <b>тохируулагчийн хүчдэл</b> ба түүний <b>температурын нөхөлт</b>-ийг хэмжих; осциллографаар <b>B+ пульсаци</b> (6 импульс)-аас <b>диодын тасралт/богино</b>-г ялгах; аккумуляторын эс бүрийн <b>электролитийн нягт</b>-ыг ареометрээр (T-ийн засвартай), <b>тайван хүчдэл</b> ба гадаргуугийн цэнэгийг хэмжиж SOC-ийг тогтоох; <b>SAE J537</b>-ийн CCA сорилоор хүйтэнд асаах чадварыг шалгах; хэрэглэгчдийн ачаалал ба жолоодлогын профайлаар <b>цахилгааны баланс</b> тооцож, нуугдмал гэмтлийг оношлох.",
    kit: ["Генераторын стенд: давтамж хувиргагчтай хөтлөгч мотор, poly-V оосор (i = 2.2–3.2)", "Зүсэлттэй сарвуут роторт генератор 14 В ≈ 120 А, олон үйлдэлт тохируулагч", "АКБ 12 В 60 А·ц, CCA 540 А (SAE J537); ареометр, термометр", "Нүүрсэн реостат (0–600 А), амперметр, вольтметр, гүйдлийн хавчаар", "Хэрэглэгчдийн самбар (гэрэл, үлээгүүр, шил халаагч, сэнс)", "Осциллограф (AC-хослол), хүйтний камер −18 °C"],
    theory: "<p><b>Генератор:</b> фазын хоорондын ЦХХ E<sub>LL</sub> = k<sub>e</sub>·n·φ(I<sub>f</sub>), φ — ханалттай (tanh) соронзон урсгал. 6 диодын гүүрийн дундаж U<sub>d</sub> = 1.35·E<sub>LL</sub> − (3/π)·ωL<sub>s</sub>·I<sub>d</sub> − 2(U₀ + r<sub>d</sub>I<sub>d</sub>) − R<sub>s</sub>I<sub>d</sub>, ω = 2π·p·n/60 ⇒ I<sub>d</sub> = (1.35E<sub>LL</sub> − 2U₀ − U)/((3/π)ωL<sub>s</sub> + …). E ба ωL<sub>s</sub> хоёулаа n-д пропорциональ тул их эргэлтэд I<sub>d</sub> → 1.35k<sub>e</sub>·60/(6p·L<sub>s</sub>) — <b>өөрөө хязгаарлах</b> (ISO 8854-ийн I(n) шинж: эхлэх эргэлт n₀, 1800 ба 6000 мин⁻¹-ийн гүйдэл). Пульсацийн давтамж 6·f<sub>эл</sub>, f<sub>эл</sub> = p·n/60; нэг диод тасрахад гүүрийн хэлбэр алдагдаж f<sub>эл</sub> давтамжтай гүн уналт, гаралт ≈ ⅔ хүртэл буурна. Хэвийн пульсаци АКБ дээр ≲ 0.5 В p-p (сургалтын шалгуур).</p>" +
      "<p><b>Тохируулагч:</b> өдөөлтийн гүйдлийг ШИМ-ээр (D) удирдаж U<sub>тохир</sub>(T) = 14.2 − 0.010·(T − 25) В (13.6…14.8) хадгална; хүйтэнд АКБ-ийн цэнэг авах чадвар буурдаг тул хүчдэлийг өсгөнө, халуунд хийжилт, ус алдалтаас хамгаалж бууруулна. Оосор гулсвал n<sub>ген</sub> = i·n<sub>хөд</sub>·(1 − s) буурч, ачааллын үед гаралт тасалдана.</p>" +
      "<p><b>АКБ:</b> эсийн тайван хүчдэл ≈ SG + 0.84 В ⇒ OCV = Σ(SG<sub>i</sub> + 0.84); SG = 1.265 (100 %) … 1.120 (0 %). Ареометрийн заалтыг 26.7 °C-д засна: SG<sub>26.7</sub> = SG<sub>T</sub> + 0.0007·(T − 26.7). Эсүүдийн зөрүү ≥ 0.050 бол сул эс. Цэнэглэсний дараах <b>гадаргуугийн цэнэг</b> OCV-г 0.1–0.25 В өсгөдөг — 2 мин гэрэл асааж эсвэл хэдэн цаг хүлээж арилгана. <b>SAE J537 CCA:</b> бүрэн цэнэгтэй АКБ-ийг −18 °C-д тогтворжуулж, нэрлэсэн CCA гүйдлээр 30 с цэнэг алдуулахад U<sub>30</sub> ≥ 7.2 В. Загвар: U = OCV − I·R<sub>i</sub>(T, SOC) − I·R<sub>p</sub>(1 − e<sup>−t/τ</sup>).</p>" +
      "<p><b>Цахилгааны баланс:</b> жолоодлогын профайл (сул явалт / хот / зам)-ын хувь бүрт генераторын U<sub>тохир</sub>-д өгөх хамгийн их гүйдэл I<sub>max</sub>(i·n)-ийг ачаалал I<sub>L</sub> ба АКБ-ийн цэнэг авах гүйдэлтэй харьцуулна: Σw<sub>k</sub>·I<sub>АКБ,k</sub> &lt; 0 бол АКБ аажмаар цэнэгээ алдана. Бүх коэффициент, шалгуур — сургалтын утга.</p>",
    safety: "Эргэлдэх оосор, дамрын хаалтыг хаана; урт үс, ороолт, бөгж хориглоно. АКБ-ийн электролит (H₂SO₄) идэмхий — нүдний шил, хүчилд тэсвэртэй бээлий, хормогч; ареометрийн дуслыг хүчил саармагжуулагчаар (сод) арилгана. Цэнэглэх үед устөрөгч ялгардаг — агааржуулна, оч, гал гаргахгүй; клеммийг салгахдаа эхлээд «−», холбохдоо сүүлд нь «−». Нүүрсэн реостат, J537 сорилын үед кабель, реостат халдаг — хүрэхгүй. Генератор ажиллаж байхад АКБ-ийн клеммийг салгахгүй (хүчдэлийн огцом үсрэлт электроникийг гэмтээнэ).",
    steps: ["Моторыг асааж эргэлт, ачааллыг өөрчлөн U, I, пульсацийг хэмжинэ; I–n шинжийг авна", "Ареометрээр 6 эсийн нягт, OCV-г хэмжиж SOC ба сул эсийг тогтооно", "SAE J537 CCA сорил хийнэ (бүрэн цэнэгтэй үед)", "Хэрэглэгчдийг асааж T-г өөрчлөн цахилгааны баланс тооцно", "Хэмжилтээр гэмтлийг олж оношоо шалгуулна"],
    params: [
      { k: "ne", n: "Хөдөлгүүрийн эргэлт", u: "мин⁻¹", min: 0, max: 6000, step: 50, v: 800 },
      { k: "rat", n: "Дамрын харьцаа i", min: 2.2, max: 3.2, step: 0.1, v: 2.8 },
      { k: "cp", n: "Нүүрсэн реостат", u: "А", min: 0, max: 150, step: 5, v: 0 },
      ...GLOAD.map(([k, n]) => ({ k, n, bool: true, v: false })),
      { k: "ta", n: "Орчны / АКБ-ийн T", u: "°C", min: -30, max: 50, step: 1, v: 20 },
      { k: "soc", n: "АКБ-ийн анхны SOC", u: "%", min: 10, max: 100, step: 5, v: 80 },
      { k: "cell", n: "Ареометрийн эс №", min: 1, max: 6, step: 1, v: 1 },
      { k: "tm", n: "Хугацааны хурдасгал (АКБ)", u: "×", min: 1, max: 600, step: 1, v: 60 },
      { k: "flt", n: "Нуугдмал гэмтэл", opts: Object.entries(GFLT), v: "rand" },
      { k: "dg", n: "Таны онош", opts: Object.entries(GFLT).filter(([k]) => k !== "rand"), v: "none" },
      { k: "cv", n: "График", opts: [["In", "I–n шинж"], ["ut", "U, I (хугацаа)"], ["soc", "OCV ↔ SOC"], ["cca", "J537: U(t)"]], v: "In" },
    ],
    actions: [{ k: "run", n: "Мотор асаах", pri: true, icon: "play" }, { k: "meas", n: "Хэмжих", icon: "rec" }, { k: "in", n: "I–n шинж авах", icon: "board" }, { k: "hyd", n: "Ареометрээр хэмжих", icon: "drop" },
      { k: "ocv", n: "OCV хэмжих", icon: "eye" }, { k: "surf", n: "Гадаргуугийн цэнэг арилгах", icon: "bolt" }, { k: "cca", n: "SAE J537 CCA сорил", icon: "timer" }, { k: "bal", n: "Цахилгааны баланс", icon: "zap" }, { k: "diag", n: "Онош шалгах", icon: "check" }],
    chart: { x: "n, мин⁻¹", y: "I, А", type: "both", series: [{ n: "I" }] },
    cols: ["n хөд / ген", "U, В", "I ген, А", "I ачаалал, А", "I АКБ, А", "I_f / D", "Пульсаци, В", "SOC, %", "Тайлбар"],
    view: { pos: [-0.3, 6.2, 13.4], target: [-0.3, 1.7, -0.5] },
    reset() { seed = newSeed(); resetAll(); X.result(null); },
    onParam(k) {
      const c = cfg();
      if (k === "flt") { seed = newSeed(); S.flt = pickFlt(); S.wc = Math.floor(rng(seed ^ 0x71)() * 6); refit(); S.diag = null; X.note("Гэмтлийн тохиргоо шинэчлэгдлээ"); setChart(); }
      if (k === "soc") { S.soc = c.soc; S.vs = 0; }
      if (k === "cv") setChart();
      drawBoard(true);
    },
    onAction(k) {
      const c = cfg();
      if (k === "run") { S.run = !S.run; X.act("run", { n: S.run ? "Мотор зогсоох" : "Мотор асаах", icon: S.run ? "stop" : "play", on: S.run }); if (S.run && S.cca) { S.cca = null; X.note("J537 сорил тасарлаа", true); } }
      else if (k === "meas") measure();
      else if (k === "in") inTest();
      else if (k === "hyd") hydro();
      else if (k === "ocv") ocvMeas();
      else if (k === "surf") { if (S.ne > 50) { X.note("Хөдөлгүүр зогссон үед хийнэ", true); return; } S.vs = 0; S.soc = Math.max(0, S.soc - 130 * 120 / 12.5 / 3600 / CAH); X.note("Гэрлийг 2 мин асааж гадаргуугийн цэнэгийг арилгалаа"); }
      else if (k === "cca") ccaStart();
      else if (k === "bal") balance();
      else if (k === "diag") { const g = pickOf(GFLT, P.dg, "none"); S.diag = g === S.flt; X.note(S.diag ? "Онош зөв!" : "Онош буруу — хэмжилтээ давтана уу", !S.diag); X.step(4); X.row(["Онош", "—", "—", "—", "—", "—", "—", "—", `${GFLT[g]}: ${S.diag ? "зөв" : "буруу"}`]); }
      verdict(); drawBoard(true);
    },
    tick(dt) {
      const d = clamp(dt, 0, 0.05), c = cfg();
      if (S.cca) { ccaStep(d * 5); S.U = S.cca ? S.cca.U : ocv(); S.Id = 0; S.IL = S.cca ? CCA : 0; S.Ib = S.cca ? -CCA : 0; }
      else {
        const n = Math.max(1, Math.ceil(d / 0.002)), h = d / n, hs = h * c.tm;
        for (let s = 0; s < n; s++) {
          S.ne += ((S.run ? c.ne : 0) - S.ne) * (1 - Math.exp(-h / 0.6)); const wa = TAU * Math.max(1, S.na) / 60, Ta = S.U * S.Id / AG.eta / wa;
          const slip = S.flt === "belt" ? clamp(0.03 + Ta / 7, 0, 0.5) : 0.005; S.na = S.ne * c.rat * (1 - slip);
          const e = vset(c.ta) - S.U; S.Di = clamp(S.Di + 40 * e * h, -0.2, 1); S.D = S.flt === "reg" ? 1 : S.na > 50 ? clamp(2.5 * e + S.Di, 0, 1) : 0;
          S.If += (S.D * S.U * ifMax() / AG.Rf - S.If) * (1 - Math.exp(-h / AG.tf)); node(c);
          S.soc = clamp(S.soc + S.Ib * hs * (S.Ib > 0 ? 0.92 : 1) / (CAH * 3600), 0, 1);
          S.vs = S.Ib > 1 ? S.vs + (0.25 * Math.min(1, S.Ib / 10) - S.vs) * (1 - Math.exp(-hs / 120)) : S.vs * Math.exp(-hs / (S.Ib < -5 ? 5 : 900));
        }
        S.t += d;
      }
      S.th += S.na / 60 * TAU * d * (S.na > 400 ? 400 / S.na : 1); rot.rotation.z = -(S.th % TAU); pul2.rotation.z = rot.rotation.z; pul1.rotation.z = -((S.th / c.rat) % TAU);
      const ph = (S.th * AG.p) % TAU, on = S.Id > 0.5;
      for (let i = 0; i < 6; i++) { const ok = !(i === 0 && S.flt === "dopen"), cond = on && Math.cos(ph - (i % 3) * TAU / 3 - (i >= 3 ? Math.PI : 0)) > 0.5; dioM[i].emissive.copy(i === 0 && S.flt === "dshort" ? DC[1] : DC[0]); dioM[i].emissiveIntensity = i === 0 && S.flt === "dshort" ? 1.5 : ok && cond ? clamp(S.Id / 60, 0.3, 1.8) : 0; }
      lampM.emissiveIntensity = S.ne > 200 && S.U < 13.0 ? 2 : S.ne < 50 ? 1.2 : 0;
      for (let i = 0; i < 6; i++) setCm(elM[i].color, clamp((cellSG(i) - 1.10) / 0.18, 0, 1) * 0.45 + 0.15, C3);
      frM.opacity = S.cca ? 0.45 : 0; gA.set(S.cca ? CCA : c.cp); gV.set(S.U);
      for (let i = 0; i < GLOAD.length; i++) ldM[i].emissiveIntensity = c.ld[i] ? clamp((S.U / 13.5) ** 3.4, 0, 1.4) * 1.6 : 0;
      const ci = c.cell - 1, sg = cellSG(ci) - 0.0007 * (c.ta - 26.7); hyd.position.set(BX - 1.05 + ci * 0.42, 1.95, BZ); flo.position.y = 0.05 + clamp((sg - 1.10) / 0.2, 0, 1) * 0.35;
      if (I._g(d)) { drawBoard(); setL(lbS, `${nf(S.U, 2)} В · ${nf(S.Id, 0)} А · ${nf(S.na, 0)} мин⁻¹`); if (c.cv === "ut" && !S.cca && (S.ne > 10 || Math.abs(S.Ib) > 0.5)) { const t = +S.t.toFixed(1); X.plot(0, t, +S.U.toFixed(2)); X.plot(1, t, +(S.Ib / 10).toFixed(2)); X.plot(2, t, +(S.Id / 10).toFixed(2)); } }
    },
    _g: gate(8),
    read() { const c = cfg(); return [["n хөд / ген", `${nf(S.ne, 0)} / ${nf(S.na, 0)}`, "мин⁻¹"], ["U (B+)", nf(S.U, 2), "В"], ["U тохир", nf(vset(c.ta), 2), "В"], ["I ген", nf(S.Id, 1), "А"], ["I АКБ", nf(S.Ib, 1), "А"], ["I_f / D", `${nf(S.If, 2)} А / ${nf(S.D * 100, 0)} %`], ["Пульсаци", nf(RPP * S.Id * ZS, 2), "В p-p"], ["SOC / OCV", `${nf(S.soc * 100, 1)} % / ${nf(ocv(), 2)} В`]]; },
    busy: () => S.run || !!S.cca,
    snap: () => ({ seed, flt: S.flt, wc: S.wc, soc: +S.soc.toFixed(4), vs: +S.vs.toFixed(3), run: S.run, hy: S.hy.map((v) => (v == null ? null : +v.toFixed(3))), cca: S.ccaRes ? [+S.ccaRes.U30.toFixed(3), +S.ccaRes.Iest.toFixed(0), S.ccaRes.ok ? 1 : 0] : null, diag: S.diag }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; resetAll(); }
      S.flt = pickOf(GFLT, s.flt, "none"); if (S.flt === "rand") S.flt = "none"; S.wc = clamp(s.wc | 0, 0, 5); refit();
      S.soc = num(s.soc, 0, 1, S.soc); S.vs = num(s.vs, 0, 0.3, 0); S.run = !!s.run; X.act("run", { n: S.run ? "Мотор зогсоох" : "Мотор асаах", icon: S.run ? "stop" : "play", on: S.run });
      if (Array.isArray(s.hy)) for (let i = 0; i < 6; i++) S.hy[i] = s.hy[i] == null ? null : num(s.hy[i], 1.0, 1.35, null);
      if (Array.isArray(s.cca) && s.cca.length >= 3) { const U30 = num(s.cca[0], 0, 13, 0); S.ccaRes = { U30, Iest: num(s.cca[1], 0, 2000, 0), pass: U30 >= 7.2, ok: !!s.cca[2], pts: [] }; }
      S.diag = s.diag == null ? null : !!s.diag; node(cfg()); verdict(); drawBoard(true);
    },
    dispose() { disp.forEach((m) => m.dispose()); },
  };
  const C3 = [0, 0, 0], DC = [X.col("#22c55e"), X.col("#ef4444")];
  return I;
};

/* ======================= obd — OBD-II оношилгоо: DTC, freeze frame, PID, монитор, 2 аяллын логик, сорил → засвар → баталгаажуулалт ======================= */
const OFLT = { rand: "Санамсаргүй (нууц)", vac: "Вакуум алдагдал", maf: "MAF бохирдсон", o2: "λ-зонд B1S1 удаан", coil: "Ороомог сул", plug: "Лаа элэгдсэн", therm: "Термостат онгорхой" };
const OLEAK = { gask: "Коллекторын жийргэвч", pcv: "PCV хоолой", bst: "Өсгөгчийн хоолой" };
const OPART = { gask: ["Коллекторын жийргэвч", 85000], pcv: ["PCV хоолой", 25000], bst: ["Өсгөгчийн хоолой", 30000], mafc: ["MAF цэвэрлэх", 15000], maf: ["MAF мэдрэгч", 320000], o2: ["λ-зонд B1S1", 180000], coil: ["Ороомог (цил. №)", 120000], plug: ["Лаа (цил. №)", 18000], therm: ["Термостат", 65000] };
const OTEST = { smoke: "Утааны сорил", mafc: "MAF ↔ тооцоолсон урсгал", o2r: "λ-зондын хариу (снап)", swap: "Ороомог солих сорил", plug: "Лаа шалгах", ir: "Дээд хоолойн T (IR)" };
const OOP = { koeo: "KOEO (гал асаалттай)", idle: "Сул явалт", n2500: "2500 мин⁻¹ ачаалалгүй", drive: "Зам 80 км/ц" };
const ODTC = { P0101: "MAF — муж/гүйцэтгэл", P0128: "Хөргөлтийн T термостатын T-ээс бага", P0133: "λ B1S1 — удаан хариу", P0171: "Систем хэт ядуу (B1)", P0300: "Олон цилиндрт гал алдалт", P0301: "1-р цил. гал алдалт", P0302: "2-р цил. гал алдалт", P0303: "3-р цил. гал алдалт", P0304: "4-р цил. гал алдалт" };
// ажлын нөхцөл (2.0 л, 4 цил., Улаанбаатар BARO 86.5 кПа — сургалтын): n, MAP, v, TPS, VE, түлш таслалт
const OPD = { koeo: [0, 86.5, 0, 0, 0, 0], idle: [750, 33, 0, 0, 0.6, 0], n2500: [2500, 26, 0, 6, 0.68, 0], drive: [2200, 52, 80, 14, 0.84, 0], accel: [2800, 72, 50, 30, 0.88, 0], decel: [1600, 20, 50, 0, 0.55, 1] };
const BAROU = 86.5, VDISP = 0.002;
// drive cycle (сим. с): хүйтэн асаалт → сул явалт → хурдасгах → 80 км/ц → удаашрах → сул явалт → 2500
const DCYC = [["idle", 150, "Хүйтэн асаалт, сул явалт"], ["accel", 40, "Хурдасгах"], ["drive", 330, "Тогтмол 80 км/ц"], ["decel", 30, "Удаашрах (түлш таслалт)"], ["idle", 120, "Сул явалт"], ["n2500", 60, "2500 мин⁻¹"]];
const MONS = [["mis", "Гал алдалт", 1], ["fuel", "Түлшний систем", 1], ["ccm", "Иж бүрэн бүрэлдэхүүн", 1], ["cat", "Катализатор", 0], ["evap", "Ууршилтын систем", 0], ["o2", "λ-зонд", 0], ["htr", "λ-зондын халаагч", 0]];

M.obd = (X) => {
  const P = X.p; let seed = newSeed();
  const pid = { load: 0, ect: 20, stft: 0, ltft: 0, map: BAROU, rpm: 0, vss: 0, iat: 20, maf: 0, tps: 0, o2u: 0.45, o2d: 0.45, cl: false };
  const S = { flt: "vac", leak: "gask", cyl: 3, coilAt: 3, fixed: false, op: "koeo", opT: 0, ect: 20, hose: 20, lt: [0, 0], stm: 0, ph: 0, o2u: 0.45, runT: 0, cum: 0, T0: 20, lean: 0, mis: [0, 0, 0, 0], misW: 0, revW: 0, misDC: [0, 0, 0, 0],
    tr: null, pend: {}, conf: {}, ff: null, mon: {}, m06: { tLR: null, tRL: null, cat: null }, cyc: null, smoke: 0, cost: 0, wrong: 0, tests: 0, log: [], verified: false, cleared: false, trips: 0 };
  const cfg = () => ({ op: pickOf(OOP, P.op, "idle"), ta: num(P.ta, -30, 35, -10), fuel: num(P.fuel, 0, 100, 60), tm: num(P.tm, 1, 60, 20), pg: pickOf({ dtc: 1, ff: 1, pid: 1, mon: 1, m06: 1 }, P.pg, "dtc"), tst: pickOf(OTEST, P.tst, "smoke"), part: pickOf(OPART, P.part, "gask"), cyl: clamp(Math.round(num(P.cyl, 1, 4, 1)), 1, 4), cv: pickOf({ trim: 1, o2: 1, ect: 1, mis: 1 }, P.cv, "trim") });
  function pickFlt() { const k = pickOf(OFLT, P.flt, "rand"), r = rng(seed ^ 0x0b); const f = k !== "rand" ? k : ["vac", "maf", "o2", "coil", "plug", "therm"][Math.min(5, Math.floor(r() * 6))];
    S.leak = ["gask", "pcv", "bst"][Math.min(2, Math.floor(r() * 3))]; S.cyl = 1 + Math.min(3, Math.floor(r() * 4)); S.coilAt = S.cyl; return f; }
  const fx = (k) => S.flt === k && !S.fixed;
  const freshTrip = () => ({ det: {}, snap: {}, ran: {}, o2T: 0, catT: 0, clT: 0, revs: 0, drv: 0 }); S.tr = freshTrip();
  // ---- хөдөлгүүрийн тогтвортой загвар (ажлын нөхцөл бүрт) ----
  const curOp = () => (S.cyc ? DCYC[S.cyc.i][0] : cfg().op);
  function air(op, iat) { const o = OPD[op]; if (!o[0]) return 0; const rho = o[1] * 1000 / (287 * (iat + 273.15)); return o[4] * rho * VDISP * o[0] / 120 * 1000; }
  const leakG = (op) => { if (!fx("vac") || !OPD[op][0]) return 0; return 0.85 * Math.sqrt(clamp((BAROU - OPD[op][1]) / (0.47 * BAROU), 0, 1)); };
  const mafE = (m) => (fx("maf") ? -(0.04 + 0.22 * Math.min(1, m / 30)) : 0);
  function misP(op) { if (!OPD[op][0] || OPD[op][5]) return 0; const k = op === "idle" ? 0 : op === "n2500" ? 1 : 2; return fx("coil") ? [0.05, 0.065, 0.09][k] : fx("plug") ? [0.03, 0.045, 0.07][k] : 0; }
  const misCyl = () => (fx("coil") ? S.coilAt : S.cyl);
  function model(op, iat) { const m = air(op, iat), mm = Math.max(1e-6, (m - leakG(op)) * (1 + mafE(m))), fm = misP(op) / 4; return { m, mm, need: m > 0 ? m / mm - 1 + 0.9 * fm : 0, fm }; }
  const cellOf = (op) => (op === "idle" ? 0 : 1);
  function snapPid(q) { return { load: +q.load.toFixed(1), ect: +q.ect.toFixed(0), stft: +(q.stft * 100).toFixed(1), ltft: +(q.ltft * 100).toFixed(1), map: +q.map.toFixed(0), rpm: Math.round(q.rpm), vss: Math.round(q.vss), iat: Math.round(q.iat), maf: +q.maf.toFixed(2), tps: +q.tps.toFixed(1), cl: q.cl ? "CL" : "OL" }; }
  // ---- аяллын төгсгөл: 2 аяллын логик, MIL, бэлэн байдал ----
  const codeMon = { P0171: "fuel", P0101: "fuel", P0300: "mis", P0301: "mis", P0302: "mis", P0303: "mis", P0304: "mis", P0133: "o2", P0128: "ccm" };
  function endTrip() {
    const tr = S.tr; S.trips++;
    for (const code in ODTC) { const d = tr.det[code];
      if (d) { if (S.pend[code] || S.conf[code]) { if (!S.conf[code]) { S.conf[code] = { good: 0 }; if (!S.ff) S.ff = { code, ...tr.snap[code] }; } else S.conf[code].good = 0; delete S.pend[code]; } else S.pend[code] = true; }
      else if (tr.ran[codeMon[code]]) { delete S.pend[code]; if (S.conf[code]) S.conf[code].good++; } }
    for (const k in tr.ran) if (tr.ran[k]) S.mon[k] = true;
    const ok = !Object.keys(tr.det).length && S.mon.cat && S.mon.o2 && S.cleared && S.fixed; if (ok) S.verified = true;
    X.row([`Аялал ${S.trips}`, Object.keys(tr.det).join(", ") || "илрээгүй", Object.keys(S.pend).join(", ") || "—", Object.keys(S.conf).map((c) => `${c}${S.conf[c].good ? ` (${S.conf[c].good} сайн)` : ""}`).join(", ") || "—", mil() ? "АСААЛТТАЙ" : "унтарсан", MONS.filter(([k, , c]) => !c && !S.mon[k]).map(([, n]) => n).join(", ") || "бүгд бэлэн"]);
    S.tr = freshTrip(); S.runT = 0; S.cum = 0; S.T0 = S.ect; S.lean = 0; S.misW = 0; S.revW = 0; S.misDC.fill(0);
  }
  const mil = () => Object.values(S.conf).some((c) => c.good < 3);
  // ---- анхны түүх (үйлчлүүлэгч MIL асаалттай ирсэн): 2 өмнөх аялал ----
  function history() {
    const ta = cfg().ta, iat = ta + 8, rep = { vac: ["idle", ["P0171"]], maf: ["drive", ["P0171", "P0101"]], o2: ["drive", ["P0133"]], coil: ["drive", ["P0300", "P030" + S.coilAt]], plug: ["drive", ["P0300", "P030" + S.cyl]], therm: ["drive", ["P0128"]] }[S.flt];
    for (const op of ["idle", "drive"]) { const q = model(op, iat); S.lt[cellOf(op)] = clamp(q.need, -0.25, 0.25); }
    const op = rep[0], q = model(op, iat), o = OPD[op], ect = S.flt === "therm" ? 61 : 90, lt = S.lt[cellOf(op)], st = clamp(q.need - lt, -0.25, 0.25);
    const ff = snapPid({ load: q.m / Math.max(1e-6, 0.95 * BAROU * 1000 / (287 * (iat + 273.15)) * VDISP * o[0] / 120 * 1000) * 100, ect, stft: st, ltft: lt, map: o[1], rpm: o[0], vss: o[2], iat, maf: q.mm, tps: o[3], cl: true });
    for (const c of rep[1]) S.conf[c] = { good: 0 }; S.ff = { code: rep[1][0], ...ff };
    for (const [k, , c] of MONS) S.mon[k] = !!c || k === "htr" || (k === "o2" && S.flt !== "therm") || (k === "cat" && S.flt !== "therm" && S.flt !== "o2") || (k === "evap" && ta >= 4.4);
  }

  /* ---- 3D: хөдөлгүүрийн тасалгаа ---- */
  const disp = [], hm = hitMat(); disp.push(hm);
  const floor = X.rbox(12.4, 0.15, 5.4, 0.05, "#3f3f46", { r: 0.9 }); X.add(floor, -0.6, 0, -0.2);
  [-2.65, 2.25].forEach((z) => { const r = X.rbox(12.4, 1.0, 0.3, 0.06, "#1e3a8a", { m: 0.4, r: 0.4 }); X.add(r, -0.6, 0.15, z); });
  const fw = X.rbox(0.25, 2.6, 5.0, 0.05, "#1e293b"); X.add(fw, 5.5, 0.15, -0.2); X.tag(fw, "Галт хана (firewall)");
  const rad = X.rbox(0.3, 2.2, 3.8, 0.04, "#475569", { m: 0.5 }); X.add(rad, -6.4, 0.3, -0.3); X.tag(rad, "Радиатор (хөргөлтийн шингэн), сэнс");
  const blk = X.rbox(3.0, 1.6, 1.6, 0.1, "#64748b", { m: 0.4, r: 0.5 }); X.add(blk, -0.6, 0.3, 0); X.tag(blk, "2.0 л, 4 цилиндр бензин хөдөлгүүр (хөндлөн байрлалтай)");
  const head = X.rbox(3.1, 0.5, 1.5, 0.08, "#94a3b8", { m: 0.5, r: 0.4 }); X.add(head, -0.6, 1.9, 0);
  const vcov = X.rbox(2.9, 0.35, 1.2, 0.12, "#b91c1c", { r: 0.35 }); X.add(vcov, -0.6, 2.4, 0);
  const coilX = [-1.65, -0.95, -0.25, 0.45], coilM = []; coilX.forEach((x, i) => { const m = own(X, "#111827", { r: 0.5, e: "#f97316", ei: 0 }); coilM.push(m); disp.push(m); const c = X.cyl(0.15, 0.15, 0.55, m); X.add(c, x, 2.75, 0);
    const h = hitBall(X, 0.24, hm); X.add(h, x, 3.05, 0); X.tag(h, `Асаалтын ороомог — ${i + 1}-р цилиндр (дарж сонгоно)`, () => { X.setParam("cyl", i + 1); X.setParam("part", "coil"); X.note(`${i + 1}-р цилиндр сонгогдлоо`); }); });
  const plen = cylA(X, 0.32, 3.0, X.mat("#cbd5e1", { m: 0.6, r: 0.35 }), "x", 20); plen.position.set(-0.6, 2.05, 1.3); X.g.add(plen); X.tag(plen, "Сорох коллектор (plenum)");
  coilX.forEach((x) => X.g.add(X.tube([[x, 2.05, 1.05], [x, 2.0, 0.9], [x, 1.95, 0.78]], 0.11, "#cbd5e1")));
  const gask = X.box(3.0, 0.14, 0.08, "#a16207"); X.add(gask, -0.6, 1.88, 0.78); X.tag(gask, "Сорох коллекторын жийргэвч", () => X.setParam("part", "gask"));
  const thb = cylA(X, 0.28, 0.35, X.mat("#475569", { m: 0.7 }), "x", 18); thb.position.set(-2.3, 2.05, 1.3); X.g.add(thb);
  X.g.add(X.tube([[-2.48, 2.05, 1.3], [-3.0, 2.0, 1.5], [-3.6, 1.85, 1.6], [-4.2, 1.6, 1.6]], 0.2, "#1f2937"));
  const abox = X.rbox(1.3, 0.8, 1.2, 0.08, "#111827"); X.add(abox, -4.8, 1.1, 1.5); X.tag(abox, "Агаар шүүрийн хайрцаг");
  const maf = X.rbox(0.42, 0.32, 0.36, 0.04, "#0f172a"); X.add(maf, -3.55, 1.98, 1.6); X.tag(maf, "MAF мэдрэгч (халуун хальс), г/с", () => X.setParam("part", "maf"));
  const pcv = X.tube([[0.6, 2.7, 0.4], [0.9, 2.75, 0.9], [0.95, 2.35, 1.2]], 0.05, "#111827"); X.g.add(pcv); X.tag(pcv, "PCV хоолой (картерын агааржуулалт)", () => X.setParam("part", "pcv"));
  const bst = cylA(X, 0.8, 0.45, X.mat("#27272a", { m: 0.5, r: 0.4 }), "x", 28); bst.position.set(5.1, 1.7, -1.3); X.g.add(bst); X.tag(bst, "Тоормосны вакуум өсгөгч");
  const bhose = X.tube([[4.85, 1.9, -0.9], [3.2, 2.4, 0.2], [1.6, 2.3, 1.1], [0.9, 2.1, 1.3]], 0.05, "#111827"); X.g.add(bhose); X.tag(bhose, "Өсгөгчийн вакуум хоолой", () => X.setParam("part", "bst"));
  coilX.forEach((x) => X.g.add(X.tube([[x, 1.85, -0.75], [x + 0.1, 1.55, -1.15], [lerp(x, -0.6, 0.6), 1.2, -1.45], [-0.3, 1.0, -1.55]], 0.1, "#78716c")));
  X.g.add(X.tube([[-0.3, 1.0, -1.55], [0.4, 0.95, -1.6], [1.0, 0.95, -1.6]], 0.14, "#57534e"));
  const cat = cylA(X, 0.36, 1.4, X.mat("#a8a29e", { m: 0.7, r: 0.4 }), "x", 20); cat.position.set(1.8, 0.95, -1.6); X.g.add(cat); X.tag(cat, "Гурван үйлчилгээт катализатор (O₂ хадгалах чадвар)");
  X.g.add(X.tube([[2.5, 0.95, -1.6], [3.6, 0.8, -1.7], [4.6, 0.5, -1.8]], 0.12, "#57534e"));
  const o2a = cylA(X, 0.07, 0.45, X.mat("#a3a3a3", { m: 0.8 }), "y", 12); o2a.position.set(0.55, 1.2, -1.6); X.g.add(o2a); X.tag(o2a, "λ-зонд B1S1 (катализаторын өмнө) — дарж сонгоно", () => X.setParam("part", "o2"));
  const o2b = cylA(X, 0.07, 0.45, X.mat("#a3a3a3", { m: 0.8 }), "y", 12); o2b.position.set(2.75, 1.1, -1.65); X.g.add(o2b); X.tag(o2b, "λ-зонд B1S2 (катализаторын дараа)");
  const tst = cylA(X, 0.16, 0.3, X.mat("#d4d4d8", { m: 0.6 }), "x", 14); tst.position.set(-2.25, 2.15, -0.2); X.g.add(tst); X.tag(tst, "Термостатын орон сууц", () => X.setParam("part", "therm"));
  const hoseM = own(X, "#111827", { r: 0.6, e: "#ef4444", ei: 0 }); disp.push(hoseM); const uhose = X.tube([[-2.4, 2.15, -0.2], [-3.8, 2.4, -0.4], [-5.2, 2.2, -0.6], [-6.2, 2.1, -0.6]], 0.09, hoseM); X.g.add(uhose); X.tag(uhose, "Радиаторын дээд хоолой (IR термометрээр хэмжинэ)");
  // кабин тал: DLC, MIL, сканнер; утааны машин; оношилгооны дэлгэц
  const dash = X.rbox(1.6, 1.4, 1.2, 0.06, "#27272a"); X.add(dash, 6.6, 0.15, 1.4); const dlc = X.rbox(0.36, 0.18, 0.12, 0.03, "#0f172a"); X.add(dlc, 6.6, 0.9, 2.02); X.tag(dlc, "OBD-II холбогч (SAE J1962, 16 зүү): 4/5 масс, 6/14 CAN, 16 АКБ+");
  const milM = own(X, "#3f3f46", { e: "#f59e0b", ei: 0 }); disp.push(milM); const milL = X.sphere(0.12, milM); X.add(milL, 6.6, 1.35, 2.0); X.tag(milL, "MIL — хөдөлгүүрийн хяналтын гэрэл");
  const scan = X.device({ w: 1.0, h: 1.5, d: 0.25, color: "#f59e0b", screen: { w: 0.8, h: 0.6, y: 1.05, px: 256, bg: "#0b1220" } }); X.add(scan.g, 7.3, 0.15, 2.4); scan.g.rotation.x = -0.4; X.tag(scan.g, "Гар сканнер (SAE J1979 / ISO 15031)");
  X.g.add(X.tube([[6.6, 0.9, 2.08], [6.9, 0.6, 2.4], [7.3, 0.4, 2.5]], 0.025, "#111827"));
  const smk = X.rbox(0.9, 0.7, 0.7, 0.06, "#64748b"); X.add(smk, -5.6, 0.15, 2.7); X.tag(smk, "Утааны машин (бага даралтын, хүнсний тос — сорох замд утаа оруулна)");
  X.g.add(X.tube([[-5.3, 0.8, 2.6], [-4.9, 1.3, 2.3], [-4.4, 1.5, 1.9]], 0.04, "#475569"));
  const bd = board(X, 8.4, 2.6, { y: 3.0, px: 1280 }); X.add(bd.g, -0.3, 0, -3.1); X.tag(bd.scr.mesh, "Оношилгооны программ (сканнер): DTC, freeze frame, PID, монитор, Mode 06");
  // утааны бөөмс
  const NSM = low() ? 300 : 700, smPos = new Float32Array(NSM * 3), smG = new T.BufferGeometry(); smG.setAttribute("position", new T.BufferAttribute(smPos, 3)); disp.push(smG);
  const smMat = new T.PointsMaterial({ color: X.col("#e5e7eb"), size: 0.13, transparent: true, opacity: 0.0, depthWrite: false }); disp.push(smMat); const smoke = new T.Points(smG, smMat); X.g.add(smoke);
  const SMP = Array.from({ length: NSM }, () => ({ x: 0, y: -9, z: 0, v: 0, l: 0 })), smR = rng(99);
  const LPOS = { gask: [-0.6, 1.9, 0.85, 1.3], pcv: [0.9, 2.75, 0.9, 0.15], bst: [3.2, 2.4, 0.2, 0.2] };

  /* ---- дэлгэц ---- */
  let bdK = "";
  function drawBoard(force) {
    const c = cfg(), key = `${c.pg}|${S.op}|${(pid.ect) | 0}|${(pid.stft * 200) | 0}|${(pid.ltft * 200) | 0}|${pid.rpm | 0}|${S.trips}|${Object.keys(S.conf).join()}|${Object.keys(S.pend).join()}|${S.cyc ? S.cyc.i + ":" + (S.cyc.t | 0) : ""}|${S.misDC.join()}`; if (!force && key === bdK) return; bdK = key;
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); g.fillStyle = "#1e293b"; g.fillRect(0, 0, W, 40);
      const tabs = [["dtc", "DTC (03/07)"], ["ff", "Freeze frame (02)"], ["pid", "PID (01)"], ["mon", "Монитор"], ["m06", "Mode 06"]]; let tx = 12;
      for (const [k, n] of tabs) { g.font = F(18, 800); const w = g.measureText(n).width + 24; g.fillStyle = k === c.pg ? "#2563eb" : "#334155"; g.fillRect(tx, 6, w, 28); txt(g, n, tx + 12, 20, { f: F(18, 800), c: "#f8fafc" }); tx += w + 8; }
      txt(g, `MIL: ${mil() ? "АСААЛТТАЙ" : "унтарсан"}`, W - 14, 20, { f: F(19, 800), c: mil() ? "#fbbf24" : "#86efac", a: "right" });
      let y = 70; const row = (a, b, col, x2) => { txt(g, a, 20, y, { f: F(19, 700), c: "#cbd5e1" }); txt(g, b, x2 || 560, y, { f: F(19, 800), c: col || "#f8fafc" }); y += 29; };
      if (S.cyc) txt(g, `Drive cycle: ${DCYC[S.cyc.i][2]} — ${nf(S.cyc.t, 0)}/${DCYC[S.cyc.i][1]} с`, W - 14, H - 18, { f: F(18, 800), c: "#fde047", a: "right" });
      // доод тайлбар: drive cycle-ийн мөрийн (H − 18) дээр, W − 40 өргөнд measureText-ээр хувааж доороос дээш зурна — давхцахгүй, хэтрэхгүй
      const foot = (s0, px, col) => { const fnt = F(px, 700), ls = wrapLines(g, s0, W - 40, fnt).slice(0, 3), yb = S.cyc ? H - 46 : H - 18; ls.forEach((l, i) => txt(g, l, 20, yb - (ls.length - 1 - i) * Math.round(px * 1.3), { f: fnt, c: col })); };
      if (c.pg === "dtc") {
        txt(g, "Баталгаажсан DTC (Mode 03):", 20, y, { f: F(20, 800), c: "#e2e8f0" }); y += 30; const cf = Object.keys(S.conf); if (!cf.length) row("—", "");
        for (const k of cf) row(k, `${ODTC[k]}${S.conf[k].good ? ` · ${S.conf[k].good} сайн аялал` : ""}`, "#fca5a5", 130);
        y += 8; txt(g, "Хүлээгдэж буй DTC (Mode 07):", 20, y, { f: F(20, 800), c: "#e2e8f0" }); y += 30; const pd = Object.keys(S.pend); if (!pd.length) row("—", "");
        for (const k of pd) row(k, ODTC[k], "#fde68a", 130);
        foot(`Энэ аялалд илэрсэн: ${Object.keys(S.tr.det).join(", ") || "—"}`, 18, "#94a3b8");
      } else if (c.pg === "ff") {
        if (!S.ff) txt(g, "Freeze frame хадгалагдаагүй", 20, y, { f: F(20, 700), c: "#94a3b8" });
        else { const f = S.ff; txt(g, `DTC: ${f.code} — ${ODTC[f.code]}`, 20, y, { f: F(20, 800), c: "#fca5a5" }); y += 34;
          const L = [["Түлшний систем", f.cl === "CL" ? "битүү контур" : "нээлттэй"], ["Тооцсон ачаалал", f.load + " %"], ["ECT", f.ect + " °C"], ["STFT B1", f.stft + " %"], ["LTFT B1", f.ltft + " %"], ["MAP", f.map + " кПа"], ["Эргэлт", f.rpm + " мин⁻¹"], ["Хурд", f.vss + " км/ц"], ["IAT", f.iat + " °C"], ["MAF", f.maf + " г/с"]];
          L.forEach(([a, b], i) => { const cx = i < 5 ? 20 : 620, cy = y + (i % 5) * 32; txt(g, a, cx, cy, { f: F(19, 700), c: "#cbd5e1" }); txt(g, b, cx + 330, cy, { f: F(19, 800), c: "#f8fafc" }); }); }
      } else if (c.pg === "pid") {
        const L = [["04 Тооцсон ачаалал", nf(pid.load, 1) + " %"], ["05 ECT", nf(pid.ect, 0) + " °C"], ["06 STFT B1", (pid.stft >= 0 ? "+" : "") + nf(pid.stft * 100, 1) + " %"], ["07 LTFT B1", (pid.ltft >= 0 ? "+" : "") + nf(pid.ltft * 100, 1) + " %"], ["0B MAP", nf(pid.map, 0) + " кПа"], ["0C Эргэлт", nf(pid.rpm, 0) + " мин⁻¹"],
          ["0D Хурд", nf(pid.vss, 0) + " км/ц"], ["0F IAT", nf(pid.iat, 0) + " °C"], ["10 MAF", nf(pid.maf, 2) + " г/с"], ["11 TPS", nf(pid.tps, 1) + " %"], ["14 λ B1S1", nf(pid.o2u, 2) + " В"], ["15 λ B1S2", nf(pid.o2d, 2) + " В"], ["03 Түлшний систем", pid.cl ? "CL" : "OL"]];
        L.forEach(([a, b], i) => { const cx = i < 7 ? 20 : 640, cy = y + (i % 7) * 31; txt(g, "PID " + a, cx, cy, { f: F(19, 700), c: "#cbd5e1" }); txt(g, b, cx + 560, cy, { f: F(19, 800), c: "#f8fafc", a: "right" }); });
      } else if (c.pg === "mon") {
        txt(g, "Бэлэн байдлын монитор (PID 01) — үргэлжилсэн / үе үе:", 20, y, { f: F(20, 800), c: "#e2e8f0" }); y += 32;
        for (const [k, n, cont] of MONS) row(`${n}${cont ? " (үргэлжилсэн)" : ""}`, S.mon[k] ? "бэлэн ✓" : "бэлэн бус", S.mon[k] ? "#86efac" : "#fca5a5");
        foot(`Идэвхжих нөхцөл: ECT ≥ 70 °C, битүү контур, 80 км/ц ≥ 20–60 с; EVAP: T_орчин 4.4–35 °C, түлш 15–85 % (одоо ${nf(c.ta, 0)} °C, ${nf(c.fuel, 0)} %)`, 17, "#94a3b8");
      } else {
        const m = S.m06; row("λ B1S1 хариу ядуу→баян", m.tLR == null ? "—" : `${nf(m.tLR, 0)} мс (хязгаар ≤ 100)`, m.tLR > 100 ? "#fca5a5" : "#86efac"); row("λ B1S1 хариу баян→ядуу", m.tRL == null ? "—" : `${nf(m.tRL, 0)} мс (хязгаар ≤ 100)`, m.tRL > 100 ? "#fca5a5" : "#86efac");
        row("Катализатор: сэлгэлтийн харьцаа S2/S1", m.cat == null ? "—" : `${nf(m.cat, 2)} (хязгаар ≤ 0.75)`, "#86efac");
        y += 6; txt(g, "Гал алдалт — энэ аялал (MID A2–A5):", 20, y, { f: F(20, 800), c: "#e2e8f0" }); y += 34;
        const mx = Math.max(10, ...S.misDC); for (let i = 0; i < 4; i++) { const w = S.misDC[i] / mx * 700; g.fillStyle = S.misDC[i] > 0 ? "#f97316" : "#334155"; g.fillRect(140, y - 11, Math.max(3, w), 22); txt(g, `Цил. ${i + 1}`, 20, y, { f: F(19, 700), c: "#cbd5e1" }); txt(g, String(Math.round(S.misDC[i])), 150 + Math.max(3, w), y, { f: F(19, 800), c: "#f8fafc" }); y += 30; }
      }
    });
    scan.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, "OBD-II", 10, 22, { f: F(22, 800), c: "#f8fafc" }); txt(g, `MIL ${mil() ? "ON" : "OFF"}`, W - 10, 22, { f: F(20, 800), c: mil() ? "#fbbf24" : "#86efac", a: "right" }); txt(g, `DTC: ${Object.keys(S.conf).length} / ${Object.keys(S.pend).length}`, 10, 60, { f: F(20, 700), c: "#cbd5e1" }); txt(g, `${nf(pid.rpm, 0)} мин⁻¹`, 10, 98, { f: F(20, 700), c: "#cbd5e1" }); txt(g, `${nf(pid.ect, 0)} °C`, 10, 136, { f: F(20, 700), c: "#cbd5e1" }); });
  }
  function setChart() {
    const c = cfg(); X.plotClear();
    if (c.cv === "trim") X.chartCfg({ x: "t (сим.), с", y: "%", type: "line", xr: null, yr: [-30, 30], lines: [{ y: 25, n: "+25 %", c: "#e11d48" }], series: [{ n: "STFT", c: "#2563eb" }, { n: "LTFT", c: "#16a34a" }, { n: "Нийт", c: "#f59e0b" }] });
    else if (c.cv === "o2") X.chartCfg({ x: "t, с", y: "U, В", type: "line", xr: null, yr: [0, 1], lines: [{ y: 0.45, n: "0.45 В", c: "#94a3b8" }], series: [{ n: "B1S1", c: "#dc2626" }, { n: "B1S2", c: "#2563eb" }] });
    else if (c.cv === "ect") X.chartCfg({ x: "t (сим.), с", y: "T, °C", type: "line", xr: null, yr: null, lines: [{ y: 71, n: "71 °C (P0128)", c: "#e11d48" }], series: [{ n: "ECT", c: "#dc2626" }, { n: "Дээд хоолой (IR)", c: "#2563eb" }] });
    else { X.chartCfg({ x: "Цилиндр", y: "Гал алдалт", type: "line", xr: null, yr: null, lines: [], series: [] }); X.bars(S.misDC.map((v, i) => [`${i + 1}`, Math.round(v), v > 0 ? "#f97316" : "#94a3b8"])); }
  }
  // ---- сорил ----
  function runTest() {
    const c = cfg(), op = curOp(), run = OPD[op][0] > 0, k = c.tst; let res = "", flag = false; S.tests++; X.step(1);
    if (k === "smoke") { if (run) { X.note("Утааны сорилыг хөдөлгүүр зогссон (KOEO) үед хийнэ", true); S.tests--; return; } S.smoke = 12; flag = fx("vac"); res = flag ? `утаа гарлаа: ${OLEAK[S.leak]}` : "сорох зам битүү — утаа гарсангүй"; }
    else if (k === "mafc") { if (op !== "n2500" && op !== "drive") { X.note("2500 мин⁻¹ эсвэл замын горимд хэмжинэ", true); S.tests--; return; } const q = model(op, pid.iat), r = q.mm / q.m; flag = r < 0.88; res = `MAF ${nf(q.mm, 1)} г/с ↔ тооцоолсон ${nf(q.m, 1)} г/с (${nf(r * 100, 0)} %)`; }
    else if (k === "o2r") { if (!pid.cl) { X.note("Битүү контурт (халсан) үед снап хийнэ", true); S.tests--; return; } const t = fx("o2") ? 260 : 70; S.m06.tLR = t + 8; S.m06.tRL = t; flag = t > 100; res = `снап: ядуу→баян ${t + 8} мс, баян→ядуу ${t} мс`; }
    else if (k === "swap") { const a = c.cyl, b = a % 4 + 1; if (fx("coil")) { if (S.coilAt === a) S.coilAt = b; else if (S.coilAt === b) S.coilAt = a; } S.misDC.fill(0); res = `ороомог ${a} ↔ ${b} солигдлоо — гал алдалтын тоолуурыг дахин ажигла`; }
    else if (k === "plug") { const bad = fx("plug") && S.cyl === c.cyl; flag = bad; res = bad ? `${c.cyl}-р лаа: электродын завсар 1.6 мм (норм 1.0–1.1), элэгдсэн` : `${c.cyl}-р лаа: завсар 1.0 мм, хэвийн`; }
    else { if (!run) { X.note("Хөдөлгүүр ажиллаж байхад хэмжинэ", true); S.tests--; return; } res = `ECT ${nf(pid.ect, 0)} °C, дээд хоолой ${nf(S.hose, 0)} °C`; flag = S.ect < 80 && S.hose > S.ect - 15 && S.ect > c.ta + 10; }
    X.row(["Сорил", OTEST[k], res, "—", "—", flag ? "хэвийн бус" : "хэвийн"]); X.note(res, flag);
  }
  function replacePart() {
    const c = cfg(), p = c.part, cost = OPART[p][1]; S.cost += cost; let ok = false;
    if (!S.fixed) ok = (S.flt === "vac" && p === S.leak) || (S.flt === "maf" && (p === "maf" || p === "mafc")) || (S.flt === "o2" && p === "o2") || (S.flt === "coil" && p === "coil" && c.cyl === S.coilAt) || (S.flt === "plug" && p === "plug" && c.cyl === S.cyl) || (S.flt === "therm" && p === "therm");
    if (ok) { S.fixed = true; X.note(`${OPART[p][0]} — засвар хийгдлээ. DTC арилгаж drive cycle-ээр баталгаажуулна`); X.step(2); } else { S.wrong++; X.note(`${OPART[p][0]} солилоо — гэмтэл арилсангүй (${nf(cost / 1000, 0)} мянган ₮ зардал)`, true); }
    X.row(["Засвар", OPART[p][0] + (p === "coil" || p === "plug" ? ` (цил. ${c.cyl})` : ""), `${nf(cost / 1000, 0)} мянган ₮`, "—", "—", ok ? "зөв" : "буруу"]);
  }
  function clearDtc() { S.conf = {}; S.pend = {}; S.ff = null; S.lt[0] = S.lt[1] = 0; for (const [k, , cont] of MONS) S.mon[k] = !!cont; S.tr = freshTrip(); S.cleared = true; X.note("Mode 04: DTC, freeze frame, адаптаци арилж мониторууд «бэлэн бус» боллоо"); X.row(["Mode 04", "DTC арилгав", "—", "—", "—", "мониторууд тэглэгдэв"]); }
  function verdict() {
    let h = `<b>Үйлчлүүлэгчийн гомдол:</b> MIL асаалттай. Аялал ${S.trips}, сорил ${S.tests}, солисон эд анги — буруу ${S.wrong}, нийт зардал ${nf(S.cost / 1000, 0)} мянган ₮. `;
    h += `LTFT: сул явалтын муж ${(S.lt[0] >= 0 ? "+" : "") + nf(S.lt[0] * 100, 1)} %, ачааллын муж ${(S.lt[1] >= 0 ? "+" : "") + nf(S.lt[1] * 100, 1)} %. `;
    if (S.verified) { const sc = clamp(100 - 15 * S.wrong - 2 * Math.max(0, S.tests - 4), 0, 100); h += `<br><b>Засвар баталгаажсан ✔</b> (DTC арилгасны дараах drive cycle-д гэмтэл илрээгүй, мониторууд бэлэн). Оноо: <b>${sc}/100</b>. Жинхэнэ шалтгаан: ${OFLT[S.flt]}${S.flt === "vac" ? ` (${OLEAK[S.leak]})` : S.flt === "coil" || S.flt === "plug" ? ` (${S.flt === "coil" ? S.coilAt : S.cyl}-р цил.)` : ""}.`; X.step(4); }
    else if (S.fixed) h += "<br>Засвар хийгдсэн — DTC арилгаж (Mode 04) бүрэн drive cycle гүйцээж баталгаажуулна.";
    X.result(h);
  }
  function resetAll() {
    const c = cfg(); S.flt = pickFlt(); S.fixed = false; S.op = c.op; S.opT = 0; S.ect = S.hose = S.T0 = c.ta; S.lt = [0, 0]; S.stm = 0; S.runT = 0; S.cum = 0; S.lean = 0; S.mis.fill(0); S.misW = 0; S.revW = 0; S.misDC.fill(0);
    S.tr = freshTrip(); S.pend = {}; S.conf = {}; S.ff = null; S.mon = {}; S.m06 = { tLR: null, tRL: null, cat: null }; S.cyc = null; S.smoke = 0; S.cost = 0; S.wrong = 0; S.tests = 0; S.verified = false; S.cleared = false; S.trips = 0;
    history(); for (const p of SMP) { p.y = -9; p.l = 0; } X.act("cyc", { n: "Drive cycle эхлүүлэх", icon: "play", on: false }); X.clearRows(); setChart(); drawBoard(true);
  }

  const I = {
    title: "OBD-II оношилгоо (SAE J1979 / ISO 15031): DTC, freeze frame, PID, түлшний засвар, гал алдалт, бэлэн байдлын монитор, баталгаажуулалт",
    goal: "MIL асаалттай ирсэн машиныг <b>OBD-II сканнер</b>-аар оношлох: <b>баталгаажсан/хүлээгдэж буй DTC</b> ба <b>freeze frame</b>-ийг уншиж гэмтэл гарсан нөхцөлийг сэргээх; <b>PID</b>-ээр STFT/LTFT-г <b>сул явалт ба 2500 мин⁻¹ / зам</b>-д харьцуулж (вакуум алдагдал ↔ MAF-ийн алдаа), λ-зонд, ECT-ийг ажиглах; <b>Mode 06</b>-ийн гал алдалтын тоолуур, λ-зондын хариуг шинжлэх; таамаглал дэвшүүлж <b>шалгах сорил</b> (утаа, MAF ↔ тооцоо, снап, ороомог солих, лаа, IR) сонгох; зөв эд ангийг засаж, <b>DTC арилгаад drive cycle</b>-ээр мониторуудыг гүйцээж засварыг баталгаажуулах. Буруу солисон эд анги бүр зардал, оноо хасна.",
    kit: ["Хөдөлгүүрийн тасалгаа: 2.0 л, 4 цил. бензин (MAF, λ B1S1/B1S2, катализатор, ороомог-на-лаа)", "OBD-II сканнер (SAE J1979: Mode 01–07), J1962 холбогч", "Утааны машин (EVAP/сорох замын)", "IR термометр, лааны түлхүүр, завсрын щуп", "Засварын эд анги: жийргэвч, хоолой, MAF, λ-зонд, ороомог, лаа, термостат"],
    theory: "<p><b>OBD-II үйлчилгээ (SAE J1979 / ISO 15031-5):</b> Mode 01 — бодит хугацааны PID (04 тооцсон ачаалал, 05 ECT, 06/07 STFT/LTFT, 0B MAP, 0C эргэлт, 10 MAF, 14/15 λ-зонд, 01 MIL ба мониторын төлөв); 02 — freeze frame (DTC тавигдах үеийн PID); 03 — баталгаажсан DTC; 04 — DTC, freeze frame, мониторын төлөв арилгах; 06 — үе үеийн мониторын тестийн үр дүн ба хязгаар; 07 — хүлээгдэж буй DTC. DTC-ийн бүтэц SAE J2012.</p>" +
      "<p><b>2 аяллын логик:</b> эхний аялалд илэрвэл хүлээгдэж буй (07), дараагийн аялалд дахин илэрвэл баталгаажиж MIL асна, freeze frame хадгална; 3 дараалсан сайн аяллын дараа MIL унтарна. Үе үеийн мониторууд (катализатор, λ-зонд, EVAP, халаагч) идэвхжих нөхцөлтэй: хөдөлгүүр халсан (ECT ≥ 70 °C), битүү контур, тогтмол хурд; EVAP — орчны T 4.4–35 °C, түлш 15–85 % (Улаанбаатарын өвөлд бэлэн болохгүй байж болно). Mode 04-ийн дараа бүх үе үеийн монитор «бэлэн бус» болдог тул засварыг <b>drive cycle</b>-ээр баталгаажуулна.</p>" +
      "<p><b>Түлшний засвар:</b> ECU m<sub>түлш</sub> = MAF/AFR·(1 + STFT + LTFT); λ-зонд ядуу гэж мэдэрвэл засвар нэмэгдэнэ. <b>Вакуум алдагдал</b> (хэмжигдээгүй агаар, сул явалтад MAP бага тул дуу хурдны урсгалтай ≈ тогтмол г/с) — нийт агаар бага сул явалтад засвар их (+20…30 %), 2500 мин⁻¹ / замд буурна. <b>MAF бохирдол</b> — урсгал их үед дутуу хэмжинэ: засвар ачаалалтай нэмэгдэнэ, MAF ↔ speed-density (VE·ρ·V<sub>h</sub>·n/120) зөрүү (P0101). <b>Гал алдалт</b> — шатаагүй O₂ λ-зондыг «ядуу» болгож засварыг хуурамчаар нэмдэг; тахир голын хурдны хэлбэлзлээр цилиндр бүрт тоолно (1000 эргэлтийн цонхонд &gt; 1 % — сургалтын босго). Ороомог солих сорилд гал алдалт ороомгийг дагавал ороомог, үгүй бол лаа/инжектор. <b>Термостат</b> онгорхой гацвал халалт удаан — агаарын нийлбэр урсгалаар загварчилсан халалтын хугацаанд ECT 71 °C хүрэхгүй бол P0128, катализатор ба λ-мониторууд идэвхжихгүй.</p>" +
      "<p>Бүх босго, загварын тоо, үнэ — сургалтын утга. Хурдасгал нь зөвхөн удаан процесст (ECT, LTFT, тоолуур) хамаарна; λ-зондын сэлгэлт бодит хугацаагаар.</p>",
    safety: "Хөдөлгүүрийг ажиллуулж оношлохдоо битүү байранд яндангийн хийг гадагш соруулна (CO). Эргэлдэх сэнс, оосор, халуун яндан, катализатор (≥ 500 °C), радиаторын хоолойноос хол байна; халуун хөдөлгүүрийн радиаторын тагийг хэзээ ч бүү онгойлго. Утааны сорилд зөвхөн тусгай утааны машин (бага даралт, шатдаггүй утаа) хэрэглэнэ — сорох замд шахсан агаар, гал гаргах бодис бүү хийнэ. Ороомгийг хөдөлгүүр ажиллаж байхад салгахгүй (өндөр хүчдэл ≥ 30 кВ). Сканнерыг гал асаалт унтарсан үед залгана; явж байхдаа жолооч сканнер ашиглахгүй.",
    steps: ["Сканнераар DTC, freeze frame, мониторын төлвийг уншиж бүртгэнэ", "PID: STFT/LTFT-г сул явалт ба 2500 / зам дээр харьцуулж, гал алдалт, ECT-ийг ажиглана", "Таамаглалаа шалгах сорилоор (утаа, MAF, снап, ороомог, лаа, IR) батална", "Зөв эд ангийг засаж DTC-г арилгана (Mode 04)", "Drive cycle гүйцээж мониторууд бэлэн, гэмтэл илрээгүйг баталгаажуулна"],
    params: [
      { k: "op", n: "Хөдөлгүүрийн горим", opts: Object.entries(OOP), v: "idle" },
      { k: "pg", n: "Сканнерын цонх", opts: [["dtc", "DTC"], ["ff", "Freeze frame"], ["pid", "PID"], ["mon", "Монитор"], ["m06", "Mode 06"]], v: "dtc" },
      { k: "tst", n: "Шалгах сорил", opts: Object.entries(OTEST), v: "smoke" },
      { k: "cyl", n: "Цилиндр №", min: 1, max: 4, step: 1, v: 1 },
      { k: "part", n: "Засах эд анги", opts: Object.entries(OPART).map(([k, v]) => [k, v[0]]), v: "gask" },
      { k: "ta", n: "Орчны T", u: "°C", min: -30, max: 35, step: 1, v: -10 },
      { k: "fuel", n: "Түлшний түвшин", u: "%", min: 0, max: 100, step: 5, v: 60 },
      { k: "tm", n: "Хугацааны хурдасгал", u: "×", min: 1, max: 60, step: 1, v: 20 },
      { k: "flt", n: "Гэмтэл (багшид)", opts: Object.entries(OFLT), v: "rand" },
      { k: "cv", n: "График", opts: [["trim", "STFT / LTFT"], ["o2", "λ-зонд B1S1/B1S2"], ["ect", "ECT ба хоолой"], ["mis", "Гал алдалт / цил."]], v: "trim" },
    ],
    actions: [{ k: "read", n: "DTC, FF унших (бүртгэх)", pri: true, icon: "rec" }, { k: "test", n: "Сорил хийх", icon: "eye" }, { k: "fix", n: "Засах / солих", icon: "reset" }, { k: "clr", n: "DTC арилгах (Mode 04)", icon: "minus" },
      { k: "cyc", n: "Drive cycle эхлүүлэх", icon: "play" }, { k: "key", n: "Гал унтраах (аялал дуусгах)", icon: "stop" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "t, с", y: "%", type: "line", series: [{ n: "STFT" }] },
    cols: ["Үйлдэл", "Агуулга", "Үр дүн", "Хүлээгдэж буй / нэмэлт", "MIL", "Тайлбар"],
    view: { pos: [0.2, 8.0, 13.2], target: [0.0, 2.2, -0.6] },
    reset() { seed = newSeed(); resetAll(); X.result(null); },
    onParam(k) {
      if (k === "flt") { seed = newSeed(); resetAll(); X.note("Шинэ машин (гэмтэл) ирлээ"); }
      if (k === "op" && !S.cyc) { S.op = cfg().op; S.opT = 0; }
      if (k === "cv") setChart(); drawBoard(true);
    },
    onAction(k) {
      const c = cfg();
      if (k === "read") { X.row(["Mode 03/07/02", Object.keys(S.conf).join(", ") || "DTC алга", S.ff ? `FF: ${S.ff.code}, ${S.ff.rpm} мин⁻¹, ${S.ff.ect} °C, ${S.ff.load} %, LTFT ${S.ff.ltft} %` : "FF алга", Object.keys(S.pend).join(", ") || "—", mil() ? "АСААЛТТАЙ" : "унтарсан", MONS.filter(([m, , cc]) => !cc && !S.mon[m]).map(([, n]) => n).join(", ") || "мониторууд бэлэн"]); X.step(0); }
      else if (k === "test") runTest();
      else if (k === "fix") replacePart();
      else if (k === "clr") clearDtc();
      else if (k === "cyc") { if (S.cyc) { S.cyc = null; X.act("cyc", { n: "Drive cycle эхлүүлэх", icon: "play", on: false }); X.note("Drive cycle тасарлаа"); S.op = c.op; }
        else { S.cyc = { i: 0, t: 0 }; S.ect = S.hose = S.T0 = c.ta; S.runT = 0; S.cum = 0; S.tr = freshTrip(); X.act("cyc", { n: "Drive cycle зогсоох", icon: "stop", on: true }); X.note("Хүйтэн асаалт (шөнөжин хөрсөн) — drive cycle эхэллээ"); X.setParam("cv", "trim"); setChart(); } }
      else if (k === "key") { if (S.cyc) { X.note("Drive cycle явж байна", true); return; } endTrip(); }
      verdict(); drawBoard(true);
    },
    tick(dt) {
      const d = clamp(dt, 0, 0.05), c = cfg();
      if (S.cyc) { S.cyc.t += d * c.tm; while (S.cyc && S.cyc.t >= DCYC[S.cyc.i][1]) { S.cyc.t -= DCYC[S.cyc.i][1]; S.cyc.i++; S.opT = 0; if (S.cyc.i >= DCYC.length) { S.cyc = null; X.act("cyc", { n: "Drive cycle эхлүүлэх", icon: "play", on: false }); endTrip(); verdict(); X.step(3); } } }
      const op = curOp(), o = OPD[op], run = o[0] > 0, iat = c.ta + (run ? 8 : 0), q = model(op, iat), ds = d * c.tm;
      S.op = op; S.opT += ds;
      // удаан процесс (хурдасгалтай): ECT, хоолой, LTFT, тоолуур, мониторууд — ≤ 2 с-ийн алхам
      const nS = Math.max(1, Math.min(40, Math.ceil(ds / 2))), hs = ds / nS, cl = run && !o[5] && S.ect >= 35 && S.runT >= 20;
      const e0 = S.ect;
      for (let s = 0; s < nS; s++) {
        const Qin = run ? 0.35 * q.m / 14.7 * 43e3 * (o[5] ? 0.05 : 1) : 0, xo = fx("therm") ? 0.45 : clamp((S.ect - 88) / 7, 0, 1), UA = 250 * (1 + o[2] / 60) + (S.ect > 98 ? 600 : 0);
        S.ect += (Qin - UA * xo * (S.ect - c.ta) - 6 * (S.ect - c.ta)) / 40000 * hs; S.hose += ((xo > 0.05 ? S.ect - 4 : c.ta + 0.25 * (S.ect - c.ta)) - S.hose) * (1 - Math.exp(-hs / 40));
        if (run) { S.runT += hs; S.cum += q.m * hs; }
        const cell = cellOf(op); if (cl) { S.lt[cell] = clamp(S.lt[cell] + S.stm / 30 * hs, -0.25, 0.25); S.tr.clT += hs; }
        if (run && !o[5]) { const revs = o[0] / 60 * hs, pm = misP(op), mc = misCyl() - 1; if (pm > 0) { S.misDC[mc] += pm * revs / 2; S.misW += pm * revs / 2; } S.revW += revs; S.tr.revs += revs;
          if (S.revW >= 1000) { if (S.misW / (S.revW * 2) > 0.01) { S.tr.det.P0300 = 1; S.tr.det["P030" + (mc + 1)] = 1; if (!S.tr.snap.P0300) { S.tr.snap.P0300 = snapPid(pid); S.tr.snap["P030" + (mc + 1)] = S.tr.snap.P0300; } } S.revW = 0; S.misW = 0; } }
        if (cl && S.stm + S.lt[cell] > 0.24) { S.lean += hs; if (S.lean > 10 && !S.tr.det.P0171) { S.tr.det.P0171 = 1; S.tr.snap.P0171 = snapPid(pid); } } else S.lean = Math.max(0, S.lean - hs);
        if (op === "drive" && S.opT > 20 && cl) { S.tr.drv += hs; if (Math.abs(q.mm / q.m - 1) > 0.15 && !S.tr.det.P0101) { S.tr.det.P0101 = 1; S.tr.snap.P0101 = snapPid(pid); }
          if (S.ect >= 70) { S.tr.o2T += hs; if (S.tr.o2T > 20 && !S.tr.ran.o2) { S.tr.ran.o2 = true; const t = fx("o2") ? 260 : 70; S.m06.tLR = t + 8; S.m06.tRL = t; if (t > 100) { S.tr.det.P0133 = 1; S.tr.snap.P0133 = snapPid(pid); } }
            if (S.tr.ran.o2 && !S.tr.det.P0300 && !S.tr.det.P0171) { S.tr.catT += hs; if (S.tr.catT > 60 && !S.tr.ran.cat) { S.tr.ran.cat = true; S.m06.cat = fx("o2") ? 0.12 : 0.06; } } } }
        if (S.runT > 60) S.tr.ran.htr = true; if (S.tr.clT > 30) S.tr.ran.fuel = true; if (S.tr.revs > 1000) S.tr.ran.mis = true;
        if (S.T0 < 50 && !S.tr.ran.ccm && S.cum >= 39 * (75 - S.T0) * 1.25) { S.tr.ran.ccm = true; if (S.ect < 71) { S.tr.det.P0128 = 1; S.tr.snap.P0128 = snapPid(pid); } }
        if (op === "idle" && S.runT > 600 && c.ta >= 4.4 && c.ta <= 35 && c.fuel >= 15 && c.fuel <= 85 && S.T0 - c.ta < 3) S.tr.ran.evap = true;
      }
      S.dE = Math.abs(S.ect - e0) / Math.max(1e-3, d);
      // хурдан процесс (бодит хугацаа): STFT-ийн дундаж, λ-зондын сэлгэлт
      const need = cl ? q.need : 0, cell = cellOf(op); S.stm += (clamp(need - S.lt[cell], -0.25, 0.25) - S.stm) * (1 - Math.exp(-d / 0.8));
      const fsw = fx("o2") ? 0.55 : 1.3, tr = fx("o2") ? 0.18 : 0.04; S.ph += fsw * d; let tgt;
      if (!run) tgt = 0.45; else if (!cl) tgt = S.runT < 20 ? 0.45 : o[5] ? 0.05 : q.need > 0.03 ? 0.08 : 0.75; else tgt = Math.sin(TAU * S.ph) > 0.15 * Math.min(1, q.fm * 20) ? 0.78 : 0.1;
      S.o2u += (tgt - S.o2u) * (1 - Math.exp(-d / tr));
      pid.rpm = o[0] + (run && misP(op) > 0 ? 25 * Math.sin(S.ph * 7) : 0); pid.map = run ? o[1] + (fx("vac") && op === "idle" ? 2 : 0) : BAROU; pid.vss = o[2]; pid.tps = o[3]; pid.iat = iat; pid.ect = S.ect; pid.cl = cl;
      pid.maf = q.mm * (run ? 1 : 0); pid.load = run ? q.m / Math.max(1e-6, 0.95 * BAROU * 1000 / (287 * (iat + 273.15)) * VDISP * o[0] / 120 * 1000) * 100 : 0; pid.ltft = S.lt[cell]; pid.stft = cl ? S.stm + 0.03 * Math.sign(Math.sin(TAU * S.ph)) : 0;
      pid.o2u = S.o2u; pid.o2d = run && S.runT > 30 ? (o[5] ? 0.08 : cl ? 0.66 + 0.02 * Math.sin(S.ph) : q.need > 0.03 ? 0.12 : 0.7) : 0.45;
      // 3D
      milM.emissiveIntensity = mil() ? 2 : 0; for (let i = 0; i < 4; i++) coilM[i].emissiveIntensity = i + 1 === c.cyl ? 0.8 : 0; hoseM.emissiveIntensity = clamp((S.hose - 40) / 60, 0, 0.8);
      if (S.smoke > 0) S.smoke -= d; const lp = LPOS[S.leak], emit = S.smoke > 0 && fx("vac"); smMat.opacity = emit ? 0.6 : Math.max(0, smMat.opacity - d * 0.3);
      if (smMat.opacity > 0) { for (let i = 0; i < NSM; i++) { const p = SMP[i]; if (p.l <= 0) { if (!emit) { p.y = -9; } else { p.x = lp[0] + (smR() - 0.5) * lp[3]; p.y = lp[1]; p.z = lp[2] + (smR() - 0.5) * 0.15; p.v = 0.3 + smR() * 0.5; p.l = 1 + smR() * 1.5; } } else { p.l -= d; p.y += p.v * d; p.x += Math.sin(p.y * 4 + i) * 0.004; }
        smPos[i * 3] = p.x; smPos[i * 3 + 1] = p.l > 0 ? p.y : -9; smPos[i * 3 + 2] = p.z; } smG.attributes.position.needsUpdate = true; }
      if (I._g(d)) { drawBoard(); const t = +(S.runT).toFixed(0);
        if (c.cv === "trim" && run) { X.plot(0, t, +(pid.stft * 100).toFixed(1)); X.plot(1, t, +(pid.ltft * 100).toFixed(1)); X.plot(2, t, +((S.stm + pid.ltft) * 100).toFixed(1)); }
        else if (c.cv === "o2") { I._t2 += 0.125; X.plot(0, +I._t2.toFixed(2), +pid.o2u.toFixed(2)); X.plot(1, +I._t2.toFixed(2), +pid.o2d.toFixed(2)); }
        else if (c.cv === "ect" && run) { X.plot(0, t, +S.ect.toFixed(1)); X.plot(1, t, +S.hose.toFixed(1)); }
        else if (c.cv === "mis" && (I._mk = (I._mk + 1) % 8) === 0) X.bars(S.misDC.map((v, i) => [`${i + 1}`, Math.round(v), v > 0 ? "#f97316" : "#94a3b8"])); }
    },
    _g: gate(8), _t2: 0, _mk: 0,
    read() { return [["Горим", S.cyc ? DCYC[S.cyc.i][2] : OOP[S.op]], ["Эргэлт / ачаалал", `${nf(pid.rpm, 0)} / ${nf(pid.load, 0)} %`], ["ECT", nf(pid.ect, 1), "°C"], ["STFT / LTFT", `${nf(pid.stft * 100, 1)} / ${nf(pid.ltft * 100, 1)}`, "%"], ["MAF", nf(pid.maf, 2), "г/с"], ["λ B1S1 / B1S2", `${nf(pid.o2u, 2)} / ${nf(pid.o2d, 2)}`, "В"], ["MIL", mil() ? "асаалттай" : "унтарсан"], ["Зардал", nf(S.cost / 1000, 0), "мянган ₮"]]; },
    busy: () => !!S.cyc || (OPD[S.op][0] > 0 && (S.runT < 60 || S.dE > 0.05)),
    snap: () => ({ seed, flt: S.flt, leak: S.leak, cyl: S.cyl, coilAt: S.coilAt, fixed: S.fixed, conf: Object.keys(S.conf).map((k) => [k, S.conf[k].good]), pend: Object.keys(S.pend), ff: S.ff, mon: MONS.map(([k]) => (S.mon[k] ? 1 : 0)), ect: +S.ect.toFixed(1), lt: S.lt.map((v) => +v.toFixed(4)), cost: S.cost, wrong: S.wrong, tests: S.tests, trips: S.trips, ver: S.verified, clr: S.cleared }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; resetAll(); }
      S.flt = pickOf(OFLT, s.flt, S.flt); if (S.flt === "rand") S.flt = "vac"; S.leak = pickOf(OLEAK, s.leak, S.leak); S.cyl = clamp(s.cyl | 0, 1, 4); S.coilAt = clamp(s.coilAt | 0, 1, 4); S.fixed = !!s.fixed;
      S.conf = {}; if (Array.isArray(s.conf)) for (const a of s.conf.slice(0, 9)) if (Array.isArray(a) && Object.prototype.hasOwnProperty.call(ODTC, a[0])) S.conf[a[0]] = { good: clamp(a[1] | 0, 0, 40) };
      S.pend = {}; if (Array.isArray(s.pend)) for (const k of s.pend.slice(0, 9)) if (Object.prototype.hasOwnProperty.call(ODTC, k)) S.pend[k] = true;
      if (s.ff && typeof s.ff === "object" && Object.prototype.hasOwnProperty.call(ODTC, s.ff.code)) { const f = s.ff; S.ff = { code: f.code, load: num(f.load, 0, 100, 0), ect: num(f.ect, -40, 130, 0), stft: num(f.stft, -30, 30, 0), ltft: num(f.ltft, -30, 30, 0), map: num(f.map, 0, 110, 0), rpm: num(f.rpm, 0, 8000, 0), vss: num(f.vss, 0, 250, 0), iat: num(f.iat, -40, 80, 0), maf: num(f.maf, 0, 300, 0), tps: num(f.tps, 0, 100, 0), cl: f.cl === "CL" ? "CL" : "OL" }; } else S.ff = null;
      if (Array.isArray(s.mon)) MONS.forEach(([k], i) => { S.mon[k] = !!s.mon[i]; });
      S.ect = num(s.ect, -40, 130, S.ect); if (Array.isArray(s.lt)) { S.lt[0] = num(s.lt[0], -0.25, 0.25, 0); S.lt[1] = num(s.lt[1], -0.25, 0.25, 0); }
      S.cost = num(s.cost, 0, 1e8, 0); S.wrong = clamp(s.wrong | 0, 0, 99); S.tests = clamp(s.tests | 0, 0, 999); S.trips = clamp(s.trips | 0, 0, 999); S.verified = !!s.ver; S.cleared = !!s.clr; verdict(); drawBoard(true);
    },
    dispose() { disp.forEach((m) => m.dispose()); },
  };
  return I;
};

/* ======================= ev — HV батарейн систем: BMS, контактор/precharge, тусгаарлага, HVIL, LOTO, инвертор (SVPWM), regen ======================= */
// 96s (эс бүр 180 А·ц), C_link 800 мкФ, гогцооны R 0.1 Ом, идэвхтэй/идэвхгүй цэнэг алдуулах R 20 Ом / 75 кОм, тэнцвэржүүлэх R_b 33 Ом — сургалтын утга
const ENC = 96, ECAP = 180, ECL = 800e-6, ERL = 0.1, ERAD = 20, ERBL = 75e3, ERB = 33, ESH = 0.2, ERM = 1e7;
const EOCV = [[0, 3.0], [0.05, 3.4], [0.1, 3.5], [0.2, 3.58], [0.3, 3.64], [0.4, 3.69], [0.5, 3.74], [0.6, 3.81], [0.7, 3.89], [0.8, 3.98], [0.9, 4.07], [1, 4.18]];
const ECHG = [[-10, 0], [-5, 0.1], [0, 0.2], [5, 0.4], [10, 0.5], [15, 1.5], [25, 2], [45, 2], [55, 0]];   // цэнэглэх гүйдлийн хязгаар, C
const EDCH = [[-30, 0.5], [-20, 1], [-10, 1.5], [0, 2.5], [10, 3], [45, 3], [55, 1], [60, 0]];             // цэнэг алдах, C
const EFLT = { rand: "Санамсаргүй (нууц)", none: "Гэмтэлгүй", imb: "Эс өөрөө цэнэг алддаг", offs: "Гүйдлийн мэдрэгч офсеттэй", iso: "Тусгаарлага муудсан", pre: "R_pre тасарсан", lnk: "DC-link богино (IGBT)", weld: "AIR+ гагнагдсан", dis: "Цэнэг алдуулалт ажиллахгүй", hvil: "HVIL холбогч сул" };
const EDTC = { P0AA1: "AIR+ гагнагдсан", P0AA4: "AIR− гагнагдсан", P0C78: "Precharge хугацаа хэтэрсэн", P0A95: "HV гал хамгаалагч тасарсан", P0C76: "Цэнэг алдуулах хугацаа хэтэрсэн", P0A0A: "HVIL гогцоо тасалдсан", P0AA6: "Тусгаарлагын R бага", P0AC0: "Гүйдлийн мэдрэгч — муж/гүйцэтгэл", P0A7F: "Эсүүд тэнцвэргүй" };
const ELO = { off: "1. READY унтраах", v12: "2. 12 В салгах", glv: "3. Бээлий шалгах", msd: "4. MSD салгах, цоожлох", wait: "5. 5 мин хүлээх", lv1: "6. Тестер — live", dead: "7. Хүчдэлгүйг хэмжих", lv2: "8. Тестер — дахин live", work: "9. Ажил эхлэх", tool: "Цэнэг алдуулах багаж", rst: "MSD, 12 В буцаах" };
const ELOK = ["off", "v12", "glv", "msd", "wait", "lv1", "dead", "lv2"], ELOS = ["READY", "12 В", "Бээлий", "MSD", "Хүлээх", "Live", "Dead", "Live"];
// PMSM (гадаргуун соронзон, L_d = L_q): p хос туйл, ψ Вб, L Гн, R_s Ом, I_max А (оргил) — сургалтын
const EPM = { p: 4, psi: 0.08, L: 0.2e-3, Rs: 0.015, Im: 600 }, EKT = 1.5 * EPM.p * EPM.psi;
const fTe = (Tc) => clamp(Math.exp(0.035 * (25 - Tc)), 0.7, 8);
const par = (a, b) => a * b / (a + b);
// ажлын цэг: момент T*, эргэлт n, U_dc, SVPWM (sv) эсвэл SPWM → i_d, i_q (MTPA i_d = 0, хүчдэл хүрэхгүй бол сул соронзон), хүчдэл, алдагдал
function pmOp(n, Tc, Udc, sv, o) {
  const P = EPM, w = n * TAU / 60, we = P.p * w, Vm = Math.max(1, Udc) / (sv ? Math.sqrt(3) : 2);
  let iq = clamp(Tc / EKT, -P.Im, P.Im), id = 0, mode = 0;
  if (we > 1) { const Rv = Vm / we;
    if (P.psi * P.psi + (P.L * iq) ** 2 > Rv * Rv) {
      const q = Rv * Rv - (P.L * iq) ** 2; id = q > 0 ? (Math.sqrt(q) - P.psi) / P.L : -P.Im; mode = 1;
      if (q <= 0 || id * id + iq * iq > P.Im * P.Im) { id = clamp((Rv * Rv - P.psi * P.psi - P.L * P.L * P.Im * P.Im) / (2 * P.psi * P.L), -P.Im, 0); const iqm = Math.sqrt(Math.max(0, P.Im * P.Im - id * id)); iq = Math.sign(iq) * Math.min(Math.abs(iq), iqm); mode = 2; } } }
  const vd = P.Rs * id - we * P.L * iq, vq = P.Rs * iq + we * (P.L * id + P.psi), i2 = id * id + iq * iq, T = EKT * iq, Pm = T * w;
  const Pl = 1.5 * P.Rs * i2 + (Math.abs(T) > 0.5 || n > 10 ? 250 + 0.012 * Math.abs(Pm) + 1.35 * Math.sqrt(i2) : 0);
  o.id = id; o.iq = iq; o.vd = vd; o.vq = vq; o.vm = Math.hypot(vd, vq); o.Vm = Vm; o.T = T; o.Pm = Pm; o.Pl = Pl; o.Pe = Pm + Pl; o.mode = mode; o.we = we; return o;
}

M.ev = (X) => {
  const P = X.p; let seed = newSeed();
  const soc = new Float64Array(ENC), cap = new Float64Array(ENC), rc = new Float64Array(ENC), sd = new Float64Array(ENC), vc = new Float64Array(ENC), bal = new Uint8Array(ENC);
  const mo = { id: 0, iq: 0, vd: 0, vq: 0, vm: 0, Vm: 1, T: 0, Pm: 0, Pl: 0, Pe: 0, mode: 0, we: 0 }, LIM = { ch: 0, dc: 0, mx: 0, mn: 0, imx: 0, imn: 0, ds: 0 };
  const PT = new Float32Array(240), PU = new Float32Array(240), PI = new Float32Array(240);
  const S = { flt: "none", side: 1, wc: 0, gE: 0, oE: 0, Rp: 4e7, Rn: 4e7, st: "off", ph: "", pt: 0, cN: 0, cP: 0, cR: 0, wN: false, wP: false, preOpen: false, fuse: true, msd: true, v12: true, gl: false, dis: false, disT: 0,
    Udc: 0, E: 0, I: 0, Im: 0, Ich: 0, Pe: 0, run: false, chg: false, est: 0.6, rest: 0, offT: 0, jump: 0, imd: 4e7, hvT: 0, hvN: 0, hvAt: 5, Ttq: 0, Tfr: 0, Epre: 0, ipk: 0, nb: 0, mv: false,
    dtc: [], lo: {}, viol: 0, dead: null, iso: null, pn: 0, rec: false, preT: 0, t: 0, dgOk: false, dgN: 0, ok: false, ang: 0, vth: 0, arc: 0 };
  const cfg = () => ({ pg: pickOf({ bms: 1, hv: 1, inv: 1 }, P.pg, "hv"), cm: pickOf({ bms: 1, man: 1 }, P.cm, "bms"), cc: pickOf({ n: 1, p: 1, r: 1 }, P.cc, "n"), rpre: num(P.rpre, 10, 200, 47), sm: num(P.sm, 1, 200, 50), bt: num(P.bt, 5, 30, 10) / 1000,
    ta: num(P.ta, -30, 60, 25), n: num(P.n, 0, 12000, 3000), tq: num(P.tq, -250, 300, 80), sv: pickOf({ sv: 1, sp: 1 }, P.mod, "sv") === "sv", rf: num(P.rf, 20, 5000, 150) * 1000, lo: pickOf(ELO, P.lo, "off"), tm: num(P.tm, 1, 3600, 600),
    dg: pickOf(EFLT, P.dg, "none"), cv: pickOf({ cell: 1, soc: 1, pre: 1, tn: 1, reg: 1 }, P.cv, "pre") });
  const rpE = () => (S.flt === "iso" && S.side > 0 ? par(S.Rp, cfg().rf) : S.Rp), rnE = () => (S.flt === "iso" && S.side < 0 ? par(S.Rn, cfg().rf) : S.Rn), isoR = () => Math.min(rpE(), rnE());
  const aN = () => S.cN || S.wN, aR = () => S.cR || S.wP, src = () => S.msd && S.fuse, con = () => src() && aN() && aR();
  const gLink = () => 2e-8 + (S.dis && S.v12 && S.flt !== "dis" ? 1 / ERAD : 0) + (S.flt !== "dis" ? 1 / ERBL : 0) + (S.flt === "lnk" ? 1 / ESH : 0);
  const addDtc = (k) => { if (Object.prototype.hasOwnProperty.call(EDTC, k) && !S.dtc.includes(k)) { S.dtc.push(k); X.row(["DTC", k, EDTC[k], "—", "—", "BMS бүртгэв"]); } };
  const pct = (v) => nf(v * 100, 1) + " %";
  const stTxt = () => (cfg().cm === "man" && S.st === "off" ? (con() ? "Гар: холбогдсон" : "Гар удирдлага") : { off: "Унтарсан", start: "Асааж байна", ready: "READY", sd: "Унтрааж байна", flt: "Алдаа" }[S.st] || "—") + (S.ph === "pre" ? " · precharge" : "") + (S.chg ? " · цэнэглэж байна" : "");

  function lims(c) {
    let mx = 0, mn = 9, imx = 0, imn = 0; for (let i = 0; i < ENC; i++) { const v = tabI(EOCV, soc[i]); if (v > mx) { mx = v; imx = i; } if (v < mn) { mn = v; imn = i; } }
    const f = fTe(c.ta);
    LIM.ch = Math.max(0, Math.min(tabI(ECHG, c.ta) * ECAP * clamp((0.98 - soc[imx]) / 0.08, 0, 1), (4.18 - mx) / (rc[imx] * f)));
    LIM.dc = Math.max(0, Math.min(tabI(EDCH, c.ta) * ECAP * clamp(soc[imn] / 0.05, 0, 1), (mn - 3.0) / (rc[imn] * f)));
    LIM.mx = mx; LIM.mn = mn; LIM.imx = imx; LIM.imn = imn; LIM.ds = soc[imx] - soc[imn]; return LIM;
  }
  function btns() { const on = S.st === "ready" || S.st === "start"; X.act("rdy", { n: on ? "READY унтраах" : "READY асаах", icon: on ? "stop" : "play", on }); X.act("chg", { n: S.chg ? "Цэнэглэгч салгах" : "Цэнэглэгч залгах", icon: "bolt", on: S.chg }); }
  function recStart() { S.rec = true; S.pn = 0; S.preT = S.t; S.ipk = 0; S.preDoneSet = false; if (cfg().cv === "pre") setChart(); }
  function fault(code, msg) { S.cN = S.cP = S.cR = 0; S.ph = ""; S.st = "flt"; S.dis = true; S.disT = 0; S.chg = false; S.Ich = 0; addDtc(code); X.note(msg, true); X.row(["BMS", "READY татгалзав", msg, `U_dc ${nf(S.Udc, 0)} В`, "алдаа", EDTC[code]]); btns(); }
  function emergency(code, msg) { if (Math.abs(S.I) > 50) { S.arc++; msg += ` (контактор ${nf(Math.abs(S.I), 0)} А ачаалалтай тасарсан — нумын элэгдэл)`; } S.cN = S.cP = S.cR = 0; S.ph = ""; S.st = "flt"; S.dis = S.v12; S.disT = 0; S.chg = false; S.Ich = 0; if (code) addDtc(code); X.note(msg, true); btns(); }
  function shutdown() { S.chg = false; S.Ich = 0; S.cP = 0; S.cR = 0; S.dis = S.v12; S.disT = 0; S.ph = "sd"; S.pt = 0; S.st = "sd"; btns(); }
  // BMS-ийн автомат дараалал (шилжилтийн хугацаагаар)
  function bmsStep(h) {
    if (!S.ph) return; S.pt += h; const Ub = S.E;
    if (S.ph === "n") { if (S.pt >= 0.05) { if (S.Udc > 0.1 * Ub) { fault("P0AA1", `AIR− хаахад U_dc ${nf(S.Udc, 0)} В боллоо — AIR+ гагнагдсан (эхлэлийн шалгалт)`); return; } S.cP = 1; S.ph = "pre"; S.pt = 0; recStart(); } }
    else if (S.ph === "pre") { if (S.Udc >= 0.95 * Ub) { S.cR = 1; S.ph = "pp"; S.pt = 0; } else if (S.pt > 0.6) fault("P0C78", `Precharge 0.6 с-д дуусаагүй: U_dc ${nf(S.Udc, 0)} В (${nf(S.Udc / Math.max(1, Ub) * 100, 0)} %), I_pre ${nf(S.I, 2)} А`); }
    else if (S.ph === "pp") { if (S.pt >= 0.02) { S.cP = 0; S.ph = ""; S.st = "ready"; S.hvT = 0; X.note(`READY: AIR−, AIR+ хаалттай; precharge ${nf(S.preDone * 1000, 0)} мс`); X.row(["READY", `R_pre ${nf(cfg().rpre, 0)} Ом, τ ${nf(cfg().rpre * ECL * 1000, 1)} мс`, `95 % хүрэх ${nf(S.preDone * 1000, 0)} мс`, `${nf(S.preDone / (cfg().rpre * ECL), 2)} τ`, "READY", "AIR+ хаах үеийн ΔU ≤ 5 %"]); X.step(1); btns(); } }
    else if (S.ph === "sd") {
      if (S.pt >= 0.1 && S.cN) { if (S.Udc > 0.8 * Ub && aR()) { addDtc("P0AA1"); X.note("Унтраах шалгалт: AIR+ нээсний дараа U_dc буурсангүй — AIR+ гагнагдсан", true); } S.cN = 0; }
      if (S.pt >= 0.1 && (S.Udc < 60 || S.pt >= 0.5)) { if (S.Udc >= 60) { addDtc("P0C76"); X.note(`Идэвхтэй цэнэг алдуулалт: 0.5 с-ийн дараа U_dc ${nf(S.Udc, 0)} В (> 60 В)`, true); } S.ph = ""; S.st = "off"; btns(); }
    }
  }
  // нэг алхам: эсүүд, DC-link, BMS
  function step(h, c) {
    const f = fTe(c.ta); let E = 0, Rb = 0;
    for (let i = 0; i < ENC; i++) { vc[i] = tabI(EOCV, soc[i]); E += vc[i]; Rb += rc[i] * f; }
    S.E = E; const G = gLink(); let I = 0;
    if (con()) {
      const Rt = Rb + ERL, pe = S.run ? S.Pe : 0; let U = S.Udc > 0.5 * E ? S.Udc : E;
      for (let k = 0; k < 5; k++) { I = pe / Math.max(50, U) + U * G - S.Ich; U = E - I * Rt; }
      S.Udc = Math.max(0, U);
      if (I > 700) { S.fuse = false; S.cN = S.cP = S.cR = 0; S.ph = ""; S.st = "flt"; S.run = false; addDtc("P0A95"); X.note(`Гүйдэл ${nf(I, 0)} А — HV гал хамгаалагч тасарлаа`, true); btns(); I = 0; }
    } else if (src() && aN() && S.cP && !S.preOpen) {
      const Rs = c.rpre + Rb, g = 1 / Rs + G, Ui = E / Rs / g; S.Udc = Ui + (S.Udc - Ui) * Math.exp(-h * g / ECL); I = (E - S.Udc) / Rs; S.Epre += I * I * c.rpre * h;
      if (S.Epre > 2500) { S.preOpen = true; S.preBurn = true; X.note("R_pre хэт халж тасарлаа (> 2.5 кЖ): DC-link богино эсвэл PRE удаан хаалттай байсан", true); X.row(["R_pre", "шатсан", `${nf(S.Epre, 0)} Ж`, "—", "—", "хэлхээ тасарсан"]); }
    } else S.Udc *= Math.exp(-h * G / ECL);
    S.Epre *= Math.exp(-h / 40); S.I = I;
    if (S.dis) { S.disT += h; if (S.Udc < 5 || S.disT > 0.5) { S.dis = false; S.disT = 0; } }
    const rest = Math.abs(I) < 1 && !S.chg; let vmin = 9, nb = 0;
    for (let i = 0; i < ENC; i++) { vc[i] -= I * rc[i] * f; if (vc[i] < vmin) vmin = vc[i]; }
    for (let i = 0; i < ENC; i++) { const on = S.v12 && (rest || S.chg) && vc[i] > 3.5 && vc[i] - vmin > (bal[i] ? c.bt * 0.5 : c.bt); bal[i] = on ? 1 : 0; nb += bal[i];
      soc[i] = clamp(soc[i] - (I + (on ? vc[i] / ERB : 0) + sd[i]) * h / (cap[i] * 3600), 0, 1); }
    S.nb = nb;
    // BMS: кулон тоолол (хэмжсэн гүйдэл = I·(1+g) + офсет) ба OCV-ийн засвар ≥ 30 мин тайван байсны дараа
    S.Im = S.v12 ? I * (1 + S.gE) + S.oE : 0; if (S.v12) S.est = clamp(S.est - S.Im * h / (ECAP * 3600), 0, 1);
    if (rest && S.v12) { S.rest += h; if (S.rest > 1800) { let a = 0; for (let i = 0; i < ENC; i++) a += vc[i]; const ne = tabInv(EOCV, a / ENC); S.jump = ne - S.est; S.est = ne; S.rest = 0;
      if (Math.abs(S.jump) > 0.003 && S.t - (S.crT ?? -1e9) > 21600) { S.crT = S.t; X.row(["SOC засвар", "OCV (≥ 30 мин тайван)", `SOC ${pct(ne)}`, `үсрэлт ${S.jump >= 0 ? "+" : ""}${nf(S.jump * 100, 1)} %`, "—", Math.abs(S.jump) > 0.03 ? "кулон тооллын алдаа их" : "хэвийн"]); } if (Math.abs(S.jump) > 0.03) addDtc("P0AC0"); } }
    else S.rest = 0;
    S.imd += (isoR() - S.imd) * (1 - Math.exp(-h / 8));
    if (S.v12 && S.imd / Math.max(1, E) < 500) addDtc("P0AA6");
    if (S.v12 && rest && LIM.ds > 0.04) addDtc("P0A7F");
    if (S.v12 && !con() && Math.abs(S.Im) > 0.5) { S.offT += h; if (S.offT > 60) addDtc("P0AC0"); } else S.offT = 0;
    S.t += h;
    if (S.rec) { const tm = (S.t - S.preT) * 1000, tau = c.rpre * ECL * 1000; if (S.ph === "pre" || (c.cm === "man" && S.cP)) S.ipk = Math.max(S.ipk, I);
      if (S.pn === 0 || (tm - PT[S.pn - 1] >= Math.max(0.5, tau / 30) && S.pn < 240)) { PT[S.pn] = tm; PU[S.pn] = S.Udc; PI[S.pn] = aR() ? 0 : I; S.pn++; }
      if (S.ph === "pp" && !S.preDoneSet) { S.preDone = tm / 1000; S.preDoneSet = true; }
      if (tm > Math.max(6 * tau, 120) || tm > 900 || S.pn >= 240) { S.rec = false; S.preDoneSet = false; if (cfg().cv === "pre") setChart(); } }
    bmsStep(h);
  }
  function resetAll() {
    const r = rng(seed ^ 0xe7), k = pickOf(EFLT, P.flt, "rand");
    S.flt = k !== "rand" ? k : ["none", "imb", "offs", "iso", "pre", "lnk", "weld", "dis", "hvil"][Math.min(8, Math.floor(r() * 9))];
    S.wc = Math.min(ENC - 1, Math.floor(r() * ENC)); S.side = r() < 0.5 ? 1 : -1; S.gE = (r() - 0.5) * 0.01; S.oE = (r() < 0.5 ? -1 : 1) * (S.flt === "offs" ? 1.2 + r() * 0.8 : 0.03);
    for (let i = 0; i < ENC; i++) { cap[i] = ECAP * (1 + 0.015 * r.g()); rc[i] = 0.00085 * (1 + 0.08 * r.g()); soc[i] = clamp(0.62 + 0.003 * r.g(), 0.05, 0.95); sd[i] = 0.0004 * (1 + 0.3 * r()); bal[i] = 0; }
    if (S.flt === "imb") { sd[S.wc] = 0.15; soc[S.wc] -= 0.08; }
    S.Rp = 4e7 * (0.8 + 0.4 * r()); S.Rn = 4e7 * (0.8 + 0.4 * r()); S.hvAt = 3 + 5 * r();
    Object.assign(S, { st: "off", ph: "", pt: 0, cN: 0, cP: 0, cR: 0, wN: false, wP: S.flt === "weld", preOpen: S.flt === "pre", preBurn: false, fuse: true, msd: true, v12: true, gl: false, dis: false, disT: 0, Udc: 0, I: 0, Im: 0, Ich: 0, Pe: 0, run: false, chg: false,
      rest: 0, offT: 0, jump: 0, crT: -1e9, hvT: 0, hvN: 0, Ttq: 0, Tfr: 0, Epre: 0, ipk: 0, nb: 0, mv: false, dtc: [], lo: {}, viol: 0, dead: null, iso: null, pn: 0, rec: false, preT: 0, preDone: 0, preDoneSet: false, t: 0, dgOk: false, dgN: 0, ok: false, arc: 0 });
    let a = 0; for (let i = 0; i < ENC; i++) { vc[i] = tabI(EOCV, soc[i]); a += vc[i]; } S.E = a; S.est = tabInv(EOCV, a / ENC); S.imd = isoR(); lims(cfg());
    btns(); X.clearRows(); setChart(); drawBoard(true);
  }

  /* ---- үйлдлүүд ---- */
  function ready() {
    const c = cfg();
    if (c.cm === "man") { X.note("Гар горим: контакторыг «Контактор (гар)» командаар өөрөө удирдана", true); return; }
    if (S.st === "ready" || S.st === "start") { shutdown(); X.note("READY унтраах: AIR+ нээх → идэвхтэй цэнэг алдуулалт → AIR− нээх"); return; }
    if (S.ph) return;
    const Ub = Math.max(1, S.E), why = !S.v12 ? "12 В тэжээлгүй — BMS, контакторын ороомог ажиллахгүй" : !S.msd ? "MSD салгагдсан — HVIL нээлттэй, READY хориглоно" : !S.fuse ? "HV гал хамгаалагч тасарсан" : isoR() / Ub < 100 ? `Тусгаарлага ${nf(isoR() / Ub, 0)} Ом/В < 100 Ом/В — READY хориглоно` : "";
    if (why) { if (!S.msd || !S.fuse || !S.v12) { X.note(why, true); return; } addDtc("P0AA6"); X.note(why, true); X.row(["BMS", "Эхлэлийн шалгалт", why, "—", "татгалзав", "ISO 6469-3"]); return; }
    S.cN = 1; S.ph = "n"; S.pt = 0; S.st = "start"; S.dis = false; btns();
  }
  function cmd() {
    const c = cfg(); if (c.cm !== "man") { X.note("Гар командыг «Контакторын удирдлага: Гар» үед өгнө", true); return; }
    if (!S.v12) { X.note("12 В-гүй — контакторын ороомогт тэжээл алга", true); return; }
    const k = c.cc, nm = { n: "AIR−", p: "PRE", r: "AIR+" }[k];
    if (k === "n") S.cN ^= 1; else if (k === "p") { S.cP ^= 1; if (S.cP && aN()) recStart(); } else S.cR ^= 1;
    const closed = k === "n" ? S.cN : k === "p" ? S.cP : S.cR;
    if (closed && (k === "n" || k === "r") && con() && !S.wN && !S.wP) {
      const ip = Math.max(0, S.E - S.Udc) / (ERL + 96 * 0.00085 * fTe(c.ta)); S.ipk = ip;
      if (ip > 1500) { S.viol++; if (k === "r") { S.wP = true; addDtc("P0AA1"); } else { S.wN = true; addDtc("P0AA4"); } X.note(`Precharge-гүй хаалаа: цохилт гүйдэл ≈ ${nf(ip / 1000, 1)} кА → ${nm} гагнагдлаа!`, true); }
      X.row(["Гар команд", `${nm} хаах`, `ΔU ${nf(S.E - S.Udc, 0)} В`, `Î ≈ ${nf(ip, 0)} А`, ip > 1500 ? "ГАГНАГДСАН" : "хэвийн", ip > 1500 ? "эхлээд PRE-ээр C-г цэнэглэ" : "ΔU бага"]);
    } else X.row(["Гар команд", `${nm} ${closed ? "хаах" : "нээх"}`, `U_dc ${nf(S.Udc, 0)} В`, `I ${nf(S.I, 1)} А`, "—", !closed && Math.abs(S.I) > 50 ? "ачаалалтай нээв" : "—"]);
    if (!closed && Math.abs(S.I) > 50) S.arc++;
  }
  function charge() {
    const c = cfg(); if (S.chg) { S.chg = false; S.Ich = 0; btns(); return; }
    if (!con() || (c.cm === "bms" && S.st !== "ready")) { X.note("Цэнэглэхэд контакторууд хаалттай (READY) байх ёстой", true); return; }
    if (c.n > 0) { X.note("Цэнэглэхэд машин зогссон (n = 0) байна", true); return; }
    S.chg = true; btns(); X.note(`AC цэнэглэгч 7 кВт: CC → U_эс max 4.18 В-д CV (BMS-ийн хязгаар I ≤ ${nf(LIM.ch, 0)} А)`);
  }
  function isoMeas() {
    if (!S.gl) { S.viol++; X.note("Зөрчил: HV хэмжилтийн өмнө тусгаарлагч бээлийг шалгаж өмсөөгүй", true); X.row(["Тусгаарлага", "хэмжилт", "ЗӨРЧИЛ", "бээлийгүй", "—", "татгалзав"]); return; }
    if (!src() || S.E < 100) { X.note("Батарейн хүчдэлтэй (MSD суусан) үед хэмжинэ", true); return; }
    const Vb = S.E, rp = rpE(), rn = rnE(), rnm = par(rn, ERM), rpm = par(rp, ERM), V1 = Vb * rnm / (rp + rnm), V2 = Vb * rpm / (rn + rpm), R0 = 500 * Vb; let Ri, V1p, side;
    if (V1 >= V2) { const r2 = par(rnm, R0); V1p = Vb * r2 / (rp + r2); Ri = R0 * Vb * (1 / V1p - 1 / V1); side = "HV+"; } else { const r2 = par(rpm, R0); V1p = Vb * r2 / (rn + r2); Ri = R0 * Vb * (1 / V1p - 1 / V2); side = "HV−"; }
    const ov = Ri / Vb, st = ov >= 500 ? "хэвийн (≥ 500 Ом/В)" : ov >= 100 ? "АНХААР (100–500 Ом/В)" : "ГЭМТЭЛ (< 100 Ом/В)";
    S.iso = { V1, V2, V1p, R0, Ri, side, ov }; X.step(2);
    X.row(["Тусгаарлага (R100 4A)", `V1 ${nf(V1, 1)} В, V2 ${nf(V2, 1)} В`, `R0 ${nf(R0 / 1e3, 0)} кОм → V′ ${nf(V1p, 2)} В`, `R_i ${nf(Ri / 1e3, 0)} кОм (${side} тал)`, `${nf(ov, 0)} Ом/В`, st]);
    X.note(`R_i = R0·U_b·(1/V′ − 1/V) = ${nf(Ri / 1e3, 0)} кОм → ${nf(ov, 0)} Ом/В: ${st}`, ov < 500);
  }
  function deadMeas() {
    const U = S.Udc, rp = S.Rp, rn = S.Rn, Upc = U * par(rp, ERM) / (par(rp, ERM) + rn), Unc = U * par(rn, ERM) / (par(rn, ERM) + rp);
    S.dead = [+U.toFixed(1), +Upc.toFixed(1), +Unc.toFixed(1)]; return Math.max(U, Upc, Unc) < 60;
  }
  function loto() {
    const c = cfg(), k = c.lo, L = S.lo;
    const bad = (m, refuse) => { S.viol++; X.note("Зөрчил: " + m, true); X.row(["LOTO", ELO[k], "ЗӨРЧИЛ", m, refuse ? "татгалзав" : "гүйцэтгэв", `нийт ${S.viol}`]); return refuse; };
    const ok = (res, val) => X.row(["LOTO", ELO[k], res, val || "—", "✓", "—"]);
    if (k === "off") { if (S.st === "ready" || S.st === "start") shutdown(); else if (c.cm === "man") { S.cN = S.cP = S.cR = 0; S.dis = S.v12; S.disT = 0; } L.off = 1; ok("READY унтарлаа, контактор нээлттэй"); }
    else if (k === "v12") {
      if (S.st === "ready" || S.st === "start" || S.ph || (c.cm === "man" && con())) { bad("READY асаалттай үед 12 В салгав — контактор ачаалалтай тасарч, идэвхтэй цэнэг алдуулалт ажиллахгүй", false); S.v12 = false; emergency("", "12 В тасарсан: контакторууд унав"); S.dis = false; }
      else S.v12 = false; L.v12 = 1; ok("12 В АКБ-ийн (−) салгаж тусгаарлав — контактор дахин хаагдахгүй");
    }
    else if (k === "glv") { S.gl = true; L.glv = 1; ok("Class 0 (1000 В AC): хийгээр үлээж нүх, цууралтгүй; арьсан хамгаалалт"); }
    else if (k === "msd") {
      if (!S.msd) { X.note("MSD аль хэдийн салгагдсан"); return; }
      if (S.ph || S.st === "ready" || S.st === "start" || (c.cm === "man" && con())) return bad("Ачаалалтай MSD салгах — нум үүснэ! Эхлээд READY унтраа", true);
      if (!S.gl) return bad("Бээлийгүй HV холбогчид хүрэхгүй", true);
      if (!L.off || !L.v12) bad("Дараалал: READY унтрааж, 12 В салгасны дараа MSD-ийг салгана", false);
      S.msd = false; L.msd = 1; ok("MSD салгаж халаасандаа, цоожтой — HVIL нээгдэв, батарей хоёр хуваагдав");
    }
    else if (k === "wait") { if (S.msd) { X.note("MSD салгасны дараа хүлээх хугацааг тоолно", true); return; } for (let i = 0; i < 30; i++) step(10, c); L.wait = 1; ok("5 мин хүлээв (конденсатор цэнэгээ алдах)", `U_dc ${nf(S.Udc, 1)} В`); }
    else if (k === "lv1") { L.lv1 = 1; L.lv2 = 0; ok("CAT III 1000 В тестерийг мэдэгдэж буй эх үүсвэрт шалгав — зөв уншлаа"); }
    else if (k === "dead") {
      if (!S.gl) return bad("Бээлийгүй HV хэмжилт хийхгүй", true);
      if (!L.lv1) bad("Тестерийг урьдчилан (live) шалгаагүй — тестер эвдэрхий бол «0 В» худал уншина", false);
      const z = deadMeas(); L.dead = z ? 1 : -1; L.lv2 = 0;
      X.row(["LOTO", ELO.dead, `HV+↔HV− ${nf(S.dead[0], 1)} В`, `HV+↔их бие ${nf(S.dead[1], 1)} В, HV−↔их бие ${nf(S.dead[2], 1)} В`, z ? "< 60 В" : "АЮУЛТАЙ", z ? "хүчдэлгүй" : "цэнэг алдуулах багаж хэрэглэж дахин хэмж"]);
      X.note(z ? "Бүх гурван хэмжилт < 60 В" : `АЮУЛ: DC-link дээр ${nf(S.dead[0], 0)} В үлдсэн — ажил эхлэхгүй!`, !z);
    }
    else if (k === "lv2") { if (!L.dead) { X.note("Эхлээд хүчдэлгүйг хэмж", true); return; } L.lv2 = 1; ok("Тестерийг дахин шалгав — хэмжилтийн үеэр эвдрээгүй"); }
    else if (k === "tool") { if (S.msd || !S.gl) return bad("Цэнэг алдуулах багажийг MSD салгаж, бээлий өмссөний дараа хэрэглэнэ", true); const u0 = S.Udc; S.Udc *= Math.exp(-5 / (1000 * ECL)); L.dead = 0; L.lv2 = 0; ok(`1 кОм-ын багажаар DC-link-ийг цэнэггүйжүүлэв (τ = 0.8 с)`, `${nf(u0, 0)} → ${nf(S.Udc, 1)} В`); }
    else if (k === "rst") { S.msd = true; S.v12 = true; S.lo = {}; ok("MSD, 12 В буцааж залгав — шинэ LOTO мөчлөг"); }
    else if (k === "work") {
      const miss = ELOK.filter((q) => !L[q] || (q === "dead" && L.dead !== 1));
      if (miss.length) return bad(`Дутуу/буруу алхам: ${miss.map((q) => ELOS[ELOK.indexOf(q)]).join(", ")}${L.dead === -1 ? " (хүчдэл илэрсэн!)" : ""}`, true);
      S.ok = true; X.step(3); ok("Хүчдэлгүй нь баталгаажлаа — HV эд ангид ажиллаж болно", `зөрчил ${S.viol}`); X.note("LOTO бүрэн: ажил эхлэхийг зөвшөөрөв");
    }
    verdict();
  }
  function diag() {
    const c = cfg(), g = c.dg === "rand" ? "none" : c.dg; S.dgN++; S.dgOk = g === S.flt;
    X.row(["Онош", EFLT[g], S.dgOk ? "ЗӨВ" : "буруу", `оролдлого ${S.dgN}`, "—", S.dgOk ? EFLT[S.flt] : "нотолгоогоо дахин шалга"]); X.note(S.dgOk ? `Зөв: ${EFLT[S.flt]}` : "Онош буруу — DTC, хэмжилтээ дахин харьцуул", !S.dgOk); if (S.dgOk) X.step(4); verdict();
  }
  function verdict() {
    let h = `<b>Төлөв:</b> ${esc(stTxt())}. DTC: ${S.dtc.length ? S.dtc.map((k) => `${k} (${EDTC[k]})`).join(", ") : "алга"}. LOTO зөрчил: <b>${S.viol}</b>${S.arc ? `, ачаалалтай тасалсан ${S.arc}` : ""}.`;
    if (S.iso) h += ` Тусгаарлага: ${nf(S.iso.Ri / 1e3, 0)} кОм (${nf(S.iso.ov, 0)} Ом/В).`;
    if (S.ok) h += " <b>LOTO бүрэн ✔</b>";
    if (S.dgOk) h += `<br><b>Онош зөв ✔</b> (${S.dgN} оролдлого): ${EFLT[S.flt]}. Оноо: <b>${clamp(100 - 10 * S.viol - 10 * (S.dgN - 1) - 5 * S.arc, 0, 100)}/100</b>.`;
    X.result(h);
  }

  /* ---- 3D: HV систем стенд дээр ---- */
  const disp = [], hm = hitMat(); disp.push(hm);
  const floor = X.rbox(15.6, 0.15, 5.6, 0.05, "#3f3f46", { r: 0.9 }); X.add(floor, 0, 0, 0.1);
  const tray = X.rbox(6.2, 0.25, 3.0, 0.05, "#1f2937", { m: 0.5, r: 0.5 }); X.add(tray, -3.7, 0.15, 0);
  const lidM = own(X, "#93c5fd", { op: 0.13, r: 0.2, side: 1 }); disp.push(lidM); const lid = boxC(X, 6.2, 0.75, 3.0, lidM); lid.position.set(-3.7, 0.775, 0); X.g.add(lid);
  X.tag(lid, "HV батарей: 96 эс цуваа (8 модуль × 12), 180 А·ц, ≈ 355 В — эсийн өнгө = SOC, ягаан = тэнцвэржүүлж буй", () => { X.setParam("pg", "bms"); I.onParam("pg"); });
  const MX = [-5.47, -4.02, -2.57, -1.12];
  for (let m = 0; m < 8; m++) { const b = X.box(1.36, 0.06, 1.2, "#334155"); X.add(b, MX[m % 4], 0.4, m < 4 ? -0.68 : 0.68); }
  const cellM = own(X, "#ffffff", { r: 0.45, m: 0.2 }); disp.push(cellM); const cellG = new T.BoxGeometry(0.095, 0.5, 1.0); disp.push(cellG);
  const cells = new T.InstancedMesh(cellG, cellM, ENC); { const m4 = new T.Matrix4(); for (let i = 0; i < ENC; i++) { const m = (i / 12) | 0, j = i % 12; m4.makeTranslation(MX[m % 4] - 0.605 + j * 0.11, 0.71, m < 4 ? -0.68 : 0.68); cells.setMatrixAt(i, m4); cells.setColorAt(i, X.col("#22c55e")); } }
  X.g.add(cells);
  const sock = X.rbox(0.7, 0.08, 0.55, 0.03, "#111827"); X.add(sock, -3.3, 1.15, 0);
  const msdG = new T.Group(); X.g.add(msdG); const msdB = X.rbox(0.6, 0.32, 0.45, 0.05, "#f97316", { r: 0.5 }); msdG.add(msdB); const msdH = X.box(0.4, 0.12, 0.08, "#ea580c"); msdH.position.y = 0.32; msdG.add(msdH);
  X.tag(msdB, "MSD (засварын салгагч): батарейг дундуур нь тасалж HVIL-ийг нээнэ — LOTO-ийн 4-р алхам", () => X.setParam("lo", "msd"));
  const lock = new T.Group(); X.g.add(lock); const lkB = X.rbox(0.22, 0.24, 0.1, 0.03, "#dc2626"); lock.add(lkB); const lkS = new T.Mesh(new T.TorusGeometry(0.08, 0.02, 6, 16, Math.PI), X.mat("#d4d4d8", { m: 0.8 })); lkS.position.y = 0.24; lock.add(lkS); disp.push(lkS.geometry);
  // PDU (контакторын хайрцаг)
  const pduB = X.box(1.5, 0.08, 2.0, "#334155"); X.add(pduB, 0.9, 0.15, 0);
  const pduM = own(X, "#cbd5e1", { op: 0.16, side: 1 }); disp.push(pduM); const pdu = boxC(X, 1.5, 1.0, 2.0, pduM); pdu.position.set(0.9, 0.73, 0); X.g.add(pdu);
  const kM = [], KZ = [-0.6, -0.05, 0.6], KN = ["AIR+ (эерэг контактор)", "PRE (precharge контактор)", "AIR− (сөрөг контактор)"], KK = ["r", "p", "n"];
  KZ.forEach((z, i) => { const m = own(X, "#1f2937", { r: 0.5, e: "#22c55e", ei: 0 }); kM.push(m); disp.push(m); const k = X.cyl(0.18, 0.18, 0.45, m, { seg: 18 }); X.add(k, 0.75, 0.23, z);
    X.tag(k, `${KN[i]} — гар горимд дарж сонгоно`, () => X.setParam("cc", KK[i])); });
  const rpM = own(X, "#a16207", { m: 0.6, r: 0.4, e: "#ff3b1a", ei: 0 }); disp.push(rpM); const rpr = X.box(0.42, 0.16, 0.16, rpM); X.add(rpr, 1.3, 0.23, -0.05); X.tag(rpr, "Precharge резистор R_pre (хөнгөн цагаан орон сууцтай)");
  const OR = "#f97316";
  [-0.55, 0.55].forEach((z) => X.g.add(X.tube([[-0.6, 0.65, z], [-0.25, 0.75, z], [0.15, 0.5, z]], 0.07, OR)));
  [-0.4, 0.4].forEach((z) => X.g.add(X.tube([[1.65, 0.45, z], [2.1, 0.55, z], [2.6, 0.5, z]], 0.07, OR)));
  // инвертор, DC-link, мотор
  const inv = X.rbox(1.6, 0.8, 1.6, 0.06, "#64748b", { m: 0.5, r: 0.4 }); X.add(inv, 3.4, 0.15, 0); X.tag(inv, "Инвертор: 6 IGBT/SiC, DC-link C 800 мкФ, идэвхтэй цэнэг алдуулах R — дарж самбар", () => { X.setParam("pg", "inv"); I.onParam("pg"); });
  const capM = own(X, "#1e3a8a", { m: 0.4, r: 0.4, e: "#facc15", ei: 0 }); disp.push(capM); const capC = X.cyl(0.26, 0.26, 0.5, capM, { seg: 20 }); X.add(capC, 3.0, 0.95, -0.35); X.tag(capC, "DC-link конденсатор (800 мкФ): шар гэрэл = хүчдэлтэй");
  const disM = own(X, "#7f1d1d", { e: "#ff3b1a", ei: 0 }); disp.push(disM); const disR = X.box(0.4, 0.14, 0.2, disM); X.add(disR, 3.85, 0.95, -0.35); X.tag(disR, "Идэвхтэй цэнэг алдуулах резистор (20 Ом) + идэвхгүй (75 кОм)");
  [-0.3, 0, 0.3].forEach((z) => X.g.add(X.tube([[4.2, 0.55, z], [4.8, 0.7, z], [5.45, 1.0, z * 0.6]], 0.05, OR)));
  const mst = X.box(1.2, 0.2, 1.0, "#475569"); X.add(mst, 6.3, 0.15, 0);
  const mot = cylA(X, 0.7, 1.6, X.mat("#94a3b8", { m: 0.6, r: 0.35 }), "x", 28); mot.position.set(6.3, 1.05, 0); X.g.add(mot); X.tag(mot, "PMSM: p = 4, ψ = 0.08 Вб, L = 0.2 мГн, I_max 600 А — дарж самбар", () => { X.setParam("pg", "inv"); I.onParam("pg"); });
  const sh = cylA(X, 0.08, 0.5, "#52525b", "x", 10); sh.position.set(7.35, 1.05, 0); X.g.add(sh);
  const fl = new T.Group(); fl.position.set(7.62, 1.05, 0); X.g.add(fl); const flD = cylA(X, 0.42, 0.1, X.mat("#27272a", { m: 0.7 }), "x", 24); fl.add(flD); const flK = X.box(0.04, 0.3, 0.06, "#facc15"); flK.position.set(0.06, 0.08, 0); fl.add(flK);
  // IMD, BMS, 12 В, цэнэглэгч, тестер, бээлий
  const imd = X.rbox(0.6, 0.35, 0.5, 0.04, "#0f766e"); X.add(imd, -0.2, 0.15, -1.9); X.tag(imd, "IMD — тусгаарлагын хяналтын төхөөрөмж (HV+/HV− ↔ их бие)");
  const imdM = own(X, "#3f3f46", { e: "#22c55e", ei: 1.4 }); disp.push(imdM); const imdL = X.sphere(0.07, imdM); X.add(imdL, -0.2, 0.56, -1.75);
  const bms = X.rbox(0.9, 0.12, 0.6, 0.03, "#166534"); X.add(bms, -0.2, 0.15, 1.9); X.tag(bms, "BMS-ийн мастер: эсийн хүчдэл, T, гүйдэл, SOC, контактор, тэнцвэржүүлэлт", () => { X.setParam("pg", "bms"); I.onParam("pg"); });
  [-0.25, 0.1].forEach((x) => { const ch = X.box(0.22, 0.05, 0.22, "#111827"); X.add(ch, -0.2 + x, 0.27, 1.9); });
  const b12 = X.rbox(0.8, 0.6, 0.5, 0.05, "#111827"); X.add(b12, -7.2, 0.15, -2.0); X.tag(b12, "12 В АКБ: BMS, контакторын ороомог, HVIL-ийн тэжээл — LOTO-ийн 2-р алхам", () => X.setParam("lo", "v12"));
  const tP = X.cyl(0.06, 0.06, 0.1, "#dc2626"); X.add(tP, -7.45, 0.75, -2.0);
  const clamp12 = new T.Group(); X.g.add(clamp12); const tN = X.box(0.14, 0.1, 0.14, "#18181b"); clamp12.add(tN); clamp12.add(X.tube([[0, 0.05, 0], [0.25, 0.2, 0.15], [0.55, 0.1, 0.45]], 0.03, "#18181b"));
  const inl = X.box(0.3, 1.0, 0.3, "#475569"); X.add(inl, 2.2, 0.15, 2.4); const inlS = cylA(X, 0.13, 0.12, "#111827", "z", 18); inlS.position.set(2.2, 0.95, 2.6); X.g.add(inlS);
  const evse = X.rbox(0.8, 1.2, 0.45, 0.05, "#e5e7eb"); X.add(evse, 5.6, 0.15, 2.9); X.tag(evse, "AC цэнэглэгч (EVSE) 7 кВт — бортын цэнэглэгч (OBC) DC болгоно");
  const ccab = X.tube([[2.2, 0.95, 2.7], [2.8, 0.6, 3.1], [4.2, 0.25, 3.2], [5.3, 0.6, 3.0]], 0.05, "#111827"); X.g.add(ccab);
  const mm = X.device({ w: 0.7, h: 1.1, d: 0.18, color: "#facc15", screen: { w: 0.56, h: 0.4, y: 0.78, px: 256, bg: "#0b1220" } }); X.add(mm.g, -1.4, 0.15, 2.5); mm.g.rotation.x = -0.35;
  X.tag(mm.g, "CAT III 1000 В тестер (тусгаарлагч щуптай): live–dead–live", () => X.setParam("lo", "dead"));
  [-5.2, -4.6].forEach((x, i) => { const gv = X.rbox(0.34, 0.08, 0.5, 0.03, "#b91c1c", { r: 0.8 }); X.add(gv, x, 0.15, 2.5, i ? -0.2 : 0.2); X.tag(gv, "Class 0 тусгаарлагч бээлий (1000 В AC / 1500 В DC) + арьсан хамгаалалт", () => X.setParam("lo", "glv")); });
  const bd = board(X, 8.4, 2.6, { y: 2.2, px: 1280 }); X.add(bd.g, -0.3, 0, -3.0); X.tag(bd.scr.mesh, "BMS / HV хэлхээ / инверторын самбар");
  const CC = new T.Color(), C3 = [0, 0, 0], CB = X.col("#d946ef"), IC = [X.col("#22c55e"), X.col("#f59e0b"), X.col("#ef4444")], KC = [X.col("#22c55e"), X.col("#ef4444")];

  /* ---- самбар ---- */
  let bdK = "", duK = ""; const DU = [[], [], []];
  function duties(vm, Udc, sv) { const k = `${vm.toFixed(1)}|${Udc | 0}|${sv}`; if (k === duK) return; duK = k; for (const a of DU) a.length = 0;
    for (let d = 0; d <= 360; d += 6) { const th = d * D2R, va = vm * Math.cos(th), vb = vm * Math.cos(th - TAU / 3), vcc = vm * Math.cos(th + TAU / 3), z = sv ? -(Math.max(va, vb, vcc) + Math.min(va, vb, vcc)) / 2 : 0;
      DU[0].push([d, clamp(0.5 + (va + z) / Udc, 0, 1)]); DU[1].push([d, clamp(0.5 + (vb + z) / Udc, 0, 1)]); DU[2].push([d, clamp(0.5 + (vcc + z) / Udc, 0, 1)]); } }
  function drawBoard(force) {
    const c = cfg(), key = `${c.pg}|${stTxt()}|${S.cN}${S.cP}${S.cR}${+S.wN}${+S.wP}${+S.preBurn}|${S.Udc | 0}|${S.E | 0}|${(S.I * 10) | 0}|${+S.msd}${+S.v12}${+S.dis}|${S.dtc.length}|${(S.est * 1000) | 0}|${S.nb}|${(S.imd / 1e3) | 0}|${JSON.stringify(S.lo)}|${c.pg === "inv" ? (S.ang * 8) | 0 : 0}|${c.n}|${c.tq}|${c.sv}|${S.Ich | 0}|${c.rpre}|${c.pg === "bms" ? (LIM.mx * 1e4) | 0 : 0}`;
    if (!force && key === bdK) return; bdK = key;
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); g.fillStyle = "#1e293b"; g.fillRect(0, 0, W, 40);
      let tx = 12; for (const [k, n] of [["bms", "BMS · эсүүд"], ["hv", "HV хэлхээ · LOTO"], ["inv", "Инвертор · SVPWM"]]) { g.font = F(18, 800); const w = g.measureText(n).width + 24; g.fillStyle = k === c.pg ? "#2563eb" : "#334155"; g.fillRect(tx, 6, w, 28); txt(g, n, tx + 12, 20, { f: F(18, 800), c: "#f8fafc" }); tx += w + 8; }
      txt(g, stTxt(), W - 14, 20, { f: F(19, 800), c: S.st === "flt" ? "#fca5a5" : S.st === "ready" ? "#86efac" : "#fde68a", a: "right" });
      let y = 66; const RX = c.pg === "hv" ? 800 : c.pg === "bms" ? 870 : 900;
      const row = (a, b, col) => { txt(g, a, RX, y, { f: F(18, 700), c: "#cbd5e1" }); g.font = F(18, 700); const lw = g.measureText(a).width; g.font = F(18, 800); let s = String(b); const mw = W - 14 - (RX + lw + 14); while (s.length > 3 && g.measureText(s).width > mw) s = s.slice(0, -2); if (s !== String(b)) s += "…"; txt(g, s, W - 14, y, { f: F(18, 800), c: col || "#f8fafc", a: "right" }); y += 27; };
      const ov = S.imd / Math.max(1, S.E), ovc = ov >= 500 ? "#86efac" : ov >= 100 ? "#fde68a" : "#fca5a5";
      if (c.pg === "hv") {
        const ln = (x1, y1, x2, y2, cl, w) => { g.strokeStyle = cl; g.lineWidth = w || 4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
        const live = S.Udc > 60 ? "#f97316" : "#64748b", pk = src() ? "#f97316" : "#64748b";
        const sw = (x, yy, cl, weld, nm, ly) => { g.fillStyle = "#e2e8f0"; g.beginPath(); g.arc(x, yy, 5, 0, TAU); g.fill(); g.beginPath(); g.arc(x + 60, yy, 5, 0, TAU); g.fill();
          if (weld) ln(x, yy, x + 60, yy, "#ef4444", 7); else if (cl) ln(x, yy, x + 60, yy, "#22c55e", 5); else ln(x, yy, x + 52, yy - 24, "#94a3b8", 4);
          txt(g, nm + (weld ? " (гагн.)" : ""), x + 30, ly, { f: F(17, 800), c: weld ? "#fca5a5" : "#e2e8f0", a: "center" }); };
        txt(g, `Батарей 96s · ${nf(S.E, 0)} В`, 24, 62, { f: F(18, 800), c: "#e2e8f0" });
        g.strokeStyle = "#94a3b8"; g.lineWidth = 2; g.strokeRect(40, 86, 110, 250);
        for (let k = 0; k < 4; k++) { const yy = 104 + k * 22 + (k > 1 ? 130 : 0); ln(70, yy, 120, yy, "#e2e8f0", 3); ln(82, yy + 8, 108, yy + 8, "#e2e8f0", 6); }
        if (S.msd) { g.fillStyle = "#f97316"; g.fillRect(62, 196, 66, 34); txt(g, "MSD", 95, 213, { f: F(17, 800), c: "#0b1220", a: "center" }); } else txt(g, "MSD —", 95, 213, { f: F(17, 800), c: "#fca5a5", a: "center" });
        ln(150, 110, 300, 110, pk); sw(300, 110, S.cR, S.wP && S.dtc.includes("P0AA1"), "AIR+", 76); ln(360, 110, 680, 110, live);
        ln(220, 110, 220, 175, pk); ln(220, 175, 240, 175, pk); g.fillStyle = S.preBurn ? "#7f1d1d" : "#ca8a04"; g.fillRect(240, 165, 60, 20); ln(300, 175, 320, 175, pk); sw(320, 175, S.cP, false, "PRE", 214); ln(380, 175, 420, 175, live); ln(420, 175, 420, 110, live);
        txt(g, `R_pre ${nf(c.rpre, 0)} Ом${S.preBurn ? " шатсан" : ""}`, 270, 240, { f: F(16, 700), c: S.preBurn ? "#fca5a5" : "#cbd5e1", a: "center" });
        ln(150, 310, 300, 310, pk); sw(300, 310, S.cN, S.wN && S.dtc.includes("P0AA4"), "AIR−", 342); ln(360, 310, 680, 310, live);
        ln(470, 110, 470, 200, live); ln(442, 200, 498, 200, "#e2e8f0", 6); ln(442, 218, 498, 218, "#e2e8f0", 6); ln(470, 218, 470, 310, live);
        txt(g, "C 800 мкФ", 506, 196, { f: F(16, 700), c: "#cbd5e1" }); txt(g, `U_dc ${nf(S.Udc, 0)} В`, 506, 224, { f: F(20, 800), c: S.Udc > 60 ? "#fdba74" : "#86efac" });
        ln(640, 110, 640, 150, live); g.fillStyle = S.dis ? "#ef4444" : "#475569"; g.fillRect(630, 150, 20, 50); ln(640, 200, 640, 310, live); txt(g, "R_разр", 630, 262, { f: F(16, 700), c: "#cbd5e1", a: "right" });
        g.strokeStyle = "#e2e8f0"; g.lineWidth = 2; g.strokeRect(680, 92, 90, 236); txt(g, "Инв.", 725, 210, { f: F(18, 800), c: "#e2e8f0", a: "center" });
        row("U_pack / U_dc", `${nf(src() ? S.E : 0, 0)} / ${nf(S.Udc, 0)} В`); row("I батарей", `${nf(S.I, 1)} А`); row("τ = R_pre·C", `${nf(c.rpre * ECL * 1000, 1)} мс · 3τ ${nf(3 * c.rpre * ECL * 1000, 0)} мс`);
        row("R_iso (IMD)", S.v12 ? `${nf(S.imd / 1e3, 0)} кОм · ${nf(ov, 0)} Ом/В` : "IMD тэжээлгүй", S.v12 ? ovc : "#94a3b8"); row("HVIL", S.msd ? (S.flt === "hvil" && S.hvN ? `тасалдсан ×${S.hvN}` : "битүү") : "нээлттэй (MSD)", S.msd && !(S.flt === "hvil" && S.hvN) ? "#86efac" : "#fca5a5");
        row("12 В / MSD", `${S.v12 ? "залгаатай" : "салгасан"} / ${S.msd ? "суусан" : "салгасан"}`); row("Удирдлага", c.cm === "bms" ? "BMS автомат" : "Гар (контактор)"); row("DTC", S.dtc.join(", ") || "—", S.dtc.length ? "#fca5a5" : "#86efac");
        if (S.dead) row("Dead (+−/+ч/−ч)", `${S.dead[0]} / ${S.dead[1]} / ${S.dead[2]} В`, Math.max(...S.dead) < 60 ? "#86efac" : "#fca5a5");
        let cx = 20; txt(g, "LOTO:", cx, H - 22, { f: F(17, 800), c: "#e2e8f0" }); cx += 66;
        ELOK.forEach((q, i) => { const v = S.lo[q], s = (v === 1 ? "✓ " : v === -1 ? "✗ " : "· ") + ELOS[i]; g.font = F(17, 800); const w = g.measureText(s).width + 16; g.fillStyle = v === 1 ? "#14532d" : v === -1 ? "#7f1d1d" : "#334155"; g.fillRect(cx, H - 36, w, 28); txt(g, s, cx + 8, H - 22, { f: F(17, 800), c: "#f8fafc" }); cx += w + 6; });
      } else if (c.pg === "bms") {
        let vmn = 9, vmx = 0, va = 0; for (let i = 0; i < ENC; i++) { vmn = Math.min(vmn, vc[i]); vmx = Math.max(vmx, vc[i]); va += vc[i]; } va /= ENC; const sp = Math.max(0.02, (vmx - vmn) * 0.7), y0 = 330, y1 = 76, sc = (v) => clamp(y0 - (v - (va - sp)) / (2 * sp) * (y0 - y1), y1, y0);
        txt(g, `Эсийн хүчдэл (8 модуль × 12) · шкал ${nf(va - sp, 3)}–${nf(va + sp, 3)} В`, 20, 58, { f: F(18, 800), c: "#e2e8f0" });
        for (let i = 0; i < ENC; i++) { const x = 24 + i * 8.6, yy = sc(vc[i]); g.fillStyle = bal[i] ? "#e879f9" : i === LIM.imn ? "#60a5fa" : i === LIM.imx ? "#f87171" : "#34d399"; g.fillRect(x, yy, 7, y0 - yy + 2); }
        g.strokeStyle = "#475569"; g.lineWidth = 1; for (let m = 1; m < 8; m++) { const x = 24 + m * 12 * 8.6 - 1; g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y0); g.stroke(); }
        txt(g, `ягаан = R_b ${ERB} Ом-оор тэнцвэржүүлж буй (${S.nb} эс), цэнхэр = min, улаан = max`, 20, H - 22, { f: F(17, 700), c: "#94a3b8" });
        row("U_эс max / min", `${nf(LIM.mx, 3)} / ${nf(LIM.mn, 3)} В`); row("ΔU", `${nf((LIM.mx - LIM.mn) * 1000, 0)} мВ`, LIM.mx - LIM.mn > 0.05 ? "#fca5a5" : "#86efac");
        let sa = 0; for (let i = 0; i < ENC; i++) sa += soc[i]; row("SOC жинх. (дундаж)", pct(sa / ENC)); row("SOC (BMS)", S.v12 ? pct(S.est) : "—", Math.abs(S.est - sa / ENC) > 0.03 ? "#fca5a5" : "#f8fafc");
        row("I (BMS хэмжсэн)", S.v12 ? `${nf(S.Im, 2)} А` : "—", Math.abs(S.Im) > 0.5 && !con() ? "#fca5a5" : "#f8fafc"); row("T батарей", `${nf(c.ta, 0)} °C`);
        row("Цэнэглэх хязгаар", `${nf(LIM.ch, 0)} А`); row("Цэнэг алдах хязгаар", `${nf(LIM.dc, 0)} А`); row("Тайван хугацаа", `${nf(S.rest / 60, 0)} мин`); row("Цэнэглэгч", S.chg ? `${nf(S.Ich, 1)} А` : "салгаатай");
      } else {
        const Ud = S.run ? S.Udc : Math.max(1, S.E), R = 140, cx0 = 190, cy0 = 215, k = R / (2 / 3 * Ud);
        g.strokeStyle = "#94a3b8"; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * TAU / 6; if (i) g.lineTo(cx0 + R * Math.cos(a), cy0 - R * Math.sin(a)); else g.moveTo(cx0 + R, cy0); } g.stroke();
        g.strokeStyle = "#22c55e"; g.beginPath(); g.arc(cx0, cy0, Ud / Math.sqrt(3) * k, 0, TAU); g.stroke(); g.strokeStyle = "#60a5fa"; g.setLineDash([6, 5]); g.beginPath(); g.arc(cx0, cy0, Ud / 2 * k, 0, TAU); g.stroke(); g.setLineDash([]);
        const vr = Math.min(mo.vm * k, R * 1.02); g.strokeStyle = mo.vm > mo.Vm * 1.001 ? "#ef4444" : "#facc15"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx0, cy0); g.lineTo(cx0 + vr * Math.cos(S.ang), cy0 - vr * Math.sin(S.ang)); g.stroke();
        txt(g, "U_dc/√3 (SVPWM)", cx0, 58, { f: F(16, 800), c: "#86efac", a: "center" }); txt(g, "U_dc/2 (SPWM) — тасархай", cx0, H - 18, { f: F(16, 800), c: "#93c5fd", a: "center" });
        duties(mo.vm, Ud, c.sv);
        gplot(g, 370, 46, 520, 330, [{ pts: DU[0], c: "#ef4444", w: 3 }, { pts: DU[1], c: "#22c55e", w: 3 }, { pts: DU[2], c: "#60a5fa", w: 3 }], { xr: [0, 360], yr: [0, 1], xl: `θ_эл, ° — ${c.sv ? "SVPWM (тэг дарааллын нэмэлт)" : "SPWM (синус)"}`, yl: "Дьюти d", fs: 16, lines: [{ x: (((S.ang / D2R) % 360) + 360) % 360, c: "#facc15" }], ...DK });
        const md = ["тогтмол момент", "сул соронзон (i_d < 0)", "хүчдэл/гүйдлийн хязгаар"][mo.mode];
        row("Горим", S.run ? md : "онол (READY биш)", S.run ? "#f8fafc" : "#fde68a"); row("n / T*", `${nf(c.n, 0)} / ${nf(c.tq, 0)} Н·м`); row("T мотор", `${nf(mo.T, 0)} Н·м`); row("T фрикц тоормос", `${nf(c.tq < 0 ? Math.min(0, c.tq - mo.T) : 0, 0)} Н·м`, c.tq < 0 && c.tq - mo.T < -1 ? "#fde68a" : "#f8fafc");
        row("i_d / i_q", `${nf(mo.id, 0)} / ${nf(mo.iq, 0)} А`); row("|v| / V_max", `${nf(mo.vm, 0)} / ${nf(mo.Vm, 0)} В`, mo.vm > mo.Vm * 1.001 ? "#fca5a5" : "#86efac"); row("P_эл (DC)", `${nf(mo.Pe / 1000, 1)} кВт`);
        row("η", mo.Pm > 100 ? pct(mo.Pm / mo.Pe) : mo.Pm < -100 && mo.Pe < 0 ? pct(mo.Pe / mo.Pm) : "—"); row("Regen хязгаар", `${nf(LIM.ch * Ud / 1000, 1)} кВт`);
      }
    });
    mm.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, "CAT III 1000 В", 10, 24, { f: F(18, 800), c: "#fde68a" }); const d = S.dead;
      txt(g, d ? `${nf(d[0], 1)} В` : S.iso ? `${nf(S.iso.Ri / 1e3, 0)} кОм` : "— В", W - 10, 92, { f: FM(40), c: "#f8fafc", a: "right" }); txt(g, d ? "HV+ ↔ HV−" : S.iso ? "R_iso" : "", 10, 150, { f: F(18, 700), c: "#cbd5e1" }); });
  }
  function setChart() {
    const c = cfg(); X.plotClear();
    if (c.cv === "cell") { X.chartCfg({ x: "Эс №", y: "U, В", type: "line", xr: [1, 96], yr: null, lines: [], series: [{ n: "U эс", c: "#16a34a" }] }); cellPlot(); }
    else if (c.cv === "soc") X.chartCfg({ x: "t (сим.), ц", y: "SOC, %", type: "line", xr: null, yr: null, lines: [], series: [{ n: "Жинхэнэ (дундаж)", c: "#16a34a" }, { n: "BMS тооцоо", c: "#2563eb" }] });
    else if (c.cv === "pre") { const tau = c.rpre * ECL * 1000, Ub = Math.max(1, S.E), th = [];
      for (let i = 0; i <= 40; i++) { const t = i * 6 * tau / 40; th.push([+t.toFixed(2), +(Ub * (1 - Math.exp(-t / tau))).toFixed(1)]); }
      X.chartCfg({ x: "t, мс", y: "U_dc, В · I_pre×20, А", type: "line", xr: null, yr: [0, Math.ceil(Ub / 50) * 50 + 20], lines: [{ y: 0.95 * Ub, n: "95 %", c: "#e11d48" }, { x: 3 * tau, n: "3τ", c: "#7c3aed" }], series: [{ n: "U_dc хэмжсэн", c: "#2563eb" }, { n: "I_pre ×20", c: "#f59e0b" }, { n: "U_b(1 − e^(−t/τ))", c: "#94a3b8" }] });
      X.plotSet(2, th); prePlot(); }
    else if (c.cv === "tn") { const Ud = S.run ? S.Udc : Math.max(1, S.E), a = [], b = [], o = {}; S.tnU = Ud;
      for (let n = 0; n <= 12000; n += 250) { a.push([n, +pmOp(n, 1e4, Ud, true, o).T.toFixed(1)]); b.push([n, +pmOp(n, 1e4, Ud, false, o).T.toFixed(1)]); }
      X.chartCfg({ x: "n, мин⁻¹", y: "T, Н·м", type: "line", xr: [0, 12000], yr: [0, 320], lines: [], series: [{ n: `T_max SVPWM (U_dc ${nf(Ud, 0)} В)`, c: "#16a34a" }, { n: "T_max SPWM", c: "#2563eb" }, { n: "Ажлын цэг", c: "#dc2626" }] }); X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[c.n, Math.abs(+mo.T.toFixed(1))]]); }
    else { const a = [], b = [], f = (Tc, sMax) => { const ch = Math.max(0, Math.min(tabI(ECHG, Tc) * ECAP * clamp((0.98 - sMax) / 0.08, 0, 1), (4.18 - tabI(EOCV, sMax)) / (0.00085 * fTe(Tc)))); return +(ch * Math.max(300, S.E) / 1000).toFixed(1); };
      let sm = 0; for (let i = 0; i < ENC; i++) sm = Math.max(sm, soc[i]);
      for (let Tc = -30; Tc <= 60; Tc += 2.5) { a.push([Tc, f(Tc, sm)]); b.push([Tc, f(Tc, 0.95)]); }
      X.chartCfg({ x: "T батарей, °C", y: "P_regen max, кВт", type: "line", xr: [-30, 60], yr: null, lines: [{ x: c.ta, n: "одоо", c: "#e11d48" }], series: [{ n: `SOC_max ${nf(sm * 100, 0)} %`, c: "#16a34a" }, { n: "SOC 95 %", c: "#f59e0b" }] }); X.plotSet(0, a); X.plotSet(1, b); }
  }
  function prePlot() { if (!S.pn) return; const a = [], b = []; for (let i = 0; i < S.pn; i++) { a.push([+PT[i].toFixed(2), +PU[i].toFixed(1)]); b.push([+PT[i].toFixed(2), +(PI[i] * 20).toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b); }
  function cellPlot() { const a = []; for (let i = 0; i < ENC; i++) a.push([i + 1, +vc[i].toFixed(4)]); X.plotSet(0, a); }

  const I = {
    title: "HV батарейн систем: BMS, контакторын дараалал ба precharge, тусгаарлагын хяналт, HVIL, LOTO, инвертор (SVPWM), рекуперац",
    goal: "Цахилгаан машины <b>HV систем</b>-ийг системийн түвшинд судлах: <b>BMS</b> — 96 эсийн хүчдэл, идэвхгүй тэнцвэржүүлэлт, SOC (кулон тоолол + OCV засвар), цэнэглэх/цэнэг алдах хязгаар; <b>контакторын дараалал</b> — AIR− → PRE → AIR+, precharge-ийн <b>τ = R·C</b>-г хэмжиж 95 % ≈ 3τ-г батлах, precharge-гүй хаахын үр дагавар; <b>тусгаарлага</b>-ыг UN R100 Хавсралт 4A-ийн аргаар хэмжиж Ом/В-оор үнэлэх; <b>HVIL</b>; <b>LOTO</b> — MSD салгаж <b>хүчдэлгүйг live–dead–live</b>-аар баталгаажуулах; <b>PMSM</b>-ийн SVPWM ↔ SPWM, сул соронзон бүс, <b>regen</b>-ийн хязгаар (T, SOC). Нууц гэмтлийг DTC ба хэмжилтээр оношлох.",
    kit: ["HV батарей 96s (8 модуль × 12), BMS мастер, IMD", "PDU: AIR+, AIR−, PRE контактор, R_pre, HV гал хамгаалагч, MSD", "Инвертор (DC-link 800 мкФ, идэвхтэй/идэвхгүй цэнэг алдуулах R), PMSM ба ачааллын стенд", "AC цэнэглэгч 7 кВт", "CAT III 1000 В тестер, R0 эсэргүүцэл, цэнэг алдуулах багаж (1 кОм)", "Class 0 тусгаарлагч бээлий, LOTO цоож, анхааруулах тэмдэг"],
    theory: "<p><b>Батарей ба BMS.</b> 96 эс цуваа (96s), эс бүр 180 А·ц: U<sub>pack</sub> = Σ(OCV(SOC<sub>i</sub>) − I·R<sub>i</sub>(T)); хүйтэнд R өснө. Цуваа гинжийг хамгийн «сул» эс хязгаарлана: цэнэглэх — U<sub>max</sub> ≤ 4.18 В, цэнэг алдах — U<sub>min</sub> ≥ 3.0 В. <b>Идэвхгүй тэнцвэржүүлэлт</b>: ΔU &gt; босго эсийг R<sub>b</sub> = 33 Ом-оор (≈ 0.12 А) цэнэггүйжүүлж, илүүдлийг дулаан болгоно — тайван эсвэл цэнэглэх үед; 1 % SOC (1.8 А·ц) ≈ 15 ц. <b>SOC</b> = SOC₀ − ∫I dt / Q (кулон тоолол) — гүйдлийн мэдрэгчийн офсет хуримтлагдана; ≥ 30 мин тайван байсны дараа OCV(SOC)-оор засна.</p>" +
      "<p><b>Контакторын дараалал:</b> шалгалт (12 В, HVIL, R<sub>iso</sub>, гагнагдалт) → AIR− → PRE: U<sub>dc</sub>(t) = U<sub>b</sub>(1 − e<sup>−t/τ</sup>), τ = R<sub>pre</sub>·C; 95 % ≈ 3τ → AIR+ → PRE нээх → READY. R<sub>pre</sub>-д ялгарах энерги ½CU² (≈ 50 Ж) нь R-ээс хамаарахгүй. Precharge-гүй хаавал Î ≈ ΔU / R<sub>гогцоо</sub> (≈ 0.18 Ом → кА) — контакт гагнагдана. DC-link богиноссон (IGBT) бол U<sub>dc</sub> өсөхгүй, I<sub>pre</sub> тогтмол урсаж хугацаа хэтэрнэ; R<sub>pre</sub> тасарсан бол I = 0. Унтраах: AIR+ нээх → идэвхтэй цэнэг алдуулалт (20 Ом, τ ≈ 16 мс) → AIR− нээх; AIR+ нээсний дараа U<sub>dc</sub> буурахгүй бол AIR+ гагнагдсан. Идэвхгүй R (75 кОм, τ ≈ 60 с) нь ~2 мин-д &lt; 60 В болгоно.</p>" +
      "<p><b>Тусгаарлага (ISO 6469-3, UN R100):</b> HV хэлхээ их биеэс тусгаарлагдсан (IT систем): нэг газардлага шууд аюул биш, хоёр дахь нь богино холболт/цохилт үүсгэнэ. Шаардлага: DC ≥ 100 Ом/В, AC (эсвэл хамгаалалтгүй DC+AC) ≥ 500 Ом/В. <b>Хэмжилт (R100 Хавсралт 4A-ийн зарчим):</b> V1 (HV− ↔ их бие), V2 (HV+ ↔ их бие); их хүчдэлтэй талд R0 = 500 Ом/В·U<sub>b</sub>-г зэрэгцээ залгаж V′ хэмжинэ: <b>R<sub>i</sub> = R0·U<sub>b</sub>·(1/V′ − 1/V)</b> — энэ нь эсрэг (сул) талын эсэргүүцэл. Вольтметрийн дотоод R (10 МОм) уншилтыг бууруулдаг ч томъёонд хураагдана.</p>" +
      "<p><b>HVIL:</b> HV холбогч бүрт (MSD, инверторын залгуур) нам хүчдэлийн гогцоо — холбогч салахад HV контактаас өмнө тасарч BMS контакторыг нээнэ. <b>LOTO:</b> READY унтраах → 12 В салгах → бээлий шалгах → MSD салгаж цоожлох → үйлдвэрлэгчийн хүлээх хугацаа → тестерийг мэдэгдэж буй эх үүсвэрт шалгах (live) → HV+↔HV−, HV+↔их бие, HV−↔их бие &lt; 60 В (dead) → тестерийг дахин шалгах (live) → ажил.</p>" +
      "<p><b>PMSM ба SVPWM:</b> T = 3/2·p·ψ·i<sub>q</sub>; v<sub>d</sub> = R i<sub>d</sub> − ω<sub>e</sub>L i<sub>q</sub>, v<sub>q</sub> = R i<sub>q</sub> + ω<sub>e</sub>(L i<sub>d</sub> + ψ). Шугаман мужийн фазын оргил хүчдэл: SPWM — U<sub>dc</sub>/2, SVPWM (тэг дарааллын нэмэлт, «эмээлэн» дьюти) — U<sub>dc</sub>/√3 (+15.5 %). Хүчдэл хүрэхгүй бол i<sub>d</sub> &lt; 0 (сул соронзон). <b>Regen</b>: P ≤ I<sub>ch</sub>(T, SOC, U<sub>max</sub>)·U — хүйтэнд (литийн бүрхүүл үүсэх аюул) ба SOC өндөр үед бага; дутууг фрикц тоормос гүйцээнэ.</p>" +
      "<p>Бүх тоо, хугацаа, DTC-ийн тайлбар — сургалтын утга (SAE J2012 бүтэцтэй); тодорхой машины засварын заавар биш. Хурдасгал: удаан процесс (SOC, тэнцвэржүүлэлт, цэнэглэлт) ×tm (жолоодлогын үед ≤ 30×), шилжилт (precharge, цэнэг алдуулалт) ÷удаашруулалт.</p>",
    safety: "HV (&gt; 60 В DC) системд зөвхөн HV эрхтэй, сургагдсан хүн ажиллана. Class 0 тусгаарлагч бээлийг (1000 В AC / 1500 В DC) ажил бүрийн өмнө хийгээр шалгаж, арьсан хамгаалалттай өмсөнө; CAT III/IV 1000 В тестер, тусгаарлагдсан багаж хэрэглэнэ. MSD-ийг өөрийн халаас/цоожинд хадгалж «HV ажил — бүү залга» тэмдэг тавина. Хүчдэлгүйг live–dead–live-аар баталгаажуулахаас өмнө HV холбогч, улбар шар кабельд хүрэхгүй; нэг гараар хэмжинэ. Гэмтсэн, хавдсан, утаа гарсан батарейг (дулааны гүйдэл) хол тусгаарлаж мэргэжлийн галын албанд мэдэгдэнэ. Энэ бол сургалтын симуляц — бодит машинд үйлдвэрлэгчийн засварын зааврыг мөрдөнө.",
    steps: ["BMS: эсийн хүчдэл, тэнцвэржүүлэлт, SOC-ийг ажиглаж цэнэглэх", "READY: контакторын дараалал, precharge τ = R·C-г хэмжих", "Тусгаарлагын эсэргүүцлийг хэмжиж Ом/В-оор үнэлэх", "LOTO: MSD салгаж хүчдэлгүйг баталгаажуулах", "Нууц гэмтлийг оношлох"],
    params: [
      { k: "pg", n: "Самбар", opts: [["bms", "BMS · эсүүд"], ["hv", "HV хэлхээ · LOTO"], ["inv", "Инвертор"]], v: "hv" },
      { k: "cm", n: "Контакторын удирдлага", opts: [["bms", "BMS автомат"], ["man", "Гар"]], v: "bms" },
      { k: "cc", n: "Контактор (гар)", opts: [["n", "AIR−"], ["p", "PRE"], ["r", "AIR+"]], v: "n" },
      { k: "rpre", n: "R_pre", u: "Ом", min: 10, max: 200, step: 1, v: 47 },
      { k: "sm", n: "Шилжилт удаашруулах", u: "×", min: 1, max: 200, step: 1, v: 50 },
      { k: "lo", n: "LOTO алхам", opts: Object.entries(ELO), v: "off" },
      { k: "ta", n: "Батарейн T", u: "°C", min: -30, max: 60, step: 1, v: 25 },
      { k: "n", n: "Моторын эргэлт", u: "мин⁻¹", min: 0, max: 12000, step: 100, v: 3000 },
      { k: "tq", n: "Момент T*", u: "Н·м", min: -250, max: 300, step: 5, v: 80 },
      { k: "mod", n: "Модуляц", opts: [["sv", "SVPWM"], ["sp", "SPWM"]], v: "sv" },
      { k: "bt", n: "Тэнцвэржүүлэх босго", u: "мВ", min: 5, max: 30, step: 1, v: 10 },
      { k: "tm", n: "Хугацааны хурдасгал", u: "×", min: 1, max: 3600, step: 1, v: 600 },
      { k: "rf", n: "R гэмтэл (iso)", u: "кОм", min: 20, max: 5000, step: 10, v: 150 },
      { k: "flt", n: "Гэмтэл (багшид)", opts: Object.entries(EFLT), v: "rand" },
      { k: "dg", n: "Таны онош", opts: Object.entries(EFLT).filter(([k]) => k !== "rand"), v: "none" },
      { k: "cv", n: "График", opts: [["pre", "Precharge U(t)"], ["cell", "Эсийн хүчдэл"], ["soc", "SOC: жинх. ↔ BMS"], ["tn", "T(n): SVPWM/SPWM"], ["reg", "Regen хязгаар (T)"]], v: "pre" },
    ],
    actions: [{ k: "rdy", n: "READY асаах", pri: true, icon: "play" }, { k: "cmd", n: "Контактор (гар) сэлгэх", icon: "zap" }, { k: "chg", n: "Цэнэглэгч залгах", icon: "bolt" }, { k: "iso", n: "Тусгаарлага хэмжих", icon: "search" },
      { k: "lo", n: "LOTO алхам гүйцэтгэх", icon: "check" }, { k: "dg", n: "Онош илгээх", icon: "info" }],
    chart: { x: "t, мс", y: "U, В", type: "line", series: [{ n: "U_dc" }] },
    cols: ["Үйлдэл", "Агуулга", "Үр дүн", "Утга", "Төлөв", "Тайлбар"],
    view: { pos: [0.5, 8.2, 14.0], target: [0.3, 1.3, -0.5] },
    reset() { seed = newSeed(); resetAll(); X.result(null); },
    onParam(k) {
      const c = cfg();
      if (k === "flt") { seed = newSeed(); resetAll(); X.note("Шинэ машин (гэмтэл) ирлээ"); return; }
      if (k === "cm") { if (S.st === "ready" || S.st === "start") shutdown(); else if (!S.ph) { S.cN = S.cP = S.cR = 0; S.chg = false; S.Ich = 0; btns(); } }
      if (k === "pg" && c.pg === "bms") X.step(0);
      if (k === "cv" || (k === "ta" && c.cv === "reg") || ((k === "n" || k === "tq" || k === "mod") && c.cv === "tn") || (k === "rpre" && c.cv === "pre")) setChart();
      drawBoard(true);
    },
    onAction(k) {
      if (k === "rdy") ready(); else if (k === "cmd") cmd(); else if (k === "chg") charge(); else if (k === "iso") isoMeas(); else if (k === "lo") { loto(); return; } else if (k === "dg") { diag(); return; }
      verdict(); drawBoard(true);
    },
    tick(dt) {
      const d = clamp(dt, 0, 0.05), c = cfg(); lims(c);
      S.run = con() && !S.chg && (c.cm === "man" || S.st === "ready");
      pmOp(c.n, c.tq, S.run ? S.Udc : Math.max(1, S.E), c.sv, mo);
      if (S.run) { for (let k = 0; k < 4; k++) { const pmx = LIM.dc * S.Udc, pmn = -LIM.ch * S.Udc; if (mo.Pe > pmx + 1 && Math.abs(mo.T) > 0.01) pmOp(c.n, mo.T * Math.max(0, pmx) / mo.Pe, S.Udc, c.sv, mo); else if (mo.Pe < pmn - 1) pmOp(c.n, mo.T * pmn / mo.Pe, S.Udc, c.sv, mo); else break; } S.Pe = mo.Pe; S.Ttq = mo.T; }
      else { S.Pe = 0; S.Ttq = 0; }
      S.Tfr = c.tq < 0 ? Math.min(0, c.tq - S.Ttq) : 0;
      if (S.chg && !con()) { S.chg = false; S.Ich = 0; btns(); }
      if (S.chg) { const tgt = Math.min(7000 / Math.max(200, S.Udc), LIM.ch); S.Ich += (tgt - S.Ich) * (1 - Math.exp(-d * 4));
        if (LIM.mx > 4.17 && tgt < 0.05 * ECAP) { S.chg = false; S.Ich = 0; btns(); X.note("Цэнэглэлт дууслаа: CV шатанд I < 0.05C"); let a = 0; for (let i = 0; i < ENC; i++) a += soc[i]; X.row(["Цэнэглэлт", "CC → CV дууслаа", `SOC ${pct(a / ENC)}`, `ΔU ${nf((LIM.mx - LIM.mn) * 1000, 0)} мВ`, "—", "хамгийн өндөр эс 4.18 В-д хүрсэн"]); X.step(0); } }
      if (S.flt === "hvil" && S.st === "ready") { S.hvT += d; if (S.hvT > S.hvAt) { S.hvT = 0; S.hvN++; S.hvAt = 3 + 5 * rng(seed + S.hvN)(); emergency("P0A0A", "HVIL гогцоо тасалдлаа — BMS контакторыг яаралтай нээв"); } }
      const tr = S.ph !== "" || S.rec || (src() && aN() && S.cP && !aR() && !S.preOpen && Math.abs(S.E - S.Udc) > 0.5) || S.dis;
      const h = tr ? d / c.sm : d * (S.run && Math.abs(S.Pe) > 500 ? Math.min(c.tm, 30) : c.tm), nS = tr ? clamp(Math.ceil(h / 0.002), 1, 40) : clamp(Math.ceil(h / 10), 1, 20), hs = h / nS, u0 = S.Udc;
      for (let s = 0; s < nS; s++) step(hs, c);
      S.mv = Math.abs(S.Udc - u0) > 0.05;
      // 3D
      S.ang = (S.ang + d * TAU * (S.run ? clamp(c.n / 6000, 0.05, 1.5) : 0.15)) % TAU; if (S.run) S.vth += d * TAU * Math.min(2, c.n / 1500); fl.rotation.x = S.vth % TAU;
      for (let i = 0; i < 3; i++) { const cl = [S.cR, S.cP, S.cN][i], w = i === 0 ? S.wP && S.dtc.includes("P0AA1") : i === 2 ? S.wN && S.dtc.includes("P0AA4") : false; kM[i].emissive.copy(KC[w ? 1 : 0]); kM[i].emissiveIntensity = w ? 1.6 : cl ? 1.2 : 0; }
      rpM.emissiveIntensity = clamp(S.Epre / 1500, 0, 1.5); capM.emissiveIntensity = clamp(S.Udc / 360, 0, 1) * 1.4; disM.emissiveIntensity = S.dis ? 1.5 : 0;
      const ov = S.imd / Math.max(1, S.E); imdM.emissive.copy(IC[ov >= 500 ? 0 : ov >= 100 ? 1 : 2]); imdM.emissiveIntensity = S.v12 ? 1.4 : 0;
      if (S.msd) { msdG.position.set(-3.3, 1.23, 0); lock.visible = false; } else { msdG.position.set(-6.9, 0.15, 2.6); lock.visible = true; lock.position.set(-6.4, 0.15, 2.6); }
      clamp12.position.set(-6.95, S.v12 ? 0.75 : 0.95, S.v12 ? -2.0 : -1.65); ccab.visible = S.chg;
      if (I._g(d)) {
        if ((I._k = (I._k + 1) % 2) === 0) { for (let i = 0; i < ENC; i++) { if (bal[i]) CC.copy(CB); else setCm(CC, soc[i], C3); cells.setColorAt(i, CC); } if (cells.instanceColor) cells.instanceColor.needsUpdate = true; }
        drawBoard();
        if (c.cv === "soc" && (I._s = (I._s + 1) % 4) === 0 && S.v12) { let a = 0; for (let i = 0; i < ENC; i++) a += soc[i]; const t = +(S.t / 3600).toFixed(3); X.plot(0, t, +(a / ENC * 100).toFixed(2)); X.plot(1, t, +(S.est * 100).toFixed(2)); }
        else if (c.cv === "cell" && (I._s = (I._s + 1) % 8) === 0) cellPlot();
        else if (c.cv === "pre" && S.rec) prePlot();
        else if (c.cv === "tn") { if (Math.abs((S.run ? S.Udc : S.E) - (S.tnU || 0)) > 5) setChart(); else X.plotSet(2, [[c.n, Math.abs(+mo.T.toFixed(1))]]); }
      }
    },
    _g: gate(8), _k: 0, _s: 0,
    read() { let a = 0; for (let i = 0; i < ENC; i++) a += soc[i];
      return [["Төлөв", stTxt()], ["U_pack / U_dc", `${nf(src() ? S.E : 0, 0)} / ${nf(S.Udc, 0)}`, "В"], ["I батарей", nf(S.I, 1), "А"], ["SOC жинх. / BMS", `${nf(a / ENC * 100, 1)} / ${nf(S.est * 100, 1)}`, "%"], ["U_эс max / min", `${nf(LIM.mx, 3)} / ${nf(LIM.mn, 3)}`, "В"],
        ["R_iso (IMD)", `${nf(S.imd / 1e3, 0)} кОм · ${nf(S.imd / Math.max(1, S.E), 0)} Ом/В`], ["T мотор / фрикц", `${nf(S.Ttq, 0)} / ${nf(S.Tfr, 0)}`, "Н·м"], ["LOTO зөрчил", String(S.viol)]]; },
    busy: () => S.ph !== "" || S.chg || S.mv || (S.run && Math.abs(S.Pe) > 500),
    snap: () => ({ seed, flt: S.flt, st: S.st, ph: S.ph, k: [S.cN, S.cP, S.cR], w: [+S.wN, +S.wP], po: +S.preOpen, pb: +S.preBurn, fu: +S.fuse, msd: +S.msd, v12: +S.v12, gl: +S.gl, udc: +S.Udc.toFixed(1), soc: Array.from(soc, (v) => +v.toFixed(5)), est: +S.est.toFixed(5),
      chg: +S.chg, lo: ELOK.concat("work").map((q) => S.lo[q] | 0), viol: S.viol, arc: S.arc, dtc: S.dtc.slice(), iso: S.iso ? [+S.iso.Ri.toFixed(0), +S.iso.ov.toFixed(1), S.iso.side] : null, dead: S.dead, dg: [+S.dgOk, S.dgN], ok: +S.ok, hvN: S.hvN }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd0 = (+s.seed >>> 0) || seed; if (sd0 !== seed) { seed = sd0; resetAll(); }
      const f = pickOf(EFLT, s.flt, S.flt); if (f !== "rand" && f !== S.flt) { S.flt = f; S.wP = S.wP || f === "weld"; S.preOpen = S.preOpen || f === "pre"; }
      const st = pickOf({ off: 1, start: 1, ready: 1, sd: 1, flt: 1 }, s.st, S.st), ph = pickOf({ "": 1, n: 1, pre: 1, pp: 1, sd: 1 }, s.ph, S.ph); if (ph !== S.ph) { S.ph = ph; S.pt = 0; } S.st = st;
      if (Array.isArray(s.k)) { S.cN = s.k[0] ? 1 : 0; S.cP = s.k[1] ? 1 : 0; S.cR = s.k[2] ? 1 : 0; } if (Array.isArray(s.w)) { S.wN = !!s.w[0]; S.wP = !!s.w[1]; }
      S.preOpen = !!s.po || S.flt === "pre"; S.preBurn = !!s.pb; S.fuse = s.fu == null ? S.fuse : !!s.fu; S.msd = s.msd == null ? S.msd : !!s.msd; S.v12 = s.v12 == null ? S.v12 : !!s.v12; S.gl = !!s.gl; S.Udc = num(s.udc, 0, 500, S.Udc);
      if (Array.isArray(s.soc) && s.soc.length === ENC) for (let i = 0; i < ENC; i++) soc[i] = num(s.soc[i], 0, 1, soc[i]);
      S.est = num(s.est, 0, 1, S.est); const ch = !!s.chg; if (ch !== S.chg) { S.chg = ch; if (!ch) S.Ich = 0; }
      if (Array.isArray(s.lo)) { const L = {}; ELOK.concat("work").forEach((q, i) => { const v = s.lo[i] | 0; if (v === 1 || (v === -1 && q === "dead")) L[q] = v; }); S.lo = L; }
      S.viol = clamp(s.viol | 0, 0, 999); S.arc = clamp(s.arc | 0, 0, 999); S.dtc = Array.isArray(s.dtc) ? s.dtc.filter((k, i, a) => typeof k === "string" && Object.prototype.hasOwnProperty.call(EDTC, k) && a.indexOf(k) === i).slice(0, 12) : S.dtc;
      S.iso = Array.isArray(s.iso) && s.iso.length >= 3 ? { Ri: num(s.iso[0], 0, 1e9, 0), ov: num(s.iso[1], 0, 1e7, 0), side: s.iso[2] === "HV−" ? "HV−" : "HV+", V1: 0, V2: 0, V1p: 0, R0: 0 } : null;
      S.dead = Array.isArray(s.dead) && s.dead.length === 3 ? s.dead.map((v) => num(v, 0, 1000, 0)) : null;
      if (Array.isArray(s.dg)) { S.dgOk = !!s.dg[0]; S.dgN = clamp(s.dg[1] | 0, 0, 999); } S.ok = !!s.ok; S.hvN = clamp(s.hvN | 0, 0, 9999);
      btns(); verdict(); drawBoard(true);
    },
    dispose() { disp.forEach((m) => m.dispose()); },
  };
  return I;
};

L.sim("aelx", (X, mode, sub) => (M[mode] || M.sens)(X, sub));
})();
