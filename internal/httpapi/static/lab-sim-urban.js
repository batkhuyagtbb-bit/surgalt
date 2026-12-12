/* surgalt.mn — лабораторийн хөдөлгүүр «urban»: хот ба бүс нутгийн төлөвлөлт (их сургуулийн түвшин, 5 горим).
   plan   — Хотын бүсчлэл: 10×10 блокийн төлөвлөлтийн макет, бүсчлэлийн сойз/бэлэн хувилбар → хүн ам, ажлын байр, FAR, ногоон м²/хүн,
            сургууль (500 м) ба эмнэлгийн (1000 м) хамрагдалт, суудлын хангамж, газар ашиглалтын энтропи, JHR, онооны систем
   region — Бүс нутгийн хувилбар: Монголын 5 эдийн засгийн бүс (3D өргөгдсөн), салбарын хөрөнгө оруулалт, авто замын холболт,
            үйлдвэрлэлээр хязгаарласан таталцлын шилжилтийн загвар (нум), хүн ам/БНБ 10–20 жилийн таамаг, Тейл ба Жини
   pop    — Хүн амын таамаг: Улаанбаатарын когорт-бүрэлдэхүүний загвар (5 насны бүлэг × хүйс, Гомпертц–Мейкхамын амьдралын хүснэгт),
            3D насны пирамид 2025→2050, ачааллын харьцаа, сургуулийн хэрэгцээ, Кларкийн нягтралын гадаргуу ρ(r) = ρ0·e^(−b·r)
   access — 15 минутын хот: гудамжны сүлжээний граф (төмөр зам, гол — саад), Дейкстрагийн алхах хугацаа, 5/10/15 мин изохрон,
            үйлчилгээ тус бүрийн хамрагдалт, хүртээмжийн Лоренцийн муруй ба Жини, байгууламж нэмэх/зөөх
   twin   — Дижитал ихэр: 3D хотын хэсэг (LOD1/LOD2), хөдөлгөөн тоологч, PM2.5 станц, барилгын эрчим хүчний тоолуурын шууд урсгал,
            ухаалаг хотын хувилбарууд (дасан зохицох гэрлэн дохио, гэрэлтүүлгийн бүдгэрүүлэлт, цахилгаан автобус, дээврийн нарны цахилгаан), KPI
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрт геометр/материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const every = (hz) => { let a = 1e9; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const sp = (v, d = 0) => { if (!Number.isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d), [i, f] = s.split("."); return (v < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+$)/g, " ") + (f ? "." + f : ""); };
const fx = (v, d = 1) => (Number.isFinite(v) ? (+v).toFixed(d) : "—");
const sgn = (v, d = 1) => (Number.isFinite(v) ? (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d) : "—");
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const rgba = (h, a) => { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; };
// Өнгөний шатлал (0..1): ногоон → шар → улбар шар → улаан
const ramp = (t, stops = ["#16a34a", "#84cc16", "#facc15", "#f97316", "#dc2626"]) => { t = clamp(t, 0, 1) * (stops.length - 1); const i = Math.min(stops.length - 2, Math.floor(t)); return mix(stops[i], stops[i + 1], t - i); };

/* ---------- 2D канвас ---------- */
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, w, col, dash) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
// Жижиг график (дэлгэцийн самбарт): pts [[x,y]…], муж [x0,x1,y0,y1]
function spark(c, pts, x, y, w, h, rg, col, lw = 2) {
  if (!pts || pts.length < 2) return; const [x0, x1, y0, y1] = rg, X = (v) => x + (v - x0) / (x1 - x0 || 1) * w, Y = (v) => y + h - (clamp(v, y0, y1) - y0) / (y1 - y0 || 1) * h;
  c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(X(a), Y(b)) : c.moveTo(X(a), Y(b)))); c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = "round"; c.stroke();
}

