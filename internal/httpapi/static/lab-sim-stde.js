/* surgalt.mn — лабораторийн хөдөлгүүр «stde»: Статистик (Герман хэлний сургалттай хөтөлбөр), ангилал «statde» — 6 горим.
   deskr    — Deskriptive Statistik: Германы 1,0–5,0 үнэлгээ ба Klausur-ын оноо, Mittelwert/Median/Modus, s, s², Quartile
              (R type 7, SPSS type 6, Tukey-Hinges), Boxplot (1,5·IQR / 3·IQR), Schiefe/Exzess (G₁, G₂), Skalenniveau, DE–MN Glossar-Quiz
   spc      — Qualitätskontrolle (автомашины эд анги): Gage R&R ANOVA (VDA 5 / AIAG MSA — %GRR, ndc), p/np/c/u Attributkarten
              (Vorlauf/Phase II), Six Sigma DPMO → σ-түвшин (1,5σ), EWMA ба tabular CUSUM жижиг шилжилт, ARL-ийн Монте-Карло
   wirt     — Wirtschafts- und Sozialstatistik: VPI Laspeyres/Paasche/Fisher ба орлуулалтын хазайлт, Arbeitslosenquote (BA ↔ ILO),
              жигнэсэн дундаж, Lorenz/Gini (шилжүүлгийн өмнө/дараа), Bevölkerungspyramide ба когорт төсөөлөл, Bundesländer ↔ Монгол
   umfrage  — Fragebogen: Codebuch (−99/−98), Plausibilitätsprüfung, Durchklicker, Umpolen, MCAR/MAR дутуу утга (listwise,
              Mittelwert-, personenbezogene импутац), Cronbachs α ба Trennschärfe, Kreuztabelle χ², Cramérs V
   software — R / Python / SPSS виртуал консол: ижил өгөгдөлд t-Test (Student, Welch, Levene) ба OLS регресс; программын анхдагч
              тохиргооны ялгаа, гаралтын нэр томьёоны сорил, DGPs/APA Ergebnisbericht угсрах
   prozess  — Versuchsplanung (DoE): 2^k ба 2^(k−p) (Auflösung III/IV, Vermengung), Randomisierung ба дрифт, Haupteffekte,
              Wechselwirkungen, Pareto (t ба Lenth PSE), Zentralpunkte (муруйлт), Taguchi S/N, хариуны гадаргуу, Bestätigungslauf
   Бүх өгөгдөл — seed-тэй синтетик «сургалтын өгөгдөл» (бодит статистикийн ойролцоо, хувиргасан). UI монгол; герман нэр томьёо
   монгол орчуулгатай хос; виртуал туслах «Lina» (Sprite хөөс) DE + MN зөвлөмж өгнө. Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд.
   Нэгж: 1 = 1 дм (ширээн дээрх диорама). Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц;
   санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
// герман бичлэг: аравтын таслал, «−»; nz — тэгийг эхэнд бичихгүй (p = ,016 — SPSS, DGPs)
const de = (v, d = 2, nz) => { if (v == null || !Number.isFinite(v)) return "—"; let s = Math.abs(v).toFixed(d).replace(".", ","); if (nz && s.startsWith("0,")) s = s.slice(1); return (v < 0 && +s.replace(",", ".") !== 0 ? "−" : "") + s; };
const pDE = (p) => !Number.isFinite(p) ? "= —" : p < 0.001 ? "< ,001" : "= " + de(p, 3, true);
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; f.g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  // Пуассон (Кнут; том λ-д хэвийн ойролцоолол) ба бином
  f.pois = (lam) => { if (!(lam > 0)) return 0; if (lam > 40) return Math.max(0, Math.round(lam + Math.sqrt(lam) * f.g())); const Lm = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= f(); } while (p > Lm && k < 400); return k - 1; };
  f.bin = (n, p) => { let k = 0; for (let i = 0; i < n; i++) if (f() < p) k++; return k; };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const seedOf = (v, d) => { const n = Math.floor(+v); return Number.isFinite(n) && n > 0 ? n >>> 0 : d; };
const bool = (v) => v === true || v === 1;
const isLowDev = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const pick = (v, list, d) => list.includes(v) ? v : d;

/* ---------- статистикийн функцууд ---------- */
const sumA = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
const meanA = (a) => a.length ? sumA(a) / a.length : NaN;
function varA(a) { const n = a.length; if (n < 2) return NaN; const m = meanA(a); let s = 0; for (let i = 0; i < n; i++) s += (a[i] - m) ** 2; return s / (n - 1); }
const sdA = (a) => Math.sqrt(varA(a));
const sortN = (a) => Float64Array.from(a).sort();
const phi = (z) => Math.exp(-z * z / 2) / Math.sqrt(TAU);
function Phi(z) { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); }
function zInv(p) {
  p = clamp(p, 1e-12, 1 - 1e-12);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155211781];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const tail = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
// ln Γ (Ланцош), регуляржсан бүрэн бус бета I_x(a,b) (Numerical Recipes betacf), гамма P(a,x)
function lgam(x) {
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgam(1 - x);
  x -= 1; let a = c[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(TAU) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
function betacf(x, a, b) {
  const FP = 1e-300, qab = a + b, qap = a + 1, qam = a - 1; let c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-15) break;
  }
  return h;
}
function ibeta(x, a, b) { if (!(x > 0)) return 0; if (x >= 1) return 1; const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(x, a, b) / a : 1 - bt * betacf(1 - x, b, a) / b; }
function gammaP(a, x) {
  if (!(x > 0)) return 0; const gl = lgam(a);
  if (x < a + 1) { let ap = a, s = 1 / a, d = s; for (let n = 0; n < 500; n++) { ap++; d *= x / ap; s += d; if (Math.abs(d) < Math.abs(s) * 1e-15) break; } return clamp(s * Math.exp(-x + a * Math.log(x) - gl), 0, 1); }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
  return clamp(1 - Math.exp(-x + a * Math.log(x) - gl) * h, 0, 1);
}
const pT2 = (t, df) => !Number.isFinite(t) || !(df > 0) ? NaN : ibeta(df / (df + t * t), df / 2, 0.5);   // хоёр талт p
const cdfT = (t, df) => { const p = pT2(t, df) / 2; return t >= 0 ? 1 - p : p; };
const pF = (f, d1, d2) => !(f > 0) || !(d1 > 0) || !(d2 > 0) ? 1 : ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);
const pChi = (x, k) => !(x > 0) ? 1 : 1 - gammaP(k / 2, x / 2);
function tInv(p, df) { let lo = -80, hi = 80; for (let i = 0; i < 90; i++) { const m = (lo + hi) / 2; if (cdfT(m, df) < p) lo = m; else hi = m; } return (lo + hi) / 2; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 600) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; let t = String(s); if (o.mw && c.measureText(t).width > o.mw) { while (t.length > 1 && c.measureText(t + "…").width > o.mw) t = t.slice(0, -1); t += "…"; } c.fillStyle = o.c || "#0f172a"; c.fillText(t, x, y); }
// мөр таслах (measureText) — өргөнөөс хэтрэхгүй
function wrap(c, s, mw) { const out = []; let ln = ""; for (const w of String(s).split(/\s+/)) { const t = ln ? ln + " " + w : w; if (c.measureText(t).width > mw && ln) { out.push(ln); ln = w; } else ln = t; } if (ln) out.push(ln); return out; }
// канвас дээрх жижиг шугаман график: pts — [[x,y],…], bx — [x0,x1,y0,y1] мужийн хүрээ
function cplot(c, x, y, w, h, series, bx, o = {}) {
  c.strokeStyle = o.grid || "#334155"; c.lineWidth = 1; c.strokeRect(x, y, w, h);
  const sx = (v) => x + (v - bx[0]) / ((bx[1] - bx[0]) || 1) * w, sy = (v) => y + h - (clamp(v, bx[2], bx[3]) - bx[2]) / ((bx[3] - bx[2]) || 1) * h;
  for (const s of series) { if (!s.pts || !s.pts.length) continue; c.strokeStyle = s.c; c.lineWidth = s.w || 3; c.setLineDash(s.dash || []); c.beginPath(); s.pts.forEach(([a, b], i) => (i ? c.lineTo(sx(a), sy(b)) : c.moveTo(sx(a), sy(b)))); c.stroke();
    if (s.dot) { c.fillStyle = s.c; for (const [a, b] of s.pts) { c.beginPath(); c.arc(sx(a), sy(b), s.dot, 0, TAU); c.fill(); } } }
  c.setLineDash([]); return { sx, sy };
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 14, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
function mergeG(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3)); m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
// урьдчилан хуваарилсан буфертэй шугам: set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// хавтгай канвас (шошго, шкал, цаас): flat — хэвтээ
function plate(X, w, h, px, flat, o = {}) {
  const W = px, H = Math.max(16, Math.round(px * h / w)), [cv, c] = canvas(W, H), tex = ctex(cv);
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: !o.solid, toneMapped: false, depthWrite: !!o.solid })); if (flat) m.rotation.x = -Math.PI / 2; m.renderOrder = 2; (o.parent || X.g).add(m);
  return { m, c, W, H, up() { tex.needsUpdate = true; } };
}
// заагчийн цохилт: ptr.hit(obj) — сүүлийн даралтын туяагаар объектыг (InstancedMesh-ийн instanceId-тай) огтолно
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}
// ханын дэлгэц (X.screen) хүрээтэй: {mesh, set}
function wallScreen(X, w, h, x, y, z, px = 1280) {
  const scr = X.screen(w, h, { px, bg: "#0b1220" }); scr.mesh.position.set(x, y, z + 0.035); X.g.add(scr.mesh);
  X.add(X.box(w + 0.2, h + 0.2, 0.05, "#1f2937", { r: 0.5 }), x, y - h / 2 - 0.1, z); return scr;
}

