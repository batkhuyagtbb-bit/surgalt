/* surgalt.mn — лабораторийн хөдөлгүүр «cph»: физик химийн лаборатори (салбар chphys) — хий, уусмалын коллигатив шинж, уурын даралт.
   gas   — гурван багаж нэг тавцанд: Бойль (битүү тариур + дижитал манометр; хоолойн «тэвшний» эзлэхүүн → V = k·(1/p) − V₀), Шарль (усан ваннд
           живсэн колбо + хэвтээ хийн шприц, p = const, бүлүүрийн үрэлт), Гей-Люссак (битүү колбо + Бурдоны манометр, V = const); хийн температур
           усны араас хоцорно (тэнцвэржих хугацаа); V–t, p–t шулууныг V, p = 0 хүртэл экстраполяцлаж абсолют тэгийг олно. ≠ aphy.thermo (DSMC, Эндрюс).
   ideal — бүлүүртэй сав дахь бөөмсийн загвар (InstancedMesh, дулааны хана): хананд өгөх импульсээр p (4 с дундаж); V, T, n-ийг өөрчилж pV = nRT
           (Бойль, Гей-Люссак, Авогадро); хурдны гистограмм ↔ Максвелл–Больцман; ван дер Ваальсын засвар (b — өөрийн эзлэхүүн, a — таталт), Z–p, 8 хий.
   coll  — Бекманы криоскоп (мөс-давсны ванн, агаарын давхарга, хутгуур; хэт хөргөлт → талстжилт → тавцан) ба Коттреллийн эбулиоскоп (буцлах чулуу,
           хэт халалт/бумбалзалт): ΔT = i·K·b, ван-т Гоффын i (NaCl, CaCl₂, MgSO₄, CH₃COOH), үл мэдэгдэх бодисын M; K_б-ийн өндрийн хамаарал.
   vap   — динамик арга: колбо + хөргөгч, буфер сав, дижитал манометр, хүйтэн хавх, хэрчээс хавхлага, вакуум насос; даралт бүрт буцлах температур →
           ln p – 1/T (Клаузиус–Клапейрон) → ΔH_ууршилт, хэвийн буцлах цэг, өндрийн (Улаанбаатар) буцлах цэг; Антуаны лавлах тогтмол, 6 шингэн + үл мэдэгдэх.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. 1 = 1 дм (шилэн багажийг ~2 дахин томруулсан диорам); санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap-д);
   кадр бүрд геометр/материал/канвас үүсгэхгүй; давтагдах биет — InstancedMesh; канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, RG = 8.314462618, K0 = 273.15, MMHG = 0.1333224;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const nf = (v, d = 2) => { if (v == null || !Number.isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d); return (v < 0 && +s !== 0 ? "−" : "") + s; };
const rd = (v, d = 3) => (Number.isFinite(v) ? +v.toFixed(d) : 0);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Date.now() * 2654435761) >>> 0) || 1;
// seed ба тоолуураас тогтсон дэд урсгал (хэмжилтийн шуугиан snap-аас дахин гарна)
const subR = (seed, k) => rng(((seed >>> 0) ^ Math.imul((k | 0) + 1, 0x9E3779B1)) >>> 0);
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const ease = (dt, tau) => 1 - Math.exp(-dt / Math.max(1e-6, tau));
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ln(c, x1, y1, x2, y2, col, w = 2) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
const tex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
// өөрийн (хуваалцдаггүй) материал — өнгө, гэрэлтэлтийг нь өөрчилж болно
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _v = T ? new T.Vector3() : null, _s = T ? new T.Vector3() : null;
const _e = T ? new T.Euler() : null, _c = T ? new T.Color() : null;
function imesh(X, geo, mt, n, parent) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < n; i++) hide(m, i); return m;
}
function put(im, i, x, y, z, s = 1, sy = s, sz = s, ry = 0, rx = 0) { _e.set(rx, ry, 0); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(s, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// дүгнэлт: шалгуур бүр [биелсэн, оноо, тайлбар] → {s, html}
function grade(title, crit, tail = "") {
  let s = 0; const li = crit.map(([ok, p, t]) => { if (ok) s += p; return `<li class="${ok ? "ok" : "bad"}">${ok ? "✓" : "✗"} ${t} — ${ok ? p : 0}/${p}</li>`; }).join("");
  return { s, html: `<b>${title}: ${s}/100 оноо</b><ul>${li}</ul>${tail}` };
}
// штатив (суурь + босоо саваа) ба хэвтээ гар
function post(X, x, z, h) { X.add(X.rbox(0.9, 0.1, 0.7, 0.04, "#2b3340", { r: 0.4 }), x, 0, z); X.add(X.cyl(0.05, 0.05, h, "#c7ccd4", { m: 0.85, r: 0.25 }), x, 0.08, z); }
function arm(X, a, b) { X.add(X.tube([a, b], 0.028, "#c7ccd4", { m: 0.85, r: 0.25 })); X.add(X.box(0.14, 0.14, 0.14, "#374151", { m: 0.5 }), a[0], a[1] - 0.07, a[2]); }
// шилэн термометр (босоо, бөмбөлөг доор): шкал t0..t1 нэг удаа канвас дээр → {g, set(t)}
function thermo(X, h, t0, t1, o = {}) {
  const g = new T.Group(), yb = 0.07, y0 = h * 0.12, y1 = h * 0.93, cc = o.c || "#dc2626";
  const tube = X.cyl(0.045, 0.045, h, X.glass(), { seg: 12 }); tube.renderOrder = 2; g.add(tube);
  const bulb = X.sphere(0.07, cc, { seg: 12 }); bulb.position.y = yb; g.add(bulb);
  const col = X.cyl(0.02, 0.02, 1, cc, { seg: 8 }); col.position.y = yb; g.add(col);
  const [cv, c] = canvas(128, 1024); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 128, 1024);
  const mn = o.minor || 1, mj = o.major || 10;
  for (let k = 0, t = t0; t <= t1 + 1e-9; t = t0 + (++k) * mn) {
    const y = (1 - (t - t0) / (t1 - t0)) * 1012 + 6, big = Math.abs(t / mj - Math.round(t / mj)) < 1e-6;
    ln(c, 4, y, big ? 52 : 28, y, "#0f172a", big ? 4 : 2); if (big) txt(c, String(Math.round(t)), 60, y, { f: F(34, 800) });
  }
  const card = new T.Mesh(new T.PlaneGeometry(0.2, (y1 - y0) * 1024 / 1012), new T.MeshBasicMaterial({ map: tex(cv), toneMapped: false }));
  card.position.set(0.12, (y0 + y1) / 2, -0.01); g.add(card);
  return { g, set(t) { col.scale.y = clamp(y0 - yb + (y1 - y0) * (t - t0) / (t1 - t0), 0.02, h - yb); } };
}
// Бурдоны манометр (+z тийш харна): шкал lo..hi (270°) → {g, set(v)}
function gauge(X, r, lo, hi, o = {}) {
  const g = new T.Group();
  const body = X.cyl(r * 1.1, r * 1.1, 0.18, o.rim || "#9ca3af", { m: 0.75, r: 0.3, seg: 40 }); body.rotation.x = Math.PI / 2; body.position.z = -0.18; g.add(body);
  const [cv, c] = canvas(512, 512); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 512, 512);
  const st = o.step || (hi - lo) / 8, mn = o.minor || st / 5, R = 232;
  for (let k = 0, v = lo; v <= hi + 1e-9; v = lo + (++k) * mn) {
    const a = (-135 + 270 * (v - lo) / (hi - lo)) * D2R, q = (v - lo) / st, big = Math.abs(q - Math.round(q)) < 1e-6, s = Math.sin(a), co = Math.cos(a), l = big ? 36 : 16;
    ln(c, 256 + s * R, 256 - co * R, 256 + s * (R - l), 256 - co * (R - l), "#0f172a", big ? 5 : 2);
    if (big) txt(c, String(+v.toFixed(1)), 256 + s * (R - 70), 256 - co * (R - 70), { f: F(36, 800), a: "center" });
  }
  txt(c, o.unit || "кПа", 256, 330, { f: F(38, 800), a: "center", c: "#334155" }); if (o.title) txt(c, o.title, 256, 380, { f: F(26, 700), a: "center", c: "#64748b" });
  const face = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ map: tex(cv), toneMapped: false })); face.position.z = 0.004; g.add(face);
  const nd = new T.Group(); nd.position.z = 0.02; g.add(nd);
  const needle = X.box(0.026, r * 0.92, 0.012, "#dc2626"); needle.position.y = -r * 0.12; nd.add(needle);
  const hub = X.cyl(0.045, 0.045, 0.03, "#111827"); hub.rotation.x = Math.PI / 2; nd.add(hub);
  const cover = new T.Mesh(new T.CircleGeometry(r, 48), X.glass()); cover.position.z = 0.045; cover.renderOrder = 2; g.add(cover);
  return { g, set(v) { const f = clamp((v - lo) / (hi - lo), -0.03, 1.03); nd.rotation.z = -(-135 + 270 * f) * D2R; } };
}
// шилэн хийн тариур (босоо, хошуу доош; rot — хэвтээ байрлуулахад тоог эргүүлж бичнэ) → {g, set(V)}
function syringe(X, o) {
  const r = o.r || 0.3, len = o.len || 2.4, vmax = o.vmax || 60, g = new T.Group(), y0 = 0.06, yh = len - 0.12;
  const bar = X.cyl(r, r, len, X.glass(), { open: true, seg: 28 }); bar.renderOrder = 2; g.add(bar);
  g.add(X.cyl(r, r * 0.5, 0.06, X.glass(), { seg: 20 }));
  const tip = X.cyl(0.04, 0.06, 0.32, X.glass(), { seg: 10 }); tip.position.y = -0.3; g.add(tip);
  const fl = X.box(r * 3, 0.05, r * 1.2, X.glass()); fl.position.y = len - 0.05; g.add(fl);
  const [cv, c] = canvas(512, 1024), every = o.every || 10;
  for (let v = 0; v <= vmax + 1e-9; v += 1) {
    const y = 1018 - (v / vmax) * 1012, big = v % every === 0, md = v % 5 === 0;
    ln(c, 200, y, 200 + (big ? 70 : md ? 46 : 26), y, "#0f172a", big ? 4 : 2);
    if (big) { c.save(); c.translate(296, y); if (o.rot) c.rotate(-Math.PI / 2); txt(c, String(v), 0, 0, { f: F(42, 800), a: o.rot ? "center" : "left" }); c.restore(); }
  }
  const mk = new T.Mesh(new T.CylinderGeometry(r * 1.012, r * 1.012, yh, 32, 1, true), new T.MeshBasicMaterial({ map: tex(cv), transparent: true, depthWrite: false, toneMapped: false }));
  mk.position.y = y0 + yh / 2; mk.rotation.y = Math.PI; mk.renderOrder = 3; g.add(mk);
  const pl = new T.Group(); g.add(pl);
  const seal = X.cyl(r * 0.96, r * 0.96, 0.12, "#111827", { r: 0.6 }); seal.position.y = -0.06; pl.add(seal);
  const r1 = X.box(0.07, len + 0.25, r * 1.2, "#e5e7eb", { r: 0.4 }); r1.position.y = 0.06; pl.add(r1);
  const r2 = X.box(r * 1.2, len + 0.25, 0.07, "#e5e7eb", { r: 0.4 }); r2.position.y = 0.06; pl.add(r2);
  const pad = X.cyl(r * 1.1, r * 1.1, 0.06, "#e5e7eb", { r: 0.4 }); pad.position.y = len + 0.31; pl.add(pad);
  const gas = X.cyl(r * 0.95, r * 0.95, 1, own(X, o.gas || "#bae6fd", { op: 0.16 }), { seg: 20 }); gas.position.y = y0; g.add(gas);
  return { g, set(V) { const y = y0 + yh * (6 + clamp(V / vmax, 0, 1.02) * 1012) / 1024; pl.position.y = y; gas.scale.y = Math.max(0.001, y - y0 - 0.06); } };
}
// дэлгэц (хүрээтэй): {g, scr}; scr.set(мөрүүд | fn)
function panel(X, w, h, o = {}) {
  const g = new T.Group(), bz = X.rbox(w + 0.12, h + 0.12, 0.08, 0.03, o.bz || "#1f2937", { r: 0.5 }); bz.position.set(0, -0.06, -0.05); g.add(bz);
  const scr = X.screen(w, h, { px: o.px || 512, bg: o.bg || "#0b1220", fg: o.fg }); scr.mesh.position.y = h / 2; g.add(scr.mesh); return { g, scr };
}
const M = {};

/* ======================= gas — Бойль, Шарль, Гей-Люссак: гурван багаж, абсолют тэг ======================= */
M.gas = (X) => {
  const P = X.p, TR = 20, TRK = TR + K0, PA = 86.4, V0B = 30, VFC = 102, VS0 = 8, VFG = 250, VDG = 3;
  const NAME = { boyle: "Бойль", charles: "Шарль", gl: "Гей-Люссак" }, FOC = { boyle: -4.0, charles: 0.0, gl: 2.2 }, APPS = Object.keys(NAME);
  let seed = 1, Vd = 2, fr = 0.3, nrec = 0, Vb = V0B, TgB = TRK, Tb = TR, TgC = TR, TgG = TR, Vsr = VS0, ice = 0, D = { boyle: [], charles: [], gl: [] };
  const app = () => oneOf(P.app, APPS, "boyle");
  const pB = () => PA * (V0B + Vd) / TRK * TgB / (Vb + Vd);
  const VcTrue = () => (VFC + VS0) * (TgC + K0) / TRK - VFC;
  const pG = () => PA * (VFG + VDG) / TRK / (VFG / (TgG + K0) + VDG / TRK);
  const eqB = () => Math.abs(TgB - TRK) < 0.15 && Math.abs(Vb - +P.V) < 0.05;
  const eqC = () => Math.abs(TgC - Tb) < 0.3, eqG = () => Math.abs(TgG - Tb) < 0.3;
  const eqNow = () => (app() === "boyle" ? eqB() : app() === "charles" ? eqC() : eqG());
  const derive = () => { const r = rng(seed); Vd = 1.2 + 1.8 * r(); fr = 0.15 + 0.3 * r(); };
  const pts = (a) => (a === "boyle" ? D.boyle.map(([V, p]) => [rd(1000 / p, 4), V]) : D[a].map(([t, y]) => [t, y]));
  // D[a] = [[x, y, тэнцвэр 0/1, дарааллын №], …] — хүснэгтийг үүнээс дахин барьж болно (цэг устгахад)
  const rowOf = (a, q) => (a === "boyle" ? [NAME[a], TR, q[0], q[1], rd(q[1] * q[0] / TRK, 3)]
    : a === "charles" ? [NAME[a], q[0], q[1], PA, rd(PA * q[1] / (q[0] + K0), 3)] : [NAME[a], q[0], VFG, q[1], rd(q[1] * VFG / (q[0] + K0), 3)]);
  function rebuild() {
    X.clearRows();
    APPS.flatMap((a) => D[a].map((q) => [a, q])).sort((u, v) => u[1][3] - v[1][3]).forEach(([a, q]) => X.row(rowOf(a, q)));
  }
  const fitOf = (a) => {
    const q = pts(a); if (q.length < 2) return null;
    const f = X.linfit(q); return f && Number.isFinite(f.a) && Math.abs(f.a) > 1e-9 ? f : null;
  };
  // Нэгтгэсэн хууль pV = nRT → багаж доторх хийн хэмжээ n (ммоль) шулууны налалтаас (1 кПа·мл = 1 мЖ):
  // Бойль: k = p(V + V₀) = 1000·налалт = nRT; Шарль: dV/dT = nR/p; Гей-Люссак: dp/dT = nR/V
  const nOf = (a) => {
    const f = fitOf(a); if (!f) return NaN;
    return a === "boyle" ? 1000 * f.a / (RG * TRK) : a === "charles" ? f.a * PA / RG : f.a * VFG / RG;
  };
  const t0Of = (a) => { const f = fitOf(a); return f ? -f.b / f.a : NaN; };

  /* ---- 3D: Бойлийн штатив ---- */
  const BX = -4.3, BZ = 0.2;
  post(X, BX - 0.9, BZ - 0.5, 4.3); arm(X, [BX - 0.9, 2.55, BZ - 0.5], [BX, 2.55, BZ]); arm(X, [BX - 0.9, 1.55, BZ - 0.5], [BX, 1.55, BZ]);
  const sB = syringe(X, { r: 0.3, len: 2.4, vmax: 60, every: 10 }); X.add(sB.g, BX, 1.3, BZ);
  X.tag(sB.g, "Бойль: битүү хийн тариур 60 мл (1 мл хуваарь) — «Тариурын эзлэхүүн» гулсуураар бүлүүрийг хөдөлгөнө");
  const mB = X.device({ w: 1.7, h: 1.1, d: 1.2, color: "#e9edf3", screen: { w: 1.3, h: 0.5, y: 0.74, px: 320 }, label: "Манометр" });
  X.add(mB.g, BX + 1.45, 0, BZ + 1.75, -0.25); X.tag(mB.g, "Дижитал абсолют манометр 0–400 кПа (0.1 кПа)");
  X.add(X.tube([[BX, 1.0, BZ], [BX, 0.6, BZ + 0.25], [BX + 0.8, 0.75, BZ + 0.9], [BX + 1.3, 1.12, BZ + 1.2]], 0.035, "#475569", { r: 0.5 }));
  X.label("Бойль (T = const)", [BX, 4.35, BZ]);
  /* ---- усан ванн: Шарль + Гей-Люссак ---- */
  const TX = 1.0, TZ = -0.2, TW = 5.2, TH = 2.6, TD = 2.4, WL = 2.25;
  X.add(X.box(TW + 0.3, 0.1, TD + 0.3, "#334155", { r: 0.6 }), TX, 0, TZ);
  const tank = X.box(TW, TH, TD, X.glass()); tank.renderOrder = 2; X.add(tank, TX, 0.1, TZ);
  X.tag(tank, "Усан ванн (шилэн сав) — Шарль ба Гей-Люссакийн колбууд усанд живсэн, хутгууртай");
  const wm = own(X, "#5fb0e6", { op: 0.36 }), water = X.box(TW - 0.08, WL, TD - 0.08, wm); water.renderOrder = 1; X.add(water, TX, 0.12, TZ);
  const fC = X.vessel("rbf", { r: 0.5, h: 2.0, level: 0 }); X.add(fC.g, TX - 1.6, 0.12, TZ - 0.5);
  X.tag(fC.g, "Шарль: колбо 100 мл + хоолой 2 мл = 102.0 мл (сургалтын утга), усанд живсэн");
  const sC = syringe(X, { r: 0.24, len: 2.0, vmax: 50, every: 10, rot: true, gas: "#bbf7d0" }); sC.g.rotation.z = -Math.PI / 2; X.add(sC.g, TX - 1.7, 1.05, TZ + 0.72);
  X.tag(sC.g, "Шарль: хэвтээ шилэн хийн шприц 50 мл — даралт тогтмол (агаарын), эзлэхүүн температураар өөрчлөгдөнө");
  X.add(X.tube([[TX - 1.6, 2.08, TZ - 0.5], [TX - 1.62, 2.32, TZ - 0.3], [TX - 2.05, 1.7, TZ + 0.45], [TX - 2.0, 1.05, TZ + 0.72]], 0.03, "#64748b", { r: 0.5 }));
  const fG = X.vessel("rbf", { r: 0.72, h: 2.45, level: 0 }); X.add(fG.g, TX + 1.5, 0.12, TZ - 0.45);
  X.tag(fG.g, "Гей-Люссак: битүү колбо 250 мл (V = const)");
  post(X, TX + 1.5, TZ - 1.75, 4.1);
  const gG = gauge(X, 0.55, 0, 160, { step: 20, minor: 4, unit: "кПа", title: "абсолют" }); X.add(gG.g, TX + 1.5, 3.75, TZ - 1.5);
  X.tag(gG.g, "Бурдоны манометр 0–160 кПа (абсолют, 0.5 кПа хуваарь)");
  X.add(X.tube([[TX + 1.5, 2.55, TZ - 0.45], [TX + 1.5, 2.95, TZ - 0.7], [TX + 1.5, 3.15, TZ - 1.25], [TX + 1.5, 3.25, TZ - 1.5]], 0.03, "#64748b", { r: 0.5 }));
  const th = thermo(X, 3.4, -10, 110, { minor: 2, major: 10 }); X.add(th.g, TX + 2.3, 0.25, TZ + 0.75); X.tag(th.g, "Термометр −10…110 °C (ус)");
  const hmM = own(X, "#3f3f46", { e: "#ff4d1f", ei: 0, m: 0.6, r: 0.35 }), heat = X.cyl(0.1, 0.1, 1.8, hmM, { seg: 14 }); X.add(heat, TX + 2.25, 0.2, TZ - 0.85);
  X.tag(heat, "Дүрдэг халаагч (термостатаар удирдана)");
  X.add(X.cyl(0.03, 0.03, 2.9, "#cbd5e1", { m: 0.8 }), TX + 0.5, 0.35, TZ - 0.85);
  const blades = new T.Group(); blades.add(X.box(0.6, 0.04, 0.12, "#94a3b8", { m: 0.6 }), X.box(0.12, 0.04, 0.6, "#94a3b8", { m: 0.6 }));
  X.add(blades, TX + 0.5, 0.4, TZ - 0.85); X.tag(blades, "Хутгуур — усны температурыг жигд болгоно");
  X.add(X.rbox(0.5, 0.45, 0.5, 0.06, "#1f2937", { r: 0.5 }), TX + 0.5, 3.2, TZ - 0.85);
  const ths = X.device({ w: 1.8, h: 1.2, d: 1.3, color: "#e9edf3", screen: { w: 1.45, h: 0.6, y: 0.8, px: 320 }, label: "Термостат" });
  X.add(ths.g, TX + 4.0, 0, TZ + 0.9, -0.3); X.tag(ths.g, "Термостат: тохируулсан ба усны температур");
  X.wire([TX + 3.3, 0.9, TZ + 0.7], [TX + 2.25, 2.0, TZ - 0.85], "#1f2937", { sag: 0.4 });
  X.tag(X.add(X.cyl(0.55, 0.45, 0.8, "#e2e8f0", { r: 0.5 }), 5.9, 0, -2.3), "Мөстэй хувин — «Мөс нэмэх» товч", () => I.onAction("ice"));
  const iceM = own(X, "#f8fafc", { op: 0.85, r: 0.2 }), iceIM = imesh(X, new T.BoxGeometry(1, 1, 1), iceM, 8);
  for (let i = 0; i < 4; i++) put(iceIM, i, 5.75 + (i % 2) * 0.3, 0.78, -2.4 + (i >> 1) * 0.25, 0.2, 0.16, 0.2, i * 0.7);
  U(iceIM);
  X.label("Шарль (p = const)", [TX - 1.4, 3.0, TZ + 0.8]); X.label("Гей-Люссак (V = const)", [TX + 1.5, 4.6, TZ - 1.5]);

  /* ---- хэмжилт, график, дүгнэлт ---- */
  function chart() {
    const a = app(), Z = [{ x: -273.15, n: "−273.15 °C", c: "#dc2626" }];
    if (a === "boyle" && P.bv === "pv") X.chartCfg({ x: "V (тариурын хуваарь), мл", y: "p, кПа", type: "scatter", fit: false, xr: [0, 64], yr: [0, 270], lines: [],
      series: [{ n: "Бойль", c: "#2563eb" }, { n: "pV = const (1-р цэгээр)", c: "#94a3b8" }] });
    else if (a === "boyle") X.chartCfg({ x: "1000/p, кПа⁻¹", y: "V (тариурын хуваарь), мл", type: "scatter", fit: true, xr: [0, 26], yr: [-6, 64],
      lines: [{ y: 0, c: "#94a3b8" }], series: [{ n: "Бойль", c: "#2563eb" }] });
    else if (a === "charles") X.chartCfg({ x: "t, °C", y: "V (колбо + шприц), мл", type: "scatter", fit: true, xr: [-300, 100], yr: [0, 150], lines: Z,
      series: [{ n: "Шарль", c: "#16a34a" }] });
    else X.chartCfg({ x: "t, °C", y: "p, кПа", type: "scatter", fit: true, xr: [-300, 100], yr: [0, 125], lines: Z, series: [{ n: "Гей-Люссак", c: "#7c3aed" }] });
    plot();
  }
  function plot() {
    const a = app();
    if (a !== "boyle" || P.bv !== "pv") { X.plotSet(0, pts(a)); return; }
    X.plotSet(0, D.boyle.map(([V, p]) => [V, p])); const k = D.boyle.length ? D.boyle[0][0] * D.boyle[0][1] : 0, c = [];
    if (k > 0) for (let V = 12; V <= 62; V += 1) c.push([V, rd(k / V, 2)]); X.plotSet(1, c);
  }
  function del() {
    const a = app(), arr = D[a]; if (!arr.length) { X.note("Устгах цэг алга", true); return; }
    let j = 0; arr.forEach((q, i) => { if (q[3] > arr[j][3]) j = i; }); const q = arr.splice(j, 1)[0];
    rebuild(); plot(); X.note(`${NAME[a]}: сүүлийн цэгийг (${q[0]}; ${q[1]}) устгалаа`);
  }
  function rec() {
    const a = app(), arr = D[a];
    if (arr.length >= 25) { X.note("Энэ багажийн цуваа дүүрсэн (25 цэг) — «Эхнээс» дарж шинээр эхэлнэ", true); return; }
    const sq = nrec, r = subR(seed, nrec++); let ok;
    if (a === "boyle") { const p = Math.round((pB() + r.g() * 0.08) * 10) / 10, V = Math.round(Vb * 2) / 2; ok = eqB(); arr.push([V, p, ok ? 1 : 0, sq]); }
    else {
      const t = Math.round((Tb + r.g() * 0.04) * 10) / 10;
      if (a === "charles") { const V = Math.round((VFC + Vsr + r.g() * 0.08) * 5) / 5; ok = eqC(); arr.push([t, V, ok ? 1 : 0, sq]); }
      else { const p = Math.round((pG() + r.g() * 0.12) * 10) / 10; ok = eqG(); arr.push([t, p, ok ? 1 : 0, sq]); }
    }
    X.row(rowOf(a, arr[arr.length - 1])); plot(); X.step(a === "boyle" ? 0 : a === "charles" ? 2 : 3);
    if (!ok) X.note("Анхаар: хий тэнцвэрт хүрээгүй байхад бүртгэлээ — заалт тогтворжтол хүлээнэ үү", true);
  }
  function fit() {
    const a = app(), f = fitOf(a);
    if (!f) { X.note("Шулуун татахад дор хаяж 2 цэг хэрэгтэй", true); return; }
    if (a === "boyle") { X.note(`V = ${nf(f.a, 0)}·(1/p) − ${nf(-f.b, 2)} → тэвшний (хоолой, мэдрэгч) эзлэхүүн V₀ ≈ ${nf(-f.b, 2)} мл, R² = ${nf(f.r2, 4)}`); X.step(1); }
    else { X.note(`${NAME[a]}: ${a === "charles" ? "V" : "p"} = 0 болох цэг t₀ = ${nf(-f.b / f.a, 1)} °C (лавлах −273.15 °C), R² = ${nf(f.r2, 4)}`); X.step(4); }
  }
  function summary() {
    const fb = fitOf("boyle"), tc = t0Of("charles"), tg = t0Of("gl");
    const span = (a) => { const t = D[a].map((q) => q[0]); return t.length ? Math.max(...t) - Math.min(...t) : 0; };
    const all = [...D.boyle, ...D.charles, ...D.gl], eqOk = all.length >= 6 && all.every((q) => q[2]);
    const pv = D.boyle.map(([V, p]) => p * V), pvm = pv.length ? pv.reduce((s, v) => s + v, 0) / pv.length : NaN;
    const pvd = pv.length > 1 ? (Math.max(...pv) - Math.min(...pv)) / pvm * 100 : NaN;
    const okT = (t) => Number.isFinite(t) && Math.abs(t + 273.15) <= 12;
    const tAvg = Number.isFinite(tc) && Number.isFinite(tg) ? (tc + tg) / 2 : Number.isFinite(tc) ? tc : tg;
    const nTxt = (a) => { const n = nOf(a); return Number.isFinite(n) ? `${nf(n, 2)} ммоль` : "—"; };
    const G = grade("Хийн хуулиудын дүгнэлт", [
      [D.boyle.length >= 5, 15, `Бойль: ≥ 5 цэг (${D.boyle.length})`],
      [!!fb && fb.r2 >= 0.995 && Math.abs(-fb.b - Vd) <= 0.8, 15,
        `V–1/p шулуун: R² = ${fb ? nf(fb.r2, 4) : "—"}, тэвшний V₀ = ${fb ? nf(-fb.b, 2) : "—"} мл (жинхэнэ ${nf(Vd, 2)} мл)`],
      [D.charles.length >= 5 && span("charles") >= 40, 15, `Шарль: ≥ 5 цэг, ≥ 40 °C муж (${D.charles.length} цэг, ${nf(span("charles"), 0)} °C)`],
      [okT(tc), 15, `Шарлийн экстраполяц t₀ = ${nf(tc, 1)} °C (−273.15 ± 12)`],
      [D.gl.length >= 5 && span("gl") >= 40, 15, `Гей-Люссак: ≥ 5 цэг, ≥ 40 °C муж (${D.gl.length} цэг, ${nf(span("gl"), 0)} °C)`],
      [okT(tg), 15, `Гей-Люссакийн экстраполяц t₀ = ${nf(tg, 1)} °C (−273.15 ± 12)`],
      [eqOk, 10, "Бүх заалтыг хий тэнцвэржсэний дараа бүртгэсэн (≥ 6 цэг)"],
    ], `<p>pV-ийн хэлбэлзэл ${nf(pvd, 1)}% — тэвшний эзлэхүүнээс болж бага V-д pV буурна; засварласан p(V + V₀) тогтмол. ` +
      `Хоёр экстраполяцын дундаж t₀ = ${nf(tAvg, 1)} °C → абсолют тэг 0 К = −273.15 °C, ` +
      "T(К) = t(°C) + 273.15. Шарлийн шприцийн үрэлт, Гей-Люссакийн манометрийн хоолой ваннаас гадуур байгаа нь системийн алдаа өгнө.</p>" +
      `<p>Нэгтгэсэн хууль pV = nRT-ээр шулууны налалтаас хийн хэмжээ: Бойль ${nTxt("boyle")}, Шарль ${nTxt("charles")}, Гей-Люссак ${nTxt("gl")} ` +
      "(багаж бүрт өөр хэмжээний хий битүүмжлэгдсэн; 22.4 л/моль биш — 86.4 кПа, 20 °C-т 1 моль ≈ 28.2 л).</p>");
    X.result(G.html); X.step(5); return G.s;
  }

  /* ---- хөдөлгөөн ---- */
  const g6 = gate(6); let lastS = "", lastT = "", tintT = -99;
  function anim(dt) {
    sB.set(Vb); sC.set(Vsr); gG.set(pG()); th.set(Tb);
    hmM.emissiveIntensity = +P.tb > Tb + 0.4 ? 1.4 : 0.04; blades.rotation.y += dt * 9;
    for (let i = 4; i < 8; i++) { // ваннд хөвж буй мөс (хайлахын хэрээр жижгэрнэ)
      if (ice > 0) { const k = 0.08 + 0.16 * ice / 5; put(iceIM, i, TX - 0.6 + (i - 4) * 0.55, 0.12 + WL - 0.06, TZ + 0.1 + (i % 2) * 0.35, k, k * 0.8, k, i); }
      else hide(iceIM, i);
    }
    U(iceIM);
    if (Math.abs(Tb - tintT) > 1) { tintT = Tb; wm.color.copy(X.col(mix("#5fb0e6", "#f2a77a", clamp(Tb / 100, 0, 1) * 0.5))); }
    if (g6(dt)) {
      const s1 = `${nf(pB(), 1)} кПа`; if (s1 !== lastS) { lastS = s1; mB.scr.set([s1, "абсолют"]); }
      const s2 = `${nf(+P.tb, 1)}|${nf(Tb, 1)}`; if (s2 !== lastT) { lastT = s2; ths.scr.set([`Тохир. ${nf(+P.tb, 1)} °C`, `Ус ${nf(Tb, 1)} °C`]); }
    }
  }

  const I = {
    title: "Хийн төлөвийн хуулиуд: Бойль, Шарль, Гей-Люссак ба абсолют тэг",
    goal: "Гурван багажаар <b>Бойлийн</b> (тариур + манометр, T = const), <b>Шарлийн</b> (усан ванн дахь колбо + хийн шприц, p = const), " +
      "<b>Гей-Люссакийн</b> (битүү колбо + манометр, V = const) хуулийг хэмжиж p–V, V–t, p–t хамаарлыг байгуулах; тариурын тэвшний эзлэхүүнийг " +
      "V–1/p шулуунаас тодорхойлох; V–t ба p–t шулууныг экстраполяцлаж <b>абсолют тэг</b>-ийг олох.",
    kit: ["Битүү хийн тариур 60 мл (1 мл хуваарь), дижитал абсолют манометр 0–400 кПа",
      "Усан ванн (шилэн сав), дүрдэг халаагч, хутгуур, термостат",
      "Колбо 100 мл + холбох хоолой (нийт 102.0 мл) ба хэвтээ шилэн хийн шприц 50 мл",
      "Битүү колбо 250 мл, Бурдоны манометр 0–160 кПа",
      "Шилэн термометр −10…110 °C (0.1 °C-ээр уншина)", "Мөстэй хувин",
      "Өрөөний температур 20 °C, агаарын даралт 86.4 кПа (Улаанбаатар; сургалтын утга)"],
    theory: "<p><b>Бойлийн хууль</b> (T, n = const): pV = const. Тариур, хоолой, мэдрэгчийн доторх «тэвшний» эзлэхүүн V₀ хуваарьт харагдахгүй тул p(V + V₀) = k → " +
      "<b>V = k·(1/p) − V₀</b>: V–1/p шулууны огтлол −V₀.</p><p><b>Шарлийн хууль</b> (p, n = const): V = V₀(1 + t/273.15); <b>Гей-Люссакийн хууль</b> (V, n = const): " +
      "p = p₀(1 + t/273.15). Хоёр шулуун ч t₀ ≈ −273 °C-т тэглэнэ — энэ бол <b>абсолют тэг</b> 0 К; T(К) = t(°C) + 273.15, V/T = const, p/T = const.</p>" +
      "<p>Нэгтгэсэн хууль pV/T = nR (R = 8.314 Ж/(моль·К)). Хий усны температурт шууд хүрэхгүй (шил ба хийн дулаан солилцоо) — заалт тогтворжсоны дараа бүртгэнэ. " +
      "Колбоны эзлэхүүн, тэвшний эзлэхүүн (1.2–3 мл), шприцийн үрэлт — сургалтын утга.</p>",
    safety: "Хамгаалалтын нүдний шил зүүнэ. Халуун ус (≤ 90 °C) түлэх аюултай — колбыг хавчаараар барина, ваннд гараа дүрэхгүй. Битүү колбыг халаахдаа манометрийн " +
      "мужаас (160 кПа) хэтрүүлэхгүй, шилэн савыг цууралт, ан цавгүй эсэхийг урьдчилан шалгана. Тариурын бүлүүрийг хүчээр сугалахгүй. Дүрдэг халаагчийг усгүй асаахгүй, " +
      "цахилгааны утсыг устай хэсгээс хол байлгана.",
    steps: ["Бойль: бүлүүрийг 15–60 мл-ийн хооронд шилжүүлж, заалт тогтворжсоны дараа ≥ 5 цэг бүртгэ",
      "V–1/p графикаас шулууныг татаж («Экстраполяцлах») тэвшний эзлэхүүн V₀-г ол",
      "Шарль: ваннын температурыг 0–90 °C-т шаталж (мөс, халаагч) колбо + шприцийн нийт эзлэхүүнийг ≥ 5 удаа бүртгэ",
      "Гей-Люссак: мөн температуруудад битүү колбоны даралтыг ≥ 5 удаа бүртгэ",
      "V–t ба p–t шулууныг V, p = 0 хүртэл экстраполяцлаж абсолют тэгийг тодорхойл", "Дүгнэлт: −273.15 °C-тэй харьцуулж алдааны шалтгааныг тайлбарла"],
    params: [
      { k: "app", n: "Идэвхтэй багаж (бүртгэл, график)", v: "boyle",
        opts: [["boyle", "Бойль — тариур + манометр"], ["charles", "Шарль — колбо + шприц"], ["gl", "Гей-Люссак — битүү колбо"]] },
      { k: "V", n: "Тариурын эзлэхүүн (Бойль)", u: "мл", min: 12, max: 60, step: 1, v: 30 },
      { k: "tb", n: "Термостатын температур (ванн)", u: "°C", min: 0, max: 90, step: 1, v: 20 },
      { k: "bv", n: "Бойлийн график", opts: [["inv", "V – 1/p (шулуун, тэвшний эзлэхүүн)"], ["pv", "p – V (гипербол)"]], v: "inv" },
    ],
    actions: [{ k: "rec", n: "Заалт бүртгэх", icon: "rec", pri: true }, { k: "ice", n: "Мөс нэмэх", icon: "drop" }, { k: "fit", n: "Экстраполяцлах", icon: "zap" },
      { k: "del", n: "Сүүлийн цэгийг устгах", icon: "minus" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "1000/p, кПа⁻¹", y: "V, мл", type: "scatter", fit: true, series: [{ n: "Бойль" }] },
    cols: ["Багаж", "t, °C", "V, мл", "p, кПа", "pV/T, кПа·мл/К"],
    view: { pos: [0.3, 7.0, 15.6], target: [0.2, 1.9, 0] },
    reset() {
      seed = newSeed(); derive(); nrec = 0; Vb = +P.V; TgB = TRK; Tb = TgC = TgG = TR; Vsr = VS0; ice = 0; D = { boyle: [], charles: [], gl: [] };
      lastS = lastT = ""; tintT = -99; X.clearRows(); X.result(null); chart(); anim(0);
    },
    onParam(k) {
      if (k === "app") { chart(); X.look([FOC[app()], 1.9, 0]); }
      if (k === "bv") chart();
      if (k === "tb") X.step(app() === "gl" ? 3 : 2);
      if (k === "V" && app() !== "boyle") X.note("Тариурын эзлэхүүн зөвхөн Бойлийн багажид нөлөөлнө — «Идэвхтэй багаж»-аас Бойлийг сонгож бүртгэнэ үү");
    },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "ice") { ice = 5; X.setParam("tb", 1); X.note("Ваннд мөс хийлээ — ус 1 °C хүртэл хурдан хөрнө"); }
      else if (k === "fit") fit();
      else if (k === "del") del();
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      const dv = clamp(+P.V - Vb, -12 * dt, 12 * dt);
      if (dv) { const v1 = Vb + dv; TgB *= ((Vb + Vd) / (v1 + Vd)) ** 0.2; Vb = v1; } // хурдан шахалт — хэсэгчилсэн адиабат халалт
      TgB += (TRK - TgB) * ease(dt, 3);
      if (ice > 0) ice = Math.max(0, ice - dt);
      // ванн: халаагч ≤ 2.2 °C/с, мөстэй үед хурдан хөрнө, мөсгүй бол агаарт удаан хөрнө
      const up = +P.tb > Tb; let dT = (+P.tb - Tb) * ease(dt, ice > 0 ? 2 : up ? 7 : 10);
      if (up) dT = Math.min(dT, 2.2 * dt);
      Tb += dT;
      TgC += (Tb - TgC) * ease(dt, 2.5); TgG += (Tb - TgG) * ease(dt, 3.5);
      const vt = VcTrue(); if (vt - Vsr > fr) Vsr = vt - fr; else if (Vsr - vt > fr) Vsr = vt + fr; // бүлүүрийн хөдөлгөөнгүй үрэлт
      anim(dt);
    },
    read() {
      const a = app(), out = [["Багаж", NAME[a]]];
      if (a === "boyle") out.push(["Тариурын V", nf(Vb, 1), "мл"], ["Манометр p", nf(pB(), 1), "кПа"], ["p·V", nf(pB() * Vb, 0), "кПа·мл"]);
      else out.push(["Усны t", nf(Tb, 1), "°C"], a === "charles" ? ["Шприцийн заалт", nf(Vsr, 1), "мл"] : ["Манометр p", nf(pG(), 1), "кПа"],
        a === "charles" ? ["Нийт V (102.0 + шприц)", nf(VFC + Vsr, 1), "мл"] : ["p/T", nf(pG() / (Tb + K0), 4), "кПа/К"]);
      out.push(["Төлөв", eqNow() ? "тогтворжсон ✓" : "тэнцвэржиж байна…"]);
      const f = fitOf(a);
      out.push(a === "boyle" ? ["Тэвшний V₀ (шулуунаас)", f ? nf(-f.b, 2) : "—", f ? "мл" : ""] : ["Абсолют тэг (экстраполяц)", f ? nf(-f.b / f.a, 1) : "—", f ? "°C" : ""]);
      const n = nOf(a); out.push(["Хийн хэмжээ n = pV/RT (шулуунаас)", Number.isFinite(n) ? nf(n, 3) : "—", Number.isFinite(n) ? "ммоль" : ""]);
      out.push(["Цэг: Бойль / Шарль / Г-Л", `${D.boyle.length} / ${D.charles.length} / ${D.gl.length}`]);
      return out;
    },
    busy: () => Math.abs(Vb - +P.V) > 0.05 || Math.abs(Tb - +P.tb) > 0.3 || !eqNow() || ice > 0,
    snap: () => ({ seed, nrec, Vb: rd(Vb, 3), TgB: rd(TgB, 4), Tb: rd(Tb, 4), TgC: rd(TgC, 4), TgG: rd(TgG, 4), Vsr: rd(Vsr, 4), ice: rd(ice, 3), D }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0; derive(); nrec = Math.round(num(s.nrec, 0, 1e6, 0));
      Vb = num(s.Vb, 10, 62, Vb); TgB = num(s.TgB, 250, 360, TRK); Tb = num(s.Tb, -5, 100, TR); TgC = num(s.TgC, -5, 100, Tb); TgG = num(s.TgG, -5, 100, Tb);
      Vsr = num(s.Vsr, -2, 60, VS0); ice = num(s.ice, 0, 5, 0);
      const arr = (v, lo, hi) => (Array.isArray(v) ? v.slice(0, 25).filter((q) => Array.isArray(q) && q.length >= 3)
        .map((q) => [num(q[0], lo[0], hi[0], lo[0]), num(q[1], lo[1], hi[1], lo[1]), q[2] ? 1 : 0, Math.round(num(q[3], 0, 1e6, 0))]) : []);
      const d = s.D && typeof s.D === "object" ? s.D : {};
      D = { boyle: arr(d.boyle, [1, 1], [80, 1000]), charles: arr(d.charles, [-20, 1], [120, 300]), gl: arr(d.gl, [-20, 1], [120, 500]) };
      lastS = lastT = ""; chart(); anim(0);
    },
    dispose() {},
  };
  return I;
};

