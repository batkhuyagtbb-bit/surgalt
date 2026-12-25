/* surgalt.mn — лабораторийн хөдөлгүүр «gsla»: хөрс судлал I — хөрсний үүсэл ба физик шинж (SGGeoKit дээр; SGGeoData шаардахгүй, D = null).
   genesis — хөрс үүсгэгч 5 хүчин зүйл (эх чулуулаг, уур амьсгал, ургамал, гадарга, хугацаа): профиль x = x∞·(1 − e^(−t/τ))-ээр хөгжинө; 3D зүсэлт,
             катена, хронодараалал; хээрийн профилийн насыг загвартай тааруулж тогтооно.
   horizon — хөрсний зүсэлтийн 3D нүх (үе бүр өнгө, зузаан, бүтцийн хээ, хилийн хурц/тэгш байдалтай канвас текстур): хутга, рулетк, Мунселлийн хуудас (ΔE),
             10 %-ийн HCl — хил тэмдэглэж, O/A/E/B/C/R үеийн тэмдэг, өнгө, бүтцийг тодорхойлж бичнэ.
   texture — ареометрийн (Боюкос, ASTM 152H) тунгаах арга: Стоксын хууль, хоосон уусмалын засвар, ширхэглэлийн муруй → USDA-гийн бүтцийн гурвалжин (12 анги).
   struct  — бүтцийн 6 төрлийг (мөхлөг, үйрмэг, хавтгай, призм, баганан, бөөн) дээжээр таних; нойтон шигшүүр (Йодер): WSA, MWD, удаан/хурдан чийгшүүлэлт.
   dens    — цилиндрээр (100 см³) эзэлхүүний нягт ρb = Mхуурай/V, пикнометрээр ρs; газар ашиглалт, нягтрал, үндэсний ургалтын босго (USDA NRCS).
   poro    — φ = 1 − ρb/ρs, ус барих муруй (0…1500 кПа, pF), сүвний хэмжээ d ≈ 300/ψ мкм: том/дунд/бичил сүв, агааржилт, ус ба агаарын харьцаа.
   Стандарт томьёо (Стокс, Янг–Лаплас, ASTM 152H) ба лавлах босгоос (USDA, NRCS) бусад тоо — сургалтын утга; дээж бүр seed-ээр. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, lerp, nf, nfi, pack, seed0, esc, tx } = KIT, { rx, hash } = BIZ, { noise, textFit } = GK;

/* ======================= нийтлэг ======================= */
const TAU = Math.PI * 2, MAXD = 160;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
// hh — бүхэл тоон хэш → [0, 1) (канвасын хээний элементийг тогтвортой байрлуулна)
const hh = (a, b, c, d = 0) => { let h = (a | 0) ^ Math.imul(b | 0, 0x9e3779b1) ^ Math.imul(c | 0, 0x85ebca77) ^ Math.imul(d | 0, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const fmtT = (s) => (s < 60 ? `${Math.round(s)} с` : s < 3600 ? `${Math.floor(s / 60)} мин ${String(Math.round(s % 60)).padStart(2, "0")} с`
  : `${Math.floor(s / 3600)} ц ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")} мин`);

/* ---------- Мунселлийн өнгө → CIELAB → sRGB (ойролцоо: ASTM D1535-ийн утгын олон гишүүнт, хурц ≈ 5.2 C*) ---------- */
const HUES = ["2.5YR", "5YR", "7.5YR", "10YR", "2.5Y", "5Y"], HANG = { "2.5YR": 32, "5YR": 41, "7.5YR": 51, "10YR": 62, "2.5Y": 73, "5Y": 84 };
function lab(h, v, c) {
  const Y = v * (1.1914 + v * (-0.22533 + v * (0.23352 + v * (-0.020484 + v * 0.00081939)))) / 100, L0 = 116 * Math.cbrt(Math.max(Y, 1e-6)) - 16, C0 = c * 5.2,
    a = (HANG[h] ?? 62) * Math.PI / 180; return [L0, C0 * Math.cos(a), C0 * Math.sin(a)];
}
const finv = (t) => (t > 0.206897 ? t * t * t : (t - 16 / 116) / 7.787), gam = (u) => 255 * clamp(u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(Math.max(u, 0), 1 / 2.4) - 0.055, 0, 1);
function l2rgb(L0, a, b, o = [0, 0, 0]) {
  const fy = (L0 + 16) / 116, X = 0.95047 * finv(fy + a / 500), Y = finv(fy), Z = 1.08883 * finv(fy - b / 200);
  o[0] = gam(3.2406 * X - 1.5372 * Y - 0.4986 * Z); o[1] = gam(-0.9689 * X + 1.8758 * Y + 0.0415 * Z); o[2] = gam(0.0557 * X - 0.204 * Y + 1.057 * Z); return o;
}
const hex3 = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
const munHex = (m) => { const q = lab(m[0], m[1], m[2]); return hex3(l2rgb(q[0], q[1], q[2])); };
const dE = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const munTxt = (m) => `${m[0]} ${m[1]}/${m[2]}`;
const rgba = (c, f, a) => `rgba(${Math.min(255, c[0] * f) | 0},${Math.min(255, c[1] * f) | 0},${Math.min(255, c[2] * f) | 0},${a})`;
function colName(m) {
  const [h, v, c] = m, red = h === "2.5YR", ylw = h === "2.5Y" || h === "5Y";
  if (v <= 2 && c <= 2) return "хар";
  if (v >= 8 && c <= 2) return "цагаан";
  if (c <= 1) return v >= 6 ? "цайвар саарал" : v <= 3 ? "бараан саарал" : "саарал";
  if (red) return c >= 6 ? "улаан" : v <= 3 ? "бараан улаан хүрэн" : "улаан хүрэн";
  if (c <= 2) return v <= 3 ? "бараан саарал хүрэн" : v >= 6 ? "цайвар хүрэвтэр саарал" : "хүрэвтэр саарал";
  if (ylw) return v >= 6 ? "цайвар шаргал" : c >= 5 ? "шаргал хүрэн" : "шаргал саарал";
  if (c >= 6) return v >= 5 ? "шаргал хүрэн" : "тод хүрэн";
  return v <= 3 ? "бараан хүрэн" : v >= 6 ? "цайвар хүрэн" : "хүрэн";
}

/* ---------- үе давхарга, бүтэц, хил ---------- */
const ST = { litt: "ялзмаг, ургамлын үлдэгдэл", gran: "мөхлөг", crum: "үйрмэг", plat: "хавтгай", blok: "бөөн", pris: "призм", colm: "баганан",
  sgl: "ширхэгт (сул)", mass: "цул (бүтэцгүй)", rock: "чулуулаг" };
const STK = Object.keys(ST);
const WD = { a: 1.5, c: 3.5, g: 9, d: 18 }, WDN = { a: "хурц", c: "тод", g: "аажим", d: "бүдэг" }, SHN = { s: "тэгш", w: "долгионт", i: "хэрчигдсэн" };
const AMP = { s: 1.4, w: 6.5, i: 9 }, FQ = { s: 0.9, w: 0.75, i: 1.7 };
const ROOT = ["үгүй", "цөөн (1–5/дм²)", "дунд (5–20/дм²)", "олон (> 20/дм²)"], HCL = ["урвалгүй", "сул (сонсогдоно)", "дунд (хөөс харагдана)", "хүчтэй (хөөсөрнө)"];
// mkHz — [{c, b, col, st, …}] → t-г дараалан бөглөж, өгөгдмөл шинжийг нэмнэ
const mkHz = (list) => { let t = 0; return list.map((h) => { const o = Object.assign({ bd: "c", bs: "s", rt: 0, sk: 0, ca: 0, mot: 0 }, h, { t }); t = h.b; return o; }); };

/* ======================= хөрсний зүсэлтийн канвас (хана) ======================= */
// painter — d (см) босоо, u (нэгж) периметрийн дагуу; суурь өнгийг 1/4 нягтралаар пикселээр, хээг бүтэн нягтралаар зурна
function painter(cw, ch, maxD, per) {
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const cv = mk(cw, ch), ctx = cv.getContext("2d"), bw = Math.ceil(cw / 4), bh = Math.ceil(ch / 4), sm = mk(bw, bh), sc = sm.getContext("2d"), img = sc.createImageData(bw, bh);
  const S = { cv, ctx, cw, ch, maxD, per, pxcm: ch / maxD, hz: [], N: noise(1), seed: 1 }, q = ch / 640, c3 = [0, 0, 0];
  const off = (k, u) => { const h = S.hz[k], h2 = S.hz[k + 1], th = Math.min(h.b - h.t, h2 ? h2.b - h2.t : 99), f = FQ[h.bs] || 1, n = S.N.fbm(u * f + 3.7, k * 5.3 + 1.1, { oct: 3 }),
    a = Math.min(AMP[h.bs] || 1, th * (h.bs === "i" ? 0.28 : 0.38));
    return a * (h.bs === "i" ? 0.5 * n + 0.9 * Math.max(0, S.N.n2(u * f * 2.3, k * 2.9 + 7)) : n); };
  S.bnd = (k, u) => S.hz[k].b + off(k, u);
  S.at = (d, u) => { for (let k = 0; k < S.hz.length - 1; k++) if (d < S.bnd(k, u)) return k; return S.hz.length - 1; };
  S.lab = (d, u) => { const hz = S.hz, c = hz[0].lab.slice(); for (let k = 0; k < hz.length - 1; k++) { const w = WD[hz[k].bd] || 4, s = sstep(-w / 2, w / 2, d - S.bnd(k, u));
    if (s <= 0) break; const p = hz[k + 1].lab; for (let m = 0; m < 3; m++) c[m] += (p[m] - c[m]) * s; } return c; };
  const cells = (s, y0, y1, k, fn) => { const j0 = Math.floor(y0 / s) - 1, j1 = Math.ceil(y1 / s), n = Math.ceil(cw / s), sd = S.seed;
    for (let j = j0; j <= j1; j++) for (let i = -1; i <= n; i++) fn((i + hh(sd, k, i, j)) * s, (j + hh(sd, k + 50, i, j)) * s, hh(sd, k + 100, i, j), hh(sd, k + 150, i, j), i, j); };
  function pattern(h, k, y0, y1, top) {
    const c = ctx, b = h.rgb, D = (f, a) => rgba(b, f, a), st = h.st, sd = S.seed;
    if (st === "gran" || st === "crum") { const s = (st === "gran" ? 7 : 9) * q;
      cells(s, y0, y1, k, (x, y, r1, r2) => { c.fillStyle = r1 < 0.5 ? D(0.7, 0.55) : D(1.22, 0.5); c.beginPath();
        if (st === "gran") c.arc(x, y, s * (0.24 + 0.16 * r2), 0, TAU);
        else { const R0 = s * (0.3 + 0.18 * r2); for (let m = 0; m < 6; m++) { const a = m / 6 * TAU, r = R0 * (0.65 + 0.6 * hh(sd, m, x | 0, y | 0)); if (m) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          else c.moveTo(x + r, y); } c.closePath(); }
        c.fill(); if (r2 > 0.62) { c.fillStyle = D(0.4, 0.6); c.fillRect(x - q, y - q, 2 * q, 2 * q); } }); }
    else if (st === "plat") { const s = 6 * q; c.lineWidth = 1.1 * q;
      cells(s, y0, y1, k, (x, y, r1, r2, i, j) => { if ((i + j) % 2 && r1 < 0.5) return; const r = s * (1.3 + 1.2 * r2); c.strokeStyle = D(0.5, 0.55); c.beginPath(); c.moveTo(x - r, y);
        c.quadraticCurveTo(x, y + s * 0.3 * (r1 - 0.5), x + r, y); c.stroke(); c.fillStyle = D(1.18, 0.22); c.fillRect(x - r * 0.8, y - s * 0.36, r * 1.6, s * 0.3); }); }
    else if (st === "blok" || st === "rock") { const rk = st === "rock", s = (rk ? 58 : 24) * q, nd = (i, j) => [(i + 0.7 * (hh(sd, k, i, j) - 0.5)) * s, (j + 0.7 * (hh(sd, k + 9, i, j) - 0.5)) * s];
      const j0 = Math.floor(y0 / s) - 1, j1 = Math.ceil(y1 / s) + 1, n = Math.ceil(cw / s) + 1; c.lineWidth = (rk ? 2.6 : 1.6) * q; c.strokeStyle = D(0.38, rk ? 0.85 : 0.7);
      for (let j = j0; j < j1; j++) for (let i = -1; i < n; i++) { const p0 = nd(i, j), p1 = nd(i + 1, j), p2 = nd(i + 1, j + 1), p3 = nd(i, j + 1);
        c.fillStyle = D(0.84 + 0.3 * hh(sd, k + 3, i, j), rk ? 0.6 : 0.26); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.lineTo(p3[0], p3[1]); c.closePath(); c.fill();
          c.stroke(); } }
    else if (st === "pris" || st === "colm") { const cm = st === "colm", s = 30 * q, n = Math.ceil(cw / s) + 1, xs = []; for (let i = 0; i <= n; i++) xs.push((i + 0.5 * (hh(sd, k, i, 7) - 0.5)) * s);
      for (let i = 0; i < n; i++) { const xa = xs[i], xb = xs[i + 1]; c.fillStyle = D(0.88 + 0.24 * hh(sd, k, i, 3), 0.25); c.fillRect(xa, y0, xb - xa, y1 - y0); c.strokeStyle = D(0.45, 0.6); c.lineWidth = 1.2 * q;
        for (let y = y0 + s * (1.5 + hh(sd, k, i, 5)), m = 0; y < y1 && m < 40; y += s * (1.8 + 1.2 * hh(sd, k, i, m + 9)), m++) { c.beginPath(); c.moveTo(xa, y); c.lineTo(xb, y + (hh(sd, i, k, m) - 0.5) * 4 * q);
          c.stroke(); }
        if (cm) { const xm = (xa + xb) / 2, yt = top(xm); c.fillStyle = D(1.45, 0.62); c.beginPath(); c.ellipse(xm, yt + s * 0.42, (xb - xa) / 2 * 0.9, s * 0.4, 0, Math.PI, TAU); c.fill(); } }
      c.strokeStyle = D(0.3, 0.82); c.lineWidth = (cm ? 3.4 : 2.2) * q;
      for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(xs[i], y0 - 4); for (let y = y0, m = 0; y <= y1 + 12 * q; y += 12 * q, m++) c.lineTo(xs[i] + (hh(sd, k, i, m + 30) - 0.5) * 3 * q, y); c.stroke(); } }
    else if (st === "sgl") { const s = 3.2 * q; cells(s, y0, y1, k, (x, y, r1, r2) => { c.fillStyle = r1 < 0.33 ? D(0.72, 0.5) : r1 < 0.66 ? D(1.25, 0.5) : "rgba(250,245,230,0.45)";
      const z = (0.8 + 1.2 * r2) * q; c.fillRect(x, y, z, z); }); }
    else if (st === "mass") { const s = 36 * q; cells(s, y0, y1, k, (x, y, r1, r2) => { c.fillStyle = D(0.88 + 0.24 * r1, 0.14); c.beginPath();
      c.ellipse(x, y, s * (0.3 + 0.3 * r2), s * (0.2 + 0.2 * r1), r1 * 3, 0, TAU); c.fill(); }); }
    else if (st === "litt") { const s = 5 * q; c.lineWidth = 1.3 * q; cells(s, y0, y1, k, (x, y, r1, r2) => { const a = (r1 - 0.5) * 1.2, l = s * (0.8 + 1.4 * r2);
      c.strokeStyle = r2 < 0.4 ? "rgba(139,90,43,0.75)" : r2 < 0.75 ? "rgba(43,29,18,0.7)" : "rgba(180,140,70,0.6)"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }); }
  }
  function extras(h, k, y0, y1) {
    const c = ctx, R = rx(hash(S.seed, k, 77)), A = cw * (y1 - y0), hy = () => y0 + R() * (y1 - y0);
    if (h.mot) for (let n = Math.min(900, Math.round(h.mot * A / (500 * q * q))); n > 0; n--) { c.fillStyle = R() < 0.6 ? "rgba(196,98,32,0.42)" : "rgba(110,135,150,0.36)"; c.beginPath();
      c.ellipse(R() * cw, hy(), (3 + 7 * R()) * q, (2 + 5 * R()) * q, R() * 3, 0, TAU); c.fill(); }
    if (h.ca >= 2) for (let n = Math.min(1400, Math.round((h.ca - 1) * A / (420 * q * q))); n > 0; n--) { const x = R() * cw, y = hy();
      if (R() < 0.6) { c.fillStyle = "rgba(250,248,240,0.8)"; c.beginPath(); c.arc(x, y, (1.2 + 2.2 * R()) * q, 0, TAU); c.fill(); }
      else { c.strokeStyle = "rgba(250,248,240,0.72)"; c.lineWidth = 1.1 * q; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 4 * q, y + (6 + 10 * R()) * q); c.stroke(); } }
    if (h.sk) for (let n = Math.min(600, Math.round(h.sk * A / (700 * q * q))); n > 0; n--) { const x = R() * cw, y = hy(), r = (5 + 11 * R()) * q, g0 = (120 + 70 * R()) | 0;
      c.fillStyle = `rgb(${g0},${g0 - 4},${g0 - 10})`; c.strokeStyle = "rgba(40,36,30,0.6)"; c.lineWidth = 1.2 * q; c.beginPath(); c.ellipse(x, y, r, r * (0.55 + 0.3 * R()), R() * 3, 0, TAU); c.fill(); c.stroke(); }
    if (h.rt) { c.lineCap = "round"; for (let n = Math.round(h.rt * cw / (70 * q)); n > 0; n--) { let x = R() * cw, y = y0 - 3; const ln = (y1 - y0) * (0.5 + 0.6 * R());
      c.strokeStyle = R() < 0.8 ? "rgba(236,222,190,0.82)" : "rgba(60,40,25,0.6)"; c.lineWidth = (0.7 + 0.5 * h.rt * R()) * q; c.beginPath(); c.moveTo(x, y);
      for (let s = 0; s < 8; s++) { x += (R() - 0.5) * 8 * q; y += ln / 8; c.lineTo(x, y); } c.stroke(); } c.lineCap = "butt"; }
  }
  S.paint = (hz, seed) => {
    S.hz = hz; S.seed = seed; S.N = noise(seed); hz.forEach((h) => { h.lab = lab(h.col[0], h.col[1], h.col[2]); h.rgb = l2rgb(h.lab[0], h.lab[1], h.lab[2], [0, 0, 0]); });
    const Dt = img.data, nb = hz.length - 1, bd = new Float32Array(Math.max(1, nb)), h0 = hz[0].lab;
    for (let i = 0; i < bw; i++) { const u = (i + 0.5) / bw * per; for (let k = 0; k < nb; k++) bd[k] = S.bnd(k, u);
      for (let j = 0; j < bh; j++) { const d = (j + 0.5) / bh * maxD; let L0 = h0[0], A0 = h0[1], B0 = h0[2];
        for (let k = 0; k < nb; k++) { const w = WD[hz[k].bd] || 4, s = sstep(-w / 2, w / 2, d - bd[k]); if (s <= 0) break; const p = hz[k + 1].lab; L0 += (p[0] - L0) * s; A0 += (p[1] - A0) * s; B0 += (p[2] - B0) * s; }
        l2rgb(L0 + 3.2 * S.N.n2(i * 0.09, j * 0.11) + 2.6 * (hh(seed, i, j) - 0.5), A0, B0, c3); const p = (j * bw + i) * 4; Dt[p] = c3[0]; Dt[p + 1] = c3[1]; Dt[p + 2] = c3[2]; Dt[p + 3] = 255; } }
    sc.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(sm, 0, 0, cw, ch);
    const px = S.pxcm, lines = []; for (let k = 0; k < nb; k++) { const pts = []; for (let m = 0; m <= 72; m++) { const x = m / 72 * cw; pts.push([x, S.bnd(k, x / cw * per) * px]); } lines.push(pts); }
    for (let k = 0; k <= nb; k++) {
      const tp = k ? lines[k - 1] : null, bt = k < nb ? lines[k] : null; let y0 = tp ? Math.min(...tp.map((p) => p[1])) : 0, y1 = bt ? Math.max(...bt.map((p) => p[1])) : ch;
      y0 = clamp(y0, 0, ch); y1 = clamp(y1, 0, ch); if (y1 - y0 < 1.5) continue;
      const top = (x) => (tp ? tp[clamp(Math.round(x / cw * 72), 0, 72)][1] : 0);
      ctx.save(); ctx.beginPath(); if (tp) { ctx.moveTo(tp[0][0], tp[0][1]); for (const p of tp) ctx.lineTo(p[0], p[1]); } else { ctx.moveTo(0, -2); ctx.lineTo(cw, -2); }
      if (bt) for (let m = bt.length - 1; m >= 0; m--) ctx.lineTo(bt[m][0], bt[m][1]); else { ctx.lineTo(cw, ch + 2); ctx.lineTo(0, ch + 2); }
      ctx.closePath(); ctx.clip(); pattern(hz[k], k, y0, y1, top); extras(hz[k], k, y0, y1); ctx.restore();
    }
  };
  return S;
}
// pitModel — гурван ханатай ухаас (урдаасаа нээлттэй): хана бүр нэг канвасын u-мужийг авна (текстур тасралтгүй, толин бус)
function pitModel(X, K, G, o = {}) {
  const W = o.W ?? 7, D = o.D ?? 3.6, H = o.H ?? 5, nw = o.nw ?? 3.4, nd = o.nd ?? 1.7, maxD = o.maxD ?? MAXD, at = o.at || [0, 0, 0];
  const L1 = (W - nw) / 2, per = 2 * L1 + 2 * nd + nw, CH = G.low ? 384 : 640, CW = Math.min(2048, Math.round(CH * per / H)), S = painter(CW, CH, maxD, per);
  const tex = new T.CanvasTexture(S.cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
  const wm = new T.MeshStandardMaterial({ map: tex, roughness: 0.95, side: T.DoubleSide }), g = new T.Group(); g.position.set(at[0], at[1], at[2]); K.root.add(g);
  const fz = D / 2, bz = D / 2 - nd, tag = o.tag || "Хөрсний зүсэлт (нүхний хана)";
  const quad = (x0, z0, x1, z1, u0, u1) => { const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute([x0, 0, z0, x1, 0, z1, x1, H, z1, x0, H, z0], 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute([u0, 0, u1, 0, u1, 1, u0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    const m = new T.Mesh(geo, wm); m.receiveShadow = true; X.tag(m, tag); g.add(m); return m; };
  let u = 0; const sg = (l) => { const a = u / per; u += l; return [a, u / per]; }, A1 = sg(L1), A2 = sg(nd), A3 = sg(nw), A4 = sg(nd), A5 = sg(L1), sf = D / per;
  quad(-W / 2, fz, -nw / 2, fz, ...A1); quad(-nw / 2, fz, -nw / 2, bz, ...A2); quad(-nw / 2, bz, nw / 2, bz, ...A3); quad(nw / 2, bz, nw / 2, fz, ...A4); quad(nw / 2, fz, W / 2, fz, ...A5);
  quad(-W / 2, -D / 2, -W / 2, fz, 0, sf); quad(W / 2, fz, W / 2, -D / 2, 1 - sf, 1); quad(W / 2, -D / 2, -W / 2, -D / 2, 0, 1);
  const capM = K.own("#5e7f34", { r: 0.95 }), flM = K.own("#8a7356", { r: 0.95 });
  g.add(X.add(X.box(W, 0.06, D - nd, capM), 0, H, (-D / 2 + bz) / 2)); for (const s of [-1, 1]) g.add(X.add(X.box(L1, 0.06, nd, capM), s * (nw / 2 + L1 / 2), H, (bz + fz) / 2));
  g.add(X.add(X.box(nw, 0.03, nd, flM), 0, 0, (bz + fz) / 2));
  // рулетк (гүний хэмжүүр): 0 — гадарга
  const rc = document.createElement("canvas"); rc.width = 44; rc.height = CH; const r = rc.getContext("2d"); r.fillStyle = "#facc15"; r.fillRect(0, 0, 44, CH); r.fillStyle = "#1f2937";
  r.font = "800 13px Manrope, sans-serif"; for (let cm = 0; cm <= maxD; cm++) { const y = cm / maxD * CH, l = cm % 10 === 0 ? 18 : cm % 5 === 0 ? 12 : 6; r.fillRect(0, y - 0.6, l, 1.2);
    if (cm % 10 === 0 && cm > 0 && cm < maxD) r.fillText(String(cm), 19, y + 4.5); }
  const rt = new T.CanvasTexture(rc); rt.encoding = T.sRGBEncoding; const rw = H * 44 / CH;
  const ruler = new T.Mesh(new T.PlaneGeometry(rw, H), new T.MeshBasicMaterial({ map: rt, toneMapped: false })); ruler.position.set(-nw / 2 + rw / 2 + 0.06, H / 2, bz + 0.012); g.add(ruler);
  X.tag(ruler, "Рулетк — гүн, см (0 = гадарга)");
  return { g, S, at, W, D, H, nw, nd, fz, bz, per, maxD, L1, uB: (A3[0] + A3[1]) / 2 * per, yOf: (d) => H * (1 - d / maxD),
    set(hz, seed) { S.paint(hz, seed); tex.needsUpdate = true; flM.color.copy(X.col(hex3(hz[hz.length - 1].rgb))); }, cap(hex) { capM.color.copy(X.col(hex)); } };
}
// topPts — зүсэлтийн дээд гадарга дээрх цэгүүд (нүхний амсар орохгүй); back — зөвхөн арын зурваст
function topPts(pit, n, R, back) {
  const out = []; for (let g = 0; out.length < n && g < n * 40; g++) { const x = (R() - 0.5) * (pit.W - 0.3), z = (R() - 0.5) * (pit.D - 0.3);
    if (Math.abs(x) < pit.nw / 2 + 0.12 && z > pit.bz - 0.12) continue; if (back && z > pit.bz - 0.45) continue; out.push([pit.at[0] + x, pit.at[1] + pit.H + 0.05, pit.at[2] + z]); }
  return out;
}

/* ======================= лабораторийн багаж ======================= */
function balance(X, K, at, ry = 0) {
  const g = K.group(K.sculpt("gs-bal", (s) => s.rbox(1.9, 0.34, 1.6, 0.07, 0, 0, 0, "#e8ebef").cyl(0.05, 0.05, 0.1, 0, 0.34, -0.12, "#94a3b8", { m: 1 })
    .cyl(0.6, 0.6, 0.035, 0, 0.44, -0.12, "#d4d8de", { m: 1, seg: 32 }).box(0.5, 0.06, 0.1, 0.55, 0.06, 0.79, "#94a3b8")));
  const sc = X.screen(1.0, 0.22, { px: 256, bg: "#0b1f14", fg: "#7dffb2" }); sc.mesh.position.set(-0.25, 0.17, 0.805); g.add(sc.mesh);
  X.tag(g, "Электрон жин (нарийвчлал 0.01 г)"); K.put(g, at[0], at[1], at[2], ry); let last = null; sc.set("0.00 г");
  return { g, top: 0.475, set(s) { s = String(s); if (s !== last) { last = s; sc.set(s); } } };
}
function oven(X, K, at, ry = 0) {
  const g = K.group(K.sculpt("gs-oven", (s) => s.rbox(2.6, 2.3, 2.0, 0.07, 0, 0, 0, "#dfe3e8").box(2.1, 1.8, 0.05, -0.12, 0.22, 1.0, "#c7cdd5")
    .box(0.07, 0.6, 0.1, 0.82, 0.85, 1.06, "#475569", { m: 1 }).box(0.34, 2.2, 0.04, 1.1, 0.05, 1.0, "#9aa4b1").cyl(0.06, 0.06, 0.05, 1.1, 1.5, 1.02, "#1f2937", { rx: Math.PI / 2 })
    .cyl(0.06, 0.06, 0.05, 1.1, 1.2, 1.02, "#1f2937", { rx: Math.PI / 2 })));
  const glow = K.own("#3a2a14", { e: "#f59e0b", ei: 0, op: 0.6 }), win = new T.Mesh(new T.PlaneGeometry(1.3, 0.9), glow); win.position.set(-0.15, 1.15, 1.03); g.add(win);
  const sc = X.screen(0.8, 0.2, { px: 256, bg: "#1a0d05", fg: "#fdba74" }); sc.mesh.position.set(-0.15, 2.13, 1.03); g.add(sc.mesh); sc.set("105 °C");
  X.tag(g, "Хатаах шүүгээ (105 ± 5 °C)"); K.put(g, at[0], at[1], at[2], ry); let last = "";
  return { g, set(on, s) { glow.emissiveIntensity = on ? 0.95 : 0; s = String(s || "105 °C"); if (s !== last) { last = s; sc.set(s); } } };
}
// sieveDisc — шигшүүрийн торны канвас (нүдний тоо n)
function meshTex(n) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.strokeStyle = "rgba(180,160,120,0.95)"; x.lineWidth = 1.4;
  for (let i = 0; i <= n; i++) { const p = i / n * 128; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, 128); x.moveTo(0, p); x.lineTo(128, p); x.stroke(); }
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }
function ring(X, r, h, hex, o = {}) { return X.lathe([[r, 0], [r + (o.t || 0.04), 0], [r + (o.t || 0.04), h], [r, h], [r, 0]], X.mat(hex, { m: o.m ?? 0.75, r: 0.35, side: 2 }), { seg: 40 }); }
// цилиндр дээж авагч (100 см³): металл цагираг + доторх хөрс
function coreRing(X, K, soilHex) {
  const g = new T.Group(), soil = K.own(soilHex || "#6b5440", { r: 0.95 }), s = X.cyl(0.25, 0.25, 0.25, soil, { seg: 28 }); g.add(s, ring(X, 0.25, 0.25, "#9ca3af", { t: 0.025 }));
  return { g, soil, setSoil(hex) { soil.color.copy(X.col(hex)); } };
}

/* ======================= хөрс үүсэх загвар (genesis, horizon) ======================= */
const PM = {
  granite: { n: "Боржин (гранит)", ca: 0, R: 120, wr: 0.8, col: ["10YR", 6, 4], rc: ["10YR", 6, 1], st: "sgl", sk: 0.25 },
  loess: { n: "Лёсс (салхины хурдас)", ca: 2, R: 0, wr: 1.0, col: ["10YR", 7, 3], st: "mass", sk: 0 },
  lime: { n: "Шохойн чулуу", ca: 3, R: 90, wr: 0.9, col: ["10YR", 7, 2], rc: ["2.5Y", 8, 1], st: "mass", sk: 0.3 },
  sand: { n: "Элсэн хурдас", ca: 0, R: 0, wr: 0.7, col: ["10YR", 7, 4], st: "sgl", sk: 0.02 },
  basalt: { n: "Базальт", ca: 0, R: 110, wr: 1.25, col: ["7.5YR", 4, 3], rc: ["5Y", 3, 1], st: "mass", sk: 0.3 },
};
const CL = {
  cold: { n: "Хүйтэн (тундр, цэвдэг)", P: 250, Tm: -6, k: 0.35, L: 0.4, om: 1.6, aF: 0.55 },
  steppe: { n: "Сэрүүн хуурай (хээр)", P: 300, Tm: 1, k: 0.8, L: 0.15, om: 1.0, aF: 1.0 },
  humid: { n: "Сэрүүн чийглэг (ой)", P: 700, Tm: 5, k: 1.0, L: 0.8, om: 0.9, aF: 0.8 },
  tropic: { n: "Халуун чийглэг (тропик)", P: 2000, Tm: 25, k: 2.2, L: 1.0, om: 0.45, aF: 0.4 },
  desert: { n: "Хуурай (цөл)", P: 100, Tm: 6, k: 0.3, L: 0, om: 0.2, aF: 0.35 },
};
const VG = {
  grass: { n: "Өвслөг ургамал (хээр, нуга)", A: 45, O: 1.5, oc: 4.5, rt: 3 },
  conifer: { n: "Шилмүүст ой", A: 8, O: 8, oc: 3, rt: 2 },
  broad: { n: "Навчит ой", A: 18, O: 4, oc: 3, rt: 2 },
  sparse: { n: "Сийрэг бут, ургамал", A: 6, O: 0, oc: 0.8, rt: 1 },
};
const RL = { top: { n: "Оргил, хяр", a: 0.75, b: 0.7, u: 0.06 }, slope: { n: "Хажуу (эгц)", a: 0.55, b: 0.6, u: 0.45 },
  foot: { n: "Бэл (хуримтлал)", a: 1.35, b: 1.1, u: 0.75 }, low: { n: "Хотгор (чийглэг)", a: 1.5, b: 1.0, u: 0.95 } };
const PMK = Object.keys(PM), CLK = Object.keys(CL), VGK = Object.keys(VG), RLK = Object.keys(RL), J0 = { o: 1, a: 1, e: 1, b: 1, r: 1 };
const thick = (hz, f) => hz.reduce((s, h) => s + (f(h.c) ? Math.max(0, Math.min(h.b, MAXD) - h.t) : 0), 0);
function develop(f, t, j = J0) {
  const p = PM[f.pm], c = CL[f.cl], v = VG[f.vg], r = RL[f.rl], k = c.k, fA = 1 - Math.exp(-t * k / 800), fB = 1 - Math.exp(-t * k * p.wr / 5000), fE = 1 - Math.exp(-t * k / 2500);
  const dry = f.cl === "steppe" || f.cl === "desert", sod = f.rl === "low" && dry, wet = f.rl === "low" && !dry;
  const oc = v.oc * c.om * fA * (wet ? 1.4 : 1) * (f.rl === "slope" ? 0.8 : 1);
  const O = v.O * (f.cl === "cold" ? 2 : f.cl === "tropic" ? 0.3 : f.cl === "desert" ? 0.15 : 1) * (wet ? 1.8 : 1) * fA * j.o, A = v.A * c.aF * r.a * fA * j.a;
  const Lc = c.L * (wet ? 0.5 : 1), Ev = f.vg === "conifer" ? 1 : f.vg === "broad" ? 0.35 : 0;
  const E = (Lc >= 0.35 ? Ev * 16 * Lc * (f.pm === "sand" ? 1.4 : f.pm === "granite" ? 1.2 : 0.7) : 0) * fE * j.e + (sod ? 6 * fE : 0);
  let Bk = 0, Bm = 0, bt = "Bw", bs = "blok", bc = ["10YR", 5, 4];
  if (f.cl === "tropic") { bt = "Bo"; Bm = 150; bc = ["2.5YR", 4, 6]; }
  else if (sod) { bt = "Btn"; Bm = 40; bs = "colm"; bc = ["10YR", 3, 3]; Bk = 22; }
  else if (wet) { bt = "Bg"; Bm = 40; bs = "mass"; bc = ["5Y", 5, 2]; }
  else if (f.cl === "humid") { if (f.vg === "conifer" && E > 3) { bt = "Bs"; Bm = 35; bc = ["7.5YR", 4, 6]; } else { bt = "Bt"; Bm = 55; bc = ["7.5YR", 4, 4]; bs = "blok"; } }
  else if (f.cl === "steppe") { Bm = 22; Bk = p.ca ? 38 : 20; }
  else if (f.cl === "desert") { Bm = 0; Bk = 26; }
  else { Bm = 18; bc = ["10YR", 4, 3]; }
  const fb = fB * r.b * j.b * (f.pm === "sand" ? 0.7 : 1), B = Bm * fb; Bk *= fb;
  let Rt = p.R ? p.R * (0.25 + 0.75 * fB) * (f.rl === "top" || f.rl === "slope" ? 0.85 : 1.1) * j.r * (f.cl === "tropic" ? 3 : 1) : 0;
  const hz = [], add = (c0, th, col, st, o = {}) => { if (!(th >= 1)) return; const tp = hz.length ? hz[hz.length - 1].b : 0;
    hz.push(Object.assign({ c: c0, t: tp, b: tp + th, col, st, bd: "c", bs: "s", rt: 0, sk: 0, ca: 0, mot: 0 }, o)); };
  const shp = f.cl === "steppe" ? "w" : f.vg === "conifer" ? "i" : "s";
  add("O", O, wet || f.cl === "cold" ? ["10YR", 2, 1] : ["7.5YR", 2, 2], "litt", { bd: "a", rt: v.rt });
  add("A", A, [f.cl === "tropic" ? "7.5YR" : "10YR", clamp(Math.round(5.6 - 0.85 * oc), 2, 6), f.cl === "desert" ? 3 : oc > 3 ? 1 : 2],
    f.cl === "desert" ? "plat" : f.vg === "grass" ? "gran" : "crum", { bd: f.vg === "grass" ? "g" : "c", bs: shp, rt: v.rt, ca: f.cl === "desert" ? 1 : 0 });
  add("E", E, ["10YR", clamp(Math.round(5 + 2 * fE), 5, 7), fE > 0.6 ? 1 : 2], "plat", { bd: "a", bs: "w", rt: Math.max(0, v.rt - 1) });
  add(bt, B, bc, bs, { bd: bt === "Bs" || bt === "Btn" ? "c" : "g", bs: shp === "i" ? "w" : shp, rt: 1, mot: bt === "Bg" ? 0.8 : 0, ca: bt === "Btn" ? 1 : 0 });
  add("Bk", Bk, ["10YR", 6, 3], f.cl === "steppe" ? "pris" : "blok", { bd: "g", rt: f.cl === "steppe" ? 1 : 0, ca: 3 });
  let z = hz.length ? hz[hz.length - 1].b : 0;
  if (Rt && z > Rt - 3) { const cut = Rt - 3; for (const h of hz) { h.b = Math.min(h.b, cut); h.t = Math.min(h.t, cut); } while (hz.length && hz[hz.length - 1].b - hz[hz.length - 1].t < 1) hz.pop();
    z = hz.length ? hz[hz.length - 1].b : 0; }
  const cb = Rt && Rt < MAXD + 10 ? Rt : MAXD + 10, cc = dry && Bk > 0 ? 1 : 0;
  add(wet ? "Cg" : p.ca >= 2 || cc ? "Ck" : "C", cb - z, wet ? ["5Y", 6, 1] : p.col, p.st, { bd: Rt ? "a" : "g", sk: p.sk, ca: p.ca >= 2 ? 2 : cc, mot: wet ? 0.5 : 0 });
  if (Rt && Rt < MAXD + 10) add("R", MAXD + 20 - Rt, p.rc, "rock", { bd: "a" });
  const OA = thick(hz, (c0) => c0 === "O" || c0 === "A"), Et = thick(hz, (c0) => c0 === "E"), Bt = thick(hz, (c0) => c0[0] === "B"), sol = thick(hz, (c0) => "AEB".includes(c0[0]));
  return { hz, OA, A: thick(hz, (c0) => c0 === "A"), E: Et, B: Bt, sol, oc, Rt: Rt && Rt < 400 ? Rt : 0, name: soilName(f, t, OA, Bt, Et, Rt, sod, wet, oc) };
}
function soilName(f, t, OA, B, E, Rt, sod, wet, oc) {
  if (t < 300 || (OA < 4 && B < 4)) return ["Залуу хөрс", "регосол"];
  if (Rt && Rt < 35) return ["Нимгэн чулуурхаг хөрс", "лептосол"];
  if (f.cl === "tropic") return ["Улаан ферраллит хөрс", "ферралсол"];
  if (sod) return ["Солонец (натрижсан)", "солонец"];
  if (wet) return f.cl === "cold" ? ["Тундрын глей хөрс", "глейсол, криосол"] : ["Нугын глей хөрс", "глейсол"];
  if (f.cl === "desert") return ["Цөлийн саарал хүрэн хөрс", "калцисол"];
  if (f.vg === "conifer" && E >= 4) return ["Подзол хөрс", "подзол"];
  if (f.cl === "humid") return ["Саарал ойн хөрс", "лювисол"];
  if (f.cl === "steppe") return OA >= 30 && oc >= 3.5 ? ["Хар шороон хөрс", "черноземь"] : ["Хүрэн хөрс", "каштаноземь"];
  if (f.cl === "cold") return ["Уулын тундрын хөрс", "криосол"];
  return ["Хүрэн ойн хөрс", "камбисол"];
}
const seqOf = (hz) => hz.filter((h) => h.t < MAXD).map((h) => h.c).join("–");

const M = {};
const sh = (s) => String(s).split(" (")[0];

/* ======================= genesis — хөрс үүсгэгч хүчин зүйл, хугацаа ======================= */
M.genesis = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = G.low, st = { seed: seed0(), log: [], est: 0, play: 0 };
  const pit = pitModel(X, K, G, { at: [1.5, 0, -0.7], W: 7, D: 3.6, H: 5, nw: 3.4, nd: 1.7, tag: "Хөрсний зүсэлт — профиль хүчин зүйл, хугацаагаар хөгжинө" });
  const cg = GK.grid(49, 21, 0, 25), CC = [[176, 172, 110], [146, 152, 84], [98, 134, 64], [74, 116, 88]];
  for (let j = 0; j < 21; j++) for (let i = 0; i < 49; i++) { const u = i / 48, v = j / 20;
    cg.a[j * 49 + i] = 1000 + 130 * (1 - sstep(0.1, 0.86, u)) - 15 * Math.exp(-(((u - 0.96) / 0.07) ** 2)) + 3 * Math.sin(v * 4.4 + u * 2); }
  const cat = G.terrain(cg, { size: 4.6, hx: 3, at: [-5.7, 0, -0.5], sea: 987, color: (z, i) => { const u = i / 48; return CC[u < 0.18 ? 0 : u < 0.62 ? 1 : u < 0.86 ? 2 : 3]; },
    tag: "Катена: оргил → хажуу → бэл → хотгор (зүсэлтийн байрлал)" });
  cat.g.updateMatrixWorld(true); // c2w нь localToWorld — анхны кадраас өмнө matrixWorld шинэчлэгдээгүй байдаг
  const pin = cat.mark(3, 10, "#ef4444", 1.3), lPin = K.label("Зүсэлт", [0, 0, 0], { wide: true });
  const R0 = rx(hash(7, 31)), PT = { tree: topPts(pit, 8, R0, true), grass: topPts(pit, 170, R0, false) }, catP = [];
  while (catP.length < 70) { const i = Math.round(1 + R0() * 41), j = Math.round(2 + R0() * 16), v = cat.c2w(i, j, 0); catP.push([v.x, v.y, v.z]); }
  const TM = { grass: G.trees(230, { kind: "grass", scale: 1.6 }), conifer: G.trees(14, { kind: "conifer", scale: 2.1 }), broad: G.trees(12, { kind: "broad", scale: 2.0 }),
    shrub: G.trees(22, { kind: "shrub", scale: 1.5 }), saxaul: G.trees(22, { kind: "saxaul", scale: 1.5 }) };
  const VK = { grass: [["grass", 160, 60]], conifer: [["conifer", 8, 6], ["grass", 40, 16]], broad: [["broad", 7, 5], ["grass", 60, 20]], sparse: [["shrub", 12, 9], ["grass", 12, 8]] };
  const rain = G.parts(LOW ? 120 : 280, { size: 0.07, color: "#93c5fd" }), RN = rain.n, rp = new Float32Array(RN * 3), Rr = rx(hash(5, 9));
  for (let i = 0; i < RN; i++) { rp[i * 3] = pit.at[0] + (Rr() - 0.5) * pit.W; rp[i * 3 + 1] = pit.H + 0.3 + Rr() * 3.6; rp[i * 3 + 2] = pit.at[2] + (Rr() - 0.5) * pit.D; }
  const clouds = G.cloud(3, { at: [pit.at[0], 0, -1.5], spread: 3.5, y: 6.8 }), CLP = [[pit.at[0] - 2.2, 7.0, -2.6, 1.0], [pit.at[0] + 1.8, 7.3, -2.2, 0.85], [-4.8, 6.5, -2.4, 0.9]];
  const labs = Array.from({ length: 7 }, () => K.label("", [0, 0, 0]));
  let prof = null, tgt = null, nRain = 0, snow = false, acc = 0, pd = 0, dirty = false;
  const fac = () => ({ pm: P.pm, cl: P.cl, vg: P.vg, rl: P.rl });
  function mkTarget() {
    const COMBO = [["loess", "steppe", "grass", "top"], ["granite", "humid", "conifer", "slope"], ["loess", "humid", "broad", "top"], ["sand", "desert", "sparse", "top"],
      ["basalt", "tropic", "broad", "top"], ["loess", "steppe", "grass", "low"], ["lime", "humid", "grass", "foot"], ["granite", "cold", "grass", "low"],
      ["granite", "steppe", "grass", "slope"], ["sand", "humid", "conifer", "top"]];
    const R = rx(hash(st.seed, 11)), c = R.pick(COMBO), f = { pm: c[0], cl: c[1], vg: c[2], rl: c[3] }, tB = 5000 / (CL[f.cl].k * PM[f.pm].wr);
    let age = R.int(15, 120) * 100; if (1 - Math.exp(-age / tB) > 0.85) age = clamp(Math.round(tB * (0.5 + 1.2 * R()) / 100) * 100, 800, 20000);
    const j = { o: 1 + 0.06 * R.g(), a: 1 + 0.05 * R.g(), e: 1 + 0.05 * R.g(), b: 1 + 0.05 * R.g(), r: 1 }, d = develop(f, age, j);
    return { f, age, no: 100 + (st.seed % 900), oa: d.OA * (1 + 0.03 * R.g()), sol: d.sol * (1 + 0.03 * R.g()), seq: seqOf(d.hz) };
  }
  function card() {
    const t = tgt, f = t.f; K.ui(`<p style="margin:0 0 4px"><b>Хээрийн дээж №${t.no}</b> — насыг тогтоох профиль:</p><p style="margin:0 0 4px">Эх чулуулаг: ${esc(PM[f.pm].n)}; уур амьсгал: ` +
      `${esc(CL[f.cl].n)}; ургамал: ${esc(VG[f.vg].n)}; гадарга: ${esc(RL[f.rl].n)}.</p><p style="margin:0">Хэмжсэн: O + A = <b>${nf(t.oa, 0)} см</b>, солум = <b>${nf(t.sol, 0)} см</b>; ` +
      `үе: ${esc(t.seq)}.${st.est ? ` Таны тогтоосон нас: <b>${nfi(st.est)} жил</b>.` : ""}</p>`);
  }
  function vegApply() {
    const vg = P.vg, cl = P.cl, tint = { desert: 0.75, steppe: 0.4, cold: -0.25, humid: 0, tropic: -0.1 }[cl] || 0;
    for (const m of Object.values(TM)) for (let i = 0; i < m.count; i++) m.hide(i);
    for (const [kd0, np, nc] of VK[vg] || VK.grass) { const kd = kd0 === "shrub" && cl === "desert" ? "saxaul" : kd0, m = TM[kd], src = kd === "conifer" || kd === "broad" ? PT.tree : PT.grass,
      of = kd0 === "shrub" ? 90 : 0;
      for (let i = 0; i < np; i++) { const p = src[(i + of) % src.length]; m.set(i, p[0], p[1], p[2], 0.8 + 0.4 * hh(3, i, 1), tint); }
      for (let i = 0; i < nc; i++) { const p = catP[(i * 7 + of) % catP.length]; m.set(np + i, p[0], p[1], p[2], 0.55 + 0.3 * hh(4, i, 2), tint); } }
    pit.cap(vg === "grass" ? (cl === "desert" ? "#a99a62" : "#5e7f34") : vg === "sparse" ? (cl === "desert" ? "#c7ab7d" : "#9c8a5c") : vg === "conifer" ? "#5b4426" : "#5d4a2c");
    nRain = Math.round(RN * ({ cold: 0.5, steppe: 0.22, humid: 0.7, tropic: 1, desert: 0 }[cl] ?? 0)); snow = cl === "cold";
    for (let i = 0; i < RN; i++) { rain.col(i, snow ? "#f8fafc" : "#93c5fd"); if (i >= nRain) rain.hide(i); } rain.flush();
    const nc = { cold: 3, steppe: 1, humid: 3, tropic: 3, desert: 0 }[cl] ?? 0; CLP.forEach((c, i) => (i < nc ? clouds.set(i, c[0], c[1], c[2], c[3]) : clouds.hide(i)));
    const u = RL[P.rl].u, i = Math.round(u * 48); cat.place(pin, i, 10); const v = cat.c2w(i, 10, 1.25); lPin.at([v.x, v.y, v.z]);
  }
  function curve() { const F = fac(), s = [[], [], [], []]; for (let q = 0; q <= 50; q++) { const t = q * 400, d = develop(F, t); s[0].push([t, +d.OA.toFixed(2)]); s[1].push([t, +d.E.toFixed(2)]);
    s[2].push([t, +d.B.toFixed(2)]); s[3].push([t, +d.sol.toFixed(2)]); } s.forEach((p, i) => X.plotSet(i, p)); }
  function labels() {
    const hz = prof.hz; labs.forEach((l, i) => { const h = hz[i], b = h ? Math.min(h.b, MAXD) : 0; if (!h || b - h.t < (SM ? 15 : 7)) { l.show(false); return; }
      l.set(h.c).at([pit.at[0] + pit.W / 2 + 0.28, pit.yOf((h.t + b) / 2), pit.at[2] + pit.fz]).show(true); });
  }
  function upd(now) {
    prof = develop(fac(), +P.age); labels(); X.chartCfg({ lines: [{ x: +P.age, n: "одоо", c: "#dc2626" }] });
    if (now) { pit.set(prof.hz, st.seed); dirty = false; } else dirty = true;
  }
  function factors() { vegApply(); curve(); upd(true); }
  function playBtn() { X.act("play", { n: st.play ? "Зогсоох" : "Хугацааг тоглуулах", icon: st.play ? "pause" : "play", on: !!st.play }); }
  function score() {
    const Lg = st.log, by = {}; for (const r of Lg) (by[r.slice(0, 4).join("|")] ||= new Set()).add(r[4]);
    const chron = Math.max(0, ...Object.values(by).map((s) => s.size)), dist = (i) => new Set(Lg.map((r) => r[i])).size;
    const c1 = chron >= 4, c2 = dist(1) >= 2, c3 = dist(0) >= 2, c4 = dist(2) >= 2, c5 = dist(3) >= 2, er = st.est ? Math.abs(st.est - tgt.age) / tgt.age : NaN;
    const p6 = er <= 0.15 ? 30 : er <= 0.35 ? 15 : 0, sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 10 : 0) + (c4 ? 10 : 0) + (c5 ? 10 : 0) + p6;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хронодараалал: нэг хүчин зүйлийн хослолд ${chron} өөр хугацаагаар бүртгэсэн (≥ 4, 25)<br>` +
      `${ok(c2)} Уур амьсгал ${dist(1)} төрөл (≥ 2, 15) · ${ok(c3)} эх чулуулаг ${dist(0)} (≥ 2, 10) · ${ok(c4)} ургамал ${dist(2)} (≥ 2, 10) · ${ok(c5)} гадарга ${dist(3)} (≥ 2, 10)<br>` +
      `${ok(p6 === 30)} Хээрийн дээж №${tgt.no}-ийн нас (30): ` + (st.est ? `таны ${nfi(st.est)} жил, жинхэнэ ${nfi(tgt.age)} жил — алдаа ${nf(er * 100, 0)} % (≤ 15 % бүтэн, ≤ 35 % хагас оноо)` :
      "тогтоогоогүй") + `<br>Лавлах: A үе хэдэн зуун жилд, B үе мянга мянган жилд тогтворжино (сургалтын загвар: τ<sub>A</sub> ≈ 800/k, τ<sub>B</sub> ≈ 5000/(k·w) жил).`);
    X.step(5);
  }
  return {
    title: "Хөрс үүсгэгч хүчин зүйл: профиль хугацаагаар хөгжих нь",
    goal: "Хөрс үүсгэгч таван хүчин зүйл — <b>эх чулуулаг, уур амьсгал, амьд организм, гадарга, хугацаа</b>-г өөрчилж, хөрсний зүсэлтэд O, A, E, B, C, R үе хэрхэн үүсч, " +
      "зузаарч байгааг ажиглах; хронодараалал ба катенаар харьцуулж, хээрийн профилийн <b>насыг</b> загвартай тааруулан тогтоох.",
    kit: ["Хөрсний зүсэлтийн 3D загвар (0–160 см)", "Катена (оргилоос хотгор хүртэлх хажуу)", "Хугацааны гулсуур, тоглуулагч (0–20 000 жил)", "Үеийн зузааны график", "Хээрийн дээжийн карт"],
    theory: "<b>Докучаев–Женни:</b> хөрс S = f(cl, o, r, p, t) — уур амьсгал, организм, гадарга, эх чулуулаг, хугацааны функц.<br>" +
      "<b>Үйл явц:</b> ялзмагжилт (A), угаагдал ба шавар шилжилт (E → Bt), подзолжилт (E → Bs: Fe, Al-ийн хүчиллэг шилжилт), карбонатжилт (Bk — гүн нь хур тунадасаар), " +
      "глейжилт (Bg — ус ханаж ангижрал), ферраллитжилт (Bo — халуун чийглэгт хүчтэй өгөршил), натрижилт (Btn — баганан бүтэц).<br>" +
      "<b>Хугацаа:</b> x(t) = x<sub>∞</sub>·(1 − e<sup>−t/τ</sup>); τ<sub>A</sub> ≈ 800/k, τ<sub>B</sub> ≈ 5000/(k·w) жил (k — уур амьсгалын хурд, w — чулуулгийн өгөршил) — сургалтын утга.<br>" +
      "<b>Катена:</b> оргил, хажууд элэгдэл (нимгэн профиль), бэлд хуримтлал (зузаан A), хотгорт чийг — глей эсвэл хуурай бүсэд солонец. Хөрсний нэр ойролцоо, хаалтанд WRB.",
    safety: "Хээрийн зүсэлт: 1.2 м-ээс гүн нүхний ханыг шатлах эсвэл бэхэлж нурахаас сэргийлнэ; ухахаас өмнө газар доорх кабель, шугамыг шалгана; ганцаар бүү ажилла. " +
      "Ажлын дараа нүхийг дарж, өнгөн хөрсийг дээр нь буцааж тавина. Загвар нь сургалтын — бодит хөрсний насыг радионүүрстөрөгч, OSL зэрэг аргаар тогтооно.",
    steps: ["Эх чулуулаг, уур амьсгал, ургамал, гадаргыг сонгож зүсэлтийг ажиглана.", "«Хугацааг тоглуулах» эсвэл гулсуураар 0 → 20 000 жилд профиль хөгжихийг харна.",
      "Нэг хослолд 4-өөс доошгүй хугацаагаар «Хэмжилт бүртгэх» (хронодараалал).", "Уур амьсгал, эх чулуулаг, ургамал, гадаргыг ээлжлэн сольж харьцуулна (катена).",
      "Хээрийн дээжийн хүчин зүйлийг тохируулж, зузааныг тааруулан «Насыг тогтоох».", "«Дүгнэлт» — оноо, харьцуулалт."],
    params: [
      { k: "pm", n: "Эх чулуулаг", opts: PMK.map((k) => [k, PM[k].n]), v: "loess" },
      { k: "cl", n: "Уур амьсгал", opts: CLK.map((k) => [k, CL[k].n]), v: "steppe" },
      { k: "vg", n: "Ургамал, амьд организм", opts: VGK.map((k) => [k, VG[k].n]), v: "grass" },
      { k: "rl", n: "Гадарга (катена дахь байрлал)", opts: RLK.map((k) => [k, RL[k].n]), v: "top" },
      { k: "age", n: "Хугацаа", u: "жил", min: 0, max: 20000, step: 100, v: 6000 },
    ],
    actions: [{ k: "play", n: "Хугацааг тоглуулах", icon: "play" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "est", n: "Насыг тогтоох", icon: "target" },
      { k: "new", n: "Шинэ хээрийн дээж", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, жил", y: "Зузаан, см", type: "line", series: [{ n: "O + A", c: "#3f2a1d" }, { n: "E", c: "#a3a3a3" }, { n: "B", c: "#c2410c" }, { n: "Солум", c: "#2563eb" }] },
    cols: ["Эх чулуулаг", "Уур амьсгал", "Ургамал", "Гадарга", "t, жил", "O + A, см", "E, см", "B, см", "Солум, см", "Хөрс"],
    view: K.view({ w: 15.5, h: 8.6, target: [-0.4, SM ? 3.2 : 2.6, 0], dir: [0.08, 0.5, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.est = 0; st.play = 0; X.clearRows(); X.result(null); tgt = mkTarget(); card(); playBtn(); factors(); },
    onParam(k) { if (k === "age") { st.ageF = +P.age; upd(true); X.step(1); } else { factors(); X.step(0); if (new Set(st.log.map((r) => r[1])).size >= 2) X.step(3); } },
    onAction(k) {
      if (k === "play") { if (!st.play && +P.age >= 20000) X.setParam("age", 0); st.play = st.play ? 0 : 1; st.ageF = +P.age; playBtn(); }
      else if (k === "rec") { const d = prof; X.row([sh(PM[P.pm].n), sh(CL[P.cl].n), sh(VG[P.vg].n), sh(RL[P.rl].n), nfi(+P.age), nf(d.OA, 0), nf(d.E, 0), nf(d.B, 0), nf(d.sol, 0), d.name[0]]);
        st.log.push([P.pm, P.cl, P.vg, P.rl, Math.round(+P.age)]); if (st.log.length > 60) st.log.shift(); X.step(2); if (new Set(st.log.map((r) => r[1])).size >= 2) X.step(3);
        X.note(`Бүртгэв: ${nfi(+P.age)} жил — ${d.name[0]}`); }
      else if (k === "est") { const f = fac(), t = tgt.f; if (f.pm !== t.pm || f.cl !== t.cl || f.vg !== t.vg || f.rl !== t.rl) { X.note("Эхлээд 4 хүчин зүйлийг хээрийн дээжтэй ижил тохируулна уу", true); return; }
        st.est = Math.round(+P.age); card(); X.note(`Тогтоосон нас: ${nfi(st.est)} жил`); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.est = 0; tgt = mkTarget(); card(); X.note("Шинэ хээрийн дээж"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05);
      for (let i = 0; i < nRain; i++) { let y = rp[i * 3 + 1] - (snow ? 0.9 : 7) * dt; if (y < pit.H + 0.1) y = pit.H + 3.9; rp[i * 3 + 1] = y;
        rain.set(i, rp[i * 3] + (snow ? Math.sin(t * 1.3 + i) * 0.12 : 0), y, rp[i * 3 + 2]); } if (nRain) rain.flush();
      if (st.play) { let a = (st.ageF ?? +P.age) + 1500 * dt; if (a >= 20000) { a = 20000; st.play = 0; playBtn(); } st.ageF = a; acc += dt;
        if (acc >= 0.12 || !st.play) { acc = 0; X.setParam("age", Math.round(a / 100) * 100); upd(false); X.step(1); } }
      if (dirty && (pd += dt) >= 0.25) { pd = 0; dirty = false; pit.set(prof.hz, st.seed); }
    },
    read: () => { const d = prof; return [["Хугацаа", nfi(+P.age), "жил"], ["Хөрс", `${d.name[0]} (${d.name[1]})`], ["Үеийн дараалал", seqOf(d.hz)], ["O + A үеийн зузаан", nf(d.OA, 0), "см"],
      ["Солумын гүн (A + E + B)", nf(d.sol, 0), "см"], ["Органик нүүрстөрөгч (A үе)", nf(d.A >= 1 ? d.oc : 0, 1), "%"],
      ["Үндсэн чулуулгийн гүн", d.Rt && d.Rt < MAXD ? nf(d.Rt, 0) : "> 160", "см"]]; },
    busy: () => !!st.play,
    snap: () => pack({ seed: st.seed, log: st.log, est: st.est, play: st.play }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [oneOf(r[0], PMK, "loess"), oneOf(r[1], CLK, "steppe"), oneOf(r[2], VGK, "grass"),
        oneOf(r[3], RLK, "top"), Math.round(num(r[4], 0, 20000, 0))]);
      st.est = Math.round(num(s.est, 0, 20000, 0)); st.play = s.play ? 1 : 0; st.ageF = +P.age; if (sd !== st.seed) { st.seed = sd; tgt = mkTarget(); }
      card(); playBtn(); factors();
    },
    dispose() {},
  };
};

/* ======================= horizon — үе давхаргыг тодорхойлж бичих ======================= */
M.horizon = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), marks: [], desc: [], hcl: [] };
  const SITES = [["loess", "steppe", "grass", "top"], ["granite", "humid", "conifer", "slope"], ["loess", "humid", "broad", "top"], ["sand", "desert", "sparse", "top"],
    ["basalt", "tropic", "broad", "top"], ["loess", "steppe", "grass", "low"], ["lime", "humid", "grass", "foot"], ["granite", "cold", "grass", "low"]];
  const CODES = ["O", "A", "E", "Bw", "Bt", "Bs", "Bk", "Btn", "Bo", "Bg", "C", "Ck", "Cg", "R"], TOL = { a: 3, c: 5, g: 9, d: 15 };
  const pit = pitModel(X, K, G, { at: [-1.6, 0, -0.6], W: 7, D: 3.6, H: 5.2, nw: 3.8, nd: 1.8, tag: "Хөрсний зүсэлтийн хана — хээ, өнгө, хилийг ажиглана" });
  const R0 = rx(hash(9, 4)), grass = G.trees(110, { kind: "grass", scale: 1.5 }); topPts(pit, 110, R0, false).forEach((p, i) => grass.set(i, p[0], p[1], p[2], 0.8 + 0.4 * R0(), 0.3));
  const bz = pit.at[2] + pit.bz, knife = K.group(K.sculpt("gs-knife", (s) => s.box(0.09, 0.04, 0.62, 0, -0.02, -0.28, "#d6dbe1", { m: 1 })
    .cyl(0.055, 0.055, 0.55, 0, 0, 0.02, "#7c2d12", { rx: Math.PI / 2 }).box(0.16, 0.08, 0.04, 0, -0.04, 0.02, "#334155", { m: 1 })));
  K.put(knife, pit.at[0] + 0.35, 2, bz + 0.3); X.tag(knife, "Хөрсний хутга — гүнийг гулсуураар");
  const lineM = K.own("#facc15", { e: "#facc15", ei: 0.8, op: 0.8 }), dline = K.put(X.box(pit.nw - 0.5, 0.016, 0.02, lineM), pit.at[0] + 0.1, 2, bz + 0.012);
  const pins = Array.from({ length: 10 }, () => { const p = K.group(K.sculpt("gs-pin", (s) => s.cyl(0.012, 0.012, 0.24, 0, 0, 0, "#e5e7eb", { rx: Math.PI / 2, m: 1 }).sph(0.05, 0, 0, 0.26, "#ef4444")));
    K.put(p, pit.at[0] + pit.nw / 2 - 0.25, 1, bz); p.visible = false; return p; });
  const bub = G.parts(48, { size: 0.045, color: "#f8fafc" }), bubR = rx(hash(3, 3)); let bubT = 0, bubN = 0;
  const lbl = K.label("", [0, 0, 0], { cls: "hot" });
  let prof = null, hz = null;
  const uK = pit.uB + 0.35, dK = () => clamp(+P.d, 0, MAXD - 1);
  const atK = () => pit.S.at(dK(), uK), labK = () => pit.S.lab(dK(), uK), chip = () => [P.pg, +P.mv, +P.mc];
  const bndK = () => hz.slice(0, -1).map((h, k) => pit.S.bnd(k, uK)).filter((b) => b < MAXD - 2);
  const board = K.board({ w: 4.6, h: 3.4, at: [4.7, 0, 0.5], ry: -0.42, y: 0.75, title: "Лупа ба Мунселлийн өнгөний хуудас", draw: drawBoard });
  function drawBoard(c, W, H) {
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); if (!hz) return; const d = dK(), S = pit.S, cx = 175, cy = 245, R = 150;
    tx(c, `Лупа: ${nf(d, 0)} см`, 24, 40, { s: 30, w: 800, c: "#1e3a8a" });
    if (S.hz.length) { const sx = uK / pit.per * S.cw, sy = d * S.pxcm, sz = 22 * S.pxcm; c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
      c.drawImage(S.cv, sx - sz / 2, sy - sz / 2, sz, sz, cx - R, cy - R, 2 * R, 2 * R); c.restore(); }
    c.lineWidth = 10; c.strokeStyle = "#334155"; c.beginPath(); c.arc(cx, cy, R + 4, 0, TAU); c.stroke(); c.lineWidth = 2; c.strokeStyle = "rgba(250,204,21,.9)";
    c.beginPath(); c.moveTo(cx - 20, cy); c.lineTo(cx + 20, cy); c.moveTo(cx, cy - 20); c.lineTo(cx, cy + 20); c.stroke();
    const sl = labK(), sr = l2rgb(sl[0], sl[1], sl[2], [0, 0, 0]), ch = chip(), cr = munHex(ch), e = dE(sl, lab(...ch));
    c.fillStyle = hex3(sr); c.fillRect(24, 430, 145, 110); c.fillStyle = cr; c.fillRect(181, 430, 145, 110); c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(24, 430, 302, 110);
    tx(c, "Хөрс", 96, 560, { s: 24, a: "center", c: "#334155" }); tx(c, munTxt(ch), 253, 560, { s: 24, a: "center", c: "#334155" });
    tx(c, `ΔE = ${nf(e, 1)}`, 175, 610, { s: 34, w: 800, a: "center", c: e <= 4 ? "#15803d" : e <= 8 ? "#b45309" : "#b91c1c" });
    const x0 = 370, y0 = 70, cw = (W - x0 - 20) / 8, rh = (H - y0 - 64) / 7; tx(c, `Хуудас ${P.pg} — утга ↑, хурц →`, x0, 40, { s: 28, w: 800, c: "#1e3a8a", max: W - x0 - 20 });
    for (let v = 8; v >= 2; v--) for (let cc = 1; cc <= 8; cc++) { const x = x0 + (cc - 1) * cw, y = y0 + (8 - v) * rh; c.fillStyle = munHex([P.pg, v, cc]); c.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      if (v === ch[1] && cc === ch[2]) { c.lineWidth = 6; c.strokeStyle = "#facc15"; c.strokeRect(x + 1, y + 1, cw - 2, rh - 2); c.lineWidth = 2; c.strokeStyle = "#0f172a"; c.strokeRect(x - 2, y - 2, cw + 4, rh + 4); } }
    for (let v = 8; v >= 2; v--) tx(c, String(v), x0 - 12, y0 + (8 - v + 0.5) * rh, { s: 22, a: "right", c: "#475569" });
    for (let cc = 1; cc <= 8; cc++) tx(c, String(cc), x0 + (cc - 0.5) * cw, H - 40, { s: 22, a: "center", c: "#475569" });
  }
  function build() {
    const R = rx(hash(st.seed, 21)), s = R.pick(SITES), f = { pm: s[0], cl: s[1], vg: s[2], rl: s[3] }, j = { o: 0.9 + 0.3 * R(), a: 0.85 + 0.3 * R(), e: 0.85 + 0.3 * R(), b: 0.85 + 0.3 * R(), r: 0.9 + 0.2 * R() };
    prof = develop(f, R.int(80, 160) * 100, j); hz = prof.hz;
    for (const h of hz) { if (h.c === "R" || R() < 0.5) continue; const dv = R() < 0.5 ? -1 : 1; h.col = [h.col[0], clamp(h.col[1] + (R() < 0.4 ? dv : 0), 2, 8), clamp(h.col[2] + (R() < 0.3 ? -dv : 0), 1, 8)]; }
    pit.set(hz, st.seed); pit.cap(f.vg === "grass" ? "#5e7f34" : f.cl === "desert" ? "#c7ab7d" : f.vg === "sparse" ? "#9c8a5c" : "#5b4426"); probe();
  }
  function probe() {
    const d = dK(), y = pit.yOf(d); knife.position.y = y; dline.position.y = y - 0.008; board.dirty();
    lbl.set(`${nf(d, 0)} см · ΔE ${nf(dE(labK(), lab(...chip())), 1)}`).at([pit.at[0] - 0.6, y + 0.32, bz + 0.5]);
    const ms = st.marks.slice().sort((a, b) => a - b); pins.forEach((p, i) => { const m = ms[i]; p.visible = m != null; if (m != null) p.position.y = pit.yOf(m); });
  }
  const hclAt = (d) => { const r = st.hcl.filter((q) => Math.abs(q[0] - d) <= 3).pop(); return r ? HCL[r[1]] : "туршаагүй"; };
  function interval(d) { const ms = st.marks.slice().sort((a, b) => a - b); let t = 0, b = MAXD; for (const m of ms) { if (m <= d) t = m; else { b = m; break; } } return [t, b]; }
  function score() {
    const tb = bndK(), types = hz.map((h) => h.bd); let mb = 0; tb.forEach((b, k) => { if (st.marks.some((m) => Math.abs(m - b) <= (TOL[types[k]] || 5))) mb++; });
    const vis = hz.map((h, i) => i).filter((i) => (i ? tb[i - 1] ?? MAXD : 0) < MAXD - 2), rowsH = [];
    let sc0 = 0, sc1 = 0, sc2 = 0, nd = 0;
    for (const i of vis) { const h = hz[i], ds = st.desc.filter((q) => q.i === i).pop(); const top = i ? tb[i - 1] : 0, bot = i < tb.length ? tb[i] : MAXD;
      if (ds) { nd++; const a = ds.code === h.c ? 1 : ds.code[0] === h.c[0] ? 0.5 : 0, e = dE(lab(ds.pg, ds.v, ds.ch), h.lab), b = e <= 4 ? 1 : e <= 8 ? 0.5 : 0, s2 = ds.s === h.st ? 1 : 0;
        sc0 += a; sc1 += b; sc2 += s2; rowsH.push(`<tr><td>${esc(h.c)}</td><td>${nf(top, 0)}–${nf(bot, 0)}</td><td>${munTxt(h.col)}</td><td>${esc(ST[h.st])}</td><td>${ok(a === 1)} ${esc(ds.code)} · ` +
          `${ok(b === 1)} ΔE ${nf(e, 1)} · ${ok(s2)} ${esc(ST[ds.s] || "")}</td></tr>`); }
      else rowsH.push(`<tr><td>${esc(h.c)}</td><td>${nf(top, 0)}–${nf(bot, 0)}</td><td>${munTxt(h.col)}</td><td>${esc(ST[h.st])}</td><td>✗ бичээгүй</td></tr>`); }
    const n = vis.length || 1, extra = Math.max(0, st.marks.length - tb.length - 2);
    const p1 = Math.max(0, Math.round(30 * mb / (tb.length || 1)) - 5 * extra), p2 = Math.round(25 * sc0 / n), p3 = Math.round(20 * sc1 / n), p4 = Math.round(15 * sc2 / n), p5 = nd >= n ? 10 : Math.round(10 * nd / n);
    const sc = p1 + p2 + p3 + p4 + p5;
    X.result(`<b>Дүгнэлт — ${sc}/100</b> · хөрс: ${esc(prof.name[0])} (${esc(prof.name[1])})<br>${ok(mb === tb.length)} Хил: ${mb}/${tb.length} зөв (хурц ±3, тод ±5, аажим ±9, бүдэг ±15 см; ` +
      `илүү тэмдэглэгээ ${extra}) — ${p1}/30<br>${ok(p2 >= 20)} Үеийн тэмдэг — ${p2}/25 · ${ok(p3 >= 16)} Өнгө (ΔE ≤ 4) — ${p3}/20 · ${ok(p4 >= 12)} Бүтэц — ${p4}/15 · ${ok(nd >= n)} ` +
      `${nd}/${vis.length} үеийг бичсэн — ${p5}/10<table><tr><th>Үе</th><th>Гүн, см</th><th>Мунселл</th><th>Бүтэц</th><th>Таны тодорхойлолт</th></tr>${rowsH.join("")}</table>`);
    X.step(5);
  }
  return {
    title: "Хөрсний үе давхарга: зүсэлтийг тодорхойлж бичих",
    goal: "Хөрсний зүсэлтийн ханан дээр <b>O, A, E, B, C, R</b> үеийн хилийг хутга, рулеткаар тэмдэглэж, үе бүрийн <b>өнгө</b>-ийг Мунселлийн хуудсаар (ΔE), <b>бүтэц</b>-ийг лупагаар, " +
      "карбонатыг 10 %-ийн HCl-ээр тодорхойлж, зузаан ба хилийн шинжтэй <b>профилийн бичлэг</b> хөтлөх.",
    kit: ["Хөрсний зүсэлт (0–160 см)", "Хөрсний хутга, рулетк", "Мунселлийн өнгөний хуудас (6 хуудас)", "Лупа (×3)", "10 %-ийн HCl, дуслын шил", "Хилийн тэмдэглэгээний зүү"],
    theory: "<b>Гол үе:</b> O — органик (ялзмаг, ургамлын үлдэгдэл); A — ялзмагт эрдэс үе (бараан); E — угаагдсан цайвар үе (шавар, Fe, Al алдсан); " +
      "B — хуримтлал/өөрчлөлтийн үе (t — шавар, s — Fe/Al-ын нэгдэл, k — карбонат, g — глей, n — натри, o — ферраллит, w — өнгө, бүтцийн өөрчлөлт); C — бага өөрчлөгдсөн эх чулуулаг; R — бат чулуулаг.<br>" +
      "<b>Мунселл:</b> өнгө аяс (hue: 2.5YR → 5Y шаргал руу), утга (value 2 — бараан … 8 — цайвар), хурц (chroma). ΔE = √(ΔL² + Δa² + Δb²) (CIELAB; ойролцоо хөрвүүлэлт).<br>" +
      "<b>Хил:</b> хурц (< 2 см), тод (2–5), аажим (5–15), бүдэг (> 15 см); хэлбэр — тэгш, долгионт, хэрчигдсэн. <b>HCl:</b> CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑ — хөөсний хүч карбонатын хэмжээг заана.",
    safety: "Нүхний ханыг нурахаас сэргийлж (> 1.2 м бол шатлах), ирмэг дээр хүнд юм бүү тавь. HCl — нүдний шил, бээлий; арьсанд хүрвэл их усаар угаана. " +
      "Хутгыг өөрөөсөө холдуулан хэрэглэнэ. Өнгийг өдрийн сарнисан гэрэлд, нэг ижил чийгтэй хөрсөөр (чийгтэй ба хуурай өнгийг тусад нь) тодорхойлно.",
    steps: ["Хутганы гүнийг гулсуураар зөөж, ханын өнгө, хээ өөрчлөгдөх газрыг олно.", "Үе хоорондын хил бүр дээр «Хил тэмдэглэх».",
      "Үе бүрийн дунд Мунселлийн хуудас, утга, хурцыг ΔE хамгийн бага болтол тааруулна.", "Лупагаар бүтцийг, HCl-ээр карбонатыг тодорхойлно.",
      "Үеийн тэмдгийг сонгож «Үеийг бичих» — бүх үеийг.", "«Дүгнэлт» — жинхэнэ профильтой харьцуулна."],
    params: [
      { k: "d", n: "Хутганы гүн", u: "см", min: 0, max: 158, step: 1, v: 6 },
      { k: "pg", n: "Мунселлийн хуудас (аяс)", opts: HUES.map((h) => [h, h]), v: "10YR" },
      { k: "mv", n: "Утга (value)", min: 2, max: 8, step: 1, v: 4 },
      { k: "mc", n: "Хурц (chroma)", min: 1, max: 8, step: 1, v: 2 },
      { k: "sx", n: "Бүтэц (лупагаар)", opts: STK.map((k) => [k, ST[k]]), v: "gran" },
      { k: "code", n: "Үеийн тэмдэг", opts: CODES.map((c) => [c, c]), v: "A" },
    ],
    actions: [{ k: "bnd", n: "Хил тэмдэглэх", icon: "flag", pri: true }, { k: "undo", n: "Сүүлийн хилийг арилгах", icon: "minus" }, { k: "hcl", n: "HCl дусаах", icon: "drop" },
      { k: "desc", n: "Үеийг бичих", icon: "pen" }, { k: "new", n: "Шинэ зүсэлт", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Үе", "Гүн, см", "Мунселл", "Өнгө", "Бүтэц", "Үндэс", "HCl"],
    view: K.view({ w: 14.5, h: 7.6, target: [0.6, SM ? 3.0 : 2.7, 0], dir: [0.1, 0.36, 1] }),
    reset() { st.seed = seed0(); st.marks = []; st.desc = []; st.hcl = []; X.clearRows(); X.result(null); build(); },
    onParam(k) { probe(); if (k === "d") X.step(0); else if (k === "pg" || k === "mv" || k === "mc") X.step(2); else if (k === "sx") X.step(3); },
    onAction(k) {
      const d = dK();
      if (k === "bnd") { if (st.marks.length >= 10) { X.note("Хамгийн ихдээ 10 хил", true); return; } if (st.marks.some((m) => Math.abs(m - d) < 1)) { X.note("Энэ гүнд хил тэмдэглэсэн байна", true); return; }
        st.marks.push(Math.round(d)); probe(); X.note(`Хил: ${nf(d, 0)} см`); X.step(1); }
      else if (k === "undo") { st.marks.pop(); probe(); }
      else if (k === "hcl") { const h = hz[atK()]; st.hcl.push([Math.round(d), h.ca | 0]); if (st.hcl.length > 16) st.hcl.shift(); bubT = 1.8; bubN = [4, 14, 30, 48][h.ca | 0];
        X.note(`HCl ${nf(d, 0)} см: ${HCL[h.ca | 0]}`); X.step(3); }
      else if (k === "desc") { const i = atK(), h = hz[i], [t, b] = interval(d), ch = chip();
        st.desc = st.desc.filter((q) => q.i !== i); st.desc.push({ i, d: Math.round(d), code: P.code, pg: ch[0], v: ch[1], ch: ch[2], s: P.sx }); if (st.desc.length > 14) st.desc.shift();
        X.row([P.code, `${nf(t, 0)}–${nf(b, 0)}`, munTxt(ch), colName(ch), ST[P.sx], ROOT[h.rt | 0], hclAt(d)]); X.note(`Бичив: ${P.code} (${nf(t, 0)}–${nf(b, 0)} см)`); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.marks = []; st.desc = []; st.hcl = []; X.clearRows(); X.result(null); build(); X.note("Шинэ зүсэлт"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (bubT <= 0) return; bubT -= dt; const y = pit.yOf(dK());
      for (let i = 0; i < bub.n; i++) { if (i >= bubN || bubT <= 0) { bub.hide(i); continue; } bub.set(i, pit.at[0] + 0.35 + (bubR() - 0.5) * 0.5, y + (bubR() - 0.3) * 0.16, bz + 0.03 + bubR() * 0.05); }
      bub.flush();
    },
    read: () => { const d = dK(), h = hz[atK()], ch = chip(); return [["Хутганы гүн", nf(d, 0), "см"], ["Сонгосон өнгө", `${munTxt(ch)} — ${colName(ch)}`],
      ["Өнгөний зөрүү ΔE", nf(dE(labK(), lab(...ch)), 1)], ["Үндэс", ROOT[h.rt | 0]], ["Чулуу, хайрга", nf((h.sk || 0) * 100, 0), "%"], ["HCl урвал (энэ гүнд)", hclAt(d)],
      ["Тэмдэглэсэн хил", String(st.marks.length)], ["Бичсэн үе", String(st.desc.length)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, marks: st.marks, desc: st.desc, hcl: st.hcl }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.marks = arr(s.marks, 10).map((m) => Math.round(num(m, 0, MAXD, 0)));
      st.hcl = arr(s.hcl, 16).filter((q) => Array.isArray(q) && q.length >= 2).map((q) => [Math.round(num(q[0], 0, MAXD, 0)), Math.round(num(q[1], 0, 3, 0))]);
      st.desc = arr(s.desc, 14).filter((q) => q && typeof q === "object").map((q) => ({ i: Math.round(num(q.i, 0, 12, 0)), d: Math.round(num(q.d, 0, MAXD, 0)), code: oneOf(q.code, CODES, "A"),
        pg: oneOf(q.pg, HUES, "10YR"), v: Math.round(num(q.v, 2, 8, 4)), ch: Math.round(num(q.ch, 1, 8, 2)), s: oneOf(q.s, STK, "gran") }));
      if (sd !== st.seed) { st.seed = sd; build(); } else probe();
    },
    dispose() {},
  };
};
/* ======================= texture — ареометрийн арга, USDA-гийн гурвалжин ======================= */
const TXN = { sand: "Элс", lsand: "Шавранцар элс", sloam: "Элсэрхэг шавранцар", loam: "Шавранцар", siloam: "Тоосорхог шавранцар", silt: "Тоос",
  scloam: "Элсэрхэг шаварлаг шавранцар", cloam: "Шаварлаг шавранцар", sicloam: "Тоосорхог шаварлаг шавранцар", sclay: "Элсэрхэг шавар", siclay: "Тоосорхог шавар", clay: "Шавар" };
const TXK = Object.keys(TXN);
// USDA-гийн 12 анги: [элс, шавар] оройтой олон өнцөгт (тоос = 100 − элс − шавар)
const TXP = { sand: [[100, 0], [85, 0], [90, 10]], lsand: [[85, 0], [70, 0], [85, 15], [90, 10]], sloam: [[70, 0], [50, 0], [43, 7], [52, 7], [52, 20], [80, 20], [85, 15]],
  loam: [[43, 7], [23, 27], [45, 27], [52, 20], [52, 7]], siloam: [[50, 0], [20, 0], [8, 12], [0, 12], [0, 27], [23, 27]], silt: [[20, 0], [0, 0], [0, 12], [8, 12]],
  scloam: [[52, 20], [45, 27], [45, 35], [65, 35], [80, 20]], cloam: [[45, 27], [20, 27], [20, 40], [45, 40]], sicloam: [[20, 27], [0, 27], [0, 40], [20, 40]],
  sclay: [[45, 35], [45, 55], [65, 35]], siclay: [[20, 40], [0, 40], [0, 60]], clay: [[45, 40], [20, 40], [0, 60], [0, 100], [45, 55]] };
function usda(sa, si, cl) {
  if (si + 1.5 * cl < 15) return "sand";
  if (si + 2 * cl < 30) return "lsand";
  if (cl >= 40) return si >= 40 ? "siclay" : sa <= 45 ? "clay" : "sclay";
  if (cl >= 35 && sa > 45) return "sclay";
  if (cl >= 27) return sa <= 20 ? "sicloam" : sa <= 45 ? "cloam" : "scloam";
  if (cl >= 20 && si < 28 && sa > 45) return "scloam";
  if (si >= 80 && cl < 12) return "silt";
  if (si >= 50) return "siloam";
  if (cl >= 7 && si >= 28 && sa <= 52) return "loam";
  return "sloam";
}
const visc = (t) => 2.414e-5 * Math.pow(10, 247.8 / (t + 133.15)); // усны зуурамтгай, Па·с
const rhoW = (t) => 1000 * (1 - (t + 288.9414) / (508929.2 * (t + 68.12963)) * (t - 3.9863) ** 2); // кг/м³
const STD = [40, 120, 300, 900, 1800, 3600, 7200, 14400, 28800, 86400], TMAX = 172800, LG50 = Math.log10(50), LG2 = Math.log10(2);
function txSample(seed) {
  const R = rx(hash(seed, 41)), want = R.pick(TXK); let sa = 40, cl = 20;
  for (let g = 0; g < 600; g++) { const a = R() * 100, b = R() * (100 - a), s = 100 - a - b; if (b >= 2 && s >= 2 && usda(a, s, b) === want) { sa = a; cl = b; break; } }
  sa = Math.round(sa * 10) / 10; cl = Math.round(cl * 10) / 10; const si = Math.round((100 - sa - cl) * 10) / 10, f20 = 0.3 + 0.35 * R(), f250 = 0.2 + 0.5 * R();
  const k = [[-1, cl * 0.3], [Math.log10(0.5), cl * 0.62], [LG2, cl], [Math.log10(20), cl + si * f20], [LG50, cl + si], [Math.log10(250), cl + si + sa * f250], [Math.log10(2000), 100]];
  return { sa, si, cl, cls: usda(sa, si, cl), k };
}
function finer(s, D) { const K0 = s.k, x = Math.log10(Math.max(D, 1e-3)); if (x <= K0[0][0]) return K0[0][1] * clamp((x + 2) / (K0[0][0] + 2), 0, 1);
  for (let i = 1; i < K0.length; i++) if (x <= K0[i][0]) return lerp(K0[i - 1][1], K0[i][1], (x - K0[i - 1][0]) / (K0[i][0] - K0[i - 1][0])); return 100; }
const flocP = (s, D) => (D >= 25 ? finer(s, D) : finer(s, D) * (0.25 + 0.75 * sstep(10, 25, D))); // дисперсантгүй: шаврын бөөгнөрөл (флокул) хурдан тунана
const dOf = (R, t, Tc) => Math.sqrt(18 * visc(Tc) * Math.max(0.02, (16.3 - 0.164 * R) / 100) / ((2650 - rhoW(Tc)) * 9.81 * Math.max(t, 1))) * 1e6; // мкм (ASTM 152H)
function hydro(s, t, Tc, disp, nz) {
  const B0 = (disp ? 5.2 : 0) - 0.36 * (Tc - 20); let R = 25, D = 50;
  for (let k = 0; k < 6; k++) { D = dOf(R, t, Tc); R = 0.5 * (disp ? finer(s, D) : flocP(s, D)) + B0; }
  return { R: Math.round((R + nz) * 2) / 2, D, B0 };
}
M.texture = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = G.low, st = { seed: seed0(), t: TMAX, run: 0, reads: [], blank: null, put: null, n: 0, done: 0 };
  let smp = null, shk = false, acc = 0;
  const cyl = X.vessel("cyl", { r: 0.42, h: 4.3, color: "#a07a50", op: 0.8, level: 0.95, marks: 20, every: 5, markLabels: (i) => i * 50 });
  K.put(cyl.g, -1.5, 0, 0.3); X.tag(cyl.g, "Тунгаах цилиндр 1000 мл — дээж (50 г хөрс + дисперсант + ус)");
  const cylB = X.vessel("cyl", { r: 0.42, h: 4.3, color: "#dbeafe", op: 0.3, level: 0.95, marks: 20, every: 5, markLabels: (i) => i * 50 });
  K.put(cylB.g, 0.6, 0, 0.3); X.tag(cylB.g, "Хоосон уусмал (ус + дисперсант) — засварын уншилт R_L");
  const Y0 = 0.2, YS = cyl.y, VS = (YS - Y0) / 0.34;
  const hyd = new T.Group(); hyd.add(X.lathe([[0, 0], [0.1, 0.04], [0.16, 0.2], [0.16, 0.62], [0.12, 0.78], [0.045, 0.9], [0.045, 2.1], [0, 2.12]], X.glass(), { seg: 24 }));
  const ball = X.sphere(0.08, "#475569"); ball.position.y = 0.14; hyd.add(ball);
  const sc0 = document.createElement("canvas"); sc0.width = 32; sc0.height = 256; const s0 = sc0.getContext("2d"); s0.fillStyle = "#fffbeb"; s0.fillRect(0, 0, 32, 256); s0.fillStyle = "#111827";
  s0.font = "700 11px Manrope, sans-serif"; for (let r = 0; r <= 60; r += 2) { const y = 6 + r / 60 * 244; s0.fillRect(0, y - 0.6, r % 10 ? 8 : 14, 1.2); if (r % 10 === 0) s0.fillText(String(r), 15, y + 4); }
  const stT = new T.CanvasTexture(sc0); stT.encoding = T.sRGBEncoding; const stem = new T.Mesh(new T.PlaneGeometry(0.085, 1.05), new T.MeshBasicMaterial({ map: stT, toneMapped: false }));
  stem.position.set(0, 1.5, 0.05); hyd.add(stem); K.put(hyd, -1.5, 2, 0.3); X.tag(hyd, "Ареометр ASTM 152H (г/л) — меникийн дээд ирмэгээр уншина");
  const thM = K.own("#dc2626", { e: "#dc2626", ei: 0.35 }), thm = K.group(X.cyl(0.03, 0.03, 2.2, X.glass(), { seg: 12 }), X.sphere(0.045, thM)), thc = X.cyl(0.014, 0.014, 1, thM, { seg: 8 });
  thm.add(thc); thc.position.y = 0.03; K.put(thm, 0.78, 2.1, 0.35); X.tag(thm, "Термометр (усны температур)");
  const tim = K.group(K.sculpt("gs-timer", (s) => s.rbox(1.7, 0.95, 0.5, 0.08, 0, 0, 0, "#334155").cyl(0.07, 0.07, 0.12, 0.6, 0.95, 0, "#94a3b8", { m: 1 })));
  const tsc = X.screen(1.4, 0.55, { px: 320, bg: "#04120a", fg: "#7dffb2" }); tsc.mesh.position.set(0, 0.47, 0.255); tim.add(tsc.mesh); K.put(tim, -3.9, 0, 1.3, 0.3);
  X.tag(tim, "Секундомер — тунгалтын хугацаа"); const bal = balance(X, K, [-4.3, 0, -1.0], 0.2); bal.set("50.00 г");
  const heap = K.put(X.cyl(0.02, 0.32, 0.22, "#7a5a3a", { seg: 18 }), -4.4, bal.top, -1.12); X.tag(heap, "Хөрсний дээж 50 г (органик бодисыг H₂O₂-оор задалсан)");
  const bk = X.vessel("beaker", { r: 0.38, h: 0.85, color: "#e0f2fe", level: 0.55, op: 0.5 }); K.put(bk.g, -2.9, 0, 1.45); X.tag(bk.g, "Натрийн гексаметафосфат 5 г/л (дисперсант)");
  const sedM = K.own("#8a6b48", { r: 0.95 }), sed = X.cyl(0.39, 0.39, 1, sedM, { seg: 28 }); sed.position.y = Y0 - 0.02; cyl.g.add(sed);
  const NP = LOW ? 260 : 600, pr = G.parts(NP, { size: 0.05, color: "#a8875c", parent: cyl.g }), PD = new Float32Array(NP), PV = new Float32Array(NP), PY = new Float32Array(NP),
    PA = new Float32Array(NP * 2), PRs = new Float32Array(NP);
  const board = K.board({ w: 5.2, h: 3.9, at: [4.7, 0, -0.5], ry: -0.34, y: 0.55, title: "USDA-гийн хөрсний бүтцийн гурвалжин", draw: drawTri });
  function initParts() {
    const R = rx(hash(st.seed, 5)); for (let i = 0; i < NP; i++) { const u = R() * 99.5; let lo = -1.5, hi = 3.3; for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (finer(smp, 10 ** m) < u) lo = m;
      else hi = m; }
      PD[i] = 10 ** ((lo + hi) / 2); PY[i] = Y0 + R() * (YS - Y0 - 0.05); const a = R() * TAU, r = Math.sqrt(R()) * 0.34; PA[i * 2] = Math.cos(a) * r; PA[i * 2 + 1] = Math.sin(a) * r;
      PRs[i] = R() * 0.08; pr.col(i, PD[i] >= 50 ? "#ead9a6" : PD[i] >= 2 ? "#a8875c" : "#6b4f35"); }
    velo();
  }
  function velo() { const eta = visc(+P.T), dr = 2650 - rhoW(+P.T); for (let i = 0; i < NP; i++) { const D = (!P.disp && PD[i] < 25 ? 25 * (0.6 + 0.4 * hh(st.seed, i, 2)) : PD[i]) * 1e-6;
    PV[i] = dr * 9.81 * D * D / (18 * eta); } }
  function scene3d() {
    let set = 0; const tt = shk ? 0 : st.t;
    for (let i = 0; i < NP; i++) { const fall = PV[i] * tt * VS, y = Math.max(Y0 + PRs[i], PY[i] - fall); if (y <= Y0 + PRs[i] + 1e-4) set++; pr.set(i, PA[i * 2], y, PA[i * 2 + 1]); } pr.flush();
    const sf = set / NP; sed.scale.y = Math.max(0.001, 0.3 * sf); cyl.setColor("#a07a50", 0.14 + 0.66 * (1 - sf));
    const R = st.run ? hydro(smp, Math.max(st.t, 1), +P.T, !!P.disp, 0).R : 0; hyd.position.y = YS - 2.06 + R / 60 * 1.0 * (244 / 256); hyd.visible = !shk;
    thc.scale.y = 0.35 + (+P.T - 10) / 25 * 1.5; tsc.set(st.run ? fmtT(st.t) : "--:--"); board.dirty();
  }
  function calc() {
    if (!st.blank || st.reads.length < 2) return null; const Rb = st.blank[1], pts = st.reads.map((r) => [Math.log10(dOf(r[2], r[0], r[1])), 2 * (r[2] - Rb)]).sort((a, b) => a[0] - b[0]), n = pts.length;
    const at = (x) => { let i = 1; while (i < n - 1 && pts[i][0] < x) i++; const a = pts[i - 1], b = pts[i]; return [lerp(a[1], b[1], (x - a[0]) / ((b[0] - a[0]) || 1)), x < pts[0][0] || x > pts[n - 1][0]]; };
    const [p50, e50] = at(LG50), [p2, e2] = at(LG2); const sa = clamp(100 - p50, 0, 100), cl = clamp(p2, 0, 100 - sa); return { sa, cl, si: 100 - sa - cl, e50, e2 };
  }
  function chart() { if (!st.blank) { X.plotSet(0, []); return; } const Rb = st.blank[1]; X.plotSet(0, st.reads.map((r) => [+Math.log10(dOf(r[2], r[0], r[1])).toFixed(3), 2 * (r[2] - Rb)]).sort((a, b) => a[0] - b[0])); }
  function drawTri(c, W, H) {
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); if (!smp) return; const L0 = 78, Bm = H - 78, side = Math.min(500, (Bm - 50) / 0.866), Ax = L0, Bx = L0 + side, Cx = L0 + side / 2, Cy = Bm - side * 0.866;
    const pt = (sa, cl) => { const si = 100 - sa - cl; return [(sa * Ax + si * Bx + cl * Cx) / 100, (sa * Bm + si * Bm + cl * Cy) / 100]; }, pal = GK.catPal(12), cu = st.put ? usda(st.put[0], st.put[1], st.put[2]) : "";
    TXK.forEach((k, i) => { c.beginPath(); TXP[k].forEach(([sa, cl], j) => { const [x, y] = pt(sa, cl); if (j) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath();
      c.fillStyle = pal[i] + (k === cu ? "aa" : "40"); c.fill(); c.lineWidth = k === P.cls ? 5 : 1.6; c.strokeStyle = k === P.cls ? "#1d4ed8" : "#475569"; c.stroke();
      const m = TXP[k].reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]).map((v) => v / TXP[k].length), [x, y] = pt(m[0], m[1]); tx(c, String(i + 1), x, y, { s: 22, w: 800, a: "center", c: "#0f172a" }); });
    c.lineWidth = 1; c.strokeStyle = "rgba(71,85,105,.25)";
    for (let v = 10; v < 100; v += 10) { const seg = (a, b) => { c.beginPath(); c.moveTo(...pt(...a)); c.lineTo(...pt(...b)); c.stroke(); }; seg([100 - v, v], [0, v]); seg([v, 0], [v, 100 - v]);
      seg([0, 100 - v], [100 - v, 0]);
      const [lx, ly] = pt(100 - v, v), [rx2, ry2] = pt(0, 100 - v), [bx, by] = pt(v, 0); tx(c, String(v), lx - 8, ly, { s: 18, a: "right", c: "#475569" }); tx(c, String(v), rx2 + 8, ry2, { s: 18, c: "#475569" });
      tx(c, String(v), bx, by + 16, { s: 18, a: "center", c: "#475569" }); }
    c.save(); c.translate(L0 + side * 0.25 - 44, Bm - side * 0.43 - 10); c.rotate(-Math.PI / 3); tx(c, "Шавар, % ↑", 0, 0, { s: 22, w: 800, a: "center", c: "#7c2d12" }); c.restore();
    c.save(); c.translate(L0 + side * 0.75 + 44, Bm - side * 0.43 - 10); c.rotate(Math.PI / 3); tx(c, "Тоос, % ↓", 0, 0, { s: 22, w: 800, a: "center", c: "#7c2d12" }); c.restore();
    tx(c, "← Элс, %", L0 + side / 2, Bm + 48, { s: 22, w: 800, a: "center", c: "#7c2d12" });
    if (st.put) { const [x, y] = pt(st.put[0], st.put[2]); c.fillStyle = "#dc2626"; c.beginPath(); c.arc(x, y, 10, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 3; c.stroke(); }
    if (st.done) { const [x, y] = pt(smp.sa, smp.cl); c.strokeStyle = "#15803d"; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 15, 0, TAU); c.stroke(); }
    const lx = L0 + side + 26, lw = W - lx - 10, rh = Math.min(44, (H - 60) / 12);
    TXK.forEach((k, i) => { const y = 40 + rh * (i + 0.5); if (k === P.cls) { c.fillStyle = "#dbeafe"; c.fillRect(lx - 6, y - rh / 2, lw + 6, rh); } c.fillStyle = pal[i]; c.fillRect(lx, y - 10, 20, 20);
      tx(c, `${i + 1}. ${TXN[k]}${k === cu ? " ●" : ""}`, lx + 28, y, { s: 20, w: k === P.cls ? 800 : 600, c: "#0f172a", max: lw - 30 }); });
  }
  function build() { smp = txSample(st.seed); initParts(); chart(); scene3d(); }
  function score() {
    const rd = st.reads, b = st.blank, sameT = !!b && rd.length > 0 && rd.every((r) => r[1] === b[0] && r[3] === b[2]), Ds = rd.map((r) => dOf(r[2], r[0], r[1]));
    const cov50 = Ds.some((d) => d >= 50) && Ds.some((d) => d <= 50), p2 = rd.length >= 5 && cov50 && Ds.some((d) => d <= 2) ? 20 : rd.length >= 4 && cov50 && Ds.some((d) => d <= 6) ? 12 : 0;
    const q = st.put ? { sa: st.put[0], si: st.put[1], cl: st.put[2] } : null, es = q ? Math.abs(q.sa - smp.sa) : NaN, ec = q ? Math.abs(q.cl - smp.cl) : NaN;
    const p3 = es <= 3 ? 15 : es <= 6 ? 8 : 0, p4 = ec <= 3 ? 15 : ec <= 6 ? 8 : 0, c5 = P.cls === smp.cls, c6 = rd.length > 0 && rd.every((r) => r[3]), c7 = !!q;
    const sc = (sameT ? 10 : 0) + p2 + p3 + p4 + (c5 ? 25 : 0) + (c6 ? 10 : 0) + (c7 ? 5 : 0); st.done = 1; board.dirty();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(sameT)} Хоосон уусмалыг ижил температур, дисперсанттай уншсан (10)<br>${ok(p2 === 20)} ${rd.length} уншилт; D ≥ 50 ба ≤ 2 мкм-ийг хамарсан (20) — ${p2}<br>` +
      `${ok(p3 === 15)} Элс: таны ${q ? nf(q.sa, 1) : "—"} %, жинхэнэ ${nf(smp.sa, 1)} % (±3, 15) · ${ok(p4 === 15)} Шавар: ${q ? nf(q.cl, 1) : "—"} %, жинхэнэ ${nf(smp.cl, 1)} % (±3, 15)<br>` +
      `${ok(c5)} Анги: таны «${esc(TXN[P.cls] || "сонгоогүй")}», жинхэнэ «${TXN[smp.cls]}» (тоос ${nf(smp.si, 1)} %) (25)<br>${ok(c6)} Бүх уншилтад дисперсант хэрэглэсэн (10) · ${ok(c7)} Гурвалжинд тавьсан (5)<br>` +
      `Лавлах: Стоксын хуулиар 40 с-т ≈ 50 мкм (элс тунана), 2 ц-т ≈ 5 мкм — шаврыг (< 2 мкм) ≈ 8–24 ц-ийн уншилтаар; 1 °C-т ≈ 0.36 г/л засвар.`);
    X.step(5);
  }
  return {
    title: "Механик бүрэлдэхүүн: ареометрийн (тунгаах) арга ба бүтцийн гурвалжин",
    goal: "Хөрсний <b>элс, тоос, шавар</b>-ын хувийг ареометрийн (тунгаах) аргаар хэмжих: Стоксын хуулиар уншилтын хугацаа ба ширхэгийн хэмжээг холбож, хоосон уусмалаар засварлан " +
      "<b>ширхэглэлийн муруй</b> байгуулж, <b>USDA-гийн бүтцийн гурвалжин</b>-д тавьж 12 ангийн аль нь болохыг тодорхойлох (шигшүүрийн шинжилгээнээс өөр — нарийн ширхэг).",
    kit: ["Тунгаах цилиндр 1000 мл (2 ш)", "Ареометр ASTM 152H (г/л)", "Термометр", "Секундомер", "Натрийн гексаметафосфат 5 г/л", "Жин 0.01 г, хөрс 50 г", "Бүтцийн гурвалжин"],
    theory: "<b>Стоксын хууль:</b> v = g(ρ<sub>s</sub> − ρ<sub>w</sub>)D²/(18η) → D = √(18ηL/(g(ρ<sub>s</sub> − ρ<sub>w</sub>)t)); ρ<sub>s</sub> = 2.65 г/см³, η(20 °C) = 1.002 мПа·с.<br>" +
      "<b>ASTM 152H:</b> заалт R — суспензийн г/л; ареометрийн төвийн гүн L = 16.3 − 0.164·R см. Засвартай C = R − R<sub>L</sub> (R<sub>L</sub> — ижил температурт хоосон уусмалын заалт: " +
      "дисперсант ба температурын нөлөө). Нарийн хэсэг P = C/50 г·100 %.<br><b>USDA:</b> шавар < 2 мкм, тоос 2–50 мкм, элс 50–2000 мкм; элс = 100 − P(50 мкм), шавар = P(2 мкм) — " +
      "муруйгаас lg D-ээр шугаман интерполяц. Дисперсантгүй бол шавар бөөгнөрч (флокул) хурдан тунаж, шаврын хувь бага гарна.",
    safety: "Натрийн гексаметафосфат, H₂O₂ (органик бодис задлах)-тай бээлий, нүдний шилтэй ажиллана. Цилиндрийг таглаж, нэг минут эргүүлж сэгсэрнэ (асгахгүй). " +
      "Ареометрийг уншихаас 20 с өмнө аажим дүрж, уншаад цэвэр ус руу шилжүүлнэ. Шилэн цилиндр хагарвал хэлтэрхийг сойзоор цэвэрлэнэ.",
    steps: ["Дисперсант, температурыг тохируулж «Сэгсэрч эхлүүлэх».", "«Хоосон уусмал унших» — R_L (ижил температурт).",
      "40 с, 2 мин … 24 ц-т «Ареометрээр унших» (хурдасгах эсвэл «Дараагийн уншилт»).", "Ширхэглэлийн муруйгаас 50 ба 2 мкм-ийг тодорхойлно.",
      "«Гурвалжинд тавих», ангийг сонгоно.", "«Дүгнэлт» — жинхэнэ бүрэлдэхүүнтэй харьцуулна."],
    params: [
      { k: "T", n: "Усны температур", u: "°C", min: 16, max: 30, step: 1, v: 22 },
      { k: "disp", n: "Дисперсант (натрийн гексаметафосфат)", bool: true, v: true },
      { k: "spd", n: "Хугацааны хурд", opts: [[1, "×1 (бодит)"], [10, "×10"], [60, "×60"], [600, "×600"], [3600, "×3600 (1 с = 1 ц)"]], v: 60 },
      { k: "cls", n: "Бүтцийн анги (таны дүгнэлт)", opts: [["none", "— сонгоогүй —"]].concat(TXK.map((k, i) => [k, `${i + 1}. ${TXN[k]}`])), v: "none" },
    ],
    actions: [{ k: "shake", n: "Сэгсэрч эхлүүлэх", icon: "repeat", pri: true }, { k: "read", n: "Ареометрээр унших", icon: "eye" }, { k: "blank", n: "Хоосон уусмал унших", icon: "drop" },
      { k: "next", n: "Дараагийн уншилт хүртэл", icon: "timer" }, { k: "put", n: "Гурвалжинд тавих", icon: "target" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "lg D (D, мкм)", y: "Нарийн хэсэг P, %", type: "both", series: [{ n: "Ширхэглэлийн муруй", c: "#b45309" }], xr: [-0.6, 2.2], yr: [0, 100],
      lines: [{ x: +LG2.toFixed(3), n: "2 мкм", c: "#7c3aed" }, { x: +LG50.toFixed(3), n: "50 мкм", c: "#0891b2" }] },
    cols: ["Хугацаа", "T, °C", "R, г/л", "R_L, г/л", "C, г/л", "P, %", "D, мкм"],
    view: K.view({ w: 15, h: 7.6, target: [0.3, SM ? 2.9 : 2.4, 0], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.t = TMAX; st.run = 0; st.reads = []; st.blank = null; st.put = null; st.n = 0; st.done = 0; shk = false; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "T" || k === "disp") { velo(); if (st.blank && (st.blank[0] !== +P.T || !!st.blank[2] !== !!P.disp)) X.note("Нөхцөл өөрчлөгдсөн — хоосон уусмалыг дахин уншина уу", true); X.step(0); }
      if (k === "cls") X.step(4); scene3d(); },
    onAction(k) {
      if (k === "shake") { if (shk) return; shk = true; st.run = 0; st.t = 0; scene3d(); K.tween(1.2, (q) => { cyl.g.rotation.z = Math.sin(q * Math.PI * 4) * 0.45 * (1 - q); },
        () => { cyl.g.rotation.z = 0; shk = false; st.run = 1; st.t = 0; scene3d(); X.note("Тунгалт эхэллээ: t = 0"); }, "shake"); X.step(0); }
      else if (k === "read" || k === "blank") { if (!st.run && k === "read") { X.note("Эхлээд «Сэгсэрч эхлүүлэх»", true); return; }
        const nz = 0.3 * rx(hash(st.seed, 7, st.n++)).g(), T0 = +P.T, dp = P.disp ? 1 : 0;
        if (k === "blank") { const Rb = Math.round(((dp ? 5.2 : 0) - 0.36 * (T0 - 20) + nz) * 2) / 2; st.blank = [T0, Rb, dp]; X.row(["Хоосон уусмал", T0, "—", nf(Rb, 1), "—", "—", "—"]); X.step(1); }
        else { const t = Math.round(st.t), h = hydro(smp, t, T0, dp, nz), D = dOf(h.R, t, T0); st.reads.push([t, T0, h.R, dp]); if (st.reads.length > 16) st.reads.shift();
          const Rb = st.blank ? st.blank[1] : null; X.row([fmtT(t), T0, nf(h.R, 1), Rb == null ? "—" : nf(Rb, 1), Rb == null ? "—" : nf(h.R - Rb, 1), Rb == null ? "—" : nf(2 * (h.R - Rb), 1), nf(D, 2)]);
          X.note(`t = ${fmtT(t)}: R = ${nf(h.R, 1)} г/л, D ≈ ${nf(D, 1)} мкм`); X.step(2); }
        chart(); }
      else if (k === "next") { if (!st.run) { X.note("Эхлээд «Сэгсэрч эхлүүлэх»", true); return; } const nx = STD.find((s) => s > st.t + 0.5); if (nx == null) { X.note("24 цагийн уншилт өнгөрсөн", true); return; }
        st.t = nx; scene3d(); X.note(`t = ${fmtT(nx)} — одоо уншина уу`); }
      else if (k === "put") { const r = calc(); if (!r) { X.note("Хоосон уусмал ба 2-оос доошгүй уншилт хэрэгтэй", true); return; }
        st.put = [+r.sa.toFixed(1), +r.si.toFixed(1), +r.cl.toFixed(1), r.e50 ? 1 : 0, r.e2 ? 1 : 0]; board.dirty(); X.step(3); X.step(4);
        X.note(`Элс ${nf(r.sa, 1)} %, тоос ${nf(r.si, 1)} %, шавар ${nf(r.cl, 1)} % → ${TXN[usda(r.sa, r.si, r.cl)]}${r.e2 || r.e50 ? " (муруйн гаднах экстраполяц!)" : ""}`, !!(r.e2 || r.e50)); }
      else if (k === "new") { st.seed = seed0(); st.t = TMAX; st.run = 0; st.reads = []; st.blank = null; st.put = null; st.n = 0; st.done = 0; X.clearRows(); X.result(null); build(); X.note("Шинэ дээж"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (st.run && !shk) { st.t = Math.min(TMAX, st.t + dt * (+P.spd || 1)); if (st.t >= TMAX) st.run = st.run && 1; }
      if ((acc += dt) >= 0.2) { acc = 0; scene3d(); }
    },
    read: () => { const h = st.run ? hydro(smp, Math.max(st.t, 1), +P.T, !!P.disp, 0) : null, q = st.put;
      return [["Тунгалтын хугацаа", st.run ? fmtT(st.t) : "эхлээгүй"], ["Ареометрийн заалт (одоо)", h ? nf(h.R, 1) : "—", "г/л"], ["Ширхэгийн хэмжээ (Стокс)", h ? nf(dOf(h.R, Math.max(st.t, 1), +P.T), 1) : "—", "мкм"],
        ["Усны зуурамтгай чанар η", nf(visc(+P.T) * 1000, 3), "мПа·с"], ["Хоосон уусмал R_L", st.blank ? nf(st.blank[1], 1) : "—", "г/л"], ["Уншилтын тоо", String(st.reads.length)],
        ["Тооцоолсон бүрэлдэхүүн", q ? `элс ${nf(q[0], 1)} / тоос ${nf(q[1], 1)} / шавар ${nf(q[2], 1)} %` : "—"], ["Тооцоолсон анги", q ? TXN[usda(q[0], q[1], q[2])] : "—"]]; },
    busy: () => !!st.run,
    snap: () => pack({ seed: st.seed, t: Math.round(st.t), run: st.run, reads: st.reads, blank: st.blank, put: st.put, n: st.n, done: st.done }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.t = num(s.t, 0, TMAX, TMAX); st.run = s.run ? 1 : 0; st.n = Math.round(num(s.n, 0, 1e6, 0)); st.done = s.done ? 1 : 0; shk = false; cyl.g.rotation.z = 0;
      st.reads = arr(s.reads, 16).filter((r) => Array.isArray(r) && r.length >= 4).map((r) => [Math.round(num(r[0], 1, TMAX, 40)), Math.round(num(r[1], 16, 30, 20)), num(r[2], -10, 80, 0), r[3] ? 1 : 0]);
      st.blank = Array.isArray(s.blank) && s.blank.length >= 3 ? [Math.round(num(s.blank[0], 16, 30, 20)), num(s.blank[1], -10, 20, 0), s.blank[2] ? 1 : 0] : null;
      st.put = Array.isArray(s.put) && s.put.length >= 5 ? s.put.slice(0, 5).map((v, i) => (i < 3 ? num(v, 0, 100, 0) : v ? 1 : 0)) : null;
      if (sd !== st.seed) { st.seed = sd; smp = txSample(sd); initParts(); } chart(); scene3d();
    },
    dispose() {},
  };
};
/* ======================= struct — бүтцийн төрөл, бөөгнөрлийн усан тэсвэр ======================= */
const SAMP = [
  { n: "Онгон хээр, A үе (0–10 см)", ty: ["gran", "crum"], S: 0.86, col: ["10YR", 3, 2], sz: [2, 6] },
  { n: "Шилмүүст ой, A үе (0–8 см)", ty: ["crum", "gran"], S: 0.8, col: ["10YR", 3, 1], sz: [1, 4] },
  { n: "Тариалан (20 жил хагалсан), Ap үе", ty: ["blok"], S: 0.36, col: ["10YR", 4, 3], sz: [10, 30] },
  { n: "Талхлагдсан бэлчээр, A үе", ty: ["plat"], S: 0.5, col: ["10YR", 5, 3], sz: [2, 6] },
  { n: "Хүрэн хөрс, Bk үе (40–60 см)", ty: ["pris"], S: 0.62, col: ["10YR", 6, 3], sz: [25, 70] },
  { n: "Солонец, Btn үе (20–40 см)", ty: ["colm"], S: 0.24, col: ["10YR", 3, 3], sz: [30, 90] },
];
const TY = ["gran", "crum", "plat", "blok", "pris", "colm", "mass"], FR = [3.5, 1.5, 0.75, 0.375, 0.125];
const MWDC = (m) => (m < 0.4 ? "маш тогтворгүй" : m < 0.8 ? "тогтворгүй" : m < 1.3 ? "дунд" : m < 2 ? "тогтвортой" : "маш тогтвортой");
const sSet = (seed) => { const R = rx(hash(seed, 61)); return R.shuffle([0, 1, 2, 3, 4, 5]).map((i) => { const b = SAMP[i]; return { i, n: b.n, ty: R.pick(b.ty), S: clamp(b.S + 0.04 * R.g(), 0.08, 0.95),
  sz: b.sz, col: b.col, hex: munHex(b.col) }; }); };
// sieveRun — Йодерын нойтон шигшүүр: чийгшүүлэх үеийн задрал (slaking) + минут бүрийн механик задрал (Марковын шат), 50 г агрегат (2–5 мм)
function sieveRun(sm, fast, tw, R) {
  const S = fast ? sm.S * (0.62 + 0.32 * sm.S) : sm.S, m = [50, 0, 0, 0, 0], b0 = fast ? 0.9 * Math.pow(1 - S, 1.2) : 0.25 * Math.pow(1 - S, 1.5), sp = [0.35, 0.25, 0.2, 0.2], s3 = [0.45, 0.3, 0.25];
  const mv = m[0] * b0; m[0] -= mv; for (let k = 0; k < 4; k++) m[k + 1] += mv * sp[k];
  const kr = 0.2 * (1 - S) ** 2 + 0.003; for (let t = 0; t < tw; t++) for (let i = 3; i >= 0; i--) { const d = m[i] * kr; m[i] -= d; for (let q = 0; q < 3; q++) m[Math.min(4, i + 1 + q)] += d * s3[q]; }
  const o = m.map((v) => Math.max(0, v * (1 + 0.035 * R.g()))), tot = o.reduce((a, b) => a + b, 0) || 1; return o.map((v) => +(v * 50 / tot).toFixed(2));
}
const wsaOf = (m) => (m[0] + m[1] + m[2] + m[3]) / 50 * 100, mwdOf = (m) => m.reduce((s, v, i) => s + v * FR[i], 0) / 50;
const _m4 = new T.Matrix4(), _q4 = new T.Quaternion(), _e4 = new T.Euler(), _p4 = new T.Vector3(), _s4 = new T.Vector3();
M.struct = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = G.low, st = { seed: seed0(), ids: ["", "", "", "", "", ""], meas: [0, 0, 0, 0, 0, 0], runs: [], nr: 0, nm: 0, pend: null };
  let smp = null, cur = null, osc = 0, pm = null;
  const NI = LOW ? 22 : 34, tray = K.put(K.plate(3.4, 2.4, "#e7e5e4", { h: 0.1 }), -4.6, 0, 0.3); X.tag(tray, "Дээжийн тавиур — бөөгнөрлийн хэлбэрийг ажиглана");
  const PGEO = { gran: () => new T.IcosahedronGeometry(0.5, 1), crum: () => new T.DodecahedronGeometry(0.5, 0), blok: () => new T.BoxGeometry(0.9, 0.8, 0.9),
    plat: () => new T.BoxGeometry(1, 0.2, 0.85), pris: () => new T.CylinderGeometry(0.3, 0.33, 1, 5), mass: () => new T.DodecahedronGeometry(0.5, 1),
    colm: () => new T.LatheGeometry([[0.001, -0.5], [0.32, -0.5], [0.32, 0.22], [0.29, 0.34], [0.2, 0.44], [0.001, 0.5]].map(([x, y]) => new T.Vector2(x, y)), 6) };
  const pedM = K.own("#6b5440", { r: 0.95 }), PEDS = {};
  for (const k of TY) { const im = new T.InstancedMesh(K.geo("gs-ped-" + k, PGEO[k]), pedM, NI); im.castShadow = im.receiveShadow = true; im.visible = false; K.root.add(im); PEDS[k] = im;
    X.tag(im, "Хөрсний бөөгнөрөл (пед)"); }
  const lens = K.group(K.sculpt("gs-lens", (s) => s.cyl(0.03, 0.03, 1.25, 0, 0, 0, "#64748b", { m: 1 }).box(0.5, 0.06, 0.5, 0, 0, 0, "#334155").tor(0.5, 0.04, 0, 1.45, 0, "#1f2937", { rx: 1.2 })),
    new T.Mesh(new T.CircleGeometry(0.48, 32), K.own("#dbeafe", { op: 0.28, side: true }))); lens.children[1].position.set(0, 1.45, 0); lens.children[1].rotation.x = 1.2;
  K.put(lens, -6.0, 0, -1.4); X.tag(lens, "Томруулагч шил (лупа)");
  const cal = K.put(K.sculpt("gs-cal", (s) => s.box(1.6, 0.03, 0.12, 0, 0, 0, "#cbd5e1", { m: 1 }).box(0.06, 0.03, 0.42, -0.76, 0, -0.15, "#cbd5e1", { m: 1 })
    .box(0.06, 0.03, 0.34, -0.3, 0, -0.11, "#cbd5e1", { m: 1 }).box(0.3, 0.05, 0.16, -0.3, 0.02, 0.02, "#94a3b8", { m: 1 })), -4.4, 0, 1.75, 0.15); X.tag(cal, "Штангенциркуль (бөөгнөрлийн хэмжээ, мм)");
  // Йодерын нойтон шигшүүр
  const TX0 = 0.6, wtrM = K.own("#60a5fa", { op: 0.3 }), cW = X.col("#60a5fa"); K.put(X.box(2.7, 2.0, 1.9, X.glass()), TX0, 0, 0); const wtr = K.put(X.box(2.6, 1.5, 1.8, wtrM), TX0, 0.02, 0);
  X.tag(wtr, "Усны сав — шигшүүрийг усанд 30 удаа/мин дээш доош хөдөлгөнө");
  K.put(K.sculpt("gs-yoder", (s) => s.box(0.12, 3.6, 0.12, -1.5, 0, -1.05, "#475569", { m: 1 }).box(0.12, 3.6, 0.12, 1.5, 0, -1.05, "#475569", { m: 1 })
    .box(3.2, 0.14, 0.18, 0, 3.6, -1.05, "#475569", { m: 1 }).rbox(0.9, 0.6, 0.6, 0.06, 1.0, 3.74, -1.05, "#1e3a8a")), TX0, 0, 0);
  const wheel = K.put(X.cyl(0.32, 0.32, 0.08, "#94a3b8", { m: 0.8 }), TX0 + 1.0, 4.04, -0.72); wheel.rotation.x = Math.PI / 2;
  const stack = new T.Group(), sieveH = [], TEX = [10, 18, 30, 60].map(meshTex), heapM = K.own("#6b5440", { r: 0.95 });
  [0, 1, 2, 3].forEach((q) => { const y = 1.05 - q * 0.3, r = ring(X, 0.62, 0.24, "#b08d57"); r.position.y = y; stack.add(r);
    const disc = new T.Mesh(new T.CircleGeometry(0.62, 32), new T.MeshStandardMaterial({ map: TEX[q], transparent: true, side: T.DoubleSide, depthWrite: false })); disc.rotation.x = -Math.PI / 2;
    disc.position.y = y + 0.01; stack.add(disc); const hp = X.cyl(0.5, 0.56, 1, heapM, { seg: 24 }); hp.position.y = y + 0.015; hp.scale.y = 0.001; stack.add(hp); sieveH.push(hp); });
  const rod = X.cyl(0.03, 0.03, 2.6, "#94a3b8", { m: 0.9 }); rod.position.y = 1.3; stack.add(rod); const arm = X.box(0.08, 0.08, 1.0, "#94a3b8"); arm.position.set(0, 3.84, -0.5); stack.add(arm);
    stack.position.set(TX0, 0.25, 0); K.root.add(stack);
  X.tag(stack, "Шигшүүрийн багц: 2, 1, 0.5, 0.25 мм"); const bal = balance(X, K, [4.5, 0, 0.5], -0.2);
  const dish = [0, 1, 2, 3].map((q) => { const g = K.group(X.cyl(0.26, 0.22, 0.07, "#cbd5e1", { m: 0.7 })), hp = X.cyl(0.02, 0.2, 1, heapM, { seg: 16 }); hp.position.y = 0.06; hp.scale.y = 0.001; g.add(hp);
    K.put(g, 3.2 + q * 0.62, 0, 1.9); X.tag(g, `Аяга: ${["> 2", "1–2", "0.5–1", "0.25–0.5"][q]} мм-ийн хуурай бөөгнөрөл`); return hp; });
  const board = K.board({ w: 3.8, h: 2.6, at: [4.9, 0, -1.7], ry: -0.28, y: 1.0, title: "Нойтон шигшүүрийн үр дүн", draw: drawRes });
  const lblS = K.label("", [-4.6, 1.6, 0.3]);
  function pedsFor(sm) {
    for (const k of TY) PEDS[k].visible = false; const im = PEDS[sm.ty], R = rx(hash(st.seed, 17, sm.i)), mm = Math.sqrt(sm.sz[0] * sm.sz[1]), vis = 0.1 + 0.11 * Math.log2(1 + mm);
    im.visible = true; pedM.color.copy(X.col(sm.hex)); const nx = Math.max(2, Math.floor(3.0 / (vis * 1.3))), nz = Math.max(2, Math.floor(2.0 / (vis * 1.3))), sx = 3.0 / nx, sz = 2.0 / nz;
    let n = 0; for (let j = 0; j < nz && n < NI; j++) for (let i = 0; i < nx && n < NI; i++) { const s = vis * (0.7 + 0.6 * R()), up = sm.ty === "pris" || sm.ty === "colm", fl = sm.ty === "plat";
      if (up) _e4.set((R() - 0.5) * 0.25, R() * TAU, (R() - 0.5) * 0.25); else if (fl) _e4.set((R() - 0.5) * 0.3, R() * TAU, (R() - 0.5) * 0.3); else _e4.set(R() * TAU, R() * TAU, R() * TAU);
      const hy = up ? 0.5 : fl ? 0.1 : 0.42; _s4.set(s * (sm.ty === "crum" ? 0.8 + 0.4 * R() : 1), s * (sm.ty === "crum" ? 0.7 + 0.4 * R() : 1), s * (sm.ty === "crum" ? 0.8 + 0.4 * R() : 1));
      _p4.set(-4.6 + (i - (nx - 1) / 2) * sx + (R() - 0.5) * sx * 0.25, 0.1 + hy * _s4.y, 0.3 + (j - (nz - 1) / 2) * sz + (R() - 0.5) * sz * 0.2);
      im.setMatrixAt(n++, _m4.compose(_p4, _q4.setFromEuler(_e4), _s4)); }
    _m4.makeScale(0, 0, 0); for (; n < NI; n++) im.setMatrixAt(n, _m4); im.instanceMatrix.needsUpdate = true;
  }
  const lastRun = () => st.runs.filter((r) => r[0] === P.smp % 6).pop() || st.runs[st.runs.length - 1] || null;
  function show(m, p = 1) { wtrM.color.copy(cW).lerp(heapM.color, m ? clamp(m[4] / 30 * p, 0, 0.75) : 0); sieveH.forEach((h, q) => (h.scale.y = Math.max(0.001,
    (m ? m[q] : 0) / 50 * 0.5 * p + (q === 0 ? (1 - p) * 0.4 : 0)))); dish.forEach((h, q) => (h.scale.y = Math.max(0.001, p >= 1 && m ? m[q] / 50 * 0.6 : 0.001))); }
  function sel() { smp = sSet(st.seed); cur = smp[+P.smp % 6]; pedsFor(cur); heapM.color.copy(X.col(cur.hex)); lblS.set(`Дээж №${+P.smp % 6 + 1}`); const r = lastRun();
    show(r && r[0] === +P.smp % 6 ? r.slice(3) : null); board.dirty(); bars(); }
  function bars() { const L0 = []; for (let i = 0; i < 6; i++) for (const w of [0, 1]) { const r = st.runs.filter((q) => q[0] === i && q[1] === w).pop();
    if (r) L0.push([`№${i + 1} ${w ? "хурдан" : "удаан"}`, +mwdOf(r.slice(3)).toFixed(2), w ? "#f97316" : "#2563eb"]); }
    X.bars(L0); }
  function drawRes(c, W, H) {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); const r = lastRun(), x = W * 0.64, y0 = H - 84, X0 = 24, XW = W - 48, mx = (v) => X0 + clamp(v / 3, 0, 1) * XW;
    tx(c, r ? `Дээж №${r[0] + 1} · ${r[1] ? "хурдан" : "удаан"} чийгшүүлэлт · ${r[2]} мин` : "Шигшүүр ажиллуулаагүй — 50 г агрегат (2–5 мм)", 24, 36, { s: 28, w: 800, c: "#1e3a8a", max: W - 48 });
    const m = r ? r.slice(3) : [0, 0, 0, 0, 0], nm = ["> 2 мм", "1–2 мм", "0.5–1 мм", "0.25–0.5", "< 0.25 мм"], col = ["#7c2d12", "#b45309", "#d97706", "#f59e0b", "#94a3b8"];
    KIT.bars(c, 24, 70, W * 0.58, H - 200, m.map((v, i) => [nm[i], v, col[i], r ? nf(v, 1) + " г" : "—"]), { max: 50, s: 24 });
    const wsa = wsaOf(m), mwd = mwdOf(m); tx(c, "WSA (> 0.25 мм)", x, 110, { s: 24, c: "#475569" }); tx(c, r ? nf(wsa, 1) + " %" : "—", x, 150, { s: 38, w: 800, c: "#0f172a" });
    tx(c, "MWD", x, 210, { s: 24, c: "#475569" }); tx(c, r ? nf(mwd, 2) + " мм" : "—", x, 250, { s: 38, w: 800, c: "#0f172a" });
    if (r) tx(c, MWDC(mwd), x, 305, { s: 26, w: 700, c: mwd >= 1.3 ? "#15803d" : mwd >= 0.8 ? "#b45309" : "#b91c1c", max: W - x - 12 });
    tx(c, "Тогтвортой байдлын шкал (MWD, мм)", X0, y0 - 30, { s: 24, w: 700, c: "#334155" }); const BR = [0, 0.4, 0.8, 1.3, 2, 3], BC = ["#991b1b", "#ef4444", "#f59e0b", "#84cc16", "#15803d"];
    for (let i = 0; i < 5; i++) { c.fillStyle = BC[i]; c.fillRect(mx(BR[i]), y0, mx(BR[i + 1]) - mx(BR[i]), 26); }
    BR.forEach((v) => tx(c, String(v), mx(v), y0 + 50, { s: 22, a: "center", c: "#475569" }));
    if (r) { const px = mx(mwd); c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(px, y0 - 2); c.lineTo(px - 12, y0 - 20); c.lineTo(px + 12, y0 - 20); c.closePath(); c.fill(); }
  }
  function score() {
    const corr = smp.filter((s, q) => st.ids[q] === s.ty).length, R0 = st.runs, key = (r) => r[1] + "|" + r[2], by = {}; R0.forEach((r) => (by[key(r)] ||= new Set()).add(r[0]));
    const c2 = Object.values(by).some((s) => s.size >= 3), c3 = smp.some((s, q) => [0, 1].every((w) => R0.some((r) => r[0] === q && r[1] === w && R0.some((u) => u[0] === q && u[1] !== w && u[2] === r[2]))));
    const c4 = R0.some((r) => R0.some((u) => u[0] === r[0] && u[1] === r[1] && u[2] !== r[2])), c5 = st.meas.filter((v) => v > 0).length >= 3;
    const c6 = R0.some((r, i) => R0.some((u, j) => j !== i && u[0] === r[0] && u[1] === r[1] && u[2] === r[2])), p1 = 5 * corr;
    const sc = p1 + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0);
    const rows = smp.map((s, q) => { const r = R0.filter((u) => u[0] === q && !u[1]).pop(); return `<tr><td>№${q + 1}</td><td>${esc(s.n)}</td><td>${esc(ST[s.ty])}</td><td>${ok(st.ids[q] === s.ty)} ` +
      `${esc(ST[st.ids[q]] || "—")}</td><td>${r ? nf(mwdOf(r.slice(3)), 2) + " мм — " + MWDC(mwdOf(r.slice(3))) : "—"}</td></tr>`; }).join("");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(corr >= 4)} Бүтцийн төрөл: ${corr}/6 зөв (5 оноо тус бүр) — ${p1}/30<br>${ok(c2)} Нэг нөхцөлд 3-аас олон дээж шигшсэн (20) · ` +
      `${ok(c3)} Удаан ба хурдан чийгшүүлэлтийг харьцуулсан (15)<br>${ok(c4)} Шигших хугацааны нөлөө (10) · ${ok(c5)} 3-аас олон дээжийн бөөгнөрлийг хэмжсэн (10) · ${ok(c6)} Давтан хэмжилт (15)` +
      `<table><tr><th>№</th><th>Дээж</th><th>Бүтэц</th><th>Таны</th><th>MWD (удаан)</th></tr>${rows}</table>Лавлах (Ле Биссонне, 1996): MWD < 0.4 мм маш тогтворгүй … > 2 мм маш тогтвортой.`);
    X.step(5);
  }
  const dur = () => 0.22 * (+P.tw || 10);
  return {
    title: "Хөрсний бүтэц: бөөгнөрлийн төрөл ба усан тэсвэр (нойтон шигшүүр)",
    goal: "Зургаан дээжийн <b>бүтцийн төрөл</b>-ийг (мөхлөг, үйрмэг, хавтгай, призм, баганан, бөөн) бөөгнөрлийн хэлбэр, хэмжээгээр тодорхойлж, <b>нойтон шигшүүр</b>-ээр (Йодер) " +
      "усан тэсвэрт бөөгнөрөл (WSA) ба жигнэсэн дундаж диаметр (MWD)-ийг хэмжих; газар ашиглалт, чийгшүүлэх арга, шигших хугацааны нөлөөг харьцуулах.",
    kit: ["Бөөгнөрлийн 6 дээж (50 г, 2–5 мм)", "Лупа, штангенциркуль", "Йодерын нойтон шигшүүр: 2, 1, 0.5, 0.25 мм", "Хатаах шүүгээ 105 °C", "Жин 0.01 г, 4 аяга"],
    theory: "<b>Бүтэц:</b> мөхлөг (бөөрөнхий, 1–10 мм, ялзмагт A үе), үйрмэг (сүвэрхэг мөхлөг), хавтгай (хэвтээ хавтан — талхлалт, E үе), бөөн (олон талт, B үе, хагалгаа), " +
      "призм (босоо, хавтгай оройтой — Bk), баганан (босоо, бөөрөнхий цайвар оройтой — солонецийн Btn).<br><b>Нойтон шигшүүр:</b> агрегатыг усанд норгоод шигшүүрийн багцыг " +
      "минутад 30 удаа дээш доош хөдөлгөнө; шигшүүр бүрийн хуурай масс m<sub>i</sub>. WSA = Σ m<sub>i</sub>(> 0.25 мм)/m<sub>0</sub>·100 %, MWD = Σ x̄<sub>i</sub>·m<sub>i</sub>/m<sub>0</sub> " +
      "(x̄ — шигшүүрийн дундаж: 3.5, 1.5, 0.75, 0.375, 0.125 мм).<br><b>Хурдан чийгшүүлэлт:</b> сүвэнд хавчигдсан агаар шахагдаж бөөгнөрлийг задална (slaking); ялзмаг, Ca²⁺ бэхжүүлнэ, Na⁺ задална. " +
      "Задралын загвар — сургалтын утга.",
    safety: "Шигшүүрийн хөдөлгүүрийг усгүй бүү ажиллуул; цахилгааны залгуурыг устай савнаас хол байлга. Шилэн сав хагарвал хэлтэрхийг бээлийтэй цэвэрлэнэ. " +
      "105 °C-ийн шүүгээнээс аягыг хавчуураар гаргаж, эксикаторт хөргөөд жигнэнэ.",
    steps: ["Дээж бүрийн бөөгнөрлийг лупаар ажиглаж, бүтцийн төрлийг сонгоод «Бүтцийг тодорхойлох».", "«Хэмжих» — штангенциркулээр бөөгнөрлийн дундаж хэмжээ.",
      "«Нойтон шигшүүр ажиллуулах» — 3-аас олон дээжийг ижил нөхцөлөөр.", "Нэг дээжийг удаан ба хурдан чийгшүүлэлтээр харьцуулна.",
      "Шигших хугацааг өөрчилж, давтан хэмжинэ.", "«Дүгнэлт» — оноо, тогтвортой байдлын анги."],
    params: [
      { k: "smp", n: "Дээж", opts: [0, 1, 2, 3, 4, 5].map((i) => [i, `№${i + 1}`]), v: 0 },
      { k: "ty", n: "Бүтцийн төрөл (таны дүгнэлт)", opts: TY.map((k) => [k, ST[k]]), v: "gran" },
      { k: "wet", n: "Чийгшүүлэх арга", opts: [["slow", "Удаан (капилляраар, 10 мин)"], ["fast", "Хурдан (шууд усанд дүрэх)"]], v: "slow" },
      { k: "tw", n: "Шигших хугацаа", u: "мин", min: 2, max: 20, step: 2, v: 10 },
    ],
    actions: [{ k: "id", n: "Бүтцийг тодорхойлох", icon: "search" }, { k: "meas", n: "Хэмжих (штангенциркуль)", icon: "pen" }, { k: "sieve", n: "Нойтон шигшүүр ажиллуулах", icon: "play", pri: true },
      { k: "new", n: "Шинэ дээжүүд", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Дээж, чийгшүүлэлт", y: "MWD, мм", type: "line", series: [], lines: [{ y: 0.8, n: "тогтворгүй < 0.8", c: "#dc2626" }, { y: 1.3, n: "тогтвортой ≥ 1.3", c: "#16a34a" }] },
    cols: ["Дээж", "Ажиглалт / чийгшүүлэлт", "t, мин", "> 2 / 1–2 / 0.5–1 / 0.25–0.5 мм, г", "WSA, %", "MWD, мм"],
    view: K.view({ w: 15.5, h: 7.4, target: [-0.2, SM ? 2.7 : 2.1, 0.2], dir: [0, 0.42, 1] }),
    reset() { st.seed = seed0(); st.ids = ["", "", "", "", "", ""]; st.meas = [0, 0, 0, 0, 0, 0]; st.runs = []; st.nr = 0; st.nm = 0; st.pend = null; pm = null; X.clearRows(); X.result(null); sel(); },
    onParam(k) { if (k === "smp") { sel(); X.step(0); } else if (k === "wet") X.step(3); else if (k === "tw") X.step(4); },
    onAction(k) {
      const q = +P.smp % 6, nm = `№${q + 1} ${sh(cur.n)}`;
      if (k === "id") { st.ids[q] = P.ty; X.row([nm, `бүтэц: ${ST[P.ty]}`, "—", "—", "—", "—"]); X.note(`№${q + 1}: ${ST[P.ty]}`); X.step(0); }
      else if (k === "meas") { const R = rx(hash(st.seed, 13, q, st.nm++)); let s = 0; for (let i = 0; i < 10; i++) s += Math.exp(lerp(Math.log(cur.sz[0]), Math.log(cur.sz[1]), R()));
        st.meas[q] = +(s / 10).toFixed(1); X.row([nm, `хэмжээ (10 бөөгнөрөл): ${nf(st.meas[q], 1)} мм`, "—", "—", "—", "—"]); X.step(1); }
      else if (k === "sieve") { if (st.pend) { X.note("Шигшүүр ажиллаж байна…", true); return; } st.pend = { s: q, w: P.wet === "fast" ? 1 : 0, tw: Math.round(+P.tw), el: 0, n: st.nr++ }; pm = null;
        show(null, 0); X.note(`Шигшиж байна: ${st.pend.tw} мин`); }
      else if (k === "new") { st.seed = seed0(); st.ids = ["", "", "", "", "", ""]; st.meas = [0, 0, 0, 0, 0, 0]; st.runs = []; st.pend = null; pm = null; X.clearRows(); X.result(null); sel(); X.note("Шинэ дээжүүд"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); const pd = st.pend; if (!pd) { stack.position.y += (0.25 - stack.position.y) * Math.min(1, dt * 6); return; }
      pd.el += dt; osc += dt * 7.5; stack.position.y = 0.25 + 0.16 * Math.sin(osc); wheel.rotation.y = osc; const D0 = 0.22 * pd.tw, sm = smp[pd.s];
      const m = pm || (pm = sieveRun(sm, pd.w, pd.tw, rx(hash(st.seed, 9, pd.n)))); show(m, Math.min(1, pd.el / D0));
      if (pd.el >= D0) { st.pend = null; pm = null; st.runs.push([pd.s, pd.w, pd.tw, ...m]); if (st.runs.length > 30) st.runs.shift();
        X.row([`№${pd.s + 1} ${sh(sm.n)}`, pd.w ? "хурдан" : "удаан", pd.tw, `${nf(m[0], 1)} / ${nf(m[1], 1)} / ${nf(m[2], 1)} / ${nf(m[3], 1)}`, nf(wsaOf(m), 1), nf(mwdOf(m), 2)]);
        bal.set(nf(m[0] + m[1] + m[2] + m[3], 2) + " г"); show(m, 1); board.dirty(); bars(); X.step(2); X.note(`MWD = ${nf(mwdOf(m), 2)} мм (${MWDC(mwdOf(m))})`); }
    },
    read: () => { const q = +P.smp % 6, r = st.runs.filter((u) => u[0] === q).pop(), pd = st.pend;
      return [["Дээж", `№${q + 1} — ${cur.n}`], ["Бүтэц (таны дүгнэлт)", ST[st.ids[q]] || "тодорхойлоогүй"], ["Бөөгнөрлийн дундаж хэмжээ", st.meas[q] ? nf(st.meas[q], 1) : "—", "мм"],
        ["Шигшүүр", pd ? `${nf(Math.min(pd.tw, pd.el / 0.22), 0)}/${pd.tw} мин` : "зогссон"], ["WSA (энэ дээж, сүүлийн)", r ? nf(wsaOf(r.slice(3)), 1) : "—", "%"],
        ["MWD (энэ дээж, сүүлийн)", r ? nf(mwdOf(r.slice(3)), 2) : "—", "мм"], ["Тогтвортой байдал", r ? MWDC(mwdOf(r.slice(3))) : "—"]]; },
    busy: () => !!st.pend,
    snap: () => pack({ seed: st.seed, ids: st.ids, meas: st.meas, runs: st.runs, nr: st.nr, nm: st.nm, pend: st.pend }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.ids = [0, 1, 2, 3, 4, 5].map((i) => (Array.isArray(s.ids) && TY.includes(s.ids[i]) ? s.ids[i] : ""));
      st.meas = [0, 1, 2, 3, 4, 5].map((i) => num(Array.isArray(s.meas) ? s.meas[i] : 0, 0, 200, 0));
      st.runs = arr(s.runs, 30).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [Math.round(num(r[0], 0, 5, 0)), r[1] ? 1 : 0, Math.round(num(r[2], 1, 30, 10)), ...r.slice(3, 8).map((v) => num(v, 0, 50,
        0))]);
      st.nr = Math.round(num(s.nr, 0, 1e6, 0)); st.nm = Math.round(num(s.nm, 0, 1e6, 0)); const p = s.pend;
      st.pend = p && typeof p === "object" ? { s: Math.round(num(p.s, 0, 5, 0)), w: p.w ? 1 : 0, tw: Math.round(num(p.tw, 2, 20, 10)), el: num(p.el, 0, 10, 0), n: Math.round(num(p.n, 0, 1e6, 0)) } : null; pm = null;
      if (sd !== st.seed) st.seed = sd; sel();
    },
    dispose() {},
  };
};

/* ======================= dens — эзэлхүүний ба хатуу хэсгийн нягт ======================= */
const DSITE = [
  { n: "Онгон хээр", rb: [1.04, 1.16, 1.27, 1.33, 1.41], om: [5.5, 4.2, 2.8, 1.9, 1.1], w: [0.27, 0.24, 0.22, 0.2, 0.18] },
  { n: "Тариалан: мөр хооронд", rb: [1.16, 1.28, 1.4, 1.6, 1.44], om: [3.1, 2.9, 2.6, 1.6, 1.0], w: [0.2, 0.22, 0.22, 0.19, 0.18] },
  { n: "Тариалан: тракторын дугуйн мөр", rb: [1.55, 1.7, 1.76, 1.72, 1.5], om: [3.0, 2.8, 2.5, 1.6, 1.0], w: [0.18, 0.19, 0.19, 0.18, 0.18] },
  { n: "Шилмүүст ой", rb: [0.7, 1.0, 1.2, 1.32, 1.43], om: [12, 5.2, 2.6, 1.5, 0.8], w: [0.42, 0.3, 0.24, 0.21, 0.19] },
  { n: "Талхлагдсан бэлчээр", rb: [1.44, 1.5, 1.46, 1.42, 1.43], om: [3.4, 2.6, 1.9, 1.4, 0.9], w: [0.15, 0.16, 0.17, 0.17, 0.17] },
];
const DEP = [[0, 5], [10, 15], [20, 25], [30, 35], [50, 55]], VCORE = Math.PI * 2.525 ** 2 * 5.0, TARE = 98.4;
// USDA NRCS (2008) Soil Quality Indicators: Bulk Density — [тохиромжтой <, нөлөөлж эхлэх, хязгаарлах >], г/см³
const NRCS = { sand: { n: "элс, шавранцар элс", t: [1.6, 1.69, 1.8] }, loam: { n: "элсэрхэг шавранцар, шавранцар", t: [1.4, 1.63, 1.8] },
  scl: { n: "элсэрхэг шаварлаг, шаварлаг шавранцар", t: [1.4, 1.6, 1.75] }, silt: { n: "тоос, тоосорхог шавранцар", t: [1.3, 1.6, 1.75] },
  sicl: { n: "тоосорхог шаварлаг шавранцар", t: [1.4, 1.55, 1.65] }, clay: { n: "шавар (> 45 %)", t: [1.1, 1.39, 1.47] } };
const JUD = { ideal: "Тохиромжтой", affect: "Үндэсний ургалтад нөлөөлнө", restrict: "Үндсийг хязгаарлана" }, JK = Object.keys(JUD);
const jOf = (rb, tex) => { const t = NRCS[tex].t; return rb < t[0] ? "ideal" : rb < t[2] ? "affect" : "restrict"; };
const rer = (rb, tex) => { const t = NRCS[tex].t; return rb <= t[0] ? 1 : rb <= t[1] ? 1 - 0.5 * (rb - t[0]) / (t[1] - t[0]) : rb < t[2] ? 0.5 * (1 - (rb - t[1]) / (t[2] - t[1])) : 0; };
const rsOf = (om, rm) => 100 / (om / 1.4 + (100 - om) / rm);
const DPROF = [
  [{ c: "A", b: 28, col: ["10YR", 3, 2], st: "gran", rt: 3, bd: "g", bs: "w" }, { c: "Bw", b: 44, col: ["10YR", 4, 3], st: "blok", rt: 2, bd: "g" }, { c: "Bk", b: 70, col: ["10YR", 6, 3], st: "pris", ca: 3, rt: 1 }],
  [{ c: "Ap", b: 24, col: ["10YR", 4, 2], st: "blok", rt: 2, bd: "a" }, { c: "Ap2", b: 35, col: ["10YR", 4, 2], st: "plat", rt: 1, bd: "c" }, { c: "Bw", b: 50, col: ["10YR", 5, 3], st: "blok", rt: 1, bd: "g" },
    { c: "Bk", b: 70, col: ["10YR", 6, 3], st: "pris", ca: 3 }],
  [{ c: "Ap", b: 24, col: ["10YR", 4, 1], st: "mass", rt: 1, bd: "a" }, { c: "Ap2", b: 36, col: ["10YR", 4, 2], st: "plat", bd: "c" }, { c: "Bw", b: 52, col: ["10YR", 5, 3], st: "blok", bd: "g" },
    { c: "Bk", b: 70, col: ["10YR", 6, 3], st: "pris", ca: 3 }],
  [{ c: "O", b: 4, col: ["7.5YR", 2, 2], st: "litt", rt: 2, bd: "a" }, { c: "A", b: 13, col: ["10YR", 3, 1], st: "crum", rt: 3, bd: "c" }, { c: "E", b: 20, col: ["10YR", 6, 2], st: "plat", rt: 1, bd: "a", bs: "w" },
    { c: "Bs", b: 46, col: ["7.5YR", 4, 6], st: "blok", rt: 1, bd: "g" }, { c: "C", b: 70, col: ["10YR", 6, 4], st: "sgl", sk: 0.2 }],
  [{ c: "A", b: 16, col: ["10YR", 4, 2], st: "plat", rt: 2, bd: "c" }, { c: "Bw", b: 42, col: ["10YR", 5, 3], st: "blok", rt: 1, bd: "g" }, { c: "Bk", b: 70, col: ["10YR", 6, 3], st: "pris", ca: 3 }],
];
M.dens = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), cores: [], pyc: [], evals: [], cur: null, n: 0 };
  let fld = null;
  const pit = pitModel(X, K, G, { at: [-4.0, 0, -0.6], W: 4.4, D: 3.0, H: 4.4, nw: 2.4, nd: 1.3, maxD: 60, tag: "Хөрсний зүсэлт (0–60 см) — цилиндрээр дээж авах хана" });
  const grass = G.trees(70, { kind: "grass", scale: 1.4 }), con = G.trees(4, { kind: "conifer", scale: 1.8 }), Rg = rx(hash(2, 2)), gp = topPts(pit, 70, Rg, false), tp = topPts(pit, 4, Rg, true);
  const ringW = coreRing(X, K, "#6b5440"); K.root.add(ringW.g); X.tag(ringW.g, "Цилиндр дээж авагч: d = 5.05 см, h = 5.0 см, V = 100.15 см³");
  const hammer = K.group(K.sculpt("gs-ham", (s) => s.cyl(0.035, 0.035, 0.9, 0, 0, 0, "#92400e").box(0.34, 0.16, 0.16, 0, 0.86, 0, "#475569", { m: 1 }))); K.root.add(hammer);
  X.tag(hammer, "Резинэн алх ба чиглүүлэгч");
  const bal = balance(X, K, [-0.7, 0, 1.3], 0.15), ov = oven(X, K, [1.3, 0, -1.6], -0.1);
  const pyc = X.vessel("flask", { r: 0.38, h: 1.0, color: "#9fc6e8", level: 0.85, op: 0.55 }); const stp = X.cyl(0.08, 0.1, 0.24, X.glass(), { seg: 16 }); stp.position.y = 1.0; pyc.g.add(stp);
  K.put(pyc.g, 2.4, 0, 1.5); X.tag(pyc.g, "Пикнометр 50 мл (капиллиртай бөглөө)"); const pycS = K.put(X.cyl(0.24, 0.3, 0.12, K.own("#6b5440", { r: 0.9 }), { seg: 20 }), 2.4, 0.05, 1.5);
  const bk = X.vessel("beaker", { r: 0.34, h: 0.8, color: "#bfdbfe", level: 0.6, op: 0.45 }); K.put(bk.g, 3.2, 0, 1.7); X.tag(bk.g, "Нэрмэл ус (буцалгаж агааргүйжүүлсэн)");
  // ризотрон (үндэсний шилэн хайрцаг)
  const RX = 5.0, RZ = -0.5, RT = 3.6, RS = 3.4 / 60; K.put(K.sculpt("gs-rhiz", (s) => s.box(2.4, 0.12, 0.6, 0, 0, 0, "#475569").box(2.3, 3.6, 0.04, 0, 0.12, -0.24, "#334155")
    .box(0.06, 3.7, 0.56, -1.17, 0.12, 0, "#64748b", { m: 1 }).box(0.06, 3.7, 0.56, 1.17, 0.12, 0, "#64748b", { m: 1 })), RX, 0, RZ);
  X.tag(K.put(X.box(2.28, 3.6, 0.02, K.own("#e0f2fe", { op: 0.14 })), RX, 0.12, RZ + 0.27), "Ризотрон — үндэс нягт давхаргад хэрхэн ургахыг шилээр харна");
  const LB = [[0, 7.5], [7.5, 17.5], [17.5, 27.5], [27.5, 42.5], [42.5, 60]], layM = LB.map(() => K.own("#6b5440", { r: 0.95 })), clsM = LB.map(() => K.own("#22c55e", { e: "#22c55e", ei: 0.3 }));
  LB.forEach(([a, b], i) => { K.put(X.box(2.1, (b - a) * RS - 0.005, 0.38, layM[i]), RX, RT - b * RS, RZ); K.put(X.box(0.12, (b - a) * RS - 0.02, 0.4, clsM[i]), RX + 1.2, RT - b * RS + 0.01, RZ); });
  const rootI = K.inst(K.rodGeo(), 170, { r: 0.6 }); for (let i = 0; i < 170; i++) rootI.color(i, "#f5e9cf");
  const plant = K.group(K.sculpt("gs-plant", (s) => { s.cyl(0.025, 0.035, 1, 0, 0, 0, "#4d7c0f");
    for (let k = 0; k < 7; k++) { const a = k * 2.4;
      s.sph(0.1, Math.cos(a) * 0.14, 0.35 + k * 0.08, Math.sin(a) * 0.1, k % 2 ? "#65a30d" : "#4d7c0f", { sx: 0.35, sy: 3.2, sz: 0.35, rz: Math.cos(a) * 0.7, rx: Math.sin(a) * 0.5 }); } }));
  K.put(plant, RX, RT, RZ + 0.05); const lblD = K.label("", [0, 0, 0], { cls: "hot" }), lblR = K.label("", [RX, RT + 1.5, RZ], { wide: true });
  const field = (seed) => { const R = rx(hash(seed, 71)), t0 = R.pick(["loam", "silt", "scl"]), rm = 2.63 + 0.07 * R();
    return DSITE.map((s, i) => ({ tex: i === 3 ? "loam" : i === 4 ? R.pick(["scl", "sicl"]) : t0, rb: s.rb.map((v) => v * (1 + 0.025 * R.g())), om: s.om, w: s.w.map((v) => v * (1 + 0.08 * R.g())), rm })); };
  const si = () => +P.site % 5, di = () => +P.dep % 5, here = () => st.cores.filter((c) => c[0] === si() && c[1] === di());
  const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN), sdv = (a) => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)) : NaN; };
  const wallPos = () => { const d = (DEP[di()][0] + DEP[di()][1]) / 2; return [pit.at[0], pit.yOf(d), pit.at[2] + pit.bz + 0.1]; };
  function placeRing(onBal) { if (onBal) { ringW.g.position.set(-0.7, bal.top, 1.18); ringW.g.rotation.set(0, 0, 0); } else { const p = wallPos(); ringW.g.position.set(...p); ringW.g.rotation.set(-Math.PI / 2, 0, 0); }
    const p = wallPos(); hammer.position.set(p[0] + 0.5, p[1] - 0.45, p[2] + 0.35); hammer.rotation.set(0, 0, 0.5); }
  function roots() {
    const f = fld[si()], R = rx(hash(5, si())); let n = 0, deep = 0;
    for (let r = 0; r < 11; r++) { let x = (R() - 0.5) * 0.4, y = 0, a = (R() - 0.5) * 0.9, side = 0;
      for (let q = 0; q < 16 && n < 170; q++) { const dcm = y / RS, li = LB.findIndex(([u, v]) => dcm >= u && dcm < v), e = rer(f.rb[li < 0 ? 4 : li], f.tex);
        if (e < 0.15) { a = (a >= 0 ? 1 : -1) * 1.4; if (++side > 2) break; } const L0 = 0.26 * (0.35 + 0.65 * e), nx = clamp(x + Math.sin(a) * L0, -1.0, 1.0), ny = y + Math.cos(a) * L0;
        if (ny > 3.35) break; rootI.seg(n++, [RX + x, RT - y, RZ + 0.2], [RX + nx, RT - ny, RZ + 0.2], 0.016 * (1 - q / 20)); x = nx; y = ny; deep = Math.max(deep, y); a += (R() - 0.5) * 0.55; if (e >= 0.15) a *= 0.8;
          } }
    for (; n < 170; n++) rootI.hide(n); plant.scale.setScalar(0.55 + 0.6 * deep / 3.35); return deep / RS;
  }
  let rootD = 0;
  function site() {
    const f = fld[si()], hz = mkHz(DPROF[si()]); pit.set(hz, st.seed + si()); pit.cap(si() === 3 ? "#5b4426" : si() === 4 ? "#8d8a52" : si() === 0 ? "#5e7f34" : "#7a6a44");
    for (let i = 0; i < 70; i++) { const p = gp[i]; if (si() === 3 && i % 3) grass.hide(i); else grass.set(i, p[0], p[1], p[2], si() === 4 ? 0.5 : 1, si() === 1 || si() === 2 ? 0.7 : 0.2); }
    for (let i = 0; i < 4; i++) { const p = tp[i]; if (si() === 3) con.set(i, p[0], p[1], p[2], 1); else con.hide(i); }
    LB.forEach(([a, b], i) => { const m = (a + b) / 2, h = hz.find((q) => m < q.b) || hz[hz.length - 1]; layM[i].color.copy(X.col(munHex(h.col))); const j = jOf(f.rb[i], f.tex);
      const hx = j === "ideal" ? "#22c55e" : j === "affect" ? "#f59e0b" : "#ef4444"; clsM[i].color.copy(X.col(hx)); clsM[i].emissive.copy(X.col(hx)); });
    rootD = roots(); lblR.set(`Үндэс ≈ ${nf(rootD, 0)} см`); const t = NRCS[f.tex].t;
    X.chartCfg({ lines: [{ y: t[0], n: `тохиромжтой < ${t[0]}`, c: "#16a34a" }, { y: t[2], n: `хязгаарлана > ${t[2]}`, c: "#dc2626" }] }); pos();
  }
  function pos() { placeRing(!!st.cur); const p = wallPos(); lblD.set(`${DEP[di()][0]}–${DEP[di()][1]} см`).at([p[0] - pit.nw / 2 - 0.2, p[1], p[2] + 0.2]);
    bal.set(st.cur ? nf(TARE + st.cur[2], 2) + " г" : "0.00 г"); }
  function chart() { for (let s = 0; s < 5; s++) { const pts = []; for (let d = 0; d < 5; d++) { const v = st.cores.filter((c) => c[0] === s && c[1] === d).map((c) => c[2]);
    if (v.length) pts.push([(DEP[d][0] + DEP[d][1]) / 2, +mean(v).toFixed(3)]); }
    X.plotSet(s, pts); } }
  function score() {
    const keys = {}; st.cores.forEach((c) => (keys[c[0] + "|" + c[1]] ||= []).push(c[2])); const kv = Object.entries(keys);
    const rep = kv.filter(([, v]) => v.length >= 3).map(([k, v]) => [k, sdv(v) / mean(v)]), c1 = rep.some(([, cv]) => cv < 0.05);
    const c2 = kv.length >= 3 && kv.some(([k]) => k.startsWith("2|") || k === "1|3"), py = st.pyc.filter((p) => p[2]), c3 = py.length > 0;
    const c3b = py.some((p) => Math.abs(p[3] - rsOf(fld[p[0]].om[p[1]], fld[p[0]].rm)) <= 0.03), ne = st.evals.length, cr = st.evals.filter((e) => e[3]).length;
    const p4 = ne >= 2 ? Math.round(20 * cr / ne) : ne ? Math.round(10 * cr) : 0, mk = (s, d) => mean(keys[s + "|" + d] || []);
    const dl = [0, 1, 2, 3, 4].map((d) => mk(2, d) - mk(1, d)).filter((v) => v === v), pan = mk(1, 3) - mk(1, 1), c5 = dl.some((v) => v >= 0.15) || pan >= 0.15;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c3b ? 10 : 0) + p4 + (c5 ? 15 : 0);
    const ev = st.evals.map((e) => `${esc(sh(DSITE[e[0]].n))} ${DEP[e[1]][0]}–${DEP[e[1]][1]} см: ${ok(e[3])} ${esc(JUD[e[2]])}`).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг цэгт ≥ 3 давталт, CV < 5 % (20)${rep.length ? ` — CV ${rep.map(([, v]) => nf(v * 100, 1) + " %").join(", ")}` : ""}<br>` +
      `${ok(c2)} ${kv.length} цэгт хэмжсэн, дугуйн мөр эсвэл хагалгааны улыг оруулсан (20)<br>${ok(c3)} Пикнометрийг агааргүйжүүлж хийсэн (15) · ${ok(c3b)} ρs ±0.03 г/см³ нарийвчлалтай (10)<br>` +
      `${ok(p4 >= 15)} Үндэсний нөхцлийн үнэлгээ ${cr}/${ne} зөв (20) — ${p4}${ev ? `<br><small>${ev}</small>` : ""}<br>${ok(c5)} Нягтралыг тоогоор харьцуулсан: Δρb ≥ 0.15 г/см³ (15)` +
      (dl.length ? ` — дугуйн мөр − мөр хооронд: ${dl.map((v) => nf(v, 2)).join(", ")}` : "") + `<br>Лавлах (USDA NRCS): ${esc(NRCS[fld[si()].tex].n)} — тохиромжтой < ${NRCS[fld[si()].tex].t[0]}, ` +
      `хязгаарлана > ${NRCS[fld[si()].tex].t[2]} г/см³.`);
    X.step(5);
  }
  return {
    title: "Хөрсний нягт: цилиндр, пикнометр ба ургамлын үндэс",
    goal: "Цилиндрээр (100 см³) хөндөгдөөгүй дээж авч <b>эзэлхүүний нягт ρb = M<sub>хуурай</sub>/V</b>, чийгийг; пикнометрээр <b>хатуу хэсгийн нягт ρs</b>-ийг тодорхойлох; " +
      "газар ашиглалт (онгон, тариалан, тракторын мөр, ой, бэлчээр) ба гүнээр нягтралыг харьцуулж, <b>үндэсний ургалтын босго</b>-той (бүтцийн ангиар) үнэлэх.",
    kit: ["Цилиндр дээж авагч d 5.05 × h 5.0 см", "Резинэн алх, хутга", "Жин 0.01 г", "Хатаах шүүгээ 105 °C, 24 ц", "Пикнометр 50 мл, нэрмэл ус", "Ризотрон (үндэсний хайрцаг)"],
    theory: "<b>Эзэлхүүний нягт:</b> ρb = M<sub>хуурай</sub>/V (г/см³), V = πd²h/4 = 100.15 см³. Жингийн чийг θ<sub>g</sub> = (M<sub>нойтон</sub> − M<sub>хуурай</sub>)/M<sub>хуурай</sub>.<br>" +
      "<b>Пикнометр:</b> ρs = M<sub>s</sub>·ρ<sub>w</sub>/(M<sub>s</sub> − (M<sub>3</sub> − M<sub>4</sub>)), M<sub>s</sub> = M<sub>2</sub> − M<sub>1</sub>; M<sub>1</sub> — хоосон, M<sub>2</sub> — + хөрс, " +
      "M<sub>3</sub> — + хөрс + ус, M<sub>4</sub> — + ус; ρ<sub>w</sub>(20 °C) = 0.9982. Хавчигдсан агаарыг буцалгаж гаргахгүй бол ρs бага гарна. Эрдэс ≈ 2.65, ялзмаг ≈ 1.4 г/см³.<br>" +
      "<b>Үндэс:</b> USDA NRCS-ийн босго (г/см³): элсэрхэг шавранцар, шавранцар — < 1.40 тохиромжтой, > 1.80 хязгаарлана; тоосорхог — < 1.30 / > 1.75; шавар (> 45 %) — < 1.10 / > 1.47. " +
      "Ризотрон дахь үндэсний ургалт ба талбайн нягт — сургалтын утга.",
    safety: "Цилиндрийг алхаар цохиход хурууг хол байлга, хамгаалалтын шил зүү. 105 °C-ийн шүүгээнээс хавчуур, халуунд тэсвэртэй бээлийгээр гаргана. " +
      "Пикнометрийг буцалгахдаа шилийг аажим халааж, буцлах чулуу хэрэглэнэ; нүх ухсан бол дарж, тэмдэглэнэ.",
    steps: ["Талбай, гүнийг сонгож «Цилиндрээр дээж авах» — нойтон масс.", "«Хатааж жигнэх» (105 °C, 24 ц) — ρb, θg; нэг цэгт 3 давталт.",
      "Тракторын мөр, хагалгааны ул зэрэг 3-аас олон цэгийг харьцуулна.", "«Пикнометрээр ρs» — агааргүйжүүлж тодорхойлно.",
      "Үнэлгээг сонгоод «Үндэсний нөхцлийг үнэлэх».", "«Дүгнэлт» — оноо, NRCS-ийн босготой харьцуулалт."],
    params: [
      { k: "site", n: "Талбай (газар ашиглалт)", opts: DSITE.map((s, i) => [i, s.n]), v: 1 },
      { k: "dep", n: "Дээж авах гүн", opts: DEP.map((d, i) => [i, `${d[0]}–${d[1]} см`]), v: 0 },
      { k: "deair", n: "Пикнометрийн агаарыг гаргах (буцалгах)", bool: true, v: true },
      { k: "judge", n: "Үндэсний нөхцөл (таны үнэлгээ)", opts: JK.map((k) => [k, JUD[k]]), v: "ideal" },
    ],
    actions: [{ k: "core", n: "Цилиндрээр дээж авах", icon: "plus", pri: true }, { k: "dry", n: "Хатааж жигнэх", icon: "fire" }, { k: "pyc", n: "Пикнометрээр ρs", icon: "flask" },
      { k: "eval", n: "Үндэсний нөхцлийг үнэлэх", icon: "check" }, { k: "new", n: "Шинэ талбай", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Гүн, см", y: "ρb, г/см³", type: "both", series: DSITE.map((s, i) => ({ n: sh(s.n), c: ["#16a34a", "#2563eb", "#dc2626", "#7c3aed", "#ca8a04"][i] })) },
    cols: ["Талбай", "Гүн, см", "Шинжилгээ", "Масс, г", "θg, %", "Нягт, г/см³"],
    view: K.view({ w: 15.5, h: 7.4, target: [0, SM ? 2.7 : 2.2, 0], dir: [0, 0.34, 1] }),
    reset() { st.seed = seed0(); st.cores = []; st.pyc = []; st.evals = []; st.cur = null; st.n = 0; fld = field(st.seed); X.clearRows(); X.result(null); site(); chart(); },
    onParam(k) { if (k === "site") { if (st.cur) { st.cur = null; X.note("Жин дээрх дээжийг хаялаа (өөр талбай)", true); } site(); X.step(2); } else if (k === "dep") { if (st.cur) st.cur = null; pos(); } },
    onAction(k) {
      const s = si(), d = di(), f = fld[s], loc = `${sh(DSITE[s].n)}`, dep = `${DEP[d][0]}–${DEP[d][1]}`;
      if (k === "core") { if (st.cur) { X.note("Эхлээд жин дээрх дээжийг хатаана уу", true); return; } const R = rx(hash(st.seed, 81, st.n++)), rb = f.rb[d] * (1 + 0.03 * R.g()), w = f.w[d] * (1 + 0.05 * R.g());
        const md = rb * VCORE; st.cur = [s, d, +(md * (1 + w)).toFixed(2), +md.toFixed(2)]; const p = wallPos();
        ringW.g.position.set(p[0], p[1], p[2] + 0.25); ringW.g.rotation.set(-Math.PI / 2, 0, 0);
        K.tween(0.9, (q) => { hammer.rotation.z = 0.5 - Math.abs(Math.sin(q * Math.PI * 3)) * 0.9; ringW.g.position.z = lerp(p[2] + 0.25, p[2] - 0.06, q); },
          () => { ringW.g.rotation.set(0, 0, 0); K.move(ringW.g, [-0.7, bal.top, 1.18], 0.7, { arc: 1.2, done: () => pos() }); }, "ham");
        X.note(`Нойтон масс (цилиндртэй): ${nf(TARE + st.cur[2], 2)} г`); X.step(0); bal.set(nf(TARE + st.cur[2], 2) + " г"); }
      else if (k === "dry") { if (!st.cur) { X.note("Эхлээд цилиндрээр дээж авна уу", true); return; } const [s0, d0, mw, md] = st.cur, rb = md / VCORE, th = (mw - md) / md;
        st.cores.push([s0, d0, +rb.toFixed(3), +th.toFixed(3)]); if (st.cores.length > 40) st.cores.shift(); const rep = st.cores.filter((c) => c[0] === s0 && c[1] === d0).length;
        X.row([sh(DSITE[s0].n), `${DEP[d0][0]}–${DEP[d0][1]}`, `Цилиндр №${rep}`, `${nf(TARE + mw, 2)} → ${nf(TARE + md, 2)}`, nf(th * 100, 1), `ρb = ${nf(rb, 3)}`]);
        st.cur = null; ov.set(true, "105 °C · 24 ц"); K.tween(1.6, () => {}, () => ov.set(false, "105 °C"), "oven"); pos(); bal.set(nf(TARE + md, 2) + " г"); chart(); X.step(1);
          if (new Set(st.cores.map((c) => c[0] + "|" + c[1])).size >= 3) X.step(2);
        X.note(`ρb = ${nf(rb, 3)} г/см³, θg = ${nf(th * 100, 1)} %`); }
      else if (k === "pyc") { if (!st.cores.some((c) => c[0] === s && c[1] === d)) { X.note("Энэ цэгийн хатаасан дээж хэрэгтэй (эхлээд цилиндр)", true); return; }
        const R = rx(hash(st.seed, 91, st.n++)), M1 = 30 + 3 * R(), Ms = 10 + 0.4 * (R() - 0.5), rw = 0.9982, M4 = M1 + 50 * rw + 0.01 * R.g(), rs = rsOf(f.om[d], f.rm);
        const air = P.deair ? 0.004 * R() : 0.35 * (1 + f.om[d] / 4) * (0.7 + 0.6 * R()), M3 = M4 + Ms - (Ms / rs + air) * rw, r2 = (x) => Math.round(x * 100) / 100;
        const m1 = r2(M1), m2 = r2(M1 + Ms), m3 = r2(M3), m4 = r2(M4), rsm = (m2 - m1) * rw / ((m2 - m1) - (m3 - m4));
        st.pyc.push([s, d, P.deair ? 1 : 0, +rsm.toFixed(3), m1, m2, m3, m4]); if (st.pyc.length > 12) st.pyc.shift();
        X.row([loc, dep, P.deair ? "Пикнометр (буцалгасан)" : "Пикнометр (агаартай)", `M1 ${nf(m1, 2)} · M2 ${nf(m2, 2)} · M3 ${nf(m3, 2)} · M4 ${nf(m4, 2)}`, "—", `ρs = ${nf(rsm, 3)}`]);
        pycS.scale.y = 1.6; K.tween(1.2, (q) => { pycS.scale.y = 1.6 - 0.6 * q; }, null, "pyc"); X.note(`ρs = ${nf(rsm, 3)} г/см³`); X.step(3); }
      else if (k === "eval") { const v = here().map((c) => c[2]); if (!v.length) { X.note("Энэ цэгт эзэлхүүний нягт хэмжээгүй байна", true); return; }
        const m = mean(v), cor = jOf(f.rb[d], f.tex) === P.judge ? 1 : 0; st.evals = st.evals.filter((e) => !(e[0] === s && e[1] === d)); st.evals.push([s, d, P.judge, cor]); if (st.evals.length > 20) st.evals.shift();
        X.row([loc, dep, `Үнэлгээ: ${JUD[P.judge]}`, "—", "—", `ρ̄b = ${nf(m, 3)} (n = ${v.length})`]); X.note(`Үнэлгээ бүртгэв: ${JUD[P.judge]}`); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.cores = []; st.pyc = []; st.evals = []; st.cur = null; fld = field(st.seed); X.clearRows(); X.result(null); site(); chart(); X.note("Шинэ талбай"); }
      else if (k === "chk") score();
    },
    read: () => { const v = here().map((c) => c[2]), m = mean(v), py = st.pyc.filter((p) => p[0] === si() && p[1] === di()).pop(), rs = py ? py[3] : NaN;
      return [["Талбай", DSITE[si()].n], ["Гүн", `${DEP[di()][0]}–${DEP[di()][1]} см`], ["Цилиндрийн эзэлхүүн V", nf(VCORE, 2), "см³"], ["Жин", st.cur ? nf(TARE + st.cur[2], 2) : "—", "г"],
        ["ρb (энэ цэгийн дундаж)", v.length ? nf(m, 3) : "—", "г/см³"], ["Давталт", String(v.length)], ["ρs (пикнометр)", py ? nf(rs, 3) : "—", "г/см³"],
        ["Сүвэрхэг φ = 1 − ρb/ρs", v.length && py ? nf((1 - m / rs) * 100, 1) : "—", "%"], ["Үндэсний гүн (ризотрон)", nf(rootD, 0), "см"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, cores: st.cores, pyc: st.pyc, evals: st.evals, cur: st.cur, n: st.n }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, i5 = (v) => Math.round(num(v, 0, 4, 0));
      st.cores = arr(s.cores, 40).filter((c) => Array.isArray(c) && c.length >= 4).map((c) => [i5(c[0]), i5(c[1]), num(c[2], 0.3, 2.5, 1.3), num(c[3], 0, 2, 0.2)]);
      st.pyc = arr(s.pyc, 12).filter((c) => Array.isArray(c) && c.length >= 8).map((c) => [i5(c[0]), i5(c[1]), c[2] ? 1 : 0, ...c.slice(3, 8).map((v) => num(v, 0, 200, 0))]);
      st.evals = arr(s.evals, 20).filter((c) => Array.isArray(c) && c.length >= 4).map((c) => [i5(c[0]), i5(c[1]), oneOf(c[2], JK, "ideal"), c[3] ? 1 : 0]);
      st.cur = Array.isArray(s.cur) && s.cur.length >= 4 ? [i5(s.cur[0]), i5(s.cur[1]), num(s.cur[2], 0, 400, 0), num(s.cur[3], 0, 400, 0)] : null; st.n = Math.round(num(s.n, 0, 1e6, 0));
      if (sd !== st.seed) { st.seed = sd; fld = field(sd); } site(); chart();
    },
    dispose() {},
  };
};
/* ======================= poro — сүвэрхэг чанар, ус барих муруй ======================= */
// Ван Генухтены параметр (Carsel & Parrish, 1988-ын дундаж утгад ойролцоо) — сургалтын утга; r — сүвний зурагт ширхгийн радиус (нүд)
const PS = [
  { n: "Элсэрхэг шавранцар, тариалан", rb: 1.45, om: 2.0, tr: 0.065, a: 0.075, nn: 1.89, col: ["10YR", 4, 3], r: [2.2, 6.5] },
  { n: "Шавранцар, онгон хээр", rb: 1.2, om: 4.5, tr: 0.078, a: 0.036, nn: 1.56, col: ["10YR", 3, 2], r: [1.3, 3.6], agg: 1 },
  { n: "Шавранцар, тракторын мөр", rb: 1.68, om: 3.0, tr: 0.078, a: 0.012, nn: 1.35, col: ["10YR", 4, 2], r: [1.2, 4.2] },
  { n: "Шавар, голын хөндий", rb: 1.3, om: 3.0, tr: 0.068, a: 0.008, nn: 1.09, col: ["5Y", 4, 1], r: [0.8, 2.0] },
  { n: "Элс, манхан", rb: 1.6, om: 0.3, tr: 0.045, a: 0.145, nn: 2.68, col: ["10YR", 6, 4], r: [4, 9] },
  { n: "Ойн ялзмагт A үе", rb: 0.85, om: 9.0, tr: 0.06, a: 0.05, nn: 1.45, col: ["10YR", 2, 1], r: [0.9, 2.6], agg: 1 },
];
const PSI = [1, 3, 6, 10, 33, 100, 300, 1500], AER = { ok: "Хангалттай (εa ≥ 10 %)", low: "Дутмаг (εa < 10 %)" }, AK = Object.keys(AER);
const hcm = (p) => p * 10.2, pFof = (p) => (p > 0 ? Math.log10(hcm(p)) : 0), dPore = (p) => (p > 0 ? 300 / p : Infinity);
const vgT = (s, p) => (p <= 0 ? s.ts : s.tr + (s.ts - s.tr) / Math.pow(1 + Math.pow(s.a * hcm(p), s.nn), 1 - 1 / s.nn));
const psSet = (seed) => { const R = rx(hash(seed, 51)); return PS.map((b, i) => { const rb = b.rb * (1 + 0.02 * R.g()), rs = rsOf(b.om, 2.65), phi = 1 - rb / rs;
  return Object.assign({}, b, { i, rb, rs, phi, ts: phi - 0.022 - 0.012 * R(), a: b.a * (1 + 0.08 * R.g()), hex: munHex(b.col) }); }); };
// poreModel — 2D сүвний зураг: ширхгийг (агрегатыг) хатуу хэсгийн хувьд хүртэл тамгалж, хатуу гадаргаас зай (chamfer) → ус эхлээд нарийн сүвэнд
function poreModel(sp, seed, low) {
  const w = low ? 96 : 128, h = low ? 72 : 96, N = w * h, g = new Int8Array(N).fill(-1), R = rx(hash(seed, 33, sp.i)), tgt = (1 - sp.phi) * N; let solid = 0, k = 0;
  const stamp = (cx, cy, r) => { const id = k++ % 5; for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, q = y * w + x; if (dx * dx + dy * dy <= r * r && g[q] < 0) { g[q] = id;
      solid++; } } };
  for (let t = 0; solid < tgt && t < 6000; t++) { if (sp.agg) { const cx = R() * w, cy = R() * h, n = 5 + R.int(0, 7); for (let j = 0; j < n && solid < tgt; j++) { const a = R() * TAU, d = R() * 4.5;
    stamp(cx + Math.cos(a) * d, cy + Math.sin(a) * d, lerp(sp.r[0], sp.r[1], R())); } } else stamp(R() * w, R() * h, lerp(sp.r[0], sp.r[1], R() ** 1.4)); }
  const D = new Float32Array(N); for (let q = 0; q < N; q++) D[q] = g[q] >= 0 ? 0 : 1e9; const S2 = Math.SQRT2;
  const rel = (q, x, y, dx, dy, c) => { const X0 = x + dx, Y0 = y + dy; if (X0 >= 0 && X0 < w && Y0 >= 0 && Y0 < h) { const v = D[Y0 * w + X0] + c; if (v < D[q]) D[q] = v; } };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = y * w + x; if (D[q]) { rel(q, x, y, -1, 0, 1); rel(q, x, y, 0, -1, 1); rel(q, x, y, -1, -1, S2); rel(q, x, y, 1, -1, S2); } }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const q = y * w + x; if (D[q]) { rel(q, x, y, 1, 0, 1); rel(q, x, y, 0, 1, 1); rel(q, x, y, 1, 1, S2); rel(q, x, y, -1, 1, S2); } }
  const srt = Float32Array.from(D.filter((v) => v > 0)).sort(), cv = document.createElement("canvas"); cv.width = w; cv.height = h; const cx = cv.getContext("2d");
  return { w, h, g, D, srt, cv, cx, img: cx.createImageData(w, h), por: srt.length / N };
}
M.poro = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = G.low, st = { seed: seed0(), S: [], n: 0, evals: [] }, V = VCORE, SC = 0.026, PV = [];
  let sps = null, ga = 0; const tgt = [0.5, 0.3, 0.2];
  const blank = () => ({ sat: 0, last: -1, pts: [], md: 0 });
  // усны тавиур (ханаах)
  K.put(K.sculpt("gs-tray", (s) => { s.box(1.6, 0.03, 1.1, 0, 0, 0, "#cbd5e1"); for (const k of [-1, 1]) s.box(1.6, 0.2, 0.04, 0, 0, k * 0.53, "#cbd5e1").box(0.04, 0.2, 1.1, k * 0.78, 0, 0, "#cbd5e1"); }),
    -6.0, 0, 1.3); X.tag(K.put(X.box(1.5, 0.12, 1.0, K.own("#60a5fa", { op: 0.5 })), -6.0, 0.03, 1.3), "Усны тавиур — дээжийг доороос 24 ц ханаана");
  // хүчдэлийн ширээ (элсэн хайрцаг) ба унжсан усан багана
  const TB = [-4.3, 0, -0.7], TOP = 3.0; X.tag(K.put(K.sculpt("gs-sandbox", (s) => { for (const [x, z] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) s.box(0.1, 2.4, 0.1, x, 0, z, "#64748b", { m: 1 });
    s.rbox(2.4, 0.6, 1.6, 0.05, 0, 2.4, 0, "#94a3b8").box(2.2, 0.03, 1.4, 0, 2.98, 0, "#e7d8b0").cyl(0.05, 0.05, 0.3, 1.18, 2.45, 0, "#475569", { rz: -Math.PI / 2 }); }), ...TB),
    "Хүчдэлийн ширээ (нарийн элс): ψ ≤ 10 кПа, сорох = усан баганын өндөр h");
  const RLX = -2.55, RLZ = -1.0; K.put(X.box(0.08, 3.5, 0.08, "#475569"), RLX, 0, RLZ);
  const rc = document.createElement("canvas"); rc.width = 64; rc.height = 512; const r2 = rc.getContext("2d"); r2.fillStyle = "#fef3c7"; r2.fillRect(0, 0, 64, 512); r2.fillStyle = "#1f2937";
  r2.font = "800 22px Manrope, sans-serif"; for (let cm = 0; cm <= 110; cm += 5) { const y = cm / 110 * 512; r2.fillRect(0, y - 1, cm % 10 ? 14 : 26, 2); if (!(cm % 20) && cm) r2.fillText(String(cm), 28, y + 8); }
  const rtx = new T.CanvasTexture(rc); rtx.encoding = T.sRGBEncoding; const rul = new T.Mesh(new T.PlaneGeometry(0.3, 110 * SC), K.own("#ffffff", { map: rtx, r: 0.9 }));
  rul.position.set(RLX + 0.2, TOP - 55 * SC, RLZ + 0.05); K.root.add(rul); X.tag(rul, "Шугам: h, см (0 = элсний гадарга)");
  const res = X.vessel("beaker", { r: 0.2, h: 0.5, color: "#93c5fd", level: 0.6, op: 0.55 }); K.put(res.g, RLX, TOP - 0.3, RLZ + 0.32); X.tag(res.g, "Усны сав — доошлуулах тусам сорох ихэснэ");
  const tube = K.rod(0.025, "#cbd5e1"), tubeA = K.rod(0.025, "#cbd5e1"); K.root.add(tube, tubeA); const OY = 2.45, tA = [RLX, OY, TB[2]], tB = [RLX, 0, RLZ + 0.32]; K.seg(tubeA, [TB[0] + 1.45, OY, TB[2]], tA);
  const lblH = K.label("", [RLX + 0.5, TOP, RLZ + 0.3], { wide: true });
  // даралтын хавтангийн тасалгаа
  const EX = [-0.6, 0, -0.9]; X.tag(K.put(K.sculpt("gs-ppe", (s) => { s.cyl(0.95, 0.95, 0.1, 0, 0, 0, "#475569", { m: 1 }).cyl(0.85, 0.85, 0.85, 0, 0.1, 0, "#9ca3af", { m: 1, seg: 32 })
    .cyl(0.95, 0.95, 0.1, 0, 0.95, 0, "#6b7280", { m: 1, seg: 32 }); for (let i = 0; i < 10; i++) s.cyl(0.04, 0.04, 0.16, Math.cos(i * TAU / 10) * 0.88, 0.95, Math.sin(i * TAU / 10) * 0.88, "#1f2937", { m: 1 });
    s.box(0.06, 0.9, 0.06, 1.15, 0, 0.1, "#475569", { m: 1 }).rbox(0.8, 0.5, 0.6, 0.05, 1.6, 0, -0.3, "#1e3a8a").rod([1.2, 0.3, -0.3], [0.85, 0.5, 0], 0.03, "#111827"); }), ...EX),
    "Даралтын хавтангийн тасалгаа (33–1500 кПа) ба компрессор");
  const gc = document.createElement("canvas"); gc.width = gc.height = 256; const g2 = gc.getContext("2d"), ang = (v) => 0.75 * Math.PI + v / 1600 * 1.5 * Math.PI;
  g2.fillStyle = "#f8fafc"; g2.beginPath(); g2.arc(128, 128, 124, 0, TAU); g2.fill(); g2.strokeStyle = "#1f2937"; g2.lineWidth = 6; g2.stroke(); g2.fillStyle = "#1f2937"; g2.textAlign = "center";
  g2.font = "800 22px Manrope, sans-serif"; for (let v = 0; v <= 1600; v += 100) { const a = ang(v), l = v % 400 ? 12 : 24; g2.lineWidth = v % 400 ? 3 : 5; g2.beginPath();
    g2.moveTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); g2.lineTo(128 + Math.cos(a) * (112 - l), 128 + Math.sin(a) * (112 - l)); g2.stroke();
    if (!(v % 400)) g2.fillText(String(v), 128 + Math.cos(a) * 70, 136 + Math.sin(a) * 70); } g2.font = "700 20px Manrope, sans-serif"; g2.fillText("кПа", 128, 200);
  const gt = new T.CanvasTexture(gc); gt.encoding = T.sRGBEncoding; const face = new T.Mesh(new T.CircleGeometry(0.32, 40), K.own("#ffffff", { map: gt, r: 0.6 }));
  face.position.set(EX[0] + 1.15, 1.22, EX[2] + 0.16); K.root.add(face); X.tag(face, "Манометр — тасалгааны даралт = сорох ψ");
  const ndl = new T.Group(), nm = X.box(0.26, 0.02, 0.01, "#dc2626"); nm.position.x = 0.12; nm.position.y = -0.01; ndl.add(nm); ndl.position.set(face.position.x, face.position.y, face.position.z + 0.012);
    K.root.add(ndl);
  const bal = balance(X, K, [1.4, 0, 1.3], 0.1), ov = oven(X, K, [1.9, 0, -1.7], -0.15), ring0 = coreRing(X, K, "#6b5440"); K.root.add(ring0.g); X.tag(ring0.g, "Цилиндр дээж (V = 100.15 см³)");
  // гурван фазын багана
  const PH = [K.own("#8b6b4a", { r: 0.9 }), K.own("#3b82f6", { op: 0.75 }), K.own("#e2e8f0", { op: 0.5 })].map((m) => K.put(X.box(0.55, 1, 0.55, m), 3.6, 0.12, 1.3));
  K.put(X.box(0.8, 0.12, 0.8, "#475569"), 3.6, 0, 1.3); X.tag(PH[0], "Гурван фаз: хатуу, ус, агаар (эзлэхүүний хувь)"); const lblP = K.label("", [3.6, 2.9, 1.3], { wide: true });
  const board = K.board({ w: 4.1, h: 2.75, at: [5.6, 0, -0.7], ry: -0.36, y: 1.0, title: "Сүвний зураг ба ус барих муруй", draw: drawB });
  const si = () => +P.smp % 6, S = () => st.S[si()], sp = () => sps[si()];
  const RING = { tray: [-6.0, 0.06, 1.3], table: [TB[0], TOP + 0.01, TB[2]], ppe: [EX[0], 1.07, EX[2]], bal: [1.4, 0.475, 1.18], oven: [1.85, 0.9, -1.3] };
  const thOf = (q, i) => (q.md ? (q.pts[i][1] - q.md) / V : NaN), rbM = (q) => (q.md - TARE) / V, phiM = (q, s) => 1 - rbM(q) / s.rs;
  const theta = (q, p) => { for (let i = q.pts.length - 1; i >= 0; i--) if (q.pts[i][0] === p) return thOf(q, i); return NaN; };
  const ready = (q) => q.md > 0 && [0, 10, 1500].every((p) => q.pts.some((u) => u[0] === p)), full = (q) => q.md > 0 && new Set(q.pts.map((u) => u[0])).size >= 5 && ready(q);
  function stateTh() { const q = S(), s = sp(); if (q.md && !q.sat) return 0; if (!q.sat) return vgT(s, 33); return vgT(s, q.last < 0 ? 0 : q.last); }
  function pv() { const i = si(); return PV[i] || (PV[i] = poreModel(sp(), st.seed, LOW)); }
  function drawB(c, W, H) {
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); if (!sps) return; const q = S(), s = sp(), m = pv(), th = stateTh(), f = clamp(th / s.phi, 0, 1), img = m.img.data;
    const thr = f <= 0 ? -1 : f >= 1 ? 1e9 : m.srt[Math.floor(f * (m.srt.length - 1))], hv = parseInt(s.hex.slice(1), 16) || 0x6b5440;
    const tint = [0.82, 0.92, 1.0, 1.12, 0.72].map((k) => [hv >> 16 & 255, hv >> 8 & 255, hv & 255].map((v) => clamp((v * k + 14) | 0, 0, 255)));
    for (let p = 0; p < m.g.length; p++) { const o = p * 4, gi = m.g[p]; let r, g, b; if (gi >= 0) [r, g, b] = tint[gi]; else if (m.D[p] <= thr) { r = 59; g = 130; b = 246; } else { r = 248; g = 250; b = 252; }
      img[o] = r; img[o + 1] = g; img[o + 2] = b; img[o + 3] = 255; }
    m.cx.putImageData(m.img, 0, 0); const iw = W * 0.47, ih = iw * m.h / m.w; c.imageSmoothingEnabled = false; c.drawImage(m.cv, 16, 64, iw, ih); c.imageSmoothingEnabled = true;
    c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(16, 64, iw, ih);
    tx(c, `№${si() + 1} ${sh(s.n)}`, 16, 34, { s: 28, w: 800, c: "#1e3a8a", max: W - 32 }); const y2 = 64 + ih + 34;
    [["#8b6b4a", "хатуу"], ["#3b82f6", "ус"], ["#cbd5e1", "агаар"]].forEach(([cc, n], k) => { c.fillStyle = cc; c.fillRect(16 + k * 140, y2 - 16, 26, 26); tx(c, n, 50 + k * 140, y2 + 6, { s: 24, c: "#334155" }); });
    tx(c, `Зурагт: ус ${nf(f * 100, 0)} % сүвийн`, 16, y2 + 44, { s: 24, c: "#475569", max: iw });
    const x0 = W * 0.53; tx(c, "ψ кПа · pF · d мкм · θv", x0, 92, { s: 24, w: 800, c: "#0f172a", max: W - x0 - 10 });
    const L0 = q.pts.slice(-8); L0.forEach((u, i) => { const t = thOf(q, q.pts.length - L0.length + i), d = dPore(u[0]);
      tx(c, `${u[0]} · ${nf(pFof(u[0]), 2)} · ${d === Infinity ? "—" : d >= 10 ? nf(d, 0) : nf(d, 1)} · ${t === t ? nf(t, 3) : "?"}`, x0, 130 + i * 34, { s: 24, c: "#334155", max: W - x0 - 10 }); });
    if (!L0.length) tx(c, "Хэмжилт алга — эхлээд ханаана", x0, 130, { s: 24, c: "#94a3b8", max: W - x0 - 10 });
    if (q.md) { const ph = phiM(q, s), t10 = theta(q, 10); tx(c, `φ = ${nf(ph * 100, 1)} %`, x0, H - 64, { s: 28, w: 800, c: "#0f172a" });
      if (t10 === t10) tx(c, `εa(10 кПа) = ${nf((ph - t10) * 100, 1)} %`, x0, H - 26, { s: 26, w: 700, c: ph - t10 >= 0.1 ? "#15803d" : "#b91c1c", max: W - x0 - 10 }); }
    else tx(c, "θ-г хатаасны дараа тооцно", x0, H - 26, { s: 24, c: "#b45309", max: W - x0 - 10 });
  }
  function hop(to, after, hold = 0.8) { const a = RING[to]; K.move(ring0.g, a, 0.6, { arc: 0.9, done: () => K.tween(hold, () => {}, () => K.move(ring0.g, RING.bal, 0.6, { arc: 0.9, done: after }), "hold") }); }
  function setRes(p) { const hcmv = p > 0 && p <= 10 ? hcm(p) : 0; K.move(res.g, [RLX, TOP - hcmv * SC - 0.3, RLZ + 0.32], 0.8); lblH.set(hcmv ? `h = ${nf(hcmv, 0)} см` : "h = 0"); }
  function phases() { const s = sp(), th = stateTh(); tgt[0] = 1 - s.phi; tgt[1] = th; tgt[2] = Math.max(0, s.phi - th);
    lblP.set(`Хатуу ${nf(tgt[0] * 100, 0)} % · Ус ${nf(tgt[1] * 100, 0)} % · Агаар ${nf(tgt[2] * 100, 0)} %`); }
  function chart() { st.S.forEach((q, i) => { const pts = q.md ? q.pts.map((u, k) => [+pFof(u[0]).toFixed(3), +thOf(q, k).toFixed(4)]).sort((a, b) => a[0] - b[0]) : []; X.plotSet(i, pts); }); }
  function sel() { const s = sp(), q = S(); ring0.setSoil(s.hex); ring0.g.position.set(...RING.bal); bal.set(q.pts.length ? nf(q.md && !q.sat ? q.md : q.pts[q.pts.length - 1][1], 2) + " г" : nf(TARE, 2) + " г");
    setRes(q.sat ? q.last : 0); ga = q.sat && q.last >= 33 ? q.last : 0; phases(); board.dirty(); }
  function score() {
    const sets = st.S.map((q) => new Set(q.pts.map((u) => u[0]))), c1 = sets.some((s) => s.size >= 5 && s.has(0) && s.has(1500)), c2 = st.S.some((q) => q.md > 0 && q.pts.length >= 3);
    const c3 = st.evals.length > 0, nf2 = st.S.filter(full).length, c4 = nf2 >= 2, ne = st.evals.length, cr = st.evals.filter((e) => e[2]).length;
    const p5 = ne >= 2 ? Math.round(20 * cr / ne) : ne ? 10 * cr : 0, sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + p5;
    const rows = st.S.map((q, i) => { const s = sps[i]; if (!ready(q)) return ""; const ph = phiM(q, s), t0 = theta(q, 0), t10 = theta(q, 10), t15 = theta(q, 1500), e = st.evals.find((u) => u[0] === i);
      return `<tr><td>№${i + 1} ${esc(sh(s.n))}</td><td>${nf(ph * 100, 1)} (${nf(s.phi * 100, 1)})</td><td>${nf(t0 * 100, 1)}</td><td>${nf((ph - t10) * 100, 1)}</td><td>${nf((t10 - t15) * 100, 1)}</td>` +
        `<td>${nf(t15 * 100, 1)}</td><td>${nf(vgT(s, 10) * 100, 1)} / ${nf(theta(q, 10) * 100, 1)}</td><td>${e ? ok(e[2]) + " " + esc(AER[e[1]]) : "—"}</td></tr>`; }).join("");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг дээжид ≥ 5 сорох, 0 ба 1500 кПа-г оруулсан (25)<br>${ok(c2)} Хатааж ρb, φ-г тооцсон (15) · ${ok(c3)} Сүвийн ангилал гаргасан (20)<br>` +
      `${ok(c4)} Хоёроос олон дээжийн бүтэн муруй (20) — ${nf2} · ${ok(p5 >= 15)} Агааржилтын үнэлгээ ${cr}/${ne} зөв (20) — ${p5}` +
      (rows ? "<table><tr><th>Дээж</th><th>φ % (лавлах)</th><th>θs %</th><th>Том сүв %</th><th>Дунд %</th><th>Бичил %</th>" +
        `<th>θ10: загвар / хэмжсэн</th><th>Агааржилт</th></tr>${rows}</table>` : "<br>Бүтэн хэмжсэн дээж алга.") +
      "Шалгуур: εa = φ − θ<sub>10 кПа</sub> ≥ 10 % бол үндэс хангалттай амьсгална; нягтруулахад том сүв эхлээд устдаг.");
    X.step(5);
  }
  return {
    title: "Хөрсний сүвэрхэг чанар: том ба бичил сүв, ус ба агаар",
    goal: "Эзэлхүүний нягт ба хатуу хэсгийн нягтаас <b>нийт сүвэрхэг φ = 1 − ρb/ρs</b>-ийг тооцож; ханасан дээжийг хүчдэлийн ширээ (≤ 10 кПа) ба даралтын хавтанд (33–1500 кПа) " +
      "тэнцвэржүүлэн <b>ус барих муруй θ(ψ)</b>-г байгуулах; том (> 30 мкм), дунд, бичил (< 0.2 мкм) сүвийн эзлэхүүн ба агааржилтыг (εa = φ − θ<sub>10 кПа</sub>) үнэлэх.",
    kit: ["Цилиндр дээж 100.15 см³ (6 хөрс)", "Усны тавиур", "Хүчдэлийн ширээ (элсэн хайрцаг, 0–10 кПа)", "Даралтын хавтангийн тасалгаа (33–1500 кПа)", "Жин 0.01 г", "Хатаах шүүгээ 105 °C"],
    theory: "<b>Сүвэрхэг:</b> φ = 1 − ρb/ρs; ус θv = (M<sub>нойтон</sub> − M<sub>хуурай</sub>)/(ρw·V), агаар εa = φ − θv.<br><b>Сүвний хэмжээ:</b> хялгасан судасны (Янг–Лаплас) хуулиар " +
      "ψ сорох үед ус алдах хамгийн нарийн сүв d ≈ 300/ψ мкм (ψ — кПа): 10 кПа → 30 мкм, 1500 кПа → 0.2 мкм; h (см) ≈ 10.2·ψ, pF = lg h.<br><b>Ангилал:</b> том сүв (> 30 мкм) = φ − θ<sub>10</sub> — " +
      "агаар, ус шүүрэлт; дунд (0.2–30 мкм) = θ<sub>10</sub> − θ<sub>1500</sub> — ургамалд шингэх ус; бичил (< 0.2 мкм) = θ<sub>1500</sub> — холбоотой ус. εa < 10 % бол үндэс амьсгал дутна.<br>" +
      "Ван Генухтен: θ(h) = θr + (θs − θr)/[1 + (αh)<sup>n</sup>]<sup>1−1/n</sup>; дээжийн параметр, сүвний зураг — сургалтын утга.",
    safety: "Даралтын тасалгааг бүх боолтыг чангалсны дараа л даралтжуулна; нээхийн өмнө даралтыг бүрэн гаргана (манометр 0). " +
      "Хатаах шүүгээнээс халуун цагиргийг хавчуураар авна. Устай тавиурыг цахилгаан төхөөрөмжөөс хол байлга.",
    steps: ["Дээжийг сонгоод «Ханаах» (24 ц) — ψ = 0 үеийн масс.", "ψ-г бага → их дарааллаар сонгож «Тэнцвэржүүлж жигнэх» (≤ 10 кПа ширээ, ≥ 33 кПа тасалгаа).",
      "«Хатааж жигнэх» (105 °C) — ρb, φ ба бүх θ-г тооцно.", "Агааржилтыг үнэлээд «Сүвийн ангилал, агааржилт».", "Нягтруулсан ба нягтруулаагүй хөрсийг харьцуулна.", "«Дүгнэлт» — оноо, лавлах утга."],
    params: [
      { k: "smp", n: "Дээж", opts: PS.map((s, i) => [i, `№${i + 1} ${s.n}`]), v: 0 },
      { k: "psi", n: "Сорох ψ", u: "кПа", opts: PSI.map((p) => [p, `${p} кПа · pF ${nf(pFof(p), 1)}`]), v: 1 },
      { k: "aer", n: "Агааржилт (таны үнэлгээ)", opts: AK.map((k) => [k, AER[k]]), v: "ok" },
    ],
    actions: [{ k: "sat", n: "Ханаах", icon: "drop" }, { k: "eq", n: "Тэнцвэржүүлж жигнэх", icon: "gauge", pri: true }, { k: "dry", n: "Хатааж жигнэх", icon: "fire" },
      { k: "eval", n: "Сүвийн ангилал, агааржилт", icon: "calc" }, { k: "new", n: "Шинэ дээжүүд", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "pF = lg h (см)", y: "θv, см³/см³", type: "both", xr: [-0.1, 4.4], yr: [0, 0.7], series: PS.map((s, i) => ({ n: `№${i + 1}`, c: ["#ca8a04", "#16a34a", "#dc2626", "#7c3aed", "#f59e0b", "#0f766e"][i] })),
      lines: [{ x: 2.01, n: "10 кПа", c: "#2563eb" }, { x: 4.19, n: "1500 кПа", c: "#9333ea" }] },
    cols: ["Дээж", "Үйлдэл", "ψ, кПа", "h, см · pF", "Масс, г", "θv, см³/см³"],
    view: K.view({ w: 16, h: 7.4, target: [-0.2, SM ? 2.7 : 2.1, 0], dir: [0, 0.38, 1] }),
    reset() { st.seed = seed0(); st.S = PS.map(blank); st.n = 0; st.evals = []; PV.length = 0; sps = psSet(st.seed); X.clearRows(); X.result(null); sel(); chart(); },
    onParam(k) { if (k === "smp") sel(); else if (k === "psi") X.step(1); else if (k === "aer") X.step(3); },
    onAction(k) {
      const q = S(), s = sp(), nm = `№${si() + 1} ${sh(s.n)}`, p = +P.psi;
      if (k === "sat") { const R = rx(hash(st.seed, 57, si(), st.n++)), m = +(TARE + s.rb * V + (s.ts + 0.003 * R.g()) * V).toFixed(2);
        q.sat = 1; q.last = 0; q.pts.push([0, m]); if (q.pts.length > 20) q.pts.shift(); const t = q.md ? thOf(q, q.pts.length - 1) : NaN;
        X.row([nm, "Ханаасан (24 ц)", 0, "0 · 0", nf(m, 2), t === t ? nf(t, 3) : "хатаасны дараа"]); hop("tray", () => bal.set(nf(m, 2) + " г"), 1.0); setRes(0); ga = 0; phases(); chart(); board.dirty(); X.step(0); }
      else if (k === "eq") { if (!q.sat) { X.note(q.md ? "Дээж хатаагдсан — дахин «Ханаах»" : "Эхлээд дээжийг ханаана уу", true); return; }
        if (p <= q.last) { X.note(`Сорохыг ихэсгэх дарааллаар (одоо ${q.last} кПа). Бага сорох руу буцвал гистерезис — дахин ханаана`, true); return; }
        const R = rx(hash(st.seed, 58, si(), st.n++)), m = +(TARE + s.rb * V + (vgT(s, p) + 0.003 * R.g()) * V).toFixed(2); q.last = p; q.pts.push([p, m]); if (q.pts.length > 20) q.pts.shift();
        const t = q.md ? thOf(q, q.pts.length - 1) : NaN; X.row([nm, p <= 10 ? "Хүчдэлийн ширээ" : "Даралтын тасалгаа", p, `${nf(hcm(p), 0)} · ${nf(pFof(p), 2)}`, nf(m, 2), t === t ? nf(t, 3) : "хатаасны дараа"]);
        if (p <= 10) { setRes(p); ga = 0; hop("table", () => bal.set(nf(m, 2) + " г"), 1.0); } else { setRes(0); ga = p; hop("ppe", () => { bal.set(nf(m, 2) + " г"); ga = 0; }, 1.4); }
        phases(); chart(); board.dirty(); X.step(1); X.note(`ψ = ${p} кПа: d < ${nf(dPore(p), dPore(p) >= 10 ? 0 : 1)} мкм сүвэнд л ус үлдэнэ`); }
      else if (k === "dry") { if (!q.pts.length) { X.note("Эхлээд ханааж, тэнцвэржүүлж жигнэнэ", true); return; } const R = rx(hash(st.seed, 59, si(), st.n++));
        q.md = +(TARE + s.rb * V + 0.01 * R.g()).toFixed(2); q.sat = 0; const rb = rbM(q), ph = phiM(q, s);
        X.row([nm, "Хатаасан 105 °C", "—", "—", nf(q.md, 2), `ρb ${nf(rb, 3)} · φ ${nf(ph, 3)}`]); ov.set(true, "105 °C · 24 ц"); hop("oven", () => { bal.set(nf(q.md, 2) + " г"); ov.set(false, "105 °C"); }, 1.2);
        phases(); chart(); board.dirty(); X.step(2); X.note(`ρb = ${nf(rb, 3)} г/см³, φ = ${nf(ph * 100, 1)} % (ρs = ${nf(s.rs, 3)})`); }
      else if (k === "eval") { if (!ready(q)) { X.note("Хатаасан, 0, 10, 1500 кПа-д хэмжсэн дээж хэрэгтэй", true); return; } const ph = phiM(q, s), t10 = theta(q, 10), t15 = theta(q, 1500);
        const tru = ph - t10 >= 0.1 ? "ok" : "low", cor = tru === P.aer ? 1 : 0; st.evals = st.evals.filter((e) => e[0] !== si()); st.evals.push([si(), P.aer, cor]);
        X.row([nm, `Том ${nf((ph - t10) * 100, 1)} · дунд ${nf((t10 - t15) * 100, 1)} · бичил ${nf(t15 * 100, 1)} %`, "—", "—", "—", `εa = ${nf((ph - t10) * 100, 1)} % → ${AER[P.aer]}`]);
        X.note(`Үнэлгээ бүртгэв: ${AER[P.aer]}`); X.step(3); if (st.S.filter(full).length >= 2) X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.S = PS.map(blank); st.n = 0; st.evals = []; PV.length = 0; sps = psSet(st.seed); X.clearRows(); X.result(null); sel(); chart(); X.note("Шинэ дээжүүд"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const k = Math.min(1, dt * 4); tB[1] = res.g.position.y + 0.5; K.seg(tube, tA, tB);
      let y = 0.12; for (let i = 0; i < 3; i++) { const m = PH[i], h = Math.max(0.001, tgt[i] * 2.4); m.scale.y += (h - m.scale.y) * k; m.position.y = y; y += m.scale.y; }
      const a = -ang(ga); ndl.rotation.z += (a - ndl.rotation.z) * k;
    },
    read: () => { const q = S(), s = sp(), p = +P.psi, lt = q.pts.length ? thOf(q, q.pts.length - 1) : NaN, t10 = theta(q, 10), ph = q.md ? phiM(q, s) : NaN, d = dPore(p);
      return [["Дээж", `№${si() + 1} ${s.n}`], ["Төлөв", q.md && !q.sat ? "хатаасан" : q.sat ? `тэнцвэр ψ = ${q.last} кПа` : "ханаагүй"], ["Сонгосон ψ · h · pF", `${p} кПа · ${nf(hcm(p), 0)} см · ${nf(pFof(p), 2)}`],
        ["Ус алдах сүв d >", nf(d, d >= 10 ? 0 : 1), "мкм"], ["Сүүлийн масс", q.pts.length ? nf(q.pts[q.pts.length - 1][1], 2) : "—", "г"], ["θv (сүүлийн)", lt === lt ? nf(lt, 3) : "—", "см³/см³"],
        ["ρs (пикнометр)", nf(s.rs, 3), "г/см³"], ["φ = 1 − ρb/ρs", ph === ph ? nf(ph * 100, 1) : "—", "%"], ["εa (10 кПа)", ph === ph && t10 === t10 ? nf((ph - t10) * 100, 1) : "—", "%"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, S: st.S, n: st.n, evals: st.evals }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.S = PS.map((_, i) => { const o = Array.isArray(s.S) && s.S[i] && typeof s.S[i] === "object" ? s.S[i] : {};
        return { sat: o.sat ? 1 : 0, last: oneOf(o.last, [-1, 0, ...PSI], -1), md: num(o.md, 0, 400, 0),
          pts: arr(o.pts, 20).filter((u) => Array.isArray(u) && u.length >= 2).map((u) => [oneOf(u[0], [0, ...PSI], 0), num(u[1], 0, 400, 0)]) }; });
      st.n = Math.round(num(s.n, 0, 1e6, 0)); st.evals = arr(s.evals, 6).filter((e) => Array.isArray(e) && e.length >= 3).map((e) => [Math.round(num(e[0], 0, 5, 0)), oneOf(e[1], AK, "ok"), e[2] ? 1 : 0]);
      if (sd !== st.seed) { st.seed = sd; PV.length = 0; sps = psSet(sd); } sel(); chart();
    },
    dispose() {},
  };
};
GK.engine("gsla", M);
})();
