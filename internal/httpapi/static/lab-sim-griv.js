/* surgalt.mn — лабораторийн хөдөлгүүр «griv»: Гидрологийн лаборатори — гол мөрөн, нуур, нэвчилт, булаг (SGGeoKit дээр; SGGeoData шаардахгүй).
   river  — Гол мөрний систем: голын хөндийн DEM (fill → D8 → хуримтлал → босго) дээр эх, ам, бэлчир, цутгал, ус хагалбар, ай савыг дарж таних;
            гол голдирлын уртааш профиль, дээд/дунд/доод урсгалын налуу, гидравлик геометр ба Маннингийн томьёогоор гүн, хурд; Хакийн хууль.
   flow   — Голын урсац: хөндлөн огтлолын 3D суваг, хурдны орон (изотах), гидрометрийн эргүүлгийг босоо бүрт 0.2/0.6/0.8 гүнд байрлуулж эргэлт тоолох
            (v = a + b·n), босоо хурдны профиль, хэсэг-хурдны (дундаж хэсгийн) аргаар Q, хөвүүрийн аргатай харьцуулах, «жинхэнэ» Q-ийн алдаа.
   net    — Голын сүлжээ: 5 хэв маягийн (модлог, торлог, радиал, зэрэгцээ, тэгш өнцөгт) сав газар, Стралерын эрэмбэ, сегментийн тоо/урт/талбай,
            Хортоны хуулиуд (log N, log L̄ ~ эрэмбэ — регресс → R_b, R_L), сүлжээний нягт ба давтамж, босгын нөлөө, хэв маягийг таних.
   lake   — Нуур судлал: үүслийн 4 төрлийн (тектоник, мөстлөгийн, галт уулын, хуучин голдирол) нуур, цуурай хэмжигчтэй завиар профиль хэмжиж
            гүний зураг (IDW) байгуулах, эзлэхүүн/дундаж/хамгийн их гүнийг жинхэнэтэй харьцуулах, улирлын температурын профиль (эпилимнион, термоклин).
   level  — Нуурын усны түвшин: BIZ.sdyn-ээр сарын алхамтай олон жилийн усны тэнцвэр (орох урсац, хур тунадас, ууршилт, гарах урсац, ус ашиглалт),
            түвшин–талбай–эзлэхүүний муруй (DEM-ээс), битүү ба урсгалтай нуур, тэнцвэрийн талбайг урьдчилан тооцож загвартай харьцуулах.
   infil  — Усны нэвчилт: давхар цагираг инфильтрометр, хугацааны уншилт, хуримтлагдсан нэвчилт ба хурд, Хортоны муруйг (f_c, f_0, k) тааруулах,
            хөрсний 5 төрөл, анхны чийг, гадна цагирагийн (буфер) нөлөө.
   spring — Булаг шанд: геологийн блок зүсэлт (контактын, хагарлын, артезийн, хотгорын булаг), хувинтай секундомероор зарцуулга, термометр, цахилгаан
            дамжуулалтын хэмжүүрээр эрдэсжилт, улирлын хэлбэлзэл, Мейнцерийн ангилал; үл мэдэгдэх булгийн төрлийг тодорхойлох. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, lerp, nf, pack, seed0 } = KIT, { rx, hash } = BIZ;
const { terrain, fill, d8, acc, streams, strahler, basin, snapPour, contours, gstats, grid, lut, legendBar, textFit, D8, interp, cmap } = GK;

/* ---------- нийтлэг ---------- */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const LEL = lut("elev"), hyp = (lo, rng) => (z) => { const q = Math.round(clamp((z - lo) / (rng || 1), 0, 1) * 219) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
const niceStep = (v) => { const m = 10 ** Math.floor(Math.log10(Math.max(v, 1e-6))), r = v / m; return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m; };
const OCOL = ["#7dd3fc", "#38bdf8", "#0ea5e9", "#2563eb", "#1d4ed8", "#4338ca", "#312e81"];
const ovl = (X, K, h) => X.overlay({ title: "", w: K.small ? 172 : 300, h: K.small ? (h || 76) : (h ? h - 18 : 58) });
// хажуугийн самбарын ангиллын өнгөт хайрцгууд (rows = 2 — нарийн дэлгэцэнд)
function swatches(c, W, H, items, rows = 1) {
  const per = Math.ceil(items.length / rows), bw = (W - 16) / per, rh = (H - 4) / rows; c.font = FNT(11, 700); c.textAlign = "center"; c.textBaseline = "top";
  items.forEach(([t, col], q) => { const x = 8 + (q % per) * bw, y = 6 + Math.floor(q / per) * rh; c.fillStyle = col; c.fillRect(x + 2, y, bw - 4, 14);
    c.strokeStyle = "rgba(255,255,255,.35)"; c.strokeRect(x + 2.5, y + 0.5, bw - 5, 13); c.fillStyle = "#e2e8f0"; c.fillText(textFit(c, t, bw - 2), x + bw / 2, y + 18); });
}
const ovClear = (ov) => { const c = ov.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H); return c; };
// rods — нэг InstancedMesh-ээр олон хэрчим (голын сүлжээ, ус хагалбар): set([[x0, y0, x1, y1, r, "#hex"] …]) — нүдний координатаар, гадаргаас lift өндөрт
function rods(K, TT, cap, lift = 0.035) {
  const I = K.inst(K.rodGeo(), cap, { glow: true, parent: TT.g }), a = new T.Vector3(), b = new T.Vector3(); let used = 0;
  const loc = (x, y, out) => TT.g.worldToLocal(out.copy(TT.c2w(x, y, lift)));
  return { I, set(list) { const n = Math.min(cap, list.length); for (let q = 0; q < n; q++) { const s = list[q]; loc(s[0], s[1], a); loc(s[2], s[3], b); I.seg(q, a, b, s[4]); I.color(q, s[5]); }
    for (let q = n; q < used; q++) I.hide(q); used = n; return n; } };
}
const lines2segs = (lines, r, c, step = 1) => { const o = []; for (const ln of lines) for (let q = step; q < ln.length; q += step) o.push([ln[q - step][0], ln[q - step][1], ln[q][0], ln[q][1], r, c]); return o; };
const wpos = (TT, i, j, lift) => { const v = TT.c2w(i, j, lift); return [v.x, v.y, v.z]; };
const hydro = (g) => { const F = fill(g), dir = d8(F); return { F, dir, A: acc(F, dir) }; };
// урсгалын дээд хөрш (dir нь k руу заасан), mask-тай бол зөвхөн голын нүд
function upN(H, w, h, k, mask) {
  const i = k % w, j = (k / w) | 0, o = [];
  for (let q = 0; q < 8; q++) { const ii = i + D8[q][0], jj = j + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= h) continue; const n = jj * w + ii; if (H.dir[n] === ((q + 4) & 7) && (!mask || mask[n])) o.push(n); }
  return o;
}
const nearM = (m, w, h, i, j, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < w && y < h && m[y * w + x]) return true; } return false; };
const cellD = (w, k1, k2) => Math.hypot(k1 % w - k2 % w, ((k1 / w) | 0) - ((k2 / w) | 0));
// хамгийн бага квадратын шулуун y = a + b·x → {a, b, r2}
function lsq(xs, ys) {
  const n = xs.length; if (n < 2) return { a: NaN, b: NaN, r2: NaN }; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (let q = 0; q < n; q++) { sx += xs[q]; sy += ys[q]; sxx += xs[q] * xs[q]; sxy += xs[q] * ys[q]; syy += ys[q] * ys[q]; }
  const dx = n * sxx - sx * sx, b = dx ? (n * sxy - sx * sy) / dx : NaN, a = (sy - b * sx) / n, dy = n * syy - sy * sy;
  return { a, b, r2: dx && dy ? (n * sxy - sx * sy) ** 2 / (dx * dy) : NaN };
}

const M = {};

