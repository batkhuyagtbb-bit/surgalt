/* surgalt.mn — лабораторийн хөдөлгүүр «gatm»: уур амьсгал судлал — агаар мандал ба цаг уурын хэмжилт (SGGeoKit + SGGeoData).
   atm   — радиозонд хөөргөж T, p, ρ, O₃-ын босоо профиль бичих; ДЦУБ-ын шалгуураар тропопауз, тропосферийн дундаж хасалт, даралт хоёр дахин буурах өндөр,
           озоны давхаргын оргил; 5 өргөрөг/улирлын профиль (ОУ-ын стандарт агаар мандал US-76 дээр суурилсан ойролцоо загвар).
   temp  — цаг уурын бүхээгийн хуурай, максимум, минимум термометр ба термограф: хоногийн явц, 8 ба 4 хугацааны дундаж, (max+min)/2, далайц;
           хэмжилтийн алдаа — нарны шууд тусгал, газраас 0.5 м, 10 м, барилгын хана (сургалтын утга).
   press — Фортены мөнгөн усан ба анероид барометр: температур, хүндийн хүчний засвар, далайн түвшинд шилжүүлэх (барометрийн томьёо), уулын замд
           p(z) хэмжиж барометрийн өндрийн хуваарь H-ийг олох, Монголын станцуудаар изобарын зураг.
   humid — Ассманы аспирацтай психрометр, үсэн гигрометр, хөргөдөг металл аяга (шүүдэр цэг): Магнусын томьёо, психрометрийн хүснэгт, e, φ, Td, a; хоногийн явц.
   wind  — аяган анемометр, флюгер, Бофортын шкал (мод, утаа, туг, салхин ханцуй): ажиглалтын цуваанаас 8/16 чиглэлийн салхины сарнай, давтагдал, дундаж хурд.
   data  — олон жилийн «сургалтын цуваа» (станцын бодит норм + seed шуугиан + хандлага): дундаж, хазайлт, аномали, OLS хандлага, хөдөлгөөнт дундаж,
           хэт утга, климатограмм; 3D аномалийн судал.
   tdist — дэлхийн бөмбөрцөг ба газрын зураг дээр 1, 7-р сарын изотерм: өргөрөг, өндөр, эх газрын нөлөө (Конрадын индекс), изотермоос унших. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, lerp, nf, pack, seed0, tx, plot, table, font, esc } = KIT, { rx, hash } = BIZ;

/* ======================= нийтлэг ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, G0 = 9.80665, RD = 287.05, KB = 1.380649e-23;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4;
const arrN = (a, n, f) => (Array.isArray(a) ? a.slice(-n) : []).filter((r) => Array.isArray(r)).map(f).filter(Boolean);
const hhmm = (h) => { const m = Math.round((((h % 24) + 24) % 24) * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const sgn = (v, d = 1) => (Number.isFinite(v) ? (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), d) : "—");
// Магнусын томьёо (WMO-2008): ус дээрх, мөс дээрх ханасан уурын даралт (гПа); шүүдэр цэг
const es = (t) => 6.112 * Math.exp(17.62 * t / (243.12 + t)), esI = (t) => 6.112 * Math.exp(22.46 * t / (272.62 + t));
const tdOf = (e) => { const g = Math.log(Math.max(e, 1e-3) / 6.112); return 243.12 * g / (17.62 - g); };
const doyOf = (m) => Math.round(15 + 30.44 * m);
const MON = [[0, "1-р сар"], [3, "4-р сар"], [6, "7-р сар"], [9, "10-р сар"]], MONV = MON.map((o) => o[0]);
const DIR8 = ["Х", "ЗХ", "З", "ЗӨ", "Ө", "БӨ", "Б", "БХ"], DIR16 = ["Х", "ХХЗ", "ЗХ", "ЗЗХ", "З", "ЗЗӨ", "ЗӨ", "ӨӨЗ", "Ө", "ӨӨБ", "БӨ", "ББӨ", "Б", "ББХ", "БХ", "ХХБ"];
const DIRN8 = ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"];
const dirIx = (deg, n) => Math.round((((deg % 360) + 360) % 360) / (360 / n)) % n;
const D = () => window.SGGeoData || null;
const MNS = () => (D()?.MN?.stations || []);
const stnOpts = () => MNS().map((s, i) => [i, `${s.name} (${Math.round(s.elev)} м)`]);
// хоногийн явц: Tmin нар мандахад (sr), Tmax 14:30-д; шөнө хурдан, дараа нь удаан хөрнө — A = Tmax − Tmin
function dayCurve(h, tn, A, sr) {
  const hx = 14.5; h = ((h % 24) + 24) % 24;
  if (h >= sr && h <= hx) return tn + A * (1 - Math.cos(Math.PI * (h - sr) / (hx - sr))) / 2;
  const d = h > hx ? h - hx : h + 24 - hx, Ln = 24 - hx + sr; return tn + A * (1 + Math.cos(Math.PI * Math.pow(d / Ln, 0.72))) / 2;
}
const FL = (px, w = 700) => font(px, w);
function bg(c, W, H, col = "#f8fafc") { c.fillStyle = col; c.fillRect(0, 0, W, H); }
// wxDay — станцын сарын нормоос (D.MN.stations) нэг хоногийн загвар (сургалтын): T(h) 2 м-т, S(h) нарны хүч 0…1, N(h) шөнийн цацрагийн хөргөлт 0…1, c — тайван байдал
//   далайц A = 9.5 + 4.5·хуурайшил (жилийн хур < 400 мм), үүлшил (0–10 балл) ба салхи багасгана; нар мандах, жаргах — SGGeoKit.sun (нарны цаг)
function wxDay(si, mon, cl, v, seed) {
  const s = MNS()[si] || MNS()[0] || { name: "—", at: [106.9, 47.9], elev: 1350, t: new Array(12).fill(0), p: new Array(12).fill(20) }, lat = s.at[1], doy = doyOf(mon), su = GK.sun(lat, doy, 12, s.at[0], s.at[0] / 15);
  const sr = Number.isFinite(su.rise) ? su.rise : 6, ss = Number.isFinite(su.set) ? su.set : 18, Pa = s.p.reduce((a, b) => a + b, 0), dry = clamp(1 - Pa / 400, 0, 1);
  const A = (9.5 + 4.5 * dry + (mon === 3 ? 1.5 : mon === 0 ? -1 : 0)) * (1 - 0.055 * cl) * (1 - 0.025 * v), R = rx(hash(seed, si, mon, 5)), f1 = R() * TAU, f2 = R() * TAU;
  const Tm = s.t[mon] + (R() - 0.5) * 3, tn = Tm - A / 2, c = 1 / (1 + 0.4 * v), dark = 1 - cl / 10;
  const T = (h) => dayCurve(h, tn, A, sr) + 0.3 * Math.sin(TAU * h / 5.3 + f1) + 0.2 * Math.sin(TAU * h / 2.2 + f2);
  const alt = (h) => GK.sun(lat, doy, ((h % 24) + 24) % 24, s.at[0], s.at[0] / 15).alt;
  const S = (h) => Math.max(0, Math.sin(alt(h) * D2R)) * (1 - 0.075 * cl), N = (h) => dark * clamp(1 - alt(h) / 8, 0, 1);
  let mx = -1e9, mn = 1e9; for (let h = 0; h <= 24; h += 0.1) { const t = T(h); if (t > mx) mx = t; if (t < mn) mn = t; }
  return { s, lat, doy, sr, ss, A, Tm, T, S, N, alt, c, cl, v, yMax: mx + 1.5 + R() * 2, yMin: mn - 0.5 - R() * 1.5, mean: (() => { let a = 0; for (let k = 0; k < 480; k++) a += T((k + 0.5) / 20); return a / 480; })() };
}

/* ---------- 3D туслах (бүгд туршилт эхлэхэд нэг удаа үүснэ) ---------- */
const mkCv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const cvMat = (K, cv, o = {}) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return K.own("#ffffff", Object.assign({ map: t, r: 0.65 }, o)); };
const unitPlane = (K) => K.geo("gatm-pl", () => new T.PlaneGeometry(1, 1));
// thermo — шилэн шингэнт термометр (босоо; суурь y = 0, нүүр +z): {len, min, max, liq, hg (мөнгөн ус), wet (нойтон даавуу), hor (хэвтээ), idx (заагч), cstr (нарийсгал)}
function thermo(X, K, o = {}) {
  const g = new T.Group(), Lh = o.len || 1, mn = o.min ?? -40, mx = o.max ?? 50, w = o.w || 0.17, r = 0.016, y0 = 0.07, span = Lh * 0.82, liq = o.hg ? "#d1d5db" : o.liq || "#dc2626";
  const yv = (v) => y0 + 0.05 * Lh + clamp((v - mn) / (mx - mn), -0.03, 1.03) * span;
  const cv = mkCv(64, Math.max(64, Math.round(64 * Lh / w))), c = cv.getContext("2d"), H = cv.height, big = mx - mn > 60 ? 20 : 10, stp = mx - mn > 60 ? 2 : 1;
  c.fillStyle = o.bg || "#fffdf3"; c.fillRect(0, 0, 64, H); c.fillStyle = "#111827";
  for (let v = Math.ceil(mn / stp) * stp; v <= mx + 1e-9; v += stp) {
    const y = H * (1 - yv(v) / Lh), B = v % big === 0, M5 = v % 5 === 0; c.fillRect(22, y - 0.7, B ? 18 : M5 ? 12 : 7, B ? 2.2 : 1.3);
    if (B) { c.save(); c.translate(52, y); if (o.hor) c.rotate(-Math.PI / 2); c.font = FL(14, 800); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(v), 0, 0); c.restore(); }
  }
  const plate = new T.Mesh(unitPlane(K), cvMat(K, cv, { r: 0.8 })); plate.scale.set(w, Lh, 1); plate.position.set(0, Lh / 2, 0); g.add(plate);
  const xt = -w / 2 + w * 12 / 64, z = 0.025, tube = new T.Mesh(K.rodGeo(), X.glass()); tube.scale.set(r * 1.7, Lh * 0.92, r * 1.7); tube.position.set(xt, y0, z); tube.renderOrder = 2; g.add(tube);
  const col = new T.Mesh(K.boxGeo(), X.mat(liq, { e: liq, ei: o.hg ? 0.05 : 0.25, m: o.hg ? 0.85 : 0, r: 0.25 })); col.scale.set(r * 1.1, 0.01, r * 1.1); col.position.set(xt, y0, z); g.add(col);
  const bl = X.sphere(r * 2.6, o.wet ? "#f1f5f9" : liq, { seg: 12, m: o.hg ? 0.85 : 0 }); bl.position.set(xt, y0, z); g.add(bl);
  if (o.wet) { const wk = X.cyl(r * 3, r * 3, 0.12, "#f8fafc", { seg: 10 }); wk.position.set(xt, y0 - 0.05, z); g.add(wk); }
  if (o.cstr) { const cs = X.cyl(r * 1.9, r * 1.9, 0.012, "#334155", { seg: 10 }); cs.position.set(xt, y0 + 0.035 * Lh, z); g.add(cs); }
  let ix = null; if (o.idx) { ix = new T.Mesh(K.boxGeo(), X.mat("#1e3a8a")); ix.scale.set(r * 0.9, 0.045, r * 0.9); ix.position.set(xt, y0, z + 0.004); g.add(ix); }
  return { g, yv, set(v) { col.scale.y = Math.max(0.004, yv(fin0(v, mn)) - y0); }, idx(v) { if (ix) ix.position.y = yv(fin0(v, mn)) - 0.022; } };
}
const fin0 = (v, d) => (Number.isFinite(v) ? v : d);
// dial — дугуй заагчтай багаж (нүүр +z, төв = g-ийн эх): {r, min, max, step, lab, a (°), title, unit, case, face, ref} → {g, set(v), ref(v)}
function dial(X, K, o = {}) {
  const g = new T.Group(), R = o.r || 0.45, mn = o.min, mx = o.max, A = (o.a ?? 270) * D2R, ang = (v) => -A / 2 + clamp((v - mn) / (mx - mn), -0.01, 1.01) * A;
  const cs = X.cyl(R * 1.14, R * 1.2, 0.12, o.case || "#a16207", { m: 0.75, r: 0.3, seg: 40 }); cs.rotation.x = Math.PI / 2; cs.position.z = -0.06; g.add(cs);
  const S = 512, cv = mkCv(S, S), c = cv.getContext("2d"), C0 = S / 2, rr = S * 0.46; c.fillStyle = o.face || "#fffdf5"; c.fillRect(0, 0, S, S);
  c.strokeStyle = "#111827"; c.fillStyle = "#111827";
  for (let v = mn; v <= mx + 1e-9; v += o.step) {
    const a = ang(v), B = Math.abs(v / o.lab - Math.round(v / o.lab)) < 1e-6, r0 = B ? rr * 0.82 : rr * 0.9; c.lineWidth = B ? 5 : 2;
    c.beginPath(); c.moveTo(C0 + Math.sin(a) * r0, C0 - Math.cos(a) * r0); c.lineTo(C0 + Math.sin(a) * rr, C0 - Math.cos(a) * rr); c.stroke();
    if (B) { c.font = FL(o.fs || 34, 800); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(Math.round(v)), C0 + Math.sin(a) * rr * 0.64, C0 - Math.cos(a) * rr * 0.64); }
  }
  for (const [b0, b1, col] of o.bands || []) { c.strokeStyle = col; c.lineWidth = 12; c.beginPath(); c.arc(C0, C0, rr * 0.97, ang(b0) - Math.PI / 2, ang(b1) - Math.PI / 2); c.stroke(); }
  c.fillStyle = "#334155"; c.font = FL(30, 800); c.textAlign = "center"; c.fillText(o.title || "", C0, C0 + rr * 0.38); c.font = FL(26, 700); c.fillStyle = "#64748b"; c.fillText(o.unit || "", C0, C0 + rr * 0.6);
  const face = new T.Mesh(K.geo("gatm-disc", () => new T.CircleGeometry(1, 48)), cvMat(K, cv, { r: 0.5 })); face.scale.set(R, R, 1); face.position.z = 0.062; g.add(face);
  const ring = new T.Mesh(K.geo("gatm-bez", () => new T.TorusGeometry(1, 0.045, 8, 48)), X.mat(o.case || "#a16207", { m: 0.8, r: 0.25 })); ring.scale.setScalar(R * 1.08); ring.position.z = 0.06; g.add(ring);
  const mkN = (hex, l, zz) => { const p = new T.Group(); p.position.z = zz; const b = X.box(0.024, R * l, 0.008, hex); b.position.y = -R * 0.16; p.add(b); g.add(p); return p; };
  const nd = mkN("#111827", 0.92, 0.08), rf = o.ref ? mkN("#ca8a04", 0.8, 0.072) : null;
  const cap = X.cyl(0.03, 0.03, 0.03, "#334155", { m: 0.6 }); cap.rotation.x = Math.PI / 2; cap.position.z = 0.075; g.add(cap);
  return { g, set(v) { nd.rotation.z = -ang(fin0(v, mn)); }, ref(v) { if (rf) rf.rotation.z = -ang(fin0(v, mn)); } };
}
// human — хүний энгийн дүрс (өндөр ≈ 1.7, нүүр +z)
const human = (K, col = "#2563eb") => K.sculpt("gatm-man|" + col, (s) => s.cyl(0.075, 0.06, 0.84, -0.1, 0, 0, "#334155").cyl(0.075, 0.06, 0.84, 0.1, 0, 0, "#334155")
  .box(0.17, 0.08, 0.27, -0.1, 0, 0.04, "#1f2937").box(0.17, 0.08, 0.27, 0.1, 0, 0.04, "#1f2937").rbox(0.44, 0.62, 0.25, 0.08, 0, 0.8, 0, col)
  .sph(0.12, 0, 1.56, 0, "#e8b994").cyl(0.125, 0.13, 0.07, 0, 1.63, 0, "#1f2937").rod([-0.25, 1.36, 0], [-0.31, 0.86, 0.06], 0.05, col).rod([0.25, 1.36, 0], [0.3, 0.98, 0.2], 0.05, col));
