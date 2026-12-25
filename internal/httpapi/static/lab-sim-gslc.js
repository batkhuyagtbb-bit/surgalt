/* surgalt.mn — лабораторийн хөдөлгүүр «gslc»: хөрс судлал — хөрсний элэгдэл, ангилал, орон зайн шинжилгээ (SGGeoKit дээр).
   erosion — налуу туршилтын 3 талбай (бүрхэвч, налуу, хамгаалалт өөр) ба бороо дуурайлгагч: Хортоны шингээлт → гадаргын урсац, дуслын ба
             урсгалын салалт; сав дахь урсац, лагийн агууламжийг хэмжиж хөрсний алдагдлыг (т/га) харьцуулна.
   wind    — хөрсний салхины хонгил (Шао–Лугийн босго динамик хурд, Феканы чийгийн засвар, Уайтын урсгал, RWEQ-ийн бүрхэвчийн үржвэр) ба
             ойн зурвасын ард салхи сулрах профиль (≈ 10–20 H), анемометрээр хэмжинэ.
   water   — RUSLE A = R·K·LS·C·P растераар: R — жилийн хур тунадаснаас, K — номограмм (ширхэг, ялзмаг, бүтэц, нэвчилт), LS — налуу ба
             урсгалын хуримтлалаас (Десмет–Говерс), C — газар ашиглалтын хувилбар, P — хамгаалах арга; газрын зураг, ангиллын талбай.
   class   — хөрсний профилийн хээрийн шинжилгээ (Мунселл, ширхэг, HCl, pH/EC, глей, цэвдэг/чулуу) → WRB-ийн гол бүлгийн хялбаршуулсан
             түлхүүр → хөрсний зураг, нэгжийн талбай.
   gis     — хөрс × налуу × өндөр × газар ашиглалтын давхарлалт: зонал статистик, хөндлөн хүснэгт, тохиромжийн (S1–N) шинжилгээ.
   moist   — TDR мэдрэгчээр цэгийн чийг хэмжиж IDW ба энгийн (ordinary) кригинг (сферийн вариограмм)-ээр зураг, нэгийг хасах хөндлөн шалгалт.
   Газар, хөрс, газар ашиглалт seed-ээр үүсгэсэн зохиомол; коэффициентүүд — сургалтын утга (лавлах мужийг theory-д заасан). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, nf, pack, seed0, esc } = KIT, { rx, hash } = BIZ;
const { terrain, slope, aspect, fill, d8, acc, tpi, gstats, grid, classOf, lut, legendBar, textFit, h2r, drawGrid, noise, interp, cv, zonal, isLow } = GK;

/* ---------- нийтлэг ---------- */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const D2R = Math.PI / 180;
const LEL = lut("elev"), hyp = (lo, rng) => (z) => { const q = Math.round(clamp((z - lo) / (rng || 1), 0, 1) * 219) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
// дүгнэлт: rows = [[биелсэн, текст, дээд оноо, (хэсэгчилсэн оноо)] …]
function verdict(X, rows, extra) {
  const pt = (r) => (r.length > 3 ? r[3] : r[0] ? r[2] : 0), sc = rows.reduce((s, r) => s + pt(r), 0);
  X.result(`<b>Дүгнэлт — ${sc}/100</b><br>` + rows.map((r) => `${ok(r[0])} ${r[1]} (${r.length > 3 ? `${r[3]}/${r[2]}` : r[2]})`).join("<br>") + (extra ? "<br>" + extra : "")); return sc;
}
// DEM кэш (seed|kind|n|cell|relief)
const DC = new Map();
function dem(seed, kind, n = 129, cell = 30, o = {}) {
  const key = [seed, kind, n, cell, o.relief ?? "", o.base ?? ""].join("|"); let g = DC.get(key); if (g) return g;
  g = terrain(seed, { n, kind, cell, relief: o.relief, base: o.base }); DC.set(key, g); if (DC.size > 6) DC.delete(DC.keys().next().value); return g;
}
// hydro — налуу (°), налуугийн зүг, дүүргэсэн DEM, D8, хуримтлал, нойтон байдлын индекс TWI = ln(a / tan β)
function hydro(g) {
  const S = slope(g), A = aspect(g), F = fill(g), dir = d8(F), ac = acc(F, dir), N = g.w * g.h, tw = new Float32Array(N), c = g.cell;
  for (let k = 0; k < N; k++) tw[k] = Math.log(ac.a[k] * c / Math.tan(Math.max(0.2, S.a[k]) * D2R));
  return { S, A, F, dir, acc: ac, twi: { w: g.w, h: g.h, a: tw, cell: c } };
}
// хөрсний бүлгүүд (WRB-ийн түлхүүрийн дарааллаар, хялбаршуулсан). tex: [элс, тоосонцор, шавар, маш нарийн элс] %, om — ялзмаг %, sc/pc — номограммын бүтэц, нэвчилтийн код
const SOIL = [
  { k: "HS", n: "Гистосоль", m: "хүлэрт", c: "#3f6212", tex: [30, 45, 25, 5], om: 40, sc: 2, pc: 4, K: 0.008 },
  { k: "CR", n: "Криосоль", m: "цэвдэгт", c: "#7dd3fc", tex: [25, 55, 20, 10], om: 5, sc: 2, pc: 4 },
  { k: "LP", n: "Лептосоль", m: "нимгэн чулуурхаг", c: "#9ca3af", tex: [60, 28, 12, 12], om: 2.6, sc: 3, pc: 2 },
  { k: "SN", n: "Солонец", m: "хужирлаг", c: "#a855f7", tex: [30, 40, 30, 8], om: 1.7, sc: 4, pc: 6 },
  { k: "SC", n: "Солончак", m: "шорвог", c: "#f9a8d4", tex: [30, 50, 20, 10], om: 1, sc: 3, pc: 5 },
  { k: "GL", n: "Глейсоль", m: "намгархаг глейт", c: "#14b8a6", tex: [15, 55, 30, 5], om: 7, sc: 3, pc: 5 },
  { k: "CH", n: "Черноземь", m: "хар шороон", c: "#262626", tex: [20, 55, 25, 8], om: 7, sc: 1, pc: 3 },
  { k: "KS", n: "Касатнозем", m: "хүрэн", c: "#b45309", tex: [45, 35, 20, 12], om: 3.1, sc: 2, pc: 3 },
  { k: "PH", n: "Феозем", m: "нугын бараан", c: "#7c2d12", tex: [25, 52, 23, 8], om: 5, sc: 2, pc: 4 },
  { k: "CL", n: "Кальцисоль", m: "шохойжсон бор", c: "#fde047", tex: [60, 28, 12, 15], om: 0.9, sc: 3, pc: 3 },
  { k: "CM", n: "Камбисоль", m: "ойн бор", c: "#f59e0b", tex: [40, 40, 20, 10], om: 4.3, sc: 2, pc: 3 },
  { k: "RG", n: "Регосоль", m: "сул хөгжилтэй", c: "#fef3c7", tex: [75, 15, 10, 20], om: 0.7, sc: 3, pc: 1 },
];
const SI = Object.fromEntries(SOIL.map((s, i) => [s.k, i])), SRGB = SOIL.map((s) => h2r(s.c));
// K — Уишмейерийн номограммын тэгшитгэл (АНУ-ын нэгж → SI × 0.1317): 100K = 2.1·10⁻⁴·M^1.14·(12 − a) + 3.25(b − 2) + 2.5(c − 3)
function kFactor(s) {
  if (s.K) return s.K; const [, si, cl, vf] = s.tex, Mm = (si + vf) * (100 - cl), a = Math.min(4, s.om);
  return Math.max(0.005, (2.1e-4 * Math.pow(Mm, 1.14) * (12 - a) + 3.25 * (s.sc - 2) + 2.5 * (s.pc - 3)) / 100 * 0.1317);
}
const ZONES = { fs: "Ойт хээр", st: "Хээр", ds: "Цөлөрхөг хээр" }, ZK = Object.keys(ZONES);
// soilMap — байрлал (харьцангуй өндөр, налуу, зүг, TWI, TPI) ба бүсээс хөрсний бүлэг; 3 × 3 олонхын шүүлтүүр, жижиг (< 0.6 %) нэгжийг хөршид нь нэгтгэнэ
function soilMap(g, H, zone, seed) {
  const { w, h } = g, N = w * h, s0 = gstats(g), zr = (s0.max - s0.min) || 1, tw = gstats(H.twi), tp = tpi(g, 4), tps = gstats(tp).sd || 1, NZ = noise(hash(seed, "soil"));
  const out = new Uint8Array(N), ps = (w - 1) * g.cell / 3840;
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
    const e = (g.a[k] - s0.min) / zr, s = H.S.a[k], a = H.A.a[k], nr = a < 0 ? 0 : Math.cos(a * D2R), t = (H.twi.a[k] - tw.mean) / (tw.sd || 1), rid = tp.a[k] / tps;
    const nz = NZ.fbm(i / (w - 1) * ps * 6, j / (h - 1) * ps * 6, { oct: 3 }); let c;
    if (zone === "fs") {
      if (t > 1.7 && s < 3) c = nr > 0 && e < 0.35 && nz > 0.05 ? "HS" : "GL";
      else if (t > 0.9 && s < 4.5) c = "PH";
      else if (s > 24 || (rid > 1.3 && s > 12)) c = "LP";
      else if (nr > 0.3 && e > 0.7) c = "CR";
      else if (nr > 0.25 && s > 8) c = "CM";
      else if (nr > -0.25 + 0.2 * nz) c = "CH";
      else c = "KS";
    } else if (zone === "st") {
      if (t > 1.5 && s < 3) c = e < 0.22 ? "SC" : "GL";
      else if (t > 1.0 && s < 4) c = e < 0.3 ? "SN" : "PH";
      else if (s > 20 || (rid > 1.4 && s > 10)) c = "LP";
      else if (nr > 0.35 && s > 5 && e > 0.45) c = "CH";
      else if (e < 0.3 && s < 3 && nz > 0.2) c = "CL";
      else c = "KS";
    } else {
      if (t > 1.5 && s < 3) c = "SC";
      else if (t > 1.0 && s < 4) c = "SN";
      else if (s > 15 || (rid > 1.3 && s > 8)) c = "LP";
      else if (nz > 0.32) c = "RG";
      else if (e > 0.62 && nr > 0.2) c = "KS";
      else c = "CL";
    }
    out[k] = SI[c];
  }
  const maj = (src) => { const o = new Uint8Array(N), cnt = new Uint16Array(SOIL.length);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { cnt.fill(0); let b = src[k], bc = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = clamp(i + di, 0, w - 1), jj = clamp(j + dj, 0, h - 1), v = src[jj * w + ii]; if (++cnt[v] > bc) { bc = cnt[v]; b = v; } }
      o[k] = bc >= 5 ? b : src[k]; } return o; };
  let m = maj(out);
  for (let pass = 0; pass < 3; pass++) { const n = new Int32Array(SOIL.length); for (let k = 0; k < N; k++) n[m[k]]++; const small = (c) => n[c] > 0 && n[c] < N * 0.006; let any = false;
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) { if (!small(m[k])) continue; any = true; let b = -1, bn = -1;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const v = m[clamp(j + dj, 0, h - 1) * w + clamp(i + di, 0, w - 1)]; if (v !== m[k] && !small(v) && n[v] > bn) { bn = n[v]; b = v; } }
      if (b >= 0) m[k] = b; }
    if (!any) break; }
  return m;
}
// газар ашиглалт: 0 ой, 1 бэлчээр, 2 доройтсон бэлчээр, 3 тариалан, 4 хадлан, 5 суурин; scen — RUSLE-ийн хувилбар
const LU = [{ n: "Ой", c: "#166534", C: 0.003 }, { n: "Бэлчээр", c: "#a3e635", C: 0.03 }, { n: "Доройтсон бэлчээр", c: "#d6a96a", C: 0.15 }, { n: "Тариалан", c: "#facc15", C: 0.35 },
  { n: "Хадлан", c: "#34d399", C: 0.012 }, { n: "Суурин", c: "#ef4444", C: 0.08 }], LRGB = LU.map((q) => h2r(q.c));
function landUse(g, H, soil, zone, seed, scen = "cur") {
  const { w, h } = g, N = w * h, s0 = gstats(g), zr = (s0.max - s0.min) || 1, tw = gstats(H.twi), R = rx(hash(seed, "lu")), out = new Uint8Array(N);
  let best = -1, bd = Infinity; const cx = (w - 1) * (0.35 + 0.3 * R()), cy = (h - 1) * (0.35 + 0.3 * R());
  for (let j = 2, k; j < h - 2; j++) for (let i = 2; i < w - 2; i++) { k = j * w + i; const t = (H.twi.a[k] - tw.mean) / (tw.sd || 1);
    if (H.S.a[k] < 3 && t > 0.2 && t < 1.4) { const d = (i - cx) ** 2 + (j - cy) ** 2; if (d < bd) { bd = d; best = k; } } }
  if (best < 0) best = Math.round(cy) * w + Math.round(cx);
  const si = best % w, sj = (best / w) | 0, rs = Math.max(2, Math.round(w / 40)), rdeg = w / 9 * (scen === "graze" ? 2.4 : 1), PS = Math.max(4, Math.round(w / 16));
  const crop = scen === "plow" ? { s: 12, p: 0.82 } : scen === "rest" ? { s: 3, p: 0.5 } : { s: 5, p: 0.55 };
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
    const e = (g.a[k] - s0.min) / zr, s = H.S.a[k], a = H.A.a[k], nr = a < 0 ? 0 : Math.cos(a * D2R), t = (H.twi.a[k] - tw.mean) / (tw.sd || 1), sc = SOIL[soil[k]].k;
    const d = Math.hypot(i - si, j - sj), par = (hash(seed, Math.floor(i / PS), Math.floor(j / PS)) % 1000) / 1000; let c = 1;
    if (d <= rs) c = 5;
    else if (zone === "fs" ? nr > 0.3 && s > 8 && e > 0.25 : zone === "st" ? nr > 0.45 && s > 10 && e > 0.65 : false) c = 0;
    else if (scen === "rest" && s > 15) c = nr > 0 && zone !== "ds" ? 0 : 1;
    else if (t > 1.0 && s < 4 && sc !== "SC") c = 4;
    else if (s < crop.s && e < 0.75 && ["CH", "KS", "PH", "CM", "CL"].includes(sc) && (scen === "plow" || sc !== "CL") && par < crop.p) c = 3;
    else if (scen !== "rest" && (d < rdeg || (nr < -0.3 && s > (scen === "graze" ? 6 : 12) && par > 0.35))) c = 2;
    out[k] = c;
  }
  return out;
}
// шошгоны текстийг богиносгох
const short = (s, n = 18) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

const M = {};

