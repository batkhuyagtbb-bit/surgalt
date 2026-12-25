/* surgalt.mn — «GIS лаборатори»: газрын гадаргын шинжилгээний хөдөлгүүр gter (SGGeoKit-ийн жишиг хөдөлгүүр).
   slope — налуу тооцох 3 алгоритм (Хорн, Зевенберген–Торн, хамгийн их уналт), градус ба хувь, нүдний хэмжээний (нягтралын) нөлөө, цэгийн шинжилгээ.
   view  — харагдац (viewshed): ажиглагч ба байны өндөр, хүрээ, дэлхийн муруйлт, харааны шугамын профиль, олон цэгийн нийлбэр харагдац.
   terrain — сүүдэрлэлт (нарны азимут, өндөр, z-коэффициент, унах сүүдэр, олон чиглэлийн), муруйлт (профилийн, төлөвлөгөөний, нийт), барзгар (TRI, sd, өндрийн зөрүү,
             VRM), өндрийн ангилал (4 арга, GVF); нарны өндөр → сүүдэртэй талбайн муруй; нар ба туяа 3D-ээр.
   aspect  — экспозицийн 8/4 ангилал, 3D сарнай (давтамж, цацраг), огноо/өргөрөг/цагаар цэлмэг өдрийн цацраг (рельефийн сүүдэртэй), хойд ба өмнөд хажуу, нарны зам, ургамал.
   shed    — хуурамч хотгортой DEM → Fill → D8 (код 1–128, сум) → хуримтлал → босгоор голын сүлжээ (Стралер) → цутгалын цэг (snap) → сав газар; гол сувгийн профиль,
             борооны дусал (урсгалын хөдөлгөөн).
   g3d     — хотын загвар: барилгыг атрибутаар өндөрт гаргах (extrusion), LOD0–2, DEM 5/10/20 м, 4 давхарга нөмрөх, A–B 2D/3D зай, барилгын эзэлхүүн, огноо/цагаар
             сүүдэр ба нарны цаг.
   DEM: SGGeoKit.terrain (seed-тэй, 257 × 145 нүд, 15 м = 3.84 × 2.16 км; g3d — 129 × 73 нүд, 5 м = 640 × 360 м). */
