/* surgalt.mn — лабораторийн хөдөлгүүр «gmnb»: Монгол орны газарзүй — уур амьсгал, ус, байгалийн гамшиг (SGGeoKit + SGGeoData.MN).
   Суурь тайз: Монгол орны 3D рельеф (D.MN.dem 192 × 92, нүд ≈ 12.7 км, босоо өсгөлт ×55; хилээс гадна — загварын суурь) + гадаргад наасан сэдэвчилсэн
   зураг (overlay) + ар талын самбар (G.board). Уур амьсгалын тор 96 × 46 = D.MN.climate (станцын IDW + өндрийн засвар) — жингийн кэштэй, D.MN.climate-тэй тулгана.
   clim   — 15 станцын климатограмм, харьцуулах станц (Лондон, Токио, Якутск …), жилийн далайц A, эх газрын индекс K (Горчинский), Азийн антициклоны
            бүдүүвч (1-р сар: төв ≈ 1040 гПа, цагийн зүүний дагуу гадагш урсгал; 7-р сар: дулааны нам даралт), үл мэдэгдэх станцыг таних (seed).
   temp   — 1–12-р сарын изотерм, цэгт термометр байрлуулж T-г өндөр, өргөрөгөөр регресслэх (босоо градиент); Туулын хөндийн хөндлөн огтлол (бүдүүвч):
            өвлийн инверси (өдрийн seed: зузаан, хүч), өглөө/өдөр, мэдрэгчийн өндрөөр хэмжиж инверсийн дээд хилийг тогтоох.
   precip — жилийн хур, зуны (6–8-р сар) хувь, хэлбэлзэл; меридианы профиль (6 хэмжигч) → градиент мм/100 км; станцын 30 жилийн цуваа (seed, лог-хэвийн
            + AR(1) — сургалтын) → CV, гантай жил.
   river  — 18 гол, 3 их ай сав, голын урт (албан ба зураг дээрх), гогцоолол, зарцуулга, урсацын үе; сараар урсгалын чиглэлийн анимаци (G.parts, мөс).
   lake   — 17 нуур; нуурын ёроолын бүдүүвч 3D загвар (G.terrain + усны гадарга), цуурай хэмжигчтэй завь → гүний профиль; түвшний өөрчлөлт → талбай,
            эзэлхүүн; үүсэл, давсжилтыг таамаглаж шалгах.
   water  — ай сав бүрийн усны баланс P = E + R + ΔS: E — Торнтвейтийн PET + Будыкогийн муруй, жилийн төрөл (seed), хэрэглээ / нөөцийн ачаалал.
   hazard — зуд, ган, шороон шуурга, үер, түймэр: сарын эрсдэлийн зураг (сургалтын индекс), улирлын хуанлийг хэмжиж бүтээх, цэгийн эрсдэл,
            энэ жилийн нөхцөл (seed) → зудын сэрэмжлүүлгийн түвшний шийдвэр. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, TH = window.THREE;
const { clamp, lerp, nf, pack, seed0, tx, ticks } = KIT, { rx, hash } = BIZ;
const { gstats, contours, map2d, legendBar, textFit, cmap, cmapHex, h2r, r2h, polyArea, hav, sun, bil } = GK;

/* ---------- нийтлэг ---------- */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const avg = (a) => (a.length ? sum(a) / a.length : NaN);
const D2R = Math.PI / 180, KMD = 111.195, N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = N4.concat([[1, 1], [-1, -1], [1, -1], [-1, 1]]);
const MON = (m) => `${m + 1}-р сар`;
const BCOL = { arctic: "#2563eb", pacific: "#0d9488", inner: "#d97706" }, BK = ["arctic", "pacific", "inner"];
const BSH = { arctic: "Хойд мөсөн далайн", pacific: "Номхон далайн", inner: "Төв Азийн (гадагш урсгалгүй)" };
const NOTE = "Өгөгдөл, хэлбэр ойролцоо — сургалтын утга (албан ёсны хил, статистик биш)";
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const nfK = (v) => (Number.isFinite(+v) ? String(Math.round(+v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") : "—");
const intIn = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
// хоёр утгын шугаман регресс → {b (налалт), a, r2, n}
function lfit(pts) {
  const n = pts.length; if (n < 2) return { b: NaN, a: NaN, r2: NaN, n }; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx; if (!(Math.abs(d) > 1e-12)) return { b: NaN, a: NaN, r2: NaN, n }; const b = (n * sxy - sx * sy) / d, a = (sy - b * sx) / n;
  const st = syy - sy * sy / n, se = st - b * (sxy - sx * sy / n); return { b, a, r2: st > 1e-12 ? 1 - se / st : NaN, n };
}

/* ---------- DEM (D.MN.dem 192) ба хилээс гадуурх загварын суурь ---------- */
let DMC = null;
function mdem(D) {
  if (DMC) return DMC;
  const g = D.MN.dem(192), s = gstats(g), base = Math.round(s.min - 170), v = { w: g.w, h: g.h, a: g.a.map((z) => (z === z ? z : base)), cell: g.cell, bbox: g.bbox.slice() };
  const bb = g.bbox, dl = (bb[2] - bb[0]) / g.w, dt = (bb[3] - bb[1]) / g.h;
  return (DMC = { g, v, s, base, cb: [bb[0] + dl / 2, bb[1] + dt / 2, bb[2] - dl / 2, bb[3] - dt / 2] });
}

/* ---------- уур амьсгалын тор: 96 × 46, сар бүр ---------- */
// D.MN.climate нь дуудлага бүрт 15 станцын зайг дахин тооцдог (≈ 35 мкс) — 12 сарын торыг шууд дуудвал > 1 с. Иймд нүд бүрийн ойрын 6 станц ба жинг нэг
// удаа тооцож (D.MN.climate-ийн ижил томьёо: w = 1/(d + 8)², −6 °C/км, хур +5 %/100 м), санамсаргүй нүдээр D.MN.climate-тэй ТУЛГАНА; зөрвөл шууд дуудна.
const CW = 96, CH = 46; let CCH = null;
function ccache(D) {
  if (CCH) return CCH;
  const MN = D.MN, bb = MN.bbox, N = CW * CH, lon = new Float32Array(N), lat = new Float32Array(N), inm = new Uint8Array(N), z = new Float32Array(N).fill(NaN), ar = new Float32Array(N);
  const dlo = (bb[2] - bb[0]) / CW, dla = (bb[3] - bb[1]) / CH;
  for (let j = 0, k = 0; j < CH; j++) for (let i = 0; i < CW; i++, k++) {
    lon[k] = bb[0] + (i + 0.5) * dlo; lat[k] = bb[3] - (j + 0.5) * dla; inm[k] = MN.inside(lon[k], lat[k]) ? 1 : 0;
    if (inm[k]) { const e = MN.elev(lon[k], lat[k]); if (e === e) z[k] = e; } ar[k] = dlo * KMD * Math.cos(lat[k] * D2R) * dla * KMD;
  }
  let need = Uint8Array.from(inm);   // хилээс 2 нүд хүртэл (изошугам хил хүртэл тасралтгүй)
  for (let it = 0; it < 2; it++) { const nn = Uint8Array.from(need);
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const k = j * CW + i; if (need[k]) continue;
      for (const [a, b] of N8) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < CW && jj < CH && need[jj * CW + ii]) { nn[k] = 1; break; } } }
    need = nn; }
  for (let it = 0; it < 6; it++) { const z2 = Float32Array.from(z);
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const k = j * CW + i; if (!need[k] || z[k] === z[k]) continue; let s = 0, n = 0;
      for (const [a, b] of N8) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= CW || jj >= CH) continue; const q = z[jj * CW + ii]; if (q === q) { s += q; n++; } }
      if (n) z2[k] = s / n; }
    z.set(z2); }
  const ST = MN.stations, wi = new Int8Array(N * 6), ww = new Float32Array(N * 6);
  for (let k = 0; k < N; k++) { if (!need[k]) continue; const d = ST.map((s, q) => [hav([lon[k], lat[k]], s.at), q]).sort((a, b) => a[0] - b[0]);
    for (let q = 0; q < 6; q++) { wi[k * 6 + q] = d[q][1]; ww[k * 6 + q] = 1 / (d[q][0] + 8) ** 2; } }
  CCH = { w: CW, h: CH, N, bb, lon, lat, inm, need, z, ar, wi, ww, M: [], fast: true, nIn: sum(inm) };
  // тулгалт: 8 нүд × 2 сар
  for (let q = 0; q < 8 && CCH.fast; q++) { let k = Math.floor((q + 0.5) / 8 * N); while (k < N - 1 && !inm[k]) k++; if (!inm[k]) continue;
    for (const m of [0, 6]) { const a = D.MN.climate(lon[k], lat[k], m, z[k]), b = cpt(CCH, D, k, m); if (Math.abs(a.t - b.t) > 0.02 || Math.abs(a.p - b.p) > 0.15) CCH.fast = false; } }
  return CCH;
}
function cpt(C, D, k, m) {
  if (!C.fast) return D.MN.climate(C.lon[k], C.lat[k], m, C.z[k]);
  const ST = D.MN.stations, z = C.z[k]; let sw = 0, st = 0, sp = 0;
  for (let q = 0; q < 6; q++) { const s = ST[C.wi[k * 6 + q]], w = C.ww[k * 6 + q], dz = z === z ? z - s.elev : 0; sw += w; st += w * (s.t[m] - 6 * dz / 1000); sp += w * s.p[m] * clamp(1 + 0.0005 * dz, 0.5, 2); }
  return { t: Math.round(st / sw * 100) / 100, p: Math.round(sp / sw * 10) / 10 };
}
function cmon(C, D, m) {   // m = 0…11 → {t, p}: Float32Array(N); шаардлагагүй нүд NaN
  let r = C.M[m]; if (r) return r; const t = new Float32Array(C.N).fill(NaN), p = new Float32Array(C.N).fill(NaN);
  for (let k = 0; k < C.N; k++) if (C.need[k]) { const q = cpt(C, D, k, m); t[k] = q.t; p[k] = q.p; }
  return (C.M[m] = { t, p });
}
// жилийн үзүүлэлт: tY, t1, t7, amp, kc (Горчинский), pY, pS (6–8-р сарын хувь), pW (11–3-р сар)
function cyear(C, D) {
  if (C.Y) return C.Y; const N = C.N, f = () => new Float32Array(N).fill(NaN), Y = { tY: f(), t1: f(), t7: f(), amp: f(), kc: f(), pY: f(), pS: f(), pW: f() }, M12 = [];
  for (let m = 0; m < 12; m++) M12.push(cmon(C, D, m));
  for (let k = 0; k < N; k++) { if (!C.need[k]) continue; let ts = 0, ps = 0, mn = 1e9, mx = -1e9;
    for (let m = 0; m < 12; m++) { const t = M12[m].t[k]; ts += t; ps += M12[m].p[k]; if (t < mn) mn = t; if (t > mx) mx = t; }
    Y.tY[k] = ts / 12; Y.t1[k] = M12[0].t[k]; Y.t7[k] = M12[6].t[k]; Y.amp[k] = mx - mn; Y.kc[k] = 1.7 * (mx - mn) / Math.sin(C.lat[k] * D2R) - 20.4; Y.pY[k] = ps;
    Y.pS[k] = (M12[5].p[k] + M12[6].p[k] + M12[7].p[k]) / (ps || 1) * 100; Y.pW[k] = M12[10].p[k] + M12[11].p[k] + M12[0].p[k] + M12[1].p[k] + M12[2].p[k]; }
  return (C.Y = Y);
}
const cgrid = (C, a) => ({ w: C.w, h: C.h, a, cell: 25000, bbox: C.bb.slice() });
const c2ll = (C, x, y) => [C.bb[0] + (x + 0.5) * (C.bb[2] - C.bb[0]) / C.w, C.bb[3] - (y + 0.5) * (C.bb[3] - C.bb[1]) / C.h];
function csamp(C, a, lon, lat) { const x = (lon - C.bb[0]) / (C.bb[2] - C.bb[0]) * C.w - 0.5, y = (C.bb[3] - lat) / (C.bb[3] - C.bb[1]) * C.h - 0.5; return bil({ w: C.w, h: C.h, a }, x, y); }
function cstat(C, a, mask) { let s = 0, n = 0, mn = Infinity, mx = -Infinity; for (let k = 0; k < C.N; k++) { if (!C.inm[k] || (mask && !mask[k])) continue; const v = a[k];
  if (v !== v) continue; s += v; n++; if (v < mn) mn = v; if (v > mx) mx = v; } return { mean: n ? s / n : NaN, min: n ? mn : NaN, max: n ? mx : NaN, n }; }
// цэгийн 12 сарын уур амьсгал (D.MN.climate шууд)
function cyr(D, lon, lat, z) { const t = [], p = []; for (let m = 0; m < 12; m++) { const q = D.MN.climate(lon, lat, m, z); t.push(q.t); p.push(q.p); } return { t, p }; }

/* ---------- 3D тайз: рельеф + наасан зураг + самбар ---------- */
const SZ = 12, HX = 55, AT = [0, 0, 0.75];
const VIEW = (K) => K.view({ w: 12.9, h: 9.4, target: [0, 2.75, -0.75], dir: [0, 0.62, 1] });
function scene(X, K, G, D, o = {}) {
  const dm = mdem(D), g = dm.v, MN = D.MN, OW = G.low ? 1024 : 1536, OH = Math.round(OW * (g.h - 1) / (g.w - 1)), k = OW / 1536;
  const Tm = G.terrain(g, { size: SZ, hx: HX, at: AT, color: () => [210, 206, 198], lift: 0.06, tag: o.tag || "Монгол орны рельеф (бүдүүвч өндрийн загвар, босоо өсгөлт ×55)",
    pick: o.pick ? (i, j) => { const q = D.gridLL(dm.g, i, j); if (MN.inside(q[0], q[1])) o.pick(q[0], q[1], i, j); else X.note("Монгол орны хилээс гадна — хил дотор дарна уу", true); } : null });
  const cv = document.createElement("canvas"); cv.width = OW; cv.height = OH; const c = cv.getContext("2d"), M = map2d(c, { x: 0, y: 0, w: OW, h: OH, bbox: dm.cb, pad: 0 });
  const lakeR = (l) => Math.sqrt(l.area / Math.PI) / KMD * M.s;
  const S = { T: Tm, dm, c, cv, M, OW, OH, k, MN,
    ij: (lon, lat) => { const q = D.gridIJ(dm.g, lon, lat); return [clamp(q[0], 0, g.w - 1), clamp(q[1], 0, g.h - 1)]; },
    w: (lon, lat, lift = 0) => { const q = S.ij(lon, lat); return Tm.c2w(q[0], q[1], lift); },
    wx: (lon) => AT[0] - Tm.W / 2 + Tm.W * (lon - dm.cb[0]) / (dm.cb[2] - dm.cb[0]),
    wz: (lat) => AT[2] - Tm.D / 2 + Tm.D * (dm.cb[3] - lat) / (dm.cb[3] - dm.cb[1]),
    top: AT[1] + Tm.yOf(dm.s.max),
    clipMN() { c.beginPath(); MN.outline.forEach((p, q) => { const a = M.xy(p[0], p[1]); if (q) c.lineTo(a[0], a[1]); else c.moveTo(a[0], a[1]); }); c.closePath(); },
    lake(l, fill, stroke) { if (l.poly) M.poly(l.poly, fill, stroke, 1.2 * k); else { const a = M.xy(l.at[0], l.at[1]); c.beginPath(); c.arc(a[0], a[1], Math.max(4 * k, lakeR(l)), 0, Math.PI * 2);
      c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.2 * k; c.stroke(); } } },
    // paint(fn, {aimag, rivers, rc, rw, lakes, lc, top}) — fn нь Монголын хил дотор (clip) зурна; дараа нь хил, гол, нуур, top
    paint(fn, op = {}) {
      c.fillStyle = "#cbc6bc"; c.fillRect(0, 0, OW, OH);
      c.save(); S.clipMN(); c.clip(); c.fillStyle = "#e8e2d0"; c.fillRect(0, 0, OW, OH); try { fn?.(c, M); } catch (e) { console.error(e); } c.restore();
      if (op.aimag !== false) for (const a of MN.aimag) for (const p of a.polys) M.poly(p, null, "rgba(30,41,59,.32)", 1.3 * k);
      if (op.rivers !== false) for (const r of MN.rivers) M.line(r.line, op.rc?.(r) || "#1d4ed8", (op.rw?.(r) ?? 2.4) * k);
      if (op.lakes !== false) for (const l of MN.lakes) S.lake(l, op.lc?.(l) || "#3b82f6", "#1e3a8a");
      M.poly(MN.outline, null, "#7f1d1d", 3.4 * k);
      try { op.top?.(c, M); } catch (e) { console.error(e); }
      Tm.overlay(cv);
    },
    txt: (ll, s, size = 15, o2 = {}) => M.text(ll, s, Object.assign({ size: size * k }, o2)),
  };
  return S;
}
// самбар: ар талд, 0.95 дм өндөрт (рельефийн ард харагдана), хөлтэй
function board(X, K, G, title) {
  const W = 10.2, X0 = 0.35, B = G.board(1024, 576, { w: W, at: [X0, 0.95, -3.05], tilt: -0.08, title });
  for (const s of [-1, 1]) { const r = K.rod(0.05, "#57534e"); K.seg(r, [X0 + s * W * 0.4, 0, -3.57], [X0 + s * W * 0.4, 1.02, -3.57]); K.root.add(r); }
  // гарчиг баруун тийш шахагдана: зүүн дээд буланг 3D талбайн тайлбарын цонх (overlay) халхалдаг
  B.draw = (head, fn) => { const c = B.ctx, w = B.cw, h = B.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, w, h); c.fillStyle = "#0f172a"; c.fillRect(0, 0, w, 44);
    tx(c, head, w - 16, 22, { s: 22, c: "#f8fafc", a: "right", max: w - 300 }); try { fn(c, w, h); } catch (e) { console.error(e); }
    tx(c, NOTE, w - 12, h - 12, { s: 12, w: 600, c: "#64748b", a: "right", max: w - 24 }); B.dirty(); };
  return B;
}
// overlay (тайлбар) — нарийн дэлгэцэнд 3D хэрэгслийн товчтой давхцахгүй өргөнтэй
const ovl = (X, K) => X.overlay({ title: "", w: K.small ? 172 : 300, h: K.small ? 76 : 58 });
function ovBar(ov, K, title, cm, lo, hi) { const c = ov.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H); ov.title(title); legendBar(c, cm, lo, hi, 10, 8, ov.W - 20, 14, "", { s: 11, color: "#e2e8f0" }); }
function swatches(c, W, H, items, rows = 1) {
  const per = Math.ceil(items.length / rows), bw = (W - 16) / per, rh = (H - 4) / rows; c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "top";
  items.forEach(([t, col], q) => { const x = 8 + (q % per) * bw, y = 6 + Math.floor(q / per) * rh; c.fillStyle = col; c.fillRect(x + 2, y, bw - 4, 14);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.strokeRect(x + 2.5, y + 0.5, bw - 5, 13); c.fillStyle = "#e2e8f0"; c.fillText(textFit(c, t, bw - 2), x + bw / 2, y + 18); });
}
function ovSw(ov, K, title, items) { const c = ov.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H); ov.title(title); swatches(c, ov.W, ov.H, items, K.small && items.length > 3 ? 2 : 1); }
// климатограмм: L = [{t[12], p[12], c (T өнгө), pc (P өнгө), n, dash, hollow}], {tr, pr, s}
function climo(c, x, y, w, h, L, o = {}) {
  const fs = o.s || 16, l = fs * 2.9, r = fs * 3.1, t = fs * 1.5, b = fs * 1.9, pw = w - l - r, ph = h - t - b, tr = o.tr || [-35, 30];
  const pr = o.pr || Math.max(20, ...L.flatMap((q) => (q.p || []).filter(Number.isFinite))) * 1.12;
  const X0 = x + l, Y0 = y + t, bx = (m) => X0 + pw * (m + 0.5) / 12, ty = (v) => Y0 + ph * (1 - (v - tr[0]) / (tr[1] - tr[0])), py = (v) => Y0 + ph * (1 - v / pr);
  c.save(); c.fillStyle = "#ffffff"; c.fillRect(X0, Y0, pw, ph); c.lineWidth = 1; c.font = FNT(fs * 0.82, 600);
  for (const v of ticks(tr[0], tr[1], 6)) { const yy = ty(v); c.strokeStyle = v === 0 ? "#94a3b8" : "#e2e8f0"; c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke();
    c.fillStyle = "#b91c1c"; c.textAlign = "right"; c.textBaseline = "middle"; c.fillText(String(v), X0 - 6, yy); }
  for (const v of ticks(0, pr, 4)) { const yy = py(v); c.fillStyle = "#1d4ed8"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(String(v), X0 + pw + 6, yy); }
  const nb = Math.max(1, L.filter((q) => q.p).length), bw = pw / 12 * (nb > 1 ? 0.34 : 0.6); let bi = 0;
  for (const q of L) { if (!q.p) continue; const off = (bi - (nb - 1) / 2) * bw * 1.08; bi++;
    q.p.forEach((v, m) => { if (!Number.isFinite(v)) return; const yy = py(Math.max(0, v)), x0 = bx(m) + off - bw / 2; c.fillStyle = q.pc || "#60a5fa";
      if (q.hollow) { c.strokeStyle = q.pc || "#60a5fa"; c.lineWidth = 2; c.strokeRect(x0, yy, bw, Y0 + ph - yy); } else c.fillRect(x0, yy, bw, Y0 + ph - yy); }); }
  for (const q of L) { if (!q.t) continue; c.strokeStyle = c.fillStyle = q.c || "#dc2626"; c.lineWidth = 3; c.setLineDash(q.dash ? [8, 6] : []); c.beginPath();
    q.t.forEach((v, m) => (m ? c.lineTo(bx(m), ty(v)) : c.moveTo(bx(m), ty(v)))); c.stroke(); c.setLineDash([]); q.t.forEach((v, m) => { c.beginPath(); c.arc(bx(m), ty(v), 3.2, 0, 6.29); c.fill(); }); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph); c.fillStyle = "#334155"; c.textAlign = "center"; c.textBaseline = "top";
  for (let m = 0; m < 12; m++) c.fillText(String(m + 1), bx(m), Y0 + ph + 4);
  c.font = FNT(fs * 0.82, 700); c.textBaseline = "bottom"; c.textAlign = "left"; c.fillStyle = "#b91c1c"; c.fillText("T, °C", x + 2, Y0 - 3); c.textAlign = "right"; c.fillStyle = "#1d4ed8";
  c.fillText("P, мм", x + w - 2, Y0 - 3); c.restore();
}
// хоёр цэгийн хооронд хайрцаг (дэлгэцийн өнцөгт тэгш өнцөгт)
const box = (c, x, y, w, h, fill = "#ffffff", stroke = "#cbd5e1") => { c.fillStyle = fill; c.fillRect(x, y, w, h); c.strokeStyle = stroke; c.lineWidth = 1.5; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); };

const M = {};

