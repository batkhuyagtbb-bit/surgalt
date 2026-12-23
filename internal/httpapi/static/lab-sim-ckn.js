/* surgalt.mn — лабораторийн хөдөлгүүр «ckn»: химийн кинетик ба тэнцвэр (салбар chkin). Их сургуулийн ерөнхий/физик химийн лабораторийн түвшин.
   graph — кристал виолет + NaOH-ийн өнгө алдалтыг колориметрээр (590 нм) A–t бүртгэж (нэрмэл усаар тэглэх), тэг/нэг/хоёрдугаар эрэмбийн
           интеграл графикуудын R²-аар эрэмбэ, k′, t½; хагас задралын арга (t½–[A]₀); k′–[OH⁻]-ээс k ба OH⁻-ийн эрэмбэ; үл мэдэгдэх будагч (seed)
   temp  — Na₂S₂O₃ + 2HCl → S↓ («алга болох загалмай»): усан банны температур, HCl-ийг урьдчилан тэнцвэржүүлэх, хугацааг нүдээр/гэрэл мэдрэгчээр,
           1/t–T ба Аррениусын ln(1/t)–1/T → Eₐ ± U, γ; Максвелл–Больцманы энергийн тархалт, Eₐ-аас давах хэсэг (шугаман ба лог шкал)
   conc  — персульфат–иодидын «иодын цаг»: найрлагын төлөвлөгөө (ионы хүчийг KCl/(NH₄)₂SO₄-аар тогтмол), анхны хурд v₀ = ([S₂O₃²⁻]₀/2)/t,
           lg v₀–lg c-ээс эрэмбүүд, хурдны тэгшитгэл, k, давсны нөлөө; мөргөлдөөний бөөмсийн загвар (Z ∝ [I⁻]·[S₂O₈²⁻])
   rev   — урвуу урвалын бөөмсийн загвар (A ⇌ B эсвэл мөргөлдөөнөөр A + B ⇌ C): тоо, хоёр урвалын хурд, lg Q → lg K, динамик тэнцвэр,
           K = k→/k←, тэнцвэрт ойртох хурд k_obs = k→ + k←, хоёр талаас эхлэх, бөөм шошголж хувирлыг (онолын хүлээлттэй) тоолох
   lech  — Ле Шателье: NO₂/N₂O₄ хоолой (мөс/өрөө/халуун ус, ван-т Гофф), CoCl₂ (Cl⁻, ус, AgNO₃, температур), хийн тариур (V ↓↑: түр харлах →
           шилжилт, Kp тогтмол; V тогтмол үед Ar — шилжихгүй); нөлөө бүрийн өмнө таамаг сонгож ажиглалт, тайлбартай тулгана
   kc    — Fe³⁺ + SCN⁻ ⇌ FeSCN²⁺: тэглэх, Fe³⁺-ийн их илүүдэлтэй стандартаар Бэрийн калибровк, холимгуудын A → ICE хүснэгт → Kc ± U, термостатын
           T-ээр ван-т Гофф (ΔH°); хийн урвалын Kp = Kc·(RT)^Δn хувиргалтын дасгал (хариуг оруулж шалгана)
   ka    — сул хүчил/суурийн шингэрүүлэлтийн цуваа: pH метр тохируулах, электрод зайлах (зөөгдөл), pH → [H₃O⁺], α, Ka/Kb; Оствальдын хууль,
           хосмог хос — Ka·Kb = K_w; 1:1 ацетат буфер (шингэрүүлэлтэд pH тогтвортой); үл мэдэгдэх хүчил HX (seed); иончлолын бөөмсийн загвар
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр, материал, канвас үүсгэхгүй; давтагдах биет — InstancedMesh;
   санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д); канвас ≤ 10 Гц. Лавлах хүснэгтийн бус тоо бүр — «сургалтын утга». */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= туслахууд ======================= */
const TAU = Math.PI * 2, RG = 8.314, K0 = 273.15, KW = 1e-14;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const lim = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sci = (v, d = 3) => {
  if (v == null || !Number.isFinite(v)) return "—"; if (v === 0) return "0";
  const s = v < 0 ? "−" : ""; v = Math.abs(v); let e = Math.floor(Math.log10(v) + 1e-12), m = v / 10 ** e;
  if (+m.toFixed(d - 1) >= 10) { m /= 10; e++; }
  if (e >= -2 && e <= 3) return s + (+v.toPrecision(d)).toString();
  return s + m.toFixed(d - 1) + "·10" + String(e).split("").map((c) => SUP[c] || c).join("");
};
const r4 = (v, p = 4) => (Number.isFinite(v) ? +v.toPrecision(p) : 0);
const ok = (b) => (b ? "✓" : "✗");
const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN);
const rsd = (a) => { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)) / Math.abs(m); };
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
let SEEDC = 0;
const newSeed = () => ((Date.now() ^ Math.imul(++SEEDC, 0x9E3779B1)) >>> 0) || 1;
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// өөрийн (хуваалцдаггүй) материал — өнгө, тунгалгийг нь өөрчилж болно; paint — sRGB → шугаман (X.col-той ижил)
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 0; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const paint = (m, hex, op) => { m.color.set(hex); m.color.convertSRGBToLinear(); if (op != null) m.opacity = op; };
/* ---------- InstancedMesh ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
function imesh(X, geo, mt, n, parent, hex) {
  const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < Math.max(1, n); i++) hide(m, i);
  if (hex) { const c = X.col(hex); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); }
  return m;
}
function put(im, i, x, y, z, s = 1) { _q.set(0, 0, 0, 1); _m4.compose(_v.set(x, y, z), _q, _s.set(s, s, s)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const upd = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
/* ---------- 2D канвас (монитор) ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const tk = (v) => { const a = Math.abs(v); if (a !== 0 && (a >= 1e4 || a < 1e-2)) return v.toExponential(0).replace("e+", "e");
  return a >= 100 ? v.toFixed(0) : a >= 10 ? (+v.toFixed(1)).toString() : (+v.toFixed(2)).toString(); };
// цэгүүдийн i-р координатын муж (z — тэгийг оруулна)
const ext = (pts, i, z, pad = 0.08) => {
  let a = Infinity, b = -Infinity; for (const p of pts) { if (p[i] < a) a = p[i]; if (p[i] > b) b = p[i]; }
  if (!Number.isFinite(a)) return [0, 1]; if (z) a = Math.min(0, a); const d = b - a || Math.abs(b) || 1;
  return [z && a === 0 ? 0 : a - d * pad, b + d * pad];
};
// мониторын жижиг график: o = {x0,x1,y0,y1,xl,yl,ttl,tc, ser:[{pts,c,dot,w}], hl:[{x|y,c}], fit:{a,b}}
function mg(c, x, y, w, h, o) {
  c.save(); c.translate(x, y); c.fillStyle = o.bg || "#0b1222"; c.fillRect(0, 0, w, h);
  const l0 = 78, r0 = 16, t0 = o.ttl ? 48 : 16, b0 = 52, pw = w - l0 - r0, ph = h - t0 - b0;
  const X0 = fin(o.x0), X1 = o.x1 > X0 ? o.x1 : X0 + 1, Y0 = fin(o.y0), Y1 = o.y1 > Y0 ? o.y1 : Y0 + 1;
  const px = (v) => l0 + (v - X0) / (X1 - X0) * pw, py = (v) => t0 + ph - (v - Y0) / (Y1 - Y0) * ph;
  c.lineWidth = 1.5; c.font = F(19, 600); c.textBaseline = "middle";
  for (let i = 0; i <= 4; i++) {
    const gy = t0 + ph * i / 4, gx = l0 + pw * i / 4;
    c.strokeStyle = "rgba(148,163,184,.22)"; c.beginPath(); c.moveTo(l0, gy); c.lineTo(l0 + pw, gy); c.moveTo(gx, t0); c.lineTo(gx, t0 + ph); c.stroke();
    c.fillStyle = "#94a3b8"; c.textAlign = "right"; c.fillText(tk(Y1 - (Y1 - Y0) * i / 4), l0 - 8, gy);
    c.textAlign = "center"; c.fillText(tk(X0 + (X1 - X0) * i / 4), gx, t0 + ph + 20);
  }
  c.fillStyle = "#cbd5e1"; c.font = F(19, 700); c.textAlign = "center"; c.fillText(o.xl || "", l0 + pw / 2, h - 12);
  c.save(); c.translate(18, t0 + ph / 2); c.rotate(-Math.PI / 2); c.fillText(o.yl || "", 0, 0); c.restore();
  if (o.ttl) { c.textAlign = "left"; c.fillStyle = o.tc || "#7dd3fc"; c.font = F(22, 800); c.fillText(o.ttl, 14, 25); }
  c.save(); c.beginPath(); c.rect(l0, t0, pw, ph); c.clip(); c.lineJoin = "round";
  for (const l of o.hl || []) {
    c.strokeStyle = l.c; c.setLineDash([10, 8]); c.lineWidth = 2.5; c.beginPath();
    if (l.x != null) { c.moveTo(px(l.x), t0); c.lineTo(px(l.x), t0 + ph); } else { c.moveTo(l0, py(l.y)); c.lineTo(l0 + pw, py(l.y)); }
    c.stroke(); c.setLineDash([]);
  }
  for (const s of o.ser || []) {
    const Pp = s.pts; if (!Pp || !Pp.length) continue; c.strokeStyle = c.fillStyle = s.c;
    if (s.dot) for (const p of Pp) { c.beginPath(); c.arc(px(p[0]), py(p[1]), s.r || 5, 0, TAU); c.fill(); }
    else { c.lineWidth = s.w || 4; c.beginPath(); Pp.forEach((p, i) => (i ? c.lineTo(px(p[0]), py(p[1])) : c.moveTo(px(p[0]), py(p[1])))); c.stroke(); }
  }
  if (o.fit) { c.strokeStyle = "#f8fafc"; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(px(X0), py(o.fit.a * X0 + o.fit.b)); c.lineTo(px(X1), py(o.fit.a * X1 + o.fit.b)); c.stroke();
    c.setLineDash([]); }
  c.restore(); c.restore();
}
/* ---------- 3D жижиг багаж ---------- */
const bottle = (X, label, color, x, z, o = {}) => X.tag(X.add(X.bottle({ label, color, h: o.h, r: o.r, amber: o.amber }), x, 0, z, o.ry || 0), o.tag || label);
function watch(X, x, z, ry = 0) { // секундомер / өгөгдөл бүртгэгч
  const d = X.device({ w: 1.5, h: 0.9, d: 0.9, color: "#e2e8f0", label: "Секундомер", labelY: 0.16, screen: { w: 1.2, h: 0.42, y: 0.58, px: 256 } });
  X.add(d.g, x, 0, z, ry); X.tag(d.g, "Секундомер"); return d;
}
function cuvette(X, hex) { // кювет l = 1 см (шил + шингэн)
  const g = new T.Group(), gl = X.box(0.26, 0.7, 0.26, X.glass()); gl.renderOrder = 2; g.add(gl);
  const lm = own(X, hex, { op: 0.8 }), lq = new T.Mesh(new T.BoxGeometry(0.2, 0.48, 0.2), lm); lq.position.y = 0.29; lq.renderOrder = 1; g.add(lq);
  return { g, lm, lq };
}
// жижиг хөдөлгөөн: o-г a → b руу нумаар d секундэд зөөнө (top — нумын оргил)
function mover() {
  const q = [];
  return {
    go(o, b, d = 0.8, top = 0.6, done) { q.push({ o, a: null, b, t: 0, d, top, done }); },
    run(dt) { const m = q[0]; if (!m) return; if (!m.a) m.a = [m.o.position.x, m.o.position.y, m.o.position.z]; m.t += dt; const k = clamp(m.t / m.d, 0, 1), e = k * k * (3 - 2 * k);
      m.o.position.set(lerp(m.a[0], m.b[0], e), lerp(m.a[1], m.b[1], e) + Math.sin(Math.PI * k) * m.top, lerp(m.a[2], m.b[2], e)); if (k >= 1) { q.shift(); m.done?.(); } },
    busy: () => q.length > 0, clear() { q.length = 0; },
  };
}
// шулуун тохируулга + налалтын стандарт алдаа sa (тодорхойгүй байдлын үнэлгээ; ≥ 3 цэг)
function fitU(pts) {
  const n = pts.length; if (n < 3) return null;
  let sx = 0, sy = 0; for (const p of pts) { sx += p[0]; sy += p[1]; }
  const mx = sx / n, my = sy / n; let sxx = 0, sxy = 0, syy = 0;
  for (const p of pts) { const dx = p[0] - mx, dy = p[1] - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy; }
  if (!(sxx > 0)) return null;
  const a = sxy / sxx, b = my - a * mx, ss = Math.max(0, syy - a * sxy);
  return { a, b, r2: syy > 0 ? 1 - ss / syy : 1, sa: Math.sqrt(ss / (n - 2) / sxx) };
}
// дүгнэлт: C = [[оноо, биелсэн, "тайлбар"], …] → «… — оноо S/100» ба шалгуур бүр ✓/✗
function verdict(X, title, C, tail = "") {
  const sc = Math.round(C.reduce((s, c) => s + (c[1] === true ? c[0] : typeof c[1] === "number" ? c[0] * clamp(c[1], 0, 1) : 0), 0));
  X.result(`<b>${title} — оноо ${sc}/100</b><br>` + C.map((c) => { const v = c[1] === true ? c[0] : typeof c[1] === "number" ? Math.round(c[0] * clamp(c[1], 0, 1)) : 0;
    return `${ok(v >= c[0] * 0.999)} ${c[2]} <small>(${v}/${c[0]})</small>`; }).join("<br>") + (tail ? "<br>" + tail : ""));
  return sc;
}

const M = {};

/* ======================= graph — кристал виолет + NaOH: интеграл графикаар эрэмбэ, k′, t½ ======================= */
M.graph = (X) => {
  const P = X.p, EPS = 8.7e4, K25 = 0.18, EA = 60000, DT = 5, SIG = 0.003, AMIN = 0.05, CREF = 1.5e-5;
  const arrh = (T) => Math.exp(-EA / RG * (1 / (T + K0) - 1 / 298.15)), kT = (T) => K25 * arrh(T);
  const ORDN = ["0", "1", "2"], GN = { z: "[A]–t (0-р)", o: "ln[A]–t (1-р)", s: "1/[A]–t (2-р)" };
  // an[i] = [дээж(0 КВ/1 X), [OH⁻], T, R²₀, R²₁, R²₂, эрэмбэ(тохируулга), k′, t½(томьёо), жинхэнэ эрэмбэ, жинхэнэ k′, c₀, шилжилт, t½(өгөгдөл)]
  const AN = 14;
  let sd = 1, unk = null, run = null, rn = 0, an = [], fitNow = null, dirty = true, lastN = -1, z0 = false, off = 0.045;
  const g8 = gate(8), g4 = gate(4), mvC = mover();
  // үл мэдэгдэх будагч X: эрэмбэ ба k (25 °C, c₀ = 1.5·10⁻⁵ М-д t½ ≈ 70–150 с) — seed-ээс
  const mkUnk = () => {
    const r = rng(sd ^ 0x5bd1e995), m = Math.floor(r() * 3) % 3, th = 70 + 80 * r();
    return { m, k: m === 0 ? CREF / (2 * th) : m === 1 ? Math.LN2 / th : 1 / (CREF * th) };
  };
  // тэглээгүй колориметрийн суурь шилжилт (кювет, усны тусгал) — 0.035–0.055, сургалтын утга
  const mkOff = () => +(0.035 + 0.02 * rng(sd ^ 0x3c6ef372)()).toFixed(4);
  const cAt = (r, t) => (r.m === 0 ? Math.max(0, r.c0 - r.k * t) : r.m === 1 ? r.c0 * Math.exp(-r.k * t) : r.c0 / (1 + r.k * r.c0 * t));
  const noiseAt = (i) => rng((sd + 7919 * rn + 104729 * i) >>> 0).g() * SIG;
  const TR = { z: (c) => c, o: (c) => Math.log(c), s: (c) => 1 / c };
  const tr = (pts, g) => (g === "A" ? pts.slice() : pts.filter((p) => p[1] > AMIN).map(([t, A]) => [t, r4(TR[g](A / EPS * 1e6), 5)]));
  // интеграл графикууд (A > 0.05 ижил цэгүүд дээр): z — [A] мкМ, o — ln([A]/мкМ), s — 1/[A] мкМ⁻¹
  function fits(pts) {
    const q = pts.filter((p) => p[1] > AMIN); if (q.length < 4) return null;
    const o = {};
    for (const k of ["z", "o", "s"]) { o[k] = X.linfit(q.map(([t, A]) => [t, TR[k](A / EPS * 1e6)])); if (!o[k]) return null; }
    return o;
  }
  // өгөгдлөөс шууд t½: A анхны утгынхаа хагаст хүрэх мөч (шугаман интерполяц)
  function halfT(pts) {
    if (pts.length < 3) return NaN; const h = pts[0][1] / 2;
    for (let i = 1; i < pts.length; i++) if (pts[i][1] <= h) { const [t0, a0] = pts[i - 1], [t1, a1] = pts[i]; return a0 === a1 ? t1 : t0 + (a0 - h) / (a0 - a1) * (t1 - t0); }
    return NaN;
  }
  const kpStr = (m, k) => (m === 0 ? sci(k) + " М/с" : m === 1 ? sci(k) + " с⁻¹" : sci(k) + " М⁻¹·с⁻¹");
  const dye = (smp) => (smp === "x" ? "#0e7490" : "#5b21b6");

  /* ---- 3D ---- */
  const cx = -3.4, cz = -0.2, cy = 1.0, CUV = [cx + 0.6, cy + 0.04, cz - 0.2];
  const cm = X.device({ w: 2.6, h: cy, d: 1.9, color: "#e9edf3", screen: { w: 1.7, h: 0.4, y: 0.66, px: 320 }, label: "Колориметр · 590 нм", labelY: 0.2 });
  X.add(cm.g, cx, 0, cz); X.tag(cm.g, "Колориметр (LED 590 нм, фотодиод, термостаттай кюветийн суурь): A = −lg(I/I₀)");
  X.add(X.box(0.5, 0.06, 0.5, "#111827"), cx + 0.6, cy, cz - 0.2);
  const cuv = cuvette(X, "#5b21b6"); X.add(cuv.g, ...CUV); X.tag(cuv.g, "Кювет l = 1 см — урвалын хольц");
  const hp = X.hotplate(); X.add(hp.g, -0.3, 0, 0.5); X.tag(hp.g, "Соронзон хутгагч");
  const bk = X.vessel("beaker", { r: 0.55, h: 1.15, color: "#f8fafc", op: 0.3, level: 0.55 });
  X.add(bk.g, -0.3, hp.topY, 0.5); X.tag(bk.g, "Урвалын хольц (КВ⁺ + NaOH, 50 мл)");
  const bar = X.add(X.box(0.34, 0.05, 0.08, "#f8fafc"), -0.3, hp.topY + 0.06, 0.5);
  bottle(X, "КВ⁺", "#4c1d95", -5.4, -2.5, { tag: "Кристал виолетийн уусмал 2.5·10⁻⁵ М" });
  bottle(X, "NaOH", "#0f766e", -4.5, -2.6, { tag: "NaOH 0.20 М" });
  bottle(X, "X", "#155e75", -3.6, -2.5, { tag: "Үл мэдэгдэх будагч X" });
  bottle(X, "H₂O", "#e0f2fe", -2.7, -2.6, { amber: false, tag: "Нэрмэл ус (тэг уусмал)" });
  const sw = watch(X, 1.8, 1.4, -0.2);
  const mon = X.monitor({ w: 3.9, h: 2.45 }); X.add(mon.g, 4.3, 0, -1.3, -0.42); X.tag(mon.g, "Компьютер — A–t ба интеграл графикууд (шууд)");
  const lbA = X.label("", [cx + 0.6, 2.0, cz - 0.2], { cls: "big" }); X.label("Урвалын хольц", [-0.3, 2.1, 0.5]);

  /* ---- загвар ---- */
  function zero() {
    if (run && !run.done) { X.note("Хэмжилтийн дунд тэглэхгүй — дуусахыг хүлээнэ үү", true); return; }
    if (mvC.busy()) return;
    const was = z0 ? 0 : off; z0 = true; cuv.k = "w";
    mvC.go(cuv.g, [CUV[0], CUV[1] + 0.9, CUV[2]], 0.35, 0); mvC.go(cuv.g, CUV, 0.45, 0);
    X.step(0); dirty = true; X.sync();
    X.note(`Нэрмэл усаар тэглэлээ: A(ус) ${nf(was, 3)} → 0.000 (λ = 590 нм, ${P.T} °C)`);
  }
  function start() {
    if (run && !run.done) { X.note("Хэмжилт явж байна — дуусахыг хүлээх эсвэл «Зогсоох»", true); return; }
    const smp = P.smp === "x" ? "x" : "cv", oh = +P.oh, Tc = +P.T, c0 = +P.c0 * 1e-5;
    rn++; cuv.k = "r";
    run = { smp, oh, T: Tc, c0, m: smp === "x" ? unk.m : 1, k: smp === "x" ? unk.k * arrh(Tc) : kT(Tc) * oh, t: 0, ns: 0, done: false, pts: [], off: z0 ? 0 : off };
    sample(); fitNow = null; X.step(1); setChart(); dirty = true; X.sync();
    const what = smp === "x" ? "Будагч X ба урвалжийг холилоо" : `КВ⁺ + NaOH (${oh.toFixed(2)} М) холилоо`;
    X.note(z0 ? `${what} — 5 с тутам A бүртгэнэ` : `${what}. Анхаар: колориметрийг тэглээгүй — бүх A-д +${nf(off, 3)} шилжилт орно`, !z0);
  }
  function sample() {
    const r = run, A = Math.max(-0.01, EPS * cAt(r, r.ns * DT) + noiseAt(r.ns) + r.off);
    r.pts.push([r.ns * DT, +A.toFixed(4)]); r.ns++; dirty = true;
  }
  function finish(user) {
    const r = run; r.done = true; const full = r.pts.length > 3 && r.pts[r.pts.length - 1][1] <= r.pts[0][1] / 8;
    if (full) X.step(2);
    X.note(user ? "Хэмжилтийг зогсоолоо" : `Хэмжилт дууслаа: ${r.pts.length} цэг, ${r.t.toFixed(0)} с${full ? "" : " (3 хагас задрал хүрээгүй)"}`);
    setChart(); X.sync();
  }
  function analyse() {
    const r = run; if (!r || r.pts.length < 8) { X.note("Эхлээд дор хаяж 8 цэг бүртгэнэ үү (≈ 40 с)", true); return; }
    const f = fits(r.pts); if (!f) { X.note("A > 0.05 цэг хангалтгүй — шинжилгээ хийх боломжгүй", true); return; }
    const best = ["z", "o", "s"].reduce((a, b) => (f[b].r2 > f[a].r2 ? b : a), "z"), m = { z: 0, o: 1, s: 2 }[best];
    const c0 = Math.max(1e-9, r.pts[0][1] / EPS), kp = Math.max(1e-12, m === 0 ? -f.z.a * 1e-6 : m === 1 ? -f.o.a : f.s.a * 1e6);
    const th = m === 0 ? c0 / (2 * kp) : m === 1 ? Math.LN2 / kp : 1 / (kp * c0), hd = halfT(r.pts);
    an.push([r.smp === "x" ? 1 : 0, r.oh, r.T, r4(f.z.r2, 5), r4(f.o.r2, 5), r4(f.s.r2, 5), m, r4(kp), r4(th), r.m, r4(r.k), r4(c0), r4(r.off, 4), r4(fin(hd), 4)]);
    if (an.length > 30) an.shift();
    fitNow = { m, kp, th };
    X.row([rn, r.smp === "x" ? "X" : "КВ⁺", r.smp === "x" ? "—" : r.oh, r.T, r4(f.z.r2, 4), r4(f.o.r2, 4), r4(f.s.r2, 4), ORDN[m], kpStr(m, kp), r4(th, 3),
      Number.isFinite(hd) ? r4(hd, 3) : "—"]);
    X.step(3); if (bestOH().s.length >= 3) X.step(4);
    X.note(`Хамгийн шулуун: ${GN[best]} (R² = ${f[best].r2.toFixed(4)}) → ${m}-р эрэмбэ, k′ = ${kpStr(m, kp)}`); X.sync();
    if (P.gr === "h") setChart();
  }
  // КВ⁺-ийн шинжилгээ (1-р эрэмбээр) — тухайн T-д [OH⁻] бүрийн сүүлийн k′
  const ohSer = (Tc) => {
    const mp = new Map(); for (const a of an) if (a[0] === 0 && a[2] === Tc && a[6] === 1) mp.set(a[1], a[7]);
    return [...mp].sort((p, q) => p[0] - q[0]);
  };
  const bestOH = () => {
    let b = { T: +P.T, s: ohSer(+P.T) };
    for (const T0 of new Set(an.map((a) => a[2]))) { const s = ohSer(T0); if (s.length > b.s.length) b = { T: T0, s }; }
    return b;
  };
  // хагас задралын арга: ижил дээж, T (КВ⁺-д ижил [OH⁻]) ба ялгаатай [A]₀ → t½ ∝ [A]₀^(1−n) ⇒ n = 1 − Δln t½ / Δln[A]₀
  const halfPair = () => {
    let b = null;
    for (const a of an) for (const c of an) {
      if (a === c || a[0] !== c[0] || a[2] !== c[2] || (a[0] === 0 && a[1] !== c[1]) || !(a[13] > 0) || !(c[13] > 0) || c[11] <= a[11]) continue;
      const rc = c[11] / a[11]; if (rc >= 1.3 && (!b || rc > b.rc)) b = { a, c, rc, n: 1 - Math.log(c[13] / a[13]) / Math.log(rc) };
    }
    return b;
  };
  function setChart() {
    const g = P.gr;
    if (g === "k") {
      X.chartCfg({ x: "[OH⁻], М", y: "k′, с⁻¹", type: "scatter", fit: true, xr: [0, 0.11], yr: null, series: [{ n: `КВ⁺, ${P.T} °C`, c: "#7c3aed" }] });
      X.plotSet(0, ohSer(+P.T)); lastN = -1; return;
    }
    if (g === "h") {
      const sx = P.smp === "x" ? 1 : 0;
      X.chartCfg({ x: "[A]₀, мкМ", y: "t½ (өгөгдлөөс), с", type: "scatter", fit: false, xr: [0, null], yr: [0, null],
        series: [{ n: sx ? "Будагч X" : "КВ⁺", c: dye(sx ? "x" : "cv") }] });
      X.plotSet(0, an.filter((a) => a[0] === sx && a[13] > 0).map((a) => [r4(a[11] * 1e6, 4), a[13]]).sort((p, q) => p[0] - q[0])); lastN = -1; return;
    }
    const Y = { A: "A (590 нм)", z: "[A], мкМ", o: "ln([A]/мкМ)", s: "1/[A], мкМ⁻¹" }[g] || "A (590 нм)";
    X.chartCfg({ x: "t, с", y: Y, type: g === "A" ? "both" : "scatter", fit: g !== "A", xr: null, yr: g === "A" ? [0, null] : null,
      series: [{ n: run ? `Гүйлт ${rn}` : "", c: run ? dye(run.smp) : "#5b21b6" }] });
    X.plotSet(0, run ? tr(run.pts, g === "A" ? "A" : g) : []); lastN = run ? run.pts.length : -1;
  }
  function render() {
    const r = run, A = r ? Math.max(0, EPS * cAt(r, r.t)) : 0, Am = r && cuv.k === "r" ? r.pts[r.pts.length - 1][1] : z0 ? 0 : off, hx = dye(r ? r.smp : P.smp);
    cm.scr.set([`A = ${Am.toFixed(3)}`, z0 ? `590 нм · ${P.T} °C` : "тэглээгүй!"]);
    sw.scr.set([`${(r ? r.t : 0).toFixed(1)} с`, r ? `${r.pts.length} цэг` : "бэлэн"]);
    lbA.set(`A = ${Am.toFixed(3)}`);
    if (cuv.k === "w" || !r) paint(cuv.lm, "#e0f2fe", 0.3); else paint(cuv.lm, mix("#f1f5f9", hx, A / 1.0), 0.3 + 0.55 * clamp(A / 1.0, 0, 1));
    bk.setColor(r ? mix("#f1f5f9", hx, A / 0.55) : "#e0f2fe", r ? 0.3 + 0.55 * clamp(A / 0.55, 0, 1) : 0.3);
    if (!dirty) return; dirty = false;
    const c = mon.ctx, W = mon.W, H = mon.H, w2 = W / 2, h2 = H / 2, pts = r ? r.pts : [], f = r ? fits(pts) : null;
    mg(c, 0, 0, w2, h2, { x0: 0, x1: Math.max(60, ...pts.map((p) => p[0])), y0: 0, y1: Math.max(1.0, ...pts.map((p) => p[1])) * 1.05, xl: "t, с", yl: "A", ttl: "A–t (590 нм)",
      ser: [{ pts, c: "#c4b5fd", dot: true, r: 4 }] });
    ["z", "o", "s"].forEach((k, i) => {
      const q = tr(pts, k), xr = ext(q, 0, true, 0.02), yr = ext(q, 1, k !== "o"), fk = f && f[k], col = ["#fbbf24", "#34d399", "#f472b6"][i];
      mg(c, i === 1 ? 0 : w2, i === 0 ? 0 : h2, w2, h2, {
        x0: xr[0], x1: Math.max(xr[1], 10), y0: yr[0], y1: yr[1], xl: "t, с", yl: { z: "[A], мкМ", o: "ln[A]", s: "1/[A]" }[k],
        ttl: `${GN[k]}${fk ? "  R² = " + fk.r2.toFixed(4) : ""}`, tc: col, ser: [{ pts: q, c: col, dot: true, r: 4 }], fit: fk || null,
      });
    });
    mon.refresh();
  }

  const I = {
    title: "Урвалын эрэмбэ: кристал виолетийн өнгө алдалт (колориметр, интеграл график)",
    goal: "Кристал виолет (КВ⁺) ба NaOH-ийн урвалын <b>шингээлт–хугацааны</b> (A–t) муруйг колориметрээр бүртгэж, <b>тэг, нэг, хоёрдугаар эрэмбийн интеграл графикуудын</b> шулуун " +
      "байдлаар (R²) эрэмбийг тогтоох; псевдо хурдны тогтмол k′, хагас задралын хугацаа t½-г олох; [OH⁻]-ийн хэд хэдэн утгаар k′–[OH⁻] шулуунаас жинхэнэ хурдны тогтмол k ба OH⁻-ийн " +
      "эрэмбийг тодорхойлох; хоёр өөр [A]₀-ийн t½-аар эрэмбийг давхар шалгах; үл мэдэгдэх будагч X-ийн эрэмбийг таних.",
    kit: ["Колориметр 590 нм (LED, фотодиод), термостаттай кюветийн суурь", "Кювет l = 1 см", "Кристал виолет 2.5·10⁻⁵ М", "NaOH 0.20 М (шингэрүүлж 0.02–0.10 М)",
      "Үл мэдэгдэх будагч X ба урвалж", "Нэрмэл ус (тэг уусмал)", "Соронзон хутгагч, аяга 100 мл", "Секундомер / өгөгдөл бүртгэгч (5 с тутам)", "Хэмжүүрийн колбо, пипетк"],
    theory: "<p>КВ⁺ (нил ягаан) + OH⁻ → КВOH (өнгөгүй карбинол). Хурд <b>v = k[КВ⁺]<sup>m</sup>[OH⁻]<sup>n</sup></b>. OH⁻ их илүүдэлтэй ([OH⁻] ≫ [КВ⁺]) тул бараг тогтмол: v = " +
      "k′[КВ⁺]<sup>m</sup>, <b>k′ = k[OH⁻]<sup>n</sup></b> (псевдо эрэмбэ). Бэрийн хуулиар A = ε·l·c (ε₅₉₀ ≈ 8.7·10⁴ л/(моль·см)) тул A нь концентрацитай пропорциональ.</p>" +
      "<p><b>Интеграл хэлбэрүүд:</b> 0-р — [A] = [A]₀ − k′t (t½ = [A]₀/2k′); 1-р — ln[A] = ln[A]₀ − k′t (t½ = ln2/k′, [A]₀-аас хамааралгүй); 2-р — 1/[A] = 1/[A]₀ + k′t (t½ = " +
      "1/(k′[A]₀)). Аль график нь шулуун (R² → 1) байна, тэр эрэмбэ.</p>" +
      "<p><b>Хагас задралын арга:</b> t½ ∝ [A]₀<sup>1−n</sup> тул хоёр өөр [A]₀-д хэмжсэн t½-аас n = 1 − ln(t½₂/t½₁)/ln([A]₀₂/[A]₀₁). <b>Тэг уусмал:</b> кювет, усны шингээлт, " +
      "тусгалыг хасахын тулд нэрмэл усаар A = 0 болгоно; тэглээгүй бол бүх A-д тогтмол шилжилт нэмэгдэж, бага A-д ln[A] муруйж, k′ буурч гарна.</p>" +
      "<p>k′–[OH⁻] график эхийг дайрсан шулуун бол n = 1, налалт нь k (л/(моль·с)). ln k′–ln[OH⁻]-ийн налалт = n. Загварын k(25 °C) = 0.18 л/(моль·с), Eₐ = 60 кЖ/моль, " +
      "тэглээгүй үеийн шилжилт 0.035–0.055, будагч X-ийн эрэмбэ seed-ээр — <i>сургалтын утга</i> (хэвлэлд k ≈ 0.1–0.2).</p>",
    safety: "NaOH арьс, нүдийг түлнэ — хамгаалах шил, бээлий заавал. Кристал виолет будагч арьс, хувцсыг будна, хорт бодис тул залгихгүй, хаягдлыг тусгай саванд цуглуулна. Кюветийг гөлгөр " +
      "талаар нь бариад гадна талыг цаасаар арчина.",
    steps: ["Колориметрийг нэрмэл усаар тэглэж, λ = 590 нм, кюветийн температурыг тохируулна", "КВ⁺ ба NaOH-ийг холиод хэмжилтийг эхлүүлнэ (5 с тутам A)",
      "A–t муруй бүрэн (≥ 3 хагас задрал) бүртгэгдэхийг хүлээнэ", "Интеграл графикуудын R²-ийг харьцуулж эрэмбэ, k′, t½-г олно",
      "[OH⁻]-ийн 3+ утгаар давтаж k′–[OH⁻] графикаас k-г, хоёр өөр [A]₀-аар t½-ийг шалгана", "Эрэмбийн дүгнэлтээ сонгож «Дүгнэлт» хийнэ"],
    params: [
      { k: "smp", n: "Дээж", opts: [["cv", "Кристал виолет + NaOH"], ["x", "Үл мэдэгдэх будагч X"]], v: "cv" },
      { k: "oh", n: "[OH⁻] (илүүдэл)", u: "М", min: 0.02, max: 0.1, step: 0.01, v: 0.05 },
      { k: "c0", n: "[A]₀ (будагч), ×10⁻⁵", u: "М", min: 0.8, max: 2.5, step: 0.1, v: 1.5 },
      { k: "T", n: "Кюветийн температур", u: "°C", min: 15, max: 35, step: 1, v: 25 },
      { k: "gr", n: "График", opts: [["A", "A–t (түүхий өгөгдөл)"], ["z", "[A]–t (0-р эрэмбэ)"], ["o", "ln[A]–t (1-р эрэмбэ)"], ["s", "1/[A]–t (2-р эрэмбэ)"],
        ["k", "k′–[OH⁻] (КВ⁺)"], ["h", "t½–[A]₀ (хагас задралын арга)"]], v: "A" },
      { k: "ord", n: "Таны дүгнэлт: будагчийн эрэмбэ", opts: [["?", "— сонгоогүй —"], ["0", "0-р эрэмбэ"], ["1", "1-р эрэмбэ"], ["2", "2-р эрэмбэ"]], v: "?" },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [[1, "×1 (бодит)"], [5, "×5"], [10, "×10"], [20, "×20"]], v: 10 },
    ],
    actions: [
      { k: "zero", n: "Тэглэх (нэрмэл ус)", icon: "drop" }, { k: "go", n: "Холих — хэмжилт эхлүүлэх", icon: "play", pri: true }, { k: "stop", n: "Зогсоох", icon: "stop" },
      { k: "anl", n: "Интеграл графикаар шинжлэх", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" },
    ],
    chart: { x: "t, с", y: "A (590 нм)", type: "both", series: [{ n: "" }] },
    cols: ["Гүйлт", "Дээж", "[OH⁻], М", "T, °C", "R² (0)", "R² (1)", "R² (2)", "Эрэмбэ", "k′", "t½, с", "t½ өгөгдлөөс, с"],
    view: { pos: [0.2, 5.4, 12.4], target: [0.2, 1.2, -0.5] },
    reset() {
      sd = newSeed(); unk = mkUnk(); off = mkOff(); z0 = false; run = null; rn = 0; an = []; fitNow = null; cuv.k = "w";
      mvC.clear(); cuv.g.position.set(...CUV); X.result(null); setChart(); dirty = true; render();
    },
    onParam(k) {
      if (k === "gr") { setChart(); if (P.gr === "k") X.step(4); return; }
      if ((k === "T" && P.gr === "k") || (k === "smp" && P.gr === "h")) setChart();
      if (["smp", "oh", "c0", "T"].includes(k) && run && !run.done) X.note("Шинэ утга дараагийн гүйлтэд хэрэглэгдэнэ");
      dirty = true;
    },
    onAction(k) {
      if (k === "zero") zero();
      else if (k === "go") start();
      else if (k === "stop") { if (run && !run.done) finish(true); else X.note("Явж буй хэмжилт алга", true); }
      else if (k === "anl") analyse();
      else if (k === "chk") I.grade();
    },
    grade() {
      const r = run, full = !!r && r.pts.length > 3 && r.pts[r.pts.length - 1][1] <= r.pts[0][1] / 8, la = an[an.length - 1];
      const ordOk = !!la && P.ord !== "?" && +P.ord === la[9], kOk = !!la && la[6] === la[9] && Math.abs(la[7] / la[10] - 1) <= 0.1;
      const b = bestOH(); let kf = null, nOH = NaN;
      if (b.s.length >= 3) {
        kf = X.linfit(b.s); const lg = X.linfit(b.s.filter((p) => p[1] > 0).map(([x, y]) => [Math.log(x), Math.log(y)])); nOH = lg ? lg.a : NaN;
      }
      const kRef = kT(b.T), kHit = !!kf && Math.abs(kf.a / kRef - 1) <= 0.15, nHit = Math.abs(nOH - 1) <= 0.2;
      const zOk = z0 && an.length > 0 && an.every((a) => a[12] === 0), hp2 = halfPair(), hOk = !!hp2 && Math.abs(hp2.n - hp2.a[9]) <= 0.3;
      const zTxt = !an.length ? "Шинжилгээ хийгээгүй" : zOk ? "Колориметрийг нэрмэл усаар тэглээд бүх гүйлтийг хэмжсэн"
        : `Тэглээгүй гүйлт ${an.filter((a) => a[12] > 0).length}/${an.length} — A-д +${nf(off, 3)} шилжилт орсон`;
      verdict(X, "Урвалын эрэмбийн дүгнэлт", [
        [10, full, `Бүрэн A–t муруй (≥ 3 хагас задрал)${r ? `: ${r.pts.length} цэг, A ${nf(r.pts[0][1], 3)} → ${nf(r.pts[r.pts.length - 1][1], 3)}` : " — хэмжилт алга"}`],
        [10, zOk, zTxt],
        [15, !!la, la ? `Интеграл графикууд: R²₀ = ${nf(la[3], 4)}, R²₁ = ${nf(la[4], 4)}, R²₂ = ${nf(la[5], 4)} → ${la[6]}-р эрэмбэ` : "Интеграл графикийн шинжилгээ хийгээгүй"],
        [15, ordOk, `Таны эрэмбийн дүгнэлт: ${P.ord === "?" ? "сонгоогүй" : P.ord + "-р"}${la ? ` (жинхэнэ: ${la[9]}-р эрэмбэ${la[0] ? ", будагч X" : ", КВ⁺"})` : ""}`],
        [10, kOk, la ? `k′ = ${kpStr(la[6], la[7])}, t½ = ${nf(la[8], 0)} с (загвар: ${kpStr(la[9], la[10])}, зөрүү ${nf(Math.abs(la[7] / la[10] - 1) * 100, 1)} %)` : "k′, t½ тодорхойлоогүй"],
        [10, hOk, hp2 ? `Хагас задралын арга: [A]₀ ${nf(hp2.a[11] * 1e6, 1)} → ${nf(hp2.c[11] * 1e6, 1)} мкМ-д t½ ${nf(hp2.a[13], 0)} → ${nf(hp2.c[13], 0)} с ⇒ ` +
          `n = ${nf(hp2.n, 2)} (жинхэнэ ${hp2.a[9]})` : "Хагас задралын арга: ижил нөхцөлд [A]₀-ийг ≥ 1.3 дахин өөрчилж хоёр гүйлтийг шинжилнэ"],
        [20, kHit, b.s.length >= 3 ? `k′–[OH⁻] (${b.T} °C, ${b.s.length} цэг): k = налалт = ${nf(kf.a, 3)} л/(моль·с), R² = ${nf(kf.r2, 4)}; ` +
          `лавлах загвар ${nf(kRef, 3)} (зөрүү ${nf(Math.abs(kf.a / kRef - 1) * 100, 1)} %)` : `k′–[OH⁻]: КВ⁺-ийг нэг температурт 3+ өөр [OH⁻]-ээр шинжилнэ (одоо ${b.s.length})`],
        [10, nHit, Number.isFinite(nOH) ? `OH⁻-ийн эрэмбэ n = ln k′–ln[OH⁻] налалт = ${nf(nOH, 2)} (≈ 1 ${nHit ? "✓" : "✗"}) → v = k[КВ⁺][OH⁻], нийт 2-р эрэмбэ`
          : "OH⁻-ийн эрэмбийг тодорхойлоогүй"],
      ]);
      X.step(5);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); bar.rotation.y += dt * 14; mvC.run(dt);
      if (run && !run.done) {
        run.t += dt * (+P.spd || 1);
        while (run.ns * DT <= run.t && !run.done) {
          sample(); const Atr = EPS * cAt(run, run.ns * DT);
          if (Atr < 0.025 || run.ns * DT > 900 || run.pts.length >= 150) finish(false);
        }
      }
      if (g4(dt) && run && run.pts.length !== lastN && P.gr !== "k" && P.gr !== "h") { X.plotSet(0, tr(run.pts, P.gr)); lastN = run.pts.length; }
      if (g8(dt)) render();
    },
    read: () => {
      const r = run && cuv.k === "r" ? run : null, A = r ? r.pts[r.pts.length - 1][1] : z0 ? 0 : off;
      return [["t", r ? nf(r.t, 0) : "0", "с"], ["A (590 нм)", nf(A, 3)], ["[A]", nf(Math.max(0, A - (r ? r.off : A)) / EPS * 1e6, 2), "мкМ"],
        ["k′", fitNow ? kpStr(fitNow.m, fitNow.kp) : "—"], ["t½", fitNow ? nf(fitNow.th, 0) : "—", "с"], ["Тэглэсэн", z0 ? "тийм" : "үгүй"], ["Гүйлт", String(rn)]];
    },
    busy: () => (!!run && !run.done) || mvC.busy(),
    snap: () => ({
      sd, rn, an, fit: fitNow, z0, ck: cuv.k || "w",
      run: run && { smp: run.smp, oh: run.oh, T: run.T, c0: run.c0, m: run.m, k: run.k, t: run.t, ns: run.ns, done: run.done, pts: run.pts, off: run.off },
    }),
    load(s) {
      if (!isObj(s)) return;
      sd = num(s.sd, 1, 4294967295, 1) >>> 0; unk = mkUnk(); off = mkOff(); rn = Math.round(num(s.rn, 0, 9999, 0)); z0 = s.z0 === true; cuv.k = oneOf(s.ck, ["w", "r"], "w");
      an = lim(s.an, 30).filter((a) => Array.isArray(a) && a.length >= 12).map((a) => Array.from({ length: AN }, (_, i) => num(a[i], -1e9, 1e9, 0)));
      const f = s.fit; fitNow = isObj(f) ? { m: Math.round(num(f.m, 0, 2, 1)), kp: num(f.kp, 1e-12, 1e6, 1e-3), th: num(f.th, 0, 1e7, 0) } : null;
      const q = s.run;
      if (isObj(q)) {
        const pts = lim(q.pts, 150).filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [num(p[0], 0, 1e4, 0), num(p[1], -1, 5, 0)]);
        run = {
          smp: oneOf(q.smp, ["cv", "x"], "cv"), oh: num(q.oh, 0.01, 0.2, 0.05), T: num(q.T, 0, 60, 25), c0: num(q.c0, 1e-7, 1e-3, 1.5e-5), m: Math.round(num(q.m, 0, 2, 1)),
          k: num(q.k, 1e-12, 10, 0.01), t: num(q.t, 0, 1e4, 0), ns: Math.round(num(q.ns, 0, 1e4, pts.length)), done: !!q.done, pts, off: num(q.off, 0, 0.1, 0),
        };
        if (!run.pts.length) run.pts.push([0, +(EPS * run.c0 + run.off).toFixed(4)]);
      } else run = null;
      mvC.clear(); cuv.g.position.set(...CUV); setChart(); dirty = true; render();
    },
    dispose() {},
  };
  return I;
};