/* ---------- 3D туслах ---------- */
const ctex = (X, cv, rep) => { const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = X.T.RepeatWrapping; return t; };
// own — энэ туршилтын өөрийн (хуваалцаагүй) материал: өнгө, гэрэлтэлтийг кодоор өөрчилж болно
const own = (X, hex, o = {}) => {
  const m = new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = X.T.DoubleSide;
  if (o.map) m.map = o.map; if (o.emap) m.emissiveMap = o.emap; if (o.vc) m.vertexColors = true;
  return m;
};
const basic = (X, o = {}) => { const tr = o.op != null; return new X.T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? X.T.DoubleSide : X.T.FrontSide, depthWrite: !tr, toneMapped: false, vertexColors: !!o.vc }); };
// Бүлгийн хүүхдүүдийг устгах (геометрийг чөлөөлнө; материал дахин ашиглагдана)
function clearGroup(grp) {
  for (let i = grp.children.length - 1; i >= 0; i--) { const o = grp.children[i]; grp.remove(o); o.traverse((m) => m.geometry?.dispose?.()); }
}
// Олон геометрийг нэг болгох (индексгүй, position/normal/uv)
function mergeGeos(T, geos) {
  let n = 0; const parts = geos.map((g) => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return ng; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of parts) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; }
  for (const g of geos) g.dispose(); for (const g of parts) if (!geos.includes(g)) g.dispose();
  const out = new T.BufferGeometry(); out.setAttribute("position", new T.BufferAttribute(pos, 3)); out.setAttribute("normal", new T.BufferAttribute(nor, 3)); out.setAttribute("uv", new T.BufferAttribute(uv, 2));
  out.computeBoundingSphere(); return out;
}
// Фасадын UV-тэй хайрцаг: хажуу талд u = өргөн/алхам, v = давхрын тоо (текстур давхар бүрт давтагдана), дээд/доод тал — хананы өнгө
function fbox(T, w, h, d, x, y, z, fl = 1, bay = 0.03) {
  const g = new T.BoxGeometry(Math.max(1e-3, w), Math.max(1e-3, h), Math.max(1e-3, d)), uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k;
    if (f === 2 || f === 3) uv.setXY(i, 0.04, 0.04); else uv.setXY(i, uv.getX(i) * Math.max(1, Math.round((f < 2 ? d : w) / bay)), uv.getY(i) * Math.max(1, fl)); }
  g.translate(x, y + h / 2, z); return g;
}
// Гурвалжин призм (хоёр налуу дээвэр): өргөн w (x), өндөр h, урт d (z); суурь y
function prism(T, w, h, d, x, y, z, ry = 0) {
  const a = w / 2, b = d / 2, P = [[-a, 0, -b], [a, 0, -b], [0, h, -b], [-a, 0, b], [a, 0, b], [0, h, b]];
  const tri = [[0, 2, 1], [3, 4, 5], [0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 4], [0, 1, 4], [0, 4, 3]];
  const pos = new Float32Array(tri.length * 9); let o = 0;
  for (const t of tri) for (const i of t) { pos[o++] = P[i][0]; pos[o++] = P[i][1]; pos[o++] = P[i][2]; }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("uv", new T.BufferAttribute(new Float32Array(tri.length * 6).fill(0.04), 2));
  g.computeVertexNormals(); if (ry) g.rotateY(ry); g.translate(x, y, z); return g;
}
const put = (g, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
const cylGeo = (T, rt, rb, h, x, y, z, seg = 10) => { const g = new T.CylinderGeometry(rt, rb, h, seg); g.translate(x, y + h / 2, z); return g; };
const coneGeo = (T, r, h, x, y, z, seg = 8) => { const g = new T.ConeGeometry(r, h, seg); g.translate(x, y + h / 2, z); return g; };
const sphGeo = (T, r, x, y, z, seg = 8) => { const g = new T.SphereGeometry(r, seg, Math.max(4, seg * 0.66 | 0)); g.translate(x, y, z); return g; };
// Хувин (материал → геометрүүд) → нэгтгэсэн mesh-үүд
function bucketMeshes(X, parent, buckets, mats) {
  for (const k of Object.keys(buckets)) { const list = buckets[k]; if (!list.length) continue;
    const m = new X.T.Mesh(mergeGeos(X.T, list), mats[k]); m.castShadow = !mats[k].transparent; m.receiveShadow = true; parent.add(m); }
}
// Фасадын текстур (64×64): хана, цонх; glass — шилэн фасад
function facadeCanvas(kind) {
  const [cv, c] = canvas(64, 64);
  if (kind === "glass") { c.fillStyle = "#dbe7f3"; c.fillRect(0, 0, 64, 64); const g = c.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, "#9ec5e8"); g.addColorStop(1, "#4f7fae"); c.fillStyle = g; c.fillRect(6, 8, 52, 50); c.fillStyle = "#dbe7f3"; c.fillRect(30, 8, 3, 50); }
  else { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#5b6b7e"; c.fillRect(16, 14, 32, 30); c.fillStyle = "#8fa6bd"; c.fillRect(18, 16, 13, 26); c.fillRect(33, 16, 13, 26); c.fillStyle = "#d9d9d9"; c.fillRect(13, 44, 38, 4); }
  return cv;
}
// Ногоон мод (бүдүүвч): титэм + их бие хувинд нэмнэ
function treeInto(T, B, x, y, z, s, kind = 0) {
  B.trunk.push(cylGeo(T, 0.012 * s, 0.016 * s, 0.07 * s, x, y, z, 5));
  if (kind === 1) B.tree2.push(coneGeo(T, 0.06 * s, 0.17 * s, x, y + 0.05 * s, z, 7));
  else B.tree.push(sphGeo(T, 0.065 * s, x, y + 0.11 * s, z, 7));
}

const MODES = {};

/* ======================= plan — хотын бүсчлэлийн макет (10×10 блок) ======================= */
MODES.plan = (X) => {
  const T = X.T, N = 10, PX = 0.9, PZ = 0.68, ST = 0.14, MPD = 200, VZ = 3, FLH = 3.0 / MPD * VZ;
  const BX = PX - ST, BZ = PZ - ST, NET = BX * MPD * BZ * MPD, MXm = PX * MPD, MZm = PZ * MPD, AREA = N * MXm * N * MZm;
  const OX = -1.95, OZ = 0, MG = 0.22, BW = N * PX - ST + 2 * MG, BD = N * PZ - ST + 2 * MG, BH = 0.14, Y0 = BH;
  const cx = (c) => OX - (N - 1) * PX / 2 + c * PX, cz = (r) => OZ - (N - 1) * PZ / 2 + r * PZ;
  // Бүсүүд: cov — барилгажилтын нягт (ул мөр/блок), fl — давхар, land — блок доторх ногоон талбайн хувь, cat — энтропийн ангилал
  const ZN = [
    { k: "park", c: "#4ade80", n: "Цэцэрлэгт хүрээлэн, ногоон байгууламж", s: "Ногоон", cov: 0, fl: 0, land: 0.85, cat: 4 },
    { k: "rl", c: "#fde68a", n: "Орон сууц — нам (1–3 давхар, гэр хороолол)", s: "Нам ОС", cov: 0.2, fl: 2, land: 0.45, cat: 0, res: 1 },
    { k: "rm", c: "#fbbf24", n: "Орон сууц — дунд (5–9 давхар)", s: "Дунд ОС", cov: 0.24, fl: 6, land: 0.35, cat: 0, res: 1, dk: 1 },
    { k: "rh", c: "#d97706", n: "Орон сууц — өндөр (12–20 давхар)", s: "Өндөр ОС", cov: 0.2, fl: 16, land: 0.4, cat: 0, res: 1, dk: 1 },
    { k: "com", c: "#ef4444", n: "Худалдаа, үйлчилгээ, оффис", s: "Худалдаа", cov: 0.45, fl: 5, land: 0.1, cat: 1, dk: 1 },
    { k: "ind", c: "#a78bfa", n: "Үйлдвэр, агуулах", s: "Үйлдвэр", cov: 0.5, fl: 1.2, land: 0.1, cat: 2 },
    { k: "sch", c: "#3b82f6", n: "Ерөнхий боловсролын сургууль", s: "Сургууль", cov: 0.18, fl: 3, land: 0.35, cat: 3 },
    { k: "cli", c: "#06b6d4", n: "Эрүүл мэндийн төв (эмнэлэг)", s: "Эмнэлэг", cov: 0.25, fl: 4, land: 0.3, cat: 3 },
  ];
  const CODE = "plmhCISH";
  // Бэлэн хувилбарууд (эгнээ 1 = хойд тал): p ногоон, l нам, m дунд, h өндөр ОС, C худалдаа, I үйлдвэр, S сургууль, H эмнэлэг
  const PRE = {
    base: ["llllllllll", "llllmlllll", "mmmSmmmmll", "mmCmmmmmmm", "mCCCCCCCCm", "mmhmpmhmmm", "mhmmmHmmhm", "mmmmmmmmmm", "IIImmmIIII", "IIIIIIIIII"],
    sleep: ["mmmmmmmmmm", "mhmmhmmhmm", "mmmmmmmmmm", "hmmSmmhmmh", "mmmmmmmmmm", "mhmmmmmhmm", "mmmhmmmmmm", "mmmmmhmmSm", "mhmmmmmmmm", "mmmmhmmmmm"],
    tod: ["llllllllll", "lmmpmmSmml", "mmhmmhmmhm", "mShChChCmm", "CChCCHChCC", "mhChhChhCm", "mmhCShChmm", "mpSmhmmpHm", "CCpCCpCCCC", "IIIpIIIIII"],
    q15: ["lpllSlllpl", "mmCmmmhCmm", "mSmpmhmmSm", "CmhmHmpmhC", "mpmCmCmCmm", "mhmmSmmhpm", "mCmpmCmmCm", "mShmmhHmSm", "mpmCCpmmCC", "mmpIIIpCII"],
    blank: ["pppppppppp", "pppppppppp", "pppppppppp", "pppppppppp", "pppppppppp", "pppppppppp", "pppppppppp", "pppppppppp", "pppppppppp", "pppppppppp"],
  };
  const grid = new Uint8Array(N * N), undo = [];
  const setFrom = (rows) => rows.forEach((s, r) => { for (let c = 0; c < N; c++) grid[r * N + c] = Math.max(0, CODE.indexOf(s[c])); });

  /* ---- тооцоо ---- */
  const floorsOf = (z) => z.dk ? clamp(Math.round(z.fl * +X.p.dens), 1, 30) : z.fl;
  function jobsOf(z, g, seats) {
    switch (z.k) { case "rm": return g * 0.04 / 30; case "rh": return g * 0.06 / 30; case "com": return g * 0.9 / 25; case "ind": return g / 90;
      case "sch": return seats * 2 / 16; case "cli": return g / 45; case "park": return 8; default: return 0; }
  }
  function evalGrid(G) {
    const a = +X.p.m2, seats = +X.p.seats, bp = new Float64Array(N * N), cat = [0, 0, 0, 0, 0], S = [], C = [];
    let P = 0, J = 0, gfa = 0, greenA = 0, resA = 0;
    for (let i = 0; i < N * N; i++) {
      const z = ZN[G[i]], g = NET * z.cov * floorsOf(z); gfa += g; cat[z.cat]++;
      if (z.res) { bp[i] = g * 0.75 / a; P += bp[i]; resA += NET; }
      J += jobsOf(z, g, seats);
      greenA += z.k === "park" ? NET * z.land : NET * z.land * 0.5;
      if (z.k === "sch") S.push(i); else if (z.k === "cli") C.push(i);
    }
    const dS = new Float64Array(N * N), dC = new Float64Array(N * N); let inS = 0, inC = 0;
    for (let i = 0; i < N * N; i++) {
      const r = i / N | 0, c = i % N; let a1 = Infinity, a2 = Infinity;
      for (const s of S) a1 = Math.min(a1, Math.abs(c - s % N) * MXm + Math.abs(r - (s / N | 0)) * MZm);
      for (const s of C) a2 = Math.min(a2, Math.abs(c - s % N) * MXm + Math.abs(r - (s / N | 0)) * MZm);
      dS[i] = a1; dC[i] = a2; if (a1 <= 500) inS += bp[i]; if (a2 <= 1000) inC += bp[i];
    }
    let conf = 0;
    const sens = (k) => ZN[k].res || ZN[k].k === "sch" || ZN[k].k === "cli";
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const i = r * N + c; if (ZN[G[i]].k !== "ind") continue;
      if (c + 1 < N && sens(G[i + 1])) conf++; if (c > 0 && sens(G[i - 1])) conf++; if (r + 1 < N && sens(G[i + N])) conf++; if (r > 0 && sens(G[i - N])) conf++; }
    let ent = 0; for (const n of cat) if (n) { const p = n / (N * N); ent -= p * Math.log(p); } ent /= Math.log(5);
    const need = 0.19 * P, cap = S.length * seats * 2, workers = 0.42 * P, jhr = workers > 0 ? J / workers : 0;
    const covS = P > 0 ? inS / P * 100 : 0, covC = P > 0 ? inC / P * 100 : 0, gpp = P > 0 ? greenA / P : 0, seatR = need > 0 ? cap / need : 0;
    const sc = [P > 0 ? Math.min(100, gpp / 9 * 100) : 0, covS, Math.min(100, seatR * 100), covC, ent * 100, jhr > 0 ? Math.max(0, 100 - Math.abs(Math.log(jhr)) / Math.log(2) * 100) : 0];
    const total = clamp(sc.reduce((s, v) => s + v, 0) / sc.length - Math.min(15, conf), 0, 100);
    return { P, J, gfa, farG: gfa / AREA, farN: gfa / (N * N * NET), dens: resA > 0 ? P / (resA / 1e4) : 0, gross: P / (AREA / 1e4), greenA, gpp, covS, covC, need, cap, seatR, nS: S.length, nC: C.length, ent, jhr, conf, sc, total, bp, dS, dC, cat };
  }

  /* ---- 3D: макетын суурь, канвас ---- */
  const PXD = 110, [bcv, bc] = canvas(Math.round(BW * PXD), Math.round(BD * PXD)), btex = ctex(X, bcv);
  const sideM = own(X, "#5b4636", { r: 0.7 }), topM = new T.MeshStandardMaterial({ map: btex, roughness: 0.85 });
  const bgeo = new T.BoxGeometry(BW, BH, BD); bgeo.translate(0, BH / 2, 0);
  const board = new T.Mesh(bgeo, [sideM, sideM, topM, sideM, sideM, sideM]); X.add(board, OX, 0, OZ);
  const legs = X.rbox(BW - 0.4, 0.04, BD - 0.4, 0.02, "#2b2b2b"); X.add(legs, OX, -0.02, OZ);
  const cityG = new T.Group(); X.g.add(cityG);
  const facTex = ctex(X, facadeCanvas("wall"), true), glassTex = ctex(X, facadeCanvas("glass"), true);
  const M = {
    wall: own(X, "#efe7da", { map: facTex, r: 0.8 }), wall2: own(X, "#e2e8f0", { map: facTex, r: 0.7 }), towr: own(X, "#f4f1ec", { map: facTex, r: 0.7 }),
    glass: own(X, "#ffffff", { map: glassTex, r: 0.25, m: 0.35 }), roof: own(X, "#8b95a3", { r: 0.85 }),
    ind: own(X, "#cbd5e1", { r: 0.6, m: 0.3 }), indR: own(X, "#94a3b8", { r: 0.5, m: 0.4, flat: true }), chim: own(X, "#9f4a3a", { r: 0.8 }),
    house: own(X, "#f5efe3", { map: facTex, r: 0.8 }), hroof: own(X, "#9a3412", { r: 0.7, flat: true }), ger: own(X, "#fafaf9", { r: 0.9 }), gerR: own(X, "#d6d3d1", { r: 0.9, flat: true }),
    sch: own(X, "#fde68a", { map: facTex, r: 0.7 }), cli: own(X, "#ffffff", { map: facTex, r: 0.6 }), red: own(X, "#dc2626", { r: 0.5 }), pole: own(X, "#9ca3af", { m: 0.6, r: 0.3 }),
    tree: own(X, "#22a447", { flat: true, r: 0.9 }), tree2: own(X, "#166534", { flat: true, r: 0.9 }), trunk: own(X, "#7c4a1e", { r: 0.9 }),
  };
  // Блок бүрийн сонгох талбай (харагдахгүй, зөвхөн товшилтод)
  const pickM = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 }), padGeo = new T.PlaneGeometry(BX, BZ);
  const pads = [];
  for (let i = 0; i < N * N; i++) {
    const r = i / N | 0, c = i % N, m = new T.Mesh(padGeo, pickM); m.rotation.x = -Math.PI / 2; m.position.set(cx(c), Y0 + 0.004, cz(r)); X.g.add(m);
    X.tag(m, "", () => { X.setParam("r", r + 1); X.setParam("c", c + 1); paint(); }); pads.push(m);
  }
  // Сойзны хүрээ
  const curM = own(X, "#fde047", { e: "#facc15", ei: 0.9, r: 0.4 }), cur = new T.Group(); X.g.add(cur);
  const bx1 = new T.BoxGeometry(1, 0.03, 0.035), bz1 = new T.BoxGeometry(0.035, 0.03, 1);
  const bars4 = [new T.Mesh(bx1, curM), new T.Mesh(bx1, curM), new T.Mesh(bz1, curM), new T.Mesh(bz1, curM)]; bars4.forEach((b) => cur.add(b));
  const curA = new T.Object3D(); X.g.add(curA); const curL = X.label("", curA);
  // Самбар: үнэлгээний дэлгэц
  const SX = 5.6, SZ = -1.9;
  X.add(X.rbox(1.6, 0.06, 0.7, 0.03, "#334155"), SX, 0, SZ);
  [-1.9, 1.9].forEach((dx) => X.add(X.cyl(0.05, 0.05, 0.62, "#475569", { m: 0.5 }), SX + dx * 0.55, 0, SZ));
  const scrG = new T.Group(); scrG.position.set(SX, 0.55, SZ); scrG.rotation.x = -0.3; X.g.add(scrG);
  const scrBack = put(scrG, X.rbox(4.5, 2.85, 0.1, 0.05, "#111827"), 0, 0, -0.07);
  const scr = X.screen(4.32, 2.7, { px: 720, bg: "#0b1220" }); put(scrG, scr.mesh, 0, 1.425, -0.012);
  X.tag(scrBack, "Төлөвлөлтийн үнэлгээний самбар");
  // Бүсчлэлийн «палитр»: товшиж сойзны бүсийг сонгоно
  const TX0 = 3.55, TZ0 = 0.45;
  X.add(X.rbox(4.5, 0.06, 2.95, 0.04, "#d6d3d1"), 5.6, 0, 1.72);
  const tokens = ZN.map((z, k) => {
    const g = new T.Group(), col = k % 4, row = k / 4 | 0; g.position.set(TX0 + 0.5 + col * 1.06, 0.06, TZ0 + 0.4 + row * 1.42); X.g.add(g);
    g.add(X.rbox(0.92, 0.07, 0.62, 0.03, z.c, { r: 0.6 }));
    const w = "#f8fafc";
    if (z.k === "park") { put(g, X.cyl(0.02, 0.03, 0.12, "#7c4a1e"), -0.15, 0.07, 0); const s = X.sphere(0.13, "#15803d", { seg: 10 }); s.position.set(-0.15, 0.27, 0); g.add(s); const s2 = X.sphere(0.1, "#22a447", { seg: 10 }); s2.position.set(0.17, 0.17, 0.05); g.add(s2); }
    else if (z.k === "rl") { put(g, X.cyl(0.11, 0.11, 0.09, w), -0.18, 0.07, 0); const cn = new T.Mesh(new T.ConeGeometry(0.12, 0.07, 14), X.mat("#d6d3d1")); cn.position.set(-0.18, 0.195, 0); g.add(cn); put(g, X.box(0.22, 0.12, 0.18, w), 0.17, 0.07, 0); }
    else if (z.k === "rm") { put(g, X.box(0.7, 0.28, 0.14, w), 0, 0.07, -0.1); put(g, X.box(0.7, 0.28, 0.14, w), 0, 0.07, 0.14); }
    else if (z.k === "rh") { [-0.22, 0.02, 0.24].forEach((x, i) => put(g, X.box(0.15, 0.5 + i * 0.08, 0.15, w), x, 0.07, i % 2 ? 0.08 : -0.08)); }
    else if (z.k === "com") { put(g, X.box(0.7, 0.1, 0.42, "#e2e8f0"), 0, 0.07, 0); put(g, X.box(0.24, 0.42, 0.22, "#93c5fd", { r: 0.25, m: 0.3 }), 0.1, 0.17, 0); }
    else if (z.k === "ind") { put(g, X.box(0.7, 0.12, 0.4, "#cbd5e1"), 0, 0.07, 0); put(g, X.cyl(0.035, 0.04, 0.42, "#9f4a3a"), 0.27, 0.07, 0.13); }
    else if (z.k === "sch") { put(g, X.box(0.5, 0.15, 0.14, "#fde68a"), -0.08, 0.07, -0.14); put(g, X.box(0.14, 0.15, 0.36, "#fde68a"), -0.26, 0.07, 0.04); put(g, X.box(0.3, 0.005, 0.22, "#16a34a"), 0.2, 0.07, 0.1); }
    else { put(g, X.box(0.52, 0.2, 0.22, w), 0, 0.07, -0.04); put(g, X.box(0.15, 0.012, 0.045, "#dc2626"), 0, 0.27, -0.04); put(g, X.box(0.045, 0.012, 0.15, "#dc2626"), 0, 0.27, -0.04); }
    const t = X.text(z.s, { w: 0.92, size: 46, color: "#0f172a", bg: "#ffffffee" }); t.rotation.x = -Math.PI / 2 + 0.35; t.position.set(0, 0.1, 0.5); g.add(t);
    X.tag(g, `Сойз: ${z.n}`, () => { X.setParam("zone", z.k); st.dirtyCur = true; X.step(1); });
    return g;
  });
  const selRing = X.rbox(1.02, 0.02, 0.72, 0.04, own(X, "#fde047", { e: "#facc15", ei: 0.8 })); X.g.add(selRing);
  X.label("Хойд ↑", [OX - BW / 2 + 0.5, BH + 0.05, OZ - BD / 2 + 0.12]);

  const st = { m: null, dirty: true, dirtyCity: true, dirtyCur: true, t: 0 };

  /* ---- канвас: бүсчлэлийн суурь зураг ---- */
  const toPx = (x, z) => [(x - (OX - BW / 2)) * PXD, (z - (OZ - BD / 2)) * PXD];
  function drawBoard() {
    const c = bc, W = bcv.width, H = bcv.height, m = st.m, lay = X.p.lay;
    c.fillStyle = "#ebe5d6"; c.fillRect(0, 0, W, H);
    const [sx0, sz0] = toPx(cx(0) - PX / 2, cz(0) - PZ / 2), [sx1, sz1] = toPx(cx(N - 1) + PX / 2, cz(N - 1) + PZ / 2);
    c.fillStyle = "#5b6270"; c.fillRect(sx0, sz0, sx1 - sx0, sz1 - sz0);
    for (let i = 0; i <= N; i++) { const [x] = toPx(cx(0) - PX / 2 + i * PX, 0), [, z] = toPx(0, cz(0) - PZ / 2 + i * PZ); line(c, x, sz0, x, sz1, 1.2, "#e5e7eb", [6, 7]); line(c, sx0, z, sx1, z, 1.2, "#e5e7eb", [6, 7]); }
    const bw = BX * PXD, bh = BZ * PXD;
    for (let i = 0; i < N * N; i++) {
      const r = i / N | 0, cc = i % N, z = ZN[grid[i]], [x, y] = toPx(cx(cc) - BX / 2, cz(r) - BZ / 2);
      c.fillStyle = "#d4d4d8"; rr(c, x - 2, y - 2, bw + 4, bh + 4, 6); c.fill();
      c.fillStyle = mix(z.c, "#ffffff", z.k === "park" ? 0.15 : 0.22); rr(c, x, y, bw, bh, 4); c.fill();
      if (z.k === "park") { c.fillStyle = "#7cc6f2"; c.beginPath(); c.ellipse(x + bw * 0.68, y + bh * 0.62, bw * 0.16, bh * 0.2, 0.3, 0, TAU); c.fill();
        c.strokeStyle = "#f5efe0"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + bh * 0.3); c.bezierCurveTo(x + bw * 0.4, y + bh * 0.1, x + bw * 0.35, y + bh * 0.9, x + bw, y + bh * 0.75); c.stroke(); }
      else if (z.k === "rl") { c.strokeStyle = "rgba(120,72,30,.55)"; c.lineWidth = 1; for (let k = 1; k < 4; k++) line(c, x + bw * k / 4, y + 3, x + bw * k / 4, y + bh - 3, 1, "rgba(120,72,30,.5)"); line(c, x + 3, y + bh / 2, x + bw - 3, y + bh / 2, 1, "rgba(120,72,30,.5)"); }
      else if (z.k === "rm" || z.k === "rh") { c.fillStyle = "#a7d99b"; rr(c, x + bw * 0.12, y + bh * 0.36, bw * 0.5, bh * 0.28, 4); c.fill(); c.fillStyle = "#b8bcc4"; c.fillRect(x + bw * 0.68, y + bh * 0.38, bw * 0.26, bh * 0.24); }
      else if (z.k === "sch") { const fx0 = x + bw * 0.56, fy0 = y + bh * 0.48, fw = bw * 0.4, fh = bh * 0.44; c.fillStyle = "#c2410c"; rr(c, fx0, fy0, fw, fh, fh / 2); c.fill(); c.fillStyle = "#4ade80"; rr(c, fx0 + 5, fy0 + 5, fw - 10, fh - 10, (fh - 10) / 2); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 1; c.strokeRect(fx0 + 12, fy0 + 8, fw - 24, fh - 16); }
      else if (z.k === "com") { c.fillStyle = "#e9e4dc"; c.fillRect(x + 4, y + bh * 0.72, bw - 8, bh * 0.22); }
      else if (z.k === "ind") { c.fillStyle = "#bdb6aa"; c.fillRect(x + 4, y + 4, bw - 8, bh - 8); }
      else if (z.k === "cli") { c.fillStyle = "#b8bcc4"; c.fillRect(x + 6, y + bh * 0.7, bw * 0.5, bh * 0.24); }
      if (m && (lay === "sch" || lay === "cli")) { const d = lay === "sch" ? m.dS[i] : m.dC[i], R = lay === "sch" ? 500 : 1000;
        if (z.res) { c.fillStyle = d <= R ? "rgba(22,163,74,.42)" : "rgba(220,38,38,.45)"; rr(c, x, y, bw, bh, 4); c.fill(); }
        txt(c, Number.isFinite(d) ? sp(d) + " м" : "∞", x + bw / 2, y + bh / 2, { f: F(15, 800), a: "center", c: "#0f172a", halo: "#ffffffcc", hw: 4 }); }
      else if (m && lay === "dens") { const dn = m.bp[i] / (NET / 1e4); if (dn > 0) { c.fillStyle = rgba(ramp(dn / 900, ["#fef9c3", "#fdba74", "#ef4444", "#7f1d1d"]), 0.8); rr(c, x, y, bw, bh, 4); c.fill(); }
        txt(c, dn > 0 ? sp(dn) : "—", x + bw / 2, y + bh / 2, { f: F(15, 800), a: "center", c: "#0f172a", halo: "#ffffffcc", hw: 4 }); }
    }
    if (m && (lay === "sch" || lay === "cli")) { const R = lay === "sch" ? 500 : 1000, kk = lay === "sch" ? "sch" : "cli", colr = lay === "sch" ? "#1d4ed8" : "#0e7490";
      for (let i = 0; i < N * N; i++) { if (ZN[grid[i]].k !== kk) continue; const [x, y] = toPx(cx(i % N), cz(i / N | 0)), rx = R / MPD * PXD, rz = R / MPD * PXD;
        c.beginPath(); c.moveTo(x - rx, y); c.lineTo(x, y - rz); c.lineTo(x + rx, y); c.lineTo(x, y + rz); c.closePath(); c.strokeStyle = colr; c.lineWidth = 3; c.setLineDash([10, 6]); c.stroke(); c.setLineDash([]);
        c.fillStyle = colr; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); } }
    // торын дугаар, хойд зүг, масштаб
    for (let i = 0; i < N; i++) { const [x] = toPx(cx(i), 0), [, z] = toPx(0, cz(i)); txt(c, String(i + 1), x, sz0 / 2, { f: F(15, 800), a: "center", c: "#334155" }); txt(c, String(i + 1), sx0 / 2, z, { f: F(15, 800), a: "center", c: "#334155" }); }
    const L5 = 500 / MPD * PXD, yb = H - (H - sz1) / 2; line(c, W - 24 - L5, yb, W - 24, yb, 4, "#0f172a"); line(c, W - 24 - L5, yb - 5, W - 24 - L5, yb + 5, 2, "#0f172a"); line(c, W - 24, yb - 5, W - 24, yb + 5, 2, "#0f172a");
    txt(c, "0", W - 24 - L5 - 10, yb, { f: F(13, 800), a: "right", c: "#0f172a" }); txt(c, "500 м", W - 18, yb, { f: F(13, 800), a: "left", c: "#0f172a" });
    btex.needsUpdate = true;
  }

  /* ---- 3D: барилгууд ---- */
  function buildCity() {
    clearGroup(cityG);
    const B = {}; for (const k of Object.keys(M)) B[k] = [];
    for (let i = 0; i < N * N; i++) {
      const r = i / N | 0, cc = i % N, x = cx(cc), z = cz(r), Z = ZN[grid[i]], fl = floorsOf(Z), R = rng(i * 7919 + grid[i] * 131 + 7), y = Y0;
      if (Z.k === "park") { for (let t = 0; t < 7; t++) { const tx = x + (-0.32 + (t % 4) * 0.2 + (R() - 0.5) * 0.06), tz = z + ((t < 4 ? -0.13 : 0.1) + (R() - 0.5) * 0.06); if (Math.abs(tx - (x + 0.14)) < 0.12 && tz > z + 0.02) continue; treeInto(T, B, tx, y, tz, 0.9 + R() * 0.5, t % 2); } }
      else if (Z.k === "rl") { for (let p = 0; p < 8; p++) { const px = x - 0.285 + (p % 4) * 0.19, pz = z + (p < 4 ? -0.12 : 0.12);
          if (R() < 0.45) { B.ger.push(cylGeo(T, 0.034, 0.034, 0.03, px, y, pz, 12)); B.gerR.push(coneGeo(T, 0.038, 0.024, px, y + 0.03, pz, 12)); }
          else { B.house.push(fbox(T, 0.1, 2 * FLH * 0.6, 0.075, px, y, pz, 2)); B.hroof.push(prism(T, 0.11, 0.035, 0.085, px, y + 2 * FLH * 0.6, pz, Math.PI / 2)); }
          if (R() < 0.4) treeInto(T, B, px + 0.06, y, pz + 0.05, 0.6, 0); } }
      else if (Z.k === "rm") { [-0.13, 0.13].forEach((dz) => { B.wall.push(fbox(T, 0.56, fl * FLH, 0.1, x, y, z + dz, fl)); B.roof.push(fbox(T, 0.57, 0.012, 0.11, x, y + fl * FLH, z + dz)); }); treeInto(T, B, x - 0.2, y, z, 0.75, 0); treeInto(T, B, x + 0.05, y, z, 0.75, 1); }
      else if (Z.k === "rh") { [[-0.22, -0.1, 0], [0.02, 0.1, -2], [0.25, -0.08, 2]].forEach(([dx, dz, df]) => { const f = Math.max(1, fl + df); B.towr.push(fbox(T, 0.15, f * FLH, 0.15, x + dx, y, z + dz, f)); B.roof.push(fbox(T, 0.155, 0.014, 0.155, x + dx, y + f * FLH, z + dz)); }); treeInto(T, B, x - 0.05, y, z - 0.12, 0.7, 0); }
      else if (Z.k === "com") { const pod = Math.min(2, fl); B.wall2.push(fbox(T, 0.62, pod * FLH, 0.36, x, y, z - 0.02, pod)); const tf = Math.max(1, Math.round(fl * 1.9) - pod);
        B.glass.push(fbox(T, 0.24, tf * FLH, 0.2, x + 0.1, y + pod * FLH, z - 0.04, tf, 0.04)); B.roof.push(fbox(T, 0.245, 0.012, 0.205, x + 0.1, y + (pod + tf) * FLH, z - 0.04)); }
      else if (Z.k === "ind") { B.ind.push(fbox(T, 0.6, 0.09, 0.34, x - 0.02, y, z)); [-0.22, -0.02, 0.18].forEach((dx) => B.indR.push(prism(T, 0.2, 0.05, 0.34, x + dx, y + 0.09, z)));
        B.chim.push(cylGeo(T, 0.02, 0.028, 0.42, x + 0.3, y, z + 0.15, 10)); B.ind.push(cylGeo(T, 0.06, 0.06, 0.12, x + 0.3, y, z - 0.14, 14)); }
      else if (Z.k === "sch") { B.sch.push(fbox(T, 0.44, 3 * FLH, 0.12, x - 0.08, y, z - 0.15, 3)); B.sch.push(fbox(T, 0.12, 3 * FLH, 0.3, x - 0.24, y, z + 0.04, 3)); B.roof.push(fbox(T, 0.45, 0.012, 0.13, x - 0.08, y + 3 * FLH, z - 0.15)); B.roof.push(fbox(T, 0.13, 0.012, 0.31, x - 0.24, y + 3 * FLH, z + 0.04));
        B.pole.push(cylGeo(T, 0.005, 0.005, 0.3, x + 0.08, y, z - 0.02, 6)); B.red.push(fbox(T, 0.07, 0.04, 0.006, x + 0.115, y + 0.25, z - 0.02)); }
      else { B.cli.push(fbox(T, 0.46, 4 * FLH, 0.16, x, y, z - 0.07, 4)); B.cli.push(fbox(T, 0.16, 2 * FLH, 0.14, x + 0.13, y, z + 0.11, 2)); B.roof.push(fbox(T, 0.465, 0.012, 0.165, x, y + 4 * FLH, z - 0.07));
        B.red.push(fbox(T, 0.12, 0.012, 0.035, x, y + 4 * FLH + 0.012, z - 0.07)); B.red.push(fbox(T, 0.035, 0.012, 0.12, x, y + 4 * FLH + 0.012, z - 0.07)); treeInto(T, B, x - 0.22, y, z + 0.13, 0.7, 0); }
    }
    bucketMeshes(X, cityG, B, M);
  }
  function placeCursor() {
    const s = +X.p.brush, r = clamp((+X.p.r | 0) - 1, 0, N - 1), c = clamp((+X.p.c | 0) - 1, 0, N - 1), r2 = Math.min(N - 1, r + s - 1), c2 = Math.min(N - 1, c + s - 1);
    const x0 = cx(c) - BX / 2 - 0.04, x1 = cx(c2) + BX / 2 + 0.04, z0 = cz(r) - BZ / 2 - 0.04, z1 = cz(r2) + BZ / 2 + 0.04, y = Y0 + 0.016;
    bars4[0].scale.x = bars4[1].scale.x = x1 - x0 + 0.035; bars4[0].position.set((x0 + x1) / 2, y, z0); bars4[1].position.set((x0 + x1) / 2, y, z1);
    bars4[2].scale.z = bars4[3].scale.z = z1 - z0; bars4[2].position.set(x0, y, (z0 + z1) / 2); bars4[3].position.set(x1, y, (z0 + z1) / 2);
    curA.position.set((x0 + x1) / 2, Y0 + 0.9, z0); const i = r * N + c, Z = ZN[grid[i]], m = st.m;
    curL.set(`Блок ${r + 1}-${c + 1}: ${Z.s}${m && m.bp[i] > 0 ? " · " + sp(m.bp[i]) + " хүн" : ""}${s > 1 ? ` · сойз ${s}×${s}` : ""}`);
    const k = Math.max(0, ZN.findIndex((z) => z.k === X.p.zone)); tokens.forEach((g, j) => (g.position.y = j === k ? 0.12 : 0.06));
    selRing.position.set(tokens[k].position.x, 0.05, tokens[k].position.z);
  }
  function drawScreen() {
    const m = st.m; if (!m) return;
    scr.set((c, W, H) => {
      txt(c, "ТӨЛӨВЛӨЛТИЙН ҮНЭЛГЭЭ", 24, 28, { f: F(25, 800), c: "#7dd3fc" });
      txt(c, `${sp(m.P)} хүн · ${sp(m.J)} ажлын байр · FAR ${fx(m.farG, 2)} · ${sp(m.gross)} хүн/га`, 24, 62, { f: F(18, 700), c: "#cbd5e1" });
      const rows = [
        ["Ногоон байгууламж", `${fx(m.gpp, 1)} м²/хүн`, "≥ 9", m.gpp >= 9, m.sc[0]],
        ["Сургууль ≤ 500 м", `${fx(m.covS, 0)} %`, "≥ 90 %", m.covS >= 90, m.sc[1]],
        ["Сургуулийн суудал", `${sp(m.cap)} / ${sp(m.need)}`, "≥ 100 %", m.seatR >= 1, m.sc[2]],
        ["Эмнэлэг ≤ 1000 м", `${fx(m.covC, 0)} %`, "≥ 90 %", m.covC >= 90, m.sc[3]],
        ["Холимог (энтропи)", fx(m.ent, 2), "≥ 0.70", m.ent >= 0.7, m.sc[4]],
        ["Ажлын байр/ОС", fx(m.jhr, 2), "0.8–1.2", m.jhr >= 0.8 && m.jhr <= 1.2, m.sc[5]],
      ];
      rows.forEach(([n, v, nm, ok, s], i) => { const y = 106 + i * 46;
        c.fillStyle = i % 2 ? "#111a2e" : "#0f172a"; c.fillRect(14, y - 21, W - 28, 42);
        txt(c, n, 26, y, { f: F(19, 700), c: "#e2e8f0" }); txt(c, v, 232, y, { f: F(19, 800), c: "#ffffff" }); txt(c, nm, 404, y, { f: F(16, 600), c: "#94a3b8" });
        c.fillStyle = "#1e293b"; c.fillRect(520, y - 8, 130, 16); c.fillStyle = ramp(1 - s / 100); c.fillRect(520, y - 8, 130 * clamp(s, 0, 100) / 100, 16);
        txt(c, ok ? "✓" : "✗", W - 24, y, { f: F(24, 800), a: "right", c: ok ? "#4ade80" : "#f87171" }); });
      const y = 106 + 6 * 46 + 14; txt(c, `Нийт оноо: ${fx(m.total, 0)} / 100`, 26, y, { f: F(26, 800), c: ramp(1 - m.total / 100) });
      txt(c, m.conf ? `⚠ Үйлдвэрийн хөрш блок: ${m.conf}` : "Үйлдвэрийн хөрш зөрчилгүй", W - 22, y, { f: F(17, 700), a: "right", c: m.conf ? "#fbbf24" : "#86efac" });
    });
  }
  function conclude() {
    const m = st.m, bad = [];
    if (m.P <= 0) { X.result(`<b>Оноо ${fx(m.total, 0)}/100.</b> Орон сууцны бүс алга — хүн ам 0, ажлын байр <b>${sp(m.J)}</b>. Сойзоор (эгнээ, багана, бүс) орон сууц, сургууль, худалдааны блок оноож хороолол төлөвлө.`); return; }
    if (m.gpp < 9) bad.push(`ногоон байгууламж ${fx(m.gpp, 1)} м²/хүн (≥ 9) — цэцэрлэгт хүрээлэн нэм`);
    if (m.covS < 90) bad.push(`сургуулийн 500 м хамрагдалт ${fx(m.covS, 0)} %`);
    if (m.seatR < 1) bad.push(`суудал дутагдал ${sp(m.need - m.cap)} (${Math.ceil((m.need - m.cap) / (2 * +X.p.seats))} сургууль)`);
    if (m.covC < 90) bad.push(`эмнэлгийн 1 км хамрагдалт ${fx(m.covC, 0)} %`);
    if (m.ent < 0.7) bad.push(`холимог багатай (H = ${fx(m.ent, 2)})`);
    if (m.jhr < 0.8 || m.jhr > 1.2) bad.push(m.jhr < 0.8 ? `ажлын байр хүрэлцэхгүй (JHR = ${fx(m.jhr, 2)}) — «унтлагын» хороолол` : `ажлын байр илүүдэлтэй (JHR = ${fx(m.jhr, 2)}) — ирэх зорчилт их`);
    if (m.conf) bad.push(`үйлдвэр ${m.conf} удаа орон сууц/сургуультай хиллэжээ (ариун цэврийн хамгаалалтын зурвас)`);
    X.result(`<b>Оноо ${fx(m.total, 0)}/100.</b> Хүн ам <b>${sp(m.P)}</b>, ажлын байр <b>${sp(m.J)}</b>, бохир FAR <b>${fx(m.farG, 2)}</b> (нягтрал ${sp(m.gross)} хүн/га). ` +
      (bad.length ? `Сайжруулах: ${bad.slice(0, 4).join("; ")}.` : "✅ Бүх шалгуур хангагдсан — тэнцвэртэй, 15 минутын хороололд ойр төлөвлөгөө."));
  }
  function refresh() {
    st.m = evalGrid(grid);
    if (st.dirtyCity) { buildCity(); st.dirtyCity = false; }
    drawBoard(); drawScreen(); placeCursor(); conclude();
    const m = st.m, sc = m.sc;
    X.bars([["Ногоон", +sc[0].toFixed(1), "#16a34a"], ["Сург.", +sc[1].toFixed(1), "#3b82f6"], ["Суудал", +sc[2].toFixed(1), "#6366f1"], ["Эмнэл.", +sc[3].toFixed(1), "#06b6d4"],
      ["Холим.", +sc[4].toFixed(1), "#f59e0b"], ["АБ/ОС", +sc[5].toFixed(1), "#ef4444"], ["Нийт", +m.total.toFixed(1), "#0f172a"]]);
    for (let i = 0; i < N * N; i++) { const Z = ZN[grid[i]]; pads[i].userData.tag = `Блок ${(i / N | 0) + 1}-${i % N + 1}: ${Z.n}${m.bp[i] > 0 ? ` · ${sp(m.bp[i])} хүн` : ""} · FAR ${fx(Z.cov * floorsOf(Z), 2)} — товшиж «${ZN.find((z) => z.k === X.p.zone)?.s || ""}» болгоно`; }
  }
  function pushUndo() { undo.push(grid.slice()); if (undo.length > 40) undo.shift(); }
  function paint() {
    const s = +X.p.brush, r = clamp((+X.p.r | 0) - 1, 0, N - 1), c = clamp((+X.p.c | 0) - 1, 0, N - 1), k = Math.max(0, ZN.findIndex((z) => z.k === X.p.zone));
    pushUndo(); let n = 0;
    for (let i = r; i < Math.min(N, r + s); i++) for (let j = c; j < Math.min(N, c + s); j++) if (grid[i * N + j] !== k) { grid[i * N + j] = k; n++; }
    if (!n) undo.pop(); st.dirty = st.dirtyCity = true; X.step(1);
    if (ZN[k].k === "sch" || ZN[k].k === "cli" || ZN[k].k === "park") X.step(3);
  }
  function suggest() {
    const base = evalGrid(grid).total; let best = null;
    for (let i = 0; i < N * N; i++) { const k0 = grid[i];
      for (let k = 0; k < ZN.length; k++) { if (k === k0) continue; grid[i] = k; const t = evalGrid(grid).total; if (!best || t > best.t) best = { i, k, t }; }
      grid[i] = k0; }
    if (!best || best.t <= base + 0.05) { X.note("Нэг блокийг өөрчилснөөр оноо дээшлэхгүй байна — орон нутгийн оновчлолд хүрсэн"); return; }
    pushUndo(); const from = ZN[grid[best.i]].s; grid[best.i] = best.k; X.setParam("r", (best.i / N | 0) + 1); X.setParam("c", best.i % N + 1); X.setParam("zone", ZN[best.k].k);
    st.dirty = st.dirtyCity = true; X.note(`Санал: блок ${(best.i / N | 0) + 1}-${best.i % N + 1}  ${from} → ${ZN[best.k].s}  (оноо ${fx(base, 1)} → ${fx(best.t, 1)})`); X.step(3);
  }

  const inst = {
    title: "Хотын бүсчлэл: 10×10 блокийн төлөвлөлтийн макет",
    goal: "1.8 × 1.36 км (245 га) хорооллын 100 блокт газар ашиглалтын бүс (орон сууц нам/дунд/өндөр, худалдаа, үйлдвэр, сургууль, эмнэлэг, ногоон) оноож, <b>хүн ам, ажлын байр, FAR, нэг хүнд ногдох ногоон байгууламж, сургууль (500 м) ба эмнэлгийн (1000 м) хамрагдалт, суудлын хангамж, газар ашиглалтын холимог (энтропи), ажлын байр–орон сууцны тэнцвэрийг</b> тооцоолж, хувилбаруудыг онооны системээр харьцуулах.",
    kit: ["Төлөвлөлтийн макет М 1:2000 (босоо масштаб ×3), 10×10 блок, блок 152 × 108 м, гудамж 28 м", "Бүсчлэлийн палитр (8 бүс) ба сойз (1×1, 2×2, 3×3)", "Хүртээмжийн давхарга: сургууль 500 м, эмнэлэг 1000 м (гудамжны сүлжээний зай)", "Нягтралын давхарга (хүн/га)", "Үнэлгээний самбар (6 шалгуур + нийт оноо)"],
    theory: "<p><b>Барилгажилтын эрчим</b> FAR = ΣGFA / A; блокийн GFA = A<sub>цэвэр</sub>·k<sub>бүрхэц</sub>·n<sub>давхар</sub>. Бохир FAR-ыг гудамж орсон нийт талбайгаар (245 га), цэвэр FAR-ыг блокийн талбайгаар тооцно.</p>" +
      "<p><b>Хүн ам</b> P = ΣGFA<sub>ОС</sub>·0.75 / a (a — нэг хүнд ногдох орон сууцны талбай, м²/хүн; 0.75 — ашигтай талбайн коэффициент). <b>Ажлын байр</b> J = ΣGFA<sub>i</sub>/a<sub>j,i</sub>: оффис, худалдаа 25, үйлдвэр 90, эмнэлэг 45 м²/ажлын байр; сургууль — 16 сурагчид 1 ажилтан.</p>" +
      "<p><b>Ногоон байгууламж</b> G = (A<sub>цэцэрлэг</sub>·0.85 + 0.5·ΣA<sub>хашааны ногоон</sub>) / P ≥ 9 м²/хүн (ДЭМБ). <b>Үйлчилгээний радиус</b> гудамжны торон сүлжээгээр d = |Δx| + |Δy|: ЕБС ≤ 500 м, эрүүл мэндийн төв ≤ 1000 м. Суудлын хэрэгцээ = 0.19·P (6–17 нас), багтаамж = суудал × 2 ээлж.</p>" +
      "<p><b>Холимог</b> (Шенноны энтропи) H = −Σp<sub>i</sub>·ln p<sub>i</sub> / ln 5 (орон сууц, худалдаа, үйлдвэр, нийгмийн, ногоон). <b>Ажлын байр–орон сууцны тэнцвэр</b> JHR = J / (0.42·P): 0.8–1.2 тэнцвэртэй. Оноо = 6 шалгуурын дундаж − (үйлдвэр ба орон сууц/сургууль/эмнэлгийн хөрш блокийн тоо, ≤ 15).</p>",
    safety: "Үйлдвэрийн бүсийг орон сууц, сургууль, эмнэлгээс ариун цэврийн хамгаалалтын зурвасаар (ангиллаас хамаарч 50–1000 м) тусгаарлана. Улаанбаатарт газар хөдлөлтийн эрчим 8 балл тул өндөр барилгын блокийг хагарлын бүс, үерийн татам дээр төлөвлөхгүй. Бодит төлөвлөлтийн шийдвэрийг олон нийтийн сонсгол, хот байгуулалтын норм (БНбД 30-01-04)-ын шаардлагаар баталгаажуулна.",
    steps: ["Бэлэн хувилбаруудыг (одоогийн, унтлагын, TOD, 15 минутын) сонгож оноог харьцуулах", "Сойзоор (эгнээ, багана, бүс) эсвэл макет дээр товшиж блокийн бүсийг өөрчлөх", "Сургууль ба эмнэлгийн хүртээмжийн давхаргаар 500/1000 м хамрагдалтыг шалгах", "Ногоон ≥ 9 м²/хүн, суудал ≥ 100 %, JHR 0.8–1.2 болгож оноог өсгөх", "Нягтралын коэффициент ба м²/хүн нормоор хүн амын багтаамжийг шинжлэх", "Хувилбаруудыг хүснэгтэд бүртгэж, хамгийн сайн төлөвлөгөөг үндэслэх"],
    params: [
      { k: "pre", n: "Бэлэн хувилбар", opts: [["base", "Одоогийн байдал (гэр хороолол + төв)"], ["sleep", "Унтлагын хороолол (моно-функц)"], ["tod", "TOD — тээврийн тэнхлэг"], ["q15", "15 минутын хороолол"], ["blank", "Хоосон талбай (бүгд ногоон)"]], v: "base" },
      { k: "zone", n: "Сойзны бүс", opts: ZN.map((z) => [z.k, z.n]), v: "sch" },
      { k: "r", n: "Эгнээ (хойдоос)", min: 1, max: 10, step: 1, v: 4 },
      { k: "c", n: "Багана (баруунаас)", min: 1, max: 10, step: 1, v: 8 },
      { k: "brush", n: "Сойзны хэмжээ", opts: [["1", "1 × 1 блок"], ["2", "2 × 2 блок"], ["3", "3 × 3 блок"]], v: "1" },
      { k: "lay", n: "Давхарга", opts: [["zone", "Бүсчлэл"], ["sch", "Сургуулийн 500 м хүртээмж"], ["cli", "Эмнэлгийн 1000 м хүртээмж"], ["dens", "Хүн амын нягтрал (хүн/га)"]], v: "zone" },
      { k: "dens", n: "Нягтралын коэффициент (давхар)", u: "×", min: 0.6, max: 1.6, step: 0.1, v: 1 },
      { k: "m2", n: "Нэг хүнд ногдох орон сууц", u: "м²/хүн", min: 14, max: 36, step: 1, v: 22 },
      { k: "seats", n: "Сургуулийн хүчин чадал (2 ээлж)", opts: [["640", "640 суудал"], ["960", "960 суудал"], ["1280", "1280 суудал"]], v: "960" },
    ],
    actions: [{ k: "paint", n: "Будах", icon: "plus", pri: true }, { k: "sug", n: "Санал болгох", icon: "zap" }, { k: "undo", n: "Буцаах", icon: "reset" }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }],
    chart: { x: "Шалгуур", y: "Оноо, %", yr: [0, 100], lines: [{ y: 70, n: "Зорилт 70", c: "#16a34a" }] },
    cols: ["Хувилбар", "Хүн ам", "Ажлын байр", "FAR", "Ногоон, м²/хүн", "Сург. 500 м, %", "Суудал, %", "Эмн. 1 км, %", "H", "JHR", "Оноо"],
    view: { pos: [0.7, 12.4, 11.6], target: [0.7, 0.3, 0.55] },
    reset() { setFrom(PRE[X.p.pre] || PRE.base); undo.length = 0; st.dirty = st.dirtyCity = true; refresh(); st.dirty = false; },
    onParam(k, v) {
      if (k === "pre") { pushUndo(); setFrom(PRE[v] || PRE.base); st.dirtyCity = true; X.step(0); }
      else if (k === "dens") { st.dirtyCity = true; X.step(4); }
      else if (k === "m2") X.step(4);
      else if (k === "lay" && v !== "zone") X.step(2);
      else if (k === "zone" || k === "r" || k === "c" || k === "brush") { st.dirtyCur = true; return; }
      st.dirty = true;
    },
    onAction(k) {
      if (k === "paint") paint();
      else if (k === "sug") suggest();
      else if (k === "undo") { const g = undo.pop(); if (g) { grid.set(g); st.dirty = st.dirtyCity = true; } else X.note("Буцаах алхам алга"); }
      else if (k === "rec") { if (st.dirty) refresh(); const m = st.m, pn = { base: "Одоогийн", sleep: "Унтлагын", tod: "TOD", q15: "15 мин", blank: "Хоосон" }[X.p.pre] || X.p.pre;
        X.row([`${pn}${undo.length ? "*" : ""}`, String(Math.round(m.P)), String(Math.round(m.J)), fx(m.farG, 2), fx(m.gpp, 1), fx(m.covS, 0), fx(m.seatR * 100, 0), fx(m.covC, 0), fx(m.ent, 2), fx(m.jhr, 2), fx(m.total, 0)]); X.step(5); }
    },
    tick(dt) {
      st.t += dt; curM.emissiveIntensity = 0.6 + 0.4 * Math.sin(st.t * 4);
      if (st.dirty) { st.dirty = false; st.dirtyCur = false; refresh(); }
      else if (st.dirtyCur) { st.dirtyCur = false; placeCursor(); }
    },
    read() {
      const m = st.m; if (!m) return [];
      return [["Хүн ам", sp(m.P), "хүн"], ["Ажлын байр", sp(m.J), ""], ["FAR бохир / цэвэр", `${fx(m.farG, 2)} / ${fx(m.farN, 2)}`], ["Нягтрал (бохир)", sp(m.gross), "хүн/га"],
        ["Ногоон байгууламж", `${fx(m.gpp, 1)} ${m.gpp >= 9 ? "✓" : "✗"}`, "м²/хүн"], ["Сургууль ≤ 500 м", fx(m.covS, 0), "%"], ["Сургууль / суудал", `${m.nS} · ${sp(m.cap)}/${sp(m.need)}`],
        ["Эмнэлэг ≤ 1000 м", `${fx(m.covC, 0)} (${m.nC} ш)`, "%"], ["Энтропи H", fx(m.ent, 2)], ["Ажлын байр/ОС", fx(m.jhr, 2)], ["Нийт оноо", fx(m.total, 0), "/100"]];
    },
    snap: () => ({ g: Array.from(grid).join("") }),
    dispose() { for (const m of Object.values(M)) m.dispose(); facTex.dispose(); glassTex.dispose(); }, // хоосон хувины материал X.g-д холбогдоогүй байж болно
    load(s) { if (!s || typeof s.g !== "string" || s.g.length !== N * N) return; for (let i = 0; i < N * N; i++) grid[i] = clamp(+s.g[i] || 0, 0, ZN.length - 1); st.dirty = st.dirtyCity = true; },
  };
  return inst;
};

