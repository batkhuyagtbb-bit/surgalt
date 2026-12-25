/* surgalt.mn — лабораторийн хөдөлгүүр «gisc»: GIS-ийн дүрслэл, шинжилгээ, вэб газрын зураг (салбар gislab, carto). SGGeoKit дээр; SGGeoData ашиглахгүй —
   газар, суурин, дүүрэг, үзэгдэл бүгд seed-ээр үүсгэсэн ЗОХИОМОЛ сургалтын өгөгдөл (орон нутгийн тэгш өнцөгт координат, м: x — зүүн, y — хойд).
   3D тайз: зүүн талд G.board газрын зураг, баруун талд сэдэвт 3D загвар (призм зураг, гадарга, орон зай-цагийн куб, хавтангийн пирамид, сервер-клиент).
   time  — хотын тэлэлт / царцааны тархалт: цаг хугацааны гулсуур, анимац, цонхоор шүүх, орон зай-цагийн куб (x, y, t), талбайн өсөлтийн хурд, төвийн шилжилт.
   web   — хавтангийн пирамид (z = 0…18), z/x/y тооцоо (XYZ ба TMS), м/пиксел, масштаб, дэлгэцэд ачаалах хавтан, растер ба вектор хавтангийн хэмжээ,
           хугацаа, кэш; давхарга асаах, попап; клиент → сервер хүсэлтийн 3D бүдүүвч.
   viz   — Бертены дүрслэлийн хувьсагч (байршил, хэмжээ, өнгөний тодрол, өнгө, хэлбэр, бүтэц, чиглэл) × өгөгдлийн төрөл (нэрлэсэн, эрэмбэ, тоон);
           унших туршилт (хариулт, хугацаа), өнгөний схем, өнгөний харалган байдлын симуляц (ΔE).
   ai    — DBSCAN (eps, minPts, k-зайн муруй), Гетис–Ордын Gi* халуун цэг (зайн зурвас), машин сургалтаар орон зайн таамаг (OLS, kNN), санамсаргүй ба
           орон зайн блокийн хөндлөн шалгалт, сургалтын өгөгдлийн хэмжээ × RMSE.
   inter — масштаб (z)-аас хамаарах шошго, тэмдэг, ерөнхийлөлт (Дуглас–Пойкер), шошгоны давхцал, попап, давхарга асаах, шүүлтүүр; 3D гадарга дээр харагдах хүрээ.
   thema — хороплет: тоо ба нягт (хэвийнжүүлэлт), ангиллын арга (тэнцүү, квантиль, Женкс, стандарт хазайлт), ангийн тоо, GVF, өнгөний шатлал, MAUP. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, lerp, nf, nfi, pack, seed0, tx, mixc } = KIT, { rx, hash } = BIZ;
const { terrain, grid, gstats, classOf, classify, cmapHex, h2r, catPal, bil } = GK;
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;

/* ======================= нийтлэг туслах ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const sgn = (v, d = 1) => (Number.isFinite(v) ? (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), d) : "—");
const km = (m, d = 1) => nf(m / 1000, d);
const ix = (list, v) => Math.max(0, list.indexOf(v));

/* ---------- хавтгай геометр (м) ---------- */
const parea = (r) => { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); };
const cent = (r) => r.reduce((s, q) => [s[0] + q[0] / r.length, s[1] + q[1] / r.length], [0, 0]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segD(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1) : 0;
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
const inPoly = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j];
  if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

/* ---------- канвас ---------- */
function frame(ext, x, y, w, h, pad = 10) {
  const s = Math.min((w - 2 * pad) / (ext[2] - ext[0]), (h - 2 * pad) / (ext[3] - ext[1])), ox = x + (w - (ext[2] - ext[0]) * s) / 2, oy = y + (h - (ext[3] - ext[1]) * s) / 2;
  return { s, ext, x, y, w, h, ox, oy, W: (ext[2] - ext[0]) * s, H: (ext[3] - ext[1]) * s, X: (v) => ox + (v - ext[0]) * s, Y: (v) => oy + (ext[3] - v) * s };
}
const ringP = (c, F, r) => { r.forEach((p, i) => (i ? c.lineTo(F.X(p[0]), F.Y(p[1])) : c.moveTo(F.X(p[0]), F.Y(p[1])))); c.closePath(); };
function fillR(c, F, r, fill, stroke, lw = 1) { if (!r || r.length < 3) return; c.beginPath(); ringP(c, F, r); if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = "round"; c.stroke(); } }
function strokeL(c, F, l, color, lw = 2, dash) { if (!l || l.length < 2) return; c.beginPath(); l.forEach((p, i) => (i ? c.lineTo(F.X(p[0]), F.Y(p[1])) : c.moveTo(F.X(p[0]), F.Y(p[1]))));
  c.strokeStyle = color; c.lineWidth = lw; c.lineJoin = c.lineCap = "round"; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
function dot(c, x, y, r, fill, stroke = "#ffffff", lw = 1.5) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
function sbar(c, F, x, y, ink = "#0f172a", frac = 0.24) {
  const want = F.W * frac / F.s, m = 10 ** Math.floor(Math.log10(Math.max(want, 1e-6))), r = want / m, v = (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * m, L1 = v * F.s;
  for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? "#ffffff" : "#1f2937"; c.fillRect(x + L1 * k / 4, y, L1 / 4, 6); } c.strokeStyle = "#1f2937"; c.lineWidth = 1; c.strokeRect(x, y, L1, 6);
  tx(c, v >= 1000 ? nf(v / 1000) + " км" : nf(v) + " м", x + L1 + 6, y + 3, { s: 13, w: 700, c: ink, halo: "rgba(255,255,255,.85)" });
}
function north(c, x, y, s = 1) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, -14 * s); c.lineTo(7 * s, 8 * s); c.lineTo(0, 3 * s); c.lineTo(-7 * s, 8 * s); c.closePath();
  c.fillStyle = "#0f172a"; c.fill(); c.strokeStyle = "#ffffff"; c.lineWidth = 1.2; c.stroke(); tx(c, "Х", 0, -22 * s, { s: 12 * s, w: 800, a: "center" }); c.restore(); }
function box(c, x, y, w, h, ttl, o = {}) { c.fillStyle = o.bg || "#ffffff"; c.fillRect(x, y, w, h); c.strokeStyle = o.line || "#cbd5e1"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (ttl) { c.fillStyle = o.hd || "#f1f5f9"; c.fillRect(x + 1, y + 1, w - 2, 26); tx(c, ttl, x + 9, y + 14, { s: 14, w: 800, c: "#0f172a", max: w - 18 }); return y + 38; } return y + 10; }
function lns(c, L0, x, y, w, lh = 20, s = 14) { for (const q of L0) { if (!q) { y += lh * 0.5; continue; } const [t, col, wt] = Array.isArray(q) ? q : [q];
  tx(c, t, x, y, { s, w: wt || 600, c: col || "#1e293b", max: w }); y += lh; } return y; }
function title(c, W, t, sub) { c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 34); tx(c, t, 12, 17, { s: 17, w: 800, c: "#f8fafc", max: W * 0.64 });
  if (sub) tx(c, sub, W - 12, 17, { s: 13, w: 600, c: "#cbd5e1", a: "right", max: W * 0.33 }); }
function wrapT(c, s, x, y, w, lh, o = {}) { c.font = FNT(o.s || 14, o.w || 600); const words = String(s).split(" "); let ln = ""; c.fillStyle = o.c || "#1e293b"; c.textAlign = "left";
  c.textBaseline = "middle"; for (const wd of words) { const t = ln ? ln + " " + wd : wd; if (c.measureText(t).width > w && ln) { c.fillText(ln, x, y); y += lh; ln = wd; } else ln = t; }
  if (ln) { c.fillText(ln, x, y); y += lh; } return y; }
function legendCol(c, x, y, w, h, fn, lo, hi, unit) { for (let i = 0; i < w; i++) { c.fillStyle = fn(i / (w - 1)); c.fillRect(x + i, y, 1, h); }
  c.strokeStyle = "#475569"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); tx(c, lo, x, y + h + 10, { s: 12, w: 700 }); tx(c, hi + (unit ? " " + unit : ""), x + w, y + h + 10, { s: 12, w: 700,
    a: "right" }); }

/* ---------- 3D туслах ---------- */
// тайзны байрлал: самбар зүүн урд, 3D загвар баруун талд (тавцан x ∈ [−8, 8], z ∈ [−3.5, 3.5])
const BRD = { w: 7.3, at: [-2.75, 0, 1.75] };
const RA = { at: [3.75, 0, -0.2], w: 4.5, d: 2.8 };
const camView = (K, h = 7.6, ty = 1.25) => K.view({ w: 13.6, h, target: [0.05, ty, 0.1], dir: [0, 0.66, 1] });
// хэвтээ канвас хавтан (газрын зураг) — дарж томоор харна
function mkPlane(X, K, o) {
  const W = o.w, D = o.d, cw = o.cw || (K.small ? 512 : 768), ch = Math.round(cw * D / W), cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
  const ctx = cv.getContext("2d"), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4; const par = o.parent || K.root;
  const geo = new T.PlaneGeometry(W, D), mat = new T.MeshBasicMaterial({ map: tex, transparent: o.op != null, opacity: o.op ?? 1, side: T.DoubleSide, depthWrite: o.op == null, toneMapped: false });
  const m = new T.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(o.at[0], o.y ?? 0.2, o.at[2]); m.userData.zoom = cv; m.renderOrder = o.ro || 0; par.add(m);
  if (o.name) X.tag(m, o.name + " — дарж томоор харах");
  return { mesh: m, cv, ctx, W: cw, H: ch,
    draw(fn) { ctx.clearRect(0, 0, cw, ch); try { fn(ctx, cw, ch); } catch (e) { console.error(e); } tex.needsUpdate = true; },
    dispose() { par.remove(m); geo.dispose(); mat.dispose(); tex.dispose(); } };
}
// призм зураг: полигон бүрийг босоо гаргана (ExtrudeGeometry — зөвхөн нэгж солигдоход дахин үүснэ); set(i, өндөр, өнгө)
function mkPrisms(X, K, o) {
  const g = new T.Group(), E = o.ext, sx = o.w / (E[2] - E[0]), sz = o.d / (E[3] - E[1]); g.position.set(o.at[0], 0.13, o.at[2]); K.root.add(g);
  const base = K.plate(o.w + 0.3, o.d + 0.3, "#334155", { h: 0.12 }); base.position.set(o.at[0], 0, o.at[2]); K.root.add(base);
  let ms = [], geos = [];
  const lx = (x) => (x - E[0]) * sx - o.w / 2, ly = (y) => (y - E[1]) * sz - o.d / 2;
  const P = { g, ms, lx, lz: (y) => -ly(y),
    build(rings, name, pick) {
      ms.forEach((m) => g.remove(m)); geos.forEach((q) => q.dispose()); ms = P.ms = []; geos = [];
      rings.forEach((r, i) => { const c = cent(r), sh = new T.Shape(r.map((p) => new T.Vector2(lx(c[0] + (p[0] - c[0]) * 0.97), ly(c[1] + (p[1] - c[1]) * 0.97))));
        const geo = new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geos.push(geo);
        const m = new T.Mesh(geo, X.mat("#cbd5e1")); m.castShadow = m.receiveShadow = true; m.scale.y = 0.05; g.add(m); ms.push(m);
        X.tag(m, name(i), pick ? () => pick(i) : undefined); });
    },
    set(i, h, hex, e) { const m = ms[i]; if (!m) return; m.scale.y = Math.max(0.01, h); m.material = X.mat(hex, e ? { e: hex, ei: 0.35 } : undefined); },
    dispose() { K.root.remove(g); K.root.remove(base); geos.forEach((q) => q.dispose()); } };
  return P;
}
// DEM — kit-ийн terrain-аас тэгш өнцөгт хэсэг (w × h нүд); seed|kind-аар кэштэй
const DC = new Map();
function dem(seed, kind, w, h, cell) {
  const key = [seed, kind, w, h, cell].join("|"); let g = DC.get(key); if (g) return g;
  const t = terrain(seed, { n: w, kind, cell }), j0 = (t.h - h) >> 1; g = grid(w, h, 0, cell); g.a.set(t.a.subarray(j0 * w, (j0 + h) * w)); g.kind = kind;
  DC.set(key, g); if (DC.size > 6) DC.delete(DC.keys().next().value); return g;
}
const LEL = GK.lut("elev"), hyp = (lo, rng) => (z) => { const q = Math.round(clamp((z - lo) / (rng || 1), 0, 1) * 150 + 20) * 3; return [LEL[q], LEL[q + 1], LEL[q + 2]]; };
// Terrain-ийн локал координат (T.g дотор) — K.inst-ийн parent = T.g үед
const tLoc = (T0, i, j, lift = 0) => { const g = T0.grid(); return [-T0.W / 2 + T0.W * i / (g.w - 1), T0.yOf(bil(g, i, j)) + lift, -T0.D / 2 + T0.D * j / (g.h - 1)]; };

const M = {};

/* ======================= thema — хороплет: хэвийнжүүлэх, ангиллын арга, ангийн тоо, өнгө, MAUP ======================= */
const TX = 8, TY = 6, TEXT = [0, 0, 48000, 30000];
const VRK = ["cnt", "dens", "chg"], VRN = { cnt: "Хүн амын тоо", dens: "Хүн амын нягт", chg: "Өөрчлөлт 2010–2020" }, VRU = { cnt: "хүн", dens: "хүн/км²", chg: "%" };
const MTK = ["eq", "quant", "jenks", "sd"], MTN = { eq: "Тэнцүү завсар", quant: "Квантиль", jenks: "Байгалийн хил (Женкс)", sd: "Стандарт хазайлт" };
const RPK = ["seq", "seqm", "div", "qual"], RPN = { seq: "Дараалсан (нэг өнгө)", seqm: "Дараалсан (олон өнгө)", div: "Хоёр туйлт", qual: "Ангиллын (чанарын)" };
const AGK = ["a1", "a2", "a2s"], AGN = { a1: "Хороо (48)", a2: "2×2 нэгтгэл (12)", a2s: "Шилжүүлсэн нэгтгэл (20)" };
const warp = (t, a) => { const u = 2 * t - 1; return (Math.sign(u) * Math.abs(u) ** a + 1) / 2; };
function distData(seed) {
  const R = rx(hash(seed, "dist")), W = TEXT[2], H = TEXT[3], xs = [], ys = [], V = [];
  for (let i = 0; i <= TX; i++) xs.push(warp(i / TX, 1.75) * W); for (let j = 0; j <= TY; j++) ys.push(warp(j / TY, 1.6) * H);
  for (let j = 0; j <= TY; j++) { const row = []; for (let i = 0; i <= TX; i++) {
    const dx = i > 0 && i < TX ? Math.min(xs[i] - xs[i - 1], xs[i + 1] - xs[i]) : 0, dy = j > 0 && j < TY ? Math.min(ys[j] - ys[j - 1], ys[j + 1] - ys[j]) : 0;
    row.push([xs[i] + (R() - 0.5) * 0.55 * dx, ys[j] + (R() - 0.5) * 0.55 * dy]); } V.push(row); }
  const c1 = [W * (0.47 + 0.08 * (R() - 0.5)), H * (0.5 + 0.1 * (R() - 0.5))], c2 = [W * (0.76 + 0.06 * R()), H * (0.22 + 0.14 * R())], C = [];
  for (let j = 0; j < TY; j++) for (let i = 0; i < TX; i++) {
    const r = [V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]], c = cent(r), a = parea(r), r1 = dist(c, c1), r2 = dist(c, c2);
    const d = 7800 * Math.exp(-r1 / 2600) + 2100 * Math.exp(-r2 / 1700) + 18, pop = Math.round(d * a / 1e6 * Math.exp(0.22 * R.g()));
    const gr = (r1 < 2800 ? -0.05 : r1 < 9000 ? 0.12 + 0.3 * (r1 - 2800) / 6200 : 0.3 - 0.45 * Math.min(1, (r1 - 9000) / 9000)) + (r2 < 3500 ? 0.2 : 0) + 0.06 * R.g();
    C.push({ i, j, pop, pop0: Math.max(1, Math.round(pop / (1 + clamp(gr, -0.4, 0.9)))), a });
  }
  return { V, C };
}
function blockRing(V, i0, i1, j0, j1) { const r = [];
  for (let i = i0; i <= i1 + 1; i++) r.push(V[j0][i]); for (let j = j0 + 1; j <= j1 + 1; j++) r.push(V[j][i1 + 1]);
  for (let i = i1; i >= i0; i--) r.push(V[j1 + 1][i]); for (let j = j1; j > j0; j--) r.push(V[j][i0]); return r; }
function aggUnits(Dd, ag) {
  const cg = ag === "a2" ? [[0, 1], [2, 3], [4, 5], [6, 7]] : ag === "a2s" ? [[0, 0], [1, 2], [3, 4], [5, 6], [7, 7]] : Array.from({ length: TX }, (_, i) => [i, i]);
  const rg = ag === "a2" ? [[0, 1], [2, 3], [4, 5]] : ag === "a2s" ? [[0, 0], [1, 2], [3, 4], [5, 5]] : Array.from({ length: TY }, (_, j) => [j, j]), U = [];
  for (const [j0, j1] of rg) for (const [i0, i1] of cg) { let pop = 0, pop0 = 0, a = 0;
    for (const q of Dd.C) if (q.i >= i0 && q.i <= i1 && q.j >= j0 && q.j <= j1) { pop += q.pop; pop0 += q.pop0; a += q.a; }
    U.push({ ring: blockRing(Dd.V, i0, i1, j0, j1), pop, pop0, a }); }
  return U;
}
const vOf = (u, vr) => (vr === "cnt" ? u.pop : vr === "dens" ? u.pop / (u.a / 1e6) : (u.pop - u.pop0) / u.pop0 * 100);
const clsOf = (v, br) => { const c = classOf(v, br); return c >= 0 ? c : v <= br[0] ? 0 : br.length - 2; };
function gvf(vals, br) { const n = vals.length, k = br.length - 1, m = vals.reduce((s, v) => s + v, 0) / n, S = new Array(k).fill(0), N = new Array(k).fill(0); let sdam = 0, sdcm = 0;
  vals.forEach((v) => { const c = clsOf(v, br); S[c] += v; N[c]++; sdam += (v - m) ** 2; }); vals.forEach((v) => { const c = clsOf(v, br); sdcm += (v - S[c] / N[c]) ** 2; });
  return sdam > 0 ? 1 - sdcm / sdam : 1; }
function rampCols(rp, k, br) {
  if (rp === "qual") return catPal(k);
  if (rp === "div") { const mx = Math.max(Math.abs(br[0]), Math.abs(br[k])) || 1; return Array.from({ length: k }, (_, q) => cmapHex("div", clamp((br[q] + br[q + 1]) / 2 / mx, -1, 1))); }
  if (rp === "seqm") return Array.from({ length: k }, (_, q) => cmapHex("viridis", 0.95 - 0.88 * q / Math.max(1, k - 1)));
  return Array.from({ length: k }, (_, q) => mixc("#eef4ff", "#1e3a8a", 0.06 + 0.94 * q / Math.max(1, k - 1)));
}
const fmtV = (v, vr) => (vr === "cnt" ? nfi(v) : vr === "dens" ? (v >= 100 ? nfi(v) : nf(v, 1)) : sgn(v, 1));