/* ======================= temp — Na₂S₂O₃ + 2HCl → S↓: «алга болох загалмай», Аррениус, Больцманы тархалт ======================= */
M.temp = (X) => {
  const P = X.p, EA = 54000, SCR = 1.5e-3, K20 = SCR / (55 * 0.15), TAUF = 9, NS = LOW() ? 90 : 220, TROOM = 22, VS = 50, VH = 5;
  const kT = (T) => K20 * Math.exp(-EA / RG * (1 / (T + K0) - 1 / 293.15));
  // Максвелл–Больцман (E, кЖ/моль): f(E) = 2√(E/π)·(RT)^(−3/2)·e^(−E/RT); E > Eₐ хэсэг F = e^(−x)·[erfcx(√x) + 2√(x/π)], x = Eₐ/RT
  const fMB = (E, Tc) => { const kt = RG * (Tc + K0) / 1000; return 2 * Math.sqrt(Math.max(0, E) / Math.PI) * kt ** -1.5 * Math.exp(-E / kt); };
  const erfcx = (z) => {
    if (z > 2.5) { const q = 1 / (z * z); return (1 - q / 2 + 0.75 * q * q - 1.875 * q * q * q) / (z * Math.sqrt(Math.PI)); }
    const t = 1 / (1 + 0.3275911 * z); return t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  };
  const fAbove = (Tc) => { const x = EA / (RG * (Tc + K0)); return Math.exp(-x) * (erfcx(Math.sqrt(x)) + 2 * Math.sqrt(x / Math.PI)); };
  // runs[i] = [дундаж T, c, хэмжсэн t, бодит t, мэдрэгч(1), эхлэх ΔT, HCl урьдчилан тэнцвэржсэн(1)]
  let sd = 1, Tb = 20, Tf = 20, run = null, runs = [], bzDone = false, top = false, mT = 20, heat = 0, monN = -1;
  const g10 = gate(10), g4 = gate(4);

  /* ---- 3D ---- */
  const bx = -1.5, bz = 0.3, BW = 2.8, BH = 1.3, BD = 2.3;
  const tank = X.add(X.box(BW, BH, BD, X.glass()), bx, 0, bz); tank.renderOrder = 2; X.tag(tank, "Усан банн (термостат, халаагчтай)");
  X.add(X.box(BW - 0.06, BH * 0.72, BD - 0.06, X.mat("#8fd3f4", { op: 0.22 })), bx, 0.03, bz);
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const cc = cv.getContext("2d");
  cc.fillStyle = "#ffffff"; cc.fillRect(0, 0, 256, 256); cc.strokeStyle = "#0f172a"; cc.lineWidth = 30; cc.lineCap = "round";
  cc.beginPath(); cc.moveTo(52, 52); cc.lineTo(204, 204); cc.moveTo(204, 52); cc.lineTo(52, 204); cc.stroke();
  const ctex = new T.CanvasTexture(cv); ctex.encoding = T.sRGBEncoding;
  const cross = new T.Mesh(new T.PlaneGeometry(1.15, 1.15), new T.MeshStandardMaterial({ map: ctex, roughness: 0.9 }));
  cross.rotation.x = -Math.PI / 2; X.add(cross, bx, 0.012, bz); X.tag(cross, "Цагаан цаасан дээрх хар загалмай (колбоны доор)");
  const fl = X.vessel("flask", { r: 0.62, h: 1.5, color: "#eef6ff", op: 0.22, level: 0.32 }); X.add(fl.g, bx, 0.02, bz); X.tag(fl.g, "Конус колба — 50 мл Na₂S₂O₃");
  const mistM = own(X, "#f3ecd0", { op: 0 }), mist = new T.Mesh(new T.CircleGeometry(0.55, 36), mistM);
  mist.rotation.x = -Math.PI / 2; mist.renderOrder = 1; X.add(mist, bx, 0.075, bz);
  const mist2 = new T.Mesh(new T.CircleGeometry(0.4, 36), mistM); mist2.rotation.x = -Math.PI / 2; mist2.renderOrder = 1; X.add(mist2, bx, 0.36, bz);
  const spk = imesh(X, new T.SphereGeometry(1, 6, 5), X.mat("#facc15", { r: 0.8 }), NS);
  const SP = new Float32Array(NS * 4);
  const htM = own(X, "#3f1d1d", { e: "#ff3b1f", ei: 0 }), hrod = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1.0, 12), htM);
  X.add(hrod, bx + 1.1, 0.55, bz - 0.85); X.tag(hrod, "Халаагч");
  const ths = X.device({ w: 1.5, h: 1.1, d: 1.0, color: "#e2e8f0", label: "Термостат", labelY: 0.2, screen: { w: 1.2, h: 0.46, y: 0.72, px: 256 }, knobs: [[0.5, 0.25]] });
  X.add(ths.g, bx - 2.6, 0, bz - 0.7, 0.25); X.tag(ths.g, "Термостат — банны тохируулсан ба бодит температур");
  const probe = X.add(X.cyl(0.022, 0.022, 1.5, "#cbd5e1", { m: 0.7, r: 0.3 }), bx + 0.06, 0.12, bz);
  const thm = X.device({ w: 1.2, h: 0.8, d: 0.8, color: "#f1f5f9", label: "Термометр", labelY: 0.14, screen: { w: 0.95, h: 0.36, y: 0.52, px: 256 } });
  X.add(thm.g, bx + 2.3, 0, bz + 0.6, -0.3); X.tag(thm.g, "Тоон термометр — колбон доторх уусмалын температур"); X.tag(probe, "Термометрийн мэдрэгч (уусмалд)");
  X.wire([bx + 0.06, 1.62, bz], [bx + 2.1, 0.6, bz + 0.5], "#334155", { sag: 0.3, r: 0.02 });
  const lsens = X.add(X.box(0.3, 0.12, 0.3, "#1f2937"), bx, BH + 0.9, bz); X.tag(lsens, "Гэрэл мэдрэгч (дээрээс) — загалмайн тод байдал");
  const lsM = own(X, "#22c55e", { e: "#22c55e", ei: 0.6 }), led = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), lsM); X.add(led, bx + 0.12, BH + 1.04, bz + 0.12);
  X.add(X.cyl(0.03, 0.03, BH + 0.9, "#9ca3af", { m: 0.7 }), bx - 0.9, 0, bz - 0.9);
  X.add(X.box(0.95, 0.06, 0.06, "#9ca3af", { m: 0.7 }), bx - 0.45, BH + 0.92, bz - 0.45, Math.PI / 4);
  const sw = watch(X, 2.6, 1.9, -0.3);
  bottle(X, "Na₂S₂O₃", "#0369a1", -5.6, -2.4, { tag: "Натрийн тиосульфат 0.05–0.20 М" });
  bottle(X, "HCl 2 М", "#b45309", -4.7, -2.5, { tag: "Давсны хүчил 2 М (5 мл)" });
  const cyl = X.vessel("cyl", { r: 0.2, h: 1.9, color: "#fde68a", op: 0.5, level: 0.25 }); X.add(cyl.g, 0.9, 0, -1.6); X.tag(cyl.g, "Хэмжих цилиндр 10 мл — HCl");
  const mon = X.monitor({ w: 4.0, h: 2.5 }); X.add(mon.g, 4.5, 0, -1.4, -0.42); X.tag(mon.g, "Компьютер — Максвелл–Больцманы энергийн тархалт");
  const lbV = X.label("", [bx, 2.6, bz], { cls: "big" });
  const spawn = () => {
    const r = rng(sd ^ 0x2545F491);
    for (let i = 0; i < NS; i++) {
      const y = 0.08 + 0.38 * r(), rr = (0.5 - 0.25 * (y - 0.08) / 0.4) * Math.sqrt(r()), a = TAU * r();
      SP[i * 4] = bx + Math.cos(a) * rr; SP[i * 4 + 1] = y; SP[i * 4 + 2] = bz + Math.sin(a) * rr; SP[i * 4 + 3] = 0.008 + 0.012 * r();
    }
  };

  /* ---- загвар ---- */
  const tau = () => (run ? run.S / SCR : 0), vis = () => Math.exp(-3 * tau());
  function start() {
    if (run && !run.done) { X.note("Урвал явж байна — загалмай алга болохыг хүлээнэ үү", true); return; }
    const pre = !!P.pre, T0 = Tf;
    // өрөөний температурт байсан 5 мл HCl-ийг нэмэхэд холимог хөрнө/дулаарна (дулаан багтаамж ижил гэж)
    if (!pre) Tf = (VS * Tf + VH * TROOM) / (VS + VH);
    const e = 1 + 0.025 * rng((sd + 977 * (runs.length + 1)) >>> 0).g();
    run = { c: +P.c, t: 0, S: 0, tTrue: -1, T0d: T0 - +P.T, Tsum: 0, auto: !!P.auto, pre, e: clamp(e, 0.9, 1.1), done: false };
    X.step(1); X.sync();
    if (Math.abs(T0 - +P.T) > 1) X.note(`Анхаар: уусмал ${nf(T0, 1)} °C — банны ${P.T} °C-д хараахан хүрээгүй`, true);
    else if (!pre && Math.abs(T0 - TROOM) > 3) X.note(`Өрөөний (${TROOM} °C) HCl нэмэхэд холимог ${nf(T0, 1)} → ${nf(Tf, 1)} °C болов — дундаж T-г бүртгэнэ`, true);
  }
  function stop(user) {
    const r = run; if (!r || r.done) { X.note("Урвал эхлээгүй байна — эхлээд HCl нэмнэ", true); return; }
    r.done = true;
    if (user && r.tTrue < 0) { X.note(`Загалмай одоо ч ${nf(vis() * 100, 0)} % харагдаж байна — эрт зогсоолоо, хэмжилт тооцогдсонгүй`, true); X.sync(); return; }
    if (r.tTrue < 0) { X.note("15 минутад загалмай алга болсонгүй — температур/концентрацийг нэмнэ үү", true); X.sync(); return; }
    const tm = r.t, Tm = r.Tsum / Math.max(1e-6, r.t);
    runs.push([r4(Tm, 4), r.c, r4(tm, 4), r4(r.tTrue, 4), r.auto ? 1 : 0, r4(r.T0d, 3), r.pre ? 1 : 0]); if (runs.length > 40) runs.shift();
    X.row([runs.length, r4(Tm, 3), r.c, r4(tm, 4), r4(1 / tm, 3), r4(1000 / (Tm + K0), 4), r4(Math.log(1 / tm), 4), r.auto ? "мэдрэгч" : "нүдээр", r4(tm - r.tTrue, 2),
      r.pre ? "банны T" : `${TROOM} °C`]);
    X.step(2); X.step(3); if (temps().length >= 5) X.step(4); setChart(); X.sync(); monN = -1;
    X.note(`${nf(Tm, 1)} °C: t = ${nf(tm, 1)} с${r.auto ? "" : ` (загалмай бодитоор ${nf(r.tTrue, 1)} с-д алга болсон)`}`);
  }
  const sameC = () => runs.filter((q) => Math.abs(q[1] - +P.c) < 1e-6);
  const temps = (list = sameC()) => { const b = []; for (const q of list) if (!b.some((v) => Math.abs(v - q[0]) < 3)) b.push(q[0]); return b; };
  // Аррениусын тохируулга (ижил концентрац 3+ бол түүгээр, үгүй бол бүгдээр): Eₐ ± U (95 %, ≈ 2·sₐ)
  const arrFit = () => {
    const L0 = sameC().length >= 3 ? sameC() : runs, f = fitU(L0.map((q) => [1 / (q[0] + K0), Math.log(1 / q[2])]));
    return f ? { L0, f, Ea: -f.a * RG / 1000, U: 2 * f.sa * RG / 1000 } : { L0, f: null, Ea: NaN, U: NaN };
  };
  function setChart() {
    const arr = P.gr === "arr", L0 = sameC(), sr = [{ n: `[S₂O₃²⁻] = ${P.c} М`, c: "#0369a1" }];
    X.chartCfg(arr ? { x: "1000/T, К⁻¹", y: "ln(1/t)", type: "scatter", fit: true, series: sr } : { x: "T, °C", y: "1/t, с⁻¹", type: "scatter", fit: false, series: sr });
    X.plotSet(0, L0.map((q) => (arr ? [r4(1000 / (q[0] + K0), 5), r4(Math.log(1 / q[2]), 5)] : [q[0], r4(1 / q[2], 4)])));
  }
  function boltz() {
    const F1 = fAbove(Tf), F2 = fAbove(Tf + 10);
    X.note(`E > Eₐ (${EA / 1000} кЖ/моль) бөөмсийн хувь: ${nf(Tf, 0)} °C — ${sci(F1)}, ${nf(Tf + 10, 0)} °C — ${sci(F2)} → ${nf(F2 / F1, 2)} дахин`);
    bzDone = true; X.step(5); X.sync();
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, h1 = H * 0.8, w2 = W / 2, T1 = Tf, T2 = Tf + 10, A = [], B = [], LA = [], LB = [];
    for (let i = 0; i <= 60; i++) { const E = 15 * i / 60; A.push([E, fMB(E, T1)]); B.push([E, fMB(E, T2)]); }
    for (let i = 0; i <= 60; i++) { const E = 0.2 + 79.8 * i / 60; LA.push([E, Math.log10(fMB(E, T1))]); LB.push([E, Math.log10(fMB(E, T2))]); }
    const yMax = Math.max(...A.map((p) => p[1]), ...B.map((p) => p[1])) * 1.1;
    mg(c, 0, 0, w2, h1, { x0: 0, x1: 15, y0: 0, y1: yMax, xl: "E, кЖ/моль", yl: "f(E)", ttl: "Энергийн тархалт (шугаман)", ser: [{ pts: A, c: "#60a5fa" }, { pts: B, c: "#f87171" }] });
    mg(c, w2, 0, w2, h1, { x0: 0, x1: 80, y0: -14, y1: 0, xl: "E, кЖ/моль", yl: "lg f(E)", ttl: "lg f(E) — сүүл хэсэг",
      ser: [{ pts: LA, c: "#60a5fa" }, { pts: LB, c: "#f87171" }], hl: [{ x: EA / 1000, c: "#fbbf24" }] });
    const F1 = fAbove(T1), F2 = fAbove(T2), af = arrFit(), y1 = h1 + (H - h1) * 0.32, y2 = h1 + (H - h1) * 0.72;
    c.fillStyle = "#0f172a"; c.fillRect(0, h1, W, H - h1); c.textBaseline = "middle"; c.textAlign = "left"; c.font = F(26, 800);
    c.fillStyle = "#60a5fa"; c.fillText(`${nf(T1, 1)} °C: E > Eₐ = ${sci(F1)}`, 24, y1);
    c.fillStyle = "#f87171"; c.fillText(`${nf(T2, 1)} °C: E > Eₐ = ${sci(F2)}`, 24, y2);
    c.textAlign = "right"; c.fillStyle = "#fbbf24"; c.fillText(`Eₐ(загвар) = ${EA / 1000} кЖ/моль · ×${nf(F2 / F1, 2)}`, W - 24, y1);
    c.fillStyle = "#86efac"; c.fillText(af.f ? `Таны Eₐ = ${nf(af.Ea, 1)} ± ${nf(af.U, 1)} кЖ/моль (${af.L0.length} цэг)` : "Таны Eₐ: 3+ хэмжилт хэрэгтэй", W - 24, y2);
    mon.refresh();
  }
  function render() {
    const V = vis(), ta = tau();
    paint(mistM, "#f3ecd0", clamp(1 - V, 0, 0.97)); fl.setColor(mix("#eef6ff", "#f1e7b8", 1 - V), 0.22 + 0.7 * (1 - V));
    const nv = Math.round(NS * clamp(ta * 0.8, 0, 1));
    for (let i = 0; i < NS; i++) { if (i < nv) put(spk, i, SP[i * 4], SP[i * 4 + 1], SP[i * 4 + 2], SP[i * 4 + 3]); else hide(spk, i); }
    upd(spk);
    ths.scr.set([`${nf(Tb, 1)} °C`, `тохир. ${P.T} °C`]); thm.scr.set([`${nf(Tf, 1)} °C`]);
    sw.scr.set([`${nf(run ? run.t : 0, 1)} с`, run ? (run.done ? "зогссон" : "явж байна") : "бэлэн"]);
    lbV.set(`Загалмай ${nf(V * 100, 0)} %`); paint(lsM, P.auto ? (V < 0.05 ? "#ef4444" : "#22c55e") : "#64748b"); lsM.emissive.copy(lsM.color);
    htM.emissiveIntensity = heat * 2.2;
  }

  const I = {
    title: "Температурын нөлөө: Na₂S₂O₃ + HCl («алга болох загалмай»), Аррениус ба Больцман",
    goal: "Натрийн тиосульфат ба давсны хүчлийн урвалд үүсэх коллоид хүхэр колбоны доорх <b>загалмайг бүрхэх хугацааг</b> янз бүрийн температурт хэмжиж, хурд ∝ 1/t-ийн температураас " +
      "хамаарлыг байгуулах; <b>ln(1/t)–1/T</b> Аррениусын шулуунаас идэвхжлийн энерги Eₐ (тодорхойгүй байдалтай нь), <b>температурын коэффициент γ</b>-г олох; Максвелл–Больцманы " +
      "энергийн тархалтаар <b>Eₐ-аас давах бөөмсийн хувь</b> 10 °C-т хэд дахин өсөхийг хэмжилттэй тулгах.",
    kit: ["Конус колба 100 мл, цагаан цаасан дээр хар загалмай", "Na₂S₂O₃ 0.05–0.20 М, 50 мл", "HCl 2 М, 5 мл (хэмжих цилиндр 10 мл)", "Шилэн усан банн, халаагч, термостат",
      "Тоон термометр (уусмалд)", "Секундомер", "Гэрэл мэдрэгч (сонголтоор)", "Компьютер — энергийн тархалтын загвар"],
    theory: "<p><b>Na₂S₂O₃ + 2HCl → 2NaCl + S↓ + SO₂ + H₂O.</b> Коллоид хүхэр уусмалыг булингартуулж загалмайг бүрхэнэ. Тодорхой хэмжээний хүхэр (ижил булингаршил) үүсэх хугацаа t нь " +
      "хурдтай урвуу пропорциональ: <b>v ∝ 1/t</b>, тиосульфатаар 1-р эрэмбэтэй.</p>" +
      "<p><b>Аррениус:</b> k = A·e<sup>−Eₐ/RT</sup> → ln(1/t) = const − Eₐ/(R·T); ln(1/t)–1/T шулууны налалт = −Eₐ/R (R = 8.314 Ж/(моль·К)). Налалтын стандарт алдаа sₐ-аас " +
      "U(Eₐ) ≈ 2·sₐ·R (95 %). <b>Вант-Гоффын дүрэм:</b> γ = k(T+10)/k(T) ≈ 2–4.</p>" +
      "<p><b>Температурын хяналт:</b> HCl-ийг өрөөний температураас шууд нэмбэл 50 мл уусмал 55 мл болж холимгийн T = (50·T + 5·T<sub>өрөө</sub>)/55 болж өөрчлөгдөнө (60 °C-т ≈ 3.5 К " +
      "хөрнө). Тиймээс HCl-тэй хоолойг мөн банн дотор урьдчилан тэнцвэржүүлж, уусмалын дундаж температурыг бүртгэнэ.</p>" +
      "<p><b>Максвелл–Больцман:</b> f(E) = 2√(E/π)·(RT)<sup>−3/2</sup>·e<sup>−E/RT</sup>. Eₐ-аас их энергитэй хэсэг F = e<sup>−x</sup>[erfcx(√x) + 2√(x/π)], x = Eₐ/RT — маш бага " +
      "(≈10⁻⁹) боловч 10 °C-т ≈ 2 дахин өсдөг нь хурдны өсөлтийг тайлбарлана; дундаж энерги (≈ 1.5RT) ердөө 3 %-иар л өснө. Загварын Eₐ = 54 кЖ/моль, хүхрийн босго, 2.5 %-ийн " +
      "туршилтын хэлбэлзэл, өрөөний 22 °C — <i>сургалтын утга</i> (хэвлэлд Eₐ ≈ 40–80 кЖ/моль).</p>",
    safety: "Урвалд SO₂ хий ялгардаг (амьсгалын замыг цочроодог) — <b>татах шүүгээнд</b> эсвэл сайн агааржуулалттай өрөөнд ажиллана; 60 °C-ээс дээш халаахгүй. HCl-тэй хамгаалах шил, " +
      "бээлийтэй ажиллана. Колбыг хурдан угааж хүхрийн хаягдлыг хаягдлын саванд хийнэ. Халуун усан банныг хавчаар/бээлийгээр барина.",
    steps: ["Усан банныг зорилтот температурт тааруулж, колбон доторх уусмал (ба HCl) тэнцвэржихийг хүлээнэ (|ΔT| < 1 °C)", "HCl нэмж секундомерыг зэрэг эхлүүлнэ",
      "Колбыг дээрээс харж загалмай алга болмогц зогсооно (эсвэл гэрэл мэдрэгч)", "Хугацаа ба дундаж температурыг бүртгэнэ",
      "5+ өөр температурт давтаж ln(1/t)–1/T графикаас Eₐ ± U-г олно", "Больцманы тархалтаар 10 °C-т Eₐ-аас давсан бөөмсийн хувийн өсөлтийг хурдны өсөлттэй тулгана"],
    params: [
      { k: "T", n: "Усан банны температур", u: "°C", min: 10, max: 60, step: 1, v: 20 },
      { k: "c", n: "[Na₂S₂O₃]", u: "М", min: 0.05, max: 0.2, step: 0.01, v: 0.15 },
      { k: "pre", n: "HCl-ийг банн дотор урьдчилан тэнцвэржүүлэх", bool: true, v: false },
      { k: "auto", n: "Гэрэл мэдрэгчээр автомат зогсоох", bool: true, v: true },
      { k: "gr", n: "График", opts: [["rt", "1/t – T"], ["arr", "ln(1/t) – 1000/T (Аррениус)"]], v: "rt" },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [[1, "×1 (бодит)"], [2, "×2"], [5, "×5"], [10, "×10"]], v: 5 },
    ],
    actions: [
      { k: "go", n: "HCl нэмэх — цаг эхлүүлэх", icon: "play", pri: true }, { k: "stop", n: "Загалмай алга болсон — зогсоох", icon: "stop" },
      { k: "eye", n: "Дээрээс харах", icon: "eye" }, { k: "bz", n: "Больцманаар харьцуулах", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" },
    ],
    chart: { x: "T, °C", y: "1/t, с⁻¹", type: "scatter", series: [{ n: "" }] },
    cols: ["№", "T, °C", "[S₂O₃²⁻], М", "t, с", "1/t, с⁻¹", "1000/T, К⁻¹", "ln(1/t)", "Арга", "Хоцрол, с", "HCl"],
    view: { pos: [0.7, 5.9, 12.8], target: [0.5, 1.0, -0.4] },
    reset() {
      sd = newSeed(); spawn(); Tb = Tf = mT = 20; run = null; runs = []; bzDone = false; top = false; monN = -1;
      X.result(null); X.step(0); setChart(); render(); drawMon();
    },
    onParam(k) {
      if (k === "gr" || k === "c") { setChart(); monN = -1; }
      if ((k === "c" || k === "auto" || k === "pre") && run && !run.done) X.note("Шинэ утга дараагийн хэмжилтэд хэрэглэгдэнэ");
    },
    onAction(k) {
      if (k === "go") start();
      else if (k === "stop") stop(true);
      else if (k === "eye") {
        top = !top; if (top) X.view([bx, 5.6, bz + 0.9], [bx, 0.15, bz]); else X.view(I.view.pos, I.view.target);
        X.act("eye", { n: top ? "Ердийн харагдац" : "Дээрээс харах" });
      }
      else if (k === "bz") boltz();
      else if (k === "chk") I.grade();
    },
    grade() {
      const af = arrFit(), L0 = af.L0, tl = temps(L0), rngT = tl.length ? Math.max(...tl) - Math.min(...tl) : 0, f = af.f, Ea = af.Ea;
      const eaOk = Math.abs(Ea / (EA / 1000) - 1) <= 0.15;
      let pair = null;
      for (const a of L0) for (const b of L0) { const d = b[0] - a[0]; if (Math.abs(d - 10) <= 2 && (!pair || Math.abs(d - 10) < Math.abs(pair[2] - 10))) pair = [a, b, d]; }
      const gm = pair ? pair[0][2] / pair[1][2] : NaN, gth = pair ? Math.exp(EA / RG * (1 / (pair[0][0] + K0) - 1 / (pair[1][0] + K0))) : NaN;
      const gOk = !!pair && Math.abs(gm / gth - 1) <= 0.2;
      const eqN = runs.filter((q) => Math.abs(q[5]) < 1 && q[6] === 1).length, errs = runs.map((q) => Math.abs(q[2] - q[3]) / q[3]), me = mean(errs);
      // аргын харьцуулалт: нүдээр зогсооход хариу үйлдлийн хоцрол (хэмжсэн − бодит t) ба гэрэл мэдрэгч
      const dl = (m) => runs.filter((q) => q[4] === m).map((q) => q[2] - q[3]), dE = dl(0), dS = dl(1);
      const tail = dE.length && dS.length
        ? `Аргын харьцуулалт: нүдээр дундаж хоцрол ${nf(mean(dE), 2)} с (${dE.length} хэмжилт), гэрэл мэдрэгчээр ${nf(mean(dS), 2)} с (${dS.length}) — ` +
          "богино t-тэй (өндөр T) хэмжилтэд хоцролын харьцангуй алдаа их тул Аррениусын налалтад нөлөөлнө."
        : "Аргын харьцуулалт: нэг хэмжилтийг нүдээр, нэгийг гэрэл мэдрэгчээр хийвэл хариу үйлдлийн хоцролыг тооцно.";
      verdict(X, "Температурын нөлөөний дүгнэлт", [
        [20, tl.length >= 5 ? true : tl.length / 5, `Ижил концентрацид ${tl.length} өөр температур (≥ 5): ${tl.map((v) => nf(v, 0)).join(", ") || "—"} °C`],
        [10, rngT >= 30, `Температурын муж ${nf(rngT, 0)} К (≥ 30 К)`],
        [10, runs.length > 0 && eqN / runs.length >= 0.8, `Дулааны тэнцвэрт эхлүүлсэн (|ΔT| &lt; 1 °C, HCl урьдчилан тэнцвэржсэн): ${eqN}/${runs.length}`],
        [25, f ? eaOk : false,
          f ? `Аррениус: налалт = ${nf(f.a / 1000, 3)}·10³ К (R² = ${nf(f.r2, 4)}) → <b>Eₐ = ${nf(Ea, 1)} ± ${nf(af.U, 1)} кЖ/моль</b> ` +
            `(загвар ${EA / 1000}, зөрүү ${nf(Math.abs(Ea / (EA / 1000) - 1) * 100, 1)} %)` : "Аррениусын шулуунд 3+ хэмжилт хэрэгтэй"],
        [15, gOk, pair ? `γ = t(${nf(pair[0][0], 0)} °C)/t(${nf(pair[1][0], 0)} °C) = <b>${nf(gm, 2)}</b> (Eₐ-аар ${nf(gth, 2)}; Вант-Гофф 2–4)`
          : "10 °C-ийн зөрүүтэй хоёр хэмжилт алга — γ тооцоогүй"],
        [10, runs.length > 0 && me <= 0.08, runs.length ? `Хугацааны хэмжилтийн дундаж алдаа ${nf(me * 100, 1)} % (≤ 8 %)` : "Хэмжилт алга"],
        [10, bzDone, `Больцман: 25 °C → 35 °C-т E > Eₐ хэсэг ×${nf(fAbove(35) / fAbove(25), 2)}, дундаж энерги ×${nf(308.15 / 298.15, 3)} — ` +
          "хурдны өсөлтийг идэвхтэй мөргөлдөөн тайлбарлана"],
      ], tail);
      X.step(5);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const h = dt * (+P.spd || 1), d0 = +P.T - Tb;
      Tb += clamp(d0, -1.0 * h, 1.5 * h); heat = d0 > 0.2 ? 1 : Tb > 21 ? 0.25 : 0; Tf += (Tb - Tf) * (1 - Math.exp(-h / TAUF));
      if (Math.abs(Tf - +P.T) < 1 && (!run || run.done)) X.step(0);
      if (run && !run.done) {
        const n = Math.ceil(h / 0.05), d = h / n;
        for (let i = 0; i < n && !run.done; i++) {
          run.S += kT(Tf) * run.e * run.c * d; run.t += d; run.Tsum += Tf * d;
          if (run.tTrue < 0 && run.S >= SCR) { run.tTrue = run.t; if (run.auto) stop(false); }
          if (!run.done && run.t > 900) stop(false);
        }
      }
      if (g10(dt)) render();
      if (g4(dt) && (Math.abs(Tf - mT) > 0.05 || monN !== runs.length)) { mT = Tf; monN = runs.length; drawMon(); }
    },
    read: () => {
      const af = arrFit();
      // таны Eₐ-аар γ = k(T+10)/k(T) (уусмалын одоогийн T-д)
      const gU = af.f ? Math.exp(af.Ea * 1000 / RG * (1 / (Tf + K0) - 1 / (Tf + 10 + K0))) : NaN;
      return [
        ["Банн", nf(Tb, 1), "°C"], ["Уусмал", nf(Tf, 1), "°C"], ["t", nf(run ? run.t : 0, 1), "с"], ["Загалмай харагдана", nf(vis() * 100, 0), "%"],
        ["Сүүлийн 1/t", runs.length ? sci(1 / runs[runs.length - 1][2], 3) : "—", "с⁻¹"], ["Eₐ (таны)", af.f ? `${nf(af.Ea, 1)} ± ${nf(af.U, 1)}` : "—", "кЖ/моль"],
        ["γ (таны Eₐ-аар)", Number.isFinite(gU) ? nf(gU, 2) : "—"], ["E > Eₐ (T+10)/T", nf(fAbove(Tf + 10) / fAbove(Tf), 2), "дахин"],
      ];
    },
    busy: () => !!run && !run.done,
    snap: () => ({
      sd, Tb: r4(Tb, 6), Tf: r4(Tf, 6), bz: bzDone, runs,
      run: run && { c: run.c, t: run.t, S: run.S, tT: run.tTrue, d: run.T0d, Ts: run.Tsum, a: run.auto, p: run.pre, e: run.e, done: run.done },
    }),
    load(s) {
      if (!isObj(s)) return;
      sd = num(s.sd, 1, 4294967295, 1) >>> 0; spawn(); Tb = num(s.Tb, 0, 100, 20); Tf = num(s.Tf, 0, 100, 20); bzDone = s.bz === true;
      runs = lim(s.runs, 40).filter((q) => Array.isArray(q) && q.length >= 6)
        .map((q) => [num(q[0], 0, 100, 20), num(q[1], 0.01, 1, 0.15), num(q[2], 0.1, 1e4, 60), num(q[3], 0.1, 1e4, 60), q[4] ? 1 : 0, num(q[5], -100, 100, 0), q[6] ? 1 : 0]);
      const q = s.run;
      run = isObj(q) ? {
        c: num(q.c, 0.01, 1, 0.15), t: num(q.t, 0, 1e4, 0), S: num(q.S, 0, 1, 0), tTrue: num(q.tT, -1, 1e4, -1), T0d: num(q.d, -100, 100, 0), Tsum: num(q.Ts, 0, 1e7, 0),
        auto: !!q.a, pre: !!q.p, e: num(q.e, 0.8, 1.2, 1), done: !!q.done,
      } : null;
      setChart(); render(); mT = Tf; monN = runs.length; drawMon();
    },
    dispose() { ctex.dispose(); },
  };
  return I;
};

