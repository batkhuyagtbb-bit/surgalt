/* surgalt.mn — лабораторийн хөдөлгүүр «uenv»: хотын орчин, дэд бүтэц, эрсдэл (их сургуулийн хот төлөвлөлт / инженерийн хөтөлбөр).
   infra — Шугам сүлжээний коридор: 34 м гудамжны 3D огтлол (ус хангамж, бохир ус, дулааны суваг, цахилгаан ба холбооны кабель),
           СНиП 2.07.01-89* хүснэгт 14/15, модноос хүрэх зай, хөлдөлтийн гүн (УБ 2.8–3.2 м), бохир ус ус хангамжаас доор,
           мөргөлдөөний жагсаалт, план зурвас, 1 м-ийн өртөг, автомат байршуулалт
   air   — Утааны тархалт: Гауссын утааны загвар, Паскуиллийн тогтворшил A–F (Briggs хот/хөдөө σy, σz), Бриггсийн хөөрөлт,
           инверсийн давхарга (олон тусгалт), ТЦС-ын яндан + гэр хорооллын зуухнууд, PM2.5 зураглал, MNS 4585 (50 мкг/м³)
   risk  — Эрсдэлийн зураглал: голын үер (Гумбелийн түвшин, холбогдсон үерийн талбай, далан), газар хөдлөлт (MSK-64, хөрсний ангилал,
           хагарлын ойр), өртөлт × эмзэг байдал (JRC гүн–хохирлын муруй, Лагомарсино–Жиовинаццигийн макросейсмийн арга) → EAD, BCR
   wind  — Барилга хоорондын салхи: D2Q9 решетк-Больцманы (LBM, BGK + Смагоринский) 2D урсгал 160×90, бүдүүвч 4 төрөл,
           эргэх тавцан (салхины чиглэл), хурдны харьцаа K, Лоусоны тав тухын ангилал, урсгалын зураас
   uhi   — Дулааны арал: газрын бүрхэвчийн тор (асфальт, дээвэр, зүлэг, мод, ус, хөрс), эс бүрийн гадаргуун энергийн баланс
           (богино/урт долгион, H, LE, G — 6 үет дулаан дамжуулалт), хотын агаарын хайрцаг загвар, IR зураглал, сааруулах арга хэмжээ
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр/материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const nf = (v, d = 1) => (Number.isFinite(v) ? (+v).toFixed(d).replace("-", "−") : "—");
const sp = (v, d = 0) => { if (!Number.isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d), [i, f] = s.split("."); return (v < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+$)/g, " ") + (f ? "." + f : ""); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
// ctex(cv, np) — канвас текстур; np — 2-ын зэрэг биш хэмжээтэй (mipmap-гүй, шугаман шүүлтүүр)
const ctex = (cv, np) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; if (np) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } else t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const mesh = (geo, m) => new T.Mesh(geo, m);
const bgeo = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }; // төвтэй хайрцаг
const zcylGeo = (r, len, seg = 20) => { const g = new T.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); return g; }; // z тэнхлэгийн дагуу
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, w, col, dash) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = (R) => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
// Өнгөний шатлал → 256 өнгийн хүснэгт (r,g,b); stops: [[t, "#hex"], …], t∈[0,1]
function lut(stops) {
  const a = new Uint8Array(768);
  for (let i = 0; i < 256; i++) { const t = i / 255; let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k], [t1, c1] = stops[k + 1], f = clamp((t - t0) / ((t1 - t0) || 1), 0, 1), A = hex2rgb(c0), B = hex2rgb(c1);
    for (let j = 0; j < 3; j++) a[i * 3 + j] = Math.round(A[j] + (B[j] - A[j]) * f); }
  return a;
}
const lutCss = (lt, t) => { const i = clamp(Math.round(t * 255), 0, 255) * 3; return `rgb(${lt[i]},${lt[i + 1]},${lt[i + 2]})`; };
const lutSet = (lt, t, colr) => { const i = clamp(Math.round(t * 255), 0, 255) * 3; colr.setRGB(lt[i] / 255, lt[i + 1] / 255, lt[i + 2] / 255).convertSRGBToLinear(); return colr; };
// Хэсэгчилсэн шугаман шатлал: утгыг [v0, v1, …] цэгүүдээр 0..1 рүү
const pw = (bk) => (v) => { if (!(v > bk[0])) return 0; const n = bk.length - 1; for (let i = 0; i < n; i++) if (v <= bk[i + 1]) return (i + (v - bk[i]) / (bk[i + 1] - bk[i])) / n; return 1; };
// Хэвтээ өнгөний шкал (overlay-д): ticks [[утга, "текст"]], tOf(v) → 0..1
function colorbar(c, lt, x, y, w, h, ticks, tOf, o = {}) {
  for (let i = 0; i < w; i++) { c.fillStyle = lutCss(lt, i / (w - 1)); c.fillRect(x + i, y, 1.2, h); }
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  for (const [v, s] of ticks) { const xx = x + tOf(v) * (w - 1); line(c, xx, y + h, xx, y + h + 4, 1, "#cbd5e1"); txt(c, s, xx, y + h + 11, { f: F(o.fs || 10, 700), a: "center", c: "#e2e8f0" }); }
}
// Плинт (загварын суурь)
const plinth = (X, w, d, h, x = 0, z = 0, c = "#3f3f46") => X.add(X.rbox(w, h, d, 0.05, c, { r: 0.7 }), x, 0, z);

const MODES = {};

/* ======================= infra — инженерийн шугам сүлжээний коридор ======================= */
MODES.infra = (X) => {
  const S = 0.45, HW = 17, DEP = 6.5, BASE = 0.16, Y0 = BASE + DEP * S, ZB = -3.0, ZF = 2.4, ZM = -0.6, LEN = ZF - ZB, ZC = (ZB + ZF) / 2;
  const CW = 7.5, VG = 10.5, BL = 15, FT = 14.6, TRX = 9.0, GWL = 4.2, TZ = [-1.9, 1.0];
  const ux = (m) => m * S, uy = (d) => Y0 - d * S;
  // Шугамууд: w, h — гадна хэмжээ (м); cost — материал + угсралт, сая ₮/м; x — тэнхлэгээс (м, + баруун гар тал), d — дээд ирмэгийн гүн (м)
  const UT = [
    { k: "W", n: "Ус хангамж В1 — ХЦ Ø300", s: "В1 ус Ø300", lb: "В1 ус", ab: "В1", c: "#2563eb", w: 0.33, h: 0.33, pipe: 1, cost: 0.48, x: 11.4, d: 2.5 },
    { k: "K", n: "Бохир ус К1 — Ø400, өөрийн урсгалт", s: "К1 бохир Ø400", lb: "К1 бохир ус", ab: "К1", c: "#8b5e34", w: 0.44, h: 0.44, pipe: 1, cost: 0.36, x: 4.0, d: 2.6 },
    { k: "H", n: "Дулаан Т1/Т2 — 2×Ø325, төмөр бетон суваг 1.8×1.05 м", s: "Т1/Т2 дулаан", lb: "Т1/Т2 дулаан", ab: "Т", c: "#dc2626", w: 1.8, h: 1.05, cost: 1.95, x: -9.4, d: 0.8 },
    { k: "E", n: "Цахилгаан кабель 10 кВ — 2 шугам, хамгаалалтын хавтан", s: "Кабель 10 кВ", lb: "Кабель 10 кВ", ab: "Э", c: "#f59e0b", w: 0.5, h: 0.15, cost: 0.26, x: -11.8, d: 0.7 },
    { k: "C", n: "Холбооны суваг — 4×Ø110 ПВХ", s: "Холбоо 4×Ø110", lb: "Холбоо", ab: "Х", c: "#16a34a", w: 0.36, h: 0.3, cost: 0.12, x: 13.3, d: 0.6 },
  ];
  const byK = {}; UT.forEach((u) => (byK[u.k] = u));
  const DEF = UT.map((u) => [u.x, u.d]);
  // СНиП 2.07.01-89* хүснэгт 15 (шугам хоорондын хэвтээ цэвэр зай, м), хүснэгт 14 (барилгын суурь, хашлага чулуу), модны их бие
  const PAIR = { WK: 3.0, WH: 1.5, WE: 0.5, WC: 0.5, KH: 1.0, KE: 0.5, KC: 0.5, HE: 2.0, HC: 1.0, EC: 0.5 };
  const BLD = { W: 5, K: 3, H: 2, E: 0.6, C: 0.6 }, CRB = { W: 2, K: 1.5, H: 1.5, E: 1.5, C: 1.5 }, TRE = { W: 2, K: 1.5, H: 2, E: 2, C: 2 };
  const st = { sel: "W", fr: 2.9, trees: true, plan: false, chk: [], nv: 0, cst: {}, tot: 0, vol: 0, dirty: true, t: 0, auto: 0, v: 0, uiS: "" };

  /* ---- шалгалт, өртөг ---- */
  const inv = (u) => u.d + u.h;
  const inCW = (u) => Math.abs(u.x) - u.w / 2 < CW;
  const coverMin = (u) => u.k === "E" ? (inCW(u) ? 1.0 : 0.7) : u.k === "C" ? (inCW(u) ? 0.8 : 0.5) : u.k === "H" ? (inCW(u) ? 0.7 : 0.5) : 0.7;
  function checks() {
    const out = [], W = byK.W, K = byK.K;
    const add = (t, ks, need, have, kind, ref) => out.push({ t, ks, need, have, ok: have >= need - 1e-6, kind, ref });
    for (let i = 0; i < UT.length; i++) for (let j = i + 1; j < UT.length; j++) {
      const a = UT[i], b = UT[j]; let need = PAIR[a.k + b.k] ?? PAIR[b.k + a.k];
      if (a.k + b.k === "WK") need += Math.max(0, inv(W) - inv(K)); // СНиП 2.04.02: ус хангамж доор бол зайг түвшний зөрүүгээр нэмнэ
      add(`${a.ab} ↔ ${b.ab}`, [a.k, b.k], need, Math.abs(a.x - b.x) - (a.w + b.w) / 2, "pair", "х.15");
    }
    for (const u of UT) {
      add(`${u.ab} → барилгын суурь`, [u.k], BLD[u.k], FT - Math.abs(u.x) - u.w / 2, "bld", "х.14");
      add(`${u.ab} → хашлага чулуу`, [u.k], CRB[u.k], Math.abs(Math.abs(u.x) - CW) - u.w / 2, "curb", "х.14");
      if (st.trees) add(`${u.ab} → модны их бие`, [u.k], TRE[u.k], Math.abs(Math.abs(u.x) - TRX) - u.w / 2, "tree", "ногоон б.");
      add(`${u.ab}: дээд хучилтын зузаан`, [u.k], coverMin(u), u.d, "cov", u.k === "E" ? "ПУЭ 2.3.84" : "СНиП");
    }
    add("В1 ёроол ≥ d_f + 0.5 м", ["W"], st.fr + 0.5, inv(W), "frost", "СНиП 2.04.02, 8.42");
    add("К1 ёроол ≥ d_f − 0.3 м", ["K"], st.fr - 0.3, inv(K), "frostK", "СНиП 2.04.03, 4.8");
    add("К1 нь В1-ээс доогуур", ["K", "W"], 0, inv(K) - inv(W), "below", "СНиП 2.04.02");
    return out;
  }
  function costOf(u) {
    const pipe = !!u.pipe, hb = u.d + u.h + (pipe ? 0.15 : 0.1), b = Math.max(0.6, u.w + (pipe ? 0.6 : 0.8));
    const sl = hb <= 1.5, top = sl ? b + hb : b, vol = sl ? (b + 0.5 * hb) * hb : b * hb;
    const ax = Math.abs(u.x), zone = ax < CW ? 0.16 : ax < VG ? 0.015 : 0.065;
    const exc = vol * 0.032, sh = sl ? 0 : 2 * hb * 0.018, rein = top * zone, dw = hb > GWL ? 0.06 + 0.04 * (hb - GWL) : 0;
    return { tot: u.cost + exc + sh + rein + dw, vol, exc, sh, rein, dw, hb };
  }
  const pen = (chk, k) => chk.reduce((s, c) => s + (!c.ok && (!k || c.ks.includes(k)) ? c.need - c.have : 0), 0);
  function minDepth(u) {
    if (u.k === "W") return Math.max(0.7, st.fr + 0.5 - u.h);
    if (u.k === "K") { const W = byK.W; return Math.max(0.7, st.fr - 0.3 - u.h, W.d + W.h + 0.1 - u.h); }
    return coverMin(u);
  }
  const xLim = (u) => BL - u.w / 2 - 0.1;
  function solve() { // координатын бууралт: шугам бүрийн x-ийг 0.25 м алхамаар, гүнийг хамгийн бага зөвшөөрөгдөхөөр
    for (let pass = 0; pass < 3; pass++) for (const k of ["H", "W", "K", "E", "C"]) {
      const u = byK[k]; let best = null;
      for (let x = -14.5; x <= 14.5001; x += 0.25) {
        if (Math.abs(x) > xLim(u)) continue;
        u.x = x; u.d = minDepth(u); if (k === "W") byK.K.d = minDepth(byK.K);
        const s = pen(checks(), k) * 1000 + costOf(u).tot;
        if (!best || s < best.s - 1e-9) best = { s, x };
      }
      u.x = best.x; u.d = minDepth(u);
    }
    byK.K.d = Math.max(byK.K.d, minDepth(byK.K));
  }

  /* ---- 3D: суурь, хөрс, хучилт ---- */
  plinth(X, 2 * HW * S + 0.3, LEN + 0.3, BASE, 0, ZC);
  const soilW = 2 * BL * S, soilH = DEP * S;
  const backM = own(X, "#8f7350", { r: 0.95 }), frontM = own(X, "#b8935f", { op: 0.2, r: 0.9 });
  X.add(mesh(bgeo(soilW, soilH, ZM - ZB, 0, soilH / 2, 0), backM), 0, BASE, (ZB + ZM) / 2);
  X.add(mesh(bgeo(soilW, soilH, ZF - ZM, 0, soilH / 2, 0), frontM), 0, BASE, (ZM + ZF) / 2);
  { // давхаргын зураг — хойд (тунгалаг биш) хэсгийн нүүрэн дээр
    const [cv, c] = canvas(1024, 256), py = (d) => d / DEP * 256, px = (m) => (m + BL) / (2 * BL) * 1024;
    const band = (d0, d1, col) => { c.fillStyle = col; c.fillRect(0, py(d0), 1024, py(d1) - py(d0)); };
    band(0, 0.6, "#a8957a"); band(0.6, 2.2, "#9b7b52"); band(2.2, GWL, "#b59a6c"); band(GWL, DEP, "#8d7a5a");
    const R = rng(7); for (let i = 0; i < 2600; i++) { const y = R() * 256, d = y / 256 * DEP; c.fillStyle = d > 2.2 ? `rgba(${R() > 0.5 ? "70,60,45" : "230,220,200"},${0.25 + R() * 0.3})` : "rgba(60,40,20,.18)"; c.fillRect(R() * 1024, y, d > 2.2 ? 2 + R() * 3 : 1.5, d > 2.2 ? 2 + R() * 2 : 1.5); }
    c.fillStyle = "#3f4650"; c.fillRect(px(-CW), 0, px(CW) - px(-CW), py(0.1)); c.fillStyle = "rgba(120,120,120,.6)"; c.fillRect(px(-CW), py(0.1), px(CW) - px(-CW), py(0.5));
    c.fillStyle = "rgba(56,189,248,.18)"; c.fillRect(0, py(GWL), 1024, 256 - py(GWL));
    txt(c, "Элсэрхэг шавранцар", 512, py(1.4), { f: F(15, 700), a: "center", c: "rgba(255,255,255,.75)" });
    txt(c, "Хайрга, элс", 512, py(3.2), { f: F(15, 700), a: "center", c: "rgba(255,255,255,.75)" });
    txt(c, "Ус агуулсан хайрга", 512, py(5.4), { f: F(15, 700), a: "center", c: "rgba(255,255,255,.75)" });
    const face = mesh(new T.PlaneGeometry(soilW, soilH), own(X, "#ffffff", { r: 0.95, map: ctex(cv) })); X.add(face, 0, BASE + soilH / 2, ZM + 0.004);
  }
  // хучилт: зорчих хэсэг, хашлага, ногоон зурвас, явган зам
  const pavM = [own(X, "#3f4650", { r: 0.9 }), own(X, "#5e8f3a", { r: 1 }), own(X, "#cfd3d8", { r: 0.85 }), own(X, "#d6d3d1", { r: 0.7 })];
  X.add(mesh(bgeo(2 * CW * S, 0.02, LEN, 0, 0.01, 0), pavM[0]), 0, Y0, ZC);
  const markM = basic(X, { c: "#f1f5f9" });
  for (const lx of [-3.75, 0, 3.75]) for (let z = ZB + 0.25; z < ZF - 0.3; z += lx ? 1.25 : 99) X.add(mesh(bgeo(0.05, 0.004, lx ? 0.62 : LEN - 0.2, 0, 0.002, (lx ? 0.31 : (LEN - 0.2) / 2)), markM), ux(lx), Y0 + 0.02, lx ? z : ZB + 0.1);
  for (const s of [-1, 1]) {
    X.add(mesh(bgeo(0.07, 0.09, LEN, 0, 0.045, 0), pavM[3]), s * ux(CW + 0.08), Y0, ZC);
    X.add(mesh(bgeo((VG - CW) * S - 0.07, 0.06, LEN, 0, 0.03, 0), pavM[1]), s * ux((CW + VG) / 2 + 0.08), Y0, ZC);
    X.add(mesh(bgeo((BL - VG) * S, 0.068, LEN, 0, 0.034, 0), pavM[2]), s * ux((VG + BL) / 2), Y0, ZC);
  }
  // барилга: газар дээрх 2 давхар, хонгил, суурь
  const bldM = own(X, "#e7e2da", { r: 0.85 }), winM = own(X, "#2f4a68", { r: 0.25, m: 0.3 }), conM = own(X, "#9ca3af", { r: 0.8 }), voidM = own(X, "#4b5563", { r: 0.9 });
  for (const s of [-1, 1]) {
    const bx = s * ux((BL + HW) / 2), bw = (HW - BL) * S;
    X.add(mesh(bgeo(bw, 3.0, LEN, 0, 1.5, 0), bldM), bx, Y0, ZC);
    X.add(mesh(bgeo(bw + 0.06, 0.08, LEN + 0.06, 0, 0.04, 0), conM), bx, Y0 + 3.0, ZC);
    for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) X.add(mesh(bgeo(0.02, 0.62, 0.62, 0, 0.31, 0), winM), s * (ux(BL) - 0.011), Y0 + 0.55 + f * 1.4, ZB + 0.75 + i * 1.3);
    X.add(mesh(bgeo(0.4 * S, 3.0 * S, LEN - 0.02, 0, -1.5 * S, 0), conM), s * ux(BL + 0.2), Y0, ZC);
    X.add(mesh(bgeo((HW - BL - 0.4) * S, 3.0 * S, LEN - 0.02, 0, -1.5 * S, 0), voidM), s * ux((BL + 0.4 + HW) / 2), Y0, ZC);
    X.add(mesh(bgeo(1.2 * S, 0.5 * S, LEN - 0.02, 0, -3.25 * S, 0), conM), s * ux(FT + 0.6), Y0, ZC);
    X.add(mesh(bgeo(bw, (DEP - 3.0) * S, LEN, 0, (DEP - 3.0) * S / 2, 0), backM), bx, BASE, ZC);
  }
  // мод: их бие, титэм, үндэсний бөөгнөрөл (тунгалаг хэсэгт)
  const treeG = new T.Group(); X.g.add(treeG);
  const trunkM = own(X, "#6b4423", { r: 0.9 }), crownM = own(X, "#3f8f3a", { r: 0.9, flat: true }), rootM = own(X, "#7c5a2e", { op: 0.35 });
  for (const s of [-1, 1]) for (const z of TZ) {
    const t = mesh(new T.CylinderGeometry(0.05, 0.075, 1.45, 10).translate(0, 0.725, 0), trunkM); t.position.set(s * ux(TRX), Y0 + 0.06, z); treeG.add(t);
    const cr = mesh(new T.IcosahedronGeometry(0.72, 1), crownM); cr.scale.set(1, 1.15, 1); cr.position.set(s * ux(TRX), Y0 + 1.95, z); treeG.add(cr);
    if (z > ZM) { const rb = mesh(new T.SphereGeometry(0.5, 16, 10), rootM); rb.scale.set(1.1, 0.62, 1.0); rb.position.set(s * ux(TRX), Y0 - 0.33, z); treeG.add(rb); }
    X.tag(t, "Мод: их биеэс шугам хүртэл 1.5–2 м (ногоон байгууламжийн дүрэм)");
  }

  /* ---- 3D: шугамууд ---- */
  const RED = X.col("#ff2020"), BLACK = X.col("#000000");
  for (const u of UT) {
    const g = new T.Group(), mats = [], m = (hex, o) => { const mm = own(X, hex, o); mats.push(mm); return mm; };
    const len = LEN + 0.03, zc = ZC + 0.015, endZ = ZF + 0.031, Wd = u.w * S, Hd = u.h * S;
    const cap = (r, x, y, c) => { const d = mesh(new T.CircleGeometry(r, 24), basic(X, { c })); d.position.set(x, y, endZ); g.add(d); };
    if (u.pipe) {
      const r = Wd / 2, p = mesh(zcylGeo(r, len, 28), m(u.c, { r: 0.45, m: 0.25 })); p.position.set(0, -r, zc); g.add(p); cap(r * 0.8, 0, -r, u.k === "K" ? "#2a1d10" : "#0f1a2e");
      g.add(mesh(bgeo(Wd + 0.3 * S, 0.15 * S, LEN - 0.02, 0, -Hd - 0.075 * S, ZC), m("#d9c38f", { r: 1 })));
    } else if (u.k === "H") {
      const t = 0.15 * S, cM = m("#a8a29e", { r: 0.85 });
      g.add(mesh(bgeo(Wd, t, LEN - 0.01, 0, -t / 2, ZC), cM), mesh(bgeo(Wd, t, LEN - 0.01, 0, -Hd + t / 2, ZC), cM));
      for (const sx of [-1, 1]) g.add(mesh(bgeo(t, Hd - 2 * t, LEN - 0.01, sx * (Wd / 2 - t / 2), -Hd / 2, ZC), cM));
      const pr = 0.225 * S, pc = -(0.15 + 0.1 + 0.225) * S - 0.02;
      for (const [sx, cc] of [[-1, "#dc2626"], [1, "#f97316"]]) { const p = mesh(zcylGeo(pr, len, 20), m("#3a3f47", { r: 0.6 })); p.position.set(sx * 0.42 * S, pc, zc); g.add(p); cap(0.1625 * S, sx * 0.42 * S, pc, cc); cap(0.13 * S, sx * 0.42 * S, pc, "#111827");
        const yb = pc - pr, yf = -Hd + t; g.add(mesh(bgeo(0.12 * S, yb - yf, 0.2, sx * 0.42 * S, (yb + yf) / 2, ZF - 0.3), cM)); }
    } else if (u.k === "E") {
      g.add(mesh(bgeo(Wd, 0.05 * S, LEN - 0.01, 0, -0.025 * S, ZC), m("#ea580c", { r: 0.8 })));
      g.add(mesh(bgeo(Wd, Hd - 0.05 * S, LEN - 0.02, 0, -0.05 * S - (Hd - 0.05 * S) / 2, ZC), m("#e2cf9e", { r: 1 })));
      for (const sx of [-1, 1]) { const p = mesh(zcylGeo(0.035 * S, len, 10), m("#111827", { r: 0.5 })); p.position.set(sx * 0.12 * S, -0.09 * S, zc); g.add(p); }
    } else {
      g.add(mesh(bgeo(Wd, Hd, LEN - 0.02, 0, -Hd / 2, ZC), m("#d9c99c", { r: 1, op: 0.55 })));
      for (const sx of [-1, 1]) for (const sy of [0.08, 0.22]) { const p = mesh(zcylGeo(0.055 * S, len, 14), m(u.c, { r: 0.5 })); p.position.set(sx * 0.09 * S, -sy * S, zc); g.add(p); cap(0.045 * S, sx * 0.09 * S, -sy * S, "#0b2e17"); }
    }
    X.g.add(g); X.tag(g, u.n + " — дарж сонгоно", () => { X.setParam("sel", u.k); select(u.k); });
    const ld = mesh(bgeo(0.014, 1, 0.014, 0, 0.5, 0), basic(X, { c: u.c })); X.g.add(ld);
    const mark = mesh(bgeo(Math.max(0.05, Wd), 0.006, LEN - 0.05, 0, 0.003, 0), basic(X, { c: u.c, op: 0.85 })); X.g.add(mark);
    u.g = g; u.mats = mats; u.ld = ld; u.mark = mark; u.lab = X.label(u.s, [0, 0, ZF + 0.03]); u.bad = 0; u.colL = X.col(u.c);
  }
  const lbFr = X.label("", [ux(-15.9), Y0, ZF + 0.03]); // зүүн барилгын хонгилын дээр — огтлолын хэмжээсийн бичвэртэй давхцахгүй
  const lbB = X.label("Суурь", [ux(15.5), uy(3.55), ZF + 0.03]); // богино — В1-ийн хөлдөлтийн хэмжээстэй давхцахгүй

  /* ---- огтлолын тайлбар зураг (урд нүүр) ---- */
  const [scv, sc] = canvas(2048, 392), stex = ctex(scv, true), PXM = 2048 / (2 * HW);
  const cx = (m) => (m + HW) * PXM, cy = (d) => d * PXM;
  const secM = new T.MeshBasicMaterial({ map: stex, transparent: true, depthWrite: false, toneMapped: false });
  const sec = mesh(new T.PlaneGeometry(2 * HW * S, DEP * S), secM); sec.renderOrder = 3; X.add(sec, 0, BASE + DEP * S / 2, ZF + 0.036);
  const boxes = [];
  function ptxt(s, x, y, col, al) { // давхцахгүй байрлуулах (дээш/доош шилжүүлнэ)
    sc.font = F(30, 800); const w = sc.measureText(s).width + 10, x0 = al === "center" ? x - w / 2 : x - 4;
    let yy = y; for (const dy of [0, -36, 36, -72, 72, -108]) { yy = clamp(y + dy, 18, 374); if (!boxes.some((b) => x0 < b[0] + b[2] && x0 + w > b[0] && Math.abs(yy - b[1]) < 34)) break; }
    boxes.push([x0, yy, w]); txt(sc, s, x, yy, { f: F(30, 800), a: al || "left", c: col, halo: "#ffffff", hw: 7 });
  }
  function dimH(x1, x2, d, s, col) { line(sc, cx(x1), cy(d), cx(x2), cy(d), 4, col); for (const x of [x1, x2]) line(sc, cx(x), cy(d) - 12, cx(x), cy(d) + 12, 4, col); ptxt(s, (cx(x1) + cx(x2)) / 2, cy(d) - 26, col, "center"); }
  function dimV(x, d1, d2, s, col) { line(sc, cx(x), cy(d1), cx(x), cy(d2), 4, col); for (const d of [d1, d2]) line(sc, cx(x) - 12, cy(d), cx(x) + 12, cy(d), 4, col); ptxt(s, cx(x) + 18, (cy(d1) + cy(d2)) / 2, col); }
  function drawSection() {
    sc.clearRect(0, 0, 2048, 392); boxes.length = 0;
    sc.fillStyle = "rgba(55,65,81,.88)"; sc.fillRect(cx(-CW), 0, cx(CW) - cx(-CW), cy(0.1));
    sc.fillStyle = "rgba(148,163,184,.5)"; sc.fillRect(cx(-CW), cy(0.1), cx(CW) - cx(-CW), cy(0.25));
    sc.fillStyle = "rgba(214,199,161,.45)"; sc.fillRect(cx(-CW), cy(0.35), cx(CW) - cx(-CW), cy(0.25));
    for (const s of [-1, 1]) { const a = s < 0 ? -BL : VG, b = s < 0 ? -VG : BL; sc.fillStyle = "rgba(203,213,225,.9)"; sc.fillRect(cx(a), 0, cx(b) - cx(a), cy(0.08)); sc.fillStyle = "rgba(234,215,160,.5)"; sc.fillRect(cx(a), cy(0.08), cx(b) - cx(a), cy(0.22));
      const v0 = s < 0 ? -VG : CW, v1 = s < 0 ? -CW : VG; sc.fillStyle = "rgba(77,124,15,.5)"; sc.fillRect(cx(v0), 0, cx(v1) - cx(v0), cy(0.3)); }
    if (st.trees) for (const s of [-1, 1]) line(sc, cx(s * TRX), 0, cx(s * TRX), cy(1.6), 3, "rgba(22,101,52,.8)", [10, 8]);
    line(sc, cx(-BL), cy(GWL), cx(BL), cy(GWL), 3, "#0ea5e9", [6, 6]);
    txt(sc, "▽ УГТ −" + GWL.toFixed(1) + " м", cx(12.2), cy(GWL) + 22, { f: F(26, 800), a: "center", c: "#0369a1", halo: "#ffffff", hw: 6 });
    line(sc, cx(-BL), cy(st.fr), cx(BL), cy(st.fr), 5, "#06b6d4", [22, 12]);
    line(sc, cx(-BL), cy(st.fr + 0.5), cx(BL), cy(st.fr + 0.5), 2.5, "#2563eb", [4, 8]);
    txt(sc, "В1 ёроол ≥ " + (st.fr + 0.5).toFixed(2) + " м", cx(-6.5), cy(st.fr + 0.5) + 20, { f: F(26, 800), a: "center", c: "#1d4ed8", halo: "#ffffff", hw: 6 });
    // гүний шугам (зүүн талд)
    const rx = cx(-BL) + 6; line(sc, rx, 0, rx, cy(DEP), 3, "#0f172a");
    for (let d = 0; d <= DEP + 1e-6; d += 0.5) { const big = Math.abs(d - Math.round(d)) < 1e-6; line(sc, rx, cy(d), rx + (big ? 26 : 14), cy(d), 3, "#0f172a"); if (big && d > 0) txt(sc, d.toFixed(0) + " м", rx + 32, cy(d), { f: F(24, 800), c: "#0f172a", halo: "#ffffff", hw: 5 }); }
    // зөрчил (улаан)
    const R0 = "#dc2626";
    for (const c of st.chk) {
      if (c.ok) continue; const a = byK[c.ks[0]], b = byK[c.ks[1]], s = `${nf(Math.max(-9, c.have), 2)} < ${nf(c.need, 1)} м`;
      if (c.kind === "pair") { const [l, r] = a.x < b.x ? [a, b] : [b, a], d = Math.min(l.d + l.h / 2, r.d + r.h / 2); dimH(l.x + l.w / 2, r.x - r.w / 2, d, s, R0); }
      else if (c.kind === "bld") { const sg = Math.sign(a.x) || 1; dimH(a.x + sg * a.w / 2, sg * FT, a.d + a.h / 2, s, R0); }
      else if (c.kind === "curb") { const sg = Math.sign(a.x) || 1; dimH(a.x + (Math.abs(a.x) > CW ? -sg : sg) * a.w / 2, sg * CW, a.d + a.h / 2, s, R0); }
      else if (c.kind === "tree") { const sg = Math.sign(a.x) || 1; dimH(a.x + (Math.abs(a.x) > TRX ? -sg : sg) * a.w / 2, sg * TRX, a.d + a.h / 2, s, "#b91c1c"); }
      else if (c.kind === "cov") dimV(a.x + a.w / 2 + 0.1, 0, a.d, `${nf(c.have, 2)} < ${nf(c.need, 1)} м`, R0);
      else if (c.kind === "frost" || c.kind === "frostK") dimV(a.x + a.w / 2 + 0.15, inv(a), c.need, `Δ ${nf(c.need - c.have, 2)} м`, R0);
      else if (c.kind === "below") dimV(a.x - a.w / 2 - 0.4, inv(a), inv(b), "К1 дээр!", R0);
    }
    stex.needsUpdate = true;
  }

  /* ---- план зурвас (overlay) ---- */
  const ov = X.overlay({ title: "План зурвас — дээрээс (34 × 18 м)", w: 330, h: 196 });
  function drawPlan() {
    const c = ov.ctx, W = ov.W, H = ov.H, PX = (W - 16) / (2 * HW), px = (m) => 8 + (m + HW) * PX, top = 22, bot = H - 26;
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#cbd5e1"; c.fillRect(px(-HW), top, px(-BL) - px(-HW), bot - top); c.fillRect(px(BL), top, px(HW) - px(BL), bot - top);
    c.fillStyle = "#e5e7eb"; c.fillRect(px(-BL), top, px(-VG) - px(-BL), bot - top); c.fillRect(px(VG), top, px(BL) - px(VG), bot - top);
    c.fillStyle = "#bbd8a3"; c.fillRect(px(-VG), top, px(-CW) - px(-VG), bot - top); c.fillRect(px(CW), top, px(VG) - px(CW), bot - top);
    c.fillStyle = "#6b7280"; c.fillRect(px(-CW), top, px(CW) - px(-CW), bot - top);
    for (const lx of [-3.75, 3.75]) for (let y = top + 4; y < bot; y += 16) line(c, px(lx), y, px(lx), Math.min(bot, y + 8), 1.4, "#f8fafc");
    line(c, px(0), top, px(0), bot, 1.4, "#f8fafc");
    txt(c, "Барилга", px(-16), top - 9, { f: F(9.5, 700), a: "center", c: "#475569" }); txt(c, "Барилга", px(16), top - 9, { f: F(9.5, 700), a: "center", c: "#475569" });
    if (st.trees) for (const s of [-1, 1]) for (let y = top + 18; y < bot; y += 44) { c.beginPath(); c.arc(px(s * TRX), y, 2 * PX, 0, TAU); c.fillStyle = "rgba(22,101,52,.16)"; c.fill(); c.setLineDash([3, 3]); c.strokeStyle = "#166534"; c.lineWidth = 1; c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(px(s * TRX), y, 2.2, 0, TAU); c.fillStyle = "#14532d"; c.fill(); }
    for (const u of UT) {
      const w = Math.max(2.2, u.w * PX);
      if (u.bad) { c.fillStyle = "rgba(239,68,68,.35)"; c.fillRect(px(u.x) - w / 2 - 3, top, w + 6, bot - top); }
      c.fillStyle = u.c; c.fillRect(px(u.x) - w / 2, top, w, bot - top);
      if (u.k === "H") { c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(px(u.x) - w / 2 + 2, top, w - 4, bot - top); line(c, px(u.x) - 0.42 * PX, top, px(u.x) - 0.42 * PX, bot, 2, "#dc2626"); line(c, px(u.x) + 0.42 * PX, top, px(u.x) + 0.42 * PX, bot, 2, "#f97316"); }
    }
    const order = UT.slice().sort((a, b) => a.x - b.x); let lastX = -99, lvl = 0;
    for (const u of order) { const x = px(u.x); lvl = x - lastX < 30 ? lvl + 1 : 0; lastX = x;
      txt(c, u.ab, x, top - 9 + (lvl % 2 ? 0 : 0), { f: F(10, 800), a: "center", c: u.bad ? "#dc2626" : u.c, halo: "#f8fafc", hw: 3 });
      txt(c, (u.x > 0 ? "+" : "") + nf(u.x, 1), x, bot + 9 + (lvl % 2) * 10, { f: F(9, 700), a: "center", c: u.bad ? "#dc2626" : "#334155", halo: "#f8fafc", hw: 3 }); }
    ov.title(`План зурвас — дээрээс (34 × 18 м) · ${st.nv ? "зөрчил " + st.nv : "зөрчилгүй"}`);
  }

  /* ---- шинэчлэл ---- */
  function place() {
    const placed = [];
    for (const u of UT.slice().sort((a, b) => a.x - b.x)) { const x = ux(u.x); let lvl = 0; while (lvl < 4 && placed.some((p) => p[1] === lvl && Math.abs(p[0] - x) < 3.7)) lvl++; placed.push([x, lvl]); u.lvl = lvl; }
    for (const u of UT) {
      const x = ux(u.x), yt = uy(u.d), yl = Y0 + 0.42 + u.lvl * 0.58;
      u.g.position.set(x, yt, 0);
      u.ld.position.set(x, yt, ZF + 0.04); u.ld.scale.y = yl - yt; u.ld.visible = !st.plan;
      u.lab.pos[0] = x; u.lab.pos[1] = st.plan ? Y0 + 0.1 : yl; u.lab.pos[2] = st.plan ? ZB + 0.45 + u.lvl * 0.62 : ZF + 0.04; // планд — арын хэсэгт шатлан
      u.mark.position.set(x, Y0 + 0.072, ZC); u.mark.visible = st.plan;
      setL(u.lab, (u.bad ? "⚠ " : "") + `${u.lb}: x ${u.x > 0 ? "+" : ""}${nf(u.x, 1)} м; ${nf(u.d, 2)}–${nf(inv(u), 2)} м`);
      u.lab.el.classList.toggle("hot", !!u.bad);
    }
    lbFr.show(!st.plan); lbB.show(!st.plan); lbFr.pos[1] = uy(st.fr) + 0.02; setL(lbFr, `d_f = ${st.fr.toFixed(2)} м`);
  }
  function refresh() {
    st.chk = checks(); st.nv = st.chk.filter((c) => !c.ok).length;
    for (const u of UT) { u.bad = st.chk.filter((c) => !c.ok && c.ks.includes(u.k)).length; u.cst = costOf(u); }
    st.tot = UT.reduce((s, u) => s + u.cst.tot, 0); st.vol = UT.reduce((s, u) => s + u.cst.vol, 0);
    treeG.visible = st.trees; place(); drawSection(); drawPlan();
    X.bars(UT.map((u) => [u.ab, +u.cst.tot.toFixed(3), u.bad ? "#ef4444" : u.c]));
    const bad = st.chk.filter((c) => !c.ok), okc = st.chk.filter((c) => c.ok);
    const row = (c) => `<tr style="background:${c.ok ? "transparent" : "#fee2e2"}"><td style="padding:2px 4px">${c.ok ? "✓" : "✗"} ${c.t}</td><td style="padding:2px 4px;text-align:right">≥ ${nf(c.need, 2)}</td><td style="padding:2px 4px;text-align:right;font-weight:800;color:${c.ok ? "#15803d" : "#b91c1c"}">${nf(c.have, 2)}</td><td style="padding:2px 4px;color:#64748b">${c.ref}</td></tr>`;
    const html = `<div style="font-size:12px;line-height:1.35"><div style="display:flex;justify-content:space-between;margin-bottom:4px"><b>Мөргөлдөөн, зай хэмийн шалгалт</b><b style="color:${bad.length ? "#dc2626" : "#16a34a"}">${bad.length ? "Зөрчил " + bad.length : "Бүгд хангасан"} / ${st.chk.length}</b></div>`
      + `<table style="width:100%;border-collapse:collapse"><thead><tr style="color:#64748b;text-align:left"><th>Шалгуур</th><th style="text-align:right">Шаардлага, м</th><th style="text-align:right">Төсөл, м</th><th>Эх сурвалж</th></tr></thead><tbody>${bad.map(row).join("")}</tbody></table>`
      + `<details style="margin-top:4px"><summary style="cursor:pointer;color:#475569">Хангагдсан шалгалт (${okc.length})</summary><table style="width:100%;border-collapse:collapse"><tbody>${okc.map(row).join("")}</tbody></table></details></div>`;
    if (html !== st.uiS) { st.uiS = html; X.ui(html); }
    if (!st.nv) X.result(`<b>Бүх ${st.chk.length} шалгалт хангагдсан.</b> Коридорын 1 м-ийн өртөг <b>${nf(st.tot, 2)} сая ₮</b> (1 км — ${nf(st.tot, 2)} тэрбум ₮), ухмал ${nf(st.vol, 1)} м³/м. В1-ийн ёроол ${nf(inv(byK.W), 2)} м ≥ d_f + 0.5 = ${nf(st.fr + 0.5, 2)} м, К1 нь В1-ээс ${nf(inv(byK.K) - inv(byK.W), 2)} м доогуур.`);
    else X.result(null);
    if (!pen(st.chk.filter((c) => c.kind === "pair"))) X.step(2);
  }
  function select(k) { st.sel = k; const u = byK[k]; X.setParam("px", +u.x.toFixed(1)); X.setParam("pd", +u.d.toFixed(2)); X.step(0); st.dirty = true; }
  function setPlan(on) {
    st.plan = on; X.act("plan", { n: on ? "Огтлолоор харах" : "План (дээрээс)", on }); ov.show(!on); // 3D план харагдацад 2D план давхардана
    for (const m of [pavM[0], pavM[1], pavM[2], backM]) { m.transparent = on; m.opacity = on ? 0.3 : 1; m.depthWrite = !on; m.needsUpdate = true; }
    if (on) X.view([0, 21.5, 2.6], [0, Y0, -0.3]); else X.view([0, 6.4, 18.8], [0, 2.35, 0]);
    st.dirty = true;
  }

  return {
    title: "Инженерийн шугам сүлжээний коридор — гудамжны хөндлөн огтлол, зай хэм, мөргөлдөөн",
    goal: "34 м өргөн гудамжны (улаан шугам хоорондын) хөндлөн огтлолд ус хангамж, бохир ус, дулааны суваг, цахилгаан ба холбооны кабелийг байршуулж, <b>СНиП 2.07.01-89*</b>-ийн хүснэгт 14, 15-ын хэвтээ зай, модноос хүрэх зай, Улаанбаатарын <b>хөлдөлтийн гүн</b> (2.8–3.2 м) ба «бохир ус ус хангамжаас доор» шаардлагыг шалгах; мөргөлдөөнийг арилгаж, коридорын 1 м-ийн өртгийг хамгийн бага болгох.",
    kit: ["Гудамжны 3D огтлолын загвар 1:22 (34 × 6.5 м)", "Ус хангамжийн ХЦ хоолой Ø300 (В1)", "Бохир усны хоолой Ø400 (К1)", "Дулааны төмөр бетон суваг 2×Ø325 (Т1/Т2)", "10 кВ-ын кабель, хамгаалалтын хавтан", "Холбооны ПВХ суваг 4×Ø110", "Нормын хүснэгт (СНиП 2.07.01-89*, ПУЭ, СНиП 2.04.02/03)", "Төсвийн нэгж үнэ (ухалт, бэхэлгээ, хучилт сэргээлт, ус шүүрүүлэлт)"],
    theory: `<p><b>Хэвтээ цэвэр зай</b> (шугамын гадна ирмэг хооронд, м — СНиП 2.07.01-89*, хүснэгт 15): В1–К1 <b>3.0</b> (Ø &gt; 200 мм; Ø ≤ 200 бол 1.5), В1–Т 1.5, К1–Т 1.0, кабель–Т <b>2.0</b>, холбоо–Т 1.0, кабель/холбоо–ус, бохир 0.5. Ус хангамж бохир уснаас доогуур бол зайг <i>түвшний зөрүүгээр</i> нэмнэ.</p>
<p><b>Барилгын сууриас</b> (хүснэгт 14): ус хангамж 5, өөрийн урсгалт бохир ус 3, дулааны сувгийн хана 2, кабель 0.6 м; <b>хашлага чулуунаас</b>: 2 / 1.5 / 1.5 / 1.5 м. <b>Модны их биеэс</b>: ус, дулаан, кабель 2 м, бохир ус 1.5 м.</p>
<p><b>Босоо шаардлага:</b> ус хангамжийн хоолойн ёроол h<sub>ёр</sub> ≥ d<sub>f</sub> + 0.5 м (d<sub>f</sub> — хөлдөлтийн нормативын гүн; УБ-д элс, хайрганд 2.8–3.2 м); Ø ≤ 500 мм бохир усны ёроол ≥ d<sub>f</sub> − 0.3 м; кабелийн гүн ≥ 0.7 м (замын доор 1.0 м); дулааны сувгийн дээд хучилт ≥ 0.5 м (замын доор 0.7 м). Бохир ус нь ус хангамжаас <b>доогуур</b> байрлана (огтлолцолд ≥ 0.4 м).</p>
<p><b>Өртөг, сая ₮/м:</b> C = C<sub>мат</sub> + 0.032·V<sub>ухм</sub> + 2·h·0.018 (h &gt; 1.5 м бэхэлгээ) + b<sub>дээд</sub>·c<sub>хучилт</sub> (зам 0.16, явган 0.065, ногоон 0.015 сая ₮/м²) + ус шүүрүүлэлт (УГТ-аас доош). Ухмалын эзлэхүүн V = b·h (босоо хана) эсвэл (b + 0.5h)·h (1:0.5 налуу).</p>`,
    safety: "Ухмалын гүн 1.5 м-ээс их бол хана бэхэлгээ (шпунт, хашлага) заавал. Ажиллаж буй кабель, дулааны шугамын ойр механизмаар ухахыг хориглоно — 1 м-ийн зайд гараар ухна. Газар доорх шугамын байршлыг эзэмшигч байгууллагаар тодруулж, зөвшөөрлийн хуудастай ажиллана.",
    steps: ["Шугам дээр дарж (эсвэл жагсаалтаас) сонгож, байрлал ба гүнийг судлах", "Хөлдөлтийн гүнг тохируулж ус хангамжийн гүнийг шалгах", "Шугам хооронд, барилга, мод, хашлага хүртэлх зайг нормын хүснэгттэй харьцуулж мөргөлдөөнийг арилгах", "Бохир усны шугамыг ус хангамжаас доогуур байрлуулах", "Хувилбарыг бүртгэж 1 м-ийн өртгийг харьцуулах", "Автомат байршуулалтын шийдлийг өөрийнхтэй харьцуулж дүгнэх"],
    params: [
      { k: "sel", n: "Засах шугам", opts: UT.map((u) => [u.k, u.n]), v: "W" },
      { k: "px", n: "Хэвтээ байрлал x (тэнхлэгээс; + баруун гар тал)", u: "м", min: -14.5, max: 14.5, step: 0.1, v: 11.4 },
      { k: "pd", n: "Дээд ирмэгийн гүн", u: "м", min: 0.3, max: 5.8, step: 0.05, v: 2.5 },
      { k: "fr", n: "Хөлдөлтийн нормативын гүн d_f", u: "м", min: 2.4, max: 3.4, step: 0.05, v: 2.9 },
      { k: "trees", n: "Ногоон зурваст мод (2 эгнээ)", bool: true, v: true },
    ],
    actions: [{ k: "auto", n: "Автомат байршуулах", icon: "zap", pri: true }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }, { k: "plan", n: "План (дээрээс)", icon: "eye" }, { k: "init", n: "Анхны (зөрчилтэй) хувилбар", icon: "reset" }],
    chart: { x: "Шугам (улаан — зөрчилтэй)", y: "Өртөг, сая ₮ / м" },
    cols: ["Хувилбар", "Зөрчил", "В1: x / ёроол, м", "К1: x / ёроол, м", "Т: x / гүн, м", "Ухмал, м³/м", "Өртөг, сая ₮/м"],
    view: { pos: [0, 6.4, 18.8], target: [0, 2.35, 0] },
    reset() {
      UT.forEach((u, i) => { u.x = DEF[i][0]; u.d = DEF[i][1]; });
      st.fr = +X.p.fr; st.trees = !!X.p.trees; st.sel = X.p.sel; st.v = 0; st.auto = 0;
      const u = byK[st.sel] || byK.W; X.setParam("px", u.x); X.setParam("pd", u.d); refresh();
    },
    onParam(k, v) {
      const u = byK[st.sel];
      if (k === "sel") return select(v);
      if (k === "px") { const lim = xLim(u); u.x = clamp(+v, -lim, lim); if (Math.abs(u.x - v) > 1e-6) X.setParam("px", +u.x.toFixed(1)); }
      else if (k === "pd") { u.d = clamp(+v, 0.3, DEP - 0.2 - u.h); if (u.k === "K" || u.k === "W") X.step(3); }
      else if (k === "fr") { st.fr = +v; X.step(1); }
      else if (k === "trees") st.trees = !!v;
      st.dirty = true;
    },
    onAction(k) {
      if (k === "auto") { solve(); st.auto++; const u = byK[st.sel]; X.setParam("px", +u.x.toFixed(1)); X.setParam("pd", +u.d.toFixed(2)); refresh(); X.step(5);
        X.note(st.nv ? `Автомат байршуулалт: ${st.nv} зөрчил үлдлээ` : `Зөрчилгүй байршил олдлоо: ${nf(st.tot, 2)} сая ₮/м`, !!st.nv); }
      else if (k === "rec") { refresh(); st.v++; const W = byK.W, K = byK.K, H = byK.H;
        X.row([(st.auto ? "Авто-" : "Хувилбар ") + st.v, String(st.nv), `${nf(W.x, 1)} / ${nf(inv(W), 2)}`, `${nf(K.x, 1)} / ${nf(inv(K), 2)}`, `${nf(H.x, 1)} / ${nf(H.d, 2)}`, nf(st.vol, 2), nf(st.tot, 3)]); X.step(4); }
      else if (k === "plan") setPlan(!st.plan);
      else if (k === "init") { UT.forEach((u, i) => { u.x = DEF[i][0]; u.d = DEF[i][1]; }); select(st.sel); refresh(); }
    },
    tick(dt) {
      st.t += dt;
      if (st.dirty) { st.dirty = false; refresh(); }
      const p = 0.45 + 0.35 * Math.sin(st.t * 5);
      for (const u of UT) for (const m of u.mats) { if (u.bad) { m.emissive.copy(RED); m.emissiveIntensity = p * (u.k === st.sel ? 1 : 0.7); } else if (u.k === st.sel) { m.emissive.copy(u.colL); m.emissiveIntensity = 0.18; } else m.emissive.copy(BLACK); }
    },
    read() {
      const u = byK[st.sel] || byK.W, c = u.cst || costOf(u);
      return [["Сонгосон шугам", u.s], ["Байрлал x / гүн (дээд–ёроол)", `${u.x > 0 ? "+" : ""}${nf(u.x, 1)} м / ${nf(u.d, 2)}–${nf(inv(u), 2)} м`], ["Энэ шугамын зөрчил", String(u.bad || 0)],
        ["Нийт зөрчил / шалгалт", `${st.nv} / ${st.chk.length}`], ["В1 ёроол (шаардлага)", `${nf(inv(byK.W), 2)} (≥ ${nf(st.fr + 0.5, 2)})`, "м"], ["Ухмалын эзлэхүүн (бүгд)", nf(st.vol, 2), "м³/м"],
        ["Шугамын өртөг", nf(c.tot, 3), "сая ₮/м"], ["Коридорын өртөг", nf(st.tot, 2), "сая ₮/м"], ["1 км коридор", nf(st.tot, 2), "тэрбум ₮"]];
    },
    snap: () => ({ u: UT.map((u) => [+u.x.toFixed(2), +u.d.toFixed(2)]), plan: st.plan, v: st.v }),
    load(s) { if (!s?.u) return; s.u.forEach((p, i) => { if (UT[i]) { UT[i].x = clamp(+p[0] || 0, -14.5, 14.5); UT[i].d = clamp(+p[1] || 0.5, 0.3, 5.8); } }); st.v = s.v || 0; if (!!s.plan !== st.plan) setPlan(!!s.plan); select(st.sel); refresh(); },
  };
};