M.thema = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [], sel: 0 };
  let Dd = null, U = [], cur = null, lastAg = "";
  const brd = G.board(1024, 640, { ...BRD, title: "Сэдэвчилсэн зураг — хороплет" });
  const PR = mkPrisms(X, K, { ...RA, ext: TEXT });
  const lb = K.label("Призм зураг: өндөр = утга, өнгө = анги", [RA.at[0], 2.25, RA.at[2] - RA.d / 2], { wide: true });
  function build() { Dd = distData(st.seed); lastAg = ""; regroup(); }
  function regroup() { if (lastAg !== P.agg) { U = aggUnits(Dd, P.agg); lastAg = P.agg; PR.build(U.map((u) => u.ring), (i) => `Нэгж №${i + 1} — дарж сонгох`, (i) => { st.sel = i; X.setParam("uid", i + 1);
    compute(); }); }
    st.sel = clamp(st.sel, 0, U.length - 1); compute(); }
  function stats(vals, k, m) { const br = classify(vals, k, m), cnt = new Array(k).fill(0); vals.forEach((v) => cnt[clsOf(v, br)]++); return { br, cnt, gvf: gvf(vals, br), empty: cnt.filter((c) => !c).length }; }
  function compute() {
    const vr = P.vr, vals = U.map((u) => vOf(u, vr)), k = clamp(Math.round(+P.k), 3, 7), s = stats(vals, k, P.meth), cls = vals.map((v) => clsOf(v, s.br)), cols = rampCols(P.ramp, k, s.br);
    const all = MTK.map((m) => stats(vals, k, m).gvf), gs = gstats(vals), dv = U.map((u) => vOf(u, "dens"));
    cur = { vr, vals, k, cls, cols, ...s, all, best: MTK[all.indexOf(Math.max(...all))], gs, dsd: gstats(dv).sd, dmx: Math.max(...dv) };
    draw(); prisms();
  }
  function prisms() { const { vals, gs, cls, cols } = cur, rg = (gs.max - gs.min) || 1; vals.forEach((v, i) => PR.set(i, 0.05 + 1.45 * (v - gs.min) / rg, cols[cls[i]], i === st.sel)); }
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, { k, br, cnt, cols, cls, vals, vr } = cur; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H);
    title(c, W, `Хороплет: ${VRN[vr]} · ${MTN[P.meth]} · ${k} анги`, "зохиомол өгөгдөл");
    const F = frame(TEXT, 6, 40, 624, 404, 8); c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H);
    U.forEach((u, i) => fillR(c, F, u.ring, cols[cls[i]], "#475569", 1));
    const su = U[st.sel]; if (su) fillR(c, F, su.ring, null, "#f59e0b", 4);
    if (U.length <= 20) U.forEach((u, i) => { const ce = cent(u.ring); tx(c, fmtV(vals[i], vr), F.X(ce[0]), F.Y(ce[1]), { s: 13, w: 800, a: "center", c: "#0f172a", halo: "rgba(255,255,255,.85)" }); });
    sbar(c, F, F.ox + 10, F.oy + F.H - 16); north(c, F.ox + F.W - 22, F.oy + 34);
    // гистограмм ба ангийн хил
    let y = box(c, 6, 450, 624, 184, `Тархалт (гистограмм) ба ангийн хил — ${VRU[vr]}`); const gs = cur.gs, nb = 18, bw = (gs.max - gs.min) / nb || 1, hb = new Array(nb).fill(0);
    vals.forEach((v) => hb[clamp(Math.floor((v - gs.min) / bw), 0, nb - 1)]++); const hm = Math.max(...hb, 1), x0 = 22, x1 = 614, yb = 612, hh = yb - y - 6,
      Xh = (v) => x0 + (v - gs.min) / ((gs.max - gs.min) || 1) * (x1 - x0);
    hb.forEach((n, q) => { const t = gs.min + (q + 0.5) * bw; c.fillStyle = cols[clsOf(t, br)]; c.fillRect(Xh(gs.min + q * bw) + 1, yb - n / hm * hh, (x1 - x0) / nb - 2, n / hm * hh); });
    c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.strokeRect(x0, y, x1 - x0, yb - y);
    br.forEach((b, q) => { const xx = Xh(b); c.strokeStyle = "#dc2626"; c.lineWidth = 2; c.beginPath(); c.moveTo(xx, y); c.lineTo(xx, yb); c.stroke();
      if (q > 0 && q < br.length - 1) tx(c, fmtV(b, vr), xx, y + 8, { s: 11, w: 700, a: "center", c: "#b91c1c", halo: "#fff" }); });
    tx(c, fmtV(gs.min, vr), x0, yb + 11, { s: 12, w: 700 }); tx(c, fmtV(gs.max, vr), x1, yb + 11, { s: 12, w: 700, a: "right" });
    // домог
    y = box(c, 638, 40, 380, 262, `Домог — ${RPN[P.ramp]}`); const rh = Math.min(30, (250 - 42) / k);
    for (let q = 0; q < k; q++) { const yy = y + q * rh; c.fillStyle = cols[q]; c.fillRect(652, yy - rh * 0.36, 34, rh * 0.72); c.strokeStyle = "#475569"; c.strokeRect(652.5, yy - rh * 0.36, 34, rh * 0.72);
      tx(c, `${fmtV(br[q], vr)} – ${fmtV(br[q + 1], vr)}`, 696, yy, { s: 14, w: 700, max: 220 }); tx(c, `${cnt[q]} нэгж`, 1006, yy, { s: 13, w: 700, a: "right", c: cnt[q] ? "#334155" : "#dc2626" }); }
    y = box(c, 638, 308, 380, 326, "Ангиллын чанар");
    const L1 = [[`GVF (дисперсийн тохирол) = ${nf(cur.gvf, 3)}`, cur.gvf >= 0.8 ? "#15803d" : "#b45309", 800], [`Хоосон анги: ${cur.empty}`, cur.empty ? "#dc2626" : "#334155", 700],
      [`Нэгж: ${U.length} (${AGN[P.agg]})`], [`Дундаж ${fmtV(gs.mean, vr)} · σ ${fmtV(gs.sd, vr)} ${VRU[vr]}`], null, ["GVF арга бүрээр (ижил k):", "#0f172a", 800]];
    MTK.forEach((m, q) => L1.push([`${MTN[m]}: ${nf(cur.all[q], 3)}${m === cur.best ? "  ← хамгийн их" : ""}`, m === P.meth ? "#1d4ed8" : "#334155", m === P.meth ? 800 : 600]));
    y = lns(c, L1, 650, y + 2, 356, 21, 13.5);
    if (su) { const v = (q) => vOf(su, q); lns(c, [null, [`Нэгж №${st.sel + 1}: ${nfi(su.pop)} хүн · ${nf(su.a / 1e6, 1)} км²`, "#92400e", 800],
      [`нягт ${fmtV(v("dens"), "dens")} хүн/км² · өөрчлөлт ${sgn(v("chg"), 1)} %`, "#92400e", 700]], 650, y, 356, 21, 13.5); }
    brd.dirty();
  }
  function score() {
    const L0 = st.log, dens = L0.filter((r) => r[0] === 1), kk = clamp(Math.round(+P.k), 3, 7), vals = U.map((u) => vOf(u, "dens")), all = MTK.map((m) => stats(vals, kk, m).gvf);
    const best = MTK[all.indexOf(Math.max(...all))], c1 = dens.length > 0 && L0.some((r) => r[0] === 0), c2 = new Set(dens.filter((r) => r[2] === kk).map((r) => r[1])).size >= 3, c3 = P.dec === best;
    const c4 = new Set(L0.map((r) => r[2])).size >= 3, c5 = new Set(dens.map((r) => r[4])).size >= 2, c6 = L0.some((r) => r[0] === 2 && r[3] === 2) && L0.some((r) => r[0] < 2 && r[3] < 2);
    const sc = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Тоо ба нягтыг (хэвийнжүүлсэн) хоёуланг нь бүртгэж харьцуулсан (15)<br>${ok(c2)} Нягтыг k = ${kk}-д ≥ 3 аргаар ангилж бүртгэсэн (20)<br>` +
      `${ok(c3)} GVF хамгийн их аргыг зөв сонгосон: ${MTN[best]} (${nf(Math.max(...all), 3)}) — таны сонголт ${MTN[P.dec] || "—"} (20)<br>${ok(c4)} ≥ 3 өөр ангийн тоо туршсан (15)<br>` +
      `${ok(c5)} Нягтыг ≥ 2 нэгтгэлийн түвшинд харьцуулсан — MAUP (15)<br>${ok(c6)} Өөрчлөлтөд хоёр туйлт, тоо/нягтад дараалсан шатлал хэрэглэсэн (15)<br>` +
      `GVF (Женксийн дисперсийн тохирол) = 1 − SDCM/SDAM; ≥ 0.8 бол сайн ангилал гэж үздэг (сургалтын шалгуур). Нийт тоогоор хороплет зурвал том нэгж «их» харагддаг — ` +
      "талбайд хуваасан нягт, хувь, нэг хүнд ногдох зэрэг харьцаагаар зурна.");
    X.step(5);
  }
  return {
    title: "Сэдэвчилсэн зураг: хороплетын хэвийнжүүлэлт, ангиллын арга, ангийн тоо",
    goal: "Нэг хүн амын өгөгдлийг <b>тоо</b> ба <b>нягт</b>-аар, 4 <b>ангиллын арга</b>, 3–7 ангиар, өөр <b>өнгөний шатлал</b>-аар хороплет болгож зураг хэрхэн өөр «түүх» " +
      "ярьдгийг харах; ангиллын чанарыг <b>GVF</b>-ээр хэмжиж хамгийн тохиромжтой аргыг сонгох; нэгжийн хилийг нэгтгэх/шилжүүлэхэд (MAUP) үр дүн өөрчлөгдөхийг шалгах.",
    kit: ["Зохиомол хот: 48 хороо (төв хэсэг жижиг, захын нэгж том)", "Хүн ам 2010, 2020 (сургалтын утга)", "Ангиллын 4 арга, k = 3–7", "Гистограмм ба ангийн хил",
      "GVF тооцоо", "Призм зураг (3D)", "Нэгтгэлийн 3 түвшин (MAUP)"],
    theory: "<b>Хороплет</b> — талбайн нэгжийг утгын ангиар будна. Нэгжийн хэмжээ өөр тул нийт тоо (хүн ам) биш <b>хэвийнжүүлсэн</b> утга (нягт = хүн/км², хувь, нэг хүнд) зурна.<br>" +
      "<b>Ангиллын арга:</b> тэнцүү завсар — (max − min)/k, хазгай тархалтад хоосон анги үүсгэнэ; квантиль — анги бүрт ижил тооны нэгж, ойролцоо утгыг өөр ангид хувааж болно; " +
      "байгалийн хил (Фишер–Женкс) — анги доторх квадрат хазайлтын нийлбэрийг (SDCM) хамгийн бага; стандарт хазайлт — дунджаас σ-аар, хэвийн тархалтад тохиромжтой.<br>" +
      "<b>GVF</b> = 1 − SDCM/SDAM (SDAM — дунджаас нийт хазайлт). Ангийн тоо 5–7-оос их бол нүд ялгахад хэцүү.<br><b>Өнгө:</b> дараалсан — нэг чиглэлт утга; хоёр туйлт — утга " +
      "утгатай дундаж/тэгтэй (өсөлт ба бууралт); ангиллын — зөвхөн нэрлэсэн өгөгдөлд.<br><b>MAUP</b> (өөрчлөгдөх талбайн нэгжийн асуудал): нэгжийг томруулах (масштаб) " +
      "эсвэл хилийг шилжүүлэх (бүсчлэл) нь дундаж, хэлбэлзэл, хэв маягийг өөрчилнө. Тоон утга — сургалтын.",
    safety: "Компьютерийн ажил. Хороплетоор шийдвэр гаргахдаа (төсөв хуваарилах, эрсдэлийн бүс) ангиллын арга, ангийн тоо, нэгжийн хилийг домогт заавал бичнэ — " +
      "буруу ангилал нь бүс нутгийг илүү/дутуу харагдуулж, иргэдийн эрх ашигт нөлөөлнө. Цөөн хүнтэй нэгжийн өгөгдлийг нууцлалын үүднээс нэгтгэж нийтэлнэ.",
    steps: ["«Хүн амын тоо»-гоор зураг гаргаж бүртгээд «Хүн амын нягт» руу шилжүүлж ялгааг харна.", "Нягтыг 4 аргаар ангилж GVF, хоосон анги, гистограмм дахь хилийг бүртгэнэ.",
      "Ангийн тоог 3–7 хооронд өөрчилж GVF-ийн муруйг гаргана.", "Нэгтгэлийн түвшинг өөрчилж (MAUP) нягтын хэлбэлзэл, хамгийн их утгыг харьцуулна.",
      "Өөрчлөлтийн хувьсагчид өнгөний схемийг тохируулж, «Тохиромжтой арга»-аа сонгоно.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "vr", n: "Хувьсагч", opts: VRK.map((q) => [q, VRN[q] + (q === "dens" ? " (хэвийнжүүлсэн)" : q === "chg" ? ", %" : "")]), v: "cnt" },
      { k: "meth", n: "Ангиллын арга", opts: MTK.map((q) => [q, MTN[q]]), v: "eq" },
      { k: "k", n: "Ангийн тоо", min: 3, max: 7, step: 1, v: 5 },
      { k: "ramp", n: "Өнгөний шатлал", opts: RPK.map((q) => [q, RPN[q]]), v: "seq" },
      { k: "agg", n: "Нэгтгэлийн түвшин (MAUP)", opts: AGK.map((q) => [q, AGN[q]]), v: "a1" },
      { k: "uid", n: "Нэгж №", min: 1, max: 48, step: 1, v: 1 },
      { k: "dec", n: "Тохиромжтой арга (дүгнэлт)", opts: MTK.map((q) => [q, MTN[q]]), v: "eq" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Ангийн тоо k", y: "GVF", type: "scatter", yr: [0, 1], series: MTK.map((m, q) => ({ n: MTN[m], c: ["#64748b", "#2563eb", "#16a34a", "#c026d3"][q] })) },
    cols: ["Хувьсагч", "Арга", "k", "Өнгө", "Нэгтгэл", "GVF", "Хоосон", "Хамгийн их"],
    view: camView(K, 7.2, 1.1),
    reset() { st.seed = seed0(); st.log = []; st.sel = 0; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) {
      if (!Dd) return;
      if (k === "agg") regroup(); else if (k === "uid") { st.sel = clamp(Math.round(+P.uid) - 1, 0, U.length - 1); compute(); } else if (k !== "dec") compute();
      if (k === "vr" && P.vr === "dens") X.step(0); if (k === "agg") X.step(3); if (k === "dec") X.step(4);
    },
    onAction(k) {
      if (k === "rec") { const r = [ix(VRK, cur.vr), ix(MTK, P.meth), cur.k, ix(RPK, P.ramp), ix(AGK, P.agg), +cur.gvf.toFixed(4), cur.empty];
        st.log.push(r); if (st.log.length > 40) st.log.shift();
        X.row([VRN[cur.vr], MTN[P.meth], cur.k, RPN[P.ramp], AGN[P.agg], nf(cur.gvf, 3), cur.empty, fmtV(cur.gs.max, cur.vr) + " " + VRU[cur.vr]]);
        if (cur.vr === "dens") X.plot(ix(MTK, P.meth), cur.k, cur.gvf);
        const dn = st.log.filter((q) => q[0] === 1); if (new Set(dn.map((q) => q[1])).size >= 3) X.step(1); if (new Set(st.log.map((q) => q[2])).size >= 3) X.step(2);
        if (new Set(dn.map((q) => q[4])).size >= 2) X.step(3);
        X.note(`Бүртгэв: ${VRN[cur.vr]}, ${MTN[P.meth]}, k = ${cur.k} — GVF ${nf(cur.gvf, 3)}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ зохиомол өгөгдөл (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => cur ? [["Хувьсагч", VRN[cur.vr]], ["Ангиллын арга", MTN[P.meth]], ["GVF", nf(cur.gvf, 3)], ["Хоосон анги", String(cur.empty)], ["Нэгжийн тоо", String(U.length)],
      ["Хамгийн их утга", fmtV(cur.gs.max, cur.vr), VRU[cur.vr]], ["Нягтын σ (MAUP)", nf(cur.dsd, 0), "хүн/км²"], ["Сонгосон нэгж", "№" + (st.sel + 1)]] : [],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, sel: st.sel }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [Math.round(num(r[0], 0, 2, 0)), Math.round(num(r[1], 0, 3, 0)), Math.round(num(r[2], 3, 7, 5)),
        Math.round(num(r[3], 0, 3, 0)), Math.round(num(r[4], 0, 2, 0)), num(r[5], 0, 1, 0), Math.round(num(r[6], 0, 7, 0))]);
      st.sel = Math.round(num(s.sel, 0, 47, 0));
      if (sd !== st.seed || !Dd) { st.seed = sd; build(); } else regroup();
    },
    dispose() { PR.dispose(); DC.clear(); },
  };
};

/* ======================= viz — Бертены дүрслэлийн хувьсагч × өгөгдлийн төрөл, өнгөний харалган симуляц ======================= */
const VEXT = [0, 0, 40000, 25000], VCELL = 312.5;
const NA = ["Баян", "Цагаан", "Хар", "Улаан", "Шар", "Их", "Бага", "Хөх", "Алтан", "Мөнх", "Сайн", "Өндөр"], NB = ["булаг", "тал", "нуур", "овоо", "хошуу", "булан", "өндөр", "гол", "дэлгэр",
  "цогт", "ус", "хад"];
// зохиомол суурин: байршил (хоорондоо ≥ 1.6 км), нэр (давхардахгүй), хүн ам (лог-хэвийн) — хүн амаар буурах эрэмбэтэй
function places(seed, n, ext, tag) {
  const R = rx(hash(seed, tag)), P = [], used = new Set(); let guard = 0;
  while (P.length < n && guard++ < 5000) { const p = [ext[0] + (0.05 + 0.9 * R()) * (ext[2] - ext[0]), ext[1] + (0.07 + 0.86 * R()) * (ext[3] - ext[1])];
    if (P.some((q) => dist(q.p, p) < 1600)) continue; let nm = "", g2 = 0; do { nm = NA[R.int(0, 11)] + NB[R.int(0, 11)]; } while (used.has(nm) && g2++ < 60); used.add(nm);
    P.push({ p, name: nm, pop: Math.round(Math.exp(6.6 + 1.2 * R.g())) }); }
  P.sort((a, b) => b.pop - a.pop); if (P.length > 1) P[0].pop = Math.max(P[0].pop, 3 * P[1].pop); return P;
}
// өнгөний харалган байдал — Machado (2009) матриц, шугаман RGB-д (бүрэн хэлбэр); ΔE — CIE76 (CIELAB, D65)
const CVDM = { prot: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deut: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  trit: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039] };
const s2l = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const l2s = (v) => Math.round(255 * clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055, 0, 1));
function cvd(hex, m) { const A = CVDM[m]; if (!A) return hex; const [r, g, b] = h2r(hex).map(s2l);
  return GK.r2h([l2s(A[0] * r + A[1] * g + A[2] * b), l2s(A[3] * r + A[4] * g + A[5] * b), l2s(A[6] * r + A[7] * g + A[8] * b)]); }
function lab(hex) { const [r, g, b] = h2r(hex).map(s2l), f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; }
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const VAK = ["pop", "rank", "type"], VAN = { pop: "Хүн ам (тоон)", rank: "Зэрэглэл (эрэмбэ)", type: "Эдийн засгийн төрөл (нэрлэсэн)" }, VAT = { pop: "q", rank: "o", type: "n" };
const DTN = { q: "тоон (харьцаа)", o: "эрэмбэ (дараалал)", n: "нэрлэсэн (ангилал)" };
const VVK = ["pos", "size", "value", "hue", "shape", "tex", "ori"];
const VVN = { pos: "Зөвхөн байршил", size: "Хэмжээ", value: "Өнгөний тодрол", hue: "Өнгө (hue)", shape: "Хэлбэр", tex: "Бүтэц (ширхэг)", ori: "Чиглэл" };
// Бертен (1967): ялгах (selective), бүлэглэх (associative), эрэмбэлэх (ordered), тоон (quantitative)
const BERT = { pos: [1, 1, 1, 1], size: [1, 0, 1, 1], value: [1, 0, 1, 0], tex: [1, 1, 1, 0], hue: [1, 1, 0, 0], ori: [1, 1, 0, 0], shape: [0, 1, 0, 0] };
const BPN = ["Ялгах", "Бүлэглэх", "Эрэмбэлэх", "Тоон"], NEED = { n: [0, 1], o: [2], q: [3] };
const SUIT = { n: { hue: 2, shape: 2, ori: 2, tex: 1 }, o: { value: 2, size: 2, tex: 2 }, q: { size: 2, value: 1 } }; // 2 — тохиромжтой, 1 — болно
const SUN = ["Тохиромжгүй", "Болно (хязгаарлагдмал)", "Тохиромжтой"], SUC = ["#dc2626", "#b45309", "#15803d"];
const ECO = ["Уул уурхай", "Хөдөө аж ахуй", "Үйлчилгээ", "Аялал жуулчлал"], RNK = ["Аймгийн төв", "Сумын төв", "Баг, тосгон"];
const CVK = ["none", "prot", "deut", "trit"], CVN = { none: "Хэвийн хараа", prot: "Протаноп (улаан)", deut: "Дейтераноп (ногоон)", trit: "Тританоп (цэнхэр)" };
const HUE4 = ["#e41a1c", "#4daf4a", "#377eb8", "#ff7f00"], SHP = ["тойрог", "дөрвөлжин", "гурвалжин", "ромб"];
function vizData(seed) {
  const F = places(seed, 30, VEXT, "viz"), R = rx(hash(seed, "vizA")), q = classify(F.map((f) => f.pop), 4, "quant");
  F.forEach((f, i) => { f.rank = i === 0 ? 0 : i <= 5 ? 1 : 2; f.eco = R.int(0, 3); f.q = clsOf(f.pop, q); });
  return { F, q, g: dem(hash(seed, "vizT"), "hill", 129, 81, VCELL) };
}
function enc(F, i, at, vv) {
  const f = F[i], lv = at === "pop" ? f.q : at === "rank" ? f.rank : f.eco, n = at === "rank" ? 3 : 4, o = { r: 7, col: "#2563eb", shp: 0, tex: 0, ang: -1, lv, n };
  if (vv === "size") o.r = 4 + 15 * (at === "pop" ? Math.sqrt(f.pop / F[0].pop) : at === "rank" ? (2 - lv) / 2 : lv / 3);
  else if (vv === "value") o.col = mixc("#dbeafe", "#172554", at === "rank" ? (2 - lv) / 2 : lv / (n - 1));
  else if (vv === "hue") o.col = HUE4[lv];
  else if (vv === "shape") o.shp = lv;
  else if (vv === "tex") { o.tex = at === "rank" ? 2 - lv + 1 : lv; o.r = 9; o.col = "#ffffff"; }
  else if (vv === "ori") o.ang = lv * 45;
  return o;
}
function shapeP(c, o, r) { c.beginPath(); if (o.ang >= 0) { c.rect(-r * 1.3, -r * 0.32, r * 2.6, r * 0.64); return; }
  if (o.shp === 1) c.rect(-r * 0.88, -r * 0.88, r * 1.76, r * 1.76); else if (o.shp === 2) { c.moveTo(0, -r * 1.12); c.lineTo(r, r * 0.74); c.lineTo(-r, r * 0.74); c.closePath(); }
  else if (o.shp === 3) { c.moveTo(0, -r * 1.15); c.lineTo(r * 0.95, 0); c.lineTo(0, r * 1.15); c.lineTo(-r * 0.95, 0); c.closePath(); } else c.arc(0, 0, r, 0, TAU); }
function drawSym(c, x, y, o, col, k = 1) {
  const r = o.r * k; c.save(); c.translate(x, y); if (o.ang >= 0) c.rotate(-o.ang * D2R); shapeP(c, o, r); c.fillStyle = col; c.fill();
  if (o.tex > 0) { c.save(); c.clip(); c.strokeStyle = "#0f172a"; c.lineWidth = 1.2 * k; c.beginPath(); const gap = [0, 6, 3.6, 2.4][o.tex] * k;
    for (let q = -r * 2.2; q <= r * 2.2; q += gap) { c.moveTo(q - r, -r * 1.2); c.lineTo(q + r, r * 1.2); } c.stroke(); c.restore(); }
  shapeP(c, o, r); c.strokeStyle = "#0f172a"; c.lineWidth = 1.3 * k; c.stroke(); c.restore();
}