/* ---------- өрөө ба виртуал туслах ---------- */
// диорама: "uni" — Германы их сургуулийн өгөгдлийн лаб/семинарын танхим (паркет), "werk" — үйлдвэрийн чанарын хяналтын өрөө (эпокси шал, шар зурвас)
function room(X, kind, sign, o = {}) {
  const wk = kind === "werk", [cv, c] = canvas(1024, 448), tex = ctex(cv), r = rng(77);
  if (wk) {
    c.fillStyle = "#8f99a3"; c.fillRect(0, 0, 1024, 448);
    for (let i = 0; i < 1400; i++) { c.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.08)"; c.fillRect(r() * 1024, r() * 448, 2, 2); }
    c.fillStyle = "#facc15"; c.fillRect(0, 30, 1024, 8); c.fillRect(0, 410, 1024, 8);
  } else {
    c.fillStyle = "#b99d72"; c.fillRect(0, 0, 1024, 448);
    for (let y = 0, k = 0; y < 448; y += 28, k++) for (let x = (k % 2) * -60; x < 1024; x += 120) { c.fillStyle = `hsl(34,${32 + r() * 12}%,${58 + r() * 9}%)`; c.fillRect(x + 1, y + 1, 118, 26); }
  }
  tex.needsUpdate = true;
  const fl = new T.Mesh(new T.PlaneGeometry(16, 7), new T.MeshStandardMaterial({ map: tex, roughness: 0.85 })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.004; fl.receiveShadow = true; X.g.add(fl);
  const wh = o.h || 4.2; X.add(X.box(16, wh, 0.12, wk ? "#cfd8e3" : "#f3f4f6", { r: 0.9 }), 0, 0, -3.5);
  X.add(X.box(16, 0.16, 0.04, wk ? "#2563eb" : "#b91c1c", { r: 0.6 }), 0, wh - 0.3, -3.42);
  if (sign) { const s = X.text(sign, { w: o.sw || 5.4, size: 44, color: "#0f172a", bg: "#ffffff" }); X.add(s, o.sx ?? -4.7, o.sy ?? wh - 0.75, -3.4); }
}
// виртуал туслах «Lina» (герман хэлтэй KI-Tutorin): дээрх хөөсөнд DE (тод) + MN мөр; товшиход дараагийн зөвлөмж
function tutor(X, x, z, tips) {
  const g = new T.Group(); g.position.set(x, 0, z); X.g.add(g);
  const wM = own(X, "#f1f5f9", { r: 0.3, m: 0.1 }), bM = own(X, "#1e3a8a", { r: 0.45 }), eM = new T.MeshBasicMaterial({ color: X.col("#22d3ee"), toneMapped: false });
  const ad = (geo, m, px, py, pz, par = g) => { const o = new T.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = true; par.add(o); return o; };
  ad(new T.CylinderGeometry(0.34, 0.42, 0.1, 28), bM, 0, 0.05, 0); ad(new T.CylinderGeometry(0.2, 0.32, 0.95, 28), wM, 0, 0.58, 0);
  const arm = ad(new T.CylinderGeometry(0.045, 0.045, 0.6, 10), wM, 0.3, 0.82, 0.08); arm.rotation.z = -0.9; arm.rotation.x = -0.4;
  const head = new T.Group(); head.position.y = 1.32; g.add(head);
  ad(new T.SphereGeometry(0.3, 28, 20), wM, 0, 0, 0, head).scale.set(1.1, 0.9, 1);
  ad(new T.SphereGeometry(0.305, 28, 12, Math.PI / 2 - 0.95, 1.9, 1.05, 0.95), own(X, "#0f172a", { r: 0.2, m: 0.3, side: true }), 0, 0, 0, head).scale.set(1.1, 0.9, 1);
  const eyes = [-0.1, 0.1].map((ex) => ad(new T.SphereGeometry(0.045, 12, 8), eM, ex, 0.02, 0.29, head));
  ad(new T.CylinderGeometry(0.012, 0.012, 0.22, 6), bM, 0, 0.36, 0, head); const ant = ad(new T.SphereGeometry(0.04, 10, 8), own(X, "#f59e0b", { e: "#f59e0b", ei: 0.8 }), 0, 0.48, 0, head);
  // цээжний тэмдэг: DE ба MN далбаа
  const [fc, f2] = canvas(128, 64), ft = ctex(fc); ["#111111", "#dd0000", "#ffce00"].forEach((cc, i) => { f2.fillStyle = cc; f2.fillRect(0, i * 21.3, 60, 21.4); });
  ["#c4272f", "#015197", "#c4272f"].forEach((cc, i) => { f2.fillStyle = cc; f2.fillRect(68 + i * 20, 0, 20, 64); }); f2.fillStyle = "#f9cf02"; f2.fillRect(73, 14, 10, 36); ft.needsUpdate = true;
  const badge = new T.Mesh(new T.PlaneGeometry(0.3, 0.15), new T.MeshBasicMaterial({ map: ft, toneMapped: false })); badge.position.set(0, 0.82, 0.255); badge.rotation.x = -0.12; g.add(badge);
  // ярианы хөөс (Sprite, CanvasTexture 1024×420)
  const [cv, c] = canvas(1024, 420), tex = ctex(cv), smat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const sp = new T.Sprite(smat); sp.center.set(0.5, 0); sp.scale.set(3.3, 3.3 * 420 / 1024, 1); sp.position.set(0, 1.78, 0); sp.raycast = () => {}; sp.renderOrder = 6; g.add(sp);
  let k = -1, last = "", list = tips || [];
  const U = { g, say(dS, mS) {
    const key = dS + "|" + mS; if (key === last) return; last = key;
    c.clearRect(0, 0, 1024, 420); rr(c, 8, 8, 1008, 356, 30); c.fillStyle = "rgba(255,255,255,0.96)"; c.fill(); c.strokeStyle = "#1e3a8a"; c.lineWidth = 6; c.stroke();
    c.beginPath(); c.moveTo(480, 362); c.lineTo(512, 414); c.lineTo(548, 362); c.closePath(); c.fillStyle = "#1e3a8a"; c.fill();
    txt(c, "Lina · KI-Tutorin (виртуал туслах)", 36, 44, { f: F(24, 800), c: "#1d4ed8" }); txt(c, "DE → MN", 988, 44, { f: F(22, 800), c: "#64748b", a: "right" });
    c.font = F(32, 800); let y = 96; for (const l of wrap(c, dS, 950).slice(0, 3)) { txt(c, l, 36, y, { f: F(32, 800), c: "#0f172a", mw: 950 }); y += 40; }
    y += 6; c.font = F(29, 600); for (const l of wrap(c, mS, 950).slice(0, Math.max(1, Math.floor((350 - y) / 36) + 1))) { if (y > 340) break; txt(c, l, 36, y, { f: F(29, 600), c: "#334155", mw: 950 }); y += 36; }
    tex.needsUpdate = true; },
    next() { if (!list.length) return; k = (k + 1) % list.length; U.say(list[k][0], list[k][1]); },
    tips(l) { list = l || []; k = -1; },
    tick(t) { head.position.y = 1.32 + 0.025 * Math.sin(t * 2.2); head.rotation.y = 0.18 * Math.sin(t * 0.7); const bl = (t % 4.2) < 0.12 ? 0.15 : 1; eyes[0].scale.y = eyes[1].scale.y = bl; ant.scale.setScalar(1 + 0.25 * Math.max(0, Math.sin(t * 5))); },
    dispose() { smat.dispose(); tex.dispose(); ft.dispose(); } };
  X.tag(g, "Lina — виртуал туслах: дарж дараагийн зөвлөмжийг (DE → MN) сонсоно", () => U.next());
  return U;
}
// Glossar хүснэгт (theory-д)
const glossHtml = (gl) => `<p><b>Glossar — нэр томьёо (DE → MN):</b></p><table style="border-collapse:collapse;font-size:12.5px;margin-bottom:6px">${gl.map(([d, m]) => `<tr><td style="padding:1px 10px 1px 0;vertical-align:top"><b>${d}</b></td><td>${m}</td></tr>`).join("")}</table>`;
const UIS = "font:600 13px/1.45 Manrope,system-ui,sans-serif;color:#1e293b";
// олон сонголттой асуулт (X.ui): товчнууд data-act="q0".."q3" → onAction
function quizUI(X, head, q, opts, done, note) {
  return X.ui(`<div style="${UIS}"><b>${esc(head)}</b><div style="margin:4px 0 6px">${esc(q)}</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px">${opts.map((o, i) => `<button type="button" class="lab-btn" data-act="q${i}"${done ? " disabled" : ""}><span>${esc(o)}</span></button>`).join("")}</div>${note ? `<div style="margin-top:6px;color:#475569">${esc(note)}</div>` : ""}</div>`);
}

const M = {};

/* ======================= deskr — Deskriptive Statistik: Klausur, Notenspiegel, Boxplot, Glossar ======================= */
const NOTEN = [1.0, 1.3, 1.7, 2.0, 2.3, 2.7, 3.0, 3.3, 3.7, 4.0, 5.0], NSCHL = [95, 90, 85, 80, 75, 70, 65, 60, 55, 50];
const noteOf = (pt) => { for (let i = 0; i < NSCHL.length; i++) if (pt >= NSCHL[i]) return NOTEN[i]; return 5.0; };
const QTN = { r7: "R type 7", s6: "SPSS (type 6)", tk: "Tukey-Hinges" };
// квартил: r7 — h = (n−1)p (R, Excel QUARTILE.INKL); s6 — h = (n+1)p (SPSS, Minitab); tk — Tukey (fivenum, boxplot.stats)
function quart(s, p, ty) {
  const n = s.length; if (!n) return NaN;
  if (ty === "tk" && p !== 0.5) { const n4 = Math.floor((n + 3) / 2) / 2, d = p < 0.5 ? n4 : n + 1 - n4; return 0.5 * (s[Math.floor(d) - 1] + s[Math.ceil(d) - 1]); }
  if (ty === "s6") { const h = (n + 1) * p, lo = Math.floor(h); if (lo < 1) return s[0]; if (lo >= n) return s[n - 1]; return s[lo - 1] + (h - lo) * (s[lo] - s[lo - 1]); }
  const h = (n - 1) * p, lo = Math.floor(h), hi = Math.min(n - 1, lo + 1); return s[lo] + (h - lo) * (s[hi] - s[lo]);
}
function kenn(a, ty) {
  const n = a.length; if (!n) return null; const s = sortN(a), m = meanA(a), sd = n > 1 ? sdA(a) : 0;
  let m2 = 0, m3 = 0, m4 = 0; for (const x of a) { const d = x - m; m2 += d * d; m3 += d * d * d; m4 += d * d * d * d; } m2 /= n; m3 /= n; m4 /= n;
  const g1 = m2 > 1e-12 ? m3 / m2 ** 1.5 : 0, g2 = m2 > 1e-12 ? m4 / (m2 * m2) - 3 : 0;
  const G1 = n > 2 ? Math.sqrt(n * (n - 1)) / (n - 2) * g1 : NaN, G2 = n > 3 ? ((n + 1) * g2 + 6) * (n - 1) / ((n - 2) * (n - 3)) : NaN;
  const cnt = new Map(); for (const x of a) { const k = Math.round(x * 10) / 10; cnt.set(k, (cnt.get(k) || 0) + 1); }
  let mx = 0; for (const c of cnt.values()) mx = Math.max(mx, c); const mods = [...cnt].filter(([, c]) => c === mx).map(([k]) => k).sort((x, y) => x - y);
  const q1 = quart(s, 0.25, ty), q3 = quart(s, 0.75, ty), md = quart(s, 0.5, "r7"), iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
  let wl = q1, wu = q3; const out = [];
  for (const x of s) { if (x >= lo && x < wl) wl = x; if (x <= hi && x > wu) wu = x; if (x < lo || x > hi) out.push({ v: x, ext: x < q1 - 3 * iqr || x > q3 + 3 * iqr }); }
  return { n, m, md, mods, mx, v: sd * sd, sd, min: s[0], max: s[n - 1], q1, q3, iqr, G1, G2, wl, wu, out };
}
const GL_DESKR = [["Mittelwert", "арифметик дундаж"], ["Median", "медиан (дундах утга)"], ["Modus", "моод (хамгийн их давтамжтай утга)"], ["Standardabweichung", "стандарт хазайлт"], ["Varianz", "дисперс (вариац)"],
  ["Spannweite", "далайц (хүрээ)"], ["Quartil", "квартил"], ["Interquartilsabstand", "квартил хоорондын зай (IQR)"], ["Schiefe", "хазгайлт (тэгш бус байдал)"], ["Wölbung, Exzess", "оройлолт, эксцесс"],
  ["Ausreißer", "хэт утга (гажиг утга)"], ["Häufigkeit", "давтамж"], ["Notenspiegel", "үнэлгээний тархалтын хүснэгт"], ["Durchfallquote", "тэнцээгүй хувь"], ["Skalenniveau", "хэмжүүрийн түвшин"],
  ["Stichprobe", "түүвэр"], ["Variationskoeffizient", "вариацын коэффициент"], ["Verteilungsfunktion", "тархалтын функц"]];
const FACH = { stat: ["Statistik I", 61, 16, 0], math: ["Mathematik für Wirtschaftswissenschaften", 67, 10, 1], emp: ["Empirische Sozialforschung", 72, 11, 0] };

M.deskr = (X) => {
  const P = X.p, HX0 = -6.6, DX = 0.62, ZG = [-2.05, -1.25], AX0 = -6.8, AX1 = 0.4, ZB = [0.7, 1.6], BY = 0.45, NMX = 2 * 204;
  const GC = ["#2563eb", "#ea580c"], GN = ["Präsenz", "Online"], GNM = ["танхим", "цахим"];
  const ptr = ptrTrack(X), g8 = gate(8), cG = GC.map((h) => X.col(h)), cFail = X.col("#dc2626"), cW = X.col("#f8fafc"), tokMap = new Int32Array(NMX), tokB = new Float32Array(NMX * 2);
  let nTok = 0, tokH = 0.14;
  let seed = 1, D = null, V = null, K = null, outl = false, dirty = true, drop = 1, prevK = null, qs = 1, qq = -1, qn = 0, qok = 0, qa = true, Q = null;
  const seenV = new Set(), seenQ = new Set(); let recOut = false;
  room(X, "uni", "Lehrstuhl für Statistik · Статистикийн тэнхим");
  const tok = imesh(X, boxG(0.46, 1, 0.46), own(X, "#ffffff", { r: 0.5 }), NMX); tok.castShadow = true;
  for (let i = 0; i < NMX; i++) { tok.setColorAt(i, cW); hide(tok, i); }
  X.tag(tok, "3D-Notenspiegel: нэг шоо = нэг оюутан (улаан — тэнцээгүй, 5,0)", () => { const h = ptr.hit(tok); if (!h || !D) return; const m = tokMap[h.instanceId], gi = (m / 10000) | 0, i = m % 10000, pt = D[gi][i]; if (pt == null) return; X.note(`${GN[gi]} (${GNM[gi]}), оюутан №${i + 1}: ${pt} Punkte → Note ${de(noteOf(pt), 1)}${pt < 50 ? " — nicht bestanden (тэнцээгүй)" : ""}`); });
  const hp = plate(X, 11 * DX, 0.5, 1024, true); hp.m.position.set(HX0 + 5 * DX, 0.012, -0.62);
  const rp = plate(X, AX1 - AX0 + 0.6, 0.62, 1024, true); rp.m.position.set((AX0 + AX1) / 2, 0.012, 2.3);
  GN.forEach((n, gi) => { X.label(`${n} (${GNM[gi]})`, [HX0 - 0.95, 0.3, ZG[gi]]); X.label(`Boxplot · ${n}`, [AX0 - 0.95, 0.75, ZB[gi]]); });
  // Boxplot: хайрцаг (Q1–Q3), медиан, whisker, дундаж (◆), хэт утга (○ / ✱)
  const cylX = new T.CylinderGeometry(0.022, 0.022, 1, 8); cylX.rotateZ(Math.PI / 2);
  const capG = new T.BoxGeometry(0.04, 0.26, 0.3), dk = own(X, "#0f172a", { r: 0.5 });
  const BP = [0, 1].map((gi) => {
    X.add(X.box(AX1 - AX0 + 0.5, 0.06, 0.66, "#e2e8f0", { r: 0.7 }), (AX0 + AX1) / 2, 0, ZB[gi]);
    const mk = (geo, m) => { const o = new T.Mesh(geo, m); o.position.set(0, BY, ZB[gi]); o.castShadow = true; X.g.add(o); return o; };
    return { box: mk(new T.BoxGeometry(1, 0.34, 0.46), own(X, GC[gi], { op: 0.62, r: 0.4 })), med: mk(new T.BoxGeometry(0.05, 0.42, 0.54), dk), wl: mk(cylX, dk), wu: mk(cylX, dk), cl: mk(capG, dk), cu: mk(capG, dk), mean: mk(new T.OctahedronGeometry(0.11), own(X, "#dc2626", { e: "#7f1d1d", ei: 0.5 })) };
  });
  const outI = imesh(X, new T.SphereGeometry(0.075, 12, 8), own(X, "#ffffff", { r: 0.4 }), 40); for (let i = 0; i < 40; i++) { outI.setColorAt(i, cW); hide(outI, i); }
  X.tag(outI, "Ausreißer (хэт утга): ○ — 1,5·IQR-аас гадна, улаан — Extremwert (3·IQR-аас гадна)");
  const scr = wallScreen(X, 7.0, 2.75, 3.9, 2.2, -3.44); X.tag(scr.mesh, "Kennzahlen-Monitor: байршил ба хэлбэлзлийн үзүүлэлт (DE / MN)");
  const tut = tutor(X, 6.7, 1.75, [["Der Median ist robust gegenüber Ausreißern.", "Медиан нь хэт утгад (Ausreißer) тэсвэртэй."], ["In Deutschland ist 1,0 die beste Note, 5,0 heißt nicht bestanden.", "Германд 1,0 — хамгийн сайн, 5,0 — тэнцээгүй."],
    ["Noten sind ordinal skaliert: Median und Modus sind angemessen.", "Үнэлгээ эрэмбэлсэн (ordinal) хэмжүүр: медиан, моод тохиромжтой."], ["R und SPSS berechnen Quartile unterschiedlich.", "R ба SPSS квартилыг өөр томьёогоор тооцдог."],
    ["Rechtsschief heißt: Mittelwert größer als Median.", "Баруун тийш хазгай: дундаж нь медианаас их."], ["Im Deutschen schreibt man ein Dezimalkomma: 2,7.", "Герман бичлэгт аравтын таслал хэрэглэнэ: 2,7."]]);

  const isN = () => P.var !== "pkt", NC = () => (isN() ? 11 : 10), qtk = () => (QTN[P.qt] ? P.qt : "r7");
  const colOf = (v) => isN() ? Math.max(0, NOTEN.indexOf(v)) : Math.min(9, Math.floor(v / 10));
  const bx = (v) => AX0 + clamp(isN() ? (v - 1) / 4 : v / 100, 0, 1) * (AX1 - AX0);
  const fx = (v, d = 2) => P.sep === "pt" ? nf(v, d) : de(v, d);
  const modS = (q) => q.mods.slice(0, 2).map((v) => fx(v, isN() ? 1 : 0)).join("; ") + (q.mods.length > 1 ? " (mehrgipflig)" : "");
  function gen() {
    const r = rng(seed), f = FACH[P.fach] || FACH.stat, n = clamp(+P.n | 0, 10, 200), sh = clamp(+P.diff || 0, -20, 20); D = [[], []];
    for (let gi = 0; gi < 2; gi++) for (let i = 0; i < n; i++) {
      let mu = f[1] + sh + (gi ? -3 : 2); const sd = f[2] * (gi ? 1.15 : 1); if (f[3] && r() < 0.38) mu -= 30;   // хоёр оргилт: бэлтгэлгүй бүлэг
      D[gi].push(clamp(Math.round(mu + sd * r.g()), 0, 100));
    }
    if (outl) D[1].push(0, 0, 2);
    drop = 0;
  }
  function compute() { V = D.map((a) => isN() ? a.map(noteOf) : a.slice()); K = V.map((a, gi) => Object.assign(kenn(a, qtk()), { fail: D[gi].filter((p) => p < 50).length / D[gi].length })); dirty = true; }
  function drawPlates() {
    const nc = NC(), c = hp.c; c.clearRect(0, 0, hp.W, hp.H); c.fillStyle = "rgba(255,255,255,0.9)"; c.fillRect(0, 0, hp.W, hp.H);
    for (let k = 0; k < nc; k++) { const x = (k + 0.5) / 11 * hp.W; txt(c, isN() ? fx(NOTEN[k], 1) : `${k * 10}–${k === 9 ? 100 : k * 10 + 9}`, x, hp.H / 2, { f: F(isN() ? 30 : 22, 800), c: (isN() ? NOTEN[k] > 4 : k < 5) ? "#b91c1c" : "#0f172a", a: "center" }); }
    hp.up();
    const R = rp.c, W = rp.W, H = rp.H, L0 = AX0 - 0.3, LW = AX1 - AX0 + 0.6, px = (xw) => (xw - L0) / LW * W; R.clearRect(0, 0, W, H); R.fillStyle = "rgba(255,255,255,0.92)"; R.fillRect(0, 0, W, H);
    R.strokeStyle = "#0f172a"; R.lineWidth = 3; R.beginPath(); R.moveTo(px(AX0), 14); R.lineTo(px(AX1), 14); R.stroke();
    const ticks = isN() ? [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] : [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    for (const t of ticks) { const x = px(bx(t)); R.beginPath(); R.moveTo(x, 6); R.lineTo(x, 26); R.stroke(); txt(R, fx(t, isN() ? 1 : 0), x, 48, { f: F(22, 700), c: "#0f172a", a: "center" }); }
    const xb = px(bx(isN() ? 4.0 : 50)); R.fillStyle = "#dc2626"; R.fillRect(xb - 2, 4, 4, 30); txt(R, isN() ? "≤ 4,0 bestanden | 5,0 nicht bestanden" : "≥ 50 Punkte bestanden", xb, H - 14, { f: F(18, 800), c: "#b91c1c", a: "center" });
    rp.up();
  }
  function draw3D() {
    const nc = NC(), cnt = [new Array(11).fill(0), new Array(11).fill(0)]; let mx = 1;
    V.forEach((a, gi) => { for (const v of a) { const k = colOf(v); cnt[gi][k]++; mx = Math.max(mx, cnt[gi][k]); } });
    tokH = Math.min(0.14, 3.0 / mx); let k = 0;
    V.forEach((a, gi) => { const lev = new Array(11).fill(0); a.forEach((v, i) => { if (k >= NMX) return; const c = colOf(v); tokB[k * 2] = lev[c] * tokH; tokB[k * 2 + 1] = c;
      tok.setColorAt(k, D[gi][i] < 50 ? cFail : cG[gi]); tokMap[k] = gi * 10000 + i; lev[c]++; k++; }); });
    nTok = k; for (; k < NMX; k++) hide(tok, k); tok.instanceColor.needsUpdate = true; placeTok();
    let no = 0;
    K.forEach((q, gi) => { const b = BP[gi], x1 = bx(q.q1), x3 = bx(q.q3), a = bx(q.wl), z = bx(q.wu);
      b.box.scale.x = Math.max(0.02, x3 - x1); b.box.position.x = (x1 + x3) / 2; b.med.position.x = bx(q.md); b.mean.position.x = bx(q.m);
      b.wl.scale.x = Math.max(0.001, x1 - a); b.wl.position.x = (a + x1) / 2; b.wu.scale.x = Math.max(0.001, z - x3); b.wu.position.x = (x3 + z) / 2; b.cl.position.x = a; b.cu.position.x = z;
      const seen = new Map(); for (const o of q.out) { if (no >= 40) break; const j = seen.get(o.v) || 0; seen.set(o.v, j + 1); put(outI, no, bx(o.v), BY + (j % 4) * 0.16, ZB[gi] + ((j / 4 | 0) % 3 - 1) * 0.15); outI.setColorAt(no, o.ext ? cFail : cW); no++; } });
    for (let i = no; i < 40; i++) hide(outI, i); outI.instanceMatrix.needsUpdate = true; outI.instanceColor.needsUpdate = true;
  }
  // шоонуудын байрлал (кадр бүрд — шинэ массив үүсгэхгүй): унах анимаци e = 1 − (1 − drop)³
  function placeTok() { const e = 1 - (1 - drop) ** 3; for (let k = 0; k < nTok; k++) { const c = tokB[k * 2 + 1], y0 = tokB[k * 2]; put(tok, k, HX0 + c * DX, y0 + (1 - e) * (1.5 + c * 0.12 + y0 * 0.15), ZG[(tokMap[k] / 10000) | 0], 1, tokH * 0.86, 1); } tok.instanceMatrix.needsUpdate = true; }
  function drawScr() {
    dirty = false; if (!K) return; const [a, b] = K, d = isN() ? 2 : 1;
    scr.set((c, W, H) => {
      txt(c, `Kennzahlen · ${(FACH[P.fach] || FACH.stat)[0]} · ${isN() ? "Note 1,0–5,0 (ordinal)" : "Punkte 0–100 (metrisch)"}`, 24, 30, { f: F(26, 800), c: "#93c5fd", mw: 880 });
      txt(c, `${QTN[qtk()]} · seed ${seed}`, W - 24, 30, { f: F(18, 600), c: "#64748b", a: "right" });
      const rows = [["n", "түүврийн хэмжээ", String(a.n), String(b.n)], ["Mittelwert x̄", "арифметик дундаж", fx(a.m, d + 1), fx(b.m, d + 1)], ["Median x̃", "медиан", fx(a.md, d), fx(b.md, d)], ["Modus", "моод", modS(a), modS(b)],
        ["Standardabweichung s", "стандарт хазайлт", fx(a.sd, d + 1), fx(b.sd, d + 1)], ["Varianz s²", "дисперс", fx(a.v, d + 1), fx(b.v, d + 1)], ["Q1 / Q3", "доод / дээд квартил", `${fx(a.q1, d)} / ${fx(a.q3, d)}`, `${fx(b.q1, d)} / ${fx(b.q3, d)}`],
        ["IQR · Spannweite", "квартил хоорондын зай · далайц", `${fx(a.iqr, d)} · ${fx(a.max - a.min, d)}`, `${fx(b.iqr, d)} · ${fx(b.max - b.min, d)}`], ["Schiefe G₁", "хазгайлт", fx(a.G1, 2), fx(b.G1, 2)], ["Exzess G₂", "эксцесс", fx(a.G2, 2), fx(b.G2, 2)],
        ["Durchfallquote", "тэнцээгүй хувь", fx(a.fail * 100, 1) + " %", fx(b.fail * 100, 1) + " %"]];
      const y0 = 92, rh = (H - y0 - 8) / rows.length;
      txt(c, "Kennzahl (DE)", 24, 64, { f: F(18, 800), c: "#94a3b8" }); txt(c, "монгол", 360, 64, { f: F(18, 800), c: "#94a3b8" });
      txt(c, `${GN[0]} (${GNM[0]})`, 1010, 64, { f: F(19, 800), c: "#93c5fd", a: "right" }); txt(c, `${GN[1]} (${GNM[1]})`, W - 24, 64, { f: F(19, 800), c: "#fdba74", a: "right" });
      rows.forEach((r, i) => { const y = y0 + rh * (i + 0.5); if (i % 2) { c.fillStyle = "#111a2e"; c.fillRect(12, y - rh / 2, W - 24, rh); }
        txt(c, r[0], 24, y, { f: F(21, 800), c: "#f8fafc", mw: 330 }); txt(c, r[1], 360, y, { f: F(19, 600), c: "#cbd5e1", mw: 420 }); txt(c, r[2], 1010, y, { f: FM(21, 700), c: "#bfdbfe", a: "right", mw: 210 }); txt(c, r[3], W - 24, y, { f: FM(21, 700), c: "#fed7aa", a: "right", mw: 230 }); });
    });
  }
  function setChart() {
    if (!K) return; const xr = isN() ? [0.8, 5.2] : [0, 100], pass = { x: isN() ? 4.0 : 50, n: "bestanden | nicht bestanden", c: "#dc2626" };
    if (P.cv === "ecdf") {
      X.chartCfg({ x: isN() ? "Note" : "Punkte", y: "F(x) — empirische Verteilungsfunktion", type: "line", series: [{ n: GN[0], c: GC[0] }, { n: GN[1], c: GC[1] }], xr, yr: [0, 1], lines: [pass], logy: false });
      V.forEach((a, gi) => { const s = sortN(a), pts = [[xr[0], 0]]; let F0 = 0; for (let i = 0; i < s.length; i++) { if (i < s.length - 1 && s[i + 1] === s[i]) continue; const F1 = (i + 1) / s.length; pts.push([s[i], F0], [s[i], +F1.toFixed(4)]); F0 = F1; } X.plotSet(gi, pts); });
      return;
    }
    X.chartCfg({ x: isN() ? "Note" : "Punkte (Klassenmitte)", y: "relative Häufigkeit, %", type: "both", series: [{ n: GN[0], c: GC[0] }, { n: GN[1], c: GC[1] }], xr, yr: null, lines: [pass], logy: false });
    V.forEach((a, gi) => { const cnt = new Array(NC()).fill(0); for (const v of a) cnt[colOf(v)]++; X.plotSet(gi, cnt.map((c, k) => [isN() ? NOTEN[k] : k * 10 + 5, +(c / a.length * 100).toFixed(1)])); });
  }
  function refresh() { compute(); drawPlates(); draw3D(); setChart(); }
  const sk = (q) => !Number.isFinite(q.G1) ? "—" : q.G1 > 0.2 ? "rechtsschief (баруун тийш хазгай)" : q.G1 < -0.2 ? "linksschief (зүүн тийш хазгай)" : "annähernd symmetrisch (бараг тэгш хэмтэй)";
  function record() {
    K.forEach((q, gi) => X.row([GN[gi], `${isN() ? "Note" : "Punkte"} · ${QTN[qtk()]}${outl && gi ? " · +Ausreißer" : ""}`, q.n, q.m, q.md, modS(q), q.sd, q.q1, q.q3, q.iqr, fin(q.G1), fin(q.G2), +(q.fail * 100).toFixed(1)]));
    X.step(1); seenQ.add(qtk()); if (seenQ.size >= 2) X.step(2); if (outl) { recOut = true; X.step(3); }
    const [a, b] = K;
    let s = `<b>${GN[0]}:</b> x̄ = ${fx(a.m)}, Median = ${fx(a.md, 1)}, s = ${fx(a.sd)}, IQR = ${fx(a.iqr)}, G₁ = ${fx(a.G1)} → ${sk(a)}. <b>${GN[1]}:</b> x̄ = ${fx(b.m)}, Median = ${fx(b.md, 1)}, s = ${fx(b.sd)}, G₁ = ${fx(b.G1)} → ${sk(b)}. Durchfallquote (тэнцээгүй): ${fx(a.fail * 100, 1)} % / ${fx(b.fail * 100, 1)} %.`;
    s += isN() ? " <i>Note — ordinal (том тоо = муу үнэлгээ): Median ба Modus-ыг тэргүүнд тайлагнана; x̄ нь «Notendurchschnitt» гэж зөвхөн ойролцоо.</i>" : " <i>Punkte — metrisch: x̄ ба s бүрэн утгатай.</i>";
    if (outl && prevK) s += ` <b>Ausreißer-ийн нөлөө (Online):</b> x̄ ${fx(prevK[1].m)} → ${fx(b.m)}, Median ${fx(prevK[1].md, 1)} → ${fx(b.md, 1)} — дундаж илүү хөдөлсөн (Median robust).`;
    X.result(s);
    tut.say(`${GN[1]}: Mittelwert ${de(b.m)}, Median ${de(b.md, 1)} — ${b.G1 > 0.2 ? "rechtsschief" : b.G1 < -0.2 ? "linksschief" : "fast symmetrisch"}.`, `Цахим бүлэг: дундаж ${de(b.m)}, медиан ${de(b.md, 1)} — ${b.G1 > 0.2 ? "баруун тийш хазгай" : b.G1 < -0.2 ? "зүүн тийш хазгай" : "бараг тэгш хэмтэй"}.`);
  }
  // Glossar-Quiz: qq-р асуулт нь (qs, qq)-оос тодорхойлогдоно — хамтрагчид ижил асуулт
  function mkQ(i) { const r = rng((qs * 7919 + i * 104729) >>> 0), dir = i % 2, a = (r() * GL_DESKR.length) | 0, pool = shuffle(GL_DESKR.map((_, j) => j).filter((j) => j !== a), r).slice(0, 3), ids = shuffle([a, ...pool], r); return { a, dir, ids, ans: ids.indexOf(a) }; }
  function quiz() {
    if (!Q) { X.ui(""); return; }
    const t = Q.dir ? `«${GL_DESKR[Q.a][1]}» — германаар аль нь вэ?` : `«${GL_DESKR[Q.a][0]}» — монголоор юу гэсэн үг вэ?`;
    quizUI(X, `Glossar-Quiz ${Math.min(qq + 1, 5)}/5 · оноо ${qok}/${qn}`, t, Q.ids.map((j) => GL_DESKR[j][Q.dir ? 0 : 1]), qa, qa ? (qn >= 5 ? "Сорил дууслаа — «Glossar-Quiz»-ээр дахин эхлүүлнэ." : "«Glossar-Quiz» — дараагийн асуулт.") : "");
  }
  function answer(k) {
    if (!Q || qa) return; qa = true; const ok = k === Q.ans, w = GL_DESKR[Q.a]; qn++; if (ok) qok++;
    tut.say(ok ? `Richtig! ${w[0]} = ${w[1]}.` : `Leider falsch. Richtig: ${w[0]}.`, ok ? `Зөв! «${w[0]}» — ${w[1]}.` : `Буруу. Зөв хариу: «${w[0]}» — ${w[1]}.`);
    if (qn >= 5) { if (qok >= 4) X.step(5); X.result(`<b>Glossar-Quiz:</b> ${qok}/5 зөв (${qok * 20} %). ${qok >= 4 ? "Шалгуур (≥ 80 %) хангасан." : "Шалгуур ≥ 80 % — дахин оролдоно уу."}`); }
    quiz();
  }
  function rebuild() { gen(); refresh(); }

  return {
    title: "Deskriptive Statistik: Notenspiegel, Lage- und Streuungsmaße, Boxplot ба DE–MN Glossar",
    goal: "Германы их сургуулийн <b>Klausur</b>-ын (Präsenz ба Online бүлэг) оноо ба 1,0–5,0 үнэлгээнд <b>Mittelwert, Median, Modus, Standardabweichung, Varianz, Quartile, Schiefe, Exzess</b>-ийг тооцож, 3D Notenspiegel ба Boxplot-оор харьцуулах; квартилын аргуудын (R, SPSS, Tukey) ялгаа, хэт утгын нөлөө, хэмжүүрийн түвшинг (Skalenniveau) тайлбарлах; герман нэр томьёог монгол орчуулгатай нь эзэмших.",
    kit: ["Klausurergebnisse — 2 бүлэг (Präsenz / Online), 10–200 оюутан, seed-тэй сургалтын өгөгдөл", "Notenschlüssel: ≥ 50 % → 4,0 (bestanden)", "3D-Notenspiegel (нэг шоо = нэг оюутан) ба 3D Boxplot", "Kennzahlen-Monitor (DE / MN)", "Lina — герман хэлтэй виртуал туслах, Glossar-Quiz"],
    theory: "<p><b>Lagemaße (байршлын үзүүлэлт):</b> x̄ = (1/n)·Σx<sub>i</sub>; Median x̃ — эрэмбэлсэн цувааны дунд утга; Modus — хамгийн их давтамжтай утга (хэд байвал «mehrgipflig»).</p>" +
      "<p><b>Streuungsmaße (хэлбэлзлийн үзүүлэлт):</b> s² = Σ(x<sub>i</sub> − x̄)²/(n − 1), s = √s², Spannweite R = x<sub>max</sub> − x<sub>min</sub>, IQR = Q<sub>3</sub> − Q<sub>1</sub>, Variationskoeffizient VK = s/x̄.</p>" +
      "<p><b>Quartile:</b> R type 7 (Excel QUARTILE.INKL): h = (n − 1)·p; SPSS type 6 (Minitab): h = (n + 1)·p; Q = x<sub>(⌊h⌋)</sub> + (h − ⌊h⌋)·(x<sub>(⌊h⌋+1)</sub> − x<sub>(⌊h⌋)</sub>). Tukey-Hinges — доод/дээд хагасын медиан (R fivenum, boxplot). Жижиг n ба давтагдсан утгад үр дүн ялгарна — тайланд аргыг заана.</p>" +
      "<p><b>Boxplot (Tukey):</b> хайрцаг Q<sub>1</sub>–Q<sub>3</sub>, дотор нь Median; Whisker — [Q<sub>1</sub> − 1,5·IQR; Q<sub>3</sub> + 1,5·IQR] доторх хамгийн алслагдсан утга; гаднах нь Ausreißer (○), 3·IQR-аас гадна Extremwert (SPSS-д ✱). ◆ — Mittelwert.</p>" +
      "<p><b>Schiefe ба Exzess</b> (SPSS, Excel SCHIEFE/KURT): g<sub>1</sub> = m<sub>3</sub>/m<sub>2</sub><sup>3/2</sup>, G<sub>1</sub> = √(n(n−1))/(n−2)·g<sub>1</sub>; g<sub>2</sub> = m<sub>4</sub>/m<sub>2</sub>² − 3, G<sub>2</sub> = (n−1)·((n+1)·g<sub>2</sub> + 6)/((n−2)(n−3)). G<sub>1</sub> &gt; 0 — rechtsschief (x̄ &gt; x̃), G<sub>2</sub> &gt; 0 — хэвийнээс оройлог.</p>" +
      "<p><b>Германы үнэлгээ:</b> 1,0–1,3 «sehr gut», 1,7–2,3 «gut», 2,7–3,3 «befriedigend», 3,7–4,0 «ausreichend», 5,0 «nicht ausreichend». Note нь эрэмбэлсэн (ordinal) — Median, Modus зохимжтой; Punkte — metrisch (харьцааны). Герман бичлэгт аравтын таслал (2,7).</p>" + glossHtml(GL_DESKR),
    safety: "Өгөгдөл — seed-тэй синтетик Klausur (сургалтын өгөгдөл). Бодит оюутны үнэлгээ бол хувийн мэдээлэл (ЕХ-ны DSGVO/GDPR, Монголын Хувь хүний мэдээлэл хамгаалах тухай хууль): нэргүйжүүлж, нэгтгэсэн хэлбэрээр (бүлэгт ≥ 5 хүн) л тайлагнана; Notenspiegel-ийг нийтлэхдээ хувь хүнийг таних боломжгүй байлгана.",
    steps: ["Notenspiegel-ийг ажиглаж хэмжүүрийн түвшинг (Skalenniveau) сонгоно: Note (ordinal) ↔ Punkte (metrisch)", "«Kennzahlen berechnen» — хоёр бүлгийн байршил, хэлбэлзлийн үзүүлэлтийг бүртгэнэ", "Quartilsmethode-г сольж (R / SPSS / Tukey) Q1, Q3, IQR-ыг харьцуулна", "Ausreißer нэмж Mittelwert ба Median-ий тэсвэрт чанарыг (robust) харьцуулна", "Empirische Verteilungsfunktion-оос Durchfallquote-г уншина", "Glossar-Quiz: 5 асуултаас ≥ 4 зөв"],
    params: [
      { k: "fach", n: "Klausur (шалгалт)", opts: [["stat", "Statistik I"], ["math", "Mathematik für Wiwi (хоёр оргилт)"], ["emp", "Empirische Sozialforschung"]], v: "stat" },
      { k: "var", n: "Merkmal (шинж)", opts: [["note", "Note 1,0–5,0 (ordinal)"], ["pkt", "Punkte 0–100 (metrisch)"]], v: "note" },
      { k: "n", n: "Оюутны тоо (бүлэг бүрт)", min: 10, max: 200, step: 5, v: 60 },
      { k: "diff", n: "Schwierigkeit (хүндрэлийн шилжилт)", u: "оноо", min: -20, max: 20, step: 1, v: 0 },
      { k: "qt", n: "Quartilsmethode (квартилын арга)", opts: [["r7", "R type 7 / Excel"], ["s6", "SPSS (type 6)"], ["tk", "Tukey-Hinges"]], v: "r7" },
      { k: "sep", n: "Dezimaltrennzeichen", opts: [["de", "Komma — 2,7 (DE)"], ["pt", "Punkt — 2.7"]], v: "de" },
      { k: "cv", n: "График", opts: [["hist", "Notenspiegel (харьцангуй давтамж)"], ["ecdf", "Empirische Verteilungsfunktion"]], v: "hist" },
    ],
    actions: [{ k: "calc", n: "Kennzahlen berechnen (бүртгэх)", pri: true, icon: "calc" }, { k: "out", n: "Ausreißer einfügen (хэт утга)", icon: "plus" }, { k: "quiz", n: "Glossar-Quiz", icon: "list" }, { k: "neu", n: "Neue Klausur (шинэ өгөгдөл)", icon: "shuffle" }],
    chart: { x: "Note", y: "relative Häufigkeit, %", type: "both", series: [{ n: "Präsenz" }, { n: "Online" }] },
    cols: ["Gruppe", "Merkmal · Methode", "n", "x̄", "Median", "Modus", "s", "Q1", "Q3", "IQR", "Schiefe G₁", "Exzess G₂", "Durchfall, %"],
    view: { pos: [0.2, 9.0, 15.4], target: [0, 1.0, -0.6] },
    reset() { seed = newSeed(); outl = false; prevK = null; recOut = false; seenV.clear(); seenQ.clear(); qs = newSeed(); qq = -1; qn = 0; qok = 0; qa = true; Q = null; X.ui(""); rebuild(); X.result(null); tut.say("Willkommen! Berechne zuerst die Kennzahlen beider Gruppen.", "Тавтай морил! Эхлээд хоёр бүлгийн үзүүлэлтийг тооцоорой."); },
    onParam(k) {
      if (!D) return;
      if (k === "cv") { setChart(); if (P.cv === "ecdf") X.step(4); return; }
      if (k === "sep") { drawPlates(); dirty = true; return; }
      if (k === "var") { seenV.add(P.var); if (seenV.size >= 1) X.step(0); tut.say(isN() ? "Noten sind ordinal: Abstände sind nicht gleich groß." : "Punkte sind metrisch: Mittelwert und s sind sinnvoll.", isN() ? "Үнэлгээ эрэмбэлсэн: зай нь тэнцүү биш." : "Оноо — харьцааны хэмжүүр: дундаж, s бүрэн утгатай."); }
      if (k === "fach" || k === "n" || k === "diff") { prevK = null; gen(); }
      refresh();
    },
    onAction(k) {
      if (!D) return;
      if (k === "calc") record();
      else if (k === "out") {
        if (outl) { X.note("Хэт утга аль хэдийн нэмэгдсэн — «Kennzahlen berechnen»-ээр харьцуулна уу"); return; }
        prevK = K; outl = true; D[1].push(0, 0, 2); drop = 0; refresh();
        X.note("Online бүлэгт 3 «nicht erschienen» (0–2 оноо, 5,0) нэмэгдлээ — Mittelwert ба Median-ий өөрчлөлтийг харьцуулна уу");
        tut.say("Achtung: drei Ausreißer! Vergleiche Mittelwert und Median.", "Анхаар: гурван хэт утга! Дундаж ба медианыг харьцуул.");
      } else if (k === "quiz") {
        if (!qa) { X.note("Эхлээд одоогийн асуултад хариулна уу"); return; }
        if (qn >= 5) { qs = (qs + 1) >>> 0; qq = -1; qn = 0; qok = 0; }
        qq++; Q = mkQ(qq); qa = false; quiz();
      } else if (k[0] === "q" && k.length === 2) answer(+k[1]);
      else if (k === "neu") { seed = newSeed(); prevK = null; outl = false; rebuild(); X.result(null); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); tut.tick(t);
      if (!K) return;
      for (const b of BP) b.mean.rotation.y += dt * 1.5;
      if (drop < 1) { drop = Math.min(1, drop + dt * 1.6); placeTok(); }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (!K) return []; const [a, b] = K;
      return [["Klausur", (FACH[P.fach] || FACH.stat)[0]], ["x̄ Präsenz / Online", `${fx(a.m)} / ${fx(b.m)}`], ["Median", `${fx(a.md, 1)} / ${fx(b.md, 1)}`], ["s", `${fx(a.sd)} / ${fx(b.sd)}`], ["IQR", `${fx(a.iqr)} / ${fx(b.iqr)}`], ["Schiefe G₁", `${fx(a.G1)} / ${fx(b.G1)}`], ["Durchfallquote", `${fx(a.fail * 100, 1)} / ${fx(b.fail * 100, 1)}`, "%"], ["Glossar-Quiz", `${qok}/${qn}`]];
    },
    busy: () => false,
    snap: () => ({ seed, outl, qs, qq, qn, qok, qa }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed), no = bool(s.outl);
      qs = seedOf(s.qs, qs); qn = clamp(+s.qn | 0, 0, 5); qok = clamp(+s.qok | 0, 0, qn); qq = clamp(+s.qq | 0, -1, 999); qa = bool(s.qa); Q = qq >= 0 ? mkQ(qq) : null; if (!Q) qa = true;
      if (ns !== seed || no !== outl || !D) { seed = ns; outl = no; rebuild(); } else refresh();
      quiz();
    },
    dispose() { ptr.off(); tut.dispose(); X.ui(""); },
  };
};

/* ======================= spc — Qualitätskontrolle: MSA (Gage R&R), Attributkarten, Six Sigma, EWMA/CUSUM ======================= */
const GL_SPC = [["Messsystemanalyse (MSA)", "хэмжих системийн шинжилгээ"], ["Wiederholpräzision (EV)", "давтагдах чанар — багажийн хэлбэлзэл"], ["Vergleichpräzision (AV)", "дахин гаргах чанар — шалгагчийн хэлбэлзэл"],
  ["Prüfer", "шалгагч (хэмжигч)"], ["Teilestreuung (PV)", "эд ангийн хэлбэлзэл"], ["Gesamtstreuung (TV)", "нийт хэлбэлзэл"], ["Anzahl unterscheidbarer Kategorien (ndc)", "ялгагдах ангиллын тоо"],
  ["fehlerhafte Einheit", "гологдол эд анги"], ["Fehler je Einheit (DPU)", "нэгжид ногдох согог"], ["Eingriffsgrenze (OEG/UEG)", "хяналтын дээд/доод хязгаар (UCL/LCL)"], ["Mittellinie", "төв шугам"],
  ["Vorlauf (Phase I)", "урьдчилсан шат — хязгаар тогтоох"], ["Prozessverschiebung", "процессын шилжилт"], ["mittlere Lauflänge (ARL)", "дохио гарах хүртэлх дундаж түүврийн тоо"], ["Fehlalarm", "хуурамч дохио"],
  ["Toleranz", "хүлцэл"], ["Ausschuss", "гологдол"], ["Nacharbeit", "засварлалт"]];
const EWO = { "0.05": 2.615, "0.1": 2.814, "0.2": 2.962, "0.4": 3.054 };   // λ → L, ARL₀ ≈ 500 (Lucas & Saccucci 1990)
const CUO = { "0.25": 8.01, "0.5": 4.77, "0.75": 3.34, "1": 2.52 };        // k → h, ARL₀ ≈ 370 (Hawkins 1993)
const KTN = { p: "p — Anteil fehlerhafter Einheiten", np: "np — Anzahl fehlerhafter Einheiten", c: "c — Fehler je Stichprobe", u: "u — Fehler je Einheit" };

M.spc = (X) => {
  const P = X.p, NP = 10, NO = 3, OPN = ["A", "B", "C"], OPC = ["#2563eb", "#16a34a", "#9333ea"], K = 25, K1 = 15, NE = 50, T0 = 25, SIG = 3, NB = 12;
  const ptr = ptrTrack(X), g8 = gate(8);
  let seed = 1, ms = null, at = null, ew = null, MA = null, rev = 0, run = false, acc = 0, bt = 0, arl = null, arlD = new Set(), dirty = true, nGrr = false;
  room(X, "werk", "Qualitätssicherung · Messraum — чанарын хяналтын өрөө", { sx: -3.3, sw: 6.2 });
  // гранит хэмжилтийн ширээ, стойк ба индикатор (Messuhr 0,001 мм), дижитал заалт
  X.add(X.box(3.4, 0.5, 2.0, "#3f4652", { r: 0.35 }), -4.6, 0, -0.3);
  X.add(X.cyl(0.07, 0.07, 1.5, "#9ca3af", { m: 0.7, r: 0.3 }), -5.6, 0.5, -0.62);
  X.add(X.box(1.2, 0.1, 0.12, "#9ca3af", { m: 0.7, r: 0.3 }), -5.05, 1.85, -0.62);
  const dial = new T.Group(); dial.position.set(-4.5, 1.55, -0.62); X.g.add(dial);
  { const body = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.08, 32), own(X, "#d1d5db", { m: 0.6, r: 0.3 })); body.rotation.x = Math.PI / 2; dial.add(body);
    const [dc, d2] = canvas(256, 256), dtx = ctex(dc); d2.fillStyle = "#ffffff"; d2.beginPath(); d2.arc(128, 128, 124, 0, TAU); d2.fill(); d2.strokeStyle = "#111827";
    for (let i = 0; i < 50; i++) { const a = i / 50 * TAU, r1 = i % 5 ? 104 : 90; d2.lineWidth = i % 5 ? 2 : 4; d2.beginPath(); d2.moveTo(128 + Math.sin(a) * r1, 128 - Math.cos(a) * r1); d2.lineTo(128 + Math.sin(a) * 120, 128 - Math.cos(a) * 120); d2.stroke(); }
    txt(d2, "0,001 mm", 128, 172, { f: F(22, 800), a: "center" }); dtx.needsUpdate = true;
    const face = new T.Mesh(new T.CircleGeometry(0.22, 32), new T.MeshBasicMaterial({ map: dtx, toneMapped: false })); face.position.z = 0.042; dial.add(face); }
  const needle = new T.Mesh(boxG(0.014, 0.19, 0.006), own(X, "#dc2626", { e: "#7f1d1d", ei: 0.4 })); needle.position.z = 0.048; dial.add(needle);
  X.add(X.cyl(0.018, 0.018, 0.72, "#e5e7eb", { m: 0.8, r: 0.2 }), -4.5, 0.59, -0.62);
  X.tag(dial, "Messuhr (индикатор, 0,001 мм) — Bremsscheibe-ийн зузааныг хэмжинэ");
  X.add(X.box(1.0, 0.44, 0.3, "#1f2937", { r: 0.4 }), -3.4, 0.5, 0.35);
  const rd = X.screen(0.9, 0.34, { px: 360, bg: "#0b1220", fg: "#7dffb2" }); rd.mesh.position.set(-3.4, 0.72, 0.505); X.g.add(rd.mesh);
  const discG = mergeG([cylG(0.36, 0.08, 0, 0, 0, 32), cylG(0.2, 0.1, 0, 0.08, 0, 24)]), partM = own(X, "#9aa1a9", { m: 0.75, r: 0.35 });
  const mp = new T.Mesh(discG, partM); mp.position.set(-4.5, 0.5, -0.35); mp.castShadow = true; mp.visible = false; X.g.add(mp);
  X.add(X.box(5.1, 0.12, 0.9, "#1e3a8a", { r: 0.6 }), -4.6, 0, 1.55);
  const tray = imesh(X, discG, partM, NP); for (let i = 0; i < NP; i++) put(tray, i, -6.85 + i * 0.5, 0.12, 1.55); tray.castShadow = true;
  X.tag(tray, "Teileablage: 10 Bremsscheiben (тоормосны диск), Dicke 28,000 mm", () => { const h = ptr.hit(tray); if (!h || !ms) return; const i = h.instanceId; X.note(`Teil ${i + 1}: жинхэнэ зузаан ≈ ${de(28 + ms.tp[i] / 1000, 4)} мм (шалгагчдад үл мэдэгдэнэ — хаалттай дугаар)`); });
  const np = plate(X, 5.1, 0.32, 640, true); np.m.position.set(-4.6, 0.13, 2.15); np.c.fillStyle = "#ffffff"; np.c.fillRect(0, 0, np.W, np.H);
  for (let i = 0; i < NP; i++) txt(np.c, String(i + 1), (0.35 + i * 0.5 + 0.06) / 5.1 * np.W, np.H / 2, { f: F(26, 800), a: "center" }); np.up();
  const figG = mergeG([cylG(0.16, 0.8, 0, 0, 0, 16, 0.22), (() => { const g = new T.SphereGeometry(0.15, 16, 12); g.translate(0, 0.98, 0); return g; })()]);
  const opM = OPC.map((h) => own(X, h, { r: 0.55, e: h, ei: 0 })), ops = opM.map((m, j) => { const o = new T.Mesh(figG, m); o.position.set(-5.7 + j * 1.1, 0, -1.8); o.castShadow = true; X.g.add(o); X.tag(o, `Prüfer ${OPN[j]} (шалгагч ${OPN[j]})`); X.label(`Prüfer ${OPN[j]}`, [-5.7 + j * 1.1, 1.42, -1.8]); return o; });
  // туузан дамжуулга, шалгах станц (камер), гологдлын сав, андон гэрэл
  X.add(X.box(6.4, 0.45, 0.8, "#334155", { r: 0.5, m: 0.3 }), 1.9, 0, 1.95); X.add(X.box(6.5, 0.03, 0.68, "#111827", { r: 0.85 }), 1.9, 0.45, 1.95);
  for (const z of [1.5, 2.4]) X.add(X.box(0.1, 1.5, 0.1, "#64748b", { m: 0.5 }), 1.6, 0, z);
  X.add(X.box(0.14, 0.12, 1.04, "#64748b", { m: 0.5 }), 1.6, 1.5, 1.95); X.add(X.box(0.3, 0.2, 0.26, "#0f172a", { r: 0.3 }), 1.6, 1.3, 1.95);
  const lampM = own(X, "#22c55e", { e: "#22c55e", ei: 0.7 }); X.add(new T.Mesh(boxG(0.5, 0.04, 0.6), lampM), 1.6, 1.25, 1.95);
  X.add(X.box(0.75, 0.6, 0.85, "#b91c1c", { r: 0.6 }), 5.55, 0, 1.95); X.label("Ausschuss (гологдол)", [5.55, 0.85, 1.95]); X.label("Prüfstation (камер)", [1.6, 1.85, 1.95]);
  const belt = imesh(X, boxG(0.32, 0.22, 0.32), own(X, "#ffffff", { r: 0.45, m: 0.25 }), NB); belt.castShadow = true;
  const cOK = X.col("#cbd5e1"), cBad = X.col("#dc2626"); for (let i = 0; i < NB; i++) { belt.setColorAt(i, cOK); put(belt, i, -1.0 + i * 0.52, 0.48, 1.95); }
  X.add(X.cyl(0.05, 0.05, 1.6, "#475569", { m: 0.5 }), -0.6, 0, -2.75);
  const AC = ["#22c55e", "#facc15", "#ef4444"], ACc = AC.map((h) => X.col(h)), am = AC.map((h) => own(X, h, { e: h, ei: 0.08, r: 0.3 }));
  am.forEach((m, i) => X.add(new T.Mesh(cylG(0.13, 0.22, 0, 0, 0, 20), m), -0.6, 1.6 + i * 0.24, -2.75)); X.label("Signalsäule (андон)", [-0.6, 2.5, -2.75]);
  const scr = wallScreen(X, 7.0, 2.7, 4.1, 2.2, -3.44); X.tag(scr.mesh, "QS-Monitor: ANOVA, Six Sigma, CUSUM");
  const tut = tutor(X, -7.2, -2.3, [["Erst das Messsystem prüfen, dann den Prozess!", "Эхлээд хэмжих системийг, дараа нь процессыг шалга!"], ["%GRR bis 10 % ist fähig, über 30 % nicht fähig.", "%GRR ≤ 10 % — тохиромжтой, > 30 % — тохиромжгүй."],
    ["ndc sollte mindestens 5 sein.", "Ялгагдах ангиллын тоо ndc ≥ 5 байх ёстой."], ["Grenzen im Vorlauf berechnen, in Phase II nur überwachen.", "Хязгаарыг урьдчилсан шатанд тогтоож, II шатанд зөвхөн хянана."],
    ["EWMA und CUSUM erkennen kleine Verschiebungen schneller.", "EWMA ба CUSUM жижиг шилжилтийг хурдан илрүүлнэ."], ["6 Sigma entspricht 3,4 Fehlern pro Million Möglichkeiten.", "6σ ≈ сая боломжид 3,4 согог (1,5σ шилжилттэй)."]]);

  const task = () => pick(P.aufg, ["msa", "attr", "ewma"], "msa"), kt = () => pick(P.kt, ["p", "np", "c", "u"], "p");
  const ewl = () => (Object.hasOwn(EWO, P.ewl) ? P.ewl : "0.1"), cuk = () => (Object.hasOwn(CUO, P.cuk) ? P.cuk : "0.5");
  const total = () => task() === "msa" ? (ms ? ms.ord.length : 0) : task() === "attr" ? K : NE;
  const tol = () => clamp(+P.tol || 100, 10, 400);
  function genMSA() {
    const r = rng(seed ^ 0x5a17), R = clamp(+P.wdh | 0, 2, 3), sP = clamp(+P.sP || 0, 0, 60), sO = clamp(+P.sO || 0, 0, 30), sE = clamp(+P.sE || 0.1, 0.1, 30), tp = [], bo = [];
    for (let i = 0; i < NP; i++) tp.push(sP * r.g()); for (let j = 0; j < NO; j++) bo.push(sO * r.g());
    const y = new Float64Array(NP * NO * R); for (let i = 0; i < NP; i++) for (let j = 0; j < NO; j++) { const ia = 0.3 * sO * r.g(); for (let k = 0; k < R; k++) y[(i * NO + j) * R + k] = tp[i] + bo[j] + ia + sE * r.g(); }
    const ord = []; for (let k = 0; k < R; k++) for (let j = 0; j < NO; j++) for (const i of shuffle([...Array(NP).keys()], r)) ord.push([i, j, k]);   // хаалттай, санамсаргүй дараалал
    ms = { R, y, tp, ord };
  }
  // хоёр хүчин зүйлийн ANOVA (Teil × Prüfer, харилцан үйлчлэлтэй); p(Wechselwirkung) > 0,25 бол нэгтгэнэ (AIAG MSA)
  function anaMSA() {
    const { R, y } = ms, p = NP, o = NO, N = p * o * R, mi = new Float64Array(p), mj = new Float64Array(o), mij = new Float64Array(p * o); let gm = 0;
    for (let i = 0; i < p; i++) for (let j = 0; j < o; j++) for (let k = 0; k < R; k++) { const v = y[(i * o + j) * R + k]; gm += v; mi[i] += v; mj[j] += v; mij[i * o + j] += v; }
    gm /= N; for (let i = 0; i < p; i++) mi[i] /= o * R; for (let j = 0; j < o; j++) mj[j] /= p * R; for (let q = 0; q < p * o; q++) mij[q] /= R;
    let SP = 0, SO = 0, SI = 0, SE = 0; for (let i = 0; i < p; i++) SP += (mi[i] - gm) ** 2; SP *= o * R; for (let j = 0; j < o; j++) SO += (mj[j] - gm) ** 2; SO *= p * R;
    for (let i = 0; i < p; i++) for (let j = 0; j < o; j++) { SI += (mij[i * o + j] - mi[i] - mj[j] + gm) ** 2; for (let k = 0; k < R; k++) SE += (y[(i * o + j) * R + k] - mij[i * o + j]) ** 2; } SI *= R;
    const dP = p - 1, dO = o - 1, dI = dP * dO, dE = p * o * (R - 1), MP = SP / dP, MO = SO / dO, MI = SI / dI, ME = Math.max(1e-12, SE / dE), pI = pF(MI / ME, dI, dE), pool = pI > 0.25;
    let s2E, s2I, s2O, s2P, FP, FO, pP, pO;
    if (pool) { const MEp = (SI + SE) / (dI + dE); s2E = MEp; s2I = 0; s2O = Math.max(0, (MO - MEp) / (p * R)); s2P = Math.max(0, (MP - MEp) / (o * R)); FP = MP / MEp; FO = MO / MEp; pP = pF(FP, dP, dI + dE); pO = pF(FO, dO, dI + dE); }
    else { s2E = ME; s2I = Math.max(0, (MI - ME) / R); s2O = Math.max(0, (MO - MI) / (p * R)); s2P = Math.max(0, (MP - MI) / (o * R)); FP = MP / MI; FO = MO / MI; pP = pF(FP, dP, dI); pO = pF(FO, dO, dI); }
    const EV = Math.sqrt(s2E), AV = Math.sqrt(s2O + s2I), GRR = Math.sqrt(s2E + s2O + s2I), PV = Math.sqrt(s2P), TV = Math.sqrt(GRR * GRR + s2P);
    const pTV = 100 * GRR / Math.max(1e-9, TV), pTol = 100 * 6 * GRR / tol(), ndc = Math.floor(1.41 * PV / Math.max(1e-9, GRR));
    const urt = pTol <= 10 && ndc >= 5 ? 0 : pTol <= 30 && ndc >= 2 ? 1 : 2;
    return { tab: [["Teil", SP, dP, MP, FP, pP], ["Prüfer", SO, dO, MO, FO, pO], ["Teil × Prüfer", SI, dI, MI, MI / ME, pI], ["Wiederholung", SE, dE, ME, NaN, NaN]], pool, pI, EV, AV, GRR, PV, TV, pTV, pTol, ndc, urt, s2: [s2P, s2O, s2I, s2E] };
  }
  const URT = [["fähig (geeignet)", "тохиромжтой"], ["bedingt fähig", "нөхцөлтэй тохиромжтой"], ["nicht fähig", "тохиромжгүй"]];
  function sixS(dpu, ofe) { const dpmo = dpu / ofe * 1e6; return { dpu, dpmo, sg: zInv(1 - clamp(dpmo / 1e6, 1e-9, 0.999999)) + 1.5, fpy: Math.exp(-dpu) }; }
  function genAttr() {
    const r = rng(seed ^ 0xa771), t = kt(), ns = clamp(+P.ns | 0, 10, 600), dpo = clamp(+P.dpo || 0.1, 0.01, 50) / 1000, ofe = clamp(+P.ofe | 0, 1, 60), sh = clamp(+P.sh || 1, 1, 4), smp = [];
    for (let i = 0; i < K; i++) { const lu = ofe * dpo * (i >= K1 ? sh : 1), n = t === "p" || t === "u" ? Math.round(ns * (0.7 + 0.6 * r())) : ns;
      smp.push({ n, x: t === "p" || t === "np" ? r.bin(n, 1 - Math.exp(-lu)) : r.pois(n * lu) }); }
    let sx = 0, sn = 0; for (let i = 0; i < K1; i++) { sx += smp[i].x; sn += smp[i].n; } const cb = sx / Math.max(1, sn);
    let first = -1, fa = 0;
    for (let i = 0; i < K; i++) { const s = smp[i], n = s.n; let v, cl, sd;
      if (t === "p") { v = s.x / n; cl = cb; sd = Math.sqrt(cb * (1 - cb) / n); } else if (t === "np") { v = s.x; cl = n * cb; sd = Math.sqrt(n * cb * (1 - cb)); }
      else if (t === "c") { v = s.x; cl = n * cb; sd = Math.sqrt(cl); } else { v = s.x / n; cl = cb; sd = Math.sqrt(cb / n); }
      s.v = v; s.cl = cl; s.ucl = cl + 3 * sd; s.lcl = Math.max(0, cl - 3 * sd); s.sd = sd; s.out = v > s.ucl + 1e-12 || (s.lcl > 0 && v < s.lcl - 1e-12);
      if (s.out) { if (i < K1) fa++; else if (first < 0) first = i; } }
    const dpuOf = (a, b) => { let x = 0, n = 0; for (let i = a; i < b; i++) { x += smp[i].x; n += smp[i].n; } const q = x / Math.max(1, n); return t === "p" || t === "np" ? -Math.log(Math.max(1e-9, 1 - q)) : q; };
    at = { t, smp, cb, first, fa, ofe, s1: sixS(dpuOf(0, K1), ofe), s2: sixS(dpuOf(K1, K), ofe), dpoT: dpo * 1e6 };
  }
  function genEw() {
    const r = rng(seed ^ 0xe3a1), lam = +ewl(), Lw = EWO[ewl()], kc = +cuk(), h = CUO[cuk()], dl = clamp(+P.dl || 0, 0, 3), n = clamp(+P.nsg | 0, 1, 5), sx = SIG / Math.sqrt(n);
    const pts = []; let z = 0, cp = 0, cm = 0, w = 1; const det = { E: -1, C: -1, S: -1 }, fa = { E: 0, C: 0, S: 0 };
    for (let t = 1; t <= NE; t++) { const xb = (t > T0 ? dl * SIG : 0) + sx * r.g(); z = lam * xb + (1 - lam) * z; w *= (1 - lam) * (1 - lam); const u = Lw * sx * Math.sqrt(lam / (2 - lam) * (1 - w));
      cp = Math.max(0, xb / sx - kc + cp); cm = Math.max(0, -xb / sx - kc + cm); const sE = Math.abs(z) > u, sC = cp > h || cm > h, sS = Math.abs(xb) > 3 * sx;
      pts.push({ t, xb, z, u, cp, cm, sE, sC, sS });
      for (const [k, s] of [["E", sE], ["C", sC], ["S", sS]]) if (s) { if (t <= T0) fa[k]++; else if (det[k] < 0) det[k] = t - T0; } }
    ew = { pts, det, fa, lam, Lw, kc, h, dl, n, sx };
  }
  function simARL() {
    const lam = +ewl(), Lw = EWO[ewl()], kc = +cuk(), h = CUO[cuk()], n = clamp(+P.nsg | 0, 1, 5), dl = clamp(+P.dl || 0, 0, 3), d = dl * Math.sqrt(n), runs = isLowDev() ? 200 : 400, CAP = 3000;
    const r = rng((seed ^ 0x77aa ^ Math.round(dl * 100)) >>> 0); let sE = 0, sC = 0, sS = 0;
    for (let q = 0; q < runs; q++) { let z = 0, cp = 0, cm = 0, w = 1, fE = 0, fC = 0, fS = 0;
      for (let t = 1; t <= CAP && !(fE && fC && fS); t++) { const x = d + r.g(); z = lam * x + (1 - lam) * z; w *= (1 - lam) * (1 - lam);
        if (!fE && Math.abs(z) > Lw * Math.sqrt(lam / (2 - lam) * (1 - w))) fE = t; cp = Math.max(0, x - kc + cp); cm = Math.max(0, -x - kc + cm); if (!fC && (cp > h || cm > h)) fC = t; if (!fS && Math.abs(x) > 3) fS = t; }
      sE += fE || CAP; sC += fC || CAP; sS += fS || CAP; }
    arl = { dl, n, runs, E: sE / runs, C: sC / runs, S: sS / runs, St: 1 / Math.max(1e-12, 1 - Phi(3 - d) + Phi(-3 - d)) }; arlD.add(dl > 0 ? 1 : 0); if (arlD.size >= 2) X.step(5);
  }
  function regen(keep) {
    const full = keep && total() > 0 && rev >= total(); genMSA(); genAttr(); genEw(); MA = anaMSA(); arl = null;
    rev = full ? total() : 0; run = false; X.act("run", { on: false, n: "Messung starten (эхлүүлэх)" }); upd();
  }
  // илэрсэн хэсгээр 3D, график, дэлгэцийг шинэчилнэ
  function upd() { lastRd = -1; setChart(); draw3D(); dirty = true; }
  function setChart() {
    const tk = task(), R = rev;
    if (tk === "msa") {
      X.chartCfg({ x: "Teil Nr. (эд анги)", y: "Abweichung von 28,000 mm, µm", type: "scatter", series: OPN.map((n, j) => ({ n: `Prüfer ${n}`, c: OPC[j] })), xr: [0.5, 10.5], yr: null, lines: [{ y: tol() / 2, n: "OGW (дээд хүлцэл)", c: "#dc2626" }, { y: -tol() / 2, n: "UGW (доод хүлцэл)", c: "#dc2626" }], logy: false });
      const S = [[], [], []]; for (let q = 0; q < Math.min(R, ms.ord.length); q++) { const [i, j, k] = ms.ord[q]; S[j].push([i + 1 + (j - 1) * 0.18, +ms.y[(i * NO + j) * ms.R + k].toFixed(2)]); }
      S.forEach((s, j) => X.plotSet(j, s)); return;
    }
    if (tk === "attr") {
      const t = at.t, yl = t === "p" ? "p — Anteil fehlerhaft" : t === "np" ? "np — Anzahl fehlerhaft" : t === "c" ? "c — Fehler je Stichprobe" : "u — Fehler je Einheit";
      X.chartCfg({ x: "Stichprobe (түүвэр)", y: yl, type: "line", series: [{ n: t + "-Wert", c: "#0f172a" }, { n: "OEG (UCL)", c: "#dc2626" }, { n: "Mittellinie", c: "#16a34a" }, { n: "UEG (LCL)", c: "#f97316" }], xr: [1, K], yr: null, lines: [{ x: K1 + 0.5, n: "Vorlauf | Phase II", c: "#f59e0b" }], logy: false });
      const s = at.smp, f = (v) => +v.toFixed(5); X.plotSet(0, s.slice(0, R).map((q, i) => [i + 1, f(q.v)])); X.plotSet(1, s.map((q, i) => [i + 1, f(q.ucl)])); X.plotSet(2, s.map((q, i) => [i + 1, f(q.cl)])); X.plotSet(3, s.map((q, i) => [i + 1, f(q.lcl)])); return;
    }
    X.chartCfg({ x: "Teilgruppe t", y: "Abweichung von Ø 12,009 mm, µm", type: "line", series: [{ n: "EWMA z", c: "#2563eb" }, { n: "OEG", c: "#dc2626" }, { n: "UEG", c: "#dc2626" }, { n: "x̄ (Messwert)", c: "#94a3b8" }], xr: [1, NE], yr: null, lines: [{ x: T0 + 0.5, n: "Verschiebung δ", c: "#f59e0b" }, { y: 0, n: "Sollwert", c: "#16a34a" }], logy: false });
    const p = ew.pts.slice(0, R), f = (v) => +v.toFixed(3); X.plotSet(0, p.map((q) => [q.t, f(q.z)])); X.plotSet(1, ew.pts.map((q) => [q.t, f(q.u)])); X.plotSet(2, ew.pts.map((q) => [q.t, f(-q.u)])); X.plotSet(3, p.map((q) => [q.t, f(q.xb)]));
  }
  let lastRd = -1;
  function draw3D() {
    const tk = task(); let st = 0, cur = null;
    if (tk === "msa") {
      const q = rev > 0 && rev <= ms.ord.length && (run || rev < ms.ord.length) ? ms.ord[rev - 1] : null;
      for (let i = 0; i < NP; i++) if (q && q[0] === i) hide(tray, i); else put(tray, i, -6.85 + i * 0.5, 0.12, 1.55); tray.instanceMatrix.needsUpdate = true;
      mp.visible = !!q; for (let j = 0; j < NO; j++) { opM[j].emissiveIntensity = q && q[1] === j ? 0.45 : 0; ops[j].position.y = q && q[1] === j ? 0.08 : 0; }
      const v = q ? ms.y[(q[0] * NO + q[1]) * ms.R + q[2]] : 0; needle.rotation.z = -clamp(v / 50, -0.98, 0.98) * Math.PI;
      const rk = rev * 8 + (run ? 4 : 0); if (rk !== lastRd) { lastRd = rk; rd.set(q ? [`Prüfer ${OPN[q[1]]} · Teil ${q[0] + 1}`, `${de(28 + v / 1000, 4)} mm`] : [rev >= total() ? "MSA abgeschlossen" : "bereit (бэлэн)", "—"]); }
    } else {
      mp.visible = false; for (let j = 0; j < NO; j++) { opM[j].emissiveIntensity = 0; ops[j].position.y = 0; }
      for (let i = 0; i < NP; i++) put(tray, i, -6.85 + i * 0.5, 0.12, 1.55); tray.instanceMatrix.needsUpdate = true;
      if (tk === "attr") { cur = rev > 0 ? at.smp[Math.min(K, rev) - 1] : null; st = cur ? (cur.out ? 2 : cur.v > cur.cl + 2 * cur.sd ? 1 : 0) : 0; }
      else { cur = rev > 0 ? ew.pts[Math.min(NE, rev) - 1] : null; st = cur ? (cur.sE || cur.sC ? 2 : Math.abs(cur.z) > 0.66 * cur.u ? 1 : 0) : 0; }
      const rk = rev * 8 + (tk === "attr" ? 1 : 2); if (rk !== lastRd) { lastRd = rk; rd.set(cur ? (tk === "attr" ? [`Stichprobe ${Math.min(K, rev)}: n = ${cur.n}`, `${at.t} = ${at.t === "p" || at.t === "u" ? de(cur.v, 4) : cur.v}`] : [`t = ${cur.t}: x̄ = ${de(12.009 + cur.xb / 1000, 4)}`, `EWMA ${de(cur.z, 2)} µm`]) : ["bereit (бэлэн)", "—"]); }
    }
    for (let i = 0; i < 3; i++) am[i].emissiveIntensity = i === st ? 1.4 : 0.06; lampM.emissive.copy(ACc[st]);
    // туузан дээрх эд анги: одоогийн түүврийн гологдлын хувиар улаан
    const nb = tk === "attr" && cur ? Math.min(NB, cur.x > 0 ? Math.max(1, Math.round(cur.x / cur.n * NB * 4)) : 0) : tk === "ewma" && cur && (cur.sE || cur.sC) ? 2 : 0;
    for (let i = 0; i < NB; i++) { let x = -1.0 + ((i * 0.52 + bt * 1.3) % (NB * 0.52)); put(belt, i, x, 0.48, 1.95); belt.setColorAt(i, x > 1.6 && i % NB < nb ? cBad : cOK); }
    belt.instanceMatrix.needsUpdate = true; belt.instanceColor.needsUpdate = true;
  }
  const DM = ["Define", "Measure", "Analyze", "Improve", "Control"];
  function head(c, W, ph, t) { txt(c, t, 24, 30, { f: F(25, 800), c: "#93c5fd", mw: 760 }); let x = W - 24; for (let i = DM.length - 1; i >= 0; i--) { c.font = F(17, 800); const w = c.measureText(DM[i]).width + 18; x -= w + 6; rr(c, x, 14, w, 32, 8); c.fillStyle = ph.includes(i) ? "#2563eb" : "#1e293b"; c.fill(); txt(c, DM[i], x + w / 2, 30, { f: F(17, 800), c: ph.includes(i) ? "#ffffff" : "#64748b", a: "center" }); } }
  function drawScr() {
    dirty = false; const tk = task(), done = rev >= total();
    scr.set((c, W, H) => {
      if (tk === "msa") {
        head(c, W, [1], "MSA Verfahren 2 · Gage R&R (ANOVA) · Bremsscheibe 28 ± " + de(tol() / 2000, 3) + " mm");
        if (!done) { txt(c, `Messung ${rev}/${total()} — 10 Teile × 3 Prüfer × ${ms.R} Wiederholungen`, 24, 110, { f: F(26, 700), c: "#e2e8f0" }); txt(c, "Messreihenfolge zufällig, Teilenummern verdeckt (хаалттай, санамсаргүй дараалал)", 24, 160, { f: F(21, 600), c: "#94a3b8" }); return; }
        const A = MA, cx = [24, 330, 400, 560, 690, 850]; ["Streuungsursache", "SS", "df", "MS", "F", "p"].forEach((h, i) => txt(c, h, cx[i], 76, { f: F(18, 800), c: "#94a3b8", a: i ? "right" : "left" }));
        A.tab.forEach((r, k) => { const y = 108 + k * 32; txt(c, r[0], 24, y, { f: F(19, 700), c: "#f8fafc" }); [r[1], r[2], r[3], r[4], r[5]].forEach((v, i) => txt(c, i === 1 ? String(v) : i === 4 ? (Number.isFinite(v) ? de(v, 3) : "") : Number.isFinite(v) ? de(v, 2) : "", cx[i + 1], y, { f: FM(19, 700), c: k === 2 && A.pool ? "#64748b" : "#e2e8f0", a: "right" })); });
        txt(c, A.pool ? `p(Wechselwirkung) = ${de(A.pI, 3)} > 0,25 → mit Wiederholung gepoolt (нэгтгэсэн)` : `p(Wechselwirkung) = ${de(A.pI, 3)} ≤ 0,25 → Wechselwirkung beibehalten`, 24, 244, { f: F(18, 600), c: "#fbbf24", mw: 860 });
        const rows = [["EV — Wiederholpräzision", A.EV], ["AV — Vergleichpräzision", A.AV], ["GRR", A.GRR], ["PV — Teilestreuung", A.PV], ["TV — Gesamtstreuung", A.TV]];
        rows.forEach(([n, v], k) => { const y = 290 + k * 30; txt(c, n, 24, y, { f: F(19, 700), c: "#cbd5e1" }); txt(c, de(v, 2) + " µm", 470, y, { f: FM(19, 700), c: "#f8fafc", a: "right" }); txt(c, de(100 * v * v / (A.TV * A.TV), 1) + " %", 600, y, { f: FM(18, 600), c: "#94a3b8", a: "right" }); });
        const col = ["#22c55e", "#facc15", "#ef4444"][A.urt]; rr(c, 900, 84, W - 924, H - 108, 16); c.fillStyle = "#111a2e"; c.fill(); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
        txt(c, "%GRR (TV)", 924, 120, { f: F(20, 700), c: "#94a3b8" }); txt(c, de(A.pTV, 1) + " %", W - 40, 120, { f: FM(24, 800), c: "#f8fafc", a: "right" });
        txt(c, "%GRR (Toleranz)", 924, 168, { f: F(20, 700), c: "#94a3b8" }); txt(c, de(A.pTol, 1) + " %", W - 40, 168, { f: FM(24, 800), c: "#f8fafc", a: "right" });
        txt(c, "ndc", 924, 216, { f: F(20, 700), c: "#94a3b8" }); txt(c, String(A.ndc), W - 40, 216, { f: FM(24, 800), c: A.ndc >= 5 ? "#86efac" : "#fca5a5", a: "right" });
        txt(c, URT[A.urt][0], 924, 290, { f: F(26, 800), c: col, mw: W - 960 }); txt(c, URT[A.urt][1], 924, 330, { f: F(21, 600), c: "#e2e8f0", mw: W - 960 }); txt(c, "VDA 5 / AIAG MSA: ≤ 10 % · ≤ 30 % · > 30 %", 924, 380, { f: F(16, 600), c: "#64748b", mw: W - 950 });
        return;
      }
      if (tk === "attr") {
        const a = at; head(c, W, [2, 4], `${KTN[a.t]} · Six Sigma`);
        const sx = (i) => 40 + i / (K - 1) * 760, lo = Math.min(...a.smp.map((q) => q.lcl)), hi = Math.max(...a.smp.map((q) => Math.max(q.ucl, q.v))) * 1.08 || 1, sy = (v) => 380 - (v - lo) / ((hi - lo) || 1) * 300;
        c.fillStyle = "#1e293b"; c.fillRect(sx(K1 - 0.5), 70, sx(K - 1) + 10 - sx(K1 - 0.5), 320); c.strokeStyle = "#334155"; c.strokeRect(30, 70, 780, 320);
        for (const [key, col] of [["ucl", "#ef4444"], ["cl", "#22c55e"], ["lcl", "#f97316"]]) { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); a.smp.forEach((q, i) => (i ? c.lineTo(sx(i), sy(q[key])) : c.moveTo(sx(i), sy(q[key])))); c.stroke(); }
        c.strokeStyle = "#e2e8f0"; c.lineWidth = 3; c.beginPath(); a.smp.slice(0, rev).forEach((q, i) => (i ? c.lineTo(sx(i), sy(q.v)) : c.moveTo(sx(i), sy(q.v)))); c.stroke();
        a.smp.slice(0, rev).forEach((q, i) => { c.fillStyle = q.out ? "#ef4444" : "#e2e8f0"; c.beginPath(); c.arc(sx(i), sy(q.v), q.out ? 9 : 5, 0, TAU); c.fill(); });
        txt(c, "Vorlauf (Phase I)", sx(3), 90, { f: F(17, 700), c: "#94a3b8" }); txt(c, "Phase II", sx(K1 + 1), 90, { f: F(17, 700), c: "#fbbf24" });
        const L1 = [["DPU (Vorlauf / Phase II)", `${de(a.s1.dpu, 4)} / ${de(a.s2.dpu, 4)}`], ["DPMO", `${grp(a.s1.dpmo)} / ${grp(a.s2.dpmo)}`], ["Sigma-Niveau (+1,5σ)", `${de(a.s1.sg, 2)} / ${de(a.s2.sg, 2)} σ`], ["Ausbeute FPY = e^(−DPU)", `${de(a.s1.fpy * 100, 2)} / ${de(a.s2.fpy * 100, 2)} %`],
          ["Fehlalarme im Vorlauf", String(a.fa)], ["erstes Signal in Phase II", rev > K1 && a.first >= 0 && rev > a.first ? `Stichprobe ${a.first + 1}` : rev >= K ? "keins (дохиогүй)" : "…"]];
        L1.forEach(([n, v], k) => { const y = 92 + k * 52; txt(c, n, 840, y, { f: F(18, 700), c: "#94a3b8", mw: W - 860 }); txt(c, v, W - 24, y + 22, { f: FM(21, 800), c: "#f8fafc", a: "right", mw: W - 860 }); });
        return;
      }
      const e = ew; head(c, W, [4], `EWMA (λ = ${de(e.lam, 2)}, L = ${de(e.Lw, 3)}) · CUSUM (k = ${de(e.kc, 2)}, h = ${de(e.h, 2)}) · Bohrung Ø 12H7`);
      const p = e.pts.slice(0, rev), hmax = Math.max(e.h * 1.6, ...p.map((q) => Math.max(q.cp, q.cm)));
      const { sx, sy } = cplot(c, 30, 70, 780, 320, [{ pts: p.map((q) => [q.t, q.cp]), c: "#ef4444" }, { pts: p.map((q) => [q.t, q.cm]), c: "#3b82f6" }, { pts: [[1, e.h], [NE, e.h]], c: "#fbbf24", w: 2, dash: [10, 6] }], [1, NE, 0, hmax]);
      c.strokeStyle = "#f59e0b"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(T0 + 0.5), 70); c.lineTo(sx(T0 + 0.5), 390); c.stroke();
      txt(c, "C⁺ (дээш)", 44, 92, { f: F(18, 800), c: "#fca5a5" }); txt(c, "C⁻ (доош)", 170, 92, { f: F(18, 800), c: "#93c5fd" }); txt(c, `H = ${de(e.h, 2)}`, 790, sy(e.h) - 14, { f: F(17, 800), c: "#fbbf24", a: "right" });
      const dS = (k) => rev <= T0 ? "…" : e.det[k] >= 0 && rev >= T0 + e.det[k] ? `${e.det[k]} Teilgruppen` : rev >= NE ? "nicht erkannt" : "…";
      const L2 = [[`Verschiebung δ = ${de(e.dl, 2)} σ, n = ${e.n}`, ""], ["Erkennung EWMA", dS("E")], ["Erkennung CUSUM", dS("C")], ["Erkennung Shewhart (3σ)", dS("S")], ["Fehlalarme (t ≤ 25) E/C/S", `${e.fa.E} / ${e.fa.C} / ${e.fa.S}`],
        ["ARL (Monte-Carlo)", arl ? `E ${de(arl.E, 1)} · C ${de(arl.C, 1)} · S ${de(arl.S, 1)}` : "—"]];
      L2.forEach(([n, v], k) => { const y = 92 + k * 52; txt(c, n, 840, y, { f: F(18, 700), c: k ? "#94a3b8" : "#fbbf24", mw: W - 860 }); if (v) txt(c, v, W - 24, y + 22, { f: FM(20, 800), c: "#f8fafc", a: "right", mw: W - 860 }); });
    });
  }
  function complete() {
    const tk = task();
    if (tk === "msa") { const A = MA; X.step(0); if (A.urt === 2) { nGrr = true; X.step(1); }
      X.result(`<b>Gage R&R (ANOVA, ${ms.R} Wdh.):</b> EV ${de(A.EV, 2)} µm, AV ${de(A.AV, 2)} µm, GRR ${de(A.GRR, 2)} µm, PV ${de(A.PV, 2)} µm → <b>%GRR ${de(A.pTV, 1)} %</b> (Gesamtstreuung), <b>${de(A.pTol, 1)} %</b> (Toleranz ${tol()} µm), ndc = ${A.ndc}. Urteil: <b>${URT[A.urt][0]}</b> (${URT[A.urt][1]}). ${A.EV > A.AV ? "Голлох эх үүсвэр — багаж (EV): бэхэлгээ, хэмжих хүч, индикаторын нарийвчлалыг шалгана." : "Голлох эх үүсвэр — шалгагч (AV): ажлын заавар, сургалт, хэмжих цэгийг нэгтгэнэ."}`);
      tut.say(`Messsystem ${URT[A.urt][0]}: %GRR ${de(A.pTol, 1)} %, ndc ${A.ndc}.`, `Хэмжих систем — ${URT[A.urt][1]}: %GRR ${de(A.pTol, 1)} %, ndc = ${A.ndc}.`); }
    else if (tk === "attr") { const a = at; if (a.first >= 0) X.step(2);
      X.result(`<b>${KTN[a.t]}:</b> Mittellinie (Vorlauf) ${a.t === "p" || a.t === "u" ? de(a.cb, 5) : de(a.t === "np" || a.t === "c" ? a.smp[0].cl : a.cb, 2)}; Fehlalarme im Vorlauf: ${a.fa}; ${a.first >= 0 ? `Phase II-д шилжилтийг <b>${a.first + 1}-р түүвэрт</b> илрүүлэв` : "Phase II-д дохио гараагүй (шилжилт бага эсвэл n жижиг — илрүүлэх чадал бага)"}. <b>Six Sigma:</b> DPMO ${grp(a.s1.dpmo)} → ${de(a.s1.sg, 2)} σ (Vorlauf), ${grp(a.s2.dpmo)} → ${de(a.s2.sg, 2)} σ (Phase II); тохируулсан DPO ${de(a.dpoT, 0)} ppm.`);
      tut.say(a.first >= 0 ? `Signal in Stichprobe ${a.first + 1}: Ursache suchen und abstellen!` : "Kein Signal – Prozess beherrscht?", a.first >= 0 ? `${a.first + 1}-р түүвэрт дохио: шалтгааныг олж арилга!` : "Дохио алга — процесс тогтвортой юу, эсвэл карт мэдрэмж багатай юу?"); }
    else { const e = ew; if (e.dl > 0 && rev >= NE) X.step(4);
      X.result(`<b>δ = ${de(e.dl, 2)} σ (n = ${e.n}):</b> илрүүлэх хугацаа — EWMA ${e.det.E >= 0 ? e.det.E : "—"}, CUSUM ${e.det.C >= 0 ? e.det.C : "—"}, Shewhart ${e.det.S >= 0 ? e.det.S : "—"} Teilgruppen; хуурамч дохио (t ≤ 25): ${e.fa.E}/${e.fa.C}/${e.fa.S}. Жижиг шилжилтэд (δ ≤ 1σ) EWMA ба CUSUM хуримтлагдсан мэдээллээр хурдан илрүүлнэ; том шилжилтэд Shewhart хангалттай.`);
      tut.say(e.det.E >= 0 && (e.det.S < 0 || e.det.E < e.det.S) ? "EWMA war schneller als Shewhart." : "Vergleiche die Lauflängen mit der ARL-Simulation.", e.det.E >= 0 && (e.det.S < 0 || e.det.E < e.det.S) ? "EWMA нь Shewhart-аас хурдан илрүүлэв." : "Гүйлтийн уртыг ARL симуляцаар харьцуул."); }
  }
  function record() {
    const tk = task(); if (rev < total()) { X.note("Эхлээд хэмжилт/түүврийг дуусгана уу («Sofort auswerten»)"); return; }
    if (tk === "msa") { const A = MA; X.row(["MSA Verfahren 2", `σE ${de(+P.sE, 1)}, σO ${de(+P.sO, 1)}, σP ${de(+P.sP, 0)} µm; r ${ms.R}`, `EV ${de(A.EV, 2)} / AV ${de(A.AV, 2)} µm`, `%GRR(TV) ${de(A.pTV, 1)} %`, `%GRR(T) ${de(A.pTol, 1)} %`, `ndc ${A.ndc}`, URT[A.urt][0]]); X.step(0); if (A.urt === 2) X.step(1); }
    else if (tk === "attr") { const a = at; X.row([`${a.t}-Karte`, `n ${P.ns}, DPO ${de(+P.dpo, 1)} ‰, OFE ${a.ofe}, ×${de(+P.sh, 1)}`, `CL ${de(a.cb, 5)}`, `DPMO ${grp(a.s1.dpmo)} → ${grp(a.s2.dpmo)}`, `σ ${de(a.s1.sg, 2)} → ${de(a.s2.sg, 2)}`, `Signal ${a.first >= 0 ? "#" + (a.first + 1) : "—"}`, a.first >= 0 ? "Phase II: nicht beherrscht" : "beherrscht"]); X.step(3); }
    else { const e = ew; X.row(["EWMA / CUSUM", `λ ${de(e.lam, 2)}, k ${de(e.kc, 2)}, δ ${de(e.dl, 2)}σ, n ${e.n}`, `EWMA ${e.det.E >= 0 ? e.det.E : "—"}`, `CUSUM ${e.det.C >= 0 ? e.det.C : "—"}`, `Shewhart ${e.det.S >= 0 ? e.det.S : "—"}`, arl ? `ARL E/C/S ${de(arl.E, 1)}/${de(arl.C, 1)}/${de(arl.S, 1)}` : "ARL —", `Fehlalarm ${e.fa.E}/${e.fa.C}/${e.fa.S}`]); if (e.dl > 0) X.step(4); }
  }

  return {
    title: "Qualitätskontrolle: Gage R&R (VDA 5), Attributkarten, Six Sigma ба EWMA/CUSUM — автомашины эд анги",
    goal: "Автомашины эд ангийн үйлдвэрийн чанарын хяналтын өрөөнд: <b>Messsystemanalyse Verfahren 2</b> (10 эд анги × 3 шалгагч × r давталт, ANOVA) — %GRR, ndc-ээр хэмжих системийг үнэлэх; <b>p, np, c, u Attributkarten</b>-ын хязгаарыг Vorlauf-аас тогтоож Phase II-ийн шилжилтийг илрүүлэх, <b>DPMO → σ-түвшин</b> (1,5σ шилжилт) тооцох; <b>EWMA ба CUSUM</b>-аар жижиг шилжилтийг илрүүлж ARL-ийг Монте-Карлогоор харьцуулах.",
    kit: ["Granit-Messtisch, Messuhr 0,001 mm, дижитал заалт", "10 Bremsscheiben (тоормосны диск, 28 мм), 3 Prüfer (A, B, C)", "Förderband ба камертай Prüfstation, Ausschuss-сав", "Signalsäule (андон), QS-Monitor", "Lina — виртуал туслах (DE–MN)"],
    theory: "<p><b>Gage R&R (ANOVA):</b> σ²<sub>E</sub> = MS<sub>E</sub>; σ²<sub>TP</sub> = (MS<sub>TP</sub> − MS<sub>E</sub>)/r; σ²<sub>P</sub> = (MS<sub>Prüfer</sub> − MS<sub>TP</sub>)/(n<sub>T</sub>·r); σ²<sub>T</sub> = (MS<sub>Teil</sub> − MS<sub>TP</sub>)/(n<sub>P</sub>·r). p(TP) &gt; 0,25 бол харилцан үйлчлэлийг давталттай нэгтгэнэ. EV = σ<sub>E</sub>, AV = √(σ²<sub>P</sub> + σ²<sub>TP</sub>), GRR = √(EV² + AV²), TV = √(GRR² + PV²).</p>" +
      "<p><b>Шалгуур</b> (AIAG MSA 4, VDA 5 / Bosch Heft 10 «Verfahren 2»): %GRR = 100·GRR/TV эсвэл 100·6·GRR/T; ≤ 10 % — fähig, 10–30 % — bedingt, &gt; 30 % — nicht fähig; ndc = ⌊1,41·PV/GRR⌋ ≥ 5.</p>" +
      "<p><b>Attributkarten</b> (ISO 7870-2): p: p̄ ± 3√(p̄(1−p̄)/n<sub>i</sub>); np: np̄ ± 3√(np̄(1−p̄)); c: c̄ ± 3√c̄; u: ū ± 3√(ū/n<sub>i</sub>); UEG &lt; 0 → 0. Хязгаарыг Vorlauf (Phase I, 15 түүвэр)-аас тогтоож, Phase II-д хянана.</p>" +
      "<p><b>Six Sigma:</b> DPU = согог/нэгж, DPMO = DPU/OFE·10⁶, σ-түвшин = Φ⁻¹(1 − DPMO/10⁶) + 1,5 (урт хугацааны 1,5σ шилжилт); 3,4 DPMO ≈ 6σ, 233 ≈ 5σ, 6 210 ≈ 4σ, 66 807 ≈ 3σ. p-картад DPU ≈ −ln(1 − p̄) (Пуассон). DMAIC: Define → Measure → Analyze → Improve → Control.</p>" +
      "<p><b>EWMA:</b> z<sub>t</sub> = λx̄<sub>t</sub> + (1−λ)z<sub>t−1</sub>, хязгаар ± L·σ<sub>x̄</sub>√(λ/(2−λ)·(1 − (1−λ)<sup>2t</sup>)). <b>CUSUM:</b> C⁺<sub>t</sub> = max(0, z<sub>t</sub> − k + C⁺<sub>t−1</sub>), C⁻<sub>t</sub> = max(0, −z<sub>t</sub> − k + C⁻<sub>t−1</sub>), дохио C &gt; h (z — стандартчилсан x̄). (λ, L) ба (k, h)-г ARL₀ ≈ 500 / 370 байхаар сонгосон (Lucas–Saccucci, Hawkins; Montgomery). Shewhart: ARL = 1/P(|Z + δ√n| &gt; 3).</p>" + glossHtml(GL_SPC),
    safety: "Өгөгдөл — seed-тэй синтетик сургалтын өгөгдөл. Хэмжилтийн өрөөнд 20 ± 1 °C (ISO 1), эд анги ба багажийг тэнцвэржүүлсний дараа хэмжинэ; гранит ширээг цэвэр байлгаж, индикаторыг унагаахгүй. Туузан дамжуулгын ойролцоо ороох аюул — хамгаалалтын хашаа, яаралтай зогсоох товч (Not-Halt), нарийн бүсэд бээлий хориглоно.",
    steps: ["MSA Verfahren 2 хийж %GRR ба ndc-г VDA 5 / AIAG шалгуураар үнэлнэ", "σ_E эсвэл σ_O-г өсгөж хэмжих систем «nicht fähig» болох нөхцөлийг олно", "Attributkarte-ын Vorlauf хязгаараар Phase II-ийн шилжилтийг илрүүлнэ", "Six Sigma: DPMO ба σ-түвшинг бүртгэнэ", "EWMA, CUSUM ба Shewhart-ын илрүүлэх хугацааг харьцуулна (δ > 0)", "ARL-Simulation: δ = 0 (хуурамч дохио) ба δ > 0-ийг харьцуулна"],
    params: [
      { k: "aufg", n: "Aufgabe (даалгавар)", opts: [["msa", "MSA Verfahren 2 — Gage R&R"], ["attr", "Attributkarte + Six Sigma"], ["ewma", "EWMA / CUSUM — kleine Verschiebung"]], v: "msa" },
      { k: "sE", n: "MSA: Wiederholstreuung σ_E (багаж)", u: "µm", min: 0.5, max: 12, step: 0.5, v: 2.5 },
      { k: "sO", n: "MSA: Prüferstreuung σ_O (шалгагч)", u: "µm", min: 0, max: 12, step: 0.5, v: 2 },
      { k: "sP", n: "MSA: Teilestreuung σ_P (эд анги)", u: "µm", min: 2, max: 30, step: 1, v: 12 },
      { k: "tol", n: "MSA: Toleranz T", u: "µm", min: 20, max: 200, step: 10, v: 100 },
      { k: "wdh", n: "MSA: Wiederholungen r", min: 2, max: 3, step: 1, v: 2 },
      { k: "kt", n: "Attributkarte (картын төрөл)", opts: Object.entries(KTN), v: "p" },
      { k: "ns", n: "Stichprobenumfang n", u: "ш", min: 20, max: 500, step: 10, v: 200 },
      { k: "dpo", n: "Fehler je Möglichkeit (DPO)", u: "‰", min: 0.1, max: 20, step: 0.1, v: 2 },
      { k: "ofe", n: "Fehlermöglichkeiten je Einheit (OFE)", min: 1, max: 50, step: 1, v: 10 },
      { k: "sh", n: "Verschiebung ab Stichprobe 16", u: "×", min: 1, max: 3, step: 0.1, v: 2 },
      { k: "ewl", n: "EWMA λ (L, ARL₀ ≈ 500)", opts: [["0.05", "λ = 0,05; L = 2,615"], ["0.1", "λ = 0,10; L = 2,814"], ["0.2", "λ = 0,20; L = 2,962"], ["0.4", "λ = 0,40; L = 3,054"]], v: "0.1" },
      { k: "cuk", n: "CUSUM k (h, ARL₀ ≈ 370)", opts: [["0.25", "k = 0,25; h = 8,01"], ["0.5", "k = 0,5; h = 4,77"], ["0.75", "k = 0,75; h = 3,34"], ["1", "k = 1,0; h = 2,52"]], v: "0.5" },
      { k: "dl", n: "Verschiebung δ (t > 25)", u: "σ", min: 0, max: 2, step: 0.05, v: 0.75 },
      { k: "nsg", n: "Teilgruppengröße n (x̄)", min: 1, max: 5, step: 1, v: 1 },
    ],
    actions: [{ k: "run", n: "Messung starten (эхлүүлэх)", pri: true, icon: "play" }, { k: "fast", n: "Sofort auswerten (шууд)", icon: "zap" }, { k: "arl", n: "ARL-Simulation (Монте-Карло)", icon: "chart" }, { k: "rec", n: "Protokollieren (бүртгэх)", icon: "rec" }, { k: "neu", n: "Neue Daten (шинэ seed)", icon: "shuffle" }],
    chart: { x: "Teil Nr.", y: "Abweichung, µm", type: "scatter", series: [{ n: "Prüfer A" }, { n: "Prüfer B" }, { n: "Prüfer C" }] },
    cols: ["Aufgabe (даалгавар)", "Einstellung (тохиргоо)", "Ergebnis 1", "Ergebnis 2", "Ergebnis 3", "Ergebnis 4", "Urteil (дүгнэлт)"],
    view: { pos: [-0.2, 8.8, 14.8], target: [-0.4, 1.0, -0.4] },
    reset() { seed = newSeed(); arlD.clear(); nGrr = false; bt = 0; regen(false); X.result(null); tut.say("Willkommen im Messraum! Starte die Messsystemanalyse.", "Хэмжилтийн өрөөнд тавтай морил! MSA-г эхлүүлээрэй."); },
    onParam(k) {
      if (!ms) return;
      if (k === "aufg") { rev = 0; run = false; X.act("run", { on: false }); arl = null; upd(); tut.next(); return; }
      regen(true); if (rev >= total() && total()) complete();
    },
    onAction(k) {
      if (!ms) return;
      if (k === "run") { if (run) { run = false; X.act("run", { on: false, n: "Messung fortsetzen (үргэлжлүүлэх)" }); return; } if (rev >= total()) rev = 0; run = true; acc = 0; X.act("run", { on: true, n: "Pause (түр зогсоох)" }); upd(); }
      else if (k === "fast") { run = false; rev = total(); X.act("run", { on: false, n: "Messung starten (эхлүүлэх)" }); upd(); complete(); }
      else if (k === "arl") { if (task() !== "ewma") { X.setParam("aufg", "ewma"); rev = NE; run = false; } simARL(); upd(); X.row(["ARL-Simulation", `δ ${de(arl.dl, 2)}σ, n ${arl.n}, ${arl.runs} Läufe`, `EWMA ${de(arl.E, 1)}`, `CUSUM ${de(arl.C, 1)}`, `Shewhart ${de(arl.S, 1)}`, `Theorie S ${de(arl.St, 1)}`, arl.dl > 0 ? "ARL₁ (илрүүлэх)" : "ARL₀ (хуурамч дохио)"]);
        X.result(`<b>ARL (${arl.runs} гүйлт, δ = ${de(arl.dl, 2)} σ, n = ${arl.n}):</b> EWMA ${de(arl.E, 1)}, CUSUM ${de(arl.C, 1)}, Shewhart ${de(arl.S, 1)} (онол ${de(arl.St, 1)}). ${arl.dl > 0 ? "ARL₁ бага байх тусам шилжилтийг хурдан илрүүлнэ." : "ARL₀ — хуурамч дохио хоорондын дундаж; их байх нь сайн."}`); }
      else if (k === "rec") record();
      else if (k === "neu") { seed = newSeed(); regen(false); X.result(null); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); tut.tick(t); if (!ms) return;
      if (run) { const iv = task() === "msa" ? 0.14 : task() === "attr" ? 0.45 : 0.2; acc += dt; bt += dt; let ch = false;
        while (acc >= iv && rev < total()) { acc -= iv; rev++; ch = true; }
        if (rev >= total()) { run = false; X.act("run", { on: false, n: "Messung starten (эхлүүлэх)" }); upd(); complete(); } else if (ch) { setChart(); dirty = true; }
        draw3D(); }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (!ms) return []; const tk = task();
      if (tk === "msa") return [["Messung", `${Math.min(rev, total())}/${total()}`], ["%GRR (TV / T)", rev >= total() ? `${de(MA.pTV, 1)} / ${de(MA.pTol, 1)}` : "—", "%"], ["ndc", rev >= total() ? MA.ndc : "—"], ["Urteil", rev >= total() ? URT[MA.urt][0] : "—"]];
      if (tk === "attr") return [["Stichprobe", `${rev}/${K}`], ["Karte", at.t], ["DPMO (Vorlauf)", grp(at.s1.dpmo)], ["Sigma-Niveau", de(at.s1.sg, 2), "σ"], ["Signal", at.first >= 0 && rev > at.first ? `#${at.first + 1}` : "—"]];
      const q = ew.pts[Math.max(0, Math.min(NE, rev) - 1)]; return [["Teilgruppe", `${rev}/${NE}`], ["EWMA z", rev ? de(q.z, 2) : "—", "µm"], ["C⁺ / C⁻", rev ? `${de(q.cp, 2)} / ${de(q.cm, 2)}` : "—"], ["ARL E/C/S", arl ? `${de(arl.E, 0)}/${de(arl.C, 0)}/${de(arl.S, 0)}` : "—"]];
    },
    busy: () => run,
    snap: () => ({ seed, rev, run }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed);
      if (ns !== seed || !ms) { seed = ns; regen(false); }
      rev = clamp(+s.rev | 0, 0, total()); run = bool(s.run) && rev < total(); X.act("run", { on: run }); upd();
    },
    dispose() { ptr.off(); tut.dispose(); },
  };
};