/* ======================= conc — иодын цаг (S₂O₈²⁻ + 2I⁻): анхны хурдны арга, эрэмбэ, мөргөлдөөний загвар ======================= */
M.conc = (X) => {
  const P = X.p, K25 = 0.010, EA = 52000, CKI = 0.2, CPS = 0.1, CTH = 0.01, VTH = 5, VST = 1, VT = 50, DX = (CTH * VTH / VT) / 2;
  const nomI = (v) => CKI * v / VT, nomS = (v) => CPS * v / VT;
  // ионы хүч I = ½Σcz²: KI → c, (NH₄)₂S₂O₈ → 3c, Na₂S₂O₃ → 3c; KCl ба (NH₄)₂SO₄-аар хамгийн их найрлагынх (20 + 20 мл) болгож тогтмол барина
  const ionOf = (a, b) => nomI(a) + 3 * nomS(b) + 3 * CTH * VTH / VT, IMAX = ionOf(20, 20);
  // давсны анхдагч нөлөө (Бренстед–Бьеррум, Дебай–Хюккель): lg k = lg k(IMAX) + 2·0.509·z₁z₂·[g(I) − g(IMAX)], z₁z₂ = (−1)(−2) = 2
  const gI = (I) => Math.sqrt(I) / (1 + Math.sqrt(I)), salt = (I) => 10 ** (2 * 0.509 * 2 * (gI(I) - gI(IMAX)));
  const kT = (T) => K25 * Math.exp(-EA / RG * (1 / (T + K0) - 1 / 298.15));
  const low = LOW(), NI = low ? 32 : 60, NP = low ? 32 : 60, BW = 2.4, BH = 1.4, BD = 1.4, PX = 3.5, PY = 0.42, PZ = 0.2, DC = 0.17;
  const pI = new Float32Array(NI * 3), vI = new Float32Array(NI * 3), cI = new Float32Array(NI), fI = new Float32Array(NI);
  const pP = new Float32Array(NP * 3), vP = new Float32Array(NP * 3), cP = new Float32Array(NP), fP = new Float32Array(NP);
  // runs[i] = [V(KI), V(S₂O₈²⁻), T, хэмжсэн t, онолын t, ионы хүч тогтмол(1)]
  let sd = 1, R = rng(1), run = null, runs = [], obs = [], zEv = 0, zT = 0, Z = 0, keyNow = "", keyT = 0, dirty = true;
  const g10 = gate(10);
  const vSalt = (a, b, ion) => (ion ? 40 - a - b : 0), vW = (a, b, ion = !!P.ion) => VT - a - b - VTH - VST - vSalt(a, b, ion);
  const v0Of = (q) => DX / q[3], kOf = (q) => v0Of(q) / (nomI(q[0]) * nomS(q[1]));
  const nIof = () => Math.max(2, Math.round(NI * clamp(nomI(+P.vKI) / 0.08, 0, 1))), nPof = () => Math.max(2, Math.round(NP * clamp(nomS(+P.vPS) / 0.04, 0, 1)));

  /* ---- 3D ---- */
  const hx = -1.5, hz = 0.6;
  const hp = X.hotplate(); X.add(hp.g, hx, 0, hz); X.tag(hp.g, "Соронзон хутгагч");
  X.add(X.cyl(0.9, 0.9, 0.012, "#ffffff", { r: 0.9 }), hx, hp.topY, hz);
  const bk = X.vessel("beaker", { r: 0.6, h: 1.2, color: "#f8fafc", op: 0.25, level: 0 }); X.add(bk.g, hx, hp.topY + 0.012, hz); X.tag(bk.g, "Аяга 100 мл — урвалын хольц (50 мл)");
  const bar = X.add(X.box(0.34, 0.05, 0.08, "#f8fafc"), hx, hp.topY + 0.07, hz);
  const cyK = X.vessel("cyl", { r: 0.2, h: 1.9, color: "#f1f5f9", op: 0.45, level: 0.4 }); X.add(cyK.g, -4.3, 0, 1.6); X.tag(cyK.g, "Хэмжих цилиндр 25 мл — KI 0.200 М");
  const cyP = X.vessel("cyl", { r: 0.2, h: 1.9, color: "#fff7ed", op: 0.45, level: 0.4 });
  X.add(cyP.g, -3.6, 0, 2.0); X.tag(cyP.g, "Хэмжих цилиндр 25 мл — (NH₄)₂S₂O₈ 0.100 М");
  X.add(X.text("KI", { w: 0.36, size: 56, bg: "#fffbeb" }), -4.3, 0.35, 1.86); X.add(X.text("S₂O₈²⁻", { w: 0.62, size: 56, bg: "#fffbeb" }), -3.6, 0.35, 2.26);
  [["KI", "#7c3aed", "Калийн иодид 0.200 М"], ["(NH₄)₂S₂O₈", "#c2410c", "Аммонийн персульфат 0.100 М"], ["Na₂S₂O₃", "#0369a1", "Натрийн тиосульфат 0.0100 М (5.00 мл)"],
    ["Цардуул", "#a16207", "Цардуулын уусмал 1 % (1 мл)"], ["H₂O", "#e0f2fe", "Нэрмэл ус"], ["KCl", "#64748b", "KCl 0.200 М — ионы хүчийг тэнцүүлэх (KI-ийн оронд)"],
    ["(NH₄)₂SO₄", "#57534e", "(NH₄)₂SO₄ 0.100 М — ионы хүчийг тэнцүүлэх (персульфатын оронд)"]]
    .forEach(([l, c, t], i) => bottle(X, l, c, -5.7 + i * 0.95, -2.5 + (i % 2) * 0.15, { tag: t, amber: l !== "H₂O" }));
  const sw = watch(X, 0.5, 1.7, -0.2);
  const box = X.add(X.box(BW, BH, BD, X.glass()), PX, PY, PZ); box.renderOrder = 2;
  X.tag(box, "Мөргөлдөөний загвар: I⁻ (ягаан) ба S₂O₈²⁻ (улбар шар) — тод анивчилт = мөргөлдөөн");
  X.add(X.rbox(BW + 0.3, PY, BD + 0.3, 0.06, "#334155", { r: 0.5 }), PX, 0, PZ);
  const imI = imesh(X, new T.SphereGeometry(1, 12, 9), X.mat("#a855f7", { r: 0.35 }), NI), imP = imesh(X, new T.SphereGeometry(1, 12, 9), X.mat("#f59e0b", { r: 0.35 }), NP);
  const lbT = X.label("", [hx, 2.3, hz], { cls: "big" }), lbZ = X.label("", [PX, PY + BH + 0.45, PZ]);
  const rdir = (v, i) => { const a = TAU * R(), b = Math.acos(2 * R() - 1); v[i * 3] = Math.sin(b) * Math.cos(a); v[i * 3 + 1] = Math.cos(b); v[i * 3 + 2] = Math.sin(b) * Math.sin(a); };
  function seedParts() {
    R = rng(sd ^ 0x68E31DA4);
    const init = (p, v, n) => {
      for (let i = 0; i < n; i++) { p[i * 3] = (R() - 0.5) * (BW - 0.2); p[i * 3 + 1] = (R() - 0.5) * (BH - 0.2); p[i * 3 + 2] = (R() - 0.5) * (BD - 0.2); rdir(v, i); }
    };
    init(pI, vI, NI); init(pP, vP, NP); cI.fill(0); cP.fill(0); fI.fill(0); fP.fill(0);
  }
  function moveParts(p, v, n, d, sp, c, f) {
    for (let i = 0; i < n; i++) {
      if (R() < 1.5 * d) rdir(v, i);
      for (let k = 0; k < 3; k++) {
        const hw = [BW, BH, BD][k] / 2 - 0.09; let x = p[i * 3 + k] + v[i * 3 + k] * sp * d;
        if (x > hw) { x = 2 * hw - x; v[i * 3 + k] *= -1; } else if (x < -hw) { x = -2 * hw - x; v[i * 3 + k] *= -1; }
        p[i * 3 + k] = x;
      }
      c[i] = Math.max(0, c[i] - d); f[i] = Math.max(0, f[i] - d);
    }
  }
  function collide(nI, nP) {
    let ev = 0;
    for (let i = 0; i < nI; i++) {
      if (cI[i] > 0) continue; const x = pI[i * 3], y = pI[i * 3 + 1], z = pI[i * 3 + 2];
      for (let j = 0; j < nP; j++) {
        if (cP[j] > 0) continue; const dx = pP[j * 3] - x, dy = pP[j * 3 + 1] - y, dz = pP[j * 3 + 2] - z;
        if (dx * dx + dy * dy + dz * dz < DC * DC) { ev++; cI[i] = cP[j] = 0.25; fI[i] = fP[j] = 0.18; break; }
      }
    }
    return ev;
  }

  /* ---- загвар ---- */
  function start() {
    if (run && !run.done) { X.note("Урвал явж байна — цэнхэр өнгө гарахыг хүлээнэ үү", true); return; }
    const a = +P.vKI, b = +P.vPS, ion = !!P.ion; if (vW(a, b, ion) < 0) { X.note("Нийт эзлэхүүн 50 мл-ээс хэтэрлээ", true); return; }
    const r = rng((sd + 6151 * (runs.length + 1)) >>> 0), e = () => 1 + 0.004 * r.g(), Tc = +P.T, Iion = ion ? IMAX : ionOf(a, b);
    const cIa = nomI(a) * e(), cSa = nomS(b) * e(), cTa = CTH * VTH / VT * e(), k = kT(Tc) * salt(Iion) * (1 + 0.015 * r.g());
    const tc = -Math.log(1 - (cTa / 2) / cSa) / (k * cIa), tm = tc + clamp(0.25 + 0.12 * r.g(), 0.05, 0.6);
    run = { a, b, T: Tc, ion, tc: r4(tc, 6), tm: r4(tm, 6), t: 0, done: false };
    X.step(0); X.step(1); dirty = true; X.sync();
  }
  function record() {
    const r = run; r.done = true; const q = [r.a, r.b, r.T, r.tm, r.tc, r.ion ? 1 : 0]; runs.push(q); if (runs.length > 40) runs.shift();
    X.row([runs.length, r.a, r.b, vSalt(r.a, r.b, r.ion), vW(r.a, r.b, r.ion), r4(nomI(r.a), 3), r4(nomS(r.b), 3), r4(r.ion ? IMAX : ionOf(r.a, r.b), 3), r.T, r4(r.tm, 4),
      r4(v0Of(q), 3), r4(kOf(q), 3)]);
    X.step(2); if (serI().length >= 3 && serS().length >= 3) X.step(3); setChart(); X.sync();
    X.note(`Цэнхэр өнгө ${nf(r.tm, 1)} с-д гарлаа → v₀ = ${sci(v0Of(q))} М/с`);
  }
  // бүлэглэлт: тогтмол үлдсэн хувьсагчаар (key), өөрчлөгдсөнөөр (vary) — хамгийн олон өөр утгатай бүлэг
  const grp = (key, vary) => {
    const m = new Map();
    for (const q of runs) { const g = key(q); if (!m.has(g)) m.set(g, new Map()); m.get(g).set(vary(q), q); }
    let b = []; for (const v of m.values()) if (v.size > b.length) b = [...v.values()];
    return b;
  };
  const serI = () => grp((q) => q[1] + "|" + q[2] + "|" + q[5], (q) => q[0]), serS = () => grp((q) => q[0] + "|" + q[2] + "|" + q[5], (q) => q[1]);
  const ptsI = () => serI().map((q) => [r4(Math.log10(nomI(q[0])), 5), r4(Math.log10(v0Of(q)), 5)]);
  const ptsS = () => serS().map((q) => [r4(Math.log10(nomS(q[1])), 5), r4(Math.log10(v0Of(q)), 5)]);
  function setChart() {
    const s = P.gr === "S";
    X.chartCfg({ x: s ? "lg [S₂O₈²⁻]₀" : "lg [I⁻]₀", y: "lg v₀", type: "scatter", fit: true, series: [{ n: s ? "[I⁻] тогтмол" : "[S₂O₈²⁻] тогтмол", c: s ? "#ea580c" : "#7c3aed" }] });
    X.plotSet(0, s ? ptsS() : ptsI());
  }
  function orders() {
    const a = ptsI(), b = ptsS(), fa = a.length >= 3 ? X.linfit(a) : null, fb = b.length >= 3 ? X.linfit(b) : null;
    if (!fa && !fb) { X.note("Нэг урвалжийг тогтмол барьж нөгөөг 3+ утгаар өөрчлөх хэрэгтэй", true); return; }
    X.note(`lg v₀–lg c налалт: I⁻ — ${fa ? nf(fa.a, 2) : "—"}, S₂O₈²⁻ — ${fb ? nf(fb.a, 2) : "—"} → v = k[I⁻]^m[S₂O₈²⁻]^n`); X.step(3); X.step(4);
  }
  // найрлагын төлөвлөгөө (50 мл): урвалж бүрийн эзлэхүүн ба холимог дахь концентрац — зөвхөн тоон утга
  let planKey = "";
  function planUI() {
    const a = +P.vKI, b = +P.vPS, ion = !!P.ion, key = a + "|" + b + "|" + ion; if (key === planKey) return; planKey = key;
    const vs = vSalt(a, b, ion), rows = [
      ["KI 0.200 М", a, `[I⁻] = ${nf(nomI(a), 3)} М`], ["KCl 0.200 М", ion ? 20 - a : 0, ion ? "I тэнцүүлэх" : "—"],
      ["(NH₄)₂S₂O₈ 0.100 М", b, `[S₂O₈²⁻] = ${nf(nomS(b), 3)} М`], ["(NH₄)₂SO₄ 0.100 М", ion ? 20 - b : 0, ion ? "I тэнцүүлэх" : "—"],
      ["Na₂S₂O₃ 0.0100 М", VTH, `${sci(CTH * VTH / VT)} М`], ["Цардуул 1 %", VST, "заагч"], ["H₂O", vW(a, b, ion), "—"],
    ];
    const td = "padding:2px 6px;border-bottom:1px solid #e2e8f0", tr = rows.map((r) => `<tr><td style="${td}">${r[0]}</td><td style="${td};text-align:right">${nf(r[1], 0)}</td>` +
      `<td style="${td}">${r[2]}</td></tr>`).join("");
    X.ui(`<div style="font-weight:800;margin-bottom:4px">Найрлагын төлөвлөгөө (нийт ${VT} мл)</div>` +
      `<table style="border-collapse:collapse;font-size:13px;width:100%"><tr><th style="text-align:left">Урвалж</th><th>мл</th><th style="text-align:left">Холимогт</th></tr>${tr}</table>` +
      `<div style="font-size:13px;margin-top:4px">Ионы хүч I = ${nf(ion ? IMAX : ionOf(a, b), 3)} М${ion ? " (тогтмол)" : " — найрлагаас хамаарна"}; давс ${nf(vs, 0)} мл</div>`);
  }
  function render() {
    const r = run, nI = nIof(), nP = nPof();
    let blue = 0; if (r) blue = clamp((r.t - r.tc) / 0.4, 0, 1);
    bk.setLevel(r ? 0.52 : 0); bk.setColor(mix("#f8fafc", "#1e1b4b", blue), 0.25 + 0.7 * blue);
    const pour = r && !r.done; cyK.setLevel(pour ? 0 : +P.vKI / 25 * 0.95); cyP.setLevel(pour ? 0 : +P.vPS / 25 * 0.95);
    sw.scr.set([`${nf(r ? Math.min(r.t, r.done ? r.tm : r.t) : 0, 1)} с`, r ? (r.done ? "цэнхэр!" : "хүлээж байна") : "бэлэн"]);
    lbT.set(r ? (r.done ? `t = ${nf(r.tm, 1)} с` : `${nf(r.t, 1)} с`) : "Иодын цаг");
    lbZ.set(`Мөргөлдөөн ${nf(Z, 1)} /с · I⁻ ${nI} · S₂O₈²⁻ ${nP}`);
  }

  const I = {
    title: "Концентрацийн нөлөө: иодын цаг ба анхны хурдны арга",
    goal: "Персульфат–иодидын <b>иодын цагийн</b> урвалд урвалж бүрийн концентрацийг тус тусад нь өөрчилж (нөгөөг нь тогтмол барьж) цэнхэр өнгө гарах хугацаагаар <b>анхны хурд v₀</b>-г " +
      "тооцох; <b>lg v₀–lg c</b> графикуудын налалтаас I⁻ ба S₂O₈²⁻-ийн эрэмбийг, <b>хурдны тэгшитгэл</b> ба хурдны тогтмол k-г тодорхойлох; ионы хүчийг тогтмол барихын ач " +
      "холбогдлыг шалгах; <b>мөргөлдөөний онолын</b> бөөмсийн загвараар мөргөлдөөний давтамж концентрацуудын үржвэрт пропорциональ болохыг харах.",
    kit: ["KI 0.200 М", "(NH₄)₂S₂O₈ 0.100 М", "Na₂S₂O₃ 0.0100 М — 5.00 мл (пипетк)", "Цардуулын уусмал 1 % — 1 мл", "KCl 0.200 М ба (NH₄)₂SO₄ 0.100 М (ионы хүч тэнцүүлэх)",
      "Хэмжих цилиндр 25 мл ×2, нэрмэл ус (нийт 50 мл)", "Аяга 100 мл, соронзон хутгагч, цагаан суурь", "Секундомер, усан банн (15–35 °C)"],
    theory: "<p><b>Удаан шат:</b> S₂O₈²⁻ + 2I⁻ → 2SO₄²⁻ + I₂. <b>Хурдан шат:</b> I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻ — тиосульфат дуустал I₂ хуримтлагдахгүй, дуусмагц I₂ + цардуул → <b>хар " +
      "хөх</b>. Тэр мөч (t) хүртэл зарцуулагдсан Δ[S₂O₈²⁻] = [S₂O₃²⁻]₀/2 = 5.0·10⁻⁴ М тул <b>v₀ ≈ Δ[S₂O₈²⁻]/t</b>; I⁻ нөхөн сэргэдэг тул тогтмол.</p>" +
      "<p><b>Хурдны тэгшитгэл:</b> v = k[I⁻]<sup>m</sup>[S₂O₈²⁻]<sup>n</sup>. Нэгийг тогтмол барихад lg v₀ = const + m·lg[I⁻] — налалт = эрэмбэ. Хоёр дахин ихэсгэхэд хурд 2<sup>m</sup> дахин өснө.</p>" +
      "<p><b>Ионы хүч:</b> хоёр анион (z = −1 ба −2) хоорондын урвалын k нь ионы хүчнээс хамаардаг (давсны анхдагч нөлөө: lg k = lg k₀ + 2·0.509·z₁z₂·√I/(1 + √I)). Урвалжийн " +
      "эзлэхүүнийг багасгахад I мөн буурч k буурдаг тул эрэмбэ 1-ээс их гарна. Тиймээс KI-ийн дутууг KCl-ээр, персульфатын дутууг (NH₄)₂SO₄-аар нөхөж бүх туршилтад " +
      "I ≈ 0.203 М-ийг тогтмол барина.</p>" +
      "<p><b>Мөргөлдөөний онол:</b> I⁻ ба S₂O₈²⁻-ийн мөргөлдөөний давтамж Z ∝ [I⁻]·[S₂O₈²⁻]·√T; зөвхөн Eₐ-аас их энергитэй, зөв чиглэлтэй мөргөлдөөн (маш бага хэсэг) урвалд орно. " +
      "Загварт бөөмсийн тоо концентрацитай пропорциональ. k(25 °C, I = 0.203 М) = 0.010 л/(моль·с), Eₐ = 52 кЖ/моль, пипеткийн ±0.4 %, хариу үйлдлийн хоцрол, давсны нөлөөний " +
      "Дебай–Хюккелийн ойролцоолол — <i>сургалтын утга</i>.</p>",
    safety: "Персульфат хүчтэй исэлдүүлэгч — арьсанд хүргэхгүй, шатамхай бодисоос хол хадгална; хамгаалах шил, бээлий өмсөнө. Иод, иодидын уусмал арьс, хувцас будна. Пипеткийг амаар " +
      "сорохгүй — резин лийр ашиглана. Хаягдлыг тусгай саванд цуглуулна.",
    steps: ["Урвалжуудын эзлэхүүнийг сонгож (нийт 50 мл, ионы хүчийг KCl/(NH₄)₂SO₄-аар тэнцүүлж) цилиндрт хэмжинэ", "Аяганд холиод секундомерыг зэрэг эхлүүлнэ",
      "Цэнхэр өнгө гармагц хугацааг бүртгэнэ", "[S₂O₈²⁻]-г тогтмол барьж [I⁻]-г 3+ утгаар, дараа нь эсрэгээр нь давтана",
      "lg v₀–lg c-ийн налалтаас эрэмбүүд, хурдны тэгшитгэл ба k-г тодорхойлно", "Мөргөлдөөний загварт найрлагыг өөрчилж Z ∝ [I⁻][S₂O₈²⁻] эсэхийг шалгаад дүгнэнэ"],
    params: [
      { k: "vKI", n: "V(KI 0.200 М)", u: "мл", min: 5, max: 20, step: 1, v: 10 },
      { k: "vPS", n: "V((NH₄)₂S₂O₈ 0.100 М)", u: "мл", min: 5, max: 20, step: 1, v: 10 },
      { k: "T", n: "Температур", u: "°C", min: 15, max: 35, step: 1, v: 25 },
      { k: "ion", n: "Ионы хүчийг KCl/(NH₄)₂SO₄-аар тогтмол барих", bool: true, v: true },
      { k: "gr", n: "График", opts: [["I", "lg v₀ – lg [I⁻]"], ["S", "lg v₀ – lg [S₂O₈²⁻]"]], v: "I" },
      { k: "m", n: "Таны дүгнэлт: I⁻-ийн эрэмбэ m", opts: [["?", "— сонгоогүй —"], ["0", "0"], ["1", "1"], ["2", "2"]], v: "?" },
      { k: "n", n: "Таны дүгнэлт: S₂O₈²⁻-ийн эрэмбэ n", opts: [["?", "— сонгоогүй —"], ["0", "0"], ["1", "1"], ["2", "2"]], v: "?" },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [[1, "×1 (бодит)"], [2, "×2"], [5, "×5"], [10, "×10"]], v: 5 },
    ],
    actions: [{ k: "go", n: "Холих — секундомер эхлүүлэх", icon: "play", pri: true }, { k: "ord", n: "Эрэмбийг lg–lg налалтаар", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "lg [I⁻]₀", y: "lg v₀", type: "scatter", fit: true, series: [{ n: "" }] },
    cols: ["№", "V(KI), мл", "V(S₂O₈²⁻), мл", "V(давс), мл", "V(H₂O), мл", "[I⁻]₀, М", "[S₂O₈²⁻]₀, М", "I, М", "T, °C", "t, с", "v₀, М/с", "k, М⁻¹·с⁻¹"],
    view: { pos: [0.1, 5.5, 12.2], target: [-0.1, 1.1, -0.2] },
    reset() {
      sd = newSeed(); seedParts(); run = null; runs = []; obs = []; zEv = zT = Z = 0; keyNow = ""; keyT = 0; planKey = "";
      X.result(null); setChart(); planUI(); render();
    },
    onParam(k) {
      if (k === "gr") { setChart(); return; }
      if ((k === "vKI" || k === "vPS") && vW(+P.vKI, +P.vPS) < 0) X.note("Нийт эзлэхүүн 50 мл-ээс хэтэрнэ", true);
      if (k === "ion" && !P.ion) X.note("Ионы хүч найрлагаас хамаарч өөрчлөгдөнө — k тогтмол бус болно", true);
      if (["vKI", "vPS", "T", "ion"].includes(k) && run && !run.done) X.note("Шинэ утга дараагийн туршилтад хэрэглэгдэнэ");
      if (k === "vKI" || k === "vPS" || k === "ion") planUI();
    },
    onAction(k) { if (k === "go") start(); else if (k === "ord") orders(); else if (k === "chk") I.grade(); },
    grade() {
      const a = ptsI(), b = ptsS(), fa = a.length >= 3 ? X.linfit(a) : null, fb = b.length >= 3 ? X.linfit(b) : null;
      const ks = runs.map(kOf), km = mean(ks), Tm = runs.length ? mean(runs.map((q) => q[2])) : 25, kr = kT(Tm), sameT = runs.every((q) => q[2] === (runs[0] || q)[2]);
      const zs = obs.filter((o) => o[3] >= 6).map((o) => o[2] / o[3] / (o[0] * o[1])), zOk = zs.length >= 2 && rsd(zs) <= 0.25;
      const used = [...serI(), ...serS()], ionOk = used.length >= 3 && used.every((q) => q[5] === 1), ionN = runs.filter((q) => q[5] !== 1).length;
      // давтагдах чанар: ижил найрлага, T, ионы хүчтэй давтсан туршилтуудын t-ийн RSD
      const rep = new Map(); for (const q of runs) { const k = q.slice(0, 3).join("|") + "|" + q[5]; rep.set(k, [...(rep.get(k) || []), q[3]]); }
      const reps = [...rep.values()].filter((v) => v.length >= 2), rr = reps.map((v) => rsd(v));
      const tail = (reps.length ? `Давтагдах чанар: ${reps.length} найрлагыг давтсан, t-ийн RSD ${rr.map((v) => nf(v * 100, 1)).join(", ")} %. `
        : "Давтагдах чанар: нэг найрлагыг 2+ удаа давтаж t-ийн хэлбэлзлийг үнэлнэ. ") +
        "v₀ = Δ[S₂O₈²⁻]/t нь хугацааны туршид [S₂O₈²⁻] бага зэрэг буурдгаас жинхэнэ анхны хурдаас ≤ 2.5 %-иар бага гардаг (систем алдаа).";
      verdict(X, "Анхны хурдны аргын дүгнэлт", [
        [15, a.length >= 3 ? true : a.length / 3, `Цуврал 1 — [S₂O₈²⁻] тогтмол, [I⁻] ${a.length} утга (≥ 3)`],
        [15, b.length >= 3 ? true : b.length / 3, `Цуврал 2 — [I⁻] тогтмол, [S₂O₈²⁻] ${b.length} утга (≥ 3)`],
        [15, !!fa && !!fb && Math.abs(fa.a - 1) <= 0.15 && Math.abs(fb.a - 1) <= 0.15,
          `Налалт: m = ${fa ? nf(fa.a, 2) : "—"}, n = ${fb ? nf(fb.a, 2) : "—"} (R² ${fa ? nf(fa.r2, 3) : "—"} / ${fb ? nf(fb.r2, 3) : "—"})`],
        [20, P.m === "1" && P.n === "1", `Таны хурдны тэгшитгэл: v = k[I⁻]<sup>${P.m === "?" ? "?" : P.m}</sup>[S₂O₈²⁻]<sup>${P.n === "?" ? "?" : P.n}</sup> ` +
          "(зөв: v = k[I⁻][S₂O₈²⁻], нийт 2-р эрэмбэ)"],
        [15, runs.length >= 3 && sameT && Math.abs(km / kr - 1) <= 0.1 && rsd(ks) <= 0.1,
          runs.length ? `k = ${sci(km)} М⁻¹·с⁻¹ (RSD ${nf(rsd(ks) * 100, 1)} %${sameT ? "" : ", өөр температурууд холилдсон"}); загвар ${sci(kr)} (${nf(Tm, 0)} °C)` : "k тооцоогүй"],
        [10, ionOk, ionOk ? `Ионы хүч бүх цувралд тогтмол (I = ${nf(IMAX, 3)} М)`
          : `Ионы хүч тогтмол бус туршилт ${ionN}/${runs.length} — давсны нөлөөгөөр k хувьсаж эрэмбэ хэтэрхий их гарна`],
        [10, zOk, zs.length >= 2 ? `Мөргөлдөөний загвар: Z/(N<sub>I</sub>·N<sub>S</sub>) = ${zs.map((v) => nf(v * 1000, 2)).join(", ")} ·10⁻³ с⁻¹ — ` +
          (zOk ? "тогтмол → Z ∝ [I⁻][S₂O₈²⁻]" : "хэт ялгаатай") : "Мөргөлдөөний загварт 2+ найрлагыг ≥ 6 с ажиглаагүй"],
      ], tail);
      X.step(5);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); bar.rotation.y += dt * 14;
      const h = dt * (+P.spd || 1);
      if (run && !run.done) { run.t += h; if (run.t >= run.tm) { run.t = run.tm; record(); } }
      else if (run && run.t < run.tc + 0.4) run.t = Math.min(run.tc + 0.4, run.t + h);
      // мөргөлдөөний загвар (бодит хугацаагаар, хурдасгалгүй)
      const nI = nIof(), nP = nPof(), sp = 0.9 * Math.sqrt((+P.T + K0) / 298.15), key = nI + "x" + nP, n = Math.ceil(dt / 0.02), d = dt / Math.max(1, n);
      if (key !== keyNow) { keyNow = key; keyT = 0; zEv = 0; zT = 0; }
      for (let s = 0; s < n; s++) {
        moveParts(pI, vI, nI, d, sp, cI, fI); moveParts(pP, vP, nP, d, sp, cP, fP);
        const ev = collide(nI, nP); zEv += ev; keyT += d;
        const o = obs.find((q) => q[0] === nI && q[1] === nP);
        if (keyT > 1) { if (o) { o[2] += ev; o[3] += d; } else { obs.push([nI, nP, ev, d]); if (obs.length > 12) obs.shift(); } }
      }
      zT += dt; if (zT >= 2) { Z = Z ? Z * 0.5 + 0.5 * zEv / zT : zEv / zT; zEv = 0; zT = 0; }
      // бөөмс: мөргөлдсөн мөчид (f > 0) түр томорч анивчина
      const show = (im, p, f, n, nMax, r0, g) => {
        for (let i = 0; i < nMax; i++) {
          if (i < n) put(im, i, PX + p[i * 3], PY + BH / 2 + p[i * 3 + 1], PZ + p[i * 3 + 2], r0 * (1 + g * f[i] / 0.18)); else hide(im, i);
        }
        upd(im);
      };
      show(imI, pI, fI, nI, NI, 0.055, 0.9); show(imP, pP, fP, nP, NP, 0.085, 0.7);
      if (g10(dt) || dirty) { dirty = false; render(); }
    },
    read: () => {
      const r = run, q = runs[runs.length - 1];
      return [["t", nf(r ? (r.done ? r.tm : r.t) : 0, 1), "с"], ["[I⁻]₀", nf(nomI(+P.vKI), 3), "М"], ["[S₂O₈²⁻]₀", nf(nomS(+P.vPS), 3), "М"],
        ["V(давс) / V(H₂O)", `${nf(vSalt(+P.vKI, +P.vPS, !!P.ion), 0)} / ${nf(vW(+P.vKI, +P.vPS), 0)}`, "мл"], ["Ионы хүч I", nf(P.ion ? IMAX : ionOf(+P.vKI, +P.vPS), 3), "М"],
        ["Сүүлийн v₀", q ? sci(v0Of(q)) : "—", "М/с"], ["Сүүлийн k", q ? sci(kOf(q)) : "—", "М⁻¹·с⁻¹"], ["Мөргөлдөөн Z", nf(Z, 1), "1/с"]];
    },
    busy: () => !!run && !run.done,
    snap: () => ({ sd, runs, obs, Z: r4(Z, 5), run: run && { a: run.a, b: run.b, T: run.T, ion: run.ion, tc: run.tc, tm: run.tm, t: r4(run.t, 6), done: run.done } }),
    load(s) {
      if (!isObj(s)) return; sd = num(s.sd, 1, 4294967295, 1) >>> 0; seedParts(); Z = num(s.Z, 0, 1e4, 0);
      runs = lim(s.runs, 40).filter((q) => Array.isArray(q) && q.length >= 5)
        .map((q) => [Math.round(num(q[0], 5, 20, 10)), Math.round(num(q[1], 5, 20, 10)), num(q[2], 0, 60, 25), num(q[3], 0.1, 1e4, 60), num(q[4], 0.1, 1e4, 60), q[5] === 0 ? 0 : 1]);
      obs = lim(s.obs, 12).filter((o) => Array.isArray(o) && o.length >= 4)
        .map((o) => [Math.round(num(o[0], 1, 200, 2)), Math.round(num(o[1], 1, 200, 2)), num(o[2], 0, 1e7, 0), num(o[3], 0, 1e6, 0)]);
      const q = s.run;
      run = isObj(q) ? {
        a: Math.round(num(q.a, 5, 20, 10)), b: Math.round(num(q.b, 5, 20, 10)), T: num(q.T, 0, 60, 25), ion: q.ion !== false, tc: num(q.tc, 0.1, 1e4, 60), tm: num(q.tm, 0.1, 1e4, 60),
        t: num(q.t, 0, 1e4, 0), done: !!q.done,
      } : null;
      planKey = ""; setChart(); planUI(); render();
    },
    dispose() {},
  };
  return I;
};