/* ======================= air — Гауссын утааны тархалт (ТЦС-ын яндан + гэр хорооллын зуухнууд) ======================= */
MODES.air = (X) => {
  const NX = 112, NY = 48, CELL = 250, XMIN = -14000, YMAX = 6000, XO = -0.45, BASE = 0.2, SU = 1 / 2000, VS = 1 / 250;
  const ux = (xm) => XO + xm * SU, uz = (ym) => -ym * SU, uy = (h) => BASE + h * VS;
  const yr = (xm) => -1800 + 500 * Math.sin(xm / 4000 + 0.4); // Туул голын тэнхлэг (м)
  const hgt = (xm, ym) => 320 * sstep(1300, 6000, ym) * (0.72 + 0.28 * Math.sin(xm / 1700 + 1.3)) + 170 * sstep(-2700, -6000, ym) * (0.8 + 0.2 * Math.cos(xm / 2300))
    + 6 * Math.sin(xm / 2500) * Math.cos(ym / 1800) - 5 * Math.exp(-(((ym - yr(xm)) / 700) ** 2));
  const gerB = (xm) => 1700 + 450 * Math.sin(xm / 2600 + 0.8);
  function luOf(xm, ym) { // 0 тал хээр, 1 гэр хороолол, 2 орон сууц, 3 төв, 4 үйлдвэр, 5 гол, 6 нисэх буудал
    const r = yr(xm), gb = gerB(xm);
    if (Math.abs(ym - r) < 110) return 5;
    if (xm > -13200 && xm < -9400 && ym > -5300 && ym < -3700) return 6;
    if (ym > gb && ym < 5600 && xm > -12500 && xm < 12500) return 1;
    if (xm > -10200 && xm < -6400 && ym > r + 250 && ym < 1400) return 4;
    if (xm > -2200 && xm < 3200 && ym > r + 1300 && ym < gb) return 3;
    if (xm > -9000 && xm < 10500 && ym > r + 250 && ym < gb) return 2;
    if (xm > -5000 && xm < 6000 && ym < r - 250 && ym > r - 1900) return 2;
    return 0;
  }
  const POPC = [6, 400, 1000, 680, 45, 0, 15]; // хүн / 250×250 м эс (гэр хороолол ≈ 6 400, орон сууц ≈ 16 000 хүн/км²) → нийт ≈ 1.7 сая (УБ)
  const SX = -7800, SY = 300; // ТЦС-4 яндан
  const STN = [["Баянхошуу", -6200, 3500], ["Төв талбай", 300, 700], ["Амгалан", 7600, 300], ["Нисэх", -10600, -2600]];
  const FUEL = { coal: [1.0, "Түүхий нүүрс"], briq: [0.5, "Сайжруулсан шахмал түлш (−50 %)"], elec: [0.2, "Цахилгаан халаалт (−80 %)"] };
  const PEXP = { u: { A: 0.15, B: 0.15, C: 0.2, D: 0.25, E: 0.3, F: 0.3 }, r: { A: 0.07, B: 0.07, C: 0.1, D: 0.15, E: 0.35, F: 0.55 } };
  const CLS = ["A", "B", "C", "D", "E", "F"], CLN = { A: "A — хүчтэй тогтворгүй", B: "B — дунд тогтворгүй", C: "C — сул тогтворгүй", D: "D — саармаг", E: "E — сул тогтвортой", F: "F — тогтвортой (өвлийн шөнө)" };
  const G = 9.81, TA = 248, TSK = 413, VSG = 20, DS = 8, FB = G * VSG * DS * DS / 4 * (TSK - TA) / TSK, BG = 15, HST = 8, SZ0 = 15;
  const R = rng(4242);
  // зуухны бөөгнөрөл (гэр хорооллын 40 цэг)
  const GER = []; while (GER.length < 40) { const xm = -12000 + R() * 23500, ym = 1600 + R() * 3900; if (luOf(xm, ym) === 1) GER.push([xm, ym]); }
  const LU = new Uint8Array(NX * NY), POP = new Float32Array(NX * NY);
  for (let r = 0; r < NY; r++) for (let i = 0; i < NX; i++) { const k = r * NX + i, xm = XMIN + (i + 0.5) * CELL, ym = YMAX - (r + 0.5) * CELL; LU[k] = luOf(xm, ym); POP[k] = POPC[LU[k]]; }
  const POPT = POP.reduce((a, b) => a + b, 0);
  const st = { C: new Float32Array(NX * NY), dirty: true, t: 0, us: 1, dhF: 0, xf: 1, H: 250, above: false, cmax: 0, xmax: 0, max: 0, pct: 0, pex: 0, stn: [0, 0, 0, 0], meanG: 0, wx: 1, wy: 0, xv: 1000, rec: 0, gate: gate(6) };

  /* ---- физик ---- */
  let GY = 0, GZ = 0;
  function sig(x, cls, urb) {
    x = Math.max(x, 1);
    if (urb) {
      if (cls === "A" || cls === "B") { GY = 0.32 * x / Math.sqrt(1 + 0.0004 * x); GZ = 0.24 * x * Math.sqrt(1 + 0.001 * x); }
      else if (cls === "C") { GY = 0.22 * x / Math.sqrt(1 + 0.0004 * x); GZ = 0.2 * x; }
      else if (cls === "D") { GY = 0.16 * x / Math.sqrt(1 + 0.0004 * x); GZ = 0.14 * x / Math.sqrt(1 + 0.0003 * x); }
      else { GY = 0.11 * x / Math.sqrt(1 + 0.0004 * x); GZ = 0.08 * x / Math.sqrt(1 + 0.0015 * x); }
    } else {
      GY = { A: 0.22, B: 0.16, C: 0.11, D: 0.08, E: 0.06, F: 0.04 }[cls] * x / Math.sqrt(1 + 0.0001 * x);
      GZ = cls === "A" ? 0.2 * x : cls === "B" ? 0.12 * x : cls === "C" ? 0.08 * x / Math.sqrt(1 + 0.0002 * x) : cls === "D" ? 0.06 * x / Math.sqrt(1 + 0.0015 * x) : (cls === "E" ? 0.03 : 0.016) * x / (1 + 0.0003 * x);
    }
    GZ = Math.min(GZ, 5000);
  }
  function riseF(us, cls) {
    if (cls === "E" || cls === "F") { const s = G / TA * (cls === "E" ? 0.02 : 0.035); return [2.6 * Math.cbrt(FB / (us * s)), 2.0715 * us / Math.sqrt(s)]; }
    return FB >= 55 ? [38.71 * FB ** 0.6 / us, 119 * FB ** 0.4] : [21.425 * FB ** 0.75 / us, 49 * FB ** 0.625];
  }
  const riseAt = (x, us, dhF) => Math.min(dhF, 1.6 * Math.cbrt(FB) * Math.pow(Math.max(x, 1), 2 / 3) / us);
  function vert(H, sz, inv, Lm) {
    if (!inv) return 2 * Math.exp(-H * H / (2 * sz * sz));
    if (sz > 1.6 * Lm) return Math.sqrt(TAU) * sz / Lm;
    let s = 0; const k = 1 / (2 * sz * sz);
    for (let n = -3; n <= 3; n++) { const a = 2 * n * Lm - H, b = 2 * n * Lm + H; s += Math.exp(-a * a * k) + Math.exp(-b * b * k); }
    return s;
  }
  // ТЦС-ын яндангийн газрын түвшний концентраци (мкг/м³), тэнхлэгээс yc зайд
  function stackC(xd, yc, P) {
    if (xd < 20) return 0; sig(xd, P.stab, P.surf === "u"); const H = P.hs + riseAt(xd, st.us, st.dhF);
    if (P.inv && H >= P.lid) return 0;
    return P.q * 1e6 / (TAU * st.us * GY * GZ) * Math.exp(-yc * yc / (2 * GY * GY)) * vert(H, GZ, P.inv, P.lid);
  }
  function compute() {
    const P = X.p, cls = P.stab, urb = P.surf === "u", inv = !!P.inv, Lm = +P.lid, p = PEXP[urb ? "u" : "r"][cls];
    const th = P.dir * D2R, wx = -Math.sin(th), wy = -Math.cos(th); st.wx = wx; st.wy = wy;
    st.us = Math.max(0.5, P.u * Math.pow(P.hs / 10, p)); [st.dhF, st.xf] = riseF(st.us, cls); st.H = P.hs + st.dhF; st.above = inv && st.H >= Lm;
    const ul = Math.max(0.5, P.u * Math.pow(0.8, p)), Qg = P.qs * FUEL[P.fuel][0] * 1e6 / GER.length;
    let a = 1, b = 60000; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; sig(m, cls, urb); if (GY < 350) a = m; else b = m; } st.xv = (a + b) / 2;
    const C = st.C; let mx = 0, nEx = 0, pex = 0, sG = 0, nG = 0;
    for (let r = 0; r < NY; r++) for (let i = 0; i < NX; i++) {
      const xm = XMIN + (i + 0.5) * CELL, ym = YMAX - (r + 0.5) * CELL; let c = BG;
      { const dx = xm - SX, dy = ym - SY, xd = dx * wx + dy * wy; if (xd > 20) c += stackC(xd, -dx * wy + dy * wx, P); }
      if (Qg > 0) for (const [gx, gy] of GER) {
        const dx = xm - gx, dy = ym - gy, xd = dx * wx + dy * wy; if (xd < -700) continue; // бөөгнөрлөөс салхины эсрэг талд нөлөөгүй
        const yc = -dx * wy + dy * wx, xp = Math.max(xd, 0); sig(xp + st.xv, cls, urb); const sy = GY; if (yc * yc > 25 * sy * sy) continue;
        sig(xp + 50, cls, urb); const sz = Math.sqrt(GZ * GZ + SZ0 * SZ0);
        c += Qg / (TAU * ul * sy * sz) * Math.exp(-yc * yc / (2 * sy * sy)) * vert(HST, sz, inv, Lm) * (xd < 0 ? sstep(-700, 0, xd) : 1);
      }
      const k = r * NX + i; C[k] = c; if (c > mx) mx = c; if (c > 50) { nEx++; pex += POP[k]; } if (LU[k] === 1) { sG += c; nG++; }
    }
    st.max = mx; st.pct = nEx / (NX * NY) * 100; st.pex = pex; st.meanG = nG ? sG / nG : 0;
    st.stn = STN.map(([, x, y]) => sample(x, y));
    let cm = 0, xm0 = 0;
    for (let x = 50; x <= 30000; x += 50) { const c = stackC(x, 0, P); if (c > cm) { cm = c; xm0 = x; } }
    st.cmax = cm; st.xmax = cm > 0.05 ? xm0 : 0; // газарт бараг хүрэхгүй (инверсээс дээш) үед x_max тодорхойгүй
  }
  function centerline() { // тэнхлэгийн дагуух концентраци → график
    const P = X.p, s1 = [], s2 = [];
    for (let x = 250; x <= 25000; x += 250) { const px = SX + x * st.wx, py = SY + x * st.wy; if (px < XMIN || px > -XMIN || py < -YMAX || py > YMAX) break; s1.push([x / 1000, +stackC(x, 0, P).toFixed(2)]); s2.push([x / 1000, +sample(px, py).toFixed(1)]); }
    X.plotSet(0, s1); X.plotSet(1, s2);
  }
  function sample(xm, ym) {
    const fx = clamp((xm - XMIN) / CELL - 0.5, 0, NX - 1.001), fy = clamp((YMAX - ym) / CELL - 0.5, 0, NY - 1.001), i = fx | 0, j = fy | 0, tx = fx - i, ty = fy - j, C = st.C;
    return lerp(lerp(C[j * NX + i], C[j * NX + i + 1], tx), lerp(C[(j + 1) * NX + i], C[(j + 1) * NX + i + 1], tx), ty);
  }

  /* ---- суурь газрын зураг, концентрацийн давхарга ---- */
  const TW = NX * 4, TH = NY * 4, [bcv, bc] = canvas(TW, TH), [mcv, mc] = canvas(TW, TH), [scv, scx] = canvas(NX, NY), mtex = ctex(mcv, true);
  {
    const img = bc.createImageData(TW, TH), d = img.data, COL = { 0: [214, 208, 192], 1: [205, 190, 160], 2: [206, 208, 214], 3: [194, 197, 205], 4: [180, 182, 188], 5: [176, 210, 232], 6: [190, 193, 198] };
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const xm = XMIN + (x + 0.5) * CELL / 4, ym = YMAX - (y + 0.5) * CELL / 4, lu = luOf(xm, ym), h = hgt(xm, ym);
      const sh = clamp(1 + ((hgt(xm - 60, ym) - h) * 0.9 + (h - hgt(xm, ym + 60)) * 0.6) / 40, 0.72, 1.18);
      let [cr, cg, cb] = COL[lu]; const snow = clamp((h - 120) / 260, 0, 0.6) * (lu === 0 ? 1 : 0.3); cr = lerp(cr, 245, snow); cg = lerp(cg, 246, snow); cb = lerp(cb, 248, snow);
      if (lu === 1 && ((x * 7 + y * 13) % 5 === 0)) { cr *= 0.82; cg *= 0.8; cb *= 0.78; }
      if ((lu === 2 || lu === 3) && (x % 6 === 0 || y % 6 === 0)) { cr *= 0.9; cg *= 0.9; cb *= 0.92; }
      const k = (y * TW + x) * 4; d[k] = cr * sh; d[k + 1] = cg * sh; d[k + 2] = cb * sh; d[k + 3] = 255;
    }
    bc.putImageData(img, 0, 0);
    const px = (xm) => (xm - XMIN) / CELL * 4, py = (ym) => (YMAX - ym) / CELL * 4;
    bc.beginPath(); for (let xm = XMIN; xm <= -XMIN; xm += 250) { const y = py(yr(xm)); xm === XMIN ? bc.moveTo(px(xm), y) : bc.lineTo(px(xm), y); } bc.strokeStyle = "#7fb3d5"; bc.lineWidth = 3; bc.stroke();
    bc.beginPath(); for (let xm = XMIN + 1500; xm <= -XMIN - 1500; xm += 500) { const y = py(yr(xm) + 1250 + 180 * Math.sin(xm / 3000)); xm === XMIN + 1500 ? bc.moveTo(px(xm), y) : bc.lineTo(px(xm), y); } bc.strokeStyle = "rgba(255,255,255,.85)"; bc.lineWidth = 1.6; bc.stroke();
    line(bc, px(-13000), py(-4400), px(-9800), py(-4600), 3, "#6b7280");
  }
  const LT = lut([[0, "#1a9850"], [1 / 8, "#91cf60"], [2 / 8, "#d9ef8b"], [3 / 8, "#fee08b"], [4 / 8, "#fc8d59"], [5 / 8, "#d73027"], [6 / 8, "#a50026"], [7 / 8, "#6a1b6a"], [1, "#3b0a45"]]);
  const tOf = pw([0, 15, 35, 50, 100, 200, 300, 500, 1000]);
  const simg = scx.createImageData(NX, NY);
  function iso(c, lev, col, wd) { // marching squares (эсийн төвүүдээр)
    const C = st.C, k = 4; c.beginPath();
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = C[j * NX + i], b = C[j * NX + i + 1], cc = C[(j + 1) * NX + i + 1], d = C[(j + 1) * NX + i];
      const m = (a > lev ? 8 : 0) | (b > lev ? 4 : 0) | (cc > lev ? 2 : 0) | (d > lev ? 1 : 0); if (!m || m === 15) continue;
      const x0 = (i + 0.5) * k, y0 = (j + 0.5) * k, t = (u, v) => clamp((lev - u) / ((v - u) || 1e-9), 0, 1);
      const T_ = [x0 + t(a, b) * k, y0], R_ = [x0 + k, y0 + t(b, cc) * k], B_ = [x0 + t(d, cc) * k, y0 + k], L_ = [x0, y0 + t(a, d) * k];
      const seg = (p, q) => { c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); };
      switch (m) { case 1: case 14: seg(L_, B_); break; case 2: case 13: seg(B_, R_); break; case 3: case 12: seg(L_, R_); break; case 4: case 11: seg(T_, R_); break;
        case 5: seg(L_, T_); seg(B_, R_); break; case 6: case 9: seg(T_, B_); break; case 7: case 8: seg(L_, T_); break; case 10: seg(T_, R_); seg(L_, B_); break; }
    }
    c.strokeStyle = col; c.lineWidth = wd; c.stroke();
  }
  function paint() {
    const C = st.C, d = simg.data;
    for (let k = 0; k < NX * NY; k++) { const c = C[k], i = Math.round(tOf(c) * 255) * 3, a = clamp((c - 6) / 24, 0, 1) * 0.74; d[k * 4] = LT[i]; d[k * 4 + 1] = LT[i + 1]; d[k * 4 + 2] = LT[i + 2]; d[k * 4 + 3] = a * 255; }
    scx.putImageData(simg, 0, 0);
    mc.drawImage(bcv, 0, 0); mc.imageSmoothingEnabled = true; mc.drawImage(scv, 0, 0, TW, TH);
    iso(mc, 50, "rgba(127,29,29,.95)", 1.6); iso(mc, 300, "rgba(59,7,100,.9)", 1.2);
    mtex.needsUpdate = true;
  }

  /* ---- 3D ---- */
  plinth(X, 14.4, 6.4, BASE, XO, 0);
  { // газрын гадарга + хажуугийн хана
    const nv = (NX + 1) * (NY + 1), pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const k = j * (NX + 1) + i, xm = XMIN + i * CELL, ym = YMAX - j * CELL;
      pos[k * 3] = ux(xm); pos[k * 3 + 1] = uy(Math.max(-6, hgt(xm, ym))) + 0.004; pos[k * 3 + 2] = uz(ym); uv[k * 2] = i / NX; uv[k * 2 + 1] = 1 - j / NY; }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const tm = mesh(g, new T.MeshStandardMaterial({ map: mtex, roughness: 0.95 })); X.g.add(tm);
    X.tag(tm, "Хотын рельеф (босоо масштаб 8×) — PM2.5-ын газрын түвшний зураглал");
    const sk = [], push = (x1, y1, z1, x2, y2, z2) => sk.push(x1, BASE, z1, x2, BASE, z2, x2, y2, z2, x1, BASE, z1, x2, y2, z2, x1, y1, z1);
    const P = (i, j) => { const k = (j * (NX + 1) + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; };
    for (let i = 0; i < NX; i++) { const a = P(i, NY), b = P(i + 1, NY); push(...a, ...b); const c = P(i + 1, 0), d = P(i, 0); push(...c, ...d); }
    for (let j = 0; j < NY; j++) { const a = P(0, j), b = P(0, j + 1); push(...a, ...b); const c = P(NX, j + 1), d = P(NX, j); push(...c, ...d); }
    const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(new Float32Array(sk), 3)); sg.computeVertexNormals();
    X.g.add(mesh(sg, own(X, "#7c6a52", { r: 0.95, side: true })));
  }
  // барилга, гэр (instanced)
  const m4 = new T.Matrix4(), cTmp = new T.Color();
  { const NB = 190, im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new T.MeshStandardMaterial({ roughness: 0.7 }), NB); let n = 0, guard = 0;
    while (n < NB && guard++ < 20000) { const xm = -9500 + R() * 20000, ym = -3600 + R() * 6200, lu = luOf(xm, ym); if (lu !== 2 && lu !== 3) continue;
      const hm = lu === 3 ? 40 + R() * 70 : 15 + R() * 35, w = (lu === 3 ? 0.07 : 0.05) + R() * 0.05; m4.makeScale(w, hm * VS, w * (0.8 + R() * 0.6)); m4.setPosition(ux(xm), uy(hgt(xm, ym)), uz(ym)); im.setMatrixAt(n, m4);
      im.setColorAt(n, cTmp.set(["#e5e7eb", "#cbd5e1", "#d6d3d1", "#94a3b8"][n % 4]).convertSRGBToLinear()); n++; }
    im.count = n; X.g.add(im); X.tag(im, "Орон сууцны хороолол, хотын төв"); }
  { const NGr = 560, im = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), new T.MeshStandardMaterial({ color: X.col("#f5f5f4"), roughness: 0.8 }), NGr); let n = 0, guard = 0;
    while (n < NGr && guard++ < 30000) { const xm = -12500 + R() * 25000, ym = 1500 + R() * 4200; if (luOf(xm, ym) !== 1) continue; m4.makeScale(0.016, 0.014, 0.016); m4.setPosition(ux(xm), uy(hgt(xm, ym)), uz(ym)); im.setMatrixAt(n++, m4); }
    im.count = n; X.g.add(im); X.tag(im, "Гэр хороолол: ~200 мян өрх, зуухны нам яндан (≈ 4–8 м)"); }
  // ТЦС-4: яндан, уурын зуухны байр, хөргөх цамхаг
  const [stc, stx] = canvas(8, 64); for (let i = 0; i < 8; i++) { stx.fillStyle = i % 2 ? "#f8fafc" : "#dc2626"; stx.fillRect(0, i * 8, 8, 8); }
  const stack = mesh(new T.CylinderGeometry(0.034, 0.055, 1, 16).translate(0, 0.5, 0), new T.MeshStandardMaterial({ map: ctex(stc), roughness: 0.6 })); stack.position.set(ux(SX), uy(hgt(SX, SY)), uz(SY)); X.g.add(stack);
  X.tag(stack, "ТЦС-4-ийн яндан: d = 8 м, w = 20 м/с, T = 140 °C");
  X.add(X.box(0.42, 0.24, 0.26, "#9ca3af"), ux(SX) + 0.32, uy(hgt(SX + 640, SY)), uz(SY));
  for (const dx of [0.55, 0.85]) X.add(X.lathe([[0.16, 0], [0.12, 0.2], [0.1, 0.3], [0.11, 0.4]], "#d6d3d1", { side: 2 }), ux(SX) + dx, uy(hgt(SX + dx * 2000, SY - 500)), uz(SY - 500));
  // утааны тоосонцор (ТЦС) ба гэрийн утаа
  const NP = 240, plume = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial({ color: X.col("#6b6560"), transparent: true, opacity: 0.22, depthWrite: false, roughness: 1 }), NP);
  plume.instanceMatrix.setUsage(T.DynamicDrawUsage); plume.frustumCulled = false; X.g.add(plume);
  const PP = Array.from({ length: NP }, () => ({ ph: R(), gy: clamp(gauss(R), -2.4, 2.4), gz: clamp(gauss(R), -2.4, 2.4), s: 0.7 + R() * 0.6 }));
  const NSM = 150, smoke = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshStandardMaterial({ color: X.col("#8a7f73"), transparent: true, opacity: 0.22, depthWrite: false, roughness: 1 }), NSM);
  smoke.instanceMatrix.setUsage(T.DynamicDrawUsage); smoke.frustumCulled = false; X.g.add(smoke);
  const SMP = Array.from({ length: NSM }, (_, i) => ({ g: i % GER.length, ox: gauss(R) * 300, oy: gauss(R) * 300, ph: R(), s: 0.6 + R() * 0.8 }));
  // инверсийн давхарга
  const lid = mesh(new T.PlaneGeometry(14, 6).rotateX(-Math.PI / 2), own(X, "#f97316", { op: 0.12, side: true })); lid.position.x = XO; lid.renderOrder = 5; X.g.add(lid);
  lid.add(new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(14, 6).rotateX(-Math.PI / 2)), new T.LineBasicMaterial({ color: X.col("#ea580c"), transparent: true, opacity: 0.8 })));
  // хэмжилтийн станцууд
  const stL = STN.map(([n, x, y]) => { const yb = uy(hgt(x, y)); X.add(X.cyl(0.018, 0.018, 0.3, "#0f766e", { m: 0.4 }), ux(x), yb, uz(y)); X.add(X.box(0.09, 0.07, 0.09, "#14b8a6"), ux(x), yb + 0.3, uz(y)); return X.label(n, [ux(x), yb + 0.42, uz(y)]); });
  // луужин, салхины сум (тавцангийн баруун урд буланд)
  const [ccv, cc] = canvas(256, 256); { cc.fillStyle = "#f8fafc"; cc.beginPath(); cc.arc(128, 128, 124, 0, TAU); cc.fill(); cc.strokeStyle = "#334155"; cc.lineWidth = 4; cc.stroke();
    for (let a = 0; a < 360; a += 30) { const r0 = a % 90 ? 104 : 92; line(cc, 128 + Math.sin(a * D2R) * r0, 128 - Math.cos(a * D2R) * r0, 128 + Math.sin(a * D2R) * 118, 128 - Math.cos(a * D2R) * 118, 3, "#334155"); }
    [["Х", 0], ["З", 90], ["Ө", 180], ["Б", 270]].forEach(([s, a]) => txt(cc, s, 128 + Math.sin(a * D2R) * 70, 128 - Math.cos(a * D2R) * 70, { f: F(40, 800), a: "center", c: a ? "#334155" : "#dc2626" })); }
  const comp = mesh(new T.CircleGeometry(0.42, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: ctex(ccv), roughness: 0.6 })); comp.position.set(7.35, 0.012, -2.5); X.g.add(comp);
  const arrow = new T.Group(); arrow.position.set(7.35, 0.08, -2.5); X.g.add(arrow);
  { const am = own(X, "#0ea5e9", { r: 0.4 }), sh = mesh(new T.CylinderGeometry(0.03, 0.03, 0.6, 10).rotateZ(Math.PI / 2), am), hd = mesh(new T.ConeGeometry(0.08, 0.2, 14).rotateZ(-Math.PI / 2), am); sh.position.x = -0.05; hd.position.x = 0.32; arrow.add(sh, hd); }
  const lbW = X.label("", [7.0, 0.62, -2.5]), lbS = X.label("", [ux(SX), 1.4, uz(SY)]), lbL = X.label("", [XO - 5.4, 1, -2.7]);
  X.label("Гэр хороолол (зуух)", [ux(-1500), uy(hgt(-1500, 3700)) + 0.35, uz(3700)]);
  const ovL = X.overlay({ title: "PM2.5, мкг/м³ — газрын түвшин", w: 300, h: 66 });
  function drawLegend() { const c = ovL.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, ovL.W, ovL.H);
    colorbar(c, LT, 10, 8, ovL.W - 20, 13, [[0, "0"], [15, "15"], [35, "35"], [50, "50"], [100, "100"], [200, "200"], [300, "300"], [500, "500"], [1000, "1000"]], tOf);
    const xn = 10 + tOf(50) * (ovL.W - 21); line(c, xn, 4, xn, 25, 2, "#ffffff");
    txt(c, `Хамгийн их ${sp(st.max)} · норм (50) давсан ${nf(st.pct, 0)} % талбай`, 10, 52, { f: F(11, 700), c: "#fde68a" }); }

  /* ---- шинэчлэл ---- */
  const dirN = (d) => ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"][Math.round(((d % 360) + 360) % 360 / 45) % 8];
  function refresh() {
    compute(); centerline(); paint(); drawLegend();
    const P = X.p, Lm = +P.lid;
    stack.scale.y = P.hs * VS; setL(lbS, `ТЦС-4: H = ${sp(P.hs)} + Δh ${sp(st.dhF)} = ${sp(st.H)} м`); lbS.pos[1] = uy(hgt(SX, SY)) + P.hs * VS + 0.15;
    lid.visible = !!P.inv; lid.position.y = uy(Lm); lbL.pos[1] = uy(Lm) + 0.05; lbL.show(!!P.inv); setL(lbL, `Инверсийн давхарга L = ${sp(Lm)} м`);
    arrow.rotation.y = Math.atan2(st.wy, st.wx); setL(lbW, `Салхи ${nf(+P.u, 1)} м/с, ${dirN(+P.dir)} зүгээс`);
    stL.forEach((l, i) => { setL(l, `${STN[i][0]}: ${sp(st.stn[i])}`); l.el.classList.toggle("hot", st.stn[i] > 50); });
  }
  const cmS = () => (st.cmax > 0.05 ? `${nf(st.cmax, 1)} / ${nf(st.xmax / 1000, 1)}` : "≈ 0 / —");
  function rowFor(cls) { return [cls, nf(+X.p.u, 1), X.p.inv ? sp(+X.p.lid) : "—", sp(st.H), nf(st.cmax, 1), st.cmax > 0.05 ? nf(st.xmax / 1000, 2) : "—", sp(st.max), nf(st.pct, 1)]; }
  function preset(v) { for (const [k, val] of Object.entries(v)) X.setParam(k, val); st.dirty = true; }

  return {
    title: "Утааны тархалт — Гауссын загвар, Паскуиллийн тогтворшил, инверси, PM2.5 зураглал",
    goal: "Улаанбаатарын хөндийн загвар дээр ТЦС-ын өндөр яндан ба гэр хорооллын олон нам зуухнаас ялгарах PM2.5-ын газрын түвшний концентрацийг <b>Гауссын утааны загвараар</b> тооцож, салхи, Паскуиллийн тогтворшлын ангилал (A–F), <b>өвлийн инверсийн давхарга</b>, яндангийн өндөр ба <b>Бриггсийн хөөрөлт</b>-ийн нөлөөг судлах; үр дүнг <b>MNS 4585:2016</b>-ийн 24 цагийн норм (50 мкг/м³)-тай харьцуулах.",
    kit: ["Хотын рельефийн загвар 28 × 12 км (хэвтээ 1:20 000, босоо 8×)", "ТЦС-ын яндан (h = 100–300 м, d = 8 м)", "Гэр хорооллын зуухны 40 бөөгнөрөл (талбайн эх үүсвэр)", "Агаарын чанарын 4 станц (PM2.5)", "Салхины хэмжүүр, луужин", "Инверсийн давхаргын загвар (радиозонд)"],
    theory: `<p><b>Гауссын утааны загвар</b> (газар ба инверсийн давхаргаас олон тусгалтай):<br>C(x,y,0) = Q / (2π·u·σ<sub>y</sub>·σ<sub>z</sub>) · e<sup>−y²/2σ<sub>y</sub>²</sup> · Σ<sub>n</sub> [e<sup>−(2nL−H)²/2σ<sub>z</sub>²</sup> + e<sup>−(2nL+H)²/2σ<sub>z</sub>²</sup>]; σ<sub>z</sub> &gt; 1.6L үед бүрэн холилдсон: C = Q·e<sup>−y²/2σ<sub>y</sub>²</sup> / (√(2π)·u·σ<sub>y</sub>·L).</p>
<p><b>σ<sub>y</sub>, σ<sub>z</sub></b> — Бриггсийн томьёо: хот (МакЭлрой–Пулер), жишээ нь D: σ<sub>y</sub> = 0.16x(1+0.0004x)<sup>−½</sup>, σ<sub>z</sub> = 0.14x(1+0.0003x)<sup>−½</sup>; хөдөө (Паскуилл–Гиффорд). Салхины хурд өндрөөр: u(z) = u<sub>10</sub>(z/10)<sup>p</sup>.</p>
<p><b>Бриггсийн хөөрөлт:</b> хөвөх урсгал F = g·w·d²/4·(T<sub>s</sub>−T<sub>a</sub>)/T<sub>s</sub> (энд ≈ ${sp(FB)} м⁴/с³, T<sub>a</sub> = −25 °C). Тогтворгүй/саармаг: Δh = 38.71·F<sup>0.6</sup>/u (F ≥ 55); тогтвортой (E, F): Δh = 2.6·(F/(u·s))<sup>⅓</sup>, s = (g/T<sub>a</sub>)·∂θ/∂z; ойрын бүсэд Δh(x) = 1.6·F<sup>⅓</sup>x<sup>⅔</sup>/u. H = h<sub>s</sub> + Δh ≥ L бол утаа инверсийн давхаргаас дээш гарч газарт хүрэхгүй.</p>
<p><b>Гэр хорооллын зуух</b> — 40 талбайн эх үүсвэр (σ<sub>y0</sub> = 350 м — виртуал эх үүсвэрийн зай, σ<sub>z0</sub> = 15 м, H = 8 м). Дэвсгэр 15 мкг/м³. Норм: MNS 4585:2016 — PM2.5 24 ц 50, жил 25 мкг/м³; ДЭМБ 2021 — 15 мкг/м³. Тооцоо нь тогтмол цаг уурын нөхцөлд (24 ц үргэлжилсэн) тэнцвэржсэн утга; рельефийн нөлөөг тооцоогүй (хавтгай газар).</p>`,
    safety: "PM2.5 &gt; 150 мкг/м³ үед гадаа удаан байхгүй, N95/KN95 амны хаалт хэрэглэх; хүүхэд, ахмад настан, зүрх-уушгины өвчтэй хүмүүс гадаа хөдөлгөөн хийхгүй. Загвар нь хялбаршуулсан тул зөвшөөрлийн шийдвэрт AERMOD/CALPUFF зэрэг баталгаажсан загвар хэрэглэнэ.",
    steps: ["Салхины хурд, чиглэл, тогтворшлын ангиллыг өөрчилж газрын түвшний PM2.5 зураглалыг ажиглах", "Инверсийн давхаргыг асааж, өндрийг нь өөрчлөн утаа хуримтлагдахыг харах", "Яндангийн өндөр, ялгарлыг өөрчилж Бриггсийн хөөрөлт, C_max ба x_max-ыг тодорхойлох", "Гэр хорооллын түлшний хувилбарыг харьцуулах", "Үр дүнг бүртгэж MNS 4585-ын нормтой харьцуулах", "A–F ангиллаар харьцуулалт хийж дүгнэх"],
    params: [
      { k: "u", n: "Салхины хурд u₁₀", u: "м/с", min: 0.5, max: 10, step: 0.1, v: 1.5 },
      { k: "dir", n: "Салхи салхилах зүг (0° — хойд)", u: "°", min: 0, max: 350, step: 10, v: 290 },
      { k: "stab", n: "Паскуиллийн тогтворшлын ангилал", opts: CLS.map((c) => [c, CLN[c]]), v: "F" },
      { k: "surf", n: "σ-ийн томьёо (гадаргуу)", opts: [["u", "Хот — Briggs (McElroy–Pooler)"], ["r", "Хөдөө — Pasquill–Gifford"]], v: "u" },
      { k: "inv", n: "Инверсийн давхарга (тусгал)", bool: true, v: true },
      { k: "lid", n: "Инверсийн доод хилийн өндөр L", u: "м", min: 100, max: 1500, step: 25, v: 350 },
      { k: "hs", n: "ТЦС-ын яндангийн өндөр h_s", u: "м", min: 100, max: 300, step: 10, v: 250 },
      { k: "q", n: "ТЦС-ын PM2.5 ялгарал", u: "г/с", min: 0, max: 400, step: 5, v: 60 },
      { k: "qs", n: "Гэр хорооллын нийт ялгарал", u: "г/с", min: 0, max: 1500, step: 25, v: 650 },
      { k: "fuel", n: "Гэр хорооллын түлш", opts: Object.entries(FUEL).map(([k, v]) => [k, v[1]]), v: "coal" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "scan", n: "A–F ангиллыг харьцуулах", icon: "shuffle" }, { k: "night", n: "Өвлийн шөнө (F, инверси)", icon: "eye" }, { k: "day", n: "Хаврын өдөр (B, салхитай)", icon: "eye" }],
    chart: { x: "Салхины доош зай (ТЦС-ээс), км", y: "PM2.5, мкг/м³", series: [{ n: "ТЦС-4 яндан (тэнхлэг)", c: "#7c3aed" }, { n: "Нийт (тэнхлэгийн дагуу)", c: "#dc2626" }], xr: [0, 25], lines: [{ y: 50, n: "MNS 4585: 50", c: "#e11d48" }, { y: 15, n: "ДЭМБ 2021: 15", c: "#16a34a" }] },
    cols: ["Ангилал", "u₁₀, м/с", "L, м", "H_эф, м", "C_max ТЦС, мкг/м³", "x_max, км", "Хамгийн их PM2.5", "Норм давсан талбай, %"],
    view: { pos: [-0.3, 10.3, 14.5], target: [-0.3, 0.7, -0.1] },
    reset() { st.dirty = true; },
    onParam(k) {
      st.dirty = true;
      if (k === "u" || k === "dir" || k === "stab" || k === "surf") X.step(0); else if (k === "inv" || k === "lid") X.step(1); else if (k === "hs" || k === "q") X.step(2); else if (k === "fuel" || k === "qs") X.step(3);
    },
    onAction(k) {
      if (k === "rec") { if (st.dirty) { st.dirty = false; refresh(); } X.row(rowFor(X.p.stab)); X.step(4); st.rec++;
        X.result(`<b>${CLN[X.p.stab]}</b>, u = ${nf(+X.p.u, 1)} м/с: ТЦС-ын утааны эффектив өндөр H = ${sp(st.H)} м ${st.above ? "— <b>инверсийн давхаргаас дээш</b>, газарт бараг хүрэхгүй" : st.cmax > 0.05 ? `, C<sub>max</sub> = ${nf(st.cmax, 1)} мкг/м³ (${nf(st.xmax / 1000, 1)} км-т)` : ", газрын түвшинд нөлөө бараг үгүй"}. Хотын хамгийн их PM2.5 = <b>${sp(st.max)} мкг/м³</b> (норм 50-аас ${nf(st.max / 50, 1)} дахин), норм давсан бүсэд ≈ ${sp(st.pex / 1000)} мян хүн амьдарна.`); }
      else if (k === "scan") { const cur = X.p.stab, out = [];
        for (const c of CLS) { X.p.stab = c; compute(); X.row(rowFor(c)); out.push([c, st.max]); }
        X.p.stab = cur; st.dirty = true; X.step(5);
        const worst = out.reduce((a, b) => (b[1] > a[1] ? b : a));
        X.result(`Ижил ялгаралтай үед хамгийн их бохирдол <b>${worst[0]}</b> ангилалд (${sp(worst[1])} мкг/м³). Тогтвортой (E–F) агаар, сул салхи, нам инверсийн үед гэр хорооллын нам яндангийн утаа <b>газрын ойролцоо хуримтлагдана</b>, харин ТЦС-ын өндөр яндангийн утаа хөөрөлтөөр давхаргаас дээш гарна — газрын түвшний PM2.5-ын гол эх үүсвэр нь нам яндан.`); }
      else if (k === "night") { preset({ stab: "F", u: 1.0, inv: true, lid: 250, dir: 290 }); X.step(1); }
      else if (k === "day") { preset({ stab: "B", u: 5.0, inv: false, dir: 320 }); X.step(0); }
    },
    tick(dt) {
      st.t += dt;
      if (st.dirty && st.gate(dt)) { st.dirty = false; refresh(); }
      const P = X.p, cls = P.stab, urb = P.surf === "u", inv = !!P.inv, Lm = +P.lid, adv = st.us * 1400 * dt / 26000;
      for (let i = 0; i < NP; i++) { const p = PP[i]; p.ph = (p.ph + adv) % 1; const s = 30 + p.ph * 26000;
        sig(s, cls, urb); const H = P.hs + riseAt(s, st.us, st.dhF); let z = H + p.gz * GZ * 0.8;
        if (inv && H < Lm) { for (let q = 0; q < 4 && (z < 0 || z > Lm); q++) z = z < 0 ? -z : 2 * Lm - z; } else if (inv) { if (z < Lm) z = 2 * Lm - z; } else if (z < 0) z = -z;
        const yc = p.gy * GY * 0.8, xm = SX + s * st.wx - yc * st.wy, ym = SY + s * st.wy + yc * st.wx;
        if (xm < XMIN || xm > -XMIN || ym < -YMAX || ym > YMAX || z > 1100) m4.makeScale(0, 0, 0);
        else { const r = clamp(0.022 + GY * SU * 0.4, 0.022, 0.17) * p.s; m4.makeScale(r, Math.min(r, 0.02 + GZ * VS * 0.5), r); m4.setPosition(ux(xm), BASE + z * VS, uz(ym)); }
        plume.setMatrixAt(i, m4); }
      plume.instanceMatrix.needsUpdate = true; plume.visible = P.q > 0;
      const ul = Math.max(0.5, +P.u), top = Math.min(inv ? Lm * 0.8 : 300, 160);
      for (let i = 0; i < NSM; i++) { const p = SMP[i]; p.ph = (p.ph + dt * (0.05 + ul * 0.02)) % 1; const [gx, gy] = GER[p.g], a = p.ph, d = a * 2600 * Math.min(1, ul / 2.5);
        const xm = gx + p.ox + d * st.wx, ym = gy + p.oy + d * st.wy, z = hgt(gx, gy) + 10 + top * Math.sqrt(a), r = (0.02 + a * 0.07) * p.s * (P.qs > 0 ? 1 : 0);
        if (Math.abs(xm) > -XMIN || Math.abs(ym) > YMAX) m4.makeScale(0, 0, 0); else { m4.makeScale(r, r * 0.7, r); m4.setPosition(ux(xm), uy(z), uz(ym)); } smoke.setMatrixAt(i, m4); }
      smoke.instanceMatrix.needsUpdate = true;
    },
    read() {
      return [["Салхи яндангийн өндөрт", nf(st.us, 2), "м/с"], ["Хөөрөлт Δh / H_эф", `${sp(st.dhF)} / ${sp(st.H)}`, "м"], ["Утаа ба инверси", !X.p.inv ? "инверсигүй" : st.above ? "давхаргаас дээш" : "давхаргын доор"],
        ["ТЦС: C_max / x_max", cmS(), "мкг/м³ / км"], ["Хамгийн их PM2.5", sp(st.max), "мкг/м³"], ["Гэр хорооллын дундаж", sp(st.meanG), "мкг/м³"],
        ["Норм (50) давсан талбай", nf(st.pct, 1), "%"], ["Норм давсан бүсийн хүн ам", `${sp(st.pex / 1000)} / ${sp(POPT / 1000)}`, "мян хүн"], ...STN.map(([n], i) => [n, sp(st.stn[i]), "мкг/м³"])];
    },
    snap: () => ({ rec: st.rec }),
    load(s) { st.rec = s?.rec || 0; st.dirty = true; },
  };
};