// scrBox — Стивенсоны цаг уурын бүхээг (хөл 1.2, хайрцаг 1.0; урд хаалга нээлттэй), өргөн x = 1.3, гүн z = 0.9
const SCRY = 1.2;
const scrBox = (K) => K.sculpt("gatm-scr", (s) => {
  const W = 1.3, Dp = 0.9, Hb = 1.0, Y = SCRY, wc = "#f8fafc", lc = "#e2e8f0";
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(0.07, Y, 0.07, x * (W / 2 - 0.1), 0, z * (Dp / 2 - 0.1), wc);
  s.box(W, 0.05, Dp, 0, Y, 0, wc).box(W, 0.05, Dp, 0, Y + Hb, 0, wc).box(W + 0.28, 0.05, Dp + 0.34, 0, Y + Hb + 0.13, 0, "#ffffff", { rx: 0.07 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.box(0.05, Hb, 0.05, x * W / 2, Y, z * Dp / 2, wc);
  for (let i = 0; i < 10; i++) { const y = Y + 0.07 + i * 0.092; s.box(W - 0.05, 0.085, 0.015, 0, y, -Dp / 2 + 0.02, lc, { rx: 0.55 });
    for (const x of [-1, 1]) s.box(0.015, 0.085, Dp - 0.06, x * (W / 2 - 0.02), y, 0, lc, { rz: -x * 0.55 }); }
  s.box(W - 0.2, 0.04, 0.04, 0, Y + 0.62, -0.05, "#cbd5e1").box(W - 0.2, 0.04, 0.04, 0, Y + 0.24, -0.05, "#cbd5e1");
  const wd = W / 2, a = 1.95; for (const k of [-1, 1]) s.box(wd, Hb - 0.06, 0.03, k * W / 2 - k * (wd / 2) * Math.cos(a), Y + 0.03, Dp / 2 + (wd / 2) * Math.sin(a), lc, { ry: k * a });
});
// mast — салхины шон: аяган анемометр (cups.rotation.y) ба флюгер (vane.rotation.y = −θ, үзүүр нь салхи ИРЖ буй зүг)
function mast(X, K, H = 4) {
  const g = new T.Group(), mt = "#cbd5e1";
  g.add(K.sculpt("gatm-mast|" + H, (s) => s.cyl(0.32, 0.38, 0.1, 0, 0, 0, "#64748b").cyl(0.045, 0.06, H, 0, 0.1, 0, mt, { m: 1 }).box(1.3, 0.05, 0.05, 0, H - 0.2, 0, "#94a3b8", { m: 1 })
    .cyl(0.02, 0.02, 0.3, -0.6, H - 0.2, 0, "#94a3b8", { m: 1 }).cyl(0.02, 0.02, 0.24, 0.6, H - 0.2, 0, "#94a3b8", { m: 1 })
    .rod([0.6, H - 0.12, -0.42], [0.6, H - 0.12, 0.42], 0.012, "#475569").rod([0.18, H - 0.12, 0], [1.02, H - 0.12, 0], 0.012, "#475569")));
  const nt = K.text("Х", { h: 0.14, color: "#b91c1c" }); nt.position.set(0.6, H - 0.02, -0.48); g.add(nt);
  const cups = new T.Group(); cups.position.set(-0.6, H + 0.1, 0); g.add(cups); cups.add(X.cyl(0.05, 0.05, 0.1, "#1f2937", { m: 0.5 }));
  const cg = K.geo("gatm-cup", () => new T.SphereGeometry(0.1, 14, 8, 0, Math.PI)), cm = X.mat("#111827", { r: 0.4, side: 2 });
  for (let i = 0; i < 3; i++) { const a = new T.Group(); a.rotation.y = i * TAU / 3; cups.add(a); const arm = X.box(0.34, 0.016, 0.016, "#475569"); arm.position.set(0.17, 0.05, 0); a.add(arm);
    const cp = new T.Mesh(cg, cm); cp.position.set(0.36, 0.05, 0); a.add(cp); }
  const vane = new T.Group(); vane.position.set(0.6, H + 0.08, 0); g.add(vane);
  vane.add(K.sculpt("gatm-vane", (s) => s.rod([0, 0.08, 0.46], [0, 0.08, -0.42], 0.014, "#b91c1c").cone(0.05, 0.17, 0, 0.08, -0.48, "#b91c1c", { rx: -Math.PI / 2 })
    .box(0.012, 0.24, 0.28, 0, -0.03, 0.36, "#b91c1c").cyl(0.026, 0.026, 0.12, 0, 0, 0, "#334155")));
  return { g, cups, vane };
}
const ground = (X, w = 15.6, d = 6.8, c = "#6f9150") => X.add(X.rbox(w, 0.08, d, 0.03, c, { r: 0.98 }), 0, 0, 0);

const M = {};

/* ======================= atm — агаар мандлын бүтэц: радиозонд ======================= */
// Профиль: [z км, T °C] зангилаа (шугаман), ps — газрын даралт (гПа), z0 — хөөргөх цэгийн өндөр (км), du — озоны нийт агуулга (Добсоны нэгж), oz — озоны оргил (км).
// 32 км-ээс дээш ОУ-ын стандарт агаар мандал US-76 (стратопауз 47–51 км, мезопауз 86–91 км; термосфер 110 км-ээс дээш огцом халуун). Станцын утга — ойролцоо.
const STD_UP = [[47, -2.5], [51, -2.5], [71, -58.5], [86, -86.3], [91, -86.3], [100, -78], [110, -33], [120, 87]];
const SITES = {
  std: { n: "ОУ-ын стандарт агаар мандал (45° ө.)", s: "Стандарт", z0: 0, ps: 1013.25, k: [[0, 15], [11, -56.5], [20, -56.5], [32, -44.5]], du: 300, oz: 22 },
  ubs: { n: "Улаанбаатар, 7-р сар", s: "УБ, 7-р сар", z0: 1.35, ps: 858, k: [[1.35, 19], [3, 8.5], [12.3, -54], [17, -57], [20, -55], [32, -43]], du: 300, oz: 23 },
  ubw: { n: "Улаанбаатар, 1-р сар (газрын инверс)", s: "УБ, 1-р сар", z0: 1.35, ps: 876, k: [[1.35, -24], [2.2, -16], [3, -18.5], [9.6, -58], [13, -56], [20, -60], [32, -48]], du: 380, oz: 20 },
  trop: { n: "Сингапур (халуун бүс)", s: "Сингапур", z0: 0, ps: 1009, k: [[0, 27.5], [16.8, -80], [18.5, -78], [20, -72], [32, -48]], du: 260, oz: 26 },
  pol: { n: "Уткиагвик (туйлын бүс), 1-р сар", s: "Туйл, 1-р сар", z0: 0, ps: 1021, k: [[0, -27], [1, -19], [8.6, -56], [12, -58], [20, -70], [32, -58]], du: 400, oz: 18 },
};
const SK = Object.keys(SITES), LAYN = ["Тропосфер", "Стратосфер", "Мезосфер", "Термосфер"];
const layerOf = (z, tp) => (z < tp ? 0 : z < 50 ? 1 : z < 86 ? 2 : 3);
// ДЦУБ (WMO): p ≤ 500 гПа түвшнээс дээш хасалт Γ ≤ 2 К/км болох хамгийн доод түвшин, түүнээс дээш 2 км дотор дундаж Γ ≤ 2 К/км
function wmoTp(ob) {
  for (let i = 0; i + 1 < ob.length; i++) {
    const [z, t, p] = ob[i]; if (p > 500 || (t - ob[i + 1][1]) / (ob[i + 1][0] - z) > 2) continue; let good = true, top = false;
    for (let j = i + 1; j < ob.length && ob[j][0] <= z + 2 + 1e-6; j++) { if ((t - ob[j][1]) / (ob[j][0] - z) > 2) { good = false; break; } if (ob[j][0] >= z + 2 - 1e-6) top = true; }
    if (good && top) return z;
  }
  return NaN;
}
const PRC = new Map();
function atmProf(key) {
  if (PRC.has(key)) return PRC.get(key);
  const S = SITES[key], kn = S.k.concat(STD_UP), z0 = S.z0, n = Math.round((120 - z0) / 0.1) + 1, Z = new Float32Array(n), Tt = new Float32Array(n), Pp = new Float64Array(n), O = new Float32Array(n);
  const tAt = (z) => { for (let i = 1; i < kn.length; i++) if (z <= kn[i][0]) { const a = kn[i - 1], b = kn[i]; return a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); } return kn[kn.length - 1][1]; };
  let p = S.ps, du = 0;
  for (let i = 0; i < n; i++) {
    const z = z0 + i * 0.1; Z[i] = z; Tt[i] = tAt(z); if (i) p *= Math.exp(-G0 * 100 / (RD * ((Tt[i] + Tt[i - 1]) / 2 + 273.15))); Pp[i] = p;
    O[i] = Math.exp(-(((z - S.oz) / (z < S.oz ? 5.5 : 7.5)) ** 2)); du += O[i] * 1e-3 / (KB * (Tt[i] + 273.15)) * 100 / 2.687e20;
  }
  const A = S.du / du; for (let i = 0; i < n; i++) O[i] *= A;
  const at = (z) => { const f = clamp((z - z0) / 0.1, 0, n - 1.0001), i = Math.floor(f), u = f - i, t = Tt[i] + (Tt[i + 1] - Tt[i]) * u, pp = Pp[i] * Math.pow(Pp[i + 1] / Pp[i], u);
    return { T: t, p: pp, rho: pp * 100 / (RD * (t + 273.15)), o3: O[i] + (O[i + 1] - O[i]) * u }; };
  const ob = []; for (let i = 0; i < n && Z[i] < 40; i += 5) ob.push([Z[i], Tt[i], Pp[i]]);
  const R = { S, key, z0, n, Z, T: Tt, P: Pp, O, at, tp: wmoTp(ob), peak: S.oz }; PRC.set(key, R); return R;
}

M.atm = (X, K, B, G) => {
  const P = X.p, SM = K.small, XC = -6.3, ZC = -0.9, XB = -4.55, ZB = -0.05, YB = 0.12, HC = 7.1, yOf = (z) => YB + HC * Math.sqrt(clamp(z, 0, 110) / 110);
  const BAL = { 300: [24, 1.5], 600: [30, 1.9], 1200: [35, 2.4] }, ISA = atmProf("std");
  const st = { seed: seed0(), nf: 1, z: 0, run: 0, obs: [], fl: [], mk: [] };
  let PR = atmProf("std"), burst = 30, tpm = NaN, dirty = true;
  const g4 = KIT.gate(4), gB = KIT.gate(3);
  /* ---- 3D ---- */
  ground(X, 15.6, 6.8, "#6f9150");
  const ucyl = K.geo("gatm-ucyl", () => new T.CylinderGeometry(1, 1, 1, 36, 1).translate(0, 0.5, 0));
  const LCOL = ["#38bdf8", "#6366f1", "#7c3aed", "#312e81"], seg = LCOL.map((c, i) => { const m = new T.Mesh(ucyl, K.own(c, { op: 0.55, r: 0.4, e: c, ei: 0.25 })); m.renderOrder = 1; X.add(m, XC, 0, ZC); return m; });
  X.tag(seg[0], "Агаар мандлын багана — өндрийн хуваарь квадрат язгуураар шахсан (0–110 км)");
  const ozm = new T.Mesh(ucyl, K.own("#f97316", { op: 0.42, r: 0.5, e: "#f97316", ei: 0.3 })); ozm.renderOrder = 1; X.add(ozm, XC, 0, ZC);
    X.tag(ozm, "Озоны давхарга — нарны хэт ягаан цацрагийг шингээж стратосферийг халаана");
  const disc = [0, 1, 2].map(() => { const m = new T.Mesh(ucyl, K.own("#f8fafc", { op: 0.65 })); m.renderOrder = 1; X.add(m, XC, 0, ZC); return m; });
  X.add(X.cyl(0.7, 0.75, YB, "#334155", { m: 0.3 }), XC, 0, ZC);
  for (const v of [0, 5, 10, 15, 20, 30, 40, 50, 70, 90, 110]) { const t = K.text(v + " км", { h: 0.24, color: "#f8fafc", bg: "#0f172acc" }); t.position.set(XC - 1.12, yOf(v), ZC + 0.2); X.g.add(t);
    const tk = X.box(0.26, 0.016, 0.016, "#e2e8f0"); X.add(tk, XC - 0.72, yOf(v), ZC + 0.2); }
  const lay = LAYN.map((nm) => { const t = K.text(nm, { h: 0.27, color: "#ffffff", bg: "#1e3a8add" }); X.g.add(t); return t; }), ozl = K.text("Озоны давхарга", { h: 0.24, color: "#7c2d12", bg: "#fed7aadd" });
    X.g.add(ozl);
  const mark = new T.Mesh(K.geo("gatm-tor", () => new T.TorusGeometry(0.64, 0.035, 8, 40)), X.mat("#ef4444", { e: "#ef4444", ei: 0.6 })); mark.rotation.x = Math.PI / 2; X.add(mark, XC, 1, ZC);
  const lMk = K.label("", [XC + 0.9, 1, ZC], { cls: "hot", wide: true });
  // хөөргөх талбай, хийн баллон, зонд
  X.add(X.box(1.1, 0.06, 1.1, "#94a3b8"), XB, 0.08, ZB); X.add(X.cyl(0.13, 0.13, 0.95, "#15803d", { m: 0.4 }), XB + 0.75, 0.08, ZB - 0.35);
    X.add(X.cyl(0.05, 0.06, 0.12, "#a3a3a3", { m: 0.8 }), XB + 0.75, 1.03, ZB - 0.35);
  const balM = K.own("#f8fafc", { op: 0.9, r: 0.22 }), bal = new T.Mesh(K.ballGeo(), balM), chute = new T.Mesh(K.geo("gatm-chute", () => new T.ConeGeometry(1, 0.55, 16, 1, true)), K.own("#f97316", { side: true,
    r: 0.6 }));
  const cord = K.rod(0.007, "#e2e8f0"), sonde = K.sculpt("gatm-sonde", (s) => s.box(0.17, 0.2, 0.13, 0, 0, 0, "#f8fafc").box(0.18, 0.05, 0.14, 0, 0.13, 0, "#2563eb").rod([0.06, 0, 0], [0.06, -0.38, 0], 0.006,
    "#cbd5e1"));
  X.g.add(bal, chute, cord, sonde); X.tag(bal, "Цаг уурын бөмбөлөг (латекс, гели) — өндөрт тэлж, ≈ 6–10 м диаметртэй болоход хагарна");
  X.tag(sonde, "Радиозонд — T, p, чийг (озон мэдрэгч) хэмжиж 403 МГц-ээр дамжуулна");
  const lB = K.label("", [XB, 2, ZB]);
  // хүлээн авах станц: ширээ, зөөврийн компьютер, антен, ажиглагч
  const SX = -2.3, SZ = 1.7;
  X.add(K.sculpt("gatm-desk", (s) => { s.box(1.5, 0.05, 0.75, 0, 0.75, 0, "#a16207"); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(0.05, 0.75, 0.05, x * 0.68, 0, z * 0.32, "#78350f");
    s.box(0.62, 0.025, 0.42, -0.2, 0.8, 0.05, "#334155"); }), SX, 0, SZ);
  const lap = X.screen(0.62, 0.4, { px: 360, bg: "#0b1220", fg: "#7dffb2", align: "left" }); lap.mesh.position.set(SX - 0.2, 1.03, SZ - 0.16); lap.mesh.rotation.x = -0.25; X.g.add(lap.mesh);
  X.tag(lap.mesh, "Хүлээн авах станцын компьютер — зондын телеметр");
  const ant = new T.Group(); ant.position.set(SX + 1.25, 1.6, SZ - 0.5); X.g.add(ant);
  X.add(K.sculpt("gatm-tripod", (s) => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3; s.rod([Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], [0, 1.5, 0], 0.018, "#64748b"); } }), SX + 1.25, 0, SZ - 0.5);
  ant.add(K.sculpt("gatm-yagi", (s) => { s.box(0.03, 0.03, 0.9, 0, -0.015, -0.45, "#94a3b8", { m: 1 }); for (let i = 0; i < 6; i++) s.box(0.34 - i * 0.03, 0.012, 0.012, 0, 0, i * 0.16 - 0.05, "#e2e8f0", { m: 1 }); }));
  X.tag(ant, "Антен — бөмбөлгийг дагаж эргэнэ"); ant.children[0].position.z = 0.45;
  K.put(human(K, "#0f766e"), SX + 0.45, 0, SZ + 0.55, Math.PI + 0.5);
  /* ---- самбар ---- */
  const bd = G.board(1024, 640, { w: 8.2, at: [3.75, 0, -1.6], tilt: -0.13, title: "Агаар мандлын босоо профиль" });
  function drawBoard() {
    const c = bd.ctx, W = 1024, H = 640; bg(c, W, H); const S = PR.S;
    tx(c, `Радиозонд: ${S.n}`, 18, 24, { s: 23, w: 800, c: "#1e3a8a", max: W * 0.6 }); tx(c, "саарал — ОУ-ын стандарт агаар мандал", W - 18, 24, { s: 17, c: "#64748b", a: "right", max: W * 0.38 });
    const ref = [], refP = [], refR = [], refO = [], mT = [], mP = [], mO = []; for (let i = 0; i < ISA.n; i += 5) { const z = ISA.Z[i]; ref.push([ISA.T[i], z]); if (z <= 50) { refP.push([ISA.P[i], z]);
      refR.push([ISA.P[i] * 1e5 / (RD * (ISA.T[i] + 273.15)), z]); } if (z <= 45) refO.push([ISA.O[i], z]); }
    for (const o of st.obs) { mT.push([o[1], o[0]]); mP.push([o[2], o[0]]); if (o[3] >= 0) mO.push([o[3], o[0]]); }
    const pw = (W - 24) / 3, py = 44, ph = H - py - 8, tp = Number.isFinite(tpm) ? tpm : 11;
    plot(c, 8, py, pw, ph, [{ pts: ref, c: "#94a3b8", w: 3 }, { pts: mT, c: "#dc2626", w: 4, dots: 2.5, n: "зонд" }], { xl: "T, °C", yl: "Өндөр, км", s: 16, yr: [0, 110], xr: [-100, 100],
      lines: [{ y: tp, c: "#2563eb", n: "тропопауз" }, { y: 50, c: "#7c3aed", n: "стратопауз" }, { y: 86, c: "#4338ca", n: "мезопауз" }] });
    plot(c, 8 + pw, py, pw, ph, [{ pts: refP, c: "#94a3b8", w: 3, n: "p, гПа" }, { pts: refR, c: "#a8a29e", w: 3, dash: [8, 6], n: "ρ, г/м³" }, { pts: mP, c: "#2563eb", w: 4, dots: 2.5 }],
      { xl: "p, гПа · ρ, г/м³ (лог)", s: 16, yr: [0, 50], logx: true, xr: [0.5, 1500], lines: [{ y: tp, c: "#2563eb" }] });
    plot(c, 8 + 2 * pw, py, pw, ph, [{ pts: refO, c: "#94a3b8", w: 3 }, { pts: mO, c: "#ea580c", w: 4, dots: 2.5, n: "O₃ зонд" }], { xl: "O₃ парциал даралт, мПа", s: 16, yr: [0, 45], xr: [0, 25],
      lines: [{ y: tp, c: "#2563eb" }] });
    bd.dirty();
  }
  function layout() {
    const tp = Number.isFinite(tpm) ? tpm : 11, b = [0, tp, 50, 86, 110];
    seg.forEach((m, i) => { m.position.y = yOf(b[i]); m.scale.set(0.55, Math.max(0.01, yOf(b[i + 1]) - yOf(b[i])), 0.55); });
    [tp, 50, 86].forEach((z, i) => { disc[i].position.y = yOf(z) - 0.012; disc[i].scale.set(0.6, 0.024, 0.6); });
    const oz = PR.peak; ozm.position.y = yOf(oz - 8); ozm.scale.set(0.585, yOf(oz + 11) - yOf(oz - 8), 0.585); ozl.position.set(XC, yOf(oz), ZC + 0.66);
    const mid = [Math.max(1.5, tp * 0.45), 39, 68, 98]; lay.forEach((t, i) => t.position.set(XC, yOf(mid[i]), ZC + 0.64));
    mark.position.y = yOf(+P.zt); lMk.at([XC + 1.1, yOf(+P.zt), ZC]); lMk.set(`Таны тропопауз: ${nf(+P.zt, 2)} км`);
  }
  const dia = () => BAL[P.bal][1] * Math.cbrt(PR.S.ps / Math.max(1e-3, PR.at(st.z).p));
  function place() {
    const ys = Math.max(0.3, yOf(st.z)), done = st.z >= burst - 1e-6 && st.obs.length > 1, r = clamp(0.2 * dia() / BAL[P.bal][1], 0.2, 0.9), yb = ys + 0.95 + r;
    sonde.position.set(XB, ys, ZB); chute.position.set(XB, ys + 0.42, ZB); const cs = done ? 0.34 : 0.07; chute.scale.set(cs, done ? 0.34 : 0.2, cs);
    bal.visible = !done; bal.position.set(XB, yb, ZB); bal.scale.setScalar(r); K.seg(cord, [XB, ys + 0.14, ZB], [XB, done ? ys + 0.45 : yb - r, ZB], 0.007);
    lB.at([XB + (SM ? 0.4 : 0.6), (done ? ys + 0.8 : yb) + 0.2, ZB]); lB.set(done ? `Хагарсан: ${nf(st.z, 1)} км` : `${nf(st.z, 2)} км · ⌀ ${nf(dia(), 1)} м`);
    ant.lookAt(XB, yb, ZB);
  }
  function screen() {
    const m = PR.at(st.z), o = st.obs[st.obs.length - 1];
    lap.set([`ЗОНД №${st.nf}  ${st.run ? "▲ өгсөж байна" : st.z >= burst - 1e-6 ? "■ хагарсан" : "● бэлэн"}`, `H  ${nf(st.z, 2)} км`, `t  ${nf(o ? o[1] : m.T, 1)} °C`, `p  ${nf(o ? o[2] : m.p, 1)} гПа`,
      `O₃ ${o && o[3] >= 0 ? nf(o[3], 1) + " мПа" : "—"}`]);
  }
  function newFlight(inc) {
    if (inc) st.nf++; PR = atmProf(P.site); const R = rx(hash(st.seed, st.nf, 77)); burst = r2(BAL[P.bal][0] + (R() - 0.5) * 3 - (P.oz ? 1 : 0));
    st.z = PR.z0; st.run = 0; st.obs = []; tpm = NaN; X.plotSet(0, []); record(0); X.act("go", { n: "Хөөргөх", icon: "play", on: false }); dirty = true; layout(); place(); screen();
  }
  function record(k) {
    const z = PR.z0 + 0.5 * k, m = PR.at(z), R = rx(hash(st.seed, st.nf, k + 1)), T1 = r1(m.T + 0.15 * R.g()), p1 = m.p * (1 + 0.0008 * R.g()), pR = p1 < 10 ? r2(p1) : r1(p1);
    const o3 = P.oz ? r1(Math.max(0, m.o3 * (1 + 0.04 * R.g()))) : -1; st.obs.push([r2(z), T1, pR, o3]); X.plot(0, T1, r2(z));
    if (k % 2 === 0) X.row([nf(z, 1), nf(T1, 1), nf(pR, pR < 10 ? 2 : 1), nf(pR * 100 / (RD * (T1 + 273.15)), 3), o3 >= 0 ? nf(o3, 1) : "—", LAYN[layerOf(z, Number.isFinite(PR.tp) ? PR.tp : 11)]]);
  }
  function stats(ob) {
    const tp = wmoTp(ob), z0 = ob[0]?.[0] ?? 0, xs = [], ys = []; for (const o of ob) if (o[0] >= z0 + 1.5 && (!Number.isFinite(tp) || o[0] <= tp - 0.5)) { xs.push(o[0]); ys.push(o[1]); }
    const f = xs.length >= 5 ? BIZ.ols(xs, ys) : null, ps = ob[0]?.[2]; let zh = NaN;
    for (let i = 1; i < ob.length; i++) if (ob[i][2] <= ps / 2) { const a = ob[i - 1], b = ob[i], u = Math.log(a[2] / (ps / 2)) / Math.log(a[2] / b[2]); zh = a[0] + (b[0] - a[0]) * u; break; }
    let oz = NaN, om = -1; for (const o of ob) if (o[3] > om) { om = o[3]; oz = o[0]; }
    return { tp, lapse: f && f.ok ? -f.b[1] : NaN, zh, H: (zh - z0) / Math.LN2, oz: om > 0 ? oz : NaN, om, top: ob[ob.length - 1]?.[0] ?? z0 };
  }
  function finish() {
    st.run = 0; const s = stats(st.obs); tpm = s.tp; X.act("go", { n: "Шинэ нислэг", icon: "reset", on: false });
    st.fl.push([P.site, r2(burst), r2(fin0(s.tp, -1)), r2(fin0(s.lapse, -1)), r2(fin0(s.zh, -1)), r2(fin0(s.oz, -1)), P.oz ? 1 : 0]); if (st.fl.length > 12) st.fl.shift();
    X.note(`Бөмбөлөг ${nf(burst, 1)} км-т хагарлаа (⌀ ≈ ${nf(dia(), 1)} м)`); X.step(1); if (Number.isFinite(s.lapse)) X.step(3); if (P.oz && s.om > 0) X.step(4);
    dirty = true; layout(); place(); screen();
  }
  function curStats() { return st.obs.length > 4 ? stats(st.obs) : null; }
  function score() {
    const F = st.fl, sites = new Set(F.map((f) => f[0])), oz = F.find((f) => f[6] && f[5] > 0), lp = F.find((f) => f[3] > 0 && f[4] > 0);
    const good = st.mk.find((m) => m[2] > 0 && Math.abs(m[1] - m[2]) <= 1), c1 = F.length >= 1, c2 = !!good, c3 = sites.size >= 2, c4 = !!oz, c5 = !!lp;
    const sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    const fl = F.map((f) => `${SITES[f[0]].s}: тропопауз ${f[2] > 0 ? nf(f[2], 1) + " км" : "—"}, Γ ${f[3] > 0 ? nf(f[3], 2) : "—"} К/км`).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Дор хаяж 1 нислэгийг бөмбөлөг хагартал бичсэн (20) — ${F.length} нислэг${fl ? ": " + fl : ""}<br>` +
      `${ok(c2)} Тропопаузыг графикаас ±1 км-ийн нарийвчлалтай тэмдэглэсэн (25)${good ? ` — таны ${nf(good[1], 2)} км, ДЦУБ-ын шалгуураар ${nf(good[2], 2)} км` : ""}<br>` +
      `${ok(c3)} ${sites.size} өөр өргөрөг/улиралд хөөргөсөн (≥ 2, 20) — халуун бүсэд тропопауз ≈ 16–17 км, туйлд ≈ 8–9 км<br>` +
      `${ok(c4)} Озон мэдрэгчтэй нислэгээр озоны оргилыг олсон (15)${oz ? ` — ${nf(oz[5], 1)} км (лавлах: 20–25 км)` : ""}<br>` +
      `${ok(c5)} Тропосферийн хасалт ба даралт хоёр дахин буурах өндрийг тооцсон (20)` +
      (lp ? ` — Γ = ${nf(lp[3], 2)} К/км (лавлах 6.5), z½ = ${nf(lp[4], 2)} км → H ≈ ${nf((lp[4] - SITES[lp[0]].z0) / Math.LN2, 1)} км (RT/g ≈ 7–8.4 км)` : ""));
    X.step(5);
  }
  return {
    title: "Агаар мандлын бүтэц: радиозондоор температур, даралт, нягт, озоны профиль бичих",
    goal: "Цаг уурын бөмбөлөгт радиозонд уяж хөөргөөд 0.5 км тутам <b>температур, даралт, нягт, озон</b>-ыг бичиж, агаар мандлын <b>давхарга</b>-ыг (тропосфер, стратосфер, мезосфер, " +
      "термосфер) профилиас тодорхойлох; <b>тропопауз</b>-ыг ДЦУБ-ын шалгуураар олж, тропосферийн дундаж температурын хасалт, даралт хоёр дахин буурах өндрийг тооцох; өөр өргөрөг, улиралд харьцуулах.",
    kit: ["Латекс бөмбөлөг 300 / 600 / 1200 г, гели", "Радиозонд (термистор, даралт мэдрэгч), озон мэдрэгч (ECC)", "Хүлээн авах антен ба компьютер", "Агаар мандлын баганан загвар 0–110 км", "Профилийн самбар"],
    theory: "<b>Гидростатик тэнцвэр:</b> dp/dz = −ρg, ρ = p/(R<sub>d</sub>T), R<sub>d</sub> = 287 Ж/(кг·К) → " +
      "p = p₀·exp(−∫g/(R<sub>d</sub>T)dz); изотерм үед p = p₀·e<sup>−z/H</sup>, H = R<sub>d</sub>T/g ≈ 7–8.5 км.<br>" +
      "<b>Давхарга:</b> тропосфер (дундаж хасалт Γ ≈ 6.5 К/км; цаг агаар, үүл) → <b>тропопауз</b> (туйлд ≈ 8–9 км, дунд өргөрөгт ≈ 11–12, халуун бүсэд ≈ 16–17 км) → стратосфер (озон хэт ягаан туяа шингээж " +
      "халаана, 47–51 км-т ≈ 0 °C) → мезосфер (−86 °C хүртэл хөрнө) → мезопауз ≈ 86 км → термосфер (нарны цацрагаар 500–1500 °C).<br>" +
      "<b>ДЦУБ-ын тропопауз:</b> 500 гПа-аас дээш хасалт ≤ 2 К/км болох хамгийн доод түвшин, түүнээс дээш 2 км дотор дундаж хасалт ≤ 2 К/км хэвээр.<br>" +
      "<b>Бөмбөлөг:</b> эзэлхүүн ≈ T/p-тэй пропорциональ → диаметр ∝ (p₀/p)<sup>1/3</sup>; 600 г бөмбөлөг ≈ 30 км-т хагарна. Озоны нийт агуулга 1 ДН = 2.687·10²⁰ молекул/м² (≈ 300 ДН).<br>" +
      "Станцын профиль — ОУ-ын стандарт агаар мандал (US-76) дээр суурилсан <b>ойролцоо сургалтын утга</b>.",
    safety: "Устөрөгчөөр дүүргэвэл гал, оч, тамхинаас 10 м-ээс хол байлга (энд гели). Хөөргөхдөө салхины доод талд зогсож, утсыг гартаа ороохгүй; нисэх буудал орчимд нислэгийн " +
      "хөдөлгөөний удирдлагад урьдчилан мэдэгдэнэ. Аянга цахилгаантай үед хөөргөхгүй.",
    steps: ["Хөөргөх газар (өргөрөг, улирал), бөмбөлгийн хэмжээ, озон мэдрэгчийг сонгоно.", "«Хөөргөх» — зонд 0.5 км тутам T, p, O₃-ыг бичиж, бөмбөлөг хагартал өгсөнө.",
      "Профилийн графикаас тропопаузыг олж, гулсуураар тавиад «Тропопауз тэмдэглэх».", "Тропосферийн дундаж хасалт (К/км), даралт хоёр дахин буурах өндөр, H-ийг уншина.",
      "Озон мэдрэгчтэй нислэгээр озоны давхаргын оргилыг олно.", "Өөр өргөрөг/улиралд давтаж харьцуулаад «Дүгнэлт»."],
    params: [
      { k: "site", n: "Хөөргөх газар", opts: SK.map((k) => [k, SITES[k].n]), v: "std" },
      { k: "bal", n: "Бөмбөлөг", opts: [[300, "300 г (≈ 24 км)"], [600, "600 г (≈ 30 км)"], [1200, "1200 г (≈ 35 км)"]], v: 600 },
      { k: "oz", n: "Озон мэдрэгч (−1 км)", bool: true, v: true },
      { k: "rate", n: "Өгсөх хурд", u: "м/с", min: 3, max: 7, step: 0.5, v: 5 },
      { k: "spd", n: "Хурдасгал", u: "×", min: 60, max: 300, step: 60, v: 120 },
      { k: "zt", n: "Тропопауз (таны үнэлгээ)", u: "км", min: 6, max: 20, step: 0.25, v: 11 },
    ],
    actions: [{ k: "go", n: "Хөөргөх", icon: "play", pri: true }, { k: "mk", n: "Тропопауз тэмдэглэх", icon: "tag" }, { k: "new", n: "Шинэ нислэг", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Температур, °C", y: "Өндөр, км", type: "line", series: [{ n: "Зонд", c: "#dc2626" }, { n: "ОУ-ын стандарт", c: "#94a3b8" }] },
    cols: ["z, км", "T, °C", "p, гПа", "ρ, кг/м³", "O₃, мПа", "Давхарга"],
    view: K.view({ w: 16.4, h: 8.2, target: [0.3, 3.75, 0], dir: [0, 0.2, 1] }),
    reset() {
      st.seed = seed0(); st.nf = 1; st.fl = []; st.mk = []; X.clearRows(); X.result(null);
      const ref = []; for (let i = 0; i < ISA.n && ISA.Z[i] <= 40; i += 5) ref.push([r1(ISA.T[i]), r2(ISA.Z[i])]); X.plotSet(1, ref); newFlight(false); X.step(0);
    },
    onParam(k) {
      if (k === "site" || k === "bal" || k === "oz") { if (st.obs.length > 1 || st.run) X.note("Тохиргоо өөрчлөгдсөн тул шинэ нислэг бэлдэв"); newFlight(st.obs.length > 1); X.step(0); }
      else if (k === "zt") { layout(); X.step(2); }
    },
    onAction(k) {
      if (k === "go") {
        if (st.z >= burst - 1e-6 && st.obs.length > 1) { newFlight(true); return; }
        st.run = st.run ? 0 : 1; X.act("go", { n: st.run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: !!st.run }); X.step(1); screen();
      } else if (k === "mk") {
        const s = curStats(), ref = s && Number.isFinite(s.tp) ? s.tp : -1; st.mk.push([P.site, +P.zt, r2(ref)]); if (st.mk.length > 20) st.mk.shift(); X.step(2);
        X.note(ref > 0 ? `Тэмдэглэв: ${nf(+P.zt, 2)} км (зондын өгөгдлөөр ${nf(ref, 2)} км, зөрүү ${sgn(+P.zt - ref, 2)} км)` : `Тэмдэглэв: ${nf(+P.zt, 2)} км — зонд тропопаузаас дээш өгсөөгүй байна`, ref < 0);
      } else if (k === "new") newFlight(true);
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05);
      if (st.run) {
        st.z = r4(Math.min(burst, st.z + +P.rate * +P.spd * dt / 1000)); let k = st.obs.length;
        while (PR.z0 + 0.5 * k <= st.z + 1e-9) { record(k); k++; dirty = true; }
        if (st.z >= burst - 1e-6) finish(); else if (dirty && !Number.isFinite(tpm)) { const s = curStats(); if (s && s.top > s.tp + 2) { tpm = s.tp; layout(); X.note("Тропопауз илэрлээ — профилийг шалгана уу"); } }
        place(); if (g4(dt)) screen();
      }
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => {
      const m = PR.at(st.z), o = st.obs[st.obs.length - 1], s = curStats();
      return [["Зондын өндөр", nf(st.z, 2), "км"], ["Температур", nf(o ? o[1] : m.T, 1), "°C"], ["Даралт", nf(o ? o[2] : m.p, 1), "гПа"], ["Агаарын нягт", nf(m.rho, 3), "кг/м³"],
        ["Давхарга", LAYN[layerOf(st.z, Number.isFinite(tpm) ? tpm : 11)]], ["Бөмбөлгийн диаметр", nf(dia(), 1), "м"], ["Тропопауз (зондоор)", nf(s?.tp, 2), "км"],
        ["Тропосферийн хасалт", nf(s?.lapse, 2), "К/км"], ["Озоны оргил", s && s.om > 0 ? nf(s.oz, 1) : "—", "км"]];
    },
    busy: () => !!st.run,
    snap: () => pack({ seed: st.seed, nf: st.nf, z: st.z, run: st.run, obs: st.obs, fl: st.fl, mk: st.mk }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.nf = Math.round(num(s.nf, 1, 1e6, 1));
      PR = atmProf(P.site); const R = rx(hash(st.seed, st.nf, 77)); burst = r2(BAL[P.bal][0] + (R() - 0.5) * 3 - (P.oz ? 1 : 0));
      st.obs = arrN(s.obs, 260, (o) => o.length >= 4 ? [num(o[0], 0, 120, 0), num(o[1], -120, 120, 0), num(o[2], 1e-4, 1100, 1), num(o[3], -1, 100, -1)] : null);
      st.z = r4(num(s.z, PR.z0, burst, PR.z0)); st.run = s.run && st.z < burst ? 1 : 0;
      st.fl = arrN(s.fl, 12, (f) => f.length >= 7 ? [oneOf(f[0], SK, "std"), num(f[1], 0, 60, 0), num(f[2], -1, 60, -1), num(f[3], -1, 20, -1), num(f[4], -1, 60, -1), num(f[5], -1, 60, -1), f[6] ? 1 : 0] : null);
      st.mk = arrN(s.mk, 20, (m) => m.length >= 3 ? [oneOf(m[0], SK, "std"), num(m[1], 0, 30, 11), num(m[2], -1, 60, -1)] : null);
      const cs = curStats(); tpm = cs && (st.z >= burst - 1e-6 || cs.top > cs.tp + 2) ? cs.tp : NaN;
      X.act("go", st.z >= burst - 1e-6 && st.obs.length > 1 ? { n: "Шинэ нислэг", icon: "reset", on: false } : { n: st.run ? "Түр зогсоох" : st.obs.length > 1 ? "Үргэлжлүүлэх" : "Хөөргөх",
        icon: st.run ? "pause" : "play", on: !!st.run });
      dirty = true; layout(); place(); screen();
    },
  };
};

/* ======================= temp — агаарын температурын хэмжилт ======================= */
const PLC = { sun: "Нарны шууд тусгалд, 2 м (хамгаалалтгүй)", low: "Газраас 0.5 м (жижиг бүхээгт)", high: "Шон дээр 10 м (цацрагийн хамгаалалттай)", wall: "Барилгын ханан дээр, сүүдэрт 2 м" };
const PLS = { sun: "Нарны тусгалд", low: "0.5 м", high: "10 м", wall: "Хананд" }, PLK = Object.keys(PLC), SYN8 = [2, 5, 8, 11, 14, 17, 20, 23], CLI4 = [1, 7, 13, 19];
const MONN = { 0: "1-р сар", 3: "4-р сар", 6: "7-р сар", 9: "10-р сар" };
// байрлалын алдаа, °C (сургалтын утга): нар — шууд цацрагаар халах (салхи багасгана), шөнө цацрагаар хөрөх; 0.5 м — өдөр газрын халалт, шөнө газрын инверс;
// 10 м — эсрэгээр (өдөр адиабат хөргөлт, шөнө инверсийн дээд хэсэг дулаан); хана — нарны дулааныг хуримтлуулж 2–4 цагийн дараа ялгаруулна
function plErr(W, pl, h) {
  const S = W.S(h), N = W.N(h), c = W.c;
  if (pl === "sun") return 6 * S * c - 0.8 * N * c;
  if (pl === "low") return 2.3 * S * c - 2.8 * N * c;
  if (pl === "high") return -0.6 * S - 0.1 + 2.3 * N * c;
  return 1.5 * W.S(h - 3) * c + (W.Tm < 0 ? 0.9 : 0.3);
}
// өнгөлөг нарны байрлал (хойд = +z камер тал, зүүн = −x): az 0 = хойд, цагийн зүүгээр
const sunXYZ = (alt, az, R, c = [0, 0, -1]) => [c[0] - Math.sin(az * D2R) * Math.cos(alt * D2R) * R, c[1] + Math.sin(alt * D2R) * R * 0.92, c[2] + Math.cos(az * D2R) * Math.cos(alt * D2R) * R];

M.temp = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), day: 1, h: 0, run: 0, rs: -1, obs: [], cmp: [], sums: [] };
  let W = null, mmK = "", mmV = [0, 0], dirty = true;
  const g6 = KIT.gate(6), gB = KIT.gate(4);
  const box = (h) => r1(W.T(h)), plv = (h, pl = P.pl) => r1(W.T(h) + plErr(W, pl, h));
  function maxMin(h) {
    const k = `${h}|${st.rs}|${st.day}`; if (k === mmK) return mmV; let a = W.T(h), b = a;
    for (let t = st.rs >= 0 ? st.rs : 0; t < h; t += 0.05) { const v = W.T(t); if (v > a) a = v; if (v < b) b = v; }
    if (st.rs < 0) { a = Math.max(a, W.yMax); b = Math.min(b, W.yMin); } mmK = k; mmV = [r1(a), r1(b)]; return mmV;
  }
  /* ---- 3D ---- */
  ground(X); const sunM = new T.Mesh(K.ballGeo(), X.mat("#fde68a", { e: "#fbbf24", ei: 2.2 })); sunM.scale.setScalar(0.42); X.g.add(sunM); X.tag(sunM, "Нар — өндрөөс нь цацрагийн алдаа хамаарна");
  const SX0 = -4.7, SZ0 = -0.6; X.tag(K.put(scrBox(K), SX0, 0, SZ0), "Цаг уурын бүхээг (Стивенсон) — жалюзтай цагаан хана нарны цацрагаас хамгаалж, агаар чөлөөтэй урсана; термометр газраас 2 м");
  const tD = thermo(X, K, { len: 0.78, min: -40, max: 50, w: 0.14 }); tD.g.position.set(SX0 - 0.45, SCRY + 0.06, SZ0 - 0.12); X.g.add(tD.g); X.tag(tD.g, "Хуурай (станцын) термометр — агаарын одоогийн температур");
  const tX = thermo(X, K, { len: 0.7, min: -40, max: 50, hg: true, cstr: true, hor: true, w: 0.13 }); tX.g.rotation.z = -Math.PI / 2; tX.g.position.set(SX0 - 0.22, SCRY + 0.74, SZ0 - 0.02); X.g.add(tX.g);
  X.tag(tX.g, "Максимум термометр (мөнгөн ус, нарийсгалтай) — хөрөхөд багана тасарч хамгийн их утгыг хадгална; сэгсэрч тохируулна");
  const tN = thermo(X, K, { len: 0.7, min: -40, max: 50, liq: "#60a5fa", idx: true, hor: true, w: 0.13 }); tN.g.rotation.z = -Math.PI / 2; tN.g.position.set(SX0 - 0.22, SCRY + 0.36, SZ0 - 0.02); X.g.add(tN.g);
  X.tag(tN.g, "Минимум термометр (спирт, заагчтай) — спирт агшихад заагчийг чирж хамгийн бага утгад үлдээнэ; хазайлгаж тохируулна");
  const tg = K.put(K.sculpt("gatm-tgraph", (s) => s.box(0.46, 0.06, 0.26, 0, 0, 0, "#1f2937").cyl(0.08, 0.08, 0.16, 0.08, 0.06, 0, "#e5e7eb").rod([-0.18, 0.12, 0], [0.02, 0.14, 0.02], 0.008, "#7c3aed")
    .box(0.03, 0.08, 0.12, -0.18, 0.06, 0, "#94a3b8", { m: 1 })), SX0 + 0.32, SCRY + 0.06, SZ0 - 0.05);
  X.tag(tg, "Термограф — биметалл мэдрэгчээр температурыг туузан дээр тасралтгүй бичнэ (самбар дээрх нил ягаан муруй)");
  // туршилтын байрлалууд
  const PSX = { sun: [-2.7, 0.9], low: [-1.3, 1.6], high: [-7.1, -2.4], wall: [-1.0, -2.25] }, TP = {};
  K.put(K.sculpt("gatm-post", (s) => s.cyl(0.04, 0.05, 2.0, 0, 0, 0, "#94a3b8", { m: 0.6 }).box(0.34, 0.04, 0.04, 0.16, 1.82, 0, "#94a3b8", { m: 0.6 })), PSX.sun[0], 0, PSX.sun[1]);
  TP.sun = thermo(X, K, { len: 0.55, min: -40, max: 50, w: 0.12 }); TP.sun.g.position.set(PSX.sun[0] + 0.3, 1.2, PSX.sun[1] + 0.04);
  K.put(scrBox(K), PSX.low[0], 0, PSX.low[1], 0, 0.42); TP.low = thermo(X, K, { len: 0.32, min: -40, max: 50, w: 0.08 }); TP.low.g.position.set(PSX.low[0] - 0.12, SCRY * 0.42 + 0.04, PSX.low[1] - 0.05);
  K.put(K.sculpt("gatm-pole10", (s) => { s.cyl(0.06, 0.09, 5.4, 0, 0, 0, "#cbd5e1", { m: 0.8 }).box(0.5, 0.04, 0.04, 0.25, 5.1, 0, "#94a3b8", { m: 1 });
    for (let i = 0; i < 7; i++) s.cyl(0.17, 0.19, 0.035, 0.5, 4.86 + i * 0.07, 0, "#f8fafc"); }), PSX.high[0], 0, PSX.high[1]);
  TP.high = thermo(X, K, { len: 0.3, min: -40, max: 50, w: 0.08 }); TP.high.g.position.set(PSX.high[0] + 0.5, 4.5, PSX.high[1] + 0.2);
  K.put(K.sculpt("gatm-house", (s) => s.box(2.1, 1.7, 1.5, 0, 0, 0, "#e7d7b8").box(2.3, 0.08, 1.7, 0, 1.7, 0, "#7f1d1d").box(2.3, 0.07, 0.95, 0, 1.92, 0.42, "#991b1b", { rx: 0.5 })
    .box(2.3, 0.07, 0.95, 0, 1.92, -0.42, "#991b1b", { rx: -0.5 }).box(0.5, 1.0, 0.04, -0.6, 0, 0.76, "#78350f").box(0.5, 0.45, 0.04, 0.45, 0.85, 0.76, "#93c5fd")), PSX.wall[0], 0, PSX.wall[1]);
  TP.wall = thermo(X, K, { len: 0.5, min: -40, max: 50, w: 0.11 }); TP.wall.g.position.set(PSX.wall[0] + 0.05, 0.95, PSX.wall[1] + 0.8);
  PLK.forEach((k) => { X.g.add(TP[k].g); X.tag(TP[k].g, PLC[k]); });
  const ring = new T.Mesh(K.geo("gatm-tor", () => new T.TorusGeometry(0.64, 0.035, 8, 40)), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.6 })); ring.rotation.x = Math.PI / 2; X.g.add(ring);
  K.put(human(K, "#1d4ed8"), SX0 + 0.9, 0, SZ0 + 1.1, -2.6);
  const lBox = K.label("", [SX0, SCRY + 1.5, SZ0]), lMM = K.label("", [SX0 + 0.1, SCRY + 1.85, SZ0], { wide: true }), lPl = K.label("", [0, 0, 0], { cls: "hot" }), lSun = K.label("", [0, 0, 0], { wide: true });
  /* ---- самбар ---- */
  const bd = G.board(1024, 640, { w: 6.6, at: [4.5, 0, -1.45], tilt: -0.14, title: "Термограф ба хоногийн дүн" });
  function sumNow() {
    const pick = (hs) => { const v = hs.map((hh) => st.obs.find((o) => Math.abs(o[0] - hh) < 0.13)); return { n: v.filter(Boolean).length, m: v.every(Boolean) ? v.reduce((a, o) => a + o[1], 0) / v.length : NaN }; };
    const a = pick(SYN8), b = pick(CLI4), [mx, mn] = maxMin(st.h), valid = st.rs >= 0 && st.rs <= 1 && st.h >= 23;
    return { m8: a.m, n8: a.n, m4: b.m, n4: b.n, mx, mn, mm: (mx + mn) / 2, valid, amp: mx - mn, tru: st.h >= 23.99 ? W.mean : NaN };
  }
  function drawBoard() {
    const c = bd.ctx, Wd = 1024, H = 640; bg(c, Wd, H, "#fdfaf3"); const S = sumNow();
    tx(c, `${W.s.name}, ${MONN[P.mon]} · үүлшил ${P.cl}/10 · салхи ${nf(+P.v, 1)} м/с`, 16, 24, { s: 21, w: 800, c: "#1e3a8a", max: 640 });
    const tr = [], ob = [], op = []; for (let h = 0; h <= st.h + 1e-9; h += 0.25) tr.push([h, W.T(h)]); for (const o of st.obs) { ob.push([o[0], o[1]]); op.push([o[0], o[3]]); }
    let lo = 1e9, hi = -1e9; for (let h = 0; h <= 24; h += 0.5) { for (const k of PLK) { const v = W.T(h) + plErr(W, k, h); lo = Math.min(lo, v); hi = Math.max(hi, v); } } lo = Math.min(lo, W.yMin);
      hi = Math.max(hi, W.yMax);
    plot(c, 6, 42, 650, H - 50, [{ pts: tr, c: "#7c3aed", w: 3, n: "термограф (бүхээг)" }, { pts: ob, c: "#dc2626", line: false, dots: 6, n: "хуурай термометр" }, { pts: op, c: "#ea580c", line: false, dots: 5,
      n: "туршилтын байрлал" }],
      { xr: [0, 24], yr: [Math.floor(lo - 1), Math.ceil(hi + 2)], xl: "Цаг (нарны цаг)", yl: "T, °C", s: 17, lines: SYN8.map((h) => ({ x: h, c: "#d6d3d1" })) });
    const f = (v) => (Number.isFinite(v) ? nf(v, 1) : "—");
    table(c, 668, 50, 346, 46, ["Арга", "T, °C"], [[`8 хугацаа (${S.n8}/8)`, f(S.m8)], [`4 хугацаа (${S.n4}/4)`, f(S.m4)], ["(Tmax + Tmin)/2", S.valid ? f(S.mm) : "—"], ["Далайц Tmax − Tmin", S.valid ? f(S.amp) : "—"],
      ["24 цагийн бичлэг", f(S.tru)]], { s: 17, cw: [2.1, 1] });
    let y = 50 + 46 * 6 + 30; const ln = (t, col = "#334155") => { tx(c, t, 676, y, { s: 17, c: col, max: 336 }); y += 30; };
    ln(`Максимум: ${f(S.mx)} °C · минимум: ${f(S.mn)} °C`); ln(st.rs >= 0 ? `Тохируулсан: ${hhmm(st.rs)}` : "Тохируулаагүй — өчигдрийн утга үлдсэн!", st.rs >= 0 ? "#15803d" : "#b91c1c");
    ln(`Нар мандах ${hhmm(W.sr)}, жаргах ${hhmm(W.ss)}`); ln(`Одоо ${hhmm(st.h)} · ажиглалт ${st.obs.length}`); tx(c, "Агаар — сургалтын загвар (станцын норм + шуугиан)", 676, H - 22, { s: 14, c: "#78716c", max: 336 });
    bd.dirty();
  }
  function scene() {
    const h = st.h, [mx, mn] = maxMin(h), tb = box(h); tD.set(tb); tX.set(mx); tN.set(tb); tN.idx(mn); PLK.forEach((k) => TP[k].set(plv(h, k)));
    const p = PSX[P.pl], hy = { sun: 1.9, low: 0.95, high: 5.4, wall: 1.7 }[P.pl]; ring.position.set(p[0] + (P.pl === "wall" ? 0 : 0.15), 0.1, p[1] + (P.pl === "wall" ? 0.9 : 0));
      lPl.at([p[0] + 0.3, hy + 0.35, p[1] + 0.3]);
    lPl.set(`${PLS[P.pl]}: ${nf(plv(h), 1)} °C (${sgn(plv(h) - tb)})`); lBox.set(`Бүхээг 2 м: ${nf(tb, 1)} °C`); lMM.set(`max ${nf(mx, 1)} · min ${nf(mn, 1)}`);
    const su = GK.sun(W.lat, W.doy, ((h % 24) + 24) % 24, W.s.at[0], W.s.at[0] / 15), q = sunXYZ(su.alt, su.az, 6.2); sunM.position.set(...q); sunM.visible = su.alt > -2;
    lSun.at([q[0], q[1] + 0.6, q[2]]); lSun.set(`нар ${nf(Math.max(0, su.alt), 0)}°`); lSun.show(su.alt > 0);
  }
  function newDay(inc) {
    if (inc) st.day++; W = wxDay(+P.stn, +P.mon, +P.cl, +P.v, hash(st.seed, st.day)); st.h = 0; st.run = 0; st.rs = -1; st.obs = []; mmK = ""; X.setParam("h", 0); X.plotClear();
    X.act("play", { n: "Хоногийг гүйлгэх", icon: "play", on: false }); dirty = true; scene();
  }
  function observe() {
    const h = st.h; if (st.obs.some((o) => Math.abs(o[0] - h) < 0.05 && o[2] === PLK.indexOf(P.pl))) { X.note("Энэ цагт энэ байрлалаар аль хэдийн бүртгэсэн", true); return; }
    const tb = box(h), tp = plv(h), [mx, mn] = maxMin(h); st.obs.push([r2(h), tb, PLK.indexOf(P.pl), tp, mx, mn]); if (st.obs.length > 48) st.obs.shift();
    const fl = W.S(h) > 0.3 ? 1 : W.N(h) > 0.5 ? 2 : 0; st.cmp.push([PLK.indexOf(P.pl), fl, r1(tp - tb)]); if (st.cmp.length > 80) st.cmp.shift();
    X.row([hhmm(h), nf(tb, 1), PLS[P.pl], nf(tp, 1), sgn(tp - tb), nf(mx, 1), nf(mn, 1)]); X.plot(0, r2(h), tb); X.plot(1, r2(h), tp);
    X.step(1); if (st.obs.length >= 3) X.step(3); dirty = true;
  }
  function daySum() {
    const S = sumNow(), f = (v) => (Number.isFinite(v) ? nf(v, 2) : "—"); if (!st.obs.length) { X.note("Эхлээд ажиглалт бүртгэнэ үү", true); return; }
    st.sums.push([+P.stn, +P.mon, Number.isFinite(S.m8) ? r2(S.m8) : -999, Number.isFinite(S.m4) ? r2(S.m4) : -999, S.valid ? r2(S.mm) : -999, Number.isFinite(S.tru) ? r2(S.tru) : -999,
      S.valid ? r1(S.amp) : -999, S.valid ? 1 : 0, S.n8]); if (st.sums.length > 12) st.sums.shift();
    X.result(`<b>Хоногийн дүн — ${esc(W.s.name)}, ${MONN[P.mon]}</b><br>8 хугацааны дундаж: <b>${f(S.m8)} °C</b> (${S.n8}/8 ажиглалт) · 4 хугацааны: ${f(S.m4)} °C · ` +
      `(Tmax + Tmin)/2 = ${S.valid ? f(S.mm) + " °C" : "— (max, min-ийг 01:00-ээс өмнө тохируулж, 23:00-оос хойш уншина)"}<br>` +
      `Далайц: ${S.valid ? f(S.amp) + " °C" : "—"} · 24 цагийн бичлэгийн дундаж: ${f(S.tru)} °C${Number.isFinite(S.tru) && Number.isFinite(S.m8) ? ` (8 хугацааны зөрүү ${sgn(S.m8 - S.tru, 2)})` : ""}<br>` +
      "Хоногийн муруй тэгш хэмгүй (өдөр хурдан халж, шөнө удаан хөрнө) тул (max + min)/2 нь жинхэнэ дунджаас ихэвчлэн 0.3–1 °C зөрнө.");
    X.step(4); dirty = true;
  }

  function score() {
    const PS = new Set(st.cmp.map((c) => c[0])), sd = st.cmp.filter((c) => c[0] === 0), c1 = st.sums.some((s) => s[8] >= 8) || sumNow().n8 >= 8, c2 = st.sums.some((s) => s[7] === 1),
      c3 = PS.size >= 3, c4 = sd.some((c) => c[1] === 1) && sd.some((c) => c[1] === 2), g = st.sums.find((s) => s[2] > -999 && s[5] > -999 && s[4] > -999 && Math.abs(s[2] - s[5]) <= 0.5), c5 = !!g;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0), dd = (k) => { const a = st.cmp.filter((c) => c[0] === k);
      return a.length ? nf(a.reduce((s, c) => s + c[2], 0) / a.length, 1) : "—"; };
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг хоногт 8 синоптик хугацаанд (02, 05 … 23) ажигласан (25)<br>${ok(c2)} Max, min термометрийг хоногийн эхэнд тохируулж, оройд уншсан (20)<br>` +
      `${ok(c3)} ${PS.size} өөр байрлалыг бүхээгтэй харьцуулсан (≥ 3, 20) — дундаж зөрүү: нар ${dd(0)}, 0.5 м ${dd(1)}, 10 м ${dd(2)}, хана ${dd(3)} °C<br>` +
      `${ok(c4)} Нарны тусгал дахь термометрийг өдөр ба шөнө хоёуланд нь хэмжсэн (15) — өдөр хэт өндөр, шөнө бага заана<br>` +
      `${ok(c5)} Хоногийн дундажийг 2 аргаар тооцож, 8 хугацааных 24 цагийн бичлэгээс ≤ 0.5 °C зөрсөн (20)${g ? ` — ${nf(g[2], 2)} ба ${nf(g[5], 2)} °C, (max+min)/2 = ${nf(g[4], 2)}` : ""}<br>` +
      "Лавлах: ДЦУБ — термометрийг газраас 1.25–2 м, сүүдэрт, агааржуулалттай бүхээгт; нарны шууд тусгалд алдаа 5–10 °C хүрнэ.");
    X.step(5);
  }
  return {
    title: "Агаарын температурын хэмжилт: бүхээг, максимум-минимум термометр, хэмжилтийн алдаа",
    goal: "Цаг уурын бүхээгийн <b>хуурай, максимум, минимум термометр</b> ба термографаар хоногийн температурын явцыг ажиглаж, <b>8 ба 4 хугацааны дундаж, (Tmax + Tmin)/2, далайц</b>-ыг тооцох; " +
      "термометрийг нарны шууд тусгалд, газрын ойролцоо, 10 м өндөрт, барилгын хананд байрлуулахад гарах <b>хэмжилтийн алдаа</b>-г хэмжиж тайлбарлах.",
    kit: ["Стивенсоны бүхээг (2 м)", "Хуурай термометр (−40…+50 °C, 0.2 °C хуваарь)", "Максимум (мөнгөн ус) ба минимум (спирт, заагчтай) термометр", "Термограф", "Туршилтын 4 байрлал: нарны тусгал, 0.5 м, 10 м, хана"],
    theory: "<b>Хоногийн явц:</b> газар нарны цацрагаар халж агаарыг доороос нь халаана — хамгийн бага температур нар мандахын өмнөхөн, хамгийн их нь 14–15 цагт; далайц үүлгүй, салхигүй, хуурай өдөр их.<br>" +
      "<b>Хоногийн дундаж:</b> 8 хугацааны (02, 05, 08, 11, 14, 17, 20, 23 цаг) дундаж, 4 хугацааны (01, 07, 13, 19), (T<sub>max</sub> + T<sub>min</sub>)/2 — муруй тэгш хэмгүй тул аргуудын хооронд зөрүү гарна.<br>" +
      "<b>Максимум термометр:</b> мөнгөн усны нарийсгал хөрөхөд баганыг тасалж хамгийн их утгыг хадгална — сэгсэрч тохируулна. " +
      "<b>Минимум термометр:</b> спирт дотор шилэн заагч хамгийн бага утгад үлдэнэ — хазайлгаж тохируулна.<br>" +
      "<b>Алдаа:</b> нарны шууд цацраг термометрийг агаараас хэдэн градусаар халаана (салхи сулруулна); газрын ойролцоо өдөр халуун, шөнө инверсээр хүйтэн; хана хуримтлуулсан дулаанаа оройд ялгаруулна. " +
      "Агаарын загвар — станцын сарын норм дээр суурилсан <b>сургалтын утга</b>.",
    safety: "Мөнгөн устай термометр хагарвал мөнгөн усыг гараар бүү хүр — тусгай цуглуулагч, хүхрийн нунтгаар цэвэрлэж, өрөөг агааржуулна. " +
      "10 м-ийн шон руу авирахдаа хамгаалах бүс зүүнэ; аянгатай үед шон, бүхээгт бүү ойрт.",
    steps: ["Станц, сар, үүлшил, салхийг сонгож, бүхээгийн багажуудтай танилцана.", "Хоногийн эхэнд max, min термометрийг тохируулж, синоптик хугацаа бүрт «Ажиглалт бүртгэх».",
      "Термометрийн байрлалыг (нар, 0.5 м, 10 м, хана) сольж бүхээгтэй харьцуулна.", "Өдөр ба шөнийн алдааны тэмдгийг харьцуулна.", "23:00-оос хойш «Хоногийн дүн» — дундаж, далайцыг 3 аргаар тооцно.",
        "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "stn", n: "Станц", opts: stnOpts(), v: 0 },
      { k: "mon", n: "Сар", opts: MON, v: 6 },
      { k: "cl", n: "Үүлшил", u: "балл", min: 0, max: 10, step: 1, v: 2 },
      { k: "v", n: "Салхины хурд", u: "м/с", min: 0, max: 8, step: 0.5, v: 1.5 },
      { k: "pl", n: "Туршилтын термометр", opts: PLK.map((k) => [k, PLC[k]]), v: "sun" },
      { k: "h", n: "Цаг", u: "", min: 0, max: 24, step: 0.25, v: 0, fmt: (v) => hhmm(v) },
    ],
    actions: [{ k: "play", n: "Хоногийг гүйлгэх", icon: "play", pri: true }, { k: "obs", n: "Ажиглалт бүртгэх", icon: "rec" }, { k: "rs", n: "Max/min тохируулах", icon: "reset" },
      { k: "sum", n: "Хоногийн дүн", icon: "board" }, { k: "new", n: "Шинэ өдөр", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Цаг", y: "T, °C", type: "scatter", xr: [0, 24], series: [{ n: "Бүхээг 2 м", c: "#dc2626" }, { n: "Туршилтын байрлал", c: "#ea580c" }] },
    cols: ["Цаг", "Бүхээг, °C", "Байрлал", "T, °C", "Зөрүү", "Max", "Min"],
    view: K.view({ w: 15.6, h: 7.2, target: [0, SM ? 3.1 : 2.5, 0], dir: [0, 0.32, 1] }),
    reset() { st.seed = seed0(); st.day = 1; st.cmp = []; st.sums = []; X.clearRows(); X.result(null); newDay(false); X.step(0); },
    onParam(k, v) {
      if (k === "stn" || k === "mon" || k === "cl" || k === "v") { if (st.obs.length) X.note("Нөхцөл өөрчлөгдсөн — шинэ хоног эхэллээ"); newDay(false); X.step(0); }
      else if (k === "pl") { scene(); X.step(2); }
      else if (k === "h") { st.h = r4(clamp(+v, 0, 24)); scene(); dirty = true; }
    },
    onAction(k) {
      if (k === "play") {
        if (!st.run && st.h >= 23.99) { st.h = 0; st.obs = []; st.rs = -1; mmK = ""; X.plotClear(); X.setParam("h", 0); }
        st.run = st.run ? 0 : 1; X.act("play", { n: st.run ? "Зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: !!st.run });
      } else if (k === "obs") observe();
      else if (k === "rs") { st.rs = st.h; mmK = ""; scene(); dirty = true; X.note(`${hhmm(st.h)}: максимумыг сэгсэрч, минимумын заагчийг спиртийн төгсгөлд хүргэв`); X.step(1); }
      else if (k === "sum") daySum();
      else if (k === "new") { newDay(true); X.note("Шинэ өдөр — өөр цаг агаар (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05);
      if (st.run) { st.h = r4(Math.min(24, st.h + dt)); if (st.h >= 24) { st.run = 0; X.act("play", { n: "Дахин гүйлгэх", icon: "play", on: false }); X.note("Хоног дууслаа — «Хоногийн дүн»"); }
        if (g6(dt) || !st.run) { X.setParam("h", r2(st.h)); scene(); dirty = true; } }
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => { const h = st.h, [mx, mn] = maxMin(h), tb = box(h), tp = plv(h);
      return [["Цаг", hhmm(h)], ["Бүхээг (2 м)", nf(tb, 1), "°C"], [PLS[P.pl], nf(tp, 1), "°C"], ["Байрлалын алдаа", sgn(tp - tb), "°C"], ["Максимум термометр", nf(mx, 1), "°C"],
        ["Минимум термометр", nf(mn, 1), "°C"], ["Нарны өндөр", nf(Math.max(0, W.alt(h)), 0), "°"], ["Ажиглалт", String(st.obs.length)]]; },
    busy: () => !!st.run,
    snap: () => pack({ seed: st.seed, day: st.day, h: st.h, run: st.run, rs: st.rs, obs: st.obs, cmp: st.cmp, sums: st.sums }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.day = Math.round(num(s.day, 1, 1e6, 1));
      W = wxDay(+P.stn, +P.mon, +P.cl, +P.v, hash(st.seed, st.day)); st.h = r4(num(s.h, 0, 24, 0)); st.run = s.run && st.h < 24 ? 1 : 0; st.rs = r4(num(s.rs, -1, 24, -1)); mmK = "";
      st.obs = arrN(s.obs, 48, (o) => o.length >= 6 ? [num(o[0], 0, 24, 0), num(o[1], -80, 80, 0), Math.round(num(o[2], 0, 3, 0)), num(o[3], -80, 90, 0), num(o[4], -80, 90, 0), num(o[5], -90, 80, 0)] : null);
      st.cmp = arrN(s.cmp, 80, (c) => c.length >= 3 ? [Math.round(num(c[0], 0, 3, 0)), Math.round(num(c[1], 0, 2, 0)), num(c[2], -30, 30, 0)] : null);
      st.sums = arrN(s.sums, 12, (q) => q.length >= 9 ? [Math.round(num(q[0], 0, 30, 0)), Math.round(num(q[1], 0, 11, 0)), num(q[2], -999, 80, -999), num(q[3], -999, 80, -999), num(q[4], -999, 80, -999),
        num(q[5], -999, 80, -999), num(q[6], -999, 80, -999), q[7] ? 1 : 0, Math.round(num(q[8], 0, 8, 0))] : null);
      X.act("play", { n: st.run ? "Зогсоох" : "Хоногийг гүйлгэх", icon: st.run ? "pause" : "play", on: !!st.run }); dirty = true; scene();
    },
  };
};

/* ======================= press — агаарын даралтын хэмжилт ======================= */
// хүндийн хүч (ДЦУБ-ын барометрийн засвар): g_φ,h = 9.80620·(1 − 0.0026442·cos2φ − 0.0000058·cos²2φ) − 3.086·10⁻⁶·h
const gPhi = (lat, h) => { const c = Math.cos(2 * lat * D2R); return 9.8062 * (1 - 0.0026442 * c - 0.0000058 * c * c) - 3.086e-6 * h; };
const ctHg = (t) => 1 - 1.634e-4 * t / (1 + 1.818e-4 * t);   // гуулин хуваарьтай мөнгөн усан барометрийг 0 °C-т шилжүүлэх
const reduceSL = (p, h, t) => p * Math.exp(G0 * h / (RD * (t + 273.15 + 0.0065 * h / 2)));
// далайн түвшний даралтын синоптик талбар (сургалтын): 1-р сар — Азийн (Сибирийн) антициклон, 7-р сар — Төв Азийн дулааны нам даралт; seed-ээр шилжинэ
function slpField(seed, mon) {
  const R = rx(hash(seed, mon, 11)), W = mon === 0;
  const C = W ? [93 + R() * 10, 48.5 + R() * 4, 30 + R() * 10, 950] : [101 + R() * 9, 41.5 + R() * 3, -(7 + R() * 4), 850];
  const E = [lerp(105, 118, R()), lerp(44, 51, R()), (R() < 0.5 ? -1 : 1) * (3 + R() * 4), 500], base = W ? 1019 : 1007, gx = (R() - 0.5) * 0.3;
  const gs = (q, lon, lat) => { const d = GK.hav([lon, lat], [q[0], q[1]]); return q[2] * Math.exp(-(d * d) / (2 * q[3] * q[3])); };
  return (lon, lat) => base + gs(C, lon, lat) + gs(E, lon, lat) + gx * (lon - 104);
}
M.press = (X, K, B, G, D0) => {
  const P = X.p, SM = K.small, Dd = D0 || D(), st = { seed: seed0(), red: [], hk: [], maps: [], fit: null, mp: 0 };
  let F = null, SN = null, TG = null, Tr = null, path = [], hiker = null, hp = null, dirty = true, mapCache = null;
  const gB = KIT.gate(4), stn = () => MNS()[+P.stn] || MNS()[0];
  // станцын нөхцөл (seed, сар): агаарын T, барометрийн өрөөний T, анероидын хазайлт
  function cond(si) {
    const s = MNS()[si], R = rx(hash(st.seed, +P.mon, si, 3)), ta = r1(s.t[+P.mon] + (R() - 0.5) * 4), tb = r1(18 + (R() - 0.5) * 6), p0 = F(s.at[0], s.at[1]), ps = p0 / reduceSL(1, s.elev, ta);
    const g = gPhi(s.at[1], s.elev), hT = r1(ps / (1.33322 * g / G0) / ctHg(tb) + (R() - 0.5) * 0.2), an = r1(ps + (R() - 0.5) * 3 + 0.02 * (tb - 20));
    return { s, ta, tb, hT, g, h0: hT * ctHg(tb), p: hT * ctHg(tb) * 1.33322 * g / G0, an, p0true: p0 };
  }
  /* ---- 3D: уулын зам ---- */
  ground(X, 15.6, 6.8, "#7a9a5a");
  function buildHill() {
    const s = stn(), g0 = GK.terrain(hash(st.seed, 9), { n: 65, kind: "mount", cell: 60, relief: 1300 }), j0 = 12, g = GK.grid(65, 41, 0, 60), mn = GK.gstats(g0).min;
    for (let j = 0; j < 41; j++) for (let i = 0; i < 65; i++) g.a[j * 65 + i] = g0.a[(j + j0) * 65 + i] - mn + s.elev - 40;
    if (!TG) { TG = G.terrain(g, { size: 6.2, hx: 0.6, at: [-4.6, 0, 0.2], color: "elev", tag: "Уулын загвар — анероид барометртай өндөр рүү өгсөнө" }); }
    else TG.set(g, { rebase: true });
    let bi = 0, bv = 1e9, ti = 0, tv = -1e9; for (let i = 2; i < 63; i++) { const v = g.a[39 * 65 + i]; if (v < bv) { bv = v; bi = i; } } for (let k = 0; k < g.a.length; k++) if (g.a[k] > tv) { tv = g.a[k]; ti = k; }
    const a = [bi, 39], b = [ti % 65, Math.floor(ti / 65)]; path = []; for (let q = 0; q <= 40; q++) { const u = q / 40; path.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]); }
    if (Tr) Tr.set(path); else Tr = TG.line(path, "#facc15", { max: 41, lift: 0.03 });
    if (!hiker) { hiker = human(K, "#dc2626"); hiker.scale.setScalar(0.24); TG.g.add(hiker); } hike();
  }
  const zAt = (u) => { const q = clamp(u, 0, 1) * 40, k = Math.min(39, Math.floor(q)), f = q - k, a = path[k], b = path[k + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };
  function hikeP(z) { const s = stn(), c = cond(+P.stn), tm = c.ta - 0.0065 * (z - s.elev) / 2, R = rx(hash(st.seed, Math.round(z), 21));
    return c.an - c.p + c.p * Math.exp(-G0 * (z - s.elev) / (RD * (tm + 273.15))) + (R() - 0.5) * 0.4; }
  function hike() {
    const [i, j] = zAt(+P.hike / 100), g = TG.grid(), z = GK.bil(g, i, j), w = (TG.g.updateMatrixWorld(true), TG.c2w(i, j, 0)); TG.place(hiker, i, j); hiker.rotation.y = Math.PI;
    hp = { i, j, z, p: r1(hikeP(z)), t: r1(cond(+P.stn).ta - 0.0065 * (z - stn().elev)) }; lH.at([w.x, w.y + 0.85, w.z]); lH.set(`${nf(hp.z, 0)} м · ${nf(hp.p, 1)} гПа`);
  }
  /* ---- 3D: барометрийн өрөө ---- */
  const BX = 0.5, BZ = -1.7, HB = (mm) => 2.0 + (clamp(mm, 380, 820) - 400) / 400 * 1.55;
  K.put(K.sculpt("gatm-fortin", (s) => s.box(0.6, 3.95, 0.06, 0, 0.05, -0.07, "#8b5a2b").cyl(0.055, 0.055, 2.95, 0, 0.72, 0.03, "#b8892d", { m: 0.8, r: 0.3 })
    .cyl(0.14, 0.14, 0.44, 0, 0.3, 0.03, "#b8892d", { m: 0.8, r: 0.3 }).cyl(0.03, 0.03, 0.2, 0, 0.1, 0.03, "#78350f").cyl(0.075, 0.06, 0.12, 0, 3.66, 0.03, "#b8892d", { m: 0.8 })
    .box(0.05, 0.25, 0.05, 0, 3.78, -0.03, "#57534e")), BX, 0, BZ);
  const sc = mkCv(96, 960), c2 = sc.getContext("2d"); c2.fillStyle = "#fffdf3"; c2.fillRect(0, 0, 96, 960); c2.fillStyle = "#111827";
  const yPx = (mm) => 960 * (1 - (HB(mm) - 2.0) / 1.62) - 6; for (let mm = 400; mm <= 800; mm++) { const y = yPx(mm), b = mm % 10 === 0; c2.fillRect(2, y, b ? 26 : mm % 5 ? 10 : 18, b ? 2 : 1);
    if (b) { c2.font = FL(15, 800); c2.textBaseline = "middle"; c2.fillText(String(mm), 30, y); } }
  for (let hp0 = 540; hp0 <= 1060; hp0 += 20) { const y = yPx(hp0 / 1.33322); c2.fillRect(80, y, 14, 1.5); c2.font = FL(12, 700); c2.textAlign = "right"; c2.fillText(String(hp0), 78, y); c2.textAlign = "left"; }
  const plate = new T.Mesh(unitPlane(K), cvMat(K, sc, { r: 0.7 })); plate.scale.set(0.26, 1.62, 1); plate.position.set(BX + 0.02, 2.0 + 0.81, BZ + 0.1); X.g.add(plate);
  const hgCol = new T.Mesh(K.boxGeo(), X.mat("#d1d5db", { m: 0.9, r: 0.2 })); hgCol.scale.set(0.022, 1, 0.022); hgCol.position.set(BX - 0.13, 0.74, BZ + 0.12); X.g.add(hgCol);
  const glass = new T.Mesh(K.rodGeo(), X.glass()); glass.scale.set(0.02, 3.0, 0.02); glass.position.set(BX - 0.13, 0.7, BZ + 0.12); glass.renderOrder = 2; X.g.add(glass);
  const vern = X.box(0.1, 0.07, 0.05, "#ca8a04", { m: 0.8, r: 0.3 }); X.g.add(vern);
  const tAtt = thermo(X, K, { len: 0.5, min: -10, max: 40, w: 0.09 }); tAtt.g.position.set(BX + 0.21, 1.05, BZ + 0.05); X.g.add(tAtt.g);
  X.tag(plate, "Фортены мөнгөн усан барометр — баганын өндрийг мм-ээр (нониусаар 0.1 мм) уншиж, наалттай термометрээр засна");
  const an = dial(X, K, { r: 0.42, min: 600, max: 1060, step: 5, lab: 50, title: "АНЕРОИД", unit: "гПа", ref: true, fs: 30 }); an.g.position.set(BX + 1.25, 1.6, BZ + 0.2); X.g.add(an.g);
  X.add(K.sculpt("gatm-antab", (s) => s.box(0.9, 0.05, 0.6, 0, 1.05, 0, "#a16207").cyl(0.04, 0.05, 1.05, 0, 0, 0, "#78350f").box(0.12, 0.55, 0.12, 0, 1.08, -0.15, "#57534e")), BX + 1.25, 0, BZ + 0.1);
  X.tag(an.g, "Анероид барометр — вакуум хайрцагны хэв гажилтаар даралтыг заана; шар заагч — өмнөх уншилт (хандлага)");
  const lB = K.label("", [BX, 4.1, BZ]), lA = K.label("", [BX + 1.25, 2.25, BZ + 0.2], { wide: true }), lH = K.label("", [0, 0, 0], { cls: "hot" });
  /* ---- самбар: изобарын зураг ---- */
  const bd = G.board(1024, 640, { w: 5.8, at: [5.0, 0, -1.25], tilt: -0.16, title: "Изобарын зураг (далайн түвшинд шилжүүлсэн)" });
  const BB = [87.3, 41.2, 120.3, 52.5];
  function buildMap() {
    const mon = +P.mon, pts = st.red.filter((r) => r[1] === mon), v = P.mapv === "sea" ? 3 : 2; if (pts.length < 3) return null;
    const w = 66, h = 30, dx = (BB[2] - BB[0]) / w, dy = (BB[3] - BB[1]) / h, pp = pts.map((r) => { const s = MNS()[r[0]]; return { x: (s.at[0] - BB[0]) / dx - 0.5, y: (BB[3] - s.at[1]) / dy - 0.5, v: r[v] }; });
    const g = GK.interp(pp, w, h, { method: "idw", p: 2 }); g.bbox = [BB[0], BB[1], BB[2], BB[3]];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!Dd.MN.inside(BB[0] + (i + 0.5) * dx, BB[3] - (j + 0.5) * dy)) g.a[j * w + i] = NaN;
    const s = GK.gstats(g), stp = P.mapv === "sea" ? 4 : 20, lv = []; for (let q = Math.ceil(s.min / stp) * stp; q <= s.max; q += stp) lv.push(q);
    const ln = GK.contours(g, lv).map((c) => ({ level: c.level, lines: c.lines.map((l) => l.map(([x, y]) => [BB[0] + (x + 0.5) * dx, BB[3] - (y + 0.5) * dy])) }));
    let kx = 0, kn = 0; for (let k = 0; k < g.a.length; k++) { if (g.a[k] > g.a[kx] || !(g.a[kx] === g.a[kx])) kx = k; if (g.a[k] < g.a[kn] || !(g.a[kn] === g.a[kn])) kn = k; }
    const ll = (k) => [BB[0] + ((k % w) + 0.5) * dx, BB[3] - (Math.floor(k / w) + 0.5) * dy];
    return { g, ln, s, stp, hi: ll(kx), lo: ll(kn), mon, v: P.mapv, n: pts.length };
  }
  function drawBoard() {
    const c = bd.ctx, Wd = 1024, H = 640, mon = +P.mon; bg(c, Wd, H); const mp = st.mp ? mapCache : null;
    tx(c, `${MONN[mon]} · ${P.mapv === "sea" ? "далайн түвшний даралт, изобар 4 гПа" : "станцын түвшний даралт (засаагүй), 20 гПа"}`, 14, 22, { s: 20, w: 800, c: "#1e3a8a", max: 700 });
    const Mm = GK.map2d(c, { x: 8, y: 40, w: 700, h: 470, bbox: BB }); Mm.bg("#dbeafe").poly(Dd.MN.outline, "#f8fafc", "#475569", 1.6).grat(5, { labels: true, size: 11 });
    if (mp) { Mm.raster(mp.g, "div", 0.55, { min: mp.s.min - 1, max: mp.s.max + 1 });
      for (const L0 of mp.ln) { for (const l of L0.lines) Mm.line(l, "#1e3a8a", 2); const l = L0.lines.sort((a, b) => b.length - a.length)[0];
        if (l && l.length > 3) Mm.text(l[l.length >> 1], String(L0.level), { size: 13, color: "#1e3a8a" }); }
      if (mp.s.max - mp.s.min > 3 && P.mapv === "sea") { Mm.text(mp.hi, "Ө", { size: 30, color: "#1d4ed8" }); Mm.text(mp.lo, "Н", { size: 30, color: "#b91c1c" }); } }
    for (const r of st.red.filter((q) => q[1] === mon)) { const s = MNS()[r[0]]; Mm.pt(s.at, 4, "#dc2626"); Mm.text(s.at, nf(P.mapv === "sea" ? r[3] : r[2], 1), { size: 12, dy: -11 }); }
    Mm.pt(stn().at, 6, "#f59e0b", "#0f172a"); Mm.frame();
    tx(c, "Ө — өндөр даралт (антициклон), Н — нам даралт (циклон) · " + (Dd.NOTE || ""), 14, 528, { s: 13, c: "#64748b", max: 700 });
    const cc = cond(+P.stn), f2 = (v) => nf(v, 2), done = st.red.find((r) => r[0] === +P.stn && r[1] === mon), x0 = 724; let y = 50;
    const ln = (t, o = {}) => { tx(c, t, x0, y, { s: o.s || 17, w: o.w || 600, c: o.c || "#0f172a", max: 290 }); y += o.dy || 27; };
    ln(cc.s.name + ` (${nf(cc.s.elev, 0)} м)`, { s: 19, w: 800, c: "#1e3a8a", dy: 32 }); ln(`Багана h = ${nf(cc.hT, 1)} мм`); ln(`Наалттай термометр t = ${nf(cc.tb, 1)} °C`);
    if (done) { ln(`h₀ = h·(1 − 1.634·10⁻⁴t) = ${f2(cc.h0)}`, { c: "#334155" }); ln(`g = ${nf(cc.g, 4)} м/с²`, { c: "#334155" }); ln(`p = h₀·1.33322·g/g₀ = ${f2(cc.p)} гПа`, { w: 800 });
      ln(`Агаар t = ${nf(cc.ta, 1)} °C`); ln("p₀ = p·exp(gh / R·Tₘ)", { c: "#334155" }); ln(`p₀ = ${f2(reduceSL(cc.p, cc.s.elev, cc.ta))} гПа`, { w: 800, c: "#b91c1c" }); }
    else ln("«Барометр унших» — засвар, p₀-г тооцно", { c: "#64748b" });
    y += 8; ln(`Хэмжсэн станц (${MONN[mon]}): ${st.red.filter((r) => r[1] === mon).length}/${MNS().length}`, { w: 700 });
    if (st.hk.length) ln(`Уулын зам: ${st.hk.length} цэг${st.fit ? `, H = ${nf(st.fit[0] / 1000, 2)} км` : ""}`, { w: 700 });
    bd.dirty();
  }
  function scene() {
    const cc = cond(+P.stn); hgCol.scale.y = Math.max(0.01, HB(cc.hT) - 0.74); vern.position.set(BX - 0.13, HB(cc.hT), BZ + 0.15); tAtt.set(cc.tb); an.set(cc.an);
    const pr = st.red.filter((r) => r[1] === +P.mon && r[0] === +P.stn)[0]; an.ref(pr ? pr[4] : cc.an);
    lB.set(`Hg ${nf(cc.hT, 1)} мм · ${nf(cc.tb, 1)} °C`); lA.set(`Анероид ${nf(cc.an, 1)} гПа`); dirty = true;
  }
  function refield() { F = slpField(st.seed, +P.mon); scene(); }
  function readStn() {
    const cc = cond(+P.stn), p0 = reduceSL(cc.p, cc.s.elev, cc.ta), mon = +P.mon; st.red = st.red.filter((r) => !(r[0] === +P.stn && r[1] === mon));
    st.red.push([+P.stn, mon, r2(cc.p), r2(p0), cc.an]); if (st.red.length > 40) st.red.shift();
    X.row([cc.s.name, nf(cc.s.elev, 0), nf(cc.tb, 1), nf(cc.hT, 1), nf(cc.p, 2), nf(cc.an, 1), nf(p0, 1)]); X.step(1); X.step(2);
    X.note(`${cc.s.name}: p = ${nf(cc.p, 1)} гПа → далайн түвшинд ${nf(p0, 1)} гПа (+${nf(p0 - cc.p, 1)})`); scene();
  }
  function drawMap() {
    const m = buildMap(); if (!m) { X.note("Изобар зурахад дор хаяж 3 (зөвлөмж ≥ 8) станцыг уншиж шилжүүлнэ үү", true); return; }
    mapCache = m; st.mp = 1; st.maps.push([m.mon, m.n, m.v === "sea" ? 1 : 0]); if (st.maps.length > 20) st.maps.shift(); X.step(3); dirty = true;
    X.note(m.v === "sea" ? `Изобар: ${m.n} станц, ${nf(m.s.min, 0)}–${nf(m.s.max, 0)} гПа` : "Засаагүй даралт газрын өндрийг л давтана — далайн түвшинд шилжүүлэх шаардлагатай");
  }
  function hikeRec() {
    if (!hp) return;
    if (st.hk.some((q) => Math.abs(q[0] - hp.z) < 15)) { X.note("Энэ өндөрт аль хэдийн хэмжсэн — өөр цэг рүү өгсөнө үү", true); return; }
    st.hk.push([r1(hp.z), hp.p, hp.t]); if (st.hk.length > 30) st.hk.shift(); X.plotSet(0, st.hk.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0]));
      X.row([`Зам ${P.hike} %`, nf(hp.z, 0), nf(hp.t, 1), "—", "—", nf(hp.p, 1), "—"]); X.step(4); dirty = true;
  }
  function fitH() {
    if (st.hk.length < 3) { X.note("Дор хаяж 3 өндөрт хэмжинэ үү", true); return; }
    const f = BIZ.ols(st.hk.map((q) => q[0]), st.hk.map((q) => Math.log(q[1]))); if (!f.ok) return; const H = -1 / f.b[1], tm = st.hk.reduce((a, q) => a + q[2], 0) / st.hk.length, Ht = RD * (tm + 273.15) / G0;
    st.fit = [r1(H), r1(Ht), st.hk.length]; const z0 = Math.min(...st.hk.map((q) => q[0])), z1 = Math.max(...st.hk.map((q) => q[0])), p0 = Math.exp(f.b[0]), pts = [];
    for (let z = z0; z <= z1 + 1; z += (z1 - z0) / 20 || 1) pts.push([r1(z), r2(p0 * Math.exp(-z / H))]); X.plotSet(1, pts);
    X.result(`<b>Барометрийн томьёо:</b> ln p = ${nf(f.b[0], 4)} − z/${nf(H, 0)} (R² = ${nf(f.r2, 4)}) → <b>H = ${nf(H / 1000, 2)} км</b>; онолын H = R<sub>d</sub>T̄/g = ${nf(Ht / 1000, 2)} км ` +
      `(T̄ = ${nf(tm, 1)} °C), зөрүү ${nf((H / Ht - 1) * 100, 1)} %. Барометрийн шат (1 гПа-д ногдох өндөр) доод цэгт ≈ ${nf(H / (p0 * Math.exp(-z0 / H)), 1)} м.`);
    X.step(5); dirty = true;
  }
  function score() {
    const by = {}; for (const r of st.red) by[r[1]] = (by[r[1]] || 0) + 1; const c1 = Object.values(by).some((n) => n >= 8), c2 = st.maps.some((m) => m[1] >= 8 && m[2]),
      c3 = new Set(st.maps.filter((m) => m[2]).map((m) => m[0])).size >= 2;
    const zs = st.hk.map((q) => q[0]), c4 = st.hk.length >= 5 && Math.max(...zs) - Math.min(...zs) >= 600, c5 = !!st.fit && Math.abs(st.fit[0] / st.fit[1] - 1) <= 0.12;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг улиралд ≥ 8 станцын барометрийг уншиж, далайн түвшинд шилжүүлсэн (25) — ${Object.entries(by).map(([m, n]) => `${MONN[m]}: ${n}`).join(", ") || "0"}<br>` +
      `${ok(c2)} ≥ 8 станцаар изобарын зураг байгуулсан (20)<br>${ok(c3)} 1 ба 7-р сарын даралтын төвийг харьцуулсан (15) — өвөл Азийн антициклон, зун дулааны нам даралт<br>` +
      `${ok(c4)} Уулын замд ≥ 5 өндөрт, ≥ 600 м зөрүүтэй хэмжсэн (20)<br>` +
      `${ok(c5)} Барометрийн томьёогоор H-ийг онолынхоос ≤ 12 % зөрүүтэй олсон (20)${st.fit ? ` — ${nf(st.fit[0] / 1000, 2)} км / ${nf(st.fit[1] / 1000, 2)} км` : ""}<br>` +
      "Лавлах: далайн түвшинд 1013.25 гПа = 760 мм мөнгөн ус; газрын ойролцоо 8 м өгсөхөд ≈ 1 гПа буурна; Улаанбаатарт (1350 м) ≈ 860–880 гПа.");
    X.step(5);
  }
  return {
    title: "Агаарын даралтын хэмжилт: мөнгөн усан ба анероид барометр, барометрийн томьёо, изобар",
    goal: "Фортены <b>мөнгөн усан барометр</b>-ийн баганыг уншиж температур, хүндийн хүчний засвар хийн даралтыг гПа-аар тооцох, <b>анероид</b>-той харьцуулах; станцын даралтыг " +
      "<b>далайн түвшинд шилжүүлж</b> Монголын станцуудаар <b>изобарын зураг</b> байгуулах; уулын замд өгсөж <b>барометрийн томьёо</b>-гоор өндрийн хуваарь H-ийг олох.",
    kit: ["Фортены мөнгөн усан барометр (нониус 0.1 мм, наалттай термометр)", "Анероид барометр (600–1060 гПа)", "Монголын 15 станц (өндөр — бодит)", "Уулын загвар, зөөврийн анероид", "Изобарын зургийн самбар"],
    theory: "<b>Мөнгөн усан барометр:</b> p = ρ<sub>Hg</sub>·g·h; 760 мм (0 °C, g₀ = 9.80665) = 1013.25 гПа, 1 мм = 1.33322 гПа. Температурын засвар h₀ = h·(1 − 1.634·10⁻⁴·t), хүндийн хүч " +
      "g = 9.80620(1 − 0.0026442 cos2φ) − 3.086·10⁻⁶h.<br><b>Барометрийн томьёо:</b> p = p₀·exp(−gz/(R<sub>d</sub>T̄)) = p₀·e<sup>−z/H</sup>, H = R<sub>d</sub>T̄/g ≈ 8 км; ln p нь z-ээс шугаман хамаарна.<br>" +
      "<b>Далайн түвшинд шилжүүлэх:</b> p₀ = p·exp(gh/(R<sub>d</sub>T<sub>m</sub>)), T<sub>m</sub> = T + 0.0065·h/2 — өндөр станцуудын даралтыг харьцуулах боломжтой болгоно; Монголын өндөрлөгт өвөл (хүйтэн багана) " +
      "шилжүүлсэн даралт хэт өндөр гардаг. <b>Изобар</b> — ижил даралтын шугам (4 гПа тутам). Синоптик талбар — <b>сургалтын утга</b>.",
    safety: "Мөнгөн усан барометрийг хөдөлгөхдөө хазайлгаж (савыг дүүргэж) зөөнө — агаар орвол уншилт алдагдана; хагарвал мөнгөн усыг цуглуулж агааржуулна. Ууланд өгсөхөд цаг агаарын мэдээ авч, хамтрагчтай явна.",
    steps: ["Сар, станцыг сонгож Фортены барометрийн багана, наалттай термометрийг уншина.", "«Барометр унших» — 0 °C ба хүндийн хүчний засвар, анероидтой харьцуулна.",
      "Далайн түвшинд шилжүүлсэн даралтыг ≥ 8 станцад тооцно.", "«Изобар зурах» — даралтын төв (антициклон, циклон)-ийг тодорхойлж, засаагүй даралттай харьцуулна.",
      "Уулын замд өгсөж ≥ 5 өндөрт «Өндөрт хэмжих».", "«Томьёо тааруулах» → H, «Дүгнэлт»."],
    params: [
      { k: "stn", n: "Станц", opts: stnOpts(), v: 0 },
      { k: "mon", n: "Улирал", opts: [[0, "1-р сар (өвөл)"], [6, "7-р сар (зун)"]], v: 0 },
      { k: "mapv", n: "Зураг", opts: [["sea", "Далайн түвшинд шилжүүлсэн"], ["stn", "Станцын түвшин (засаагүй)"]], v: "sea" },
      { k: "hike", n: "Уулын зам", u: "%", min: 0, max: 100, step: 5, v: 0 },
    ],
    actions: [{ k: "read", n: "Барометр унших", icon: "rec", pri: true }, { k: "map", n: "Изобар зурах", icon: "board" }, { k: "hk", n: "Өндөрт хэмжих", icon: "plus" },
      { k: "fit", n: "Томьёо тааруулах", icon: "zap" }, { k: "new", n: "Шинэ цаг агаар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өндөр, м", y: "Даралт, гПа", type: "both", series: [{ n: "Анероид (уулын зам)", c: "#2563eb" }, { n: "p₀·e^(−z/H)", c: "#dc2626" }] },
    cols: ["Цэг", "z, м", "t, °C", "Hg, мм", "p, гПа", "Анероид", "p₀, гПа"],
    view: K.view({ w: 15.8, h: 6.6, target: [0, SM ? 2.9 : 2.2, 0], dir: [0, 0.38, 1] }),
    reset() { st.seed = seed0(); st.red = []; st.hk = []; st.maps = []; st.fit = null; st.mp = 0; mapCache = null; X.clearRows(); X.result(null); X.plotClear(); refield(); buildHill(); X.step(0); },
    onParam(k) {
      if (k === "stn") { scene(); buildHill(); X.step(0); }
      else if (k === "mon") { st.mp = 0; mapCache = null; refield(); hike(); X.step(0); }
      else if (k === "mapv") { if (st.mp) { mapCache = buildMap(); st.mp = mapCache ? 1 : 0; } dirty = true; }
      else if (k === "hike") hike();
    },
    onAction(k) {
      if (k === "read") readStn();
      else if (k === "map") drawMap();
      else if (k === "hk") hikeRec();
      else if (k === "fit") fitH();
      else if (k === "new") { st.seed = seed0(); st.red = []; st.hk = []; st.mp = 0; st.fit = null; mapCache = null; X.plotClear(); refield(); buildHill(); X.note("Шинэ синоптик нөхцөл ба уул (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { if (dirty && gB(clamp(dt, 0, 0.05))) { dirty = false; drawBoard(); } },
    read: () => { const cc = cond(+P.stn);
      return [["Мөнгөн усны багана", nf(cc.hT, 1), "мм"], ["Барометрийн температур", nf(cc.tb, 1), "°C"], ["Станцын даралт (засвартай)", nf(cc.p, 1), "гПа"], ["Анероид", nf(cc.an, 1), "гПа"],
        ["Далайн түвшинд", nf(reduceSL(cc.p, cc.s.elev, cc.ta), 1), "гПа"], ["Зам: өндөр", nf(hp?.z, 0), "м"], ["Зам: даралт", nf(hp?.p, 1), "гПа"], ["Хэмжсэн станц",
          String(st.red.filter((r) => r[1] === +P.mon).length)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, red: st.red, hk: st.hk, maps: st.maps, fit: st.fit, mp: st.mp }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, nS = MNS().length;
      st.red = arrN(s.red, 40, (r) => r.length >= 5 ? [Math.round(num(r[0], 0, nS - 1, 0)), oneOf(r[1], [0, 6], 0), num(r[2], 400, 1100, 900), num(r[3], 900, 1100, 1013), num(r[4], 400, 1100, 900)] : null);
      st.hk = arrN(s.hk, 30, (q) => q.length >= 3 ? [num(q[0], 0, 9000, 0), num(q[1], 300, 1100, 900), num(q[2], -60, 50, 0)] : null);
      st.maps = arrN(s.maps, 20, (m) => m.length >= 3 ? [oneOf(m[0], [0, 6], 0), Math.round(num(m[1], 0, 30, 0)), m[2] ? 1 : 0] : null);
      st.fit = Array.isArray(s.fit) && s.fit.length >= 3 ? [num(s.fit[0], 1, 1e5, 8000), num(s.fit[1], 1, 1e5, 8000), Math.round(num(s.fit[2], 0, 30, 0))] : null;
      if (sd !== st.seed) { st.seed = sd; buildHill(); } refield(); hike(); mapCache = s.mp ? buildMap() : null; st.mp = mapCache ? 1 : 0; dirty = true;
    },
  };
};

/* ======================= humid — агаарын чийгшил ======================= */
// психрометрийн тогтмол: аспирацтай (Ассман) A = 6.62·10⁻⁴ °C⁻¹ (ус), 5.84·10⁻⁴ (мөс); e = E(t′) − A·P·(t − t′)
const psyE = (t, tw, P) => (tw >= 0 ? es(tw) - 6.62e-4 * P * (t - tw) : esI(tw) - 5.84e-4 * P * (t - tw));
function wetBulb(t, e, P) { let lo = t - 45, hi = t; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (psyE(t, m, P) > e) hi = m; else lo = m; } return (lo + hi) / 2; }
const RHM = { 0: 74, 3: 46, 6: 62, 9: 57 };   // Монголын станцын сарын дундаж харьцангуй чийг (ойролцоо, УБ), хуурай бүсэд бага
M.humid = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), day: 1, h: 8, run: 0, tc: 20, obs: [], tab: [], dew: [] };
  let W = null, e0 = 10, Pst = 860, hb = 0, hold = false, fog = false, dirty = true, spin = 0;
  const g6 = KIT.gate(6), gB = KIT.gate(4);
  function setup() {
    W = wxDay(+P.stn, +P.mon, +P.cl, 1.5, hash(st.seed, st.day)); const R = rx(hash(st.seed, st.day, 7)), Pa = W.s.p.reduce((a, b) => a + b, 0);
    const rh = clamp(RHM[+P.mon] - 18 * clamp(1 - Pa / 400, 0, 1) + (R() - 0.5) * 10, 20, 92); e0 = rh / 100 * es(W.Tm); Pst = r1(1013.25 * Math.exp(-W.s.elev / 8150) + (R() - 0.5) * 8);
    hb = r1((R() - 0.5) * 8);
  }
  const eAt = (h) => Math.min(e0 * (1 + 0.06 * Math.sin(TAU * (h - 9) / 24)), (W.T(h) >= 0 ? es(W.T(h)) : esI(W.T(h))) * 0.97);
  function readAt(h) {   // багажийн заалт (0.1 °C, 1 %)
    const t = r1(W.T(h)), e = eAt(h), tw0 = wetBulb(t, e, Pst), tw = r1(P.asp ? tw0 : tw0 + 0.28 * (t - tw0)), eM = Math.max(0.05, psyE(t, tw, Pst));
    const Et = t >= 0 ? es(t) : esI(t), rh = clamp(100 * eM / Et, 1, 100), rt = clamp(100 * e / Et, 1, 100);
    const hy = Math.round(clamp(100 * eAt(h - 0.35) / (W.T(h - 0.35) >= 0 ? es(W.T(h - 0.35)) : esI(W.T(h - 0.35))) + hb + (t < -10 ? 4 : 0), 1, 100));
    return { t, tw, dt: r1(t - tw), e: eM, E: Et, rh, rt, td: tdOf(eM), tdT: tdOf(e), a: 216.7 * eM / (t + 273.15), d: Et - eM, hy };
  }
  /* ---- 3D ---- */
  ground(X);
  const AX = -4.4, AZ = -0.3;
  K.put(K.sculpt("gatm-assm", (s) => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; s.rod([Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45], [0, 1.15, 0], 0.02, "#64748b"); }
    s.cyl(0.03, 0.03, 0.25, 0, 1.1, 0, "#475569", { m: 0.8 }).box(0.42, 0.95, 0.05, 0, 1.45, -0.06, "#d1d5db", { m: 0.95, r: 0.15 }).cyl(0.06, 0.06, 0.4, -0.11, 1.12, 0.02, "#e5e7eb", { m: 0.95, r: 0.12 })
      .cyl(0.06, 0.06, 0.4, 0.11, 1.12, 0.02, "#e5e7eb", { m: 0.95, r: 0.12 }).cyl(0.15, 0.15, 0.24, 0, 2.4, -0.02, "#e5e7eb", { m: 0.95, r: 0.12 }).box(0.04, 0.12, 0.04, 0, 2.64, -0.02, "#94a3b8", { m: 1 });
        }), AX, 0, AZ);
  const tDr = thermo(X, K, { len: 0.95, min: -30, max: 50, w: 0.15 }), tWt = thermo(X, K, { len: 0.95, min: -30, max: 50, w: 0.15, wet: true });
  tDr.g.position.set(AX - 0.1, 1.42, AZ + 0.02); tWt.g.position.set(AX + 0.1, 1.42, AZ + 0.02); X.g.add(tDr.g, tWt.g);
  const fan = new T.Group(); fan.position.set(AX, 2.52, AZ + 0.15); X.g.add(fan); for (let i = 0; i < 4; i++) { const b = X.box(0.2, 0.012, 0.06, "#475569", { m: 0.6 }); b.rotation.z = i * Math.PI / 2;
    b.position.set(0, 0, 0); b.geometry.translate(0.1, 0, 0); fan.add(b); }
  X.tag(tDr.g, "Ассманы психрометр — хуурай термометр"); X.tag(tWt.g, "Нойтон термометр — булцууг нимгэн даавуугаар ороож усаар норгоно; ууршилт хөргөнө");
  X.tag(fan, "Аспирацын сэнс — термометрийн хажуугаар 2–2.5 м/с агаар сорно (цацраг, салхинаас хамааралгүй болгоно)");
  const hyg = dial(X, K, { r: 0.36, min: 0, max: 100, step: 2, lab: 10, title: "ГИГРОМЕТР", unit: "%", case: "#334155", fs: 34, bands: [[0, 30, "#f59e0b"], [30, 70, "#22c55e"], [70, 100, "#3b82f6"]] });
  hyg.g.position.set(-2.4, 1.65, 0.1); X.g.add(hyg.g); X.add(K.sculpt("gatm-hygp", (s) => s.cyl(0.04, 0.05, 1.25, 0, 0, 0, "#94a3b8", { m: 0.6 }).box(0.9, 0.9, 0.1, 0, 1.2, -0.1, "#1f2937")), -2.4, 0, 0.0);
  X.tag(hyg.g, "Үсэн гигрометр — хөхүүлсэн үс чийгээс сунаж-агшина; хоцрогдол, хазайлттай тул психрометрээр шалгана");
  const CX = -0.4, CZ = 0.9; X.add(K.sculpt("gatm-ctab", (s) => { s.box(1.1, 0.05, 0.7, 0, 0.75, 0, "#a16207"); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(0.05, 0.75, 0.05, x * 0.5, 0,
    z * 0.3, "#78350f"); }), CX, 0, CZ);
  const cupM = K.own("#e5e7eb", { m: 0.95, r: 0.12 }), cup = new T.Mesh(K.geo("gatm-cupc", () => new T.CylinderGeometry(0.13, 0.12, 0.3, 28).translate(0, 0.15, 0)), cupM); cup.position.set(CX - 0.15, 0.8, CZ);
    X.g.add(cup);
  X.tag(cup, "Өнгөлсөн металл аяга — мөстэй усаар хөргөж, гадаргуу бүүдгэрэх мөчийн температур = шүүдэр цэг");
  const tCup = thermo(X, K, { len: 0.62, min: -20, max: 40, w: 0.1 }); tCup.g.position.set(CX - 0.15, 0.86, CZ + 0.02); X.g.add(tCup.g);
  const bk = X.cyl(0.13, 0.12, 0.26, X.glass(), { seg: 20 }); bk.position.set(CX + 0.25, 0.8, CZ - 0.05); bk.renderOrder = 2; X.g.add(bk);
  for (let i = 0; i < 4; i++) X.add(X.box(0.07, 0.07, 0.07, "#e0f2fe", { op: 0.85 }), CX + 0.22 + (i % 2) * 0.06, 0.83 + Math.floor(i / 2) * 0.07, CZ - 0.05 + (i % 2 ? 0.03 : -0.02));
  const drops = G.parts(48, { size: 0.03, color: "#bae6fd" }); X.tag(bk, "Мөс, ус (өвөл мөс + давс, −15 °C хүртэл)");
  K.put(human(K, "#7c3aed"), CX + 0.7, 0, CZ + 0.7, -2.4);
  const lPs = K.label("", [AX, 2.95, AZ]), lHy = K.label("", [-2.4, 2.25, 0.1], { wide: true }), lCup = K.label("", [CX - 0.15, 1.6, CZ], { cls: "hot" });
  /* ---- самбар: психрометрийн хүснэгт ---- */
  const bd = G.board(1024, 640, { w: 6.8, at: [4.4, 0, -1.4], tilt: -0.14, title: "Психрометрийн хүснэгт" });
  function drawBoard() {
    const c = bd.ctx, Wd = 1024, H = 640, r = readAt(st.h), t0 = Math.round(r.t); bg(c, Wd, H);
    tx(c, `Психрометрийн хүснэгт: φ, % (P = ${nf(Pst, 0)} гПа, аспирацтай)`, 14, 24, { s: 21, w: 800, c: "#1e3a8a", max: 640 });
    const cols = ["t \\ Δt"].concat([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(String)), rows = [], ti = [];
    for (let t = t0 - 3; t <= t0 + 3; t++) { ti.push(t); rows.push([t + " °C"].concat([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => { const E = t >= 0 ? es(t) : esI(t), v = 100 * psyE(t, t - d, Pst) / E;
      return v > 0 ? String(Math.round(v)) : "—"; }))); }
    const dk = Math.round(r.dt), ri = ti.indexOf(t0);
    table(c, 10, 46, 650, 52, cols, rows, { s: 18, cw: [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], hl: (k, q) => (k === ri && q === dk + 1 ? "#fde047" : k === ri || q === dk + 1 ? "#fef9c3" : null) });
    tx(c, `Таны уншилт: t = ${nf(r.t, 1)} °C, t′ = ${nf(r.tw, 1)} °C → Δt = ${nf(r.dt, 1)} °C (хүснэгтэд ойрын мөр/багана)`, 14, 480, { s: 17, c: "#334155", max: 650 });
    tx(c, "Δt — хуурай ба нойтон термометрийн зөрүү; завсрын утгыг шугаман интерполяцаар", 14, 510, { s: 15, c: "#64748b", max: 650 });
    let y = 60; const x0 = 680, ln = (t, o = {}) => { tx(c, t, x0, y, { s: o.s || 18, w: o.w || 600, c: o.c || "#0f172a", max: 330 }); y += o.dy || 32; };
    ln("Тооцоо (Магнус):", { w: 800, c: "#1e3a8a" }); ln(`E(t′) = ${nf(r.tw >= 0 ? es(r.tw) : esI(r.tw), 2)} гПа`); ln(`e = E(t′) − A·P·Δt = ${nf(r.e, 2)} гПа`); ln(`E(t) = ${nf(r.E, 2)} гПа`);
    ln(`φ = e/E·100 = ${nf(r.rh, 1)} %`, { w: 800 }); ln(`Td = ${nf(r.td, 1)} °C`); ln(`a = 216.7·e/T = ${nf(r.a, 2)} г/м³`); ln(`Ханалтын дутагдал d = ${nf(r.d, 2)} гПа`);
    y += 6; ln(`Гигрометр: ${nf(r.hy, 0)} %`, { c: "#7c3aed" }); ln(P.asp ? "Аспирац: асаалттай" : "Аспирац: УНТАРСАН — t′ хэт өндөр!", { c: P.asp ? "#15803d" : "#b91c1c", w: 700 });
    ln(`Цаг ${hhmm(st.h)} · ажиглалт ${st.obs.length}`, { c: "#475569" }); bd.dirty();
  }
  function scene() {
    const r = readAt(st.h); tDr.set(r.t); tWt.set(r.tw); hyg.set(r.hy); tCup.set(st.tc); lPs.set(`t ${nf(r.t, 1)} · t′ ${nf(r.tw, 1)} °C`); lHy.set(`гигрометр ${nf(r.hy, 0)} %`);
    const f = st.tc <= r.tdT + 0.05; if (f !== fog) { fog = f; cupM.color.copy(X.col(f ? "#cbd5e1" : "#e5e7eb")); cupM.roughness = f ? 0.75 : 0.12;
      for (let i = 0; i < 48; i++) { if (!f) { drops.hide(i); continue; } const a = i * 2.39996, y = 0.84 + (i % 12) / 12 * 0.24; drops.set(i, CX - 0.15 + Math.cos(a) * 0.132, y, CZ + Math.sin(a) * 0.132);
        } drops.flush(); }
    lCup.set(fog ? `Бүүдгэрлээ! ${nf(st.tc, 1)} °C` : `Аяга ${nf(st.tc, 1)} °C`); lCup.hot(fog); dirty = true;
  }
  function newDay(inc) { if (inc) st.day++; setup(); st.h = 8; st.run = 0; st.tc = r1(W.T(8)); X.setParam("h", 8); X.act("play", { n: "Хоногийг гүйлгэх", icon: "play", on: false }); scene(); }
  function observe() {
    const r = readAt(st.h); st.obs.push([r2(st.h), r.t, r.tw, r1(r.rh), r.hy, r1(r.td), r2(r.a), P.asp ? 1 : 0, +P.mon]); if (st.obs.length > 60) st.obs.shift();
    X.row([hhmm(st.h), nf(r.t, 1), nf(r.tw, 1), nf(r.dt, 1), nf(r.e, 2), nf(r.rh, 0), nf(r.hy, 0), nf(r.td, 1), nf(r.a, 2)]); X.plot(0, r2(st.h), r.t); X.plot(1, r2(st.h), r1(r.td)); X.plot(2, r2(st.h), r1(r.rh));
    X.step(1); if (st.obs.length >= 3) X.step(4); if (!P.asp) X.note("Аспирацгүй үед нойтон термометр хангалттай хөрөхгүй — φ хэт их гарна", true); dirty = true;
  }
  function score() {
    const hs = st.obs.map((o) => o[0]), c1 = st.obs.length >= 6 && Math.max(...hs) - Math.min(...hs) >= 12, tb = st.tab.find((q) => Math.abs(q[0] - q[1]) <= 2), c2 = !!tb;
    const dw = st.dew.find((q) => Math.abs(q[0] - q[1]) <= 1), c3 = !!dw, c4 = st.obs.some((o) => o[7]) && st.obs.some((o) => !o[7]), c5 = new Set(st.obs.map((o) => o[8])).size >= 2;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0), dh = st.obs.length ? st.obs.reduce((a, o) => a + (o[4] - o[3]), 0) / st.obs.length : NaN;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хоногийн явцыг ≥ 6 ажиглалтаар, ≥ 12 цагийн хугацаанд бүртгэсэн (25) — φ өдөр буурч, шөнө өснө; e бараг тогтмол<br>` +
      `${ok(c2)} Психрометрийн хүснэгтээс φ-г ±2 %-ийн нарийвчлалтай уншсан (20)${tb ? ` — ${nf(tb[0], 0)} / ${nf(tb[1], 1)} %` : ""}<br>` +
      `${ok(c3)} Шүүдэр цэгийг хөргөх аягаар ±1 °C нарийвчлалтай хэмжсэн (25)${dw ? ` — аяга ${nf(dw[0], 1)}, томьёо ${nf(dw[1], 1)} °C` : ""}<br>` +
      `${ok(c4)} Аспирацтай ба аспирацгүй хэмжилтийг харьцуулсан (15)<br>${ok(c5)} Өөр улиралд давтсан (15)<br>Гигрометрийн дундаж хазайлт: ${sgn(dh, 1)} % (психрометртэй харьцуулахад).`);
    X.step(5);
  }
  return {
    title: "Агаарын чийгшил: психрометр, гигрометр, шүүдэр цэг, психрометрийн хүснэгт",
    goal: "Ассманы аспирацтай <b>психрометр</b>-ийн хуурай, нойтон термометрээр уурын даралт e, <b>харьцангуй чийг φ</b>, <b>шүүдэр цэг Td</b>, <b>абсолют чийг a</b>, ханалтын дутагдлыг Магнусын томьёогоор тооцож " +
      "<b>психрометрийн хүснэгт</b>-тэй тулгах; <b>үсэн гигрометр</b>-ийн алдааг тодорхойлох; өнгөлсөн аягыг хөргөж шүүдэр цэгийг шууд хэмжих; хоногийн явцыг ажиглах.",
    kit: ["Ассманы аспирацтай психрометр (2 термометр, сэнс)", "Үсэн гигрометр", "Өнгөлсөн металл аяга, термометр, мөс (давс)", "Психрометрийн хүснэгт", "Ажиглалтын дэвтэр"],
    theory: "<b>Магнусын томьёо (WMO):</b> E(t) = 6.112·exp(17.62t/(243.12 + t)) гПа (ус), мөсөн дээр 6.112·exp(22.46t/(272.62 + t)).<br><b>Психрометрийн тэгшитгэл:</b> e = E(t′) − A·P·(t − t′), " +
      "A = 6.62·10⁻⁴ °C⁻¹ (аспирацтай, ус), 5.84·10⁻⁴ (мөс); P — станцын даралт.<br><b>Харьцангуй чийг</b> φ = e/E(t)·100 %; <b>шүүдэр цэг</b> Td = 243.12·ln(e/6.112)/(17.62 − ln(e/6.112)); " +
      "<b>абсолют чийг</b> a = 216.7·e/(t + 273.15) г/м³; <b>ханалтын дутагдал</b> d = E − e.<br>Хоногийн явц: уурын хэмжээ (e) бараг тогтмол, E(t) температураар өсөх тул φ нь температурын эсрэг — шөнө их, өдөр бага. " +
      "Станцын сарын чийгийн дундаж — <b>ойролцоо, сургалтын утга</b>.",
    safety: "Нойтон термометрийн даавууг нэрмэл усаар норгоно (давс, тоос t′-г гажуудуулна); хүйтэнд даавуу мөсөөр бүрхэгдсэн эсэхийг шалгана. Мөс, давстай хөргөгч хольцонд гараа удаан бүү хий — хөлдөлт.",
    steps: ["Станц, сарыг сонгож, психрометрийн аспирацыг асаана (2–4 мин хүлээнэ).", "Хуурай ба нойтон термометрийг уншиж «Ажиглалт бүртгэх» — e, φ, Td, a-г тооцно.",
      "Психрометрийн хүснэгтээс φ-г уншиж гулсуураар тавиад «Хүснэгттэй тулгах».", "Аягыг хөргөж (дарж байх) бүүдгэрэх мөчид «Шүүдэр цэг тэмдэглэх».",
      "Хоногийг гүйлгэж ≥ 6 ажиглалт хийнэ; аспирацгүй үеийн алдааг харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "stn", n: "Станц", opts: stnOpts(), v: 0 },
      { k: "mon", n: "Сар", opts: MON, v: 6 },
      { k: "cl", n: "Үүлшил", u: "балл", min: 0, max: 10, step: 1, v: 3 },
      { k: "asp", n: "Аспирацын сэнс", bool: true, v: true },
      { k: "h", n: "Цаг", u: "", min: 0, max: 24, step: 0.25, v: 8, fmt: (v) => hhmm(v) },
      { k: "rhg", n: "Хүснэгтээс уншсан φ", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "obs", n: "Ажиглалт бүртгэх", icon: "rec", pri: true }, { k: "play", n: "Хоногийг гүйлгэх", icon: "play" }, { k: "cool", n: "Аягыг хөргөх (дарж байх)", icon: "drop", hold: true },
      { k: "dew", n: "Шүүдэр цэг тэмдэглэх", icon: "tag" }, { k: "tab", n: "Хүснэгттэй тулгах", icon: "board" }, { k: "new", n: "Шинэ өдөр", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Цаг", y: "T, Td, °C · φ, %", type: "scatter", xr: [0, 24], series: [{ n: "t, °C", c: "#dc2626" }, { n: "Td, °C", c: "#2563eb" }, { n: "φ, %", c: "#16a34a" }] },
    cols: ["Цаг", "t, °C", "t′, °C", "Δt", "e, гПа", "φ, %", "Гигр., %", "Td, °C", "a, г/м³"],
    view: K.view({ w: 15.6, h: 6.6, target: [0, SM ? 2.8 : 2.2, 0], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.day = 1; st.obs = []; st.tab = []; st.dew = []; X.clearRows(); X.result(null); X.plotClear(); newDay(false); X.step(0); },
    onParam(k, v) {
      if (k === "stn" || k === "mon" || k === "cl") { newDay(false); X.step(0); }
      else if (k === "asp") { scene(); X.note(P.asp ? "Аспирац асаалттай — 2–4 мин хүлээж уншина" : "Аспирац унтарсан"); }
      else if (k === "h") { st.h = r4(clamp(+v, 0, 24)); scene(); }
      else if (k === "rhg") X.step(2);
    },
    onAction(k, down) {
      if (k === "cool") { hold = !!down; if (down) X.step(3); }
      else if (k === "obs") observe();
      else if (k === "play") { if (!st.run && st.h >= 23.99) { st.h = 0; X.setParam("h", 0); } st.run = st.run ? 0 : 1; X.act("play", { n: st.run ? "Зогсоох" : "Хоногийг гүйлгэх", icon: st.run ? "pause" : "play",
        on: !!st.run }); }
      else if (k === "dew") { const r = readAt(st.h); st.dew.push([st.tc, r1(r.tdT)]); if (st.dew.length > 20) st.dew.shift();
        X.note(`Шүүдэр цэг (аяга): ${nf(st.tc, 1)} °C · психрометрээр ${nf(r.td, 1)} °C · жинхэнэ ${nf(r.tdT, 1)} °C`, !fog); X.step(3); }
      else if (k === "tab") { const r = readAt(st.h); st.tab.push([+P.rhg, r1(100 * psyE(r.t, r.tw, Pst) / r.E)]); if (st.tab.length > 20) st.tab.shift();
        const d = +P.rhg - st.tab[st.tab.length - 1][1]; X.note(`Хүснэгт: ${P.rhg} % · томьёо ${nf(st.tab[st.tab.length - 1][1], 1)} % (зөрүү ${sgn(d, 1)})`, Math.abs(d) > 2); X.step(2); }
      else if (k === "new") newDay(true);
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const tgt = hold ? (W.Tm < 3 ? -15 : 0) : r2(W.T(st.h)), df = tgt - st.tc, sp = Math.max(0.4, (hold ? 0.35 : 0.15) * Math.abs(df)) * dt, tc0 = st.tc;
      st.tc = Math.abs(df) <= sp ? tgt : r4(st.tc + Math.sign(df) * sp);
      if (st.run) { st.h = r4(Math.min(24, st.h + dt)); if (st.h >= 24) { st.run = 0; X.act("play", { n: "Хоногийг гүйлгэх", icon: "play", on: false }); } if (g6(dt) || !st.run) X.setParam("h", r2(st.h)); }
      if (P.asp) { spin += dt * 30; fan.rotation.z = spin % TAU; }
      if (st.tc !== tc0 || st.run) scene();
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => { const r = readAt(st.h);
      return [["Цаг", hhmm(st.h)], ["Хуурай t", nf(r.t, 1), "°C"], ["Нойтон t′", nf(r.tw, 1), "°C"], ["Уурын даралт e", nf(r.e, 2), "гПа"], ["Харьцангуй чийг φ", nf(r.rh, 0), "%"],
        ["Шүүдэр цэг Td", nf(r.td, 1), "°C"], ["Абсолют чийг a", nf(r.a, 2), "г/м³"], ["Гигрометр", nf(r.hy, 0), "%"], ["Аяганы температур", nf(st.tc, 1), "°C"]]; },
    busy: () => !!st.run || hold,
    snap: () => pack({ seed: st.seed, day: st.day, h: st.h, run: st.run, tc: st.tc, obs: st.obs, tab: st.tab, dew: st.dew }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.day = Math.round(num(s.day, 1, 1e6, 1)); setup();
      st.h = r4(num(s.h, 0, 24, 8)); st.run = s.run && st.h < 24 ? 1 : 0; st.tc = r4(num(s.tc, -30, 50, 20)); hold = false;
      st.obs = arrN(s.obs, 60, (o) => o.length >= 9 ? [num(o[0], 0, 24, 0), num(o[1], -60, 60, 0), num(o[2], -60, 60, 0), num(o[3], 0, 100, 50), num(o[4], 0, 100, 50), num(o[5], -80, 60, 0),
        num(o[6], 0, 100, 0), o[7] ? 1 : 0, oneOf(o[8], MONV, 6)] : null);
      st.tab = arrN(s.tab, 20, (q) => q.length >= 2 ? [num(q[0], 0, 100, 0), num(q[1], 0, 100, 0)] : null);
      st.dew = arrN(s.dew, 20, (q) => q.length >= 2 ? [num(q[0], -60, 60, 0), num(q[1], -80, 60, 0)] : null);
      X.act("play", { n: st.run ? "Зогсоох" : "Хоногийг гүйлгэх", icon: st.run ? "pause" : "play", on: !!st.run }); fog = !fog; scene();
    },
  };
};

/* ======================= wind — салхины хурд ба чиглэл ======================= */
const BFT = [0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7], bfOf = (v) => BFT.filter((q) => v >= q).length;
const BFN = ["Тайван", "Сэвшээ", "Сул", "Сулавтар", "Дунд зэрэг", "Ширүүвтэр", "Ширүүн", "Хүчтэй", "Маш хүчтэй", "Шуурга", "Хүчтэй шуурга", "Догшин шуурга", "Хар салхи"];
const BFS = ["утаа босоо дээшилнэ", "утаа хазайна, флюгер хөдлөхгүй", "навч шаржигнана, флюгер эргэнэ", "навч, нарийн мөчир хөдөлнө, туг дэлгэрнэ", "тоос, цаас хийснэ, мөчир хөдөлнө",
  "жижиг мод найгана", "том мөчир хөдөлж утас исгэрнэ", "мод бүхэлдээ найгана, явахад саад", "мөчир хугарна", "барилгад бага гэмтэл", "мод унана", "их сүйрэл", "сүйрэл"];
// станцын салхины уур амьсгал (сургалтын, ойролцоо): [зонхилох чиглэл °, хоёрдогч °, хоёрдогчийн хувь, дундаж хурд м/с, тайван үеийн суурь хувь]
const WCL = [[315, 270, 0.3, 2.6, 0.22], [270, 315, 0.35, 2.2, 0.3], [330, 135, 0.25, 3.8, 0.12], [270, 315, 0.35, 2.8, 0.2], [315, 270, 0.3, 3.9, 0.1], [0, 315, 0.35, 2.7, 0.2],
  [300, 120, 0.3, 2.4, 0.25], [270, 315, 0.3, 3.5, 0.12], [320, 270, 0.3, 3.0, 0.16], [315, 0, 0.3, 4.1, 0.08], [315, 270, 0.25, 4.4, 0.08], [300, 250, 0.3, 3.3, 0.14],
  [280, 320, 0.3, 3.0, 0.16], [315, 270, 0.3, 4.0, 0.1], [120, 300, 0.4, 2.5, 0.25]];
const SFV = { 0: 0.62, 3: 1.4, 6: 0.9, 9: 1.0 }, CFV = { 0: 1.9, 3: 0.5, 6: 0.85, 9: 1.0 }, NOBS = 240;
function windObs(seed, si, mon, k) {
  const w = WCL[si] || WCL[0], R = rx(hash(seed, si, mon, k, 31)), hr = 2 + 3 * (k % 8), di = 0.75 + 0.5 * Math.max(0, Math.sin(TAU * (hr - 8) / 24)) ** 1.3;
  if (R() < clamp(w[4] * CFV[mon] * (1.4 - di * 0.6), 0, 0.85)) return [0, 0, hr];
  const u = R(), d = u < 0.1 ? R() * 360 : u < 0.1 + (1 - w[2]) * 0.9 ? w[0] + 32 * R.g() : w[1] + 40 * R.g();
  const c = w[3] * SFV[mon] * di / 0.89, v = c * Math.pow(-Math.log(1 - R() * 0.999), 1 / 1.8);
  return [Math.round(((d % 360) + 360) % 360), Math.max(0.3, r1(v)), hr];
}
function roseOf(seed, si, mon, k, n) {
  const cnt = new Array(n).fill(0), sv = new Array(n).fill(0); let calm = 0, vs = 0, ex = 0, ez = 0;
  for (let q = 0; q < k; q++) { const [d, v] = windObs(seed, si, mon, q); vs += v; if (v < 0.3) { calm++; continue; } const i = dirIx(d, n); cnt[i]++; sv[i] += v; ex += v * Math.sin(d * D2R);
    ez += v * Math.cos(d * D2R); }
  const N = Math.max(1, k), fr = cnt.map((c) => (c / N) * 100), mv = cnt.map((c, i) => (c ? sv[i] / c : 0)); let mi = 0; cnt.forEach((c, i) => { if (c > cnt[mi]) mi = i; });
  return { n, k, cnt, fr, mv, calm: (calm / N) * 100, mean: vs / N, mode: mi, res: ((Math.atan2(ex, ez) / D2R) + 360) % 360, rv: Math.hypot(ex, ez) / N };
}
M.wind = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), k: 0, bf: [], rose: [] };
  let cur = [0, 0, 2], vAng = 0, spin = 0, RO = null, dirty = true, tAcc = 0;
  const gB = KIT.gate(4), gF = KIT.gate(24), names = () => (+P.nd === 16 ? DIR16 : DIR8);
  const dTo = () => [-Math.sin(cur[0] * D2R), Math.cos(cur[0] * D2R)];   // салхи үлээх зүг (x, z); хойд = −z
  /* ---- 3D ---- */
  ground(X, 15.6, 6.8, "#789a52");
  const MS = mast(X, K, 4.2); X.add(MS.g, -3.4, 0, -1.0); X.tag(MS.cups, "Аяган анемометр — эргэлтийн хурд салхины хурдтай пропорциональ; 10 минутын дунджийг авна");
  X.tag(MS.vane, "Флюгер (салхины сэнс) — сум нь салхи ИРЖ буй зүг рүү заана"); X.tag(MS.g.children[0], "Салхины шон — стандарт өндөр 10 м, саадаас 10 дахин холгүй");
  for (const [t, x, z] of [["Х", 0, -1], ["З", 1, 0], ["Ө", 0, 1], ["Б", -1, 0]]) { const m = K.text(t, { h: 0.44, color: "#0f172a", bg: "#f8fafcdd" }); m.rotation.x = -Math.PI / 2;
    m.position.set(-1.6 + x * 1.85, 0.1, 1.3 + z * 1.85); X.g.add(m); }
  X.add(K.sculpt("gatm-rosed", (s) => { s.cyl(1.62, 1.62, 0.02, 0, 0, 0, "#f8fafc", { seg: 48 }); for (const r of [0.7, 1.4]) s.tor(r, 0.012, 0, 0.025, 0, "#94a3b8", { rx: Math.PI / 2, seg: 48 }); }), -1.6, 0.08, 1.3);
  const pet = K.inst(K.boxGeo(), 16, { r: 0.5 }); X.tag(pet.mesh, "Салхины сарнай — салхи ирэх зүг тус бүрийн давтагдал (урт) ба дундаж хурд (өнгө)");
  const sock = new T.Group(); sock.position.set(-4.9, 2.35, 1.9); X.g.add(sock); X.add(X.cyl(0.035, 0.04, 2.4, "#94a3b8", { m: 0.7 }), -4.9, 0, 1.9);
  const sk = new T.Group(); sock.add(sk); [0, 1, 2, 3].forEach((i) => { const c = new T.Mesh(K.geo("gatm-sock" + i, () => new T.CylinderGeometry(0.15 - i * 0.025, 0.15 - (i + 1) * 0.025, 0.25, 16, 1,
    true).rotateX(Math.PI / 2).translate(0, 0, 0.125 + i * 0.25)),
    X.mat(i % 2 ? "#f8fafc" : "#f97316", { side: 2, r: 0.7 })); sk.add(c); }); X.tag(sk, "Салхин ханцуй — хийлэгдэх хэмжээгээр хурдыг нүдээр тооцно");
  const fl = new T.Group(); fl.position.set(0.5, 2.6, 2.3); X.g.add(fl); X.add(X.cyl(0.03, 0.035, 2.65, "#cbd5e1", { m: 0.7 }), 0.5, 0, 2.3);
  const fgeo = K.geo("gatm-flag", () => new T.PlaneGeometry(0.9, 0.55, 12, 6).translate(0.45, -0.275, 0)), fpos = fgeo.attributes.position, f0 = Float32Array.from(fpos.array);
  const flag = new T.Mesh(fgeo, X.mat("#2563eb", { side: 2, r: 0.7 })); fl.add(flag); X.tag(flag, "Туг — дэлгэрэлт ба хийсэлтээр Бофортын зэрэглэлийг тооцно");
  const TRS = [[-7.2, -2.3, 1.15], [-5.7, -2.65, 0.95], [-1.4, -2.45, 1.05], [0.1, -2.1, 0.85]], trees = TRS.map(([x, z, s]) => { const m = K.put(K.sculpt("gatm-tree", (q) => q.cyl(0.07, 0.1, 1.0, 0, 0, 0, "#6b4a2f")
    .sph(0.55, 0, 1.4, 0, "#4f7f2f", { sy: 0.9 }).sph(0.38, 0.32, 1.65, 0.1, "#5d8d36").sph(0.36, -0.3, 1.55, -0.12, "#47752b")), x, 0, z, 0, s);
      X.tag(m, "Мод — навч, мөчир, их биеийн найгалтаар Бофортын зэрэглэл"); return m; });
  K.put(K.sculpt("gatm-hut", (s) => s.box(1.5, 1.2, 1.2, 0, 0, 0, "#d6c3a1").box(1.7, 0.08, 1.4, 0, 1.2, 0, "#7f1d1d").box(0.22, 0.7, 0.22, 0.4, 1.2, -0.2, "#78716c").box(0.4, 0.75, 0.04, -0.3, 0, 0.61,
    "#78350f")), -6.6, 0, 0.9);
  const SMN = G.low ? 50 : 90, smoke = G.parts(SMN, { size: 0.22, color: "#9ca3af" }), SRC = [-6.2, 2.0, 0.7];
  K.put(human(K, "#0369a1"), -4.2, 0, 0.1, 2.6);
  const lV = K.label("", [-3.4, 5.2, -1.0], { cls: "hot" }), lS = K.label("", [-4.9, 3.0, 1.9], { wide: true });
  /* ---- самбар ---- */
  const bd = G.board(1024, 640, { w: 7.0, at: [4.5, 0, -1.3], tilt: -0.14, title: "Салхины сарнай" });
  function drawBoard() {
    const c = bd.ctx, Wd = 1024, H = 640, R = RO, s = MNS()[+P.stn]; bg(c, Wd, H);
    tx(c, `Салхины сарнай — ${s ? s.name : ""}, ${MONN[P.mon]} (${R.k} ажиглалт, ${R.n} чиглэл)`, 14, 26, { s: 26, w: 800, c: "#1e3a8a", max: Wd - 28 });
    const cx = 278, cy = 346, mxf = Math.max(10, Math.ceil(Math.max(...R.fr, 1) / 5) * 5), rr = 238, sc = (rr - 30) / mxf, nm = names();
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; for (let f = 5; f <= mxf; f += 5) { c.beginPath(); c.arc(cx, cy, 30 + f * sc, 0, TAU); c.stroke(); tx(c, f + " %", cx + 4, cy - 30 - f * sc - 9, { s: 16, c: "#64748b" }); }
    const w = TAU / R.n; for (let i = 0; i < R.n; i++) {
      const a = i * w - Math.PI / 2, L = 30 + R.fr[i] * sc; c.fillStyle = KIT.ramp(clamp(R.mv[i] / 8, 0, 1), "heat"); c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, L, a - w * 0.42, a + w * 0.42); c.closePath();
        c.fill();
      c.strokeStyle = "#0f172a55"; c.stroke(); tx(c, nm[i], cx + Math.cos(a) * (rr + 4), cy + Math.sin(a) * (rr + 4), { s: R.n > 8 ? 18 : 24, w: 800, a: "center", c: "#0f172a" });
    }
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(cx, cy, 28, 0, TAU); c.fill(); c.strokeStyle = "#64748b"; c.stroke(); tx(c, nf(R.calm, 0) + "%", cx, cy, { s: 18, w: 800, a: "center" });
    let y = 68; const x0 = 548, ln = (t, o = {}) => { tx(c, t, x0, y, { s: o.s || 22, w: o.w || 600, c: o.c || "#0f172a", max: 462 }); y += o.dy || 33; };
    ln(`Тайван (< 0.3 м/с): ${nf(R.calm, 1)} %`); ln(`Дундаж хурд: ${nf(R.mean, 2)} м/с`); ln(R.k ? `Зонхилох: ${nm[R.mode]} (${nf(R.fr[R.mode], 1)} %)` : "Зонхилох: —", { w: 800 });
    ln(R.k ? `Дундаж векторын чиглэл: ${nf(R.res, 0)}°, ${nf(R.rv, 2)} м/с` : "Дундаж векторын чиглэл: —"); ln("Өнгө — тухайн зүгийн дундаж хурд (0 → 8 м/с)", { s: 18, c: "#64748b", dy: 30 });
    table(c, x0, y, 462, 31, ["Б", "м/с", "Нэр"], BFN.slice(0, 8).map((n, i) => [String(i), i ? `${nf(BFT[i - 1], 1)}–${nf(BFT[i] - 0.1, 1)}` : "< 0.3", n]),
      { s: 18, cw: [0.5, 1.3, 2], hl: (r) => (rev() && r === bfOf(cur[1]) ? "#fde047" : null) });
    tx(c, "Цуваа — сургалтын (станцын ерөнхий зүй тогтол + seed)", 14, H - 16, { s: 16, c: "#64748b" }); bd.dirty();
  }
  function rose() {
    RO = roseOf(st.seed, +P.stn, +P.mon, st.k, +P.nd); const n = RO.n, wd = (TAU / n) * 1.05 * 0.55;
    for (let i = 0; i < 16; i++) { if (i >= n || !RO.fr[i]) { pet.hide(i); continue; } const a = (i * 360) / n * D2R, L = clamp(RO.fr[i] * 0.04, 0.03, 1.55), dx = Math.sin(a), dz = -Math.cos(a);
      pet.set(i, -1.6 + dx * (0.12 + L / 2), 0.1, 1.3 + dz * (0.12 + L / 2), wd, 0.08, L, Math.atan2(dx, dz)); pet.color(i, KIT.ramp(clamp(RO.mv[i] / 8, 0, 1), "heat")); }
    X.bars(RO.fr.map((f, i) => [names()[i], +f.toFixed(1), KIT.ramp(clamp(RO.mv[i] / 8, 0, 1), "heat")]).concat([["Тайван", +RO.calm.toFixed(1), "#94a3b8"]])); dirty = true;
  }
  // багаж одоогийн (дараагийн бүртгэх) хугацааны салхийг үзүүлнэ; «Ажиглалт» түүнийг дэвтэрт бичээд 3 цагийн дараах хугацаа руу шилжинэ
  const bk = () => hash(st.seed, +P.stn, +P.mon, st.k, 7) % 1000000, rev = () => st.bf.length > 0 && st.bf[st.bf.length - 1][2] === bk(), ki = () => Math.min(st.k, NOBS - 1);
  function show() { cur = windObs(st.seed, +P.stn, +P.mon, ki()); const b = bfOf(cur[1]);
    lV.set(cur[1] > 0 ? `${names()[dirIx(cur[0], +P.nd)]} ${cur[0]}° · ${nf(cur[1], 1)} м/с` : "Тайван · 0 м/с"); lS.set(rev() ? `Бофорт ${b}: ${BFN[b]}` : "Салхин ханцуй"); dirty = true; }
  function obs() {
    if (st.k >= NOBS) { X.note("Сарын 240 ажиглалт дууссан — «Шинэ цуваа» эсвэл өөр станц", true); return; }
    const [d, v, hr] = cur, b = bfOf(v); st.k++;
    X.row([String(st.k), `${Math.floor((st.k - 1) / 8) + 1}-р өдөр ${hhmm(hr)}`, v > 0 ? `${names()[dirIx(d, +P.nd)]} ${d}°` : "тайван", nf(v, 1), `${b} — ${BFN[b]}`]);
    show(); rose(); X.step(1);
  }
  function score() {
    const okB = st.bf.filter((q) => Math.abs(q[0] - q[1]) <= 1).length, nd = new Set(st.rose.map((r) => r[2])), pv = st.rose.find((r) => r[3] >= 50 && r[4] === r[5]),
      cs = new Set(st.rose.filter((r) => r[3] >= 50).map((r) => r[0] + "|" + r[1]));
    const c1 = st.k >= 30 || st.rose.some((r) => r[3] >= 100), c2 = st.bf.length >= 3 && okB >= 2, c3 = nd.size >= 2, c4 = !!pv, c5 = cs.size >= 2,
      sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хангалттай ажиглалт цуглуулсан (≥ 30 эсвэл сарын цуваа, 20) — одоо ${st.k}/${NOBS}<br>` +
      `${ok(c2)} Бофортоор ≥ 3 удаа үнэлж, ≥ 2 нь ±1 зэрэгт таарсан (20) — ${okB}/${st.bf.length}<br>` +
      `${ok(c3)} Сарнайг 8 ба 16 чиглэлээр байгуулсан (20)<br>${ok(c4)} Зонхилох чиглэлийг зөв тодорхойлсон (≥ 50 ажиглалт, 20)${pv ? ` — ${DIR8[pv[5]]}` : ""}<br>` +
      `${ok(c5)} ${cs.size} станц/улирлын сарнайг харьцуулсан (≥ 2, 20)<br>Монголд өвөл тайван үе их (антициклон), хавар салхи хамгийн хүчтэй; баруун хойд салхи зонхилно.`);
    X.step(5);
  }
  return {
    title: "Салхины хурд ба чиглэл: анемометр, флюгер, Бофортын шкал, салхины сарнай",
    goal: "<b>Аяган анемометр</b> ба <b>флюгер</b>-ээр салхины хурд, чиглэлийг ажиглаж, мод, утаа, туг, салхин ханцуйгаар <b>Бофортын зэрэглэл</b>-ийг нүдээр тооцох; сарын ажиглалтаас " +
      "<b>8 ба 16 чиглэлийн салхины сарнай</b> байгуулж давтагдал, тайван үе, дундаж хурд, зонхилох чиглэлийг тодорхойлох; станц, улирлыг харьцуулах.",
    kit: ["Аяган анемометр ба флюгер (10 м-ийн шон)", "Салхин ханцуй, туг", "Бофортын шкалын хүснэгт", "Ажиглалтын дэвтэр (8 хугацаа × 30 хоног)", "Салхины сарнайн самбар"],
    theory: "<b>Салхины чиглэл</b> — салхи <b>ирж буй</b> зүгээр (Х = 0°, З = 90°, цагийн зүүгээр); 8 (45°) эсвэл 16 (22.5°) румбаар бүлэглэнэ. <b>Хурд</b> — 10 м өндөрт 10 минутын дундаж, м/с.<br>" +
      "<b>Бофортын шкал</b> (0–12): 0 — тайван (< 0.3 м/с), 3 — сулавтар (3.4–5.4), 5 — ширүүвтэр (8.0–10.7), 8 — маш хүчтэй (17.2–20.7), 12 — хар салхи (≥ 32.7); ойролцоогоор v ≈ 0.836·B<sup>3/2</sup>.<br>" +
      "<b>Салхины сарнай:</b> чиглэл бүрийн давтагдал = n<sub>i</sub>/N·100 % (тайван үеийг төвд тусад нь), дундаж хурд; <b>дундаж вектор</b> — хурдаар жинлэсэн нэгж векторын нийлбэр. " +
      "Станцын салхины зүй тогтол — <b>сургалтын утга</b> (баруун хойд салхи зонхилно; өвөл антициклонд тайван үе их).",
    safety: "Шон руу авирахдаа хамгаалах бүс зүүж, хүчтэй салхи (≥ 15 м/с), аянгатай үед ажиллахгүй. Шуурганы үед хийсэх эд зүйлсээс зайдуу, барилгын салхины доод талд хоргодно.",
    steps: ["Станц, сарыг сонгож анемометр, флюгерийн зориулалттай танилцана.", "«Ажиглалт» — флюгер, анемометрийг уншиж бүртгэнэ; мод, утаа, тугаар Бофортыг үнэлнэ.",
      "Бофортын зэрэглэлээ гулсуураар тавиад «Бофортоор үнэлэх».", "≥ 30 ажиглалт эсвэл «Сарын цуваа»-гаар бүх 240 ажиглалтыг нэмнэ.",
      "8 ба 16 чиглэлээр «Салхины сарнай байгуулах» — зонхилох чиглэлээ сонгож шалгана.", "Өөр станц/улиралтай харьцуулж «Дүгнэлт»."],
    params: [
      { k: "stn", n: "Станц", opts: stnOpts(), v: 0 },
      { k: "mon", n: "Сар", opts: MON, v: 3 },
      { k: "nd", n: "Чиглэлийн тоо", opts: [[8, "8 румб (45°)"], [16, "16 румб (22.5°)"]], v: 8 },
      { k: "bf", n: "Таны Бофортын үнэлгээ", u: "", min: 0, max: 12, step: 1, v: 2 },
      { k: "pd", n: "Таны зонхилох чиглэл", opts: DIR8.map((d, i) => [i, `${d} (${DIRN8[i]})`]), v: 7 },
    ],
    actions: [{ k: "obs", n: "Ажиглалт", icon: "rec", pri: true }, { k: "bfk", n: "Бофортоор үнэлэх", icon: "eye" }, { k: "all", n: "Сарын цуваа (240)", icon: "timer" },
      { k: "rose", n: "Салхины сарнай байгуулах", icon: "board" }, { k: "new", n: "Шинэ цуваа", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Чиглэл", y: "Давтагдал, %", type: "line", series: [] },
    cols: ["№", "Хугацаа", "Чиглэл", "Хурд, м/с", "Бофорт"],
    view: K.view({ w: 15.6, h: 6.4, target: [0, SM ? 2.8 : 2.3, 0], dir: [0, 0.36, 1] }),
    reset() { st.seed = seed0(); st.k = 0; st.bf = []; st.rose = []; X.clearRows(); X.result(null); show(); rose(); X.step(0); },
    onParam(k) {
      if (k === "stn" || k === "mon") { st.k = 0; show(); rose(); X.step(0); X.note("Шинэ цуваа: ажиглалтыг эхнээс нь"); }
      else if (k === "nd") { rose(); show(); X.step(4); }
      else if (k === "bf") X.step(2);
    },
    onAction(k) {
      if (k === "obs") obs();
      else if (k === "bfk") { if (rev()) { X.note("Энэ хугацааг аль хэдийн үнэлсэн — «Ажиглалт» хийж дараагийн хугацаа руу шилжинэ үү", true); return; }
        const t = bfOf(cur[1]); st.bf.push([+P.bf, t, bk()]); if (st.bf.length > 30) st.bf.shift(); show();
        X.note(`Таны үнэлгээ ${P.bf}, анемометрээр ${t} (${BFN[t]}, ${nf(cur[1], 1)} м/с) — ${Math.abs(+P.bf - t) <= 1 ? "±1 дотор ✓" : "зөрүү их ✗"}`, Math.abs(+P.bf - t) > 1); X.step(2); }
      else if (k === "all") { const k0 = st.k; st.k = NOBS; show(); rose(); X.row([`${k0 + 1}–${NOBS}`, "сарын цуваа", `зонхилох ${names()[RO.mode]}`, nf(RO.mean, 2), `тайван ${nf(RO.calm, 0)} %`]); X.step(3); }
      else if (k === "rose") { if (st.k < 8) { X.note("Сарнай байгуулахад дор хаяж 8 ажиглалт хэрэгтэй", true); return; } const r8 = roseOf(st.seed, +P.stn, +P.mon, st.k, 8);
        st.rose.push([+P.stn, +P.mon, +P.nd, st.k, +P.pd, r8.mode]); if (st.rose.length > 30) st.rose.shift(); X.step(4);
        X.note(`Сарнай (${P.nd} чиглэл, ${st.k} ажиглалт): зонхилох ${DIR8[r8.mode]} ${nf(r8.fr[r8.mode], 1)} % — таны сонголт ${DIR8[+P.pd]} ${+P.pd === r8.mode ? "✓" : "✗"}`, +P.pd !== r8.mode); }
      else if (k === "new") { st.seed = seed0(); st.k = 0; show(); rose(); X.note("Шинэ цуваа (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); tAcc += dt; const v = cur[1], [dx, dz] = dTo(), b = bfOf(v), gust = 1 + 0.25 * Math.sin(tAcc * 2.3) * Math.sin(tAcc * 0.7 + 1);
      let tg = -cur[0] * D2R, dA = Math.atan2(Math.sin(tg - vAng), Math.cos(tg - vAng)); if (v > 0.3) vAng += dA * Math.min(1, dt * 3) + (v > 0 ? 0.05 * Math.sin(tAcc * 3.1) * dt * 10 : 0);
      MS.vane.rotation.y = vAng; spin += dt * v * 2.2 * gust; MS.cups.rotation.y = spin;
      const yaw = Math.atan2(dx, dz), inf = clamp(v / 7, 0, 1); sock.rotation.y = yaw; sk.rotation.x = (1 - inf) * 1.35; sk.scale.set(0.6 + 0.4 * inf, 0.6 + 0.4 * inf, 1);
      fl.rotation.y = yaw - Math.PI / 2; fl.rotation.z = -1.35 * Math.exp(-v / 2.2);
      if (gF(dt)) { const A = clamp(v / 10, 0.02, 0.18); for (let q = 0; q < fpos.count; q++) { const x = f0[q * 3]; fpos.array[q * 3 + 2] = A * x * Math.sin(x * 7 - tAcc * (3 + v)); } fpos.needsUpdate = true;
        fgeo.computeVertexNormals(); }
      const lean = clamp(0.004 * v * v, 0, 0.32); trees.forEach((m, i) => { const w = lean * (1 + 0.35 * Math.sin(tAcc * (1.4 + v * 0.15) + i * 1.7)); m.rotation.z = -dx * w; m.rotation.x = dz * w; });
      for (let i = 0; i < SMN; i++) { const a = ((tAcc * 0.25 + i / SMN) % 1), L = a * 3.2, rise = L * (1.1 / (1 + 0.35 * v)), drift = L * Math.min(2.5, v * 0.28);
        const j = Math.sin(i * 12.9 + tAcc * 0.6) * 0.45 * a, j2 = Math.cos(i * 7.31 + tAcc * 0.4) * 0.3 * a; smoke.set(i, SRC[0] + dx * drift - dz * j + j2 * 0.4, SRC[1] + rise + j2 * 0.5,
          SRC[2] + dz * drift + dx * j); } smoke.flush();
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => { const R = RO, b = bfOf(cur[1]);
      return [["Ажиглалт", `${st.k}/${NOBS}`], ["Флюгер", cur[1] > 0 ? `${names()[dirIx(cur[0], +P.nd)]} ${cur[0]}°` : "тайван"], ["Анемометр", nf(cur[1], 1), "м/с"],
        ["Бофорт", rev() ? `${b} — ${BFN[b]}` : "үнэлээгүй"],
        ["Тайван үе", nf(R?.calm, 1), "%"], ["Дундаж хурд", nf(R?.mean, 2), "м/с"], ["Зонхилох чиглэл", R && R.k ? names()[R.mode] : "—"], ["Зонхилохын давтагдал", R && R.k ? nf(R.fr[R.mode], 1) : "—", "%"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, k: st.k, bf: st.bf, rose: st.rose }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.k = Math.round(num(s.k, 0, NOBS, 0));
      st.bf = arrN(s.bf, 30, (q) => q.length >= 3 ? [Math.round(num(q[0], 0, 12, 0)), Math.round(num(q[1], 0, 12, 0)), Math.round(num(q[2], 0, 999999, 0))] : null);
      st.rose = arrN(s.rose, 30, (r) => r.length >= 6 ? [Math.round(num(r[0], 0, 14, 0)), oneOf(r[1], MONV, 3), oneOf(r[2], [8, 16], 8), Math.round(num(r[3], 0, NOBS, 0)), Math.round(num(r[4], 0, 7, 0)),
        Math.round(num(r[5], 0, 7, 0))] : null);
      show(); rose();
    },
  };
};

/* ======================= data — олон жилийн цуваа ======================= */
const YA = 1961, NY = 60, YRS = Array.from({ length: NY }, (_, i) => YA + i);
const DVAR = [["Жилийн дундаж температур", "°C"], ["1-р сарын температур", "°C"], ["7-р сарын температур", "°C"], ["Жилийн хур тунадас", "мм"]];
const WSTN = [5, 6, 7, 9, 14, 18], BASES = [[0, "1961–1990"], [1, "1991–2020"]], BIT = { ms: 1, an: 2, ma: 4, tr: 8, ex: 16 };
const DST = () => { const d = D(); return MNS().concat(WSTN.map((j) => d?.STN?.[j]).filter(Boolean)); };
const SER = new Map(), avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN);
// сарын T, P-ийн 60 жилийн «сургалтын цуваа»: станцын норм + хандлага (өвөл их) + AR(1) шуугиан (жилийн ерөнхий + сар бүрийн), P — лог-хэвийн
function monSer(seed, si) {
  const key = seed + "|" + si; if (SER.has(key)) return SER.get(key);
  const s = DST()[si]; if (!s) return null;
  const R = rx(hash(seed, si, 77)), lat = s.at[1], amp = Math.max(...s.t) - Math.min(...s.t), mn = si < MNS().length;
  const tb = (0.012 + 0.00045 * Math.abs(lat)) * (0.85 + 0.3 * R()), pr = mn ? -0.0012 : 0.0008 * R.g(), em = new Array(12).fill(0), T = [], P = []; let ea = 0;
  for (let y = 0; y < NY; y++) {
    ea = 0.4 * ea + 0.36 * R.g(); const dy = YA + y - 1975.5, rT = [], rP = [];
    for (let m = 0; m < 12; m++) {
      const win = 0.5 + 0.5 * Math.cos(TAU * (m + (lat < 0 ? 6 : 0)) / 12), sd = 0.5 + amp * (0.012 + 0.05 * win), sg = 0.42 + 0.45 / (1 + s.p[m] / 12);
      em[m] = 0.25 * em[m] + sd * R.g(); rT.push(r1(s.t[m] + tb * (1 + 0.3 * win) * dy + ea + em[m]));
      rP.push(Math.max(0, r1(s.p[m] * Math.exp(sg * R.g() - (sg * sg) / 2) * (1 + pr * dy))));
    }
    T.push(rT); P.push(rP);
  }
  const o = { T, P, s }; SER.set(key, o); if (SER.size > 24) SER.delete(SER.keys().next().value); return o;
}
const varOf = (o, vk) => (o ? YRS.map((_, y) => (vk === 0 ? r2(avg(o.T[y])) : vk === 1 ? o.T[y][0] : vk === 2 ? o.T[y][6] : r1(o.P[y].reduce((a, v) => a + v, 0)))) : []);
function dstats(x, base, w) {
  const b0 = base ? 30 : 0, bx = x.slice(b0, b0 + 30), mu = avg(bx), sd = Math.sqrt(bx.reduce((a, v) => a + (v - mu) ** 2, 0) / 29) || 1e-9;
  const an = x.map((v) => v - mu), z = an.map((a) => a / sd), h = (w - 1) / 2, ma = x.map((_, i) => (i < h || i >= NY - h ? NaN : avg(x.slice(i - h, i + h + 1))));
  const f = BIZ.ols(YRS, x), b = f.ok ? f.b[1] : 0, p = f.ok ? f.p[1] : 1, cls = p < 0.05 ? Math.sign(b) : 0;
  let hi = 0, lo = 0; x.forEach((v, i) => { if (v > x[hi]) hi = i; if (v < x[lo]) lo = i; });
  const ext = z.map((q, i) => [i, q]).filter((q) => Math.abs(q[1]) > 2), m2 = avg(x.slice(30)) - avg(x.slice(0, 30));
  return { mu, sd, an, z, ma, f, b, p, r2: f.ok ? f.r2 : 0, a0: f.ok ? f.b[0] : mu, cls, hi, lo, ext, m2 };
}
const pTxt = (p) => (p < 0.001 ? "p < 0.001" : `p = ${nf(p, 3)}`), sgnT = (v, d = 1) => (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), d);
const TRN = { 1: "Өсөх хандлагатай", 0: "Мэдэгдэхүйц хандлагагүй", "-1": "Буурах хандлагатай" };
M.data = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], tr: [], cl: [] }, NB = NY, BW = 0.135, XS = -7.05, ZS = -1.4, YL = 2.25;
  let S = null, x = [], an = [], hT = new Array(NB).fill(0), grow = 1, dirty = true, tA = 0; const gB = KIT.gate(5);
  const sel = () => [+P.stn, +P.vk, +P.base], mask = () => { const [a, b, c] = sel(); return st.log.reduce((m, e) => (e[0] === a && e[1] === b && e[2] === c ? m | e[3] : m), 0); };
  const has = (k) => (mask() & BIT[k]) > 0, bx = (i) => XS + (i + 0.5) * BW, vn = () => DVAR[+P.vk], isP = () => +P.vk === 3;
  /* ---- 3D ---- */
  ground(X, 16, 7, "#7f9e5a");
  const bars = K.inst(K.boxGeo(), NB, { r: 0.55 }); X.tag(bars.mesh, "Аномалийн судал — жил бүрийн утга суурь үеийн дунджаас хэр зөрсөн (дээш — их, доош — бага)");
  X.add(K.sculpt("gatm-dfr", (s) => { const W = NB * BW + 0.5; s.box(W, 0.03, 0.04, 0, -0.015, 0.2, "#0f172a"); for (const k of [-1, 1]) s.box(0.08, YL + 1.6, 0.08, k * W / 2, -YL, 0, "#475569",
    { m: 0.6 }).box(0.5, 0.06, 0.5, k * W / 2, -YL, 0, "#475569");
    s.box(W, 0.06, 0.4, 0, -YL, 0, "#64748b"); }), XS + NB * BW / 2, YL, ZS);
  const bp = new T.Mesh(K.boxGeo(), X.mat("#facc15", { op: 0.22 })); bp.scale.set(30 * BW, 3.2, 0.04); X.add(bp, 0, YL - 1.6, ZS - 0.25); X.tag(bp, "Суурь (норм) 30 жил — дундаж ба σ-г энэ хугацаагаар тооцно");
  for (let y = 1961; y <= 2021; y += 10) { const yy = Math.min(y, 2020), m = K.text(String(yy), { h: 0.24, color: "#0f172a", bg: "#ffffffcc" }); m.position.set(bx(yy - YA), 0.42, ZS + 0.32); X.g.add(m); }
  const maT = K.trace(NB, "#111827", 0.035), trR = K.rod(0.045, "#f59e0b"); X.g.add(trR); trR.visible = false; X.tag(trR, "Шугаман хандлага (OLS): x = a + b·он");
  const lHi = K.label("", [0, 0, 0], { cls: "hot" }), lLo = K.label("", [0, 0, 0]), lUp = K.label("", [XS - 0.55, YL + 1.5, ZS]), lDn = K.label("", [XS - 0.55, YL - 1.5, ZS]);
  // ажиглалтын станц, архив
  const scr = scrBox(K); scr.scale.setScalar(0.62); X.add(scr, 2.3, 0, 2.2); X.tag(scr, "Цаг уурын бүхээг — 60 жилийн хэмжилтийн эх сурвалж");
  X.add(K.sculpt("gatm-rg", (s) => s.cyl(0.1, 0.1, 0.45, 0, 0.55, 0, "#e2e8f0", { m: 0.8 }).cyl(0.03, 0.03, 0.55, 0, 0, 0, "#64748b")), 3.2, 0, 2.6);
  const DX = -5.4, DZ = 1.75; X.add(K.sculpt("gatm-desk2", (s) => { s.box(1.8, 0.05, 0.8, 0, 0.75, 0, "#a16207"); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(0.05, 0.75, 0.05, a * 0.82, 0,
    b * 0.34, "#78350f");
    for (let i = 0; i < 6; i++) s.box(0.28, 0.06, 0.38, 0.55 + (i % 2) * 0.02, 0.8 + i * 0.062, 0.05, ["#7f1d1d", "#1e3a8a", "#14532d", "#78350f", "#334155", "#7c2d12"][i]); }), DX, 0, DZ);
  const lap = X.screen(0.7, 0.44, { px: 400, bg: "#0b1220", fg: "#7dffb2", align: "left" }); lap.mesh.position.set(DX - 0.25, 1.05, DZ - 0.14); lap.mesh.rotation.x = -0.25; X.g.add(lap.mesh);
  X.add(K.sculpt("gatm-lapb", (s) => s.box(0.74, 0.025, 0.46, 0, 0, 0, "#334155")), DX - 0.25, 0.8, DZ + 0.05); X.tag(lap.mesh, "Ажиглалтын архив — цуваа, статистик");
  K.put(human(K, "#7c3aed"), DX + 1.35, 0, DZ + 0.55, -1.2);
  /* ---- самбар: климатограмм + статистик ---- */
  const bd = G.board(1024, 640, { w: 6.3, at: [4.8, 0, -1.3], tilt: -0.14, title: "Климатограмм ба статистик" });
  function drawBoard() {
    const c = bd.ctx, Wd = 1024, H = 640, si = +P.stn, o = monSer(st.seed, si), s = o?.s, b0 = +P.base ? 30 : 0, cl = st.cl.includes(si); bg(c, Wd, H); if (!o) return;
    tx(c, `${s.name} (${Math.round(s.elev)} м) — ${BASES[+P.base][1]}`, 14, 26, { s: 26, w: 800, c: "#1e3a8a", max: Wd - 28 });
    const mt = Array.from({ length: 12 }, (_, m) => avg(o.T.slice(b0, b0 + 30).map((r) => r[m]))), mp = Array.from({ length: 12 }, (_, m) => avg(o.P.slice(b0, b0 + 30).map((r) => r[m])));
    const X0 = 70, Y0 = 70, PW = 430, PH = 440;
    if (cl) {
      const tmin = Math.min(-30, Math.floor(Math.min(...mt) / 10) * 10), tmax = Math.max(30, Math.ceil(Math.max(...mt) / 10) * 10), pmax = Math.max(60, Math.ceil(Math.max(...mp) / 20) * 20 * 1.1);
      const yT = (v) => Y0 + PH - ((v - tmin) / (tmax - tmin)) * PH, yP = (v) => Y0 + PH - (v / pmax) * PH, bw = PW / 12;
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; for (let v = tmin; v <= tmax; v += 10) { c.beginPath(); c.moveTo(X0, yT(v)); c.lineTo(X0 + PW, yT(v)); c.stroke();
        tx(c, String(v), X0 - 8, yT(v), { s: 15, a: "right", c: "#dc2626" }); }
      for (let k = 0; k <= 4; k++) { const v = (pmax * k) / 4; tx(c, nf(v, 0), X0 + PW + 8, yP(v), { s: 15, c: "#2563eb" }); }
      mp.forEach((v, m) => { c.fillStyle = "#60a5fa"; c.fillRect(X0 + m * bw + bw * 0.15, yP(v), bw * 0.7, Y0 + PH - yP(v)); tx(c, String(m + 1), X0 + (m + 0.5) * bw, Y0 + PH + 16, { s: 15, a: "center" }); });
      c.strokeStyle = "#0f172a"; c.beginPath(); c.moveTo(X0, yT(0)); c.lineTo(X0 + PW, yT(0)); c.stroke();
      c.strokeStyle = "#dc2626"; c.lineWidth = 3.5; c.beginPath(); mt.forEach((v, m) => (m ? c.lineTo(X0 + (m + 0.5) * bw, yT(v)) : c.moveTo(X0 + (m + 0.5) * bw, yT(v)))); c.stroke();
      c.fillStyle = "#dc2626"; mt.forEach((v, m) => { c.beginPath(); c.arc(X0 + (m + 0.5) * bw, yT(v), 5, 0, TAU); c.fill(); });
      c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(X0, Y0, PW, PH);
      tx(c, "T, °C", X0, Y0 - 16, { s: 16, w: 800, c: "#dc2626" }); tx(c, "P, мм", X0 + PW, Y0 - 16, { s: 16, w: 800, c: "#2563eb", a: "right" });
      tx(c, `T̄ = ${nf(avg(mt), 1)} °C · A = ${nf(Math.max(...mt) - Math.min(...mt), 1)} °C · ΣP = ${nf(mp.reduce((a, v) => a + v, 0), 0)} мм`, X0, Y0 + PH + 46, { s: 18, w: 700, max: 520 });
    } else tx(c, "Климатограмм — «Климатограмм» товчоор байгуулна", X0 + PW / 2, Y0 + PH / 2, { s: 20, c: "#94a3b8", a: "center", max: 470 });
    const [nm, u] = vn(), m = mask(), d = isP() ? 0 : 2, q = S, rw = [["Цуваа", `${nm}, ${u}`], ["Он", `${YA}–${YA + NY - 1} (${NY} жил)`],
      ["Суурь дундаж x̄", m & 1 ? `${nf(q.mu, d)} ${u}` : "—"], ["Стандарт хазайлт σ", m & 1 ? `${nf(q.sd, d)} ${u}` : "—"],
      ["Сүүлийн 30 − эхний 30", m & 2 ? `${sgnT(q.m2, d)} ${u}` : "—"], ["Хандлага / 10 жил", m & 8 ? `${sgnT(q.b * 10, d)} ${u}` : "—"], ["R², p", m & 8 ? `${nf(q.r2, 2)}, ${pTxt(q.p)}` : "—"],
      ["Хамгийн их", m & 16 ? `${YRS[q.hi]}: ${nf(x[q.hi], d)}` : "—"], ["Хамгийн бага", m & 16 ? `${YRS[q.lo]}: ${nf(x[q.lo], d)}` : "—"], ["|z| > 2 жил", m & 16 ? String(q.ext.length) : "—"]];
    table(c, 600, 56, 410, 44, ["Үзүүлэлт", "Утга"], rw, { s: 17, cw: [1.15, 1] });
    tx(c, "Цуваа — сургалтын (станцын норм + хандлага + seed шуугиан)", 14, H - 16, { s: 15, c: "#64748b" }); bd.dirty();
  }
  function lapTxt() { const [nm, u] = vn(), s = DST()[+P.stn], m = mask();
    lap.set([`АРХИВ  ${s ? s.name : ""}`, `${nm}`, `${YA}–${YA + NY - 1}, суурь ${BASES[+P.base][1]}`, m & 1 ? `x̄ = ${nf(S.mu, isP() ? 0 : 2)} ${u}  σ = ${nf(S.sd, isP() ? 0 : 2)}` : "x̄, σ — тооцоогүй",
      m & 8 ? `b = ${sgnT(S.b * 10, 2)} ${u}/10 жил` : "хандлага — тооцоогүй"]); }
  function redraw(anim) {
    const o = monSer(st.seed, +P.stn); x = varOf(o, +P.vk); if (!x.length) return; S = dstats(x, +P.base, +P.win); an = S.an; const m = mask(), [nm, u] = vn(), A = m & 2;
    const amax = Math.max(1e-6, ...an.map(Math.abs)), sc = 1.45 / amax;
    for (let i = 0; i < NB; i++) { hT[i] = an[i] * sc; bars.color(i, A ? GK.cmapHex("div", (isP() ? 1 : -1) * clamp(an[i] / amax, -1, 1)) : an[i] >= 0 ? "#94a3b8" : "#64748b"); }
    if (anim) grow = 0; else setBars(1);
    const top = isP() ? `+${nf(amax, 0)} ${u}` : `+${nf(amax, 1)} ${u}`; lUp.set(top); lDn.set(top.replace("+", "−"));
    bp.position.x = XS + (+P.base ? 30 : 0) * BW + 15 * BW;
    const yv = (v) => YL + (v - S.mu) * sc;
    if (m & 4) maT.set(S.ma.map((v, i) => [bx(i), yv(v), ZS + 0.2]).filter((p) => Number.isFinite(p[1]))); else maT.set([]);
    trR.visible = !!(m & 8); if (m & 8) K.seg(trR, [bx(0), yv(S.a0 + S.b * YA), ZS + 0.22], [bx(NB - 1), yv(S.a0 + S.b * (YA + NB - 1)), ZS + 0.22], 0.045);
    if (m & 16) { lHi.at([bx(S.hi), YL + Math.max(0, an[S.hi] * sc) + 0.25, ZS]).set(`${YRS[S.hi]}: ${sgnT(an[S.hi], isP() ? 0 : 1)} ${vn()[1]}`).show(true);
      lLo.at([bx(S.lo), YL + Math.min(0, an[S.lo] * sc) - 0.3, ZS]).set(`${YRS[S.lo]}: ${sgnT(an[S.lo], isP() ? 0 : 1)} ${vn()[1]}`).show(true); } else { lHi.show(false); lLo.show(false); }
    X.chartCfg({ x: "Он", y: A ? `Аномали, ${u}` : `${nm}, ${u}`, lines: m & 1 ? [{ y: A ? 0 : r2(S.mu), n: `${BASES[+P.base][1]} дундаж`, c: "#64748b" }] : [],
      series: [{ n: A ? "Аномали" : "Утга", c: "#2563eb" }, { n: `${P.win} жилийн хөдөлгөөнт дундаж`, c: "#111827" }, { n: "Шугаман хандлага", c: "#f59e0b" }] });
    const off = A ? S.mu : 0; X.plotSet(0, x.map((v, i) => [YRS[i], r2(v - off)]));
    if (m & 4) X.plotSet(1, S.ma.map((v, i) => [YRS[i], r2(v - off)]).filter((p) => Number.isFinite(p[1])));
    if (m & 8) X.plotSet(2, [[YA, r2(S.a0 + S.b * YA - off)], [YA + NY - 1, r2(S.a0 + S.b * (YA + NY - 1) - off)]]);
    lapTxt(); dirty = true;
  }
  function setBars(k) { for (let i = 0; i < NB; i++) { const h = hT[i] * k, a = Math.abs(h); bars.set(i, bx(i), h >= 0 ? YL : YL + h, ZS, BW * 0.86, Math.max(0.005, a), 0.32); } }
  function mark(k) { const [a, b, c] = sel(), e = st.log.find((q) => q[0] === a && q[1] === b && q[2] === c); if (e) e[3] |= BIT[k]; else { st.log.push([a, b, c, BIT[k]]); if (st.log.length > 40) st.log.shift(); } }
  const rowOf = (t) => { const s = DST()[+P.stn]; X.row([s ? s.name : "—", vn()[0], BASES[+P.base][1], t]); };
  function act(k) {
    const [nm, u] = vn(), d = isP() ? 0 : 2;
    if (k === "ms") { mark("ms"); rowOf(`x̄ = ${nf(S.mu, d)} ${u}, σ = ${nf(S.sd, d)} ${u} (n = 30)`); X.step(1); }
    else if (k === "an") { if (!has("ms")) { X.note("Эхлээд «Дундаж ба хазайлт» — аномалийг суурь дунджаас тооцно", true); return; } mark("an");
      rowOf(`Δx = x − x̄; ${YRS[NY - 1]}: ${sgnT(S.an[NY - 1], d)} ${u}; 1991–2020 − 1961–1990 = ${sgnT(S.m2, d)} ${u}`); X.step(2); }
    else if (k === "ma") { mark("ma"); const v = S.ma.filter(Number.isFinite); rowOf(`${P.win} жилийн ХД: ${nf(v[0], d)} → ${nf(v[v.length - 1], d)} ${u}`); X.step(3); }
    else if (k === "ex") { if (!has("ms")) { X.note("Хэт утгыг z = (x − x̄)/σ-ээр олно — эхлээд «Дундаж ба хазайлт»", true); return; } mark("ex");
      const e = S.ext.slice().sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4).map(([i, q]) => `${YRS[i]} (${sgnT(q, 1)}σ)`).join(", ");
      rowOf(`|z| > 2: ${S.ext.length ? e : "алга"}; их ${YRS[S.hi]}, бага ${YRS[S.lo]}`); X.step(3); }
    else if (k === "tr") { mark("tr"); const [a, b] = sel(), pr = st.tr.find((q) => q[0] === a && q[1] === b);
      if (!pr) { st.tr.push([a, b, +P.gs, S.cls]); if (st.tr.length > 30) st.tr.shift(); } const g = pr ? pr[2] : +P.gs, okk = g === S.cls;
      rowOf(`b = ${sgnT(S.b * 10, d)} ${u}/10 жил, R² = ${nf(S.r2, 2)}, ${pTxt(S.p)} → ${TRN[S.cls]}`);
      X.note(`Таны таамаг: ${TRN[g]} — ${okk ? "зөв ✓" : "буруу ✗"}${pr ? " (энэ цувааны анхны таамаг тооцогдоно)" : ""}`, !okk); X.step(4); }
    else if (k === "cl") { const si = +P.stn; if (!st.cl.includes(si)) { st.cl.push(si); if (st.cl.length > 21) st.cl.shift(); } const o = monSer(st.seed, si), b0 = +P.base ? 30 : 0;
      const mt = Array.from({ length: 12 }, (_, m) => avg(o.T.slice(b0, b0 + 30).map((r) => r[m]))), ps = avg(o.P.slice(b0, b0 + 30).map((r) => r.reduce((a, v) => a + v, 0)));
      X.row([o.s.name, "Климатограмм", BASES[+P.base][1], `T̄ = ${nf(avg(mt), 1)} °C, A = ${nf(Math.max(...mt) - Math.min(...mt), 1)} °C, ΣP = ${nf(ps, 0)} мм`]); X.step(5); }
    redraw(false);
  }
  function score() {
    const anB = new Set(st.log.filter((e) => e[3] & 2).map((e) => e[0] + "|" + e[1] + "|" + e[2])), c2k = st.log.some((e) => (e[3] & 2) && anB.has(e[0] + "|" + e[1] + "|" + (1 - e[2])));
    const okT = st.tr.filter((q) => q[2] === q[3]).length, c1 = st.log.some((e) => e[3] & 1), c3 = okT >= 2, c4 = st.log.some((e) => e[3] & 4) && st.log.some((e) => e[3] & 16), c5 = st.cl.length >= 2;
    const sc = (c1 ? 20 : 0) + (c2k ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Суурь үеийн дундаж, стандарт хазайлтыг тооцсон (20)<br>${ok(c2k)} Нэг цувааны аномалийг хоёр суурь үеэр харьцуулсан (20)<br>` +
      `${ok(c3)} ≥ 2 цувааны хандлагыг (өсөх / буурах / ач холбогдолгүй) зөв таамагласан (25) — ${okT}/${st.tr.length}<br>${ok(c4)} Хөдөлгөөнт дундаж ба хэт утгыг олсон (15)<br>` +
      `${ok(c5)} ≥ 2 станцын климатограмм байгуулсан (20) — ${st.cl.length}<br>Аномали нь суурь үеэс хамаарна: 1991–2020 суурь нь дулаан тул аномали бага гарна. p < 0.05 бол хандлага ач холбогдолтой.`);
    X.step(5);
  }
  return {
    title: "Олон жилийн өгөгдөл: дундаж, хазайлт, аномали, хандлага, климатограмм",
    goal: "Станцын 60 жилийн (1961–2020) <b>сургалтын цуваа</b>-аар суурь үеийн <b>дундаж</b>, <b>стандарт хазайлт</b>, <b>аномали</b>, <b>хөдөлгөөнт дундаж</b>, " +
      "<b>шугаман хандлага</b> (OLS, ач холбогдол), <b>хэт утга</b>-г тооцож; <b>климатограмм</b> байгуулж станцуудыг харьцуулах.",
    kit: ["Цаг уурын станцын ажиглалтын архив (жил, сар)", "Тооцооны компьютер", "Аномалийн судлын 3D загвар", "Климатограммын самбар"],
    theory: "<b>Норм</b> — 30 жилийн дундаж x̄ (1961–1990 эсвэл 1991–2020); <b>стандарт хазайлт</b> σ = √(Σ(x − x̄)²/(n − 1)). <b>Аномали</b> Δx = x − x̄; <b>z</b> = Δx/σ, |z| > 2 — хэт утга.<br>" +
      "<b>Хөдөлгөөнт дундаж</b> — k жилийн төвтэй дундаж (богино хэлбэлзлийг гөлгөрүүлнэ). <b>Шугаман хандлага</b> x = a + b·он (хамгийн бага квадрат), b·10 — 10 жилийн өөрчлөлт; " +
      "p < 0.05 бол ач холбогдолтой.<br><b>Климатограмм</b> — сарын дундаж T (шугам) ба хур тунадас P (багана). Цуваа нь станцын ойролцоо норм дээр хандлага, санамсаргүй хэлбэлзэл нэмсэн " +
      "<b>сургалтын утга</b> — бодит хэмжилт биш.",
    safety: "Өгөгдлийн эх сурвалж, хугацааг үргэлж тэмдэглэнэ; дутуу, алдаатай утгыг шалгаж тэмдэглэлгүйгээр засахгүй. Богино цуваанаас (< 30 жил) уур амьсгалын дүгнэлт хийхгүй.",
    steps: ["Станц, хувьсагч (жилийн, 1, 7-р сарын T, хур тунадас), суурь үеийг сонгоно.", "«Дундаж ба хазайлт» — суурь 30 жилийн x̄ ба σ.",
      "«Аномали» — Δx = x − x̄; суурь үеийг сольж харьцуулна.", "«Хөдөлгөөнт дундаж» (5/11/21 жил) ба «Хэт утга» (|z| > 2).",
      "Хандлагаа таамаглаад «Шугаман хандлага» (OLS, p < 0.05).", "«Климатограмм» — 2 станцыг харьцуулаад «Дүгнэлт»."],
    params: [
      { k: "stn", n: "Станц", opts: DST().map((s, i) => [i, `${s.name} (${Math.round(s.elev)} м)`]), v: 0 },
      { k: "vk", n: "Хувьсагч", opts: DVAR.map((d, i) => [i, `${d[0]}, ${d[1]}`]), v: 0 },
      { k: "base", n: "Суурь үе", opts: BASES, v: 0 },
      { k: "win", n: "Хөдөлгөөнт дундаж", opts: [[5, "5 жил"], [11, "11 жил"], [21, "21 жил"]], v: 11 },
      { k: "gs", n: "Таны хандлагын таамаг", opts: [[1, TRN[1]], [0, TRN[0]], [-1, TRN[-1]]], v: 0 },
    ],
    actions: [{ k: "ms", n: "Дундаж ба хазайлт", icon: "info", pri: true }, { k: "an", n: "Аномали", icon: "bolt" }, { k: "ma", n: "Хөдөлгөөнт дундаж", icon: "arrow" },
      { k: "ex", n: "Хэт утга", icon: "zap" }, { k: "tr", n: "Шугаман хандлага", icon: "tag" }, { k: "cl", n: "Климатограмм", icon: "board" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "°C", type: "line", series: [{ n: "Утга", c: "#2563eb" }, { n: "Хөдөлгөөнт дундаж", c: "#111827" }, { n: "Шугаман хандлага", c: "#f59e0b" }] },
    cols: ["Станц", "Цуваа", "Суурь", "Үр дүн"],
    view: K.view({ w: 16.2, h: 6.6, target: [0, SM ? 2.6 : 2.2, -0.4], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.tr = []; st.cl = []; X.clearRows(); X.result(null); redraw(true); X.step(0); },
    onParam(k) { if (k === "gs") return; redraw(k === "stn" || k === "vk"); if (k === "base") X.step(2); else if (k === "win") X.step(3); else X.step(0); },
    onAction(k) { if (k === "chk") score(); else if (S) act(k); },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); tA += dt;
      if (grow < 1) { grow = Math.min(1, grow + dt * 1.6); setBars(1 - (1 - grow) ** 3); }
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => { const m = mask(), [nm, u] = vn(), d = isP() ? 0 : 2, s = DST()[+P.stn];
      return [["Станц", s ? s.name : "—"], ["Цуваа", nm], ["Суурь дундаж", m & 1 ? nf(S?.mu, d) : "—", u], ["Стандарт хазайлт", m & 1 ? nf(S?.sd, d) : "—", u],
        ["Сүүлийн жилийн аномали", m & 2 ? sgnT(S?.an[NY - 1] ?? 0, d) : "—", u], ["Хандлага", m & 8 ? sgnT((S?.b ?? 0) * 10, d) : "—", u + "/10 жил"], ["Ач холбогдол", m & 8 ? pTxt(S.p) : "—"],
        ["Хэт утга (|z| > 2)", m & 16 ? String(S.ext.length) : "—", "жил"], ["Климатограмм", String(st.cl.length), "станц"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, tr: st.tr, cl: st.cl }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const ns = DST().length - 1;
      st.log = arrN(s.log, 40, (e) => e.length >= 4 ? [Math.round(num(e[0], 0, ns, 0)), Math.round(num(e[1], 0, 3, 0)), oneOf(e[2], [0, 1], 0), Math.round(num(e[3], 0, 31, 0))] : null);
      st.tr = arrN(s.tr, 30, (q) => q.length >= 4 ? [Math.round(num(q[0], 0, ns, 0)), Math.round(num(q[1], 0, 3, 0)), oneOf(q[2], [-1, 0, 1], 0), oneOf(q[3], [-1, 0, 1], 0)] : null);
      st.cl = Array.isArray(s.cl) ? [...new Set(s.cl.slice(-21).filter((v) => Number.isInteger(v) && v >= 0 && v <= ns))] : [];
      redraw(false);
    },
  };
};

/* ======================= tdist — температурын орон зайн тархалт, изотерм ======================= */
const TMIN = -40, TMAX = 35, KMU = 0.4, RCACHE = new Map(), ICACHE = new Map();
const rasT = (m) => { if (!RCACHE.has(m)) RCACHE.set(m, D().climRaster(m).t); return RCACHE.get(m); };
const isoOf = (m, stp) => { const k = m + "|" + stp; if (!ICACHE.has(k)) { const lv = []; for (let v = -60; v <= 40; v += stp) lv.push(v); ICACHE.set(k, GK.contours(rasT(m), lv)); } return ICACHE.get(k); };
const c2ll = (g, x, y) => [-180 + ((x + 0.5) * 360) / g.w, 90 - ((y + 0.5) * 180) / g.h];
const llTxt = (la, lo) => `${nf(Math.abs(la), 0)}° ${la >= 0 ? "х.ө." : "ө.ө."}, ${nf(Math.abs(lo), 0)}° ${lo >= 0 ? "з.у." : "б.у."}`;
const tAt = (lo, la, m, z) => { const c = D().climate(lo, la, m, z); return Number.isFinite(c?.t) ? c.t : NaN; };
const conrad = (A, la) => (Math.abs(la) >= 8 ? (1.7 * A) / Math.sin(Math.abs(la) * D2R) - 20.4 : NaN);
const PPL = () => [[-1, "Гараар (өргөрөг, уртраг)"]].concat((D()?.STN || []).map((s, i) => [i, `${s.name} (${nf(s.at[1], 0)}°, ${nf(s.at[0], 0)}°)`]));
M.tdist = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), iso: [], rd: [], tr: [], ct: [], el: [], tv: [0, 0, 0] }, LP = () => D().W.cont.flatMap((c) => c.polys).concat(D().W.isl.map((i) => i.poly));
  let rot = 0, dirty = true, LAND = null; const gB = KIT.gate(5);
  const lo = () => +P.lon, la = () => +P.lat, mon = () => +P.mon, dem = () => Math.max(0, D().W.elev(lo(), la()) || 0), drawn = () => st.iso.includes(mon());
  /* ---- 3D: бөмбөрцөг ---- */
  ground(X, 16, 7, "#8aa66a");
  const GX = -4.7, GY = 3.15, GR = 2.15;
  X.add(K.sculpt("gatm-gstand", (s) => s.cyl(0.85, 0.95, 0.12, 0, 0, 0, "#3f3a36").cyl(0.07, 0.09, GY - GR, 0, 0.12, 0, "#a16207", { m: 0.6 })
    .tor(GR + 0.08, 0.035, 0, GY, 0, "#b45309", { m: 0.7, arc: Math.PI, rz: -Math.PI / 2 - 23.44 * D2R, seg: 48 })), GX, 0, 0.3);
  function paint(c, W, H) {
    const g = rasT(mon()), cv = GK.rasterize(g, "temp", { min: TMIN, max: TMAX, slot: "gatm-tg" }); c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, W, H);
    const s = W / 2048, rg = (p) => { p.forEach(([a, b], i) => { const x = ((a + 180) / 360) * W, y = ((90 - b) / 180) * H; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); };
    c.strokeStyle = "rgba(15,23,42,.7)"; c.lineWidth = 2.2 * s; c.beginPath(); for (const p of LAND || (LAND = LP())) rg(p); c.stroke();
    if (drawn()) for (const L of isoOf(mon(), +P.stp)) { c.strokeStyle = L.level === 0 ? "#ffffff" : "rgba(17,24,39,.85)"; c.lineWidth = (L.level === 0 ? 5 : 2.6) * s; c.beginPath();
      for (const ln of L.lines) ln.forEach(([x, y], i) => { const px = ((x + 0.5) / g.w) * W, py = ((y + 0.5) / g.h) * H; if (i) c.lineTo(px, py); else c.moveTo(px, py); }); c.stroke(); }
  }
  const GL = G.globe({ r: GR, at: [GX, GY, 0.3], paint, tag: "Бөмбөрцөг — сарын дундаж температур (өнгө), изотерм (шугам), 0 °C — цагаан" });
  const pm = GL.marker(0, 0, "#f43f5e", GR * 0.045), lP = K.label("", [0, 0, 0], { cls: "hot" }); lP.at(pm);
  /* ---- 3D: уул — өндрийн нөлөө ---- */
  const MX = -1.1, MZ = 1.0, MR = 1.15, MH = 6 * KMU;
  X.add(K.sculpt("gatm-mtn", (s) => s.cone(MR, MH, 0, 0.08, 0, "#7c6f5b", { seg: 9 }).cone(0.5, MH * 0.5, 0.55, 0.08, -0.3, "#6b5e4c", { seg: 7 })
    .cone(MR * 0.36, MH * 0.36, 0, 0.08 + MH * 0.64, 0, "#f8fafc", { seg: 9 })), MX, 0, MZ);
  const lvM = [0, 1, 2].map((i) => { const m = X.cyl(1, 1, 0.02, ["#22d3ee", "#f59e0b", "#a855f7"][i], { op: 0.55 }); X.add(m, MX, 0.1, MZ); return m; });
  const lvL = [0, 1, 2].map(() => K.label("", [MX + 1.3, 0.2, MZ]));
  X.tag(lvM[0], "Өндрийн нөлөө — тропосферт дунджаар −6.5 °C/км (далайн түвшин, газрын өндөр, сонгосон өндөр)");
  /* ---- самбар ---- */
  const bd = G.board(1024, 640, { w: 7.0, at: [4.45, 0, -1.3], tilt: -0.14, title: "Изотермийн зураг" });
  function drawBoard() {
    const c = bd.ctx, Wd = 1024, H = 640, m = mon(), g = rasT(m); bg(c, Wd, H);
    tx(c, `${MONN[m]}ын дундаж температур${drawn() ? ` — изотерм ${P.stp} °C тутам` : ""}`, 14, 22, { s: 24, w: 800, c: "#1e3a8a", max: Wd - 28 });
    const Mp = GK.map2d(c, { x: 12, y: 40, w: 1000, h: 500, bbox: [-180, -90, 180, 90] }); Mp.raster(g, "temp", 1, { min: TMIN, max: TMAX });
    for (const p of LAND || (LAND = LP())) Mp.poly(p, null, "rgba(15,23,42,.75)", 1.3);
    Mp.grat(30, { labels: true, color: "rgba(255,255,255,.35)" });
    if (drawn()) for (const L of isoOf(m, +P.stp)) { const col = L.level === 0 ? "#ffffff" : "#111827"; let nl = 0;
      for (const ln of L.lines) { const pts = ln.map(([x, y]) => c2ll(g, x, y)); Mp.line(pts, col, L.level === 0 ? 3 : 1.6);
        if (ln.length > 28 && nl < 2) { nl++; Mp.text(pts[Math.floor(pts.length / 2)], `${L.level}°`, { size: 14, w: 800, color: "#0f172a", halo: "#ffffffcc" }); } } }
    const [k, tlo, tla] = st.tv; if (k === 1) Mp.line([[tlo, -85], [tlo, 85]], "#f43f5e", 2.2, [8, 5]); else if (k === 2) Mp.line([[-180, tla], [180, tla]], "#f43f5e", 2.2, [8, 5]);
    Mp.pt([lo(), la()], 8, "#f43f5e", "#ffffff"); Mp.frame("#475569", 1.5);
    GK.legendBar(c, "temp", TMIN, TMAX, 20, 560, 460, 22, "°C", { s: 15 });
    const t = tAt(lo(), la(), m), z = dem();
    tx(c, `Цэг: ${llTxt(la(), lo())} · ${D().W.isLand(lo(), la()) ? `хуурай газар, ${nf(z, 0)} м` : "далай"} · T = ${nf(t, 1)} °C`, 500, 572, { s: 19, w: 700, max: 512 });
    tx(c, "Загварын талбар — ойролцоо (сургалтын утга)", 500, 604, { s: 15, c: "#64748b" }); bd.dirty();
  }
  function levels() {
    const z = dem(), hs = [0, Math.min(6000, z), +P.hm], m = mon();
    hs.forEach((h, i) => { const y = 0.08 + (h / 1000) * KMU, r = Math.max(0.05, MR * (1 - (y - 0.08) / MH)) + 0.06; lvM[i].position.y = y; lvM[i].scale.set(r, 1, r);
      lvL[i].at([i === 0 ? MX - r - 1.25 : MX + r + 0.15 + (i === 1 ? 0.55 : 0), y + 0.05, MZ]).set(`${["0 м", "газар", "сонгосон"][i]} ${nf(h, 0)} м: ${nf(tAt(lo(), la(), m, h), 1)} °C`); });
  }
  function refresh(repaint) { pm.position.copy(GL.ll(la(), lo(), 1.02)); lP.set(`${nf(tAt(lo(), la(), mon()), 1)} °C`); levels(); if (repaint) GL.repaint(); dirty = true; }
  function chart() {
    const [k, tlo, tla] = st.tv; if (!k) return;
    if (k === 1) { const L = []; for (let a = -80; a <= 80; a += 2) L.push(a); X.chartCfg({ x: "Өргөрөг, °", y: "T, °C", series: [{ n: "1-р сар", c: "#2563eb" }, { n: "7-р сар", c: "#dc2626" }] });
      X.plotSet(0, L.map((a) => [a, r1(tAt(tlo, a, 0))])); X.plotSet(1, L.map((a) => [a, r1(tAt(tlo, a, 6))])); }
    else { const L = []; for (let a = -180; a <= 180; a += 3) L.push(a); X.chartCfg({ x: "Уртраг, °", y: "T, °C", series: [{ n: "1-р сар", c: "#2563eb" }, { n: "7-р сар", c: "#dc2626" }, { n: "Далайц |T7 − T1|",
      c: "#7c3aed" }] });
      const t1 = L.map((a) => tAt(a, tla, 0)), t7 = L.map((a) => tAt(a, tla, 6)); X.plotSet(0, L.map((a, i) => [a, r1(t1[i])])); X.plotSet(1, L.map((a, i) => [a, r1(t7[i])]));
      X.plotSet(2, L.map((a, i) => [a, r1(Math.abs(t7[i] - t1[i]))])); }
  }
  function act(k) {
    const m = mon(), t = tAt(lo(), la(), m), z = dem(), t1 = tAt(lo(), la(), 0), t7 = tAt(lo(), la(), 6), A = Math.abs(t7 - t1), kc = conrad(A, la());
    if (k === "iso") { if (!drawn()) { st.iso.push(m); } X.row([MONN[m], "изотерм", `${P.stp} °C тутам`, "0 °C — цагаан шугам"]); refresh(true); X.step(0); }
    else if (k === "rd") { const gs = +P.gs, okk = Math.abs(gs - t) <= 3; st.rd.push([lo(), la(), m, r1(t), gs]); if (st.rd.length > 30) st.rd.shift();
      X.row([MONN[m], llTxt(la(), lo()), `T = ${nf(t, 1)} °C (таамаг ${gs})`, `A = ${nf(A, 1)} °C, K = ${nf(kc, 0)} %${D().W.isLand(lo(), la()) ? `, ${nf(z, 0)} м` : ", далай"}`]);
      X.note(`Таны таамаг ${gs} °C, загвараар ${nf(t, 1)} °C — ${okk ? "±3 °C дотор ✓" : "зөрүү их ✗"}`, !okk); X.step(1); }
    else if (k === "mer") { const s = la() < 0 ? -1 : 1, g1 = (tAt(lo(), 60 * s, 0) - tAt(lo(), 30 * s, 0)) / 3, g7 = (tAt(lo(), 60 * s, 6) - tAt(lo(), 30 * s, 6)) / 3;
      st.tr.push([lo(), r2(g1), r2(g7)]); if (st.tr.length > 20) st.tr.shift(); st.tv = [1, lo(), la()]; chart();
      X.row(["1 ба 7-р сар", `меридиан ${nf(Math.abs(lo()), 0)}° ${lo() >= 0 ? "з.у." : "б.у."}`, `30–60° ${s > 0 ? "х.ө." : "ө.ө."}: ${nf(g1, 1)} / ${nf(g7, 1)} °C/10°`, "өвөл градиент их"]); X.step(2); dirty = true; }
    else if (k === "zon") { const L = []; for (let a = -180; a <= 180; a += 3) L.push(a); const aa = L.map((q) => Math.abs(tAt(q, la(), 6) - tAt(q, la(), 0))); let i0 = 0, i1 = 0;
      aa.forEach((v, i) => { if (v < aa[i0]) i0 = i; if (v > aa[i1]) i1 = i; }); st.ct.push([la(), r1(aa[i0]), r1(aa[i1])]); if (st.ct.length > 20) st.ct.shift(); st.tv = [2, lo(), la()]; chart();
      X.row(["1 ба 7-р сар", `өргөрөг ${nf(Math.abs(la()), 0)}° ${la() >= 0 ? "х.ө." : "ө.ө."}`, `далайц ${nf(aa[i0], 1)} (${nf(L[i0], 0)}°) … ${nf(aa[i1], 1)} °C (${nf(L[i1], 0)}°)`,
        `K = ${nf(conrad(aa[i0], la()), 0)} … ${nf(conrad(aa[i1], la()), 0)} %`]); X.step(3); dirty = true; }
    else if (k === "el") { const h = +P.hm, t0 = tAt(lo(), la(), m, 0), th = tAt(lo(), la(), m, h), gr = h > 0 ? ((th - t0) / h) * 1000 : NaN; st.el.push([lo(), la(), h, r1(z)]); if (st.el.length > 20) st.el.shift();
      X.row([MONN[m], llTxt(la(), lo()), `0 м: ${nf(t0, 1)} → ${nf(h, 0)} м: ${nf(th, 1)} °C`, `${nf(gr, 1)} °C/км, газар ${nf(z, 0)} м: ${nf(t, 1)} °C`]); X.step(4); }
  }
  function score() {
    const okR = st.rd.filter((r) => Math.abs(r[4] - r[3]) <= 3).length, c1 = st.iso.includes(0) && st.iso.includes(6), c2 = okR >= 2, c3 = st.tr.length >= 1;
    const band = st.rd.some((a) => { const q = st.rd.filter((b) => Math.abs(b[1] - a[1]) <= 3).map((b) => b[0]); return q.length >= 3 && Math.max(...q) - Math.min(...q) >= 60; });
    const c4 = st.ct.length >= 1 && band, c5 = st.el.some((e) => Math.abs(e[2] - e[3]) >= 1500), sc = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 25 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 1 ба 7-р сарын изотермийн зураг байгуулсан (15)<br>${ok(c2)} Изотермээс ≥ 2 цэгийн температурыг ±3 °C-т таамагласан (20) — ${okR}/${st.rd.length}<br>` +
      `${ok(c3)} Меридианы огтлолоор өргөргийн градиентийг олсон (20)<br>${ok(c4)} Өргөргийн огтлол + нэг өргөрөгт (±3°) ≥ 3 цэг (≥ 60° уртрагийн зайтай) уншиж эх газрын нөлөөг харьцуулсан (25)<br>` +
      `${ok(c5)} Газрын ба сонгосон өндрийн зөрүү ≥ 1500 м-ээр өндрийн нөлөөг тооцсон (20)<br>7-р сард изотерм өргөрөгт ойр зэрэгцээ, 1-р сард эх газар дээр өмнө тийш нугарна (эх газрын хүйтрэл).`);
    X.step(5);
  }
  return {
    title: "Температурын орон зайн тархалт: 1 ба 7-р сарын изотерм",
    goal: "Дэлхийн бөмбөрцөг ба газрын зураг дээр <b>1, 7-р сарын изотерм</b> байгуулж температурын тархалтад <b>өргөрөг</b>, <b>газрын өндөр</b>, " +
      "<b>далайгаас алслалт (эх газрын нөлөө)</b> хэрхэн нөлөөлөхийг огтлол, цэгийн уншилт, Конрадын индексээр тодорхойлох.",
    kit: ["Дэлхийн бөмбөрцөг (сарын дундаж T)", "Изотермийн газрын зураг", "Өндрийн огтлолын загвар (уул)", "Огтлолын график"],
    theory: "<b>Изотерм</b> — ижил температуртай цэгийг холбосон шугам (5 эсвэл 10 °C тутам). Нарны цацраг өргөрөгөөр буурах тул T нь экватороос туйл руу буурна; " +
      "<b>өвөл</b> градиент их. <b>Эх газар</b> зун хурдан халж, өвөл хүйтэрдэг тул далайц A = |T₇ − T₁| их; <b>Конрадын индекс</b> K = 1.7·A / sin φ − 20.4 (%; далайн < 25, эх газрын > 50).<br>" +
      "<b>Өндөр</b>: тропосферт дунджаар −6.5 °C/км. Температурын талбар нь D.climate загвар — <b>ойролцоо, сургалтын утга</b>.",
    safety: "Загварын талбар нь бодит хэмжилтийн дундаж биш, ойролцоо загвар; тодорхой газрын уур амьсгалыг дүгнэхдээ станцын хэмжилттэй тулгана.",
    steps: ["Сарыг (1/7) сонгоод «Изотерм зурах» — 5/10 °C тутам.", "Цэгээ сонгоод изотермээс температураа таамаглаж «Цэг унших».",
      "«Меридианы огтлол» — T(φ), 30–60°-ийн градиент.", "«Өргөргийн огтлол» — далай ба эх газрын далайц, Конрадын индекс; нэг өргөрөгт 3 цэг уншина.",
      "«Өндрийн нөлөө» — 0 м, газрын өндөр, сонгосон өндөрт T.", "Нөгөө сарын изотермийг байгуулж харьцуулаад «Дүгнэлт»."],
    params: [
      { k: "mon", n: "Сар", opts: [[0, "1-р сар"], [6, "7-р сар"]], v: 0 },
      { k: "stp", n: "Изотермийн алхам", opts: [[5, "5 °C"], [10, "10 °C"]], v: 10 },
      { k: "pp", n: "Цэг", opts: PPL(), v: 0 },
      { k: "lat", n: "Өргөрөг", u: "°", min: -80, max: 80, step: 1, v: 48 },
      { k: "lon", n: "Уртраг", u: "°", min: -180, max: 180, step: 1, v: 107 },
      { k: "hm", n: "Сонгосон өндөр", u: "м", min: 0, max: 6000, step: 250, v: 3000 },
      { k: "gs", n: "Таны таамаг (T)", u: "°C", min: -50, max: 40, step: 1, v: 0 },
    ],
    actions: [{ k: "iso", n: "Изотерм зурах", icon: "board", pri: true }, { k: "rd", n: "Цэг унших", icon: "search" }, { k: "mer", n: "Меридианы огтлол", icon: "arrow" },
      { k: "zon", n: "Өргөргийн огтлол", icon: "zap" }, { k: "el", n: "Өндрийн нөлөө", icon: "plus" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өргөрөг, °", y: "T, °C", type: "line", series: [{ n: "1-р сар", c: "#2563eb" }, { n: "7-р сар", c: "#dc2626" }] },
    cols: ["Сар", "Байршил", "Хэмжилт", "Үр дүн"],
    view: K.view({ w: 15.8, h: 6.4, target: [0.2, SM ? 3.1 : 2.75, 0], dir: [0, 0.24, 1] }),
    reset() {
      st.seed = seed0(); st.iso = []; st.rd = []; st.tr = []; st.ct = []; st.el = []; st.tv = [0, 0, 0]; X.clearRows(); X.result(null); X.plotClear();
      const L = D().STN || [], i = rx(st.seed)() * L.length | 0, s = L[i]; if (s) { X.setParam("pp", i); X.setParam("lat", Math.round(s.at[1])); X.setParam("lon", Math.round(s.at[0])); }
      rot = (-90 - lo()) * D2R; refresh(true); X.step(0);
    },
    onParam(k) {
      if (k === "pp") { const s = (D().STN || [])[+P.pp]; if (s) { X.setParam("lat", Math.round(s.at[1])); X.setParam("lon", Math.round(s.at[0])); } refresh(false); X.step(1); }
      else if (k === "lat" || k === "lon") { X.setParam("pp", -1); refresh(false); X.step(1); }
      else if (k === "mon" || k === "stp") { refresh(true); X.step(k === "mon" ? 5 : 0); }
      else if (k === "hm") { levels(); X.step(4); }
    },
    onAction(k) { if (k === "chk") score(); else act(k); },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const tg = (-90 - lo()) * D2R, d = Math.atan2(Math.sin(tg - rot), Math.cos(tg - rot)); rot += d * Math.min(1, dt * 2.5); GL.spin.rotation.y = rot;
      if (dirty && gB(dt)) { dirty = false; drawBoard(); }
    },
    read: () => { const t1 = tAt(lo(), la(), 0), t7 = tAt(lo(), la(), 6), A = Math.abs(t7 - t1);
      return [["Цэг", llTxt(la(), lo())], ["Газрын өндөр", D().W.isLand(lo(), la()) ? nf(dem(), 0) : "далай", "м"], ["T (1-р сар)", nf(t1, 1), "°C"], ["T (7-р сар)", nf(t7, 1), "°C"],
        ["Далайц |T₇ − T₁|", nf(A, 1), "°C"], ["Конрадын индекс", nf(conrad(A, la()), 0), "%"], [`T (${nf(+P.hm, 0)} м)`, nf(tAt(lo(), la(), mon(), +P.hm), 1), "°C"],
        ["Изотерм", st.iso.length ? st.iso.slice().sort((a, b) => a - b).map((m) => MONN[m]).join(", ") : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, iso: st.iso, rd: st.rd, tr: st.tr, ct: st.ct, el: st.el, tv: st.tv }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.iso = Array.isArray(s.iso) ? [...new Set(s.iso.filter((v) => v === 0 || v === 6))] : [];
      const LO = (v) => Math.round(num(v, -180, 180, 0)), LA = (v) => Math.round(num(v, -80, 80, 0)), TT = (v) => num(v, -90, 60, 0);
      st.rd = arrN(s.rd, 30, (r) => r.length >= 5 ? [LO(r[0]), LA(r[1]), oneOf(r[2], [0, 6], 0), TT(r[3]), Math.round(num(r[4], -50, 40, 0))] : null);
      st.tr = arrN(s.tr, 20, (r) => r.length >= 3 ? [LO(r[0]), num(r[1], -20, 20, 0), num(r[2], -20, 20, 0)] : null);
      st.ct = arrN(s.ct, 20, (r) => r.length >= 3 ? [LA(r[0]), num(r[1], 0, 80, 0), num(r[2], 0, 80, 0)] : null);
      st.el = arrN(s.el, 20, (r) => r.length >= 4 ? [LO(r[0]), LA(r[1]), num(r[2], 0, 6000, 0), num(r[3], 0, 9000, 0)] : null);
      const tv = Array.isArray(s.tv) ? s.tv : []; st.tv = [oneOf(tv[0], [0, 1, 2], 0), LO(tv[1]), LA(tv[2])];
      rot = (-90 - lo()) * D2R; refresh(true); chart();
    },
  };
};

GK.engine("gatm", M);
})();
