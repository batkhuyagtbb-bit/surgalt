/* surgalt.mn — лабораторийн хөдөлгүүр «gstr»: геологи — Дэлхийн дотоод бүтэц, давхарга зүй, палеонтологи, геологийн цаг, деформац, карст (SGGeoKit дээр).
   inner  — PREM загварт P, S цацрагийг бөмбөрцөг давхарга бүрт Снеллийн хуулиар (r·sin i / v = const) мөрдөж, сүүдрийн бүс (P ≈ 99°–141°, S ≥ 102°)-ийг
            гаргана; станцын сүлжээний (сургалтын) ажиглалттай харьцуулж цөмийн гүнийг урвуу бодлогоор олно; хүрд сейсмограф (S − P), гүнээр ρ, P, T, g, масс.
   layer  — налуу давхаргат гарш (3D блок, дайк): геологийн луужин, клинометрээр харагдах уналт хэмжиж суналт, уналтыг олох; рулеткаар гаршийн өргөнөөс
            зузаан тооцох; Стеногийн хуулиар (давхарлалт, огтлолцол) давхарга, дайк, хазайлтын дарааллыг тогтоох.
   fossil — далайн хурдас ба Говийн цэрдийн гарш: малтлагаар олдвор цуглуулж, насны мужийн давхцлаар давхаргын нас тогтоох; чулуужих нөхцөлийн туршилт.
   time   — геологийн цагийн 3D шкал (эон, эрин, галав, их мөхөл); масс-спектрометрээр изотопын харьцаа хэмжиж хагас задралаар нас бодох; задралын симуляц.
   fold   — хүчдэлийн төрөл (шахалт, суналт, шилжилт) × чулуулгийн төлөв → хагарал, атираа (G.block); үл мэдэгдэх блокийг маркер давхаргаар хэмжиж ангилах.
   karst  — CaCO₃ + H₂O + CO₂ ⇌ Ca²⁺ + 2HCO₃⁻: тэнцвэрийн хатуулаг (Пламмер–Бузенберг), уусалтын хурд, титрлэлт; агуйн сталактит, сталагмитын өсөлт (Дрейбродт).
   Энэ хөдөлгүүрт SGGeoData (D) хэрэглэхгүй. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, lerp, nf, nfi, pack, seed0, tx } = KIT, { rx, hash } = BIZ, { dest } = GK;

/* ---------- нийтлэг ---------- */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, UPV = new T.Vector3(0, 1, 0);
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const cnv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const w360 = (a) => ((a % 360) + 360) % 360;
const adiff = (a, b) => { const d = Math.abs(w360(a) - w360(b)); return Math.min(d, 360 - d); };
const fin = (v) => typeof v === "number" && Number.isFinite(v);
const mmss = (s) => { if (!fin(s)) return "—"; const r = Math.round(Math.abs(s)); return `${s < 0 ? "−" : ""}${Math.floor(r / 60)} мин ${String(r % 60).padStart(2, "0")} с`; };
const arrIn = (v, n, f) => (Array.isArray(v) ? v.slice(-n).filter(Array.isArray).map(f) : []);
const _m4 = new T.Matrix4();

/* ======================= inner — сейсмийн цацраг, сүүдрийн бүс, цөмийн гүн ======================= */
const RE = 6371, RCE = 3480, RIE = 1221.5, GRAV = 6.674e-11, KMD = 111.195;
const cube = (x) => x * x * x, LMR = (x) => 7.9565 - 6.4761 * x + 5.5283 * x * x - 3.0807 * cube(x);
// PREM (Dziewonski & Anderson 1981, изотроп), x = r/6371: [доод радиус км, (x) → [Vp, Vs (км/с), ρ (г/см³)]]
const PREM = [[6356, () => [5.8, 3.2, 2.6]], [6346.6, () => [6.8, 3.9, 2.9]], [6151, (x) => [4.1875 + 3.9382 * x, 2.1519 + 2.3481 * x, 2.691 + 0.6924 * x]],
  [5971, (x) => [20.3926 - 12.2569 * x, 8.9496 - 4.4597 * x, 7.1089 - 3.8045 * x]], [5771, (x) => [39.7027 - 32.6166 * x, 22.3512 - 18.5856 * x, 11.2494 - 8.0298 * x]],
  [5701, (x) => [19.0957 - 9.8672 * x, 9.9839 - 4.9324 * x, 5.3197 - 1.4836 * x]],
  [5600, (x) => [29.2766 - 23.6027 * x + 5.5242 * x * x - 2.5514 * cube(x), 22.3459 - 17.2473 * x - 2.0834 * x * x + 0.9783 * cube(x), LMR(x)]],
  [3630, (x) => [24.952 - 40.4673 * x + 51.4832 * x * x - 26.6419 * cube(x), 11.1671 - 13.7818 * x + 17.4575 * x * x - 9.2777 * cube(x), LMR(x)]]];
const DPP = (x) => [15.3891 - 5.3181 * x + 5.5242 * x * x - 2.5514 * cube(x), 6.9254 + 1.4672 * x - 2.0834 * x * x + 0.9783 * cube(x), LMR(x)];
const OCR = (x) => [11.0487 - 4.0362 * x + 4.8023 * x * x - 13.5732 * cube(x), 0, 12.5815 - 1.2638 * x - 3.6426 * x * x - 5.5281 * cube(x)];
const ICR = (x) => [11.2622 - 6.364 * x * x, 3.6678 - 4.4475 * x * x, 13.0885 - 8.8381 * x * x];
const ZN = ["Царцдас", "Дээд манти", "Доод манти", "Гадаад цөм", "Дотоод цөм"];
const PHN = { 1: "P", 2: "PKP", 3: "PKIKP", 4: "PKiKP", 11: "S", 12: "SKS", 13: "S (шингэнд шингэв)", 14: "SKiKS" };
const PHC = { 1: "#2563eb", 2: "#7c3aed", 3: "#db2777", 4: "#a855f7", 11: "#dc2626", 12: "#ea580c", 13: "#7f1d1d", 14: "#f97316" };
// M = {rc — цөмийн радиус, ri — дотоод цөм (0 = байхгүй), liq — гадаад цөм шингэн}; цөмийн хурд, нягтыг r·3480/rc-ээр масштаблана
function earthAt(M, r) {
  if (r >= M.rc) {
    if (r < M.rc + 150) { const v = DPP((RCE + (r - M.rc)) / RE); return [v[0], v[1], v[2], 2]; }
    for (let k = 0; k < PREM.length; k++) if (r >= PREM[k][0] || k === PREM.length - 1) { const v = PREM[k][1](r / RE); return [v[0], v[1], v[2], k < 2 ? 0 : k < 6 ? 1 : 2]; }
  }
  const x = r * (RCE / M.rc) / RE;
  if (M.ri > 0 && r < M.ri) { const v = ICR(x); return [v[0], v[1], v[2], 4]; }
  const v = OCR(x); return [v[0], M.liq ? 0 : 0.55 * v[0], v[2], 3];
}
// бөмбөрцөг давхаргууд (≤ 30 км, хурд нь дундаж радиусынх); зааг бүр (эх үүсвэрийн радиус ч) давхаргын хил
function shells(M, rs) {
  const B = [RE, 6356, 6346.6, 6151, 5971, 5771, 5701, 5600, M.rc + 150, M.rc, M.ri, rs, 0].filter((r) => r >= 0 && r <= RE).sort((a, b) => b - a), S = [];
  for (let k = 0; k < B.length - 1; k++) { const a = B[k], b = B[k + 1]; if (a - b < 0.5) continue; const n = Math.max(1, Math.ceil((a - b) / 30));
    for (let q = 0; q < n; q++) { const r1 = a - (a - b) * q / n, r2 = a - (a - b) * (q + 1) / n, e = earthAt(M, (r1 + r2) / 2); S.push({ r1, r2, vp: e[0], vs: e[1], z: e[3] }); } }
  return S;
}
// цацраг: p — цацрагийн параметр (с/рад), w = 1 — S; давхарга бүрт шулуун: Δφ = arccos(b/r₁) − arccos(b/r₂), b = p·v (Снелл)
function ray(S, is, p, w, keep) {
  const pts = keep ? [[S[is].r1, 0]] : null; let ph = 0, t = 0, z = 0, refl = 0;
  for (let k = is; k < S.length; k++) {
    const s = S[k], v = w ? s.vs : s.vp;
    if (v <= 0.01) return { stop: 1, pts, D: ph * R2D, T: t, z: 3, ph: 13 };
    const b = p * v; if (b >= s.r1) { if (s.z === 4 && z === 3) refl = 1; break; }
    z = Math.max(z, s.z); const c1 = Math.sqrt(s.r1 * s.r1 - b * b);
    if (b >= s.r2) { ph += Math.acos(b / s.r1); t += c1 / v; if (keep) pts.push([b, ph]); break; }
    const c2 = Math.sqrt(s.r2 * s.r2 - b * b); ph += Math.acos(b / s.r1) - Math.acos(b / s.r2); t += (c1 - c2) / v; if (keep) pts.push([s.r2, ph]);
  }
  if (keep) for (let i = pts.length - 2; i >= 0; i--) pts.push([pts[i][0], 2 * ph - pts[i][1]]);
  let D = 2 * ph, tt = 2 * t;
  for (let q = 0; q < is; q++) { const s = S[q], v = w ? s.vs : s.vp, b = p * v; D += Math.acos(Math.min(1, b / s.r1)) - Math.acos(Math.min(1, b / s.r2));
    tt += (Math.sqrt(Math.max(0, s.r1 * s.r1 - b * b)) - Math.sqrt(Math.max(0, s.r2 * s.r2 - b * b))) / v; }
  return { stop: 0, pts, D: D * R2D, T: tt, z, ph: w * 10 + (refl ? 4 : z <= 2 ? 1 : z === 3 ? 2 : 3) };
}
const fold180 = (D) => { D %= 360; return D > 180 ? 360 - D : D; };
function fan(M, h, n, ang) {
  const rs = RE - h, S = shells(M, rs), is = Math.max(0, S.findIndex((s) => s.r1 <= rs + 1e-6)), out = [[], []], show = [[], []];
  for (const w of [0, 1]) { const v0 = w ? S[is].vs : S[is].vp, pm = rs / v0;
    for (let q = 0; q < n; q++) out[w].push(ray(S, is, pm * (q + 0.5) / n, w, false));
    if (ang) for (const a of ang) show[w].push(ray(S, is, rs * Math.sin(a * D2R) / v0, w, true)); }
  return { S, is, rs, out, show };
}
// ирэлтийн хүснэгт 0.5°-ийн алхамтай: хөрш цацрагуудын хооронд шугаман интерполяц, хамгийн эрт ирэлт
function arrivals(F, w, only) {
  const R = F.out[w], t = new Float64Array(361).fill(NaN), ph = new Int8Array(361);
  for (let q = 1; q < R.length; q++) { const a = R[q - 1], b = R[q]; if (a.stop || b.stop || a.ph !== b.ph || (only && !only.includes(a.ph))) continue;
    const da = fold180(a.D), db = fold180(b.D); if (Math.abs(da - db) > 25) continue; const lo = Math.min(da, db), hi = Math.max(da, db);
    for (let k = Math.ceil(lo * 2); k <= Math.floor(hi * 2); k++) { const f = hi > lo ? (k / 2 - da) / (db - da) : 0, tt = a.T + (b.T - a.T) * f; if (!(tt >= t[k])) { t[k] = tt; ph[k] = a.ph; } } }
  return { t, ph };
}
function zonesOf(AP, APs, AS) {
  const first = (A, from, want) => { for (let k = Math.round(from * 2); k <= 358; k++) if (fin(A.t[k]) === want) return k / 2; return NaN; };
  const s1 = first(APs, 20, false), s2 = fin(s1) ? first(APs, s1, true) : NaN, sS = first(AS, 20, false), sS2 = fin(sS) ? first(AS, sS, true) : NaN;
  let pk = NaN; for (let k = 0; k <= 358; k++) if (AP.ph[k] === 3) { pk = k / 2; break; }
  return { s1, s2, sS, sS2, pk };
}
// геотерм — ойролцоо (литосфер 1 300 °C, шилжилтийн бүс ≈ 1 600 °C, цөм–мантийн заагийн дулааны үсрэлт, төв ≈ 5 400 °C)
function tempAt(M, d) {
  const dc = RE - M.rc, di = M.ri ? RE - M.ri : RE, m1 = Math.max(700, dc - 200);
  const K0 = d <= dc ? [[0, 15], [35, 500], [100, 1300], [410, 1550], [660, 1650], [m1, 2450], [dc, 2650]] : [[dc, 3800], [di, M.ri ? 5300 : 5350], [RE, 5450]];
  for (let k = 1; k < K0.length; k++) if (d <= K0[k][0]) { const [a, ta] = K0[k - 1], [b, tb] = K0[k]; return ta + (tb - ta) * (b > a ? (d - a) / (b - a) : 1); }
  return K0[K0.length - 1][1];
}
// масс, инерцийн момент, гидростатик даралт (dP/dr = −ρg), g = Gm/r²
function profileOf(M) {
  const n = 640, dr = RE / n, rho = new Float64Array(n), m = new Float64Array(n + 1), pr = new Float64Array(n + 1); let I = 0;
  for (let k = 0; k < n; k++) { const rm = (k + 0.5) * dr * 1000, d = earthAt(M, (k + 0.5) * dr)[2] * 1000; rho[k] = d; m[k + 1] = m[k] + 4 * Math.PI * rm * rm * d * dr * 1000;
    I += 8 / 3 * Math.PI * d * rm ** 4 * dr * 1000; }
  for (let k = n - 1; k >= 0; k--) { const rm = (k + 0.5) * dr * 1000; pr[k] = pr[k + 1] + rho[k] * GRAV * (m[k] + m[k + 1]) / 2 / (rm * rm) * dr * 1000; }
  const at = (d) => { const r = clamp(RE - d, 0, RE), x = r / dr, k = Math.min(n - 1, Math.floor(x)), f = x - k, e = earthAt(M, Math.max(r, 0.5)), mm = m[k] + (m[k + 1] - m[k]) * f;
    return { rho: e[2], vp: e[0], vs: e[1], z: e[3], p: (pr[k] + (pr[k + 1] - pr[k]) * f) / 1e9, g: r > 1 ? GRAV * mm / (r * 1000) ** 2 : 0, t: tempAt(M, RE - r) }; };
  return { mass: m[n], moi: I / (m[n] * (RE * 1000) ** 2), at };
}
const star = (c, x, y, r, col) => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); }
  c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = r * 0.18; c.strokeStyle = "#ffffff"; c.stroke(); };