/* ======================= rev — урвуу урвал: бөөмсийн загвар, динамик тэнцвэр, шошголох ======================= */
M.rev = (X) => {
  const P = X.p, N = LOW() ? 160 : 340, BW = 4.4, BH = 2.3, BD = 2.4, BX = -1.5, BY = 0.3, BZ = 0, RAD = 0.065, DC = 0.15, NL = 24, VB = BW * BH * BD, SPV = 0.8;
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), typ = new Uint8Array(N), lab = new Uint8Array(N), cool = new Float32Array(N), LA = new Int32Array(N), LB = new Int32Array(N);
  const STN = { A: "зөвхөн урвалжаас", B: "зөвхөн бүтээгдэхүүнээс", mix: "холимгоос" };
  let sd = 1, R = rng(1), t = 0, paused = false, fwd = 0, rvs = 0, bins = [], vf = 0, vr = 0, hist = [], eqOn = false, eqT = -1, Ks = 0, Kn = 0, labConv = 0, labEq = false, res = [], binT = 0;
  let kch = false, kobs = NaN, labT0 = -1, labBest = 0, early = [], eT = 0; // early — эхний 60 с-ийн N(B), 0.25 с тутам (ойртох хурдад)
  let _unused = 0; // labBest — тэнцвэрт шошголоод тоолсон хамгийн их хувирал (дахин эхлүүлэхэд хадгална); labT0 — шошголсон мөч; kch — эхлүүлснээс хойш k→/k← өөрчилсөн; kobs — тэнцвэрт ойртох хурд (A ⇌ B)
  const g10 = gate(10);
  const asc = () => P.rx === "asc", pf = () => clamp(2.5 * +P.kf, 0, 1);
  const counts = () => { let a = 0, b = 0, c = 0; for (let i = 0; i < N; i++) { if (typ[i] === 0) a++; else if (typ[i] === 1) b++; else if (typ[i] === 2) c++; } return [a, b, c]; };
  const Kof = (c) => (asc() ? (c[0] && c[1] ? c[2] * VB / (c[0] * c[1]) : NaN) : c[0] ? c[1] / c[0] : NaN);
  const Kth = () => (asc() ? NaN : +P.kf / +P.kr);

  /* ---- 3D ---- */
  const box = X.add(X.box(BW, BH, BD, X.glass()), BX, BY, BZ); box.renderOrder = 2; X.tag(box, "Урвалын сав (бөөмсийн загвар) — A хөх, B улаан, C нил ягаан; алтан бүрхүүл = шошготой");
  X.add(X.rbox(BW + 0.3, BY, BD + 0.3, 0.06, "#334155", { r: 0.5 }), BX, 0, BZ);
  const im = imesh(X, new T.SphereGeometry(1, 12, 9), new T.MeshStandardMaterial({ roughness: 0.35 }), N, null, "#3b82f6");
  const halo = imesh(X, new T.SphereGeometry(1, 12, 9), X.mat("#facc15", { op: 0.4, e: "#facc15", ei: 0.6 }), NL);
  const CC = ["#3b82f6", "#ef4444", "#7c3aed"].map((h) => X.col(h));
  const gx = BX + BW / 2 + 0.9, bars = ["#3b82f6", "#ef4444", "#7c3aed"].map((c, i) => { const b = X.add(X.box(0.32, 1, 0.32, c, { r: 0.4 }), gx + i * 0.45, 0.02, 0.6); b.scale.y = 0.01; return b; });
  X.add(X.box(1.5, 0.02, 0.6, "#e2e8f0"), gx + 0.45, 0, 0.6); X.tag(bars[0], "Бөөмийн тооны багана: A, B, C");
  ["A", "B", "C"].forEach((l, i) => X.add(X.text(l, { w: 0.26, size: 60, color: "#0f172a" }), gx + i * 0.45, 0.16, 0.95));
  const ctr = X.device({ w: 2.2, h: 1.3, d: 1.0, color: "#e2e8f0", label: "Тоологч", labelY: 0.16, screen: { w: 1.9, h: 0.8, y: 0.78, px: 360 } });
  X.add(ctr.g, 3.9, 0, -0.6, -0.3); X.tag(ctr.g, "Урвалын үзэгдлийн тоологч: шулуун ба урвуу урвалын хурд");
  const lbE = X.label("", [BX, BY + BH + 0.5, BZ], { cls: "big" });
  function rdir(i) { const a = TAU * R(), b = Math.acos(2 * R() - 1); vel[i * 3] = Math.sin(b) * Math.cos(a); vel[i * 3 + 1] = Math.cos(b); vel[i * 3 + 2] = Math.sin(b) * Math.sin(a); }
  function place(i) { pos[i * 3] = (R() - 0.5) * (BW - 0.2); pos[i * 3 + 1] = (R() - 0.5) * (BH - 0.2); pos[i * 3 + 2] = (R() - 0.5) * (BD - 0.2); rdir(i); }
  function fill(st) {
    for (let i = 0; i < N; i++) {
      if (!asc()) typ[i] = st === "A" ? 0 : st === "B" ? 1 : i % 2;
      else { const h = N / 2, q = N / 4; typ[i] = st === "A" ? (i < h ? 0 : 1) : st === "B" ? (i < h ? 2 : 3) : i < q ? 2 : i < 2 * q ? 3 : i < 3 * q ? 0 : 1; }
      place(i);
    }
  }
  function init() {
    R = rng(sd); t = 0; fwd = rvs = 0; bins = []; vf = vr = 0; hist = []; eqOn = false; eqT = -1; Ks = Kn = 0; labConv = 0; lab.fill(0); labEq = false; binT = 0; cool.fill(0);
    kch = false; kobs = NaN; labT0 = -1; eT = 0;
    fill(P.st); early = [[0, counts()[1]]]; setChart(); X.plotClear(); pushHist(); X.step(0);
  }

  /* ---- загвар ---- */
  function step(d) {
    for (let i = 0; i < N; i++) {
      if (typ[i] === 3) continue; if (R() < 2 * d) rdir(i);
      const sp = (typ[i] === 2 ? 0.7 : 1) * SPV * d;
      for (let k = 0; k < 3; k++) { const hw = [BW, BH, BD][k] / 2 - RAD - 0.02; let x = pos[i * 3 + k] + vel[i * 3 + k] * sp; if (x > hw) { x = 2 * hw - x; vel[i * 3 + k] *= -1; } else if (x < -hw) { x = -2 * hw - x;
        vel[i * 3 + k] *= -1; } pos[i * 3 + k] = x; }
      if (cool[i] > 0) cool[i] = Math.max(0, cool[i] - d);
    }
    const kf = +P.kf, kr = +P.kr;
    if (!asc()) {
      for (let i = 0; i < N; i++) { if (typ[i] === 0 && R() < kf * d) { typ[i] = 1; fwd++; if (lab[i]) labConv++; } else if (typ[i] === 1 && R() < kr * d) { typ[i] = 0; rvs++; if (lab[i]) labConv++; } }
      return;
    }
    let na = 0, nb = 0; for (let i = 0; i < N; i++) { if (cool[i] > 0) continue; if (typ[i] === 0) LA[na++] = i; else if (typ[i] === 1) LB[nb++] = i; }
    const p = pf();
    for (let a = 0; a < na; a++) {
      const i = LA[a]; if (typ[i] !== 0 || cool[i] > 0) continue; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      for (let b = 0; b < nb; b++) {
        const j = LB[b]; if (typ[j] !== 1 || cool[j] > 0) continue; const dx = pos[j * 3] - x, dy = pos[j * 3 + 1] - y, dz = pos[j * 3 + 2] - z;
        if (dx * dx + dy * dy + dz * dz > DC * DC) continue;
        cool[i] = cool[j] = 0.3;
        if (R() < p) { typ[i] = 2; typ[j] = 3; for (let k = 0; k < 3; k++) { pos[i * 3 + k] += (pos[j * 3 + k] - pos[i * 3 + k]) / 2; vel[i * 3 + k] = (vel[i * 3 + k] + vel[j * 3 + k]) / 2; } fwd++;
          if (lab[i] || lab[j]) labConv++; lab[i] |= lab[j]; lab[j] = 0; }
        break;
      }
    }
    for (let i = 0; i < N; i++) {
      if (typ[i] !== 2 || R() >= kr * d) continue; let j = -1; for (let q = 0; q < N; q++) if (typ[q] === 3) { j = q; break; } if (j < 0) break;
      typ[i] = 0; typ[j] = 1; rdir(i); for (let k = 0; k < 3; k++) { const hw = [BW, BH, BD][k] / 2 - 0.1; pos[j * 3 + k] = clamp(pos[i * 3 + k] + vel[i * 3 + k] * 0.2, -hw, hw); vel[j * 3 + k] = -vel[i * 3 + k]; }
      cool[i] = cool[j] = 0.4; rvs++; if (lab[i]) labConv++;
    }
  }
  function pushHist() { const c = counts(); hist.push([r4(t, 5), c[0], c[1], c[2], r4(vf, 4), r4(vr, 4)]); if (hist.length > 160) hist.shift(); plotH(hist[hist.length - 1]); }
  // урвалын хэмжигдэхүүн Q (тоогоор): A ⇌ B — N(B)/N(A); A + B ⇌ C — N(C)·V/(N(A)·N(B))
  const Qof = (h) => (asc() ? (h[1] && h[2] ? h[3] * VB / (h[1] * h[2]) : NaN) : h[1] ? h[2] / h[1] : NaN);
  const Kref = () => (asc() ? (Kn ? Ks / Kn : NaN) : Kth());
  const plotH = (h) => {
    if (P.gr === "v") { X.plot(0, h[0], h[4]); X.plot(1, h[0], h[5]); return; }
    if (P.gr === "q") {
      const q = Qof(h), k = Kref();
      if (q > 0) X.plot(0, h[0], r4(Math.log10(q), 4)); if (k > 0) X.plot(1, h[0], r4(Math.log10(k), 4)); return;
    }
    X.plot(0, h[0], h[1]); X.plot(1, h[0], h[2]); if (asc()) X.plot(2, h[0], h[3]);
  };
  // тэнцвэрт ойртох хурд (A ⇌ B): N(B) − N(B)тэнц ∝ e^(−(k→ + k←)t) → ln|ΔN(B)|–t налалт = −k_obs (тэнцвэрт хүрэх мөчид)
  function relax() {
    if (asc() || kch || hist.length < 5 || early.length < 8 || early[0][0] > 0.5) return NaN;
    // N(B)тэнц — тэнцвэрт үеийн бүх цэгийн дундаж (≥ 4), эс бөгөөс сүүлийн 4
    const he = eqT >= 0 ? hist.filter((h) => h[0] >= eqT) : [], Neq = mean((he.length >= 4 ? he : hist.slice(-4)).map((h) => h[2]));
    // тэнцвэрийн хэлбэлзэл σ = √(N·p(1 − p)) — 3σ-аас бага зөрүүг шуугиан гэж тооцохгүй; эхний зөрүү 6σ-аас бага бол тооцохгүй
    const pB = clamp(Neq / N, 0.01, 0.99), sg = Math.sqrt(N * pB * (1 - pB)), d0 = Math.abs(early[0][1] - Neq); if (d0 < Math.max(0.1 * N, 6 * sg)) return NaN;
    const lim3 = Math.max(0.12 * d0, 3 * sg), pts = [];
    for (const e of early) { const d = Math.abs(e[1] - Neq); if (d <= lim3) break; pts.push([e[0], Math.log(d)]); }
    const f = pts.length >= 4 ? X.linfit(pts) : null; return f && f.a < 0 ? -f.a : NaN;
  }
  function bin() {
    bins.push([fwd, rvs]); fwd = rvs = 0; if (bins.length > 4) bins.shift();
    vf = mean(bins.map((b) => b[0])); vr = mean(bins.map((b) => b[1])); pushHist();
    const c = counts(), h4 = hist[Math.max(0, hist.length - 5)], dn = Math.abs((asc() ? c[2] - h4[3] : c[1] - h4[2]));
    // v→ ≈ v←: 4 с-ийн дундажийн пуассоны шуугиан sd = √((v→ + v←)/n)-ийг тооцно (удаан урвалд тэнцвэр «анивчихгүй»)
    const sd = Math.sqrt((vf + vr) / Math.max(1, bins.length)), avg = Math.max(2, (vf + vr) / 2);
    const eq = t > 6 && bins.length >= 4 && Math.abs(vf - vr) <= Math.max(0.2 * avg, 1.2 * sd) && dn <= Math.max(4, 0.06 * N);
    if (eq && !eqOn) {
      eqOn = true; if (eqT < 0) { eqT = t; kobs = relax(); } X.step(1); X.step(2);
      X.note(`Динамик тэнцвэр: v→ ≈ v← (${nf(vf, 1)} ≈ ${nf(vr, 1)} үзэгдэл/с), тоо тогтворжлоо`);
    }
    if (!eq && eqOn && Math.abs(vf - vr) > Math.max(0.45 * avg, 3.5 * sd)) { eqOn = false; Ks = Kn = 0; }
    if (eqOn) { const K = Kof(c); if (Number.isFinite(K)) { Ks += K; Kn++; } }
    if (labEq) labBest = Math.max(labBest, labConv);
  }
  function setChart() {
    if (P.gr === "v") X.chartCfg({ x: "t, с", y: "Хурд, үзэгдэл/с", type: "line", series: [{ n: "Шулуун v→", c: "#2563eb" }, { n: "Урвуу v←", c: "#dc2626" }] });
    else if (P.gr === "q") X.chartCfg({ x: "t, с", y: "lg Q, lg K", type: "line", series: [{ n: "lg Q (одоо)", c: "#0f766e" }, { n: asc() ? "lg K (дундаж)" : "lg K = lg(k→/k←)", c: "#f59e0b" }] });
    else X.chartCfg({ x: "t, с", y: "Бөөмийн тоо", type: "line", series: asc() ? [{ n: "A", c: "#3b82f6" }, { n: "B", c: "#ef4444" }, { n: "C", c: "#7c3aed" }] : [{ n: "A", c: "#3b82f6" }, { n: "B", c: "#ef4444" }] });
    hist.forEach(plotH);
  }
  function label() {
    const want = asc() ? 2 : 1, cand = []; for (let i = 0; i < N; i++) if (typ[i] === want) cand.push(i);
    if (cand.length < NL) for (let i = 0; i < N; i++) if (typ[i] !== 3 && !cand.includes(i)) cand.push(i);
    lab.fill(0); const r = rng((sd + 31 * Math.round(t)) >>> 0); for (let k = 0; k < Math.min(NL, cand.length); k++) { const j = k + Math.floor(r() * (cand.length - k)); [cand[k], cand[j]] = [cand[j], cand[k]];
      lab[cand[k]] = 1; }
    labConv = 0; labEq = eqOn; labT0 = t; X.step(3);
    X.note(`${Math.min(NL, cand.length)} бөөмийг шошголлоо (${asc() ? "C" : "B"})${eqOn ? " — тэнцвэрт байхад хувирал үргэлжилж байгааг ажигла" : " — тэнцвэрт хүрэхээс өмнө"}`);
  }
  function rec() {
    if (!eqOn || Kn < 5) { X.note("Тэнцвэрт хүрээгүй эсвэл дундажлах хугацаа хангалтгүй (≥ 5 с)", true); return; }
    const k2 = relax(); if (Number.isFinite(k2)) kobs = k2; // бүртгэх мөчид тэнцвэрийн урт өгөгдлөөр дахин тооцно
    const c = counts(), K = Ks / Kn, th = Kth();
    res.push([asc() ? 1 : 0, ["A", "B", "mix"].indexOf(P.st), +P.kf, +P.kr, r4(K, 4), r4(t, 4), Number.isFinite(kobs) ? r4(kobs, 4) : -1]); if (res.length > 20) res.shift();
    X.row([res.length, asc() ? "A + B ⇌ C" : "A ⇌ B", STN[P.st], +P.kf, +P.kr, r4(t, 3), c[0], c[1], asc() ? c[2] : "—", r4(K, 3), Number.isFinite(th) ? r4(th, 3) : "—",
      Number.isFinite(kobs) ? r4(kobs, 3) : "—", asc() ? "—" : r4(+P.kf + +P.kr, 3)]);
    X.step(4); X.sync();
  }
  // A ⇌ B тэнцвэрт B-ээс шошголсон бөөмийн хүлээгдэх хувирлын тоо (хоёр төлөвт Марковын гинж):
  // NL·[2k→k←/λ·τ + (1 − p_B)(k← − k→)(1 − e^(−λτ))/λ], λ = k→ + k←, p_B = k→/λ — удаан хугацаанд 2k→k←/λ хурдтай
  const labExp = () => {
    if (asc() || !labEq || labT0 < 0 || kch) return "";
    const kf = +P.kf, kr = +P.kr, lm = kf + kr, tau = Math.max(0, t - labT0);
    const e = NL * (2 * kf * kr / lm * tau + (1 - kf / lm) * (kr - kf) * (1 - Math.exp(-lm * tau)) / lm);
    return ` (онолоор ≈ ${nf(e, 0)}, ${nf(t - labT0, 0)} с-д)`;
  };
  function render() {
    const c = counts(), K = Kof(c);
    bars.forEach((b, i) => { b.scale.y = Math.max(0.01, 1.8 * c[i] / N); b.visible = i < 2 || asc(); });
    ctr.scr.set([`v→ ${nf(vf, 1)}   v← ${nf(vr, 1)}`, `K = ${Number.isFinite(K) ? r4(K, 3) : "—"}`, eqOn ? "тэнцвэр" : paused ? "зогссон" : "өөрчлөгдөж байна"]);
    lbE.set(eqOn ? `Тэнцвэр · K ≈ ${r4(Kn ? Ks / Kn : K, 3)}` : paused ? "Түр зогссон" : `t = ${nf(t, 0)} с`);
  }
  function draw() {
    let h = 0;
    for (let i = 0; i < N; i++) {
      if (typ[i] === 3) { hide(im, i); continue; }
      const x = BX + pos[i * 3], y = BY + BH / 2 + pos[i * 3 + 1], z = BZ + pos[i * 3 + 2], s = typ[i] === 2 ? RAD * 1.45 : RAD;
      put(im, i, x, y, z, s); im.setColorAt(i, CC[typ[i]]);
      if (lab[i] && h < NL) put(halo, h++, x, y, z, s * 1.9);
    }
    for (; h < NL; h++) hide(halo, h); upd(im); upd(halo);
  }

  const I = {
    title: "Урвуу урвал: бөөмсийн загвар ба динамик тэнцвэр",
    goal: "Шулуун ба урвуу урвал зэрэг явагдах бөөмсийн загвараар <b>концентраци (бөөмийн тоо) ба хоёр урвалын хурд</b> хугацаанаас хамаарч хэрхэн өөрчлөгдөж, <b>v→ = v←</b> болоход " +
      "тэнцвэр тогтохыг ажиглах; тэнцвэрийн тогтмол <b>K = k→/k←</b>-г хэмжиж <b>хоёр талаас</b> эхлэхэд ижил гарахыг шалгах; бөөмсийг <b>шошголж</b> тэнцвэрт байдалд урвал " +
      "зогсдоггүй (динамик) болохыг тоогоор батлах.",
    kit: ["Урвалын сав — 3D бөөмсийн загвар (" + N + " бөөм)", "A ⇌ B (изомержилт, 1-р эрэмбэ) эсвэл A + B ⇌ C (мөргөлдөөнөөр холбогдох)", "Үзэгдлийн тоологч (4 с-ийн дундаж)", "Шошго (изотопын тэмдэглэгээтэй адил)",
      "График: тоо–t, хурд–t"],
    theory: "<p><b>A ⇌ B:</b> v→ = k→[A], v← = k←[B]. Эхэндээ v→ их, [A] буурч [B] өсөхөд v→ буурч v← өснө; <b>v→ = v←</b> үед тоо өөрчлөгдөхөө больж <b>динамик тэнцвэр</b> тогтоно: K = " +
      "[B]/[A] = k→/k←, тэнцвэрт B-ийн хувь = k→/(k→ + k←). Тэнцвэрт ойртох нь экспоненциал: N(B) − N(B)<sub>тэнц</sub> ∝ e<sup>−(k→ + k←)t</sup> — " +
      "K-г харьцаа, ойртох хурдыг нийлбэр тодорхойлно.</p><p><b>Урвалын хэмжигдэхүүн Q</b> нь одоогийн тоонуудаар бодогдоно: Q &lt; K бол → чиглэл давамгайлж, Q &gt; K бол ← " +
      "чиглэл; тэнцвэрт Q = K (lg Q–t график).</p>" +
      "<p><b>A + B ⇌ C:</b> шулуун урвал зөвхөн A ба B мөргөлдөхөд (магадлал p = 2.5·k→) явагдах тул v→ ∝ [A][B], v← = k←[C]; K<sub>c</sub> = [C]/([A][B]) (энд бөөм/дм³-ээр). Аль талаас эхэлсэн ч ижил K-д хүрнэ.</p>" +
      "<p><b>Шошголох:</b> тэнцвэрт байхад зарим бөөмийг тэмдэглэхэд нийт тоо тогтмол хэвээр байхад шошготой бөөмс A ↔ B хооронд хувирсаар байдаг — урвал зогсоогүй, хоёр чиглэлд " +
      "ижил хурдтай явж байгаагийн нотолгоо (¹⁴C, ¹⁸O, D-ээр хийдэг туршилттай адил). Бөөмийн тоо цөөн тул хэлбэлзэл (≈ √N) ажиглагдана — K-г хугацаагаар дундажлана. Загварын бүх " +
      "хурдны тогтмол — <i>сургалтын утга</i>.</p>",
    safety: "Компьютер дээрх загвар — химийн аюулгүй ажиллагааны онцгой шаардлагагүй. Бодит изотопын шошготой туршилтад цацраг идэвхт (¹⁴C, ³H) бодисыг зөвхөн зөвшөөрөлтэй лабораторид, хамгаалалт, дозиметртэй ажиллана.",
    steps: ["Урвалын төрөл, эхлэх найрлага, k→, k←-г сонгоод таамгаа (тэнцвэрт B-ийн хувь) тавина", "Тоо ба хурдны графикаар v→ ба v← тэнцэхийг ажиглана", "Тэнцвэрт хүрснийг (тоо тогтвортой, v→ ≈ v←) тэмдэглэнэ",
      "Тэнцвэрт байхад бөөмс шошголж, тэдгээр хувирсаар байгааг тоолно", "K-г бүртгэж, нөгөө талаас эхлүүлж давтана", "Дүгнэлт: K = k→/k←, динамик тэнцвэр"],
    params: [
      { k: "rx", n: "Урвал", opts: [["iso", "A ⇌ B (изомержилт)"], ["asc", "A + B ⇌ C (мөргөлдөөнөөр)"]], v: "iso" },
      { k: "st", n: "Эхлэх найрлага", opts: [["A", "Зөвхөн урвалж (A / A + B)"], ["B", "Зөвхөн бүтээгдэхүүн (B / C)"], ["mix", "Холимог"]], v: "A" },
      { k: "kf", n: "k→ (шулуун)", u: "с⁻¹", min: 0.02, max: 0.4, step: 0.01, v: 0.2 },
      { k: "kr", n: "k← (урвуу)", u: "с⁻¹", min: 0.02, max: 0.4, step: 0.01, v: 0.1 },
      { k: "pB", n: "Таамаг: тэнцвэрт B-ийн хувь (A ⇌ B)", u: "%", min: 0, max: 100, step: 5, v: 50 },
      { k: "gr", n: "График", opts: [["n", "Бөөмийн тоо – t"], ["v", "v→ ба v← – t"], ["q", "lg Q – t (K-тай харьцуулах)"]], v: "n" },
      { k: "spd", n: "Загварын хурд", opts: [[1, "×1"], [2, "×2"], [4, "×4"]], v: 2 },
    ],
    actions: [{ k: "run", n: "Түр зогсоох", icon: "pause" }, { k: "new", n: "Дахин эхлүүлэх", icon: "reset" }, { k: "lab", n: "24 бөөм шошголох", icon: "tag", pri: true }, { k: "rec", n: "Тэнцвэрийг бүртгэх",
      icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, с", y: "Бөөмийн тоо", type: "line", series: [{ n: "A" }, { n: "B" }] },
    cols: ["№", "Урвал", "Эхлэл", "k→", "k←", "t, с", "N(A)", "N(B)", "N(C)", "K (дундаж)", "k→/k←", "k_obs, с⁻¹", "k→ + k←"],
    view: { pos: [0.6, 5.3, 12.6], target: [0.4, 1.3, 0] },
    reset() { sd = newSeed(); paused = false; res = []; labBest = 0; X.act("run", { n: "Түр зогсоох", icon: "pause" }); X.result(null); init(); draw(); render(); },
    onParam(k) {
      if (k === "rx" || k === "st") { init(); draw(); render(); X.note(`Шинэ загвар: ${asc() ? "A + B ⇌ C" : "A ⇌ B"}, ${STN[P.st]}`); return; }
      if (k === "gr") { setChart(); return; }
      if (k === "kf" || k === "kr") { if (eqOn) X.note("Хурдны тогтмол өөрчлөгдлөө — тэнцвэр шилжинэ"); eqOn = false; Ks = Kn = 0; kch = true; if (P.gr === "q") setChart(); }
      if (k === "pB") X.step(0);
    },
    onAction(k) {
      if (k === "run") { paused = !paused; X.act("run", { n: paused ? "Үргэлжлүүлэх" : "Түр зогсоох", icon: paused ? "play" : "pause" }); render(); }
      else if (k === "new") { sd = (sd + 0x9E3779B9) >>> 0; init(); draw(); render(); }
      else if (k === "lab") label();
      else if (k === "rec") rec();
      else if (k === "chk") I.grade();
    },
    grade() {
      const ex = res.some((r) => r[0] === 0) ? res.filter((r) => r[0] === 0) : res, kOk = res.some((r) => (r[0] ? true : Math.abs(r[4] / (r[2] / r[3]) - 1) <= 0.12));
      let pair = null; for (const a of res) for (const b of res) if (a !== b && a[0] === b[0] && a[2] === b[2] && a[3] === b[3] && ((a[1] === 0 && b[1] === 1) || (a[1] === 1 && b[1] === 0))) pair = [a, b];
      const pOk = pair && Math.abs(pair[0][4] / pair[1][4] - 1) <= 0.15, fB = 100 * +P.kf / (+P.kf + +P.kr);
      const ratios = new Set(res.filter((r) => r[0] === 1).map((r) => r4(r[2] / r[3], 3)));
      const last = ex[ex.length - 1], rx = res.filter((r) => r[0] === 0 && r[6] > 0), dev = (r) => Math.abs(r[6] / (r[2] + r[3]) - 1);
      const rl = rx.reduce((b, r) => (!b || dev(r) < dev(b) ? r : b), null), rOk = !!rl && dev(rl) <= 0.3;
      verdict(X, "Динамик тэнцвэрийн дүгнэлт", [
        [20, eqT >= 0 || res.length > 0, eqT >= 0 ? `Тэнцвэрт ${nf(eqT, 0)} с-д хүрсэн (v→ ≈ v←, тоо тогтворжсон)` : "Тэнцвэрт хүрэхийг хүлээгээгүй"],
        [20, res.length > 0 && kOk, last ? `K = ${r4(last[4], 3)}${last[0] ? " (A + B ⇌ C, бөөм/дм³-ээр)" : ` ↔ k→/k← = ${r4(last[2] / last[3], 3)} (зөрүү ${nf(Math.abs(last[4] / (last[2] / last[3]) - 1) * 100,
          1)} %)`}` : "Тэнцвэрийн K бүртгээгүй"],
        [15, !!pOk, pair ? `Хоёр талаас: K = ${r4(pair[0][4], 3)} ба ${r4(pair[1][4], 3)} — ${pOk ? "ижил ✓" : "ялгаатай"}` : "Урвалж ба бүтээгдэхүүн талаас (ижил k→, k←) эхлүүлж хоёуланг бүртгэнэ"],
        [20, labBest >= 5, labEq ? `Тэнцвэрт байхад шошголсон; шошготой бөөмсийн хувирал ${labConv} (≥ 5)${labExp()} — нийт тоо тогтмол байхад урвал үргэлжилсэн`
          : labBest ? `Өмнөх гүйлтэд тэнцвэрт шошголоод ${labBest} хувирал тоолсон (≥ 5) — нийт тоо тогтмол байхад урвал үргэлжилсэн`
          : "Тэнцвэрт хүрсний дараа бөөм шошголж, хувирал үргэлжилж байгааг тоолно"],
        asc() ? [15, ratios.size >= 2, `A + B ⇌ C: ${ratios.size} өөр k→/k← харьцаагаар тэнцвэр бүртгэсэн (≥ 2) — харьцаа ихсэхэд C олширно`]
          : [15, Math.abs(+P.pB - fB) <= 10, `Таамаг: B-ийн хувь ${P.pB} % ↔ онол k→/(k→ + k←) = ${nf(fB, 1)} %`],
        [10, rOk, rl ? `Тэнцвэрт ойртох хурд (A ⇌ B): k_obs = ${r4(rl[6], 3)} с⁻¹ ↔ k→ + k← = ${r4(rl[2] + rl[3], 3)} с⁻¹ — K нь харьцаагаас, ойртох хурд нийлбэрээс хамаарна`
          : "A ⇌ B-г нэг талаас эхлүүлж (k-г дундуур өөрчлөхгүй) тэнцвэрийг бүртгэвэл ln|ΔN(B)|–t налалтаар k_obs тооцогдоно"],
      ]);
      X.step(5);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (!paused) {
        let h = dt * (+P.spd || 1);
        while (h > 1e-6) {
          const d = Math.min(0.025, h); step(d); t += d; binT += d; h -= d; if (binT >= 1) { binT -= 1; bin(); }
          if (!asc() && !kch && t <= 60) { eT += d; if (eT >= 0.25 - 1e-9) { eT -= 0.25; early.push([r4(t, 5), counts()[1]]); } }
        }
      }
      draw(); if (g10(dt)) render();
    },
    read: () => {
      const c = counts(), K = Kof(c), la = [0, 0, 0]; for (let i = 0; i < N; i++) if (lab[i] && typ[i] < 3) la[typ[i]]++;
      return [["t", nf(t, 0), "с"], ["N(A)", String(c[0])], ["N(B)", String(c[1])], ["N(C)", asc() ? String(c[2]) : "—"], ["v→", nf(vf, 1), "1/с"], ["v←", nf(vr, 1), "1/с"],
        ["K (одоо)", Number.isFinite(K) ? String(r4(K, 3)) : "—"], ["K (тэнцвэрт дундаж)", Kn ? String(r4(Ks / Kn, 3)) : "—"], ["Шошготой", `A ${la[0]} · B ${la[1]}${asc() ? " · C " + la[2] : ""}`],
          ["Шошготой хувирал", String(labConv)]];
    },
    busy: () => !paused,
    snap: () => ({ sd, t: r4(t, 7), pz: paused, ty: Array.from(typ).join(""), lb: Array.from(lab).join(""), vf: r4(vf, 5), vr: r4(vr, 5), bins, binT: r4(binT, 5),
      eq: eqOn, eqT: r4(eqT, 5), Ks: r4(Ks, 7), Kn, lc: labConv, le: labEq, res, h: hist.slice(-120), kch, ko: Number.isFinite(kobs) ? r4(kobs, 6) : -1,
      lt: r4(labT0, 6), lbb: labBest, ea: early, eT: r4(eT, 6) }),
    load(s) {
      if (!isObj(s)) return; sd = num(s.sd, 1, 4294967295, 1) >>> 0; R = rng((sd + 0x51ED27) >>> 0);
      const ty = typeof s.ty === "string" ? s.ty : "", lb = typeof s.lb === "string" ? s.lb : "";
      if (ty.length === N && /^[0-3]+$/.test(ty)) { for (let i = 0; i < N; i++) { typ[i] = +ty[i]; lab[i] = lb[i] === "1" ? 1 : 0; place(i); } }
      else { const m = (ch) => (ty.split(ch).length - 1) / Math.max(1, ty.length); const fr = [m("0"), m("1"), m("2")]; lab.fill(0);
        if (asc()) { const nc = Math.round(fr[2] * N), h = N / 2; for (let i = 0; i < N; i++) { typ[i] = i < nc ? 2 : i < 2 * nc ? 3 : (i - 2 * nc) < h - nc ? 0 : 1; place(i); } }
        else { const nb = Math.round(fr[1] / Math.max(1e-9, fr[0] + fr[1]) * N); for (let i = 0; i < N; i++) { typ[i] = i < nb ? 1 : 0; place(i); } } }
      t = num(s.t, 0, 1e6, 0); paused = s.pz === true; vf = num(s.vf, 0, 1e4, 0); vr = num(s.vr, 0, 1e4, 0); binT = num(s.binT, 0, 1, 0);
      bins = lim(s.bins, 4).filter((b) => Array.isArray(b) && b.length >= 2).map((b) => [num(b[0], 0, 1e5, 0), num(b[1], 0, 1e5, 0)]);
      eqOn = s.eq === true; eqT = num(s.eqT, -1, 1e6, -1); Ks = num(s.Ks, 0, 1e9, 0); Kn = Math.round(num(s.Kn, 0, 1e7, 0)); labConv = Math.round(num(s.lc, 0, 1e7, 0)); labEq = s.le === true;
      res = lim(s.res, 20).filter((r) => Array.isArray(r) && r.length >= 6)
        .map((r) => [r[0] ? 1 : 0, Math.round(num(r[1], 0, 2, 0)), num(r[2], 0.01, 1, 0.2), num(r[3], 0.01, 1, 0.1), num(r[4], 0, 1e6, 1), num(r[5], 0, 1e6, 0), num(r[6], -1, 100, -1)]);
      kch = s.kch === true; const ko = num(s.ko, -1, 100, -1); kobs = ko > 0 ? ko : NaN; labT0 = num(s.lt, -1, 1e6, -1); labBest = Math.round(num(s.lbb, 0, 1e7, 0));
      early = lim(s.ea, 241).filter((e) => Array.isArray(e) && e.length >= 2).map((e) => [num(e[0], 0, 61, 0), Math.round(num(e[1], 0, N, 0))]); eT = num(s.eT, 0, 0.25, 0);
      hist = lim(s.h, 120).filter((h) => Array.isArray(h) && h.length >= 6).map((h) => h.slice(0, 6).map((v) => num(v, 0, 1e6, 0)));
      fwd = rvs = 0; cool.fill(0);
      X.act("run", { n: paused ? "Үргэлжлүүлэх" : "Түр зогсоох", icon: paused ? "play" : "pause" }); setChart(); draw(); render();
    },
    dispose() {},
  };
  return I;
};

/* ======================= lech — Ле Шательегийн зарчим: NO₂/N₂O₄ хоолой, CoCl₂, хийн тариур ======================= */
M.lech = (X) => {
  const P = X.p, DH = 57200, KP298 = 0.148, DHC = 50000, KC25 = 2.0e-3;
  // ван-т Гофф (ΔH тогтмол): K(T) = K(298)·exp(−ΔH/R·(1/T − 1/298.15))
  const KpT = (Tc) => KP298 * Math.exp(-DH / RG * (1 / (Tc + K0) - 1 / 298.15));
  const KcoT = (Tc) => KC25 * Math.exp(-DHC / RG * (1 / (Tc + K0) - 1 / 298.15));
  const aEq = (K, p0) => (-K + Math.sqrt(K * K + 16 * p0 * K)) / (8 * p0); // N₂O₄ ⇌ 2NO₂: Kp = 4α²p₀/(1 − α)
  // битүү хоолой: 25 °C-т 1 бар N₂O₄-тэй тэнцүү хэмжээ; T-д p₀ = T/298.15 бар → α, [NO₂] (М)
  const tubeA = (Tc) => aEq(KpT(Tc), (Tc + K0) / 298.15), tubeC = (Tc) => 2 * tubeA(Tc) * (Tc + K0) / 298.15 * 1e5 / (RG * (Tc + K0)) / 1000;
  // CoCl₂: x = [CoCl₄²⁻]; K = x / ((c_Co − x)(c_Cl − 4x)⁴) — хуваах аргаар; буцаах нь хөх хэлбэрийн хувь
  const coF = (c) => {
    const cCo = c.nCo / c.V, cCl = c.nCl / c.V, K = KcoT(c.T), hi0 = Math.min(cCo, cCl / 4); if (!(hi0 > 0)) return 0;
    let lo = 0, hi = hi0;
    for (let i = 0; i < 50; i++) { const x = (lo + hi) / 2; if (x - K * (cCo - x) * (cCl - 4 * x) ** 4 > 0) hi = x; else lo = x; }
    return (lo + hi) / 2 / cCo;
  };
  const syA = (V) => aEq(KpT(25), 60 / V), syC = (s) => 2 * 2.42e-3 * s.a / (s.V / 1000); // p₀ = 1 бар 60 мл-т (n₀ = 2.42 ммоль N₂O₄)
  const KIND = {
    no2hot: ["NO₂/N₂O₄ хоолой", "халуун ус (80 °C)"], no2cold: ["NO₂/N₂O₄ хоолой", "мөсөн ус (0 °C)"], no2room: ["NO₂/N₂O₄ хоолой", "өрөөний темп. (25 °C)"],
    cohot: ["CoCl₂ уусмал", "халуун ус (80 °C)"], cocold: ["CoCl₂ уусмал", "мөсөн ус (0 °C)"], coroom: ["CoCl₂ уусмал", "өрөөний темп. (25 °C)"],
    cl: ["CoCl₂ уусмал", "Cl⁻ нэмэх (12 М HCl)"], wat: ["CoCl₂ уусмал", "ус нэмэх"], ag: ["CoCl₂ уусмал", "AgNO₃ нэмэх (Cl⁻ тунадасжина)"],
    push: ["Хийн тариур", "шахах (V ↓, p ↑)"], pull: ["Хийн тариур", "татах (V ↑, p ↓)"], ar: ["Хийн тариур", "Ar нэмэх (V тогтмол, нийт p ↑)"],
  };
  const KK = Object.keys(KIND), MAIN = ["no2hot", "no2cold", "cohot", "cocold", "cl", "wat", "ag", "push", "pull", "ar"], PR = ["", "r", "l", "n"];
  const PRN = { "": "—", r: "→ баруун", l: "← зүүн", n: "шилжихгүй" };
  // Ле Шательегийн тайлбар (нөлөө, ажигласан шилжилт)
  const WHY = (k, sh) => {
    if (k === "no2room" || k === "coroom") {
      return sh === "r" ? "Хүйтнээс 25 °C-т дулаарав → дулаан шингээх (ΔH > 0) чиглэл →" : sh === "l" ? "Халуунаас 25 °C-т хөрөв → дулаан ялгаруулах чиглэл ←"
        : "Температур бараг өөрчлөгдсөнгүй";
    }
    return {
      no2hot: "ΔH° > 0: халаахад дулаан шингээх чиглэл (→) давамгайлж, Kp өснө", no2cold: "Хөргөхөд дулаан ялгаруулах чиглэл (←), Kp буурна",
      cohot: "ΔH > 0: халаахад → ([CoCl₄]²⁻, хөх), K өснө", cocold: "Хөргөхөд ← ([Co(H₂O)₆]²⁺, ягаан), K буурна",
      cl: "Урвалж Cl⁻ нэмэгдэж Q < K → түүнийг зарцуулах чиглэл →", wat: "Шингэрүүлэхэд Q = [CoCl₄²⁻]/([Co(H₂O)₆²⁺][Cl⁻]⁴) өсөж Q > K → ← (ууссан бөөмс олон тал)",
      ag: "Ag⁺ + Cl⁻ → AgCl↓: Cl⁻ буурч Q > K → ←", push: "p ↑ → хийн моль цөөн тал (←); өнгө эхлээд нягтралаар харлана",
      pull: "p ↓ → хийн моль олон тал (→); эхлээд шингэрч цайрна", ar: "V тогтмол: парциал даралтууд хэвээр, Qp = Kp → шилжихгүй (нийт p өссөн ч)",
    }[k] || "";
  };
  let t = 0, no2 = null, co = null, sy = null, pend = null, logs = [], plotT = 0;
  const g10 = gate(10), mvA = mover(), mvB = mover();

  /* ---- 3D ---- */
  const ICE = [-4.7, 0.3], HOT = [-2.6, 0.3], RK = [-0.5, 1.3], tubeY = 0.08;
  const iceB = X.vessel("beaker", { r: 0.62, h: 1.25, color: "#bae6fd", op: 0.4, level: 0.62 }); X.add(iceB.g, ICE[0], 0, ICE[1]); X.tag(iceB.g, "Мөстэй ус (0 °C)");
  const ice = imesh(X, new T.BoxGeometry(1, 1, 1), X.mat("#f0f9ff", { op: 0.75, r: 0.1 }), 7);
  for (let i = 0; i < 7; i++) put(ice, i, ICE[0] + Math.cos(i * 0.9) * 0.36, 0.7 + (i % 3) * 0.03, ICE[1] + Math.sin(i * 0.9) * 0.36, 0.13 + (i % 2) * 0.03);
  upd(ice);
  const hp = X.hotplate(); X.add(hp.g, HOT[0], 0, HOT[1]); X.tag(hp.g, "Халаагч"); hp.set(0.8);
  const hotB = X.vessel("beaker", { r: 0.62, h: 1.25, color: "#fecaca", op: 0.35, level: 0.62 }); X.add(hotB.g, HOT[0], hp.topY, HOT[1]); X.tag(hotB.g, "Халуун ус (80 °C)");
  X.bubbles({ parent: hotB.g, r: 0.45, y0: 0.08, y1: () => hotB.y, size: 0.03, n: 26, speed: 1.2, rate: 0.6 });
  const rk = X.rack(2, { gap: 0.6 }); X.add(rk.g, RK[0], 0, RK[1]); X.tag(rk.g, "Сорьцны тавиур (өрөөний температур 25 °C)");
  const home = (k) => [RK[0] + rk.slots[k][0], tubeY, RK[1]];
  const at = (sys, pl) => {
    if (pl === "rack") return home(sys === "no2" ? 0 : 1);
    const b = pl === "hot" ? HOT : ICE; return [b[0] + (sys === "no2" ? -0.2 : 0.2), pl === "hot" ? hp.topY + 0.06 : 0.06, b[1]];
  };
  const tA = new T.Group(), tB = new T.Group(); X.add(tA, ...home(0)); X.add(tB, ...home(1));
  const vA = X.vessel("tube", { r: 0.15, h: 1.45, color: "#ffffff", op: 0.01, level: 0 }); tA.add(vA.g);
  const gasM = own(X, "#9a3412", { op: 0.4 }), gas = new T.Mesh(new T.CylinderGeometry(0.125, 0.125, 1.3, 20), gasM); gas.position.y = 0.72; tA.add(gas);
  const capA = X.cyl(0.17, 0.17, 0.08, "#475569"); capA.position.y = 1.45; tA.add(capA); X.tag(tA, "Битүүмжилсэн хоолой: N₂O₄ (өнгөгүй) ⇌ 2NO₂ (хүрэн)");
  const vB = X.vessel("tube", { r: 0.15, h: 1.45, color: "#c084fc", op: 0.75, level: 0.35 }); tB.add(vB.g); X.tag(tB, "CoCl₂-ийн уусмал: [Co(H₂O)₆]²⁺ (ягаан) ⇌ [CoCl₄]²⁻ (хөх)");
  const sedM = own(X, "#f8fafc", { r: 0.9 }), sed = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 1, 16), sedM); sed.position.y = 0.05; tB.add(sed); sed.visible = false;
  [["HCl 12 М", "#b45309", "Давсны хүчил (Cl⁻ эх үүсвэр) — дуслын шил"], ["H₂O", "#e0f2fe", "Нэрмэл ус — дуслын шил"], ["AgNO₃", "#57534e", "Мөнгөний нитрат 2 М — дуслын шил"]]
    .forEach(([l, c, tg], i) => bottle(X, l, c, 0.65 + i * 0.62, 1.7, { h: 0.75, r: 0.22, tag: tg, amber: l !== "H₂O" }));
  const SX = 1.4, SY = 1.35, SZ = -0.9, SL = 2.6;
  const brl = X.add(X.cyl(0.22, 0.22, SL + 0.1, X.glass(), { open: true }), SX + SL / 2, SY, SZ); brl.rotation.z = Math.PI / 2; brl.renderOrder = 2;
  X.tag(brl, "Хийн тариур 100 мл: NO₂/N₂O₄ (25 °C)");
  X.add(X.cyl(0.06, 0.06, 0.3, "#475569"), SX - 0.02, SY, SZ).rotation.z = Math.PI / 2;
  const sgM = own(X, "#9a3412", { op: 0.4 }), sg = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 1, 20), sgM); sg.rotation.z = Math.PI / 2; X.add(sg, SX, SY, SZ);
  const pl = new T.Group(); X.add(pl, SX, SY, SZ);
  const pd = X.cyl(0.2, 0.2, 0.08, "#334155", { r: 0.6 }); pd.rotation.z = Math.PI / 2; pl.add(pd);
  const pr = X.cyl(0.045, 0.045, SL, "#e2e8f0", { r: 0.4 }); pr.rotation.z = -Math.PI / 2; pl.add(pr);
  const pk = X.cyl(0.24, 0.24, 0.07, "#e2e8f0"); pk.rotation.z = Math.PI / 2; pk.position.x = SL; pl.add(pk); X.tag(pl, "Поршень");
  [SX + 0.4, SX + SL - 0.4].forEach((x) => { X.add(X.rbox(0.14, SY - 0.2, 0.14, 0.04, "#475569"), x, 0, SZ); X.add(X.rbox(0.5, 0.06, 0.5, 0.03, "#334155"), x, 0, SZ); });
  bottle(X, "Ar", "#94a3b8", SX - 0.55, SZ - 0.9, { h: 1.3, r: 0.26, amber: false, tag: "Аргоны баллон (инерт хий) — хавхлагаар тариурт нэмнэ" });
  const gauge = X.device({ w: 1.5, h: 0.95, d: 0.9, color: "#e2e8f0", label: "Даралт мэдрэгч", labelY: 0.16, screen: { w: 1.25, h: 0.44, y: 0.6, px: 256 } });
  X.add(gauge.g, SX + 2.5, 0, SZ + 1.8, -0.35); X.tag(gauge.g, "Даралт мэдрэгч — тариурын нийт даралт");
  X.wire([SX - 0.15, SY, SZ], [SX + 2.0, 0.55, SZ + 1.6], "#334155", { sag: 1.0, r: 0.02 });
  X.label("Мөсөн ус 0 °C", [ICE[0], 1.7, ICE[1]]); X.label("Халуун ус 80 °C", [HOT[0], 2.35, HOT[1]]);
  const lbS = X.label("", [SX + SL / 2, SY + 0.6, SZ], { cls: "big" });

  /* ---- загвар ---- */
  const metric = (k) => (k.startsWith("no2") ? tubeA(no2.T) : k === "push" || k === "pull" || k === "ar" ? sy.a : coF(co));
  const isSy = (k) => k === "push" || k === "pull" || k === "ar";
  // нэг удаад нэг нөлөө: өмнөхийн ажиглалт (тогтворжилт) дуусаагүй бол шинэ нөлөө хийхгүй — шилжилтүүд холилдохгүй
  function perturb(k, settle) {
    if (pend && t < pend.due) { X.note(`Өмнөх нөлөөний ажиглалт дуусаагүй — ${nf(Math.max(1, pend.due - t), 0)} с хүлээнэ үү`, true); return false; }
    if (pend) evalPend(); pend = { k, pred: P.pred, b: r4(metric(k), 6), due: t + settle };
    X.step(0); X.step(k.startsWith("no2") ? 1 : isSy(k) ? 3 : 2); X.sync(); return true;
  }
  function evalPend() {
    const p = pend; pend = null; const d = metric(p.k) - p.b, sh = Math.abs(d) < 0.004 ? "n" : d > 0 ? "r" : "l", good = p.pred === sh;
    logs.push([KK.indexOf(p.k), PR.indexOf(p.pred), PR.indexOf(sh)]); if (logs.length > 60) logs.shift();
    const obs = p.k.startsWith("no2") ? (sh === "n" ? "өнгө өөрчлөгдсөнгүй" : d > 0 ? "хүрэн өнгө тодорлоо" : "өнгө цайвар болов")
      : p.k === "push" ? "эхлээд харлаад, дараа нь бага зэрэг цайрав" : p.k === "pull" ? "эхлээд цайраад, дараа нь бага зэрэг харлав"
      : p.k === "ar" ? "нийт даралт өссөн, өнгө өөрчлөгдсөнгүй" : sh === "n" ? "өнгө өөрчлөгдсөнгүй" : d > 0 ? "хөх рүү шилжив" : "ягаан руу шилжив";
    X.row([logs.length, KIND[p.k][0], KIND[p.k][1], PRN[p.pred], obs, PRN[sh], good ? "✓" : "✗", WHY(p.k, sh)]);
    if (P.pred) X.setParam("pred", ""); X.step(4);
    X.note(`${KIND[p.k][0]}, ${KIND[p.k][1]}: тэнцвэр ${PRN[sh]}${sh === "n" ? "" : " шилжлээ"} — таамаг ${good ? "зөв ✓" : p.pred ? "буруу ✗" : "сонгоогүй"}`, !good);
  }
  function toBath(sys, where) {
    const s = sys === "no2" ? no2 : co; if (mvA.busy() || mvB.busy()) { X.note("Хоолой зөөгдөж байна — түр хүлээнэ үү", true); return; }
    if (s.pl === where) { X.note("Хоолой аль хэдийн тэнд байна", true); return; }
    if (!perturb(sys + (where === "rack" ? "room" : where), 9)) return; s.pl = where; s.Tt = where === "hot" ? 80 : where === "cold" ? 0 : 25;
    (sys === "no2" ? mvA : mvB).go(sys === "no2" ? tA : tB, at(sys, where), 0.9, 1.1);
  }
  function addCo(k) {
    if (k !== "ag" && co.V + 2 > 20.01) { X.note("Хоолой дүүрлээ (20 мл) — «Шинэ CoCl₂ уусмал» дарж шинэчилнэ", true); return; }
    if (k === "ag" && co.nCl < 0.1) { X.note("Уусмалд Cl⁻ бараг үлдсэнгүй", true); return; }
    if (!perturb(k, 1.6)) return; const p = tB.position; X.drop([p.x, p.y + 2.3, p.z], p.y + 0.6, k === "cl" ? "#fde68a" : k === "wat" ? "#bae6fd" : "#e7e5e4");
    if (k === "cl") { co.nCl += 24; co.V += 2; } else if (k === "wat") co.V += 3;
    else { const a = Math.min(2, co.nCl); co.nCl -= a; co.ag += a; co.V += 1; }
  }
  function syr(dir) {
    const V1 = clamp(sy.V + (dir > 0 ? 20 : -20), 20, 100);
    if (V1 === sy.V) { X.note(dir > 0 ? "Тариур 100 мл-ээр дүүрсэн" : "Хамгийн бага эзлэхүүн 20 мл", true); return; }
    if (!perturb(dir > 0 ? "pull" : "push", 4.5)) return; sy.V = V1;
  }
  // шинэ CoCl₂ уусмал (нэмэлтүүдийн дараа хоолой дүүрэхэд) — тэнцвэрийн нөлөө биш, бүртгэлд орохгүй
  function freshCo() {
    if (mvB.busy() || (pend && !pend.k.startsWith("no2") && !isSy(pend.k))) { X.note("CoCl₂-ийн ажиглалт дуусахыг хүлээнэ үү", true); return; }
    co = { nCo: 1.0, nCl: 26, V: 7, T: co.T, Tt: co.Tt, pl: co.pl, ag: 0 };
    X.note("Хоолойд шинэ CoCl₂ уусмал (7 мл, 0.14 М Co²⁺, 3.7 М Cl⁻) хийлээ"); X.sync();
  }
  function addAr() {
    if (sy.ar >= 2) { X.note("Аргоны нэмэлт хангалттай (2 бар) — тариурыг шахах/татах нөлөөг туршина уу", true); return; }
    if (!perturb("ar", 3)) return; sy.ar = Math.min(2, sy.ar + 0.5);
  }
  function setChart() {
    X.chartCfg({ x: "t, с", y: "Өнгөний эрчим / хувь, %", type: "line", yr: [0, 100],
      series: [{ n: "NO₂ хоолой", c: "#9a3412" }, { n: "[CoCl₄]²⁻ %", c: "#2563eb" }, { n: "Тариур", c: "#ea580c" }] });
  }
  const Iof = (c) => 1 - Math.exp(-c / 0.012);
  const syP = () => { const p0 = 60 / sy.V; return { p0, pg: p0 * (1 + sy.a), pAr: sy.ar * 60 / sy.V, Q: 4 * sy.a * sy.a * p0 / (1 - sy.a) }; };
  function render() {
    const a = tubeA(no2.T), ct = tubeC(no2.T), I1 = Iof(ct), fb = coF(co), cs = syC(sy), I3 = Iof(cs), cCo = co.nCo / co.V;
    paint(gasM, mix("#fef3c7", "#7c2d12", I1), 0.06 + 0.86 * I1); paint(sgM, mix("#fef3c7", "#7c2d12", I3), 0.06 + 0.86 * I3);
    vB.setColor(mix("#f472b6", "#1d4ed8", fb), 0.4 + 0.5 * clamp(cCo / 0.15, 0, 1)); vB.setLevel(clamp(co.V / 20 * 0.95, 0.05, 0.95));
    sed.visible = co.ag > 0.05; sed.scale.y = clamp(co.ag * 0.03, 0.01, 0.25);
    // поршень: хийн багана V-тэй пропорциональ урттай
    const x = SX + SL * sy.V / 100; sg.scale.y = Math.max(0.01, x - SX); sg.position.x = (SX + x) / 2; pl.position.x = x;
    const s = syP();
    gauge.scr.set([`${nf(s.pg + s.pAr, 2)} бар`, `V ${nf(sy.V, 0)} мл${sy.ar > 0 ? " · Ar" : ""}`]);
    lbS.set(`V = ${nf(sy.V, 0)} мл · Qp = ${r4(s.Q, 3)}${sy.ar > 0 ? ` · p(Ar) = ${nf(s.pAr, 2)} бар` : ""}`);
    return [I1, fb, I3, a];
  }

  const I = {
    title: "Ле Шательегийн зарчим: NO₂/N₂O₄, CoCl₂ ба хийн тариур",
    goal: "Тэнцвэрт системд <b>температур, концентрац, даралт</b> өөрчлөхөд тэнцвэр аль тийш шилжихийг эхлээд <b>таамаглаж</b>, дараа нь өнгөөр ажиглан тулгах: NO₂/N₂O₄ битүү хоолойг " +
      "мөсөн ба халуун усанд; CoCl₂-ийн уусмалд Cl⁻, ус, AgNO₃ нэмэх, халаах/хөргөх; NO₂/N₂O₄-тэй хийн тариурыг шахах, татах (түр ба тогтвортой өөрчлөлт, Kp тогтмол), эзлэхүүн " +
      "тогтмол үед инерт хий нэмэх (шилжихгүй).",
    kit: ["NO₂/N₂O₄-тэй битүүмжилсэн шилэн хоолой", "CoCl₂·6H₂O-ийн HCl-тэй уусмал (0.14 М Co²⁺)", "Дуслын шил: HCl 12 М, нэрмэл ус, AgNO₃ 2 М", "Мөстэй ус (0 °C), халаагч дээрх халуун ус (80 °C)",
      "Хийн тариур 100 мл (NO₂/N₂O₄, 25 °C), даралт мэдрэгч", "Аргоны баллон, хавхлага", "Сорьцны тавиур, хавчаар"],
    theory: "<p><b>Ле Шательегийн зарчим:</b> тэнцвэрт системд гадны нөлөө үзүүлэхэд тэнцвэр тэр нөлөөг сулруулах чиглэлд шилжинэ. Тоон хэлбэр: нөлөөний дараах урвалын хэмжигдэхүүн " +
      "Q-г K-тай харьцуулна (Q &lt; K → баруун, Q &gt; K → зүүн); зөвхөн температур K-г өөрчилнө.</p>" +
      "<p><b>N₂O₄(г) (өнгөгүй) ⇌ 2NO₂(г) (хүрэн), ΔH° = +57.2 кЖ/моль</b>, Kp(298 К) = 0.148 (бар). Халаахад эндотерм чиглэлд (→, хүрэн), хөргөхөд ← (цайвар). Ван-т Гофф: ln(K₂/K₁) " +
      "= −ΔH°/R·(1/T₂ − 1/T₁). Шахахад (p ↑) хийн моль цөөн тал руу (←): эхлээд нягтрал ихсэж <b>харлаад</b>, дараа нь хэсэгчлэн цайрна; Kp = p²(NO₂)/p(N₂O₄) тогтмол. " +
      "Эзлэхүүн тогтмол үед Ar нэмэхэд нийт даралт өсөх боловч NO₂, N₂O₄-ийн парциал даралт өөрчлөгдөхгүй тул Qp = Kp — <b>шилжихгүй</b>.</p>" +
      "<p><b>[Co(H₂O)₆]²⁺ (ягаан) + 4Cl⁻ ⇌ [CoCl₄]²⁻ (хөх) + 6H₂O, ΔH > 0.</b> Cl⁻ нэмэхэд →, ус нэмэхэд ←, AgNO₃ (Ag⁺ + Cl⁻ → AgCl↓) Cl⁻-ийг зайлуулж ←; халаахад →, хөргөхөд ←. Энэ " +
      "системийн K(25 °C) = 2·10⁻³, ΔH = +50 кЖ/моль — <i>сургалтын утга</i>.</p>",
    safety: "NO₂ — хортой, улаан хүрэн хий: хоолой, тариурыг зөвхөн битүү, <b>татах шүүгээнд</b> ашиглана; хагарсан тохиолдолд өрөөг агааржуулна. 12 М HCl — түлэгдэл, уур: хамгаалах шил, " +
      "бээлий; дуслаар нэмнэ. AgNO₃ арьсыг харлуулна. CoCl₂ хорт, хорт хавдар үүсгэх магадлалтай — арьсанд хүргэхгүй, хаягдлыг тусгай саванд. Халуун усыг хавчаараар. Хийн баллоныг " +
      "бэхэлж, бууруулагчаар бага даралтаар нээнэ.",
    steps: ["Нөлөө бүрийн өмнө таамгаа (→ баруун / ← зүүн / шилжихгүй) сонгоно", "NO₂/N₂O₄ хоолойг мөсөн ба халуун усанд хийж өнгийг ажиглана",
      "CoCl₂-ийн уусмалд Cl⁻, ус, AgNO₃ нэмж, халааж/хөргөнө", "Тариурыг шахаж, татаж, эзлэхүүн тогтмол үед Ar нэмж өнгийг харьцуулна",
      "Таамгаа ажиглалттай тулгаж Ле Шательегийн зарчмаар тайлбарлана", "Дүгнэлт: хамгийн багадаа 6 өөр нөлөө"],
    params: [
      { k: "pred", n: "Таамаг: дараагийн нөлөөнд тэнцвэр", opts: [["", "— сонгоогүй —"], ["r", "→ Баруун тийш (бүтээгдэхүүн)"], ["l", "← Зүүн тийш (урвалж)"], ["n", "Шилжихгүй"]], v: "" },
      { k: "tgt", n: "Халаах/хөргөх хоолой", opts: [["no2", "NO₂/N₂O₄ хоолой"], ["co", "CoCl₂ уусмал"]], v: "no2" },
    ],
    actions: [
      { k: "hot", n: "Халуун усанд (80 °C)", icon: "fire" }, { k: "cold", n: "Мөсөн усанд (0 °C)", icon: "drop" }, { k: "room", n: "Тавиурт буцаах (25 °C)", icon: "reset" },
      { k: "cl", n: "Cl⁻ нэмэх (HCl)", icon: "plus" }, { k: "wat", n: "Ус нэмэх", icon: "drop" }, { k: "ag", n: "AgNO₃ нэмэх", icon: "plus" },
      { k: "new", n: "Шинэ CoCl₂ уусмал", icon: "reset" },
      { k: "push", n: "Тариур шахах (V ↓)", icon: "minus" }, { k: "pull", n: "Тариур татах (V ↑)", icon: "plus" }, { k: "ar", n: "Ar нэмэх (V тогтмол)", icon: "plus" },
      { k: "chk", n: "Дүгнэлт", icon: "check", pri: true },
    ],
    chart: { x: "t, с", y: "Өнгөний эрчим / хувь, %", type: "line", series: [{ n: "NO₂ хоолой" }, { n: "[CoCl₄]²⁻ %" }, { n: "Тариур" }] },
    cols: ["№", "Систем", "Нөлөө", "Таамаг", "Ажиглалт", "Шилжилт", "Таамаг зөв", "Тайлбар"],
    view: { pos: [-0.4, 5.4, 12.0], target: [-0.4, 1.0, 0] },
    reset() {
      t = 0; plotT = 0; pend = null; logs = []; mvA.clear(); mvB.clear();
      no2 = { T: 25, Tt: 25, pl: "rack" }; co = { nCo: 1.0, nCl: 26, V: 7, T: 25, Tt: 25, pl: "rack", ag: 0 }; sy = { V: 60, a: syA(60), ar: 0 };
      tA.position.set(...home(0)); tB.position.set(...home(1)); X.result(null); setChart(); render();
    },
    onParam(k) { if (k === "pred" && P.pred) X.step(0); },
    onAction(k) {
      if (k === "hot" || k === "cold" || k === "room") toBath(P.tgt === "co" ? "co" : "no2", k === "room" ? "rack" : k);
      else if (k === "cl" || k === "wat" || k === "ag") addCo(k);
      else if (k === "new") freshCo();
      else if (k === "push") syr(-1); else if (k === "pull") syr(1); else if (k === "ar") addAr();
      else if (k === "chk") I.grade();
    },
    grade() {
      if (pend) evalPend();
      const kinds = new Set(logs.map((l) => KK[l[0]]).filter((k) => MAIN.includes(k))), good = logs.filter((l) => l[1] === l[2] && l[1] > 0).length;
      const hasP = kinds.has("push") && kinds.has("pull"), s = syP(), kpOk = Math.abs(s.Q / KpT(25) - 1) <= 0.03;
      const nA = logs.filter((l) => KK[l[0]] === "ar"), arOk = nA.some((l) => l[1] === 3 && l[2] === 3);
      // систем тус бүрээр таамгийн амжилт — аль төрлийн нөлөөг давтах шаардлагатайг харуулна
      const sys = [["NO₂/N₂O₄", (k) => k.startsWith("no2")], ["CoCl₂", (k) => k.startsWith("co") || ["cl", "wat", "ag"].includes(k)], ["тариур", isSy]];
      const tail = "Систем тус бүрээр таамаг зөв: " + sys.map(([n, f]) => {
        const l = logs.filter((q) => f(KK[q[0]])); return `${n} ${l.filter((q) => q[1] === q[2] && q[1] > 0).length}/${l.length}`;
      }).join(", ") + ". Таамаг сонгоогүй нөлөөг буруу гэж тооцно.";
      const kList = [...kinds].map((k) => `${k.startsWith("no2") ? "NO₂" : isSy(k) ? "тариур" : "CoCl₂"}: ${KIND[k][1]}`).join("; ");
      verdict(X, "Ле Шательегийн зарчмын дүгнэлт", [
        [30, kinds.size >= 6 ? true : kinds.size / 6, `Туршсан нөлөө: ${kinds.size}/${MAIN.length} (≥ 6) — ${kList || "—"}`],
        [40, logs.length ? good / Math.max(4, logs.length) : 0, `Таамаг зөв: ${good}/${logs.length}${logs.length < 4 ? " (хамгийн багадаа 4 нөлөө)" : ""}`],
        [10, hasP && kpOk, `Тариур: шахах ба татах ${hasP ? "хийсэн" : "дутуу"}; одоо Qp = ${r4(s.Q, 3)} ≈ Kp(25 °C) = ${KP298} — даралт өөрчлөгдөхөд K тогтмол, зөвхөн найрлага шилжинэ`],
        [10, arOk, nA.length ? `Ar (V тогтмол): ${arOk ? "«шилжихгүй» гэж зөв таамагласан" : "таамаг буруу/сонгоогүй"} — нийт p ${nf(s.pg, 2)} → ${nf(s.pg + s.pAr, 2)} бар, ` +
          "парциал даралт хэвээр" : "Эзлэхүүн тогтмол үед инерт хий (Ar) нэмж «шилжихгүй» тохиолдлыг шалгаагүй"],
        [10, kinds.has("no2hot") && kinds.has("no2cold"), `NO₂/N₂O₄: 0 °C-т α = ${nf(tubeA(0) * 100, 1)} %, 80 °C-т ${nf(tubeA(80) * 100, 1)} % ` +
          `(Kp ${sci(KpT(0))} → ${sci(KpT(80))}) — ΔH > 0 тул халаахад →`],
      ], tail);
      X.step(5);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); t += dt; mvA.run(dt); mvB.run(dt);
      const kq = 1 - Math.exp(-dt / 3); no2.T += (no2.Tt - no2.T) * kq; co.T += (co.Tt - co.T) * kq;
      sy.a += (syA(sy.V) - sy.a) * (1 - Math.exp(-dt / 1.2));
      if (pend && t >= pend.due) evalPend();
      if (g10(dt)) {
        const v = render(); plotT += 0.1;
        if (plotT >= 0.5) { plotT = 0; X.plot(0, r4(t, 4), r4(v[0] * 100, 3)); X.plot(1, r4(t, 4), r4(v[1] * 100, 3)); X.plot(2, r4(t, 4), r4(v[2] * 100, 3)); }
      }
    },
    read: () => {
      const a = tubeA(no2.T), fb = coF(co), s = syP(), good = logs.filter((l) => l[1] === l[2] && l[1] > 0).length;
      return [
        ["NO₂ хоолой", nf(no2.T, 1), "°C"], ["α (N₂O₄ задрал)", nf(a * 100, 1), "%"], ["Kp (хоолой, T)", sci(KpT(no2.T), 3), "бар"],
        ["[Cl⁻] (CoCl₂)", nf(co.nCl / co.V, 2), "М"], ["[CoCl₄]²⁻ хувь", nf(fb * 100, 0), "%"], ["K (CoCl₂, T)", sci(KcoT(co.T), 3)],
        ["Тариур V", nf(sy.V, 0), "мл"], ["p (тариур, нийт)", nf(s.pg + s.pAr, 2), "бар"], ["p(Ar)", nf(s.pAr, 2), "бар"], ["Qp / Kp", `${r4(s.Q, 3)} / ${r4(KpT(25), 3)}`],
        ["Таамаг зөв", `${good}/${logs.length}`],
      ];
    },
    busy: () => !!pend || mvA.busy() || mvB.busy(),
    snap: () => ({
      t: r4(t, 7), no2: { T: r4(no2.T, 6), Tt: no2.Tt, pl: no2.pl }, co: { nCo: co.nCo, nCl: r4(co.nCl, 6), V: co.V, T: r4(co.T, 6), Tt: co.Tt, pl: co.pl, ag: r4(co.ag, 5) },
      sy: { V: sy.V, a: r4(sy.a, 7), ar: sy.ar }, pend: pend && { k: pend.k, p: pend.pred, b: pend.b, d: r4(pend.due - t, 5) }, logs,
    }),
    load(s) {
      if (!isObj(s)) return; t = num(s.t, 0, 1e7, 0); mvA.clear(); mvB.clear(); const PL = ["rack", "hot", "cold"];
      const a = isObj(s.no2) ? s.no2 : {}, b = isObj(s.co) ? s.co : {}, c = isObj(s.sy) ? s.sy : {};
      no2 = { T: num(a.T, -5, 90, 25), Tt: oneOf(a.Tt, [0, 25, 80], 25), pl: oneOf(a.pl, PL, "rack") };
      co = { nCo: num(b.nCo, 0.1, 5, 1), nCl: num(b.nCl, 0, 500, 26), V: num(b.V, 1, 25, 7), T: num(b.T, -5, 90, 25), Tt: oneOf(b.Tt, [0, 25, 80], 25), pl: oneOf(b.pl, PL, "rack"),
        ag: num(b.ag, 0, 500, 0) };
      sy = { V: oneOf(c.V, [20, 40, 60, 80, 100], 60), a: num(c.a, 0.001, 0.999, syA(60)), ar: oneOf(c.ar, [0, 0.5, 1, 1.5, 2], 0) };
      const q = s.pend;
      pend = isObj(q) && KK.includes(q.k) ? { k: q.k, pred: oneOf(q.p, PR, ""), b: num(q.b, 0, 1, 0), due: t + num(q.d, 0, 20, 0) } : null;
      logs = lim(s.logs, 60).filter((l) => Array.isArray(l) && l.length >= 3)
        .map((l) => [Math.round(num(l[0], 0, KK.length - 1, 0)), Math.round(num(l[1], 0, 3, 0)), Math.round(num(l[2], 0, 3, 3))]);
      tA.position.set(...at("no2", no2.pl)); tB.position.set(...at("co", co.pl)); setChart(); render();
    },
    dispose() {},
  };
  return I;
};