/* ======================= ideal — бөөмсийн загвар: pV = nRT, Максвелл–Больцман, ван дер Ваальс, Z ======================= */
M.ideal = (X) => {
  const P = X.p, LOW = isLow(), NMAX = LOW ? 150 : 340, W = 2.6, DD = 2.6, HMIN = 0.42, HMAX = 3.4, Y0 = 0.62, BX = -2.5, BZ = 0.1;
  const LV0 = -1, LV1 = 1.4, RB = 0.0831446, NB = 24;
  // [нэр, M г/моль, a л²·бар/моль², b л/моль, өнгө] — ван дер Ваальсын тогтмол (лавлах хүснэгт)
  const GAS = { he: ["Гели He", 4.0026, 0.0346, 0.0238, "#f9a8d4"], h2: ["Устөрөгч H₂", 2.016, 0.2476, 0.02661, "#e5e7eb"], n2: ["Азот N₂", 28.014, 1.370, 0.0387, "#60a5fa"],
    o2: ["Хүчилтөрөгч O₂", 31.998, 1.382, 0.03186, "#f87171"], ar: ["Аргон Ar", 39.948, 1.355, 0.0320, "#a78bfa"], ch4: ["Метан CH₄", 16.043, 2.303, 0.0431, "#4ade80"],
    co2: ["Нүүрстөрөгчийн давхар исэл CO₂", 44.009, 3.640, 0.04267, "#94a3b8"], nh3: ["Аммиак NH₃", 17.031, 4.225, 0.0371, "#fbbf24"] };
  const KEYS = Object.keys(GAS);
  const px = new Float32Array(NMAX), py = new Float32Array(NMAX), pz = new Float32Array(NMAX), vx = new Float32Array(NMAX), vy = new Float32Array(NMAX), vz = new Float32Array(NMAX);
  const hist = new Float64Array(NB), hb = new Float32Array(NB);
  let seed = 1, rs = rng(1), N = 12, H = HMAX, sig = 1, S = 0.005, rv = 0.05, meas = null, recs = [], last = null, mbT = [], hN = 0, hT = -3, hAcc = 0, hKey = "";
  let Jl = 0, tl = 0, pLive = NaN, Tkin = NaN;
  const gk = () => oneOf(P.gas, KEYS, "n2"), G = () => GAS[gk()], Mk = () => G()[1] / 1000, Tk = () => +P.T, nn = () => +P.n, sym = () => G()[0].split(" ").pop();
  const Vset = () => 10 ** +P.lv, Vmin = () => nn() * G()[3] * 1.35;
  const Veff = () => (P.real ? Math.max(Vset(), Vmin()) : Vset()), Vm = () => Veff() / nn();
  const pId = () => RB * Tk() / Vm();
  const pW = (vm, Tt = Tk()) => RB * Tt / (vm - G()[3]) - G()[2] / (vm * vm);
  const pMod = () => (P.real ? pW(Vm()) : pId()), Zof = (p) => p * Vm() / (RB * Tk());
  const unst = (vm = Vm()) => !!P.real && (2 * G()[2] / vm ** 3 > RB * Tk() / (vm - G()[3]) ** 2 || pW(vm) <= 0);
  const vrms = () => Math.sqrt(3 * RG * Tk() / Mk()), vp = () => Math.sqrt(2 * RG * Tk() / Mk()), vav = () => Math.sqrt(8 * RG * Tk() / (Math.PI * Mk()));
  const Hof = (V) => HMIN + (HMAX - HMIN) * clamp((Math.log10(V) - LV0) / (LV1 - LV0), 0, 1);
  const Nof = () => clamp(Math.round((LOW ? 38 : 85) * nn()), 12, NMAX);
  const pf = (p) => nf(p, Math.abs(p) < 10 ? 3 : Math.abs(p) < 100 ? 2 : 1);
  const inner = () => { const a = W - 2 * rv, b = DD - 2 * rv, c = Math.max(0.02, H - 2 * rv); return { V: a * b * c, A: 2 * (a * b + a * c + b * c) }; };
  // харагдах хурдны масштаб: v_rms(харагдах) = 3·(v_rms/517)^0.6 дм/с — хүнд/хүйтэн хий удаан, хөнгөн/халуун хурдан
  function setSig() { const vis = 3.0 * (vrms() / 517) ** 0.6; S = vis / vrms(); sig = vis / Math.sqrt(3); }
  function size() { const phi = P.real ? nn() * G()[3] / (4 * Veff()) : 0; rv = clamp(Math.cbrt(3 * phi * W * DD * H / (4 * Math.PI * N)), 0.045, 0.2); }
  function init() {
    rs = rng(seed); N = Nof(); H = Hof(Veff()); setSig(); size();
    for (let i = 0; i < NMAX; i++) {
      px[i] = rv + rs() * (W - 2 * rv); py[i] = rv + rs() * Math.max(0.02, H - 2 * rv); pz[i] = rv + rs() * (DD - 2 * rv);
      vx[i] = sig * rs.g(); vy[i] = sig * rs.g(); vz[i] = sig * rs.g();
    }
    meas = null; Jl = tl = 0; pLive = Tkin = NaN; resetHist();
  }
  const rescale = (k) => { for (let i = 0; i < NMAX; i++) { vx[i] *= k; vy[i] *= k; vz[i] *= k; } };
  function resetHist() { hist.fill(0); hN = 0; hT = -3; hKey = gk() + "|" + Tk(); }
  // нэг дэд алхам: хана (толин) + доод халаагч хана (дулааны: Рэлей/Гаусс) + хөдлөх бүлүүр; буцаах нь — хананд өгсөн импульс (m = 1)
  function step(h, up) {
    const xm = W - rv, zm = DD - rv, ym = Math.max(rv + 0.01, H - rv); let J = 0;
    for (let i = 0; i < N; i++) {
      let x = px[i] + vx[i] * h, y = py[i] + vy[i] * h, z = pz[i] + vz[i] * h;
      if (x < rv) { x = 2 * rv - x; vx[i] = -vx[i]; J += 2 * Math.abs(vx[i]); } else if (x > xm) { x = 2 * xm - x; vx[i] = -vx[i]; J += 2 * Math.abs(vx[i]); }
      if (z < rv) { z = 2 * rv - z; vz[i] = -vz[i]; J += 2 * Math.abs(vz[i]); } else if (z > zm) { z = 2 * zm - z; vz[i] = -vz[i]; J += 2 * Math.abs(vz[i]); }
      if (y < rv) { const vin = Math.abs(vy[i]), vo = sig * Math.sqrt(-2 * Math.log(rs() || 1e-9)); vy[i] = vo; vx[i] = sig * rs.g(); vz[i] = sig * rs.g(); J += vin + vo; y = 2 * rv - y; }
      else if (y > ym) { const v0 = vy[i]; if (v0 > up) { vy[i] = 2 * up - v0; J += v0 - vy[i]; } y = 2 * ym - y; }
      px[i] = clamp(x, rv, xm); py[i] = clamp(y, rv, ym); pz[i] = clamp(z, rv, zm);
    }
    return J;
  }
  // импульсийн хурдаас даралт: кинетик p = (nRT/V)·(хэмжсэн/онолын); бодит горимд ван дер Ваальсын засвар
  const pOf = (Jr) => { const q = inner(), ratio = Jr / q.A / (N * sig * sig / q.V), vm = Vm(); return P.real ? RB * Tk() / (vm - G()[3]) * ratio - G()[2] / (vm * vm) : RB * Tk() / vm * ratio; };

  /* ---- 3D ---- */
  X.add(X.rbox(3.4, 0.5, 3.4, 0.08, "#1f2937", { r: 0.5 }), BX, 0, BZ);
  const hm = own(X, "#475569", { e: "#1e3a8a", ei: 0.6, r: 0.4, m: 0.3 }), plate = X.box(W + 0.1, 0.12, DD + 0.1, hm); X.add(plate, BX, 0.5, BZ);
  X.tag(plate, "Халаагч хана (термостат T) — бөөмс энд мөргөлдөж T-д тохирох хурд авна");
  const box = X.box(W + 0.08, HMAX + 0.5, DD + 0.08, X.glass()); box.renderOrder = 2; X.add(box, BX, Y0, BZ); X.tag(box, "Битүү сав (бөөмсийн загвар)");
  const eg = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W + 0.08, HMAX + 0.5, DD + 0.08)), new T.LineBasicMaterial({ color: X.col("#64748b") }));
  eg.position.set(BX, Y0 + (HMAX + 0.5) / 2, BZ); X.g.add(eg);
  const pist = X.box(W, 0.16, DD, "#94a3b8", { m: 0.8, r: 0.3 }); X.g.add(pist); X.tag(pist, "Бүлүүр — эзлэхүүн V (гулсуур, логарифм шкал)");
  const rod = X.cyl(0.08, 0.08, 1, "#cbd5e1", { m: 0.9, r: 0.25 }); X.g.add(rod);
  const AY = Y0 + HMAX + 0.75; X.add(X.rbox(1.2, 0.7, 1.0, 0.06, "#1e293b", { r: 0.4 }), BX, AY, BZ);
  [-1, 1].forEach((s) => X.add(X.box(0.1, AY + 0.35, 0.1, "#475569", { m: 0.5 }), BX + s * 1.75, 0, BZ - 1.4));
  X.add(X.box(3.6, 0.1, 0.1, "#475569", { m: 0.5 }), BX, AY + 0.3, BZ - 1.4);
  const pm = new T.InstancedMesh(new T.SphereGeometry(1, LOW ? 8 : 12, LOW ? 6 : 8), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.35 }), NMAX);
  pm.instanceMatrix.setUsage(T.DynamicDrawUsage); pm.frustumCulled = false; X.g.add(pm); X.tag(pm, "Хийн бөөмс: өнгө — хурд (цэнхэр удаан → улаан хурдан)");
  const cSlow = X.col("#3b82f6"), cMid = X.col("#fde047"), cFast = X.col("#ef4444");
  for (let i = 0; i < NMAX; i++) pm.setColorAt(i, cSlow);
  { // эзлэхүүний логарифм шугам
    const [cv, c] = canvas(192, 1024); c.fillStyle = "rgba(248,250,252,0.92)"; c.fillRect(0, 0, 192, 1024);
    const yv = (V) => (1 - (Math.log10(V) - LV0) / (LV1 - LV0)) * 1000 + 12;
    for (const d of [0.1, 1, 10]) for (let k = 1; k <= 9; k++) { const V = d * k; if (V < 0.1 - 1e-9 || V > 20.5) continue; const big = k === 1 || k === 2 || k === 5;
      ln(c, 0, yv(V), big ? 60 : 30, yv(V), "#0f172a", big ? 4 : 2); if (big) txt(c, String(+V.toFixed(1)), 70, yv(V), { f: F(36, 800) }); }
    ln(c, 0, yv(25), 60, yv(25), "#0f172a", 4);
    // канвасын 12…1012 px = lg V-ийн муж → хавтгайн төв = мужийн дунд
    const hh = (HMAX - HMIN) * 1024 / 1000, rl = new T.Mesh(new T.PlaneGeometry(0.34, hh), new T.MeshBasicMaterial({ map: tex(cv), transparent: true, toneMapped: false }));
    rl.position.set(BX + W / 2 + 0.26, Y0 + (HMIN + HMAX) / 2, BZ + DD / 2 + 0.06); X.g.add(rl); X.tag(rl, "Эзлэхүүний шугам (логарифм шкал), л");
    X.label("V, л", [BX + W / 2 + 0.3, Y0 + HMAX + 0.3, BZ + DD / 2 + 0.06]);
  }
  const cylM = own(X, G()[4], { m: 0.5, r: 0.35 }); X.add(X.cyl(0.4, 0.4, 3.0, cylM, { seg: 24 }), BX - 3.0, 0, BZ - 1.5);
  X.add(X.cyl(0.12, 0.12, 0.3, "#374151", { m: 0.6 }), BX - 3.0, 3.0, BZ - 1.5);
  X.add(X.tube([[BX - 3.0, 3.25, BZ - 1.5], [BX - 2.6, 3.5, BZ - 1.4], [BX - 1.6, 1.4, BZ - 1.3], [BX - 1.3, 0.9, BZ - 1.1]], 0.035, "#475569"));
  const lblG = X.label(G()[0], [BX - 3.0, 3.7, BZ - 1.5]);
  const dm = X.device({ w: 1.9, h: 1.2, d: 1.2, color: "#e9edf3", screen: { w: 1.55, h: 0.62, y: 0.8, px: 360 }, label: "Даралт / T" });
  X.add(dm.g, BX - 3.1, 0, BZ + 1.3, 0.3); X.tag(dm.g, "Дижитал заалт: хананд өгсөн импульсийн 1 с дундаж даралт ба кинетик температур");
  const mon = X.monitor({ w: 4.4, h: 2.7 }); X.add(mon.g, 3.2, 0, -0.9, -0.28); X.tag(mon.mesh, "Өгөгдөл цуглуулагч: шууд заалт ба хурдны гистограмм");
  X.label("Бүлүүр", [BX + 1.6, Y0 + HMAX + 0.3, BZ + 1.2]);

  /* ---- хэмжилт ---- */
  function finish() {
    const p = pOf(meas.J / meas.t), Z = Zof(p); meas = null; X.act("meas", { n: "Хэмжих (4 с)" });
    last = { g: gk(), re: P.real ? 1 : 0, n: nn(), V: rd(Veff(), 4), T: Tk(), p: rd(p, 4), Z: rd(Z, 4) }; recs.push(last); if (recs.length > 40) recs.shift();
    X.row([sym(), P.real ? "бодит" : "идеал", nn(), rd(Veff(), 4), Tk(), rd(p, 4), rd(pId(), 4), rd(Z, 4)]);
    if (unst()) X.note("Энэ төлөв ван дер Ваальсын тогтворгүй (шингэрэх) мужид байна — бодит хий энд конденсацална", true);
    progress(); chart();
  }
  const groupHas = (kf, vf) => { const m = new Map(); for (const r of recs) { const k = kf(r), s = m.get(k) || new Set(); s.add(vf(r)); m.set(k, s); } return [...m.values()].some((s) => s.size >= 3); };
  const boyleOk = () => groupHas((r) => `${r.g}|${r.re}|${r.n}|${r.T}`, (r) => r.V), glOk = () => groupHas((r) => `${r.g}|${r.re}|${r.n}|${r.V}`, (r) => r.T);
  const avoOk = () => groupHas((r) => `${r.g}|${r.re}|${r.V}|${r.T}`, (r) => r.n);
  const idl = () => recs.filter((r) => !r.re), idlDev = () => { const a = idl(); return a.length ? a.reduce((s, r) => s + Math.abs(r.Z - 1), 0) / a.length : NaN; };
  const realDev = () => recs.some((r) => r.re && Math.abs(r.Z - 1) >= 0.1), hiGases = () => new Set(recs.filter((r) => r.re && r.p >= 50).map((r) => r.g)).size;
  function progress() {
    if (boyleOk()) X.step(0); if (glOk()) X.step(1); if (avoOk()) X.step(2); if (mbT.length >= 2) X.step(3); if (hiGases() >= 2) X.step(4);
  }
  function summary() {
    const a = idl(), dv = idlDev();
    const G2 = grade("Идеал ба бодит хийн дүгнэлт", [
      [boyleOk(), 15, "Бойль: n, T тогтмол үед ≥ 3 өөр V-д хэмжсэн (pV = const)"],
      [glOk(), 15, "Гей-Люссак: n, V тогтмол үед ≥ 3 өөр T-д хэмжсэн (p ∝ T)"],
      [avoOk(), 15, "Авогадро: V, T тогтмол үед ≥ 3 өөр n-д хэмжсэн (p ∝ n)"],
      [a.length >= 3 && dv <= 0.06, 15, `Идеал горимын хэмжилт pV = nRT-тэй тохирсон: дундаж |Z − 1| = ${nf(dv * 100, 1)}% (≤ 6%, ${a.length} хэмжилт)`],
      [realDev(), 15, "Бодит хийн гажилтыг илрүүлсэн (|Z − 1| ≥ 0.10)"],
      [hiGases() >= 2, 10, `≥ 50 бар даралтад хоёр хийг харьцуулсан (${hiGases()} хий)`],
      [mbT.length >= 2, 15, `Хурдны тархалтыг ≥ 2 температурт Максвелл–Больцмантай харьцуулсан (${mbT.map((t) => t + " К").join(", ") || "—"})`],
    ], `<p>Бойлийн температур T<sub>B</sub> = a/(Rb): ${KEYS.map((k) => `${GAS[k][0].split(" ").pop()} ${nf(GAS[k][2] / (RB * GAS[k][3]), 0)} К`).join(", ")}. ` +
      "T &lt; T<sub>B</sub> үед дунд даралтад таталт давамгайлж Z &lt; 1, их даралтад молекулын өөрийн эзлэхүүн (b) давамгайлж Z &gt; 1; He, H₂ өрөөний температурт аль хэдийн Z &gt; 1.</p>");
    X.result(G2.html); X.step(5); return G2.s;
  }
  function chart() {
    if (P.cv === "mb") {
      X.chartCfg({ x: "v, м/с", y: "f(v), 10⁻³ с/м", type: "scatter", fit: false, xr: [0, Math.ceil(vp() * 3.2 / 100) * 100], yr: null,
        lines: [{ x: Math.round(vp()), n: "v_p", c: "#64748b" }, { x: Math.round(vrms()), n: "v_rms", c: "#94a3b8" }], series: [{ n: "Бөөмс (гистограмм)", c: "#e11d48" }, { n: "Максвелл–Больцман", c: "#2563eb" }] });
      const Mm = Mk(), a = Mm / (2 * RG * Tk()), A = 4 * Math.PI * (a / Math.PI) ** 1.5, vmx = vp() * 3.2, c = [];
      for (let k = 0; k <= 64; k++) { const v = vmx * k / 64; c.push([Math.round(v), rd(A * v * v * Math.exp(-a * v * v) * 1000, 5)]); }
      X.plotSet(1, c); histPlot(); return;
    }
    X.chartCfg({ x: "p, бар", y: "Z = pV/(nRT)", type: "scatter", fit: false, xr: null, yr: null, lines: [{ y: 1, n: "идеал хий Z = 1", c: "#16a34a" }],
      series: [{ n: "Хэмжилт (бодит)", c: "#e11d48" }, { n: `ван дер Ваальс ${sym()}, ${Tk()} К`, c: "#2563eb" }, { n: "Хэмжилт (идеал)", c: "#f59e0b" }] });
    const mine = recs.filter((r) => r.g === gk()), meas1 = mine.filter((r) => r.re && Math.abs(r.T - Tk()) < 3);
    const pmax = Math.max(150, ...meas1.map((r) => r.p * 1.25), P.real ? pW(Vm()) * 1.25 : 0), b = G()[3], cur = [];
    for (let k = 0; k < 90; k++) { const vm = b * 1.35 * 600 ** (k / 89), p = pW(vm); if (p > 0 && p <= pmax && !unst(vm)) cur.push([rd(p, 3), rd(p * vm / (RB * Tk()), 4)]); }
    X.plotSet(1, cur.reverse()); X.plotSet(0, meas1.map((r) => [r.p, r.Z])); X.plotSet(2, mine.filter((r) => !r.re).map((r) => [r.p, r.Z]));
  }
  function histPlot() {
    if (P.cv !== "mb" || hN <= 0) return;
    const dv = vp() * 3.2 / NB, out = []; for (let b = 0; b < NB; b++) out.push([Math.round((b + 0.5) * dv), rd(hist[b] / (hN * dv) * 1000, 5)]);
    X.plotSet(0, out);
  }

  /* ---- дэлгэц ---- */
  const g4 = gate(4), g2 = gate(2); let lastD = "";
  function screen() {
    const c = mon.ctx, Wc = mon.W, Hc = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wc, Hc);
    txt(c, `${G()[0]} · ${P.real ? "бодит хий (ван дер Ваальс)" : "идеал хий"}`, 28, 42, { f: F(32, 800), c: "#93c5fd" });
    const kv = (a, b, y, col) => { txt(c, a, 28, y, { f: F(26, 700), c: "#cbd5e1" }); txt(c, b, 590, y, { f: F(28, 800), c: col || "#f8fafc", a: "right" }); };
    kv("p — хананы импульс (1 с)", Number.isFinite(pLive) ? pf(pLive) + " бар" : "—", 105); kv("p = nRT/V", pf(pId()) + " бар", 150);
    kv("T_кин (бөөмсөөс)", Number.isFinite(Tkin) ? nf(Tkin, 0) + " К" : "—", 195, Number.isFinite(Tkin) && Math.abs(Tkin - Tk()) / Tk() > 0.08 ? "#fbbf24" : "#4ade80");
    kv("Бөөмс (загвар) · n", `${N} · ${nf(nn(), 1)} моль`, 240); kv("V · T", `${nf(Veff(), 3)} л · ${Tk()} К`, 285);
    kv("Хэмжилт", meas ? `${nf(meas.t, 1)} / 4.0 с` : "бэлэн", 330, meas ? "#fbbf24" : "#4ade80");
    if (meas) { c.fillStyle = "#1e293b"; c.fillRect(28, 352, 562, 12); c.fillStyle = "#fbbf24"; c.fillRect(28, 352, 562 * clamp(meas.t / 4, 0, 1), 12); }
    if (Number.isFinite(pLive) && pId() > 0) kv("Z (шууд)", nf(Zof(pLive), 3), 395);
    const x0 = 640, y0 = 80, w = 350, h = 330, vmx = vp() * 3.2, dv = vmx / NB; hb.fill(0);
    for (let i = 0; i < N; i++) { const b = Math.floor(Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]) / S / dv); if (b < NB) hb[b]++; }
    const a = Mk() / (2 * RG * Tk()), A = 4 * Math.PI * (a / Math.PI) ** 1.5, fmax = A * vp() * vp() * Math.exp(-1) * 1.25;
    c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(x0, y0, w, h);
    for (let b = 0; b < NB; b++) { const f = hb[b] / Math.max(1, N) / dv, bh = clamp(f / fmax, 0, 1) * h; c.fillStyle = "#f43f5e"; c.fillRect(x0 + b * w / NB + 1, y0 + h - bh, w / NB - 2, bh); }
    c.strokeStyle = "#60a5fa"; c.lineWidth = 3; c.beginPath();
    for (let k = 0; k <= 60; k++) { const v = vmx * k / 60, f = A * v * v * Math.exp(-a * v * v), X1 = x0 + w * k / 60, Y1 = y0 + h - clamp(f / fmax, 0, 1) * h; k ? c.lineTo(X1, Y1) : c.moveTo(X1, Y1); }
    c.stroke(); txt(c, "Хурдны тархалт (шууд)", x0, 52, { f: F(24, 800), c: "#e2e8f0" }); txt(c, `0 … ${Math.round(vmx)} м/с`, x0 + w, y0 + h + 26, { f: F(20, 700), c: "#94a3b8", a: "right" });
    txt(c, "— Максвелл–Больцман", x0, y0 + h + 26, { f: F(20, 700), c: "#60a5fa" });
    if (unst()) txt(c, "⚠ ван дер Ваальсын тогтворгүй муж (шингэрэлт)", 28, 590, { f: F(26, 800), c: "#fbbf24" });
    else if (P.real && Veff() > Vset() + 1e-9) txt(c, "Бүлүүр тулсан: V ≥ 1.35·n·b (молекулын өөрийн эзлэхүүн)", 28, 590, { f: F(24, 800), c: "#fbbf24" });
    mon.refresh();
    const s = `${Number.isFinite(pLive) ? pf(pLive) : "—"}|${Number.isFinite(Tkin) ? nf(Tkin, 0) : "—"}`;
    if (s !== lastD) { lastD = s; dm.scr.set([`p ${Number.isFinite(pLive) ? pf(pLive) : "—"} бар`, `T ${Number.isFinite(Tkin) ? nf(Tkin, 0) : "—"} К`]); }
  }
  function paintHeat() { hm.emissive.copy(X.col(mix("#1e3a8a", "#ff4d1f", (Tk() - 150) / 850))); hm.emissiveIntensity = 0.5 + 0.9 * (Tk() - 150) / 850; }

  const I = {
    title: "Идеал хийн бөөмсийн загвар: pV = nRT, хурдны тархалт, бодит хий (ван дер Ваальс), Z",
    goal: "Бүлүүртэй сав дахь хийн <b>бөөмсийн хөдөлгөөний загвараар</b> даралтыг хананд өгөх импульсээр хэмжиж, эзлэхүүн, температур, бөөмсийн тоог өөрчлөн " +
      "<b>pV = nRT</b>-г шалгах (Бойль, Гей-Люссак, Авогадро); бөөмсийн <b>хурдны тархалтыг</b> Максвелл–Больцмантай харьцуулах; өндөр даралтад бодит хийн " +
      "гажилтыг <b>ван дер Ваальсын</b> тэгшитгэлээр тайлбарлаж, <b>шахагдах коэффициент Z</b>-ийг 8 хийд харьцуулах.",
    kit: ["Бүлүүртэй битүү сав 0.1–25 л (бүлүүрийн хөтлүүр, логарифм шкал)", "Халаагч хана — термостат 150–1000 К", "Хийн баллон, редуктор: He, H₂, N₂, O₂, Ar, CH₄, CO₂, NH₃",
      "Даралт ба кинетик температурын дижитал заалт", "Өгөгдөл цуглуулагч: хурдны гистограмм", "Ван дер Ваальсын a, b — лавлах хүснэгт; бөөмсийн тоо ба хурдны харагдах масштаб — загварын (сургалтын)"],
    theory: "<p><b>Идеал хий</b>: pV = nRT, R = 0.08314 л·бар/(моль·К). Молекул-кинетикийн онол: p = ⅓·(N/V)·m⟨v²⟩ — даралт нь бөөмс хананд мөргөлдөхөд өгөх " +
      "импульсийн дундаж; ½m⟨v²⟩ = (3/2)kT. Загварт хананы импульсийг 4 секунд хуримтлуулж p-г олно (бөөмсийн тоо цөөн тул ±3–5% статистик хэлбэлзэлтэй).</p>" +
      "<p><b>Максвелл–Больцман</b>: f(v) = 4π(M/2πRT)<sup>3/2</sup>·v²·e<sup>−Mv²/2RT</sup>; v<sub>p</sub> = √(2RT/M), v̄ = √(8RT/πM), v<sub>rms</sub> = √(3RT/M). " +
      "Халаагч хана бөөмсөд T-д тохирох хурд өгнө — T өөрчилсний дараа тархалт хэдэн секундэд тогтворжино.</p>" +
      "<p><b>Ван дер Ваальс</b>: (p + a·n²/V²)(V − n·b) = nRT. b — молекулын өөрийн эзлэхүүн (түлхэлт → Z &gt; 1; загварт бөөмсийн хэмжээ n·b/V-тай өснө), " +
      "a — молекул хоорондын таталт (хананд өгөх цохилт сулрах → Z &lt; 1). <b>Z = pV/(nRT)</b>; идеал хийд Z = 1. T &lt; T<sub>c</sub> үед тэгшитгэл тогтворгүй муж " +
      "(dp/dV &gt; 0) өгдөг — бодит хий тэнд шингэрнэ (энэ загварт тусгаагүй).</p>",
    safety: "Шахсан хийн баллоныг босоо бэхэлж, редуктороор даралтыг бууруулж ашиглана; өндөр даралтын сав зөвшөөрөгдсөн мужид, хамгаалах хавхлагатай байна. " +
      "Устөрөгч, метан шатамхай (оч, дөлөөс хол), аммиак хортой ба идэмхий, CO₂ ба азот хаалттай өрөөнд хүчилтөрөгчийг шахаж амьсгал боогдуулна — агааржуулалттай " +
      "өрөө, хийн мэдрэгчтэй ажиллана. Битүү савыг халаахад даралт өснө (Гей-Люссак) — даралтыг байнга хянана.",
    steps: ["n, T тогтмол: бүлүүрийг ≥ 3 байрлалд шилжүүлж «Хэмжих» — pV тогтмол эсэх (Бойль)", "n, V тогтмол: температурыг ≥ 3 утгад өөрчилж хэмж (p ∝ T)",
      "V, T тогтмол: бөөмсийн тоог (n) ≥ 3 утгад өөрчилж хэмж (p ∝ n, Авогадро)", "«Хурдны тархалт» графикаар 2 өөр температурт гистограммыг Максвелл–Больцмантай харьцуул",
      "«Бодит хий» горимд ≥ 50 бар даралтад хоёр хийн Z-ийг хэмжиж Z–p графикт харьцуул", "Дүгнэлт: идеал хийн хязгаар, a ба b-ийн нөлөө"],
    params: [
      { k: "gas", n: "Хий", opts: KEYS.map((k) => [k, GAS[k][0]]), v: "n2" },
      { k: "real", n: "Бодит хий (ван дер Ваальсын засвар)", bool: true, v: false },
      { k: "lv", n: "Эзлэхүүн V", u: "л", min: LV0, max: LV1, step: 0.01, v: 1.39, fmt: (v) => nf(10 ** v, 10 ** v < 1 ? 3 : 2) },
      { k: "T", n: "Температур T", u: "К", min: 150, max: 1000, step: 5, v: 300 },
      { k: "n", n: "Хийн хэмжээ n", u: "моль", min: 0.2, max: 4, step: 0.1, v: 1 },
      { k: "cv", n: "График", opts: [["zp", "Z – p (шахагдах коэффициент)"], ["mb", "Хурдны тархалт ↔ Максвелл–Больцман"]], v: "zp" },
    ],
    actions: [{ k: "meas", n: "Хэмжих (4 с)", icon: "timer", pri: true }, { k: "hi", n: "Өндөр даралт (0.15 л)", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "p, бар", y: "Z = pV/(nRT)", type: "scatter", series: [{ n: "Хэмжилт (бодит)" }, { n: "ван дер Ваальс" }, { n: "Хэмжилт (идеал)" }] },
    cols: ["Хий", "Горим", "n, моль", "V, л", "T, К", "p (хэмжсэн), бар", "nRT/V, бар", "Z"],
    view: { pos: [-0.5, 6.0, 14.4], target: [-0.5, 2.1, 0] },
    reset() { seed = newSeed(); recs = []; last = null; mbT = []; init(); paintHeat(); cylM.color.copy(X.col(G()[4])); lblG.set(G()[0]); X.clearRows(); X.result(null); chart(); lastD = ""; },
    onParam(k) {
      if (k === "gas") { const s0 = S; setSig(); rescale(S / s0); cylM.color.copy(X.col(G()[4])); lblG.set(G()[0]); resetHist(); }
      if (k === "T") { const s0 = S; setSig(); rescale(S / s0); paintHeat(); resetHist(); }
      if (k === "n") { const n0 = N; N = Nof(); for (let i = n0; i < N; i++) { vx[i] = sig * rs.g(); vy[i] = sig * rs.g(); vz[i] = sig * rs.g(); py[i] = rv + rs() * Math.max(0.02, H - 2 * rv); } }
      if (k !== "cv") { meas && (meas.t = meas.J = 0); Jl = tl = 0; }
      chart();
    },
    onAction(k) {
      if (k === "meas") { if (!meas) { meas = { t: 0, J: 0 }; X.act("meas", { n: "Хэмжиж байна…" }); } }
      else if (k === "hi") { X.setParam("lv", -0.82); X.setParam("real", true); I.onParam("lv"); X.note("V = 0.15 л, бодит хийн горим — бүлүүр тогтсоны дараа «Хэмжих» дарж Z-ийг ол"); }
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      const Ht = Hof(Veff()), dh = clamp(Ht - H, -1.6 * dt, 1.6 * dt), up = dt > 0 ? dh / dt : 0, moving = Math.abs(Ht - H) > 1e-4;
      H += dh; size();
      let J = 0; const ns = clamp(Math.ceil(sig * 4 * dt / 0.12), 1, 6), h = dt / ns; for (let k = 0; k < ns; k++) J += step(h, up);
      if (dt > 0) { Jl += J; tl += dt; if (tl >= 1) { pLive = moving ? NaN : pOf(Jl / tl); Jl = 0; tl = 0;
        let s2 = 0; for (let i = 0; i < N; i++) s2 += vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]; Tkin = Tk() * (s2 / N) / (3 * sig * sig); } }
      if (meas) { if (moving) { meas.t = 0; meas.J = 0; } else { meas.t += dt; meas.J += J; if (meas.t >= 4) finish(); } }
      hAcc += dt;
      if (hAcc >= 0.1) {
        hAcc = 0; if (gk() + "|" + Tk() !== hKey) resetHist(); hT += 0.1;
        if (hT >= 0) { const dv = vp() * 3.2 / NB; for (let i = 0; i < N; i++) { const b = Math.floor(Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]) / S / dv); if (b < NB) hist[b]++; } hN += N; }
        if (hT >= 2.5 && !mbT.includes(Tk()) && mbT.length < 12) { mbT.push(Tk()); progress(); }
      }
      if (g2(dt)) histPlot();
      const ox = BX - W / 2, oz = BZ - DD / 2, k3 = sig * Math.sqrt(3);
      for (let i = 0; i < NMAX; i++) {
        if (i >= N) { hide(pm, i); continue; }
        put(pm, i, ox + px[i], Y0 + py[i], oz + pz[i], rv);
        const u = clamp(Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i]) / k3 / 2, 0, 1);
        if (u < 0.5) _c.copy(cSlow).lerp(cMid, u * 2); else _c.copy(cMid).lerp(cFast, u * 2 - 1); pm.setColorAt(i, _c);
      }
      U(pm);
      pist.position.set(BX, Y0 + H, BZ); rod.position.set(BX, Y0 + H + 0.16, BZ); rod.scale.y = Math.max(0.01, AY - (Y0 + H + 0.16));
      if (g4(dt)) screen();
    },
    read() {
      const st = unst(), pm1 = pMod();
      return [["Хий", G()[0]], ["p = nRT/V (идеал)", pf(pId()), "бар"], [P.real ? "p (ван дер Ваальс)" : "p (загвар)", st ? "тогтворгүй муж" : pf(pm1), st ? "" : "бар"],
        ["Z = pV/(nRT)", st ? "—" : nf(Zof(pm1), 3)], ["V (бүлүүр)", nf(Veff(), Veff() < 1 ? 3 : 2), "л"],
        ["v_p / v̄ / v_rms", `${nf(vp(), 0)} / ${nf(vav(), 0)} / ${nf(vrms(), 0)}`, "м/с"],
        ["Сүүлийн хэмжилт", last ? `p = ${pf(last.p)} бар, Z = ${nf(last.Z, 3)}` : "—"]];
    },
    busy: () => !!meas || Math.abs(Hof(Veff()) - H) > 1e-4,
    snap: () => ({ seed, recs, mbT, m: meas ? 1 : 0 }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = num(s.seed, 1, 4294967295, seed) >>> 0; if (sd !== seed) { seed = sd; init(); }
      recs = (Array.isArray(s.recs) ? s.recs.slice(-40) : []).filter((r) => r && typeof r === "object").map((r) => ({ g: oneOf(r.g, KEYS, "n2"), re: r.re ? 1 : 0,
        n: num(r.n, 0.2, 4, 1), V: num(r.V, 0.001, 30, 1), T: num(r.T, 150, 1000, 300), p: num(r.p, -1e4, 1e5, 0), Z: num(r.Z, -50, 50, 1) }));
      last = recs.length ? recs[recs.length - 1] : null;
      mbT = (Array.isArray(s.mbT) ? s.mbT.slice(0, 12) : []).map((t) => num(t, 150, 1000, 300));
      if (s.m && !meas) { meas = { t: 0, J: 0 }; X.act("meas", { n: "Хэмжиж байна…" }); }
      paintHeat(); cylM.color.copy(X.col(G()[4])); lblG.set(G()[0]); chart(); lastD = "";
    },
    dispose() {},
  };
  return I;
};