/* ======================= risk — үер ба газар хөдлөлтийн эрсдэлийн зураглал ======================= */
MODES.risk = (X) => {
  const NC = 28, NR = 14, CS = 250, U = 0.48, BASE = 0.14, VSR = 0.045, BHS = 0.015, N = NC * NR;
  const X0 = -NC * U / 2, Z0 = -NR * U / 2, cxu = (c) => X0 + (c + 0.5) * U, czu = (r) => Z0 + (r + 0.5) * U;
  const rc = (c) => 8.0 + 2.1 * Math.sin(c * 0.22 + 0.4); // голын тэнхлэгийн мөр (r = 0 — хойд)
  const R = rng(99);
  // Төрөл: val — барилгын өртөг (тэрбум ₮/эс), pop — хүн, V — сейсмийн эмзэг байдлын индекс, ff — үерт өртөх хэсэг (давхрын тоогоор), dd — гүн–хохирлын муруй
  const TY = [
    { k: "river", n: "Гол", val: 0, pop: 0, V: 0, ff: 0, dd: "res", h: 0, c: "#3b82c4" },
    { k: "park", n: "Цэцэрлэг, ногоон бүс", val: 0.4, pop: 0, V: 0.3, ff: 1, dd: "com", h: 0, c: "#5f9a4a" },
    { k: "ger", n: "Гэр хороолол", val: 5, pop: 450, V: 0.72, ff: 1, dd: "ger", h: 3, c: "#b89a68" },
    { k: "old", n: "Хуучин тоосгон/панел ОС (1960–90)", val: 70, pop: 2600, V: 0.70, ff: 0.35, dd: "res", h: 15, c: "#a88f78" },
    { k: "mod", n: "Шинэ төмөр бетон каркас ОС", val: 160, pop: 3600, V: 0.50, ff: 0.15, dd: "res", h: 42, c: "#8796ab" },
    { k: "com", n: "Худалдаа, оффис", val: 120, pop: 900, V: 0.46, ff: 0.4, dd: "com", h: 24, c: "#6f84a6" },
    { k: "ind", n: "Үйлдвэр, агуулах", val: 45, pop: 250, V: 0.60, ff: 0.9, dd: "ind", h: 9, c: "#8f8270" },
  ];
  const RIV = 0, PARK = 1, GER = 2, OLD = 3, MOD = 4, COM = 5, IND = 6;
  const DDX = [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6], DDC = { res: [0, 0.33, 0.49, 0.62, 0.72, 0.87, 0.93, 0.98, 1], com: [0, 0.38, 0.54, 0.66, 0.76, 0.88, 0.94, 0.98, 1], ind: [0, 0.28, 0.48, 0.63, 0.72, 0.86, 0.91, 0.96, 1], ger: [0, 0.45, 0.7, 0.85, 0.95, 1, 1, 1, 1] };
  const ddf = (cv, d) => { if (d <= 0) return 0; if (d >= 6) return 1; let i = 0; while (DDX[i + 1] < d) i++; return lerp(cv[i], cv[i + 1], (d - DDX[i]) / (DDX[i + 1] - DDX[i])); };
  const DFK = [0, 0.01, 0.10, 0.40, 0.80, 1.0], BIN = [1, 5, 10, 10, 5, 1];
  const mdr = (I, V) => { const mu = 2.5 * (1 + Math.tanh((I + 6.25 * V - 13.1) / 2.3)), p = clamp(mu / 5, 0, 1); let s = 0; for (let k = 1; k <= 5; k++) s += BIN[k] * p ** k * (1 - p) ** (5 - k) * DFK[k]; return s; };
  const muD = (I, V) => 2.5 * (1 + Math.tanh((I + 6.25 * V - 13.1) / 2.3));
  const TS = [2, 5, 10, 25, 50, 100, 200, 475, 1000, 2475], NT = TS.length;
  const stageT = (T) => 1.15 + 0.58 * -Math.log(-Math.log(1 - 1 / T)); // Гумбел: μ = 1.15 м, α = 0.58 м (жилийн дээд түвшин, энгийн түвшнээс)
  const LC = stageT(100) + 0.5;
  const Iref = (T) => 8.0 + 1.6 * Math.log10(T / 475); // MSK-64, II ангиллын хөрс
  // Эсийн өгөгдөл
  const E = new Float32Array(N), DR = new Float32Array(N), LU = new Uint8Array(N), SOIL = new Uint8Array(N), DFL = new Float32Array(N), RELOC = new Uint8Array(N), NORTH = new Uint8Array(N);
  const FA = [5.0, -0.5], FB = [16.5, 14.5], fdx = FB[0] - FA[0], fdy = FB[1] - FA[1], fl = Math.hypot(fdx, fdy);
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const k = r * NC + c, dr = r + 0.5 - rc(c + 0.5), d = Math.abs(dr) * CS, north = dr < 0; DR[k] = d; NORTH[k] = north ? 1 : 0;
    const riv = Math.abs(dr) < 0.55;
    E[k] = riv ? -1.2 : 1.1 + 2.9 * (1 - Math.exp(-d / 380)) + 0.011 * Math.max(0, d - 550) + (north ? 0.004 * Math.max(0, d - 500) : 0) + (R() - 0.5) * 0.6;
    let t;
    if (riv) t = RIV; else if (north && r <= 2) t = GER; else if (c >= 21 && d <= 760) t = GER; else if (c <= 3) t = d <= 900 ? IND : GER;
    else if (d < 260 && c >= 9 && c <= 15) t = PARK; else if (north && c >= 10 && c <= 16 && d > 700) t = COM; else if (north && c >= 4 && c <= 13) t = OLD; else if (north) t = MOD;
    else if (c >= 5 && c <= 20) t = d > 1100 ? PARK : MOD; else t = IND;
    LU[k] = t; SOIL[k] = riv ? 3 : d <= 650 && E[k] < 6 ? 3 : E[k] > 17 ? 1 : 2;
    DFL[k] = Math.abs((c + 0.5 - FA[0]) * fdy - (r + 0.5 - FA[1]) * fdx) / fl * CS;
    RELOC[k] = t === GER && E[k] < stageT(1000) + 0.3 ? 1 : 0;
  }
  const isRiv = (k) => LU[k] === RIV;
  const st = { m: { lev: false, ret: false, rel: false }, S: null, S0: null, Sx: {}, depth: new Float32Array(N), dirty: true, t: 0, fa: 1, shake: 0, rec: 0, gate: gate(8) };
  const typeOf = (k, m) => (m.rel && RELOC[k] ? PARK : LU[k]);
  const Vof = (t, m) => TY[t].V - (m.ret ? (t === OLD ? 0.16 : t === IND ? 0.1 : 0) : 0);
  const Icell = (k, T) => Iref(T) + (SOIL[k] - 2) + 0.6 * Math.exp(-DFL[k] / 600);
  function flood(stage, lev, out) { // голтой холбогдсон, түвшнээс нам эсүүд (4 хөрш); далан — давтал хүртэл хаана
    out.fill(0); const q = [], vis = new Uint8Array(N), blocked = lev && stage <= LC;
    for (let k = 0; k < N; k++) if (isRiv(k)) { vis[k] = 1; q.push(k); out[k] = stage - E[k]; }
    while (q.length) { const k = q.pop(), c = k % NC, r = (k / NC) | 0;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const cc = c + dc, rr2 = r + dr; if (cc < 0 || cc >= NC || rr2 < 0 || rr2 >= NR) continue; const n = rr2 * NC + cc;
        if (vis[n] || (blocked && isRiv(k))) continue; if (E[n] < stage) { vis[n] = 1; out[n] = stage - E[n]; q.push(n); } } }
    return out;
  }
  const dTmp = new Float32Array(N);
  function scen(m, wantCell) {
    const Lf = new Float64Array(NT), Le = new Float64Array(NT), cell = wantCell ? new Float32Array(N) : null, pf = new Float32Array(N), pe = new Float32Array(N);
    let eadF = 0, eadE = 0, popF = 0;
    for (let t = 0; t < NT; t++) {
      const T = TS[t]; flood(stageT(T), m.lev, dTmp);
      for (let k = 0; k < N; k++) { const ty = typeOf(k, m), o = TY[ty]; if (!o.val) { pf[k] = pe[k] = 0; continue; }
        const lf = isRiv(k) ? 0 : o.val * o.ff * ddf(DDC[o.dd], dTmp[k]), le = o.val * mdr(Icell(k, T), Vof(ty, m));
        Lf[t] += lf; Le[t] += le; if (T === 100 && dTmp[k] > 0.05) popF += o.pop;
        const dP = t ? 1 / TS[t - 1] - 1 / T : 0.5; // T = 1 үед L = 0 гэж үзнэ
        const af = 0.5 * ((t ? pf[k] : 0) + lf) * dP, ae = 0.5 * ((t ? pe[k] : 0) + le) * dP; eadF += af; eadE += ae; if (cell) cell[k] += af + ae;
        pf[k] = lf; pe[k] = le; }
    }
    const tl = 1 / TS[NT - 1]; for (let k = 0; k < N; k++) { eadF += pf[k] * tl; eadE += pe[k] * tl; if (cell) cell[k] += (pf[k] + pe[k]) * tl; }
    return { Lf, Le, eadF, eadE, ead: eadF + eadE, cell, popF };
  }
  const RIVLEN = (() => { let n = 0; for (let c = 0; c < NC; c++) n++; return n * CS / 1000; })();
  const cost = { lev: 2 * RIVLEN * 6.5, ret: 0, rel: 0 };
  for (let k = 0; k < N; k++) { const t = LU[k]; if (t === OLD || t === IND) cost.ret += (t === OLD ? 0.12 : 0.06) * TY[t].val; if (RELOC[k]) cost.rel += TY[GER].val + TY[GER].pop * 0.012; }
  const pvf = () => { const r = X.p.rate / 100; return (1 - (1 + r) ** -50) / r; };

  /* ---- 3D ---- */
  plinth(X, NC * U + 0.3, NR * U + 0.3, BASE, 0, 0);
  const city = new T.Group(); X.g.add(city);
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), cT = new T.Color();
  const terr = new T.InstancedMesh(new T.BoxGeometry(U * 0.985, 1, U * 0.985).translate(0, 0.5, 0), new T.MeshStandardMaterial({ roughness: 0.9 }), N); city.add(terr);
  const hTop = (k) => (Math.max(E[k], -1.2) + 3) * VSR;
  for (let k = 0; k < N; k++) { m4.makeScale(1, hTop(k), 1); m4.setPosition(cxu(k % NC), BASE, czu((k / NC) | 0)); terr.setMatrixAt(k, m4); terr.setColorAt(k, cT.set("#cccccc")); }
  X.tag(terr, "Газрын гадарга (босоо масштаб 21×), 250 × 250 м эс");
  const bld = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new T.MeshStandardMaterial({ roughness: 0.75 }), 2 * N); city.add(bld);
  const BOFF = Array.from({ length: N }, () => [(R() - 0.5) * 0.08, (R() - 0.5) * 0.08]);
  const gerM = new T.InstancedMesh(new T.LatheGeometry([[0.0001, 0], [0.05, 0], [0.05, 0.034], [0.014, 0.056], [0.0001, 0.058]].map(([x, y]) => new T.Vector2(x, y)), 10), new T.MeshStandardMaterial({ color: X.col("#f5f5f4"), roughness: 0.8 }), 4 * N); city.add(gerM);
  const watM = own(X, "#1565c0", { op: 0.78, r: 0.15, m: 0.1 }), wat = new T.InstancedMesh(new T.BoxGeometry(U, 1, U).translate(0, 0.5, 0), watM, N); wat.renderOrder = 3; city.add(wat);
  X.tag(wat, "Үерийн ус (T жилийн түвшин)");
  const levM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new T.MeshStandardMaterial({ color: X.col("#9ca3af"), roughness: 0.8 }), 4 * N); city.add(levM); X.tag(levM, "Далан: 100 жилийн үерийн түвшин + 0.5 м");
  const fltM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new T.MeshStandardMaterial({ color: X.col("#b91c1c"), emissive: X.col("#7f1d1d"), emissiveIntensity: 0.6 }), N); city.add(fltM); X.tag(fltM, "Идэвхтэй хагарал (жишээ) — ойр орчинд эрчим +0.6 баллаар өснө");
  { let n = 0; const ang = Math.atan2(fdy * U, fdx * U);
    for (let k = 0; k < N; k++) if (DFL[k] < CS * 0.55) { q4.setFromAxisAngle(v3.set(0, 1, 0), -ang); m4.compose(v3.set(cxu(k % NC), BASE + hTop(k), czu((k / NC) | 0)), q4, s3.set(U * 1.25, 0.03, 0.05)); fltM.setMatrixAt(n++, m4); }
    fltM.count = n; }
  { let n = 0; // далан: голтой хиллэсэн эсийн ирмэгээр
    for (let k = 0; k < N; k++) { if (isRiv(k)) continue; const c = k % NC, r = (k / NC) | 0;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const cc = c + dc, rr2 = r + dr; if (cc < 0 || cc >= NC || rr2 < 0 || rr2 >= NR || !isRiv(rr2 * NC + cc)) continue;
        const h = Math.max(0.03, (LC + 3) * VSR - hTop(k)); m4.makeScale(dc ? 0.06 : U, h, dc ? U : 0.06); m4.setPosition(cxu(c) + dc * (U / 2 - 0.03), BASE + hTop(k), czu(r) + dr * (U / 2 - 0.03)); levM.setMatrixAt(n++, m4); } }
    levM.count = n; }
  const lbRiv = X.label("Гол", [cxu(1), BASE + 0.5, czu(rc(1.5) - 0.5)]), lbF = X.label("Идэвхтэй хагарал", [cxu(FB[0] - 1.2), BASE + 1.0, Z0 + NR * U - 0.4]);
  const lbMax = X.label("", [0, 1, 0]), lbLev = X.label("", [cxu(13), BASE + 0.9, czu(rc(13.5) - 0.5)]);
  const ov = X.overlay({ title: "", w: 300, h: 66 });
  const LTS = {
    hf: lut([[0, "#dbeafe"], [0.3, "#60a5fa"], [0.65, "#1d4ed8"], [1, "#172554"]]),
    he: lut([[0, "#fef9c3"], [0.25, "#fde047"], [0.5, "#f97316"], [0.75, "#dc2626"], [1, "#4c0519"]]),
    ex: lut([[0, "#f1f5f9"], [0.35, "#a5b4fc"], [0.7, "#6366f1"], [1, "#312e81"]]),
    vu: lut([[0, "#dcfce7"], [0.4, "#facc15"], [0.7, "#f97316"], [1, "#991b1b"]]),
    rk: lut([[0, "#f0fdf4"], [0.2, "#fde68a"], [0.45, "#fb923c"], [0.7, "#dc2626"], [1, "#450a0a"]]),
  };
  const TOF = { hf: pw([0, 0.5, 1, 2, 3, 4]), he: pw([5, 6, 7, 8, 9, 10]), ex: pw([0, 5, 50, 100, 200]), vu: pw([0.3, 0.45, 0.6, 0.75]), rk: pw([0, 10, 50, 200, 500, 2000]) };
  const TICKS = { hf: [[0, "0"], [0.5, "0.5"], [1, "1"], [2, "2"], [3, "3"], [4, "4 м"]], he: [[5, "V"], [6, "VI"], [7, "VII"], [8, "VIII"], [9, "IX"], [10, "X"]], ex: [[0, "0"], [5, "5"], [50, "50"], [100, "100"], [200, "200"]], vu: [[0.3, "0.30"], [0.45, "0.45"], [0.6, "0.60"], [0.75, "0.75"]], rk: [[0, "0"], [10, "10"], [50, "50"], [200, "200"], [500, "500"], [2000, "2000"]] };
  const TITLE = { hf: "Үерийн гүн, м", he: "Газар хөдлөлтийн эрчим, MSK-64", ex: "Барилгын өртөг, тэрбум ₮ / эс", vu: "Сейсмийн эмзэг байдлын индекс V", rk: "Жилийн хүлээгдэх хохирол, сая ₮/жил/эс" };

  /* ---- тооцоо, будах ---- */
  function compute() {
    const P = X.p; st.m = { lev: !!P.lev, ret: !!P.ret, rel: !!P.rel };
    st.S = scen(st.m, true); st.S0 = scen({ lev: false, ret: false, rel: false }, false);
    for (const k of ["lev", "ret", "rel"]) st.Sx[k] = scen({ lev: k === "lev", ret: k === "ret", rel: k === "rel" }, false);
    st.T = +P.T; st.stage = stageT(st.T); flood(st.stage, st.m.lev, st.depth);
    st.over = st.m.lev && st.stage > LC; st.Ir = Iref(st.T);
    let af = 0, pf = 0, lf = 0, le = 0, mk = 0, mv = -1, pexp = 0;
    for (let k = 0; k < N; k++) { const ty = typeOf(k, st.m), o = TY[ty]; if (isRiv(k)) continue;
      const d = st.depth[k]; if (d > 0.05) { af += CS * CS / 1e6; pf += o.pop; } lf += o.val * o.ff * ddf(DDC[o.dd], d); le += o.val * mdr(Icell(k, st.T), Vof(ty, st.m));
      if (muD(Icell(k, st.T), Vof(ty, st.m)) >= 3) pexp += o.pop; if (st.S.cell[k] > mv) { mv = st.S.cell[k]; mk = k; } }
    Object.assign(st, { af, pf, lf, le, mk, mv, pexp });
    const toP = (L) => TS.map((T, i) => [+Math.log10(T).toFixed(3), +Math.max(L[i], 1e-3).toFixed(3)]).filter((p) => p[1] >= 0.05);
    X.plotSet(0, toP(st.S0.Lf)); X.plotSet(1, toP(st.S.Lf)); X.plotSet(2, toP(st.S0.Le)); X.plotSet(3, toP(st.S.Le));
  }
  function paint() {
    const mp = X.p.map, lt = LTS[mp], tOf = TOF[mp], m = st.m;
    for (let k = 0; k < N; k++) { const ty = typeOf(k, m), o = TY[ty]; let col;
      if (mp === "hf") col = cT.set(isRiv(k) ? "#3b82c4" : o.c).convertSRGBToLinear().multiplyScalar(0.8 + 0.2 * clamp(E[k] / 20, 0, 1));
      else if (mp === "he") col = lutSet(lt, tOf(Icell(k, st.T)), cT);
      else if (mp === "ex") col = isRiv(k) ? cT.set("#3b82c4").convertSRGBToLinear() : lutSet(lt, tOf(o.val), cT);
      else if (mp === "vu") col = isRiv(k) || !o.val ? cT.set(isRiv(k) ? "#3b82c4" : "#86b86a").convertSRGBToLinear() : lutSet(lt, tOf(Vof(ty, m)), cT);
      else col = isRiv(k) ? cT.set("#3b82c4").convertSRGBToLinear() : lutSet(lt, tOf(st.S.cell[k] * 1000), cT);
      terr.setColorAt(k, col);
      // барилга
      const c = k % NC, r = (k / NC) | 0, h = o.h * BHS, [ox, oz] = BOFF[k];
      const bc = mp === "hf" || mp === "he" ? cT.set(ty === OLD ? "#b39c84" : ty === MOD ? "#a7b1bf" : ty === COM ? "#8aa2c8" : "#9a948c").convertSRGBToLinear() : col.clone().lerp(cT.set("#ffffff"), 0.12);
      if (ty === OLD || ty === MOD || ty === COM || ty === IND) {
        const w1 = ty === IND ? 0.36 : ty === MOD ? 0.17 : 0.3, d1 = ty === IND ? 0.3 : ty === MOD ? 0.17 : 0.13;
        m4.makeScale(w1, h, d1); m4.setPosition(cxu(c) + ox - (ty === MOD ? 0.1 : 0), BASE + hTop(k), czu(r) + oz - (ty === OLD ? 0.1 : 0)); bld.setMatrixAt(2 * k, m4); bld.setColorAt(2 * k, bc);
        if (ty === IND) m4.makeScale(0, 0, 0); else { m4.makeScale(ty === MOD ? 0.17 : 0.3, ty === MOD ? h * 0.8 : h, ty === MOD ? 0.17 : 0.13); m4.setPosition(cxu(c) + ox + (ty === MOD ? 0.1 : 0), BASE + hTop(k), czu(r) + oz + (ty === OLD ? 0.1 : ty === MOD ? 0.08 : 0)); }
        bld.setMatrixAt(2 * k + 1, m4); bld.setColorAt(2 * k + 1, bc);
      } else { m4.makeScale(0, 0, 0); bld.setMatrixAt(2 * k, m4); bld.setMatrixAt(2 * k + 1, m4); bld.setColorAt(2 * k, bc); bld.setColorAt(2 * k + 1, bc); }
      for (let j = 0; j < 4; j++) { if (ty === GER) { m4.makeScale(1, 1, 1); m4.setPosition(cxu(c) + ((j & 1) - 0.5) * 0.22 + ox, BASE + hTop(k), czu(r) + ((j >> 1) - 0.5) * 0.22 + oz); } else m4.makeScale(0, 0, 0); gerM.setMatrixAt(4 * k + j, m4); }
    }
    for (const im of [terr, bld, gerM]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    levM.visible = st.m.lev;
    drawWater();
    const c = ov.ctx; ov.title(TITLE[mp] + (mp === "hf" || mp === "he" ? ` — T = ${st.T} жил` : "")); c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H);
    colorbar(c, lt, 10, 8, ov.W - 20, 13, TICKS[mp], tOf);
    const s = mp === "hf" ? `Түвшин ${nf(st.stage, 2)} м · үерт ${nf(st.af, 2)} км² · ${sp(st.pf)} хүн` : mp === "he" ? `II ангилал ${nf(st.Ir, 1)} · III: +1 · I: −1 балл` : mp === "ex" ? `Нийт ${sp(totVal)} тэрбум ₮ · ${sp(totPop / 1000)} мян хүн` : mp === "vu" ? (st.m.ret ? "Бэхжүүлэлт: хуучин ОС −0.16, үйлдвэр −0.10" : "μ_D = 2.5[1 + tanh((I + 6.25V − 13.1)/2.3)]") : `EAD ${nf(st.S.ead, 1)} тэрбум ₮/жил (үер ${nf(st.S.eadF, 1)} + г/х ${nf(st.S.eadE, 1)})`;
    txt(c, s, 10, 52, { f: F(11, 700), c: "#fde68a" });
    const mk = st.mk; lbMax.pos[0] = cxu(mk % NC); lbMax.pos[1] = BASE + hTop(mk) + 0.75; lbMax.pos[2] = czu((mk / NC) | 0); setL(lbMax, `EAD хамгийн их: ${sp(st.mv * 1000)} сая ₮/жил`); lbMax.show(mp === "rk");
    lbLev.show(st.m.lev); setL(lbLev, st.over ? "⚠ Далан давтагдсан (эвдрэл)" : `Далан: орой ${nf(LC, 2)} м`); lbLev.el.classList.toggle("hot", !!st.over);
  }
  let totVal = 0, totPop = 0; for (let k = 0; k < N; k++) { totVal += TY[LU[k]].val; totPop += TY[LU[k]].pop; }
  function drawWater() {
    const show = X.p.map === "hf", f = st.fa;
    for (let k = 0; k < N; k++) { const c = k % NC, r = (k / NC) | 0;
      if (isRiv(k)) { const lvl = show ? lerp(0, st.stage, f) : 0; m4.makeScale(1, Math.max(0.01, (lvl - E[k]) * VSR), 1); m4.setPosition(cxu(c), BASE + hTop(k), czu(r)); }
      else if (show && st.depth[k] > 0.02) { const d = Math.max(0, lerp(0, st.stage, f) - E[k]); if (d > 0.005) { m4.makeScale(1, d * VSR, 1); m4.setPosition(cxu(c), BASE + hTop(k), czu(r)); } else m4.makeScale(0, 0, 0); }
      else m4.makeScale(0, 0, 0);
      wat.setMatrixAt(k, m4); }
    wat.instanceMatrix.needsUpdate = true;
  }
  function refresh() { compute(); paint(); results(); }
  function bcr(k) { const d = st.S0.ead - st.Sx[k].ead; return { d, b: cost[k] > 0 ? d * pvf() / cost[k] : 0 }; }
  function results() {
    const ms = ["lev", "ret", "rel"].filter((k) => st.m[k]); if (!ms.length) { X.result(null); return; }
    const cst = ms.reduce((s, k) => s + cost[k], 0), dE = st.S0.ead - st.S.ead, b = cst > 0 ? dE * pvf() / cst : 0;
    X.result(`Арга хэмжээ (${ms.map((k) => ({ lev: "далан", ret: "сейсмийн бэхжүүлэлт", rel: "нүүлгэлт" })[k]).join(", ")}): EAD ${nf(st.S0.ead, 1)} → <b>${nf(st.S.ead, 1)} тэрбум ₮/жил</b> (−${nf(dE / st.S0.ead * 100, 0)} %). Зардал ${sp(cst)} тэрбум ₮, 50 жил, ${X.p.rate} %-ийн хорогдуулалттай <b>BCR = ${nf(b, 2)}</b> ${b >= 1 ? "— эдийн засгийн хувьд үр ашигтай" : "— үр ашиг хүрэлцэхгүй"}.`);
  }
  const mName = (m) => [m.lev && "Далан", m.ret && "Бэхжүүлэлт", m.rel && "Нүүлгэлт"].filter(Boolean).join(" + ") || "Арга хэмжээгүй";
  function rowOf(m, S) { const cst = (m.lev ? cost.lev : 0) + (m.ret ? cost.ret : 0) + (m.rel ? cost.rel : 0), dE = st.S0.ead - S.ead; return [mName(m), nf(S.eadF, 2), nf(S.eadE, 2), nf(S.ead, 2), cst ? sp(cst) : "0", cst ? nf(dE * pvf() / cst, 2) : "—"]; }

  return {
    title: "Эрсдэлийн зураглал — үер ба газар хөдлөлт: аюул × өртөлт × эмзэг байдал, EAD",
    goal: "Гол ба идэвхтэй хагарал дайрсан 7 × 3.5 км хотын хэсэгт <b>үерийн гүн</b> (давтагдах хугацаа T), <b>газар хөдлөлтийн эрчим</b> (хөрсний ангилал), өртөлт (барилгын өртөг, хүн ам) ба эмзэг байдлыг (гүн–хохирлын муруй, сейсмийн эмзэг байдлын индекс) нэгтгэн <b>эрсдэл = аюул × өртөлт × эмзэг байдал</b>-ыг тооцож, жилийн хүлээгдэх хохирлыг (EAD) давтагдах хугацаагаар интегралчлах; далан, сейсмийн бэхжүүлэлт, нүүлгэлтийн үр ашгийг (BCR) үнэлэх.",
    kit: ["Хотын хэсгийн растер загвар 28 × 14 эс (250 м), босоо 21×", "Голын жилийн дээд түвшний цуваа (Гумбелийн тархалт)", "Газар хөдлөлтийн аюулын муруй (MSK-64), хөрсний ангиллын зураг (БНбД 22-01-01*)", "Барилгын сан: төрөл, өртөг, хүн ам", "JRC гүн–хохирлын муруй (Ази), EMS-98 эмзэг байдлын индекс", "Далан, бэхжүүлэлт, нүүлгэлтийн зардлын тооцоо"],
    theory: `<p><b>Эрсдэл</b> R = H × E × V: аюул (H — үзэгдлийн эрчим ба давтамж), өртөлт (E — үнэ цэнэ, хүн ам), эмзэг байдал (V — хохирлын харьцаа).</p>
<p><b>Үер:</b> жилийн дээд түвшин Гумбелийн тархалттай: h<sub>T</sub> = μ + α·y<sub>T</sub>, y<sub>T</sub> = −ln(−ln(1 − 1/T)), μ = 1.15 м, α = 0.58 м. Голтой холбогдсон, h<sub>T</sub>-ээс нам эсүүд усанд автана (гүн d = h<sub>T</sub> − z). Хохирол = өртөг × f<sub>давхар</sub> × DF(d) (JRC Huizinga 2017, Ази). Далан: орой = h<sub>100</sub> + 0.5 м = ${nf(LC, 2)} м; түүнээс өндөр үерт далан давтагдаж эвдэрсэн гэж үзнэ (үлдэгдэл эрсдэл).</p>
<p><b>Газар хөдлөлт:</b> I(T) = 8.0 + 1.6·lg(T/475) (MSK-64, II ангиллын хөрс), хөрсний ангилал I/II/III: −1/0/+1 балл, хагарлаас: +0.6·e<sup>−r/600</sup>. Макросейсмийн арга (Лагомарсино–Жиовинацци): μ<sub>D</sub> = 2.5[1 + tanh((I + 6.25V − 13.1)/2.3)], эвдрэлийн зэрэг D0–D5 — биномиал тархалт (p = μ<sub>D</sub>/5), хохирлын коэффициент 0/0.01/0.10/0.40/0.80/1.0. Бэхжүүлэлтийн зардал: хуучин ОС өртгийн 12 %, үйлдвэр 6 %.</p>
<p><b>Жилийн хүлээгдэх хохирол:</b> EAD = ∫L dP ≈ Σ ½(L<sub>i</sub> + L<sub>i+1</sub>)(P<sub>i</sub> − P<sub>i+1</sub>), P = 1/T. <b>BCR</b> = ΔEAD·PVF / зардал, PVF = (1 − (1+r)<sup>−n</sup>)/r, n = 50 жил.</p>`,
    safety: "Үерийн аюултай бүсэд барилга барих, газар олгохыг хязгаарлана (Монгол Улсын Усны тухай хууль, голын хамгаалалтын бүс). Газар хөдлөлтийн 8–9 баллын бүсэд БНбД 22-01-01*-ийн дагуу зураг төслийг сейсмийн тооцоотой хийнэ; хуучин тоосгон барилгыг ашиглалтын явцад үнэлгээнд хамруулна.",
    steps: ["Үерийн аюулын зураглалыг давтагдах хугацаа T-ээр (10 → 1000 жил) үзэх", "Газар хөдлөлтийн эрчим, хөрсний ангилал, хагарлын нөлөөг харах", "Өртөлт ба эмзэг байдлын зураглалыг харьцуулах", "Эрсдэлийн (EAD) зураглал, эрсдэлийн муруйг шинжлэх", "Далан, сейсмийн бэхжүүлэлт, нүүлгэлтийн нөлөө ба BCR-ийг тооцох", "Хувилбаруудыг бүртгэж хамгийн үр ашигтай арга хэмжээг сонгох"],
    params: [
      { k: "map", n: "Зураглал", opts: [["hf", "Аюул: үерийн гүн (T)"], ["he", "Аюул: газар хөдлөлтийн эрчим (T)"], ["ex", "Өртөлт: барилгын өртөг"], ["vu", "Эмзэг байдал: сейсмийн индекс V"], ["rk", "Эрсдэл: жилийн хүлээгдэх хохирол (EAD)"]], v: "hf" },
      { k: "T", n: "Давтагдах хугацаа T", opts: [10, 25, 50, 100, 200, 475, 1000].map((t) => [t, t + " жил (P = " + (100 / t).toFixed(t >= 475 ? 2 : 1) + " %)"]), v: 100 },
      { k: "lev", n: "Далан (100 жил + 0.5 м)", bool: true, v: false },
      { k: "ret", n: "Сейсмийн бэхжүүлэлт (хуучин ОС, үйлдвэр)", bool: true, v: false },
      { k: "rel", n: "Үерийн бүсийн гэр хорооллыг нүүлгэх", bool: true, v: false },
      { k: "rate", n: "Хорогдуулалтын хүү r", u: "%", min: 3, max: 12, step: 0.5, v: 8 },
    ],
    actions: [{ k: "flood", n: "Үерийн сценари", icon: "drop", pri: true }, { k: "quake", n: "Газар хөдлөлтийн сценари", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "cmp", n: "Бүх хослолыг харьцуулах", icon: "shuffle" }],
    chart: { x: "lg T (T — давтагдах хугацаа, жил)", y: "Хохирол L(T), тэрбум ₮", logy: true, type: "both", xr: [0.25, 3.45], yr: [0.1, 30000], series: [{ n: "Үер", c: "#2563eb" }, { n: "Үер + а/х", c: "#7dd3fc" }, { n: "Г/х", c: "#dc2626" }, { n: "Г/х + а/х", c: "#fca5a5" }] },
    cols: ["Арга хэмжээ", "EAD үер, тэрбум ₮/жил", "EAD г/х, тэрбум ₮/жил", "EAD нийт", "Зардал, тэрбум ₮", "BCR"],
    view: { pos: [0, 10.9, 14.2], target: [0, 0.3, 0.55] },
    reset() { st.fa = 1; st.dirty = true; },
    onParam(k, v) {
      st.dirty = true;
      if (k === "map") X.step(v === "hf" ? 0 : v === "he" ? 1 : v === "rk" ? 3 : 2); else if (k === "T") X.step(X.p.map === "he" ? 1 : 0); else if (k === "lev" || k === "ret" || k === "rel") X.step(4);
    },
    onAction(k) {
      if (k === "flood") { if (X.p.map !== "hf") X.setParam("map", "hf"); st.fa = 0; st.dirty = true; X.step(0); }
      else if (k === "quake") { if (X.p.map !== "he") X.setParam("map", "he"); st.shake = 3.5; st.dirty = true; X.step(1);
        X.note(`T = ${X.p.T} жил: II ангилалд ${nf(Iref(+X.p.T), 1)} балл; хүнд эвдрэлтэй (μ_D ≥ 3) бүсэд ${sp((st.pexp || 0) / 1000)} мян хүн`); }
      else if (k === "rec") { if (st.dirty) { st.dirty = false; refresh(); } X.row(rowOf(st.m, st.S)); X.step(5); st.rec++; }
      else if (k === "cmp") { for (let i = 0; i < 8; i++) { const m = { lev: !!(i & 1), ret: !!(i & 2), rel: !!(i & 4) }; X.row(rowOf(m, scen(m, false))); }
        const best = ["lev", "ret", "rel"].map((q) => [q, bcr(q)]).sort((a, b) => b[1].b - a[1].b)[0];
        X.result(`Тус тусын BCR: далан ${nf(bcr("lev").b, 2)}, бэхжүүлэлт ${nf(bcr("ret").b, 2)}, нүүлгэлт ${nf(bcr("rel").b, 2)}. Хамгийн үр ашигтай нь <b>${({ lev: "далан", ret: "сейсмийн бэхжүүлэлт", rel: "нүүлгэлт" })[best[0]]}</b> (ΔEAD ${nf(best[1].d, 1)} тэрбум ₮/жил). Газар хөдлөлтийн EAD нь үерийнхээс ${nf(st.S0.eadE / Math.max(0.01, st.S0.eadF), 1)} дахин их — ховор боловч их хохиролтой үзэгдлийн жин өндөр.`); X.step(5); }
    },
    tick(dt) {
      st.t += dt;
      if (st.dirty && st.gate(dt)) { st.dirty = false; refresh(); }
      if (st.fa < 1) { st.fa = Math.min(1, st.fa + dt / 3); drawWater(); }
      if (st.shake > 0) { st.shake = Math.max(0, st.shake - dt); const a = clamp((Iref(+X.p.T) - 5) / 4, 0.1, 1.2) * 0.05 * Math.min(1, st.shake); city.position.set(Math.sin(st.t * 31) * a, 0, Math.sin(st.t * 23 + 1) * a * 0.6); }
      else if (city.position.x) city.position.set(0, 0, 0);
    },
    read() {
      if (!st.S) return [];
      const lb = bcr("lev").b, rb = bcr("ret").b, eb = bcr("rel").b;
      return [["T жилийн үерийн түвшин", nf(st.stage, 2), "м"], ["Үерт автах талбай / хүн ам", `${nf(st.af, 2)} км² / ${sp(st.pf)}`], ["Г/х эрчим (II ангилал)", nf(st.Ir, 1), "балл"],
        ["Хохирол L(T): үер / г/х", `${sp(st.lf)} / ${sp(st.le)}`, "тэрбум ₮"], ["EAD — үер", nf(st.S.eadF, 2), "тэрбум ₮/жил"], ["EAD — газар хөдлөлт", nf(st.S.eadE, 2), "тэрбум ₮/жил"],
        ["EAD нийт (арга хэмжээгүй)", nf(st.S0.ead, 2), "тэрбум ₮/жил"], ["BCR: далан / бэхж. / нүүлг.", `${nf(lb, 2)} / ${nf(rb, 2)} / ${nf(eb, 2)}`], ["Нийт өртөг / хүн ам", `${sp(totVal)} тэрбум ₮ / ${sp(totPop / 1000)} мян`]];
    },
    busy: () => st.fa < 1 || st.shake > 0,
    snap: () => ({ rec: st.rec }),
    load(s) { st.rec = s?.rec || 0; st.dirty = true; },
  };
};