/* ======================= erosion — налуу туршилтын талбай, бороо дуурайлгагч ======================= */
M.erosion = (X, K, B, G) => {
  const P = X.p, LOW = isLow(), VR = KIT.rng(911);
  const COV = { bare: "Нүцгэн (уурын талбай)", crop: "Үр тариа (мөр)", mulch: "Сүрлэн хучлага", grass: "Олон наст өвс" }, CK = Object.keys(COV);
  const PRO = { none: "Хамгаалалтгүй", contour: "Хөндлөн (горизонталь) хагалгаа", terr: "Дэнж", strip: "Өвсөн зурвас (доод хэсэгт)" }, PK = Object.keys(PRO);
  const CS = { bare: "нүцгэн", crop: "үр тариа", mulch: "хучлага", grass: "өвс" }, PS = { none: "—", contour: "хөндлөн", terr: "дэнж", strip: "зурвас" };
  const SOILS = { sl: { n: "Тоосорхог шавранцар", f0: 60, fc: 8, ki: 0.0096, c: "#8b5a3c" }, ls: { n: "Элсэнцэр", f0: 120, fc: 28, ki: 0.005, c: "#c49a6c" },
    cl: { n: "Шаварлаг шавранцар", f0: 40, fc: 3.5, ki: 0.0068, c: "#6e4630" } };
  // cg — салалтын үржвэр (USLE-ийн C-тэй дүйцнэ), fi — шингээлтийн үржвэр, ic — тосолт, sd — хотгорын нөөц (мм), crust — царцдасжилт
  const CV = { bare: { cg: 1, fi: 1, ic: 0, sd: 1, crust: 0.45 }, crop: { cg: 0.42, fi: 1.15, ic: 1, sd: 1.5, crust: 0.2 }, mulch: { cg: 0.12, fi: 1.5, ic: 1.5, sd: 2.5, crust: 0 },
    grass: { cg: 0.025, fi: 2.4, ic: 2, sd: 3, crust: 0 } };
  const PR = { none: { p: 1, sd: 0, trap: 0, qf: 1 }, contour: { p: 0.55, sd: 4, trap: 0, qf: 1 }, terr: { p: 0.15, sd: 9, trap: 0, qf: 0.85 }, strip: { p: 1, sd: 1, trap: 0.7, qf: 0.72 } };
  const AREA = 44, LP = 4.4, WP = 2.0, ZF = 1.25, XS = [-3.7, 0, 3.7], NM = ["A", "B", "C"], PC = ["#e11d48", "#2563eb", "#16a34a"], TAU_D = 2.5;
  const DEF = [["bare", "none", 15], ["crop", "contour", 15], ["grass", "none", 15]];
  const st = { seed: seed0(), sel: 0, plots: DEF.map((d) => d.slice()), ph: "idle", t: 0, rain: 0, acc: [], log: [], samples: 0, nx: 0, ev: [60, 30, "sl"] };
  const fresh = () => [0, 0, 0, 0, 0, 0, 0, 0]; // [ic, sto, det, inf, run (л), sed (г), q (мм/ц), c (г/л)]
  st.acc = [fresh(), fresh(), fresh()];
  const vary = (n) => { const h1 = hash(st.seed, n, 3); return { k: 0.88 + 0.24 * ((h1 % 1000) / 1000), f: 0.9 + 0.2 * (((h1 >> 10) % 1000) / 1000) }; };
  /* ---- 3D тайз ---- */
  X.add(X.box(16.6, 0.12, 7.6, "#6f7d4a", { r: 0.95 }), 0, 0, 0);
  const wedgeGeo = K.geo("gslc-wedge", () => { const g = new T.BufferGeometry(), v = [];
    const q = (a, b, c) => v.push(...a, ...b, ...c), A0 = [-0.5, 0, 0], B0 = [0.5, 0, 0], C0 = [-0.5, 0, -1], D0 = [0.5, 0, -1], E0 = [-0.5, 1, -1], F0 = [0.5, 1, -1];
    q(A0, B0, F0); q(A0, F0, E0); q(C0, E0, F0); q(C0, F0, D0); q(A0, E0, C0); q(B0, D0, F0); q(A0, C0, D0); q(A0, D0, B0);
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; });
  const plots = XS.map((x, n) => {
    const wd = new T.Mesh(wedgeGeo, X.mat("#7a5a3e", { r: 0.95 })); wd.position.set(x, 0.12, ZF); X.g.add(wd);
    const pg = new T.Group(); pg.position.set(x, 0.12, ZF); X.g.add(pg);
    const sm = K.own("#8b5a3c", { r: 0.97 }), slab = new T.Mesh(K.boxGeo(), sm); slab.scale.set(WP, 0.16, LP); slab.position.z = -LP / 2; slab.receiveShadow = true; pg.add(slab);
    for (const sx of [-1, 1]) { const b = new T.Mesh(K.boxGeo(), X.mat("#94a3b8", { m: 0.6, r: 0.35 })); b.scale.set(0.05, 0.3, LP); b.position.set(sx * (WP / 2 + 0.025), 0, -LP / 2); pg.add(b); }
    const top = new T.Mesh(K.boxGeo(), X.mat("#94a3b8", { m: 0.6, r: 0.35 })); top.scale.set(WP + 0.1, 0.3, 0.05); top.position.set(0, 0, -LP - 0.025); pg.add(top);
    const ng = LOW ? 60 : 130, grass = G.trees(ng, { kind: "grass", parent: pg, scale: 0.9, shadow: false }), crop = G.trees(LOW ? 36 : 60, { kind: "grass", parent: pg, scale: 1.7, shadow: false });
    const strip = G.trees(LOW ? 24 : 44, { kind: "grass", parent: pg, scale: 1.1, shadow: false }), mul = K.inst(K.boxGeo(), LOW ? 70 : 140, { parent: pg, shadow: false });
    const rid = K.inst(K.boxGeo(), 9, { parent: pg }), wall = K.inst(K.boxGeo(), 3, { parent: pg });
    for (let i = 0; i < 9; i++) rid.color(i, "#6b4630"); for (let i = 0; i < 3; i++) wall.color(i, "#9ca3af");
    for (let i = 0; i < mul.n; i++) mul.color(i, i % 3 ? "#e9c46a" : "#d4a64a");
    const gut = X.box(WP + 0.16, 0.12, 0.22, "#475569", { m: 0.5 }); X.add(gut, x, 0.12, ZF + 0.13);
    const ch = X.box(0.12, 0.06, 0.36, "#64748b", { m: 0.5 }); X.add(ch, x, 0.16, ZF + 0.42);
    const V = X.vessel("beaker", { r: 0.42, h: 0.82, color: "#c9a070", level: 0, op: 0.82 }); X.add(V.g, x, 0.12, ZF + 0.95);
    const lb = X.label(NM[n], [x, 1.9, ZF - LP]);
    return { pg, wd, sm, slab, grass, crop, strip, mul, rid, wall, V, lb, th: 0 };
  });
  const tag = (o, t) => X.tag(o, t);
  plots.forEach((p, n) => { tag(p.slab, `Туршилтын талбай ${NM[n]} — 22 × 2 м (44 м²)`); tag(p.V.glass, `Урсац цуглуулах сав ${NM[n]} (1 м³-ийн загвар)`); });
  // бороо дуурайлгагч: тулгуур, хоолой, хошуу, насос
  for (const sx of [-5.9, 5.9]) X.add(X.cyl(0.07, 0.08, 4.7, "#64748b", { m: 0.6 }), sx, 0.12, ZF - LP * 0.5);
  const bar = X.box(11.9, 0.1, 0.1, "#475569", { m: 0.6 }); X.add(bar, 0, 4.72, ZF - LP * 0.5);
  XS.forEach((x) => { for (const dz of [-0.28, 0.28]) X.add(X.cyl(0.07, 0.03, 0.16, "#1e293b", { m: 0.5 }), x, 4.56, ZF - LP * (0.5 + dz)); });
  for (const dz of [-0.28, 0.28]) X.add(X.box(11.6, 0.05, 0.05, "#64748b", { m: 0.5 }), 0, 4.68, ZF - LP * (0.5 + dz));
  const pump = X.cyl(0.55, 0.55, 1.3, "#1d4ed8", { r: 0.4 }); X.add(pump, 6.9, 0.12, ZF - 1.2); tag(pump, "Бороо дуурайлгагчийн усны сав, насос (эрчмийг тохируулна)");
  X.add(X.box(0.5, 0.5, 0.4, "#0f172a", { r: 0.4 }), 6.9, 1.42, ZF - 1.2);
  const NR = LOW ? 320 : 760, NQ = LOW ? 180 : 420, rain = G.parts(NR, { size: 0.045, color: "#bfdbfe" }), run = G.parts(NQ, { size: 0.075, color: "#93c5fd" });
  const rp = Array.from({ length: NR }, () => [VR.int(0, 2), VR() * 2 - 1, VR(), 4.5 * VR()]), qp = Array.from({ length: NQ }, (_, i) => [i % 3, VR() * 2 - 1, VR()]);
  const lblS = X.label("", [0, 5.25, ZF - LP * 0.5], { cls: "hot" });
  /* ---- загвар ---- */
  const sfOf = (sp) => { const s = Math.sin(Math.atan(sp / 100)); return 1.05 - 0.85 * Math.exp(-4 * s); };
  function simStep(dtm) {
    const [I, dur, sk] = st.ev, so = SOILS[sk] || SOILS.sl, rainOn = st.t < dur; st.t += dtm; const r = rainOn ? I : 0; if (rainOn) st.rain += I * dtm / 60;
    st.plots.forEach(([cov, pro, sp], n) => {
      const a = st.acc[n], c = CV[cov], p = PR[pro], v = vary(n); let net = r * dtm / 60;
      if (a[0] < c.ic && net > 0) { const tk = Math.min(net, c.ic - a[0]); a[0] += tk; net -= tk; }
      const fc = so.fc * c.fi * v.f * (1 - c.crust * Math.min(1, st.t / 25)), f0 = so.f0 * c.fi * v.f, fcap = fc + (f0 - fc) * Math.exp(-0.09 * st.t);
      let wat = a[1] + net; const inf = Math.min(wat, fcap * dtm / 60); wat -= inf; a[3] += inf;
      const sd = c.sd + p.sd; if (wat > sd) { a[2] += wat - sd; wat = sd; } a[1] = wat;
      const out = a[2] * (1 - Math.exp(-dtm / TAU_D)); a[2] -= out; const qmm = out * p.qf, qr = qmm / (dtm / 60);
      const sn = Math.sin(Math.atan(sp / 100)), rill = 1 + 1.5 * Math.max(0, sn - 0.1) * qr / 30;
      const E = so.ki * v.k * (r + 0.4 * qr) * qr * sfOf(sp) * c.cg * p.p * rill * (1 - p.trap); // г/м²·мин
      a[4] += qmm * AREA; a[5] += E * AREA * dtm; a[6] = qr; a[7] = qr > 0.05 ? E / (qr / 60) : 0;
    });
  }
  const conc = (n) => (st.acc[n][4] > 0.5 ? st.acc[n][5] / st.acc[n][4] : 0), tha = (n) => st.acc[n][5] / AREA / 100;
  function visPlot(n) {
    const [cov, pro, sp] = st.plots[n], p = plots[n], th = Math.atan(sp / 100); p.th = th; p.pg.rotation.x = th; p.wd.scale.set(WP, LP * Math.sin(th), LP * Math.cos(th));
    p.sm.color.copy(X.col((SOILS[P.soil] || SOILS.sl).c));
    const R = KIT.rng(31 + n), y0 = 0.16, ctr = pro === "contour" || pro === "terr";
    for (let i = 0; i < p.grass.count; i++) { if (cov !== "grass") { p.grass.hide(i); continue; } p.grass.set(i, (R() - 0.5) * WP * 0.94, y0, -R() * LP * 0.98, 0.7 + 0.5 * R(), R() * 0.4 - 0.2); }
    const nc = p.crop.count, rows = 6, per = Math.ceil(nc / rows);
    for (let i = 0; i < nc; i++) { if (cov !== "crop") { p.crop.hide(i); continue; } const r0 = i % rows, q = Math.floor(i / rows) / per;
      const x = ctr ? (q - 0.5) * WP * 0.92 : (r0 / (rows - 1) - 0.5) * WP * 0.82, z = ctr ? -(r0 + 0.5) / rows * LP : -(q + 0.04) * LP * 0.96; p.crop.set(i, x, y0, z, 0.8 + 0.3 * R(), 0.3); }
    for (let i = 0; i < p.mul.n; i++) { if (cov !== "mulch") { p.mul.hide(i); continue; } p.mul.set(i, (R() - 0.5) * WP * 0.92, y0, -R() * LP * 0.98, 0.22, 0.012, 0.025, R() * Math.PI); }
    for (let i = 0; i < 9; i++) { if (pro !== "contour") { p.rid.hide(i); continue; } p.rid.set(i, 0, y0, -(i + 0.5) / 9 * LP, WP * 0.96, 0.05, 0.09); }
    for (let i = 0; i < 3; i++) { if (pro !== "terr") { p.wall.hide(i); continue; } p.wall.set(i, 0, y0 - 0.02, -(i + 1) / 4 * LP, WP * 0.98, 0.2, 0.12); }
    for (let i = 0; i < p.strip.count; i++) { if (pro !== "strip") { p.strip.hide(i); continue; } p.strip.set(i, (R() - 0.5) * WP * 0.94, y0, -R() * LP * 0.2, 0.8 + 0.4 * R(), 0.2); }
    const yTop = 0.12 + LP * Math.sin(th) + 0.75; p.lb.pos = [XS[n], yTop, ZF - LP * Math.cos(th)];
    p.lb.set(K.small ? `${NM[n]} · ${sp} %` : `${NM[n]} · ${CS[cov]}${pro !== "none" ? " + " + PS[pro] : ""} · ${sp} %`);
  }
  function visTank(n) { const a = st.acc[n], V = plots[n].V, c = conc(n); V.setLevel(clamp(a[4] / 1000, 0, 1)); const t = clamp(c / 30, 0, 1);
    V.setColor(KIT.mixc("#bfdbfe", "#7c4a1e", Math.sqrt(t)), 0.55 + 0.35 * t); }
  const visAll = () => { for (let n = 0; n < 3; n++) { visPlot(n); visTank(n); } status(); };
  const PHN = { idle: "Бэлэн", rain: "Бороо орж байна", drain: "Урсац тасарч байна", done: "Дууссан — дээж авна уу", sampled: "Дээж авсан" };
  function status() { lblS.set(st.ph === "rain" ? `Бороо ${st.ev[0]} мм/ц · ${nf(st.t, 1)} / ${st.ev[1]} мин` : st.ph === "drain" ? `Урсац тасарч байна · ${nf(st.t, 1)} мин` : PHN[st.ph]); }
  function syncSel() { const [c, p, s] = st.plots[st.sel]; X.setParam("cov", c); X.setParam("prot", p); X.setParam("slope", s); }
  function startRain() {
    st.acc = [fresh(), fresh(), fresh()]; st.t = 0; st.rain = 0; st.nx = 0; st.ph = "rain"; st.ev = [+P.I, +P.dur, P.soil];
    X.chartCfg({ series: st.plots.map(([c, p, s], n) => ({ n: `${NM[n]}: ${CS[c]}${p !== "none" ? "+" + PS[p] : ""}, ${s} %`, c: PC[n] })) });
    for (let n = 0; n < 3; n++) X.plot(n, 0, 0); visAll(); X.step(1); X.note(`Бороо: ${P.I} мм/ц, ${P.dur} мин`);
  }
  function sample() {
    if (st.ph !== "done") { X.note(st.ph === "sampled" ? "Энэ борооны дээжийг аль хэдийн авсан — дахин «Бороо» эхлүүлнэ үү" : "Бороо дуусч, урсац тасартал хүлээнэ үү", true); return; }
    const [I, dur, sk] = st.ev, so = SOILS[sk] || SOILS.sl;
    for (let n = 0; n < 3; n++) { const [cov, pro, sp] = st.plots[n], a = st.acc[n], h1 = hash(st.seed, st.samples, n), e1 = 1 + 0.02 * (((h1 % 2001) / 1000) - 1), e2 = 1 + 0.04 * ((((h1 >> 11) % 2001) / 1000) - 1);
      const Vl = a[4] * e1, c = conc(n) * e2, loss = Vl * c / AREA / 100, rc = st.rain > 0 ? a[4] / AREA / st.rain * 100 : 0;
      X.row([NM[n], `${CS[cov]} / ${PS[pro]}`, sp, `${I} × ${dur}`, so.n, nf(Vl, 0), nf(c, 1), nf(loss, 2)]);
      st.log.push([cov, pro, sp, I, dur, sk, +loss.toFixed(4), +rc.toFixed(1)]); }
    if (st.log.length > 60) st.log.splice(0, st.log.length - 60);
    st.samples++; st.ph = "sampled"; status(); X.step(2); X.note("Савнуудын урсац, лагийг хэмжиж бүртгэв");
  }
  function score() {
    const Lg = st.log, best = (vi) => { const m = new Map(); for (const e of Lg) { const k = [0, 1, 2, 3, 4, 5].filter((i) => i !== vi).map((i) => e[i]).join("|");
      if (!m.has(k)) m.set(k, new Map()); m.get(k).set(e[vi], e); } let b = null; for (const g of m.values()) if (!b || g.size > b.size) b = g; return b || new Map(); };
    const gc = best(0), gp = best(1), gs = best(2), gi = best(3), gso = best(5);
    const c1 = st.samples >= 1, c2 = gc.size >= 3, c3 = gp.size >= 2, c4 = gs.size >= 2, c5 = gi.size >= 2, c6 = gso.size >= 2;
    const bare = gc.get("bare"), txt = (g, f) => [...g.values()].map(f).join(", ");
    const t2 = c2 ? ` — ${txt(gc, (e) => `${CS[e[0]]} ${nf(e[6], 2)}` + (bare && e !== bare && bare[6] > 0 ? ` (${nf(e[6] / bare[6] * 100, 1)} %)` : ""))} т/га` : "";
    const np = gp.get("none"), t3 = c3 ? ` — ${txt(gp, (e) => `${PS[e[1]] === "—" ? "хамгаалалтгүй" : PS[e[1]]} ${nf(e[6], 2)}` + (np && e !== np && np[6] > 0 ? ` (P ≈ ${nf(e[6] / np[6], 2)})` : ""))} т/га` : "";
    const t4 = c4 ? ` — ${txt(gs, (e) => `${e[2]} %: ${nf(e[6], 2)}`)} т/га` : "", t5 = c5 ? ` — ${txt(gi, (e) => `${e[3]} мм/ц: ${nf(e[6], 2)} т/га, урсцын илтгэлцүүр ${nf(e[7], 0)} %`)}` : "";
    verdict(X, [[c1, `Бороо дуурайлгаж, савнаас дээж авсан (${st.samples} удаа)`, 15], [c2, `Бүрхэвчийн ${gc.size} төрлийг ижил нөхцөлд харьцуулсан (≥ 3)${t2}`, 20],
      [c3, `Хамгаалах аргыг харьцуулсан (≥ 2)${t3}`, 20], [c4, `Налуугийн нөлөөг хэмжсэн (≥ 2)${t4}`, 15], [c5, `Борооны эрчмийн нөлөөг хэмжсэн (≥ 2)${t5}`, 15],
      [c6, `Хөрсний ширхэгийн нөлөөг хэмжсэн (≥ 2 хөрс)`, 15]],
      "Лавлах (USLE-ийн C, P): олон наст өвс C ≈ 0.003–0.05, сүрлэн хучлага ≈ 0.05–0.2, үр тариа ≈ 0.2–0.5; хөндлөн хагалгаа P ≈ 0.5–0.6, дэнж ≈ 0.1–0.2, өвсөн зурвас лагийн 50–80 %-ийг баривчилна.");
    X.step(4);
  }
  function tickVis(dt, t) {
    const raining = st.ph === "rain" && st.t < st.ev[1], dens = clamp(st.ev[0] / 120, 0.15, 1);
    for (let i = 0; i < NR; i++) { const q = rp[i]; if (!raining || i > NR * dens) { rain.hide(i); continue; }
      const n = q[0], th = plots[n].th, x = XS[n] + q[1] * WP * 0.48, s = q[2], ys = 0.3 + s * LP * Math.sin(th), z = ZF - s * LP * Math.cos(th);
      q[3] -= dt * 7.5; const y = 4.5 - (4.5 - ys) * (1 - q[3] / 4.5); if (y <= ys) { q[3] = 4.5; q[1] = VR() * 2 - 1; q[2] = VR(); } rain.set(i, x, Math.max(ys, y), z); }
    for (let i = 0; i < NQ; i++) { const q = qp[i], n = q[0], a = st.acc[n], qr = a[6]; if (qr < 0.4 || st.ph === "idle" || st.ph === "sampled") { run.hide(i); continue; }
      const th = plots[n].th; q[2] -= dt * (0.25 + qr / 60) * (0.7 + 0.6 * ((i * 37) % 10) / 10); if (q[2] < 0) { q[2] = 0.15 + 0.85 * VR(); q[1] = VR() * 2 - 1; }
      const s = q[2], y = 0.32 + s * LP * Math.sin(th) + 0.02, z = ZF - s * LP * Math.cos(th); run.set(i, XS[n] + q[1] * WP * 0.46, y, z);
      if ((i + Math.floor(t * 4)) % 9 === 0) run.col(i, KIT.mixc("#bfdbfe", "#7c4a1e", Math.sqrt(clamp(a[7] / 30, 0, 1)))); }
    rain.flush(); run.flush();
  }
  return {
    title: "Хөрсний элэгдэл: туршилтын талбай, бороо дуурайлгагч",
    goal: "Налуу <b>туршилтын 3 талбайд</b> бүрхэвч, налуу, хамгаалах аргыг өөр өөрөөр тохируулж, <b>бороо дуурайлгагчаар</b> ижил бороо оруулна. " +
      "Сав бүрийн урсац (л), лагийн агууламжийг (г/л) хэмжиж <b>хөрсний алдагдлыг</b> (т/га) тооцож, элэгдлийн хүчин зүйл ба хамгаалах аргын (ойн/өвсөн зурвас, дэнж, ургамлан бүрхэвч) үр нөлөөг харьцуулна.",
    kit: ["Туршилтын 3 талбай (22 × 2 м, налуу 5–35 %)", "Бороо дуурайлгагч (хошуу, насос, эрч 20–120 мм/ц)", "Урсац цуглуулах тэвш, сав (1 м³)", "Лагийн дээж (жин, г/л)",
      "Бүрхэвч: нүцгэн, үр тариа, сүрлэн хучлага, олон наст өвс", "Хамгаалалт: хөндлөн хагалгаа, дэнж, өвсөн зурвас"],
    theory: "<b>Элэгдлийн төрөл:</b> дуслын (бороо хөрсний бөөмийг цохиж салгана), гадаргын (давхаргын), гуу жалгын (урсгал төвлөрч зүсэнэ). Усан элэгдэл ↑: борооны эрч, налуу, налуугийн урт, " +
      "хөрсний элэгдэмтгий чанар (тоосонцор ихтэй, ялзмаг багатай); ↓: ургамлан бүрхэвч, хучлага, хөндлөн хагалгаа, дэнж, хамгаалалтын зурвас.<br>" +
      "<b>Шингээлт (Хортон):</b> f(t) = f<sub>c</sub> + (f<sub>0</sub> − f<sub>c</sub>)·e<sup>−kt</sup>; нүцгэн хөрсөнд царцдас үүсч f<sub>c</sub> буурна. Гадаргын урсац q = I − f (хотгорын нөөц дүүрсний дараа).<br>" +
      "<b>Салалт:</b> E ≈ K<sub>i</sub>·(I + 0.4q)·q·S<sub>f</sub>·C·P, S<sub>f</sub> = 1.05 − 0.85·e<sup>−4 sin θ</sup> (WEPP-ийн налуугийн үржвэр); өвсөн зурвас лагийг шүүнэ.<br>" +
      "<b>Хөрсний алдагдал:</b> A = V·c / талбай (г/м²); 1 т/га = 100 г/м². Урсцын илтгэлцүүр = урсац / бороо. Коэффициентүүд — сургалтын утга.",
    safety: "Хээрийн туршилтад талбайн хүрээ, тэвшийг газарт сайтар суулгаж, усны насосыг газардуулна; цахилгаан утсыг уснаас хол байлгана. " +
      "Нойтон налуу гулгамтгай — гутал, бээлий өмсөж, лагийн савыг 2 хүн өргөнө. Дээжийн савыг шошголж, жинлэхийн өмнө сайтар хутгана.",
    steps: ["Талбай сонгож (A, B, C) бүрхэвч, хамгаалалт, налууг тохируулна.", "Борооны эрч, үргэлжлэх хугацааг сонгож «Бороо эхлүүлэх».",
      "Бороо дуусч урсац тасарсны дараа «Дээж авах» — урсац, лаг, алдагдлыг бүртгэнэ.", "Бүрхэвч, хамгаалалт, налуу, эрч, хөрсийг нэг нэгээр нь өөрчилж давтана.", "«Дүгнэлт» — оноо ба лавлах C, P-тэй харьцуулалт."],
    params: [
      { k: "sel", n: "Талбай сонгох", opts: [[0, "A талбай"], [1, "B талбай"], [2, "C талбай"]], v: 0 },
      { k: "cov", n: "Бүрхэвч", opts: CK.map((k) => [k, COV[k]]), v: "bare" },
      { k: "prot", n: "Хамгаалалт", opts: PK.map((k) => [k, PRO[k]]), v: "none" },
      { k: "slope", n: "Налуу", u: "%", min: 5, max: 35, step: 5, v: 15 },
      { k: "I", n: "Борооны эрч", u: "мм/ц", min: 20, max: 120, step: 10, v: 60 },
      { k: "dur", n: "Борооны үргэлжлэх хугацаа", u: "мин", min: 10, max: 60, step: 5, v: 30 },
      { k: "soil", n: "Хөрс", opts: Object.keys(SOILS).map((k) => [k, SOILS[k].n]), v: "sl" },
      { k: "spd", n: "Хурд", opts: [[1, "1 с = 1 мин"], [2, "1 с = 2 мин"], [4, "1 с = 4 мин"]], v: 2 },
    ],
    actions: [{ k: "rain", n: "Бороо эхлүүлэх", icon: "play", pri: true }, { k: "samp", n: "Дээж авах", icon: "rec" }, { k: "new", n: "Шинэ талбай", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, мин", y: "Хөрсний алдагдал (хуримтлал), г/м²", type: "line", series: NM.map((n, i) => ({ n, c: PC[i] })) },
    cols: ["Талбай", "Бүрхэвч / хамгаалалт", "Налуу, %", "Бороо, мм/ц × мин", "Хөрс", "Урсац, л", "Лаг, г/л", "Алдагдал, т/га"],
    view: K.view({ w: 15.5, h: 7.6, target: [0, K.small ? 2.4 : 1.7, 0.2], dir: [0, 0.62, 1] }),
    reset() { st.seed = seed0(); st.sel = 0; st.plots = DEF.map((d) => d.slice()); st.ph = "idle"; st.t = st.rain = 0; st.acc = [fresh(), fresh(), fresh()]; st.log = []; st.samples = 0;
      X.clearRows(); X.result(null); X.setParam("sel", 0); syncSel(); visAll(); },
    onParam(k, v) {
      const live = st.ph === "rain" || st.ph === "drain";
      if (k === "sel") { st.sel = clamp(Math.round(+v) || 0, 0, 2); syncSel(); return; }
      if (k === "cov" || k === "prot" || k === "slope" || k === "I" || k === "dur" || k === "soil") {
        if (live) { X.note("Бороо орж байх үед тохиргоог өөрчлөхгүй — дуустал хүлээнэ үү", true); if (k !== "I" && k !== "dur" && k !== "soil") syncSel(); return; }
        if (k === "cov" || k === "prot" || k === "slope") { const pl = st.plots[st.sel]; if (k === "cov") pl[0] = oneOf(v, CK, "bare"); else if (k === "prot") pl[1] = oneOf(v, PK, "none");
          else pl[2] = clamp(Math.round(+v / 5) * 5, 5, 35); X.step(0); }
        visAll();
      }
    },
    onAction(k) {
      if (k === "rain") { if (st.ph === "rain" || st.ph === "drain") { st.ph = "done"; status(); X.note("Борооны дуурайлгагчийг зогсоов — дээж авч болно"); } else startRain(); }
      else if (k === "samp") sample();
      else if (k === "new") { st.seed = seed0(); st.ph = "idle"; st.t = st.rain = 0; st.acc = [fresh(), fresh(), fresh()]; visAll(); X.note("Талбайн хөрсийг шинэчлэв (шинэ дээж)"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05);
      if (st.ph === "rain" || st.ph === "drain") {
        let rem = dt * (+P.spd || 2); while (rem > 1e-9) { const h1 = Math.min(0.1, rem); simStep(h1); rem -= h1; }
        if (st.t >= st.nx) { st.nx = Math.floor(st.t) + 1; for (let n = 0; n < 3; n++) X.plot(n, +st.t.toFixed(2), +(st.acc[n][5] / AREA).toFixed(3)); }
        if (st.ph === "rain" && st.t >= st.ev[1]) st.ph = "drain";
        if (st.ph === "drain" && st.acc.every((a) => a[2] < 0.002)) { st.ph = "done"; X.note("Урсац тасарлаа — «Дээж авах»"); }
        for (let n = 0; n < 3; n++) visTank(n); status();
      }
      tickVis(dt, t);
    },
    read: () => [["Үе шат", PHN[st.ph]], ["Хугацаа", nf(st.t, 1), "мин"], ["Бороо (нийт)", nf(st.rain, 1), "мм"],
      ...NM.map((m, n) => [`${m}: урсац · алдагдал`, `${nf(st.acc[n][4], 0)} л · ${nf(tha(n), 2)} т/га`])],
    busy: () => st.ph === "rain" || st.ph === "drain",
    snap: () => pack({ seed: st.seed, sel: st.sel, plots: st.plots, ph: st.ph, t: st.t, rain: st.rain, acc: st.acc, log: st.log, samples: st.samples, nx: st.nx, ev: st.ev }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.sel = Math.round(num(s.sel, 0, 2, 0));
      const pl = arr(s.plots, 3); st.plots = DEF.map((d, n) => { const q = Array.isArray(pl[n]) ? pl[n] : d; return [oneOf(q[0], CK, d[0]), oneOf(q[1], PK, d[1]), clamp(Math.round(num(q[2], 5, 35, d[2]) / 5) * 5, 5,
        35)]; });
      st.ph = oneOf(s.ph, Object.keys(PHN), "idle"); st.t = num(s.t, 0, 200, 0); st.rain = num(s.rain, 0, 500, 0); st.nx = num(s.nx, 0, 300, 0);
      const ac = arr(s.acc, 3); st.acc = [0, 1, 2].map((n) => { const q = Array.isArray(ac[n]) ? ac[n] : []; return fresh().map((d, i) => num(q[i], 0, 1e7, 0)); });
      st.log = arr(s.log, 60).filter((e) => Array.isArray(e) && e.length >= 8).map((e) => [oneOf(e[0], CK, "bare"), oneOf(e[1], PK, "none"), num(e[2], 5, 35, 15), num(e[3], 0, 200, 60),
        num(e[4], 0, 120, 30), oneOf(e[5], Object.keys(SOILS), "sl"), num(e[6], 0, 1e4, 0), num(e[7], 0, 100, 0)]);
      st.samples = Math.round(num(s.samples, 0, 1e5, 0)); const ev = arr(s.ev, 3);
      st.ev = [num(ev[0], 20, 120, 60), num(ev[1], 10, 60, 30), oneOf(ev[2], Object.keys(SOILS), "sl")]; X.setParam("sel", st.sel); syncSel(); visAll();
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= wind — салхины элэгдэл: хонгил ба ойн зурвас ======================= */
M.wind = (X, K, B, G) => {
  const P = X.p, LOW = isLow(), VR = KIT.rng(4242), KAP = 0.4, RA = 1.23, GR = 9.81, RP = 2650, Z0 = 0.0005, ZR = 2, XW = 50, XA = -5, FW = 97, FH = 41;
  const TEX = { sa: { n: "Элс", d: 0.25e-3, cl: 3, ef: 0.9, c: "#d9b77a" }, sl: { n: "Элсэнцэр шавранцар", d: 0.15e-3, cl: 10, ef: 0.62, c: "#b98b5c" },
    lo: { n: "Шавранцар", d: 0.2e-3, cl: 20, ef: 0.38, c: "#8b6a4a" }, cl: { n: "Шавар (бөөгнөрөлтэй)", d: 0.35e-3, cl: 40, ef: 0.2, c: "#6b4f3a" } }, TK = Object.keys(TEX);
  const st = { seed: seed0(), tl: [], al: [], tun: [0, 0, 0], n: 0 }; // tun: [ажиллаж буй, t (с), M (г)]
  /* ---- физик ---- */
  const ustar = (U) => KAP * U / Math.log(ZR / Z0);
  const wp = (tx) => 0.0014 * TEX[tx].cl ** 2 + 0.17 * TEX[tx].cl;
  const uthr = (tx, w) => { const d = TEX[tx].d, dry = Math.sqrt(0.0123 * (RP / RA * GR * d + 3e-4 / (RA * d))), p = wp(tx); return dry * (w > p ? Math.sqrt(1 + 1.21 * Math.pow(w - p, 0.68)) : 1); };
  const flux = (us, ut, tx, cov) => { if (!(us > ut)) return 0; const r = ut / us; return 2.61 * RA / GR * us ** 3 * (1 + r) * (1 - r * r) * TEX[tx].ef * Math.exp(-0.0438 * cov) * 1000; };
  const cur = () => { const us = ustar(+P.U), ut = uthr(P.tex, +P.w); return { us, ut, q: flux(us, ut, P.tex, +P.cov) }; };
  const belts = () => Array.from({ length: +P.nb || 1 }, (_, k) => k * +P.sp);
  const red = (xi) => { const ph = +P.por / 100, Rm = 0.9 - 0.75 * ph, xm = 2 + 6 * ph, lam = 6 + 14 * ph; let R = 0;
    for (const b of belts()) { const d = xi - b, r = d >= 0 ? (d <= xm ? Rm * (0.6 + 0.4 * d / xm) : Rm * Math.exp(-Math.pow((d - xm) / lam, 1.5))) : 0.35 * Rm * Math.exp(d / 1.8); if (r > R) R = r; }
    return R; };
  const qRel = new Float32Array(FW), F = { prot: 0, mean: 0, q0: 0 };
  function field() {
    const { ut, q } = cur(); F.q0 = q; let s = 0, n = 0;
    for (let i = 0; i < FW; i++) { const xi = XA + i / (FW - 1) * XW, qq = flux(ustar(+P.U * (1 - red(xi))), ut, P.tex, +P.cov); qRel[i] = q > 0 ? qq / q : 0; if (xi >= 0) { s += qRel[i]; n++; } }
    F.mean = q > 0 ? s / n * 100 : NaN; let x = 0; while (x < 60 && red(x) >= 0.2) x += 0.1; F.prot = x;
  }
  /* ---- 3D: суурь, хонгил ---- */
  X.add(X.box(16.6, 0.12, 7.6, "#8a9a63", { r: 0.95 }), 0, 0, 0);
  const TX0 = -7.5, TX1 = -2.9, TZ = 0.2, TW = 0.8, TH = 0.66, TY = 0.12, TL = TX1 - TX0, TM = (TX0 + TX1) / 2;
  const tray = K.own(TEX.lo.c, { r: 0.97 }), trayM = new T.Mesh(K.boxGeo(), tray); trayM.scale.set(TL, 0.08, TW - 0.06); trayM.position.set(TM, TY, TZ); X.g.add(trayM);
  const wall = X.box(TL, TH, TW, K.own("#dbeafe", { op: 0.16, side: true })); X.add(wall, TM, TY, TZ); wall.renderOrder = 2;
  for (let q = 0; q <= 5; q++) { const x = TX0 + q / 5 * TL; for (const [w, h, y, z] of [[0.05, 0.05, TY + TH, 0], [0.05, TH, TY, -TW / 2], [0.05, TH, TY, TW / 2]]) X.add(X.box(w, h, z ? 0.04 : TW, "#64748b",
    { m: 0.5 }), x, y, TZ + z); }
  const fan = X.cyl(0.46, 0.46, 0.5, "#1e293b", { r: 0.5 }); fan.rotation.z = Math.PI / 2; X.add(fan, TX0 + 0.2, TY + TH / 2 + 0.03, TZ);
  const blades = new T.Group(); blades.position.set(TX0 + 0.03, TY + TH / 2 + 0.03, TZ); X.g.add(blades);
  for (let q = 0; q < 4; q++) { const b = new T.Mesh(K.boxGeo(), X.mat("#cbd5e1", { m: 0.6 })); b.scale.set(0.02, 0.38, 0.09); b.rotation.x = q * Math.PI / 2; blades.add(b); }
  const trap = X.box(0.07, 0.3, 0.08, "#f59e0b", { m: 0.4 }); X.add(trap, TX1 - 0.25, TY + 0.08, TZ);
  const jar = X.vessel("beaker", { r: 0.14, h: 0.3, color: TEX.lo.c, level: 0, op: 0.9 }); X.add(jar.g, TX1 + 0.35, TY, TZ + 0.2);
  X.tag(wall, "Хээрийн салхины хонгил (ажлын хэсэг 4.6 м-ийн загвар) — сэнс, хөрсний тавиур, элс барих хавх"); X.tag(trap, "Элс барих хавх (оролт 2 см, бариулалт 90 %)");
  const NS = LOW ? 120 : 260, salt = G.parts(NS, { size: 0.04, color: TEX.lo.c }), sp0 = Array.from({ length: NS }, () => [VR(), VR(), VR() * 2 - 1]);
  /* ---- талбай, ойн зурвас ---- */
  const fg = grid(FW, FH, 0, 1), NZ = noise(77); for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) fg.a[j * FW + i] = 0.35 * NZ.fbm(i / 14, j / 14, { oct: 3 });
  const SOILC = [138, 104, 72], ERO = [178, 72, 40], OKC = [104, 138, 62];
  const color = (z, i) => { const q = qRel[i]; return F.q0 > 0 ? (q < 0.02 ? mix(SOILC, OKC, 0.75) : mix(SOILC, ERO, clamp(q, 0, 1))) : mix(SOILC, OKC, 0.5); };
  const TF = G.terrain(fg, { size: 9.4, hx: 1, at: [2.55, 0.12, 0.75], color, lift: 0.08, tag: "Тариалангийн талбай — өнгө: салхины элэгдлийн эрч (улаан — их, ногоон — хамгаалагдсан)" });
  TF.g.updateMatrixWorld(true);
  const iOf = (xi) => clamp((xi - XA) / XW * (FW - 1), 0, FW - 1), HW = 0.72;
  const NT = 230, trees = G.trees(NT, { kind: "broad" });
  function placeTrees() {
    const ph = +P.por / 100, rows = ph <= 0.3 ? 4 : ph <= 0.6 ? 3 : 2, per = 15, R = KIT.rng(hash(st.seed, 9)); let n = 0;
    for (const b of belts()) for (let r = 0; r < rows; r++) for (let q = 0; q < per; q++) { if (n >= NT) break; const xi = b - 0.12 * (rows - 1) + 0.24 * r;
      if (R() < ph * 0.75) { trees.hide(n++); continue; } const p = TF.c2w(iOf(xi), (q + 0.5 + (r % 2) * 0.5) / per * (FH - 1) * 0.98, 0);
      trees.set(n++, p.x, p.y, p.z, HW * (0.85 + 0.3 * R()), ph * 0.6 - 0.2); }
    for (; n < NT; n++) trees.hide(n);
  }
  // анемометр: тулгуур, 3 аяга
  const an = new T.Group(), cups = new T.Group(); X.g.add(an); an.add(cups); const mast = K.rod(0.018, "#cbd5e1", { m: 0.6 }); mast.scale.y = 0.75; an.add(mast); cups.position.y = 0.78;
  for (let q = 0; q < 3; q++) { const arm = new T.Mesh(K.boxGeo(), X.mat("#94a3b8", { m: 0.6 })); arm.scale.set(0.2, 0.012, 0.012); arm.position.x = 0.1; const g1 = new T.Group(); g1.rotation.y = q * 2.094; g1.add(arm);
    const c = new T.Mesh(K.ballGeo(), X.mat("#ef4444", { r: 0.4 })); c.scale.setScalar(0.04); c.position.set(0.2, 0, 0.02); g1.add(c); cups.add(g1); }
  X.tag(mast, "Аяган анемометр (2 м өндөрт) — «Салхи хэмжих»");
  const lA = X.label("", [0, 0, 0], { cls: "hot" }), lB = X.label("", [0, 0, 0]); X.label("Салхины хонгил", [TM, TY + TH + 0.35, TZ]);
  const NWp = LOW ? 160 : 360, wnd = G.parts(NWp, { size: 0.05, color: "#0ea5e9" }), wp0 = Array.from({ length: NWp }, () => [XA + XW * VR(), VR(), 0.1 + 2.1 * VR()]);
  const ND = LOW ? 110 : 260, dust = G.parts(ND, { size: 0.05, color: "#a16207" }), dp0 = Array.from({ length: ND }, () => [XA + XW * VR(), VR(), VR()]);
  function placeAnem() { const p = TF.c2w(iOf(+P.ax), (FH - 1) * 0.12, 0); an.position.copy(p); const u = +P.U * (1 - red(+P.ax));
    lA.pos = [p.x, p.y + 1.05, p.z]; lA.set(`u = ${nf(u, 1)} м/с (${nf(u / +P.U * 100, 0)} %)`); }
  function refresh() {
    field(); TF.recolor(color); placeTrees(); placeAnem(); tray.color.copy(X.col(TEX[P.tex].c)); jar.setColor(TEX[P.tex].c, 0.9);
    const b0 = TF.c2w(iOf(0), FH - 1, 0); lB.pos = [b0.x, b0.y + 1.0, b0.z]; lB.set(K.small ? `H = ${P.H} м, φ ${P.por} %` : `Ойн зурвас: H = ${P.H} м, сүвэрхэг ${P.por} % (1H = ${P.H} м)`);
    const pts = []; for (let x = -5; x <= 45; x += 1) pts.push([x, +((1 - red(x)) * 100).toFixed(2)]); X.plotSet(0, pts);
  }
  const grp = (por) => (por <= 30 ? 1 : por <= 60 ? 2 : 3);
  function plotMeas() { for (let gq = 1; gq <= 3; gq++) X.plotSet(gq, st.al.filter((e) => grp(e[0]) === gq).map((e) => [e[2], e[3]]).sort((a, b) => a[0] - b[0])); }
  function anem(xi) {
    const u0 = +P.U, R = red(xi), h1 = hash(st.seed, st.n++, 5), e = 1 + 0.025 * ((h1 % 2001) / 1000 - 1), u = u0 * (1 - R) * e, pc = u / u0 * 100;
    X.row(["Анемометр", `ойн зурвас H = ${P.H} м, сүвэрхэг ${P.por} %`, u0, "—", "—", "—", xi, nf(pc, 1)]);
    st.al.push([+P.por, +P.H, xi, +pc.toFixed(2), u0]); if (st.al.length > 80) st.al.shift(); return pc;
  }
  function tunEnd() {
    const { us, ut, q } = cur(), h1 = hash(st.seed, st.n++, 7), e = 1 + 0.04 * ((h1 % 2001) / 1000 - 1), Mg = q * 0.02 * 300 * 0.9 * e, qm = Mg / (0.02 * 300 * 0.9);
    st.tun = [0, 300, +Mg.toFixed(3)]; X.row(["Хонгил (5 мин)", `${TEX[P.tex].n}, чийг ${P.w} %, бүрхэвч ${P.cov} %`, +P.U, nf(us, 3), nf(ut, 3), nf(qm, 2), "—", "—"]);
    st.tl.push([P.tex, +P.U, +P.w, +P.cov, +qm.toFixed(4)]); if (st.tl.length > 60) st.tl.shift();
    X.note(q > 0 ? `Хавханд ${nf(Mg, 1)} г элс хураагдлаа → q = ${nf(qm, 2)} г/м·с` : "Хөрс хийсээгүй: u* < u*t (босго хурдаас бага)"); X.step(q > 0 ? 1 : 0);
  }
  function score() {
    const tl = st.tl, by = (fn) => { const m = new Map(); for (const e of tl) { const k = fn(e); if (!m.has(k)) m.set(k, []); m.get(k).push(e); } return [...m.values()]; };
    const gU = by((e) => [e[0], e[2], e[3]].join("|")).find((g) => new Set(g.map((e) => e[1])).size >= 3 && g.some((e) => e[4] === 0) && g.some((e) => e[4] > 0));
    const gW = by((e) => [e[0], e[1], e[3]].join("|")).find((g) => new Set(g.map((e) => e[2])).size >= 2), gC = by((e) => [e[0], e[1], e[2]].join("|")).find((g) => new Set(g.map((e) => e[3])).size >= 2);
    const gT = by((e) => [e[1], e[2], e[3]].join("|")).find((g) => new Set(g.map((e) => e[0])).size >= 2);
    const al = st.al, byP = new Map(); for (const e of al) { const k = e[0] + "|" + e[1]; if (!byP.has(k)) byP.set(k, []); byP.get(k).push(e); }
    const prof = [...byP.values()].find((g) => g.filter((e) => e[2] > 0).length >= 5 && g.filter((e) => e[2] > 10).length >= 2), gs = new Set(al.map((e) => grp(e[0])));
    const c6 = [...gs].filter((gq) => al.filter((e) => grp(e[0]) === gq).length >= 3).length >= 2;
    let t1 = ""; if (gU) { const lo = Math.max(...gU.filter((e) => e[4] === 0).map((e) => e[1])), hi = Math.min(...gU.filter((e) => e[4] > 0).map((e) => e[1]));
      t1 = ` — босго хурд ≈ ${lo}–${hi} м/с (загвар: ${nf(uthr(gU[0][0], gU[0][2]) * Math.log(ZR / Z0) / KAP, 1)} м/с)`; }
    let t5 = ""; if (prof) { const lee = prof.filter((e) => e[2] > 0).sort((a, b) => a[2] - b[2]), far = lee.filter((e) => e[3] <= 80).pop(); t5 = far ? ` — u ≤ 80 % бүс дор хаяж ${far[2]}H хүртэл (загвар ${nf(F.prot,
      1)}H)` : ""; }
    verdict(X, [[!!gU, `Хонгилд салхины хурдыг ≥ 3 утгаар өөрчилж хөрс хийсэх босгыг олсон${t1}`, 20], [!!gW, "Хөрсний чийгийн нөлөөг хэмжсэн (≥ 2 утга)", 15],
      [!!gC, "Ургамлан бүрхэвч, сүрлийн нөлөөг хэмжсэн (≥ 2 утга)", 15], [!!gT, "Хөрсний ширхэгийн нөлөөг хэмжсэн (≥ 2 хөрс)", 10],
      [!!prof, `Ойн зурвасын ард ≥ 5 цэгт (≥ 2 нь 10H-ээс цааш) салхи хэмжсэн${t5}`, 20], [c6, "Ойн зурвасын сүвэрхэг байдлыг харьцуулсан (≥ 2 бүлэг, тус бүр ≥ 3 цэг)", 20]],
      "Лавлах: ойн зурвас салхийг ард нь ≈ 10–20 H, урд нь ≈ 2–5 H зайд сулруулна; дунд зэргийн сүвэрхэг (40–50 %) зурвас хамгийн урт бүсийг хамгаална, нягт зурвас ард нь эргүүлэг үүсгэж хурдан сэргэнэ. " +
      "Хоорондын зай ≈ 15–20 H байхад талбай бүхэлдээ хамгаалагдана.");
    X.step(4);
  }
  return {
    title: "Салхины элэгдэл: хөрсний салхины хонгил ба ойн зурвас",
    goal: "<b>Хээрийн салхины хонгилоор</b> салхины хурд, хөрсний чийг, ургамлан бүрхэвч, ширхэгээс хөрс хийсэх хэмжээг (элс барих хавхны жин → урсгал q) хэмжиж <b>босго хурдыг</b> олно. " +
      "Дараа нь <b>хамгаалалтын ойн зурвасын</b> ард анемометрээр салхины хурдыг хэмжиж, сүвэрхэг байдал, хоорондын зайгаас хамгаалагдсан бүсийн уртыг (H-ээр) тодорхойлно.",
    kit: ["Хээрийн салхины хонгил (сэнс, 4.6 м ажлын хэсэг)", "Элс барих хавх, жин (0.1 г)", "Хөрсний тавиур: элс, элсэнцэр шавранцар, шавранцар, шавар", "Аяган анемометр (2 м өндөрт)",
      "Хамгаалалтын ойн зурвас (өндөр H, сүвэрхэг 10–80 %)", "Талбайн загвар: −5H … 45H"],
    theory: "<b>Динамик хурд:</b> u* = κ·U<sub>z</sub>/ln(z/z<sub>0</sub>) (κ = 0.4, z = 2 м, z<sub>0</sub> ≈ 0.5 мм). " +
      "<b>Босго</b> (Шао–Лу, 2000): u*<sub>t</sub> = √(0.0123·(ρ<sub>p</sub>gd/ρ<sub>a</sub> + γ/(ρ<sub>a</sub>d))), " +
      "γ = 3·10⁻⁴ кг/с²; хамгийн хийсэмтгий нь ≈ 0.1 мм-ийн ширхэг. <b>Чийг</b> (Фекан, 1999): w > w′ = 0.0014·шавар² + 0.17·шавар (%) үед u*<sub>t</sub> × √(1 + 1.21·(w − w′)<sup>0.68</sup>).<br>" +
      "<b>Урсгал</b> (Уайт, 1979): q = 2.61·(ρ<sub>a</sub>/g)·u*³·(1 + u*<sub>t</sub>/u*)·(1 − u*<sub>t</sub>²/u*²) × EF (0.84 мм-ээс жижиг хэсгийн хувь) × e<sup>−0.0438·SC</sup> (RWEQ, бүрхэвч SC %).<br>" +
      "<b>Ойн зурвас:</b> ард нь салхи хамгийн их сулрах цэг ≈ 3–7 H, сэргэх нь ≈ 15–25 H; хамгаалах бүс ≈ 10–20 H. Профилийн коэффициент — сургалтын утга.",
    safety: "Салхины хонгилын сэнсийг ажиллуулахын өмнө хамгаалалтын торыг шалгаж, тоос, элснээс нүдний шил, амны хаалт хэрэглэнэ. Хүчтэй салхи, шороон шуургатай үед хээрийн хэмжилт хийхгүй; " +
      "анемометрийн тулгуурыг аянга цахилгаантай үед өргөхгүй.",
    steps: ["Хөрс, чийг, бүрхэвчийг сонгож салхины хурдыг бага утгаас эхлүүлж «Хонгилд турших».", "Хурдыг нэмж хөрс хийсэж эхлэх босгыг олно; чийг, бүрхэвч, ширхэгийг өөрчилж давтана.",
      "Ойн зурвасын өндөр, сүвэрхэг байдлыг тохируулж анемометрийг x/H-ийн өөр цэгт аваачиж «Салхи хэмжих».", "Сүвэрхэг байдал, зурвасын тоо, хоорондын зайг өөрчилж хамгаалагдсан бүсийг харьцуулна.",
      "«Дүгнэлт» — оноо ба лавлах 10–20 H-тэй харьцуулалт."],
    params: [
      { k: "tex", n: "Хөрсний ширхэг", opts: TK.map((k) => [k, TEX[k].n]), v: "lo" },
      { k: "U", n: "Салхины хурд (2 м)", u: "м/с", min: 2, max: 20, step: 1, v: 8 },
      { k: "w", n: "Хөрсний чийг (жингийн)", u: "%", min: 0, max: 12, step: 1, v: 1 },
      { k: "cov", n: "Бүрхэвч (сүрэл, ургамал)", u: "%", min: 0, max: 80, step: 10, v: 0 },
      { k: "H", n: "Ойн зурвасын өндөр H", u: "м", min: 4, max: 16, step: 2, v: 10 },
      { k: "por", n: "Зурвасын сүвэрхэг байдал", u: "%", min: 10, max: 80, step: 10, v: 40 },
      { k: "nb", n: "Зурвасын тоо", opts: [[1, "1 зурвас"], [2, "2 зурвас"], [3, "3 зурвас"]], v: 1 },
      { k: "sp", n: "Зурвас хоорондын зай", u: "H", min: 10, max: 40, step: 5, v: 20 },
      { k: "ax", n: "Анемометрийн байрлал x/H", u: "H", min: -5, max: 40, step: 1, v: 8 },
    ],
    actions: [{ k: "tun", n: "Хонгилд турших", icon: "play", pri: true }, { k: "anem", n: "Салхи хэмжих", icon: "rec" }, { k: "prof", n: "Профиль (−4…30H)", icon: "board" },
      { k: "clr", n: "Хэмжилт арилгах", icon: "x" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай ойн зурваснаас, x/H", y: "Салхины хурд u/U₀, %", type: "both", yr: [0, 110],
      series: [{ n: "Загвар (одоогийн зурвас)", c: "#94a3b8" }, { n: "Хэмжилт: нягт (≤ 30 %)", c: "#b91c1c" }, { n: "Хэмжилт: дунд (40–60 %)", c: "#16a34a" }, { n: "Хэмжилт: сийрэг (≥ 70 %)", c: "#2563eb" }] },
    cols: ["Хэмжилт", "Нөхцөл", "U₂, м/с", "u*, м/с", "u*t, м/с", "q, г/м·с", "x/H", "u/U₀, %"],
    view: K.view({ w: 15.6, h: 6.6, target: [0, K.small ? 1.5 : 0.95, 0.1], dir: [0, 0.78, 1] }),
    reset() { st.seed = seed0(); st.tl = []; st.al = []; st.tun = [0, 0, 0]; st.n = 0; X.clearRows(); X.result(null); refresh(); plotMeas(); },
    onParam(k) { refresh(); if (k === "H" || k === "por" || k === "nb" || k === "sp") X.step(3); },
    onAction(k) {
      if (k === "tun") { if (st.tun[0]) { X.note("Хонгил ажиллаж байна — дуустал хүлээнэ үү", true); return; } st.tun = [1, 0, 0]; X.note(`Хонгил: U = ${P.U} м/с, 5 мин`); }
      else if (k === "anem") { const pc = anem(+P.ax); plotMeas(); X.note(`x = ${P.ax}H: u/U₀ = ${nf(pc, 0)} %`); X.step(2); }
      else if (k === "prof") { for (const x of [-4, -2, 2, 4, 6, 8, 10, 12, 15, 18, 22, 26, 30]) anem(x); plotMeas(); X.note("Профилийн 13 цэгт хэмжив"); X.step(2); }
      else if (k === "clr") { st.al = []; plotMeas(); X.note("Анемометрийн хэмжилтийг арилгав"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); const { us, ut, q } = cur(), run = !!st.tun[0];
      if (run) { st.tun[1] = Math.min(300, st.tun[1] + dt * 50); st.tun[2] = +(q * 0.02 * st.tun[1] * 0.9).toFixed(3); if (st.tun[1] >= 300) tunEnd(); }
      jar.setLevel(clamp(st.tun[2] / 300, 0, 0.9)); blades.rotation.x += dt * (run ? 6 + +P.U * 1.6 : 0.3);
      const hop = clamp((us - ut) / 0.3, 0, 1);
      for (let i = 0; i < NS; i++) { const p = sp0[i]; if (!run || q <= 0) { salt.hide(i); continue; } p[0] += dt * (0.15 + +P.U * 0.03) * (0.6 + 0.8 * p[1]); if (p[0] > 1) { p[0] -= 1; p[1] = VR(); }
        const ph = (p[0] * 9 + p[1] * 3) % 1; salt.set(i, TX0 + 0.35 + p[0] * (TL - 0.65), TY + 0.09 + Math.sin(ph * Math.PI) * (0.03 + 0.18 * hop * p[1]), TZ + p[2] * TW * 0.4); }
      salt.flush(); cups.rotation.y -= dt * (+P.U * (1 - red(+P.ax))) * 1.2;
      const U = +P.U, yb = TF.c2w(0, 0, 0).y, bl = belts();
      for (let i = 0; i < NWp; i++) { const p = wp0[i]; let lift = 0; for (const b of bl) { const d = p[0] - b; if (d > -5 && d < 12) lift = Math.max(lift, d < 0 ? (5 + d) / 5 : 1 - d / 12); }
        const hH = p[2] < 1.3 ? p[2] + (1.3 - p[2]) * lift * 0.8 : p[2], v = (1.2 + U * 0.22) * (1 - red(p[0]) * Math.exp(-p[2] / 1.2)); p[0] += dt * v;
        if (p[0] > XW + XA) { p[0] = XA; p[1] = VR(); p[2] = 0.1 + 2.1 * VR(); } const w = TF.c2w(iOf(p[0]), p[1] * (FH - 1), 0); wnd.set(i, w.x, yb + 0.05 + hH * HW, w.z); }
      wnd.flush();
      for (let i = 0; i < ND; i++) { const p = dp0[i], qq = qRel[Math.round(iOf(p[0]))]; if (F.q0 <= 0 || qq < 0.02) { dust.hide(i); p[0] = XA + XW * VR(); continue; }
        p[0] += dt * (0.8 + U * 0.08) * (1 - red(p[0])); p[2] = (p[2] + dt * 2.2) % 1; if (p[0] > XA + XW) { p[0] = XA + XW * VR(); p[1] = VR(); }
        const w = TF.c2w(iOf(p[0]), p[1] * (FH - 1), 0); dust.set(i, w.x, w.y + 0.03 + Math.sin(p[2] * Math.PI) * 0.12 * Math.sqrt(qq), w.z); }
      dust.flush();
    },
    read: () => { const { us, ut, q } = cur(), u = +P.U * (1 - red(+P.ax));
      return [["u* (хонгил)", nf(us, 3), "м/с"], ["Босго u*t", nf(ut, 3), "м/с"], ["Урсгал q", nf(q, 2), "г/м·с"], ["Хавхны жин", nf(st.tun[2], 1), "г"],
        ["Анемометр", `${nf(u, 1)} м/с (${nf(u / +P.U * 100, 0)} %)`], ["Хамгаалагдсан бүс (u ≤ 80 %)", nf(F.prot, 1), "H"],
        ["Талбайн дундаж элэгдэл (нээлттэй = 100 %)", F.q0 > 0 ? nf(F.mean, 0) : "хийсэхгүй", F.q0 > 0 ? "%" : ""]]; },
    busy: () => !!st.tun[0],
    snap: () => pack({ seed: st.seed, tl: st.tl, al: st.al, tun: st.tun, n: st.n }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.n = Math.round(num(s.n, 0, 1e6, 0));
      st.tl = arr(s.tl, 60).filter((e) => Array.isArray(e) && e.length >= 5).map((e) => [oneOf(e[0], TK, "lo"), num(e[1], 0, 30, 8), num(e[2], 0, 20, 0), num(e[3], 0, 100, 0), num(e[4], 0, 1e4, 0)]);
      st.al = arr(s.al, 80).filter((e) => Array.isArray(e) && e.length >= 5).map((e) => [num(e[0], 0, 100, 40), num(e[1], 0, 30, 10), num(e[2], -10, 60, 0), num(e[3], 0, 200, 100), num(e[4], 0, 30, 8)]);
      const tu = arr(s.tun, 3); st.tun = [tu[0] ? 1 : 0, num(tu[1], 0, 300, 0), num(tu[2], 0, 1e5, 0)]; refresh(); plotMeas();
    },
    dispose() {},
  };
};

/* ======================= water — RUSLE: усан элэгдлийн растер загвар ======================= */
M.water = (X, K, B, G) => {
  const P = X.p, SM = K.small;
  const SCN = { cur: "Одоогийн газар ашиглалт", graze: "Бэлчээрийн даац хэтэрсэн", plow: "Налуу газарт тариалан тэлсэн", rest: "Нөхөн сэргээлт (эгц налууг ойжуулах)" }, SK = Object.keys(SCN);
  const SCS = { cur: "одоогийн", graze: "даац хэтэрсэн", plow: "тариалан тэлсэн", rest: "нөхөн сэргээлт" };
  const PRN = { none: "Арга хэрэглээгүй", contour: "Хөндлөн (горизонталь) хагалгаа", strip: "Зурвасан тариалалт", terr: "Дэнж" }, PRK = Object.keys(PRN);
  const LAY = { A: "Хөрсний алдагдал A", K: "K — хөрсний элэгдэмтгий чанар", LS: "LS — налуугийн урт, эгц", C: "C — газар ашиглалт", P: "P — хамгаалах арга", S: "Налуу" }, LK = Object.keys(LAY);
  const KN = { hill: "Толгодот хээр", mount: "Уулархаг ойт хээр", valley: "Голын хөндий", basin: "Хотгор" }, KK = Object.keys(KN), zoneOf = (k) => (k === "mount" || k === "valley" ? "fs" : "st");
  const AB = [0, 1, 5, 10, 20, 50, 1e9], AN = ["< 1", "1–5", "5–10", "10–20", "20–50", "> 50"], AC = ["#1a9850", "#91cf60", "#fee08b", "#fc8d59", "#d73027", "#7f0000"], ARGB = AC.map(h2r), TOL = 5;
  const SB = [0, 2, 5, 10, 15, 25, 90], SCOL = ["#1a9850", "#91cf60", "#d9ef8b", "#fee08b", "#fc8d59", "#d73027"], SRG = SCOL.map(h2r);
  const cP = (sp) => (sp <= 2 ? 0.6 : sp <= 8 ? 0.5 : sp <= 12 ? 0.6 : sp <= 16 ? 0.7 : sp <= 20 ? 0.8 : sp <= 25 ? 0.9 : 1);
  const pOf = (pr, sp) => (pr === "contour" ? cP(sp) : pr === "strip" ? 0.5 * cP(sp) : pr === "terr" ? (sp <= 25 ? 0.15 : 0.3) : 1);
  const rOf = (p) => 0.0483 * Math.pow(p, 1.61), KS = SOIL.map(kFactor), KL = (v) => { const t = clamp((v - 0.005) / 0.055, 0, 1), q = Math.round(t * 255) * 3; return [VIR[q], VIR[q + 1], VIR[q + 2]]; };
  const VIR = lut("viridis"), HEAT = lut("heat");
  const st = { seed: seed0(), log: [], probes: 0, pc: [], lay: 1, sl: 0, plan: 0 };
  let g = null, H = null, soil = null, lu = null, KA = null, LSA = null, CA = null, PA = null, AA = null, T0 = null, mk = null, S = { mean: 0, tot: 0, pT: 0, cls: [], byLU: [] }, pv = { k: 0 };
  let ST = null, PL = null, TRS = null;
  const bd = G.board(1024, 640, { w: 6.3, at: [4.6, 0, 1.9], title: "RUSLE — хөрсний алдагдлын зураг" }), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  // борооны хэмжүүр
  const gauge = X.cyl(0.2, 0.2, 0.62, "#e2e8f0", { m: 0.5, r: 0.3 }); X.add(gauge, -7.6, 0, 2.7); X.add(X.cyl(0.25, 0.2, 0.14, "#94a3b8", { m: 0.6, open: true }), -7.6, 0.62, 2.7);
  X.tag(gauge, "Борооны хэмжүүр — жилийн хур тунадас P → борооны эрозийн хүчин зүйл R");
  TRS = G.trees(isLow() ? 90 : 160, { kind: "conifer", shadow: false }); for (let q = 0; q < TRS.count; q++) TRS.hide(q);
  const color = (z, i, j) => {
    const k = j * g.w + i, L0 = P.layer;
    if (L0 === "A") return ARGB[Math.max(0, classOf(AA[k], AB))];
    if (L0 === "K") return KL(KA[k]);
    if (L0 === "LS") { const q = Math.round(clamp(Math.log10(1 + LSA[k]) / Math.log10(31), 0, 1) * 255) * 3; return [HEAT[q], HEAT[q + 1], HEAT[q + 2]]; }
    if (L0 === "C") return LRGB[lu[k]];
    if (L0 === "P") return PA[k] < 1 ? (PA[k] < 0.3 ? [37, 99, 235] : [125, 211, 252]) : [226, 232, 240];
    return SRG[Math.max(0, classOf(H.S.a[k], SB))];
  };
  function build() {
    g = dem(st.seed, P.kind); H = hydro(g); soil = soilMap(g, H, zoneOf(P.kind), st.seed); const N = g.w * g.h;
    KA = new Float32Array(N); for (let k = 0; k < N; k++) KA[k] = KS[soil[k]]; LSA = new Float32Array(N); CA = new Float32Array(N); PA = new Float32Array(N); AA = new Float32Array(N);
    calcLS(); calcC(); calcA();
    if (!T0) { T0 = G.terrain(g, { size: 8.2, hx: 1.6, at: [-3.5, 0, 0.1], color, pick: onPick, tag: "Газрын гадарга — дарж цэгийн R·K·LS·C·P-г уншина" });
      T0.g.updateMatrixWorld(true); mk = T0.mark(0, 0, "#2563eb", 1.1); } else T0.set(g, { rebase: true });
    paint();
  }
  // LS — Десмет–Говерс (1996)-ийн нэгж талбайн хуримтлалаар L, МакКулын S (RUSLE)
  function calcLS() {
    const N = g.w * g.h, D = g.cell, D2 = D * D, lm = +P.lmax;
    for (let k = 0; k < N; k++) {
      const th = H.S.a[k] * D2R, sn = Math.sin(th), b = sn > 0 ? sn / 0.0896 / (3 * Math.pow(sn, 0.8) + 0.56) : 0, m = b / (1 + b), a = H.A.a[k];
      const xa = a < 0 ? 1 : Math.abs(Math.sin(a * D2R)) + Math.abs(Math.cos(a * D2R)), Ain = Math.min(Math.max(0, H.acc.a[k] - 1) * D2, lm * D);
      const Lf = (Math.pow(Ain + D2, m + 1) - Math.pow(Ain, m + 1)) / (Math.pow(D, m + 2) * Math.pow(xa, m) * Math.pow(22.13, m)), Sf = Math.tan(th) < 0.09 ? 10.8 * sn + 0.03 : 16.8 * sn - 0.5;
      LSA[k] = Lf * Sf;
    }
  }
  function calcC() { lu = landUse(g, H, soil, zoneOf(P.kind), st.seed, P.scen); for (let k = 0; k < lu.length; k++) { CA[k] = LU[lu[k]].C; PA[k] = lu[k] === 3 ? pOf(P.prac, Math.tan(H.S.a[k] * D2R) * 100) : 1; } }
  function calcA() {
    const R = rOf(+P.pann), N = AA.length, ha = g.cell * g.cell / 1e4, cls = new Array(6).fill(0), lus = LU.map(() => [0, 0]); let s = 0, nT = 0;
    for (let k = 0; k < N; k++) { const a = R * KA[k] * LSA[k] * CA[k] * PA[k]; AA[k] = a; s += a; if (a > TOL) nT++; cls[Math.max(0, classOf(a, AB))]++; lus[lu[k]][0] += a; lus[lu[k]][1]++; }
    S = { R, mean: s / N, tot: s * ha, pT: nT / N * 100, cls: cls.map((c) => c / N * 100), byLU: lus.map(([a, n]) => (n ? a / n : NaN)), luA: lus.map(([, n]) => n / N * 100) };
  }
  function paint() {
    probe(); T0.recolor(color); board(); X.bars(AN.map((t, q) => [t, +S.cls[q].toFixed(2), AC[q]])); ui();
  }
  // налуугийн анги бүрийн талбай, дундаж LS, A, A > T хувь — налуугийн нөлөө
  function slopeTab() {
    const n = SB.length - 1, r = Array.from({ length: n }, () => [0, 0, 0, 0]), N = AA.length;
    for (let k = 0; k < N; k++) { const c = classOf(H.S.a[k], SB); if (c < 0) continue; const q = r[c]; q[0]++; q[1] += LSA[k]; q[2] += AA[k]; if (AA[k] > TOL) q[3]++; }
    ST = r.map((q, c) => ({ nm: `${SB[c]}–${SB[c + 1] > 80 ? "…" : SB[c + 1]}°`, a: q[0] / N * 100, ls: q[0] ? q[1] / q[0] : NaN, A: q[0] ? q[2] / q[0] : NaN, t: q[0] ? q[3] / q[0] * 100 : NaN }));
    st.sl++; ui(); X.step(2); const hi = ST.filter((r0) => r0.a > 0).pop();
    X.note(`Налуугийн нөлөө: ${ST[0].nm} — A ${nf(ST[0].A, 2)}, ${hi ? hi.nm : "—"} — A ${nf(hi?.A, 2)} т/(га·жил)`);
  }
  // сонгомол хамгаалалт (A > T нүдэнд): тариалан → дэнж (налуу > 8 %) эсвэл хөндлөн хагалгаа; доройтсон бэлчээр → амраах (бэлчээрийн C);
  // бусад эгц (> 15°) налуу → ойжуулах (ойн C). Төлөвлөгөөний коэффициент — сургалтын утга
  function plan() {
    const N = AA.length, R = S.R, ha = g.cell * g.cell / 1e4, km = g.cell * g.cell / 1e6, m = [0, 0, 0], fo = []; let s = 0, nT = 0;
    for (let k = 0; k < N; k++) {
      let C = CA[k], Pp = PA[k];
      if (AA[k] > TOL) { const sp = Math.tan(H.S.a[k] * D2R) * 100;
        if (lu[k] === 3) { Pp = Math.min(Pp, pOf(sp > 8 ? "terr" : "contour", sp)); m[0]++; } else if (lu[k] === 2) { C = LU[1].C; m[1]++; }
        else if (H.S.a[k] > 15 && lu[k] !== 0 && lu[k] !== 5) { C = LU[0].C; m[2]++; fo.push(k); } }
      const a = R * KA[k] * LSA[k] * C * Pp; s += a; if (a > TOL) nT++;
    }
    PL = { m: m.map((n) => n * km), mean: s / N, tot: s * ha, pT: nT / N * 100 }; st.plan++;
    const nt = TRS.count || 160, stp = Math.max(1, fo.length / nt);
    for (let q = 0; q < nt; q++) { const k = fo[Math.floor(q * stp)]; if (k === undefined || q >= fo.length) { TRS.hide(q); continue; } const w = T0.c2w(k % g.w, Math.floor(k / g.w), 0);
      TRS.set(q, w.x, w.y, w.z, 0.11 + 0.04 * ((k * 7) % 5) / 4, ((k * 13) % 9) / 9 - 0.5); }
    const red = S.mean > 0 ? (1 - PL.mean / S.mean) * 100 : 0;
    X.row([KN[P.kind], "Төлөвлөгөө: A > T нүдэнд", `дэнж/хөндлөн ${nf(PL.m[0], 2)}, амраах ${nf(PL.m[1], 2)}, ой ${nf(PL.m[2], 2)} км²`, `${P.pann} (${nf(S.R, 0)})`, +P.lmax,
      nf(PL.mean, 2), nf(PL.tot / 1000, 2), nf(PL.pT, 1)]);
    X.note(`Сонгомол хамгаалалт: дундаж A ${nf(S.mean, 2)} → ${nf(PL.mean, 2)} т/(га·жил) (−${nf(red, 0)} %), A > T ${nf(S.pT, 1)} → ${nf(PL.pT, 1)} %`); ui(); board(); X.step(3);
  }
  function unplan() { if (!PL) return; PL = null; for (let q = 0; q < TRS.count; q++) TRS.hide(q); }
  function ui() {
    let h = "";
    if (ST) h += `<b>Налуугийн нөлөө (${esc(SCS[P.scen])}, P = ${P.pann} мм)</b><div style="overflow-x:auto"><table class="lab-tbl"><tr><th>Налуу</th><th>Талбай, %</th><th>LS</th>` +
      `<th>A, т/(га·жил)</th><th>A &gt; T, %</th></tr>` + ST.map((r) => `<tr><td>${r.nm}</td><td>${nf(r.a, 1)}</td><td>${nf(r.ls, 2)}</td><td>${nf(r.A, 2)}</td><td>${nf(r.t, 0)}</td></tr>`).join("") +
      "</table></div>";
    if (PL) h += `<b>Сонгомол хамгаалалтын төлөвлөгөө</b><br>Тариалан: дэнж / хөндлөн хагалгаа ${nf(PL.m[0], 2)} км²; доройтсон бэлчээрийг амраах ${nf(PL.m[1], 2)} км²; ` +
      `эгц налууг ойжуулах ${nf(PL.m[2], 2)} км² (3D-д мод). Дундаж A ${nf(S.mean, 2)} → <b>${nf(PL.mean, 2)}</b> т/(га·жил), A &gt; T ${nf(S.pT, 1)} → <b>${nf(PL.pT, 1)}</b> %.`;
    X.ui(h);
  }
  function legendItems() {
    const L0 = P.layer;
    if (L0 === "A") return AN.map((t, q) => [t + " т/га·жил", AC[q], nf(S.cls[q], 1) + " %"]);
    if (L0 === "C") return LU.map((u, q) => [`${u.n} (C = ${nf(u.C, 3)})`, u.c, nf(S.luA[q], 1) + " %"]);
    if (L0 === "P") return [["P = 1 (тариалан биш / арга байхгүй)", "#e2e8f0", ""], ["0.3 ≤ P < 1", "#7dd3fc", ""], ["P < 0.3 (дэнж, зурвас)", "#2563eb", ""]];
    if (L0 === "S") return SB.slice(0, -1).map((b, q) => [`${b}–${SB[q + 1] > 80 ? "…" : SB[q + 1]}°`, SCOL[q], ""]);
    return null;
  }
  function board() {
    const c = bd.ctx, W = bd.cw, Hc = bd.ch, ms = 560, mh = ms * g.h / g.w; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, Hc);
    KIT.tx(c, `${LAY[P.layer]} · ${KN[P.kind]}`, 20, 28, { s: 26, w: 800, c: "#0f172a", max: W - 40 });
    drawGrid(c, g, (v, i, j) => color(v, i, j), 20, 56, ms, mh, { smooth: false }); c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(20, 56, ms, mh);
    const px = 20 + (pv.i / (g.w - 1)) * ms, py = 56 + (pv.j / (g.h - 1)) * mh; c.beginPath(); c.arc(px, py, 9, 0, 7); c.lineWidth = 3; c.strokeStyle = "#1d4ed8"; c.stroke();
    KIT.tx(c, `${nf((g.w - 1) * g.cell / 1000, 2)} км`, 20 + ms, 56 + mh + 20, { s: 17, a: "right", c: "#475569" }); KIT.tx(c, "Х ↑", 32, 76, { s: 18, c: "#0f172a", halo: "#ffffff" });
    const x0 = 600, it = legendItems(); let y = 70;
    if (it) for (const [t, col, v] of it) { c.fillStyle = col; c.fillRect(x0, y - 11, 26, 22); c.strokeStyle = "#475569"; c.lineWidth = 1; c.strokeRect(x0 + 0.5, y - 10.5, 25, 21);
      KIT.tx(c, t, x0 + 36, y, { s: 18, w: 600, c: "#1e293b", max: 300 }); if (v) KIT.tx(c, v, W - 16, y, { s: 18, w: 700, a: "right", c: "#1e293b" }); y += 30; }
    else { legendBar(c, P.layer === "K" ? (v) => KL(v) : (v) => { const q = Math.round(clamp(Math.log10(1 + v) / Math.log10(31), 0, 1) * 255) * 3; return [HEAT[q], HEAT[q + 1], HEAT[q + 2]]; },
      P.layer === "K" ? 0.005 : 0, P.layer === "K" ? 0.06 : 30, x0, y, 400, 26, P.layer === "K" ? "т·га·ц/(га·МДж·мм)" : "LS (лог хуваарь)", { s: 16 }); y += 80; }
    y += 6; c.fillStyle = "#cbd5e1"; c.fillRect(x0, y, W - x0 - 16, 2); y += 26;
    const kv = [["R", `${nf(S.R, 0)} (P = ${P.pann} мм)`], ["Дундаж A", `${nf(S.mean, 2)} т/(га·жил)`], ["Нийт алдагдал", `${nf(S.tot / 1000, 1)} мян. т/жил`]];
    kv.push([`A > T (${TOL} т/га)`, `${nf(S.pT, 1)} % талбай`]); if (PL) kv.push(["Төлөвлөгөөний дараа A", `${nf(PL.mean, 2)} т/(га·жил)`]);
    for (const [a, b] of kv) {
      KIT.tx(c, a, x0, y, { s: 19, w: 600, c: "#475569" }); KIT.tx(c, b, W - 16, y, { s: 19, w: 800, a: "right", c: "#0f172a", max: 250 }); y += 30; }
    y += 8; KIT.tx(c, "Газар ашиглалтаар дундаж A, т/(га·жил)", x0, y, { s: 17, w: 700, c: "#334155" }); y += 14;
    const lst = LU.map((u, q) => [u.n, Number.isFinite(S.byLU[q]) ? S.byLU[q] : 0, u.c, nf(S.byLU[q], 1)]).filter((r, q) => S.luA[q] > 0);
    KIT.bars(c, x0, y, W - x0 - 16, Math.min(Hc - y - 10, lst.length * 30), lst, { s: 16 }); bd.dirty();
  }
  function onPick(i, j) { X.setParam("px", Math.round(i / (g.w - 1) * 100)); X.setParam("py", Math.round(j / (g.h - 1) * 100)); addProbe(); }
  function addProbe() { st.probes++; probe(); const c = classOf(H.S.a[pv.k], SB); if (c >= 0 && !st.pc.includes(c)) st.pc.push(c); board(); X.step(2); }
  function probe() {
    const i = Math.round(clamp(+P.px, 0, 100) / 100 * (g.w - 1)), j = Math.round(clamp(+P.py, 0, 100) / 100 * (g.h - 1)), k = j * g.w + i;
    pv = { i, j, k, A: AA[k], K: KA[k], LS: LSA[k], C: CA[k], P: PA[k], s: H.S.a[k], soil: SOIL[soil[k]].n, lu: LU[lu[k]].n }; T0.place(mk, i, j);
    const p = T0.c2w(i, j, 0.72); lbl.pos = [p.x, p.y, p.z]; lbl.set(SM ? `A = ${nf(pv.A, 1)}` : `A = ${nf(pv.A, 1)} т/га · ${pv.lu}`);
  }
  function score() {
    const Lg = st.log, by = (vi) => { const m = new Map(); for (const e of Lg) { const k = [0, 1, 2, 3, 4].filter((q) => q !== vi).map((q) => e[q]).join("|"); if (!m.has(k)) m.set(k, new Map()); m.get(k).set(e[vi], e); }
      let b = new Map(); for (const v of m.values()) if (v.size > b.size) b = v; return b; };
    const gS = by(1), gP = by(2), gR = by(3), gL = by(4), kinds = new Set(Lg.map((e) => e[0]));
    const c1 = gS.size >= 3, c2 = gP.size >= 2, c3 = gR.size >= 2, c4 = st.pc.length >= 3, c5 = gL.size >= 2, c6 = kinds.size >= 2, c7 = (st.lay & 0b1110) === 0b1110;
    const cu = gS.get("cur"), dp = (e) => (cu && e !== cu && cu[5] > 0 ? ` (${e[5] >= cu[5] ? "+" : "−"}${nf(Math.abs(e[5] / cu[5] - 1) * 100, 0)} %)` : "");
    const t1 = c1 ? " — " + [...gS.values()].map((e) => `${SCS[e[1]]} ${nf(e[5], 2)}${dp(e)}`).join(", ") + " т/(га·жил)" : "";
    const t2 = c2 ? " — " + [...gP.values()].map((e) => `${PRN[e[2]].split(" (")[0].toLowerCase()} ${nf(e[5], 2)}`).join(", ") : "";
    const c8 = st.sl > 0 && st.plan > 0, p8 = (st.sl > 0 ? 7 : 0) + (st.plan > 0 ? 8 : 0);
    verdict(X, [[c1, `Газар ашиглалтын ${gS.size} хувилбарыг ижил нөхцөлд харьцуулсан (≥ 3)${t1}`, 20], [c2, `Хамгаалах аргыг (P) харьцуулсан (≥ 2)${t2}`, 15],
      [c3, "Хур тунадасны (R) нөлөөг харьцуулсан (≥ 2)", 10], [c4, `${st.pc.length} налуугийн ангид цэгийн хүчин зүйлийг уншсан (≥ 3)`, 10],
      [c5, "Налуугийн уртын хязгаарын (λ) мэдрэмжийг шалгасан (≥ 2)", 10], [c6, `${kinds.size} төрлийн рельефт тооцсон (≥ 2)`, 10], [c7, "K, LS, C давхаргыг тус бүр харж шинжилсэн", 10],
      [c8, "Налуугийн ангиар алдагдлыг задалж, A > T нүдэнд сонгомол хамгаалалтын төлөвлөгөө гаргасан", 15, p8]],
      "Лавлах: зөвшөөрөгдөх алдагдал T ≈ 2–11 т/(га·жил) (нимгэн хөрсөнд ≈ 1–2); C: ой 0.001–0.005, сайн бэлчээр 0.01–0.05, доройтсон 0.1–0.2, тариалан 0.2–0.5. " +
      `Одоогийн газар: дундаж A ${nf(S.mean, 2)}, A > T талбай ${nf(S.pT, 1)} %.`);
    X.step(4);
  }
  return {
    title: "Усан элэгдэл: RUSLE-ийн растер загвар (R·K·LS·C·P)",
    goal: "Газрын гадаргын тоон загвар (DEM), хөрсний ба газар ашиглалтын зураг дээр <b>RUSLE</b>-ийн тэгшитгэл A = R·K·LS·C·P-г нүд бүрт тооцож <b>жилийн хөрсний алдагдлын зураг</b> зохионо. " +
      "<b>LS</b>-ийг налуу ба урсгалын хуримтлалаас гаргаж, налуу, ургамлан бүрхэвч (C), хамгаалах арга (P), хур тунадасны (R) нөлөөг газар ашиглалтын хувилбаруудаар харьцуулна.",
    kit: ["DEM 129 × 129 нүд (30 м), 3.84 × 3.84 км", "Хөрсний зураг (K — номограммаар)", "Газар ашиглалтын зураг, хувилбар (C)", "Урсгалын хуримтлал (D8) → LS", "Борооны хэмжүүр (P → R)", "Газрын зургийн самбар"],
    theory: "<b>RUSLE:</b> A = R·K·LS·C·P (т/(га·жил)). <b>R</b> ≈ 0.0483·P<sup>1.61</sup> МДж·мм/(га·ц·жил) (Ренард–Фреймунд, P &lt; 850 мм). " +
      "<b>K</b> (Уишмейер): 100K = 2.1·10⁻⁴·M<sup>1.14</sup>·(12 − ОМ) + 3.25(b − 2) + 2.5(c − 3), M = (тоосонцор + маш нарийн элс)·(100 − шавар), SI = × 0.1317.<br>" +
      "<b>L</b> (Десмет–Говерс): L = [(A<sub>in</sub> + D²)<sup>m+1</sup> − A<sub>in</sub><sup>m+1</sup>] / [D<sup>m+2</sup>·x<sup>m</sup>·22.13<sup>m</sup>], " +
      "A<sub>in</sub> — нүдэнд орох урсгалын талбай (D8 хуримтлал), " +
      "x = |sin α| + |cos α|, m = β/(1 + β), β = (sin θ/0.0896)/(3 sin<sup>0.8</sup>θ + 0.56). <b>S</b> (МакКул): tan θ &lt; 0.09 үед 10.8 sin θ + 0.03, бусад үед 16.8 sin θ − 0.5.<br>" +
      "<b>C</b> — ургамлан бүрхэвч, газар ашиглалт; <b>P</b> — хөндлөн хагалгаа 0.5–1, зурвасан тариалалт ≈ 0.25–0.5, дэнж ≈ 0.15 (тариалангийн талбайд). Газрын зураг, коэффициент — сургалтын утга.",
    safety: "Компьютерийн ажил. RUSLE нь жилийн дундаж <i>гадаргын ба жижиг гуу</i>-ны элэгдлийг үнэлнэ — том жалга, хуримтлал, нэг удаагийн аадар борооны алдагдлыг тооцохгүй. " +
      "Хөрс хамгаалах шийдвэрийг загвараар бус, хээрийн хэмжилт ба газар эзэмшигчидтэй зөвшилцөж гаргана.",
    steps: ["Рельеф, хур тунадасыг сонгож «A» давхаргын зургийг харна.", "K, LS, C, P давхаргыг сольж хүчин зүйл бүрийн тархалтыг шинжилнэ.",
      "Гадарга дээр дарж (эсвэл X, Y гулсуураар) өөр налуутай цэгүүдийн R·K·LS·C·P-г уншиж, «Налуугийн нөлөө»-өөр ангиар задална.",
      "Газар ашиглалтын хувилбар, хамгаалах арга, λ, хур тунадасыг өөрчилж «Хувилбар бүртгэх»; «Хамгаалалт төлөвлөх» — A > T нүдэнд сонгомол арга хэмжээ.",
      "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт."],
    params: [
      { k: "kind", n: "Рельеф", opts: KK.map((k) => [k, KN[k]]), v: "hill" },
      { k: "pann", n: "Жилийн хур тунадас P", u: "мм", min: 150, max: 650, step: 50, v: 300 },
      { k: "scen", n: "Газар ашиглалтын хувилбар", opts: SK.map((k) => [k, SCN[k]]), v: "cur" },
      { k: "prac", n: "Хамгаалах арга (тариалан)", opts: PRK.map((k) => [k, PRN[k]]), v: "none" },
      { k: "lmax", n: "Налуугийн уртын хязгаар λ", u: "м", min: 100, max: 400, step: 50, v: 200 },
      { k: "layer", n: "Зураглал", opts: LK.map((k) => [k, LAY[k]]), v: "A" },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 46 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 40 },
    ],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх", icon: "rec", pri: true }, { k: "slope", n: "Налуугийн нөлөө", icon: "board" }, { k: "plan", n: "Хамгаалалт төлөвлөх", icon: "zap" },
      { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хөрсний алдагдлын анги, т/(га·жил)", y: "Талбай, %", type: "line", series: [] },
    cols: ["Рельеф", "Хувилбар", "Хамгаалалт", "P, мм (R)", "λ, м", "Дундаж A", "Нийт, мян. т/жил", "A > T, %"],
    view: K.view({ w: 18, h: 8, target: [0.1, K.small ? 2.1 : 0.9, 1.0], dir: [0, 1.15, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.probes = 0; st.pc = []; st.lay = 1; st.sl = 0; st.plan = 0; unplan(); ST = null; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k !== "layer" && k !== "px" && k !== "py") { unplan(); ST = null; }
      if (k === "kind") { build(); X.step(0); }
      else if (k === "pann") { calcA(); paint(); X.step(3); }
      else if (k === "scen" || k === "prac") { calcC(); calcA(); paint(); X.step(3); }
      else if (k === "lmax") { calcLS(); calcA(); paint(); X.step(3); }
      else if (k === "layer") { st.lay |= 1 << LK.indexOf(P.layer); paint(); X.step(1); }
      else if (k === "px" || k === "py") addProbe();
    },
    onAction(k) {
      if (k === "rec") { X.row([KN[P.kind], SCS[P.scen], PRN[P.prac].split(" (")[0], `${P.pann} (${nf(S.R, 0)})`, +P.lmax, nf(S.mean, 2), nf(S.tot / 1000, 2), nf(S.pT, 1)]);
        st.log.push([P.kind, P.scen, P.prac, +P.pann, +P.lmax, +S.mean.toFixed(4), +S.pT.toFixed(2)]); if (st.log.length > 60) st.log.shift(); X.note(`Бүртгэв: ${SCS[P.scen]} — дундаж A ${nf(S.mean, 2)} т/(га·жил)`);
          X.step(3); }
      else if (k === "slope") slopeTab();
      else if (k === "plan") plan();
      else if (k === "new") { st.seed = seed0(); unplan(); ST = null; build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["R", nf(S.R, 0), "МДж·мм/(га·ц·жил)"], ["Дундаж A", nf(S.mean, 2), "т/(га·жил)"], ["Нийт алдагдал", nf(S.tot / 1000, 2), "мян. т/жил"], [`A > T (${TOL} т/га) талбай`, nf(S.pT, 1), "%"],
      ["Цэг: хөрс · газар", `${pv.soil || "—"} · ${pv.lu || "—"}`], ["Цэг: K · LS", `${nf(pv.K, 4)} · ${nf(pv.LS, 2)}`], ["Цэг: C · P", `${nf(pv.C, 3)} · ${nf(pv.P, 2)}`],
      ["Цэгийн A", nf(pv.A, 2), "т/(га·жил)"], ["Цэгийн налуу", nf(pv.s, 1), "°"], ["Төлөвлөгөөний дараа A", PL ? nf(PL.mean, 2) : "—", PL ? "т/(га·жил)" : ""]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, probes: st.probes, pc: st.pc, lay: st.lay, sl: st.sl, plan: st.plan }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 60).filter((e) => Array.isArray(e) && e.length >= 7).map((e) => [oneOf(e[0], KK, "hill"), oneOf(e[1], SK, "cur"), oneOf(e[2], PRK, "none"), num(e[3], 0, 2000, 300),
        num(e[4], 0, 1000, 200), num(e[5], 0, 1e5, 0), num(e[6], 0, 100, 0)]);
      st.sl = Math.round(num(s.sl, 0, 1e6, 0)); st.plan = Math.round(num(s.plan, 0, 1e6, 0)); unplan(); ST = null;
      st.probes = Math.round(num(s.probes, 0, 1e6, 0)); st.pc = arr(s.pc, 6).map((v) => Math.round(num(v, 0, 5, 0))).filter((v, i, a) => a.indexOf(v) === i); st.lay = Math.round(num(s.lay, 0, 63, 1));
      if (sd !== st.seed) { st.seed = sd; build(); } else { calcC(); calcLS(); calcA(); paint(); }
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= class — хөрсний профиль → WRB-ийн түлхүүр → хөрсний зураг ======================= */
M.class = (X, K, B, G) => {
  const P = X.p, SM = K.small, NP = 8;
  const KN = { hill: "Толгод", mount: "Уулархаг", valley: "Голын хөндий", basin: "Хотгор" }, KK = Object.keys(KN);
  const TST = { col: "Мунселлийн өнгө (чийглэг)", tex: "Ширхэг, хайрга (гараар)", hcl: "10 % HCl — карбонатын урвал", chem: "pH, EC, шингэсэн Na (ESP)", lab: "Органик C, суурийн ханалт (лаб.)",
    redox: "Глейн шинж (α,α′-дипиридил, Fe²⁺)", probe: "Гүний шорон (цэвдэг, чулуулаг)" }, TK = Object.keys(TST), TB = Object.fromEntries(TK.map((k, i) => [k, 1 << i]));
  const VEG = { HS: "хөвд, хүлэрт намаг", CR: "шинэс, бут сөөг, хөвд", LP: "хад асга, сийрэг өвс", SN: "бударгана, хужирт өвс", SC: "хужир мараа, шорвог өвс", GL: "улалж, намгийн өвс",
    CH: "ойт хээрийн олон зүйлт өвс", KS: "хялгана, хиаг", PH: "нугын өвс, хадлан", CL: "бор хялгана, сийрэг бут", CM: "хус, шинэсэн ой", RG: "сийрэг өвс, элс" };
  // түлхүүр (WRB-ийн дарааллыг хадгалсан, хялбаршуулсан): q — асуулт, need — шаардлагатай шинжилгээ, f(профиль) — шалгуур
  const molT = (p) => { const a = p[0]; return a.val <= 3 && a.chr <= 3 && a.oc >= 0.6 && a.bs >= 50 && a.b - a.t >= 20 ? a.b : 0; };
  const caTop = (p, mn = 2) => { const h = p.find((x) => x.ca >= mn); return h ? h.t : Infinity; };
  const KEY = [
    { k: "HS", q: "Органик материал (органик C ≥ 20 %) 100 см дотор нийт ≥ 40 см зузаантай юу?", need: ["lab"], f: (p) => p.filter((h) => h.oc >= 20 && h.t < 100).reduce((s, h) => s + Math.min(100, h.b) - h.t,
      0) >= 40 },
    { k: "CR", q: "Цэвдэг (криик) үе давхарга 100 см-ээс дээш эхэлдэг үү?", need: ["probe"], f: (p) => p.some((h) => h.frz && h.t <= 100) },
    { k: "LP", q: "Тасралтгүй чулуулаг 25 см-ээс дээш эхэлдэг үү?", need: ["probe"], f: (p) => p.some((h) => h.rock && h.t <= 25) },
    { k: "SN", q: "Натрийн (natric) үе давхарга — шингэсэн Na ≥ 15 % (ESP), багана бүтэцтэй — 100 см дотор бий юу?", need: ["chem"], f: (p) => p.some((h) => h.esp >= 15 && h.t <= 100) },
    { k: "SC", q: "Давсны (salic) үе давхарга — EC ≥ 15 дС/м, ≥ 15 см — 50 см-ээс дээш эхэлдэг үү?", need: ["chem"], f: (p) => p.some((h) => h.ec >= 15 && h.t <= 50 && h.b - h.t >= 15) },
    { k: "GL", q: "Глейн шинж (бууруулах орчин, хөх саарал өнгө, Fe²⁺) 40 см-ээс дээш эхэлдэг үү?", need: ["redox"], f: (p) => p.some((h) => h.gl >= 2 && h.t <= 40) },
    { k: "CH", q: "Черник үе давхарга (чийглэг value ≤ 2, chroma ≤ 2, ≥ 25 см) бөгөөд түүний доод хилээс 50 см дотор хоёрдогч карбонат эхэлдэг үү?", need: ["col", "hcl"],
      f: (p) => { const a = p[0], m = molT(p); return m > 0 && a.val <= 2 && a.chr <= 2 && a.b - a.t >= 25 && caTop(p) <= m + 50; } },
    { k: "KS", q: "Моллик үе давхарга (value ≤ 3, chroma ≤ 3, ≥ 20 см, органик C ≥ 0.6 %) бөгөөд 70 см дотор хоёрдогч карбонат эхэлдэг үү?", need: ["col", "hcl"], f: (p) => molT(p) > 0 && caTop(p) <= 70 },
    { k: "PH", q: "Моллик үе давхарга бөгөөд 100 см хүртэл суурийн ханалт ≥ 50 % уу?", need: ["col", "lab"], f: (p) => molT(p) > 0 && p.every((h) => h.t >= 100 || h.bs >= 50 || h.rock) },
    { k: "CL", q: "Кальцийн (calcic) үе давхарга — CaCO₃ ≥ 15 %, ≥ 15 см — 100 см дотор эхэлдэг үү?", need: ["hcl"], f: (p) => p.some((h) => h.ca >= 15 && h.t <= 100 && h.b - h.t >= 15) },
    { k: "CM", q: "Камбик үе давхарга (бүтэц, өнгө өөрчлөгдсөн B, элсэнцрээс нарийн ширхэгтэй, ≥ 15 см) 50 см-ээс дээш эхэлдэг үү?", need: ["col", "tex"], f: (p) => p.some((h) => h.cam && h.t <= 50 && h.b - h.t >= 15) },
    { k: "RG", q: "Дээрх нөхцөлүүдийн аль нь ч биелээгүй — бусад хөрс (Регосоль)?", need: [], f: () => true },
  ];
  const HZ = (n, t, b, o) => Object.assign({ n, t, b, hue: "10YR", val: 4, chr: 3, tex: "шавранцар", gr: 0, ca: 0, ph: 7, ec: 0.3, esp: 2, oc: 0.5, bs: 85, gl: 0, frz: 0, rock: 0, cam: 0 }, o);
  function profile(cls, R) {
    const r = (a, b) => +(a + (b - a) * R()).toFixed(1), ri = (a, b) => Math.round(a + (b - a) * R()), p = [];
    if (cls === "HS") { const d = ri(48, 80); p.push(HZ("H", 0, d, { hue: "7.5YR", val: 2.5, chr: 1, tex: "хүлэр (органик)", oc: r(26, 40), bs: ri(30, 55), ph: r(5.2, 6.2), gl: 1 }), HZ("Cr", d, 120, { hue: "5GY",
      val: 5, chr: 1, tex: "тоосорхог шавранцар", oc: r(1, 2.5), gl: 2, ph: 6.4, bs: 60 })); }
    else if (cls === "CR") { const f = ri(50, 90); p.push(HZ("Ah", 0, ri(10, 16), { val: 3, chr: 2, oc: r(3, 6), bs: ri(55, 75), ph: r(5.8, 6.6), tex: "тоосорхог шавранцар" })); p.push(HZ("Bw", p[0].b, f, { val: 4,
      chr: 3, oc: r(0.8, 1.5), bs: ri(55, 75), ph: 6.4, gl: 1, cam: 1, tex: "тоосорхог шавранцар" }), HZ("Cf", f, 120, { hue: "2.5Y", val: 4, chr: 2, frz: 1, gl: 1, oc: 1, ph: 6.6 })); }
    else if (cls === "LP") { const d = ri(9, 22); p.push(HZ("A", 0, d, { val: 3, chr: 3, oc: r(1.5, 3), gr: ri(35, 60), tex: "хайргатай элсэнцэр шавранцар", ph: r(6.2, 7.4) }), HZ("R", d, 120, { hue: "N", val: 5,
      chr: 0, rock: 1, tex: "чулуулаг (боржин)", oc: 0, bs: 0, ph: 0, ec: 0, esp: 0 })); }
    else if (cls === "SN") { const t = ri(8, 16), b = ri(40, 55); p.push(HZ("A", 0, t, { val: 4, chr: 2, oc: r(0.8, 1.6), ph: r(7.8, 8.4), esp: ri(5, 10), ec: r(1, 3), tex: "элсэнцэр шавранцар" }),
      HZ("Btn", t, b, { val: 4, chr: 3, ph: r(9.0, 9.8), esp: ri(22, 38), ec: r(3, 8), tex: "шавар (багана бүтэц)", oc: 0.6 }), HZ("Ck", b, 120, { hue: "2.5Y", val: 6, chr: 3, ca: r(5, 9), ph: 8.9, esp: ri(15, 22),
        ec: r(5, 10) })); }
    else if (cls === "SC") { const b = ri(22, 35); p.push(HZ("Az", 0, b, { hue: "2.5Y", val: 6, chr: 2, ec: r(22, 45), ph: r(8.4, 9.0), esp: ri(8, 14), oc: r(0.4, 1), tex: "тоосорхог шавранцар", ca: r(2, 6) }),
      HZ("Bz", b, ri(60, 75), { hue: "2.5Y", val: 5, chr: 2, ec: r(12, 20), ph: 8.5, esp: ri(6, 12), ca: r(3, 7) })); p.push(HZ("Cg", p[1].b, 120, { hue: "5Y", val: 5, chr: 1, gl: ri(1, 2), ec: r(6, 10), ph: 8.3,
        ca: 4 })); }
    else if (cls === "GL") { const t = ri(12, 22); p.push(HZ("Ah", 0, t, { val: 2.5, chr: 1, oc: r(3.5, 7), bs: ri(70, 95), ph: r(6.6, 7.4), gl: 1, tex: "шаварлаг шавранцар" }),
      HZ("Bg", t, ri(45, 60), { hue: "5GY", val: 5, chr: 1, gl: 2, oc: 1.2, tex: "шаварлаг шавранцар", ph: 7.2 })); p.push(HZ("Cr", p[1].b, 120, { hue: "5BG", val: 5, chr: 1, gl: 2, oc: 0.6, ph: 7.4 })); }
    else if (cls === "CH") { const m = ri(32, 55), c = m + ri(5, 30); p.push(HZ("Ah", 0, m, { val: 2, chr: R() < 0.5 ? 1 : 2, oc: r(3.2, 6), bs: ri(90, 100), ph: r(6.8, 7.4), tex: "тоосорхог шавранцар" }),
      HZ("AB", m, c, { val: 3, chr: 2, oc: r(1, 1.8), bs: 100, ph: 7.6, tex: "тоосорхог шавранцар" }), HZ("Bk", c, c + ri(25, 40), { val: 5, chr: 3, ca: r(6, 12), ph: 8.2, tex: "тоосорхог шавранцар" })); p.push(HZ("Ck",
        p[2].b, 120, { hue: "2.5Y", val: 6, chr: 3, ca: r(4, 8), ph: 8.3 })); }
    else if (cls === "KS") { const m = ri(20, 32), c = m + ri(4, 24); p.push(HZ("Ah", 0, m, { val: 3, chr: R() < 0.5 ? 2 : 3, oc: r(1.2, 2.6), bs: 100, ph: r(7.2, 7.9), tex: "элсэнцэр шавранцар" }),
      HZ("Bw", m, c, { val: 4, chr: 3, oc: 0.7, ph: 7.9, cam: 1, tex: "элсэнцэр шавранцар" }), HZ("Bk", c, c + ri(30, 40), { hue: "2.5Y", val: 6, chr: 3, ca: r(8, 13), ph: 8.4 })); p.push(HZ("Ck", p[2].b, 120,
        { hue: "2.5Y", val: 6, chr: 3, ca: r(4, 9), ph: 8.5, gl: R() < 0.3 ? 1 : 0 })); }
    else if (cls === "PH") { const m = ri(28, 45), b = m + ri(25, 40); p.push(HZ("Ah", 0, m, { val: 2.5, chr: 2, oc: r(2.4, 4.5), bs: ri(65, 85), ph: r(6.2, 6.9), tex: "тоосорхог шавранцар" }),
      HZ("Bw", m, b, { val: 4, chr: 3, bs: ri(60, 75), ph: 6.6, cam: 1, oc: 0.8, gl: 1, tex: "тоосорхог шавранцар" }), HZ("Cg", b, 120, { hue: "2.5Y", val: 5, chr: 2, bs: ri(60, 75), gl: 2, ph: 6.8, oc: 0.4 })); }
    else if (cls === "CL") { const t = ri(8, 14), b = t + ri(30, 50); p.push(HZ("A", 0, t, { val: 5, chr: 3, oc: r(0.3, 0.7), ph: r(8.0, 8.4), ca: r(1, 4), tex: "элсэнцэр шавранцар", gr: ri(5, 15) }),
      HZ("Bk", t, b, { hue: "10YR", val: 7, chr: 3, ca: r(17, 30), ph: 8.6, tex: "элсэнцэр шавранцар" }), HZ("Ck", b, 120, { hue: "2.5Y", val: 6, chr: 3, ca: r(6, 12), ph: 8.5, ec: r(2, 5), gr: ri(10, 25) })); }
    else if (cls === "CM") { const t = ri(7, 14), b = t + ri(30, 45); p.push(HZ("A", 0, t, { val: 3, chr: 2, oc: r(3, 6), bs: ri(30, 48), ph: r(5.2, 6.0), tex: "шавранцар" }),
      HZ("Bw", t, b, { val: 4, chr: 4, oc: r(0.6, 1.2), bs: ri(30, 48), ph: 5.6, cam: 1, tex: "шавранцар", gr: ri(5, 20) }), HZ("C", b, 120, { val: 5, chr: 4, bs: ri(40, 55), ph: 6.0, gr: ri(20, 45),
        tex: "хайргатай шавранцар" })); }
    else { p.push(HZ("A", 0, ri(6, 12), { val: 4, chr: 3, oc: r(0.3, 0.8), ph: r(7.0, 8.0), tex: "элсэнцэр" })); p.push(HZ("C", p[0].b, 120, { hue: "2.5Y", val: 6, chr: 4, oc: 0.2, ph: 7.6, tex: "элс", ca: r(0,
      1.5) })); }
    return p;
  }
  const DIRN = ["хойд", "зүүн хойд", "зүүн", "зүүн өмнөд", "өмнөд", "баруун өмнөд", "баруун", "баруун хойд"], dirOf = (a) => (!(a >= 0) ? "тэгш" : DIRN[Math.round(a / 45) % 8]);
  const st = { seed: seed0(), ans: [], qi: [], tm: [], area: 0, tests: 0 };
  let g = null, H = null, soil = null, pits = [], T0 = null, marks = [], unitOf = null, zmn = 0, zrg = 1;
  const bd = G.board(1024, 640, { w: 5.6, at: [5.0, 0, 2.0], title: "Хөрсний зураг (таны ангиллаар)" });
  // профилийн монолит: хайрцаг + урд талын канвас текстур (0–120 см)
  const mcv = document.createElement("canvas"); mcv.width = 320; mcv.height = 900; const mctx = mcv.getContext("2d"), mtex = new T.CanvasTexture(mcv); mtex.encoding = T.sRGBEncoding;
  const mono = new T.Group(); mono.position.set(1.35, 0, -0.6); X.g.add(mono);
  const mbody = new T.Mesh(K.boxGeo(), X.mat("#5b4636", { r: 0.8 })); mbody.scale.set(1.0, 2.85, 0.22); mono.add(mbody);
  const mface = new T.Mesh(K.geo("gslc-mface", () => new T.PlaneGeometry(0.9, 2.53)), K.own("#ffffff", { r: 0.9, map: mtex })); mface.position.set(0, 1.42, 0.112); mono.add(mface);
  X.tag(mface, "Хөрсний профилийн монолит (0–120 см) — өнгө, үе давхаргын хил");
  const hcl = X.bottle({ color: "#fef9c3", label: "HCl 10 %", h: 0.7, r: 0.2 }); X.add(hcl.g || hcl, 2.4, 0, 0.5); X.tag(hcl.g || hcl, "10 %-ийн давсны хүчил — карбонатын шуугиан");
  const aug = new T.Group(); aug.position.set(0.3, 0, 0.7); aug.rotation.z = 0.25; X.g.add(aug); const ar = K.rod(0.025, "#94a3b8", { m: 0.7 }); ar.scale.y = 2.2; aug.add(ar);
  const ah = new T.Mesh(K.boxGeo(), X.mat("#b91c1c", { r: 0.5 })); ah.scale.set(0.6, 0.06, 0.06); ah.position.y = 2.2; aug.add(ah); X.tag(ar, "Хөрсний өрөм (гүний шорон 1.2 м)");
  const lP = X.label("", [0, 0, 0], { cls: "hot" });
  const HUE = { "7.5YR": 26, "10YR": 34, "2.5Y": 44, "5Y": 52, "5GY": 88, "5BG": 165, N: 0 };
  const hsl = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
  const mun = (h) => hsl(HUE[h.hue] ?? 34, h.hue === "N" ? 0 : clamp(h.chr / 6, 0, 1) * 0.6, clamp(h.val / 10.5, 0.08, 0.92)), rgbS = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  function build() {
    g = dem(st.seed, P.kind); H = hydro(g); soil = soilMap(g, H, P.zone, st.seed); const N = g.w * g.h, cnt = new Array(SOIL.length).fill(0); for (let k = 0; k < N; k++) cnt[soil[k]]++;
    const s0 = gstats(g); zmn = s0.min; zrg = (s0.max - s0.min) || 1;
    const cls = cnt.map((n, c) => [n, c]).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0]).slice(0, NP).map(([, c]) => c);
    unitOf = new Int8Array(N).fill(-1); for (let k = 0; k < N; k++) unitOf[k] = cls.indexOf(soil[k]);
    for (let k = 0; k < N; k++) if (unitOf[k] < 0) { const i = k % g.w, j = (k / g.w) | 0; let b = 0; for (let r = 1; r < 6 && !b; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const q = clamp(j + dj, 0, g.h - 1) * g.w + clamp(i + di, 0, g.w - 1); if (!b && unitOf[q] >= 0) { unitOf[k] = unitOf[q]; b = 1; } } if (!b) unitOf[k] = 0; }
    pits = cls.map((c, u) => { const m = new Uint8Array(N); for (let k = 0; k < N; k++) m[k] = unitOf[k] === u ? 0 : 1; const d = GK.edt(m, g.w, g.h, g.cell); let bk = 0, bv = -1;
      for (let k = 0; k < N; k++) if (unitOf[k] === u && d.a[k] > bv) { bv = d.a[k]; bk = k; }
      const i = bk % g.w, j = (bk / g.w) | 0, R = rx(hash(st.seed, u, c)); return { u, c, i, j, k: bk, z: g.a[bk], s: H.S.a[bk], a: H.A.a[bk], area: m.reduce((s, v) => s + (v ? 0 : 1), 0), prof: profile(SOIL[c].k, R) };
        });
    const n = pits.length; st.ans = fit(st.ans, n, -1); st.qi = fit(st.qi, n, 0); st.tm = fit(st.tm, n, 0);
    if (!T0) { T0 = G.terrain(g, { size: 7.8, hx: 1.5, at: [-3.9, 0, 0.1], color, tag: "Судалгааны талбай — хөрсний зураглалын нэгжүүд" }); T0.g.updateMatrixWorld(true); } else T0.set(g, { rebase: true });
    while (marks.length < NP) { const q = marks.length, m = T0.mark(0, 0, "#f8fafc", 1.2); X.tag(m.head, `Профиль ${q + 1} — дарж сонгоно`, () => { X.setParam("pit", q); pick(); }); marks.push(m); }
    marks.forEach((m, q) => { m.visible = q < n; if (q < n) T0.place(m, pits[q].i, pits[q].j); });
    if (+P.pit >= n) X.setParam("pit", 0); paint();
  }
  const fit = (a, n, d) => Array.from({ length: n }, (_, i) => (Array.isArray(a) && Number.isInteger(a[i]) ? a[i] : d));
  const LEL0 = lut("elev"), UPC = ["#e7cfb4", "#cfe0b8", "#bfd5e6", "#e3cfe8", "#efdca6", "#d4ccbb", "#bfe0d6", "#ecc6bd"].map(h2r);
  function color(z, i, j) {
    const k = j * g.w + i, u = unitOf[k], a = st.ans[u], t = clamp((z - zmn) / zrg, 0, 1), q = Math.round(t * 219) * 3, el = [LEL0[q], LEL0[q + 1], LEL0[q + 2]];
    if (P.show === "elev") return el;
    // ангилаагүй нэгж — нэгж бүр өөр цайвар өнгөтэй, хил нь бараан (зураглалын нэгжийн хил харагдана)
    const ed = (i + 1 < g.w && unitOf[k + 1] !== u) || (j + 1 < g.h && unitOf[k + g.w] !== u);
    const base = a >= 0 ? SRGB[a] : mix(UPC[u % UPC.length], el, 0.22), b2 = ed ? mix(base, [30, 41, 59], 0.55) : base;
    return u === +P.pit ? mix(b2, [255, 255, 255], 0.18) : b2;
  }
  const cur = () => clamp(Math.round(+P.pit) || 0, 0, Math.max(0, pits.length - 1));
  function paint() {
    if (!pits.length) return; T0.recolor(color); const n = cur(), p = pits[n];
    marks.forEach((m, q) => { if (q >= pits.length) return; const a = st.ans[q]; m.head.material = X.mat(a >= 0 ? SOIL[a].c : "#f8fafc", { e: q === n ? "#f59e0b" : "#000000", ei: q === n ? 0.6 : 0 });
      m.scale.setScalar(q === n ? 1.35 : 1); });
    const w = T0.c2w(p.i, p.j, 0.85); lP.pos = [w.x, w.y, w.z]; lP.set(`Профиль ${n + 1}`); monolith(p); ui(); board();
  }
  function monolith(p) {
    const c = mctx, W = mcv.width, Hh = mcv.height, x0 = 60, w = W - 120, sy = (d) => 20 + d / 120 * (Hh - 40), R = KIT.rng(hash(st.seed, p.u, 77)); c.fillStyle = "#3f2f22"; c.fillRect(0, 0, W, Hh);
    for (const h of p.prof) { const y0 = sy(h.t), y1 = sy(Math.min(120, h.b)), col = mun(h); c.fillStyle = rgbS(col); c.fillRect(x0, y0, w, y1 - y0);
      if (h.rock) { c.fillStyle = "#6b7280"; for (let q = 0; q < 40; q++) { c.beginPath(); c.ellipse(x0 + R() * w, y0 + R() * (y1 - y0), 8 + R() * 18, 6 + R() * 10, R() * 3, 0, 7); c.fill(); } }
      if (h.gr) { c.fillStyle = "#9ca3af"; for (let q = 0; q < h.gr; q++) { c.beginPath(); c.arc(x0 + R() * w, y0 + R() * (y1 - y0), 2 + R() * 4, 0, 7); c.fill(); } }
      if (h.ca >= 2) { c.fillStyle = "rgba(255,255,255,.85)"; for (let q = 0; q < h.ca * 6; q++) c.fillRect(x0 + R() * w, y0 + R() * (y1 - y0), 2 + R() * 3, 1 + R() * 2); }
      if (h.gl) { c.fillStyle = h.gl >= 2 ? "rgba(96,165,180,.55)" : "rgba(194,120,60,.55)"; for (let q = 0; q < 26 * h.gl; q++) { c.beginPath(); c.arc(x0 + R() * w, y0 + R() * (y1 - y0), 3 + R() * 7, 0, 7); c.fill();
        } }
      if (h.frz) { c.fillStyle = "rgba(224,242,254,.55)"; for (let y = y0 + 6; y < y1; y += 14) c.fillRect(x0, y, w, 4); }
      if (h.ec >= 15) { c.fillStyle = "rgba(255,255,255,.8)"; c.fillRect(x0, y0, w, 8); }
      if (h.t === 0 && !h.rock) { c.strokeStyle = "rgba(30,20,10,.6)"; c.lineWidth = 1.5; for (let q = 0; q < 18; q++) { const x = x0 + R() * w; c.beginPath(); c.moveTo(x, y0); c.lineTo(x + (R() - 0.5) * 20,
        y0 + R() * (y1 - y0)); c.stroke(); } }
      c.strokeStyle = "#1c1917"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0 + w, y1); c.stroke();
      KIT.tx(c, h.n, x0 + w + 8, (y0 + y1) / 2, { s: 22, w: 800, c: "#fef3c7" }); }
    for (let d = 0; d <= 120; d += 10) { const y = sy(d); c.fillStyle = "#fef3c7"; c.fillRect(x0 - (d % 50 ? 8 : 16), y - 1, d % 50 ? 8 : 16, 2); if (d % 20 === 0) KIT.tx(c, String(d), x0 - 20, y, { s: 17, w: 700,
      a: "right", c: "#fef3c7" }); }
    KIT.tx(c, "см", 6, 10, { s: 14, c: "#fde68a", b: "top" }); mtex.needsUpdate = true;
  }
  const fx = (h, m) => {
    const o = [`<b>${esc(h.n)}</b> ${h.t}–${h.b > 119 ? "120+" : h.b} см`];
    if (m & TB.col) o.push(h.hue === "N" ? "N 5/ (чулуу)" : `${h.hue} ${nf(h.val, 1)}/${h.chr}`);
    if (m & TB.tex) o.push(esc(h.tex) + (h.gr ? `, хайрга ${h.gr} %` : ""));
    if (m & TB.hcl) o.push(h.rock ? "HCl —" : h.ca < 0.5 ? "HCl — (шуугихгүй)" : h.ca < 2 ? "HCl + (сул)" : h.ca < 10 ? `HCl ++ (≈ ${nf(h.ca, 0)} %)` : `HCl +++ (≈ ${nf(h.ca, 0)} %)`);
    if ((m & TB.chem) && !h.rock) o.push(`pH ${nf(h.ph, 1)}, EC ${nf(h.ec, 1)} дС/м, ESP ${h.esp} %`);
    if ((m & TB.lab) && !h.rock) o.push(`C ${nf(h.oc, 1)} %, BS ${h.bs} %`);
    if (m & TB.redox) o.push(h.gl >= 2 ? "глей: тийм (Fe²⁺ +)" : h.gl ? "зэвэрсэн толбо (сул)" : "глей: үгүй");
    if (m & TB.probe) o.push(h.frz ? "цэвдэг" : h.rock ? "чулуулаг" : "хөлдөөгүй");
    return o.join(" · ");
  };
  function ui() {
    const n = cur(), p = pits[n], m = st.tm[n], a = st.ans[n], qi = st.qi[n], q = KEY[qi], done = TK.filter((k) => m & TB[k]).map((k) => TST[k].split(" (")[0]);
    const path = KEY.slice(0, qi).map((e) => SOIL[SI[e.k]].n).join(" → ");
    X.ui(`<div class="lab-note"><b>Профиль ${n + 1}</b> — өндөр ${nf(p.z, 0)} м, налуу ${nf(p.s, 1)}°, ${dirOf(p.a)} зүг; ургамал: ${esc(VEG[SOIL[p.c].k])}.<br>` +
      p.prof.map((h) => fx(h, m)).join("<br>") + `<br><i>Шинжилгээ: ${done.length ? esc(done.join(", ")) : "хийгээгүй — «Шинжлэх»"}</i><br>` +
      (a >= 0 ? `<b>Ангилсан: ${esc(SOIL[a].n)} (${esc(SOIL[a].m)})</b>` :
        `<b>Түлхүүр ${qi + 1}/${KEY.length} — ${esc(SOIL[SI[q.k]].n)}?</b> ${esc(q.q)}` + (path ? `<br><small>Үгүй гэж хариулсан: ${esc(path)}</small>` : "")) + "</div>");
  }
  function board() {
    const c = bd.ctx, W = bd.cw, Hc = bd.ch, ms = 560, mh = ms * g.h / g.w; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, Hc);
    KIT.tx(c, `Хөрсний зураг — ${ZONES[P.zone]}, ${KN[P.kind].toLowerCase()}`, 20, 28, { s: 25, w: 800, c: "#0f172a", max: W - 40 });
    drawGrid(c, g, (v, i, j) => { const u = unitOf[j * g.w + i], a = st.ans[u]; return a >= 0 ? SRGB[a] : (i + j) % 6 < 2 ? [203, 213, 225] : [241, 245, 249]; }, 20, 56, ms, mh, { smooth: false });
    c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(20, 56, ms, mh);
    pits.forEach((p, q) => { const x = 20 + p.i / (g.w - 1) * ms, y = 56 + p.j / (g.h - 1) * mh; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fillStyle = q === cur() ? "#f59e0b" : "#ffffff"; c.fill();
      c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.stroke(); KIT.tx(c, String(q + 1), x, y + 1, { s: 16, w: 800, a: "center", c: "#0f172a" }); });
    const used = [...new Set(st.ans.filter((a) => a >= 0))], N = g.w * g.h, km = g.cell * g.cell / 1e6; let y = 76;
    KIT.tx(c, "Домог (таны ангилал)", 600, y, { s: 19, w: 800, c: "#334155" }); y += 32;
    for (const a of used) { const n = pits.reduce((s, p, q) => s + (st.ans[q] === a ? p.area : 0), 0); c.fillStyle = SOIL[a].c; c.fillRect(600, y - 11, 26, 22); c.strokeStyle = "#475569"; c.lineWidth = 1;
      c.strokeRect(600.5, y - 10.5, 25, 21);
      KIT.tx(c, `${SOIL[a].n} (${SOIL[a].k})`, 636, y, { s: 18, w: 600, c: "#1e293b", max: 260 }); KIT.tx(c, `${nf(n * km, 2)} км²`, W - 16, y, { s: 18, w: 700, a: "right", c: "#1e293b" }); y += 30; }
    if (!used.length) { KIT.tx(c, "Профилийг ангилахад нэгж будагдана", 600, y, { s: 17, c: "#64748b", max: 400 }); y += 30; }
    const nd = st.ans.filter((a) => a >= 0).length; y = Math.max(y + 10, 470);
    KIT.tx(c, `Ангилсан профиль: ${nd} / ${pits.length}`, 600, y, { s: 19, w: 700, c: "#0f172a" }); KIT.tx(c, `Зураглалын талбай: ${nf(N * km, 1)} км²`, 600, y + 30, { s: 18, c: "#475569" });
    KIT.tx(c, "Саарал судал — ангилаагүй нэгж", 600, y + 60, { s: 16, c: "#64748b" }); bd.dirty();
  }
  function pick() { paint(); X.step(0); }
  function test() { const n = cur(), b = TB[P.test]; if (st.tm[n] & b) { X.note("Энэ шинжилгээг аль хэдийн хийсэн", true); return; } st.tm[n] |= b; st.tests++; paint(); X.step(1);
    X.note(`Профиль ${n + 1}: ${TST[P.test]}`); }
  function answer(yes) {
    const n = cur(), p = pits[n]; if (st.ans[n] >= 0) { X.note("Энэ профилийг ангилсан — «Түлхүүрийг дахин» эсвэл өөр профиль сонгоно уу", true); return; }
    const q = KEY[st.qi[n]];
    if (yes) { st.ans[n] = SI[q.k]; const ev = q.need.every((t) => st.tm[n] & TB[t]); X.row([`Профиль ${n + 1}`, `${SOIL[SI[q.k]].n} (${q.k})`, `${st.qi[n] + 1}-р алхам`,
      `${TK.filter((k) => st.tm[n] & TB[k]).length} / 7` + (ev ? "" : " (нотолгоо дутуу)"),
      nf(p.z, 0), nf(p.s, 1), "—"]); X.note(`Профиль ${n + 1} → ${SOIL[SI[q.k]].n}`); X.step(2); if (st.ans.every((a) => a >= 0)) X.step(3); }
    else { if (q.k === "RG") { X.note("Сүүлийн бүлэг: бусад бүх нөхцөл биелээгүй бол «Тийм»", true); return; } st.qi[n]++; }
    paint();
  }
  const truthOK = (n) => st.ans[n] === pits[n].c;
  function areas() {
    if (!st.ans.some((a) => a >= 0)) { X.note("Эхлээд дор хаяж нэг профилийг ангилна уу", true); return; }
    const km = g.cell * g.cell / 1e6, used = [...new Set(st.ans.filter((a) => a >= 0))], N = g.w * g.h;
    for (const a of used) { const n = pits.reduce((s, p, q) => s + (st.ans[q] === a ? p.area : 0), 0); X.row(["Зургийн нэгж", `${SOIL[a].n} (${SOIL[a].k})`, "—", "—", "—", "—", `${nf(n * km, 2)} (${nf(n / N * 100,
      1)} %)`]); }
    st.area++; X.step(3); X.note("Хөрсний зургийн нэгжийн талбайг бодож бүртгэв");
  }
  function score() {
    const n = pits.length, ok1 = pits.filter((_, q) => truthOK(q)).length, cls = st.ans.filter((a) => a >= 0).length, ev = pits.filter((_, q) => truthOK(q) && KEY[st.qi[q]].need.every((t) => st.tm[q] & TB[t])).length;
    const N = g.w * g.h, acc = pits.reduce((s, p, q) => s + (truthOK(q) ? p.area : 0), 0) / N * 100;
    const det = pits.map((p, q) => st.ans[q] < 0 ? `${q + 1}: —` : truthOK(q) ? `${q + 1}: ${SOIL[p.c].n} ✓` : `${q + 1}: таны ${SOIL[st.ans[q]].n}, зөв ${SOIL[p.c].n}`).join("; ");
    verdict(X, [[ok1 === n, `Зөв ангилсан профиль ${ok1} / ${n}`, 50, Math.round(50 * ok1 / Math.max(1, n))], [cls === n, `Бүх профилийг ангилж зургийг бүрэн будсан (${cls} / ${n})`, 15],
      [ev === ok1 && ok1 > 0, `Зөв ангилалд шаардлагатай шинжилгээгээр нотолсон: ${ev} / ${Math.max(ok1, 1)}`, 15, ok1 ? Math.round(15 * ev / ok1) : 0],
      [acc >= 80, `Хөрсний зургийн нарийвчлал (талбайгаар) ${nf(acc, 1)} % (≥ 80 %)`, 10], [st.area > 0, "Зургийн нэгжийн талбайг бодож бүртгэсэн", 10]],
      `Профилиуд: ${det}. Түлхүүрийн дараалал (WRB-ийн хялбаршуулсан): ${KEY.map((e) => e.k).join(" → ")}.`);
    X.step(4);
  }
  return {
    title: "Хөрсний ангилал, зураглал: профиль → WRB-ийн түлхүүр → хөрсний зураг",
    goal: "Судалгааны талбайн зураглалын нэгж бүрийн <b>хөрсний профилийг</b> хээрийн шинжилгээгээр (Мунселлийн өнгө, ширхэг, HCl, pH/EC, глей, цэвдэг/чулуулаг, органик C) тодорхойлж, " +
      "<b>оношлох үе давхарга, шинжид</b> тулгуурлан WRB-ийн гол бүлгийн хялбаршуулсан <b>ангиллын түлхүүрээр</b> ангилна. Ангилсан нэгжүүдээр <b>хөрсний зураг</b> зохиож талбайг бодно.",
    kit: ["Хөрсний профилийн монолит (0–120 см)", "Мунселлийн өнгөний хүснэгт", "10 %-ийн HCl", "pH, EC хэмжигч", "α,α′-дипиридилийн уусмал", "Хөрсний өрөм (1.2 м)", "Ангиллын түлхүүр (12 бүлэг)",
      "Газрын зургийн самбар"],
    theory: "<b>Ангиллын түлхүүр</b> нь бүлгүүдийг тогтсон дарааллаар шалгана: эхний биелсэн нөхцөл бүлгийг тодорхойлно (WRB: Гистосоль → Криосоль → Лептосоль → Солонец → Солончак → Глейсоль → " +
      "Черноземь → Касатнозем → Феозем → Кальцисоль → Камбисоль → Регосоль; бусад бүлгийг энд орхисон).<br>" +
      "<b>Оношлох үе давхарга:</b> моллик (бараан, value ≤ 3, chroma ≤ 3, ≥ 20 см, C ≥ 0.6 %, суурийн ханалт ≥ 50 %), черник (value ≤ 2, chroma ≤ 2, ≥ 25 см), кальцийн (CaCO₃ ≥ 15 %), " +
      "давсны (EC ≥ 15 дС/м), натрийн (ESP ≥ 15 %, багана бүтэц), камбик (бүтэц, өнгө өөрчлөгдсөн B), криик (цэвдэг), глейн шинж (бууруулах орчин, хөх саарал өнгө).<br>" +
      "<b>Хөрсний зураг:</b> нэгж бүр рельеф, ургамал, чийгийн нөхцөлөөр ялгагдах ба төлөөлөх профилоор нэрлэгдэнэ. Монголд хүрэн (Касатнозем), хар шороон (Черноземь), уулын нимгэн (Лептосоль), " +
      "цэвдэгт (Криосоль), нугын (Феозем, Глейсоль), шорвог (Солончак) хөрс түгээмэл. Шалгуурыг хялбаршуулсан — сургалтын утга.",
    safety: "Хөрсний зүсэлт (1.2 м-ээс гүн) нурж болзошгүй — ханыг налуулж, гүн зүсэлтэд ганцаараа бүү ор. HCl-тэй ажиллахдаа нүдний шил, бээлий өмсөнө. " +
      "Цэвдэгтэй газар зүсэлтийг удаан ил үлдээхгүй (гэсэлт), зүсэлтийг ажлын дараа буцааж булна.",
    steps: ["Профиль сонгож (гадарга дээрх тэмдэгт дарж) монолит, байрлал, ургамлыг ажиглана.", "Шинжилгээ сонгож «Шинжлэх» — өнгө, HCl, pH/EC, глей, цэвдэг/чулуу, органик C-г тодорхойлно.",
      "Түлхүүрийн асуулт бүрд «Тийм» / «Үгүй» хариулж профилийг ангилна.", "Бүх профилийг ангилж «Зураг дуусгах» — нэгжийн талбайг бүртгэнэ.", "«Дүгнэлт» — оноо, профиль бүрийн зөв бүлэг."],
    params: [
      { k: "zone", n: "Байгалийн бүс", opts: ZK.map((k) => [k, ZONES[k]]), v: "fs" },
      { k: "kind", n: "Рельеф", opts: KK.map((k) => [k, KN[k]]), v: "mount" },
      { k: "pit", n: "Профиль", opts: Array.from({ length: NP }, (_, q) => [q, `Профиль ${q + 1}`]), v: 0 },
      { k: "test", n: "Шинжилгээ", opts: TK.map((k) => [k, TST[k]]), v: "col" },
      { k: "show", n: "Гадаргын өнгө", opts: [["map", "Хөрсний зураг (таны)"], ["elev", "Өндөршил"]], v: "map" },
    ],
    actions: [{ k: "test", n: "Шинжлэх", icon: "search", pri: true }, { k: "yes", n: "Тийм", icon: "check" }, { k: "no", n: "Үгүй", icon: "x" }, { k: "back", n: "Түлхүүрийг дахин", icon: "reset" },
      { k: "area", n: "Зураг дуусгах", icon: "rec" }, { k: "new", n: "Шинэ талбай", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Профиль / нэгж", "Бүлэг (WRB)", "Түлхүүр", "Шинжилгээ", "Өндөр, м", "Налуу, °", "Талбай, км²"],
    view: K.view({ w: 18, h: 8, target: [0.1, K.small ? 2.2 : 1.0, 0.9], dir: [0, 1.1, 1] }),
    reset() { st.seed = seed0(); st.ans = []; st.qi = []; st.tm = []; st.area = 0; st.tests = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "zone" || k === "kind") { st.ans = []; st.qi = []; st.tm = []; build(); X.note("Шинэ талбай — профилийг дахин ангилна"); }
      else if (k === "pit") { if (+P.pit >= pits.length) { X.setParam("pit", pits.length - 1); X.note(`Энэ талбайд ${pits.length} профиль бий`, true); } pick(); }
      else paint();
    },
    onAction(k) {
      if (k === "test") test(); else if (k === "yes") answer(true); else if (k === "no") answer(false);
      else if (k === "back") { const n = cur(); st.ans[n] = -1; st.qi[n] = 0; paint(); X.note(`Профиль ${n + 1}: түлхүүрийг эхнээс нь`); }
      else if (k === "area") areas();
      else if (k === "new") { st.seed = seed0(); st.ans = []; st.qi = []; st.tm = []; build(); X.note("Шинэ талбай (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { const n = cur(), p = pits[n]; if (!p) return [["Профиль", "—"]]; const a = st.ans[n];
      return [["Профиль", `${n + 1} / ${pits.length}`], ["Байрлал", `${nf(p.z, 0)} м · ${nf(p.s, 1)}° · ${dirOf(p.a)}`], ["Түлхүүрийн алхам", a >= 0 ? "ангилсан" : `${st.qi[n] + 1}. ${SOIL[SI[KEY[st.qi[n]].k]].n}?`],
        ["Ангилал", a >= 0 ? SOIL[a].n : "—"], ["Шинжилгээ (энэ профиль)", `${TK.filter((t) => st.tm[n] & TB[t]).length} / 7`], ["Ангилсан профиль", `${st.ans.filter((v) => v >= 0).length} / ${pits.length}`]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, ans: st.ans, qi: st.qi, tm: st.tm, area: st.area, tests: st.tests }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.ans = arr(s.ans, NP).map((v) => Math.round(num(v, -1, SOIL.length - 1, -1))); st.qi = arr(s.qi, NP).map((v) => Math.round(num(v, 0, KEY.length - 1, 0)));
      st.tm = arr(s.tm, NP).map((v) => Math.round(num(v, 0, 127, 0))); st.area = Math.round(num(s.area, 0, 1e5, 0)); st.tests = Math.round(num(s.tests, 0, 1e5, 0)); build();
    },
    dispose() { mtex.dispose(); DC.clear(); },
  };
};

/* ======================= gis — хөрс × налуу × өндөр × газар ашиглалтын давхарлалт ======================= */
M.gis = (X, K, B, G) => {
  const P = X.p, SM = K.small;
  const KN = { hill: "Толгод", mount: "Уулархаг", valley: "Голын хөндий", basin: "Хотгор" }, KK = Object.keys(KN);
  const LAY = { soil: "Хөрсний зураг", slope: "Налуугийн анги", elev: "Өндрийн бүс", lu: "Газар ашиглалт", suit: "Тохиромжийн зураг" }, LK = Object.keys(LAY);
  const PUR = { crop: "Тариалан", past: "Бэлчээр, хадлан", forest: "Ойжуулалт" }, PK = Object.keys(PUR);
  const SB = [0, 3, 6, 10, 15, 25, 90], SN = ["0–3°", "3–6°", "6–10°", "10–15°", "15–25°", "> 25°"], SCOL = ["#1a9850", "#91cf60", "#d9ef8b", "#fee08b", "#fc8d59", "#d73027"], SRG = SCOL.map(h2r);
  const ECOL = ["#4d9221", "#a1d76a", "#f6e8c3", "#d8b365", "#8c510a"], ERG = ECOL.map(h2r), UN = ["S1 — өндөр", "S2 — дунд", "S3 — бага", "N — тохиромжгүй"], UC = ["#15803d", "#84cc16", "#facc15", "#9ca3af"],
    URG = UC.map(h2r);
  // хөрсний тохиромжийн оноо (0–1) — сургалтын утга
  const SS = { crop: { HS: 0.1, CR: 0.15, LP: 0.05, SN: 0.15, SC: 0.05, GL: 0.3, CH: 1, KS: 0.85, PH: 0.9, CL: 0.35, CM: 0.55, RG: 0.25 },
    past: { HS: 0.4, CR: 0.5, LP: 0.3, SN: 0.3, SC: 0.2, GL: 0.75, CH: 1, KS: 0.9, PH: 1, CL: 0.5, CM: 0.8, RG: 0.4 },
    forest: { HS: 0.2, CR: 0.6, LP: 0.5, SN: 0.05, SC: 0.02, GL: 0.3, CH: 0.8, KS: 0.5, PH: 0.7, CL: 0.2, CM: 1, RG: 0.3 } };
  const slS = (pu, s) => (pu === "crop" ? (s < 3 ? 1 : s < 6 ? 0.8 : s < 10 ? 0.5 : s < 15 ? 0.2 : 0) : pu === "past" ? (s < 10 ? 1 : s < 20 ? 0.7 : s < 30 ? 0.4 : 0.1) : (s < 5 ? 0.6 : s < 30 ? 1 : 0.4));
  const elS = (pu, e) => (pu === "crop" ? 1 - 0.7 * e : pu === "past" ? 1 - 0.6 * Math.abs(e - 0.4) : e > 0.3 ? 1 : 0.6);
  const excl = (pu, l) => l === 5 || (pu === "crop" && l === 0) || (pu === "forest" && l === 3);
  const st = { seed: seed0(), log: [], zon: 0, cx: 0, seen: [], q: 0 };
  let g = null, H = null, soil = null, lu = null, scl = null, ecl = null, suit = null, eb = [], T0 = null, Z = null, CX = null, SUM = { a: [0, 0, 0, 0], sl: NaN }, mk = null, pv = null;
  let SX = null, sxOn = false;
  // давхаргын «бялуу»: оролтын 3 растер (хөрс, налуу, газар ашиглалт) + дээд талд үр дүн (тохиромж)
  const CS = 3.0, CX0 = 4.7, CZ0 = -0.3, CY = [0.45, 1.2, 1.95, 2.85], CNM = ["Хөрс", "Налуу", "Газар ашиглалт", "Тохиромж (үр дүн)"], cvs = [], txs = [];
  CY.forEach((y, q) => { const cv = document.createElement("canvas"); cv.width = cv.height = 256; const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; cvs.push(cv); txs.push(tx);
    const m = new T.Mesh(K.geo("gslc-cake", () => new T.PlaneGeometry(CS, CS)), K.own("#ffffff", { r: 0.9, map: tx, op: 0.93, side: true })); m.rotation.x = -Math.PI / 2; m.position.set(CX0, y, CZ0); m.renderOrder = 2;
      X.g.add(m);
    X.tag(m, `Давхарга: ${CNM[q]} (растер, 30 м нүд)`); if (!SM || q === 3) X.label(SM ? "Тохиромж" : CNM[q], [CX0 - CS / 2 - 0.15, y + 0.05, CZ0 + CS / 2], q === 3 ? { cls: "hot" } : {}); });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const r = K.rod(0.012, "#94a3b8", { m: 0.6 }); r.scale.y = CY[3] + 0.1; r.position.set(CX0 + sx * CS / 2, 0, CZ0 + sz * CS / 2); X.g.add(r); }
  X.add(X.box(CS + 0.3, 0.1, CS + 0.3, "#334155"), CX0, 0, CZ0);
  // давхарлалтын асуулга: цэгийг бүх давхаргаар нэвтлэх босоо «өрөм»
  const drill = K.rod(0.025, "#1d4ed8"); drill.scale.y = CY[3] + 0.35; X.g.add(drill); const beads = K.inst(K.ballGeo(), 4);
  X.tag(drill, "Давхарлалтын асуулга — нэг нүдний утгыг бүх давхаргаас уншина");
  const lbl = X.label("", [0, 0, 0], { cls: "hot" }), lQ = X.label("", [0, 0, 0]);
  const color = (z, i, j) => {
    const k = j * g.w + i, L0 = P.layer;
    if (L0 === "soil") return SRGB[soil[k]];
    if (L0 === "slope") return SRG[scl[k]];
    if (L0 === "elev") return ERG[ecl[k]];
    if (L0 === "lu") return LRGB[lu[k]];
    return URG[suit[k]];
  };
  function build() {
    g = dem(st.seed, P.kind); H = hydro(g); soil = soilMap(g, H, P.zone, st.seed); lu = landUse(g, H, soil, P.zone, st.seed, "cur"); const N = g.w * g.h;
    scl = new Uint8Array(N); ecl = new Uint8Array(N); suit = new Uint8Array(N);
    const s0 = gstats(g), stp = Math.max(10, Math.ceil((s0.max - s0.min) / 5 / 10) * 10), e0 = Math.floor(s0.min / 10) * 10; eb = [0, 1, 2, 3, 4, 5].map((q) => e0 + q * stp);
    for (let k = 0; k < N; k++) { scl[k] = Math.max(0, classOf(H.S.a[k], SB)); ecl[k] = clamp(Math.floor((g.a[k] - e0) / stp), 0, 4); }
    Z = { sl: zonal(H.S, soil, SOIL.length), el: zonal(g, soil, SOIL.length) }; CX = SOIL.map(() => new Array(LU.length).fill(0)); for (let k = 0; k < N; k++) CX[soil[k]][lu[k]]++;
    calcSuit();
    if (!T0) { T0 = G.terrain(g, { size: 7.8, hx: 1.5, at: [-3.6, 0, 0.1], color, pick: onPick, tag: "Судалгааны талбай — дарж нүдийг давхаргуудаас асууна" });
      T0.g.updateMatrixWorld(true); mk = T0.mark(0, 0, "#1d4ed8", 1.1); } else T0.set(g, { rebase: true });
    cake(); paint();
  }
  function calcSuit() {
    const N = g.w * g.h, pu = P.purp, s0 = gstats(g), zr = (s0.max - s0.min) || 1, ws = +P.ws, a = [0, 0, 0, 0]; let ss = 0, sn = 0;
    SX = SOIL.map(() => [0, 0, 0, 0]);
    for (let k = 0; k < N; k++) {
      const s = H.S.a[k], e = (g.a[k] - s0.min) / zr, so = SS[pu][SOIL[soil[k]].k], asp = H.A.a[k], nr = asp < 0 ? 0 : Math.cos(asp * D2R); let c;
      if (excl(pu, lu[k])) c = 3;
      else if (P.meth === "bool") c = so >= 0.6 && s <= +P.smax && (pu !== "forest" || nr > 0) ? 0 : 3;
      else { let t = ws * so + 0.7 * (1 - ws) * slS(pu, s) + 0.3 * (1 - ws) * elS(pu, e); if (pu === "forest") t *= 0.75 + 0.25 * nr; c = t >= 0.75 ? 0 : t >= 0.55 ? 1 : t >= 0.35 ? 2 : 3; }
      suit[k] = c; a[c]++; SX[soil[k]][c]++; if (c < 2) { ss += s; sn++; }
    }
    const km = g.cell * g.cell / 1e6; SUM = { a: a.map((n) => n * km), pct: (a[0] + a[1]) / N * 100, sl: sn ? ss / sn : NaN }; layer(3);
  }
  const CL = [(v, i, j) => SRGB[soil[j * g.w + i]], (v, i, j) => SRG[scl[j * g.w + i]], (v, i, j) => LRGB[lu[j * g.w + i]], (v, i, j) => URG[suit[j * g.w + i]]];
  function layer(q) { const c = cvs[q].getContext("2d"); drawGrid(c, g, CL[q], 0, 0, 256, 256, { smooth: false }); c.strokeStyle = "#0f172a"; c.lineWidth = 4; c.strokeRect(2, 2, 252, 252); txs[q].needsUpdate = true; }
  function cake() { for (let q = 0; q < 3; q++) layer(q); }
  function onPick(i, j) { X.setParam("px", Math.round(i / (g.w - 1) * 100)); X.setParam("py", Math.round(j / (g.h - 1) * 100)); probe(); query(); }
  // нэг нүдний бүх давхаргын утга (overlay query)
  function probe() {
    const i = Math.round(clamp(+P.px, 0, 100) / 100 * (g.w - 1)), j = Math.round(clamp(+P.py, 0, 100) / 100 * (g.h - 1)), k = j * g.w + i;
    pv = { i, j, k, so: soil[k], s: H.S.a[k], z: g.a[k], lu: lu[k], su: suit[k], ec: ecl[k] }; T0.place(mk, i, j);
    const x = CX0 - CS / 2 + CS * i / (g.w - 1), z = CZ0 - CS / 2 + CS * j / (g.h - 1), cols = [SOIL[pv.so].c, SCOL[scl[k]], LU[pv.lu].c, UC[pv.su]];
    drill.position.set(x, 0.06, z); CY.forEach((y, q) => { beads.set(q, x, y + 0.02, z, 0.075); beads.color(q, cols[q]); });
    lQ.pos = [x, CY[3] + 0.5, z]; lQ.set(SM ? UN[pv.su].split(" ")[0] : `${SOIL[pv.so].k} · ${nf(pv.s, 0)}° · ${LU[pv.lu].n} → ${UN[pv.su].split(" ")[0]}`);
  }
  function query() {
    X.row(["Цэг", `${SOIL[pv.so].n} (${pv.i}, ${pv.j})`, "—", "—", nf(pv.s, 1), nf(pv.z, 0), `${LU[pv.lu].n} → ${UN[pv.su]}`]); st.q++; X.step(1);
    X.note(`Нүд (${pv.i}, ${pv.j}): ${SOIL[pv.so].n}, налуу ${nf(pv.s, 1)}°, ${LU[pv.lu].n.toLowerCase()} → ${PUR[P.purp].toLowerCase()}: ${UN[pv.su]}`);
  }
  function paint() {
    T0.recolor(color); probe(); const km = g.cell * g.cell / 1e6, N = g.w * g.h;
    if (P.layer === "suit") X.bars(UN.map((t, q) => [t.split(" ")[0], +SUM.a[q].toFixed(2), UC[q]]));
    else if (P.layer === "soil") X.bars(SOIL.map((s, q) => [s.k, +(Z.sl[q].n * km).toFixed(2), s.c]).filter((r) => r[1] > 0));
    else if (P.layer === "lu") X.bars(LU.map((u, q) => [u.n.split(" ")[0], +(lu.filter((v) => v === q).length * km).toFixed(2), u.c]));
    else if (P.layer === "slope") X.bars(SN.map((t, q) => [t, +(scl.filter((v) => v === q).length / N * 100).toFixed(1), SCOL[q]]));
    else X.bars(ECOL.map((c, q) => [`${eb[q]}–${eb[q + 1]}`, +(ecl.filter((v) => v === q).length / N * 100).toFixed(1), c]));
    const top = T0.c2w((g.w - 1) / 2, 0, 0.9); lbl.pos = [top.x, top.y, top.z]; lbl.set(LAY[P.layer]); ui();
  }
  function ui() {
    const km = g.cell * g.cell / 1e6, used = SOIL.map((s, q) => q).filter((q) => Z.sl[q].n > 0); let h = "";
    if (st.zon) h += `<b>Зонал статистик (хөрсний бүлгээр)</b><div style="overflow-x:auto"><table class="lab-tbl"><tr><th>Хөрс</th><th>км²</th><th>Налуу, °</th><th>Өндөр, м</th></tr>` +
      used.map((q) => `<tr><td>${esc(SOIL[q].n)}</td><td>${nf(Z.sl[q].n * km, 2)}</td><td>${nf(Z.sl[q].mean, 1)}</td><td>${nf(Z.el[q].mean, 0)}</td></tr>`).join("") + "</table></div>";
    if (st.cx) h += `<b>Хөндлөн хүснэгт: хөрс × газар ашиглалт, км²</b><div style="overflow-x:auto"><table class="lab-tbl"><tr><th>Хөрс</th>${LU.map((u) => `<th>${esc(u.n)}</th>`).join("")}</tr>` +
      used.map((q) => `<tr><td>${esc(SOIL[q].k)}</td>${CX[q].map((n) => `<td>${n ? nf(n * km, 2) : "·"}</td>`).join("")}</tr>`).join("") + "</table></div>";
    // хөрсний бүлэг × тохиромжийн анги: аль хөрс тухайн зориулалтад хэр тохирохыг харуулна
    if (sxOn && SX) h += `<b>Хөрс × тохиромж (${esc(PUR[P.purp])}, ${P.meth === "bool" ? "логик" : "жинлэсэн"}), км²</b><div style="overflow-x:auto"><table class="lab-tbl"><tr><th>Хөрс</th>` +
      UN.map((t) => `<th>${esc(t.split(" ")[0])}</th>`).join("") + "<th>S1+S2, %</th></tr>" +
      used.map((q) => { const r = SX[q], n = r[0] + r[1] + r[2] + r[3];
        return `<tr><td>${esc(SOIL[q].k)}</td>${r.map((v) => `<td>${v ? nf(v * km, 2) : "·"}</td>`).join("")}<td>${nf(n ? (r[0] + r[1]) / n * 100 : NaN, 0)}</td></tr>`; }).join("") + "</table></div>";
    X.ui(h);
  }
  function zonRec() { const km = g.cell * g.cell / 1e6, N = g.w * g.h;
    SOIL.forEach((s, q) => { const z = Z.sl[q]; if (!z.n) return; const dl = CX[q].indexOf(Math.max(...CX[q]));
      X.row(["Зонал", `${s.n} (${s.k})`, nf(z.n * km, 2), nf(z.n / N * 100, 1), nf(z.mean, 1), nf(Z.el[q].mean, 0), LU[dl].n]); });
    st.zon++; ui(); X.step(1); X.note("Хөрсний бүлэг бүрийн талбай, дундаж налуу, өндрийг бодов"); }
  function suitRec() {
    const par = P.meth === "bool" ? `налуу ≤ ${P.smax}°` : `хөрсний жин ${nf(+P.ws, 1)}`;
    X.row(["Тохиромж", `${PUR[P.purp]} — ${P.meth === "bool" ? "логик" : "жинлэсэн"}, ${par}`, nf(SUM.a[0] + SUM.a[1], 2), nf(SUM.pct, 1), nf(SUM.sl, 1), "—", `S1 ${nf(SUM.a[0], 1)} · S2 ${nf(SUM.a[1],
      1)} · S3 ${nf(SUM.a[2], 1)}`]);
    st.log.push([P.kind, P.zone, P.purp, P.meth, +P.smax, +P.ws, +SUM.pct.toFixed(2)]); if (st.log.length > 60) st.log.shift(); X.step(3); sxOn = true; ui();
    X.note(`${PUR[P.purp]}: тохиромжтой ${nf(SUM.a[0] + SUM.a[1], 2)} км² (${nf(SUM.pct, 1)} %)`);
  }
  function score() {
    const Lg = st.log, pur = new Set(Lg.map((e) => e[2])), byP = (fn) => { const m = new Map(); for (const e of Lg) { const k = fn(e); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(e); } return [...m.values()]; };
    const c4 = byP((e) => [e[0], e[1], e[2]].join("|")).some((s) => new Set([...s].map((e) => e[3])).size >= 2);
    const c5 = byP((e) => [e[0], e[1], e[2], e[3]].join("|")).some((s) => new Set([...s].map((e) => (e[3] === "bool" ? e[4] : e[5]))).size >= 2);
    const c6 = new Set(Lg.map((e) => e[0] + "|" + e[1]).concat(st.seen)).size >= 2;
    const best = Lg.length ? Lg.reduce((b, e) => (e[6] > b[6] ? e : b)) : null;
    verdict(X, [[st.zon > 0, "Хөрсний бүлэг бүрийн зонал статистикийг (талбай, налуу, өндөр) бодсон", 15], [st.cx > 0, "Хөрс × газар ашиглалтын хөндлөн хүснэгт гаргасан", 15],
      [st.q >= 3, `Давхарлалтын асуулгаар ${st.q} нүдийг бүх давхаргаас уншсан (≥ 3)`, 10], [pur.size >= 2, `${pur.size} зориулалтаар тохиромжийн шинжилгээ хийсэн (≥ 2)`, 20],
      [c4, "Логик (Буль) ба жинлэсэн давхарлалтыг харьцуулсан", 15], [c5, "Босго (налуу) эсвэл жинг өөрчилж мэдрэмжийг шалгасан", 15], [c6, "≥ 2 газар (рельеф эсвэл бүс) дээр шинжилсэн", 10]],
      best ? `Хамгийн их тохиромжтой талбай: ${PUR[best[2]]}, ${best[3] === "bool" ? "логик" : "жинлэсэн"} — ${nf(best[6],
        1)} %. Логик давхарлалт бүх шалгуурыг зэрэг шаардах тул хатуу, жинлэсэн нь сул талыг нөхөж зэрэглэлтэй үр дүн өгнө (FAO S1–N).` : "");
    X.step(4);
  }
  return {
    title: "Хөрсний тархалтын GIS шинжилгээ: давхарлалт, зонал статистик, тохиромж",
    goal: "<b>Хөрсний зургийг</b> налуу, өндрийн бүс, <b>газар ашиглалттай давхарлаж</b> хөрсний бүлэг бүрийн талбай, дундаж налуу, өндрийг (зонал статистик), хөрс × газар ашиглалтын хөндлөн хүснэгтийг гаргана. " +
      "Тариалан, бэлчээр, ойжуулалтын <b>тохиромжийг</b> логик ба жинлэсэн давхарлалтаар (FAO-ийн S1–N) үнэлж, босго, жингийн нөлөөг харьцуулна.",
    kit: ["DEM 129 × 129 нүд (30 м), 3.84 × 3.84 км", "Хөрсний зураг (WRB-ийн бүлэг)", "Налуугийн анги (6)", "Өндрийн бүс (5)", "Газар ашиглалтын зураг (6 анги)",
      "Давхаргын «бялуу» (3 оролт + үр дүн)", "Давхарлалтын асуулга (нүдийг нэвтлэх «өрөм»)"],
    theory: "<b>Давхарлалт (overlay):</b> ижил тортой растеруудыг нүд бүрээр хослуулна. <b>Логик (Буль):</b> S = (хөрс тохиромжтой) ∧ (налуу ≤ босго) ∧ (хориотой газар биш). " +
      "<b>Жинлэсэн нийлбэр:</b> T = w<sub>хөрс</sub>·S<sub>хөрс</sub> + w<sub>налуу</sub>·S<sub>налуу</sub> + w<sub>өндөр</sub>·S<sub>өндөр</sub> " +
      "(Σw = 1; энд w<sub>налуу</sub> = 0.7(1 − w<sub>хөрс</sub>), w<sub>өндөр</sub> = 0.3(1 − w<sub>хөрс</sub>)); " +
      "T ≥ 0.75 — S1, 0.55–0.75 — S2, 0.35–0.55 — S3, бусад — N (FAO-ийн газрын тохиромжийн ангиллын хэлбэр).<br><b>Зонал статистик:</b> бүс (хөрсний бүлэг) бүрийн нүдний утгын тоо, дундаж, хамгийн бага/их. " +
      "<b>Хөндлөн хүснэгт:</b> хоёр ангилсан растерын давхцлын талбай. Хөрсний оноо, ангиллын хил — сургалтын утга.",
    safety: "Компьютерийн ажил. Давхарлах растерууд ижил координатын систем, нүдний хэмжээтэй байх ёстой (өөр бол дахин түүвэрлэнэ). Тохиромжийн зураг нь шийдвэрийн туслах хэрэгсэл — " +
      "газар эзэмшил, бэлчээрийн уламжлалт хэрэглээ, хууль эрх зүйн хязгаарлалтыг тусад нь шалгана.",
    steps: ["Рельеф, байгалийн бүсийг сонгож давхаргуудыг (хөрс, налуу, өндөр, газар ашиглалт) харна.",
      "«Зонал статистик» — хөрсний бүлэг бүрийн талбай, налуу, өндрийг бүртгэнэ; гадаргыг дарж (эсвэл «Цэг» гулсуураар) нүдийг давхаргуудаас асууна.",
      "«Давхарлах» — хөрс × газар ашиглалтын хөндлөн хүснэгт гаргана.", "Зориулалт, арга, босгыг сонгож «Тохиромж бүртгэх» — логик ба жинлэсэн аргыг харьцуулна.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "kind", n: "Рельеф", opts: KK.map((k) => [k, KN[k]]), v: "mount" },
      { k: "zone", n: "Байгалийн бүс", opts: ZK.map((k) => [k, ZONES[k]]), v: "fs" },
      { k: "layer", n: "Гадарга дээрх давхарга", opts: LK.map((k) => [k, LAY[k]]), v: "soil" },
      { k: "purp", n: "Зориулалт", opts: PK.map((k) => [k, PUR[k]]), v: "crop" },
      { k: "meth", n: "Давхарлах арга", opts: [["bool", "Логик (Буль) — бүх шалгуур"], ["wsum", "Жинлэсэн нийлбэр (S1–N)"]], v: "bool" },
      { k: "smax", n: "Налуугийн босго (логик)", u: "°", min: 2, max: 20, step: 1, v: 6 },
      { k: "ws", n: "Хөрсний жин (жинлэсэн)", min: 0.2, max: 0.8, step: 0.1, v: 0.5 },
      { k: "px", n: "Цэг: баруунаас зүүн тийш", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "zon", n: "Зонал статистик", icon: "board", pri: true }, { k: "cross", n: "Давхарлах (хүснэгт)", icon: "plus" }, { k: "q", n: "Цэг асуух", icon: "search" },
      { k: "suit", n: "Тохиромж бүртгэх", icon: "rec" },
      { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Анги", y: "Талбай (км²) эсвэл хувь (%)", type: "line", series: [] },
    cols: ["Шинжилгээ", "Хөрс / нөхцөл", "Талбай, км²", "Хувь, %", "Дундаж налуу, °", "Дундаж өндөр, м", "Тэмдэглэл"],
    view: K.view({ w: 18, h: 8.2, target: [0.4, K.small ? 2.3 : 1.25, 0.7], dir: [0, 1.0, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.zon = 0; st.cx = 0; st.seen = []; st.q = 0; sxOn = false; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind" || k === "zone") { sxOn = false; const key = P.kind + "|" + P.zone; if (!st.seen.includes(key)) { st.seen.push(key); if (st.seen.length > 12) st.seen.shift(); } build(); X.step(0); }
      else if (k === "layer") { if (P.layer === "suit") X.step(3); paint(); }
      else if (k === "px" || k === "py") probe();
      else { calcSuit(); if (P.layer !== "suit") X.setParam("layer", "suit"); paint(); }
    },
    onAction(k) {
      if (k === "zon") zonRec();
      else if (k === "cross") { st.cx++; ui(); X.step(2); X.note("Хөрс × газар ашиглалтын хөндлөн хүснэгт (самбарын доор)"); }
      else if (k === "suit") suitRec();
      else if (k === "q") query();
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ газар (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => { const km = g ? g.cell * g.cell / 1e6 : 0, N = g ? g.w * g.h : 1, dom = Z ? Z.sl.reduce((b, z, q) => (z.n > Z.sl[b].n ? q : b), 0) : 0;
      return [["Давхарга", LAY[P.layer]], ["Нийт талбай", nf(N * km, 2), "км²"], ["Хөрсний бүлгийн тоо", String(Z ? Z.sl.filter((z) => z.n).length : 0)],
        ["Давамгай хөрс", Z ? `${SOIL[dom].n} (${nf(Z.sl[dom].n / N * 100, 0)} %)` : "—"], [`Тохиромжтой (${PUR[P.purp]})`, `${nf(SUM.a[0] + SUM.a[1], 2)} км² · ${nf(SUM.pct, 1)} %`],
        ["Тохиромжтой талбайн дундаж налуу", nf(SUM.sl, 1), "°"],
        ["Асуусан нүд", pv ? `${SOIL[pv.so].k} · ${nf(pv.s, 1)}° · ${nf(pv.z, 0)} м · ${UN[pv.su].split(" ")[0]}` : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, zon: st.zon, cx: st.cx, seen: st.seen, q: st.q }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 60).filter((e) => Array.isArray(e) && e.length >= 7).map((e) => [oneOf(e[0], KK, "mount"), oneOf(e[1], ZK, "fs"), oneOf(e[2], PK, "crop"), oneOf(e[3], ["bool", "wsum"], "bool"),
        num(e[4], 0, 90, 6), num(e[5], 0, 1, 0.5), num(e[6], 0, 100, 0)]);
      st.zon = Math.round(num(s.zon, 0, 1e5, 0)); st.cx = Math.round(num(s.cx, 0, 1e5, 0)); st.q = Math.round(num(s.q, 0, 1e5, 0)); st.seen = arr(s.seen,
        12).filter((v) => typeof v === "string" && /^[a-z]+\|[a-z]+$/.test(v));
      if (sd !== st.seed) { st.seed = sd; build(); } else { calcSuit(); paint(); }
    },
    dispose() { txs.forEach((t) => t.dispose()); DC.clear(); },
  };
};

/* ======================= moist — TDR-ийн цэгийн хэмжилт → IDW, энгийн кригинг, хөндлөн шалгалт ======================= */
M.moist = (X, K, B, G) => {
  const P = X.p, SM = K.small, GW = 65, CELL = 8, NV = 25, DT = 0.11;
  const KN = { valley: "Голын хөндийн налуу", hill: "Толгодот талбай", basin: "Хотгор" }, KK = Object.keys(KN);
  const DS = { grid: "Тогтмол тор", rand: "Санамсаргүй", strat: "Давхраажсан санамсаргүй", trans: "Огтлолын 3 шугам" }, DK = Object.keys(DS);
  const SHW = { est: "Тооцоолсон чийг", var: "Кригингийн дисперс", err: "Алдаа (жишигтэй харьцуулсан)", ref: "Жишиг зураг (нягт судалгаа)", twi: "Нойтон байдлын индекс (TWI)" }, SK = Object.keys(SHW);
  const STOP = ["#c8a46a", "#e9d8a6", "#94d2bd", "#0a9396", "#005f73"].map(h2r), ML = (v) => { const t = clamp((v - 6) / 38, 0, 1) * 4, k = Math.min(3, Math.floor(t)); return mix(STOP[k], STOP[k + 1], t - k); };
  const st = { seed: seed0(), mk: 0, run: 0, acc: 0, val: 0, log: [], fit: 0, idwP: [], built: 0 };
  let g = null, H = null, TR = null, pts = [], vp = [], EST = null, KV = null, cvI = null, cvK = null, vr = NaN, EV = [], T0 = null, zmn = 0, zrg = 1, tws = null, kok = true;
  const gau = (...t) => { const h1 = hash(st.seed, ...t), u = ((h1 % 100003) + 0.5) / 100003, v = (((h1 >>> 7) % 99991) + 0.5) / 99991; return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); };
  /* ---- талбай, жишиг чийг ---- */
  function field() {
    g = dem(st.seed, P.kind, GW, CELL, { relief: 26, base: 1240 }); H = hydro(g); const N = GW * GW, tw = gstats(H.twi), s0 = gstats(g), NZ = noise(hash(st.seed, "th")); zmn = s0.min; zrg = (s0.max - s0.min) || 1;
    TR = grid(GW, GW, 0, CELL); tws = tw;
    for (let j = 0, k = 0; j < GW; j++) for (let i = 0; i < GW; i++, k++) { const t = clamp((H.twi.a[k] - tw.mean) / (tw.sd || 1), -2.5, 3), e = (g.a[k] - s0.min) / zrg, a = H.A.a[k], nr = a < 0 ? 0 : Math.cos(a * D2R);
      TR.a[k] = clamp(23 + 5 * t - 5 * (e - 0.5) + 14 * nr * Math.sin(H.S.a[k] * D2R) + 8 * NZ.fbm(i / (GW - 1) * 3.6, j / (GW - 1) * 3.6, { oct: 4 }), 6, 46); }
  }
  function design() {
    const n = +P.n, R = rx(hash(st.seed, DK.indexOf(P.des) + 1, n)), lo = 3, span = GW - 7, out = [];
    if (P.des === "trans") { const per = Math.ceil(n / 3); for (let l = 0; l < 3 && out.length < n; l++) for (let q = 0; q < per && out.length < n; q++) out.push({ x: lo + span * (q + 0.5) / per,
      y: lo + span * (0.18 + 0.32 * l) }); }
    else if (P.des === "rand") for (let q = 0; q < n; q++) out.push({ x: lo + span * R(), y: lo + span * R() });
    else { const cx = Math.ceil(Math.sqrt(n)), cy = Math.ceil(n / cx); for (let b = 0; b < cy; b++) for (let a = 0; a < cx && out.length < n; a++) {
      const ox = P.des === "strat" ? R() : 0.5, oy = P.des === "strat" ? R() : 0.5; out.push({ x: lo + span * (a + ox) / cx, y: lo + span * (b + oy) / cy }); } }
    pts = out.map((p, q) => ({ x: p.x, y: p.y, v: +(GK.bil(TR, p.x, p.y) + 0.8 * gau(1, q, Math.round(p.x * 100), Math.round(p.y * 100)) + 1.0 * gau(2, q, st.acc)).toFixed(2) }));
    const R2 = rx(hash(st.seed, 99)); vp = Array.from({ length: NV }, (_, q) => { const x = lo + span * R2(), y = lo + span * R2(); return { x, y, v: +(GK.bil(TR, x, y) + 0.8 * gau(3, q) + 1.0 * gau(4, q)).toFixed(2) };
      });
  }
  const data = () => pts.slice(0, st.mk);
  /* ---- вариограмм, кригинг ---- */
  const sph = (h, c0, c, a) => (h <= 1e-9 ? 0 : h >= a ? c0 + c : c0 + c * (1.5 * h / a - 0.5 * (h / a) ** 3));
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) * CELL;
  function solve(A, b) { const n = b.length, M0 = A.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M0[r][c]) > Math.abs(M0[p][c])) p = r; if (Math.abs(M0[p][c]) < 1e-12) return null; [M0[c], M0[p]] = [M0[p], M0[c]];
      for (let r = 0; r < n; r++) { if (r === c) continue; const f = M0[r][c] / M0[c][c]; if (!f) continue; for (let k = c; k <= n; k++) M0[r][k] -= f * M0[c][k]; } }
    return M0.map((r, i) => r[n] / r[i]); }
  function invert(A) { const n = A.length, M0 = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, k) => (k === i ? 1 : 0))]);
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M0[r][c]) > Math.abs(M0[p][c])) p = r; if (Math.abs(M0[p][c]) < 1e-12) return null; [M0[c], M0[p]] = [M0[p], M0[c]];
      const d = M0[c][c]; for (let k = 0; k < 2 * n; k++) M0[c][k] /= d; for (let r = 0; r < n; r++) { if (r === c) continue; const f = M0[r][c]; if (!f) continue; for (let k = 0; k < 2 * n;
        k++) M0[r][k] -= f * M0[c][k]; } }
    return M0.map((r) => Float64Array.from(r.slice(n))); }
  const vm = () => [+P.nug, +P.psill, +P.rng];
  const sysOf = (D, [c0, c, a]) => { const n = D.length, A = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(1)); A[n][n] = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) A[i][j] = i === j ? 0 : sph(dist(D[i], D[j]), c0, c, a); return A; };
  function kgrid(D) {
    const n = D.length, vmod = vm(), inv = invert(sysOf(D, vmod)); if (!inv) return null; const E = grid(GW, GW, 0, CELL), V = grid(GW, GW, 0, CELL), b = new Float64Array(n + 1), q0 = { x: 0, y: 0 };
    for (let j = 0, k = 0; j < GW; j++) for (let i = 0; i < GW; i++, k++) { q0.x = i; q0.y = j; for (let s = 0; s < n; s++) b[s] = sph(dist(D[s], q0), ...vmod); b[n] = 1; let e = 0, v = 0;
      for (let r = 0; r <= n; r++) { const row = inv[r]; let l = 0; for (let s = 0; s <= n; s++) l += row[s] * b[s]; if (r < n) { e += l * D[r].v; v += l * b[r]; } else v += l; } E.a[k] = e; V.a[k] = Math.max(0, v); }
    return { E, V };
  }
  function kcv(D) { const n = D.length, err = [], vmod = vm(); for (let i = 0; i < n; i++) { const R0 = D.filter((_, q) => q !== i), A = sysOf(R0, vmod), b = R0.map((p) => sph(dist(p, D[i]), ...vmod)).concat([1]),
    l = solve(A, b);
    err.push(l ? R0.reduce((s, p, q) => s + l[q] * p.v, 0) - D[i].v : NaN); } return stats(err, D); }
  function stats(err, D) { const e = err.filter((v) => v === v), n = e.length; return { rmse: n ? Math.sqrt(e.reduce((s, v) => s + v * v, 0) / n) : NaN, me: n ? e.reduce((s, v) => s + v, 0) / n : NaN, err, D }; }
  function expVar(D) { const maxd = GW * CELL * 0.62, nb = 12, w = maxd / nb, S = new Float64Array(nb), C = new Int32Array(nb), Dd = new Float64Array(nb);
    for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) { const d = dist(D[i], D[j]); if (d >= maxd) continue; const b = Math.floor(d / w); S[b] += (D[i].v - D[j].v) ** 2; C[b]++; Dd[b] += d; }
    EV = []; for (let b = 0; b < nb; b++) if (C[b] >= 3) EV.push({ h: Dd[b] / C[b], g: S[b] / (2 * C[b]), n: C[b] }); }
  function autofit() {
    if (EV.length < 3) { X.note("Вариограмм тааруулахад ≥ 12 цэгийн хэмжилт хэрэгтэй", true); return; } let best = null;
    for (let a = 40; a <= 400; a += 10) { let sw = 0, sf = 0, sff = 0, sg = 0, sfg = 0; for (const e of EV) { const f = sph(e.h, 0, 1, a), w = e.n; sw += w; sf += w * f; sff += w * f * f; sg += w * e.g;
      sfg += w * f * e.g; }
      const det = sw * sff - sf * sf; let c0 = det ? (sg * sff - sf * sfg) / det : 0, c = det ? (sw * sfg - sf * sg) / det : 0; if (c0 < 0) { c0 = 0; c = sff ? sfg / sff : 0; } if (c < 0) { c = 0; c0 = sg / sw; }
      const sse = EV.reduce((s, e) => s + e.n * (e.g - c0 - c * sph(e.h, 0, 1, a)) ** 2, 0); if (!best || sse < best[0]) best = [sse, c0, c, a]; }
    X.setParam("nug", clamp(Math.round(best[1] * 2) / 2, 0, 20)); X.setParam("psill", clamp(Math.round(best[2]), 1, 80)); X.setParam("rng", clamp(best[3], 40, 400)); st.fit++;
    X.note(`Сферийн загвар: C₀ = ${nf(+P.nug, 1)}, C = ${nf(+P.psill, 0)}, a = ${P.rng} м`); X.step(2);
  }
  /* ---- 3D ---- */
  const bd = G.board(1024, 640, { w: 6.3, at: [4.6, 0, 1.95], title: "Хөрсний чийгийн зураг" }), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const pins = K.inst(K.ballGeo(), 64), vpin = K.inst(K.boxGeo(), NV), rods = K.inst(K.rodGeo(), 64);
  const tdr = new T.Group(); X.g.add(tdr); const body = new T.Mesh(K.boxGeo(), X.mat("#1e293b", { r: 0.5 })); body.scale.set(0.28, 0.2, 0.12); body.position.y = 0.5; tdr.add(body);
  const scr = new T.Mesh(K.boxGeo(), X.mat("#22d3ee", { e: "#22d3ee", ei: 0.6 })); scr.scale.set(0.2, 0.1, 0.01); scr.position.set(0, 0.55, 0.062); tdr.add(scr);
  const hd = K.rod(0.02, "#334155"); hd.scale.y = 0.24; hd.position.y = 0.26; tdr.add(hd);
  for (const dx of [-0.05, 0, 0.05]) { const r = K.rod(0.006, "#e5e7eb", { m: 0.8, r: 0.25 }); r.scale.y = 0.32; r.position.set(dx, -0.06, 0); tdr.add(r); }
  X.tag(body, "TDR чийг хэмжигч (3 саваат, 20 см) — эзэлхүүний чийг θ, %");
  const pos = (x, y, lift = 0) => T0.c2w(x, y, lift);
  function placePins() {
    const D = data(); for (let q = 0; q < 64; q++) { if (q >= pts.length) { pins.hide(q); rods.hide(q); continue; } const p = pts[q], w = pos(p.x, p.y, 0), m = q < D.length;
      rods.seg(q, [w.x, w.y, w.z], [w.x, w.y + (m ? 0.28 : 0.1), w.z], m ? 0.008 : 0.006); rods.color(q, m ? "#cbd5e1" : "#64748b");
      pins.set(q, w.x, w.y + (m ? 0.3 : 0.11), w.z, m ? 0.055 : 0.03); pins.color(q, m ? KIT.mixc("#c8a46a", "#005f73", clamp((p.v - 6) / 38, 0, 1)) : "#f8fafc"); }
    for (let q = 0; q < NV; q++) { if (!st.val) { vpin.hide(q); continue; } const p = vp[q], w = pos(p.x, p.y, 0); vpin.set(q, w.x, w.y, w.z, 0.09, 0.12, 0.09); vpin.color(q, "#f8fafc"); }
  }
  function placeTdr(p, dip) { const w = pos(p.x, p.y, 0); tdr.position.set(w.x, w.y + 0.16 - 0.14 * dip, w.z); }
  const shCol = (v, i, j) => { const k = j * GW + i, s = P.show;
    if (s === "ref") return ML(TR.a[k]); if (s === "twi") { const t = clamp(((H.twi.a[k] - tws.mean) / (tws.sd || 1) + 2) / 5, 0, 1); return mix([214, 196, 150], [30, 64, 175], t); }
    if (!EST) { const q = Math.round(clamp((g.a[k] - zmn) / zrg, 0, 1) * 219) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; }
    if (s === "var") return KV ? mix([255, 255, 255], [190, 18, 60], clamp(KV.a[k] / ((+P.nug + +P.psill) || 1), 0, 1)) : [226, 232, 240];
    if (s === "err") { const e = EST.a[k] - TR.a[k], t = clamp(e / 8, -1, 1); return t < 0 ? mix([247, 247, 247], [33, 102, 172], -t) : mix([247, 247, 247], [178, 24, 43], t); }
    return ML(EST.a[k]); };
  function build() {
    field(); design(); st.mk = Math.min(st.mk, pts.length);
    if (!T0) { T0 = G.terrain(g, { size: 7.9, hx: 3, at: [-3.6, 0, 0.1], color: (z, i, j) => shCol(z, i, j), tag: "Судалгааны талбай 512 × 512 м — хэмжилтийн цэгүүд" }); T0.g.updateMatrixWorld(true); }
    else T0.set(g, { rebase: true });
    analyze();
  }
  function analyze() {
    const D = data(); EST = KV = null; cvI = cvK = null; vr = NaN; kok = true;
    if (D.length >= 5) {
      expVar(D); cvI = stats(cv(D, { method: "idw", p: +P.p }).err, D); cvK = kcv(D);
      if (P.meth === "idw") EST = interp(D, GW, GW, { method: "idw", p: +P.p, cell: CELL }); else { const r = kgrid(D); if (r) { EST = r.E; KV = r.V; } else { kok = false; EST = interp(D, GW, GW, { method: "idw",
        p: +P.p, cell: CELL }); } }
      if (st.val) { let s = 0; for (const p of vp) s += (GK.bil(EST, p.x, p.y) - p.v) ** 2; vr = Math.sqrt(s / vp.length); }
    } else EV = [];
    X.plotSet(0, EV.map((e) => [+e.h.toFixed(1), +e.g.toFixed(3)])); const mx = GW * CELL * 0.62, vmod = vm(); X.plotSet(1, Array.from({ length: 31 }, (_, q) => { const h = q / 30 * mx; return [+h.toFixed(1), +sph(h,
      ...vmod).toFixed(3)]; }));
    T0.recolor((z, i, j) => shCol(z, i, j)); placePins(); board(); const w = pos(GW / 2, 0, 1.0); lbl.pos = [w.x, w.y, w.z];
    lbl.set(EST || P.show === "ref" || P.show === "twi" ? SHW[P.show] : `Өндөр — хэмжилт ${D.length}/${pts.length} (≥ 5 цэг хэрэгтэй)`);
    if (!st.run && D.length) placeTdr(D[D.length - 1], 0); else if (!D.length) placeTdr({ x: 4, y: GW - 5 }, 0);
  }
  const cvCur = () => (P.meth === "idw" ? cvI : cvK);
  function board() {
    const c = bd.ctx, W = bd.cw, Hc = bd.ch, ms = 470; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, Hc); const D = data(), cc = cvCur();
    const ttl = EST || P.show === "ref" || P.show === "twi" ? `${SHW[P.show]} — ${P.meth === "idw" ? `IDW (p = ${P.p})` : "энгийн кригинг"}, ${D.length} цэг` :
      `Өндрийн зураг — хэмжилт ${D.length}/${pts.length} цэг (зурагт ≥ 5 хэрэгтэй)`;
    KIT.tx(c, ttl, 18, 26, { s: 24, w: 800, c: "#0f172a", max: W - 36 });
    drawGrid(c, g, (v, i, j) => shCol(v, i, j), 18, 50, ms, ms, { smooth: true }); c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(18, 50, ms, ms);
    const sx = (x) => 18 + x / (GW - 1) * ms, sy = (y) => 50 + y / (GW - 1) * ms;
    c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; for (const p of pts.slice(D.length)) { c.beginPath(); c.arc(sx(p.x), sy(p.y), 4, 0, 7); c.stroke(); }
    for (const p of D) { c.beginPath(); c.arc(sx(p.x), sy(p.y), 6, 0, 7); c.fillStyle = KIT.mixc("#c8a46a", "#005f73", clamp((p.v - 6) / 38, 0, 1)); c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.stroke(); }
    if (st.val) for (const p of vp) { c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.strokeRect(sx(p.x) - 5, sy(p.y) - 5, 10, 10); }
    KIT.tx(c, "512 м", 18 + ms, 50 + ms + 18, { s: 16, a: "right", c: "#475569" }); KIT.tx(c, "● хэмжсэн  ○ төлөвлөсөн  □ хяналтын цэг", 18, 50 + ms + 18, { s: 16, c: "#475569" });
    const x0 = 510, pw = W - x0 - 12;
    if (cc && cc.err.length) { const pp = cc.D.map((p, q) => [p.v, p.v + cc.err[q]]).filter((q) => Number.isFinite(q[1]));
      KIT.plot(c, x0, 44, pw, 300, [{ pts: [[6, 6], [46, 46]], c: "#94a3b8", w: 2, dash: [6, 5] }, { pts: pp, c: P.meth === "idw" ? "#2563eb" : "#16a34a", line: false, dots: 5, n: "нэгийг хасах шалгалт" }],
        { xr: [6, 46], yr: [6, 46], s: 15, xl: "Хэмжсэн θ, %", yl: "Тооцоолсон θ, %" }); }
    else KIT.tx(c, "Хөндлөн шалгалтад ≥ 5 цэг хэмжинэ үү", x0 + 10, 180, { s: 18, c: "#64748b", max: pw });
    const bars = [[`IDW (p = ${P.p}) — LOO`, cvI?.rmse ?? 0, "#2563eb", nf(cvI?.rmse, 2)], ["Кригинг — LOO", cvK?.rmse ?? 0, "#16a34a", nf(cvK?.rmse, 2)], [`Хяналтын ${NV} цэг`, Number.isFinite(vr) ? vr : 0, "#f59e0b",
      st.val ? nf(vr, 2) : "—"]];
    KIT.tx(c, "RMSE, θ %", x0, 372, { s: 17, w: 700, c: "#334155" }); KIT.bars(c, x0, 384, pw, 120, bars, { s: 15, max: Math.max(1, ...bars.map((b) => b[1])) * 1.1 });
    legendBar(c, (v) => ML(v), 6, 46, x0, 548, pw, 18, "θ, % (эзэлхүүний)", { s: 14 }); bd.dirty();
  }
  function rec() {
    const D = data(); if (D.length < 5) { X.note("Эхлээд ≥ 5 цэгт хэмжилт хийнэ үү", true); return; } const cc = cvCur(), ms = gstats(EST).mean;
    const par = P.meth === "idw" ? `p = ${P.p}` : `C₀ ${nf(+P.nug, 1)}, C ${P.psill}, a ${P.rng} м`;
    X.row([DS[P.des], D.length, P.meth === "idw" ? "IDW" : "Кригинг", par, nf(cc?.rmse, 2), nf(cc?.me, 2), st.val ? nf(vr, 2) : "—", nf(ms, 1)]);
    st.log.push([P.des, D.length, P.meth, +P.p, +P.nug, +P.psill, +P.rng, +(cc?.rmse ?? 0).toFixed(4), +(cvI?.rmse ?? 0).toFixed(4), +(cvK?.rmse ?? 0).toFixed(4), st.val ? +vr.toFixed(4) : -1]);
    if (st.log.length > 60) st.log.shift(); if (P.meth === "idw" && !st.idwP.includes(+P.p)) st.idwP.push(+P.p); st.built++; X.step(3);
    X.note(`Бүртгэв: ${P.meth === "idw" ? "IDW" : "кригинг"} — LOO RMSE ${nf(cc?.rmse, 2)} %`);
  }
  function score() {
    const Lg = st.log, D = data(), same = (e) => e[0] + "|" + e[1], ip = new Set(Lg.filter((e) => e[2] === "idw").map((e) => e[3])), kr = Lg.filter((e) => e[2] === "krig");
    const both = Lg.find((e) => Lg.some((f) => same(f) === same(e) && f[2] !== e[2])), dsg = new Set(Lg.map(same)), vv = Lg.filter((e) => e[10] >= 0);
    const t4 = both ? ` — IDW ${nf(both[8], 2)} %, кригинг ${nf(both[9], 2)} % (${both[9] < both[8] ? "кригинг" : "IDW"} бага алдаатай)` : "";
    verdict(X, [[st.mk >= 20, `TDR-ээр ${st.mk} цэгт хэмжсэн (≥ 20)`, 15], [ip.size >= 2, `IDW-ийн зэргийг ${ip.size} утгаар харьцуулсан (≥ 2)`, 15],
      [kr.length > 0 && st.fit > 0, "Туршилтын вариограмд сферийн загвар тааруулж кригингийн зураг байгуулсан", 20], [!!both, `Ижил өгөгдөл дээр IDW ба кригингийн хөндлөн шалгалтыг (LOO) харьцуулсан${t4}`, 20],
      [dsg.size >= 2, "Түүвэрлэлтийн загвар эсвэл цэгийн тоог өөрчилж харьцуулсан", 15], [vv.length > 0, `Хараат бус ${NV} хяналтын цэгээр баталгаажуулсан`, 15]],
      `Лавлах: TDR-ийн нарийвчлал ≈ ±1–2 % θ; нугет C₀ ≈ хэмжилтийн алдаа + бичил хувьсал; хөрсний чийгийн хүрээ (range) налуу газарт ихэвчлэн 20–200 м. Одоогийн өгөгдөл: ${D.length} цэг.`);
    X.step(4);
  }
  return {
    title: "Хөрсний чийгийн орон зайн загвар: TDR хэмжилт, IDW, кригинг",
    goal: "Талбайд <b>TDR мэдрэгчээр</b> хөрсний эзэлхүүний чийгийг (θ, %) сонгосон түүвэрлэлтийн загвараар (тор, санамсаргүй, давхраажсан, огтлол) хэмжиж, <b>IDW</b> ба <b>энгийн кригинг</b>-ээр " +
      "чийгийн зураг байгуулна. Туршилтын <b>вариограмд сферийн загвар</b> тааруулж, <b>нэгийг хасах хөндлөн шалгалт</b> (LOO RMSE) ба хяналтын цэгээр аргуудын алдааг харьцуулна.",
    kit: ["TDR чийг хэмжигч (3 саваа, 20 см)", "Судалгааны талбай 512 × 512 м (8 м нүд)", "GPS-ээр цэг байршуулах (түүвэрлэлтийн 4 загвар)", "Туршилтын семивариограмм, сферийн загвар",
      "IDW (p = 1–4), энгийн кригинг", "Хөндлөн шалгалт (LOO), хяналтын 25 цэг", "Газрын зургийн самбар"],
    theory: "<b>TDR:</b> цахилгаан соронзон импульсийн саваагаар явах хугацаанаас диэлектрик нэвтрүүлэлт ε → θ (Топпын тэгшитгэл θ = −5.3·10⁻² + 2.92·10⁻²ε − 5.5·10⁻⁴ε² + 4.3·10⁻⁶ε³).<br>" +
      "<b>IDW:</b> ẑ(x₀) = Σ w<sub>i</sub>z<sub>i</sub> / Σ w<sub>i</sub>, w<sub>i</sub> = d<sub>i</sub><sup>−p</sup>. <b>Семивариограмм:</b> γ(h) = Σ (z<sub>i</sub> − z<sub>j</sub>)² / (2N(h)); " +
      "сферийн загвар γ(h) = C₀ + C·(1.5h/a − 0.5(h/a)³), h ≥ a үед C₀ + C (C₀ — нугет, C₀ + C — силл, a — хүрээ).<br>" +
      "<b>Энгийн (ordinary) кригинг:</b> Σ<sub>j</sub> λ<sub>j</sub>γ(x<sub>i</sub>, x<sub>j</sub>) + μ = γ(x<sub>i</sub>, x₀), Σ λ<sub>j</sub> = 1; дисперс σ² = Σ λ<sub>i</sub>γ(x<sub>i</sub>, x₀) + μ.<br>" +
      "<b>Хөндлөн шалгалт:</b> цэг бүрийг хасаад бусдаар нь тооцож RMSE = √(Σ e²/n), ME = Σ e/n (хазайлт). Чийг нам хөндий, хойд налуу, TWI өндөр газарт их. Талбайн өгөгдөл — сургалтын утга.",
    safety: "TDR-ийн саваа хурц — тээвэрлэхдээ хамгаалалтын тагийг хийнэ; чулуурхаг хөрсөнд хүчээр шахахгүй (саваа мурийна). Аянга цахилгаантай үед ил талбайд хэмжилт хийхгүй. " +
      "Цэг бүрийн GPS байрлал, хэмжсэн цагийг тэмдэглэж, хэмжилтийг нэг өдөр (чийгийн өөрчлөлтгүй) дуусгана.",
    steps: ["Талбай, түүвэрлэлтийн загвар, цэгийн тоог сонгож «TDR хэмжилт» — цэг бүрт чийг хэмжинэ.", "IDW-ийн зэргийг өөрчилж зураг байгуулж «Зураг бүртгэх» (LOO RMSE).",
      "Вариограммыг «Вариограмм тааруулах»-аар (эсвэл гараар) тааруулж кригингийн зураг байгуулна.", "IDW ба кригингийн алдааг харьцуулж, «Хяналтын хэмжилт»-ээр баталгаажуулна.",
      "Загвар, цэгийн тоог өөрчилж давтаад «Дүгнэлт»."],
    params: [
      { k: "kind", n: "Талбай", opts: KK.map((k) => [k, KN[k]]), v: "valley" },
      { k: "des", n: "Түүвэрлэлтийн загвар", opts: DK.map((k) => [k, DS[k]]), v: "grid" },
      { k: "n", n: "Цэгийн тоо", min: 12, max: 64, step: 4, v: 36 },
      { k: "meth", n: "Интерполяцын арга", opts: [["idw", "IDW (зайн урвуу жин)"], ["krig", "Энгийн кригинг"]], v: "idw" },
      { k: "p", n: "IDW-ийн зэрэг p", min: 1, max: 4, step: 0.5, v: 2 },
      { k: "nug", n: "Нугет C₀", u: "%²", min: 0, max: 20, step: 0.5, v: 2 },
      { k: "psill", n: "Хэсэгчилсэн силл C", u: "%²", min: 1, max: 80, step: 1, v: 30 },
      { k: "rng", n: "Хүрээ a", u: "м", min: 40, max: 400, step: 10, v: 150 },
      { k: "show", n: "Зураглал", opts: SK.map((k) => [k, SHW[k]]), v: "est" },
    ],
    actions: [{ k: "meas", n: "TDR хэмжилт", icon: "drop", pri: true }, { k: "fit", n: "Вариограмм тааруулах", icon: "zap" }, { k: "rec", n: "Зураг бүртгэх", icon: "rec" },
      { k: "val", n: "Хяналтын хэмжилт", icon: "search" }, { k: "new", n: "Шинэ талбай", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай h, м", y: "Семивариограмм γ(h), %²", type: "both", series: [{ n: "Туршилтын γ(h)", c: "#2563eb" }, { n: "Сферийн загвар", c: "#dc2626" }] },
    cols: ["Загвар", "Цэг", "Арга", "Параметр", "LOO RMSE, %", "LOO ME, %", "Хяналт RMSE, %", "Дундаж θ, %"],
    view: K.view({ w: 18, h: 8, target: [0.2, K.small ? 2.1 : 0.9, 1.0], dir: [0, 1.15, 1] }),
    reset() { st.seed = seed0(); st.mk = 0; st.run = 0; st.acc = 0; st.val = 0; st.log = []; st.fit = 0; st.idwP = []; st.built = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind") { st.mk = 0; st.run = 0; st.val = 0; build(); X.note("Шинэ талбай — дахин хэмжинэ үү"); }
      else if (k === "des" || k === "n") { st.mk = 0; st.run = 0; design(); analyze(); X.note("Түүвэрлэлт өөрчлөгдлөө — «TDR хэмжилт» дахин хийнэ үү"); }
      else { if (k === "nug" || k === "psill" || k === "rng") st.fit++; analyze(); if (k === "p") X.step(1); }
    },
    onAction(k) {
      if (k === "meas") { if (st.run) return; if (st.mk >= pts.length) { st.acc++; st.mk = 0; design(); } st.run = 1; st.t = 0; X.note(`TDR: ${pts.length} цэг (${DS[P.des].toLowerCase()})`); X.step(0); }
      else if (k === "fit") { const D = data(); if (D.length >= 5) expVar(D); autofit(); analyze(); }
      else if (k === "rec") rec();
      else if (k === "val") { if (st.mk < 5) { X.note("Эхлээд ≥ 5 цэгт хэмжилт хийнэ үү", true); return; } st.val = 1; analyze(); X.step(3); X.note(`Хяналтын ${NV} цэг: RMSE ${nf(vr, 2)} %`); }
      else if (k === "new") { st.seed = seed0(); st.mk = 0; st.run = 0; st.val = 0; build(); X.note("Шинэ талбай (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt, t) {
      dt = clamp(dt, 0, 0.05);
      if (st.run) { st.t = (st.t || 0) + dt; while (st.t >= DT && st.mk < pts.length) { st.t -= DT; st.mk++; placePins(); }
        const p = pts[Math.min(st.mk, pts.length - 1)]; placeTdr(p, Math.sin(clamp(st.t / DT, 0, 1) * Math.PI));
        if (st.mk >= pts.length) { st.run = 0; analyze(); X.note(`Хэмжилт дууслаа: ${st.mk} цэг`); } }
      scr.scale.x = 0.2 * (0.9 + 0.1 * Math.sin(t * 6));
    },
    read: () => { const D = data(), cc = cvCur(), m = D.length ? D.reduce((s, p) => s + p.v, 0) / D.length : NaN;
      return [["Хэмжсэн цэг", `${D.length} / ${pts.length}`], ["Сүүлийн TDR", D.length ? nf(D[D.length - 1].v, 1) : "—", "% θ"], ["Хэмжсэн дундаж θ", nf(m, 1), "%"],
        ["Арга", P.meth === "idw" ? `IDW p = ${P.p}` : kok ? "энгийн кригинг" : "кригинг (матриц сингуляр → IDW)"], ["LOO RMSE", nf(cc?.rmse, 2), "%"], ["LOO ME (хазайлт)", nf(cc?.me, 2), "%"],
        ["Хяналтын RMSE", st.val ? nf(vr, 2) : "—", st.val ? "%" : ""], ["Силл C₀ + C", nf(+P.nug + +P.psill, 1), "%²"]]; },
    busy: () => !!st.run,
    snap: () => pack({ seed: st.seed, mk: st.mk, run: st.run, acc: st.acc, val: st.val, log: st.log, fit: st.fit, idwP: st.idwP, built: st.built }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.acc = Math.round(num(s.acc, 0, 1e5, 0)); st.val = s.val ? 1 : 0; st.run = s.run ? 1 : 0; st.t = 0;
      st.log = arr(s.log, 60).filter((e) => Array.isArray(e) && e.length >= 11).map((e) => [oneOf(e[0], DK, "grid"), num(e[1], 0, 64, 0), oneOf(e[2], ["idw", "krig"], "idw"), num(e[3], 0, 10, 2),
        num(e[4], 0, 100, 0), num(e[5], 0, 200, 0), num(e[6], 0, 1000, 0), num(e[7], 0, 100, 0), num(e[8], 0, 100, 0), num(e[9], 0, 100, 0), num(e[10], -1, 100, -1)]);
      st.fit = Math.round(num(s.fit, 0, 1e6, 0)); st.built = Math.round(num(s.built, 0, 1e6, 0)); st.idwP = arr(s.idwP, 8).map((v) => num(v, 0, 10, 2));
      st.mk = Math.round(num(s.mk, 0, 64, 0)); build(); st.mk = Math.min(Math.round(num(s.mk, 0, 64, 0)), pts.length); analyze();
    },
    dispose() { DC.clear(); },
  };
};

GK.engine("gslc", M);
})();