M.viz = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], q: null, sel: [], tq: 0, cv: 0 };
  let Dv = null, T0 = null, bg = null, mk = null, cur = null;
  const brd = G.board(1024, 640, { ...BRD, title: "Гео өгөгдлийн дүрслэл" }), N = 30, par = () => T0.g;
  let I = null;
  function mkInst() {
    const o = { parent: par() }, cone = K.geo("gisc-cone", () => new T.ConeGeometry(1, 1, 20).translate(0, 0.5, 0)), oct = K.geo("gisc-oct", () => new T.OctahedronGeometry(1).translate(0, 1, 0));
    I = { sph: K.inst(K.ballGeo(), N, o), cube: K.inst(K.boxGeo(), N, o), cone: K.inst(cone, N, o), oct: K.inst(oct, N, o), bar: K.inst(K.boxGeo(), N, o), col: K.inst(K.rodGeo(), N, o),
      band: K.inst(K.rodGeo(), N * 4, o), selc: K.inst(K.rodGeo(), N, o) };
  }
  function build() {
    Dv = vizData(st.seed); const g = Dv.g, s = gstats(g), hf = hyp(s.min, s.max - s.min), fn = (z) => hf(z).map((v) => v * 0.55 + 105);
    if (!T0) { T0 = G.terrain(g, { size: RA.w, hx: 1.5, at: [RA.at[0], 0, RA.at[2]], color: fn, lift: 0.2, tag: "Гадарга ба суурин — дарж суурин сонгох" }); mkInst();
      X.tag(T0.mesh, "Гадарга ба суурин — дарж суурин сонгох", () => { const ij = T0.hit(G.ray()); if (ij) pickAt(ij[0] * VCELL, (g.h - 1 - ij[1]) * VCELL); });
      mk = T0.mark(0, 0, "#f59e0b", 1.25); }
    else { T0.set(g, { rebase: true }); T0.recolor(fn); }
    bg = GK.rasterize(g, (z) => fn(z), { slot: "gisc-viz" }); st.q = null; st.sel = []; compute();
  }
  const ij = (p) => [p[0] / VCELL, Dv.g.h - 1 - p[1] / VCELL];
  function pickAt(x, y) { let b = -1, bd = 1800; Dv.F.forEach((f, i) => { const d = dist(f.p, [x, y]); if (d < bd) { bd = d; b = i; } }); if (b < 0) return; X.setParam("fid", b + 1); toggle(b); }
  function toggle(i) { const k = st.sel.indexOf(i); if (k >= 0) st.sel.splice(k, 1); else if (st.sel.length < N) st.sel.push(i); st.cv++; compute(); }
  function compute() {
    const at = P.attr, vv = P.vv, dt = VAT[at], E = Dv.F.map((f, i) => enc(Dv.F, i, at, vv)), cv = (h) => cvd(h, P.cvd);
    const pal = vv === "hue" ? HUE4.slice(0, at === "rank" ? 3 : 4) : vv === "value" ? Array.from({ length: E[0].n }, (_, q) => mixc("#dbeafe", "#172554", q / (E[0].n - 1))) : [];
    let mn = Infinity; for (let a = 0; a < pal.length; a++) for (let b = a + 1; b < pal.length; b++) mn = Math.min(mn, dE(cv(pal[a]), cv(pal[b])));
    cur = { at, vv, dt, E, cv, pal, dEmin: pal.length > 1 ? mn : NaN, suit: SUIT[dt][vv] || 0 }; draw(); place3();
  }
  function place3() {
    const { E, cv } = cur, SC = 0.0105; Object.values(I).forEach((q) => q.clear());
    Dv.F.forEach((f, i) => { const o = E[i], [ii, jj] = ij(f.p), [x, y, z] = tLoc(T0, ii, jj), r = o.r * SC, c = cv(o.col);
      if (o.ang >= 0) { I.bar.set(i, x, y + 0.02, z, r * 2.6, r * 0.7, r * 0.7, o.ang * D2R); I.bar.color(i, c); }
      else if (o.tex > 0 || cur.vv === "tex") { I.col.set(i, x, y, z, r, r * 3, r); I.col.color(i, "#f8fafc"); const nb = [0, 1, 2, 4][o.tex] || 0;
        for (let b = 0; b < nb; b++) { I.band.set(i * 4 + b, x, y + r * 3 * (b + 0.7) / (nb + 0.4), z, r * 1.06, r * 0.22, r * 1.06); I.band.color(i * 4 + b, "#0f172a"); } }
      else if (o.shp === 1) { I.cube.set(i, x, y, z, r * 1.7); I.cube.color(i, c); } else if (o.shp === 2) { I.cone.set(i, x, y, z, r, r * 2.2, r); I.cone.color(i, c); }
      else if (o.shp === 3) { I.oct.set(i, x, y, z, r * 0.95, r * 1.15, r * 0.95); I.oct.color(i, c); } else { I.sph.set(i, x, y + r, z, r); I.sph.color(i, c); }
      if (st.sel.includes(i)) { I.selc.set(i, x, y + 0.004, z, r * 1.9 + 0.03, 0.012, r * 1.9 + 0.03); I.selc.color(i, "#f59e0b"); } });
    const fi = clamp(Math.round(+P.fid) - 1, 0, N - 1), [a, b] = ij(Dv.F[fi].p); T0.place(mk, a, b);
  }
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, { E, cv, at, vv, dt } = cur; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H);
    title(c, W, `${VAN[at]} → ${VVN[vv]}`, CVN[P.cvd]);
    const F = frame(VEXT, 6, 40, 624, 404, 8); c.save(); c.globalAlpha = 0.6; c.drawImage(bg, F.ox, F.oy, F.W, F.H); c.restore(); c.strokeStyle = "#64748b"; c.strokeRect(F.ox, F.oy, F.W, F.H);
    const ord = Dv.F.map((f, i) => i).sort((a, b) => E[b].r - E[a].r);
    for (const i of ord) { const f = Dv.F[i]; drawSym(c, F.X(f.p[0]), F.Y(f.p[1]), E[i], cv(E[i].col)); if (st.sel.includes(i)) { c.strokeStyle = "#f59e0b"; c.lineWidth = 3; c.beginPath();
      c.arc(F.X(f.p[0]), F.Y(f.p[1]), E[i].r + 5, 0, TAU); c.stroke(); } }
    const fi = clamp(Math.round(+P.fid) - 1, 0, N - 1), sf = Dv.F[fi], px = F.X(sf.p[0]), py = F.Y(sf.p[1]);
    c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.beginPath(); c.arc(px, py, E[fi].r + 9, 0, TAU); c.stroke(); c.setLineDash([]);
    // попап
    const pw = 214, ph = 92, bx = clamp(px + 14, F.ox + 4, F.ox + F.W - pw - 4), by = clamp(py - ph - 10, F.oy + 4, F.oy + F.H - ph - 4);
    c.fillStyle = "rgba(255,255,255,.96)"; c.fillRect(bx, by, pw, ph); c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(bx + 0.5, by + 0.5, pw - 1, ph - 1);
    lns(c, [[`№${fi + 1} ${sf.name}`, "#0f172a", 800], [`Хүн ам: ${nfi(sf.pop)}`], [`${RNK[sf.rank]} · ${ECO[sf.eco]}`]], bx + 9, by + 16, pw - 18, 22, 13.5);
    sbar(c, F, F.ox + 10, F.oy + F.H - 16); north(c, F.ox + F.W - 22, F.oy + 34);
    // домог
    let y = box(c, 6, 450, 624, 184, "Домог ба унших даалгавар"); const lv = at === "pop" ? ["бага", "дунд-бага", "дунд-их", "их"] : at === "rank" ? RNK : ECO, nL = at === "rank" ? 3 : 4;
    for (let q = 0; q < nL; q++) { const idx = Dv.F.findIndex((f) => (at === "pop" ? f.q : at === "rank" ? f.rank : f.eco) === q); if (idx < 0) continue; const xx = 20 + q * 152;
      drawSym(c, xx + 12, y + 14, E[idx], cv(E[idx].col), 0.8); tx(c, lv[q], xx + 30, y + 14, { s: 13, w: 700, max: 118 }); }
    const qq = st.q; y += 44;
    if (qq) { wrapT(c, `Даалгавар: ${qq.txt}. 3D гадарга дээр суурин дээр дарж эсвэл «Объект №» + «Сонгох»-оор сонгоод «Хариу шалгах».`, 18, y, 600, 19, { s: 14, w: 700, c: "#1e3a8a" });
      tx(c, `Сонгосон: ${st.sel.length} · хугацаа ${nf(st.tq, 1)} с`, 18, y + 62, { s: 13, w: 700, c: "#92400e" }); }
    else wrapT(c, "«Унших даалгавар» дарж газрын зургаас хариулт олох туршилт эхлүүлнэ: зөв сонголтын хувь (F1) ба хугацааг хэмжинэ.", 18, y, 600, 19, { s: 14, w: 600, c: "#475569" });
    // Бертены хүснэгт
    y = box(c, 638, 40, 380, 300, "Бертены хувьсагчийн шинж"); const cw0 = 128, cw = 62;
    BPN.forEach((t, q) => { const need = NEED[dt].includes(q); if (need) { c.fillStyle = "#fef3c7"; c.fillRect(646 + cw0 + q * cw, y - 10, cw, 244); }
      tx(c, t, 646 + cw0 + q * cw + cw / 2, y, { s: 12, w: 800, a: "center", max: cw - 4, c: need ? "#92400e" : "#334155" }); });
    VVK.forEach((v, r) => { const yy = y + 26 + r * 31; if (v === vv) { c.fillStyle = "rgba(37,99,235,.14)"; c.fillRect(644, yy - 14, 368, 28); }
      tx(c, VVN[v], 650, yy, { s: 13, w: v === vv ? 800 : 600, max: cw0 - 6 }); BERT[v].forEach((b, q) => tx(c, b ? "✓" : "—", 646 + cw0 + q * cw + cw / 2, yy, { s: 15, w: 800, a: "center",
        c: b ? "#15803d" : "#94a3b8" })); });
    y = box(c, 638, 346, 380, 288, "Үнэлгээ");
    const L1 = [[`Өгөгдлийн төрөл: ${DTN[dt]}`, "#0f172a", 700], [`Шаардлага: ${NEED[dt].map((q) => BPN[q].toLowerCase()).join(", ")}`], [`${VVN[vv]}: ${SUN[cur.suit]}`, SUC[cur.suit], 800],
      [Number.isFinite(cur.dEmin) ? `Өнгөний хамгийн бага ялгаа ΔE = ${nf(cur.dEmin, 1)}` : "Өнгөний ялгаа: — (нэг өнгө)", Number.isFinite(cur.dEmin) && cur.dEmin < 15 ? "#dc2626" : "#334155", 700],
      [`Харалт: ${CVN[P.cvd]}`]];
    const lt = st.log[st.log.length - 1]; if (lt) L1.push(null, [`Сүүлийн туршилт: ${VVN[VVK[lt[1]]]} — F1 ${nf(lt[3], 2)}, ${nf(lt[4], 1)} с`, "#1d4ed8", 700]);
    lns(c, L1, 650, y + 2, 356, 23, 13.5);
    brd.dirty();
  }
  function ask() {
    const at = P.attr, R = rx(hash(st.seed, "ask", st.log.length, ix(VAK, at))); let tgt, txt;
    if (at === "pop") { tgt = [0, 1, 2]; txt = "хамгийн их хүн амтай 3 сууриныг сонго"; }
    else if (at === "rank") { tgt = Dv.F.map((f, i) => (f.rank <= 1 ? i : -1)).filter((i) => i >= 0); txt = `аймгийн болон сумын төвүүдийг (${tgt.length}) сонго`; }
    else { const e = R.int(0, 3); tgt = Dv.F.map((f, i) => (f.eco === e ? i : -1)).filter((i) => i >= 0); txt = `«${ECO[e]}» төрлийн бүх сууриныг (${tgt.length}) сонго`; }
    st.q = { at: ix(VAK, at), vv: ix(VVK, P.vv), tgt, txt }; st.sel = []; st.tq = 0; compute(); X.note("Даалгавар: " + txt); X.step(1);
  }
  function answer() {
    if (!st.q) { X.note("Эхлээд «Унших даалгавар» дарна уу", true); return; }
    const q = st.q, tp = st.sel.filter((i) => q.tgt.includes(i)).length, pr = st.sel.length ? tp / st.sel.length : 0, rc = tp / q.tgt.length, f1 = pr + rc > 0 ? 2 * pr * rc / (pr + rc) : 0;
    const dt = VAT[VAK[q.at]], su = SUIT[dt][VVK[q.vv]] || 0, row = [q.at, q.vv, ix(CVK, P.cvd), +f1.toFixed(3), +st.tq.toFixed(1), su];
    st.log.push(row); if (st.log.length > 40) st.log.shift();
    X.row([VAN[VAK[q.at]], VVN[VVK[q.vv]], CVN[P.cvd], `${tp}/${q.tgt.length}`, nf(pr, 2), nf(rc, 2), nf(f1, 2), nf(st.tq, 1), SUN[su]]);
    X.bars(VVK.map((v, k) => { const L0 = st.log.filter((r) => r[1] === k); return [VVN[v], L0.length ? L0.reduce((s, r) => s + r[3], 0) / L0.length : 0, ["#64748b", "#2563eb", "#1e3a8a", "#e11d48", "#7c3aed",
      "#0f766e", "#ca8a04"][k]]; }));
    X.note(`F1 = ${nf(f1, 2)} (${tp}/${q.tgt.length} зөв), ${nf(st.tq, 1)} с`, f1 < 0.6); st.q = null; st.sel = []; compute(); X.step(2);
    if (new Set(st.log.map((r) => r[0] * 10 + r[1])).size >= 4) X.step(3);
  }
  function score() {
    const L0 = st.log, good = (t) => L0.some((r) => VAT[VAK[r[0]]] === t && r[5] === 2 && r[3] >= 0.67), c1 = new Set(L0.map((r) => r[0] * 10 + r[1])).size >= 4;
    const gd = ["q", "o", "n"].filter(good), c3 = L0.some((r) => r[5] === 0), c4 = L0.some((r) => r[2] > 0 && VVK[r[1]] === "hue") || (st.cv > 0 && P.cvd !== "none" && P.vv === "hue");
    const c5 = P.dq === "size", sc = (c1 ? 20 : 0) + gd.length * 10 + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 4 өөр (өгөгдөл × хувьсагч) хослолоор унших туршилт хийсэн (20)<br>` +
      `${ok(gd.length === 3)} Тохиромжтой хувьсагчаар F1 ≥ 0.67: ${gd.length}/3 төрөл (${["q", "o", "n"].map((t) => DTN[t].split(" ")[0] + " " + ok(gd.includes(t))).join(", ")}) (30)<br>` +
      `${ok(c3)} Тохиромжгүй хослолыг туршиж харьцуулсан (15)<br>${ok(c4)} Өнгө (hue) кодчилолыг өнгөний харалган симуляцаар шалгасан (15)<br>` +
      `${ok(c5)} Тоон өгөгдөлд тохирох хувьсагч — хэмжээ (таны сонголт: ${VVN[P.dq] || "—"}) (20)<br>Бертены дүрэм: нэрлэсэн өгөгдөлд — өнгө, хэлбэр, чиглэл; эрэмбэд — тодрол, хэмжээ, ` +
      "бүтэц; тоон утгад — хэмжээ (талбай ∝ утга). Улаан–ногоон хослол нь дейтераноп/протаноп (эрэгтэйчүүдийн ≈ 8 %) хүнд ΔE-г огцом бууруулна.");
    X.step(5);
  }
  return {
    title: "Гео өгөгдлийн дүрслэл: Бертены хувьсагч ба өгөгдлийн төрөл",
    goal: "Нэг суурингийн өгөгдлийн 3 шинжийг (тоон — хүн ам, эрэмбэ — зэрэглэл, нэрлэсэн — эдийн засгийн төрөл) <b>Бертены 7 дүрслэлийн хувьсагч</b>-аар кодлож, " +
      "газрын зургаас хариулт олох <b>унших туршилт</b>-аар (F1, хугацаа) аль хувьсагч аль төрөлд тохирохыг хэмжих; өнгөний <b>харалган байдлын симуляц</b>-аар өнгөний ялгааг (ΔE) шалгах.",
    kit: ["Зохиомол 30 суурин (нэр, хүн ам, зэрэглэл, төрөл)", "Гадарга ба 3D тэмдэгт (бөмбөрцөг, куб, конус, ромб, багана, саваа)", "Бертены хүснэгт", "Попап (объектын шинж)",
      "Унших туршилт: F1, хугацаа", "Өнгөний харалган симуляц (Machado 2009), ΔE (CIE76)"],
    theory: "<b>Бертен (1967)</b> — газрын зургийн тэмдэгтийг өөрчлөх хувьсагч: байршил (хавтгайн 2 хэмжээс), хэмжээ, өнгөний тодрол (value), өнгө (hue), хэлбэр, бүтэц (ширхэг), чиглэл. " +
      "Шинж: <i>ялгах</i> — нэг ангийг шууд салгаж харах; <i>бүлэглэх</i> — ижил ангиуд нийлж харагдах; <i>эрэмбэлэх</i> — их/багыг шууд мэдрэх; <i>тоон</i> — харьцааг (2 дахин) уншиж болох.<br>" +
      "<b>Өгөгдлийн төрөл:</b> нэрлэсэн (ангилал, дараалалгүй), эрэмбэ (дараалалтай), тоон (харьцаа). Хувьсагч нь өгөгдлийн шинжээс <i>бага</i> бол мэдээлэл алдагдана, " +
      "<i>их</i> бол худал дараалал харагдана (жишээ нь төрлийг хэмжээгээр).<br><b>Пропорциональ тэмдэг:</b> талбай ∝ утга, r ∝ √v.<br><b>Өнгө:</b> ΔE = √(ΔL² + Δa² + Δb²) (CIELAB); " +
      "жижиг тэмдэгтэд ΔE ≳ 15 байвал ялгахад хялбар (сургалтын босго). Хиймэл өгөгдөл, тоон утга — сургалтын.",
    safety: "Компьютерийн ажил. Нийтэд зориулсан зураг (онцгой байдлын анхааруулга, эрсдэлийн бүс)-д зөвхөн улаан/ногооноор ялгах бүү хий — өнгөний харалган хэрэглэгч аюулын бүсийг " +
      "танихгүй байж болно; хэлбэр, бүтэц, бичвэрээр давхар кодол. Дэлгэцийн ард 45–60 минут тутамд завсарлага ав.",
    steps: ["Өгөгдлийн шинж ба хувьсагчийг сонгож Бертены хүснэгтээс тохирохыг үзнэ; попапаар объектын шинжийг шалгана.", "«Унших даалгавар» — газрын зургаас хариултыг сонгоно.",
      "«Хариу шалгах» — F1 ба хугацааг бүртгэнэ.", "Гурван төрөл тус бүрд тохиромжтой ба тохиромжгүй хувьсагчаар давтана (≥ 4 хослол).",
      "«Өнгө» кодчилолыг өнгөний харалган симуляцаар харж ΔE-г бүртгээд тоон өгөгдөлд тохирох хувьсагчаа сонгоно.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "attr", n: "Өгөгдлийн шинж", opts: VAK.map((q) => [q, VAN[q]]), v: "pop" },
      { k: "vv", n: "Дүрслэлийн хувьсагч", opts: VVK.map((q) => [q, VVN[q]]), v: "size" },
      { k: "cvd", n: "Харалтын симуляц", opts: CVK.map((q) => [q, CVN[q]]), v: "none" },
      { k: "fid", n: "Объект № (попап)", min: 1, max: N, step: 1, v: 1 },
      { k: "dq", n: "Тоон өгөгдөлд тохирох хувьсагч (дүгнэлт)", opts: VVK.map((q) => [q, VVN[q]]), v: "pos" },
    ],
    actions: [{ k: "ask", n: "Унших даалгавар", icon: "play", pri: true }, { k: "pick", n: "Сонгох / болих", icon: "plus" }, { k: "ans", n: "Хариу шалгах", icon: "check" },
      { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Дүрслэлийн хувьсагч", y: "Дундаж F1", yr: [0, 1], series: [] },
    cols: ["Шинж", "Хувьсагч", "Харалт", "Зөв", "Precision", "Recall", "F1", "Хугацаа, с", "Бертен"],
    view: camView(K, 7.2, 1.0),
    reset() { st.seed = seed0(); st.log = []; st.cv = 0; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) { if (!Dv) return; if (k === "cvd") { st.cv++; if (P.vv === "hue" && P.cvd !== "none") X.step(4); } if (k !== "dq") compute(); if (k === "fid" || k === "attr" || k === "vv") X.step(0); },
    onAction(k) {
      if (k === "ask") ask(); else if (k === "ans") answer(); else if (k === "pick") toggle(clamp(Math.round(+P.fid) - 1, 0, N - 1));
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ зохиомол өгөгдөл (seed) үүсгэв"); } else if (k === "chk") score();
    },
    tick(dt) { if (st.q) st.tq = Math.min(3600, st.tq + clamp(dt, 0, 0.05)); },
    read: () => cur ? [["Өгөгдлийн төрөл", DTN[cur.dt]], ["Хувьсагч", VVN[cur.vv]], ["Бертены үнэлгээ", SUN[cur.suit]], ["ΔE хамгийн бага", nf(cur.dEmin, 1)],
      ["Даалгавар", st.q ? "идэвхтэй" : "—"], ["Сонгосон объект", String(st.sel.length)], ["Туршилт", String(st.log.length)]] : [],
    busy: () => !!st.q,
    snap: () => pack({ seed: st.seed, log: st.log, q: st.q, sel: st.sel, cv: st.cv }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [Math.round(num(r[0], 0, 2, 0)), Math.round(num(r[1], 0, 6, 0)), Math.round(num(r[2], 0, 3, 0)),
        num(r[3], 0, 1, 0), num(r[4], 0, 3600, 0), Math.round(num(r[5], 0, 2, 0))]);
      st.cv = Math.round(num(s.cv, 0, 1e6, 0));
      if (sd !== st.seed || !Dv) { st.seed = sd; build(); }
      const q = s.q && typeof s.q === "object" ? s.q : null;
      st.q = q ? { at: Math.round(num(q.at, 0, 2, 0)), vv: Math.round(num(q.vv, 0, 6, 0)), tgt: arr(q.tgt, N).map((v) => Math.round(num(v, 0, N - 1, 0))), txt: String(q.txt || "").slice(0, 120) } : null;
      if (st.q && !st.q.tgt.length) st.q = null;
      st.sel = arr(s.sel, N).map((v) => Math.round(num(v, 0, N - 1, 0))).filter((v, i, a) => a.indexOf(v) === i); compute();
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= time — орон зай-цаг хугацааны шинжилгээ: анимац, шүүлт, куб, өөрчлөлтийн хурд ======================= */
const SW = 48, SH = 30, SC0 = 250, SEXT = [0, 0, SW * SC0, SH * SC0], NS = 40, CA = SC0 * SC0 / 1e6; // 40 алхам; нүд 250 м (0.0625 км²)
const TDS = {
  urb: { n: "Хотын тэлэлт (барилгажсан талбай)", t0: 1990, t1: 2030, u: "он", ru: "км²/жил", P: ["1990–2000", "2000–2010", "2010–2020", "2020–2030"] },
  loc: { n: "Царцааны тархалт (хөнөөлтэй талбай)", t0: 0, t1: 60, u: "хоног", ru: "км²/хоног", P: ["0–15 хоног", "15–30 хоног", "30–45 хоног", "45–60 хоног"] } };
const DIR8 = ["Хойд", "Зүүн хойд", "Зүүн", "Зүүн өмнөд", "Өмнөд", "Баруун өмнөд", "Баруун", "Баруун хойд"], PRN = ["I үе (эхний ¼)", "II үе", "III үе", "IV үе (сүүлийн ¼)"];
const tOf = (ds, s) => TDS[ds].t0 + s * (TDS[ds].t1 - TDS[ds].t0) / NS, dtu = (ds) => (TDS[ds].t1 - TDS[ds].t0) / NS;
const brg = (a, b) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * R2D + 360) % 360, oct = (b) => Math.round(b / 45) % 8;
const cellP = (k) => [((k % SW) + 0.5) * SC0, (SH - Math.floor(k / SW) - 0.5) * SC0];
// нүд бүрийн «эхэлсэн алхам» (0…40, бутархай; Infinity — хүрээгүй)
function timeData(seed, ds) {
  const R = rx(hash(seed, "time", ds)), N = GK.noise(hash(seed, "tn", ds)), on = new Float32Array(SW * SH).fill(Infinity), W = SEXT[2], H = SEXT[3];
  if (ds === "urb") {
    const boom = R.int(0, 3), Dt = (s) => s + 2.4 * clamp(s - boom * 10, 0, 10), Dm = Dt(NS), Di = (D) => (D <= boom * 10 ? D : D <= boom * 10 + 34 ? boom * 10 + (D - boom * 10) / 3.4 : D - 24);
    const c0 = [W * (0.36 + 0.12 * R()), H * (0.4 + 0.18 * R())], rd = [0, 1, 2].map((q) => (q * 120 + 40 * R()) * D2R), th = R() * TAU, c1 = [clamp(c0[0] + 4200 * Math.sin(th), 1500, W - 1500),
      clamp(c0[1] + 4200 * Math.cos(th), 1200, H - 1200)], s1 = 12 + R.int(0, 6), D1 = Dt(s1);
    for (let k = 0; k < on.length; k++) { const p = cellP(k), v = [p[0] - c0[0], p[1] - c0[1]], d = Math.hypot(v[0], v[1]) / 1000, n = N.fbm((k % SW) / 9, Math.floor(k / SW) / 9, { oct: 3 });
      let dr = Infinity; for (const a of rd) { const ux = Math.sin(a), uy = Math.cos(a), t = Math.max(0, v[0] * ux + v[1] * uy); dr = Math.min(dr, Math.hypot(v[0] - ux * t, v[1] - uy * t) / 1000); }
      const de = d * (1 - 0.45 * Math.exp(-dr / 0.4)), need = de < 0.8 ? 0 : (de / 5.2) ** 1.2 * Dm * (1 + 0.28 * n), dS = dist(p, c1) / 1000, need1 = D1 + (dS / 2.1) ** 1.2 * (Dm - D1) * (1 + 0.2 * n);
      const nd = Math.min(need, need1); if (nd <= Dm) on[k] = clamp(Di(nd), 0, NS); }
  } else {
    const c0 = [W * (0.1 + 0.1 * R()), H * (0.3 + 0.4 * R())], tw = (55 + 70 * R()) * D2R, v0 = 0.115 + 0.03 * R(), dc = 22 + R.int(0, 22);
    for (let k = 0; k < on.length; k++) { const p = cellP(k), d = dist(p, c0) / 1000, a = Math.atan2(p[0] - c0[0], p[1] - c0[1]), n = N.fbm((k % SW) / 7, Math.floor(k / SW) / 7, { oct: 3 });
      if (n < -0.42) continue; const v = v0 * (1 + 0.75 * Math.cos(a - tw)) * (1 + 0.25 * n), t = d / v <= dc ? d / v : dc + (d - v * dc) / (0.22 * v); if (t <= 60) on[k] = t / 1.5; }
  }
  const A = (s) => { let n = 0; for (const v of on) if (v <= s) n++; return n * CA; }, inc = [0, 1, 2, 3].map((q) => A((q + 1) * 10) - A(q * 10));
  const cen = (s) => { let x = 0, y = 0, n = 0; for (let k = 0; k < on.length; k++) if (on[k] <= s) { const p = cellP(k); x += p[0]; y += p[1]; n++; } return n ? [x / n, y / n] : null; };
  const a0 = cen(2), a1 = cen(NS); return { on, boom: inc.indexOf(Math.max(...inc)), inc, dir: a0 && a1 ? oct(brg(a0, a1)) : 0, cen, A };
}

M.time = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], play: false, tf: 0, played: 0 };
  let Dt = null, cur = null;
  const brd = G.board(1024, 640, { ...BRD, title: "Орон зай-цаг хугацааны шинжилгээ" });
  const HC = 2.3, cw = RA.w, cd = RA.w * SH / SW, y0 = 0.17, cube = new T.Group(); cube.position.set(RA.at[0], 0, RA.at[2]); K.root.add(cube);
  const plinth = K.plate(cw + 0.3, cd + 0.3, "#334155", { h: 0.12 }); plinth.position.set(RA.at[0], 0, RA.at[2]); K.root.add(plinth);
  const base = mkPlane(X, K, { w: cw, d: cd, at: [0, 0, 0], y: y0 - 0.02, parent: cube, name: "Орон зай-цагийн кубын суурь — одоогийн зураг" });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const r = K.rod(0.018, "#94a3b8"); K.seg(r, [sx * cw / 2, y0, sz * cd / 2], [sx * cw / 2, y0 + HC, sz * cd / 2]); cube.add(r); }
  for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { const r = K.rod(0.012, "#94a3b8");
    K.seg(r, [a[0] * cw / 2, y0 + HC, a[1] * cd / 2], [b[0] * cw / 2, y0 + HC, b[1] * cd / 2]); cube.add(r); }
  const vox = K.inst(K.boxGeo(), SW * SH, { parent: cube });
  const pg = new T.PlaneGeometry(cw * 1.04, cd * 1.04), pm = new T.MeshBasicMaterial({ color: X.col("#f97316"), transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false });
  const tpl = new T.Mesh(pg, pm); tpl.rotation.x = -Math.PI / 2; tpl.renderOrder = 5; cube.add(tpl); X.tag(tpl, "Одоогийн хугацааны хавтгай");
  const lb0 = K.label("", [RA.at[0] - cw / 2 - 0.15, y0 + 0.05, RA.at[2] + cd / 2], { wide: true });
  const lb1 = K.label("", [RA.at[0] - cw / 2 - 0.15, y0 + HC, RA.at[2] + cd / 2], { wide: true });
  function build() { Dt = timeData(st.seed, P.ds); lb0.set("t = " + TDS[P.ds].t0); lb1.set("t = " + TDS[P.ds].t1 + " " + TDS[P.ds].u); update(true); }
  function update(all) {
    const s = clamp(Math.round(+P.t), 0, NS), win = clamp(Math.round(+P.win), 1, 20), sp = Math.max(0, s - win), ds = P.ds, on = Dt.on;
    let n = 0, nw = 0; for (const v of on) { if (v <= s) { n++; if (v > sp) nw++; } }
    const c1 = Dt.cen(s), c0 = Dt.cen(sp), sh = c1 && c0 ? dist(c1, c0) : NaN, b = c1 && c0 && sh > 1 ? brg(c0, c1) : NaN;
    cur = { s, win, sp, ds, A: n * CA, nA: nw * CA, rate: s > sp ? nw * CA / ((s - sp) * dtu(ds)) : NaN, c0, c1, sh, b, t: tOf(ds, s) };
    draw(); cube3(all);
  }
  const vcol = (v) => cmapHex("viridis", clamp(v / NS, 0, 1) * 0.92 + 0.04);
  function cube3() {
    const { s, sp } = cur, on = Dt.on, dx = cw / SW, dz = cd / SH, hh = HC / NS;
    for (let k = 0; k < on.length; k++) { const v = on[k]; if (!(v <= s)) { vox.hide(k); continue; } const i = k % SW, j = Math.floor(k / SW);
      vox.set(k, -cw / 2 + (i + 0.5) * dx, y0 + Math.floor(v) * hh, -cd / 2 + (j + 0.5) * dz, dx * 0.9, hh * 0.95, dz * 0.9); vox.color(k, v > sp ? "#f97316" : vcol(v)); }
    tpl.position.y = y0 + s * hh + 0.005;
    base.draw((c, w, h) => { const F = frame(SEXT, 0, 0, w, h, 2); c.fillStyle = "#e7e5e4"; c.fillRect(0, 0, w, h); mapCells(c, F, 1); });
  }
  function mapCells(c, F, lw) { const on = Dt.on, { s, sp } = cur, d = SC0 * F.s;
    for (let k = 0; k < on.length; k++) { const v = on[k]; if (!(v <= s)) continue; const p = cellP(k); c.fillStyle = v > sp ? "#f97316" : vcol(v); c.fillRect(F.X(p[0] - SC0 / 2), F.Y(p[1] + SC0 / 2), d + 0.6,
      d + 0.6); }
    c.strokeStyle = "rgba(15,23,42,.5)"; c.lineWidth = lw; c.strokeRect(F.ox, F.oy, F.W, F.H); }
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, ds = cur.ds, D0 = TDS[ds]; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H);
    title(c, W, `${D0.n}: ${nf(cur.t, ds === "urb" ? 0 : 1)} ${D0.u}`, st.play ? "▶ анимац" : "зохиомол өгөгдөл");
    const F = frame(SEXT, 6, 40, 624, 404, 8); c.fillStyle = "#f5f5f4"; c.fillRect(F.ox, F.oy, F.W, F.H); mapCells(c, F, 1);
    if (cur.c0 && cur.c1) { const a = [F.X(cur.c0[0]), F.Y(cur.c0[1])], b = [F.X(cur.c1[0]), F.Y(cur.c1[1])]; dot(c, a[0], a[1], 6, null, "#1e293b", 2.5);
      if (cur.sh > 1) { c.strokeStyle = "#1e293b"; c.lineWidth = 3; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } dot(c, b[0], b[1], 6, "#1e293b"); }
    sbar(c, F, F.ox + 10, F.oy + F.H - 16); north(c, F.ox + F.W - 22, F.oy + 34);
    // цагийн тэнхлэг
    let y = box(c, 6, 450, 624, 184, "Цагийн тэнхлэг ба шүүлтийн цонх"); const x0 = 26, x1 = 606, Xs = (s) => x0 + s / NS * (x1 - x0), yl = y + 34;
    c.fillStyle = "rgba(249,115,22,.25)"; c.fillRect(Xs(cur.sp), yl - 16, Xs(cur.s) - Xs(cur.sp), 32); c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, yl); c.lineTo(x1, yl); c.stroke();
    for (let q = 0; q <= 4; q++) { const xx = Xs(q * 10); c.beginPath(); c.moveTo(xx, yl - 7); c.lineTo(xx, yl + 7); c.stroke(); tx(c, nf(tOf(ds, q * 10), 0), xx, yl + 20, { s: 12, w: 700, a: "center" });
      if (q < 4) tx(c, PRN[q].split(" ")[0] + " үе", (xx + Xs(q * 10 + 10)) / 2, yl - 24, { s: 12, w: 700, a: "center", c: "#64748b" }); }
    c.fillStyle = "#f97316"; c.beginPath(); c.arc(Xs(cur.s), yl, 8, 0, TAU); c.fill();
    lns(c, [[`Цонх: ${nf(tOf(ds, cur.sp), 0)} – ${nf(cur.t, 0)} ${D0.u} (${cur.win} алхам): шинэ ${nf(cur.nA, 2)} км²`, "#9a3412", 700],
      [`Өөрчлөлтийн хурд: ${nf(cur.rate, 2)} ${D0.ru}`, "#0f172a", 800], [`Төвийн шилжилт: ${km(cur.sh, 2)} км, ${Number.isFinite(cur.b) ? nf(cur.b, 0) + "° (" + DIR8[oct(cur.b)] + ")" : "—"}`]], 22, yl + 44, 590,
        22, 14);
    // муруй
    y = box(c, 638, 40, 380, 300, "Нийт талбай A(t), км²"); const gx0 = 680, gx1 = 1004, gy0 = y + 4, gy1 = 316, Am = Math.max(Dt.A(NS), 0.1), Gx = (s) => gx0 + s / NS * (gx1 - gx0),
      Gy = (a) => gy1 - a / Am * (gy1 - gy0);
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; for (let q = 0; q <= 4; q++) { const yy = gy1 - q / 4 * (gy1 - gy0); c.beginPath(); c.moveTo(gx0, yy); c.lineTo(gx1, yy); c.stroke();
      tx(c, nf(Am * q / 4, 0), gx0 - 6, yy, { s: 11, w: 600, a: "right", c: "#64748b" }); }
    c.fillStyle = "rgba(249,115,22,.18)"; c.fillRect(Gx(cur.sp), gy0, Gx(cur.s) - Gx(cur.sp), gy1 - gy0);
    c.strokeStyle = "#1d4ed8"; c.lineWidth = 2.5; c.beginPath(); for (let s = 0; s <= cur.s; s++) { const yy = Gy(Dt.A(s)); s ? c.lineTo(Gx(s), yy) : c.moveTo(Gx(s), yy); } c.stroke();
    dot(c, Gx(cur.s), Gy(cur.A), 5, "#1d4ed8"); tx(c, nf(tOf(ds, 0), 0), gx0, gy1 + 12, { s: 11, w: 600 }); tx(c, nf(tOf(ds, NS), 0), gx1, gy1 + 12, { s: 11, w: 600, a: "right" });
    y = box(c, 638, 346, 380, 288, "Заалт");
    lns(c, [[`Хугацаа: ${nf(cur.t, ds === "urb" ? 0 : 1)} ${D0.u}`, "#0f172a", 800], [`Нийт талбай: ${nf(cur.A, 2)} км²`, "#1d4ed8", 800], [`Нүд: ${nfi(cur.A / CA)} × 0.0625 км²`],
      null, ["Өнгө: хуучин → шинэ (ягаан → шар)", "#475569"], ["Улбар шар — шүүлтийн цонхонд шинээр нэмэгдсэн", "#9a3412", 700], ["Куб: босоо тэнхлэг = хугацаа t", "#475569"],
      null, [`Бүртгэл: ${st.log.filter((r) => r[0] === ix(["urb", "loc"], ds)).length} мөр`]], 650, y + 2, 356, 24, 14);
    brd.dirty();
  }
  function score() {
    const di = ix(["urb", "loc"], P.ds), L0 = st.log.filter((r) => r[0] === di), c1 = new Set(L0.map((r) => r[1])).size >= 6, c2 = st.played > 0, c3 = L0.filter((r) => r[2] >= 3).length >= 3;
    const c4 = ix(["p1", "p2", "p3", "p4"], P.guess) === Dt.boom, c5 = ix(DIR8.map((_, q) => "d" + q), P.dir) === Dt.dir, sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 25 : 0) + (c5 ? 25 : 0);
    const D0 = TDS[P.ds];
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 6 өөр хугацаанд талбайг хэмжиж бүртгэсэн (20)<br>${ok(c2)} Анимацаар цаг хугацааны дарааллыг харсан (15)<br>` +
      `${ok(c3)} Цонхоор шүүж (≥ 3 алхам) өөрчлөлтийн хурдыг ≥ 3 удаа тооцсон (15)<br>${ok(c4)} Хамгийн хурдан өссөн үе: ${D0.P[Dt.boom]} — таны сонголт ${PRN[ix(["p1", "p2", "p3", "p4"], P.guess)]} (25)<br>` +
      `${ok(c5)} Тархалтын гол чиглэл: ${DIR8[Dt.dir]} — таны сонголт ${DIR8[ix(DIR8.map((_, q) => "d" + q), P.dir)]} (25)<br>Үе тус бүрийн өсөлт: ` +
      Dt.inc.map((v, q) => `${D0.P[q]}: ${nf(v, 1)} км²`).join(" · ") + ". Өөрчлөлтийн хурд = ΔA / Δt; хурдасч буй тэлэлтэд нийт талбайн муруй хотойно. Тоо — сургалтын.");
    X.step(5);
  }
  return {
    title: "Цаг хугацааны GIS: анимац, шүүлт, орон зай-цагийн куб, өөрчлөлтийн хурд",
    goal: "Цаг хугацаагаар өөрчлөгдөх орон зайн өгөгдлийг (хотын тэлэлт эсвэл царцааны тархалт) <b>анимац</b>, <b>цагийн цонхны шүүлт</b>, <b>орон зай-цагийн куб</b> (x, y, t)-аар " +
      "шинжилж нийт талбай, <b>өөрчлөлтийн хурд</b> (км²/жил), төвийн шилжилтийн чиглэлийг хэмжих; хамгийн хурдан өссөн үе ба тархалтын гол чиглэлийг тогтоох.",
    kit: ["Зохиомол растер цуваа 48 × 30 нүд (250 м), 41 агшин", "Анимац (1–8 алхам/с)", "Цагийн цонхны шүүлт", "Орон зай-цагийн куб (3D воксел)", "Талбайн муруй A(t)",
      "Төвийн шилжилт (жинлээгүй төв)"],
    theory: "<b>Орон зай-цаг хугацааны өгөгдөл</b> — объект/нүд бүр «хэзээ» гэдэг шинжтэй (агшин эсвэл үргэлжлэх хугацаа). <b>Цагийн шүүлт</b> — [t − Δ, t] цонхонд хамаарахыг л харуулна. " +
      "<b>Орон зай-цагийн куб</b> (Хегерстранд): хэвтээ тэнхлэг — x, y, босоо — t; үйл явдлын бөөгнөрөл, тархалтын «конус» харагдана.<br><b>Өөрчлөлтийн хурд</b> = (A(t₂) − A(t₁))/(t₂ − t₁); " +
      "харьцангуй өсөлт = ΔA/A₁/Δt. <b>Төвийн шилжилт</b> — бүх эзэлсэн нүдний дундаж координатын зөрүү (км, чиглэл° — хойдоос цагийн зүүгээр). " +
      "Хотын тэлэлт гол зам дагуу хурдан, хиймэл дагуул хотыг үүсгэж болно; царцаа салхины чиглэлд түрүүлж, хамгаалалтын арга хэмжээний дараа удаашрана. Өгөгдөл — зохиомол, тоо — сургалтын.",
    safety: "Компьютерийн ажил. Царцаа, хортон шавьжийн голомтод хээрийн ажил хийхэд хими боловсруулалтын хугацаа, салхины чиглэлийг тооцож бүрэн хамгаалалтын хувцас, амны хаалт өмсөнө; " +
      "боловсруулсан талбайд хоригийн хугацаанд мал бэлчээхгүй. Хотын тэлэлтийн зургийг газрын маргаанд ашиглахдаа он, эх сурвалжийг тэмдэглэнэ.",
    steps: ["Өгөгдлийн цувааг сонгож «Тоглуулах»-аар анимацыг үзнэ; кубын босоо тэнхлэгийг ажиглана.", "Хугацааг гулсуураар өөрчилж хамгийн багадаа 6 агшинд нийт талбайг бүртгэнэ.",
      "Цагийн цонхыг (≥ 3 алхам) тохируулж шинээр нэмэгдсэн талбай, өөрчлөлтийн хурдыг бүртгэнэ.", "Хамгийн хурдан өссөн үеийг сонгоно.", "Төвийн шилжилтээр тархалтын гол чиглэлийг сонгоно.",
      "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "ds", n: "Өгөгдлийн цуваа", opts: [["urb", TDS.urb.n], ["loc", TDS.loc.n]], v: "urb" },
      { k: "t", n: "Хугацааны алхам (0–40)", min: 0, max: NS, step: 1, v: 20 },
      { k: "win", n: "Шүүлтийн цонх (алхам)", min: 1, max: 20, step: 1, v: 5 },
      { k: "spd", n: "Анимацын хурд", u: "алхам/с", min: 1, max: 8, step: 1, v: 4 },
      { k: "guess", n: "Хамгийн хурдан өссөн үе", opts: PRN.map((t, q) => ["p" + (q + 1), t]), v: "p1" },
      { k: "dir", n: "Тархалтын гол чиглэл", opts: DIR8.map((t, q) => ["d" + q, t]), v: "d0" },
    ],
    actions: [{ k: "play", n: "Тоглуулах / зогсоох", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацааны алхам", y: "км² ба км²/нэгж хугацаа", type: "both", series: [{ n: "Нийт талбай A(t)", c: "#1d4ed8" }, { n: "Өөрчлөлтийн хурд", c: "#f97316" }] },
    cols: ["Цуваа", "Хугацаа", "Талбай, км²", "Цонх, алхам", "Шинэ, км²", "Хурд", "Шилжилт, км", "Чиглэл"],
    view: camView(K, 7.6, 1.25),
    reset() { st.seed = seed0(); st.log = []; st.play = false; st.played = 0; st.tf = clamp(+P.t, 0, NS); X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) {
      if (!Dt) return;
      if (k === "ds") { st.play = false; build(); } else if (k === "t") { st.tf = clamp(+P.t, 0, NS); update(); X.step(1); } else if (k === "win") { update(); X.step(2); }
      else if (k === "guess") X.step(3); else if (k === "dir") X.step(4);
    },
    onAction(k) {
      if (k === "play") { st.play = !st.play; if (st.play) { if (+P.t >= NS) { st.tf = 0; X.setParam("t", 0); update(); } st.played++; X.step(0); } else draw(); }
      else if (k === "rec") { const di = ix(["urb", "loc"], cur.ds), r = [di, cur.s, cur.win, +cur.A.toFixed(4), +cur.nA.toFixed(4), Number.isFinite(cur.rate) ? +cur.rate.toFixed(4) : 0,
          Number.isFinite(cur.sh) ? Math.round(cur.sh) : 0, Number.isFinite(cur.b) ? Math.round(cur.b) : -1];
        st.log.push(r); if (st.log.length > 40) st.log.shift(); const D0 = TDS[cur.ds];
        X.row([D0.n.split(" (")[0], nf(cur.t, 0) + " " + D0.u, nf(cur.A, 2), cur.win, nf(cur.nA, 2), nf(cur.rate, 2) + " " + D0.ru, km(cur.sh, 2), Number.isFinite(cur.b) ? DIR8[oct(cur.b)] : "—"]);
        X.plot(0, cur.s, cur.A); if (Number.isFinite(cur.rate)) X.plot(1, cur.s, cur.rate);
        const L0 = st.log.filter((q) => q[0] === di); if (new Set(L0.map((q) => q[1])).size >= 6) X.step(1); if (L0.filter((q) => q[2] >= 3).length >= 3) X.step(2);
        X.note(`Бүртгэв: ${nf(cur.t, 0)} ${D0.u} — ${nf(cur.A, 2)} км², хурд ${nf(cur.rate, 2)} ${D0.ru}`); }
      else if (k === "new") { st.seed = seed0(); st.play = false; build(); X.note("Шинэ зохиомол өгөгдөл (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      if (!st.play || !Dt) return; st.tf = Math.min(NS, st.tf + clamp(dt, 0, 0.05) * clamp(+P.spd, 1, 8)); const s = Math.floor(st.tf);
      if (s !== Math.round(+P.t)) { X.setParam("t", s); update(); } if (st.tf >= NS) { st.play = false; draw(); }
    },
    read: () => cur ? [["Хугацаа", nf(cur.t, cur.ds === "urb" ? 0 : 1), TDS[cur.ds].u], ["Нийт талбай", nf(cur.A, 2), "км²"], ["Цонхонд шинэ", nf(cur.nA, 2), "км²"],
      ["Өөрчлөлтийн хурд", nf(cur.rate, 2), TDS[cur.ds].ru], ["Төвийн шилжилт", km(cur.sh, 2), "км"], ["Чиглэл", Number.isFinite(cur.b) ? DIR8[oct(cur.b)] : "—"], ["Анимац", st.play ? "явж байна" : "зогссон"]] : [],
    busy: () => st.play,
    snap: () => pack({ seed: st.seed, log: st.log, play: st.play, tf: st.tf, played: st.played }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [Math.round(num(r[0], 0, 1, 0)), Math.round(num(r[1], 0, NS, 0)), Math.round(num(r[2], 1, 20, 1)),
        num(r[3], 0, 1e4, 0), num(r[4], 0, 1e4, 0), num(r[5], 0, 1e4, 0), Math.round(num(r[6], 0, 1e5, 0)), Math.round(num(r[7], -1, 360, -1))]);
      st.play = s.play === true; st.tf = num(s.tf, 0, NS, clamp(+P.t, 0, NS)); st.played = Math.round(num(s.played, 0, 1e6, 0));
      if (sd !== st.seed || !Dt) { st.seed = sd; build(); } else update();
    },
    dispose() { base.dispose(); pg.dispose(); pm.dispose(); K.root.remove(cube); K.root.remove(plinth); },
  };
};

/* ======================= web — Web GIS: хавтангийн пирамид, z/x/y, масштаб, ачаалал, давхарга, попап ======================= */
const RES0 = 156543.03392804097; // м/пиксел, z = 0, экваторт (2πR/256, R = 6378137 м — Web Меркатор)
const PLC = { ub: ["Улаанбаатар", 106.917, 47.918], hovd: ["Ховд", 91.642, 48.005], choi: ["Чойбалсан", 114.531, 48.07], dal: ["Даланзадгад", 104.42, 43.57],
  mrn: ["Мөрөн", 100.16, 49.64] }; // ойролцоо координат
const PLK = Object.keys(PLC);
const SCR = { ph: ["Утас 360 × 640", 360, 640], lap: ["Зөөврийн 1366 × 768", 1366, 768], fhd: ["Дэлгэц 1920 × 1080", 1920, 1080] }, SCK = Object.keys(SCR);
const NET = { g3: ["3G ≈ 2 Мбит/с", 2, 0.15], g4: ["4G ≈ 20 Мбит/с", 20, 0.05], fib: ["Шилэн кабель ≈ 100 Мбит/с", 100, 0.012] }; // [нэр, Мбит/с, RTT с] — сургалтын утга
const MNG = [87.73, 41.58, 119.93, 52.15]; // Монголын хүрээ (ойролцоо)
function tileXY(lon, lat, z) { const n = 2 ** z, la = clamp(lat, -85.0511, 85.0511) * D2R, fx = (lon + 180) / 360 * n, fy = (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n;
  return { n, fx, fy, x: clamp(Math.floor(fx), 0, n - 1), y: clamp(Math.floor(fy), 0, n - 1) }; }
const tkb = (fmt, z) => (fmt === "pbf" ? 3 + 1.6 * Math.min(z, 14) : 8 + 2.2 * z); // хавтангийн дундаж хэмжээ, КБ (сургалтын утга); вектор z > 14-д шинээр татахгүй (overzoom)
function loadEst(o) {
  const [, w, h] = SCR[o.scr], [, mb, rtt] = NET[o.net], nt = (Math.ceil(w / 256) + 1) * (Math.ceil(h / 256) + 1), dl = o.cache ? Math.ceil(nt * 0.3) : nt;
  const kb = dl * tkb(o.fmt, o.z), tr = kb * 8 / 1000 / mb, rt = rtt * Math.ceil(dl / 6), rd = o.fmt === "pbf" ? nt * (o.scr === "ph" ? 0.012 : 0.005) : nt * 0.001;
  return { nt, dl, kb, t: tr + rt + rd, tr, rt, rd };
}
function pyr(z1, bb) { let n = 0; for (let z = 0; z <= z1; z++) { if (!bb) { n += 4 ** z; continue; } const a = tileXY(bb[0], bb[3], z), b = tileXY(bb[2], bb[1], z); n += (b.x - a.x + 1) * (b.y - a.y + 1); } return n; }
const tcol = (z, x, y) => { const h = hash(z, x, y); return `hsl(${h % 360},${38 + (h >> 9) % 20}%,${80 + (h >> 13) % 9}%)`; };
const big = (n) => (n >= 1e9 ? nf(n / 1e9, 2) + " тэрбум" : n >= 1e6 ? nf(n / 1e6, 2) + " сая" : nfi(n));
const gbS = (kb) => (kb >= 1e9 ? nf(kb / 1e9, 2) + " ТБ" : kb >= 1e6 ? nf(kb / 1e6, 2) + " ГБ" : kb >= 1e3 ? nf(kb / 1e3, 1) + " МБ" : nf(kb, 0) + " КБ");

M.web = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], quiz: null, pop: 0 };
  let cur = null, ph = 0;
  const brd = G.board(1024, 640, { ...BRD, title: "Web GIS — хавтангийн зураг" });
  const S = 2.3, PX = RA.at[0] - 0.45, PZ = RA.at[2], LV = [0, 1, 2, 3].map((q) => mkPlane(X, K, { w: S, d: S, at: [PX, 0, PZ], y: 0.4 + (3 - q) * 0.56, cw: SM ? 256 : 384,
    name: "Пирамидын түвшин", op: 0.94, ro: 4 + q }));
  const LL = LV.map((q, i) => K.label("", [PX - S / 2 - 0.1, 0.45 + (3 - i) * 0.56, PZ + S / 2], { wide: true }));
  const col = K.rod(0.02, "#dc2626"), base = K.plate(S + 0.3, S + 0.3, "#334155", { h: 0.12 }); base.position.set(PX, 0, PZ); K.root.add(base, col);
  const lap = K.laptop({ screen: true }), rack = K.rack({ u: 6, h: 2.4, w: 1.2, d: 1.1 }); K.put(lap, 5.75, 0, 1.95, -0.5, 0.85); K.put(rack, 5.95, 0, -2.0, -0.35, 0.7);
  X.tag(lap.g, "Клиент — хөтөч (хавтан хүсэх, буулгах)"); X.tag(rack.g, "Хавтангийн сервер (кэштэй пирамид)");
  K.label("Клиент", [5.75, 1.2, 1.95], { wide: true }); K.label("Хавтангийн сервер", [5.95, 1.95, -2.0], { wide: true });
  const A0 = [5.9, 0.9, -1.62], A1 = [5.72, 0.66, 1.55]; K.beam(A0, A1, { c: "#38bdf8", op: 0.35, r: 0.015 });
  const pk = K.inst(K.boxGeo(), 6, { glow: true }); for (let i = 0; i < 6; i++) pk.color(i, "#38bdf8");
  const cxy = () => (P.plc === "cus" ? [num(+P.lon, -180, 180, 0), num(+P.lat, -85, 85, 0)] : [PLC[P.plc][1], PLC[P.plc][2]]);
  const pname = () => (P.plc === "cus" ? "Сонгосон цэг" : PLC[P.plc][0]);
  function compute() {
    const [lon, lat] = cxy(), z = clamp(Math.round(+P.z), 0, 18), t = tileXY(lon, lat, z), res = RES0 * Math.cos(lat * D2R) / t.n, le = loadEst({ z, fmt: P.fmt, scr: P.scr, net: P.net, cache: !!P.cache });
    cur = { lon, lat, z, ...t, ytms: t.n - 1 - t.y, px: Math.floor((t.fx - t.x) * 256), py: Math.floor((t.fy - t.y) * 256), res, scale: res / 0.00028, le,
      wN: pyr(z), mN: pyr(z, MNG), mKb: pyr(z, MNG) * tkb(P.fmt, z) * 0.7 };
    draw(); pyr3(); screen();
  }
  function tiles(c, x, y, w, h, z, fx, fy, s, o = {}) { // (fx, fy) — хавтангийн бутархай координат төвд; s — px / хавтан
    const n = 2 ** z; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = "#cbd5e1"; c.fillRect(x, y, w, h);
    const cx = x + w / 2, cy = y + h / 2, i0 = Math.floor(fx - w / 2 / s) - 1, i1 = Math.ceil(fx + w / 2 / s), j0 = Math.floor(fy - h / 2 / s) - 1, j1 = Math.ceil(fy + h / 2 / s);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (j < 0 || j >= n) continue; const ii = ((i % n) + n) % n, X0 = cx + (i - fx) * s, Y0 = cy + (j - fy) * s;
      c.fillStyle = tcol(z, ii, j); c.fillRect(X0, Y0, s, s); c.strokeStyle = "#64748b"; c.lineWidth = 1; c.strokeRect(X0 + 0.5, Y0 + 0.5, s - 1, s - 1);
      if (s >= 64) tx(c, `${z}/${ii}/${j}`, X0 + s / 2, Y0 + s / 2, { s: clamp(s / 7, 10, 15), w: 700, a: "center", c: "#334155", max: s - 6 });
      if (o.poi && s >= 40) { const R = rx(hash(z, ii, j, 7)), np = 1 + R.int(0, 2); for (let q = 0; q < np; q++) dot(c, X0 + s * (0.15 + 0.7 * R()), Y0 + s * (0.15 + 0.7 * R()), 4, "#7c3aed", "#fff", 1.2); } }
    c.restore(); return { cx, cy };
  }
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, u = cur, [, sw, sh] = SCR[P.scr]; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H);
    title(c, W, `${pname()}: z = ${u.z}, хавтан ${u.z}/${u.x}/${u.y}`, "Web Меркатор (EPSG:3857)");
    // дэлгэцийн харагдац
    const ax = 6, ay = 40, aw = 624, ah = 404, f = Math.min((aw - 16) / sw, (ah - 16) / sh), vw = sw * f, vh = sh * f, vx = ax + (aw - vw) / 2, vy = ay + (ah - vh) / 2;
    c.fillStyle = "#0f172a"; c.fillRect(ax, ay, aw, ah); tiles(c, vx, vy, vw, vh, u.z, u.fx, u.fy, 256 * f, { poi: !!P.lyr });
    c.strokeStyle = "#f8fafc"; c.lineWidth = 2; c.strokeRect(vx, vy, vw, vh); const mx = vx + vw / 2, my = vy + vh / 2; dot(c, mx, my, 7, "#dc2626", "#fff", 2);
    const pw = 236, phh = 112, bx = clamp(mx + 12, vx + 4, vx + vw - pw - 4), by = clamp(my - phh - 12, vy + 4, vy + vh - phh - 4);
    c.fillStyle = "rgba(255,255,255,.96)"; c.fillRect(bx, by, pw, phh); c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(bx + 0.5, by + 0.5, pw - 1, phh - 1);
    lns(c, [[pname(), "#0f172a", 800], [`${nf(u.lon, 3)}° з.у., ${nf(u.lat, 3)}° х.ө.`], [`Хавтан (XYZ) ${u.z}/${u.x}/${u.y} · TMS y = ${u.ytms}`, "#1d4ed8", 700],
      [`Хавтан доторх пиксел: (${u.px}, ${u.py})`]], bx + 9, by + 16, pw - 18, 23, 13);
    tx(c, `${SCR[P.scr][0]} · ${P.lyr ? "POI давхарга асаалттай" : "суурь давхарга"}`, ax + 10, ay + ah - 12, { s: 12, w: 700, c: "#e2e8f0" });
    // хүсэлт ба ачаалал
    let y = box(c, 6, 450, 624, 184, "Хүсэлт ба ачаалах хугацаа (тооцоо)");
    tx(c, `GET /tiles/${u.z}/${u.x}/${u.y}.${P.fmt === "pbf" ? "pbf" : "png"}`, 18, y + 2, { s: 14, w: 700, m: true, c: "#0f766e", max: 600 });
    const le = u.le, bw = 590, tt = Math.max(le.t, 1e-3), parts = [["Дамжуулалт", le.tr, "#2563eb"], ["RTT × ээлж", le.rt, "#f59e0b"], ["Клиентэд зурах", le.rd, "#7c3aed"]]; let xx = 18;
    parts.forEach(([t, v, cc]) => { const ww = v / tt * bw; c.fillStyle = cc; c.fillRect(xx, y + 22, ww, 22); xx += ww; });
    parts.forEach(([t, v, cc], q) => { c.fillStyle = cc; c.fillRect(18 + q * 200, y + 58, 12, 12); tx(c, `${t}: ${nf(v, 2)} с`, 36 + q * 200, y + 64, { s: 12.5, w: 700, max: 160 }); });
    lns(c, [[`Харагдацад ${le.nt} хавтан, татах ${le.dl} (${P.cache ? "кэш 70 %" : "кэшгүй"}) · ${nf(le.kb, 0)} КБ · ${NET[P.net][0]}`], [`Нийт ≈ ${nf(le.t, 2)} с`, le.t > 3 ? "#dc2626" : "#15803d", 800]],
      18, y + 92, 600, 22, 13.5);
    // тооцооны самбар
    y = box(c, 638, 40, 380, 316, "Хавтангийн тооцоо");
    lns(c, [[`n = 2^z = ${nfi(u.n)} хавтан / тэнхлэг`, "#0f172a", 700], [`x = ⌊(λ + 180)/360 · n⌋ = ${u.x}`], [`y = ⌊(1 − ln(tan φ + sec φ)/π)/2 · n⌋ = ${u.y}`], [`TMS: y′ = n − 1 − y = ${u.ytms}`],
      [`Нарийвчлал: ${nf(u.res, u.res < 10 ? 2 : 0)} м/пиксел (φ = ${nf(u.lat, 1)}°)`, "#1d4ed8", 700], [`Масштаб ≈ 1 : ${nfi(u.scale)} (0.28 мм пиксел)`, "#1d4ed8", 700], null,
      [`Пирамид 0…${u.z}: дэлхий ${big(u.wN)} хавтан`], [`Монгол 0…${u.z}: ${big(u.mN)} хавтан ≈ ${gbS(u.mKb)}`], [`(${P.fmt === "pbf" ? "вектор" : "растер"}, ≈30 % хоосон/давтагдсан хавтан хасав)`, "#64748b"]],
      650, y + 2, 356, 23, 13.5);
    y = box(c, 638, 362, 380, 272, "Даалгавар: хавтангийн дугаар"); const q = st.quiz;
    if (q) { y = wrapT(c, `z = ${q.z}-д «${PLC[q.p][0]}» цэгийн хавтан (XYZ) аль нь вэ?`, 650, y + 4, 356, 20, { s: 14, w: 700, c: "#1e3a8a" });
      q.c.forEach((cd, k) => { const sel = P.qa === "abcd"[k], good = q.done && k === q.a, bad = q.done && sel && k !== q.a;
        tx(c, `${"ABCD"[k]}.  ${cd[0]}/${cd[1]}/${cd[2]}`, 664, y + 10 + k * 30, { s: 16, w: 800, m: true, c: good ? "#15803d" : bad ? "#dc2626" : sel ? "#1d4ed8" : "#334155" }); });
      if (q.done) tx(c, q.ok ? "✓ Зөв" : "✗ Буруу — TMS ба XYZ-ийн y-г андуурах нь түгээмэл", 650, y + 136, { s: 13, w: 800, c: q.ok ? "#15803d" : "#dc2626", max: 356 }); }
    else wrapT(c, "«Шинэ даалгавар» дарж хавтангийн дугаар тооцох асуулт авна. Хариугаа «Хариулт» сонголтоор тэмдэглээд «Хариулах».", 650, y + 6, 356, 20, { s: 14, w: 600, c: "#475569" });
    brd.dirty();
  }
  function pyr3() {
    const u = cur, za = Math.max(0, u.z - 3), nL = u.z - za + 1, ta = tileXY(u.lon, u.lat, za);
    LV.forEach((pl, l) => { const on = l < nL; pl.mesh.visible = on; LL[l].show(on); if (!on) return; const z = za + l, m = 2 ** l, t = tileXY(u.lon, u.lat, z);
      LL[l].set(`z = ${z} (${m}×${m})`);
      pl.draw((c, w, h) => { const s = w / m; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const ii = ta.x * m + i, jj = ta.y * m + j, hit = ii === t.x && jj === t.y;
        c.fillStyle = hit ? "#fca5a5" : tcol(z, ii, jj); c.fillRect(i * s, j * s, s, s); c.strokeStyle = hit ? "#dc2626" : "#475569"; c.lineWidth = hit ? 4 : 1.5; c.strokeRect(i * s + 1, j * s + 1, s - 2, s - 2);
        if (s >= 60) tx(c, `${z}/${ii}/${jj}`, i * s + s / 2, j * s + s / 2, { s: clamp(s / 6, 11, 24), w: 800, a: "center", c: "#1e293b", max: s - 6 }); } }); });
    const fx = (u.fx / 2 ** (u.z - za) - ta.x), fy = (u.fy / 2 ** (u.z - za) - ta.y); K.seg(col, [PX - S / 2 + fx * S, 0.14, PZ - S / 2 + fy * S], [PX - S / 2 + fx * S, 0.42 + 3 * 0.56 + 0.1, PZ - S / 2 + fy * S], 0.02);
  }
  function screen() { if (!lap.scr) return; const u = cur; lap.scr.set((c, W, H) => { tiles(c, 0, 0, W, H, u.z, u.fx, u.fy, W / 3.2, { poi: !!P.lyr }); dot(c, W / 2, H / 2, 6, "#dc2626", "#fff", 2); }); }
  function newQuiz() {
    const R = rx(hash(st.seed, "quiz", st.log.length, st.pop)), p = R.pick(PLK), z = R.int(6, 13), t = tileXY(PLC[p][1], PLC[p][2], z);
    const cs = [[z, t.x, t.y], [z, t.x, t.n - 1 - t.y], [z, t.y, t.x], [z, t.x + 1, t.y - 1]], o = R.shuffle([0, 1, 2, 3]);
    st.quiz = { p, z, c: o.map((k) => cs[k]), a: o.indexOf(0), done: 0, ok: 0 }; draw(); X.note(`Даалгавар: z = ${z}, ${PLC[p][0]}`);
  }
  function score() {
    const L0 = st.log, c1 = new Set(L0.map((r) => r[0])).size >= 4, c2 = !!(st.quiz && st.quiz.ok), zz = (f) => new Set(L0.filter((r) => r[5] === f).map((r) => r[0]));
    const c3 = [...zz(0)].some((z) => zz(1).has(z)), c4 = L0.some((r) => r[6] === 1) && L0.some((r) => r[6] === 0), c5 = new Set(L0.map((r) => r[7])).size >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 4 масштабын түвшинд хавтан, нарийвчлал, ачааллыг тооцож бүртгэсэн (20)<br>${ok(c2)} Хавтангийн дугаарын даалгаврыг зөв бодсон (25)<br>` +
      `${ok(c3)} Ижил z-д растер ба вектор хавтанг харьцуулсан (20)<br>${ok(c4)} Кэштэй ба кэшгүй ачааллыг харьцуулсан (15)<br>${ok(c5)} ≥ 2 дэлгэцийн хэмжээнд тооцсон (20)<br>` +
      `Нарийвчлал z-ээр 2 дахин, хавтангийн тоо 4 дахин өснө: дэлхийг z = 18 хүртэл ${big(pyr(18))} хавтан. Иймээс сервер зөвхөн хүссэн хавтанг кэшлэж, вектор хавтанг z ≈ 14-өөс дээш ` +
      "клиент дээр томруулж зурна (overzoom). Хэмжээ, хурд — сургалтын утга.");
    X.step(5);
  }
  return {
    title: "Web GIS: хавтангийн пирамид, масштабын түвшин, z/x/y тооцоо, ачаалал",
    goal: "Вэб газрын зургийн <b>хавтангийн пирамид</b>-ыг (z = 0…18, 256 пиксел) судалж уртраг, өргөрөгөөс <b>хавтангийн дугаар</b> (z/x/y, TMS), <b>м/пиксел</b>, масштабыг тооцох; " +
      "дэлгэцийн хэмжээ, растер/вектор хавтан, сүлжээ, кэшээс ачаалах хугацаа хэрхэн хамаарахыг хэмжих; давхарга асааж, попапаар хавтан доторх байрлалыг унших.",
    kit: ["Web Меркатор хавтангийн тооцоолуур", "3D пирамид (4 түвшин, quadtree)", "Клиент (хөтөч) ба хавтангийн сервер", "Дэлгэцийн харагдац, POI давхарга, попап",
      "Ачааллын тооцоо (RTT, дамжуулалт, зурах)", "Монголын хүрээний хавтангийн тоо"],
    theory: "<b>Хавтан (tile)</b> — 256 × 256 пиксел зураг (растер PNG/JPEG) эсвэл вектор өгөгдөл (геометр + шинж, клиент зурна). z түвшинд n = 2<sup>z</sup> × 2<sup>z</sup> хавтан.<br>" +
      "x = ⌊(λ + 180°)/360° · n⌋, y = ⌊(1 − ln(tan φ + sec φ)/π)/2 · n⌋ (XYZ: y хойдоос өмнө тийш; TMS: y′ = n − 1 − y).<br>" +
      "<b>Нарийвчлал</b> = 156 543.03 · cos φ / 2<sup>z</sup> м/пиксел; масштаб ≈ нарийвчлал / 0.00028 м (стандарт пиксел 0.28 мм).<br>" +
      "<b>Ачаалал:</b> хавтангийн тоо ≈ (⌈W/256⌉ + 1)(⌈H/256⌉ + 1); хугацаа ≈ хэмжээ·8/хурд + RTT · ⌈тоо/6⌉ (6 зэрэгцээ холболт) + зурах хугацаа. " +
      "Кэш давтан хүсэлтийг багасгана. Хавтангийн хэмжээ, сүлжээний хурд — сургалтын утга; хотын координат — ойролцоо.",
    safety: "Компьютерийн ажил. Нийтийн хавтангийн серверээс олноор (bulk) татаж авах нь үйлчилгээний нөхцөлийг зөрчиж, серверийг ачаална — өөрийн кэш/сервер ашигла. " +
      "Хувийн байршил (гэр, ажлын газар)-ыг попапад нийтэд бүү харуул.",
    steps: ["Цэг ба масштабын түвшинг сонгож хавтангийн дугаар, нарийвчлал, масштабыг уншина; 3D пирамидад хавтангийн мөчир (quadtree)-ийг харна.",
      "≥ 4 өөр z-д тооцоог бүртгэнэ.", "Растер ба вектор хавтан, кэш асаах/унтраах, дэлгэцийн хэмжээг сольж ачааллыг харьцуулна.", "POI давхаргыг асааж попапын мэдээллийг шалгана.",
      "«Шинэ даалгавар» — хавтангийн дугаарыг бодож хариулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "plc", n: "Цэг", opts: [...PLK.map((q) => [q, PLC[q][0]]), ["cus", "Өөр цэг (уртраг, өргөрөг)"]], v: "ub" },
      { k: "lon", n: "Уртраг (өөр цэг)", u: "°", min: -180, max: 180, step: 0.5, v: 106.5 },
      { k: "lat", n: "Өргөрөг (өөр цэг)", u: "°", min: -85, max: 85, step: 0.5, v: 47.5 },
      { k: "z", n: "Масштабын түвшин z", min: 0, max: 18, step: 1, v: 10 },
      { k: "scr", n: "Дэлгэц", opts: SCK.map((q) => [q, SCR[q][0]]), v: "lap" },
      { k: "fmt", n: "Хавтангийн төрөл", opts: [["png", "Растер (PNG)"], ["pbf", "Вектор"]], v: "png" },
      { k: "net", n: "Сүлжээ", opts: Object.keys(NET).map((q) => [q, NET[q][0]]), v: "g4" },
      { k: "cache", n: "Хөтчийн кэш", bool: true, v: false },
      { k: "lyr", n: "POI давхарга", bool: true, v: false },
      { k: "qa", n: "Хариулт", opts: [["a", "A"], ["b", "B"], ["c", "C"], ["d", "D"]], v: "a" },
    ],
    actions: [{ k: "rec", n: "Тооцоо бүртгэх", icon: "rec", pri: true }, { k: "quiz", n: "Шинэ даалгавар", icon: "shuffle" }, { k: "ansq", n: "Хариулах", icon: "check" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Масштабын түвшин z", y: "Ачаалах хугацаа, с", type: "scatter", series: [{ n: "Растер", c: "#2563eb" }, { n: "Вектор", c: "#7c3aed" }] },
    cols: ["Цэг", "z", "x", "y", "TMS y", "м/пиксел", "Масштаб 1:", "Хавтан", "КБ", "Хугацаа, с", "Төрөл"],
    view: camView(K, 7.4, 1.2),
    reset() { st.seed = seed0(); st.log = []; st.quiz = null; st.pop = 0; X.clearRows(); X.result(null); X.plotClear(); compute(); },
    onParam(k) { if (k === "qa") { draw(); return; } compute(); if (k === "lyr" && P.lyr) { st.pop++; X.step(3); } if (k === "z" || k === "plc") X.step(0); if (k === "fmt" || k === "cache" || k === "scr") X.step(2); },
    onAction(k) {
      if (k === "rec") { const u = cur, r = [u.z, u.x, u.y, +u.res.toPrecision(5), +u.le.t.toFixed(3), P.fmt === "pbf" ? 1 : 0, P.cache ? 1 : 0, ix(SCK, P.scr)];
        st.log.push(r); if (st.log.length > 40) st.log.shift();
        X.row([pname(), u.z, u.x, u.y, u.ytms, nf(u.res, u.res < 10 ? 2 : 0), nfi(u.scale), u.le.nt, nf(u.le.kb, 0), nf(u.le.t, 2), P.fmt === "pbf" ? "вектор" : "растер"]);
        X.plot(P.fmt === "pbf" ? 1 : 0, u.z, u.le.t); if (new Set(st.log.map((q) => q[0])).size >= 4) X.step(1);
        X.note(`Бүртгэв: z = ${u.z} → ${u.z}/${u.x}/${u.y}, ${nf(u.res, 1)} м/пиксел, ${nf(u.le.t, 2)} с`); }
      else if (k === "quiz") newQuiz();
      else if (k === "ansq") { const q = st.quiz; if (!q) { X.note("Эхлээд «Шинэ даалгавар» дарна уу", true); return; } q.done = 1; q.ok = "abcd".indexOf(P.qa) === q.a ? 1 : 0; draw();
        X.note(q.ok ? "Зөв! " + q.c[q.a].join("/") : "Буруу — зөв хариу: " + q.c[q.a].join("/"), !q.ok); X.step(4); }
      else if (k === "chk") score();
    },
    tick(dt) { if (!cur) return; dt = clamp(dt, 0, 0.05); ph = (ph + dt / clamp(cur.le.t, 0.4, 6)) % 1; const n = Math.min(6, cur.le.dl);
      for (let i = 0; i < 6; i++) { if (i >= n) { pk.hide(i); continue; } const f = (ph + i / 6) % 1; pk.set(i, lerp(A0[0], A1[0], f), lerp(A0[1], A1[1], f) - 0.04, lerp(A0[2], A1[2], f), 0.09, 0.09, 0.09); } },
    read: () => cur ? [["Хавтан (XYZ)", `${cur.z}/${cur.x}/${cur.y}`], ["TMS y", String(cur.ytms)], ["Нарийвчлал", nf(cur.res, cur.res < 10 ? 2 : 0), "м/пиксел"], ["Масштаб", "1:" + nfi(cur.scale)],
      ["Харагдацын хавтан", String(cur.le.nt)], ["Татах хэмжээ", nf(cur.le.kb, 0), "КБ"], ["Ачаалах хугацаа", nf(cur.le.t, 2), "с"], ["Даалгавар",
        st.quiz ? (st.quiz.done ? (st.quiz.ok ? "зөв" : "буруу") : "идэвхтэй") : "—"]] : [],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, quiz: st.quiz, pop: st.pop }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed; st.pop = Math.round(num(s.pop, 0, 1e6, 0));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [Math.round(num(r[0], 0, 18, 0)), Math.round(num(r[1], 0, 262143, 0)), Math.round(num(r[2], 0, 262143, 0)),
        num(r[3], 0, 2e5, 0), num(r[4], 0, 1e3, 0), r[5] === 1 ? 1 : 0, r[6] === 1 ? 1 : 0, Math.round(num(r[7], 0, 2, 0))]);
      const q = s.quiz && typeof s.quiz === "object" ? s.quiz : null;
      st.quiz = q && PLK.includes(q.p) && Array.isArray(q.c) && q.c.length === 4 ? { p: q.p, z: Math.round(num(q.z, 0, 18, 8)), c: q.c.map((cd) => arr(cd, 3).map((v) => Math.round(num(v, -1, 262144, 0)))),
        a: Math.round(num(q.a, 0, 3, 0)), done: q.done ? 1 : 0, ok: q.ok ? 1 : 0 } : null;
      if (st.quiz && st.quiz.c.some((cd) => cd.length !== 3)) st.quiz = null; compute();
    },
    dispose() { LV.forEach((q) => q.dispose()); },
  };
};

/* ======================= inter — интерактив зураг: масштабаас хамаарах шошго, тэмдэг, ерөнхийлөлт, попап, давхарга, шүүлтүүр ======================= */
const IEXT = [0, 0, 40000, 25000], IZ0 = 11, ICOS = Math.cos(47 * D2R), POIN = ["Сургууль", "Эмнэлэг", "Шатахуун"], POIC = ["#2563eb", "#dc2626", "#ca8a04"];
const ITHR = [15000, 6000, 2500, 1000, 400, 0, 0]; // z = 11…17: шошготой суурингийн хамгийн бага хүн ам (масштабын дүрэм)
// Дуглас–Пойкер (давталтаар) → үлдэх оройн индекс
function dpS(pts, eps) {
  const n = pts.length; if (n < 3 || eps <= 0) return pts.slice(); const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const S = [[0, n - 1]];
  while (S.length) { const [a, b] = S.pop(); let md = -1, mi = -1; for (let i = a + 1; i < b; i++) { const d = segD(pts[i], pts[a], pts[b]); if (d > md) { md = d; mi = i; } }
    if (md > eps) { keep[mi] = 1; S.push([a, mi], [mi, b]); } }
  return pts.filter((_, i) => keep[i]);
}
function interData(seed) {
  const R = rx(hash(seed, "int")), N = GK.noise(hash(seed, "intN")), H = IEXT[3], ph = R() * TAU, riv = [];
  for (let x = 0; x <= IEXT[2]; x += 40) riv.push([x, H * 0.47 + 3600 * Math.sin(x / 6800 + ph) + 1500 * N.fbm(x / 3000, 0.5, { oct: 4 }) + 70 * Math.sin(x / 170) * (0.5 + 0.5 * N.n2(x / 900, 3))]);
  const S = places(seed, 36, IEXT, "intS");
  S.forEach((s, i) => { s.rank = i === 0 ? 0 : i <= 6 ? 1 : 2; });
  const roads = [1, 2, 3, 4].filter((k) => S[k]).map((k) => { const a = S[0].p, b = S[k].p, L0 = dist(a, b), n = Math.max(2, Math.round(L0 / 250)), pts = [];
    for (let q = 0; q <= n; q++) { const t = q / n, w = q && q < n ? 60 * R.g() + 600 * Math.sin(t * Math.PI) * N.n2(k, 0.3) : 0, dx = (b[1] - a[1]) / L0, dy = -(b[0] - a[0]) / L0;
      pts.push([lerp(a[0], b[0], t) + dx * w, lerp(a[1], b[1], t) + dy * w]); } return pts; });
  const poi = []; for (let q = 0; q < 45; q++) { const s = S[R.int(0, Math.min(S.length - 1, 14))], a = R() * TAU, d = 250 + 1100 * R(); poi.push({ p: [clamp(s.p[0] + d * Math.cos(a), 0, IEXT[2]),
    clamp(s.p[1] + d * Math.sin(a), 0, H)], c: R.int(0, 2) }); }
  return { riv, roads, S, poi, g: dem(hash(seed, "intT"), "hill", 129, 81, VCELL) };
}

M.inter = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], pops: [], flt: 0 };
  let Di = null, T0 = null, mk = null, cur = null, I = null, cache = { e: -1, riv: null, rd: null };
  const brd = G.board(1024, 640, { ...BRD, title: "Интерактив газрын зураг" }), ov = document.createElement("canvas"); ov.width = SM ? 384 : 512; ov.height = Math.round(ov.width * 25 / 40);
  const fg = K.geo("gisc-frus", () => new T.ConeGeometry(1, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0)), fm = K.own("#38bdf8", { op: 0.2, side: true }), fr = new T.Mesh(fg, fm);
  fr.renderOrder = 7; X.tag(fr, "Харагдах хүрээ (дэлгэцийн газар) — өндөр нь масштабын түвшинг заана");
  function build() {
    Di = interData(st.seed); cache.e = -1; const g = Di.g, s = gstats(g), hf = hyp(s.min, s.max - s.min);
    if (!T0) { T0 = G.terrain(g, { size: RA.w, hx: 1.6, at: [RA.at[0], 0, RA.at[2]], color: hf, lift: 0.2, tag: "Гадарга — дарж суурин сонгох" }); T0.g.add(fr);
      I = K.inst(K.rodGeo(), 36, { parent: T0.g }); mk = T0.mark(0, 0, "#f59e0b", 1.3);
      X.tag(T0.mesh, "Гадарга — дарж суурин сонгох", () => { const q = T0.hit(G.ray()); if (!q) return; const x = q[0] * VCELL, y = (g.h - 1 - q[1]) * VCELL; let b = -1, bd = 2500;
        Di.S.forEach((f, i) => { const d = dist(f.p, [x, y]); if (d < bd) { bd = d; b = i; } }); if (b >= 0) { X.setParam("fid", b + 1); popup(b); } }); }
    else T0.set(g, { rebase: true });
    compute();
  }
  function popup(i) { if (!st.pops.includes(i)) { st.pops.push(i); if (st.pops.length > 36) st.pops.shift(); } compute(); if (st.pops.length >= 2) X.step(3); }
  const res = () => RES0 * ICOS / 2 ** clamp(Math.round(+P.z), IZ0, 17);
  function compute() {
    const z = clamp(Math.round(+P.z), IZ0, 17), r = res(), vw = 624 * r, vh = 404 * r, cx = IEXT[2] * clamp(+P.cx, 0, 100) / 100, cy = IEXT[3] * clamp(+P.cy, 0, 100) / 100;
    const e = clamp(+P.gen, 0, 4) * r; if (Math.abs(cache.e - e) > 1e-9) { cache = { e, riv: dpS(Di.riv, e), rd: Di.roads.map((q) => dpS(q, e)) }; }
    const ext = [cx - vw / 2, cy - vh / 2, cx + vw / 2, cy + vh / 2], inV = (p) => p[0] >= ext[0] && p[0] <= ext[2] && p[1] >= ext[1] && p[1] <= ext[3];
    const thr = P.rule ? ITHR[z - IZ0] : 0, vis = Di.S.map((s, i) => (s.pop >= +P.pmin ? i : -1)).filter((i) => i >= 0), sv = vis.filter((i) => inV(Di.S[i].p));
    const lab = sv.filter((i) => Di.S[i].pop >= thr), poiOk = (q) => (P.cat === "all" || +P.cat === q.c) && (!P.rule || z >= 14);
    const nv = cache.riv.length + cache.rd.reduce((s, q) => s + q.length, 0), n0 = Di.riv.length + Di.roads.reduce((s, q) => s + q.length, 0);
    cur = { z, r, ext, inV, vis, sv, lab, poiOk, nv, n0, kb: nv * 16 / 1024, dev: e / r, scale: r / 0.00028, placed: 0, coll: 0, drop: 0 };
    draw(); scene3();
  }
  const symR = (s) => (P.rule ? clamp(1.6 + 1.1 * (cur.z - IZ0), 2.5, 8.5) * [1.5, 1.15, 0.85][s.rank] : 6);
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, u = cur; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H);
    title(c, W, `Интерактив зураг: z = ${u.z}, 1 : ${nfi(u.scale)}`, "зохиомол өгөгдөл");
    const F = frame(u.ext, 6, 40, 624, 404, 0); c.save(); c.beginPath(); c.rect(6, 40, 624, 404); c.clip(); c.fillStyle = "#f1f5e9"; c.fillRect(6, 40, 624, 404);
    c.fillStyle = "#e5e7eb"; c.fillRect(F.X(IEXT[0]), F.Y(IEXT[3]), IEXT[2] * F.s, IEXT[3] * F.s); c.fillStyle = "#f7f3e3"; c.fillRect(F.X(0), F.Y(IEXT[3]), IEXT[2] * F.s, IEXT[3] * F.s);
    if (P.lyrR) strokeL(c, F, cache.riv, "#3b82f6", clamp(1 + 0.5 * (u.z - IZ0), 1.5, 5));
    if (P.lyrD) cache.rd.forEach((q) => { strokeL(c, F, q, "#78350f", clamp(2 + 0.6 * (u.z - IZ0), 2.5, 7)); strokeL(c, F, q, "#fde68a", clamp(0.8 + 0.4 * (u.z - IZ0), 1, 4)); });
    if (P.lyrP) for (const q of Di.poi) if (u.poiOk(q) && u.inV(q.p)) { const x = F.X(q.p[0]), y = F.Y(q.p[1]); c.fillStyle = POIC[q.c]; c.fillRect(x - 4, y - 4, 8, 8); c.strokeStyle = "#fff"; c.strokeRect(x - 4,
      y - 4, 8, 8); }
    for (const i of u.sv) { const s = Di.S[i]; dot(c, F.X(s.p[0]), F.Y(s.p[1]), symR(s), ["#7f1d1d", "#b91c1c", "#f87171"][s.rank], "#fff", 1.5); }
    // шошго: эрэмбээр (хүн ам), давхцал шалгах эсвэл бүгдийг
    const boxes = []; u.placed = 0; u.coll = 0; u.drop = 0;
    if (P.lyrL) for (const i of u.lab) { const s = Di.S[i], fs = [16, 14, 12.5][s.rank]; c.font = FNT(fs, 800); const w = c.measureText(s.name).width, x = F.X(s.p[0]) + symR(s) + 3, y = F.Y(s.p[1]);
      const bb = [x - 1, y - fs * 0.6, x + w + 1, y + fs * 0.6], hit = boxes.some((b) => !(bb[2] < b[0] || bb[0] > b[2] || bb[3] < b[1] || bb[1] > b[3]));
      if (hit && P.coll) { u.drop++; continue; } if (hit) u.coll++; boxes.push(bb); u.placed++; tx(c, s.name, x, y, { s: fs, w: 800, c: "#1f2937", halo: "rgba(255,255,255,.9)" }); }
    const fi = clamp(Math.round(+P.fid) - 1, 0, Di.S.length - 1), sf = Di.S[fi];
    if (u.inV(sf.p)) { const px = F.X(sf.p[0]), py = F.Y(sf.p[1]), pw = 220, ph = 96, bx = clamp(px + 12, 10, 626 - pw), by = clamp(py - ph - 12, 44, 440 - ph);
      c.strokeStyle = "#f59e0b"; c.lineWidth = 3; c.beginPath(); c.arc(px, py, symR(sf) + 5, 0, TAU); c.stroke();
      c.fillStyle = "rgba(255,255,255,.97)"; c.fillRect(bx, by, pw, ph); c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(bx + 0.5, by + 0.5, pw - 1, ph - 1);
      lns(c, [[`${sf.name}`, "#0f172a", 800], [`Хүн ам: ${nfi(sf.pop)}`], [`${RNK[sf.rank]}`], [`Сургууль/эмнэлэг: ${Di.poi.filter((q) => dist(q.p, sf.p) < 1500 && q.c < 2).length}`]], bx + 9, by + 15, pw - 18, 21,
        13); }
    c.restore(); c.strokeStyle = "#475569"; c.strokeRect(6.5, 40.5, 623, 403); sbar(c, F, 18, 424); north(c, 606, 74);
    let y = box(c, 6, 450, 624, 184, "Масштабын дүрэм ба давхарга");
    lns(c, [[`Шошгоны босго: ${P.rule ? "хүн ам ≥ " + nfi(ITHR[u.z - IZ0]) : "дүрэмгүй — бүгд"} · POI: ${P.rule ? "z ≥ 14" : "үргэлж"}`, "#0f172a", 700],
      [`Шошго: ${u.placed} байрлав, ${P.coll ? u.drop + " хасав (давхцал шалгав)" : u.coll + " давхцал"}`, u.coll ? "#dc2626" : "#15803d", 800],
      [`Ерөнхийлөлт ε = ${nf(+P.gen, 1)} пиксел = ${nf(u.dev * u.r, 0)} м: орой ${nfi(u.nv)} / ${nfi(u.n0)} (${nf(100 * u.nv / u.n0, 0)} %), ${nf(u.kb, 1)} КБ`],
      [`Давхарга: ${[P.lyrR && "гол", P.lyrD && "зам", P.lyrP && "POI", P.lyrL && "шошго"].filter(Boolean).join(", ") || "—"} · шүүлтүүр: хүн ам ≥ ${nfi(+P.pmin)}, POI ${P.cat === "all" ? "бүгд" : POIN[+P.cat]}`]],
      18, y + 2, 600, 24, 13.5);
    POIN.forEach((t, q) => { c.fillStyle = POIC[q]; c.fillRect(18 + q * 130, y + 112, 10, 10); tx(c, t, 34 + q * 130, y + 117, { s: 12.5, w: 700 }); });
    y = box(c, 638, 40, 380, 300, "Масштаб ба нарийвчлал");
    lns(c, [[`z = ${u.z} → ${nf(u.r, u.r < 10 ? 2 : 1)} м/пиксел`, "#1d4ed8", 800], [`Масштаб ≈ 1 : ${nfi(u.scale)}`, "#1d4ed8", 700], [`Харагдах талбай: ${km(624 * u.r)} × ${km(404 * u.r)} км`],
      [`Хүрээн дэх суурин: ${u.sv.length} / ${Di.S.length}`], null, ["Ерөнхийлөлтийн дүрэм: ε ≤ 1 пиксел бол", "#475569"], ["хэлбэрийн өөрчлөлт нүдэнд үл үзэгдэнэ.", "#475569"],
      [`Хамгийн их хазайлт: ${nf(u.dev, 2)} пиксел`, u.dev > 1 ? "#dc2626" : "#15803d", 700]], 650, y + 2, 356, 25, 14);
    y = box(c, 638, 346, 380, 288, "Бүртгэл");
    st.log.slice(-8).forEach((r, q) => tx(c, `z ${r[0]} · шошго ${r[1]} · давхцал ${r[2]} · орой ${nf(r[3] * 100, 0)} % · ${nf(r[4], 2)} пкс`, 650, y + 4 + q * 27, { s: 13, w: 700, max: 356,
      c: r[2] ? "#b91c1c" : "#334155" }));
    if (!st.log.length) wrapT(c, "Масштаб бүрд «Бүртгэх» дарж шошго, давхцал, оройн тоог тэмдэглэнэ.", 650, y + 6, 356, 20, { s: 14, w: 600, c: "#64748b" });
    brd.dirty();
  }
  function scene3() {
    const u = cur, g = Di.g, s3 = RA.w / IEXT[2], toIJ = (p) => [p[0] / VCELL, g.h - 1 - p[1] / VCELL];
    I.clear(); u.vis.forEach((i) => { const s = Di.S[i], [a, b] = toIJ(s.p), [x, y, z] = tLoc(T0, a, b), rr = [0.06, 0.042, 0.03][s.rank]; I.set(i, x, y, z, rr, 0.08 + 0.28 * Math.sqrt(s.pop / Di.S[0].pop), rr);
      I.color(i, ["#7f1d1d", "#b91c1c", "#f87171"][s.rank]); });
    const fi = clamp(Math.round(+P.fid) - 1, 0, Di.S.length - 1), [a, b] = toIJ(Di.S[fi].p); T0.place(mk, a, b);
    const ccx = (u.ext[0] + u.ext[2]) / 2, ccy = (u.ext[1] + u.ext[3]) / 2, [ci, cj] = toIJ([clamp(ccx, 0, IEXT[2]), clamp(ccy, 0, IEXT[3])]), [x, y, z] = tLoc(T0, clamp(ci, 0, g.w - 1), clamp(cj, 0, g.h - 1));
    fr.position.set(x, y + 0.02, z); fr.scale.set((u.ext[2] - u.ext[0]) / 2 * s3 * Math.SQRT2, 0.45 + 2.0 * (17 - u.z) / 6, (u.ext[3] - u.ext[1]) / 2 * s3 * Math.SQRT2);
    const c = ov.getContext("2d"), F = frame(IEXT, 0, 0, ov.width, ov.height, 0); c.fillStyle = "#e8eddc"; c.fillRect(0, 0, ov.width, ov.height);
    if (P.lyrR) strokeL(c, F, cache.riv, "#2563eb", 2.5); if (P.lyrD) cache.rd.forEach((q) => strokeL(c, F, q, "#92400e", 2));
    c.strokeStyle = "#0ea5e9"; c.lineWidth = 3; c.strokeRect(F.X(u.ext[0]), F.Y(u.ext[3]), (u.ext[2] - u.ext[0]) * F.s, (u.ext[3] - u.ext[1]) * F.s); T0.overlay(ov);
  }
  function score() {
    const L0 = st.log, c1 = new Set(L0.map((r) => r[0])).size >= 4, c2 = L0.some((r) => r[0] <= 12 && r[5] === 1 && r[7] === 1 && r[2] === 0) && L0.some((r) => r[0] >= 15 && r[5] === 1);
    const c3 = L0.some((r) => r[6] > 0 && r[4] <= 1 && r[3] <= 0.5), c4 = st.pops.length >= 2, c5 = st.flt > 0, sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 4 масштабын түвшинд бүртгэсэн (20)<br>` +
      `${ok(c2)} Жижиг масштабт (z ≤ 12) дүрэм + давхцлын шалгалтаар 0 давхцалтай, том масштабт (z ≥ 15) дэлгэрэнгүй зураг (20)<br>` +
      `${ok(c3)} ε ≤ 1 пиксел ерөнхийлөлтөөр оройг ≥ 50 % багасгасан (20)<br>${ok(c4)} ≥ 2 объектын попапыг үзсэн (${st.pops.length}) (20)<br>${ok(c5)} Давхарга асаах/унтраах эсвэл шүүлтүүр хэрэглэсэн (20)<br>` +
      "Масштабаас хамаарах харагдац (жижиг масштабт зөвхөн том суурин), шошгоны давхцлын шалгалт, пиксел дэх тэвчлээр ерөнхийлөх нь интерактив зургийг уншигдахуйц, хурдан болгоно. Өгөгдөл — зохиомол.");
    X.step(5);
  }
  return {
    title: "Интерактив газрын зураг: масштабын дүрэм, шошго, ерөнхийлөлт, попап, давхарга",
    goal: "Масштабын түвшин (z) өөрчлөгдөхөд <b>шошго, тэмдэг, давхарга</b> хэрхэн харагдах дүрмийг тохируулж <b>шошгоны давхцал</b>-ыг арилгах; шугамыг <b>Дуглас–Пойкер</b>-ээр пикселийн тэвчлээр " +
      "<b>ерөнхийлж</b> оройн тоо, хазайлтыг хэмжих; <b>попап</b>, <b>давхарга асаах</b>, <b>шүүлтүүр</b>-ээр интерактив зураг зохиох.",
    kit: ["Зохиомол бүс 40 × 25 км: 36 суурин, гол (1001 орой), 4 зам, 45 POI", "Масштабын түвшин z = 11–17 (Web Меркатор, φ = 47°)", "Шошгоны давхцлын шалгалт (эрэмбээр)",
      "Дуглас–Пойкер ерөнхийлөлт", "Попап, давхарга, шүүлтүүр", "3D гадарга ба харагдах хүрээ"],
    theory: "<b>Масштабаас хамаарах харагдац:</b> жижиг масштабт (z бага) зөвхөн чухал объект (том суурин, гол зам), том масштабт дэлгэрэнгүй (POI, жижиг суурин). " +
      "<b>Шошго байрлуулах:</b> эрэмбээр (хүн ам) байрлуулж, өмнөхтэй давхцвал хасна. <b>Ерөнхийлөлт</b> (Дуглас–Пойкер): эхний ба сүүлийн оройг холбосон шулуунаас хамгийн хол орой ε-оос их бол " +
      "үлдээж хоёр хувааж давтана; ε = k · (м/пиксел) — k ≤ 1 пиксел бол ялгаа үл үзэгдэнэ. Нарийвчлал = 156 543 · cos φ / 2<sup>z</sup> м/пиксел.<br><b>Попап</b> — объектыг дарахад шинж харагдана; " +
      "<b>шүүлтүүр</b> — шинжийн нөхцөлөөр (хүн ам ≥ …) харуулах. Тоо — сургалтын.",
    safety: "Компьютерийн ажил. Онцгой байдлын интерактив зурагт шошгоны давхцлаас болж аюулын бүс, эмнэлгийн нэр нуугдахгүй байхыг шалга; попапад хувийн мэдээлэл бүү харуул.",
    steps: ["Масштабын түвшинг өөрчилж дүрэмгүй үед шошгоны давхцал, тэмдгийг ажиглана.", "Масштабын дүрэм ба давхцлын шалгалтыг асааж ≥ 4 түвшинд бүртгэнэ.",
      "Ерөнхийлөлтийн тэвчлийг (пиксел) өөрчилж оройн тоо, хазайлтыг бүртгэнэ.", "Попап: суурин сонгож (3D дээр дарах эсвэл «Объект №») мэдээллийг үзнэ.", "Давхарга асааж/унтрааж, шүүлтүүр хэрэглэнэ.",
      "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "z", n: "Масштабын түвшин z", min: IZ0, max: 17, step: 1, v: 12 },
      { k: "cx", n: "Төв — зүүн/баруун", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "cy", n: "Төв — хойд/өмнөд", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "rule", n: "Масштабаас хамаарах харагдац", bool: true, v: false },
      { k: "coll", n: "Шошгоны давхцал шалгах", bool: true, v: false },
      { k: "gen", n: "Ерөнхийлөлт ε", u: "пиксел", min: 0, max: 4, step: 0.25, v: 0 },
      { k: "lyrR", n: "Давхарга: гол", bool: true, v: true }, { k: "lyrD", n: "Давхарга: зам", bool: true, v: true },
      { k: "lyrP", n: "Давхарга: POI", bool: true, v: true }, { k: "lyrL", n: "Давхарга: шошго", bool: true, v: true },
      { k: "pmin", n: "Шүүлтүүр: хүн ам ≥", min: 0, max: 5000, step: 250, v: 0 },
      { k: "cat", n: "Шүүлтүүр: POI төрөл", opts: [["all", "Бүгд"], ...POIN.map((t, q) => [String(q), t])], v: "all" },
      { k: "fid", n: "Объект № (попап)", min: 1, max: 36, step: 1, v: 1 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "go", n: "Сонгосон объект руу", icon: "search" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Масштабын түвшин z", y: "Тоо", type: "scatter", series: [{ n: "Байрласан шошго", c: "#2563eb" }, { n: "Давхцал", c: "#dc2626" }] },
    cols: ["z", "Масштаб 1:", "м/пиксел", "Суурин", "Шошго", "Давхцал", "Орой, %", "Хазайлт, пкс", "КБ", "Дүрэм"],
    view: camView(K, 7.2, 1.05),
    reset() { st.seed = seed0(); st.log = []; st.pops = []; st.flt = 0; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) {
      if (!Di) return; if (k === "fid") { popup(clamp(Math.round(+P.fid) - 1, 0, Di.S.length - 1)); return; }
      if (/^lyr|pmin|cat/.test(k)) { st.flt++; X.step(4); } compute(); if (k === "z") X.step(0); if (k === "gen") X.step(2);
    },
    onAction(k) {
      if (k === "rec") { const u = cur, r = [u.z, u.placed, u.coll, +(u.nv / u.n0).toFixed(4), +u.dev.toFixed(3), P.rule ? 1 : 0, +(+P.gen).toFixed(2), P.coll ? 1 : 0];
        st.log.push(r); if (st.log.length > 40) st.log.shift();
        X.row([u.z, nfi(u.scale), nf(u.r, 2), u.sv.length, u.placed, u.coll, nf(100 * u.nv / u.n0, 0), nf(u.dev, 2), nf(u.kb, 1), P.rule ? (P.coll ? "дүрэм + давхцал" : "дүрэм") : "дүрэмгүй"]);
        X.plot(0, u.z, u.placed); X.plot(1, u.z, u.coll); if (new Set(st.log.map((q) => q[0])).size >= 4) X.step(1);
        X.note(`Бүртгэв: z = ${u.z} — шошго ${u.placed}, давхцал ${u.coll}, орой ${nf(100 * u.nv / u.n0, 0)} %`); }
      else if (k === "go") { const s = Di.S[clamp(Math.round(+P.fid) - 1, 0, Di.S.length - 1)]; X.setParam("cx", Math.round(s.p[0] / IEXT[2] * 100)); X.setParam("cy", Math.round(s.p[1] / IEXT[3] * 100));
        popup(clamp(Math.round(+P.fid) - 1, 0, Di.S.length - 1)); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ зохиомол өгөгдөл (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => cur ? [["Масштаб", "1:" + nfi(cur.scale)], ["Нарийвчлал", nf(cur.r, 2), "м/пиксел"], ["Хүрээн дэх суурин", String(cur.sv.length)], ["Байрласан шошго", String(cur.placed)],
      ["Шошгоны давхцал", String(cur.coll)], ["Оройн тоо", nfi(cur.nv)], ["Хазайлт", nf(cur.dev, 2), "пиксел"], ["Үзсэн попап", String(st.pops.length)]] : [],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, pops: st.pops, flt: st.flt }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [Math.round(num(r[0], IZ0, 17, 12)), Math.round(num(r[1], 0, 99, 0)), Math.round(num(r[2], 0, 999, 0)),
        num(r[3], 0, 1, 1), num(r[4], 0, 10, 0), r[5] === 1 ? 1 : 0, num(r[6], 0, 4, 0), r[7] === 1 ? 1 : 0]);
      st.pops = arr(s.pops, 36).map((v) => Math.round(num(v, 0, 35, 0))).filter((v, i, a) => a.indexOf(v) === i); st.flt = Math.round(num(s.flt, 0, 1e6, 0));
      if (sd !== st.seed || !Di) { st.seed = sd; build(); } else compute();
    },
    dispose() { DC.clear(); },
  };
};

/* ======================= ai — DBSCAN, Гетис–Орд Gi*, машин сургалтаар орон зайн таамаг ======================= */
const AEXT = [0, 0, 24000, 15000], ACELL = 187.5, AMK = ["db", "gi", "ml"], AMN = { db: "DBSCAN кластер", gi: "Халуун цэг (Гетис–Орд Gi*)", ml: "Машин сургалт: таамаг" };
const MDK = ["ols", "knn", "xy"], MDN = { ols: "Шугаман регресс (OLS)", knn: "kNN (орчны хүчин зүйл)", xy: "kNN (зөвхөн координат)" }, CVK2 = ["rand", "block"], CVN2 = { rand: "Санамсаргүй", block: "Орон зайн блок" };
const lineD = (p, l) => { let d = Infinity; for (let i = 0; i < l.length - 1; i++) d = Math.min(d, segD(p, l[i], l[i + 1])); return d; };
function aiData(seed) {
  const R = rx(hash(seed, "ai")), g = dem(hash(seed, "aiT"), "hill", 129, 81, ACELL), gs = gstats(g), sl = GK.slope(g), W = AEXT[2], H = AEXT[3];
  const y1 = H * (0.3 + 0.4 * R()), x2 = W * (0.2 + 0.3 * R()), x3 = W * (0.5 + 0.3 * R());
  const rd = [Array.from({ length: 21 }, (_, q) => [q / 20 * W, y1 + 900 * Math.sin(q / 3 + R()) ]), Array.from({ length: 16 }, (_, q) => [lerp(x2, x3, q / 15) + 500 * Math.sin(q / 2.5), q / 15 * H])];
  const dR = (p) => Math.min(lineD(p, rd[0]), lineD(p, rd[1])), zAt = (p) => bil(g, clamp(p[0] / ACELL, 0, g.w - 1), clamp(g.h - 1 - p[1] / ACELL, 0, g.h - 1));
  const C = [], pts = [];
  for (let c = 0; c < 4; c++) { let p, gd = 0; do { const l = rd[R.int(0, 1)], q = l[R.int(2, l.length - 3)]; p = [clamp(q[0] + 700 * R.g(), 1500, W - 1500), clamp(q[1] + 700 * R.g(), 1500, H - 1500)]; }
    while (C.some((o) => dist(o.p, p) < 4500) && gd++ < 80); C.push({ p, sd: 280 + 320 * R(), n: R.int(22, 38) }); }
  C.forEach((c, k) => { for (let q = 0; q < c.n; q++) pts.push({ p: [clamp(c.p[0] + c.sd * R.g(), 0, W), clamp(c.p[1] + c.sd * R.g(), 0, H)], t: k }); });
  let gd = 0; while (pts.length < C.reduce((s, c) => s + c.n, 0) + 70 && gd++ < 20000) { const p = [R() * W, R() * H], lam = Math.exp(-dR(p) / 1500) * (1.2 - (zAt(p) - gs.min) / ((gs.max - gs.min) || 1));
    if (R() < lam * 0.8) pts.push({ p, t: -1 }); }
  for (let q = 0; q < 20; q++) pts.push({ p: [R() * W, R() * H], t: -1 });
  return { g, gs, sl, rd, C, pts, dR, zAt };
}
function dbscan(P, eps, mp) {
  const n = P.length, lab = new Int16Array(n).fill(-2), core = new Uint8Array(n), nb = (i) => { const o = []; for (let j = 0; j < n; j++) if (dist(P[i], P[j]) <= eps) o.push(j); return o; }; let c = 0;
  for (let i = 0; i < n; i++) { if (lab[i] !== -2) continue; const N0 = nb(i); if (N0.length < mp) { lab[i] = -1; continue; } lab[i] = c; core[i] = 1; const Q = N0.slice();
    for (let q = 0; q < Q.length; q++) { const j = Q[q]; if (lab[j] === -1) lab[j] = c; if (lab[j] !== -2) continue; lab[j] = c; const N1 = nb(j); if (N1.length >= mp) { core[j] = 1;
      for (const k of N1) if (lab[k] < 0) Q.push(k); } }
    c++; }
  return { lab, core, k: c };
}
function giStar(P, cs, band) {
  const nx = Math.ceil(AEXT[2] / cs), ny = Math.ceil(AEXT[3] / cs), n = nx * ny, x = new Float64Array(n), z = new Float64Array(n);
  for (const p of P) x[clamp(Math.floor((AEXT[3] - p[1]) / cs), 0, ny - 1) * nx + clamp(Math.floor(p[0] / cs), 0, nx - 1)]++;
  let s = 0, s2 = 0; for (const v of x) { s += v; s2 += v * v; } const m = s / n, S = Math.sqrt(Math.max(1e-12, s2 / n - m * m)), r = Math.floor(band / cs + 1e-9);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let sw = 0, w = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const ii = i + a, jj = j + b;
      if (ii < 0 || jj < 0 || ii >= nx || jj >= ny || Math.hypot(a, b) * cs > band + 1e-6) continue; sw += x[jj * nx + ii]; w++; }
    const den = S * Math.sqrt(Math.max(1e-12, (n * w - w * w) / (n - 1))); z[j * nx + i] = (sw - m * w) / den; }
  return { nx, ny, cs, x, z };
}
const giCls = (z) => (z >= 2.58 ? 3 : z >= 1.96 ? 2 : z >= 1.65 ? 1 : z <= -2.58 ? -3 : z <= -1.96 ? -2 : z <= -1.65 ? -1 : 0);
const GIC = { 3: "#b91c1c", 2: "#ef4444", 1: "#fca5a5", 0: "#f1f5f9", "-1": "#bfdbfe", "-2": "#60a5fa", "-3": "#1d4ed8" };
function knnR(Xt, yt, row, k) { const d = Xt.map((q, i) => [q.reduce((s, v, j) => s + (v - row[j]) ** 2, 0), i]).sort((a, b) => a[0] - b[0]); let s = 0; for (let q = 0; q < k; q++) s += yt[d[q][1]]; return s / k; }