/* ======================= kc — Fe³⁺ + SCN⁻ ⇌ FeSCN²⁺: колориметрээр Kc, температур; Kp = Kc·(RT)^Δn ======================= */
M.kc = (X) => {
  const P = X.p, K25 = 140, DHK = -20000, EPS = 4700, RB = 0.08314, RA = 0.08206;
  const KT = (Tc) => K25 * Math.exp(-DHK / RG * (1 / (Tc + K0) - 1 / 298.15)), LAM = { 447: 1, 470: 0.86, 565: 0.12 };
  // хоолой: b — тэг (0.5 М HNO₃); s1–s5 — стандарт (20.0 мл 0.200 М Fe³⁺ + 0.5i мл 0.00200 М SCN⁻ → 25.0 мл); m1–m5 — холимог (5.00 мл 0.00200 М Fe³⁺ + i мл SCN⁻ → 10.0 мл)
  const KEYS = ["b", "s1", "s2", "s3", "s4", "s5", "m1", "m2", "m3", "m4", "m5"];
  const nom = (k) => (k === "b" ? { F: 0, S: 0, v: 0 } : k[0] === "s" ? { F: 0.16, S: 4e-5 * +k[1], v: 0.5 * +k[1] } : { F: 1e-3, S: 2e-4 * +k[1], v: +k[1] });
  const NAME = (k) => (k === "b" ? "Тэг" : k[0] === "s" ? "Стандарт " + k[1] : "Холимог " + k[1]);
  // хийн урвал: [тэгшитгэл, Δn, K°(298 К, ΔG°f-ээс), ΔH°, кЖ/моль] — K(T)-г ван-т Гоффоор (ΔH° тогтмол гэж, ойролцоо)
  const GAS = {
    no2: ["N₂O₄(г) ⇌ 2NO₂(г)", 1, 0.148, 57.2], nh3: ["N₂(г) + 3H₂(г) ⇌ 2NH₃(г)", -2, 5.8e5, -92.2],
    hi: ["H₂(г) + I₂(г) ⇌ 2HI(г)", 0, 609, -9.4], so3: ["2SO₂(г) + O₂(г) ⇌ 2SO₃(г)", -1, 7.5e24, -197.8],
  };
  const GK = Object.keys(GAS), KpOf = (g, Tk) => g[2] * Math.exp(-g[3] * 1000 / RG * (1 / Tk - 1 / 298.15)), KcOf = (g, Tk) => KpOf(g, Tk) / (RB * Tk) ** g[1];
  // Стьюдентийн t (95 %, хоёр талт) — n − 1 чөлөөний зэрэг
  const T95 = [NaN, 12.71, 4.30, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26], t95 = (n) => (n >= 2 ? T95[Math.min(n - 1, 9)] || 2.0 : NaN);
  let sd = 1, er = {}, zeroL = 0, meas = [], kpTry = [], busyT = 0, dirty = true, uiKey = "";
  const g8 = gate(8), mv = mover();
  // тэнцвэрийн [FeSCN²⁺] = x: K·x² − (K(F + S) + 1)·x + K·F·S = 0 (бага язгуур); e — пипеткийн алдаа (seed)
  const eqX = (k, Tc) => {
    const n = nom(k), e = er[k] || [1, 1], F = n.F * e[0], S = n.S * e[1], K = KT(Tc); if (!(S > 0)) return 0;
    const b = K * (F + S) + 1; return (b - Math.sqrt(Math.max(0, b * b - 4 * K * K * F * S))) / (2 * K);
  };
  const Atrue = (k, Tc, lam) => EPS * (LAM[lam] || 1) * eqX(k, Tc);
  // сорьц бүрийн пипеткийн алдаа (Fe³⁺, SCN⁻; ±0.4 %) — seed-ээс, хамтрагчид ижил
  const seedErr = () => { const r = rng(sd ^ 0x1B873593); er = {}; for (const k of KEYS) er[k] = [1 + 0.004 * r.g(), 1 + 0.004 * r.g()]; };

  /* ---- 3D ---- */
  const cx = -3.8, cz = -0.5, cy = 1.0;
  const cm = X.device({ w: 2.6, h: cy, d: 1.9, color: "#e9edf3", screen: { w: 1.7, h: 0.42, y: 0.66, px: 320 }, label: "Колориметр · термостат", labelY: 0.2 });
  X.add(cm.g, cx, 0, cz); X.tag(cm.g, "LED колориметр (447 / 470 / 565 нм), термостаттай кюветийн суурь");
  X.add(X.box(0.5, 0.06, 0.5, "#111827"), cx + 0.6, cy, cz - 0.2);
  const cuv = cuvette(X, "#fef3c7"); X.add(cuv.g, cx + 0.6, cy + 0.04, cz - 0.2); X.tag(cuv.g, "Кювет l = 1.00 см");
  const rkS = X.rack(6, { gap: 0.5 }), rkM = X.rack(5, { gap: 0.5 }); X.add(rkS.g, -0.9, 0, 1.4); X.add(rkM.g, 2.5, 0, 1.4);
  X.tag(rkS.g, "Тэг ба стандартууд (Fe³⁺ их илүүдэл → бүх SCN⁻ FeSCN²⁺ болно)"); X.tag(rkM.g, "Тэнцвэрийн холимгууд (Fe³⁺ 1.00·10⁻³ М + SCN⁻ хувьсах)");
  const slot = (k) => { const i = KEYS.indexOf(k); return i < 6 ? [-0.9 + rkS.slots[i][0], 0.08, 1.4] : [2.5 + rkM.slots[i - 6][0], 0.08, 1.4]; };
  const TB = {};
  KEYS.forEach((k) => {
    const v = X.vessel("tube", { r: 0.13, h: 1.05, color: "#fef3c7", op: 0.7, level: 0.6 }); X.add(v.g, ...slot(k)); TB[k] = v;
    X.tag(v.g, `${NAME(k)} — дарж сонгоно`, () => { X.setParam("smp", k); dirty = true; render(); });
    const s = slot(k); X.add(X.text(k === "b" ? "0" : k[0] === "s" ? k[1] : "C" + k[1], { w: k[0] === "m" ? 0.3 : 0.2, size: 60, color: "#0f172a" }), s[0], 0.14, s[2] + 0.4);
  });
  const arrowM = X.add(new T.Mesh(new T.ConeGeometry(0.1, 0.24, 14), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, 1.6, 0); arrowM.rotation.x = Math.PI;
  bottle(X, "Fe³⁺ 0.2 М", "#b45309", -5.8, -2.4, { tag: "Fe(NO₃)₃ 0.200 М (0.5 М HNO₃-д)" }); bottle(X, "Fe³⁺ 2 мМ", "#d97706", -4.9, -2.5, { tag: "Fe(NO₃)₃ 0.00200 М (0.5 М HNO₃-д)" });
  bottle(X, "KSCN 2 мМ", "#0f766e", -4.0, -2.4, { tag: "KSCN 0.00200 М" }); bottle(X, "HNO₃", "#e0f2fe", -3.1, -2.5, { amber: false, tag: "HNO₃ 0.5 М (тэг, шингэрүүлэгч)" });
  const mon = X.monitor({ w: 3.9, h: 2.45 }); X.add(mon.g, 4.4, 0, -1.4, -0.42); X.tag(mon.g, "Компьютер — калибровк ба Kc");
  const lbA = X.label("", [cx + 0.6, 2.0, cz - 0.2], { cls: "big" });

  /* ---- загвар ---- */
  // калибровк: стандарт бүрийн сүүлийн хэмжилт (тухайн λ) → [FeSCN²⁺] мкМ ба A-ийн шулуун
  const calib = (lam = +P.lam) => {
    const m = new Map(); for (const q of meas) if (KEYS[q[0]][0] === "s" && q[2] === lam) m.set(q[0], [nom(KEYS[q[0]]).S * 1e6, q[3]]);
    const pts = [...m.values()]; return { pts, f: pts.length >= 2 ? X.linfit(pts) : null };
  };
  // ICE: x = (A − b)/(ε·l) → Kc = x/((F − x)(S − x))
  const kcOf = (q, f) => {
    if (!f || !(f.a > 0)) return NaN;
    const n = nom(KEYS[q[0]]), x = (q[3] - f.b) / f.a * 1e-6, Fe = n.F - x, S = n.S - x; return x > 0 && Fe > 0 && S > 0 ? x / (Fe * S) : NaN;
  };
  // холимог × температур бүрийн сүүлийн Kc → [T, Kc, түлхүүрийн индекс]
  const mixes = (lam = +P.lam) => {
    const f = calib(lam).f, m = new Map(); for (const q of meas) if (KEYS[q[0]][0] === "m" && q[2] === lam) m.set(q[0] + "|" + q[1], [q[1], kcOf(q, f), q[0]]);
    return [...m.values()].filter((v) => Number.isFinite(v[1]));
  };
  function measure() {
    if (mv.busy()) { X.note("Кювет зөөгдөж байна", true); return; }
    const k = P.smp, lam = +P.lam, Tc = +P.T, i = KEYS.indexOf(k), r = rng((sd + 131 * (meas.length + 1)) >>> 0);
    // заалт = жинхэнэ A + тэглээгүй үеийн шилжилт (0.045, сургалтын) + фотодиодын шуугиан (σ = 0.003)
    const A = Atrue(k, Tc, lam) + (zeroL === lam ? 0 : 0.045) + r.g() * 0.003;
    const q = [i, Tc, lam, r4(A, 4), zeroL === lam ? 1 : 0]; meas.push(q); if (meas.length > 80) meas.shift();
    if (k === "b") { zeroL = lam; meas.pop(); X.note(`Тэг тохирууллаа (${lam} нм): A(тэг) = 0.000`); X.step(0); }
    else {
      const n = nom(k), f = calib(lam).f, kc = k[0] === "m" ? kcOf(q, f) : NaN;
      X.row([NAME(k), n.v, n.F, r4(n.S, 3), lam, Tc, r4(A, 3), k[0] === "s" ? r4(n.S, 3) : f ? r4((A - f.b) / f.a * 1e-6, 3) : "—", Number.isFinite(kc) ? r4(kc, 3) : "—"]);
      if (k[0] === "s") { X.step(1); setChart(); if (calib(lam).pts.length >= 4) X.step(2); }
      else { X.step(3); if (!f) X.note("Калибровк алга (≥ 2 стандарт энэ λ-д) — Kc тооцогдсонгүй", true); if (mixes().length >= 4) X.step(4); }
    }
    cuvFill(k); kpUI(); if (P.gr === "vh") setChart(); dirty = true; X.sync();
  }
  function cuvFill(k) { busyT = 0.9; mv.go(cuv.g, [cx + 0.6, cy + 0.9, cz - 0.2], 0.3, 0); mv.go(cuv.g, [cx + 0.6, cy + 0.04, cz - 0.2], 0.5, 0); cuv.k = k; }
  const tubeHex = (k, Tc) => { const A = EPS * eqX(k, Tc); return mix(k[0] === "s" ? "#fde68a" : "#fef3c7", "#b91c1c", A / 0.55); };
  // сүүлийн тэнцвэрийн холимгийн ICE хүснэгт (сонгосон λ-ийн калибровкоор) — зөвхөн тоон утга
  function iceHTML() {
    const lam = +P.lam, f = calib(lam).f, q = [...meas].reverse().find((v) => KEYS[v[0]][0] === "m" && v[2] === lam);
    if (!q) return `<div style="font-size:13px;color:#64748b">ICE хүснэгт: тэнцвэрийн холимог (C1–C5) хэмжихэд энд гарна.</div>`;
    if (!f || !(f.a > 0)) return `<div style="font-size:13px;color:#b91c1c">ICE хүснэгт: ${lam} нм-д калибровк (≥ 2 стандарт) хэрэгтэй.</div>`;
    const n = nom(KEYS[q[0]]), x = (q[3] - f.b) / f.a * 1e-6, kc = kcOf(q, f), td = "padding:2px 6px;border-bottom:1px solid #e2e8f0;text-align:right";
    const row = (h, a, b, c) => `<tr><th style="text-align:left;padding:2px 6px">${h}</th><td style="${td}">${a}</td><td style="${td}">${b}</td><td style="${td}">${c}</td></tr>`;
    return `<div style="font-weight:800;margin-bottom:2px">ICE — ${NAME(KEYS[q[0]])} (${q[1]} °C, A = ${q[3].toFixed(3)})</div>` +
      `<table style="border-collapse:collapse;font-size:13px;width:100%"><tr><th></th><th style="text-align:right">Fe³⁺</th><th style="text-align:right">SCN⁻</th>` +
      `<th style="text-align:right">FeSCN²⁺</th></tr>` + row("I", sci(n.F), sci(n.S), "0") + row("C", "−" + sci(x), "−" + sci(x), "+" + sci(x)) +
      row("E", sci(n.F - x), sci(n.S - x), sci(x)) + `</table><div style="font-size:13px;margin:2px 0 8px">x = (A − b)/(ε·l) = (${q[3].toFixed(3)} − ${nf(f.b, 3)})/${nf(f.a * 1e6, 0)}; ` +
      `<b>Kc = ${Number.isFinite(kc) ? nf(kc, 0) : "—"}</b></div>`;
  }
  function kpUI() {
    const g = GAS[P.gas] || GAS.no2, Tk = +P.Tg, Kc = KcOf(g, Tk), last = kpTry[kpTry.length - 1];
    const key = P.gas + "|" + Tk + "|" + kpTry.length + "|" + meas.length + "|" + P.lam; if (key === uiKey) return; uiKey = key;
    const lg = last ? GAS[GK[last[0]]] : null,
      msg = !last ? "" : last[2] ? `<span style="color:#15803d;font-weight:700">✓ Зөв: ${esc(lg[0])}, ${last[1]} К — Kp = ${sci(last[3], 3)}${last[2] === 2 ? " (атм-аар)" : " бар"}</span>`
      : `<span style="color:#b91c1c;font-weight:700">✗ Буруу (${sci(last[3], 3)}) — Δn, R-ийн нэгж, зэргийг шалгана уу</span>`;
    const box = X.ui(iceHTML() + `<div style="font-weight:800;margin-bottom:4px">Хийн урвал: Kp = Kc·(RT)<sup>Δn</sup></div>` +
      `<div style="font-size:13px">${esc(g[0])}; T = ${Tk} К; <b>Kc = ${esc(sci(Kc, 3))}</b> (моль/л-ээр). R = 0.08314 л·бар/(моль·К); Δn = хийн бүтээгдэхүүний моль − урвалжийн моль.</div>` +
      `<label style="display:flex;gap:6px;align-items:center;margin-top:6px;font-size:13px">Kp (бар) = ` +
      `<input data-kp type="text" inputmode="decimal" autocomplete="off" placeholder="ж: 3.1e-2" style="width:9em;padding:4px 6px;border:1px solid #cbd5e1;border-radius:6px"></label>` +
      `<button type="button" class="lab-mini" data-kpchk style="margin-top:6px">Шалгах</button><div style="font-size:13px;margin-top:4px">${msg}</div>`);
    const b = box.querySelector("[data-kpchk]"), inp = box.querySelector("[data-kp]"); if (b) b.onclick = () => kpCheck(inp ? inp.value : "");
    if (inp) inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); kpCheck(inp.value); } };
  }
  function kpCheck(str) {
    // хэрэглэгчийн оруулга: зай, таслал, юникод хасах, «·10^» бичлэгийг JS тоо болгоно (зөвхөн parseFloat — HTML-д буцааж бичихгүй)
    const s = String(str || "").trim().replace(/\s+/g, "").replace(/,/g, ".").replace(/[−–]/g, "-").replace(/[·×x*]10\^?/i, "e"), v = parseFloat(s);
    if (!Number.isFinite(v) || v <= 0) { X.note("Kp-ийн утгыг тоогоор оруулна уу (ж: 1.5e-3)", true); return; }
    const g = GAS[P.gas] || GAS.no2, Tk = +P.Tg, Kc = KcOf(g, Tk), kb = Kc * (RB * Tk) ** g[1], ka = Kc * (RA * Tk) ** g[1];
    const res = Math.abs(v / kb - 1) <= 0.03 ? 1 : Math.abs(v / ka - 1) <= 0.03 ? 2 : 0;
    kpTry.push([GK.indexOf(P.gas), Tk, res, r4(v, 4)]); if (kpTry.length > 20) kpTry.shift(); X.step(5);
    const ok1 = res === 1 ? `Зөв: Kp = ${sci(kb, 3)} бар (Δn = ${g[1]})` : `Зөв (атм-аар, R = 0.08206): Kp = ${sci(ka, 3)} атм; бараар ${sci(kb, 3)} бар (Δn = ${g[1]})`;
    X.note(res ? ok1 : `Буруу — Δn = ${g[1] > 0 ? "+" : ""}${g[1]}; Kp = Kc·(RT)^Δn`, !res); uiKey = ""; kpUI(); X.sync();
  }
  function render() {
    const Tc = +P.T, k = P.smp, lam = +P.lam;
    KEYS.forEach((q) => TB[q].setColor(q === "b" ? "#f8fafc" : tubeHex(q, Tc), q === "b" ? 0.25 : 0.75));
    const s = slot(k); arrowM.position.set(s[0], 1.38, s[2]);
    const ck = cuv.k || "b"; paint(cuv.lm, ck === "b" ? "#f8fafc" : tubeHex(ck, Tc), ck === "b" ? 0.25 : 0.8);
    const last = meas[meas.length - 1];
    cm.scr.set([`A = ${last ? last[3].toFixed(3) : "0.000"}`, `${lam} нм · ${Tc} °C`]); lbA.set(`${NAME(k)}${last ? " · A = " + last[3].toFixed(3) : ""}`);
    if (!dirty) return; dirty = false;
    const c = mon.ctx, W = mon.W, H = mon.H, cb = calib(), mx = mixes(), ksv = mx.filter((v) => v[0] === Tc).map((v) => v[1]);
    mg(c, 0, 0, W / 2, H, {
      x0: 0, x1: 220, y0: 0, y1: Math.max(1.0, ...cb.pts.map((p) => p[1])) * 1.08, xl: "[FeSCN²⁺], мкМ", yl: "A",
      ttl: cb.f ? `ε = ${nf(cb.f.a * 1e6, 0)}, R² = ${cb.f.r2.toFixed(4)}` : "Калибровк (стандартууд)", ser: [{ pts: cb.pts, c: "#fbbf24", dot: true, r: 7 }], fit: cb.f,
    });
    const bp = mx.map((v, i) => [i + 1, v[1]]), m = mean(ksv), u = ksv.length >= 2 ? t95(ksv.length) * rsd(ksv) * m / Math.sqrt(ksv.length) : NaN;
    mg(c, W / 2, 0, W / 2, H, {
      x0: 0, x1: Math.max(6, bp.length + 1), y0: 0, y1: Math.max(300, ...bp.map((p) => p[1])) * 1.1, xl: "Хэмжилт №", yl: "Kc",
      ttl: Number.isFinite(m) ? `Kc (${Tc} °C) = ${nf(m, 0)}${Number.isFinite(u) ? " ± " + nf(u, 0) : ""}` : "Тэнцвэрийн тогтмол Kc", tc: "#fca5a5",
      ser: [{ pts: bp, c: "#f87171", dot: true, r: 8 }], hl: Number.isFinite(m) ? [{ y: m, c: "#fca5a5" }] : [],
    });
    mon.refresh();
  }

  const I = {
    title: "Тэнцвэрийн тогтмол: Fe³⁺ + SCN⁻ ⇌ FeSCN²⁺ (колориметр), Kp ↔ Kc",
    goal: "Fe³⁺-ийн их илүүдэлтэй <b>стандартаар</b> FeSCN²⁺-ийн Бэрийн хуулийн калибровк хийж, янз бүрийн SCN⁻ агуулсан <b>тэнцвэрийн холимгуудын</b> шингээлтээс " +
      "[FeSCN²⁺]<sub>тэнц</sub>-ийг олох; ICE хүснэгтээр <b>Kc</b>-г тооцож тогтмол болохыг шалгах; термостатаар температурыг өөрчилж <b>Kc(T)</b>-ийн хамаарлаар урвалын дулааны " +
      "тэмдгийг тогтоох; хийн урвалд <b>Kp = Kc·(RT)<sup>Δn</sup></b> хувиргалт хийх.",
    kit: ["LED колориметр 447/470/565 нм, термостаттай суурь (15–45 °C)", "Кювет l = 1.00 см", "Fe(NO₃)₃ 0.200 М ба 0.00200 М (0.5 М HNO₃-д)", "KSCN 0.00200 М", "HNO₃ 0.5 М (тэг, шингэрүүлэгч)",
      "Бюретк, хэмжүүрийн пипетк, сорьц 11", "Компьютер — калибровк, Kc"],
    theory: "<p><b>Fe³⁺ + SCN⁻ ⇌ FeSCN²⁺</b> (улаан, λ<sub>max</sub> ≈ 447 нм, ε ≈ 4.7·10³ л/(моль·см)). <b>Стандарт:</b> [Fe³⁺] = 0.160 М ≫ [SCN⁻] тул бараг бүх SCN⁻ комплекс болно → " +
      "[FeSCN²⁺] ≈ [SCN⁻]₀ (Ле Шателье). A = ε·l·c шулууны налалт = ε·l.</p>" +
      "<p><b>Холимог (ICE):</b> I — [Fe³⁺]₀ = 1.00·10⁻³ М, [SCN⁻]₀ = 2.00·10⁻⁴·i М; C — −x, −x, +x; E — x = (A − b)/(ε·l). <b>Kc = x/(([Fe³⁺]₀ − x)([SCN⁻]₀ − x))</b> — холимог бүрт " +
      "ижил байх ёстой. Халаахад Kc буурвал урвал экзотерм (ΔH &lt; 0). <b>Ван-т Гофф:</b> ln Kc = −ΔH°/(R·T) + ΔS°/R — ln Kc–1/T шулууны налалт = −ΔH°/R.</p>" +
      "<p><b>Хийн урвал:</b> Kp = Kc·(RT)<sup>Δn</sup>, R = 0.08314 л·бар/(моль·К) (бараар), Δn = Σν(хий, бүтээгдэхүүн) − Σν(хий, урвалж). Загварын Kc(25 °C) = 140, ΔH° = −20 " +
      "кЖ/моль, пипеткийн ±0.4 %, тэглээгүй үеийн +0.045 шилжилт — <i>сургалтын утга</i> (ионы хүчнээс хамаардаг; хэвлэлд Kc ≈ 100–300). Хийн урвалын K°(298) нь ΔG°f-ээс, бусад T-д " +
      "ΔH° тогтмол гэсэн ойролцоо тооцоо.</p>",
    safety: "HNO₃ (0.5 М) ба Fe(NO₃)₃-ийн хүчиллэг уусмал арьс, нүд цочроодог — хамгаалах шил, бээлий. KSCN хүчтэй хүчилтэй урвалд орж хортой хий (HCN, H₂S) ялгаруулж болзошгүй тул " +
      "концентрацитай хүчилтэй холихгүй. Кюветийг гөлгөр талаар нь бариад, дээж бүрийн өмнө тухайн уусмалаар зайлна. Хаягдлыг металлын хаягдлын саванд.",
    steps: ["Тэг уусмалаар (0.5 М HNO₃) колориметрийг сонгосон λ-д тэглэнэ", "Стандартуудыг (1–5) хэмжиж калибровкийн шулуун байгуулна", "Калибровкийн R² ≥ 0.995, ε-г шалгана",
      "Тэнцвэрийн холимгуудыг (C1–C5) хэмжиж ICE-ээр Kc тооцно", "Kc тогтмол эсэхийг шалгаж, температурыг өөрчилж давтана", "Хийн урвалын Kp = Kc·(RT)^Δn дасгалыг хийж дүгнэнэ"],
    params: [
      { k: "smp", n: "Сорьц", opts: KEYS.map((k) => [k, NAME(k) + (k === "b" ? " (0.5 М HNO₃)" : k[0] === "s" ? ` (SCN⁻ ${nom(k).v} мл)` : ` (SCN⁻ ${nom(k).v} мл)`)]), v: "b" },
      { k: "lam", n: "Долгионы урт (LED)", opts: [[447, "447 нм (цэнхэр)"], [470, "470 нм"], [565, "565 нм (ногоон)"]], v: 447 },
      { k: "T", n: "Кюветийн температур", u: "°C", min: 15, max: 45, step: 5, v: 25 },
      { k: "gr", n: "График", opts: [["cal", "Калибровк A–[FeSCN²⁺]"], ["vh", "ln Kc – 1000/T (ван-т Гофф)"]], v: "cal" },
      { k: "gas", n: "Kp дасгал: урвал", opts: GK.map((k) => [k, GAS[k][0]]), v: "no2" },
      { k: "Tg", n: "Kp дасгал: температур", opts: [[298, "298 К"], [400, "400 К"], [500, "500 К"], [700, "700 К"]], v: 400 },
    ],
    actions: [{ k: "meas", n: "Хэмжих (тэг сонгосон бол — тэглэх)", icon: "eye", pri: true }, { k: "next", n: "Дараагийн сорьц", icon: "arrow" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "[FeSCN²⁺], мкМ", y: "A", type: "scatter", fit: true, series: [{ n: "Стандарт" }] },
    cols: ["Сорьц", "V(SCN⁻), мл", "[Fe³⁺]₀, М", "[SCN⁻]₀, М", "λ, нм", "T, °C", "A", "[FeSCN²⁺], М", "Kc"],
    view: { pos: [0.1, 5.2, 11.8], target: [-0.1, 1.1, -0.2] },
    reset() {
      sd = newSeed(); seedErr(); zeroL = 0; meas = []; kpTry = []; cuv.k = "b"; mv.clear(); cuv.g.position.set(cx + 0.6, cy + 0.04, cz - 0.2); uiKey = "";
      X.result(null); setChart(); kpUI(); dirty = true; render();
    },
    onParam(k) { if (k === "lam" || k === "gr") setChart(); if (k === "gas" || k === "Tg" || k === "lam") kpUI(); dirty = true; render(); },
    onAction(k) {
      if (k === "meas") measure();
      else if (k === "next") { X.setParam("smp", KEYS[(KEYS.indexOf(P.smp) + 1) % KEYS.length]); dirty = true; render(); }
      else if (k === "chk") I.grade();
    },
    grade() {
      const lam = +P.lam, cb = calib(lam), mx = mixes(lam), Ts = [...new Set(mx.map((v) => v[0]))], z = meas.length > 0 && meas.some((q) => q[4] === 1);
      let bestT = 25, bk = []; for (const T0 of Ts) { const ks = mx.filter((v) => v[0] === T0).map((v) => v[1]); if (ks.length > bk.length) { bk = ks; bestT = T0; } }
      const km = mean(bk), kr = KT(bestT), kOk = bk.length >= 3 && Math.abs(km / kr - 1) <= 0.15 && rsd(bk) <= 0.15;
      const kU = bk.length >= 2 ? t95(bk.length) * rsd(bk) * km / Math.sqrt(bk.length) : NaN; // дундажийн 95 %-ийн итгэх завсар
      const vh = vHoff(lam), tm = vh.tm, dHk = vh.dH / 1000;
      const tOk = tm.length >= 2 && tm[tm.length - 1][1] < tm[0][1] && Math.abs(dHk / (DHK / 1000) - 1) <= 0.4;
      const kp = kpTry.filter((q) => q[2] > 0), lams = [447, 470, 565].map((l) => [l, calib(l).f]).filter((v) => v[1] && v[1].a > 0);
      // стандартад SCN⁻ бүрэн хувирдаггүй: φ = K[Fe³⁺]/(1 + K[Fe³⁺]) → жинхэнэ ε·l = налалт/φ, x′ = φ·x → засварласан Kc′ (нэг давталт)
      const phi = km > 0 ? km * 0.16 / (1 + km * 0.16) : NaN, fc = cb.f, kc2 = [];
      if (fc && fc.a > 0 && phi > 0) {
        const m = new Map(); for (const q of meas) if (KEYS[q[0]][0] === "m" && q[2] === lam && q[1] === bestT) m.set(q[0], q);
        for (const q of m.values()) { const n = nom(KEYS[q[0]]), x = (q[3] - fc.b) / fc.a * 1e-6 * phi; if (x > 0 && n.F > x && n.S > x) kc2.push(x / ((n.F - x) * (n.S - x))); }
      }
      const tail = (kc2.length ? `Стандартын хувирлын засвар (φ = ${nf(phi * 100, 1)} %): Kc′ = ${nf(mean(kc2), 0)} (загвар ${nf(kr, 0)}). ` : "") +
        (lams.length >= 2 ? `Долгионы урт: ε·l — ${lams.map((v) => `${v[0]} нм: ${nf(v[1].a * 1e6, 0)}`).join(", ")} л/моль; мэдрэмж (налалт) хамгийн их λ-д ` +
          "ижил шуугианд [FeSCN²⁺] ба Kc-ийн харьцангуй алдаа хамгийн бага тул λ_max-аар хэмжинэ."
          : "Долгионы урт: 2+ λ-д калибровк хийж мэдрэмжийг (ε·l) харьцуулбал λ_max сонгох үндэслэл гарна.");
      verdict(X, "Тэнцвэрийн тогтмолын дүгнэлт", [
        [10, z, z ? `Тэглэсэн (${zeroL} нм)` : "Тэглэлгүйгээр хэмжсэн — бүх A-д шилжилт орно"],
        [20, cb.pts.length >= 4 && !!cb.f && cb.f.r2 >= 0.995,
          cb.f ? `Калибровк ${lam} нм: ${cb.pts.length} стандарт, ε·l = ${nf(cb.f.a * 1e6, 0)} л/моль (лавлах ≈ ${nf(EPS * (LAM[lam] || 1), 0)}), R² = ${nf(cb.f.r2, 4)}` : "Калибровк хийгээгүй (≥ 4 стандарт)"],
        [15, mx.length >= 4 ? true : mx.length / 4, `Тэнцвэрийн холимог хэмжсэн: ${mx.length} (≥ 4)`],
        [20, kOk, bk.length ? `Kc (${bestT} °C) = <b>${nf(km, 0)}${Number.isFinite(kU) ? " ± " + nf(kU, 0) : ""}</b> (95 %, n = ${bk.length}), RSD ${nf(rsd(bk) * 100, 1)} % — ` +
          `загвар ${nf(kr, 0)} (зөрүү ${nf(Math.abs(km / kr - 1) * 100, 1)} %; ` +
          "стандартад 100 % хувирал гэж үзсэн систем алдаа ≈ 3–4 %)" : "Kc тооцоогүй"],
        [20, kp.length > 0, kp.length ? `Kp хувиргалт зөв: ${kp.length} удаа (${kp.map((q) => GAS[GK[q[0]]][0] + ", " + q[1] + " К").slice(-2).join("; ")})` : "Kp = Kc·(RT)^Δn дасгалыг зөв бодоогүй"],
        [15, tOk, tm.length >= 2 ? `Kc(T): ${tm.map((v) => `${v[0]} °C — ${nf(v[1], 0)}`).join(", ")}; ван-т Гофф: ΔH° = ${nf(dHk, 1)} кЖ/моль (загвар ${DHK / 1000}) → ` +
          (tOk ? "халаахад Kc буурна: экзотерм ✓" : "чиглэл/хэмжээ тогтоогдсонгүй — T-ийн мужийг өргөсгөнө") : "2+ температурт Kc хэмжээгүй"],
      ], tail);
      X.step(5);
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); mv.run(dt); if (busyT > 0) busyT -= dt; if (g8(dt)) render(); },
    read: () => {
      const last = meas[meas.length - 1], cb = calib(), mx = mixes(), ks = mx.filter((v) => v[0] === +P.T).map((v) => v[1]);
      const lk = [...meas].reverse().find((q) => KEYS[q[0]][0] === "m" && q[2] === +P.lam), kc = lk ? kcOf(lk, cb.f) : NaN, vh = vHoff();
      return [
        ["Сорьц", NAME(P.smp)], ["Тэглэсэн", zeroL ? zeroL + " нм" : "үгүй"], ["Сүүлийн A", last ? last[3].toFixed(3) : "—"],
        ["ε·l (калибровк)", cb.f ? nf(cb.f.a * 1e6, 0) : "—", "л/моль"], ["Сүүлийн Kc", Number.isFinite(kc) ? nf(kc, 0) : "—"],
        [`Kc дундаж (${P.T} °C)`, ks.length ? nf(mean(ks), 0) : "—"], ["Kp дасгал", `${kpTry.filter((q) => q[2] > 0).length}/${kpTry.length} зөв`],
        ["ΔH° (ван-т Гофф)", Number.isFinite(vh.dH) ? nf(vh.dH / 1000, 1) : "—", "кЖ/моль"],
      ];
    },
    busy: () => busyT > 0,
    snap: () => ({ sd, z: zeroL, meas, kp: kpTry, ck: cuv.k || "b" }),
    load(s) {
      if (!isObj(s)) return;
      sd = num(s.sd, 1, 4294967295, 1) >>> 0; seedErr(); zeroL = oneOf(s.z, [0, 447, 470, 565], 0); cuv.k = oneOf(s.ck, KEYS, "b");
      meas = lim(s.meas, 80).filter((q) => Array.isArray(q) && q.length >= 5)
        .map((q) => [Math.round(num(q[0], 0, 10, 0)), num(q[1], 0, 60, 25), oneOf(q[2], [447, 470, 565], 447), num(q[3], -1, 5, 0), q[4] ? 1 : 0]);
      kpTry = lim(s.kp, 20).filter((q) => Array.isArray(q) && q.length >= 4)
        .map((q) => [Math.round(num(q[0], 0, GK.length - 1, 0)), oneOf(q[1], [298, 400, 500, 700], 400), Math.round(num(q[2], 0, 2, 0)), num(q[3], 0, 1e40, 0)]);
      mv.clear(); cuv.g.position.set(cx + 0.6, cy + 0.04, cz - 0.2); busyT = 0; uiKey = ""; setChart(); kpUI(); dirty = true; render();
    },
    dispose() {},
  };
  // ван-т Гофф: температур бүрийн дундаж Kc → ln Kc–1/T налалт = −ΔH°/R
  function vHoff(lam = +P.lam) {
    const mx = mixes(lam), Ts = [...new Set(mx.map((v) => v[0]))].sort((a, b) => a - b);
    const tm = Ts.map((T0) => [T0, mean(mx.filter((v) => v[0] === T0).map((v) => v[1]))]).filter((v) => v[1] > 0);
    const pts = tm.map((v) => [1000 / (v[0] + K0), Math.log(v[1])]), f = pts.length >= 2 ? X.linfit(pts) : null;
    return { tm, pts, f, dH: f ? -f.a * RG * 1000 : NaN }; // x = 1000/T тул ΔH° = −налалт·R·1000 (Ж/моль)
  }
  function setChart() {
    if (P.gr === "vh") {
      const v = vHoff(); X.chartCfg({ x: "1000/T, К⁻¹", y: "ln Kc", type: "scatter", fit: true, series: [{ n: "Kc (дундаж)", c: "#7c3aed" }] });
      X.plotSet(0, v.pts.map((p) => [r4(p[0], 5), r4(p[1], 5)])); return;
    }
    const cb = calib(); X.chartCfg({ x: "[FeSCN²⁺], мкМ", y: `A (${P.lam} нм)`, type: "scatter", fit: true, series: [{ n: "Стандарт", c: "#b91c1c" }] });
    X.plotSet(0, cb.pts.map((p) => [r4(p[0], 4), p[1]]));
  }
  return I;
};