/* ======================= river — гол мөрний систем ======================= */
// голын хөндийн DEM (баруунаас зүүн тийш урсана): тагш хэлбэрийн эх (хөндий баруун захаас өмнө хаагдана), хотгор уртааш профиль, хажуугийн цутгалуудыг
// үүсгэх шуугиант налуу; баруун захад ус хагалбараас гадагш налуу. x, y — 11.52 км = 1 нэгжээр (физик масштабтай шуугиан)
function demRiver(seed, n, nr, cell) {
  const N2 = GK.noise(hash(seed, "riv")), R = rx(hash(seed, "riv", 1)), g = grid(n, nr, 0, cell), asp = (nr - 1) / (n - 1), ph = R() * 6.283, OH = { oct: 4, gain: 0.42 };
  const Rl = 230 + 80 * R(), Rs = 330 + 90 * R(), xh = 0.2 + 0.04 * R(), xw = 0.05 + 0.02 * R();
  for (let j = 0; j < nr; j++) for (let i = 0; i < n; i++) {
    const x = i / (n - 1), y = j / (nr - 1) * asp, yc = asp * (0.5 + 0.13 * Math.sin(2.6 * x * Math.PI + ph) + 0.06 * N2.n2(x * 2.5, 3.3)), d = Math.hypot(y - yc, Math.max(0, xh - x) * 1.25);
    const side = Rs * sstep(0.012, 0.25, d) * (0.4 + 0.6 * (0.5 + 0.5 * N2.fbm(x * 7.8, y * 7.8, OH))), tex = 22 * N2.fbm(x * 24, y * 24, { oct: 3 });
    g.a[j * n + i] = 1150 + Rl * Math.pow(1 - x, 2.2) + side + tex * sstep(0, 0.06, d) - 160 * sstep(xw + 0.04, 0, x);
  }
  return g;
}
M.river = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), N = G.low ? 97 : 129, NR = Math.round((N - 1) * 0.625) + 1, CELL = 11520 / (N - 1), CA = CELL * CELL / 1e6;
  const TASK = { src: "Эх", mouth: "Ам (цутгалан)", conf: "Бэлчир (голууд нийлэх цэг)", trib: "Цутгал гол", div: "Ус хагалбар", cat: "Ай сав (дарсан цэгийн)" }, TK = Object.keys(TASK);
  const TS = { src: "Эх", mouth: "Ам", conf: "Бэлчир", trib: "Цутгал", div: "Ус хагалбар", cat: "Ай сав" };
  const SG = ["up", "mid", "low"], SGN = { up: "Дээд урсгал", mid: "Дунд урсгал", low: "Доод урсгал" }, SGC = { up: "#06b6d4", mid: "#2563eb", low: "#1e3a8a" }, NM = { up: 0.045, mid: 0.035, low: 0.03 };
  const HINT = { src: "Эх — голын хамгийн дээд цэг: гол голдирлыг (өргөн шугам) амаас нь өгсөж, хамгийн хол салаагаар хайна уу.",
    mouth: "Ам — гол сав газраасаа гарч өөр гол, нуурт цутгах доод цэг (хамгийн нам, хамгийн их хуримтлалтай).",
    conf: "Бэлчир — хоёр гол нийлж нэг болох цэг: голын салаа уулзсан газрыг дарна уу.",
    trib: "Цутгал — гол голдиролд хажуугаас цутгах жижиг гол: гол голдирлоос бусад цэнхэр шугамыг дарна уу.",
    div: "Ус хагалбар — хоёр сав газрын усыг хуваах нурууны шугам: нэг тал нь энэ гол руу, нөгөө тал нь өөр тийш урсана.",
    cat: "Ай сав — голын шугам дээр (эсвэл ойр) дарахад тухайн цэгт ус хурах талбай тодорно." };
  const st = { seed: seed0(), found: {}, miss: {}, picks: 0, log: [], cat: null, last: "" };
  let TT = null, g = null, H = null, bas = null, thr = 0, mask = null, ord = null, stem = [], sIdx = null, prof = [], jn = [], cnf = [], tribM = null, divM = null, divL = [], seg = {};
  let mo = 1, Fb = 0, catM = null, catA = NaN, net = null, divR = null, mk = {}, pk = null, cmk = [], lb = {}, zmn = 0, zr = 1;
  const nFound = () => TK.filter((t) => st.found[t] === 1).length;
  const colorFn = (z, i, j) => {
    const k = j * g.w + i; let c = hyp(zmn, zr)(z);
    if (catM && catM[k]) c = mixc(c, [37, 99, 235], 0.45); else if (st.found.div && bas && !bas[k]) c = mixc(c, [71, 85, 105], 0.45);
    return c;
  };
  function build() {
    g = demRiver(st.seed, N, NR, CELL); const s = gstats(g); zmn = s.min; zr = (s.max - s.min) || 1;
    if (!TT) {
      TT = G.terrain(g, { size: 12, hx: 2.2, at: [0, 0, 0.1], color: colorFn, pick: onPick, tag: "Сав газрын 3D загвар — дарж голын хэсгийг таниулна" }); TT.g.updateMatrixWorld(true);
      net = rods(K, TT, 7000); divR = rods(K, TT, 2600, 0.06);
      mk.src = TT.mark(0, 0, "#22c55e", 1.15); mk.mouth = TT.mark(0, 0, "#ef4444", 1.15); pk = TT.mark(0, 0, "#f8fafc", 0.75); pk.visible = false;
      for (let q = 0; q < 10; q++) cmk.push(TT.mark(0, 0, "#facc15", 0.6));
      for (const t of TK) lb[t] = K.label("", [0, 0, 0], { cls: "hot" }).show(false);
    } else TT.set(g, { rebase: true });
    analyze();
  }
  function analyze() {
    const w = g.w, h = g.h, Nn = w * h; H = hydro(g); thr = Math.max(6, Math.round(+P.thr / CA));
    let ko = 0, av = -1; for (let k = 0; k < Nn; k++) { const i = k % w, j = (k / w) | 0; if (i && j && i < w - 1 && j < h - 1) continue; if (H.A.a[k] > av) { av = H.A.a[k]; ko = k; } }
    bas = basin(H.dir, H.F, ko % w, (ko / w) | 0); Fb = 0; for (let k = 0; k < Nn; k++) Fb += bas[k]; Fb *= CA;
    mask = streams(H.A, thr); ord = strahler(H.dir, mask, H.F); mo = 1; for (let k = 0; k < Nn; k++) if (ord[k] > mo) mo = ord[k];
    stem = [ko]; for (let k = ko, s = 0; s < Nn; s++) { let b = -1, bv = -1; for (const n of upN(H, w, h, k)) if (H.A.a[n] > bv) { bv = H.A.a[n]; b = n; } if (b < 0 || bv < thr) break; stem.push(b); k = b; }
    stem.reverse(); sIdx = new Int32Array(Nn).fill(-1); stem.forEach((k, s) => (sIdx[k] = s));
    prof = []; let d = 0; stem.forEach((k, s) => { if (s) d += cellD(w, k, stem[s - 1]) * CELL; prof.push([d, H.F.a[k], H.A.a[k] * CA]); });
    jn = []; cnf = []; for (let k = 0; k < Nn; k++) if (mask[k] && bas[k] && upN(H, w, h, k, mask).length >= 2) { jn.push(k); if (sIdx[k] > 0) cnf.push(k); }
    tribM = new Uint8Array(Nn); divM = new Uint8Array(Nn);
    for (let k = 0; k < Nn; k++) { if (mask[k] && bas[k] && sIdx[k] < 0) tribM[k] = 1; if (!bas[k]) continue; const i = k % w, j = (k / w) | 0; if (!i || !j || i === w - 1 || j === h - 1) continue;
      for (let q = 0; q < 8; q++) if (!bas[(j + D8[q][1]) * w + i + D8[q][0]]) { divM[k] = 1; break; } }
    const MG = grid(w, h, 0, CELL); for (let k = 0; k < Nn; k++) MG.a[k] = bas[k]; divL = contours(MG, [0.5])[0].lines;
    const Lt = d; seg = {}; SG.forEach((s, q) => { let a = -1, b = -1; prof.forEach((p, n) => { if (p[0] >= Lt * q / 3 - 1e-6 && a < 0) a = n; if (p[0] <= Lt * (q + 1) / 3 + 1e-6) b = n; });
      if (a < 0 || b <= a) { seg[s] = null; return; } const Ls = prof[b][0] - prof[a][0], dh = prof[a][1] - prof[b][1]; seg[s] = { L: Ls, dH: dh, S: dh / (Ls || 1), A: prof[(a + b) >> 1][2], a, b }; });
    if (st.cat) { const ci = Math.round(st.cat[0] * (w - 1)), cj = Math.round(st.cat[1] * (h - 1)); catM = basin(H.dir, H.F, ci, cj); catA = 0; if (catM) for (let k = 0; k < Nn; k++) catA += catM[k]; catA *= CA;
      } else { catM = null; catA = NaN; }
    TT.recolor(colorFn); draw(); chart(); legend();
  }
  function segStat(s) {
    const z = seg[s]; if (!z) return null; const Q = +P.q * z.A / 1000, wd = 3.0 * Math.pow(Q, 0.5), dp = 0.4 * Math.pow(Q, 0.4), R = wd * dp / (wd + 2 * dp);
    return Object.assign({}, z, { Q, wd, dp, v: Math.pow(R, 2 / 3) * Math.sqrt(Math.max(z.S, 1e-5)) / NM[s] });
  }
  const segOf = (s) => SG[Math.min(2, Math.floor(prof[s][0] / ((prof[prof.length - 1] || [1])[0] || 1) * 3))];
  function draw() {
    const w = g.w, h = g.h, list = [], sel = P.seg, od = P.show === "order";
    for (let k = 0; k < mask.length; k++) { if (!mask[k]) continue; const dr = H.dir[k]; if (dr < 0) continue; const i = k % w, j = (k / w) | 0, i2 = i + D8[dr][0], j2 = j + D8[dr][1];
      if (i2 < 0 || j2 < 0 || i2 >= w || j2 >= h) continue; const o = ord[k] || 1, s = sIdx[k];
      if (s >= 0 && !od) { const sg = segOf(s); list.push([i, j, i2, j2, sg === sel ? 0.07 : 0.05, sg === sel ? "#38bdf8" : SGC[sg]]); continue; }
      list.push([i, j, i2, j2, s >= 0 ? 0.055 : 0.012 + 0.007 * o, od ? OCOL[Math.min(6, o - 1)] : !bas[k] ? "#7dd3fc" : st.found.trib ? "#22d3ee" : "#3b82f6"]); }
    net.set(list); divR.set(st.found.div ? lines2segs(divL, 0.032, "#fde047") : []);
    const ks = stem[0], km = stem[stem.length - 1], at = (k) => [k % w, (k / w) | 0];
    TT.place(mk.src, ...at(ks)); mk.src.visible = !!st.found.src; TT.place(mk.mouth, ...at(km)); mk.mouth.visible = !!st.found.mouth;
    cmk.forEach((m, q) => { const k = cnf[q]; m.visible = !!st.found.conf && k !== undefined; if (k !== undefined) TT.place(m, ...at(k)); });
    const put = (t, k, txt) => { if (!st.found[t] || k === undefined) { lb[t].show(false); return; } lb[t].at(wpos(TT, k % w, (k / w) | 0, 0.75)).set(txt).show(true); };
    put("src", ks, "Эх"); put("mouth", km, "Ам"); put("conf", cnf[0], "Бэлчир");
    let tk; for (let k = 0; k < tribM.length && tk === undefined; k++) if (tribM[k] && ord[k] >= 2) tk = k; put("trib", tk, "Цутгал");
    let dk; for (let k = 0; k < divM.length && dk === undefined; k++) if (divM[k] && ((k / w) | 0) < h * 0.3 && k % w > w * 0.4) dk = k; if (dk === undefined) dk = divM.indexOf(1); put("div", dk >= 0 ? dk : undefined,
      "Ус хагалбар");
    put("cat", st.cat ? Math.round(st.cat[1] * (h - 1)) * w + Math.round(st.cat[0] * (w - 1)) : undefined, `Ай сав ${nf(catA, 1)} км²`);
  }
  function chart() {
    const sr = SG.map((s) => ({ n: SGN[s], c: SGC[s] })); sr.push({ n: "Шулуун (эх–ам)", c: "#94a3b8" }); X.chartCfg({ series: sr });
    SG.forEach((s, q) => { const z = seg[s]; X.plotSet(q, z ? prof.slice(z.a, z.b + 1).filter((_, n, a) => n % 2 === 0 || n === a.length - 1).map((p) => [+(p[0] / 1000).toFixed(3), +p[1].toFixed(1)]) : []); });
    const a = prof[0], b = prof[prof.length - 1]; X.plotSet(3, a && b ? [[0, +a[1].toFixed(1)], [+(b[0] / 1000).toFixed(3), +b[1].toFixed(1)]] : []);
  }
  function legend() {
    const c = ovClear(ov), W = ov.W, H0 = ov.H;
    if (P.show === "order") { ov.title(SM ? "Стралерын эрэмбэ" : "Голын сүлжээ — Стралерын эрэмбэ"); swatches(c, W, H0, Array.from({ length: mo }, (_, q) => [String(q + 1), OCOL[Math.min(6, q)]])); }
    else { ov.title(SM ? "Өндөршил, м" : `Өндөршил, м · олсон ${nFound()}/6`); legendBar(c, hyp(zmn, zr), zmn, zmn + zr, 10, 8, W - 20, 14, "", { s: 11, color: "#e2e8f0" }); }
  }
  function onPick(i, j) {
    const t = P.task, w = g.w, h = g.h; st.picks++; pk.visible = true; TT.place(pk, i, j); let good = false;
    const nk = (k, r) => k !== undefined && Math.max(Math.abs(k % w - i), Math.abs(((k / w) | 0) - j)) <= r;
    if (t === "src") good = nk(stem[0], 4); else if (t === "mouth") good = nk(stem[stem.length - 1], 4);
    else if (t === "conf") good = jn.some((k) => nk(k, 2)); else if (t === "trib") good = nearM(tribM, w, h, i, j, 1); else if (t === "div") good = nearM(divM, w, h, i, j, 2);
    else { const [pi, pj] = snapPour(H.A, i, j, 3), k = pj * w + pi; good = !!(mask[k] && bas[k]); if (good) st.cat = [+(pi / (w - 1)).toFixed(4), +(pj / (h - 1)).toFixed(4)]; }
    st.last = t + (good ? ":1" : ":0");
    if (good) { const was = st.found[t]; if (!was) st.found[t] = 1; X.note(t === "cat" ? "Ай сав тодорлоо" : `✓ Зөв — ${TASK[t]}` + (was === 2 ? " (өмнө нь зааж өгсөн)" : "")); X.step(t === "cat" ? 2 : 1); }
    else { st.miss[t] = (st.miss[t] || 0) + 1; if (st.miss[t] >= 3 && !st.found[t] && t !== "cat") { st.found[t] = 2; X.note(`3 удаа алдсан тул ${TASK[t]}-ийг зааж өглөө (оноонд орохгүй)`, true); }
      else X.note(HINT[t], true); }
    analyze();
  }
  function rec() {
    const s = P.seg, z = segStat(s); if (!z) { X.note("Энэ хэсэг тодорхойлогдсонгүй — голын босгыг багасгана уу", true); return; }
    X.row([SGN[s], nf(z.L / 1000, 2), nf(z.dH, 0), nf(z.S * 1000, 1), nf(z.A, 1), nf(+P.q, 0), nf(z.Q, 2), nf(z.dp, 2), nf(z.v, 2)]);
    st.log.push([s, +P.q, +(z.S * 1000).toFixed(3), +z.v.toFixed(4)]); if (st.log.length > 40) st.log.shift(); X.step(3); if (new Set(st.log.map((r) => r[1])).size >= 2) X.step(4);
    X.note(`Бүртгэв: ${SGN[s]} — налуу ${nf(z.S * 1000, 1)} ‰, хурд ${nf(z.v, 2)} м/с`);
  }
  function score() {
    const fs = TK.filter((t) => st.found[t] === 1), lg = st.log, by = {}; for (const r of lg) by[r[0]] = r;
    const c2 = SG.every((s) => by[s]), qs = {}; for (const r of lg) (qs[r[0]] ||= new Set()).add(r[1]); const c3 = Object.values(qs).some((q) => q.size >= 2);
    const c4 = !!(by.up && by.low && by.up[2] > by.low[2]), sc = fs.length * 10 + (c2 ? 15 : 0) + (c3 ? 10 : 0) + (c4 ? 15 : 0);
    const Lk = (prof[prof.length - 1] || [0])[0] / 1000, hack = 1.27 * Math.pow(Fb, 0.6), sU = segStat("up"), sL = segStat("low");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(fs.length === 6)} Голын ${fs.length}/6 хэсгийг өөрөө таньсан (тус бүр 10): ${fs.map((t) => TS[t]).join(", ") || "—"}<br>` +
      `${ok(c2)} Дээд, дунд, доод урсгалыг бүгдийг бүртгэсэн (15)` + (c2 ? ` — налуу ${nf(by.up[2], 1)} → ${nf(by.mid[2], 1)} → ${nf(by.low[2], 1)} ‰` : "") + "<br>" +
      `${ok(c3)} Нэг хэсгийг урсацын 2 өөр модулиар харьцуулсан (10)<br>${ok(c4)} Уртааш профиль хотгор: дээд урсгалын налуу доод урсгалынхаас их (15)<br>` +
      `Голын урт ${nf(Lk, 2)} км, сав газар ${nf(Fb, 1)} км²; Хакийн хууль L ≈ 1.27·F<sup>0.6</sup> = ${nf(hack, 2)} км (зөрүү ${nf((Lk / hack - 1) * 100, 0)} %). ` +
      (sU && sL ? `Хурд: дээд ${nf(sU.v, 2)} м/с, доод ${nf(sL.v, 2)} м/с — налуу ${nf(sU.S / Math.max(sL.S, 1e-6), 1)} дахин буурсан ч гүн нэмэгдсэн тул хурд бараг буурдаггүй (Леопольд, 1953).` : ""));
    X.step(5);
  }
  return {
    title: "Гол мөрний систем: эх, ам, цутгал, ай сав, уртааш профиль",
    goal: "Голын хөндийн 3D загвар дээр <b>эх, ам, бэлчир, цутгал, ус хагалбар, ай сав</b>-ыг өөрөө дарж таних; гол голдирлын <b>уртааш профиль</b>-ыг байгуулж дээд, дунд, " +
      "доод урсгалын налуу, гүн, <b>хурд</b>-ыг харьцуулах; голын урт ба сав газрын талбайн хамаарлыг (Хакийн хууль) шалгах.",
    kit: ["Голын хөндийн DEM 11.5 × 7.2 км (" + nf(CELL, 0) + " м нүд, сургалтын загвар)", "Хотгор дүүргэх, D8 урсгалын чиглэл, хуримтлал", "Голын сүлжээний босго (км²)",
      "Уртааш профиль (график)", "Гидравлик геометр ба Маннингийн томьёо", "Таних тэмдэглэгээ (дарж сонгоно)"],
    theory: "<b>Эх</b> — гол эхэлдэг газар (булаг, намаг, нуур, мөсөн гол); <b>ам (цутгалан)</b> — өөр гол, нуур, далайд цутгах хэсэг; <b>цутгал</b> — гол голдиролд цутгах гол; " +
      "<b>бэлчир</b> — голууд нийлэх цэг. <b>Ай сав (сав газар)</b> — тухайн цэгт ус хурах бүх талбай; хөрш ай савуудыг <b>ус хагалбар</b> (нуруу, өндөрлөгийн шугам) тусгаарлана.<br>" +
      "<b>Уртааш профиль</b> — эхнээс ам хүртэлх голдирлын өндөр; ихэвчлэн хотгор: <b>дээд урсгал</b> эгц, гүн элэгдэлтэй (V хөндий), <b>дунд</b> — хажуугийн элэгдэл, тохойрол, " +
      "<b>доод</b> — бага налуу, хуримтлал, татам. Налуу S = ΔH/L (‰ = м/км).<br><b>Зарцуулга:</b> Q = q·F (q — урсацын модуль, л/с·км²). <b>Гидравлик геометр</b> (Леопольд–Маддок): " +
      "өргөн B = 3.0·Q<sup>0.5</sup>, гүн h = 0.4·Q<sup>0.4</sup> (коэффициент — сургалтын утга). " +
      "<b>Маннинг:</b> v = R<sup>2/3</sup>·S<sup>1/2</sup>/n, R = Bh/(B + 2h); n = 0.045 (чулуурхаг дээд), 0.035, 0.03 (доод).<br>" +
      "<b>Хакийн хууль</b> (1957): голын урт L ≈ 1.27·F<sup>0.6</sup> (км, км²). <b>Стралер:</b> эх салаа — 1; ижил эрэмбийн хоёр нийлбэл +1.",
    safety: "Хээрийн ажилд голын эрэг нурах, гэнэтийн үер (уулын бороо, мөсний түрлэг), хурдан урсгалтай гүехэнээр гатлах нь аюултай: хоёроос доошгүй хүнтэй, аврах хантаазтай, " +
      "цаг агаарын мэдээг шалгаж ажиллана. Энэ туршилт нь компьютерийн загвар — DEM-ийн нарийвчлал жижиг гуу, суваг, гүүрийг тусгахгүй.",
    steps: ["Сав газрын 3D загварыг эргүүлж, голын сүлжээ (цэнхэр) ба гол голдирлыг (өргөн шугам) ажиглана.", "«Таних зүйл»-ийг сонгож эх, ам, бэлчир, цутгал, ус хагалбарыг загвар дээр дарж таниулна.",
      "«Ай сав»-ыг сонгоод голын шугам дээр хэд хэдэн цэг дарж ус хурах талбайг харьцуулна.", "Уртааш профилийг уншиж, дээд, дунд, доод урсгалыг сонгон «Хэсэг бүртгэх».",
      "Урсацын модулийг өөрчилж гүн, хурд хэрхэн өөрчлөгдөхийг дахин бүртгэнэ.", "«Дүгнэлт» — оноо ба Хакийн хуультай харьцуулалт."],
    params: [
      { k: "task", n: "Таних зүйл (загвар дээр дарна)", opts: TK.map((t) => [t, TASK[t]]), v: "src" },
      { k: "seg", n: "Голын хэсэг", opts: SG.map((s) => [s, SGN[s]]), v: "up" },
      { k: "q", n: "Урсацын модуль", u: "л/с·км²", min: 2, max: 40, step: 1, v: 8 },
      { k: "thr", n: "Голын босго (ус хурах талбай)", u: "км²", min: 0.1, max: 2, step: 0.05, v: 0.4 },
      { k: "show", n: "Харагдац", opts: [["plain", "Гол голдирол ба хэсгүүд"], ["order", "Стралерын эрэмбэ"]], v: "plain" },
    ],
    actions: [{ k: "rec", n: "Хэсэг бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ сав газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Эхнээс зай, км", y: "Голдирлын өндөр, м", type: "line", series: [] },
    cols: ["Хэсэг", "Урт, км", "Уналт, м", "Налуу, ‰", "F, км²", "q, л/с·км²", "Q, м³/с", "Гүн, м", "Хурд, м/с"],
    view: K.view({ w: 13.4, h: 8, target: [0, SM ? 2.1 : 0.8, 0.3], dir: [0, 1.25, 1] }),
    reset() { st.seed = seed0(); st.found = {}; st.miss = {}; st.picks = 0; st.log = []; st.cat = null; st.last = ""; if (pk) pk.visible = false; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "thr") { analyze(); X.step(0); } else if (k === "show") { draw(); legend(); X.step(0); } else if (k === "seg") { draw(); X.step(3); }
      else if (k === "q") X.step(4); else if (k === "task") X.note(HINT[P.task]);
    },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "new") { st.seed = seed0(); st.found = {}; st.miss = {}; st.cat = null; st.last = ""; pk.visible = false; build(); X.note("Шинэ сав газар (seed) үүсгэв — голын хэсгүүдийг дахин таниулна"); }
      else if (k === "chk") score();
    },
    read: () => { const z = segStat(P.seg), Lk = (prof[prof.length - 1] || [0])[0], dh = prof.length ? prof[0][1] - prof[prof.length - 1][1] : NaN, lt = st.last.split(":");
      return [["Голын урт (эхнээс ам)", nf(Lk / 1000, 2), "км"], ["Сав газрын талбай", nf(Fb, 1), "км²"], ["Нийт уналт", nf(dh, 0), "м"], ["Дундаж налуу", nf(dh / (Lk || 1) * 1000, 1), "‰"],
        [SGN[P.seg] + ": налуу", nf(z ? z.S * 1000 : NaN, 1), "‰"], [SGN[P.seg] + ": гүн / хурд", z ? `${nf(z.dp, 2)} м · ${nf(z.v, 2)}` : "—", "м/с"],
        ["Танисан хэсэг", `${nFound()}/6`], ["Сүүлийн сонголт", lt[0] ? `${TS[lt[0]] || "—"} — ${lt[1] === "1" ? "зөв" : "буруу"}` : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, found: st.found, miss: st.miss, picks: st.picks, log: st.log, cat: st.cat, last: st.last }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, fo = obj(s.found), mi = obj(s.miss);
      st.found = {}; st.miss = {}; for (const t of TK) { const f = Math.round(num(fo[t], 0, 2, 0)), m = Math.round(num(mi[t], 0, 1e4, 0)); if (f) st.found[t] = f; if (m) st.miss[t] = m; }
      st.picks = Math.round(num(s.picks, 0, 1e6, 0)); st.last = typeof s.last === "string" && /^(src|mouth|conf|trib|div|cat):[01]$/.test(s.last) ? s.last : "";
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 4).map((r) => [oneOf(r[0], SG, "up"), num(r[1], 2, 40, 8), num(r[2], 0, 1e4, 0), num(r[3], 0, 100, 0)]);
      st.cat = Array.isArray(s.cat) && s.cat.length === 2 ? [num(s.cat[0], 0, 1, 0.5), num(s.cat[1], 0, 1, 0.5)] : null;
      if (sd !== st.seed) { st.seed = sd; build(); } else analyze();
    },
  };
};

/* ======================= flow — голын урсац: хэсэг-хурдны арга ======================= */
// энгийн хүний дүрс (гидрологич): хөл, их бие, гар, толгой, малгай — суурь y = 0, өндөр ≈ 1.9
function person(X, hex) {
  const g = new T.Group(), add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  for (const s of [-1, 1]) { add(X.cyl(0.075, 0.065, 0.86, "#1e3a5f"), s * 0.09, 0, 0); const a = add(X.cyl(0.05, 0.045, 0.62, hex), s * 0.24, 0.98, 0.04); a.rotation.z = s * 0.25; }
  add(X.cyl(0.17, 0.15, 0.72, hex, { r: 0.7 }), 0, 0.84, 0); add(X.sphere(0.13, "#e0b48a"), 0, 1.7, 0); add(X.cyl(0.15, 0.15, 0.06, "#facc15"), 0, 1.78, 0);
  return g;
}
M.flow = (X, K, B, G) => {
  const P = X.p, SM = K.small, W = 9, Y0 = 3.2, VS = 1.8, Z0 = -3.4, Z1 = 1.5, ZM = -0.9, BK = 1.35, LB = 20, KF = 0.85, MA = 0.0153, MB = 0.2565, V0 = 0.03;
  const METH = { 1: [0.6], 2: [0.2, 0.8], 3: [0.2, 0.6, 0.8], 5: [0.05, 0.2, 0.6, 0.8, 0.95] }, MK = ["1", "2", "3", "5"];
  const MN = { 1: "1 цэг — 0.6d", 2: "2 цэг — 0.2d, 0.8d", 3: "3 цэг — 0.2d, 0.6d, 0.8d", 5: "5 цэг — гадарга, 0.2d, 0.6d, 0.8d, ёроол" }, MS = { 1: "1 цэг", 2: "2 цэг", 3: "3 цэг", 5: "5 цэг" };
  const FRS = [0.05, 0.2, 0.6, 0.8, 0.95], FRN = (f) => (f < 0.1 ? "гадарга" : f > 0.9 ? "ёроол" : nf(f, 1) + "d");
  const st = { seed: seed0(), pts: [], fl: [], q: [], unsafe: 0, last: -1 };
  const ov = ovl(X, K), wMat = K.own("#1d6fb8", { op: 0.5, r: 0.06, m: 0.1 });
  let R = null, grp = null, iso = null, isoCv = null, isoTex = null, rod = null, cable = null, wt = null, man = null, bridge = null, flt = null, PT = null, pp = [], pr = null, anim = null, fan = null, spin = 0,
    live = null;
  const dep = (b) => { if (!R) return 0; const u = b / R.B, s = u < R.c ? (R.c - u) / R.c : (u - R.c) / (1 - R.c); let d = R.Dm * Math.pow(Math.max(0, 1 - Math.pow(clamp(s, 0, 1), R.p)), 0.8);
    for (const [q, w, a] of R.bm) d *= 1 + a * Math.exp(-(((u - q) / w) ** 2)); return Math.max(0, d); };
  const vs = (b) => { const d = dep(b); return d > 0.005 ? R.Vm * Math.pow(d / R.Dm, 2 / 3) * (1 + 0.08 * Math.sin(b * 1.3 + R.c * 9)) : 0; };
  const vAt = (b, eta) => vs(b) * Math.pow(clamp(eta, 1e-3, 1), 1 / R.m);
  const xs = (b) => -W / 2 + b / R.B * W, yb = (b) => Y0 - dep(b) * VS;
  const nv = () => +P.nv, curV = () => clamp(Math.round(+P.vi), 1, nv()), bAt = (i) => +(R.B * i / (nv() + 1)).toFixed(2), curB = () => bAt(curV());
  const dmeas = (b) => { const r = rx(hash(st.seed, "dz", Math.round(b * 100))); return Math.max(0, Math.round((dep(b) + 0.01 * r.g()) * 100) / 100); };
  const vOf = (N, tc) => (N > 0 ? MA + MB * N / tc : 0);
  function river() {
    const r = rx(hash(st.seed, "flow")), Bw = Math.round(12 + 14 * r()), Dm = +(0.65 + 0.95 * r()).toFixed(2), c = 0.36 + 0.28 * r(), p = 1.8 + 0.9 * r(), m = 5.2 + 2.4 * r(), Vm = 0.5 + 0.85 * r();
    R = { B: Bw, Dm, c, p, m, Vm, bm: Array.from({ length: 5 }, () => [r(), 0.03 + 0.05 * r(), (r() - 0.5) * 0.16]) };
    let Q = 0, A = 0, dmx = 0; const n = 800; for (let k = 0; k < n; k++) { const b = (k + 0.5) / n * Bw, d = dep(b); A += d * Bw / n; Q += vs(b) * d * m / (m + 1) * Bw / n; dmx = Math.max(dmx, d); }
    Object.assign(R, { Q, A, Dmx: dmx * 1.02 + 0.01 });
  }
  function shapeG() {
    const s = new T.Shape(), n = 90; s.moveTo(-W / 2 - BK, 0); s.lineTo(-W / 2 - BK, Y0 + 0.3); s.lineTo(-W / 2 - 0.25, Y0 + 0.3);
    for (let k = 0; k <= n; k++) { const b = k / n * R.B; s.lineTo(xs(b), yb(b)); } s.lineTo(W / 2 + 0.25, Y0 + 0.3); s.lineTo(W / 2 + BK, Y0 + 0.3); s.lineTo(W / 2 + BK, 0); s.lineTo(-W / 2 - BK, 0); return s;
  }
  function shapeW() { const s = new T.Shape(), n = 90; s.moveTo(xs(0), Y0); for (let k = 1; k < n; k++) { const b = k / n * R.B; s.lineTo(xs(b), Math.min(Y0 - 0.004, yb(b))); } s.lineTo(xs(R.B), Y0); s.lineTo(xs(0),
    Y0); return s; }
  function build() {
    river(); anim = null; fan = null;
    if (grp) { K.root.remove(grp); grp.traverse((o) => o.geometry?.dispose?.()); }
    grp = new T.Group(); K.root.add(grp);
    const gm = new T.Mesh(new T.ExtrudeGeometry(shapeG(), { depth: Z1 - Z0, bevelEnabled: false }), [X.mat("#6b4a2f", { r: 0.95 }), X.mat("#8f7b5c", { r: 0.9 })]);
    gm.position.z = Z0; gm.receiveShadow = true; grp.add(gm); X.tag(gm, "Голын хөндлөн огтлол: эрэг, голдирлын ёроол (хайрга)");
    for (const s of [-1, 1]) { const gb = X.box(BK - 0.25, 0.06, Z1 - Z0, "#4f7d3a", { r: 0.9 }); gb.position.set(s * (W / 2 + 0.25 + (BK - 0.25) / 2), Y0 + 0.3, (Z0 + Z1) / 2); grp.add(gb); }
    const wm = new T.Mesh(new T.ExtrudeGeometry(shapeW(), { depth: Z1 - Z0 - 0.03, bevelEnabled: false }), wMat); wm.position.z = Z0 + 0.015; wm.renderOrder = 2; grp.add(wm);
    X.tag(wm, "Голын урсгал — хурд гадаргаас ёроол руу, голдирлын голоос эрэг рүү буурна");
    if (!isoCv) { isoCv = document.createElement("canvas"); isoCv.width = 512; isoCv.height = 128; isoTex = new T.CanvasTexture(isoCv); isoTex.encoding = T.sRGBEncoding;
      iso = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: isoTex, transparent: true, depthWrite: false, toneMapped: false })); iso.renderOrder = 4; K.root.add(iso);
      X.tag(iso, "Изотах — хөндлөн огтлолын хурдны тэнцүү утгын шугам (0.1 м/с алхамтай)"); }
    iso.scale.set(W, R.Dmx * VS, 1); iso.position.set(0, Y0 - R.Dmx * VS / 2, Z1 + 0.012);
    const tl = X.cyl(0.012, 0.012, W + 0.9, "#f8fafc"); tl.rotation.z = Math.PI / 2; tl.position.set(W / 2 + 0.45, Y0 + 0.62, ZM); grp.add(tl);
    for (const s of [-1, 1]) { const sk = X.cyl(0.035, 0.03, 0.75, "#a16207"); sk.position.set(s * (W / 2 + 0.45), Y0 + 0.3, ZM); grp.add(sk); }
    for (let b = 0; b <= R.B; b += 2) { const m = X.box(0.03, 0.06, 0.03, b % 10 ? "#ef4444" : "#facc15"); m.position.set(xs(b), Y0 + 0.59, ZM); grp.add(m); }
    if (!rod) {
      rod = X.cyl(0.022, 0.022, 1, "#94a3b8", { m: 0.8, r: 0.3 }); K.root.add(rod); cable = X.cyl(0.008, 0.008, 1, "#334155"); K.root.add(cable);
      const mt = new T.Group(), bo = X.cyl(0.045, 0.045, 0.36, "#cbd5e1", { m: 0.7, r: 0.3 }); bo.rotation.x = Math.PI / 2; bo.position.z = -0.18; mt.add(bo);
      const fin = X.box(0.012, 0.13, 0.12, "#f59e0b"); fin.position.set(0, 0.02, 0.17); mt.add(fin);
      pr = new T.Group(); pr.position.z = -0.21; mt.add(pr); pr.add(X.sphere(0.04, "#475569"));
      for (let q = 0; q < 3; q++) { const bl = X.box(0.018, 0.15, 0.05, "#e2e8f0", { m: 0.6 }); const h = new T.Group(); h.rotation.z = q * Math.PI * 2 / 3; bl.position.y = 0.0; bl.rotation.y = 0.5; h.add(bl);
        pr.add(h); }
      wt = X.sphere(0.06, "#1f2937", { m: 0.6 }); wt.scale.set(1, 1, 2.2); mt.add(wt); K.root.add(mt); rod.userData.mt = mt;
      X.tag(mt, "Гидрометрийн эргүүлэг: урсгалд сэнс эргэж, эргэлт бүрт импульс өгнө (v = a + b·n)");
      man = person(X, "#f97316"); man.scale.set(1, VS * 0.92, 1); K.root.add(man); X.tag(man, "Гидрологич");
      bridge = new T.Group(); const dk = X.box(W + 2 * BK + 0.4, 0.1, 0.8, "#78716c", { r: 0.8 }); dk.position.y = Y0 + 1.75; bridge.add(dk);
      for (const z of [-0.36, 0.36]) { const rl = X.box(W + 2 * BK + 0.4, 0.05, 0.04, "#d6d3d1"); rl.position.set(0, Y0 + 2.4, z); bridge.add(rl); }
      for (const s of [-1, 1]) for (const z of [-0.36, 0.36]) { const pc = X.box(0.12, 1.75, 0.12, "#57534e"); pc.position.set(s * (W / 2 + BK - 0.2), Y0 + 0.3, z); bridge.add(pc); }
      bridge.position.z = ZM + 0.15; K.root.add(bridge); X.tag(bridge, "Хэмжилтийн гүүр — гүн, хурдан урсгалд утсаар (жинтэй) хэмжинэ");
      flt = X.sphere(0.1, "#f97316", { e: "#f97316", ei: 0.3 }); flt.visible = false; K.root.add(flt);
      const dv = X.device({ w: 1.25, h: 0.82, d: 0.45, screen: { w: 1.05, h: 0.5, px: 256, bg: "#052e16", fg: "#86efac" } }); dv.g.position.set(-W / 2 - 0.72, Y0 + 0.36, Z1 - 0.55); K.root.add(dv.g);
      rod.userData.scr = dv.scr; X.tag(dv.g, "Импульс тоологч ба секундомер");
      const NP = G.low ? 160 : 320; PT = G.parts(NP, { size: 0.08, add: true }); pp = Array.from({ length: NP }, () => ({ b: 0, e: 0, z: 0 }));
    }
    const r = rx(hash(st.seed, "pp")); pp.forEach((p, i) => spawn(p, i, r, true));
    place(curB(), 0.6); drawIso(); legend(); chart(); board(); screen();
  }
  let PR = null;
  function spawn(p, i, r, first) {
    r = r || PR || (PR = rx(hash(st.seed, "pp2"))); let b = 0; for (let k = 0; k < 8; k++) { b = r() * R.B; if (dep(b) > 0.08) break; }
    p.b = b; p.e = 0.04 + 0.94 * r(); p.z = first ? Z0 + r() * (Z1 - Z0) : Z0 + 0.05 + r() * 0.3; PT.col(i, KIT.mixc("#e0f2fe", "#fde68a", clamp(vAt(b, p.e) / (R.Vm * 1.08), 0, 1)));
  }
  function place(b, fr) {
    const mt = rod.userData.mt, d = dep(b), x = xs(b), y = Y0 - fr * d * VS, wade = P.eq === "wade";
    mt.position.set(x + 0.05, y, ZM); rod.visible = wade; cable.visible = !wade; wt.visible = !wade; bridge.visible = !wade;
    if (wade) { rod.position.set(x, yb(b), ZM); rod.scale.y = Y0 + 1.15 - yb(b); man.position.set(clamp(x + 0.5, -W / 2, W / 2), yb(clamp(b + 0.5 * R.B / W, 0, R.B)), ZM + 0.5); man.rotation.y = -0.4; }
    else { cable.position.set(x + 0.05, y, ZM); cable.scale.y = Y0 + 1.75 - y; man.position.set(clamp(x + 0.55, -W / 2 - 0.5, W / 2 + 0.5), Y0 + 1.8, ZM + 0.25); man.rotation.y = -0.3; }
  }
  function drawIso() {
    const c = isoCv.getContext("2d"), w = isoCv.width, h = isoCv.height, im = c.createImageData(w, h), D = im.data, vm = R.Vm * 1.08, prev = new Int16Array(w).fill(-99);
    for (let py = 0; py < h; py++) { let pl = -99; for (let px = 0; px < w; px++) { const b = (px + 0.5) / w * R.B, z = (py + 0.5) / h * R.Dmx, d = dep(b), q = (py * w + px) * 4;
      if (z >= d) { D[q + 3] = 0; pl = -99; prev[px] = -99; continue; }
      const v = vAt(b, 1 - z / d), bd = Math.floor(v / 0.1), col = cmap("temp", clamp(v / vm, 0, 1)), f = (pl !== -99 && pl !== bd) || (prev[px] !== -99 && prev[px] !== bd) ? 0.35 : 1;
      D[q] = col[0] * f; D[q + 1] = col[1] * f; D[q + 2] = col[2] * f; D[q + 3] = 230; pl = bd; prev[px] = bd; } }
    c.putImageData(im, 0, 0);
    const bs = new Set(st.pts.map((q) => q[0])), cb = curB(); c.lineWidth = 2;
    for (const b of new Set([...bs, cb])) { const px = b / R.B * w, d = dep(b), on = b === cb; c.strokeStyle = on ? "#ffffff" : "rgba(255,255,255,.6)"; c.setLineDash(on ? [] : [5, 4]);
      c.beginPath(); c.moveTo(px, 0); c.lineTo(px, d / R.Dmx * h); c.stroke(); c.setLineDash([]);
      for (const q of st.pts) if (q[0] === b) { c.fillStyle = "#0f172a"; c.beginPath(); c.arc(px, q[1] * d / R.Dmx * h, 4, 0, 7); c.fill(); c.fillStyle = "#fde047"; c.beginPath(); c.arc(px, q[1] * d / R.Dmx * h, 2.6, 0,
        7); c.fill(); } }
    isoTex.needsUpdate = true;
  }
  function legend() { const c = ovClear(ov); ov.title(SM ? "Хурд, м/с (изотах)" : "Хөндлөн огтлолын хурд, м/с (изотах 0.1 м/с)"); legendBar(c, "temp", 0, R.Vm * 1.08, 10, 8, ov.W - 20, 14, "", { s: 11,
    color: "#e2e8f0" }); }
  function vbar(b) {
    const ps = st.pts.filter((q) => q[0] === b); if (!ps.length) return null;
    const av = (f) => { const s = ps.filter((q) => q[1] === f); return s.length ? s.reduce((a, q) => a + vOf(q[2], q[3]), 0) / s.length : NaN; }, [v0, v2, v6, v8, v9] = FRS.map(av), F = Number.isFinite;
    if ([v0, v2, v6, v8, v9].every(F)) return { v: 0.1 * (v0 + 3 * v2 + 3 * v6 + 2 * v8 + v9), m: "5" };
    if ([v2, v6, v8].every(F)) return { v: 0.25 * (v2 + 2 * v6 + v8), m: "3" };
    if (F(v2) && F(v8)) return { v: 0.5 * (v2 + v8), m: "2" }; if (F(v6)) return { v: v6, m: "1" }; return null;
  }
  function calc() {
    const bs = [...new Set(st.pts.map((q) => q[0]))].sort((a, c) => a - c), V = bs.map((b) => ({ b, d: dmeas(b), r: vbar(b) })).filter((o) => o.r && o.b > 0 && o.b < R.B);
    if (V.length < 3) return null;
    const Lv = [{ b: 0, d: 0, v: 0 }].concat(V.map((o) => ({ b: o.b, d: o.d, v: o.r.v })), [{ b: R.B, d: 0, v: 0 }]); let Qm = 0, A = 0, Qd = 0; const qs = [];
    for (let k = 0; k < Lv.length - 1; k++) { const a = Lv[k], c = Lv[k + 1], ar = (a.d + c.d) / 2 * (c.b - a.b), q = (a.v + c.v) / 2 * ar; Qm += q; A += ar; qs.push(q); }
    for (let k = 1; k < Lv.length - 1; k++) Qd += Lv[k].v * Lv[k].d * (Lv[k + 1].b - Lv[k - 1].b) / 2;
    const vsm = st.fl.length >= 3 ? st.fl.reduce((s, f) => s + LB / f[1], 0) / st.fl.length : NaN, Qf = KF * vsm * A, ms = {};
    V.forEach((o) => (ms[o.r.m] = (ms[o.r.m] || 0) + 1)); const mm = Object.keys(ms).sort((a, c) => ms[c] - ms[a])[0];
    return { Qm, Qd, A, Qf, vsm, n: V.length, m: mm, qs, Lv, err: (Qm / R.Q - 1) * 100 };
  }
  function fitM(b) { // ln v = a + (1/m)·ln η (≥ 3 өөр гүн)
    const ps = st.pts.filter((q) => q[0] === b && q[2] > 0); if (new Set(ps.map((q) => q[1])).size < 3) return null; const d = dmeas(b) || 1;
    const f = lsq(ps.map((q) => Math.log(1 - q[1])), ps.map((q) => Math.log(vOf(q[2], q[3])))); return f.b > 0.01 ? { m: 1 / f.b, a: Math.exp(f.a), d, r2: f.r2 } : null;
  }
  function chart() {
    const b = curB(), d = dmeas(b), ps = st.pts.filter((q) => q[0] === b).map((q) => [+vOf(q[2], q[3]).toFixed(4), +((1 - q[1]) * d).toFixed(3)]).sort((a, c) => a[1] - c[1]);
    X.plotSet(0, ps); const f = fitM(b); X.plotSet(1, f ? Array.from({ length: 13 }, (_, k) => { const e = 0.02 + 0.98 * k / 12; return [+(f.a * Math.pow(e, 1 / f.m)).toFixed(4), +(e * d).toFixed(3)]; }) : []);
    const vb = vbar(b); X.plotSet(2, vb ? [[+vb.v.toFixed(4), 0], [+vb.v.toFixed(4), d]] : []);
  }
  const bd = G.board(1024, 380, { w: 8.6, at: [0, Y0 + 0.36, Z0 - 0.25], tilt: -0.1, title: "Хэсэг-хурдны аргын тооцооны самбар" });
  function board() {
    const c = bd.ctx, cw = bd.cw, ch = bd.ch, x0 = 70, x1 = cw - 40, ys = 150, dm = R.Dmx, py = (d) => ys + d / dm * (ch - 40 - ys), px = (b) => x0 + b / R.B * (x1 - x0);
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, cw, ch); live = calc();
    c.fillStyle = "#0f172a"; c.font = FNT(26, 800); c.textAlign = "left"; c.textBaseline = "top"; c.fillText("Хэсэг-хурдны арга: q = (v₁ + v₂)/2 · (h₁ + h₂)/2 · Δb", 24, 14);
    c.font = FNT(22, 700); c.fillStyle = "#334155";
    c.fillText(live ? `Q = ${nf(live.Qm, 3)} м³/с · ω = ${nf(live.A, 2)} м² · V = ${nf(live.Qm / live.A, 3)} м/с · ${live.n} босоо` : "Q тооцоход ≥ 3 босоо хэмжинэ", 24, 50);
    c.strokeStyle = "#0ea5e9"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, ys); c.lineTo(x1, ys); c.stroke();
    c.strokeStyle = "#a8a29e"; c.setLineDash([6, 5]); c.lineWidth = 1.5; c.beginPath(); for (let k = 0; k <= 60; k++) { const b = k / 60 * R.B; k ? c.lineTo(px(b), py(dep(b))) : c.moveTo(px(b), py(dep(b)));
      } c.stroke(); c.setLineDash([]);
    if (live) { const Lv = live.Lv; c.fillStyle = "rgba(14,165,233,.18)"; c.beginPath(); c.moveTo(px(0), ys); for (const o of Lv) c.lineTo(px(o.b), py(o.d)); c.lineTo(px(R.B), ys); c.fill();
      c.strokeStyle = "#78350f"; c.lineWidth = 2.5; c.beginPath(); Lv.forEach((o, k) => (k ? c.lineTo(px(o.b), py(o.d)) : c.moveTo(px(o.b), py(o.d)))); c.stroke();
      const vm = Math.max(...Lv.map((o) => o.v), 0.1); c.textAlign = "center"; c.font = FNT(17, 700);
      Lv.forEach((o, k) => { if (!k || k === Lv.length - 1) return; const hh = o.v / vm * 60; c.fillStyle = "#2563eb"; c.fillRect(px(o.b) - 7, ys - 8 - hh, 14, hh); c.fillStyle = "#1e3a8a"; c.textBaseline = "bottom";
        if (Lv.length < 16 || k % 2) c.fillText(nf(o.v, 2), px(o.b), ys - 12 - hh); c.strokeStyle = "#475569"; c.lineWidth = 1; c.beginPath(); c.moveTo(px(o.b), ys); c.lineTo(px(o.b), py(o.d)); c.stroke(); });
      c.textBaseline = "middle"; c.fillStyle = "#0f172a"; live.qs.forEach((q, k) => { const a = Lv[k], b2 = Lv[k + 1], wpx = px(b2.b) - px(a.b); if (wpx > 44) c.fillText(nf(q, 3), (px(a.b) + px(b2.b)) / 2,
        py(Math.max(a.d, b2.d) * 0.45)); }); }
    else { c.fillStyle = "#64748b"; c.font = FNT(22, 600); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Босоо бүрт эргүүлгээр хурд хэмжинэ үү", cw / 2, (ys + ch) / 2); }
    c.font = FNT(16, 600); c.fillStyle = "#64748b"; c.textAlign = "left"; c.textBaseline = "bottom"; c.fillText("0 м", x0 - 10, ys - 4); c.textAlign = "right"; c.fillText(`${R.B} м`, x1 + 10, ys - 4); bd.dirty();
  }
  function screen(N, tc, v) {
    const s = rod.userData.scr, b = curB(), q = st.pts[st.last];
    if (N === undefined && q) { N = q[2]; tc = q[3]; v = vOf(q[2], q[3]); }
    s.set(N === undefined ? ["эргэлт —", `b = ${nf(b, 1)} м`, `h = ${nf(dmeas(b), 2)} м`] : [`N = ${N}`, `t = ${tc} с`, `v = ${nf(v, 3)} м/с`]);
  }
  const unsafe = (b) => P.eq === "wade" && dep(b) * vs(b) * R.m / (R.m + 1) > 1.0;
  function measure(vi, quiet) {
    const b = bAt(vi), d = dmeas(b), tc = +P.tc, frs = METH[P.meth];
    if (d < 0.08) { if (!quiet) X.note("Энэ босоонд гүн хэт бага (< 8 см) — эргүүлэг багтахгүй", true); return 0; }
    if (unsafe(b)) { if (!quiet) { st.unsafe++; X.note(`Аюултай: h·v ≈ ${nf(dep(b) * vs(b), 2)} м²/с > 1.0 — хөлөөр гарч хэмжихгүй, «Гүүрээс (утсаар)» сонгоно уу`, true); } return -1; }
    const out = [];
    for (const fr of frs) {
      const rep = st.pts.filter((q) => q[0] === b && q[1] === fr).length, r = rx(hash(st.seed, "pt", Math.round(b * 100), Math.round(fr * 100), tc, rep)), v = vAt(b, 1 - fr) * (1 + r.g() * 0.3 / Math.sqrt(tc));
      const N = v < V0 ? 0 : Math.max(0, Math.round((v - MA) / MB * tc + r() - 0.5)); st.pts.push([b, fr, N, tc]); if (st.pts.length > 160) st.pts.shift(); st.last = st.pts.length - 1;
      X.row([vi, nf(b, 2), nf(d, 2), FRN(fr), nf(fr * d, 2), N, tc, nf(N / tc, 3), nf(vOf(N, tc), 3)]); out.push({ fr, N, tc });
    }
    return out;
  }
  function animate(b, list) { anim = { b, list, k: 0, t: 0 }; }
  function refresh() { drawIso(); chart(); board(); screen(); }
  function score() {
    const Q = st.q, c1 = Q.some((q) => q[1] >= 8), best = Q.reduce((a, q) => Math.min(a, Math.abs(q[6])), Infinity), c2 = best <= 5, c3 = new Set(Q.map((q) => q[0])).size >= 2;
    let fm = null; for (const b of new Set(st.pts.map((q) => q[0]))) { const f = fitM(b); if (f && new Set(st.pts.filter((q) => q[0] === b).map((q) => q[1])).size >= 4) { fm = f; break; } }
    const c4 = !!fm, c5 = Q.some((q) => q[5] > 0), c6 = st.unsafe === 0 && st.pts.length > 0, sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0);
    const l = Q[Q.length - 1], lf = [...Q].reverse().find((q) => q[5] > 0), lv = calc();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 8 ба түүнээс олон босоогоор Q тооцсон (20)<br>${ok(c2)} Зарцуулгын алдаа ≤ 5 % (20)` + (Q.length ? ` — хамгийн бага ${nf(best, 1)} %` : "") + "<br>" +
      `${ok(c3)} Хурд хэмжих 2 өөр аргаар (цэгийн тоо) Q-г харьцуулсан (20)<br>${ok(c4)} Нэг босоонд ≥ 4 гүнд хэмжиж хурдны профилийг тааруулсан (15)` + (fm ? ` — v ∝ η<sup>1/m</sup>, m = ${nf(fm.m,
        1)} (лавлах ≈ 6–7, «1/7 хууль»)` : "") + "<br>" +
      `${ok(c5)} Хөвүүрийн аргаар Q-г харьцуулсан (15)` + (lf ? ` — Q<sub>хөв</sub> = ${nf(lf[5],
        3)} м³/с (k = 0.85)` : "") + `<br>${ok(c6)} Аюулгүй ажиллагаа: h·v > 1 м²/с үед хөлөөр хэмжихийг оролдоогүй (10)` + (st.unsafe ? ` — ${st.unsafe} удаа` : "") + "<br>" +
      `Жинхэнэ (загварын) Q = ${nf(R.Q, 3)} м³/с, ω = ${nf(R.A, 2)} м²` + (l ? `; сүүлийн тооцоо ${nf(l[3], 3)} м³/с (${MS[l[0]]}, ${l[1]} босоо, алдаа ${nf(l[6], 1)} %), дунд хэсгийн арга ${nf(l[4], 3)} м³/с` : "") +
      (lv && Number.isFinite(lv.vsm) ? `. Хөвүүрийн коэффициент (хэмжсэнээр) k = V/v<sub>гад</sub> = ${nf(lv.Qm / lv.A / lv.vsm, 2)} (лавлах 0.8–0.9).` : "."));
    X.step(5);
  }
  return {
    title: "Голын урсац: гидрометрийн эргүүлэг, хэсэг-хурдны арга",
    goal: "Голын хэмжилтийн огтлолд <b>гидрометрийн эргүүлэг</b>-ийг босоо бүрт 0.2d, 0.6d, 0.8d гүнд байрлуулж эргэлт тоолон <b>хурд</b> хэмжих; босоо дундаж хурд, хурдны " +
      "<b>профиль</b>-ыг байгуулах; <b>хэсэг-хурдны аргаар</b> зарцуулга Q (м³/с)-г тооцож, цэгийн тоо, босоо тоо, хөвүүрийн аргын нарийвчлалыг жинхэнэ утгатай харьцуулах.",
    kit: ["Гидрометрийн эргүүлэг (сэнстэй), v = 0.0153 + 0.2565·n м/с (сургалтын утга)", "Хэмжих штанг (хөлөөр) / гүүр, жинтэй утас", "Импульс тоологч, секундомер", "Хэмжих олс (2 м тэмдэгтэй)",
      "Хөвүүр, 20 м суурь шугам", "Тооцооны самбар"],
    theory: "<b>Эргүүлэг:</b> сэнсний эргэлтийн давтамж n = N/t (эрг/с) → v = a + b·n (шалгалт тохируулгын тэгшитгэл; v < 0.03 м/с үед эргэхгүй). Пульсацийн алдаа ≈ 0.3/√t.<br>" +
      "<b>Босоо дундаж хурд:</b> 1 цэг — v̄ = v<sub>0.6</sub>; 2 цэг — (v<sub>0.2</sub> + v<sub>0.8</sub>)/2; " +
      "3 цэг — (v<sub>0.2</sub> + 2v<sub>0.6</sub> + v<sub>0.8</sub>)/4; " +
      "5 цэг — (v<sub>гад</sub> + 3v<sub>0.2</sub> + 3v<sub>0.6</sub> + 2v<sub>0.8</sub> + v<sub>ёр</sub>)/10. " +
      "Хурд ёроолоос дээш зэрэгт хуулиар өснө: v(η) ∝ η<sup>1/m</sup> (η — ёроолоос харьцангуй өндөр, m ≈ 6–7).<br>" +
      "<b>Хэсэг-хурдны арга (дундаж хэсгийн):</b> хоёр зэргэлдээ босооны хооронд q<sub>i</sub> = (v̄<sub>i</sub> + v̄<sub>i+1</sub>)/2 · (h<sub>i</sub> + h<sub>i+1</sub>)/2 " +
      "· (b<sub>i+1</sub> − b<sub>i</sub>), эрэгт v = h = 0; Q = Σq<sub>i</sub>. " +
      "<b>Дунд хэсгийн арга:</b> q<sub>i</sub> = v̄<sub>i</sub>·h<sub>i</sub>·(b<sub>i+1</sub> − b<sub>i−1</sub>)/2.<br><b>Хөвүүр:</b> v<sub>гад</sub> = L/t, Q ≈ k·v̄<sub>гад</sub>·ω, k ≈ 0.85.",
    safety: "Хөлөөр гарч хэмжихийг зөвхөн <b>h·v ≤ 1.0 м²/с</b> үед, аврах хантааз, бүс, олстой, 2 хүнтэй хийнэ; урсгалын эсрэг хажуугаар зогсож, штангийг урсгалын доод талд барина. " +
      "Гүн, хурдан урсгалд гүүр, тросон замаас жинтэй утсаар хэмжинэ. Үер, мөс, хог урсаж байвал хэмжилтийг зогсооно.",
    steps: ["Хэмжих аргыг (хөлөөр / гүүрээс) сонгож, огтлол, изотахыг (урд нүүр) ажиглана.", "Босоо тоо, цэгийн тоо, тоолох хугацааг сонгоод «Босоо хэмжих» (эсвэл «Бүх босоог хэмжих»).",
      "Нэг босоонд 5 цэгээр хэмжиж хурдны профилийг (график) байгуулна.", "«Q тооцох» — хэсэг-хурдны аргаар зарцуулга, хөндлөн огтлолын талбай.",
      "Цэгийн тоо, босоо тоог өөрчилж, хөвүүрийн аргатай харьцуулна.", "«Дүгнэлт» — оноо ба жинхэнэ утгатай харьцуулалт."],
    params: [
      { k: "eq", n: "Хэмжих арга", opts: [["wade", "Штангаар — хөлөөр гарч"], ["bridge", "Гүүрээс — жинтэй утсаар"]], v: "wade" },
      { k: "meth", n: "Босоо дахь цэг", opts: MK.map((m) => [m, MN[m]]), v: "2" },
      { k: "nv", n: "Босооны тоо", opts: [[5, "5"], [8, "8"], [12, "12"], [16, "16"], [20, "20"]], v: 12 },
      { k: "vi", n: "Одоогийн босоо №", min: 1, max: 20, step: 1, v: 1 },
      { k: "tc", n: "Тоолох хугацаа", opts: [[30, "30 с"], [60, "60 с"], [100, "100 с"]], v: 60 },
    ],
    actions: [{ k: "meas", n: "Босоо хэмжих", icon: "play", pri: true }, { k: "all", n: "Бүх босоог хэмжих", icon: "bolt" }, { k: "float", n: "Хөвүүр хаях", icon: "drop" },
      { k: "calc", n: "Q тооцох", icon: "calc" }, { k: "wipe", n: "Хэмжилт арилгах", icon: "x" }, { k: "new", n: "Шинэ огтлол", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хурд v, м/с", y: "Ёроолоос өндөр, м", type: "both", series: [{ n: "Хэмжсэн цэг", c: "#dc2626" }, { n: "Зэрэгт хууль (тааруулга)", c: "#2563eb" }, { n: "Босоо дундаж хурд", c: "#16a34a" }] },
    cols: ["Босоо", "b, м", "h, м", "Цэг", "Гүн, м", "N, эрг", "t, с", "n, эрг/с", "v, м/с"],
    view: K.view({ w: 13.4, h: 9.6, target: [0, SM ? 4.4 : 3.3, -0.6], dir: [0, 0.4, 1] }),
    reset() { st.seed = seed0(); st.pts = []; st.fl = []; st.q = []; st.unsafe = 0; st.last = -1; PR = null; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "vi" || k === "nv") { place(curB(), 0.6); refresh(); X.step(0); } else if (k === "eq") { place(curB(), 0.6); X.step(0); } else if (k === "meth" || k === "tc") X.step(1);
    },
    onAction(k) {
      if (k === "meas") { const vi = curV(), o = measure(vi); if (!o || o === -1) { refresh(); return; } animate(bAt(vi), o); if (o.length >= 4) X.step(2); X.step(1);
        if (vi < nv()) X.setParam("vi", vi + 1); X.note(`Босоо ${vi}: ${o.map((q) => FRN(q.fr) + " " + nf(vOf(q.N, q.tc), 2)).join(", ")} м/с`); refresh(); }
      else if (k === "all") { let n = 0, sk = 0; for (let i = 1; i <= nv(); i++) { const o = measure(i, true); if (o === -1) sk++; else if (o) n++; } X.step(1);
        X.note(sk ? `${n} босоо хэмжив; ${sk} босоонд хөлөөр гарах аюултай тул алгасав — гүүрээс хэмжинэ үү` : `${n} босоо хэмжив (${MS[P.meth]}, ${P.tc} с)`, sk > 0); refresh(); }
      else if (k === "float") { const b = curB(), rep = st.fl.filter((f) => f[0] === b).length, r = rx(hash(st.seed, "fl", Math.round(b * 100), rep)), v = vAt(b, 1) * 0.97;
        if (v < 0.05) { X.note("Энэ цэгт урсгал хэт сул — хөвүүр бараг хөдлөхгүй", true); return; } const t = +(LB / v + 0.25 * r.g()).toFixed(1);
        st.fl.push([b, t]); if (st.fl.length > 30) st.fl.shift(); fan = { b, t: 0, v }; X.row([curV(), nf(b, 2), nf(dmeas(b), 2), "хөвүүр", "0", "—", t, "—", nf(LB / t, 3)]);
        X.note(`Хөвүүр ${LB} м-ийг ${nf(t, 1)} с-д туулав → v<sub>гад</sub> = ${nf(LB / t, 2)} м/с`.replace(/<\/?sub>/g, "")); X.step(4); }
      else if (k === "calc") { const r = calc(); if (!r) { X.note("Q тооцоход дор хаяж 3 босоонд хурд хэмжинэ үү", true); return; }
        st.q.push([r.m, r.n, +P.tc, +r.Qm.toFixed(5), +r.Qd.toFixed(5), Number.isFinite(r.Qf) ? +r.Qf.toFixed(5) : 0, +r.err.toFixed(3)]); if (st.q.length > 30) st.q.shift();
        X.note(`Q = ${nf(r.Qm, 3)} м³/с (дундаж хэсгийн), ${nf(r.Qd, 3)} м³/с (дунд хэсгийн)` + (Number.isFinite(r.Qf) ? `, хөвүүр ${nf(r.Qf, 3)} м³/с` : "")); X.step(3); if (st.q.length >= 2) X.step(4); board(); }
      else if (k === "wipe") { st.pts = []; st.fl = []; st.last = -1; X.clearRows(); X.setParam("vi", 1); place(curB(), 0.6); refresh(); X.note("Хэмжилтийг арилгав — огтлол хэвээр"); }
      else if (k === "new") { st.seed = seed0(); st.pts = []; st.fl = []; st.q = []; st.unsafe = 0; st.last = -1; PR = null; X.clearRows(); X.setParam("vi", 1); build(); X.note("Шинэ хэмжилтийн огтлол (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!R) return;
      for (let i = 0; i < pp.length; i++) { const p = pp[i], d = dep(p.b); p.z += vAt(p.b, p.e) * 1.6 * dt; if (p.z > Z1 - 0.04) spawn(p, i); PT.set(i, xs(p.b), Y0 - (1 - p.e) * d * VS + 0.01, p.z); } PT.flush();
      if (anim) { const it = anim.list[anim.k]; anim.t += dt; const mt = rod.userData.mt, y1 = Y0 - it.fr * dep(anim.b) * VS;
        if (anim.t < 0.35) { mt.position.y = lerp(mt.position.y, y1, 0.25); spin = 0; } else { mt.position.y = y1; spin = it.N / it.tc; screen(Math.round(it.N * clamp((anim.t - 0.35) / 0.55, 0, 1)), it.tc, vOf(it.N,
          it.tc)); }
        if (anim.t > 0.9) { anim.t = 0; anim.k++; if (anim.k >= anim.list.length) { anim = null; spin = 0; screen(); } } }
      pr.rotation.z += spin * 2.2 * dt * Math.PI;
      if (fan) { fan.t += dt; const z = Z0 + 0.3 + fan.v * 1.6 * fan.t; flt.visible = z < Z1 - 0.1; flt.position.set(xs(fan.b), Y0 + 0.03, z); if (!flt.visible) fan = null; }
    },
    read: () => { const b = R ? curB() : 0, l = st.q[st.q.length - 1], q = st.pts[st.last];
      return [["Голын өргөн (усны тольт)", nf(R?.B, 0), "м"], ["Одоогийн босоо", R ? `${curV()}/${nv()} · b = ${nf(b, 2)} м` : "—"], ["Гүн (одоогийн босоо)", nf(R ? dmeas(b) : NaN, 2), "м"],
        ["Сүүлийн хэмжилт", q ? `${FRN(q[1])}: N = ${q[2]} → ${nf(vOf(q[2], q[3]), 3)}` : "—", q ? "м/с" : ""], ["Хэмжсэн босоо", String(new Set(st.pts.map((p) => p[0])).size)],
        ["Q (дундаж хэсгийн арга)", nf(l?.[3], 3), "м³/с"], ["Q (дунд хэсгийн арга)", nf(l?.[4], 3), "м³/с"], ["Q (хөвүүр, k = 0.85)", l && l[5] > 0 ? nf(l[5], 3) : "—", "м³/с"]]; },
    busy: () => !!(anim || fan),
    snap: () => pack({ seed: st.seed, pts: st.pts, fl: st.fl, q: st.q, unsafe: st.unsafe, last: st.last }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.pts = arr(s.pts, 160).filter((q) => Array.isArray(q) && q.length >= 4).map((q) => [num(q[0], 0, 40, 0), oneOf(q[1], FRS, 0.6), Math.round(num(q[2], 0, 1e5, 0)), oneOf(q[3], [30, 60, 100], 60)]);
      st.fl = arr(s.fl, 30).filter((q) => Array.isArray(q) && q.length >= 2).map((q) => [num(q[0], 0, 40, 0), num(q[1], 0.5, 1e4, 20)]);
      st.q = arr(s.q, 30).filter((q) => Array.isArray(q) && q.length >= 7).map((q) => [oneOf(String(q[0]), MK, "2"), Math.round(num(q[1], 0, 100, 0)), oneOf(q[2], [30, 60, 100], 60), num(q[3], 0, 1e4, 0),
        num(q[4], 0, 1e4, 0), num(q[5], 0, 1e4, 0), num(q[6], -1e4, 1e4, 0)]);
      st.unsafe = Math.round(num(s.unsafe, 0, 1e4, 0)); st.last = Math.round(num(s.last, -1, st.pts.length - 1, -1)); anim = null; fan = null; if (flt) flt.visible = false;
      if (sd !== st.seed) { st.seed = sd; PR = null; build(); } else { place(curB(), 0.6); refresh(); }
    },
  };
};

/* ======================= net — голын сүлжээ: Стралер, Хортоны хуулиуд, хэв маяг ======================= */
const PAT = ["dend", "trel", "rad", "par", "rect"], PATN = { dend: "Модлог (дендрит)", trel: "Торлог", rad: "Радиал (цацраг)", par: "Зэрэгцээ", rect: "Тэгш өнцөгт" };
// хэв маяг бүрийн DEM (м): модлог — нэгэн төрлийн чулуулаг; торлог — атираат давхаргын зэрэгцээ нуруу + хөндлөн хагалсан гол; радиал — галт уулын конус;
// зэрэгцээ — эгц жигд налуу; тэгш өнцөгт — хоёр чиглэлийн ан цавын хонхор
function demNet(seed, pat, n, cell) {
  const N2 = GK.noise(hash(seed, pat)), R = rx(hash(seed, pat, 1)), g = grid(n, n, 0, cell), O5 = { oct: 5 }, O3 = { oct: 3 }, ph = R() * 6.283, xc = 0.42 + 0.16 * R();
  const jx = Array.from({ length: 7 }, (_, q) => (q + 0.5) / 7 + (R() - 0.5) * 0.05), jy = Array.from({ length: 7 }, (_, q) => (q + 0.5) / 7 + (R() - 0.5) * 0.05), fl = R() < 0.5;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x0 = i / (n - 1), y = j / (n - 1), x = fl ? 1 - x0 : x0; let z;
    if (pat === "dend") z = 260 * (1 - y) + 160 * N2.fbm(x * 3.2 + 0.5 * N2.fbm(x * 2, y * 2, O3), y * 3.2, O5) + 50 * Math.abs(x - 0.5);
    else if (pat === "trel") { const rg = Math.pow(Math.abs(Math.sin(Math.PI * (y * 5.5 + 0.25 + 0.08 * N2.n2(x * 2, 1)))), 0.7), gap = 1 - 0.92 * Math.exp(-(((x - xc - 0.04 * Math.sin(y * 7 + ph)) / 0.07) ** 2));
      z = 170 * rg * gap + 130 * Math.abs(x - xc) + 130 * (1 - y) + 12 * N2.fbm(x * 9, y * 9, O3); }
    else if (pat === "rad") { const r = Math.hypot(x - 0.5 - 0.05 * Math.sin(ph), y - 0.5 - 0.05 * Math.cos(ph)); z = 560 * Math.pow(Math.max(0, 1 - r / 0.74), 1.35) + 34 * N2.fbm(x * 7, y * 7, O5) * (0.4 + r); }
    else if (pat === "par") z = 430 * (1 - y) + 28 * N2.fbm(x * 9, y * 1.6, O5) + 9 * N2.fbm(x * 20, y * 20, O3);
    else { let dx = 1, dy = 1; for (const a of jx) dx = Math.min(dx, Math.abs(x - a)); for (const b of jy) dy = Math.min(dy, Math.abs(y - b));
      z = 140 * (1 - y) + 60 * (1 - x) + 50 * N2.fbm(x * 4, y * 4, O3) - 50 * Math.exp(-((dx / 0.02) ** 2)) - 50 * Math.exp(-((dy / 0.02) ** 2)); }
    g.a[j * n + i] = 1000 + z;
  }
  return g;
}
// Стралерын эрэмбэ бүрийн сегментийн тоо, дундаж урт (км), дундаж ай сав (км²); нийт урт (км)
function hortonStat(H, mask, ord, w, h, cell) {
  const S = [], CA = cell * cell / 1e6; let Lt = 0, mo = 0;
  for (let k = 0; k < mask.length; k++) {
    if (!mask[k]) continue; const o = ord[k]; if (o < 1) continue; mo = Math.max(mo, o); const z = S[o] ||= { n: 0, L: 0, A: 0, e: 0 };
    if (!upN(H, w, h, k, mask).some((u) => ord[u] === o)) z.n++;
    const d = H.dir[k]; let ex = true, l = 0;
    if (d >= 0) { const i2 = k % w + D8[d][0], j2 = ((k / w) | 0) + D8[d][1]; if (i2 >= 0 && j2 >= 0 && i2 < w && j2 < h) { const t = j2 * w + i2; l = (D8[d][0] && D8[d][1] ? Math.SQRT2 : 1) * cell / 1000;
      if (mask[t] && ord[t] === o) ex = false; } }
    z.L += l; Lt += l; if (ex) { z.A += H.A.a[k] * CA; z.e++; }
  }
  const rows = []; for (let o = 1; o <= mo; o++) { const z = S[o]; if (z && z.n) rows.push({ o, n: z.n, Lm: z.L / z.n, Am: z.e ? z.A / z.e : NaN }); }
  const fN = lsq(rows.map((r) => r.o), rows.map((r) => Math.log10(r.n))), fL = lsq(rows.map((r) => r.o), rows.map((r) => Math.log10(r.Lm))), Ar = rows.filter((r) => r.Am > 0);
  const fA = lsq(Ar.map((r) => r.o), Ar.map((r) => Math.log10(r.Am))), At = w * h * CA;
  return { rows, mo, Lt, At, D: Lt / At, Fs: rows.reduce((a, r) => a + r.n, 0) / At, Rb: rows.length >= 3 ? 10 ** -fN.b : NaN, RL: rows.length >= 3 ? 10 ** fL.b : NaN, RA: Ar.length >= 3 ? 10 ** fA.b : NaN,
    r2: rows.length >= 3 ? fN.r2 : NaN, fN, fL, fA };
}
// жишиг бүдүүвч (самбар): хэв маяг бүрийн голын шугам
function sketch(c, pat, x, y, s, col) {
  c.save(); c.translate(x, y); c.strokeStyle = col; c.lineCap = c.lineJoin = "round"; const L = (a, b, d, e, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(a * s, b * s); c.lineTo(d * s, e * s); c.stroke(); };
  if (pat === "dend") { const br = (x0, y0, a, l, w, k) => { const x1 = x0 + Math.sin(a) * l, y1 = y0 - Math.cos(a) * l; L(x0, y0, x1, y1, w); if (k) { br(x1, y1, a - 0.55, l * 0.72, w * 0.7, k - 1); br(x1, y1, a + 0.5,
    l * 0.68, w * 0.7, k - 1); } };
    br(0.5, 0.97, 0, 0.3, 5, 4); }
  else if (pat === "trel") { L(0.5, 0.03, 0.5, 0.97, 5); for (let q = 0; q < 5; q++) { const yy = 0.12 + q * 0.19; L(0.06, yy, 0.5, yy, 3); L(0.94, yy + 0.04, 0.5, yy + 0.04, 3); for (let t = 0; t < 4;
    t++) { const xx = 0.1 + t * 0.1; L(xx, yy - 0.06, xx, yy, 1.5); L(1 - xx, yy + 0.1, 1 - xx, yy + 0.04, 1.5); } } }
  else if (pat === "rad") { for (let q = 0; q < 10; q++) { const a = q / 10 * Math.PI * 2 + 0.2, ca = Math.cos(a), sa = Math.sin(a); L(0.5 + ca * 0.12, 0.5 + sa * 0.12, 0.5 + ca * 0.47, 0.5 + sa * 0.47, 3);
    L(0.5 + ca * 0.32, 0.5 + sa * 0.32, 0.5 + Math.cos(a + 0.3) * 0.44, 0.5 + Math.sin(a + 0.3) * 0.44, 1.5); } c.fillStyle = col; c.beginPath(); c.arc(0.5 * s, 0.5 * s, 0.05 * s, 0, 7); c.fill(); }
  else if (pat === "par") { for (let q = 0; q < 7; q++) { const xx = 0.1 + q * 0.13; c.lineWidth = 3; c.beginPath(); c.moveTo(xx * s, 0.04 * s); c.quadraticCurveTo((xx + 0.03) * s, 0.5 * s,
    (0.5 + (xx - 0.5) * 0.35) * s, 0.96 * s); c.stroke(); } }
  else { c.lineWidth = 3; for (const p of [[[0.1, 0.05], [0.1, 0.35], [0.4, 0.35], [0.4, 0.7], [0.7, 0.7], [0.7, 0.95]], [[0.9, 0.08], [0.9, 0.35], [0.4, 0.35]], [[0.15, 0.7], [0.4, 0.7]], [[0.65, 0.1], [0.65, 0.35]],
    [[0.95, 0.55], [0.7, 0.55], [0.7, 0.7]], [[0.25, 0.9], [0.25, 0.7]]]) { c.beginPath(); p.forEach(([a, b], q) => (q ? c.lineTo(a * s, b * s) : c.moveTo(a * s, b * s))); c.stroke(); } }
  c.restore();
}
M.net = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), N = G.low ? 97 : 121, CELL = 6000 / (N - 1), SITES = ["A", "B", "C", "D"];
  const st = { seed: seed0(), ans: {}, log: [] };
  let TT = null, g = null, H = null, mask = null, ord = null, hs = null, net = null, pats = [];
  const bd = G.board(1024, 760, { w: 7.2, at: [4.4, 0, -0.9], tilt: -0.3, title: "Голын сүлжээний хэв маягийн жишиг ба Хортоны хүснэгт" });
  const site = () => SITES.indexOf(P.site), truth = () => pats[Math.max(0, site())];
  function build() {
    const r = rx(hash(st.seed, "pat")); pats = r.shuffle(PAT.slice()).slice(0, 4);
    g = demNet(hash(st.seed, "site", site()), truth(), N, CELL);
    if (!TT) { const s0 = gstats(g); TT = G.terrain(g, { size: 7.2, hx: 2.4, at: [-3.7, 0, 0.3], color: hyp(s0.min, s0.max - s0.min), tag: "Судлах талбайн 3D загвар (6 × 6 км, сургалтын загвар)" });
      TT.g.updateMatrixWorld(true); net = rods(K, TT, 6000, 0.03); }
    else { const s0 = gstats(g); TT.set(g, { rebase: true }); TT.recolor(hyp(s0.min, s0.max - s0.min)); }
    analyze();
  }
  function analyze() {
    const w = g.w, h = g.h; H = hydro(g); mask = streams(H.A, Math.max(4, Math.round(+P.thr * 1e6 / (CELL * CELL)))); ord = strahler(H.dir, mask, H.F); hs = hortonStat(H, mask, ord, w, h, CELL);
    const list = []; for (let k = 0; k < mask.length; k++) { if (!mask[k]) continue; const d = H.dir[k]; if (d < 0) continue; const i = k % w, j = (k / w) | 0, i2 = i + D8[d][0], j2 = j + D8[d][1];
      if (i2 < 0 || j2 < 0 || i2 >= w || j2 >= h) continue; const o = Math.max(1, ord[k]); list.push([i, j, i2, j2, 0.008 + 0.007 * o, OCOL[Math.min(6, o - 1)]]); }
    net.set(list); chart(); board(); legend();
  }
  function chart() {
    const R0 = hs.rows, fl = (f, o) => +(10 ** (f.a + f.b * o)).toPrecision(4), ok3 = R0.length >= 3, os = [R0[0]?.o ?? 1, R0[R0.length - 1]?.o ?? 1];
    X.plotSet(0, R0.map((r) => [r.o, r.n])); X.plotSet(1, R0.map((r) => [r.o, +r.Lm.toPrecision(4)])); X.plotSet(2, R0.filter((r) => r.Am > 0).map((r) => [r.o, +r.Am.toPrecision(4)]));
    X.plotSet(3, ok3 ? os.map((o) => [o, fl(hs.fN, o)]) : []); X.plotSet(4, ok3 ? os.map((o) => [o, fl(hs.fL, o)]) : []);
  }
  function legend() { const c = ovClear(ov); ov.title(SM ? `Эрэмбэ (Ω = ${hs.mo})` : `Стралерын эрэмбэ · талбай ${P.site}, Ω = ${hs.mo}`); swatches(c, ov.W, ov.H, Array.from({ length: Math.max(1, hs.mo) }, (_,
    q) => [String(q + 1), OCOL[Math.min(6, q)]])); }
  function board() {
    const c = bd.ctx, cw = bd.cw, ch = bd.ch, a = st.ans[P.site]; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, cw, ch);
    c.fillStyle = "#0f172a"; c.font = FNT(30, 800); c.textAlign = "left"; c.textBaseline = "top"; c.fillText("Голын сүлжээний хэв маяг (жишиг)", 24, 16);
    PAT.forEach((p, q) => { const x = 18 + q * 200, y = 64, s = 176, sel = P.guess === p, tr = a && a.length && truth() === p;
      c.fillStyle = tr ? "#dcfce7" : sel ? "#dbeafe" : "#ffffff"; c.fillRect(x, y, s + 10, s + 50); c.strokeStyle = tr ? "#16a34a" : sel ? "#2563eb" : "#cbd5e1"; c.lineWidth = tr || sel ? 4 : 2; c.strokeRect(x, y,
        s + 10, s + 50);
      sketch(c, p, x + 5, y + 5, s, "#1d4ed8"); c.fillStyle = "#0f172a"; c.font = FNT(21, 700); c.textAlign = "center"; c.fillText(textFit(c, PATN[p], s + 4), x + 5 + s / 2, y + s + 14); });
    c.textAlign = "left"; c.font = FNT(25, 800); c.fillStyle = "#0f172a"; c.fillText(`Талбай ${P.site} · босго ${nf(+P.thr, 2)} км² · Ω = ${hs.mo}`, 24, 312);
    const cols = [24, 130, 260, 430, 620], hd = ["ω", "N", "L̄, км", "Ā, км²", "N_ω/N_ω+1"]; c.font = FNT(22, 800); c.fillStyle = "#475569"; hd.forEach((t, q) => c.fillText(t, cols[q], 356));
    c.font = FNT(22, 600); c.fillStyle = "#0f172a";
    hs.rows.slice(0, 7).forEach((r, q) => { const y = 392 + q * 36, nx = hs.rows[q + 1]; [String(r.o), String(r.n), nf(r.Lm, 2), nf(r.Am, 2), nx ? nf(r.n / nx.n, 2) : "—"].forEach((t, k) => c.fillText(t, cols[k], y));
      });
    c.font = FNT(24, 800); c.fillStyle = "#1e3a8a"; const yy = 392 + Math.min(7, hs.rows.length) * 36 + 16;
    c.fillText(`R_b = ${nf(hs.Rb, 2)} · R_L = ${nf(hs.RL, 2)} · R_A = ${nf(hs.RA, 2)} · R²(N) = ${nf(hs.r2, 3)}`, 24, yy);
    c.fillText(`D = ${nf(hs.D, 2)} км/км² · F = ${nf(hs.Fs, 2)} гол/км²`, 24, yy + 36);
    c.fillStyle = a && a.length ? (a[0] ? "#15803d" : "#b91c1c") : "#64748b"; c.font = FNT(23, 700);
    c.fillText(a && a.length ? `Таны хариу: ${PATN[a[1]] || "—"} — ${a[0] ? "зөв" : "буруу"}; жинхэнэ: ${PATN[truth()]}` : "Хэв маягийг сонгоод «Хэв маяг шалгах»", 24, Math.min(ch - 34, yy + 78)); bd.dirty();
  }
  function rec() {
    const r = hs; if (r.rows.length < 3) { X.note("Хортоны шинжилгээнд ≥ 3 эрэмбэ хэрэгтэй — босгыг багасгана уу", true); return; }
    X.row([P.site, nf(+P.thr, 2), r.mo, r.rows.map((q) => q.n).join(" / "), nf(r.Rb, 2), nf(r.RL, 2), nf(r.r2, 3), nf(r.D, 2)]);
    st.log.push([P.site, +P.thr, r.mo, +r.Rb.toFixed(4), +r.RL.toFixed(4), +r.r2.toFixed(4), +r.D.toFixed(4), PAT.indexOf(truth())]); if (st.log.length > 40) st.log.shift();
    X.step(2); if (new Set(st.log.filter((q) => q[0] === P.site).map((q) => q[1])).size >= 2) X.step(3); X.note(`Бүртгэв: R_b = ${nf(r.Rb, 2)}, R_L = ${nf(r.RL, 2)}, D = ${nf(r.D, 2)} км/км²`);
  }
  function guess() {
    if (!PAT.includes(P.guess)) { X.note("Эхлээд «Таны дүгнэлт: хэв маяг»-аас сонгоно уу", true); return; }
    const a = st.ans[P.site] ||= [], good = P.guess === truth(); if (!a.length) { a[0] = good ? 1 : 0; a[1] = P.guess; } else { a[1] = P.guess; a[2] = good ? 1 : 0; }
    X.note(good ? `✓ Зөв — талбай ${P.site}: ${PATN[truth()]}` : `✗ Буруу — талбай ${P.site} нь ${PATN[truth()]} хэв маягтай`, !good); X.step(4); board();
  }
  function score() {
    const fa = SITES.filter((s) => st.ans[s]?.[0] === 1).length, na = SITES.filter((s) => st.ans[s]).length, L0 = st.log, ss = new Set(L0.map((q) => q[0]));
    const c2 = ss.size >= 3, c3 = L0.some((q) => q[5] >= 0.9), th = {}; for (const q of L0) (th[q[0]] ||= new Set()).add(q[1]); const c4 = Object.values(th).some((v) => v.size >= 2);
    const c5 = new Set(L0.map((q) => q[7])).size >= 2, sc = fa * 10 + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0);
    const by = {}; for (const q of L0) by[q[7]] = q; const cmp = Object.entries(by).map(([p, q]) => `${PATN[PAT[p]]}: R<sub>b</sub> = ${nf(q[3], 2)}, D = ${nf(q[6], 2)}`).join("; ");
    let thT = ""; for (const [s0, v] of Object.entries(th)) if (v.size >= 2) { const q = L0.filter((r) => r[0] === s0).sort((a, b) => a[1] - b[1]), lo = q[0], hi = q[q.length - 1];
      thT = ` — талбай ${s0}: босго ${nf(lo[1], 2)} → ${nf(hi[1], 2)} км² үед D ${nf(lo[6], 2)} → ${nf(hi[6], 2)} км/км²`; break; }
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(fa === 4)} Хэв маягийг эхний оролдлогоор зөв таньсан: ${fa}/4 талбай (тус бүр 10; хариулсан ${na})<br>` +
      `${ok(c2)} ≥ 3 талбайд Хортоны шинжилгээ бүртгэсэн (20)<br>${ok(c3)} Сегментийн тооны хууль (log N ~ ω) R² ≥ 0.9 (15)<br>${ok(c4)} Нэг талбайг 2 өөр босгоор харьцуулсан (15)${thT}<br>` +
      `${ok(c5)} 2 ба түүнээс олон хэв маягийн R<sub>b</sub>-г харьцуулсан (10)${cmp ? " — " + cmp : ""}<br>` +
      "Лавлах (Хортон, Стралер): байгалийн сүлжээнд R<sub>b</sub> ≈ 3–5, R<sub>L</sub> ≈ 1.5–3.5; R<sub>b</sub> их (> 5) — сунасан, торлог/зэрэгцээ сав газар. Сүлжээний нягт D нь босго (зургийн масштаб)-оос хамаарна.");
    X.step(5);
  }
  return {
    title: "Голын сүлжээ: Стралерын эрэмбэ, Хортоны хуулиуд, хэв маяг",
    goal: "Дөрвөн судлах талбайн DEM-ээс голын сүлжээг ялгаж <b>Стралерын эрэмбэ</b>-ээр ангилах; эрэмбэ бүрийн сегментийн тоо, дундаж урт, ай савыг тоолж <b>Хортоны хуулиуд</b>-ыг " +
      "(log N, log L̄ ~ ω) шалгах, <b>салаалах харьцаа R<sub>b</sub></b>, <b>сүлжээний нягт D</b>-г тооцох; сүлжээний <b>хэв маяг</b>-ийг (модлог, торлог, радиал …) таньж геологийн нөхцөлтэй холбох.",
    kit: ["4 судлах талбайн DEM 6 × 6 км (" + nf(CELL, 0) + " м нүд, сургалтын загвар)", "Урсгалын чиглэл, хуримтлал, голын босго", "Стралерын эрэмбэ (өнгөөр)", "Хортоны хүснэгт ба хагас логарифм график",
      "Хэв маягийн жишиг самбар"],
    theory: "<b>Стралер (1952):</b> эх салаа — 1-р эрэмбэ; ω эрэмбийн хоёр гол нийлбэл ω + 1, бага эрэмбийн цутгал эрэмбийг өсгөхгүй. Сав газрын эрэмбэ Ω — хамгийн их эрэмбэ.<br>" +
      "<b>Хортоны хуулиуд (1945):</b> сегментийн тоо N<sub>ω</sub> = R<sub>b</sub><sup>Ω−ω</sup> (log N ~ ω шулуун, налуу = −log R<sub>b</sub>); дундаж урт L̄<sub>ω</sub> = L̄<sub>1</sub>·R<sub>L</sub><sup>ω−1</sup>; " +
      "дундаж ай сав Ā<sub>ω</sub> ∝ R<sub>A</sub><sup>ω</sup>. <b>Салаалах харьцаа</b> R<sub>b</sub> = N<sub>ω</sub>/N<sub>ω+1</sub> ≈ 3–5.<br>" +
      "<b>Сүлжээний нягт</b> D = ΣL/F (км/км²), <b>давтамж</b> F<sub>s</sub> = ΣN/F. <b>Хэв маяг:</b> модлог — нэгэн төрлийн чулуулаг; торлог — атираат давхарга (зэрэгцээ нуруу, хөндлөн хагалсан гол); " +
      "радиал — конус (галт уул, өндөрлөг); зэрэгцээ — эгц жигд налуу; тэгш өнцөгт — хагарал, ан цавын тор.",
    safety: "Компьютерийн ажил. Сүлжээний үзүүлэлт нь голын эх үүсэх босго, DEM-ийн нарийвчлалаас хүчтэй хамаардаг тул харьцуулахдаа ижил босго, ижил масштабыг ашиглана; " +
      "хээрийн шалгалтгүйгээр түр урсацтай сайр, хуурай гуу, хүний гараар хийсэн сувгийг гол гэж бүү тооц.",
    steps: ["Талбай A-г сонгож 3D загвар дээрх голын сүлжээг (эрэмбийн өнгөөр) ажиглана.", "Голын босгыг тохируулж (Ω ≥ 3) Хортоны хүснэгт, хагас логарифм графикийг уншина.",
      "«Шинжилгээ бүртгэх» — R_b, R_L, D-г ≥ 3 талбайд бүртгэнэ.", "Нэг талбайг өөр босгоор дахин бүртгэж, нягт хэрхэн өөрчлөгдөхийг харна.",
      "Жишиг самбартай харьцуулж хэв маягийг сонгоод «Хэв маяг шалгах».", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "site", n: "Судлах талбай", opts: SITES.map((s) => [s, "Талбай " + s]), v: "A" },
      { k: "thr", n: "Голын эх үүсэх босго", u: "км²", min: 0.03, max: 0.6, step: 0.01, v: 0.08 },
      { k: "guess", n: "Таны дүгнэлт: хэв маяг", opts: [["none", "— сонгоогүй —"]].concat(PAT.map((p) => [p, PATN[p]])), v: "none" },
    ],
    actions: [{ k: "rec", n: "Шинжилгээ бүртгэх", icon: "rec", pri: true }, { k: "guess", n: "Хэв маяг шалгах", icon: "check" }, { k: "new", n: "Шинэ газар нутаг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт",
      icon: "check" }],
    chart: { x: "Стралерын эрэмбэ ω", y: "N, L̄ (км), Ā (км²) — лог", type: "both", logy: true, series: [{ n: "N — сегментийн тоо", c: "#dc2626" }, { n: "L̄ — дундаж урт, км", c: "#2563eb" },
      { n: "Ā — дундаж ай сав, км²", c: "#16a34a" }, { n: "log N-ийн шулуун", c: "#fca5a5" }, { n: "log L̄-ийн шулуун", c: "#93c5fd" }] },
    cols: ["Талбай", "Босго, км²", "Ω", "N₁ / N₂ / …", "R_b", "R_L", "R² (N)", "D, км/км²"],
    view: K.view({ w: 17, h: 8.6, target: [0.2, SM ? 2.4 : 1.4, 0], dir: [0, 0.9, 1] }),
    reset() { st.seed = seed0(); st.ans = {}; st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "site") { build(); X.step(0); } else if (k === "thr") { analyze(); X.step(1); } else if (k === "guess") board(); },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "guess") guess(); else if (k === "chk") score();
      else if (k === "new") { st.seed = seed0(); st.ans = {}; build(); X.note("Шинэ газар нутаг — 4 талбайн хэв маяг шинээр"); }
    },
    read: () => [["Судлах талбай", `${P.site} (${nf(hs?.At, 0)} км²)`], ["Сав газрын эрэмбэ Ω", String(hs?.mo ?? "—")], ["1-р эрэмбийн гол N₁", String(hs?.rows[0]?.n ?? "—")],
      ["Салаалах харьцаа R_b", nf(hs?.Rb, 2)], ["Уртын харьцаа R_L", nf(hs?.RL, 2)], ["Сүлжээний нягт D", nf(hs?.D, 2), "км/км²"], ["Голын давтамж", nf(hs?.Fs, 2), "гол/км²"],
      ["Хариулсан талбай", `${SITES.filter((s) => st.ans[s]).length}/4`]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, ans: st.ans, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, an = obj(s.ans);
      st.ans = {}; for (const q of SITES) { const a = an[q]; if (Array.isArray(a) && a.length >= 2) { const o = [a[0] ? 1 : 0, oneOf(a[1], PAT, "dend")]; if (a.length >= 3) o.push(a[2] ? 1 : 0); st.ans[q] = o; } }
      st.log = arr(s.log, 40).filter((q) => Array.isArray(q) && q.length >= 8).map((q) => [oneOf(q[0], SITES, "A"), num(q[1], 0.03, 0.6, 0.1), Math.round(num(q[2], 0, 20, 0)), num(q[3], 0, 100, 0),
        num(q[4], 0, 100, 0), num(q[5], 0, 1, 0), num(q[6], 0, 1000, 0), Math.round(num(q[7], 0, 4, 0))]);
      if (sd !== st.seed) { st.seed = sd; build(); } else board();
    },
  };
};

/* ======================= lake — нуур судлал: үүсэл, гүний зураг, температурын үечлэл ======================= */
const LT = ["tect", "glac", "volc", "oxbow"], LTN = { tect: "Тектоник (хотгор, грабен)", glac: "Мөстлөгийн (цирк, морений далан)", volc: "Галт уулын (тогоо)", oxbow: "Хуучин голдирол (тохой нуур)" };
const SEAS = ["win", "spr", "sum", "aut"], SEAN = { win: "Өвөл (мөсөн бүрхүүлтэй)", spr: "Хавар (мөс хайлсны дараа)", sum: "Зун", aut: "Намар" }, SEAS2 = { win: "өвөл", spr: "хавар", sum: "зун", aut: "намар" };
const SEAC = { win: "#0ea5e9", spr: "#16a34a", sum: "#dc2626", aut: "#d97706" }, ZL = 1500;
// нуурын хотгорын DEM ба жинхэнэ гүн (м): q < 1 — нуур; хэлбэр, эргийн налуу нь үүслийн төрлөөс
function demLake(seed, n, cell) {
  const r = rx(hash(seed, "lake")), t = LT[r.int(0, 3)], th = r() * Math.PI, Dm = t === "tect" ? 60 + 50 * r() : t === "glac" ? 20 + 25 * r() : t === "volc" ? 40 + 45 * r() : 2.5 + 3.5 * r();
  const N2 = GK.noise(hash(seed, "lk")), g = grid(n, n, 0, cell), dg = grid(n, n, 0, cell), ct = Math.cos(th), sn = Math.sin(th), O4 = { oct: 4 }, cx = 0.5 + (r() - 0.5) * 0.06, cy = 0.5 + (r() - 0.5) * 0.06;
  const a0 = r() * 6.283, sp = 3.9 + 0.9 * r(), RR = 0.27, e1 = [cx + RR * Math.cos(a0 - sp / 2), cy + RR * Math.sin(a0 - sp / 2)], e2 = [cx + RR * Math.cos(a0 + sp / 2), cy + RR * Math.sin(a0 + sp / 2)];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i / (n - 1), y = j / (n - 1), dx = x - cx, dy = y - cy, u = dx * ct + dy * sn, v = -dx * sn + dy * ct, nz = N2.fbm(x * 5, y * 5, O4), hl = 0.5 + 0.5 * N2.fbm(x * 3 + 7, y * 3, O4); let q, pf, ld;
    if (t === "tect") { q = Math.hypot(u / 0.4, v / (v > 0 ? 0.095 : 0.14)) * (1 + 0.1 * nz); pf = 1 - Math.pow(Math.min(q, 1), 5); ld = 340 * sstep(1, 2.4, q) + 60 * hl; }
    else if (t === "glac") { const ub = u / 0.38; q = Math.hypot(ub, v / (0.12 * (1 - 0.25 * clamp(ub, -1, 1)))) * (1 + 0.1 * nz); pf = (1 - q * q) * (0.78 + 0.22 * Math.cos(ub * 5.2)) * (1 - 0.65 * sstep(0.5, 0.95,
      ub));
      ld = 230 * sstep(1, 2.6, q) + 50 * hl + 28 * Math.exp(-(((ub - 1.08) / 0.1) ** 2)) * Math.exp(-((v / 0.2) ** 2)); }
    else if (t === "volc") { q = Math.hypot(dx, dy) / 0.21 * (1 + 0.05 * nz); pf = 1 - Math.pow(Math.min(q, 1), 4); ld = 130 * sstep(1, 1.22, q) * Math.exp(-((Math.max(0, q - 1.22) / 0.55) ** 2)) + 25 * hl; }
    else { const rr = Math.hypot(dx, dy), da = Math.abs(((Math.atan2(dy, dx) - a0 + 9 * Math.PI) % (2 * Math.PI)) - Math.PI), e = da < sp / 2 ? Math.abs(rr - RR) : Math.min(Math.hypot(x - e1[0], y - e1[1]),
      Math.hypot(x - e2[0], y - e2[1]));
      q = e / 0.026 * (1 + 0.15 * nz); pf = 1 - q * q; ld = 1.6 + 2.4 * hl + 3 * sstep(1, 6, q); }
    const d = q < 1 ? Dm * Math.max(0, pf) : 0, k = j * n + i; dg.a[k] = d > 0.15 ? d : 0; g.a[k] = d > 0.15 ? ZL - d : ZL + 0.4 + ld;
  }
  return { g, dg, t, Dm };
}
function boat(X) {
  const g = new T.Group(), add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  add(X.rbox(0.5, 0.1, 0.2, 0.04, "#f8fafc"), 0, -0.02, 0); add(X.box(0.16, 0.12, 0.15, "#1e40af"), -0.04, 0.08, 0); add(X.box(0.05, 0.15, 0.05, "#111827"), -0.27, -0.03, 0);
  add(X.cyl(0.008, 0.008, 0.22, "#94a3b8"), 0.14, 0.08, 0.06); add(X.box(0.06, 0.05, 0.015, "#052e16"), 0.14, 0.3, 0.06); return g;
}
M.lake = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), N = G.low ? 81 : 97, CELL = 3840 / (N - 1), CA = CELL * CELL;
  const st = { seed: seed0(), nl: 1, sv: null, svlog: [], ans: [], bar: 0, barC: 0, temps: [], answered: 0 };
  let TT = null, L = null, zst = 0, kst = 0, Ak = 0, Lsh = 0, plan = null, shown = 0, map = null, ms = null, bt = null, cone = null, probe = null, cab = null, ice = null, PT = null, tan = null, sh = 0;
  const bd = G.board(1024, 768, { w: 7.0, at: [4.4, 0, -0.9], tilt: -0.3, title: "Нуурын гүний зураг ба морфометр" });
  const cOf = (T0) => 1402.4 + 5.04 * T0 - 0.058 * T0 * T0;
  const tprof = (z, sea) => { const deep = zst > 12, ze = L.t === "tect" ? 9 : L.t === "volc" ? 6 : 7, Th = zst > 40 ? 4.3 : 5.8;
    if (sea === "win") return 4 - 3.8 * Math.exp(-z / (deep ? 4 : 1.6)); if (sea === "spr") return 4.1 + 0.6 * Math.exp(-z / 2.5);
    if (sea === "sum") return deep ? Th + (17.8 - Th) / (1 + Math.exp((z - ze - 2.5) / 1.1)) : 19.2 - 0.3 * z; return deep ? Th + (9.4 - Th) / (1 + Math.exp((z - 15) / 2.2)) : 8.6 - 0.06 * z; };
  const cTrue = (sea) => { let s = 0, n = 0; for (let z = 0; z <= zst; z += 0.5) { s += tprof(z, sea); n++; } return cOf(s / (n || 1)); };
  const wsP = (x, y, lift = 0.012) => { const v = TT.c2w(x, y, 0); v.y = TT.g.position.y + TT.yOf(ZL) + lift; return v; };
  function build() {
    L = demLake(st.seed, N, CELL); const w = N; zst = 0; kst = 0; Ak = 0; for (let k = 0; k < w * w; k++) { const d = L.dg.a[k]; if (d > 0) Ak++; if (d > zst) { zst = d; kst = k; } }
    const MG = grid(w, w, 0, CELL); for (let k = 0; k < w * w; k++) MG.a[k] = L.dg.a[k] > 0 ? 1 : 0; Lsh = 0; for (const ln of contours(MG, [0.5])[0].lines) for (let q = 1; q < ln.length;
      q++) Lsh += Math.hypot(ln[q][0] - ln[q - 1][0], ln[q][1] - ln[q - 1][1]) * CELL;
    const s = gstats(L.g), hf = hyp(ZL, s.max - ZL), cf = (z) => (z < ZL ? [120, 160, 200] : hf(z));
    if (!TT) { TT = G.terrain(L.g, { size: 7.4, hx: L.t === "oxbow" ? 6 : 2.5, at: [-3.5, 0, 0.3], sea: ZL, color: cf, tag: "Нуурын хотгорын 3D загвар (3.84 × 3.84 км, сургалтын загвар)" }); TT.g.updateMatrixWorld(true);
      bt = boat(X); K.root.add(bt); X.tag(bt, "Завь ба цуурай гүн хэмжигч (эхолот): дууны импульс ёроолоос ойж ирэх хугацаагаар гүнийг хэмжинэ");
      cone = new T.Mesh(new T.ConeGeometry(1, 1, 18, 1, true).translate(0, -0.5, 0), K.own("#22c55e", { op: 0.28, side: true })); cone.visible = false; K.root.add(cone);
      cab = X.cyl(0.006, 0.006, 1, "#1f2937"); probe = X.cyl(0.025, 0.025, 0.09, "#f59e0b", { m: 0.5 }); cab.visible = probe.visible = false; K.root.add(cab, probe); X.tag(probe,
        "Термистор (температурын мэдрэгч) — гүнээр доошлуулна");
      ice = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), K.own("#e0f2fe", { op: 0.72, r: 0.3 })); ice.renderOrder = 3; TT.g.add(ice); X.tag(ice, "Мөсөн бүрхүүл");
      PT = G.parts(1800, { size: 0.055 }); }
    else { TT.dispose(); TT = G.terrain(L.g, { size: 7.4, hx: L.t === "oxbow" ? 6 : 2.5, at: [-3.5, 0, 0.3], sea: ZL, color: cf, tag: "Нуурын хотгорын 3D загвар (3.84 × 3.84 км, сургалтын загвар)" });
      TT.g.updateMatrixWorld(true); TT.g.add(ice); }
    ice.scale.set(TT.W, 1, TT.D); ice.position.y = TT.yOf(ZL) + 0.006; seasonVis();
    replan(); temps(); board(); legend(); placeBoat();
  }
  const seasonVis = () => { ice.visible = P.sea === "win"; };
  function mkPlan(sv) {
    const [nl, dir, ds, c, sea] = sv, w = N, step = ds / CELL, ctr = cTrue(sea), pings = []; let lo = Infinity, hi = -Infinity, a0 = Infinity, a1 = -Infinity, S = 0, prev = null;
    for (let k = 0; k < w * w; k++) if (L.dg.a[k] > 0) { const i = k % w, j = (k / w) | 0, p = dir === "ns" ? i : j, q = dir === "ns" ? j : i; lo = Math.min(lo, p); hi = Math.max(hi, p); a0 = Math.min(a0, q);
      a1 = Math.max(a1, q); }
    for (let l = 0; l < nl; l++) { const p = lo + (l + 0.5) / nl * (hi - lo), qs = []; for (let q = a0; q <= a1 + 1e-6; q += step) qs.push(q); if (l % 2) qs.reverse();
      for (const q of qs) { const x = dir === "ns" ? p : q, y = dir === "ns" ? q : p, d = GK.bil(L.dg, x, y); if (d <= 0.3 || pings.length >= 1800) continue;
        if (prev) S += Math.hypot(x - prev[0], y - prev[1]); prev = [x, y]; const r = rx(hash(st.seed, "png", l, Math.round(q * 10), nl, ds));
        pings.push({ x, y, v: Math.max(0.1, d * c / ctr + (0.05 + 0.005 * d) * r.g()), s: S }); } }
    return { pings, S, ctr };
  }
  function replan() { plan = st.sv ? mkPlan(st.sv) : null; shown = 0; for (let i = 0; i < 1800; i++) PT.hide(i); PT.flush(); map = null; ms = null; reveal(); if (st.sv && st.sv[5] >= 1) finish(true); }
  function reveal() {
    if (!plan) return; const S = plan.S * clamp(st.sv[5], 0, 1), vm = Math.max(1, zst * 1.05); let n = shown;
    while (n < plan.pings.length && plan.pings[n].s <= S + 1e-6) { const p = plan.pings[n], v = wsP(p.x, p.y); PT.set(n, v.x, v.y, v.z); PT.col(n, GK.cmapHex("bathy", 1 - clamp(p.v / vm, 0, 1))); n++; }
    if (n !== shown) { shown = n; PT.flush(); }
  }
  function placeBoat() {
    let x = kst % N, y = (kst / N) | 0, hd = 0;
    if (plan && plan.pings.length && st.sv[5] < 1) { const S = plan.S * st.sv[5], P0 = plan.pings; let q = 0; while (q < P0.length - 1 && P0[q + 1].s < S) q++; const a = P0[q], b = P0[Math.min(P0.length - 1, q + 1)],
      f = b.s > a.s ? clamp((S - a.s) / (b.s - a.s), 0, 1) : 0;
      x = lerp(a.x, b.x, f); y = lerp(a.y, b.y, f); hd = Math.atan2(-(b.y - a.y), b.x - a.x); }
    const v = wsP(x, y, 0.03); bt.position.copy(v); bt.rotation.y = hd; bt.scale.setScalar(0.9);
    const d = GK.bil(L.dg, x, y), on = !!(plan && st.sv[5] < 1); cone.visible = on && d > 0; if (cone.visible) { const hgt = d * TT.vS; cone.position.set(v.x, v.y - 0.01, v.z); cone.scale.set(Math.max(0.03, hgt * 0.18),
      hgt, Math.max(0.03, hgt * 0.18)); }
  }
  function finish(quiet) {
    const pts = plan.pings.map((p) => ({ x: p.x, y: p.y, v: p.v })); if (pts.length < 4) { map = null; ms = null; return; }
    const w = N, m = interp(pts, w, w, { method: P.ip, p: 2, cell: CELL }); let V = 0, Vt = 0, zm = 0; for (const p of pts) zm = Math.max(zm, p.v);
    for (let k = 0; k < w * w; k++) { if (L.dg.a[k] > 0) { const d = Number.isFinite(m.a[k]) ? Math.max(0, m.a[k]) : 0; m.a[k] = d; V += d * CA; Vt += L.dg.a[k] * CA; } else m.a[k] = NaN; }
    map = m; const A = Ak * CA; ms = { V, Vt, A, zm, zt: zst, mean: V / A, eV: (V / Vt - 1) * 100, eZ: (zm / zst - 1) * 100, n: pts.length };
    if (!quiet) { const sv = st.sv, okc = Math.abs(sv[3] - plan.ctr) <= 20;
      X.row(["Гүний судалгаа", `${sv[0]} шугам, ${sv[2]} м, c = ${sv[3]}`, nf(zm, 1), nf(ms.mean, 1), nf(V / 1e6, 2), nf(ms.eV, 1), "—"]);
      st.svlog.push([sv[0], sv[3], okc ? 1 : 0, +ms.eV.toFixed(3), +ms.eZ.toFixed(3), P.ip === "tin" ? 1 : P.ip === "nn" ? 2 : 0]); if (st.svlog.length > 30) st.svlog.shift();
      X.step(2); X.note(`Гүний зураг: ${ms.n} цэг, z<sub>max</sub> = ${nf(zm, 1)} м, V = ${nf(V / 1e6, 2)} сая м³`.replace(/<\/?sub>/g, "")); }
    board();
  }
  function layers(pts) { // [[T, −z] …] → {epi, th, hyp} (градиент ≥ 1 °C/м)
    let epi = NaN, hyp = NaN, th = NaN, gm = 0; for (let q = 1; q < pts.length; q++) { const dz = pts[q - 1][1] - pts[q][1], gr = dz > 0 ? (pts[q - 1][0] - pts[q][0]) / dz : 0, zz = -pts[q - 1][1];
      if (gr >= 1) { if (!Number.isFinite(epi)) epi = zz; hyp = -pts[q][1]; } if (gr > gm) { gm = gr; th = (zz - pts[q][1]) / 2; } }
    return Number.isFinite(epi) ? { epi, th, hyp, gm } : { epi: NaN, th: NaN, hyp: NaN, gm };
  }
  function profPts(sea) { const dz = zst <= 20 ? 1 : zst <= 60 ? 2 : 4, o = []; for (let z = 0, q = 0; z <= zst + 1e-6 && q < 41; z += dz, q++) { const r = rx(hash(st.seed, "tp", sea, q)); o.push([+(tprof(z,
    sea) + 0.05 * r.g()).toFixed(2), -z]); } return o; }
  function temps() { SEAS.forEach((s, q) => X.plotSet(q, st.temps.includes(s) ? profPts(s) : [])); }
  const sumL = () => (st.temps.includes("sum") ? layers(profPts("sum")) : null);
  function board() {
    const c = bd.ctx, cw = bd.cw, ch = bd.ch, x0 = 24, y0 = 78, S = 600, w = N, sc = S / (w - 1), vm = Math.max(1, zst * 1.05);
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, cw, ch); c.fillStyle = "#0f172a"; c.font = FNT(30, 800); c.textAlign = "left"; c.textBaseline = "top"; c.fillText(`Нуур №${st.nl}: гүний зураг (изобат)`, 24, 18);
    c.fillStyle = "#e7dcc0"; c.fillRect(x0, y0, S, S);
    const src = map || GK.gmap(L.dg, (v) => (v > 0 ? -1 : NaN)); GK.drawGrid(c, src, (v) => (v < 0 ? [191, 219, 254] : GK.cmap("bathy", 1 - clamp(v / vm, 0, 1)).concat(255)), x0, y0, S, S, { smooth: true });
    if (map) { const stp = niceStep(vm / 8), lv = []; for (let z = stp; z < vm; z += stp) lv.push(z); c.strokeStyle = "rgba(15,23,42,.55)"; c.lineWidth = 1.2;
      for (const cl of contours(map, lv)) for (const ln of cl.lines) { c.beginPath(); ln.forEach(([a, b], q) => (q ? c.lineTo(x0 + a * sc, y0 + b * sc) : c.moveTo(x0 + a * sc, y0 + b * sc))); c.stroke(); }
      c.fillStyle = "#0f172a"; c.font = FNT(18, 700); c.fillText(`изобат ${nf(stp, 0)} м`, x0 + 8, y0 + S - 28); }
    if (plan) { c.fillStyle = "rgba(220,38,38,.75)"; for (let q = 0; q < shown; q++) { const p = plan.pings[q]; c.fillRect(x0 + p.x * sc - 1.5, y0 + p.y * sc - 1.5, 3, 3); } }
    c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x0, y0, S, S);
    const tx = 650; let y = 86; c.fillStyle = "#0f172a"; c.font = FNT(24, 800); c.fillText("Морфометр", tx, y); y += 40; c.font = FNT(22, 600);
    const A = Ak * CA, DL = Lsh / (2 * Math.sqrt(Math.PI * A)), zr = ms ? 50 * ms.zm * Math.sqrt(Math.PI) / Math.sqrt(A) : NaN;
    for (const [k, v] of [["Талбай F", nf(A / 1e6, 2) + " км²"], ["Эргийн урт L", nf(Lsh / 1000, 2) + " км"], ["D_L = L/(2√(πF))", nf(DL, 2)], ["z_max (цуурай)", ms ? nf(ms.zm, 1) + " м" : "—"],
      ["Дундаж гүн z̄", ms ? nf(ms.mean, 1) + " м" : "—"], ["Эзлэхүүн V", ms ? nf(ms.V / 1e6, 2) + " сая м³" : "—"], ["Харьц. гүн z_r", ms ? nf(zr, 2) + " %" : "—"], ["Цэгийн тоо", plan ? String(shown) : "0"]]) {
      c.fillStyle = "#475569"; c.fillText(k, tx, y); c.fillStyle = "#0f172a"; c.textAlign = "right"; c.fillText(v, cw - 24, y); c.textAlign = "left"; y += 36; }
    y += 10; legendBar(c, (v) => GK.cmap("bathy", 1 - clamp(v / vm, 0, 1)), 0, vm, tx, y + 26, cw - tx - 30, 22, "Гүн, м", { s: 17, color: "#0f172a" });
    const an = st.answered; c.font = FNT(21, 700); c.fillStyle = an ? "#15803d" : "#64748b"; c.fillText(an ? `Үүсэл: ${LTN[L.t]}` : "Үүслийг тодорхойлоогүй", tx, y + 96);
    if (!plan) { c.fillStyle = "rgba(15,23,42,.75)"; c.font = FNT(24, 700); c.textAlign = "center"; c.fillText("«Гүний судалгаа эхлүүлэх»", x0 + S / 2, y0 + S / 2); c.textAlign = "left"; }
    bd.dirty();
  }
  function legend() { const c = ovClear(ov); ov.title(SM ? "Гүн, м" : `Нуурын гүн, м (цуурай хэмжигч) · ${SEAS2[P.sea]}`); legendBar(c, (v) => GK.cmap("bathy", 1 - clamp(v / Math.max(1, zst * 1.05), 0, 1)), 0,
    zst * 1.05, 10, 8, ov.W - 20, 14, "", { s: 11, color: "#e2e8f0" }); }
  function score() {
    const lg = st.svlog, c1 = lg.some((q) => q[0] >= 6), c2 = st.bar > 0 && lg.some((q) => q[2]), c3 = lg.some((q) => Math.abs(q[3]) <= 10), fa = st.ans.filter((a) => a[2]).length, c5 = st.temps.length >= 3,
      sl = sumL(), c6 = !!(sl && Number.isFinite(sl.th));
    const sc = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + Math.min(2, fa) * 10 + (c5 ? 15 : 0) + (c6 ? 15 : 0), l = lg[lg.length - 1];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 6 шугамаар гүний судалгаа хийсэн (15)<br>${ok(c2)} Бар шалгалтаар дууны хурдыг тохируулсан (|Δc| ≤ 20 м/с, 15)<br>` +
      `${ok(c3)} Эзлэхүүний алдаа ≤ 10 % (20)` + (l ? ` — сүүлийн: ${nf(l[3], 1)} %, z<sub>max</sub> ${nf(l[4],
        1)} %` : "") + `<br>${ok(fa >= 2)} Нуурын үүслийг эхний оролдлогоор зөв тодорхойлсон: ${fa} (≥ 2, тус бүр 10)<br>` +
      `${ok(c5)} ${st.temps.length} улиралд температурын профиль хэмжсэн (≥ 3, 15)<br>${ok(c6)} Зуны термоклиныг тодорхойлсон (15)` + (c6 ? ` — эпилимнион 0–${nf(sl.epi, 0)} м, термоклин ≈ ${nf(sl.th, 1)} м (${nf(sl.gm,
        1)} °C/м), гиполимнион ${nf(sl.hyp, 0)} м-ээс доош` : "") + "<br>" +
      `Энэ нуур: ${LTN[L.t]}, жинхэнэ z<sub>max</sub> = ${nf(zst, 1)} м, V = ${nf((ms?.Vt ?? 0) / 1e6,
        2)} сая м³. Лавлах: цэвэр усанд c ≈ 1 421 м/с (4 °C) … 1 476 м/с (20 °C); далайн утга 1 500 м/с-ийг ашиглавал гүн 3–5 % их гарна.`);
    X.step(5);
  }
  const startSurvey = () => { st.sv = [+P.lines, P.dir, +P.ds, +P.c, P.sea, 0]; replan(); placeBoat(); board(); X.step(1); X.note(`Судалгаа эхэллээ: ${P.lines} шугам, ${P.ds} м алхам, c = ${P.c} м/с`); };
  return {
    title: "Нуур судлал: үүсэл, гүний зураглал, температурын үечлэл",
    goal: "Нуурыг <b>цуурай хэмжигчтэй завиар</b> профилиар судалж <b>гүний зураг</b> (изобат) байгуулах, эзлэхүүн, дундаж ба хамгийн их гүн, эргийн хөгжлийн коэффициентийг тооцох; " +
      "хэлбэр, гүнээр нь нуурын <b>үүслийг</b> (тектоник, мөстлөгийн, галт уулын, хуучин голдирол) тодорхойлох; улирал бүрийн <b>температурын профиль</b>-оор эпилимнион, термоклин, гиполимнионыг ялгах.",
    kit: ["Завь, цуурай гүн хэмжигч (эхолот, 200 кГц)", "Бар шалгалтын хавтан (5.00 м)", "Термистор, кабель (0.05 °C)", "GPS-ийн профилийн шугам", "Интерполяц (IDW, TIN, ойрын)", "Гүний зураг, морфометрийн самбар"],
    theory: "<b>Цуурай хэмжигч:</b> гүн d = c·t/2 (t — дууны импульс ойж ирэх хугацаа). Цэвэр усанд c ≈ 1402.4 + 5.04T − 0.058T² м/с — <b>бар шалгалт</b>-аар (мэдэгдэх гүнд хавтан) тохируулна.<br>" +
      "<b>Морфометр:</b> V = Σd·ΔF, z̄ = V/F, эргийн хөгжлийн коэф. D<sub>L</sub> = L/(2√(πF)) (дугуй = 1), харьцангуй гүн z<sub>r</sub> = 50·z<sub>max</sub>·√π/√F (%).<br>" +
      "<b>Үүсэл:</b> тектоник — сунасан, маш гүн, эгц эрэг (хагарлын хотгор); мөстлөгийн — U хэлбэрийн хөндий, хэд хэдэн хонхор, гарц дээр морений далан; " +
      "галт уулын — дугуй, эгц тогоо, D<sub>L</sub> ≈ 1, z<sub>r</sub> их; " +
      "хуучин голдирол — хавирган сар хэлбэр, нарийн, гүехэн (D<sub>L</sub> их).<br>" +
      "<b>Температурын үечлэл</b> (димиктик нуур): зун — дулаан <b>эпилимнион</b>, огцом градиенттай <b>термоклин</b> (≥ 1 °C/м), хүйтэн <b>гиполимнион</b> (4–6 °C); " +
      "намар, хавар — бүхэлдээ холилдох (эргэлт, ≈ 4 °C); өвөл мөсөн доор урвуу үечлэл (0 °C → 4 °C). Гүехэн нуур салхинд байнга холилдоно (полимиктик).",
    safety: "Завиар ажиллахдаа аврах хантааз заавал өмсөж, салхи, давалгааны мэдээг шалгана; хүйтэн усанд унавал хэдхэн минутад хөлдөнө. Мөсөн дээр 10 см-ээс нимгэн мөсөнд гарахгүй, " +
      "цооног өрөмдөхдөө олс, мөсний шаантаг авч явна. Цахилгаан тоноглолыг уснаас хамгаална.",
    steps: ["Нуурын 3D загвар, эргийн хэлбэрийг ажиглана; улирлыг сонгож «Бар шалгалт»-аар дууны хурдыг тохируулна.", "Профилийн шугамын тоо, чиглэл, алхмыг сонгоод «Гүний судалгаа эхлүүлэх».",
      "Гүний зураг, изобат, эзлэхүүн, D_L, z_r-ийг уншина; интерполяцын аргыг сольж харьцуулна.", "Хэлбэр, гүн, морфометрээр нуурын үүслийг сонгож «Үүсэл шалгах».",
      "Улирал бүрт «Температур хэмжих» — эпилимнион, термоклин, гиполимнионыг ялгана.", "«Дүгнэлт» — оноо ба жинхэнэ утгатай харьцуулалт."],
    params: [
      { k: "lines", n: "Профилийн шугамын тоо", min: 3, max: 14, step: 1, v: 6 },
      { k: "dir", n: "Шугамын чиглэл", opts: [["ns", "Хойд–өмнөд"], ["we", "Баруун–зүүн"]], v: "ns" },
      { k: "ds", n: "Хэмжилтийн алхам", opts: [[25, "25 м"], [50, "50 м"], [100, "100 м"]], v: 50 },
      { k: "c", n: "Дууны хурд (эхолотын тохиргоо)", u: "м/с", min: 1400, max: 1500, step: 5, v: 1500 },
      { k: "ip", n: "Интерполяц", opts: [["idw", "Урвуу зайн жин (IDW)"], ["tin", "Гурвалжин тор (TIN)"], ["nn", "Ойрын цэг"]], v: "idw" },
      { k: "sea", n: "Улирал", opts: SEAS.map((s) => [s, SEAN[s]]), v: "sum" },
      { k: "gen", n: "Таны дүгнэлт: үүсэл", opts: [["none", "— сонгоогүй —"]].concat(LT.map((t) => [t, LTN[t]])), v: "none" },
    ],
    actions: [{ k: "survey", n: "Гүний судалгаа эхлүүлэх", icon: "play", pri: true }, { k: "bar", n: "Бар шалгалт", icon: "ruler" }, { k: "temp", n: "Температур хэмжих", icon: "thermo" },
      { k: "gen", n: "Үүсэл шалгах", icon: "check" }, { k: "new", n: "Шинэ нуур", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Температур, °C", y: "Гүн, м (−)", type: "both", series: SEAS.map((s) => ({ n: SEAN[s].split(" (")[0], c: SEAC[s] })) },
    cols: ["Хэмжилт", "Тохиргоо", "z_max, м", "z̄, м", "V, сая м³", "Алдаа V, %", "Термоклин, м"],
    view: K.view({ w: 16.4, h: 8.4, target: [0.3, SM ? 2.4 : 1.3, 0], dir: [0, 0.9, 1] }),
    reset() { st.seed = seed0(); st.nl = 1; st.sv = null; st.svlog = []; st.ans = []; st.bar = 0; st.barC = 0; st.temps = []; st.answered = 0; tan = null; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "ip") { if (plan && st.sv[5] >= 1) finish(true); X.step(2); } else if (k === "sea") { seasonVis(); legend(); X.step(4); } else if (k === "c") X.step(0); else if (k === "gen") X.step(3);
    },
    onAction(k) {
      if (k === "survey") startSurvey();
      else if (k === "bar") { const ct = cTrue(P.sea), r = rx(hash(st.seed, "bar", st.bar)), rd = 5 * +P.c / ct + 0.01 * r.g(); st.bar++; st.barC = +P.c;
        X.note(`Бар шалгалт: хавтан 5.00 м гүнд — эхолот ${nf(rd, 2)} м заав` + (Math.abs(rd - 5) > 0.07 ? ` → дууны хурдыг ${rd > 5 ? "багасгана" : "нэмэгдүүлнэ"} уу` : " — тохиргоо зөв")); X.step(0); }
      else if (k === "temp") { const s = P.sea; if (!st.temps.includes(s)) st.temps.push(s); temps(); tan = { t: 0 }; const pts = profPts(s), ly = layers(pts);
        X.row(["Температур", SEAN[s].split(" (")[0], nf(zst, 1), nf(pts[0][0], 1) + " °C", "—", "—", Number.isFinite(ly.th) ? nf(ly.th, 1) : "үүсээгүй"]);
        X.note(Number.isFinite(ly.th) ? `${SEAS2[s]}: термоклин ≈ ${nf(ly.th, 1)} м (${nf(ly.gm, 1)} °C/м)` : `${SEAS2[s]}: термоклин үүсээгүй (усны багана холилдсон эсвэл урвуу үечлэл)`); X.step(4); }
      else if (k === "gen") { if (!LT.includes(P.gen)) { X.note("Эхлээд «Таны дүгнэлт: үүсэл»-ээс сонгоно уу", true); return; } const good = P.gen === L.t;
        if (!st.answered) { st.ans.push([LT.indexOf(L.t), LT.indexOf(P.gen), good ? 1 : 0]); if (st.ans.length > 12) st.ans.shift(); st.answered = 1; }
        X.note(good ? `✓ Зөв — ${LTN[L.t]}` : `✗ Буруу — энэ нуур ${LTN[L.t]} гаралтай`, !good); X.step(3); board(); }
      else if (k === "new") { st.seed = seed0(); st.nl++; st.sv = null; st.temps = []; st.answered = 0; tan = null; build(); X.note("Шинэ нуур — үүсэл нь үл мэдэгдэх"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!TT) return;
      if (st.sv && st.sv[5] < 1) { st.sv[5] = Math.min(1, st.sv[5] + dt / 6); reveal(); placeBoat(); if ((sh += dt) > 0.15) { sh = 0; board(); } if (st.sv[5] >= 1) { placeBoat(); finish(false); } }
      if (tan) { tan.t += dt; const v = wsP(kst % N, (kst / N) | 0, 0), f = clamp(tan.t / 1.5, 0, 1), hgt = zst * TT.vS * f; cab.visible = probe.visible = true; cab.position.set(v.x, v.y - hgt, v.z);
        cab.scale.y = hgt + 0.02;
        probe.position.set(v.x, v.y - hgt - 0.09, v.z); if (tan.t > 2.2) { tan = null; cab.visible = probe.visible = false; } }
    },
    read: () => { const A = Ak * CA, sl = sumL(); return [["Нуурын талбай", nf(A / 1e6, 2), "км²"], ["Эргийн хөгжлийн коэф. D_L", nf(Lsh / (2 * Math.sqrt(Math.PI * A)), 2)],
      ["Судалгаа", st.sv ? `${nf(st.sv[5] * 100, 0)} % · ${shown} цэг` : "—"], ["Хамгийн их гүн (цуурай)", nf(ms?.zm, 1), "м"], ["Эзлэхүүн (гүний зураг)", nf(ms ? ms.V / 1e6 : NaN, 2), "сая м³"],
      ["Дууны хурд (тохиргоо)", nf(+P.c, 0), "м/с"], ["Термоклин (зун)", sl ? (Number.isFinite(sl.th) ? nf(sl.th, 1) : "үүсээгүй") : "—", sl && Number.isFinite(sl.th) ? "м" : ""],
      ["Хэмжсэн улирал", st.temps.length ? st.temps.map((s) => SEAS2[s]).join(", ") : "—"]]; },
    busy: () => !!((st.sv && st.sv[5] < 1) || tan),
    snap: () => pack({ seed: st.seed, nl: st.nl, sv: st.sv, svlog: st.svlog, ans: st.ans, bar: st.bar, barC: st.barC, temps: st.temps, answered: st.answered }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.nl = Math.round(num(s.nl, 1, 1e4, 1)); st.bar = Math.round(num(s.bar, 0, 1e4, 0)); st.barC = num(s.barC, 0, 1500, 0); st.answered = s.answered ? 1 : 0;
      const v = s.sv; st.sv = Array.isArray(v) && v.length >= 6 ? [Math.round(num(v[0], 3, 14, 6)), oneOf(v[1], ["ns", "we"], "ns"), oneOf(v[2], [25, 50, 100], 50), num(v[3], 1400, 1500, 1500), oneOf(v[4], SEAS, "sum"),
        num(v[5], 0, 1, 1)] : null;
      st.svlog = arr(s.svlog, 30).filter((q) => Array.isArray(q) && q.length >= 6).map((q) => [Math.round(num(q[0], 3, 14, 6)), num(q[1], 1400, 1500, 1500), q[2] ? 1 : 0, num(q[3], -1e3, 1e3, 0), num(q[4], -1e3, 1e3,
        0), Math.round(num(q[5], 0, 2, 0))]);
      st.ans = arr(s.ans, 12).filter((q) => Array.isArray(q) && q.length >= 3).map((q) => [Math.round(num(q[0], 0, 3, 0)), Math.round(num(q[1], 0, 3, 0)), q[2] ? 1 : 0]);
      st.temps = [...new Set(arr(s.temps, 4).filter((q) => SEAS.includes(q)))]; tan = null;
      if (sd !== st.seed) { st.seed = sd; build(); } else { replan(); temps(); board(); placeBoat(); }
    },
  };
};

/* ======================= level — нуурын усны түвшин: олон жилийн усны тэнцвэр ======================= */
const SQ = [0.3, 0.3, 0.4, 0.9, 1.8, 1.7, 1.9, 1.8, 1.2, 0.8, 0.5, 0.4], SPm = [0.1, 0.1, 0.2, 0.4, 1, 2.2, 3, 2.6, 1.4, 0.6, 0.25, 0.15];
const SE = [0, 0, 0, 0.6, 1.6, 2, 2.2, 2, 1.4, 0.9, 0.3, 0].map((v) => v * 12 / 11), SCN = { base: "Одоогийн уур амьсгал", warm: "Дулаарал (20 дахь жилээс E +20 %, Q −15 %)",
  wet: "Чийглэг (20 дахь жилээс P +30 %, Q +20 %)" };
M.level = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), N = G.low ? 81 : 97, CELL = 14400 / (N - 1), CA = CELL * CELL / 1e6, YS = 31.536, CW = 42.5, NL = 220;
  const st = { seed: seed0(), cur: 1, play: 0, log: [] };
  let gt = 0, zmax = 1, TT = null, g = null, Lv = null, zmin = 0, sill = 0, k0 = 0, kOut = 0, HL = null, AL = null, VL = null, sim = null, wm = null, wcv = null, wtx = null, wh = NaN, EP = null, ep = [], gauge = null,
    lb = {}, arr1 = null, arr2 = null;
  const bd = G.board(1024, 700, { w: 6.8, at: [4.5, 0, -0.9], tilt: -0.3, title: "Нуурын усны тэнцвэр" });
  const scf = (y) => (y < 20 || P.scn === "base" ? [1, 1, 1] : P.scn === "warm" ? [0.85, 1, 1.2] : [1.2, 1.3, 1]); // [Q, P, E]-ийн үржүүлэгч
  function build() {
    g = terrain(st.seed, { n: N, kind: "basin", cell: CELL, relief: 260, base: 1100 }); const w = N, Nn = w * w; zmin = Infinity;
    for (let k = 0; k < Nn; k++) if (g.a[k] < zmin) { zmin = g.a[k]; k0 = k; }
    Lv = new Float32Array(Nn).fill(Infinity); const vis = new Uint8Array(Nn), Hp = GK.heap(Nn); Lv[k0] = g.a[k0]; Hp.push(k0, Lv[k0]); vis[k0] = 1;
    while (Hp.n) { const c = Hp.pop(), ci = c % w, cj = (c / w) | 0; for (let q = 0; q < 8; q++) { const ii = ci + D8[q][0], jj = cj + D8[q][1]; if (ii < 0 || jj < 0 || ii >= w || jj >= w) continue;
      const n = jj * w + ii; if (vis[n]) continue;
      vis[n] = 1; Lv[n] = Math.max(Lv[c], g.a[n]); Hp.push(n, Lv[n]); } }
    zmax = gstats(g).max; sill = Infinity; for (let k = 0; k < Nn; k++) { const i = k % w, j = (k / w) | 0; if ((!i || !j || i === w - 1 || j === w - 1) && Lv[k] < sill) { sill = Lv[k]; kOut = k; } }
    const ord = Array.from({ length: Nn }, (_, k) => k).filter((k) => Lv[k] < sill).sort((a, b) => Lv[a] - Lv[b]); HL = new Float64Array(NL); AL = new Float64Array(NL); VL = new Float64Array(NL); let q = 0, n = 0,
      sz = 0;
    for (let s = 0; s < NL; s++) { const h = zmin + (sill - zmin) * s / (NL - 1); while (q < ord.length && Lv[ord[q]] < h) { sz += g.a[ord[q]]; n++; q++; } HL[s] = h; AL[s] = n * CA;
      VL[s] = (n * h - sz) * CELL * CELL / 1e6; }
    if (!TT) { const s0 = gstats(g); TT = G.terrain(g, { size: 7.4, hx: 5, at: [-3.5, 0, 0.3], color: hyp(s0.min, s0.max - s0.min), tag: "Нуурын ай савын 3D загвар (14.4 × 14.4 км, сургалтын загвар)" });
      wcv = document.createElement("canvas"); wcv.width = wcv.height = N; wtx = new T.CanvasTexture(wcv); const mt = K.own("#1f6fb2", { r: 0.12, m: 0.1, op: 0.85 }); mt.alphaMap = wtx;
      wm = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mt); wm.renderOrder = 2; X.tag(wm, "Нуурын усны гадарга — түвшин өөрчлөгдөхөд эргийн шугам шилжинэ");
      EP = G.parts(G.low ? 60 : 140, { size: 0.07, color: "#e0f2fe" }); for (const k of ["in", "out", "gauge"]) lb[k] = K.label("", [0, 0, 0]).show(false); }
    else { const s0 = gstats(g); TT.dispose(); TT = G.terrain(g, { size: 7.4, hx: 5, at: [-3.5, 0, 0.3], color: hyp(s0.min, s0.max - s0.min), tag: "Нуурын ай савын 3D загвар (14.4 × 14.4 км, сургалтын загвар)" }); }
    TT.g.updateMatrixWorld(true); TT.g.add(wm); wm.scale.set(TT.W, 1, TT.D); wh = NaN; scene3d(); run();
  }
  function scene3d() {
    const w = N, r = rx(hash(st.seed, "lvl3")); let kg = k0, bd2 = Infinity; for (let k = 0; k < w * w; k++) { const d = Math.abs(Lv[k] - (sill - 6)); if (d < bd2 && Lv[k] < sill) { bd2 = d; kg = k; } }
    if (gauge) gauge.parent?.remove(gauge); gauge = new T.Group(); for (let q = 0; q < 12; q++) { const m = X.cyl(0.03, 0.03, 0.06, q % 2 ? "#ef4444" : "#f8fafc"); m.position.y = q * 0.06; gauge.add(m); }
    const pan = X.cyl(0.12, 0.12, 0.05, "#94a3b8", { m: 0.6 }); pan.position.set(0.25, 0, 0.1); gauge.add(pan); const rg = X.cyl(0.035, 0.035, 0.16, "#cbd5e1", { m: 0.5 }); rg.position.set(0.25, 0, -0.15); gauge.add(rg);
    X.tag(gauge, "Усны түвшний рейк, ууршилтын сав, хур тунадас хэмжигч"); TT.g.add(gauge); TT.place(gauge, kg % w, (kg / w) | 0); gauge.position.y -= 0.02;
    const ko = kOut, oi = ko % w, oj = (ko / w) | 0, ci = k0 % w, cj = (k0 / w) | 0, ai = clamp(Math.round(w - 1 - oi + (r() - 0.5) * 20), 0, w - 1), aj = clamp(Math.round(w - 1 - oj + (r() - 0.5) * 20), 0, w - 1);
    const A0 = TT.c2w(ai, aj, 0.25), A1 = TT.c2w(lerp(ai, ci, 0.55), lerp(aj, cj, 0.55), 0.25), O0 = TT.c2w(lerp(oi, ci, 0.25), lerp(oj, cj, 0.25), 0.25), O1 = TT.c2w(oi, oj, 0.25);
    if (!arr1) { arr1 = G.arrow(A0, A1, "#2563eb", 0.04); arr2 = G.arrow(O0, O1, "#0891b2", 0.04); } else { arr1.set(A0, A1); arr2.set(O0, O1); }
    lb.in.at([A0.x, A0.y + 0.3, A0.z]).set("Орох урсац").show(true); lb.out.at([O1.x, O1.y + 0.3, O1.z]).set("Гарц (босго)").show(!SM); const gp = TT.c2w(kg % w, (kg / w) | 0, 0.9); lb.gauge.at([gp.x, gp.y,
      gp.z]).set("Рейк").show(!SM);
    const R = rx(hash(st.seed, "ep")); ep = Array.from({ length: EP.n }, () => ({ k: 0, y: R() * 0.8, r: R })); ep.forEach((p) => (p.k = Math.floor(R() * w * w)));
  }
  const lerpT = (A, Bv, x) => { if (x <= A[0]) return 0; let lo = 0, hi = NL - 1; if (x >= A[hi]) return hi; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (A[m] <= x) lo = m; else hi = m;
    } return lo + (x - A[lo]) / ((A[hi] - A[lo]) || 1); };
  const at = (Arr, f) => { const i = Math.floor(f), t = f - i; return i >= NL - 1 ? Arr[NL - 1] : Arr[i] * (1 - t) + Arr[i + 1] * t; };
  const hOfV = (V) => (V > VL[NL - 1] ? sill + (V - VL[NL - 1]) / (AL[NL - 1] || 1) : at(HL, lerpT(VL, null, V)));
  const AofH = (h) => (h >= sill ? AL[NL - 1] : at(AL, lerpT(HL, null, h))), VofH = (h) => (h >= sill ? VL[NL - 1] + AL[NL - 1] * (h - sill) : at(VL, lerpT(HL, null, h)));
  function run() {
    const T0 = +P.yrs, qn = +P.qin, Pm = +P.pr / 1000, Em = +P.ev / 1000, W = +P.wd * YS, cv = +P.cv, ann = Array.from({ length: T0 + 1 }, (_, y) => (cv > 0 ? rx(hash(st.seed, "yr", y)).logn(1, cv) : 1));
    sim = BIZ.sdyn({ stocks: { V: VofH(sill + +P.h0) }, dt: 1 / 12, T: T0, method: "rk4",
      aux: (s, t) => { const y = Math.min(T0, Math.floor(t)), m = Math.floor((t - Math.floor(t)) * 12 + 1e-6) % 12, f = scf(y), h = hOfV(s.V), A = AofH(h);
        return { h, A, Qi: qn * ann[y] * SQ[m] * f[0] * YS, Pi: Pm * f[1] * SPm[m] * A, Ei: Em * f[2] * SE[m] * A, Qo: h > sill ? CW * Math.pow(h - sill, 1.5) * YS : 0, Wi: W }; },
      flows: (s, a) => ({ V: a.Qi + a.Pi - a.Ei - a.Qo - a.Wi }) });
    const n = sim.n, l0 = Math.max(0, n - 121), sl = (k) => sim.a[k].slice(l0), mean = (v) => v.reduce((x, y) => x + y, 0) / (v.length || 1), hs = sl("h");
    const f = scf(T0), qe = qn * f[0], ee = Em * f[2] - Pm * f[1];
    sim.fin = { h: mean(hs), A: mean(sl("A")), Qo: mean(sl("Qo")) / YS, V: mean(sim.s.V.slice(l0)), sd: Math.sqrt(mean(hs.map((v) => (v - mean(hs)) ** 2))), sp: sl("Qo").filter((v) => v > 0).length / (hs.length || 1),
      Aeq: ee > 0 ? Math.max(0, qn * f[0] - +P.wd) * YS / ee : Infinity, Qeq: qe - +P.wd - ee * AL[NL - 1] / YS };
    chart(); show(true);
  }
  const idx = () => Math.min(sim.n - 1, Math.round(clamp(st.cur, 0, 1) * (sim.n - 1)));
  function show(force) {
    const i = idx(), h = sim.a.h[i]; if (force || !(Math.abs(h - wh) < 0.03)) { wh = h; const c = wcv.getContext("2d"), im = c.createImageData(N, N), D = im.data, hh = Math.min(h, sill);
      for (let k = 0; k < N * N; k++) { const on = Lv[k] < hh && g.a[k] < h ? 255 : 0; D[k * 4] = D[k * 4 + 1] = D[k * 4 + 2] = on; D[k * 4 + 3] = 255; } c.putImageData(im, 0, 0); wtx.needsUpdate = true;
      wm.position.y = TT.yOf(h) + 0.004; wm.visible = sim.s.V[i] > 0.01; }
    board(); legend();
  }
  function chart() {
    const T0 = +P.yrs, pts = [], step = Math.max(1, Math.round(sim.n / 360)); for (let i = 0; i < sim.n; i += step) pts.push([+sim.t[i].toFixed(3), +(sim.a.h[i] - sill).toFixed(3)]);
    X.plotSet(0, pts); X.plotSet(1, [[0, 0], [T0, 0]]); const ap = +P.pred, hp = ap > 0 && ap < AL[NL - 1] ? at(HL, lerpT(AL, null, ap)) - sill : NaN; X.plotSet(2, Number.isFinite(hp) ? [[0, +hp.toFixed(3)], [T0,
      +hp.toFixed(3)]] : []);
  }
  function legend() { const c = ovClear(ov), i = idx(); ov.title(SM ? `${nf(sim.t[i], 0)} жил · ${nf(sim.a.A[i], 1)} км²` : `${nf(sim.t[i], 1)} дэх жил: түвшин ${nf(sim.a.h[i] - sill,
    2)} м (босгоос), талбай ${nf(sim.a.A[i], 1)} км²`);
    legendBar(c, hyp(zmin, zmax - zmin), zmin, zmax, 10, 8, ov.W - 20, 14, "", { s: 11, color: "#e2e8f0" }); }
  function board() {
    const c = bd.ctx, cw = bd.cw, ch = bd.ch, i = idx(), y0 = Math.max(0, i - 11), sum = (k) => { let s = 0; for (let q = y0; q <= i; q++) s += sim.a[k][q]; return s / 12; };
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, cw, ch); c.fillStyle = "#0f172a"; c.font = FNT(28, 800); c.textAlign = "left"; c.textBaseline = "top"; c.fillText(`Усны тэнцвэр, сүүлийн 12 сар (${nf(sim.t[i], 1)} жил)`,
      24, 16);
    const items = [["Орох урсац", sum("Qi"), "#2563eb"], ["Хур тунадас", sum("Pi"), "#16a34a"], ["Ууршилт", -sum("Ei"), "#f97316"], ["Гарах урсац", -sum("Qo"), "#0891b2"], ["Ус ашиглалт", -sum("Wi"), "#a855f7"]];
    items.push(["ΔV (өөрчлөлт)", items.reduce((a, q) => a + q[1], 0), "#0f172a"]); const vm = Math.max(1, ...items.map((q) => Math.abs(q[1]))), x0 = 250, x1 = 560, xm = (x0 + x1) / 2;
    c.font = FNT(20, 600); items.forEach(([t, v, col], q) => { const y = 72 + q * 42, wv = v / vm * (x1 - x0) / 2; c.fillStyle = "#334155"; c.textAlign = "left"; c.fillText(t, 24, y + 6); c.fillStyle = col;
      c.fillRect(Math.min(xm, xm + wv), y + 4, Math.abs(wv), 26); c.fillStyle = "#0f172a"; c.textAlign = v >= 0 ? "left" : "right"; c.fillText(nf(v, 1), v >= 0 ? xm + wv + 6 : xm + wv - 6, y + 6); });
    c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); c.moveTo(xm, 66); c.lineTo(xm, 72 + 6 * 42); c.stroke(); c.textAlign = "left"; c.font = FNT(18, 600); c.fillStyle = "#64748b"; c.fillText("сая м³/жил",
      x1 - 90, 330);
    const gx = 600, gy = 70, gw = 390, gh = 250, T0 = +P.yrs, am = Math.max(AL[NL - 1] * 1.05, 1); c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(gx, gy, gw, gh);
    c.fillStyle = "#0f172a"; c.font = FNT(20, 700); c.fillText("Нуурын талбай, км²", gx + 6, gy + 6); c.strokeStyle = "#2563eb"; c.lineWidth = 2.5; c.beginPath();
    for (let q = 0; q <= i; q += 3) { const x = gx + sim.t[q] / T0 * gw, y = gy + gh - sim.a.A[q] / am * gh; q ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    const ya = gy + gh - AL[NL - 1] / am * gh; c.strokeStyle = "#0891b2"; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(gx, ya); c.lineTo(gx + gw, ya); c.stroke(); c.setLineDash([]); c.fillStyle = "#0891b2";
      c.font = FNT(16, 700);
    c.fillText("босгон дахь талбай", gx + gw - 160, ya - 22);
    if (+P.pred > 0) { const yp = gy + gh - +P.pred / am * gh; c.strokeStyle = "#dc2626"; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(gx, yp); c.lineTo(gx + gw, yp); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#dc2626"; c.fillText("таны таамаг", gx + 6, yp + 4); }
    const F = sim.fin; c.font = FNT(21, 700); c.fillStyle = "#0f172a"; let y = 360;
    for (const t of [`Босго (гарц): ${nf(sill, 1)} м · талбай ${nf(AL[NL - 1], 1)} км² · эзлэхүүн ${nf(VL[NL - 1], 0)} сая м³`, `Одоо: түвшин ${nf(sim.a.h[i] - sill, 2)} м, талбай ${nf(sim.a.A[i],
      1)} км², V ${nf(sim.s.V[i], 0)} сая м³`,
      `Сүүлийн 10 жил: талбай ${nf(F.A, 1)} км², гарах урсац ${nf(F.Qo, 2)} м³/с, σ(h) = ${nf(F.sd, 2)} м`, `Усны солилцооны хугацаа τ = V/Q ≈ ${nf(F.V / Math.max(0.01, +P.qin * YS), 1)} жил`]) { c.fillText(textFit(c,
        t, cw - 48), 24, y); y += 40; }
    c.fillStyle = "#64748b"; c.font = FNT(18, 600); c.fillText("Түвшин–талбайн муруй DEM-ээс; хур, ууршилтыг нуурын гадаргад, сарын хуваарилалтаар (сургалтын утга).", 24, ch - 40); bd.dirty();
  }
  function rec() {
    const F = sim.fin, closed = F.sp < 0.02, pr = +P.pred;
    X.row([SCN[P.scn].split(" (")[0], nf(+P.qin, 1), nf(+P.pr, 0), nf(+P.ev, 0), nf(+P.wd, 1), nf(F.h - sill, 2), nf(F.A, 1), closed ? nf(F.Aeq, 1) : "халина", nf(F.Qo, 2)]);
    st.log.push([P.scn, +P.qin, +P.pr, +P.ev, +P.wd, +P.cv, +(F.h - sill).toFixed(3), +F.A.toFixed(3), closed ? 1 : 0, pr, +F.sd.toFixed(4), Number.isFinite(F.Aeq) ? +F.Aeq.toFixed(3) : -1]);
      if (st.log.length > 30) st.log.shift();
    X.step(2); if (pr > 0) X.step(3); X.note(closed ? `Битүү нуур: тэнцвэрийн талбай ${nf(F.A, 1)} км² (онол ${nf(F.Aeq, 1)} км²)` : `Нуур босгоор халж урсана: дундаж гарах урсац ${nf(F.Qo, 2)} м³/с`);
  }
  function score() {
    const L0 = st.log, key = (q) => q.slice(0, 6).join("|"), c1 = new Set(L0.map(key)).size >= 3, cl = L0.filter((q) => q[8] && q[9] > 0), best = cl.reduce((a, q) => Math.min(a, Math.abs(q[9] / q[7] - 1)), Infinity),
      c2 = best <= 0.1;
    const c3 = L0.some((a) => L0.some((b) => a[4] !== b[4] && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3])), c4 = L0.some((q) => q[8]) && L0.some((q) => !q[8]), c5 = L0.some((q) => q[0] === "warm"),
      c6 = L0.some((q) => q[5] >= 0.3);
    const sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 10 : 0) + (c6 ? 10 : 0), bc = cl.find((q) => Math.abs(q[9] / q[7] - 1) === best);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 3 өөр хувилбарыг бүртгэсэн (20)<br>${ok(c2)} Битүү нуурын тэнцвэрийн талбайг урьдчилан тооцсон, зөрүү ≤ 10 % (25)` +
      (bc ? ` — таамаг ${nf(bc[9], 1)} км², загвар ${nf(bc[7], 1)} км², онол A = (Q − W)/(E − P) = ${nf(bc[11], 1)} км²` : "") + "<br>" +
      `${ok(c3)} Ус ашиглалтын нөлөөг (бусад нөхцөл ижил) харьцуулсан (15)<br>${ok(c4)} Битүү ба урсгалтай (босгоор халих) горимыг хоёуланг нь бүртгэсэн (20)<br>${ok(c5)} Дулаарлын хувилбарыг загварчилсан (10)<br>` +
      `${ok(c6)} Жил хоорондын хэлбэлзэл CV ≥ 0.3 үед түвшний хэлбэлзлийг (σ) бүртгэсэн (10)<br>` +
      `Лавлах: битүү нуурын тэнцвэрт Q<sub>орох</sub> − W = (E − P)·F; ууршилт нэмэгдэх эсвэл ус ашиглалтаас талбай шугаман буурч, ` +
      "түвшин түвшин–талбайн муруйгаар хамааралтай буурна (жишээ: Арал тэнгис 1960–2010 онд усалгаанаас талбайн 90 %-ийг алдсан).");
    X.step(5);
  }
  return {
    title: "Нуурын усны түвшин: усны тэнцвэрийн олон жилийн загвар",
    goal: "Нуурын <b>усны тэнцвэр</b>-ийг (орох урсац, хур тунадас, ууршилт, гарах урсац, ус ашиглалт) сарын алхамтай олон жилээр загварчилж <b>түвшин, талбай</b> хэрхэн өөрчлөгдөхийг судлах; " +
      "битүү нуурын <b>тэнцвэрийн талбай</b>-г урьдчилан тооцож загвартай харьцуулах; уур амьсгалын өөрчлөлт, ус ашиглалтын нөлөөг үнэлэх.",
    kit: ["Нуурын ай савын DEM 14.4 × 14.4 км (сургалтын загвар)", "Түвшин–талбай–эзлэхүүний муруй (DEM-ээс)", "Системийн динамикийн загвар (RK4, Δt = 1 сар)", "Усны түвшний рейк, ууршилтын сав, хур тунадас хэмжигч",
      "Усны тэнцвэрийн самбар"],
    theory: "<b>Усны тэнцвэр:</b> dV/dt = Q<sub>орох</sub> + P·F(h) − E·F(h) − Q<sub>гарах</sub> − W. Түвшин h = h(V), талбай F = F(h) — DEM-ээс байгуулсан муруй.<br>" +
      "<b>Гарах урсац:</b> түвшин босгоос (гарцын хамгийн нам цэг) дээш гарвал Q<sub>гарах</sub> = C·b·(h − h<sub>б</sub>)<sup>1.5</sup> (халиагуурын томьёо, C·b = 42.5 м<sup>1.5</sup>/с — сургалтын утга).<br>" +
      "<b>Битүү нуурын тэнцвэр</b> (Q<sub>гарах</sub> = 0): F<sub>тэнцв</sub> = (Q<sub>орох</sub> − W) / (E − P); Q (м³/с) × 31.536 = сая м³/жил. " +
      "E > P үед нуур өөрөө «зохицуулагдана»: талбай нь орох усанд тохирох хэмжээнд тогтоно.<br>" +
      "<b>Улирал:</b> урсац хавар-зун (цас, бороо), ууршилт мөсгүй үед (5–9 сар), хур тунадас 6–8 сард төвлөрнө. <b>Солилцооны хугацаа</b> τ = V/Q<sub>орох</sub>.",
    safety: "Компьютерийн загвар. Ууршилт, хур тунадасны жинхэнэ утгыг ууршилтын сав (коэффициент ≈ 0.7), хур тунадас хэмжигчийн олон жилийн цуваагаар тодорхойлно. " +
      "Нуурын эрэг, мөсөн дээр хэмжилт хийхдээ аврах хэрэгсэлтэй, 2-оос доошгүй хүнтэй ажиллана.",
    steps: ["Ай савын 3D загвар, гарцын босго, рейкийг ажиглана; «Тоглуулах»-аар олон жилийн түвшний өөрчлөлтийг харна.", "Орох урсац, хур тунадас, ууршилт, ус ашиглалтыг өөрчилж түвшний графикийг харьцуулна.",
      "«Хувилбар бүртгэх» — эцсийн түвшин, талбай, гарах урсацыг бүртгэнэ (≥ 3 хувилбар).", "F = (Q − W)/(E − P) томьёогоор тэнцвэрийн талбайг тооцож «Таны таамаг»-т оруулаад бүртгэнэ.",
      "Дулаарал, жил хоорондын хэлбэлзлийн хувилбарыг загварчилна.", "«Дүгнэлт» — оноо ба онолын тэнцвэртэй харьцуулалт."],
    params: [
      { k: "qin", n: "Орох урсац (жилийн дундаж)", u: "м³/с", min: 0.2, max: 6, step: 0.1, v: 1.2 },
      { k: "pr", n: "Хур тунадас (нуурын гадаргад)", u: "мм/жил", min: 50, max: 600, step: 10, v: 250 },
      { k: "ev", n: "Ууршилт (усны гадаргаас)", u: "мм/жил", min: 300, max: 1500, step: 10, v: 900 },
      { k: "wd", n: "Ус ашиглалт (усалгаа, уурхай)", u: "м³/с", min: 0, max: 2, step: 0.1, v: 0 },
      { k: "cv", n: "Жил хоорондын хэлбэлзэл (CV)", min: 0, max: 0.5, step: 0.05, v: 0.2 },
      { k: "scn", n: "Уур амьсгалын хувилбар", opts: Object.entries(SCN), v: "base" },
      { k: "h0", n: "Анхны түвшин (босгоос)", u: "м", min: -20, max: 0, step: 0.5, v: -4 },
      { k: "yrs", n: "Загварын хугацаа", opts: [[30, "30 жил"], [60, "60 жил"], [100, "100 жил"]], v: 60 },
      { k: "pred", n: "Таны таамаг: тэнцвэрийн талбай", u: "км²", min: 0, max: 150, step: 0.5, v: 0 },
    ],
    actions: [{ k: "play", n: "Тоглуулах", icon: "play", pri: true }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ ай сав", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Жил", y: "Түвшин (босгоос), м", type: "line", series: [{ n: "Нуурын түвшин", c: "#2563eb" }, { n: "Гарцын босго", c: "#0891b2" }, { n: "Таны таамаг (түвшин)", c: "#dc2626" }] },
    cols: ["Хувилбар", "Q, м³/с", "P, мм", "E, мм", "W, м³/с", "h (босгоос), м", "F, км²", "F тэнцв (онол), км²", "Q гарах, м³/с"],
    view: K.view({ w: 16.4, h: 8.4, target: [0.3, SM ? 2.4 : 1.3, 0], dir: [0, 0.9, 1] }),
    reset() { st.seed = seed0(); st.cur = 1; st.play = 0; st.log = []; X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "pred") { chart(); board(); X.step(3); return; } run(); X.step(k === "scn" || k === "cv" ? 4 : 1); },
    onAction(k) {
      if (k === "play") { if (st.play) { st.play = 0; X.act("play", { n: "Тоглуулах", icon: "play" }); } else { if (st.cur >= 1) st.cur = 0; st.play = 1; X.act("play", { n: "Зогсоох", icon: "pause" }); } X.step(0); }
      else if (k === "rec") rec(); else if (k === "chk") score();
      else if (k === "new") { st.seed = seed0(); st.cur = 1; st.play = 0; X.act("play", { n: "Тоглуулах", icon: "play" }); build(); X.note("Шинэ ай сав (seed)"); }
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05); if (!sim) return;
      if (st.play) { st.cur = Math.min(1, st.cur + dt / 8); gt += dt; if (gt >= 0.1 || st.cur >= 1) { gt = 0; show(false); } if (st.cur >= 1) { st.play = 0; X.act("play", { n: "Тоглуулах", icon: "play" }); } }
      const i = idx(), on = wm.visible, ev = +P.ev / 1500, w = N, yb = TT.g.position.y + TT.yOf(sim.a.h[i]);
      for (let q = 0; q < ep.length; q++) { const p = ep[q]; p.y += dt * (0.25 + 0.5 * ev); if (p.y > 0.9) { p.y = 0; p.k = Math.floor(p.r() * w * w); }
        if (!on || !(Lv[p.k] < Math.min(sill, sim.a.h[i]) && g.a[p.k] < sim.a.h[i]) || q > ep.length * (0.25 + 0.6 * ev)) { EP.hide(q); continue; } const v = TT.c2w(p.k % w, (p.k / w) | 0, 0); EP.set(q, v.x, yb + p.y,
          v.z); } EP.flush();
    },
    read: () => { if (!sim) return []; const i = idx(), F = sim.fin; return [["Загварын жил", nf(sim.t[i], 1), "жил"], ["Түвшин (босгоос)", nf(sim.a.h[i] - sill, 2), "м"], ["Нуурын талбай", nf(sim.a.A[i], 1), "км²"],
      ["Эзлэхүүн", nf(sim.s.V[i], 0), "сая м³"], ["Гарах урсац (одоо)", nf(sim.a.Qo[i] / YS, 2), "м³/с"], ["Сүүлийн 10 жилийн талбай", nf(F.A, 1), "км²"], ["Горим",
        F.sp < 0.02 ? "битүү (гарах урсацгүй)" : "урсгалтай (халина)"]]; },
    busy: () => !!st.play,
    snap: () => pack({ seed: st.seed, cur: +st.cur.toFixed(4), play: st.play, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.cur = num(s.cur, 0, 1, 1); st.play = s.play ? 1 : 0; X.act("play", st.play ? { n: "Зогсоох",
        icon: "pause" } : { n: "Тоглуулах", icon: "play" });
      st.log = arr(s.log, 30).filter((q) => Array.isArray(q) && q.length >= 12).map((q) => [oneOf(q[0], Object.keys(SCN), "base"), num(q[1], 0, 10, 1), num(q[2], 0, 1e3, 250), num(q[3], 0, 2e3, 900), num(q[4], 0, 5, 0),
        num(q[5], 0, 1, 0), num(q[6], -1e3, 1e3, 0), num(q[7], 0, 1e4, 0), q[8] ? 1 : 0, num(q[9], 0, 1e3, 0), num(q[10], 0, 1e3, 0), num(q[11], -1, 1e6, -1)]);
      if (sd !== st.seed) { st.seed = sd; build(); } else show(true);
    },
  };
};

/* ======================= infil — нэвчилт: давхар цагираг инфильтрометр, Хортоны муруй ======================= */
// хөрсний Хортоны параметр (сургалтын утга): f0, fc — мм/ц, k — 1/ц; lat — гадна цагирааггүй үеийн хажуугийн тархалтын нэмэгдэл;
// dq — чийгийн дутагдал θs − θi (хуурай хөрсөнд); fb — FAO-ийн жишиг ангиллын дугаар
const SOIL = {
  sand: { n: "Элс", f0: 280, fc: 45, k: 4, lat: 0.14, dq: 0.35, c: "#d9bc84", c2: "#b89a62", gr: 0.9, fb: 0 },
  sl: { n: "Элсэнцэр", f0: 160, fc: 24, k: 3.5, lat: 0.22, dq: 0.33, c: "#b48a5a", c2: "#8f6a42", gr: 0.6, fb: 1 },
  loam: { n: "Шавранцар", f0: 90, fc: 13, k: 3, lat: 0.3, dq: 0.3, c: "#8d6744", c2: "#674a30", gr: 0.35, fb: 2 },
  clay: { n: "Шавар", f0: 45, fc: 2.6, k: 2.2, lat: 0.4, dq: 0.22, c: "#7d6e60", c2: "#5c5046", gr: 0.1, fb: 4 },
  comp: { n: "Талхлагдсан бэлчээр", f0: 30, fc: 1.6, k: 3, lat: 0.35, dq: 0.18, c: "#6e5d4a", c2: "#4f4336", gr: 0.15, fb: 4 },
}, SK = Object.keys(SOIL);
const MOI = { dry: ["Хуурай", 1], mid: ["Дунд чийгтэй", 0.7], wet: ["Нойтон (борооны дараа)", 0.45] }, MOK = Object.keys(MOI);
const FAO = [[30, Infinity, "элс (> 30)"], [20, 30, "элсэнцэр (20–30)"], [10, 20, "шавранцар (10–20)"], [5, 10, "шаварлаг шавранцар (5–10)"], [1, 5, "шавар (1–5)"], [0, 1, "маш удаан (< 1)"]];
const faoI = (f) => { const i = FAO.findIndex((q) => f >= q[0] && f < q[1]); return i < 0 ? 5 : i; };
const SCHED = [1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 40, 50, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300, 360];
const arw = (c, x0, y0, x1, y1) => { const a = Math.atan2(y1 - y0, x1 - x0); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.beginPath(); c.moveTo(x1, y1);
  c.lineTo(x1 - 11 * Math.cos(a - 0.45), y1 - 11 * Math.sin(a - 0.45)); c.lineTo(x1 - 11 * Math.cos(a + 0.45), y1 - 11 * Math.sin(a + 0.45)); c.closePath(); c.fill(); };
// хагас цагираг (урд зүсэлттэй): r0 = 0 бол хагас диск; суурь y = 0, өндөр 1 (scale.y-аар)
const halfRing = (r0, r1, h = 1) => { const s = new T.Shape(); s.absarc(0, 0, r1, 0, Math.PI, false); if (r0 > 0) s.absarc(0, 0, r0, Math.PI, 0, true); else s.lineTo(r1, 0);
  const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 36 }); g.rotateX(-Math.PI / 2); return g; };
M.infil = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), W = 10, H = 5, Z0 = -2.6, Z1 = 1.2, RI = 1.5, RO = 3, H0 = 100, HMIN = 50, TMAX = 360, NR = 40;
  const st = { seed: seed0(), tid: 1, rd: [0], tests: [] };
  let p = null, RD = [], ht = H0, ref = H0, fills = 0, anim = null, gt = 0, vt = 0, vl = H0, fcv = null, ftx = null, topM = null, wIn = null, wOut = null, rgO = null, ptr = null, dv = null, sup = null;
  const lb = {};
  function par(soil, moist, outer, tid) {
    const s = SOIL[soil], r = rx(hash(st.seed, "inf", soil, tid)), v = () => clamp(1 + 0.12 * r.g(), 0.7, 1.3), m = MOI[moist][1], fc = s.fc * v();
    const f0 = Math.max(fc * 1.5, fc + (s.f0 * v() - fc) * m), k = s.k * v(), lat = s.lat * v(); return { fc, f0, k, lat: outer ? 0 : lat, dq: s.dq * m };
  }
  const Fc = (q, t) => { const h = t / 60; return q.fc * h + (q.f0 - q.fc) / q.k * (1 - Math.exp(-q.k * h)); }, Fm = (q, t) => Fc(q, t) * (1 + q.lat);
  const zfr = (t) => (p ? Fc(p, t) / p.dq / 100 : 0); // чийгшлийн фронтын гүн, дм
  const lastT = () => st.rd[st.rd.length - 1], tl = () => `№${st.tid} ${SOIL[P.soil].n}`;
  function series() { // уншилтын цувааг хугацаанаас дахин тооцно (seed-ээр тодорхой)
    p = par(P.soil, P.moist, !!P.outer, st.tid); const r = rx(hash(st.seed, "rd", st.tid)); RD = []; ht = H0; ref = H0; fills = 0; let F = 0;
    for (let i = 1; i < st.rd.length; i++) { const t0 = st.rd[i - 1], t1 = st.rd[i], hb = ht; ht -= Fm(p, t1) - Fm(p, t0); const hr = Math.round((ht + 0.2 * r.g()) * 10) / 10, dh = ref - hr;
      F += dh; const fill = hr < HMIN; RD.push({ t: t1, dt: t1 - t0, hr, dh, f: dh / (t1 - t0) * 60, F, fill, hb, ha: ht }); if (fill) { ht = H0; ref = H0; fills++; } else ref = hr; }
  }
  function next(want) { // дараагийн уншилт: ус дуусахаас өмнө (≥ 12 мм үлдэх) завсрыг богиносгоно
    const t = lastT(); if (t >= TMAX || st.rd.length > NR) return 0; let d = Math.min(want, TMAX - t);
    while (d > 1 && Fm(p, t + d) - Fm(p, t) > ht - 12) d = Math.max(1, Math.floor(d / 2));
    st.rd.push(t + d); series(); return d;
  }
  function fit(o) { // f̄ = fc + (f0 − fc)·(e^(−k t₁) − e^(−k t₂)) / (k Δt): k-г торон хайлтаар, fc ба f0-г шугаман МНК-оор
    if (o.length < 5) return null; let best = null; const fs = o.map((r) => r.f);
    for (let q = 0; q <= 160; q++) { const k = 0.2 * Math.pow(150, q / 160), xs = o.map((r) => { const a = (r.t - r.dt) / 60, b = r.t / 60; return (Math.exp(-k * a) - Math.exp(-k * b)) / (k * (b - a)); });
      const L = lsq(xs, fs); if (!(L.b > 0) || !(L.a >= 0)) continue; let e = 0; for (let i = 0; i < xs.length; i++) e += (fs[i] - L.a - L.b * xs[i]) ** 2;
      if (!best || e < best.e) best = { e, k, fc: L.a, f0: L.a + L.b, r2: L.r2 }; }
    return best;
  }
  const fitCur = () => st.tests.find((q) => q[3] === st.tid) || null;
  const steady = (o, k) => { if (o.length < 3) return false; const a = o[o.length - 1].f, b = o[o.length - 2].f; return Math.abs(a - b) <= 0.1 * Math.max(a, 1e-6) && o[o.length - 1].t >= 180 / k; };
  function build() {
    if (!fcv) {
      fcv = document.createElement("canvas"); fcv.width = G.low ? 512 : 1024; fcv.height = fcv.width / 2; ftx = new T.CanvasTexture(fcv); ftx.encoding = T.sRGBEncoding;
      topM = K.own("#8d6744", { r: 0.95 }); const bx = new T.Mesh(new T.BoxGeometry(W, H, Z1 - Z0).translate(0, H / 2, 0), topM); bx.position.z = (Z0 + Z1) / 2; bx.receiveShadow = true; K.root.add(bx);
      X.tag(bx, "Туршилтын талбайн хөрс — урд талд нь зүсэлт (цагираг, чийгшлийн фронт)");
      const fm = new T.Mesh(new T.PlaneGeometry(W, H), K.own("#ffffff", { r: 0.9, map: ftx })); fm.position.set(0, H / 2, Z1 + 0.004); K.root.add(fm);
      X.tag(fm, "Хөрсний босоо зүсэлт: харанхуй хэсэг — ус шингэсэн бүс, тасархай шугам — чийгшлийн фронт");
      const rm = K.own("#94a3b8", { m: 0.75, r: 0.32 }), ri = new T.Mesh(halfRing(RI - 0.03, RI + 0.03, 2.4), rm); ri.position.set(0, H - 0.8, Z1); ri.castShadow = true; K.root.add(ri);
      X.tag(ri, "Дотор цагираг Ø 30 см — нэвчилтийг зөвхөн үүнд хэмжинэ");
      rgO = new T.Mesh(halfRing(RO - 0.03, RO + 0.03, 2.4), rm); rgO.position.set(0, H - 0.8, Z1); rgO.castShadow = true; K.root.add(rgO);
      X.tag(rgO, "Гадна (хамгаалалтын) цагираг Ø 60 см — хажуу тийш тархалтыг саармагжуулна");
      const wm = K.own("#3b82f6", { op: 0.42, r: 0.08, m: 0.05 }); wIn = new T.Mesh(halfRing(0, RI - 0.035), wm); wIn.position.set(0, H, Z1 - 0.002); wIn.renderOrder = 3; K.root.add(wIn);
      wOut = new T.Mesh(halfRing(RI + 0.035, RO - 0.035), wm); wOut.position.set(0, H, Z1 - 0.002); wOut.renderOrder = 3; K.root.add(wOut); X.tag(wIn, "Дотор цагиргийн ус — түвшний бууралт = нэвчилт");
      const rc = document.createElement("canvas"); rc.width = 64; rc.height = 512; const c = rc.getContext("2d"); c.fillStyle = "#facc15"; c.fillRect(0, 0, 64, 512); c.fillStyle = "#111827"; c.font = FNT(20, 800);
      for (let mm = 0; mm <= 200; mm += 5) { const y = 512 - mm / 200 * 512; c.fillRect(0, y - 1, mm % 50 ? (mm % 10 ? 14 : 24) : 36, 2); if (mm % 50 === 0 && mm > 0 && mm < 200) c.fillText(String(mm), 30, y + 7); }
      const rt = new T.CanvasTexture(rc); rt.encoding = T.sRGBEncoding; const ru = new T.Mesh(new T.BoxGeometry(0.16, 2, 0.02).translate(0, 1, 0), K.own("#ffffff", { r: 0.6, map: rt }));
      ru.position.set(0.95, H, Z1 - 0.75); K.root.add(ru); X.tag(ru, "Түвшний шугам (мм) ба дэгээт хэмжигч — 0.1 мм нарийвчлалтай");
      ptr = X.sphere(0.06, "#dc2626", { e: "#dc2626", ei: 0.4 }); ptr.position.set(0.88, H + 1, Z1 - 0.72); K.root.add(ptr);
      dv = X.device({ w: 1.6, h: 1.0, d: 0.5, screen: { w: 1.4, h: 0.66, px: 256, bg: "#0b1220", fg: "#a7f3d0" } }); dv.g.position.set(-4.1, H, Z1 - 0.5); K.root.add(dv.g); X.tag(dv.g, "Секундомер ба уншилтын дэлгэц");
      sup = X.vessel("cyl", { r: 0.36, h: 2.6, level: 0.85, color: "#93c5fd" }); sup.g.position.set(4.2, H, Z1 - 0.7); K.root.add(sup.g); X.tag(sup.g, "Усны нөөцийн хэмжээст сав (дүүргэх ус)");
      lb.ri = K.label("Дотор цагираг Ø 30 см", [0.2, H + 2.0, Z1 - 0.3], { wide: true }); lb.ro = K.label("Гадна цагираг Ø 60 см", [-2.4, H + 1.9, Z1 - 0.6], { wide: true });
      lb.wf = K.label("", [0, H, Z1 + 0.1]).show(false);
    }
    series(); vt = lastT(); vl = ht; anim = null; topM.color.copy(X.col(SOIL[P.soil].c)); refresh();
  }
  function face() {
    const c = fcv.getContext("2d"), w = fcv.width, h = fcv.height, s = SOIL[P.soil], sx = w / W, sy = h / H, px = (x) => (x + W / 2) * sx, r = rx(hash(st.seed, "grain", P.soil)), u = w / 1024;
    c.fillStyle = s.c; c.fillRect(0, 0, w, h); const gA = c.createLinearGradient(0, 0, 0, 1.4 * sy); gA.addColorStop(0, s.c2); gA.addColorStop(1, s.c); c.fillStyle = gA; c.fillRect(0, 0, w, 1.4 * sy);
    c.fillStyle = "rgba(0,0,0,.2)"; const ng = Math.round(900 * s.gr + 200); for (let q = 0; q < ng; q++) { const z = (1 + 2.6 * s.gr) * u * (0.6 + r()); c.fillRect(r() * w, r() * h, z, z); }
    if (P.soil === "comp") { c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 2 * u; for (let y = 0.15; y < 1.2; y += 0.12) { c.beginPath(); c.moveTo(0, y * sy); c.lineTo(w, y * sy); c.stroke(); } }
    const zf = Math.min(H * 1.05, zfr(vt)), ed = P.outer ? RO : RI, sp = Math.max(0.05, zf * (P.outer ? 0.45 : 0.6 + 1.5 * p.lat));
    const dAt = (x) => { const a = Math.abs(x); if (a <= ed) return a > RI ? zf * 0.96 : zf; const q = (a - ed) / sp; return q >= 1 ? 0 : zf * 0.96 * Math.sqrt(1 - q * q); };
    if (zf > 0.01) { const path = () => { c.beginPath(); for (let q = 0; q <= 160; q++) { const x = -W / 2 + q / 160 * W, y = Math.min(h, dAt(x) * sy); q ? c.lineTo(px(x), y) : c.moveTo(px(x), y); } };
      path(); c.lineTo(w, 0); c.lineTo(0, 0); c.closePath(); c.fillStyle = "rgba(23,37,84,.42)"; c.fill(); c.strokeStyle = "#bfdbfe"; c.lineWidth = 3 * u; c.setLineDash([12 * u, 8 * u]); path(); c.stroke();
        c.setLineDash([]); }
    c.fillStyle = "#334155"; for (const x of P.outer ? [-RO, -RI, RI, RO] : [-RI, RI]) c.fillRect(px(x) - 3 * u, 0, 6 * u, 0.8 * sy);
    const Lr = Math.min(zf * 0.8, 2.6) * sy; c.strokeStyle = c.fillStyle = "#e0f2fe"; c.lineWidth = 3 * u;
    if (Lr > 30 * u) for (const x of [-0.9, 0, 0.9]) { const a = P.outer ? 0 : x * 0.5, x0 = px(x), y0 = 0.3 * sy; arw(c, x0, y0, x0 + Math.sin(a) * Lr, y0 + Math.cos(a) * Lr); }
    if (!P.outer && Lr > 30 * u) for (const sg of [-1, 1]) { const x0 = px(sg * (RI + 0.1)), y0 = 0.9 * sy; arw(c, x0, y0, x0 + sg * Lr * 0.55, y0 + Lr * 0.35); }
    c.fillStyle = "#f8fafc"; c.font = FNT(Math.round(20 * u), 700); c.textAlign = "left"; c.textBaseline = "middle";
    for (let d = 1; d < H; d++) { c.fillRect(0, d * sy - 1, 18 * u, 2 * u); c.fillText(`${d * 10} см`, 24 * u, d * sy); }
    ftx.needsUpdate = true;
  }
  function visual() {
    wIn.scale.y = Math.max(0.02, vl / 100); ptr.position.y = H + vl / 100; wOut.visible = rgO.visible = !!P.outer; face();
    const o = RD[RD.length - 1], zf = zfr(vt); dv.scr.set([`t = ${nf(vt, anim ? 1 : 0)} мин`, `h = ${nf(anim ? vl : ref, 1)} мм`, o && !anim ? `f = ${nf(o.f, 1)} мм/ц` : "f = …"]);
    lb.wf.at([RI + 1.8, H - Math.min(zf, H - 0.4), Z1 + 0.12]).set(`Чийгшлийн фронт ≈ ${nf(zf * 10, 0)} см`).show(zf > 0.3 && zf < H - 0.4); sup.setLevel(clamp(0.85 - 0.05 * fills, 0.1, 0.85));
  }
  function legend() {
    const c = ovClear(ov), s = SOIL[P.soil]; ov.title(SM ? s.n : `Хөрсний зүсэлт: ${s.n}, ${MOI[P.moist][0].toLowerCase()}`);
    swatches(c, ov.W, ov.H, [["Хөрс", s.c], ["Ус шингэсэн", KIT.mixc(s.c, "#172554", 0.42)], ["Цагираг дахь ус", "#3b82f6"]]);
  }
  function chart() {
    X.plotSet(0, RD.map((o) => [+(o.t - o.dt / 2).toFixed(2), +o.f.toFixed(3)])); const q = fitCur(), tE = Math.max(30, lastT());
    if (q) { const [f0, fc, k] = [q[5], q[6], q[7]]; X.plotSet(1, Array.from({ length: 41 }, (_, i) => { const t = tE * i / 40; return [+t.toFixed(2), +(fc + (f0 - fc) * Math.exp(-k * t / 60)).toFixed(3)]; }));
      X.plotSet(2, [[0, +fc.toFixed(3)], [+tE.toFixed(2), +fc.toFixed(3)]]); } else { X.plotSet(1, []); X.plotSet(2, []); }
  }
  const bd = G.board(1024, 440, { w: 8, at: [0.8, H + 0.02, Z0 - 0.3], tilt: -0.1, title: "Нэвчилтийн туршилтуудын харьцуулалт" });
  function board() {
    const c = bd.ctx, cw = bd.cw, ch = bd.ch, q = fitCur(); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, cw, ch); c.fillStyle = "#0f172a"; c.font = FNT(26, 800); c.textAlign = "left"; c.textBaseline = "top";
    c.fillText("Хортоны тэгшитгэл: f(t) = fc + (f0 − fc)·e^(−k·t)", 24, 14); c.font = FNT(19, 600); c.fillStyle = "#334155";
    c.fillText(textFit(c, `${tl()}, ${MOI[P.moist][0].toLowerCase()}, ${P.outer ? "2 цагираг" : "гадна цагирааггүй"} · ${RD.length} уншилт, ${lastT()} мин` +
      (q ? ` · f0 = ${nf(q[5], 0)}, fc = ${nf(q[6], 1)} мм/ц, k = ${nf(q[7], 2)} 1/ц, R² = ${nf(q[8], 3)}` : " · тааруулаагүй"), cw - 48), 24, 50);
    const L0 = st.tests.slice(-8), x0 = 250, x1 = 640, lx = (f) => x0 + clamp(Math.log10(Math.max(f, 0.5) / 0.5) / Math.log10(800), 0, 1) * (x1 - x0);
    c.font = FNT(17, 700); c.fillStyle = "#64748b"; c.fillText("fc (бараан) ба f0 (цайвар), мм/ц — логарифм хуваарь", 24, 86);
    if (!L0.length) { c.fillStyle = "#94a3b8"; c.font = FNT(20, 600); c.fillText("«Хортоны муруй тааруулах» дарж туршилтаа бүртгэнэ үү", 24, 150); }
    L0.forEach((t, i) => { const y = 116 + i * 39, s = SOIL[t[0]]; c.fillStyle = "#334155"; c.font = FNT(17, 600); c.fillText(textFit(c, `№${t[3]} ${s.n}${t[2] ? "" : " (1 цаг.)"}`, x0 - 34), 24, y + 6);
      c.fillStyle = KIT.mixc(s.c, "#ffffff", 0.5); c.fillRect(x0, y + 3, lx(t[5]) - x0, 26); c.fillStyle = s.c2; c.fillRect(x0, y + 3, lx(t[6]) - x0, 26);
      c.fillStyle = "#0f172a"; c.fillText(nf(t[6], 1), Math.min(lx(t[6]) + 6, x1 - 40), y + 6); c.fillStyle = faoI(t[6]) === s.fb ? "#16a34a" : "#dc2626"; c.fillText(faoI(t[6]) === s.fb ? "✓" : "✗", x1 + 8, y + 6); });
    const tx = 690; c.fillStyle = "#0f172a"; c.font = FNT(19, 800); c.fillText("FAO жишиг: тогтвортой нэвчилт", tx, 90); c.font = FNT(18, 600);
    FAO.slice(0, 5).forEach((f, i) => { const y = 124 + i * 36; c.fillStyle = i % 2 ? "#f1f5f9" : "#e2e8f0"; c.fillRect(tx - 6, y - 4, 320, 32); c.fillStyle = "#334155"; c.fillText(f[2].replace(" (", " — ").replace(")",
      " мм/ц"), tx, y + 2); });
    c.fillStyle = "#64748b"; c.font = FNT(16, 600); c.fillText(textFit(c, "Хөрсний параметр нь сургалтын утга; ✓ — тааруулсан fc жишиг ангилалдаа таарсан.", cw - 48), 24, ch - 34); bd.dirty();
  }
  function refresh() { visual(); legend(); chart(); board(); }
  function row(o) { X.row([tl(), o.t, o.dt, nf(o.hr, 1), nf(o.dh, 1), nf(o.f, 1), nf(o.F, 1), o.fill ? "↻ 100 мм хүртэл дүүргэв" : "—"]); }
  function newTest(msg) { st.tid = Math.min(st.tid + 1, 9999); st.rd = [0]; series(); vt = 0; vl = H0; anim = null; topM.color.copy(X.col(SOIL[P.soil].c)); refresh(); if (msg) X.note(msg); }
  function doFit() {
    const f = fit(RD); if (!f) { X.note(RD.length < 5 ? "Тааруулахад дор хаяж 5 уншилт хэрэгтэй" : "Хортоны муруйг тааруулж чадсангүй — уншилтыг үргэлжлүүлнэ үү", true); return; }
    const rec = [P.soil, P.moist, P.outer ? 1 : 0, st.tid, RD.length, +f.f0.toFixed(4), +f.fc.toFixed(4), +f.k.toFixed(4), +f.r2.toFixed(5), lastT(), steady(RD, f.k) ? 1 : 0];
    st.tests = st.tests.filter((q) => q[3] !== st.tid).concat([rec]).slice(-20); X.step(2);
    if (new Set(st.tests.filter((q) => q[2]).map((q) => q[0])).size >= 3) X.step(3); if (st.tests.some((a) => st.tests.some((b) => b[0] === a[0] && (b[1] !== a[1] || b[2] !== a[2])))) X.step(4);
    X.note(`Хортон: f0 = ${nf(f.f0, 0)} мм/ц, fc = ${nf(f.fc, 1)} мм/ц, k = ${nf(f.k, 2)} 1/ц, R² = ${nf(f.r2, 3)} → FAO: ${FAO[faoI(f.fc)][2]}` + (rec[10] ? "" : " (тогтвортой хурдад хүрээгүй байж магадгүй)"));
    chart(); board();
  }
  function score() {
    const L0 = st.tests, wo = L0.filter((q) => q[2]), er = (q) => { const t = par(q[0], q[1], true, q[3]); return q[6] / t.fc - 1; };
    const c1 = new Set(wo.map((q) => q[0])).size >= 3, c2 = L0.filter((q) => q[8] >= 0.95).length >= 2, c3 = L0.some((q) => q[10]), c4 = wo.some((q) => Math.abs(er(q)) <= 0.15);
    const c5 = L0.some((a) => a[2] && L0.some((b) => !b[2] && b[0] === a[0])), c6 = L0.some((a) => L0.some((b) => b[0] === a[0] && b[1] !== a[1]));
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    const ls = L0.slice(-8).map((q) => `№${q[3]} ${SOIL[q[0]].n}, ${MOI[q[1]][0].toLowerCase()}, ${q[2] ? "2 цагираг" : "1 цагираг"}: fc = ${nf(q[6], 1)} мм/ц (загварын ${nf(par(q[0], q[1], true, q[3]).fc, 1)}, ` +
      `${er(q) >= 0 ? "+" : ""}${nf(er(q) * 100, 0)} %), k = ${nf(q[7], 2)} 1/ц, R² = ${nf(q[8], 3)} — FAO ${FAO[faoI(q[6])][2]} ${ok(faoI(q[6]) === SOIL[q[0]].fb)}`);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} 2 цагиргаар ≥ 3 төрлийн хөрсөнд Хортоны муруй тааруулсан (20)<br>${ok(c2)} ≥ 2 тааруулгын R² ≥ 0.95 (20)<br>` +
      `${ok(c3)} Тогтвортой нэвчилтэд хүртэл хэмжсэн: сүүлийн 2 уншилт ≤ 10 % зөрүүтэй, t ≥ 3/k (15)<br>${ok(c4)} Тааруулсан fc загварын утгаас ≤ 15 % зөрсөн (15)<br>` +
      `${ok(c5)} Нэг хөрсөнд гадна цагирагтай ба цагирааггүй харьцуулсан (15)<br>${ok(c6)} Нэг хөрсөнд анхны өөр чийгтэй харьцуулсан (15)<br>` + (ls.length ? ls.join("<br>") + "<br>" : "") +
      "Лавлах: гадна цагираггүй бол хажуу тийш тархалтаас f 10–40 % хэтэрнэ; анхны чийг нь зөвхөн эхний f0-г бууруулж, fc (≈ ханасан шүүрэлт K<sub>s</sub>) бараг өөрчлөгдөхгүй.");
    X.step(5);
  }
  return {
    title: "Нэвчилт: давхар цагираг инфильтрометр, Хортоны муруй",
    goal: "<b>Давхар цагираг инфильтрометр</b>-ээр дотор цагиргийн усны түвшний бууралтыг хугацаагаар хэмжиж <b>нэвчилтийн хурд</b> f(t)-г тооцох; " +
      "<b>Хортоны тэгшитгэл</b>-ийг тааруулж f0, fc, k-г олох; хөрсний төрөл, анхны чийг, гадна цагирагийн нөлөөг харьцуулж FAO-ийн жишигтэй тулгах.",
    kit: ["Дотор (Ø 30 см) ба гадна (Ø 60 см) ган цагираг, суулгах банз, алх", "Дэгээт түвшин хэмжигч (0.1 мм), түвшний шугам", "Секундомер, уншилтын хуудас",
      "Усны нөөцийн хэмжээст сав", "Хөрсний 5 төрөл (параметр нь сургалтын утга)"],
    theory: "<b>Нэвчилтийн хурд:</b> f = Δh/Δt (мм/ц) — дотор цагираг дахь усны түвшний бууралт; хуримтлагдсан нэвчилт F = ΣΔh.<br>" +
      "<b>Хортон:</b> f(t) = f<sub>c</sub> + (f<sub>0</sub> − f<sub>c</sub>)·e<sup>−kt</sup>; F(t) = f<sub>c</sub>t + (f<sub>0</sub> − f<sub>c</sub>)(1 − e<sup>−kt</sup>)/k. " +
      "Завсрын дундаж f̄ = f<sub>c</sub> + (f<sub>0</sub> − f<sub>c</sub>)(e<sup>−kt₁</sup> − e<sup>−kt₂</sup>)/(kΔt) — k-г хайлтаар, f<sub>0</sub>, f<sub>c</sub>-г МНК-оор олно.<br>" +
      "<b>Гадна цагираг</b> нь дотор цагиргийн доорх урсгалыг босоо байлгаж, хажуу тийш тархалтын хэтрүүлэлтийг арилгана. <b>Тогтвортой хурд</b> f<sub>c</sub> ≈ ханасан хөрсний шүүрэлтийн коэффициент.<br>" +
      "<b>FAO жишиг</b> (мм/ц): элс > 30, элсэнцэр 20–30, шавранцар 10–20, шаварлаг шавранцар 5–10, шавар 1–5. Чийгшлийн фронт z ≈ F/(θ<sub>s</sub> − θ<sub>i</sub>).",
    safety: "Цагирагийг банзан дээгүүр алхаар жигд, 5–10 см гүн суулгана — хөрсийг хагалах, гар хавчуулахаас болгоомжил. Ус асгахдаа хөрсний гадаргыг эвдэхгүйн тулд даавуу тавина. " +
      "Газар доорх кабель, шугам хоолой бүхий газарт цагираг суулгахгүй; туршилтын дараа талбайг тэгшилнэ.",
    steps: ["Хөрс, анхны чийг, гадна цагирагийг сонгож 3D зүсэлтээр цагиргийн суулгалтыг ажиглана.", "«Уншилт авах» (завсрыг сонгоно) эсвэл «Стандарт цуврал»-аар түвшний бууралтыг бүртгэнэ.",
      "«Хортоны муруй тааруулах» — f0, fc, k ба R²; график дээр муруйг шалгана.", "Хөрсний ≥ 3 төрлийг (2 цагиргаар) хэмжиж самбар дээр харьцуулна.",
      "Гадна цагираггүй ба өөр анхны чийгтэй хувилбарыг харьцуулна.", "«Дүгнэлт» — оноо ба FAO-ийн жишигтэй харьцуулалт."],
    params: [
      { k: "soil", n: "Хөрсний төрөл", opts: SK.map((k) => [k, SOIL[k].n]), v: "loam" },
      { k: "moist", n: "Анхны чийг", opts: MOK.map((k) => [k, MOI[k][0]]), v: "dry" },
      { k: "outer", n: "Гадна (хамгаалалтын) цагираг", bool: true, v: true },
      { k: "iv", n: "Уншилтын завсар", opts: [[1, "1 мин"], [2, "2 мин"], [5, "5 мин"], [10, "10 мин"], [15, "15 мин"], [30, "30 мин"], [60, "60 мин"]], v: 5 },
    ],
    actions: [{ k: "read", n: "Уншилт авах", icon: "play", pri: true }, { k: "auto", n: "Стандарт цуврал", icon: "bolt" }, { k: "fit", n: "Хортоны муруй тааруулах", icon: "calc" },
      { k: "newt", n: "Шинэ туршилт", icon: "x" }, { k: "new", n: "Шинэ талбай", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа t, мин", y: "Нэвчилтийн хурд f, мм/ц", type: "both", series: [{ n: "Хэмжсэн f (завсрын дундаж)", c: "#dc2626" }, { n: "Хортоны муруй", c: "#2563eb" }, { n: "fc — тогтвортой хурд",
      c: "#16a34a" }] },
    cols: ["Туршилт", "t, мин", "Δt, мин", "Уншилт h, мм", "Δh, мм", "f, мм/ц", "F, мм", "Тэмдэглэл"],
    view: K.view({ w: 14.6, h: 11, target: [0.4, SM ? 5.6 : 4.7, -0.6], dir: [0.12, 0.42, 1] }),
    reset() { st.seed = seed0(); st.tid = 1; st.rd = [0]; st.tests = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "soil" || k === "moist" || k === "outer") { newTest(`Шинэ туршилт №${st.tid + 1}: ${SOIL[P.soil].n}, ${MOI[P.moist][0].toLowerCase()}, ${P.outer ? "2 цагираг" : "гадна цагирааггүй"}`);
        X.step(k === "soil" ? 0 : 4); }
      else X.step(1);
    },
    onAction(k) {
      if (k === "read") { const t0 = lastT(), d = next(+P.iv); if (!d) { X.note("Туршилт дууссан (6 цаг эсвэл 40 уншилт) — «Хортоны муруй тааруулах» эсвэл «Шинэ туршилт»", true); return; }
        const o = RD[RD.length - 1]; row(o); anim = { t0, t1: o.t, h0: o.hb, h1: o.ha, k: 0 }; X.step(1);
        X.note(`${o.t} мин: Δh = ${nf(o.dh, 1)} мм / ${d} мин → f = ${nf(o.f, 1)} мм/ц` + (d < +P.iv ? ` (ус дуусахаас сэргийлж завсрыг ${d} мин болгов)` : "") + (o.fill ? "; 100 мм хүртэл дүүргэв" : ""));
        chart(); board(); legend(); }
      else if (k === "auto") { let i = 0, n = 0; const t0 = lastT();
        while (i < SCHED.length && st.rd.length <= NR) { const t = lastT(); if (SCHED[i] <= t) { i++; continue; } if (!next(SCHED[i] - t)) break; row(RD[RD.length - 1]); n++;
          const L = RD.slice(-3); if (L.length === 3 && lastT() >= 30) { const m = (L[0].f + L[1].f + L[2].f) / 3; if (L.every((o) => Math.abs(o.f - m) <= 0.05 * m)) break; } }
        if (!n) { X.note("Туршилт дууссан — «Шинэ туршилт» эхлүүлнэ үү", true); return; } const o = RD[RD.length - 1]; anim = { t0, t1: o.t, h0: o.hb, h1: o.ha, k: 0 }; X.step(1);
        X.note(`Стандарт цуврал: ${n} уншилт, ${lastT()} мин хүртэл; сүүлийн f = ${nf(o.f, 1)} мм/ц`); chart(); board(); legend(); }
      else if (k === "fit") doFit();
      else if (k === "newt") newTest(`Шинэ туршилт №${st.tid + 1}: цагиргийг шинэ цэгт суулгаж 100 мм хүртэл дүүргэв`);
      else if (k === "new") { st.seed = seed0(); st.tid = 1; st.rd = [0]; st.tests = []; X.clearRows(); build(); X.note("Шинэ туршилтын талбай (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!anim) return; anim.k += dt / 1.2; const a = Math.min(1, anim.k), e = a * a * (3 - 2 * a);
      vt = lerp(anim.t0, anim.t1, e); vl = lerp(anim.h0, anim.h1, e); if (a >= 1) { vt = anim.t1; vl = ht; anim = null; }
      gt += dt; if (gt >= 0.1 || !anim) { gt = 0; visual(); }
    },
    read: () => { const o = RD[RD.length - 1], q = fitCur(); return [["Туршилт", `${tl()} · ${RD.length} уншилт`], ["Хугацаа", String(lastT()), "мин"], ["Дотор цагиргийн түвшин", nf(ref, 1), "мм"],
      ["Сүүлийн нэвчилтийн хурд f", nf(o?.f, 1), "мм/ц"], ["Хуримтлагдсан нэвчилт F", nf(o ? o.F : 0, 1), "мм"], ["Чийгшлийн фронт", nf(zfr(lastT()) * 10, 0), "см"],
      ["Хортон fc (тааруулга)", q ? nf(q[6], 1) : "—", q ? "мм/ц" : ""], ["Хортон k, R²", q ? `${nf(q[7], 2)} 1/ц · ${nf(q[8], 3)}` : "—"]]; },
    busy: () => !!anim,
    snap: () => pack({ seed: st.seed, tid: st.tid, rd: st.rd, tests: st.tests }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed; st.tid = Math.round(num(s.tid, 1, 9999, 1));
      const rd = [0]; for (const t of arr(s.rd, NR + 1).slice(1)) { const v = Math.round(num(t, 0, TMAX, 0)); if (v > rd[rd.length - 1]) rd.push(v); } st.rd = rd;
      st.tests = arr(s.tests, 20).filter((q) => Array.isArray(q) && q.length >= 11).map((q) => [oneOf(q[0], SK, "loam"), oneOf(q[1], MOK, "dry"), q[2] ? 1 : 0, Math.round(num(q[3], 1, 9999, 1)),
        Math.round(num(q[4], 0, 99, 0)), num(q[5], 0, 1e4, 0), num(q[6], 0, 1e4, 0), num(q[7], 0, 100, 1), num(q[8], 0, 1, 0), Math.round(num(q[9], 0, TMAX, 0)), q[10] ? 1 : 0]);
      st.seed = sd; build();
    },
  };
};