/* ======================= region — Монголын 5 эдийн засгийн бүс ======================= */
MODES.region = (X) => {
  const T = X.T, LON0 = 103.85, LAT0 = 46.85, SC = 0.6, KX = Math.cos(47 * D2R);
  const px = (lon) => (lon - LON0) * KX * SC, pz = (lat) => -(lat - LAT0) * SC;
  // Хилийн ойролцоо цэгүүд (урт, өрг) — ОХУ-ын хил (баруунаас зүүн), зүүн хил, БНХАУ-ын хил (зүүнээс баруун)
  const O = [[87.8, 49.2], [88.7, 49.5], [90.0, 50.1], [91.6, 50.4], [92.6, 50.8], [94.3, 50.5], [95.6, 50.0], [97.3, 49.8], [98.0, 50.3], [97.9, 51.0], [98.9, 52.1], [100.0, 51.7],
    [101.5, 51.5], [102.2, 51.3], [102.3, 50.6], [103.3, 50.3], [104.3, 50.3], [106.0, 50.3], [107.5, 50.0], [108.4, 49.5], [110.0, 49.2], [111.4, 49.4], [113.0, 50.0], [114.4, 50.3],
    [115.6, 49.9], [116.7, 49.85], [115.6, 48.2], [117.4, 47.7], [118.6, 47.95], [119.7, 47.3], [119.9, 46.7], [118.9, 46.75], [117.4, 46.4], [116.6, 46.3], [115.7, 45.5], [114.5, 45.4],
    [113.6, 44.8], [112.0, 44.85], [111.4, 44.4], [111.0, 43.7], [110.4, 42.8], [109.3, 42.4], [107.4, 42.4], [105.0, 41.6], [104.0, 41.8], [102.0, 42.4], [101.0, 42.55], [99.0, 42.65],
    [97.2, 42.8], [96.3, 42.9], [95.4, 44.3], [93.5, 44.9], [91.0, 45.4], [90.7, 46.0], [91.0, 46.6], [90.3, 47.7], [89.0, 48.0], [88.0, 48.6]];
  const B1 = [[98.5, 49.1], [99.3, 48.2], [98.7, 47.0], [98.9, 45.4]], B2 = [[104.6, 49.0], [103.6, 47.6], [103.0, 46.6], [103.3, 45.6], [101.7, 44.6]], B3 = [[108.7, 47.9], [110.3, 46.6], [111.6, 45.6]];
  const seg = (a, b) => a <= b ? O.slice(a, b + 1) : O.slice(a).concat(O.slice(0, b + 1)), rev = (a) => a.slice().reverse();
  const UBP = [[106.45, 47.82], [106.62, 48.02], [106.95, 48.12], [107.3, 48.04], [107.48, 47.86], [107.05, 47.77]];
  const POLY = [
    seg(0, 8).concat(B1, seg(47, 57)),                 // Баруун
    seg(8, 16).concat(B2, seg(46, 47), rev(B1)),       // Хангай
    seg(16, 19).concat(B3, seg(37, 46), rev(B2)),      // Төв
    seg(19, 37).concat(rev(B3)),                       // Зүүн
    UBP,                                               // Улаанбаатар
  ];
  const RG = [
    { n: "Баруун", c: "#f59e0b", node: [93.4, 47.9], area: 416, P: 418, G: 3.6, sec: [0.10, 0.45, 0.10, 0.35], nat: 0.013, out: 0.014, Q: 0.8, tin: 6, aim: "Баян-Өлгий, Говь-Алтай, Завхан, Увс, Ховд" },
    { n: "Хангай", c: "#22c55e", node: [101.6, 47.9], area: 384, P: 616, G: 9.2, sec: [0.35, 0.30, 0.08, 0.27], nat: 0.012, out: 0.012, Q: 0.9, tin: 5, aim: "Архангай, Баянхонгор, Булган, Орхон, Өвөрхангай, Хөвсгөл" },
    { n: "Төв", c: "#3b82f6", node: [106.4, 45.4], area: 467, P: 527, G: 14.4, sec: [0.60, 0.12, 0.03, 0.25], nat: 0.013, out: 0.011, Q: 1.0, tin: 5, aim: "Говьсүмбэр, Дархан-Уул, Дорноговь, Дундговь, Өмнөговь, Сэлэнгэ, Төв" },
    { n: "Зүүн", c: "#a855f7", node: [113.3, 47.6], area: 287, P: 224, G: 4.0, sec: [0.35, 0.30, 0.03, 0.32], nat: 0.013, out: 0.012, Q: 0.85, tin: 6, aim: "Дорнод, Сүхбаатар, Хэнтий" },
    { n: "Улаанбаатар", c: "#ef4444", node: [106.93, 47.93], area: 4.7, P: 1691, G: 48.8, sec: [0.04, 0.0, 0.08, 0.88], nat: 0.014, out: 0.006, Q: 1.6, tin: 1, aim: "9 дүүрэг" },
  ];
  const CITIES = [[0, "Өлгий", 89.97, 48.97], [0, "Ховд", 91.64, 48.01], [0, "Улаангом", 92.07, 49.98], [0, "Улиастай", 96.84, 47.74], [0, "Алтай", 96.25, 46.37],
    [1, "Мөрөн", 100.16, 49.64], [1, "Эрдэнэт", 104.05, 49.03], [1, "Цэцэрлэг", 101.45, 47.47], [1, "Арвайхээр", 102.78, 46.27], [1, "Баянхонгор", 100.72, 46.19], [1, "Булган", 103.53, 48.81],
    [2, "Дархан", 105.95, 49.47], [2, "Сүхбаатар", 106.2, 50.15], [2, "Зуунмод", 106.95, 47.68], [2, "Мандалговь", 106.27, 45.76], [2, "Сайншанд", 110.14, 44.89], [2, "Даланзадгад", 104.42, 43.57], [2, "Чойр", 109.3, 46.36],
    [3, "Өндөрхаан", 110.66, 47.32], [3, "Чойбалсан", 114.53, 48.07], [3, "Баруун-Урт", 113.28, 46.68]];
  // Бүс хоорондын холбоос: 0 Б-Х, 1 Б-Т, 2 Б-З, 3 Б-УБ, 4 Х-Т, 5 Х-З, 6 Х-УБ, 7 Т-З, 8 Т-УБ, 9 З-УБ
  const PAIRS = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]];
  const KM = [800, 1300, 1800, 1300, 600, 950, 480, 550, 300, 520], V0 = [40, 35, 35, 45, 40, 35, 60, 40, 65, 55];
  const ROADS = {
    now: { n: "Одоогийн сүлжээ", m: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
    west: { n: "Баруун бүсийн босоо тэнхлэг, Мянганы зам", m: [1.5, 1.3, 1, 1.45, 1, 1, 1, 1, 1, 1] },
    rail: { n: "Төмөр замын шинэ сүлжээ (говь, зүүн бүс)", m: [1, 1, 1, 1, 1.3, 1, 1, 1.6, 1.1, 1.15], mine: 1.15 },
    ring: { n: "Хэвтээ тэнхлэг (бүсийн төвүүд хооронд)", m: [1.4, 1.3, 1, 1, 1.4, 1.7, 1, 1.4, 1, 1] },
    all: { n: "Бүх төсөл", m: [1.5, 1.3, 1, 1.45, 1.4, 1.7, 1, 1.6, 1.1, 1.15], mine: 1.15 },
  };
  // Салбарын байршлын тохиромж (нэг хүнд ногдох харьцангуй коэффициент): уул уурхай, ХАА, аялал жуулчлал, дэд бүтэц
  const POT = [[0.4, 1.4, 3.0, 1.6, 0.05], [1.8, 1.6, 0.9, 1.6, 0], [1.0, 1.6, 0.6, 0.7, 1.0], [1, 1, 1, 1, 1]];
  const ICOR = [4.0, 5.0, 4.5, 8.0], G0 = [0.0, 0.01, 0.03];

  /* ---- 3D: суурь, бүсүүд ---- */
  const [mcv, mc] = canvas(1024, 512), mtex = ctex(X, mcv), PW = 14.6, PD = 7.1;
  const plM = new T.MeshStandardMaterial({ map: mtex, roughness: 0.9 }), plS = own(X, "#475569", { r: 0.6 });
  const plG = new T.BoxGeometry(PW, 0.1, PD); plG.translate(0, 0.05, 0); X.add(new T.Mesh(plG, [plS, plS, plM, plS, plS, plS]), 0, 0, 0);
  const shapeOf = (pts) => new T.Shape(pts.map(([lo, la]) => new T.Vector2(px(lo), -pz(la))));
  const regs = RG.map((R, i) => {
    const sh = shapeOf(POLY[i]); if (i === 2) sh.holes.push(new T.Path(UBP.map(([lo, la]) => new T.Vector2(px(lo), -pz(la)))));
    const geo = new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 4 }); geo.rotateX(-Math.PI / 2);
    const top = own(X, R.c, { r: 0.55 }), side = own(X, mix(R.c, "#1e293b", 0.35), { r: 0.6 });
    const m = new T.Mesh(geo, [top, side]); m.position.y = 0.1; m.castShadow = true; m.receiveShadow = true; X.g.add(m);
    X.tag(m, `${R.n} бүс (${R.aim}) — товшиж сонгоно`, () => { st.sel = i; st.dirty = true; X.step(4); });
    const anchor = new T.Object3D(); X.g.add(anchor); const lb = X.label("", anchor);
    const cg = new T.Group(); X.g.add(cg);
    for (const [ri, nm, lo, la] of CITIES) if (ri === i) { const p = X.cyl(0.045, 0.045, 0.03, "#f8fafc", { r: 0.4 }); p.position.set(px(lo), 0, pz(la)); X.tag(p, `${nm} — аймгийн төв`); cg.add(p); }
    return { m, top, side, anchor, lb, cg, h: 0.5, x: px(R.node[0]), z: pz(R.node[1]) };
  });
  // Шилжилтийн нум (Line) ба бөөмс (InstancedMesh)
  const NP = 33, arcs = PAIRS.map(() => {
    const g = new T.BufferGeometry(), pos = new Float32Array(NP * 3); g.setAttribute("position", new T.BufferAttribute(pos, 3));
    const mt = new T.LineBasicMaterial({ color: X.col("#0f172a"), transparent: true, opacity: 0.6 }), ln = new T.Line(g, mt); ln.frustumCulled = false; X.g.add(ln);
    return { g, pos, mt, ln, A: [0, 0, 0], B: [0, 0, 0], C: [0, 0, 0], f: 0, dir: 1 };
  });
  const NPART = 170, partM = own(X, "#fde047", { e: "#facc15", ei: 1.1, r: 0.4 }), parts = new T.InstancedMesh(new T.SphereGeometry(0.055, 8, 6), partM, NPART);
  parts.frustumCulled = false; X.g.add(parts); const pPair = new Int16Array(NPART).fill(-1), pT = new Float32Array(NPART); for (let k = 0; k < NPART; k++) pT[k] = Math.random();
  const m4 = new T.Matrix4(), ZERO = new T.Matrix4().makeScale(0, 0, 0);
  const flowA = [new T.Object3D()]; flowA.forEach((o) => X.g.add(o)); const flowL = flowA.map((o) => X.label("", o));

  const st = { y: 0, run: false, sel: 4, dirty: true, proj: null, chartK: "" }, RGC = RG.map((r) => X.col(r.c));

  function drawMap() {
    const c = mc, W = 1024, H = 512, k = W / PW, tx = (x) => (x + PW / 2) * k, tz = (z) => (z + PD / 2) * k;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#dfe7d6"); g.addColorStop(1, "#ece3cf"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(71,85,105,.25)"; c.lineWidth = 1;
    for (let lo = 90; lo <= 120; lo += 5) { c.beginPath(); for (let la = 41; la <= 53; la += 0.5) { const X1 = tx(px(lo)), Y1 = tz(pz(la)); la === 41 ? c.moveTo(X1, Y1) : c.lineTo(X1, Y1); } c.stroke(); txt(c, lo + "°", tx(px(lo)), H - 10, { f: F(12, 700), a: "center", c: "#64748b" }); }
    for (let la = 42; la <= 52; la += 2) { line(c, 0, tz(pz(la)), W, tz(pz(la)), 1, "rgba(71,85,105,.25)"); txt(c, la + "°", 6, tz(pz(la)) - 7, { f: F(12, 700), c: "#64748b" }); }
    c.beginPath(); O.forEach(([lo, la], i) => (i ? c.lineTo(tx(px(lo)), tz(pz(la))) : c.moveTo(tx(px(lo)), tz(pz(la))))); c.closePath(); c.strokeStyle = "#7f1d1d"; c.lineWidth = 3; c.setLineDash([12, 6]); c.stroke(); c.setLineDash([]);
    txt(c, "ОХУ", W * 0.66, 30, { f: F(22, 800), a: "center", c: "#475569" }); txt(c, "БНХАУ", W * 0.62, H - 30, { f: F(22, 800), a: "center", c: "#475569" });
    const L5 = 500 / 111 * SC * k; line(c, 30, H - 34, 30 + L5, H - 34, 4, "#0f172a"); txt(c, "0", 26, H - 48, { f: F(12, 700), c: "#0f172a" }); txt(c, "500 км", 30 + L5, H - 48, { f: F(12, 700), a: "center", c: "#0f172a" });
    c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(W - 40, 16); c.lineTo(W - 30, 46); c.lineTo(W - 40, 40); c.lineTo(W - 50, 46); c.closePath(); c.fill(); txt(c, "Х", W - 40, 60, { f: F(14, 800), a: "center" });
    mtex.needsUpdate = true;
  }

  /* ---- загвар: бүсийн хөгжил, шилжилт ---- */
  const norm4 = () => { const v = [+X.p.mi, +X.p.ag, +X.p.to, +X.p.inf], s = v.reduce((a, b) => a + b, 0); return s > 0 ? v.map((x) => x / s) : [0.25, 0.25, 0.25, 0.25]; };
  function times(road, cumInf) {
    const t = Array.from({ length: 5 }, (_, i) => { const r = new Float64Array(5); r[i] = RG[i].tin; return r; });
    PAIRS.forEach(([a, b], k) => { const inf = 1 + 0.3 * (1 - Math.exp(-(cumInf[a] + cumInf[b]) / 2 / 8)); t[a][b] = t[b][a] = KM[k] / (V0[k] * road.m[k] * inf); });
    return t;
  }
  function project() {
    const H = +X.p.hor, road = ROADS[X.p.road] || ROADS.now, sh = norm4(), I = +X.p.inv, pol = X.p.pol, gam = +X.p.gam;
    let P = RG.map((r) => r.P), S = RG.map((r) => r.sec.map((s) => s * r.G)); const cum = [0, 0, 0, 0, 0], out = [];
    let MP0 = null;
    for (let y = 0; y <= H; y++) {
      const t = times(road, cum), G = S.map((s) => s[0] + s[1] + s[2] + s[3]), Gt = G.reduce((a, b) => a + b, 0), Pt = P.reduce((a, b) => a + b, 0);
      // орон зайн бодлого: суурь жин (БНБ эсвэл хүн ам) × бодлогын коэффициент × салбарын тохиромж
      const ym0 = Gt / Pt, base = P.map((p, i) => pol === "center" ? G[i] / Gt * [0.7, 0.8, 1, 0.8, 1.6][i] : pol === "mkt" ? G[i] / Gt : pol === "pop" ? p / Pt : p / Pt * clamp(ym0 / (G[i] / p), 0.3, 3));
      const W = [0, 1, 2, 3].map((s) => { const w = POT[s].map((q, i) => q * base[i]), z = w.reduce((a, b) => a + b, 0) || 1; return w.map((v) => v / z); });
      const inc = S.map((s, i) => (G[i] - 0.7 * s[0]) / P[i] * 1000), incM = inc.reduce((a, v, i) => a + v * P[i], 0) / Pt;
      const A = P.map((p, j) => Math.pow(p, 0.6) * Math.pow(Math.max(0.5, inc[j]), 1.2) * RG[j].Q);
      const F = Array.from({ length: 5 }, () => new Float64Array(5)), net = new Float64Array(5);
      for (let i = 0; i < 5; i++) {
        const Oi = P[i] * RG[i].out * clamp(Math.sqrt(incM / Math.max(0.5, inc[i])), 0.5, 2); let den = 0;
        for (let j = 0; j < 5; j++) if (j !== i) den += A[j] * Math.pow(t[i][j], -gam);
        for (let j = 0; j < 5; j++) if (j !== i) { const f = Oi * A[j] * Math.pow(t[i][j], -gam) / den; F[i][j] = f; net[j] += f; net[i] -= f; }
      }
      const yc = G.map((g, i) => g / P[i] * 1000), ym = Gt / Pt * 1000, p = P.map((v) => v / Pt), s = G.map((g) => g / Gt);
      let gini = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) gini += p[i] * p[j] * Math.abs(yc[i] - yc[j]); gini /= 2 * ym;
      let theil = 0; for (let i = 0; i < 5; i++) if (s[i] > 0) theil += s[i] * Math.log(s[i] / p[i]);
      const MP = RG.map((_, i) => RG.reduce((a, r, j) => a + r.G / Math.max(1, t[i][j]), 0)); MP0 ||= MP;
      out.push({ P: P.slice(), G, S: S.map((r) => r.slice()), yc, F, net: Array.from(net), gini, theil, Pt, Gt, ub: p[4] * 100, t, inv: [] });
      if (y === H) break;
      const popg = P.map((v, i) => RG[i].nat - 0.0002 * y + net[i] / v);
      for (let i = 0; i < 5; i++) {
        const bonus = clamp(0.03 * Math.log(MP[i] / MP0[i]), -0.02, 0.03), Ii = [0, 1, 2, 3].map((k) => I * sh[k] * W[k][i]);
        S[i][0] = S[i][0] * (1 + G0[0] + bonus) + Ii[0] / ICOR[0] * (road.mine || 1);
        S[i][1] = S[i][1] * (1 + G0[1] + bonus) + Ii[1] / ICOR[1];
        S[i][2] = S[i][2] * (1 + G0[2] + bonus) + Ii[2] / ICOR[2];
        S[i][3] = S[i][3] * (1 + 0.012 + 0.01 * Math.log(P[i] / 300) + 0.5 * popg[i] + bonus) + Ii[3] / ICOR[3];
        cum[i] += Ii[3]; out[y].inv[i] = Ii.reduce((a, b) => a + b, 0);
        P[i] = Math.max(10, P[i] * (1 + RG[i].nat - 0.0002 * y) + net[i]);
      }
    }
    return out;
  }
  const hOf = (d, i) => { const k = X.p.hm, v = k === "grp" ? d.G[i] / 50 * 2.3 : k === "gpc" ? d.yc[i] / 32 * 2.0 : k === "dens" ? 0.2 + 0.6 * Math.log10(Math.max(1, d.P[i] * 1000 / (RG[i].area * 1000))) : d.P[i] / 1700 * 2.3; return clamp(v, 0.05, 3.3); };
  const at = (yr) => { const pr = st.proj, a = Math.floor(clamp(yr, 0, pr.length - 1)), b = Math.min(pr.length - 1, a + 1), f = clamp(yr - a, 0, 1); return { a: pr[a], b: pr[b], f }; };
  function applyYear() {
    const { a, b, f } = at(st.y), d = f > 0 ? a : a;
    regs.forEach((r, i) => {
      const h = lerp(hOf(a, i), hOf(b, i), f); r.h = h; r.m.scale.y = h; r.cg.position.y = 0.1 + h + 0.001;
      r.anchor.position.set(r.x, 0.1 + h + 0.12, r.z); const P = lerp(a.P[i], b.P[i], f);
      const k = X.p.hm, v = k === "grp" ? `${fx(lerp(a.G[i], b.G[i], f), 1)} трлн ₮` : k === "gpc" ? `${fx(lerp(a.yc[i], b.yc[i], f), 1)} сая ₮/хүн` : k === "dens" ? `${fx(P * 1000 / (RG[i].area * 1000), 1)} хүн/км²` : `${sp(P)} мян`;
      r.lb.set(`${RG[i].n} · ${v}`); r.top.emissive.copy(r.top.color); r.top.emissiveIntensity = i === st.sel ? 0.55 : 0;
    });
    // нум: цэвэр урсгал
    const tot = PAIRS.reduce((s, [i, j]) => s + Math.abs(d.F[i][j] - d.F[j][i]), 0) || 1, ranks = [];
    PAIRS.forEach(([i, j], k) => {
      const net = d.F[i][j] - d.F[j][i], A = net >= 0 ? i : j, B = net >= 0 ? j : i, ar = arcs[k], ra = regs[A], rb = regs[B];
      ar.f = Math.abs(net); ar.A = [ra.x, 0.1 + ra.h + 0.04, ra.z]; ar.B = [rb.x, 0.1 + rb.h + 0.04, rb.z];
      const dist = Math.hypot(ar.B[0] - ar.A[0], ar.B[2] - ar.A[2]); ar.C = [(ar.A[0] + ar.B[0]) / 2, Math.max(ar.A[1], ar.B[1]) + 0.35 + 0.18 * dist, (ar.A[2] + ar.B[2]) / 2];
      for (let n = 0; n < NP; n++) { const u = n / (NP - 1), a1 = (1 - u) * (1 - u), b1 = 2 * (1 - u) * u, c1 = u * u;
        ar.pos[n * 3] = a1 * ar.A[0] + b1 * ar.C[0] + c1 * ar.B[0]; ar.pos[n * 3 + 1] = a1 * ar.A[1] + b1 * ar.C[1] + c1 * ar.B[1]; ar.pos[n * 3 + 2] = a1 * ar.A[2] + b1 * ar.C[2] + c1 * ar.B[2]; }
      ar.g.attributes.position.needsUpdate = true;
      ar.mt.opacity = clamp(0.15 + ar.f / tot * 2.2, 0.15, 0.95); ar.mt.color.copy(RGC[B]); ar.ln.visible = ar.f > 0.05;
      ranks.push([ar.f, k, A, B]);
    });
    ranks.sort((p, q) => q[0] - p[0]);
    let n = 0; const want = ranks.map(([fl, k]) => Math.max(fl > 0.05 ? 2 : 0, Math.round(fl / tot * NPART)));
    for (let r = 0; r < ranks.length; r++) for (let q = 0; q < want[r] && n < NPART; q++) pPair[n++] = ranks[r][1];
    for (; n < NPART; n++) pPair[n] = -1;
    flowA.forEach((o, q) => { const [fl, k, A, B] = ranks[q], ar = arcs[k], u = 0.28, a1 = (1 - u) * (1 - u), b1 = 2 * (1 - u) * u, c1 = u * u; o.position.set(a1 * ar.A[0] + b1 * ar.C[0] + c1 * ar.B[0], a1 * ar.A[1] + b1 * ar.C[1] + c1 * ar.B[1], a1 * ar.A[2] + b1 * ar.C[2] + c1 * ar.B[2]); flowL[q].set(`${RG[A].n} → ${RG[B].n}: ${fx(fl, 1)} мян/жил`); });
  }
  function chartUpd() {
    const k = X.p.ch, pr = st.proj, y0 = 2024;
    if (st.chartK !== k) { st.chartK = k;
      if (k === "ineq") X.chartCfg({ x: "Он", y: "Индекс ×100 / хувь", series: [{ n: "Жини ×100", c: "#dc2626" }, { n: "Тейл ×100", c: "#7c3aed" }, { n: "УБ-ын хүн амын хувь", c: "#0f172a" }], yr: [0, 70] });
      else X.chartCfg({ x: "Он", y: k === "grp" ? "БНБ, трлн ₮ (2024 оны үнээр)" : "Хүн ам, мян", series: RG.map((r) => ({ n: r.n, c: r.c })), yr: undefined });
    }
    X.chartCfg({ xr: [y0, y0 + +X.p.hor], lines: [{ x: y0 + st.y, n: String(Math.round(y0 + st.y)), c: "#0891b2" }] });
    if (k === "ineq") { X.plotSet(0, pr.map((d, y) => [y0 + y, +(d.gini * 100).toFixed(2)])); X.plotSet(1, pr.map((d, y) => [y0 + y, +(d.theil * 100).toFixed(2)])); X.plotSet(2, pr.map((d, y) => [y0 + y, +d.ub.toFixed(1)])); }
    else RG.forEach((_, i) => X.plotSet(i, pr.map((d, y) => [y0 + y, +(k === "grp" ? d.G[i] : d.P[i]).toFixed(k === "grp" ? 2 : 0)])));
  }
  function conclude() {
    const pr = st.proj, d0 = pr[0], d = pr[Math.round(clamp(st.y, 0, pr.length - 1))], yr = 2024 + Math.round(st.y);
    const dg = d.gini - d0.gini, ubNet = d.net[4];
    X.result(`<b>${yr} он (${ROADS[X.p.road]?.n || ""}):</b> нийт хүн ам <b>${sp(d.Pt)}</b> мян, БНБ <b>${fx(d.Gt, 1)}</b> трлн ₮; Улаанбаатарт <b>${fx(d.ub, 1)} %</b> (2024: ${fx(d0.ub, 1)} %), УБ-ын цэвэр шилжилт <b>${sgn(ubNet, 1)}</b> мян/жил. ` +
      `Жини <b>${fx(d.gini, 3)}</b> (${sgn(dg, 3)}), Тейл <b>${fx(d.theil, 3)}</b>. ` + (Math.round(st.y) === 0 ? "«Тоглуулах» дарж таамгийг ажигла." : dg < -0.01 ? "✅ Бүс нутгийн ялгаа буурч байна." : dg > 0.01 ? "⚠️ Төвлөрөл ба ялгаа нэмэгдэж байна — бүс нутагт чиглэсэн хөрөнгө оруулалт, холболтыг нэмэгдүүл." : "Ялгаа бараг тогтвортой."));
  }
  function refresh(full) { if (full) { st.proj = project(); if (st.y > +X.p.hor) { st.y = +X.p.hor; X.setParam("yr", st.y); } st.chartK = st.chartK === X.p.ch ? st.chartK : ""; } applyYear(); chartUpd(); conclude(); }

  const inst = {
    title: "Бүс нутгийн хөгжлийн хувилбар: Монголын 5 эдийн засгийн бүс",
    goal: "Монголын 5 эдийн засгийн бүс (Баруун, Хангай, Төв, Зүүн, Улаанбаатар)-ийн хүн ам, бүсийн нийт бүтээгдэхүүн (БНБ)-ийг 10–20 жилээр таамаглаж, <b>салбарын хөрөнгө оруулалтын бүтэц, орон зайн бодлого, шинэ авто/төмөр замын холболт</b> нь дотоод шилжилт хөдөлгөөн (таталцлын загвар), төвлөрөл, бүс хоорондын тэгш бус байдалд (Жини, Тейл) хэрхэн нөлөөлөхийг шинжлэх.",
    kit: ["Монголын газрын зургийн макет (1° өргөрөг ≈ 0.6 дм): бүс бүр сонгосон үзүүлэлтийнхээ хэмжээгээр өргөгдөнө, аймгийн төвүүд — цагаан цэг", "Суурь өгөгдөл ≈ 2023–2024 он (ҮСХ): хүн ам (мян), БНБ (трлн ₮), салбарын бүтэц", "Бүс хоорондын замын зай (км), дундаж хурд — аялах хугацааны матриц", "Шилжилтийн урсгалын нум (цэвэр урсгал, мян хүн/жил)"],
    theory: "<p><b>Замын хувилбарууд</b>: баруун бүсийн босоо тэнхлэг ба Мянганы зам (Ховд–Улиастай–Хархорин); төмөр зам Тавантолгой–Зүүнбаян, Хөөт–Чойбалсан, Эрдэнэт–Овоот; хэвтээ тэнхлэг — бүсийн төвүүдийг Улаанбаатарыг тойрч холбоно. <b>Шилжилт</b> — үйлдвэрлэлээр хязгаарласан таталцлын загвар (Вилсон): T<sub>ij</sub> = O<sub>i</sub>·A<sub>j</sub>·t<sub>ij</sub><sup>−γ</sup> / Σ<sub>k≠i</sub>A<sub>k</sub>t<sub>ik</sub><sup>−γ</sup>; гарах урсгал O<sub>i</sub> = m<sub>i</sub>P<sub>i</sub>·√(ȳ/y<sub>i</sub>), татах хүч A<sub>j</sub> = P<sub>j</sub><sup>0.6</sup>·y<sub>j</sub><sup>1.2</sup>·Q<sub>j</sub> (Q — үйлчилгээний чанар). Уул уурхай ажлын байр бага бий болгодог тул y-д уул уурхайн БНБ-ийг 30 %-иар тооцно.</p>" +
      "<p><b>БНБ</b>: салбар s-ийн өсөлт G<sub>s</sub>(t+1) = G<sub>s</sub>(1 + g<sub>s</sub> + b<sub>i</sub>) + I<sub>is</sub>/ICOR<sub>s</sub> (ICOR: уул уурхай 4.0, ХАА 5.0, аялал жуулчлал 4.5, дэд бүтэц 8.0; бусад салбарын (үйлчилгээ, боловсруулах) өсөлт g = 1.2 % + 1.0 %·ln(P/300 мян) — агломерацийн үр нөлөө). Хөрөнгө оруулалтыг бүсүүдэд бодлогын суурь жин (БНБ, хүн ам, эсвэл ȳ/y<sub>i</sub>-ээр жигнэсэн хүн ам) × салбарын байршлын тохиромжоор хуваарилна. Хүртээмжийн нөлөө b<sub>i</sub> = 0.03·ln(MP<sub>i</sub>/MP<sub>i0</sub>), зах зээлийн потенциал MP<sub>i</sub> = ΣG<sub>j,0</sub>/t<sub>ij</sub> (зөвхөн аялах хугацааны өөрчлөлтийг тусгана). Дэд бүтцийн хуримтлагдсан хөрөнгө оруулалт замын хурдыг 30 % хүртэл нэмнэ.</p>" +
      "<p><b>Хүн ам</b>: P<sub>i</sub>(t+1) = P<sub>i</sub>(1 + n<sub>i</sub>) + ΣT<sub>ji</sub> − O<sub>i</sub>. <b>Тэгш бус байдал</b>: хүн амаар жигнэсэн Жини G = ΣΣp<sub>i</sub>p<sub>j</sub>|y<sub>i</sub> − y<sub>j</sub>| / 2ȳ; Тейлийн индекс T = Σs<sub>i</sub>·ln(s<sub>i</sub>/p<sub>i</sub>) (s — БНБ-ийн, p — хүн амын хувь).</p>",
    safety: "Загвар нь сургалтын хялбаршуулсан хувилбар: бодит хөрөнгө оруулалтын шийдвэрт ҮСХ-ны бүсийн статистик, байгаль орчны нөлөөллийн үнэлгээ, усны нөөцийн (говийн бүс) хязгаарлалт, уул уурхайн бүтээгдэхүүний үнийн эрсдэлийг заавал тусгана. Улаанбаатарын төвлөрөл агаарын бохирдол, түгжрэл, газар хөдлөлтийн (8 балл) эрсдэлийг өсгөдгийг анхаарна.",
    steps: ["Суурь (2024) төлөвийг ажиглах: хүн ам, БНБ-ийг өндрөөр харьцуулах", "Салбарын хөрөнгө оруулалтын бүтэц ба орон зайн бодлогыг сонгох", "Авто/төмөр замын шинэ холболтыг сонгож шилжилтийн нумыг харьцуулах", "«Тоглуулах» дарж 10–20 жилийн таамаг, Жини ба Тейлийг ажиглах", "Бүс дээр товшиж дэлгэрэнгүй үзүүлэлтийг унших", "Хувилбаруудыг хүснэгтэд бүртгэж, төвлөрлийг бууруулах бодлогыг үндэслэх"],
    params: [
      { k: "hor", n: "Таамгийн хугацаа", opts: [["10", "10 жил (2034)"], ["15", "15 жил (2039)"], ["20", "20 жил (2044)"]], v: "20" },
      { k: "yr", n: "Харах жил (2024 + n)", u: "жил", min: 0, max: 20, step: 1, v: 0 },
      { k: "inv", n: "Жилийн хөрөнгө оруулалт", u: "трлн ₮", min: 2, max: 24, step: 1, v: 8 },
      { k: "mi", n: "Уул уурхай (хувь)", u: "%", min: 0, max: 100, step: 5, v: 40 },
      { k: "ag", n: "Хөдөө аж ахуй (хувь)", u: "%", min: 0, max: 100, step: 5, v: 15 },
      { k: "to", n: "Аялал жуулчлал (хувь)", u: "%", min: 0, max: 100, step: 5, v: 10 },
      { k: "inf", n: "Дэд бүтэц (хувь)", u: "%", min: 0, max: 100, step: 5, v: 35 },
      { k: "pol", n: "Орон зайн бодлого", opts: [["center", "Улаанбаатарт төвлөрүүлэх"], ["mkt", "Зах зээлийн (БНБ-тэй пропорциональ)"], ["pop", "Хүн амтай пропорциональ"], ["reg", "Хоцрогдсон бүсийг тэргүүлэх"]], v: "mkt" },
      { k: "road", n: "Шинэ холболт", opts: Object.entries(ROADS).map(([k, r]) => [k, r.n]), v: "now" },
      { k: "gam", n: "Зайн эсэргүүцэл γ", min: 0.8, max: 2.6, step: 0.1, v: 1.6 },
      { k: "hm", n: "Өндрөөр харуулах", opts: [["pop", "Хүн ам"], ["grp", "БНБ"], ["gpc", "Нэг хүнд ногдох БНБ"], ["dens", "Хүн амын нягтрал (лог)"]], v: "pop" },
      { k: "ch", n: "График", opts: [["pop", "Хүн ам (бүсээр)"], ["grp", "БНБ (бүсээр)"], ["ineq", "Жини, Тейл, УБ-ын хувь"]], v: "pop" },
    ],
    actions: [{ k: "play", n: "Тоглуулах", icon: "play", pri: true }, { k: "end", n: "Эцсийн он", icon: "timer" }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }],
    chart: { x: "Он", y: "Хүн ам, мян", series: RG.map((r) => ({ n: r.n, c: r.c })), xr: [2024, 2044] },
    cols: ["Хувилбар", "Он", "УБ, мян", "УБ, %", "Бүс нутаг, мян", "БНБ, трлн ₮", "Жини", "Тейл", "УБ шилжилт, мян/жил"],
    view: { pos: [0, 10.6, 13.4], target: [0, 0.4, 0.45] },
    reset() { st.y = +X.p.yr; st.run = false; st.chartK = ""; X.act("play", { n: "Тоглуулах", icon: "play", on: false }); drawMap(); refresh(true); },
    onParam(k, v) {
      if (k === "yr") { st.y = clamp(+v, 0, +X.p.hor); st.dirtyY = true; X.step(3); return; }
      if (k === "hm") { X.step(0); st.dirtyY = true; return; }
      if (k === "ch") { st.dirtyY = true; return; }
      if (k === "mi" || k === "ag" || k === "to" || k === "inf" || k === "inv" || k === "pol") X.step(1);
      if (k === "road") X.step(2);
      st.dirty = true;
    },
    onAction(k) {
      if (k === "play") { st.run = !st.run; if (st.run && st.y >= +X.p.hor - 0.01) st.y = 0; X.act("play", { n: st.run ? "Түр зогсоох" : "Тоглуулах", icon: st.run ? "pause" : "play", on: st.run }); X.step(3); }
      else if (k === "end") { st.run = false; X.act("play", { n: "Тоглуулах", icon: "play", on: false }); st.y = +X.p.hor; X.setParam("yr", st.y); st.dirtyY = true; X.step(3); }
      else if (k === "rec") { const d = st.proj[Math.round(clamp(st.y, 0, st.proj.length - 1))], sh = norm4().map((v) => Math.round(v * 100));
        X.row([`${{ center: "Төвлөрсөн", mkt: "Зах зээл", pop: "Хүн ам", reg: "Бүс нутаг" }[X.p.pol]} · ${X.p.road} · ${sh.join("/")}`, String(2024 + Math.round(st.y)), String(Math.round(d.P[4])), fx(d.ub, 1), String(Math.round(d.Pt - d.P[4])), fx(d.Gt, 1), fx(d.gini, 3), fx(d.theil, 3), sgn(d.net[4], 1)]); X.step(5); }
    },
    tick(dt) {
      if (st.dirty) { st.dirty = false; st.dirtyY = false; refresh(true); }
      if (st.run) { const y0 = Math.floor(st.y); st.y = Math.min(+X.p.hor, st.y + dt * 1.6); applyYear();
        if (Math.floor(st.y) !== y0) { X.setParam("yr", Math.floor(st.y)); st.dirtyY = true; }
        if (st.y >= +X.p.hor) { st.run = false; st.dirtyY = true; X.act("play", { n: "Дахин тоглуулах", icon: "play", on: false }); } }
      if (st.dirtyY) { st.dirtyY = false; refresh(false); }
      // бөөмс нумын дагуу
      for (let n = 0; n < NPART; n++) { const k = pPair[n]; if (k < 0) { parts.setMatrixAt(n, ZERO); continue; }
        const ar = arcs[k]; pT[n] = (pT[n] + dt * 0.28) % 1; const u = pT[n], a1 = (1 - u) * (1 - u), b1 = 2 * (1 - u) * u, c1 = u * u;
        m4.makeTranslation(a1 * ar.A[0] + b1 * ar.C[0] + c1 * ar.B[0], a1 * ar.A[1] + b1 * ar.C[1] + c1 * ar.B[1], a1 * ar.A[2] + b1 * ar.C[2] + c1 * ar.B[2]); parts.setMatrixAt(n, m4); }
      parts.instanceMatrix.needsUpdate = true;
    },
    read() {
      const pr = st.proj; if (!pr) return []; const { a, b, f } = at(st.y), i = st.sel, R = RG[i], P = lerp(a.P[i], b.P[i], f), G = lerp(a.G[i], b.G[i], f), d = a;
      return [["Он", String(2024 + Math.round(st.y))], ["Нийт хүн ам", sp(lerp(a.Pt, b.Pt, f)), "мян"], ["Нийт БНБ", fx(lerp(a.Gt, b.Gt, f), 1), "трлн ₮"], ["УБ-ын хувь", fx(lerp(a.ub, b.ub, f), 1), "%"],
        ["Жини / Тейл", `${fx(lerp(a.gini, b.gini, f), 3)} / ${fx(lerp(a.theil, b.theil, f), 3)}`],
        [`${R.n}: хүн ам`, sp(P), "мян"], [`${R.n}: БНБ`, `${fx(G, 2)} (${fx(G / P * 1000, 1)} сая ₮/хүн)`, "трлн ₮"], [`${R.n}: цэвэр шилжилт`, sgn(d.net[i], 2), "мян/жил"],
        [`${R.n}: хөрөнгө оруулалт`, fx(d.inv[i] ?? (pr[Math.max(0, pr.length - 2)].inv[i] || 0), 2), "трлн ₮/жил"], [`${R.n} → УБ аялах хугацаа`, i === 4 ? "—" : fx(d.t[i][4], 1), "цаг"],
        ...PAIRS.map(([p, q]) => [p, q, d.F[p][q] - d.F[q][p]]).sort((u, v) => Math.abs(v[2]) - Math.abs(u[2])).slice(0, 3).map(([p, q, f]) => [`Цэвэр урсгал ${RG[f >= 0 ? p : q].n} → ${RG[f >= 0 ? q : p].n}`, fx(Math.abs(f), 1), "мян/жил"])];
    },
    busy: () => st.run,
    snap: () => ({ y: +st.y.toFixed(2), run: st.run, sel: st.sel }),
    load(s) { if (!s) return; st.y = clamp(+s.y || 0, 0, +X.p.hor); st.run = !!s.run; st.sel = clamp(s.sel | 0, 0, 4); X.act("play", { n: st.run ? "Түр зогсоох" : "Тоглуулах", icon: st.run ? "pause" : "play", on: st.run }); st.dirtyY = true; },
  };
  return inst;
};