/* ======================= wind — барилга хоорондын салхи (LBM D2Q9) ======================= */
MODES.wind = (X) => {
  // 400 × 300 м муж: хажуугийн гулсах хил хүртэл ≥ 80 м — бүдүүвчийн хаалт (blockage) хэт ихсэхээс сэргийлнэ
  const NX = 160, NY = 120, N = NX * NY, DXM = 2.5, CU = 0.06, BASE = 0.12, X0 = -NX * CU / 2, Z0 = -NY * CU / 2, IC = 60, JC = 60, SC = CU / DXM;
  const lx = (fi) => X0 + fi * CU, lz = (fj) => Z0 + (NY - fj) * CU; // торын тасралтгүй координат → 3D
  const TCX = lx(IC), TCZ = lz(JC);
  // Бүдүүвч: [x, y, өргөн (x), гүн (y), өндөр] метрээр, эргэх тавцангийн төвөөс (x — салхины дагуу, y — хойд); pr — хэмжилтийн P цэг (явган хүний зам)
  const LAY = {
    grid: { n: "Тор (3×3 хороолол, гудамж 16 м)", r: [-50, 0, 50].flatMap((x, a) => [-50, 0, 50].map((y, b) => [x, y, 34, 34, 18 + ((a * 3 + b) * 7) % 13])), pr: [0, 25], pn: "гудамж" },
    ven: { n: "Хос цамхаг — Вентури (завсар 14 м)", r: [[0, 25, 36, 36, 90], [0, -25, 36, 36, 84]], pr: [0, 0], pn: "завсар" },
    can: { n: "Гудамжны хавцал (H/W ≈ 1.2)", r: [[0, 22, 140, 20, 28], [0, -22, 140, 20, 28]], pr: [0, 0], pn: "хавцал" },
    court: { n: "Хашаат хороолол (дотор хашаа 60×60 м)", r: [[0, 40, 100, 20, 21], [0, -40, 100, 20, 21], [-40, 0, 20, 60, 21], [40, 19, 20, 22, 21], [40, -19, 20, 22, 21]], pr: [0, 0], pn: "хашаа" },
  };
  const CXq = [0, 1, 0, -1, 0, 1, -1, -1, 1], CYq = [0, 0, 1, 0, -1, 1, 1, -1, -1], Wq = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
  const OPP = [0, 3, 4, 1, 2, 7, 8, 5, 6], MIRY = [0, 1, 4, 3, 2, 8, 7, 6, 5];
  const U0 = 0.07, NU0 = 0.004, TAU0 = 3 * NU0 + 0.5, CSM = 0.17, AV = 1 / 700;
  const FEQ = new Float64Array(9); for (let q = 0; q < 9; q++) { const cu = CXq[q] * U0; FEQ[q] = Wq[q] * (1 + 3 * cu + 4.5 * cu * cu - 1.5 * U0 * U0); }
  const fA = new Float32Array(N * 9), fB = new Float32Array(N * 9), solid = new Uint8Array(N), vx = new Float32Array(N), vy = new Float32Array(N), um = new Float32Array(N);
  let fa = fA, fb = fB;
  const st = { run: true, steps: 0, spf: 3, dirty: true, t: 0, kmax: 0, kc: 0, cls: [0, 0, 0, 0, 0, 0], nEval: 1, gC: gate(8), gP: gate(4), rec: 0, bad: 0 };
  function raster() {
    const th = (+X.p.th || 0) * D2R, c = Math.cos(th), s = Math.sin(th), rs = LAY[X.p.lay].r; solid.fill(0);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const Xm = (i + 0.5 - IC) * DXM, Ym = (j + 0.5 - JC) * DXM, xl = Xm * c + Ym * s, yl = -Xm * s + Ym * c;
      for (const [x, y, w, d] of rs) if (Math.abs(xl - x) < w / 2 && Math.abs(yl - y) < d / 2) { solid[j * NX + i] = 1; break; } }
  }
  // SRC[n·9+q] — татах эх индекс (fa доторх): хөрш эс, хана — буцаан ойлт (өөрийн эсрэг чиглэл), хажуу хил — гулсалт (тольдсон), орох хил — −1 (тэнцвэр)
  const SRC = new Int32Array(N * 9), FLU = new Int32Array(N); let nFl = 0;
  function links() {
    nFl = 0;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const n = j * NX + i; if (solid[n]) continue; FLU[nFl++] = n;
      for (let q = 0; q < 9; q++) {
        let si = i - CXq[q], sj = j - CYq[q], qq = q;
        if (sj < 0 || sj >= NY) { sj = j; qq = MIRY[q]; }
        if (si < 0) { SRC[n * 9 + q] = -1; continue; }
        if (si >= NX) si = NX - 1;
        const sn = sj * NX + si; SRC[n * 9 + q] = solid[sn] ? n * 9 + OPP[q] : sn * 9 + qq;
      }
    }
  }
  function init() {
    for (let n = 0; n < N; n++) { const o = n * 9; for (let q = 0; q < 9; q++) fa[o + q] = solid[n] ? 0 : FEQ[q]; vx[n] = solid[n] ? 0 : U0; vy[n] = 0; um[n] = solid[n] ? 0 : U0; }
    links(); st.steps = 0;
  }
  const E1 = FEQ[1], E2 = FEQ[2], E3 = FEQ[3], E4 = FEQ[4], E5 = FEQ[5], E6 = FEQ[6], E7 = FEQ[7], E8 = FEQ[8], W0 = 4 / 9, W1 = 1 / 9, W5 = 1 / 36, SMG = 25.456 * CSM * CSM, T02 = TAU0 * TAU0;
  function step() {
    const A = fa, B = fb, S = SRC, av = 1 / Math.min(st.steps + 2, 700);
    for (let p = 0; p < nFl; p++) {
      const n = FLU[p], o = n * 9; let x;
      const f0 = A[o], f1 = (x = S[o + 1]) >= 0 ? A[x] : E1, f2 = (x = S[o + 2]) >= 0 ? A[x] : E2, f3 = (x = S[o + 3]) >= 0 ? A[x] : E3, f4 = (x = S[o + 4]) >= 0 ? A[x] : E4;
      const f5 = (x = S[o + 5]) >= 0 ? A[x] : E5, f6 = (x = S[o + 6]) >= 0 ? A[x] : E6, f7 = (x = S[o + 7]) >= 0 ? A[x] : E7, f8 = (x = S[o + 8]) >= 0 ? A[x] : E8;
      let rho = f0 + f1 + f2 + f3 + f4 + f5 + f6 + f7 + f8, mx = f1 - f3 + f5 - f6 - f7 + f8, my = f2 - f4 + f5 + f6 - f7 - f8;
      if (!(rho > 0.3 && rho < 3)) { st.bad++; rho = 1; mx = U0; my = 0; }
      let u = mx / rho, v = my / rho, us = u * u + v * v; if (us > 0.09) { const k = 0.3 / Math.sqrt(us); u *= k; v *= k; us = 0.09; }
      const b0 = 1 - 1.5 * us, r1 = W1 * rho, r5 = W5 * rho, c5 = u + v, c6 = v - u;
      const e0 = W0 * rho * b0, e1 = r1 * (b0 + 3 * u + 4.5 * u * u), e3 = r1 * (b0 - 3 * u + 4.5 * u * u), e2 = r1 * (b0 + 3 * v + 4.5 * v * v), e4 = r1 * (b0 - 3 * v + 4.5 * v * v);
      const e5 = r5 * (b0 + 3 * c5 + 4.5 * c5 * c5), e7 = r5 * (b0 - 3 * c5 + 4.5 * c5 * c5), e6 = r5 * (b0 + 3 * c6 + 4.5 * c6 * c6), e8 = r5 * (b0 - 3 * c6 + 4.5 * c6 * c6);
      const d1 = f1 - e1, d2 = f2 - e2, d3 = f3 - e3, d4 = f4 - e4, d5 = f5 - e5, d6 = f6 - e6, d7 = f7 - e7, d8 = f8 - e8, dd = d5 + d6 + d7 + d8;
      const pxx = d1 + d3 + dd, pyy = d2 + d4 + dd, pxy = d5 - d6 + d7 - d8, Q = Math.sqrt(pxx * pxx + pyy * pyy + 2 * pxy * pxy);
      const om = 2 / (TAU0 + Math.sqrt(T02 + SMG * Q / rho));
      B[o] = f0 + om * (e0 - f0); B[o + 1] = f1 - om * d1; B[o + 2] = f2 - om * d2; B[o + 3] = f3 - om * d3; B[o + 4] = f4 - om * d4;
      B[o + 5] = f5 - om * d5; B[o + 6] = f6 - om * d6; B[o + 7] = f7 - om * d7; B[o + 8] = f8 - om * d8;
      vx[n] = u; vy[n] = v; um[n] += (Math.sqrt(us) - um[n]) * av;
    }
    for (let j = 0; j < NY; j++) { const o = j * NX * 9; if (!solid[j * NX]) for (let q = 0; q < 9; q++) B[o + q] = FEQ[q]; }
    fa = B; fb = A; st.steps++;
    if (st.bad > 200) { st.bad = 0; init(); X.note("Тооцоо тогтворгүй болсон тул урсгалыг дахин эхлүүллээ", true); }
  }

  /* ---- дэлгэц: хурдны зураглал, урсгалын зураас ---- */
  const [mcv, mc] = canvas(NX, NY), mtex = ctex(mcv, true), img = mc.createImageData(NX, NY);
  const LTK = lut([[0, "#0b1d51"], [0.15, "#1d4ed8"], [0.32, "#06b6d4"], [0.47, "#22c55e"], [0.62, "#eab308"], [0.8, "#f97316"], [1, "#b91c1c"]]);
  const LAW = [["A", "Сууж амрах", 4, "#16a34a"], ["B", "Зогсох", 6, "#84cc16"], ["C", "Зугаалах", 8, "#facc15"], ["D", "Түргэн алхах", 10, "#f97316"], ["E", "Тав тухгүй", 15, "#dc2626"], ["S", "Аюултай (>15)", 99, "#7e22ce"]];
  const LAWC = LAW.map((l) => hex2rgb(l[3]));
  const lawOf = (v) => { for (let k = 0; k < 6; k++) if (v < LAW[k][2]) return k; return 5; };
  function paint() {
    const d = img.data, lw = X.p.view === "law", U = +X.p.U;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = j * NX + i, p = ((NY - 1 - j) * NX + i) * 4;
      if (solid[n]) { d[p] = 51; d[p + 1] = 65; d[p + 2] = 85; d[p + 3] = 255; continue; }
      if (lw) { const c = LAWC[lawOf(um[n] / U0 * U)]; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; }
      else { const k = Math.hypot(vx[n], vy[n]) / U0, li = Math.round(clamp(k / 2.2, 0, 1) * 255) * 3; d[p] = LTK[li]; d[p + 1] = LTK[li + 1]; d[p + 2] = LTK[li + 2]; }
      d[p + 3] = 255; }
    mc.putImageData(img, 0, 0); mtex.needsUpdate = true;
  }
  plinth(X, NX * CU + 0.4, NY * CU + 0.3, BASE, 0, 0, "#1f2937");
  const mapM = new T.MeshBasicMaterial({ map: mtex, toneMapped: false }), map = mesh(new T.PlaneGeometry(NX * CU, NY * CU).rotateX(-Math.PI / 2), mapM); map.position.set(0, BASE + 0.003, 0); X.g.add(map);
  X.tag(map, `Явган хүний түвшин (1.5–2 м) дэх хурдны зураглал — LBM D2Q9, ${NX} × ${NY} эс (2.5 м), 400 × 300 м`);
  // эргэх тавцан ба барилгууд
  const tt = new T.Group(); tt.position.set(TCX, BASE, TCZ); X.g.add(tt);
  const ring = mesh(new T.RingGeometry(108 * SC - 0.04, 108 * SC + 0.04, 96).rotateX(-Math.PI / 2), basic(X, { c: "#e2e8f0", op: 0.8 })); ring.position.y = 0.006; tt.add(ring);
  const nArr = new T.Group(); nArr.position.set(0, 0.01, -100 * SC); tt.add(nArr);
  nArr.add(mesh(new T.ConeGeometry(0.09, 0.22, 3).rotateX(-Math.PI / 2), basic(X, { c: "#f8fafc" }))); const lbN = X.label("Х", [0, 0, 0]);
  const bM = own(X, "#e7e5e4", { r: 0.7, op: 0.42 }), eM = new T.LineBasicMaterial({ color: X.col("#1e293b") }), pM = basic(X, { c: "#f0abfc" }), LG = {};
  for (const [k, L0] of Object.entries(LAY)) { const g = new T.Group(); tt.add(g); LG[k] = g;
    for (const [x, y, w, d, h] of L0.r) { const geo = new T.BoxGeometry(w * SC, h * SC, d * SC).translate(x * SC, h * SC / 2, -y * SC), m = mesh(geo, bM); g.add(m); g.add(new T.LineSegments(new T.EdgesGeometry(geo), eM)); X.tag(m, `${L0.n}: барилга ${w}×${d} м, өндөр ${h} м`); }
    const pm = mesh(new T.RingGeometry(0.045, 0.085, 24).rotateX(-Math.PI / 2), pM); pm.position.set(L0.pr[0] * SC, 0.014, -L0.pr[1] * SC); pm.renderOrder = 5; g.add(pm);
    X.tag(pm, `Хэмжилтийн P цэг (${L0.pn}) — K-ийн хугацааны дундаж`); }
  const lbP = X.label("P", [0, 0, 0]);
  // P цэгийн тор дахь индекс (бүдүүвч θ-оор эргэнэ: X = x·cosθ − y·sinθ, Y = x·sinθ + y·cosθ)
  const probe = () => { const th = (+X.p.th || 0) * D2R, [px, py] = LAY[X.p.lay].pr, Xm = px * Math.cos(th) - py * Math.sin(th), Ym = px * Math.sin(th) + py * Math.cos(th);
    return [clamp(Math.round(IC + Xm / DXM - 0.5), 0, NX - 1), clamp(Math.round(JC + Ym / DXM - 0.5), 0, NY - 1), Xm, Ym]; };
  // урсгалын зураас (LineSegments)
  const NPART = 650, ppos = new Float32Array(NPART * 6), pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(ppos, 3).setUsage(T.DynamicDrawUsage));
  const streaks = new T.LineSegments(pg, new T.LineBasicMaterial({ color: X.col("#ffffff"), transparent: true, opacity: 0.85, toneMapped: false })); streaks.frustumCulled = false; streaks.renderOrder = 4; X.g.add(streaks);
  const PX = new Float32Array(NPART), PY = new Float32Array(NPART), PA = new Float32Array(NPART), R = rng(17);
  const spawn = (k, inlet) => { PX[k] = inlet ? R() * 3 : R() * (NX - 2); PY[k] = 0.5 + R() * (NY - 1.5); PA[k] = R() * 200; };
  for (let k = 0; k < NPART; k++) spawn(k, false);
  const vel = (fx, fy, out) => { const i = clamp(fx - 0.5, 0, NX - 1.001), j = clamp(fy - 0.5, 0, NY - 1.001), i0 = i | 0, j0 = j | 0, tx = i - i0, ty = j - j0, a = j0 * NX + i0, b = a + NX;
    out[0] = lerp(lerp(vx[a], vx[a + 1], tx), lerp(vx[b], vx[b + 1], tx), ty); out[1] = lerp(lerp(vy[a], vy[a + 1], tx), lerp(vy[b], vy[b + 1], tx), ty); };
  const vv = [0, 0];
  function moveStreaks(ns) {
    const on = !!X.p.streak; streaks.visible = on; if (!on) return;
    for (let k = 0; k < NPART; k++) {
      vel(PX[k], PY[k], vv); PX[k] += vv[0] * ns * 1.6; PY[k] += vv[1] * ns * 1.6; PA[k] += 1;
      const ii = PX[k] | 0, jj = PY[k] | 0;
      if (PX[k] < 0 || PX[k] >= NX - 1 || PY[k] < 0.3 || PY[k] >= NY - 0.3 || solid[jj * NX + ii] || PA[k] > 320) spawn(k, R() < 0.35);
      const tl = 22, o = k * 6; ppos[o] = lx(PX[k]); ppos[o + 1] = BASE + 0.02; ppos[o + 2] = lz(PY[k]); ppos[o + 3] = lx(PX[k] - vv[0] * tl); ppos[o + 4] = BASE + 0.02; ppos[o + 5] = lz(PY[k] - vv[1] * tl);
    }
    pg.attributes.position.needsUpdate = true;
  }
  // орох урсгалын сум, хөндлөн огтлол
  const arM = own(X, "#38bdf8", { r: 0.4 });
  for (const z of [-2.4, 0, 2.4]) { const a = new T.Group(); a.position.set(X0 - 0.5, BASE + 0.12, z); X.g.add(a); const sh = mesh(new T.CylinderGeometry(0.035, 0.035, 0.5, 10).rotateZ(Math.PI / 2), arM), hd = mesh(new T.ConeGeometry(0.09, 0.2, 14).rotateZ(-Math.PI / 2), arM); hd.position.x = 0.32; a.add(sh, hd); }
  const lbU = X.label("", [X0 - 0.45, BASE + 0.32, 0]);
  const setU = () => setL(lbU, `U₀ = ${nf(+X.p.U, 1)} м/с →`);
  const tr = mesh(new T.BoxGeometry(0.03, 0.012, NY * CU), basic(X, { c: "#f8fafc" })); tr.position.y = BASE + 0.01; X.g.add(tr); const lbT = X.label("", [0, BASE + 0.05, -Z0 - 0.05]);
  const ov = X.overlay({ title: "", w: 300, h: 92 });
  function drawOv() {
    const c = ov.ctx, W = ov.W; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, ov.H);
    if (X.p.view === "law") { ov.title("Лоусоны тав тух — дундаж хурд (5 % давтагдал)"); let x = 10; const bw = (W - 20) / 6;
      LAW.forEach((l, k) => { c.fillStyle = l[3]; const h = Math.max(1, st.cls[k] / 100 * 46); c.fillRect(x + 3, 54 - h, bw - 6, h); txt(c, `${l[0]} ${nf(st.cls[k], 0)}%`, x + bw / 2, 66, { f: F(10.5, 800), a: "center", c: "#e2e8f0" }); txt(c, l[1], x + bw / 2, 80, { f: F(8.5, 600), a: "center", c: "#94a3b8" }); x += bw; }); }
    else { ov.title("Хурдны харьцаа K = |u| / U₀ (агшин зуурын)"); colorbar(c, LTK, 10, 8, W - 20, 13, [[0, "0"], [0.5, "0.5"], [1, "1.0"], [1.5, "1.5"], [2, "2.0"], [2.2, "2.2"]], (v) => v / 2.2);
      txt(c, `K_max (дундаж) ${nf(st.kmax, 2)} → ${nf(st.kmax * X.p.U, 1)} м/с · P цэгт K ${nf(st.kc, 2)}`, 10, 50, { f: F(11, 700), c: "#fde68a" });
      txt(c, `LBM алхам ${sp(st.steps)} · урсгалын хугацаа ${nf(st.steps * U0 / NX, 1)}`, 10, 70, { f: F(10, 600), c: "#94a3b8" }); }
  }
  function stats() {
    const U = +X.p.U, cls = [0, 0, 0, 0, 0, 0]; let km = 0, ne = 0;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = j * NX + i; if (solid[n]) continue; const dx = (i + 0.5 - IC) * DXM, dy = (j + 0.5 - JC) * DXM; if (dx * dx + dy * dy > 105 * 105) continue;
      const k = um[n] / U0; if (k > km) km = k; cls[lawOf(k * U)]++; ne++; }
    st.kmax = km; st.nEval = ne; st.cls = cls.map((v) => (ne ? v / ne * 100 : 0));
    const [ip, jp] = probe(); st.kc = solid[jp * NX + ip] ? 0 : um[jp * NX + ip] / U0;
    // хөндлөн огтлол
    const it = clamp(Math.round(IC + (+X.p.xt) / DXM), 1, NX - 2), s1 = [], s2 = [];
    for (let j = 0; j < NY; j += 1) { const n = j * NX + it, y = +((j + 0.5 - JC) * DXM).toFixed(1); if (solid[n]) continue; s1.push([y, +(Math.hypot(vx[n], vy[n]) / U0).toFixed(3)]); s2.push([y, +(um[n] / U0).toFixed(3)]); }
    X.plotSet(0, s1); X.plotSet(1, s2);
    tr.position.x = lx(it + 0.5); lbT.pos[0] = lx(it + 0.5); setL(lbT, `Огтлол x = ${nf(+X.p.xt, 0)} м`);
  }
  function relayout() {
    for (const [k, g] of Object.entries(LG)) g.visible = k === X.p.lay;
    tt.rotation.y = (+X.p.th || 0) * D2R; lbN.pos[0] = TCX - Math.sin(tt.rotation.y) * 100 * SC; lbN.pos[1] = BASE + 0.25; lbN.pos[2] = TCZ - Math.cos(tt.rotation.y) * 100 * SC;
    const [, , Xm, Ym] = probe(); lbP.pos[0] = TCX + Xm * SC; lbP.pos[1] = BASE + 0.1; lbP.pos[2] = TCZ - Ym * SC;
    raster(); init(); paint(); relines();
  }

  return {
    title: "Барилга хоорондын салхи — решетк-Больцманы (D2Q9) урсгал, хурдсах хүчин зүйл, Лоусоны тав тух",
    goal: "Явган хүний түвшинд (≈ 1.75 м) барилгуудын эргэн тойрон дахь салхины урсгалыг <b>решетк-Больцманы D2Q9</b> аргаар бодитоор загварчилж, барилгын бүдүүвч (тор, хос цамхаг, гудамжны хавцал, хашаат хороолол) ба салхины чиглэлээс хамааран <b>хурдсах хүчин зүйл K = U/U₀</b>, Вентури ба булангийн хурдсалт, сүүдрийн (салхигүй) бүсийг тодорхойлох; үр дүнг <b>Лоусоны тав тухын шалгуураар</b> (A–E) үнэлэх.",
    kit: ["Хотын хэсгийн загвар, эргэх тавцан (Ø 220 м)", "LBM D2Q9 тооцооны тор 160 × 120 (Δx = 2.5 м, 400 × 300 м), BGK + Смагоринскийн LES", "Орох урсгалын хурд U₀ (5 %-ийн давтагдалтай, 1.75 м өндөрт)", "Урсгалын зураас (тоосонцор)", "Хөндлөн огтлолын хурдны профайл", "Лоусоны тав тухын шалгуур (LDDC)"],
    theory: `<p><b>D2Q9 решетк-Больцманы арга:</b> f<sub>i</sub>(x + c<sub>i</sub>Δt, t + Δt) = f<sub>i</sub> − (f<sub>i</sub> − f<sub>i</sub><sup>eq</sup>)/τ, f<sub>i</sub><sup>eq</sup> = w<sub>i</sub>ρ[1 + 3c<sub>i</sub>·u + 4.5(c<sub>i</sub>·u)² − 1.5u²], w = 4/9, 1/9, 1/36. Кинематик зуурамтгай чанар ν = (τ − ½)/3. Хананд — буцаан ойлт (no-slip), хажуугийн хил — гулсалт, гаралт — тэг градиент.</p>
<p><b>Смагоринскийн LES:</b> τ<sub>эф</sub> = ½[τ<sub>0</sub> + √(τ<sub>0</sub>² + 18√2·C<sub>s</sub>²·|Π|/ρ)], C<sub>s</sub> = 0.17 — турбулент зуурамтгай чанарыг нэмж тогтворжуулна. Решеткийн хурд U₀ = 0.07 (Ma ≈ 0.12), Re<sub>решетк</sub> ≈ U₀·D/ν ≈ 250 — бодит урсгалын (Re ~ 10⁷) хурдсах хүчин зүйл K нь Re-ээс бараг хамааралгүй гэж үзнэ.</p>
<p><b>Хязгаарлалт:</b> 2D загварт агаар барилгын дээгүүр гарах боломжгүй тул булангийн хурдсалт бодитоос их (K ≈ 1.8–2.5) гарна; бодит 3D урсгалд K ≈ 1.2–1.6. Тооцооны муж 400 × 300 м, хажуугийн хил нь гулсах хана тул бүдүүвчийн хөндлөн хэмжээ мужийн өргөний 30–45 %-ийг хаавал (blockage) урсгал нэмж хурдсана — салхины хонгилд энэ харьцааг ≤ 5 % байлгадаг.</p><p><b>Хурдсах хүчин зүйл:</b> K = U<sub>орон нутаг</sub> / U₀; Вентурийн нөлөө: завсарт урсгал нарийсч K ≈ 1.3–1.6; булангийн урсгал K ≈ 1.2–1.5; салхины сүүдэрт K &lt; 0.5.</p>
<p><b>Лоусоны шалгуур</b> (дундаж хурд, 5 % давтагдал): A &lt; 4 м/с сууж амрах, B &lt; 6 зогсох, C &lt; 8 зугаалах, D &lt; 10 түргэн алхах, E ≥ 10 тав тухгүй; аюулгүй байдал: жилд 0.022 % давтагдалтай 15 м/с.</p>`,
    safety: "Салхины хурд 15 м/с-ээс дээш бүсэд явган хүний аюулгүй байдал алдагдана (хүн унах, тэнцвэр алдах) — өндөр барилгын төсөлд салхины хонгилын туршилт эсвэл CFD-ээр баталгаажуулж, саравч, мод, хаалт зэрэг арга хэмжээ авна. 2D загвар нь дээрээс доош чиглэсэн урсгалыг (downwash) тооцохгүй.",
    steps: ["Барилгын бүдүүвчийг сонгож урсгал тогтворжихыг хүлээх (1–2 урсгалын хугацаа)", "Хурдны зураглалаас хурдсалтын (Вентури, булан) ба сүүдрийн бүсийг тодорхойлох", "Салхины чиглэлийг (эргэх тавцан) өөрчилж K_max-ын өөрчлөлтийг ажиглах", "Хөндлөн огтлолын K профайлыг Лоусоны шалгууртай харьцуулах", "Лоусоны ангиллын хувийг бүртгэж бүдүүвчүүдийг харьцуулах", "Явган хүний тав тухыг сайжруулах санал гаргах"],
    params: [
      { k: "lay", n: "Барилгын бүдүүвч", opts: Object.entries(LAY).map(([k, v]) => [k, v.n]), v: "ven" },
      { k: "th", n: "Салхи ба барилгын тэнхлэгийн өнцөг θ", u: "°", min: 0, max: 180, step: 15, v: 0 },
      { k: "U", n: "Орох урсгалын хурд U₀ (1.75 м, 5 %)", u: "м/с", min: 1, max: 15, step: 0.5, v: 6 },
      { k: "view", n: "Зураглал", opts: [["k", "Хурдны харьцаа K (агшин)"], ["law", "Лоусоны ангилал (дундаж)"]], v: "k" },
      { k: "xt", n: "Хөндлөн огтлолын байрлал (төвөөс)", u: "м", min: -100, max: 200, step: 5, v: 0 },
      { k: "streak", n: "Урсгалын зураас", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Түр зогсоох", icon: "pause", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "re", n: "Урсгалыг дахин эхлүүлэх", icon: "reset" }],
    chart: { x: "Хөндлөн огтлол y, м (хойд +)", y: "K = U / U₀", type: "line", xr: [-150, 150], yr: [0, 2.4], series: [{ n: "K агшин", c: "#94a3b8" }, { n: "K дундаж", c: "#2563eb" }] },
    cols: ["Бүдүүвч", "θ, °", "U₀, м/с", "K_max", "K (P цэг)", "A, %", "B, %", "C, %", "D, %", "E+S, %"],
    view: { pos: [-0.3, 10.6, 7.6], target: [-0.3, 0.3, 0.3] },
    reset() { st.run = true; st.dirty = true; },
    onParam(k) {
      if (k === "lay" || k === "th") { st.dirty = true; X.step(k === "th" ? 2 : 0); }
      else if (k === "U") { relines(); X.step(3); } else if (k === "view") { paint(); drawOv(); X.step(X.p.view === "law" ? 3 : 1); } else if (k === "xt") { stats(); X.step(3); }
      else if (k === "streak") streaks.visible = !!X.p.streak;
    },
    onAction(k) {
      if (k === "run") { st.run = !st.run; X.act("run", { n: st.run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: !st.run }); }
      else if (k === "re") { init(); st.run = true; X.act("run", { n: "Түр зогсоох", icon: "pause", on: false }); }
      else if (k === "rec") { stats(); const c = st.cls; X.row([LAY[X.p.lay].n.split(" (")[0], String(+X.p.th), nf(+X.p.U, 1), nf(st.kmax, 2), nf(st.kc, 2), nf(c[0], 1), nf(c[1], 1), nf(c[2], 1), nf(c[3], 1), nf(c[4] + c[5], 1)]); X.step(4); st.rec++;
        const worst = c[3] + c[4] + c[5];
        X.result(`${LAY[X.p.lay].n}, θ = ${X.p.th}°: K<sub>max</sub> = <b>${nf(st.kmax, 2)}</b> (${nf(st.kmax * X.p.U, 1)} м/с), P цэгт (${LAY[X.p.lay].pn}) K = ${nf(st.kc, 2)}. Үнэлгээний бүсийн ${nf(c[0] + c[1], 0)} % нь сууж/зогсож амрах (A–B), ${nf(worst, 0)} % нь D–E (тав тух муу)${c[5] > 0.05 ? ", <b>аюултай бүс бий</b>" : ""}.${st.steps * U0 / NX < 1 ? " ⚠ Урсгал хараахан бүрэн тогтворжоогүй." : ""}`); }
    },
    tick(dt) {
      st.t += dt;
      if (st.dirty) { st.dirty = false; relayout(); }
      if (st.run) { const t0 = performance.now(); for (let s = 0; s < st.spf; s++) step(); const ms = performance.now() - t0, per = ms / st.spf;
        st.spf = clamp(Math.round(12 / Math.max(0.5, per)), 1, 6); moveStreaks(st.spf); }
      if (st.gC(dt)) { paint(); }
      if (st.gP(dt)) { stats(); drawOv(); if (st.steps * U0 / NX > 1) X.step(0); if (st.kmax > 1.15) X.step(1); }
    },
    read() {
      return [["LBM алхам / урсгалын хугацаа", `${sp(st.steps)} / ${nf(st.steps * U0 / NX, 2)}`], ["Алхам / кадр", String(st.spf)], ["K_max (дундаж)", nf(st.kmax, 2)], ["Хамгийн их дундаж хурд", nf(st.kmax * X.p.U, 1), "м/с"],
        [`P цэгт (${LAY[X.p.lay].pn}) K / хурд`, `${nf(st.kc, 2)} / ${nf(st.kc * X.p.U, 1)}`, "— / м/с"], ["Лоусон A / B / C", `${nf(st.cls[0], 0)} / ${nf(st.cls[1], 0)} / ${nf(st.cls[2], 0)}`, "%"], ["Лоусон D / E / аюултай", `${nf(st.cls[3], 0)} / ${nf(st.cls[4], 0)} / ${nf(st.cls[5], 1)}`, "%"]];
    },
    busy: () => st.run,
    snap: () => ({ run: st.run, rec: st.rec }),
    load(s) { if (!s) return; st.run = s.run !== false; st.rec = s.rec || 0; X.act("run", { n: st.run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: !st.run }); },
  };
  function relines() { const U = +X.p.U; X.chartCfg({ lines: [{ y: 1, n: "U₀", c: "#64748b" }, { y: 4 / U, n: "A/B", c: "#16a34a" }, { y: 6 / U, n: "B/C", c: "#ca8a04" }, { y: 8 / U, n: "C/D", c: "#ea580c" }, { y: 10 / U, n: "D/E", c: "#dc2626" }] }); setU(); stats(); drawOv(); }
};

/* ======================= uhi — хотын дулааны арал (гадаргуун энергийн баланс) ======================= */
MODES.uhi = (X) => {
  const NC = 30, NR = 18, CS = 20, U = 0.38, BASE = 0.12, BHS = 0.019, N = NC * NR;
  const X0 = -NC * U / 2, Z0 = -NR * U / 2, cxu = (c) => X0 + (c + 0.5) * U, czu = (r) => Z0 + (r + 0.5) * U;
  const SIG = 5.67e-8, RCP = 1035, LCP = 2438, PRS = 865, TD = 9, HCA = 20, LCITY = 6000, QF = 20, LAT = 47.9 * D2R, DEC = 21.5 * D2R, DT = 60;
  // Газрын бүрхэвч: a — альбедо, e — цацруулалт, M — чийгийн хүртээмж, k — дулаан дамжуулалт (Вт/м·К), C — эзлэхүүний дулаан багтаамж (Ж/м³·К), hf — барзгаршлын коэф.
  const LCV = [
    { k: "asph", n: "Асфальт (зам, зогсоол)", a: 0.08, e: 0.95, M: 0, kk: 0.75, C: 1.94e6, hf: 1.0, c: "#3f4650" },
    { k: "conc", n: "Бетон хавтан (талбай)", a: 0.25, e: 0.92, M: 0.02, kk: 1.5, C: 2.1e6, hf: 1.0, c: "#bdb8ae" },
    { k: "roof", n: "Дээвэр", a: 0.10, e: 0.92, M: 0, kk: 0.9, C: 1.6e6, hf: 1.1, c: "#57534e" },
    { k: "grass", n: "Зүлэг", a: 0.23, e: 0.96, M: 0.35, kk: 1.2, C: 2.5e6, hf: 1.0, c: "#6aa84f" },
    { k: "tree", n: "Модны титэм", a: 0.17, e: 0.97, M: 0.55, kk: 0.4, C: 1.2e6, hf: 1.4, c: "#2f7d32" },
    { k: "water", n: "Усан сан", a: 0.07, e: 0.97, M: 1.0, kk: 0, C: 4.18e6, hf: 1.0, c: "#2f7fd1" },
    { k: "soil", n: "Шороон талбай", a: 0.20, e: 0.93, M: 0.06, kk: 0.6, C: 1.4e6, hf: 1.0, c: "#a68a64" },
  ];
  const ASPH = 0, CONC = 1, ROOF = 2, GRASS = 3, TREE = 4, WATER = 5, SOIL = 6;
  const ROOFS = { dark: ["Энгийн бараан (битум)", { a: 0.10, e: 0.92, M: 0, kk: 0.9, C: 1.6e6 }], cool: ["Сэрүүн дээвэр (цагаан бүрхүүл)", { a: 0.65, e: 0.90, M: 0, kk: 0.9, C: 1.6e6 }], green: ["Ногоон дээвэр (экстенсив)", { a: 0.20, e: 0.95, M: 0.25, kk: 0.5, C: 1.8e6 }] };
  const MOIST = { dry: ["Хуурай (ган)", 0.4], norm: ["Хэвийн", 1], irr: ["Усалгаатай", 1.6] };
  // Байршил: зам (мөр 5, 12; багана 9, 20), барилга [c0, r0, c1, r1, h], зогсоол, хашаа, цэцэрлэгт хүрээлэн
  const BLD = [[0, 0, 3, 1, 27], [0, 3, 1, 4, 15], [5, 0, 8, 1, 45], [6, 3, 8, 4, 21], [10, 0, 13, 1, 54], [15, 0, 19, 1, 30], [10, 3, 12, 4, 18], [16, 3, 19, 4, 24], [21, 0, 24, 2, 33], [26, 0, 29, 1, 21], [26, 3, 29, 4, 27],
    [0, 6, 2, 11, 18], [4, 6, 8, 7, 30], [5, 10, 8, 11, 24], [10, 6, 16, 9, 15], [18, 6, 19, 11, 40], [21, 6, 23, 8, 36], [25, 6, 29, 7, 27], [25, 10, 29, 11, 30], [21, 10, 23, 11, 21],
    [1, 13, 4, 15, 12], [10, 13, 13, 14, 45], [15, 13, 19, 14, 24], [11, 16, 18, 17, 18]];
  const BASE_LC = new Uint8Array(N), PARK = new Uint8Array(N), BH = new Float32Array(N), ROAD = new Uint8Array(N);
  const rect = (c0, r0, c1, r1, t, arr = BASE_LC) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) arr[r * NC + c] = t; };
  rect(0, 0, NC - 1, NR - 1, CONC);
  rect(2, 2, 4, 2, GRASS); rect(13, 2, 15, 4, SOIL); rect(14, 3, 14, 3, GRASS); rect(21, 3, 24, 4, ASPH); rect(4, 8, 8, 9, GRASS); rect(10, 10, 16, 11, ASPH); rect(24, 8, 24, 11, SOIL);
  rect(5, 13, 8, 15, SOIL); rect(0, 16, 8, 17, GRASS); rect(21, 13, 29, 17, GRASS); rect(24, 14, 26, 16, WATER); rect(10, 15, 19, 15, GRASS);
  for (const [c, r] of [[22, 13], [28, 13], [22, 17], [28, 17], [21, 15], [29, 15], [27, 14], [23, 16], [0, 16], [3, 17], [6, 16], [8, 17], [5, 8], [7, 9]]) BASE_LC[r * NC + c] = TREE;
  for (let k = 0; k < N; k++) if (BASE_LC[k] === ASPH || BASE_LC[k] === CONC) PARK[k] = 1;
  rect(0, 5, NC - 1, 5, ASPH); rect(0, 12, NC - 1, 12, ASPH); rect(9, 0, 9, NR - 1, ASPH); rect(20, 0, 20, NR - 1, ASPH); rect(0, 5, NC - 1, 5, 1, ROAD); rect(0, 12, NC - 1, 12, 1, ROAD); rect(9, 0, 9, NR - 1, 1, ROAD); rect(20, 0, 20, NR - 1, 1, ROAD);
  for (let k = 0; k < N; k++) if (ROAD[k]) PARK[k] = 0;
  for (const [c0, r0, c1, r1, h] of BLD) { rect(c0, r0, c1, r1, ROOF); for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { BH[r * NC + c] = h; PARK[r * NC + c] = 0; } }
  const SVF = new Float32Array(N);
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const k = r * NC + c; if (BH[k]) { SVF[k] = 1; continue; } let s = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr2 = r + dr, cc = c + dc; if (rr2 < 0 || rr2 >= NR || cc < 0 || cc >= NC) continue; s += Math.min(BH[rr2 * NC + cc], 60) / CS * (dr && dc ? 0.5 : 1); }
    SVF[k] = clamp(1 - 0.055 * s, 0.35, 1); }
  const DZ = [0.02, 0.04, 0.08, 0.16, 0.3, 0.6], NL = 6;
  const st = { LC: new Uint8Array(N), cls: [], cid: new Int32Array(N), dirty: true, run: false, h: 14, t: 0, rec: 0, sim: null, gate: gate(5), gMap: gate(8), mapH: -1 };

  /* ---- физик ---- */
  const esat = (T) => 6.112 * Math.exp(17.67 * T / (T + 243.5)), qOf = (e) => 0.622 * e / (PRS - 0.378 * e);
  const QA = qOf(esat(TD));
  const cosZ = (h) => Math.sin(LAT) * Math.sin(DEC) + Math.cos(LAT) * Math.cos(DEC) * Math.cos((h - 12) * 15 * D2R);
  const Kdn = (h, cl) => { const cz = cosZ(h); return cz > 0.01 ? 1361 * Math.pow(0.78, 1 / Math.max(cz, 0.05)) * cz * (1 - 0.75 * Math.pow(cl, 3.4)) : 0; };
  const Trur = (h, tmax) => { const tmin = tmax - 14; if (h >= 5 && h <= 15) return tmin + (tmax - tmin) * 0.5 * (1 - Math.cos(Math.PI * (h - 5) / 10)); const hp = (h - 15 + 24) % 24; return tmax - (tmax - tmin) * 0.5 * (1 - Math.cos(Math.PI * hp / 14)); };
  const Ldn = (Ta, cl) => { const TK = Ta + 273.15, ea = esat(TD); return 1.24 * Math.pow(ea / TK, 1 / 7) * (1 + 0.22 * cl * cl) * SIG * TK ** 4; };
  function props(t, P, k) { // тухайн эсийн шинж (арга хэмжээ, чийгийг тооцсон)
    let o = Object.assign({}, LCV[t]);
    if (t === ROOF) Object.assign(o, ROOFS[P.roof][1]);
    if (P.pave && t === ASPH) o.a = 0.30; if (P.pave && t === CONC) o.a = 0.40;
    if (t === GRASS || t === TREE) o.M = Math.min(0.85, o.M * MOIST[P.moist][1]); if (t === SOIL) o.M *= MOIST[P.moist][1];
    return o;
  }
  function build() { // эсүүдийг ангилалд нэгтгэх (төрөл × SVF)
    const P = X.p, map = new Map(); st.cls = [];
    for (let k = 0; k < N; k++) { let t = BASE_LC[k]; if (P.trees && PARK[k] && (t === ASPH || t === CONC) && ((k % NC) + ((k / NC) | 0)) % 2 === 0) t = TREE; st.LC[k] = t;
      const key = t * 64 + Math.round(SVF[k] * 20); let id = map.get(key);
      if (id == null) { id = st.cls.length; map.set(key, id); const o = props(t, P); o.t = t; o.svf = Math.round(SVF[k] * 20) / 20; o.n = 0; o.roof = t === ROOF; o.rural = 0; o.Aw = o.roof ? 1 : 1 + 1.2 * (1 - o.svf); st.cls.push(o); }
      st.cls[id].n++; st.cid[k] = id; }
    const rur = props(GRASS, P); rur.t = GRASS; rur.svf = 1; rur.n = 0; rur.roof = false; rur.rural = 1; rur.Aw = 1; st.cls.push(rur);
  }
  // Давхаргын төвийн гүн (м); газрын доод хил: 14 °C, 1.8 м гүнд
  const ZCL = [0.01, 0.04, 0.10, 0.22, 0.45, 0.90];
  function simulate() { // детерминист: ижил параметрт үргэлж ижил үр дүн (өмнөх тооцооны төлөвөөс хамаарахгүй)
    const P = X.p, nc = st.cls.length, U = +P.U, cl = +P.cloud, tmax = +P.tmax, hc0 = 5.7 + 3.8 * U, exch = U * HCA / LCITY;
    const T = new Float64Array(nc * NL), Hc = new Float64Array(nc), Tm = new Float64Array(nc), REC = 96, TS = new Float32Array(REC * nc), TCA = new Float32Array(REC), TR = new Float32Array(REC), KD = new Float32Array(REC), FL = new Float32Array(REC * 4);
    const T0 = tmax - 7; let Tca = T0, TcaM = 0;
    for (let i = 0; i < nc; i++) for (let j = 0; j < NL; j++) T[i * NL + j] = T0 + (j / NL) * (14 - T0);
    // 1-р хоног — эхлэлийн тооцоо; дараа нь давхаргын профайлыг эс бүрийн хоногийн дундаж гадаргуун T-ээр шинэчилж (гүний давхарга
    // хэдэн долоо хоногоор тогтворждог тул), дахин 2 хоног тооцож сүүлийн хоногийг бүртгэнэ — 19 хоногийн тооцооноос ≤ 0.1 K зөрүүтэй
    const nStep = 3 * 1440, nUrb = N;
    for (let s = 0; s < nStep; s++) {
      if (s === 1440) { for (let i = 0; i < nc; i++) { const o = st.cls[i], m = Tm[i] / 1440; for (let j = 0; j < NL; j++) T[i * NL + j] = o.t === WATER || o.roof ? m : m + (14 - m) * ZCL[j] / 1.8; } Tca = TcaM / 1440; }
      if (s < 1440) { for (let i = 0; i < nc; i++) Tm[i] += T[i * NL]; TcaM += Tca; }
      const tsec = s * DT, h = (tsec / 3600) % 24, rec = s >= nStep - 1440, Kd = Kdn(h, cl), Tr = Trur(h, tmax), Lsky = Ldn(Tr, cl), Lw = 0.92 * SIG * (Tca + 275.15) ** 4, we = 0.004 + 0.25 * Math.min(1, Kd / 800);
      let Hsum = 0, Rs = 0, Ls = 0, Gs = 0;
      for (let i = 0; i < nc; i++) {
        const o = st.cls[i], b = i * NL, Ts = T[b], Ta = o.rural ? Tr : Tca, svf = o.svf, Kc = o.roof || o.rural ? Kd : Kd * (0.4 + 0.6 * svf);
        const Ld = o.roof || o.rural ? (o.rural ? Lsky : Lsky) : svf * Lsky + (1 - svf) * Lw;
        const Rn = (1 - o.a) * Kc + o.e * Ld - o.e * SIG * (Ts + 273.15) ** 4, hc = hc0 * o.hf, H = hc * (Ts - Ta), Aw = o.Aw;
        const LE = o.M > 0 ? Math.max(-40, o.M * hc * LCP * (qOf(esat(Ts)) - QA)) : 0;
        if (o.t === WATER) { const G = Rn - H - LE; T[b] += G * DT / (o.C * 1.5); for (let j = 1; j < NL; j++) T[b + j] = T[b]; Hc[i] = H; if (!o.rural) { Hsum += H * o.n * Aw; Rs += Rn * o.n; Ls += LE * o.n; Gs += G * o.n; } }
        else {
          const nl = o.roof ? 4 : NL; let gPrev = 0;
          for (let j = 0; j < nl; j++) {
            const g = j < nl - 1 ? o.kk * (T[b + j] - T[b + j + 1]) / ((DZ[j] + DZ[j + 1]) / 2) : (o.roof ? 0.35 * (T[b + j] - 22) : o.kk * (T[b + j] - 14) / (DZ[j] / 2 + 0.6));
            const net = j === 0 ? Rn - H - LE - g : gPrev - g; T[b + j] += net * DT / (o.C * DZ[j]); if (j === 0 && !o.rural) { Hsum += H * o.n * Aw; Rs += Rn * o.n; Ls += LE * o.n; Gs += (Rn - H - LE) * o.n; } gPrev = g;
          }
          Hc[i] = H;
        }
      }
      const Hbar = Hsum / nUrb + QF; Tca += (Hbar - RCP * (we + exch) * (Tca - Tr)) * DT / (RCP * HCA);
      if (rec && s % 15 === 0) { const r = ((s - (nStep - 1440)) / 15) | 0; if (r < REC) { for (let i = 0; i < nc; i++) TS[r * nc + i] = T[i * NL]; TCA[r] = Tca; TR[r] = Tr; KD[r] = Kd; FL[r * 4] = Rs / nUrb; FL[r * 4 + 1] = Hsum / nUrb; FL[r * 4 + 2] = Ls / nUrb; FL[r * 4 + 3] = Gs / nUrb; } }
    }
    st.sim = { nc, TS, TCA, TR, KD, FL };
  }
  const at = (arr, h, nc = 1, i = 0) => { const f = (((h % 24) + 24) % 24) * 4, a = Math.floor(f) % 96, b = (a + 1) % 96, t = f - Math.floor(f); return lerp(arr[a * nc + i], arr[b * nc + i], t); };
  const Tcell = (k, h) => at(st.sim.TS, h, st.sim.nc, st.cid[k]);
  const ruralI = () => st.cls.length - 1;
  function typeMean(t, h) { let s = 0, n = 0; for (let k = 0; k < N; k++) if (st.LC[k] === t) { s += Tcell(k, h); n++; } return n ? s / n : NaN; }
  function cityMean(h) { let s = 0; for (let k = 0; k < N; k++) s += Tcell(k, h); return s / N; }
  const albedo = () => { let s = 0; for (let k = 0; k < N; k++) s += st.cls[st.cid[k]].a; return s / N; };

  /* ---- 3D ---- */
  plinth(X, NC * U + 0.3, NR * U + 0.3, BASE, 0, 0);
  const [gcv, gc] = canvas(480, 288), gtex = ctex(gcv, true);
  const ground = mesh(new T.PlaneGeometry(NC * U, NR * U).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: gtex, roughness: 0.9 })); ground.position.y = BASE + 0.002; X.g.add(ground);
  X.tag(ground, "Газрын бүрхэвчийн тор 30 × 18 эс (20 м) — 600 × 360 м хотын хэсэг");
  const IRL = lut([[0, "#000004"], [0.15, "#2c0b5f"], [0.32, "#7c1d6f"], [0.5, "#c83e4e"], [0.66, "#f0741b"], [0.82, "#fbb61a"], [1, "#fcffa4"]]);
  let TMIN = 8, TMAX = 62; const tIR = (T) => clamp((T - TMIN) / (TMAX - TMIN), 0, 1);
  const m4 = new T.Matrix4(), cT = new T.Color();
  const bodies = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new T.MeshStandardMaterial({ roughness: 0.75 }), BLD.length);
  const caps = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new T.MeshStandardMaterial({ roughness: 0.6 }), BLD.length);
  BLD.forEach(([c0, r0, c1, r1, h], i) => { const w = (c1 - c0 + 1) * U - 0.04, d = (r1 - r0 + 1) * U - 0.04, x = (cxu(c0) + cxu(c1)) / 2, z = (czu(r0) + czu(r1)) / 2, hh = h * BHS;
    m4.makeScale(w, hh, d); m4.setPosition(x, BASE, z); bodies.setMatrixAt(i, m4); bodies.setColorAt(i, cT.set("#d6d3d1"));
    m4.makeScale(w - 0.01, 0.012, d - 0.01); m4.setPosition(x, BASE + hh, z); caps.setMatrixAt(i, m4); caps.setColorAt(i, cT.set("#57534e")); });
  X.g.add(bodies, caps); X.tag(bodies, "Барилга (өндөр 12–54 м)"); X.tag(caps, "Дээвэр — гадаргуун температур");
  const crowns = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), N), trunks = new T.InstancedMesh(new T.CylinderGeometry(0.018, 0.024, 1, 6).translate(0, 0.5, 0), new T.MeshStandardMaterial({ color: X.col("#6b4423") }), N);
  X.g.add(crowns, trunks); X.tag(crowns, "Модны титэм: сүүдэр + ууршилт (транспираци)");
  // IR камер ба хөдөөгийн жишиг станц
  { const g = new T.Group(); g.position.set(6.55, 0, -1.2); g.rotation.y = Math.atan2(6.55, -1.2); X.g.add(g); // линз (−z) хотын төв рүү
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3, l = mesh(new T.CylinderGeometry(0.015, 0.015, 1.25, 6), own(X, "#1f2937", { m: 0.5 })); l.position.set(Math.sin(a) * 0.22, 0.58, Math.cos(a) * 0.22); l.rotation.set(-Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36); g.add(l); }
    const body = X.rbox(0.26, 0.22, 0.42, 0.04, "#f59e0b", { r: 0.5 }); body.position.y = 1.18; g.add(body);
    const lens = X.cyl(0.07, 0.08, 0.12, "#111827", { m: 0.4 }); lens.rotation.x = -Math.PI / 2; lens.position.set(0, 1.29, -0.21); g.add(lens);
    const scr = X.box(0.2, 0.14, 0.01, "#7c1d6f", { e: "#f0741b", ei: 0.5 }); scr.position.set(0, 1.22, 0.215); g.add(scr); X.tag(body, "Тепловизор (IR камер, 7.5–14 мкм)"); }
  { const g = new T.Group(); g.position.set(-6.45, 0, -1.7); X.g.add(g);
    g.add(X.cyl(0.025, 0.03, 2.3, "#9ca3af", { m: 0.6 }));
    for (let i = 0; i < 5; i++) { const d = X.cyl(0.12 - i * 0.008, 0.12 - i * 0.008, 0.03, "#f8fafc"); d.position.y = 1.0 + i * 0.05; g.add(d); }
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3, arm = mesh(new T.CylinderGeometry(0.008, 0.008, 0.22, 5).rotateZ(Math.PI / 2), own(X, "#475569")); arm.position.set(Math.cos(a) * 0.11, 2.3, Math.sin(a) * 0.11); arm.rotation.y = -a; g.add(arm);
      const cup = X.sphere(0.035, "#e2e8f0", { seg: 8 }); cup.position.set(Math.cos(a) * 0.22, 2.3, Math.sin(a) * 0.22); g.add(cup); }
    X.tag(g, "Хөдөөгийн жишиг цаг уурын станц (зүлэгтэй талбай)"); }
  X.label("Хөдөөгийн жишиг", [-6.45, 2.45, -1.7]);
  const probes = [[ASPH, 14, 5, "Асфальт"], [ROOF, 11, 0, "Дээвэр"], [GRASS, 23, 13, "Зүлэг"], [WATER, 25, 15, "Усан сан"], [TREE, 28, 13, "Мод"]].map(([t, c, r, n]) => ({ k: r * NC + c, n, l: X.label(n, [cxu(c), BASE + (BH[r * NC + c] || 0) * BHS + (t === TREE ? 0.45 : 0.08), czu(r)]) }));
  const ov = X.overlay({ title: "Гадаргуун температур (IR, автомат шкал), °C", w: 300, h: 66 });

  /* ---- будах ---- */
  function paintMap(h) {
    const ir = X.p.view === "ir", px = 16;
    { let lo = 99, hi = -99; for (let k = 0; k < N; k++) { const t = Tcell(k, h); if (t < lo) lo = t; if (t > hi) hi = t; } // IR камерын автомат шкал
      lo = Math.floor(lo - 1); hi = Math.ceil(hi + 1); if (hi - lo < 10) { const m = (hi + lo) / 2; lo = Math.floor(m - 5); hi = lo + 10; } TMIN = lo; TMAX = hi; }
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const k = r * NC + c, t = st.LC[k];
      gc.fillStyle = ir ? lutCss(IRL, tIR(Tcell(k, h))) : t === ROOF ? "#78716c" : LCV[t].c;
      if (!ir && t === ASPH && X.p.pave) gc.fillStyle = "#8a8f98"; if (!ir && t === CONC && X.p.pave) gc.fillStyle = "#d9d6cf";
      gc.fillRect(c * px, r * px, px, px); }
    if (!ir) { gc.strokeStyle = "rgba(248,250,252,.75)"; gc.lineWidth = 1; gc.setLineDash([5, 5]);
      for (const rr2 of [5, 12]) { gc.beginPath(); gc.moveTo(0, rr2 * px + 8); gc.lineTo(480, rr2 * px + 8); gc.stroke(); }
      for (const cc of [9, 20]) { gc.beginPath(); gc.moveTo(cc * px + 8, 0); gc.lineTo(cc * px + 8, 288); gc.stroke(); } gc.setLineDash([]);
      for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const k = r * NC + c; if (st.LC[k] === ASPH && PARK[k]) for (let i = 1; i < 4; i++) { gc.fillStyle = "rgba(248,250,252,.5)"; gc.fillRect(c * px + i * 4, r * px + 2, 1, 6); } } }
    gtex.needsUpdate = true;
    BLD.forEach(([c0, r0, c1, r1], i) => { const k = r0 * NC + c0, Tr = Tcell(k, h);
      caps.setColorAt(i, ir ? lutSet(IRL, tIR(Tr), cT) : cT.set(X.p.roof === "cool" ? "#f1f5f9" : X.p.roof === "green" ? "#5f9e3f" : "#57534e").convertSRGBToLinear());
      bodies.setColorAt(i, ir ? lutSet(IRL, tIR(lerp(Tr, at(st.sim.TCA, h), 0.75) - 1), cT) : cT.set("#d6d3d1").convertSRGBToLinear()); });
    caps.instanceColor.needsUpdate = true; bodies.instanceColor.needsUpdate = true;
    let n = 0;
    for (let k = 0; k < N; k++) { if (st.LC[k] !== TREE) continue; const c = k % NC, r = (k / NC) | 0, s = 0.16 + ((k * 7) % 5) * 0.012;
      m4.makeScale(s, s * 1.1, s); m4.setPosition(cxu(c), BASE + 0.2 + s, czu(r)); crowns.setMatrixAt(n, m4); crowns.setColorAt(n, ir ? lutSet(IRL, tIR(Tcell(k, h)), cT) : cT.set(k % 3 ? "#3f8f3a" : "#2f7d32").convertSRGBToLinear());
      m4.makeScale(1, 0.24, 1); m4.setPosition(cxu(c), BASE, czu(r)); trunks.setMatrixAt(n, m4); n++; }
    crowns.count = trunks.count = n; crowns.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true; if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    for (const p of probes) setL(p.l, `${p.n} ${nf(Tcell(p.k, h), 1)} °C`);
    const c = ov.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H);
    { const st5 = TMAX - TMIN > 30 ? 10 : 5, tk = []; for (let v = Math.ceil(TMIN / st5) * st5; v <= TMAX; v += st5) tk.push([v, String(v)]); colorbar(c, IRL, 10, 8, ov.W - 20, 13, tk, tIR); }
    const dT = at(st.sim.TCA, h) - at(st.sim.TR, h);
    txt(c, `${hhmm(h)} · Ts хот ${nf(cityMean(h), 1)} °C · хөдөө ${nf(at(st.sim.TS, h, st.sim.nc, ruralI()), 1)} °C · ΔT агаар ${nf(dT, 1)} K`, 10, 52, { f: F(10.5, 700), c: "#fde68a" });
    X.chartCfg({ lines: [{ x: h, n: hhmm(h), c: "#0f172a" }] });
  }
  const hhmm = (h) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60) % 60).padStart(2, "0")}`;
  function chart() {
    const S = st.sim, s = [[], [], [], []], asI = [];
    for (let k = 0; k < N; k++) if (st.LC[k] === ASPH && ROAD[k]) asI.push(st.cid[k]);
    const asC = asI.length ? asI[0] : 0;
    for (let r = 0; r <= 96; r += 2) { const h = r / 4, i = r % 96; s[0].push([h, +S.TCA[i].toFixed(2)]); s[1].push([h, +S.TR[i].toFixed(2)]); s[2].push([h, +S.TS[i * S.nc + asC].toFixed(2)]); s[3].push([h, +S.TS[i * S.nc + ruralI()].toFixed(2)]); }
    s.forEach((p, i) => X.plotSet(i, p));
  }
  function recompute() { build(); simulate(); chart(); st.mapH = -1; }
  function stats(h) {
    const S = st.sim, dT = (hh) => at(S.TCA, hh) - at(S.TR, hh); let mx = -99, hm = 0; for (let r = 0; r < 96; r++) { const d = S.TCA[r] - S.TR[r]; if (d > mx) { mx = d; hm = r / 4; } }
    return { ts14: cityMean(14), as14: typeMean(ASPH, 14), d15: dT(15), d4: dT(4), dmax: mx, hmax: hm, alb: albedo() };
  }
  const varName = () => [X.p.roof !== "dark" && ROOFS[X.p.roof][0].split(" (")[0], X.p.trees && "мод", X.p.pave && "сэрүүн хучилт"].filter(Boolean).join(" + ") || "Суурь (арга хэмжээгүй)";
  const rowOf = (name, s) => [name, nf(s.ts14, 1), nf(s.as14, 1), nf(s.d15, 2), nf(s.d4, 2), nf(s.dmax, 2), nf(s.alb, 3)];

  return {
    title: "Хотын дулааны арал — гадаргуун энергийн баланс, IR зураглал, сааруулах арга хэмжээ",
    goal: "600 × 360 м хотын хэсгийн газрын бүрхэвчийн эс бүрд (асфальт, дээвэр, зүлэг, мод, ус, шороо) <b>гадаргуун энергийн балансыг</b> R<sub>n</sub> = H + LE + G хоногийн туршид тооцож, гадаргуун температурын <b>IR зураглал</b>, хот ба хөдөөгийн агаарын температурын зөрүүг (<b>дулааны арлын эрчим ΔT</b>) тодорхойлох; сэрүүн/ногоон дээвэр, мод, сэрүүн хучилтын нөлөөг харьцуулах. Улаанбаатар, 7-р сарын цэлмэг өдөр (47.9° хө, 1350 м).",
    kit: ["Хотын хэсгийн газрын бүрхэвчийн тор 30 × 18 (20 м)", "Тепловизор (IR камер)", "Хөдөөгийн жишиг цаг уурын станц (агаарын T, салхи, цацраг)", "Материалын шинж: альбедо α, цацруулалт ε, дулаан дамжуулалт k, багтаамж C", "Нарны байрлал, цацрагийн загвар (7-р сарын 15)", "Хотын агаарын хайрцаг загвар (h = 20 м)"],
    theory: `<p><b>Гадаргуун энергийн баланс:</b> (1−α)K↓ + εL↓ − εσT<sub>s</sub>⁴ = H + LE + G. Мэдрэгдэх дулаан H = h<sub>c</sub>(T<sub>s</sub> − T<sub>a</sub>), h<sub>c</sub> = (5.7 + 3.8u)·f<sub>барзгар</sub>; ууршилтын дулаан LE = M·h<sub>c</sub>·(λ/c<sub>p</sub>)·(q<sub>sat</sub>(T<sub>s</sub>) − q<sub>a</sub>) (M — чийгийн хүртээмж: асфальт 0, зүлэг 0.35, мод 0.55, ус 1); G — 6 үет хөрс/хучилтын дулаан дамжуулалт ∂T/∂t = (k/C)·∂²T/∂z² (дээвэр — 0.3 м-ийн 4 үет хавтан, доороо 0.35 Вт/м²К-ээр 22 °C дотоод орчинтой).</p>
