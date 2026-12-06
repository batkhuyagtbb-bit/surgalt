/* surgalt.mn — лабораторийн хөдөлгүүрүүд (биологи, анагаах, орчин): гель электрофорез (gel), бодит хугацааны PCR (pcr),
   Петрийн аяга / бичил биетэн (petri), олон параметрийн хэмжигч (probe).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд; жишиг загвар — lab-sim-chem.js (titr). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= нийтлэг туслахууд ======================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sig = (x) => 1 / (1 + Math.exp(-x));
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, "0")).join(""); };
const rgba = (h, a) => { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; };
const smooth = (k) => k * k * (3 - 2 * k);
const newSeed = () => (Math.random() * 2147483646 + 1) | 0;
// mulberry32 — давтагдах санамсаргүй тоо (хамтрагчид seed-ээр ижил дээж үүсгэнэ)
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gaussR = (R) => { let u = 0; while (!u) u = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * R()); };
function poisson(R, lam) { if (lam <= 0) return 0; if (lam > 50) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gaussR(R))); const e = Math.exp(-lam); let k = 0, p = R(); while (p > e) { k++; p *= R(); } return k; }
function erf(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); }
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
const f0 = (v, d = 0) => (+v).toFixed(d);
const sci = (v, d = 2) => { if (!(v > 0)) return "0"; const e = Math.floor(Math.log10(v)), m = v / 10 ** e; return `${m.toFixed(d)}·10${String(e).split("").map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c] || "⁻").join("")}`; };
const sup = (n) => String(n).split("").map((c) => c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c]).join("");
const cv2d = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const FONT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
// canvas текстуртэй хавтгай (гэрэлд үл хамаарах) — X.text-ийн оронд өөрчлөгддөг зураг
function cvPlane(X, w, h, W, H, o = {}) {
  const T = X.T, [cv, ctx] = cv2d(W, H), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), o.lit ? new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.6, transparent: !!o.tr }) : new T.MeshBasicMaterial({ map: tex, transparent: o.tr !== false, toneMapped: false, depthWrite: !o.tr }));
  if (!o.lit) mesh.renderOrder = o.ro ?? 3;
  return { mesh, cv, ctx, W, H, tex, refresh() { tex.needsUpdate = true; } };
}
// обьектыг цэгүүдээр дараалуулан зөөх (ease)
function mover(o) {
  const q = []; let c = null, t = 0; const f = [0, 0, 0];
  const M = {
    go(p, d = 0.4, cb) { q.push([p, d, cb]); return M; },
    wait(d, cb) { q.push([null, d, cb]); return M; },
    stop() { q.length = 0; c = null; return M; },
    get busy() { return !!c || q.length > 0; },
    upd(dt) {
      if (!c) { c = q.shift(); if (!c) return; t = 0; f[0] = o.position.x; f[1] = o.position.y; f[2] = o.position.z; }
      t += dt; const k = Math.min(1, t / Math.max(1e-3, c[1])), e = smooth(k);
      if (c[0]) o.position.set(lerp(f[0], c[0][0], e), lerp(f[1], c[0][1], e), lerp(f[2], c[0][2], e));
      if (k >= 1) { const cb = c[2]; c = null; if (cb) cb(); }
    },
  };
  return M;
}
// микропипетк (үзүүр нь бүлгийн эх цэгт)
function pipette(X, color = "#2563eb") {
  const g = new X.T.Group();
  g.add(X.cyl(0.035, 0.008, 0.46, "#f8fafc", { op: 0.8, seg: 12 }));
  const sh = X.cyl(0.03, 0.045, 0.55, "#cbd5e1", { m: 0.3, r: 0.35, seg: 14 }); sh.position.y = 0.44; g.add(sh);
  const body = X.cyl(0.115, 0.085, 1.25, "#f1f5f9", { seg: 18, r: 0.4 }); body.position.y = 0.96; g.add(body);
  const grip = X.cyl(0.1, 0.12, 0.34, color, { seg: 18, r: 0.45 }); grip.position.y = 2.18; g.add(grip);
  const pl = X.cyl(0.055, 0.055, 0.26, color, { seg: 12 }); pl.position.y = 2.52; g.add(pl);
  return { g, press(v) { pl.position.y = 2.52 - 0.14 * clamp(v, 0, 1); } };
}
// дээжийн бичил хуруу шил (эппендорф)
const microtube = (X, c = "#e0f2fe") => X.lathe([[0, 0], [0.035, 0.02], [0.1, 0.3], [0.115, 0.72], [0.13, 0.75]], c, { op: 0.78, seg: 16 });
// шугаман электрод дагуух бөмбөлөг (InstancedMesh)
function lineBub(X, x0, x1, y0, y1, z, n = 40, size = 0.02) {
  const T = X.T, im = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), X.mat("#ffffff", { op: 0.7, r: 0.1 }), n);
  im.renderOrder = 4; X.g.add(im);
  const P = Array.from({ length: n }, () => [0, -9, 0, 0]), m4 = new T.Matrix4(), Z = new T.Matrix4().makeScale(0, 0, 0); let rate = 0;
  for (let i = 0; i < n; i++) im.setMatrixAt(i, Z);
  return { set(v) { rate = v; }, upd(dt) {
    if (!rate && P.every((p) => p[1] < -5)) return;
    for (let i = 0; i < n; i++) { const p = P[i];
      if (p[1] < -5) { if (i < n * rate && Math.random() < dt * 5) { p[0] = x0 + Math.random() * (x1 - x0); p[1] = y0; p[2] = z + (Math.random() - 0.5) * 0.05; p[3] = 0.35 + Math.random() * 0.45; } }
      else { p[1] += p[3] * dt; if (p[1] > y1) p[1] = -9; }
      if (p[1] < -5) im.setMatrixAt(i, Z); else { const s = size * (0.6 + 0.8 * ((i * 0.618) % 1)); m4.makeScale(s, s, s); m4.setPosition(p[0], p[1], p[2]); im.setMatrixAt(i, m4); } }
    im.instanceMatrix.needsUpdate = true; } };
}
// монитор/дэлгэц дээрх жижиг график (тэнхлэг, сүлжээ)
function axes(c, x, y, w, h, o) {
  c.save(); c.strokeStyle = o.grid || "rgba(148,163,184,.25)"; c.lineWidth = 1; c.fillStyle = o.fg || "#cbd5e1"; c.font = FONT(o.fs || 22, 600);
  const nx = o.nx || 5, ny = o.ny || 4;
  for (let i = 0; i <= nx; i++) { const xx = x + w * i / nx; c.beginPath(); c.moveTo(xx, y); c.lineTo(xx, y + h); c.stroke(); if (o.xl) { c.textAlign = "center"; c.fillText(o.xl(i / nx), xx, y + h + (o.fs || 22) * 1.1); } }
  for (let i = 0; i <= ny; i++) { const yy = y + h - h * i / ny; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); if (o.yl) { c.textAlign = "right"; c.fillText(o.yl(i / ny), x - 8, yy + 7); } }
  c.strokeStyle = o.ax || "#94a3b8"; c.strokeRect(x, y, w, h);
  c.textAlign = "center"; c.fillStyle = o.fg || "#cbd5e1"; c.font = FONT((o.fs || 22) + 2, 700);
  if (o.xt) c.fillText(o.xt, x + w / 2, y + h + (o.fs || 22) * 2.3);
  if (o.yt) { c.save(); c.translate(x - (o.fs || 22) * 2.6, y + h / 2); c.rotate(-Math.PI / 2); c.fillText(o.yt, 0, 0); c.restore(); }
  c.restore();
}

/* ======================= gel — гель электрофорез ======================= */
L.sim("gel", (X, mode, sub) => {
  const T = X.T, M = sub === "methyl" ? "methyl" : ({ dna: 1, digest: 1, sds: 1, crispr: 1, finger: 1 }[mode] ? mode : "dna"), SDS = M === "sds";
  const TITLE = { dna: "ДНХ-ийн агароз гель электрофорез", digest: "Хязгаарлагч фермент: плазмидын зураглал", methyl: "ДНХ-ийн метилжилт: HpaII / MspI задлал", sds: "SDS-PAGE: рекомбинант уургийн индукц", crispr: "CRISPR засварын шалгалт (T7E1)", finger: "ДНХ хээ: VNTR / RFLP харьцуулалт" }[M];
  let seed = newSeed();

  /* ---- өгөгдөл ---- */
  const LAD = {
    k1: [[10000, 30], [8000, 30], [6000, 70], [5000, 30], [4000, 30], [3000, 70], [2000, 25], [1500, 25], [1000, 60], [750, 25], [500, 25], [250, 25]],
    b100: [[1500, 40], [1000, 60], [900, 20], [800, 20], [700, 20], [600, 20], [500, 60], [400, 20], [300, 20], [200, 20], [100, 20]],
    kda: [[250, 0.5], [150, 0.5], [100, 0.5], [75, 1.1], [50, 0.5], [37, 0.5], [25, 1.1], [20, 0.5], [15, 0.5], [10, 0.5]],
  };
  const PL = { len: 5000, s: { E: [200, 1900], H: [1100], B: [2700, 4300] }, nm: { E: "EcoRI", H: "HindIII", B: "BamHI" }, c: { E: "#e11d48", H: "#2563eb", B: "#16a34a" } };
  const PAIR = { EH: "EcoRI + HindIII", EB: "EcoRI + BamHI", HB: "HindIII + BamHI", EHB: "EcoRI + HindIII + BamHI" };
  const LOC = {
    d1s80: { n: "D1S80 (VNTR, 16 bp давталт)", sz: (k) => 145 + 16 * k, al: [[17, .04], [18, .24], [20, .03], [21, .05], [22, .05], [24, .32], [25, .06], [26, .03], [28, .06], [29, .05], [31, .07]], lad: "b100" },
    d17s5: { n: "D17S5 (VNTR, 70 bp давталт)", sz: (k) => 140 + 70 * k, al: [[3, .12], [4, .18], [5, .14], [6, .09], [7, .08], [8, .07], [9, .08], [10, .09], [11, .08], [12, .07]], lad: "b100" },
    d2s44: { n: "D2S44 (RFLP, HaeIII)", sz: (k) => k, al: [[1250, .06], [1600, .08], [2050, .12], [2600, .14], [3100, .13], [3700, .12], [4400, .12], [5300, .09], [6400, .08], [7800, .06]], lad: "k1" },
  };
  const GR = { g1: { n: "gRNA-1 (экзон 2)", c: 230, f: 0.38, s: "GACCTGAAGTCCATCGTGAA" }, g2: { n: "gRNA-2 (экзон 3)", c: 305, f: 0.12, s: "TTGCAGGATCCGTACCTCAG" }, g3: { n: "gRNA-3 (оновчилсон)", c: 180, f: 0.62, s: "CGGTACAGCTTGAACTCGAT" } };
  const AMP = 650;
  const PROT = { gfp: ["GFP-His₆", 28.0, 0.8], gst: ["GST", 26.0, 0.85], mbp: ["MBP (мальтоз холбогч)", 42.5, 0.9], bgal: ["β-галактозидаза", 116.3, 0.55] };
  // E. coli-ийн үндсэн уургууд (тогтмол seed) — нийт лизатын «арын» зурвас
  const BG = (() => { const R = rng(7); return Array.from({ length: 30 }, () => [+(12 * Math.pow(200 / 12, R())).toFixed(1), 0.08 + 0.35 * R() ** 2]); })();

  /* ---- параметр ---- */
  const params = [];
  if (M === "dna") params.push({ k: "agar", n: "Агароз", u: "%", min: 0.7, max: 3, step: 0.1, v: 1.0 }, { k: "V", n: "Хүчдэл", u: "В", min: 50, max: 150, step: 10, v: 100 }, { k: "tmr", n: "Таймер", u: "мин", min: 10, max: 90, step: 5, v: 45 }, { k: "lad", n: "Маркер (шат)", opts: [["k1", "1 кб шат (250–10 000 bp)"], ["b100", "100 bp шат (100–1500 bp)"]], v: "k1" });
  if (M === "digest") params.push({ k: "pair", n: "Хос задлал (6-р зам)", opts: Object.entries(PAIR), v: "EB" }, { k: "tdig", n: "Задлах хугацаа, 37 °C", u: "мин", min: 5, max: 60, step: 5, v: 60 }, { k: "agar", n: "Агароз", u: "%", min: 0.7, max: 1.5, step: 0.1, v: 0.8 }, { k: "V", n: "Хүчдэл", u: "В", min: 50, max: 150, step: 10, v: 100 });
  if (M === "methyl") params.push({ k: "mT", n: "Хавдрын эдийн CpG метилжилт (жинхэнэ)", u: "%", min: 10, max: 90, step: 5, v: 40 }, { k: "agar", n: "Агароз", u: "%", min: 0.6, max: 1.2, step: 0.1, v: 0.8 }, { k: "V", n: "Хүчдэл", u: "В", min: 50, max: 150, step: 10, v: 90 });
  if (M === "crispr") params.push({ k: "grna", n: "Гид РНХ", opts: Object.entries(GR).map(([k, g]) => [k, g.n]), v: "g1" }, { k: "t7", n: "T7E1 задлах хугацаа", u: "мин", min: 5, max: 40, step: 5, v: 20 }, { k: "agar", n: "Агароз", u: "%", min: 1, max: 3, step: 0.1, v: 2.0 }, { k: "V", n: "Хүчдэл", u: "В", min: 50, max: 150, step: 10, v: 110 });
  if (M === "finger") params.push({ k: "case", n: "Тохиолдол", opts: [["pat", "Эцэг тогтоох"], ["for", "Криминалистик (хэргийн газар)"]], v: "pat" }, { k: "loc", n: "Локус", opts: Object.entries(LOC).map(([k, l]) => [k, l.n]), v: "d1s80" }, { k: "agar", n: "Агароз", u: "%", min: 0.8, max: 3, step: 0.1, v: 2.0 }, { k: "V", n: "Хүчдэл", u: "В", min: 50, max: 150, step: 10, v: 100 });
  if (SDS) params.push({ k: "prot", n: "Рекомбинант уураг (pET вектор)", opts: Object.entries(PROT).map(([k, p]) => [k, `${p[0]}`]), v: "gfp" }, { k: "iptg", n: "IPTG", u: "мМ", min: 0, max: 1, step: 0.05, v: 0.5 }, { k: "tind", n: "Индукцийн хугацаа", u: "ц", min: 0, max: 5, step: 0.5, v: 3 }, { k: "acr", n: "Акриламид", opts: [["8", "8 %"], ["10", "10 %"], ["12", "12 %"], ["15", "15 %"]], v: "12" });
  const P0 = Object.fromEntries(params.map((p) => [p.k, p.v]));
  const pv = (k) => X.p[k] ?? P0[k];

  /* ---- генотип (finger) ---- */
  let G = null;
  function genos() {
    const R = rng(seed ^ 0x51ed), pick = (al) => { let r = R(), s = 0; for (const [k, f] of al) { s += f; if (r <= s) return k; } return al[al.length - 1][0]; };
    const gt = (loc) => [pick(LOC[loc].al), pick(LOC[loc].al)].sort((a, b) => a - b);
    const per = (n) => Array.from({ length: n }, () => Object.fromEntries(Object.keys(LOC).map((l) => [l, gt(l)])));
    const pat = { mo: per(1)[0], fa: per(1)[0], al: per(3), tf: Math.floor(R() * 3) };
    pat.ch = Object.fromEntries(Object.keys(LOC).map((l) => [l, [pat.mo[l][R() < 0.5 ? 0 : 1], pat.fa[l][R() < 0.5 ? 0 : 1]].sort((a, b) => a - b)]));
    pat.al[pat.tf] = pat.fa;
    const shares = (f, l) => { const c = pat.ch[l], m = pat.mo[l]; const obl = c.filter((a) => !m.includes(a)); return obl.length ? obl.every((a) => f[l].includes(a)) : c.some((a) => f[l].includes(a)); };
    pat.al.forEach((f, i) => { if (i === pat.tf) return; let guard = 0; while (Object.keys(LOC).every((l) => shares(f, l)) && guard++ < 20) f.d1s80 = gt("d1s80"); });
    const fo = { vi: per(1)[0], su: per(3), k: Math.floor(R() * 3) }; fo.cs = fo.su[fo.k];
    return { pat, fo, shares };
  }

  /* ---- замууд ---- */
  let lanes = [], nl = 0, digP = 1;
  function digest(keys, p, mass = 300) {
    const sites = [].concat(...keys.map((k) => PL.s[k])).sort((a, b) => a - b), n = sites.length, out = new Map(); let sc = 0;
    const add = (Lb, m) => out.set(Lb, (out.get(Lb) || 0) + m);
    for (let mask = 0; mask < 1 << n; mask++) {
      let pr = 1; const cut = [];
      for (let i = 0; i < n; i++) { if (mask >> i & 1) { pr *= p; cut.push(sites[i]); } else pr *= 1 - p; }
      if (pr < 1e-4) continue;
      if (!cut.length) { sc += pr; continue; }
      if (cut.length === 1) { add(PL.len, pr * mass); continue; }
      for (let i = 0; i < cut.length; i++) { const Lb = i < cut.length - 1 ? cut[i + 1] - cut[i] : PL.len - cut[i] + cut[0]; add(Lb, pr * mass * Lb / PL.len); }
    }
    const b = [...out].map(([Lb, m]) => [Lb, m]);
    if (sc > 1e-3) b.push([PL.len * 0.62, sc * mass * 0.7, "sc"], [PL.len * 1.9, sc * mass * 0.3, "oc"]);
    return b;
  }
  function build() {
    const R = rng(seed);
    if (M === "dna") {
      const u1 = Math.round(350 * Math.pow(8, R()) / 10) * 10, u2 = Math.round(150 * Math.pow(8, R()) / 10) * 10;
      lanes = [{ n: "M", lad: true, b: LAD[pv("lad")] }, { n: "А", t: "PCR бүтээгдэхүүн А", b: [[u1, 80], [48, 5, "pd"]], key: u1 }, { n: "Б", t: "PCR бүтээгдэхүүн Б", b: [[u2, 60], [48, 4, "pd"]], key: u2 },
        { n: "П", t: "Плазмид pUC19 (тайраагүй)", b: [[2686 * 0.62, 70, "sc"], [2686 * 1.9, 25, "oc"]], plas: true }, { n: "−", t: "Сөрөг хяналт (NTC)", b: [[48, 8, "pd"]] }];
    } else if (M === "digest") {
      digP = 1 - Math.exp(-pv("tdig") / 7);
      lanes = [{ n: "M", lad: true, b: LAD.k1 }, { n: "0", t: "Тайраагүй плазмид", b: digest([], digP) }, { n: "E", t: "EcoRI", b: digest(["E"], digP), keys: ["E"] }, { n: "H", t: "HindIII", b: digest(["H"], digP), keys: ["H"] }, { n: "B", t: "BamHI", b: digest(["B"], digP), keys: ["B"] }, { n: "2×", t: PAIR[pv("pair")], b: digest(pv("pair").split(""), digP), keys: pv("pair").split("") }];
    } else if (M === "methyl") {
      const mN = 0.8, mT = pv("mT") / 100, l0 = 1350;
      lanes = [{ n: "M", lad: true, b: LAD.k1 }, { n: "Х0", t: "Хэвийн эд — тайраагүй", b: [[30000, 850]], sm: { lam: 9000, tot: 150 } }, { n: "Х-Hp", t: "Хэвийн эд — HpaII", sm: { lam: l0 / (1 - mN), tot: 1000 }, b: [], m: mN }, { n: "Х-Ms", t: "Хэвийн эд — MspI", sm: { lam: l0, tot: 1000 }, b: [] },
        { n: "Т0", t: "Хавдрын эд — тайраагүй", b: [[30000, 850]], sm: { lam: 9000, tot: 150 } }, { n: "Т-Hp", t: "Хавдрын эд — HpaII", sm: { lam: l0 / (1 - mT), tot: 1000 }, b: [], m: mT }, { n: "Т-Ms", t: "Хавдрын эд — MspI", sm: { lam: l0, tot: 1000 }, b: [] }];
    } else if (M === "crispr") {
      const g = GR[pv("grna")], f = clamp(g.f + gaussR(R) * 0.025, 0.02, 0.95), eps = 1 - Math.exp(-pv("t7") / 9), fc = eps * (1 - (1 - f) ** 2), a = g.c, b = AMP - g.c;
      const cl = (x) => [[AMP, 200 * (1 - x)], [Math.max(a, b), 200 * x * Math.max(a, b) / AMP], [Math.min(a, b), 200 * x * Math.min(a, b) / AMP]];
      lanes = [{ n: "M", lad: true, b: LAD.b100 }, { n: "WT−", t: "Засаагүй эс, −T7E1", b: [[AMP, 200]] }, { n: "WT+", t: "Засаагүй эс, +T7E1", b: cl(0.02 * eps) }, { n: "g−", t: `${g.n}, −T7E1`, b: [[AMP, 200]] }, { n: "g+", t: `${g.n}, +T7E1`, b: cl(fc), f, fc, eps }];
    } else if (M === "finger") {
      G = G || genos(); const loc = LOC[pv("loc")], lk = pv("loc"), al = (gt) => (gt[0] === gt[1] ? [[loc.sz(gt[0]), 80]] : gt.map((k) => [loc.sz(k), 40]));
      if (pv("case") === "pat") { const p = G.pat; lanes = [{ n: "M", lad: true, b: LAD[loc.lad] }, { n: "Эх", t: "Эх", b: al(p.mo[lk]), g: p.mo[lk] }, { n: "Хүү", t: "Хүүхэд", b: al(p.ch[lk]), g: p.ch[lk] }, ...p.al.map((f, i) => ({ n: "Э" + (i + 1), t: `Эцэг байж болзошгүй ${i + 1}`, b: al(f[lk]), g: f[lk] }))]; }
      else { const p = G.fo; lanes = [{ n: "M", lad: true, b: LAD[loc.lad] }, { n: "ХГ", t: "Хэргийн газрын дээж", b: al(p.cs[lk]), g: p.cs[lk] }, { n: "Хох", t: "Хохирогч", b: al(p.vi[lk]), g: p.vi[lk] }, ...p.su.map((s, i) => ({ n: "С" + (i + 1), t: `Сэжигтэн ${i + 1}`, b: al(s[lk]), g: s[lk] }))]; }
    } else if (SDS) {
      const pr = PROT[pv("prot")], ip = +pv("iptg"), tI = +pv("tind"), ex = 0.3 * (ip / (ip + 0.06)) * (1 - Math.exp(-tI / 1.4)) + 0.004, tot = 10, sol = pr[2];
      const bg = (k = 1) => BG.map(([m, w]) => [m, w * k]);
      lanes = [{ n: "M", lad: true, b: LAD.kda }, { n: "−I", t: "Индукцлээгүй (−IPTG)", b: [...bg(), [pr[1], tot * 0.004]], rec: tot * 0.004 }, { n: "+I", t: `+IPTG ${ip.toFixed(2)} мМ, ${tI} ц`, b: [...bg(1 - ex), [pr[1], tot * ex]], rec: tot * ex },
        { n: "Ууд", t: "Уусдаг фракц", b: [...bg(0.85 * (1 - ex)), [pr[1], tot * ex * sol]], rec: tot * ex * sol }, { n: "Тун", t: "Тунадас (inclusion body)", b: [...BG.slice(0, 6).map(([m, w]) => [m, w * 0.4]), [pr[1], tot * ex * (1 - sol)]], rec: tot * ex * (1 - sol) },
        { n: "Ni", t: "Ni-NTA цэвэршүүлсэн", b: [[pr[1], Math.min(4, tot * ex * sol * 0.9)], [21, 0.12], [74, 0.08]], rec: Math.min(4, tot * ex * sol * 0.9) }];
    }
    nl = lanes.length;
    lanes.forEach((ln) => { ln.nz = ln.b.map(() => gaussR(R) * 0.018); });
  }

  /* ---- нүүдлийн загвар ---- */
  const agar = () => +pv("agar") || 1, acr = () => +pv("acr") || 12;
  // «зөөлөн налуу»: шугаман мужид lg(L) ба зай шугаман, хоёр захдаа (их ба бага хэмжээ) муруйна
  const sp8 = (x) => Math.log1p(Math.exp(8 * x)) / 8, ramp = (u) => sp8(u) - sp8(u - 1);
  const uD = (Lb) => 0.5 - 0.6 * (Math.log10(Lb) - Math.log10(2200 * Math.pow(agar(), -1.9)));
  const uP = (kda) => 0.5 - 0.85 * (Math.log10(kda) - Math.log10(40 * Math.pow(12 / acr(), 2.6)));
  const mob = (Lb) => 0.04 + 0.95 * ramp(uD(Lb));
  const rf = (kda) => 0.03 + 0.95 * ramp(uP(kda));
  let P = 0, F = 0, tRun = 0, running = false;
  const smile = () => SDS ? 0 : Math.max(0, (pv("V") / 15 - 7) / 7) * 0.08;
  const pos = (Lb, i) => SDS ? rf(Lb) * F : P * mob(Lb) * (1 + smile() * (1 - ((i + 1) / (nl + 1) * 2 - 1) ** 2));
  const dyeBPB = () => P * mob(380 / agar()), dyeXC = () => P * mob(4000 / Math.pow(agar(), 1.1));

  /* ---- 3D ---- */
  const TX = -0.4, TZ = 0.3, UX = 3.7, UZ = 0.15, GWd = SDS ? 1.6 : 1.75, GLd = SDS ? 1.44 : 2.0;
  const GW = SDS ? 512 : 448, GH = SDS ? 460 : 512, PX = 64, WY = (SDS ? 0.2 : 0.55) * PX, WD = (SDS ? 0.7 : 0.25) * PX, Y0 = (SDS ? 1.2 : 0.8) * PX, GLEN = SDS ? 6.0 : 7.2;
  const psu = X.device({ w: 2.3, h: 1.4, d: 1.8, color: "#e9edf3", label: "Тэжээлийн блок", screen: { w: 1.75, h: 0.56, y: 0.98, px: 360 }, knobs: [[-0.75, 0.42], [0.75, 0.42]] });
  X.add(psu.g, -5.0, 0, -0.9);
  X.tag(psu.g, "Тэжээлийн блок — дарж асаах/унтраах", () => act("run"));
  [["#111827", -5.42], ["#dc2626", -4.58]].map(([c, x]) => { const j = X.add(X.cyl(0.07, 0.07, 0.12, c, { r: 0.4 }), x, 0.32, 0.0); j.rotation.x = Math.PI / 2; });
  const led = X.add(X.sphere(0.06, "#334155"), -5.0, 0.3, 0.02);
  let bubC = null, bubA = null, tray = null, stainMat = null;
  if (!SDS) {
    X.tag(X.add(X.box(2.5, 0.95, 3.6, X.glass()), TX, 0, TZ), "Хэвтээ электрофорезийн сав");
    X.tag(X.add(X.box(2.4, 0.62, 3.5, "#bfdbfe", { op: 0.26 }), TX, 0.02, TZ), "1× TAE буфер (Трис-ацетат-ЭДТА)");
    X.add(X.box(2.0, 0.26, 2.3, "#94a3b8", { op: 0.5 }), TX, 0.02, TZ);
    for (const s of [-1, 1]) { const e = X.add(X.cyl(0.014, 0.014, 2.3, "#f1f5f9", { m: 1, r: 0.15, seg: 8 }), TX - 1.15, 0.1, TZ + s * 1.68); e.rotation.z = -Math.PI / 2; }
    X.tag(X.add(X.cyl(0.07, 0.07, 0.22, "#111827"), TX + 0.95, 0.95, TZ - 1.72), "Катод (−) — нүхнүүд энэ талд");
    X.tag(X.add(X.cyl(0.07, 0.07, 0.22, "#dc2626"), TX + 0.95, 0.95, TZ + 1.72), "Анод (+) — ДНХ энэ рүү явна");
    X.wire([-5.42, 0.32, 0.12], [TX + 0.95, 1.16, TZ - 1.72], "#111827", { sag: 0.25 });
    X.wire([-4.58, 0.32, 0.12], [TX + 0.95, 1.16, TZ + 1.72], "#dc2626", { sag: 0.25 });
    bubC = lineBub(X, TX - 1.1, TX + 1.1, 0.12, 0.62, TZ - 1.68, 44); bubA = lineBub(X, TX - 1.1, TX + 1.1, 0.12, 0.62, TZ + 1.68, 22);
  } else {
    X.tag(X.add(X.box(2.1, 1.95, 1.3, X.glass()), TX, 0, TZ), "Босоо электрофорезийн сав (Трис-глицин-SDS буфер)");
    X.add(X.box(2.0, 1.55, 1.2, "#dbeafe", { op: 0.26 }), TX, 0.02, TZ);
    X.tag(X.add(X.box(1.95, 1.7, 0.1, "#16a34a", { r: 0.5 }), TX, 0.1, TZ - 0.12), "Электродын блок");
    X.add(X.box(1.75, 1.62, 0.03, X.glass()), TX, 0.26, TZ + 0.1);
    X.add(X.box(2.2, 0.1, 1.42, "#e5e7eb", { op: 0.55 }), TX, 1.95, TZ);
    X.tag(X.add(X.cyl(0.07, 0.07, 0.24, "#111827"), TX - 0.7, 2.04, TZ), "Катод (−)"); X.tag(X.add(X.cyl(0.07, 0.07, 0.24, "#dc2626"), TX + 0.7, 2.04, TZ), "Анод (+)");
    X.wire([-5.42, 0.32, 0.12], [TX - 0.7, 2.27, TZ], "#111827", { sag: 0.4 }); X.wire([-4.58, 0.32, 0.12], [TX + 0.7, 2.27, TZ], "#dc2626", { sag: 0.6 });
    bubC = lineBub(X, TX - 0.75, TX + 0.75, 1.75, 1.92, TZ + 0.02, 30); bubA = lineBub(X, TX - 0.85, TX + 0.85, 0.08, 0.6, TZ + 0.45, 16);
  }
  // гель (канвас текстур)
  const [gelCv, gc] = cv2d(GW, GH), [tmp, tc] = cv2d(GW, GH), gtex = new T.CanvasTexture(gelCv); gtex.encoding = T.sRGBEncoding; gtex.anisotropy = 4;
  const gelG = new T.Group(); X.g.add(gelG);
  const slab = X.box(GWd, 0.07, GLd, SDS ? "#e2e8f0" : "#e0f2fe", { op: 0.42 }); slab.position.y = -0.035; gelG.add(slab);
  const gplane = new T.Mesh(new T.PlaneGeometry(GWd, GLd), new T.MeshBasicMaterial({ map: gtex, transparent: true, toneMapped: false, depthWrite: false }));
  gplane.rotation.x = -Math.PI / 2; gplane.position.y = 0.037; gplane.renderOrder = 3; gelG.add(gplane);
  X.tag(gplane, (SDS ? "Полиакриламид гель" : "Агароз гель") + " — дарж харах/буцаах", () => act("uv"));
  const PA = SDS ? { p: [TX, 0.28 + GLd / 2, TZ + 0.03], r: Math.PI / 2 } : { p: [TX, 0.33, TZ], r: 0 }, PB = { p: [UX, SDS ? 0.7 : 0.62, UZ], r: 0 };
  // транслюминатор / гэрлийн хайрцаг
  X.tag(X.add(X.rbox(3.0, 0.55, 2.7, 0.08, "#334155", { r: 0.45 }), UX, 0, UZ), SDS ? "Цагаан гэрлийн хайрцаг" : "УЯ транслюминатор (302 нм)");
  const uglass = X.add(X.box(2.5, 0.03, 2.1, "#1e1b4b", { r: 0.2 }), UX, 0.55, UZ);
  const tlab = X.text(SDS ? "Цагаан гэрэл" : "УЯ 302 нм", { w: 1.2, size: 44, color: "#e2e8f0" }); tlab.position.set(UX - 0.6, 0.28, UZ + 1.36); X.g.add(tlab);
  const sw = X.add(X.box(0.28, 0.16, 0.06, "#ef4444"), UX + 1.0, 0.2, UZ + 1.35);
  X.tag(sw, "Гэрлийн унтраалга — дарж гелийг харах", () => act("uv"));
  const shG = new T.Group(); shG.position.set(UX, 0.6, UZ - 1.25); X.g.add(shG);
  if (!SDS) { const sh = X.box(2.7, 0.025, 1.7, "#f59e0b", { op: 0.36 }); sh.position.z = 0.85; shG.add(sh); X.tag(sh, "УЯ хамгаалалтын шар хаалт"); }
  shG.rotation.x = -1.35;
  const uvLight = new T.PointLight(X.col(SDS ? "#ffffff" : "#8b5cf6"), 0, 3.2); uvLight.position.set(UX, 1.1, UZ - 0.2); X.g.add(uvLight);
  if (SDS) { tray = X.add(X.rbox(2.0, 0.14, 1.8, 0.04, "#e2e8f0", { op: 0.5 }), UX, 0.58, UZ); X.tag(tray, "Будгийн тавиур (Кумасси R-250 / угаагч)");
    stainMat = new T.MeshStandardMaterial({ color: X.col("#1e40af"), transparent: true, opacity: 0, roughness: 0.2, depthWrite: false }); const sl = new T.Mesh(new T.BoxGeometry(1.85, 0.06, 1.65), stainMat); sl.position.set(UX, 0.7, UZ); sl.renderOrder = 4; X.g.add(sl); }
  // дээжийн тавиур, пипетк
  const rk = X.rack(7, { gap: 0.34 }); X.add(rk.g, -2.75, 0, -1.6); X.tag(rk.g, "Дээжийн тавиур (ачаалах будагчтай хольсон)");
  const tubeC = ["#c4b5fd", "#93c5fd", "#93c5fd", "#a5b4fc", "#bfdbfe", "#93c5fd", "#a5b4fc"];
  rk.slots.forEach((s, i) => { const t = microtube(X, tubeC[i]); t.position.set(-2.75 + s[0], 0.08, -1.6); X.g.add(t); });
  const pip = pipette(X); X.add(pip.g, -1.9, 0.95, -0.9); pip.g.rotation.z = 0.12; const pm = mover(pip.g);
  X.tag(pip.g, "Микропипетк 2–20 мкл — дарж дээж ачаалах", () => act("load"));
  X.add(X.bottle({ label: SDS ? "Трис-глицин" : "TAE 50×", color: "#0e7490", h: 1.2 }), 1.55, 0, -2.4);
  X.add(X.bottle({ label: SDS ? "Кумасси" : "EtBr/SYBR", color: SDS ? "#1e3a8a" : "#9a3412", h: 0.9, r: 0.3 }), 2.4, 0, -2.55);
  const mon = X.monitor({ w: 2.3, h: 1.55 }); X.add(mon.g, 6.15, 0, 0.1, -0.45); X.tag(mon.g, "Компьютер — гелийн баримтжуулалт ба шинжилгээ");
  const lblT = X.label("", [TX, SDS ? 2.75 : 1.65, TZ - 0.6], { cls: "big" });
  X.label(SDS ? "Гэрлийн хайрцаг" : "УЯ транслюминатор", [UX, 1.15, UZ - 1.1]);
  X.label("Тэжээлийн блок", [-5.0, 1.8, -0.9]);
  const ov = X.overlay({ title: SDS ? "Гелийн зураг — Кумасси" : "Гелийн зураг — УЯ, EtBr", w: 260, h: 300, hidden: true });

  /* ---- төлөв ---- */
  let loadN = 0, loading = false, poseK = 0, poseT = 0, stain = 0, imaged = false, drawT = 0, dirty = true, lastRes = "";
  const prof = Array.from({ length: 8 }, () => new Float32Array(GH));
  const laneX = (i) => GW * (i + 1) / (nl + 1);
  const wellW = () => GW / (nl + 1) * 0.66;
  const uvOn = () => poseK >= 0.999 && poseT === 1;
  const visible = () => SDS ? stain > 0.3 : uvOn();

  function profiles() {
    for (let i = 0; i < nl; i++) {
      const pr = prof[i]; pr.fill(0); if (i >= loadN) continue; const ln = lanes[i], sc = SDS ? 0.5 : 40;
      ln.b.forEach(([Lb, m], j) => {
        const d = pos(Lb, i); if (d > GLEN + 0.4) return;
        const yc = Y0 + d * PX, sg = PX * (SDS ? 0.03 + 0.005 * d : 0.034 + 0.007 * d) + 0.7 * Math.sqrt(m / sc), k = m / (sg * 2.5066);
        for (let y = Math.max(0, Math.floor(yc - 3 * sg)); y < Math.min(GH, Math.ceil(yc + 3 * sg)); y++) pr[y] += k * Math.exp(-((y - yc) ** 2) / (2 * sg * sg));
      });
      if (ln.sm) { const { lam, tot } = ln.sm; let s = 0; const W = [];
        for (let lg = 2.0; lg <= 4.7; lg += 0.01) { const Lb = 10 ** lg, w = Lb * Lb * Math.exp(-Lb / lam); W.push([Lb, w]); s += w; }
        for (let k = 0; k + 1 < W.length; k++) { const ya = Y0 + pos(W[k + 1][0], i) * PX, yb = Y0 + pos(W[k][0], i) * PX, m = tot * W[k][1] / s, a = Math.max(0, Math.floor(ya)), b = Math.min(GH - 1, Math.floor(yb)), n = b - a + 1; if (n > 0 && a < GH) for (let y = a; y <= b; y++) pr[y] += m / n; } }
    }
  }
  function drawGel() {
    profiles();
    const c = gc, uv = visible() && !SDS, st = SDS ? stain : 0, ww = wellW();
    c.globalAlpha = 1; c.filter = "none"; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, GW, GH);
    if (uv) { const g = c.createLinearGradient(0, 0, 0, GH); g.addColorStop(0, "#1c1236"); g.addColorStop(1, "#120a24"); c.fillStyle = g; }
    else c.fillStyle = SDS ? "rgba(233,238,245,0.92)" : "rgba(221,233,241,0.9)";
    c.fillRect(0, 0, GW, GH);
    if (SDS) { c.fillStyle = "rgba(248,250,252,0.6)"; c.fillRect(0, 0, GW, Y0); c.fillStyle = "rgba(148,163,184,0.7)"; c.fillRect(0, Y0 - 1, GW, 2);
      if (st > 0) { c.fillStyle = rgba("#1d3a9e", Math.min(1, st) * (1 - 0.86 * clamp((stain - 1) / 1.6, 0, 1)) * 0.85); c.fillRect(0, 0, GW, GH); } }
    // нүхнүүд
    for (let i = 0; i < nl; i++) { const x = laneX(i);
      c.fillStyle = uv ? "rgba(255,255,255,0.12)" : "rgba(100,116,139,0.55)"; c.fillRect(x - ww / 2, WY, ww, WD);
      if (i < loadN && !uv && !st) { const k = SDS ? clamp(1 - F / 0.6, 0, 1) : clamp(1 - P / 0.4, 0, 1); if (k > 0) { c.fillStyle = rgba("#3341b8", 0.85 * k); c.fillRect(x - ww / 2 + 1, WY + WD * 0.35, ww - 2, WD * 0.65); } } }
    // будагч (ачаалах будагч)
    if (!st) for (let i = 0; i < loadN; i++) { const x = laneX(i);
      if (SDS) { if (F > 0.02) { c.fillStyle = uv ? "rgba(0,0,0,.3)" : "rgba(37,52,190,0.7)"; c.fillRect(x - ww / 2, Y0 + Math.min(F, GLEN) * PX - 3, ww, 5); } continue; }
      if (P < 0.05) continue;
      const bp = dyeBPB(), xc = dyeXC();
      if (bp < GLEN) { c.fillStyle = uv ? "rgba(0,0,0,.35)" : "rgba(55,48,163,0.62)"; c.fillRect(x - ww / 2, Y0 + bp * PX - 5, ww, 10); }
      if (xc < GLEN) { c.fillStyle = uv ? "rgba(0,0,0,.25)" : "rgba(14,116,144,0.5)"; c.fillRect(x - ww / 2, Y0 + xc * PX - 5, ww, 10); } }
    // ДНХ/уургийн зурвас (харагдах үед)
    if (visible()) {
      tc.clearRect(0, 0, GW, GH); const K = SDS ? 0.045 : 2.6;
      tc.fillStyle = SDS ? "#16226b" : "#ffb35c";
      for (let i = 0; i < loadN; i++) { const x = laneX(i), pr = prof[i];
        for (let y = 0; y < GH; y++) { const a = 1 - Math.exp(-pr[y] / K); if (a < 0.012) continue; tc.globalAlpha = a * (SDS ? Math.min(1, stain) : 1); tc.fillRect(x - ww / 2, y, ww, 1); } }
      tc.globalAlpha = 1;
      c.filter = "blur(1px)"; c.drawImage(tmp, 0, 0);
      if (uv) { c.globalCompositeOperation = "lighter"; c.filter = "blur(5px)"; c.globalAlpha = 0.55; c.drawImage(tmp, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; }
      c.filter = "none";
    }
    gtex.needsUpdate = true;
    if (uvOn() && (SDS ? stain > 1.2 : true)) drawOv();
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, gx = 34, gy = 20, gw = W - gx - 8, gh = H - gy - 8;
    c.fillStyle = SDS ? "#f8fafc" : "#0b0718"; c.fillRect(0, 0, W, H);
    c.drawImage(gelCv, gx, gy, gw, gh);
    c.font = FONT(10, 800); c.textAlign = "center"; c.fillStyle = SDS ? "#0f172a" : "#e9d5ff";
    for (let i = 0; i < nl; i++) c.fillText(lanes[i].n, gx + gw * (i + 1) / (nl + 1), 13);
    c.textAlign = "right"; c.font = FONT(9, 700);
    lanes[0].b.forEach(([Lb]) => { const d = pos(Lb, 0); if (d > GLEN || d < 0.05) return; const y = gy + (Y0 + d * PX) / GH * gh; c.fillText(SDS ? Lb + "" : Lb >= 1000 ? (Lb / 1000) + "к" : Lb + "", gx - 3, y + 3); });
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); c.textAlign = "left"; c.fillStyle = "#e2e8f0"; c.font = FONT(38, 800);
    c.fillText({ dna: "Гелийн баримтжуулалт", digest: "Плазмид pSG1 — 5000 bp", methyl: "HpaII ба MspI: CCGG", sds: "pET вектор: T7 / lac", crispr: "Зорилтот хэсэг (650 bp)", finger: M === "finger" ? LOC[pv("loc")].n : "" }[M], 30, 52);
    if (M === "digest") {
      const cx = W * 0.3, cy = H * 0.56, r = H * 0.3, pair = pv("pair").split("");
      c.lineWidth = 16; c.strokeStyle = "#334155"; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
      c.lineWidth = 16; c.strokeStyle = "#f59e0b"; c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2 + 2 * Math.PI * 0.62, -Math.PI / 2 + 2 * Math.PI * 0.82); c.stroke();
      c.font = FONT(24, 700); c.fillStyle = "#fbbf24"; c.textAlign = "center"; c.fillText("ampR", cx + r * 0.62 * Math.cos(-Math.PI / 2 + 2 * Math.PI * 0.72), cy + r * 0.62 * Math.sin(-Math.PI / 2 + 2 * Math.PI * 0.72) + 8);
      for (const [k, ss] of Object.entries(PL.s)) for (const s of ss) { const a = -Math.PI / 2 + 2 * Math.PI * s / PL.len, on = pair.includes(k);
        c.strokeStyle = PL.c[k]; c.lineWidth = on ? 7 : 3; c.globalAlpha = on ? 1 : 0.45; c.beginPath(); c.moveTo(cx + (r - 22) * Math.cos(a), cy + (r - 22) * Math.sin(a)); c.lineTo(cx + (r + 26) * Math.cos(a), cy + (r + 26) * Math.sin(a)); c.stroke();
        c.fillStyle = PL.c[k]; c.font = FONT(24, 800); c.fillText(`${PL.nm[k]} ${s}`, cx + (r + 62) * Math.cos(a), cy + (r + 62) * Math.sin(a) + 8); c.globalAlpha = 1; }
      c.fillStyle = "#e2e8f0"; c.font = FONT(30, 800); c.fillText("5.0 кб", cx, cy + 10);
      c.textAlign = "left"; c.font = FONT(27, 600); c.fillStyle = "#cbd5e1";
      lanes.forEach((ln, i) => c.fillText(`${ln.n}: ${ln.t || "1 кб шат"}`, W * 0.62, 120 + i * 40));
      c.fillStyle = digP > 0.97 ? "#86efac" : "#fca5a5"; c.fillText(`Задралын бүрэн байдал p = ${(digP * 100).toFixed(0)}%`, W * 0.62, 120 + nl * 40 + 10);
    } else if (M === "crispr") {
      const g = GR[pv("grna")], y = H * 0.36; c.font = FONT(26, 700); c.fillStyle = "#94a3b8"; c.fillText("F праймер →", 30, y - 40); c.textAlign = "right"; c.fillText("← R праймер", W - 30, y - 40); c.textAlign = "left";
      c.fillStyle = "#334155"; c.fillRect(30, y, W - 60, 22); const cx = 30 + (W - 60) * g.c / AMP;
      c.fillStyle = "#22d3ee"; c.fillRect(cx - 70, y - 4, 70, 30); c.fillStyle = "#f43f5e"; c.fillRect(cx, y - 4, 16, 30);
      c.strokeStyle = "#fde047"; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - 10, y - 26); c.lineTo(cx - 10, y + 50); c.stroke();
      c.fillStyle = "#e2e8f0"; c.font = FONT(26, 700); c.textAlign = "center"; c.fillText(`${g.c} bp`, 30 + (cx - 30) / 2, y + 62); c.fillText(`${AMP - g.c} bp`, cx + (W - 30 - cx) / 2, y + 62);
      c.textAlign = "left"; c.font = FONT(30, 700); c.fillStyle = "#67e8f9"; c.fillText(`5′-${g.s}`, 30, H * 0.7); c.fillStyle = "#fb7185"; c.fillText(" AGG-3′ (PAM)", 30 + c.measureText(`5′-${g.s}`).width, H * 0.7);
      c.fillStyle = "#cbd5e1"; c.font = FONT(26, 600); c.fillText("Cas9 PAM-аас 3 bp өмнө зүсч, NHEJ засварт indel үүснэ.", 30, H * 0.83); c.fillText("T7E1 гетеродуплекс (таарахгүй) хэсгийг таслана.", 30, H * 0.93);
    } else if (M === "methyl") {
      c.font = FONT(30, 700); const row = (y, lab, me, h, m) => { c.fillStyle = "#e2e8f0"; c.fillText(lab, 30, y); c.fillStyle = "#cbd5e1"; c.fillText(`5′-…C${me ? "ᵐ" : ""}CGG…`, 330, y); c.fillStyle = h ? "#86efac" : "#fca5a5"; c.fillText(`HpaII: ${h ? "зүснэ" : "зүсэхгүй"}`, 590, y); c.fillStyle = m ? "#86efac" : "#fca5a5"; c.fillText(`MspI: ${m ? "зүснэ" : "зүсэхгүй"}`, 800, y); };
      row(H * 0.32, "Метилгүй CpG", false, true, true); row(H * 0.48, "Метилжсэн (CᵐCGG)", true, false, true);
      c.fillStyle = "#94a3b8"; c.font = FONT(25, 600); c.fillText("Изошизомер: ижил CCGG сайт; HpaII метил-C-д мэдрэг, MspI мэдрэггүй.", 30, H * 0.66); c.fillText("Метилжилт ↑ → HpaII-ийн хэсгүүд урт (дээд талд).", 30, H * 0.76); c.fillText("Метилжилт ≈ 1 − L̄(MspI) / L̄(HpaII)", 30, H * 0.88);
    } else if (SDS) {
      const pr = PROT[pv("prot")], parts = [["T7 пром.", "#f59e0b", 0.14], ["lacO", "#a78bfa", 0.08], ["RBS", "#22d3ee", 0.06], [pr[0], "#22c55e", 0.36], ["His₆", "#f43f5e", 0.08], ["T7 терм.", "#94a3b8", 0.12]]; let x = 30; const y = H * 0.34, w = W - 60;
      for (const [n, col, f] of parts) { c.fillStyle = col; c.fillRect(x, y, w * f - 6, 60); c.fillStyle = "#0b1020"; c.font = FONT(22, 800); c.textAlign = "center"; c.fillText(n.slice(0, 12), x + (w * f - 6) / 2, y + 38); x += w * f; }
      c.textAlign = "left"; c.fillStyle = "#cbd5e1"; c.font = FONT(26, 600); c.fillText("IPTG → LacI репрессор салж, T7 РНХ полимераз (BL21(DE3)) генийг уншина.", 30, H * 0.6);
      c.fillText(`Онолын жин: ${pr[1]} кДа · уусах чадвар ~${(pr[2] * 100).toFixed(0)}%`, 30, H * 0.7); lanes.forEach((ln, i) => i && c.fillText(`${ln.n}: ${ln.t}`, 30 + (i - 1) % 2 * 470, H * 0.8 + Math.floor((i - 1) / 2) * 36));
    } else {
      c.font = FONT(27, 600); c.fillStyle = "#cbd5e1";
      lanes.forEach((ln, i) => c.fillText(`${ln.n}: ${ln.t || (pv("lad") === "b100" || LOC[pv("loc")]?.lad === "b100" && M === "finger" ? "100 bp шат" : "1 кб шат")}`, 30, 112 + i * 44));
      c.fillStyle = "#94a3b8"; c.font = FONT(25, 600); c.fillText(M === "finger" ? "Хүн бүр 2 аллельтай (эх, эцгээс тус бүр 1)." : "ДНХ (−) цэнэгтэй → анод (+) руу; жижиг хэсэг хурдан.", 30, H - 70); c.fillText("lg(bp) ба зай шугаман хамааралтай (шугаман мужид).", 30, H - 30);
    }
    mon.refresh();
  }
  function drawPSU() {
    const on = running;
    psu.scr.set(on ? [`${pv("V") || 200} В  ${amps().toFixed(0)} мА`, `${fmtT(tRun)}  ${SDS ? "SDS" : "ДНХ"}`] : [`${pv("V") || 200} В  ЗОГС`, fmtT(tRun)]);
    led.material = X.mat(on ? "#22c55e" : "#334155", on ? { e: "#22c55e", ei: 1.4 } : {});
  }
  const fmtT = (m) => `${String(Math.floor(m)).padStart(2, "0")}:${String(Math.floor((m % 1) * 60)).padStart(2, "0")}`;
  const amps = () => SDS ? (200 / 200) * (62 - 25 * clamp(F / 6, 0, 1)) : (pv("V") / 1.25) * (1 + 0.04 * clamp(tRun / 40, 0, 1));
  const VV = () => SDS ? 200 : pv("V");

  /* ---- шинжилгээ ---- */
  function curve() {
    const pts = [], bad = [];
    lanes[0].b.forEach(([Lb], j) => { const d = pos(Lb, 0) + lanes[0].nz[j]; if (d > GLEN || d < 0.08) return;
      const x = SDS ? d / Math.max(0.01, F) : d * 10, y = Math.log10(Lb), u = SDS ? uP(Lb) : uD(Lb);
      (u > 0.13 && u < 0.88 ? pts : bad).push([+x.toFixed(3), +y.toFixed(4)]); });
    return { pts, bad, f: pts.length >= 3 ? X.linfit(pts) : null };
  }
  const size = (cv, i, j) => { const ln = lanes[i], d = pos(ln.b[j][0], i) + ln.nz[j]; if (!cv.f || d > GLEN || d < 0.05) return null; const x = SDS ? d / F : d * 10; return { x, d, L: 10 ** (cv.f.a * x + cv.f.b) }; };
  const dens = (i, Lb, Lo, Hi) => { const pr = prof[i], y = (L_) => Math.round(Y0 + pos(L_, i) * PX); let a = Math.max(0, Math.min(y(Hi), GH - 1)), b = Math.min(GH - 1, y(Lo)), s = 0; for (let k = a; k <= b; k++) s += pr[k]; return s; };
  const kb = (v) => v >= 1000 ? `${(v / 1000).toFixed(2)} кб` : `${Math.round(v)} bp`;
  const fmtL = (v) => SDS ? `${v.toFixed(1)} кДа` : kb(v);
  function analyze(rec) {
    if (!visible() || loadN < nl) return;
    const cv = curve(); profiles();
    if (chart.fit) { X.plotSet(0, cv.pts); X.plotSet(2, cv.bad); }
    const sp = [], rows = [];
    let html = "";
    const resolved = SDS ? F > 2.5 : P > 1.6;
    if (!cv.f) { X.result(resolved ? null : "Зурвас хангалттай салаагүй байна — гелийг удаан гүйлгээрэй."); return; }
    const head = `Стандарт муруй: lg(${SDS ? "M" : "bp"}) = ${cv.f.a.toFixed(SDS ? 3 : 4)}·${SDS ? "Rf" : "d"} + ${cv.f.b.toFixed(3)}, R² = ${cv.f.r2.toFixed(4)}. `;
    if (M === "dna") {
      const out = [1, 2].map((i) => { const s = size(cv, i, 0); if (!s) return `${lanes[i].n}: гелээс гарсан`; sp.push([+s.x.toFixed(2), +Math.log10(s.L).toFixed(4)]); rows.push([lanes[i].t, "1", +(s.x).toFixed(1), +Math.log10(s.L).toFixed(3), Math.round(s.L)]);
        const e = (s.L - lanes[i].key) / lanes[i].key * 100, rng_ = cv.pts.length ? s.x >= Math.min(...cv.pts.map((p) => p[0])) - 1 && s.x <= Math.max(...cv.pts.map((p) => p[0])) + 1 : false;
        return `<b>${lanes[i].n}: d = ${s.x.toFixed(1)} мм → ${Math.round(s.L)} bp</b> (жинхэнэ ${lanes[i].key}, ${e >= 0 ? "+" : ""}${e.toFixed(1)}%)${rng_ ? "" : " — шатны шугаман мужаас гадуур"}`; });
      html = head + out.join("; ") + ". Тайраагүй плазмид 2 зурвас өгнө (суперороомог — хурдан, нээлттэй цагираг — удаан).";
    } else if (M === "digest") {
      const out = lanes.slice(1).map((ln, ii) => { const i = ii + 1, tot = ln.b.reduce((s, b) => s + b[1], 0); const fr = ln.b.map((b, j) => [b, j]).filter(([b]) => b[1] > tot * 0.1 && !b[2]).map(([b, j]) => { const s = size(cv, i, j); if (s) rows.push([ln.t, String(rows.length + 1), +s.x.toFixed(1), +Math.log10(s.L).toFixed(3), Math.round(s.L)]); if (s) sp.push([+s.x.toFixed(2), +Math.log10(s.L).toFixed(4)]); return s ? Math.round(s.L / 10) * 10 : null; }).filter(Boolean).sort((a, b) => b - a);
        return ii ? `${ln.t}: ${fr.join(" + ") || "—"}` : null; }).filter(Boolean);
      html = head + out.join(" · ") + `. Нийлбэр ≈ 5.0 кб → зураглал: EcoRI 200, 1900; HindIII 1100; BamHI 2700, 4300.` + (digP < 0.95 ? ` <b>Бүрэн задраагүй (p = ${(digP * 100).toFixed(0)}%)</b> — завсрын хэсгүүд илүү зурвас үүсгэв; хугацааг уртасгана.` : "");
    } else if (M === "methyl") {
      const mean = (i) => { const pr = prof[i]; let s = 0, w = 0; for (let y = Math.round(Y0); y < GH; y++) { if (pr[y] <= 0) continue; const d = (y - Y0) / PX + 1e-3, Lb = 10 ** (cv.f.a * d * 10 + cv.f.b); s += pr[y] * Lb; w += pr[y]; } return w ? s / w : 0; };
      const r = [[2, 3, "Хэвийн"], [5, 6, "Хавдар"]].map(([h, m, n]) => { const Lh = mean(h), Lm = mean(m), me = clamp(1 - Lm / Lh, 0, 1); rows.push([n, "HpaII", +(Lh / 1000).toFixed(2), "MspI", +(Lm / 1000).toFixed(2), +(me * 100).toFixed(0)]); return [n, Lh, Lm, me]; });
      html = r.map(([n, Lh, Lm, me]) => `${n}: L̄(HpaII) = ${(Lh / 1000).toFixed(1)} кб, L̄(MspI) = ${(Lm / 1000).toFixed(1)} кб → <b>метилжилт ≈ ${(me * 100).toFixed(0)}%</b>`).join("; ") + `. ${r[1][3] < r[0][3] - 0.12 ? "Хавдрын эдэд <b>гипометилжилт</b> илэрлээ (HpaII илүү олон газар зүсэв)." : "Хоёр эдийн метилжилт ойролцоо."}`;
    } else if (M === "crispr") {
      const ln = lanes[4], [a, b, c] = ln.b.map(([Lb], j) => dens(4, Lb, Lb * 0.93, Lb * 1.07) * (1 + X.noise(0.03)));
      const fc = clamp((b + c) / (a + b + c), 0, 0.99), ind = 100 * (1 - Math.sqrt(1 - fc));
      rows.push([GR[pv("grna")].n, +a.toFixed(1), +(b + c).toFixed(1), +fc.toFixed(3), +ind.toFixed(1)]);
      html = `Денситометр (${ln.t}): задраагүй a = ${a.toFixed(0)}, хэсгүүд b + c = ${(b + c).toFixed(0)} → задарсан хэсэг f<sub>c</sub> = ${fc.toFixed(3)} → <b>%indel = 100·(1 − √(1 − f<sub>c</sub>)) = ${ind.toFixed(1)}%</b> (жинхэнэ ${(ln.f * 100).toFixed(0)}%${ln.eps < 0.85 ? "; T7E1 бүрэн задлаагүй тул бага үнэлэв" : ""}).`;
    } else if (M === "finger") {
      const L_ = lanes, als = L_.slice(1).map((ln, ii) => ln.b.map((b, j) => { const s = size(cv, ii + 1, j); if (s) sp.push([+s.x.toFixed(2), +Math.log10(s.L).toFixed(4)]); return s ? Math.round(s.L) : 0; }));
      L_.slice(1).forEach((ln, ii) => rows.push([pv("loc").toUpperCase(), ln.t, als[ii].join(" / "), ln.g.join("/")]));
      if (pv("case") === "pat") { const p = G.pat, ok = p.al.map((f) => G.shares(f, pv("loc")));
        html = `${LOC[pv("loc")].n}: хүүхэд ${als[1].join(" / ")}, эх ${als[0].join(" / ")}. Эцгээс ирэх ёстой аллель ${ok.map((o, i) => `Э${i + 1}: ${o ? "<b>тохирно</b>" : "хасагдана"}`).join(", ")}.`;
        recLoci.add(pv("loc")); const allOk = p.al.map((f) => [...recLoci].every((l) => G.shares(f, l)));
        const fq = (l, a) => LOC[l].al.find((x) => x[0] === a)?.[1] || 0.05, CPI = [...recLoci].reduce((s, l) => { const c = p.ch[l], m = p.mo[l], obl = c.find((a) => !m.includes(a)) ?? c[0], f = p.al[p.tf][l]; return s * (f[0] === f[1] ? 1 : 0.5) / fq(l, obl); }, 1);
        html += ` Шинжилсэн ${recLoci.size} локус: ${allOk.filter(Boolean).length === 1 ? `зөвхөн <b>Э${allOk.indexOf(true) + 1}</b> бүх локуст тохирлоо, CPI = ${CPI.toFixed(1)}, эцэг байх магадлал W = ${(CPI / (CPI + 1) * 100).toFixed(2)}%` : "дахиад локус шинжилж ялгана уу"}.`;
      } else { const p = G.fo, mt = p.su.map((s) => s[pv("loc")].join() === p.cs[pv("loc")].join()); recLoci.add(pv("loc"));
        const fq = (l, a) => LOC[l].al.find((x) => x[0] === a)?.[1] || 0.05, rmp = [...recLoci].reduce((s, l) => { const [a, b] = p.cs[l]; return s * (a === b ? fq(l, a) ** 2 : 2 * fq(l, a) * fq(l, b)); }, 1);
        const all = p.su.map((s) => [...recLoci].every((l) => s[l].join() === p.cs[l].join()));
        html = `${LOC[pv("loc")].n}: хэргийн газар ${als[0].join(" / ")} — ${mt.map((m, i) => `С${i + 1}: ${m ? "<b>тохирно</b>" : "тохирохгүй"}`).join(", ")}. ${recLoci.size} локусаар ${all.filter(Boolean).length === 1 ? `<b>Сэжигтэн ${all.indexOf(true) + 1}</b> тохирлоо; санамсаргүй тохирох магадлал 1 : ${Math.round(1 / rmp).toLocaleString("en")}` : "ялгахын тулд өөр локус шинжилнэ"}.`; }
    } else if (SDS) {
      const pr = PROT[pv("prot")], j = lanes[2].b.length - 1, s = size(cv, 2, j), ind = lanes[2].rec / Math.max(1e-3, lanes[1].rec), sol = lanes[3].rec / Math.max(1e-6, lanes[3].rec + lanes[4].rec);
      if (s) { sp.push([+s.x.toFixed(3), +Math.log10(s.L).toFixed(4)]); rows.push([pr[0], +s.x.toFixed(3), +Math.log10(s.L).toFixed(3), +s.L.toFixed(1), +(ind * (1 + X.noise(0.05))).toFixed(1)]); }
      html = head + (s ? `<b>${pr[0]}: Rf = ${s.x.toFixed(3)} → M ≈ ${s.L.toFixed(1)} кДа</b> (онолын ${pr[1]} кДа, ${((s.L - pr[1]) / pr[1] * 100).toFixed(1)}%). ` : "Рекомбинант зурвас гелээс гарсан. ") + `Индукц ×${ind.toFixed(0)} (денситометр), уусдаг хэсэг ${(sol * 100).toFixed(0)}%${pv("iptg") < 0.02 ? " — IPTG-гүй үед зөвхөн сул «алдагдал» ялгарал" : ""}.`;
    }
    if (M !== "crispr" && M !== "methyl") X.plotSet(1, sp);
    if (rec) { rows.forEach((r) => X.row(r)); X.step(5); }
    if (html !== lastRes) { lastRes = html; X.result(html); }
  }
  const recLoci = new Set();
  function chartProf() {
    if (M !== "crispr" && M !== "methyl") return;
    profiles(); const sel = M === "crispr" ? [3, 4, 2] : [5, 6, 2];
    sel.forEach((i, s) => { const pts = []; for (let y = Math.round(Y0); y < GH; y += 4) pts.push([+((y - Y0) / PX * 10).toFixed(1), +(prof[i].slice(y, y + 4).reduce((a, b) => a + b, 0) * (1 + X.noise(0.01))).toFixed(2)]); X.plotSet(s, pts); });
  }

  /* ---- үйлдэл ---- */
  function wellPos(i) { const u = (i + 1) / (nl + 1) - 0.5; return SDS ? [TX + u * GWd, PA.p[1] + GLd / 2 - 0.12, TZ + 0.03] : [TX + u * GWd, 0.37, TZ - GLd / 2 + (WY + WD / 2) / PX * (GLd / (GH / PX))]; }
  function doLoad() {
    if (loading || loadN >= nl) { if (loadN >= nl) X.note("Бүх нүх ачаалагдсан"); return; }
    if (poseT === 1) { X.note("Гелийг саванд буцааж байрлуулна уу", true); return; }
    loading = true; pm.stop();
    for (let i = loadN; i < nl; i++) {
      const s = rk.slots[i % rk.slots.length], tx = -2.75 + s[0], w = wellPos(i);
      pm.go([tx, 1.35, -1.6], 0.22).go([tx, 0.62, -1.6], 0.16, () => pip.press(1)).go([tx, 1.35, -1.6], 0.16, () => pip.press(0)).go([w[0], w[1] + 1.0, w[2]], 0.28).go(w, 0.18, () => pip.press(1))
        .wait(0.08, () => { loadN = i + 1; dirty = true; if (loadN === nl) { loading = false; X.step(1); X.note("Бүх дээж ачаалагдлаа"); } }).go([w[0], w[1] + 1.0, w[2]], 0.15, () => pip.press(0));
    }
    pm.go([-1.9, 0.95, -0.9], 0.35);
  }
  function setRun(on) {
    if (on && loadN < nl) { X.note(loading ? "Ачаалж дуусахыг хүлээнэ үү" : "Эхлээд дээжээ ачаална уу", true); return; }
    if (on && poseT === 1) { X.note("Гель саванд биш байна — эхлээд буцаана уу", true); return; }
    running = on; X.act("run", { on, n: on ? "Зогсоох" : "Гүйлгэх", icon: on ? "stop" : "bolt" });
    if (on) { X.step(2); X.result(null); lastRes = ""; } else if (SDS ? F > 3 : P > 2) X.step(3);
    drawPSU();
  }
  function act(k) {
    if (k === "load") doLoad();
    else if (k === "run") setRun(!running);
    else if (k === "uv") {
      if (loadN < nl && poseT === 0) { X.note("Эхлээд дээж ачаалж, гүйлгэнэ үү", true); return; }
      if (running) setRun(false);
      poseT = poseT ? 0 : 1; if (poseT === 0) { imaged = false; ov.show(false); X.plotClear(); }
      X.act("uv", { on: !!poseT });
    } else if (k === "rec") {
      if (!visible()) { X.note(SDS ? "Эхлээд гелийг будаж харна уу" : "Гелийг УЯ транслюминаторт харж байж хэмжинэ", true); return; }
      analyze(true);
    }
    X.sync();
  }

  /* ---- онол ---- */
  const theory = {
    dna: "<p>ДНХ-ийн фосфат бүлэг (−) цэнэгтэй тул цахилгаан оронд <b>анод (+)</b> руу хөдөлнө. Агароз торонд жижиг хэсэг хурдан, том хэсэг удаан явна: шугаман мужид <b>lg(bp) = a·d + b</b>.</p><p>Хурд v = μ·E, E = U / l (В/см). Агарозын % ихсэх тусам нүх жижгэрч, жижиг хэсгийг сайн ялгана: 0.7% — 0.8–10 кб, 1% — 0.5–7 кб, 2% — 0.1–2 кб. Бромфенол цэнхэр ~300–400 bp, ксилен цианол ~4 кб-тэй хамт явна.</p><p>EtBr/SYBR ДНХ-ийн хос хэлхээнд шигдэж, УЯ (302 нм) гэрэлд улбар шар гэрэлтэнэ.</p>",
    digest: "<p>II төрлийн хязгаарлагч фермент палиндром дарааллыг таслана: EcoRI G↓AATTC, HindIII A↓AGCTT, BamHI G↓GATCC. Цагираг плазмидад n сайт → <b>n хэсэг</b> (1 сайт → шугаман).</p><p>Ганц ба хос задлалын хэсгүүдийн хэмжээг харьцуулж сайтуудын байрлалыг (зураглал) тогтооно: хэсгүүдийн нийлбэр = плазмидын урт.</p><p>Бүрэн бус задрал: сайт тус бүр p магадлалтай зүсэгдэж, завсрын хэсгүүд нэмэлт сул зурвас үүсгэнэ. p = 1 − e<sup>−t/τ</sup>.</p>",
    methyl: "<p>Хөхтөн амьтны CpG-ийн 70–80% нь 5-метилцитозин (5mC). <b>HpaII</b> ба <b>MspI</b> хоёулаа C↓CGG-г таслана; HpaII дотоод C метилжсэн бол таслахгүй, MspI таслана.</p><p>Санамсаргүй зүсэлтэд хэсгийн дундаж урт λ = s/(1 − m) тул <b>m ≈ 1 − L̄(MspI)/L̄(HpaII)</b>. Хавдрын эсэд ерөнхий гипометилжилт, харин хавдар дарангуйлагч генийн промоторт гиперметилжилт ажиглагддаг.</p>",
    sds: "<p>SDS уургийг задлан, жингийнх нь хэмжээгээр (−) цэнэг өгнө (≈1.4 г SDS / 1 г уураг) тул нүүдэл зөвхөн молекул жингээс хамаарна: <b>lg M = a·Rf + b</b>, Rf = d<sub>уураг</sub> / d<sub>фронт</sub>.</p><p>pET векторт ген T7 промоторын доор; IPTG нь LacI репрессорыг салгаж, T7 РНХ полимеразын нийлэгжилтийг идэвхжүүлнэ. Кумасси R-250 нь ~50–100 нг уургийг илрүүлнэ.</p><p>His₆ шошготой уургийг Ni-NTA баганаар цэвэршүүлнэ; хөдөлгөөнгүй хольц (SlyD 21 кДа, ArnA 74 кДа) үлдэж болно.</p>",
    crispr: "<p>Cas9 гид РНХ-ийн дагуу PAM (NGG)-аас 3 bp өмнө хос хэлхээг тасална; NHEJ засвар санамсаргүй <b>indel</b> үлдээнэ. Зорилтот хэсгийг PCR-ээр олшруулж, халааж-хөргөхөд зэрлэг ба мутант хэлхээ гетеродуплекс үүсгэнэ.</p><p>T7 эндонуклеаз I таарахгүй хэсгийг тасална: f<sub>c</sub> = (b + c)/(a + b + c). Санамсаргүй хосолсон гэж үзвэл <b>%indel = 100·(1 − √(1 − f<sub>c</sub>))</b>.</p>",
    finger: "<p>VNTR (минисателлит) локусын аллель нь давталтын тоогоороо ялгаатай: урт = хажуугийн хэсэг + n·(давталтын урт). Хүн бүр эх, эцгээс тус бүр нэг аллель авна.</p><p><b>Эцэг тогтоох:</b> хүүхдийн эхээс аваагүй (заавал) аллель эцэгт байх ёстой; байхгүй бол хасагдана. Эцэг байх индекс PI = 1/(2p) (гетерозигот эцэг), CPI = ∏PI, W = CPI/(CPI + 1).</p><p><b>Криминалистик:</b> бүх локус тохирвол санамсаргүй тохирох магадлал RMP = ∏2pq (гомозигот бол p²).</p>",
  }[M];
  const steps = {
    dna: ["Агароз гелийг TAE буферт байрлуулна — нүхнүүд катод (−, хар) талд (бэлэн)", "Маркер ба дээжийг ачаалах будагчтай хольж нүх бүрт микропипеткээр ачаална", "Тэжээлийн блокыг асааж, ДНХ-г анод (+) руу гүйлгэнэ", "Бромфенол цэнхэр гелийн 2/3-т хүрмэгц зогсооно", "Гелийг УЯ транслюминаторт харж, зурвасын зайг хэмжинэ", "lg(bp)–зай стандарт муруйгаар үл мэдэгдэх хэмжээг тооцно"],
    digest: ["Плазмидыг EcoRI, HindIII, BamHI ба хос ферментээр 37 °C-д задлана (бэлэн)", "Маркер, тайраагүй ба задалсан дээжийг ачаална", "0.8% агароз гелд гүйлгэнэ", "Будагч фронт хангалттай явмагц зогсооно", "УЯ гэрэлд харж, хэсэг бүрийн хэмжээг стандарт муруйгаар олно", "Ганц/хос задлалын хэсгүүдээс сайтуудын байрлал (зураглал)-ыг гаргана"],
    methyl: ["Хэвийн ба хавдрын эдээс геномын ДНХ ялгана (бэлэн)", "HpaII ба MspI-ээр тус тусад нь задална (бэлэн), гелд ачаална", "0.8% агароз гелд удаан гүйлгэнэ", "Зогсоож УЯ гэрэлд харна — «зурвас» биш, тархмал (smear)", "Замын денситометрээр дундаж хэсгийн урт L̄-г олно", "m ≈ 1 − L̄(MspI)/L̄(HpaII)-аар метилжилтийг тооцно"],
    sds: ["IPTG-ээр индукцлэсэн ба индукцлээгүй эсийн лизатыг SDS, β-меркаптоэтанолтой 95 °C-д буцалгана (бэлэн)", "Уургийн маркер ба дээжүүдийг ачаална", "200 В-д будагч фронт доод захад хүртэл гүйлгэнэ", "Гелийг Кумассигаар будаж, угааж (destain) харна", "Rf-ийг хэмжиж lg M – Rf стандарт муруй байгуулна", "Рекомбинант уургийн жин, индукц, уусах чанарыг үнэлнэ"],
    crispr: ["Засварласан ба засаагүй эсээс зорилтот 650 bp хэсгийг PCR-ээр олшруулна (бэлэн)", "Халааж-хөргөж гетеродуплекс үүсгээд T7E1-ээр задална, гелд ачаална", "2% агароз гелд гүйлгэнэ", "Зурвасууд салмагц зогсооно", "УЯ-д харж денситометрээр a, b, c эрчмийг хэмжинэ", "%indel = 100·(1 − √(1 − f<sub>c</sub>))-ийг тооцно"],
    finger: ["Дээж бүрээс ДНХ ялгаж, сонгосон локусыг PCR/RFLP-ээр бэлтгэнэ (бэлэн)", "Маркер ба хүн бүрийн дээжийг ачаална", "Агароз гелд гүйлгэнэ", "Зурвас салмагц зогсооно", "УЯ-д харж аллель бүрийн хэмжээг тодорхойлно", "Аллелиудыг харьцуулж дүгнэнэ (өөр локусаар давтаж нотолно)"],
  }[M];
  const kit = SDS ? ["Босоо электрофорезийн сав, 12% полиакриламид гель", "Тэжээлийн блок (200 В)", "Микропипетк 2–20 мкл", "Уургийн маркер (10–250 кДа)", "Трис-глицин-SDS буфер", "Кумасси R-250, угаагч уусмал", "Гэрлийн хайрцаг, компьютер"]
    : ["Хэвтээ электрофорезийн сав, 1× TAE буфер", "Агароз гель (сам — нүх үүсгэгч)", "Тэжээлийн блок (50–150 В)", "Микропипетк 2–20 мкл, үзүүр", M === "crispr" || (M === "finger" && LOC[pv("loc")].lad === "b100") ? "100 bp ДНХ шат" : "1 кб ДНХ шат", "6× ачаалах будагч (бромфенол цэнхэр, ксилен цианол)", "EtBr эсвэл SYBR Safe", "УЯ транслюминатор (302 нм), хамгаалалтын шил"];
  const chart = M === "crispr" || M === "methyl" ? { x: "Зай, мм", y: "Эрчим (харьц. нэгж)", type: "line", series: M === "crispr" ? [{ n: "gRNA −T7E1", c: "#94a3b8" }, { n: "gRNA +T7E1", c: "#e11d48" }, { n: "WT +T7E1", c: "#2563eb" }] : [{ n: "Хавдар HpaII", c: "#e11d48" }, { n: "Хавдар MspI", c: "#f59e0b" }, { n: "Хэвийн HpaII", c: "#2563eb" }] }
    : { x: SDS ? "Rf" : "Зай d, мм", y: SDS ? "lg(M, кДа)" : "lg(bp)", type: "scatter", fit: true, series: [{ n: "Шат", c: "#2563eb" }, { n: SDS ? "Уураг" : "Дээж", c: "#e11d48" }, { n: "", c: "#94a3b8" }] };
  const cols = { dna: ["Дээж", "Зурвас", "d, мм", "lg(bp)", "Хэмжээ, bp"], digest: ["Зам", "№", "d, мм", "lg(bp)", "Хэмжээ, bp"], methyl: ["Эд", "Фермент", "L̄, кб", "Фермент", "L̄, кб", "Метилжилт, %"], sds: ["Уураг", "Rf", "lg M", "M, кДа", "Индукц, ×"], crispr: ["Гид РНХ", "a (задраагүй)", "b + c", "fc", "%indel"], finger: ["Локус", "Дээж", "Хэмжээ, bp", "Аллель"] }[M];

  function render(dt) {
    // гелийн байрлал
    if (poseK !== poseT) { poseK = clamp(poseK + (poseT ? 1 : -1) * dt / 1.3, 0, 1); dirty = true;
      if (poseK >= 1 && poseT === 1) { X.step(4); if (SDS) stain = Math.max(stain, 0.01); imaged = true; if (!SDS) { ov.show(true); analyze(); } } }
    const k = smooth(poseK);
    gelG.position.set(lerp(PA.p[0], PB.p[0], k), lerp(PA.p[1], PB.p[1], k) + Math.sin(Math.PI * k) * 1.4, lerp(PA.p[2], PB.p[2], k)); gelG.rotation.x = lerp(PA.r, PB.r, k);
    const on = uvOn();
    shG.rotation.x += ((on && !SDS ? -0.62 : -1.35) - shG.rotation.x) * Math.min(1, dt * 4);
    uglass.material = X.mat(on ? (SDS ? "#f8fafc" : "#3b0764") : "#1e1b4b", on ? { e: SDS ? "#ffffff" : "#6d28d9", ei: SDS ? 0.9 : 0.9 } : { r: 0.2 });
    uvLight.intensity = on ? (SDS ? 0.5 : 0.7) : 0; sw.material = X.mat(on ? "#22c55e" : "#ef4444", on ? { e: "#22c55e", ei: 0.8 } : {});
    if (SDS && on && stain < 2.6) { stain = Math.min(2.6, stain + dt * 0.55); stainMat.opacity = 0.55 * clamp(stain, 0, 1) * (1 - 0.8 * clamp((stain - 1) / 1.6, 0, 1)); dirty = true; if (stain >= 1.2 && !imaged2) { imaged2 = true; ov.show(true); analyze(); } }
    if (SDS && !on && stainMat.opacity > 0) stainMat.opacity = Math.max(0, stainMat.opacity - dt);
    bubC.upd(dt); bubA.upd(dt); bubC.set(running ? 1 : 0); bubA.set(running ? 1 : 0);
    lblT.set(`t = ${fmtT(tRun)} · ${VV()} В${SDS ? ` · фронт ${(F * 10).toFixed(0)} мм` : P > 0 ? ` · БФЦ ${(dyeBPB() * 10).toFixed(0)} мм` : ""}`);
  }
  let imaged2 = false, psuT = 0;

  return {
    title: TITLE,
    goal: { dna: "PCR бүтээгдэхүүний хэмжээг агароз гель электрофорез ба lg(bp)–зай стандарт муруйгаар тодорхойлох; агарозын % ба хүчдэлийн нөлөөг судлах.", digest: "Плазмидыг EcoRI, HindIII, BamHI-ээр ганц ба хос задалж, хэсгүүдийн хэмжээгээр хязгаарлагч сайтуудын зураглалыг гаргах.", methyl: "HpaII (метилд мэдрэг) ба MspI (мэдрэггүй) изошизомерын задлалыг харьцуулж хэвийн ба хавдрын эдийн ДНХ-ийн метилжилтийг үнэлэх.", sds: "IPTG-ээр индукцлэсэн рекомбинант уургийн ялгаралтыг SDS-PAGE-ээр шалгаж, молекул жин, уусах чанарыг тодорхойлох.", crispr: "T7E1 таарахгүй хэсгийн задлалаар CRISPR-Cas9 засварын үр ашгийг (%indel) тооцох.", finger: "VNTR/RFLP аллелиудыг гель дээр харьцуулж эцэг тогтоох эсвэл хэргийн газрын дээжийг сэжигтэнтэй тулгах." }[M],
    kit, theory, steps, params, chart, cols,
    safety: SDS ? "Акриламидын мономер мэдрэлийн хортой — бээлий өмсөнө. 200 В өндөр хүчдэл: тэжээлийг унтраалгүйгээр савны тагийг бүү нээ. Кумасси, метанол-цууны хүчилтэй угаагчийг татах шүүгээнд хэрэглэнэ." : "Тэжээлийн блок асаалттай үед буфер, электродод бүү хүр. УЯ гэрэл нүд, арьс түлэнхийлнэ — хамгаалалтын шил/хаалт заавал. EtBr мутаген — бээлийтэй ажиллаж, тусгай саванд хаяна (SYBR Safe илүү аюулгүй).",
    actions: [{ k: "load", n: "Дээж ачаалах", icon: "drop" }, { k: "run", n: "Гүйлгэх", pri: true, icon: "bolt" }, { k: "uv", n: SDS ? "Будаж харах" : "УЯ-д харах", icon: "eye" }, { k: "rec", n: "Хэмжиж бүртгэх", icon: "rec" }],
    view: { pos: [0.5, 8.3, 12.6], target: [0.5, 0.4, -0.1] },
    reset() {
      build(); P = F = tRun = 0; running = false; loadN = 0; loading = false; poseK = poseT = 0; stain = 0; imaged = imaged2 = false; lastRes = ""; recLoci.clear();
      pm.stop(); pip.g.position.set(-1.9, 0.95, -0.9); pip.press(0); ov.show(false);
      X.plotClear(); X.result(null); X.step(0); X.act("run", { on: false, n: "Гүйлгэх", icon: "bolt" }); X.act("uv", { on: false });
      dirty = true; drawGel(); drawMon(); drawPSU(); render(0);
    },
    onParam(k) {
      if (k === "V" || k === "tmr") { drawPSU(); return; }
      if (k === "case") { G = null; recLoci.clear(); }
      if (k === "loc") recLoci.clear();
      const had = loadN > 0; build(); P = F = tRun = 0; loadN = 0; loading = false; pm.stop(); pip.g.position.set(-1.9, 0.95, -0.9); pip.press(0);
      if (running) setRun(false); poseT = 0; imaged = imaged2 = false; stain = 0; ov.show(false); X.act("uv", { on: false }); X.plotClear(); X.result(null); lastRes = "";
      if (had) X.note(k === "agar" || k === "acr" ? "Шинэ гель цутгалаа — дээжээ дахин ачаална уу" : "Дээж солигдлоо — дахин ачаалж гүйлгэнэ үү");
      dirty = true; drawGel(); drawMon();
    },
    onAction: (k) => act(k),
    tick(dt) {
      pm.upd(dt);
      if (running) {
        const dm = dt * 1.5; tRun += dm;
        if (SDS) { F += dm * 6.0 / 40; if (F >= 5.9) { F = 5.9; setRun(false); X.step(3); X.note("Будагч фронт доод захад хүрлээ — гүйлтийг зогсоолоо"); } }
        else { P += 1.05 * Math.pow(agar(), -0.2) * (pv("V") / 15) * dm / 60; if (tRun >= pv("tmr")) { setRun(false); X.note(`Таймер ${pv("tmr")} мин — гүйлт зогслоо`); } if (dyeBPB() > GLEN) { setRun(false); X.note("Бромфенол цэнхэр гелийн захад хүрлээ — жижиг хэсэг гарч болно!", true); } }
        dirty = true;
      }
      render(dt);
      drawT += dt; psuT += dt;
      if (dirty && drawT > 0.16) { drawT = 0; dirty = false; drawGel(); if (visible()) { if (chart.fit) analyze(); else { chartProf(); analyze(); } } }
      if (psuT > 0.25) { psuT = 0; drawPSU(); }
    },
    read: () => {
      const r = [["Хугацаа", fmtT(tRun), "мин"], ["Хүчдэл / гүйдэл", `${VV()} / ${running ? amps().toFixed(0) : 0}`, "В / мА"]];
      if (SDS) r.push(["Будагч фронт", (F * 10).toFixed(1), "мм"]); else r.push(["Бромфенол цэнхэр", (dyeBPB() * 10).toFixed(1), "мм"], ["Талбайн хүч E", (pv("V") / 15).toFixed(1), "В/см"]);
      r.push(["Ачаалсан", `${loadN}/${nl}`, "нүх"]); return r;
    },
    busy: () => running || loading || poseK !== poseT || (SDS && poseT === 1 && stain < 2.6),
    snap: () => ({ seed, P: +P.toFixed(4), F: +F.toFixed(4), t: +tRun.toFixed(2), n: loadN, r: running, k: poseT, s: +stain.toFixed(2) }),
    load(s) {
      if (!s) return; const reb = s.seed !== seed; seed = s.seed ?? seed; if (reb) { G = null; build(); }
      P = s.P || 0; F = s.F || 0; tRun = s.t || 0; loadN = s.n || 0; loading = false; pm.stop();
      if (!!s.r !== running) setRun(!!s.r);
      if ((s.k || 0) !== poseT) { poseT = s.k || 0; poseK = poseT; X.act("uv", { on: !!poseT }); if (poseT) { imaged = true; ov.show(!SDS || (s.s || 0) > 1.2); } else ov.show(false); }
      stain = s.s || 0; imaged2 = stain >= 1.2; dirty = true; drawGel(); drawPSU();
    },
  };
});

/* ======================= pcr — бодит хугацааны PCR (qPCR) ======================= */
L.sim("pcr", (X, mode) => {
  const T = X.T, M = ({ std: 1, diag: 1, expr: 1, snp: 1, edna: 1 })[mode] ? mode : "std";
  let seed = newSeed();
  const NT = 1.4e11, NMAX = 2e12, KF = 0.2 / NT, NC = 40;
  const PAL = ["#2563eb", "#7c3aed", "#0891b2", "#16a34a", "#ca8a04", "#ea580c", "#e11d48", "#64748b"];
  const ASSAY = { sars: ["SARS-CoV-2 (N ген)", 0.95], flu: ["Томуу A (M ген)", 0.93], hbv: ["HBV ДНХ (S ген)", 0.97] };
  const TREAT = { heat: ["Халуун цохилт 42 °C", "HSP70", 18], hyp: ["Гипокси 1% O₂", "VEGFA", 4.5], dex: ["Дексаметазон 1 мкМ", "IL6", 0.2] };
  const REF = { gapdh: ["GAPDH", 5.8, { heat: 1, hyp: 1.8, dex: 1 }], actb: ["β-актин (ACTB)", 6.0, { heat: 0.55, hyp: 1, dex: 1.1 }], r18s: ["18S рРНХ", 9.0, { heat: 1, hyp: 1, dex: 1 }] };
  const SNP = { mthfr: ["MTHFR C677T (rs1801133)", "C", "T", 0.3], aldh2: ["ALDH2 G>A (rs671)", "G", "A", 0.18], lct: ["LCT −13910 C>T (rs4988235)", "C", "T", 0.08] };
  const SP = { taimen: ["Тул (Hucho taimen)", [380, 60, 25, 0]], lenok: ["Зэвэг (Brachymystax lenok)", [900, 400, 300, 6]], gray: ["Хадран (Thymallus arcticus)", [600, 150, 500, 0]] };
  const SITE = ["Онон — дээд", "Онон — доод", "Эг гол", "Туул (УБ доор)"];
  const PH = [[95, 0.32, "Денатураци 95 °C"], [60, 0.42, "Холбогдох 60 °C"], [72, 0.32, "Сунгах 72 °C"]];

  const params = [];
  if (M === "std") params.push({ k: "prim", n: "Праймер / дээж", opts: [["opt", "Оновчтой праймер (E ≈ 99%)"], ["poor", "Тааруу праймер (E ≈ 84%)"], ["inh", "Үл мэдэгдэх дээжинд дарангуйлагч"]], v: "opt" });
  if (M === "diag") params.push({ k: "assay", n: "Шинжилгээ", opts: Object.entries(ASSAY).map(([k, a]) => [k, a[0]]), v: "sars" }, { k: "cut", n: "Ct-ийн шийдвэрийн хязгаар", min: 35, max: 40, step: 1, v: 38 });
  if (M === "expr") params.push({ k: "treat", n: "Эмчилгээ (зорилтот ген)", opts: Object.entries(TREAT).map(([k, t]) => [k, `${t[0]} → ${t[1]}`]), v: "heat" }, { k: "ref", n: "Лавлах ген", opts: Object.entries(REF).map(([k, r]) => [k, r[0]]), v: "gapdh" });
  if (M === "snp") params.push({ k: "snp", n: "SNP", opts: Object.entries(SNP).map(([k, s]) => [k, s[0]]), v: "mthfr" }, { k: "n", n: "Дээжийн тоо", min: 16, max: 48, step: 8, v: 32 });
  if (M === "edna") params.push({ k: "sp", n: "Зорилтот зүйл", opts: Object.entries(SP).map(([k, s]) => [k, s[0]]), v: "taimen" }, { k: "vol", n: "Шүүсэн усны эзэлхүүн", u: "л", min: 0.5, max: 5, step: 0.5, v: 2 });
  if (M !== "snp") params.push({ k: "thr", n: "Босго (ΔRn)", min: 0.02, max: 1.5, step: 0.01, v: 0.2 }, { k: "logy", n: "Логарифм тэнхлэг", bool: true, v: true });
  const P0 = Object.fromEntries(params.map((p) => [p.k, p.v])), pv = (k) => X.p[k] ?? P0[k];

  /* ---- дээж, олшруулалт (seed-ээс бүрэн тодорхойлогдоно) ---- */
  let W = [], GRP = [], key = {};
  function amp(n0, e, R) {
    const out = new Float32Array(NC + 1); let N = n0; const bl = 0.003 * gaussR(R);
    for (let c = 0; c <= NC; c++) { out[c] = N * KF + bl + 0.003 * gaussR(R) + c * 0.00015; if (c < NC) N = N * (1 + Math.max(0, e) * (1 - N / NMAX) * (1 + 0.004 * gaussR(R))); }
    return out;
  }
  const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function build() {
    const R = rng(seed); W = []; GRP = []; key = {};
    const add = (g, n0, e, v0 = 0, ev = 0.96) => { const w = { g, n0, e, f: amp(n0, e, R), v: amp(v0, ev, R) }; W.push(w); return w; };
    if (M === "std") {
      const pr = pv("prim"), E = pr === "poor" ? 0.84 : 0.985, Eu = pr === "inh" ? 0.76 : E; key.u = 10 ** (3.3 + 2.4 * R());
      for (let k = 0; k < 6; k++) { GRP.push({ n: `10${sup(7 - k)}`, c: PAL[k], lg: 7 - k }); for (let r = 0; r < 3; r++) add(k, 10 ** (7 - k) * (1 + 0.05 * gaussR(R)), E + 0.006 * gaussR(R)); }
      GRP.push({ n: "Үл мэдэгдэх", c: PAL[6], u: 1 }); for (let r = 0; r < 3; r++) add(6, key.u * (1 + 0.05 * gaussR(R)), Eu + 0.006 * gaussR(R));
      GRP.push({ n: "NTC", c: PAL[7] }); for (let r = 0; r < 2; r++) add(7, 0, E);
    } else if (M === "diag") {
      const E = ASSAY[pv("assay")][1];
      shuffle([0, 0, 1.1, 3.0, 5.5, -1], R).forEach((lg, i) => { GRP.push({ n: `Өвчтөн ${i + 1}`, c: PAL[i], lg }); add(i, lg > 0 ? poisson(R, 10 ** lg) : 0, lg < 0 ? 0.2 : E, 3000 * (0.4 + R()), lg < 0 ? 0.22 : 0.96); });
      GRP.push({ n: "Эерэг хяналт", c: PAL[6], pc: 1 }); add(6, 1e4, E, 3000);
      GRP.push({ n: "NTC", c: PAL[7], ntc: 1 }); add(7, 0, E, 0);
    } else if (M === "expr") {
      const tr = TREAT[pv("treat")], rf = REF[pv("ref")], t0 = 10 ** 4.2, r0 = 10 ** rf[1], fr = rf[2][pv("treat")];
      GRP.push({ n: `Хяналт · ${tr[1]}`, c: PAL[0] }, { n: `Хяналт · ${rf[0].split(" ")[0]}`, c: PAL[2] }, { n: `Эмчилгээ · ${tr[1]}`, c: PAL[6] }, { n: `Эмчилгээ · ${rf[0].split(" ")[0]}`, c: PAL[4] }, { n: "NTC", c: PAL[7] });
      const bc = [0, 1, 2].map(() => Math.exp(0.15 * gaussR(R))), bt = [0, 1, 2].map(() => Math.exp(0.15 * gaussR(R)));
      bc.forEach((b) => add(0, t0 * b * Math.exp(0.1 * gaussR(R)), 0.97 + 0.004 * gaussR(R))); bc.forEach((b) => add(1, r0 * b * Math.exp(0.04 * gaussR(R)), 0.97 + 0.004 * gaussR(R)));
      bt.forEach((b) => add(2, t0 * tr[2] * b * Math.exp(0.1 * gaussR(R)), 0.97 + 0.004 * gaussR(R))); bt.forEach((b) => add(3, r0 * fr * b * Math.exp(0.04 * gaussR(R)), 0.97 + 0.004 * gaussR(R)));
      add(4, 0, 0.97); key.fc = tr[2] / fr;
    } else if (M === "snp") {
      const s = SNP[pv("snp")], q = s[3], n = pv("n"), a = s[1], b = s[2];
      GRP.push({ n: a + a, c: "#2563eb" }, { n: a + b, c: "#16a34a" }, { n: b + b, c: "#e11d48" }, { n: "NTC/тодорхойгүй", c: "#94a3b8" });
      for (let i = 0; i < n + 2; i++) {
        const ntc = i >= n, r = R(), gt = ntc ? 3 : r < (1 - q) ** 2 ? 0 : r < 1 - q * q ? 1 : 2, dna = ntc ? 0 : R() < 0.04 ? 2 : 3000 * Math.exp(0.35 * gaussR(R)), fA = [1, 0.5, 0, 0][gt];
        const tot = amp(2 * dna, 0.95, R), gF = 1 + 0.06 * gaussR(R), gV = 0.85 * (1 + 0.06 * gaussR(R));
        const f = tot.map((y, c) => Math.max(0, y) * (fA + 0.04) * gF + 0.004 * gaussR(R) + 0.05), v = tot.map((y) => Math.max(0, y) * (1 - fA + 0.04) * gV + 0.004 * gaussR(R) + 0.05);
        W.push({ g: gt, tg: gt, f: Float32Array.from(f), v: Float32Array.from(v) });
      }
    } else if (M === "edna") {
      const sp = SP[pv("sp")], vol = +pv("vol");
      SITE.forEach((s, k) => { GRP.push({ n: s, c: PAL[k] }); const lam = sp[1][k] * vol * 0.6 * 0.05, inh = k === 3, E = inh ? 0.95 - 0.04 * vol : 0.95; for (let r = 0; r < 3; r++) add(k, poisson(R, lam), E, 1000, inh ? E : 0.96); });
      GRP.push({ n: "Хээрийн хоосон", c: PAL[4], blank: 1 }); add(4, 0, 0.95, 1000);
      GRP.push({ n: "Эерэг хяналт", c: PAL[6], pc: 1 }); add(5, 1000, 0.95, 1000);
      GRP.push({ n: "NTC", c: PAL[7], ntc: 1 }); add(6, 0, 0.95, 1000);
    }
  }
  const thr = () => M === "snp" ? 0.4 : +pv("thr");
  function ct(arr, upto = cyc) {
    const t = thr();
    for (let c = 1; c <= upto; c++) if (arr[c] >= t && arr[c - 1] < t && (c >= upto || arr[c + 1] >= t)) { const y0 = arr[c - 1], y1 = arr[c]; return y0 > 1e-4 ? c - 1 + (Math.log10(t) - Math.log10(y0)) / (Math.log10(y1) - Math.log10(y0)) : c - 1 + (t - y0) / (y1 - y0); }
    return null;
  }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1), sd = (a) => { const m = mean(a); return a.length > 1 ? Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)) : 0; };
  const cts = (g, ch = "f") => W.filter((w) => w.g === g).map((w) => ct(w[ch]));

  /* ---- 3D ---- */
  const CX = -3.3, CZ = -0.3;
  X.tag(X.add(X.rbox(3.2, 1.0, 2.8, 0.12, "#e2e8f0", { r: 0.45 }), CX, 0, CZ), "Бодит хугацааны PCR термоциклер (Пельтье блок, оптик модуль)");
  X.add(X.box(3.0, 0.04, 0.12, "#1e293b"), CX, 0.93, CZ + 1.36);
  const blk = X.add(X.box(2.1, 0.1, 1.45, "#94a3b8", { m: 0.7, r: 0.35 }), CX, 1.0, CZ + 0.05); X.tag(blk, "Алюминий блок (96 нүх) — Пельтье элементээр халж хөрнө");
  X.add(X.box(2.0, 0.06, 1.36, "#f8fafc", { r: 0.5 }), CX, 1.1, CZ + 0.05);
  const plate = cvPlane(X, 1.92, 1.28, 384, 256, { tr: false }); plate.mesh.rotation.x = -Math.PI / 2; plate.mesh.position.set(CX, 1.165, CZ + 0.05); X.g.add(plate.mesh);
  X.tag(plate.mesh, "96 нүхтэй PCR хавтан — дарж бэлтгэх", () => act("load"));
  const lidG = new T.Group(); lidG.position.set(CX, 1.0, CZ - 1.4); X.g.add(lidG);
  const lid = X.rbox(3.2, 0.42, 2.8, 0.12, "#cbd5e1", { r: 0.4 }); lid.position.set(0, 0, 1.4); lidG.add(lid);
  const hnd = X.box(1.4, 0.12, 0.14, "#475569", { m: 0.4 }); hnd.position.set(0, 0.12, 2.82); lidG.add(hnd);
  X.tag(lid, "Халаагчтай таг (105 °C) — дарж нээх/хаах", () => { if (!running) lidT = lidT ? 0 : 1; });
  const disp = X.screen(1.7, 0.5, { px: 360, bg: "#06140f" }); disp.mesh.position.set(CX - 0.55, 0.52, CZ + 1.415); X.g.add(disp.mesh);
  const led = X.add(X.sphere(0.06, "#334155"), CX + 0.9, 0.5, CZ + 1.42);
  X.label("Термоциклер", [CX, 2.1, CZ - 0.6]);
  const mon = X.monitor({ w: 4.0, h: 2.5 }); X.add(mon.g, 2.4, 0, -1.6, -0.18); X.tag(mon.g, "Компьютер — флуоресценцийн муруй бодит цагаар");
  X.add(X.box(2.2, 0.06, 0.72, "#1f2937", { r: 0.5 }), 2.2, 0, 0.35);
  X.label("Флуоресценц (ΔRn)", [2.4, 4.0, -1.6]);
  // мөсөн сав, хуруу шил, пипетк
  X.tag(X.add(X.cyl(0.78, 0.62, 0.62, "#2563eb", { r: 0.4 }), -0.4, 0, 1.55), "Мөсөн сав — дээж, мастер микс 4 °C");
  X.add(X.cyl(0.72, 0.72, 0.04, "#f1f5f9", { r: 0.9 }), -0.4, 0.62, 1.55);
  const TUB = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, t = microtube(X, ["#fde68a", "#bfdbfe", "#c4b5fd", "#fecaca", "#bbf7d0", "#e5e7eb"][i]); t.position.set(-0.4 + Math.cos(a) * 0.42, 0.42, 1.55 + Math.sin(a) * 0.42); X.g.add(t); TUB.push(t.position); }
  const pip = pipette(X, "#7c3aed"); X.add(pip.g, 0.7, 0.95, 1.0); pip.g.rotation.z = 0.12; const pm = mover(pip.g);
  X.tag(pip.g, "Олон сувагт пипетк — дарж хавтан бэлтгэх", () => act("load"));
  X.add(X.bottle({ label: M === "snp" ? "TaqMan" : M === "expr" ? "RT микс" : "Мастер микс", color: "#0f766e", h: 0.9, r: 0.3 }), 0.3, 0, -2.3);
  if (M === "edna") SITE.forEach((s, k) => X.tag(X.add(X.bottle({ label: s.split(" ")[0] + (k < 2 ? (k ? "-2" : "-1") : ""), color: ["#7c9a7e", "#8a9a6e", "#6f8f8a", "#9a8a6a"][k], h: 1.1, r: 0.34 }), -0.7 + k * 0.85, 0, -2.45), `Усны дээж 1 л — ${s}`));
  else if (M === "expr") ["Хяналт", "Эмчилгээ"].forEach((s, k) => { const f = X.add(X.rbox(0.9, 0.55, 0.42, 0.06, k ? "#fecdd3" : "#dbeafe", { op: 0.85 }), -0.2 + k * 1.1, 0, -2.4); X.tag(f, `Эсийн өсгөвөрийн колба — ${s}`); });
  else X.tag(X.add(X.rbox(1.6, 0.5, 0.8, 0.06, "#f1f5f9"), -0.1, 0, -2.35), M === "diag" ? "Дээжийн хайрцаг (хамрын арчдас, VTM)" : "Геномын ДНХ-ийн дээж (10 нг/мкл)");

  /* ---- төлөв ---- */
  let running = false, done = false, cyc = 0, ph = -1, pt = 0, Tb = 25, lidK = 1, lidT = 1, loadK = 0, loading = false, monT = 0, dispT = 0, monDirty = true, recd = false;
  const nW = () => W.length;
  function drawPlate() {
    const c = plate.ctx, Wd = plate.W, H = plate.H, n = nW(), filled = Math.round(loadK * n);
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, Wd, H); c.fillStyle = "#94a3b8"; c.font = FONT(12, 700); c.textAlign = "center";
    for (let j = 0; j < 12; j++) c.fillText(j + 1, 24 + j * 30, 14);
    for (let r = 0; r < 8; r++) { c.textAlign = "left"; c.fillText("ABCDEFGH"[r], 3, 36 + r * 28); for (let j = 0; j < 12; j++) { const i = j * 8 + r, x = 24 + j * 30, y = 32 + r * 28;
      c.beginPath(); c.arc(x, y, 11, 0, 7); c.fillStyle = i < filled ? GRP[W[i].g].c : "#e2e8f0"; c.globalAlpha = i < filled ? 0.85 : 1; c.fill(); c.globalAlpha = 1; c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.5; c.stroke(); } }
    plate.refresh();
  }
  function drawDisp() {
    const ph_ = ph < 0 ? "Эхний денатураци 95 °C" : PH[ph][2];
    disp.set((c, Wd, H) => { c.fillStyle = "#7dffb2"; c.font = "700 46px ui-monospace, Consolas, monospace"; c.textAlign = "left"; c.fillText(`${Tb.toFixed(1)}°C`, 14, 50);
      c.font = "700 24px ui-monospace, Consolas, monospace"; c.fillText(running ? `Цикл ${Math.min(NC, cyc + 1)}/${NC}` : done ? "ДУУССАН" : "БЭЛЭН", 210, 36); c.fillText(running ? ph_.split(" ")[0] : `Таг ${lidT ? "нээлттэй" : "хаалттай"}`, 210, 66);
      c.strokeStyle = "#1f8a5b"; c.lineWidth = 2; c.beginPath(); const x0 = 14, w = Wd - 28, y = (t) => H - 8 - (t - 50) / 50 * 50; c.moveTo(x0, y(95)); [95, 95, 60, 60, 72, 72, 95].forEach((t, i) => c.lineTo(x0 + w * (i + 1) / 7, y(t))); c.stroke();
      if (running && ph >= 0) { c.fillStyle = "#fde047"; const xi = x0 + w * ([1, 3, 5][ph] + pt / PH[ph][1]) / 7; c.beginPath(); c.arc(xi, y(PH[ph][0]), 5, 0, 7); c.fill(); } });
  }
  function drawMon() {
    const c = mon.ctx, Wd = mon.W, H = mon.H, x0 = 120, y0 = 78, w = Wd - 170, h = H - 190, ly = !!pv("logy") && M !== "snp";
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, Wd, H); c.fillStyle = "#e2e8f0"; c.font = FONT(30, 800); c.textAlign = "left";
    const clus = M === "snp" && done;
    c.fillText(clus ? `Аллелийн ялгаралт — ${SNP[pv("snp")][0]}` : `Олшруулалтын муруй · цикл ${cyc}/${NC}${running ? " · " + (ph < 0 ? "95 °C" : PH[ph][2]) : done ? " · дууссан" : ""}`, 30, 46);
    if (clus) {
      const mx = 3.4; axes(c, x0, y0, w, h, { xt: `FAM (${SNP[pv("snp")][1]} аллель)`, yt: `VIC (${SNP[pv("snp")][2]} аллель)`, xl: (t) => (t * mx).toFixed(1), yl: (t) => (t * mx).toFixed(1), fs: 20 });
      W.forEach((w_) => { c.fillStyle = GRP[w_.g].c; c.beginPath(); c.arc(x0 + w * clamp(w_.f[NC] / mx, 0, 1), y0 + h - h * clamp(w_.v[NC] / mx, 0, 1), 9, 0, 7); c.fill(); });
    } else {
      const ymin = ly ? -3 : 0, ymax = ly ? 0.7 : 3.4, Y = (v) => y0 + h - h * clamp(((ly ? Math.log10(Math.max(v, 1e-3)) : v) - ymin) / (ymax - ymin), 0, 1), Xc = (cc) => x0 + w * cc / NC;
      axes(c, x0, y0, w, h, { nx: 8, ny: ly ? 4 : 4, xt: "Цикл", yt: "ΔRn", xl: (t) => Math.round(t * NC), yl: (t) => ly ? "10" + sup(Math.round(ymin + t * (ymax - ymin) - 0.3)) : (t * ymax).toFixed(1), fs: 20 });
      const dual = M === "diag" || M === "edna" || M === "snp";
      W.forEach((w_) => { const col = GRP[w_.g].c; for (const ch of dual ? ["v", "f"] : ["f"]) { c.strokeStyle = col; c.globalAlpha = ch === "v" ? 0.45 : 0.95; c.lineWidth = ch === "v" ? 2 : 3; c.setLineDash(ch === "v" ? [8, 6] : []); c.beginPath(); for (let k = 0; k <= cyc; k++) { const xx = Xc(k), yy = Y(w_[ch][k]); k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); } });
      c.setLineDash([]); c.globalAlpha = 1;
      if (M !== "snp") { c.strokeStyle = "#f43f5e"; c.lineWidth = 2.5; c.setLineDash([12, 8]); c.beginPath(); c.moveTo(x0, Y(thr())); c.lineTo(x0 + w, Y(thr())); c.stroke(); c.setLineDash([]); c.fillStyle = "#fb7185"; c.font = FONT(20, 700); c.textAlign = "right"; c.fillText(`босго ${thr().toFixed(2)}`, x0 + w - 6, Y(thr()) - 8); }
      if (dual) { c.fillStyle = "#94a3b8"; c.font = FONT(19, 600); c.textAlign = "left"; c.fillText(M === "snp" ? "— FAM   - - VIC" : "— FAM (зорилтот)   - - VIC/HEX (дотоод хяналт)", x0 + 8, y0 + 24); }
    }
    c.font = FONT(19, 700); c.textAlign = "left"; let lx = 30; const ly2 = H - 22;
    GRP.forEach((g) => { const tw = c.measureText(g.n).width; if (lx + tw + 30 > Wd) return; c.fillStyle = g.c; c.fillRect(lx, ly2 - 12, 16, 12); c.fillStyle = "#cbd5e1"; c.fillText(g.n, lx + 22, ly2); lx += tw + 40; });
    mon.refresh();
  }
  // хажуугийн график
  function chartMode() {
    if (M === "snp") return;
    if (M === "std" && done) { X.chartCfg({ x: "lg(хуулбар)", y: "Ct", type: "scatter", logy: false, fit: true, xr: null, yr: null, lines: [], series: [{ n: "Стандарт", c: "#2563eb" }, { n: "Үл мэдэгдэх", c: "#e11d48" }] }); return; }
    if (M === "expr" && done) { X.chartCfg({ x: "", y: "Нугалах өөрчлөлт 2^−ΔΔCt", type: "line", logy: false, fit: false, xr: null, yr: null, lines: [{ y: 1, n: "хяналт = 1", c: "#64748b" }], series: [{ n: "" }] }); return; }
    const ly = !!pv("logy");
    X.chartCfg({ x: "Цикл", y: "ΔRn", type: "line", fit: false, logy: ly, xr: [0, NC], yr: ly ? [1e-3, 5] : [0, 3.4], lines: [{ y: thr(), n: "босго", c: "#e11d48" }], series: GRP.map((g) => ({ n: g.n.length > 12 ? g.n.slice(0, 11) + "…" : g.n, c: g.c })) });
  }
  function chartData() {
    if (M === "snp") { const s = [[], [], [], []]; W.forEach((w) => s[done ? w.g : 3].push([+w.f[cyc].toFixed(3), +w.v[cyc].toFixed(3)])); s.forEach((p, i) => X.plotSet(i, p)); return; }
    if (M === "std" && done) { const st = [], un = [];
      GRP.forEach((g, gi) => { if (g.lg == null) return; cts(gi).forEach((v) => v != null && st.push([g.lg, +v.toFixed(2)])); });
      const f = X.linfit(st); if (f) cts(6).forEach((v) => v != null && un.push([+((v - f.b) / f.a).toFixed(3), +v.toFixed(2)]));
      X.plotSet(0, st); X.plotSet(1, un); return; }
    if (M === "expr" && done) { const r = exprRes(); if (r) X.bars([["Хяналт", 1, "#2563eb"], ["Эмчилгээ", +r.fc.toFixed(2), r.fc >= 1 ? "#e11d48" : "#16a34a"], ["доод", +r.lo.toFixed(2), "#fda4af"], ["дээд", +r.hi.toFixed(2), "#fda4af"]]); return; }
    const ly = !!pv("logy");
    GRP.forEach((g, gi) => { const ws = W.filter((w) => w.g === gi), pts = []; for (let k = 0; k <= cyc; k++) { const y = mean(ws.map((w) => w.f[k])); pts.push([k, +(ly ? Math.max(1e-3, y) : y).toFixed(4)]); } X.plotSet(gi, pts); });
  }
  function exprRes() {
    const c = (g) => cts(g), ok = [0, 1, 2, 3].every((g) => c(g).every((v) => v != null)); if (!ok) return null;
    const dC = [0, 1, 2].map((i) => c(0)[i] - c(1)[i]), dT = [0, 1, 2].map((i) => c(2)[i] - c(3)[i]), ddct = mean(dT) - mean(dC), s = Math.sqrt(sd(dC) ** 2 + sd(dT) ** 2);
    return { dC, dT, ddct, s, fc: 2 ** -ddct, lo: 2 ** -(ddct + s), hi: 2 ** -(ddct - s), refShift: mean(c(3)) - mean(c(1)) };
  }

  /* ---- дүгнэлт ---- */
  const fmtCt = (v) => v == null ? "—" : v.toFixed(2);
  function analyze(rec) {
    if (!done) return; let html = "";
    if (M === "std") {
      const st = []; GRP.forEach((g, gi) => { if (g.lg == null) return; cts(gi).forEach((v) => v != null && st.push([g.lg, v])); });
      const f = X.linfit(st); if (!f) { X.result("Стандартын Ct олдсонгүй — босгыг шалгана уу."); return; }
      const E = 10 ** (-1 / f.a) - 1, cu = cts(6).filter((v) => v != null), n = cu.length ? 10 ** ((mean(cu) - f.b) / f.a) : 0, err = n ? (n - key.u) / key.u * 100 : 0;
      html = `Стандарт муруй: Ct = ${f.a.toFixed(3)}·lg N + ${f.b.toFixed(2)}, R² = ${f.r2.toFixed(4)} → <b>E = 10^(−1/налалт) − 1 = ${(E * 100).toFixed(1)}%</b>${E < 0.9 || E > 1.1 ? " (90–110%-иас гадуур — праймерийг оновчлох шаардлагатай)" : " (хэвийн 90–110%)"}. Үл мэдэгдэх: Ct = ${cu.length ? mean(cu).toFixed(2) : "—"} → <b>${n ? sci(n) : "—"} хуулбар</b> (жинхэнэ ${sci(key.u)}, ${err >= 0 ? "+" : ""}${err.toFixed(0)}%)${Math.abs(err) > 40 ? " — дээжийн үр ашиг стандартаас ялгаатай (дарангуйлагч?)" : ""}. NTC: ${cts(7).every((v) => v == null) ? "сөрөг ✓" : "бохирдол!"}`;
      if (rec) { GRP.forEach((g, gi) => { const v = cts(gi).filter((x) => x != null); X.row([g.n, g.lg ?? (g.u ? +Math.log10(n || 1).toFixed(2) : "—"), v.length ? +mean(v).toFixed(2) : "—", v.length > 1 ? +sd(v).toFixed(3) : "—"]); }); }
    } else if (M === "diag") {
      const cut = pv("cut"), pc = cts(6)[0], ntc = cts(7)[0], valid = pc != null && pc < 32 && ntc == null;
      const res = GRP.slice(0, 6).map((g, gi) => { const cf = cts(gi)[0], ci = cts(gi, "v")[0]; const r = cf != null && cf <= cut ? "ЭЕРЭГ" : cf != null ? "эргэлзээтэй — давтан шинжилнэ" : ci != null && ci <= 35 ? "сөрөг" : "ХҮЧИНГҮЙ (дотоод хяналт амжилтгүй)";
        if (rec) X.row([g.n, fmtCt(cf), fmtCt(ci), r]); return [g.n, cf, r]; });
      if (rec) { X.row(["Эерэг хяналт", fmtCt(pc), fmtCt(cts(6, "v")[0]), pc != null && pc < 32 ? "хүчинтэй" : "АЛДАА"]); X.row(["NTC", fmtCt(ntc), fmtCt(cts(7, "v")[0]), ntc == null ? "хүчинтэй" : "БОХИРДОЛ"]); }
      const vl = (cf) => 10 ** ((39.6 - cf) / 3.32) * 50;
      html = `${valid ? "Гүйлт <b>хүчинтэй</b> (эерэг хяналт Ct " + fmtCt(pc) + ", NTC сөрөг)." : "<b>Гүйлт хүчингүй</b> — хяналтыг шалгана."} ` + res.map(([n, cf, r]) => `${n}: ${r === "ЭЕРЭГ" ? `<b>эерэг</b> (Ct ${cf.toFixed(1)}, ≈${sci(vl(cf), 1)} хуулбар/мл)` : r}`).join("; ") + `. Шийдвэрийн хязгаар Ct ≤ ${cut}.`;
    } else if (M === "expr") {
      const r = exprRes(); if (!r) { X.result("Зарим нүхэнд Ct олдсонгүй — босгыг шалгана уу."); return; }
      const tr = TREAT[pv("treat")], rf = REF[pv("ref")][0];
      html = `ΔCt = Ct(${tr[1]}) − Ct(${rf}): хяналт ${mean(r.dC).toFixed(2)}, эмчилгээ ${mean(r.dT).toFixed(2)} → <b>ΔΔCt = ${r.ddct.toFixed(2)} ± ${r.s.toFixed(2)}</b> → <b>нугалах өөрчлөлт 2^−ΔΔCt = ${r.fc.toFixed(2)}</b> (${r.lo.toFixed(2)}–${r.hi.toFixed(2)}; жинхэнэ ${tr[2]}×). ${r.fc > 1.5 ? `${tr[1]} ялгарал <b>нэмэгдсэн</b>` : r.fc < 0.67 ? `${tr[1]} ялгарал <b>буурсан</b>` : "мэдэгдэхүйц өөрчлөлтгүй"}.` + (Math.abs(r.refShift) > 0.5 ? ` ⚠️ Лавлах ген ${rf}-ийн Ct эмчилгээгээр ${r.refShift > 0 ? "+" : ""}${r.refShift.toFixed(2)} шилжсэн — тогтворгүй лавлах ген үр дүнг гажуудуулна!` : ` Лавлах ген ${rf} тогтвортой (ΔCt ${r.refShift.toFixed(2)}).`);
      if (rec) { [0, 1, 2].forEach((i) => X.row([`Хяналт-${i + 1}`, +cts(0)[i].toFixed(2), +cts(1)[i].toFixed(2), +r.dC[i].toFixed(2)])); [0, 1, 2].forEach((i) => X.row([`Эмчилгээ-${i + 1}`, +cts(2)[i].toFixed(2), +cts(3)[i].toFixed(2), +r.dT[i].toFixed(2)])); X.row(["ΔΔCt → 2^−ΔΔCt", +r.ddct.toFixed(2), +r.fc.toFixed(2), "×"]); }
    } else if (M === "snp") {
      const s = SNP[pv("snp")], cnt = [0, 0, 0, 0]; W.forEach((w) => cnt[w.g]++); const n = cnt[0] + cnt[1] + cnt[2], p = (2 * cnt[0] + cnt[1]) / (2 * n || 1), q = 1 - p, ex = [p * p * n, 2 * p * q * n, q * q * n];
      const chi = ex.reduce((sum, e, i) => sum + (e > 0 ? (cnt[i] - e) ** 2 / e : 0), 0), pval = 1 - erf(Math.sqrt(chi / 2));
      html = `${s[0]}: ${s[1]}${s[1]} = ${cnt[0]}, ${s[1]}${s[2]} = ${cnt[1]}, ${s[2]}${s[2]} = ${cnt[2]}${cnt[3] > 2 ? `, тодорхойгүй ${cnt[3] - 2}` : ""} → аллелийн давтамж <b>p(${s[1]}) = ${p.toFixed(3)}, q(${s[2]}) = ${q.toFixed(3)}</b>. Харди-Вайнберг: χ² = ${chi.toFixed(2)} (df = 1, p = ${pval.toFixed(2)}) → ${chi < 3.84 ? "тэнцвэрт байна" : "тэнцвэрээс хазайсан"}.`;
      if (rec) [0, 1, 2].forEach((i) => X.row([GRP[i].n, cnt[i], +(cnt[i] / (n || 1)).toFixed(3), +ex[i].toFixed(1)]));
    } else if (M === "edna") {
      const sp = SP[pv("sp")], ipcN = mean(cts(6, "v").filter((v) => v != null)) || 28.5, vol = +pv("vol");
      const r = SITE.map((s, k) => { const c = cts(k).filter((v) => v != null && v < 40), ip = mean(cts(k, "v").filter((v) => v != null)), d = ip - ipcN, N = c.length ? 10 ** ((39.6 - mean(c)) / 3.32) : 0, cpl = N / (vol * 0.6 * 0.05);
        if (rec) X.row([s, `${c.length}/3`, c.length ? +mean(c).toFixed(2) : "—", +d.toFixed(2), c.length ? Math.round(cpl) : 0]); return { s, n: c.length, ct: mean(c), inh: d > 2, cpl }; });
      if (rec) X.row(["Хээрийн хоосон", `${cts(4).filter((v) => v != null).length}/1`, fmtCt(cts(4)[0]), 0, 0]);
      const det = r.filter((x) => x.n >= 2), weak = r.filter((x) => x.n === 1), neg = r.filter((x) => !x.n);
      html = `${sp[0]}: ${det.length ? "<b>илэрсэн</b> — " + det.map((x) => `${x.s} (${x.n}/3, ≈${Math.round(x.cpl)} хуулбар/л)`).join(", ") : "2/3-аас дээш эерэг цэг алга"}${weak.length ? `; сул/эргэлзээтэй — ${weak.map((x) => x.s + " (1/3)").join(", ")}` : ""}${neg.length ? `; илрээгүй — ${neg.map((x) => x.s + (x.inh ? " ⚠️ IPC хоцорсон: дарангуйлал, худал сөрөг байж болно" : "")).join(", ")}` : ""}. Хээрийн хоосон ${cts(4)[0] == null ? "сөрөг ✓" : "эерэг — бохирдол!"}.`;
    }
    if (rec) { X.step(4); X.step(5); recd = true; }
    X.result(html);
  }

  /* ---- үйлдэл ---- */
  function doLoad() {
    if (running) { X.note("PCR явж байна", true); return; }
    if (loading) return;
    if (loadK >= 1) { X.note("Хавтан бэлэн — «Ажиллуулах» дарна уу"); return; }
    if (done) { reset_(true); }
    lidT = 1; loading = true; pm.stop();
    const pts = 6;
    for (let i = 0; i < pts; i++) { const tp = TUB[i % TUB.length], x = CX - 0.85 + 1.7 * (i + 0.5) / pts, z = CZ + 0.05 + (i % 2 ? 0.3 : -0.3);
      pm.go([tp.x, 1.5, tp.z], 0.2).go([tp.x, 0.95, tp.z], 0.14, () => pip.press(1)).go([tp.x, 1.5, tp.z], 0.14, () => pip.press(0)).go([x, 2.2, z], 0.3).go([x, 1.25, z], 0.16, () => pip.press(1))
        .wait(0.05, () => { loadK = (i + 1) / pts; drawPlate(); if (i === pts - 1) { loading = false; X.step(1); X.note("Хавтан бэлэн — тагийг хааж ажиллуулна"); } }).go([x, 2.2, z], 0.14, () => pip.press(0)); }
    pm.go([0.7, 0.95, 1.0], 0.3);
  }
  function setRun(on) {
    if (on && loadK < 1) { X.note(loading ? "Хавтан бэлтгэж дуусахыг хүлээнэ үү" : "Эхлээд хавтан бэлтгэнэ үү", true); return; }
    if (on && done) { X.note("Гүйлт дууссан — «Эхнээс» эсвэл «Хавтан бэлтгэх»-ээр шинээр эхэлнэ"); return; }
    running = on; lidT = on ? 0 : lidT; X.act("run", { on, n: on ? "Түр зогсоох" : "Ажиллуулах", icon: on ? "pause" : "play" });
    if (on) X.step(2);
  }
  function finish() {
    running = false; done = true; cyc = NC; X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); X.act("run", { disabled: true }); X.step(3);
    X.note("40 цикл дууслаа — Ct-г бүртгэнэ үү"); chartMode(); chartData(); analyze(false); monDirty = true;
  }
  function reset_(keepNote) {
    build(); running = done = false; cyc = 0; ph = -1; pt = 0; Tb = 25; loadK = 0; loading = false; lidT = 1; recd = false; pm.stop(); pip.g.position.set(0.7, 0.95, 1.0); pip.press(0);
    X.act("run", { on: false, n: "Ажиллуулах", icon: "play", disabled: false }); X.plotClear(); X.result(null); chartMode(); chartData(); drawPlate(); monDirty = true;
    if (!keepNote) X.step(0);
  }
  function act(k) {
    if (k === "load") doLoad();
    else if (k === "run") setRun(!running);
    else if (k === "rec") { if (!done) { X.note(cyc > 25 ? "Гүйлт дуусахыг хүлээнэ үү" : "Эхлээд PCR-ийг дуусгана уу", true); return; } analyze(true); }
    X.sync();
  }

  const theory = {
    std: "<p>Экспоненциал үед бүтээгдэхүүн цикл бүрт (1 + E) дахин өснө: <b>N<sub>c</sub> = N<sub>0</sub>(1 + E)<sup>c</sup></b>. Флуоресценц босгыг давах цикл <b>Ct</b> = lg(N<sub>t</sub>/N<sub>0</sub>) / lg(1 + E) тул Ct нь lg N<sub>0</sub>-оос шугаман хамаарна.</p><p>Стандарт муруй Ct = a·lg N<sub>0</sub> + b: <b>E = 10<sup>−1/a</sup> − 1</b>; 100% үр ашигт налалт a = −3.32 (10 дахин шингэрүүлэхэд Ct 3.32-оор өснө). Зөвшөөрөгдөх муж 90–110%, R² ≥ 0.98.</p>",
    diag: "<p>TaqMan зонд (FAM) зорилтот вирусын генийг, HEX/VIC зонд хүний дотоод хяналтын генийг (RNase P) нэгэн зэрэг илрүүлнэ. Ct бага байх тусам вирусын ачаалал их: 10 дахин их → Ct ≈ 3.3-аар бага.</p><p>Тайлбар: Ct ≤ хязгаар → эерэг; Ct > хязгаар → эргэлзээтэй (давтах); Ct байхгүй ба дотоод хяналт эерэг → сөрөг; хоёулаа сөрөг → дээж/ялгалт <b>хүчингүй</b>. Гүйлт хүчинтэй байхад эерэг хяналт эерэг, NTC сөрөг байх ёстой.</p>",
    expr: "<p>RNA → кДНХ (урвуу транскрипц) → qPCR. Ачааллын ялгааг лавлах (housekeeping) генээр хэвийн болгоно: ΔCt = Ct<sub>зорилтот</sub> − Ct<sub>лавлах</sub>, ΔΔCt = ΔCt<sub>эмчилгээ</sub> − ΔCt<sub>хяналт</sub>.</p><p>Ливак-Шмитгений арга (E ≈ 100%): <b>нугалах өөрчлөлт = 2<sup>−ΔΔCt</sup></b>. Лавлах ген туршилтын нөхцөлд тогтвортой байх ёстой — жишээ нь гипокси GAPDH-г, халуун цохилт β-актиныг өөрчилдөг.</p>",
    snp: "<p>Аллель тус бүрт тусгай TaqMan зонд: аллель 1 — FAM, аллель 2 — VIC. Зонд таарсан хэлхээнд холбогдож, Taq полимеразын 5′→3′ экзонуклеазаар задрахад флуоресценц ялгарна.</p><p>Төгсгөлийн флуоресценцийн FAM–VIC график дээр гурван бөөгнөрөл: <b>гомозигот 1</b> (FAM), <b>гетерозигот</b> (хоёулаа), <b>гомозигот 2</b> (VIC). Аллелийн давтамж p = (2n<sub>11</sub> + n<sub>12</sub>)/2n; Харди-Вайнберг: p² + 2pq + q² = 1, χ² &lt; 3.84 (df = 1) бол тэнцвэрт.</p>",
    edna: "<p>Загас арьс, салс, ялгадсаараа усанд ДНХ (eDNA) ялгаруулна. Усыг 0.45 мкм шүүлтүүрээр шүүж, ДНХ ялгаад зүйлд тусгай праймер/зонд (митохондрийн COI, cytb)-оор qPCR хийнэ.</p><p>Цөөн хуулбартай үед Пуассоны тархалтаар зарим давталт сөрөг гарна → 3 давталтаас ≥2 эерэг бол «илэрсэн». IPC (дотоод эерэг хяналт)-ийн Ct хоцорвол гумины хүчил зэрэг дарангуйлагч — худал сөрөг байж болно. Тул (Hucho taimen) — Монголын Улаан номд орсон, ховордсон зүйл.</p>",
  }[M];
  const steps = {
    std: ["Стандартын 10× цуврал шингэрүүлэлт (10⁷–10² хуулбар) бэлтгэнэ (бэлэн)", "Мастер микс, праймер/зонд, дээжийг хавтанд 3 давталтаар хуваарилна", "Термоциклер: 95 °C 2 мин → 40 × (95 °C → 60 °C → 72 °C)", "Экспоненциал үед босгыг тогтоож Ct-г уншина", "Ct-г бүртгэж Ct – lg(хуулбар) муруй байгуулна", "E = 10^(−1/налалт) − 1, үл мэдэгдэх дээжийг тооцно"],
    diag: ["Арчдасаас нуклейн хүчил ялгана (бэлэн)", "Дээж, эерэг хяналт, NTC-г хавтанд хуваарилна", "Термоциклерийг ажиллуулна (40 цикл)", "Босгыг тогтоож FAM ба дотоод хяналтын Ct-г уншина", "Дээж бүрийн дүгнэлтийг бүртгэнэ", "Хяналтаар гүйлтийн хүчинтэй эсэхийг шалгана"],
    expr: ["Хяналт ба эмчилгээний эсээс РНХ ялгаж, кДНХ нийлэгжүүлнэ (бэлэн)", "Зорилтот ба лавлах генийн урвалыг 3 биологийн давталтаар хуваарилна", "qPCR-ийг ажиллуулна", "Ct-г уншина", "ΔCt, ΔΔCt-г бүртгэж тооцно", "2^−ΔΔCt нугалах өөрчлөлтийг дүгнэнэ"],
    snp: ["Дээж бүрээс геномын ДНХ ялгана (бэлэн)", "Хоёр зондтой (FAM/VIC) генотипийн микс ба ДНХ-г хуваарилна", "40 цикл ажиллуулна", "Төгсгөлийн FAM–VIC кластерын графикийг харна", "Генотипийн тоог бүртгэнэ", "Аллелийн давтамж ба Харди-Вайнбергийн тэнцвэрийг шалгана"],
    edna: ["Цэг бүрээс усны дээж авч шүүнэ, ДНХ ялгана (бэлэн)", "3 давталт, хээрийн хоосон, эерэг хяналт, NTC-г хуваарилна", "qPCR-ийг ажиллуулна", "Босгоор Ct ба IPC-г уншина", "Цэг бүрийн эерэг давталтын тоог бүртгэнэ", "Зүйл илэрсэн эсэх, дарангуйлалыг дүгнэнэ"],
  }[M];
  const kit = ["Бодит хугацааны PCR термоциклер (FAM/VIC суваг)", "96 нүхтэй PCR хавтан, оптик наалт", "Микропипетк, шүүлтүүртэй үзүүр", M === "snp" ? "TaqMan генотипийн микс (2 зонд)" : M === "expr" ? "Урвуу транскриптаз, SYBR/TaqMan микс" : "qPCR мастер микс, праймер, TaqMan зонд", "Мөсөн сав", "Компьютер (шинжилгээний програм)"].concat(M === "edna" ? ["0.45 мкм шүүлтүүр, вакуум насос, 1 л усны сав"] : M === "diag" ? ["Нуклейн хүчил ялгах иж бүрдэл, VTM"] : []);
  const chart = M === "snp" ? { x: "FAM ΔRn (аллель 1)", y: "VIC ΔRn (аллель 2)", type: "scatter", xr: [0, 3.5], yr: [0, 3.5], series: [{ n: "11", c: "#2563eb" }, { n: "12", c: "#16a34a" }, { n: "22", c: "#e11d48" }, { n: "ангилаагүй", c: "#94a3b8" }] } : { x: "Цикл", y: "ΔRn", type: "line", series: [{ n: "" }] };
  const cols = { std: ["Дээж", "lg N₀", "Ct дундаж", "SD"], diag: ["Дээж", "Ct (FAM)", "Ct (IC)", "Дүгнэлт"], expr: ["Дээж", "Ct зорилтот", "Ct лавлах", "ΔCt"], snp: ["Генотип", "Тоо", "Давтамж", "HWE хүлээгдэх"], edna: ["Цэг", "Эерэг", "Ct дундаж", "IPC ΔCt", "хуулбар/л"] }[M];

  return {
    title: { std: "qPCR стандарт муруй ба үр ашиг", diag: "Бодит хугацааны PCR оношилгоо", expr: "Генийн экспресс: ΔΔCt арга", snp: "SNP генотип: TaqMan аллелийн ялгаралт", edna: "Орчны ДНХ (eDNA): зүйл илрүүлэх" }[M],
    goal: { std: "10 дахин шингэрүүлсэн стандартаар Ct – lg(хуулбар) муруй байгуулж PCR-ийн үр ашгийг тооцох, үл мэдэгдэх дээжийн хуулбарын тоог тодорхойлох.", diag: "Өвчтөний дээжийн вирусын РНХ/ДНХ-г бодит хугацааны PCR-ээр илрүүлж, дотоод ба гадаад хяналтаар дүгнэлтийн хүчинтэй эсэхийг үнэлэх.", expr: "Зорилтот генийн экспрессийн өөрчлөлтийг лавлах генээр хэвийн болгож ΔΔCt аргаар тооцох, лавлах генийн тогтвортой байдлыг үнэлэх.", snp: "Хоёр өнгийн TaqMan зондоор олон хүний SNP генотипийг тогтоож, аллелийн давтамж, Харди-Вайнбергийн тэнцвэрийг шалгах.", edna: "Голын усны дээжээс зүйлд тусгай qPCR-ээр ховор загасны (тул) орчны ДНХ-г илрүүлэх." }[M],
    kit, theory, steps, params, chart, cols,
    safety: "Бээлий, халад өмсөнө; PCR-ийн өмнөх ба дараах талбайг тусгаарлана (бүтээгдэхүүний бохирдол). Шүүлтүүртэй үзүүр хэрэглэж, хавтанг олшруулсны дараа онгойлгохгүй. Халдвартай дээжийг БАБ-2 шүүгээнд боловсруулна.",
    actions: [{ k: "load", n: "Хавтан бэлтгэх", icon: "drop" }, { k: "run", n: "Ажиллуулах", pri: true, icon: "play" }, { k: "rec", n: "Ct бүртгэх", icon: "rec" }],
    view: { pos: [0.2, 7.4, 12.2], target: [0, 1.2, -0.4] },
    reset() { reset_(); },
    onParam(k) {
      if (k === "thr" || k === "logy" || k === "cut") { chartMode(); chartData(); if (done) analyze(false); monDirty = true; return; }
      const was = loadK > 0 || done; reset_(true); if (was) X.note("Дээжийн тохиргоо өөрчлөгдлөө — хавтанг дахин бэлтгэнэ үү");
    },
    onAction: (k) => act(k),
    tick(dt) {
      pm.upd(dt);
      lidK += (lidT - lidK) * Math.min(1, dt * 3); lidG.rotation.x = -1.15 * lidK;
      let tgt = 25;
      if (running) {
        tgt = ph < 0 ? 95 : PH[ph][0]; pt += dt; const dur = ph < 0 ? 1.0 : PH[ph][1];
        if (pt >= dur) { pt = 0; if (ph < 0) ph = 0; else if (ph < 2) ph++; else { cyc++; ph = 0; monDirty = true; chartData(); if (cyc >= NC) finish(); } }
      } else if (done) tgt = 4;
      Tb += (tgt - Tb) * Math.min(1, dt * 7);
      const hot = clamp((Tb - 40) / 55, 0, 1);
      blk.material = X.mat("#94a3b8", { m: 0.7, r: 0.35, e: "#f97316", ei: Math.round(hot * 6) / 10 });
      led.material = X.mat(running ? "#22c55e" : done ? "#3b82f6" : "#334155", running || done ? { e: running ? "#22c55e" : "#3b82f6", ei: 1.3 } : {});
      dispT += dt; monT += dt;
      if (dispT > 0.12) { dispT = 0; drawDisp(); }
      if (monDirty && monT > 0.2) { monT = 0; monDirty = false; drawMon(); }
    },
    read: () => {
      const r = [["Блокийн T", Tb.toFixed(1), "°C"], ["Цикл", `${cyc}/${NC}`], ["Үе шат", running ? (ph < 0 ? "Эхний денатураци" : PH[ph][2]) : done ? "Дууссан" : loadK >= 1 ? "Бэлэн" : "Хавтан бэлтгээгүй"]];
      if (M === "snp") r.push(["Дээж", `${pv("n")} + 2 NTC`]);
      else { const g = M === "std" ? 6 : 0, v = cts(g).filter((x) => x != null); r.push([`Ct · ${GRP[g]?.n || ""}`, v.length ? mean(v).toFixed(2) : "—"]); }
      return r;
    },
    busy: () => running || loading,
    snap: () => ({ seed, c: cyc, ph, r: running, d: done, l: +loadK.toFixed(2) }),
    load(s) {
      if (!s) return; if (s.seed !== seed) { seed = s.seed; build(); }
      cyc = s.c || 0; ph = s.ph ?? -1; loadK = s.l || 0; done = !!s.d; pm.stop(); loading = false;
      if (!!s.r !== running) setRun(!!s.r); if (done) { X.act("run", { disabled: true }); lidT = 0; }
      chartMode(); chartData(); if (done) analyze(false); drawPlate(); monDirty = true;
    },
  };
});

/* ======================= petri — бичил биетний өсгөвөр ======================= */
L.sim("petri", (X, mode, sub) => {
  const T = X.T, M = sub === "bw" ? "bw" : sub === "shelf" ? "shelf" : ({ count: 1, abx: 1, biochem: 1, growth: 1, plaque: 1, fungi: 1, germ: 1, coli: 1 })[mode] ? mode : "count";
  let seed = newSeed();
  const RATE = { growth: 0.5, fungi: 4, germ: 4, shelf: 8 }[M] || 1, TMAX = { count: 48, bw: 30, plaque: 18, abx: 20, biochem: 48, coli: 24, fungi: 168, germ: 240, growth: 24, shelf: 504 }[M];
  const unitH = M === "fungi" || M === "germ" || M === "shelf" ? "хоног" : "ц", tShow = (h) => unitH === "хоног" ? (h / 24).toFixed(1) : h.toFixed(1);

  /* ---- өгөгдөл ---- */
  const SAMP = { milk: ["Түүхий сүү", 6.0, ["#fbf7ea", "#f5ecd0", "#fff7d6"]], water: ["Голын ус", 4.0, ["#fde68a", "#fbf7ea", "#fdba74", "#f5f5f4"]], meat: ["Татсан мах (суспенз)", 7.0, ["#f5ecd0", "#fbf7ea", "#e7e5e4"]] };
  const PHAGE = { t4: ["T4 (тунгалаг толбо)", 9.9, 11, 0], lam: ["λ (булингартай толбо)", 9.4, 8, 1], t7: ["T7 (том толбо)", 10.4, 15, 0] };
  const ABX = [["AMP", "Ампициллин 10 мкг", 10, 1.8], ["GEN", "Гентамицин 10 мкг", 10, 1.4], ["CIP", "Ципрофлоксацин 5 мкг", 5, 2.2], ["TET", "Тетрациклин 30 мкг", 30, 1.6], ["CHL", "Хлорамфеникол 30 мкг", 30, 2.0], ["SXT", "Триметоприм-сульфаметоксазол", 25, 1.7]];
  const BPG = [[17, 13], [15, 12], [26, 21], [15, 11], [18, 12], [16, 10]], BPS = [[29, 28], [15, 12], [21, 15], [19, 14], [18, 12], [16, 10]], BPP = [[99, 98], [15, 12], [25, 18], [99, 98], [99, 98], [99, 98]];
  const ORG = { eco: ["E. coli ATCC 25922", [18, 22, 33, 21, 24, 26], BPG], sau: ["S. aureus ATCC 25923", [30, 22, 25, 26, 24, 27], BPS], pae: ["P. aeruginosa", [6, 18, 29, 8, 6, 6], BPP], kpn: ["K. pneumoniae (ESBL, эмнэлзүйн)", [6, 19, 14, 10, 15, 6], BPG] };
  const TESTS = [["cat", "Каталаза"], ["ox", "Оксидаза"], ["ind", "Индол"], ["mr", "Метил улаан"], ["vp", "Фогес-Проскауэр"], ["cit", "Цитрат"], ["ure", "Уреаз"]];
  const BIO = { eco: ["Escherichia coli", [1, 0, 1, 1, 0, 0, 0], "Грам (−) саваа", "#f5ecd0"], kpn: ["Klebsiella pneumoniae", [1, 0, 0, 0, 1, 1, 1], "Грам (−) саваа, салстай", "#fbf7ea"], pmi: ["Proteus mirabilis", [1, 0, 0, 1, 0, 0.5, 1], "Грам (−) саваа, хөвөлттэй", "#e7e2d4"], sau: ["Staphylococcus aureus", [1, 0, 0, 1, 1, 0, 1], "Грам (+) кокк, бөөгнөрсөн", "#f6c945"], pae: ["Pseudomonas aeruginosa", [1, 1, 0, 0, 0, 1, 0], "Грам (−) саваа, ногоон пигменттэй", "#b8d8a0"] };
  const MED = { lb: ["LB (баялаг)", 1.85, 3.2, 1.4], glc: ["M9 + глюкоз", 0.8, 1.5, 2.0], lac: ["M9 + лактоз", 0.6, 1.3, 2.8] };
  const FOOD = { milk: ["Пастержуулсан сүү", -4, 7, "КОЕ/мл"], meat: ["Татсан мах", -3, 7, "КОЕ/г"], salad: ["Бэлэн салат", -2, 6, "КОЕ/г"] };
  const FUN = { ani: ["Aspergillus niger", 7, 8, 33, 46, { nat: 1.5, carb: 50, flu: 400 }, "#1f1f1f"], pen: ["Penicillium sp.", 4, 4, 24, 36, { nat: 2, carb: 0.8, flu: 300 }, "#3f8f6f"], fus: ["Fusarium sp.", 6, 5, 27, 37, { nat: 3, carb: 0.6, flu: 500 }, "#d58bb0"], rhi: ["Rhizopus stolonifer", 22, 6, 30, 42, { nat: 5, carb: 100, flu: 1000 }, "#9ca3af"] };
  const AF = { nat: ["Натамицин", [0, 1, 3, 9]], carb: ["Карбендазим", [0, 0.5, 2, 8]], flu: ["Флуконазол", [0, 16, 64, 256]] };
  const SEED = { wheat: ["Улаан буудай", 2, 26, 38, -1.2, 0.3, 800, "#c8963e"], barley: ["Арвай", 1, 24, 36, -1.35, 0.35, 720, "#d4a95a"], carrot: ["Лууван", 3, 25, 35, -0.8, 0.28, 1100, "#8b5a2b"] };
  const WATER = { tap: ["Цоргоны ус (УБ, төв)", 0, 0], well: ["Гүний худаг (гэр хороолол)", 35, 120], river: ["Туул гол (Сонгино)", 900, 4000], spring: ["Булгийн ус", 2, 15] };
  const CARD = (t, a, o, b) => t <= a || t >= b ? 0 : ((t - b) * (t - a) ** 2) / ((o - a) * ((o - a) * (t - o) - (o - b) * (o + a - 2 * t)));

  /* ---- параметр ---- */
  const params = [];
  if (M === "count") params.push({ k: "samp", n: "Дээж", opts: Object.entries(SAMP).map(([k, s]) => [k, s[0]]), v: "milk" }, { k: "vol", n: "Тарих эзэлхүүн", opts: [["0.1", "0.1 мл (гадаргууд тараах)"], ["1", "1 мл (цутгах арга)"]], v: "0.1" });
  if (M === "bw") params.push({ k: "dna", n: "Лигацийн ДНХ", u: "нг", min: 1, max: 50, step: 1, v: 10 }, { k: "ratio", n: "Инсерт : вектор", opts: [["0", "0 : 1 (зөвхөн вектор)"], ["1", "1 : 1"], ["3", "3 : 1"], ["5", "5 : 1"]], v: "3" }, { k: "comp", n: "Компетент эс", opts: [["chem", "CaCl₂ химийн (~5·10⁶ /мкг)"], ["hi", "Өндөр үр ашигтай (~10⁸ /мкг)"]], v: "chem" });
  if (M === "plaque") params.push({ k: "ph", n: "Бактериофаг", opts: Object.entries(PHAGE).map(([k, p]) => [k, p[0]]), v: "t4" }, { k: "vol", n: "Фагийн эзэлхүүн", opts: [["0.1", "0.1 мл"], ["0.2", "0.2 мл"]], v: "0.1" });
  if (M === "abx") params.push({ k: "org", n: "Нян", opts: Object.entries(ORG).map(([k, o]) => [k, o[0]]), v: "eco" }, { k: "mf", n: "Инокулят (МакФарланд)", opts: [["0.25", "0.25"], ["0.5", "0.5 (стандарт)"], ["1", "1.0"], ["2", "2.0"]], v: "0.5" }, { k: "dep", n: "Агарын зузаан", u: "мм", min: 3, max: 6, step: 0.5, v: 4 });
  if (M === "biochem") params.push({ k: "unk", n: "Үл мэдэгдэх өсгөвөр", opts: [1, 2, 3, 4, 5].map((i) => [String(i), `Дээж №${i}`]), v: "1" });
  if (M === "growth") params.push({ k: "T", n: "Температур", u: "°C", min: 15, max: 48, step: 1, v: 37 }, { k: "pH", n: "Орчны pH", min: 4.5, max: 9, step: 0.1, v: 7 }, { k: "med", n: "Тэжээлт орчин", opts: Object.entries(MED).map(([k, m]) => [k, m[0]]), v: "lb" }, { k: "auto", n: "Цаг тутам автоматаар хэмжих", bool: true, v: true });
  if (M === "shelf") params.push({ k: "food", n: "Бүтээгдэхүүн", opts: Object.entries(FOOD).map(([k, f]) => [k, f[0]]), v: "milk" }, { k: "T", n: "Хадгалах температур", u: "°C", min: 0, max: 25, step: 1, v: 4 }, { k: "n0", n: "Анхны бохирдол lg N₀", min: 1, max: 4, step: 0.1, v: 2.5 }, { k: "auto", n: "Өдөр бүр автоматаар тоолох", bool: true, v: true });
  if (M === "fungi") params.push({ k: "sp", n: "Мөөг", opts: Object.entries(FUN).map(([k, f]) => [k, f[0]]), v: "pen" }, { k: "T", n: "Температур", u: "°C", min: 5, max: 40, step: 1, v: 25 }, { k: "af", n: "Мөөгний эсрэг бодис", opts: Object.entries(AF).map(([k, a]) => [k, `${a[0]} (${a[1].slice(1).join(", ")} мг/л)`]), v: "carb" });
  if (M === "germ") params.push({ k: "sp", n: "Үр", opts: Object.entries(SEED).map(([k, s]) => [k, s[0]]), v: "wheat" }, { k: "T", n: "Температур", u: "°C", min: 4, max: 40, step: 1, v: 20 }, { k: "psi", n: "Хамгийн их усны стресс", opts: [["-0.6", "0 … −0.6 МПа"], ["-0.9", "0 … −0.9 МПа"], ["-1.2", "0 … −1.2 МПа"]], v: "-0.9" });
  if (M === "coli") params.push({ k: "w", n: "Усны дээж", opts: Object.entries(WATER).map(([k, w]) => [k, w[0]]), v: "well" }, { k: "T", n: "Инкубацийн температур", opts: [["36", "36 °C (нийт колиформ)"], ["44", "44 °C (термотолерант)"]], v: "36" });
  const P0 = Object.fromEntries(params.map((p) => [p.k, p.v])), pv = (k) => X.p[k] ?? P0[k];

  /* ---- 3D: инкубатор (нээлттэй урд талтай), шатаагч, гогцоо, пипетк ---- */
  const IX = -5.0, IZ = -1.1, IW = 2.8, IH = 3.0, ID = 2.2, inkC = M === "shelf" ? "#e0f2fe" : "#eef2f7";
  const incG = new T.Group(); incG.position.set(IX, 0, IZ); X.g.add(incG);
  [[IW, 0.12, ID, 0, 0, 0], [IW, 0.12, ID, 0, IH - 0.12, 0], [0.12, IH, ID, -IW / 2 + 0.06, 0, 0], [0.12, IH, ID, IW / 2 - 0.06, 0, 0], [IW, IH, 0.12, 0, 0, -ID / 2 + 0.06]].forEach(([w, h, d, x, y, z]) => { const b = X.box(w, h, d, inkC, { r: 0.5 }); b.position.set(x, y, z); incG.add(b); });
  const shelf = X.box(IW - 0.3, 0.05, ID - 0.3, "#cbd5e1", { m: 0.5, r: 0.4 }); shelf.position.y = 1.2; incG.add(shelf);
  const top = X.rbox(IW, 0.55, ID, 0.08, "#e2e8f0", { r: 0.45 }); top.position.y = IH; incG.add(top);
  const idisp = X.screen(1.5, 0.36, { px: 300, bg: "#04121f", fg: M === "shelf" ? "#7dd3fc" : "#fca5a5" }); idisp.mesh.position.set(-0.4, IH + 0.28, ID / 2 + 0.01); incG.add(idisp.mesh);
  const doorG = new T.Group(); doorG.position.set(-IW / 2, 0, ID / 2 + 0.02); incG.add(doorG);
  const door = X.box(IW, IH, 0.04, X.glass()); door.position.x = IW / 2; doorG.add(door);
  const dh = X.box(0.08, 0.7, 0.1, "#64748b", { m: 0.6 }); dh.position.set(IW - 0.18, 1.2, 0.06); doorG.add(dh);
  X.tag(incG, { growth: "Сэгсрэгчтэй инкубатор 200 эрг/мин", shelf: "Хөргөгч (хадгалах камер)", germ: "Ургуулах камер (харанхуй)" }[M] || "Термостат-инкубатор — дарж нээх/хаах", () => act("inc"));
  X.label({ growth: "Сэгсрэгч-инкубатор", shelf: "Хөргөгч", germ: "Ургуулах камер" }[M] || "Инкубатор", [IX, IH + 0.9, IZ]);
  const useBurn = !{ growth: 1, germ: 1, shelf: 1 }[M];
  let burn = null, loopG = null, loopMat = null, lpm = null;
  if (useBurn) {
    burn = X.burner(); X.add(burn.g, -2.4, 0, 1.3); X.tag(burn.g, "Бунзений шатаагч — асептик бүс", () => { burnOn = !burnOn; });
    loopG = new T.Group(); X.g.add(loopG); loopG.position.set(-1.6, 0.9, 1.9); loopG.rotation.z = 0.5;
    loopG.add(X.cyl(0.035, 0.035, 1.0, "#475569", { r: 0.4 }));
    const wr = X.cyl(0.007, 0.007, 0.55, "#d1d5db", { m: 0.9, r: 0.3, seg: 6 }); wr.position.y = -0.55; loopG.add(wr);
    loopMat = new T.MeshStandardMaterial({ color: X.col("#d1d5db"), metalness: 0.9, roughness: 0.3, emissive: X.col("#ff5a1f"), emissiveIntensity: 0 });
    const ring = new T.Mesh(new T.TorusGeometry(0.045, 0.008, 6, 16), loopMat); ring.position.y = -0.6; loopG.add(ring);
    X.tag(loopG, "Тарилгын гогцоо (Ni-Cr утас) — дөлөнд улайстал халааж ариутгана");
    lpm = mover(loopG);
  }
  let pip = null, pm = null;
  if ({ count: 1, bw: 1, plaque: 1, growth: 1, coli: 1, shelf: 1 }[M]) { pip = pipette(X, "#16a34a"); X.add(pip.g, -0.9, 0.95, 2.1); pip.g.rotation.z = 0.12; pm = mover(pip.g); X.tag(pip.g, "Микропипетк 100–1000 мкл"); }

  /* ---- аяганууд ---- */
  const dishSpec = { count: [4, 0.66], bw: [4, 0.66], plaque: [4, 0.66], abx: [1, 1.45], biochem: [1, 0.7], coli: [3, 0.7], fungi: [4, 0.68], germ: [4, 0.68], shelf: [3, 0.62], growth: [0, 0] }[M];
  const nD = dishSpec[0], DR = dishSpec[1], dishG = new T.Group(); X.g.add(dishG);
  const B0 = M === "biochem" ? [3.6, 0, 1.2] : M === "shelf" ? [2.9, 0, 1.3] : [2.15, 0, 0.75];
  const dishes = Array.from({ length: nD }, (_, i) => { const d = X.petri({ r: DR, agar: M === "fungi" ? "#efe2b4" : M === "germ" ? "#f5f5f4" : "#f1d9a0" }); const x = nD === 1 ? 0 : (i - (nD - 1) / 2) * DR * 2.3; d.g.position.set(x, 0, 0); dishG.add(d.g); return d; });
  dishG.position.set(...B0);
  const PIN = [IX, 1.25, IZ + 0.05], incScale = nD > 1 ? 0.36 : 0.55;
  dishes.forEach((d, i) => X.tag(d.g, { count: "Петрийн аяга (шим агар)", bw: "LB/ампициллин/X-gal/IPTG агар", plaque: "Хостын давхарга (top agar) + фаг", abx: "Мюллер-Хинтоны агар (150 мм)", biochem: "Цэвэр өсгөвөр (зураасан тарилга)", coli: "Мембран шүүлтүүр, хромоген агар", fungi: "Төмсний декстроз агар (PDA)", germ: "Шүүлтүүр цаас + PEG уусмал", shelf: "Тоолох аяга (PCA)" }[M]));
  const [noiseCv, nctx] = cv2d(256, 256);
  (() => { const R = rng(99), id = nctx.createImageData(256, 256); for (let i = 0; i < id.data.length; i += 4) { const v = 200 + R() * 55; id.data[i] = v; id.data[i + 1] = v * 0.95; id.data[i + 2] = v * 0.82; id.data[i + 3] = 40 + R() * 60; } nctx.putImageData(id, 0, 0); })();

  /* ---- төлөв ---- */
  let tH = 0, inc = false, incK = 0, prepped = false, prepping = false, burnOn = useBurn, drawT = 0, dirty = true, lastAuto = -1, data = {}, recN = 0, heat = 0, dispT = 0;
  const R0 = () => rng(seed);

  /* ---- загвар (горим бүр) ---- */
  function build() {
    const R = R0(); data = { d: [] };
    const disc = (rr = 224) => { let x, y; do { x = (R() * 2 - 1) * rr; y = (R() * 2 - 1) * rr; } while (x * x + y * y > rr * rr); return [256 + x, 256 + y]; };
    if (M === "count" || M === "plaque") {
      const pl = M === "plaque", s = pl ? PHAGE[pv("ph")] : SAMP[pv("samp")], lgN = s[1] + (pl ? 0.3 : 0.4) * gaussR(R), V = +pv("vol"); data.lgN = lgN; data.V = V;
      const e0 = Math.round(lgN) - 4;
      for (let i = 0; i < 4; i++) { const e = e0 + i, lam = 10 ** (lgN - e) * V, n = poisson(R, lam), shown = Math.min(n, 1200), cr = n > 300;
        data.d.push({ e, n, lab: `10${sup(-e)}`, c: Array.from({ length: shown }, () => { const [x, y] = disc(); return { x, y, t0: (pl ? 2.5 : 8.5) + (pl ? 1.2 : 2.5) * R() + (pl ? 0 : 1.2 * Math.abs(gaussR(R))), rf: pl ? s[2] * (0.75 + 0.5 * R()) * (cr ? 0.7 : 1) : (cr ? 2.2 : 3.5 + 4.5 * R()), col: pl ? null : s[2][Math.floor(R() * s[2].length)] }; }) }); }
    } else if (M === "bw") {
      const dna = pv("dna") / 1000, r = +pv("ratio"), te = (pv("comp") === "hi" ? 1e8 : 5e6) / (1 + pv("dna") / 25), lig = 0.15, wf = [0.03, 0.45, 0.75, 0.8][[0, 1, 3, 5].indexOf(r)];
      const tot = te * dna * lig; data.te = te * lig; data.wf = wf;
      [["100 мкл", 0.1], ["10× шингэр. 100 мкл", 0.01], ["ДНХ-гүй хяналт", 0], ["pUC19 0.1 нг", -1]].forEach(([lab, f]) => {
        const lam = f < 0 ? te * 1e-4 * 0.1 : tot * f, n = poisson(R, lam), shown = Math.min(n, 1000), w = f < 0 ? 0 : wf;
        data.d.push({ lab, f, n, c: Array.from({ length: shown }, () => { const [x, y] = disc(); return { x, y, t0: 9 + 2 * R(), rf: n > 300 ? 2.2 : 3 + 3.5 * R(), wh: R() < w }; }) }); });
    } else if (M === "abx") {
      const o = ORG[pv("org")]; data.o = o; data.disc = ABX.map((a, i) => { const ang = -Math.PI / 2 + i * Math.PI / 3, D = a[3], T0 = 5, h = 4, C0 = a[2] * 1000 / (4 * Math.PI * D * T0 * h), r0 = o[1][i] / 2, mic = o[1][i] <= 6 ? C0 * 50 : C0 * Math.exp(-(r0 * r0) / (4 * D * T0));
        return { x: 256 + Math.cos(ang) * 150, y: 256 + Math.sin(ang) * 150, code: a[0], mic, nz: 0.4 * gaussR(R) }; });
    } else if (M === "biochem") {
      const keys = shuffle_(Object.keys(BIO), R); data.org = keys[(+pv("unk") - 1) % keys.length]; data.res = {}; data.reag = false;
      const b = BIO[data.org]; data.d.push({ c: Array.from({ length: 160 }, (_, k) => { const q = k < 70 ? 0 : k < 115 ? 1 : k < 145 ? 2 : 3, a = -Math.PI / 2 + q * Math.PI / 2 + R() * 1.2, rr = 60 + R() * 150; return { x: 256 + Math.cos(a) * rr, y: 256 + Math.sin(a) * rr, t0: 0, rf: q < 2 ? 3 : 4 + 4 * R(), col: b[3] }; }) });
    } else if (M === "coli") {
      const w = WATER[pv("w")], hot = pv("T") === "44";
      [1, 10, 100].forEach((v) => { const ne = poisson(R, w[1] * v / 100), nc = poisson(R, w[2] * v / 100 * (hot ? 0.2 : 1)), no = poisson(R, (w[2] * 0.3 + 3) * v / 100 * (hot ? 0.1 : 1)), all = [];
        for (let k = 0; k < Math.min(ne + nc + no, 600); k++) { const [x, y] = disc(205); all.push({ x, y, t0: 10 + 4 * R(), rf: 3 + 3 * R(), col: k < ne ? "#3b2a8f" : k < ne + nc ? "#e1577a" : "#f3f0e6" }); }
        data.d.push({ lab: `${v} мл`, v, ne, nc, c: all }); });
    } else if (M === "fungi") {
      const f = FUN[pv("sp")], af = AF[pv("af")], phi = CARD(pv("T"), f[2], f[3], f[4]), ic = f[5][pv("af")]; data.f = f; data.phi = phi;
      af[1].forEach((C, i) => data.d.push({ C, lab: C ? `${C} мг/л` : "Хяналт", inh: 1 / (1 + (C / ic) ** 1.5), lag: phi > 0 ? 24 / Math.max(0.15, phi) : 1e9, nz: 1 + 0.04 * gaussR(R) }));
    } else if (M === "germ") {
      const s = SEED[pv("sp")], pmax = +pv("psi"); data.s = s;
      [0, 1 / 3, 2 / 3, 1].forEach((k) => { const psi = +(pmax * k).toFixed(2), seeds = [];
        for (let j = 0; j < 25; j++) { const gx = j % 5, gy = Math.floor(j / 5), pb = s[4] + s[5] * gaussR(R); seeds.push({ x: 256 + (gx - 2) * 78 + 14 * gaussR(R), y: 256 + (gy - 2) * 78 + 14 * gaussR(R), a: R() * Math.PI * 2, pb, bend: gaussR(R) }); }
        data.d.push({ psi, lab: `${psi.toFixed(1)} МПа`, seeds }); });
    } else if (M === "shelf") {
      data.meas = [];
    } else if (M === "growth") data.meas = [];
  }
  const shuffle_ = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // abx: тасалгааны голч (мм) — 2D диффуз: C(r,T₀) = M/(4πDT₀h)·e^(−r²/4DT₀) = MIC
  const T0 = () => 5 - 0.5 * Math.log2(+pv("mf") / 0.5);
  function zone(i) { const a = ABX[i], D = a[3], t0 = T0(), h = +pv("dep"), C0 = a[2] * 1000 / (4 * Math.PI * D * t0 * h), mic = data.disc[i].mic; return C0 <= mic ? 6 : Math.max(6, 2 * Math.sqrt(4 * D * t0 * Math.log(C0 / mic))); }
  const sir = (i, d) => { const [s, r] = data.o[2][i]; return d >= s ? "S" : d <= r ? "R" : "I"; };
  // өсөлт (growth): Баранийн загвар
  function muG() { const m = MED[pv("med")], phi = CARD(pv("T"), 6, 39, 47.5), pH = +pv("pH"), g = (pH - 4.2) * (pH - 9.6) / ((pH - 4.2) * (pH - 9.6) - (pH - 7) ** 2); return m[1] * phi * clamp(g, 0, 1); }
  function odAt(t) { const m = MED[pv("med")], mu = muG(); if (mu <= 0.01) return 0.02; const h0 = m[3], y0 = Math.log(0.02), ym = Math.log(m[2]), A = t + Math.log(Math.exp(-mu * t) + Math.exp(-h0) - Math.exp(-mu * t - h0)) / mu; return Math.exp(y0 + mu * A - Math.log(1 + (Math.exp(mu * A) - 1) / Math.exp(ym - y0))); }
  // хадгалах хугацаа (shelf): Ратковский √μ = b(T − Tmin)
  function lgShelf(h) { const f = FOOD[pv("food")], mu = (0.0306 * Math.max(0, pv("T") - f[1])) ** 2, ln0 = pv("n0") * Math.LN10, lnm = 9.5 * Math.LN10; if (mu < 1e-4) return pv("n0"); const h0 = 2, A = h + Math.log(Math.exp(-mu * h) + Math.exp(-h0) - Math.exp(-mu * h - h0)) / mu; return (ln0 + mu * A - Math.log(1 + (Math.exp(mu * A) - 1) / Math.exp(lnm - ln0))) / Math.LN10; }
  // мөөг: радиус (мм)
  const fR = (d) => d.lag > 1e8 ? 2.5 : clamp(2.5 + data.f[1] * data.phi * d.inh * d.nz * Math.max(0, tH - d.lag) / 24, 2.5, 43);
  // соёололт: гидротермал хугацаа θ = (ψ − ψb)(T − Tb)·t
  function tGerm(sd, psi) { const s = data.s, Tt = +pv("T"); if (Tt <= s[1] || Tt >= s[3]) return 1e9; const pb = sd.pb + Math.max(0, Tt - s[2]) * 0.09, dp = psi - pb; if (dp <= 0) return 1e9; return s[6] / (dp * (Math.min(Tt, s[2]) - s[1])); }

  /* ---- зурах ---- */
  const agarC = M === "fungi" ? "#efe2b4" : M === "germ" ? "#f1f0ec" : M === "abx" ? "#e8cf98" : M === "coli" ? "#f3d1b5" : "#f1d9a0";
  function base(c, col = agarC) { c.clearRect(0, 0, 512, 512); const g = c.createRadialGradient(230, 220, 40, 256, 256, 256); g.addColorStop(0, mix(col, "#ffffff", 0.18)); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill(); }
  function colony(c, x, y, r, col) { if (r < 0.6) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (r > 2) { c.fillStyle = "rgba(255,255,255,.4)"; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, 7); c.fill(); c.strokeStyle = "rgba(0,0,0,.12)"; c.lineWidth = 1; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } }
  const grow = (o, sp = 14) => o.rf * Math.pow(clamp((tH - o.t0) / sp, 0, 1), 0.7);
  function lawn(c, a, col = "#efe1bd") { if (a <= 0.01) return; c.save(); c.beginPath(); c.arc(256, 256, 250, 0, 7); c.clip(); c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, 512, 512); c.globalAlpha = a * 0.9; c.drawImage(noiseCv, 0, 0, 512, 512); c.restore(); c.globalAlpha = 1; }
  function note(c, txt, sub) { c.fillStyle = "rgba(30,58,138,.85)"; c.font = FONT(30, 800); c.textAlign = "center"; c.fillText(txt, 256, 488); if (sub) { c.font = FONT(26, 800); c.fillStyle = sub[1] || "#b91c1c"; c.fillText(sub[0], 256, 42); } }
  function drawDish(i) {
    const D = dishes[i], c = D.ctx, d = data.d[i];
    if (M === "count" || M === "bw" || M === "coli") {
      base(c); if (M === "coli") { c.fillStyle = "#fafaf9"; c.beginPath(); c.arc(256, 256, 215, 0, 7); c.fill(); c.strokeStyle = "rgba(37,99,235,.25)"; c.lineWidth = 1.5; for (let g = -210; g <= 210; g += 30) { c.beginPath(); c.moveTo(256 + g, 50); c.lineTo(256 + g, 462); c.moveTo(50, 256 + g); c.lineTo(462, 256 + g); c.stroke(); } }
      if (!d || !prepped) { note(c, d ? d.lab : ""); D.refresh(); return; }
      let vis = 0, nb = 0;
      for (const o of d.c) { const r = grow(o); if (r < 0.6) continue; if (r > 1.6) vis++;
        let col = o.col; if (M === "bw") { const bl = o.wh ? 0 : clamp((tH - 15) / 9, 0, 1); col = mix("#f8f6ee", "#2448a8", bl); if (!o.wh && bl > 0.5) nb++; }
        colony(c, o.x, o.y, r, col); }
      d.vis = vis; d.nb = nb;
      note(c, d.lab, d.cnt != null ? [d.cnt > 300 ? "ТТТ (>300)" : `${d.cnt} колони`, d.cnt >= 30 && d.cnt <= 300 ? "#15803d" : "#b91c1c"] : null);
    } else if (M === "plaque") {
      base(c, "#ead39a"); const la = clamp((tH - 1.5) / 4.5, 0, 1) * 0.92; lawn(c, la);
      if (prepped && d) { let vis = 0; const tb = PHAGE[pv("ph")][3];
        for (const o of d.c) { const r = o.rf * clamp((tH - o.t0) / 7, 0, 1); if (r < 0.8 || la < 0.15) continue; if (r > 2.5) vis++; c.fillStyle = "#ead39a"; c.beginPath(); c.arc(o.x, o.y, r, 0, 7); c.fill(); if (tb) { c.fillStyle = "rgba(239,225,189,.45)"; c.beginPath(); c.arc(o.x, o.y, r * 0.6, 0, 7); c.fill(); } }
        d.vis = vis; if (d.n > 1200 && la > 0.3) { c.fillStyle = "rgba(234,211,154,.75)"; c.beginPath(); c.arc(256, 256, 240, 0, 7); c.fill(); } }
      note(c, d ? d.lab : "", d?.cnt != null ? [d.cnt > 300 ? "ТТТ (>300)" : `${d.cnt} толбо`, d.cnt >= 30 && d.cnt <= 300 ? "#15803d" : "#b91c1c"] : null);
    } else if (M === "abx") {
      base(c); const la = prepped ? clamp((tH - 3) / 6, 0, 1) * 0.95 : 0; lawn(c, la, "#f2e6c4");
      if (prepped) data.disc.forEach((q, k) => { const z = zone(k) / 2 * 512 / 150; if (la > 0.15 && z > 10.5) { c.fillStyle = agarC; c.globalAlpha = Math.min(1, la * 1.2); c.beginPath(); c.arc(q.x, q.y, z, 0, 7); c.fill(); c.globalAlpha = 1; }
        c.fillStyle = "#ffffff"; c.beginPath(); c.arc(q.x, q.y, 10.5, 0, 7); c.fill(); c.strokeStyle = "#cbd5e1"; c.stroke(); c.fillStyle = "#1e293b"; c.font = FONT(9, 800); c.textAlign = "center"; c.fillText(q.code, q.x, q.y + 3);
        if (data.meas && la > 0.5) { c.fillStyle = "#1e3a8a"; c.font = FONT(18, 800); c.fillText(`${data.meas[k].toFixed(0)}`, q.x, q.y + z + 18); } });
      note(c, data.o ? data.o[0] : "");
    } else if (M === "biochem") {
      base(c, "#f0d9a8"); if (d) for (const o of d.c) colony(c, o.x, o.y, o.rf, o.col); if (data.org === "pmi") { c.strokeStyle = "rgba(200,190,170,.5)"; c.lineWidth = 3; for (let k = 1; k < 5; k++) { c.beginPath(); c.arc(256, 256, 50 * k, 0, 7); c.stroke(); } }
      if (data.org === "pae") { c.fillStyle = "rgba(80,170,90,.18)"; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill(); }
      note(c, "Цэвэр өсгөвөр");
    } else if (M === "fungi") {
      base(c); if (prepped && d) { const f = data.f, rr = fR(d) / 45 * 240, cc = f[6];
        const g = c.createRadialGradient(256, 256, 0, 256, 256, rr); g.addColorStop(0, cc); g.addColorStop(Math.max(0.05, 1 - 70 / Math.max(rr, 71)), mix(cc, "#ffffff", 0.25)); g.addColorStop(1, "rgba(255,255,255,0.85)"); c.fillStyle = g; c.beginPath(); c.arc(256, 256, rr, 0, 7); c.fill();
        c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; for (let k = 1; k * 24 < tH - d.lag && k < 9; k++) { const r2 = (2.5 + f[1] * data.phi * d.inh * d.nz * k) / 45 * 240; if (r2 < rr) { c.beginPath(); c.arc(256, 256, r2, 0, 7); c.stroke(); } }
        c.fillStyle = "#f1f5f9"; c.beginPath(); c.arc(256, 256, 13, 0, 7); c.fill(); }
      note(c, d ? d.lab : "", d && prepped ? [`⌀ ${(2 * fR(d)).toFixed(0)} мм`, "#1e3a8a"] : null);
    } else if (M === "germ") {
      base(c, "#f4f3ef"); c.strokeStyle = "rgba(0,0,0,.05)"; for (let k = 0; k < 40; k++) { c.beginPath(); c.arc(256, 256, 6 * k, 0, 7); c.stroke(); }
      if (prepped && d) { let n = 0; const s = data.s;
        for (const sd of d.seeds) { const tg = tGerm(sd, d.psi), L_ = tH > tg ? Math.min(90, (tH - tg) * 2.2 * Math.max(0.2, CARD(+pv("T"), s[1], s[2], s[3]))) : 0; if (L_ >= 11) n++;
          c.save(); c.translate(sd.x, sd.y); c.rotate(sd.a);
          if (L_ > 0) { c.strokeStyle = "#fffdf5"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(14, 0); c.quadraticCurveTo(14 + L_ * 0.5, sd.bend * L_ * 0.3, 14 + L_, sd.bend * L_ * 0.5); c.stroke(); if (L_ > 40) { c.strokeStyle = "#65a30d"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-12, 0); c.lineTo(-12 - (L_ - 40) * 0.6, -6); c.stroke(); } }
          c.fillStyle = s[7]; c.beginPath(); c.ellipse(0, 0, 15, 7, 0, 0, 7); c.fill(); c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-12, 0); c.lineTo(12, 0); c.stroke(); c.restore(); }
        d.n = n; }
      note(c, d ? d.lab : "", d && prepped ? [`${d.n || 0}/25 соёолсон`, "#15803d"] : null);
    } else if (M === "shelf") {
      base(c); const m = data.meas[data.meas.length - 1];
      if (m) { const e = Math.max(0, Math.round(m[1]) - 2 + i - 1), n = Math.min(900, Math.round(10 ** (m[1] - e) * 0.1)), R = rng(seed + i * 7 + data.meas.length);
        for (let k = 0; k < n; k++) { let x, y; do { x = (R() * 2 - 1) * 224; y = (R() * 2 - 1) * 224; } while (x * x + y * y > 224 * 224); colony(c, 256 + x, 256 + y, n > 300 ? 2.2 : 3 + 4 * R(), "#f5ecd0"); }
        note(c, `10${sup(-e)} · ${m[0].toFixed(1)} хон`, [n > 300 ? "ТТТ" : `${n} колони`, n >= 30 && n <= 300 ? "#15803d" : "#b91c1c"]); }
      else note(c, "—");
    }
    D.refresh();
  }
  const drawAll = () => { for (let i = 0; i < nD; i++) drawDish(i); };

  /* ---- горим тус бүрийн нэмэлт 3D ---- */
  const tubes = [];
  let rk = null, flask = null, spec = null, cuv = null, plat = null, strip = null, slide = null, bub = null, prod = null, funnel = null, pump = null;
  if (M === "count" || M === "plaque" || M === "bw") {
    rk = X.rack(5, { gap: 0.42 }); X.add(rk.g, -0.6, 0, -1.4); X.tag(rk.g, M === "bw" ? "Трансформацийн хуруу шил (SOC, 37 °C)" : "Цуврал шингэрүүлэлт: 9 мл физиологийн уусмал");
    rk.slots.forEach((s, i) => { const v = X.vessel("tube", { r: 0.13, h: 1.25, color: M === "plaque" ? "#fde68a" : i ? "#eef6ff" : "#fef3c7", op: 0.55, level: 0.62 }); X.add(v.g, -0.6 + s[0], 0.08, -1.4); tubes.push(v); });
    X.add(X.bottle({ label: M === "bw" ? "X-gal" : M === "plaque" ? "Хост E. coli" : "Физ. уусмал", color: "#0e7490", h: 1.0 }), 0.9, 0, -2.4);
  }
  if (M === "biochem") {
    rk = X.rack(5, { gap: 0.5 }); X.add(rk.g, 0.0, 0, -1.2); X.tag(rk.g, "Биохимийн тестийн хуруу шилүүд");
    const c0 = ["#f3e2a6", "#f2d18a", "#f2d18a", "#2f8f4e", "#f4b183"];
    rk.slots.forEach((s, i) => { const v = X.vessel("tube", { r: 0.15, h: 1.3, color: c0[i], op: 0.85, level: i === 3 ? 0.45 : 0.6 }); X.add(v.g, s[0], 0.08, -1.2); tubes.push(v); X.tag(v.g, ["Триптоны шөл → Ковачийн урвалж (индол)", "MR-VP шөл → метил улаан", "MR-VP шөл → α-нафтол + KOH (VP)", "Симмонсын цитрат агар (налуу)", "Кристенсений мочевин агар (уреаз)"][i]); });
    slide = X.add(X.box(1.0, 0.03, 0.4, X.glass()), 1.9, 0, 1.6); X.tag(slide, "Шилэн хавтан — 3% H₂O₂ (каталаза)");
    bub = X.bubbles({ x: 1.9, z: 1.6, r: 0.08, y0: 0.04, y1: 0.35, size: 0.02, n: 30, speed: 0.5 });
    strip = cvPlane(X, 0.9, 0.3, 192, 64, { lit: true }); strip.mesh.rotation.x = -Math.PI / 2; strip.mesh.position.set(1.9, 0.012, 2.25); X.g.add(strip.mesh); X.tag(strip.mesh, "Оксидазын цаас (TMPD)");
    X.add(X.bottle({ label: "Ковач", color: "#7f1d1d", h: 0.8, r: 0.26 }), 2.3, 0, -2.3); X.add(X.bottle({ label: "H₂O₂ 3%", color: "#78350f", h: 0.9, r: 0.28 }), 3.1, 0, -2.4); X.add(X.bottle({ label: "KOH", color: "#334155", h: 0.8, r: 0.26 }), 3.9, 0, -2.3);
  }
  if (M === "growth") {
    plat = X.box(2.2, 0.08, 1.6, "#94a3b8", { m: 0.5 }); plat.position.set(0, 0.14, 0.05); incG.add(plat);
    flask = X.vessel("flask", { r: 0.62, h: 1.5, color: "#f3e3a2", op: 0.35, level: 0.32 }); flask.g.position.set(0, 0.22, 0.05); incG.add(flask.g); X.tag(flask.g, "Эрленмейерийн колба 250 мл (50 мл орчин)");
    spec = X.device({ w: 2.4, h: 1.1, d: 1.9, color: "#e2e8f0", label: "Спектрофотометр", screen: { w: 1.5, h: 0.42, y: 0.75, px: 320 }, knobs: [[0.95, 0.35]] }); X.add(spec.g, 1.6, 0, 0.2, -0.15); X.tag(spec.g, "Спектрофотометр λ = 600 нм");
    cuv = X.add(X.box(0.14, 0.42, 0.14, "#f3e3a2", { op: 0.6 }), 1.3, 1.1, -0.1); X.tag(cuv, "Кювет (1 см)");
    X.add(X.bottle({ label: MED[pv("med")][0].split(" ")[0], color: "#a16207", h: 1.1 }), 3.6, 0, -2.2);
  }
  if (M === "shelf") {
    prod = new T.Group(); prod.position.set(IX - 0.45, 0.12, IZ + 0.2); X.g.add(prod);
    const bx = X.box(0.55, 0.95, 0.55, "#f8fafc", { r: 0.6 }); prod.add(bx); const rf = X.box(0.56, 0.18, 0.56, "#2563eb"); rf.position.y = 0.95; prod.add(rf);
    X.tag(prod, "Бүтээгдэхүүний дээж"); const p2 = prod.clone(); p2.position.x = IX + 0.45; X.g.add(p2);
  }
  if (M === "coli") {
    flask = X.vessel("flask", { r: 0.7, h: 1.6, color: "#d6e4f0", op: 0.3, level: 0.12 }); X.add(flask.g, 0.2, 0, -1.4); X.tag(flask.g, "Вакуум колба");
    funnel = X.lathe([[0.22, 0], [0.25, 0.1], [0.42, 0.9], [0.44, 0.95]], X.glass()); funnel.position.set(0.2, 1.62, -1.4); X.g.add(funnel); X.tag(funnel, "Шүүлтүүрийн юүлүүр (0.45 мкм мембран)");
    X.add(X.cyl(0.25, 0.25, 0.08, "#94a3b8", { m: 0.6 }), 0.2, 1.56, -1.4);
    pump = X.device({ w: 1.4, h: 0.9, d: 1.1, color: "#475569", label: "Вакуум", labelColor: "#e2e8f0", screen: false, knobs: [[0.45, 0.3, "#ef4444"]] }); X.add(pump.g, -1.5, 0, -1.9);
    X.tube([[-1.0, 0.6, -1.5], [-0.6, 0.9, -1.4], [-0.25, 1.15, -1.4]], 0.04, "#fca5a5", { op: 0.8 });
    X.add(X.bottle({ label: "Дээж 100 мл", color: "#93c5fd", h: 1.1, amber: false }), 1.5, 0, -2.3);
  }
  if (M === "abx") { X.add(X.bottle({ label: "МФ 0.5", color: "#e5e7eb", h: 0.9, r: 0.26, amber: false }), 0.4, 0, -2.2); X.tag(X.add(X.box(0.9, 0.5, 0.5, "#1e293b"), -0.6, 0, -2.2), "Диск тараагч (6 антибиотик)"); }
  if (M === "fungi" || M === "germ") X.add(X.bottle({ label: M === "germ" ? "PEG 6000" : AF[pv("af")][0].slice(0, 8), color: "#4d7c0f", h: 1.0 }), 0.3, 0, -2.3);
  const lblT = X.label("", [IX + 2.2, IH + 0.1, IZ + 1.0], { cls: "big" });

  /* ---- үйлдэл ---- */
  function prep() {
    if (prepped || prepping) { X.note(prepped ? "Аль хэдийн бэлтгэсэн — «Эхнээс» дарж шинээр эхэлнэ" : "Бэлтгэж байна…"); return; }
    if (M === "shelf") return;
    prepping = true; const fin = () => { prepping = false; prepped = true; X.step(M === "growth" ? 0 : 1); dirty = true; X.note("Бэлэн — инкубацлана уу"); };
    const dp = (i) => [B0[0] + dishes[i].g.position.x, 0.6, B0[2]];
    if (lpm && M !== "count" && M !== "plaque" && M !== "bw") { // гогцоо: дөлөнд → аяга/хуруу шил
      lpm.stop(); lpm.go([-2.4, 2.1, 1.3], 0.35, () => (heat = 1)).wait(0.5);
      if (M === "biochem") tubes.forEach((v, i) => { const p = v.g.position; lpm.go([p.x, 1.9, p.z], 0.25).go([p.x, 1.25, p.z], 0.2).go([p.x, 1.9, p.z], 0.2); });
      else for (let i = 0; i < Math.max(1, nD); i++) { const p = dp(i); lpm.go([p[0] - 0.3, 0.75, p[2]], 0.25).go([p[0] + 0.3, 0.75, p[2] + 0.2], 0.25).go([p[0] - 0.2, 0.75, p[2] - 0.2], 0.2); }
      lpm.go([-2.4, 2.1, 1.3], 0.3, () => (heat = 1)).wait(0.3).go([-1.6, 0.9, 1.9], 0.3, fin);
    } else if (pm) { pm.stop();
      if (M === "growth") { const fp = [IX, 1.9, IZ + 0.05]; doorT = 1; pm.go([fp[0], 2.4, fp[2] + 1.6], 0.4).go(fp, 0.35, () => pip.press(1)).wait(0.2, () => pip.press(0)).go([-0.9, 0.95, 2.1], 0.5, () => { fin(); doorT = 0; }); }
      else { tubes.forEach((v, i) => { if (i === tubes.length - 1) return; const a = v.g.position, b = tubes[i + 1].g.position; pm.go([a.x, 1.9, a.z], 0.18).go([a.x, 1.15, a.z], 0.12, () => pip.press(1)).go([b.x, 1.9, b.z], 0.2).go([b.x, 1.15, b.z], 0.12, () => pip.press(0)); });
        for (let i = 0; i < nD; i++) { const p = dp(i); pm.go([p[0], 1.6, p[2]], 0.22).go([p[0], 0.75, p[2]], 0.14, () => pip.press(1)).wait(0.08, () => pip.press(0)); }
        if (lpm && M !== "coli") { lpm.stop().go([-2.4, 2.1, 1.3], 0.3, () => (heat = 1)).wait(0.4); for (let i = 0; i < nD; i++) { const p = dp(i); lpm.go([p[0] - 0.35, 0.72, p[2]], 0.2).go([p[0] + 0.35, 0.72, p[2]], 0.2); } lpm.go([-1.6, 0.9, 1.9], 0.3); }
        pm.go([-0.9, 0.95, 2.1], 0.35, fin); }
    } else { // germ: үр тавих
      let k = 0; const iv = X.anim((dt) => { k += dt; if (k > 1.2) { X._anims.splice(X._anims.indexOf(iv), 1); fin(); } });
    }
  }
  let doorT = 0, doorK = 0;
  function setInc(on) {
    if (on && !prepped && M !== "shelf") { X.note(prepping ? "Бэлтгэж дуусахыг хүлээнэ үү" : "Эхлээд тарьж/бэлтгэнэ үү", true); return; }
    if (on && tH >= TMAX) { X.note(`Хамгийн их хугацаа (${tShow(TMAX)} ${unitH}) хүрсэн`); return; }
    inc = on; X.act("inc", { on, n: on ? "Зогсоох" : M === "shelf" ? "Хадгалах" : "Инкубацлах", icon: on ? "pause" : "timer" });
    if (on) X.step(M === "shelf" || M === "growth" ? 1 : 2); else dirty = true;
  }
  function act(k) {
    if (k === "prep") prep();
    else if (k === "inc") setInc(!inc);
    else if (k === "reag") reagents();
    else if (k === "rec") record();
    X.sync();
  }
  function reagents() {
    if (M !== "biochem") return; if (!prepped) { X.note("Эхлээд тарина уу", true); return; }
    if (tH < 18) { X.note("Индол, MR, VP-д 24–48 ц инкубаци шаардлагатай", true); return; }
    data.reag = true; dirty = true; X.step(3); X.note("Ковач, метил улаан, Барритын урвалж нэмж, каталаза/оксидазыг шалгалаа");
  }
  function counts() { // тоолох мөчид харагдах колони
    data.d.forEach((d, i) => { drawDish(i); d.cnt = d.vis; });
  }
  function record() {
    if (M === "shelf") { const d = tH / 24, lg = lgShelf(tH) + 0.12 * X.noise(1); data.meas.push([+d.toFixed(2), +lg.toFixed(2)]); X.row([+d.toFixed(1), +pv("T"), +lg.toFixed(2), sci(10 ** lg, 1), lg >= FOOD[pv("food")][2] ? "хэтэрсэн" : "хэвийн"]); X.plotSet(0, data.meas); X.step(2); dirty = true; analyze(); return; }
    if (M === "growth") { if (!prepped) { X.note("Эхлээд тарина уу", true); return; } measOD(true); return; }
    if (!prepped) { X.note("Эхлээд тарьж бэлтгэнэ үү", true); return; }
    if (inc) setInc(false);
    if ({ count: 1, bw: 1, plaque: 1, coli: 1 }[M] && tH < 12) X.note("Колони/толбо бүрэн ургаагүй — дутуу тоолж магадгүй", true);
    if (M === "count" || M === "plaque") { counts(); data.d.forEach((d) => X.row([d.lab, +data.V, d.cnt > 300 ? "ТТТ" : d.cnt, d.cnt >= 30 && d.cnt <= 300 ? "тийм" : "үгүй", d.cnt >= 30 && d.cnt <= 300 ? sci(d.cnt / (data.V * 10 ** -d.e), 2) : "—"])); }
    else if (M === "bw") { counts(); data.d.forEach((d) => { const w = d.c.filter((o) => o.wh && grow(o) > 1.6).length; d.cnt = d.vis; X.row([d.lab, Math.max(0, d.vis - w), w, d.vis, d.f > 0 && d.vis ? sci(d.vis / (pv("dna") / 1000 * d.f), 1) : "—"]); }); }
    else if (M === "coli") { data.d.forEach((d, i) => { drawDish(i); const vis = d.c.filter((o) => grow(o) > 1.6); d.ce = vis.filter((o) => o.col === "#3b2a8f").length; d.cc = vis.filter((o) => o.col === "#e1577a").length; d.cnt = vis.length; X.row([d.lab, d.ce, d.cc, d.ce + d.cc <= 200 ? Math.round(d.ce * 100 / d.v) : "ТТТ", d.ce + d.cc <= 200 ? Math.round((d.ce + d.cc) * 100 / d.v) : "ТТТ"]); }); }
    else if (M === "abx") { if (tH < 12) { X.note("Нянгийн давхарга хангалттай ургаагүй", true); return; } data.meas = data.disc.map((q, k) => Math.round(zone(k) + q.nz)); ABX.forEach((a, k) => X.row([a[1], data.meas[k], sir(k, data.meas[k])])); X.bars(ABX.map((a, k) => [a[0], data.meas[k], { S: "#16a34a", I: "#f59e0b", R: "#dc2626" }[sir(k, data.meas[k])]])); }
    else if (M === "biochem") { if (!data.reag) { X.note("Урвалж нэмж, тестүүдийг уншина уу", true); return; } const b = BIO[data.org]; TESTS.forEach((t, k) => X.row([t[1], b[1][k] === 1 ? "+" : b[1][k] ? "±" : "−", obs(k)])); X.bars(TESTS.map((t, k) => [t[0].toUpperCase(), b[1][k], b[1][k] ? "#e11d48" : "#94a3b8"])); }
    else if (M === "fungi") { const day = tH / 24; data.d.forEach((d, i) => { const D = 2 * fR(d) + X.noise(0.4); X.row([+day.toFixed(1), d.lab, +D.toFixed(1)]); (data.fm ||= [[], [], [], []])[i].push([+day.toFixed(2), +D.toFixed(1)]); X.plotSet(i, data.fm[i]); }); }
    else if (M === "germ") { const day = tH / 24; data.d.forEach((d, i) => { drawDish(i); X.row([+day.toFixed(1), d.psi, d.n, +(d.n / 25 * 100).toFixed(0)]); }); }
    recN++; X.step(M === "count" || M === "plaque" || M === "bw" || M === "coli" || M === "abx" ? 3 : 4); dirty = true; analyze(true);
  }
  function obs(k) { const b = BIO[data.org], v = b[1][k]; return [["хөөсөрнө (O₂)", "бөмбөлөггүй"], ["хар нил ягаан", "өнгөгүй"], ["улаан цагираг", "шар цагираг"], ["улаан", "шар"], ["ягаан-улаан", "өнгөгүй/хүрэн"], ["хөх", "ногоон"], ["ягаан", "шар"]][k][v >= 1 ? 0 : v > 0 ? 0 : 1] + (v > 0 && v < 1 ? " (сул)" : ""); }
  function measOD(rec) {
    const od = odAt(tH) * (1 + X.noise(0.02)) + X.noise(0.003), shown = od > 1 ? od : od; data.meas.push([+tH.toFixed(2), +Math.max(0.005, shown).toFixed(4)]); X.plotSet(0, data.meas);
    if (pm && !pm.busy) { pm.go([IX + 1.3, 2.2, IZ + 1.5], 0.25).go([1.3, 1.9, -0.1], 0.3, () => pip.press(1)).wait(0.1, () => pip.press(0)).go([-0.9, 0.95, 2.1], 0.35); }
    X.row([+tH.toFixed(1), +shown.toFixed(3), +Math.log(Math.max(0.005, shown)).toFixed(3), od > 1 ? "1:10 шингэрүүлж ×10" : ""]); X.step(3); if (data.meas.length >= 6) X.step(4); analyze(rec);
  }

  /* ---- дүгнэлт ---- */
  function analyze(rec) {
    let html = "";
    if (M === "count" || M === "plaque") {
      const ok = data.d.filter((d) => d.cnt != null && d.cnt >= 30 && d.cnt <= 300); if (!data.d.some((d) => d.cnt != null)) return;
      const u = M === "plaque" ? "ТҮН/мл (PFU/мл)" : "КОЕ/мл";
      if (!ok.length) html = "30–300 мужид орох аяга алга — шингэрүүлэлт эсвэл тарих эзэлхүүнийг өөрчилнө үү.";
      else { const d1 = Math.max(...ok.map((d) => 10 ** -d.e)), sum = ok.reduce((s, d) => s + d.cnt, 0), n1 = ok.filter((d) => 10 ** -d.e === d1).length, n2 = ok.length - n1, N = sum / (data.V * (n1 + 0.1 * n2) * d1);
        html = `Тоологдох аяга: ${ok.map((d) => `${d.lab} → ${d.cnt}`).join(", ")}. N = ΣC / (V·(n₁ + 0.1n₂)·d) = ${sum} / (${data.V}·${(n1 + 0.1 * n2).toFixed(1)}·${sci(d1, 0)}) = <b>${sci(N, 2)} ${u}</b> (жинхэнэ ${sci(10 ** data.lgN, 2)}, lg-ийн зөрүү ${(Math.log10(N) - data.lgN).toFixed(2)}).`; }
      X.bars(data.d.map((d) => [d.lab, Math.min(400, d.cnt ?? 0), d.cnt >= 30 && d.cnt <= 300 ? "#16a34a" : "#94a3b8"]));
    } else if (M === "bw") {
      const p1 = data.d[0], p2 = data.d[1]; if (p1.cnt == null) return; const use = p1.cnt <= 300 ? p1 : p2, w = use.c.filter((o) => o.wh && grow(o) > 1.6).length, bl = use.cnt - w;
      const te = use.cnt / (pv("dna") / 1000 * use.f);
      html = `${use.lab}: цэнхэр ${bl}, цагаан ${w} → <b>рекомбинант (цагаан) ${(w / Math.max(1, use.cnt) * 100).toFixed(0)}%</b>. Трансформацийн үр ашиг = колони / мкг ДНХ (тарьсан хэсэг) = ${use.cnt} / (${(pv("dna") / 1000).toFixed(3)} мкг × ${use.f}) = <b>${sci(te, 1)} /мкг</b> (лигацийн ДНХ). pUC19 хяналт: ${data.d[3].cnt} колони → ${sci(data.d[3].cnt / (1e-4 * 0.1), 1)} /мкг. ДНХ-гүй хяналт: ${data.d[2].cnt} (ампициллин ажиллаж байна ✓).${tH < 20 ? " ⚠️ Цэнхэр өнгө бүрэн гараагүй — 4 °C-д хэдэн цаг байлгаад дахин тоол." : ""}`;
      X.bars(data.d.flatMap((d, i) => { const w2 = d.c.filter((o) => o.wh && grow(o) > 1.6).length; return [[`Ц${i + 1}`, Math.max(0, (d.cnt || 0) - w2), "#2448a8"], [`Цг${i + 1}`, w2, "#cbd5e1"]]; }));
    } else if (M === "coli") {
      const ok = data.d.filter((d) => d.cnt != null && d.cnt <= 200); if (!ok.length) return; const best = ok.find((d) => d.ce + d.cc >= 20 && d.ce + d.cc <= 80) || ok[ok.length - 1];
      const ec = best.ce * 100 / best.v, cf = (best.ce + best.cc) * 100 / best.v, w = WATER[pv("w")];
      html = `${best.lab} мембран: E. coli (хөх-ягаан) ${best.ce}, бусад колиформ (ягаан-улаан) ${best.cc} → <b>E. coli ${Math.round(ec)} КОЕ/100 мл</b>, нийт колиформ ${Math.round(cf)} КОЕ/100 мл. MNS 0900:2018 ундны ус: E. coli ба колиформ 100 мл-т <b>илрэхгүй</b> байх ёстой → ${ec === 0 && cf === 0 ? "<b>стандарт хангана</b>" : "<b>стандарт хангахгүй — ундны усанд тохиромжгүй</b> (бохир усны бохирдол)"}.${pv("T") === "44" ? " 44 °C-д зөвхөн термотолерант (гэдэсний гаралтай) колиформ ургана." : ""}`;
      X.bars(data.d.flatMap((d) => [[`${d.v}мл E`, d.ce ?? 0, "#3b2a8f"], [`${d.v}мл К`, d.cc ?? 0, "#e1577a"]]));
    } else if (M === "abx") {
      if (!data.meas) return;
      html = `${data.o[0]}, МакФарланд ${pv("mf")}, агар ${pv("dep")} мм: ` + ABX.map((a, k) => `${a[0]} ${data.meas[k]} мм — <b>${sir(k, data.meas[k])}</b>`).join(", ") + `. Мэдрэг (S): ${ABX.filter((a, k) => sir(k, data.meas[k]) === "S").map((a) => a[0]).join(", ") || "алга"}.` + (pv("mf") !== "0.5" || pv("dep") !== 4 ? " ⚠️ Стандарт бус нөхцөл (МФ 0.5, 4 мм биш) — тасалгааны голч гажиж, буруу ангилал өгнө." : "");
    } else if (M === "biochem") {
      if (!data.reag || !recN) return; const b = BIO[data.org], sc = Object.entries(BIO).map(([k, o]) => [k, o[1].reduce((sum, v, i) => sum + 1 - Math.abs(v - b[1][i]), 0)]).sort((a, c) => c[1] - a[1]);
      html = `Грам будалт: ${b[2]}. Тестийн загвар: ${TESTS.map((t, k) => `${t[1]} ${b[1][k] === 1 ? "+" : b[1][k] ? "±" : "−"}`).join(", ")} → <b>${BIO[sc[0][0]][0]}</b> (${sc[0][1].toFixed(1)}/7 таарлаа; дараагийнх ${BIO[sc[1][0]][0]} ${sc[1][1].toFixed(1)}/7).`;
    } else if (M === "growth") {
      const m = data.meas; if (m.length < 4) { X.result(null); return; }
      let best = null; for (let i = 0; i + 2 < m.length; i++) { const f = X.linfit(m.slice(i, i + 3).map(([t, o]) => [t, Math.log(o)])); if (f && (!best || f.a > best.f.a)) best = { f, i }; }
      if (!best || best.f.a < 0.02) { html = `Өсөлт ажиглагдсангүй (μ ≈ 0) — ${muG() <= 0.01 ? "температур/pH өсөлтийн мужаас гадуур" : "хэмжилтээ үргэлжлүүлнэ үү"}.`; }
      else { const mu = best.f.a, g = Math.LN2 / mu * 60, lag = (Math.log(m[0][1]) - best.f.b) / mu, odm = Math.max(...m.map((x) => x[1]));
        html = `Экспоненциал үеийн налалт ln(OD)/t → <b>μ = ${mu.toFixed(2)} ц⁻¹</b>, <b>үеийн хугацаа g = ln2/μ = ${g.toFixed(0)} мин</b>; лаг үе ≈ ${Math.max(0, lag).toFixed(1)} ц; хамгийн их OD₆₀₀ ≈ ${odm.toFixed(2)}${odm > 0.9 * MED[pv("med")][2] ? " (тогтвортой үе)" : ""}. Нөхцөл: ${pv("T")} °C, pH ${(+pv("pH")).toFixed(1)}, ${MED[pv("med")][0]}.`; }
    } else if (M === "shelf") {
      const m = data.meas, f = FOOD[pv("food")]; if (!m.length) return; let cross = null;
      for (let i = 1; i < m.length; i++) if (m[i][1] >= f[2] && m[i - 1][1] < f[2]) cross = m[i - 1][0] + (f[2] - m[i - 1][1]) / (m[i][1] - m[i - 1][1]) * (m[i][0] - m[i - 1][0]);
      let pred = null; for (let h = 0; h <= 24 * 60; h += 2) if (lgShelf(h) >= f[2]) { pred = h / 24; break; }
      html = `${f[0]}, ${pv("T")} °C: ${cross != null ? `хэмжилтээр хязгаар (10${sup(f[2])} ${f[3]})-т <b>${cross.toFixed(1)} хоногт</b> хүрсэн` : `хязгаар 10${sup(f[2])} ${f[3]}-т хараахан хүрээгүй (одоо lg N = ${m[m.length - 1][1]})`}. Загварын таамаг: хадгалах хугацаа ≈ <b>${pred != null ? pred.toFixed(1) + " хоног" : "> 60 хоног"}</b> (√μ = b(T − T<sub>min</sub>), T<sub>min</sub> = ${f[1]} °C).`;
    } else if (M === "fungi") {
      const fm = data.fm; if (!fm || fm[0].length < 2) { html = fm ? "Дахин хэмжиж (дараагийн хоногт) өсөлтийн хурдыг тооцно." : ""; if (!html) return; }
      else { const rate = fm.map((p) => { const q = p.filter((x) => x[1] > 6); const f = q.length >= 2 ? X.linfit(q) : null; return f ? f.a : 0; }), last = fm.map((p) => p[p.length - 1][1]);
        const inh = last.map((D) => (last[0] - D) / Math.max(1, last[0] - 5) * 100), af = AF[pv("af")];
        html = `${data.f[0]}, ${pv("T")} °C: хяналтын радиаль өсөлт <b>${(rate[0] / 2).toFixed(1)} мм/хоног</b> (голч ${rate[0].toFixed(1)} мм/хоног). ${af[0]}: ` + data.d.slice(1).map((d, i) => `${d.C} мг/л → дарангуйлал <b>${clamp(inh[i + 1], 0, 100).toFixed(0)}%</b>`).join(", ") + ` (I = (D<sub>хяналт</sub> − D)/(D<sub>хяналт</sub> − D<sub>залгаас</sub>)·100).${data.phi < 0.15 ? " ⚠️ Температур тохиромжгүй — өсөлт маш удаан." : ""}`; }
    } else if (M === "germ") {
      const s = data.s, res = data.d.map((d) => { const ts = d.seeds.map((sd) => tGerm(sd, d.psi)).sort((a, b) => a - b), t50 = ts[12] < 1e8 ? ts[12] : null; return { psi: d.psi, n: d.n || 0, t50 }; });
      const pts = res.filter((r) => r.t50 && r.t50 < tH).map((r) => [r.psi, 24 / r.t50]), f = pts.length >= 2 ? X.linfit(pts) : null;
      html = `${s[0]}, ${pv("T")} °C: ` + res.map((r) => `${r.psi.toFixed(1)} МПа → ${(r.n / 25 * 100).toFixed(0)}%${r.t50 && r.t50 < tH ? ` (T₅₀ = ${(r.t50 / 24).toFixed(1)} хон)` : ""}`).join("; ") + (f ? `. Соёололтын хурд 1/T₅₀ ~ ψ шугаман: <b>ψ<sub>b</sub>(50) ≈ ${(-f.b / f.a).toFixed(2)} МПа</b> (усны стрессийн суурь потенциал).` : ". Усны стресс ихсэх тусам соёололт удааширч, эцсийн хувь буурна.");
    }
    if (html) X.result(html);
    if (rec) X.step(M === "count" || M === "plaque" || M === "bw" || M === "coli" || M === "abx" ? 4 : 5);
  }

  /* ---- онол, текст ---- */
  const TXT = {
    count: ["Цуврал шингэрүүлэлт ба колони тоолох арга", "Дээжийн амьд нянгийн тоог (КОЕ/мл) цуврал шингэрүүлэлт ба хавтгай тарилгаар тодорхойлох.", "<p>Колони үүсгэх нэгж (КОЕ) — нэг амьд эс эсвэл бөөгнөрөл нэг колони үүсгэнэ гэж үзнэ. 10× цуврал шингэрүүлэлтээр (1 мл + 9 мл) аяга бүрт <b>30–300</b> колони орох шингэрүүлэлтийг сонгоно (цөөн бол статистик алдаа их, олон бол колони давхцана).</p><p><b>N = C / (V·d)</b>, V — тарьсан эзэлхүүн (мл), d — шингэрүүлэлт. Хоёр дараалсан аягаас (ISO 4833): N = ΣC / (V·(n₁ + 0.1n₂)·d₁).</p>", ["Дээжийг 10× цуврал шингэрүүлж, шингэрүүлэлт бүрээс тарина", "37 °C-д 24–48 ц инкубацлана", "Колонийг тоолно — 30–300 мужтай аягыг сонгоно", "Тоог бүртгэнэ", "КОЕ/мл-ийг тооцно"]],
    bw: ["Цэнхэр-цагаан сонголт ба трансформацийн үр ашиг", "Лигацийн бүтээгдэхүүнээр E. coli-г трансформацалж, X-gal/IPTG агар дээр рекомбинант (цагаан) колонийг сонгох, үр ашгийг тооцох.", "<p>pUC вектор lacZα генд олон клончлолын сайттай. Инсерт орвол lacZα тасарч β-галактозидаза идэвхгүй → <b>цагаан</b> колони (рекомбинант); инсертгүй вектор X-gal-ийг задалж <b>цэнхэр</b> (5,5′-дибром-4,4′-дихлор-индиго) болно. IPTG — lac индуктор, ампициллин — плазмидгүй эсийг устгана.</p><p>Трансформацийн үр ашиг = колонийн тоо / тарьсан ДНХ (мкг); тарьсан ДНХ = нийт ДНХ × (тарьсан эзэлхүүн / нийт эзэлхүүн).</p>", ["Компетент эсэд ДНХ нэмж мөсөнд 30 мин, 42 °C-д 45 с дулааны цохилт өгнө (бэлэн)", "SOC-д 1 ц сэргээж, Amp/X-gal/IPTG агар дээр тарина", "37 °C-д 16–24 ц инкубацлана", "Цэнхэр ба цагаан колонийг тоолно", "Рекомбинантын хувь, үр ашгийг тооцно"]],
    plaque: ["Бактериофагийн титр (plaque assay)", "Фагийн суспензийг цуврал шингэрүүлж, хост бактерийн давхарга дээр үүссэн тунгалаг толбоор (ТҮН) титрийг тогтоох.", "<p>Фаг хост эсийг халдварлаж, задлан (лизис) хөрш эсүүд рүү тархана → бактерийн тасралтгүй давхаргад <b>тунгалаг толбо</b> (plaque) үүснэ. Нэг толбо = нэг халдварт фагийн хэсэг (ТҮН, PFU).</p><p><b>Титр (ТҮН/мл) = толбо / (V × шингэрүүлэлт)</b>. Лизоген фаг (λ) булингартай толбо үүсгэнэ — зарим эс лизоген болж амьд үлддэг.</p>", ["Фагийг 10× цуврал шингэрүүлж, хост эстэй холин, 0.7% зөөлөн агартай доод агар дээр цутгана", "37 °C-д 12–18 ц инкубацлана", "Толбыг тоолно (30–300)", "Тоог бүртгэнэ", "ТҮН/мл-ийг тооцно"]],
    abx: ["Антибиотикийн мэдрэг чанар (Кирби–Бауэр)", "Диск диффузын аргаар нянгийн антибиотикт мэдрэг чанарыг тодорхойлж, CLSI хязгаараар S/I/R ангилах.", "<p>Дискнээс антибиотик агарт тархана: C(r, t) = M/(4πDth)·e<sup>−r²/4Dt</sup>. Нянгийн давхарга «шийдвэрлэх хугацаа» T₀-д тогтох үед C ≥ MIC байсан хэсэг <b>тунгалаг тасалгаа</b> болж үлдэнэ: r² = 4DT₀·ln(C₀/MIC).</p><p>Тасалгааны голч ↑ ⇔ MIC ↓. Стандарт нөхцөл: Мюллер-Хинтон агар 4 мм, инокулят МакФарланд 0.5 (≈1.5·10⁸ КОЕ/мл), 35 °C, 16–18 ц. Инокулят их → T₀ богино → тасалгаа жижиг (худал тэсвэртэй).</p>", ["Инокулятыг МакФарланд 0.5-тай тааруулж, хөвөн арчдасаар бүх гадаргууд тараана, дискүүдийг тавина", "35 °C-д 16–18 ц инкубацлана", "Тасалгааны голчийг мм-ээр хэмжиж бүртгэнэ", "CLSI хүснэгтээр S / I / R ангилна"]],
    biochem: ["Нянг биохимийн тестээр таних", "Каталаза, оксидаза, IMViC (индол, MR, VP, цитрат), уреазын тестээр үл мэдэгдэх нянг таних.", "<p><b>Каталаза:</b> 2H₂O₂ → 2H₂O + O₂ (хөөс). <b>Оксидаза:</b> цитохром c оксидаза TMPD-г нил ягаан болгоно (Pseudomonas +, гэдэсний бүлэг −). <b>Индол:</b> триптофаназа → индол + Ковач → улаан цагираг. <b>MR:</b> холимог хүчиллэг исгэлт, pH &lt; 4.4 → улаан. <b>VP:</b> ацетоин + α-нафтол/KOH → ягаан. <b>Цитрат:</b> цитратыг нүүрстөрөгчийн цорын ганц эх үүсвэр болгоно → бромтимол хөх. <b>Уреаз:</b> мочевин → NH₃ → фенол улаан ягаан.</p><p>E. coli: IMViC + + − −; Klebsiella: − − + +.</p>", ["Цэвэр өсгөвөрөөс ариутгасан гогцоогоор хуруу шил бүрт тарина", "37 °C-д 24–48 ц инкубацлана", "Ковач, метил улаан, VP урвалж нэмж; каталаза, оксидазыг шалгана", "Тест бүрийн үр дүнг бүртгэнэ", "Хүснэгттэй харьцуулж нянг танина"]],
    growth: ["Нянгийн өсөлтийн муруй (OD₆₀₀)", "E. coli-гийн өсөлтийн муруйг OD₆₀₀-аар хэмжиж лаг, лог, тогтвортой үеийг ялгах, температур, pH, орчны нөлөөг судлах.", "<p>Өсөлтийн үе: <b>лаг</b> (дасан зохицох) → <b>экспоненциал</b> (N = N₀e<sup>μt</sup>) → <b>тогтвортой</b> (шим тэжээл дуусах) → үхлийн үе.</p><p>ln(OD)–t налалт = μ; <b>үеийн хугацаа g = ln2/μ</b>. E. coli LB-д 37 °C-д g ≈ 20–30 мин. μ(T) кардинал загвараар (T<sub>min</sub> ≈ 6, T<sub>opt</sub> ≈ 39, T<sub>max</sub> ≈ 47 °C), pH-ийн оновч ≈ 7. OD &gt; 1 үед Бер-Ламбертын хууль зөрөх тул шингэрүүлж хэмжинэ.</p>", ["Шөнийн өсгөвөрөөс 1:100 шингэрүүлж колбонд тарина", "37 °C, 200 эрг/мин сэгсрэгч-инкубаторт өсгөнө", "Цаг тутам дээж авч OD₆₀₀ хэмжинэ", "ln(OD)–t графикаас экспоненциал үеийг олно", "μ ба үеийн хугацааг тооцож нөхцөлийн нөлөөг дүгнэнэ"]],
    shelf: ["Хүнсний хадгалах хугацаа", "Хадгалах температур нь хүнсний нянгийн өсөлт ба хадгалах хугацаанд хэрхэн нөлөөлөхийг өдөр бүрийн тоололтоор тодорхойлох.", "<p>Хүйтэнд дасамтгай (психротроф) Pseudomonas зэрэг нян 0–7 °C-д ч ургана. Ратковскийн загвар: <b>√μ = b(T − T<sub>min</sub>)</b>; лаг үе λ = h₀/μ.</p><p>Хадгалах хугацаа — нянгийн тоо муудлын хязгаарт (10⁶–10⁷ КОЕ/г) хүрэх хугацаа. 4 °C → 10 °C болоход μ ≈ 3 дахин нэмэгдэж, хугацаа ≈ 3 дахин богиносно. Хүйтэн гинжин хэлхээ тасрахгүй байх нь чухал.</p>", ["Бүтээгдэхүүнийг сонгосон температурт хадгална", "Өдөр бүр дээж авч цуврал шингэрүүлж тарина (PCA, 48 ц)", "КОЕ/г-ийг тоолж бүртгэнэ", "lg N – хугацааны муруй байгуулж хязгаартай харьцуулна", "Хадгалах хугацааг тооцоолно"]],
    fungi: ["Мөөгний колонийн өсөлт ба мөөгний эсрэг бодис", "Хөгц мөөгний радиаль өсөлтийн хурдыг температур ба мөөгний эсрэг бодисын концентрацаар судлах.", "<p>Мөөгний мицели оройн хэсгээрээ ургаж, колони шугаман хурдаар томорно: <b>D = D₀ + K<sub>r</sub>(t − λ)</b>. K<sub>r</sub>(T) кардинал температурын загвараар (T<sub>min</sub>, T<sub>opt</sub>, T<sub>max</sub>).</p><p>Мөөгний эсрэг бодис: <b>I = (D<sub>хяналт</sub> − D)/(D<sub>хяналт</sub> − D₀)·100%</b>. Натамицин эргостерол холбоно (хүнсний нөөцлөгч), карбендазим микротубулыг дарангуйлна (Aspergillus, Rhizopus тэсвэртэй), флуконазол хөгц мөөгөнд сул.</p>", ["PDA агарт мөөгний эсрэг бодисыг 0, C₁, C₂, C₃ концентрацаар хольж цутгана (бэлэн)", "Колонийн захаас 5 мм залгаасыг аяганы төвд тарина", "Сонгосон температурт 7 хоног инкубацлана", "Өдөр бүр колонийн голчийг хэмжиж бүртгэнэ", "Өсөлтийн хурд, дарангуйллын хувийг тооцно"]],
    germ: ["Үрийн соёололт ба усны стресс", "Температур ба усны потенциал (PEG 6000) үрийн соёололтын хувь, хурдад хэрхэн нөлөөлөхийг тодорхойлох.", "<p>Үр соёолохын тулд ус шингээх (ψ) ба дулаан хэрэгтэй. Гидротермал хугацааны загвар: <b>θ<sub>HT</sub> = (ψ − ψ<sub>b</sub>(g))·(T − T<sub>b</sub>)·t<sub>g</sub></b>; ψ<sub>b</sub> нь үрийн хүн амд хэвийн тархалттай.</p><p>Соёололтын хувь = соёолсон үр / нийт × 100 (үндэслэг ≥ 2 мм). T₅₀ — 50% соёлох хугацаа. 1/T₅₀ нь ψ-ээс шугаман хамаарах тул ψ<sub>b</sub>(50) = тэнхлэг огтлох цэг. PEG 6000 ус шингээхгүй осмосын стресс үүсгэнэ.</p>", ["Аяга бүрт шүүлтүүр цаас тавьж PEG уусмалаар (0 … ψ<sub>max</sub>) норгоно, 25 үр тавина", "Сонгосон температурт харанхуйд инкубацлана", "Өдөр бүр соёолсон үрийг тоолно", "Тоог бүртгэнэ", "Соёололтын хувь, T₅₀, ψ<sub>b</sub>-г тооцно"]],
    coli: ["Усны гэдэсний савханцар (мембран шүүлтүүр)", "Усны дээжийг мембран шүүлтүүрээр шүүж хромоген агар дээр E. coli ба колиформыг тоолж, ундны усны стандарттай харьцуулах.", "<p>Хромоген колиформ агар: <b>β-галактозидаза</b> (бүх колиформ) Salmon-GAL-ийг задлан ягаан-улаан, <b>β-глюкуронидаза</b> (E. coli) X-глюкуронидыг задлан хөх өнгө өгнө → E. coli <b>хөх-ягаан</b>, бусад колиформ <b>ягаан</b>.</p><p>КОЕ/100 мл = колони × 100 / шүүсэн эзэлхүүн. Тоолоход тохиромжтой 20–80 колони. MNS 0900:2018: ундны усанд E. coli ба нийт колиформ 100 мл-т илрэхгүй.</p>", ["1, 10, 100 мл усыг 0.45 мкм мембранаар вакуумаар шүүнэ", "Мембраныг хромоген агар дээр тавина", "36 °C (эсвэл 44 °C)-д 24 ц инкубацлана", "Хөх-ягаан ба ягаан колонийг тоолно", "КОЕ/100 мл-ийг тооцож стандарттай харьцуулна"]],
  }[M];
  const kit = {
    count: ["Шим агартай Петрийн аяга", "9 мл физиологийн уусмалтай хуруу шил", "Микропипетк 100–1000 мкл", "Шилэн тараагч, Бунзений шатаагч", "Инкубатор 37 °C", "Колони тоологч"],
    bw: ["Компетент E. coli (DH5α)", "Лигацийн бүтээгдэхүүн, pUC19 хяналт", "LB/ампициллин/X-gal/IPTG агар", "SOC орчин, 42 °C ус", "Инкубатор 37 °C"],
    plaque: ["Фагийн суспенз", "Хост E. coli (лог үе)", "0.7% зөөлөн агар (45 °C), доод агар", "Цуврал шингэрүүлэлтийн хуруу шил", "Инкубатор 37 °C"],
    abx: ["Мюллер-Хинтоны агар (150 мм, 4 мм)", "МакФарланд 0.5 стандарт", "Ариун хөвөн арчдас", "Антибиотикийн диск (6)", "Инкубатор 35 °C", "Шугам / штангенциркуль"],
    biochem: ["Цэвэр өсгөвөр", "Триптоны шөл, MR-VP шөл, Симмонсын цитрат, Кристенсений мочевин агар", "Ковач, метил улаан, α-нафтол, KOH", "3% H₂O₂, оксидазын цаас", "Гогцоо, Бунзений шатаагч"],
    growth: ["Сэгсрэгч-инкубатор", "Эрленмейерийн колба 250 мл", "LB / M9 орчин", "Спектрофотометр (600 нм), кювет", "Микропипетк"],
    shelf: ["Бүтээгдэхүүний дээж", "Хөргөгч (0–25 °C)", "PCA агар, шингэрүүлэлтийн уусмал", "Инкубатор 30 °C", "Колони тоологч"],
    fungi: ["PDA агар", "Мөөгний өсгөвөр, 5 мм цооног гаргагч", "Мөөгний эсрэг бодисын уусмал", "Инкубатор", "Шугам / штангенциркуль"],
    germ: ["Петрийн аяга, шүүлтүүр цаас", "Үр (25 ширхэг × 4)", "PEG 6000 уусмал (0 … −1.2 МПа)", "Ургуулах камер", "Хямсаа"],
    coli: ["Мембран шүүлтүүрийн төхөөрөмж, вакуум насос", "0.45 мкм мембран", "Хромоген колиформ агар", "Ариун хямсаа, шатаагч", "Инкубатор 36/44 °C"],
  }[M];
  const chart = {
    count: { x: "Шингэрүүлэлт", y: "Колонийн тоо", yr: [0, 400], lines: [{ y: 30, n: "30", c: "#16a34a" }, { y: 300, n: "300", c: "#16a34a" }] },
    plaque: { x: "Шингэрүүлэлт", y: "Толбын тоо", yr: [0, 400], lines: [{ y: 30, n: "30", c: "#16a34a" }, { y: 300, n: "300", c: "#16a34a" }] },
    bw: { x: "Аяга (Ц — цэнхэр, Цг — цагаан)", y: "Колонийн тоо" },
    coli: { x: "Мембран (E — E. coli, К — бусад колиформ)", y: "Колонийн тоо", lines: [{ y: 20, c: "#16a34a" }, { y: 80, n: "20–80", c: "#16a34a" }] },
    abx: { x: "Антибиотик (S — ногоон, I — шар, R — улаан)", y: "Тасалгааны голч, мм", yr: [0, 40], lines: [{ y: 6, n: "диск 6 мм", c: "#94a3b8" }] },
    biochem: { x: "Тест", y: "Үр дүн (1 = +)", yr: [0, 1.2] },
    growth: { x: "Хугацаа t, ц", y: "OD₆₀₀", type: "both", logy: true, yr: [0.01, 5], series: [{ n: "OD₆₀₀", c: "#2563eb" }] },
    shelf: { x: "Хугацаа, хоног", y: "lg КОЕ", type: "both", yr: [0, 10], lines: [{ y: (FOOD[pv("food")] || FOOD.milk)[2], n: "муудлын хязгаар", c: "#dc2626" }], series: [{ n: "lg N", c: "#7c3aed" }] },
    fungi: { x: "Хугацаа, хоног", y: "Колонийн голч, мм", type: "both", yr: [0, 90], series: ["Хяналт", "C₁", "C₂", "C₃"].map((n, i) => ({ n, c: ["#16a34a", "#f59e0b", "#ea580c", "#dc2626"][i] })) },
    germ: { x: "Хугацаа, хоног", y: "Соёололт, %", type: "line", yr: [0, 100], series: ["ψ₁", "ψ₂", "ψ₃", "ψ₄"].map((n, i) => ({ n, c: ["#2563eb", "#16a34a", "#f59e0b", "#dc2626"][i] })) },
  }[M];
  const cols = { count: ["Шингэрүүлэлт", "V, мл", "Колони", "30–300?", "КОЕ/мл"], plaque: ["Шингэрүүлэлт", "V, мл", "Толбо", "30–300?", "ТҮН/мл"], bw: ["Аяга", "Цэнхэр", "Цагаан", "Нийт", "ҮА, /мкг"], coli: ["Шүүсэн", "E. coli", "Колиформ", "E. coli /100 мл", "Колиформ /100 мл"], abx: ["Антибиотик", "Голч, мм", "S/I/R"], biochem: ["Тест", "Үр дүн", "Ажиглалт"], growth: ["t, ц", "OD₆₀₀", "ln OD", "Тэмдэглэл"], shelf: ["Хоног", "T, °C", "lg N", "N", "Дүгнэлт"], fungi: ["Хоног", "Аяга", "Голч, мм"], germ: ["Хоног", "ψ, МПа", "Соёолсон", "%"] }[M];
  const actions = M === "shelf" ? [{ k: "inc", n: "Хадгалах", pri: true, icon: "timer" }, { k: "rec", n: "Дээж авч тоолох", icon: "rec" }]
    : [{ k: "prep", n: { growth: "Тарих (1:100)", germ: "Үр тавих", abx: "Тарих, диск тавих", biochem: "Тестэд тарих" }[M] || "Шингэрүүлж тарих", icon: "drop" }, { k: "inc", n: M === "germ" ? "Инкубацлах" : "Инкубацлах", pri: true, icon: "timer" }]
      .concat(M === "biochem" ? [{ k: "reag", n: "Урвалж нэмэх", icon: "flask" }] : []).concat([{ k: "rec", n: { growth: "OD хэмжих", abx: "Хэмжиж бүртгэх", biochem: "Уншиж таних", fungi: "Голч хэмжих", germ: "Соёолсныг тоолох" }[M] || "Тоолж бүртгэх", icon: "rec" }]);

  function render(dt) {
    const want = inc && M !== "growth" && M !== "shelf" ? 1 : 0; incK = clamp(incK + (want ? 1 : -1) * dt / 1.2, 0, 1); const k = smooth(incK);
    if (nD) { dishG.position.set(lerp(B0[0], PIN[0], k), lerp(B0[1], PIN[1], k) + Math.sin(Math.PI * k) * 1.2, lerp(B0[2], PIN[2], k)); dishG.scale.setScalar(lerp(1, incScale, k)); }
    const dOpen = incK > 0.02 && incK < 0.98 || doorT ? 1 : 0; doorK += (dOpen - doorK) * Math.min(1, dt * 5); doorG.rotation.y = -1.5 * doorK;
    if (burn) burn.set(burnOn ? 1 : 0);
    if (loopMat) { heat = Math.max(0, heat - dt * 0.6); const near = loopG.position.distanceTo(burn.g.position) < 2.4 && loopG.position.y > 1.6 && burnOn; if (near) heat = Math.min(1, heat + dt * 3); loopMat.emissiveIntensity = heat * 2.2; }
    if (M === "growth") { const od = prepped ? odAt(tH) : 0, tb = clamp(od / 2.5, 0, 1); flask.setColor(mix("#f3e3a2", "#efe6cf", tb), 0.35 + 0.55 * tb); if (cuv) cuv.material = X.mat(mix("#f3e3a2", "#efe6cf", tb), { op: 0.55 + 0.4 * tb });
      plat.position.x = inc ? Math.sin(performance.now() / 1000 * 18) * 0.04 : 0; flask.g.position.x = plat.position.x; }
    if (M === "biochem" && prepped) { const ti = clamp(tH / 24, 0, 1), b = BIO[data.org][1], rg = data.reag ? 1 : 0;
      tubes[0].setColor(rg && b[2] ? "#dc2626" : "#f3e2a6", 0.85); tubes[1].setColor(rg ? (b[3] ? "#dc2626" : "#facc15") : "#f2d18a", 0.85); tubes[2].setColor(rg ? (b[4] ? "#e11d48" : "#b7791f") : "#f2d18a", 0.85);
      tubes[3].setColor(mix("#2f8f4e", "#1d4ed8", b[5] * ti), 0.9); tubes[4].setColor(mix("#f4b183", "#db2777", b[6] * ti), 0.85);
      bub.set(rg && b[0] ? 0.9 : 0); if (rg && !strip.done) { strip.done = 1; strip.ctx.fillStyle = b[1] ? "#4c1d95" : "#f5f5f4"; strip.ctx.fillRect(0, 0, 192, 64); strip.refresh(); } }
    lblT.set(`${M === "shelf" ? `${pv("T")} °C` : M === "growth" ? `${pv("T")} °C · OD ${(prepped ? odAt(tH) : 0).toFixed(2)}` : M === "coli" ? `${pv("T")} °C` : M === "germ" || M === "fungi" ? `${pv("T")} °C` : M === "abx" ? "35 °C" : "37 °C"} · t = ${tShow(tH)} ${unitH}`);
  }
  function drawIDisp() { idisp.set([`${M === "shelf" || M === "germ" || M === "fungi" || M === "growth" ? pv("T") : M === "coli" ? pv("T") : M === "abx" ? 35 : 37}.0 °C`, `${inc ? "▶" : "■"} ${tShow(tH)} ${unitH}`]); }

  return {
    title: TXT[0], goal: TXT[1], theory: TXT[2], steps: TXT[3], kit, params, cols, actions,
    chart: Object.assign({ type: "line" }, chart),
    safety: "Бичил биетэнтэй ажиллахдаа халад, бээлий өмсөж, ажлын гадаргууг 70% спиртээр ариутгана. Гогцоог дөлөнд улайстал халааж ариутгана; аягыг онгойлгохдоо шатаагчийн дэргэд богино хугацаанд. Өсгөвөрийг автоклавт (121 °C, 15 мин) устгана. Амаар пипетдэхгүй.",
    view: M === "growth" ? { pos: [-0.6, 6.4, 11.5], target: [-1.2, 1.6, -0.4] } : { pos: [-0.4, 7.6, 11.8], target: [-0.3, 1.0, -0.2] },
    reset() {
      build(); tH = 0; inc = false; incK = 0; prepped = M === "shelf"; prepping = false; lastAuto = -1; recN = 0; heat = 0; doorT = 0; strip && (strip.done = 0);
      lpm?.stop(); loopG?.position.set(-1.6, 0.9, 1.9); pm?.stop(); pip?.g.position.set(-0.9, 0.95, 2.1);
      X.plotClear(); X.result(null); X.act("inc", { on: false, n: M === "shelf" ? "Хадгалах" : "Инкубацлах", icon: "timer" });
      if (M === "biochem") { tubes.forEach((v) => v.setColor(v === tubes[3] ? "#2f8f4e" : "#f3e2a6", 0.85)); strip.ctx.fillStyle = "#f5f5f4"; strip.ctx.fillRect(0, 0, 192, 64); strip.refresh(); bub.set(0); }
      if (M === "shelf") { record(); X.step(0); }
      dirty = true; drawAll(); render(0); drawIDisp();
    },
    onParam(k) {
      if (M === "growth" && (k === "T" || k === "pH" || k === "med")) { if (data.meas.length) X.note("Нөхцөл өөрчлөгдлөө — шинэ туршилт эхэллээ"); this.reset(); return; }
      if (k === "auto") return;
      if (M === "abx" && (k === "mf" || k === "dep")) { data.meas = null; dirty = true; X.result(null); X.bars([]); return; }
      if (M === "shelf" && (k === "T" || k === "food" || k === "n0")) { X.chartCfg({ lines: [{ y: FOOD[pv("food")][2], n: "муудлын хязгаар", c: "#dc2626" }] }); }
      this.reset();
    },
    onAction: (k) => act(k),
    tick(dt) {
      pm?.upd(dt); lpm?.upd(dt);
      if (inc) {
        tH = Math.min(TMAX, tH + dt * RATE); dirty = true;
        if (M === "growth" && pv("auto") && Math.floor(tH) > lastAuto) { lastAuto = Math.floor(tH); measOD(false); }
        if (M === "shelf" && pv("auto") && Math.floor(tH / 24) > lastAuto) { lastAuto = Math.floor(tH / 24); record(); }
        if (M === "germ" && Math.floor(tH / 6) > lastAuto) { lastAuto = Math.floor(tH / 6); data.d.forEach((d, i) => { drawDish(i); (data.gm ||= [[], [], [], []])[i].push([+(tH / 24).toFixed(2), +(d.n / 25 * 100).toFixed(0)]); X.plotSet(i, data.gm[i]); }); }
        if (tH >= TMAX) { setInc(false); X.note(`${tShow(TMAX)} ${unitH} инкубаци дууслаа`); }
      }
      render(dt);
      drawT += dt; dispT += dt;
      if (dirty && drawT > 0.18) { drawT = 0; dirty = false; drawAll(); }
      if (dispT > 0.3) { dispT = 0; drawIDisp(); }
    },
    read: () => {
      const r = [["Хугацаа", tShow(tH), unitH]];
      if (M === "growth") r.push(["OD₆₀₀", prepped ? odAt(tH).toFixed(3) : "—"], ["μ (загвар)", muG().toFixed(2), "ц⁻¹"], ["Үеийн хугацаа", muG() > 0.02 ? (Math.LN2 / muG() * 60).toFixed(0) : "∞", "мин"]);
      else if (M === "shelf") { const lg = lgShelf(tH); r.push(["lg N", lg.toFixed(2), FOOD[pv("food")][3]], ["Хязгаар", `10${sup(FOOD[pv("food")][2])}`, FOOD[pv("food")][3]], ["Төлөв", lg >= FOOD[pv("food")][2] ? "МУУДСАН" : "хэвийн"]); }
      else if (M === "abx") r.push(["Нян", data.o?.[0].split(" ").slice(0, 2).join(" ") || "—"], ["Давхарга", prepped ? (tH > 9 ? "ургасан" : tH > 3 ? "ургаж байна" : "харагдахгүй") : "тариагүй"], ["T₀ (шийдвэрлэх)", T0().toFixed(1), "ц"]);
      else if (M === "biochem") r.push(["Грам будалт", BIO[data.org]?.[2] || "—"], ["Урвалж", data.reag ? "нэмсэн" : "—"], ["Тарьсан", prepped ? "тийм" : "үгүй"]);
      else if (M === "fungi") r.push(["Хяналтын ⌀", prepped ? (2 * fR(data.d[0])).toFixed(1) : "—", "мм"], ["Өсөлтийн коэф. φ(T)", (data.phi ?? 0).toFixed(2)], ["Тарьсан", prepped ? "тийм" : "үгүй"]);
      else if (M === "germ") r.push(["ψ = 0 соёолсон", `${data.d[0]?.n || 0}/25`], [`ψ = ${data.d[3]?.psi} соёолсон`, `${data.d[3]?.n || 0}/25`], ["T", pv("T"), "°C"]);
      else { r.push(["Тарьсан", prepped ? "тийм" : "үгүй"], ["Инкубатор", inc ? "ажиллаж байна" : "зогсоосон"]); if (data.d[1]) r.push([`Харагдах (${data.d[1].lab})`, String(data.d[1].vis ?? 0), M === "plaque" ? "толбо" : "колони"]); }
      return r;
    },
    busy: () => inc || prepping || !!pm?.busy || !!lpm?.busy,
    snap: () => ({ seed, t: +tH.toFixed(2), i: inc, p: prepped, g: !!data.reag, m: M === "growth" || M === "shelf" ? data.meas : undefined }),
    load(s) {
      if (!s) return; if (s.seed !== seed) { seed = s.seed; build(); }
      tH = s.t || 0; prepped = !!s.p; prepping = false; if (M === "biochem") data.reag = !!s.g; if (s.m) data.meas = s.m;
      if (!!s.i !== inc) setInc(!!s.i); lastAuto = M === "shelf" ? Math.floor(tH / 24) : Math.floor(tH); dirty = true;
    },
  };
});

/* ======================= probe — олон параметрийн хэмжигч ======================= */
L.sim("probe", (X, mode, sub) => {
  const T = X.T, M = sub === "sea" ? "sea" : ({ water: 1, urine: 1, blood: 1, soil: 1, air: 1, food: 1, abo: 1 })[mode] ? mode : "water";
  let seed = newSeed();
  // далайн ус: PSS-78, хүчилтөрөгчийн уусах чанар (Weiss 1970)
  const PA_ = [0.008, -0.1692, 25.3851, 14.0941, -7.0261, 2.7081], PB_ = [0.0005, -0.0056, -0.0066, -0.0375, 0.0636, -0.0144];
  const salRt = (Rt, t) => { const s = Math.sqrt(Math.max(0, Rt)); let S = 0, d = 0; for (let i = 0; i < 6; i++) { S += PA_[i] * s ** i; d += PB_[i] * s ** i; } return S + (t - 15) / (1 + 0.0162 * (t - 15)) * d; };
  const rT = (t) => 0.6766097 + 2.00564e-2 * t + 1.104259e-4 * t * t - 6.9698e-7 * t ** 3 + 1.0031e-9 * t ** 4;
  const condS = (S, t) => { let lo = 0, hi = 2; for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (salRt(m, t) < S) lo = m; else hi = m; } return (lo + hi) / 2 * rT(t) * 42.914; };
  const sCond = (C, t) => salRt(C / 42.914 / rT(t), t);
  const o2sat = (t, S = 0) => { const K = (t + 273.15) / 100; return 1.429 * Math.exp(-173.4292 + 249.6339 / K + 143.3483 * Math.log(K) - 21.8492 * K + S * (-0.033096 + 0.014259 * K - 0.0017 * K * K)); };

  /* ---- өгөгдөл ---- */
  // Q: [түлхүүр, нэр, нэгж, бутархай, хязгаарын төрөл ("max"|"min"|"rng"), хязгаар(ууд), эх сурвалж]
  const CFG = {
    water: { title: "Усны чанарын шинжилгээ", Q: [["pH", "pH", "", 2, "rng", [6.5, 8.5], "ДЭМБ/MNS 0900"], ["ec", "EC (25 °C)", "мкСм/см", 0, "max", 1500, "≈ TDS 1000 мг/л"], ["do", "Уусмал O₂", "мг/л", 2, "min", 6, "гадаргын ус"], ["tu", "Булингар", "NTU", 1, "max", 5, "ДЭМБ"], ["no3", "Нитрат NO₃⁻", "мг/л", 1, "max", 50, "ДЭМБ"], ["po4", "Фосфат PO₄³⁻", "мг/л", 2, "max", 0.1, "эвтрофикац"]],
      S: [["Туул — Тэрэлж", "#cfe8f5", 0.25, { pH: 7.4, ec: 120, ds: 0.98, tu: 3, no3: 1.2, po4: 0.03 }], ["Туул — Сонгино", "#b9a77a", 0.6, { pH: 7.9, ec: 640, ds: 0.42, tu: 28, no3: 18, po4: 1.8 }], ["Гүний худаг (гэр хороолол)", "#dbeef7", 0.22, { pH: 7.6, ec: 1650, ds: 0.35, tu: 1.2, no3: 78, po4: 0.2 }], ["Цоргоны ус", "#e0f2fe", 0.18, { pH: 7.8, ec: 280, ds: 0.9, tu: 0.4, no3: 4, po4: 0.02 }]] },
    sea: { title: "Далайн усны давсжилт", Q: [["sal", "Давсжилт (дамжуулалт)", "‰", 2, "info"], ["ref", "Давсжилт (рефрактометр)", "‰", 1, "info"], ["cond", "Цахилгаан дамжуулалт", "мСм/см", 2, "info"], ["do", "Уусмал O₂", "мг/л", 2, "min", 5, "ихэнх загас"]],
      S: [["Номхон далай", "#7fb3d5", 0.45, { S: 34.8, ds: 0.95 }], ["Хар тэнгис", "#86b9b0", 0.45, { S: 18.0, ds: 0.85 }], ["Балтийн тэнгис", "#9cc3c9", 0.4, { S: 7.2, ds: 0.92 }], ["Хөвсгөл нуур", "#cfe8f5", 0.25, { S: 0.18, ds: 0.98 }]] },
    soil: { title: "Хөрсний шинжилгээ", Q: [["pH", "pH (H₂O 1:2.5)", "", 2, "opt"], ["ec", "EC (1:5)", "мкСм/см", 0, "opt"], ["mo", "Чийг", "%", 1, "opt"], ["n", "Нитрат N", "мг/кг", 1, "opt"], ["p", "P (Олсен)", "мг/кг", 1, "opt"], ["k", "Солилцох K", "мг/кг", 0, "opt"], ["om", "Органик бодис", "%", 2, "opt"]],
      S: [["Сэлэнгэ — тариалан", "#6b4f2a", 0.9, { pH: 6.8, ec: 180, mo: 18, n: 14, p: 12, k: 160, om: 3.1 }], ["Төв — бэлчээр", "#8a6a3f", 0.9, { pH: 7.4, ec: 120, mo: 9, n: 6, p: 6, k: 210, om: 2.2 }], ["УБ — гэр хороолол", "#4a3b2a", 0.9, { pH: 7.9, ec: 900, mo: 12, n: 45, p: 60, k: 320, om: 4.5 }], ["Говь — давсархаг", "#c2a878", 0.9, { pH: 8.9, ec: 4800, mo: 4, n: 3, p: 3, k: 280, om: 0.6 }]] },
  };
  const CROP = { wheat: ["Улаан буудай", { pH: [6.0, 7.5], ec: [0, 860], mo: [15, 25], n: [10, 25], p: [12, 25], k: [120, 250], om: [2.5, 6] }], potato: ["Төмс", { pH: [5.0, 6.5], ec: [0, 500], mo: [18, 28], n: [15, 30], p: [20, 40], k: [150, 300], om: [3, 7] }], veg: ["Хүлэмжийн ногоо", { pH: [6.0, 7.0], ec: [0, 600], mo: [20, 30], n: [20, 40], p: [25, 50], k: [150, 300], om: [3.5, 8] }] };
  const ORGS = { art: ["Artemia (давсны сам хорхой)", 5, 250], cod: ["Атлантын сагамхай", 15, 35], cor: ["Шүрэн хад", 32, 42], tro: ["Солонгон хулд (дасгалтай)", 0, 35], gra: ["Хадран (цэнгэг ус)", 0, 8] };
  const PADS = [["GLU", "Глюкоз", 30, ["−", "5.5", "14", "28", "≥55"], "ммоль/л", ["#7ec8c0", "#8fb86a", "#a08a3a", "#8a6a2b", "#6b4422"]], ["BIL", "Билирубин", 30, ["−", "+", "++", "+++"], "", ["#f2e3c6", "#e8cfa8", "#d8b088", "#c4936a"]], ["KET", "Кетон", 40, ["−", "0.5", "1.5", "4", "8", "16"], "ммоль/л", ["#f5d5c8", "#efb7b0", "#e0909a", "#c46179", "#9b3a5a", "#7a1f3d"]],
    ["SG", "Хувийн жин", 45, ["1.000", "1.005", "1.010", "1.015", "1.020", "1.025", "1.030"], "", ["#1f4e5a", "#35605a", "#4f7354", "#6a854e", "#869748", "#a1a846", "#b5b84a"]], ["BLD", "Цус", 60, ["−", "±", "+", "++", "+++"], "", ["#f0c94a", "#c9c24d", "#94ad47", "#5f8e40", "#2f6b3a"]],
    ["pH", "pH", 60, ["5.0", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5"], "", ["#f08a4b", "#f2b04d", "#d9c04e", "#9fbf55", "#5fae6c", "#3c8f86", "#2d6aa0"]], ["PRO", "Уураг", 60, ["−", "±", "0.3", "1", "3", "≥20"], "г/л", ["#e8e05a", "#cfdc63", "#a9cf6e", "#7fbf7a", "#58a882", "#3f8f8a"]],
    ["URO", "Уробилиноген", 60, ["3.2", "16", "33", "66", "131"], "мкмоль/л", ["#f5c7a0", "#f1a88c", "#ea8a7a", "#e1726a", "#d9655b"]], ["NIT", "Нитрит", 60, ["−", "+"], "", ["#f7f3ea", "#e58fb0"]], ["LEU", "Лейкоцит", 120, ["−", "±", "+", "++", "+++"], "", ["#f1ead2", "#d9cfd8", "#b9a3c4", "#9a78ab", "#7d4e8f"]]];
  const UCASE = { norm: ["Эрүүл хүн", [0, 0, 0, 4, 0, 1, 0, 0, 0, 0]], dm: ["Хяналтгүй чихрийн шижин", [4, 0, 3, 6, 0, 0, 1, 0, 0, 0]], uti: ["Шээсний замын халдвар", [0, 0, 0, 3, 2, 5, 1, 0, 1, 4]], neph: ["Бөөрний эмгэг (нефроз)", [0, 0, 0, 5, 1, 2, 4, 0, 0, 0]], liv: ["Элэгний үрэвсэл", [0, 2, 0, 4, 0, 2, 0, 3, 0, 0]] };
  const BQ = [["glu", "Глюкоз", "ммоль/л", 1, [3.9, 6.1]], ["chol", "Нийт холестерол", "ммоль/л", 2, [0, 5.2]], ["alt", "АЛТ", "Н/л", 0, [7, 40]], ["ast", "АСТ", "Н/л", 0, [10, 40]], ["cr", "Креатинин", "мкмоль/л", 0, [62, 106], [44, 80]], ["ur", "Мочевин", "ммоль/л", 1, [2.5, 7.5]], ["na", "Натри Na⁺", "ммоль/л", 0, [135, 145]], ["k", "Кали K⁺", "ммоль/л", 2, [3.5, 5.1]]];
  const BCASE = { ok: ["Эрүүл", { glu: 5.0, chol: 4.6, alt: 22, ast: 25, cr: 85, ur: 5.0, na: 140, k: 4.2 }], dm: ["Чихрийн шижин", { glu: 13.8, chol: 6.4, alt: 30, ast: 28, cr: 95, ur: 6.8, na: 133, k: 4.9 }], hep: ["Вируст гепатит", { glu: 4.6, chol: 4.0, alt: 480, ast: 350, cr: 80, ur: 3.5, na: 138, k: 4.0 }], ckd: ["Бөөрний архаг дутагдал", { glu: 5.4, chol: 5.8, alt: 18, ast: 20, cr: 520, ur: 28, na: 134, k: 6.1 }] };
  const AQ = [["pm25", "PM2.5", "мкг/м³", 0, 50, 15], ["pm10", "PM10", "мкг/м³", 0, 100, 45], ["so2", "SO₂", "мкг/м³", 0, 50, 40], ["no2", "NO₂", "мкг/м³", 0, 50, 25], ["co", "CO", "мг/м³", 2, 10, 4], ["o3", "O₃", "мкг/м³", 0, 100, 100]];
  const ALOC = { gerW: ["УБ өвөл — Баянхошуу (гэр хороолол)", { pm25: 220, pm10: 320, so2: 95, no2: 45, co: 3.6, o3: 12 }, 1], cenW: ["УБ өвөл — Сүхбаатарын талбай", { pm25: 120, pm10: 190, so2: 52, no2: 62, co: 2.1, o3: 18 }, 1], cenS: ["УБ зун — төв", { pm25: 18, pm10: 58, so2: 8, no2: 38, co: 0.6, o3: 70 }, 0], ter: ["Тэрэлж (байгалийн цогцолбор)", { pm25: 6, pm10: 15, so2: 2, no2: 5, co: 0.2, o3: 62 }, 0] };
  const MILK = { fresh: ["Шинэ үнээний сүү", 3.8, 8.7, 19], water: ["Ус нэмсэн сүү (20%)", 3.04, 6.96, 15], skim: ["Өөхийг нь авсан сүү", 1.2, 8.95, 16], stale: ["Хоносон сүү (исэлсэн)", 3.7, 8.6, 11] };
  const FQ = [["rho", "Нягт (20 °C)", "г/см³", 4, 1.027], ["fat", "Өөх тос", "%", 2, 3.2], ["snf", "Хуурай бодис (өөхгүй)", "%", 2, 8.2], ["ts", "Нийт хуурай бодис", "%", 2, 11.2], ["brix", "Brix", "°Bx", 1, 8.5], ["org", "Органолептик", "/20", 0, 17]];
  const BTYPE = ["A+", "B+", "O+", "AB+", "O−", "A−"];

  /* ---- параметр ---- */
  const params = [];
  if (CFG[M]) params.push({ k: "samp", n: "Дээж (зонд дүрэх)", opts: CFG[M].S.map((s, i) => [String(i), s[0]]), v: "0" });
  if (M === "water") params.push({ k: "T", n: "Усны температур", u: "°C", min: 1, max: 28, step: 1, v: 12 });
  if (M === "sea") params.push({ k: "T", n: "Усны температур", u: "°C", min: 0, max: 30, step: 1, v: 15 }, { k: "org", n: "Организм (тэсвэр)", opts: Object.entries(ORGS).map(([k, o]) => [k, `${o[0]} ${o[1]}–${o[2]} ‰`]), v: "cod" });
  if (M === "soil") params.push({ k: "crop", n: "Тариалах ургамал", opts: Object.entries(CROP).map(([k, c]) => [k, c[0]]), v: "wheat" });
  if (M === "urine") params.push({ k: "case", n: "Өвчтөн", opts: Object.entries(UCASE).map(([k, c], i) => [k, `Өвчтөн ${i + 1}`]), v: "norm" }, { k: "vitc", n: "Их хэмжээний C витамин уусан", bool: true, v: false });
  if (M === "blood") params.push({ k: "case", n: "Өвчтөн (ийлдэс)", opts: Object.entries(BCASE).map(([k], i) => [k, `Өвчтөн ${String.fromCharCode(65 + i)}`]), v: "ok" }, { k: "sex", n: "Хүйс", opts: [["m", "Эрэгтэй, 45 нас"], ["f", "Эмэгтэй, 45 нас"]], v: "m" });
  if (M === "air") params.push({ k: "loc", n: "Байршил, улирал", opts: Object.entries(ALOC).map(([k, a]) => [k, a[0]]), v: "gerW" }, { k: "hr", n: "Цаг", u: "ц", min: 0, max: 23, step: 1, v: 21 });
  if (M === "food") params.push({ k: "milk", n: "Сүүний дээж", opts: Object.entries(MILK).map(([k, m]) => [k, m[0]]), v: "fresh" }, { k: "T", n: "Сүүний температур", u: "°C", min: 10, max: 30, step: 1, v: 20 });
  if (M === "abo") params.push({ k: "pat", n: "Өвчтөн (донор)", opts: BTYPE.map((_, i) => [String(i), `Өвчтөн ${i + 1}`]), v: "0" }, { k: "rec", n: "Хүлээн авагчийн бүлэг", opts: ["O−", "O+", "A−", "A+", "B−", "B+", "AB−", "AB+"].map((b) => [b, b]), v: "A+" });
  const P0 = Object.fromEntries(params.map((p) => [p.k, p.v])), pv = (k) => X.p[k] ?? P0[k];

  /* ---- төлөв ---- */
  let rd = {}, tru = {}, dipK = 0, dipT = 0, stab = 0, busyA = false, scrT = 0, measured = {}, chartT = 0, agg = 0, mixing = false, tmix = 0, stripT = -1, stage = 0;
  const R = () => rng(seed);
  const smp = () => +pv("samp") || 0;

  /* ---- 3D ---- */
  const meter = X.device({ w: 2.6, h: 1.7, d: 1.8, color: "#e8edf3", label: { water: "Олон параметрийн хэмжигч", sea: "Дамжуулалт / O₂ хэмжигч", soil: "Хөрсний хэмжигч", urine: "Шээсний анализатор", blood: "Биохимийн анализатор", air: "Агаарын чанарын станц", food: "Сүүний анализатор", abo: "Цусны бүлэг — үр дүн" }[M], screen: { w: 2.1, h: 0.95, y: 1.05, px: 420 }, knobs: [[-0.9, 0.35], [0.9, 0.35]] });
  X.add(meter.g, -4.7, 0, -0.9, 0.25); X.tag(meter.g, meter.g.userData.tag || "Хэмжигч төхөөрөмж");
  let car = null, prb = null, cab = null, beak = [], cmover = null, rinse = null, extra = {};
  const BX = [0.0, 1.35, 2.7, 4.05], BZ = -0.2, RX = -1.35;
  if (CFG[M]) {
    [-2.4, 5.0].forEach((x) => X.add(X.cyl(0.07, 0.07, 3.7, "#94a3b8", { m: 0.8, r: 0.3 }), x, 0, BZ - 0.6));
    X.add(X.rbox(7.6, 0.2, 0.3, 0.05, "#64748b", { m: 0.5 }), 1.3, 3.6, BZ - 0.6);
    car = new T.Group(); X.g.add(car); car.add(X.rbox(0.5, 0.36, 0.5, 0.05, "#1e293b"));
    prb = new T.Group(); car.add(prb); cab = X.cyl(0.025, 0.025, 1, "#111827"); prb.add(cab);
    const body = X.cyl(0.075, 0.075, 1.25, "#1f2937", { r: 0.4 }); body.position.y = -1.25; prb.add(body);
    const head = X.cyl(0.095, 0.095, 0.32, "#94a3b8", { m: 0.7, r: 0.3 }); head.position.y = -1.57; prb.add(head);
    X.tag(prb, M === "soil" ? "Хөрсний pH/EC/чийгийн зонд" : M === "sea" ? "Дамжуулалт ба O₂-ийн зонд" : "Олон параметрийн зонд (pH, EC, O₂, булингар)");
    car.position.set(RX, 3.42, BZ); cmover = mover(car);
    X.wire([-4.7, 1.75, -0.9], [-2.4, 3.6, BZ - 0.6], "#111827", { sag: 0.6 });
    const mk = (x, col, op, lab, i) => { const v = X.vessel("beaker", { r: 0.44, h: 1.05, color: col, op, level: M === "soil" ? 0.55 : 0.68 }); X.add(v.g, x, 0, BZ); const t = X.text(lab, { w: Math.min(1.25, 0.11 * lab.length + 0.3), size: 40, bg: "#ffffff" }); t.position.set(x, 0.42, BZ + 0.48); X.g.add(t); if (i != null) X.tag(v.g, `${lab} — дарж сонгох`, () => { X.setParam("samp", String(i)); act("meas"); }); return v; };
    rinse = mk(RX, "#e0f2fe", 0.2, "Нэрмэл ус", null); X.tag(rinse.g, "Нэрмэл ус — зондыг зайлах");
    beak = CFG[M].S.map((s, i) => mk(BX[i], s[1], s[2], s[0].split(" — ").pop().split(" (")[0], i));
    if (M === "water") { extra.ph = X.device({ w: 1.5, h: 0.8, d: 1.2, color: "#f1f5f9", label: "Фотометр", screen: { w: 1.0, h: 0.3, y: 0.58, px: 240 } }); X.add(extra.ph.g, 5.9, 0, 1.0, -0.4); X.tag(extra.ph.g, "Фотометр — нитрат (кадми ангижруулалт), фосфат (молибдений хөх)");
      extra.cv = [0, 1].map((i) => X.add(X.box(0.16, 0.45, 0.16, i ? "#3b82f6" : "#f9a8d4", { op: 0.15 }), 5.4 + i * 0.4, 0, 1.9)); }
    if (M === "sea") { extra.ref = X.device({ w: 1.4, h: 0.35, d: 0.5, color: "#1e293b", screen: { w: 0.7, h: 0.22, y: 0.2, px: 200 } }); X.add(extra.ref.g, 5.8, 0, 1.1, -0.3); X.tag(extra.ref.g, "Рефрактометр (давсжилт ‰, n_D)"); }
    if (M === "soil") { extra.cv = ["#f472b6", "#60a5fa", "#e5e7eb"].map((c, i) => { const v = X.vessel("tube", { r: 0.12, h: 1.0, color: c, op: 0.15, level: 0.6 }); X.add(v.g, 5.3 + i * 0.42, 0, 1.4); return v; }); X.tag(extra.cv[0].g, "NPK хурдан тест (N — ягаан, P — хөх, K — булингар)");
      const tdr = X.add(X.cyl(0.04, 0.04, 1.2, "#334155"), 5.8, 0, 0.3); tdr.rotation.z = 1.35; X.tag(tdr, "TDR чийгийн мэдрэгч"); }
  }
  if (M === "urine") {
    extra.cup = X.vessel("beaker", { r: 0.36, h: 0.9, color: "#f3d36b", op: 0.75, level: 0.7 }); X.add(extra.cup.g, -1.6, 0, 0.3); X.tag(extra.cup.g, "Шээсний дээж (өглөөний дунд хэсэг)");
    const st = new T.Group(); X.g.add(st); const sb = X.box(0.14, 0.02, 2.0, "#f8fafc"); st.add(sb); extra.pads = cvPlane(X, 0.14, 2.0, 32, 448, { tr: false }); extra.pads.mesh.rotation.x = -Math.PI / 2; extra.pads.mesh.position.y = 0.022; st.add(extra.pads.mesh); extra.st = st; X.tag(st, "Шээсний тест судал (10 нүдтэй) — дарж дүрэх", () => act("dip"));
    extra.smv = mover(st); st.position.set(-1.6, 2.6, 0.3); st.rotation.x = Math.PI / 2;
    extra.chart = cvPlane(X, 2.2, 2.6, 440, 520, { lit: true }); extra.chart.mesh.position.set(1.4, 1.35, -1.2); X.g.add(extra.chart.mesh); X.tag(extra.chart.mesh, "Өнгөний хүснэгт (унших хугацаатай)");
    X.add(X.box(2.3, 2.7, 0.08, "#e2e8f0"), 1.4, 0, -1.28); X.add(X.bottle({ label: "Тест судал", color: "#0f766e", h: 1.1, r: 0.3 }), -0.2, 0, -1.3);
    X.add(X.box(2.6, 0.02, 1.0, "#f5f5f4", { r: 0.9 }), 1.2, 0, 1.25);
    extra.tm = X.device({ w: 1.2, h: 0.6, d: 0.8, color: "#fef3c7", screen: { w: 0.9, h: 0.3, y: 0.38, px: 220 } }); X.add(extra.tm.g, 3.6, 0, 1.0, -0.3); X.tag(extra.tm.g, "Цаг хэмжигч (секунд)");
  }
  if (M === "blood") {
    const an = X.add(X.rbox(3.4, 1.0, 2.4, 0.1, "#e2e8f0", { r: 0.45 }), 0.4, 0, -0.5); X.tag(an, "Автомат биохимийн анализатор (фотометр 340–700 нм)");
    extra.rot = cvPlane(X, 1.5, 1.5, 256, 256, { lit: true }); extra.rot.mesh.rotation.x = -Math.PI / 2; extra.rot.mesh.position.set(0.0, 1.02, -0.5); X.g.add(extra.rot.mesh); X.tag(extra.rot.mesh, "Роторын кюветүүд (37 °C)");
    X.add(X.cyl(0.78, 0.78, 0.02, "#334155"), 0.0, 1.0, -0.5);
    extra.arm = new T.Group(); extra.arm.position.set(1.4, 1.0, -0.5); X.g.add(extra.arm); extra.arm.add(X.cyl(0.08, 0.08, 0.7, "#94a3b8", { m: 0.6 })); const ab = X.box(1.2, 0.1, 0.12, "#475569"); ab.position.set(-0.6, 0.7, 0); extra.arm.add(ab); const nd = X.cyl(0.012, 0.012, 0.5, "#e5e7eb", { m: 0.9 }); nd.position.set(-1.15, 0.25, 0); extra.arm.add(nd); X.tag(extra.arm, "Дээж авах зүү (пипетдэх гар)");
    const rk = X.rack(4, { gap: 0.42 }); X.add(rk.g, 3.3, 0, 0.9); rk.slots.forEach((s, i) => { const tb = X.cyl(0.12, 0.12, 1.0, "#fde68a", { op: 0.8 }); tb.position.set(3.3 + s[0], 0.08, 0.9); X.g.add(tb); const cp = X.cyl(0.14, 0.14, 0.18, "#d4a017"); cp.position.set(3.3 + s[0], 1.08, 0.9); X.g.add(cp); });
    X.tag(rk.g, "Ийлдэс ялгах хуруу шил (SST, центрифугдсэн)");
  }
  if (M === "air") {
    const st = X.add(X.rbox(1.8, 2.2, 1.6, 0.08, "#f1f5f9", { r: 0.5 }), 0.6, 0, -0.6); X.tag(st, "Агаарын чанарын хяналтын станц");
    X.add(X.cyl(0.06, 0.06, 1.2, "#94a3b8", { m: 0.7 }), 0.6, 2.2, -0.6); const hd = X.add(X.cyl(0.3, 0.22, 0.35, "#475569", { m: 0.5 }), 0.6, 3.35, -0.6); X.tag(hd, "PM10/PM2.5 импактор толгой (16.7 л/мин)");
    X.add(X.cyl(0.36, 0.36, 0.06, "#64748b"), 0.6, 3.7, -0.6);
    extra.fan = X.add(X.box(0.9, 0.08, 0.08, "#334155"), 0.6, 1.3, 0.22); extra.fan.position.z = 0.24;
    extra.pt = X.bubbles({ x: 0.6, z: -0.6, r: 0.7, y0: 3.8, y1: 6.2, size: 0.035, n: 60, speed: -0.6, color: "#6b7280" });
    extra.sun = X.add(X.box(1.6, 0.05, 1.0, "#1e3a8a", { m: 0.3, r: 0.2 }), 3.4, 1.4, -1.6); extra.sun.rotation.x = -0.6; X.add(X.cyl(0.05, 0.05, 1.4, "#94a3b8"), 3.4, 0, -1.6); X.tag(extra.sun, "Нарны зай");
    extra.mon = X.monitor({ w: 2.6, h: 1.7 }); X.add(extra.mon.g, 3.6, 0, 0.6, -0.4); X.tag(extra.mon.g, "AQI дэлгэц");
  }
  if (M === "food") {
    extra.cyl = X.vessel("cyl", { r: 0.32, h: 2.6, color: "#fbfaf5", op: 0.96, level: 0.8, marks: 25, every: 5 }); X.add(extra.cyl.g, -1.4, 0, 0.0); X.tag(extra.cyl.g, "Хэмжээст цилиндр 250 мл (сүү)");
    const lac = new T.Group(); X.g.add(lac); lac.add(X.lathe([[0, 0], [0.12, 0.08], [0.15, 0.4], [0.12, 0.75], [0.04, 0.85], [0.04, 2.1], [0.05, 2.15]], X.glass())); const sh = X.cyl(0.08, 0.1, 0.12, "#64748b", { m: 0.5 }); sh.position.y = 0.02; lac.add(sh);
    extra.scale = cvPlane(X, 0.07, 1.2, 32, 512, { tr: true }); extra.scale.mesh.position.set(0, 1.5, 0.045); lac.add(extra.scale.mesh); extra.lac = lac; lac.position.set(-1.4, 3.6, 0.0); X.tag(lac, "Лактометр (20 °C, °L = (ρ − 1)·1000)", () => act("dip"));
    const th = X.add(X.cyl(0.025, 0.025, 2.4, "#f8fafc", { op: 0.7 }), -1.15, 0.9, -0.1); th.rotation.z = 0.08; X.add(X.cyl(0.035, 0.035, 0.2, "#dc2626"), -1.12, 0.9, -0.1); X.tag(th, "Термометр");
    extra.ref = X.device({ w: 1.3, h: 0.32, d: 0.45, color: "#0f172a", screen: { w: 0.7, h: 0.2, y: 0.18, px: 200 } }); X.add(extra.ref.g, 1.3, 0, 1.4, -0.2); X.tag(extra.ref.g, "Рефрактометр (Brix)");
    Object.values(MILK).forEach((m, i) => X.add(X.bottle({ label: m[0].split(" ")[0], color: "#f5f5f0", h: 1.0, r: 0.3 }), 1.0 + i * 0.8, 0, -2.2));
  }
  if (M === "abo") {
    extra.tile = cvPlane(X, 2.6, 1.0, 520, 200, { lit: true }); extra.tile.mesh.rotation.x = -Math.PI / 2; extra.tile.mesh.position.set(0.6, 0.125, 0.6); X.g.add(extra.tile.mesh);
    X.add(X.rbox(2.7, 0.12, 1.1, 0.04, "#f8fafc", { r: 0.25 }), 0.6, 0, 0.6); X.tag(extra.tile.mesh, "Цагаан шаазан хавтан (3 нүх) — дарж холих", () => act("mix"));
    [["Анти-A", "#2563eb"], ["Анти-B", "#facc15"], ["Анти-D", "#e5e7eb"]].forEach(([n, c], i) => { const b = X.bottle({ label: n, color: c, h: 0.9, r: 0.26, cap: "#f8fafc" }); X.add(b, -0.4 + i * 1.0, 0, -1.2); X.tag(b, `${n} моноклон ийлдэс (дусаагуур)`); });
    extra.tube = X.add(X.cyl(0.13, 0.13, 1.1, "#7f1d1d", { op: 0.85 }), 3.4, 0, 0.2); X.add(X.cyl(0.15, 0.15, 0.2, "#a78bfa"), 3.4, 1.1, 0.2); X.tag(extra.tube, "Цусны дээж (EDTA, ягаан таг)");
    extra.stick = X.add(X.cyl(0.02, 0.02, 1.0, "#e7d3a7"), 3.0, 0.02, 1.4); extra.stick.rotation.z = Math.PI / 2; X.tag(extra.stick, "Холигч саваа");
    extra.smv = mover(extra.stick);
  }
  const lbl = X.label("", M === "food" ? [-1.4, 3.9, 0] : M === "urine" ? [-1.6, 3.0, 0.3] : M === "air" ? [0.6, 4.2, -0.6] : M === "blood" ? [0.4, 2.2, -0.5] : M === "abo" ? [0.6, 1.4, 0.6] : [1.3, 4.3, BZ - 0.6], { cls: "big" });

  /* ---- үнэн утга ---- */
  function truth() {
    const r = R(); tru = {};
    if (M === "water") { const s = CFG.water.S[smp()][3], t = +pv("T"); Object.assign(tru, { pH: s.pH, ec: s.ec, do: s.ds * o2sat(t), tu: s.tu, no3: s.no3, po4: s.po4 }); }
    else if (M === "sea") { const s = CFG.sea.S[smp()][3], t = +pv("T"); tru.sal = s.S; tru.cond = condS(Math.max(0.05, s.S), t); tru.ref = s.S; tru.do = s.ds * o2sat(t, s.S); }
    else if (M === "soil") Object.assign(tru, CFG.soil.S[smp()][3]);
    else if (M === "blood") { const c = BCASE[pv("case")][1]; for (const q of BQ) tru[q[0]] = c[q[0]] * (q[0] === "cr" && pv("sex") === "f" ? 0.8 : 1); }
    else if (M === "air") { const a = ALOC[pv("loc")], h = +pv("hr"), w = a[2], gs = (c, wd) => { let d = Math.abs(h - c); d = Math.min(d, 24 - d); return Math.exp(-((d / wd) * (d / wd))); };
      const comb = w ? 0.55 + 1.1 * gs(21, 2.6) + 0.45 * gs(8.5, 1.8) : 0.75 + 0.35 * gs(8.5, 2) + 0.3 * gs(19, 2.5), oz = 0.45 + 0.85 * gs(15, 3.2);
      for (const q of AQ) tru[q[0]] = a[1][q[0]] * (q[0] === "o3" ? oz : q[0] === "pm10" && !w ? 0.7 + 0.5 * gs(14, 4) : comb); }
    else if (M === "food") { const m = MILK[pv("milk")], clr = 4 * (m[2] - 0.22 * m[1] - 0.72); Object.assign(tru, { fat: m[1], snf: m[2], clr, rho: 1 + clr / 1000, ts: 0.25 * clr + 1.22 * m[1] + 0.72, brix: m[2] + 1.0, org: m[3], lr: clr - 0.2 * (pv("T") - 20) }); }
    void r;
  }
  const lims = (k) => M === "soil" ? CROP[pv("crop")][1][k] : null;
  function verdict(q, v) { // → [индекс %, "хэвийн"/"хэтэрсэн", өнгө]
    const [k, , , , ty, lim] = q;
    if (ty === "max") return [v / lim * 100, v <= lim ? "хэвийн" : "хэтэрсэн", v <= lim ? "#16a34a" : "#dc2626"];
    if (ty === "min") return [lim / Math.max(v, 1e-3) * 100, v >= lim ? "хэвийн" : "дутмаг", v >= lim ? "#16a34a" : "#dc2626"];
    if (ty === "rng") { const mid = (lim[0] + lim[1]) / 2, hw = (lim[1] - lim[0]) / 2; return [Math.abs(v - mid) / hw * 100, v >= lim[0] && v <= lim[1] ? "хэвийн" : "хэтэрсэн", v >= lim[0] && v <= lim[1] ? "#16a34a" : "#dc2626"]; }
    if (ty === "opt") { const [lo, hi] = lims(k); return [v / hi * 100, v < lo ? "дутмаг" : v > hi ? "илүүдэл" : "оновчтой", v < lo ? "#f59e0b" : v > hi ? "#dc2626" : "#16a34a"]; }
    return [0, "", "#64748b"];
  }

  /* ---- дэлгэц ---- */
  function drawScreen() {
    const sc = meter.scr; if (!sc) return;
    sc.set((c, W, H) => {
      c.textAlign = "left"; c.fillStyle = "#7dffb2"; c.font = "700 20px ui-monospace, Consolas, monospace";
      if (CFG[M]) { const Q = CFG[M].Q.filter((q) => q[0] !== "ref" && !(M === "water" && (q[0] === "no3" || q[0] === "po4")) && !(M === "soil" && "npk".includes(q[0]) && q[0].length === 1 && q[0] !== "om")); const inS = dipK > 0.95 && stage === 2;
        Q.forEach((q, i) => { const v = rd[q[0]]; c.fillStyle = "#7dffb2"; c.fillText(`${q[1].split(" (")[0].padEnd(11).slice(0, 11)} ${inS && v != null ? (+v).toFixed(q[3]) : "---"} ${q[2]}`, 14, 30 + i * 28); });
        c.fillStyle = stab > 0.97 && inS ? "#86efac" : "#fbbf24"; c.fillText(inS ? (stab > 0.97 ? "✓ ТОГТВОРТОЙ" : "… тогтворжиж байна") : stage === 1 ? "зайлж байна" : "зонд агаарт", 14, H - 14);
        c.fillStyle = "#94a3b8"; c.textAlign = "right"; c.fillText(`${(M === "soil" ? 20 : +pv("T")).toFixed(1)} °C`, W - 14, H - 14); }
      else if (M === "blood") { c.fillText(`Ийлдэс: ${pv("case") ? "Өвчтөн " + String.fromCharCode(65 + Object.keys(BCASE).indexOf(pv("case"))) : ""}`, 14, 28); BQ.forEach((q, i) => { const v = measured[q[0]]; if (v == null) return; const [lo, hi] = q[5] && pv("sex") === "f" ? q[5] : q[4], f = v > hi ? "H" : v < lo ? "L" : ""; c.fillStyle = f ? "#fca5a5" : "#7dffb2"; c.fillText(`${q[1].padEnd(9).slice(0, 9)} ${v.toFixed(q[3]).padStart(6)} ${f}`, 14 + (i >= 4 ? 205 : 0), 60 + (i % 4) * 30); }); c.fillStyle = "#fbbf24"; c.fillText(busyA ? `Хэмжиж байна… ${BQ[Math.min(7, stage)]?.[1] || ""}` : Object.keys(measured).length ? "✓ Дууссан" : "Бэлэн", 14, H - 12); }
      else if (M === "air") { AQ.forEach((q, i) => { const v = rd[q[0]]; c.fillStyle = v != null && v > q[4] ? "#fca5a5" : "#7dffb2"; c.fillText(`${q[1].padEnd(6)} ${v != null ? v.toFixed(q[3]).padStart(6) : "  ---"} ${q[2]}`, 14, 30 + i * 27); }); const a = aqi(rd); c.fillStyle = a ? a[2] : "#94a3b8"; c.fillText(a ? `AQI ${a[0]} ${a[1]}` : "AQI ---", 14, H - 12); }
      else if (M === "urine") { c.fillText(`Судал: ${stripT < 0 ? "—" : `${Math.floor(stripT)} с`}`, 14, 28); if (measured.grades) PADS.forEach((p, i) => { c.fillStyle = "#7dffb2"; c.fillText(`${p[0].padEnd(4)} ${p[3][measured.grades[i]]}`, 14 + (i >= 5 ? 205 : 0), 58 + (i % 5) * 26); }); }
      else if (M === "food") { const L_ = ["Өөх", "fat", "%"], rows = [["ρ", measured.rho, 4, "г/см³"], ["Өөх", measured.fat, 2, "%"], ["SNF", measured.snf, 2, "%"], ["TS", measured.ts, 2, "%"], ["Brix", measured.brix, 1, "°Bx"]]; void L_;
        rows.forEach(([n, v, d, u], i) => c.fillText(`${n.padEnd(5)} ${v != null ? v.toFixed(d) : "---"} ${u}`, 14, 32 + i * 30)); c.fillStyle = "#94a3b8"; c.fillText(`Сүү ${pv("T")} °C`, 14, H - 12); }
      else if (M === "abo") { c.fillText(`Өвчтөн ${+pv("pat") + 1}`, 14, 30); ["Анти-A", "Анти-B", "Анти-D"].forEach((n, i) => { const g = aggG(i); c.fillStyle = g > 1.5 ? "#fca5a5" : "#7dffb2"; c.fillText(`${n}: ${mixing || agg ? (g > 1.5 ? `+ (${g.toFixed(0)}+)` : "−") : "…"}`, 14, 64 + i * 30); }); c.fillStyle = "#fbbf24"; c.fillText(agg > 0.9 ? `Бүлэг: ${typeOf()}` : mixing ? "холиж байна…" : "", 14, H - 12); }
    });
  }
  const aqiTab = { pm25: [[0, 9, 0, 50], [9.1, 35.4, 51, 100], [35.5, 55.4, 101, 150], [55.5, 125.4, 151, 200], [125.5, 225.4, 201, 300], [225.5, 325.4, 301, 500]], pm10: [[0, 54, 0, 50], [55, 154, 51, 100], [155, 254, 101, 150], [255, 354, 151, 200], [355, 424, 201, 300], [425, 604, 301, 500]] };
  const AQC = [[50, "Сайн", "#22c55e"], [100, "Дунд", "#eab308"], [150, "Мэдрэг бүлэгт хортой", "#f97316"], [200, "Эрүүл бус", "#ef4444"], [300, "Маш эрүүл бус", "#a855f7"], [500, "Аюултай", "#9f1239"]];
  function aqi(v) { if (!v || v.pm25 == null) return null; let best = 0, by = "";
    for (const k of ["pm25", "pm10"]) { const c = k === "pm25" ? Math.floor(v[k] * 10) / 10 : Math.floor(v[k]); const row = aqiTab[k].find((r) => c <= r[1]) || aqiTab[k][5]; const I = Math.round((row[3] - row[2]) / (row[1] - row[0]) * (Math.min(c, row[1]) - row[0]) + row[2]); if (I > best) { best = I; by = k === "pm25" ? "PM2.5" : "PM10"; } }
    const cat = AQC.find((q) => best <= q[0]) || AQC[5]; return [best, cat[1], cat[2], by]; }
  // ABO
  const bt = () => BTYPE[+pv("pat") % BTYPE.length], antig = (b) => [b.includes("A"), b.includes("B"), b.includes("+")];
  const aggG = (i) => { const pos = antig(bt())[i]; return pos ? (i === 2 ? 3 : 4) * agg : 0.2 * agg; };
  const typeOf = () => { const [a, b, d] = [0, 1, 2].map((i) => aggG(i) > 1.5); return (a && b ? "AB" : a ? "A" : b ? "B" : "O") + (d ? "+" : "−"); };
  const compat = (don, rec) => { const [da, db, dd] = antig(don), [ra, rb, rd_] = antig(rec); return (!da || ra) && (!db || rb) && (!dd || rd_); };
  function drawTile() {
    const c = extra.tile.ctx; c.fillStyle = "#fbfbf8"; c.fillRect(0, 0, 520, 200);
    ["Анти-A", "Анти-B", "Анти-D"].forEach((n, i) => { const x = 95 + i * 165, y = 92; c.fillStyle = "#eceae4"; c.beginPath(); c.arc(x, y, 62, 0, 7); c.fill(); c.fillStyle = "#475569"; c.font = FONT(18, 800); c.textAlign = "center"; c.fillText(n, x, 186);
      if (stage < 1) return; const rc = ["rgba(96,140,230,.55)", "rgba(240,205,70,.55)", "rgba(230,230,230,.6)"][i]; c.fillStyle = rc; c.beginPath(); c.arc(x, y, 48, 0, 7); c.fill(); if (stage < 2) return;
      const g = aggG(i) / 4, Rr = rng(seed + i * 31);
      c.fillStyle = `rgba(150,20,30,${0.85 * (1 - g * 0.85)})`; c.beginPath(); c.arc(x, y, 46, 0, 7); c.fill();
      if (g > 0.05) for (let k = 0; k < 26; k++) { const a = Rr() * 6.28, r = Math.sqrt(Rr()) * 40, s = 3 + Rr() * 8 * g; c.fillStyle = "#7f1d1d"; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, s, 0, 7); c.fill(); } });
    extra.tile.refresh();
  }
  function drawPads(t) {
    const c = extra.pads.ctx, cs = M === "urine" ? curCase() : null; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 32, 448);
    PADS.forEach((p, i) => { const g = t < 0 ? -1 : readG(i, t, true), col = g < 0 ? "#f5f2ea" : colAt(i, g); c.fillStyle = col; c.fillRect(4, 8 + i * 38, 24, 30); }); void cs;
    extra.pads.refresh();
  }
  const curCase = () => { const g = UCASE[pv("case")][1].slice(); if (pv("vitc")) { g[0] = Math.max(0, g[0] - 2); g[4] = 0; g[8] = 0; } return g; };
  function readG(i, t, cont) { const p = PADS[i], tg = curCase()[i], base = i === 3 || i === 5 ? 0 : 0, f = 1 - Math.exp(-t / (p[2] / 3)), over = t > 2 * p[2] && [2, 4, 9].includes(i) ? 0.7 : 0; const v = base + (tg - base) * f + over; return cont ? Math.min(p[3].length - 1, v) : Math.min(p[3].length - 1, Math.round(v)); }
  const colAt = (i, g) => { const cs = PADS[i][5], a = Math.floor(g), b = Math.min(cs.length - 1, a + 1); return mix(cs[a], cs[b], g - a); };
  function drawChartCard() {
    const c = extra.chart.ctx; c.fillStyle = "#ffffff"; c.fillRect(0, 0, 440, 520); c.fillStyle = "#0f172a"; c.font = FONT(20, 800); c.textAlign = "left"; c.fillText("Өнгөний хүснэгт", 12, 26);
    PADS.forEach((p, i) => { const y = 44 + i * 47; c.fillStyle = "#334155"; c.font = FONT(14, 800); c.fillText(`${p[1]}`, 10, y + 16); c.font = FONT(11, 600); c.fillStyle = "#64748b"; c.fillText(`${p[2]} с`, 10, y + 32);
      p[5].forEach((col, j) => { c.fillStyle = col; c.fillRect(118 + j * 45, y + 2, 38, 26); c.fillStyle = "#475569"; c.font = FONT(10, 700); c.textAlign = "center"; c.fillText(p[3][j], 137 + j * 45, y + 40); c.textAlign = "left"; }); });
    extra.chart.refresh();
  }
  function drawRotor() { const c = extra.rot.ctx; c.fillStyle = "#1e293b"; c.fillRect(0, 0, 256, 256); for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, x = 128 + Math.cos(a) * 100, y = 128 + Math.sin(a) * 100; c.fillStyle = k < Object.keys(measured).length * 2.5 ? ["#fde68a", "#fca5a5", "#a7f3d0", "#bfdbfe"][k % 4] : "#e2e8f0"; c.fillRect(x - 8, y - 8, 16, 16); } c.fillStyle = "#94a3b8"; c.beginPath(); c.arc(128, 128, 30, 0, 7); c.fill(); extra.rot.refresh(); }
  function drawLacScale() { const c = extra.scale.ctx; c.fillStyle = "#ffffff"; c.fillRect(0, 0, 32, 512); c.fillStyle = "#111827"; c.font = FONT(11, 800); c.textAlign = "left";
    for (let L_ = 15; L_ <= 40; L_++) { const y = 500 - (L_ - 15) / 25 * 490; c.fillRect(0, y, L_ % 5 ? 8 : 14, 2); if (L_ % 5 === 0) c.fillText(L_, 15, y + 4); } extra.scale.refresh(); }
  function drawAQIMon() { const c = extra.mon.ctx, W = extra.mon.W, H = extra.mon.H, a = aqi(rd); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); c.textAlign = "center";
    c.fillStyle = a ? a[2] : "#475569"; c.beginPath(); c.arc(W * 0.28, H * 0.52, H * 0.32, 0, 7); c.fill(); c.fillStyle = "#0b1020"; c.font = FONT(120, 800); c.fillText(a ? a[0] : "--", W * 0.28, H * 0.52 + 40); c.font = FONT(34, 800); c.fillStyle = "#e2e8f0"; c.fillText("AQI", W * 0.28, H * 0.16);
    c.textAlign = "left"; c.font = FONT(38, 800); c.fillStyle = a ? a[2] : "#94a3b8"; c.fillText(a ? a[1] : "Хэмжээгүй", W * 0.52, H * 0.3); c.font = FONT(30, 600); c.fillStyle = "#cbd5e1"; c.fillText(`${ALOC[pv("loc")][0].split(" — ")[0]}, ${pv("hr")}:00`, W * 0.52, H * 0.45); if (a) c.fillText(`Гол бохирдуулагч: ${a[3]}`, W * 0.52, H * 0.6); extra.mon.refresh(); }

  /* ---- үйлдэл ---- */
  function act(k) {
    if (k === "meas") measure();
    else if (k === "dip") dip();
    else if (k === "mix") mix_();
    else if (k === "rec") record();
    X.sync();
  }
  function measure() {
    if (CFG[M]) { if (cmover.busy) return; truth(); const x = BX[smp()];
      stage = 1; stab = 0; rd = {};
      cmover.go([RX, 3.42, BZ], 0.45).wait(0.05, () => (dipT = 1)).wait(0.9, () => (dipT = 0)).wait(0.6).go([x, 3.42, BZ], 0.7, () => { stage = 2; dipT = 1; X.step(1); }); X.step(0); return; }
    if (M === "blood") { if (busyA) return; truth(); measured = {}; busyA = true; stage = 0; tmix = 0; X.step(1); return; }
    if (M === "air") { truth(); busyA = true; stab = 0; rd = {}; tmix = 0; X.step(1); return; }
  }
  function dip() {
    if (M === "urine") { if (extra.smv.busy) return; truth(); stripT = -1; measured = {}; const st = extra.st; st.position.set(-1.6, 2.6, 0.3); st.rotation.x = Math.PI / 2; stage = 1;
      extra.smv.go([-1.6, 1.65, 0.3], 0.5).wait(0.7).go([-1.6, 2.6, 0.3], 0.4, () => { stripT = 0; stage = 2; X.step(1); }).go([1.2, 0.05, 1.25], 0.8, () => { stage = 3; }); return; }
    if (M === "food") { if (busyA) return; truth(); busyA = true; stab = 0; tmix = 0; rd = {}; X.step(0); return; }
    if (M === "abo") { stage = Math.max(stage, 1); agg = 0; mixing = false; tmix = 0; drawTile(); setTimeout0(() => { stage = 2; drawTile(); X.step(1); }); return; }
    if (CFG[M] || M === "blood" || M === "air") measure();
  }
  const setTimeout0 = (fn) => { let t = 0; const f = X.anim((dt) => { t += dt; if (t > 0.6) { X._anims.splice(X._anims.indexOf(f), 1); fn(); } }); };
  function mix_() {
    if (M !== "abo") return; if (stage < 2) { X.note("Эхлээд ийлдэс ба цус дусаана уу", true); return; }
    mixing = true; tmix = 0; agg = 0; X.plotClear(); const s = extra.smv; s.stop(); [0, 1, 2].forEach((i) => { const x = 0.6 - 0.83 + i * 0.83; s.go([x, 0.25, 0.6], 0.3).go([x + 0.15, 0.25, 0.75], 0.15).go([x - 0.15, 0.25, 0.45], 0.15).go([x, 0.25, 0.6], 0.15); }); s.go([3.0, 0.02, 1.4], 0.4); X.step(2);
  }
  function record() {
    let html = "";
    if (CFG[M]) {
      if (stage !== 2 || dipK < 0.95) { X.note("Эхлээд зондыг дээжинд дүрнэ үү", true); return; }
      if (stab < 0.97) X.note("Заалт бүрэн тогтворжоогүй байна — хүлээгээд бүртгэ", true);
      const sname = CFG[M].S[smp()][0], Q = CFG[M].Q, vals = {}; if (M === "water") { rd.no3 = tru.no3 * (1 + X.noise(0.04)); rd.po4 = tru.po4 * (1 + X.noise(0.05)); }
      if (M === "sea") rd.ref = tru.ref + X.noise(0.25);
      if (M === "soil") ["n", "p", "k", "om"].forEach((k) => (rd[k] = tru[k] * (1 + X.noise(0.05))));
      const bars = [];
      Q.forEach((q) => { const v = +rd[q[0]]; vals[q[0]] = v; const [ix, vd, col] = verdict(q, v); X.row([sname, q[1], +v.toFixed(q[3]), q[2], q[4] === "max" ? `≤ ${q[5]}` : q[4] === "min" ? `≥ ${q[5]}` : q[4] === "rng" ? `${q[5][0]}–${q[5][1]}` : q[4] === "opt" ? lims(q[0]).join("–") : "—", vd || "—"]); if (q[4] !== "info") bars.push([q[0] === "pH" ? "pH" : q[1].split(" ")[0].slice(0, 7), +Math.min(400, ix).toFixed(0), col]); });
      measured[smp()] = vals;
      if (M === "sea") { const o = ORGS[pv("org")], S = vals.sal; X.bars([["S (EC)", +S.toFixed(2), "#2563eb"], ["S (n_D)", +vals.ref.toFixed(1), "#0891b2"]]); X.chartCfg({ lines: [{ y: o[1], n: `${o[0].split(" (")[0]} мин`, c: "#16a34a" }, { y: Math.min(60, o[2]), n: "макс", c: "#dc2626" }] });
        html = `${sname}: C = ${vals.cond.toFixed(2)} мСм/см (${pv("T")} °C) → PSS-78: <b>S = ${S.toFixed(2)} ‰</b>; рефрактометр: ${vals.ref.toFixed(1)} ‰ (n<sub>D</sub> = ${(1.33299 + 0.000185 * vals.ref).toFixed(5)}). O₂ = ${vals.do.toFixed(2)} мг/л (ханалт ${(vals.do / o2sat(+pv("T"), S) * 100).toFixed(0)}%; давс ба T ихсэх тусам уусах чанар буурна). ${o[0]}: тэсвэрлэх муж ${o[1]}–${o[2]} ‰ → <b>${S >= o[1] && S <= o[2] ? "амьдрах боломжтой" : "амьдрах боломжгүй (осмосын стресс)"}</b>.`; }
      else { X.bars(bars);
        const bad = Q.filter((q) => q[4] !== "info" && verdict(q, vals[q[0]])[1] !== "хэвийн" && verdict(q, vals[q[0]])[1] !== "оновчтой");
        if (M === "water") html = `${sname}: ` + (bad.length ? `хэтэрсэн/дутмаг — ${bad.map((q) => `${q[1]} ${vals[q[0]].toFixed(q[3])} ${q[2]} (${q[4] === "min" ? "≥" : q[4] === "rng" ? "" : "≤"}${q[4] === "rng" ? q[5].join("–") : q[5]})`).join(", ")}` : "бүх үзүүлэлт стандартад нийцэж байна") + `. ${bad.some((q) => q[0] === "no3") ? "Нитрат их — бохир ус, нүхэн жорлонгийн нөлөө; нярай хүүхдэд метгемоглобинеми үүсгэх эрсдэлтэй. " : ""}${bad.some((q) => q[0] === "po4" || q[0] === "do") ? "Фосфат их, O₂ бага — органик бохирдол, эвтрофикацийн шинж." : ""}`;
        if (M === "soil") { const cr = CROP[pv("crop")]; const need = (k) => { const [lo, hi] = cr[1][k]; return Math.max(0, ((lo + hi) / 2 - vals[k]) * 2.6); };
          html = `${sname} → ${cr[0]}: ` + Q.map((q) => `${q[1].split(" (")[0]} ${vals[q[0]].toFixed(q[3])} (${verdict(q, vals[q[0]])[1]})`).join(", ") + `. Зөвлөмж: ${need("n") > 0 ? `N ≈ ${need("n").toFixed(0)} кг/га, ` : ""}${need("p") > 0 ? `P ≈ ${need("p").toFixed(0)} кг/га, ` : ""}${need("k") > 0 ? `K ≈ ${need("k").toFixed(0)} кг/га, ` : ""}${vals.pH < cr[1].pH[0] ? "шохойжуулах, " : vals.pH > cr[1].pH[1] ? "гипс/хүчиллэг бордоо, " : ""}${vals.ec > cr[1].ec[1] ? "давсжилтыг угааж зайлуулах, " : ""}${vals.om < cr[1].om[0] ? "органик бордоо (бууц, компост)" : "органик бодис хангалттай"} (0–20 см давхарга, 1 мг/кг ≈ 2.6 кг/га).`; }
      }
      X.step(2); X.step(3);
    } else if (M === "urine") {
      if (stripT < 0) { X.note("Эхлээд судлыг дүрнэ үү", true); return; }
      const g = PADS.map((p, i) => readG(i, stripT, false)), early = PADS.filter((p) => stripT < p[2] * 0.8).map((p) => p[0]), late = stripT > 150; measured.grades = g; measured.t = stripT;
      PADS.forEach((p, i) => X.row([p[1], p[3][g[i]] + (p[4] && g[i] ? " " + p[4] : ""), `${p[2]} с`, early.includes(p[0]) ? "эрт уншсан!" : late && [2, 4, 9].includes(i) ? "оройтсон!" : "зөв"]));
      X.bars(PADS.filter((p, i) => i !== 3 && i !== 5).map((p) => { const i = PADS.indexOf(p); return [p[0], g[i], g[i] > 0 ? "#dc2626" : "#16a34a"]; }));
      const f = []; if (g[0] >= 2) f.push("глюкозури → <b>чихрийн шижин</b> сэжиг (цусан дахь глюкоз &gt; ~10 ммоль/л)"); if (g[2] >= 2) f.push("кетонури → кетоацидозын эрсдэл"); if (g[8] >= 1 && g[9] >= 1) f.push("нитрит + лейкоцит → <b>шээсний замын бактерийн халдвар</b>"); else if (g[9] >= 2) f.push("лейкоцитури → үрэвсэл"); if (g[6] >= 3) f.push("их хэмжээний уураг → <b>бөөрний (шүүлтийн) эмгэг</b>"); if (g[1] >= 1 && g[7] >= 2) f.push("билирубин, уробилиноген ↑ → <b>элэгний эмгэг</b>"); if (g[4] >= 2) f.push("цус (гематури)");
      html = `${stripT.toFixed(0)}-р секундэд уншив: ` + PADS.map((p, i) => `${p[0]} ${p[3][g[i]]}`).join(", ") + ". " + (f.length ? f.join("; ") + "." : "<b>Хэвийн шээс.</b>") + (early.length ? ` ⚠️ ${early.join(", ")} нүдийг хэт эрт уншсан — сул эерэгийг алгасаж болно.` : "") + (late ? " ⚠️ 2 минутаас хэтэрсэн — өнгө гүнзгийрч худал эерэг өгнө." : "") + (pv("vitc") ? " ⚠️ C витамин глюкоз, цус, нитритийн нүдийг худал сөрөг болгоно." : "");
      X.step(3); X.step(4);
    } else if (M === "blood") {
      if (Object.keys(measured).length < BQ.length) { X.note("Эхлээд шинжилгээг дуусгана уу", true); return; }
      const sx = pv("sex"), fl = BQ.map((q) => { const [lo, hi] = q[5] && sx === "f" ? q[5] : q[4], v = measured[q[0]]; return [q, v, lo, hi, v > hi ? "H" : v < lo ? "L" : ""]; });
      fl.forEach(([q, v, lo, hi, f]) => X.row([q[1], +v.toFixed(q[3]), q[2], `${lo}–${hi}`, f || "хэвийн"]));
      X.bars(fl.map(([q, v, lo, hi, f]) => [q[1].split(" ")[0].slice(0, 6), +(v / hi * 100).toFixed(0), f === "H" ? "#dc2626" : f === "L" ? "#2563eb" : "#16a34a"]));
      const scr = measured.cr / 88.4, kap = sx === "f" ? 0.7 : 0.9, al = sx === "f" ? -0.241 : -0.302, egfr = 142 * Math.min(scr / kap, 1) ** al * Math.max(scr / kap, 1) ** -1.2 * 0.9938 ** 45 * (sx === "f" ? 1.012 : 1), dr = measured.ast / measured.alt;
      const f = []; if (measured.glu > 7) f.push(`глюкоз ${measured.glu.toFixed(1)} ммоль/л (≥ 7.0 өлөн үед → <b>чихрийн шижин</b>)`); if (measured.alt > 120) f.push(`АЛТ/АСТ ${measured.alt.toFixed(0)}/${measured.ast.toFixed(0)} Н/л, Де Ритис ${dr.toFixed(2)} (&lt;1 → <b>вируст гепатит</b>)`); if (egfr < 60) f.push(`eGFR ${egfr.toFixed(0)} мл/мин/1.73м² → <b>бөөрний архаг өвчний ${egfr < 15 ? 5 : egfr < 30 ? 4 : egfr < 45 ? "3b" : "3a"}-р үе</b>`); if (measured.k > 5.5) f.push(`K⁺ ${measured.k.toFixed(1)} — <b>гиперкалиеми</b> (зүрхний хэм алдагдах эрсдэл)`); if (measured.chol > 5.2) f.push(`холестерол ${measured.chol.toFixed(1)} ↑`);
      html = `eGFR (CKD-EPI 2021) = ${egfr.toFixed(0)} мл/мин/1.73м², АСТ/АЛТ = ${dr.toFixed(2)}. ` + (f.length ? f.join("; ") + "." : "<b>Бүх үзүүлэлт лавлах хүрээнд.</b>"); X.step(3); X.step(4);
    } else if (M === "air") {
      if (rd.pm25 == null) { X.note("Эхлээд дээж авна уу", true); return; }
      const a = aqi(rd); X.row([`${pv("hr")}:00`, ...AQ.map((q) => +rd[q[0]].toFixed(q[3])), a[0]]);
      X.bars(AQ.map((q) => [q[1], +(rd[q[0]] / q[4] * 100).toFixed(0), rd[q[0]] > q[4] ? "#dc2626" : "#16a34a"]));
      const over = AQ.filter((q) => rd[q[0]] > q[4]);
      html = `${ALOC[pv("loc")][0]}, ${pv("hr")}:00 — <b>AQI = ${a[0]} (${a[1]})</b>, гол бохирдуулагч ${a[3]}. PM2.5 = ${rd.pm25.toFixed(0)} мкг/м³: MNS 4585:2016 (24 ц, 50)-аас ${(rd.pm25 / 50).toFixed(1)}×, ДЭМБ-ын 2021 зөвлөмжөөс (15) ${(rd.pm25 / 15).toFixed(1)}× ${rd.pm25 > 15 ? "их" : "бага"}. ${over.length ? `Хэтэрсэн: ${over.map((q) => q[1]).join(", ")}.` : "Бүх үзүүлэлт стандартад багтсан."} ${ALOC[pv("loc")][2] ? "Өвлийн оройн оргил — гэр хорооллын түүхий нүүрсний зуух, урвуу температурын давхарга." : "Зуны O₂ өдрийн цагаар нарны гэрэлд NO₂-оос үүснэ."}`; X.step(3); X.step(4);
    } else if (M === "food") {
      if (measured.rho == null) { X.note("Эхлээд лактометр дүрж, анализатороор хэмжинэ үү", true); return; }
      const m = MILK[pv("milk")]; measured.org = m[3] + Math.round(X.noise(0.6)); const bars = [];
      FQ.forEach((q) => { const v = measured[q[0]], ok = v >= q[4]; X.row([q[1], +v.toFixed(q[3]), q[2], `≥ ${q[4]}`, ok ? "хэвийн" : "стандартаас доогуур"]); bars.push([q[0] === "rho" ? "Нягт" : q[1].split(" ")[0].slice(0, 7), +((q[0] === "rho" ? (v - 1) * 1000 / 27 : v / q[4]) * 100).toFixed(0), ok ? "#16a34a" : "#dc2626"]); });
      X.bars(bars); const aw = Math.max(0, (1 - measured.snf / 8.5) * 100);
      html = `Лактометр ${pv("T")} °C-д ${measured.lr.toFixed(1)} °L → залруулсан CLR = LR + 0.2·(T − 20) = ${measured.clr.toFixed(1)} → <b>ρ = ${measured.rho.toFixed(4)} г/см³</b>. Ричмонд: TS = 0.25·CLR + 1.22·F + 0.72 = ${measured.ts.toFixed(2)}%, SNF = ${measured.snf.toFixed(2)}%, чийг ${(100 - measured.ts).toFixed(1)}%. ` + (aw > 5 ? `<b>Нэмсэн ус ≈ ${aw.toFixed(0)}%</b> (1 − SNF/8.5). ` : "") + (measured.fat < 3.2 && measured.rho > 1.03 ? "<b>Өөх бага, нягт их → тосыг нь авсан.</b> " : "") + (measured.org < 17 ? `Органолептик ${measured.org}/20 — <b>чанаргүй</b> (үнэр, амт). ` : `Органолептик ${measured.org}/20. `) + `Дүгнэлт: ${FQ.every((q) => measured[q[0]] >= q[4]) ? "<b>стандарт хангана</b>" : "<b>стандарт хангахгүй</b>"}.`; X.step(3); X.step(4);
    } else if (M === "abo") {
      if (agg < 0.9) { X.note(mixing ? "Агглютинаци бүрэн гарахыг хүлээнэ үү (≈2 мин)" : "Эхлээд дусааж холино уу", true); return; }
      const ty = typeOf(), rc = pv("rec"), ok = compat(ty, rc), all = ["O−", "O+", "A−", "A+", "B−", "B+", "AB−", "AB+"].filter((r) => compat(ty, r));
      X.row([`Өвчтөн ${+pv("pat") + 1}`, ...[0, 1, 2].map((i) => (aggG(i) > 1.5 ? `+ (${aggG(i).toFixed(0)}+)` : "−")), ty, `${rc}: ${ok ? "тохирно" : "ТОХИРОХГҮЙ"}`]);
      html = `Анти-A ${aggG(0) > 1.5 ? "+" : "−"}, анти-B ${aggG(1) > 1.5 ? "+" : "−"}, анти-D ${aggG(2) > 1.5 ? "+" : "−"} → <b>${ty.replace("+", " Rh(+)").replace("−", " Rh(−)")}</b>. Хүлээн авагч ${rc}: ${ok ? "<b>цус сэлбэж болно</b>" : `<b>болохгүй</b> — хүлээн авагчийн ${!antig(rc)[0] && antig(ty)[0] ? "анти-A " : ""}${!antig(rc)[1] && antig(ty)[1] ? "анти-B " : ""}${!antig(rc)[2] && antig(ty)[2] ? "(Rh(−) хүнд Rh(+) цус → анти-D үүснэ) " : ""}эсрэгбие донорын эритроцитыг наалдуулна`}. Энэ донорын эритроцит тохирох хүлээн авагч: ${all.join(", ")}.`; X.step(3); X.step(4);
    }
    if (html) X.result(html);
  }

  /* ---- онол, текст ---- */
  const TX = {
    water: ["Гол, худаг, цоргоны усны pH, цахилгаан дамжуулалт, уусмал O₂, булингар, нитрат, фосфатыг хэмжиж ДЭМБ-ын зөвлөмж, стандарттай харьцуулах.", "<p><b>pH</b> = −lg a(H⁺); ундны ус 6.5–8.5. <b>EC</b> — ионы нийт агууламж, 25 °C-д шилжүүлнэ: EC₂₅ = EC<sub>T</sub>/(1 + 0.02(T − 25)); TDS ≈ 0.65·EC. <b>Уусмал O₂</b> температураас хамаарна (12 °C-д ханалт ≈ 10.8 мг/л); &lt; 5–6 мг/л бол загасанд хүнд.</p><p><b>Булингар</b> (NTU) — нефелометр, ДЭМБ ≤ 5 (халдваргүйжүүлэлтэд &lt; 1). <b>Нитрат</b> ≤ 50 мг/л (нярайн метгемоглобинеми), <b>фосфат</b> &gt; 0.1 мг/л бол эвтрофикац (замаг).</p>", ["Зондыг pH 4, 7, 10 буфероор шалгаж тохируулна (бэлэн)", "Зондыг нэрмэл усаар зайлж, дээжинд дүрнэ — заалт тогтворжихыг хүлээнэ", "Заалт, нитрат/фосфатын фотометрийн утгыг бүртгэнэ", "Стандарттай харьцуулж «хэвийн/хэтэрсэн» гэж дүгнэнэ, бусад дээжийг давтана"]],
    sea: ["Далай, тэнгис, нуурын усны давсжилтыг цахилгаан дамжуулалт (PSS-78) ба рефрактометрээр хэмжиж, организмын тэсвэртэй харьцуулах.", "<p>Практик давсжилт (PSS-78): S = Σa<sub>i</sub>R<sub>t</sub><sup>i/2</sup> + ΔS(T), R<sub>t</sub> = C(S,T)/C(35,T). Дундаж далайн ус S ≈ 35 ‰ (C ≈ 42.9 мСм/см 15 °C-д).</p><p>Рефрактометр: хугарлын илтгэгч n ≈ 1.3330 + 0.000185·S. O₂-ийн уусах чанар (Weiss): температур ба давсжилт ихсэх тусам буурна. Стеногалин организм давсжилтын нарийн мужид, эвригалин — өргөн мужид амьдарна.</p>", ["Дамжуулалтын зондыг стандарт далайн усаар тохируулна (бэлэн)", "Зондыг зайлж дээжинд дүрээд тогтворжуулна", "Дамжуулалт, O₂, рефрактометрийн заалтыг бүртгэнэ", "Хоёр аргын давсжилтыг харьцуулж организмын тэсвэртэй тулгана"]],
    soil: ["Хөрсний pH, давсжилт (EC), чийг, азот, фосфор, кали, органик бодисыг хэмжиж тариалах ургамлын оновчтой мужтай харьцуулан бордооны зөвлөмж гаргах.", "<p>Хөрсний pH-ийг 1:2.5 хөрс-усны суспензид, EC-г 1:5 суспензид хэмжинэ (EC₁:₅ × ~7 ≈ ECe). Ихэнх ургамалд pH 6–7.5 оновчтой; төмс хүчиллэг (5–6.5) хөрс илүүд үзнэ.</p><p>Фосфор — Олсены арга (NaHCO₃), кали — солилцох (NH₄OAc). 0–20 см давхаргад эзлэхүүн жин 1.3 г/см³ үед <b>1 мг/кг ≈ 2.6 кг/га</b>. Органик бодис &lt; 2% бол хөрсний бүтэц, ус барих чадвар муудна.</p>", ["Хөрсийг агаарт хатааж 2 мм шигшүүрээр шигшиж, усаар суспенз бэлтгэнэ (бэлэн)", "Зондыг зайлж дээжинд дүрээд тогтворжуулна", "pH, EC, чийг, NPK, органик бодисыг бүртгэнэ", "Ургамлын оновчтой мужтай харьцуулж бордооны тун тооцно"]],
    urine: ["Шээсний тест судлын 10 нүдийг өнгөний хүснэгттэй харьцуулан зөв унших хугацаанд уншиж, эмнэлзүйн тохиолдлыг тайлбарлах.", "<p>Нүд бүр химийн урвалаар өнгөө өөрчилнө: глюкоз — глюкоз оксидаза/пероксидаза; кетон — нитропруссид (ацетоацетат); цус — гемоглобины псевдопероксидаза; уураг — «уургийн алдаа» (тетрабромфенол хөх); нитрит — Грисс урвал (грам сөрөг нян нитратыг ангижруулна); лейкоцит — эстераза.</p><p><b>Унших хугацаа</b> чухал: эрт уншвал сул эерэг алдагдана, хэт оройтвол өнгө гүнзгийрч худал эерэг болно. Аскорбины хүчил (C витамин) пероксидазын урвалыг саатуулж глюкоз, цусыг худал сөрөг болгоно.</p>", ["Өглөөний дунд хэсгийн шээсийг цэвэр саванд авна (бэлэн)", "Судлыг 1–2 с дүрж, захыг нь арчина — цаг хэмжигч эхэлнэ", "Нүд бүрийг заасан хугацаанд өнгөний хүснэгттэй харьцуулж уншина", "Үр дүнг бүртгэнэ", "Эмнэлзүйн тохиолдлыг тайлбарлана"]],
    blood: ["Ийлдсийн биохимийн 8 үзүүлэлтийг автомат анализатороор хэмжиж, лавлах хүрээтэй харьцуулан H/L тэмдэглэж, эмгэгийг тайлбарлах.", "<p>Ферментийн фотометр: глюкоз — GOD-POD (505 нм), АЛТ/АСТ — NADH-ийн шингээлт буурах кинетик (340 нм), креатинин — Яффе, мочевин — уреаз-GLDH, Na⁺/K⁺ — ион сонгомол электрод.</p><p>eGFR (CKD-EPI 2021) = 142·min(Scr/κ,1)<sup>α</sup>·max(Scr/κ,1)<sup>−1.2</sup>·0.9938<sup>нас</sup>(·1.012 эмэгтэй). Де Ритисын харьцаа АСТ/АЛТ &lt; 1 — вируст гепатит, &gt; 2 — архины гэмтэл. K⁺ &gt; 5.5 ммоль/л — гиперкалиеми.</p>", ["Цусыг SST хуруу шилэнд авч, 30 мин бүлэгнүүлээд центрифугдэж ийлдэс ялгана (бэлэн)", "Анализаторт ийлдсийг байрлуулж шинжилгээг эхлүүлнэ", "8 үзүүлэлтийн хэмжилт дуусахыг хүлээнэ", "Үр дүнг лавлах хүрээтэй харьцуулж H/L тэмдэглэн бүртгэнэ", "eGFR, Де Ритис зэргийг тооцож дүгнэнэ"]],
    air: ["Улаанбаатарын өвөл, зуны агаарын PM2.5, PM10, SO₂, NO₂, CO, O₃-ийг хэмжиж AQI тооцох, MNS 4585:2016 ба ДЭМБ-ын зөвлөмжтэй харьцуулах.", "<p>PM2.5 — аэродинамик голч ≤ 2.5 мкм тоосонцор, уушгины цулцанд хүрнэ. Хэмжилт: бета-цацрагийн шингээлт эсвэл гэрлийн сарнилт. Хий: SO₂ — УЯ флуоресценц, NO₂ — хемилюминесценц, CO — ИУ шингээлт, O₃ — УЯ шингээлт.</p><p><b>AQI</b> (АНУ-ын EPA): I = (I<sub>hi</sub> − I<sub>lo</sub>)/(C<sub>hi</sub> − C<sub>lo</sub>)·(C − C<sub>lo</sub>) + I<sub>lo</sub>, хамгийн их дэд индекс. MNS 4585:2016 (24 ц): PM2.5 50, PM10 100, SO₂ 50, NO₂ 50 мкг/м³; ДЭМБ 2021: PM2.5 15, PM10 45.</p>", ["Станцыг тохируулж, дээж авах насосыг (16.7 л/мин) асаана (бэлэн)", "Байршил, цагийг сонгож 1 цагийн дээж авна", "Заалт тогтворжмогц бүртгэнэ", "AQI ба стандарттай харьцуулж дүгнэнэ, өөр цагт давтана"]],
    food: ["Сүүний нягтыг лактометрээр, өөх, хуурай бодисыг анализатороор, Brix-ийг рефрактометрээр хэмжиж, органолептик үнэлгээтэй хамт стандарттай харьцуулах.", "<p>Лактометрийн заалт LR = (ρ − 1)·1000; 20 °C-ээс өөр температурт <b>CLR = LR + 0.2·(T − 20)</b>. Ричмондын томьёо: <b>TS = 0.25·CLR + 1.22·F + 0.72</b>, SNF = TS − F.</p><p>Ус нэмэхэд нягт, SNF буурна (нэмсэн ус ≈ (1 − SNF/8.5)·100%); тосыг авахад нягт нэмэгдэж, өөх буурна. Үнээний түүхий сүү: ρ ≥ 1.027 г/см³, өөх ≥ 3.2%, SNF ≥ 8.2%. Органолептик: өнгө, үнэр, амт, тогтоц (тус бүр 5 оноо).</p>", ["Сүүг холиод 250 мл цилиндрт хийнэ, температурыг хэмжинэ (бэлэн)", "Лактометрийг дүрж, хөвөлт тогтворжмогц заалтыг уншина", "Анализатор ба рефрактометрээр өөх, SNF, Brix хэмжинэ", "Органолептик үнэлгээ хийж бүх үзүүлэлтийг бүртгэнэ", "Стандарттай харьцуулж хуурамчаар хольсон эсэхийг тогтооно"]],
    abo: ["Анти-A, анти-B, анти-D ийлдсээр эритроцитын агглютинацийг ажиглаж ABO/Rh бүлгийг тодорхойлох, донор-хүлээн авагчийн тохироог үнэлэх.", "<p>Эритроцитын гадаргуун эсрэгтөрөгч (A, B, RhD) харгалзах эсрэгбиетэй урвалд орж <b>агглютинаци</b> (бөөгнөрөл) үүсгэнэ. A бүлэг — анти-A +; B — анти-B +; AB — хоёулаа +; O — хоёулаа −; Rh(+) — анти-D +.</p><p>Цус сэлбэхэд донорын эритроцитын эсрэгтөрөгч хүлээн авагчийн эсрэгбиетэй тааралдах ёсгүй: O(−) — бүх нийтийн донор, AB(+) — бүх нийтийн хүлээн авагч. Монголд B бүлэг харьцангуй элбэг (~33%), Rh(−) ховор.</p>", ["Хавтангийн 3 нүхэнд анти-A, анти-B, анти-D дусаана", "Нүх бүрт 1 дусал цус нэмнэ", "Саваагаар холиж 2 минут хөдөлгөнө", "Агглютинацийг уншиж бүлгийг бүртгэнэ", "Хүлээн авагчтай тохирох эсэхийг дүгнэнэ"]],
  }[M];
  const titleM = { water: "Усны чанарын шинжилгээ", sea: "Далайн усны давсжилт", soil: "Хөрсний шинжилгээ", urine: "Шээсний тест судлын шинжилгээ", blood: "Цусны биохимийн шинжилгээ", air: "Агаарын чанар ба AQI", food: "Сүүний чанарын шинжилгээ", abo: "ABO / Rh цусны бүлэг" }[M];
  const kit = { water: ["Олон параметрийн хэмжигч (pH, EC, O₂, булингар)", "pH 4/7/10 буфер", "Фотометр, нитрат/фосфатын урвалж", "Нэрмэл ус, дээжийн аяга"], sea: ["Дамжуулалтын хэмжигч (ATC)", "Рефрактометр (‰)", "O₂-ийн зонд", "Стандарт далайн ус"], soil: ["Хөрсний pH/EC зонд", "TDR чийгийн мэдрэгч", "NPK хурдан тест", "2 мм шигшүүр, нэрмэл ус"], urine: ["10 нүдтэй шээсний тест судал", "Өнгөний хүснэгт", "Шээсний ариун сав", "Цаг хэмжигч", "Бээлий"], blood: ["Автомат биохимийн анализатор", "SST хуруу шил, центрифуг", "Калибратор, хяналтын ийлдэс", "Урвалжийн иж бүрдэл"], air: ["Агаарын чанарын станц (β-шингээлт, хийн анализатор)", "PM10/PM2.5 импактор", "Тохируулгын хий", "AQI дэлгэц"], food: ["Лактометр (20 °C)", "250 мл цилиндр, термометр", "Сүүний ультрасоник анализатор", "Рефрактометр (Brix)"], abo: ["Анти-A, анти-B, анти-D моноклон ийлдэс", "Цагаан шаазан хавтан", "Холигч саваа", "EDTA цусны дээж"] }[M];
  const chart = M === "sea" ? { x: "Арга", y: "Давсжилт, ‰", yr: [0, 45] } : M === "abo" ? { x: "Хугацаа, с", y: "Агглютинаци (0–4+)", type: "line", yr: [0, 4.2], xr: [0, 120], series: [{ n: "Анти-A", c: "#2563eb" }, { n: "Анти-B", c: "#ca8a04" }, { n: "Анти-D", c: "#64748b" }] }
    : M === "urine" ? { x: "Нүд (SG, pH-ээс бусад)", y: "Зэрэг (0 = сөрөг)", yr: [0, 5], lines: [{ y: 0.5, n: "хэвийн хязгаар", c: "#dc2626" }] }
    : { x: { water: "Үзүүлэлт", soil: "Үзүүлэлт (оновчтой дээд хязгаарт)", blood: "Үзүүлэлт (лавлах дээд хязгаарт)", air: "Бохирдуулагч (MNS 4585 хязгаарт)", food: "Үзүүлэлт (стандартын доод хязгаарт)" }[M], y: M === "food" ? "Стандартад харьцуулсан, %" : "Хязгаарт харьцуулсан, %", lines: [{ y: 100, n: M === "food" ? "доод хязгаар" : "хязгаар", c: "#dc2626" }] };
  const cols = { water: ["Дээж", "Үзүүлэлт", "Утга", "Нэгж", "Хязгаар", "Дүгнэлт"], sea: ["Дээж", "Үзүүлэлт", "Утга", "Нэгж", "Хязгаар", "Дүгнэлт"], soil: ["Дээж", "Үзүүлэлт", "Утга", "Нэгж", "Оновчтой", "Дүгнэлт"], urine: ["Нүд", "Үр дүн", "Унших хугацаа", "Тэмдэглэл"], blood: ["Үзүүлэлт", "Утга", "Нэгж", "Лавлах", "Тэмдэг"], air: ["Цаг", "PM2.5", "PM10", "SO₂", "NO₂", "CO", "O₃", "AQI"], food: ["Үзүүлэлт", "Утга", "Нэгж", "Стандарт", "Дүгнэлт"], abo: ["Өвчтөн", "Анти-A", "Анти-B", "Анти-D", "Бүлэг", "Тохироо"] }[M];
  const actions = CFG[M] ? [{ k: "meas", n: "Зонд дүрэх", pri: true, icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }]
    : M === "urine" ? [{ k: "dip", n: "Судал дүрэх", pri: true, icon: "drop" }, { k: "rec", n: "Уншиж бүртгэх", icon: "rec" }]
    : M === "blood" ? [{ k: "meas", n: "Шинжилгээ эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }]
    : M === "air" ? [{ k: "meas", n: "Дээж авах (1 ц)", pri: true, icon: "play" }, { k: "next", n: "+1 цаг", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }]
    : M === "food" ? [{ k: "dip", n: "Лактометр дүрэх", pri: true, icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }]
    : [{ k: "dip", n: "Ийлдэс + цус дусаах", pri: true, icon: "drop" }, { k: "mix", n: "Холих", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }];

  return {
    title: titleM, goal: TX[0], theory: TX[1], steps: TX[2], kit, params, chart: Object.assign({ type: "line" }, chart), cols, actions,
    safety: M === "blood" || M === "abo" || M === "urine" ? "Биологийн дээж халдвартай байж болзошгүй — бээлий, халад, нүдний хамгаалалт заавал. Зүү, хурц үзүүрийг тусгай саванд хаяна. Асгарсан дээжийг 0.5% гипохлоритоор ариутгана." : M === "air" ? "Станцын насос, цахилгааны хэсгийг тэжээлгүй үед засварлана. Тохируулгын хийн баллоныг бэхэлж, агааржуулалттай өрөөнд хадгална." : "Дээж авахдаа бээлий өмсөнө. Зондыг дээж хооронд нэрмэл усаар зайлна — бохирдол заалтыг гажуудуулна. Урвалжийн (кадми, молибдат) хаягдлыг тусгай саванд цуглуулна.",
    view: CFG[M] ? { pos: [0.4, 6.8, 12.0], target: [0.4, 1.6, -0.4] } : M === "urine" ? { pos: [0.3, 5.8, 9.8], target: [0.4, 1.2, 0] } : M === "abo" ? { pos: [0.4, 6.0, 8.6], target: [0.6, 0.6, 0.2] } : M === "food" ? { pos: [0.0, 5.4, 10.2], target: [-0.4, 1.4, 0] } : { pos: [0.0, 6.4, 11.2], target: [0, 1.4, -0.4] },
    reset() {
      truth(); rd = {}; measured = {}; dipK = 0; dipT = 0; stab = 0; busyA = false; agg = 0; mixing = false; tmix = 0; stripT = -1; stage = 0;
      if (cmover) { cmover.stop(); car.position.set(RX, 3.42, BZ); }
      if (M === "urine") { extra.smv.stop(); extra.st.position.set(-1.6, 2.6, 0.3); extra.st.rotation.x = Math.PI / 2; drawPads(-1); drawChartCard(); }
      if (M === "food") { extra.lac.position.set(-1.4, 3.6, 0); drawLacScale(); }
      if (M === "abo") { extra.smv.stop(); extra.stick.position.set(3.0, 0.02, 1.4); drawTile(); }
      if (M === "blood") drawRotor(); if (M === "air") drawAQIMon();
      X.plotClear(); X.result(null); drawScreen(); X.step(0);
    },
    onParam(k) {
      if (k === "rec" && M === "abo") { if (agg > 0.9) record(); return; }
      if (k === "org" && M === "sea") { const o = ORGS[pv("org")]; X.chartCfg({ lines: [{ y: o[1], n: `${o[0].split(" (")[0]} мин`, c: "#16a34a" }, { y: Math.min(60, o[2]), n: "макс", c: "#dc2626" }] }); return; }
      if (k === "samp") { truth(); if (stage === 2) { stage = 0; dipT = 0; } return; }
      if (k === "T" || k === "crop" || k === "case" || k === "sex" || k === "vitc" || k === "milk" || k === "loc" || k === "hr") { truth(); stab = Math.min(stab, 0.3); }
      if (M === "abo" && k === "pat") { agg = 0; mixing = false; stage = 0; drawTile(); X.plotClear(); }
      if (M === "urine" && (k === "case" || k === "vitc")) { stripT = -1; measured = {}; stage = 0; extra.smv.stop(); extra.st.position.set(-1.6, 2.6, 0.3); extra.st.rotation.x = Math.PI / 2; drawPads(-1); }
      if (M === "blood") { measured = {}; drawRotor(); }
      if (M === "food") { measured = {}; extra.lac.position.set(-1.4, 3.6, 0); }
      if (M === "air") { rd = {}; busyA = false; drawAQIMon(); }
    },
    onAction(k) { if (k === "next") { X.setParam("hr", (+pv("hr") + 1) % 24); this.onParam("hr"); measure(); X.sync(); return; } act(k); },
    tick(dt) {
      if (cmover) { cmover.upd(dt); dipK += (dipT - dipK) * Math.min(1, dt * 4); const ext = 0.25 + 2.05 * dipK; prb.position.y = -ext + 0.0; cab.scale.y = Math.max(0.05, ext); cab.position.y = -ext;
        if (stage === 2 && dipK > 0.9) { stab = Math.min(1, stab + dt / 4); const k = 1 - Math.exp(-dt * 1.4);
          for (const q of CFG[M].Q) { if (tru[q[0]] == null) continue; const target = tru[q[0]] * (1 + (1 - stab) * 0.08 * Math.sin(performance.now() / 300 + q[0].length)); rd[q[0]] = rd[q[0]] == null ? target * 0.6 : rd[q[0]] + (target - rd[q[0]]) * k + X.noise(Math.abs(tru[q[0]]) * 0.002); }
          if (M === "sea" && rd.cond != null) rd.sal = sCond(rd.cond, +pv("T")); }
        if (M === "water" && extra.cv && stage === 2) { extra.cv[0].material = X.mat("#f472b6", { op: clamp(0.15 + tru.no3 / 80, 0.15, 0.9) }); extra.cv[1].material = X.mat("#2563eb", { op: clamp(0.15 + tru.po4 / 2, 0.15, 0.9) }); }
        if (M === "soil" && extra.cv && stage === 2) { extra.cv[0].setColor("#f472b6", clamp(0.15 + tru.n / 50, 0.15, 0.9)); extra.cv[1].setColor("#2563eb", clamp(0.15 + tru.p / 60, 0.15, 0.9)); extra.cv[2].setColor("#e5e7eb", clamp(0.2 + tru.k / 400, 0.2, 0.9)); }
        if (M === "sea" && extra.ref.scr && stage === 2 && stab > 0.5) extra.ref.scr.set(`${(tru.ref + 0.05).toFixed(1)} ‰`);
        if (M === "water" && extra.ph.scr && stage === 2 && stab > 0.5) extra.ph.scr.set(`NO₃ ${tru.no3.toFixed(1)}  PO₄ ${tru.po4.toFixed(2)}`); }
      if (M === "urine") { extra.smv.upd(dt); const st = extra.st; if (stage === 3 || (stage === 2 && extra.smv.busy && st.position.x > -1.5)) st.rotation.x += (0 - st.rotation.x) * Math.min(1, dt * 5);
        if (stripT >= 0) { stripT += dt * 6; if (Math.floor(stripT * 2) !== Math.floor((stripT - dt * 6) * 2)) drawPads(stripT); extra.tm.scr?.set(`${Math.floor(stripT / 60)}:${String(Math.floor(stripT % 60)).padStart(2, "0")}`); } }
      if (M === "blood" && busyA) { tmix += dt; extra.rot.mesh.rotation.z += dt * 3; const ti = Math.floor(tmix / 1.1); extra.arm.rotation.y = Math.sin(tmix * Math.PI / 1.1) * 0.9;
        if (ti > stage && stage < BQ.length) { const q = BQ[stage]; measured[q[0]] = tru[q[0]] * (1 + X.noise(0.02)); stage++; drawRotor(); X.step(2); if (stage >= BQ.length) { busyA = false; X.note("8 шинжилгээ дууслаа"); } } }
      if (M === "air") { extra.fan.rotation.x += dt * (busyA ? 20 : 2); extra.pt.set(busyA ? 0.8 : 0.1);
        if (busyA) { tmix += dt; stab = Math.min(1, tmix / 3); const k = 1 - Math.exp(-dt * 1.5); for (const q of AQ) rd[q[0]] = rd[q[0]] == null ? tru[q[0]] * 0.5 : rd[q[0]] + (tru[q[0]] - rd[q[0]]) * k + X.noise(tru[q[0]] * 0.01); if (tmix > 4) { busyA = false; X.step(2); } chartT += dt; if (chartT > 0.4) { chartT = 0; drawAQIMon(); } } }
      if (M === "food") { const lac = extra.lac; if (busyA) { tmix += dt; const sub = (1.045 - tru.rho) * 46, yEq = 0.35 + sub, y = tmix < 0.8 ? lerp(3.6, yEq + 0.5, tmix / 0.8) : yEq + 0.25 * Math.exp(-(tmix - 0.8) * 1.4) * Math.cos((tmix - 0.8) * 7); lac.position.y = y;
          if (tmix > 3.5) { busyA = false; measured.lr = tru.lr + X.noise(0.15); measured.clr = measured.lr + 0.2 * (pv("T") - 20); measured.rho = 1 + measured.clr / 1000; measured.fat = tru.fat * (1 + X.noise(0.02)); measured.ts = 0.25 * measured.clr + 1.22 * measured.fat + 0.72; measured.snf = measured.ts - measured.fat; measured.brix = tru.brix + X.noise(0.1); extra.ref.scr?.set(`${measured.brix.toFixed(1)} °Bx`); X.step(1); X.step(2); X.note(`Лактометр: ${measured.lr.toFixed(1)} °L`); } } }
      if (M === "abo") { extra.smv.upd(dt); if (mixing) { tmix += dt * 6; agg = clamp(1 - Math.exp(-tmix / 35), 0, 1) / 0.968; if (tmix >= 120) { mixing = false; agg = 1; } chartT += dt; if (chartT > 0.25) { chartT = 0; drawTile(); [0, 1, 2].forEach((i) => X.plot(i, +tmix.toFixed(1), +aggG(i).toFixed(2))); } } }
      scrT += dt; if (scrT > 0.2) { scrT = 0; drawScreen(); }
      lbl.set(CFG[M] ? (stage === 2 && dipK > 0.9 ? `${CFG[M].S[smp()][0]} · ${stab > 0.97 ? "✓ тогтвортой" : "тогтворжиж…"}` : stage === 1 ? "Нэрмэл усаар зайлж байна" : "Зонд бэлэн") : M === "urine" ? (stripT >= 0 ? `t = ${stripT.toFixed(0)} с` : "Судал бэлэн") : M === "blood" ? (busyA ? `Шинжилж байна ${stage}/${BQ.length}` : `${Object.keys(measured).length}/${BQ.length} үзүүлэлт`) : M === "air" ? `${pv("hr")}:00 · ${busyA ? "дээж авч байна" : rd.pm25 != null ? "PM2.5 " + rd.pm25.toFixed(0) : "бэлэн"}` : M === "food" ? (measured.lr != null ? `LR = ${measured.lr.toFixed(1)} °L` : "Лактометр") : `${mixing ? `${tmix.toFixed(0)} с` : agg > 0.9 ? typeOf() : "Бэлэн"}`);
    },
    read: () => {
      if (CFG[M]) { const r = CFG[M].Q.slice(0, M === "sea" ? 3 : 4).map((q) => [q[1].split(" (")[0], stage === 2 && dipK > 0.9 && rd[q[0]] != null ? (+rd[q[0]]).toFixed(q[3]) : "—", q[2]]); r.push(["Тогтворжилт", stage === 2 ? `${(stab * 100).toFixed(0)}` : "—", "%"]); return r; }
      if (M === "urine") return [["Хугацаа", stripT >= 0 ? stripT.toFixed(0) : "—", "с"], ["Глюкоз (одоо)", stripT >= 0 ? PADS[0][3][readG(0, stripT, false)] : "—"], ["Лейкоцит (одоо)", stripT >= 0 ? PADS[9][3][readG(9, stripT, false)] : "—"], ["Дараагийн унших", stripT < 0 ? "—" : (PADS.find((p) => p[2] > stripT)?.[1] || "бүгд бэлэн")]];
      if (M === "blood") return [["Хэмжсэн", `${Object.keys(measured).length}/${BQ.length}`], ["Глюкоз", measured.glu != null ? measured.glu.toFixed(1) : "—", "ммоль/л"], ["Креатинин", measured.cr != null ? measured.cr.toFixed(0) : "—", "мкмоль/л"], ["Ротор", "37.0", "°C"]];
      if (M === "air") { const a = aqi(rd); return [["PM2.5", rd.pm25 != null ? rd.pm25.toFixed(0) : "—", "мкг/м³"], ["PM10", rd.pm10 != null ? rd.pm10.toFixed(0) : "—", "мкг/м³"], ["AQI", a ? `${a[0]} · ${a[1]}` : "—"], ["Цаг", `${pv("hr")}:00`]]; }
      if (M === "food") return [["Лактометр", measured.lr != null ? measured.lr.toFixed(1) : "—", "°L"], ["Нягт (20 °C)", measured.rho != null ? measured.rho.toFixed(4) : "—", "г/см³"], ["Өөх", measured.fat != null ? measured.fat.toFixed(2) : "—", "%"], ["SNF", measured.snf != null ? measured.snf.toFixed(2) : "—", "%"]];
      return [["Анти-A", agg ? aggG(0).toFixed(1) : "—", "+"], ["Анти-B", agg ? aggG(1).toFixed(1) : "—", "+"], ["Анти-D", agg ? aggG(2).toFixed(1) : "—", "+"], ["Бүлэг", agg > 0.9 ? typeOf() : "—"]];
    },
    busy: () => !!cmover?.busy || busyA || mixing || (M === "urine" && stripT >= 0 && stripT < 130) || (CFG[M] && stage === 2 && stab < 1),
    snap: () => ({ seed, st: stage, s: +stab.toFixed(2), d: dipT, ms: measured, t: +stripT.toFixed(1), a: +agg.toFixed(3), mx: mixing, tm: +tmix.toFixed(1) }),
    load(s) {
      if (!s) return; seed = s.seed ?? seed; truth(); stage = s.st || 0; stab = s.s || 0; dipT = s.d || 0; measured = s.ms || {}; stripT = s.t ?? -1; agg = s.a || 0; mixing = !!s.mx; tmix = s.tm || 0;
      if (CFG[M] && stage === 2) { car.position.set(BX[smp()], 3.42, BZ); cmover.stop(); for (const q of CFG[M].Q) rd[q[0]] = tru[q[0]]; if (M === "sea") rd.sal = tru.sal; }
      if (M === "urine") { drawPads(stripT); if (stripT >= 0) { extra.st.position.set(1.2, 0.05, 1.25); extra.st.rotation.x = 0; } }
      if (M === "abo") drawTile(); if (M === "blood") drawRotor(); drawScreen();
    },
  };
});

})();