/* ======================= pop — Улаанбаатарын хүн амын когорт таамаг ======================= */
MODES.pop = (X) => {
  const T = X.T, NA = 18, Y0 = 2025, NS = 6; // 5 насны 18 бүлэг (0–4 … 85+), 2025…2050 (6 цэг)
  const AGES = Array.from({ length: NA }, (_, a) => a < NA - 1 ? `${a * 5}–${a * 5 + 4}` : "85+");
  const SH = [9.5, 10, 8.6, 7, 6.6, 7.5, 8.6, 8.4, 7.2, 6.3, 5.5, 4.6, 3.6, 2.6, 1.6, 0.9, 0.5, 0.3], SHT = SH.reduce((a, b) => a + b, 0);
  const MSH = [0.512, 0.512, 0.51, 0.5, 0.49, 0.49, 0.49, 0.485, 0.48, 0.47, 0.46, 0.45, 0.44, 0.42, 0.4, 0.37, 0.34, 0.3];
  const P2025 = 1730; // мян хүн
  const FERT = [0, 0, 0, 0.05, 0.22, 0.28, 0.24, 0.15, 0.05, 0.01, 0, 0, 0, 0, 0, 0, 0, 0]; // насны бүлгийн төрөлтийн бүтэц (Σ = 1)
  const MIG = [0.07, 0.05, 0.04, 0.14, 0.22, 0.17, 0.11, 0.07, 0.05, 0.03, 0.02, 0.015, 0.01, 0.006, 0.004, 0.002, 0.002, 0.001];
  const MIGT = MIG.reduce((a, b) => a + b, 0);

  /* ---- амьдралын хүснэгт (Гомпертц–Мейкхам + нялхсын ба залуу эрэгтэйн нэмэгдэл), e0-д тааруулна ---- */
  function life(male, e0) {
    const mu = (x) => (male ? 0.0012 : 0.0004) + 0.012 * Math.exp(-1.5 * x) + (male ? 0.0018 * Math.exp(-(((x - 28) / 11) ** 2)) : 0) + 0.00003 * Math.exp(0.092 * x);
    const Lx = new Float64Array(111);
    const run = (k) => { let l = 1, e = 0; for (let x = 0; x <= 110; x++) { const l1 = l * Math.exp(-k * mu(x + 0.5)); Lx[x] = (l + l1) / 2; e += Lx[x]; l = l1; } return e; };
    let lo = 0.02, hi = 40; for (let it = 0; it < 50; it++) { const m = Math.sqrt(lo * hi); if (run(m) > e0) lo = m; else hi = m; }
    const e = run(Math.sqrt(lo * hi)), L5 = new Float64Array(NA), Tx = (x) => { let s = 0; for (let y = x; y <= 110; y++) s += Lx[y]; return s; };
    for (let a = 0; a < NA - 1; a++) for (let x = a * 5; x < a * 5 + 5; x++) L5[a] += Lx[x];
    const S = new Float64Array(NA); for (let a = 0; a < NA - 2; a++) S[a] = L5[a + 1] / L5[a];
    return { S, open: Tx(90) / Tx(80), Sb: L5[0] / 5, e0: e };
  }
  function project() {
    const tfr0 = +X.p.tfr, tfr1 = +X.p.tfr50, e0f = +X.p.e0, e0m = e0f - +X.p.gap, M = +X.p.mig;
    const LF = life(false, e0f), LM = life(true, e0m);
    let P = [SH.map((s, a) => P2025 * s / SHT * MSH[a]), SH.map((s, a) => P2025 * s / SHT * (1 - MSH[a]))]; // [эр, эм]
    const out = [];
    for (let k = 0; k < NS; k++) {
      out.push(stats(P, k, lerp(tfr0, tfr1, k / (NS - 1))));
      if (k === NS - 1) break;
      const tf = lerp(tfr0, tfr1, (k + 0.5) / (NS - 1)), N = [new Array(NA).fill(0), new Array(NA).fill(0)];
      [LM, LF].forEach((L, s) => { for (let a = 0; a < NA - 2; a++) N[s][a + 1] = P[s][a] * L.S[a]; N[s][NA - 1] = (P[s][NA - 2] + P[s][NA - 1]) * L.open; });
      let B = 0; for (let a = 3; a <= 9; a++) B += 5 * (tf * FERT[a] / 5) * (P[1][a] + N[1][a]) / 2;
      N[0][0] = B * 1.05 / 2.05 * LM.Sb; N[1][0] = B / 2.05 * LF.Sb;
      for (let a = 0; a < NA; a++) { N[0][a] = Math.max(0, N[0][a] + 5 * M * MIG[a] / MIGT * 0.47); N[1][a] = Math.max(0, N[1][a] + 5 * M * MIG[a] / MIGT * 0.53); }
      out[k].births = B / 5; P = N;
    }
    out[NS - 1].births = out[NS - 2].births;
    return { out, e0m: LM.e0, e0f: LF.e0 };
  }
  function stats(P, k, tfr) {
    const tot = (a) => P[0][a] + P[1][a], Pt = P[0].reduce((s, v) => s + v, 0) + P[1].reduce((s, v) => s + v, 0);
    let ch = 0, wk = 0, old = 0; for (let a = 0; a < NA; a++) { if (a < 3) ch += tot(a); else if (a < 13) wk += tot(a); else old += tot(a); }
    let acc = 0, med = 0; for (let a = 0; a < NA; a++) { const v = tot(a); if (acc + v >= Pt / 2) { med = a * 5 + 5 * (Pt / 2 - acc) / Math.max(1e-9, v); break; } acc += v; }
    const pupils = 0.97 * (0.8 * tot(1) + tot(2) + 0.6 * tot(3)) * 1000, kg = 0.75 * (0.6 * tot(0) + 0.2 * tot(1)) * 1000;
    return { P: [P[0].slice(), P[1].slice()], Pt, ch, wk, old, dr: (ch + old) / wk * 100, cdr: ch / wk * 100, odr: old / wk * 100, med, pupils, kg, tfr, year: Y0 + k * 5 };
  }

  /* ---- 3D: насны пирамид ---- */
  const PXC = -3.55, RH = 0.2, PY = 0.3, KW = 2.4 / 100; // 100 мян хүн → 2.4 дм
  X.add(X.rbox(6.6, 0.08, 1.9, 0.04, "#334155", { r: 0.6 }), PXC, 0, 0);
  const [rcv, rc] = canvas(1024, 160), rtex = ctex(X, rcv);
  { rc.fillStyle = "#f8fafc"; rc.fillRect(0, 0, 1024, 160); const k = 1024 / 6.4, x0 = 512; rc.strokeStyle = "#334155";
    for (let v = -120; v <= 120; v += 20) { const x = x0 + v * KW * k; line(rc, x, 0, x, v % 40 === 0 ? 46 : 28, 3, "#334155"); if (v % 40 === 0) txt(rc, String(Math.abs(v)), x, 76, { f: F(30, 800), a: "center", c: "#0f172a" }); }
    txt(rc, "мянган хүн", x0, 128, { f: F(28, 700), a: "center", c: "#475569" }); txt(rc, "Эрэгтэй", 70, 128, { f: F(30, 800), c: "#1d4ed8" }); txt(rc, "Эмэгтэй", 954, 128, { f: F(30, 800), a: "right", c: "#be185d" }); }
  const ruler = new T.Mesh(new T.PlaneGeometry(6.4, 1.0), new T.MeshStandardMaterial({ map: rtex, roughness: 0.8 })); ruler.rotation.x = -Math.PI / 2; ruler.position.set(PXC, 0.082, 0.45); X.g.add(ruler);
  // төв тэнхлэг — насны бүлгийн бичигтэй
  const [acv, ac] = canvas(128, 1024), atex = ctex(X, acv); ac.fillStyle = "#1e293b"; ac.fillRect(0, 0, 128, 1024);
  for (let a = 0; a < NA; a++) { const y = 1024 - (a + 0.5) * (1024 / NA); txt(ac, AGES[a], 64, y, { f: F(30, 800), a: "center", c: a >= 1 && a <= 3 ? "#fde047" : "#e2e8f0" }); }
  const axH = NA * RH, axM = own(X, "#1e293b", { r: 0.5 }), axF = new T.MeshStandardMaterial({ map: atex, roughness: 0.6 });
  const axG = new T.BoxGeometry(0.5, axH, 0.5); axG.translate(0, axH / 2, 0);
  X.add(new T.Mesh(axG, [axM, axM, axM, axM, axF, axM]), PXC, PY - 0.22 + 0.0, 0);
  const gR = new T.BoxGeometry(1, RH * 0.82, 0.46); gR.translate(0.5, RH * 0.41, 0); const gL = new T.BoxGeometry(1, RH * 0.82, 0.46); gL.translate(-0.5, RH * 0.41, 0);
  const mM = own(X, "#60a5fa", { r: 0.45 }), mF = own(X, "#f472b6", { r: 0.45 }), mMs = own(X, "#1d4ed8", { r: 0.45 }), mFs = own(X, "#be185d", { r: 0.45 });
  const ghostM = own(X, "#94a3b8", { op: 0.28, r: 0.6 }), ghostF = own(X, "#94a3b8", { op: 0.28, r: 0.6 });
  const bars = [[], []], ghosts = [[], []];
  for (let a = 0; a < NA; a++) { const y = PY - 0.22 + a * RH + RH * 0.09, sch = a >= 1 && a <= 3;
    const bm = new T.Mesh(gL, sch ? mMs : mM), bf = new T.Mesh(gR, sch ? mFs : mF); bm.position.set(PXC - 0.26, y, 0.05); bf.position.set(PXC + 0.26, y, 0.05); X.g.add(bm, bf); bars[0].push(bm); bars[1].push(bf);
    X.tag(bm, `Эрэгтэй ${AGES[a]} нас`); X.tag(bf, `Эмэгтэй ${AGES[a]} нас`);
    const hm = new T.Mesh(gL, ghostM), hf = new T.Mesh(gR, ghostF); hm.position.set(PXC - 0.26, y, -0.42); hf.position.set(PXC + 0.26, y, -0.42); hm.scale.set(1, 1, 0.6); hf.scale.set(1, 1, 0.6); X.g.add(hm, hf); ghosts[0].push(hm); ghosts[1].push(hf); }
  const band = new T.Mesh(new T.BoxGeometry(6.2, 3 * RH, 0.02), own(X, "#fde047", { op: 0.18 })); band.position.set(PXC, PY - 0.22 + 2.5 * RH, -0.75); X.g.add(band);
  const bandL = X.label("Сургуулийн нас (6–17)", [PXC + 2.75, PY - 0.22 + 2.5 * RH, -0.7]);
  const yA = new T.Object3D(); yA.position.set(PXC, PY + axH + 0.15, 0); X.g.add(yA); const yL = X.label("", yA);

  /* ---- 3D: Кларкийн нягтралын гадаргуу ---- */
  const CX = 4.25, RD = 2.75, RKM = 30, KM = RD / RKM, HS = 2.2 / 12000, NRr = 26, NAa = 56;
  const [dcv, dc] = canvas(512, 512), dtex = ctex(X, dcv);
  { dc.fillStyle = "#e7e5e4"; dc.fillRect(0, 0, 512, 512); const c0 = 256, k = 256 / RKM; dc.fillStyle = "#d6d3d1"; dc.beginPath(); dc.arc(c0, c0, 255, 0, TAU); dc.fill();
    dc.strokeStyle = "#3b82c4"; dc.lineWidth = 7; dc.beginPath(); dc.moveTo(0, 300); dc.bezierCurveTo(150, 280, 300, 330, 512, 290); dc.stroke(); // Туул гол
    for (let r = 5; r <= 30; r += 5) { dc.strokeStyle = "#57534e"; dc.lineWidth = 2; dc.setLineDash([8, 6]); dc.beginPath(); dc.arc(c0, c0, r * k, 0, TAU); dc.stroke(); dc.setLineDash([]); txt(dc, `${r} км`, c0 + r * k * 0.707 + 4, c0 - r * k * 0.707, { f: F(18, 800), c: "#292524", halo: "#e7e5e4" }); } }
  const disc = new T.Mesh(new T.CircleGeometry(RD, 64), new T.MeshStandardMaterial({ map: dtex, roughness: 0.9 })); disc.rotation.x = -Math.PI / 2; disc.position.set(CX, 0.085, 0); X.g.add(disc);
  X.add(X.cyl(RD + 0.08, RD + 0.1, 0.08, "#44403c", { seg: 64 }), CX, 0, 0);
  // туйлын тор: төв + NRr цагираг × NAa
  const nv = 1 + NRr * NAa, sPos = new Float32Array(nv * 3), sCol = new Float32Array(nv * 3), idx = [];
  for (let r = 0; r < NRr; r++) for (let a = 0; a < NAa; a++) { const i = 1 + r * NAa + a, j = 1 + r * NAa + (a + 1) % NAa;
    if (r === 0) idx.push(0, j, i); else { const pi = i - NAa, pj = j - NAa; idx.push(pi, pj, j, pi, j, i); } }
  const sGeo = new T.BufferGeometry(); sGeo.setAttribute("position", new T.BufferAttribute(sPos, 3)); sGeo.setAttribute("color", new T.BufferAttribute(sCol, 3)); sGeo.setIndex(idx);
  const surf = new T.Mesh(sGeo, own(X, "#ffffff", { vc: true, r: 0.55, side: true })); surf.position.set(CX, 0.09, 0); X.g.add(surf);
  const wire = new T.Mesh(sGeo, new T.MeshBasicMaterial({ color: X.col("#0f172a"), wireframe: true, transparent: true, opacity: 0.12, toneMapped: false })); wire.position.copy(surf.position); X.g.add(wire);
  X.tag(surf, "Кларкийн загвар ρ(r) = ρ0·e^(−b·r) — хотын төвөөс зайгаар хүн амын нягтрал буурна");
  // босоо масштаб
  const pole = X.cyl(0.025, 0.025, 15000 * HS + 0.1, "#334155", { m: 0.5 }); X.add(pole, CX + RD + 0.25, 0.08, -0.6);
  [5000, 10000, 15000].forEach((v) => { X.add(X.box(0.16, 0.02, 0.02, "#334155"), CX + RD + 0.25, 0.09 + v * HS, -0.6); const t = X.text(`${v / 1000}k`, { w: 0.42, size: 44, color: "#0f172a", bg: "#ffffffdd" }); t.position.set(CX + RD + 0.55, 0.09 + v * HS, -0.6); X.g.add(t); });
  const pT = X.text("хүн/км²", { w: 0.7, size: 42, color: "#334155", bg: "#ffffffdd" }); pT.position.set(CX + RD + 0.3, 0.2 + 15000 * HS + 0.15, -0.6); X.g.add(pT);
  const cA = new T.Object3D(); cA.position.set(CX, 2.9, 0); X.g.add(cA); const cL = X.label("", cA);

  const st = { pr: null, y: 0, run: false, dirty: true, dirtyY: true, chartK: "", e0m: 0, e0f: 0 };
  const clark = (Pt) => { // Pt мян хүн → {rho0, b, sat}
    const P = Pt * 1000, f = X.p.form, b0 = +X.p.b, P0 = st.pr.out[0].Pt * 1000;
    if (f === "sprawl") { const rho0 = P0 * b0 * b0 / TAU; return { rho0, b: Math.sqrt(TAU * rho0 / P), sat: 0, bs: 0.5 }; }
    if (f === "sat") { const ps = Math.max(0, 0.6 * (P - P0)), pm = P - ps, bs = 0.5; return { rho0: pm * b0 * b0 / TAU, b: b0, sat: ps * bs * bs / TAU, bs }; }
    return { rho0: P * b0 * b0 / TAU, b: b0, sat: 0, bs: 0.5 };
  };
  const SATX = 20 * Math.cos(-0.6), SATZ = 20 * Math.sin(-0.6) * -1;
  const STOPS = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#f97316", "#dc2626"].map((h) => { const c = X.col(h); return [c.r, c.g, c.b]; });
  function surfUpd(Pt) {
    const c = clark(Pt);
    for (let i = 0; i < nv; i++) {
      let x = 0, z = 0; if (i > 0) { const r = Math.floor((i - 1) / NAa), a = (i - 1) % NAa, rk = (r + 1) / NRr * RKM; x = Math.cos(a / NAa * TAU) * rk; z = Math.sin(a / NAa * TAU) * rk; }
      const rho = c.rho0 * Math.exp(-c.b * Math.hypot(x, z)) + c.sat * Math.exp(-c.bs * Math.hypot(x - SATX, z - SATZ));
      sPos[i * 3] = x * KM; sPos[i * 3 + 1] = Math.min(3.2, rho * HS); sPos[i * 3 + 2] = z * KM;
      const t = clamp(rho / 14000, 0, 1) * (STOPS.length - 1), q = Math.min(STOPS.length - 2, Math.floor(t)), u = t - q, A = STOPS[q], B = STOPS[q + 1];
      sCol[i * 3] = A[0] + (B[0] - A[0]) * u; sCol[i * 3 + 1] = A[1] + (B[1] - A[1]) * u; sCol[i * 3 + 2] = A[2] + (B[2] - A[2]) * u;
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.attributes.color.needsUpdate = true; sGeo.computeVertexNormals(); sGeo.computeBoundingSphere();
    const r90 = 3.89 / c.b; cL.set(`ρ0 = ${sp(c.rho0)} хүн/км² · b = ${fx(c.b, 3)} км⁻¹ · r90 = ${fx(r90, 1)} км`);
    return { ...c, r90 };
  }
  const interp = (yv) => { const o = st.pr.out, a = clamp(Math.floor(yv / 5), 0, NS - 1), b = Math.min(NS - 1, a + 1), f = clamp(yv / 5 - a, 0, 1); return { a: o[a], b: o[b], f }; };
  function applyYear() {
    const { a, b, f } = interp(st.y), o0 = st.pr.out[0];
    for (let s = 0; s < 2; s++) for (let k = 0; k < NA; k++) { bars[s][k].scale.x = Math.max(0.001, lerp(a.P[s][k], b.P[s][k], f) * KW); ghosts[s][k].scale.x = Math.max(0.001, o0.P[s][k] * KW); }
    const Pt = lerp(a.Pt, b.Pt, f); yL.set(`${Math.round(Y0 + st.y)} он · ${sp(Pt)} мян хүн (саарал — 2025)`);
    st.cl = surfUpd(Pt);
  }
  function chartUpd() {
    const k = X.p.ch, o = st.pr.out;
    if (st.chartK !== k) { st.chartK = k;
      if (k === "pop") X.chartCfg({ x: "Он", y: "Хүн ам, мян", xr: [2025, 2050], yr: undefined, series: [{ n: "Нийт", c: "#0f172a" }, { n: "0–14", c: "#16a34a" }, { n: "15–64", c: "#2563eb" }, { n: "65+", c: "#dc2626" }] });
      else if (k === "dep") X.chartCfg({ x: "Он", y: "Ачааллын харьцаа, %", xr: [2025, 2050], yr: [0, 80], series: [{ n: "Нийт", c: "#0f172a" }, { n: "Хүүхэд", c: "#16a34a" }, { n: "Ахмад", c: "#dc2626" }] });
      else if (k === "sch") X.chartCfg({ x: "Он", y: "Байгууламжийн тоо", xr: [2025, 2050], yr: [0, undefined], series: [{ n: "ЕБС хэрэгцээ", c: "#2563eb" }, { n: "Цэцэрлэг /10", c: "#f59e0b" }] });
      else X.chartCfg({ x: "Төвөөс зай r, км", y: "Нягтрал ρ, хүн/км²", xr: [0, 30], yr: [0, undefined], series: [{ n: "2025", c: "#94a3b8" }, { n: "Сонгосон он", c: "#dc2626" }] });
    }
    X.chartCfg({ lines: k === "clark" ? [] : [{ x: Y0 + st.y, n: String(Math.round(Y0 + st.y)), c: "#0891b2" }] });
    if (k === "pop") { X.plotSet(0, o.map((d) => [d.year, +d.Pt.toFixed(0)])); X.plotSet(1, o.map((d) => [d.year, +d.ch.toFixed(0)])); X.plotSet(2, o.map((d) => [d.year, +d.wk.toFixed(0)])); X.plotSet(3, o.map((d) => [d.year, +d.old.toFixed(0)])); }
    else if (k === "dep") { X.plotSet(0, o.map((d) => [d.year, +d.dr.toFixed(1)])); X.plotSet(1, o.map((d) => [d.year, +d.cdr.toFixed(1)])); X.plotSet(2, o.map((d) => [d.year, +d.odr.toFixed(1)])); }
    else if (k === "sch") { const cap = schCap(); X.plotSet(0, o.map((d) => [d.year, Math.ceil(d.pupils / cap)])); X.plotSet(1, o.map((d) => [d.year, +(Math.ceil(d.kg / 150) / 10).toFixed(1)])); }
    else { const c0 = clark(o[0].Pt), c1 = st.cl || c0, prof = (c) => Array.from({ length: 31 }, (_, r) => [r, Math.round(c.rho0 * Math.exp(-c.b * r) + c.sat * Math.exp(-c.bs * Math.abs(r - 20)))]); X.plotSet(0, prof(c0)); X.plotSet(1, prof(c1)); }
  }
  const schCap = () => { const [s, n] = String(X.p.sch).split("x").map(Number); return Math.max(1, (s || 960) * (n || 2)); };
  function conclude() {
    const o = st.pr.out, d0 = o[0], { a, b, f } = interp(st.y), cap = schCap(), d = f < 0.5 ? a : b;
    const n0 = Math.ceil(d0.pupils / cap), n1 = Math.ceil(d.pupils / cap), k0 = Math.ceil(d0.kg / 150), k1 = Math.ceil(d.kg / 150);
    X.result(`<b>${d.year} он:</b> хүн ам <b>${sp(d.Pt)}</b> мян (2025-аас ${sgn((d.Pt / d0.Pt - 1) * 100, 1)} %), голч нас <b>${fx(d.med, 1)}</b>, ачааллын харьцаа <b>${fx(d.dr, 1)} %</b> (хүүхэд ${fx(d.cdr, 1)}, ахмад ${fx(d.odr, 1)}). ` +
      `Сургуулийн насны хүүхэд <b>${sp(d.pupils)}</b> → <b>${n1}</b> ЕБС (${sgn(n1 - n0, 0)}), цэцэрлэг <b>${k1}</b> (${sgn(k1 - k0, 0)}). ` +
      (d.odr > 20 ? "⚠️ Хөгшрөлт хурдсаж, тэтгэвэр, эрүүл мэндийн ачаалал өснө." : d.cdr > 40 ? "Хүүхдийн ачаалал өндөр — сургууль, цэцэрлэгийн хүрэлцээ гол асуудал." : "Хөдөлмөрийн насныхны жин өндөр — «демографийн ногдол ашиг»-ийн үе."));
  }
  function refresh(full) {
    if (full) { const r = project(); st.pr = r; st.e0m = r.e0m; st.e0f = r.e0f; }
    applyYear(); chartUpd(); conclude();
  }

  const inst = {
    title: "Хүн амын таамаг: Улаанбаатарын когорт-бүрэлдэхүүний загвар 2025→2050",
    goal: "Улаанбаатарын хүн амыг 5 насны 18 бүлэг × хүйсээр <b>когорт-бүрэлдэхүүний аргаар</b> 2050 он хүртэл таамаглаж, төрөлт (TFR), дундаж наслалт, цэвэр шилжилтийн нөлөөгөөр <b>насны пирамид, ачааллын харьцаа, сургууль ба цэцэрлэгийн хэрэгцээ</b> хэрхэн өөрчлөгдөхийг, хүн амын орон зайн тархалтыг <b>Кларкийн нягтралын загвар</b>-аар шинжлэх.",
    kit: ["3D насны пирамид (эрэгтэй — цэнхэр, эмэгтэй — ягаан; саарал — 2025 оны суурь)", "Суурь хүн ам 2025: 1 730 мян (насны бүтэц ≈ ҮСХ)", "Амьдралын хүснэгт: Гомпертц–Мейкхамын эрсдэлийн функц, e0-д тааруулсан", "Кларкийн нягтралын гадаргуу (радиус 30 км, Туул гол)", "Сургууль, цэцэрлэгийн хүчин чадлын норм"],
    theory: "<p><b>Когорт-бүрэлдэхүүний арга</b> (5 жилийн алхам): P<sub>a+1</sub>(t+5) = P<sub>a</sub>(t)·S<sub>a</sub> + M<sub>a</sub>; S<sub>a</sub> = <sub>5</sub>L<sub>a+5</sub>/<sub>5</sub>L<sub>a</sub>; нээлттэй бүлэг P<sub>85+</sub>(t+5) = (P<sub>80–84</sub> + P<sub>85+</sub>)·T<sub>90</sub>/T<sub>80</sub>. Нас баралтын эрчим μ(x) = A + a<sub>0</sub>e<sup>−1.5x</sup> + B·e<sup>0.092x</sup> (+ залуу эрэгтэйн осол гэмтлийн «бөгтөр»), коэффициентыг e<sub>0</sub>-д тааруулна.</p>" +
      "<p><b>Төрөлт</b>: B = 5·Σf<sub>a</sub>·(F<sub>a</sub>(t) + F<sub>a</sub>(t+5))/2, f<sub>a</sub> = TFR·φ<sub>a</sub>/5 (φ — насны бүтэц, оргил 25–29); хүйсийн харьцаа 105:100; 0–4 насанд <sub>5</sub>L<sub>0</sub>/5l<sub>0</sub>-ээр амьдарна. Шилжилтийн насны бүтэц (Рожерс–Кастро) — 20–24 насанд оргилтой.</p>" +
      "<p><b>Ачааллын харьцаа</b> DR = (P<sub>0–14</sub> + P<sub>65+</sub>)/P<sub>15–64</sub>·100 %. <b>Сургууль</b>: сурагч = 0.97·P<sub>6–17</sub>, ЕБС = ⌈сурагч / (суудал × ээлж)⌉; цэцэрлэг = 0.75·P<sub>2–5</sub>/150.</p>" +
      "<p><b>Кларкийн загвар</b> ρ(r) = ρ<sub>0</sub>·e<sup>−br</sup>, нийт хүн ам P = 2πρ<sub>0</sub>/b², 90 % нь r<sub>90</sub> = 3.89/b радиуст амьдарна. Тэлэлтийн хувилбарт ρ<sub>0</sub> тогтмол, b = √(2πρ<sub>0</sub>/P) буурна; дагуул хотод өсөлтийн 60 % шинэ төвд (20 км) төвлөрнө.</p>",
    safety: "Таамаг нь «хэрвээ … бол» хувилбар: төрөлт, шилжилтийн бодлого (Нийслэлд шилжин суурьших түр хязгаарлалт г.м) өөрчлөгдөхөд үр дүн мэдэгдэхүйц өөрчлөгдөнө. Хотын төлөвлөлтөд ашиглахдаа ҮСХ-ны албан ёсны таамаг, хороо, дүүргийн бүртгэлтэй тулгаж, интервал таамаг (бага/дунд/өндөр хувилбар) гаргана.",
    steps: ["2025 оны насны пирамид ба нягтралын гадаргууг ажиглах", "TFR, дундаж наслалт, цэвэр шилжилтийг тохируулах", "«Тоглуулах» дарж 2050 он хүртэлх пирамидын өөрчлөлтийг ажиглах", "Ачааллын харьцаа, хүүхэд/ахмадын жинг графикаар харьцуулах", "Сургууль, цэцэрлэгийн хэрэгцээг тооцож нэмэлт барих тоог гаргах", "Тэлэлтийн хувилбар (b тогтмол / тэлэлт / дагуул хот)-ыг харьцуулж бүртгэх"],
    params: [
      { k: "yr", n: "Харах он (2025 + n)", u: "жил", min: 0, max: 25, step: 5, v: 0 },
      { k: "tfr", n: "Төрөлтийн нийлбэр коэффициент 2025 (TFR)", u: "хүүхэд", min: 1.2, max: 3.6, step: 0.1, v: 2.5 },
      { k: "tfr50", n: "TFR 2050 он", u: "хүүхэд", min: 1.2, max: 3.6, step: 0.1, v: 2.1 },
      { k: "e0", n: "Эмэгтэйн дундаж наслалт e0", u: "нас", min: 70, max: 86, step: 0.5, v: 77 },
      { k: "gap", n: "Эрэгтэй–эмэгтэйн зөрүү", u: "жил", min: 4, max: 12, step: 0.5, v: 9.5 },
      { k: "mig", n: "Цэвэр шилжилт", u: "мян/жил", min: -10, max: 40, step: 1, v: 15 },
      { k: "sch", n: "ЕБС-ийн хүчин чадал", opts: [["640x2", "640 суудал × 2 ээлж"], ["960x2", "960 суудал × 2 ээлж"], ["1280x2", "1280 суудал × 2 ээлж"], ["960x1", "960 суудал × 1 ээлж"], ["960x3", "960 суудал × 3 ээлж"]], v: "960x2" },
      { k: "b", n: "Нягтралын градиент b (2025)", u: "км⁻¹", min: 0.1, max: 0.4, step: 0.01, v: 0.18 },
      { k: "form", n: "Орон зайн хувилбар", opts: [["comp", "b тогтмол (нягтруулах)"], ["sprawl", "Тэлэлт (ρ0 тогтмол)"], ["sat", "Дагуул хот (20 км)"]], v: "comp" },
      { k: "ch", n: "График", opts: [["pop", "Хүн ам ба насны бүлэг"], ["dep", "Ачааллын харьцаа"], ["sch", "Сургууль, цэцэрлэгийн хэрэгцээ"], ["clark", "Нягтралын муруй ρ(r)"]], v: "pop" },
    ],
    actions: [{ k: "play", n: "Тоглуулах", icon: "play", pri: true }, { k: "rec", n: "Таамаг бүртгэх", icon: "rec" }],
    chart: { x: "Он", y: "Хүн ам, мян", xr: [2025, 2050], series: [{ n: "Нийт", c: "#0f172a" }, { n: "0–14", c: "#16a34a" }, { n: "15–64", c: "#2563eb" }, { n: "65+", c: "#dc2626" }] },
    cols: ["Он", "TFR", "e0 эм/эр", "Шилжилт", "Хүн ам, мян", "0–14, %", "65+, %", "DR, %", "Сурагч", "ЕБС", "Цэцэрлэг"],
    view: { pos: [0.3, 7.2, 14.2], target: [0.3, 1.4, 0] },
    reset() { st.y = +X.p.yr; st.run = false; st.chartK = ""; X.act("play", { n: "Тоглуулах", icon: "play", on: false }); refresh(true); st.dirty = st.dirtyY = false; },
    onParam(k, v) {
      if (k === "yr") { st.y = clamp(+v, 0, 25); st.dirtyY = true; X.step(2); return; }
      if (k === "ch") { st.dirtyY = true; X.step(3); return; }
      if (k === "b" || k === "form") { st.dirtyY = true; X.step(5); st.chartK = X.p.ch === "clark" ? "" : st.chartK; return; }
      if (k === "sch") { st.dirtyY = true; X.step(4); return; }
      X.step(1); st.dirty = true;
    },
    onAction(k) {
      if (k === "play") { st.run = !st.run; if (st.run && st.y >= 25) st.y = 0; X.act("play", { n: st.run ? "Түр зогсоох" : "Тоглуулах", icon: st.run ? "pause" : "play", on: st.run }); X.step(2); }
      else if (k === "rec") { const { a, b, f } = interp(st.y), d = f < 0.5 ? a : b, cap = schCap();
        X.row([String(d.year), fx(d.tfr, 2), `${fx(st.e0f, 1)}/${fx(st.e0m, 1)}`, sgn(+X.p.mig, 0), String(Math.round(d.Pt)), fx(d.ch / d.Pt * 100, 1), fx(d.old / d.Pt * 100, 1), fx(d.dr, 1), String(Math.round(d.pupils)), String(Math.ceil(d.pupils / cap)), String(Math.ceil(d.kg / 150))]); X.step(4); }
    },
    tick(dt) {
      if (st.dirty) { st.dirty = false; st.dirtyY = false; refresh(true); }
      if (st.run) { const p = Math.floor(st.y / 5); st.y = Math.min(25, st.y + dt * 3.2); if (Math.floor(st.y / 5) !== p) X.setParam("yr", Math.floor(st.y / 5) * 5); st.dirtyY = true;
        if (st.y >= 25) { st.run = false; X.act("play", { n: "Дахин тоглуулах", icon: "play", on: false }); X.step(3); } }
      if (st.dirtyY) { st.dirtyY = false; applyYear(); if (!st.run || Math.abs(st.y - Math.round(st.y / 5) * 5) < 0.06) { chartUpd(); conclude(); } }
    },
    read() {
      if (!st.pr) return []; const { a, b, f } = interp(st.y), d = f < 0.5 ? a : b, Pt = lerp(a.Pt, b.Pt, f), cap = schCap(), c = st.cl || {};
      return [["Он", String(Math.round(Y0 + st.y))], ["Нийт хүн ам", sp(Pt), "мян"], ["Голч нас", fx(lerp(a.med, b.med, f), 1), "нас"], ["Ачааллын харьцаа", fx(lerp(a.dr, b.dr, f), 1), "%"],
        ["Ахмадын ачаалал", fx(lerp(a.odr, b.odr, f), 1), "%"], ["Жилийн төрөлт", sp(d.births), "мян"], ["Сурагч (6–17)", sp(lerp(a.pupils, b.pupils, f)), ""], ["ЕБС хэрэгцээ", String(Math.ceil(lerp(a.pupils, b.pupils, f) / cap)), "ш"],
        ["Цэцэрлэг хэрэгцээ", String(Math.ceil(lerp(a.kg, b.kg, f) / 150)), "ш"], ["e0 эм / эр (хүснэгт)", `${fx(st.e0f, 1)} / ${fx(st.e0m, 1)}`, "нас"], ["ρ0 / b", `${sp(c.rho0)} / ${fx(c.b, 3)}`, "хүн/км² · км⁻¹"], ["r90", fx(c.r90, 1), "км"]];
    },
    busy: () => st.run,
    snap: () => ({ y: +st.y.toFixed(2), run: st.run }),
    load(s) { if (!s) return; st.y = clamp(+s.y || 0, 0, 25); st.run = !!s.run; X.act("play", { n: st.run ? "Түр зогсоох" : "Тоглуулах", icon: st.run ? "pause" : "play", on: st.run }); st.dirtyY = true; },
  };
  return inst;
};

/* ======================= access — 15 минутын хот: гудамжны сүлжээ, Дейкстра ======================= */
MODES.access = (X) => {
  const T = X.T, R = 7, C = 14, N = R * C, MPD = 200, X0 = -6.5, Z0 = -3, BH = 0.12, VZ = 3, FLH = 3 / MPD * VZ;
  const SV = [
    { k: "sch", n: "Сургууль (ЕБС)", s: "Сургууль", c: "#2563eb", max: 10 },
    { k: "cli", n: "Эрүүл мэндийн төв", s: "Эмнэлэг", c: "#dc2626", max: 10 },
    { k: "park", n: "Цэцэрлэгт хүрээлэн", s: "Цэцэрлэг", c: "#16a34a", max: 10 },
    { k: "bus", n: "Автобусны буудал", s: "Автобус", c: "#f59e0b", max: 12 },
  ];
  const DEF = [[[3, 5], [2, 8], [4, 7]], [[3, 7], [2, 11]], [[1, 6], [5, 11]], [[3, 1], [3, 4], [3, 7], [3, 10], [3, 13]]];
  const WHO = { adult: { n: "Насанд хүрэгч (5.0 км/ц)", v: 5.0, d: 1 }, old: { n: "Ахмад настан / хүүхэдтэй (3.6 км/ц)", v: 3.6, d: 1.3 }, winter: { n: "Өвөл: мөс, −25 °C (4.0 км/ц)", v: 4.0, d: 1.5 }, wheel: { n: "Тэргэнцэртэй (3.0 км/ц, шатгүй зам)", v: 3.0, d: 1.2, noStairs: true } };
  const BAND = [[5, "#15803d"], [10, "#84cc16"], [15, "#f59e0b"], [Infinity, "#dc2626"]], UNR = "#6b7280";
  const bandCol = (t) => !Number.isFinite(t) ? UNR : BAND.find(([m]) => t <= m)[1];
  const id = (r, c) => r * C + c;

  /* ---- сүлжээ ---- */
  const R0 = rng(20251), nx = new Float32Array(N), nz = new Float32Array(N), pop = new Float32Array(N), art = new Uint8Array(N);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const i = id(r, c), j = r <= 1 ? 0.12 : r === 3 || r + c === 13 ? 0 : 0.06;
    nx[i] = X0 + c + (R0() - 0.5) * 2 * j; nz[i] = Z0 + r + (r === 3 ? 0 : (R0() - 0.5) * 2 * j); art[i] = r === 3 ? 1 : 0;
    pop[i] = r <= 1 ? 380 + R0() * 120 : r === 6 ? 120 + R0() * 80 : (900 + R0() * 600) * (r >= 3 && r <= 4 && c >= 5 && c <= 8 ? 0.6 : 1); }
  const E = []; // [a, b, тип] тип: 0 гудамж, 1 өргөн чөлөө, 2 төмөр замын гүүр (шаттай), 3 диагональ
  const cut = new Set(["0,1-0,2", "0,9-0,10", "2,9-2,10", "4,9-4,10", "0,4-1,4", "0,7-0,8", "1,12-1,13", "4,1-4,2", "4,2-4,3", "3,2-4,2", "4,2-5,2"]);
  const has = (a, b) => !cut.has(`${a[0]},${a[1]}-${b[0]},${b[1]}`);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (c < C - 1 && has([r, c], [r, c + 1])) E.push([id(r, c), id(r, c + 1), r === 3 ? 1 : 0]);
    if (r < R - 1 && has([r, c], [r + 1, c])) { if (r === 5) { if (c === 3) E.push([id(r, c), id(r + 1, c), 2]); else if (c === 10) E.push([id(r, c), id(r + 1, c), 0]); } else E.push([id(r, c), id(r + 1, c), 0]); }
    // диагональ гудамж: төмөр зам (r 5→6) ба Сэлбэ голыг (багана 9→10) гүүргүйгээр хөндлөн гарахгүй
    if (r > 0 && r <= 5 && c !== 9 && r + c === 13) E.push([id(r, c), id(r - 1, c + 1), 3]);
  }
  pop[id(4, 2)] = 0; // хаалттай хашаа (үйлдвэрийн газар)
  const ELEN = E.map(([a, b]) => Math.hypot(nx[a] - nx[b], nz[a] - nz[b]) * MPD);
  const deg = new Int32Array(N + 1); for (const [a, b] of E) { deg[a + 1]++; deg[b + 1]++; } for (let i = 0; i < N; i++) deg[i + 1] += deg[i];
  const adjN = new Int32Array(E.length * 2), adjE = new Int32Array(E.length * 2), fill = deg.slice(0, N);
  E.forEach(([a, b], k) => { adjN[fill[a]] = b; adjE[fill[a]++] = k; adjN[fill[b]] = a; adjE[fill[b]++] = k; });
  const W = new Float64Array(E.length);
  function weights() { const w = WHO[X.p.who] || WHO.adult, vm = w.v * 1000 / 60, dl = +X.p.delay / 60 * w.d;
    E.forEach(([a, b, t], k) => { let m = ELEN[k] / vm; if (t !== 1 && (art[a] || art[b])) m += dl / 2; if (t === 2) m = w.noStairs ? Infinity : m + 1.2; W[k] = m; }); }
  // Дейкстра (хоёртын овоолго), олон эх үүсвэр
  const hp = new Int32Array(E.length * 2 + N + 8), hk = new Float64Array(E.length * 2 + N + 8);
  function dijkstra(src, dist) {
    dist.fill(Infinity); let n = 0;
    const push = (v, k) => { let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hp[i] = hp[p]; hk[i] = hk[p]; i = p; } hp[i] = v; hk[i] = k; };
    const pop1 = () => { const v = hp[0], lv = hp[--n], lk = hk[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= lk) break; hp[i] = hp[c]; hk[i] = hk[c]; i = c; } hp[i] = lv; hk[i] = lk; return v; };
    for (const s of src) { dist[s] = 0; push(s, 0); }
    while (n > 0) { const k0 = hk[0], v = pop1(); if (k0 > dist[v]) continue;
      for (let e = deg[v]; e < deg[v + 1]; e++) { const u = adjN[e], d = k0 + W[adjE[e]]; if (d < dist[u]) { dist[u] = d; push(u, d); } } }
    return dist;
  }
  // Тусгаарлагдсан зангилаа (хүн амгүй)
  { const d = new Float64Array(N); W.fill(1); dijkstra([id(3, 7)], d); for (let i = 0; i < N; i++) if (!Number.isFinite(d[i])) pop[i] = 0; }
  const POPT = pop.reduce((a, b) => a + b, 0);
  const fac = SV.map((_, s) => DEF[s].map(([r, c]) => id(r, c)));
  const TT = SV.map(() => new Float64Array(N));
  function evaluate(F, out) { // F — байгууламжийн жагсаалт, out — {t[4][N]}
    const res = { cov: [0, 0, 0, 0], mean: [0, 0, 0, 0], all: 0, gini: 0, A: new Float64Array(N), tmax: new Float64Array(N), worst: -1 };
    const t = out || SV.map(() => new Float64Array(N));
    for (let s = 0; s < 4; s++) { if (F[s].length) dijkstra(F[s], t[s]); else t[s].fill(Infinity);
      let cv = 0, m = 0, pm = 0; for (let i = 0; i < N; i++) { if (!pop[i]) continue; if (t[s][i] <= 15) cv += pop[i]; if (Number.isFinite(t[s][i])) { m += pop[i] * t[s][i]; pm += pop[i]; } }
      res.cov[s] = cv / POPT * 100; res.mean[s] = pm ? m / pm : Infinity; }
    let all = 0, worstV = -1; const ord = [];
    for (let i = 0; i < N; i++) { let mx = 0, A = 0; for (let s = 0; s < 4; s++) { mx = Math.max(mx, t[s][i]); A += Number.isFinite(t[s][i]) ? Math.exp(-t[s][i] / 10) : 0; }
      res.tmax[i] = mx; res.A[i] = A; if (!pop[i]) continue; if (mx <= 15) all += pop[i]; ord.push(i); const bad = pop[i] * Math.min(mx, 60); if (bad > worstV) { worstV = bad; res.worst = i; } }
    res.all = all / POPT * 100;
    ord.sort((a, b) => res.A[a] - res.A[b]); const tA = ord.reduce((s, i) => s + pop[i] * res.A[i], 0) || 1; let x = 0, y = 0, g = 0; res.lor = [[0, 0]];
    for (const i of ord) { const x1 = x + pop[i] / POPT, y1 = y + pop[i] * res.A[i] / tA; g += (x1 - x) * (y1 + y); x = x1; y = y1; res.lor.push([+(x * 100).toFixed(2), +(y * 100).toFixed(2)]); }
    res.gini = 1 - g; res.t = t; return res;
  }

  /* ---- 3D: суурь, барилга, байгууламж ---- */
  const BW = C - 1 + 0.9, BD = R - 1 + 0.9, PXD = 110, [bcv, bc] = canvas(Math.round(BW * PXD), Math.round(BD * PXD)), btex = ctex(X, bcv);
  const sideM = own(X, "#4b5563", { r: 0.7 }), topM = new T.MeshStandardMaterial({ map: btex, roughness: 0.85 });
  const bg = new T.BoxGeometry(BW, BH, BD); bg.translate(0, BH / 2, 0); X.add(new T.Mesh(bg, [sideM, sideM, topM, sideM, sideM, sideM]), 0, 0, 0);
  const toPx = (x, z) => [(x + BW / 2) * PXD, (z + BD / 2) * PXD];
  // блокууд (эсүүд) — барилгын instance
  const cells = []; for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) cells.push({ r, c, x: (nx[id(r, c)] + nx[id(r, c + 1)] + nx[id(r + 1, c)] + nx[id(r + 1, c + 1)]) / 4, z: (nz[id(r, c)] + nz[id(r, c + 1)] + nz[id(r + 1, c)] + nz[id(r + 1, c + 1)]) / 4, corners: [id(r, c), id(r, c + 1), id(r + 1, c), id(r + 1, c + 1)] });
  const bx = [], gr = []; // [cell, dx, dz, w, h, d]
  const R1 = rng(77);
  cells.forEach((ce, k) => { const p = ce.corners.reduce((s, i) => s + pop[i], 0) / 4;
    if (ce.r === 5 || ce.c === 9) { /* төмөр замын зурвас, гол — барилгагүй */ }
    else if (ce.r <= 0) { for (let q = 0; q < 4; q++) gr.push([k, (q % 2 - 0.5) * 0.42 + (R1() - 0.5) * 0.08, ((q >> 1) - 0.5) * 0.36 + (R1() - 0.5) * 0.06]); }
    else if (ce.r === 1 && R1() < 0.5) { for (let q = 0; q < 3; q++) gr.push([k, (q - 1) * 0.26, (R1() - 0.5) * 0.3]); bx.push([k, 0.22, -0.18, 0.16, 2 * FLH * 0.7, 0.13]); }
    else if (p < 40) {}
    else { const fl = clamp(Math.round(p / 140), 2, 16), tall = ce.r >= 3 && ce.r <= 4 && ce.c >= 5 && ce.c <= 8;
      if (tall) { bx.push([k, -0.05, -0.05, 0.3, (fl + 6) * FLH, 0.3]); bx.push([k, 0.12, 0.2, 0.5, 2 * FLH, 0.2]); }
      else { bx.push([k, 0, -0.17, 0.6, fl * FLH, 0.16]); bx.push([k, 0, 0.17, 0.6, Math.max(2, fl - 2) * FLH, 0.16]); } } });
  const bMat = own(X, "#ffffff", { r: 0.7 }), boxes = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), bMat, Math.max(1, bx.length));
  const gMat = own(X, "#ffffff", { r: 0.9 }), gers = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0), gMat, Math.max(1, gr.length));
  const gRoof = new T.InstancedMesh(new T.ConeGeometry(1.1, 0.7, 12).translate(0, 1.35, 0), own(X, "#e7e5e4", { r: 0.9, flat: true }), Math.max(1, gr.length));
  [boxes, gers, gRoof].forEach((m) => { m.castShadow = true; m.receiveShadow = true; X.g.add(m); });
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), tc = new T.Color();
  const hidden = new Uint8Array(cells.length); tc.setRGB(1, 1, 1);
  for (let j = 0; j < boxes.count; j++) boxes.setColorAt(j, tc); for (let j = 0; j < gers.count; j++) gers.setColorAt(j, tc);
  function placeInst() {
    bx.forEach(([k, dx, dz, w, h, d], j) => { const ce = cells[k]; if (hidden[k]) m4.makeScale(0, 0, 0); else m4.compose(v3.set(ce.x + dx, BH, ce.z + dz), q4, s3.set(w, h, d)); boxes.setMatrixAt(j, m4); });
    gr.forEach(([k, dx, dz], j) => { const ce = cells[k]; if (hidden[k]) m4.makeScale(0, 0, 0); else m4.compose(v3.set(ce.x + dx, BH, ce.z + dz), q4, s3.set(0.065, 0.045, 0.065)); gers.setMatrixAt(j, m4); gRoof.setMatrixAt(j, m4); });
    boxes.instanceMatrix.needsUpdate = gers.instanceMatrix.needsUpdate = gRoof.instanceMatrix.needsUpdate = true;
  }
  // уулзварын цэг (instanced) + сонгох талбай
  const dots = new T.InstancedMesh(new T.CylinderGeometry(0.07, 0.07, 0.03, 12).translate(0, 0.015, 0), own(X, "#ffffff", { r: 0.5 }), N); X.g.add(dots);
  for (let i = 0; i < N; i++) { m4.makeTranslation(nx[i], BH + 0.002, nz[i]); dots.setMatrixAt(i, m4); dots.setColorAt(i, tc.setRGB(1, 1, 1)); }
  const pickM = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 }), pickG = new T.CylinderGeometry(0.2, 0.2, 0.1, 10), picks = [];
  for (let i = 0; i < N; i++) { const m = new T.Mesh(pickG, pickM); m.position.set(nx[i], BH + 0.05, nz[i]); X.g.add(m); const r = i / C | 0, c = i % C;
    X.tag(m, "", () => { X.setParam("r", r + 1); X.setParam("c", c + 1); st.dirtyCur = true; X.step(3); }); picks.push(m); }
  // байгууламжийн дүрс (сангаас)
  const mk = {
    sch: () => { const g = new T.Group(); put(g, X.box(0.36, 0.17, 0.2, "#fde047", { r: 0.6 }), 0, 0, 0); put(g, X.box(0.38, 0.03, 0.22, "#92400e"), 0, 0.17, 0); put(g, X.cyl(0.008, 0.008, 0.34, "#9ca3af"), 0.22, 0, 0.12); put(g, X.box(0.1, 0.06, 0.006, "#2563eb"), 0.272, 0.27, 0.12); return g; },
    cli: () => { const g = new T.Group(); put(g, X.box(0.34, 0.2, 0.22, "#f8fafc", { r: 0.5 }), 0, 0, 0); put(g, X.box(0.14, 0.04, 0.012, "#dc2626"), 0, 0.12, 0.112); put(g, X.box(0.04, 0.14, 0.012, "#dc2626"), 0, 0.07, 0.112); put(g, X.box(0.14, 0.012, 0.04, "#dc2626"), 0, 0.2, 0); put(g, X.box(0.04, 0.012, 0.14, "#dc2626"), 0, 0.2, 0); return g; },
    park: () => { const g = new T.Group(); put(g, X.cyl(0.3, 0.3, 0.012, "#4ade80", { seg: 24 }), 0, 0, 0); [[-0.14, -0.08], [0.12, -0.12], [0.02, 0.14], [0.17, 0.1]].forEach(([x, z], i) => { put(g, X.cyl(0.012, 0.016, 0.08, "#7c4a1e", { seg: 6 }), x, 0.01, z); put(g, X.sphere(0.07 + (i % 2) * 0.015, i % 2 ? "#15803d" : "#22a447", { seg: 8 }), x, 0.14, z); }); return g; },
    bus: () => { const g = new T.Group(); put(g, X.cyl(0.01, 0.01, 0.28, "#475569"), 0, 0, 0); put(g, X.box(0.08, 0.08, 0.012, "#f59e0b", { e: "#f59e0b", ei: 0.3 }), 0, 0.26, 0.01); put(g, X.box(0.18, 0.012, 0.08, "#1e3a8a"), 0.1, 0.16, 0); put(g, X.box(0.18, 0.16, 0.008, "#93c5fd", { op: 0.6 }), 0.1, 0, -0.035); return g; },
  };
  const pool = SV.map((sv, s) => Array.from({ length: sv.max }, (_, j) => { const g = mk[sv.k](); g.visible = false; X.g.add(g); X.tag(g, "", () => { const i = fac[s][j]; if (i == null) return; X.setParam("svc", sv.k); X.setParam("r", (i / C | 0) + 1); X.setParam("c", i % C + 1); st.dirtyCur = true; }); return g; }));
  const curM = own(X, "#0ea5e9", { e: "#0ea5e9", ei: 0.9 }), cur = new T.Mesh(new T.TorusGeometry(0.2, 0.025, 8, 28), curM); cur.rotation.x = -Math.PI / 2; X.g.add(cur);
  const curA = new T.Object3D(); X.g.add(curA); const curL = X.label("", curA);
  X.label("Төмөр зам", [3.2, BH + 0.05, Z0 + 5.5]); X.label("Сэлбэ гол", [X0 + 9.5, BH + 0.05, Z0 + 0.5]); X.label("Хаалттай хашаа", [nx[id(4, 2)], BH + 0.05, nz[id(4, 2)]]);

  const st = { res: null, dirty: true, dirtyCur: true, t: 0, chartK: "" };

  function drawBoard() {
    const c = bc, CW = bcv.width, H = bcv.height, s = X.p.svc, res = st.res, si = SV.findIndex((v) => v.k === s), tt = si >= 0 ? res.t[si] : res.tmax;
    c.fillStyle = "#e9e5dc"; c.fillRect(0, 0, CW, H);
    // гэр хорооллын хашаа, ногоон бүс
    const [gx0, gz0] = toPx(X0 - 0.45, Z0 - 0.45), [gx1, gz1] = toPx(X0 + C - 1 + 0.45, Z0 + 1.5); c.fillStyle = "#efe4c8"; c.fillRect(gx0, gz0, gx1 - gx0, gz1 - gz0);
    const [ix0, iz0] = toPx(X0 - 0.45, Z0 + 5.5), [ix1, iz1] = toPx(X0 + C - 1 + 0.45, Z0 + 6.45); c.fillStyle = "#d9d4cb"; c.fillRect(ix0, iz0, ix1 - ix0, iz1 - iz0);
    pool[2].forEach((g) => { if (!g.visible) return; const [x, y] = toPx(g.position.x, g.position.z); c.fillStyle = "#a7e0a0"; c.beginPath(); c.arc(x, y, 0.36 * PXD, 0, TAU); c.fill(); });
    // гол, төмөр зам
    const [rx0] = toPx(X0 + 9.5, 0); c.fillStyle = "#9fcf8f"; c.fillRect(rx0 - 30, 0, 60, H); c.fillStyle = "#7cb8e6"; c.fillRect(rx0 - 18, 0, 36, H); // Сэлбэ гол (хойдоос урагш, ногоон эрэг)
    const [, ry] = toPx(0, Z0 + 5.5); c.fillStyle = "#57534e"; c.fillRect(0, ry - 8, CW, 16); for (let x = 0; x < CW; x += 16) { c.fillStyle = "#a8a29e"; c.fillRect(x, ry - 11, 5, 22); } line(c, 0, ry - 4, CW, ry - 4, 2, "#e7e5e4"); line(c, 0, ry + 4, CW, ry + 4, 2, "#e7e5e4");
    // гудамжууд — изохроны өнгөөр
    E.forEach(([a, b, ty], k) => { const [x1, y1] = toPx(nx[a], nz[a]), [x2, y2] = toPx(nx[b], nz[b]), tm = Math.max(tt[a], tt[b]);
      const blocked = !Number.isFinite(W[k]); c.lineCap = "round";
      line(c, x1, y1, x2, y2, ty === 1 ? 22 : 15, "#475569"); line(c, x1, y1, x2, y2, ty === 1 ? 14 : 9, blocked ? "#9ca3af" : bandCol(tm), ty === 2 ? [8, 6] : null);
      if (ty === 2) txt(c, X.p.who === "wheel" ? "шат ✗" : "шат", (x1 + x2) / 2 + 14, (y1 + y2) / 2, { f: F(14, 800), c: "#0f172a", halo: "#fff" }); });
    c.lineCap = "butt";
    for (let i = 0; i < N; i++) { if (!pop[i] && i !== id(4, 2)) continue; const [x, y] = toPx(nx[i], nz[i]); const tm = tt[i];
      txt(c, Number.isFinite(tm) ? String(Math.round(tm)) : "∞", x + 16, y - 15, { f: F(15, 800), c: "#0f172a", halo: "#ffffffee", hw: 4 }); }
    // хамгийн муу хүртээмжтэй зангилаа
    if (res.worst >= 0) { const [x, y] = toPx(nx[res.worst], nz[res.worst]); c.strokeStyle = "#7f1d1d"; c.lineWidth = 4; c.setLineDash([6, 4]); c.beginPath(); c.arc(x, y, 30, 0, TAU); c.stroke(); c.setLineDash([]); }
    // тайлбар
    rr(c, 10, H - 46, 520, 38, 8); c.fillStyle = "rgba(255,255,255,.9)"; c.fill();
    [["≤ 5", BAND[0][1]], ["5–10", BAND[1][1]], ["10–15", BAND[2][1]], ["> 15 мин", BAND[3][1]]].forEach(([t, col], k) => { c.fillStyle = col; c.fillRect(22 + k * 125, H - 36, 26, 18); txt(c, t, 54 + k * 125, H - 27, { f: F(16, 800) }); });
    btex.needsUpdate = true;
  }
  function placeFac() {
    hidden.fill(0); const slot = new Map();
    SV.forEach((sv, s) => pool[s].forEach((g, j) => { const i = fac[s][j]; g.visible = i != null; if (i == null) return;
      const r = i / C | 0, c = i % C, rr0 = Math.min(r, 4), cc0 = Math.min(c, C - 2) === 9 ? 8 : Math.min(c, C - 2), k = rr0 * (C - 1) + cc0, ce = cells[k];
      if (sv.k === "bus") { g.position.set(nx[i] + 0.16, BH, nz[i] + 0.16); }
      else if (r === 6) { const n = slot.get("s" + c) || 0; slot.set("s" + c, n + 1); g.position.set(nx[i] + (n - 0.5) * 0.3, BH, nz[i] + 0.17); }
      else { const n = slot.get(k) || 0; slot.set(k, n + 1); hidden[k] = 1; const off = [[-0.18, -0.1], [0.2, 0.14], [0.2, -0.18], [-0.2, 0.18]][n % 4]; g.position.set(ce.x + off[0], BH, ce.z + off[1]); }
      g.userData.tag = `${sv.n} — уулзвар ${r + 1}-${c + 1} (товшиж сонгоно)`; }));
    placeInst();
  }
  function colorize() {
    const s = SV.findIndex((v) => v.k === X.p.svc), tt = s >= 0 ? st.res.t[s] : st.res.tmax;
    bx.forEach(([k], j) => { const ce = cells[k], tm = Math.max(...ce.corners.map((i) => tt[i])); tc.copy(X.col(mix(bandCol(tm), "#ffffff", 0.45))); boxes.setColorAt(j, tc); });
    gr.forEach(([k], j) => { const ce = cells[k], tm = Math.max(...ce.corners.map((i) => tt[i])); tc.copy(X.col(mix(bandCol(tm), "#ffffff", 0.55))); gers.setColorAt(j, tc); });
    for (let i = 0; i < N; i++) { tc.copy(X.col(pop[i] ? bandCol(tt[i]) : "#9ca3af")); dots.setColorAt(i, tc); }
    [boxes, gers, dots].forEach((m) => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  }
  function placeCursor() {
    const i = id(clamp((+X.p.r | 0) - 1, 0, R - 1), clamp((+X.p.c | 0) - 1, 0, C - 1)), res = st.res;
    cur.position.set(nx[i], BH + 0.03, nz[i]); curA.position.set(nx[i], BH + 0.55, nz[i]);
    curL.set(`Уулзвар ${(i / C | 0) + 1}-${i % C + 1} · ${sp(pop[i])} хүн · ` + SV.map((sv, s) => `${sv.s[0]} ${Number.isFinite(res.t[s][i]) ? Math.round(res.t[s][i]) : "∞"}′`).join(" "));
  }
  function chartUpd() {
    const k = X.p.ch, res = st.res;
    if (k === "cov") { X.bars([...SV.map((sv, s) => [sv.s, +res.cov[s].toFixed(1), sv.c]), ["Бүгд", +res.all.toFixed(1), "#0f172a"]]); return; }
    if (st.chartK !== k) { st.chartK = k; X.bars(null);
      if (k === "lor") X.chartCfg({ type: "line", x: "Хүн амын хуримтлагдсан хувь, %", y: "Хүртээмжийн хуримтлагдсан хувь, %", xr: [0, 100], yr: [0, 100], lines: [], series: [{ n: "Лоренцийн муруй", c: "#7c3aed" }, { n: "Төгс тэгш", c: "#94a3b8" }] });
      else X.chartCfg({ type: "line", x: "Алхах хугацаа t, мин", y: "Хүрэх боломжтой хүн ам, %", xr: [0, 30], yr: [0, 100], lines: [{ x: 15, n: "15 мин", c: "#0f172a" }], series: SV.map((sv) => ({ n: sv.s, c: sv.c })) }); }
    if (k === "lor") { X.plotSet(0, res.lor); X.plotSet(1, [[0, 0], [100, 100]]); }
    else SV.forEach((_, s) => { const pts = []; for (let t = 0; t <= 30; t += 1) { let p = 0; for (let i = 0; i < N; i++) if (res.t[s][i] <= t) p += pop[i]; pts.push([t, +(p / POPT * 100).toFixed(1)]); } X.plotSet(s, pts); });
  }
  function conclude() {
    const res = st.res, w = res.worst;
    X.result(`<b>15 минутын хамрагдалт</b> (${(WHO[X.p.who] || WHO.adult).n}): ` + SV.map((sv, s) => `${sv.s} <b>${fx(res.cov[s], 0)} %</b>`).join(", ") + `; бүх 4 үйлчилгээ <b>${fx(res.all, 0)} %</b>. Хүртээмжийн Жини <b>${fx(res.gini, 3)}</b>. ` +
      (res.all >= 90 ? "✅ «15 минутын хот»-ын шалгуур хангагдсан." : w >= 0 ? `Хамгийн хүнд байгаа нь уулзвар ${(w / C | 0) + 1}-${w % C + 1} (${sp(pop[w])} хүн, хамгийн алс үйлчилгээ ${Number.isFinite(res.tmax[w]) ? Math.round(res.tmax[w]) + " мин" : "хүрэхгүй"}) — шинэ байгууламжийг тэнд ойр байрлуул.` : ""));
  }
  function refresh() {
    weights(); st.res = evaluate(fac, TT); placeFac(); colorize(); drawBoard(); placeCursor(); chartUpd(); conclude();
    for (let i = 0; i < N; i++) picks[i].userData.tag = `Уулзвар ${(i / C | 0) + 1}-${i % C + 1}: ${sp(pop[i])} хүн` + (pop[i] ? " · " + SV.map((sv, s) => `${sv.s} ${Number.isFinite(st.res.t[s][i]) ? fx(st.res.t[s][i], 1) : "∞"} мин`).join(", ") : " (хүн амгүй)");
  }
  const svIdx = () => SV.findIndex((v) => v.k === X.p.svc), curNode = () => id(clamp((+X.p.r | 0) - 1, 0, R - 1), clamp((+X.p.c | 0) - 1, 0, C - 1));
  function nearestOf(s, i) { let best = -1, bd = Infinity; fac[s].forEach((f, j) => { const d = Math.hypot(nx[f] - nx[i], nz[f] - nz[i]); if (d < bd) { bd = d; best = j; } }); return best; }
  function needSvc() { const s = svIdx(); if (s < 0) { X.note("Эхлээд «Үйлчилгээ»-нээс нэг төрлийг (сургууль, эмнэлэг, цэцэрлэгт хүрээлэн, автобус) сонгоно уу", true); return -1; } return s; }
  function bestSite(s) { // шунахай алгоритм: хамрагдалт + тэгш байдлыг хамгийн их нэмэгдүүлэх зангилаа
    let best = -1, bv = -Infinity; const tmp = SV.map(() => new Float64Array(N));
    for (let i = 0; i < N; i++) { if (fac[s].includes(i) || deg[i + 1] === deg[i]) continue;
      const F = fac.map((f, q) => q === s ? f.concat(i) : f), r = evaluate(F, tmp), v = r.cov[s] + 0.5 * r.all - 40 * r.gini; if (v > bv) { bv = v; best = i; } }
    return best;
  }

  const inst = {
    title: "Хүртээмж: 15 минутын хот — гудамжны сүлжээ ба Дейкстрагийн алгоритм",
    goal: "2.6 × 1.2 км хорооллын гудамжны сүлжээгээр (98 уулзвар, хүн ам уулзвар бүрт) <b>сургууль, эрүүл мэндийн төв, цэцэрлэгт хүрээлэн, автобусны буудал</b> хүрэх алхах хугацааг Дейкстрагийн алгоритмаар тооцоолж, 5/10/15 минутын изохрон, үйлчилгээ тус бүрийн хамрагдалт, <b>хүртээмжийн Лоренцийн муруй ба Жини</b>-г үнэлэх; байгууламж нэмэх/зөөх замаар тэгш байдлыг сайжруулах.",
    kit: ["Хорооллын макет М 1:2000: гэр хороолол (хойд), орон сууцны хороолол, төв, төмөр замын зурвас (өмнөд)", "Гудамжны граф: 98 зангилаа, ирмэгийн урт (м), өргөн чөлөөний гарам дахь хүлээлт", "Саадууд: Сэлбэ гол (зөвхөн гүүрээр: 1, 3, 5, 6-р эгнээ), төмөр зам (шаттай явган гүүр ба гарц), хаалттай хашаа", "Байгууламжийн загварууд: ЕБС, ЭМТ, цэцэрлэгт хүрээлэн, автобусны буудал"],
    theory: "<p><b>Граф</b> G = (V, E): уулзвар — зангилаа, гудамж — ирмэг; жин w<sub>e</sub> = L<sub>e</sub>/v + Δt<sub>гарам</sub> (өргөн чөлөөг хөндлөн гарахад гэрлэн дохионы хүлээлт). <b>Дейкстрагийн алгоритм</b> (хоёртын овоолготой, O(E log V)): олон эх үүсвэрээс (тухайн төрлийн бүх байгууламж) хамгийн богино хугацаа d(v) = min(d(u) + w<sub>uv</sub>).</p>" +
      "<p><b>Изохрон</b> — d(v) ≤ 5, 10, 15 мин бүсүүд. <b>Хамрагдалт</b> = Σp<sub>v</sub>[d<sub>s</sub>(v) ≤ 15] / Σp<sub>v</sub>; «15 минутын хот» — бүх 4 үйлчилгээ 15 минутад. Шулуун зай биш сүлжээний зай нь гол, төмөр зам, хаалттай хашааны саадыг тусгана.</p>" +
      "<p><b>Хүртээмжийн индекс</b> (таталцлын төрөл) A<sub>v</sub> = Σ<sub>s</sub> e<sup>−d<sub>s</sub>(v)/τ</sup>, τ = 10 мин. Хүн амыг A-аар эрэмбэлж <b>Лоренцийн муруй</b> L(x) байгуулж, <b>Жини</b> G = 1 − Σ(x<sub>k</sub> − x<sub>k−1</sub>)(y<sub>k</sub> + y<sub>k−1</sub>). «Санал болгох» нь шунахай p-медиан алхам: хамрагдалт ба тэгш байдлыг хамгийн их өсгөх зангилааг сонгоно.</p>",
    safety: "Алхах хугацааны норм (ЕБС 500 м, ЭМТ 1000 м) нь өвлийн −25…−39 °C хүйтэн, мөсөн хучилт, хүүхэд, ахмад, хөгжлийн бэрхшээлтэй иргэдийн хурдыг харгалзаж шалгагдана. Явган хүний гарам, гүүрийг шатгүй (налуу зам, лифт) хийх нь хөгжлийн бэрхшээлтэй иргэдэд зориулсан хүртээмжтэй орчны барилгын норм, дүрмийн шаардлага.",
    steps: ["Үйлчилгээ тус бүрийн изохрон ба уулзвар дээрх минутыг ажиглах", "Хэрэглэгчийн төрөл (ахмад, өвөл, тэргэнцэр), гарамны хүлээлтийг өөрчилж нөлөөг харьцуулах", "Хамрагдалт ба Лоренцийн муруй / Жини-г үнэлэх", "Уулзвар сонгож (товших эсвэл эгнээ/багана) байгууламж нэмэх, зөөх, хасах", "«Санал болгох» алгоритмын саналыг өөрийн шийдэлтэй харьцуулах", "Хувилбаруудыг хүснэгтэд бүртгэж, «15 минутын хот»-ын зорилтод хүрэх шийдлийг үндэслэх"],
    params: [
      { k: "svc", n: "Үйлчилгээ (изохрон, засварлах төрөл)", opts: [...SV.map((v) => [v.k, v.n]), ["all", "Бүх 4 үйлчилгээ (15 минутын хот)"]], v: "sch" },
      { k: "r", n: "Уулзвар — эгнээ (хойдоос)", min: 1, max: R, step: 1, v: 1 },
      { k: "c", n: "Уулзвар — багана (баруунаас)", min: 1, max: C, step: 1, v: 3 },
      { k: "who", n: "Явган хүн", opts: Object.entries(WHO).map(([k, w]) => [k, w.n]), v: "adult" },
      { k: "delay", n: "Өргөн чөлөөний гарамны хүлээлт", u: "с", min: 0, max: 90, step: 5, v: 40 },
      { k: "ch", n: "График", opts: [["cov", "15 минутын хамрагдалт (баганан)"], ["cum", "Хугацаа–хүн амын хуримтлагдсан муруй"], ["lor", "Лоренцийн муруй (тэгш байдал)"]], v: "cov" },
    ],
    actions: [{ k: "add", n: "Нэмэх", icon: "plus", pri: true }, { k: "move", n: "Ойрхныг зөөх", icon: "shuffle" }, { k: "del", n: "Хасах", icon: "minus" }, { k: "auto", n: "Санал болгох", icon: "zap" }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }],
    chart: { x: "Үйлчилгээ", y: "15 мин дотор хүрэх хүн ам, %", yr: [0, 100], lines: [{ y: 90, n: "Зорилт 90 %", c: "#16a34a" }] },
    cols: ["Хэрэглэгч", "С/Э/Ц/А", "Сургууль, %", "Эмнэлэг, %", "Цэцэрлэг, %", "Автобус, %", "Бүгд, %", "Жини"],
    view: { pos: [0, 11.4, 12.4], target: [0, 0, 0.45] },
    reset() { DEF.forEach((d, s) => (fac[s] = d.map(([r, c]) => id(r, c)))); st.chartK = ""; refresh(); st.dirty = st.dirtyCur = false; },
    onParam(k, v) {
      if (k === "r" || k === "c") { st.dirtyCur = true; return; }
      if (k === "who" || k === "delay") X.step(1);
      if (k === "ch") { X.step(2); if (v === "cov") { st.chartK = ""; X.chartCfg({ x: "Үйлчилгээ", y: "15 мин дотор хүрэх хүн ам, %", yr: [0, 100], xr: undefined, lines: [{ y: 90, n: "Зорилт 90 %", c: "#16a34a" }] }); X.plotClear(); } }
      if (k === "svc") X.step(0);
      st.dirty = true;
    },
    onAction(k) {
      if (k === "rec") { const r = st.res; X.row([(WHO[X.p.who] || WHO.adult).n.split(" (")[0], fac.map((f) => f.length).join("/"), ...r.cov.map((v) => fx(v, 0)), fx(r.all, 0), fx(r.gini, 3)]); X.step(5); return; }
      if (k === "auto") { const s = needSvc(); if (s < 0) return; if (fac[s].length >= SV[s].max) { X.note(`${SV[s].s}: дээд тоо (${SV[s].max})`, true); return; }
        const i = bestSite(s); if (i < 0) return; fac[s].push(i); X.setParam("r", (i / C | 0) + 1); X.setParam("c", i % C + 1); X.note(`Санал: ${SV[s].n} — уулзвар ${(i / C | 0) + 1}-${i % C + 1}`); X.step(4); st.dirty = true; return; }
      const s = needSvc(); if (s < 0) return; const i = curNode();
      if (deg[i + 1] === deg[i]) { X.note("Энэ уулзвар сүлжээнд холбогдоогүй (хаалттай хашаа)", true); return; }
      if (k === "add") { if (fac[s].includes(i)) { X.note("Энэ уулзварт аль хэдийн байна"); return; } if (fac[s].length >= SV[s].max) { X.note(`${SV[s].s}: дээд тоо (${SV[s].max})`, true); return; } fac[s].push(i); }
      else if (k === "move") { const j = nearestOf(s, i); if (j < 0) { X.note("Зөөх байгууламж алга — «Нэмэх»"); return; } fac[s][j] = i; }
      else if (k === "del") { const j = nearestOf(s, i); if (j < 0) return; fac[s].splice(j, 1); }
      X.step(3); st.dirty = true;
    },
    tick(dt) {
      st.t += dt; curM.emissiveIntensity = 0.5 + 0.5 * Math.sin(st.t * 4); cur.scale.setScalar(1 + 0.08 * Math.sin(st.t * 4));
      if (st.dirty) { st.dirty = false; st.dirtyCur = false; refresh(); } else if (st.dirtyCur) { st.dirtyCur = false; placeCursor(); }
    },
    read() {
      const r = st.res; if (!r) return []; const i = curNode(), s = svIdx();
      return [["Хүн ам (нийт)", sp(POPT), "хүн"], ...SV.map((sv, q) => [`${sv.s}: ≤15 мин / дундаж`, `${fx(r.cov[q], 0)} % / ${fx(r.mean[q], 1)} мин`, `${fac[q].length} ш`]),
        ["Бүх 4 үйлчилгээ ≤ 15 мин", fx(r.all, 0), "%"], ["Хүртээмжийн Жини", fx(r.gini, 3)], ["Сонгосон уулзвар", `${(i / C | 0) + 1}-${i % C + 1} · ${sp(pop[i])} хүн`],
        ["Тэндээс " + (s >= 0 ? SV[s].s.toLowerCase() : "бүгд"), Number.isFinite(s >= 0 ? r.t[s][i] : r.tmax[i]) ? fx(s >= 0 ? r.t[s][i] : r.tmax[i], 1) : "∞", "мин"]];
    },
    snap: () => ({ f: fac.map((f) => f.slice()) }),
    load(s) { if (!s || !Array.isArray(s.f)) return; s.f.forEach((f, q) => { if (Array.isArray(f) && fac[q]) fac[q] = f.filter((i) => i >= 0 && i < N).slice(0, SV[q].max); }); st.dirty = true; },
  };
  return inst;
};