/* ======================= wirt — Wirtschafts- und Sozialstatistik: VPI, Arbeitslosenquote, Gini, Bevölkerungspyramide ======================= */
// [Kürzel, Name, Spalte, Zeile (tile-карт), Einwohner Mio, Arbeitslosenquote BA %, BIP je Einwohner Tsd €] — ойролцоо сургалтын утга (≈ 2023), seed-ээр ±5 % хувиргана
const BL = [["SH", "Schleswig-Holstein", 2, 0, 2.95, 5.4, 38], ["MV", "Mecklenburg-Vorpommern", 3, 0, 1.63, 7.6, 33], ["HB", "Bremen", 1, 1, 0.69, 10.3, 53], ["HH", "Hamburg", 2, 1, 1.89, 7.2, 77], ["BB", "Brandenburg", 3, 1, 2.57, 5.9, 35], ["BE", "Berlin", 4, 1, 3.78, 9.1, 48],
  ["NW", "Nordrhein-Westfalen", 0, 2, 18.1, 7.2, 45], ["NI", "Niedersachsen", 1, 2, 8.1, 5.6, 41], ["ST", "Sachsen-Anhalt", 2, 2, 2.19, 7.2, 33], ["SN", "Sachsen", 3, 2, 4.09, 5.8, 36],
  ["RP", "Rheinland-Pfalz", 0, 3, 4.16, 5.0, 41], ["HE", "Hessen", 1, 3, 6.39, 5.2, 52], ["TH", "Thüringen", 2, 3, 2.13, 5.8, 33], ["SL", "Saarland", 0, 4, 0.99, 6.7, 39], ["BW", "Baden-Württemberg", 1, 4, 11.2, 3.9, 54], ["BY", "Bayern", 2, 4, 13.4, 3.4, 56]];