M.ai = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [] };
  let Da = null, T0 = null, cur = null, IP = null, IC = null, ML0 = null;
  const brd = G.board(1024, 640, { ...BRD, title: "Орон зайн шинжилгээ ба машин сургалт" }), ov = document.createElement("canvas"); ov.width = SM ? 384 : 512; ov.height = Math.round(ov.width * 15 / 24);
  function build() {
    Da = aiData(st.seed); const g = Da.g, hf = hyp(Da.gs.min, Da.gs.max - Da.gs.min);
    if (!T0) { T0 = G.terrain(g, { size: RA.w, hx: 1.6, at: [RA.at[0], 0, RA.at[2]], color: hf, lift: 0.2, tag: "Гадарга ба үзэгдлийн цэгүүд (зохиомол)" });
      IP = K.inst(K.ballGeo(), 320, { parent: T0.g }); IC = K.inst(K.boxGeo(), 48 * 30, { parent: T0.g, op: 0.85 }); }
    else T0.set(g, { rebase: true });
    // машин сургалтын нүд (1 км): хүчин зүйл ба зорилтот утга (тоо)
    const nx = 24, ny = 15, cells = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = [(i + 0.5) * 1000, AEXT[3] - (j + 0.5) * 1000];
      cells.push({ i, j, p, f: [Da.dR(p) / 1000, (Da.zAt(p) - Da.gs.min) / 100, bil(Da.sl, clamp(p[0] / ACELL, 0, 128), clamp(80 - p[1] / ACELL, 0, 80)) / 10], y: 0 }); }
    for (const q of Da.pts) cells[clamp(Math.floor((AEXT[3] - q.p[1]) / 1000), 0, ny - 1) * nx + clamp(Math.floor(q.p[0] / 1000), 0, nx - 1)].y++;
    ML0 = { nx, ny, cells }; compute();
  }
  function runML() {
    const { cells, nx } = ML0, md = P.mdl, cv = P.cv, fr = clamp(+P.ntr, 20, 90) / 100, R = rx(hash(st.seed, "cv", Math.round(fr * 100), ix(CVK2, cv))), n = cells.length, tr = new Uint8Array(n);
    if (cv === "rand") R.shuffle(cells.map((_, i) => i)).slice(0, Math.round(n * fr)).forEach((i) => (tr[i] = 1));
    else { const bl = R.shuffle(Array.from({ length: 30 }, (_, i) => i)).slice(0, Math.round(30 * fr)); cells.forEach((c, i) => { if (bl.includes(Math.floor(c.j / 3) * 6 + Math.floor(c.i / 4))) tr[i] = 1; }); }
    const fx = (c) => (md === "xy" ? [c.p[0] / 1000, c.p[1] / 1000] : c.f), T1 = cells.filter((_, i) => tr[i]), Xt = T1.map(fx), yt = T1.map((c) => c.y);
    const mu = Xt[0].map((_, j) => Xt.reduce((s, r) => s + r[j], 0) / Xt.length), sd = Xt[0].map((_, j) => Math.sqrt(Xt.reduce((s, r) => s + (r[j] - mu[j]) ** 2, 0) / Xt.length) || 1);
    const zs = (r) => r.map((v, j) => (v - mu[j]) / sd[j]), Xz = Xt.map(zs); let pred;
    if (md === "ols") { const o = BIZ.st.ols(Xt, yt); pred = (c) => (o.ok ? Math.max(0, o.predict(fx(c)).y) : yt.reduce((s, v) => s + v, 0) / yt.length); }
    else pred = (c) => knnR(Xz, yt, zs(fx(c)), 5);
    const pr = cells.map(pred); let se = 0, nt = 0, sm = 0; cells.forEach((c, i) => { if (!tr[i]) { sm += c.y; nt++; } }); const my = nt ? sm / nt : 0; let sst = 0;
    cells.forEach((c, i) => { if (!tr[i]) { se += (pr[i] - c.y) ** 2; sst += (c.y - my) ** 2; } });
    return { tr, pr, rmse: nt ? Math.sqrt(se / nt) : NaN, r2: sst > 0 ? 1 - se / sst : NaN, nt, nx };
  }
  function compute() {
    const P0 = Da.pts.map((q) => q.p), eps = +P.eps, mp = clamp(Math.round(+P.mp), 3, 15), db = dbscan(P0, eps, mp), n = P0.length;
    let tp = 0, pp = 0, tt = 0; Da.pts.forEach((q, i) => { if (db.lab[i] >= 0) pp++; if (q.t >= 0) tt++; if (q.t >= 0 && db.lab[i] >= 0) tp++; });
    let match = 0; for (let c = 0; c < 4; c++) { const L0 = Da.pts.map((q, i) => (q.t === c ? db.lab[i] : null)).filter((v) => v !== null), cnt = new Map(); L0.forEach((v) => cnt.set(v, (cnt.get(v) || 0) + 1));
      let bl = -1, bn = 0; cnt.forEach((v, k) => { if (k >= 0 && v > bn) { bn = v; bl = k; } }); if (bl < 0 || bn < 0.6 * L0.length) continue;
      let tot = 0, own = 0; Da.pts.forEach((q, i) => { if (db.lab[i] === bl) { tot++; if (q.t === c) own++; } }); if (own >= 0.6 * tot) match++; }
    const kd = P0.map((p, i) => { const d = P0.map((q, j) => (i === j ? Infinity : dist(p, q))).sort((a, b) => a - b); return d[mp - 2] ?? d[0]; }).sort((a, b) => b - a);
    X.plotSet(0, kd.map((d, i) => [i, Math.round(d)])); X.plotSet(1, [[0, eps], [n - 1, eps]]);
    const gi = giStar(P0, +P.cs, +P.band), hot = [...gi.z].filter((z) => z >= 1.96).length, cellOf = (p) => clamp(Math.floor((AEXT[3] - p[1]) / gi.cs), 0, gi.ny - 1) * gi.nx + clamp(Math.floor(p[0] / gi.cs), 0,
      gi.nx - 1);
    const det = Da.C.filter((c) => gi.z[cellOf(c.p)] >= 1.96).length; let fh = 0;
    gi.z.forEach((z, k) => { if (z < 1.96) return; const p = [((k % gi.nx) + 0.5) * gi.cs, AEXT[3] - (Math.floor(k / gi.nx) + 0.5) * gi.cs]; if (Da.C.every((c) => dist(c.p, p) > 1500 + gi.cs / 2)) fh++; });
    cur = { m: P.meth, db, eps, mp, prec: pp ? tp / pp : NaN, rec: tt ? tp / tt : NaN, match, kd, gi, hot, det, fh, ml: runML() };
    draw(); scene3();
  }
  const ptCol = (i) => { const l = cur.db.lab[i]; return cur.m !== "db" ? "#1f2937" : l < 0 ? "#94a3b8" : catPal(12)[l % 12]; };
  function mapDraw(c, F, big) {
    const u = cur; c.fillStyle = "#f8fafc"; c.fillRect(F.ox, F.oy, F.W, F.H);
    if (u.m === "gi") { const g = u.gi, d = g.cs * F.s; for (let k = 0; k < g.z.length; k++) { const i = k % g.nx, j = Math.floor(k / g.nx); c.fillStyle = GIC[giCls(g.z[k])]; c.fillRect(F.ox + i * d, F.oy + j * d,
      d + 0.5, d + 0.5);
        if (big && d > 26 && g.x[k]) tx(c, String(g.x[k]), F.ox + (i + 0.5) * d, F.oy + (j + 0.5) * d, { s: 11, w: 700, a: "center", c: "#334155" }); } }
    else if (u.m === "ml") { const m = u.ml, d = 1000 * F.s, mx = Math.max(1, ...ML0.cells.map((q) => q.y)); ML0.cells.forEach((q, k) => { c.fillStyle = cmapHex("heat", clamp(m.pr[k] / mx, 0, 1) * 0.85 + 0.1);
        c.fillRect(F.ox + q.i * d, F.oy + q.j * d, d + 0.5, d + 0.5); if (!m.tr[k] && big) { c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 1; c.beginPath(); c.moveTo(F.ox + q.i * d + 2, F.oy + q.j * d + d - 2);
          c.lineTo(F.ox + q.i * d + d - 2, F.oy + q.j * d + 2); c.stroke(); } }); }
    Da.rd.forEach((l) => { strokeL(c, F, l, "#78350f", big ? 4 : 3); strokeL(c, F, l, "#fde68a", big ? 1.6 : 1.2); });
    if (u.m === "db" && big) { c.fillStyle = "rgba(37,99,235,.06)"; Da.pts.forEach((q, i) => { if (u.db.core[i]) { c.beginPath(); c.arc(F.X(q.p[0]), F.Y(q.p[1]), u.eps * F.s, 0, TAU); c.fill(); } }); }
    Da.pts.forEach((q, i) => dot(c, F.X(q.p[0]), F.Y(q.p[1]), big ? (u.m === "db" && u.db.core[i] ? 4 : 3) : 2.2, ptCol(i), big ? "#fff" : null, 1));
    Da.C.forEach((cc) => { const x = F.X(cc.p[0]), y = F.Y(cc.p[1]); c.strokeStyle = "#0f172a"; c.lineWidth = big ? 2.5 : 2; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 8, y); c.moveTo(x, y - 8); c.lineTo(x,
      y + 8); c.stroke(); });
  }
  function draw() {
    const c = brd.ctx, W = brd.cw, H = brd.ch, u = cur; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H); title(c, W, AMN[u.m], "зохиомол өгөгдөл: түймрийн голомт");
    const F = frame(AEXT, 6, 40, 624, 404, 8); mapDraw(c, F, true); c.strokeStyle = "#64748b"; c.strokeRect(F.ox, F.oy, F.W, F.H); sbar(c, F, F.ox + 10, F.oy + F.H - 16); north(c, F.ox + F.W - 22, F.oy + 34);
    let y = box(c, 6, 450, 624, 184, "Тайлбар");
    const T1 = u.m === "db" ? [`ε = ${nf(u.eps, 0)} м, minPts = ${u.mp}: ε радиуст ≥ minPts цэгтэй бол «цөм», цөмөөс хүрэх цэг кластерт, бусад — шуугиан (саарал).`,
      "Тод хүрээ — цөм цэгийн ε тойрог; + — жинхэнэ голомтын төв (шалгах эталон). k-зайн муруйн «тохой»-д ε сонгоно."] :
      u.m === "gi" ? [`Нүд ${nf(+P.cs / 1000, 1)} км, зайн зурвас ${nf(+P.band / 1000, 1)} км: Gi* = (Σw·x − x̄Σw) / (S·√((nΣw² − (Σw)²)/(n − 1))).`,
        "Улаан — халуун цэг (z ≥ 1.65/1.96/2.58 → 90/95/99 %), цэнхэр — хүйтэн цэг. Олон нүдийг зэрэг шалгахад хуурамч эерэг нэмэгдэнэ."] :
      [`${MDN[P.mdl]}, ${CVN2[P.cv]} хуваалт, сургалт ${P.ntr} %: нүд бүрийн голомтын тоог таамаглав (хөндлөн зураастай — шалгах нүд).`,
        "Хүчин зүйл: замаас алслал, өндөр, налуу. Орон зайн автокорреляцаас болж санамсаргүй хуваалт алдааг дутуу үнэлдэг — блокоор шалга."];
    T1.forEach((t) => { y = wrapT(c, t, 18, y + 2, 600, 19, { s: 13.5, w: 600 }) + 6; });
    if (u.m === "gi") [3, 2, 1, 0, -1, -2, -3].forEach((k, q) => { c.fillStyle = GIC[k]; c.fillRect(18 + q * 86, 606, 16, 14); c.strokeStyle = "#94a3b8"; c.strokeRect(18 + q * 86, 606, 16, 14);
      tx(c, ["99 %", "95 %", "90 %", "ач хол.", "90 %", "95 %", "99 %"][q], 38 + q * 86, 613, { s: 12, w: 700 }); });
    y = box(c, 638, 40, 380, 300, "Үр дүн");
    const L1 = u.m === "db" ? [[`Кластер: ${u.db.k} (жинхэнэ 4)`, "#0f172a", 800], [`Таарсан голомт: ${u.match}/4`, u.match === 4 ? "#15803d" : "#b45309", 800],
      [`Шуугиан: ${[...u.db.lab].filter((v) => v < 0).length} цэг`], [`Нарийвчлал (precision): ${nf(u.prec, 2)}`], [`Бүрдэл (recall): ${nf(u.rec, 2)}`]] :
      u.m === "gi" ? [[`Халуун нүд (95 %): ${u.hot}`, "#b91c1c", 800], [`Илрүүлсэн голомт: ${u.det}/4`, u.det >= 3 ? "#15803d" : "#b45309", 800], [`Голомтоос хол халуун нүд: ${u.fh}`, u.fh ? "#dc2626" : "#334155"],
        [`Нүдний тоо: ${u.gi.nx} × ${u.gi.ny}`]] :
      [[`RMSE (шалгах): ${nf(u.ml.rmse, 2)} голомт/нүд`, "#0f172a", 800], [`R²: ${nf(u.ml.r2, 2)}`, "#1d4ed8", 800], [`Шалгах нүд: ${u.ml.nt}`], [`Загвар: ${MDN[P.mdl]}`], [`Хуваалт: ${CVN2[P.cv]}`]];
    lns(c, L1, 650, y + 2, 356, 26, 14.5);
    y = box(c, 638, 346, 380, 288, "Машин сургалт: RMSE × сургалтын хувь"); const gx0 = 680, gx1 = 1004, gy0 = y + 6, gy1 = 600, ml = st.log.filter((r) => r[0] === 2 && r[1] === ix(MDK, P.mdl));
    const rm = Math.max(1, ...ml.map((r) => r[4])), Gx = (v) => gx0 + (v - 20) / 70 * (gx1 - gx0), Gy = (v) => gy1 - v / rm * (gy1 - gy0);
    c.strokeStyle = "#cbd5e1"; c.strokeRect(gx0, gy0, gx1 - gx0, gy1 - gy0); tx(c, "20 %", gx0, gy1 + 12, { s: 11, w: 600 }); tx(c, "90 %", gx1, gy1 + 12, { s: 11, w: 600, a: "right" }); tx(c, nf(rm, 1), gx0 - 6,
      gy0 + 6, { s: 11, w: 600, a: "right" });
    [0, 1].forEach((cv) => { const pts = ml.filter((r) => r[2] === cv).sort((a, b) => a[3] - b[3]); c.strokeStyle = cv ? "#c026d3" : "#2563eb"; c.lineWidth = 2; c.beginPath();
      pts.forEach((r, q) => (q ? c.lineTo(Gx(r[3]), Gy(r[4])) : c.moveTo(Gx(r[3]), Gy(r[4])))); c.stroke(); pts.forEach((r) => dot(c, Gx(r[3]), Gy(r[4]), 4, cv ? "#c026d3" : "#2563eb")); });
    tx(c, "— санамсаргүй", 690, gy0 + 12, { s: 12, w: 700, c: "#2563eb" }); tx(c, "— блок", 820, gy0 + 12, { s: 12, w: 700, c: "#c026d3" });
    if (!ml.length) tx(c, "«Бүртгэх»-ээр цэг нэмнэ", (gx0 + gx1) / 2, (gy0 + gy1) / 2, { s: 13, w: 600, a: "center", c: "#94a3b8" });
    brd.dirty();
  }
  function scene3() {
    const u = cur, g = Da.g; IP.clear(); IC.clear();
    Da.pts.forEach((q, i) => { if (i >= 320) return; const [x, y, z] = tLoc(T0, q.p[0] / ACELL, g.h - 1 - q.p[1] / ACELL); IP.set(i, x, y + 0.03, z, u.m === "db" && u.db.core[i] ? 0.034 : 0.026); IP.color(i,
      ptCol(i)); });
    const s3 = RA.w / AEXT[2];
    if (u.m === "gi") { const G0 = u.gi; for (let k = 0; k < G0.z.length && k < 1440; k++) { if (!G0.x[k] && giCls(G0.z[k]) <= 0) continue; const i = k % G0.nx, j = Math.floor(k / G0.nx), cx = (i + 0.5) * G0.cs,
      cy = AEXT[3] - (j + 0.5) * G0.cs;
        const [x, y, z] = tLoc(T0, clamp(cx / ACELL, 0, 128), clamp(80 - cy / ACELL, 0, 80)); IC.set(k, x, y, z, G0.cs * s3 * 0.85, 0.02 + 0.07 * G0.x[k], G0.cs * s3 * 0.85); IC.color(k, GIC[giCls(G0.z[k])]); } }
    else if (u.m === "ml") { const mx = Math.max(1, ...ML0.cells.map((q) => q.y)); ML0.cells.forEach((q, k) => { const [x, y, z] = tLoc(T0, clamp(q.p[0] / ACELL, 0, 128), clamp(80 - q.p[1] / ACELL, 0, 80));
        IC.set(k, x, y, z, 1000 * s3 * 0.8, 0.01 + 0.6 * u.ml.pr[k] / mx, 1000 * s3 * 0.8); IC.color(k, cmapHex("heat", clamp(u.ml.pr[k] / mx, 0, 1) * 0.85 + 0.1)); }); }
    const c = ov.getContext("2d"); c.clearRect(0, 0, ov.width, ov.height); const F = frame(AEXT, 0, 0, ov.width, ov.height, 0); const sv = cur.m; if (sv === "ml") cur.m = "db0";
    mapDraw(c, F, false); cur.m = sv; T0.overlay(ov);
  }
  function score() {
    const L0 = st.log, db = L0.filter((r) => r[0] === 0), gi = L0.filter((r) => r[0] === 1), ml = L0.filter((r) => r[0] === 2);
    const c1 = db.some((r) => r[4] === 4), c2 = new Set(db.map((r) => r[1])).size >= 3, c3 = gi.some((r) => r[4] >= 3), c4 = new Set(gi.map((r) => r[2])).size >= 2;
    const c5 = MDK.some((m, q) => ml.some((r) => r[1] === q && r[2] === 0) && ml.some((r) => r[1] === q && r[2] === 1)), c6 = new Set(ml.map((r) => r[3])).size >= 3;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    const gap = MDK.map((m, q) => { const a = ml.filter((r) => r[1] === q && r[2] === 0), b = ml.filter((r) => r[1] === q && r[2] === 1); return a.length && b.length ?
      `${MDN[m]}: санамсаргүй ${nf(a.reduce((s, r) => s + r[4], 0) / a.length, 2)} ба блок ${nf(b.reduce((s, r) => s + r[4], 0) / b.length, 2)}` : ""; }).filter(Boolean).join("; ");
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} DBSCAN-аар 4 голомтыг бүгдийг зөв ялгасан тохиргоо олсон (20)<br>${ok(c2)} ≥ 3 өөр ε туршсан (15)<br>` +
      `${ok(c3)} Gi*-ээр ≥ 3 голомтыг илрүүлсэн (20)<br>${ok(c4)} ≥ 2 зайн зурвас харьцуулсан (15)<br>${ok(c5)} Нэг загварыг санамсаргүй ба блокийн хуваалтаар шалгасан (15)<br>` +
      `${ok(c6)} ≥ 3 сургалтын хэмжээгээр RMSE-ийн муруй гаргасан (15)<br>${gap ? "RMSE — " + gap + ". " : ""}Орон зайн автокорреляц: ойрын нүд төстэй тул санамсаргүй хуваалтад шалгах нүд ` +
      "сургалтын нүдтэй хөрш болж алдааг дутуу үнэлнэ. Өгөгдөл — зохиомол, тоо — сургалтын.");
    X.step(5);
  }
  return {
    title: "AI-д суурилсан орон зайн шинжилгээ: DBSCAN, халуун цэг, машин сургалтын таамаг",
    goal: "Түймрийн голомтын (зохиомол) цэгээс <b>DBSCAN</b>-аар орон зайн кластер ялгаж ε, minPts-ийн нөлөөг <b>k-зайн муруй</b>-аар тайлбарлах; <b>Гетис–Ордын Gi*</b>-ээр статистикийн ач холбогдолтой " +
      "халуун цэгийг олох; нүдний голомтын тоог <b>машин сургалт</b>-аар таамаглаж санамсаргүй ба <b>орон зайн блокийн</b> хөндлөн шалгалт, сургалтын өгөгдлийн хэмжээ × RMSE-ийг харьцуулах.",
    kit: ["Зохиомол талбай 24 × 15 км: ≈ 190 голомт, 2 зам, 4 жинхэнэ бөөгнөрөл", "DBSCAN (ε, minPts), k-зайн муруй", "Gi* (нүд 0.5–1.5 км, зайн зурвас)",
      "OLS ба kNN регресс (BIZ.st.ols)", "Хөндлөн шалгалт: санамсаргүй, блок", "3D гадарга, цэг, багана"],
    theory: "<b>DBSCAN:</b> ε радиуст ≥ minPts цэгтэй цэг — цөм; цөмөөс нягтаар хүрэх цэгүүд нэг кластер; бусад — шуугиан. Кластерын тоог урьдчилан өгөхгүй, дурын хэлбэр ялгана; " +
      "ε-г k-р хөршийн зайн эрэмбэлсэн муруйн «тохой»-оор сонгоно.<br><b>Gi*</b> (Гетис–Орд): нүд ба хөршийн нийлбэрийг дундажтай харьцуулсан z-оноо; z ≥ 1.96 — 95 % итгэлтэй халуун цэг. " +
      "Олон шалгалтын улмаас хуурамч эерэг гарах тул FDR засвар хэрэглэдэг.<br><b>Машин сургалт:</b> y = f(хүчин зүйл) (OLS — шугаман, kNN — ойрын k жишээний дундаж). " +
      "RMSE = √(Σ(ŷ − y)²/n), R² = 1 − SSE/SST. Тобслерын хууль: ойрын юм илүү төстэй — тиймээс шалгалтыг <i>орон зайн блокоор</i> хийнэ. Өгөгдөл — зохиомол.",
    safety: "Компьютерийн ажил. Түймрийн эрсдэлийн таамгийг хээрийн баталгаажуулалтгүйгээр шийдвэрт бүү ашигла; галын голомтод зөвхөн мэргэжлийн анги, салхины эсрэг талаас ойртоно. " +
      "Гэмт хэрэг, өвчлөлийн халуун цэгийн зураг хувь хүнийг илчлэхгүй байхаар нэгтгэнэ.",
    steps: ["DBSCAN: ε, minPts-ийг өөрчилж k-зайн муруй, кластерын тоо, таарсан голомтыг харна.", "≥ 3 ε-д бүртгэж 4 голомтыг бүгдийг ялгах тохиргоо олно.",
      "Gi*: нүд ба зайн зурвасыг өөрчилж халуун цэг, илрүүлсэн голомтыг бүртгэнэ.", "Машин сургалт: загвар, хуваалт, сургалтын хувийг өөрчилж RMSE-г бүртгэнэ.",
      "Санамсаргүй ба блокийн хуваалтын RMSE-г харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "meth", n: "Арга", opts: AMK.map((q) => [q, AMN[q]]), v: "db" },
      { k: "eps", n: "DBSCAN ε", u: "м", min: 100, max: 1500, step: 50, v: 400 },
      { k: "mp", n: "DBSCAN minPts", min: 3, max: 15, step: 1, v: 5 },
      { k: "cs", n: "Gi* нүд", opts: [["500", "0.5 км"], ["1000", "1 км"], ["1500", "1.5 км"]], v: "1000" },
      { k: "band", n: "Gi* зайн зурвас", u: "м", min: 1000, max: 5000, step: 500, v: 2000 },
      { k: "mdl", n: "Загвар", opts: MDK.map((q) => [q, MDN[q]]), v: "ols" },
      { k: "cv", n: "Хөндлөн шалгалт", opts: CVK2.map((q) => [q, CVN2[q]]), v: "rand" },
      { k: "ntr", n: "Сургалтын өгөгдөл", u: "%", min: 20, max: 90, step: 10, v: 70 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Цэг (k-зайгаар эрэмбэлсэн)", y: "k-р хөршийн зай, м", type: "line", series: [{ n: "k-зай", c: "#2563eb" }, { n: "ε", c: "#dc2626" }] },
    cols: ["Арга", "Тохиргоо", "Кластер / халуун нүд", "Илрүүлсэн голомт", "Precision", "Recall", "RMSE", "R²"],
    view: camView(K, 7.2, 1.05),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); X.plotClear(); build(); },
    onParam(k) { if (!Da) return; compute(); if (k === "eps" || k === "mp") X.step(0); if (k === "band" || k === "cs") X.step(2); if (k === "mdl" || k === "ntr") X.step(3); if (k === "cv") X.step(4); },
    onAction(k) {
      if (k === "rec") { const u = cur; let r;
        if (u.m === "db") { r = [0, u.eps, u.mp, u.db.k, u.match, Number.isFinite(u.prec) ? +u.prec.toFixed(3) : 0, Number.isFinite(u.rec) ? +u.rec.toFixed(3) : 0];
          X.row(["DBSCAN", `ε ${u.eps} м, minPts ${u.mp}`, u.db.k, `${u.match}/4`, nf(u.prec, 2), nf(u.rec, 2), "—", "—"]);
            if (new Set(st.log.filter((q) => q[0] === 0).map((q) => q[1]).concat(u.eps)).size >= 3) X.step(1); }
        else if (u.m === "gi") { r = [1, +P.cs, +P.band, u.hot, u.det, u.fh, 0]; X.row(["Gi*", `нүд ${+P.cs / 1000} км, зурвас ${+P.band / 1000} км`, u.hot, `${u.det}/4`, "—", "—", "—", "—"]); }
        else { r = [2, ix(MDK, P.mdl), ix(CVK2, P.cv), +P.ntr, +(u.ml.rmse || 0).toFixed(3), +(Number.isFinite(u.ml.r2) ? u.ml.r2 : 0).toFixed(3), 0];
          X.row([MDN[P.mdl], `${CVN2[P.cv]}, ${P.ntr} %`, "—", "—", "—", "—", nf(u.ml.rmse, 2), nf(u.ml.r2, 2)]); }
        st.log.push(r); if (st.log.length > 40) st.log.shift(); draw();
        const ml = st.log.filter((q) => q[0] === 2); if (ml.some((q) => q[2] === 0) && ml.some((q) => q[2] === 1)) X.step(4);
        X.note(`Бүртгэв: ${AMN[u.m]}`); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ зохиомол өгөгдөл (seed) үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => cur ? [["Арга", AMN[cur.m]], ["DBSCAN кластер", String(cur.db.k)], ["Таарсан голомт", cur.match + "/4"], ["Халуун нүд (95 %)", String(cur.hot)], ["Gi* илрүүлсэн", cur.det + "/4"],
      ["RMSE (шалгах)", nf(cur.ml.rmse, 2)], ["R²", nf(cur.ml.r2, 2)]] : [],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 7).map((r) => [Math.round(num(r[0], 0, 2, 0)), num(r[1], 0, 5000, 0), num(r[2], 0, 5000, 0), num(r[3], 0, 2000, 0),
        num(r[4], 0, 1e3, 0), num(r[5], -10, 2000, 0), num(r[6], -10, 10, 0)]);
      if (sd !== st.seed || !Da) { st.seed = sd; build(); } else compute();
    },
    dispose() { DC.clear(); },
  };
};

GK.engine("gisc", M);
})();