/* ======================= coll — Бекманы криоскоп ба Коттреллийн эбулиоскоп: ΔT = i·K·b ======================= */
// Бекманы термометр: доод урт бөмбөлөг, дээд нөөц сав; шкал 0..6 °C (0.01) нь y ∈ [0.5h, 0.9h] → {g, set(R)}
function beck(X, h) {
  const g = new T.Group(), ys0 = h * 0.5, ys1 = h * 0.9;
  const tube = X.cyl(0.05, 0.05, h, X.glass(), { seg: 12 }); tube.renderOrder = 2; g.add(tube);
  g.add(X.cyl(0.075, 0.075, 0.5, "#cbd5e1", { m: 0.9, r: 0.2, seg: 14 }));
  const res = X.cyl(0.11, 0.11, 0.34, X.glass(), { seg: 14 }); res.position.y = h - 0.05; res.renderOrder = 2; g.add(res);
  const hgR = X.cyl(0.1, 0.1, 0.1, "#cbd5e1", { m: 0.9, r: 0.2, seg: 14 }); hgR.position.y = h - 0.04; g.add(hgR);
  const col = X.cyl(0.016, 0.016, 1, "#d1d5db", { m: 0.9, r: 0.2, seg: 8 }); col.position.y = 0.5; g.add(col);
  const [cv, c] = canvas(160, 1024); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 160, 1024);
  for (let k = 0; k <= 60; k++) {
    const y = 1012 - k / 60 * 1000, big = k % 10 === 0, md = k % 5 === 0;
    ln(c, 4, y, big ? 64 : md ? 44 : 26, y, "#0f172a", big ? 4 : 2);
    if (big) txt(c, String(k / 10), 76, y, { f: F(40, 800) });
  }
  const card = new T.Mesh(new T.PlaneGeometry(0.24, (ys1 - ys0) * 1024 / 1000), new T.MeshBasicMaterial({ map: tex(cv), toneMapped: false }));
  card.position.set(0.16, (ys0 + ys1) / 2, -0.01); g.add(card);
  return { g, set(R) { col.scale.y = clamp(ys0 + (ys1 - ys0) * clamp(R, -0.3, 6.3) / 6 - 0.5, 0.02, h - 0.5); } };
}
M.coll = (X) => {
  const P = X.p, LOW = isLow(), KF = 1.86, WS = 25.0, CPL = 4.18 / 333.6, TBATH = -8, CX = -3.3, CZ = 0.3, EX = 2.5, EZ = 0.3;
  const SOL = { glu: ["Глюкоз C₆H₁₂O₆", 180.16, "Глюкоз"], suc: ["Сахароз C₁₂H₂₂O₁₁", 342.30, "Сахароз"], urea: ["Мочевин CO(NH₂)₂", 60.06, "Мочевин"],
    nacl: ["Натрийн хлорид NaCl", 58.44, "NaCl"], cacl: ["Кальцийн хлорид CaCl₂", 110.98, "CaCl₂"], mgso: ["Магнийн сульфат MgSO₄", 120.37, "MgSO₄"],
    hac: ["Цууны хүчил CH₃COOH", 60.05, "CH₃COOH"], unk: ["Үл мэдэгдэх бодис X", 0, "X"] };
  const SK = Object.keys(SOL), ELEC = ["nacl", "cacl", "mgso", "hac"], NU = { nacl: 2, cacl: 3, mgso: 2, hac: 2 };
  const IPAR = { nacl: [1.95, 0.25], cacl: [2.85, 0.7], mgso: [1.7, 1.2] }; // i(b) = i₀ − s·√b — сургалтын ойролцоо утга
  const UNK = [["Глицерин C₃H₈O₃", 92.09], ["Этиленгликоль C₂H₆O₂", 62.07], ["Глюкоз C₆H₁₂O₆", 180.16], ["Сахароз C₁₂H₂₂O₁₁", 342.30], ["Мочевин CO(NH₂)₂", 60.06], ["Маннит C₆H₁₄O₆", 182.17]];
  const LOC = { ub: ["Улаанбаатар (≈1350 м, 86.1 кПа)", 86.1], sea: ["Далайн түвшин (101.3 кПа)", 101.325] }, LK = Object.keys(LOC);
  const PHN = { idle: "бэлэн", cool: "хөрч байна (хэт хөргөлт)", frz: "талстжиж байна — тавцан", heat: "халж байна", boil: "буцалж байна — тавцан", done: "дууссан" };
  const PHS = Object.keys(PHN), RUN = ["cool", "frz", "heat", "boil"];
  const tbW = (p) => 1730.63 / (8.07131 - Math.log10(p / MMHG)) - 233.426;            // усны буцлах цэг (Антуан), °C
  const KbAt = (TK) => RG * TK * TK * 0.018015 / (40650 * ((647.1 - TK) / (647.1 - 373.15)) ** 0.38); // K_б = RT²M/ΔH (Ватсон)
  let seed = 1, offF = 4.5, offB = 1.5, ui = 0, comp = { s: "", g: 0 }, ph = "idle", t = 0, Tt = 1.6, f = 0, sc = 0.6, maxR = NaN, si = 0, plotA = 0, nucl = false;
  let R0 = { frz: NaN, boil: NaN }, recs = [], sh = 0, shMax = 2, bumps = 0, stirAll = true, chipAll = true, runs = { frz: 0, boil: 0 }, wShow = 0, plotAcc = 0;
  const frz = () => P.meth !== "boil", meth = () => (frz() ? "frz" : "boil");
  const Msol = (k = comp.s) => (k === "unk" ? UNK[ui][1] : SOL[k] ? SOL[k][1] : 0);
  const bOf = () => (comp.s && comp.g > 0 ? comp.g / Msol() / (WS / 1000) : 0);
  const iOf = (k, b) => {
    if (!k || b <= 0) return 1;
    if (k === "hac") { const Ka = 1.75e-5; return 1 + (-Ka + Math.sqrt(Ka * Ka + 4 * Ka * b)) / (2 * b); } // сул хүчил: i = 1 + α
    const q = IPAR[k]; return q ? Math.max(1, q[0] - q[1] * Math.sqrt(b)) : 1;
  };
  const pa = () => LOC[oneOf(P.loc, LK, "ub")][1], Tb0 = () => tbW(pa()), Kb = () => KbAt(Tb0() + K0);
  const TfOf = (ff = 0) => { const b = bOf() / Math.max(0.3, 1 - ff); return -KF * iOf(comp.s, b) * b; };
  const TbOf = () => { const b = bOf(); return Tb0() + Kb() * iOf(comp.s, b) * b; };
  const wob = () => (frz() && !P.stir && (ph === "cool" || ph === "frz") ? 0.012 * Math.sin(t * 2.3) : 0); // хутгаагүй — температур жигд бус
  const Rd = () => (frz() ? Tt + offF : Tt - Tb0() + offB) + wob();                                     // Бекманы заалт (харьцангуй)
  const sname = () => (comp.g > 0 ? `${SOL[comp.s][2]} ${nf(comp.g, 2)} г` : "Цэвэр ус");
  const derive = () => { const r = rng(seed); offF = 4.0 + 0.6 * r(); offB = 0.8 + 0.9 * r(); ui = Math.floor(r() * UNK.length) % UNK.length; };
  const idleT = () => (frz() ? TfOf(0) + 1.0 : TbOf() - 3.5);

  /* ---- 3D: криоскоп ---- */
  const jar = X.vessel("beaker", { r: 1.0, h: 2.4, color: "#cfe3f5", level: 0.8, op: 0.5 }); X.add(jar.g, CX, 0, CZ); X.tag(jar.g, "Хөргөх ванн: бутласан мөс + NaCl (≈ −8 °C)");
  const iceIM = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#f1f5f9", { op: 0.8, r: 0.15 }), 18);
  {
    const r = rng(7);
    for (let i = 0; i < 18; i++) {
      const a = r() * TAU, rr = 0.64 + r() * 0.24;
      put(iceIM, i, CX + Math.cos(a) * rr, 1.55 + r() * 0.32, CZ + Math.sin(a) * rr, 0.14 + r() * 0.1, 0.1 + r() * 0.08, 0.14 + r() * 0.1, r() * 3, r());
    }
    U(iceIM);
  }
  const jk = X.vessel("tube", { r: 0.5, h: 2.9, level: 0 }); X.add(jk.g, CX, 0.22, CZ); X.tag(jk.g, "Агаарын давхарга (гадна хуруу шил) — хөргөлтийг жигд удаашруулна");
  const tb = X.vessel("tube", { r: 0.34, h: 3.3, color: "#dbeafe", level: 0.36, op: 0.5 }); X.add(tb.g, CX, 0.34, CZ); X.tag(tb.g, "Криоскопын хуруу шил: 25.00 г ус (+ бодис)");
  const tbTop = 0.34 + tb.y, NC = LOW ? 18 : 36, crIM = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#ffffff", { op: 0.9, r: 0.1 }), NC);
  const crP = []; { const r = rng(11); for (let i = 0; i < NC; i++) { const a = r() * TAU, rr = 0.1 + r() * 0.16; crP.push([CX + Math.cos(a) * rr, 0.5 + r() * (tbTop - 0.6), CZ + Math.sin(a) * rr, r() * 3, r() * 2]); } }
  const stG = new T.Group(), ring = new T.Mesh(new T.TorusGeometry(0.22, 0.016, 6, 28), X.mat("#cbd5e1", { m: 0.85, r: 0.25 })); ring.rotation.x = Math.PI / 2; stG.add(ring);
  const srod = X.cyl(0.014, 0.014, 3.5, "#cbd5e1", { m: 0.85 }); srod.position.x = 0.22; stG.add(srod); X.add(stG, CX, 0.62, CZ); X.tag(stG, "Цагираган хутгуур (дээш доош хөдөлнө)");
  const bC = beck(X, 5.0); X.add(bC.g, CX, 0.55, CZ); X.tag(bC.g, "Бекманы термометр (криоскоп): 0–6 °C, 0.01 °C хуваарь, харьцангуй заалт");
  const thB = thermo(X, 2.6, -20, 20, { minor: 1, major: 5 }); X.add(thB.g, CX + 0.74, 0.15, CZ + 0.4); thB.set(TBATH); X.tag(thB.g, "Ваннын термометр −20…20 °C");
  post(X, CX - 1.4, CZ - 0.9, 5.9); arm(X, [CX - 1.4, 4.3, CZ - 0.9], [CX, 4.3, CZ]); arm(X, [CX - 1.4, 3.4, CZ - 0.9], [CX, 3.4, CZ]);
  X.label("Криоскоп (хөлдөлт)", [CX, 6.0, CZ]);
  /* ---- эбулиоскоп ---- */
  const mant = X.cyl(0.95, 0.7, 0.85, "#57534e", { r: 0.9 }); X.add(mant, EX, 0, EZ); X.tag(mant, "Халаах мантия");
  const mgM = own(X, "#3f1d1d", { e: "#ff5a1f", ei: 0 }), mg = new T.Mesh(new T.TorusGeometry(0.8, 0.05, 8, 40), mgM); mg.rotation.x = Math.PI / 2; X.add(mg, EX, 0.86, EZ);
  const fl = X.vessel("rbf", { r: 0.78, h: 2.5, color: "#dbeafe", level: 0.3, op: 0.45 }); X.add(fl.g, EX, 0.42, EZ); X.tag(fl.g, "Коттреллийн эбулиоскоп: колбо + насос хоолой, 25.00 г ус");
  const bub = X.bubbles({ parent: fl.g, r: 0.45, y0: 0.08, y1: () => fl.y, size: 0.035, n: LOW ? 24 : 50, speed: 1.2 });
  const pump = X.cyl(0.04, 0.2, 1.4, X.glass(), { seg: 16 }); pump.renderOrder = 2; X.add(pump, EX, 0.5, EZ); X.tag(pump, "Коттреллийн насос: буцалж буй уусмалыг термометрийн бөмбөлөг рүү шүршинэ");
  const chipIM = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#6b7280", { r: 0.9 }), 6);
  const bE = beck(X, 4.6); X.add(bE.g, EX, 1.25, EZ); X.tag(bE.g, "Бекманы термометр (эбулиоскоп)");
  X.add(X.tube([[EX + 0.18, 2.6, EZ], [EX + 0.55, 2.8, EZ], [EX + 0.9, 2.9, EZ]], 0.07, X.glass()));
  const cond = X.cyl(0.2, 0.2, 1.7, X.glass(), { seg: 20 }); cond.renderOrder = 2; X.add(cond, EX + 0.95, 2.85, EZ); X.tag(cond, "Буцаах хөргөгч — уусгагч ууршиж алдагдахгүй (b тогтмол)");
  X.add(X.cyl(0.17, 0.17, 1.6, own(X, "#7dd3fc", { op: 0.22 }), { seg: 16 }), EX + 0.95, 2.9, EZ);
  X.add(X.tube([[EX + 1.15, 3.0, EZ], [EX + 1.6, 2.6, EZ - 0.6], [EX + 1.7, 0.4, EZ - 1.6]], 0.04, "#3b82f6", { r: 0.5 }));
  X.add(X.tube([[EX + 1.15, 4.35, EZ], [EX + 1.8, 4.0, EZ - 0.6], [EX + 2.0, 0.4, EZ - 1.8]], 0.04, "#3b82f6", { r: 0.5 }));
  post(X, EX - 1.3, EZ - 0.8, 5.6); arm(X, [EX - 1.3, 4.0, EZ - 0.8], [EX, 4.0, EZ]); arm(X, [EX - 1.3, 3.6, EZ - 0.8], [EX + 0.95, 3.6, EZ]);
  X.label("Эбулиоскоп (буцалт)", [EX, 6.1, EZ]);
  /* ---- лупа, жин, урвалж ---- */
  post(X, -0.45, 0.35, 3.0); const lp = panel(X, 1.7, 1.15, { px: 420, bg: "#f8fafc" }); X.add(lp.g, -0.45, 2.9, 0.47);
  X.tag(lp.scr.mesh, "Лупа: идэвхтэй Бекманы термометрийн шкалыг томруулсан (0.01 °C хуваарь)");
  const bal = new T.Group(); bal.add(X.rbox(1.8, 0.45, 1.6, 0.08, "#eef2f7", { r: 0.5 }));
  const pan = X.cyl(0.5, 0.5, 0.04, "#d7dce3", { m: 0.85, r: 0.22 }); pan.position.y = 0.46; bal.add(pan);
  const boat = X.box(0.5, 0.05, 0.36, "#f8fafc"); boat.position.y = 0.5; bal.add(boat);
  const heap = X.cyl(0.01, 0.15, 0.1, "#ffffff", { r: 0.9 }); heap.position.y = 0.55; bal.add(heap);
  const shield = X.box(1.5, 1.0, 1.2, X.glass()); shield.position.y = 0.45; shield.renderOrder = 2; bal.add(shield);
  const bsc = X.screen(1.0, 0.24, { px: 320 }); bsc.mesh.position.set(0, 0.24, 0.81); bal.add(bsc.mesh); X.add(bal, 5.2, 0, 1.2, -0.3); X.tag(bal, "Аналитик жин (0.0001 г)");
  const bot = SK.map((k, i) => { const b = X.bottle({ label: SOL[k][2], color: k === "unk" ? "#7c3aed" : ELEC.includes(k) ? "#0e7490" : "#7c5a2b", h: 0.85, r: 0.22 });
    X.add(b, -1.85 + i * 0.52, 0, -2.5); X.tag(b, SOL[k][0] + (k === "unk" ? "" : ` — M = ${SOL[k][1]} г/моль`), () => X.setParam("sol", k)); return b; });

  /* ---- ажиллагаа ---- */
  function start() {
    if (RUN.includes(ph)) return;
    const r = subR(seed, 50 + runs.frz * 7 + runs.boil * 13 + plotA); t = 0; maxR = NaN; f = 0; nucl = false; plotAcc = 0;
    if (frz()) { ph = "cool"; Tt = TfOf(0) + 1.0; sc = P.stir ? 0.35 + r() * 0.5 : 1.2 + r() * 1.0; if (!P.stir) stirAll = false; runs.frz++; }
    else { ph = "heat"; Tt = TbOf() - 3.5; sh = 0; shMax = 1.2 + r() * 1.6; if (!P.chips) chipAll = false; runs.boil++; }
    if (comp.g > 0) { si = 1 + (plotA % 3); plotA++; } else si = 0;
    X.plotSet(si, []); X.act("run", { disabled: true }); X.step(comp.g > 0 ? 2 : 0);
  }
  function end() { ph = "done"; X.act("run", { disabled: false }); }
  function add() {
    const k = oneOf(P.sol, SK, "glu");
    if (comp.s && comp.s !== k && comp.g > 0) { X.note("Хуруу шилэнд өөр бодис байна — «Шинэ дээж» дарж угаана уу", true); return; }
    if (comp.g + +P.m > 3.0001) { X.note("Нийт бодис 3 г-аас хэтрэхгүй (Бекманы шкалын муж)", true); return; }
    comp.s = k; comp.g = rd(comp.g + +P.m, 3); wShow = +P.m; ph = "idle"; nucl = false; maxR = NaN; Tt = idleT(); X.act("run", { disabled: false });
    X.note(`${SOL[k][0]} ${nf(+P.m, 2)} г нэмж уусгав — нийт ${nf(comp.g, 2)} г / ${WS.toFixed(2)} г ус`); X.step(1);
  }
  function fresh() { comp = { s: "", g: 0 }; ph = "idle"; nucl = false; maxR = NaN; wShow = 0; Tt = idleT(); X.act("run", { disabled: false }); X.note("Хуруу шилийг угааж 25.00 г цэвэр ус хийлээ"); }
  function rec() {
    if (ph === "idle") { X.note("Эхлээд «Хөргөж/Халааж эхлэх» товчоор муруйг авна уу", true); return; }
    if (recs.length >= 30) { X.note("Хүснэгт дүүрсэн (30 мөр)", true); return; }
    const m = meth(), Rv = Math.round((frz() && nucl ? maxR : Rd()) * 1000) / 1000, b = bOf(), K = frz() ? KF : Kb(), ok = nucl ? 1 : 0, mn = frz() ? "Хөлдөлт" : "Буцалт";
    if (comp.g <= 0) {
      if (ok) R0[m] = Rv; recs.push({ m, s: "", g: 0, b: 0, R: Rv, ok, dT: 0, i: 0, M: 0 }); X.row([mn, "Цэвэр ус", 0, 0, Rv, 0, "—", "—"]);
      if (ok) X.step(0); else X.note("Анхаар: талстжилт/буцалт эхлээгүй байхад бүртгэлээ — R₀ хадгалагдсангүй", true); return;
    }
    const r0 = R0[m], dT = Number.isFinite(r0) ? (frz() ? r0 - Rv : Rv - r0) : NaN, unk = comp.s === "unk";
    const iE = !unk && dT > 0 ? dT / (K * b) : NaN, ME = unk && dT > 0 ? K * comp.g * 1000 / (dT * WS) : NaN;
    recs.push({ m, s: comp.s, g: comp.g, b: rd(b, 4), R: Rv, ok, dT: rd(fin(dT, 0), 4), i: rd(fin(iE, 0), 4), M: rd(fin(ME, 0), 2) });
    X.row([mn, SOL[comp.s][2], comp.g, unk ? "?" : rd(b, 4), Rv, Number.isFinite(dT) ? rd(dT, 3) : "—", Number.isFinite(iE) ? rd(iE, 3) : "—", Number.isFinite(ME) ? rd(ME, 1) : "—"]);
    if (!Number.isFinite(r0)) X.note("Цэвэр усны заалт (R₀) бүртгэгдээгүй тул ΔT-г тооцож чадсангүй", true);
    else if (!ok) X.note("Анхаар: талстжилт/буцалт эхлээгүй байхад бүртгэлээ", true);
    X.step(2); if (recs.filter((q) => q.s === comp.s && q.m === m).length >= 2 || ELEC.includes(comp.s)) X.step(3); if (unk && Number.isFinite(ME)) X.step(4);
  }
  function summary() {
    const sol = recs.filter((q) => q.ok && q.s), r0ok = Number.isFinite(R0.frz) || Number.isFinite(R0.boil);
    let lin = false, linTxt = "—";
    for (const k of SK) for (const m of ["frz", "boil"]) {
      if (k === "unk") continue; const a = sol.filter((q) => q.s === k && q.m === m && q.dT > 0); if (new Set(a.map((q) => q.b)).size < 2) continue;
      const rr = a.map((q) => q.dT / q.b), mx = Math.max(...rr), mn = Math.min(...rr), ok = (mx - mn) / ((mx + mn) / 2) <= (ELEC.includes(k) ? 0.2 : 0.12);
      if (ok || !lin) linTxt = `${SOL[k][2]}: ΔT/b = ${rr.map((v) => nf(v, 3)).join(", ")} К·кг/моль`; lin = lin || ok;
    }
    const el = sol.filter((q) => ELEC.includes(q.s) && q.i > 0), elOk = el.some((q) => Math.abs(q.i - iOf(q.s, q.b)) / iOf(q.s, q.b) <= 0.12);
    const elTxt = el.length ? el.slice(-4).map((q) => `${SOL[q.s][2]} (b = ${nf(q.b, 3)}): i = ${nf(q.i, 2)}, ν = ${NU[q.s]}`).join("; ") : "—";
    const uk = sol.filter((q) => q.s === "unk" && q.M > 0), Mt = UNK[ui][1], ukOk = uk.some((q) => Math.abs(q.M - Mt) / Mt <= 0.06);
    const solAll = recs.filter((q) => q.s), allOk = solAll.length >= 1 && solAll.every((q) => q.ok);
    const hyg = runs.frz + runs.boil > 0 && (runs.frz === 0 || stirAll) && (runs.boil === 0 || chipAll);
    const G = grade("Коллигатив шинжийн дүгнэлт", [
      [r0ok, 15, `Цэвэр уусгагчийн заалт R₀ бүртгэсэн (хөлдөлт ${nf(R0.frz, 3)}, буцалт ${nf(R0.boil, 3)})`],
      [lin, 15, `ΔT ∝ b: нэг бодисын ≥ 2 концентрацид ΔT/b тогтмол — ${linTxt}`],
      [elOk, 20, `Электролитийн ван-т Гоффын i (загвартай ±12%) — ${elTxt}`],
      [ukOk, 25, `Үл мэдэгдэх X-ийн молийн масс ±6%: ${uk.length ? uk.map((q) => nf(q.M, 1)).join(", ") + " г/моль" : "хэмжээгүй"}`],
      [allOk, 15, "Уусмалын бүх заалтыг талстжилт/буцалтын тавцан дээр авсан"],
      [hyg, 10, `Арга зүй: хөлдөлтөд хутгуур асаалттай${runs.boil ? ", буцалтад буцлах чулуутай" : ""}`],
    ], `<p>${uk.length ? `X = <b>${esc(UNK[ui][0])}</b> (M = ${Mt} г/моль). ` : ""}Электролитийн i &lt; ν нь ионы хос ба ионы уур амьсгалтай холбоотой (MgSO₄-д хамгийн их); ` +
      `CH₃COOH сул хүчил тул i ≈ 1.01–1.04. ${esc(LOC[oneOf(P.loc, LK, "ub")][0])}-д ус ${nf(Tb0(), 2)} °C-т буцалж K<sub>б</sub> = ${nf(Kb(), 3)} К·кг/моль ` +
      "(1 атм-д 0.512). K<sub>х</sub> &gt; K<sub>б</sub> тул хөлдөлтийн арга илүү мэдрэг.</p>");
    X.result(G.html); X.step(5); return G.s;
  }

  /* ---- хөдөлгөөн, дэлгэц ---- */
  const g6 = gate(6), g5 = gate(5); let lastL = "", lastSol = "", lastW = -1, lastChip = null, cTint = -1;
  function lupa() {
    const Rv = Rd(), key = `${meth()}|${nf(Rv, 3)}`; if (key === lastL) return; lastL = key;
    lp.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); const cx = W * 0.3, span = 0.32, k = H / span, yR = H * 0.55;
      c.fillStyle = "#e2e8f0"; c.fillRect(cx - 12, 0, 24, H); c.fillStyle = "#9ca3af"; c.fillRect(cx - 6, yR, 12, H - yR);
      for (let q = Math.ceil((Rv - span) * 100); q <= Math.floor((Rv + span) * 100); q++) {
        const v = q / 100, y = yR - (v - Rv) * k; if (y < -4 || y > H + 4 || v < -0.3 || v > 6.3) continue; const big = q % 10 === 0, md = q % 5 === 0;
        ln(c, cx + 14, y, cx + 14 + (big ? 52 : md ? 36 : 20), y, "#0f172a", big ? 3 : 1.5); if (big || md) txt(c, v.toFixed(2), cx + 74, y, { f: F(big ? 26 : 20, big ? 800 : 600) });
      }
      ln(c, cx - 22, yR, cx + 6, yR, "#dc2626", 3);
      txt(c, frz() ? "Криоскоп" : "Эбулиоскоп", 12, 20, { f: F(20, 800), c: "#334155" }); txt(c, "Лупа ×10", W - 12, 20, { f: F(20, 800), c: "#64748b", a: "right" });
      if (Rv < -0.3 || Rv > 6.3) txt(c, "шкалаас гарсан", W / 2, H - 16, { f: F(22, 800), c: "#dc2626", a: "center" });
    });
  }
  function anim(dt) {
    bC.set(frz() ? Rd() : offF + 1.0); bE.set(frz() ? -0.3 : Rd());
    const run = RUN.includes(ph);
    stG.position.y = 0.62 + (P.stir && frz() && run ? 0.12 * (1 + Math.sin(t * 6)) : 0);
    const fv = frz() && (ph === "frz" || (ph === "done" && nucl)) ? clamp(f / 0.25, 0, 1) : 0, nv = Math.round(NC * fv);
    for (let i = 0; i < NC; i++) { if (i < nv) { const q = crP[i]; put(crIM, i, q[0], Math.min(q[1], tbTop - 0.05), q[2], 0.07, 0.012, 0.05, q[3], q[4]); } else hide(crIM, i); }
    U(crIM);
    if (g5(dt) && Math.abs(fv - cTint) > 0.02) { cTint = fv; tb.setColor(mix("#dbeafe", "#f8fafc", fv), 0.5 + 0.35 * fv); }
    mgM.emissiveIntensity = !frz() && (ph === "heat" || ph === "boil") ? 1.3 : 0.04;
    bub.set(!frz() && ph === "boil" ? (P.chips ? 0.6 : sh < 0.25 ? 1 : 0.04) : 0);
    if (lastChip !== !!P.chips) { lastChip = !!P.chips; for (let i = 0; i < 6; i++) { if (P.chips) put(chipIM, i, EX + Math.cos(i) * 0.22, 0.5, EZ + Math.sin(i) * 0.22, 0.045); else hide(chipIM, i); } U(chipIM); }
    if (P.sol !== lastSol) { lastSol = P.sol; SK.forEach((k, i) => { bot[i].position.y = k === P.sol ? 0.14 : 0; }); }
    if (wShow !== lastW) { lastW = wShow; heap.visible = wShow > 0; heap.scale.setScalar(0.6 + 0.4 * clamp(wShow / 1.5, 0, 1)); bsc.set(`${wShow.toFixed(4)} г`); }
    if (g6(dt)) lupa();
  }

  const I = {
    title: "Уусмалын коллигатив шинж: хөлдөх температур буурах, буцлах температур нэмэгдэх",
    goal: "<b>Бекманы криоскопоор</b> (хэт хөргөлт → талстжилт → тавцан) уусмалын хөлдөх температурын бууралт, <b>Коттреллийн эбулиоскопоор</b> буцлах " +
      "температурын өсөлтийг хэмжиж <b>ΔT = i·K·b</b>-г шалгах; электролитийн <b>ван-т Гоффын коэффициент</b> i-г тооцох; хөлдөлтийн аргаар " +
      "<b>үл мэдэгдэх бодисын молийн массыг</b> тодорхойлох; буцлах цэг ба K<sub>б</sub>-ийн гаднах даралтын (өндрийн) хамаарлыг үнэлэх.",
    kit: ["Бекманы термометр 2 ш (0–6 °C, 0.01 °C хуваарь) ба лупа", "Криоскоп: хуруу шил, агаарын давхарга, цагираган хутгуур, мөс + NaCl ванн (≈ −8 °C)",
      "Коттреллийн эбулиоскоп: колбо, насос хоолой, буцаах хөргөгч, халаах мантия, буцлах чулуу", "Аналитик жин 0.0001 г, жингийн завь",
      "Уусгагч: нэрмэл ус 25.00 г (K<sub>х</sub> = 1.86, K<sub>б</sub> = 0.512 К·кг/моль)", "Глюкоз, сахароз, мочевин, NaCl, CaCl₂, MgSO₄, CH₃COOH, үл мэдэгдэх X",
      "Электролитийн i(b) ба Бекманы тэгийн шилжилт — сургалтын утга"],
    theory: "<p><b>Коллигатив шинж</b> нь ууссан бөөмсийн <b>тооноос</b> хамаарна: ΔT<sub>х</sub> = i·K<sub>х</sub>·b, ΔT<sub>б</sub> = i·K<sub>б</sub>·b; b — моляль " +
      "(моль бодис / кг уусгагч). Уусгагчийн уурын даралт буурах (Раулын хууль) нь буцлах цэгийг дээшлүүлж, хөлдөх цэгийг бууруулна.</p>" +
      "<p><b>Ван-т Гоффын i</b>: электролит бус 1; NaCl (ν = 2), CaCl₂ (ν = 3) — ионы хос, ионы уур амьсгалын улмаас i &lt; ν; MgSO₄-д хүчтэй ионы хос; " +
      "сул хүчил CH₃COOH: i = 1 + α, α ≈ √(K<sub>a</sub>/b), K<sub>a</sub> = 1.75·10⁻⁵.</p>" +
      "<p><b>Молийн масс</b>: M = K·m<sub>бодис</sub>·1000 / (ΔT·m<sub>уусгагч</sub>). Бекманы термометр харьцангуй: ΔT = R₀ − R (хөлдөлт), R − R₀ (буцалт). " +
      "Хэт хөргөлтийн дараа талст үүсэхэд далд дулаан ялгарч температур өснө; уусмалд уусгагч хөлдөхийн хэрээр концентрац өсч тавцан аажим буурна — " +
      "үсрэлтийн дараах <b>дээд</b> заалтыг авна.</p><p><b>Өндөрт</b>: K<sub>б</sub> = R·T<sub>б</sub>²·M<sub>у</sub>/ΔH<sub>ууршилт</sub> — " +
      "Улаанбаатарт (≈86 кПа) ус ≈95.5 °C-т буцалж K<sub>б</sub> ≈ 0.50 К·кг/моль.</p>",
    safety: "Мөс-давсны хольц −8…−20 °C хүрдэг — бээлийтэй ажиллана. Бекманы термометр мөнгөн устай, урт, эмзэг — хавчаараар бэхэлж, хутгуураар цохихгүй; " +
      "хагарвал мөнгөн усыг тусгай журмаар (хүхэр, амальгамжуулагч) цэвэрлэнэ. Буцалгахдаа <b>буцлах чулууг</b> халаахаас өмнө заавал хийнэ — хэт халалтаас " +
      "уусмал огцом бумбалзаж цацагдана. Халуун колбыг хавчаараар барина, нүдний шил зүүнэ, урвалжийн лонхыг шошгоор нь шалгана.",
    steps: ["Цэвэр уусгагчаар (25.00 г ус) муруй авч хэт хөргөлтийн дараах дээд заалт (эсвэл буцлах тавцан) R₀-г бүртгэ",
      "Бодисыг жинлэж нэмээд уусга; хутгуур / буцлах чулуу асаалттай эсэхийг шалга", "Уусмалын муруйг авч тавцангийн заалтыг бүртгэ — ΔT, b, i автоматаар тооцогдоно",
      "Өөр масс нэмж ΔT ∝ b эсэхийг шалга; NaCl, CaCl₂, MgSO₄, CH₃COOH-ийн i-г харьцуул", "«Үл мэдэгдэх X»-ийн ΔT-ээр молийн массыг тодорхойл", "Дүгнэлт"],
    params: [
      { k: "meth", n: "Арга", opts: [["frz", "Криоскоп — хөлдөх температур"], ["boil", "Эбулиоскоп — буцлах температур"]], v: "frz" },
      { k: "sol", n: "Ууссан бодис", opts: SK.map((k) => [k, SOL[k][0]]), v: "glu" },
      { k: "m", n: "Нэмэх масс", u: "г", min: 0.1, max: 1.5, step: 0.05, v: 1.0 },
      { k: "stir", n: "Хутгуур (криоскоп)", bool: true, v: true },
      { k: "chips", n: "Буцлах чулуу (эбулиоскоп)", bool: true, v: true },
      { k: "loc", n: "Гаднах даралт (эбулиоскоп)", opts: LK.map((k) => [k, LOC[k][0]]), v: "ub" },
    ],
    actions: [{ k: "run", n: "Хөргөж эхлэх", icon: "play", pri: true }, { k: "add", n: "Бодис нэмэх", icon: "plus" }, { k: "rec", n: "Заалт бүртгэх", icon: "rec" },
      { k: "new", n: "Шинэ дээж (угаах)", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, с", y: "Бекманы заалт, °C", type: "line", series: [{ n: "Цэвэр ус", c: "#2563eb" }, { n: "Дээж A", c: "#e11d48" }, { n: "Дээж B", c: "#16a34a" }, { n: "Дээж C", c: "#f59e0b" }] },
    cols: ["Арга", "Дээж", "m, г", "b, моль/кг", "Бекман R, °C", "ΔT, °C", "i", "M, г/моль"],
    view: { pos: [0, 6.8, 15.2], target: [-0.3, 2.6, 0] },
    reset() {
      seed = newSeed(); derive(); comp = { s: "", g: 0 }; ph = "idle"; t = 0; f = 0; maxR = NaN; si = 0; plotA = 0; nucl = false; R0 = { frz: NaN, boil: NaN }; recs = [];
      sh = 0; bumps = 0; stirAll = chipAll = true; runs = { frz: 0, boil: 0 }; wShow = 0; Tt = idleT(); lastL = ""; lastSol = ""; lastW = -1; lastChip = null; cTint = -1;
      X.plotClear(); X.clearRows(); X.result(null); X.act("run", { n: frz() ? "Хөргөж эхлэх" : "Халааж эхлэх", disabled: false }); anim(0);
    },
    onParam(k) {
      if (k === "meth") {
        if (RUN.includes(ph)) end();
        ph = "idle"; nucl = false; maxR = NaN; Tt = idleT();
        X.act("run", { n: frz() ? "Хөргөж эхлэх" : "Халааж эхлэх", disabled: false }); X.look([frz() ? CX : EX, 2.6, 0]);
      }
      if (k === "stir" && !P.stir && frz() && RUN.includes(ph)) stirAll = false;
      if (k === "chips" && !P.chips && !frz() && RUN.includes(ph)) chipAll = false;
      if (k === "loc" && !frz() && !RUN.includes(ph)) Tt = idleT();
    },
    onAction(k) { if (k === "run") start(); else if (k === "add") add(); else if (k === "rec") rec(); else if (k === "new") fresh(); else if (k === "chk") summary(); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (RUN.includes(ph)) {
        t += dt;
        if (ph === "cool") { Tt -= (P.stir ? 0.07 : 0.05) * (Tt - TBATH) * dt;
          if (Tt <= TfOf(0) - sc) { f = clamp(CPL * (TfOf(0) - Tt), 0, 0.2); ph = "frz"; nucl = true; X.note("Талст үүслээ — далд дулаан ялгарч температур огцом өснө"); } }
        else if (ph === "frz") { Tt += (TfOf(f) - Tt) * ease(dt, P.stir ? 0.35 : 1.1); f += 0.025 * Math.max(0, Tt - TBATH) * CPL * dt; maxR = Math.max(fin(maxR, -99), Rd()); if (t > 45 || f > 0.4) end(); }
        else if (ph === "heat") {
          Tt += 1.3 * dt;
          if (Tt >= TbOf() + (P.chips ? 0 : shMax)) {
            ph = "boil"; nucl = true;
            if (!P.chips) { bumps++; X.note("Бумбалзлаа! Буцлах чулуугүй үед хэт халж огцом буцалдаг — аюултай", true); }
          }
        }
        else {
          const Tb = TbOf();
          if (P.chips) Tt += (Tb + 0.004 * Math.sin(t * 1.7) - Tt) * ease(dt, 0.4);
          else { // буцлах чулуугүй: хэт халалт хуримтлагдаж үе үе бумбалзана
            sh += 0.9 * dt;
            if (sh >= shMax) { sh = 0; bumps++; shMax = 1.0 + subR(seed, 500 + bumps + 31 * runs.boil)() * 1.8; X.note("Дахин бумбалзлаа — заалт үсэрч байна", true); }
            Tt += (Tb + sh - Tt) * ease(dt, 0.25);
          }
          maxR = Rd(); if (t > 45) end();
        }
        plotAcc += dt; if (plotAcc >= 0.25) { plotAcc = 0; X.plot(si, rd(t, 2), rd(Rd(), 3)); }
      }
      anim(dt);
    },
    read() {
      const m = meth(), Rv = Rd();
      return [["Арга", frz() ? "Криоскоп (хөлдөлт)" : "Эбулиоскоп (буцалт)"], ["Дээж", sname()], ["Бекманы заалт", Rv < -0.3 || Rv > 6.3 ? "шкалаас гарсан" : nf(Rv, 3), "°C"],
        ["Үе шат", PHN[ph]], [frz() ? "Үсрэлтийн дараах дээд заалт" : "Буцлах тавцан", nucl && Number.isFinite(maxR) ? nf(maxR, 3) : "—", nucl ? "°C" : ""],
        ["R₀ (цэвэр ус)", nf(R0[m], 3), Number.isFinite(R0[m]) ? "°C" : ""],
        frz() ? ["Ванн", nf(TBATH, 0), "°C"] : ["Гаднах даралт / K_б", `${nf(pa(), 1)} кПа / ${nf(Kb(), 3)}`, "К·кг/моль"]];
    },
    busy: () => RUN.includes(ph),
    snap: () => ({ seed, comp, ph, t: rd(t, 3), Tt: rd(Tt, 5), f: rd(f, 5), sc: rd(sc, 4), maxR: Number.isFinite(maxR) ? rd(maxR, 4) : null, si, plotA, nucl,
      R0: { frz: Number.isFinite(R0.frz) ? R0.frz : null, boil: Number.isFinite(R0.boil) ? R0.boil : null }, recs, sh: rd(sh, 4), shMax: rd(shMax, 4), bumps, stirAll, chipAll, runs, wShow }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0; derive();
      const c = s.comp && typeof s.comp === "object" ? s.comp : {}; comp = { s: c.s ? oneOf(c.s, SK, "") : "", g: num(c.g, 0, 3, 0) }; if (!comp.s) comp.g = 0;
      ph = oneOf(s.ph, PHS, "idle"); t = num(s.t, 0, 600, 0); Tt = num(s.Tt, -30, 110, idleT()); f = num(s.f, 0, 0.6, 0); sc = num(s.sc, 0, 3, 0.6);
      maxR = s.maxR == null ? NaN : num(s.maxR, -20, 20, NaN); si = Math.round(num(s.si, 0, 3, 0)); plotA = Math.round(num(s.plotA, 0, 1e4, 0)); nucl = !!s.nucl;
      const r0 = s.R0 && typeof s.R0 === "object" ? s.R0 : {}; R0 = { frz: r0.frz == null ? NaN : num(r0.frz, -20, 20, NaN), boil: r0.boil == null ? NaN : num(r0.boil, -20, 20, NaN) };
      recs = (Array.isArray(s.recs) ? s.recs.slice(-30) : []).filter((q) => q && typeof q === "object").map((q) => ({ m: oneOf(q.m, ["frz", "boil"], "frz"),
        s: q.s ? oneOf(q.s, SK, "") : "", g: num(q.g, 0, 3, 0), b: num(q.b, 0, 20, 0), R: num(q.R, -20, 20, 0), ok: q.ok ? 1 : 0, dT: num(q.dT, -20, 20, 0), i: num(q.i, 0, 10, 0), M: num(q.M, 0, 1e4, 0) }));
      sh = num(s.sh, 0, 5, 0); shMax = num(s.shMax, 0.5, 5, 2); bumps = Math.round(num(s.bumps, 0, 1e4, 0)); stirAll = s.stirAll !== false; chipAll = s.chipAll !== false;
      const rn = s.runs && typeof s.runs === "object" ? s.runs : {}; runs = { frz: Math.round(num(rn.frz, 0, 1e4, 0)), boil: Math.round(num(rn.boil, 0, 1e4, 0)) };
      wShow = num(s.wShow, 0, 3, 0); lastL = ""; lastSol = ""; lastW = -1; lastChip = null; cTint = -1;
      X.act("run", { n: frz() ? "Хөргөж эхлэх" : "Халааж эхлэх", disabled: RUN.includes(ph) }); anim(0);
    },
    dispose() {},
  };
  return I;
};

/* ======================= vap — ханасан уурын даралт: динамик арга, Клаузиус–Клапейрон ======================= */
M.vap = (X) => {
  const P = X.p, LOW = isLow(), TR = 20, FX = -3.6, FY = 0.3, FZ = 0.3, PRV = 1.63, PRL = 0.5;
  // [нэр, A, B, C — Антуан: lg p(мм МУБ) = A − B/(C + t), ΔH_ууршилт буцлах цэгт (кЖ/моль), хэвийн буцлах цэг (°C), өнгө] — лавлах утга
  const LIQ = { water: ["Ус H₂O", 8.07131, 1730.63, 233.426, 40.65, 100.0, "#dbeafe"], etoh: ["Этанол C₂H₅OH", 8.20417, 1642.89, 230.3, 38.56, 78.3, "#e0f2fe"],
    meoh: ["Метанол CH₃OH", 8.08097, 1582.271, 239.726, 35.21, 64.7, "#ecfeff"], acet: ["Ацетон (CH₃)₂CO", 7.02447, 1161.0, 224.0, 29.1, 56.1, "#f0f9ff"],
    chex: ["Циклогексан C₆H₁₂", 6.8413, 1201.53, 222.65, 29.97, 80.7, "#f8fafc"], hex: ["н-Гексан C₆H₁₄", 6.87601, 1171.17, 224.41, 28.85, 68.7, "#fefce8"] };
  const LK = Object.keys(LIQ), LOC = { sea: ["Далайн түвшин", 101.325], ub: ["Улаанбаатар (≈1350 м)", 86.1], h2k: ["≈2000 м өндөр", 79.5], h3k: ["≈3000 м өндөр", 70.1] }, LCK = Object.keys(LOC);
  let seed = 1, uk = "water", Tl = TR, pr = 86.1, Tv = TR, boil = false, flash = 0, shMax = 2, bumps = 0, recs = [], nrec = 0, qL = 0;
  const isUnk = () => P.liq === "unk", key = () => (isUnk() ? uk : oneOf(P.liq, LK, "water")), Lq = () => LIQ[key()];
  const pa = () => LOC[oneOf(P.loc, LCK, "ub")][1];
  const psat = (t, q = Lq()) => 10 ** (q[1] - q[2] / (q[3] + t)) * MMHG;
  const tsat = (p, q = Lq()) => q[2] / (q[1] - Math.log10(Math.max(0.05, p) / MMHG)) - q[3];
  const dHA = (t, q = Lq()) => RG * Math.LN10 * q[2] * (t + K0) ** 2 / (q[3] + t) ** 2 / 1000; // Антуанаас гаргасан ΔH(t), кЖ/моль
  const ptgt = () => Math.min(+P.p, pa()), Tread = () => (P.probe === "liq" ? Tl : Tv);
  const derive = () => { const r = rng(seed); uk = LK[Math.floor(r() * LK.length) % LK.length]; shMax = 1.5 + r() * 2; };
  const valid = () => recs.filter((q) => q.b);
  function fitV() {
    const a = valid(); if (a.length < 2) return null;
    const f = X.linfit(a.map((q) => [1000 / (q.t + K0), Math.log(q.p)])); if (!f || !(f.a < 0) || !Number.isFinite(f.b)) return null;
    const tAt = (p) => 1000 / ((Math.log(p) - f.b) / f.a) - K0; return { a: f.a, b: f.b, r2: f.r2, dH: -f.a * RG, tn: tAt(101.325), tl: tAt(pa()) };
  }

  /* ---- 3D: колбо, хөргөгч ---- */
  const mant = X.cyl(1.0, 0.75, 0.6, "#57534e", { r: 0.9 }); X.add(mant, FX, 0, FZ);
  X.tag(mant, "Халаах мантия (задгай дөлгүй — шатамхай шингэнд)");
  const mgM = own(X, "#3f1d1d", { e: "#ff5a1f", ei: 0 }), mg = new T.Mesh(new T.TorusGeometry(0.84, 0.05, 8, 40), mgM);
  mg.rotation.x = Math.PI / 2; X.add(mg, FX, 0.6, FZ);
  const fl = X.vessel("rbf", { r: 0.72, h: 2.3, color: "#dbeafe", level: 0.32, op: 0.45 }); X.add(fl.g, FX, FY, FZ);
  X.tag(fl.g, "Дугуй ёроолтой колбо 250 мл — вакуумд зөвхөн дугуй ёроолтой шил");
  const bub = X.bubbles({ parent: fl.g, r: 0.42, y0: 0.08, y1: () => fl.y, size: 0.04, n: LOW ? 26 : 60, speed: 1.3 });
  const chipIM = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#6b7280", { r: 0.9 }), 7);
  const liqTop = FY + fl.y, cyF = FY + 0.72, NV = LOW ? 28 : 64;
  const vapIM = imesh(X, new T.SphereGeometry(1, 6, 5), own(X, "#93c5fd", { op: 0.75 }), NV);
  const vP = [];
  {
    const r = rng(5);
    for (let i = 0; i < NV; i++) {
      const a = r() * TAU, rr = Math.sqrt(r()) * 0.5, y = liqTop + 0.08 + r() * (cyF + 0.55 - liqTop);
      vP.push([Math.cos(a) * rr, y, Math.sin(a) * rr, r() * TAU]);
    }
  }
  X.tag(vapIM, "Уурын молекулууд (загвар): тоо нь ханасан уурын даралттай пропорциональ");
  const prb = new T.Group(); prb.add(X.cyl(0.03, 0.03, 2.3, "#cbd5e1", { m: 0.85, r: 0.25 }));
  const ph1 = X.cyl(0.07, 0.07, 0.35, "#1f2937"); ph1.position.y = 2.3; prb.add(ph1);
  X.add(prb, FX - 0.08, PRV, FZ); X.tag(prb, "Дижитал термометрийн датчик (Pt100, 0.1 °C)");
  const NK = FY + 2.03; // хажуу хоолойн түвшин
  X.add(X.tube([[FX + 0.06, NK, FZ], [FX + 0.5, NK + 0.35, FZ], [FX + 0.98, NK + 0.5, FZ]], 0.08, X.glass()));
  const cond = X.cyl(0.21, 0.21, 1.7, X.glass(), { seg: 20 }); cond.renderOrder = 2; X.add(cond, FX + 1.0, NK + 0.5, FZ);
  X.tag(cond, "Буцаах хөргөгч (усан хүрэмтэй) — уурыг конденсацлаж буцаана");
  X.add(X.cyl(0.18, 0.18, 1.6, own(X, "#7dd3fc", { op: 0.22 }), { seg: 16 }), FX + 1.0, NK + 0.55, FZ);
  const ringM = own(X, "#e0f2fe", { op: 0.7, e: "#bae6fd", ei: 0.4 }), ringR = new T.Mesh(new T.TorusGeometry(0.1, 0.03, 6, 20), ringM);
  ringR.rotation.x = Math.PI / 2; X.add(ringR, FX + 1.0, NK + 0.65, FZ);
  X.tag(ringR, "Буцаах цагираг (конденсат) — буцалж байгаагийн шинж");
  X.add(X.tube([[FX + 1.2, NK + 0.65, FZ], [FX + 1.6, NK + 0.15, FZ - 0.6], [FX + 1.7, 0.3, FZ - 1.7]], 0.04, "#3b82f6", { r: 0.5 }));
  X.add(X.tube([[FX + 1.2, NK + 2.0, FZ], [FX + 1.8, NK + 1.65, FZ - 0.6], [FX + 2.0, 0.3, FZ - 1.9]], 0.04, "#3b82f6", { r: 0.5 }));
  post(X, FX - 1.3, FZ - 0.8, 4.9);
  arm(X, [FX - 1.3, NK + 1.45, FZ - 0.8], [FX + 1.0, NK + 1.45, FZ]); arm(X, [FX - 1.3, NK + 0.15, FZ - 0.8], [FX, NK + 0.15, FZ]);
  /* ---- вакуумын шугам: колбо → буфер → (манометр) → хүйтэн хавх → насос ---- */
  const VH = "#7f1d1d", BX = -1.0, MX = 0.9, TX = 2.5, PX = 4.6;
  X.add(X.tube([[FX + 1.0, NK + 2.2, FZ], [FX + 1.2, NK + 2.65, FZ], [BX - 0.8, 3.5, -0.4], [BX, 1.9, -0.6]], 0.05, VH, { r: 0.6 }));
  const buf = X.cyl(0.55, 0.55, 1.5, X.glass(), { seg: 24 }); buf.renderOrder = 2; X.add(buf, BX, 0, -0.6);
  X.tag(buf, "Буфер сав (зузаан ханатай) — даралтын хэлбэлзлийг сааруулна");
  X.add(X.cyl(0.24, 0.28, 0.22, "#111827", { r: 0.7 }), BX, 1.48, -0.6);
  const man = X.device({ w: 2.0, h: 1.3, d: 1.2, color: "#e9edf3", screen: { w: 1.6, h: 0.6, y: 0.86, px: 360 }, label: "Манометр (абс.)" });
  X.add(man.g, MX, 0, 1.0, -0.1); X.tag(man.g, "Дижитал абсолют манометр 0–110 кПа (0.1 кПа)");
  X.add(X.tube([[BX, 1.7, -0.6], [BX + 0.7, 1.9, -0.2], [MX - 0.4, 1.4, 0.6], [MX - 0.1, 1.3, 0.9]], 0.04, VH, { r: 0.6 }));
  X.add(X.cyl(0.42, 0.42, 1.3, "#334155", { m: 0.6, r: 0.35 }), TX, 0, -0.6);
  X.add(X.cyl(0.16, 0.16, 1.6, own(X, "#e2e8f0", { op: 0.55 })), TX, 0.2, -0.6);
  X.tag(X.add(X.box(0.01, 0.01, 0.01, "#334155"), TX, 1.3, -0.6), "Хүйтэн хавх (Дьюар, хуурай мөс) — уурыг насос руу оруулахгүй");
  X.add(X.tube([[BX + 0.1, 1.7, -0.75], [BX + 1.8, 2.4, -1.2], [TX - 0.4, 2.2, -0.8], [TX, 1.8, -0.6]], 0.045, VH, { r: 0.6 }));
  const pumpG = new T.Group(); pumpG.add(X.rbox(2.0, 1.0, 1.2, 0.1, "#1e3a8a", { r: 0.45 }));
  const mot = X.cyl(0.38, 0.38, 0.9, "#475569", { m: 0.5 }); mot.rotation.z = Math.PI / 2; mot.position.set(0.55, 0.45, 0); pumpG.add(mot);
  const fan = X.box(0.04, 0.6, 0.08, "#e5e7eb"); fan.position.set(1.02, 0.45, 0); pumpG.add(fan);
  const valve = X.box(0.4, 0.3, 0.3, "#9ca3af", { m: 0.7 }); valve.position.set(-0.6, 1.0, 0.3); pumpG.add(valve);
  const knob = X.cyl(0.13, 0.13, 0.1, "#dc2626"); knob.rotation.x = Math.PI / 2; knob.position.set(-0.6, 1.15, 0.5); pumpG.add(knob);
  X.add(pumpG, PX, 0, 0.1); X.tag(pumpG, "Вакуум насос ба хэрчээс хавхлага — «Тохируулсан даралт» гулсуур");
  X.add(X.tube([[TX + 0.1, 1.5, -0.6], [TX + 0.8, 1.6, -0.2], [PX - 0.7, 1.2, 0.3], [PX - 0.6, 1.05, 0.4]], 0.045, VH, { r: 0.6 }));
  const td = X.device({ w: 1.6, h: 1.0, d: 1.0, color: "#e9edf3", screen: { w: 1.3, h: 0.5, y: 0.68, px: 320 }, label: "Термометр" });
  X.add(td.g, FX - 2.4, 0, 1.3, 0.3);
  X.wire([FX - 0.08, PRV + 2.65, FZ], [FX - 2.3, 0.9, 1.0], "#1f2937", { sag: 0.8 });
  X.label("Колбо + хөргөгч", [FX, NK + 3.2, FZ]); X.label("Вакуум насос", [PX, 1.8, 0.1]);

  /* ---- хэмжилт ---- */
  function plot() {
    const a = recs.filter((q) => q.b), bad = recs.filter((q) => !q.b), xy = (q) => (P.cv === "pt" ? [q.t, q.p] : [rd(1000 / (q.t + K0), 4), rd(Math.log(q.p), 4)]);
    X.plotSet(0, a.map(xy)); X.plotSet(1, bad.map(xy));
  }
  function chart() {
    if (P.cv === "pt") {
      X.chartCfg({ x: "t, °C", y: "p, кПа", type: "scatter", fit: false, xr: null, yr: [0, 110], lines: [{ y: rd(pa(), 1), n: "агаарын даралт", c: "#64748b" }],
        series: [{ n: "Буцалсан", c: "#e11d48" }, { n: "Буцлаагүй", c: "#94a3b8" }, { n: isUnk() ? "Лавлах муруй (нууц)" : "Антуан (лавлах)", c: "#2563eb" }] });
      const c = []; if (!isUnk()) { const t1 = tsat(10), t2 = tsat(106); for (let k = 0; k <= 70; k++) { const tt = t1 + (t2 - t1) * k / 70; c.push([rd(tt, 2), rd(psat(tt), 3)]); } }
      X.plotSet(2, c);
    } else X.chartCfg({ x: "1000/T, К⁻¹", y: "ln(p / кПа)", type: "scatter", fit: true, xr: null, yr: null, lines: [], series: [{ n: "Буцалсан", c: "#e11d48" }, { n: "Буцлаагүй", c: "#94a3b8" }] });
    plot();
  }
  function progress() {
    const a = valid(); if (a.length) X.step(1); if (a.length >= 5) X.step(2); if (fitV()) X.step(3); if (a.some((q) => Math.abs(q.p - pa()) <= 0.6)) X.step(4);
  }
  const rowOf = (q) => [q.p, q.t, rd(q.t + K0, 2), rd(1000 / (q.t + K0), 4), rd(Math.log(q.p), 4),
    q.b ? (q.f ? "бумбалзаж байна" : "буцалж байна") + (q.v ? "" : ", датчик шингэнд") : "буцлаагүй"];
  function del() {
    if (!recs.length) { X.note("Устгах заалт алга", true); return; }
    recs.pop(); X.clearRows(); for (const q of recs) X.row(rowOf(q));
    plot(); X.note("Сүүлийн заалтыг устгав");
  }
  function rec() {
    if (recs.length >= 30) { X.note("Хүснэгт дүүрсэн (30 цэг)", true); return; }
    const r = subR(seed, ++nrec), p = Math.round((pr + r.g() * 0.05) * 10) / 10, t = Math.round((Tread() + r.g() * 0.04) * 10) / 10, b = boil ? 1 : 0;
    const q = { p, t, b, v: P.probe === "liq" ? 0 : 1, c: P.chips ? 1 : 0, f: b && flash > 0 ? 1 : 0 };
    recs.push(q); X.row(rowOf(q));
    if (!b) X.note("Шингэн буцлаагүй байхад бүртгэв — энэ цэг шулуунд орохгүй", true);
    else if (Math.abs(Tv - tsat(pr)) > 0.3 && P.probe !== "liq") X.note("Анхаар: уурын бүсийн температур хараахан тогтворжоогүй (буцаах цагираг дээш гартал хүлээ)", true);
    plot(); progress();
  }
  function summary() {
    const a = valid(), f = fitV(), ps = a.map((q) => q.p), spanP = ps.length ? Math.max(...ps) - Math.min(...ps) : 0;
    const tm = a.length ? a.reduce((s, q) => s + q.t, 0) / a.length : NaN, ref = Number.isFinite(tm) ? dHA(tm) : NaN, tnRef = tsat(101.325);
    const amb = a.some((q) => Math.abs(q.p - pa()) <= 0.6), probeOk = recs.length >= 3 && recs.every((q) => q.v && q.b);
    let idTxt = "";
    if (f) { let best = null; for (const k of LK) { const q = LIQ[k], d = Math.abs(f.tn - q[5]) / 8 + Math.abs(f.dH - dHA(tm, q)) / 3; if (!best || d < best.d) best = { k, d }; }
      idTxt = isUnk() ? ` Таны өгөгдөлд хамгийн ойр: <b>${esc(LIQ[best.k][0])}</b>; үл мэдэгдэх шингэн нь <b>${esc(Lq()[0])}</b> ${best.k === key() ? "✓" : "✗"}.` : ""; }
    const G = grade("Уурын даралтын дүгнэлт", [
      [a.length >= 5, 15, `≥ 5 буцалсан цэг (${a.length})`],
      [spanP >= 40, 10, `Даралтын муж ≥ 40 кПа (${nf(spanP, 1)} кПа)`],
      [probeOk, 15, "Бүх заалтыг буцалж байхад, датчик уурын бүсэд байхад авсан"],
      [!!f && f.r2 >= 0.995, 10, `ln p – 1/T шулуун: R² = ${f ? nf(f.r2, 4) : "—"}`],
      [!!f && Math.abs(f.dH - ref) / ref <= 0.05, 20, `ΔH<sub>ууршилт</sub> = ${f ? nf(f.dH, 1) : "—"} кЖ/моль (лавлах ${nf(ref, 1)} кЖ/моль, t̄ = ${nf(tm, 0)} °C)`],
      [!!f && Math.abs(f.tn - tnRef) <= 1.5, 15, `Хэвийн буцлах цэг (шулуунаас) ${f ? nf(f.tn, 1) : "—"} °C (лавлах ${nf(tnRef, 1)} °C)`],
      [amb, 10, `Агаарын даралтад (${nf(pa(), 1)} кПа) буцлах цэгийг шууд хэмжсэн`],
      [recs.length > 0 && recs.every((q) => q.c) && bumps === 0, 5, "Буцлах чулуу хэрэглэж бумбалзалтгүй ажилласан"],
    ], `<p>${f ? `Орон нутгийн (${nf(pa(), 1)} кПа) буцлах цэг шулуунаас ${nf(f.tl, 1)} °C. Трутоны харьцаа ΔH/T<sub>б</sub> = ${nf(f.dH * 1000 / (f.tn + K0), 0)} Ж/(моль·К) ` +
      "(ердийн шингэнд 85–88; устөрөгчийн холбоотой ус, спиртэд их). " : ""}${isUnk() ? "" : `Лавлах: ${esc(Lq()[0])} — ΔH = ${Lq()[4]} кЖ/моль (буцлах цэгт), T<sub>б</sub> = ${Lq()[5]} °C. `}` +
      `ΔH температур өсөхөд бага зэрэг буурдаг тул шулуун бага зэрэг муруйна.${idTxt}</p>`);
    X.result(G.html); X.step(5); return G.s;
  }

  /* ---- хөдөлгөөн ---- */
  const g6 = gate(6); let lastM = "", lastT = "", lastChip = null, lastLiq = "";
  function anim(dt, tt = 0) {
    mgM.emissiveIntensity = (+P.pw / 100) * 1.6;
    bub.set(boil ? (flash > 0 ? 1 : clamp(qL * 0.8, 0.15, 1)) : 0);
    if (lastChip !== !!P.chips) {
      lastChip = !!P.chips;
      for (let i = 0; i < 7; i++) { if (P.chips) put(chipIM, i, FX + Math.cos(i * 0.9) * 0.24, FY + 0.1, FZ + Math.sin(i * 0.9) * 0.24, 0.045); else hide(chipIM, i); }
      U(chipIM);
    }
    if (key() !== lastLiq) { lastLiq = key(); fl.setColor(Lq()[6], 0.45); }
    const nv = Math.round(NV * clamp(psat(Tl) / Math.max(1, pr), 0.04, 1));
    for (let i = 0; i < NV; i++) {
      if (i >= nv) { hide(vapIM, i); continue; }
      const q = vP[i], w = tt * 1.7 + q[3];
      put(vapIM, i, FX + q[0] + 0.05 * Math.sin(w), q[1] + 0.05 * Math.cos(w * 1.3), FZ + q[2] + 0.05 * Math.sin(w * 0.8), 0.035);
    }
    U(vapIM);
    prb.position.y = P.probe === "liq" ? PRL : PRV;
    const ri = boil ? (flash > 0 ? 1 : clamp(qL, 0.2, 1)) : 0; ringR.visible = Tv > TR + 8 && ri > 0; ringR.position.y = NK + 0.6 + 1.2 * ri;
    fan.rotation.x += dt * (ptgt() < pa() - 0.3 ? 22 : 0); knob.rotation.y = (pa() - ptgt()) * 0.05;
    if (g6(dt)) {
      const s1 = `${nf(pr, 1)} кПа`; if (s1 !== lastM) { lastM = s1; man.scr.set([s1, "абсолют"]); }
      const s2 = `${nf(Tread(), 1)} °C`; if (s2 !== lastT) { lastT = s2; td.scr.set([s2, P.probe === "liq" ? "шингэнд" : "уурт"]); }
    }
  }
  let clock = 0;

  const I = {
    title: "Шингэний ханасан уурын даралт ба Клаузиус–Клапейроны тэгшитгэл",
    goal: "Вакуум насос, буфер сав, манометрээр даралтыг тохируулж шингэний <b>буцлах температурыг</b> даралт бүрт хэмжих (динамик арга); " +
      "<b>ln p – 1/T</b> шулууны налалтаас <b>ууршилтын энтальпи</b> ΔH-ийг тодорхойлох; хэвийн (101.3 кПа) буцлах цэг ба <b>Улаанбаатарын өндөрт</b> " +
      "(≈86 кПа) буцлах цэгийг тооцоолж шууд хэмжсэнтэй харьцуулах; үл мэдэгдэх шингэнийг таних.",
    kit: ["Дугуй ёроолтой колбо 250 мл, халаах мантия, буцлах чулуу", "Буцаах хөргөгч (усан хүрэмтэй), дижитал термометр Pt100 (0.1 °C)",
      "Буфер сав, дижитал абсолют манометр 0–110 кПа (0.1 кПа)", "Хүйтэн хавх (Дьюар), хэрчээс хавхлага, вакуум насос", "Шингэн: ус, этанол, метанол, ацетон, циклогексан, н-гексан, үл мэдэгдэх",
      "Антуаны тогтмолууд, ΔH ба буцлах цэг — лавлах хүснэгт; өндрийн агаарын даралт — стандарт атмосферийн ойролцоо утга"],
    theory: "<p>Шингэний <b>ханасан уурын даралт</b> p* — шингэн ба уурын динамик тэнцвэр дэх уурын даралт; температураар экспоненциал өснө. Шингэн гаднах " +
      "даралт p*(T)-тэй тэнцэх үед <b>буцална</b>: даралтыг бууруулбал буцлах цэг буурна (динамик арга) — уул өндөрт ус 100 °C хүрэхгүй буцална.</p>" +
      "<p><b>Клаузиус–Клапейрон</b>: ln p = −ΔH<sub>ууршилт</sub>/(R·T) + C → ln p – 1/T шулууны налалт = −ΔH/R. Энд x = 1000/T тул <b>ΔH = −налалт × 8.314</b> " +
      "кЖ/моль. Хэвийн буцлах цэг — p = 101.325 кПа; Улаанбаатарт (≈1350 м, ≈86 кПа) ус ≈95.5 °C-т буцална.</p>" +
      "<p>Лавлах муруй — Антуаны тэгшитгэл lg p = A − B/(C + t) (p — мм МУБ, 1 мм МУБ = 0.1333 кПа). Трутоны дүрэм: ΔH/T<sub>б</sub> ≈ 85–88 Ж/(моль·К). " +
      "Термометрийг уурын бүсэд байрлуулна — шингэн дотор хэт халалтын (0.1–2 °C) алдаа өгнө; буцлах чулуугүй үед хэт халж бумбалзана.</p>",
    safety: "Вакуумтай ажиллахдаа <b>зөвхөн дугуй ёроолтой</b>, цууралтгүй шил хэрэглэж, хамгаалах дэлгэц ба нүдний шил хэрэглэнэ (шил дотогшоо хагарч тархах аюултай). " +
      "Битүү системийг халаахгүй — систем насос эсвэл агаарт нээлттэй байна. Шатамхай уусгагчийг (этанол, метанол, ацетон, гексан) задгай дөлгүй, халаах мантиагаар, " +
      "татах шүүгээнд; метанол хортой. Насосны өмнө хүйтэн хавх тавьж уурыг барина. Буцлах чулууг халаахаас өмнө хийнэ. Төгсгөлд халаагчийг унтрааж, хөргөөд " +
      "дараа нь агаар оруулна.",
    steps: ["Шингэн, байршлыг сонгож буцлах чулуу хийгээд халаагчийг асаа (датчик уурын бүсэд)", "Даралтыг тохируулж, буцалж, буцаах цагираг тогтсоны дараа (p, t)-г бүртгэ",
      "Даралтыг 15 кПа-аас агаарын даралт хүртэл ≥ 5 утгад өөрчилж давт", "ln p – 1/T графикаас шулууны налалтаар ΔH-ийг ол",
      "Агаарын даралтад (хавхлага бүрэн нээлттэй) буцлах цэгийг хэмжиж шулуунаас тооцоолсонтой харьцуул", "Дүгнэлт"],
    params: [
      { k: "liq", n: "Шингэн", opts: LK.map((k) => [k, LIQ[k][0]]).concat([["unk", "Үл мэдэгдэх шингэн"]]), v: "water" },
      { k: "loc", n: "Байршил (агаарын даралт)", opts: LCK.map((k) => [k, `${LOC[k][0]} — ${LOC[k][1]} кПа`]), v: "ub" },
      { k: "p", n: "Тохируулсан даралт (хавхлага)", u: "кПа", min: 15, max: 101.5, step: 0.5, v: 86 },
      { k: "pw", n: "Халаагчийн чадал", u: "%", min: 0, max: 100, step: 5, v: 60 },
      { k: "probe", n: "Датчикийн байрлал", opts: [["vap", "Уурын бүсэд (зөв)"], ["liq", "Шингэн дотор"]], v: "vap" },
      { k: "chips", n: "Буцлах чулуу", bool: true, v: true },
      { k: "cv", n: "График", opts: [["lnp", "ln p – 1000/T (Клаузиус–Клапейрон)"], ["pt", "p – t (уурын даралтын муруй)"]], v: "lnp" },
    ],
    actions: [{ k: "rec", n: "Заалт бүртгэх", icon: "rec", pri: true }, { k: "del", n: "Сүүлийн заалтыг устгах", icon: "minus" },
      { k: "vent", n: "Агаарт нээх", icon: "arrow" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "1000/T, К⁻¹", y: "ln(p / кПа)", type: "scatter", fit: true, series: [{ n: "Буцалсан" }, { n: "Буцлаагүй" }] },
    cols: ["p, кПа", "t, °C", "T, К", "1000/T, К⁻¹", "ln(p/кПа)", "Төлөв"],
    view: { pos: [-0.5, 6.6, 15.0], target: [-0.6, 2.2, 0] },
    reset() {
      seed = newSeed(); derive(); Tl = Tv = TR; pr = pa(); boil = false; flash = 0; bumps = 0; recs = []; nrec = 0; qL = 0; clock = 0;
      lastM = lastT = ""; lastChip = null; lastLiq = ""; X.clearRows(); X.result(null); chart(); anim(0);
    },
    onParam(k) {
      if (k === "cv" || k === "loc" || k === "liq") chart();
      if (k === "liq") X.note(isUnk() ? "Үл мэдэгдэх шингэн — ΔH ба буцлах цэгээр нь таниарай" : `${Lq()[0]}: колбыг шинэ шингэнээр солив`);
      if (k === "chips" && P.chips && Tl > tsat(pr) + 0.5) X.note("Халуун шингэнд буцлах чулуу хийвэл огцом буцална — эхлээд хөргөнө үү", true);
      if (k === "liq") { Tl = Tv = TR; boil = false; flash = 0; }
    },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "del") del();
      else if (k === "vent") { X.setParam("p", 101.5); X.note(`Хавхлагыг бүрэн нээв — даралт агаарын даралт (${nf(pa(), 1)} кПа) хүртэл өснө`); }
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); clock += dt;
      const pt = ptgt(); pr += (pt - pr) * ease(dt, pr > pt ? 1.1 : 0.7);
      const Tb = tsat(pr), q = (+P.pw / 100) * 1.5 - 0.012 * (Tl - TR); qL = q;
      if (flash > 0) { flash = Math.max(0, flash - dt); Tl += (Tb - Tl) * ease(dt, 0.3); boil = true; }
      else if (P.chips) {
        if (Tl > Tb + 0.3) { Tl += (Tb - Tl) * ease(dt, 0.45); boil = true; }                // даралт буурсан — огцом буцалж хөрнө
        else if (Tl >= Tb - 1e-3 && q > 0) { Tl += (Tb + 0.05 * Math.min(1, q) - Tl) * ease(dt, 0.3); boil = true; }
        else { Tl += q * dt; boil = false; if (Tl > Tb + 0.05) Tl = Tb + 0.05; }
      } else {
        Tl += q * dt; boil = false;
        if (Tl >= Tb + shMax) { flash = 1.0; bumps++; shMax = 1.5 + subR(seed, 900 + bumps)() * 2; X.note("Бумбалзлаа! Буцлах чулуугүй шингэн хэт халж огцом буцлав — цацагдах, колбо хагарах аюултай", true); }
      }
      Tv += ((boil ? Tb : Math.min(Tb, TR + (Tl - TR) * 0.82)) - Tv) * ease(dt, boil ? 1.6 : 4);
      anim(dt, clock);
    },
    read() {
      const f = fitV();
      return [["Шингэн", isUnk() ? "Үл мэдэгдэх шингэн" : Lq()[0]], ["Даралт (манометр)", nf(pr, 1), "кПа"], [`Термометр (${P.probe === "liq" ? "шингэнд" : "уурт"})`, nf(Tread(), 1), "°C"],
        ["Төлөв", flash > 0 ? "бумбалзаж байна!" : boil ? "буцалж байна" : +P.pw > 0 ? "халж байна" : "халаагч унтарсан"], ["Агаарын даралт", nf(pa(), 1), "кПа"],
        ["ΔH_ууршилт (шулуунаас)", f ? nf(f.dH, 1) : "—", f ? "кЖ/моль" : ""], ["Хэвийн буцлах цэг (шулуунаас)", f ? nf(f.tn, 1) : "—", f ? "°C" : ""]];
    },
    busy: () => +P.pw > 0 || Math.abs(pr - ptgt()) > 0.2 || Math.abs(Tl - TR) > 0.5,
    snap: () => ({ seed, Tl: rd(Tl, 4), pr: rd(pr, 4), Tv: rd(Tv, 4), boil: boil ? 1 : 0, flash: rd(flash, 3), shMax: rd(shMax, 3), bumps, nrec, recs }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = num(s.seed, 1, 4294967295, seed) >>> 0; derive();
      Tl = num(s.Tl, -20, 150, TR); pr = num(s.pr, 1, 110, pa()); Tv = num(s.Tv, -20, 150, TR); boil = !!s.boil; flash = num(s.flash, 0, 2, 0); shMax = num(s.shMax, 0.5, 6, shMax);
      bumps = Math.round(num(s.bumps, 0, 1e4, 0)); nrec = Math.round(num(s.nrec, 0, 1e6, 0));
      recs = (Array.isArray(s.recs) ? s.recs.slice(-30) : []).filter((q) => q && typeof q === "object")
        .map((q) => ({ p: num(q.p, 0.5, 120, 50), t: num(q.t, -50, 150, 20), b: q.b ? 1 : 0, v: q.v ? 1 : 0, c: q.c ? 1 : 0, f: q.f ? 1 : 0 }));
      lastM = lastT = ""; lastChip = null; lastLiq = ""; chart(); anim(0, clock);
    },
    dispose() {},
  };
  return I;
};

L.sim("cph", (X, mode, sub) => (M[mode] || M.gas)(X, sub));
})();