const MNG = { bev: 3.5, alq: 5.6, bip: 5.4 };   // Монгол (сургалтын ойролцоо): хүн ам, ажиллах хүчний судалгааны (ILO) ажилгүйдэл, ДНБ/хүн (мян. €)
// Warenkorb: [DE, MN, нэгж, үнэ 2020 €, тоо хэмжээ q₀ (өрх/жил), Energie?]
const VG = [["Brot", "талх", "кг", 3.2, 60, 0], ["Milch", "сүү", "л", 0.95, 80, 0], ["Miete", "түрээс", "м²·сар", 8.6, 840, 0], ["Strom", "цахилгаан", "кВт·ц", 0.32, 2500, 1], ["Kraftstoff", "шатахуун", "л", 1.35, 900, 1], ["Bekleidung", "хувцас", "ш", 38, 14, 0]];
const YRS = [2020, 2021, 2022, 2023, 2024, 2025], MNCPI = [2.3, 7.4, 13.2, 7.9, 6.6, 7.0];   // Монголын ХҮИ-ийн жилийн өсөлт, % (сургалтын ойролцоо)
const AGEP = { de: [4.7, 4.6, 4.5, 4.5, 5.2, 5.7, 6.6, 6.4, 6.1, 5.8, 7.0, 8.2, 7.4, 6.3, 5.1, 4.0, 4.4, 3.2], mn: [10.0, 10.6, 9.2, 7.6, 6.6, 7.0, 8.2, 8.4, 7.2, 6.0, 5.2, 4.4, 3.6, 2.5, 1.5, 1.0, 0.6, 0.4] };   // 5 насны бүлгийн хувь (0–4 … 85+)
const POPT = { de: 84.4, mn: 3.5 }, S5DE = [0.9985, 0.9993, 0.9993, 0.9988, 0.9985, 0.9982, 0.9975, 0.9965, 0.995, 0.992, 0.987, 0.979, 0.967, 0.95, 0.92, 0.865, 0.77, 0.42];
const LN = { de: "Deutschland", mn: "Mongolei" }, LNM = { de: "Герман", mn: "Монгол" };
const GL_WIRT = [["Verbraucherpreisindex (VPI)", "хэрэглээний үнийн индекс (ХҮИ)"], ["Warenkorb", "хэрэглээний сагс"], ["Wägungsschema", "жингийн бүтэц"], ["Basisjahr", "суурь он"], ["Messzahl", "үнийн харьцангуй индекс"],
  ["Teuerungsrate, Inflation", "үнийн өсөлт, инфляц"], ["Arbeitslosenquote", "ажилгүйдлийн түвшин"], ["Erwerbspersonen", "ажиллах хүч"], ["Erwerbslose (ILO)", "ажилгүй (ОУХБ-ын тодорхойлолт)"], ["gewichteter Mittelwert", "жигнэсэн дундаж"],
  ["Lorenzkurve", "Лоренцын муруй"], ["Gini-Koeffizient", "Джинигийн коэффициент"], ["Umverteilung", "дахин хуваарилалт"], ["Bevölkerungspyramide", "хүн амын нас-хүйсийн пирамид"], ["Altenquotient", "ахмадын ачааллын коэффициент"],
  ["Jugendquotient", "хүүхэд залуучуудын ачааллын коэффициент"], ["Medianalter", "насны медиан"], ["Geburtenziffer (TFR)", "нийлбэр төрөлтийн коэффициент"], ["Bundesland", "холбооны муж"]];

M.wirt = (X) => {
  const P = X.p, CX0 = -7.3, CZ0 = -2.5, CS = 0.82, ptr = ptrTrack(X), g8 = gate(8);
  let seed = 1, Dd = null, V = null, A = null, Gi = null, Py = null, GS = { de: { s: 0.8, t: 0.3, f: 1.35 }, mn: { s: 0.7, t: 0.12, f: 2.6 } }, dirty = true, ana = 0, seenDef = new Set(), vSeen = new Set();
  room(X, "uni", "Lehrstuhl für Wirtschafts- und Sozialstatistik · Эдийн засаг, нийгмийн статистик", { sx: -3.6, sw: 7.2 });
  // Bundesländer tile-карт (16 багана) + Deutschland ба Монголын тавцан
  const mp = plate(X, 4.1, 4.1, 512, true, { solid: true }); mp.m.position.set(-5.66, 0.012, -0.86);
  { const c = mp.c, px = (x) => (x - (CX0 - CS / 2)) / 4.1 * 512, pz = (z) => (z - (CZ0 - CS / 2)) / 4.1 * 512; c.fillStyle = "#e0f2fe"; c.fillRect(0, 0, 512, 512);
    for (const b of BL) { const x = CX0 + b[2] * CS, z = CZ0 + b[3] * CS; c.fillStyle = "#ffffff"; c.fillRect(px(x - 0.38), pz(z - 0.38), 0.76 / 4.1 * 512, 0.76 / 4.1 * 512); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.strokeRect(px(x - 0.38), pz(z - 0.38), 0.76 / 4.1 * 512, 0.76 / 4.1 * 512); txt(c, b[0], px(x), pz(z + 0.29), { f: F(18, 800), c: "#0f172a", a: "center" }); }
    txt(c, "Bundesländer (tile-карт)", 256, 498, { f: F(18, 800), c: "#1e3a8a", a: "center" }); mp.up(); }
  const tiles = imesh(X, boxG(0.54, 1, 0.54), own(X, "#ffffff", { r: 0.5 }), 16); tiles.castShadow = true;
  X.tag(tiles, "Bundesland: дарж утгыг харна", () => { const h = ptr.hit(tiles); if (!h || !V) return; const i = h.instanceId, b = BL[i], d = Dd.bl[i]; X.note(`${b[1]} (${b[0]}): ${de(d.pop, 2)} сая хүн, Arbeitslosenquote ${de(quote(i), 1)} % (${P.def === "ilo" ? "ILO" : "BA"}), BIP/EW ${de(d.bip, 1)} мян. € — сургалтын утга`); });
  const pedG = boxG(0.7, 1, 0.7), pedD = new T.Mesh(pedG, own(X, "#1f2937", { r: 0.5 })), pedM = new T.Mesh(pedG, own(X, "#c4272f", { r: 0.5 }));
  pedD.position.set(-2.75, 0, -1.2); pedM.position.set(-2.75, 0, 0.4); X.g.add(pedD); X.g.add(pedM); X.tag(pedD, "Deutschland gesamt (жигнэсэн)"); X.tag(pedM, "Монгол (сургалтын ойролцоо утга)");
  const topD = new T.Object3D(), topM = new T.Object3D(); topD.position.y = topM.position.y = 1.04; pedD.add(topD); pedM.add(topM); const lD = X.label("D", topD), lM = X.label("MN", topM);
  // VPI: Warenkorb тавиур — тунгалаг = 2020 он, өнгөт = тайлант он
  const gV = new T.Group(); X.g.add(gV); const VC = ["#d97706", "#e5e7eb", "#64748b", "#facc15", "#0ea5e9", "#a855f7"];
  { const b = new T.Mesh(boxG(5.4, 0.1, 1.0), own(X, "#92400e", { r: 0.7 })); b.position.set(1.0, 0, -0.9); gV.add(b); }
  const vBox = VC.map((h, i) => { const m = new T.Mesh(boxG(0.5, 1, 0.5), own(X, h, { r: 0.45 })); m.position.set(-1.2 + i * 0.88, 0.1, -0.9); m.castShadow = true; gV.add(m);
    const gh = new T.Mesh(boxG(0.6, 1, 0.6), own(X, "#ffffff", { op: 0.22 })); gh.position.copy(m.position); gh.scale.y = 1.0; gV.add(gh); X.tag(m, `${VG[i][0]} (${VG[i][1]}) — тунгалаг: 2020 оны үнэ, өнгөт: тайлант оны үнэ`); return m; });
  const vLbl = VG.map((g, i) => X.label(`${g[0]} · ${g[1]}`, [-1.2 + i * 0.88, 0.02, -0.3]));
  // Gini: аравны бүлгийн (Dezile) орлогын хувь — DE (цэнхэр), MN (улаан)
  const gG = new T.Group(); X.g.add(gG); const dec = imesh(X, boxG(0.36, 1, 0.36), own(X, "#ffffff", { r: 0.5 }), 20, gG); dec.castShadow = true;
  { const cd = X.col("#2563eb"), cm = X.col("#dc2626"); for (let i = 0; i < 20; i++) dec.setColorAt(i, i < 10 ? cd : cm); }
  const eqL = pline(X, 2, "#16a34a", { parent: gG }); eqL.set([[-1.4, 1.2, 0.0], [3.6, 1.2, 0.0]]); X.tag(dec, "Einkommensdezile: аравны бүлгийн цэвэр орлогын хувь (ногоон шугам — тэгш хуваарилалт 10 %)");
  // Bevölkerungspyramide: эрэгтэй (зүүн, цэнхэр), эмэгтэй (баруун, ягаан); тунгалаг — +25 жилийн төсөөлөл
  const gP = new T.Group(); X.g.add(gP); const pyr = imesh(X, new T.BoxGeometry(1, 0.14, 0.5), own(X, "#ffffff", { r: 0.5 }), 36, gP), pyr2 = imesh(X, new T.BoxGeometry(1, 0.14, 0.56), own(X, "#fde047", { op: 0.35 }), 36, gP);
  { const cm = X.col("#3b82f6"), cf = X.col("#ec4899"); for (let i = 0; i < 36; i++) pyr.setColorAt(i, i < 18 ? cm : cf); } { const ax = X.box(0.04, 3.0, 0.6, "#0f172a"); ax.position.set(1.4, 0, 0.6); gP.add(ax); }
  X.tag(pyr, "Bevölkerungspyramide: 5 насны бүлэг (0–4 … 85+); зүүн — Männer, баруун — Frauen");
  const pyL = [X.label("Männer (эрэгтэй)", [0.2, 3.2, 0.6]), X.label("Frauen (эмэгтэй)", [2.6, 3.2, 0.6])];
  const scr = wallScreen(X, 6.6, 2.7, 4.3, 2.2, -3.44); X.tag(scr.mesh, "Statistik-Monitor: хүснэгт, Lorenz, үзүүлэлт");
  const tut = tutor(X, 6.9, 1.9, [["Laspeyres gewichtet mit den Mengen des Basisjahres.", "Ласпейрес — суурь оны тоо хэмжээгээр жигнэнэ."], ["Paasche gewichtet mit den Mengen des Berichtsjahres.", "Пааше — тайлант оны тоо хэмжээгээр жигнэнэ."],
    ["Die Bundesquote ist ein gewichteter Mittelwert der Länder.", "Холбооны түвшин нь мужуудын жигнэсэн дундаж."], ["Vergleiche nur gleiche Definitionen: ILO mit ILO.", "Зөвхөн ижил тодорхойлолтыг харьцуул: ОУХБ-ыг ОУХБ-тай."],
    ["Gini 0 heißt völlige Gleichverteilung, 1 maximale Ungleichheit.", "Джини 0 — бүрэн тэгш, 1 — дээд тэгш бус."], ["Deutschland altert, die Mongolei ist jung.", "Герман хөгширч байна, Монголын хүн ам залуу."]]);

  const th = () => pick(P.thema, ["vpi", "alq", "gini", "pyr"], "vpi"), land = () => (P.land === "mn" ? "mn" : "de"), yi = () => clamp(YRS.indexOf(+P.jahr), 1, 5);
  const quote = (i) => Dd.bl[i].A / Dd.bl[i].E * 100 * (P.def === "ilo" ? Dd.ilo : 1);
  function genD() {
    const r = rng(seed ^ 0x3e17); Dd = { bl: BL.map((b) => { const pop = b[4] * (1 + 0.04 * r.g()), E = pop * 1e6 * (0.52 + 0.02 * r.g()); return { pop, E, A: E * b[5] / 100 * (1 + 0.05 * r.g()), bip: b[6] * (1 + 0.04 * r.g()) }; }), ilo: 0.55 + 0.03 * r.g(),
      vn: VG.map(() => [0, 1, 2, 3, 4, 5].map(() => r.g())), mn: { alq: MNG.alq * (1 + 0.05 * r.g()), bip: MNG.bip * (1 + 0.05 * r.g()), bev: MNG.bev }, hh: Array.from({ length: 1500 }, () => r.g()) };
  }
  // VPI: үнэ ба орлуулалттай тоо хэмжээ; Laspeyres, Paasche, Fisher (2020 = 100)
  function calcV() {
    const inf = clamp(+P.infl || 0, -5, 20) / 100, sch = clamp(+P.schock || 0, 0, 150) / 100, eps = clamp(+P.eps || 0, 0, 3), p = VG.map((g, i) => { const a = [g[3]]; for (let y = 1; y < 6; y++) { let gr = inf * (1 + 0.35 * Dd.vn[i][y]) + (g[0] === "Miete" ? 0.008 : 0); if (g[5] && y === 2) gr += sch; if (g[5] && y === 3) gr -= sch * 0.3; a.push(a[y - 1] * (1 + gr)); } return a; });
    const e0 = VG.reduce((s, g) => s + g[3] * g[4], 0), w = VG.map((g) => g[3] * g[4] / e0), out = [];
    for (let y = 0; y < 6; y++) { const rel = VG.map((g, i) => p[i][y] / g[3]), rb = rel.reduce((s, v, i) => s + v * w[i], 0), q = VG.map((g, i) => g[4] * Math.pow(rel[i] / rb, -eps));
      let a = 0, b = 0, c = 0; VG.forEach((g, i) => { a += p[i][y] * g[4]; b += p[i][y] * q[i]; c += g[3] * q[i]; }); const L = a / e0 * 100, Pa = b / c * 100; out.push({ L, P: Pa, F: Math.sqrt(L * Pa), q, rel }); }
    out.forEach((o, y) => (o.inf = y ? (o.L / out[y - 1].L - 1) * 100 : NaN));
    let mi = 100; const mn = YRS.map((_, y) => (y ? (mi *= 1 + MNCPI[y] / 100) : 100));
    V = { p, w, out, mn };
  }
  function calcA() { const q = BL.map((_, i) => quote(i)); let sA = 0, sE = 0; Dd.bl.forEach((d) => { sA += d.A; sE += d.E; }); const bund = sA / sE * 100 * (P.def === "ilo" ? Dd.ilo : 1); A = { q, bund, unw: meanA(q), mn: Dd.mn.alq, ord: q.map((v, i) => i).sort((a, b) => q[b] - q[a]) }; }
  // орлогын тархалт: лог-хэвийн бруттo, τ — татвар-шилжүүлэг: нетто = (1 − τ)·y + τ·ȳ
  function lor(sig, tau) {
    const y = Dd.hh.map((g) => Math.exp(sig * g)), m = meanA(y), n = y.map((v) => (1 - tau) * v + tau * m).sort((a, b) => a - b), N = n.length, S = sumA(n); let cum = 0, gs = 0; const pts = [[0, 0]], dec = [];
    for (let i = 0; i < N; i++) { cum += n[i]; gs += (i + 1) * n[i]; if ((i + 1) % 30 === 0) pts.push([+((i + 1) / N).toFixed(3), +(cum / S).toFixed(4)]); if ((i + 1) % (N / 10) === 0) dec.push(cum / S); }
    const sh = dec.map((v, k) => (v - (k ? dec[k - 1] : 0)) * 100); return { g: 2 * gs / (N * S) - (N + 1) / N, pts, sh, s8020: (sh[8] + sh[9]) / (sh[0] + sh[1]) };
  }
  function calcG() { const o = {}; for (const l of ["de", "mn"]) o[l] = { b: lor(GS[l].s, 0), n: lor(GS[l].s, GS[l].t) }; Gi = o; }
  // когорт-компонентын хялбар төсөөлөл: 5 алхам × 5 жил, шилжилт хөдөлгөөн = 0
  function proj(l, M0, F0, tfr) {
    const s = S5DE.map((v) => (l === "mn" ? 1 - Math.min(0.9, (1 - v) * 2.2) : v)); let Mm = M0.slice(), Ff = F0.slice();
    for (let st = 0; st < 5; st++) { let W = 0; for (let a = 3; a <= 9; a++) W += Ff[a]; const B = W * tfr / 7 * s[0], nM = new Array(18).fill(0), nF = new Array(18).fill(0);
      for (let a = 0; a < 16; a++) { nM[a + 1] = Mm[a] * s[a]; nF[a + 1] = Ff[a] * Math.min(1, s[a] + (1 - s[a]) * 0.35); } nM[17] = Mm[16] * s[16] + Mm[17] * s[17]; nF[17] = Ff[16] * Math.min(1, s[16] + 0.06) + Ff[17] * Math.min(1, s[17] + 0.1);
      nM[0] = B * 105 / 205; nF[0] = B * 100 / 205; Mm = nM; Ff = nF; }
    return [Mm, Ff];
  }
  function ind(Mm, Ff) { const t = (a) => Mm[a] + Ff[a]; let all = 0, j = 0, w = 0, o = 0; for (let a = 0; a < 18; a++) { const v = t(a); all += v; if (a < 4) j += v; else if (a < 13) w += v; else o += v; }
    let c = 0, md = 85; for (let a = 0; a < 18; a++) { const v = t(a); if (c + v >= all / 2) { md = a * 5 + (all / 2 - c) / v * (a === 17 ? 10 : 5); break; } c += v; }
    return { all, jq: j / w * 100, aq: o / w * 100, md }; }
  function calcP() {
    const o = {}; for (const l of ["de", "mn"]) { const M0 = AGEP[l].map((v, a) => POPT[l] * v / 100 * (0.512 - (a >= 10 ? (a - 10) / 7 * 0.12 : 0))), F0 = AGEP[l].map((v, a) => POPT[l] * v / 100 - M0[a]), [M1, F1] = proj(l, M0, F0, GS[l].f);
      o[l] = { M0, F0, M1, F1, i0: ind(M0, F0), i1: ind(M1, F1) }; } Py = o;
  }
  function calcAll() { calcV(); calcA(); calcG(); calcP(); dirty = true; }
  const heat = (t) => { const s = ["#22c55e", "#facc15", "#f97316", "#dc2626"], k = clamp(t, 0, 0.999) * 3, i = Math.floor(k); return X.col(s[i]).lerp(X.col(s[i + 1]), k - i); };
  const cHeat = Array.from({ length: 24 }, (_, i) => heat(i / 23));
  function draw3D() {
    const t = th(), id = pick(P.ind, ["alq", "bip", "bev"], "alq"), val = (i) => id === "alq" ? quote(i) : id === "bip" ? Dd.bl[i].bip : Dd.bl[i].pop, sc = id === "alq" ? 0.26 : id === "bip" ? 0.034 : 0.14;
    const vs = BL.map((_, i) => val(i)), lo = Math.min(...vs), hi = Math.max(...vs);
    BL.forEach((b, i) => { put(tiles, i, CX0 + b[2] * CS, 0.012, CZ0 + b[3] * CS - 0.08, 1, Math.max(0.02, vs[i] * sc), 1); tiles.setColorAt(i, cHeat[Math.round((vs[i] - lo) / ((hi - lo) || 1) * 23)]); });
    tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true;
    const dV = id === "alq" ? A.bund : id === "bip" ? sumA(Dd.bl.map((d) => d.bip * d.pop)) / sumA(Dd.bl.map((d) => d.pop)) : sumA(Dd.bl.map((d) => d.pop)), mV = id === "alq" ? A.mn : id === "bip" ? Dd.mn.bip : Dd.mn.bev;
    pedD.scale.y = Math.max(0.02, (id === "bev" ? dV / 10 : dV) * sc); pedM.scale.y = Math.max(0.02, mV * sc);
    const u = id === "alq" ? " %" : id === "bip" ? " T€" : " Mio"; setL(lD, `D ${de(dV, 1)}${u}${id === "bev" ? " (÷10)" : ""}`); setL(lM, `MN ${de(mV, 1)}${u}${id === "alq" && P.def !== "ilo" ? " (ILO!)" : ""}`);
    gV.visible = t === "vpi"; gG.visible = t === "gini"; gP.visible = t === "pyr"; vLbl.forEach((l) => l.show(t === "vpi")); pyL.forEach((l) => l.show(t === "pyr"));
    if (t === "vpi") { const o = V.out[yi()]; vBox.forEach((m, i) => (m.scale.y = 0.9 * clamp(o.rel[i], 0.2, 3.2))); }
    if (t === "gini") { const a = Gi.de.n.sh, b = Gi.mn.n.sh; for (let k = 0; k < 10; k++) { put(dec, k, -1.2 + k * 0.5, 0, -0.4, 1, Math.max(0.02, a[k] * 0.12), 1); put(dec, 10 + k, -1.2 + k * 0.5, 0, 0.4, 1, Math.max(0.02, b[k] * 0.12), 1); } dec.instanceMatrix.needsUpdate = true; }
    if (t === "pyr") { const p = Py[land()], m = Math.max(...p.M0, ...p.F0, ...p.M1, ...p.F1), s = 2.2 / m, X0 = 1.4;
      for (let a = 0; a < 18; a++) { const y = 0.1 + a * 0.16; put(pyr, a, X0 - p.M0[a] * s / 2 - 0.03, y, 0.6, Math.max(0.01, p.M0[a] * s), 1, 1); put(pyr, 18 + a, X0 + p.F0[a] * s / 2 + 0.03, y, 0.6, Math.max(0.01, p.F0[a] * s), 1, 1);
        if (bool(P.proj)) { put(pyr2, a, X0 - p.M1[a] * s / 2 - 0.03, y, 0.6, Math.max(0.01, p.M1[a] * s), 1.1, 1); put(pyr2, 18 + a, X0 + p.F1[a] * s / 2 + 0.03, y, 0.6, Math.max(0.01, p.F1[a] * s), 1.1, 1); } else { hide(pyr2, a); hide(pyr2, 18 + a); } }
      pyr.instanceMatrix.needsUpdate = true; pyr2.instanceMatrix.needsUpdate = true; }
  }
  function setChart() {
    const t = th(); X.bars(null);
    if (t === "vpi") { X.chartCfg({ x: "Jahr (он)", y: "Index, 2020 = 100", type: "both", series: [{ n: "Laspeyres (DE)", c: "#2563eb" }, { n: "Paasche (DE)", c: "#16a34a" }, { n: "Fisher (DE)", c: "#a855f7" }, { n: "ХҮИ Монгол (сургалтын)", c: "#dc2626" }], xr: [2020, 2025], yr: null, lines: [{ x: +YRS[yi()], n: "Berichtsjahr", c: "#f59e0b" }], logy: false });
      const o = V.out; X.plotSet(0, o.map((q, y) => [YRS[y], +q.L.toFixed(2)])); X.plotSet(1, o.map((q, y) => [YRS[y], +q.P.toFixed(2)])); X.plotSet(2, o.map((q, y) => [YRS[y], +q.F.toFixed(2)])); X.plotSet(3, V.mn.map((v, y) => [YRS[y], +v.toFixed(2)])); return; }
    if (t === "alq") { X.chartCfg({ x: "Land", y: `Arbeitslosenquote, % (${P.def === "ilo" ? "ILO" : "BA"})`, type: "line", series: [{ n: "Quote" }], xr: null, yr: null, lines: [], logy: false });
      X.bars([...A.ord.map((i) => [BL[i][0], +A.q[i].toFixed(2), "#64748b"]), ["D", +A.bund.toFixed(2), "#111827"], ["MN", +A.mn.toFixed(2), P.def === "ilo" ? "#c4272f" : "#fca5a5"]]); return; }
    if (t === "gini") { X.chartCfg({ x: "kumulierter Anteil der Haushalte", y: "kumulierter Anteil am Einkommen", type: "line", series: [{ n: "Gleichverteilung", c: "#16a34a" }, { n: "DE netto", c: "#2563eb" }, { n: "MN netto", c: "#dc2626" }, { n: `${land().toUpperCase()} brutto`, c: "#94a3b8" }], xr: [0, 1], yr: [0, 1], lines: [], logy: false });
      X.plotSet(0, [[0, 0], [1, 1]]); X.plotSet(1, Gi.de.n.pts); X.plotSet(2, Gi.mn.n.pts); X.plotSet(3, Gi[land()].b.pts); return; }
    X.chartCfg({ x: "Alter (нас), Jahre", y: "Anteil an Bevölkerung, %", type: "line", series: [{ n: "DE heute", c: "#2563eb" }, { n: "MN heute", c: "#dc2626" }, { n: `${land().toUpperCase()} +25 Jahre`, c: "#f59e0b" }], xr: [0, 90], yr: null, lines: [], logy: false });
    const sh = (Mm, Ff) => { const s = sumA(Mm) + sumA(Ff); return Mm.map((v, a) => [a * 5 + 2.5, +((v + Ff[a]) / s * 100).toFixed(2)]); };
    X.plotSet(0, sh(Py.de.M0, Py.de.F0)); X.plotSet(1, sh(Py.mn.M0, Py.mn.F0)); X.plotSet(2, bool(P.proj) ? sh(Py[land()].M1, Py[land()].F1) : []);
  }
  function drawScr() {
    dirty = false; const t = th();
    scr.set((c, W, H) => {
      txt(c, "сургалтын өгөгдөл (ойролцоо, seed-ээр хувиргасан)", W - 24, 30, { f: F(17, 600), c: "#64748b", a: "right" });
      if (t === "vpi") { const y = yi(), o = V.out[y]; txt(c, `Verbraucherpreisindex · Basis 2020 = 100 · Berichtsjahr ${YRS[y]}`, 24, 30, { f: F(25, 800), c: "#93c5fd", mw: 760 });
        const cx = [24, 330, 520, 680, 800, 950, 1090, W - 24]; ["Gut (бараа)", "Einheit", "p 2020 €", `p ${YRS[y]} €`, "Messzahl", "q₀", `q ${YRS[y]}`, "Gewicht"].forEach((h, i) => txt(c, h, cx[i], 72, { f: F(17, 800), c: "#94a3b8", a: i ? "right" : "left" }));
        VG.forEach((g, i) => { const yy = 106 + i * 34; txt(c, `${g[0]} (${g[1]})`, 24, yy, { f: F(19, 700), c: "#f8fafc" }); [g[2], de(g[3], 2), de(V.p[i][y], 2), de(o.rel[i] * 100, 1), grp(g[4]), grp(o.q[i]), de(V.w[i] * 100, 1) + " %"].forEach((v, k) => txt(c, v, cx[k + 1], yy, { f: k ? FM(18, 700) : F(17, 600), c: "#e2e8f0", a: "right" })); });
        const L2 = [["Laspeyres P_L", de(o.L, 2)], ["Paasche P_P", de(o.P, 2)], ["Fisher P_F", de(o.F, 2)], [`Inflation ${YRS[y]} (P_L)`, de(o.inf, 1) + " %"], ["Substitutionsbias L − P", de(o.L - o.P, 2) + " Pkt."], [`ХҮИ Монгол ${YRS[y]}`, de(MNCPI[y], 1) + " %"]];
        L2.forEach(([n, v], k) => { const xx = 24 + (k % 3) * 410, yy = 330 + ((k / 3) | 0) * 56; txt(c, n, xx, yy, { f: F(18, 700), c: "#94a3b8" }); txt(c, v, xx + 380, yy, { f: FM(24, 800), c: k === 4 ? "#fbbf24" : "#f8fafc", a: "right" }); }); return; }
      if (t === "alq") { txt(c, `Arbeitslosenquote nach Bundesländern · ${P.def === "ilo" ? "ILO-Erwerbslosenquote" : "registriert (BA)"}`, 24, 30, { f: F(25, 800), c: "#93c5fd", mw: 760 });
        const mx = Math.max(...A.q, A.mn) * 1.1; A.ord.forEach((i, k) => { const col = k < 8 ? 0 : 1, yy = 76 + (k % 8) * 34, x0 = 24 + col * 420; txt(c, BL[i][1], x0, yy, { f: F(18, 700), c: "#e2e8f0", mw: 220 }); c.fillStyle = "#3b82f6"; c.fillRect(x0 + 230, yy - 10, A.q[i] / mx * 120, 20); txt(c, de(A.q[i], 1), x0 + 400, yy, { f: FM(18, 700), c: "#f8fafc", a: "right" }); });
        const L2 = [["Deutschland (gewichtet ΣA/ΣE)", de(A.bund, 2) + " %"], ["ungewichteter Mittelwert der Länder", de(A.unw, 2) + " %"], ["Mongolei (ILO, сургалтын)", de(A.mn, 1) + " %"], [P.def === "ilo" ? "Vergleich DE ↔ MN: zulässig (ILO = ILO)" : "Vergleich DE ↔ MN: NICHT zulässig (BA ≠ ILO)", ""]];
        L2.forEach(([n, v], k) => { const yy = 90 + k * 64; txt(c, n, 880, yy, { f: F(18, 700), c: k === 3 ? (P.def === "ilo" ? "#86efac" : "#fca5a5") : "#94a3b8", mw: W - 900 }); if (v) txt(c, v, W - 24, yy + 26, { f: FM(24, 800), c: "#f8fafc", a: "right" }); }); return; }
      if (t === "gini") { txt(c, "Lorenzkurve und Gini-Koeffizient · Haushaltsnettoeinkommen", 24, 30, { f: F(25, 800), c: "#93c5fd", mw: 760 });
        cplot(c, 40, 64, 380, 380, [{ pts: [[0, 0], [1, 1]], c: "#22c55e", w: 2 }, { pts: Gi.de.n.pts, c: "#3b82f6" }, { pts: Gi.mn.n.pts, c: "#ef4444" }, { pts: Gi[land()].b.pts, c: "#94a3b8", dash: [8, 6], w: 2 }], [0, 1, 0, 1]);
        const L2 = [["", "DE", "MN"], ["Gini brutto (Markteinkommen)", de(Gi.de.b.g, 3), de(Gi.mn.b.g, 3)], ["Gini netto (nach Umverteilung)", de(Gi.de.n.g, 3), de(Gi.mn.n.g, 3)], ["Umverteilung τ", de(GS.de.t, 2), de(GS.mn.t, 2)], ["S80/S20 (netto)", de(Gi.de.n.s8020, 2), de(Gi.mn.n.s8020, 2)], ["Anteil ärmstes Dezil", de(Gi.de.n.sh[0], 1) + " %", de(Gi.mn.n.sh[0], 1) + " %"], ["Anteil reichstes Dezil", de(Gi.de.n.sh[9], 1) + " %", de(Gi.mn.n.sh[9], 1) + " %"]];
        L2.forEach((r, k) => { const yy = 84 + k * 52; txt(c, r[0], 460, yy, { f: F(19, 700), c: "#cbd5e1", mw: 440 }); txt(c, r[1], 1060, yy, { f: FM(22, 800), c: "#93c5fd", a: "right" }); txt(c, r[2], W - 30, yy, { f: FM(22, 800), c: "#fca5a5", a: "right" }); }); return; }
      txt(c, "Bevölkerungspyramide · Kennziffern (кохорт-компонентын төсөөлөл, шилжилт = 0)", 24, 30, { f: F(24, 800), c: "#93c5fd", mw: 800 });
      const r0 = [["", "DE heute", "DE +25 J.", "MN heute", "MN +25 J."], ["Bevölkerung, Mio", de(Py.de.i0.all, 1), de(Py.de.i1.all, 1), de(Py.mn.i0.all, 2), de(Py.mn.i1.all, 2)], ["Jugendquotient (0–19 / 20–64)", de(Py.de.i0.jq, 1), de(Py.de.i1.jq, 1), de(Py.mn.i0.jq, 1), de(Py.mn.i1.jq, 1)],
        ["Altenquotient (65+ / 20–64)", de(Py.de.i0.aq, 1), de(Py.de.i1.aq, 1), de(Py.mn.i0.aq, 1), de(Py.mn.i1.aq, 1)], ["Medianalter, Jahre", de(Py.de.i0.md, 1), de(Py.de.i1.md, 1), de(Py.mn.i0.md, 1), de(Py.mn.i1.md, 1)], ["TFR (Annahme)", de(GS.de.f, 2), "", de(GS.mn.f, 2), ""]];
      r0.forEach((r, k) => { const yy = 84 + k * 56; txt(c, r[0], 24, yy, { f: F(20, 700), c: k ? "#cbd5e1" : "#94a3b8", mw: 420 }); for (let j = 1; j < 5; j++) txt(c, r[j], 460 + j * 190, yy, { f: k ? FM(22, 800) : F(18, 800), c: k ? (j < 3 ? "#93c5fd" : "#fca5a5") : "#94a3b8", a: "right" }); });
    });
  }
  function refresh() { calcAll(); draw3D(); setChart(); }
  function record() {
    const t = th();
    if (t === "vpi") { const y = yi(), o = V.out[y]; X.row(["VPI", `Laspeyres / Paasche ${YRS[y]} (ε ${de(+P.eps, 2)}, Schock ${de(+P.schock, 0)} %)`, `${de(o.L, 2)} / ${de(o.P, 2)}`, `ХҮИ ${de(V.mn[y], 1)}`, `Inflation ${de(o.inf, 1)} % · Bias ${de(o.L - o.P, 2)}`]);
      X.step(0); vSeen.add(`${P.eps}|${P.schock}`); if (vSeen.size >= 2) X.step(1);
      X.result(`<b>VPI ${YRS[y]} (2020 = 100):</b> Laspeyres ${de(o.L, 2)}, Paasche ${de(o.P, 2)}, Fisher ${de(o.F, 2)}; Inflation ${de(o.inf, 1)} %. Орлуулалтын хазайлт (Substitutionsbias) L − P = <b>${de(o.L - o.P, 2)}</b> пункт — өрхүүд үнэ нь өссөн барааг (эрчим хүч) бага хэрэглэх тусам (ε ${de(+P.eps, 2)}) суурь оны сагс инфляцыг хэтрүүлж үнэлнэ. Монголын ХҮИ ${YRS[y]}: ${de(MNCPI[y], 1)} % (сургалтын).`); }
    else if (t === "alq") { X.row(["Arbeitslosenquote", P.def === "ilo" ? "ILO-Erwerbslosenquote" : "registriert (BA)", `${de(A.bund, 2)} % (gew.)`, `${de(A.mn, 1)} %`, P.def === "ilo" ? "vergleichbar" : "MN: ILO — nicht vergleichbar"]);
      seenDef.add(P.def === "ilo" ? "ilo" : "ba"); if (seenDef.size >= 2) X.step(2);
      X.result(`<b>Arbeitslosenquote</b> = Arbeitslose / Erwerbspersonen · 100. Германы холбооны түвшин (жигнэсэн ΣA/ΣE) <b>${de(A.bund, 2)} %</b>, мужуудын жигнээгүй дундаж ${de(A.unw, 2)} % — том мужуудын (NW, BY, BW) жин илүү. Хамгийн өндөр: ${BL[A.ord[0]][1]} ${de(A.q[A.ord[0]], 1)} %, хамгийн бага: ${BL[A.ord[15]][1]} ${de(A.q[A.ord[15]], 1)} %. ${P.def === "ilo" ? `Монголтой (ILO, ${de(A.mn, 1)} %) харьцуулж болно.` : "Монголын үзүүлэлт ОУХБ-ын (ILO) тодорхойлолтоор — BA-ийн бүртгэлтэй ажилгүйтэй шууд харьцуулахгүй."}`); }
    else if (t === "gini") { const l = land(); X.row(["Gini", `${LN[l]}: σ ${de(GS[l].s, 2)}, τ ${de(GS[l].t, 2)}`, `${de(Gi.de.b.g, 3)} → ${de(Gi.de.n.g, 3)}`, `${de(Gi.mn.b.g, 3)} → ${de(Gi.mn.n.g, 3)}`, "brutto → netto"]); X.step(3);
      X.result(`<b>Gini (brutto → netto):</b> DE ${de(Gi.de.b.g, 3)} → ${de(Gi.de.n.g, 3)}, MN ${de(Gi.mn.b.g, 3)} → ${de(Gi.mn.n.g, 3)}. Тэгш шилжүүлгийн загварт G<sub>netto</sub> = (1 − τ)·G<sub>brutto</sub>. S80/S20: DE ${de(Gi.de.n.s8020, 2)}, MN ${de(Gi.mn.n.s8020, 2)}. Лоренцын муруй тэгш шугамаас хол байх тусам тэгш бус.`); }
    else { const l = land(), p = Py[l]; X.row(["Pyramide", `${LN[l]} TFR ${de(GS[l].f, 2)}${bool(P.proj) ? " +25 J." : ""}`, `AQ ${de(Py.de.i0.aq, 1)} → ${de(Py.de.i1.aq, 1)}`, `AQ ${de(Py.mn.i0.aq, 1)} → ${de(Py.mn.i1.aq, 1)}`, `Medianalter ${de(p.i0.md, 1)} → ${de(p.i1.md, 1)}`]); if (bool(P.proj)) X.step(4);
      X.result(`<b>${LN[l]} (${LNM[l]}):</b> Jugendquotient ${de(p.i0.jq, 1)} → ${de(p.i1.jq, 1)}, Altenquotient ${de(p.i0.aq, 1)} → ${de(p.i1.aq, 1)}, Medianalter ${de(p.i0.md, 1)} → ${de(p.i1.md, 1)} жил (+25 жил, TFR ${de(GS[l].f, 2)}, шилжилт 0). ${l === "de" ? "Германы «урн» хэлбэр: төрөлт орлуулах түвшнээс (≈ 2,1) доогуур — ахмадын ачаалал өснө." : "Монголын «пирамид» хэлбэр: залуу хүн ам, хүүхдийн ачаалал өндөр; TFR буурахад хүн амын давуу тал (demographic dividend) үүснэ."}`); }
  }

  return {
    title: "Wirtschafts- und Sozialstatistik: VPI (Laspeyres, Paasche), Arbeitslosenquote, Gini ба Bevölkerungspyramide — Германы мужууд ба Монгол",
    goal: "Германы эдийн засаг, нийгмийн статистикийн үндсэн үзүүлэлтийг <b>сургалтын өгөгдлөөр</b> тооцож Монголтой харьцуулах: <b>Verbraucherpreisindex</b> (Laspeyres, Paasche, Fisher, орлуулалтын хазайлт, энергийн үнийн шок), <b>Arbeitslosenquote</b> (Bundesländer-ийн жигнэсэн дундаж, BA ↔ ILO тодорхойлолт), <b>Lorenzkurve ба Gini</b> (татвар-шилжүүлгийн өмнө/дараа), <b>Bevölkerungspyramide</b> (Jugend-/Altenquotient, Medianalter, +25 жилийн когорт төсөөлөл).",
    kit: ["Bundesländer tile-карт (16 муж) + Deutschland / Монгол тавцан", "Warenkorb: 6 бараа, 2020–2025 оны үнэ ба тоо хэмжээ", "1 500 өрхийн орлого (лог-хэвийн), Dezile", "5 насны бүлгийн хүн амын пирамид (DE, MN)", "Statistik-Monitor, Lina — виртуал туслах"],
    theory: "<p><b>Preisindizes:</b> Laspeyres P<sub>L</sub> = Σp<sub>t</sub>q<sub>0</sub> / Σp<sub>0</sub>q<sub>0</sub> · 100 (суурь оны сагс — Германы VPI, Destatis-ийн арга), Paasche P<sub>P</sub> = Σp<sub>t</sub>q<sub>t</sub> / Σp<sub>0</sub>q<sub>t</sub> · 100, Fisher P<sub>F</sub> = √(P<sub>L</sub>·P<sub>P</sub>). Орлуулалт (q<sub>t</sub> = q<sub>0</sub>·(r<sub>i</sub>/r̄)<sup>−ε</sup>)-тай үед ихэвчлэн P<sub>L</sub> ≥ P<sub>P</sub>. Inflation = (I<sub>t</sub>/I<sub>t−1</sub> − 1)·100.</p>" +
      "<p><b>Arbeitslosenquote</b> = Arbeitslose / (Erwerbstätige + Arbeitslose) · 100. Холбооны түвшин = ΣA<sub>i</sub>/ΣE<sub>i</sub> — мужуудын жигнэсэн дундаж (жин = E<sub>i</sub>/ΣE). BA (бүртгэлтэй) ба ILO (ажиллах хүчний судалгаа) тодорхойлолт ялгаатай; олон улсын харьцуулалт зөвхөн ILO-оор.</p>" +
      "<p><b>Lorenzkurve:</b> (i/N, Σ<sub>k≤i</sub>y<sub>(k)</sub>/Σy); <b>Gini</b> G = 2Σi·y<sub>(i)</sub>/(N·Σy) − (N+1)/N; лог-хэвийнд G = 2Φ(σ/√2) − 1. Тэгш шилжүүлэг y′ = (1−τ)y + τȳ → G′ = (1−τ)G. S80/S20 — дээд ба доод 20 %-ийн орлогын харьцаа.</p>" +
      "<p><b>Demografie:</b> Jugendquotient = P<sub>0–19</sub>/P<sub>20–64</sub>·100, Altenquotient = P<sub>65+</sub>/P<sub>20–64</sub>·100; когорт-компонентын арга: P<sub>a+1</sub>(t+5) = P<sub>a</sub>(t)·s<sub>a</sub>, төрөлт B = ΣW<sub>15–49</sub>·TFR/7 (5 жилд), хүйсийн харьцаа 105:100. Бүх тоо — сургалтын ойролцоо утга.</p>" + glossHtml(GL_WIRT),
    safety: "Бүх өгөгдөл — бодит статистикийн ойролцоо, seed-ээр хувиргасан сургалтын өгөгдөл; албан ёсны тооцоонд Destatis, Bundesagentur für Arbeit, Монголын ҮСХ-ны нийтэлсэн өгөгдлийг эх сурвалжтай нь ашиглана. Улс хоорондын харьцуулалтад тодорхойлолт, суурь он, сагсны бүтэц ижил эсэхийг заавал шалгаж, тайланд тэмдэглэнэ.",
    steps: ["VPI: Laspeyres ба Paasche-г тооцож орлуулалтын хазайлтыг (L − P) тайлбарлана", "Energiepreisschock эсвэл ε-ийг өөрчилж инфляцын өөрчлөлтийг бүртгэнэ", "Arbeitslosenquote: жигнэсэн ба жигнээгүй дунджийг харьцуулж BA ↔ ILO-г сольно", "Lorenzkurve ба Gini: татвар-шилжүүлгийн (τ) өмнө ба дараа", "Bevölkerungspyramide: +25 жилийн төсөөллөөр Altenquotient-ийг тооцно", "DE ↔ MN харьцуулалтын хүснэгтийг гаргана"],
    params: [
      { k: "thema", n: "Thema (сэдэв)", opts: [["vpi", "Verbraucherpreisindex (ХҮИ, инфляц)"], ["alq", "Arbeitslosenquote (ажилгүйдэл)"], ["gini", "Lorenzkurve, Gini (тэгш бус байдал)"], ["pyr", "Bevölkerungspyramide (хүн ам)"]], v: "vpi" },
      { k: "jahr", n: "VPI: Berichtsjahr (тайлант он)", opts: YRS.slice(1).map((y) => [String(y), String(y)]), v: "2025" },
      { k: "infl", n: "VPI: Basisinflation", u: "%/жил", min: 0, max: 10, step: 0.1, v: 2 },
      { k: "schock", n: "VPI: Energiepreisschock 2022", u: "%", min: 0, max: 80, step: 1, v: 35 },
      { k: "eps", n: "VPI: Substitutionselastizität ε", min: 0, max: 1.5, step: 0.05, v: 0.6 },
      { k: "ind", n: "Karte: Indikator", opts: [["alq", "Arbeitslosenquote, %"], ["bip", "BIP je Einwohner, Tsd €"], ["bev", "Bevölkerung, Mio"]], v: "alq" },
      { k: "def", n: "Arbeitslosigkeit: Definition", opts: [["ba", "registriert (BA)"], ["ilo", "ILO-Erwerbslosenquote"]], v: "ba" },
      { k: "land", n: "Land (Gini, Pyramide-ийн тохиргоо)", opts: [["de", "Deutschland (Герман)"], ["mn", "Mongolei (Монгол)"]], v: "de" },
      { k: "sig", n: "Gini: Streuung Bruttoeinkommen σ", min: 0.3, max: 1.4, step: 0.02, v: 0.8 },
      { k: "tau", n: "Gini: Umverteilung τ (татвар-шилжүүлэг)", min: 0, max: 0.6, step: 0.01, v: 0.3 },
      { k: "tfr", n: "Pyramide: Geburtenziffer TFR", min: 0.8, max: 4, step: 0.05, v: 1.35 },
      { k: "proj", n: "Pyramide: Projektion +25 Jahre", bool: true, v: false },
    ],
    actions: [{ k: "calc", n: "Berechnen & protokollieren", pri: true, icon: "calc" }, { k: "cmp", n: "DE ↔ MN vergleichen", icon: "board" }, { k: "next", n: "Nächstes Jahr ▸ (VPI)", icon: "play" }, { k: "neu", n: "Neue Lehrdaten (seed)", icon: "shuffle" }],
    chart: { x: "Jahr", y: "Index", type: "both", series: [{ n: "Laspeyres" }, { n: "Paasche" }, { n: "Fisher" }, { n: "ХҮИ Монгол" }] },
    cols: ["Thema", "Kennzahl (үзүүлэлт)", "Deutschland", "Mongolei", "Hinweis (тайлбар)"],
    view: { pos: [0.0, 8.8, 14.6], target: [-0.4, 1.0, -0.6] },
    reset() { seed = newSeed(); GS = { de: { s: 0.8, t: 0.3, f: 1.35 }, mn: { s: 0.7, t: 0.12, f: 2.6 } }; seenDef.clear(); vSeen.clear(); ana = 0; genD(); refresh(); X.result(null); tut.say("Willkommen! Beginne mit dem Verbraucherpreisindex.", "Тавтай морил! Хэрэглээний үнийн индексээс эхэлье."); },
    onParam(k, v) {
      if (!Dd) return; const l = land();
      if (k === "land") { X.setParam("sig", GS[l].s); X.setParam("tau", GS[l].t); X.setParam("tfr", GS[l].f); }
      else if (k === "sig") GS[l].s = clamp(+v || 0.8, 0.1, 2); else if (k === "tau") GS[l].t = clamp(+v || 0, 0, 0.9); else if (k === "tfr") GS[l].f = clamp(+v || 1.5, 0.5, 6);
      if (k === "thema") tut.next(); if (k === "def") tut.say(P.def === "ilo" ? "ILO: Erwerbslose nach Arbeitskräfteerhebung." : "BA: bei der Agentur registrierte Arbeitslose.", P.def === "ilo" ? "ОУХБ: ажиллах хүчний судалгаагаар ажилгүй." : "BA: хөдөлмөрийн агентлагт бүртгэлтэй ажилгүй.");
      refresh();
    },
    onAction(k) {
      if (!Dd) return;
      if (k === "calc") record();
      else if (k === "cmp") { const y = yi();
        X.row(["Vergleich", `VPI-Inflation ${YRS[y]}, %`, de(V.out[y].inf, 1), de(MNCPI[y], 1), "MN: ҮСХ ХҮИ (сургалтын)"]); X.row(["Vergleich", "Erwerbslosenquote ILO, %", de(A.bund * (P.def === "ilo" ? 1 : Dd.ilo), 1), de(A.mn, 1), "ижил тодорхойлолт (ILO)"]);
        X.row(["Vergleich", "BIP je Einwohner, Tsd €", de(sumA(Dd.bl.map((d) => d.bip * d.pop)) / sumA(Dd.bl.map((d) => d.pop)), 1), de(Dd.mn.bip, 1), "нэрлэсэн, ханшаар"]); X.row(["Vergleich", "Gini netto", de(Gi.de.n.g, 3), de(Gi.mn.n.g, 3), "загварын"]);
        X.row(["Vergleich", "Altenquotient / Medianalter", `${de(Py.de.i0.aq, 1)} / ${de(Py.de.i0.md, 1)}`, `${de(Py.mn.i0.aq, 1)} / ${de(Py.mn.i0.md, 1)}`, "65+ / 20–64"]); X.step(5);
        X.result("<b>DE ↔ MN:</b> Германд үнийн өсөлт ба ажилгүйдэл бага, орлогын тэгш бус байдал шилжүүлгээр буурсан, хүн ам хөгширсөн; Монголд инфляц өндөр, хүн ам залуу. Харьцуулахдаа ижил тодорхойлолт (ILO), ижил суурь он, худалдан авах чадварын паритет (KKP/PPP) зэргийг анхаарна.");
        tut.say("Vergleiche immer gleiche Definitionen und Basisjahre.", "Үргэлж ижил тодорхойлолт, суурь онтой харьцуул."); }
      else if (k === "next") { const y = yi() >= 5 ? 1 : yi() + 1; X.setParam("jahr", String(YRS[y])); if (th() !== "vpi") X.setParam("thema", "vpi"); refresh(); X.note(`Berichtsjahr ${YRS[y]}: Inflation ${de(V.out[y].inf, 1)} % (Laspeyres)`); }
      else if (k === "neu") { seed = newSeed(); genD(); refresh(); X.result(null); }
    },
    tick(dt, t) { dt = clamp(fin(dt), 0, 0.05); tut.tick(t); if (dirty && Dd && g8(dt)) drawScr(); },
    read() {
      if (!Dd) return []; const y = yi();
      return [["VPI Laspeyres / Paasche " + YRS[y], `${de(V.out[y].L, 1)} / ${de(V.out[y].P, 1)}`], ["Inflation " + YRS[y], de(V.out[y].inf, 1), "%"], ["ALQ Deutschland", de(A.bund, 2), "%"], ["Gini netto DE / MN", `${de(Gi.de.n.g, 3)} / ${de(Gi.mn.n.g, 3)}`], ["Altenquotient DE / MN", `${de(Py.de.i0.aq, 1)} / ${de(Py.mn.i0.aq, 1)}`]];
    },
    busy: () => false,
    snap: () => ({ seed, GS }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed), g = s.GS && typeof s.GS === "object" ? s.GS : null;
      if (g) for (const l of ["de", "mn"]) { const o = g[l] && typeof g[l] === "object" ? g[l] : {}; GS[l] = { s: clamp(+o.s || GS[l].s, 0.1, 2), t: clamp(Number.isFinite(+o.t) ? +o.t : GS[l].t, 0, 0.9), f: clamp(+o.f || GS[l].f, 0.5, 6) }; }
      if (ns !== seed || !Dd) { seed = ns; genD(); } refresh();
    },
    dispose() { ptr.off(); tut.dispose(); },
  };
};