/* ======================= twin — хотын дижитал ихэр (М 1:500) ======================= */
MODES.twin = (X) => {
  const T = X.T, K = 0.02; // 1 м = 0.02 дм (М 1:500)
  const PX0 = -7.7, PX1 = 3.3, PZ0 = -3.25, PZ1 = 3.25, PH = 0.1, AV = 0.28, SIDE = [-4.2, 0.2], SW = 0.2;
  // Барилгууд: төрөл (off оффис, res орон сууц, com худалдаа, hosp эмнэлэг, sch сургууль), төв x/z, өргөн w (x), гүн d (z), давхар, давхрын өндөр (м), дээвэр
  const BL = [
    { n: "Оффис «А» (16 давхар)", t: "off", x: -6.5, z: -2.0, w: 1.1, d: 0.9, fl: 16, fh: 3.6, roof: "flat" },
    { n: "Орон сууц (9 давхар)", t: "res", x: -5.9, z: -0.75, w: 2.2, d: 0.42, fl: 9, fh: 3.0, roof: "flat" },
    { n: "Худалдааны төв (4 давхар)", t: "com", x: -2.0, z: -0.95, w: 2.6, d: 0.95, fl: 4, fh: 4.5, roof: "flat" },
    { n: "Орон сууцны цамхаг (22 давхар)", t: "res", x: -3.35, z: -2.45, w: 0.9, d: 0.9, fl: 22, fh: 3.0, roof: "flat" },
    { n: "Оффис «Б» (12 давхар)", t: "off", x: -1.05, z: -2.45, w: 1.2, d: 0.85, fl: 12, fh: 3.6, roof: "flat" },
    { n: "Нэгдсэн эмнэлэг (6 давхар)", t: "hosp", x: 1.85, z: -2.25, w: 2.0, d: 1.0, fl: 6, fh: 3.9, roof: "flat" },
    { n: "Орон сууц (5 давхар, 1970-аад)", t: "res", x: 1.85, z: -0.8, w: 2.1, d: 0.45, fl: 5, fh: 3.0, roof: "gable" },
    { n: "Ерөнхий боловсролын сургууль", t: "sch", x: -6.2, z: 1.0, w: 2.2, d: 0.55, fl: 4, fh: 3.6, roof: "gable" },
    { n: "Орон сууц (9 давхар)", t: "res", x: -6.0, z: 2.75, w: 2.6, d: 0.42, fl: 9, fh: 3.0, roof: "flat" },
    { n: "Орон сууцны цамхаг (16 давхар)", t: "res", x: -3.3, z: 1.05, w: 0.8, d: 0.8, fl: 16, fh: 3.0, roof: "flat" },
    { n: "Орон сууцны цамхаг (12 давхар)", t: "res", x: -1.3, z: 1.05, w: 0.8, d: 0.8, fl: 12, fh: 3.0, roof: "flat" },
    { n: "Таунхаус", t: "res", x: -3.4, z: 2.6, w: 0.8, d: 0.5, fl: 3, fh: 3.0, roof: "gable" },
    { n: "Таунхаус", t: "res", x: -2.3, z: 2.6, w: 0.8, d: 0.5, fl: 3, fh: 3.0, roof: "gable" },
    { n: "Таунхаус", t: "res", x: -1.2, z: 2.6, w: 0.8, d: 0.5, fl: 3, fh: 3.0, roof: "gable" },
    { n: "Оффис «В» (10 давхар)", t: "off", x: 1.55, z: 1.1, w: 1.3, d: 1.0, fl: 10, fh: 3.6, roof: "flat" },
    { n: "Үйлчилгээний төв (3 давхар)", t: "com", x: 1.85, z: 2.65, w: 1.9, d: 0.6, fl: 3, fh: 4.0, roof: "gable" },
  ];
  BL.forEach((b) => { b.h = b.fl * b.fh * K; b.gfa = (b.w / K) * (b.d / K) * b.fl; });
  const GFA = BL.reduce((s, b) => s + b.gfa, 0);
  const COR = 3.0, N_INT = 6, BUS = 20, LAMPS = 160, EF = 1.1, PVKW = 3200; // км, уулзвар, автобус, гэрэл, кг CO₂/кВт·ц, кВт оргил

  /* ---- суурь хавтан (канвас) ---- */
  const PW = PX1 - PX0, PD = PZ1 - PZ0, PXD = 100, [pcv, pc] = canvas(Math.round(PW * PXD), Math.round(PD * PXD)), ptex = ctex(X, pcv);
  const plateM = new T.MeshStandardMaterial({ map: ptex, roughness: 0.85 }), plateS = own(X, "#334155", { r: 0.6 });
  const pg = new T.BoxGeometry(PW, PH, PD); pg.translate(0, PH / 2, 0); X.add(new T.Mesh(pg, [plateS, plateS, plateM, plateS, plateS, plateS]), (PX0 + PX1) / 2, 0, 0);
  { const c = pc, tp = (x, z) => [(x - PX0) * PXD, (z - PZ0) * PXD], W = pcv.width, H = pcv.height;
    c.fillStyle = "#cfd8c4"; c.fillRect(0, 0, W, H);
    const [, a0] = tp(0, -AV), [, a1] = tp(0, AV); c.fillStyle = "#c9c5bd"; c.fillRect(0, a0 - 18, W, a1 - a0 + 36); c.fillStyle = "#3f4651"; c.fillRect(0, a0, W, a1 - a0);
    line(c, 0, (a0 + a1) / 2 - 2, W, (a0 + a1) / 2 - 2, 2.5, "#facc15"); line(c, 0, (a0 + a1) / 2 + 2, W, (a0 + a1) / 2 + 2, 2.5, "#facc15");
    [a0 + (a1 - a0) * 0.25, a0 + (a1 - a0) * 0.75].forEach((y) => line(c, 0, y, W, y, 2, "#f1f5f9", [16, 14]));
    SIDE.forEach((sx) => { const [x0] = tp(sx - SW, 0), [x1] = tp(sx + SW, 0); c.fillStyle = "#c9c5bd"; c.fillRect(x0 - 16, 0, x1 - x0 + 32, H); c.fillStyle = "#3f4651"; c.fillRect(x0, 0, x1 - x0, H); line(c, (x0 + x1) / 2, 0, (x0 + x1) / 2, H, 2, "#f1f5f9", [14, 12]);
      c.fillStyle = "#3f4651"; c.fillRect(x0 - 16, a0 - 18, x1 - x0 + 32, a1 - a0 + 36);
      for (let k = 0; k < 7; k++) { c.fillStyle = "#f8fafc"; c.fillRect(x0 - 14 + k * ((x1 - x0 + 28) / 7), a0 - 16, 6, 14); c.fillRect(x0 - 14 + k * ((x1 - x0 + 28) / 7), a1 + 2, 6, 14); } });
    BL.forEach((b) => { const [x, y] = tp(b.x - b.w / 2 - 0.08, b.z - b.d / 2 - 0.08); c.fillStyle = "#b8b3a8"; c.fillRect(x, y, (b.w + 0.16) * PXD, (b.d + 0.16) * PXD); });
    { const [x, y] = tp(-7.0, 1.6); c.fillStyle = "#b45309"; rr(c, x, y, 1.6 * PXD, 0.62 * PXD, 30); c.fill(); c.fillStyle = "#4ade80"; rr(c, x + 7, y + 7, 1.6 * PXD - 14, 0.62 * PXD - 14, 24); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(x + 24, y + 14, 1.6 * PXD - 48, 0.62 * PXD - 28); }
    { const [x, y] = tp(2.4, 0.45); c.fillStyle = "#86c77a"; c.fillRect(x, y, 0.85 * PXD, 1.75 * PXD); }
    { const [x, y] = tp(0.55, -1.42); c.fillStyle = "#9ca3af"; c.fillRect(x, y, 0.24 * PXD, 0.4 * PXD); }
    txt(c, "Энхтайваны өргөн чөлөө (коридор 3 км)", 20, a1 + 28, { f: F(18, 800), c: "#1f2937" }); ptex.needsUpdate = true; }

  /* ---- барилга: LOD1 ба LOD2 ---- */
  const KIND = { off: ["#3b4a5c", "#8fb3d6", 0.3], res: ["#e9dfcc", "#4b6a88", 0.55], com: ["#d7dee7", "#6b8fb5", 0.35], hosp: ["#f1f5f9", "#5c7894", 0.7], sch: ["#f4d98b", "#4b6a88", 0.12] };
  function facadeTex(kind) {
    const [cv, c] = canvas(128, 128), [ev, e] = canvas(128, 128), [wall, glass, lit] = KIND[kind], R = rng(kind.length * 97 + 13);
    c.fillStyle = wall; c.fillRect(0, 0, 128, 128); e.fillStyle = "#000"; e.fillRect(0, 0, 128, 128);
    for (let f = 0; f < 2; f++) for (let b = 0; b < 4; b++) { const x = b * 32, y = f * 64;
      const [wx, wy, ww, wh] = kind === "off" ? [x + 2, y + 6, 28, 54] : kind === "com" ? [x + 3, y + 10, 26, 44] : [x + 8, y + 16, 16, 30];
      c.fillStyle = glass; c.fillRect(wx, wy, ww, wh); c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(wx, wy, ww * 0.35, wh);
      if (R() < lit) { e.fillStyle = R() < 0.7 ? "#ffd89a" : "#cfe8ff"; e.fillRect(wx, wy, ww, wh); } }
    c.fillStyle = wall; c.fillRect(0, 0, 4, 4); return [ctex(X, cv, true), ctex(X, ev, true)];
  }
  const WM = {}; for (const k of Object.keys(KIND)) { const [m, em] = facadeTex(k); WM[k] = own(X, "#ffffff", { map: m, emap: em, e: "#ffffff", ei: 0, r: k === "off" ? 0.3 : 0.75, m: k === "off" ? 0.3 : 0 }); }
  const WMv = Object.values(WM);
  const M2 = { roof: own(X, "#8b929c", { r: 0.85 }), gab: own(X, "#7c3a26", { r: 0.7, flat: true }), par: own(X, "#d6d3d1", { r: 0.8 }), unit: own(X, "#e5e7eb", { r: 0.5, m: 0.3 }), tree: own(X, "#2f8f3e", { flat: true, r: 0.9 }), tree2: own(X, "#1f6f33", { flat: true, r: 0.9 }), trunk: own(X, "#6b4423", { r: 0.9 }) };
  const lod1M = own(X, "#e7e5e4", { r: 0.8 }), lod1G = new T.Group(), lod2G = new T.Group(); X.g.add(lod1G, lod2G);
  { const g1 = []; BL.forEach((b) => g1.push(fbox(T, b.w, b.h, b.d, b.x, PH, b.z))); bucketMeshes(X, lod1G, { a: g1 }, { a: lod1M }); }
  {
    const B = { roof: [], gab: [], par: [], unit: [], tree: [], tree2: [], trunk: [] }; for (const k of Object.keys(KIND)) B["w_" + k] = [];
    BL.forEach((b) => {
      const bay = 6 * K * 4; B["w_" + b.t].push(fbox(T, b.w, b.h, b.d, b.x, PH, b.z, b.fl / 2, bay)); const top = PH + b.h;
      if (b.roof === "gable") { const along = b.w >= b.d; B.gab.push(prism(T, along ? b.d + 0.04 : b.w + 0.04, Math.min(b.w, b.d) * 0.32, along ? b.w + 0.04 : b.d + 0.04, b.x, top, b.z, along ? Math.PI / 2 : 0)); }
      else { B.roof.push(fbox(T, b.w - 0.02, 0.006, b.d - 0.02, b.x, top, b.z)); const p = 0.025, hh = 0.03;
        B.par.push(fbox(T, b.w, hh, p, b.x, top, b.z - b.d / 2 + p / 2)); B.par.push(fbox(T, b.w, hh, p, b.x, top, b.z + b.d / 2 - p / 2));
        B.par.push(fbox(T, p, hh, b.d - 2 * p, b.x - b.w / 2 + p / 2, top, b.z)); B.par.push(fbox(T, p, hh, b.d - 2 * p, b.x + b.w / 2 - p / 2, top, b.z));
        B.unit.push(fbox(T, Math.min(0.22, b.w * 0.3), 0.06, Math.min(0.16, b.d * 0.3), b.x - b.w * 0.25, top, b.z - b.d * 0.22)); B.unit.push(cylGeo(T, 0.035, 0.035, 0.05, b.x + b.w * 0.3, top, b.z - b.d * 0.25, 10)); }
    });
    const TR = [[-7.4, -0.45], [-6.6, -0.42], [-5.0, 0.42], [-3.6, 0.45], [-2.6, -0.37], [-0.6, 0.42], [0.8, -0.42], [2.0, 0.45], [2.9, -0.42], [2.6, 0.75], [3.0, 1.15], [2.6, 1.55], [3.0, 1.95], [-7.4, 1.95], [-4.8, 2.0], [-0.5, 2.1]];
    TR.forEach(([x, z], i) => treeInto(T, B, x, PH, z, 1.25, i % 3 === 0 ? 1 : 0));
    const mats = { ...M2 }; for (const k of Object.keys(KIND)) mats["w_" + k] = WM[k]; bucketMeshes(X, lod2G, B, mats);
  }
  // Дээврийн нарны хавтан (InstancedMesh)
  const pvSpots = []; BL.forEach((b) => { if (b.roof !== "flat") return; for (let x = b.x - b.w / 2 + 0.1; x <= b.x + b.w / 2 - 0.1; x += 0.17) for (let z = b.z - b.d / 2 + 0.12; z <= b.z + b.d / 2 - 0.1; z += 0.12) { if (x < b.x - b.w * 0.05 && z < b.z - b.d * 0.05) continue; pvSpots.push([x, PH + b.h + 0.035, z]); } });
  const pvM = own(X, "#1e3a8a", { m: 0.6, r: 0.25 }), pvI = new T.InstancedMesh(new T.BoxGeometry(0.15, 0.006, 0.085), pvM, Math.max(1, pvSpots.length)); X.g.add(pvI);
  { const m4 = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(0.6, 0, 0)), s = new T.Vector3(1, 1, 1); pvSpots.forEach((p, i) => { m4.compose(new T.Vector3(...p), q, s); pvI.setMatrixAt(i, m4); }); pvI.castShadow = true; }
  // Гудамжны гэрэл: шон, гэрэлтэх толгой, гэрлийн конус
  const LP = []; [-7.2, -5.6, -3.2, -1.6, 1.0, 2.6].forEach((x) => { LP.push([x, -0.36, 1]); LP.push([x + 0.4, 0.36, -1]); }); [-2.2, 2.2].forEach((z) => { LP.push([-4.46, z, 0]); LP.push([0.46, z, 0]); });
  const poleM = own(X, "#475569", { m: 0.5, r: 0.4 }), lampM = own(X, "#fff7d6", { e: "#ffd27a", ei: 0, r: 0.4 }), coneM = new T.MeshBasicMaterial({ color: X.col("#ffd27a"), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  { const poles = [], heads = [], cones = []; LP.forEach(([x, z, dz]) => { poles.push(cylGeo(T, 0.008, 0.01, 0.42, x, PH, z, 6)); const hx = x, hz = z + dz * 0.09;
      poles.push(fbox(T, 0.01, 0.01, Math.abs(dz) ? 0.1 : 0.01, x, PH + 0.41, z + dz * 0.045)); heads.push(fbox(T, 0.05, 0.015, 0.035, hx, PH + 0.395, hz));
      const cg = new T.ConeGeometry(0.11, 0.38, 14, 1, true); cg.translate(hx, PH + 0.19, hz); cones.push(cg); });
    bucketMeshes(X, X.g, { p: poles, h: heads }, { p: poleM, h: lampM }); const cm = new T.Mesh(mergeGeos(T, cones), coneM); cm.renderOrder = 5; X.g.add(cm); }
  // Мэдрэгчүүд: хөдөлгөөн тоологч (4), PM2.5 станц (3), барилгын тоолуур (BL)
  const TC = [{ n: "Хөдөлгөөн тоологч №1 (өргөн чөлөө, зүүн)", x: -5.6, z: 0.42, w: 1.0 }, { n: "Хөдөлгөөн тоологч №2 (өргөн чөлөө, баруун)", x: 2.2, z: -0.42, w: 0.92 }, { n: "Хөдөлгөөн тоологч №3 (хойд гудамж)", x: -4.62, z: -1.6, w: 0.42 }, { n: "Хөдөлгөөн тоологч №4 (өмнөд гудамж)", x: 0.62, z: 1.9, w: 0.48 }];
  const PM = [{ n: "PM2.5 станц №1 (өргөн чөлөө)", x: -2.6, z: 0.55, hw: 0.9, tw: 1.4 }, { n: "PM2.5 станц №2 (орон сууц, баруун)", x: -7.35, z: 0.5, hw: 1.2, tw: 0.6 }, { n: "PM2.5 станц №3 (цэцэрлэгт хүрээлэн)", x: 2.95, z: 2.4, hw: 0.85, tw: 0.5 }];
  TC.forEach((s) => { const g = new T.Group(); g.position.set(s.x, PH, s.z); X.g.add(g); put(g, X.cyl(0.012, 0.012, 0.3, "#64748b", { m: 0.5 })); put(g, X.box(0.06, 0.05, 0.04, "#1f2937"), 0, 0.28, 0);
    s.led = own(X, "#22c55e", { e: "#22c55e", ei: 1.2 }); put(g, new T.Mesh(new T.SphereGeometry(0.018, 10, 8), s.led), 0, 0.35, 0); s.g = g; X.tag(g, s.n, () => { X.setParam("sens", "tc"); st.chartK = ""; st.dirtyChart = true; }); });
  PM.forEach((s) => { const g = new T.Group(); g.position.set(s.x, PH, s.z); X.g.add(g); put(g, X.box(0.14, 0.18, 0.1, "#f8fafc", { r: 0.4 })); put(g, X.cyl(0.012, 0.012, 0.08, "#94a3b8"), 0.03, 0.18, 0); put(g, X.box(0.12, 0.012, 0.012, "#0ea5e9"), 0, 0.12, 0.051);
    s.led = own(X, "#22c55e", { e: "#22c55e", ei: 1.2 }); put(g, new T.Mesh(new T.SphereGeometry(0.03, 12, 8), s.led), -0.03, 0.22, 0); s.g = g; X.tag(g, s.n, () => { X.setParam("sens", "pm"); st.chartK = ""; st.dirtyChart = true; }); });
  BL.forEach((b) => { b.led = own(X, "#22c55e", { e: "#22c55e", ei: 1.0 }); const m = new T.Mesh(new T.OctahedronGeometry(0.045, 0), b.led); m.position.set(b.x, PH + b.h + (b.roof === "gable" ? 0.22 : 0.16), b.z); X.g.add(m); b.mk = m;
    X.tag(m, b.n, () => { X.setParam("sens", "el"); st.chartK = ""; st.dirtyChart = true; }); });
  // Гэрлэн дохио (2 уулзвар)
  const SIG = SIDE.map((sx) => { const g = new T.Group(); g.position.set(sx + 0.3, PH, 0.36); X.g.add(g); put(g, X.cyl(0.01, 0.01, 0.34, "#334155")); put(g, X.box(0.035, 0.1, 0.03, "#111827"), 0, 0.28, 0);
    const L3 = ["#ef4444", "#f59e0b", "#22c55e"].map((c, i) => { const m = own(X, c, { e: c, ei: 0.1 }); put(g, new T.Mesh(new T.SphereGeometry(0.011, 8, 6), m), 0, 0.36 - i * 0.03, 0.017); return m; }); X.tag(g, "Гэрлэн дохио (уулзвар)"); return L3; });
  // Тээврийн хэрэгсэл: машин (instanced), автобус
  const LANES = [[0, -0.21, -1], [0, -0.07, -1], [0, 0.07, 1], [0, 0.21, 1], [1, SIDE[0] + 0.07, -1], [1, SIDE[0] - 0.07, 1], [1, SIDE[1] + 0.07, -1], [1, SIDE[1] - 0.07, 1]];
  const NCAR = 56, carI = new T.InstancedMesh(new T.BoxGeometry(0.09, 0.03, 0.038).translate(0, 0.015, 0), own(X, "#ffffff", { r: 0.35, m: 0.4 }), NCAR); carI.castShadow = true; X.g.add(carI);
  // эгнээ бүрт 7 машин жигд зайтай (нэг эгнээнд ижил хурдтай тул бие биенээ давхцахгүй); автобус хоёр машины дунд
  const CPL = Math.ceil(NCAR / LANES.length), car = Array.from({ length: NCAR }, (_, i) => ({ lane: i % LANES.length, s: ((i / LANES.length | 0) + 0.5 + (Math.random() - 0.5) * 0.25) / CPL, on: true }));
  { const cc = ["#e5e7eb", "#111827", "#9ca3af", "#b91c1c", "#1d4ed8", "#f8fafc", "#475569", "#a16207"], tc = new T.Color(); car.forEach((c, i) => carI.setColorAt(i, tc.copy(X.col(cc[i % cc.length])))); }
  const busM = own(X, "#facc15", { r: 0.45 }), buses = [0, 1, 2].map((i) => { const g = new T.Group(); put(g, new T.Mesh(new T.BoxGeometry(0.24, 0.06, 0.05).translate(0, 0.03, 0), busM)); put(g, X.box(0.22, 0.012, 0.048, "#e5e7eb"), 0, 0.06, 0); put(g, X.box(0.2, 0.02, 0.052, "#1e293b"), 0, 0.03, 0); X.g.add(g); X.tag(g, "Хотын автобус"); return { g, s: [0, 2, 4][i] / CPL, dir: i % 2 ? -1 : 1 }; });
  const busBase = X.col("#facc15"), DARK = [plateM, lod1M, poleM, ...Object.values(M2), ...Object.values(WM), carI.material, busM].map((m) => [m, m === busM ? busBase : m.color.clone()]);
  const mon = X.monitor({ w: 3.9, h: 2.45 }); X.add(mon.g, 5.7, 0, -0.4, -0.26); X.tag(mon.g, "Дижитал ихрийн хяналтын самбар");

  /* ---- загвар: мэдрэгчийн өгөгдөл ---- */
  const dayProf = (h) => clamp(0.12 + 0.88 * (Math.exp(-(((h - 8.4) / 1.25) ** 2)) + 0.92 * Math.exp(-(((h - 18.1) / 1.6) ** 2)) + 0.5 * Math.exp(-(((h - 13) / 2.6) ** 2))), 0, 1.08);
  const sunAlt = (h, win) => { const dec = (win ? -21 : 21.5) * D2R, lat = 47.9 * D2R, w = 15 * (h - 12.87) * D2R; return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(w)) / D2R; };
  const gs = (h, a, s) => Math.exp(-(((h - a) / s) ** 2));
  function model(h, sc) {
    const win = sc.win, hh = ((h % 24) + 24) % 24, alt = sunAlt(hh, win), night = clamp((3 - alt) / 9, 0, 1);
    const cap = 1700 * (sc.sig ? 1.06 : 1), dem = 1750 * dayProf(hh) * (win ? 1.05 : 0.95), x = dem / cap, q = Math.min(dem, cap * 1.02);
    const tLink = COR / 40 * 60 * (1 + 0.6 * x ** 5), dInt = 25 * (1 + 3 * x ** 4) * (sc.sig ? 0.85 : 1), tt = tLink + N_INT * dInt / 60;
    const heat = win ? 85 * (0.25 + 0.75 * (gs(hh, 21.5, 2.5) + gs(hh, -2.5, 2.5) + gs(hh, 26.5, 2.5) + 0.6 * gs(hh, 8, 1.5))) : 3;
    const inv = win ? 1 + 0.8 * (Math.cos((hh - 3) / 24 * TAU) + 1) / 2 : 0.6 + 0.4 * (Math.cos((hh - 4) / 24 * TAU) + 1) / 2;
    const trPM = 0.014 * q * (sc.ebus ? 0.7 : 1) * (sc.sig ? 0.92 : 1) * (win ? 1 : 0.7), bg = win ? 20 : 8;
    const pm = PM.map((s) => bg + (heat * s.hw + trPM * s.tw) * inv);
    let el = 0; const bl = BL.map((b) => { const day = hh >= 8 && hh < 19, lt = win ? 1.15 : 1;
      const wpm = b.t === "off" ? (day ? 38 * lt : 8) : b.t === "res" ? 4 + 5 * gs(hh, 7.8, 1.2) + 9 * gs(hh, 20.5, 2.2) * lt : b.t === "com" ? (hh >= 10 && hh < 22 ? 45 : 8) : b.t === "hosp" ? 30 + (day ? 5 : 0) : (hh >= 8 && hh < 17 ? 22 : 3);
      const kw = b.gfa * wpm / 1000; el += kw; return kw; });
    const light = night > 0.3 ? LAMPS * 0.15 * (sc.dim && (hh >= 23 || hh < 6) ? 0.4 : 1) : 0;
    const ebus = sc.ebus && (hh >= 22 || hh < 6) ? BUS * 180 * 1.3 / 8 : 0;
    const pv = sc.pv && alt > 0 ? PVKW * Math.pow(Math.sin(alt * D2R), 1.15) * (win ? 0.72 * 0.9 : 0.62) * 0.8 : 0;
    const net = el + light + ebus - pv;
    const vkm = 2 * q * COR, co2 = net / 1000 * EF + vkm * 0.19 * (1 + 0.5 * Math.max(0, x - 0.8)) * (sc.sig ? 0.95 : 1) / 1000 + (!sc.ebus && hh >= 6 && hh < 22 ? BUS * 180 / 16 * 1.07 / 1000 : 0);
    return { h: hh, alt, night, q, x, tt, pm, pmAvg: pm.reduce((a, b) => a + b, 0) / pm.length, bl, el, light, ebus, pv, net, co2, cap };
  }
  const scen = (base) => ({ win: X.p.season === "win", sig: !base && !!X.p.sig, dim: !base && !!X.p.dim, ebus: !base && !!X.p.ebus, pv: !base && !!X.p.pv });
  function daily(sc) { const k = { tt: 0, ttPk: 0, el: 0, light: 0, pv: 0, ebus: 0, co2: 0, pm: 0, pmMax: 0, tc: [] };
    for (let i = 0; i < 96; i++) { const m = model(i / 4 + 0.125, sc); k.tt += m.tt / 96; k.el += m.net / 4000; k.light += m.light / 4; k.pv += m.pv / 4000; k.ebus += m.ebus / 4000; k.co2 += m.co2 / 4; k.pm += m.pmAvg / 96; k.pmMax = Math.max(k.pmMax, m.pmAvg); }
    k.ttPk = (model(8.25, sc).tt + model(8.75, sc).tt) / 2; return k; }
  const SENS = {
    tc: { n: "Тоологч №1 — урсгал", u: "авто/ц", y: "Урсгал, авто/ц", get: (m) => m.q * TC[0].w, yr: [0, 2000] },
    pm: { n: "PM2.5 (3 станцын дундаж)", u: "мкг/м³", y: "PM2.5, мкг/м³", get: (m) => m.pmAvg, yr: [0, undefined] },
    el: { n: "Цахилгааны цэвэр ачаалал", u: "кВт", y: "Цэвэр ачаалал, кВт", get: (m) => m.net, yr: [0, undefined] },
    co2: { n: "CO₂ ялгарал", u: "т/ц", y: "CO₂, т/ц", get: (m) => m.co2, yr: [0, undefined] },
    tt: { n: "Коридорын аялах хугацаа", u: "мин", y: "Аялах хугацаа (3 км), мин", get: (m) => m.tt, yr: [0, undefined] },
  };

  const st = { kd: -1, h: +X.p.hour || 8, run: true, live: { tc: [], pm: [], el: [], co2: [], tt: [] }, last: -1, cur: null, kS: null, kB: null, dirty: true, dirtyChart: true, chartK: "", sig: 0, t: 0, noise: rng(4242) };
  const nz1 = () => { const r = st.noise; let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  function sample(h) { const m = model(h, scen(false)), f = (k, sd) => +(SENS[k].get(m) * (1 + sd * nz1())).toFixed(k === "co2" ? 3 : 1);
    const hq = +h.toFixed(2); st.live.tc.push([hq, f("tc", 0.05)]); st.live.pm.push([hq, f("pm", 0.07)]); st.live.el.push([hq, f("el", 0.03)]); st.live.co2.push([hq, f("co2", 0.03)]); st.live.tt.push([hq, f("tt", 0.04)]); }
  function fillDay() { for (const k of Object.keys(st.live)) st.live[k] = []; for (let i = 0; i <= 96; i++) sample(Math.min(23.99, i / 4)); st.last = 96; }
  function sensorsUpd() {
    const m = st.cur = model(st.h, scen(false));
    TC.forEach((s) => { const v = m.q * s.w, c = m.x > 0.95 ? "#ef4444" : m.x > 0.75 ? "#f59e0b" : "#22c55e"; s.led.color.copy(X.col(c)); s.led.emissive.copy(X.col(c)); s.g.userData.tag = `${s.n}: ${sp(v)} авто/ц (v/c = ${fx(m.x, 2)})`; });
    PM.forEach((s, i) => { const v = m.pm[i], c = v > 150 ? "#7e22ce" : v > 75 ? "#ef4444" : v > 50 ? "#f97316" : v > 25 ? "#facc15" : "#22c55e"; s.led.color.copy(X.col(c)); s.led.emissive.copy(X.col(c)); s.g.userData.tag = `${s.n}: ${fx(v, 0)} мкг/м³`; });
    BL.forEach((b, i) => { const kw = m.bl[i], r = kw / (b.gfa * (b.t === "off" ? 44 : b.t === "com" ? 45 : b.t === "hosp" ? 35 : b.t === "sch" ? 22 : 18) / 1000), c = ramp(clamp(r, 0, 1), ["#22c55e", "#a3e635", "#facc15", "#f97316", "#ef4444"]);
      b.led.color.copy(X.col(c)); b.led.emissive.copy(X.col(c)); b.mk.userData.tag = `${b.n}: ${sp(kw)} кВт (${sp(b.gfa)} м² · ${fx(kw * 1000 / b.gfa, 1)} Вт/м²) — ухаалаг тоолуур`; });
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, m = st.cur, kS = st.kS, kB = st.kB; if (!m || !kS) return;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#111c33"; c.fillRect(0, 0, W, 64); txt(c, "ДИЖИТАЛ ИХЭР · Энхтайваны коридор", 22, 32, { f: F(26, 800), c: "#7dd3fc" });
    const hh = Math.floor(st.h), mm = Math.floor((st.h - hh) * 60); txt(c, `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`, W - 22, 32, { f: F(34, 800), a: "right", c: "#fde047" });
    txt(c, X.p.season === "win" ? "1-р сар · −22 °C" : "7-р сар · +18 °C", W - 140, 32, { f: F(18, 700), a: "right", c: "#cbd5e1" });
    const chips = [["Гэрлэн дохио", X.p.sig], ["Бүдгэрүүлэлт", X.p.dim], ["Ц-автобус", X.p.ebus], ["Нарны PV", X.p.pv]]; let cx = 22;
    chips.forEach(([n, on]) => { c.font = F(15, 800); const w = c.measureText(n).width + 22; rr(c, cx, 72, w, 24, 12); c.fillStyle = on ? "#166534" : "#1e293b"; c.fill(); txt(c, n, cx + 11, 84, { f: F(15, 800), c: on ? "#bbf7d0" : "#64748b" }); cx += w + 8; });
    txt(c, `LOD${X.p.lod} · ${sp(st.tris)} гурвалжин`, W - 22, 84, { f: F(15, 700), a: "right", c: "#94a3b8" });
    const tiles = [["Аялах хугацаа (оргил)", `${fx(m.tt, 1)} мин`, kS.ttPk, kB.ttPk, "мин"], ["Цахилгаан (өдөр, цэвэр)", `${sp(m.net)} кВт`, kS.el, kB.el, "МВт·ц"], ["CO₂ (өдөр)", `${fx(m.co2, 2)} т/ц`, kS.co2, kB.co2, "т"], ["PM2.5 (24 ц дундаж)", `${fx(m.pmAvg, 0)} мкг/м³`, kS.pm, kB.pm, "мкг/м³"]];
    tiles.forEach(([n, now, vs, vb, u], i) => { const x = 14 + i * 252, y = 106, d = vb ? (vs / vb - 1) * 100 : 0;
      rr(c, x, y, 240, 150, 10); c.fillStyle = "#14203a"; c.fill(); txt(c, n, x + 14, y + 22, { f: F(16, 700), c: "#94a3b8" }); txt(c, now, x + 14, y + 62, { f: F(30, 800), c: "#ffffff" });
      txt(c, `${fx(vs, i === 1 || i === 2 ? 1 : 1)} ${u}`, x + 14, y + 104, { f: F(20, 800), c: "#e2e8f0" }); txt(c, Math.abs(d) < 0.05 ? "суурь" : `${sgn(d, 1)} %`, x + 226, y + 104, { f: F(20, 800), a: "right", c: Math.abs(d) < 0.05 ? "#64748b" : (d < 0) === (i !== 4) ? "#4ade80" : "#f87171" });
      txt(c, i === 0 ? `өдрийн дундаж ${fx(kS.tt, 1)} мин` : i === 1 ? `PV ${fx(kS.pv, 1)} · гэрэл ${sp(kS.light)} кВт·ц` : i === 2 ? `суурь ${fx(vb, 1)} т` : `оргил ${fx(kS.pmMax, 0)} · MNS 50`, x + 14, y + 134, { f: F(14, 600), c: "#64748b" }); });
    const SP = [["tc", "Тоологч №1, авто/ц", "#38bdf8", [0, 2000]], ["pm", "PM2.5, мкг/м³", "#f97316", [0, Math.max(60, kS.pmMax * 1.1)]], ["el", "Цэвэр ачаалал, кВт", "#a3e635", null]];
    SP.forEach(([k, n, col, rg], i) => { const x = 14, y = 272 + i * 122, w = 680, h = 108; rr(c, x, y, w, h, 8); c.fillStyle = "#0f1a30"; c.fill(); txt(c, n, x + 12, y + 16, { f: F(15, 800), c: col });
      const pts = st.live[k]; let r2 = rg; if (!r2) { let lo = Infinity, hi = -Infinity; pts.forEach(([, v]) => { lo = Math.min(lo, v); hi = Math.max(hi, v); }); r2 = Number.isFinite(lo) ? [Math.max(0, lo * 0.9), hi * 1.05 + 1] : [0, 1]; }
      for (let q = 0; q <= 24; q += 6) { const gx = x + 10 + q / 24 * (w - 20); line(c, gx, y + 26, gx, y + h - 8, 1, "#1e293b"); txt(c, String(q), gx, y + h - 2, { f: F(11, 700), a: "center", c: "#475569", b: "bottom" }); }
      if (k === "pm") { const yy = y + h - 12 - (50 - r2[0]) / (r2[1] - r2[0]) * (h - 40); if (yy > y + 26) line(c, x + 10, yy, x + w - 10, yy, 1.5, "#ef4444", [6, 5]); }
      spark(c, pts, x + 10, y + 28, w - 20, h - 40, [0, 24, r2[0], r2[1]], col, 2.4);
      const nx = x + 10 + st.h / 24 * (w - 20); line(c, nx, y + 26, nx, y + h - 12, 1.5, "#fde047"); txt(c, `${sp(pts.length ? pts[pts.length - 1][1] : 0, k === "pm" ? 0 : 0)}`, x + w - 12, y + 16, { f: F(16, 800), a: "right", c: "#e2e8f0" }); });
    const lx = 710, ly = 272; rr(c, lx, ly, W - lx - 14, 366, 8); c.fillStyle = "#0f1a30"; c.fill(); txt(c, "Мэдрэгчийн урсгал", lx + 12, ly + 18, { f: F(16, 800), c: "#7dd3fc" });
    const rows = [...TC.map((s, i) => [`Тоологч №${i + 1}`, `${sp(m.q * s.w)}`, m.x > 0.95 ? "#ef4444" : m.x > 0.75 ? "#f59e0b" : "#22c55e"]), ...PM.map((s, i) => [`PM2.5 №${i + 1}`, fx(m.pm[i], 0), m.pm[i] > 75 ? "#ef4444" : m.pm[i] > 50 ? "#f97316" : m.pm[i] > 25 ? "#facc15" : "#22c55e"]),
      ["Гэрэлтүүлэг, кВт", fx(m.light, 1), m.light ? "#fde047" : "#475569"], ["Нарны PV, кВт", sp(m.pv), m.pv ? "#facc15" : "#475569"], ["Ц-автобус цэнэг, кВт", sp(m.ebus), m.ebus ? "#a3e635" : "#475569"], ["Нарны өндөр, °", fx(m.alt, 1), m.alt > 0 ? "#fde047" : "#64748b"]];
    rows.forEach(([n, v, col], i) => { const y = ly + 46 + i * 29; c.fillStyle = col; c.beginPath(); c.arc(lx + 18, y, 6, 0, TAU); c.fill(); txt(c, n, lx + 32, y, { f: F(15, 700), c: "#cbd5e1" }); txt(c, v, W - 26, y, { f: F(16, 800), a: "right", c: "#ffffff" }); });
    mon.refresh();
  }
  function chartUpd() {
    const k = X.p.sens, S = SENS[k] || SENS.tc;
    if (st.chartK !== k) { st.chartK = k; const lines = k === "pm" ? [{ y: 50, n: "MNS 4585: 50", c: "#dc2626" }, { y: 15, n: "ДЭМБ: 15", c: "#16a34a" }] : k === "tc" ? [{ y: 1700 * TC[0].w, n: "Багтаамж", c: "#dc2626" }] : [];
      X.chartCfg({ x: "Цаг", y: S.y, xr: [0, 24], yr: S.yr, lines, type: "line", series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "Суурь загвар", c: "#94a3b8" }] }); }
    const b = scen(true), base = []; for (let i = 0; i <= 48; i++) base.push([i / 2, +S.get(model(Math.min(23.99, i / 2), b)).toFixed(3)]);
    X.plotSet(0, st.live[k] || []); X.plotSet(1, base);
  }
  function conclude() {
    const s = st.kS, b = st.kB, d = (a, z) => z ? (a / z - 1) * 100 : 0;
    X.result(`<b>Өдрийн KPI</b> (${X.p.season === "win" ? "өвөл" : "зун"}): оргил цагийн аялах хугацаа <b>${fx(s.ttPk, 1)} мин</b> (${sgn(d(s.ttPk, b.ttPk), 1)} %), цахилгаан <b>${fx(s.el, 1)} МВт·ц</b> (${sgn(d(s.el, b.el), 1)} %), CO₂ <b>${fx(s.co2, 1)} т</b> (${sgn(d(s.co2, b.co2), 1)} %), PM2.5 <b>${fx(s.pm, 0)} мкг/м³</b> (${sgn(d(s.pm, b.pm), 1)} %, MNS 4585:2016 24 ц хэм хэмжээ 50). ` +
      (X.p.ebus ? "Цахилгаан автобус орон нутгийн PM2.5-ыг бууруулдаг ч нүүрсний эх үүсвэртэй сүлжээнд (≈1.1 кг CO₂/кВт·ц) CO₂-ын хэмнэлт бараг гарахгүй. " : "") + (X.p.season === "win" ? "Өвөл PM2.5-ын гол эх үүсвэр нь халаалт тул тээврийн арга хэмжээний нөлөө хязгаарлагдмал." : ""));
  }
  function triCount() { let n = 0; (X.p.lod === "1" ? [lod1G] : [lod2G, pvI]).forEach((g) => g.traverse((o) => { if (!o.isMesh || !o.visible) return; const geo = o.geometry, c = geo.index ? geo.index.count : geo.attributes.position.count; n += c / 3 * (o.isInstancedMesh ? o.count : 1); })); return Math.round(n); }
  function refresh() {
    busBase.copy(X.col(X.p.ebus ? "#16a34a" : "#facc15")); st.kd = -1;
    const l2 = X.p.lod !== "1"; lod1G.visible = !l2; lod2G.visible = l2; pvI.visible = l2 && !!X.p.pv; st.tris = triCount();
    st.kS = daily(scen(false)); st.kB = daily(scen(true)); sensorsUpd(); chartUpd(); drawMon(); conclude();
  }
  function visuals(dt) {
    const m = st.cur; if (!m) return; const n = m.night;
    // ACES тон буулгалттай гэрэлтэй орчинд шөнийг харуулахын тулд загварын материалыг хүчтэй бараантуулна
    const kd = 1 - 0.94 * Math.sqrt(n); if (Math.abs(kd - st.kd) > 0.002) { st.kd = kd; for (const [mm, base] of DARK) { mm.color.copy(base).multiplyScalar(kd); mm.envMapIntensity = 0.15 + 0.85 * kd; } }
    for (const wm of WMv) wm.emissiveIntensity = n * 1.4;
    const lamp = m.light > 0 ? (X.p.dim && (m.h >= 23 || m.h < 6) ? 0.4 : 1) : 0; lampM.emissiveIntensity = 2.2 * lamp; coneM.opacity = 0.16 * lamp;
    // гэрлэн дохио: ногоон гэрлийн хувь (дасан зохицох — урсгалд тааруулна)
    st.sig = (st.sig + dt / 6) % 1; const gA = X.p.sig ? clamp(0.45 + 0.3 * (m.x - 0.5), 0.45, 0.75) : 0.55, ph = st.sig;
    SIG.forEach((L3, j) => { const avenue = j === 0 ? ph : (ph + 0.5) % 1, s = avenue < gA - 0.06 ? 2 : avenue < gA ? 1 : 0; L3.forEach((mm, i) => (mm.emissiveIntensity = i === s ? 2.2 : 0.05)); });
    // машинууд: идэвхтэй тоо ∝ урсгал, хурд ∝ 1/аялах хугацаа
    const act = m.q / 1800, v = clamp(COR / (m.tt / 60) / 40, 0.12, 1.2) * 0.9, m4 = st.m4 || (st.m4 = new T.Matrix4()), q4 = st.q4 || (st.q4 = new T.Quaternion()), qz = st.qz || (st.qz = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2)), v3 = st.v3 || (st.v3 = new T.Vector3()), one = st.one || (st.one = new T.Vector3(1, 1, 1));
    car.forEach((c, i) => { const ln = LANES[c.lane], side = ln[0] === 1, L = side ? PZ1 - PZ0 : PX1 - PX0, show = (i / NCAR) < (side ? act * 0.55 : act) * 1.0;
      c.s = (c.s + dt * v * (side ? 0.7 : 1) / L) % 1; const u = ln[2] > 0 ? c.s : 1 - c.s;
      if (!show) { m4.makeScale(0, 0, 0); } else if (side) m4.compose(v3.set(ln[1], PH, PZ0 + 0.05 + u * (L - 0.1)), qz, one); else m4.compose(v3.set(PX0 + 0.05 + u * (L - 0.1), PH, ln[1]), q4, one);
      carI.setMatrixAt(i, m4); });
    carI.instanceMatrix.needsUpdate = true;
    buses.forEach((b) => { b.s = (b.s + dt * v / (PX1 - PX0)) % 1; const u = b.dir > 0 ? b.s : 1 - b.s; b.g.position.set(PX0 + 0.05 + u * (PX1 - PX0 - 0.1), PH, b.dir > 0 ? 0.21 : -0.21); });
  }

  const inst = {
    title: "Хотын дижитал ихэр: мэдрэгчийн урсгал, ухаалаг хотын хувилбар, KPI",
    goal: "Улаанбаатарын төвийн хэсгийн (550 × 325 м, М 1:500) <b>3D дижитал ихэр</b> дээр хөдөлгөөн тоологч, PM2.5 станц, барилгын ухаалаг тоолуурын шууд өгөгдлийг 24 цагийн туршид хянаж, <b>дасан зохицох гэрлэн дохио, гэрэлтүүлгийн бүдгэрүүлэлт, цахилгаан автобус, дээврийн нарны цахилгаан</b> хувилбаруудын нөлөөг аялах хугацаа, цахилгаан, CO₂, PM2.5 гэсэн KPI-аар суурь хувилбартай харьцуулах; LOD1/LOD2 загварын нарийвчлалыг үнэлэх.",
    kit: ["3D хотын загвар (CityGML LOD1 — блок, LOD2 — дээвэр, фасад, PV хавтан), 16 барилга", "Хөдөлгөөн тоологч ×4, PM2.5 агаарын чанарын станц ×3, барилгын ухаалаг тоолуур ×16", "Хяналтын самбар (KPI, 24 цагийн урсгал)", "Гудамжны гэрэлтүүлэг (коридорт 160 гэрэл × 150 Вт), гэрлэн дохио ×6 уулзвар", "Хотын автобусны парк 20 (дизель / цахилгаан)"],
    theory: "<p><b>Хөдөлгөөн</b>: BPR төрлийн функц t = t<sub>0</sub>[1 + α(v/c)<sup>β</sup>] (хотын гол гудамжид тааруулсан α = 0.6, β = 5; АНУ-ын стандарт BPR: 0.15, 4) (3 км, 40 км/ц) + уулзварын саатал d = 25 с·(1 + 3x<sup>4</sup>) × 6 уулзвар; дасан зохицох гэрлэн дохио (SCATS төрлийн) багтаамжийг +6 %, сааталыг −15 % болгоно.</p>" +
      "<p><b>PM2.5</b> = суурь + (халаалт·w<sub>h</sub> + 0.014·q·w<sub>t</sub>)·k<sub>инв</sub>; өвөл халаалтын (гэр хороолол, зуух) ялгарал орой 20–23 цагт оргилж, шөнийн температурын инверси (k ≈ 1.8) бохирдлыг хуримтлуулна. Цахилгаан автобус тээврийн PM2.5-ын 30 %-ийг арилгана. Хэм хэмжээ: MNS 4585:2016 — 24 цагийн дундаж 50 мкг/м³, ДЭМБ (2021) — 15.</p>" +
      "<p><b>Эрчим хүч</b>: P = ΣA<sub>i</sub>·q<sub>i</sub>(t) (оффис 8–44, орон сууц 4–18, эмнэлэг 30–35 Вт/м²) + гэрэлтүүлэг (бүдгэрүүлэлт 23–06 цагт 40 %) + цахилгаан автобусны шөнийн цэнэглэлт (20 × 180 км × 1.3 кВт·ц/км) − PV. PV = P<sub>оргил</sub>·sin(α)<sup>1.15</sup>·K<sub>t</sub>·PR, нарны өндөр sin α = sinφ·sinδ + cosφ·cosδ·cosω (φ = 47.9°, δ = −21° / +21.5°).</p>" +
      "<p><b>CO₂</b> = E<sub>цахилгаан</sub>·1.1 кг/кВт·ц (нүүрсний ТЦС) + авто·км·0.19 кг + дизель автобус 1.07 кг/км. <b>LOD</b>: LOD1 — хавтгай дээвэртэй блок (12 гурвалжин/барилга), LOD2 — дээврийн хэлбэр, фасад, дээврийн тоноглол.</p>",
    safety: "Мэдрэгчийн өгөгдөл хувийн нууцтай (камер, утасны байршил) холбогдох тул нэрийг нь нууцалж, «Хувь хүний мэдээлэл хамгаалах тухай хууль»-ийн дагуу боловсруулна. Ухаалаг гэрлэн дохио, гэрэлтүүлгийн удирдлага нь кибер халдлагаас хамгаалагдсан, гар удирдлагад шилжих нөөц горимтой байх ёстой.",
    steps: ["Өдрийн цагийг гүйлгэж (▶) мэдрэгчийн шууд урсгал, KPI самбарыг ажиглах", "Өвөл ба зуныг сольж PM2.5 ба нарны цахилгааны ялгааг харьцуулах", "Ухаалаг шийдлүүдийг нэг нэгээр нь асааж KPI-ын өөрчлөлтийг суурьтай харьцуулах", "Мэдрэгч (тоологч, PM2.5 станц, тоолуур) дээр товшиж графикийг солих", "LOD1/LOD2-ын нарийвчлал ба гурвалжны тоог харьцуулах", "Хувилбаруудыг хүснэгтэд бүртгэж, хамгийн үр ашигтай багцыг үндэслэх"],
    params: [
      { k: "hour", n: "Цаг", u: "ц", min: 0, max: 23, step: 1, v: 8 },
      { k: "season", n: "Улирал", opts: [["win", "Өвөл — 1-р сар (−22 °C, халаалтын улирал)"], ["sum", "Зун — 7-р сар (+18 °C)"]], v: "win" },
      { k: "sig", n: "Дасан зохицох гэрлэн дохио", bool: true, v: false },
      { k: "dim", n: "Гэрэлтүүлгийн ухаалаг бүдгэрүүлэлт", bool: true, v: false },
      { k: "ebus", n: "Цахилгаан автобусны парк (20)", bool: true, v: false },
      { k: "pv", n: "Дээврийн нарны цахилгаан (3.2 МВт оргил)", bool: true, v: false },
      { k: "lod", n: "Загварын нарийвчлал", opts: [["2", "LOD2 — дээвэр, фасад, PV"], ["1", "LOD1 — блок загвар"]], v: "2" },
      { k: "sens", n: "Графикийн мэдрэгч", opts: Object.entries(SENS).map(([k, s]) => [k, s.n]), v: "tc" },
    ],
    actions: [{ k: "play", n: "Түр зогсоох", icon: "pause", pri: true }, { k: "day", n: "Өдрийг бүтэн тооцох", icon: "timer" }, { k: "rec", n: "KPI бүртгэх", icon: "rec" }],
    chart: { x: "Цаг", y: "Урсгал, авто/ц", xr: [0, 24], series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "Суурь загвар", c: "#94a3b8" }] },
    cols: ["Улирал", "Хувилбар", "Оргил t, мин", "Цахилгаан, МВт·ц", "Гэрэл, кВт·ц", "PV, МВт·ц", "CO₂, т", "PM2.5 24ц", "LOD"],
    view: { pos: [-0.35, 8.9, 15.8], target: [-0.35, 0.9, -0.2] },
    reset() { st.h = +X.p.hour; st.run = true; st.chartK = ""; for (const k of Object.keys(st.live)) st.live[k] = []; for (let i = 0; i <= Math.floor(st.h * 4); i++) sample(i / 4); st.last = Math.floor(st.h * 4);
      X.act("play", { n: "Түр зогсоох", icon: "pause", on: true }); refresh(); st.dirty = false; },
    onParam(k, v) {
      if (k === "hour") { if (Math.floor(st.h) !== +v) { st.h = +v; for (const q of Object.keys(st.live)) st.live[q] = []; for (let i = 0; i <= Math.floor(st.h * 4); i++) sample(i / 4); st.last = Math.floor(st.h * 4); } X.step(0); }
      else if (k === "season") { X.step(1); for (const q of Object.keys(st.live)) st.live[q] = []; for (let i = 0; i <= Math.floor(st.h * 4); i++) sample(i / 4); }
      else if (k === "sig" || k === "dim" || k === "ebus" || k === "pv") X.step(2);
      else if (k === "lod") X.step(4);
      else if (k === "sens") { X.step(3); st.chartK = ""; }
      st.dirty = true;
    },
    onAction(k) {
      if (k === "play") { st.run = !st.run; X.act("play", { n: st.run ? "Түр зогсоох" : "24 цаг гүйлгэх", icon: st.run ? "pause" : "play", on: st.run }); X.step(0); }
      else if (k === "day") { fillDay(); st.dirtyChart = true; X.step(0); X.note("Өдрийн 96 хэмжилт (15 мин тутам) бэлэн"); }
      else if (k === "rec") { const s = st.kS, tg = [X.p.sig && "дохио", X.p.dim && "гэрэл", X.p.ebus && "ц-автобус", X.p.pv && "PV"].filter(Boolean).join("+") || "суурь";
        X.row([X.p.season === "win" ? "Өвөл" : "Зун", tg, fx(s.ttPk, 1), fx(s.el, 1), String(Math.round(s.light)), fx(s.pv, 1), fx(s.co2, 1), fx(s.pm, 0), "LOD" + X.p.lod]); X.step(5); }
    },
    tick(dt) {
      st.t += dt;
      if (st.run) { const h0 = st.h; st.h += dt * 0.8; if (st.h >= 24) { st.h -= 24; for (const q of Object.keys(st.live)) st.live[q] = []; st.last = -1; }
        const qn = Math.floor(st.h * 4); while (st.last < qn) { st.last++; sample(st.last / 4); st.dirtyChart = true; }
        if (Math.floor(st.h) !== Math.floor(h0)) X.setParam("hour", Math.floor(st.h)); }
      if (st.dirty) { st.dirty = false; st.dirtyChart = false; refresh(); }
      else if (st.dirtyChart) { st.dirtyChart = false; sensorsUpd(); chartUpd(); drawMon(); }
      visuals(dt);
    },
    read() {
      const m = st.cur, s = st.kS; if (!m || !s) return [];
      return [["Цаг", `${String(Math.floor(st.h)).padStart(2, "0")}:${String(Math.floor((st.h % 1) * 60)).padStart(2, "0")}`], ["Урсгал / v/c", `${sp(m.q)} / ${fx(m.x, 2)}`, "авто/ц"], ["Аялах хугацаа (3 км)", fx(m.tt, 1), "мин"],
        ["PM2.5 станц 1/2/3", m.pm.map((v) => fx(v, 0)).join(" / "), "мкг/м³"], ["Цахилгаан (цэвэр)", sp(m.net), "кВт"], ["Нарны PV / гэрэлтүүлэг", `${sp(m.pv)} / ${fx(m.light, 1)}`, "кВт"],
        ["Өдөр: цахилгаан / CO₂", `${fx(s.el, 1)} / ${fx(s.co2, 1)}`, "МВт·ц / т"], ["Өдөр: PM2.5 дундаж", fx(s.pm, 0), "мкг/м³"], ["Нийт талбай (GFA)", sp(GFA), "м²"], [`LOD${X.p.lod} гурвалжин`, sp(st.tris), ""]];
    },
    busy: () => st.run,
    snap: () => ({ h: +st.h.toFixed(3), run: st.run }),
    dispose() { for (const wm of WMv) wm.emissiveMap?.dispose(); }, // core нь зөвхөн .map-ыг чөлөөлдөг
    load(s) { if (!s) return; st.h = clamp(+s.h || 0, 0, 23.99); st.run = !!s.run; X.act("play", { n: st.run ? "Түр зогсоох" : "24 цаг гүйлгэх", icon: st.run ? "pause" : "play", on: st.run });
      for (const q of Object.keys(st.live)) st.live[q] = []; for (let i = 0; i <= Math.floor(st.h * 4); i++) sample(i / 4); st.last = Math.floor(st.h * 4); st.dirty = true; },
  };
  return inst;
};

L.sim("urban", (X, mode, sub) => (MODES[mode] || MODES.plan)(X, sub));
})();