<p><b>Цацраг:</b> K↓ = 1361·0.78<sup>1/cosZ</sup>·cosZ·(1 − 0.75N<sup>3.4</sup>), cosZ = sinφ·sinδ + cosφ·cosδ·cos ω (δ = 21.5°); L↓ = 1.24(e<sub>a</sub>/T<sub>a</sub>)<sup>1/7</sup>(1+0.22N²)σT<sub>a</sub>⁴ (Брутсаерт). Гудамжны хавцалд тэнгэрийн харагдах хэсэг (SVF) багасахад нарны цацраг бага, шөнийн урт долгионы алдагдал бага → шөнө дулаан хуримтлагдана.</p>
<p><b>Хотын агаар:</b> ρc<sub>p</sub>h·dT<sub>хот</sub>/dt = H̄ + Q<sub>F</sub> − ρc<sub>p</sub>(w<sub>e</sub> + u·h/L)(T<sub>хот</sub> − T<sub>хөдөө</sub>), h = 20 м, L = 6 км, w<sub>e</sub> = 0.004 + 0.25·K↓/800 м/с (өдөр конвекцоор холилдоно), хавцлын хананы талбай H̄-д (1 + 1.2(1 − SVF)) коэффициентоор, Q<sub>F</sub> = 20 Вт/м² (тээвэр, барилга). Дулааны арлын эрчим ΔT = T<sub>хот</sub> − T<sub>хөдөө</sub>; шөнө тогтвортой давхарга (w<sub>e</sub> бага) үед хамгийн их.</p>`,
    safety: "Халуун давалгааны үед (T > 30 °C) асфальт 55–65 °C хүрч хүүхэд, тэжээвэр амьтны арьс түлэгдэх аюултай. Дээвэр дээр хэмжилт хийхэд хамгаалалтын бүс, аюулгүйн олс заавал; IR камерын хэмжилтэд материалын цацруулалтыг (ε) зөв тохируулна.",
    steps: ["Хоногийн туршид (24 цаг гүйлгэх) гадаргуун температурын IR зураглалыг ажиглах", "Асфальт, дээвэр, зүлэг, мод, усны температур ба энергийн балансыг харьцуулах", "Хот ба хөдөөгийн агаарын температурын хоногийн муруй, ΔT-ийн хамгийн их утгыг тодорхойлох", "Сэрүүн / ногоон дээвэр, мод, сэрүүн хучилтыг нэг нэгээр нь туршиж бүртгэх", "Салхи, үүлшил, хөрсний чийгийн нөлөөг шинжлэх", "Хамгийн үр дүнтэй сааруулах арга хэмжээг сонгож дүгнэх"],
    params: [
      { k: "view", n: "Харагдац", opts: [["ir", "Тепловизор — гадаргуун T (IR)"], ["real", "Газрын бүрхэвч (бодит өнгө)"]], v: "ir" },
      { k: "hour", n: "Цаг (нарны)", u: "ц", min: 0, max: 23.75, step: 0.25, v: 14, fmt: (v) => hhmm(v) },
      { k: "roof", n: "Дээвэр", opts: Object.entries(ROOFS).map(([k, v]) => [k, v[0]]), v: "dark" },
      { k: "trees", n: "Мод тарих (зогсоол, талбайг сүүдэрлэх)", bool: true, v: false },
      { k: "pave", n: "Сэрүүн хучилт (α: асфальт 0.30, бетон 0.40)", bool: true, v: false },
      { k: "U", n: "Салхины хурд (2 м)", u: "м/с", min: 0.5, max: 6, step: 0.5, v: 2 },
      { k: "cloud", n: "Үүлшил N", min: 0, max: 0.8, step: 0.1, v: 0.1 },
      { k: "moist", n: "Хөрсний чийг", opts: Object.entries(MOIST).map(([k, v]) => [k, v[0]]), v: "norm" },
      { k: "tmax", n: "Хөдөөгийн хамгийн их агаарын T", u: "°C", min: 20, max: 36, step: 1, v: 28 },
    ],
    actions: [{ k: "play", n: "24 цаг гүйлгэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "cmp", n: "Арга хэмжээг харьцуулах", icon: "shuffle" }],
    chart: { x: "Цаг (нарны)", y: "Температур, °C", xr: [0, 24], series: [{ n: "Хотын агаар", c: "#dc2626" }, { n: "Хөдөөгийн агаар", c: "#2563eb" }, { n: "Асфальт Ts", c: "#334155" }, { n: "Зүлэг Ts (хөдөө)", c: "#16a34a" }] },
    cols: ["Хувилбар", "Ts хот 14:00, °C", "Ts асфальт 14:00, °C", "ΔT агаар 15:00, K", "ΔT агаар 04:00, K", "ΔT max, K", "Альбедо"],
    view: { pos: [0.2, 10.4, 12.6], target: [0, 0.45, 0.2] },
    reset() { st.h = +X.p.hour; st.run = false; st.dirty = true; },
    onParam(k, v) {
      if (k === "hour") { st.h = +v; st.mapH = -1; X.step(0); return; }
      if (k === "view") { st.mapH = -1; X.step(0); return; }
      st.dirty = true; if (k === "roof" || k === "trees" || k === "pave") X.step(3); else X.step(4);
    },
    onAction(k) {
      if (k === "play") { st.run = !st.run; X.act("play", { n: st.run ? "Зогсоох" : "24 цаг гүйлгэх", icon: st.run ? "pause" : "play", on: st.run }); X.step(0); }
      else if (k === "rec") { if (st.dirty) { st.dirty = false; recompute(); } X.row(rowOf(varName(), stats())); st.rec++; X.step(3); }
      else if (k === "cmp") {
        const save = { roof: X.p.roof, trees: X.p.trees, pave: X.p.pave }, res = [];
        for (const [n, v] of [["Суурь", { roof: "dark", trees: false, pave: false }], ["Сэрүүн дээвэр", { roof: "cool", trees: false, pave: false }], ["Ногоон дээвэр", { roof: "green", trees: false, pave: false }], ["Мод тарих", { roof: "dark", trees: true, pave: false }], ["Сэрүүн хучилт", { roof: "dark", trees: false, pave: true }], ["Бүгд (ногоон дээвэр + мод + хучилт)", { roof: "green", trees: true, pave: true }]]) {
          Object.assign(X.p, v); build(); simulate(); const s = stats(); X.row(rowOf(n, s)); res.push([n, s]); }
        Object.assign(X.p, save); recompute(); X.step(5);
        const b = res[0][1], best = res.slice(1, 5).sort((a, c) => a[1].dmax - c[1].dmax)[0];
        X.result(`Суурь хувилбарт хотын агаар хөдөөгөөс хамгийн ихдээ <b>${nf(b.dmax, 1)} K</b> (${hhmm(b.hmax)}) дулаан, 14:00-д хотын гадаргуу дунджаар ${nf(b.ts14, 1)} °C. Ганц арга хэмжээнээс <b>${best[0].toLowerCase()}</b> хамгийн үр дүнтэй: ΔT<sub>max</sub> ${nf(b.dmax, 1)} → ${nf(best[1].dmax, 1)} K, Ts(14:00) ${nf(b.ts14, 1)} → ${nf(best[1].ts14, 1)} °C. Бүгдийг хослуулахад ΔT<sub>max</sub> = ${nf(res[5][1].dmax, 1)} K.`); }
    },
    tick(dt) {
      st.t += dt;
      if (st.dirty && st.gate(dt)) { st.dirty = false; recompute(); }
      if (!st.sim) return;
      if (st.run) { st.h = (st.h + dt * 0.8) % 24; if (Math.abs(st.h - X.p.hour) >= 0.25 || st.h < X.p.hour) X.setParam("hour", Math.floor(st.h * 4) / 4); if (st.h > 20) X.step(2); }
      if (st.mapH !== st.h && st.gMap(dt)) { st.mapH = st.h; paintMap(st.h); }
    },
    read() {
      if (!st.sim) return [];
      const h = st.h, S = st.sim, Tr = at(S.TR, h), Tc = at(S.TCA, h), f = [0, 1, 2, 3].map((i) => at(S.FL, h, 4, i)), le = f[2];
      let mx = -99, mt = 0; for (let k = 0; k < N; k++) { const t = Tcell(k, h); if (t > mx) { mx = t; mt = st.LC[k]; } }
      return [["Цаг (нарны)", hhmm(h)], ["Нарны цацраг K↓", sp(at(S.KD, h)), "Вт/м²"], ["Хөдөөгийн агаар", nf(Tr, 1), "°C"], ["Хотын агаар (20 м хүртэл)", nf(Tc, 1), "°C"], ["Дулааны арлын эрчим ΔT", nf(Tc - Tr, 2), "K"],
        ["Ts хот дундаж / хамгийн их", `${nf(cityMean(h), 1)} / ${nf(mx, 1)} (${LCV[mt].n.split(" (")[0].toLowerCase()})`, "°C"], ["Ts хөдөөгийн зүлэг", nf(at(S.TS, h, S.nc, ruralI()), 1), "°C"],
        ["Хотын Rn / H / LE / G", f.map((v) => sp(v)).join(" / "), "Вт/м²"], ["Боуэний харьцаа β = H/LE", Math.abs(le) > 5 ? nf(f[1] / le, 2) : "—"], ["Хотын альбедо (дундаж)", nf(albedo(), 3)]];
    },
    busy: () => st.run,
    snap: () => ({ h: +st.h.toFixed(2), run: st.run, rec: st.rec }),
    load(s) { if (!s) return; st.h = clamp(+s.h || 0, 0, 23.99); st.run = !!s.run; st.rec = s.rec || 0; st.mapH = -1; X.act("play", { n: st.run ? "Зогсоох" : "24 цаг гүйлгэх", icon: st.run ? "pause" : "play", on: st.run }); },
  };
};

L.sim("uenv", (X, mode, sub) => (MODES[mode] || MODES.infra)(X, sub));
})();