/* ======================= umfrage — Fragebogen: Codebuch, Plausibilität, Umpolen, fehlende Werte, Cronbachs α, Kreuztabelle ======================= */
// Codebuch: [Variable, Name, Label (DE), min, max, Hinweis]; z3, z5 — сөрөг томъёолол (umzupolen)
const CB = [["v01", "geschl", "Geschlecht: 1 w, 2 m, 3 d", 1, 3], ["v02", "alter", "Alter in Jahren", 17, 70], ["v03", "fach", "Studienfach: 1 BWL, 2 Statistik, 3 Informatik", 1, 3],
  ["v04", "z1", "Lehrveranstaltungen gut organisiert (+)", 1, 5], ["v05", "z2", "Betreuung durch Lehrende gut (+)", 1, 5], ["v06", "z3", "fühle mich oft überfordert (−)", 1, 5],
  ["v07", "z4", "Prüfungsanforderungen transparent (+)", 1, 5], ["v08", "z5", "bereue meine Studienwahl (−)", 1, 5], ["v09", "z6", "würde Studium wieder wählen (+)", 1, 5], ["v10", "empf", "Weiterempfehlung: 1 ja, 2 nein", 1, 2]];
const REV = [0, 0, 1, 0, 1, 0], LAMI = [0.8, 0.75, 0.7, 0.7, 0.85, 0.9], FACHN = ["BWL", "Statistik", "Informatik"];
const GL_UMF = [["Fragebogen", "асуулгын хуудас"], ["Codebuch", "кодын дэвтэр (хувьсагчийн тодорхойлолт)"], ["fehlender Wert", "дутуу утга"], ["keine Angabe (−99)", "хариулаагүй"], ["weiß nicht (−98)", "мэдэхгүй"],
  ["Plausibilitätsprüfung", "үнэмшилтэй эсэхийн шалгалт"], ["Durchklicker", "бодолгүй ижил хариулагч (straightlining)"], ["umpolen, recodieren", "эргүүлж кодлох"], ["fallweiser Ausschluss (listwise)", "бүрэн бус тохиолдлыг хасах"],
  ["Imputation", "дутуу утгыг нөхөх"], ["Reliabilität", "найдвартай байдал"], ["Trennschärfe", "асуултын ялгах чадвар (засварласан r_it)"], ["Kreuztabelle", "хөндлөн хүснэгт"], ["erwartete Häufigkeit", "хүлээгдэж буй давтамж"],
  ["Unabhängigkeit", "бие даасан байдал"], ["Ausreißer", "хэт утга"], ["Likert-Skala", "Ликертийн шатлал"]];
const MTN = { lw: "listwise (fallweiser Ausschluss)", mean: "Mittelwert-Imputation", pers: "personenbezogener Mittelwert (≥ 4 von 6)" };