const M = {};
M.inner = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = G.low, root = K.root, NF = 900, NR = LOW ? 15 : 23, DW = LOW ? 640 : 1024, SW = LOW ? 768 : 1024, SH = SW / 2;
  const ANG = Array.from({ length: NR }, (_, k) => 2 + 86 * k / (NR - 1));
  const EPI = [["Болнай (1905)", 49.3, 96.2], ["Говь-Алтай (1957)", 45.2, 99.2], ["Могод (1967)", 48.1, 102.9]];
  const st = { seed: seed0(), recs: [], sta: [], dep: [] };
  let E = null, obs = [], Z0 = null, M0 = null, F = null, AP = null, APs = null, AS = null, Z = null, PF = null, fit = { rms: NaN, mis: 0, n: 0 }, sel = null, sv = null, pv = null;
  const mdl = () => { const rc = RE - P.cd; return { rc, ri: P.inner ? RIE * rc / RCE : 0, liq: !!P.liq }; };
  const zs = (a, b) => (fin(a) ? `${nf(a, 1)}°–${fin(b) ? nf(b, 1) + "°" : "180°"}` : "үгүй");
  const sTxt = () => (Z && fin(Z.sS) ? (fin(Z.sS2) ? `${nf(Z.sS, 1)}°–${nf(Z.sS2, 1)}°` : `≥ ${nf(Z.sS, 1)}°`) : "үгүй");

  /* ---- тайз: зүсэлтийн диск, бөмбөрцөг, хүрд сейсмограф ---- */
  const dcv = cnv(DW, DW), dctx = dcv.getContext("2d"), dtex = ctex(dcv), DC = [0.5, 3.05, -0.9], DR = 2.55;
  const disc = new T.Mesh(new T.CircleGeometry(DR, 96), new T.MeshBasicMaterial({ map: dtex, toneMapped: false })); disc.position.set(...DC); disc.userData.zoom = dcv; root.add(disc);
  X.tag(disc, "Дэлхийн зүсэлт: P цацраг баруун талд, S — зүүн талд (дарж томоор харах)");
  const back = new T.Mesh(new T.CircleGeometry(DR, 64), X.mat("#1e293b", { r: 0.8 })); back.rotation.y = Math.PI; back.position.set(DC[0], DC[1], DC[2] - 0.01); root.add(back);
  const ring = K.sculpt("gstr-dring", (s) => s.tor(DR + 0.04, 0.07, 0, 0, 0, "#475569", { m: 1, seg: 96 })); ring.position.set(...DC); root.add(ring);
  const dst = K.sculpt("gstr-dstand", (s) => s.rbox(2.2, 0.16, 1.1, 0.05, 0, 0, 0, "#334155").cyl(0.08, 0.08, 0.42, 0, 0.16, 0, "#94a3b8", { m: 1 })); dst.position.set(DC[0], 0, DC[2]); root.add(dst);
  const gcv = cnv(360, 180), gcx = gcv.getContext("2d"), gim = gcx.createImageData(360, 180);
  const zcol = (D) => { const { s1, s2, sS, pk } = Z;
    if (!(D >= s1)) return !(D >= sS) ? [34, 150, 74] : [132, 190, 40];
    if (!(D >= s2)) return D >= pk ? [88, 98, 118] : [24, 28, 40];
    return [37, 99, 235]; };
  const paint = (c, W, H) => { if (!Z || !E) return; const la0 = E.lat * D2R, lo0 = E.lon * D2R, s0 = Math.sin(la0), c0 = Math.cos(la0), d = gim.data;
    for (let j = 0; j < 180; j++) { const la = (89.5 - j) * D2R, sl = Math.sin(la), cl = Math.cos(la);
      for (let i = 0; i < 360; i++) { const D = Math.acos(clamp(s0 * sl + c0 * cl * Math.cos((-179.5 + i) * D2R - lo0), -1, 1)) * R2D, q = (j * 360 + i) * 4, cc = zcol(D), sh = 0.84 + 0.16 * cl;
        d[q] = cc[0] * sh; d[q + 1] = cc[1] * sh; d[q + 2] = cc[2] * sh; d[q + 3] = 255; } }
    gcx.putImageData(gim, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(gcv, 0, 0, W, H); };
  const globe = G.globe({ r: 1.45, at: [-5.4, 1.85, 0.1], tilt: 0, paint,
    tag: "Бөмбөрцөг: ногоон — P ба S ирнэ, хар — P-ийн сүүдэр, саарал — зөвхөн сул PKIKP, цэнхэр — PKP" });
  globe.g.rotation.x = 0.32; const mE = globe.marker(0, 0, "#ef4444", 0.075), mS = globe.marker(0, 0, "#facc15", 0.065), gArc = globe.arc([0, 0], [10, 0], "#facc15", 0.03);
  const gst = K.sculpt("gstr-gstand", (s) => s.cyl(0.75, 0.85, 0.12, 0, 0, 0, "#334155").cyl(0.06, 0.06, 0.32, 0, 0.12, 0, "#94a3b8", { m: 1 })); gst.position.set(-5.4, 0, 0.1); root.add(gst);
  const scv = cnv(SW, SH), sctx = scv.getContext("2d"), stex = ctex(scv), sg = new T.Group(); sg.position.set(5.5, 0, 0.4); root.add(sg);
  sg.add(K.sculpt("gstr-seis", (s) => s.rbox(3.1, 0.2, 1.8, 0.06, 0, 0, 0, "#334155").box(0.14, 0.82, 0.34, -1.36, 0.2, 0.35, "#94a3b8", { m: 1 })
    .box(0.14, 0.82, 0.34, 1.36, 0.2, 0.35, "#94a3b8", { m: 1 }).cyl(0.035, 0.035, 2.86, 1.43, 0.95, 0.35, "#cbd5e1", { m: 1, rz: Math.PI / 2 })
    .cyl(0.43, 0.43, 0.04, 1.24, 0.95, 0.35, "#475569", { rz: Math.PI / 2, seg: 32 }).cyl(0.43, 0.43, 0.04, -1.2, 0.95, 0.35, "#475569", { rz: Math.PI / 2, seg: 32 })
    .box(0.16, 2.1, 0.16, 0, 0.2, -0.7, "#64748b", { m: 1 }).box(0.16, 0.12, 0.7, 0, 2.2, -0.42, "#64748b", { m: 1 }).rod([0, 2.2, -0.2], [0, 1.52, -0.2], 0.01, "#cbd5e1")
    .sph(0.19, 0, 1.36, -0.2, "#1f2937", { m: 1 }).rod([0, 1.38, -0.2], [0, 1.37, 0.33], 0.012, "#e2e8f0").cone(0.02, 0.05, 0, 1.33, 0.33, "#ef4444")));
  const drum = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 2.4, 64, 1, true).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ map: stex, toneMapped: false }));
  drum.position.set(0, 0.95, 0.35); drum.userData.zoom = scv; sg.add(drum); X.tag(drum, "Хүрд сейсмограф — дарж сейсмограммыг томоор харах");
  const lD = K.label("Дэлхийн зүсэлт", [DC[0], DC[1] + DR + 0.35, DC[2]], { wide: true }), lG = K.label("Сүүдрийн бүсийн зураг", [-5.4, 3.6, 0.1], { wide: true });
  const lS = K.label("Сейсмограф", [5.5, 2.75, 0.4], { wide: true }); void lD; void lG; void lS;
  const ov = SM ? null : X.overlay({ title: "Цацрагийн өнгө", w: 300, h: 44 });
  if (ov) { const c = ov.ctx, it = [["P", PHC[1]], ["PKP", PHC[2]], ["PKIKP", PHC[3]], ["S", PHC[11]], ["SKS", PHC[12]], ["сүүдэр", "#e11d48"]], bw = (ov.W - 16) / it.length;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H); c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "middle";
    it.forEach(([t, col], q) => { const x = 8 + q * bw; c.fillStyle = col; c.fillRect(x + 3, 6, bw - 6, 11); c.fillStyle = "#e2e8f0"; c.fillText(t, x + bw / 2, 30); }); }

  /* ---- тооцоо ---- */
  function observe() {
    const R = rx(hash(st.seed, "obs")), e = EPI[R.int(0, EPI.length - 1)]; E = { name: e[0], lat: e[1], lon: e[2], h: 10 + 5 * R.int(0, 4) };
    const F0 = fan({ rc: RCE, ri: RIE, liq: true }, E.h, NF), a = arrivals(F0, 0), as = arrivals(F0, 0, [1, 2]), s = arrivals(F0, 1); Z0 = zonesOf(a, as, s);
    const ds = new Set([R.int(103, 112), R.int(118, 138), R.int(150, 172)]); while (ds.size < 14) ds.add(R.int(8, 178));
    obs = [...ds].sort((x, y) => x - y).map((d) => { const k = d * 2; return { d, tp: fin(a.t[k]) ? a.t[k] + R.g() * 1.2 : NaN, strong: fin(as.t[k]), ts: fin(s.t[k]) ? s.t[k] + R.g() * 2 : NaN }; });
    mE.position.copy(globe.ll(E.lat, E.lon, 1.02));
  }
  function build() {
    M0 = mdl(); F = fan(M0, E.h, NF, ANG); AP = arrivals(F, 0); APs = arrivals(F, 0, [1, 2]); AS = arrivals(F, 1); Z = zonesOf(AP, APs, AS); PF = profileOf(M0);
    let s = 0, n = 0, mis = 0;
    for (const o of obs) { const k = o.d * 2, tp = AP.t[k];
      if (fin(APs.t[k]) !== o.strong || fin(AS.t[k]) !== fin(o.ts)) mis++;
      if (fin(tp) && fin(o.tp)) { s += (tp - o.tp) ** 2; n++; } }
    fit = { rms: n ? Math.sqrt(s / n) : NaN, mis, n };
    selRay(); stationCalc(); pv = PF.at(P.dep); globe.repaint(); drawDisc(); drawDrum(); stationGlobe(); chart();
  }
  function selRay() { const w = P.wave === "s" ? 1 : 0, v0 = w ? F.S[F.is].vs : F.S[F.is].vp; sel = ray(F.S, F.is, F.rs * Math.sin(P.i0 * D2R) / v0, w, true); sel.w = w; }
  function stationCalc() { const d = P.sta, k = d * 2; sv = { d, tp: AP.t[k], ts: AS.t[k], ph: AP.ph[k], strong: fin(APs.t[k]), km: d * KMD }; }
  function stationGlobe() { const q = dest([E.lon, E.lat], 70, P.sta * KMD); mS.position.copy(globe.ll(q[1], q[0], 1.02)); gArc.set([E.lon, E.lat], q, 0.03); }

  /* ---- зүсэлтийн зураг ---- */
  function drawDisc() {
    const c = dctx, W = DW, cx = W / 2, Rp = W * 0.425, u = W / 1024, xy = (r, f, sd) => [cx + sd * Rp * r / RE * Math.sin(f), cx - Rp * r / RE * Math.cos(f)];
    c.clearRect(0, 0, W, W); c.fillStyle = "#0b1220"; c.beginPath(); c.arc(cx, cx, W / 2, 0, TAU); c.fill();
    const circ = (r, f) => { c.beginPath(); c.arc(cx, cx, Rp * r / RE, 0, TAU); c.fillStyle = f; c.fill(); };
    const grd = (a, b, ca, cb) => { const g = c.createRadialGradient(cx, cx, Rp * a / RE, cx, cx, Rp * b / RE); g.addColorStop(0, ca); g.addColorStop(1, cb); return g; };
    circ(RE, "#6b4f35"); circ(RE - 40, grd(M0.rc, RE - 40, "#9a3412", "#fb923c")); circ(M0.rc, grd(M0.ri, M0.rc, "#fcd34d", "#f59e0b"));
    if (M0.ri) circ(M0.ri, grd(0, M0.ri, "#fffbeb", "#fde047"));
    c.lineWidth = 2 * u; c.strokeStyle = "rgba(255,255,255,.6)"; for (const r of [M0.rc, M0.ri]) if (r) { c.beginPath(); c.arc(cx, cx, Rp * r / RE, 0, TAU); c.stroke(); }
    c.setLineDash([7 * u, 7 * u]); c.strokeStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.arc(cx, cx, Rp * (RE - 660) / RE, 0, TAU); c.stroke(); c.setLineDash([]);
    const rl = (t, r) => tx(c, t, cx, cx + Rp * r / RE, { s: 28 * u, w: 800, c: "#1f2937", a: "center", halo: "rgba(255,255,255,.72)", hw: 7 * u });
    rl("Манти", (RE + M0.rc) / 2); rl(M0.liq ? "Гадаад цөм (шингэн)" : "Гадаад цөм (хатуу — таамаг)", M0.ri ? (M0.rc + M0.ri) / 2 : M0.rc * 0.55); if (M0.ri) rl("Дотоод цөм", 0);
    const path = (pts, sd, col, lw, al) => { if (!pts || pts.length < 2) return; c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = "round"; c.beginPath();
      pts.forEach(([r, f], i) => { const [x, y] = xy(r, f, sd); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); c.globalAlpha = 1; };
    const showP = P.wave !== "s", showS = P.wave !== "p";
    if (showP) for (const R of F.show[0]) path(R.pts, 1, PHC[R.ph], 2.2 * u, 0.85);
    if (showS) for (const R of F.show[1]) { path(R.pts, -1, PHC[R.ph], 2.2 * u, 0.85);
      if (R.stop) { const q = R.pts[R.pts.length - 1], [x, y] = xy(q[0], q[1], -1); c.fillStyle = "#450a0a"; c.beginPath(); c.arc(x, y, 4 * u, 0, TAU); c.fill(); } }
    if (sel) { const sd = sel.w ? -1 : 1; path(sel.pts, sd, "#ffffff", 7.5 * u, 0.9); path(sel.pts, sd, PHC[sel.ph], 3.6 * u, 1); }
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 2 * u;
    for (const sd of [1, -1]) for (let a = 0; a <= 180; a += 10) { const f = a * D2R, [x0, y0] = xy(RE * 1.005, f, sd), [x1, y1] = xy(RE * (a % 30 ? 1.03 : 1.06), f, sd);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); if (a % 30 === 0 && a > 0 && a < 180) { const [x, y] = xy(RE * 1.13, f, sd); tx(c, a + "°", x, y, { s: 25 * u, c: "#e2e8f0", a: "center" }); } }
    const arcAt = (sd, a, b, col, lw) => { if (!fin(a)) return; const bb = fin(b) ? b : 180, R = Rp * 1.035; c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
      if (sd > 0) c.arc(cx, cx, R, -Math.PI / 2 + a * D2R, -Math.PI / 2 + bb * D2R); else c.arc(cx, cx, R, -Math.PI / 2 - bb * D2R, -Math.PI / 2 - a * D2R); c.stroke(); };
    const lab = (sd, a, b, t1, col) => { if (!fin(a)) return; const m = ((a + (fin(b) ? b : 180)) / 2) * D2R, [x, y] = xy(RE * 0.8, m, sd), hl = { a: "center", halo: "rgba(11,18,32,.88)", hw: 6 * u };
      tx(c, t1, x, y - 17 * u, Object.assign({ s: 30 * u, w: 800, c: col }, hl)); tx(c, zs(a, b), x, y + 17 * u, Object.assign({ s: 29 * u, w: 800, c: "#f8fafc" }, hl)); };
    if (showP) { arcAt(1, Z.s1, Z.s2, "#e11d48", 12 * u); if (fin(Z.pk) && Z.pk < (fin(Z.s2) ? Z.s2 : 180)) arcAt(1, Z.pk, Z.s2, "#fda4af", 5 * u); lab(1, Z.s1, Z.s2, "P-ийн сүүдэр", "#fda4af"); }
    if (showS) { arcAt(-1, Z.sS, Z.sS2, "#f97316", 12 * u); lab(-1, Z.sS, Z.sS2, "S-ийн сүүдэр", "#fdba74"); }
    const [ex, ey] = xy(F.rs, 0, 1); star(c, ex, ey, 15 * u, "#ef4444");
    for (const sd of [1, -1]) { const s = sd < 0, good = s ? fin(sv.ts) : sv.strong, weak = !s && !sv.strong && fin(sv.tp), f = sv.d * D2R, [x, y] = xy(RE, f, sd);
      const ox = sd * Math.sin(f), oy = -Math.cos(f), r = 13 * u; c.beginPath(); c.moveTo(x + ox * r * 1.8, y + oy * r * 1.8); c.lineTo(x - oy * r, y + ox * r); c.lineTo(x + oy * r, y - ox * r); c.closePath();
      c.fillStyle = good ? "#22c55e" : weak ? "#a3e635" : "#64748b"; c.fill(); c.lineWidth = 2 * u; c.strokeStyle = "#ffffff"; c.stroke(); }
    dtex.needsUpdate = true;
  }
  /* ---- сейсмограмм (3 мөр × 12 мин) ---- */
  function drawDrum() {
    const c = sctx, W = SW, H = SH, u = W / 1024, top = H * 0.13, rh = (H - top) / 3, span = 720, R = rx(hash(st.seed, P.sta, 77)), arr = [], fd = 0.6 + 0.4 * Math.exp(-sv.d / 70);
    c.fillStyle = "#fbfaf3"; c.fillRect(0, 0, W, H);
    tx(c, `Станц: Δ = ${P.sta}° (${nfi(sv.km)} км) · голомт ${E.name}, гүн ${E.h} км`, 14 * u, top / 2, { s: 22 * u, c: "#0f172a", max: W - 28 * u });
    if (fin(sv.tp)) arr.push({ t: sv.tp, A: (sv.strong ? 0.55 : 0.2) * fd, per: 2.2, tau: 22, n: PHN[sv.ph] || "P", col: "#2563eb", ly: 0 });
    if (fin(sv.ts)) arr.push({ t: sv.ts, A: 0.75 * fd, per: 4.5, tau: 40, n: "S", col: "#dc2626", ly: 0 });
    const tR = sv.km / 3.9; if (tR < span * 3 - 30) arr.push({ t: tR, A: 0.95 * Math.exp(-sv.d / 140), per: 16, tau: 150, n: "R (гадаргын)", col: "#16a34a", ly: 1 });
    for (let row = 0; row < 3; row++) { const y0 = top + rh * (row + 0.5);
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; for (let m = 0; m <= 12; m++) { const x = m / 12 * W; c.beginPath(); c.moveTo(x, y0 - rh / 2); c.lineTo(x, y0 + rh / 2); c.stroke(); }
      tx(c, `${row * 12} мин`, 6 * u, y0 - rh * 0.38, { s: 16 * u, c: "#64748b" }); c.strokeStyle = "#111827"; c.lineWidth = 1.4 * u; c.beginPath();
      for (let x = 0; x <= W; x++) { const t = row * span + x / W * span; let v = (R() - 0.5) * 0.06;
        for (const a of arr) { const dt = t - a.t; if (dt >= 0) v += a.A * Math.sin(TAU * dt / a.per) * Math.exp(-dt / a.tau) * (1 - Math.exp(-dt / 1.5)); }
        const y = y0 - clamp(v, -1, 1) * rh * 0.45; if (x) c.lineTo(x, y); else c.moveTo(x, y); }
      c.stroke();
      for (const a of arr) { if (a.t < row * span || a.t >= (row + 1) * span) continue; const x = (a.t - row * span) / span * W, yy = a.ly ? y0 + rh * 0.36 : y0 - rh * 0.38;
        c.strokeStyle = a.col; c.lineWidth = 2.5 * u; c.beginPath(); c.moveTo(x, y0 - rh * 0.48); c.lineTo(x, y0 - rh * 0.2); c.stroke();
        tx(c, `${a.n} ${mmss(a.t)}`, x + 5 * u, yy, { s: 17 * u, w: 800, c: a.col, halo: "#fbfaf3" }); } }
    if (!arr.length) tx(c, "Энэ зайд биет долгион ирэхгүй", W / 2, top + rh * 1.5, { s: 26 * u, c: "#64748b", a: "center" });
    stex.needsUpdate = true;
  }
  /* ---- график ---- */
  function chart() {
    if (P.graph === "hod") {
      X.chartCfg({ x: "Голомтын зай Δ, °", y: "Ирэх хугацаа, мин", type: "scatter", xr: [0, 180], yr: null, lines: [], series: [{ n: "P (загвар)", c: "#2563eb" }, { n: "S (загвар)", c: "#dc2626" },
        { n: "P (ажиглалт)", c: "#0f172a" }, { n: "S (ажиглалт)", c: "#a16207" }] });
      const cur = (A) => { const o = []; for (let k = 0; k <= 358; k += 5) if (fin(A.t[k])) o.push([k / 2, +(A.t[k] / 60).toFixed(3)]); return o; };
      X.plotSet(0, cur(AP)); X.plotSet(1, cur(AS)); X.plotSet(2, obs.filter((o) => fin(o.tp)).map((o) => [o.d, +(o.tp / 60).toFixed(3)]));
      X.plotSet(3, obs.filter((o) => fin(o.ts)).map((o) => [o.d, +(o.ts / 60).toFixed(3)]));
      return;
    }
    const DEF = { vel: ["Хурд, км/с", [["Vp", "#2563eb", (e) => e.vp], ["Vs", "#dc2626", (e) => e.vs]]], rho: ["Нягт, г/см³", [["ρ", "#7c3aed", (e) => e.rho]]],
      pres: ["Даралт, ГПа", [["P", "#0891b2", (e) => e.p]]], temp: ["Температур, °C (ойролцоо)", [["T", "#ea580c", (e) => e.t]]] }[P.pq] || null;
    if (!DEF) return;
    X.chartCfg({ x: "Гүн, км", y: DEF[0], type: "line", xr: [0, RE], yr: null, lines: [{ x: P.dep, n: "датчик", c: "#0f172a" }], series: DEF[1].map(([n, c]) => ({ n, c })) });
    DEF[1].forEach(([, , f], i) => { const o = []; for (let d = 0; d <= RE; d += 50) o.push([d, +f(PF.at(Math.min(d, RE - 1))).toFixed(3)]); X.plotSet(i, o); });
  }
  function score() {
    const R = st.recs, best = R.filter((r) => r[1] && r[2]).sort((a, b) => a[3] - b[3])[0];
    const c1 = !!best && Math.abs(best[0] - 2891) <= 120 && best[3] <= 3 && best[4] <= 1, c2 = new Set(R.map((r) => r[0])).size >= 3;
    const c3 = R.some((r) => r[1]) && R.some((r) => !r[1]), c4 = R.some((r) => r[2]) && R.some((r) => !r[2]);
    const c5 = new Set(st.sta.map((s) => s[0])).size >= 3 && st.sta.some((s) => s[1]), c6 = new Set(st.dep).size >= 3 && st.dep.some((d) => d > 2891);
    const sc = (c1 ? 30 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0), ref = profileOf({ rc: RCE, ri: RIE, liq: true });
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Ажиглалтад тохирох цөмийн гүнийг олсон (30)` +
      (best ? ` — таны хамгийн сайн: ${nfi(best[0])} км, RMS ${nf(best[3], 1)} с; лавлах 2 891 км (PREM), Гутенберг (1914) ≈ 2 900 км` : "") +
      `<br>${ok(c2)} 3-аас олон цөмийн гүнээр загварыг туршиж бүртгэсэн (15)<br>${ok(c3)} Шингэн ба хатуу гадаад цөмийг харьцуулсан (15) — шингэнд μ = 0 тул Vs = 0: S-ийн сүүдэр ` +
      `≈ ${nf(Z0.sS, 0)}°-аас цааш<br>${ok(c4)} Дотоод цөмтэй ба дотоод цөмгүй загварыг харьцуулсан (10) — сүүдрийн бүсэд ирэх сул PKIKP (Леман, 1936)<br>` +
      `${ok(c5)} 3-аас олон зайд сейсмограмм бүртгэж, нэг нь сүүдрийн бүсэд (15)<br>${ok(c6)} 3-аас олон гүнд, үүнд цөмд нягт, даралт, температур бүртгэсэн (15)<br>` +
      `Лавлах (PREM): P-ийн сүүдэр ≈ ${nf(Z0.s1, 0)}°–${nf(Z0.s2, 0)}° (бодит Дэлхийд дифракцтай P ≈ 103° хүртэл, PKP ≈ 142°-аас); төвийн даралт ${nf(ref.at(RE - 1).p, 0)} ГПа (≈ 364), ` +
      `масс ${nf(ref.mass / 1e24, 3)}×10²⁴ кг (ажиглалт 5.972), I/MR² ${nf(ref.moi, 3)} (ажиглалт 0.3307).`);
    X.step(5);
  }
  return {
    title: "Сейсмийн долгион: сүүдрийн бүсээр цөмийг илрүүлэх",
    goal: "Газар хөдлөлтийн <b>P ба S долгионы цацрагийг</b> давхаргат Дэлхийн загварт Снеллийн хуулиар мөрдөж, <b>сүүдрийн бүс</b> (P ≈ 103°–142°, S ≈ 103°-аас цааш) хэрхэн " +
      "үүсэхийг тогтоох; станцын сүлжээний ажиглалттай харьцуулж <b>цөмийн гүнийг урвуу бодлогоор</b> олох; сейсмограммаас P, S-ийн ирэлт, S − P-г унших; гүнээр <b>нягт, даралт, " +
      "температурын профиль</b> ба загварын массыг шалгах.",
    kit: ["Дэлхийн зүсэлтийн загвар (PREM, 1981)", "Цацрагийн мөрдөгч: 30 км-ийн бөмбөрцөг давхарга, Снеллийн хууль", "Бөмбөрцөг — сүүдрийн бүсийн зураг",
      "Хүрд сейсмограф (3 мөр × 12 мин)", "14 станцын ажиглалт (сургалтын өгөгдөл)", "Гүний датчик: ρ, P, T, g"],
    theory: "<b>Снеллийн хууль (бөмбөрцөг):</b> p = r·sin i / v = const — цацрагийн параметр бүх замд хадгалагдана. Тогтмол хурдтай нимгэн давхаргад цацраг шулуун: " +
      "Δφ = arccos(b/r₁) − arccos(b/r₂), b = p·v; хурд гүнээр өсөхөд цацраг дээш нугарч гадаргад эргэн гарна.<br>" +
      "<b>Хурд:</b> V<sub>P</sub> = √((K + 4μ/3)/ρ), V<sub>S</sub> = √(μ/ρ). Шингэнд μ = 0 → V<sub>S</sub> = 0: гадаад цөмд S тархахгүй — <b>S-ийн сүүдэр</b> ≈ 103°-аас цааш. " +
      "Мантийн ёроолд V<sub>P</sub> ≈ 13.7 км/с, гадаад цөмд 8.1 км/с болж унана → P нормаль руу хугарч <b>P-ийн сүүдэр</b> ≈ 103°–142° (Гутенберг, 1914: цөм ≈ 2 900 км гүнд).<br>" +
      "Сүүдрийн бүсэд ирэх сул <b>PKIKP</b> — хатуу дотоод цөмийн нотолгоо (Леман, 1936). Загварт зааг хурц тул сүүдэр ≈ 99°-аас эхэлнэ; бодит Дэлхийд цөмийн гадаргаар " +
      "дифракцлагдсан P 103° хүртэл сулавтар ирнэ.<br><b>Гүний профиль:</b> m(r) = ∫4πr²ρ dr, g = Gm/r², dP/dr = −ρg; M = 5.972×10²⁴ кг, I/MR² = 0.3307 — загварын нягтыг шалгах " +
      "хоёр хязгаарлалт. Температур ойролцоо: литосферийн ул ≈ 1 300 °C, цөм–мантийн зааг ≈ 3 800 °C, төв ≈ 5 400 °C.",
    safety: "Компьютерийн загвар. Станцын ажиглалт нь PREM загвараар тооцоолж санамсаргүй шуугиан нэмсэн <b>сургалтын өгөгдөл</b> — бодит сейсмограмм биш; голомтын нэр, " +
      "координат ойролцоо. Газар хөдлөлтийн үед цонх, тавилгаас хол, ширээн доор толгойгоо хамгаалж нуугд; барилгаас шатаар гар, цахилгаан шат бүү хэрэглэ; давтан чичирхийлэлд бэлэн бай.",
    steps: ["Цөмийн гүнийг өөрчилж, P ба S цацрагийн зам, сүүдрийн бүсийг зүсэлт дээр харна.", "Ажиглалттай зөрүү (RMS) хамгийн бага болох цөмийн гүнийг 3-аас олон утгаар туршиж «Загвар бүртгэх».",
      "Гадаад цөмийг хатуу, дотоод цөмийг унтраасан загваруудыг харьцуулж бүртгэнэ.", "Станцын зайг (Δ) сольж, сейсмограммаас P, S, S − P-г уншиж «Станц бүртгэх» (нэг нь сүүдрийн бүсэд).",
      "Гүний датчикаар 3-аас олон гүнд (цөмд ч) нягт, даралт, температурыг бүртгэнэ.", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "cd", n: "Цөмийн гүн (загвар)", u: "км", min: 1500, max: 4500, step: 10, v: 2200 },
      { k: "liq", n: "Гадаад цөм шингэн", bool: true, v: true },
      { k: "inner", n: "Хатуу дотоод цөмтэй", bool: true, v: true },
      { k: "wave", n: "Долгион", opts: [["both", "P ба S"], ["p", "Зөвхөн P"], ["s", "Зөвхөн S"]], v: "both" },
      { k: "i0", n: "Сонгосон цацрагийн гарах өнцөг (босоогоос)", u: "°", min: 1, max: 89, step: 1, v: 20 },
      { k: "sta", n: "Станцын зай Δ", u: "°", min: 1, max: 179, step: 1, v: 60 },
      { k: "dep", n: "Гүний датчик", u: "км", min: 0, max: 6370, step: 10, v: 1000 },
      { k: "graph", n: "График", opts: [["hod", "Годограф (хугацаа–зай)"], ["prof", "Гүний профиль"]], v: "hod" },
      { k: "pq", n: "Профилийн хэмжигдэхүүн", opts: [["vel", "Хурд Vp, Vs"], ["rho", "Нягт"], ["pres", "Даралт"], ["temp", "Температур"]], v: "vel" },
    ],
    actions: [{ k: "rec", n: "Загвар бүртгэх", icon: "rec", pri: true }, { k: "sta", n: "Станц бүртгэх", icon: "plus" }, { k: "dep", n: "Гүний цэг бүртгэх", icon: "plus" },
      { k: "new", n: "Шинэ газар хөдлөлт", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Голомтын зай Δ, °", y: "Ирэх хугацаа, мин", type: "scatter", xr: [0, 180], series: [{ n: "P (загвар)", c: "#2563eb" }, { n: "S (загвар)", c: "#dc2626" },
      { n: "P (ажиглалт)", c: "#0f172a" }, { n: "S (ажиглалт)", c: "#a16207" }] },
    cols: ["Бүртгэл", "Тохиргоо", "Хэмжилт 1", "Хэмжилт 2", "Хэмжилт 3"],
    view: K.view({ w: 15.6, h: 6.4, target: [0, SM ? 3.1 : 2.85, 0], dir: [0, 0.2, 1] }),
    reset() { st.seed = seed0(); st.recs = []; st.sta = []; st.dep = []; X.clearRows(); X.result(null); X.paramVis("pq", P.graph === "prof"); observe(); build(); },
    onParam(k) {
      if (k === "cd" || k === "liq" || k === "inner") { build(); X.step(0); }
      else if (k === "wave" || k === "i0") { selRay(); drawDisc(); }
      else if (k === "sta") { stationCalc(); drawDisc(); drawDrum(); stationGlobe(); }
      else if (k === "dep") { pv = PF.at(P.dep); if (P.graph === "prof") X.chartCfg({ lines: [{ x: P.dep, n: "датчик", c: "#0f172a" }] }); }
      else if (k === "graph" || k === "pq") { X.paramVis("pq", P.graph === "prof"); chart(); }
    },
    onAction(k) {
      if (k === "rec") { const r = [P.cd, P.liq ? 1 : 0, P.inner ? 1 : 0, fin(fit.rms) ? +fit.rms.toFixed(2) : 99, fit.mis];
        st.recs.push(r); if (st.recs.length > 40) st.recs.shift();
        X.row(["Загвар", `цөм ${nfi(P.cd)} км · ${P.liq ? "шингэн" : "хатуу"} · ${P.inner ? "дотоод цөмтэй" : "дотоод цөмгүй"}`, `P сүүдэр ${zs(Z.s1, Z.s2)}`,
          `RMS ${nf(fit.rms, 1)} с · зөрөх ${fit.mis}`, `S сүүдэр ${sTxt()}`]);
        X.note(`Бүртгэв: цөм ${nfi(P.cd)} км — RMS ${nf(fit.rms, 1)} с`);
        if (new Set(st.recs.map((q) => q[0])).size >= 3) X.step(1); if (st.recs.some((q) => !q[1] || !q[2])) X.step(2); }
      else if (k === "sta") { const inS = sv.d >= Z0.s1 && sv.d < (fin(Z0.s2) ? Z0.s2 : 181); st.sta.push([sv.d, inS ? 1 : 0]); if (st.sta.length > 40) st.sta.shift();
        X.row(["Станц", `Δ = ${sv.d}° (${nfi(sv.km)} км)`, `${PHN[sv.ph] && fin(sv.tp) ? PHN[sv.ph] : "P"} ${mmss(sv.tp)}`, `S ${mmss(sv.ts)}`, `S − P ${mmss(sv.ts - sv.tp)}`]); X.step(3); }
      else if (k === "dep") { st.dep.push(P.dep); if (st.dep.length > 40) st.dep.shift();
        X.row(["Гүн", `${nfi(P.dep)} км — ${ZN[pv.z]}`, `ρ ${nf(pv.rho, 2)} г/см³`, `P ${nf(pv.p, 1)} ГПа · g ${nf(pv.g, 2)} м/с²`, `T ${nf(pv.t, 0)} °C`]);
        if (new Set(st.dep).size >= 3) X.step(4); }
      else if (k === "new") { st.seed = seed0(); observe(); build(); X.note("Шинэ газар хөдлөлт ба станцын ажиглалт"); }
      else if (k === "chk") score();
    },
    tick(dt, t) { if (E) globe.spin.rotation.y = (-E.lon - 90) * D2R + t * 0.12; drum.rotation.x = t * 0.25; },
    read: () => [["P-ийн сүүдрийн бүс", Z ? zs(Z.s1, Z.s2) : "—"], ["S-ийн сүүдэр", sTxt()], ["Ажиглалттай зөрүү (RMS)", nf(fit.rms, 1), "с"],
      ["Ирэлт таарахгүй станц", `${fit.mis} / ${obs.length}`], ["Станц: P / S", sv ? `${mmss(sv.tp)} / ${mmss(sv.ts)}` : "—"], ["S − P", sv ? mmss(sv.ts - sv.tp) : "—"],
      ["Сонгосон цацраг", sel ? (sel.stop ? "S шингэн цөмд шингэв" : `${PHN[sel.ph]} → Δ ${nf(fold180(sel.D), 1)}°, ${mmss(sel.T)}`) : "—"],
      [`Гүн ${nfi(P.dep)} км (${pv ? ZN[pv.z] : "—"})`, pv ? `ρ ${nf(pv.rho, 2)} г/см³ · ${nf(pv.p, 1)} ГПа · ${nf(pv.t, 0)} °C` : "—"],
      ["Загварын масс · I/MR²", PF ? `${nf(PF.mass / 1e24, 3)}×10²⁴ кг · ${nf(PF.moi, 4)}` : "—"], ["Голомт", E ? `${E.name}, ойролцоо · гүн ${E.h} км` : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, recs: st.recs, sta: st.sta, dep: st.dep }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.recs = arrIn(s.recs, 40, (r) => [Math.round(num(r[0], 1500, 4500, 2200)), r[1] ? 1 : 0, r[2] ? 1 : 0, num(r[3], 0, 99, 99), Math.round(num(r[4], 0, 20, 0))]);
      st.sta = arrIn(s.sta, 40, (r) => [Math.round(num(r[0], 1, 179, 60)), r[1] ? 1 : 0]);
      st.dep = (Array.isArray(s.dep) ? s.dep.slice(-40) : []).map((v) => Math.round(num(v, 0, 6370, 0)));
      if (sd !== st.seed || !E) { st.seed = sd; observe(); } build();
    },
    dispose() {},
  };
};

/* ======================= layer — давхаргын суналт, уналт, зузаан; Стеногийн хуулиуд ======================= */
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const at3 = (c, U, a, V, b) => [c[0] + U[0] * a + V[0] * b, c[1] + U[1] * a + V[1] * b, c[2] + U[2] * a + V[2] * b];
// G.block-ийн (cut = true) харагдах нүүрнүүд: [төв, U, V, өргөн, өндөр] — kit-ийн build()-тэй ижил дараалал
function faceList(w, d, H, cut = true) {
  const yc = H * 0.45, sides = [[[-w / 2, H / 2, 0], [0, 0, 1], [0, 1, 0], d, H], [[0, H / 2, -d / 2], [-1, 0, 0], [0, 1, 0], w, H]];
  if (!cut) return [[[0, H, 0], [1, 0, 0], [0, 0, -1], w, d], [[0, H / 2, d / 2], [1, 0, 0], [0, 1, 0], w, H], [[w / 2, H / 2, 0], [0, 0, -1], [0, 1, 0], d, H]].concat(sides);
  return [[[0, H, -d / 4], [1, 0, 0], [0, 0, -1], w, d / 2], [[-w / 4, H, d / 4], [1, 0, 0], [0, 0, -1], w / 2, d / 2], [[w / 4, yc, d / 4], [1, 0, 0], [0, 0, -1], w / 2, d / 2],
    [[0, (yc + H) / 2, d / 4], [0, 0, -1], [0, 1, 0], d / 2, H - yc], [[w / 4, (yc + H) / 2, 0], [1, 0, 0], [0, 1, 0], w / 2, H - yc],
    [[-w / 4, H / 2, d / 2], [1, 0, 0], [0, 1, 0], w / 2, H], [[w / 4, yc / 2, d / 2], [1, 0, 0], [0, 1, 0], w / 2, yc],
    [[w / 2, H / 2, -d / 4], [0, 0, -1], [0, 1, 0], d / 2, H], [[w / 2, yc / 2, d / 4], [0, 0, -1], [0, 1, 0], d / 2, yc]].concat(sides);
}
const clipHP = (poly, f) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a[0], a[1]), fb = f(b[0], b[1]);
  if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };
// хавтгай зурвас (дайк): |n·(p − p0)| ≤ th/2 — блокийн нүүр бүр дээрх огтлолыг гурвалжин болгоно
function slabDecal(n, p0, th, fl) {
  const pos = [];
  for (const [c, U, V, fw, fh] of fl) {
    const nu = dot3(n, U), nv = dot3(n, V), k0 = dot3(n, [c[0] - p0[0], c[1] - p0[1], c[2] - p0[2]]), N = cross3(U, V);
    let poly = [[-fw / 2, -fh / 2], [fw / 2, -fh / 2], [fw / 2, fh / 2], [-fw / 2, fh / 2]];
    poly = clipHP(poly, (a, b) => th / 2 - (k0 + a * nu + b * nv)); poly = clipHP(poly, (a, b) => k0 + a * nu + b * nv + th / 2); if (poly.length < 3) continue;
    const Q = poly.map(([a, b]) => { const p = at3(c, U, a, V, b); return [p[0] + N[0] * 0.006, p[1] + N[1] * 0.006, p[2] + N[2] * 0.006]; });
    for (let i = 1; i < Q.length - 1; i++) pos.push(...Q[0], ...Q[i], ...Q[i + 1]);
  }
  return pos;
}
M.layer = (X, K, B, G) => {
  const P = X.p, SM = K.small, root = K.root, LET = ["А", "Б", "В", "Г", "Д", "Е", "Ж"], NL = 7, BW = 7, BD = 4.2, AT = [-2.4, 0, -0.3], SC = new T.Vector3(5.2, 1.75, 0.5);
  const ROCK = [["Конгломерат", "#8f7f69", "granite"], ["Элсэн чулуу", "#d2a868", "sand"], ["Алевролит", "#a59c8a", "shale"], ["Аргиллит (занар)", "#6b7078", "shale"],
    ["Шохойн чулуу", "#d9d3c3", "lime"], ["Нүүрсний давхарга", "#34302c", "coal"], ["Улаан элсэн чулуу", "#b8653d", "sand"], ["Доломит", "#c7bfa4", "lime"], ["Мергель", "#b7b299", "shale"]];
  const LOPT = LET.map((l, i) => [i, `${l} давхарга`]), SOPT = LOPT.concat([["dike", "Дайк (базальт)"]]), SEQ = [["td", "Тунадас → хазайлт → дайк"], ["dt", "Тунадас → дайк → хазайлт"],
    ["d0", "Дайк → тунадас → хазайлт"]], SV = SOPT.map((o) => o[0]);
  const st = { seed: seed0(), log: [] };
  let Q = null, Bk = null, dk = null, labs = [], dkl = null, tp = null, cr = null;
  const dkMat = K.own("#26262b", { r: 0.75, side: 1 }); dkMat.polygonOffset = true; dkMat.polygonOffsetFactor = -4; dkMat.polygonOffsetUnits = -4;
  const bedN = () => { const tb = Math.tan(Q.dip * D2R), sa = Q.sa * D2R; return new T.Vector3(tb * Math.cos(sa), 1, tb * Math.sin(sa)).normalize(); };
  const strikeV = () => { const a = w360(Q.D - 90) * D2R; return new T.Vector3(Math.sin(a), 0, -Math.cos(a)); };
  // ил гадарга (налуу хавтан) ба луужин
  const ped = K.sculpt("gstr-ped", (s) => s.box(2.4, 1.2, 1.8, 0, 0, 0, "#7b746b").box(1.6, 0.45, 1.3, -0.5, 1.15, 0.1, "#857d72").sph(0.55, 0.75, 1.0, -0.35, "#6f685f", { sy: 0.7 }));
  ped.position.set(SC.x, 0, SC.z); root.add(ped);
  const slab = K.sculpt("gstr-slab", (s) => s.box(3.0, 0.16, 2.2, 0, -0.16, 0, "#c9a26b").box(2.6, 0.012, 0.05, 0, 0, -0.5, "#b38b55").box(2.4, 0.012, 0.05, 0.1, 0, 0.35, "#b38b55"));
  root.add(slab); X.tag(slab, "Давхаргын ил гадарга (уналтын налуу) — луужинг энд тавьж хэмжинэ");
  const CS = 1.5, comp = new T.Group(); comp.scale.setScalar(CS); root.add(comp);
  comp.add(K.sculpt("gstr-comp", (s) => s.rbox(0.92, 0.07, 0.64, 0.03, 0, 0, 0, "#475569", { m: 1 }).cyl(0.27, 0.27, 0.03, 0.04, 0.07, 0, "#e2e8f0", { seg: 32 })
    .box(0.04, 0.16, 0.05, 0.43, 0.07, 0, "#94a3b8", { m: 1 }).box(0.04, 0.12, 0.05, -0.43, 0.07, 0, "#94a3b8", { m: 1 }).cyl(0.035, 0.035, 0.03, 0.04, 0.1, 0.2, "#22c55e")));
  const dcv = cnv(256, 256), dc = dcv.getContext("2d"); dc.fillStyle = "#f8fafc"; dc.beginPath(); dc.arc(128, 128, 126, 0, TAU); dc.fill(); dc.strokeStyle = "#0f172a"; dc.fillStyle = "#0f172a";
  for (let a = 0; a < 360; a += 10) { const r0 = a % 90 ? 108 : 96, f = a * D2R; dc.lineWidth = a % 30 ? 2 : 4; dc.beginPath(); dc.moveTo(128 + r0 * Math.cos(f), 128 - r0 * Math.sin(f));
    dc.lineTo(128 + 124 * Math.cos(f), 128 - 124 * Math.sin(f)); dc.stroke(); }
  dc.font = FNT(30, 800); dc.textAlign = "center"; dc.textBaseline = "middle";
  [["Х", 0], ["З", 90], ["Ө", 180], ["Б", 270]].forEach(([t, a]) => dc.fillText(t, 128 + 72 * Math.cos(a * D2R), 128 - 72 * Math.sin(a * D2R)));
  const dial = new T.Mesh(new T.CircleGeometry(0.25, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: ctex(dcv), toneMapped: false })); dial.position.set(0.04, 0.102, 0); comp.add(dial);
  const needle = K.sculpt("gstr-needle", (s) => s.box(0.2, 0.012, 0.03, 0.1, 0, 0, "#ef4444").box(0.2, 0.012, 0.03, -0.1, 0, 0, "#f8fafc").cyl(0.02, 0.02, 0.02, 0, -0.004, 0, "#0f172a"));
  needle.position.set(0.04, 0.108, 0); comp.add(needle);
  const clin = new T.Mesh(new T.CircleGeometry(0.2, 24, Math.PI, Math.PI), K.own("#f1f5f9", { r: 0.6, side: 1 })); clin.position.set(0.04, 0.1, -0.33); comp.add(clin);
  const pend = K.rod(0.012, "#dc2626"); root.add(pend);
  X.tag(comp, "Геологийн луужин: зүү — азимут, улаан дүүжин — клинометр (харагдах уналт)");
  const lc = K.label("", comp, { cls: "hot" });
  const tapeM = new T.Mesh(K.boxGeo(), X.mat("#facc15", { r: 0.5 })), tcase = K.sculpt("gstr-tcase", (s) => s.rbox(0.26, 0.14, 0.26, 0.04, 0, 0, 0, "#1f2937").cyl(0.06, 0.06, 0.02, 0, 0.14, 0, "#facc15"));
  const lt = K.label("", tapeM, { cls: "hot" });

  function gen() {
    const R = rx(hash(st.seed, "lay")), D = 45 + R.int(0, 48) * 5, dip = R.int(14, 52), cd = Math.cos(dip * D2R), rocks = R.shuffle(ROCK.slice()).slice(0, NL), perm = R.shuffle([0, 1, 2, 3, 4, 5, 6]);
    const t = rocks.map(() => +(2.6 * cd / NL * (0.7 + 0.6 * R())).toFixed(3)), h = t.map((v) => v / cd), cum = [0]; h.forEach((v) => cum.push(cum[cum.length - 1] + v));
    return { D, dip, sa: D - 90, t, h, cum, rocks, let: perm, dk: { az: R.int(-9, 9) * 5, pre: R() < 0.5, x: -1.5 - 1.1 * R() } };
  }
  function build() {
    Q = gen(); const layers = Q.rocks.map((r, k) => ({ h: Q.h[k], color: r[1], name: r[0], pat: r[2] }));
    if (!Bk) { Bk = G.block({ w: BW, d: BD, layers, dip: Q.dip, strike: Q.sa, cut: true, at: AT }); Bk.g.add(tapeM, tcase); } else Bk.set({ layers, dip: Q.dip, strike: Q.sa });
    dike(); letters();
    const sv = strikeV(), nb = bedN(); slab.quaternion.setFromRotationMatrix(_m4.makeBasis(sv, nb, new T.Vector3().crossVectors(sv, nb))); slab.position.copy(SC);
    compass(); tape();
  }
  function dike() {
    const H = Bk.H, a = Q.dk.az * D2R, n0 = new T.Vector3(Math.cos(a), 0, Math.sin(a));
    if (Q.dk.pre) n0.applyQuaternion(new T.Quaternion().setFromUnitVectors(UPV, bedN()));
    const p0 = [Q.dk.x, H / 2, 0], pos = slabDecal([n0.x, n0.y, n0.z], p0, 0.17, faceList(BW, BD, H));
    if (dk) { Bk.g.remove(dk); dk.geometry.dispose(); }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); dk = new T.Mesh(geo, dkMat); Bk.g.add(dk);
    X.tag(dk, "Базальт дайк — давхаргыг огтолсон магмын биет");
    if (!dkl) { dkl = K.text("Дайк", { h: 0.3, color: "#ffffff", bg: "#1f2937", bold: true }); Bk.g.add(dkl); }
    const z = -BD / 4, x = Math.abs(n0.x) > 0.2 ? clamp(p0[0] - (n0.y * (H - p0[1]) + n0.z * (z - p0[2])) / n0.x, -BW / 2 + 0.3, BW / 2 - 0.3) : p0[0];
    dkl.position.set(x, H + 0.3, z);
  }
  function letters() {
    labs.forEach((m) => Bk.g.remove(m)); labs = []; const fl = faceList(BW, BD, Bk.H), pref = [5, 6, 0, 1, 7, 8, 9, 10, 3, 4, 2];
    const lay = (p, N) => Bk.lay(p[0] - N[0] * 0.004, p[1] - N[1] * 0.004, p[2] - N[2] * 0.004);
    // давхарга бүрийн үсгийг харагдах нүүрэн дээр, давхаргын хилээс зайтай цэгт байрлуулна (эхлээд хатуу, дараа нь сул шалгуураар)
    const fits = (k, c, U, V, N, a, b, q) => [[0, 0], [0, q], [0, -q], [q, 0], [-q, 0]].every(([da, db]) => lay(at3(c, U, a + da, V, b + db), N) === k);
    for (let k = 0; k < NL; k++) { let best = null;
      for (const q of [0.17, 0.1]) { for (const fi of pref) { const [c, U, V, fw, fh] = fl[fi], N = cross3(U, V);
        for (let ib = 1; ib < 11 && !best; ib++) for (let ia = 1; ia < 14 && !best; ia++) { const a = (ia / 14 - 0.5) * fw, b = (ib / 11 - 0.5) * fh;
          if (fits(k, c, U, V, N, a, b, q)) best = [at3(c, U, a, V, b), U, V, N, q]; }
        if (best) break; } if (best) break; }
      if (!best) continue; const [p, U, V, N, q] = best, m = K.text(LET[Q.let[k]], { h: q > 0.15 ? 0.34 : 0.22, color: "#0f172a", bg: "#ffffff", bold: true });
      m.quaternion.setFromRotationMatrix(_m4.makeBasis(new T.Vector3(...U), new T.Vector3(...V), new T.Vector3(...N))); m.position.set(p[0] + N[0] * 0.02, p[1] + N[1] * 0.02, p[2] + N[2] * 0.02);
      Bk.g.add(m); labs.push(m); }
  }
  function compass() {
    const nb = bedN(), az = P.az * D2R, h = new T.Vector3(Math.sin(az), 0, -Math.cos(az)), t = new T.Vector3(h.x, -(nb.x * h.x + nb.z * h.z) / nb.y, h.z).normalize();
    comp.quaternion.setFromRotationMatrix(_m4.makeBasis(t, nb, new T.Vector3().crossVectors(t, nb))); comp.position.copy(SC).addScaledVector(nb, 0.005); needle.rotation.y = az;
    const pv = new T.Vector3(0.04, 0.1, -0.345).multiplyScalar(CS).applyQuaternion(comp.quaternion).add(comp.position); K.seg(pend, pv, pv.clone().add(new T.Vector3(0, -0.19 * CS, 0)));
    const ce = Math.cos((P.az - Q.D) * D2R), nz = ((hash(st.seed, P.az, 7) % 1000) / 1000 - 0.5) * 1.2, al = Math.max(0, Math.atan(Math.tan(Q.dip * D2R) * Math.abs(ce)) * R2D + nz);
    cr = { al, dn: ce > 0.02 ? 1 : ce < -0.02 ? -1 : 0 }; lc.set(`${nf(P.az, 0)}° · клинометр ${nf(al, 0)}°`);
  }
  function tape() {
    const k = Q.let.indexOf(+P.tl), H = Bk.H, tb = Math.tan(Q.dip * D2R), sa = Q.sa * D2R, eu = [Math.cos(sa), Math.sin(sa)], az = P.az * D2R, e = [Math.sin(az), -Math.cos(az)];
    const ce = e[0] * eu[0] + e[1] * eu[1], sv = [-eu[1], eu[0]]; tp = { k, L: NaN, why: "" };
    if (k < 0) tp.why = "давхарга сонгоогүй"; else if (k === NL - 1) tp.why = "дээд давхаргын дээд зааг элэгдсэн — хэмжих боломжгүй";
    else if (Math.abs(ce) < 0.08) tp.why = "рулетка суналтын дагуу — давхаргыг огтлохгүй";
    else { const u0 = (Q.cum[k] - H) / tb, u1 = (Q.cum[k + 1] - H) / tb, uc = (u0 + u1) / 2, q0 = [0, -BD / 4], uq = q0[0] * eu[0] + q0[1] * eu[1];
      const t0 = (u0 - uc) / ce, t1 = (u1 - uc) / ce, inTop = (x, z) => Math.abs(x) <= BW / 2 - 0.05 && Math.abs(z) <= BD / 2 - 0.05 && !(x > 0 && z > 0);
      for (const s of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, 3.0, -3.0]) {
        const q = [q0[0] + (uc - uq) * eu[0] + s * sv[0], q0[1] + (uc - uq) * eu[1] + s * sv[1]], a = [q[0] + e[0] * t0, q[1] + e[1] * t0], b = [q[0] + e[0] * t1, q[1] + e[1] * t1];
        let good = true; for (let i = 0; i <= 8 && good; i++) good = inTop(lerp(a[0], b[0], i / 8), lerp(a[1], b[1], i / 8));
        if (good) { tp.L = Math.abs(t1 - t0) * 10; tp.a = a; tp.b = b; break; } }
      if (!fin(tp.L)) tp.why = "зурвас блокийн дээд гадаргаас гарч байна — чиглэлээ сольж үзнэ үү"; }
    const v = fin(tp.L); tapeM.visible = tcase.visible = v; lt.show(v);
    if (v) { const len = tp.L / 10; tapeM.scale.set(len, 0.012, 0.07); tapeM.rotation.y = (90 - P.az) * D2R; tapeM.position.set((tp.a[0] + tp.b[0]) / 2, H + 0.004, (tp.a[1] + tp.b[1]) / 2);
      tcase.position.set(tp.a[0], H, tp.a[1]); lt.set(`${LET[+P.tl]}: ${nf(tp.L, 1)} м`); }
  }
  function score() {
    const sT = w360(Q.D - 90), eS = adiff(P.uStr, sT), eS2 = adiff(P.uStr, sT + 180), eD = Math.abs(P.uDip - Q.dip), k = Q.let.indexOf(+P.tl), tT = k >= 0 ? Q.t[k] * 10 : NaN;
    const c1 = eS <= 6 ? 25 : eS2 <= 6 ? 12 : 0, c2 = eD <= 3, c3 = k >= 0 && k < NL - 1 && Math.abs(P.uThk - tT) <= 0.1 * tT, c4 = st.log.length >= 4 && st.log.some((r) => r[1] < 2);
    const oOk = P.old === Q.let[0], yOk = P.young === "dike", qOk = P.seq === (Q.dk.pre ? "dt" : "td"), c5 = (oOk ? 7 : 0) + (yOk ? 7 : 0) + (qOk ? 6 : 0);
    const sc = c1 + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 10 : 0) + c5;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1 === 25)} Суналт (баруун гарын дүрэм) ±6° (25) — таны ${nf(P.uStr, 0)}°, жинхэнэ ${nf(sT, 0)}°` + (c1 === 12 ? " (эсрэг чиглэл — 12 оноо)" : "") +
      `<br>${ok(c2)} Уналт ±3° (25) — таны ${nf(P.uDip, 0)}°, жинхэнэ ${nf(Q.dip, 0)}° (уналтын зүг ${nf(Q.D, 0)}°)<br>` +
      `${ok(c3)} ${LET[+P.tl]} давхаргын зузаан ±10 % (20) — таны ${nf(P.uThk, 1)} м, жинхэнэ ${nf(tT, 1)} м (t = w·sin δ)<br>` +
      `${ok(c4)} Луужингаар 4-өөс олон чиглэлд хэмжиж, суналтыг (клинометр ≈ 0°) олсон (10)<br>` +
      `${ok(c5 === 20)} Стеногийн хуулиуд (20): хамгийн эртний — ${LET[Q.let[0]]} (доод давхарга, давхарлалтын хууль) ${ok(oOk)}, хамгийн залуу — дайк (огтлолцлын хууль) ${ok(yOk)}, ` +
      `дараалал ${ok(qOk)} — дайк ${Q.dk.pre ? "давхаргатай хамт хазайсан тул хазайлтаас өмнө" : "босоо тул хазайлтын дараа"} тогтжээ.`);
    X.step(5);
  }
  return {
    title: "Геологийн давхарга: суналт, уналт, зузааныг луужингаар хэмжих",
    goal: "Налуу давхаргат <b>гарш</b> (3D блок) ба давхаргын ил гадарга дээр <b>геологийн луужин, клинометрээр</b> давхаргын суналт, уналт, уналтын зүгийг хэмжих; " +
      "рулеткаар гаршийн өргөнийг хэмжиж <b>жинхэнэ зузааныг</b> тооцох; <b>Стеногийн хуулиар</b> (давхарлалт, анхны хэвтээ байдал, огтлолцол) давхарга, дайкийн насны дарааллыг тогтоох.",
    kit: ["Геологийн луужин (клинометртэй)", "Рулетка 50 м", "Налуу давхаргат гарш (масштаб 1 дм = 10 м)", "Давхаргын ил гадарга (уналтын налуу)", "Базальт дайк"],
    theory: "<b>Суналт</b> — давхаргын гадарга хэвтээ хавтгайтай огтлолцох шугамын азимут; <b>уналт δ</b> — суналтад перпендикуляр чиглэлийн хамгийн их налуу; <b>уналтын зүг</b> = " +
      "суналт + 90° (баруун гарын дүрэм: суналтын зүг рүү харахад давхарга баруун тийш унана).<br><b>Харагдах уналт:</b> tan α = tan δ · |cos(β − D)| (β — луужингийн чиглэл, D — " +
      "уналтын зүг): суналтын дагуу α = 0, уналтын зүгт α = δ.<br><b>Зузаан:</b> хэвтээ гадарга дээр суналтад перпендикуляр хэмжсэн гаршийн өргөн w бол t = w·sin δ; ташуу β " +
      "чиглэлд хэмжвэл w<sub>⊥</sub> = w·|cos(β − D)|.<br><b>Стеногийн хуулиуд (1669):</b> давхарлалт — доод давхарга эртний; анхны хэвтээ байдал — налуу давхарга хожим хазайсан; " +
      "хажуугийн үргэлжлэл; огтлолцол — огтолж буй биет (дайк, хагарал) огтлогдсоноосоо залуу. Босоо дайк налуу давхаргыг огтолсон бол хазайлтын дараа, давхаргатай хамт " +
      "хазайсан бол түүнээс өмнө тогтжээ. Луужингийн заалтыг тухайн газрын соронзон хазайлтаар засна (энд засвар хийгдсэн).",
    safety: "Гаршид хадан цохионы ирмэг, нурж буй чулуунаас зайтай ажилла; дуулга, бат бөх гутал өмс; алхаар цохихдоо нүдний хамгаалалт зүү. Луужинг төмөр зүйл (алх, утас)-аас " +
      "0.5 м-ээс хол барьж хэмжинэ — эс бөгөөс зүү хазайна. Ганцаараа хээрт бүү яв.",
    steps: ["Луужингийн азимутыг эргүүлж, клинометр ≈ 0° болох чиглэлийг (суналт) олж «Хэмжилт бүртгэх».", "Хамгийн их харагдах уналтын чиглэлийг (уналтын зүг) олж, уналтыг уншина.",
      "Рулеткаар давхаргын гаршийн өргөнийг хэмжиж, зузааныг t = w·sin δ-аар тооцно.", "Стеногийн хуулиар хамгийн эртний, хамгийн залуу биет ба үйл явдлын дарааллыг тогтооно.",
      "Таны суналт, уналт, зузааныг оруулна.", "«Дүгнэлт» — оноо ба жинхэнэ утгатай харьцуулалт."],
    params: [
      { k: "az", n: "Луужингийн азимут", u: "°", min: 0, max: 359, step: 1, v: 0 },
      { k: "tl", n: "Рулетка: давхарга", opts: LOPT, v: 2 },
      { k: "uStr", n: "Таны суналт (баруун гарын дүрэм)", u: "°", min: 0, max: 359, step: 1, v: 0 },
      { k: "uDip", n: "Таны уналт", u: "°", min: 0, max: 90, step: 1, v: 0 },
      { k: "uThk", n: "Таны тооцоолсон зузаан", u: "м", min: 0.5, max: 20, step: 0.1, v: 5 },
      { k: "old", n: "Хамгийн эртний", opts: SOPT, v: 0 },
      { k: "young", n: "Хамгийн залуу", opts: SOPT, v: 0 },
      { k: "seq", n: "Үйл явдлын дараалал", opts: SEQ, v: "td" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ гарш", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Луужингийн азимут, °", y: "Харагдах уналт, °", type: "scatter", xr: [0, 360], series: [{ n: "Клинометр", c: "#dc2626" }] },
    cols: ["Азимут, °", "Клинометр, °", "Налуугийн зүг", "Рулетка: давхарга", "Рулеткийн урт, м"],
    view: K.view({ w: 15, h: 6.2, target: [0.4, SM ? 1.8 : 1.35, 0], dir: [0.3, 0.78, 1] }),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) {
      if (k === "az") { compass(); tape(); X.step(0); } else if (k === "tl") { tape(); X.step(2); }
      else if (k === "old" || k === "young" || k === "seq") X.step(3); else if (k === "uStr" || k === "uDip" || k === "uThk") X.step(4);
    },
    onAction(k) {
      if (k === "rec") { const L0 = fin(tp.L) ? +tp.L.toFixed(2) : -1; st.log.push([P.az, +cr.al.toFixed(1), +P.tl, L0]); if (st.log.length > 60) st.log.shift();
        X.row([nf(P.az, 0), nf(cr.al, 0), cr.dn > 0 ? "урагш доош" : cr.dn < 0 ? "урагш өгсүүр" : "хэвтээ", `${LET[+P.tl]} давхарга`, L0 >= 0 ? nf(L0, 1) : "—"]);
        X.plot(0, P.az, +cr.al.toFixed(1)); X.note(`Бүртгэв: ${nf(P.az, 0)}° — клинометр ${nf(cr.al, 0)}°`); if (cr.al > Q.dip - 2) X.step(1); }
      else if (k === "new") { st.seed = seed0(); st.log = []; X.plotClear(); build(); X.note("Шинэ гарш (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Луужингийн азимут", `${nf(P.az, 0)}°`], ["Клинометр (харагдах уналт)", cr ? `${nf(cr.al, 0)}° — ${cr.dn > 0 ? "урагш доош" : cr.dn < 0 ? "урагш өгсүүр" : "хэвтээ"}` : "—"],
      ["Рулетка", tp ? (fin(tp.L) ? `${LET[+P.tl]} давхарга: ${nf(tp.L, 1)} м` : tp.why) : "—"], ["Таны суналт / уналт", `${nf(P.uStr, 0)}° / ${nf(P.uDip, 0)}°`],
      ["Таны тооцоолсон зузаан", nf(P.uThk, 1), "м"], ["Луужингийн хэмжилт", String(st.log.length)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arrIn(s.log, 60, (r) => [Math.round(num(r[0], 0, 359, 0)), num(r[1], 0, 90, 0), Math.round(num(r[2], 0, NL - 1, 0)), num(r[3], -1, 500, -1)]);
      if (sd !== st.seed) { st.seed = sd; build(); } else { compass(); tape(); }
    },
    dispose() {},
  };
};

/* ======================= fossil — хөтөч олдвор, насны мужийн давхцал, чулуужилт ======================= */
// [нэр, эртний хил, залуу хил (сая жил, ойролцоо), загвар]
const TAX = { arch: ["Археоциат", 525, 510, "cup"], tril: ["Трилобит", 521, 252, "tril"], grap: ["Граптолит (планктон)", 485, 410, "grap"], rugo: ["Ругоз шүр", 460, 252, "coral"],
  brac: ["Брахиопод", 521, 0, "brac"], crin: ["Криноид (далайн сараана)", 485, 0, "crin"], fusu: ["Фузулинид", 340, 252, "fusu"], ammo: ["Аммонит", 409, 66, "ammo"],
  bele: ["Белемнит", 201, 66, "bele"], numm: ["Нуммулит", 60, 28, "numm"], talr: ["Таларурус (хуягт үлэг)", 95, 89, "bone"], segn: ["Сегнозавр", 95, 89, "claw"],
  erli: ["Эрликозавр", 95, 89, "skull"], unio: ["Цэнгэг усны хясаа", 150, 0, "brac"], prot: ["Протоцератопс", 75, 71, "skull"], velo: ["Велоцираптор", 75, 71, "claw"],
  ovir: ["Овираптор", 75, 71, "skull"], egg: ["Үлэг гүрвэлийн өндөгний үүр", 75, 71, "egg"], saic: ["Сайхани (хуягт үлэг)", 72, 69, "bone"], nemo: ["Немегтомая", 72, 66, "skull"],
  tarb: ["Тарбозавр", 70, 66, "tooth"], saur: ["Сауролоф", 70, 66, "skull"], gall: ["Галлимим", 70, 66, "bone"], dein: ["Дейнохейр", 70, 66, "claw"] };
const FOS = {
  ammo: (s) => s.tor(0.12, 0.03, 0, 0, 0, "#e8dcc0", { seg: 20 }).tor(0.075, 0.022, 0.02, 0, 0.006, "#d6c6a2", { seg: 16 }).tor(0.04, 0.016, 0.03, 0, 0.01, "#c9b48a", { seg: 12 }),
  tril: (s) => { s.sph(0.1, 0, 0, 0, "#8a7558", { sx: 0.75, sy: 1.25, sz: 0.28 }).sph(0.07, 0, 0.11, 0.01, "#9c8666", { sx: 1.25, sy: 0.6, sz: 0.3 });
    for (let k = 0; k < 5; k++) s.box(0.17, 0.012, 0.03, 0, -0.07 + k * 0.03, 0.02, "#6f5d45"); return s; },
  brac: (s) => s.sph(0.085, 0, 0, 0, "#e3d6b8", { sx: 1.15, sy: 0.95, sz: 0.35 }).sph(0.05, 0, 0.06, 0.012, "#cdbd96", { sx: 1.2, sy: 0.6, sz: 0.3 }),
  grap: (s) => { s.box(0.34, 0.016, 0.012, 0, 0, 0, "#2b2b2b", { rz: 0.3 }); for (let k = 0; k < 7; k++) { const x = -0.14 + k * 0.045; s.box(0.016, 0.03, 0.012, x, 0.012 + x * 0.31, 0, "#2b2b2b", { rz: 0.3 }); }
    return s; },
  crin: (s) => { for (let k = 0; k < 7; k++) s.cyl(0.035, 0.035, 0.026, 0, -0.1 + k * 0.03, 0, k % 2 ? "#d8cbab" : "#c4b48e", { seg: 12 }); return s; },
  fusu: (s) => s.sph(0.04, 0, 0, 0, "#cdbd98", { sx: 2.6 }).sph(0.04, 0.12, 0.06, 0, "#c2b08a", { sx: 2.6 }),
  bele: (s) => s.cone(0.032, 0.24, 0, -0.12, 0, "#c9a46b", { rz: 0.2 }),
  numm: (s) => s.cyl(0.075, 0.075, 0.018, 0, 0, 0, "#e7dcbf", { rx: Math.PI / 2, seg: 20 }).cyl(0.04, 0.04, 0.02, 0, 0, 0.002, "#cbb994", { rx: Math.PI / 2, seg: 16 }),
  cup: (s) => s.cyl(0.075, 0.03, 0.2, 0, -0.1, 0, "#d8c8a2", { seg: 14 }).cyl(0.06, 0.06, 0.012, 0, 0.1, 0, "#8a7558", { seg: 14 }),
  coral: (s) => s.cone(0.055, 0.22, 0, -0.11, 0, "#cbb28a", { rz: 2.6 }),
  bone: (s) => s.cyl(0.026, 0.026, 0.3, 0.15, 0, 0, "#f1e6cc", { rz: Math.PI / 2 }).sph(0.045, 0.15, 0, 0, "#f1e6cc").sph(0.045, -0.15, 0, 0, "#f1e6cc").sph(0.035, 0.15, 0.04, 0, "#e7d9b8")
    .sph(0.035, -0.15, 0.04, 0, "#e7d9b8"),
  skull: (s) => s.sph(0.11, 0, 0, 0, "#efe2c4", { sx: 1.5, sy: 0.75, sz: 0.5 }).cone(0.05, 0.14, 0.15, 0, 0, "#e5d4af", { rz: -Math.PI / 2 }).sph(0.025, -0.03, 0.03, 0.04, "#5b4a3a"),
  claw: (s) => s.cone(0.035, 0.2, 0, -0.08, 0, "#efe2c4", { rz: -0.7 }).sph(0.04, 0, -0.08, 0, "#e5d4af"),
  egg: (s) => s.sph(0.05, -0.08, 0, 0, "#e8dcc6", { sx: 1.5 }).sph(0.05, 0.06, 0.03, 0, "#e2d4b8", { sx: 1.5 }).sph(0.05, 0.02, -0.07, 0, "#ddceaf", { sx: 1.5 }),
  tooth: (s) => s.cone(0.04, 0.2, 0, -0.1, 0, "#f1e6cc", { rz: 0.15 }).cone(0.03, 0.14, 0.09, -0.07, 0, "#e5d4af", { rz: -0.1 }) };
M.fossil = (X, K, B, G) => {
  const P = X.p, SM = K.small, root = K.root, BW = 6.4, BD = 2.6, AT = [-2.6, 0, -0.4];
  // [чулуулаг, өнгө, хээ, нас: доод, дээд (сая жил), боломжит олдвор]; доороос дээш
  const SEC = { m: { n: "Далайн хурдасны гарш (палеозой–кайнозой)", s: "далай", hi: 560, lo: 0, st: 50, lay: [["Шохойн чулуу (хадны)", "#b9b39a", "lime", 510, 521, ["arch", "tril", "brac"]],
      ["Хар занар", "#5f646b", "shale", 412, 478, ["tril", "grap", "rugo", "crin", "brac"]], ["Шохойн чулуу (фузулинидтэй)", "#d9d3c3", "lime", 255, 338, ["fusu", "tril", "ammo", "rugo", "crin", "brac"]],
      ["Мергель", "#a9a48c", "shale", 68, 198, ["ammo", "bele", "crin", "brac"]], ["Нуммулитын шохойн чулуу", "#e3d9bd", "lime", 29, 58, ["numm", "brac", "crin"]]] },
    g: { n: "Говийн цэрдийн гарш (Өмнөговь, нийлмэл зүсэлт)", s: "Говь", hi: 100, lo: 60, st: 5, lay: [["Саарал элсэн чулуу, шавар", "#cfc9b8", "sand", 89, 95, ["talr", "segn", "erli", "unio"]],
      ["Улаан элсэн чулуу (салхины)", "#d4834a", "sand", 71, 75, ["prot", "velo", "ovir", "egg"]], ["Ягаан элсэн чулуу", "#dda27a", "sand", 69, 72, ["saic", "nemo", "unio"]],
      ["Шаргал гол мөрний элс, хайрга", "#cdb98f", "sand", 66, 70, ["tarb", "saur", "gall", "dein"]]] } };
  const FORM = ["Баяншрээ", "Жадохта", "Барун гоёот", "Нэмэгт"];
  const st = { seed: seed0(), m: { f: [0, 0, 0, 0, 0], e: [-1, -1, -1, -1, -1] }, g: { f: [0, 0, 0, 0], e: [-1, -1, -1, -1] }, taph: [], tn: 0 };
  let Bk = null, secK = "", LY = null, fos = [], nums = [];
  const cur = () => st[P.sec], lay = () => clamp(Math.round(P.lay) - 1, 0, SEC[P.sec].lay.length - 1), win = (keys) => (keys.length ? [Math.min(...keys.map((k) => TAX[k][1])),
    Math.max(...keys.map((k) => TAX[k][2]))] : [NaN, NaN]);
  const hl = new T.Mesh(K.boxGeo(), K.own("#fde047", { op: 0.32, e: "#fde047", ei: 0.45 })); root.add(hl);
  const ham = K.sculpt("gstr-hammer", (s) => s.cyl(0.035, 0.042, 0.8, 0, 0, 0, "#8b5a2b").box(0.38, 0.1, 0.11, 0, 0.76, 0, "#64748b", { m: 1 }).cone(0.05, 0.16, 0.19, 0.81, 0, "#64748b", { rz: -Math.PI / 2, m: 1 }));
  root.add(ham); X.tag(ham, "Геологийн алх — «Малтах» дарахад сонгосон давхаргад ажиллана");
  // хээрийн багаж: тавиур, бийр, томруулдаг шил, тэмдэглэлийн дэвтэр, дээжийн уут
  const tools = K.sculpt("gstr-ftools", (s) => s.rbox(2.3, 0.08, 1.1, 0.03, 0, 0, 0, "#8b6b4a").cyl(0.025, 0.025, 0.55, -0.75, 0.1, 0.05, "#b45309", { rz: Math.PI / 2 - 0.3 })
    .box(0.12, 0.05, 0.1, -0.93, 0.16, 0.05, "#1f2937").tor(0.16, 0.025, -0.15, 0.13, -0.1, "#334155", { rx: Math.PI / 2, m: 1 }).cyl(0.14, 0.14, 0.01, -0.15, 0.12, -0.1, "#bfdbfe")
    .cyl(0.022, 0.022, 0.35, 0.02, 0.12, -0.1, "#1f2937", { rz: Math.PI / 2 }).box(0.5, 0.04, 0.66, 0.55, 0.08, 0.05, "#f8fafc").box(0.5, 0.045, 0.1, 0.55, 0.08, -0.22, "#2563eb")
    .sph(0.13, 0.95, 0.15, 0.32, "#d6c7a1", { sy: 0.8 }).box(0.18, 0.12, 0.05, 0.95, 0.12, 0.47, "#ffffff").sph(0.07, -0.55, 0.12, 0.36, "#9c8a6a").sph(0.05, -0.35, 0.11, 0.4, "#b8a27c"));
  K.put(tools, 1.75, 0, 1.45); X.tag(tools, "Хээрийн багаж: бийр, томруулдаг шил, тэмдэглэлийн дэвтэр, дээжийн уут");
  const board = K.board({ w: SM ? 4.6 : 5.2, h: 3.4, at: [3.45, 0, -1.1], y: 0.9, title: "Олдворын насны муж", draw: (c, W, H) => drawBoard(c, W, H) });

  // давхаргын бодит нас ба олдворууд (seed-ээс): далайд муж дотор санамсаргүй, Говьд доороос дээш залуужина
  function section(k) {
    const S = SEC[k], R = rx(hash(st.seed, k === "m" ? 1 : 2)); let prev = Infinity;
    return S.lay.map((l, i) => { let a = l[3], b = Math.min(l[4], prev - 0.5); if (b < a) b = a; const age = +(a + (b - a) * R()).toFixed(1); prev = age;
      const tx0 = R.shuffle(l[5].filter((q) => TAX[q][1] >= age && TAX[q][2] <= age)), R2 = rx(hash(st.seed, k === "m" ? 1 : 2, i, 9));
      const pos = tx0.map((_, j) => [-BW / 2 + 0.45 + (BW - 0.9) * (j + 0.5 + 0.5 * (R2() - 0.5)) / tx0.length, 0.25 + 0.5 * R2()]);
      return { rock: l[0], color: l[1], pat: l[2], age, tx: tx0, pos, h: k === "m" ? 0.64 : 0.8 }; });
  }
  function build() {
    LY = section(P.sec); const layers = LY.map((l) => ({ h: l.h, color: l.color, name: l.rock, pat: l.pat }));
    if (!Bk) Bk = G.block({ w: BW, d: BD, layers, cut: false, at: AT }); else Bk.set({ layers });
    nums.forEach((m) => Bk.g.remove(m)); nums = []; let y = 0;
    LY.forEach((l, i) => { const m = K.text(String(i + 1), { h: 0.3, color: "#0f172a", bg: "#ffffff", bold: true }); m.position.set(-BW / 2 - 0.22, y + l.h / 2, BD / 2); Bk.g.add(m); nums.push(m); y += l.h; });
    secK = P.sec; X.paramVis("lay", true, LY.map((_, i) => String(i + 1))); if (P.lay > LY.length) X.setParam("lay", LY.length); place(); sel(); board.dirty();
  }
  const y0 = (i) => LY.slice(0, i).reduce((a, l) => a + l.h, 0);
  function place() {
    fos.forEach((m) => Bk.g.remove(m)); fos = []; const s = cur(), g = P.sec === "g";
    LY.forEach((l, i) => { for (let j = 0; j < Math.min(s.f[i], l.tx.length); j++) { const key = l.tx[j], md = TAX[key][3], m = K.sculpt("gstr-f-" + md, FOS[md]);
      m.scale.setScalar(g ? 1.7 : 1.45); m.position.set(l.pos[j][0], y0(i) + l.h * l.pos[j][1], BD / 2 + 0.035); X.tag(m, `${TAX[key][0]} — ${TAX[key][1]}–${TAX[key][2]} сая жил`); Bk.g.add(m); fos.push(m); } });
  }
  function sel() { const i = lay(), l = LY[i], yb = y0(i); hl.scale.set(BW + 0.06, l.h, 0.02); hl.position.set(AT[0], yb, AT[2] + BD / 2 + 0.012);
    ham.position.set(AT[0] + BW / 2 - 0.4, yb + l.h * 0.5, AT[2] + BD / 2 + 0.45); ham.rotation.set(0, 0, 0.95); }
  function swing() { K.tween(0.45, (t) => { ham.rotation.z = 0.95 + 0.7 * Math.sin(t * Math.PI); }, null, "ham"); }
  function drawBoard(c, W, H) {
    if (!LY) return;
    const S = SEC[P.sec], i = lay(), l = LY[i], s = cur(), f = l.tx.slice(0, s.f[i]), w = win(f), e = s.e[i], X0 = 120, X1 = W - 30, Y0 = 78, Y1 = H - 36;
    const yv = (a) => Y0 + (clamp(a, S.lo, S.hi) - S.lo) / (S.hi - S.lo) * (Y1 - Y0);
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); tx(c, `Давхарга ${i + 1}: олдсон ${f.length}/${l.tx.length} · ${S.s}`, 24, 36, { s: 30, w: 800, c: "#1e3a8a", max: W - 48 });
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5;
    for (let a = S.lo; a <= S.hi; a += S.st) { const y = yv(a); c.beginPath(); c.moveTo(X0, y); c.lineTo(X1, y); c.stroke(); tx(c, String(a), X0 - 12, y, { s: 26, c: "#475569", a: "right" }); }
    tx(c, "сая жил", X0 - 12, Y0 - 24, { s: 22, c: "#64748b", a: "right" });
    if (!f.length) { tx(c, "«Малтах» — олдвор цуглуулна уу", (X0 + X1) / 2, (Y0 + Y1) / 2, { s: 28, c: "#64748b", a: "center" }); return; }
    if (w[0] >= w[1]) { c.fillStyle = "rgba(34,197,94,.22)"; c.fillRect(X0, yv(w[1]), X1 - X0, Math.max(3, yv(w[0]) - yv(w[1]))); }
    const bw = (X1 - X0) / f.length;
    f.forEach((k, j) => { const x = X0 + bw * j, col = KIT.PAL[j % KIT.PAL.length], ya = yv(TAX[k][2]), yb = yv(TAX[k][1]);
      c.fillStyle = col; c.fillRect(x + bw * 0.3, ya, bw * 0.4, Math.max(4, yb - ya)); tx(c, TAX[k][0], x + bw / 2, Math.max(Y0 + 14, ya - 16), { s: 25, w: 800, c: col, a: "center", max: bw - 6, halo: "#ffffff" }); });
    if (e >= 0) { const y = yv(e); c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.setLineDash([10, 7]); c.beginPath(); c.moveTo(X0, y); c.lineTo(X1, y); c.stroke(); c.setLineDash([]);
      tx(c, `таны нас ${nf(e, 1)}`, X1 - 6, y - 16, { s: 22, w: 800, c: "#dc2626", a: "right", halo: "#ffffff" }); }
  }
  function bars() { X.bars(st.taph.slice(-8).map((r) => [`${r[0] ? "хурдан" : "удаан"}/${r[1] ? "хатуу" : "зөөлөн"}/${r[2] ? "O₂-гүй" : "O₂"}`, +(r[3] / 2).toFixed(1),
    r[3] >= 60 ? "#16a34a" : r[3] >= 10 ? "#f59e0b" : "#dc2626"])); }
  function score() {
    const okL = (k) => { const L0 = section(k), s = st[k]; return L0.map((l, i) => { const w = win(l.tx); return s.e[i] >= 0 && s.e[i] <= w[0] + 1e-9 && s.e[i] >= w[1] - 1e-9; }); };
    const other = P.sec === "m" ? "g" : "m", a = okL(P.sec), b = okL(other), na = a.filter(Boolean).length, nb = b.filter(Boolean).length;
    const full = ["m", "g"].reduce((q, k) => q + section(k).filter((l, i) => st[k].f[i] >= l.tx.length).length, 0), T3 = st.taph;
    const best = T3.some((r) => r[0] && r[1] && r[2]), worst = T3.some((r) => !r[0] && !r[1] && !r[2]), nc = new Set(T3.map((r) => r[0] * 4 + r[1] * 2 + r[2])).size;
    const c1 = Math.round(40 * na / a.length), c2 = nb >= 2, c3 = full >= 3, c4 = nc >= 3 && best && worst, sc = c1 + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 25 : 0);
    const L0 = section(P.sec), det = L0.map((l, i) => { const w = win(l.tx), e = st[P.sec].e[i]; return `${i + 1}: ${nf(w[1], 0)}–${nf(w[0], 0)}` + (P.sec === "g" ? ` (${FORM[i]})` : "") +
      ` — таны ${e >= 0 ? nf(e, 1) : "—"} ${ok(a[i])}`; }).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1 === 40)} ${SEC[P.sec].s}: ${na}/${a.length} давхаргын насыг олдворын давхцал дотор тогтоосон (${c1}/40)<br>Давхцал (сая жил): ${det}<br>` +
      `${ok(c2)} Нөгөө гаршид 2-оос олон давхаргын насыг зөв тогтоосон (20) — ${nb}/${b.length}<br>${ok(c3)} 3-аас олон давхаргын бүх олдворыг олсон (15) — ${full}<br>` +
      `${ok(c4)} Чулуужилтын 3-аас олон нөхцөл, үүнд хамгийн таатай (хурдан, хатуу, O₂-гүй) ба хамгийн таагүйг туршсан (25)<br>` +
      `Лавлах: брахиопод, криноид зэрэг удаан оршсон олдвор насыг нарийн заахгүй; Говийн формацийн нас ойролцоо (Баяншрээ ≈ 95–89, Жадохта ≈ 75–71, Барун гоёот ≈ 72–69, Нэмэгт ≈ 70–66 сая жил).`);
    X.step(5);
  }
  return {
    title: "Палеонтологийн судалгаа: хөтөч олдвороор давхаргын нас тогтоох",
    goal: "Гаршийн давхарга бүрт <b>малтлага</b> хийж олдвор цуглуулах, олдвор бүрийн <b>оршин байсан хугацааны мужийг</b> давхцуулж давхаргын насыг тогтоох (хөтөч олдвор); " +
      "далайн хурдасны ба <b>Говийн үлэг гүрвэлийн</b> давхаргыг харьцуулах; <b>чулуужих нөхцөл</b> (булагдах хурд, хатуу эд, хүчилтөрөгч)-ийн нөлөөг туршилтаар тогтоох.",
    kit: ["Геологийн алх, бийр", "Гарш: далайн хурдас (5 давхарга), Говийн цэрд (4 давхарга)", "Олдворын насны мужийн самбар", "Чулуужилтын туршилт (200 бие)"],
    theory: "<b>Хөтөч олдвор</b> — богино хугацаанд оршсон, өргөн тархсан, олон, амархан танигдах зүйл (трилобит, граптолит, аммонит, фузулинид, нуммулит). Удаан оршсон " +
      "(брахиопод, криноид) олдвор насыг нарийн заахгүй.<br><b>Давхцлын арга:</b> давхаргын нас ∈ [хамгийн залуу «эртний хил», хамгийн эртний «залуу хил»] — олдсон бүх зүйлийн мужийн " +
      "огтлолцол; олон олдвор олох тусам муж нарийсна.<br><b>Чулуужих нөхцөл:</b> хурдан булагдах, хатуу эд (яс, хясаа, шүд), хүчилтөрөгчгүй орчин, нарийн ширхэгтэй хурдас; " +
      "ихэнх организм чулуужихгүй (1 %-иас бага).<br><b>Говь:</b> Баяншрээ (≈ 95–89 сая жил), Жадохта (≈ 75–71; Баянзаг, Тугрикийн ширээ — протоцератопс, велоцираптор, овираптор, " +
      "өндөгний үүр), Барун гоёот (≈ 72–69), Нэмэгт (≈ 70–66; тарбозавр, сауролоф, галлимим, дейнохейр). Насны муж ойролцоо — сургалтын утга; чулуужилтын магадлал — сургалтын утга.",
    safety: "Монголд палеонтологийн олдвор төрийн хамгаалалтад байдаг: зөвшөөрөлгүй малтлага, худалдаа, хилээр гаргах хориотой. Олдворыг байрлалаар нь зураг, координаттай тэмдэглэж " +
      "мэргэжлийн байгууллагад мэдэгд. Говьд халуун, ус, чиг баримжаагаа урьдчилан бэлтгэ; нурж болох эрэг, ангалын ирмэгээс зайтай ажилла.",
    steps: ["Гарш ба давхаргыг сонгож «Малтах» — олдвор бүрийн насны мужийг самбараас уншина.", "Давхаргын бүх олдворыг олж, мужуудын давхцлыг тодорхойлно.",
      "«Таны тогтоосон нас»-ыг давхцлын дотор тавьж «Нас бүртгэх».", "Нөгөө гаршид мөн адил давхаргуудын насыг тогтооно.",
      "Чулуужих нөхцөлийг сольж «Чулуужилтын туршилт»-ыг 3-аас олон нөхцөлд хийнэ.", "«Дүгнэлт»."],
    params: [
      { k: "sec", n: "Гарш", opts: [["m", "Далайн хурдас (хөтөч олдвор)"], ["g", "Говийн үлэг гүрвэлийн давхарга"]], v: "m" },
      { k: "lay", n: "Давхарга (доороос)", opts: [[1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]], v: 1 },
      { k: "age", n: "Таны тогтоосон нас", u: "сая жил", min: 0, max: 550, step: 0.5, v: 100 },
      { k: "bur", n: "Булагдах хурд", opts: [[0, "Удаан (жилд мм)"], [1, "Хурдан (үер, элсэн шуурга)"]], v: 0 },
      { k: "hard", n: "Хатуу эдтэй (яс, хясаа)", bool: true, v: false },
      { k: "oxy", n: "Орчин", opts: [[0, "Хүчилтөрөгчтэй"], [1, "Хүчилтөрөгчгүй (нуур, далайн ёроол)"]], v: 0 },
    ],
    actions: [{ k: "dig", n: "Малтах", icon: "rec", pri: true }, { k: "est", n: "Нас бүртгэх", icon: "plus" }, { k: "taph", n: "Чулуужилтын туршилт", icon: "play" },
      { k: "new", n: "Шинэ гарш", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Чулуужилтын нөхцөл", y: "Чулуужсан, %", type: "line", series: [] },
    cols: ["Бүртгэл", "Гарш / давхарга", "Олдвор / нөхцөл", "Нас, сая жил / үр дүн"],
    view: K.view({ w: 13, h: 5.6, target: [0.3, SM ? 2.3 : 2.05, 0], dir: [0, 0.36, 1] }),
    reset() { st.seed = seed0(); st.m = { f: [0, 0, 0, 0, 0], e: [-1, -1, -1, -1, -1] }; st.g = { f: [0, 0, 0, 0], e: [-1, -1, -1, -1] }; st.taph = []; st.tn = 0;
      X.clearRows(); X.result(null); X.bars([]); build(); },
    onParam(k) {
      if (k === "sec") { build(); X.step(3); } else if (k === "lay") { sel(); board.dirty(); } else if (k === "age") board.dirty();
    },
    onAction(k) {
      const s = cur(), i = lay(), l = LY[i];
      if (k === "dig") { if (s.f[i] >= l.tx.length) { X.note("Энэ давхаргын бүх олдворыг олсон — өөр давхарга сонгоно уу", true); return; }
        const key = l.tx[s.f[i]], t = TAX[key]; s.f[i]++; place(); swing(); board.dirty();
        X.row(["Малтлага", `${SEC[P.sec].s} · ${i + 1}-р давхарга`, t[0], `${t[1]}–${t[2]}`]); X.note(`Олдвор: ${t[0]} (${t[1]}–${t[2]} сая жил)`); X.step(0);
        if (s.f[i] >= l.tx.length) X.step(1); }
      else if (k === "est") { if (!s.f[i]) { X.note("Эхлээд энэ давхаргад малтлага хийнэ үү", true); return; } s.e[i] = P.age; board.dirty();
        X.row(["Нас тогтоолт", `${SEC[P.sec].s} · ${i + 1}-р давхарга`, `${s.f[i]} олдвороор`, nf(P.age, 1)]); X.step(2); }
      else if (k === "taph") { const p = Math.min(0.85, 0.004 * (P.bur ? 12 : 1) * (P.hard ? 9 : 1) * (P.oxy ? 4 : 1)), n = rx(hash(st.seed, 5, st.tn++)).binom(200, p);
        st.taph.push([P.bur ? 1 : 0, P.hard ? 1 : 0, P.oxy ? 1 : 0, n]); if (st.taph.length > 30) st.taph.shift(); bars();
        X.row(["Чулуужилт", "—", `${P.bur ? "хурдан" : "удаан"} булагдсан, ${P.hard ? "хатуу" : "зөөлөн"} эд, ${P.oxy ? "хүчилтөрөгчгүй" : "хүчилтөрөгчтэй"}`, `${n}/200 (${nf(n / 2, 1)} %)`]);
        if (new Set(st.taph.map((r) => r[0] * 4 + r[1] * 2 + r[2])).size >= 3) X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.m = { f: [0, 0, 0, 0, 0], e: [-1, -1, -1, -1, -1] }; st.g = { f: [0, 0, 0, 0], e: [-1, -1, -1, -1] }; build(); X.note("Шинэ гарш (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { const s = cur(), i = lay(), l = LY ? LY[i] : null; if (!l) return [["Гарш", "—"]]; const f = l.tx.slice(0, s.f[i]), w = win(f);
      return [["Гарш", SEC[P.sec].s], ["Давхарга", `${i + 1} — ${l.rock}`], ["Олдсон олдвор", `${s.f[i]} / ${l.tx.length}`],
        ["Олдворын давхцах муж", f.length ? (w[0] >= w[1] ? `${nf(w[1], 0)}–${nf(w[0], 0)} сая жил` : "давхцалгүй") : "—"], ["Таны тогтоосон нас", s.e[i] >= 0 ? `${nf(s.e[i], 1)} сая жил` : "—"],
        ["Чулуужилтын туршилт", String(st.taph.length)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, m: st.m, g: st.g, taph: st.taph, tn: st.tn }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      for (const k of ["m", "g"]) { const n = SEC[k].lay.length, q = s[k] && typeof s[k] === "object" ? s[k] : {};
        st[k] = { f: Array.from({ length: n }, (_, i) => Math.round(num(Array.isArray(q.f) ? q.f[i] : 0, 0, 6, 0))), e: Array.from({ length: n }, (_, i) => num(Array.isArray(q.e) ? q.e[i] : -1, -1, 550, -1)) }; }
      st.taph = arrIn(s.taph, 30, (r) => [r[0] ? 1 : 0, r[1] ? 1 : 0, r[2] ? 1 : 0, Math.round(num(r[3], 0, 200, 0))]); st.tn = Math.round(num(s.tn, 0, 1e6, 0));
      st.seed = sd; build(); bars();
    },
    dispose() {},
  };
};

/* ======================= time — геологийн цагийн шкал, радиоизотопын нас ======================= */
const EON = [["had", "Гадей", 4600, 4031, "#ae027e"], ["arc", "Архей", 4031, 2500, "#f0047f"], ["pro", "Протерозой", 2500, 538.8, "#f73563"], ["pha", "Фанерозой", 538.8, 0, "#9ad9dd"]];
const ERA = [["Палеозой", 538.8, 251.9, "#99c08d"], ["Мезозой", 251.9, 66, "#67c5ca"], ["Кайнозой", 66, 0, "#f2f91d"]];
const PER = [["cam", "Кембри", 538.8, 485.4, "#7fa056", "Є"], ["ord", "Ордовик", 485.4, 443.8, "#009270", "O"], ["sil", "Силур", 443.8, 419.2, "#b3e1b6", "S"],
  ["dev", "Девон", 419.2, 358.9, "#cb8c37", "D"], ["car", "Карбон", 358.9, 298.9, "#67a599", "C"], ["per", "Перм", 298.9, 251.9, "#f04028", "P"], ["tri", "Триас", 251.9, 201.4, "#812b92", "T"],
  ["jur", "Юр", 201.4, 145, "#34b2c9", "J"], ["cre", "Цэрд", 145, 66, "#7fc64e", "K"], ["pal", "Палеоген", 66, 23.03, "#fd9a52", "Pg"], ["neo", "Неоген", 23.03, 2.58, "#ffe619", "N"],
  ["qua", "Дөрөвдөгч", 2.58, 0, "#f9f97f", "Q"]];
const EXT = [443.8, 372, 251.9, 201.4, 66], EVT = [4540, 4400, 3500, 2400, 538.8];
const unitOf = (ma) => (ma >= 538.8 ? (EON.find((e) => ma >= e[3]) || EON[0])[0] : (PER.find((p) => ma >= p[3]) || PER[PER.length - 1])[0]);
const UNIT = Object.fromEntries(EON.slice(0, 3).map((e) => [e[0], e[1] + " (эон)"]).concat(PER.map((p) => [p[0], p[1]])));
const ISO = { c14: ["¹⁴C → ¹⁴N", 5730, "¹⁴C/¹⁴C₀", "¹⁴C", "¹⁴N"], kar: ["⁴⁰K → ⁴⁰Ar", 1.248e9, "⁴⁰Ar*/⁴⁰K", "⁴⁰K", "⁴⁰Ar"], rbsr: ["⁸⁷Rb → ⁸⁷Sr", 4.88e10, "⁸⁷Sr*/⁸⁷Rb", "⁸⁷Rb", "⁸⁷Sr"],
  u235: ["²³⁵U → ²⁰⁷Pb", 7.038e8, "²⁰⁷Pb*/²³⁵U", "²³⁵U", "²⁰⁷Pb"], u238: ["²³⁸U → ²⁰⁶Pb", 4.468e9, "²⁰⁶Pb*/²³⁸U", "²³⁸U", "²⁰⁶Pb"] };
const KAR = 0.1048;
const ratioOf = (iso, t) => { const l = Math.LN2 / ISO[iso][1]; return iso === "c14" ? Math.exp(-l * t) : iso === "kar" ? KAR * (Math.exp(l * t) - 1) : Math.exp(l * t) - 1; };
const ageOf = (iso, R) => { const l = Math.LN2 / ISO[iso][1]; if (iso === "c14") return R > 0 ? -Math.log(R) / l : NaN; const q = iso === "kar" ? R / KAR : R; return q > -1 ? Math.log(1 + q) / l : NaN; };
const fmtAge = (y) => (!fin(y) ? "—" : Math.abs(y) < 1e5 ? `${nfi(y)} жил` : Math.abs(y) < 1e9 ? `${nf(y / 1e6, y < 1e7 ? 2 : y < 1e8 ? 1 : 0)} сая жил` : `${nf(y / 1e9, 3)} тэрбум жил`);
M.time = (X, K, B, G) => {
  const P = X.p, SM = K.small, root = K.root, LOW = G.low, NA = LOW ? 6 : 8, N = NA * NA * NA, LC = new T.Vector3(-5.2, 1.75, 0.9);
  const SMP = [["A", "Нүүрсэн үлдэгдэл (эртний галын голомт)", 1e3, 4.5e4, ["c14"], "Органик нүүрстөрөгч"], ["B", "Галт уулын үнс (санидин талст)", 6e5, 1.5e8, ["kar", "rbsr"], "Кали, рубидитай"],
    ["C", "Боржин дахь циркон", 2.6e8, 6.0e8, ["u235", "u238"], "Уран агуулсан"], ["D", "Архейн гнейсийн циркон", 2.6e9, 3.9e9, ["u235", "u238"], "Уран агуулсан"],
    ["E", "Хондрит солир", 4.55e9, 4.568e9, ["u238", "u235", "rbsr", "kar"], "U, Rb, K агуулсан"]];
  const NOPE = { c14: "органик нүүрстөрөгч алга — ¹⁴C хэмжих боломжгүй", kar: "кали бараг алга — K–Ar хэмжих боломжгүй", rbsr: "рубиди бараг алга — Rb–Sr хэмжих боломжгүй",
    u235: "уран агуулсан эрдэс алга — U–Pb хэмжих боломжгүй", u238: "уран агуулсан эрдэс алга — U–Pb хэмжих боломжгүй" };
  const st = { seed: seed0(), tau: 0, mc: 0, ms: null, recs: [], dec: [] };
  let ages = [], tA = null, hold = false, ac = 0, lastTau = -1;
  const xE = -1.3, xP = 1.2, ZC = -1.4, CW = 1.2, CD = 0.9, Y0 = 0.15, HC = 4.3, sI = () => SMP.findIndex((s) => s[0] === P.smp);
  const yE = (ma) => Y0 + (4600 - clamp(ma, 0, 4600)) / 4600 * HC, yP = (ma) => Y0 + (538.8 - clamp(ma, 0, 538.8)) / 538.8 * HC, zF = ZC + CD / 2 + 0.006;
  // 3D шкал: зүүн багана — эон (4.6 тэрбум жил), баруун багана — фанерозойн галав (538.8 сая жил), хажууд нь эриний зурвас
  const col = K.sculpt("gstr-tl", (s) => { s.rbox(5.0, Y0, 1.6, 0.04, 0, 0, ZC, "#475569");
    for (const e of EON) s.box(CW, yE(e[3]) - yE(e[2]), CD, xE, yE(e[2]), ZC, e[4]);
    for (const p of PER) s.box(CW, Math.max(0.012, yP(p[3]) - yP(p[2])), CD, xP, yP(p[2]), ZC, p[4]);
    for (const e of ERA) s.box(0.24, yP(e[2]) - yP(e[1]), CD, xP + CW / 2 + 0.12, yP(e[1]), ZC, e[3]);
    for (const a of EXT) s.box(CW + 0.08, 0.035, CD + 0.08, xP, yP(a) - 0.017, ZC, "#dc2626", { e: 1 }); });
  root.add(col); X.tag(col, "Геологийн цагийн шкал (ОУСК 2023): улаан цагираг — их мөхөл");
  for (const [a, b] of [[[xE + CW / 2, yE(538.8), zF], [xP - CW / 2, Y0, zF]], [[xE + CW / 2, yE(0), zF], [xP - CW / 2, yP(0), zF]]]) {
    const r = K.rod(0.014, "#334155"); K.seg(r, a, b); root.add(r); }
  const txt = (s, x, y, z, h, o = {}) => { const m = K.text(s, Object.assign({ h, color: "#0f172a" }, o)); m.position.set(x, y, z); root.add(m); return m; };
  const tw = (m) => m.geometry.parameters.width * m.scale.x;
  for (const e of EON) { const m = txt(`${e[1]} ${e[3] ? nfi(e[2] === 538.8 ? 539 : e[2]) + "–" + nfi(e[3] === 538.8 ? 539 : e[3]) : "539–0"}`, 0, (yE(e[2]) + yE(e[3])) / 2, zF, 0.19,
    { bold: true }); m.position.x = xE - CW / 2 - 0.1 - tw(m) / 2; }
  let yl = Infinity;
  for (const p of PER.slice().reverse()) { const y0 = (yP(p[2]) + yP(p[3])) / 2, y = Math.min(y0, yl - 0.215); yl = y;
    const m = txt(`${p[5]} ${p[1]} · ${p[2] === 538.8 ? 539 : nf(p[2], p[2] < 10 ? 2 : 1)}`, 0, y, zF, 0.17, { bold: true }), x0 = xP + CW / 2 + 0.3;
    m.position.x = x0 + 0.08 + tw(m) / 2; if (Math.abs(y - y0) > 0.02) { const r = K.rod(0.007, "#64748b"); K.seg(r, [x0 - 0.05, y0, zF], [x0 + 0.06, y, zF]); root.add(r); } }
  for (const e of ERA) { const h = yP(e[2]) - yP(e[1]), m = txt(e[0], xP + CW / 2 + 0.12, (yP(e[1]) + yP(e[2])) / 2, zF, 0.15, { bold: true }); m.rotation.z = Math.PI / 2;
    const L0 = m.geometry.parameters.width; if (L0 > h - 0.05) m.scale.setScalar(Math.max(0.2, (h - 0.05) / L0)); }
  for (const [a, t] of [[4540, "Дэлхий үүсэв"], [3500, "Анхны амьдрал"], [2400, "Агаарт O₂ ихсэв"], [1800, "Анхны эукариот"]]) {
    const m = txt(`• ${t} ≈ ${nfi(a)}`, xE, yE(a), zF, 0.12, { color: "#ffffff", bold: true }); if (tw(m) > CW - 0.06) m.scale.setScalar((CW - 0.06) / tw(m) * m.scale.x); }
  txt("Эон", xE, Y0 + HC + 0.22, ZC, 0.2, { bold: true }); txt("Фанерозойн галав", xP + 0.3, Y0 + HC + 0.22, ZC, 0.2, { bold: true });
  txt("сая жилийн өмнө", 0, Y0 + HC + 0.5, ZC, 0.15, { color: "#334155" });
  const lX = K.label("Их мөхөл (улаан цагираг)", [xP, yP(251.9), zF + 0.05], { wide: true }); void lX;
  // талстын тор (задрал), масс-спектрометр, дээж
  K.put(K.sculpt("gstr-lped", (s) => s.cyl(0.62, 0.72, 0.75, 0, 0, 0, "#475569", { seg: 24 })), LC.x, 0, LC.z);
  const glass = new T.Mesh(new T.BoxGeometry(1.95, 1.95, 1.95), X.glass()); glass.position.copy(LC); glass.renderOrder = 2; root.add(glass);
  const atoms = G.parts(N, { size: 0.12, color: "#facc15" }), sp = 1.6 / (NA - 1);
  for (let i = 0; i < N; i++) { const a = i % NA, b = Math.floor(i / NA) % NA, c = Math.floor(i / NA / NA); atoms.set(i, LC.x - 0.8 + a * sp, LC.y - 0.8 + b * sp, LC.z - 0.8 + c * sp); } atoms.flush();
  X.tag(glass, "Талстын торын загвар: шар — эх изотоп, цэнхэр — охин изотоп («Цаг гүйлгэх»)");
  const tPar = txt("Эх", LC.x - 0.55, 0.52, LC.z + 0.74, 0.17, { color: "#0f172a", bg: "#facc15", bold: true }), tDau = txt("Охин", LC.x + 0.55, 0.52, LC.z + 0.74, 0.17, { color: "#0f172a", bg: "#7dd3fc", bold: true });
  const dev = X.device({ w: 3.2, h: 1.3, d: 1.6, color: "#e5e7eb", screen: { w: 2.5, h: 0.74, y: 0.8, px: 512, bg: "#0b1220", fg: "#7dd3fc" }, label: "Масс-спектрометр" });
  dev.g.position.set(5.0, 0, 1.1); root.add(dev.g);
  const mag = K.sculpt("gstr-mag", (s) => s.tor(0.7, 0.11, 0, 0, 0, "#94a3b8", { arc: Math.PI / 2, m: 1, rx: -Math.PI / 2 }).box(0.34, 0.3, 0.34, 0.7, -0.15, 0.17, "#475569", { m: 1 })
    .box(0.34, 0.3, 0.34, -0.17, -0.15, -0.7, "#334155", { m: 1 }).box(0.42, 0.06, 0.42, 0.25, 0.1, -0.25, "#1e3a8a", { m: 1 }));
  mag.position.set(5.0, 1.45, 0.95); root.add(mag); X.tag(mag, "Соронзон сектор: ионыг массаар нь ялгана");
  const beam = K.trace(24, "#c4b5fd", 0.018); beam.set(Array.from({ length: 25 }, (_, k) => { const a = k / 24 * Math.PI / 2; return [5.0 + 0.7 * Math.cos(a), 1.47, 0.95 - 0.7 * Math.sin(a)]; }));
  const sm = SMP.map((s, i) => { const m = K.sculpt("gstr-smp" + i, [
    (q) => q.sph(0.12, -0.12, 0.08, 0, "#1c1917", { sx: 1.4, sy: 0.7 }).sph(0.1, 0.1, 0.07, 0.06, "#292524", { sx: 1.3, sy: 0.7 }).sph(0.08, 0.04, 0.06, -0.1, "#1c1917"),
    (q) => q.cone(0.3, 0.17, 0, 0, 0, "#9ca3af", { seg: 24 }).sph(0.03, 0.06, 0.12, 0.05, "#e5e7eb"),
    (q) => q.cyl(0.08, 0.08, 0.26, 0, 0.12, 0, "#e59866", { seg: 4 }).cone(0.08, 0.13, 0, 0.38, 0, "#e59866", { seg: 4 }).cyl(0.06, 0.06, 0.18, 0.18, 0.09, 0.05, "#d98b5f", { seg: 4, rz: 0.4 }),
    (q) => { for (let k = 0; k < 5; k++) q.box(0.46, 0.06, 0.34, 0, k * 0.06, 0, k % 2 ? "#57534e" : "#d6d3d1"); return q; },
    (q) => q.sph(0.17, 0, 0.15, 0, "#3f3f46", { sx: 1.25, sy: 0.85 }).sph(0.03, 0.1, 0.24, 0.1, "#d4d4d8", { m: 1 }).sph(0.025, -0.12, 0.2, 0.08, "#d4d4d8", { m: 1 })][i]);
    m.position.set(2.7, 0.1, 1.7); root.add(m); X.tag(m, `Дээж ${s[0]}: ${s[1]}`); return m; });
  K.put(K.sculpt("gstr-sstage", (s) => s.rbox(0.9, 0.1, 0.9, 0.04, 0, 0, 0, "#cbd5e1")), 2.7, 0, 1.7);
  const ringS = (s) => s.box(CW + 0.16, 0.05, 0.06, 0, 0, CD / 2 + 0.07, "#2563eb", { e: 1 }).box(CW + 0.16, 0.05, 0.06, 0, 0, -CD / 2 - 0.07, "#2563eb", { e: 1 })
    .box(0.06, 0.05, CD + 0.2, CW / 2 + 0.07, 0, 0, "#2563eb", { e: 1 }).box(0.06, 0.05, CD + 0.2, -CW / 2 - 0.07, 0, 0, "#2563eb", { e: 1 });
  const pinA = K.sculpt("gstr-ring", ringS), pinB = K.sculpt("gstr-ring", ringS); root.add(pinA, pinB); const lp = K.label("", pinA, { cls: "hot" });

  function gen() { const R = rx(hash(st.seed, "smp")); ages = SMP.map((s) => Math.exp(Math.log(s[2]) + (Math.log(s[3]) - Math.log(s[2])) * R()));
    const Ra = rx(hash(st.seed, "atoms")); tA = new Float32Array(N); for (let i = 0; i < N; i++) tA[i] = -Math.log2(Math.max(1e-9, 1 - Ra())); lastTau = -1; }
  function measure(i, iso, mc) {
    const s = SMP[i];
    if (!s[4].includes(iso)) return { i, iso, mc, R: NaN, t: NaN, e: NaN, why: NOPE[iso] };
    const R0 = ratioOf(iso, ages[i]), fl = iso === "c14" ? 8e-4 : 2e-5, sR = 0.003 * Math.abs(R0) + fl, Rr = rx(hash(st.seed, 3, mc)), Rm = R0 + Rr.g() * sR;
    let t = ageOf(iso, Rm), e = Math.abs(ageOf(iso, Rm + sR) - ageOf(iso, Rm - sR)) / 2, why = "";
    if (iso === "c14" && Rm < 2 * sR) { t = NaN; e = NaN; why = "¹⁴C бараг үлдээгүй — ≈ 50 000 жилээс хуучин"; }
    else if (iso !== "c14" && Rm < 2 * sR) { t = NaN; e = NaN; why = "охин изотоп хэт бага — дээж T½-тай харьцуулахад хэт залуу"; }
    return { i, iso, mc, R: Rm, t, e, why };
  }
  function screen() {
    dev.scr.set((c, W, H) => { const m = st.ms; c.font = FNT(26, 800); c.fillStyle = "#7dd3fc"; c.textAlign = "left"; c.textBaseline = "middle";
      if (!m) { c.fillText("Дээж сонгож «Хэмжих»", 20, H / 2); return; } const s = SMP[m.i], I = ISO[m.iso];
      c.fillText(`Дээж ${s[0]} · ${I[0]}`, 18, 26);
      if (!fin(m.R)) { c.fillStyle = "#fca5a5"; c.font = FNT(22, 700); c.fillText(textCut(c, m.why, W - 36), 18, H / 2 + 6); return; }
      const fP = m.iso === "c14" ? clamp(m.R, 0, 1) : 1 / (1 + Math.max(0, m.R)), fD = 1 - fP, bx = 30, by = H - 22, bh = H - 82;
      c.fillStyle = "#facc15"; c.fillRect(bx, by - bh * fP, 70, bh * fP); c.fillStyle = "#38bdf8"; c.fillRect(bx + 100, by - bh * fD, 70, bh * fD);
      c.fillStyle = "#e2e8f0"; c.font = FNT(18, 700); c.fillText(I[3], bx + 8, by - bh * fP - 14 < 54 ? 66 : by - bh * fP - 14);
      c.fillText(m.iso === "c14" ? "алдагдсан" : I[4], bx + 104, by - bh * fD - 14 < 54 ? 66 : by - bh * fD - 14);
      c.font = FNT(22, 800); c.fillStyle = "#e2e8f0"; c.fillText(`${I[2]} = ${nf(m.R, 5)}`, 230, 74); c.fillStyle = "#86efac"; c.fillText(`t = ${fmtAge(m.t)}`, 230, 112);
      c.fillStyle = "#cbd5e1"; c.font = FNT(19, 700); c.fillText(m.why ? textCut(c, m.why, W - 250) : `± ${fmtAge(m.e)} (1σ)`, 230, 148); });
  }
  const textCut = (c, s, w) => { if (c.measureText(s).width <= w) return s; while (s.length > 2 && c.measureText(s + "…").width > w) s = s.slice(0, -1); return s + "…"; };
  function pinAt() { const m = st.ms, on = !!m && fin(m.t); pinA.visible = on; pinB.visible = on && m.t < 538.8e6; lp.show(on); if (!on) return; const ma = m.t / 1e6;
    pinA.position.set(xE, yE(ma) - 0.025, ZC); pinB.position.set(xP, yP(ma) - 0.025, ZC); lp.at(pinB.visible ? pinB : pinA).set(`${SMP[m.i][0]}: ${fmtAge(m.t)}`); }
  function atomsAt() { if (Math.abs(st.tau - lastTau) < 1e-4) return; lastTau = st.tau; for (let i = 0; i < N; i++) atoms.col(i, tA[i] < st.tau ? "#38bdf8" : "#facc15"); atoms.flush(); }
  const frac = () => { let n = 0; for (let i = 0; i < N; i++) if (tA[i] >= st.tau) n++; return n / N; };
  function isoTags() { const I = ISO[P.iso]; K.setText(tPar, `Эх ${I[3]}`); K.setText(tDau, `Охин ${I[4]}`); sm.forEach((m, i) => (m.visible = i === sI())); }
  function chartTheory() { X.plotSet(1, Array.from({ length: 33 }, (_, k) => [k / 4, +(2 ** (-k / 4)).toFixed(4)])); X.plotSet(0, st.dec.slice().sort((a, b) => a[0] - b[0])); }
  function score() {
    const R = st.recs, good = R.filter((r) => fin(r[2]) && r[3] / r[2] <= 0.05), ds = new Set(good.map((r) => r[0])), c1 = ds.size >= 3;
    const by = {}; for (const r of R) by[r[0]] = r;
    const per = Object.values(by), cor = per.filter((r) => { const ma = ages[r[0]] / 1e6; return r[4] === unitOf(ma) || (fin(r[2]) && r[4] === unitOf(r[2] / 1e6)); }).length;
    const c2 = Math.min(1, cor / 3), D0 = st.dec, c3 = D0.length >= 4 && Math.max(...D0.map((d) => d[0]), 0) >= 3 && D0.reduce((a, d) => a + Math.abs(d[1] - 2 ** -d[0]), 0) / Math.max(1, D0.length) <= 0.06;
    let c4 = false, cc = ""; for (let i = 0; i < SMP.length && !c4; i++) { const g = good.filter((r) => r[0] === i); for (let a = 0; a < g.length && !c4; a++) for (let b = a + 1; b < g.length && !c4; b++)
      if (g[a][1] !== g[b][1] && Math.abs(g[a][2] - g[b][2]) <= 2 * Math.hypot(g[a][3], g[b][3]) + 1e-9) {
        c4 = true; cc = ` — ${SMP[i][0]}: ${ISO[g[a][1]][0]} ${fmtAge(g[a][2])}, ${ISO[g[b][1]][0]} ${fmtAge(g[b][2])}`; } }
    const sc = (c1 ? 30 : 0) + Math.round(30 * c2) + (c3 ? 20 : 0) + (c4 ? 20 : 0);
    const tbl = SMP.map((s, i) => `${s[0]} ≈ ${fmtAge(ages[i])} (${UNIT[unitOf(ages[i] / 1e6)]})`).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 3-аас олон дээжийг тохирох системээр 5 %-иас бага алдаатай хэмжиж бүртгэсэн (30) — ${ds.size}<br>` +
      `${ok(c2 === 1)} Галав/эоныг зөв тогтоосон (${Math.round(30 * c2)}/30) — ${cor}/${per.length} дээж<br>${ok(c3)} Задралын симуляц: 3 T½ хүртэл 4-өөс олон тоолсон, N/N₀ ≈ 2<sup>−t/T½</sup> (20)<br>` +
      `${ok(c4)} Нэг дээжийг хоёр системээр хэмжиж нас 2σ дотор тохирсон (20)${cc}<br>Дээжийн жинхэнэ нас (сургалтын утга): ${tbl}.`);
    X.step(5);
  }
  return {
    title: "Геологийн цаг хугацаа: цагийн шкал ба радиоизотопын нас",
    goal: "4.6 тэрбум жилийн <b>геологийн цагийн шкалыг</b> (эон, эрин, галав, их мөхөл) 3D-ээр харж, <b>масс-спектрометрээр</b> дээжийн охин/эх изотопын харьцааг хэмжиж " +
      "<b>хагас задралын хуулиар</b> нас бодох; дээжинд тохирох изотопын системийг сонгох, насыг шкал дээр байршуулж галвыг тогтоох; задралын симуляцаар N = N₀·2<sup>−t/T½</sup>-г шалгах.",
    kit: ["Масс-спектрометр (соронзон сектор)", "5 дээж: нүүрс, үнс, циркон, гнейс, солир", "Изотопын 5 систем (¹⁴C, K–Ar, Rb–Sr, U–Pb ×2)", "Талстын торын загвар (задралын симуляц)",
      "Геологийн цагийн 3D шкал (ОУСК, 2023)"],
    theory: "<b>Задрал:</b> N = N₀·e<sup>−λt</sup>, λ = ln 2 / T½. Охин изотоп D* = N(e<sup>λt</sup> − 1) → <b>t = ln(1 + D*/N)/λ</b>. ¹⁴C: t = −ln(N/N₀)/λ (T½ = 5 730 жил; ≈ 50 000 " +
      "жилээс хуучныг хэмжихгүй). K–Ar: t = ln(1 + (λ/λ<sub>e</sub>)·⁴⁰Ar*/⁴⁰K)/λ, λ<sub>e</sub>/λ = 0.1048 (T½ = 1.248 тэрбум жил).<br>T½: ⁸⁷Rb → ⁸⁷Sr 48.8 тэрбум, ²³⁸U → ²⁰⁶Pb " +
      "4.468 тэрбум, ²³⁵U → ²⁰⁷Pb 703.8 сая жил. Харьцааны алдаа σ<sub>R</sub> → σ<sub>t</sub> = σ<sub>R</sub>·|dt/dR|: T½-аас хэт залуу дээжинд охин изотоп бага, ¹⁴C-д хэт хуучин бол эх " +
      "изотоп дуусна.<br><b>Шкал (сая жил):</b> Фанерозой 538.8-аас: Палеозой (Кембри 538.8, Ордовик 485.4, Силур 443.8, Девон 419.2, Карбон 358.9, Перм 298.9), Мезозой (Триас 251.9, " +
      "Юр 201.4, Цэрд 145), Кайнозой (Палеоген 66, Неоген 23.03, Дөрөвдөгч 2.58). <b>Их мөхөл:</b> 443.8, ≈ 372, 251.9 (хамгийн том — далайн зүйлийн ≈ 80–90 %), 201.4, 66 сая жил.",
    safety: "Ураны эрдэс, цацраг идэвхт дээжийг бээлийтэй барьж, тусгай саванд хадгална; масс-спектрометрийн өндөр хүчдэл, вакуумын системд зөвшөөрөлгүй хүрэхгүй. Дээжийн нас, " +
      "алдааг үргэлж хамт бичнэ. Дээжийн нас — сургалтын утга.",
    steps: ["Дээж ба изотопын системийг сонгож «Хэмжих» — харьцаа, нас, алдааг уншина.", "Тохирохгүй системийг туршиж (жишээ нь цирконд ¹⁴C), яагаад болохгүйг тайлбарлана.",
      "Насыг шкал дээрх тэмдгээр уншиж «Таны дүгнэлт: галав/эон»-ыг сонгоод «Бүртгэх» (3-аас олон дээж).", "Нэг дээжийг хоёр системээр хэмжиж насны тохирлыг шалгана.",
      "«Цаг гүйлгэх»-ийг дарж байж задралыг ажиглан, хэд хэдэн хугацаанд «Тоолох».", "«Дүгнэлт»."],
    params: [
      { k: "smp", n: "Дээж", opts: SMP.map((s) => [s[0], `${s[0]} — ${s[1]}`]), v: "B" },
      { k: "iso", n: "Изотопын систем", opts: Object.entries(ISO).map(([k, v]) => [k, `${v[0]} (T½ ${fmtAge(v[1])})`]), v: "kar" },
      { k: "per", n: "Таны дүгнэлт: галав/эон", opts: Object.entries(UNIT), v: "cre" },
    ],
    actions: [{ k: "meas", n: "Хэмжих", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "run", n: "Цаг гүйлгэх (дарж байх)", icon: "play", hold: true },
      { k: "cnt", n: "Тоолох", icon: "plus" }, { k: "rst", n: "Задралыг эхнээс", icon: "x" }, { k: "new", n: "Шинэ дээжүүд", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, T½", y: "Үлдсэн эх изотоп N/N₀", type: "both", xr: [0, 8], yr: [0, 1], series: [{ n: "Тоолсон", c: "#2563eb" }, { n: "Онол 2^(−t/T½)", c: "#94a3b8" }] },
    cols: ["Бүртгэл", "Дээж / хугацаа", "Систем / үлдсэн", "Харьцаа / N/N₀", "Нас / онол", "Таны дүгнэлт"],
    view: K.view({ w: 14.4, h: 6, target: [0, SM ? 2.4 : 2.1, -0.3], dir: [0, 0.5, 1] }),
    reset() { st.seed = seed0(); st.tau = 0; st.mc = 0; st.ms = null; st.recs = []; st.dec = []; hold = false; X.clearRows(); X.result(null); gen(); atomsAt(); isoTags(); screen(); pinAt(); chartTheory(); },
    onParam(k) { if (k === "smp" || k === "iso") { isoTags(); X.step(0); } else if (k === "per") X.step(2); },
    onAction(k, down) {
      if (k === "run") { hold = !!down; if (down) X.step(4); return; }
      if (k === "meas") { st.ms = measure(sI(), P.iso, st.mc++); screen(); pinAt(); const m = st.ms; X.note(fin(m.t) ? `Дээж ${SMP[m.i][0]}: ${fmtAge(m.t)} ± ${fmtAge(m.e)}` : `Дээж ${SMP[m.i][0]}: ${m.why}`, !fin(m.t));
        if (!fin(m.t)) X.step(1); X.step(0); }
      else if (k === "rec") { const m = st.ms; if (!m) { X.note("Эхлээд «Хэмжих»", true); return; }
        st.recs.push([m.i, m.iso, fin(m.t) ? +m.t.toPrecision(6) : NaN, fin(m.e) ? +m.e.toPrecision(4) : NaN, P.per]);
        if (st.recs.length > 40) st.recs.shift();
        X.row(["Нас тогтоолт", `${SMP[m.i][0]} — ${SMP[m.i][1]}`, ISO[m.iso][0], fin(m.R) ? nf(m.R, 5) : "—", fin(m.t) ? `${fmtAge(m.t)} ± ${fmtAge(m.e)}` : m.why, UNIT[P.per]]);
        if (new Set(st.recs.map((r) => r[0])).size >= 3) X.step(2); if (st.recs.some((r, i) => st.recs.some((q, j) => j !== i && q[0] === r[0] && q[1] !== r[1]))) X.step(3); }
      else if (k === "cnt") { const f = frac(); st.dec.push([+st.tau.toFixed(3), +f.toFixed(4)]); if (st.dec.length > 30) st.dec.shift(); chartTheory();
        X.row(["Задрал", `${nf(st.tau, 2)} T½`, `үлдсэн ${Math.round(f * N)}/${N}`, nf(f, 3), nf(2 ** -st.tau, 3), "—"]); }
      else if (k === "rst") { st.tau = 0; atomsAt(); }
      else if (k === "new") { st.seed = seed0(); st.ms = null; st.mc = 0; st.tau = 0; gen(); atomsAt(); screen(); pinAt(); X.note("Шинэ дээжүүд (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (hold) st.tau = Math.min(8, st.tau + dt * 0.6); if ((ac += dt) >= 0.1) { ac = 0; atomsAt(); } },
    read: () => { const m = st.ms, f = frac(); return [["Дээж", `${P.smp} — ${SMP[sI()][5]}`], ["Изотопын систем", `${ISO[P.iso][0]}, T½ ${fmtAge(ISO[P.iso][1])}`],
      ["Хэмжсэн харьцаа", m && fin(m.R) ? `${ISO[m.iso][2]} = ${nf(m.R, 5)}` : "—"], ["Тооцоолсон нас", m ? (fin(m.t) ? `${fmtAge(m.t)} ± ${fmtAge(m.e)}` : m.why) : "—"],
      ["Задрал: хугацаа", nf(st.tau, 2), "T½"], ["Үлдсэн эх изотоп", nf(f * 100, 1), "%"], ["Охин/эх (D/P)", f > 0 ? nf((1 - f) / f, 3) : "∞"]]; },
    busy: () => hold,
    snap: () => pack({ seed: st.seed, tau: +st.tau.toFixed(4), mc: st.mc, ms: st.ms ? [st.ms.i, st.ms.iso, st.ms.mc] : null,
      recs: st.recs.map((r) => r.map((v) => (typeof v === "number" && !fin(v) ? -1 : v))), dec: st.dec }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed || !tA) { st.seed = sd; gen(); }
      st.tau = num(s.tau, 0, 8, 0); st.mc = Math.round(num(s.mc, 0, 1e6, 0)); const IK = Object.keys(ISO);
      st.recs = arrIn(s.recs, 40, (r) => [Math.round(num(r[0], 0, 4, 0)), oneOf(r[1], IK, "kar"), num(r[2], -1, 1e10, -1), num(r[3], -1, 1e10, -1), oneOf(r[4], Object.keys(UNIT), "cre")])
        .map((r) => [r[0], r[1], r[2] < 0 ? NaN : r[2], r[3] < 0 ? NaN : r[3], r[4]]);
      st.dec = arrIn(s.dec, 30, (d) => [num(d[0], 0, 8, 0), num(d[1], 0, 1, 1)]);
      st.ms = null; if (Array.isArray(s.ms)) { const i = Math.round(num(s.ms[0], 0, 4, 0)), iso = oneOf(s.ms[1], IK, "kar"), m0 = Math.round(num(s.ms[2], 0, 1e6, 0));
        st.ms = measure(i, iso, m0); }
      lastTau = -1; atomsAt(); isoTags(); screen(); pinAt();
    },
    dispose() {},
  };
};

/* ======================= fold — хүчдэл, хагарал, атираа ======================= */
M.fold = (X, K, B, G) => {
  const P = X.p, SM = K.small, BW = 7, BD = 3.8, AT = [-0.4, 0, -0.5], MK = 2;
  const LAY = [{ h: 0.5, color: "#8f7f69", name: "Конгломерат", pat: "granite" }, { h: 0.45, color: "#d2a868", name: "Элсэн чулуу", pat: "sand" },
    { h: 0.3, color: "#2a2623", name: "Нүүрс (маркер)", pat: "coal" }, { h: 0.45, color: "#6b7078", name: "Аргиллит", pat: "shale" },
    { h: 0.45, color: "#d9d3c3", name: "Шохойн чулуу", pat: "lime" }, { h: 0.4, color: "#b8653d", name: "Улаан элсэн чулуу", pat: "sand" }];
  const TYN = { norm: "Хэвийн хагарал", rev: "Урвуу хагарал", ss: "Шилжилтийн хагарал", anti: "Антиклиналь", syn: "Синклиналь" }, TK = Object.keys(TYN);
  const SGN = { comp: "шахалт", ext: "суналт", shear: "шилжилт" };
  const st = { seed: seed0(), e: 0, made: [], log: [] };
  let Bk = null, cfg = null, myst = null, hold = false, eKey = -1, mv = null;
  const fwd = () => { const e = st.e, du = P.rh === "duct";
    if (P.sg === "comp" && du) return { type: "anti", dip: 0, strike: 0, fold: { amp: 0.6 * e, wl: 5.2 }, fault: null, mag: 6 * e };
    if (P.sg === "comp") return { type: "rev", dip: 0, strike: 0, fold: null, fault: e > 0.02 ? { x: -0.9, dipDeg: 32, throw: 1.0 * e, type: "reverse" } : null, mag: 10 * e };
    if (P.sg === "ext") return { type: "norm", dip: 0, strike: 0, fold: null, fault: e > 0.02 ? { x: -0.8, dipDeg: 60, throw: 1.0 * e, type: "normal" } : null, mag: 10 * e };
    return { type: "ss", dip: 28, strike: 90, fold: null, fault: e > 0.02 ? { x: 0.3, dipDeg: 90, throw: 1.4 * e, type: "strike" } : null, mag: 14 * e }; };
  function mk() { const R = rx(hash(st.seed, "myst")), ty = TK[R.int(0, 4)], th = +(0.45 + 0.6 * R()).toFixed(2), x = -1.4 + 2.2 * R();
    if (ty === "norm") return { type: ty, dip: 0, strike: 0, fold: null, fault: { x, dipDeg: 50 + R.int(0, 15), throw: th, type: "normal" }, mag: th * 10 };
    if (ty === "rev") return { type: ty, dip: 0, strike: 0, fold: null, fault: { x: x - 0.8, dipDeg: 25 + R.int(0, 15), throw: th, type: "reverse" }, mag: th * 10 };
    if (ty === "ss") return { type: ty, dip: 24 + R.int(0, 10), strike: 90, fold: null, fault: { x, dipDeg: 90, throw: +(th * 1.3).toFixed(2), type: "strike" }, mag: th * 13 };
    const amp = +(0.3 + 0.35 * R()).toFixed(2), wl = 4.6 + 1.8 * R(); return { type: ty, dip: 0, strike: 0, fold: { amp: ty === "anti" ? amp : -amp, wl }, fault: null, mag: amp * 10 }; }
  const staff = K.sculpt("gstr-staff", (s) => { for (let k = 0; k < 26; k++) s.box(0.06, 0.1, 0.04, 0, k * 0.1, 0, k % 2 ? "#f8fafc" : "#dc2626"); return s; });
  const ball = new T.Mesh(K.ballGeo(), X.mat("#f97316", { e: "#f97316", ei: 0.4 })); ball.scale.setScalar(0.07);
  const lvl = new T.Mesh(K.boxGeo(), X.mat("#22d3ee", { e: "#0891b2", ei: 0.3 })); const flag = K.sculpt("gstr-flag", (s) => s.cyl(0.012, 0.012, 0.42, 0, 0, 0, "#1e3a8a").box(0.16, 0.1, 0.01, 0.08, 0.3, 0, "#3b82f6"));
  const aR = [G.arrow([0, -9, 0], [0, -9, 0.1], "#dc2626", 0.12), G.arrow([0, -9, 0], [0, -9, 0.1], "#dc2626", 0.12)], aB = [G.arrow([0, -9, 0], [0, -9, 0.1], "#2563eb", 0.12),
    G.arrow([0, -9, 0], [0, -9, 0.1], "#2563eb", 0.12)], aT = G.arrow([0, -9, 0], [0, -9, 0.1], "#dc2626", 0.12);
  const lH = K.label("Дээд жигүүр", [0, 0, 0]), lF = K.label("Доод жигүүр", [0, 0, 0]), l1 = K.label("σ₁", [0, 0, 0], { wide: true }), l3 = K.label("σ₃", [0, 0, 0], { wide: true });
  function apply(force) {
    cfg = P.md === "fwd" ? fwd() : myst; const key = P.md === "fwd" ? Math.round(st.e * 12) + "|" + P.sg + "|" + P.rh : "m" + st.seed;
    if (!force && key === eKey) return; eKey = key;
    const o = { layers: LAY, dip: cfg.dip, strike: cfg.strike, fold: cfg.fold, fault: cfg.fault, cut: false };
    if (!Bk) { Bk = G.block(Object.assign({ w: BW, d: BD, at: AT }, o)); Bk.g.add(staff, ball, lvl, flag); X.tag(Bk.g, "Геологийн блок — маркер: хар нүүрсний давхарга"); } else Bk.set(o);
    arrows(); measure();
  }
  function arrows() {
    const fw = P.md === "fwd", cx = AT[0], cz = AT[2] + BD / 2 - 0.35, y = Bk.H * 0.5, hw = BW / 2, sg = P.sg;
    [...aR, ...aB, aT].forEach((a) => (a.g.visible = false)); l1.show(false); l3.show(false);
    if (fw && sg === "comp") { aR[0].set([cx - hw - 1.8, y, cz], [cx - hw - 0.12, y, cz]); aR[1].set([cx + hw + 1.8, y, cz], [cx + hw + 0.12, y, cz]); aR.forEach((a) => (a.g.visible = true));
      l1.at([cx - hw - 1.1, y + 0.45, cz]).show(true); }
    else if (fw && sg === "ext") { aB[0].set([cx - hw - 0.15, y, cz], [cx - hw - 1.6, y, cz]); aB[1].set([cx + hw + 0.15, y, cz], [cx + hw + 1.6, y, cz]); aT.set([cx, Bk.H + 2.0, AT[2]], [cx, Bk.H + 0.2, AT[2]]);
      aB.forEach((a) => (a.g.visible = true)); aT.g.visible = true; l1.at([cx + 0.4, Bk.H + 1.5, AT[2]]).show(true); l3.at([cx - hw - 1.2, y + 0.4, cz]).show(true); }
    else if (fw) { aR[0].set([cx - hw - 0.5, y, AT[2] + 1.5], [cx - hw - 0.5, y, AT[2] - 1.5]); aR[1].set([cx + hw + 0.5, y, AT[2] - 1.5], [cx + hw + 0.5, y, AT[2] + 1.5]);
      aR.forEach((a) => (a.g.visible = true)); l1.at([cx + hw + 0.5, y + 0.45, AT[2]]).show(true); }
    const lab = fw && cfg.fault && cfg.type !== "ss" && st.e > 0.2; lH.show(lab); lF.show(lab);
    if (lab) { lH.at([cx + 2.4, Bk.H + 0.4, AT[2]]); lF.at([cx - 2.6, Bk.H + 0.4, AT[2]]); }
  }
  function measure() {
    const x = -BW / 2 + 0.25 + (BW - 0.5) * P.mx / 100, z = BD / 2 - 0.002, H = Bk.H;
    const top = (xx) => { for (let s = 0; s <= 400; s++) { const y = H * (1 - s / 400); if (Bk.lay(xx, y, z) === MK) return y; } return NaN; };
    const y = top(x), yl = top(x - 0.12), yr = top(x + 0.12), sl = fin(yl) && fin(yr) ? Math.atan((yr - yl) / 0.24) * R2D : NaN;
    let zb = NaN; for (let s = 0; s <= 300; s++) { const zz = BD / 2 - BD * s / 300; if (Bk.lay(x, H - 0.003, zz) < 4) { zb = BD / 2 - zz; break; } }
    mv = { x: (x + BW / 2) * 10, y: fin(y) ? y * 10 : NaN, sl, zb: fin(zb) ? zb * 10 : NaN };
    staff.position.set(x, 0, BD / 2 + 0.08); ball.visible = lvl.visible = fin(y); if (fin(y)) { ball.position.set(x, y, BD / 2 + 0.12); lvl.position.set(x, y + 0.01, BD / 2 + 0.13);
      lvl.scale.set(0.5, 0.025, 0.025); lvl.rotation.set(0, 0, fin(sl) ? sl * D2R : 0); lvl.position.x = x - 0.25 * Math.cos(lvl.rotation.z); lvl.position.y = y - 0.25 * Math.sin(lvl.rotation.z); }
    flag.visible = fin(zb); if (fin(zb)) flag.position.set(x, H, BD / 2 - zb);
  }
  function plots() { X.plotSet(0, st.log.filter((r) => r[0] === 1 && fin(r[2])).map((r) => [r[1], r[2]])); X.plotSet(1, st.log.filter((r) => r[0] === 0 && fin(r[2])).map((r) => [r[1], r[2]])); }
  function score() {
    const made = new Set(st.made), c1 = Math.round(30 * Math.min(4, ["rev", "anti", "norm", "ss"].filter((t) => made.has(t)).length) / 4), c2 = P.gs === myst.type;
    const ml = st.log.filter((r) => r[0] === 1), xs = ml.map((r) => r[1]), c3 = ml.length >= 4 && Math.max(...xs) - Math.min(...xs) >= 0.4 * BW * 10;
    const c4 = Math.abs(P.gTh - myst.mag) <= 0.2 * myst.mag, sc = c1 + (c2 ? 30 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1 === 30)} Хүчдэлийн туршилтаар 4 бүтэц (урвуу, атираа, хэвийн, шилжилтийн) үүсгэсэн (${c1}/30) — ${[...made].map((t) => TYN[t]).join(", ") || "—"}<br>` +
      `${ok(c2)} Үл мэдэгдэх блокийг зөв ангилсан (30) — таны «${TYN[P.gs]}», жинхэнэ «${TYN[myst.type]}»<br>${ok(c3)} Үл мэдэгдэх блокийн 4-өөс олон цэгт, өргөний 40 %-иас их зайд хэмжсэн (20)<br>` +
      `${ok(c4)} ${myst.fold ? "Атирааны далайц" : "Хагарлын шилжилт"} ±20 % (20) — таны ${nf(P.gTh, 1)} м, жинхэнэ ${nf(myst.mag, 1)} м` +
      (myst.fault ? `; хагарлын уналт ${nf(myst.fault.dipDeg, 0)}°` : "") +
      (myst.type === "ss" ? " (урд нүүрэнд давхарга налуу тул босоо шилжилт мэт харагдана — дээд гадаргын зурвасын хэвтээ зөрүүгээр хэмжинэ)" : "") + ".");
    X.step(5);
  }
  return {
    title: "Хагарал ба атираа: хүчдэл, деформац, 3D блокийг ангилах",
    goal: "<b>Хүчдэлийн төрөл</b> (шахалт, суналт, шилжилт) ба чулуулгийн <b>хэврэг/уян төлөвөөс</b> хамааран хэвийн, урвуу, шилжилтийн хагарал, антиклиналь, синклиналь хэрхэн " +
      "үүсэхийг 3D блок дээр туршиж; <b>үл мэдэгдэх блокийг</b> маркер давхаргын өндөр, налуу, дээд гадаргын зурвасаар хэмжиж ангилах, шилжилт эсвэл далайцыг тооцох.",
    kit: ["3D геологийн блок (масштаб 1 дм = 10 м)", "Маркер давхарга — нүүрс", "Хэмжих шон, түвшин хэмжигч", "Хүчдэлийн сумнууд σ₁, σ₃", "Дээд гадаргын тэмдэг (шохойн чулууны ул)"],
    theory: "<b>Андерсоны ангилал:</b> σ₁ босоо (суналт) → <b>хэвийн хагарал</b> (уналт ≈ 60°, дээд жигүүр доош); σ₁ хэвтээ, σ₃ босоо (шахалт) → <b>урвуу (түлхэлтийн)</b> хагарал " +
      "(≈ 30°, дээд жигүүр дээш); σ₁ ба σ₃ хэвтээ → <b>шилжилтийн хагарал</b> (босоо хавтгай, хэвтээ шилжилт).<br><b>Уян деформац</b> (гүнд, өндөр температур, даралтад): шахалтаар " +
      "<b>атираа</b> — антиклиналь (давхарга дээш нумарсан, цөмд эртний чулуулаг ил гарна), синклиналь (доош нумарсан, цөмд залуу).<br><b>Хэмжилт:</b> босоо шилжилт = хагарлын хоёр " +
      "талын маркерын өндрийн зөрүү; атирааны далайц = (оройн өндөр − хонхорын өндөр)/2; шилжилтийн хагаралд дээд гадарга дахь зурвасын хэвтээ зөрүү. Хагарлын уналтыг урд нүүрэн " +
      "дээрх хагарлын шугамаас үнэлнэ.",
    safety: "Хагарлын бүсэд чулуулаг бутарсан, нуралт ихтэй — хадан цохионы доор удаан бүү зогс. Идэвхтэй хагарлын (Монголд Болнай, Говь-Алтай, Могод) ойролцоо барилга барихад " +
      "инженер-геологи, сейсмийн судалгаа заавал хийнэ.",
    steps: ["«Хүчдэлийн туршилт»: шахалт, хэврэг чулуулагт «Хүчдэл өгөх»-ийг дарж байж урвуу хагарал үүсгэнэ.", "Уян шахалт (атираа), суналт (хэвийн), шилжилт (шилжилтийн хагарал)-ыг туршина.",
      "«Үл мэдэгдэх блок»-д маркер (нүүрс) давхаргын өндөр, налууг 4-өөс олон цэгт хэмжиж бүртгэнэ.", "Хагарлын налуу, жигүүрийн шилжилт эсвэл жигүүрийн уналтаар бүтцийг ангилна.",
      "Шилжилт (хагарал) эсвэл далайц (атираа)-ыг тооцож оруулна.", "«Дүгнэлт»."],
    params: [
      { k: "md", n: "Блок", opts: [["fwd", "Хүчдэлийн туршилт"], ["myst", "Үл мэдэгдэх блок"]], v: "fwd" },
      { k: "sg", n: "Хүчдэлийн төрөл", opts: [["comp", "Шахалт (σ₁ хэвтээ)"], ["ext", "Суналт (σ₁ босоо)"], ["shear", "Шилжилт (σ₁, σ₃ хэвтээ)"]], v: "comp" },
      { k: "rh", n: "Чулуулгийн төлөв", opts: [["brit", "Хэврэг (гадаргад ойр, хүйтэн)"], ["duct", "Уян (гүнд, халуун)"]], v: "brit" },
      { k: "mx", n: "Хэмжих цэг (зүүнээс баруун тийш)", u: "%", min: 0, max: 100, step: 1, v: 30 },
      { k: "gs", n: "Таны ангилал", opts: TK.map((k) => [k, TYN[k]]), v: "norm" },
      { k: "gTh", n: "Таны тооцоо: шилжилт / далайц", u: "м", min: 0, max: 20, step: 0.5, v: 5 },
    ],
    actions: [{ k: "push", n: "Хүчдэл өгөх (дарж байх)", icon: "play", hold: true, pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "zero", n: "Блокийг анхны байдалд", icon: "x" },
      { k: "new", n: "Шинэ үл мэдэгдэх блок", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "x, м (зүүнээс)", y: "Маркерын өндөр, м", type: "scatter", xr: [0, 70], series: [{ n: "Үл мэдэгдэх блок", c: "#dc2626" }, { n: "Туршилт", c: "#2563eb" }] },
    cols: ["Блок", "x, м", "Маркерын өндөр, м", "Харагдах налуу, °", "Шохойн чулууны ул, м (урдаас)"],
    view: K.view({ w: 13, h: 6, target: [-0.4, SM ? 1.8 : 1.5, -0.4], dir: [0.38, 0.72, 1] }),
    reset() { st.seed = seed0(); st.e = 0; st.made = []; st.log = []; hold = false; myst = mk(); X.clearRows(); X.result(null); X.plotClear(); eKey = -1; apply(true); },
    onParam(k) {
      if (k === "md") { apply(true); X.step(P.md === "myst" ? 2 : 0); }
      else if (k === "sg" || k === "rh") { st.e = 0; if (P.md === "fwd") apply(true); X.step(1); }
      else if (k === "mx") measure(); else if (k === "gs") X.step(3); else if (k === "gTh") X.step(4);
    },
    onAction(k, down) {
      if (k === "push") { if (P.md !== "fwd") { if (down) X.note("Үл мэдэгдэх блокт хүчдэл өгөхгүй — «Хүчдэлийн туршилт» горимд шилжинэ үү", true); hold = false; return; } hold = !!down; return; }
      if (k === "rec") { const m = P.md === "myst" ? 1 : 0; st.log.push([m, +mv.x.toFixed(2), fin(mv.y) ? +mv.y.toFixed(2) : NaN, fin(mv.sl) ? +mv.sl.toFixed(1) : NaN, fin(mv.zb) ? +mv.zb.toFixed(2) : NaN]);
        if (st.log.length > 60) st.log.shift(); plots();
        X.row([m ? "Үл мэдэгдэх" : `${TYN[cfg.type]} (${nf(st.e * 100, 0)} %)`, nf(mv.x, 1), nf(mv.y, 1), nf(mv.sl, 0), nf(mv.zb, 1)]);
        if (m && st.log.filter((r) => r[0] === 1).length >= 4) X.step(2); }
      else if (k === "zero") { st.e = 0; if (P.md === "fwd") apply(true); }
      else if (k === "new") { st.seed = seed0(); myst = mk(); st.log = st.log.filter((r) => r[0] === 0); plots(); if (P.md === "myst") apply(true); X.note("Шинэ үл мэдэгдэх блок (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!hold || P.md !== "fwd" || st.e >= 1) return; st.e = Math.min(1, st.e + dt * 0.4); apply(false);
      if (st.e >= 0.6 && !st.made.includes(cfg.type)) { st.made.push(cfg.type); X.note(`Үүсэв: ${TYN[cfg.type]}`); if (st.made.length >= 2) X.step(1); X.step(0); } },
    read: () => [["Блок", P.md === "fwd" ? `${TYN[cfg.type]} — ${SGN[P.sg]}, ачаалал ${nf(st.e * 100, 0)} %` : "Үл мэдэгдэх (хэмжиж тогтооно)"], ["Хэмжих цэг", nf(mv?.x, 1), "м"],
      ["Маркерын (нүүрс) өндөр", nf(mv?.y, 1), "м"], ["Маркерын харагдах налуу", nf(mv?.sl, 0), "°"], ["Шохойн чулууны ул (дээд гадарга)", mv && fin(mv.zb) ? `${nf(mv.zb, 1)} м урдаас` : "—"],
      ["Бүртгэсэн цэг", String(st.log.length)]],
    busy: () => hold,
    snap: () => pack({ seed: st.seed, e: +st.e.toFixed(4), made: st.made, log: st.log.map((r) => r.map((v) => (fin(v) ? v : -999))) }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.seed = sd; myst = mk();
      st.e = num(s.e, 0, 1, 0); st.made = (Array.isArray(s.made) ? s.made.slice(0, 5) : []).filter((t) => TK.includes(t));
      st.log = arrIn(s.log, 60, (r) => [r[0] ? 1 : 0, num(r[1], 0, 80, 0), ...[r[2], r[3], r[4]].map((v) => (num(v, -999, 999, -999) <= -998 ? NaN : num(v, -999, 999, NaN)))]);
      plots(); apply(true);
    },
    dispose() {},
  };
};

/* ======================= karst — уусалт, хатуулаг, агуйн чимэглэл ======================= */
const lg10 = Math.log10;
// [Ca²⁺] тэнцвэр, ммоль/л (Пламмер–Бузенберг 1982 тогтмолууд, Дэвисийн идэвхийн коэффициент)
function ceqCa(Tc, pco2) {
  const t = Tc + 273.15, K1 = 10 ** (-356.3094 - 0.06091964 * t + 21834.37 / t + 126.8339 * lg10(t) - 1684915 / (t * t)), K2 = 10 ** (-107.8871 - 0.03252849 * t + 5151.79 / t + 38.92561 * lg10(t) - 563713.9 / (t * t));
  const KC = 10 ** (-171.9065 - 0.077993 * t + 2839.319 / t + 71.595 * lg10(t)), KH = 10 ** (108.3865 + 0.01985076 * t - 6919.53 / t - 40.45154 * lg10(t) + 669365 / (t * t)), A = 0.4883 + 8.074e-4 * Tc;
  let m = 1e-3;
  for (let it = 0; it < 6; it++) { const I = 3 * m, sI = Math.sqrt(I), f = sI / (1 + sI) - 0.3 * I, g2 = 10 ** (-4 * A * f), g1 = 10 ** (-A * f); m = Math.cbrt(pco2 * K1 * KC * KH / (4 * K2 * g2 * g1 * g1)); }
  return m * 1000;
}
// сталагмитын өсөлт, мм/жил (Дрейбродт 1999): Δc ммоль/л, Td — дусал хоорондын хугацаа, с
function growth(Tc, dc, Td) {
  if (!(dc > 0)) return 0; const al = (0.52 + 0.04 * Tc + 0.004 * Tc * Tc) * 1e-5, dl = 0.01, tau = dl / al, f = 1 - Math.exp(-Td / tau);
  return 36.93 * dc * 1e-6 * dl * f / Td * 10 * 3.156e7;
}
const hardCls = (mg) => (mg < 60 ? "зөөлөн" : mg < 120 ? "дунд" : mg < 180 ? "хатуу" : "маш хатуу");
M.karst = (X, K, B, G) => {
  const P = X.p, SM = K.small, root = K.root, LOW = G.low, NFm = LOW ? 9 : 14, BX = [-5.8, 0, 0.5], CV = [3.3, 0.12, -0.55], CA = 3.2, CB = 2.1, CCz = 2.0;
  const PCO = [[0.0004, "0.04 % (агаар)"], [0.003, "0.3 %"], [0.01, "1 % (хөрсний агаар)"], [0.03, "3 %"], [0.1, "10 %"]], PCV = PCO.map((p) => p[0]);
  const CAV = [[0.0004, "0.04 %"], [0.001, "0.1 %"], [0.003, "0.3 %"], [0.01, "1 %"]], GR = { big: ["Том (2–3 см)", 3.5, 7, 0.17], mid: ["Дунд (5 мм)", 1, 22, 0.085], fine: ["Нунтаг (0.5 мм)", 0.22, 40, 0.04] };
  const W0 = { dist: ["Нэрмэл ус", 0], rain: ["Борооны ус", 0.02], hard: ["Хатуу гүний ус (≈ 150 мг/л)", 1.5] };
  const pl = (v, L0) => (L0.find((p) => p[0] === v) || L0[0])[1];
  const st = { seed: seed0(), c: 0, t: 0, run: 0, n: 0, recs: [], cave: [] };
  let ce = 1, ac = 0, pa = 0, form = [], gr = 0;
  // лабораторийн ширээ: халаагуур, аяга, ширхэг, CO₂, термометр, хэмжигч
  const hp = X.hotplate(); hp.g.position.set(BX[0], 0, BX[2]); root.add(hp.g);
  const V = X.vessel("beaker", { r: 0.8, h: 1.7, color: "#d6ecff", level: 0.72, op: 0.42 }); V.g.position.set(BX[0], hp.topY, BX[2]); root.add(V.g);
  const chips = K.inst(K.geo("gstr-chip", () => new T.DodecahedronGeometry(1, 0)), 40, { r: 0.85 }); for (let i = 0; i < 40; i++) chips.color(i, i % 3 ? "#d9d3c3" : "#c9c1ad");
  const bub = X.bubbles({ parent: V.g, x: 0.28, z: 0.12, r: 0.06, y0: 0.15, y1: 1.15, size: 0.028, n: 18, speed: 0.8 });
  const tank = K.sculpt("gstr-co2", (s) => s.cyl(0.3, 0.3, 2.0, 0, 0, 0, "#166534", { m: 0.4 }).sph(0.3, 0, 2.0, 0, "#166534", { m: 0.4 }).cyl(0.06, 0.06, 0.28, 0, 2.22, 0, "#94a3b8", { m: 1 })
    .box(0.24, 0.12, 0.12, 0.1, 2.42, 0, "#94a3b8", { m: 1 })); tank.position.set(-7.0, 0, -0.5); root.add(tank); X.tag(tank, "CO₂-ын баллон — хийн хэсэгчилсэн даралтыг тохируулна");
  const tl = K.text("CO₂", { h: 0.26, color: "#ffffff", bg: "#14532d", bold: true }); tl.position.set(-7.0, 1.3, -0.19); root.add(tl);
  root.add(X.tube([[-6.9, 2.45, -0.5], [-6.6, 2.7, -0.2], [-6.1, 2.75, 0.3], [-5.55, 2.6, 0.6], [-5.52, 1.2, 0.62], [-5.52, 0.85, 0.62]], 0.028, "#94a3b8"));
  const thG = X.cyl(0.04, 0.04, 2.0, X.glass()); thG.position.set(BX[0] - 0.45, hp.topY + 0.1, BX[2] - 0.2); root.add(thG);
  const thR = X.cyl(0.018, 0.018, 1, K.own("#ef4444", { r: 0.4 })); thR.position.set(BX[0] - 0.45, hp.topY + 0.12, BX[2] - 0.2); root.add(thR);
  X.tag(thG, "Термометр");
  const met = X.device({ w: 1.9, h: 1.2, d: 1.1, color: "#e9edf3", screen: { w: 1.5, h: 0.62, y: 0.8, px: 384, bg: "#0b1f17", fg: "#7dffb2" }, label: "EC хэмжигч" }); met.g.position.set(-3.3, 0, 1.3); root.add(met.g);
  K.cable([-3.3, 0.6, 0.75], [BX[0] + 0.35, hp.topY + 1.9, BX[2] + 0.1], { c: "#1f2937", sag: 0.5 });
  // агуй: хагас бөмбөгөр (шохойн чулууны давхаргатай), шал, сталактит, сталагмит, дусал
  const cg = new T.Group(); cg.position.set(...CV); root.add(cg);
  K.put(K.sculpt("gstr-cslab", (s) => s.box(7.4, 0.12, 4.7, 0, 0, 0, "#6f685f")), CV[0], 0, CV[2] + 0.4);
  const dg = new T.SphereGeometry(1, LOW ? 36 : 56, LOW ? 16 : 24, Math.PI, Math.PI, 0, Math.PI / 2); dg.scale(CA, CB, CCz);
  { const p = dg.attributes.position, c = new Float32Array(p.count * 3), A0 = X.col("#a39579"), B0 = X.col("#83775f");
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), b = Math.floor(y * 5 + 0.5 * Math.sin(x * 1.7 + z)) % 2 ? A0 : B0, j = 0.93 + 0.07 * Math.sin(x * 13.1 + y * 7.3 + z * 5.7);
      c[k * 3] = b.r * j; c[k * 3 + 1] = b.g * j; c[k * 3 + 2] = b.b * j; }
    dg.setAttribute("color", new T.BufferAttribute(c, 3)); }
  const dm = K.own("#ffffff", { r: 0.95, side: 1 }); dm.vertexColors = true; const dome = new T.Mesh(dg, dm); dome.receiveShadow = true; cg.add(dome);
  const og = new T.SphereGeometry(1, 40, 18, Math.PI, Math.PI, 0, Math.PI / 2); og.scale(CA + 0.25, CB + 0.25, CCz + 0.25); cg.add(new T.Mesh(og, K.own("#5f574b", { r: 1 })));
  const rim = new T.Mesh(new T.RingGeometry(1, 1.09, 64, 1, 0, Math.PI), K.own("#6b6153", { r: 1, side: 1 })); rim.scale.set(CA, CB, 1); rim.position.z = 0.004; cg.add(rim);
  const fl = new T.Mesh(new T.CircleGeometry(1, 48, Math.PI, Math.PI).rotateX(Math.PI / 2), K.own("#857a68", { r: 0.95, side: 1 })); fl.scale.set(CA, 1, CCz); fl.position.y = 0.005; cg.add(fl);
  const pool = new T.Mesh(new T.CircleGeometry(0.5, 32).rotateX(-Math.PI / 2), K.own("#3b82f6", { r: 0.1, op: 0.6 })); pool.scale.set(1.6, 1, 0.7); pool.position.set(1.2, 0.02, -0.25); cg.add(pool);
  X.tag(dome, "Агуйн зүсэлт: шохойн чулууны давхарга, сталактит (тааз), сталагмит (шал)");
  const gT = K.geo("gstr-stt", () => new T.ConeGeometry(1, 1, 10).rotateX(Math.PI).translate(0, -0.5, 0)), gM = K.geo("gstr-stm", () => new T.ConeGeometry(1, 1, 12).translate(0, 0.5, 0));
  const sT = K.inst(gT, NFm, { r: 0.6, parent: cg }), sM = K.inst(gM, NFm, { r: 0.65, parent: cg }), drips = G.parts(NFm, { size: 0.07, color: "#bfdbfe", parent: cg });
  for (let i = 0; i < NFm; i++) { sT.color(i, "#f4ecda"); sM.color(i, "#eadfc4"); }
  const lT = K.label("Сталактит", [0, 0, 0], { wide: true }), lM = K.label("Сталагмит", [0, 0, 0], { wide: true });
  const ceil = (x, z) => CB * Math.sqrt(Math.max(0, 1 - (x / CA) ** 2 - (z / CCz) ** 2));

  function genCave() { const R = rx(hash(st.seed, "cave")); form = [];
    for (let i = 0; form.length < NFm && i < 400; i++) { const x = (R() - 0.5) * 2 * (CA - 0.6), z = -0.15 - R() * (CCz - 0.45); if (ceil(x, z) < 1.1 || form.some((f) => Math.hypot(f.x - x, f.z - z) < 0.42)) continue;
      form.push({ x, z, f: 0.5 + 1.5 * R(), ph: R() }); } }
  const ceqMg = () => ceqCa(P.T, P.pco2) * 100.09;
  function caveCalc() { const cs = ceqCa(P.T, P.pco2), cc = ceqCa(P.T, P.cave); return { cs, cc, dc: cs - cc, R: growth(P.T, cs - cc, P.drip) }; }
  function caveDraw() {
    const cv = caveCalc(); gr = cv.R;
    form.forEach((f, i) => { const yc = ceil(f.x, f.z), R = growth(P.T, cv.dc, P.drip * f.f); let Lm = R * P.yrs / 2, Lt = 0.7 * Lm, col = false;
      if (Lt + Lm >= yc - 0.02) { col = true; Lm = yc * 0.58; Lt = yc * 0.46; }
      const rm = col ? 0.17 : Math.min(0.16, 0.025 + 0.06 * Math.sqrt(Lm)), rt = col ? 0.12 : Math.min(0.12, 0.018 + 0.04 * Math.sqrt(Lt));
      sM.set(i, f.x, 0, f.z, rm, Math.max(0.01, Lm), rm); sT.set(i, f.x, yc, f.z, rt, Math.max(0.01, Lt), rt); f.top = yc - Lt; f.bot = Lm; f.col = col; });
    if (form.length > 1) { const o = form.map((f, i) => i).sort((a, b) => form[a].x - form[b].x), a = form[o[0]], b = form[o[o.length - 1]], yc = ceil(a.x, a.z);
      lT.at([CV[0] + a.x, CV[1] + (yc + a.top) / 2, CV[2] + a.z]); lM.at([CV[0] + b.x, CV[1] + Math.max(0.15, b.bot / 2), CV[2] + b.z]); }
  }
  function bench() {
    const g = GR[P.grain], R = rx(hash(st.seed, "chip")), n = g[2], sc = g[3];
    for (let i = 0; i < 40; i++) { if (i >= n) { chips.hide(i); continue; } const a = R() * TAU, rr = Math.sqrt(R()) * (0.68 - sc), ly = Math.floor(i / (n > 20 ? 14 : 8));
      chips.set(i, BX[0] + Math.cos(a) * rr, hp.topY + 0.06 + sc * 0.8 + ly * sc * 1.3, BX[2] + Math.sin(a) * rr, sc * (0.8 + 0.4 * R()), sc * (0.7 + 0.3 * R()), sc * (0.8 + 0.4 * R()), R() * 6); }
    hp.set(P.T / 30); thR.scale.y = 0.25 + 1.45 * P.T / 30; bub.set(st.run ? clamp((PCV.indexOf(P.pco2) + 1) / 5, 0.2, 1) : 0);
  }
  const tauD = () => 30 * GR[P.grain][1] * Math.exp(2400 * (1 / (P.T + 273.15) - 1 / 283.15));
  function meter() { const mg = st.c * 100.09, ec = 2.2 * mg + 3; met.scr.set([`EC ${nf(ec, 0)} мкС/см`, `T ${nf(P.T, 0)} °C · ${nf(st.t, 0)} мин`]); }
  function eqLine() { ce = ceqMg(); X.chartCfg({ lines: [{ y: +ce.toFixed(1), n: `тэнцвэр ${nf(ce, 0)} мг/л`, c: "#16a34a" }] }); }
  function newWater() { st.c = W0[P.w0][1]; st.t = 0; X.plotClear(); X.plot(0, 0, +(st.c * 100.09).toFixed(2)); meter(); }
  function score() {
    const R = st.recs, eq = R.filter((r) => Math.abs(r[5] - r[6]) <= 0.05 * r[6]), byT = {}, byP = {};
    for (const r of eq) { (byT[r[0]] ||= new Set()).add(r[1]); (byP[r[1]] ||= new Set()).add(r[0]); }
    const c1 = Object.values(byT).some((s) => s.size >= 2), c2 = Object.values(byP).some((s) => s.size >= 2), c3 = new Set(R.map((r) => r[2])).size >= 2;
    const c4 = new Set(st.cave.map((r) => r[2] + "|" + r[3])).size >= 2, c5 = R.some((r) => Math.abs(r[5] - r[6]) <= 0.03 * r[6]);
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0), tb = eq.slice(-4).map((r) => `${r[0]} °C, ${pl(r[1], PCO)}: ${nf(r[5], 0)} мг/л`).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг температурт 2 өөр CO₂-оор тэнцвэрийн хатуулгийг хэмжсэн (25) — CO₂ ихсэхэд уусалт ∝ p<sub>CO₂</sub><sup>1/3</sup> өснө<br>` +
      `${ok(c2)} Нэг CO₂-д 2 өөр температурт хэмжсэн (20) — хүйтэн усанд CO₂ илүү уусч, шохойн чулуу илүү уусна<br>${ok(c3)} 2 өөр ширхэгийн хэмжээгээр туршсан (15) — гадаргуу их бол тэнцвэрт хурдан хүрнэ<br>` +
      `${ok(c4)} Агуйн өсөлтийг 2-оос олон дусал/агуйн CO₂-ын нөхцөлд бүртгэсэн (20)<br>${ok(c5)} Титрлэлтийн утга онолын тэнцвэрээс 3 %-иас бага зөрсөн (20)<br>` +
      (tb ? `Таны тэнцвэрийн хэмжилт: ${tb}.<br>` : "") + `Лавлах: 25 °C, агаарын CO₂ → ${nf(ceqCa(25, 0.0004) * 100.09, 0)} мг/л (≈ 50–60); 10 °C, хөрсний 1 % CO₂ → ${nf(ceqCa(10, 0.01) * 100.09, 0)} мг/л; ` +
      `сталагмитын бодит өсөлт ≈ 0.01–1 мм/жил.`);
    X.step(5);
  }
  return {
    title: "Карстын геологи: шохойн чулуу уусах ба агуйн чимэглэл",
    goal: "Шохойн чулууны <b>уусах урвалыг</b> (CaCO₃ + H₂O + CO₂ ⇌ Ca²⁺ + 2HCO₃⁻) аяганд туршиж, CO₂-ын хэсэгчилсэн даралт, температур, ширхэгийн хэмжээ <b>тэнцвэрийн хатуулаг ба " +
      "уусалтын хурдад</b> хэрхэн нөлөөлөхийг титрлэлтээр хэмжих; агуйд CO₂ ялгарахад <b>сталактит, сталагмит</b> ургах хурдыг тооцож, мянган жилээр өсөлтийг ажиглах.",
    kit: ["Химийн аяга 1 л, шохойн чулууны ширхэг", "CO₂-ын баллон, хийн хоолой", "Термостат халаагуур, термометр", "Цахилгаан дамжуулал (EC) хэмжигч", "EDTA титрлэлт (хатуулаг)",
      "Агуйн зүсэлт (масштаб 1 дм = 2 м)"],
    theory: "<b>Урвал:</b> CO₂(хий) ⇌ CO₂(уусмал) (K<sub>H</sub>), CO₂ + H₂O ⇌ H⁺ + HCO₃⁻ (K₁), HCO₃⁻ ⇌ H⁺ + CO₃²⁻ (K₂), CaCO₃ ⇌ Ca²⁺ + CO₃²⁻ (K<sub>c</sub>). Тэнцвэр: " +
      "[Ca²⁺] = (p<sub>CO₂</sub>·K₁K<sub>c</sub>K<sub>H</sub> / (4K₂γ<sub>Ca</sub>γ²<sub>HCO₃</sub>))<sup>1/3</sup> — тогтмолууд Пламмер–Бузенберг (1982), идэвхийн коэффициент — Дэвисийн тэгшитгэл.<br>" +
      "CO₂ ихсэх тусам уусах чадвар p<sub>CO₂</sub><sup>1/3</sup>-тэй пропорциональ өснө; хүйтэн усанд CO₂ илүү уусдаг тул шохойн чулуу илүү уусна. Ширхэг жижиг (гадаргуу их) бол " +
      "тэнцвэрт хурдан хүрнэ (уусалтын хурдны тогтмол — сургалтын утга).<br><b>Хатуулаг</b> мг/л CaCO₃ (1 °dH = 17.85 мг/л): 60-аас бага зөөлөн, 60–120 дунд, 120–180 хатуу, " +
      "180-аас их маш хатуу. EC ≈ 2.2 × хатуулаг (ойролцоо).<br><b>Сталагмит (Дрейбродт, 1999):</b> хөрсний CO₂-оор ханасан ус агуйд CO₂ ялгаруулж хэт ханана: Δc = c<sub>хөрс</sub> − " +
      "c<sub>агуй</sub>; R = V<sub>m</sub>·Δc·δ·(1 − e<sup>−T<sub>d</sub>/τ</sup>)/T<sub>d</sub>, τ = δ/α, δ = 0.01 см, α ≈ (0.52 + 0.04T + 0.004T²)·10⁻⁵ см/с, V<sub>m</sub> = 36.9 см³/моль. " +
      "<b>Карстын элэгдэл</b> ≈ урсац × хатуулаг / ρ<sub>чулуу</sub>.",
    safety: "CO₂-ын баллоныг босоо бэхэлж, хаалтыг аажим нээ; агааржуулалттай өрөөнд ажилла — CO₂ хуримтлагдвал амьсгал боогдуулна. Хамгаалалтын нүдний шил зүү. Агуйд дуулга, " +
      "3 гэрлийн эх үүсвэртэй, хамтрагчтай ор; агуйн чимэглэлд бүү хүр — мянган жилээр ургадаг; гэнэтийн үер, хүчилтөрөгчийн дутагдлаас болгоомжил.",
    steps: ["Анхны ус, CO₂, температур, ширхэгийг сонгож «Уусалтыг эхлүүлэх» — хатуулгийн муруйг ажиглана.", "Тэнцвэрт хүрэхэд «Хатуулаг хэмжих» (титрлэлт) — 2 өөр CO₂-оор давтана.",
      "Нэг CO₂-д температурыг сольж, мөн ширхэгийн хэмжээг сольж харьцуулна.", "Агуйн CO₂, дусал хоорондын хугацааг сольж «Агуйн өсөлт бүртгэх» (2-оос олон нөхцөл).",
      "«Хугацаа (агуй)»-г нэмж, сталактит, сталагмит, баганын өсөлтийг ажиглана.", "«Дүгнэлт»."],
    params: [
      { k: "T", n: "Усны температур", u: "°C", min: 0, max: 30, step: 1, v: 10 },
      { k: "pco2", n: "CO₂-ын хэсэгчилсэн даралт (хөрс/хий)", opts: PCO, v: 0.01 },
      { k: "grain", n: "Шохойн чулууны ширхэг", opts: Object.entries(GR).map(([k, v]) => [k, v[0]]), v: "mid" },
      { k: "w0", n: "Анхны ус", opts: Object.entries(W0).map(([k, v]) => [k, v[0]]), v: "dist" },
      { k: "cave", n: "Агуйн агаарын CO₂", opts: CAV, v: 0.001 },
      { k: "drip", n: "Дусал хоорондын хугацаа", u: "с", min: 5, max: 600, step: 5, v: 60 },
      { k: "yrs", n: "Хугацаа (агуй)", u: "мянган жил", min: 0, max: 60, step: 1, v: 20 },
    ],
    actions: [{ k: "run", n: "Уусалтыг эхлүүлэх", icon: "play", pri: true }, { k: "tit", n: "Хатуулаг хэмжих", icon: "rec" }, { k: "cav", n: "Агуйн өсөлт бүртгэх", icon: "plus" },
      { k: "wat", n: "Шинэ ус", icon: "x" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, мин", y: "Хатуулаг, мг/л CaCO₃", type: "line", xr: [0, 240], series: [{ n: "Аяганы ус", c: "#2563eb" }, { n: "Титрлэлт", c: "#dc2626" }] },
    cols: ["Туршилт", "T, °C", "CO₂", "Нөхцөл", "Хэмжилт", "Тэмдэглэл"],
    view: K.view({ w: 14.6, h: 6, target: [-0.1, SM ? 1.6 : 1.35, 0], dir: [0, 0.42, 1] }),
    reset() { st.seed = seed0(); st.run = 0; st.n = 0; st.recs = []; st.cave = []; X.clearRows(); X.result(null); X.act("run", { n: "Уусалтыг эхлүүлэх" }); genCave(); newWater(); eqLine(); bench(); caveDraw(); },
    onParam(k) {
      if (k === "T" || k === "pco2") { eqLine(); bench(); caveDraw(); meter(); X.step(k === "T" ? 2 : 1); }
      else if (k === "grain") { bench(); X.step(2); } else if (k === "w0") { newWater(); bench(); X.step(0); }
      else if (k === "cave" || k === "drip") { caveDraw(); X.step(3); } else if (k === "yrs") { caveDraw(); X.step(4); }
    },
    onAction(k) {
      if (k === "run") { st.run = st.run ? 0 : 1; if (st.run && st.t >= 240) newWater(); X.act("run", { n: st.run ? "Зогсоох" : "Уусалтыг эхлүүлэх" }); bench(); if (st.run) X.step(0); }
      else if (k === "tit") { const R = rx(hash(st.seed, 4, st.n++)), mg = Math.max(0, st.c * 100.09 + R.g() * 1.5), ceq = ceqMg();
        st.recs.push([P.T, P.pco2, P.grain, P.w0, +st.t.toFixed(1), +mg.toFixed(1), +ceq.toFixed(1)]); if (st.recs.length > 40) st.recs.shift(); X.plot(1, +st.t.toFixed(1), +mg.toFixed(1));
        X.row(["Аяга (титрлэлт)", nf(P.T, 0), pl(P.pco2, PCO), `${GR[P.grain][0]}, ${nf(st.t, 0)} мин`, `${nf(mg, 0)} мг/л (${nf(mg / 17.85, 1)} °dH)`, `${hardCls(mg)}; тэнцвэр ${nf(ceq, 0)} мг/л`]);
        if (Math.abs(mg - ceq) <= 0.05 * ceq) X.step(1); }
      else if (k === "cav") { const cv = caveCalc(); st.cave.push([P.T, P.pco2, P.cave, P.drip, +cv.R.toFixed(4)]); if (st.cave.length > 40) st.cave.shift();
        X.row(["Агуй", nf(P.T, 0), `хөрс ${pl(P.pco2, PCO)} → агуй ${pl(P.cave, CAV)}`, `дусал ${P.drip} с`, cv.R > 0 ? `${nf(cv.R, 3)} мм/жил` : "өсөлтгүй (уусна)",
          cv.R > 0 ? `${P.yrs} мян. жилд ${nf(cv.R * P.yrs, 2)} м` : "ус хэт ханаагүй"]); if (new Set(st.cave.map((r) => r[2] + "|" + r[3])).size >= 2) X.step(3); }
      else if (k === "wat") { st.run = 0; X.act("run", { n: "Уусалтыг эхлүүлэх" }); newWater(); bench(); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05);
      if (st.run) { const dm = dt * 4, ceq = ceqCa(P.T, P.pco2), td = tauD() * (st.c > ceq ? 6 : 1); st.c = ceq + (st.c - ceq) * Math.exp(-dm / td); st.t += dm;
        if ((pa += dm) >= 2) { pa = 0; X.plot(0, +st.t.toFixed(1), +(st.c * 100.09).toFixed(2)); }
        if (st.t >= 240) { st.run = 0; X.act("run", { n: "Уусалтыг эхлүүлэх" }); bench(); X.note("240 мин — туршилт дууслаа"); } }
      if ((ac += dt) >= 0.25) { ac = 0; meter(); }
      form.forEach((f, i) => { if (f.col || gr <= 0) { drips.hide(i); return; } const per = clamp(P.drip * f.f / 40, 0.5, 5), q = ((t / per + f.ph) % 1) * per;
        if (q < 0.35) drips.set(i, f.x, f.top - (f.top - f.bot) * (q / 0.35) ** 2, f.z); else drips.hide(i); });
      drips.flush();
    },
    read: () => { const ceq = ceqMg(), mg = st.c * 100.09, cv = caveCalc(); return [["Тэнцвэрийн хатуулаг (T, CO₂)", `${nf(ceq, 0)} мг/л CaCO₃ (${hardCls(ceq)})`],
      ["Аяганы ус: Ca²⁺", `${nf(st.c, 2)} ммоль/л · ${nf(mg, 0)} мг/л`], ["Ханалтын индекс SI", st.c > 1e-4 ? nf(3 * lg10(st.c / ceqCa(P.T, P.pco2)), 2) : "—"],
      ["Хугацаа (аяга)", nf(st.t, 0), "мин"], ["Агуй: сталагмитын өсөлт", cv.R > 0 ? `${nf(cv.R, 3)} мм/жил` : "өсөлтгүй"],
      ["Карстын элэгдэл (300 мм/жил урсацад)", nf(0.111 * ceq, 1), "мм/мянган жил"]]; },
    busy: () => !!st.run,
    snap: () => pack({ seed: st.seed, c: +st.c.toFixed(5), t: +st.t.toFixed(2), run: st.run, n: st.n, recs: st.recs, cave: st.cave }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; if (sd !== st.seed || !form.length) { st.seed = sd; genCave(); }
      st.c = num(s.c, 0, 10, 0); st.t = num(s.t, 0, 240, 0); st.run = s.run ? 1 : 0; st.n = Math.round(num(s.n, 0, 1e6, 0));
      st.recs = arrIn(s.recs, 40, (r) => [Math.round(num(r[0], 0, 30, 10)), oneOf(r[1], PCV, 0.01), oneOf(r[2], Object.keys(GR), "mid"), oneOf(r[3], Object.keys(W0), "dist"), num(r[4], 0, 240, 0),
        num(r[5], 0, 2000, 0), num(r[6], 0, 2000, 0)]);
      st.cave = arrIn(s.cave, 40, (r) => [Math.round(num(r[0], 0, 30, 10)), oneOf(r[1], PCV, 0.01), oneOf(r[2], CAV.map((c) => c[0]), 0.001), Math.round(num(r[3], 5, 600, 60)), num(r[4], 0, 10, 0)]);
      X.act("run", { n: st.run ? "Зогсоох" : "Уусалтыг эхлүүлэх" }); eqLine(); bench(); caveDraw(); meter();
    },
    dispose() {},
  };
};

GK.engine("gstr", M);
})();