(() => {
"use strict";
const GK = window.SGGeoKit, KIT = window.SGLabKit; if (!GK || !KIT) return;
const { clamp, nf, pack, seed0 } = KIT;
const { terrain, slope, aspect, hillshade, viewshed, profile, contours, gstats, ghist, grid, classOf, cmap, lut, legendBar, textFit, h2r, TKN } = GK;

/* ---------- нийтлэг ---------- */
const KN = Object.keys(TKN), KOPT = KN.map((k) => [k, TKN[k]]), KS = (k) => (TKN[k] || "").split(" (")[0];
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const DIRN = ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"];
const dirOf = (a) => (!(a >= 0) ? "хавтгай" : DIRN[Math.round(a / 45) % 8]);
const DW = 257, DH = 145, DCELL = 15, DC = new Map();
// DEM — 257 × 257 (15 м) гадаргаас төвийн 145 мөрийг тасална (тавцанд багтах тэгш өнцөгт); seed|kind-аар кэштэй
function dem(seed, kind) {
  const key = seed + "|" + kind; let g = DC.get(key); if (g) return g;
  const t = terrain(seed, { n: DW, kind, cell: DCELL }), j0 = (t.h - DH) >> 1; g = grid(DW, DH, 0, DCELL); g.a.set(t.a.subarray(j0 * DW, (j0 + DH) * DW)); g.kind = kind;
  DC.set(key, g); if (DC.size > 6) DC.delete(DC.keys().next().value); return g;
}
// нүдийг f дахин томруулах: (f+1)² цонхны дундаж (мэдрэгчийн нэг пикселд нэгтгэх) — нарийн DEM-ээс бүдүүн DEM
function coarsen(g, f) {
  if (f <= 1) return g; const w = Math.floor((g.w - 1) / f) + 1, h = Math.floor((g.h - 1) / f) + 1, o = grid(w, h, 0, g.cell * f), r = f >> 1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0;
    for (let b = -r; b <= r; b++) { const y = j * f + b; if (y < 0 || y >= g.h) continue; for (let a = -r; a <= r; a++) { const x = i * f + a; if (x < 0 || x >= g.w) continue; const v = g.a[y * g.w + x];
      if (v === v) { s += v; n++; } } }
    o.a[j * w + i] = n ? s / n : NaN; }
  return o;
}
// гипсометрийн өнгө: «elev» хуваарийн 0…0.86 хэсэг (цасан цагаан оройг 3 000 м-ээс намхан газарт хэрэглэхгүй)
const LEL = lut("elev"), hyp = (lo, rng) => (z) => { const q = Math.round(clamp((z - lo) / (rng || 1), 0, 1) * 219) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
const niceStep = (v) => { const m = 10 ** Math.floor(Math.log10(Math.max(v, 1e-6))), r = v / m; return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m; };
function isoLines(g, n = 10) {
  const s = gstats(g), st = niceStep((s.max - s.min) / n), lv = []; for (let z = Math.ceil(s.min / st) * st; z <= s.max; z += st) lv.push(z);
  const out = []; for (const c of contours(g, lv)) for (const ln of c.lines) out.push(ln); return { lines: out, step: st };
}
// хажуугийн самбарын жижиг тайлбар (overlay) — ангиллын өнгөт хайрцгууд
// rows = 2 — нарийн дэлгэцэнд (≤ 560 px) хоёр мөрөөр
function swatches(c, W, H, items, rows = 1) {
  const per = Math.ceil(items.length / rows), bw = (W - 16) / per, rh = (H - 4) / rows; c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "top";
  items.forEach(([t, col], q) => { const x = 8 + (q % per) * bw, y = 6 + Math.floor(q / per) * rh; c.fillStyle = col; c.fillRect(x + 2, y, bw - 4, 14);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.strokeRect(x + 2.5, y + 0.5, bw - 5, 13); c.fillStyle = "#e2e8f0"; c.fillText(textFit(c, t, bw - 2), x + bw / 2, y + 18); });
}
// overlay — нарийн дэлгэцэнд 3D хэрэгслийн товчтой давхцахгүй өргөнтэй
const ovl = (X, K) => X.overlay({ title: "", w: K.small ? 172 : 300, h: K.small ? 76 : 58 });

const M = {};

/* ======================= slope — налуугийн шинжилгээ ======================= */
M.slope = (X, K, B, G) => {
  const CLS = [0, 2, 5, 15, 30, 45, 90], CCOL = ["#1a9850", "#91cf60", "#d9ef8b", "#fee08b", "#fc8d59", "#d73027"], CRGB = CCOL.map(h2r);
  const MN = { horn: "Хорн", zt: "Зевенберген–Торн", max: "Хамгийн их уналт" }, MS = { horn: "Хорн", zt: "З–Т", max: "Макс" };
  const pctOf = (d) => Math.tan(d * Math.PI / 180) * 100, CLP = ["0–3.5", "3.5–8.7", "8.7–27", "27–58", "58–100", "> 100"], CLD = ["0–2°", "2–5°", "5–15°", "15–30°", "30–45°", "> 45°"];
  const st = { seed: seed0(), probes: 0, log: [] };
  let T = null, tKey = "", g = null, S = null, SH = null, ASP = null, HS = null, DIFF = null, sm = null, cls = [], ISO = null, isoKey = "", CT = null, mk = null, pv = { i: 0, j: 0 };
  const P = X.p, ov = ovl(X, K), SM = K.small, rw = SM ? 2 : 1, arrow = G.arrow([0, -9, 0], [0, -9, 0.1], "#1d4ed8", 0.03), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const unit = () => (P.unit === "pct" ? "%" : "°"), fmt = (d) => (P.unit === "pct" ? nf(pctOf(d), 1) : nf(d, 1));
  function build() {
    const f = Math.round(+P.res / DCELL) || 1; g = coarsen(dem(st.seed, P.kind), f);
    const key = g.w + "x" + g.h + "|" + P.hx;
    if (!T || key !== tKey) { T?.dispose(); CT = null; tKey = key;
      T = G.terrain(g, { size: 12, hx: +P.hx, at: [0, 0, 0.1], color: "elev", pick: (i, j) => { X.setParam("px", Math.round(i / (g.w - 1) * 100)); X.setParam("py", Math.round(j / (g.h - 1) * 100)); st.probes++;
        probe(); X.step(3); },
        tag: "Газрын гадарга — дарж налуу хэмжих цэг сонгоно" });
      mk = T.mark(0, 0, "#2563eb", 1); }
    else T.set(g, { rebase: true });
    isoKey = ""; analyze();
  }
  function analyze() {
    S = slope(g, { method: P.method }); SH = P.method === "horn" ? S : slope(g, { method: "horn" }); ASP = aspect(g); HS = hillshade(g, { z: +P.hx });
    if (P.method !== "horn") { DIFF = grid(g.w, g.h, 0, g.cell); for (let k = 0; k < DIFF.a.length; k++) DIFF.a[k] = S.a[k] - SH.a[k]; } else DIFF = null;
    sm = gstats(S); const sh = gstats(SH), c = ghist(S, CLS), n = c.reduce((a, b) => a + b, 0) || 1; cls = c.map((v) => (v / n) * 100); sm.horn = sh.mean;
    sm.p15 = cls[3] + cls[4] + cls[5]; paint(); bars(); probe();
  }
  function paint() {
    const v = P.view; T.shade(v !== "shade");
    if (v === "slope") T.recolor({ g: S, fn: (d) => CRGB[Math.max(0, classOf(d, CLS))] });
    else if (v === "shade") T.recolor({ g: HS, fn: (h) => { const q = 28 + 222 * h; return [q, q * 0.99, q * 0.96]; } });
    else if (v === "diff") T.recolor(DIFF ? { g: DIFF, fn: (d) => cmap("div", -clamp(d / 8, -1, 1)) } : { g: S, fn: () => [230, 230, 230] });
    else { const s = gstats(g); T.recolor(hyp(s.min, s.max - s.min)); }
    if (v === "elev") { const k = st.seed + "|" + P.kind + "|" + P.res; if (isoKey !== k) { isoKey = k; ISO = isoLines(g, 12); if (CT) CT.set(ISO.lines); else CT = T.segs(ISO.lines, "#3b2a1a", { op: 0.5 });
      } CT.mesh.visible = true; }
    else if (CT) CT.mesh.visible = false;
    legend();
  }
  function legend() {
    const c = ov.ctx, W = ov.W, H = ov.H, v = P.view; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const LB = { s: 11, color: "#e2e8f0" };
    if (v === "slope") { ov.title(SM ? `Налуу, ${unit()}` : `Налуугийн анги (${MN[P.method]}), ${unit()}`); swatches(c, W, H, (P.unit === "pct" ? CLP : CLD).map((t, q) => [t, CCOL[q]]), rw); }
    else if (v === "elev") { const s = gstats(g); ov.title(SM ? "Өндөршил, м" : `Өндөршил, м · изошугам ${nf(ISO?.step ?? 0, 0)} м`); legendBar(c, hyp(s.min, s.max - s.min), s.min, s.max, 10, 8, W - 20, 14, "", LB); }
    else if (v === "shade") { ov.title(SM ? "Сүүдэрлэлт" : "Сүүдэрлэлт (нар: азимут 315°, өндөр 45°)"); legendBar(c, "gray", 0, 1, 10, 8, W - 20, 14, "", LB); }
    else if (DIFF) { ov.title(SM ? "Зөрүү (− Хорн), °" : `Аргын зөрүү: ${MN[P.method]} − Хорн, °`); legendBar(c, (t) => cmap("div", -clamp(t / 8, -1, 1)), -8, 8, 10, 8, W - 20, 14, "", LB); }
    else { ov.title(SM ? "Зөрүү, °" : "Аргын зөрүү — Хорноос өөр арга сонгоно уу"); c.fillStyle = "#e2e8f0"; c.font = FNT(12, 600); c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(SM ? "Өөр арга сонгоно уу" : "Хорн − Хорн = 0", W / 2, H / 2); }
  }
  function bars() { X.bars((P.unit === "pct" ? CLP.map((t) => t + "%") : CLD).map((t, q) => [t, +cls[q].toFixed(2), CCOL[q]])); }
  function probe() {
    if (!T) return; const i = Math.round(clamp(+P.px, 0, 100) / 100 * (g.w - 1)), j = Math.round(clamp(+P.py, 0, 100) / 100 * (g.h - 1)), k = j * g.w + i; pv = { i, j, z: g.a[k], s: S.a[k], a: ASP.a[k] };
    T.place(mk, i, j); const a = pv.a, L = Math.max(2, Math.round(10 / (g.cell / DCELL))), lift = 0.06;
    if (a >= 0 && pv.s > 0.3) { const r = a * Math.PI / 180, i2 = clamp(i + Math.sin(r) * L, 0, g.w - 1), j2 = clamp(j - Math.cos(r) * L, 0, g.h - 1); arrow.set(T.c2w(i, j, lift), T.c2w(i2, j2, lift));
      arrow.g.visible = true; }
    else arrow.g.visible = false;
    const top = T.c2w(i, j, 0.7); lbl.pos = [top.x, top.y, top.z]; lbl.set(`${fmt(pv.s)}${unit() === "%" ? " %" : "°"} · ${dirOf(a)}`);
  }
  function score() {
    const L = st.log, byKC = {}, byKM = {}; let units = new Set(), kinds = new Set();
    for (const [kd, m, cell, mean, u] of L) { (byKC[kd + "|" + cell] ||= {})[m] = mean; (byKM[kd + "|" + m] ||= {})[cell] = mean; units.add(u); kinds.add(kd); }
    const m3 = Object.entries(byKC).find(([, o]) => Object.keys(o).length >= 3), r3 = Object.entries(byKM).find(([, o]) => Object.keys(o).length >= 3);
    const c1 = !!m3, c2 = !!r3, c3 = st.probes >= 3, c4 = units.size >= 2, c5 = kinds.size >= 2, sc = (c1 ? 30 : 0) + (c2 ? 30 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0);
    let t1 = "", t2 = "";
    if (m3) { const o = m3[1], h = o.horn, mx = o.max, zt = o.zt;
      t1 = ` — Хорн ${nf(h, 1)}°, З–Т ${nf(zt, 1)}°, хамгийн их уналт ${nf(mx, 1)}°` + (h > 0 ? ` (Хорноос ${nf((mx / h - 1) * 100, 0)} % их; лавлах 5–25 %: зөвхөн доош чиглэлийг авдаг тул их гарна)` : ""); }
    if (r3) { const o = r3[1], cs = Object.keys(o).map(Number).sort((a, b) => a - b), a = o[cs[0]], b = o[cs[cs.length - 1]];
      t2 = ` — ${cs.map((c) => `${c} м: ${nf(o[c], 1)}°`).join(", ")}; нүд ${cs[cs.length - 1] / cs[0]} дахин томроход дундаж налуу ${nf((1 - b / a) * 100, 0)} % буурсан (жижиг хэлбэр гөлгөрнө)`; }
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг газар, нэг нүдэнд 3 аргаар хэмжсэн (30)${t1}<br>${ok(c2)} 3 ба түүнээс олон нүдний хэмжээгээр хэмжсэн (30)${t2}<br>` +
      `${ok(c3)} Цэгийн налуу, чиглэлийг ${st.probes} удаа уншсан (≥ 3, 15)<br>${ok(c4)} Градус ба хувиар хоёуланг нь бүртгэсэн (10)<br>${ok(c5)} ${kinds.size} төрлийн рельефт хэмжсэн (≥ 2, 15)` +
      `<br>Одоогийн газар: дундаж ${fmt(sm.mean)} ${unit()}, налуу > 15° талбай ${nf(sm.p15, 1)} %.`);
    X.step(5);
  }
  return {
    title: "Налуугийн шинжилгээ: алгоритм, нэгж, нягтралын нөлөө",
    goal: "Газрын гадаргын тоон загвар (DEM)-аас <b>налуу</b>-г гурван алгоритмаар (Хорн, Зевенберген–Торн, хамгийн их уналт) тооцож, <b>градус ба хувь</b>-ийн ялгааг ойлгох; " +
      "нүдний хэмжээ (15–120 м) томрох тусам дундаж налуу хэрхэн буурахыг хэмжиж, налуугийн ангиллын талбайг харьцуулах; гадаргын цэг дээр налуу, чиглэлийг унших.",
    kit: ["DEM 257 × 145 нүд (15 м), 3.84 × 2.16 км", "Налуу тооцох 3 алгоритм", "Нүдийг нэгтгэх (15, 30, 60, 120 м)", "Налуугийн 6 анги, талбайн график", "Цэгийн хэмжигч (дарж сонгоно)"],
    theory: "3 × 3 цонх (a b c / d e f / g h i, Δ — нүдний хэмжээ). <b>Хорн (1981):</b> ∂z/∂x = [(c + 2f + i) − (a + 2d + g)]/(8Δ), " +
      "∂z/∂y = [(g + 2h + i) − (a + 2b + c)]/(8Δ) — 8 хөршийг жинлэж, шуугианд тэсвэртэй.<br>" +
      "<b>Зевенберген–Торн (1987):</b> ∂z/∂x = (f − d)/(2Δ), ∂z/∂y = (h − b)/(2Δ) — зөвхөн 4 хөрш, жижиг хэлбэрийг нарийн дагана. Налуу β = arctan√(p² + q²).<br>" +
      "<b>Хамгийн их уналт:</b> β = arctan max<sub>k</sub>[(z<sub>e</sub> − z<sub>k</sub>)/d<sub>k</sub>], d = Δ эсвэл Δ√2 — зөвхөн доош чиглэлийг авдаг тул их гарна.<br>" +
      "<b>Нэгж:</b> хувь = 100·tan β (45° = 100 %, 30° = 57.7 %, 5° = 8.7 %). <b>Нягтрал:</b> нүд томрох тусам жижиг хэлбэр дундажлагдаж налуу буурна — налууг ямар Δ-аар тооцсоноо заавал бичнэ.<br>" +
      "<b>Анги:</b> 0–2° хавтгай, 2–5° бага налуу, 5–15° дунд, 15–30° эгц, 30–45° маш эгц, > 45° хад, цохио.",
    safety: "Компьютерийн ажил. DEM-ийн өндрийн алдаа (хэдэн метр) бага налуутай газрын налууг их гажуудуулна; ой, барилга гадаргын өндөрт орсон бол налуу хуурамчаар их гарна. " +
      "Барилга, зам, газар тариалангийн шийдвэрт налууг ижил нүдний хэмжээ, ижил аргаар харьцуулна.",
    steps: ["Рельефийн төрлийг сонгож, «Налуу» зураглал ба ангиллын графикийг харна.", "Аргыг Хорн → Зевенберген–Торн → хамгийн их уналт болгон сольж, тус бүрд «Хэмжилт бүртгэх».",
      "Нүдний хэмжээг 15 → 120 м болгож, дундаж налуу хэрхэн буурахыг бүртгэнэ.", "Гадарга дээр дарж (эсвэл X, Y гулсуураар) цэг сонгож, налуу ба чиглэлийг уншина.",
      "Нэгжийг градус ↔ хувь сольж, өөр рельефт давтана.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "kind", n: "Рельеф", opts: KOPT, v: "mount" },
      { k: "method", n: "Арга", opts: [["horn", "Хорн (8 хөрш)"], ["zt", "Зевенберген–Торн (4 хөрш)"], ["max", "Хамгийн их уналт (D8)"]], v: "horn" },
      { k: "unit", n: "Нэгж", opts: [["deg", "Градус, °"], ["pct", "Хувь, %"]], v: "deg" },
      { k: "res", n: "Нүдний хэмжээ", opts: [[15, "15 м (нарийн)"], [30, "30 м"], [60, "60 м"], [120, "120 м (бүдүүн)"]], v: 15 },
      { k: "view", n: "Зураглал", opts: [["slope", "Налуугийн анги"], ["elev", "Өндөршил, изошугам"], ["shade", "Сүүдэрлэлт"], ["diff", "Аргын зөрүү (− Хорн)"]], v: "slope" },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 6, step: 0.5, v: 1.5 },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 42 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 46 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Налуугийн анги", y: "Талбай, %", type: "line", series: [] },
    cols: ["Рельеф", "Арга", "Нүд, м", "Нэгж", "Дундаж", "Хамгийн их", "> 15°, %", "Цэгийн налуу"],
    view: K.view({ w: 15, h: 8.5, target: [0, K.small ? 2.1 : 0.8, 0.4], dir: [0, 1.15, 1] }),
    reset() { st.seed = seed0(); st.probes = 0; st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind" || k === "res" || k === "hx") { build(); X.step(k === "res" ? 2 : 0); }
      else if (k === "method") { analyze(); X.step(1); }
      else if (k === "view") paint();
      else if (k === "unit") { legend(); bars(); probe(); X.step(4); }
      else if (k === "px" || k === "py") { st.probes++; probe(); X.step(3); }
    },
    onAction(k) {
      if (k === "rec") { const u = unit(); X.row([KS(P.kind), MN[P.method], +P.res, u, fmt(sm.mean), fmt(sm.max), nf(sm.p15, 1), fmt(pv.s)]);
        st.log.push([P.kind, P.method, +P.res, +sm.mean.toFixed(3), P.unit]); if (st.log.length > 60) st.log.shift(); X.note(`Бүртгэв: ${MS[P.method]}, ${P.res} м — дундаж ${fmt(sm.mean)} ${u}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Дундаж налуу", fmt(sm?.mean), unit()], ["Хамгийн их налуу", fmt(sm?.max), unit()], ["Налуу > 15° талбай", nf(sm?.p15, 1), "%"],
      ["Нүдний хэмжээ", nf(+P.res, 0), "м"], ["Цэгийн өндөр", nf(pv.z, 0), "м"], ["Цэгийн налуу", fmt(pv.s), unit()], ["Налуугийн чиглэл", dirOf(pv.a)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, probes: st.probes, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.probes = Math.round(num(s.probes, 0, 1e6, st.probes));
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 5).map((r) => [oneOf(r[0], KN, "hill"), oneOf(r[1], ["horn", "zt", "max"], "horn"),
        oneOf(r[2], [15, 30, 60, 120], 15), num(r[3], 0, 90, 0), oneOf(r[4], ["deg", "pct"], "deg")]);
      if (sd !== st.seed) { st.seed = sd; build(); } else probe();
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= view — харагдацын шинжилгээ ======================= */
M.view = (X, K, B, G) => {
  const NP = 121, CUMC = ["#fde047", "#a3e635", "#22c55e", "#14b8a6", "#3b82f6", "#7c3aed"], CUMR = CUMC.map(h2r), OBSC = "#f59e0b";
  const st = { seed: seed0(), obs: [], log: [], picks: 0 };
  let T = null, tKey = "", g = null, VIS = null, INR = null, CNT = null, cv = { vis: 0, inr: 0, any: 0, all: 0 }, L0 = lut("elev"), zmn = 0, zr = 1, los = null, ring = null, path = null;
  let mO = null, mT = null, mB = null, mC = [], sight = null;
  const P = X.p, ov = ovl(X, K), SM = K.small, lO = X.label("Ажиглагч", [0, 0, 0]), lT = X.label("Бай", [0, 0, 0]);
  const oPos = () => [Math.round(clamp(+P.ox, 0, 100) / 100 * (g.w - 1)), Math.round(clamp(+P.oy, 0, 100) / 100 * (g.h - 1))];
  function tPos(oi, oj) { // азимут, зайгаар бай — DEM-ийн хүрээнд тайрна
    const a = +P.az * Math.PI / 180, d = +P.dist * 1000 / g.cell, dx = Math.sin(a) * d, dy = -Math.cos(a) * d; let t = 1;
    if (oi + dx * t > g.w - 1) t = (g.w - 1 - oi) / dx; if (oi + dx * t < 0) t = -oi / dx; if (oj + dy * t > g.h - 1) t = (g.h - 1 - oj) / dy; if (oj + dy * t < 0) t = -oj / dy;
    t = clamp(Number.isFinite(t) ? t : 1, 0, 1); return [oi + dx * t, oj + dy * t];
  }
  const colorFn = (z, i, j) => {
    const k = j * g.w + i, q = Math.round(clamp((z - zmn) / zr, 0, 1) * 219) * 3, b = [L0[q], L0[q + 1], L0[q + 2]];
    if (!VIS || !INR) return b;
    if (P.show === "cum") { const c = CNT ? CNT[k] : 0; if (!st.obs.length) return b; return c ? mix(b, CUMR[Math.min(5, c - 1)], 0.62) : mix(b, [52, 40, 66], 0.72); }
    if (!INR[k]) return mix(b, [150, 150, 150], 0.55).map((v) => v * 0.85);
    return VIS[k] ? mix(b, [34, 197, 94], 0.42) : mix(b, [120, 20, 30], 0.5).map((v) => v * 0.7);
  };
  function build() {
    g = dem(st.seed, P.kind); const s = gstats(g); zmn = s.min; zr = (s.max - s.min) || 1; const key = String(P.hx);
    if (!T || key !== tKey) { T?.dispose(); tKey = key; mC = []; ring = path = null;
      T = G.terrain(g, { size: 12, hx: +P.hx, at: [0, 0, 0.1], color: colorFn, pick: onPick, tag: "Газрын гадарга — дарж ажиглагч эсвэл бай сонгоно" });
      mO = T.mark(0, 0, OBSC, 1.15); mT = T.mark(0, 0, "#22c55e", 0.8); mB = T.mark(0, 0, "#ef4444", 0.55);
      if (!sight) sight = K.trace(1, "#22c55e", 0.014); }
    else T.set(g, { rebase: true });
    compute();
  }
  function onPick(i, j) {
    st.picks++;
    if (P.pk === "tgt") { const [oi, oj] = oPos(), dx = (i - oi) * g.cell, dy = (j - oj) * g.cell, d = Math.hypot(dx, dy) / 1000;
      X.setParam("az", (Math.round(((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360) / 5) * 5) % 360); X.setParam("dist", clamp(Math.round(d * 10) / 10, 0.2, 4)); X.step(2); }
    else { X.setParam("ox", Math.round(i / (g.w - 1) * 100)); X.setParam("oy", Math.round(j / (g.h - 1) * 100)); X.step(0); }
    compute();
  }
  function vsOpt() { return { hObs: +P.hObs, hTgt: +P.hTgt, maxR: +P.maxR * 1000, curv: !!P.curv }; }
  function inRange(oi, oj, out) { const R2 = (+P.maxR * 1000 / g.cell) ** 2; let n = 0; for (let j = 0, k = 0; j < g.h; j++) for (let i = 0; i < g.w;
    i++, k++) { const v = (i - oi) ** 2 + (j - oj) ** 2 <= R2 ? 1 : 0; out[k] = v; n += v; } return n; }
  function compute() {
    const [oi, oj] = oPos(), N = g.w * g.h; INR ||= new Uint8Array(N); cv.inr = inRange(oi, oj, INR);
    VIS = viewshed(g, oi, oj, vsOpt()); let n = 0; for (let k = 0; k < N; k++) n += VIS[k]; cv.vis = n;
    CNT ||= new Uint8Array(N); CNT.fill(0); cv.any = cv.all = 0;
    if (st.obs.length) { for (const [u, v] of st.obs) { const V = viewshed(g, Math.round(u * (g.w - 1)), Math.round(v * (g.h - 1)), vsOpt()); for (let k = 0; k < N; k++) CNT[k] += V[k]; }
      for (let k = 0; k < N; k++) { if (CNT[k]) cv.any++; if (CNT[k] === st.obs.length) cv.all++; } }
    sightLine(oi, oj); scene3d(oi, oj); T.recolor(colorFn); legend();
  }
  function sightLine(oi, oj) {
    const [ti, tj] = tPos(oi, oj), Pf = profile(g, [oi, oj], [ti, tj], NP), z0 = Pf[0].z + +P.hObs, kc = P.curv ? 0.87 / (2 * 6371000) : 0;
    let mA = -Infinity, bi = -1, zlo = Infinity; for (const p of Pf) zlo = Math.min(zlo, p.z);
    const ter = [], hor = []; for (let s = 0; s < NP; s++) { const { d, z } = Pf[s], dr = kc * d * d; ter.push([d / 1000, z]);
      if (s === 0) { hor.push([0, z0]); continue; } const hz = mA === -Infinity ? zlo : z0 + mA * d + dr; hor.push([d / 1000, Math.max(zlo, hz)]);
      if (s < NP - 1) { const a = (z - dr - z0) / d; if (a > mA) { mA = a; bi = s; } } }
    const T1 = Pf[NP - 1], dT = T1.d, zT = T1.z + +P.hTgt, drT = kc * dT * dT, aT = dT > 0 ? (zT - drT - z0) / dT : 0, vis = dT <= 0 || aT >= mA;
    los = { oi, oj, ti, tj, dT, z0, zT, vis, ang: Math.atan(aT) * 180 / Math.PI, bi: vis ? -1 : bi, bP: bi >= 0 ? Pf[bi] : null };
    X.chartCfg({ series: [{ n: "Гадарга", c: "#92400e" }, { n: "Харагдах хил", c: "#2563eb" }, { n: vis ? "Харааны шугам (нээлттэй)" : "Харааны шугам (хаалттай)", c: vis ? "#16a34a" : "#dc2626" }] });
    X.plotSet(0, ter); X.plotSet(1, hor); X.plotSet(2, [[0, z0], [dT / 1000, zT]]);
    const pts = []; for (let s = 0; s < NP; s += 4) pts.push([oi + (ti - oi) * s / (NP - 1), oj + (tj - oj) * s / (NP - 1)]); pts.push([ti, tj]);
    if (path) path.set(pts); else path = T.line(pts, "#facc15", { max: 40, lift: 0.02 });
  }
  function scene3d(oi, oj) {
    const vS = T.vS, sv = P.show === "vis";
    T.place(mO, oi, oj); T.place(mT, los.ti, los.tj); mT.visible = sv; mT.head.material = X.mat(los.vis ? "#22c55e" : "#ef4444", { e: los.vis ? "#22c55e" : "#ef4444", ei: 0.3 });
    if (los.bi >= 0 && sv) { const f = los.bi / (NP - 1); T.place(mB, oi + (los.ti - oi) * f, oj + (los.tj - oj) * f); mB.visible = true; } else mB.visible = false;
    sight.set([T.c2w(oi, oj, +P.hObs * vS + 0.01), T.c2w(los.ti, los.tj, +P.hTgt * vS + 0.01)]); sight.color(los.vis ? "#22c55e" : "#ef4444"); sight.mesh.visible = sv; path.mesh.visible = sv;
    const R = +P.maxR * 1000 / g.cell, lines = []; let cur = [];
    for (let q = 0; q <= 96; q++) { const a = q / 96 * Math.PI * 2, x = oi + Math.cos(a) * R, y = oj + Math.sin(a) * R;
      if (x < 0 || y < 0 || x > g.w - 1 || y > g.h - 1) { if (cur.length > 1) lines.push(cur); cur = []; } else cur.push([x, y]); }
    if (cur.length > 1) lines.push(cur); if (ring) ring.set(lines); else ring = T.segs(lines, "#f8fafc", { op: 0.85, lift: 0.03 }); ring.mesh.visible = sv;
    while (mC.length < st.obs.length) mC.push(T.mark(0, 0, CUMC[mC.length % 6], 0.85));
    mC.forEach((m, n) => { const o = st.obs[n]; m.visible = !sv && !!o; if (o) T.place(m, o[0] * (g.w - 1), o[1] * (g.h - 1)); });
    const a = T.c2w(oi, oj, 0.72), b = T.c2w(los.ti, los.tj, 0.55); lO.pos = [a.x, a.y, a.z]; lT.pos = [b.x, b.y, b.z]; lT.show(sv); lO.show(sv);
  }
  function legend() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (P.show === "cum") { ov.title(SM ? `Нийлбэр: ${st.obs.length} цэг` : `Нийлбэр харагдац: ${st.obs.length} ажиглагч`);
      if (!st.obs.length) { c.fillStyle = "#e2e8f0"; c.font = FNT(12, 600); c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(textFit(c, SM ? "«Ажиглагч нэмэх»" : "«Ажиглагч нэмэх» — одоогийн цэгийг жагсаалтад нэмнэ", W - 12), W / 2, H / 2); return; }
      swatches(c, W, H, [["0", "#3b2f45"]].concat(st.obs.map((_, q) => [String(q + 1), CUMC[q]])), SM && st.obs.length > 3 ? 2 : 1); return; }
    ov.title(SM ? `h = ${nf(+P.hObs, 0)} м, R = ${nf(+P.maxR, 2)} км` : `Харагдац: h = ${nf(+P.hObs, 0)} м, R = ${nf(+P.maxR, 2)} км`);
    swatches(c, W, H, SM ? [["Харагдана", "#4ade80"], ["Далд", "#7f1d1d"], ["Гадна", "#9ca3af"]] : [["Харагдана", "#4ade80"], ["Харагдахгүй", "#7f1d1d"], ["Хүрээнээс гадна", "#9ca3af"]]);
  }
  function score() {
    const L = st.log, hs = new Set(), tv = new Set(), rs = new Set(), cu = new Set(), kinds = new Set(); let cum = 0;
    for (const r of L) { const [kd, h, , R, cv0, , vis, cm, no] = r; kinds.add(kd); if (cm) cum = Math.max(cum, no); else { hs.add(h); tv.add(vis); rs.add(R); cu.add(cv0); } }
    const c1 = hs.size >= 3, c2 = tv.size >= 2, c3 = cum >= 3, c4 = rs.size >= 2 || cu.size >= 2, c5 = kinds.size >= 2, sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0);
    const byH = L.filter((r) => !r[7]).sort((a, b) => a[1] - b[1]), lo = byH[0], hi = byH[byH.length - 1];
    const t1 = c1 && lo && hi ? ` — h ${nf(lo[1], 0)} м: ${nf(lo[5], 1)} % → h ${nf(hi[1], 0)} м: ${nf(hi[5], 1)} % (өндөр нэмэгдэхэд харагдац өргөсч, далд бүс багасна)` : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Ажиглагчийн ${hs.size} өөр өндрөөр хэмжсэн (≥ 3, 25)${t1}<br>${ok(c2)} Харааны шугамаар бай харагдах ба хаагдах тохиолдлыг хоёуланг нь бүртгэсэн (20)<br>` +
      `${ok(c3)} Нийлбэр харагдацыг ${cum} ажиглагчаар бүртгэсэн (≥ 3, 25)<br>${ok(c4)} Хүрээ эсвэл дэлхийн муруйлтын нөлөөг харьцуулсан (15)<br>${ok(c5)} ${kinds.size} төрлийн рельефт хэмжсэн (≥ 2, 15)<br>` +
      `Лавлах: хавтгай газарт тэнгэрийн хаяа хүртэлх зай ≈ 3.57·√h км (рефракцтай ≈ 3.83·√h) — h = ${nf(+P.hObs, 0)} м үед ${nf(3.57 * Math.sqrt(+P.hObs), 1)} км.`);
    X.step(5);
  }
  const area = (n) => n * g.cell * g.cell / 1e6;
  return {
    title: "Харагдацын шинжилгээ: ажиглах цэг, харааны шугам, нийлбэр харагдац",
    goal: "Ажиглах цэгээс <b>харагдах бүс</b>-ийг (viewshed) DEM дээр тооцож, ажиглагч ба байны өндөр, хүрээ, дэлхийн муруйлтын нөлөөг хэмжих; <b>харааны шугамын профиль</b>-оор бай яагаад " +
      "харагдах/хаагдахыг тайлбарлах; хэд хэдэн цэгийн <b>нийлбэр харагдац</b>-аар харуулын цамхаг, холбооны антенны байршлыг харьцуулах.",
    kit: ["DEM 257 × 145 нүд (15 м), 3.84 × 2.16 км", "Харагдац тооцох алгоритм (R2 туяа)", "Харааны шугамын профиль", "Нийлбэр харагдац (≤ 6 ажиглагч)", "Ажиглагч, бай (дарж сонгоно)"],
    theory: "Ажиглагчийн нүд z<sub>0</sub> = z(ажиглагч) + h. Туяан дээрх нүд харагдах нөхцөл: tan θ = (z + h<sub>бай</sub> − z<sub>0</sub>)/d ≥ өмнөх бүх нүдний хамгийн их tan θ (тэнгэрийн хаяаны өнцөг).<br>" +
      "<b>R2 арга:</b> ажиглагчаас хүрээний нүд бүр рүү туяа татаж, нүд бүрийг түүнд хамгийн ойр өнгөрсөн туяагаар шийднэ. " +
      "<b>Харагдах хил</b> — d зайд харагдахын тулд байх ёстой хамгийн бага өндөр z<sub>0</sub> + d·max tan θ.<br>" +
      "<b>Дэлхийн муруйлт ба рефракц:</b> Δz = (1 − k)·d²/(2R), k ≈ 0.13, R = 6 371 км (4 км-т ≈ 1.1 м). Хавтгай газарт тэнгэрийн хаяа хүртэлх зай ≈ 3.57·√h км.<br>" +
      "<b>Нийлбэр харагдац</b> — олон цэгийн харагдацын нийлбэр (нүд бүрийг хэдэн цэгээс харах): харуулын цамхаг, гал түймрийн ажиглалт, салхин сэнсний харагдах нөлөө.",
    safety: "Компьютерийн ажил. DEM-д ой мод, барилга ороогүй (газрын гадарга) бол бодит харагдац илүү бага байна; агаарын тунгалаг байдал, гэрэлтүүлэг тооцоонд орохгүй. " +
      "Цамхаг, антенны байршлыг хээрийн шалгалтгүйгээр зөвхөн загвараар бүү шийд.",
    steps: ["Гадарга дээр дарж (эсвэл гулсуураар) ажиглагчийг байрлуулж, харагдах бүсийг харна.", "Ажиглагчийн өндрийг 2 → 60 м болгон өөрчилж, «Хэмжилт бүртгэх».",
      "«Сонгох: бай» горимоор (эсвэл азимут, зайгаар) байг сонгож, харааны шугамын профилийг уншина.", "Хүрээ ба дэлхийн муруйлтын нөлөөг харьцуулна.",
      "«Олон цэгийн нийлбэр» горимд 3-аас олон ажиглагч нэмж бүртгэнэ.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "kind", n: "Рельеф", opts: KOPT, v: "hill" },
      { k: "show", n: "Харагдац", opts: [["vis", "Нэг цэгийн харагдац"], ["cum", "Олон цэгийн нийлбэр"]], v: "vis" },
      { k: "pk", n: "Гадаргад дарахад", opts: [["obs", "Ажиглагчийг зөөнө"], ["tgt", "Бай сонгоно"]], v: "obs" },
      { k: "hObs", n: "Ажиглагчийн өндөр (газраас)", u: "м", min: 2, max: 60, step: 2, v: 10 },
      { k: "hTgt", n: "Байны өндөр", u: "м", min: 0, max: 30, step: 1, v: 0 },
      { k: "maxR", n: "Хүрээ", u: "км", min: 0.5, max: 4, step: 0.25, v: 2.5 },
      { k: "curv", n: "Дэлхийн муруйлт ба рефракц", bool: true, v: false },
      { k: "ox", n: "Ажиглагч: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 38 },
      { k: "oy", n: "Ажиглагч: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "az", n: "Бай: азимут", u: "°", min: 0, max: 355, step: 5, v: 80 },
      { k: "dist", n: "Бай: зай", u: "км", min: 0.2, max: 4, step: 0.1, v: 1.8 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 6, step: 0.5, v: 2.5 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "add", n: "Ажиглагч нэмэх", icon: "plus" }, { k: "clr", n: "Ажиглагчдыг арилгах", icon: "x" },
      { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай, км", y: "Өндөр, м", type: "line", series: [{ n: "Гадарга", c: "#92400e" }, { n: "Харагдах хил", c: "#2563eb" }, { n: "Харааны шугам", c: "#16a34a" }] },
    cols: ["Рельеф", "h, м", "h бай, м", "R, км", "Муруйлт", "Харагдах, км²", "Хувь, %", "Бай"],
    view: K.view({ w: 15, h: 8.5, target: [0, K.small ? 2.1 : 0.8, 0.4], dir: [0, 1.15, 1] }),
    reset() { st.seed = seed0(); st.obs = []; st.log = []; st.picks = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind" || k === "hx") { build(); if (k === "kind") X.step(0); }
      else if (k === "show") { compute(); if (P.show === "cum") X.step(4); }
      else if (k === "pk") X.note(P.pk === "tgt" ? "Гадарга дээр дарж байг сонгоно уу" : "Гадарга дээр дарж ажиглагчийг зөөнө үү");
      else if (k !== "pk") { compute(); X.step(k === "hObs" ? 1 : k === "az" || k === "dist" || k === "hTgt" ? 2 : k === "maxR" || k === "curv" ? 3 : 0); }
    },
    onAction(k) {
      if (k === "rec") { const cm = P.show === "cum", inr = cv.inr || 1, kd = P.kind;
        if (cm && !st.obs.length) { X.note("Эхлээд «Ажиглагч нэмэх»-ээр цэг нэмнэ үү", true); return; }
        const N = g.w * g.h, pc = cm ? cv.any / N * 100 : cv.vis / inr * 100;
        X.row([KS(kd), cm ? "—" : nf(+P.hObs, 0), nf(+P.hTgt, 0), nf(+P.maxR, 2), P.curv ? "тийм" : "үгүй", nf(area(cm ? cv.any : cv.vis), 2), nf(pc, 1),
          cm ? `${st.obs.length} цэгийн нийлбэр` : los.vis ? "харагдана" : "хаагдсан"]);
        st.log.push([kd, +P.hObs, +P.hTgt, +P.maxR, P.curv ? 1 : 0, +pc.toFixed(2), los.vis ? 1 : 0, cm ? 1 : 0, st.obs.length]); if (st.log.length > 60) st.log.shift();
        X.note(cm ? `Бүртгэв: ${st.obs.length} цэгийн нийлбэр — ${nf(pc, 1)} %` : `Бүртгэв: h = ${nf(+P.hObs, 0)} м — ${nf(pc, 1)} %`); }
      else if (k === "add") { if (st.obs.length >= 6) { X.note("Хамгийн ихдээ 6 ажиглагч", true); return; } const [oi, oj] = oPos();
        if (st.obs.some(([u, v]) => Math.round(u * (g.w - 1)) === oi && Math.round(v * (g.h - 1)) === oj)) { X.note("Энэ цэг аль хэдийн нэмэгдсэн — ажиглагчийг зөөгөөд нэмнэ үү", true); return; }
        st.obs.push([+(oi / (g.w - 1)).toFixed(4), +(oj / (g.h - 1)).toFixed(4)]); if (P.show !== "cum") X.setParam("show", "cum"); compute(); X.step(4); }
      else if (k === "clr") { st.obs = []; compute(); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => (P.show === "cum"
      ? [["Ажиглагчийн тоо", String(st.obs.length)], ["Дор хаяж 1 цэгээс харагдах", nf(g ? cv.any / (g.w * g.h) * 100 : 0, 1), "%"], ["Бүх цэгээс харагдах", nf(g ? cv.all / (g.w * g.h) * 100 : 0, 1), "%"],
        ["Хамрах талбай", nf(g ? area(cv.any) : 0, 2), "км²"]]
      : [["Харагдах талбай", nf(g ? area(cv.vis) : 0, 2), "км²"], ["Хүрээн доторх хувь", nf(cv.vis / (cv.inr || 1) * 100, 1), "%"], ["Нүдний өндөр (далайн түвшнээс)", nf(los?.z0, 0), "м"],
        ["Бай хүртэлх зай", nf(los ? los.dT / 1000 : 0, 2), "км"], ["Бай", los?.vis ? "харагдана" : "хаагдсан"], ["Байны өндрийн өнцөг", nf(los?.ang, 2), "°"]]),
    busy: () => false,
    snap: () => pack({ seed: st.seed, obs: st.obs, log: st.log, picks: st.picks }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.obs = (Array.isArray(s.obs) ? s.obs.slice(0, 6) : []).filter((o) => Array.isArray(o) && o.length >= 2).map((o) => [num(o[0], 0, 1, 0.5), num(o[1], 0, 1, 0.5)]);
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 9).map((r) => [oneOf(r[0], KN, "hill"), num(r[1], 0, 100, 10), num(r[2], 0, 100, 0),
        num(r[3], 0, 10, 2.5), r[4] ? 1 : 0, num(r[5], 0, 100, 0), r[6] ? 1 : 0, r[7] ? 1 : 0, Math.round(num(r[8], 0, 6, 0))]);
      st.picks = Math.round(num(s.picks, 0, 1e6, 0));
      if (sd !== st.seed) { st.seed = sd; build(); } else compute();
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= нийтлэг: terrain, aspect, shed, g3d ======================= */
const { curvature, fill, d8, acc, streams, strahler, basin, snapPour, classify, sun, D8, r2h, gclone, bil, rasterize, noise } = GK;
const T3 = window.THREE, D2R = Math.PI / 180, rng = KIT.rng;
const sunDir = (az, alt) => { const a = az * D2R, h = alt * D2R; return [Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)]; };
const pctl = (a, p) => { const s = Float32Array.from(a).filter((v) => v === v).sort(); return s.length ? s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))] : NaN; };
const angD = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
const DOY = [[80, "3/21 — хаврын тэгшитгэл"], [172, "6/21 — зуны туйл"], [266, "9/23 — намрын тэгшитгэл"], [355, "12/21 — өвлийн туйл"]], DOYS = { 80: "3/21", 172: "6/21", 266: "9/23", 355: "12/21" };
const lineChart = (X, cfg, ser) => { X.bars(null); X.chartCfg(Object.assign({ type: "line", lines: [], series: ser.map(([n, c]) => ({ n, c })) }, cfg)); };
const mkGrid = (g, a) => ({ w: g.w, h: g.h, a, cell: g.cell });
// recol — эхлээд шинэ өнгө, дараа нь (өөрчлөгдсөн бол л) hillshade — T.shade() хуучин өнгөний функцээр дахин будахаас сэргийлнэ
const recol = (T, c, sh = true) => { const s0 = T._sh ?? true; T.recolor(c); if (s0 !== sh) { T._sh = sh; T.shade(sh); } };
// castShadow — унах сүүдэр (рельефээр хаагдах): нарны талаас «сүүдрийн өндөр»-ийг мөр/багана дамжуулан шүүрдэх O(N) арга;
// H = max(z, H_дээд − L·tan α), нүд сүүдэрт ⇔ H_дээд − L·tan α > z. Туяаны давталттай (brute force) харьцуулахад ≈ 99 % нүдэнд таарна.
const SHH = {};
function castShadow(g, az, alt, out) {
  const { w, h, a } = g, N = w * h; out = out || new Uint8Array(N);
  if (alt <= 0) { out.fill(1); return out; } if (alt >= 89.9) { out.fill(0); return out; }
  let H = SHH.a; if (!H || H.length < N) H = SHH.a = new Float32Array(N);
  const di = Math.sin(az * D2R), dj = -Math.cos(az * D2R), m = Math.max(Math.abs(di), Math.abs(dj)), ux = di / m, uy = dj / m, drop = Math.hypot(ux, uy) * (g.cell || 1) * Math.tan(alt * D2R);
  const col = Math.abs(ux) >= Math.abs(uy), outer = col ? w : h, inner = col ? h : w, so = col ? ux : uy, si = col ? uy : ux;
  for (let q = 0; q < outer; q++) {
    const o = so > 0 ? outer - 1 - q : q, ou = o + (so > 0 ? 1 : -1);
    for (let p = 0; p < inner; p++) {
      const i = col ? o : p, j = col ? p : o, k = j * w + i, z = a[k]; if (z !== z) { H[k] = -1e30; out[k] = 0; continue; }
      let hu = -1e30;
      if (ou >= 0 && ou < outer) { const y = p + si; if (y >= 0 && y <= inner - 1) { const y0 = Math.floor(y), y1 = Math.min(inner - 1, y0 + 1), f = y - y0;
        hu = H[col ? y0 * w + ou : ou * w + y0] * (1 - f) + H[col ? y1 * w + ou : ou * w + y1] * f; } }
      const hd = hu - drop; out[k] = hd > z + 0.05 ? 1 : 0; H[k] = hd > z ? hd : z;
    }
  }
  return out;
}
// sunRig — нар (гэрэлтэх бөмбөлөг), туяа (сум), азимут-өндрийн нум эсвэл өдрийн зам; ghost — нэмэлт (олон чиглэлийн) нарнууд
function sunRig(X, K, G) {
  const mk = (s, ei) => { const m = new T3.Mesh(K.ballGeo(), X.mat("#fde047", { e: "#facc15", ei })); m.scale.setScalar(s); K.root.add(m); return m; };
  const ball = mk(0.3, 1.4), gh = [mk(0.17, 0.8), mk(0.17, 0.8), mk(0.17, 0.8)], ray = G.arrow([0, 0, 0], [0, 0.1, 0], "#f59e0b", 0.035), arc = K.trace(48, "#fbbf24", 0.012);
  const at = (c, d, R) => [c[0] + d[0] * R, c[1] + d[1] * R, c[2] + d[2] * R];
  const S = {
    set(az, alt, c, R = 5.2, path) {
      const d = sunDir(az, alt), p = at(c, d, R); ball.position.set(p[0], p[1], p[2]); ray.set(at(c, d, R * 0.88), at(c, d, 0.5));
      if (path) arc.set(path); else { const pts = [c.slice()]; for (let q = 0; q <= 24; q++) pts.push(at(c, sunDir(az, alt * q / 24), R)); arc.set(pts); }
      ball.visible = ray.g.visible = alt > 0; ball.castShadow = false;
    },
    ghost(list, c, R = 5.2) { gh.forEach((m, q) => { const o = list[q]; m.visible = !!o; m.castShadow = false; if (o) { const p = at(c, sunDir(o[0], o[1]), R); m.position.set(p[0], p[1], p[2]); } }); },
    show(b) { ball.visible = ray.g.visible = arc.mesh.visible = !!b; if (!b) gh.forEach((m) => (m.visible = false)); },
  };
  return S;
}
// northArrow — тавцан дээрх хойд зүгийн сум (−z = хойд)
function northArrow(K, G, x, z) {
  G.arrow([x, 0.12, z + 0.45], [x, 0.12, z - 0.45], "#dc2626", 0.045);
  const t = K.text("Хойд", { h: 0.28, color: "#0f172a", bg: "#ffffff" }); t.position.set(x, 0.42, z - 0.7); K.root.add(t);
}

/* ======================= terrain — гадаргын шинжилгээ (hillshade, муруйлт, барзгар, ангилал) ======================= */
M.terrain = (X, K, B, G) => {
  const VN = { hs: "Сүүдэрлэлт (hillshade)", multi: "Олон чиглэлийн сүүдэрлэлт", curv: "Муруйлт", rough: "Барзгар байдал", elev: "Өндрийн ангилал" }, VK = Object.keys(VN);
  const VS = { hs: "Сүүдэрлэлт", multi: "Олон чиглэлийн", curv: "Муруйлт", rough: "Барзгар", elev: "Ангилал" };
  const CT = ["prof", "plan", "total"], CTN = { prof: "профилийн", plan: "төлөвлөгөөний", total: "нийт" };
  const RMK = ["tri", "sd", "rel", "vrm"], RMN = { tri: "TRI", sd: "өндрийн sd", rel: "өндрийн зөрүү", vrm: "VRM" }, RMU = { tri: "м", sd: "м", rel: "м", vrm: "" };
  const CMK = ["eq", "quant", "jenks", "sd"], CMN = { eq: "тэнцүү завсар", quant: "квантиль", jenks: "Женкс", sd: "стандарт хазайлт" };
  const CB = [-1e9, -1, -0.1, 0.1, 1, 1e9], CBN = ["Хүчтэй хотгор", "Хотгор", "Хавтгай", "Гүдгэр", "Хүчтэй гүдгэр"], CBS = ["< −1", "−1…−0.1", "±0.1", "0.1…1", "> 1"];
  const CBC = ["#2166ac", "#67a9cf", "#eeeeee", "#ef8a62", "#b2182b"], MDA = [225, 270, 315, 360], CEN = [0, 1.3, 0.1];
  const st = { seed: seed0(), log: [], probes: 0 };
  const P = X.p, SM = K.small, ov = ovl(X, K), rig = sunRig(X, K, G), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  let T = null, tKey = "", g = null, HS = null, CV = null, RG = null, BR = [], CLG = null, CTS = null, mk = null, keys = {}, pv = {};
  const sm = {};
  northArrow(K, G, -6.85, -1.4);
  const ijOf = () => [Math.round(clamp(+P.px, 0, 100) / 100 * (g.w - 1)), Math.round(clamp(+P.py, 0, 100) / 100 * (g.h - 1))];
  // барзгар байдлын растер: TRI (Райли 1999, 3 × 3), цонхны sd, өндрийн зөрүү (max − min), VRM (Саппингтон 2007, нэгж нормалын тархалт)
  function roughG(gg, m, r) {
    const { w, h, a } = gg, N = w * h, o = grid(w, h, 0, gg.cell);
    if (m === "tri") { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const z = a[j * w + i]; let s = 0;
      for (const [di, dj] of D8) { const d = a[clamp(j + dj, 0, h - 1) * w + clamp(i + di, 0, w - 1)] - z; s += d * d; } o.a[j * w + i] = Math.sqrt(s); } return o; }
    if (m === "rel") { const mx = new Float32Array(N), mn = new Float32Array(N);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let M1 = -Infinity, M0 = Infinity; for (let q = Math.max(0, i - r); q <= Math.min(w - 1, i + r); q++) { const v = a[j * w + q]; if (v > M1) M1 = v;
        if (v < M0) M0 = v; }
        mx[j * w + i] = M1; mn[j * w + i] = M0; }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let M1 = -Infinity, M0 = Infinity; for (let q = Math.max(0, j - r); q <= Math.min(h - 1, j + r); q++) { const k = q * w + i; if (mx[k] > M1) M1 = mx[k];
        if (mn[k] < M0) M0 = mn[k]; }
        o.a[j * w + i] = M1 - M0; } return o; }
    let comps;
    if (m === "sd") { const mu = gstats(gg).mean, c0 = new Float64Array(N), c1 = new Float64Array(N); for (let k = 0; k < N; k++) { const d = a[k] - mu; c0[k] = d; c1[k] = d * d; } comps = [c0, c1]; }
    else { const S = slope(gg), A = aspect(gg), x = new Float64Array(N), y = new Float64Array(N), z = new Float64Array(N);
      for (let k = 0; k < N; k++) { const b = S.a[k] * D2R, az = A.a[k] * D2R, sb = A.a[k] < 0 ? 0 : Math.sin(b); x[k] = sb * Math.sin(az); y[k] = sb * Math.cos(az); z[k] = Math.cos(b); } comps = [x, y, z]; }
    const W1 = w + 1, SA = comps.map((c) => { const s = new Float64Array(W1 * (h + 1)); for (let j = 0; j < h; j++) for (let i = 0; i < w;
      i++) s[(j + 1) * W1 + i + 1] = c[j * w + i] + s[j * W1 + i + 1] + s[(j + 1) * W1 + i] - s[j * W1 + i]; return s; });
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const i0 = Math.max(0, i - r), i1 = Math.min(w, i + r + 1), j0 = Math.max(0, j - r), j1 = Math.min(h, j + r + 1), n = (i1 - i0) * (j1 - j0),
        q = (s) => s[j1 * W1 + i1] - s[j0 * W1 + i1] - s[j1 * W1 + i0] + s[j0 * W1 + i0];
      if (m === "sd") { const mu = q(SA[0]) / n; o.a[j * w + i] = Math.sqrt(Math.max(0, q(SA[1]) / n - mu * mu)); } else o.a[j * w + i] = Math.max(0, 1 - Math.hypot(q(SA[0]), q(SA[1]), q(SA[2])) / n);
    }
    return o;
  }
  // сүүдэрлэлт: нэг чиглэлийн (z-коэффициент, унах сүүдэр) эсвэл олон чиглэлийн (Марк 1992: 225°, 270°, 315°, 360°, жин = sin²(экспозиц − азимут))
  function shadeG() {
    const az = +P.az, alt = +P.alt, z = +P.zf, N = g.w * g.h; let o;
    if (P.view === "multi") { const A = aspect(g), L4 = MDA.map((a) => hillshade(g, { az: a, alt, z })); o = grid(g.w, g.h, 0, g.cell);
      for (let k = 0; k < N; k++) { const as = A.a[k]; let s = 0, ws = 0; for (let q = 0; q < 4; q++) { const wq = as < 0 ? 1 : Math.sin((as - MDA[q]) * D2R) ** 2 + 1e-3; s += wq * L4[q].a[k]; ws += wq;
        } o.a[k] = s / ws; } }
    else o = hillshade(g, { az, alt, z });
    let self = 0, sh = 0; const cs = P.view === "hs" && P.shad ? castShadow(g, az, alt) : null;
    for (let k = 0; k < N; k++) { const s0 = o.a[k] <= 0.002; if (s0) self++; if (s0 || (cs && cs[k])) { sh++; if (cs && cs[k]) o.a[k] = 0; } }
    const s = gstats(o); sm.self = self / N * 100; sm.shadow = sh / N * 100; sm.hs = s.mean * 255; sm.hsSd = s.sd * 255; return o;
  }
  function classes() {
    const k = +P.nk, N = g.w * g.h, s = gstats(g); BR = classify(g, k, P.cm); CLG = new Uint8Array(N); const cnt = new Array(k).fill(0), sum = new Array(k).fill(0);
    for (let q = 0; q < N; q++) { let c = classOf(g.a[q], BR); if (c < 0) c = g.a[q] < BR[0] ? 0 : k - 1; CLG[q] = c; cnt[c]++; sum[c] += g.a[q]; }
    let sdam = 0, sdcm = 0; for (let q = 0; q < N; q++) { const z = g.a[q]; sdam += (z - s.mean) ** 2; sdcm += (z - sum[CLG[q]] / (cnt[CLG[q]] || 1)) ** 2; }
    sm.gvf = sdam > 0 ? 1 - sdcm / sdam : 1; sm.cnt = cnt.map((v) => v / N * 100); const hy = hyp(s.min, s.max - s.min); sm.ccol = BR.slice(0, k).map((b, q) => hy((b + BR[q + 1]) / 2));
    const lines = []; for (const c of contours(g, BR.slice(1, k))) for (const ln of c.lines) lines.push(ln);
    if (CTS) CTS.set(lines); else CTS = T.segs(lines, "#1f2937", { op: 0.6 });
  }
  function analyze() {
    const base = st.seed + "|" + P.kind, kh = [base, P.view === "multi" ? "m" : "h", P.az, P.alt, P.zf, P.view === "hs" && P.shad].join("|");
    if (keys.hs !== kh) { keys.hs = kh; HS = shadeG(); }
    if (keys.cv !== base) { keys.cv = base; CV = curvature(g); keys.cs = ""; }
    const kc = base + "|" + P.ct; if (keys.cs !== kc) { keys.cs = kc; const C = CV[P.ct], c = ghist(C, CB), n = c.reduce((a, b) => a + b, 0) || 1; sm.cb = c.map((v) => v / n * 100);
      sm.cvx = sm.cb[3] + sm.cb[4]; sm.ccv = sm.cb[0] + sm.cb[1]; sm.cq = Math.max(0.2, pctl(Float32Array.from(C.a, Math.abs), 0.95)); sm.cs = gstats(C); }
    const kr = base + "|" + P.rm + "|" + P.win; if (keys.rg !== kr) { keys.rg = kr; RG = roughG(g, P.rm, (+P.win - 1) / 2); sm.rg = gstats(RG); sm.rg90 = pctl(RG.a, 0.9); sm.rgHi = Math.max(1e-4, pctl(RG.a, 0.98)); }
    const kl = base + "|" + P.cm + "|" + P.nk; if (keys.cl !== kl) { keys.cl = kl; classes(); }
    paint(); chart(); probe();
  }
  function paint() {
    const v = P.view, hv = v === "hs" || v === "multi";
    if (hv) recol(T, { g: HS, fn: (s) => { const q = 24 + 226 * s; return [q, q * 0.99, q * 0.95]; } }, false);
    else if (v === "curv") { const q = sm.cq; recol(T, { g: CV[P.ct], fn: (c) => cmap("div", -clamp(c / q, -1, 1)) }); }
    else if (v === "rough") recol(T, { g: RG, cmap: "viridis", min: 0, max: sm.rgHi });
    else recol(T, { g, fn: (z, i, j) => sm.ccol[CLG[j * g.w + i]] });
    if (CTS) CTS.mesh.visible = v === "elev";
    rig.show(hv); if (hv) { const az = v === "multi" ? 315 : +P.az; rig.set(az, +P.alt, CEN); rig.ghost(v === "multi" ? [[225, +P.alt], [270, +P.alt], [360, +P.alt]] : [], CEN); }
    legend();
  }
  function legend() {
    const c = ov.ctx, W = ov.W, H = ov.H, v = P.view, LB = { s: 11, color: "#e2e8f0" }; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (v === "hs") { ov.title(SM ? `Сүүдэр ${P.az}°/${P.alt}°` : `Сүүдэрлэлт (0–255): азимут ${P.az}°, өндөр ${P.alt}°${P.shad ? ", унах сүүдэртэй" : ""}`); legendBar(c, "gray", 0, 255, 10, 8, W - 20, 14, "", LB); }
    else if (v === "multi") { ov.title(SM ? "Олон чиглэлийн (4 нар)" : `Олон чиглэлийн сүүдэрлэлт (225°, 270°, 315°, 360°), өндөр ${P.alt}°`); legendBar(c, "gray", 0, 255, 10, 8, W - 20, 14, "", LB); }
    else if (v === "curv") { ov.title(SM ? "Муруйлт, 1/100 м" : `Муруйлт (${CTN[P.ct]}), 1/100 м: + гүдгэр, − хотгор`); swatches(c, W, H, CBS.map((t, q) => [t, CBC[q]]), SM ? 2 : 1); }
    else if (v === "rough") { ov.title(SM ? `Барзгар: ${RMN[P.rm]}` : `Барзгар: ${RMN[P.rm]}${P.rm === "tri" ? " (3 × 3)" : `, цонх ${P.win} × ${P.win}`}${RMU[P.rm] ? ", " + RMU[P.rm] : " (0–1)"}`);
      legendBar(c, "viridis", 0, sm.rgHi, 10, 8, W - 20, 14, "", LB); }
    else { ov.title(SM ? `${P.nk} анги, доод хил, м` : `Өндрийн ${P.nk} анги (${CMN[P.cm]}), доод хил, м · GVF ${nf(sm.gvf, 3)}`); swatches(c, W, H, sm.ccol.map((col, q) => [nf(BR[q], 0), r2h(col)]),
      SM && +P.nk > 4 ? 2 : 1); }
  }
  function chart() {
    const v = P.view;
    if (v === "hs" || v === "multi") {
      const key = [st.seed, P.kind, P.az, P.zf].join("|");
      if (keys.ch !== key) { keys.ch = key; const AL = [2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 88], s1 = [], s2 = [], buf = new Uint8Array(g.w * g.h);
        for (const al of AL) { const h = hillshade(g, { az: +P.az, alt: al, z: +P.zf }), cs = castShadow(g, +P.az, al, buf); let a = 0, b = 0;
          for (let k = 0; k < h.a.length; k++) { const s = h.a[k] <= 0.002; if (s) a++; if (s || cs[k]) b++; } s1.push([al, +(a / h.a.length * 100).toFixed(2)]); s2.push([al, +(b / h.a.length * 100).toFixed(2)]); }
        sm.curve = [s1, s2]; }
      lineChart(X, { x: `Нарны өндөр, ° (азимут ${P.az}°)`, y: "Сүүдэртэй талбай, %", lines: [{ x: +P.alt, n: "одоо", c: "#f59e0b" }] }, [["Өөрийн сүүдэр (налуу нарнаас эргэсэн)", "#475569"], ["+ унах сүүдэр (хаалт)",
        "#1d4ed8"]]);
      X.plotSet(0, sm.curve[0]); X.plotSet(1, sm.curve[1]);
    } else if (v === "curv") { X.chartCfg({ x: `Муруйлтын анги (${CTN[P.ct]}), 1/100 м`, y: "Талбай, %", lines: [] }); X.bars(CBN.map((t, q) => [t, +sm.cb[q].toFixed(2), q === 2 ? "#cbd5e1" : CBC[q]])); }
    else if (v === "rough") {
      const key = [st.seed, P.kind, P.rm].join("|");
      if (keys.rc !== key) { keys.rc = key; sm.rcur = P.rm === "tri" ? [1, 2, 4, 8].map((f) => [15 * f, +gstats(roughG(coarsen(g, f), "tri", 1)).mean.toFixed(3)]) : [3, 5, 9, 15].map((wn) => [wn, +gstats(roughG(g,
        P.rm, (wn - 1) / 2)).mean.toFixed(4)]); }
      lineChart(X, { x: P.rm === "tri" ? "Нүдний хэмжээ, м (TRI нь 3 × 3)" : "Цонхны хэмжээ, нүд", y: `Дундаж ${RMN[P.rm]}${RMU[P.rm] ? ", " + RMU[P.rm] : ""}` }, [[`${RMN[P.rm]} — ${KS(P.kind)}`, "#7c3aed"]]);
      X.plotSet(0, sm.rcur);
    } else { X.chartCfg({ x: `Өндрийн анги (${CMN[P.cm]}), м`, y: "Талбай, %", lines: [] }); X.bars(sm.cnt.map((p, q) => [`${nf(BR[q], 0)}–${nf(BR[q + 1], 0)}`, +p.toFixed(2), r2h(sm.ccol[q])])); }
  }
  function probe() {
    if (!T) return; const [i, j] = ijOf(), k = j * g.w + i; pv = { z: g.a[k], hs: HS.a[k] * 255, c: CV[P.ct].a[k], r: RG.a[k], cl: CLG[k] };
    T.place(mk, i, j); const top = T.c2w(i, j, 0.7); lbl.pos = [top.x, top.y, top.z]; const v = P.view;
    lbl.set(v === "curv" ? `${pv.c > 0 ? "+" : ""}${nf(pv.c, 2)} · ${CBN[Math.max(0, classOf(pv.c, CB))].toLowerCase()}`
      : v === "rough" ? `${RMN[P.rm]} ${nf(pv.r, P.rm === "vrm" ? 4 : 1)}${RMU[P.rm] ? " " + RMU[P.rm] : ""}`
      : v === "elev" ? `${nf(pv.z, 0)} м · ${pv.cl + 1}-р анги` : `гэрэлтэлт ${nf(pv.hs, 0)}`);
  }
  function build() {
    g = dem(st.seed, P.kind); const key = String(P.hx);
    if (!T || key !== tKey) { T?.dispose(); tKey = key; CTS = null; keys.cl = "";
      T = G.terrain(g, { size: 12, hx: +P.hx, at: [0, 0, 0.1], color: "elev", tag: "Газрын гадарга — дарж цэгийн утгыг уншина",
        pick: (i, j) => { X.setParam("px", Math.round(i / (g.w - 1) * 100)); X.setParam("py", Math.round(j / (g.h - 1) * 100)); st.probes++; probe(); X.step(4); } });
      mk = T.mark(0, 0, "#2563eb", 1); }
    else T.set(g, { rebase: true });
    analyze();
  }
  function vis() {
    const v = P.view; X.paramVis("az", v === "hs"); X.paramVis("alt", v === "hs" || v === "multi"); X.paramVis("zf", v === "hs" || v === "multi"); X.paramVis("shad", v === "hs");
    X.paramVis("ct", v === "curv"); X.paramVis("rm", v === "rough"); X.paramVis("win", v === "rough" && P.rm !== "tri"); X.paramVis("cm", v === "elev"); X.paramVis("nk", v === "elev");
  }
  function record() {
    const v = P.view, kd = P.kind; let row, lg;
    if (v === "hs" || v === "multi") { const cs = v === "hs" && P.shad;
      row = [KS(kd), VS[v], `${v === "multi" ? "225–360" : P.az}°, ${P.alt}°, z ${P.zf}${cs ? ", хаалт" : ""}`, nf(sm.hs, 0), nf(sm.hsSd, 0), `сүүдэр ${nf(sm.shadow, 1)} %`, nf(pv.hs, 0)];
      lg = [kd, v, +P.az, +P.alt, cs ? 1 : 0, +sm.hs.toFixed(2), +sm.shadow.toFixed(2)]; }
    else if (v === "curv") { row = [KS(kd), VS[v], CTN[P.ct], nf(sm.cs.mean, 3), nf(sm.cs.sd, 3), `гүдгэр ${nf(sm.cvx, 1)} %, хотгор ${nf(sm.ccv, 1)} %`, nf(pv.c, 2)];
      lg = [kd, v, CT.indexOf(P.ct), 0, 0, +sm.cvx.toFixed(2), +sm.ccv.toFixed(2)]; }
    else if (v === "rough") { const d = P.rm === "vrm" ? 4 : 2; row = [KS(kd), VS[v], `${RMN[P.rm]}${P.rm === "tri" ? "" : `, ${P.win} × ${P.win}`}`, nf(sm.rg.mean, d), nf(sm.rg.sd, d), `P90 = ${nf(sm.rg90, d)}`,
      nf(pv.r, d)];
      lg = [kd, v, RMK.indexOf(P.rm), +P.win, 0, +sm.rg.mean.toFixed(5), +sm.rg90.toFixed(5)]; }
    else { const s = gstats(g); row = [KS(kd), VS[v], `${CMN[P.cm]}, ${P.nk}`, nf(s.mean, 0), nf(s.sd, 0), `GVF ${nf(sm.gvf, 3)}`, `${pv.cl + 1}-р анги`];
      lg = [kd, v, CMK.indexOf(P.cm), +P.nk, 0, +sm.gvf.toFixed(4), 0]; }
    X.row(row); st.log.push(lg); if (st.log.length > 60) st.log.shift(); X.note(`Бүртгэв: ${VS[v]} — ${row[2]}`);
  }
  function score() {
    const L = st.log, H = L.filter((r) => r[1] === "hs" || r[1] === "multi"), alts = [...new Set(H.map((r) => r[3]))], azs = [...new Set(L.filter((r) => r[1] === "hs").map((r) => r[2]))];
    let az2 = null; for (const a of azs) for (const b of azs) if (!az2 && angD(a, b) >= 90) az2 = [a, b];
    const cts = new Set(L.filter((r) => r[1] === "curv").map((r) => r[2])), rk = {}; for (const r of L) if (r[1] === "rough") rk[r[0]] = r;
    const me = {}; for (const r of L) if (r[1] === "elev") me[r[2]] = r[5];
    const c1 = alts.length >= 3, c2 = !!az2, c3 = cts.size >= 2, c4 = Object.keys(rk).length >= 2, c5 = Object.keys(me).length >= 3, sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 25 : 0);
    const hs = H.slice().sort((a, b) => a[3] - b[3]), lo = hs[0], hi = hs[hs.length - 1];
    const t1 = c1 ? ` — өндөр ${lo[3]}°: сүүдэр ${nf(lo[6], 1)} %, ${hi[3]}°: ${nf(hi[6], 1)} % (нар намсах тусам сүүдэр огцом өснө)` : "";
    const t2 = c2 ? ` — ${az2[0]}° ба ${az2[1]}°: гэрлийг өмнөд талаас тусгахад хотгор гүдгэр мэт урвуу харагдана (рельефийн урвуу хуурмаг), тиймээс зураглалд 315° стандарт` : "";
    const t4 = c4 ? " — " + Object.values(rk).map((r) => `${KS(r[0])}: ${RMN[RMK[r[2]]]} ${nf(r[5], r[2] === 3 ? 4 : 2)}`).join(", ") : "";
    const best = Object.entries(me).sort((a, b) => b[1] - a[1])[0];
    const t5 = c5 ? " — GVF: " + Object.entries(me).map(([m, v]) => `${CMN[CMK[m]]} ${nf(v, 3)}`).join(", ") + `; хамгийн сайн — ${CMN[CMK[best[0]]]} (лавлах: Женкс ангийн доторх хэлбэлзлийг хамгийн бага болгодог)` : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Сүүдэрлэлтийг нарны ${alts.length} өөр өндрөөр бүртгэсэн (≥ 3, 25)${t1}<br>${ok(c2)} Нарны азимутыг ≥ 90°-аар өөрчилж харьцуулсан (15)${t2}<br>` +
      `${ok(c3)} Муруйлтын ${cts.size} төрлийг бүртгэсэн (≥ 2, 15)<br>` +
      `${ok(c4)} Барзгар байдлыг ${Object.keys(rk).length} рельефт хэмжсэн (≥ 2, 20)${t4}<br>${ok(c5)} Өндрийг ${Object.keys(me).length} аргаар ангилж GVF харьцуулсан (≥ 3, 25)${t5}`);
    X.step(5);
  }
  return {
    title: "Гадаргын шинжилгээ: сүүдэрлэлт, муруйлт, барзгар байдал, өндрийн ангилал",
    goal: "DEM-ээс GIS-ийн гадаргын растер хэрэгслээр <b>сүүдэрлэлт</b> (нарны азимут, өндөр, z-коэффициент, унах сүүдэр, олон чиглэлийн), <b>муруйлт</b> (профилийн, төлөвлөгөөний), " +
      "<b>барзгар байдал</b> (TRI, sd, өндрийн зөрүү, VRM) ба <b>өндрийн ангилал</b> (4 арга, GVF) гаргаж, нарны байрлал сүүдэрт хэрхэн нөлөөлөхийг хэмжих.",
    kit: ["DEM 257 × 145 нүд (15 м), 3.84 × 2.16 км", "Нар (азимут, өндөр) ба туяа — 3D", "Сүүдэрлэлт, унах сүүдэр (шүүрдэх арга)", "Муруйлт, барзгарын 4 хэмжүүр", "Ангиллын 4 арга, GVF",
      "Цэгийн хэмжигч (дарж сонгоно)"],
    theory: "<b>Сүүдэрлэлт</b> = 255·max(0, cos Z·cos β + sin Z·sin β·cos(A<sub>нар</sub> − A)), Z = 90° − өндөр, β — налуу, A — экспозиц (Хорны 3 × 3 ялгавар; z-коэффициент налууг өсгөнө). " +
      "<b>Өөрийн сүүдэр</b> — налуу нарнаас эргэсэн (cos i ≤ 0); <b>унах сүүдэр</b> — урд талын өндөрлөг туяаг хаасан. Олон чиглэлийн сүүдэрлэлт: 4 азимутын жигнэсэн нийлбэр (жин sin²(A − азимут)).<br>" +
      "<b>Муруйлт</b> (Зевенберген–Торн, 1/100 м): профилийн — налуугийн дагуух (урсгал хурдсах/удаашрах), төлөвлөгөөний — хэвтээ (урсгал нийлэх/сарних); + гүдгэр, − хотгор.<br>" +
      "<b>TRI</b> (Райли, 1999) = √Σ(z<sub>i</sub> − z<sub>0</sub>)² (8 хөрш); <b>VRM</b> (Саппингтон, 2007) = 1 − |Σn|/N — нэгж нормалын тархалт, налуунаас үл хамаарах барзгар.<br>" +
      "<b>GVF</b> = 1 − SDCM/SDAM (ангийн доторх ба нийт квадрат хазайлт) — ангиллын чанар; Женксийн арга GVF-ийг хамгийн их болгоно.",
    safety: "Компьютерийн ажил. Сүүдэрлэлт бол харагдах байдал — хэмжилт биш; 315°-аас өөр азимутад рельеф урвуу харагдаж, тайлбар алдагдаж болно. Барзгар, муруйлтын утга нүдний хэмжээ, цонхноос " +
      "хамаардаг тул ямар тохиргоогоор тооцсоноо заавал бичнэ. Гадарга, нар — сургалтын загвар.",
    steps: ["«Сүүдэрлэлт»-д нарны өндрийг 3 ба түүнээс олон утгаар сольж, сүүдэртэй талбайн графикийг уншиж, «Хэмжилт бүртгэх».",
      "Азимутыг 315° ↔ 135° болгож рельефийн урвуу хуурмагийг ажиглаж бүртгэнэ; «Унах сүүдэр»-ийг асааж ялгааг харна.", "«Муруйлт»-д профилийн ба төлөвлөгөөний муруйлтыг бүртгэнэ.",
      "«Барзгар байдал»-ыг 2 рельефт хэмжиж, цонх/нүдний хэмжээний нөлөөг графикаас уншина.", "«Өндрийн ангилал»-д 3–4 аргаар ангилж GVF-ийг харьцуулна; гадарга дээр дарж цэгийн утгыг уншина.",
        "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "kind", n: "Рельеф", opts: KOPT, v: "mount" },
      { k: "view", n: "Шинжилгээ", opts: VK.map((k) => [k, VN[k]]), v: "hs" },
      { k: "az", n: "Нарны азимут", u: "°", min: 0, max: 355, step: 5, v: 315 },
      { k: "alt", n: "Нарны өндөр", u: "°", min: 5, max: 85, step: 5, v: 35 },
      { k: "zf", n: "Z-коэффициент", u: "×", min: 1, max: 5, step: 0.5, v: 1 },
      { k: "shad", n: "Унах сүүдэр (хаалт) тооцох", bool: true, v: false },
      { k: "ct", n: "Муруйлтын төрөл", opts: [["prof", "Профилийн (налуугийн дагуу)"], ["plan", "Төлөвлөгөөний (хэвтээ)"], ["total", "Нийт"]], v: "prof" },
      { k: "rm", n: "Барзгарын хэмжүүр", opts: [["tri", "TRI — хөршийн өндрийн зөрүү"], ["sd", "Өндрийн стандарт хазайлт"], ["rel", "Өндрийн зөрүү (max − min)"], ["vrm", "VRM — векторын барзгар"]], v: "tri" },
      { k: "win", n: "Цонхны хэмжээ", opts: [[3, "3 × 3"], [5, "5 × 5"], [9, "9 × 9"], [15, "15 × 15"]], v: 5 },
      { k: "cm", n: "Ангиллын арга", opts: CMK.map((k) => [k, CMN[k][0].toUpperCase() + CMN[k].slice(1)]), v: "jenks" },
      { k: "nk", n: "Ангийн тоо", min: 3, max: 9, step: 1, v: 5 },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 44 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 48 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 6, step: 0.5, v: 1.5 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нарны өндөр, °", y: "Сүүдэртэй талбай, %", type: "line", series: [{ n: "Өөрийн сүүдэр", c: "#475569" }, { n: "+ унах сүүдэр", c: "#1d4ed8" }] },
    cols: ["Рельеф", "Шинжилгээ", "Тохиргоо", "Дундаж", "sd", "Үзүүлэлт", "Цэгийн утга"],
    view: K.view({ w: 15, h: 9, target: [0, SM ? 2.3 : 1.1, 0.3], dir: [0, 1.1, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.probes = 0; keys = {}; X.clearRows(); X.result(null); vis(); build(); },
    onParam(k) {
      if (k === "kind" || k === "hx") { build(); if (k === "kind") X.step(3); }
      else if (k === "view") { vis(); analyze(); X.step(P.view === "curv" ? 2 : P.view === "rough" ? 3 : P.view === "elev" ? 4 : 0); }
      else if (k === "px" || k === "py") { st.probes++; probe(); X.step(4); }
      else { if (k === "rm") vis(); analyze(); X.step(k === "alt" ? 0 : k === "az" || k === "shad" ? 1 : k === "ct" ? 2 : k === "rm" || k === "win" ? 3 : k === "cm" || k === "nk" ? 4 : 0); }
    },
    onAction(k) { if (k === "rec") record(); else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); } else if (k === "chk") score(); },
    read: () => [["Нар: азимут / өндөр", `${nf(+P.az, 0)}° / ${nf(+P.alt, 0)}°`], ["Дундаж гэрэлтэлт (0–255)", nf(sm.hs, 0)], ["Сүүдэртэй талбай", nf(sm.shadow, 1), "%"],
      ["Гүдгэр / хотгор талбай", `${nf(sm.cvx, 0)} / ${nf(sm.ccv, 0)}`, "%"], [`Дундаж барзгар (${RMN[P.rm]})`, nf(sm.rg?.mean, P.rm === "vrm" ? 4 : 2), RMU[P.rm]], ["Ангиллын GVF", nf(sm.gvf, 3)],
      ["Цэгийн өндөр", nf(pv.z, 0), "м"], [`Цэгийн муруйлт (${CTN[P.ct]})`, nf(pv.c, 2), "1/100 м"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, probes: st.probes, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.probes = Math.round(num(s.probes, 0, 1e6, st.probes));
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [oneOf(r[0], KN, "hill"), oneOf(r[1], VK, "hs"), num(r[2], 0, 360, 0),
        num(r[3], 0, 90, 0), r[4] ? 1 : 0, num(r[5], -1e6, 1e6, 0), num(r[6], -1e6, 1e6, 0)]);
      vis(); if (sd !== st.seed) { st.seed = sd; build(); } else probe();
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= aspect — экспозицийн шинжилгээ (8 чиглэл, нарны цацраг, хойд/өмнөд хажуу) ======================= */
M.aspect = (X, K, B, G) => {
  const AC8 = ["#e4473b", "#f59e0b", "#facc15", "#65c466", "#2dd4bf", "#3b82f6", "#6366f1", "#d946ef"], FLC = "#9ca3af", A8S = ["Х", "ЗХ", "З", "ЗӨ", "Ө", "БӨ", "Б", "БХ"];
  const A4N = ["хойд", "зүүн", "өмнөд", "баруун"], A4S = ["Х", "З", "Ө", "Б"], SHW = { asp: "Экспозицийн анги", rad: "Өдрийн нарны цацраг", inc: "Тухайн цагийн цацраг" };
  const AT = [-1.2, 0, 0.1], SZ = 10.5, CEN = [AT[0], 1.2, AT[2]], RC = [6.35, 0, 0.3], LAT0 = 47.9;
  const st = { seed: seed0(), log: [], pcls: [] };
  const P = X.p, SM = K.small, ov = ovl(X, K), rig = sunRig(X, K, G), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  let T = null, tKey = "", g = null, S = null, A = null, CLS = null, RAD = null, INC = null, mk = null, keys = {}, pv = {}, trees = null, grass = null;
  const sm = { freq: [], rcl: [], curves: [[], [], []] };
  northArrow(K, G, AT[0] - SZ / 2 - 0.55, -1.4);
  // 3D экспозицийн сарнай: салбарын радиус — давтамж, өндөр — дундаж өдрийн цацраг (cos/sin-ийг CylinderGeometry: x = r·sin θ, z = r·cos θ, θ = 180° − азимут)
  X.add(X.cyl(1.95, 2.0, 0.1, "#334155", { r: 0.7 }), RC[0], 0, RC[2]);
  const wedge = (n, q) => { const wd = 360 / n, geo = K.geo(`gter-w${n}-${q}`, () => new T3.CylinderGeometry(1, 1, 1, n === 8 ? 8 : 14, 1, false, (180 - q * wd - wd / 2) * D2R, wd * D2R).translate(0, 0.5, 0));
    const m = new T3.Mesh(geo, X.mat(n === 8 ? AC8[q] : AC8[q * 2], { r: 0.55 })); m.position.set(RC[0], 0.1, RC[2]); K.root.add(m); return m; };
  const W8 = Array.from({ length: 8 }, (_, q) => wedge(8, q)), W4 = Array.from({ length: 4 }, (_, q) => wedge(4, q));
  W8.concat(W4).forEach((m) => X.tag(m, "Экспозицийн сарнай: радиус — талбайн хувь, өндөр — өдрийн цацраг"));
  const rN = K.text("Х", { h: 0.34, color: "#0f172a", bg: "#ffffff" }); rN.position.set(RC[0], 0.32, RC[2] - 2.2); K.root.add(rN);
  const nC = () => +P.ncls;
  const clsOf = (a, s) => (a < 0 || s < +P.flat ? nC() : Math.round(a / (360 / nC())) % nC());
  const colOf = (c) => (c >= nC() ? FLC : nC() === 8 ? AC8[c] : AC8[c * 2]);
  const ijOf = () => [Math.round(clamp(+P.px, 0, 100) / 100 * (g.w - 1)), Math.round(clamp(+P.py, 0, 100) / 100 * (g.h - 1))];
  const isN = (a) => a >= 0 && (a >= 315 || a < 45), isS = (a) => a >= 135 && a < 225;
  function classify8() {
    const N = g.w * g.h, n = nC(); CLS = new Uint8Array(N); const cnt = new Array(n + 1).fill(0);
    for (let k = 0; k < N; k++) { const c = clsOf(A.a[k], S.a[k]); CLS[k] = c; cnt[c]++; } sm.freq = cnt.map((v) => v / N * 100);
    let b = 0; for (let c = 1; c < n; c++) if (cnt[c] > cnt[b]) b = c; sm.dom = b;
  }
  // цэлмэг өдрийн цацраг: шууд I = 1361·0.7^(m^0.678) (Мейнел), m — агаарын масс (Кастен–Янг), сарнисан ≈ 0.12·I·sin h·(1 + cos β)/2; рельефийн унах сүүдэртэй; Δt = 0.5 ц
  function radiation() {
    const lat = +P.lat, doy = +P.doy, N = g.w * g.h, R = new Float32Array(N), sh = new Uint8Array(N), sb = new Float32Array(N), cb = new Float32Array(N), sa0 = new Float32Array(N), ca0 = new Float32Array(N);
    for (let k = 0; k < N; k++) { const b = S.a[k] * D2R, a = A.a[k] < 0 ? 0 : A.a[k] * D2R; sb[k] = A.a[k] < 0 ? 0 : Math.sin(b); cb[k] = Math.cos(b); sa0[k] = Math.sin(a); ca0[k] = Math.cos(a); }
    const cv = [[], [], []], rc = new Float64Array(nC() + 1), rn = new Float64Array(nC() + 1); let hz = 0, sN = 0, nN = 0, sS = 0, nS = 0;
    for (let hr = 0.25; hr < 24; hr += 0.5) {
      const s = sun(lat, doy, hr); if (!(s.alt > 0.3)) { cv[0].push([hr, 0]); cv[1].push([hr, 0]); cv[2].push([hr, 0]); continue; }
      const am = 1 / (Math.sin(s.alt * D2R) + 0.50572 * Math.pow(s.alt + 6.07995, -1.6364)), Ib = 1361 * Math.pow(0.7, Math.pow(am, 0.678)), sa = Math.sin(s.alt * D2R), ca = Math.cos(s.alt * D2R);
      const Dh = 0.12 * Ib * sa, cz = Math.cos(s.az * D2R), sz = Math.sin(s.az * D2R); castShadow(g, s.az, s.alt, sh); let a1 = 0, n1 = 0, a2 = 0, n2 = 0;
      for (let k = 0; k < N; k++) { const ci = sa * cb[k] + ca * sb[k] * (cz * ca0[k] + sz * sa0[k]), I = (sh[k] || ci <= 0 ? 0 : Ib * ci) + Dh * (1 + cb[k]) / 2; R[k] += I * 0.5;
        const a = A.a[k]; if (S.a[k] >= +P.flat) { if (isN(a)) { a1 += I; n1++; } else if (isS(a)) { a2 += I; n2++; } } }
      cv[0].push([hr, +(n1 ? a1 / n1 : 0).toFixed(1)]); cv[1].push([hr, +(n2 ? a2 / n2 : 0).toFixed(1)]); cv[2].push([hr, +(Ib * sa + Dh).toFixed(1)]); hz += (Ib * sa + Dh) * 0.5;
    }
    for (let k = 0; k < N; k++) { R[k] *= 0.0036; const a = A.a[k]; rc[CLS[k]] += R[k]; rn[CLS[k]]++; if (S.a[k] >= +P.flat) { if (isN(a)) { sN += R[k]; nN++; } else if (isS(a)) { sS += R[k]; nS++; } } }
    RAD = mkGrid(g, R); sm.curves = cv; sm.rH = hz * 0.0036; sm.rN = nN ? sN / nN : NaN; sm.rS = nS ? sS / nS : NaN; sm.ratio = sm.rN > 0 ? sm.rS / sm.rN : NaN; sm.rcl = Array.from(rc, (v, c) => (rn[c] ? v / rn[c] : 0));
    sm.rmax = Math.max(1, pctl(R, 0.995)); sm.rmin = pctl(R, 0.005);
  }
  function incidence() {
    const s = sun(+P.lat, +P.doy, +P.hour), N = g.w * g.h, I = new Float32Array(N); sm.sun = s;
    if (s.alt > 0.3) { const am = 1 / (Math.sin(s.alt * D2R) + 0.50572 * Math.pow(s.alt + 6.07995, -1.6364)), Ib = 1361 * Math.pow(0.7, Math.pow(am, 0.678)), sa = Math.sin(s.alt * D2R), ca = Math.cos(s.alt * D2R);
      const sh = castShadow(g, s.az, s.alt); for (let k = 0; k < N; k++) { const b = S.a[k] * D2R, ci = A.a[k] < 0 ? sa * Math.cos(b) : sa * Math.cos(b) + ca * Math.sin(b) * Math.cos((s.az - A.a[k]) * D2R);
        I[k] = (sh[k] || ci <= 0 ? 0 : Ib * ci) + 0.12 * Ib * sa * (1 + Math.cos(b)) / 2; } sm.ib = Ib; } else sm.ib = 0;
    INC = mkGrid(g, I);
  }
  function analyze() {
    const base = st.seed + "|" + P.kind, kc = base + "|" + P.ncls + "|" + P.flat;
    if (keys.c !== kc) { keys.c = kc; classify8(); keys.r = ""; }
    const kr = kc + "|" + P.lat + "|" + P.doy; if (keys.r !== kr) { keys.r = kr; radiation(); keys.i = ""; }
    const ki = kr + "|" + P.hour; if (keys.i !== ki) { keys.i = ki; incidence(); }
    paint(); rose(); sky(); chart(); probe();
  }
  function paint() {
    const v = P.show;
    if (v === "asp") { const n = nC(), C = Array.from({ length: n + 1 }, (_, c) => h2r(colOf(c))); T.recolor({ g, fn: (z, i, j) => C[CLS[j * g.w + i]] }); }
    else if (v === "rad") T.recolor({ g: RAD, cmap: "temp", min: sm.rmin, max: sm.rmax });
    else T.recolor({ g: INC, cmap: "heat", min: 0, max: 1100 });
    legend();
  }
  function legend() {
    const c = ov.ctx, W = ov.W, H = ov.H, v = P.show, LB = { s: 11, color: "#e2e8f0" }; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (v === "asp") { const n = nC(); ov.title(SM ? `Экспозиц (${n} чиглэл)` : `Экспозиц: ${n} чиглэл + хавтгай (налуу < ${P.flat}°)`);
      swatches(c, W, H, (n === 8 ? A8S : A4S).map((t, q) => [t, colOf(q)]).concat([[n === 8 && !SM ? "Тэгш" : "Хавтгай", FLC]]), SM && n === 8 ? 2 : 1); }
    else if (v === "rad") { ov.title(SM ? `Цацраг, МДж/м² (${DOYS[P.doy]})` : `Өдрийн цацраг, МДж/м²·хоног — ${DOYS[P.doy]}, өргөрөг ${P.lat}°`); legendBar(c, "temp", sm.rmin, sm.rmax, 10, 8, W - 20, 14, "", LB); }
    else { ov.title(SM ? `Цацраг ${nf(+P.hour, 1)} цаг, Вт/м²` : `Тухайн агшны цацраг, Вт/м² — ${nf(+P.hour, 1)} цаг (нарны), ${DOYS[P.doy]}`); legendBar(c, "heat", 0, 1100, 10, 8, W - 20, 14, "", LB); }
  }
  function rose() {
    const n = nC(), WS = n === 8 ? W8 : W4, mf = Math.max(1, ...sm.freq.slice(0, n)), mr = Math.max(1, ...sm.rcl.slice(0, n));
    W8.forEach((m) => (m.visible = n === 8)); W4.forEach((m) => (m.visible = n === 4));
    WS.forEach((m, q) => { const r = 0.25 + 1.6 * Math.sqrt(sm.freq[q] / mf), h = P.show === "asp" ? 0.18 : 0.08 + 1.3 * sm.rcl[q] / mr; m.scale.set(r, h, r); });
  }
  function sky() {
    const s = sm.sun, pts = []; for (let hr = 0; hr <= 24; hr += 0.5) { const q = sun(+P.lat, +P.doy, hr); if (q.alt > 0) { const d = sunDir(q.az, q.alt); pts.push([CEN[0] + d[0] * 5.2, CEN[1] + d[1] * 5.2,
      CEN[2] + d[2] * 5.2]); } }
    if (pts.length < 2) { rig.show(false); return; } rig.show(true); rig.set(s.az, s.alt, CEN, 5.2, pts.slice(0, 49));
  }
  function chart() {
    lineChart(X, { x: "Цаг (нарны)", y: "Цацраг, Вт/м²", lines: [{ x: +P.hour, n: "одоо", c: "#f59e0b" }], xr: [3, 21] }, [["Хойд хажуу (315–45°)", "#2563eb"], ["Өмнөд хажуу (135–225°)", "#dc2626"], ["Хэвтээ гадарга",
      "#16a34a"]]);
    const cut = (p) => p.filter(([h]) => h >= 3 && h <= 21); sm.curves.forEach((cv, q) => X.plotSet(q, cut(cv)));
  }
  function probe() {
    if (!T) return; const [i, j] = ijOf(), k = j * g.w + i; pv = { a: A.a[k], s: S.a[k], r: RAD.a[k], inc: INC.a[k], c: CLS[k] };
    T.place(mk, i, j); const top = T.c2w(i, j, 0.62); lbl.pos = [top.x, top.y, top.z];
    lbl.set(`${pv.c >= nC() ? "хавтгай" : dirOf(pv.a)} · ${nf(pv.s, 0)}° · ${P.show === "inc" ? nf(pv.inc, 0) + " Вт/м²" : nf(pv.r, 1) + " МДж/м²"}`);
  }
  // ургамал: хойд хажууд шинэс ой, өмнөд хажууд хээрийн өвс (ойт хээрийн бүсийн хэв маяг — сургалтын загвар)
  function plants() {
    const NT = G.low ? 220 : 420, NG = G.low ? 120 : 260; if (!trees) { trees = G.trees(NT, { kind: "larch", scale: 0.15 }); grass = G.trees(NG, { kind: "grass", scale: 0.2, shadow: false }); }
    for (let q = 0; q < NT; q++) trees.hide(q); for (let q = 0; q < NG; q++) grass.hide(q); if (!P.veg) return;
    const R = rng(st.seed ^ 0x51a7), z = gstats(g); let t = 0, u = 0;
    for (let it = 0; it < 20000 && (t < NT || u < NG); it++) { const i = 2 + Math.floor(R() * (g.w - 4)), j = 2 + Math.floor(R() * (g.h - 4)), k = j * g.w + i, a = A.a[k], s = S.a[k],
      zr = (g.a[k] - z.min) / ((z.max - z.min) || 1);
      if (t < NT && s > 5 && s < 40 && a >= 0 && (a >= 300 || a < 60) && zr > 0.08 && zr < 0.92) { const p = T.c2w(i, j, 0); trees.set(t++, p.x, p.y, p.z, 0.75 + 0.5 * R(), (R() - 0.5) * 0.4); }
      else if (u < NG && s > 3 && a >= 140 && a < 220) { const p = T.c2w(i, j, 0); grass.set(u++, p.x, p.y, p.z, 0.8 + 0.4 * R(), 0.5); } }
  }
  function build() {
    g = dem(st.seed, P.kind); const key = String(P.hx);
    if (!T || key !== tKey) { T?.dispose(); tKey = key;
      T = G.terrain(g, { size: SZ, hx: +P.hx, at: AT, color: "elev", tag: "Газрын гадарга — дарж экспозиц, цацрагийг уншина", pick: (i, j) => { X.setParam("px", Math.round(i / (g.w - 1) * 100)); X.setParam("py",
        Math.round(j / (g.h - 1) * 100)); onProbe(); } });
      mk = T.mark(0, 0, "#0f172a", 1); }
    else T.set(g, { rebase: true });
    S = slope(g); A = aspect(g); keys = {}; analyze(); plants();
  }
  function onProbe() { probe(); if (!st.pcls.includes(pv.c) && pv.c < nC()) { st.pcls.push(pv.c); if (st.pcls.length > 9) st.pcls.shift(); } if (st.pcls.length >= 3) X.step(0); }
  function score() {
    const L = st.log, dates = {}, lats = new Set(), nc = new Set(), kinds = new Set();
    for (const r of L) { dates[r[2]] = r; lats.add(r[1]); nc.add(r[3]); kinds.add(r[0]); }
    const ds = Object.keys(dates).map(Number).sort((a, b) => a - b), latA = [...lats].sort((a, b) => a - b);
    const c1 = st.pcls.length >= 3, c2 = ds.length >= 2, c3 = latA.length >= 2 && latA[latA.length - 1] - latA[0] >= 15, c4 = nc.size >= 2, c5 = kinds.size >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    const rt = (r) => (r[4] > 0 ? r[5] / r[4] : NaN),
      t2 = c2 ? " — " + ds.map((d) => `${DOYS[d]}: өмнөд/хойд = ${nf(rt(dates[d]), 2)}`).join(", ") + " (өвөл нар намхан тул өмнөд хажуу хамаагүй давуу; зун ялгаа багасна)" : "";
    const byL = {}; for (const r of L) byL[r[1]] = r; const t3 = c3 ? " — " + latA.map((l) => `${l}°: хэвтээ ${nf(byL[l][6], 1)} МДж/м²`).join(", ") : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Гадарга дээр ${st.pcls.length} өөр чиглэлийн цэгийн экспозицийг уншсан (≥ 3, 20)<br>${ok(c2)} ${ds.length} өөр огноогоор бүртгэсэн (≥ 2, 25)${t2}<br>` +
      `${ok(c3)} Өргөрөгийг ≥ 15°-аар өөрчилж бүртгэсэн (20)${t3}<br>${ok(c4)} 8 ба 4 чиглэлийн ангиллыг хоёуланг нь бүртгэсэн (15)<br>${ok(c5)} ${kinds.size} төрлийн рельефт хэмжсэн (≥ 2, 20)<br>` +
      `Лавлах: агаар мандлын дээд хилд ${DOYS[P.doy]}, ${P.lat}°-т ${nf(GK.insol(+P.lat, +P.doy), 1)} МДж/м²·хоног; газрын гадаргад цэлмэг үед ойролцоогоор 55–75 % нь хүрнэ (одоо хэвтээ ${nf(sm.rH, 1)}).`);
    X.step(5);
  }
  return {
    title: "Экспозицийн шинжилгээ: 8 чиглэл, нарны цацраг, хойд ба өмнөд хажуу",
    goal: "DEM-ээс налуугийн <b>чиглэл (экспозиц)</b>-ийг тооцож 8 (4) чиглэлд ангилах, 3D сарнайгаар чиглэлийн давтамжийг харах; огноо, өргөрөг, цагаар <b>нарны цацрагийн хүрэлт</b>-ийг " +
      "(тусгалын өнцөг, рельефийн сүүдэр) тооцож, <b>хойд ба өмнөд хажуугийн</b> ялгааг хэмжих, ургамлын тархалттай холбох.",
    kit: ["DEM 257 × 145 нүд (15 м)", "Экспозицийн 8/4 ангилал, 3D сарнай", "Нарны зам (огноо, өргөрөг) — 3D", "Цэлмэг өдрийн цацрагийн загвар (рельефийн сүүдэртэй)", "Цэгийн хэмжигч (дарж сонгоно)"],
    theory: "<b>Экспозиц</b> A = atan2(−∂z/∂x, ∂z/∂y): 0° — хойд, 90° — зүүн (цагийн зүүгээр); налуу нь босгоос бага бол «хавтгай». 8 анги: Х 337.5–22.5°, ЗХ 22.5–67.5° … (45°-ын салбар).<br>" +
      "<b>Тусгалын өнцөг:</b> cos i = sin h·cos β + cos h·sin β·cos(A<sub>нар</sub> − A); налуу гадаргад хүрэх шууд цацраг = I<sub>n</sub>·cos i.<br>" +
      "<b>Цэлмэг агаар:</b> I<sub>n</sub> = 1361·0.7<sup>m<sup>0.678</sup></sup> Вт/м² (Мейнел), m — агаарын масс; " +
      "сарнисан цацраг ≈ 0.12·I<sub>n</sub>·sin h (сургалтын утга). Өдрийн нийлбэрийг 0.5 цагийн алхмаар, рельефийн унах сүүдэртэй тооцно.<br>" +
      "<b>Хойд/өмнөд хажуу:</b> хойд хагас бөмбөрцөгт өмнөд хажуу илүү дулаан, хуурай; Монголын ойт хээрт хойд хажууд шинэс ой, өмнөд хажууд хээр давамгайлдаг.",
    safety: "Компьютерийн ажил. Цацрагийн загвар нь үүлгүй, агаарын тунгалаг тогтмол гэж үзсэн ойролцоо тооцоо — бодит хэмжилт (пиранометр)-тэй харьцуулахгүйгээр барилга, нарны цахилгаан станцын " +
      "шийдэлд бүү ашигла. Гадарга, ургамлын байрлал — сургалтын загвар.",
    steps: ["Экспозицийн ангилал ба 3D сарнайг харж, гадарга дээр дарж 3 өөр чиглэлийн цэгийг уншина.", "«Өдрийн нарны цацраг» дээр огноог өвлийн ↔ зуны туйл болгон сольж, «Хэмжилт бүртгэх».",
      "Өргөрөгийг (жишээ нь 20° ↔ 48° ↔ 65°) өөрчилж бүртгэнэ.", "Цагийг гулсуулж агшны цацраг, нарны замыг ажиглана; 8 ба 4 чиглэлийн ангиллыг харьцуулж бүртгэнэ.", "Өөр рельефт давтана.",
        "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "kind", n: "Рельеф", opts: KOPT, v: "mount" },
      { k: "show", n: "Зураглал", opts: Object.entries(SHW), v: "asp" },
      { k: "ncls", n: "Ангиллын тоо", opts: [[8, "8 чиглэл"], [4, "4 чиглэл"]], v: 8 },
      { k: "flat", n: "Хавтгайн босго (налуу <)", u: "°", min: 0, max: 5, step: 0.5, v: 2 },
      { k: "lat", n: "Өргөрөг (хойд)", u: "°", min: 0, max: 70, step: 1, v: LAT0 | 0 },
      { k: "doy", n: "Огноо", opts: DOY, v: 355 },
      { k: "hour", n: "Цаг (нарны)", u: "ц", min: 4, max: 20, step: 0.5, v: 11 },
      { k: "veg", n: "Ургамал (хойд хажууд ой)", bool: true, v: true },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 40 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 6, step: 0.5, v: 1.5 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Цаг (нарны)", y: "Цацраг, Вт/м²", type: "line", series: [{ n: "Хойд хажуу", c: "#2563eb" }, { n: "Өмнөд хажуу", c: "#dc2626" }, { n: "Хэвтээ гадарга", c: "#16a34a" }] },
    cols: ["Рельеф", "Өргөрөг", "Огноо", "Ангилал", "Давамгай", "Хойд, МДж/м²", "Өмнөд, МДж/м²", "Ө / Х"],
    view: K.view({ w: 16, h: 9, target: [0.4, SM ? 2.2 : 1.1, 0.3], dir: [0, 1.05, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.pcls = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind" || k === "hx") { build(); if (k === "kind") X.step(4); }
      else if (k === "px" || k === "py") onProbe();
      else if (k === "veg") plants();
      else { analyze(); X.step(k === "doy" ? 1 : k === "lat" ? 2 : k === "hour" || k === "ncls" ? 3 : 0); }
    },
    onAction(k) {
      if (k === "rec") { const n = nC(), dom = (n === 8 ? DIRN[sm.dom] : A4N[sm.dom]) + ` (${nf(sm.freq[sm.dom], 0)} %)`;
        X.row([KS(P.kind), `${P.lat}°`, DOYS[P.doy], `${n} чиглэл`, dom, nf(sm.rN, 1), nf(sm.rS, 1), nf(sm.ratio, 2)]);
        st.log.push([P.kind, +P.lat, +P.doy, n, +(sm.rN || 0).toFixed(3), +(sm.rS || 0).toFixed(3), +sm.rH.toFixed(3)]); if (st.log.length > 60) st.log.shift();
        X.note(`Бүртгэв: ${DOYS[P.doy]}, ${P.lat}° — өмнөд/хойд = ${nf(sm.ratio, 2)}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Цэгийн экспозиц", pv.c >= nC() ? "хавтгай" : `${dirOf(pv.a)} (${nf(pv.a, 0)}°)`], ["Цэгийн налуу", nf(pv.s, 1), "°"], ["Цэгийн өдрийн цацраг", nf(pv.r, 1), "МДж/м²"],
      ["Хойд хажуу (дундаж)", nf(sm.rN, 1), "МДж/м²"], ["Өмнөд хажуу (дундаж)", nf(sm.rS, 1), "МДж/м²"], ["Өмнөд / хойд", nf(sm.ratio, 2)], ["Хэвтээ гадарга", nf(sm.rH, 1), "МДж/м²"],
      ["Нар (одоо)", sm.sun?.alt > 0 ? `өндөр ${nf(sm.sun.alt, 1)}°, азимут ${nf(sm.sun.az, 0)}°` : "тэнгэрийн хаяанаас доош"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, pcls: st.pcls }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.pcls = (Array.isArray(s.pcls) ? s.pcls.slice(-9) : []).map((v) => Math.round(num(v, 0, 8, 0)));
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [oneOf(r[0], KN, "hill"), num(r[1], 0, 90, 48), oneOf(r[2], [80, 172, 266, 355], 80),
        oneOf(r[3], [4, 8], 8), num(r[4], 0, 100, 0), num(r[5], 0, 100, 0), num(r[6], 0, 100, 0)]);
      if (sd !== st.seed) { st.seed = sd; build(); } else probe();
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= shed — сав газрын шинжилгээ (Fill → D8 → хуримтлал → сүлжээ → цутгалын цэг) ======================= */
M.shed = (X, K, B, G) => {
  const SN = { dem: "1. DEM ба хотгор", fill: "2. Хотгор дүүргэх", dir: "3. Урсгалын чиглэл (D8)", acc: "4. Урсгалын хуримтлал", net: "5. Голын сүлжээ", shed: "6. Сав газар" }, SK = Object.keys(SN);
  const DC8 = [1, 2, 4, 8, 16, 32, 64, 128], DN8 = ["З", "ЗӨ", "Ө", "БӨ", "Б", "БХ", "Х", "ЗХ"], DCOL = ["#e41a1c", "#ff7f00", "#ffd92f", "#4daf4a", "#17becf", "#377eb8", "#984ea3", "#f781bf"], DR = DCOL.map(h2r);
  const OCOL = ["#7dd3fc", "#38bdf8", "#0284c7", "#1d4ed8", "#1e3a8a", "#172554"], AT = [0, 0, 0.1], THR = [50, 100, 200, 400, 800, 1600];
  const st = { seed: seed0(), log: [] };
  const P = X.p, SM = K.small, ov = ovl(X, K), lO = X.label("Цутгалын цэг", [0, 0, 0], { cls: "hot" }), NA = G.low ? 360 : 640, NP = G.low ? 320 : 800;
  let T = null, tKey = "", raw = null, F = null, dir = null, dirR = null, A = null, MS = null, ORD = null, BAS = null, DEP = null, segO = [], sinkS = null, edge = null, river = null, mP = null, mS = null;
  let keys = {}, bcells = [], parts = null, drops = [], arrows = null;
  const sm = { prof: [[], []] }, Rr = rng(0x5ead);
  northArrow(K, G, -6.85, -1.4);
  const cellA = () => raw.cell * raw.cell;
  // DEM + хуурамч хотгор (DEM-ийн алдаа): seed-ээр 2–8 м гүн, 1–2 нүдний радиустай
  function rawDem() {
    const o = gclone(dem(st.seed, P.kind)), R = rng((st.seed ^ 0x9e37) >>> 0);
    for (let q = 0; q < +P.pits; q++) { const ci = 3 + Math.floor(R() * (o.w - 6)), cj = 3 + Math.floor(R() * (o.h - 6)), dp = 2 + 6 * R(), r = R() < 0.5 ? 1 : 2;
      for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const f = 1 - Math.hypot(a, b) / (r + 1); if (f > 0) o.a[(cj + b) * o.w + ci + a] -= dp * f; } }
    return o;
  }
  const inner = (d) => { let n = 0; for (let j = 1; j < raw.h - 1; j++) for (let i = 1; i < raw.w - 1; i++) if (d[j * raw.w + i] < 0) n++; return n; };
  function hydro() {
    raw = rawDem(); dirR = d8(raw); sm.s0 = inner(dirR);
    F = P.fill ? fill(raw) : raw; dir = P.fill ? d8(F) : dirR; sm.s1 = inner(dir); A = acc(F, dir);
    DEP = grid(raw.w, raw.h, 0, raw.cell); let n = 0, v = 0; for (let k = 0; k < DEP.a.length; k++) { const d = F.a[k] - raw.a[k]; DEP.a[k] = d; if (d > 0.01) { n++; v += d; } }
    sm.fn = n; sm.fv = v * cellA(); sm.dmax = gstats(DEP).max; sm.amax = gstats(A).max;
    const w = raw.w, sl = []; for (let j = 1; j < raw.h - 1; j++) for (let i = 1; i < w - 1; i++) if (dirR[j * w + i] < 0) sl.push([[i - 1.4, j - 1.4], [i + 1.4, j + 1.4]], [[i - 1.4, j + 1.4], [i + 1.4, j - 1.4]]);
    if (sinkS) sinkS.set(sl); else sinkS = T.segs(sl, "#dc2626", { op: 0.95, lift: 0.03 });
  }
  function network() {
    const thr = +P.thr, w = raw.w; MS = streams(A, thr); ORD = strahler(dir, MS, F); let L = 0, mo = 0; const lines = OCOL.map(() => []);
    for (let k = 0; k < MS.length; k++) { if (!MS[k]) continue; const o = ORD[k]; if (o > mo) mo = o; const d = dir[k]; if (d < 0) continue; L += (D8[d][0] && D8[d][1] ? Math.SQRT2 : 1) * raw.cell;
      const i = k % w, j = (k / w) | 0; lines[clamp(o - 1, 0, 5)].push([[i, j], [i + D8[d][0], j + D8[d][1]]]); }
    sm.L = L / 1000; sm.mo = mo; sm.dd = sm.L / (raw.w * raw.h * cellA() / 1e6);
    lines.forEach((ls, q) => { if (segO[q]) segO[q].set(ls); else segO[q] = T.segs(ls, OCOL[q], { op: 1, lift: 0.025 }); });
  }
  function shed() {
    const w = raw.w, h = raw.h, pi = Math.round(clamp(+P.px, 0, 100) / 100 * (w - 1)), pj = Math.round(clamp(+P.py, 0, 100) / 100 * (h - 1)), [si, sj] = +P.snap > 0 ? snapPour(A, pi, pj, +P.snap) : [pi, pj];
    BAS = basin(dir, F, si, sj); bcells = []; let L = 0; for (let k = 0; k < BAS.length; k++) if (BAS[k]) { bcells.push(k); if (MS[k] && dir[k] >= 0) L += (D8[dir[k]][0] && D8[dir[k]][1] ? Math.SQRT2 : 1) * raw.cell; }
    sm.area = bcells.length * cellA() / 1e6; sm.bL = L / 1000; sm.bdd = sm.area > 0 ? sm.bL / sm.area : NaN; sm.shift = Math.hypot(si - pi, sj - pj) * raw.cell; sm.pour = [pi, pj, si, sj]; sm.accP = A.a[sj * w + si];
    // гол суваг: цутгалаас дээш хамгийн их хуримтлалтай орох нүдийг дагана
    const path = [[si, sj]]; let ci = si, cj = sj; for (let s = 0; s < w * h; s++) { let best = -1, bv = 0;
      for (let q = 0; q < 8; q++) { const ii = ci + D8[q][0], jj = cj + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const n = jj * w + ii; if (dir[n] === ((q + 4) & 7) && A.a[n] > bv) { bv = A.a[n];
        best = n; } }
      if (best < 0) break; ci = best % w; cj = (best / w) | 0; path.push([ci, cj]); }
    path.reverse(); let d = 0; const p0 = [], p1 = [];
    for (let s = 0; s < path.length; s++) { if (s) d += Math.hypot(path[s][0] - path[s - 1][0], path[s][1] - path[s - 1][1]) * raw.cell; const k = path[s][1] * w + path[s][0]; p0.push([+(d / 1000).toFixed(4),
      +raw.a[k].toFixed(2)]); p1.push([+(d / 1000).toFixed(4), +F.a[k].toFixed(2)]); }
    const stp = Math.max(1, Math.ceil(p0.length / 300)); sm.prof = [p0.filter((_, q) => q % stp === 0 || q === p0.length - 1), p1.filter((_, q) => q % stp === 0 || q === p1.length - 1)];
    sm.mainL = d / 1000; sm.relief = path.length ? F.a[path[0][1] * w + path[0][0]] - F.a[sj * w + si] : 0;
    const pts = path.filter((_, q) => q % Math.max(1, Math.ceil(path.length / 300)) === 0 || q === path.length - 1);
    if (river) river.set(pts.length > 1 ? pts : [[si, sj], [si, sj]]); else river = T.line(pts.length > 1 ? pts : [[si, sj], [si, sj]], "#1d4ed8", { max: 301, r: 0.022, lift: 0.03 });
    const mg = grid(w, h, 0, raw.cell); for (const k of bcells) mg.a[k] = 1; const ol = []; for (const c of contours(mg, [0.5])) for (const ln of c.lines) ol.push(ln);
    if (edge) edge.set(ol); else edge = T.segs(ol, "#fde047", { op: 1, lift: 0.04 });
    T.place(mP, pi, pj); T.place(mS, si, sj); mP.visible = sm.shift > 0; const top = T.c2w(si, sj, 0.75); lO.pos = [top.x, top.y, top.z];
  }
  const hy = () => { const s = gstats(raw); return hyp(s.min, s.max - s.min); };
  function paint() {
    const v = P.stage, w = raw.w, H0 = hy(); let fn;
    if (v === "dem") fn = (z, i, j) => (dirR[j * w + i] < 0 && i > 0 && j > 0 && i < w - 1 && j < raw.h - 1 ? [220, 38, 38] : H0(z));
    else if (v === "fill") { const dm = Math.max(0.5, sm.dmax); fn = (z, i, j) => { const d = DEP.a[j * w + i]; return d > 0.01 ? cmap("bathy", 1 - clamp(d / dm, 0, 1) * 0.9) : mix(H0(z), [235, 235, 235], 0.45); }; }
    else if (v === "dir") fn = (z, i, j) => { const d = dir[j * w + i]; return d < 0 ? [30, 30, 30] : mix(DR[d], H0(z), 0.15); };
    else if (v === "acc") { const lm = Math.log10(Math.max(10, sm.amax)); fn = (z, i, j) => cmap("viridis", Math.log10(Math.max(1, A.a[j * w + i])) / lm); }
    else if (v === "net") fn = (z, i, j) => { const k = j * w + i; return MS[k] ? h2r(OCOL[clamp(ORD[k] - 1, 0, 5)]) : mix(H0(z), [240, 240, 240], 0.35); };
    else fn = (z, i, j) => { const k = j * w + i; return BAS[k] ? (MS[k] ? [29, 78, 216] : mix(H0(z), [253, 230, 138], 0.5)) : mix(H0(z), [120, 120, 130], 0.45); };
    T.recolor(fn); sinkS.mesh.visible = v === "dem"; segO.forEach((s) => (s.mesh.visible = v === "net" || v === "shed"));
    const sv = v === "shed"; edge.mesh.visible = river.mesh.visible = mS.visible = sv; mP.visible = sv && sm.shift > 0; lO.show(sv);
    flow(); legend(); chart();
  }
  // D8 сум (InstancedMesh, 8 нүд тутамд) — өнгө нь D8 код
  function flow() {
    if (!arrows) arrows = K.inst(K.geo("gter-arr", () => new T3.ConeGeometry(0.5, 1.6, 6).rotateX(Math.PI / 2)), NA, { shadow: false });
    arrows.clear(); if (P.stage !== "dir") return; const w = raw.w, st8 = G.low ? 10 : 8; let n = 0;
    for (let j = st8 >> 1; j < raw.h && n < NA; j += st8) for (let i = st8 >> 1; i < w && n < NA; i += st8) { const d = dir[j * w + i]; if (d < 0) continue; const p = T.c2w(i, j, 0.06);
      arrows.set(n, p.x, p.y, p.z, 0.07, 0.07, 0.07, Math.atan2(D8[d][0], D8[d][1])); arrows.color(n, DCOL[d]); n++; }
  }
  function legend() {
    const c = ov.ctx, W = ov.W, H = ov.H, v = P.stage, LB = { s: 11, color: "#e2e8f0" }; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (v === "dem") { ov.title(SM ? `Хотгор: ${sm.s0}` : `${SN.dem}: хуурамч хотгор (улаан) ${sm.s0}`); swatches(c, W, H, [["Хотгор (гарцгүй)", "#dc2626"], ["Өндөршил", "#a8c66c"]]); }
    else if (v === "fill") { ov.title(SM ? "Дүүргэлтийн гүн, м" : `${SN.fill}: гүн, м (${sm.fn} нүд, ${nf(sm.fv / 1000, 1)} мян. м³)`); legendBar(c, (t) => cmap("bathy", 1 - t / Math.max(0.5, sm.dmax) * 0.9), 0,
      Math.max(0.5, sm.dmax), 10, 8, W - 20, 14, "", LB); }
    else if (v === "dir") { ov.title(SM ? "D8 код" : `${SN.dir}: код = 2ⁿ (З 1 … ЗХ 128)`); swatches(c, W, H, DC8.map((d, q) => [SM ? String(d) : `${DN8[q]} ${d}`, DCOL[q]]), SM ? 2 : 1); }
    else if (v === "acc") { ov.title(SM ? "Хуримтлал, log₁₀ нүд" : `${SN.acc}: log₁₀(дээрх нүдний тоо)`); legendBar(c, "viridis", 0, Math.log10(Math.max(10, sm.amax)), 10, 8, W - 20, 14, "", LB); }
    else if (v === "net") { ov.title(SM ? `Сүлжээ ≥ ${P.thr} нүд` : `${SN.net}: босго ${P.thr} нүд, Стралерын эрэмбэ`); swatches(c, W, H, OCOL.slice(0, Math.max(1, Math.min(6, sm.mo))).map((col, q) => [String(q + 1),
      col])); }
    else { ov.title(SM ? `Сав газар ${nf(sm.area, 2)} км²` : `${SN.shed}: ${nf(sm.area, 2)} км², цутгалын цэгийн шилжилт ${nf(sm.shift, 0)} м`); swatches(c, W, H, [["Сав газар", "#fde68a"], ["Гол", "#1d4ed8"],
      ["Ус хагалбар", "#fde047"]]); }
  }
  function chart() {
    lineChart(X, { x: "Гол сувгийн дагуух зай (эхээс), км", y: "Өндөр, м" }, [["Анхны DEM", "#92400e"], [P.fill ? "Дүүргэсэн DEM" : "Дүүргээгүй (анхны)", "#2563eb"]]);
    X.plotSet(0, sm.prof[0]); X.plotSet(1, sm.prof[1]);
  }
  function build() {
    const key = String(P.hx), g0 = dem(st.seed, P.kind);
    if (!T || key !== tKey) { T?.dispose(); tKey = key; segO = []; sinkS = edge = river = null;
      T = G.terrain(g0, { size: 12, hx: +P.hx, at: AT, color: "elev", tag: "Газрын гадарга — «Сав газар» алхамд дарж цутгалын цэг сонгоно", pick: onPick });
      mP = T.mark(0, 0, "#94a3b8", 0.7); mS = T.mark(0, 0, "#f59e0b", 1.15); }
    hydro(); T.set(raw, { rebase: true }); network(); shed(); paint();
  }
  function autoPour() { // хамгийн их хуримтлалтай (захаас ≥ 12 нүд) нүд
    const w = raw.w, h = raw.h; let bk = 0, bv = -1; for (let j = 12; j < h - 12; j++) for (let i = 12; i < w - 12; i++) { const v = A.a[j * w + i]; if (v > bv) { bv = v; bk = j * w + i; } }
    X.setParam("px", Math.round((bk % w) / (w - 1) * 100)); X.setParam("py", Math.round(((bk / w) | 0) / (h - 1) * 100));
  }
  function onPick(i, j) { X.setParam("px", Math.round(i / (raw.w - 1) * 100)); X.setParam("py", Math.round(j / (raw.h - 1) * 100)); if (P.stage !== "shed") X.setParam("stage", "shed"); shed(); paint(); X.step(3); }
  function tickDrops(dt) {
    if (!parts) { parts = G.parts(NP, { size: 0.075, color: "#38bdf8" }); drops = Array.from({ length: NP }, () => [-1, 0]); }
    if (!P.rain || !T || !F) { if (drops.some((d) => d[0] >= 0)) { for (let n = 0; n < NP; n++) { parts.hide(n); drops[n][0] = -1; } parts.flush(); } return; }
    const w = raw.w, h = raw.h, sv = P.stage === "shed" && bcells.length > 3, W = T.W, D = T.D, pos = T.g.position;
    const lx = (i) => pos.x - W / 2 + W * i / (w - 1), lz = (j) => pos.z - D / 2 + D * j / (h - 1);
    for (let n = 0; n < NP; n++) {
      const d = drops[n]; if (d[0] < 0 || dir[d[0]] < 0 || (sv && !BAS[d[0]])) { d[0] = sv ? bcells[Math.floor(Rr() * bcells.length)] : Math.floor(Rr() * w * h); d[1] = Rr(); }
      const k = d[0], q = dir[k]; if (q < 0) { parts.hide(n); continue; } d[1] += dt * 6 / (D8[q][0] && D8[q][1] ? Math.SQRT2 : 1);
      if (d[1] >= 1) { d[1] -= 1; d[0] = k + D8[q][1] * w + D8[q][0]; if (dir[d[0]] < 0) { d[0] = -1; parts.hide(n); continue; } }
      const k2 = d[0], q2 = dir[k2], i = k2 % w, j = (k2 / w) | 0, i2 = i + D8[q2][0], j2 = j + D8[q2][1], t = d[1], zi = F.a[k2] + (F.a[j2 * w + i2] - F.a[k2]) * t;
      parts.set(n, lx(i + (i2 - i) * t), pos.y + T.yOf(zi) + 0.035, lz(j + (j2 - j) * t));
    }
    parts.flush();
  }
  function record() {
    X.row([KS(P.kind), P.fill ? "тийм" : "үгүй", +P.thr, nf(sm.L, 2), nf(sm.dd, 2), String(sm.mo), nf(sm.area, 3), nf(sm.shift, 0)]);
    st.log.push([P.kind, P.fill ? 1 : 0, +P.thr, +sm.L.toFixed(3), +sm.dd.toFixed(3), sm.mo, +sm.area.toFixed(4), +sm.shift.toFixed(1), sm.pour[0], sm.pour[1], +P.snap, sm.s0, sm.s1]);
    if (st.log.length > 60) st.log.shift(); X.note(`Бүртгэв: босго ${P.thr} — нягт ${nf(sm.dd, 2)} км/км², сав газар ${nf(sm.area, 2)} км²`);
  }
  function score() {
    const L = st.log, byK = {}; for (const r of L) (byK[r[0]] ||= []).push(r);
    let f01 = null, t3 = null, sn = null; const pours = new Set();
    for (const [kd, rs] of Object.entries(byK)) { const f0 = rs.find((r) => !r[1]), f1 = rs.find((r) => r[1]); if (f0 && f1 && !f01) f01 = [kd, f0, f1];
      const th = {}; for (const r of rs) if (r[1]) th[r[2]] = r; if (Object.keys(th).length >= 3 && !t3) t3 = [kd, th]; }
    for (const r of L) { if (r[6] > 0.01) pours.add(r[0] + ":" + r[8] + ":" + r[9]); const o = L.find((q) => q[0] === r[0] && q[8] === r[8] && q[9] === r[9] && (q[10] > 0) !== (r[10] > 0));
      if (o && !sn) sn = r[10] > 0 ? [o, r] : [r, o]; }
    const c1 = !!f01, c2 = !!t3, c3 = pours.size >= 2, c4 = !!sn, c5 = Object.keys(byK).length >= 2, sc = (c1 ? 15 : 0) + (c2 ? 25 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    const T1 = c1 ? ` — хотгор ${f01[1][11]} → ${f01[2][12]}; дүүргээгүй үед сав газар ${nf(f01[1][6], 2)} км², дүүргэсэн үед ${nf(f01[2][6], 2)} км² (хотгорт урсгал тасарна)` : "";
    const T2 = c2 ? " — " + Object.keys(t3[1]).map(Number).sort((a, b) => a - b).map((t) => `${t} нүд: ${nf(t3[1][t][4], 2)} км/км²`).join(", ") + " (босго өсөхөд сүлжээ сийрэгжинэ)" : "";
    const T4 = c4 ? ` — радиус 0: ${nf(sn[0][6], 3)} км², радиус ${sn[1][10]}: ${nf(sn[1][6], 3)} км² (шилжилт ${nf(sn[1][7], 0)} м)` : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хотгор дүүргэлттэй ба дүүргэлтгүйг харьцуулсан (15)${T1}<br>${ok(c2)} Голын сүлжээг 3 ба түүнээс олон босгоор бүртгэсэн (25)${T2}<br>` +
      `${ok(c3)} ${pours.size} өөр цутгалын цэгээр сав газар ялгасан (≥ 2, 25)<br>` +
      `${ok(c4)} Цутгалын цэгийг шилжүүлэх (snap) радиусын нөлөөг харьцуулсан (15)${T4}<br>${ok(c5)} ${Object.keys(byK).length} төрлийн рельефт хийсэн (≥ 2, 20)<br>` +
      `Лавлах: сүлжээний нягт уулархаг, бороо ихтэй газарт 2–5, хуурай талд < 1 км/км² (босгоос хамаарна — ижил босгоор харьцуулна).`);
    X.step(5);
  }
  return {
    title: "Сав газрын шинжилгээ: хотгор дүүргэх, D8, хуримтлал, голын сүлжээ, цутгалын цэг",
    goal: "GIS-ийн ус зүйн дарааллаар DEM-ийг боловсруулах: <b>хотгор дүүргэх</b> (Fill), <b>урсгалын чиглэл</b> (D8 код 1–128), <b>урсгалын хуримтлал</b>, босгоор <b>голын сүлжээ</b> (Стралерын эрэмбэ) " +
      "ялгаж, <b>цутгалын цэг</b>-ээр сав газрыг тусгаарлах; босго, шилжүүлэх радиус, дүүргэлтийн нөлөөг хэмжих.",
    kit: ["DEM 257 × 145 нүд (15 м) + хуурамч хотгор", "Fill (Priority-Flood), D8, хуримтлал", "Голын сүлжээ, Стралерын эрэмбэ", "Цутгалын цэг (дарж сонгоно), ус хагалбар", "Борооны дусал — урсгалын 3D хөдөлгөөн",
      "Гол сувгийн уртааш профиль"],
    theory: "<b>Fill</b> — гарцгүй хотгорыг (DEM-ийн алдаа эсвэл жинхэнэ нуур) хамгийн бага гарцын өндөр хүртэл дүүргэнэ (Priority-Flood, Барнс 2014); дүүргээгүй бол урсгал хотгорт тасарна.<br>" +
      "<b>D8</b> — нүд бүрийн усыг хамгийн их уналттай 8 хөршийн нэг рүү: уналт = Δz / d (d = Δ эсвэл Δ√2); код: З 1, ЗӨ 2, Ө 4, БӨ 8, Б 16, БХ 32, Х 64, ЗХ 128.<br>" +
      "<b>Хуримтлал</b> — тухайн нүдээр урсах дээд талын нүдний тоо (× нүдний талбай = ус хурах талбай). <b>Гол</b> — хуримтлал ≥ босго; <b>Стралер</b> — ижил эрэмбийн 2 гол нийлэхэд эрэмбэ +1.<br>" +
      "<b>Цутгалын цэг</b> — сав газрын гарц; гараар сонгосон цэгийг r нүдний радиус дахь хамгийн их хуримтлалтай нүд рүү шилжүүлнэ (snap). <b>Сүлжээний нягт</b> = голын урт / талбай, км/км².",
    safety: "Компьютерийн ажил. D8 нь урсгалыг ганц хөрш рүү чиглүүлдэг тул тал газар зэрэгцээ хуурамч суваг үүсгэдэг; голын босго бол тохиролцоо — хээрийн зураглалтай тулгана. " +
      "Үерийн эрсдэл, барилгын шийдэлд зөвхөн загварын сав газарт бүү түшиглэ. Гадарга — сургалтын загвар.",
    steps: ["«1. DEM» алхамд хуурамч хотгорын (улаан) тоог уншиж, «2. Хотгор дүүргэх»-ээр гүн, эзэлхүүнийг харна.", "«3. Урсгалын чиглэл»-ийн D8 кодыг сум, өнгөөр тайлбарлана.",
      "«4–5»: голын босгыг 3-аас олон утгаар сольж, голын урт, нягтыг «Хэмжилт бүртгэх».", "«6. Сав газар»: гол дээр дарж цутгалын цэг сонгож бүртгэнэ; шилжүүлэх радиус 0 ба > 0-ийг харьцуулна.",
      "«Хотгор дүүргэх»-ийг унтрааж сүлжээ, сав газар хэрхэн тасрахыг бүртгэж, өөр рельефт давтана.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "kind", n: "Рельеф", opts: KOPT, v: "valley" },
      { k: "stage", n: "Алхам (хэрэгсэл)", opts: Object.entries(SN), v: "net" },
      { k: "pits", n: "Хуурамч хотгор (DEM-ийн алдаа)", opts: [[0, "0 — цэвэр DEM"], [30, "30 хотгор"], [90, "90 хотгор"]], v: 30 },
      { k: "fill", n: "Хотгор дүүргэх (Fill)", bool: true, v: true },
      { k: "thr", n: "Голын босго (хуримтлал)", opts: THR.map((t) => [t, `${t} нүд (${nf(t * 225 / 1e6, 3)} км²)`]), v: 200 },
      { k: "snap", n: "Цутгалын цэгийг шилжүүлэх радиус", u: "нүд", min: 0, max: 8, step: 1, v: 3 },
      { k: "px", n: "Цутгал: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "py", n: "Цутгал: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 70 },
      { k: "rain", n: "Борооны дусал (урсгал)", bool: true, v: true },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 6, step: 0.5, v: 2 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Гол сувгийн дагуух зай (эхээс), км", y: "Өндөр, м", type: "line", series: [{ n: "Анхны DEM", c: "#92400e" }, { n: "Дүүргэсэн DEM", c: "#2563eb" }] },
    cols: ["Рельеф", "Дүүргэлт", "Босго, нүд", "Голын урт, км", "Нягт, км/км²", "Эрэмбэ", "Сав газар, км²", "Шилжилт, м"],
    view: K.view({ w: 15, h: 8.5, target: [0, SM ? 2.1 : 0.8, 0.4], dir: [0, 1.15, 1] }),
    reset() { st.seed = seed0(); st.log = []; keys = {}; X.clearRows(); X.result(null); build(); autoPour(); shed(); paint(); },
    onParam(k) {
      if (k === "kind" || k === "hx" || k === "pits" || k === "fill") { build(); X.step(k === "fill" || k === "kind" ? 4 : 0); }
      else if (k === "thr") { network(); shed(); paint(); X.step(2); }
      else if (k === "stage") { paint(); X.step(P.stage === "fill" || P.stage === "dem" ? 0 : P.stage === "dir" ? 1 : P.stage === "shed" ? 3 : 2); }
      else if (k === "snap" || k === "px" || k === "py") { shed(); paint(); X.step(3); }
    },
    onAction(k) { if (k === "rec") record(); else if (k === "new") { st.seed = seed0(); build(); autoPour(); shed(); paint(); X.note("Шинэ газар (seed) үүсгэв"); } else if (k === "chk") score(); },
    tick(dt) { tickDrops(clamp(dt, 0, 0.05)); },
    read: () => [["Хотгор: анхны → дүүргэсэн", `${sm.s0 ?? "—"} → ${sm.s1 ?? "—"}`], ["Дүүргэлтийн эзэлхүүн", nf((sm.fv ?? NaN) / 1000, 1), "мян. м³"], ["Голын босго", `${P.thr} нүд = ${nf(+P.thr * 225 / 1e6, 3)} км²`],
      ["Голын нийт урт", nf(sm.L, 2), "км"], ["Сүлжээний нягт", nf(sm.dd, 2), "км/км²"], ["Хамгийн их эрэмбэ (Стралер)", String(sm.mo ?? "—")], ["Сав газрын талбай", nf(sm.area, 3), "км²"],
      ["Цутгалын цэгийн шилжилт", nf(sm.shift, 0), "м"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 13).map((r) => [oneOf(r[0], KN, "hill"), r[1] ? 1 : 0, oneOf(r[2], THR, 200), num(r[3], 0, 1e4, 0),
        num(r[4], 0, 1e3, 0), Math.round(num(r[5], 0, 20, 0)), num(r[6], 0, 100, 0), num(r[7], 0, 1e4, 0), Math.round(num(r[8], 0, 300, 0)), Math.round(num(r[9], 0, 300, 0)), Math.round(num(r[10], 0, 8, 0)),
        Math.round(num(r[11], 0, 1e5, 0)), Math.round(num(r[12], 0, 1e5, 0))]);
      if (sd !== st.seed) { st.seed = sd; build(); } else { shed(); paint(); }
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= g3d — 3D GIS загварчлал (extrusion, нөмрөг, LOD, 3D хэмжилт, сүүдэр) ======================= */
M.g3d = (X, K, B, G) => {
  const KD = { hill: ["Толгодот газар", 24], valley: ["Голын хөндий", 34], plain: ["Тал", 9] }, HSN = { fl: "Давхар × давхрын өндөр", attr: "Өндрийн талбар (лидар)", const: "Тогтмол 10 м" }, HSK = Object.keys(HSN);
  const USE = { apt: ["Орон сууц", "#e8dcc4", "#fde047"], off: ["Оффис", "#a5b4c8", "#a78bfa"], com: ["Худалдаа", "#e2b8a0", "#f87171"], sch: ["Сургууль", "#f0c27b", "#fb923c"], hse: ["Амины сууц", "#f5e6c8",
    "#fef3c7"] };
  const DRN = { ortho: "Агаарын зураг (загвар)", lu: "Газар ашиглалт", slope: "Налуу", cont: "Изошугам, өндөршил", none: "Нөмрөггүй" }, DRK = Object.keys(DRN);
  const SLB = [0, 2, 5, 10, 15, 90], SLC = ["#1a9850", "#91cf60", "#d9ef8b", "#fdae61", "#d73027"], SLR = SLC.map(h2r), LODN = ["LOD0", "LOD1", "LOD2"];
  const LAT = 47.92, WM = 640, HM = 360, NB = 170, AT = [0, 0, 0.1], SR = 2.5, SW = 256, SH = 144, CEN = [0, 1.0, 0.1];
  const st = { seed: seed0(), log: [], A: [150, 215], B: [470, 130], sel: -1, sels: [], dr: [] };
  const P = X.p, SM = K.small, ov = ovl(X, K), rig = sunRig(X, K, G), lM = X.label("", [0, 0, 0], { cls: "hot" }), lB = X.label("", [0, 0, 0]);
  const CW = G.low ? 640 : 1024, CH = Math.round(CW * HM / WM), dcv = document.createElement("canvas"), scv = document.createElement("canvas"); dcv.width = scv.width = CW; dcv.height = scv.height = CH;
  const dx = dcv.getContext("2d"), sx = scv.getContext("2d"), s2 = CW / WM;
  let T = null, tKey = "", g = null, g5 = null, g5k = "", city = null, roofs = null, bl = [], roads = { xs: [], ys: [], w: 14 }, parks = [], BM = null, tsBuf = null, mA = null, mB = null, lineAB = null, keys = {},
    noiseCv = null;
  const sm = { curve: [] };
  const prism = K.geo("gter-prism", () => { const q = new T3.BufferGeometry(); q.setAttribute("position", new T3.Float32BufferAttribute([-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, -0.5, 1, 0, 0.5, 1, 0],
    3));
    q.setIndex([0, 4, 5, 0, 5, 1, 3, 2, 5, 3, 5, 4, 0, 3, 4, 1, 5, 2]); const o = q.toNonIndexed(); o.computeVertexNormals(); q.dispose(); return o; });
  const zAt = (x, y) => bil(g, x / g.cell, y / g.cell);
  const Hof = (b) => (+P.lod === 0 ? 0 : P.hsrc === "attr" ? b.ha : P.hsrc === "const" ? 10 : b.fl * +P.flh);
  const rhOf = (b) => (+P.lod === 2 && b.gab ? 0.35 * Math.min(b.w, b.d) : 0);
  // хотын загвар (seed): гудамжны тор, хороолол, барилгын ул мөр, давхар, өндрийн талбар (лидар), зориулалт — сургалтын өгөгдөл
  function genCity() {
    const R = rng((st.seed ^ 0x3d3d) >>> 0), xs = [], ys = []; let x = 30 + R() * 30; while (x < WM - 40) { xs.push(x); x += 100 + R() * 45; } let y = 30 + R() * 20; while (y < HM - 40) { ys.push(y);
      y += 85 + R() * 30; }
    const RW = 14, cx0 = WM * (0.4 + 0.2 * R()), cy0 = HM * (0.4 + 0.2 * R()), B0 = [], PK = [], ex = [0, ...xs, WM], ey = [0, ...ys, HM];
    for (let a = 0; a < ex.length - 1; a++) for (let b = 0; b < ey.length - 1; b++) {
      const x0 = ex[a] + (a ? RW / 2 : 6), x1 = ex[a + 1] - (a + 1 < ex.length - 1 ? RW / 2 : 6), y0 = ey[b] + (b ? RW / 2 : 6), y1 = ey[b + 1] - (b + 1 < ey.length - 1 ? RW / 2 : 6);
      if (x1 - x0 < 24 || y1 - y0 < 24) continue; if (R() < 0.1) { PK.push([x0, y0, x1, y1]); continue; }
      const nr = y1 - y0 > 70 ? 2 : 1, nc = Math.max(1, Math.round((x1 - x0) / (34 + R() * 14)));
      for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
        const lx0 = x0 + (x1 - x0) * c / nc, lx1 = x0 + (x1 - x0) * (c + 1) / nc, ly0 = y0 + (y1 - y0) * r / nr, ly1 = y0 + (y1 - y0) * (r + 1) / nr, mx = (lx0 + lx1) / 2, my = (ly0 + ly1) / 2, d = Math.hypot(mx - cx0,
          (my - cy0) * 1.3);
        if (R() < 0.07) { PK.push([lx0, ly0, lx1, ly1]); continue; }
        let use, fl; const u = R();
        if (d < 120) { use = u < 0.6 ? "off" : "com"; fl = use === "off" ? 6 + Math.round((1 - d / 120) * 10 + R() * 4) : 1 + Math.floor(R() * 3); }
        else if (d < 240) { use = u < 0.12 ? "sch" : u < 0.25 ? "com" : "apt"; fl = use === "sch" ? 3 + Math.floor(R() * 2) : use === "com" ? 1 + Math.floor(R() * 2) : 4 + Math.floor(R() * 9); }
        else { use = u < 0.15 ? "apt" : "hse"; fl = use === "apt" ? 3 + Math.floor(R() * 4) : 1 + Math.floor(R() * 2); }
        const sb = use === "hse" ? 6 + R() * 4 : 3 + R() * 2; let w = lx1 - lx0 - 2 * sb, dd = ly1 - ly0 - 2 * sb; if (use === "hse") { w = Math.min(w, 10 + R() * 5); dd = Math.min(dd, 9 + R() * 4); }
        if (w < 6 || dd < 6) continue; const gab = use === "hse" || use === "sch";
        B0.push({ x: mx - w / 2, y: my - dd / 2, w, d: dd, fl, use, gab, ha: +(fl * (2.9 + 0.5 * R()) + (gab ? 2.4 : 1.1) + R() * 1.2).toFixed(1), z0: 0, H: 0, Ht: 0 });
      }
    }
    bl = B0.slice(0, NB); parks = PK; roads = { xs, ys, w: RW }; BM = new Uint8Array(SW * SH); for (const b of bl) fillPoly(BM, rect(b));
    let ti = 0; bl.forEach((b, n) => { if (b.ha > bl[ti].ha) ti = n; }); return ti;
  }
  const rect = (b) => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.d], [b.x, b.y + b.d]];
  function hull(p) { p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } lo.pop(); up.pop(); return lo.concat(up); }
  // гүдгэр олон өнцөгтийг 2.5 м-ийн торонд (нүдний төвөөр) будах
  function fillPoly(m, poly) {
    let y0 = Infinity, y1 = -Infinity; for (const p of poly) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let j = Math.max(0, Math.ceil(y0 / SR - 0.5)); j <= Math.min(SH - 1, Math.floor(y1 / SR - 0.5)); j++) { const yc = (j + 0.5) * SR; let xa = Infinity, xb = -Infinity;
      for (let q = 0; q < poly.length; q++) { const [ax, ay] = poly[q], [bx, by] = poly[(q + 1) % poly.length]; if ((ay - yc) * (by - yc) > 0) continue;
        if (ay === by) { xa = Math.min(xa, ax, bx); xb = Math.max(xb, ax, bx); } else { const x = ax + (yc - ay) / (by - ay) * (bx - ax); xa = Math.min(xa, x); xb = Math.max(xb, x); } }
      for (let i = Math.max(0, Math.ceil(xa / SR - 0.5)); i <= Math.min(SW - 1, Math.floor(xb / SR - 0.5)); i++) m[j * SW + i] = 1; }
  }
  // сүүдрийн олон өнцөгт: ул мөр ∪ (ул мөр + L·(−sin A, cos A)), L = H / tan h — хавтгай газарт ойролцоо
  function shadowPolys(s) {
    const out = []; if (!(s.alt > 0.5)) return out; const t = Math.tan(s.alt * D2R), ux = -Math.sin(s.az * D2R), uy = Math.cos(s.az * D2R);
    for (const b of bl) { if (!(b.Ht > 0.7)) continue; const L = Math.min(700, b.Ht / t), c = rect(b); out.push(hull(c.concat(c.map(([x, y]) => [x + ux * L, y + uy * L])))); } return out;
  }
  function shadePct(s) {
    if (!(s.alt > 0.5)) return 100; const M2 = new Uint8Array(SW * SH); for (const p of shadowPolys(s)) fillPoly(M2, p); const ts = castShadow(g, s.az, s.alt, tsBuf); let open = 0, sh = 0;
    for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) { const k = j * SW + i; if (BM[k]) continue; open++; if (M2[k] || ts[Math.min(g.h - 1, Math.round((j + 0.5) * SR / g.cell)) * g.w + Math.min(g.w - 1,
      Math.round((i + 0.5) * SR / g.cell))]) sh++; }
    return open ? sh / open * 100 : 0;
  }
  // нарны туяа хаагдах эсэх: барилга (2D slab + өндөр), дараа нь рельеф (900 м хүртэл)
  function blocked(px, py, s) {
    const t = Math.tan(s.alt * D2R), ux = Math.sin(s.az * D2R), uy = -Math.cos(s.az * D2R), z0 = zAt(px, py) + 1.6;
    for (const b of bl) { if (!(b.Ht > 0.7)) continue; let t0 = 0, t1 = 1e9;
      for (const [p, u, lo, hi] of [[px, ux, b.x, b.x + b.w], [py, uy, b.y, b.y + b.d]]) { if (Math.abs(u) < 1e-9) { if (p < lo || p > hi) { t0 = 1; t1 = 0; } } else { let a = (lo - p) / u, c = (hi - p) / u;
        if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); } }
      if (t1 >= t0 && z0 + t0 * t < b.z0 + b.Ht) return true; }
    for (let d = g.cell; d < 900; d += g.cell) { const x = px + ux * d, y = py + uy * d; if (x < 0 || y < 0 || x > WM || y > HM) break; if (zAt(x, y) > z0 + d * t) return true; }
    return false;
  }
  function sunHours(p) { let s0 = 0; for (let hr = 4.125; hr < 20; hr += 0.25) { const s = sun(LAT, +P.doy, hr); if (s.alt > 0.5 && !blocked(p[0], p[1], s)) s0 += 0.25; } return s0; }
  function placeCity() {
    const sH = T.sH, vS = T.vS, pos = T.g.position, yB = T.yOf(gstats(g).min) - 0.06;
    if (!city) { city = G.city(Array.from({ length: NB }, () => ({ x: 0, z: 0, w: 1e-4, d: 1e-4, h: 1e-4 }))); roofs = K.inst(prism, NB); X.tag(city.g.children[0], "Барилга — дарж өндөр, эзэлхүүнийг хэмжинэ", pickB); }
    city.g.position.set(pos.x, pos.y + yB, pos.z); let vol = 0, fa = 0, tb = 0;
    for (let n = 0; n < NB; n++) { const b = bl[n]; if (!b) { city.set(n, { x: 0, z: 0, w: 1e-4, d: 1e-4, h: 1e-4 }); roofs.hide(n); continue; }
      b.z0 = Math.min(zAt(b.x, b.y), zAt(b.x + b.w, b.y), zAt(b.x, b.y + b.d), zAt(b.x + b.w, b.y + b.d), zAt(b.x + b.w / 2, b.y + b.d / 2)); b.H = Hof(b); const rh = rhOf(b); b.Ht = b.H + rh;
      vol += b.w * b.d * (b.H + rh / 2); fa += b.w * b.d * b.fl; tb += +P.lod === 0 ? 2 : rh ? 16 : 10;
      const top = T.yOf(b.z0 + Math.max(0.6, b.H)) - yB, cx = -T.W / 2 + (b.x + b.w / 2) * sH, cz = -T.D / 2 + (b.y + b.d / 2) * sH, on = n === st.sel;
      city.set(n, { x: cx, z: cz, w: b.w * sH, d: b.d * sH, h: top, c: on ? "#facc15" : USE[b.use][1] });
      if (rh) { const lw = b.w >= b.d; roofs.set(n, pos.x + cx, pos.y + yB + top, pos.z + cz, (lw ? b.w : b.d) * sH, rh * vS, (lw ? b.d : b.w) * sH, lw ? 0 : Math.PI / 2); roofs.color(n, on ? "#eab308" : "#9a4a2f"); }
      else roofs.hide(n);
    }
    sm.vol = vol; sm.far = fa / (WM * HM); sm.tb = tb; sm.tt = 2 * (g.w - 1) * (g.h - 1);
    const b = bl[st.sel]; if (b) { const p = T.c2w((b.x + b.w / 2) / g.cell, (b.y + b.d / 2) / g.cell, 0); lB.pos = [p.x, pos.y + yB + T.yOf(b.z0 + b.Ht) - yB + 0.35, p.z];
      lB.set(`${nf(b.Ht, 1)} м · ${b.fl} давхар`); lB.show(true); } else lB.show(false);
  }
  function measure() {
    const [ax, ay] = st.A, [bx, by] = st.B, n = 240, d2 = Math.hypot(bx - ax, by - ay); let d3 = 0, zp = zAt(ax, ay); const pts = [];
    for (let q = 1; q <= n; q++) { const t = q / n, z = zAt(ax + (bx - ax) * t, ay + (by - ay) * t); d3 += Math.hypot(d2 / n, z - zp); zp = z; }
    for (let q = 0; q <= 60; q++) { const t = q / 60; pts.push([(ax + (bx - ax) * t) / g.cell, (ay + (by - ay) * t) / g.cell]); }
    sm.d2 = d2; sm.d3 = d3; sm.dz = zAt(bx, by) - zAt(ax, ay);
    if (lineAB) lineAB.set(pts); else lineAB = T.line(pts, "#facc15", { max: 61, r: 0.02, lift: 0.04 });
    T.place(mA, ax / g.cell, ay / g.cell); T.place(mB, bx / g.cell, by / g.cell); const m = T.c2w((ax + bx) / 2 / g.cell, (ay + by) / 2 / g.cell, 0.55);
    lM.pos = [m.x, m.y, m.z]; lM.set(`A–B: ${nf(d2, 0)} м (2D) · ${nf(d3, 1)} м (3D)`);
  }
  function orthoBase() {
    if (noiseCv && noiseCv._s === st.seed) return noiseCv; const c = document.createElement("canvas"); c.width = 160; c.height = 90; const x = c.getContext("2d"), im = x.createImageData(160, 90), N = noise(st.seed ^ 77);
    for (let j = 0; j < 90; j++) for (let i = 0; i < 160; i++) { const v = N.fbm(i / 18, j / 18, { oct: 4 }), u = N.n2(i / 5 + 40, j / 5), q = (j * 160 + i) * 4, dt = clamp((v - 0.2) * 3, 0, 1);
      im.data[q] = 98 + 62 * dt + 10 * u; im.data[q + 1] = 128 + 22 * dt + 10 * u; im.data[q + 2] = 70 + 42 * dt + 6 * u; im.data[q + 3] = 255; }
    x.putImageData(im, 0, 0); c._s = st.seed; return (noiseCv = c);
  }
  const R2 = (c, r, fill, stroke) => { c.fillStyle = fill; c.fillRect(r[0] * s2, r[1] * s2, (r[2] - r[0]) * s2, (r[3] - r[1]) * s2); if (stroke) { c.strokeStyle = stroke; c.strokeRect(r[0] * s2 + 0.5, r[1] * s2 + 0.5,
    (r[2] - r[0]) * s2 - 1, (r[3] - r[1]) * s2 - 1); } };
  function drawRoads(c, fill, lane) {
    const w = roads.w; c.fillStyle = fill; for (const x of roads.xs) c.fillRect((x - w / 2) * s2, 0, w * s2, CH); for (const y of roads.ys) c.fillRect(0, (y - w / 2) * s2, CW, w * s2);
    if (lane) { c.save(); c.strokeStyle = lane; c.lineWidth = Math.max(1, s2 * 0.6); c.setLineDash([6 * s2, 6 * s2]); c.beginPath(); for (const x of roads.xs) { c.moveTo(x * s2, 0); c.lineTo(x * s2, CH); }
      for (const y of roads.ys) { c.moveTo(0, y * s2); c.lineTo(CW, y * s2); } c.stroke(); c.restore(); }
  }
  function drape() {
    const v = P.drape; if (v === "none" && !P.shad) { T.overlay(null); const s = gstats(g); T.recolor(hyp(s.min, s.max - s.min)); return; }
    const c = dx, s = gstats(g), hy = hyp(s.min, s.max - s.min); c.save(); c.lineWidth = 1;
    if (v === "ortho") { c.imageSmoothingEnabled = true; c.drawImage(orthoBase(), 0, 0, CW, CH); parks.forEach((p, q) => { R2(c, p, "#3f6b35"); const R = rng(st.seed + q * 7919),
      n = Math.round((p[2] - p[0]) * (p[3] - p[1]) / 160);
        c.fillStyle = "#2c5426"; for (let t = 0; t < n; t++) { c.beginPath(); c.arc((p[0] + R() * (p[2] - p[0])) * s2, (p[1] + R() * (p[3] - p[1])) * s2, (2 + 2 * R()) * s2, 0, Math.PI * 2); c.fill(); } });
      drawRoads(c, "#4b5563", "#e5e7eb"); for (const b of bl) R2(c, [b.x, b.y, b.x + b.w, b.y + b.d], b.gab ? "#8c4a33" : "#8b8f97", "rgba(0,0,0,.35)"); }
    else if (v === "lu") { c.fillStyle = "#ece9cf"; c.fillRect(0, 0, CW, CH); parks.forEach((p) => R2(c, p, "#4ade80")); drawRoads(c, "#9ca3af"); for (const b of bl) R2(c, [b.x, b.y, b.x + b.w, b.y + b.d],
      USE[b.use][2], "#334155"); }
    else if (v === "slope") { const S = slope(g); GK.drawGrid(c, S, (d) => SLR[Math.max(0, classOf(d, SLB))], 0, 0, CW, CH, { smooth: false, slot: "gter-sl" }); c.globalAlpha = 0.55; drawRoads(c, "#334155");
      c.globalAlpha = 1;
      for (const b of bl) R2(c, [b.x, b.y, b.x + b.w, b.y + b.d], "rgba(255,255,255,.55)", "#1e293b"); }
    else { GK.drawGrid(c, g, (z) => hy(z), 0, 0, CW, CH, { smooth: true, slot: "gter-hy" });
      if (v === "cont") { const stp = Math.max(1, niceStep((s.max - s.min) / 14)); sm.cstep = stp; const lv = []; for (let z = Math.ceil(s.min / stp) * stp; z <= s.max; z += stp) lv.push(z);
        for (const L of contours(g, lv)) { c.strokeStyle = Math.round(L.level / stp) % 5 === 0 ? "#3b2a1a" : "rgba(59,42,26,.6)"; c.lineWidth = Math.round(L.level / stp) % 5 === 0 ? 2 : 1;
          for (const ln of L.lines) { c.beginPath(); ln.forEach(([i, j], q) => (q ? c.lineTo : c.moveTo).call(c, i * g.cell * s2, j * g.cell * s2)); c.stroke(); } } }
      c.globalAlpha = 0.35; drawRoads(c, "#1f2937"); c.globalAlpha = 1; for (const b of bl) R2(c, [b.x, b.y, b.x + b.w, b.y + b.d], "rgba(255,255,255,.35)", "rgba(30,41,59,.8)"); }
    if (P.shad) { const sN = sm.sun; sx.clearRect(0, 0, CW, CH); sx.fillStyle = "#0b1530";
      if (!(sN.alt > 0.5)) sx.fillRect(0, 0, CW, CH);
      else { for (const p of shadowPolys(sN)) { sx.beginPath(); p.forEach(([x, y], q) => (q ? sx.lineTo : sx.moveTo).call(sx, x * s2, y * s2)); sx.closePath(); sx.fill(); }
        const ts = castShadow(g, sN.az, sN.alt, tsBuf); sx.imageSmoothingEnabled = true; sx.drawImage(rasterize(mkGrid(g, Float32Array.from(ts)), (q) => (q ? [0, 0, 0, 255] : null), { slot: "gter-ts" }), 0, 0, CW, CH); }
      c.globalAlpha = 0.55; c.drawImage(scv, 0, 0); c.globalAlpha = 1; }
    c.restore(); T.overlay(dcv);
  }
  function legend() {
    const c = ov.ctx, W = ov.W, H = ov.H, v = P.drape, LB = { s: 11, color: "#e2e8f0" }; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); const sh = P.shad ? [["Сүүдэр", "#2b3550"]] : [];
    if (v === "lu") { ov.title(SM ? "Газар ашиглалт" : "Газар ашиглалт (барилгын зориулалт)"); swatches(c, W, H, Object.values(USE).map(([n, , col]) => [n, col]).concat([["Цэцэрлэг", "#4ade80"], ["Зам", "#9ca3af"]]),
      SM ? 2 : 1); }
    else if (v === "slope") { ov.title(SM ? "Налуу, °" : "Налуугийн анги, ° (барилгад ≤ 10° тохиромжтой)"); swatches(c, W, H, ["0–2", "2–5", "5–10", "10–15", "> 15"].map((t, q) => [t, SLC[q]]).concat(sh)); }
    else if (v === "ortho") { ov.title(SM ? "Агаарын зураг" : `Агаарын зураг (загвар) + ${LODN[+P.lod]}`); swatches(c, W, H, [["Зам", "#4b5563"], ["Цэцэрлэг", "#3f6b35"], ["Хавтгай дээвэр", "#8b8f97"],
      ["Хоёр налуу дээвэр", "#8c4a33"]].slice(0, SM ? 3 : 4).concat(sh)); }
    else { const s = gstats(g); ov.title(SM ? "Өндөршил, м" : v === "cont" ? `Өндөршил, м · изошугам ${nf(sm.cstep, 0)} м` : "Өндөршил, м (нөмрөггүй)"); legendBar(c, hyp(s.min, s.max - s.min), s.min, s.max, 10, 8,
      W - 20, 14, "", LB); }
  }
  function chart() {
    const key = [st.seed, P.kind, P.dres, P.hsrc, P.flh, P.lod, P.doy].join("|");
    if (keys.ch !== key) { keys.ch = key; sm.curve = []; for (let hr = 5; hr <= 19; hr += 0.5) sm.curve.push([hr, +shadePct(sun(LAT, +P.doy, hr)).toFixed(2)]); }
    lineChart(X, { x: `Цаг (нарны), ${DOYS[P.doy]}`, y: "Сүүдэртэй задгай талбай, %", yr: [0, 100], lines: [{ x: +P.hour, n: "одоо", c: "#f59e0b" }] }, [["Барилга + рельефийн сүүдэр", "#334155"]]);
    X.plotSet(0, sm.curve);
  }
  function update() {
    placeCity(); measure(); const s = sun(LAT, +P.doy, +P.hour); sm.sun = s; sm.shp = shadePct(s); sm.sunH = sunHours(st.A); sm.lit = s.alt > 0.5 && !blocked(st.A[0], st.A[1], s);
    rig.show(true); rig.set(s.az, Math.max(s.alt, 0), CEN, 5); if (!(s.alt > 0)) rig.show(false);
    drape(); legend(); chart();
  }
  function base5() {
    const k = st.seed + "|" + P.kind; if (g5k === k) return g5; const t = terrain(st.seed, { n: 129, kind: P.kind, cell: 5, relief: KD[P.kind][1] }), j0 = (129 - 73) >> 1;
    g5 = grid(129, 73, 0, 5); g5.a.set(t.a.subarray(j0 * 129, (j0 + 73) * 129)); g5k = k; return g5;
  }
  function build(regen) {
    g = coarsen(base5(), +P.dres / 5); const key = g.w + "|" + P.hx;
    if (!T || key !== tKey) { T?.dispose(); tKey = key; lineAB = null; tsBuf = new Uint8Array(g.w * g.h);
      T = G.terrain(g, { size: 12, hx: +P.hx, at: AT, color: "elev", tag: "Газрын гадарга — дарж A, B цэг эсвэл барилга сонгоно", pick: onPick });
      mA = T.mark(0, 0, "#16a34a", 0.9); mB = T.mark(0, 0, "#dc2626", 0.9); }
    else T.set(g, { rebase: true });
    if (regen) { const ti = genCity(); if (st.sel < 0 || st.sel >= bl.length) st.sel = ti; }
    update();
  }
  function selectB(n) { st.sel = n; if (!st.sels.includes(n)) { st.sels.push(n); if (st.sels.length > 20) st.sels.shift(); } placeCity(); const b = bl[n];
    X.note(`${USE[b.use][0]}: ${nf(b.Ht, 1)} м, ${b.fl} давхар, ул мөр ${nf(b.w * b.d, 0)} м², эзэлхүүн ${nf(b.w * b.d * (b.H + rhOf(b) / 2), 0)} м³`); X.step(3); }
  function pickB() { const ray = G.ray(); if (!ray || !city) return; const rc = new T3.Raycaster(); rc.ray.copy(ray); const h = rc.intersectObject(city.g.children[0])[0];
    if (h && h.instanceId != null && bl[h.instanceId]) selectB(h.instanceId); }
  function onPick(i, j) {
    const x = clamp(i * g.cell, 0, WM), y = clamp(j * g.cell, 0, HM);
    if (P.pk === "bld") { const n = bl.findIndex((b) => x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.d + 2); if (n >= 0) selectB(n); else X.note("Энэ цэгт барилга алга — барилга дээр дарна уу",
      true); return; }
    st[P.pk === "a" ? "A" : "B"] = [+x.toFixed(1), +y.toFixed(1)]; update(); X.step(3);
  }
  function score() {
    const L = st.log, hs = new Set(L.map((r) => r[0])), fh = new Set(L.filter((r) => r[0] === 0).map((r) => r[1])), lods = new Set(L.map((r) => r[2])), drs = new Set(L.map((r) => r[3]));
    const sh = L.filter((r) => r[11]), hrs = new Set(sh.map((r) => r[5])), dys = new Set(sh.map((r) => r[4])), ab = L.filter((r) => r[8] > 0);
    const c1 = hs.size >= 2 || fh.size >= 2, c2 = lods.size >= 2 && drs.size >= 2, c3 = ab.length > 0, c4 = st.sels.length >= 2, c5 = hrs.size >= 3 || dys.size >= 2, c6 = st.dr.length >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 25 : 0) + (c6 ? 10 : 0);
    const vs = L.map((r) => r[6]), t1 = c1 ? ` — эзэлхүүн ${nf(Math.min(...vs) / 1000, 1)}…${nf(Math.max(...vs) / 1000, 1)} мян. м³ (өндрийн эх, давхрын өндрөөс шууд хамаарна)` : "";
    const a = ab.slice().sort((p, q) => p[3] - q[3]), t3 = c3 ? " — " + a.map((r) => `DEM ${r[3]} м: 2D ${nf(r[8], 1)} м, 3D ${nf(r[9], 1)} м (+${nf((r[9] / r[8] - 1) * 100, 2)} %)`).slice(0, 3).join("; ") : "";
    const sv = sh.slice().sort((p, q) => p[5] - q[5]), t5 = c5 ? " — " + sv.slice(0, 4).map((r) => `${DOYS[r[4]]} ${nf(r[5], 1)} ц: ${nf(r[7], 1)} %, A цэгт нар ${nf(r[10], 2)} ц`).join("; ") : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>` +
      `${ok(c1)} Барилгыг 2 ба түүнээс олон өндрийн эх (эсвэл давхрын өндөр)-ээр гаргасан (20)${t1}<br>${ok(c2)} Барилгын LOD ба DEM-ийн нягтралыг (тус бүр ≥ 2) харьцуулсан (20)<br>` +
      `${ok(c3)} A–B зайг 2D ба 3D-ээр хэмжсэн (15)${t3}<br>${ok(c4)} ${st.sels.length} барилгын өндөр, эзэлхүүнийг хэмжсэн (≥ 2, 10)<br>${ok(c5)} Сүүдрийг 3 цаг эсвэл 2 огноогоор бүртгэсэн (25)${t5}<br>` +
      `${ok(c6)} ${st.dr.length} давхаргыг гадаргад нөмрүүлсэн (≥ 2, 10)<br>Лавлах: өвлийн туйлд (47.9° өргөрөг) үд дундын нарны өндөр ≈ 18.7° — 10 м барилгын сүүдэр ≈ 30 м; зуны туйлд ≈ 65.5° — ≈ 4.6 м.`);
    X.step(5);
  }
  return {
    title: "3D GIS загварчлал: барилгыг өндрөөр гаргах, нөмрөг, LOD, 3D хэмжилт, сүүдэр",
    goal: "Барилгын ул мөрийг атрибутаар (давхар, өндрийн талбар) <b>өндөрт гаргаж</b> (extrusion) DEM дээр суулгах; агаарын зураг, газар ашиглалт, налуу, изошугамыг гадаргад <b>нөмрөх</b>; " +
      "барилга ба гадаргын <b>нарийвчлалын түвшин (LOD)</b>-ийн нөлөөг гурвалжны тоо, хэмжилтээр харьцуулах; <b>3D хэмжилт</b> (өндөр, эзэлхүүн, гадаргын зай) ба огноо, цагаар <b>сүүдрийн шинжилгээ</b> хийх.",
    kit: ["DEM 640 × 360 м (5 / 10 / 20 м)", "Хотын загвар: ≤ 170 барилга (seed), гудамж, цэцэрлэг", "LOD0–LOD2 (дээврийн хэлбэр)", "Нөмрөх 4 давхарга (канвас)", "A–B зай, барилгын хэмжилт (дарж сонгоно)",
      "Нар (огноо, цаг) ба сүүдрийн шинжилгээ, нарны цаг"],
    theory: "<b>Extrusion:</b> оройн өндөр = суурийн өндөр (ул мөрийн доорх DEM-ийн хамгийн бага) + H; H = давхар × давхрын өндөр, эсвэл хэмжсэн өндрийн талбар (лидар). Эзэлхүүн = ул мөрийн талбай × H.<br>" +
      "<b>LOD</b> (CityGML): LOD0 — ул мөр, LOD1 — хавтгай оройтой хайрцаг, LOD2 — дээврийн хэлбэртэй; түвшин өсөхөд гурвалжин, санах ой өснө. DEM-ийн нүд томрох тусам гадаргын 3D зай богиносно.<br>" +
      "<b>3D зай</b> = Σ√(Δd² + Δz²) профилийн дагуу (2D зайнаас үргэлж ≥). <b>Сүүдэр:</b> урт L = H / tan h (h — нарны өндөр), чиглэл — нарны азимутын эсрэг; нар (NOAA томьёо), 47.9° хөрөг (Улаанбаатар).<br>" +
      "<b>Нарны цаг</b> — A цэгт нар барилга, рельефээр хаагдаагүй хугацаа (0.25 цагийн алхам). Барилгын өгөгдөл — сургалтын загвар.",
    safety: "Компьютерийн ажил. Сүүдрийг хавтгай газарт ойролцоо тооцсон; мод, хашаа, бодит дээврийн хэлбэр ороогүй. Барилга төлөвлөлт, нарны тусгалын норм (байрны нарны цаг)-ын шийдэлд " +
      "хэмжсэн өндөр, нарийн 3D загвартай шалгана.",
    steps: ["Өндрийн эх (давхар × өндөр, лидар, тогтмол) ба давхрын өндрийг сольж, нийт эзэлхүүнийг «Хэмжилт бүртгэх».", "LOD0 → LOD2 ба DEM 5 → 20 м болгож гурвалжны тоо, хэмжилтийг бүртгэнэ.",
      "Давхаргыг (агаарын зураг, газар ашиглалт, налуу, изошугам) гадаргад нөмрүүлнэ.", "«Сонгох: A/B цэг» горимоор гадарга дээр дарж 2D ба 3D зайг хэмжинэ; барилга дээр дарж өндөр, эзэлхүүнийг уншина.",
      "Огноо, цагийг өөрчилж сүүдэртэй талбай, A цэгийн нарны цагийг бүртгэнэ.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "kind", n: "Газар", opts: Object.entries(KD).map(([k, v]) => [k, v[0]]), v: "hill" },
      { k: "hsrc", n: "Өндрийн эх (extrusion)", opts: Object.entries(HSN), v: "fl" },
      { k: "flh", n: "Давхрын өндөр", u: "м", min: 2.5, max: 4, step: 0.1, v: 3 },
      { k: "lod", n: "Барилгын нарийвчлал", opts: [[0, "LOD0 — ул мөр"], [1, "LOD1 — хайрцаг"], [2, "LOD2 — дээврийн хэлбэр"]], v: 1 },
      { k: "dres", n: "DEM-ийн нүд", opts: [[5, "5 м"], [10, "10 м"], [20, "20 м"]], v: 5 },
      { k: "drape", n: "Нөмрөх давхарга", opts: Object.entries(DRN), v: "ortho" },
      { k: "shad", n: "Сүүдэр зурах", bool: true, v: true },
      { k: "doy", n: "Огноо", opts: DOY, v: 355 },
      { k: "hour", n: "Цаг (нарны)", u: "ц", min: 6, max: 18, step: 0.5, v: 11 },
      { k: "pk", n: "Гадаргад дарахад", opts: [["bld", "Барилга сонгоно"], ["a", "A цэг"], ["b", "B цэг"]], v: "bld" },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 4, step: 0.5, v: 1.5 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Цаг (нарны)", y: "Сүүдэртэй задгай талбай, %", type: "line", series: [{ n: "Барилга + рельефийн сүүдэр", c: "#334155" }] },
    cols: ["Өндрийн эх", "LOD", "DEM, м", "Огноо, цаг", "Эзэлхүүн, мян. м³", "Сүүдэр, %", "A–B 2D / 3D, м", "Нарны цаг (A)"],
    view: K.view({ w: 13.5, h: 8, target: [0, SM ? 2.0 : 0.9, 0.3], dir: [0.12, 0.95, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.A = [150, 215]; st.B = [470, 130]; st.sel = -1; st.sels = []; st.dr = [P.drape]; keys = {}; X.clearRows(); X.result(null); build(true); },
    onParam(k) {
      if (k === "kind" || k === "dres" || k === "hx") { build(false); X.step(k === "dres" ? 1 : 0); }
      else if (k === "pk") X.note(P.pk === "bld" ? "Барилга дээр дарж хэмжинэ үү" : `Гадарга дээр дарж ${P.pk === "a" ? "A" : "B"} цэгийг сонгоно уу`);
      else { if (k === "drape" && !st.dr.includes(P.drape)) { st.dr.push(P.drape); } update(); X.step(k === "hsrc" || k === "flh" ? 0 : k === "lod" ? 1 : k === "drape" ? 2 : k === "doy" || k === "hour" ? 4 : 0); }
    },
    onAction(k) {
      if (k === "rec") { X.row([HSN[P.hsrc] + (P.hsrc === "fl" ? ` (${nf(+P.flh, 1)} м)` : ""), LODN[+P.lod], +P.dres, `${DOYS[P.doy]}, ${nf(+P.hour, 1)} ц`, nf(sm.vol / 1000, 1), nf(sm.shp, 1),
        `${nf(sm.d2, 1)} / ${nf(sm.d3, 1)}`, nf(sm.sunH, 2)]);
        st.log.push([HSK.indexOf(P.hsrc), +P.flh, +P.lod, +P.dres, +P.doy, +P.hour, +sm.vol.toFixed(1), +sm.shp.toFixed(2), +sm.d2.toFixed(2), +sm.d3.toFixed(2), sm.sunH, P.shad ? 1 : 0]);
          if (st.log.length > 60) st.log.shift();
        X.note(`Бүртгэв: эзэлхүүн ${nf(sm.vol / 1000, 1)} мян. м³, сүүдэр ${nf(sm.shp, 1)} %`); }
      else if (k === "new") { st.seed = seed0(); st.sel = -1; build(true); X.note("Шинэ хот (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Барилга", String(bl.length)], ["Нийт эзэлхүүн", nf(sm.vol / 1000, 1), "мян. м³"], ["Давхрын талбайн коэффициент", nf(sm.far, 2)], ["Гурвалжин: барилга / гадарга", `${sm.tb ?? "—"} / ${sm.tt ?? "—"}`],
      ["Нар: өндөр / азимут", sm.sun?.alt > 0 ? `${nf(sm.sun.alt, 1)}° / ${nf(sm.sun.az, 0)}°` : "тэнгэрийн хаяанаас доош"], ["Сүүдэртэй задгай талбай", nf(sm.shp, 1), "%"],
      ["A–B: 2D / 3D зай", `${nf(sm.d2, 1)} / ${nf(sm.d3, 1)}`, "м"], ["A цэгийн нарны цаг", `${nf(sm.sunH, 2)} (одоо ${sm.lit ? "нартай" : "сүүдэрт"})`, "цаг"],
      ["Сонгосон барилга", bl[st.sel] ? `${nf(bl[st.sel].Ht, 1)} м, ${bl[st.sel].fl} давхар` : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, A: st.A, B: st.B, sel: st.sel, sels: st.sels, dr: st.dr }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, pt = (p, d) => (Array.isArray(p) && p.length >= 2 ? [num(p[0], 0, WM, d[0]), num(p[1], 0, HM, d[1])] : d);
      st.A = pt(s.A, st.A); st.B = pt(s.B, st.B); st.sel = Math.round(num(s.sel, -1, NB - 1, -1)); st.sels = (Array.isArray(s.sels) ? s.sels.slice(-20) : []).map((v) => Math.round(num(v, 0, NB - 1, 0)));
      st.dr = (Array.isArray(s.dr) ? s.dr.slice(0, 5) : []).filter((v) => DRK.includes(v));
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 12).map((r) => [Math.round(num(r[0], 0, 2, 0)), num(r[1], 2.5, 4, 3), oneOf(r[2], [0, 1, 2], 1),
        oneOf(r[3], [5, 10, 20], 5), oneOf(r[4], [80, 172, 266, 355], 80), num(r[5], 0, 24, 12), num(r[6], 0, 1e9, 0), num(r[7], 0, 100, 0), num(r[8], 0, 2000, 0), num(r[9], 0, 3000, 0), num(r[10], 0, 24, 0),
          r[11] ? 1 : 0]);
      if (sd !== st.seed) { st.seed = sd; build(true); } else update();
    },
    dispose() { DC.clear(); },
  };
};

GK.engine("gter", M);
})();