M.umfrage = (X) => {
  const P = X.p, NR = 40, NV = 10, MX0 = -2.4, MDX = 0.52, MZ0 = -2.35, MDZ = 0.115, NS = 20;
  const ptr = ptrTrack(X), g8 = gate(8);
  let seed = 1, N = 0, raw = null, cur = null, fl = null, ex = null, tru = null, trueM = NaN, sl = null, S = null, pre = null, scanP = 0, scanning = false, al = null, kr = null, dirty = true, mtSeen = new Set(), recN = 0;
  room(X, "uni", "Institut für Empirische Sozialforschung · Судалгааны өгөгдлийн төв", { sx: -3.9, sw: 7.0 });
  // ширээ, асуулгын хуудсын овоо, сканер
  X.add(X.box(3.2, 0.55, 1.5, "#e7e5e4", { r: 0.6 }), -5.6, 0, -0.5); X.add(X.box(1.0, 0.32, 0.8, "#1f2937", { r: 0.4 }), -5.6, 0.55, -0.5);
  const scL = own(X, "#22d3ee", { e: "#22d3ee", ei: 0.2 }); X.add(new T.Mesh(boxG(0.8, 0.03, 0.06), scL), -5.6, 0.87, -0.12); X.label("Scanner (скан)", [-5.6, 1.15, -0.5]);
  const sheets = imesh(X, boxG(0.5, 0.012, 0.66), own(X, "#fafafa", { r: 0.8 }), 2 * NS + 1); sheets.castShadow = true;
  X.tag(sheets, "Fragebögen (асуулгын хуудас) — зүүн: уншаагүй, баруун: уншсан");
  // 3D Datenmatrix: эхний 40 тохиолдол × 10 хувьсагч; өндөр — утга (Codebuch-ийн хүрээнд), өнгө — төлөв
  X.add(X.box(10 * MDX + 0.3, 0.05, NR * MDZ + 0.3, "#0f172a", { r: 0.6 }), MX0 + 4.5 * MDX, 0, MZ0 + (NR - 1) * MDZ / 2);
  const cells = imesh(X, boxG(0.44, 1, 0.095), own(X, "#ffffff", { r: 0.45 }), NR * NV); cells.castShadow = true;
  const CC = { val: "#60a5fa", code: "#475569", sys: "#e2e8f0", bad: "#dc2626", rec: "#a855f7", imp: "#22c55e", dk: "#f97316", lw: "#64748b", out: "#facc15" }, cc = {}; for (const k in CC) cc[k] = X.col(CC[k]); for (let k = 0; k < NR * NV; k++) { cells.setColorAt(k, cc.val); hide(cells, k); }
  X.tag(cells, "Datenmatrix (өгөгдлийн матриц): мөр — тохиолдол, багана — хувьсагч. Дарж утгыг харна", () => { const h = ptr.hit(cells); if (!h || !raw) return; const i = (h.instanceId / NV) | 0, v = h.instanceId % NV; if (i >= N) return;
    const rv = raw[i * NV + v], cv = cur[i * NV + v], f = ["gültig", "Missing-Code", "system-missing", "unplausibel → fehlend", "umgepolt", "imputiert"][fl[i * NV + v]] || "";
    X.note(`Fall ${i + 1} · ${CB[v][0]} ${CB[v][1]}: Rohwert ${rv} → ${Number.isFinite(cv) ? de(cv, Number.isInteger(cv) ? 0 : 2) : "fehlend (дутуу)"} (${f})${ex[i] === 1 ? " · Durchklicker — ausgeschlossen" : ex[i] === 2 ? " · listwise ausgeschlossen" : ""}`); });
  const hp = plate(X, 10 * MDX, 0.34, 1024, true); hp.m.position.set(MX0 + 4.5 * MDX, 0.06, MZ0 - 0.32);
  CB.forEach((v, k) => txt(hp.c, `${v[0]} ${v[1]}`, (k + 0.5) / 10 * hp.W, hp.H / 2, { f: F(19, 800), c: "#ffffff", a: "center" })); hp.up();
  const scr = wallScreen(X, 6.0, 2.7, 4.6, 2.2, -3.44); X.tag(scr.mesh, "Codebuch ба боловсруулалтын төлөв");
  const tut = tutor(X, 6.9, 1.9, [["Fehlende Werte zuerst im Codebuch definieren!", "Дутуу утгын кодыг эхлээд Codebuch-д тодорхойл!"], ["Negativ formulierte Items müssen umgepolt werden.", "Сөрөг томъёолсон асуултыг эргүүлж кодлох ёстой."],
    ["Ein Ausreißer ist nicht automatisch ein Fehler.", "Хэт утга бол автоматаар алдаа биш."], ["Bei MAR verzerrt der listenweise Ausschluss die Schätzung.", "MAR үед бүрэн бус тохиолдлыг хасах нь үнэлгээг хазайлгана."],
    ["Cronbachs Alpha ab 0,7 gilt als akzeptabel.", "Кронбахын α ≥ 0,7 — хүлээн зөвшөөрөгдөхүйц."], ["Erwartete Häufigkeiten sollten mindestens 5 sein.", "Хүлээгдэж буй давтамж ≥ 5 байх ёстой."]]);

  function gen() {
    const r = rng(seed ^ 0x0f0e), m = clamp(+P.miss || 0, 0, 40) / 100, mar = P.mech === "mar", er = clamp(+P.err || 0, 0, 15) / 100, dk = clamp(+P.dk || 0, 0, 20) / 100, FE = [0, 0.3, -0.2], FE2 = [0, 0.5, -0.4];
    N = clamp(+P.n | 0, 60, 400); raw = new Float64Array(N * NV); tru = new Float64Array(N); sl = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const o = i * NV, fa = (r() * 3) | 0, alt = clamp(Math.round(19 + Math.abs(r.g()) * 2.5 + (r() < 0.18 ? 6 + r() * 30 : 0)), 17, 70), th = FE[fa] + r.g() - 0.04 * Math.max(0, alt - 25);
      raw[o] = r() < 0.52 ? 1 : r() < 0.95 ? 2 : 3; raw[o + 1] = alt; raw[o + 2] = fa + 1; let t = 0;
      for (let j = 0; j < 6; j++) { let x = clamp(Math.round(3 + 1.05 * LAMI[j] * th + 0.75 * r.g()), 1, 5); if (REV[j]) x = 6 - x; raw[o + 3 + j] = x; t += REV[j] ? 6 - x : x; }
      tru[i] = t / 6; raw[o + 9] = r() < 1 / (1 + Math.exp(-(0.2 + 1.1 * th + FE2[fa]))) ? 1 : 2;
      if (r() < dk) { sl[i] = 1; const v = r() < 0.5 ? 5 : 4; for (let j = 0; j < 6; j++) raw[o + 3 + j] = v; }
      for (let j = 0; j < 6; j++) if (r() < (mar ? m * (alt >= 30 ? 2.6 : 0.55) : m)) raw[o + 3 + j] = r() < 0.8 ? -99 : -98;
      if (r() < m * 0.3) raw[o] = -99;
      if (r() < er) { const c = [0, 1, 3, 4, 5, 6, 7, 8, 9][(r() * 9) | 0]; raw[o + c] = c === 0 ? [4, 9][(r() * 2) | 0] : c === 1 ? [230, 3][(r() * 2) | 0] : c === 9 ? 3 : [0, 6, 7, 33][(r() * 4) | 0]; }
    }
    let s = 0, n = 0; for (let i = 0; i < N; i++) if (!sl[i]) { s += tru[i]; n++; } trueM = s / Math.max(1, n);
    cur = Float64Array.from(raw); fl = new Uint8Array(N * NV); ex = new Uint8Array(N); S = { cb: 0, pl: null, rc: 0, mi: "" }; pre = null; al = null; kr = null; scanP = 0; scanning = false;
  }
  // үзүүлэлт: хасагдаагүй тохиолдлууд, 6 асуулт бүрэн; шкалын дундаж, SD, дутуу %, α
  function metr() {
    const rows = []; let miss = 0, cellsN = 0;
    for (let i = 0; i < N; i++) { if (ex[i]) continue; const o = i * NV + 3; let ok = true; for (let j = 0; j < 6; j++) { cellsN++; if (!Number.isFinite(cur[o + j])) { miss++; ok = false; } } if (ok) rows.push(i); }
    const sc = rows.map((i) => { let t = 0; for (let j = 0; j < 6; j++) t += cur[i * NV + 3 + j]; return t / 6; });
    return { n: rows.length, rows, miss: cellsN ? miss / cellsN * 100 : 0, m: meanA(sc), sd: sdA(sc), bias: meanA(sc) - trueM };
  }
  function alpha(rows) {
    const k = 6, n = rows.length; if (n < 3) return null; const it = [0, 1, 2, 3, 4, 5].map((j) => rows.map((i) => cur[i * NV + 3 + j])), tot = rows.map((_, q) => sumA(it.map((a) => a[q])));
    const vi = it.map(varA), vt = varA(tot), a = k / (k - 1) * (1 - sumA(vi) / vt);
    const del = it.map((_, j) => { const t2 = tot.map((v, q) => v - it[j][q]); let s = 0; it.forEach((x, jj) => { if (jj !== j) s += vi[jj]; }); return (k - 1) / (k - 2) * (1 - s / varA(t2)); });
    const rit = it.map((x, j) => { const t2 = tot.map((v, q) => v - x[q]), mx = meanA(x), mt = meanA(t2); let sxy = 0, sxx = 0, syy = 0; for (let q = 0; q < n; q++) { const dx = x[q] - mx, dy = t2[q] - mt; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; } return sxy / Math.sqrt(sxx * syy || 1); });
    return { a, del, rit, n };
  }
  function cross() {
    const O = [[0, 0], [0, 0], [0, 0]]; let n = 0;
    for (let i = 0; i < N; i++) { if (ex[i] === 1) continue; const f = cur[i * NV + 2], e = cur[i * NV + 9]; if (!Number.isInteger(f) || !Number.isInteger(e) || f < 1 || f > 3 || e < 1 || e > 2) continue; O[f - 1][e - 1]++; n++; }
    const rs = O.map((r) => r[0] + r[1]), cs = [0, 1].map((c) => O[0][c] + O[1][c] + O[2][c]); let chi = 0, low = 0; const E = O.map((r, a) => r.map((_, b) => rs[a] * cs[b] / Math.max(1, n)));
    E.forEach((r, a) => r.forEach((e, b) => { if (e > 0) chi += (O[a][b] - e) ** 2 / e; if (e < 5) low++; }));
    return { O, E, n, chi, df: 2, p: pChi(chi, 2), V: Math.sqrt(chi / Math.max(1, n)), low };
  }
  // боловсруулалтын алхмууд
  function doCB() { let k = 0; for (let q = 0; q < N * NV; q++) if (raw[q] === -99 || raw[q] === -98) { if (fl[q] !== 3) { cur[q] = NaN; fl[q] = 2; } k++; } S.cb = 1; return k; }
  function doPL() {
    let bad = 0, dk = 0, out = 0; for (let i = 0; i < N; i++) for (let v = 0; v < NV; v++) { const q = i * NV + v, x = cur[q]; if (!Number.isFinite(x)) continue; if (x < CB[v][3] || x > CB[v][4] || !Number.isInteger(x)) { cur[q] = NaN; fl[q] = 3; bad++; } }
    for (let i = 0; i < N; i++) { let n = 0, same = true; const a = raw[i * NV + 3]; for (let j = 0; j < 6; j++) { const x = raw[i * NV + 3 + j]; if (x >= 1 && x <= 5) n++; if (x !== a) same = false; } if (same && n === 6 && !ex[i]) { ex[i] = 1; dk++; } }
    const ag = []; for (let i = 0; i < N; i++) if (Number.isFinite(cur[i * NV + 1])) ag.push(cur[i * NV + 1]); const ma = meanA(ag), sa = sdA(ag); for (let i = 0; i < N; i++) if ((cur[i * NV + 1] - ma) / sa > 3) out++;
    let hit = 0; for (let i = 0; i < N; i++) if (sl[i] && ex[i] === 1) hit++;
    S.pl = { bad, dk, out, hit, slN: sumA(sl) }; return S.pl;
  }
  function doRC() { for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) if (REV[j]) { const q = i * NV + 3 + j; if (Number.isFinite(cur[q]) && cur[q] >= 1 && cur[q] <= 5) { cur[q] = 6 - cur[q]; fl[q] = 4; } } S.rc = 1; }
  function doMI(m0) {
    const mt = Object.hasOwn(MTN, m0 ?? P.mt) ? (m0 ?? P.mt) : "lw";
    if (!pre) pre = { cur: Float64Array.from(cur), fl: Uint8Array.from(fl), ex: Uint8Array.from(ex) }; else { cur.set(pre.cur); fl.set(pre.fl); ex.set(pre.ex); }
    const im = [0, 1, 2, 3, 4, 5].map((j) => { const a = []; for (let i = 0; i < N; i++) if (!ex[i] && Number.isFinite(cur[i * NV + 3 + j])) a.push(cur[i * NV + 3 + j]); return meanA(a); });
    for (let i = 0; i < N; i++) { if (ex[i]) continue; const o = i * NV + 3, obs = []; for (let j = 0; j < 6; j++) if (Number.isFinite(cur[o + j])) obs.push(cur[o + j]); if (obs.length === 6) continue;
      if (mt === "lw" || (mt === "pers" && obs.length < 4)) { ex[i] = 2; continue; }
      const pm = meanA(obs); for (let j = 0; j < 6; j++) if (!Number.isFinite(cur[o + j])) { cur[o + j] = mt === "mean" ? im[j] : pm; fl[o + j] = 5; } }
    S.mi = mt; mtSeen.add(mt + "|" + (P.mech === "mar" ? "mar" : "mcar"));
  }
  function draw3D() {
    const shown = Math.min(NR, N), vis = scanning ? Math.floor(scanP / N * shown) : scanP >= N ? shown : 0;
    for (let i = 0; i < NR; i++) for (let v = 0; v < NV; v++) { const k = i * NV + v, x = MX0 + v * MDX, z = MZ0 + i * MDZ;
      if (i >= vis) { hide(cells, k); continue; } const q = i * NV + v, rv = raw[q], cv = cur[q], f = fl[q]; let h, c;
      if (ex[i] === 1) { h = 0.06; c = cc.dk; } else if (f === 3) { h = 0.02; c = cc.bad; } else if (f === 2) { h = 0.02; c = cc.sys; } else if (rv === -99 || rv === -98) { h = 0.03; c = cc.code; }
      else { const lo = CB[v][3], hi = CB[v][4], u = (Number.isFinite(cv) ? cv : rv); if (u < lo || u > hi) { h = 0.9; c = cc.bad; } else { h = 0.06 + 0.4 * (u - lo) / ((hi - lo) || 1); c = ex[i] === 2 ? cc.lw : f === 4 ? cc.rec : f === 5 ? cc.imp : cc.val; } }
      put(cells, k, x, 0.05, z, 1, h, 1); cells.setColorAt(k, c); }
    cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true;
  }
  function drawSheets(t) {
    const pr = N ? scanP / N : 0, nl = Math.round((1 - pr) * NS), nr = Math.round(pr * NS);
    for (let k = 0; k < NS; k++) { if (k < nl) put(sheets, k, -6.75, 0.55 + k * 0.014, -0.5); else hide(sheets, k); if (k < nr) put(sheets, NS + k, -4.45, 0.55 + k * 0.014, -0.5); else hide(sheets, NS + k); }
    if (scanning) { const u = (t * 2.2) % 1; put(sheets, 2 * NS, lerp(-6.75, -4.45, u), 0.9 + Math.sin(u * Math.PI) * 0.25, -0.5); } else hide(sheets, 2 * NS);
    sheets.instanceMatrix.needsUpdate = true; scL.emissiveIntensity = scanning ? 1.5 + Math.sin(t * 20) : 0.2;
  }
  function drawScr() {
    dirty = false; const mm = scanP >= N ? metr() : null;
    scr.set((c, W, H) => {
      txt(c, `Codebuch · Studienzufriedenheit (N = ${N}, ${P.mech === "mar" ? "MAR" : "MCAR"})`, 24, 30, { f: F(24, 800), c: "#93c5fd", mw: 900 }); txt(c, "Missing: −99 keine Angabe, −98 weiß nicht", W - 24, 30, { f: F(17, 700), c: "#fbbf24", a: "right" });
      CB.forEach((v, k) => { const y = 72 + k * 34; txt(c, v[0], 24, y, { f: FM(19, 800), c: "#f8fafc" }); txt(c, v[1], 100, y, { f: FM(19, 700), c: "#a5b4fc" }); txt(c, v[2], 210, y, { f: F(18, 600), c: k >= 3 && k <= 8 && REV[k - 3] ? "#f0abfc" : "#e2e8f0", mw: 700 }); txt(c, `${v[3]}–${v[4]}`, 1000, y, { f: FM(18, 700), c: "#cbd5e1", a: "right" }); txt(c, "−99, −98", W - 24, y, { f: FM(17, 600), c: "#64748b", a: "right" }); });
      const st = [`Einlesen ${scanP >= N ? "✓" : Math.round(scanP / Math.max(1, N) * 100) + " %"}`, `Codebuch ${S.cb ? "✓" : "—"}`, `Plausibilität ${S.pl ? `✓ (${S.pl.bad} unpl., ${S.pl.dk} DK)` : "—"}`, `Umpolen ${S.rc ? "✓" : "—"}`, `Fehlend: ${S.mi ? MTN[S.mi].split(" (")[0] : "—"}`];
      txt(c, st.join("  ·  "), 24, H - 64, { f: F(18, 800), c: "#86efac", mw: W - 48 });
      if (mm) txt(c, `n gültig ${mm.n} · fehlend ${de(mm.miss, 1)} % · Skalenmittel ${de(mm.m, 2)} (wahr ${de(trueM, 2)}) · SD ${de(mm.sd, 2)}${al ? ` · α ${de(al.a, 3)}` : ""}${kr ? ` · χ² ${de(kr.chi, 2)}` : ""}`, 24, H - 28, { f: F(18, 700), c: "#e2e8f0", mw: W - 48 });
    });
  }
  function setChart() {
    const cv = pick(P.cv, ["items", "alpha", "kreuz"], "items");
    X.chartCfg({ x: cv === "kreuz" ? "Studienfach × Weiterempfehlung" : "Item", y: cv === "items" ? "Mittelwert (1–5)" : cv === "alpha" ? "α wenn Item gelöscht / r_it" : "Häufigkeit", type: "line", series: [{ n: "" }], xr: null, yr: null, lines: cv === "alpha" && al ? [{ y: al.a, n: `α = ${de(al.a, 3)}`, c: "#dc2626" }] : [], logy: false });
    if (scanP < N) { X.bars([]); return; }
    if (cv === "items") { X.bars([0, 1, 2, 3, 4, 5].map((j) => { const a = []; for (let i = 0; i < N; i++) { const v = cur[i * NV + 3 + j]; if (!ex[i] && Number.isFinite(v) && v >= 1 && v <= 5) a.push(v); } return [`z${j + 1}${REV[j] ? (S.rc ? " ↺" : " (−)") : ""}`, +nf(meanA(a), 2) || 0, REV[j] ? (S.rc ? "#a855f7" : "#f97316") : "#2563eb"]; })); return; }
    if (cv === "alpha") { X.bars(al ? al.del.flatMap((d, j) => [[`z${j + 1} α−`, +nf(d, 3) || 0, d > al.a ? "#dc2626" : "#2563eb"], [`z${j + 1} r_it`, +nf(al.rit[j], 3) || 0, "#94a3b8"]]) : []); return; }
    X.bars(kr ? kr.O.flatMap((r, a) => [[`${FACHN[a]} ja (B)`, r[0], "#16a34a"], [`${FACHN[a]} ja (E)`, +nf(kr.E[a][0], 1), "#86efac"], [`${FACHN[a]} nein (B)`, r[1], "#dc2626"], [`${FACHN[a]} nein (E)`, +nf(kr.E[a][1], 1), "#fca5a5"]]) : []);
  }
  function upd() { draw3D(); setChart(); dirty = true; }
  function row(step, note) { const m = metr(); X.row([step, m.n, +m.miss.toFixed(2), +fin(m.m).toFixed(3), +fin(m.sd).toFixed(3), S.cb && S.rc ? +fin(m.bias).toFixed(3) : "—", al ? +al.a.toFixed(3) : "—", note]); recN++; return m; }
  const need = () => { if (scanP < N) { X.note("Эхлээд асуулгын хуудсуудыг уншина уу («Fragebögen einlesen»)"); return true; } return false; };
  function rebuild() { gen(); upd(); }

  return {
    title: "Fragebogen-Daten: Codebuch, Plausibilitätsprüfung, Umpolen, fehlende Werte, Cronbachs α ба Kreuztabelle",
    goal: "«Studienzufriedenheit» асуулгын (N = 60–400) түүхий өгөгдлийг шинжилгээнд бэлтгэх: <b>Codebuch</b>-ийн дагуу −99/−98 кодыг дутуу утга болгох, <b>Plausibilitätsprüfung</b>-аар хүрээнээс гарсан утга, <b>Durchklicker</b>-ийг илрүүлэх, сөрөг томъёолсон асуултыг <b>umpolen</b>, дутуу утгыг MCAR/MAR нөхцөлд <b>listwise ↔ Imputation</b>-аар боловсруулж хазайлтыг харьцуулах, <b>Cronbachs α</b>, Trennschärfe, <b>Kreuztabelle χ²</b> ба Cramérs V-г тооцох.",
    kit: ["Papierfragebögen + Scanner (уншуулах)", "3D Datenmatrix: 40 тохиолдол × 10 хувьсагч (өндөр — утга, өнгө — төлөв)", "Codebuch (v01–v10), Likert 1–5, Missing-Codes −99/−98", "Statistik-Monitor, Lina — виртуал туслах"],
    theory: "<p><b>Codebuch:</b> хувьсагч бүрийн нэр, шошго, утгын хүрээ, Missing-Code-ийг тодорхойлно. Кодыг дутуу гэж зарлахгүй бол −99 нь дундажид орж үр дүнг гажуудуулна.</p>" +
      "<p><b>Plausibilitätsprüfung:</b> хүрээнээс гарсан (Alter 230, Likert 7) эсвэл бүхэл биш утгыг алдаа гэж тэмдэглэнэ; <b>Durchklicker</b> — эерэг ба сөрөг томъёолсон бүх асуултад ижил хариу (дотоод зөрчилтэй) — тохиолдлыг хасна. Ausreißer (|z| &gt; 3) нь алдаа биш — шалгаад хадгална.</p>" +
      "<p><b>Umpolen:</b> x′ = (min + max) − x = 6 − x (Likert 1–5). <b>Fehlende Werte:</b> MCAR — дутуу байх магадлал бүх утгаас үл хамаарна; MAR — ажиглагдсан хувьсагчаас (энд Alter) хамаарна. Listwise — MCAR-д хазайлтгүй боловч n буурна; MAR-д хазайлттай. Mittelwert-Imputation — дисперсийг бууруулж α, корреляцийг гажуудуулна. Шинжлэх ухааны стандарт — Multiple Imputation (MI) эсвэл FIML.</p>" +
      "<p><b>Cronbachs α</b> = k/(k−1)·(1 − Σs²<sub>i</sub>/s²<sub>X</sub>); ≥ 0,7 хүлээн зөвшөөрөгдөхүйц, ≥ 0,8 сайн. Trennschärfe r<sub>it</sub> — асуулт ба бусад асуултын нийлбэрийн корреляц (&lt; 0,3 сул). <b>χ²-Unabhängigkeitstest:</b> E<sub>ij</sub> = n<sub>i·</sub>n<sub>·j</sub>/n, χ² = Σ(O − E)²/E, df = (r−1)(c−1); E &lt; 5 нүд олон бол Fisher-ийн нарийн тест. Cramérs V = √(χ²/(n·(min(r,c) − 1))).</p>" + glossHtml(GL_UMF),
    safety: "Өгөгдөл — seed-тэй синтетик сургалтын асуулга. Бодит судалгаанд оролцогчийн мэдээлэлтэй зөвшөөрөл (informierte Einwilligung), DSGVO-ийн дагуу нэргүйжүүлэлт, түүхий өгөгдлийг өөрчлөхгүй хадгалж бүх засварыг синтаксаар баримтжуулна (Reproduzierbarkeit). Цаасан асуулгыг түгжээтэй шүүгээнд хадгална.",
    steps: ["Fragebögen einlesen — Datenmatrix-ийг үүсгэнэ", "Codebuch: −99/−98-ийг дутуу утга болгон тодорхойлно", "Plausibilitätsprüfung: хүрээнээс гарсан утга ба Durchklicker-ийг илрүүлнэ", "Umpolen: сөрөг томъёолсон z3, z5-ыг (6 − x) эргүүлнэ", "Fehlende Werte: хоёр аргыг (эсвэл MCAR ↔ MAR) харьцуулна", "Cronbachs α ба Kreuztabelle χ²-ыг тооцож тайлагнана"],
    params: [
      { k: "n", n: "Stichprobe N (оролцогч)", min: 60, max: 400, step: 10, v: 200 },
      { k: "miss", n: "Anteil fehlender Werte", u: "%", min: 0, max: 30, step: 1, v: 10 },
      { k: "mech", n: "Ausfallmechanismus", opts: [["mcar", "MCAR — völlig zufällig"], ["mar", "MAR — abhängig vom Alter"]], v: "mar" },
      { k: "err", n: "Erfassungsfehler (бичилтийн алдаа)", u: "%", min: 0, max: 10, step: 1, v: 4 },
      { k: "dk", n: "Durchklicker", u: "%", min: 0, max: 15, step: 1, v: 5 },
      { k: "mt", n: "Fehlende Werte: Methode", opts: Object.entries(MTN), v: "lw" },
      { k: "cv", n: "График", opts: [["items", "Item-Mittelwerte"], ["alpha", "α wenn Item gelöscht, Trennschärfe"], ["kreuz", "Kreuztabelle: beobachtet / erwartet"]], v: "items" },
    ],
    actions: [{ k: "scan", n: "Fragebögen einlesen (скан)", pri: true, icon: "play" }, { k: "cb", n: "Codebuch anwenden", icon: "list" }, { k: "pl", n: "Plausibilität prüfen", icon: "search" }, { k: "rc", n: "Umpolen (z3, z5)", icon: "repeat" },
      { k: "mi", n: "Fehlende Werte behandeln", icon: "check" }, { k: "al", n: "Cronbachs α", icon: "calc" }, { k: "kr", n: "Kreuztabelle + χ²", icon: "board" }, { k: "neu", n: "Neue Befragung (seed)", icon: "shuffle" }],
    chart: { x: "Item", y: "Mittelwert", type: "line", series: [{ n: "" }] },
    cols: ["Schritt (алхам)", "n gültig", "fehlend, %", "Skalenmittel", "SD", "Bias (− wahr)", "α", "Hinweis (тайлбар)"],
    view: { pos: [0.0, 9.0, 15.0], target: [-0.2, 0.9, -0.5] },
    reset() { seed = newSeed(); mtSeen.clear(); recN = 0; rebuild(); X.result(null); tut.say("Willkommen! Zuerst die Fragebögen einlesen.", "Тавтай морил! Эхлээд асуулгын хуудсуудыг уншуулъя."); },
    onParam(k) {
      if (!raw) return;
      if (k === "cv") { setChart(); return; }
      if (k === "mt") { if (S.mi) { doMI(); al = null; upd(); } return; }
      const was = scanP >= N; rebuild(); if (was) { scanP = N; upd(); }
      X.note("Шинэ параметрээр өгөгдөл дахин үүслээ — боловсруулалтыг эхнээс нь хийнэ");
    },
    onAction(k) {
      if (!raw) return;
      if (k === "scan") { if (scanning) return; if (scanP >= N) { X.note("Аль хэдийн уншсан"); return; } scanning = true; X.act("scan", { on: true, n: "Einlesen läuft…" }); return; }
      if (k === "neu") { seed = newSeed(); rebuild(); X.result(null); return; }
      if (need()) return;
      if (k === "cb") { if (S.cb) { X.note("Codebuch аль хэдийн хэрэглэгдсэн"); return; } const n = doCB(); X.step(1); upd(); const m = row("Codebuch: −99/−98 → fehlend", `${n} Missing-Codes`);
        X.result(`<b>Codebuch:</b> ${n} нүдэнд −99/−98 код байсныг <i>system-missing</i> болгов. Шкалын дундаж одоо ${de(m.m, 2)} — кодыг тодорхойлохоос өмнө −99 дундажид орж үр дүнг гажуудуулж байсан.`); tut.next(); }
      else if (k === "pl") { if (S.pl) { X.note("Plausibilitätsprüfung аль хэдийн хийгдсэн"); return; } const p = doPL(); X.step(2); upd(); row("Plausibilität + Durchklicker", `${p.bad} unplausibel, ${p.dk} DK, ${p.out} Ausreißer`);
        X.result(`<b>Plausibilitätsprüfung:</b> ${p.bad} утга Codebuch-ийн хүрээнээс гарсан → fehlend${S.cb ? "" : " (Codebuch хэрэглээгүй тул −99/−98 ч энд орсон!)"}; <b>${p.dk}</b> Durchklicker хасагдав (жинхэнэ ${p.slN}-аас ${p.hit}); Alter-ийн Ausreißer (|z| &gt; 3): ${p.out} — алдаа биш, хадгална.`);
        tut.say("Ausreißer prüfen, nicht blind löschen!", "Хэт утгыг шалга, сохроор бүү устга!"); }
      else if (k === "rc") { if (S.rc) { X.note("z3, z5 аль хэдийн эргүүлэгдсэн — дахин эргүүлбэл буцна"); return; } const a0 = alpha(metr().rows); doRC(); X.step(3); upd(); const a1 = alpha(metr().rows); row("Umpolen z3, z5", `α ${a0 ? de(a0.a, 2) : "—"} → ${a1 ? de(a1.a, 2) : "—"}`);
        X.result(`<b>Umpolen:</b> z3 «überfordert», z5 «bereue Studienwahl» → x′ = 6 − x. Cronbachs α ${a0 ? de(a0.a, 3) : "—"} → <b>${a1 ? de(a1.a, 3) : "—"}</b>: эргүүлэхээс өмнө сөрөг асуултууд нийлбэрийг «устгаж» байсан.`); }
      else if (k === "mi") { doMI(); al = null; upd(); const m = row(`Fehlend: ${MTN[S.mi].split(" (")[0]} (${P.mech === "mar" ? "MAR" : "MCAR"})`, `Bias ${de(metr().bias, 3)}`); const ms = [...mtSeen].length; if (ms >= 2) X.step(4);
        X.result(`<b>${MTN[S.mi]}</b> (${P.mech === "mar" ? "MAR" : "MCAR"}): n гүйцэд = ${m.n}, шкалын дундаж ${de(m.m, 3)} (жинхэнэ ${de(trueM, 3)}, хазайлт ${de(m.bias, 3)}), SD ${de(m.sd, 3)}. ${S.mi === "lw" ? "Listwise — n буурна; MAR-д ахмад (сэтгэл ханамж бага) оролцогчид илүү хасагдаж дундаж дээш хазайна." : S.mi === "mean" ? "Mittelwert-Imputation — n хадгалагдана, гэхдээ SD буурч, MAR-ийн хазайлт үлдэнэ." : "Personenbezogen — тухайн хүний бусад хариултыг ашиглана; ≥ 4 хариулттай үед хүлээн зөвшөөрөгдөнө."}${S.rc ? "" : " <i>(Анхаар: Umpolen хийгээгүй!)</i>"}`); }
      else if (k === "al") { const m = metr(); al = alpha(m.rows); if (!al) { X.note("α тооцоход гүйцэд тохиолдол хүрэлцэхгүй"); return; } X.setParam("cv", "alpha"); upd(); row("Reliabilität (Cronbachs α)", `α = ${de(al.a, 3)}, n = ${al.n}`);
        const worst = al.rit.indexOf(Math.min(...al.rit)); if (S.rc && kr) X.step(5);
        X.result(`<b>Cronbachs α = ${de(al.a, 3)}</b> (n = ${al.n}, k = 6) — ${al.a >= 0.8 ? "gut (сайн)" : al.a >= 0.7 ? "akzeptabel" : al.a >= 0.6 ? "fragwürdig" : "inakzeptabel"}. Хамгийн сул Trennschärfe: z${worst + 1} (r<sub>it</sub> = ${de(al.rit[worst], 2)}; α wenn gelöscht ${de(al.del[worst], 3)}).${S.rc ? "" : " <b>Umpolen хийгээгүй тул α бага/сөрөг!</b>"}`);
        tut.say(al.a >= 0.7 ? `Alpha ${de(al.a, 2)} – die Skala ist reliabel.` : `Alpha ${de(al.a, 2)} – hast du umgepolt?`, al.a >= 0.7 ? `α = ${de(al.a, 2)} — шкал найдвартай.` : `α = ${de(al.a, 2)} — эргүүлж кодолсон уу?`); }
      else if (k === "kr") { kr = cross(); X.setParam("cv", "kreuz"); upd(); X.row(["Kreuztabelle Fach × Empfehlung", kr.n, "—", "—", "—", "—", al ? +al.a.toFixed(3) : "—", `χ²(${kr.df}) = ${de(kr.chi, 2)}, p ${pDE(kr.p)}, V = ${de(kr.V, 3)}`]); if (S.rc && al) X.step(5);
        X.result(`<b>Kreuztabelle Studienfach × Weiterempfehlung</b> (n = ${kr.n}): ${kr.O.map((r, a) => `${FACHN[a]} ja ${r[0]} / nein ${r[1]}`).join("; ")}. <b>χ²(${kr.df}) = ${de(kr.chi, 2)}, p ${pDE(kr.p)}</b>, Cramérs V = ${de(kr.V, 3)} — ${kr.p < 0.05 ? "H₀ (бие даасан) няцаагдана: зөвлөх эсэх нь мэргэжлээс хамаарна" : "H₀-г няцаах үндэслэлгүй"}. ${kr.low ? `E &lt; 5 нүд: ${kr.low} — Fisher-ийн тест хэрэглэнэ.` : "Бүх E ≥ 5."}`); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); tut.tick(t); if (!raw) return;
      if (scanning) { const a = scanP; scanP = Math.min(N, scanP + dt * N / 2.8); if (Math.floor(a / N * NR) !== Math.floor(scanP / N * NR) || scanP >= N) { draw3D(); dirty = true; }
        if (scanP >= N) { scanning = false; X.act("scan", { on: false, n: "Fragebögen einlesen (скан)" }); X.step(0); upd(); const m = metr(); row("Rohdaten eingelesen", `N = ${N}`);
          X.result(`<b>Rohdaten:</b> N = ${N} асуулга уншигдлаа. Түүхий шкалын дундаж ${de(m.m, 2)} — −99/−98 код ба эргүүлээгүй асуултууд орсон тул утгагүй. Codebuch-ээс эхэл.`); } }
      drawSheets(t); if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (!raw) return []; const m = scanP >= N ? metr() : null;
      return [["N (оролцогч)", N], ["Eingelesen", `${Math.round(scanP)}/${N}`], ["n gültig (гүйцэд)", m ? m.n : "—"], ["fehlend", m ? de(m.miss, 1) : "—", "%"], ["Skalenmittel / wahr", m ? `${de(m.m, 2)} / ${de(trueM, 2)}` : "—"], ["Cronbachs α", al ? de(al.a, 3) : "—"], ["χ² (Fach × Empf.)", kr ? `${de(kr.chi, 2)}, p ${pDE(kr.p)}` : "—"]];
    },
    busy: () => scanning,
    snap: () => ({ seed, scanP: Math.round(scanP), scanning, st: [S.cb, S.pl ? 1 : 0, S.rc, S.mi], al: !!al, kr: !!kr }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed), st = Array.isArray(s.st) ? s.st.slice(0, 4) : [];
      const want = [!!st[0], !!st[1], !!st[2], Object.hasOwn(MTN, st[3]) ? st[3] : ""], same = ns === seed && raw && want[0] === !!S.cb && want[1] === !!S.pl && want[2] === !!S.rc && want[3] === S.mi;
      if (!same) { seed = ns; gen(); scanP = clamp(+s.scanP || 0, 0, N); if (scanP >= N) { if (want[0]) doCB(); if (want[1]) doPL(); if (want[2]) doRC(); if (want[3]) doMI(want[3]); } }
      else if (!scanning) scanP = clamp(+s.scanP || 0, 0, N);
      scanning = bool(s.scanning) && scanP < N; al = s.al && scanP >= N ? alpha(metr().rows) : null; kr = s.kr && scanP >= N ? cross() : null; upd();
    },
    dispose() { ptr.off(); tut.dispose(); },
  };
};

/* ======================= software — R / Python / SPSS: t-Test ба Regression, гаралт, тайлбар, APA-Bericht ======================= */
const SWN = { r: "R (RStudio)", py: "Python (SciPy, statsmodels)", spss: "SPSS (Syntax)" };
const GL_SW = [["Signifikanz (p-Wert)", "ач холбогдлын түвшин (p)"], ["Freiheitsgrade (df)", "чөлөөний зэрэг"], ["Teststatistik", "шалгуурын статистик"], ["Konfidenzintervall (KI)", "итгэлцлийн интервал"], ["Mittlere Differenz", "дунджийн зөрүү"],
  ["Varianzgleichheit", "дисперсийн тэгш байдал"], ["Levene-Test", "Левенийн шалгуур"], ["Regressionskoeffizient (B)", "регрессийн коэффициент"], ["standardisierter Koeffizient (Beta)", "стандартчилсан коэффициент"], ["Konstante", "тогтмол гишүүн"],
  ["Bestimmtheitsmaß (R²)", "детерминацын коэффициент"], ["korrigiertes R²", "засварласан R²"], ["Standardfehler", "стандарт алдаа"], ["Effektstärke", "нөлөөний хэмжээ"], ["Residuen", "үлдэгдэл"], ["Ergebnisbericht", "үр дүнгийн тайлан"], ["Nullhypothese (H₀) verwerfen", "тэг таамаглалыг няцаах"]];
// R-маягийн тоо: e-05 (2 оронтой зэрэг)
const sci = (v, d) => v.toExponential(d).replace(/e([+-])(\d)$/, "e$10$2");
const rP = (p) => p < 2.2e-16 ? "< 2.2e-16" : p < 1e-4 ? sci(p, 3) : p.toPrecision(4);
const stars = (p) => p < 0.001 ? "***" : p < 0.01 ? "**" : p < 0.05 ? "*" : p < 0.1 ? "." : "";
function ttest(a, b) {
  const n1 = a.length, n2 = b.length, m1 = meanA(a), m2 = meanA(b), v1 = varA(a), v2 = varA(b), dif = m1 - m2, sp2 = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2);
  const mk = (se, df) => { const t = dif / se, q = tInv(0.975, df); return { t, df, p: pT2(t, df), se, lo: dif - q * se, hi: dif + q * se }; };
  const st = mk(Math.sqrt(sp2 * (1 / n1 + 1 / n2)), n1 + n2 - 2), a1 = v1 / n1, b1 = v2 / n2, we = mk(Math.sqrt(a1 + b1), (a1 + b1) ** 2 / (a1 * a1 / (n1 - 1) + b1 * b1 / (n2 - 1)));
  // Levene (SPSS: төв = дундаж)
  const za = a.map((x) => Math.abs(x - m1)), zb = b.map((x) => Math.abs(x - m2)), ma = meanA(za), mb = meanA(zb), mz = (ma * n1 + mb * n2) / (n1 + n2);
  let ssb = n1 * (ma - mz) ** 2 + n2 * (mb - mz) ** 2, ssw = 0; za.forEach((z) => (ssw += (z - ma) ** 2)); zb.forEach((z) => (ssw += (z - mb) ** 2)); const F = ssb / (ssw / (n1 + n2 - 2));
  const d = dif / Math.sqrt(sp2); return { n1, n2, m1, m2, s1: Math.sqrt(v1), s2: Math.sqrt(v2), dif, st, we, lev: { F, p: pF(F, 1, n1 + n2 - 2) }, d, g: d * (1 - 3 / (4 * (n1 + n2) - 9)) };
}
function ols(x, y) {
  const n = x.length, mx = meanA(x), my = meanA(y); let sxx = 0, sxy = 0, sst = 0; for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; sxy += (x[i] - mx) * (y[i] - my); sst += (y[i] - my) ** 2; }
  const b1 = sxy / sxx, b0 = my - b1 * mx, res = y.map((v, i) => v - b0 - b1 * x[i]), sse = sumA(res.map((e) => e * e)), s = Math.sqrt(sse / (n - 2)), se1 = s / Math.sqrt(sxx), se0 = s * Math.sqrt(1 / n + mx * mx / sxx);
  const t1 = b1 / se1, t0 = b0 / se0, r2 = 1 - sse / sst, F = (sst - sse) / (sse / (n - 2)), q = tInv(0.975, n - 2), rs = sortN(res);
  return { n, b0, b1, se0, se1, t0, t1, p0: pT2(t0, n - 2), p1: pT2(t1, n - 2), r2, ar2: 1 - (1 - r2) * (n - 1) / (n - 2), s, F, pF: pF(F, 1, n - 2), ssr: sst - sse, sse, sst, beta: b1 * Math.sqrt(sxx / sst), ci: [b0 - q * se0, b0 + q * se0, b1 - q * se1, b1 + q * se1], rq: [0, 0.25, 0.5, 0.75, 1].map((p) => quart(rs, p, "r7")) };
}
// SPSS-маягийн хүснэгт: cols — өргөнүүд; эхний мөр толгой (мөр таслана)
function tbl(c, x, y, cw, rows, o = {}) {
  const fs = o.fs || 16, lh = fs + 6; let yy = y; c.strokeStyle = "#cbd5e1"; c.lineWidth = 1;
  rows.forEach((r, k) => { const lines = r.map((s, j) => { c.font = k ? FM(fs, 600) : F(fs - 1, 800); return k ? [String(s)] : wrap(c, String(s), cw[j] - 10).slice(0, 2); }), h = Math.max(...lines.map((l) => l.length)) * lh + 6;
    if (!k) { c.fillStyle = "#e2e8f0"; c.fillRect(x, yy, sumA(cw), h); } let xx = x;
    r.forEach((_, j) => { lines[j].forEach((s, q) => txt(c, s, j ? xx + cw[j] - 6 : xx + 6, yy + 4 + lh * (q + 0.5), { f: k ? (j ? FM(fs, 600) : F(fs, 700)) : F(fs - 1, 800), c: "#0f172a", a: j ? "right" : "left", mw: cw[j] - 10 })); xx += cw[j]; });
    c.beginPath(); c.moveTo(x, yy + h); c.lineTo(x + sumA(cw), yy + h); c.stroke(); yy += h; });
  return yy;
}