/* ======================= ka — сул хүчил/суурь: pH-аар Ka, Kb, α; Оствальд; Ka·Kb = K_w ======================= */
M.ka = (X) => {
  const P = X.p, CS = [0.1, 0.05, 0.01, 0.005, 0.001], NMOL = 60, CARRY = 0.03;
  // [томьёо, төрөл (a — хүчил, b — суурь), K (25 °C, лавлах), нэр]
  const SUB = {
    ac: ["CH₃COOH", "a", 1.75e-5, "цууны хүчил"], fo: ["HCOOH", "a", 1.77e-4, "шоргоолжны хүчил"], nh: ["NH₃", "b", 1.78e-5, "аммиак"],
    na: ["CH₃COONa", "b", KW / 1.75e-5, "ацетат ион CH₃COO⁻ — суурь"], nc: ["NH₄Cl", "a", KW / 1.78e-5, "аммони ион NH₄⁺ — хүчил"], x: ["HX", "a", 1e-4, "үл мэдэгдэх сул хүчил"],
    bf: ["CH₃COOH/CH₃COO⁻", "f", 1.75e-5, "1:1 ацетат буфер (тус бүр c)"],
  };
  const SK = Object.keys(SUB);
  // recs[i] = [бодис, c, pH, тохируулсан(1), зайлсан(1)]; prev — электрод сүүлд дүрсэн уусмал (зайлаагүй бол дараагийнх руу 3 % зөөгдөнө)
  let sd = 1, kx = 1e-4, off = 0, slp = 1, cal = false, recs = [], rd = 7, tg = 7, meas = false, at = "rest", pend = null, dirty = true, clean = true, prev = null;
  const g10 = gate(10), mv = mover();
  const Kof = (k) => (k === "x" ? kx : SUB[k][2]), tp = (k) => SUB[k][1];
  // олон бодисын цэнэгийн тэнцвэр (h = [H₃O⁺]): h + Σ_суурь C·h/(h + K_w/K_b) − K_w/h − Σ_хүчил C·K_a/(K_a + h) = 0 — h-аар өсөх тул лог шкалаар хуваана
  const pHmix = (list) => {
    let lo = -14, hi = 0;
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2, h = 10 ** m; let f = h - KW / h;
      for (const [k, C] of list) { const K = Kof(k); f += tp(k) === "a" ? -C * K / (K + h) : C * h / (h + KW / K); }
      if (f > 0) hi = m; else lo = m;
    }
    return -(lo + hi) / 2;
  };
  // буфер = CH₃COOH + CH₃COONa (тус бүр C); бусад нь нэг бодис
  const spec = (k, C) => (tp(k) === "f" ? [["ac", C], ["na", C]] : [[k, C]]), pHof = (k, C) => pHmix(spec(k, C));
  const disp = (pH) => (cal ? pH : 7 + (pH - 7) * slp + off);
  // pH-аас: x ([H₃O⁺] эсвэл [OH⁻]), α, K, pK; буферт цэнэгийн тэнцвэрээр [A⁻] = C + h − K_w/h, [HA] = 2C − [A⁻] → Ka = h[A⁻]/[HA] (Хендерсон–Хассельбальх)
  const der = (k, C, pH) => {
    if (tp(k) === "f") { const h = 10 ** -pH, A = C + h - KW / h, HA = 2 * C - A, K = A > 0 && HA > 0 ? h * A / HA : NaN; return { x: h, a: A / (2 * C), K, pK: -Math.log10(K) }; }
    const x = tp(k) === "a" ? 10 ** -pH : 10 ** (pH - 14), K = C > x ? x * x / (C - x) : NaN; return { x, a: x / C, K, pK: -Math.log10(K) };
  };

  /* ---- 3D ---- */
  const meter = X.device({ w: 2.3, h: 1.2, d: 1.5, color: "#e9edf3", label: "pH метр", labelY: 0.2, screen: { w: 1.9, h: 0.55, y: 0.8, px: 320 }, knobs: [[-0.75, 0.38], [0.75, 0.38]] });
  X.add(meter.g, -4.0, 0, -0.6, 0.15); X.tag(meter.g, "pH метр (шилэн электрод, 25 °C)");
  const el = new T.Group(); X.add(el, -2.8, 0.32, 1.3); el.add(X.sphere(0.07, X.glass(), { seg: 14 }));
  const stem = X.cyl(0.055, 0.055, 1.5, "#e2e8f0", { r: 0.3 }); stem.position.y = 0.04; el.add(stem);
  const ecap = X.cyl(0.07, 0.07, 0.25, "#1f2937"); ecap.position.y = 1.5; el.add(ecap); X.tag(el, "Хосолсон шилэн электрод");
  const rest = X.vessel("beaker", { r: 0.32, h: 0.75, color: "#e0f2fe", op: 0.35, level: 0.6 }); X.add(rest.g, -2.8, 0, 1.3); X.tag(rest.g, "Электрод хадгалах уусмал (3 М KCl)");
  const WASH = [-3.55, 2.2], wash = X.vessel("beaker", { r: 0.3, h: 0.7, color: "#f0f9ff", op: 0.3, level: 0.6 });
  X.add(wash.g, WASH[0], 0, WASH[1]); X.tag(wash.g, "Нэрмэл ус — электрод зайлах аяга");
  X.add(X.text("H₂O", { w: 0.45, size: 54, bg: "#fffbeb" }), WASH[0], 0.3, WASH[1] + 0.31);
  const BUF = [[4, "#fca5a5"], [7, "#fde68a"], [10, "#93c5fd"]], bufX = (i) => -5.7 + i * 0.75, BZ = 1.5;
  BUF.forEach(([v, c], i) => {
    const b = X.vessel("beaker", { r: 0.3, h: 0.7, color: c, op: 0.6, level: 0.6 }); X.add(b.g, bufX(i), 0, BZ); X.tag(b.g, `Буфер уусмал pH ${v}.00`);
    X.add(X.text("pH " + v, { w: 0.5, size: 54, bg: "#fffbeb" }), bufX(i), 0.3, BZ + 0.31);
  });
  const bkX = (i) => -1.5 + i * 0.95, BKZ = 1.2;
  const BK = CS.map((C, i) => {
    const b = X.vessel("beaker", { r: 0.38, h: 0.85, color: "#f1f5f9", op: 0.3, level: 0.6 }); X.add(b.g, bkX(i), 0, BKZ);
    X.tag(b.g, `${C} М уусмал — дарж сонгоно`, () => { X.setParam("c", C); dirty = true; });
    X.add(X.text(C + " М", { w: 0.62, size: 54, bg: "#fffbeb" }), bkX(i), 0.3, BKZ + 0.39); return b;
  });
  const BOT = SK.map((k, i) => bottle(X, k === "bf" ? "Буфер" : SUB[k][0], ["#a16207", "#b45309", "#0369a1", "#15803d", "#7c3aed", "#475569", "#be185d"][i], -1.9 + i * 0.8,
    -2.4 + (i % 2) * 0.15, { tag: `${SUB[k][0]} — ${SUB[k][3]}`, h: 1.1, r: 0.3 }));
  const arw = X.add(new T.Mesh(new T.ConeGeometry(0.1, 0.24, 14), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, 2.0, 0); arw.rotation.x = Math.PI;
  const PX = 3.85, PY = 0.35, PZ = 0.4, PW = 2.0, PH = 1.4, PD = 1.4;
  const pbox = X.add(X.box(PW, PH, PD, X.glass()), PX, PY, PZ); pbox.renderOrder = 2; X.tag(pbox, "Иончлолын загвар: 60 молекулаас хэд нь ионд задрав (α)");
  X.add(X.rbox(PW + 0.3, PY, PD + 0.3, 0.06, "#334155"), PX, 0, PZ);
  const imM = imesh(X, new T.SphereGeometry(1, 12, 9), new T.MeshStandardMaterial({ roughness: 0.4 }), NMOL, null, "#94a3b8");
  const imC = imesh(X, new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ roughness: 0.4 }), NMOL, null, "#ef4444");
  const imA = imesh(X, new T.SphereGeometry(1, 10, 8), new T.MeshStandardMaterial({ roughness: 0.4 }), NMOL, null, "#22c55e");
  const PP = new Float32Array(NMOL * 9);
  const lbP = X.label("", [PX, PY + PH + 0.45, PZ]), lbM = X.label("", [-4.0, 2.0, -0.6], { cls: "big" });
  function seedAll() {
    // HX-ийн pKa 3.2–6.0; тохируулаагүй электрод: шилжилт ±0.3 pH, налалт 93–98 % (сургалтын утга)
    const r = rng(sd ^ 0x7FEB352D); kx = 10 ** -(3.2 + 2.8 * r()); off = (r() - 0.5) * 0.6; slp = 0.93 + 0.05 * r();
    for (let i = 0; i < NMOL * 9; i += 3) { PP[i] = (r() - 0.5) * (PW - 0.2); PP[i + 1] = (r() - 0.5) * (PH - 0.2); PP[i + 2] = (r() - 0.5) * (PD - 0.2); }
  }
  function tint() {
    const b = tp(P.sub) === "b", cC = X.col(b ? "#a855f7" : tp(P.sub) === "f" ? "#f59e0b" : "#ef4444"), cA = X.col(b ? "#06b6d4" : "#22c55e"), cM = X.col(b ? "#60a5fa" : "#64748b");
    for (let i = 0; i < NMOL; i++) { imM.setColorAt(i, cM); imC.setColorAt(i, cC); imA.setColorAt(i, cA); }
  }
  const bkPos = (i) => [bkX(i), 0.28, BKZ], restPos = [-2.8, 0.32, 1.3], washPos = [WASH[0], 0.24, WASH[1]];

  /* ---- загвар ---- */
  function calibrate() {
    if (mv.busy() || meas) { X.note("Электрод завгүй байна", true); return; }
    at = "cal"; BUF.forEach((b, i) => mv.go(el, [bufX(i === 0 ? 1 : i === 1 ? 0 : 2), 0.24, BZ], 0.8, 0.9, () => { rd = [7, 4, 10][i]; }));
    mv.go(el, restPos, 0.8, 0.9, () => {
      cal = true; clean = true; prev = null; at = "rest"; rd = 7; X.step(0);
      X.note("Тохируулга: буфер 7.00 → 4.00 → 10.00, налалт 99.8 %, шилжилт 0.01 pH (буфер бүрийн хооронд зайлсан)"); X.sync();
    });
  }
  // электродыг нэрмэл усаар зайлаад хадгалах уусмалд буцаана (төлөв шууд — хөдөлгөөн нь харагдац)
  function rinse() {
    if (mv.busy() || meas) { X.note("Электрод завгүй байна", true); return; }
    const was = !clean; clean = true; prev = null; at = "rest";
    mv.go(el, washPos, 0.7, 0.9); mv.go(el, restPos, 0.7, 0.9, () => { rd = 7; });
    X.note(was ? "Электродыг нэрмэл усаар зайлж, цаасаар шингээлээ — өмнөх уусмал зөөгдөхгүй" : "Электрод аль хэдийн цэвэр байна"); X.sync();
  }
  function measure() {
    if (mv.busy() || meas) { X.note("Хэмжилт явж байна — тогтворжихыг хүлээнэ үү", true); return; }
    const i = CS.indexOf(+P.c), k = P.sub, C = +P.c, r = rng((sd + 7907 * (recs.length + 1)) >>> 0);
    const same = !!prev && prev.k === k && prev.C === C, dirtyEl = !clean && !!prev && !same;
    const pH = dirtyEl ? pHmix([...spec(k, C * (1 - CARRY)), ...spec(prev.k, prev.C * CARRY)]) : pHof(k, C);
    if (!cal) X.note("Анхаар: pH метр тохируулаагүй — заалт буруу байж болно", true);
    else if (dirtyEl) X.note(`Анхаар: электродыг зайлаагүй — өмнөх ${SUB[prev.k][0]} ${prev.C} М уусмал зөөгдөж заалтад нөлөөлнө`, true);
    pend = { k, C, cal, rin: !dirtyEl }; tg = disp(pH) + r.g() * (cal ? 0.005 : 0.02);
    at = "b" + i; mv.go(el, bkPos(Math.max(0, i)), 0.9, 0.9, () => { meas = true; }); X.step(1);
  }
  function record() {
    const p = pend; pend = null; meas = false; const pH = +rd.toFixed(2), d = der(p.k, p.C, pH);
    recs.push([SK.indexOf(p.k), p.C, pH, p.cal ? 1 : 0, p.rin ? 1 : 0]); if (recs.length > 80) recs.shift();
    clean = false; prev = { k: p.k, C: p.C };
    const a = tp(p.k) !== "b"; // хүчил ба буферт [H₃O⁺], Ka
    X.row([SUB[p.k][0], p.C, pH, (a ? "[H₃O⁺] " : "[OH⁻] ") + sci(d.x), r4(d.a * 100, 3), (a ? "Ka " : "Kb ") + sci(d.K), r4(d.pK, 4), p.rin ? "тийм" : "үгүй"]);
    X.step(2); if (lastOf(p.k).length >= 4) X.step(3); setChart(); X.sync();
    X.note(`${SUB[p.k][0]} ${p.C} М: pH = ${pH.toFixed(2)} → α = ${nf(d.a * 100, 2)} %, ${a ? "Ka" : "Kb"} = ${sci(d.K)}`);
  }
  // бодис бүрийн концентрац тус бүрийн сүүлийн хэмжилт → [C, pH, {x, a, K, pK}, тохируулсан, зайлсан]
  const lastOf = (k) => {
    const m = new Map(); for (const q of recs) if (SK[q[0]] === k) m.set(q[1], q);
    return [...m.values()].map((q) => [q[1], q[2], der(k, q[1], q[2]), q[3], q[4]]).sort((u, v) => v[0] - u[0]);
  };
  function setChart() {
    const g = P.gr, L0 = lastOf(P.sub), b = tp(P.sub) === "b";
    if (g === "al") X.chartCfg({ x: "c, М", y: "α, %", type: "both", fit: false, series: [{ n: SUB[P.sub][0], c: "#7c3aed" }] });
    else if (g === "pk") X.chartCfg({ x: "lg c", y: b ? "pKb" : "pKa", type: "scatter", fit: true, series: [{ n: SUB[P.sub][0], c: "#0f766e" }] });
    else X.chartCfg({ x: "lg c", y: "pH", type: "scatter", fit: true, series: [{ n: SUB[P.sub][0], c: "#2563eb" }] });
    const pts = L0.filter((q) => Number.isFinite(q[2].K))
      .map((q) => (g === "al" ? [q[0], r4(q[2].a * 100, 4)] : g === "pk" ? [r4(Math.log10(q[0]), 4), r4(q[2].pK, 4)] : [r4(Math.log10(q[0]), 4), q[1]]));
    X.plotSet(0, pts.sort((u, v) => u[0] - v[0]));
  }
  function model() {
    const k = P.sub, C = +P.c, pH = pHof(k, C), a = der(k, C, pH).a, nd = clamp(Math.round(a * NMOL), 0, NMOL);
    for (let i = 0; i < NMOL; i++) {
      const j = i * 9;
      if (i < nd) { hide(imM, i); put(imC, i, PX + PP[j], PY + PH / 2 + PP[j + 1], PZ + PP[j + 2], 0.06); put(imA, i, PX + PP[j + 3], PY + PH / 2 + PP[j + 4], PZ + PP[j + 5], 0.07); }
      else { put(imM, i, PX + PP[j + 6], PY + PH / 2 + PP[j + 7], PZ + PP[j + 8], 0.085); hide(imC, i); hide(imA, i); }
    }
    upd(imM); upd(imC); upd(imA); tint();
    const b = tp(k) === "b";
    lbP.set(tp(k) === "f" ? `${nd}/${NMOL} A⁻ (Na⁺-тай) · ${NMOL - nd} HA · pH ≈ pKa` : `α = ${nf(a * 100, a < 0.01 ? 3 : 1)} % (${nd}/${NMOL}) → ${b ? "BH⁺ + OH⁻" : "H₃O⁺ + A⁻"}`);
    const bi = SK.indexOf(k), bp = BOT[bi].position; arw.position.set(bp.x, 2.15, bp.z);
    BK.forEach((v, i) => v.setColor(i === CS.indexOf(C) ? "#dbeafe" : "#f1f5f9", i === CS.indexOf(C) ? 0.5 : 0.3));
  }
  function render() {
    meter.scr.set([`pH ${rd.toFixed(2)}`, meas ? "тогтворжиж байна…" : cal ? "CAL ✓ · 25 °C" : "тохируулаагүй"]);
    lbM.set(`pH ${rd.toFixed(2)}`); if (dirty) { dirty = false; model(); }
  }

  const I = {
    title: "Хүчил-суурийн тэнцвэр: сул хүчил ба суурийн Ka, Kb, иончлолын зэрэг",
    goal: "Сул хүчил ба сул суурийн <b>шингэрүүлэлтийн цувааны</b> pH-ийг тохируулсан pH метрээр хэмжиж [H₃O⁺], [OH⁻], <b>иончлолын зэрэг α</b>, <b>Ka, Kb</b>-г тооцох; шингэрүүлэхэд α " +
      "өсөж K тогтмол үлддэгийг (<b>Оствальдын шингэрүүлэлтийн хууль</b>) батлах; хосмог хос (CH₃COOH/CH₃COO⁻, NH₄⁺/NH₃)-ын давсны уусмалаар <b>Ka·Kb = K<sub>w</sub></b>-г шалгах; " +
      "үл мэдэгдэх хүчил HX-ийн pKa-г тодорхойлох; 1:1 ацетат буферийн pH шингэрүүлэлтэд тогтвортой болохыг харьцуулах.",
    kit: ["pH метр, хосолсон шилэн электрод", "Буфер уусмал pH 4.00, 7.00, 10.00", "Хэмжүүрийн колбо 100 мл ×5, пипетк (шингэрүүлэлт 0.1 → 0.001 М)",
      "CH₃COOH, HCOOH, NH₃, CH₃COONa, NH₄Cl — 0.1 М", "Үл мэдэгдэх сул хүчил HX — 0.1 М", "Нэрмэл ус (CO₂-гүй), угаах шил, зайлах аяга", "Аяга 100 мл ×5"],
    theory: "<p><b>HA + H₂O ⇌ H₃O⁺ + A⁻</b>, Ka = [H₃O⁺][A⁻]/[HA]. pH-аас [H₃O⁺] = 10<sup>−pH</sup> = x, <b>Ka = x²/(c − x)</b>, α = x/c. Суурьт: B + H₂O ⇌ BH⁺ + OH⁻, [OH⁻] = " +
      "10<sup>pH−14</sup>, Kb = [OH⁻]²/(c − [OH⁻]).</p>" +
      "<p><b>Оствальдын шингэрүүлэлтийн хууль:</b> K = α²c/(1 − α) → α ≪ 1 үед α ≈ √(K/c): 100 дахин шингэрүүлэхэд α 10 дахин өснө, K тогтмол. Сул хүчилд pH ≈ ½(pKa − lg c) — pH–lg " +
      "c шулууны налалт −0.5 (сууринд +0.5).</p>" +
      "<p><b>Хосмог хос:</b> CH₃COOH/CH₃COO⁻, NH₄⁺/NH₃ — <b>Ka·Kb = K<sub>w</sub> = 1.0·10⁻¹⁴</b> (25 °C), pKa + pKb = 14. Ацетатын уусмал суурилаг, аммонийн хлоридынх хүчиллэг.</p>" +
      "<p><b>Буфер:</b> хосмог хосын холимогт pH = pKa + lg([A⁻]/[HA]) (Хендерсон–Хассельбальх); 1:1 харьцаанд pH ≈ pKa бөгөөд шингэрүүлэхэд харьцаа өөрчлөгдөхгүй тул pH " +
      "бараг тогтмол — сул хүчлийн уусмалынх (pH-ийн налалт −0.5) -аас эрс ялгаатай.</p>" +
      "<p><b>Электрод зайлах:</b> электродын гадаргуу дээр үлдсэн дусал (энд эзлэхүүний 3 %) дараагийн уусмал руу зөөгдөнө — ялангуяа их концентрацаас бага руу шилжихэд pH мэдэгдэхүйц " +
      "буруу гарна. Хэмжилт бүрийн хооронд нэрмэл усаар зайлж, шингэрүүлэлтийн цувааг <b>бага концентрацаас их рүү</b> хэмжих нь зөв дараалал.</p>" +
      "<p>Лавлах: Ka(CH₃COOH) = 1.75·10⁻⁵, Ka(HCOOH) = 1.77·10⁻⁴, Kb(NH₃) = 1.78·10⁻⁵. Идэвхийн коэффициентыг тооцоогүй; HX-ийн pKa (3.2–6.0), тохируулаагүй электродын " +
      "шилжилт/налалт, ±0.005 pH хэлбэлзэл, 3 %-ийн зөөгдөл — <i>сургалтын утга</i>.</p>",
    safety: "Мөсөн цууны хүчил ба шоргоолжны хүчил түлэгдэл үүсгэнэ, NH₃ уур амьсгалын замыг цочроодог — шингэрүүлэлтийг <b>татах шүүгээнд</b>, хамгаалах шил, бээлийтэй хийнэ; <b>хүчлийг " +
      "усанд</b> нэмнэ (эсрэгээр биш). Шилэн электродыг хуурай байлгахгүй, хэмжилт бүрийн хооронд нэрмэл усаар зайлж цаасаар шингээнэ (үрэхгүй).",
    steps: ["pH метрийг буфер 7.00, 4.00, 10.00-аар тохируулна", "Бодис ба концентрацийг сонгож электродыг дүрж pH-ийг хэмжинэ (заалт тогтворжтол), хооронд нь зайлна",
      "[H₃O⁺], α, Ka/Kb-г тооцож хүснэгтэд бүртгэнэ", "Нэг бодисын 4+ концентрацад α ба K-г харьцуулж Оствальдын хуулийг шалгана",
      "Хосмог хосын давсыг хэмжиж Ka·Kb = K_w-г шалгана; HX-ийн pKa-г олно", "Буферийг шингэрүүлж pH-ийн тогтвортой байдлыг шалгаад дүгнэнэ"],
    params: [
      { k: "sub", n: "Бодис", opts: SK.map((k) => [k, `${SUB[k][0]} — ${SUB[k][3]}`]), v: "ac" },
      { k: "c", n: "Концентрац (шингэрүүлэлт)", opts: CS.map((C) => [C, C + " М"]), v: 0.1 },
      { k: "gr", n: "График", opts: [["pc", "pH – lg c"], ["al", "α – c (Оствальд)"], ["pk", "pKa/pKb – lg c"]], v: "pc" },
    ],
    actions: [
      { k: "cal", n: "pH метр тохируулах (4, 7, 10)", icon: "check" }, { k: "rin", n: "Электрод зайлах (нэрмэл ус)", icon: "drop" },
      { k: "meas", n: "Электрод дүрж хэмжих", icon: "drop", pri: true }, { k: "chk", n: "Дүгнэлт", icon: "check" },
    ],
    chart: { x: "lg c", y: "pH", type: "scatter", fit: true, series: [{ n: "" }] },
    cols: ["Бодис", "c, М", "pH", "[H₃O⁺] / [OH⁻], М", "α, %", "Ka / Kb", "pKa / pKb", "Зайлсан"],
    view: { pos: [-0.5, 6.0, 13.6], target: [-0.5, 0.9, 0] },
    reset() {
      sd = newSeed(); seedAll(); cal = false; recs = []; rd = tg = 7; meas = false; pend = null; at = "rest"; clean = true; prev = null;
      mv.clear(); el.position.set(...restPos); X.result(null); setChart(); dirty = true; render();
    },
    onParam(k) { if (k === "sub" || k === "gr") setChart(); dirty = true; },
    onAction(k) { if (k === "cal") calibrate(); else if (k === "rin") rinse(); else if (k === "meas") measure(); else if (k === "chk") I.grade(); },
    grade() {
      // сул хүчлүүд (3+ концентрац) — дундаж Ka-г лавлахтай
      const acid = ["ac", "fo"].map((k) => [k, lastOf(k)]).filter((v) => v[1].length >= 3);
      const aK = acid.map(([k, l]) => [k, mean(l.map((q) => q[2].K))]);
      const aOk = aK.some(([k, m]) => Math.abs(m / SUB[k][2] - 1) <= 0.1);
      let ost = null;
      for (const k of SK) { if (tp(k) === "f") continue; const l = lastOf(k).filter((q) => Number.isFinite(q[2].K)); if (l.length >= 4 && (!ost || l.length > ost[1].length)) ost = [k, l]; }
      // буфер: шингэрүүлэхэд pH бараг тогтмол (ΔpH ≤ 0.1), харин ижил c-ийн цууны хүчлийнх ≈ 0.5·Δlg c-ээр өөрчлөгдөнө
      const bf = lastOf("bf"), bfR = bf.length >= 2 ? Math.max(...bf.map((q) => q[1])) - Math.min(...bf.map((q) => q[1])) : NaN;
      const bfD = bf.length >= 2 ? Math.log10(Math.max(...bf.map((q) => q[0])) / Math.min(...bf.map((q) => q[0]))) : 0, bfOk = bf.length >= 2 && bfD >= 1 && bfR <= 0.1;
      const oOk = !!ost && ost[1].every((q, i, a) => i === 0 || q[2].a > a[i - 1][2].a) && rsd(ost[1].map((q) => q[2].K)) <= 0.12;
      const nh = lastOf("nh"), kb = mean(nh.map((q) => q[2].K)), bOk = nh.length >= 2 && Math.abs(kb / SUB.nh[2] - 1) <= 0.1;
      const pr = [["ac", "na"], ["nc", "nh"]].map(([u, v]) => {
        const a = lastOf(u), b = lastOf(v); return a.length && b.length ? [u, v, mean(a.map((q) => q[2].K)) * mean(b.map((q) => q[2].K))] : null;
      }).filter(Boolean);
      const pOk = pr.some((p) => Math.abs(p[2] / KW - 1) <= 0.3);
      const hx = lastOf("x"), pkx = mean(hx.map((q) => q[2].pK)), xOk = hx.length >= 2 && Math.abs(pkx + Math.log10(kx)) <= 0.1;
      // pH–lg c налалт: сул хүчилд −0.5, сул сууринд +0.5, буферт ≈ 0 (α ≪ 1 үед)
      const sl = SK.map((k) => [k, lastOf(k)]).filter((v) => v[1].length >= 3).map(([k, l]) => [k, X.linfit(l.map((q) => [Math.log10(q[0]), q[1]]))]).filter((v) => v[1]);
      const tail = sl.length ? "pH–lg c налалт: " + sl.map(([k, f]) => `${SUB[k][0]} ${nf(f.a, 2)} (онол ${tp(k) === "a" ? "−0.5" : tp(k) === "b" ? "+0.5" : "≈ 0"})`).join("; ") +
        ". Маш шингэн уусмалд усны иончлол ба α-ийн өсөлтөөс налалт онолынхоос хазайна." : "pH–lg c налалтыг тооцохын тулд нэг бодисыг 3+ концентрацад хэмжинэ.";
      const allCal = recs.length > 0 && recs.every((q) => q[3] === 1);
      const rinN = recs.filter((q) => q[4] === 1).length, rinOk = recs.length >= 3 && rinN === recs.length;
      verdict(X, "Хүчил-суурийн тэнцвэрийн дүгнэлт", [
        [10, allCal, recs.length ? `Бүх хэмжилт тохируулсан электродоор: ${recs.filter((q) => q[3]).length}/${recs.length}` : "Хэмжилт алга"],
        [10, rinOk, recs.length ? `Электродыг зайлж (эсвэл ижил уусмалд) хэмжсэн: ${rinN}/${recs.length}${rinOk ? "" : " — зөөгдлөөс pH, K гажина"}` : "Хэмжилт алга"],
        [10, aOk, aK.length ? aK.map(([k, m]) => `${SUB[k][0]}: Ka = ${sci(m)} (лавлах ${sci(SUB[k][2])}, зөрүү ${nf(Math.abs(m / SUB[k][2] - 1) * 100, 1)} %)`).join("; ")
          : "Сул хүчлийг (CH₃COOH/HCOOH) 3+ концентрацад хэмжээгүй"],
        [15, oOk, ost ? `Оствальд — ${SUB[ost[0]][0]}: α ${ost[1].map((q) => nf(q[2].a * 100, 2)).join(" → ")} % (шингэрүүлэхэд өснө), ` +
          `K-ийн RSD ${nf(rsd(ost[1].map((q) => q[2].K)) * 100, 1)} % (≤ 12)` : "Нэг бодисыг 4+ концентрацад хэмжээгүй"],
        [10, bOk, nh.length ? `NH₃: Kb = ${sci(kb)} (лавлах 1.78·10⁻⁵, зөрүү ${nf(Math.abs(kb / SUB.nh[2] - 1) * 100, 1)} %)` : "NH₃-ийн Kb хэмжээгүй"],
        [15, pOk, pr.length ? pr.map((p) => `${SUB[p[0]][0]}·${SUB[p[1]][0]}: Ka·Kb = ${sci(p[2])}`).join("; ") + " ↔ K_w = 1.0·10⁻¹⁴"
          : "Хосмог хосын хоёр гишүүнийг (жишээ CH₃COOH ба CH₃COONa) хэмжээгүй"],
        [15, xOk, hx.length ? `HX: pKa = ${nf(pkx, 2)} (${hx.length} концентрац; жинхэнэ ${nf(-Math.log10(kx), 2)})` : "Үл мэдэгдэх хүчил HX-ийг хэмжээгүй"],
        [15, bfOk, bf.length >= 2 ? `Буфер: c ${nf(10 ** bfD, 0)} дахин өөрчлөгдөхөд pH ${bf.map((q) => q[1].toFixed(2)).join(" → ")} (ΔpH = ${nf(bfR, 2)}; ≤ 0.1, c ≥ 10 дахин) — ` +
          `pKa ≈ ${nf(mean(bf.map((q) => q[2].pK)), 2)}; сул хүчлийн pH-аас ялгаатай нь шингэрүүлэлтэд тогтвортой` : "1:1 ацетат буферийг 10+ дахин ялгаатай 2 концентрацад хэмжээгүй"],
      ], tail);
      X.step(5);
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); mv.run(dt);
      if (meas) { rd += (tg - rd) * (1 - Math.exp(-dt / 0.8)); if (Math.abs(tg - rd) < 0.002) { rd = tg; record(); } }
      else if (at === "rest" && !mv.busy() && Math.abs(rd - 7) > 1e-3 && !pend) rd += (7 - rd) * (1 - Math.exp(-dt / 0.8));
      if (g10(dt)) render();
    },
    read: () => {
      const L0 = recs.filter((q) => SK[q[0]] === P.sub && q[1] === +P.c), q = L0[L0.length - 1], d = q ? der(P.sub, q[1], q[2]) : null;
      const a = tp(P.sub) !== "b", f = tp(P.sub) === "f";
      return [
        ["Бодис", SUB[P.sub][0]], ["c", String(+P.c), "М"], ["pH (заалт)", rd.toFixed(2)], ["Төлөв", meas ? "тогтворжиж байна" : cal ? "тохируулсан" : "тохируулаагүй"],
        ["Электрод", clean ? "цэвэр" : `зайлаагүй (${SUB[prev ? prev.k : P.sub][0]})`], [a ? "[H₃O⁺]" : "[OH⁻]", d ? sci(d.x) : "—", "М"],
        [f ? "[A⁻]/c(нийт)" : "α", d ? nf(d.a * 100, 2) : "—", "%"], [a ? (f ? "Ka (буфер)" : "Ka") : "Kb", d ? sci(d.K) : "—"], [a ? "pKa" : "pKb", d ? nf(d.pK, 2) : "—"],
      ];
    },
    busy: () => meas || mv.busy(),
    snap: () => ({ sd, cal, recs, rd: r4(rd, 7), tg: r4(tg, 7), ms: meas, at, cl: clean, pv: prev, pd: pend && { k: pend.k, C: pend.C, c: pend.cal, r: pend.rin } }),
    load(s) {
      if (!isObj(s)) return; sd = num(s.sd, 1, 4294967295, 1) >>> 0; seedAll(); cal = s.cal === true; mv.clear();
      recs = lim(s.recs, 80).filter((q) => Array.isArray(q) && q.length >= 4)
        .map((q) => [Math.round(num(q[0], 0, SK.length - 1, 0)), oneOf(q[1], CS, 0.1), num(q[2], 0, 14, 7), q[3] ? 1 : 0, q[4] === 0 ? 0 : 1]);
      rd = num(s.rd, 0, 14, 7); tg = num(s.tg, 0, 14, 7); at = typeof s.at === "string" && /^(rest|cal|b[0-4])$/.test(s.at) ? s.at : "rest";
      clean = s.cl !== false; const v = s.pv; prev = isObj(v) && SK.includes(v.k) ? { k: v.k, C: oneOf(v.C, CS, 0.1) } : null;
      const p = s.pd; pend = isObj(p) && SK.includes(p.k) ? { k: p.k, C: oneOf(p.C, CS, 0.1), cal: p.c === true, rin: p.r !== false } : null; meas = s.ms === true && !!pend;
      if (at === "cal") at = "rest"; el.position.set(...(at[0] === "b" ? bkPos(+at[1]) : restPos)); if (!meas && at[0] === "b" && pend) meas = true;
      setChart(); dirty = true; render();
    },
    dispose() {},
  };
  return I;
};

L.sim("ckn", (X, mode, sub) => (M[mode] || M.graph)(X, sub));
})();