/* ======================= spring — булаг шанд: үүслийн нөхцөл, зарцуулга, температур, эрдэсжилт ======================= */
const SPT = ["cont", "eros", "fault", "art"], SPN = { cont: "Контактын (давхаргын заагийн)", eros: "Эрозийн (хөндийн)", fault: "Хагарлын (гүний)", art: "Артезийн (даралтат)" };
const SSN = ["Хавар", "Зун", "Намар", "Өвөл"], TAIR = [2, 17, 1, -20], SSC = ["#93b56c", "#4f8f3a", "#b59a55", "#e5edf5"];
// улирлын зарцуулгын үржүүлэгч, усны температурын далайц (°C) — сургалтын утга
const SQF = { cont: [1.9, 1.2, 0.6, 0.3], eros: [1.4, 1.2, 0.85, 0.55], fault: [1.06, 1.03, 0.98, 0.93], art: [1.01, 1, 1, 0.99] };
const STA = { cont: 2.2, eros: 1.5, fault: 0.3, art: 0.08 }, SPH = [-0.3, 1, 0.4, -0.9];
const TCL = [[-99, 20, "хүйтэн"], [20, 37, "бүлээн"], [37, 42, "халуун"], [42, 999, "маш халуун"]], MCL = [[0, 1, "цэнгэг"], [1, 10, "шорвог"], [10, 50, "давслаг"], [50, 1e9, "давсны уусмал"]];
const VCL = [[0, 25, "тогтмол"], [25, 100, "хагас хувьсамтгай"], [100, 1e9, "хувьсамтгай"]], MZ = [[1e4, "I"], [1e3, "II"], [100, "III"], [10, "IV"], [1, "V"], [0.1, "VI"], [0.01, "VII"], [0, "VIII"]];
const cls = (L, v) => (Number.isFinite(v) ? (L.find((q) => v >= q[0] && v < q[1]) || L[L.length - 1])[2] : "—"), mzC = (q) => (Number.isFinite(q) ? (MZ.find((m) => q >= m[0]) || MZ[7])[1] : "—");
const METH2 = { b1: ["Мензур 1 л", 1], b10: ["Хувин 10 л", 10], weir: ["Гурвалжин хаалт 90°", 0] }, MEK = Object.keys(METH2), SCOL = ["#2563eb", "#16a34a", "#dc2626", "#a855f7"];
const hsh2 = (i, j) => { let x = Math.imul(i, 374761393) + Math.imul(j, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const root = (f, a, b) => { let fa = f(a); if (fa * f(b) > 0) return (a + b) / 2; for (let q = 0; q < 40; q++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } return (a + b) / 2;
  };
// булгийн төрөл бүрийн геологийн огтлол: u ∈ [0, 1] (зүүнээс баруун), y — өндөр (дм); lay(u, y) — давхаргын дугаар; wt — гүний усны түвшин (f — улирлын 0…1)
function sgeo(t, a, W) {
  const ph = a() * 6.28, nz = (u) => 0.06 * Math.sin(u * 17 + ph) + 0.04 * Math.sin(u * 41 + ph * 2);
  if (t === "cont") { const y0 = 2.2 + 0.3 * a(), gnd = (u) => lerp(3.8, 1.2, sstep(0.28, 0.78, u)) + nz(u), yc = (u) => y0 - 0.3 * u, us = root((u) => gnd(u) - yc(u), 0.28, 0.8), ys = yc(us);
    return { gnd, us, L: [["Элсэн чулуу — ус нэвтрүүлэгч", "#d6b46a", "sand"], ["Шавар — ус үл нэвтрүүлэгч", "#8a8f7a", "clay"]], lay: (u, y) => (y > yc(u) ? 0 : 1), aq: [1, 0],
      wt: (u, f) => (u > us ? NaN : Math.min(gnd(u) - 0.12, yc(u) + (0.3 + 0.8 * f) * Math.pow(1 - u / us, 0.55))), lab: [[0.13, 3.15, 0], [0.55, 0.8, 1]],
      flow: [[[0.08, 3.75], [0.1, 2.75], [0.32, ys + 0.3], [us - 0.012, ys + 0.05]], [[0.2, 3.75], [0.21, 2.65], [us * 0.85, yc(us * 0.85) + 0.1], [us - 0.004, ys + 0.02]]] }; }
  if (t === "eros") { const yv = 1.1 + 0.2 * a(), uv = 0.6 + 0.06 * a(), gnd = (u) => (u < uv ? lerp(3.5, yv, sstep(0.12, uv, u)) : lerp(yv, 2.2, sstep(uv + 0.04, 1, u))) + nz(u) * 0.7;
    const w0 = (u) => yv + 0.05 + 1.1 * Math.pow(Math.max(0, 1 - u / uv), 1.3), us = root((u) => w0(u) - gnd(u), 0.15, uv - 0.01), ys = gnd(us);
    return { gnd, us, uv, L: [["Хайрга, элс — ус нэвтрүүлэгч", "#c9a86b", "gravel"], ["Үндсэн чулуулаг (ан цав багатай)", "#6b6f78", "rock"]], aq: [1, 0],
      lay: (u, y) => (y > 0.75 + 0.1 * Math.sin(u * 9 + ph) ? 0 : 1), lab: [[0.1, 2.4, 0], [0.5, 0.35, 1]],
      wt: (u, f) => (u <= us ? ys + (w0(u) - ys) * (0.55 + 0.45 * f) : Math.min(gnd(u) - 0.03, yv + 0.02 + 0.3 * Math.max(0, u - uv))),
      flow: [[[0.12, 3.45], [0.14, 2.3], [0.35, 1.75], [us - 0.012, ys + 0.03]], [[0.28, 3.05], [0.3, 2.0], [us - 0.004, ys - 0.02]]] }; }
  if (t === "fault") { const uf = 0.7 + 0.06 * a(), gnd = (u) => lerp(4.0, 1.1, sstep(0.08, 0.68, u)) + nz(u), yt = gnd(uf), fx = (y) => uf - (yt - y) * 0.36 / W;
    return { gnd, us: uf, hot: true, L: [["Боржин чулуу — ан цавлаг", "#9a8478", "granite"], ["Аллювий (хайрга)", "#c9b38a", "gravel"], ["Хагарлын бутархай бүс", "#4a2f25", "fz"]], aq: [0, 0, 1],
      lay: (u, y) => (Math.abs(u - fx(y)) * W < 0.1 ? 2 : u > 0.62 && y > gnd(u) - 0.28 ? 1 : 0), wt: null, fault: [[fx(0), 0], [uf, yt]], lab: [[0.08, 2.0, 0], [0.86, 0.95, 1], [0.55, 0.25, 2]],
      flow: [[[0.1, 3.95], [0.12, 2.6], [0.3, 0.9], [0.5, 0.32], [fx(0.35), 0.35], [fx(1.2), 1.2], [uf, yt - 0.04]], [[0.25, 3.6], [0.28, 2.2], [0.45, 0.85], [fx(0.7) - 0.012, 0.7]]] }; }
  const th = 0.5 + 0.15 * a(), us = 0.7 + 0.12 * a(), gnd = (u) => 3.95 - 2.2 * u - 0.6 * sstep(0.45, 0.75, u) + nz(u) * 0.6, i1 = (u) => 4.1 - 4 * u, i0 = (u) => i1(u) - th, ys = gnd(us);
  return { gnd, us, L: [["Шавар — дээд ус тогтоогч", "#8f8a70", "clay"], ["Элсэн чулуу — даралтат уст давхарга", "#d9b56e", "sand"], ["Аргиллит — доод ус тогтоогч", "#6f6a5e", "clay"], ["Ан цав", "#2f2a25", "fz"]],
    aq: [0, 1, 0, 1], lay: (u, y) => (y > i1(u) ? (Math.abs(u - us) * W < 0.06 ? 3 : 0) : y > i0(u) ? 1 : 2), wt: null, pz: (u) => 3.72 - 0.85 * u, lab: [[0.55, 2.05, 0], [0.33, i1(0.33) - th / 2, 1], [0.3, 0.6, 2]],
    flow: [[[0.03, 4.05], [0.06, 3.6], [0.3, i1(0.3) - th / 2], [us - 0.03, i1(us - 0.03) - th / 2], [us, i1(us) - 0.05], [us, ys - 0.03]]] };
}
M.spring = (X, K, B, G) => {
  const P = X.p, SM = K.small, ov = ovl(X, K), W = 10, HS = 4.4, Z0 = -1.6, Z1 = 1.4, ZP = Z1 - 0.8, SITES = ["A", "B", "C", "D"];
  const st = { seed: seed0(), mq: [], mt: [], ans: [null, null, null, null] };
  let S = [], grp = null, fcv = null, ftx = null, topM = null, pool = null, riv = null, rl = [], rcum = [0], RL = 1, PT = null, pp = [], buck = null, weir = null, thm = null, thc = null, dv = null, anim = null,
    lbS = null;
  const si = () => Math.max(0, SITES.indexOf(P.site)), se = () => clamp(Math.round(+P.season), 0, 3), xs = (u) => (u - 0.5) * W, me = () => MEK.indexOf(P.meth);
  function sites() {
    const r = rx(hash(st.seed, "spr")), ty = r.shuffle(SPT.slice());
    S = ty.map((t, i) => { const a = rx(hash(st.seed, "sp", i)), u = a(); return { t, Q: t === "cont" ? 0.2 + 2.3 * u : t === "eros" ? 0.5 + 3.5 * u : t === "fault" ? 0.8 + 7 * u : 1.5 + 13 * u,
      Tb: t === "cont" ? 3 + 2 * a() : t === "eros" ? 3.5 + 2.5 * a() : t === "fault" ? 24 + 62 * a() : 8 + 16 * a(),
        Sm: t === "cont" ? 0.12 + 0.33 * a() : t === "eros" ? 0.2 + 0.5 * a() : t === "fault" ? 0.4 + 2.6 * a() : 0.8 + 5.2 * a(),
      g: sgeo(t, a, W) }; });
  }
  const sf = (s, j) => { const q = SQF[s.t]; return (q[j] - Math.min(...q)) / ((Math.max(...q) - Math.min(...q)) || 1); };
  function qMeas(i, j, m, rep) {
    const s = S[i], Qt = s.Q * SQF[s.t][j], r = rx(hash(st.seed, "q", i, j, m, rep)), V = METH2[MEK[m]][1];
    if (V) { const t = V / Qt, tm = Math.max(0.3, Math.round((t + 0.25 * r.g()) * 10) / 10); return { Qt, V, t: tm, h: NaN, Q: V / tm, ok: t >= 1 && t <= 900, er: 0.35 / tm, tt: t }; }
    const h = Math.pow(Qt / 1000 / 1.38, 0.4) * 1000, hm = Math.max(1, Math.round((h + 0.4 * r.g()) * 2) / 2); return { Qt, V: 0, t: NaN, h: hm, Q: 1.38 * Math.pow(hm / 1000, 2.5) * 1000, ok: h >= 15, er: 1.25 / hm,
      hh: h };
  }
  function tMeas(i, j, rep) {
    const s = S[i], r = rx(hash(st.seed, "t", i, j, rep)), Tw = Math.round((Math.max(0.5, s.Tb + STA[s.t] * SPH[j]) + 0.05 * r.g()) * 10) / 10, dil = s.t === "cont" || s.t === "eros" ? [0.8, 0.95, 1.05, 1.2][j] : 1;
    const EC = Math.round(s.Sm * dil * (1 + 0.02 * r.g()) * 1000 / 0.65); return { T: Tw, EC, S: EC * 0.65 / 1000 };
  }
  const reps = (L, f) => L.filter(f).length;
  function summ(i) {
    const q = [0, 1, 2, 3].map((j) => { const L = st.mq.filter((m) => m[0] === i && m[1] === j).map((m) => qMeas(i, j, m[2], m[3]).Q); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : NaN; });
    const qs = q.filter(Number.isFinite), mq = qs.length ? qs.reduce((a, b) => a + b, 0) / qs.length : NaN, V = qs.length >= 2 ? (Math.max(...qs) - Math.min(...qs)) / mq * 100 : NaN;
    const tl = st.mt.filter((m) => m[0] === i).map((m) => tMeas(i, m[1], m[2])), T = tl.length ? tl.reduce((a, b) => a + b.T, 0) / tl.length : NaN, Sx = tl.length ? tl.reduce((a, b) => a + b.S, 0) / tl.length : NaN;
    return { q, n: qs.length, mq, V, T, S: Sx };
  }
  function build() {
    if (!fcv) {
      fcv = document.createElement("canvas"); fcv.width = G.low ? 512 : 1024; fcv.height = Math.round(fcv.width * HS / W); ftx = new T.CanvasTexture(fcv); ftx.encoding = T.sRGBEncoding;
      const fm = K.own("#ffffff", { r: 0.9, map: ftx }); fm.alphaTest = 0.5; const fp = new T.Mesh(new T.PlaneGeometry(W, HS), fm); fp.position.set(0, HS / 2, Z1 + 0.006); K.root.add(fp);
      X.tag(fp, "Геологийн огтлол: давхаргууд, гүний усны түвшин (цэнхэр), даралтын түвшин (ягаан), булгийн гарц");
      topM = K.own(SSC[0], { r: 0.95 }); const wm = K.own("#38bdf8", { op: 0.75, r: 0.08, e: "#0ea5e9", ei: 0.15 });
      pool = new T.Mesh(new T.CylinderGeometry(0.34, 0.3, 0.05, 32), wm); K.root.add(pool); X.tag(pool, "Булгийн гарц — гүний ус газрын гадаргад өөрөө гарч ирнэ");
      riv = new T.Mesh(new T.BufferGeometry(), wm); K.root.add(riv); X.tag(riv, "Булгаас эх авсан горхи");
      buck = X.vessel("beaker", { r: 0.22, h: 0.42, level: 0.02, color: "#7dd3fc" }); K.root.add(buck.g); X.tag(buck.g, "Хэмжээст сав — дүүргэх хугацааг секундомероор (эзлэхүүний арга)");
      weir = new T.Group(); const pl = X.box(0.8, 0.34, 0.035, "#64748b", { m: 0.5 }); pl.position.y = -0.1; weir.add(pl); const sh = new T.Shape(); sh.moveTo(-0.15, 0.24); sh.lineTo(0, 0.09); sh.lineTo(0.15, 0.24);
      const nt = new T.Mesh(new T.ShapeGeometry(sh), K.own("#0f172a", { r: 0.6 })); nt.position.z = 0.02; weir.add(nt); K.root.add(weir); X.tag(weir, "90°-ийн гурвалжин хаалт: Q = 1.38·h^2.5 (м³/с, h — м)");
      thm = new T.Group(); thm.add(X.cyl(0.035, 0.035, 0.6, "#e2e8f0", { m: 0.3 })); thm.add(X.sphere(0.05, "#dc2626")); thc = X.cyl(0.018, 0.018, 1, "#dc2626"); thc.position.y = 0.04; thm.add(thc);
      K.root.add(thm); X.tag(thm, "Термометр (0.1 °C) ба цахилгаан дамжуулалт (EC) хэмжигчийн мэдрэгч");
      dv = X.device({ w: 1.3, h: 0.85, d: 0.4, screen: { w: 1.14, h: 0.56, px: 256, bg: "#0b1220", fg: "#a7f3d0" } }); K.root.add(dv.g); X.tag(dv.g, "Секундомер, термометр, EC/TDS хэмжигчийн дэлгэц");
      const NP = G.low ? 90 : 180; PT = G.parts(NP, { size: 0.06, add: true }); const R = rx(hash(st.seed, "spp")); pp = Array.from({ length: NP }, (_, q) => ({ s: R(), o: R() - 0.5, st: q % 3 === 0, y: R() }));
      lbS = K.label("Булаг", [0, 0, 0]);
    }
    const s = S[si()], g = s.g; if (grp) { K.root.remove(grp); grp.traverse((o) => o.geometry?.dispose?.()); }
    grp = new T.Group(); K.root.add(grp); const sh = new T.Shape(), n = 120; sh.moveTo(-W / 2, 0); for (let k = 0; k <= n; k++) sh.lineTo(xs(k / n), g.gnd(k / n)); sh.lineTo(W / 2, 0); sh.lineTo(-W / 2, 0);
    const gm = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: Z1 - Z0, bevelEnabled: false }), [X.mat("#6b5640", { r: 0.95 }), topM]); gm.position.z = Z0; gm.receiveShadow = true; grp.add(gm);
    X.tag(gm, "Булгийн орчны газрын гадарга (огтлолын загвар, сургалтын)");
    const x0 = xs(g.us), y0 = g.gnd(g.us); pool.position.set(x0, y0 + 0.01, ZP); const pts = [];
    const u1 = s.t === "eros" ? g.uv : Math.min(0.995, g.us + 0.3); for (let k = 0; k <= 24; k++) { const u = lerp(g.us, u1, k / 24); pts.push(new T.Vector3(xs(u), g.gnd(u) + 0.03, ZP + 0.06 * Math.sin(k * 0.7))); }
    if (s.t === "eros") for (let k = 1; k <= 12; k++) pts.push(new T.Vector3(xs(g.uv), g.gnd(g.uv) + 0.03, ZP - k / 12 * (ZP - Z0 - 0.1)));
    riv.geometry.dispose(); riv.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.05, 6, false); rl = pts; rcum = [0];
    for (let k = 1; k < pts.length; k++) rcum.push(rcum[k - 1] + pts[k].distanceTo(pts[k - 1])); RL = rcum[rcum.length - 1] || 1;
    const ub = clamp(g.us + 0.05, 0, 1), xb = xs(ub); buck.g.position.set(xb, g.gnd(ub) - 0.02, ZP + 0.45); const uw = clamp(g.us + 0.1, 0, 1);
    weir.position.set(xs(uw), g.gnd(uw) + 0.12, ZP + 0.03); weir.rotation.y = s.t === "eros" && uw > g.uv ? 0 : Math.PI / 2; thm.position.set(x0 - 0.12, y0, ZP - 0.12);
    const ud = clamp(g.us < 0.5 ? g.us + 0.25 : g.us - 0.28, 0.08, 0.92); dv.g.position.set(xs(ud), g.gnd(ud) - 0.05, Z1 - 0.35); dv.g.rotation.y = 0;
    lbS.at([x0, y0 + 0.75, ZP]).set(`Булаг ${P.site}`).show(true); season(); face(); chart(); board(); screen(); legend();
  }
  function season() { const j = se(); topM.color.copy(X.col(SSC[j])); }
  function face() {
    const s = S[si()], g = s.g, c = fcv.getContext("2d"), w = fcv.width, h = fcv.height, im = c.createImageData(w, h), D = im.data, f = sf(s, se()), u0 = w / 1024;
    const C = g.L.map((l) => [parseInt(l[1].slice(1, 3), 16), parseInt(l[1].slice(3, 5), 16), parseInt(l[1].slice(5, 7), 16)]), gc = new Float32Array(w), wc = new Float32Array(w);
    for (let x = 0; x < w; x++) { const u = (x + 0.5) / w; gc[x] = g.gnd(u); wc[x] = g.wt ? g.wt(u, f) : NaN; }
    for (let y = 0; y < h; y++) { const yy = HS * (1 - (y + 0.5) / h); for (let x = 0; x < w; x++) { const q = (y * w + x) * 4; if (yy > gc[x]) { D[q + 3] = 0; continue; }
      const u = (x + 0.5) / w, k = g.lay(u, yy), pat = g.L[k][2], hz = hsh2(x, y); let m = 0.93 + 0.12 * hz;
      if (pat === "sand" && hz > 0.92) m *= 0.72; else if (pat === "gravel") m *= hsh2(x >> 1, y >> 1) > 0.9 ? 0.68 : hz > 0.8 ? 1.1 : 1; else if (pat === "clay" && y % Math.max(4, Math.round(9 * u0)) === 0) m *= 0.82;
      else if (pat === "granite") m *= hz > 0.9 ? 1.25 : hz < 0.08 ? 0.62 : 1; else if (pat === "rock" && (x + y) % 23 < 1.5) m *= 0.7; else if (pat === "fz" && (x - y + 4096) % 7 < 2) m *= 0.55;
      let r = C[k][0] * m, gg = C[k][1] * m, b = C[k][2] * m; if (g.aq[k] && (!g.wt || yy < wc[x])) { r = r * 0.62 + 20; gg = gg * 0.66 + 50; b = b * 0.6 + 105; }
      if (gc[x] - yy < 0.05) { r *= 0.55; gg *= 0.6; b *= 0.45; } D[q] = r; D[q + 1] = gg; D[q + 2] = b; D[q + 3] = 255; } }
    c.putImageData(im, 0, 0); const py = (y) => (1 - y / HS) * h, pxu = (u) => u * w, fy = (p) => Math.min(p[1], g.gnd(p[0]) - 0.03);
    const line = (fn, col, dash, lw) => { c.strokeStyle = col; c.lineWidth = lw * u0; c.setLineDash(dash.map((v) => v * u0)); c.beginPath(); let on = false;
      for (let k = 0; k <= 200; k++) { const u = k / 200, y = fn(u); if (!Number.isFinite(y)) { on = false; continue; } on ? c.lineTo(pxu(u), py(y)) : c.moveTo(pxu(u), py(y)); on = true; } c.stroke(); c.setLineDash([]);
        };
    if (g.wt) line((u) => g.wt(u, f), "#1d4ed8", [12, 7], 3.5); if (g.pz) line(g.pz, "#c026d3", [14, 8], 3.5);
    if (g.fault) { c.strokeStyle = "#7f1d1d"; c.lineWidth = 3 * u0; c.beginPath(); c.moveTo(pxu(g.fault[0][0]), py(g.fault[0][1])); c.lineTo(pxu(g.fault[1][0]), py(g.fault[1][1])); c.stroke(); }
    if (P.show) for (const fl of g.flow) { const hot = g.hot, gr = c.createLinearGradient(pxu(fl[0][0]), py(fl[0][1]), pxu(fl[fl.length - 1][0]), py(fl[fl.length - 1][1]));
      gr.addColorStop(0, "#e0f2fe"); gr.addColorStop(1, hot ? "#f97316" : "#38bdf8"); c.strokeStyle = gr; c.fillStyle = hot ? "#f97316" : "#38bdf8"; c.lineWidth = 4 * u0; c.setLineDash([]);
      c.beginPath(); fl.forEach((p, k) => (k ? c.lineTo(pxu(p[0]), py(fy(p))) : c.moveTo(pxu(p[0]), py(fy(p))))); c.stroke(); const a = fl[fl.length - 2], b = fl[fl.length - 1]; c.lineWidth = 3 * u0;
      arw(c, pxu(a[0]) + (pxu(b[0]) - pxu(a[0])) * 0.6, py(fy(a)) + (py(fy(b)) - py(fy(a))) * 0.6, pxu(b[0]), py(fy(b))); }
    const x0 = pxu(g.us), y0 = py(g.gnd(g.us)); c.lineWidth = 4 * u0; c.strokeStyle = "#ffffff"; c.fillStyle = "#0ea5e9"; c.beginPath(); c.arc(x0, y0, 11 * u0, 0, 7); c.fill(); c.stroke();
    c.font = FNT(Math.round(19 * u0), 800); c.textBaseline = "middle"; c.textAlign = "center";
    for (const [u, y, k] of g.lab) { const t = g.L[k][0], tw = c.measureText(t).width; const xx = clamp(pxu(u), tw / 2 + 6, w - tw / 2 - 6); c.fillStyle = "rgba(15,23,42,.55)"; c.fillRect(xx - tw / 2 - 6,
      py(y) - 14 * u0, tw + 12, 28 * u0);
      c.fillStyle = "#f8fafc"; c.fillText(t, xx, py(y)); }
    c.textAlign = "left"; c.font = FNT(Math.round(17 * u0), 700); let ly = h - 16 * u0;
    if (g.pz) { c.fillStyle = "#f5d0fe"; c.fillText("— — даралтын (пьезометрийн) түвшин газраас дээш → өөрөө оргилно", 12 * u0, ly); ly -= 24 * u0; }
    if (g.wt) { c.fillStyle = "#dbeafe"; c.fillText(`— — гүний усны түвшин (${SSN[se()].toLowerCase()})`, 12 * u0, ly); }
    ftx.needsUpdate = true;
  }
  function legend() { const c = ovClear(ov), s = S[si()]; ov.title(SM ? `Булаг ${P.site}` : `Булаг ${P.site}: огтлолын давхаргууд`); swatches(c, ov.W, ov.H, s.g.L.slice(0,
    3).map((l) => [l[0].split(" — ")[0].split(" (")[0], l[1]])); }
  function screen() {
    const i = si(), j = se(), lq = [...st.mq].reverse().find((m) => m[0] === i && m[1] === j), lt = [...st.mt].reverse().find((m) => m[0] === i && m[1] === j), q = lq ? qMeas(i, j, lq[2], lq[3]) : null,
      t = lt ? tMeas(i, j, lt[2]) : null;
    dv.scr.set([q ? (q.V ? `${q.V} л / ${nf(q.t, 1)} с` : `h = ${nf(q.h, 1)} мм`) + ` → ${nf(q.Q, 2)} л/с` : "Q — хэмжээгүй", t ? `T = ${nf(t.T, 1)} °C` : `агаар ${TAIR[j]} °C`, t ? `EC ${t.EC} мкСм/см` : "EC —"]);
  }
  function chart() { S.forEach((_, i) => { const m = summ(i); X.plotSet(i, m.q.map((v, j) => [j + 1, v]).filter((p) => Number.isFinite(p[1])).map((p) => [p[0], +p[1].toFixed(4)])); }); }
  const bd = G.board(1024, 520, { w: 7.2, at: [0.4, HS - 0.2, Z0 - 0.35], tilt: -0.1, title: "Булгийн үзүүлэлт ба ангилал" });
  function board() {
    const c = bd.ctx, cw = bd.cw, ch = bd.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, cw, ch); c.fillStyle = "#0f172a"; c.font = FNT(26, 800); c.textAlign = "left"; c.textBaseline = "top";
    c.fillText("Булгийн хэмжилтийн хүснэгт (улирлын дундаж)", 24, 14); const cx = [24, 86, 170, 254, 338, 430, 520, 690, 800], hd = ["Цэг", "Хавар", "Зун", "Намар", "Өвөл", "V, %", "Горим", "T, °C", "Эрдэс, г/л"];
    c.font = FNT(18, 800); c.fillStyle = "#475569"; hd.forEach((t, k) => c.fillText(t, cx[k], 60)); c.fillText("Q, л/с:", cx[1], 38); c.fillText("Таамаг", 910, 60);
    SITES.forEach((nm, i) => { const m = summ(i), y = 92 + i * 50, a = st.ans[i]; c.fillStyle = i === si() ? "#dbeafe" : i % 2 ? "#f1f5f9" : "#e2e8f0"; c.fillRect(16, y - 6, cw - 32, 44);
      c.fillStyle = SCOL[i]; c.font = FNT(22, 800); c.fillText(nm, cx[0] + 8, y + 4); c.fillStyle = "#0f172a"; c.font = FNT(19, 600);
      m.q.forEach((v, j) => c.fillText(nf(v, v < 1 ? 3 : 2), cx[1 + j], y + 6)); c.fillText(nf(m.V, 0), cx[5], y + 6); c.fillText(textFit(c, cls(VCL, m.V), 160), cx[6], y + 6);
      c.fillText(nf(m.T, 1), cx[7], y + 6); c.fillText(nf(m.S, 2), cx[8], y + 6); c.fillText(textFit(c, a ? SPN[SPT[a[0]]].split(" ")[0] : "—", 100), 910, y + 6); });
    c.font = FNT(17, 600); c.fillStyle = "#334155"; let y = 300;
    for (const t of ["Хувьсамтгай байдал (Мейнцер): V = (Qmax − Qmin)/Qдунд · 100 % — < 25 тогтмол · 25–100 хагас хувьсамтгай · > 100 хувьсамтгай",
      "Зарцуулгын зэрэглэл (Мейнцер), л/с: IV 10–100 · V 1–10 · VI 0.1–1 · VII 0.01–0.1", "Температур: хүйтэн < 20 · бүлээн 20–37 · халуун 37–42 · маш халуун > 42 °C",
      "Эрдэсжилт (TDS ≈ 0.65·EC): цэнгэг < 1 · шорвог 1–10 · давслаг 10–50 · давсны уусмал > 50 г/л"]) { c.fillText(textFit(c, t, cw - 48), 24, y); y += 34; }
    const m = summ(si()); c.font = FNT(19, 700); c.fillStyle = "#0f172a";
    c.fillText(textFit(c, `Булаг ${P.site}: зэрэглэл ${mzC(m.mq)}, ${cls(TCL, m.T)}, ${cls(MCL, m.S)} · ${SSN[se()]}, агаар ${TAIR[se()]} °C` + (st.ans[si()] ? "" : " · төрлийг тэмдэглээгүй"), cw - 48), 24, y + 8);
    c.fillStyle = "#64748b"; c.font = FNT(15, 600); c.fillText("Зарцуулга, температур, эрдэсжилтийн утга нь сургалтын утга.", 24, ch - 30); bd.dirty();
  }
  function measQ() {
    const i = si(), j = se(), m = me(), rep = reps(st.mq, (q) => q[0] === i && q[1] === j && q[2] === m), r = qMeas(i, j, m, rep);
    if (!r.ok) { X.note(r.V ? (r.tt < 1 ? `${METH2[P.meth][0]} ${nf(r.tt, 2)} с-д дүүрнэ — хэт хурдан; том сав эсвэл гурвалжин хаалт ашиглана уу` : "Сав дүүргэхэд 15 минутаас удна — жижиг сав ашиглана уу")
      : `Хаалт дээрх даралт h ≈ ${nf(r.hh, 0)} мм < 15 мм — нарийвчлал муу; эзлэхүүний аргаар хэмжинэ үү`, true); return; }
    st.mq.push([i, j, m, rep]); if (st.mq.length > 200) st.mq.shift(); X.row([P.site, SSN[j], METH2[P.meth][0], r.V ? r.V : nf(r.h, 1), r.V ? nf(r.t, 1) : "—", nf(r.Q, 3), "—", "—", "—"]);
    anim = { k: "q", a: 0, V: r.V, t: r.t }; X.step(1); if (new Set(st.mq.filter((q) => q[0] === i).map((q) => q[1])).size >= 3) X.step(3);
    X.note(`Булаг ${P.site}, ${SSN[j].toLowerCase()}: Q = ${nf(r.Q, 3)} л/с (${rep + 1}-р давталт; хэмжилтийн алдаа ≈ ${nf(r.er * 100, 1)} %)`);
    chart(); board(); screen();
  }
  function measT() {
    const i = si(), j = se(), rep = reps(st.mt, (q) => q[0] === i && q[1] === j), r = tMeas(i, j, rep); st.mt.push([i, j, rep]); if (st.mt.length > 120) st.mt.shift();
    X.row([P.site, SSN[j], "Термометр, EC", "—", "—", "—", nf(r.T, 1), r.EC, nf(r.S, 2)]); anim = { k: "t", a: 0, T: r.T }; X.step(2);
    X.note(`T = ${nf(r.T, 1)} °C (${cls(TCL, r.T)}; агаар ${TAIR[j]} °C), EC = ${r.EC} мкСм/см → эрдэсжилт ≈ ${nf(r.S, 2)} г/л (${cls(MCL, r.S)})`); board(); screen();
  }
  function score() {
    const sm = S.map((_, i) => summ(i)), c1 = S.map((_, i) => [0, 1, 2, 3].some((j) => reps(st.mq, (q) => q[0] === i && q[1] === j) >= 3)), p1 = c1.filter(Boolean).length * 5;
    const c2 = sm.filter((m) => m.n >= 3).length >= 2, E = st.mq.map((q) => qMeas(q[0], q[1], q[2], q[3]).er), c3 = E.length >= 6 && E.filter((e) => e <= 0.03).length >= 0.8 * E.length;
    const c4 = S.every((_, i) => st.mt.some((q) => q[0] === i)), pts = S.map((s, i) => { const a = st.ans[i]; return a && SPT[a[0]] === s.t ? (a[1] ? 5 : 10) : 0; }), p5 = pts.reduce((a, b) => a + b, 0);
    const sc = p1 + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + p5;
    const ls = S.map((s, i) => { const m = sm[i], a = st.ans[i];
      return `${ok(pts[i] > 0)} Булаг ${SITES[i]}: ${SPN[s.t]}` + (a ? ` (таамаг: ${SPN[SPT[a[0]]].split(" ")[0]}${a[1] ? ", урсгалыг харж" : ""})` : " (таамаглаагүй)") +
      ` — Q<sub>дунд</sub> ${nf(m.mq, 2)} л/с (зэрэглэл ${mzC(m.mq)}), V ${nf(m.V, 0)} % (${cls(VCL, m.V)}), T ${nf(m.T, 1)} °C (${cls(TCL, m.T)}), ${nf(m.S, 2)} г/л (${cls(MCL, m.S)})`; });
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(p1 === 20)} Булаг бүрт нэг улиралд ≥ 3 давталтаар Q хэмжсэн (${p1}/20)<br>${ok(c2)} ≥ 2 булагт ≥ 3 улиралд хэмжиж хувьсамтгай байдлыг тооцсон (15)<br>` +
      `${ok(c3)} Q хэмжилтийн ≥ 80 % нь ≤ 3 % алдаатай — тохирох сав/хаалт сонгосон (15)` + (E.length ? ` — ${E.filter((e) => e <= 0.03).length}/${E.length}` : "") +
      `<br>${ok(c4)} 4 булагт температур, EC хэмжсэн (10)<br>` +
      `Төрөл тодорхойлолт (${p5}/40; урсгалын замыг харалгүй зөв бол 10, харж бол 5):<br>${ls.join("<br>")}<br>` +
      "Лавлах: уруудах (контактын, эрозийн) булгийн зарцуулга, температур улирлаар их хэлбэлзэж, эрдэсжилт бага; өгсөх (хагарлын, артезийн) булаг тогтмол, гүнээс ирэх тул дулаан, эрдэсжилт ихтэй. " +
      "Монголын Хангай, Хэнтийн халуун рашаанууд хагарлын бүсэд гардаг.");
    X.step(5);
  }
  return {
    title: "Булаг шанд: үүслийн нөхцөл, зарцуулга, температур, эрдэсжилт",
    goal: "Дөрвөн булгийн <b>геологийн огтлол</b>-ыг судалж <b>контактын, эрозийн, хагарлын, артезийн</b> булаг үүсэх нөхцөлийг таних; эзлэхүүний арга, гурвалжин хаалтаар <b>зарцуулга</b>, " +
      "термометр, EC хэмжигчээр <b>температур, эрдэсжилт</b>-ийг улирал бүрт хэмжиж Мейнцерийн ангилал, хувьсамтгай байдлаар булгийн төрлийг тодорхойлох.",
    kit: ["Мензур 1 л, хувин 10 л, секундомер (эзлэхүүний арга)", "90°-ийн гурвалжин хаалт, түвшний шугам", "Термометр 0.1 °C", "Цахилгаан дамжуулалт (EC) хэмжигч, TDS ≈ 0.65·EC",
      "4 булгийн геологийн огтлол (сургалтын загвар)"],
    theory: "<b>Булаг</b> — гүний ус газрын гадаргад байгалийн жамаар гарах цэг. <b>Уруудах</b> булаг: ус нэвтрүүлэгч давхарга нь ус үл нэвтрүүлэгчтэй хиллэх <b>контакт</b> налууд ил гарсан газар, " +
      "эсвэл хөндий гүний усны түвшнийг огтолсон газар (<b>эрозийн</b>). <b>Өгсөх</b> булаг: гүний ус <b>хагарлын</b> бүсээр дээш шахагдах (ихэвчлэн халуун, эрдэстэй), эсвэл " +
      "<b>артезийн</b> давхаргын даралтын түвшин газраас дээш байх үед ан цаваар оргилно.<br><b>Зарцуулга:</b> Q = V/t (эзлэхүүний арга, t ≥ 10 с үед алдаа ≤ 3 %); " +
      "гурвалжин хаалт Q = 1.38·h<sup>2.5</sup>. <b>Мейнцер</b>: зэрэглэл (IV 10–100, V 1–10, VI 0.1–1 л/с), хувьсамтгай байдал V = (Q<sub>max</sub> − Q<sub>min</sub>)/Q<sub>дунд</sub>.<br>" +
      "<b>Температур:</b> хүйтэн < 20, бүлээн 20–37, халуун 37–42, маш халуун > 42 °C. <b>Эрдэсжилт:</b> цэнгэг < 1, шорвог 1–10, давслаг 10–50 г/л.",
    safety: "Халуун рашааны гарц орчимд (> 50 °C) түлэгдэхээс болгоомжилж, хүхэрт устөрөгч (H₂S) хуримтлагдах хонхорт удаан бүү бай. Булгийн эхийг бохирдуулахгүй, хашааг эвдэхгүй; " +
      "ундны усны дээжийг ариутгасан саванд авна. Өвөл мөсөн бүрхүүл (наледь) дээр гулсахаас болгоомжил.",
    steps: ["Булаг (A–D) сонгож геологийн огтлол, гүний усны түвшин, булгийн гарцыг ажиглана.", "Тохирох сав/хаалтаар Q-г 3 удаа хэмжинэ (алдаа ≤ 3 %).",
      "Термометр, EC-ээр температур, эрдэсжилтийг хэмжинэ.", "Өөр улиралд (хавар, зун, намар, өвөл) давтан хэмжиж хувьсамтгай байдлыг тооцно.",
      "Огтлол ба хэмжилтээр булгийн төрлийг сонгоод «Төрлийг тэмдэглэх».", "«Дүгнэлт» — оноо ба жинхэнэ төрөлтэй харьцуулалт."],
    params: [
      { k: "site", n: "Булаг", opts: SITES.map((s) => [s, `Булаг ${s}`]), v: "A" },
      { k: "season", n: "Улирал", opts: SSN.map((s, j) => [String(j), s]), v: "1" },
      { k: "meth", n: "Зарцуулга хэмжих арга", opts: MEK.map((k) => [k, METH2[k][0]]), v: "b10" },
      { k: "show", n: "Гүний усны урсгалын замыг харуулах", bool: true, v: false },
      { k: "guess", n: "Таны таамаг: булгийн төрөл", opts: [["none", "— сонгоогүй —"]].concat(SPT.map((t) => [t, SPN[t]])), v: "none" },
    ],
    actions: [{ k: "q", n: "Зарцуулга хэмжих", icon: "play", pri: true }, { k: "t", n: "Температур, EC хэмжих", icon: "bolt" }, { k: "guess", n: "Төрлийг тэмдэглэх", icon: "check" },
      { k: "new", n: "Шинэ нутаг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Улирал (1 — хавар … 4 — өвөл)", y: "Зарцуулга Q, л/с", type: "both", logy: true, series: SITES.map((s, i) => ({ n: `Булаг ${s}`, c: SCOL[i] })) },
    cols: ["Булаг", "Улирал", "Хэмжилт", "V, л / h, мм", "t, с", "Q, л/с", "T, °C", "EC, мкСм/см", "Эрдэс, г/л"],
    view: K.view({ w: 11.8, h: 9.4, target: [0, SM ? 3.9 : 3.3, 1.0], dir: [0.08, 0.28, 1] }),
    reset() { st.seed = seed0(); st.mq = []; st.mt = []; st.ans = [null, null, null, null]; anim = null; X.clearRows(); X.result(null); sites(); build(); },
    onParam(k) {
      if (k === "site") { anim = null; build(); X.step(0); } else if (k === "season") { season(); face(); board(); screen(); X.step(3); } else if (k === "show") { face(); X.step(0); }
      else if (k === "meth") X.step(1); else X.step(4);
    },
    onAction(k) {
      if (k === "q") measQ(); else if (k === "t") measT(); else if (k === "chk") score();
      else if (k === "guess") { if (P.guess === "none") { X.note("Эхлээд «Таны таамаг»-аас булгийн төрлийг сонгоно уу", true); return; }
        st.ans[si()] = [SPT.indexOf(P.guess), P.show ? 1 : 0]; X.step(4); X.note(`Булаг ${P.site}: «${SPN[P.guess]}» гэж тэмдэглэв` + (P.show ? " (урсгалын замыг харсан)" : "")); board(); }
      else if (k === "new") { st.seed = seed0(); st.mq = []; st.mt = []; st.ans = [null, null, null, null]; anim = null; X.clearRows(); sites(); build();
        X.note("Шинэ нутаг дэвсгэр — булгийн төрлүүд дахин холилдов (seed)"); }
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!S.length) return; const s = S[si()], j = se(), Tw = Math.max(0.5, s.Tb + STA[s.t] * SPH[j]), hot = Tw > 30, cum = rcum, v = 0.25 + 0.12 * Math.log10(1 + s.Q * SQF[s.t][j]);
      const bk = P.meth !== "weir"; buck.g.visible = bk; weir.visible = !bk; buck.g.scale.setScalar(P.meth === "b1" ? 0.6 : 1); thm.visible = !!anim && anim.k === "t";
      if (anim) { anim.a += dt / 1.4; const e = Math.min(1, anim.a); if (anim.k === "q") buck.setLevel(0.02 + 0.9 * e); else thc.scale.y = Math.max(0.02, e * clamp(anim.T, 0, 100) / 100 * 0.52);
        if (anim.a >= 1) { anim = null; buck.setLevel(0.02); } }
      for (let q = 0; q < pp.length; q++) { const p = pp[q];
        if (p.st) { if (!hot) { PT.hide(q); continue; } p.y += dt * 0.35; if (p.y > 1) p.y = 0; PT.set(q, pool.position.x + p.o * 0.5 * (1 + p.y), pool.position.y + 0.05 + p.y * 1.2, ZP + p.o * 0.3);
          if (p.c !== 1) { p.c = 1; PT.col(q, "#f1f5f9"); } continue; }
        p.s += dt * v / RL * 2.2; if (p.s > 1) p.s -= 1; const d = p.s * RL; let k = 1; while (k < cum.length - 1 && cum[k] < d) k++; const a = rl[k - 1], b = rl[k]; if (!a || !b) { PT.hide(q); continue; }
        const t = clamp((d - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1), 0, 1); PT.set(q, lerp(a.x, b.x, t), lerp(a.y, b.y, t) + 0.04, lerp(a.z, b.z, t) + p.o * 0.06); const cc = hot ? 2 : 3; if (p.c !== cc) { p.c = cc;
          PT.col(q, hot ? "#fdba74" : "#bae6fd"); } }
      PT.flush();
    },
    read: () => { if (!S.length) return []; const i = si(), j = se(), m = summ(i), a = st.ans[i], nq = reps(st.mq, (q) => q[0] === i && q[1] === j);
      return [["Булаг · улирал", `${P.site} · ${SSN[j]}`], ["Агаарын температур", String(TAIR[j]), "°C"], ["Q (энэ улирал, дундаж)", nf(m.q[j], 3), "л/с"], ["Q хэмжилтийн давталт", String(nq)],
        ["Хувьсамтгай байдал V", Number.isFinite(m.V) ? `${nf(m.V, 0)} % · ${cls(VCL, m.V)}` : "—"], ["Усны температур (дундаж)", nf(m.T, 1), "°C"], ["Эрдэсжилт (дундаж)", nf(m.S, 2), "г/л"],
        ["Таны таамаг", a ? SPN[SPT[a[0]]] : "—"], ["Тэмдэглэсэн булаг", `${st.ans.filter(Boolean).length}/4`]]; },
    busy: () => !!anim,
    snap: () => pack({ seed: st.seed, mq: st.mq, mt: st.mt, ans: st.ans }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed, I = (v, a, b) => Math.round(num(v, a, b, a));
      st.mq = arr(s.mq, 200).filter((q) => Array.isArray(q) && q.length >= 4).map((q) => [I(q[0], 0, 3), I(q[1], 0, 3), I(q[2], 0, 2), I(q[3], 0, 999)]);
      st.mt = arr(s.mt, 120).filter((q) => Array.isArray(q) && q.length >= 3).map((q) => [I(q[0], 0, 3), I(q[1], 0, 3), I(q[2], 0, 999)]);
      st.ans = [0, 1, 2, 3].map((i) => { const a = Array.isArray(s.ans) ? s.ans[i] : null; return Array.isArray(a) && a.length >= 2 ? [I(a[0], 0, 3), a[1] ? 1 : 0] : null; });
      anim = null; if (sd !== st.seed || !S.length) { st.seed = sd; sites(); } build();
    },
  };
};

GK.engine("griv", M);
})();