M.software = (X) => {
  const P = X.p, g8 = gate(10);
  let seed = 1, D = null, Tt = null, Rg = null, ty = 0, typing = false, cmd = "", dirty = true, ran = new Set(), qs = 1, qq = -1, qn = 0, qok = 0, qa = true, Q = null, rep = false;
  room(X, "uni", "PC-Pool · Statistische Software — R · Python · SPSS", { sx: -5.2, sw: 5.2 });
  const scr = wallScreen(X, 7.6, 3.1, 1.6, 2.15, -3.44); X.tag(scr.mesh, "Beamer-Projektion: идэвхтэй программын консол ба гаралт");
  const SWK = ["r", "py", "spss"], mon = SWK.map((k, i) => { const x = -4.4 + i * 3.1; X.add(X.box(2.6, 0.55, 1.2, "#d6d3d1", { r: 0.6 }), x, 0, 0.7); X.add(X.box(1.1, 0.04, 0.36, "#1f2937", { r: 0.5 }), x, 0.55, 1.0);
    const m = X.monitor({ w: 1.5, h: 0.94 }); m.g.scale.setScalar(0.62); m.g.position.set(x, 0.55, 0.42); X.g.add(m.g); X.tag(m.g, `Arbeitsplatz ${i + 1}: ${SWN[k]}`, () => X.setParam("sw", k) || onSw()); return m; });
  X.add(X.box(1.6, 0.55, 1.4, "#d6d3d1", { r: 0.6 }), 5.6, 0, 1.4);
  const pap = plate(X, 1.05, 1.48, 512, false, { solid: true }); pap.m.rotation.x = -Math.PI / 2 + 0.25; pap.m.position.set(5.6, 0.62, 1.4); X.tag(pap.m, "Ergebnisbericht (APA/DGPs) — тайлангийн хуудас");
  const tut = tutor(X, -6.9, 1.7, [["R rechnet t.test standardmäßig als Welch-Test.", "R-ийн t.test анхдагчаар Welch-ийн тест."], ["SciPy ttest_ind nimmt standardmäßig gleiche Varianzen an.", "SciPy-ийн ttest_ind анхдагчаар тэнцүү дисперс гэж үзнэ."],
    ["SPSS zeigt beide Zeilen – der Levene-Test entscheidet.", "SPSS хоёр мөрийг харуулна — Левенийн шалгуур шийднэ."], ["Im deutschen Bericht: p = ,016 ohne führende Null.", "Герман тайланд: p = ,016 — тэгийг эхэнд бичихгүй."], ["Berichte immer auch die Effektstärke.", "Нөлөөний хэмжээг заавал тайлагна."]]);

  const sw = () => pick(P.sw, SWK, "r"), ana = () => (P.ana === "reg" ? "reg" : "t"), alp = () => (P.alp === "0.01" ? 0.01 : 0.05);
  const fs = (v, d) => sw() === "spss" ? de(v, d) : Number.isFinite(v) ? v.toFixed(d) : "NA";
  // анхдагч тохиргоо: R — Welch, Python — Student, SPSS — хоёулаа (Levene)
  const useW = () => P.eqv === "welch" ? true : P.eqv === "student" ? false : sw() === "r" ? true : sw() === "py" ? false : Tt.lev.p < 0.05;
  const Tsel = () => (useW() ? Tt.we : Tt.st);
  function genD() {
    const r = rng(seed ^ 0x50f7), n = clamp(+P.n | 0, 8, 120), eff = clamp(+P.eff || 0, -20, 30), sdr = clamp(+P.sdr || 1, 0.5, 4), b = clamp(+P.b || 0, -3, 5), rows = [];
    for (const g of [1, 2]) for (let i = 0; i < n; i++) { const h = Math.round(clamp(10 + 3.2 * r.g(), 0, 30) * 2) / 2; rows.push({ g, h, p: Math.round(clamp(36 + b * h + (g === 1 ? eff : 0) + (g === 1 ? 7 : 7 * sdr) * r.g(), 0, 100)) }); }
    D = rows; Tt = ttest(rows.filter((q) => q.g === 1).map((q) => q.p), rows.filter((q) => q.g === 2).map((q) => q.p)); Rg = ols(rows.map((q) => q.h), rows.map((q) => q.p));
  }
  function command() {
    const s = sw(), w = P.eqv === "welch", st = P.eqv === "student";
    if (ana() === "t") return s === "r" ? `t.test(punkte ~ tutorium, data = klausur${st ? ", var.equal = TRUE" : ""})` : s === "py" ? `stats.ttest_ind(ja, nein${w ? ", equal_var=False" : ""})\nstats.levene(ja, nein, center="mean")` : "T-TEST GROUPS=tutorium(1 2)\n  /VARIABLES=punkte\n  /CRITERIA=CI(.95).";
    return s === "r" ? "summary(lm(punkte ~ stunden, data = klausur))" : s === "py" ? 'm = smf.ols("punkte ~ stunden", data=df).fit()\nprint(m.summary())' : "REGRESSION\n  /STATISTICS COEFF OUTS R ANOVA\n  /DEPENDENT punkte\n  /METHOD=ENTER stunden.";
  }
  // гаралтын текст (R, Python) — мөрүүд
  function outLines() {
    const s = sw(), T = Tt, R = Rg, W = useW(), q = Tsel();
    if (ana() === "t") {
      if (s === "r") return ["", `        ${W ? "Welch Two Sample t-test" : "Two Sample t-test"}`, "", "data:  punkte by tutorium", `t = ${q.t.toPrecision(5)}, df = ${W ? q.df.toPrecision(4) : q.df}, p-value = ${rP(q.p)}`, "alternative hypothesis: true difference in means between group ja and group nein is not equal to 0",
        "95 percent confidence interval:", `  ${q.lo.toPrecision(5)} ${q.hi.toPrecision(5)}`, "sample estimates:", "  mean in group ja mean in group nein ", `         ${T.m1.toFixed(4).padStart(9)}          ${T.m2.toFixed(4).padStart(9)} `];
      return [`TtestResult(statistic=${q.t.toFixed(4)}, pvalue=${q.p.toPrecision(4)}, df=${W ? q.df.toFixed(3) : q.df.toFixed(1)})`, `LeveneResult(statistic=${T.lev.F.toFixed(4)}, pvalue=${T.lev.p.toPrecision(4)})`, "", W ? "# equal_var=False → Welch-Test" : "# Standard: equal_var=True → Student-t-Test (gleiche Varianzen angenommen)"];
    }
    const c4 = (v) => v.toFixed(4).padStart(10), c3 = (v) => v.toFixed(3).padStart(10);
    if (s === "r") return ["", "Call:", "lm(formula = punkte ~ stunden, data = klausur)", "", "Residuals:", "    Min      1Q  Median      3Q     Max ", "  " + R.rq.map((v) => v.toFixed(3).padStart(7)).join(" "), "", "Coefficients:", "            Estimate Std. Error t value Pr(>|t|)    ",
      `(Intercept) ${c4(R.b0)} ${c4(R.se0)} ${R.t0.toFixed(3).padStart(7)} ${rP(R.p0).padStart(9)} ${stars(R.p0)}`, `stunden     ${c4(R.b1)} ${c4(R.se1)} ${R.t1.toFixed(3).padStart(7)} ${rP(R.p1).padStart(9)} ${stars(R.p1)}`, "---", "Signif. codes:  0 '***' 0.001 '**' 0.01 '*' 0.05 '.' 0.1 ' ' 1", "",
      `Residual standard error: ${R.s.toPrecision(4)} on ${R.n - 2} degrees of freedom`, `Multiple R-squared:  ${R.r2.toPrecision(4)},  Adjusted R-squared:  ${R.ar2.toPrecision(4)} `, `F-statistic: ${R.F.toPrecision(4)} on 1 and ${R.n - 2} DF,  p-value: ${rP(R.pF)}`];
    const p3 = (p) => p < 0.0005 ? "0.000" : p.toFixed(3);
    return ["                            OLS Regression Results", "=".repeat(78), `Dep. Variable:                 punkte   R-squared:                       ${R.r2.toFixed(3)}`, `Model:                            OLS   Adj. R-squared:                  ${R.ar2.toFixed(3)}`,
      `Method:                 Least Squares   F-statistic:                     ${R.F.toFixed(2)}`, `No. Observations:              ${String(R.n).padStart(7)}   Prob (F-statistic):           ${sci(R.pF, 2)}`, `Df Residuals:                  ${String(R.n - 2).padStart(7)}`, "=".repeat(78),
      "                 coef    std err          t      P>|t|      [0.025      0.975]", "-".repeat(78), `Intercept   ${c4(R.b0)} ${c3(R.se0)} ${c3(R.t0)} ${p3(R.p0).padStart(10)} ${c3(R.ci[0])} ${c3(R.ci[1])}`, `stunden     ${c4(R.b1)} ${c3(R.se1)} ${c3(R.t1)} ${p3(R.p1).padStart(10)} ${c3(R.ci[2])} ${c3(R.ci[3])}`, "=".repeat(78)];
  }
  function drawScr() {
    dirty = false; const s = sw(), done = !typing && ty >= cmd.length && ty > 0, show = cmd.slice(0, Math.floor(ty));
    const TH = { r: ["#1f2430", "#60a5fa", "#e5e7eb", "R 4.x Console"], py: ["#0f172a", "#4ade80", "#e2e8f0", "Jupyter · Python 3"], spss: ["#f8fafc", "#1d4ed8", "#0f172a", "IBM SPSS Statistics — Syntax / Viewer"] }[s];
    scr.set((c, W, H) => {
      c.fillStyle = TH[0]; c.fillRect(0, 0, W, H); c.fillStyle = s === "spss" ? "#dbeafe" : "#111827"; c.fillRect(0, 0, W, 40); txt(c, `${TH[3]} · Datensatz «klausur» (n = ${D.length}, сургалтын)`, 16, 20, { f: F(18, 800), c: s === "spss" ? "#1e3a8a" : "#93c5fd", mw: W - 32 });
      let y = 62; const L = show.split("\n");
      L.forEach((l, i) => { const pr = s === "r" ? (i ? "+ " : "> ") : s === "py" ? (i ? "...: " : "In [1]: ") : ""; txt(c, pr + l + (i === L.length - 1 && !done && Math.floor(performance.now() / 400) % 2 ? "▌" : ""), 16, y, { f: FM(18, 700), c: TH[1], mw: W - 32 }); y += 23; });
      if (s === "spss") { c.strokeStyle = "#94a3b8"; c.strokeRect(8, 48, W - 16, y - 50); }
      if (!done) { if (!ty) txt(c, "«Befehl ausführen» — командыг ажиллуулна уу", 16, y + 20, { f: F(20, 700), c: "#94a3b8" }); return; }
      y += 8;
      if (s !== "spss") { if (s === "py") { txt(c, "Out[1]:", 16, y, { f: FM(18, 800), c: "#f87171" }); y += 23; } for (const l of outLines()) { if (y > H - 10) break; txt(c, l, 16, y, { f: FM(s === "py" && ana() === "reg" ? 16 : 18, 600), c: TH[2], mw: W - 32 }); y += s === "py" && ana() === "reg" ? 20 : 22; } return; }
      const T = Tt, R = Rg, d = (v, k = 3) => de(v, k), sg = (p) => de(p, 3, true);
      if (ana() === "t") { txt(c, "Gruppenstatistiken", 16, y + 6, { f: F(18, 800) }); y = tbl(c, 16, y + 18, [180, 70, 140, 170, 230], [["tutorium", "N", "Mittelwert", "Std.-Abweichung", "Standardfehler des Mittelwertes"], ["ja", T.n1, d(T.m1, 2), d(T.s1, 3), d(T.s1 / Math.sqrt(T.n1), 3)], ["nein", T.n2, d(T.m2, 2), d(T.s2, 3), d(T.s2 / Math.sqrt(T.n2), 3)]]);
        txt(c, "Test bei unabhängigen Stichproben (punkte)", 16, y + 16, { f: F(18, 800) });
        tbl(c, 16, y + 28, [230, 80, 100, 90, 90, 110, 120, 130, 110, 110], [["", "Levene F", "Levene Signifikanz", "T", "df", "Sig. (2-seitig)", "Mittlere Differenz", "Std.-Fehler der Differenz", "95% KI Untere", "95% KI Obere"],
          ["Varianzen sind gleich", d(T.lev.F, 3), sg(T.lev.p), d(T.st.t, 3), T.st.df, sg(T.st.p), d(T.dif, 3), d(T.st.se, 3), d(T.st.lo, 3), d(T.st.hi, 3)], ["Varianzen sind nicht gleich", "", "", d(T.we.t, 3), d(T.we.df, 3), sg(T.we.p), d(T.dif, 3), d(T.we.se, 3), d(T.we.lo, 3), d(T.we.hi, 3)]]);
        return; }
      txt(c, "Modellzusammenfassung", 16, y + 6, { f: F(18, 800) }); y = tbl(c, 16, y + 18, [100, 90, 120, 230, 270], [["Modell", "R", "R-Quadrat", "Korrigiertes R-Quadrat", "Standardfehler des Schätzers"], ["1", sg(Math.sqrt(R.r2)), sg(R.r2), sg(R.ar2), d(R.s, 4)]], { fs: 15 });
      txt(c, "ANOVA", 16, y + 14, { f: F(18, 800) }); y = tbl(c, 16, y + 26, [160, 150, 60, 170, 100, 90], [["Modell", "Quadratsumme", "df", "Mittel der Quadrate", "F", "Sig."], ["Regression", d(R.ssr, 3), 1, d(R.ssr, 3), d(R.F, 3), sg(R.pF)], ["Residuen", d(R.sse, 3), R.n - 2, d(R.sse / (R.n - 2), 3), "", ""], ["Gesamt", d(R.sst, 3), R.n - 1, "", "", ""]], { fs: 15 });
      txt(c, "Koeffizienten (abhängige Variable: punkte)", 16, y + 14, { f: F(18, 800) }); tbl(c, 16, y + 26, [160, 230, 120, 290, 100, 90], [["Modell", "Regressionskoeffizient B", "Std.-Fehler", "Standardisierte Koeffizienten Beta", "T", "Sig."], ["(Konstante)", d(R.b0, 3), d(R.se0, 3), "", d(R.t0, 3), sg(R.p0)], ["stunden", d(R.b1, 3), d(R.se1, 3), sg(R.beta), d(R.t1, 3), sg(R.p1)]], { fs: 15 });
    });
  }
  function drawMon() { mon.forEach((m, i) => { const k = SWK[i], on = k === sw(), c = m.ctx, W = m.W, H = m.H; c.fillStyle = k === "spss" ? "#e0f2fe" : k === "py" ? "#0f172a" : "#1f2430"; c.fillRect(0, 0, W, H);
    txt(c, SWN[k], W / 2, H * 0.36, { f: F(70, 800), c: k === "spss" ? "#1e3a8a" : k === "py" ? "#facc15" : "#60a5fa", a: "center", mw: W - 40 }); txt(c, on ? "aktiv (идэвхтэй)" : "bereit", W / 2, H * 0.66, { f: F(52, 700), c: on ? "#22c55e" : "#94a3b8", a: "center" });
    if (on) { c.strokeStyle = "#22c55e"; c.lineWidth = 18; c.strokeRect(9, 9, W - 18, H - 18); } m.refresh(); }); }
  function drawPaper() {
    const c = pap.c, W = pap.W, H = pap.H; c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); txt(c, "Ergebnisbericht", 30, 44, { f: F(34, 800) }); txt(c, "(DGPs / APA, Dezimalkomma)", 30, 84, { f: F(22, 600), c: "#475569" });
    c.fillStyle = "#e2e8f0"; c.fillRect(30, 104, W - 60, 3); if (!rep) { txt(c, "— noch leer (хоосон) —", W / 2, H / 2, { f: F(24, 600), c: "#94a3b8", a: "center" }); pap.up(); return; }
    c.font = F(22, 600); let y = 140; for (const l of wrap(c, apa(), W - 60)) { if (y > H - 20) break; txt(c, l, 30, y, { f: F(22, 600), c: "#0f172a" }); y += 30; } pap.up();
  }
  function apa() {
    const T = Tt, R = Rg, q = Tsel(), W = useW();
    if (ana() === "t") return `Ein t-Test für unabhängige Stichproben${W ? " mit Welch-Korrektur" : ""} zeigte, dass Studierende mit Tutorium (M = ${de(T.m1, 2)}, SD = ${de(T.s1, 2)}) ${q.p < alp() ? "signifikant" : "nicht signifikant"} ${T.dif >= 0 ? "mehr" : "weniger"} Punkte erzielten als Studierende ohne Tutorium (M = ${de(T.m2, 2)}, SD = ${de(T.s2, 2)}), t(${W ? de(q.df, 2) : q.df}) = ${de(q.t, 2)}, p ${pDE(q.p)}, d = ${de(T.d, 2)}, 95 %-KI [${de(q.lo, 2)}; ${de(q.hi, 2)}].`;
    return `Eine lineare Regression zeigte, dass die Lernzeit die Klausurpunkte ${R.p1 < alp() ? "signifikant" : "nicht signifikant"} vorhersagte, b = ${de(R.b1, 2)}, SE = ${de(R.se1, 2)}, β = ${de(R.beta, 2, true)}, t(${R.n - 2}) = ${de(R.t1, 2)}, p ${pDE(R.p1)}. Das Modell erklärte ${de(R.r2 * 100, 1)} % der Varianz, R² = ${de(R.r2, 2, true)}, F(1, ${R.n - 2}) = ${de(R.F, 2)}, p ${pDE(R.pF)}.`;
  }
  function setChart() {
    if (ana() === "t") { X.chartCfg({ x: "Gruppe (1 = ja, 2 = nein) — Tutorium", y: "Punkte", type: "scatter", fit: false, series: [{ n: "ja (Tutorium)", c: "#2563eb" }, { n: "nein", c: "#ea580c" }], xr: [0.5, 2.5], yr: [0, 100], lines: [{ y: +Tt.m1.toFixed(2), n: "x̄ ja", c: "#2563eb" }, { y: +Tt.m2.toFixed(2), n: "x̄ nein", c: "#ea580c" }], logy: false });
      const r = rng(seed ^ 0x99); X.plotSet(0, D.filter((q) => q.g === 1).map((q) => [+(1 + (r() - 0.5) * 0.4).toFixed(3), q.p])); X.plotSet(1, D.filter((q) => q.g === 2).map((q) => [+(2 + (r() - 0.5) * 0.4).toFixed(3), q.p])); return; }
    X.chartCfg({ x: "Lernstunden pro Woche (stunden)", y: "Punkte", type: "scatter", fit: true, series: [{ n: "Studierende", c: "#2563eb" }], xr: null, yr: [0, 100], lines: [], logy: false }); X.plotSet(0, D.map((q) => [q.h, q.p]));
  }
  function run() { cmd = command(); ty = 0; typing = true; X.act("run", { on: true, n: "läuft…" }); dirty = true; }
  function finished() {
    const s = sw(), a = ana(), q = Tsel(), T = Tt, R = Rg; ran.add(s + a); X.step(0);
    if (a === "t" && SWK.filter((k) => ran.has(k + "t")).length >= 2) X.step(1); if (a === "t" && s === "spss") X.step(2); if (a === "reg") X.step(3);
    if (a === "t") X.row([SWN[s], "t-Test", useW() ? "Welch" : "Student", `t = ${de(q.t, 3)}`, de(q.df, useW() ? 2 : 0), de(q.p, 4), `d = ${de(T.d, 2)}`, `Levene p = ${de(T.lev.p, 3)}`]);
    else X.row([SWN[s], "Regression", "OLS punkte ~ stunden", `B = ${de(R.b1, 3)}, t = ${de(R.t1, 2)}`, String(R.n - 2), de(R.p1, 4), `R² = ${de(R.r2, 3)}`, `β = ${de(R.beta, 3)}`]);
    const warn = a === "t" && !useW() && T.lev.p < 0.05;
    X.result(a === "t" ? `<b>${SWN[s]}:</b> ${useW() ? "Welch" : "Student"} — t(${de(q.df, useW() ? 2 : 0)}) = ${de(q.t, 2)}, p ${pDE(q.p)}; Levene F = ${de(T.lev.F, 2)}, p ${pDE(T.lev.p)}. ${s === "spss" ? "SPSS хоёр мөрийг өгнө: Levene p < ,05 бол «Varianzen sind nicht gleich» мөрийг уншина." : s === "r" ? "R-ийн t.test анхдагчаар Welch (var.equal = FALSE)." : "SciPy-ийн ttest_ind анхдагчаар Student (equal_var=True); scipy.stats.levene-ийн анхдагч төв — медиан (Brown–Forsythe), SPSS-тэй тааруулахын тулд center=\"mean\"."}${warn ? " <b>Анхаар: Levene p &lt; ,05 — тэнцүү дисперсийн таамаглал зөрчигдсөн, Welch-ийг сонго!</b>" : ""}`
      : `<b>${SWN[s]}:</b> B = ${de(R.b1, 3)} (SE ${de(R.se1, 3)}), β = ${de(R.beta, 3)}, t(${R.n - 2}) = ${de(R.t1, 2)}, p ${pDE(R.p1)}; R² = ${de(R.r2, 3)}, korr. R² = ${de(R.ar2, 3)}, F(1, ${R.n - 2}) = ${de(R.F, 2)}. Нэг урьдчилагчтай үед β = r ба F = t². ${s === "spss" ? "SPSS «Beta»-г шууд өгнө." : "R/Python β-г өгөхгүй — scale() эсвэл стандартчилсан өгөгдлөөр тооцно."}`);
    tut.say(warn ? "Levene signifikant – nimm den Welch-Test!" : a === "t" ? `t(${de(q.df, useW() ? 1 : 0)}) = ${de(q.t, 2)}, p ${pDE(q.p)}.` : `R² = ${de(R.r2, 2, true)} – ${de(R.r2 * 100, 0)} % Varianz erklärt.`, warn ? "Левен ач холбогдолтой — Welch-ийн тестийг сонго!" : a === "t" ? `Шалгуур: t = ${de(q.t, 2)}, p ${pDE(q.p)}.` : `Загвар дисперсийн ${de(R.r2 * 100, 0)} %-ийг тайлбарлав.`);
  }
  // Ausgabe deuten: асуулт (qs, qq, ana)-аас тодорхойлогдоно
  function qList() {
    const T = Tt, R = Rg, q = Tsel(), W = useW(), a = alp();
    if (ana() === "t") return [{ q: "Wo steht der Freiheitsgrad (df) des berichteten Tests? (чөлөөний зэрэг)", o: [fs(q.df, W ? 2 : 0), fs(q.t, 3), fs(q.p, 4), fs(T.dif, 2)], a: 0 }, { q: "Welcher Wert ist die Signifikanz (p) des t-Tests?", o: [fs(q.p, 4), fs(T.lev.p, 4), fs(q.t, 3), fs(q.lo, 2)], a: 0 },
      { q: `Ist der Unterschied bei α = ${de(a, 2)} signifikant?`, o: ["ja, p < α (H₀ verwerfen)", "nein, p ≥ α (H₀ beibehalten)", "nur wenn t > 2", "nicht entscheidbar"], a: q.p < a ? 0 : 1 },
      sw() === "spss" ? { q: "Welche Zeile wird berichtet (nach Levene-Test)?", o: ["Varianzen sind gleich", "Varianzen sind nicht gleich", "Mittelwert beider Zeilen", "keine — Test ungültig"], a: T.lev.p < 0.05 ? 1 : 0 } : { q: "Welcher Test wurde mit diesem Befehl gerechnet?", o: ["Welch-Test (ungleiche Varianzen)", "Student-t-Test (gleiche Varianzen)", "Mann-Whitney-U-Test", "t-Test für gepaarte Stichproben"], a: W ? 0 : 1 },
      { q: "Wie groß ist die Effektstärke Cohens d?", o: [de(T.d, 2), de(q.t, 2), de(T.dif, 2), de(T.d / 2.5, 2)], a: 0 }];
    return [{ q: "Regressionskoeffizient B für «stunden»?", o: [fs(R.b1, 3), fs(R.se1, 3), fs(R.t1, 3), fs(R.b0, 3)], a: 0 }, { q: "Wie viel Varianz erklärt das Modell (R²)?", o: [fs(R.r2, 3), fs(R.ar2 - 0.05, 3), fs(R.beta, 3), fs(Math.min(0.999, R.r2 * 1.6), 3)], a: 0 },
      { q: "Freiheitsgrade der Residuen?", o: [String(R.n - 2), String(R.n - 1), "1", String(R.n)], a: 0 }, { q: `Sagt «stunden» die Punkte bei α = ${de(a, 2)} signifikant vorher?`, o: ["ja, p < α", "nein, p ≥ α", "nur wenn R² > 0,5", "nicht entscheidbar"], a: R.p1 < a ? 0 : 1 },
      { q: "Standardisierter Koeffizient Beta (β)?", o: [de(R.beta, 3), de(R.b1, 3), de(R.r2, 3), de(R.se1, 3)], a: 0 }];
  }
  function mkQ(i) { const L0 = qList(), it = L0[i % L0.length], r = rng((qs * 7919 + i * 104729) >>> 0), ids = shuffle([0, 1, 2, 3], r); return { q: it.q, o: ids.map((k) => it.o[k]), a: ids.indexOf(it.a) }; }
  function quiz() { if (!Q) { X.ui(""); return; } quizUI(X, `Ausgabe deuten ${Math.min(qq + 1, 5)}/5 · ${SWN[sw()]} · оноо ${qok}/${qn}`, Q.q, Q.o, qa, qa ? (qn >= 5 ? "Сорил дууслаа — «Ausgabe deuten»-ээр дахин." : "«Ausgabe deuten» — дараагийн асуулт.") : "Гаралтаас хайж олоорой"); }
  function onSw() { cmd = command(); ty = 0; typing = false; X.act("run", { on: false, n: "Befehl ausführen (Enter)" }); drawMon(); dirty = true; if (Q && !qa) { Q = mkQ(qq); quiz(); } }
  function rebuild() { genD(); setChart(); onSw(); drawPaper(); }

  return {
    title: "Statistische Software: R, Python ба SPSS — t-Test, Regression, гаралтын тайлбар ба Ergebnisbericht (APA)",
    goal: "Ижил «klausur» өгөгдөлд (Tutorium ja/nein, Lernstunden, Punkte) <b>R, Python, SPSS</b>-ийн командыг ажиллуулж <b>t-Test</b> (Student, Welch, Levene) ба <b>lineare Regression</b>-ийн гаралтыг харьцуулах; программуудын <b>анхдагч тохиргооны ялгааг</b> (R — Welch, SciPy — Student, SPSS — хоёр мөр) олж мэдэх; Signifikanz, Freiheitsgrade, Regressionskoeffizient, Effektstärke-г гаралтаас уншиж, герман хэлээр <b>Ergebnisbericht (DGPs/APA)</b> угсрах.",
    kit: ["PC-Pool: 3 ажлын байр (R, Python, SPSS)", "Beamer-проекц — консол ба гаралт (CanvasTexture)", "Datensatz «klausur»: n = 2 × 8–120, seed-тэй сургалтын өгөгдөл", "Ergebnisbericht-ийн хуудас", "Lina — виртуал туслах (DE–MN)"],
    theory: "<p><b>t-Test (unabhängige Stichproben):</b> Student: t = (x̄₁ − x̄₂)/(s<sub>p</sub>√(1/n₁ + 1/n₂)), s²<sub>p</sub> = ((n₁−1)s²₁ + (n₂−1)s²₂)/(n₁+n₂−2), df = n₁+n₂−2. Welch: t = (x̄₁ − x̄₂)/√(s²₁/n₁ + s²₂/n₂), df (Welch–Satterthwaite) = (s²₁/n₁ + s²₂/n₂)² / Σ(s⁴<sub>i</sub>/(n<sub>i</sub>²(n<sub>i</sub>−1))). <b>Levene</b> (SPSS: төв = дундаж) — |x − x̄<sub>g</sub>| дээрх ANOVA F. Cohens d = (x̄₁ − x̄₂)/s<sub>p</sub> (0,2 жижиг, 0,5 дунд, 0,8 том).</p>" +
      "<p><b>Lineare Regression:</b> b = S<sub>xy</sub>/S<sub>xx</sub>, a = ȳ − b·x̄, SE(b) = s<sub>e</sub>/√S<sub>xx</sub>, t = b/SE(b), df = n − 2, R² = 1 − SSE/SST, korr. R² = 1 − (1 − R²)(n − 1)/(n − 2), F = SSR/(SSE/(n−2)), β = b·s<sub>x</sub>/s<sub>y</sub>.</p>" +
      "<p><b>Программын анхдагч:</b> R <code>t.test</code> — Welch (var.equal = FALSE); SciPy <code>ttest_ind</code> — Student (equal_var=True), <code>levene</code> — center='median'; SPSS T-TEST — хоёр мөр + Levene. Тайланд ашигласан программ, хувилбар, тестийн хувилбарыг заана.</p>" +
      "<p><b>Ergebnisbericht (DGPs, APA 7-ийн герман хувилбар):</b> M, SD, t(df) = …, p = ,016 (эхний тэггүй, Dezimalkomma), Effektstärke ба 95 %-KI; регресст b, SE, β, t(df), p, R², F(1, df).</p>" + glossHtml(GL_SW),
    safety: "Өгөгдөл — seed-тэй синтетик сургалтын өгөгдөл. Бодит судалгааны өгөгдлийг шифрлэгдсэн, нэргүйжүүлсэн хэлбэрээр боловсруулж, шинжилгээний скрипт/синтаксыг хадгалж (Reproduzierbarkeit), p-hacking (олон тест хийж зөвхөн ач холбогдолтойг нь тайлагнах)-аас зайлсхийнэ.",
    steps: ["Программ сонгож t-Test-ийн командыг ажиллуулна (Befehl ausführen)", "Ижил өгөгдлийг өөр программаар ажиллуулж анхдагч тохиргооны ялгааг харна", "SPSS-ийн Levene-Test-ээр аль мөрийг тайлагнахыг шийднэ", "Regression-ийн гаралтаас B, Beta, R², F-ийг уншина", "Ausgabe deuten: 5 асуултаас ≥ 4 зөв", "Ergebnisbericht (APA, DGPs)-ийг угсарна"],
    params: [
      { k: "sw", n: "Software (программ)", opts: Object.entries(SWN), v: "r" },
      { k: "ana", n: "Analyse", opts: [["t", "t-Test: Punkte ~ Tutorium"], ["reg", "Regression: Punkte ~ Lernstunden"]], v: "t" },
      { k: "eqv", n: "t-Test: Varianzannahme", opts: [["def", "Standard der Software (анхдагч)"], ["welch", "Welch erzwingen"], ["student", "gleiche Varianzen (Student)"]], v: "def" },
      { k: "n", n: "n je Gruppe", min: 8, max: 80, step: 1, v: 30 },
      { k: "eff", n: "wahrer Effekt Tutorium Δ", u: "оноо", min: 0, max: 15, step: 0.5, v: 6 },
      { k: "sdr", n: "Streuungsverhältnis σ_nein/σ_ja", min: 1, max: 3, step: 0.1, v: 1.6 },
      { k: "b", n: "Effekt Lernstunde (b)", u: "оноо/ц", min: 0, max: 3, step: 0.1, v: 1.5 },
      { k: "alp", n: "Signifikanzniveau α", opts: [["0.05", "α = 0,05"], ["0.01", "α = 0,01"]], v: "0.05" },
    ],
    actions: [{ k: "run", n: "Befehl ausführen (Enter)", pri: true, icon: "play" }, { k: "quiz", n: "Ausgabe deuten (сорил)", icon: "search" }, { k: "apa", n: "Ergebnisbericht (APA) erstellen", icon: "pen" }, { k: "neu", n: "Neuer Datensatz (seed)", icon: "shuffle" }],
    chart: { x: "Gruppe", y: "Punkte", type: "scatter", series: [{ n: "ja" }, { n: "nein" }] },
    cols: ["Software", "Analyse", "Test / Modell", "Statistik", "df", "p", "Effektstärke", "Hinweis"],
    view: { pos: [0.0, 8.4, 14.6], target: [0.0, 1.4, -0.8] },
    reset() { seed = newSeed(); ran.clear(); qs = newSeed(); qq = -1; qn = 0; qok = 0; qa = true; Q = null; rep = false; X.ui(""); rebuild(); X.result(null); tut.say("Willkommen im PC-Pool! Wähle eine Software und führe den Befehl aus.", "PC-Pool-д тавтай морил! Программ сонгож командыг ажиллуул."); },
    onParam(k) {
      if (!D) return;
      if (k === "sw" || k === "ana" || k === "eqv" || k === "alp") { setChart(); onSw(); if (rep) drawPaper(); if (k === "sw") tut.next(); return; }
      genD(); setChart(); onSw(); if (rep) drawPaper();
    },
    onAction(k) {
      if (!D) return;
      if (k === "run") { if (typing) return; run(); }
      else if (k === "quiz") { if (ty < cmd.length || !ty) { X.note("Эхлээд командыг ажиллуулж гаралтыг гаргана уу"); return; } if (!qa) { X.note("Эхлээд одоогийн асуултад хариулна уу"); return; } if (qn >= 5) { qs = (qs + 1) >>> 0; qq = -1; qn = 0; qok = 0; } qq++; Q = mkQ(qq); qa = false; quiz(); }
      else if (k[0] === "q" && k.length === 2) { if (!Q || qa) return; qa = true; const ok = +k[1] === Q.a; qn++; if (ok) qok++;
        tut.say(ok ? "Richtig!" : `Leider falsch. Richtig: ${Q.o[Q.a]}`, ok ? "Зөв!" : `Буруу. Зөв хариу: ${Q.o[Q.a]}`); if (qn >= 5) { if (qok >= 4) X.step(4); X.result(`<b>Ausgabe deuten:</b> ${qok}/5 зөв. ${qok >= 4 ? "Шалгуур хангасан." : "≥ 4 шаардлагатай — дахин оролдоно уу."}`); } quiz(); }
      else if (k === "apa") { rep = true; drawPaper(); X.step(5); const s = apa(); X.result(`<b>Ergebnisbericht (DGPs/APA):</b> ${esc(s)}<br><small>Монгол: ${ana() === "t" ? `Tutorium-д суусан оюутнуудын оноо ${Tsel().p < alp() ? "ач холбогдолтой" : "ач холбогдолгүй"} ялгаатай (p ${pDE(Tsel().p)}), нөлөөний хэмжээ d = ${de(Tt.d, 2)}.` : `Сурсан цаг оноог ${Rg.p1 < alp() ? "ач холбогдолтой" : "ач холбогдолгүй"} таамаглаж, дисперсийн ${de(Rg.r2 * 100, 1)} %-ийг тайлбарлав.`}</small>`); tut.say("Bericht fertig: Zahlen mit Dezimalkomma, p ohne Null.", "Тайлан бэлэн: аравтын таслал, p-д эхний тэггүй."); }
      else if (k === "neu") { seed = newSeed(); rebuild(); X.result(null); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); tut.tick(t); if (!D) return;
      if (typing) { ty = Math.min(cmd.length, ty + dt * 38); if (ty >= cmd.length) { typing = false; X.act("run", { on: false, n: "Befehl ausführen (Enter)" }); finished(); } dirty = true; }
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (!D) return []; const q = Tsel();
      return ana() === "t" ? [["Software", SWN[sw()]], ["Test", useW() ? "Welch" : "Student"], ["t (df)", `${de(q.t, 3)} (${de(q.df, useW() ? 2 : 0)})`], ["p", de(q.p, 4)], ["Cohens d", de(Tt.d, 2)], ["Levene p", de(Tt.lev.p, 3)], ["Quiz", `${qok}/${qn}`]]
        : [["Software", SWN[sw()]], ["B (stunden)", de(Rg.b1, 3)], ["β", de(Rg.beta, 3)], ["R²", de(Rg.r2, 3)], ["F (1, df)", `${de(Rg.F, 2)} (${Rg.n - 2})`], ["p", de(Rg.p1, 4)], ["Quiz", `${qok}/${qn}`]];
    },
    busy: () => typing,
    snap: () => ({ seed, ty: Math.floor(ty), typing, qs, qq, qn, qok, qa, rep }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed);
      if (ns !== seed || !D) { seed = ns; genD(); setChart(); }
      const c2 = command(); if (c2 !== cmd) { cmd = c2; drawMon(); } ty = clamp(+s.ty || 0, 0, cmd.length); typing = bool(s.typing) && ty < cmd.length; X.act("run", { on: typing });
      qs = seedOf(s.qs, qs); qn = clamp(+s.qn | 0, 0, 5); qok = clamp(+s.qok | 0, 0, qn); qq = clamp(+s.qq | 0, -1, 999); qa = bool(s.qa); Q = qq >= 0 ? mkQ(qq) : null; if (!Q) qa = true; quiz();
      rep = bool(s.rep); drawPaper(); dirty = true;
    },
    dispose() { tut.dispose(); X.ui(""); },
  };
};

/* ======================= prozess — Versuchsplanung (DoE): 2^k, 2^(k−p), Effekte, Pareto, Krümmung, S/N, Wirkungsfläche ======================= */
// процессын «жинхэнэ» загвар (кодолсон −1…+1, хагас эффект): b0 + Σb_j·x_j + Σb_jk·x_j·x_k + q·(x_A² + x_B²)/2 — сургалтын утга, seed-ээр ±25 %
const PROZ = {
  laser: { n: "Laserschneiden 1.4301, 3 mm", mn: "зэвэрдэггүй ган лазер зүсэлт", y: "Rauheit Rz, µm", f: [["Laserleistung", "kW", 3.0, 4.0], ["Schneidgeschwindigkeit", "m/min", 2.0, 3.0], ["Gasdruck N₂", "bar", 12, 18], ["Fokuslage", "mm", -1.5, -0.5]], b0: 18, me: [-2.0, 3.1, -1.2, 0.4], ia: [[0, 1, 1.6], [0, 2, -0.3], [1, 2, 0.5], [0, 3, 0.2], [1, 3, -0.9], [2, 3, 0.1]], q: 1.4, s: 0.8, dp: 1 },
  guss: { n: "Al-Druckguss AlSi9Cu3", mn: "хөнгөн цагааны даралтат цутгамал", y: "Porosität, %", f: [["Schmelzetemperatur", "°C", 660, 700], ["Kolbengeschwindigkeit 2. Phase", "m/s", 2.5, 4.0], ["Nachdruck", "bar", 600, 900], ["Formtemperatur", "°C", 180, 240]], b0: 2.4, me: [-0.15, 0.35, -0.55, -0.2], ia: [[0, 1, 0.05], [0, 2, -0.02], [1, 2, -0.25], [0, 3, 0.12], [1, 3, 0.03], [2, 3, 0.04]], q: 0.22, s: 0.12, dp: 2 },
};
const FL = ["A", "B", "C", "D"], word = (m) => FL.filter((_, j) => m & (1 << j)).join("") || "I";
const PLN = { f22: "2² vollfaktoriell (A, B)", f23: "2³ vollfaktoriell (A, B, C)", f24: "2⁴ vollfaktoriell (A–D)", h41: "2⁴⁻¹ teilfaktoriell, D = ABC (Auflösung IV)", h31: "2³⁻¹ teilfaktoriell, C = AB (Auflösung III)" };
const GL_DOE = [["Versuchsplanung (DoE)", "туршилтын төлөвлөлт"], ["Faktor, Stufe", "хүчин зүйл, түвшин"], ["Zielgröße", "хариу (зорилтот хэмжигдэхүүн)"], ["vollfaktorieller Versuchsplan", "бүрэн факторт төлөвлөгөө"], ["teilfaktorieller Versuchsplan", "хагас (бутархай) факторт төлөвлөгөө"],
  ["Haupteffekt", "үндсэн нөлөө"], ["Wechselwirkung", "харилцан үйлчлэл"], ["Vermengung (Aliasing)", "нөлөөний давхцал"], ["Auflösung", "ялгах чадвар (resolution)"], ["Randomisierung", "санамсаргүй дараалал"], ["Wiederholung", "давталт"],
  ["Zentralpunkt", "төвийн цэг"], ["Krümmung", "муруйлт"], ["Wirkungsfläche", "хариуны гадаргуу"], ["Signal-Rausch-Verhältnis (S/N)", "дохио-шуугианы харьцаа"], ["Bestätigungslauf", "баталгаажуулах туршилт"], ["Störgröße, Drift", "саад хүчин зүйл, шилжилт"]];