/* ======================= clim — эх газрын эрс тэс уур амьсгал ======================= */
M.clim = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnb: SGGeoData алга");
  const MN = D.MN, C = ccache(D), Y = cyear(C, D), ST = MN.stations, NS = ST.length;
  const WN = ["Лондон", "Рейкьявик", "Токио", "Москва", "Якутск", "Бээжин"], WS = WN.map((n) => D.STN.find((s) => s.name === n)).filter(Boolean), OCEAN = ["Лондон", "Рейкьявик", "Токио"];
  const stAt = (k) => (k >= 100 ? WS[k - 100] : ST[k]) || null, okK = (k) => (k >= 0 && k < NS) || (k >= 100 && k < 100 + WS.length);
  const regOf = (s) => (s && MN.aimagAt(s.at[0], s.at[1])?.region) || "гадаад";
  const amp = (s) => Math.max(...s.t) - Math.min(...s.t), Kc = (s) => 1.7 * amp(s) / Math.sin(Math.abs(s.at[1]) * D2R) - 20.4;
  const tm = (s) => sum(s.t) / 12, py = (s) => sum(s.p), psm = (s) => (s.p[5] + s.p[6] + s.p[7]) / (py(s) || 1) * 100;
  const LAY = { amp: ["Жилийн далайц A, °C", "heat", 28, 54], kc: ["Эх газрын индекс K", "heat", 45, 100], tY: ["Жилийн дундаж T, °C", "temp", -8, 8],
    t1: ["1-р сарын T, °C", "temp", -34, -8], t7: ["7-р сарын T, °C", "temp", 6, 26] };
  const CEN = { jan: { at: [96.5, 49.2], p0: 1040, dp: -4, rx: 300, ry: 230, n: "Ө", sub: "Азийн (Сибирийн) антициклон" },
    jul: { at: [101.5, 44.6], p0: 1000, dp: 2, rx: 330, ry: 250, n: "Н", sub: "Төв Азийн дулааны нам даралт" } };
  const st = { seed: seed0(), log: [], ses: [0, 0] };
  let unk = null;
  const P = X.p, S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж ойрын цаг уурын станцыг сонгоно" }), BD = board(X, K, G, "Климатограмм — дарж томоор харах"), ov = ovl(X, K);
  const pins = ST.map((s) => { const [i, j] = S.ij(s.at[0], s.at[1]); return S.T.mark(i, j, "#334155", 0.75); });
  const booth = K.sculpt("gmnb-booth", (s) => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(0.025, 0.3, 0.025, a * 0.13, 0, b * 0.09, "#e5e7eb");
    s.box(0.36, 0.27, 0.27, 0, 0.3, 0, "#ffffff").box(0.42, 0.035, 0.33, 0, 0.57, 0, "#cbd5e1").cyl(0.011, 0.011, 0.9, 0.3, 0, 0, "#94a3b8", { m: 1 });
    for (const a of [0, 2.09, 4.19]) s.sph(0.032, 0.3 + Math.cos(a) * 0.09, 0.9, Math.sin(a) * 0.09, "#ef4444"); });
  S.T.g.add(booth);
  const lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const NPT = G.low ? 240 : 560, PT = G.parts(NPT, { size: G.low ? 0.13 : 0.1, color: "#e0f2fe" }), plo = new Float32Array(NPT), pla = new Float32Array(NPT), RV = rx(424242), PY = S.top + 0.3;
  const mkA = (c) => G.arrow([0, -9, 0], [0, -9, 0.1], c, 0.05), arw = { jan: ["#7dd3fc", "#7dd3fc", "#7dd3fc"].map(mkA), jul: ["#2dd4bf", "#93c5fd", "#f97316"].map(mkA) };
  const aLb = [X.label("", [0, 0, 0]), X.label("", [0, 0, 0])];
  function mkUnk() { const R = rx(hash(st.seed, 7)), k = R.int(0, NS - 1), s = ST[k];
    unk = { k, t: s.t.map((v) => Math.round((v + R.g() * 0.6) * 10) / 10), p: s.p.map((v) => Math.max(0, Math.round(v * (1 + 0.1 * R.g())))) }; }
  function onPick(lon, lat) { let b = 0, bd = Infinity; ST.forEach((s, q) => { const d = hav([lon, lat], s.at); if (d < bd) { bd = d; b = q; } });
    if (bd > 250) { X.note(`Ойрын станц ${nf(bd, 0)} км — өөр газар дарна уу`, true); return; } X.setParam("stn", b); refresh(); X.step(0); }
  function paintMap() {
    const [nm, cm, lo, hi] = LAY[P.lay] || LAY.amp, a = Y[P.lay] || Y.amp, ce = CEN[P.ses], k = S.k;
    S.paint((c, M) => M.raster(cgrid(C, a), cm, 1, { min: lo, max: hi, smooth: true }), { rw: () => 1.6, top: (c, M) => {
      if (ce) { const kx = Math.cos(ce.at[1] * D2R) * KMD;
        for (let q = 6; q >= 1; q--) { const pts = []; for (let s = 0; s <= 72; s++) { const a = s / 72 * Math.PI * 2, rr = q * (1 + 0.06 * Math.sin(3 * a + q));
            pts.push([ce.at[0] + Math.cos(a) * ce.rx * rr / kx, ce.at[1] + Math.sin(a) * ce.ry * rr / KMD]); }
          M.line(pts, ce.n === "Ө" ? "rgba(30,64,175,.85)" : "rgba(194,65,12,.85)", 2.6 * k, [10 * k, 6 * k]);
          S.txt([ce.at[0] + ce.rx * q * 0.93 / kx, ce.at[1] + 0.15], String(ce.p0 + ce.dp * q), 15, { color: ce.n === "Ө" ? "#1e3a8a" : "#9a3412" }); }
        S.txt(ce.at, `${ce.n} ${ce.p0}`, 30, { color: ce.n === "Ө" ? "#1e3a8a" : "#9a3412" }); }
      ST.forEach((s, q) => { const v = csamp(C, a, s.at[0], s.at[1]), col = r2h(cmap(cm, clamp((v - lo) / (hi - lo), 0, 1)));
        M.pt(s.at, (q === +P.stn ? 11 : 7) * k, col, q === +P.stn ? "#111827" : "#ffffff"); S.txt(s.at, s.name, 14, { dy: -17 * k }); });
    } });
    ovBar(ov, K, K.small ? nm.split(",")[0] : nm + (ce ? " · изобар, гПа" : ""), cm, lo, hi);
  }
  function setFlow() {
    const ce = CEN[P.ses]; for (const q of ["jan", "jul"]) for (const a of arw[q]) a.g.visible = P.ses === q; aLb.forEach((l) => l.show(!!ce && !K.small));
    if (!ce) { for (let i = 0; i < NPT; i++) PT.hide(i); PT.flush(); return; }
    for (let i = 0; i < NPT; i++) spawn(i, true);
    const A = (a, b, c2, d) => [S.w(a, b, 0.2).setY(PY - 0.05), S.w(c2, d, 0.2).setY(PY - 0.05)], la = (l, lon, lat, t) => { const p = S.w(lon, lat, 0); l.pos = [p.x, PY + 0.3, p.z]; l.set(t); };
    if (P.ses === "jan") { const a = arw.jan; a[0].set(...A(108, 46, 116.5, 42.6)); a[1].set(...A(100, 44.5, 104, 41.2)); a[2].set(...A(111, 49.6, 118.5, 49.9));
      la(aLb[0], 111, 44.3, "Өвлийн муссон: хүйтэн, хуурай агаар"); la(aLb[1], 93.5, 49.4, "Хүйтэн агаар хотгорт хуримтлагдана"); }
    else { const a = arw.jul, c0 = S.w(101.5, 44.6, 0.05); a[0].set(...A(119.5, 42.2, 113, 45.5)); a[1].set(...A(88, 51.8, 92.5, 50.4)); a[2].set(c0, c0.clone().setY(PY + 0.35));
      la(aLb[0], 113.5, 44.3, "Номхон далайн чийг (зуны муссоны зах)"); la(aLb[1], 101.5, 45.6, "Халсан агаар өгсөж нам даралт үүснэ"); }
  }
  function spawn(i, any) { const ce = CEN[P.ses]; if (!ce) return; const a = RV() * Math.PI * 2, jan = P.ses === "jan",
    r = jan ? (any ? 60 + RV() * 1500 : 40 + RV() * 260) : (any ? 200 + RV() * 1500 : 1500 + RV() * 300);
    plo[i] = ce.at[0] + Math.cos(a) * r / (Math.cos(ce.at[1] * D2R) * KMD); pla[i] = ce.at[1] + Math.sin(a) * r * 0.78 / KMD; }
  function flow(dt) {
    const ce = CEN[P.ses]; if (!ce) return; const jan = P.ses === "jan", kx = Math.cos(ce.at[1] * D2R) * KMD, sp = dt * 420;
    for (let i = 0; i < NPT; i++) { const x = (plo[i] - ce.at[0]) * kx, y = (pla[i] - ce.at[1]) * KMD, r = Math.hypot(x, y) || 1, f = Math.min(1.4, r / 500) * Math.exp(1 - r / 700) + 0.15;
      const tx0 = jan ? y / r : -y / r, ty0 = jan ? -x / r : x / r, rad = jan ? 0.55 : -0.55, vx = (tx0 + rad * x / r) * f, vy = (ty0 + rad * y / r) * f;
      plo[i] += vx * sp / kx; pla[i] += vy * sp / KMD;
      if ((jan && r > 1750) || (!jan && r < 70) || plo[i] < 85 || plo[i] > 123 || pla[i] < 39 || pla[i] > 55) spawn(i, false);
      PT.set(i, S.wx(plo[i]), PY + 0.04 * Math.sin(i), S.wz(pla[i])); }
    PT.flush();
  }
  function refresh() {
    const s = ST[+P.stn] || ST[0], [i, j] = S.ij(s.at[0], s.at[1]); S.T.place(booth, i, j); pins.forEach((m, q) => { m.head.material = X.mat(q === +P.stn ? "#f59e0b" : "#334155"); });
    const top = S.T.c2w(i, j, 0.55); lbl.pos = [top.x, top.y, top.z]; lbl.set(`${s.name} · A = ${nf(amp(s), 1)} °C · K = ${nf(Kc(s), 0)}`);
    const cs = stAt(+P.cmp); X.chartCfg({ series: [{ n: s.name, c: "#dc2626" }, { n: cs ? cs.name : "—", c: "#f59e0b" }, { n: "X станц", c: "#7c3aed" }] });
    X.plotSet(0, s.t.map((v, m) => [m + 1, v])); X.plotSet(1, cs ? cs.t.map((v, m) => [m + 1, v]) : []); X.plotSet(2, unk.t.map((v, m) => [m + 1, v]));
    paintMap(); drawBoard();
  }
  function drawBoard() {
    const s = ST[+P.stn] || ST[0], cs = stAt(+P.cmp);
    BD.draw(`Климатограмм: ${s.name}${cs ? " ба " + cs.name : ""}   |   үл мэдэгдэх X станц`, (c, W, H) => {
      const L1 = [{ t: s.t, p: s.p, c: "#dc2626", pc: "#3b82f6" }]; if (cs) L1.push({ t: cs.t, p: cs.p, c: "#f59e0b", pc: "#94a3b8", dash: true, hollow: true });
      const tr = [Math.min(-35, ...(cs ? cs.t : [0]).map((v) => Math.floor(v / 5) * 5)), 30];
      climo(c, 10, 58, 620, 380, L1, { tr, s: 17 });
      const row = (q, y, col) => { tx(c, `${q.name}: A = ${nf(amp(q), 1)} °C · T = ${nf(tm(q), 1)} °C · P = ${nf(py(q), 0)} мм · зун ${nf(psm(q), 0)} % · K = ${nf(Kc(q), 0)}`, 18, y,
        { s: 17, c: col, max: 610 }); };
      row(s, 462, "#b91c1c"); if (cs) row(cs, 490, "#b45309"); else tx(c, "Харьцуулах станц сонгоогүй", 18, 490, { s: 16, c: "#64748b" });
      tx(c, "Горчинскийн индекс K = 1.7·A / sin φ − 20.4  (далайн ≈ 0–25, эх газрын ≈ 50–100)", 18, 522, { s: 15, w: 600, c: "#334155", max: 610 });
      box(c, 648, 56, 364, 470, "#f1f5f9"); tx(c, "Үл мэдэгдэх X станц (seed)", 664, 78, { s: 18, c: "#5b21b6", max: 330 });
      climo(c, 652, 96, 356, 280, [{ t: unk.t, p: unk.p, c: "#7c3aed", pc: "#a78bfa" }], { tr: [-35, 30], s: 14 });
      const a = Math.max(...unk.t) - Math.min(...unk.t), pp = sum(unk.p);
      tx(c, `A = ${nf(a, 1)} °C · P = ${nf(pp, 0)} мм/жил`, 664, 400, { s: 16, c: "#334155", max: 330 });
      tx(c, `1-р сар ${nf(unk.t[0], 1)} °C · 7-р сар ${nf(unk.t[6], 1)} °C`, 664, 428, { s: 16, c: "#334155", max: 330 });
      tx(c, +P.who >= 0 ? `Таны хариу: ${ST[+P.who].name}` : "Таны хариу: — («Үл мэдэгдэх X станц»)", 664, 462, { s: 16, c: "#0f172a", max: 330 });
      tx(c, "Зөв эсэхийг «Дүгнэлт» харуулна", 664, 490, { s: 14, w: 600, c: "#64748b", max: 330 });
    });
  }
  function rec() {
    const add = (k) => { const s = stAt(k); if (!s) return; X.row([s.name, regOf(s), nf(s.at[1], 2), nf(s.elev, 0), nf(s.t[0], 1), nf(s.t[6], 1), nf(amp(s), 1), nf(py(s), 0), nf(psm(s), 0), nf(Kc(s), 0)]);
      st.log.push(k); if (st.log.length > 40) st.log.shift(); };
    const k = +P.stn; add(k); const kc = +P.cmp; if (okK(kc) && kc !== k && !st.log.includes(kc)) add(kc);
    X.note(`Бүртгэв: ${ST[k].name} — A = ${nf(amp(ST[k]), 1)} °C, K = ${nf(Kc(ST[k]), 0)}`); const mn = new Set(st.log.filter((q) => q < 100)); if (mn.size >= 5) X.step(2);
  }
  function score() {
    const mn = [...new Set(st.log.filter((q) => q < 100))], reg = new Set(mn.map((q) => regOf(ST[q]))), oc = st.log.some((q) => q >= 100 && OCEAN.includes(stAt(q)?.name));
    const kb = ST.reduce((b, s, q) => (Kc(s) > Kc(ST[b]) ? q : b), 0), gOk = P.guess === regOf(ST[kb]), uOk = +P.who === unk.k;
    const c1 = mn.length >= 5, c2 = reg.size >= 4, c3 = oc, c4 = !!(st.ses[0] && st.ses[1]), sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (gOk ? 20 : 0) + (uOk ? 20 : 0);
    const As = mn.map((q) => amp(ST[q])), Ks = mn.map((q) => Kc(ST[q])), lo = D.STN.find((s) => s.name === "Лондон");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Монголын ${mn.length} станц бүртгэсэн (≥ 5, 20)` +
      (mn.length ? ` — A ${nf(Math.min(...As), 1)}…${nf(Math.max(...As), 1)} °C, K ${nf(Math.min(...Ks), 0)}…${nf(Math.max(...Ks), 0)}` : "") +
      `<br>${ok(c2)} ${reg.size} бүсийн станц (≥ 4, 15)<br>${ok(c3)} Далайн уур амьсгалтай станцтай (Лондон, Рейкьявик, Токио) харьцуулсан (15)` +
      `<br>${ok(c4)} Даралтын бүдүүвчийг 1-р ба 7-р сараар харсан (10)<br>${ok(gOk)} Хамгийн эх газрын бүс: ${regOf(ST[kb])} — ${ST[kb].name}, K = ${nf(Kc(ST[kb]), 0)} (20)` +
      `<br>${ok(uOk)} Үл мэдэгдэх X станц = <b>${ST[unk.k].name}</b> (20)<br>Лавлах: Монгол орны жилийн далайц ≈ 32–52 °C, Лондон ${nf(lo ? amp(lo) : 13.5, 1)} °C; ` +
      "1-р сард Монголын баруун хойд хэсэгт Азийн антициклоны төв ≈ 1040 гПа (Тосонцэнгэлд 2001 оны 12-р сард ≈ 1085 гПа хэмжигдсэн).");
    X.step(5);
  }
  return {
    title: "Монгол орны уур амьсгал: климатограмм, жилийн далайц, Азийн антициклон",
    goal: "Монгол орны 15 цаг уурын станцын олон жилийн нормоор <b>климатограмм</b> байгуулж, далайн уур амьсгалтай станцтай харьцуулан <b>жилийн далайц A</b> ба " +
      "<b>эх газрын индекс K</b>-г тооцох; өвлийн <b>Азийн антициклон</b> ба зуны нам даралтын бүдүүвчээр эрс тэс уур амьсгалын шалтгааныг тайлбарлах; үл мэдэгдэх станцыг климатограммаар нь таних.",
    kit: ["Монгол орны 3D рельефийн загвар (бүдүүвч)", "Цаг уурын 15 станцын норм (T, P — 12 сар)", "Харьцуулах станц: Лондон, Рейкьявик, Токио, Москва, Якутск, Бээжин",
      "Цаг уурын бүхээг (термометрийн хайрцаг), салхимэтр — загвар", "Агаарын даралтын бүдүүвч (изобар, урсгалын бөөм)", "Климатограммын самбар"],
    theory: "<b>Климатограмм</b> — сар бүрийн дундаж температур (шугам) ба хур тунадас (багана). <b>Жилийн далайц</b> A = T<sub>хамгийн дулаан</sub> − T<sub>хамгийн хүйтэн</sub>" +
      " (Монголд 7-р сар − 1-р сар). <b>Горчинскийн эх газрын индекс</b> K = 1.7·A / sin φ − 20.4 (φ — өргөрөг): далайн ≈ 0–25, эх газрын ≈ 50–100.<br>" +
      "<b>Шалтгаан:</b> далайгаас 1 500–2 000 км алслагдсан, өндөр (дундаж ≈ 1 580 м), уулсаар хүрээлэгдсэн хотгор, хуурай агаар, үүл багатай. Өвөл Сибирь, Монголын " +
      "дээгүүр хүйтэн, хүнд агаар хуримтлагдаж <b>Азийн антициклон</b> (төв ≈ 1 040 гПа) тогтож, салхи цагийн зүүний дагуу гадагш урсана — цас бага, тэнгэр цэлмэг, " +
      "шөнийн цацрагийн хөргөлт хүчтэй. Зун эх газар халж дулааны нам даралт үүсэж, Номхон далай болон баруунаас чийг орж хурын 60–75 % 6–8-р сард орно.<br>" +
      "Станцын норм нь бодит станцын ойролцоо утга; торын утга = станцуудын IDW + өндрийн засвар (−6 °C/км) — бүдүүвч.",
    safety: "Хээрийн ажиглалтад: өвөл −40 °C хүртэл хүйтэрдэг тул хөлдөлтөөс сэргийлж давхар бээлий, нүүрний хамгаалалт хэрэглэ; цаг уурын бүхээгийг салхины доод талаас " +
      "ойртож, термометрт амьсгалаа бүү тулга (заалт өөрчлөгдөнө). Аянга цахилгаантай үед салхимэтрийн тулгуур, ганц модноос хол бай.",
    steps: ["Станц сонгож (жагсаалт эсвэл рельеф дээр дарж) климатограммыг уншина.", "Харьцуулах станцаар далайн (Лондон, Рейкьявик, Токио) эсвэл Монголын өөр бүсийн станцыг сонгоно.",
      "4-өөс доошгүй бүсийн 5 ба түүнээс олон станцыг «Станц бүртгэх» — A ба K-г харьцуулна.", "Агаарын даралтын бүдүүвчийг 1-р ба 7-р сараар харж, урсгалын чиглэлийг ажиглана.",
      "Үл мэдэгдэх X станцыг таньж, хамгийн эх газрын бүсийг сонгоно.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "stn", n: "Станц", opts: ST.map((s, q) => [q, s.name]), v: 0 },
      { k: "cmp", n: "Харьцуулах станц", opts: [[-1, "— (харьцуулахгүй)"]].concat(WS.map((s, q) => [100 + q, s.name + " (гадаад)"]), ST.map((s, q) => [q, s.name])), v: 100 },
      { k: "lay", n: "Зураглал", opts: Object.keys(LAY).map((q) => [q, LAY[q][0]]), v: "amp" },
      { k: "ses", n: "Агаарын даралтын бүдүүвч", opts: [["jan", "1-р сар — Азийн антициклон"], ["jul", "7-р сар — дулааны нам даралт"], ["off", "Харуулахгүй"]], v: "jan" },
      { k: "who", n: "Үл мэдэгдэх X станц бол …", opts: [[-1, "— (сонгоогүй)"]].concat(ST.map((s, q) => [q, s.name])), v: -1 },
      { k: "guess", n: "Хамгийн эх газрын бүс (таны дүгнэлт)", opts: [["none", "— (сонгоогүй)"], ["баруун", "Баруун (Их нууруудын хотгор)"], ["хангай", "Хангай"], ["төв", "Төв"],
        ["зүүн", "Зүүн (Дорнод тал)"], ["говь", "Говь"]], v: "none" },
    ],
    actions: [{ k: "rec", n: "Станц бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ X станц", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сар", y: "T, °C", type: "line", series: [{ n: "Станц", c: "#dc2626" }, { n: "Харьцуулах", c: "#f59e0b" }, { n: "X станц", c: "#7c3aed" }] },
    cols: ["Станц", "Бүс", "Өргөрөг, °", "Өндөр, м", "T₁, °C", "T₇, °C", "A, °C", "P, мм", "Зун, %", "K"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.ses = [P.ses === "jan" ? 1 : 0, P.ses === "jul" ? 1 : 0]; X.clearRows(); X.result(null); mkUnk(); setFlow(); refresh(); },
    onParam(k) {
      if (k === "stn") { refresh(); X.step(0); }
      else if (k === "cmp") { refresh(); if (+P.cmp >= 100) X.step(1); }
      else if (k === "lay") paintMap();
      else if (k === "ses") { if (P.ses === "jan") st.ses[0] = 1; if (P.ses === "jul") st.ses[1] = 1; setFlow(); paintMap(); if (st.ses[0] && st.ses[1]) X.step(3); }
      else if (k === "who" || k === "guess") { drawBoard(); X.step(4); }
    },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "new") { st.seed = seed0(); mkUnk(); X.setParam("who", -1); refresh(); X.note("Шинэ үл мэдэгдэх станц (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (CEN[P.ses]) flow(dt); },
    read: () => { const s = ST[+P.stn] || ST[0]; return [["Станц", s.name], ["Бүс", regOf(s)], ["T 1-р сар", nf(s.t[0], 1), "°C"], ["T 7-р сар", nf(s.t[6], 1), "°C"],
      ["Жилийн далайц A", nf(amp(s), 1), "°C"], ["Жилийн дундаж T", nf(tm(s), 1), "°C"], ["Жилийн хур", nf(py(s), 0), "мм"], ["Зуны (6–8) хур", nf(psm(s), 0), "%"],
      ["Эх газрын индекс K", nf(Kc(s), 0)], ["Бүртгэсэн станц", String(new Set(st.log).size)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, ses: st.ses }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((q) => Number.isInteger(q) && okK(q));
      st.ses = Array.isArray(s.ses) ? [s.ses[0] ? 1 : 0, s.ses[1] ? 1 : 0] : [0, 0]; mkUnk(); setFlow(); refresh();
    },
  };
};

/* ======================= temp — изотерм, өндрийн нөлөө, хотгорын инверси ======================= */
M.temp = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnb: SGGeoData алга");
  const MN = D.MN, C = ccache(D), UB = MN.stations[0], SF = [1, 0.95, 0.6, 0.2, 0, 0, 0, 0, 0.1, 0.45, 0.85, 1];
  const st = { seed: seed0(), pr: [], seen: [0, 0], inv: [], cur: UB.at.slice() };   // pr: [lon, lat, z, m, T]; inv: [m, hr, hz, T]
  const P = X.p, S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж термометр байрлуулна" }), BD = board(X, K, G, "Температур — дарж томоор харах"), ov = ovl(X, K);
  const TMOD = () => K.sculpt("gmnb-thermo", (s) => s.cyl(0.014, 0.014, 0.42, 0, 0, 0, "#94a3b8", { m: 1 }).box(0.12, 0.4, 0.035, 0.08, 0.22, 0, "#f8fafc")
    .cyl(0.014, 0.014, 0.32, 0.08, 0.26, 0.024, "#e2e8f0").sph(0.028, 0.08, 0.25, 0.026, "#dc2626").cyl(0.008, 0.008, 0.2, 0.08, 0.27, 0.03, "#dc2626"));
  const pool = []; for (let q = 0; q < 10; q++) { const m = TMOD(); m.visible = false; S.T.g.add(m); pool.push(m); }
  const curM = S.T.mark(0, 0, "#2563eb", 1), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  /* Туулын хөндийн бүдүүвч (≈ 32 × 15 км, 250 м нүд): хойд — Чингэлтэй (~1 950 м), өмнөд — Богд хан уул (~2 250 м), Туул баруун тийш урсана */
  const VW = 129, VH = 61, VC = 250, JV = 34, NZ = GK.noise(1905), zf = (i) => 1342 - 40 * i / (VW - 1), dOf = (i, j) => (j - JV) * VC + 380 * Math.sin(i / 17);
  const vg = GK.grid(VW, VH, 0, VC);
  for (let j = 0; j < VH; j++) for (let i = 0; i < VW; i++) { const d = dOf(i, j), f = zf(i), n = NZ.fbm(i / 16, j / 16, { oct: 4 });
    let z = f + (d < 0 ? 640 * Math.pow(sstep(1500, 8200, -d), 1.05) : 930 * Math.pow(sstep(1100, 6300, d), 0.95)); z += (z - f) * 0.14 * n + 5 * NZ.n2(i / 5, j / 5);
    const rv = Math.abs(d - 240 * Math.sin(i / 9)); if (rv < 200) z -= 6 * (1 - rv / 200); vg.a[j * VW + i] = z; }
  const vcol = (z, i, j) => { const h = z - zf(i), d = dOf(i, j); if (Math.abs(d - 240 * Math.sin(i / 9)) < 120 && h < 2) return [62, 116, 190];
    if (h < 55 && Math.abs(i - 64) < 44 && d > -1500 && d < 1100) return [170, 164, 152]; if (d > 0 && h > 110 && h < 800) return [48, 92, 56]; if (h > 800) return [150, 142, 130];
    return h < 110 ? [198, 188, 142] : [178, 162, 112]; };
  const VT = G.terrain(vg, { size: SZ, hx: 3, at: AT, color: vcol, lift: 0.06, tag: "Туулын хөндийн бүдүүвч загвар — энгэр дээр дарж мэдрэгчийн өндрийг сонгоно",
    pick: (i, j) => { if (P.view !== "inv") return; X.setParam("hz", clamp(Math.round((vg.a[j * VW + i] - zf(64)) / 50) * 50, 0, 1000)); upd(); X.step(3); } });
  const RC = rx(1639), lots = []; const fl = VT.c2w(64, JV, 0);
  for (let q = 0; q < 110; q++) { const x = (RC() - 0.5) * 6.4, z = fl.z + (RC() - 0.55) * 0.62, c = Math.max(0, 1 - Math.abs(x) / 3.3);
    lots.push({ x, z, w: 0.07 + RC() * 0.08, d: 0.07 + RC() * 0.07, h: 0.03 + RC() * 0.07 + c * c * 0.22 * RC(), c: RC.pick(["#e2e8f0", "#cbd5e1", "#f1f5f9", "#d6d3d1"]) }); }
  const city = G.city(lots); city.g.position.y = fl.y - 0.012;
  const gers = K.inst(K.geo("gmnb-ger", () => new TH.CylinderGeometry(1, 1.05, 1, 9).translate(0, 0.5, 0)), 150, { r: 0.85 });
  for (let q = 0, n = 0; q < 2000 && n < 150; q++) { const i = 20 + Math.floor(RC() * 88), j = Math.floor(RC() * JV), h = vg.a[j * VW + i] - zf(i); if (h < 35 || h > 210) continue;
    const p = VT.c2w(i, j, 0); gers.set(n, p.x, p.y, p.z, 0.026, 0.02, 0.026); gers.color(n++, "#f8fafc"); }
  const lid = G.water(VT.W, VT.D, 0, { color: "#9fb3c8", opacity: 0.3, amp: 0.004, parent: VT.g });
  const NSM = G.low ? 140 : 260, smog = G.parts(NSM, { size: 0.11, color: "#7c6f62" }), sb = new Float32Array(NSM * 4);
  const sens = VT.mark(64, JV, "#ef4444", 1.3);
  const invPar = () => { const R = rx(hash(st.seed, 11)); return { ih: Math.round(300 + R() * 450), ig: +(0.8 + R() * 1.2).toFixed(2), an: R.g() * 2.2 }; };
  function inv(m, hr, hz) {
    const q = invPar(), sf = SF[m], pm = hr === 14; let ih, ig;
    if (sf > 0.05) { ih = q.ih * (pm ? 0.55 : 1); ig = q.ig * sf * (pm ? 0.35 : 1); } else { ih = pm ? 0 : 150; ig = pm ? 0 : 0.6; }
    const T0 = UB.t[m] + q.an + (pm ? (sf > 0.3 ? 5.5 : 7.5) : (sf > 0.3 ? -1.5 : -3)), T = hz <= ih ? T0 + ig / 100 * hz : T0 + ig / 100 * ih - 6.5 / 1000 * (hz - ih);
    return { T: Math.round((T + rx(hash(st.seed, m + 1, hr, hz + 1)).g() * 0.15) * 10) / 10, ih: Math.round(ih), ig, T0 };
  }
  const mi = () => clamp(Math.round(+P.m) - 1, 0, 11), hr = () => (+P.hr === 14 ? 14 : 7);
  function sensJ(hz) { const f = zf(64); for (let j = JV; j < VH; j++) if (vg.a[j * VW + 64] >= f + hz) return j; return VH - 1; }
  function onPick(lon, lat) { if (P.view !== "map") return; st.cur = [+lon.toFixed(3), +lat.toFixed(3)]; upd(); X.step(1); }
  function probe() { const [lon, lat] = st.cur, z0 = MN.elev(lon, lat), z = Number.isFinite(z0) ? z0 : 1350, q = MN.climate(lon, lat, mi(), z);
    return { lon, lat, z, T: q.t, a: MN.aimagAt(lon, lat)?.name || "—" }; }
  function lapse() { const L = st.pr.filter((r) => r[3] === mi()); if (L.length < 4) return { n: L.length, bz: NaN, bl: NaN, r2: NaN, zr: 0 };
    const o = BIZ.st.ols(L.map((r) => [r[2], r[1]]), L.map((r) => r[4])), zs = L.map((r) => r[2]);
    return { n: L.length, bz: o.ok ? o.b[1] * 1000 : NaN, bl: o.ok ? o.b[2] : NaN, r2: o.ok ? o.r2 : NaN, zr: Math.max(...zs) - Math.min(...zs) }; }
  function paintMap() {
    const m = mi(), t = cmon(C, D, m).t, s = cstat(C, t), lo = Math.floor(s.min / 2) * 2, hi = Math.ceil(s.max / 2) * 2, stp = +P.iso || 4, k = S.k, lv = [];
    for (let v = Math.ceil(lo / stp) * stp; v <= hi; v += stp) lv.push(v);
    const cl = contours(cgrid(C, t), lv);
    S.paint((c, M) => { M.raster(cgrid(C, t), "temp", 1, { min: lo, max: hi, smooth: true });
      for (const L1 of cl) for (const ln of L1.lines) { const pts = ln.map(([x, y]) => c2ll(C, x, y)); M.line(pts, L1.level === 0 ? "#111827" : "rgba(17,24,39,.75)", (L1.level === 0 ? 3.2 : 2) * k);
        if (ln.length > 14) S.txt(pts[ln.length >> 1], `${L1.level}°`, 17, { color: "#111827" }); } }, { rw: () => 1.4, top: (c, M) => {
      st.pr.slice(-10).forEach((r) => M.pt([r[0], r[1]], 6 * k, "#dc2626", "#ffffff")); M.pt(st.cur, 8 * k, "#2563eb", "#ffffff"); } });
    ovBar(ov, K, K.small ? `${MON(m)}, °C` : `${MON(m)}: агаарын T, °C · изотерм ${stp}°`, "temp", lo, hi);
    if (m === 0) st.seen[0] = 1; if (m === 6) st.seen[1] = 1; if (st.seen[0] && st.seen[1]) X.step(0);
  }
  function smogSet() {
    const R = rx(hash(st.seed, 3)), q = inv(mi(), hr(), 0), top = zf(64) + Math.max(q.ih, 40), on = q.ih > 60 && SF[mi()] > 0.3; let n = 0;
    lid.visible = q.ih > 20 && P.view === "inv"; lid.position.y = VT.yOf(top);
    for (let t = 0; t < 4000 && n < NSM; t++) { const i = 18 + Math.floor(R() * 92), j = Math.floor(R() * VH), z = vg.a[j * VW + i]; if (!on || z > top - 25) continue;
      const p = VT.c2w(i, j, 0), y1 = VT.g.position.y + VT.yOf(top); sb[n * 4] = p.x; sb[n * 4 + 1] = lerp(p.y + 0.02, y1, R() * 0.85); sb[n * 4 + 2] = p.z; sb[n * 4 + 3] = R() * 6.28; n++; }
    for (let i = 0; i < NSM; i++) if (i < n) smog.set(i, sb[i * 4], sb[i * 4 + 1], sb[i * 4 + 2]); else smog.hide(i); smog.flush(); smog.n0 = n;
  }
  function setView() {
    const mp = P.view !== "inv"; S.T.g.visible = mp; VT.g.visible = !mp; city.g.visible = !mp; gers.mesh.visible = !mp; smog.g.visible = !mp;
    X.chartCfg(mp ? { x: "Өндөр, м", y: "T, °C", type: "scatter", fit: true, series: [{ n: "Термометр (сонгосон сар)", c: "#dc2626" }] }
      : { x: "T, °C", y: "Өндөр (далайн түвшнээс), м", type: "both", fit: false, series: [{ n: "07 цаг", c: "#2563eb" }, { n: "14 цаг", c: "#f59e0b" }] });
  }
  function plots() {
    if (P.view !== "inv") { X.plotSet(0, st.pr.filter((r) => r[3] === mi()).map((r) => [r[2], r[4]])); return; }
    const f = zf(64); for (const [si, h] of [[0, 7], [1, 14]]) X.plotSet(si, st.inv.filter((r) => r[0] === mi() && r[1] === h).sort((a, b) => a[2] - b[2]).map((r) => [r[3], f + r[2]]));
  }
  function upd() {
    const mp = P.view !== "inv";
    if (mp) { paintMap(); const p = probe(), [i, j] = S.ij(p.lon, p.lat); S.T.place(curM, i, j); const a = S.T.c2w(i, j, 0.7); lbl.pos = [a.x, a.y, a.z];
      lbl.set(`${p.a}: ${nf(p.z, 0)} м · ${nf(p.T, 1)} °C`);
      st.pr.slice(-10).forEach((r, q) => { const [ii, jj] = S.ij(r[0], r[1]); S.T.place(pool[q], ii, jj); pool[q].visible = true; }); for (let q = Math.min(10, st.pr.length); q < 10; q++) pool[q].visible = false; }
    else { const hz = +P.hz, q = inv(mi(), hr(), hz), j = sensJ(hz); VT.place(sens, 64, j); const a = VT.c2w(64, j, 0.75); lbl.pos = [a.x, a.y, a.z];
      lbl.set(`+${nf(hz, 0)} м (${nf(zf(64) + hz, 0)} м): ${nf(q.T, 1)} °C`); smogSet();
      ovSw(ov, K, K.small ? `${MON(mi())}, ${hr()} цаг` : `Туулын хөндий: ${MON(mi())}, ${hr()} цаг`, [["Хүйтэн агаарын давхарга", "#9fb3c8"], ["Утаа", "#7c6f62"], ["Мэдрэгч", "#ef4444"]]); }
    plots(); drawBoard();
  }
  function drawBoard() {
    const m = mi();
    if (P.view !== "inv") { const lp = lapse(), L1 = st.pr.filter((r) => r[3] === m);
      BD.draw(`${MON(m)}: температур ба өндөр (термометрийн цэгүүд)`, (c, W, H) => {
        const pts = L1.map((r) => [r[2], r[4]]), f = lfit(pts), xs = pts.map((p) => p[0]), S2 = [{ pts, c: "#dc2626", dots: 6, line: false, n: "Хэмжилт" }];
        if (Number.isFinite(f.b)) { const a = Math.min(...xs), b = Math.max(...xs); S2.push({ pts: [[a, f.a + f.b * a], [b, f.a + f.b * b]], c: "#0f172a", w: 2.5, dash: [8, 6], n: "T = a + b·z" }); }
        if (!pts.length) { box(c, 20, 60, 620, 440, "#ffffff"); tx(c, "Рельеф дээр дарж термометр байрлуулаад «Хэмжилт бүртгэх»", 330, 280, { s: 18, c: "#64748b", a: "center", max: 580 }); }
        else KIT.plot(c, 16, 56, 630, 456, S2, { s: 16, xl: "Өндөр, м", yl: "T, °C" });
        box(c, 664, 56, 346, 456, "#f1f5f9"); let y = 84; const ln = (t, col = "#0f172a", sz = 17) => { tx(c, t, 680, y, { s: sz, c: col, max: 318 }); y += sz * 1.65; };
        ln("Олон хүчин зүйлийн регресс", "#1e3a8a", 18); ln("T = a + b·z + c·φ", "#334155", 16); ln(`Цэг: ${lp.n} (≥ 4), өндрийн муж ${nf(lp.zr, 0)} м`, "#334155", 16);
        ln(`b (өндөр) = ${nf(lp.bz, 2)} °C/км`, "#b91c1c"); ln(`c (өргөрөг) = ${nf(lp.bl, 2)} °C/°`, "#1d4ed8"); ln(`R² = ${nf(lp.r2, 3)}`, "#334155", 16);
        ln("Лавлах: стандарт агаар мандал −6.5 °C/км,", "#64748b", 14); ln("загварын өндрийн засвар −6 °C/км.", "#64748b", 14);
        ln("Өвөл хотгор, хөндийд хүйтэн агаар хуримтлагдаж", "#64748b", 14); ln("өндрийн нөлөө сулардаг (инверси).", "#64748b", 14);
      }); return; }
    const hz = +P.hz, h0 = hr(), q = inv(m, h0, hz), f = zf(64);
    BD.draw(`Туулын хөндий: хөндлөн огтлол ба T(z) — ${MON(m)}, ${h0} цаг`, (c, W, H) => {
      const x0 = 18, y0 = 60, w0 = 560, h1 = 450, zmn = 1250, zmx = 2350, X1 = (j) => x0 + w0 * j / (VH - 1), Y1 = (z) => y0 + h1 * (1 - (z - zmn) / (zmx - zmn));
      const gr = c.createLinearGradient(0, y0, 0, y0 + h1); gr.addColorStop(0, "#bfdbfe"); gr.addColorStop(1, "#eff6ff"); c.fillStyle = gr; c.fillRect(x0, y0, w0, h1);
      if (q.ih > 20) { c.fillStyle = "rgba(100,116,139,.35)"; c.fillRect(x0, Y1(f + q.ih), w0, Y1(zmn) - Y1(f + q.ih)); c.strokeStyle = "#475569"; c.setLineDash([8, 6]); c.lineWidth = 2;
        c.beginPath(); c.moveTo(x0, Y1(f + q.ih)); c.lineTo(x0 + w0, Y1(f + q.ih)); c.stroke(); c.setLineDash([]); }
      c.beginPath(); c.moveTo(x0, Y1(zmn)); for (let j = 0; j < VH; j++) c.lineTo(X1(j), Y1(vg.a[j * VW + 64])); c.lineTo(x0 + w0, Y1(zmn)); c.closePath(); c.fillStyle = "#8b6f47"; c.fill();
      c.fillStyle = "#64748b"; for (let j = JV - 5; j <= JV + 4; j++) c.fillRect(X1(j) - 3, Y1(vg.a[j * VW + 64]) - 8 - (j % 3) * 4, 6, 8 + (j % 3) * 4);
      const js = sensJ(hz); c.fillStyle = "#ef4444"; c.beginPath(); c.arc(X1(js), Y1(vg.a[js * VW + 64]), 7, 0, 6.29); c.fill();
      tx(c, "Х — Чингэлтэй ≈ 1 950 м", x0 + 8, y0 + 18, { s: 15, c: "#0f172a" }); tx(c, "Богд хан уул ≈ 2 250 м — Ө", x0 + w0 - 8, y0 + 18, { s: 15, c: "#0f172a", a: "right" });
      tx(c, "Туул гол · Улаанбаатар", X1(JV), Y1(f) + 24, { s: 14, c: "#f8fafc", a: "center" });
      if (q.ih > 20) tx(c, `Инверсийн давхарга (хүйтэн агаар, утаа)`, x0 + 10, Y1(f + q.ih) + 16, { s: 14, c: "#1e293b" });
      const L1 = st.inv.filter((r) => r[0] === m && r[1] === h0).sort((a, b) => a[2] - b[2]), S2 = [{ pts: L1.map((r) => [r[3], f + r[2]]), c: h0 === 7 ? "#2563eb" : "#f59e0b", dots: 6, n: "Хэмжилт" }];
      const T0 = L1.length ? L1[0][3] : q.T0; S2.push({ pts: [[T0, f], [T0 - 6.5, f + 1000]], c: "#94a3b8", w: 2, dash: [6, 6], n: "−6.5 °C/км" });
      const lines = +P.est > 0 ? [{ y: f + +P.est, c: "#16a34a", n: "Таны дээд хил" }] : [];
      KIT.plot(c, 596, 56, 418, 456, S2, { s: 15, xl: "T, °C", yl: "Өндөр, м", yr: [f - 20, f + 1050], lines });
    });
  }
  function score() {
    const byM = {}; for (const r of st.pr) (byM[r[3]] ||= []).push(r); let best = null;
    for (const k of Object.keys(byM)) { const L1 = byM[k], zs = L1.map((r) => r[2]); if (L1.length >= 5 && Math.max(...zs) - Math.min(...zs) >= 800) { best = +k; break; } }
    const o = best != null ? BIZ.st.ols(byM[best].map((r) => [r[2], r[1]]), byM[best].map((r) => r[4])) : null, bz = o?.ok ? o.b[1] * 1000 : NaN;
    const W = {}; for (const r of st.inv) if (SF[r[0]] >= 0.6) (W[r[0] + "|" + r[1]] ||= []).push(r[2]); const c4 = Object.values(W).some((a) => a.length >= 5 && Math.max(...a) - Math.min(...a) >= 600);
    const tr = inv(mi(), hr(), 0), c5 = SF[mi()] >= 0.6 && +P.est > 0 && Math.abs(+P.est - tr.ih) <= 100;
    const hs = new Set(st.inv.map((r) => r[1])), ws = new Set(st.inv.map((r) => (SF[r[0]] >= 0.6 ? "w" : SF[r[0]] === 0 ? "s" : "m"))), c6 = hs.size >= 2 || (ws.has("w") && ws.has("s"));
    const c1 = !!(st.seen[0] && st.seen[1]), c2 = best != null, c3 = bz >= -8 && bz <= -4, sc = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 1-р ба 7-р сарын изотермийг харьцуулсан (15)<br>${ok(c2)} Нэг сард 5-аас олон цэг, өндрийн муж ≥ 800 м (20)` +
      `<br>${ok(c3)} Босоо градиент b = ${nf(bz, 2)} °C/км (−8…−4 °C/км, 15)<br>${ok(c4)} Өвлийн инверсийг ≥ 5 өндөрт, ≥ 600 м мужид хэмжсэн (20)` +
      `<br>${ok(c5)} Инверсийн дээд хил: таны ${nf(+P.est, 0)} м, загвар ${SF[mi()] >= 0.6 ? nf(tr.ih, 0) + " м" : "— (өвлийн сар сонгоно уу)"} (±100 м, 20)` +
      `<br>${ok(c6)} Өглөө/өдөр эсвэл өвөл/зуны профилийг харьцуулсан (10)<br>Лавлах: 1-р сард Монгол орны ихэнх нутагт −15…−30 °C, Их нууруудын хотгорт −30 °C-аас доош; ` +
      "7-р сард 15–25 °C (Говьд ≥ 24 °C). Улаанбаатарт өвлийн инверсийн зузаан ихэвчлэн 300–800 м — утаа хөндийд хуримтлагдана.");
    X.step(5);
  }
  return {
    title: "Монгол орны температур: изотерм, өндрийн нөлөө, хотгорын инверси",
    goal: "1–12-р сарын агаарын температурын <b>изотерм</b>-ийг зурж, 1 ба 7-р сарын орон зайн ялгааг харьцуулах; рельеф дээр термометр байрлуулж T-г <b>өндөр ба өргөрөг</b>-өөр " +
      "регресслэн босоо градиентийг тооцох; Туулын хөндийн хөндлөн огтлолд <b>инверси</b>-г (өндөр өгсөх тусам дулаарах) мэдрэгчээр хэмжиж, дээд хилийг тогтоох.",
    kit: ["Монгол орны 3D рельеф ба температурын тор (96 × 46)", "Изошугам зурах алгоритм (марширах дөрвөлжин)", "Термометр (цэгийн хэмжилт, ≤ 10 загвар)",
      "Туулын хөндийн бүдүүвч 3D загвар (Богд хан — Улаанбаатар — Чингэлтэй)", "Өндөр өөрчилдөг температурын мэдрэгч", "Олон хүчин зүйлийн регресс (T ~ өндөр + өргөрөг)"],
    theory: "<b>Изотерм</b> — ижил температуртай цэгүүдийг холбосон шугам; торын утгаас марширах дөрвөлжингийн аргаар зурна. <b>Босоо градиент</b> γ = −ΔT/Δz: чийглэг " +
      "биш агаарт ≈ 6–10 °C/км, стандарт агаар мандалд 6.5 °C/км. Цэгүүдийн T-г T = a + b·z + c·φ регрессээр задлахад b — өндрийн, c — өргөрөгийн нөлөө.<br>" +
      "<b>Инверси</b> — өндөр өгсөхөд температур нэмэгдэх давхарга. Өвөл цэлмэг, салхигүй шөнө газрын гадарга хүчтэй хөрж, хүнд хүйтэн агаар энгэрээр урсан " +
      "хотгор, хөндийд хуримтлагдана (Азийн антициклон түүнийг бэхжүүлнэ). Давхаргын дээд хил дээр T хамгийн их, түүнээс дээш дахин буурна. Утаа доор нь түгжигдэнэ.<br>" +
      "Хөндийн загвар, инверсийн зузаан/хүч нь сургалтын бүдүүвч (өдөр бүр seed-ээр өөр); торын T = станцын IDW + −6 °C/км засвар.",
    safety: "Өвлийн инверсийн үед хөндийд PM2.5 эрүүл ахуйн хэмжээнээс олон дахин их байж болно: өглөө, оройн цагаар гадаа удаан бүү бай, амны хаалт (N95) зүү. " +
      "Уулын энгэрт хэмжилт хийхэд мөстсөн зам, нурууны салхи, хөлдөлтөөс сэргийл; ганцаараа бүү яв, маршрутаа бусдад мэдэгд.",
    steps: ["Сарыг 1 ба 7 болгон изотермийг харьцуулна (интервалыг өөрчилж болно).", "Рельеф дээр дарж термометр байрлуулж, «Хэмжилт бүртгэх» — өндөр, нам газар хоёуланд нь.",
      "Нэг сард 5-аас олон цэгээр T ~ өндөр + өргөрөгийн регрессийг самбараас уншина.", "«Туулын хөндий» харагдацад 1-р сар, 07 цагт мэдрэгчийг 0 → 1000 м өгсүүлж бүртгэнэ.",
      "T(z) профилоос инверсийн дээд хилийг тогтоож «Таны тооцоо»-нд оруулж, 14 цаг эсвэл зуны сартай харьцуулна.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "view", n: "Харагдац", opts: [["map", "Монгол орон — изотерм"], ["inv", "Туулын хөндий — инверси"]], v: "map" },
      { k: "m", n: "Сар", u: "", min: 1, max: 12, step: 1, v: 1 },
      { k: "iso", n: "Изотермийн интервал", opts: [[2, "2 °C"], [4, "4 °C"], [5, "5 °C"]], v: 4 },
      { k: "hr", n: "Цаг (хөндий)", opts: [[7, "07 цаг (өглөө)"], [14, "14 цаг (өдөр)"]], v: 7 },
      { k: "hz", n: "Мэдрэгчийн өндөр (хөндийн ёроолоос)", u: "м", min: 0, max: 1000, step: 50, v: 0 },
      { k: "est", n: "Инверсийн дээд хил (таны тооцоо)", u: "м", min: 0, max: 1000, step: 25, v: 0 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ өдөр (инверси)", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өндөр, м", y: "T, °C", type: "scatter", fit: true, series: [{ n: "Термометр (сонгосон сар)", c: "#dc2626" }] },
    cols: ["Байршил", "Сар", "Цаг", "Өндөр, м", "Өргөрөг, °", "T, °C", "Тайлбар"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.pr = []; st.inv = []; st.seen = [0, 0]; st.cur = UB.at.slice(); X.clearRows(); X.result(null); setView(); upd(); },
    onParam(k) {
      if (k === "view") { setView(); upd(); if (P.view === "inv") X.step(3); }
      else if (k === "m" || k === "iso" || k === "hr" || k === "hz") { upd(); if (k === "hr") X.step(4); }
      else if (k === "est") { drawBoard(); X.step(4); }
    },
    onAction(k) {
      if (k === "rec") {
        if (P.view !== "inv") { const p = probe(); st.pr.push([p.lon, p.lat, Math.round(p.z), mi(), p.T]); if (st.pr.length > 40) st.pr.shift();
          X.row([p.a, MON(mi()), "—", nf(p.z, 0), nf(p.lat, 2), nf(p.T, 1), "газрын зураг"]); X.note(`Бүртгэв: ${p.a}, ${nf(p.z, 0)} м — ${nf(p.T, 1)} °C`); X.step(1); if (lapse().n >= 5) X.step(2); }
        else { const hz = +P.hz, q = inv(mi(), hr(), hz), i0 = st.inv.findIndex((r) => r[0] === mi() && r[1] === hr() && r[2] === hz); if (i0 >= 0) st.inv.splice(i0, 1);
          st.inv.push([mi(), hr(), hz, q.T]); if (st.inv.length > 60) st.inv.shift();
          X.row(["Туулын хөндий (Богд хан уулын энгэр)", MON(mi()), `${hr()} цаг`, nf(zf(64) + hz, 0), "47.90", nf(q.T, 1), `ёроолоос +${hz} м`]); X.note(`Бүртгэв: +${hz} м — ${nf(q.T, 1)} °C`); X.step(3); }
        upd();
      } else if (k === "new") { st.seed = seed0(); upd(); X.note("Шинэ өдөр: инверсийн зузаан, хүч өөрчлөгдлөө (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt, t) { dt = clamp(dt, 0, 0.05); if (P.view !== "inv" || !smog.n0) return;
      for (let i = 0; i < smog.n0; i++) smog.set(i, sb[i * 4] + 0.05 * Math.sin(t * 0.4 + sb[i * 4 + 3]), sb[i * 4 + 1], sb[i * 4 + 2]); smog.flush(); },
    read: () => { const m = mi();
      if (P.view !== "inv") { const p = probe(), t = cmon(C, D, m).t, s = cstat(C, t), lp = lapse(); return [["Сар", MON(m)], ["Цэг", p.a], ["Цэгийн өндөр", nf(p.z, 0), "м"], ["Цэгийн T", nf(p.T, 1), "°C"],
        ["Улсын дундаж T", nf(s.mean, 1), "°C"], ["Хамгийн хүйтэн / дулаан нүд", `${nf(s.min, 1)} / ${nf(s.max, 1)}`, "°C"], ["Босоо градиент b", nf(lp.bz, 2), "°C/км"], ["Бүртгэсэн цэг", String(st.pr.length)]]; }
      const hz = +P.hz, q = inv(m, hr(), hz), L1 = st.inv.filter((r) => r[0] === m && r[1] === hr()), w = L1.reduce((b, r) => (!b || r[3] > b[3] ? r : b), null);
      return [["Сар, цаг", `${MON(m)}, ${hr()} цаг`], ["Мэдрэгчийн өндөр", `+${nf(hz, 0)} (${nf(zf(64) + hz, 0)})`, "м"], ["Мэдрэгчийн T", nf(q.T, 1), "°C"],
        ["Хөндийн ёроолын T", nf(inv(m, hr(), 0).T, 1), "°C"], ["Хэмжсэн хамгийн дулаан өндөр", w ? `+${w[2]}` : "—", "м"], ["Таны тооцоо (дээд хил)", nf(+P.est, 0), "м"], ["Бүртгэсэн хэмжилт", String(st.inv.length)]];
    },
    busy: () => false,
    snap: () => pack({ seed: st.seed, pr: st.pr, inv: st.inv, seen: st.seen, cur: st.cur }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.pr = (Array.isArray(s.pr) ? s.pr.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [num(r[0], 87, 120, 106.9), num(r[1], 41, 53, 47.9), num(r[2], 0, 5000, 1300),
        intIn(r[3], 0, 11, 0), num(r[4], -60, 50, 0)]);
      st.inv = (Array.isArray(s.inv) ? s.inv.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 4).map((r) => [intIn(r[0], 0, 11, 0), r[1] === 14 ? 14 : 7, num(r[2], 0, 1000, 0), num(r[3], -60, 50, 0)]);
      st.seen = Array.isArray(s.seen) ? [s.seen[0] ? 1 : 0, s.seen[1] ? 1 : 0] : [0, 0];
      st.cur = Array.isArray(s.cur) && s.cur.length >= 2 ? [num(s.cur[0], 87.8, 119.9, UB.at[0]), num(s.cur[1], 41.6, 52.1, UB.at[1])] : UB.at.slice(); setView(); upd();
    },
  };
};

/* ======================= precip — хур тунадасны тархалт, зуны хур, хэлбэлзэл ======================= */
M.precip = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnb: SGGeoData алга");
  const MN = D.MN, C = ccache(D), Y = cyear(C, D), ST = MN.stations, NS = ST.length, NG = 6, NY = 30;
  const CVf = (p) => clamp(0.62 - 0.0016 * p, 0.15, 0.5);   // хэлбэлзлийн коэф. ~ жилийн хур (сургалтын эмпирик хамаарал)
  const LAY = { year: ["Жилийн хур, мм", "prec", 40, 420, Y.pY], sum: ["Зуны (6–8-р сар) хур, %", "viridis", 55, 76, Y.pS], cv: ["Хэлбэлзлийн коэф. CV, %", "heat", 15, 50, null],
    m7: ["7-р сарын хур, мм", "prec", 5, 100, cmon(C, D, 6).p] };
  const cvA = new Float32Array(C.N).fill(NaN); for (let k = 0; k < C.N; k++) if (Y.pY[k] === Y.pY[k]) cvA[k] = CVf(Y.pY[k]) * 100; LAY.cv[4] = cvA;
  const st = { seed: seed0(), tr: [], ser: [], ls: 0 };   // tr: [lon, b (мм/°), n]; ser: [k, cv, dry]
  const P = X.p, S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж профилийн уртраг эсвэл станцыг сонгоно" }), BD = board(X, K, G, "Хур тунадас — дарж томоор харах"), ov = ovl(X, K);
  const GM = () => K.sculpt("gmnb-gauge", (s) => s.cyl(0.014, 0.014, 0.3, 0, 0, 0, "#94a3b8", { m: 1 }).cyl(0.07, 0.07, 0.2, 0, 0.3, 0, "#e5e7eb", { m: 0.6 })
    .cyl(0.17, 0.1, 0.1, 0, 0.38, 0, "#cbd5e1", { open: true }).cyl(0.075, 0.075, 0.012, 0, 0.5, 0, "#64748b"));
  const gauges = Array.from({ length: NG }, () => { const m = GM(); S.T.g.add(m); return m; }), glb = Array.from({ length: NG }, () => X.label("", [0, 0, 0]));
  let line = null, gs = [];
  const NR = G.low ? 120 : 260, rain = G.parts(NR, { size: 0.05, color: "#60a5fa" }), rb = new Float32Array(NR * 4), RV = rx(5151);
  function transect(lon) {
    let best = null, cur = null; for (let la = 52.2; la >= 41.5; la -= 0.02) { const inn = MN.inside(lon, la); if (inn && !cur) cur = [la, la]; if (inn) cur[1] = la;
      if ((!inn || la - 0.02 < 41.5) && cur) { if (!best || cur[0] - cur[1] > best[0] - best[1]) best = cur; cur = null; } }
    if (!best) return []; const [n0, s0] = best, pad = (n0 - s0) * 0.05, out = [];
    for (let q = 0; q < NG; q++) { const lat = n0 - pad - (n0 - s0 - 2 * pad) * q / (NG - 1), z0 = MN.elev(lon, lat), z = Number.isFinite(z0) ? z0 : 1200, y = cyr(D, lon, lat, z), pp = sum(y.p);
      out.push({ lon, lat, z, P: pp, ps: (y.p[5] + y.p[6] + y.p[7]) / (pp || 1) * 100, a: MN.aimagAt(lon, lat)?.name || "—", y0: AT[1] + S.T.yOf(z) + 0.05 }); }
    return out;
  }
  function series(k) { const s = ST[k], Pm = sum(s.p), cv = CVf(Pm), sg = Math.sqrt(Math.log(1 + cv * cv)), R = rx(hash(st.seed, 21, k)); let z = 0; const o = [];
    for (let y = 0; y < NY; y++) { z = 0.3 * z + Math.sqrt(0.91) * R.g(); o.push(Math.round(Pm * Math.exp(sg * z - sg * sg / 2))); } return o; }
  function sstat(a) { const m = avg(a), sd = Math.sqrt(sum(a.map((v) => (v - m) ** 2)) / Math.max(1, a.length - 1)); let run = 0, mr = 0, dry = 0;
    for (const v of a) { if (v < 0.75 * m) { dry++; run++; mr = Math.max(mr, run); } else run = 0; } return { m, sd, cv: sd / (m || 1) * 100, dry, mr, min: Math.min(...a), max: Math.max(...a) }; }
  function onPick(lon) { X.setParam("lon", clamp(Math.round(lon), 88, 119)); build(); X.step(0); }
  const grad = () => { const f = lfit(gs.map((g) => [g.lat, g.P])); return { b: f.b, b100: f.b / 1.11195, r2: f.r2 }; };
  function build() {
    gs = transect(+P.lon); const pts = gs.map((g) => S.ij(g.lon, g.lat));
    gs.forEach((g, q) => { const [i, j] = pts[q]; S.T.place(gauges[q], i, j); gauges[q].visible = true; const a = S.T.c2w(i, j, 0.75); glb[q].pos = [a.x, a.y, a.z]; glb[q].set(`${nf(g.P, 0)} мм`);
      glb[q].show(!K.small); });
    for (let q = gs.length; q < NG; q++) { gauges[q].visible = false; glb[q].show(false); }
    if (pts.length >= 2) { const a = pts[0], b = pts[pts.length - 1], seg = []; for (let q = 0; q <= 20; q++) seg.push([lerp(a[0], b[0], q / 20), lerp(a[1], b[1], q / 20)]);
      if (line) line.set(seg); else line = S.T.line(seg, "#facc15", { max: 24, lift: 0.04 }); line.mesh.visible = true; } else if (line) line.mesh.visible = false;
    for (let i = 0; i < NR; i++) { const g = gs[i % Math.max(1, gs.length)]; if (!g) { rain.hide(i); continue; } const p = S.w(g.lon, g.lat, 0); rb[i * 4] = p.x + (RV() - 0.5) * 0.5;
      rb[i * 4 + 1] = p.y + 0.6 + RV() * 1.2; rb[i * 4 + 2] = p.z + (RV() - 0.5) * 0.35; rb[i * 4 + 3] = clamp(g.P / 400, 0.15, 1); }
    X.chartCfg({ series: [{ n: `Профиль ${+P.lon}° з.у.`, c: "#2563eb" }] }); X.plotSet(0, gs.map((g) => [+g.lat.toFixed(3), +g.P.toFixed(1)]));
    paintMap(); drawBoard();
  }
  function paintMap() {
    const [nm, cm, lo, hi, a] = LAY[P.lay] || LAY.year, k = S.k, sk = +P.stn;
    S.paint((c, M) => M.raster(cgrid(C, a), cm, 1, { min: lo, max: hi, smooth: true }), { rw: () => 1.6, top: (c, M) => {
      M.line([[+P.lon, 52.3], [+P.lon, 41.4]], "rgba(250,204,21,.9)", 2.4 * k, [12 * k, 8 * k]);
      ST.forEach((s, q) => { M.pt(s.at, (q === sk ? 10 : 6) * k, q === sk ? "#f59e0b" : "#334155", "#ffffff"); if (q === sk || !K.small) S.txt(s.at, s.name, 13, { dy: -15 * k }); });
      gs.forEach((g) => S.txt([g.lon, g.lat], `${nf(g.P, 0)}`, 15, { dx: 26 * k, color: "#1e3a8a" })); } });
    ovBar(ov, K, K.small ? nm.split(",")[0] : nm, cm, lo, hi); if (P.lay === "sum") st.ls = 1;
  }
  function drawBoard() {
    const k = +P.stn, s = ST[k], a = series(k), q = sstat(a), g = grad();
    BD.draw(`Меридианы профиль ${+P.lon}° з.у.  |  ${s.name}: ${NY} жилийн цуваа (сургалтын)`, (c, W, H) => {
      const S1 = [{ pts: gs.map((x) => [x.lat, x.P]), c: "#2563eb", dots: 6, n: "Жилийн хур, мм" }, { pts: gs.map((x) => [x.lat, x.P * x.ps / 100]), c: "#16a34a", dots: 5, n: "6–8-р сарын хур" }];
      KIT.plot(c, 12, 54, 470, 400, S1, { s: 15, xl: "Өргөрөг, ° (өмнөд ← → хойд)", yl: "P, мм", yr: [0, Math.max(120, ...gs.map((x) => x.P)) * 1.1] });
      tx(c, `Градиент: ${nf(g.b, 1)} мм/° = ${nf(g.b100, 1)} мм / 100 км (хойш)`, 20, 478, { s: 16, c: "#1e3a8a", max: 460 });
      tx(c, `Зуны хувь: ${gs.length ? nf(Math.min(...gs.map((x) => x.ps)), 0) + "–" + nf(Math.max(...gs.map((x) => x.ps)), 0) : "—"} %`, 20, 506, { s: 16, c: "#166534", max: 460 });
      const x0 = 510, y0 = 70, w0 = 500, h0 = 330, mx = Math.max(...a) * 1.08, bw = w0 / NY; box(c, x0, y0, w0, h0, "#ffffff");
      a.forEach((v, y) => { const hh = v / mx * h0; c.fillStyle = v < 0.75 * q.m ? "#dc2626" : "#60a5fa"; c.fillRect(x0 + y * bw + 1.5, y0 + h0 - hh, bw - 3, hh); });
      for (const [v, col, t] of [[q.m, "#0f172a", "дундаж"], [0.75 * q.m, "#dc2626", "75 %"]]) { const yy = y0 + h0 - v / mx * h0; c.strokeStyle = col; c.setLineDash([7, 5]); c.lineWidth = 2;
        c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + w0, yy); c.stroke(); c.setLineDash([]); tx(c, t, x0 + w0 - 6, yy - 10, { s: 13, c: col, a: "right" }); }
      for (const y of [0, 9, 19, 29]) tx(c, `${y + 1}`, x0 + (y + 0.5) * bw, y0 + h0 + 14, { s: 13, c: "#475569", a: "center" });
      tx(c, "жил →", x0 + w0, y0 + h0 + 14, { s: 13, c: "#475569", a: "right" });
      tx(c, `Дундаж ${nf(q.m, 0)} мм · CV = ${nf(q.cv, 0)} % · хамгийн бага ${nf(q.min, 0)} / их ${nf(q.max, 0)} мм`, x0, 438, { s: 16, c: "#0f172a", max: w0 });
      tx(c, `Гантай жил (< 75 %): ${q.dry} · дараалсан хамгийн урт ган: ${q.mr} жил`, x0, 466, { s: 16, c: "#b91c1c", max: w0 });
      tx(c, "Цуваа нь seed-ээр үүсгэсэн сургалтын өгөгдөл (лог-хэвийн, AR(1))", x0, 494, { s: 13, w: 600, c: "#64748b", max: w0 });
    });
  }
  function score() {
    const lons = st.tr.map((r) => r[0]), c1 = st.tr.length >= 1, c2 = lons.length >= 2 && Math.max(...lons) - Math.min(...lons) >= 6, c3 = c1 && st.tr.every((r) => r[1] > 0);
    const gob = st.ser.filter((r) => ST[r[0]].at[1] < 45.5), nor = st.ser.filter((r) => ST[r[0]].at[1] > 48), c5 = gob.length > 0 && nor.length > 0;
    const c6 = c5 && Math.max(...gob.map((r) => r[1])) > Math.max(...nor.map((r) => r[1])), c7 = P.guess === "gobi", c4 = !!st.ls;
    const sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 10 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 10 : 0) + (c7 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Меридианы профиль бүртгэсэн (15)<br>${ok(c2)} 6°-аас их зайтай 2 уртрагт давтсан (15)` +
      `<br>${ok(c3)} Хур хойшлох тусам нэмэгдэнэ (градиент > 0): ${st.tr.map((r) => `${r[0]}° — ${nf(r[1] / 1.11195, 1)} мм/100 км`).join("; ") || "—"} (10)` +
      `<br>${ok(c4)} Зуны (6–8-р сар) хурын хувийн зураглалыг судалсан (10)<br>${ok(c5)} Говийн (φ < 45.5°) ба хойд (φ > 48°) станцын цуваа бүртгэсэн (20)` +
      `<br>${ok(c6)} Говийн CV хойд бүсийнхээс их${c5 ? ` (${nf(Math.max(...gob.map((r) => r[1])), 0)} % ба ${nf(Math.max(...nor.map((r) => r[1])), 0)} %)` : ""} (10)` +
      `<br>${ok(c7)} Хэлбэлзэл хамгийн их бүс — Говь (20)<br>Лавлах: жилийн хур хойд уулархаг хэсэгт 300–400 мм, Говьд 50–150 мм; 6–8-р сард жилийн хурын 60–75 %; ` +
      "хуурай бүсэд жилийн хурын хэлбэлзлийн коэф. 35–50 %, хойд хэсэгт 15–25 %.");
    X.step(5);
  }
  return {
    title: "Монгол орны хур тунадас: хойд-өмнөдийн градиент, зуны хур, хэлбэлзэл",
    goal: "Меридианы дагуу 6 хур тунадас хэмжигчийн жилийн хурыг харьцуулж <b>хойд-өмнөдийн градиент</b> (мм/100 км)-ийг тооцох; <b>6–8-р сарын хурын хувь</b>-ийн зураглалаар " +
      "зуны хур давамгайг тогтоох; станцын 30 жилийн цуваагаар <b>хэлбэлзлийн коэффициент</b>, гантай жилийн давтамжийг хэмжиж бүсүүдийг харьцуулах.",
    kit: ["Монгол орны 3D рельеф ба хурын тор (96 × 46)", "Хур тунадас хэмжигч (салхины хаалттай сав) × 6", "Меридианы профиль (88–119° з.у.)",
      "15 станцын сарын норм", "30 жилийн цуваа үүсгэгч (seed — сургалтын)", "Шугаман регресс, CV"],
    theory: "Монголын хур тунадасны гол эх үүсвэр — баруунаас (Атлантаас) ирэх агаарын масс ба зун зүүн өмнөдөөс орох Номхон далайн чийг. Хойд уулс (Хэнтий, Хангай, " +
      "Хөвсгөл) чийгийг саатуулж хур ихтэй, өмнөд Говь хуурай → <b>градиент</b> b = ΔP/Δφ (мм/°), 1° ≈ 111 км. Зун эх газар халж конвекц, фронт идэвхждэг тул " +
      "<b>хурын 60–75 % нь 6–8-р сард</b>, өвөл Азийн антициклоны дор цас бага.<br><b>Хэлбэлзэл:</b> CV = s / P̄ · 100 %; хуурай бүсэд P̄ бага, CV их (ган, зуд давтагдана). " +
      "<b>Гантай жил</b> — олон жилийн дунджийн 75 %-иас бага хур.<br>Цуваа: P<sub>t</sub> = P̄·exp(σz<sub>t</sub> − σ²/2), z<sub>t</sub> = 0.3·z<sub>t−1</sub> + ε (сургалтын загвар; CV ≈ 0.62 − 0.0016·P̄).",
    safety: "Хур хэмжигчийг ил задгай, барилга, модноос савын өндрийн 2–4 дахин зайтай газар байрлуул. Аадар бороо, аянгын үед хээрийн хэмжилтийг зогсоож, " +
      "хуурай гол, сайрын ёроолд бүү буудалла — үер гэнэт бууна.",
    steps: ["Рельеф дээр дарж (эсвэл гулсуураар) меридианы уртрагийг сонгож, 6 хэмжигчийн жилийн хурыг харна.", "«Профиль бүртгэх» — градиентийг уншиж, 6°-аас их зайтай өөр уртрагт давтана.",
      "Зураглалыг «Зуны хур, %» болгож 6–8-р сарын хувийг тогтооно.", "Говийн ба хойд бүсийн станцад «30 жилийн цуваа» бүртгэж CV, гантай жилийг харьцуулна.",
      "Хэлбэлзэл хамгийн их бүсийг сонгоно.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "lay", n: "Зураглал", opts: Object.keys(LAY).map((q) => [q, LAY[q][0]]), v: "year" },
      { k: "lon", n: "Профилийн уртраг", u: "° з.у.", min: 88, max: 119, step: 1, v: 101 },
      { k: "stn", n: "Цувааны станц", opts: ST.map((s, q) => [q, s.name]), v: 0 },
      { k: "guess", n: "Хэлбэлзэл хамгийн их бүс (таны дүгнэлт)", opts: [["none", "— (сонгоогүй)"], ["north", "Хойд уулархаг"], ["east", "Дорнод тал"], ["west", "Баруун хотгор"], ["gobi", "Говь"]], v: "none" },
    ],
    actions: [{ k: "rec", n: "Профиль бүртгэх", icon: "rec", pri: true }, { k: "ser", n: "30 жилийн цуваа", icon: "plus" }, { k: "new", n: "Шинэ цуваа (seed)", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өргөрөг, °", y: "P, мм/жил", type: "both", fit: true, series: [{ n: "Профиль", c: "#2563eb" }] },
    cols: ["Төрөл", "Байршил", "Өргөрөг, °", "Өндөр, м", "P, мм/жил", "Зун (6–8), %", "CV, %", "Гантай жил"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.tr = []; st.ser = []; st.ls = P.lay === "sum" ? 1 : 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "lon") { build(); X.step(0); } else if (k === "lay") { paintMap(); if (P.lay === "sum") X.step(2); }
      else if (k === "stn") { paintMap(); drawBoard(); } else if (k === "guess") X.step(4);
    },
    onAction(k) {
      if (k === "rec") { if (gs.length < 2) { X.note("Энэ уртрагт хил дотор цэг хүрэлцэхгүй", true); return; } const g = grad();
        for (const q of gs) X.row([`Профиль ${+P.lon}°`, q.a, nf(q.lat, 2), nf(q.z, 0), nf(q.P, 0), nf(q.ps, 0), "—", "—"]);
        const i0 = st.tr.findIndex((r) => r[0] === +P.lon); if (i0 >= 0) st.tr.splice(i0, 1); st.tr.push([+P.lon, +g.b.toFixed(2), gs.length]); if (st.tr.length > 12) st.tr.shift();
        X.note(`Профиль ${+P.lon}°: ${nf(g.b100, 1)} мм / 100 км`); X.step(1); }
      else if (k === "ser") { const k2 = +P.stn, s = ST[k2], q = sstat(series(k2));
        X.row([`Цуваа ${NY} жил`, s.name, nf(s.at[1], 2), nf(s.elev, 0), nf(q.m, 0), nf((s.p[5] + s.p[6] + s.p[7]) / sum(s.p) * 100, 0), nf(q.cv, 0), String(q.dry)]);
        const i0 = st.ser.findIndex((r) => r[0] === k2); if (i0 >= 0) st.ser.splice(i0, 1); st.ser.push([k2, +q.cv.toFixed(1), q.dry]); if (st.ser.length > 15) st.ser.shift();
        X.note(`${s.name}: CV = ${nf(q.cv, 0)} %, гантай ${q.dry} жил`); X.step(3); }
      else if (k === "new") { st.seed = seed0(); st.ser = []; drawBoard(); X.note("Шинэ цуваа (seed) — бүртгэсэн цувааг дахин хэмжинэ үү"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); if (!gs.length) return;
      for (let i = 0; i < NR; i++) { const g = gs[i % gs.length]; if (i / NR >= rb[i * 4 + 3]) { rain.hide(i); continue; }
        let y = rb[i * 4 + 1] - dt * 2.4; if (y < g.y0) y = g.y0 + 0.6 + RV() * 1.2; rb[i * 4 + 1] = y; rain.set(i, rb[i * 4], y, rb[i * 4 + 2]); }
      rain.flush(); },
    read: () => { const g = grad(), k = +P.stn, q = sstat(series(k)), n = gs[0], s0 = gs[gs.length - 1];
      return [["Зураглал", (LAY[P.lay] || LAY.year)[0].split(",")[0]], ["Профилийн уртраг", String(+P.lon), "° з.у."], ["Хойд хэмжигч", n ? `${n.a}: ${nf(n.P, 0)}` : "—", "мм"],
        ["Өмнөд хэмжигч", s0 ? `${s0.a}: ${nf(s0.P, 0)}` : "—", "мм"], ["Градиент", nf(g.b100, 1), "мм/100 км"], ["Цувааны станц", ST[k].name], ["Цувааны дундаж", nf(q.m, 0), "мм"],
        ["CV", nf(q.cv, 0), "%"], ["Гантай жил (< 75 %)", String(q.dry)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, tr: st.tr, ser: st.ser, ls: st.ls }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.tr = (Array.isArray(s.tr) ? s.tr.slice(-12) : []).filter((r) => Array.isArray(r) && r.length >= 3).map((r) => [intIn(r[0], 88, 119, 101), num(r[1], -500, 500, 0), intIn(r[2], 0, NG, NG)]);
      st.ser = (Array.isArray(s.ser) ? s.ser.slice(-15) : []).filter((r) => Array.isArray(r) && r.length >= 3 && intIn(r[0], 0, NS - 1, -1) >= 0).map((r) => [r[0], num(r[1], 0, 200, 0), intIn(r[2], 0, NY, 0)]);
      st.ls = s.ls ? 1 : 0; build();
    },
  };
};

/* ======================= river — гол мөрөн, 3 их ай сав, урсац ======================= */
// олон жилийн дундаж зарцуулга Q (м³/с) ба ай савын талбай A (км²; Монгол дахь хэсэг) — ойролцоо, сургалтын; горим: n — бороо-цасны, a — мөсөн гол-цасны (Алтай), g — тал, говийн
const RQ = { sel: [300, 282000, "n"], orh: [120, 132800, "n"], tuul: [26, 49840, "n"], khar: [12, 15000, "n"], eg: [64, 45000, "n"], ider: [40, 23000, "n"], delg: [30, 21000, "n"],
  kher: [22, 116000, "g"], onon: [70, 29000, "n"], khalkh: [30, 17000, "n"], uldz: [5, 35000, "g"], khovd: [90, 58000, "a"], zav: [45, 71000, "n"], tes: [30, 33000, "n"],
  baid: [5, 15000, "g"], tuin: [1.5, 4000, "g"], bulg: [10, 7000, "a"], shish: [50, 16000, "n"] };
const REGM = { n: [0.5, 0.4, 0.7, 4, 10, 13, 19, 20, 14, 9, 4, 1.4], a: [0.9, 0.8, 0.9, 2, 8, 20, 25, 20, 11, 6, 2.5, 1.2], g: [0.1, 0.1, 1, 8, 9, 11, 22, 22, 14, 9, 3, 0.8] };
const RMOUTH = { arctic: "Байгал нуур → Ангар → Енисей → Хойд мөсөн далай", pacific: "Амар мөрөн → Охотын тэнгис (Номхон далай)", inner: "Гадагш урсгалгүй нуур, хотгор" };
const ICE = [1, 1, 1, 0.5, 0, 0, 0, 0, 0, 0.3, 1, 1];   // мөсөн бүрхүүл (1 — бүрэн, 0.5 — хайлалт, 0.3 — хөлдөлт эхэлнэ)
M.river = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnb: SGGeoData алга");
  const MN = D.MN, RV = MN.rivers, NR = RV.length, BAS = MN.basins;
  const lenMap = (r) => { let s = 0; for (let q = 1; q < r.line.length; q++) s += hav(r.line[q - 1], r.line[q]); return s; };
  const info = RV.map((r) => { const q = RQ[r.k] || [10, 10000, "n"], rg = REGM[q[2]], rs = sum(rg), lm = lenMap(r), dl = hav(r.line[0], r.line[r.line.length - 1]);
    return { r, Q: q[0], A: q[1], reg: rg.map((v) => v * 12 / rs), lm, dl, h: q[0] * 31536 / q[1], mod: q[0] / q[1] * 1000 }; });
  const st = { log: [], mv: [0, 0], bas: 0 };   // log: [ri, guess (0 — сонгоогүй, 1–3)]
  const P = X.p, S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — гол дээр дарж сонгоно" }), BD = board(X, K, G, "Гол мөрөн — дарж томоор харах"), ov = ovl(X, K);
  const pts = RV.map((r) => r.line.map(([lo, la]) => S.ij(lo, la))), lines = RV.map((r, q) => S.T.line(pts[q], "#2563eb", { max: pts[q].length + 1, r: 0.016, lift: 0.03 }));
  const hl = S.T.line(pts[0], "#facc15", { max: 24, r: 0.032, lift: 0.05 }), lS = X.label("", [0, 0, 0], { cls: "hot" }), lM = X.label("", [0, 0, 0]);
  // урсгалын бөөм: гол бүрийг 64 тэнцүү урттай цэгт (дэлхийн координат) дахин түүвэрлэнэ
  const NS = 64, WP = RV.map((r, q) => { const raw = pts[q].map(([i, j]) => S.T.c2w(i, j, 0.05)), cl = [0]; for (let a = 1; a < raw.length; a++) cl.push(cl[a - 1] + raw[a].distanceTo(raw[a - 1]));
    const L0 = cl[cl.length - 1] || 1, out = new Float32Array(NS * 3); let a = 0;
    for (let s2 = 0; s2 < NS; s2++) { const d = L0 * s2 / (NS - 1); while (a < raw.length - 2 && cl[a + 1] < d) a++;
      const f = clamp((d - cl[a]) / ((cl[a + 1] - cl[a]) || 1), 0, 1), p = raw[a].clone().lerp(raw[a + 1], f);
      out.set([p.x, p.y, p.z], s2 * 3); } return { p: out, L: L0 }; });
  const NP = G.low ? 360 : 800, PT = G.parts(NP, { size: G.low ? 0.09 : 0.07, color: "#bfdbfe" }), pr = new Uint8Array(NP), ps = new Float32Array(NP), RA = rx(2718);
  { const w = info.map((o) => 2 + Math.log10(o.Q + 1) * 3), tw = sum(w); let i = 0;
    info.forEach((o, q) => { const n = q === NR - 1 ? NP - i : Math.round(NP * w[q] / tw); for (let c = 0; c < n && i < NP; c++, i++) { pr[i] = q; ps[i] = RA(); } }); }
  const mi = () => clamp(Math.round(+P.m) - 1, 0, 11), ri = () => clamp(+P.riv | 0, 0, NR - 1), GV = ["none", "arctic", "pacific", "inner"];
  function onPick(lon, lat) { let b = 0, bd = Infinity; RV.forEach((r, q) => { for (const p of r.line) { const d = hav([lon, lat], p); if (d < bd) { bd = d; b = q; } } });
    if (bd > 120) { X.note("Ойролцоо гол алга — голын шугам дээр дарна уу", true); return; } X.setParam("riv", b); upd(); X.step(0); }
  function colors() { const bs = P.show === "basin", m = mi(), ice = ICE[m], sel = ri();
    lines.forEach((L1, q) => L1.color(bs ? BCOL[RV[q].basin] : "#2563eb"));
    for (let i = 0; i < NP; i++) PT.col(i, ice >= 1 ? "#f1f5f9" : pr[i] === sel ? "#fde047" : bs ? KIT.mixc(BCOL[RV[pr[i]].basin], "#ffffff", 0.45) : "#93c5fd"); }
  function paintMap() {
    const bs = P.show === "basin", sel = ri(), k = S.k;
    S.paint((c, M) => { if (bs) for (const b of BAS) for (const p of b.polys) M.poly(p, BCOL[b.k] + "55", null); }, { rivers: false, lakes: true, top: (c, M) => {
      if (bs) { for (const b of BAS) for (const p of b.polys) M.poly(p, null, "#0f172a", 2.6 * k); const at = { arctic: [103.5, 49.6], pacific: [113.5, 48.2], inner: [98, 45.2] };
        for (const b of BAS) S.txt(at[b.k], `${BSH[b.k]} ай сав · ${b.pct} %`, 19, { color: "#0f172a" }); }
      RV.forEach((r, q) => { if (q === sel || !K.small) S.txt(r.line[r.line.length >> 1], r.name, q === sel ? 17 : 13, { color: q === sel ? "#92400e" : "#1e3a8a", dy: -12 * k }); }); } });
    ovSw(ov, K, bs ? "Ай сав" : K.small ? "Гол мөрөн" : "Голын сүлжээ (ай савыг таамаглана уу)", bs ? BK.map((q) => [K.small ? BSH[q].split(" ")[0] : BSH[q], BCOL[q]])
      : [["Гол", "#2563eb"], ["Сонгосон гол", "#facc15"], ["Нуур", "#3b82f6"]]);
  }
  function upd() {
    const q = ri(), o = info[q], r = o.r, m = mi(); hl.set(pts[q]); colors(); paintMap();
    const a = S.w(r.line[0][0], r.line[0][1], 0.55), b = S.w(r.line[r.line.length - 1][0], r.line[r.line.length - 1][1], 0.55);
    lS.pos = [a.x, a.y, a.z]; lS.set(`${r.name}: эх`); lM.pos = [b.x, b.y, b.z]; lM.set(known(q) ? `амсар → ${RMOUTH[r.basin].split(" → ")[0]}` : "амсар → ?"); lM.show(!K.small);
    if (ICE[m] >= 1) st.mv[0] = 1; if (m >= 5 && m <= 7) st.mv[1] = 1; if (st.mv[0] && st.mv[1]) X.step(2);
    X.chartCfg({ series: [{ n: `${r.name}, м³/с`, c: "#2563eb" }, { n: "Сонгосон сар", c: "#f59e0b" }] });
    X.plotSet(0, o.reg.map((v, mm) => [mm + 1, +(o.Q * v).toFixed(2)])); X.plotSet(1, [[m + 1, +(o.Q * o.reg[m]).toFixed(2)]]); drawBoard();
  }
  const known = (q) => st.log.some((e) => e[0] === q);
  function drawBoard() {
    const q = ri(), o = info[q], m = mi();
    BD.draw(`Голын урт ба ай сав  |  ${o.r.name}: зарцуулгын жилийн явц`, (c, W, H) => {
      const L1 = info.slice().sort((a, b) => b.r.len - a.r.len), mx = L1[0].r.len, rh = 22.5;
      L1.forEach((x, n) => { const y = 64 + n * rh, kn = known(info.indexOf(x)), col = kn || P.show === "basin" ? BCOL[x.r.basin] : "#94a3b8";
        tx(c, x.r.name, 18, y + rh / 2, { s: 14, c: x === o ? "#92400e" : "#0f172a", w: x === o ? 800 : 600, max: 120 });
        c.fillStyle = col; c.fillRect(140, y + 4, (x.r.len / mx) * 300, rh - 8); tx(c, nfK(x.r.len), 446, y + rh / 2, { s: 13, c: "#334155" }); });
      tx(c, "Урт, км (саарал — ай сав тодорхойгүй)", 18, 488, { s: 13, w: 600, c: "#64748b" });
      if (st.bas) { const ms = BAS.map((b) => sum(b.polys.map(polyArea))), tot = sum(ms) || 1;
        tx(c, BAS.map((b, n) => `${BSH[b.k].split(" ")[0]} ${nf(ms[n] / tot * 100, 1)} % (албан ${b.pct})`).join(" · "), 18, 516, { s: 13, c: "#0f172a", max: 470 }); }
      const x0 = 520, y0 = 70, w0 = 490, h0 = 300, mxq = Math.max(...o.reg) * o.Q * 1.12, bw = w0 / 12; box(c, x0, y0, w0, h0, "#ffffff");
      o.reg.forEach((v, mm) => { const hh = v * o.Q / mxq * h0; if (ICE[mm] >= 1) { c.fillStyle = "#e0f2fe"; c.fillRect(x0 + mm * bw, y0, bw, h0); }
        c.fillStyle = mm === m ? "#f59e0b" : "#3b82f6"; c.fillRect(x0 + mm * bw + 5, y0 + h0 - hh, bw - 10, hh); tx(c, String(mm + 1), x0 + (mm + 0.5) * bw, y0 + h0 + 14, { s: 13, c: "#475569", a: "center" }); });
      tx(c, "Q, м³/с · цэнхэр дэвсгэр — мөсөн бүрхүүл", x0, y0 - 10, { s: 13, c: "#334155" });
      const ln = (t, y, col = "#0f172a") => tx(c, t, x0, y, { s: 15, c: col, max: w0 });
      ln(`Урт: албан ${nfK(o.r.len)} км · зураг дээр ${nfK(o.lm)} км · шулуун ${nfK(o.dl)} км`, 404); ln(`Гогцоолол (урт / шулуун зай): ${nf(o.r.len / (o.dl || 1), 2)}`, 428);
      ln(`Q = ${nf(o.Q, 1)} м³/с · A = ${nfK(o.A)} км² · урсацын үе ${nf(o.h, 0)} мм · модуль ${nf(o.mod, 2)} л/с·км²`, 452);
      ln(known(q) ? `Ай сав: ${BSH[o.r.basin]} — ${RMOUTH[o.r.basin]}` : "Ай сав: ? — урсгалын чиглэлийг ажиглаж таамаглаад «Гол бүртгэх»", 476, known(q) ? BCOL[o.r.basin] : "#64748b");
      ln(`${MON(m)}: Q ≈ ${nf(o.Q * o.reg[m], 1)} м³/с · ${ICE[m] >= 1 ? "мөсөн бүрхүүлтэй" : ICE[m] > 0 ? "мөс хайлах/хөлдөх үе" : "чөлөөт урсгал"}`, 500, "#334155");
    });
  }
  function rec() {
    const q = ri(), o = info[q], g = GV.indexOf(P.guess), first = !known(q), okg = GV[g] === o.r.basin;
    X.row([o.r.name, g > 0 ? `${BSH[GV[g]].split(" ")[0]} ${ok(okg)}` : "—", BSH[o.r.basin], nfK(o.r.len), nfK(o.lm), nf(o.r.len / (o.dl || 1), 2), nf(o.Q, 1), nf(o.h, 0), nf(o.A / 1000, 1)]);
    if (first) { st.log.push([q, Math.max(0, g)]); if (st.log.length > 40) st.log.shift(); }
    X.note(`${o.r.name}: ${BSH[o.r.basin]} ай сав${g > 0 ? (okg ? " — таамаг зөв ✓" : " — таамаг буруу ✗") : ""}`, g > 0 && !okg); X.step(3); upd();
  }
  function basArea() { const ms = BAS.map((b) => sum(b.polys.map(polyArea))), tot = sum(ms) || 1;
    BAS.forEach((b, n) => X.row([`Ай сав: ${BSH[b.k]}`, "—", `${nf(ms[n] / tot * 100, 1)} % (албан ${b.pct} %)`, "—", "—", "—", "—", "—", nf(ms[n] / 1000, 0)]));
    st.bas = 1; X.note("Ай савын талбайг хил, хагалбарын шугамаас (бөмбөрцөг дээр) хэмжив"); X.step(4); drawBoard(); }
  function score() {
    const rs = [...new Set(st.log.map((e) => e[0]))], bs = new Set(rs.map((q) => RV[q].basin)), cg = st.log.filter((e) => e[1] > 0 && GV[e[1]] === RV[e[0]].basin).length;
    const lg = RV.reduce((b, r, q) => (r.len > RV[b].len ? q : b), 0), c1 = rs.length >= 6, c2 = bs.size >= 3, c3 = cg >= 5, c4 = !!(st.mv[0] && st.mv[1]), c5 = rs.includes(lg), c6 = !!st.bas;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 10 : 0) + (c5 ? 10 : 0) + (c6 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${rs.length} гол бүртгэсэн (≥ 6, 20)<br>${ok(c2)} 3 их ай савын гол бүгд орсон (15)` +
      `<br>${ok(c3)} Ай савыг анх удаа зөв таамагласан: ${cg} (≥ 5, 25)<br>${ok(c4)} Мөстэй өвлийн ба зуны үерийн урсгалыг харьцуулсан (10)` +
      `<br>${ok(c5)} Хамгийн урт гол — ${RV[lg].name} (${nfK(RV[lg].len)} км) бүртгэгдсэн (10)<br>${ok(c6)} Ай савын талбайг хэмжсэн (20)` +
      "<br>Лавлах: Монгол орны нутгийн ≈ 20.6 % Хойд мөсөн далай, 13.4 % Номхон далай, 66 % Төв Азийн гадагш урсгалгүй ай савд хамаарна; " +
      "гадаргын усны жилийн урсацын ихэнх нь хойд, баруун уулсаас (Хангай, Хэнтий, Хөвсгөл, Алтай) бүрэлдэнэ. Голын урт, зарцуулга — ойролцоо утга.");
    X.step(5);
  }
  return {
    title: "Монгол орны гол мөрөн: 3 их ай сав, голын урт, урсац",
    goal: "18 голын урсгалын чиглэлийг 3D рельеф дээр ажиглаж аль <b>их ай сав</b>-д (Хойд мөсөн далай, Номхон далай, Төв Азийн гадагш урсгалгүй) хамаарахыг таамаглаж шалгах; " +
      "<b>голын урт</b>-ыг зураг дээр хэмжиж албан утга, шулуун зайтай харьцуулах (гогцоолол); <b>зарцуулга, урсацын үе</b>, улирлын явц (мөс, үер)-ыг харьцуулах; ай савын талбайг хэмжих.",
    kit: ["Монгол орны 3D рельеф ба 18 голын сүлжээ", "Урсгалын чиглэлийн бөөмс (сараар)", "Ай савын хагалбарын шугам (бүдүүвч)", "Голын уртын хэмжүүр (бөмбөрцөг дээрх зай)",
      "Зарцуулгын жилийн явц (сургалтын горим)", "Ай савын талбайн хэмжүүр"],
    theory: "<b>Ай сав</b> — гол, түүний цутгалуудын ус цуглуулах талбай; хоорондоо <b>хагалбар</b>-аар (нуруу, өндөрлөг) тусгаарлагдана. Монголын гурван их ай сав: " +
      "Хойд мөсөн далайн (Сэлэнгэ, Орхон, Туул, Эг, Идэр … → Байгал → Енисей), Номхон далайн (Хэрлэн, Онон, Халх → Амар), Төв Азийн гадагш урсгалгүй (Ховд, Завхан, Тэс, " +
      "Байдраг, Туйн → Их нууруудын болон Нууруудын хөндийн нуур).<br><b>Зарцуулга</b> Q (м³/с) — хөндлөн огтлолоор нэгж хугацаанд урсах усны эзэлхүүн; <b>урсацын үе</b> " +
      "h = Q·t / A (мм/жил); <b>урсацын модуль</b> M = Q / A (л/с·км²). <b>Гогцоолол</b> = голын урт / эх ба амсрын шулуун зай. Зураг дээрх урт хялбарчилсан шугамаас тул албан уртаас богино.<br>" +
      "Монголын голууд 11–3-р сард мөсөн бүрхүүлтэй, 4-р сард мөс хайлж, 7–8-р сард борооны үер; Алтайн голууд мөсөн гол, цасны хайлсан усаар 6–7-р сард их урсацтай.",
    safety: "Голыг гатлахдаа гүехэн, урсгал сул газрыг сонгож, аврах хантааз өмс; хаврын мөс хайлалт ба зуны аадрын дараа ус гэнэт нэмэгдэнэ. Мөсөн дээгүүр зөвхөн " +
      "зузааныг (явган хүнд ≥ 10 см, машинд ≥ 25–40 см) шалгасны дараа гар; шар усны (мөсөн доорх ус) бүс, булгийн ойр мөс нимгэн байдаг.",
    steps: ["Гол сонгож (жагсаалт эсвэл рельеф дээр дарж) урсгалын бөөмсийн чиглэлийг ажиглана.", "Ай савыг таамаглан сонгож «Гол бүртгэх» — урт, гогцоолол, зарцуулгыг харьцуулна.",
      "Сарыг 1 (мөс) ба 7 (үер) болгож урсгалыг харьцуулна.", "3 ай савын 6-аас олон гол бүртгэнэ (хамгийн урт голыг оруулна).", "«Ай савын талбай хэмжих» — албан хувьтай харьцуулна.",
      "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "riv", n: "Гол", opts: RV.map((r, q) => [q, r.name]), v: 0 },
      { k: "guess", n: "Ай сав (таны таамаг)", opts: [["none", "— (сонгоогүй)"], ["arctic", "Хойд мөсөн далайн"], ["pacific", "Номхон далайн"], ["inner", "Төв Азийн гадагш урсгалгүй"]], v: "none" },
      { k: "show", n: "Зураглал", opts: [["rel", "Рельеф, голын сүлжээ"], ["basin", "Ай сав, хагалбар"]], v: "rel" },
      { k: "m", n: "Сар (урсгал)", u: "", min: 1, max: 12, step: 1, v: 7 },
    ],
    actions: [{ k: "rec", n: "Гол бүртгэх", icon: "rec", pri: true }, { k: "bas", n: "Ай савын талбай хэмжих", icon: "plus" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сар", y: "Q, м³/с", type: "both", series: [{ n: "Зарцуулга", c: "#2563eb" }, { n: "Сонгосон сар", c: "#f59e0b" }] },
    cols: ["Объект", "Таны таамаг", "Ай сав", "Урт, км", "Зураг дээр, км", "Гогцоолол", "Q, м³/с", "Урсацын үе, мм", "Талбай, мян. км²"],
    view: VIEW(K),
    reset() { st.log = []; st.mv = [0, 0]; st.bas = 0; X.clearRows(); X.result(null); upd(); },
    onParam(k) { if (k === "riv") { upd(); X.step(0); } else if (k === "m") upd(); else if (k === "show") { colors(); paintMap(); drawBoard(); } else if (k === "guess") X.step(1); },
    onAction(k) { if (k === "rec") rec(); else if (k === "bas") basArea(); else if (k === "chk") score(); },
    tick(dt) { dt = clamp(dt, 0, 0.05); const m = mi(), ice = ICE[m];
      for (let i = 0; i < NP; i++) { const o = info[pr[i]], W1 = WP[pr[i]], v = 0.35 * (0.3 + Math.sqrt(o.reg[m])) * (1 - 0.92 * ice) * dt / Math.max(0.5, W1.L);
        ps[i] = (ps[i] + v) % 1; const f = ps[i] * (NS - 1), a = Math.min(NS - 2, Math.floor(f)), u = f - a, p = W1.p;
        PT.set(i, p[a * 3] + (p[a * 3 + 3] - p[a * 3]) * u, p[a * 3 + 1] + (p[a * 3 + 4] - p[a * 3 + 1]) * u + 0.02, p[a * 3 + 2] + (p[a * 3 + 5] - p[a * 3 + 2]) * u); }
      PT.flush(); },
    read: () => { const q = ri(), o = info[q], m = mi();
      return [["Гол", o.r.name], ["Ай сав", known(q) ? BSH[o.r.basin] : "? (бүртгэсний дараа)"], ["Урт (албан)", nfK(o.r.len), "км"], ["Зураг дээрх урт", nfK(o.lm), "км"],
        ["Эх — амсрын шулуун зай", nfK(o.dl), "км"], ["Гогцоолол", nf(o.r.len / (o.dl || 1), 2)], ["Дундаж зарцуулга", nf(o.Q, 1), "м³/с"], [`Зарцуулга (${MON(m)})`, nf(o.Q * o.reg[m], 1), "м³/с"],
        ["Урсацын үе", nf(o.h, 0), "мм/жил"], ["Мөсөн бүрхүүл", ICE[m] >= 1 ? "бүрэн" : ICE[m] > 0 ? "хэсэгчилсэн" : "үгүй"]]; },
    busy: () => false,
    snap: () => pack({ log: st.log, mv: st.mv, bas: st.bas }),
    load(s) {
      if (!s || typeof s !== "object") return;
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((e) => Array.isArray(e) && intIn(e[0], 0, NR - 1, -1) >= 0).map((e) => [e[0], intIn(e[1], 0, 3, 0)]);
      st.mv = Array.isArray(s.mv) ? [s.mv[0] ? 1 : 0, s.mv[1] ? 1 : 0] : [0, 0]; st.bas = s.bas ? 1 : 0; upd();
    },
  };
};

/* ======================= lake — нуур: үүсэл, гүний профиль, давсжилт, түвшин ======================= */
// үүслийн ойролцоо ангилал (сургалтын): tect — тектоник, basin — хотгорын, volc — галт уулын, glac — мөсөн голын, aeol — эолийн/булгийн
const LORIG = { uvs: "basin", hvs: "tect", hus: "basin", khy: "tect", buir: "tect", khar: "basin", achit: "basin", ter: "volc", olg: "basin", orog: "basin", boon: "basin",
  ganga: "aeol", uureg: "tect", airag: "basin", telm: "tect", sang: "tect", khur: "glac" };
const ONAME = { tect: "Тектоник (хагарлын хонхор, рифт)", basin: "Хотгорын (эртний их нуурын үлдэц)", volc: "Галт уулын (лаавын далан)", glac: "Мөсөн голын (морений далан)",
  aeol: "Эолийн, булгийн (манхан хоорондын)" };
const OEXP = { tect: 0.45, basin: 0.8, volc: 0.5, glac: 0.6, aeol: 1 };
M.lake = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnb: SGGeoData алга");
  const MN = D.MN, LK = MN.lakes, NL = LK.length, OK5 = Object.keys(ONAME);
  const st = { seed: seed0(), snd: [], log: [], lv: [0, 0] };   // snd: [li, ax, pos, depth]; log: [li, orig (0–5), salt (0–2), dmax]
  const P = X.p, S = scene(X, K, G, D, { pick: onPickMN, tag: "Монгол орны рельеф — нуур дээр дарж сонгоно" }), BD = board(X, K, G, "Нуур — дарж томоор харах"), ov = ovl(X, K);
  const marks = LK.map((l) => { const [i, j] = S.ij(l.at[0], l.at[1]); return S.T.mark(i, j, "#0ea5e9", 0.7); }), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const boat = K.sculpt("gmnb-boat", (s) => s.box(0.34, 0.05, 0.12, 0, 0, 0, "#f8fafc").box(0.3, 0.02, 0.1, 0, 0.05, 0, "#ef4444").box(0.12, 0.08, 0.09, -0.04, 0.07, 0, "#e2e8f0")
    .cyl(0.006, 0.006, 0.16, 0.08, 0.07, 0, "#334155", { m: 1 }).cyl(0.02, 0.02, 0.04, 0.12, -0.03, 0, "#0f172a"));
  K.root.add(boat); const beam = G.arrow([0, -9, 0], [0, -9, 0.1], "#22d3ee", 0.012), nArr = G.arrow([0, -9, 0], [0, -9, 0.1], "#f8fafc", 0.03), nLb = X.label("Х", [0, 0, 0]);
  let LT = null, L0 = null;   // нуурын загвар: {li, g, dep, inside, sc, cellA, lev[] (эрэмбэлсэн өндөр), w, h, rowC, colD, u, v}
  const W0 = G.low ? 81 : 113, H0 = Math.round((W0 - 1) / 2.1) + 1;
  const li = () => clamp(+P.lake | 0, 0, NL - 1), lvl = () => LK[li()].elev + +P.dh;
  function model(q) {
    const l = LK[q], o = LORIG[l.k] || "basin", lat0 = l.at[1], kx = Math.cos(lat0 * D2R) * KMD;
    let pk = l.poly ? l.poly.map(([lo, la]) => [(lo - l.at[0]) * kx, (la - lat0) * KMD]) : null;
    if (!pk) { const r = Math.sqrt(l.area / Math.PI); pk = Array.from({ length: 32 }, (_, a) => [Math.cos(a / 32 * 6.2832) * r, Math.sin(a / 32 * 6.2832) * r * 0.82]); }
    const mx = avg(pk.map((p) => p[0])), my = avg(pk.map((p) => p[1])); pk = pk.map(([x, y]) => [x - mx, y - my]);
    let sxx = 0, syy = 0, sxy = 0; for (const [x, y] of pk) { sxx += x * x; syy += y * y; sxy += x * y; } const th = 0.5 * Math.atan2(2 * sxy, sxx - syy), u = [Math.cos(th), Math.sin(th)], v = [-u[1], u[0]];
    let a0 = 0, a1 = 0; for (const [x, y] of pk) { a0 = Math.max(a0, Math.abs(x * u[0] + y * u[1])); a1 = Math.max(a1, Math.abs(x * v[0] + y * v[1])); }
    const Ls = Math.max(a0 * 2 * 1.45, a1 * 2 * 1.45 * 2.1, 1.2), cell = Ls / (W0 - 1), Lt = cell * (H0 - 1), w = W0, h = H0, N = w * h, ins = new Uint8Array(N), out = new Uint8Array(N);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s2 = -Ls / 2 + i * cell, t = Lt / 2 - j * cell, x = s2 * u[0] + t * v[0], y = s2 * u[1] + t * v[1], k = j * w + i;
      ins[k] = GK.pip([x, y], pk) ? 1 : 0; out[k] = 1 - ins[k]; }
    const dIn = GK.edt(out, w, h, cell), dOut = GK.edt(ins, w, h, cell), NZ = GK.noise(100 + q), g = GK.grid(w, h, 0, cell * 1000), dep = new Float32Array(N);
    let dmx = 0; for (let k = 0; k < N; k++) if (ins[k]) dmx = Math.max(dmx, dIn.a[k]);
    const rise = o === "tect" ? clamp(l.depth * 3, 120, 900) : { basin: 90, volc: 260, glac: 420, aeol: 22 }[o] || 90, R0 = Math.max(cell * 2, a1 * 0.9);
    let dm2 = 0; for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { const n = NZ.fbm(i / 14, j / 14, { oct: 4 });
      if (ins[k]) { dep[k] = Math.pow(clamp((dIn.a[k] + cell * 0.5) / (dmx + cell * 0.5), 0, 1), OEXP[o] || 0.7) * (1 + 0.08 * n); dm2 = Math.max(dm2, dep[k]); }
      else g.a[k] = l.elev + 1.5 + rise * (1 - Math.exp(-dOut.a[k] / R0)) * (1 + 0.25 * n) + 3 * NZ.n2(i / 4, j / 4); }
    for (let k = 0; k < N; k++) if (ins[k]) { dep[k] = dep[k] / (dm2 || 1) * l.depth; g.a[k] = l.elev - dep[k]; }
    const nIn = sum(ins), cellA = cell * cell, sc = l.area / ((nIn || 1) * cellA), lev = Float32Array.from(g.a).sort();
    let rowC = h >> 1, colD = w >> 1, bd = -1; for (let k = 0; k < N; k++) if (ins[k] && dep[k] > bd) { bd = dep[k]; colD = k % w; }
    return { li: q, o, g, dep, ins, sc, cellA, lev, w, h, cell, rowC, colD, u, v, rise };
  }
  // A(z) — z түвшнээс доош нүдний талбай (км²), V(z) — эзэлхүүн (км³); холбоосыг тооцохгүй (бүдүүвч)
  function hyp(z) { let n = 0, vol = 0; for (const e of L0.lev) { if (e >= z) break; n++; vol += z - e; } return { A: n * L0.cellA * L0.sc, V: vol * L0.cellA * L0.sc / 1000 }; }
  function line() { const ax = P.ax === "cross", n = ax ? L0.h : L0.w, at = (q) => (ax ? q * L0.w + L0.colD : L0.rowC * L0.w + q);
    let a = -1, b = -1; for (let q = 0; q < n; q++) if (L0.ins[at(q)]) { if (a < 0) a = q; b = q; } if (a < 0) { a = 0; b = n - 1; }
    return { ax, a: a - 0.5, b: b + 0.5, n, ij: (f) => (ax ? [L0.colD, f] : [f, L0.rowC]) }; }
  function sound(pos) { const t = line(), f = clamp(lerp(t.a, t.b, pos / 100), 0, t.n - 1), [i, j] = t.ij(f), z = bil(L0.g, i, j), d = Math.max(0, lvl() - z);
    const e = rx(hash(st.seed, L0.li + 1, Math.round(pos * 10) + 1, t.ax ? 2 : 1)).g(), dist = (f - t.a) * L0.cell; return { d: Math.max(0, d * (1 + 0.005 * e) + 0.1 * e), i, j, dist, len: (t.b - t.a) * L0.cell }; }
  const lcol = (z, i, j) => { const o = L0.o, hl = z - LK[L0.li].elev, n = (i * 7 + j * 13) % 9; if (hl < 3) return [214, 200, 160];
    if (o === "volc" && i > L0.w * 0.62) return [70 + n, 64 + n, 60 + n]; if (o === "aeol") return [222 - n * 2, 196 - n, 140];
    if ((o === "tect" || o === "glac") && hl > 40) return hl > L0.rise * 0.75 ? [150, 144, 136] : [46 + n, 92, 54]; return o === "basin" ? [186 - n, 176, 118] : [160, 150, 104]; };
  function buildLake() {
    const q = li(); if (L0?.li === q && LT) return; L0 = model(q); LT?.dispose();
    const sH = SZ / ((L0.w - 1) * L0.cell * 1000), zs = gstats(L0.g), hx = clamp(1.25 / (((zs.max - zs.min) || 1) * sH), 1, 600);
    LT = G.terrain(L0.g, { size: SZ, hx, at: AT, color: lcol, sea: lvl(), lift: 0.06, tag: `${LK[q].name} нуурын ёроолын бүдүүвч загвар (босоо өсгөлт ×${nf(hx, 0)}) — дарж завийг шилжүүлнэ`,
      pick: (i, j) => { if (P.view !== "bath") return; const t = line(), f = t.ax ? j : i; X.setParam("pos", clamp(Math.round((f - t.a) / ((t.b - t.a) || 1) * 50) * 2, 0, 100)); updB(); X.step(1); } });
    LT.hx = hx;
  }
  function onPickMN(lon, lat) { if (P.view !== "mn") return; let b = 0, bd = Infinity; LK.forEach((l, q) => { const d = hav([lon, lat], l.at); if (d < bd) { bd = d; b = q; } });
    if (bd > 150) { X.note("Ойролцоо нуур алга", true); return; } X.setParam("lake", b); full(); X.step(0); }
  const rec0 = (q) => st.log.find((e) => e[0] === q);
  function paintMN() { const q = li(), k = S.k;
    S.paint(null, { lc: (l) => { const r = rec0(LK.indexOf(l)); return r ? (l.salt === "цэвэр" ? "#2563eb" : "#14b8a6") : "#60a5fa"; }, top: (c, M) => {
      LK.forEach((l, n) => { if (n === q || !K.small) S.txt(l.at, l.name, n === q ? 18 : 13, { dy: -16 * k, color: n === q ? "#92400e" : "#0f172a" }); }); } });
    marks.forEach((m, n) => { m.head.material = X.mat(n === q ? "#f59e0b" : rec0(n) ? (LK[n].salt === "цэвэр" ? "#2563eb" : "#14b8a6") : "#0ea5e9"); });
  }
  function setView() { const b = P.view !== "mn"; S.T.g.visible = !b; if (LT) LT.g.visible = b; boat.visible = b; beam.g.visible = b; nArr.g.visible = b; nLb.show(b); }
  function updB() {
    if (P.view === "mn") { const l = LK[li()], [i, j] = S.ij(l.at[0], l.at[1]), a = S.T.c2w(i, j, 0.6); lbl.pos = [a.x, a.y, a.z]; lbl.set(`${l.name}: ${nfK(l.area)} км², ${nf(l.depth, 0)} м`);
      ovSw(ov, K, "Нуурууд", [["Тодорхойгүй", "#60a5fa"], ["Цэнгэг", "#2563eb"], ["Давсархаг", "#14b8a6"]]); drawBoard(); return; }
    LT.sea(lvl()); const s0 = sound(+P.pos), wy = AT[1] + LT.yOf(lvl()), p = LT.c2w(s0.i, s0.j, 0); boat.position.set(p.x, wy + 0.01, p.z);
    boat.rotation.y = P.ax === "cross" ? Math.PI / 2 : 0;
    beam.set([p.x, wy - 0.01, p.z], [p.x, p.y + 0.005, p.z]); const a = LT.c2w(s0.i, s0.j, 0); lbl.pos = [a.x, wy + 0.5, a.z]; lbl.set(`Гүн ${nf(s0.d, 1)} м`);
    const nx = Math.sin(Math.atan2(L0.u[1], L0.u[0])), nz = -Math.cos(Math.atan2(L0.u[1], L0.u[0])), c0 = [AT[0] + SZ / 2 - 0.6, wy + 0.25, AT[2] - LT.D / 2 + 0.6];
    nArr.set(c0, [c0[0] + nx * 0.5, c0[1], c0[2] + nz * 0.5]); nLb.pos = [c0[0] + nx * 0.75, c0[1] + 0.05, c0[2] + nz * 0.75];
    ovBar(ov, K, K.small ? "Гүн, м" : `${LK[li()].name}: гүн, м (түвшин ${+P.dh >= 0 ? "+" : ""}${nf(+P.dh, 1)} м)`, "bathy", 0, LK[li()].depth);
    plots(); drawBoard();
  }
  function plots() { const q = li(), ax = P.ax === "cross" ? 1 : 0, t = line(), L1 = st.snd.filter((r) => r[0] === q && r[1] === ax).sort((a, b) => a[2] - b[2]);
    X.plotSet(0, L1.map((r) => [+((r[2] / 100) * (t.b - t.a) * L0.cell).toFixed(3), -r[3]])); }
  function full() { buildLake(); setView(); if (P.view === "mn") paintMN(); updB(); }
  function drawBoard() {
    const q = li(), l = LK[q], r = rec0(q), h0 = hyp(l.elev), h1 = hyp(lvl()), h2 = hyp(l.elev - 2), ms = st.snd.filter((e) => e[0] === q), md = ms.length ? Math.max(...ms.map((e) => e[3])) : NaN;
    BD.draw(P.view === "mn" ? "Монгол орны томоохон нуурууд" : `${l.name} нуур: гүний профиль, түвшин`, (c, W, H) => {
      if (P.view === "mn") { const L1 = LK.map((x, n) => [x, n]).sort((a, b) => b[0].area - a[0].area), mx = L1[0][0].area;
        L1.forEach(([x, n], k) => { const y = 64 + k * 26.5, rr = rec0(n); tx(c, x.name, 18, y + 13, { s: 15, c: n === q ? "#92400e" : "#0f172a", w: n === q ? 800 : 600, max: 150 });
          c.fillStyle = rr ? (x.salt === "цэвэр" ? "#2563eb" : "#14b8a6") : "#93c5fd"; c.fillRect(175, y + 5, Math.sqrt(x.area / mx) * 330, 16);
          tx(c, `${nfK(x.area)} км² · ${nf(x.depth, 0)} м · ${nfK(x.elev)} м`, 520, y + 13, { s: 14, c: "#334155", max: 300 });
          tx(c, rr ? `${x.salt} · ${ONAME[LORIG[x.k]].split(" (")[0]}` : "?", 1006, y + 13, { s: 13, c: "#475569", a: "right", max: 190 }); });
        tx(c, "Багана — талбайн квадрат язгуур · давсжилт, үүсэл бүртгэсний дараа", 18, 526, { s: 13, w: 600, c: "#64748b" }); return; }
      const ex = 18, ey = 60, ew = 500, eh = 220, L1 = ms.filter((e) => e[1] === (P.ax === "cross" ? 1 : 0)).sort((a, b) => a[2] - b[2]); box(c, ex, ey, ew, eh, "#eff6ff");
      tx(c, `Цуурай хэмжигчийн профиль (${P.ax === "cross" ? "хөндлөн" : "уртааш"}), ${L1.length} цэг`, ex + 8, ey + 14, { s: 14, c: "#1e3a8a" });
      const dm = Math.max(l.depth, 1) * 1.1; c.strokeStyle = "#1d4ed8"; c.lineWidth = 3; c.beginPath();
        L1.forEach((e, n) => { const x = ex + e[2] / 100 * ew, y = ey + 28 + e[3] / dm * (eh - 36); n ? c.lineTo(x, y) : c.moveTo(x, y); });
      c.stroke(); c.fillStyle = "#1d4ed8"; for (const e of L1) { c.beginPath(); c.arc(ex + e[2] / 100 * ew, ey + 28 + e[3] / dm * (eh - 36), 4, 0, 6.29); c.fill(); }
      tx(c, `0 м`, ex + ew - 6, ey + 30, { s: 12, c: "#475569", a: "right" }); tx(c, `${nf(dm, 0)} м`, ex + ew - 6, ey + eh - 10, { s: 12, c: "#475569", a: "right" });
      const hx0 = 18, hy0 = 300, hw = 500, hh = 210, zl = l.elev - l.depth, zh = l.elev + 5, Am = hyp(zh).A || 1; box(c, hx0, hy0, hw, hh, "#ffffff");
      c.strokeStyle = "#0f766e"; c.lineWidth = 3; c.beginPath();
        for (let n = 0; n <= 40; n++) { const z = lerp(zl, zh, n / 40), A = hyp(z).A, x = hx0 + A / Am * hw, y = hy0 + hh - (z - zl) / (zh - zl) * hh; n ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke(); const yl = hy0 + hh - (lvl() - zl) / (zh - zl) * hh; c.strokeStyle = "#2563eb"; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(hx0, yl); c.lineTo(hx0 + hw, yl); c.stroke(); c.setLineDash([]);
      tx(c, "Гипсографын муруй: талбай (→) ба түвшин (↑)", hx0 + 8, hy0 + 14, { s: 14, c: "#0f766e" });
      const x0 = 540; let y = 76; const ln = (t, col = "#0f172a", sz = 16) => { tx(c, t, x0, y, { s: sz, c: col, max: 470 }); y += sz * 1.7; };
      ln(`${l.name}: ${nfK(l.area)} км², гүн ${nf(l.depth, 1)} м, түвшин ${nfK(l.elev)} м`, "#0f172a", 17);
      ln(`Дундаж гүн (V/A): ${nf(h0.V / (h0.A || 1) * 1000, 1)} м · эзэлхүүн ${nf(h0.V, h0.V < 1 ? 3 : 1)} км³`); ln(`Хэмжсэн хамгийн их гүн: ${nf(md, 1)} м (${ms.length} цэг)`, "#1d4ed8");
      ln(`Түвшин ${+P.dh >= 0 ? "+" : ""}${nf(+P.dh, 1)} м → талбай ${nfK(h1.A)} км² (${nf((h1.A / (h0.A || 1) - 1) * 100, 1)} %)`, "#0f766e");
      ln(`эзэлхүүн ${nf(h1.V, h1.V < 1 ? 3 : 1)} км³ (${nf((h1.V / (h0.V || 1) - 1) * 100, 1)} %)`, "#0f766e"); ln(`Түвшин −2 м бол талбай ${nf((h2.A / (h0.A || 1) - 1) * 100, 1)} %`, "#b45309");
      ln(r ? `Үүсэл: ${ONAME[L0.o]}` : "Үүсэл: ? — хэлбэр, гүн, орчноор таамаглана", r ? "#0f172a" : "#64748b", 15);
      ln(r ? `Давсжилт: ${l.salt}` : "Давсжилт: ? — гадагш урсгалтай эсэх, уур амьсгал", r ? "#0f172a" : "#64748b", 15);
      ln(`Загвар уртааш тэнхлэгээр эргүүлсэн (сум — хойд зүг), босоо ×${nf(LT?.hx, 0)}`, "#64748b", 13);
    });
  }
  function rec() {
    const q = li(), l = LK[q], ms = st.snd.filter((e) => e[0] === q), md = ms.length ? Math.max(...ms.map((e) => e[3])) : NaN, h0 = hyp(l.elev), h2 = hyp(l.elev - 2);
    const go = OK5.indexOf(P.orig) + 1, gs = ["fresh", "salt"].indexOf(P.salt) + 1, so = l.salt === "цэвэр" ? 1 : 2, oo = OK5.indexOf(L0.o) + 1;
    X.row([l.name, nfK(l.area), nf(md, 1), nf(l.depth, 1), nf(h0.V / (h0.A || 1) * 1000, 1), nf(h0.V, h0.V < 1 ? 3 : 1), nf((h2.A / (h0.A || 1) - 1) * 100, 1),
      go ? `${ONAME[OK5[go - 1]].split(" (")[0]} ${ok(go === oo)}` : "—", gs ? `${gs === 1 ? "цэвэр" : "давсархаг"} ${ok(gs === so)}` : "—"]);
    if (!rec0(q)) { st.log.push([q, go, gs, Number.isFinite(md) ? +md.toFixed(1) : -1]); if (st.log.length > 30) st.log.shift(); }
    X.note(`${l.name}: ${ONAME[L0.o].split(" (")[0]}, ${l.salt}`); X.step(3); if (P.view === "mn") paintMN(); drawBoard();
  }
  function score() {
    const byA = {}; for (const e of st.snd) (byA[e[0] + "|" + e[1]] ||= []).push(e); const c1 = Object.values(byA).some((a) => a.length >= 8);
    const byL = {}; for (const e of st.snd) byL[e[0]] = Math.max(byL[e[0]] ?? 0, e[3]); const c2 = Object.keys(byL).some((q) => Math.abs(byL[q] - LK[q].depth) <= LK[q].depth * 0.1);
    const c3 = st.log.length >= 4, no = st.log.filter((e) => e[1] > 0 && OK5[e[1] - 1] === LORIG[LK[e[0]].k]).length, ns = st.log.filter((e) => e[2] > 0 && (e[2] === 1) === (LK[e[0]].salt === "цэвэр")).length;
    const c4 = no >= 3, c5 = ns >= 3, c6 = !!(st.lv[0] && st.lv[1]), sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0) + (c6 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг нуурын нэг тэнхлэгт ≥ 8 цэгээр гүн хэмжиж профиль байгуулсан (15)` +
      `<br>${ok(c2)} Хэмжсэн хамгийн их гүн лавлах утгаас ≤ 10 % зөрсөн (15)<br>${ok(c3)} ${st.log.length} нуур бүртгэсэн (≥ 4, 15)` +
      `<br>${ok(c4)} Үүслийг зөв таамагласан: ${no} (≥ 3, 20)<br>${ok(c5)} Давсжилтыг зөв таамагласан: ${ns} (≥ 3, 15)` +
      `<br>${ok(c6)} Гүехэн (< 10 м) ба гүн (> 50 м) нуурт түвшний өөрчлөлтийн нөлөөг харьцуулсан (20)` +
      "<br>Лавлах: Хөвсгөл — 2 760 км², гүн 262 м, Монгол орны цэнгэг усны ≈ 70 %; Увс — хамгийн том (≈ 3 350 км²), давсархаг, гүехэн; Хар-Ус — цэнгэг, гүн ≈ 4.5 м. " +
      "Гадагш урсгалгүй хуурай бүсийн нуурт давс хуримтлагдана; гүехэн нуурын талбай түвшний бага өөрчлөлтөд ихээр багасна.");
    X.step(5);
  }
  return {
    title: "Монгол орны нуур: үүсэл, гүний профиль, давсжилт, түвшний өөрчлөлт",
    goal: "Нуурын ёроолын 3D загвар дээр <b>цуурай хэмжигчтэй завь</b>-аар гүн хэмжиж <b>гүний профиль</b> байгуулах; талбай, гүн, эзэлхүүн, дундаж гүнийг тооцож нууруудыг харьцуулах; " +
      "хэлбэр, гүн, орчноор нь <b>үүсэл</b>-ийг, гадагш урсгалтай эсэх, уур амьсгалаар <b>давсжилт</b>-ыг таамаглаж шалгах; <b>түвшний өөрчлөлт</b> талбай, эзэлхүүнд яаж нөлөөлөхийг хэмжих.",
    kit: ["Монгол орны 3D рельеф, 17 нуур", "Нуурын ёроолын бүдүүвч 3D загвар (бати метр)", "Цуурай хэмжигчтэй завь", "Гипсографын муруй (талбай ~ түвшин)",
      "Түвшний өөрчлөлтийн загвар (−5…+5 м)", "Нуурын лавлах: талбай, гүн, өндөршил"],
    theory: "<b>Цуурай хэмжигч</b>: гүн h = v·t / 2 (цэнгэг усанд дууны хурд v ≈ 1 450 м/с, t — цуурай буцах хугацаа). Профайл — тэнхлэгийн дагуух гүнүүд.<br>" +
      "<b>Үүсэл:</b> тектоник (хагарлын хонхор, рифт — гүн, урт, эгц эрэгтэй: Хөвсгөл нь Байгалийн рифтийн бүсэд), хотгорын (Их нууруудын хотгорын эртний их нуурын " +
      "үлдэц — өргөн, гүехэн), галт уулын (лаавын урсгал хөндийг хаасан: Тэрхийн Цагаан), мөсөн голын (морений далан: Хурган), эолийн, булгийн (манхан хоорондын: Ганга).<br>" +
      "<b>Давсжилт:</b> гадагш урсгалгүй нуурт ууршилт их тул давс хуримтлагдана (Увс, Хяргас, Орог); гол урсан гардаг (Хөвсгөл → Эг) эсвэл цэнгэг голын тэжээлтэй нуур цэнгэг.<br>" +
      "<b>Гипсограф:</b> A(z) — z түвшнээс доош ёроолын талбай, V = ∫A dz. Ёроолын хэлбэр бүдүүвч (эргээс зайгаар), талбай, гүн нь лавлах утгатай тааруулсан — сургалтын загвар.",
    safety: "Нуурт завиар хэмжилт хийхэд аврах хантааз заавал өмс, цаг агаарын мэдээг шалга — Хөвсгөл, Увсад салхи гэнэт хүчтэй давалгаа үүсгэнэ. Хөвсгөлийн мөсөн дээгүүр " +
      "машинаар явах нь амь насанд аюултай (жил бүр осол гардаг); мөсний зузааныг шалгалгүй бүү гар. Давсархаг нуурын ус уух, цайруулалгүй хэрэглэх хориотой.",
    steps: ["Нуур сонгож (Монгол орны харагдацад нуур дээр дарж), ёроолын загварыг харна.", "Завийг (гулсуур эсвэл загвар дээр дарж) 0 → 100 % шилжүүлж «Гүн хэмжих» — 8-аас олон цэг.",
      "Профайлаас хамгийн их гүнийг уншиж, түвшнийг −5…+5 м өөрчилж талбай, эзэлхүүний өөрчлөлтийг харна.", "Үүсэл, давсжилтыг таамаглаад «Нуур бүртгэх» — 4-өөс олон нуур.",
      "Гүехэн (Хар-Ус, Увс) ба гүн (Хөвсгөл, Хяргас) нуурын түвшний мэдрэмжийг харьцуулна.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "lake", n: "Нуур", opts: LK.map((l, q) => [q, l.name]), v: Math.max(0, LK.findIndex((l) => l.k === "hvs")) },
      { k: "view", n: "Харагдац", opts: [["bath", "Нуурын ёроолын загвар"], ["mn", "Монгол орны нуурууд"]], v: "bath" },
      { k: "ax", n: "Профилийн тэнхлэг", opts: [["long", "Уртааш"], ["cross", "Хөндлөн (хамгийн гүн цэгээр)"]], v: "long" },
      { k: "pos", n: "Завины байрлал (эргээс эрэг хүртэл)", u: "%", min: 0, max: 100, step: 2, v: 50 },
      { k: "dh", n: "Түвшний өөрчлөлт", u: "м", min: -5, max: 5, step: 0.5, v: 0 },
      { k: "orig", n: "Үүсэл (таны таамаг)", opts: [["none", "— (сонгоогүй)"]].concat(OK5.map((q) => [q, ONAME[q]])), v: "none" },
      { k: "salt", n: "Давсжилт (таны таамаг)", opts: [["none", "— (сонгоогүй)"], ["fresh", "Цэнгэг"], ["salt", "Давсархаг"]], v: "none" },
    ],
    actions: [{ k: "snd", n: "Гүн хэмжих", icon: "rec", pri: true }, { k: "rec", n: "Нуур бүртгэх", icon: "plus" }, { k: "new", n: "Шинэ хэмжилт (seed)", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай эргээс, км", y: "Гүн (−), м", type: "both", series: [{ n: "Цуурай хэмжигч", c: "#1d4ed8" }] },
    cols: ["Нуур", "Талбай, км²", "Хэмжсэн их гүн, м", "Лавлах гүн, м", "Дундаж гүн, м", "Эзэлхүүн, км³", "−2 м үед талбай, %", "Үүсэл", "Давсжилт"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.snd = []; st.log = []; st.lv = [0, 0]; X.clearRows(); X.result(null); full(); },
    onParam(k) {
      if (k === "lake") { full(); X.step(0); } else if (k === "view") full();
      else if (k === "ax" || k === "pos") { if (P.view === "bath") updB(); X.step(1); }
      else if (k === "dh") { if (+P.dh !== 0) { const d = LK[li()].depth; if (d < 10) st.lv[0] = 1; if (d > 50) st.lv[1] = 1; }
        if (P.view === "bath") updB(); else drawBoard(); X.step(2); if (st.lv[0] && st.lv[1]) X.step(4); }
      else if (k === "orig" || k === "salt") X.step(3);
    },
    onAction(k) {
      if (k === "snd") { if (P.view !== "bath") { X.setParam("view", "bath"); full(); } const s0 = sound(+P.pos), ax = P.ax === "cross" ? 1 : 0, q = li();
        const i0 = st.snd.findIndex((e) => e[0] === q && e[1] === ax && e[2] === +P.pos); if (i0 >= 0) st.snd.splice(i0, 1);
        st.snd.push([q, ax, +P.pos, +s0.d.toFixed(2)]); if (st.snd.length > 120) st.snd.shift(); X.note(`${nf(+P.pos, 0)} %: гүн ${nf(s0.d, 1)} м`); plots(); drawBoard(); X.step(1); }
      else if (k === "rec") rec();
      else if (k === "new") { st.seed = seed0(); st.snd = []; X.plotClear(); drawBoard(); X.note("Шинэ хэмжилтийн цуврал (seed)"); }
      else if (k === "chk") score();
    },
    read: () => { const q = li(), l = LK[q], r = rec0(q);
      if (P.view === "mn") return [["Нуур", l.name], ["Талбай", nfK(l.area), "км²"], ["Хамгийн их гүн", nf(l.depth, 1), "м"], ["Усны түвшин", nfK(l.elev), "м"], ["Бүртгэсэн нуур", String(st.log.length)]];
      const s0 = sound(+P.pos), h0 = hyp(l.elev), h1 = hyp(lvl());
      return [["Нуур", l.name], ["Усны түвшин", `${nfK(lvl())} (${+P.dh >= 0 ? "+" : ""}${nf(+P.dh, 1)})`, "м"], ["Талбай", nfK(h1.A), "км²"], ["Талбайн өөрчлөлт", nf((h1.A / (h0.A || 1) - 1) * 100, 1), "%"],
        ["Эзэлхүүн", nf(h1.V, h1.V < 1 ? 3 : 1), "км³"], ["Завь (эргээс)", nf(s0.dist, 2), "км"], ["Гүн (цуурай хэмжигч)", nf(s0.d, 1), "м"],
        ["Хэмжсэн цэг", String(st.snd.filter((e) => e[0] === q).length)], ["Үүсэл / давсжилт", r ? `${ONAME[L0.o].split(" (")[0]} / ${l.salt}` : "? / ?"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, snd: st.snd, log: st.log, lv: st.lv }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.snd = (Array.isArray(s.snd) ? s.snd.slice(-120) : []).filter((e) => Array.isArray(e) && e.length >= 4 && intIn(e[0], 0, NL - 1, -1) >= 0)
        .map((e) => [e[0], e[1] ? 1 : 0, num(e[2], 0, 100, 50), num(e[3], 0, 400, 0)]);
      st.log = (Array.isArray(s.log) ? s.log.slice(-30) : []).filter((e) => Array.isArray(e) && e.length >= 4 && intIn(e[0], 0, NL - 1, -1) >= 0)
        .map((e) => [e[0], intIn(e[1], 0, 5, 0), intIn(e[2], 0, 2, 0), num(e[3], -1, 400, -1)]);
      st.lv = Array.isArray(s.lv) ? [s.lv[0] ? 1 : 0, s.lv[1] ? 1 : 0] : [0, 0]; full();
    },
  };
};

/* ======================= water — усны баланс P = E + R + ΔS, ай сав, хэрэглээ ======================= */
// гүний усны ашиглалтын нөөц (км³/жил) ба усны хэрэглээ (км³/жил) — ойролцоо, сургалтын
const GWR = { arctic: 4.2, pacific: 1.9, inner: 4.7 }, USE = { 2020: { arctic: 0.26, pacific: 0.05, inner: 0.24 }, 2040: { arctic: 0.45, pacific: 0.1, inner: 0.85 } };
const USEC = [["Мал аж ахуй, усалгаа", 0.44, "#16a34a"], ["Уул уурхай", 0.22, "#b45309"], ["Хот, ахуй", 0.18, "#2563eb"], ["Эрчим хүч", 0.09, "#7c3aed"], ["Үйлдвэр", 0.07, "#64748b"]];
const YRF = { norm: [1, 1, 1], dry: [0.72, 1.06, 0.6], wet: [1.22, 0.96, 1.45] }, YRN = { norm: "Олон жилийн дундаж", dry: "Гантай жил", wet: "Чийглэг жил" };
M.water = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnb: SGGeoData алга");
  const MN = D.MN, C = ccache(D), Y = cyear(C, D), N = C.N, BAS = MN.basins, DMN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MID = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];
  // нүд бүрийн PET (Торнтвейт, өдрийн урт — SGGeoKit.sun) ба ай сав
  const PET = new Float32Array(N).fill(NaN), bOf = new Int8Array(N).fill(-1), DL = new Map(), dl = (lat, m) => { const k = Math.round(lat * 10) * 12 + m; let v = DL.get(k);
    if (v === undefined) { v = sun(lat, MID[m]).dayLen; v = Number.isFinite(v) ? v : 12; DL.set(k, v); } return v; };
  for (let k = 0; k < N; k++) { if (!C.inm[k]) continue; let I = 0; const T = []; for (let m = 0; m < 12; m++) { const t = C.M[m].t[k]; T.push(t); if (t > 0) I += Math.pow(t / 5, 1.514); }
    const a = 6.75e-7 * I ** 3 - 7.71e-5 * I ** 2 + 1.792e-2 * I + 0.49239; let pe = 0;
    if (I > 0) T.forEach((t, m) => { if (t > 0) pe += 16 * Math.pow(10 * t / I, a) * dl(C.lat[k], m) / 12 * DMN[m] / 30; }); PET[k] = pe;
    bOf[k] = BAS.findIndex((b) => b.polys.some((q) => GK.pip([C.lon[k], C.lat[k]], q))); if (bOf[k] < 0) bOf[k] = 2; }
  const budyko = (p, pe) => { if (!(p > 0)) return 0; const f = Math.max(1e-3, pe / p); return p * Math.sqrt(f * Math.tanh(1 / f) * (1 - Math.exp(-f))); };
  const st = { seed: seed0(), log: [], u40: 0 };   // log: [bas (0–2 | 3 = бүгд), yr (0–2), dS (км³)]
  const P = X.p, S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж ай савыг сонгоно" }), BD = board(X, K, G, "Усны баланс — дарж томоор харах"), ov = ovl(X, K);
  const BAT = { arctic: [104.2, 49.4], pacific: [113.6, 47.9], inner: [96.6, 46.2] };
  const tanks = BK.map((b) => { const V = X.vessel("cyl", { r: 0.2, h: 0.95, color: "#3b82f6", level: 0.3, marks: 10 }), p = S.w(BAT[b][0], BAT[b][1], 0); V.g.position.copy(p); K.root.add(V.g);
    X.tag(V.glass, `${BSH[b]} ай савын урсац (мензур)`); return V; });
  const arP = BK.map(() => G.arrow([0, -9, 0], [0, -9, 0.1], "#2563eb", 0.04)), arE = BK.map(() => G.arrow([0, -9, 0], [0, -9, 0.1], "#f97316", 0.04));
  const cl = G.cloud(3, { spread: 4, y: 3 }), tl = BK.map(() => X.label("", [0, 0, 0]));
  const NPT = G.low ? 150 : 320, PT = G.parts(NPT, { size: 0.06, color: "#60a5fa" }), pk = new Float32Array(NPT * 5), RV = rx(8080);
  const CA = new Map();
  const yrf = (yr) => { const f = YRF[yr] || YRF.norm; if (yr === "norm") return f; const R = rx(hash(st.seed, yr === "dry" ? 1 : 2)); return [f[0] * (1 + 0.04 * R.g()), f[1], f[2] * (1 + 0.06 * R.g())]; };
  function calc(yr = P.yr) {
    yr = YRF[yr] ? yr : "norm"; const key = yr + "|" + st.seed; let c1 = CA.get(key); if (c1) return c1; const [fp, fe, fr] = yrf(yr), Rr = rx(hash(st.seed, 9));
    const cell = { P: new Float32Array(N).fill(NaN), E: new Float32Array(N).fill(NaN), R: new Float32Array(N).fill(NaN), AI: new Float32Array(N).fill(NaN) }, bas = BK.map(() => ({ P: 0, E: 0, Rn: 0, A: 0 }));
    for (let k = 0; k < N; k++) { if (!C.inm[k]) continue; const p0 = Y.pY[k], p = p0 * fp, pe = PET[k] * fe, e = budyko(p, pe), en = budyko(p0, PET[k]), A = C.ar[k], b = bas[bOf[k]];
      cell.P[k] = p; cell.E[k] = e; cell.R[k] = p - e; cell.AI[k] = pe / (p || 1); b.P += p * A; b.E += e * A; b.Rn += (p0 - en) * A; b.A += A; }
    const out = bas.map((b, n) => { const P1 = b.P / 1e6, E1 = b.E / 1e6, R1 = b.Rn / 1e6 * fr * (yr === "norm" ? 1 + 0.05 * Rr.g() : 1), dS = P1 - E1 - R1;
      return { k: BK[n], A: b.A, P: P1, E: E1, R: R1, dS, Pm: b.P / b.A, Em: b.E / b.A, Rm: R1 * 1e6 / b.A }; });
    const tot = { k: "all", A: sum(out.map((o) => o.A)), P: sum(out.map((o) => o.P)), E: sum(out.map((o) => o.E)), R: sum(out.map((o) => o.R)), dS: sum(out.map((o) => o.dS)) };
    tot.Pm = tot.P * 1e6 / tot.A; tot.Em = tot.E * 1e6 / tot.A; tot.Rm = tot.R * 1e6 / tot.A; out.push(tot);
    if (CA.size > 5) CA.clear(); c1 = { key, cell, bas: out }; CA.set(key, c1); return c1;
  }
  const bi = () => (P.bas === "all" ? 3 : Math.max(0, BK.indexOf(P.bas)));
  const useOf = (k) => (k === "all" ? sum(BK.map((q) => USE[P.use][q])) : USE[P.use][k]), resOf = (k, R) => (k === "all" ? sum(BK.map((q) => GWR[q])) : GWR[k]) + 0.3 * R;
  function onPick(lon, lat) { const q = BAS.findIndex((b) => b.polys.some((p) => GK.pip([lon, lat], p))); X.setParam("bas", BK[q < 0 ? 2 : q]); upd(); X.step(0); }
  const LAY = { P: ["Хур тунадас P, мм", "prec", 40, 420], E: ["Ууршилт E, мм", "heat", 40, 320], R: ["Урсац R = P − E, мм", "viridis", 0, 80], AI: ["Хуурайшлын индекс PET/P", "heat", 1, 6] };
  function paintMap() {
    const c0 = calc(), [nm, cm, lo, hi] = LAY[P.lay] || LAY.R, a = c0.cell[P.lay] || c0.cell.R, sb = P.bas, k = S.k;
    S.paint((c, M) => M.raster(cgrid(C, a), cm, 1, { min: lo, max: hi, smooth: true }), { rw: () => 1.8, top: (c, M) => {
      for (const b of BAS) for (const q of b.polys) M.poly(q, null, sb === b.k || sb === "all" ? "#0f172a" : "rgba(15,23,42,.45)", (sb === b.k ? 4 : 2.2) * k);
      c0.bas.slice(0, 3).forEach((o) => S.txt([BAT[o.k][0], BAT[o.k][1] - 0.9], `${BSH[o.k].split(" ")[0]}: R ${nf(o.Rm, 0)} мм`, 17, { color: "#0f172a" })); } });
    ovBar(ov, K, K.small ? nm.split(" ")[0] : `${nm} — ${YRN[P.yr]}`, cm, lo, hi);
  }
  function scene3() {
    const c0 = calc(), mx = Math.max(...c0.bas.slice(0, 3).map((o) => o.R)) || 1, sel = bi();
    c0.bas.slice(0, 3).forEach((o, n) => { tanks[n].setLevel(clamp(o.R / mx * 0.85, 0.03, 0.9)); const g0 = S.w(BAT[o.k][0] + 1.1, BAT[o.k][1], 0.05), hp = clamp(o.Pm / 300, 0.2, 1.4), he = clamp(o.Em / 300, 0.2, 1.4);
      arP[n].set([g0.x, g0.y + hp + 0.3, g0.z], [g0.x, g0.y + 0.15, g0.z]); arE[n].set([g0.x + 0.28, g0.y + 0.15, g0.z], [g0.x + 0.28, g0.y + he + 0.3, g0.z]);
      const t = tanks[n].g.position; tl[n].pos = [t.x, t.y + 1.25, t.z]; tl[n].set(`${BSH[o.k].split(" ")[0]}: P ${nf(o.P, 0)} · E ${nf(o.E, 0)} · R ${nf(o.R, 1)} км³`);
      tl[n].show(!K.small || n === sel || sel === 3); cl.set(n, g0.x + 0.15, g0.y + 1.45, g0.z, 0.42 + 0.3 * clamp(o.Pm / 300, 0, 1)); });
    for (let i = 0; i < NPT; i++) { const n = i % 3, o = c0.bas[n], g0 = S.w(BAT[o.k][0] + 1.1, BAT[o.k][1], 0.05), up = i % 2 === 1;
      pk.set([g0.x + (up ? 0.28 : 0) + (RV() - 0.5) * 0.5, g0.y + RV() * 1.8, g0.z + (RV() - 0.5) * 0.4, up ? 1 : -1, g0.y], i * 5); PT.col(i, up ? "#fdba74" : "#60a5fa"); }
  }
  function upd() { paintMap(); scene3(); const c0 = calc(), o = c0.bas[bi()];
    X.bars([["P", +o.P.toFixed(2), "#3b82f6"], ["E", +o.E.toFixed(2), "#f97316"], ["R", +o.R.toFixed(2), "#0d9488"], ["ΔS", +o.dS.toFixed(2), "#a855f7"]]); drawBoard(); }
  function drawBoard() {
    const c0 = calc(), o = c0.bas[bi()];
    BD.draw(`Усны баланс P = E + R + ΔS — ${YRN[P.yr]} (км³/жил)`, (c, W, H) => {
      const cols = ["Ай сав", "P", "E", "R", "ΔS", "E/P", "R/P", "мм: P / R"], rows = c0.bas.map((b) => [b.k === "all" ? "Монгол орон" : BSH[b.k].split(" ")[0], nf(b.P, 1), nf(b.E, 1), nf(b.R, 2),
        `${b.dS >= 0 ? "+" : ""}${nf(b.dS, 2)}`, `${nf(b.E / (b.P || 1) * 100, 0)} %`, `${nf(b.R / (b.P || 1) * 100, 1)} %`, `${nf(b.Pm, 0)} / ${nf(b.Rm, 0)}`]);
      KIT.table(c, 14, 58, 640, 40, cols, rows, { s: 15, cw: [1.6, 0.8, 0.8, 0.8, 0.9, 0.8, 0.8, 1.2], hl: bi() });
      const x0 = 14, y0 = 280, w0 = 640, sc = w0 / Math.max(1, o.P) * 0.95; let x = x0; tx(c, `${rows[bi()][0]}: P = E + R + ΔS`, x0, y0, { s: 16, c: "#0f172a" });
      c.fillStyle = "#3b82f6"; c.fillRect(x0, y0 + 16, o.P * sc, 26); tx(c, `P ${nf(o.P, 1)}`, x0 + 8, y0 + 29, { s: 14, c: "#ffffff" });
      for (const [v, col, t] of [[o.E, "#f97316", "E"], [o.R, "#0d9488", "R"], [Math.abs(o.dS), "#a855f7", "|ΔS|"]]) { const w1 = v * sc; c.fillStyle = col; c.fillRect(x, y0 + 50, w1, 26);
        if (w1 > 40) tx(c, `${t} ${nf(v, 1)}`, x + 6, y0 + 63, { s: 13, c: "#ffffff" }); x += w1; }
      tx(c, o.dS < 0 ? "ΔS < 0: нөөц (нуур, гүний ус, цэвдэг) багасав" : "ΔS ≥ 0: нөөц нэмэгдэв / тэнцвэртэй", x0, y0 + 98, { s: 14, c: o.dS < 0 ? "#b91c1c" : "#166534" });
      const yy = 420; tx(c, `Хэрэглээ ${P.use}: ашиглах нөөцийн ачаалал (хэрэглээ / (гүний ус + 0.3·R))`, x0, yy, { s: 14, c: "#0f172a", max: w0 });
      c0.bas.slice(0, 3).forEach((b, n) => { const u = useOf(b.k), r = resOf(b.k, b.R), pc = u / (r || 1) * 100, y = yy + 22 + n * 30; tx(c, BSH[b.k].split(" ")[0], x0, y + 9, { s: 14, c: "#334155", max: 120 });
        c.fillStyle = pc > 8 ? "#dc2626" : pc > 4 ? "#f59e0b" : "#16a34a"; c.fillRect(x0 + 130, y, Math.min(400, pc * 30), 18);
          tx(c, `${nf(u, 2)} км³ · ${nf(pc, 1)} %`, x0 + 140 + Math.min(400, pc * 30), y + 9, { s: 13, c: "#334155" }); });
      box(c, 672, 58, 340, 470, "#f1f5f9"); tx(c, "Усны хэрэглээ салбараар (2020, ойролцоо)", 686, 80, { s: 15, c: "#1e3a8a", max: 316 });
      KIT.bars(c, 686, 96, 312, 170, USEC.map(([n, v, col]) => [n, v * 100, col, `${nf(v * 100, 0)} %`]), { s: 13, max: 50, lw: 0.5 });
      let y = 300; const ln = (t, col = "#334155", sz = 14) => { tx(c, t, 686, y, { s: sz, c: col, max: 316 }); y += sz * 1.7; };
      ln(`E — Будыкогийн муруй, PET — Торнтвейт`, "#0f172a"); ln(`E/P = √(φ·th(1/φ)·(1 − e^(−φ))), φ = PET/P`); ln(`Гүний усны нөөц: ${nf(sum(Object.values(GWR)), 1)} км³/жил (ойролцоо)`);
      ln(`Хэрэглээ ${P.use}: ${nf(useOf("all"), 2)} км³/жил`); ln("Нуур, мөсөн голын нөөц (статик) — ≈ 500 + 63 км³", "#64748b", 13); ln("Баланс ойролцоо, сургалтын загвар", "#64748b", 13);
    });
  }
  function score() {
    const n0 = new Set(st.log.filter((e) => e[1] === 0 && e[0] < 3).map((e) => e[0])), c1 = n0.size >= 3;
    const c2 = [0, 1, 2, 3].some((b) => st.log.some((e) => e[0] === b && e[1] === 1) && st.log.some((e) => e[0] === b && e[1] === 2));
    const cN = calc("norm"), nat = cN.bas[3].E / cN.bas[3].P * 100, c3 = Math.abs(+P.estE - nat) <= 5, cn = cN.bas.slice(0, 3).reduce((a, q) => (q.Rm > a.Rm ? q : a)).k;
    const ld = (q) => USE[2040][q] / resOf(q, cN.bas[BK.indexOf(q)].R), c4 = P.rmax === cn, s40 = BK.reduce((a, q) => (ld(q) > ld(a) ? q : a), "arctic");
    const c5 = !!st.u40 && P.stress === s40, c6 = st.log.some((e) => e[1] === 1 && e[2] < 0), sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 3 ай савын олон жилийн дундаж балансыг бүртгэсэн (20)<br>${ok(c2)} Нэг ай савд гантай ба чийглэг жилийг харьцуулсан (15)` +
      `<br>${ok(c3)} Ууршилтын хувь: таны ${nf(+P.estE, 0)} %, загвар ${nf(nat, 1)} % (±5, 20)<br>${ok(c4)} Урсацын үе хамгийн их ай сав — ${BSH[cn]} (15)` +
      `<br>${ok(c5)} 2040 онд ачаалал хамгийн их ай сав — ${BSH[s40]} (2040 хувилбарыг харсан байх, 15)<br>${ok(c6)} Гантай жилд ΔS < 0 (нөөц хорогдох)-г бүртгэсэн (15)` +
      "<br>Лавлах: Монгол орны жилийн хур ≈ 360 км³ (≈ 230 мм), түүний ≈ 90 % ууршина; гадаргын усны жилийн урсац ≈ 34.6 км³, гүний усны ашиглалтын нөөц ≈ 10.8 км³/жил, " +
      "нийт хэрэглээ ≈ 0.5–0.6 км³/жил (ойролцоо). Загвар: PET — Торнтвейт, E — Будыко.");
    X.step(5);
  }
  return {
    title: "Монгол орны усны нөөц: баланс P = E + R + ΔS, ай сав, хэрэглээ",
    goal: "Ай сав бүрийн жилийн <b>усны баланс</b>-ыг хур тунадас P, ууршилт E, урсац R, нөөцийн өөрчлөлт ΔS-ээр тооцож (км³ ба мм), <b>гантай ба чийглэг жил</b>-ийг харьцуулах; " +
      "ууршилтын хувийг таамаглаж шалгах; гадаргын ба гүний усны нөөцийг <b>хэрэглээ</b>-тэй харьцуулан 2040 оны ачааллыг үнэлэх.",
    kit: ["Монгол орны 3D рельеф, 3 их ай сав", "Хур, температурын тор (96 × 46)", "PET — Торнтвейтийн арга (өдрийн уртын засвартай)", "Будыкогийн муруй (ууршилт)",
      "Урсацын мензур (ай сав бүрд)", "Усны хэрэглээ ба гүний усны нөөц (ойролцоо)"],
    theory: "<b>Усны баланс</b> (ай савд, жилээр): P = E + R + ΔS. P — хур тунадас, E — нийт ууршилт (гадаргын ба ургамлын), R — гол мөрний урсац (ай савын гарц), ΔS — " +
      "нуур, гүний ус, хөрс, цас-мөс, цэвдгийн нөөцийн өөрчлөлт (олон жилээр ≈ 0).<br><b>Торнтвейт:</b> PET<sub>m</sub> = 16·(10·T<sub>m</sub>/I)<sup>a</sup>·(N/12)·(d/30) мм, " +
      "I = Σ(T<sub>m</sub>/5)<sup>1.514</sup>, N — өдрийн урт. <b>Будыко:</b> E/P = √(φ·tanh(1/φ)·(1 − e<sup>−φ</sup>)), φ = PET/P (хуурайшлын индекс) — хуурай бүсэд E ≈ P.<br>" +
      "Гантай жилд P буурч E нь P-д ойртох тул гол мөрөн нөөцөөсөө (гүний ус, нуур) тэжээгдэж ΔS < 0; чийглэг жилд нөөц нөхөгдөнө. <b>Ачаалал</b> = хэрэглээ / ашиглах боломжит нөөц.<br>" +
      "Үзүүлэлтүүд ойролцоо (сургалтын): ажиглагдсан урсац = загварын урсац × жилийн коэффициент (seed).",
    safety: "Хээрийн гидрологийн хэмжилтэд: гүний худаг, уурхайн ус, давсархаг нуурын усыг шинжилгээгүй бүү уу; хаврын үерийн үед гүүр, гарамгүй газраар бүү гатал. " +
      "Цөлийн бүсэд хүн бүр хоногт 4–6 л ус авч яв.",
    steps: ["Ай сав сонгож (рельеф дээр дарж) P, E, R, ΔS-ийг самбар ба графикаас уншина.", "Олон жилийн дундаж жилд 3 ай савын балансыг «Баланс бүртгэх».",
      "Нэг ай савд гантай, чийглэг жилийг сонгож бүртгэнэ — ΔS-ийн тэмдгийг тайлбарлана.", "Ууршилтын хувийг таамаглаж, урсацын үе хамгийн их ай савыг сонгоно.",
      "Хэрэглээг 2040 болгож, ачаалал хамгийн их ай савыг сонгоно.", "«Дүгнэлт» — оноо ба лавлах утга."],
    params: [
      { k: "bas", n: "Ай сав", opts: [["all", "Монгол орон (бүгд)"]].concat(BK.map((q) => [q, BSH[q]])), v: "all" },
      { k: "yr", n: "Жил", opts: Object.keys(YRN).map((q) => [q, YRN[q]]), v: "norm" },
      { k: "lay", n: "Зураглал", opts: Object.keys(LAY).map((q) => [q, LAY[q][0]]), v: "R" },
      { k: "use", n: "Усны хэрэглээ", opts: [[2020, "2020 он (ойролцоо)"], [2040, "2040 он (хувилбар)"]], v: 2020 },
      { k: "estE", n: "Хурын ууршдаг хувь (таны таамаг)", u: "%", min: 50, max: 100, step: 1, v: 70 },
      { k: "rmax", n: "Урсацын үе хамгийн их ай сав (таны дүгнэлт)", opts: [["none", "— (сонгоогүй)"]].concat(BK.map((q) => [q, BSH[q]])), v: "none" },
      { k: "stress", n: "2040 онд ачаалал хамгийн их ай сав", opts: [["none", "— (сонгоогүй)"]].concat(BK.map((q) => [q, BSH[q]])), v: "none" },
    ],
    actions: [{ k: "rec", n: "Баланс бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ жил (seed)", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Балансын бүрэлдэхүүн", y: "км³/жил", type: "line", series: [] },
    cols: ["Ай сав", "Жил", "P, км³", "E, км³", "R, км³", "ΔS, км³", "E/P, %", "R/P, %", "Хэрэглээ / нөөц, %"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.u40 = +P.use === 2040 ? 1 : 0; CA.clear(); X.clearRows(); X.result(null); upd(); },
    onParam(k) {
      if (k === "bas") { upd(); X.step(0); } else if (k === "yr") { upd(); X.step(2); } else if (k === "lay") paintMap();
      else if (k === "use") { if (+P.use === 2040) st.u40 = 1; drawBoard(); X.step(4); } else if (k === "estE" || k === "rmax") X.step(3); else if (k === "stress") X.step(4);
    },
    onAction(k) {
      if (k === "rec") { const c0 = calc(), b = bi(), o = c0.bas[b], u = useOf(o.k), r = resOf(o.k, o.R);
        X.row([b === 3 ? "Монгол орон" : BSH[o.k], YRN[P.yr], nf(o.P, 1), nf(o.E, 1), nf(o.R, 2), nf(o.dS, 2), nf(o.E / (o.P || 1) * 100, 1), nf(o.R / (o.P || 1) * 100, 1), nf(u / (r || 1) * 100, 1)]);
        st.log.push([b, Object.keys(YRN).indexOf(P.yr), +o.dS.toFixed(3)]); if (st.log.length > 40) st.log.shift(); X.note(`Бүртгэв: ΔS = ${nf(o.dS, 2)} км³`); X.step(1); }
      else if (k === "new") { st.seed = seed0(); CA.clear(); upd(); X.note("Шинэ гидрологийн жил (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05);
      for (let i = 0; i < NPT; i++) { const q = i * 5, up = pk[q + 3] > 0; let y = pk[q + 1] + (up ? 0.5 : -1.6) * dt;
        if (up && y > pk[q + 4] + 1.8) y = pk[q + 4] + 0.1; if (!up && y < pk[q + 4] + 0.05) y = pk[q + 4] + 1.8;
        pk[q + 1] = y; PT.set(i, pk[q], y, pk[q + 2]); } PT.flush(); },
    read: () => { const c0 = calc(), o = c0.bas[bi()], u = useOf(o.k), r = resOf(o.k, o.R);
      return [["Ай сав", bi() === 3 ? "Монгол орон" : BSH[o.k]], ["Жил", YRN[P.yr]], ["Хур тунадас P", `${nf(o.P, 1)} (${nf(o.Pm, 0)} мм)`, "км³"], ["Ууршилт E", nf(o.E, 1), "км³"],
        ["Урсац R", `${nf(o.R, 2)} (${nf(o.Rm, 1)} мм)`, "км³"], ["Нөөцийн өөрчлөлт ΔS", nf(o.dS, 2), "км³"], ["E/P", nf(o.E / (o.P || 1) * 100, 1), "%"], ["R/P", nf(o.R / (o.P || 1) * 100, 1), "%"],
        [`Хэрэглээ (${P.use})`, nf(u, 2), "км³"], ["Ачаалал", nf(u / (r || 1) * 100, 1), "%"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, u40: st.u40 }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; CA.clear();
      st.log = (Array.isArray(s.log) ? s.log.slice(-40) : []).filter((e) => Array.isArray(e) && e.length >= 3).map((e) => [intIn(e[0], 0, 3, 3), intIn(e[1], 0, 2, 0), num(e[2], -500, 500, 0)]);
      st.u40 = s.u40 ? 1 : 0; upd();
    },
  };
};

/* ======================= hazard — зуд, ган, шороон шуурга, үер, түймэр ======================= */
// эрсдэлийн сургалтын индекс (0…1): R = S (нүдний мэдрэмж, байнгын) × F (улирлын хүчин зүйл, сар) × Y (энэ жилийн бүсийн нөхцөл, seed)
const HZK = ["dzud", "drought", "dust", "flood", "fire"], HZN = { dzud: "Зуд", drought: "Ган", dust: "Шороон шуурга", flood: "Үер", fire: "Хээр, ойн түймэр" };
const HZF = { dzud: [1, 1, 0.85, 0.45, 0.05, 0, 0, 0, 0, 0.05, 0.4, 0.75], drought: [0, 0, 0, 0.15, 0.55, 0.9, 1, 0.75, 0.3, 0, 0, 0],
  dust: [0.05, 0.1, 0.55, 1, 0.9, 0.45, 0.2, 0.15, 0.2, 0.3, 0.2, 0.05], flood: [0, 0, 0.05, 0.25, 0.3, 0.55, 1, 0.9, 0.35, 0.05, 0, 0],
  fire: [0, 0.05, 0.55, 1, 0.75, 0.25, 0.05, 0.05, 0.3, 0.55, 0.2, 0] };
const HZR = ["баруун", "хангай", "төв", "зүүн", "говь"], HZA = ["sn", "tw", "rn", "wd"];
const HZC = [[0.2, "Бага", "#a3e635"], [0.4, "Дунд", "#facc15"], [0.6, "Өндөр", "#f97316"], [2, "Маш өндөр", "#dc2626"]];
const hzCls = (r) => HZC.find((q) => r < q[0]) || HZC[3];
const ZGRAZ = { steppe: 1, fsteppe: 0.9, dsteppe: 0.9, desert: 0.6, alpine: 0.8, taiga: 0.35 }, ZDUST = { desert: 1, dsteppe: 0.8, steppe: 0.4, fsteppe: 0.12, taiga: 0.03, alpine: 0.15 };
const ZFIRE = { taiga: 1, fsteppe: 0.85, steppe: 0.55, alpine: 0.25, dsteppe: 0.2, desert: 0.03 };
// c = {t1, t7 (°C), pY, pW (мм: жил, 11–3-р сар), z (м), zk (байгалийн бүс), dr (голоос, км), lon}
function hzSus(h, c) {
  if (h === "dzud") return 0.85 * (ZGRAZ[c.zk] ?? 0.8) * Math.max(0.55 * sstep(-8, -26, c.t1) + 0.45 * sstep(6, 30, c.pW), 0.55 * sstep(12, 3, c.pW) * sstep(-6, -16, c.t1));
  if (h === "drought") return (c.zk === "taiga" ? 0.5 : 1) * (0.5 * sstep(400, 110, c.pY) + 0.3 * sstep(14, 24, c.t7));
  if (h === "dust") return 0.6 * (ZDUST[c.zk] ?? 0.3) + 0.3 * sstep(260, 90, c.pY);
  if (h === "flood") return 0.5 * Math.exp(-c.dr / 35) + 0.3 * sstep(150, 420, c.pY) + 0.2 * sstep(1200, 2400, c.z) * sstep(120, 300, c.pY);
  const zf = ZFIRE[c.zk] ?? 0.3; return clamp(0.65 * zf + 0.35 * sstep(106, 114, c.lon) * (c.zk === "steppe" || c.zk === "fsteppe" ? 1 : 0.3), 0, 1);
}
// a = {sn (өвлийн цас), tw (өвлийн T), rn (зуны хур), wd (хаврын салхи)} — σ нэгжээр
function hzY(h, a) {
  const v = h === "dzud" ? 1 + 0.22 * a.sn - 0.18 * a.tw - 0.2 * a.rn : h === "drought" ? 1 - 0.3 * a.rn + 0.08 * a.tw : h === "dust" ? 1 + 0.25 * a.wd - 0.1 * a.sn - 0.08 * a.rn
    : h === "flood" ? 1 + 0.32 * a.rn + 0.05 * a.sn : 1 + 0.15 * a.wd - 0.18 * a.sn - 0.12 * a.rn;
  return clamp(v, 0.35, 1.9);
}
function hzYear(seed) { const R = rx(hash(seed, "hz")), g = HZA.map(() => R.g());
  return HZR.map(() => { const o = {}; HZA.forEach((q, n) => { o[q] = +clamp(0.65 * g[n] + 0.75 * R.g(), -2.2, 2.2).toFixed(1); }); return o; }); }
const segKm = (x, y, a, b, cl) => { const ax = (a[0] - x) * cl, ay = a[1] - y, bx = (b[0] - x) * cl, by = b[1] - y, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
  const t = L2 > 0 ? clamp(-(ax * dx + ay * dy) / L2, 0, 1) : 0; return Math.hypot(ax + t * dx, ay + t * dy) * KMD; };
const regRule = (lon, lat) => (lon < 96.5 ? "баруун" : lat < 45.3 ? "говь" : lon > 110.5 ? "зүүн" : lon < 104 ? "хангай" : "төв");
function hzBase(C, D, Y) {
  if (C.HZ) return C.HZ; const MN = D.MN, N = C.N, S = HZK.map(() => new Float32Array(N).fill(NaN)), ai = new Int8Array(N).fill(-1), rg = new Int8Array(N).fill(0), segs = [];
  for (const r of MN.rivers) for (let q = 1; q < r.line.length; q++) segs.push([r.line[q - 1], r.line[q]]);
  for (let k = 0; k < N; k++) { if (!C.inm[k]) continue; const lon = C.lon[k], lat = C.lat[k], cl = Math.cos(lat * D2R); let dr = 1e9;
    for (const [a, b] of segs) { const d = segKm(lon, lat, a, b, cl); if (d < dr) dr = d; }
    const A = MN.aimagAt(lon, lat), c = { t1: Y.t1[k], t7: Y.t7[k], pY: Y.pY[k], pW: Y.pW[k], z: C.z[k] === C.z[k] ? C.z[k] : 1500, zk: MN.zoneAt(lon, lat)?.k || "steppe", dr, lon };
    HZK.forEach((h, q) => { S[q][k] = hzSus(h, c); }); ai[k] = A ? MN.aimag.indexOf(A) : -1; rg[k] = Math.max(0, HZR.indexOf(A?.region || regRule(lon, lat))); }
  return (C.HZ = { S, ai, rg });
}
// эрсдэлийн тор ба улсын/аймгийн дүн: {r, mean, hi (≥ 0.4 нутгийн %), am[22] (аймгийн дундаж)}
function hzRisk(C, B, q, m, A, nA) {
  const h = HZK[q], f = HZF[h][m], yf = A.map((a) => hzY(h, a)), S = B.S[q], r = new Float32Array(C.N).fill(NaN), as = new Float64Array(nA), aw = new Float64Array(nA);
  let s = 0, w = 0, hi = 0;
  for (let k = 0; k < C.N; k++) { if (!C.inm[k]) continue; const v = clamp(S[k] * f * yf[B.rg[k]], 0, 1), a = C.ar[k]; r[k] = v; s += v * a; w += a; if (v >= 0.4) hi += a;
    const i = B.ai[k]; if (i >= 0) { as[i] += v * a; aw[i] += a; } }
  return { r, mean: w ? s / w : 0, hi: w ? hi / w * 100 : 0, am: Array.from(as, (v, i) => (aw[i] > 0 ? v / aw[i] : NaN)) };
}
const HZRAMP = [[0, "#ecfccb"], [0.2, "#fde047"], [0.4, "#fb923c"], [0.6, "#dc2626"], [1, "#7f1d1d"]].map(([t, c]) => [t, h2r(c)]);
const hzRgb = (v) => { v = clamp(v, 0, 1); let i = 0; while (i < HZRAMP.length - 2 && v > HZRAMP[i + 1][0]) i++; const [t0, a] = HZRAMP[i], [t1, b] = HZRAMP[i + 1], u = (v - t0) / (t1 - t0);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
const hzHex = (v) => r2h(hzRgb(v)), HZRC = (v) => hzRgb(v);
const HZPC = { dzud: ["#ffffff", "#c7d2fe"], drought: ["#d97706", "#fbbf24"], dust: ["#c8a165", "#a16207"], flood: ["#3b82f6", "#93c5fd"], fire: ["#f97316", "#facc15", "#78716c"] };
const HZAL = { none: "— (шийдээгүй)", low: "Бага (ногоон)", mid: "Дунд (шар)", high: "Өндөр (улаан)" }, hzLv = (s) => (s < 25 ? "low" : s < 45 ? "mid" : "high");
M.hazard = (X, K, B, G, D) => {
  if (!D) throw new Error("gmnb: SGGeoData алга");
  const MN = D.MN, C = ccache(D), Y = cyear(C, D), HB = hzBase(C, D, Y), NA = MN.aimag.length, ACN = new Int32Array(NA);
  for (let k = 0; k < C.N; k++) if (HB.ai[k] >= 0) ACN[HB.ai[k]]++;
  const st = { seed: seed0(), cal: [], pr: [] };   // cal: [гамшиг, сар, дундаж×100]; pr: [аймаг, гамшиг, сар, эрсдэл×100, lon, lat]
  const P = X.p, S = scene(X, K, G, D, { pick: onPick, tag: "Монгол орны рельеф — дарж цэгийн эрсдэлийг хэмжинэ" }), BD = board(X, K, G, "Гамшгийн хуанли ба эрсдэл — дарж томоор харах");
  const ov = ovl(X, K), RC = new Map(); let A = hzYear(st.seed);
  const qi = () => Math.max(0, HZK.indexOf(P.hz)), mi = () => clamp(Math.round(+P.m || 1), 1, 12) - 1, anm = (i) => (i >= 0 && MN.aimag[i] ? MN.aimag[i].name : "—");
  const risk = (q = qi(), m = mi()) => { const key = q * 12 + m; let o = RC.get(key); if (!o) { o = hzRisk(C, HB, q, m, A, NA); RC.set(key, o); } return o; };
  const rank = (o) => o.am.map((v, i) => [v, i]).filter((x) => x[0] === x[0] && ACN[x[1]] >= 20).sort((a, b) => b[0] - a[0]);
  const calOf = (q, m) => { const e = st.cal.find((x) => x[0] === q && x[1] === m); return e ? e[2] : null; };
  // 3D: хатгуур (цэг), бөөм (цас, бороо, тоос, утаа), дөл, үүл
  const pinR = K.inst(K.rodGeo(), 10, { shadow: false }), pinB = K.inst(K.ballGeo(), 10, { glow: true }), pLb = X.label("", [0, -9, 0]);
  for (let i = 0; i < 10; i++) pinR.color(i, "#334155");
  const NF = 24, FL = K.inst(K.geo("gmnb-cone", () => new TH.ConeGeometry(1, 1, 7).translate(0, 0.5, 0)), NF, { glow: true }), fl = new Float32Array(NF * 4);
  const NPT = G.low ? 160 : 360, PT = G.parts(NPT, { size: 0.07 }), pk = new Float32Array(NPT * 6), RV = rx(4242), cl = G.cloud(4, { spread: 4, y: 3 });
  let EM = [], act = 0, tt = 0;
  function onPick(lon, lat) {
    const bb = C.bb, x = clamp(Math.floor((lon - bb[0]) / (bb[2] - bb[0]) * C.w), 0, C.w - 1), y = clamp(Math.floor((bb[3] - lat) / (bb[3] - bb[1]) * C.h), 0, C.h - 1);
    let k = y * C.w + x; if (!C.inm[k]) { const n = N8.map(([a, b]) => (y + b) * C.w + x + a).find((q) => q >= 0 && q < C.N && C.inm[q]); if (n === undefined) return; k = n; }
    const o = risk(), r = o.r[k], A0 = MN.aimagAt(lon, lat), ai = A0 ? MN.aimag.indexOf(A0) : HB.ai[k], e = [ai, qi(), mi(), Math.round(r * 100), +lon.toFixed(2), +lat.toFixed(2)];
    st.pr.push(e); if (st.pr.length > 30) st.pr.shift(); pins();
    X.row(["Цэг", HZN[P.hz], MON(mi()), anm(ai), nf(r, 2), "—", hzCls(r)[1]]); X.note(`${anm(ai)}: ${HZN[P.hz]} — ${nf(r, 2)} (${hzCls(r)[1].toLowerCase()})`); drawBoard(); X.step(2);
  }
  function pins() {
    const L = st.pr.slice(-10); for (let i = 0; i < 10; i++) { const e = L[i]; if (!e) { pinR.hide(i); pinB.hide(i); continue; }
      const p = S.w(e[4], e[5], 0.02); pinR.seg(i, [p.x, p.y, p.z], [p.x, p.y + 0.42, p.z], 0.012); pinB.set(i, p.x, p.y + 0.44, p.z, 0.05); pinB.color(i, hzHex(e[3] / 100)); }
    const e = L[L.length - 1]; if (!e) { pLb.show(false); return; } const p = S.w(e[4], e[5], 0.02); pLb.pos = [p.x, p.y + 0.68, p.z];
    pLb.set(`${anm(e[0])}: ${nf(e[3] / 100, 2)}`); pLb.show(true);
  }
  const yGrid = (q) => { const h = HZK[q], yf = A.map((a) => hzY(h, a)), g = new Float32Array(C.N).fill(NaN); for (let k = 0; k < C.N; k++) if (C.inm[k]) g[k] = yf[HB.rg[k]]; return g; };
  function paintMap() {
    const q = qi(), o = risk(), lay = P.lay, src = lay === "sus" ? HB.S[q] : lay === "yr" ? yGrid(q) : o.r, fl1 = P.hz === "flood";
    S.paint((c, M) => (lay === "yr" ? M.raster(cgrid(C, src), "temp", 1, { min: 0.4, max: 1.6, smooth: true }) : M.raster(cgrid(C, src), HZRC, 1, { smooth: true })),
      { rw: () => (fl1 ? 2.8 : 1.6), rc: () => (fl1 ? "#1d4ed8" : "rgba(29,78,216,.55)"), lc: () => "rgba(59,130,246,.8)", top: () => {
        if (lay !== "yr") rank(lay === "sus" ? { am: susAm(q) } : o).slice(0, 3).forEach(([, i], n) => S.txt(MN.aimag[i].at, `${n + 1}. ${MN.aimag[i].name}`, 19, { color: "#0f172a" }));
        else A.forEach((a, n) => { const at = REGAT[n]; S.txt(at, `${HZR[n]}: ×${nf(hzY(P.hz, a), 2)}`, 18, { color: "#0f172a" }); }); } });
    if (lay === "yr") ovBar(ov, K, K.small ? "Жилийн нөхцөл Y" : `Энэ жилийн нөхцөл Y (×) — ${HZN[P.hz]}`, "temp", 0.4, 1.6);
    else ovSw(ov, K, lay === "sus" ? `Мэдрэмж S — ${HZN[P.hz]}` : `Эрсдэл — ${HZN[P.hz]}, ${MON(mi())}`, HZC.map((c, n) => [c[1], hzHex([0.1, 0.3, 0.5, 0.8][n])]));
  }
  const REGAT = [[91.5, 47.6], [99.6, 47.9], [106.2, 47.2], [113.5, 47.6], [103.5, 43.6]];
  const susAm = (q) => { const s = new Float64Array(NA), w = new Float64Array(NA); for (let k = 0; k < C.N; k++) { const i = HB.ai[k]; if (i < 0) continue; s[i] += HB.S[q][k] * C.ar[k]; w[i] += C.ar[k]; }
    return Array.from(s, (v, i) => (w[i] > 0 ? v / w[i] : NaN)); };
  // бөөм: [x0, y0, z0, t, L, ph]
  function spawn(i, R, t0) {
    const e = EM[Math.floor(R() * EM.length)], q = i * 6, h = P.hz, j = 0.13; pk[q] = e[0] + (R() - 0.5) * j; pk[q + 1] = e[1]; pk[q + 2] = e[2] + (R() - 0.5) * j; pk[q + 5] = R();
    const Lf = h === "dzud" ? 4 : h === "flood" ? 0.75 : h === "dust" ? 1.4 : h === "drought" ? 2.4 : pk[q + 5] > 0.7 ? 2.6 : 1.3; pk[q + 4] = Lf; pk[q + 3] = t0 ? R() * Lf : 0;
    const cs = HZPC[h]; PT.col(i, h === "fire" ? (pk[q + 5] > 0.7 ? cs[2] : cs[pk[q + 5] > 0.35 ? 1 : 0]) : cs[pk[q + 5] > 0.5 ? 1 : 0]);
  }
  function emit() {
    const o = risk(), h = P.hz, idx = []; for (let k = 0; k < C.N; k++) if (o.r[k] >= 0.3) idx.push(k); idx.sort((a, b) => o.r[b] - o.r[a]);
    EM = idx.slice(0, 90).map((k) => { const p = S.w(C.lon[k], C.lat[k], 0.04); return [p.x, p.y, p.z, o.r[k]]; });
    act = EM.length ? Math.round(NPT * clamp(0.25 + EM.length / 120, 0.25, 1)) : 0; const R = rx(hash(st.seed, qi(), mi()));
    PT.g.material.size = h === "dust" ? 0.09 : h === "flood" ? 0.05 : h === "drought" ? 0.05 : h === "dzud" ? 0.085 : 0.07;
    for (let i = 0; i < NPT; i++) { if (i < act) spawn(i, R, true); else PT.hide(i); } PT.flush();
    for (let i = 0; i < NF; i++) { const e = EM[i]; if (h !== "fire" || !e) { FL.hide(i); fl[i * 4 + 3] = 0; continue; }
      fl.set([e[0] + (R() - 0.5) * 0.1, e[1] - 0.02, e[2] + (R() - 0.5) * 0.1, 0.5 + e[3]], i * 4); FL.color(i, R() < 0.5 ? "#f97316" : "#facc15"); }
    for (let i = 0; i < 4; i++) { const e = EM[Math.floor(i * EM.length / 4)]; if (!e || !(h === "dzud" || h === "flood")) cl.hide(i); else cl.set(i, e[0], e[1] + 0.85, e[2], 0.28 + 0.22 * e[3]); }
    tick0(0);
  }
  function tick0(dt) {
    tt += dt; const h = P.hz;
    for (let i = 0; i < act; i++) { const q = i * 6; let t = pk[q + 3] + dt; if (t >= pk[q + 4]) { spawn(i, RV, false); t = 0; } pk[q + 3] = t; const x0 = pk[q], y0 = pk[q + 1], z0 = pk[q + 2], ph = pk[q + 5];
      if (h === "dzud") PT.set(i, x0 + 0.05 * Math.sin(tt * 1.6 + ph * 6.28), y0 + 0.8 - 0.2 * t, z0);
      else if (h === "flood") PT.set(i, x0, y0 + 1.45 - 1.9 * t, z0);
      else if (h === "dust") PT.set(i, x0 + 0.9 * t, y0 + 0.05 + 0.3 * ph + 0.04 * Math.sin(tt * 3 + ph * 9), z0 + 0.12 * t);
      else if (h === "drought") PT.set(i, x0 + 0.02 * Math.sin(tt * 4 + ph * 9), y0 + 0.25 * t, z0);
      else PT.set(i, x0 + 0.04 * Math.sin(tt * 5 + ph * 9) + (ph > 0.7 ? 0.12 * t : 0), y0 + (ph > 0.7 ? 0.35 : 0.5) * t, z0); }
    if (act) PT.flush();
    if (h === "fire") for (let i = 0; i < NF; i++) { const q = i * 4, s = fl[q + 3]; if (!s) continue; const f = 1 + 0.18 * Math.sin(tt * 11 + i * 1.7);
      FL.set(i, fl[q], fl[q + 1], fl[q + 2], 0.045 * s, 0.2 * s * f, 0.045 * s, i); }
  }
  function upd() { paintMap(); emit(); const q = qi(), m = mi();
    X.chartCfg({ series: [{ n: `${HZN[P.hz]} — улсын дундаж`, c: "#dc2626" }, { n: "Сонгосон сар", c: "#0f172a" }] });
    X.plotSet(0, HZF[P.hz].map((_, mm) => [mm + 1, +risk(q, mm).mean.toFixed(3)])); X.plotSet(1, [[m + 1, +risk(q, m).mean.toFixed(3)]]); drawBoard(); }
  function drawBoard() {
    const q = qi(), m = mi(), o = risk(), rk = rank(o);
    BD.draw(`${HZN[P.hz]}, ${MON(m)}: дундаж ${nf(o.mean, 2)}, өндөр эрсдэлтэй ${nf(o.hi, 0)} %`, (c) => {
      const x0 = 14, y0 = 96, lw = 140, cw = 37, ch = 30;   // зүүн дээд буланг тайлбарын цонх халхалдаг
      tx(c, "Улирлын хуанли — улсын дундаж эрсдэл × 100 (бүртгэсэн сар)", x0, y0, { s: 15, c: "#0f172a", max: lw + 12 * cw });
      for (let mm = 0; mm < 12; mm++) tx(c, String(mm + 1), x0 + lw + mm * cw + cw / 2, y0 + 22, { s: 13, c: "#475569", a: "center" });
      HZK.forEach((h, r) => { const y = y0 + 34 + r * ch; tx(c, HZN[h], x0, y + ch / 2, { s: 14, c: r === q ? "#0f172a" : "#64748b", w: r === q ? 800 : 600, max: lw - 8 });
        for (let mm = 0; mm < 12; mm++) { const e = calOf(r, mm), x = x0 + lw + mm * cw; c.fillStyle = e == null ? "#e2e8f0" : hzHex(e / 70); c.fillRect(x + 1, y + 1, cw - 2, ch - 2);
          if (e != null) tx(c, String(e), x + cw / 2, y + ch / 2, { s: 12, c: e > 40 ? "#ffffff" : "#0f172a", a: "center" }); } });
      c.strokeStyle = "#0f172a"; c.lineWidth = 2.5; c.strokeRect(x0 + lw + m * cw + 1, y0 + 35 + q * ch, cw - 2, ch - 2);
      const pk1 = HZK.map((h, r) => { const v = st.cal.filter((e) => e[0] === r); if (v.length < 6) return null; const b = v.reduce((a, e) => (e[2] > a[2] ? e : a)); return `${HZN[h]} — ${b[1] + 1}`; }).filter(Boolean);
      tx(c, pk1.length ? `Оргил сар: ${pk1.join(" · ")}` : "Оргил сарыг олохын тулд гамшиг бүрийн ≥ 6 сарыг бүртгэ", x0, y0 + 34 + 5 * ch + 18, { s: 13, c: "#334155", max: lw + 12 * cw });
      const ty = y0 + 34 + 5 * ch + 44; tx(c, "Энэ жилийн нөхцөл (seed) — бүсийн хэвийнээс хазайлт", x0, ty, { s: 15, c: "#0f172a", max: 590 });
      const sg = (v, d, u) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${nf(Math.abs(v), d)}${u}`;
      const rows = A.map((a, n) => [HZR[n], `${nf(100 + 30 * a.sn, 0)} %`, sg(2.5 * a.tw, 1, " °C"), `${nf(100 + 25 * a.rn, 0)} %`, sg(1.5 * a.wd, 1, " м/с"), `×${nf(hzY(P.hz, a), 2)}`]);
      KIT.table(c, x0, ty + 14, 590, 29, ["Бүс", "Өвлийн цас", "Өвлийн T", "Зуны хур", "Хаврын салхи", `Y: ${HZN[P.hz]}`], rows, { s: 13, cw: [1, 1.05, 1, 1, 1.15, 1.25],
        hl: (k, i) => { if (!i) return null; const a = A[k],
          v = i === 1 ? a.sn : i === 2 ? -a.tw : i === 3 ? -a.rn : i === 4 ? a.wd : (hzY(P.hz, a) - 1) * 4; return v > 0.8 ? "#fecaca" : v < -0.8 ? "#bbf7d0" : null; } });
      const rx0 = 624, rw = 386; box(c, rx0 - 8, 54, rw + 16, 492, "#f1f5f9"); tx(c, `Аймгийн дундаж эрсдэл — ${HZN[P.hz]}, ${MON(m)}`, rx0, 76, { s: 15, c: "#1e3a8a", max: rw });
      if (rk.length && rk[0][0] > 0.005) KIT.bars(c, rx0, 88, rw, 224, rk.slice(0, 8).map(([v, i]) => [MN.aimag[i].name, +(v * 100).toFixed(1), hzHex(v), nf(v, 2)]), { s: 13, max: 100, lw: 0.38 });
      else tx(c, "Энэ сард эрсдэл бараг байхгүй (F ≈ 0)", rx0, 150, { s: 15, c: "#64748b", max: rw });
      let y = 336; const ln = (t, col = "#334155", sz = 14) => { tx(c, t, rx0, y, { s: sz, c: col, max: rw }); y += sz * 1.65; };
      ln("Зудын сэрэмжлүүлэг (1-р сарын зураглалаар)", "#0f172a", 15); ln("≥ 0.4 эрсдэлтэй нутаг: < 25 % бага · 25–45 % дунд · ≥ 45 % өндөр", "#475569", 13);
      ln(`Таны шийдвэр: ${HZAL[P.alert] || "—"} · аймаг: ${P.top === "none" ? "—" : (MN.aimag.find((a) => a.k === P.top) || {}).name || "—"}`, "#1e3a8a");
      y += 6; ln(`Цэгүүд (${st.pr.length}):`, "#0f172a");
      for (const e of st.pr.slice(-4).reverse()) ln(`${anm(e[0])} — ${HZN[HZK[e[1]]]}, ${e[2] + 1}-р сар: ${nf(e[3] / 100, 2)} (${hzCls(e[3] / 100)[1].toLowerCase()})`, "#334155", 13);
    });
  }
  function recCal(q, m, row = true) {
    const o = risk(q, m), v = Math.round(o.mean * 100), i = st.cal.findIndex((e) => e[0] === q && e[1] === m); if (i >= 0) st.cal[i][2] = v; else st.cal.push([q, m, v]);
    if (row) X.row(["Хуанли", HZN[HZK[q]], MON(m), "Монгол орон", nf(o.mean, 2), nf(o.hi, 1), hzCls(o.mean)[1]]);
  }
  function score() {
    const c1 = st.cal.length >= 36, pa = new Set(st.pr.filter((e) => e[0] >= 0).map((e) => e[0])), c2 = pa.size >= 5, hh = new Set(st.pr.filter((e) => e[3] >= 40).map((e) => e[1])), c3 = hh.size >= 3;
    const dz = risk(0, 0), lv = hzLv(dz.hi), c4 = P.alert === lv, t3 = rank(dz).slice(0, 3).map((x) => x[1]), ta = MN.aimag.findIndex((a) => a.k === P.top), c5 = t3.includes(ta);
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 25 : 0) + (c5 ? 25 : 0);
    const pkm = HZK.map((h, q) => { let b = 0; for (let m = 1; m < 12; m++) if (risk(q, m).mean > risk(q, b).mean) b = m; return `${HZN[h]} — ${b + 1}-р сар`; }).join(", ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хуанлийн ≥ 36 нүд бүртгэсэн: ${st.cal.length} (20)<br>${ok(c2)} ≥ 5 аймагт цэгийн эрсдэл хэмжсэн: ${pa.size} (15)` +
      `<br>${ok(c3)} ≥ 3 гамшигт өндөр (≥ 0.4) эрсдэлтэй цэг олсон: ${hh.size} (15)<br>${ok(c4)} Зудын сэрэмжлүүлэг: таны «${HZAL[P.alert] || "—"}», загвар «${HZAL[lv]}» ` +
      `(1-р сард ≥ 0.4 эрсдэлтэй нутаг ${nf(dz.hi, 1)} %, 25)<br>${ok(c5)} Зудын эрсдэл хамгийн өндөр 3 аймаг: ${t3.map(anm).join(", ")} — таны сонголт ${anm(ta)} (25)` +
      `<br>Загварын оргил сар (улсын дундаж): ${pkm}.<br>Лавлах (ойролцоо): 2009–2010 оны зудаар ≈ 10 сая мал хорогдсон; шороон шуургын ≈ 70 % нь 3–5-р сард; ` +
      "түймрийн ихэнх нь хавар (3–5) ба намар (9–10) Хэнтий, Дорнод, Сэлэнгэ, Төвд; үер 7–8-р сард аадар бороогоор. Эрсдэлийн индекс — сургалтын загвар.");
    X.step(5);
  }
  return {
    title: "Монгол орны байгалийн гамшиг: зуд, ган, шороон шуурга, үер, түймэр",
    goal: "Гамшиг бүрийн <b>улирлын хуанли</b>-г сар бүрийн эрсдэлийн зураглалаас бүтээж, <b>бүс нутгийн эрсдэл</b>-ийг аймгаар харьцуулах; энэ жилийн нөхцөлөөр " +
      "(seed: цас, хүйтэн, зуны хур, салхи) 1-р сарын <b>зудын сэрэмжлүүлгийн түвшин</b> ба хамгийн эрсдэлтэй аймгийг тогтоох.",
    kit: ["Монгол орны 3D рельеф, аймгийн хил", "Уур амьсгалын тор (96 × 46): 1, 7-р сарын T, жилийн ба өвлийн хур", "Байгалийн бүс, гол мөрний сүлжээ",
      "Эрсдэлийн индекс R = S × F × Y (сургалтын)", "Цэгийн хатгуур (рельеф дээр дарж)", "Гамшгийн хуанлийн самбар"],
    theory: "<b>Зуд</b> — өвлийн цас, хүйтэн, бэлчээрийн гачигдлаас малын олноор хорогдох үзэгдэл: цагаан (их цас), хар (цасгүй, усгүй), төмөр (мөсөн бүрхүүл), " +
      "хүйтэн, хавсарсан; өмнөх зуны ган зудын эрсдэлийг нэмэгдүүлнэ. <b>Ган</b> — 5–8-р сард хур тунадас хэвийнээс 40–50 % дутаж, бэлчээрийн ургац буурах. " +
      "<b>Шороон шуурга</b> — хаврын (3–5) хүчтэй салхи (> 12–15 м/с), цасгүй хуурай хөрстэй говь, цөлөрхөг хээрт. <b>Үер</b> — 7–8-р сарын аадар (уулын хоолой, сайр), " +
      "хаврын мөсний түгжрэл. <b>Түймэр</b> — хавар ба намар хуурай өвс, ой, салхи; ихэнх нь хүний буруутай.<br><b>Загвар:</b> R = S·F·Y, S — нүдний мэдрэмж " +
      "(T, хур, бүс, голоос зай), F — улирлын хүчин зүйл (0–1), Y — бүсийн энэ жилийн нөхцөл (0.35–1.9). Ангилал: &lt; 0.2 бага, 0.2–0.4 дунд, 0.4–0.6 өндөр, " +
      "≥ 0.6 маш өндөр.<br><b>Сэрэмжлүүлгийн дүрэм (сургалтын):</b> 1-р сард зудын эрсдэл ≥ 0.4 нутаг &lt; 25 % — бага, 25–45 % — дунд, ≥ 45 % — өндөр. Индекс ойролцоо.",
    safety: "Шороон шуурганд гадуур бүү яв, нүд амаа хамгаалж, малаа хашаанд оруул; аадар бороонд сайр, голын хөндийд бүү буудалла; ойд гал түлэхгүй, " +
      "түймэр харвал 101 / 105-д мэдэгд. Зудын үед өвс тэжээл, түлшээ урьдчилан бэлтгэ.",
    steps: ["Гамшиг, сарыг сонгож эрсдэлийн зургийг уншина (R = S × F × Y).", "«Сарыг бүртгэх» / «12 сар бүртгэх»-ээр хуанли бүтээж оргил сарыг тодорхойлно.",
      "Рельеф дээр дарж ≥ 5 аймагт цэгийн эрсдэлийг хэмжинэ.", "«Энэ жилийн нөхцөл»-ийг (самбар, Y зураглал) судалж 1-р сарын зудын зураглалыг уншина.",
      "Зудын сэрэмжлүүлгийн түвшин ба хамгийн эрсдэлтэй аймгийг сонгоно.", "«Дүгнэлт» — оноо ба лавлах."],
    params: [
      { k: "hz", n: "Гамшиг", opts: HZK.map((h) => [h, HZN[h]]), v: "dzud" },
      { k: "m", n: "Сар", u: "сар", min: 1, max: 12, step: 1, v: 1 },
      { k: "lay", n: "Зураглал", opts: [["risk", "Эрсдэл R = S × F × Y"], ["sus", "Мэдрэмж S (байнгын)"], ["yr", "Энэ жилийн нөхцөл Y"]], v: "risk" },
      { k: "alert", n: "Зудын сэрэмжлүүлэг (таны шийдвэр)", opts: Object.keys(HZAL).map((k) => [k, HZAL[k]]), v: "none" },
      { k: "top", n: "Зудын эрсдэл хамгийн өндөр аймаг (1-р сар)", opts: [["none", "— (сонгоогүй)"]].concat(MN.aimag.map((a) => [a.k, a.name])), v: "none" },
    ],
    actions: [{ k: "rec", n: "Сарыг бүртгэх", icon: "rec", pri: true }, { k: "cal", n: "12 сар бүртгэх", icon: "board" }, { k: "new", n: "Шинэ жил (seed)", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сар", y: "Эрсдэлийн индекс (улсын дундаж)", type: "both", series: [{ n: "Гамшиг", c: "#dc2626" }, { n: "Сонгосон сар", c: "#0f172a" }] },
    cols: ["Бүртгэл", "Гамшиг", "Сар", "Газар", "Эрсдэл", "≥ 0.4 нутаг, %", "Ангилал"],
    view: VIEW(K),
    reset() { st.seed = seed0(); A = hzYear(st.seed); RC.clear(); st.cal = []; st.pr = []; X.clearRows(); X.result(null); pins(); upd(); },
    onParam(k) {
      if (k === "hz" || k === "m") { upd(); X.step(0); } else if (k === "lay") { paintMap(); X.step(P.lay === "yr" ? 3 : 0); }
      else if (k === "alert" || k === "top") { drawBoard(); X.step(4); }
    },
    onAction(k) {
      if (k === "rec") { recCal(qi(), mi()); drawBoard(); X.note(`Хуанлид бүртгэв: ${HZN[P.hz]}, ${MON(mi())}`); X.step(1); }
      else if (k === "cal") { for (let m = 0; m < 12; m++) recCal(qi(), m); drawBoard(); X.note(`${HZN[P.hz]}: 12 сарыг бүртгэв`); X.step(1); }
      else if (k === "new") { st.seed = seed0(); A = hzYear(st.seed); RC.clear(); upd(); X.note("Шинэ жилийн нөхцөл (seed) — хуанлийн утга өмнөх жилийнх хэвээр"); X.step(3); }
      else if (k === "chk") score();
    },
    tick(dt) { tick0(clamp(dt, 0, 0.05)); },
    read: () => { const o = risk(), t = rank(o)[0], e = st.pr[st.pr.length - 1];
      return [["Гамшиг", HZN[P.hz]], ["Сар", MON(mi())], ["Улсын дундаж эрсдэл", nf(o.mean, 2)], ["Өндөр эрсдэлтэй нутаг (≥ 0.4)", nf(o.hi, 1), "%"],
        ["Хамгийн эрсдэлтэй аймаг", t && t[0] > 0.005 ? `${anm(t[1])} (${nf(t[0], 2)})` : "—"],
        ["Сүүлийн цэг", e ? `${anm(e[0])}: ${HZN[HZK[e[1]]]}, ${e[2] + 1}-р сар — ${nf(e[3] / 100, 2)}` : "—"], ["Хуанлийн нүд", `${st.cal.length} / 60`],
        ["Цэг хэмжсэн аймаг", String(new Set(st.pr.filter((x) => x[0] >= 0).map((x) => x[0])).size)]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, cal: st.cal, pr: st.pr }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; A = hzYear(st.seed); RC.clear(); const seen = new Set();
      st.cal = (Array.isArray(s.cal) ? s.cal.slice(0, 60) : []).filter((e) => Array.isArray(e) && e.length >= 3).map((e) => [intIn(e[0], 0, 4, 0), intIn(e[1], 0, 11, 0), intIn(e[2], 0, 100, 0)])
        .filter((e) => { const k = e[0] * 12 + e[1]; if (seen.has(k)) return false; seen.add(k); return true; });
      st.pr = (Array.isArray(s.pr) ? s.pr.slice(-30) : []).filter((e) => Array.isArray(e) && e.length >= 6)
        .map((e) => [intIn(e[0], -1, NA - 1, -1), intIn(e[1], 0, 4, 0), intIn(e[2], 0, 11, 0), intIn(e[3], 0, 100, 0), num(e[4], 87, 120, 103), num(e[5], 41, 52.5, 47)]);
      pins(); upd();
    },
  };
};

GK.engine("gmnb", M);
})();