M.prozess = (X) => {
  const P = X.p, CY = 1.35, CS = 0.75, ptr = ptrTrack(X), g8 = gate(8), NSP = isLowDev() ? 120 : 260;
  let seed = 1, cf = null, dsg = null, runs = [], ri = 0, running = false, acc = 0, E = null, conf = null, dirty = true, randSeen = new Set(), cfN = 0, mt = 0;
  room(X, "werk", "Prozessentwicklung · Versuchsfeld — процессын туршилтын талбай", { sx: -4.3, sw: 6.0 });
  // Laserschneidanlage (гантри, толгой, туяа, оч) ба Druckgießzelle (хэвний хавтан, шахах цилиндр)
  const gL = new T.Group(), gC = new T.Group(); X.g.add(gL); X.g.add(gC);
  { const a = X.box(3.8, 0.7, 2.4, "#334155", { r: 0.5, m: 0.3 }); a.position.set(-5.0, 0, -0.2); gL.add(a); const sh = X.box(3.2, 0.03, 1.9, "#cbd5e1", { m: 0.85, r: 0.3 }); sh.position.set(-5.0, 0.7, -0.2); gL.add(sh);
    for (const z of [-1.45, 1.05]) { const rl = X.box(3.8, 0.12, 0.12, "#f59e0b", { m: 0.4 }); rl.position.set(-5.0, 1.55, z); gL.add(rl); } }
  const bridge = new T.Group(); bridge.position.set(-5.0, 0, 0); gL.add(bridge); { const b = X.box(0.26, 0.24, 2.7, "#f59e0b", { m: 0.4, r: 0.4 }); b.position.set(0, 1.55, -0.2); bridge.add(b); }
  const head = new T.Group(); bridge.add(head); { const h = X.cyl(0.11, 0.07, 0.55, "#e5e7eb", { m: 0.7, r: 0.3 }); h.position.y = 1.0; head.add(h); }
  const beamM = new T.MeshBasicMaterial({ color: X.col("#60a5fa"), transparent: true, opacity: 0.85, toneMapped: false }), beam = new T.Mesh(cylG(0.018, 0.3), beamM); beam.position.y = 0.7; head.add(beam);
  const spG = new T.BufferGeometry(), spA = new Float32Array(NSP * 3), spV = new Float32Array(NSP * 3), spL = new Float32Array(NSP); spG.setAttribute("position", new T.BufferAttribute(spA, 3));
  const spM = new T.PointsMaterial({ color: X.col("#fb923c"), size: 0.06, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), sparks = new T.Points(spG, spM); sparks.frustumCulled = false; gL.add(sparks);
  X.tag(gL, "Laserschneidanlage (CO₂/фибер лазер, N₂ хамгаалалтын хий) — туршилт бүр нэг зүсэлт");
  { const b = X.box(3.8, 0.6, 1.6, "#1e3a8a", { r: 0.5, m: 0.3 }); b.position.set(-5.0, 0, -0.2); gC.add(b); const fp = X.box(0.3, 1.5, 1.4, "#475569", { m: 0.6 }); fp.position.set(-6.2, 0.6, -0.2); gC.add(fp);
    for (const [y, z] of [[1.0, -0.75], [1.0, 0.35], [1.9, -0.75], [1.9, 0.35]]) { const tb = X.cyl(0.05, 0.05, 2.6, "#cbd5e1", { m: 0.8 }); tb.rotation.z = Math.PI / 2; tb.position.set(-3.75, y, z); gC.add(tb); }
    const sc = X.cyl(0.13, 0.13, 1.0, "#94a3b8", { m: 0.7 }); sc.rotation.z = Math.PI / 2; sc.position.set(-6.35, 1.0, -0.2); gC.add(sc); const ep = X.box(0.3, 1.6, 1.4, "#475569", { m: 0.6 }); ep.position.set(-3.4, 0.6, -0.2); gC.add(ep); }
  const dieM = own(X, "#64748b", { m: 0.6, r: 0.35, e: "#f97316", ei: 0 }), dieF = new T.Mesh(boxG(0.4, 1.2, 1.1), dieM), dieMv = new T.Mesh(boxG(0.4, 1.2, 1.1), dieM); dieF.position.set(-5.85, 0.75, -0.2); dieMv.position.set(-4.6, 0.75, -0.2); gC.add(dieF); gC.add(dieMv);
  X.tag(gC, "Druckgießzelle (даралтат цутгах машин): хэв хаах → шахах (2-р шат) → дарах (Nachdruck) → гаргах");
  // Würfeldiagramm: A → x, B → z, C → y; D — зүүн (−) / баруун (+) шоо
  const edG = new T.BufferGeometry(), edA = new Float32Array(48 * 3); edG.setAttribute("position", new T.BufferAttribute(edA, 3)); const edges = new T.LineSegments(edG, new T.LineBasicMaterial({ color: X.col("#0f172a"), toneMapped: false })); edges.frustumCulled = false; X.g.add(edges);
  const pts = imesh(X, new T.SphereGeometry(0.12, 18, 12), own(X, "#ffffff", { r: 0.35 }), 17); for (let i = 0; i < 17; i++) { pts.setColorAt(i, X.col("#e2e8f0")); hide(pts, i); }
  X.tag(pts, "Würfeldiagramm: туршилтын цэг (өнгө — дундаж хариу; ногоон — сайн)", () => { const h = ptr.hit(pts); if (!h || !dsg) return; const i = h.instanceId, pt = i < dsg.nb ? dsg.pts[i] : null, ys = runs.filter((q) => (pt ? q.pt === i : q.c) && q.done).map((q) => q.y);
    X.note(`${pt ? FL.map((f, j) => (dsg.fac.includes(j) ? `${f}${pt[j] > 0 ? "+" : "−"}` : "")).join(" ") : "Zentralpunkt (0)"}: ${ys.length ? ys.map((v) => de(v, PROZ[proc()].dp)).join("; ") : "хэмжээгүй"} ${PROZ[proc()].y.split(",")[1] || ""}`); });
  const anc = [0, 1, 2, 3, 4].map(() => { const o = new T.Object3D(); X.g.add(o); return o; }), albl = anc.map((o, i) => X.label(["A →", "B →", "C ↑", "D −", "D +"][i], o));
  // Wirkungsfläche (хариуны гадаргуу)
  const SN = 24, sfG = new T.PlaneGeometry(2.6, 2.6, SN, SN); sfG.rotateX(-Math.PI / 2); const sfC = new Float32Array((SN + 1) ** 2 * 3); sfG.setAttribute("color", new T.BufferAttribute(sfC, 3));
  const surf = new T.Mesh(sfG, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: T.DoubleSide })); surf.position.set(4.3, 0.3, 0.9); surf.castShadow = true; X.g.add(surf); X.add(X.box(2.8, 0.3, 2.8, "#e2e8f0", { r: 0.7 }), 4.3, 0, 0.9);
  X.tag(surf, "Wirkungsfläche ŷ(x₁, x₂): тооцсон загвар (бусад хүчин зүйл = 0); ногоон — бага Rz/порозит");
  const sAn = [new T.Object3D(), new T.Object3D()]; sAn[0].position.set(4.3, 0.2, 2.45); sAn[1].position.set(2.75, 0.2, 0.9); sAn.forEach((o) => X.g.add(o)); const sLb = sAn.map((o) => X.label("", o));
  const scr = wallScreen(X, 6.0, 2.6, 4.3, 2.15, -3.44); X.tag(scr.mesh, "DoE-Monitor: төлөвлөгөө, Vermengung, эффект, муруйлт, S/N");
  const tut = tutor(X, 6.9, 2.4, [["Randomisieren schützt vor Drift und Störgrößen.", "Санамсаргүй дараалал дрифт ба саад хүчин зүйлээс хамгаална."], ["In Auflösung III sind Haupteffekte mit Wechselwirkungen vermengt.", "III ялгах чадварт үндсэн нөлөө харилцан үйлчлэлтэй давхцана."],
    ["Zentralpunkte zeigen Krümmung an.", "Төвийн цэг муруйлтыг илрүүлнэ."], ["Ohne Wiederholung hilft die Lenth-Methode.", "Давталтгүй үед Ленсийн арга тусална."], ["Kleiner ist besser: S/N = −10·log(Σy²/n).", "Бага нь сайн: S/N = −10·log(Σy²/n)."]]);

  const proc = () => (P.proz === "guss" ? "guss" : "laser"), pl = () => pick(P.plan, Object.keys(PLN), "f23");
  function coefs() { const r = rng(seed ^ 0xc0ef), pr = PROZ[proc()], j = () => 1 + 0.25 * r.g(); cf = { b0: pr.b0, me: pr.me.map((v) => v * j()), ia: pr.ia.map(([a, b, v]) => [a, b, v * j()]), q: pr.q * j(), s: pr.s }; }
  const trueY = (x) => { let y = cf.b0; for (let j = 0; j < 4; j++) y += cf.me[j] * x[j]; for (const [a, b, v] of cf.ia) y += v * x[a] * x[b]; return y + cf.q * (x[0] * x[0] + x[1] * x[1]) / 2; };
  function design() {
    const p = pl(), base = p === "f22" || p === "h31" ? 2 : p === "f24" ? 4 : 3, gen = p === "h41" ? [3, [0, 1, 2]] : p === "h31" ? [2, [0, 1]] : null, fac = p === "f22" ? [0, 1] : p === "f23" || p === "h31" ? [0, 1, 2] : [0, 1, 2, 3];
    const nb = 1 << base, pts0 = []; for (let i = 0; i < nb; i++) { const x = [0, 0, 0, 0]; for (let j = 0; j < base; j++) x[j] = (i >> j) & 1 ? 1 : -1; if (gen) x[gen[0]] = gen[1].reduce((s, j) => s * x[j], 1); pts0.push(x); }
    const I = p === "h41" ? 15 : p === "h31" ? 7 : 0, cols = [];
    for (let m = 1; m < nb; m++) { const a = I ? m ^ I : 0, pri = I && (a && (bc(a) < bc(m) || (bc(a) === bc(m) && a < m))) ? a : m; cols.push({ m, pri, n: I ? `${word(pri)} = ${word(pri === m ? a : m)}` : word(m) }); }
    return { p, base, gen, fac, nb, pts: pts0, I, cols, res: p === "h41" ? "IV" : p === "h31" ? "III" : "voll" };
  }
  function bc(m) { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; }
  // кодолсон багана: m — суурь хүчин зүйлийн битийн маск (h41: D = ABC тул m=7 ↔ D)
  const colv = (x, m) => { let v = 1; for (let j = 0; j < 4; j++) if (m & (1 << j)) v *= x[j]; return v; };
  function plan() {
    coefs(); dsg = design(); const r = clamp(+P.wdh | 0, 1, 3), nc = clamp(+P.zp | 0, 0, 4); runs = [];
    for (let k = 0; k < r; k++) dsg.pts.forEach((x, i) => runs.push({ std: runs.length + 1, pt: i, x: x.slice(), c: false }));
    for (let k = 0; k < nc; k++) runs.push({ std: runs.length + 1, pt: -1, x: [0, 0, 0, 0], c: true });
    const ord = runs.map((_, i) => i); if (bool(P.rand)) shuffle(ord, rng(seed ^ 0xd0e)); ord.forEach((q, k) => (runs[q].ord = k + 1));
    const rn = rng((seed ^ 0x77e1) + runs.length * 131), dr = clamp(+P.drift || 0, 0, 200) / 100 * cf.s, mid = (runs.length + 1) / 2;
    for (const q of runs) q.y = Math.max(proc() === "guss" ? 0.05 : 1, trueY(q.x) + dr * (q.ord - mid) + cf.s * rn.g());
    runs.forEach((q) => (q.done = false)); ri = 0; running = false; E = null; conf = null; X.act("run", { on: false, n: "Versuche durchführen" }); geom(); upd();
  }
  const seq = () => runs.slice().sort((a, b) => a.ord - b.ord);
  function analyze() {
    const fr = runs.filter((q) => !q.c), cr = runs.filter((q) => q.c), Nf = fr.length, yF = meanA(fr.map((q) => q.y));
    const ef = dsg.cols.map((c) => { let s = 0; for (const q of fr) s += colv(q.x, c.m) * q.y; return { ...c, e: s / (Nf / 2) }; });
    let ss = 0, df = 0; for (let i = 0; i < dsg.nb; i++) { const ys = fr.filter((q) => q.pt === i).map((q) => q.y); if (ys.length > 1) { const m = meanA(ys); ys.forEach((v) => (ss += (v - m) ** 2)); df += ys.length - 1; } }
    if (cr.length > 1) { const m = meanA(cr.map((q) => q.y)); cr.forEach((q) => (ss += (q.y - m) ** 2)); df += cr.length - 1; }
    let meth, crit, s = NaN, se = NaN;
    if (df >= 1) { s = Math.sqrt(ss / df); se = 2 * s / Math.sqrt(Nf); crit = tInv(0.975, df) * se; meth = `t-Test (s = ${de(s, 3)}, df = ${df})`; ef.forEach((e) => { e.t = e.e / se; e.p = pT2(e.t, df); }); }
    else { const ab = ef.map((e) => Math.abs(e.e)).sort((a, b) => a - b), med = (a) => a.length ? quart(Float64Array.from(a), 0.5, "r7") : 0, s0 = 1.5 * med(ab), pse = 1.5 * med(ab.filter((v) => v < 2.5 * s0)) || s0; crit = tInv(0.975, Math.max(1, ef.length / 3)) * pse; meth = `Lenth (PSE = ${de(pse, 3)})`; se = pse; }
    ef.forEach((e) => (e.sig = Math.abs(e.e) > crit));
    const sst = sumA(fr.map((q) => (q.y - yF) ** 2)) || 1; ef.forEach((e) => (e.pct = 100 * Nf * e.e * e.e / 4 / sst));
    let curv = null; if (cr.length) { const yC = meanA(cr.map((q) => q.y)), d = yF - yC; curv = { yC, d, t: Number.isFinite(s) ? d / (s * Math.sqrt(1 / Nf + 1 / cr.length)) : NaN }; curv.p = Number.isFinite(curv.t) ? pT2(curv.t, df) : NaN; }
    const sn = dsg.pts.map((x, i) => { const ys = fr.filter((q) => q.pt === i).map((q) => q.y); return -10 * Math.log10(meanA(ys.map((v) => v * v))); }), bi = sn.indexOf(Math.max(...sn));
    const mdl = ef.filter((e) => bc(e.pri) <= 2), yh = (x) => { let v = yF; for (const e of mdl) v += e.e / 2 * colv(x, e.pri); return v; };
    let best = 0; dsg.pts.forEach((x, i) => { if (yh(x) < yh(dsg.pts[best])) best = i; });
    E = { ef, Nf, yF, s, se, df, crit, meth, curv, sn, bi, mdl, yh, best }; randSeen.add(bool(P.rand) ? 1 : 0);
  }
  function geom() {
    const two = dsg.fac.includes(3), cx = two ? [-1.6, 0.9] : [-0.35, -0.35], flat = !dsg.fac.includes(2); let k = 0;
    const put2 = (a, b) => { edA.set(a, k * 3); edA.set(b, k * 3 + 3); k += 2; };
    for (let c = 0; c < (two ? 2 : 1); c++) { const x0 = cx[c], y0 = flat ? 0 : -CS, y1 = flat ? 0 : CS;
      for (const y of flat ? [0] : [y0, y1]) { put2([x0 - CS, CY + y, -CS], [x0 + CS, CY + y, -CS]); put2([x0 - CS, CY + y, CS], [x0 + CS, CY + y, CS]); put2([x0 - CS, CY + y, -CS], [x0 - CS, CY + y, CS]); put2([x0 + CS, CY + y, -CS], [x0 + CS, CY + y, CS]); }
      if (!flat) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put2([x0 + a * CS, CY - CS, b * CS], [x0 + a * CS, CY + CS, b * CS]); }
    edG.setDrawRange(0, k); edG.attributes.position.needsUpdate = true;
    anc[0].position.set(cx[0] + CS + 0.25, CY - (flat ? 0 : CS), CS + 0.1); anc[1].position.set(cx[0] - CS - 0.1, CY - (flat ? 0 : CS), CS + 0.35); anc[2].position.set(cx[0] - CS - 0.15, CY + (flat ? 0.2 : CS), -CS);
    anc[3].position.set(cx[0], CY + CS + 0.45, 0); anc[4].position.set(cx[1], CY + CS + 0.45, 0); albl[2].show(!flat); albl[3].show(two); albl[4].show(two);
    dsg.pos = dsg.pts.map((x) => [(two ? cx[x[3] > 0 ? 1 : 0] : cx[0]) + x[0] * CS, CY + (flat ? 0 : x[2] * CS), x[1] * CS]); dsg.cpos = [two ? (cx[0] + cx[1]) / 2 : cx[0], CY, 0];
  }
  const cGood = X.col("#16a34a"), cBad2 = X.col("#dc2626"), cMid = X.col("#facc15"), cNo = X.col("#e2e8f0"), cTmp = X.col("#ffffff");
  const heat = (t, out) => (t < 0.5 ? out.copy(cGood).lerp(cMid, t * 2) : out.copy(cMid).lerp(cBad2, (t - 0.5) * 2));
  function draw3D() {
    const pr = proc(); gL.visible = pr === "laser"; gC.visible = pr === "guss";
    const done = runs.filter((q) => q.done), lo = Math.min(...runs.map((q) => q.y)), hi = Math.max(...runs.map((q) => q.y)), cur = running && ri < runs.length ? seq()[ri] : null;
    for (let i = 0; i < 17; i++) { const isC = i === 16, pos = isC ? dsg.cpos : i < dsg.nb ? dsg.pos[i] : null; if (!pos || (isC && !runs.some((q) => q.c))) { hide(pts, i); continue; }
      const ys = done.filter((q) => (isC ? q.c : q.pt === i)).map((q) => q.y), on = cur && (isC ? cur.c : cur.pt === i); put(pts, i, pos[0], pos[1], pos[2], on ? 1.6 : 1, on ? 1.6 : 1, on ? 1.6 : 1);
      pts.setColorAt(i, ys.length ? heat((meanA(ys) - lo) / ((hi - lo) || 1), cTmp) : cNo); }
    pts.instanceMatrix.needsUpdate = true; pts.instanceColor.needsUpdate = true;
  }
  function drawSurf() {
    const pa = P.rsf || "AB", f1 = FL.indexOf(pa[0]), f2 = FL.indexOf(pa[1]), ok = dsg.fac.includes(f1) && dsg.fac.includes(f2), a = ok ? f1 : 0, b = ok ? f2 : 1, pos = sfG.attributes.position, x = [0, 0, 0, 0], vs = [];
    surf.visible = !!E; if (!E) { setL(sLb[0], "Wirkungsfläche — «Auswerten»-ийн дараа"); sLb[0].show(true); sLb[1].show(false); return; }
    for (let k = 0; k <= SN; k++) for (let i = 0; i <= SN; i++) { x[a] = -1 + 2 * i / SN; x[b] = -1 + 2 * k / SN; vs.push(E.yh(x)); }
    const lo = Math.min(...vs), hi = Math.max(...vs);
    vs.forEach((v, q) => { const t = (v - lo) / ((hi - lo) || 1); pos.setY(q, 0.05 + t * 1.3); heat(t, cTmp); sfC[q * 3] = cTmp.r; sfC[q * 3 + 1] = cTmp.g; sfC[q * 3 + 2] = cTmp.b; });
    pos.needsUpdate = true; sfG.attributes.color.needsUpdate = true; sfG.computeVertexNormals();
    const fn = PROZ[proc()].f; setL(sLb[0], `${FL[a]}: ${fn[a][0]} →`); setL(sLb[1], `${FL[b]}: ${fn[b][0]} →`); sLb.forEach((l) => l.show(true));
  }
  function setChart() {
    if (E) { X.chartCfg({ x: "Effekt (нөлөө)", y: "|Effekt|, " + PROZ[proc()].y.split(", ")[1], type: "line", series: [{ n: "|Effekt|" }], xr: null, yr: null, lines: [{ y: +E.crit.toFixed(4), n: "Signifikanzgrenze", c: "#dc2626" }], logy: false });
      X.bars(E.ef.slice().sort((p, q) => Math.abs(q.e) - Math.abs(p.e)).map((e) => [e.n.split(" = ")[0], +Math.abs(e.e).toFixed(4), e.sig ? "#dc2626" : "#94a3b8"])); return; }
    X.bars(null); X.chartCfg({ x: "Versuchsreihenfolge (дараалал)", y: PROZ[proc()].y, type: "both", series: [{ n: "y (faktoriell)", c: "#2563eb" }, { n: "Zentralpunkte", c: "#f59e0b" }], xr: [1, Math.max(2, runs.length)], yr: null, lines: [], logy: false });
    const d = seq().filter((q) => q.done), f = (v) => +v.toFixed(3); X.plotSet(0, d.filter((q) => !q.c).map((q) => [q.ord, f(q.y)])); X.plotSet(1, d.filter((q) => q.c).map((q) => [q.ord, f(q.y)]));
  }
  function drawScr() {
    dirty = false; const pr = PROZ[proc()], d = dsg, nd = runs.filter((q) => q.done).length;
    scr.set((c, W, H) => {
      txt(c, `DoE · ${pr.n} (${pr.mn}) · Zielgröße: ${pr.y} (kleiner ist besser)`, 20, 28, { f: F(21, 800), c: "#93c5fd", mw: W - 40 });
      txt(c, `${PLN[d.p]} · r = ${clamp(+P.wdh | 0, 1, 3)} · n₀ = ${runs.filter((q) => q.c).length} · N = ${runs.length} · ${bool(P.rand) ? "randomisiert" : "Standardreihenfolge (!)"}`, 20, 60, { f: F(18, 700), c: "#e2e8f0", mw: W - 40 });
      d.fac.forEach((j, k) => txt(c, `${FL[j]}: ${pr.f[j][0]} ${de(pr.f[j][2], 1)} | ${de(pr.f[j][3], 1)} ${pr.f[j][1]}`, 20 + (k % 2) * 620, 92 + ((k / 2) | 0) * 28, { f: F(17, 600), c: "#cbd5e1", mw: 600 }));
      let y = 160;
      if (!E) { if (d.I) { txt(c, `Generator: ${d.p === "h41" ? "D = ABC → I = ABCD" : "C = AB → I = ABC"} · Vermengung:`, 20, y, { f: F(18, 800), c: "#fbbf24" }); y += 30; c.font = FM(17, 700); for (const l of wrap(c, d.cols.map((q) => q.n).join("   "), W - 40)) { txt(c, l, 20, y, { f: FM(17, 700), c: "#fde68a" }); y += 26; } }
        const last = seq().filter((q) => q.done).pop(); txt(c, `Versuche: ${nd}/${runs.length}${last ? ` · letzter: Lauf ${last.std} → y = ${de(last.y, pr.dp)}` : ""}`, 20, y + 20, { f: F(20, 700), c: "#86efac", mw: W - 40 }); return; }
      const ef = E.ef.slice().sort((p, q) => Math.abs(q.e) - Math.abs(p.e)).slice(0, 8), cx = [20, 330, 470, 600, 730];
      ["Effekt", "Wert", E.df >= 1 ? "t" : "|e|/PSE", "Anteil SS", "signifikant"].forEach((h, i) => txt(c, h, cx[i], y, { f: F(16, 800), c: "#94a3b8", a: i ? "right" : "left" })); y += 24;
      ef.forEach((e) => { txt(c, e.n, cx[0], y, { f: FM(17, 700), c: e.sig ? "#fca5a5" : "#e2e8f0", mw: 300 }); txt(c, de(e.e, pr.dp + 1), cx[1], y, { f: FM(17, 700), c: "#f8fafc", a: "right" }); txt(c, de(E.df >= 1 ? e.t : Math.abs(e.e) / E.se, 2), cx[2], y, { f: FM(17, 700), c: "#f8fafc", a: "right" }); txt(c, de(e.pct, 1) + " %", cx[3], y, { f: FM(17, 700), c: "#cbd5e1", a: "right" }); txt(c, e.sig ? "ja" : "nein", cx[4], y, { f: F(17, 800), c: e.sig ? "#f87171" : "#64748b", a: "right" }); y += 24; });
      const R2 = [["Methode", E.meth], ["Krümmung (ȳ_F − ȳ_Z)", E.curv ? `${de(E.curv.d, pr.dp + 1)}${Number.isFinite(E.curv.p) ? `, p ${pDE(E.curv.p)}` : ""}` : "keine Zentralpunkte"], ["Taguchi S/N max", `${de(E.sn[E.bi], 2)} dB @ ${E.bi >= 0 ? d.fac.map((j) => FL[j] + (d.pts[E.bi][j] > 0 ? "+" : "−")).join(" ") : "—"}`],
        ["Optimum ŷ (Modell)", `${de(E.yh(d.pts[E.best]), pr.dp)} @ ${d.fac.map((j) => FL[j] + (d.pts[E.best][j] > 0 ? "+" : "−")).join(" ")}`], ["Bestätigungslauf", conf ? `${de(conf.m, pr.dp)} (${conf.ok ? "bestätigt" : "abweichend"})` : "—"]];
      R2.forEach(([n, v], k) => { const yy = 182 + k * 56; txt(c, n, 790, yy, { f: F(17, 700), c: "#94a3b8", mw: W - 810 }); txt(c, v, W - 20, yy + 24, { f: F(18, 800), c: "#f8fafc", a: "right", mw: W - 810 }); });
    });
  }
  function upd() { draw3D(); drawSurf(); setChart(); dirty = true; }
  function report() {
    const pr = PROZ[proc()], sig = E.ef.filter((e) => e.sig).map((e) => `${e.n} (${de(e.e, pr.dp + 1)})`), drift = clamp(+P.drift || 0, 0, 200);
    X.row(["Auswertung", PLN[dsg.p].split(" (")[0], "—", "—", "—", "—", `ȳ = ${de(E.yF, pr.dp)}`, `${E.meth}; sign.: ${sig.length ? sig.map((s) => s.split(" (")[0]).join(", ") : "keine"}`]);
    X.step(2); if (E.curv) X.step(3); if (randSeen.size >= 2) X.step(1);
    let s = `<b>${PLN[dsg.p]}</b>, N = ${runs.length}: ${E.meth}. Signifikante Effekte (ач холбогдолтой): <b>${sig.length ? sig.join(", ") : "keine"}</b>. `;
    if (dsg.I) s += `Vermengung: ${dsg.cols.map((q) => q.n).join("; ")} — ${dsg.res === "III" ? "Auflösung III: үндсэн нөлөө 2FI-тай давхцана, тайлбарлахад болгоомжтой!" : "Auflösung IV: үндсэн нөлөө цэвэр, 2FI хоорондоо давхцана."} `;
    if (E.curv) s += `Krümmung: ȳ<sub>F</sub> − ȳ<sub>Z</sub> = ${de(E.curv.d, pr.dp + 1)}${Number.isFinite(E.curv.p) ? `, p ${pDE(E.curv.p)}` : ""}${E.curv.p < 0.05 ? " — муруйлт ач холбогдолтой: шугаман загвар хангалтгүй, CCD (Wirkungsflächenversuch) хэрэгтэй." : "."} `;
    if (!bool(P.rand) && drift > 0) s += "<b>Randomisierung унтраалттай:</b> дрифт стандарт дарааллаар хамгийн удаан солигддог хүчин зүйлийн эффекттэй давхцаж хуурамч эффект үүсгэж болно. ";
    X.result(s);
    tut.say(sig.length ? `Wichtigster Effekt: ${E.ef.slice().sort((p, q) => Math.abs(q.e) - Math.abs(p.e))[0].n.split(" = ")[0]}.` : "Kein Effekt signifikant – mehr Wiederholungen?", sig.length ? `Хамгийн хүчтэй нөлөө: ${E.ef.slice().sort((p, q) => Math.abs(q.e) - Math.abs(p.e))[0].n.split(" = ")[0]}.` : "Ач холбогдолтой нөлөө алга — давталтыг нэмэх үү?");
  }
  function confirm() {
    const pr = PROZ[proc()], x = dsg.pts[E.best], r = rng((seed ^ 0xc0f1) + cfN * 7919), ys = [0, 1, 2].map(() => Math.max(proc() === "guss" ? 0.05 : 1, trueY(x) + cf.s * r.g())); cfN++;
    const m = meanA(ys), pred = E.yh(x), sp = Number.isFinite(E.s) ? E.s : E.se * Math.sqrt(E.Nf) / 2, half = 2 * sp * Math.sqrt(1 / 3 + E.mdl.length / E.Nf); conf = { m, pred, half, ok: Math.abs(m - pred) <= half };
    X.row(["Bestätigung", "3 Läufe", ...[0, 1, 2, 3].map((j) => (dsg.fac.includes(j) ? (x[j] > 0 ? "+" : "−") : "0")), `ȳ = ${de(m, pr.dp)}`, `ŷ = ${de(pred, pr.dp)} ± ${de(half, pr.dp)} → ${conf.ok ? "bestätigt" : "abweichend"}`]);
    X.step(4); if (conf.ok) X.step(5);
    X.result(`<b>Bestätigungslauf</b> @ ${dsg.fac.map((j) => `${pr.f[j][0]} ${de(x[j] > 0 ? pr.f[j][3] : pr.f[j][2], 1)} ${pr.f[j][1]}`).join(", ")}: 3 туршилтын дундаж ${de(m, pr.dp)} vs таамаг ŷ = ${de(pred, pr.dp)} ± ${de(half, pr.dp)} → <b>${conf.ok ? "bestätigt (батлагдсан)" : "abweichend — загварт муруйлт/давхцал үлдсэн байж болзошгүй"}</b>. Taguchi S/N-ийн хамгийн сайн цэг: ${dsg.fac.map((j) => FL[j] + (dsg.pts[E.bi][j] > 0 ? "+" : "−")).join(" ")} (${de(E.sn[E.bi], 2)} dB).`);
    upd();
  }

  return {
    title: "Versuchsplanung (DoE): 2^k ба 2^(k−p), Haupteffekte, Wechselwirkungen, Krümmung ба Taguchi S/N — лазер зүсэлт, даралтат цутгамал",
    goal: "Германы үйлдвэрийн процесст (<b>Laserschneiden</b> — Rz, <b>Al-Druckguss</b> — Porosität) бүрэн ба хагас факторт туршилт төлөвлөж (<b>2^k, 2^(k−p)</b>, Auflösung III/IV, Vermengung), <b>Randomisierung</b>, давталт, <b>Zentralpunkte</b>-тай гүйцэтгэх; <b>Haupteffekte</b> ба <b>Wechselwirkungen</b>-ийг Pareto (t эсвэл Lenth)-оор үнэлж, муруйлт, процессын хэлбэлзлийн эх үүсвэр (SS-ийн хувь), <b>Taguchi S/N</b>, хариуны гадаргуугаар оновчтой тохиргоог сонгож <b>Bestätigungslauf</b>-аар батлах.",
    kit: ["Laserschneidanlage (N₂, 1.4301, 3 мм) / Druckgießzelle (AlSi9Cu3)", "4 хүчин зүйл × 2 түвшин (−/+), төвийн цэг (0)", "3D Würfeldiagramm (шоон диаграм), Wirkungsfläche", "DoE-Monitor, Lina — виртуал туслах (DE–MN)"],
    theory: "<p><b>2<sup>k</sup>-Versuchsplan:</b> кодолсон түвшин x = (X − X̄)/(ΔX/2) ∈ {−1, +1}. Effekt E = ȳ(+) − ȳ(−) = Σ(c<sub>i</sub>·y<sub>i</sub>)/(N/2); загварын коэффициент b = E/2; SS<sub>E</sub> = N·E²/4. Wechselwirkung AB — A ба B баганын үржвэр.</p>" +
      "<p><b>Teilfaktoriell 2<sup>k−p</sup>:</b> генератор (D = ABC → I = ABCD) — нөлөө бүр alias-тайгаа нийлж үнэлэгдэнэ (Vermengung): A = BCD, AB = CD … <b>Auflösung III</b> (C = AB): үндсэн нөлөө 2FI-тай давхцана; <b>IV</b>: үндсэн нөлөө 3FI-тай, 2FI хоорондоо; <b>V</b>: 2FI цэвэр.</p>" +
      "<p><b>Ач холбогдол:</b> давталттай үед s² (давталт ба төвийн цэгийн нэгтгэсэн), SE(E) = 2s/√N<sub>F</sub>, t = E/SE. Давталтгүй үед <b>Lenth</b>: s₀ = 1,5·median|E|, PSE = 1,5·median{|E| : |E| &lt; 2,5s₀}, ME = t<sub>0,975; m/3</sub>·PSE. <b>Krümmung:</b> ȳ<sub>F</sub> − ȳ<sub>Z</sub>, t = (ȳ<sub>F</sub> − ȳ<sub>Z</sub>)/(s√(1/N<sub>F</sub> + 1/n₀)).</p>" +
      "<p><b>Randomisierung:</b> дрифт (багажны элэгдэл, хэвний халалт)-ийг санамсаргүй алдаа болгоно; стандарт дараалалд дрифт хамгийн удаан солигддог хүчин зүйлтэй давхцана. <b>Taguchi S/N</b> (kleiner ist besser): S/N = −10·log<sub>10</sub>(Σy²/n) дБ — их нь сайн. <b>Wirkungsfläche:</b> ŷ = b₀ + Σb<sub>j</sub>x<sub>j</sub> + Σb<sub>jk</sub>x<sub>j</sub>x<sub>k</sub>. Загварын коэффициент — сургалтын утга.</p>" + glossHtml(GL_DOE),
    safety: "Өгөгдөл — seed-тэй синтетик сургалтын загвар. Лазер зүсэлт: 4-р ангиллын лазер — хаалттай кабин, лазерын хамгаалалтын шил (EN 207), утаа сорогч; N₂ баллоны даралтын журам. Даралтат цутгамал: 700 °C хайлмал — халуунд тэсвэртэй хувцас, нүүрний хаалт, хэвний орчны хамгаалалтын хашаа; туршилтын параметрийг машины зөвшөөрөгдсөн хязгаараас хэтрүүлэхгүй.",
    steps: ["Versuchsplan сонгож (2^k / 2^(k−p)) Vermengung-ийг тайлбарлана — туршилтыг гүйцэтгэнэ", "Randomisierung асаалттай ба унтраалттай үеийн дүнг дрифттэй харьцуулна", "Haupteffekte ба Wechselwirkungen-ийг Pareto-оор үнэлнэ (t эсвэл Lenth)", "Zentralpunkte-аар муруйлтыг (Krümmung) шалгана", "Optimum: Wirkungsfläche ба Taguchi S/N-ээр тохиргоог сонгож Bestätigungslauf хийнэ", "Bestätigungslauf таамгийн интервалд багтана"],
    params: [
      { k: "proz", n: "Prozess", opts: [["laser", "Laserschneiden 1.4301 — Rz"], ["guss", "Al-Druckguss AlSi9Cu3 — Porosität"]], v: "laser" },
      { k: "plan", n: "Versuchsplan", opts: Object.entries(PLN), v: "f23" },
      { k: "wdh", n: "Wiederholungen r", min: 1, max: 3, step: 1, v: 2 },
      { k: "zp", n: "Zentralpunkte n₀", min: 0, max: 4, step: 1, v: 3 },
      { k: "rand", n: "Randomisierung", bool: true, v: true },
      { k: "drift", n: "Drift je Versuch (элэгдэл, халалт)", u: "% σ", min: 0, max: 100, step: 5, v: 30 },
      { k: "rsf", n: "Wirkungsfläche: Faktoren", opts: [["AB", "A × B"], ["AC", "A × C"], ["BC", "B × C"], ["AD", "A × D"]], v: "AB" },
    ],
    actions: [{ k: "run", n: "Versuche durchführen", pri: true, icon: "play" }, { k: "fast", n: "Alle sofort (шууд)", icon: "zap" }, { k: "ana", n: "Auswerten: Effekte, Pareto", icon: "chart" }, { k: "best", n: "Bestätigungslauf am Optimum", icon: "check" }, { k: "neu", n: "Neue Versuchsreihe (seed)", icon: "shuffle" }],
    chart: { x: "Versuchsreihenfolge", y: "y", type: "both", series: [{ n: "y" }, { n: "Zentralpunkte" }] },
    cols: ["Lauf (Std.)", "Reihenfolge", "A", "B", "C", "D", "y (Messwert)", "Hinweis"],
    view: { pos: [0.0, 9.0, 15.2], target: [0.0, 1.0, -0.4] },
    reset() { seed = newSeed(); randSeen.clear(); cfN = 0; plan(); X.result(null); tut.say("Willkommen im Versuchsfeld! Wähle einen Versuchsplan.", "Туршилтын талбайд тавтай морил! Төлөвлөгөөгөө сонго."); },
    onParam(k) {
      if (!dsg) return;
      if (k === "rsf") { drawSurf(); return; }
      plan(); if (k === "plan") { tut.say(dsg.I ? `Auflösung ${dsg.res}: ${dsg.cols[0].n}.` : "Vollfaktoriell: alle Effekte frei schätzbar.", dsg.I ? `Ялгах чадвар ${dsg.res}: ${dsg.cols[0].n} давхцана.` : "Бүрэн факторт: бүх нөлөө тусдаа үнэлэгдэнэ."); }
    },
    onAction(k) {
      if (!dsg) return;
      if (k === "run") { if (running) { running = false; X.act("run", { on: false, n: "Fortsetzen (үргэлжлүүлэх)" }); return; } if (ri >= runs.length) { runs.forEach((q) => (q.done = false)); ri = 0; E = null; conf = null; X.clearRows(); } running = true; acc = 0; X.act("run", { on: true, n: "Pause" }); }
      else if (k === "fast") { running = false; const s = seq(); for (; ri < s.length; ri++) { const q = s[ri]; q.done = true; X.row([q.std, q.ord, ...q.x.map((v, j) => (dsg.fac.includes(j) || q.c ? (v > 0 ? "+" : v < 0 ? "−" : "0") : "·")), +q.y.toFixed(4), q.c ? "Zentralpunkt" : ""]); } X.act("run", { on: false, n: "Versuche durchführen" }); X.step(0); upd(); }
      else if (k === "ana") { if (ri < runs.length) { X.note("Эхлээд бүх туршилтыг гүйцэтгэнэ үү («Alle sofort»)"); return; } analyze(); report(); upd(); }
      else if (k === "best") { if (!E) { if (ri < runs.length) { X.note("Эхлээд туршилт ба Auswertung-ийг хийнэ үү"); return; } analyze(); report(); } confirm(); }
      else if (k === "neu") { seed = newSeed(); cfN = 0; plan(); X.result(null); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); tut.tick(t); if (!dsg) return; mt += dt;
      const lz = proc() === "laser" && running; beam.visible = lz;
      if (running) { acc += dt; if (acc >= 0.4) { acc = 0; const q = seq()[ri]; q.done = true; X.row([q.std, q.ord, ...q.x.map((v, j) => (dsg.fac.includes(j) || q.c ? (v > 0 ? "+" : v < 0 ? "−" : "0") : "·")), +q.y.toFixed(4), q.c ? "Zentralpunkt" : ""]); ri++; draw3D(); setChart(); dirty = true;
        if (ri >= runs.length) { running = false; X.act("run", { on: false, n: "Versuche durchführen" }); X.step(0); X.note("Бүх туршилт дууслаа — «Auswerten»"); } } }
      // машины хөдөлгөөн: лазерын толгой зүсэлтийн замаар, оч; цутгах хэв хаах/нээх ба халалт
      const u = acc / 0.4; bridge.position.x = running ? -6.3 + 2.6 * u : -5.0; head.position.z = running ? -0.2 + 0.6 * Math.sin(mt * 9) : -0.2;
      const hx = bridge.position.x, hz = head.position.z;
      for (let i = 0; i < NSP; i++) { if (lz && spL[i] <= 0) { spL[i] = 0.2 + ((i * 7919) % 100) / 250; spA[i * 3] = hx; spA[i * 3 + 1] = 0.72; spA[i * 3 + 2] = hz; const a = i * 2.39996; spV[i * 3] = Math.cos(a) * 0.9; spV[i * 3 + 1] = -0.4 - (i % 5) * 0.3; spV[i * 3 + 2] = Math.sin(a) * 0.9; }
        if (spL[i] > 0) { spL[i] -= dt; spV[i * 3 + 1] -= 6 * dt; spA[i * 3] += spV[i * 3] * dt; spA[i * 3 + 1] = Math.max(-0.2, spA[i * 3 + 1] + spV[i * 3 + 1] * dt); spA[i * 3 + 2] += spV[i * 3 + 2] * dt; } else spA[i * 3 + 1] = -50; }
      spG.attributes.position.needsUpdate = true;
      const cl = running && proc() === "guss" ? Math.min(1, u * 3) * (u < 0.85 ? 1 : (1 - u) / 0.15) : 0; dieMv.position.x = -4.6 - 0.75 * cl; dieM.emissiveIntensity = running && proc() === "guss" && u > 0.3 && u < 0.85 ? 0.9 : 0;
      if (dirty && g8(dt)) drawScr();
    },
    read() {
      if (!dsg) return []; const pr = PROZ[proc()];
      return [["Plan", PLN[dsg.p].split(",")[0]], ["Versuche", `${runs.filter((q) => q.done).length}/${runs.length}`], ["ȳ (faktoriell)", E ? de(E.yF, pr.dp) : "—", pr.y.split(", ")[1]], ["signifikante Effekte", E ? E.ef.filter((e) => e.sig).map((e) => e.n.split(" = ")[0]).join(", ") || "keine" : "—"], ["Krümmung p", E && E.curv && Number.isFinite(E.curv.p) ? de(E.curv.p, 3) : "—"], ["Bestätigung", conf ? (conf.ok ? "bestätigt" : "abweichend") : "—"]];
    },
    busy: () => running,
    snap: () => ({ seed, ri, running, ana: !!E, cfN, conf: !!conf }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed);
      if (ns !== seed || !dsg) { seed = ns; plan(); }
      const n = clamp(+s.ri | 0, 0, runs.length), q = seq(); q.forEach((r, i) => (r.done = i < n)); ri = n; running = bool(s.running) && ri < runs.length; X.act("run", { on: running });
      cfN = clamp(+s.cfN | 0, 0, 999); if (s.ana && ri >= runs.length) analyze(); else E = null; if (!(s.conf && E)) conf = null; upd();
    },
    dispose() { ptr.off(); tut.dispose(); spG.dispose(); spM.dispose(); beamM.dispose(); },
  };
};

L.sim("stde", (X, mode, sub) => (M[mode] || M.deskr)(X, sub));
})();
