/* surgalt.mn — лабораторийн хөдөлгүүр «gaqu»: усны экосистем, экосистемийн тэнцвэр, хүн ба байгаль, байгалийн нөөц (салбар ecozone; SGGeoKit + SGGeoData).
   aqua:<sub> — усны экосистемийн 3D зүсэлт (G.terrain + урд талын шилэн зүсэлт, датчик): wet — намаг, ширэгт, хүлэр (усны түвшин ба ургамлын бүс, нүүрстөрөгч,
     шүүлт, CO₂, Рамсарын шалгуур, шувуу тоолох); river — голын үргэлжилсэн байдал (эх → адаг: P/R, CPOM/FPOM, тэжээллэгийн бүлэг, тохойн ой, үерийн татам, загас);
     lake — давхаргажилт, литораль/пелагиаль/профундаль, Секки диск, Карлсоны трофик индекс, гэрэл ба фосфорын хязгаарлалт; ocean — гэрэлт/бүрэнхий/харанхуй бүс,
     апвеллинг ба Райтерийн хоол тэжээлийн гинж, хэт агнуур (Шеферийн загвар); reef — шүр–зооксантелл, DHW ба цайралт, хадны төрөл, сэргэлт. Бүх sub-д: гүнээр T, O₂,
     гэрэл хэмжих, трофик пирамид, индикатор зүйл таних дасгал.
   balance — тал хээрийн хоол тэжээлийн сүлжээ (өвс, оготно, зээр, үнэг, чоно; BIZ.sdyn, Холлинг II): түлхүүр зүйл (чоно) хасах трофик каскад, түймэр/гангийн дараах
     сэргэлт, даац, шилжилтийн үр ашиг (10 %-ийн дүрэм), Лотка–Вольтерра (2 зүйл).
   human — сав газрын хувилбарын загвар (BIZ.sdyn, 2025–2075): хүн ам, газар ашиглалт, экологийн ул мөр ба биобагтаамж, нуурын ширгэлт, фосфор → эвтрофикаци, агнуур;
     арга хэмжээ (цэвэрлэх байгууламж, хамгаалалтын бүс, ус хэмнэх, квот, ой нөхөн сэргээх) ба зардал/үр ашиг.
   res — дэлхийн байгалийн нөөцийн тархалт (бөмбөрцөг + 3D багана): ой, цэвэр ус, тариалангийн газар, нефть, хий, нүүрс, зэс, нарны эрчим хүч; сэргээгдэх эсэх,
     нөөц/олборлолтын харьцаа, өсөлттэй хэрэглээний хангамжийн хугацаа, сэргээгдэх нөөцийн тогтвортой ашиглалт.
   Лавлах: O₂-ийн ханалт (Бенсон–Краузе), Карлсон (1977), Диллон–Риглер (1974), Райтер (1969), NOAA DHW босго, Уиттекер–Ликенс (1975) NPP; бусад нь «сургалтын утга»;
   нөөцийн тоо — ойролцоо (FAO, USGS, эрчим хүчний статистикийн тойм — бөөрөнхийлсөн). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, nf, pack, seed0, tx, wrap, panel, meter, plot, mixc } = KIT, { rx, hash, sdyn } = BIZ;
const { grid, noise, pip } = GK;

/* ======================= нийтлэг туслах ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const sig = (x) => 1 / (1 + Math.exp(-x));
const arr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
// pw — хэсэгчилсэн шугаман интерполяц [[u, v] …]
const pw = (tab, u) => { if (u <= tab[0][0]) return tab[0][1]; for (let k = 1; k < tab.length; k++) if (u <= tab[k][0]) { const [a, va] = tab[k - 1], [b, vb] = tab[k];
  return va + (vb - va) * (u - a) / ((b - a) || 1); } return tab[tab.length - 1][1]; };
// O₂-ийн ханалт, мг/л (цэвэр ус, 1 атм; Бенсон–Краузегийн олон гишүүнт ойролцоолол); далайн усанд × 0.81 (35 ‰)
const O2S = (t) => Math.max(0, 14.62 - 0.3898 * t + 0.006969 * t * t - 5.897e-5 * t * t * t);
const T0 = (c, s, x, y, px, col, o) => tx(c, s, x, y, Object.assign({ s: px, c: col || "#0f172a" }, o || {}));
const NOTE = "Тоо, хэлбэр — ойролцоо, сургалтын утга";
const _m = new T.Matrix4(), _p = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3(), _e = new T.Euler();

/* ---------- энгийн 3D дүрс (K.sculpt; цагаан хэсэг нь instance өнгөөр будагдана) ---------- */
const MOD = {
  fish: (s) => s.sph(0.5, 0, 0, 0, "#ffffff", { sx: 1, sy: 0.42, sz: 0.24, seg: 12 }).cone(0.24, 0.4, -0.86, 0, 0, "#e5e7eb", { rz: -Math.PI / 2, sz: 0.3, seg: 8 })
    .cone(0.1, 0.22, -0.05, 0.16, 0, "#d1d5db", { sz: 0.3, seg: 6 }).sph(0.05, 0.36, 0.06, 0.1, "#111827", { seg: 6 }).sph(0.05, 0.36, 0.06, -0.1, "#111827", { seg: 6 }),
  crane: (s) => s.rod([0.02, 0, 0.04], [0, 0.46, 0.02], 0.012, "#374151").rod([0.02, 0, -0.04], [0, 0.46, -0.02], 0.012, "#374151")
    .sph(0.16, 0, 0.56, 0, "#f8fafc", { sx: 1.5, sy: 0.85, sz: 0.9, seg: 10 }).sph(0.09, -0.2, 0.55, 0, "#1f2937", { sx: 1.3, sy: 0.6, seg: 8 })
    .rod([0.16, 0.6, 0], [0.24, 0.9, 0], 0.022, "#f1f5f9").sph(0.045, 0.25, 0.92, 0, "#f1f5f9", { seg: 8 }).sph(0.02, 0.25, 0.96, 0, "#dc2626", { seg: 6 })
    .cone(0.016, 0.12, 0.27, 0.91, 0, "#78716c", { rz: -Math.PI / 2, seg: 6 }),
  quad: (s) => { for (const [x, z] of [[0.28, 0.1], [0.28, -0.1], [-0.28, 0.1], [-0.28, -0.1]]) s.rod([x, 0, z], [x * 0.9, 0.36, z * 0.8], 0.035, "#e5e7eb");
    s.sph(0.3, 0, 0.45, 0, "#ffffff", { sx: 1.45, sy: 0.72, sz: 0.62, seg: 12 }).rod([0.34, 0.5, 0], [0.46, 0.66, 0], 0.07, "#ffffff")
      .sph(0.1, 0.52, 0.68, 0, "#ffffff", { sx: 1.4, sy: 0.85, sz: 0.8, seg: 10 }).cone(0.035, 0.09, 0.47, 0.75, 0.05, "#e5e7eb", { seg: 5 })
      .cone(0.035, 0.09, 0.47, 0.75, -0.05, "#e5e7eb", { seg: 5 }).rod([-0.42, 0.5, 0], [-0.62, 0.36, 0], 0.035, "#e5e7eb"); },
  rodent: (s) => s.sph(0.3, 0, 0.22, 0, "#ffffff", { sx: 1.5, sy: 0.75, sz: 0.85, seg: 10 }).sph(0.16, 0.4, 0.26, 0, "#ffffff", { seg: 8 })
    .sph(0.06, 0.44, 0.42, 0.08, "#e5e7eb", { seg: 6 }).sph(0.06, 0.44, 0.42, -0.08, "#e5e7eb", { seg: 6 }).sph(0.03, 0.55, 0.3, 0.07, "#111827", { seg: 5 }),
  eagle: (s) => s.sph(0.14, 0, 0, 0, "#ffffff", { sx: 2.4, sy: 0.7, sz: 0.8, seg: 10 }).box(0.36, 0.03, 1.5, -0.02, -0.015, 0, "#e5e7eb")
    .sph(0.08, 0.36, 0.03, 0, "#ffffff", { seg: 8 }).cone(0.03, 0.08, 0.42, 0.02, 0, "#facc15", { rz: -Math.PI / 2, seg: 5 }).box(0.22, 0.02, 0.36, -0.42, -0.01, 0, "#e5e7eb"),
  whale: (s) => s.sph(0.5, 0, 0, 0, "#ffffff", { sx: 2.1, sy: 0.55, sz: 0.62, seg: 14 }).box(0.45, 0.04, 1.1, -1.15, -0.02, 0, "#e5e7eb")
    .box(0.3, 0.03, 0.45, 0.2, -0.22, 0.32, "#e5e7eb", { rx: 0.5 }).box(0.3, 0.03, 0.45, 0.2, -0.22, -0.32, "#e5e7eb", { rx: -0.5 }),
  acro: (s) => { s.cyl(0.12, 0.16, 0.12, 0, 0, 0, "#ffffff", { seg: 8 }); for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.1 + 0.05 * (k % 3), h = 0.45 + 0.12 * (k % 4);
    s.rod([Math.cos(a) * 0.05, 0.08, Math.sin(a) * 0.05], [Math.cos(a) * r * 2.4, h, Math.sin(a) * r * 2.4], 0.035, "#ffffff"); } },
  brain: (s) => s.sph(0.32, 0, 0.05, 0, "#ffffff", { sy: 0.62, seg: 14 }).tor(0.2, 0.025, 0, 0.2, 0, "#e5e7eb", { rx: Math.PI / 2 }),
  table: (s) => s.cyl(0.05, 0.07, 0.25, 0, 0, 0, "#ffffff", { seg: 8 }).cyl(0.42, 0.36, 0.06, 0, 0.25, 0, "#ffffff", { seg: 16 }),
  star: (s) => { for (let k = 0; k < 5; k++) { const a = k * TAU / 5; s.rod([0, 0.04, 0], [Math.cos(a) * 0.5, 0.03, Math.sin(a) * 0.5], 0.07, "#ffffff"); } s.sph(0.14, 0, 0.04, 0, "#ffffff", { sy: 0.5 }); },
  boat: (s) => s.box(1.2, 0.18, 0.4, 0, 0, 0, "#b91c1c").box(1.1, 0.04, 0.36, 0, 0.18, 0, "#f8fafc").box(0.34, 0.24, 0.3, -0.2, 0.22, 0, "#f8fafc")
    .rod([0.25, 0.2, 0], [0.25, 0.75, 0], 0.02, "#475569").rod([0.25, 0.7, 0], [0.62, 0.1, 0], 0.01, "#475569"),
  sonde: (s) => s.cyl(0.05, 0.05, 0.42, 0, -0.42, 0, "#facc15", { seg: 12 }).cyl(0.06, 0.06, 0.06, 0, -0.48, 0, "#1f2937", { seg: 12 })
    .cyl(0.055, 0.055, 0.05, 0, 0, 0, "#1f2937", { seg: 12 }).box(0.11, 0.02, 0.02, 0, -0.3, 0, "#1f2937"),
  buoy: (s) => s.sph(0.11, 0, 0, 0, "#ef4444", { seg: 12 }).cyl(0.012, 0.012, 0.25, 0, 0.05, 0, "#334155").sph(0.03, 0, 0.32, 0, "#fde047", { seg: 6 }),
  secchi: (s) => s.cyl(0.14, 0.14, 0.014, 0, 0, 0, "#f8fafc", { seg: 24 }).box(0.28, 0.018, 0.035, 0, 0.002, 0, "#111827").box(0.035, 0.018, 0.28, 0, 0.002, 0, "#111827")
    .rod([0, 0.01, 0], [0, 0.4, 0], 0.006, "#475569"),
};
// herd — нэг загвар = нэг InstancedMesh: set(i, x, y, z, s, ry, rz), color(i, hex), hide(i)
function herd(K, key, n, parent) {
  const src = K.sculpt("gaqu-" + key, MOD[key]), im = new T.InstancedMesh(src.geometry, src.material, n), cs = new Array(n).fill("");
  im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.castShadow = true; im.frustumCulled = false;
  const I = { g: im, n,
    set(i, x, y, z, s = 1, ry = 0, rz = 0) { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, rz)), _s.setScalar(s)); im.setMatrixAt(i, _m); im.instanceMatrix.needsUpdate = true; },
    color(i, hex) { if (cs[i] === hex) return; cs[i] = hex; im.setColorAt(i, K.X.col(hex)); im.instanceColor.needsUpdate = true; },
    hide(i) { _m.makeScale(0, 0, 0); im.setMatrixAt(i, _m); im.instanceMatrix.needsUpdate = true; } };
  for (let i = 0; i < n; i++) { I.hide(i); I.color(i, "#ffffff"); } (parent || K.root).add(im); return I;
}

/* ---------- усны биетийн 3D зүсэлт: G.terrain + урд талын шилэн зүсэлт (канвас, ус нь тунгалаг) ---------- */
function sect(X, K, G, o) {
  const SM = K.small, size = SM ? 8.4 : 9.6, at = SM ? [0, 0, -1.75] : [-3.05, 0, 0.1], g = o.g, sH = size / ((g.w - 1) * g.cell);
  const Tr = G.terrain(g, { size, hx: o.vS / sH, at, color: o.color, sea: o.sea, lift: o.lift ?? 0.4, tag: o.tag, pick: o.pick });
  const W = Tr.W, D = Tr.D, fz = at[2] + D / 2 + 0.008, x0 = at[0] - W / 2, w = g.w, zb = g.a.slice((g.h - 1) * w, g.h * w);
  const wy = (z) => at[1] + Tr.yOf(z); let top = -1e9; for (let i = 0; i < w; i++) top = Math.max(top, wy(Math.max(zb[i], o.seaMax ?? o.sea ?? -1e9)));
  const y0 = 0.125, y1 = top + 0.04, cw = G.low ? 768 : 1280, ch = clamp(Math.round(cw * (y1 - y0) / W / 8) * 8, 96, 768);
  const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; const ctx = cv.getContext("2d"), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
  tex.anisotropy = 4; const geo = new T.PlaneGeometry(W, y1 - y0), mat = new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }), face = new T.Mesh(geo, mat);
  face.position.set(at[0], (y0 + y1) / 2, fz); face.renderOrder = 3; X.g.add(face); X.tag(face, o.ftag || "Зүсэлт — усны давхарга, бүс");
  const S = { T: Tr, g, W, D, at, fz, x0, zb, y0, y1, cv, ctx, cw, ch, face, w,
    wx: (u) => x0 + W * u, wy, wz: (j) => at[2] - D / 2 + D * j / (g.h - 1),
    zbAt(u) { const x = clamp(u, 0, 1) * (w - 1), i = Math.min(w - 2, Math.floor(x)), f = x - i; return zb[i] * (1 - f) + zb[i + 1] * f; },
    zAt(u, j) { const x = clamp(u, 0, 1) * (w - 1), i = Math.min(w - 2, Math.floor(x)), f = x - i, r = clamp(Math.round(j), 0, g.h - 1) * w; return g.a[r + i] * (1 - f) + g.a[r + i + 1] * f; },
    py: (z) => ch * (1 - (wy(z) - y0) / (y1 - y0)),
    setGrid(g2) { Tr.set(g2, { rebase: true }); S.g = g2; S.zb = g2.a.slice((g2.h - 1) * w, g2.h * w); },
    paint(fn) { ctx.clearRect(0, 0, cw, ch); try { fn(ctx, cw, ch, S); } catch (e) { console.error(e); } tex.needsUpdate = true; },
    dispose() { tex.dispose(); geo.dispose(); mat.dispose(); } };
  return S;
}
// faceStd — урд зүсэлт: хөрс/чулуулаг (давхаргатай), усны багана (гүнээр градиент), o.water — усан дотор нэмэлт (clip)
function faceStd(c, W, H, S, o) {
  const zb = S.zb, n = zb.length, X = (i) => i / (n - 1) * W, sea = o.sea;
  c.save(); c.beginPath(); c.moveTo(0, H); for (let i = 0; i < n; i++) c.lineTo(X(i), S.py(zb[i])); c.lineTo(W, H); c.closePath(); c.clip();
  const gg = c.createLinearGradient(0, 0, 0, H); gg.addColorStop(0, o.soil?.[0] || "#8a6a48"); gg.addColorStop(1, o.soil?.[1] || "#3f2e20"); c.fillStyle = gg; c.fillRect(0, 0, W, H);
  if (o.strata) o.strata(c, W, H); else { c.globalAlpha = 0.13; for (let y = 0, k = 0; y < H; y += 20, k++) { c.fillStyle = k % 2 ? "#000000" : "#ffffff"; c.fillRect(0, y, W, 10); } c.globalAlpha = 1; }
  c.restore();
  if (sea != null) {
    const ys = S.py(sea); c.save(); c.beginPath(); c.moveTo(0, ys); c.lineTo(W, ys); for (let i = n - 1; i >= 0; i--) c.lineTo(X(i), Math.max(ys, S.py(Math.min(zb[i], sea)))); c.closePath(); c.clip();
    const yb = S.py(o.zmin ?? Math.min(...zb)), wg = c.createLinearGradient(0, ys, 0, Math.max(ys + 2, yb));
    (o.stops || [[0, "rgba(96,180,235,.34)"], [1, "rgba(12,34,84,.78)"]]).forEach(([t, col]) => wg.addColorStop(clamp(t, 0, 1), col)); c.fillStyle = wg; c.fillRect(0, ys, W, H - ys);
    try { o.water?.(c, W, H, ys); } catch (e) { console.error(e); } c.restore();
    c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 3; c.beginPath(); let pen = false;
    for (let i = 0; i < n; i++) { if (zb[i] < sea) { if (pen) c.lineTo(X(i), ys); else { c.moveTo(X(i), ys); pen = true; } } else pen = false; } c.stroke();
  }
  c.strokeStyle = "#2b1d12"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < n; i++) (i ? c.lineTo(X(i), S.py(zb[i])) : c.moveTo(0, S.py(zb[0]))); c.stroke();
  try { o.top?.(c, W, H); } catch (e) { console.error(e); }
}
// хэвтээ шугам ба шошго (усан дотор)
function hline(c, W, y, col, label, o = {}) {
  c.strokeStyle = col; c.lineWidth = o.lw || 3; c.setLineDash(o.dash || [14, 10]); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]);
  if (label) T0(c, label, o.x ?? W - 14, y - (o.dy ?? 16), o.s || 30, col, { a: o.a || "right", halo: "rgba(8,20,40,.75)", hw: 6, w: 800 });
}

/* ---------- самбар (geco-гийн байрлал: ширээний баруун талд эсвэл утсанд урд хэвтээ) ---------- */
function mkBoard(G, K, title) {
  const B = G.board(1024, 640, Object.assign({ title }, K.small ? { w: 7.4, at: [0, 0, 3.35], tilt: -1.3 } : { w: 5.6, at: [4.45, 0, -0.5], tilt: -0.14 }));
  B.draw = (head, fn) => { const c = B.ctx, w = B.cw, h = B.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, w, h); c.fillStyle = "#0f172a"; c.fillRect(0, 0, w, 48);
    T0(c, head, 18, 24, 24, "#f8fafc", { max: w - 36, w: 800 }); try { fn(c, w, h); } catch (e) { console.error(e); }
    T0(c, NOTE, w - 12, h - 13, 14, "#64748b", { a: "right", w: 600, max: w - 24 }); B.dirty(); };
  return B;
}
const VIEW = (K, o = {}) => (K.small ? K.view({ w: 8.9, h: o.h ?? 10.2, target: [0, o.ty ?? 0.6, o.tz ?? -1.5], dir: [0, 1.35, 1] }) : K.view({ w: 18.8, h: 8.2, target: [0, o.ty ?? 1.1, 0], dir: [0, o.dy ?? 0.7, 1] }));

// профайл: гүн доошоо, T / O₂ / гэрэл — тус бүр өөрийн хэмжээстэй; pts — бүртгэсэн цэг [d, T, O, L]
function prof(c, x, y, w, h, f, dmax, pts, o = {}) {
  const fs = o.s || 18, l = fs * 3.2, t = fs * 3.6, pw0 = w - l - 12, ph = h - t - 10, X0 = x + l, Y0 = y + t, sq = !!o.sq;
  const dy = (d) => Y0 + ph * (sq ? Math.sqrt(clamp(d / dmax, 0, 1)) : clamp(d / dmax, 0, 1)), dS = (s) => dmax * (sq ? (s / 60) ** 2 : s / 60);
  const V = [["T, °C", 0, o.tmax || 30, "#dc2626", 1], ["O₂, мг/л", 0, 14, "#2563eb", 2], ["Гэрэл, %", 0, 100, "#d97706", 3]];
  c.save(); c.fillStyle = "#ffffff"; c.fillRect(X0, Y0, pw0, ph); c.strokeStyle = "#e2e8f0"; c.lineWidth = 1;
  const tk = sq ? [0, 50, 200, 500, 1000, 2000, 4000].filter((d) => d <= dmax) : KIT.ticks(0, dmax, 6); for (const d of tk) { const yy = dy(d); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw0, yy); c.stroke();
    T0(c, nf(d), X0 - 6, yy, fs * 0.85, "#475569", { a: "right", w: 600 }); }
  T0(c, "Гүн, м", x + 2, Y0 - fs * 0.8, fs * 0.85, "#475569", { w: 700 });
  V.forEach(([n, a, b, col, k], q) => { const yy = y + fs * 0.9 + q * fs * 0.95; T0(c, `${n} (${a}–${b})`, X0 + 4, yy, fs * 0.85, col, { w: 800, max: pw0 });
    const sx = (v) => X0 + pw0 * clamp((v - a) / (b - a), 0, 1); c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); let pen = false;
    for (let s = 0; s <= 60; s++) { const d = dS(s), e = f(d); if (!e) { pen = false; continue; } const v = [e.T, e.O, e.L][k - 1]; if (!Number.isFinite(v)) { pen = false; continue; }
      if (pen) c.lineTo(sx(v), dy(d)); else { c.moveTo(sx(v), dy(d)); pen = true; } } c.stroke();
    c.fillStyle = col; for (const p of pts || []) if (Number.isFinite(p[k])) { c.beginPath(); c.arc(sx(p[k]), dy(p[0]), 6, 0, TAU); c.fill(); } });
  if (o.lines) for (const [d, n, col] of o.lines) if (d > 0 && d < dmax) { const yy = dy(d); c.strokeStyle = col; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(X0, yy);
    c.lineTo(X0 + pw0, yy); c.stroke(); c.setLineDash([]); T0(c, n, X0 + pw0 - 6, yy - fs * 0.6, fs * 0.8, col, { a: "right", halo: "#ffffff", max: pw0 * 0.7 }); }
  if (o.zd != null) { const yy = dy(o.zd); c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(X0 - 2, yy); c.lineTo(X0 - 14, yy - 7); c.lineTo(X0 - 14, yy + 7); c.fill(); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw0, ph); c.restore();
}
// трофик пирамид: lv = [[түвшин, нэр, жишээ], …], E1 — анхдагч бүтээмж, eff — шилжилтийн үр ашиг (тоо эсвэл массив)
function pyramid(c, x, y, w, h, lv, E1, eff, unit, fs = 18) {
  const n = lv.length, rh = h / n, cols = ["#16a34a", "#84cc16", "#f59e0b", "#ea580c", "#b91c1c", "#7c2d12"]; let E = E1;
  for (let k = 0; k < n; k++) { const yy = y + h - (k + 1) * rh, lw = Math.max(0.12, Math.log10(Math.max(E, 1e-6) * 10 + 1) / Math.log10(E1 * 10 + 1)), bw = w * 0.55 * lw;
    c.fillStyle = cols[k % cols.length]; c.fillRect(x + w * 0.3 - bw / 2, yy + 3, bw, rh - 6);
    T0(c, `${lv[k][0]}. ${lv[k][1]}`, x + w * 0.6, yy + rh * 0.34, fs, "#0f172a", { w: 800, max: w * 0.4 });
    T0(c, `${lv[k][2]} · ${nf(E, E < 1 ? 3 : 0)} ${unit}`, x + w * 0.6, yy + rh * 0.7, fs * 0.8, "#475569", { w: 600, max: w * 0.4 });
    E *= Array.isArray(eff) ? eff[k] ?? eff[eff.length - 1] : eff; }
}
// зүйл таних карт: icon — загварын төрөл (fish crane plant coral insect plank mammal)
function icon(c, kind, x, y, s, col) {
  c.save(); c.translate(x, y); c.fillStyle = col; c.strokeStyle = "#0f172a"; c.lineWidth = 3;
  if (kind === "fish" || kind === "whale") { c.beginPath(); c.ellipse(0, 0, s, s * 0.42, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-s * 0.9, 0); c.lineTo(-s * 1.4, -s * 0.4);
    c.lineTo(-s * 1.4, s * 0.4); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#0f172a"; c.beginPath(); c.arc(s * 0.6, -s * 0.08, s * 0.07, 0, TAU); c.fill(); }
  else if (kind === "crane") { c.beginPath(); c.ellipse(0, 0, s * 0.6, s * 0.32, -0.1, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(s * 0.45, -s * 0.1); c.lineTo(s * 0.75, -s * 0.9);
    c.stroke(); c.beginPath(); c.arc(s * 0.78, -s * 0.95, s * 0.12, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, s * 0.3); c.lineTo(-s * 0.05, s * 1.1); c.moveTo(s * 0.1, s * 0.3);
    c.lineTo(s * 0.15, s * 1.1); c.stroke(); }
  else if (kind === "plant") { for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * s * 0.12, s); c.quadraticCurveTo(k * s * 0.2, 0, k * s * 0.35, -s); c.lineWidth = 6; c.strokeStyle = col; c.stroke(); } }
  else if (kind === "coral") { c.lineWidth = s * 0.16; c.strokeStyle = col; c.lineCap = "round"; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(0, s); c.lineTo(k * s * 0.35, -s * 0.2);
    c.lineTo(k * s * 0.5, -s * 0.9); c.stroke(); } }
  else if (kind === "insect") { c.beginPath(); c.ellipse(0, 0, s * 0.8, s * 0.2, 0, 0, TAU); c.fill(); c.stroke(); for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * s * 0.25, 0);
    c.lineTo(k * s * 0.3, s * 0.45); c.stroke(); } c.beginPath(); c.moveTo(-s * 0.8, 0); c.lineTo(-s * 1.3, -s * 0.25); c.moveTo(-s * 0.8, 0); c.lineTo(-s * 1.3, s * 0.25); c.stroke(); }
  else if (kind === "frog") { c.beginPath(); c.ellipse(0, 0, s * 0.7, s * 0.45, 0, 0, TAU); c.fill(); c.stroke(); for (const k of [-1, 1]) { c.beginPath(); c.arc(k * s * 0.3, -s * 0.42, s * 0.16, 0, TAU);
    c.fill(); c.stroke(); c.beginPath(); c.moveTo(k * s * 0.5, s * 0.2); c.lineTo(k * s * 1.0, s * 0.55); c.lineTo(k * s * 0.7, s * 0.75); c.stroke(); } }
  else if (kind === "star") { c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? s * 0.38 : s; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath();
    c.fill(); c.stroke(); }
  else { for (let k = 0; k < 9; k++) { const a = k * 2.4, r = s * 0.25 * Math.sqrt(k + 1); c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, s * 0.16, 0, TAU); c.fill(); c.stroke(); } }
  c.restore();
}

const M = {};
const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const sgnS = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + nf(Math.abs(v), 0);

/* ======================= aqua: дэд хэсгүүд (өгөгдөл + hook) ======================= */
const SUB = {};
/* ---------- wet — намгархаг газар ---------- */
const ZW = [["open", "Ил ус", "#2563eb"], ["reed", "Зэгс, шамбай", "#65a30d"], ["sedge", "Улалж, хөвд (ширэгт)", "#a3b745"], ["shrub", "Бургас, бут", "#7c8b3a"], ["dry", "Хуурай нуга", "#d6c787"]];
const ZWR = ZW.map((z) => hexRGB(z[2])), zoneW = (h) => (h >= 0.5 ? 0 : h >= 0.05 ? 1 : h >= -0.15 ? 2 : h >= -0.6 ? 3 : 4);
const peatD = (u) => 0.4 + 3.6 * (1 - sstep(0.05, 0.92, u));
SUB.wet = {
  n: "Намгархаг газар", title: "Намгархаг газрын экосистем: усны түвшин, ургамлын бүс, хүлэр, нүүдлийн шувуу",
  goal: "Голын татмын <b>намаг, ширэгт, хүлэр</b>-ийн 3D зүсэлтэд усны түвшинг өөрчилж <b>ургамлын бүс</b> (ил ус → зэгс → улалж, хөвд → бургас → хуурай нуга) хэрхэн " +
    "шилжихийг хэмжих; хүлэрт хадгалагдсан <b>нүүрстөрөгч</b>, намгийн <b>ус шүүх</b> чадвар, хатаахад ялгарах CO₂-ийг тооцох; нүүдлийн шувууг тоолж <b>Рамсарын</b> шалгуурт " +
    "тулгах; датчикаар гүнээр T, O₂, гэрлийг хэмжиж, индикатор зүйлийг таних.",
  kit: ["Намгийн 3D зүсэлт (≈ 520 × 260 м, хүлэр 4 м хүртэл)", "Олон үзүүлэлтийн датчик (T, O₂, гэрэл)", "Усны түвшний хэмжүүр (пьезометр)", "Шувуу тоолох дуран", "Индикатор зүйлийн карт"],
  theory: "<b>Намгархаг газар</b> — ус гадаргад эсвэл ойрхон байдаг, ус ханасан хөрстэй, усны ургамалтай экосистем. <b>Ургамлын бүс</b> усны гүнээр (h — гадаргаас дээш ус): " +
    "h > 0.5 м ил ус; 0.05–0.5 м зэгс, шамбай; −0.15…0.05 м улалж, хөвд (ширэгт); −0.6…−0.15 м бургас; түүнээс доош хуурай нуга (сургалтын хил).<br>" +
    "<b>Хүлэр</b> — ус ханасан, O₂ хомс орчинд бүрэн задраагүй ургамлын үлдэгдэл (жилд ≈ 0.5–1 мм). Нүүрстөрөгч ≈ 0.1 г/см³ × 50 % C ≈ <b>50 кг C/м³</b> (1 м хүлэр ≈ 500 т C/га).<br>" +
    "<b>Ус шүүх:</b> азотын арилгалт R = 1 − e<sup>−kτ</sup>, τ = V/Q (усны хадгалагдах хугацаа), k ≈ 0.15 /хоног, Q = 0.03 м³/с (сургалтын). <b>Хатаалт:</b> ус доошлоход хүлэр исэлдэж " +
    "CO₂ ялгаруулна — ойролцоогоор 0.45 т CO₂/га·жил ус зайлуулалтын см тутам (сургалтын утга).<br><b>Рамсарын конвенц (1971):</b> 20 000-аас олон усны шувуу тогтмол цуглардаг, " +
    "эсвэл зүйлийн популяцийн 1 %-ийг тэтгэдэг газар олон улсын ач холбогдолтой. Намаг, ширэгтийн NPP ≈ 2000 г/м²·жил (Уиттекер–Ликенс, 1975).",
  safety: "Намагт ганцаар бүү яв: шаварт шигдэх, хүйтэн ус, шумуул, хачиг. Тулгуур саваа, усны гутал хэрэглэ; үүрлэх үед (5–7 сар) шувууг 200 м-ээс ойртож бүү үргээ. " +
    "Дээж авсны дараа гараа угаа (лептоспироз, шимэгч).",
  steps: ["Усны түвшинг өөрчилж ургамлын бүс (3D, самбар) хэрхэн шилжихийг ажиглана.", "Ил усанд датчикийг 5-аас доошгүй гүнд буулгаж «Хэмжилт бүртгэх».",
    "Өөр бүсэд (зэгс, ширэгт) хэмжинэ.", "Усны түвшинг ≤ −30 см (хатаалт) ба ≥ +20 см (үер) болгож бүртгээд шувуу тоолно.",
    "«Шинэ зүйл таних» — шинж тэмдгээр нь зүйлийг таньж «Хариулт шалгах» (≥ 2 зөв).", "«Дүгнэлт» — оноо ба харьцуулалт."],
  xcol: "Ус, см", zmax: 2.5, zstep: 0.05, px0: 12, pz0: 0.4, npp: 2000, eff: 0.1, unit: "г/м²·жил", tmax: 25,
  lv: [[1, "Анхдагч бүтээгч", "зэгс, улалж, хөвд"], [2, "Ургамал идэштэн", "галуу, авгалдай"], [3, "Махчин I", "мэлхий, жижиг загас"], [4, "Махчин II", "тогоруу, өрөвтас"]],
  chain: ["Зэгс, улалж (NPP)", "Шумуулын авгалдай", "Сибирийн мэлхий", "Цэн тогоруу"],
  params: [{ k: "wl", n: "Усны түвшин (суурь түвшнээс)", u: "см", min: -60, max: 40, step: 5, v: 0 }],
  acts: [{ k: "bird", n: "Шувуу тоолох", icon: "search" }],
  org: [
    { k: "sph", n: "Сфагнум хөвд", lvl: 1, ic: "plant", col: "#a3b745", clue: "Жингээсээ 20 дахин их ус шингээдэг; орчноо хүчиллэг болгож, үхсэн хэсэг нь задралгүй хуримтлагдана.",
      ind: "Хүлэрт, хүчиллэг, шим тэжээл ядуу намгийн индикатор" },
    { k: "reed", n: "Зэгс", lvl: 1, ic: "plant", col: "#65a30d", clue: "2–4 м өндөр, үндэслэг иш нь шаварт мөлхөнө; 0.1–1.5 м гүн усанд өтгөн шугуй үүсгэнэ.",
      ind: "Гүехэн, шим ихтэй, түвшин тогтвортой ус" },
    { k: "carex", n: "Улалж", lvl: 1, ic: "plant", col: "#a3b745", clue: "Гурвалжин иштэй, бөөгнөрч жимбэ (овойлт) үүсгэнэ; ус ханасан, хааяа үерт автдаг хөрсөнд ургана.",
      ind: "Ширэгт намаг — усны түвшин гадаргатай ойролцоо" },
    { k: "frog", n: "Сибирийн мэлхий", lvl: 3, ic: "frog", col: "#65a30d", clue: "Арьс нимгэн, амьсгалын нэг хэсэг арьсаар; авгалдай нь усанд, насанд хүрсэн нь шавьж иднэ.",
      ind: "Хоёр нутагтан — усны бохирдол, хатаалтад мэдрэмтгий" },
    { k: "crane", n: "Цэн тогоруу", lvl: 4, ic: "crane", col: "#cbd5e1", air: 1, clue: "Нүдний орчим улаан, хүзүүний хажуу цагаан, хөл ягаан; хос нь хамт «дуулна»; дорнодын намагт үүрлэнэ.",
      ind: "Нүүдлийн ховор шувуу — Рамсарын газрын гол зүйл" },
    { k: "fish", n: "Мөрөгц", lvl: 2, m: "fish", col: "#b45309", cnt: 14, d: [0.15, 1.2], u: [0, 0.45], s: 0.12, swim: 1,
      clue: "Өргөн нуруутай, алтлаг хайрстай жижиг загас; ургамлын үлдэгдэл, жижиг амьтан иднэ.", ind: "O₂ бага, дулаан, ургамалтай усыг тэсвэрлэнэ" },
  ],
  init: () => ({ wl: [], birds: [] }),
  dem(A) {
    const n = 65, h = 33, g = grid(n, h, 0, 8), N = noise(hash(17, "wet"));
    for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const u = i / (n - 1), v = j / (h - 1);
      g.a[j * n + i] = -1.1 + 2.5 * sstep(0.12, 0.95, u + 0.1 * N.fbm(u * 3, v * 3, { oct: 3 })) + 0.12 * N.fbm(u * 9, v * 9, { oct: 3 }) + 0.25 * (1 - v) * sstep(0.3, 1, u)
        + 0.07 * Math.abs(N.n2(u * 40, v * 20)); }
    return { g, sea: +A.P.wl / 100, seaMax: 0.4, vS: 0.42, lift: 2.0, color: (z) => ZWR[zoneW(+A.P.wl / 100 - z)] };
  },
  sea: (A) => +A.P.wl / 100,
  env(u, d, A) { const T = 17 - 1.6 * d; return { T, O: O2S(T) * (0.95 - 0.38 * clamp(d / 1.2, 0, 1)), L: 100 * Math.exp(-2.2 * d), zone: ZW[zoneW(+A.P.wl / 100 - A.Sx.zbAt(u))][1] }; },
  calc(A) {
    const g = A.Sx.g, wl = +A.P.wl / 100, cnt = [0, 0, 0, 0, 0], n = g.w * g.h, ha = g.cell * g.cell / 1e4; let V = 0, pd = 0, co2 = 0;
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const hh = wl - g.a[j * g.w + i]; cnt[zoneW(hh)]++; if (hh > 0) V += hh * g.cell * g.cell; pd += peatD(i / (g.w - 1));
      if (hh < -0.1) co2 += 0.45 * (-hh - 0.1) * 100 * ha; }
    const sh = cnt.map((c) => c / n * 100), area = n * ha, tau = V / (0.03 * 86400), pdm = pd / n, suit = (0.45 * sh[0] + 0.9 * sh[1] + sh[2] + 0.15 * sh[3]) / 100;
    const bR = rx(hash(A.st.seed, "bird", Math.round(+A.P.wl))), birds = Math.round(30000 * suit * (0.85 + 0.3 * bR()));
    return { sh, area, V, tau, Rn: 1 - Math.exp(-0.15 * tau), pdm, Cha: 500 * pdm, Ckt: 500 * pdm * area / 1000, co2, co2ha: co2 / area, wet: sh[0] + sh[1] + sh[2], birds, figs: Math.min(60, Math.round(birds / 500)) };
  },
  b3d(A) {
    const S = A.Sx, g = S.g, R = rx(hash(17, "wetp")), NP = A.LOW ? 200 : 380, NB = NP >> 2, G = A.G;
    const grp = [G.trees(NP, { kind: "grass" }), G.trees(NP, { kind: "grass" }), G.trees(NP, { kind: "shrub" }), G.trees(NB, { kind: "birch" })];
    const pos = Array.from({ length: NP }, () => [R(), R() * (g.h - 1), R()]), cr = herd(A.K, "crane", 60), cpos = Array.from({ length: 160 }, () => [R(), R() * (g.h - 1), R() * TAU]);
    const Q = { cr, cp: [] };
    Q.upd = (C) => { const wl = +A.P.wl / 100;
      pos.forEach(([u, j, r], k) => { const z = S.zAt(u, j), zc = zoneW(wl - z), x = S.wx(u), y = S.wy(z), zz = S.wz(j); for (let q = 0; q < 3; q++) grp[q].hide(k); if (k < NB) grp[3].hide(k);
        if (zc === 1) grp[0].set(k, x, y, zz, 1.15 + 0.6 * r, 0.15); else if (zc === 2) grp[1].set(k, x, y, zz, 0.5 + 0.3 * r, 0.35);
        else if (zc === 3) grp[2].set(k, x, y, zz, 0.45 + 0.3 * r, 0); else if (zc === 4) { if (k < NB) grp[3].set(k, x, y, zz, 0.42 + 0.2 * r, 0); else grp[1].set(k, x, y, zz, 0.5, 0.85); } });
      let m = 0; Q.cp = [];
      for (const [u, j, a] of cpos) { if (m >= C.figs) break; const z = S.zAt(u, j), hh = wl - z; if (hh < -0.12 || hh > 0.35) continue; const p = [S.wx(u), S.wy(Math.max(z, wl)), S.wz(j)];
        cr.set(m, p[0], p[1], p[2], 0.2, a); Q.cp.push(p); m++; }
      for (let i = m; i < 60; i++) cr.hide(i); };
    Q.qpos = (k) => (k === "crane" && Q.cp.length ? [Q.cp[0][0], Q.cp[0][1] + 0.3, Q.cp[0][2]] : null);
    return Q;
  },
  plank: () => [{ f: 0.35, d: [0, 0.6], u: [0, 0.5], col: "#65a30d" }, { f: 0.1, d: [0, 1], u: [0, 0.5], col: "#fef3c7" }],
  face(c, W, H, S, A) {
    const wl = +A.P.wl / 100, n = S.zb.length, edge = (dz) => { c.beginPath(); c.moveTo(0, 0); for (let i = 0; i < n; i++) { const u = i / (n - 1); c.lineTo(u * W, S.py(S.zb[i] - dz(u))); }
      c.lineTo(W, 0); c.closePath(); };
    faceStd(c, W, H, S, { sea: wl, stops: [[0, "rgba(150,170,110,.3)"], [1, "rgba(70,62,30,.72)"]],
      strata: () => { c.fillStyle = "#9b8a6a"; c.fillRect(0, 0, W, H); edge((u) => peatD(u) + 0.7); c.fillStyle = "#6f6152"; c.fill(); edge(peatD); c.fillStyle = "#3b2a1e"; c.fill();
        c.strokeStyle = "rgba(160,120,70,.35)"; c.lineWidth = 2; for (let k = 0; k < 160; k++) { const u = (k * 0.618) % 1, x = u * W, y0 = S.py(S.zb[Math.round(u * (n - 1))]) + 6 + (k * 37) % 90;
          c.beginPath(); c.moveTo(x, y0); c.lineTo(x + 14, y0 + 3); c.stroke(); } },
      top: () => { const i1 = Math.round(0.15 * (n - 1)), i2 = Math.round(0.6 * (n - 1));
        T0(c, "Хүлэр (≈ 4 м)", W * 0.15, S.py(S.zb[i1] - peatD(0.15) * 0.55), 34, "#fde7c7", { a: "center", w: 800, halo: "rgba(0,0,0,.45)", hw: 6 });
        T0(c, "Шавранцар", W * 0.6, S.py(S.zb[i2] - peatD(0.6) - 0.35), 30, "#f1e5d1", { a: "center", w: 700, halo: "rgba(0,0,0,.4)", hw: 5 });
        T0(c, "Элс, хайрга", W * 0.5, H - 26, 30, "#3b2a1e", { a: "center", w: 700 }); } });
  },
  panel(c, x, y, w, h, A) {
    const C = A.C, L = A.st.s.wl; let yy = panel(c, x, y, w, 236, { t: "Ургамлын бүс, талбайн %", s: 19, sub: `ус ${sgnS(+A.P.wl)} см` });
    KIT.bars(c, x + 12, yy, w - 24, 236 - (yy - y) - 6, ZW.map((z, q) => [z[1], +C.sh[q].toFixed(1), z[2], nf(C.sh[q], 0) + " %"]), { s: 16, max: 100 });
    yy = panel(c, x, y + 244, w, 150, { t: "Үйлчилгээ ба эрсдэл", s: 19 });
    [[`Хүлэрийн нүүрстөрөгч: ${nf(C.Cha, 0)} т C/га (нийт ${nf(C.Ckt, 1)} мян. т)`, "#3b2a1e"], [`N шүүлт: ${nf(C.Rn * 100, 0)} % (τ = ${nf(C.tau, 1)} хоног)`, "#1d4ed8"],
      [`Хүлэр исэлдэлт: ${nf(C.co2ha, 1)} т CO₂/га·жил`, C.co2ha > 5 ? "#b91c1c" : "#15803d"], [`Усны шувуу (тооцоо): ≈ ${nf(C.birds, 0)}`, C.birds >= 20000 ? "#15803d" : "#b45309"]]
      .forEach(([t, col], q) => T0(c, t, x + 14, yy + 4 + q * 27, 17, col, { w: 700, max: w - 28 }));
    const pts = [...L].sort((a, b) => a[0] - b[0]);
    plot(c, x, y + 402, w, h - 402, [{ pts: pts.map((r) => [r[0], r[1]]), c: "#16a34a", dots: 5, n: "Намгийн бүс, %" }, { pts: pts.map((r) => [r[0], r[2]]), c: "#2563eb", dots: 5, n: "N шүүлт, %" }],
      { xr: [-60, 40], yr: [0, 100], s: 15, xl: "Усны түвшин, см (бүртгэсэн)" });
  },
  reads: (A) => [["Усны түвшин", sgnS(+A.P.wl), "см"], ["Хүлэрийн C", nf(A.C.Cha, 0), "т/га"], ["N шүүлт", nf(A.C.Rn * 100, 0), "%"], ["CO₂ ялгарал", nf(A.C.co2ha, 1), "т/га·жил"]],
  rowx: (A) => sgnS(+A.P.wl), rx: (A) => +A.P.wl,
  onRec(A) { const L = A.st.s.wl, wl = +A.P.wl, C = A.C, i = L.findIndex((r) => r[0] === wl), r = [wl, +C.wet.toFixed(1), +(C.Rn * 100).toFixed(1), +C.co2ha.toFixed(2)];
    if (i >= 0) L[i] = r; else L.push(r); if (L.length > 12) L.shift(); if (new Set(L.map((q) => q[0])).size >= 3) A.X.step(3); },
  onP(k, A) { if (k === "wl" || k === "*") { A.Sx.T.sea(+A.P.wl / 100); A.Sx.T.recolor((z) => ZWR[zoneW(+A.P.wl / 100 - z)]); } },
  act(k, A) { if (k !== "bird") return; const C = A.C, R = rx(hash(A.st.seed, "cnt", A.st.s.birds.length)), cnt = Math.round(C.figs * 500 * (0.92 + 0.16 * R()));
    A.st.s.birds.push([+A.P.wl, cnt]); if (A.st.s.birds.length > 12) A.st.s.birds.shift();
    A.X.row(["—", "—", "Шувуу тоолсон", "—", "—", "—", `${nf(cnt, 0)} ${cnt >= 20000 ? "≥" : "<"} 20 000`]);
    A.X.note(`${C.figs} дүрс × 500 ≈ ${nf(cnt, 0)} шувуу — Рамсарын 5-р шалгуур ${cnt >= 20000 ? "хангана" : "хангахгүй"}`); A.X.step(3); },
  crit(A) { const L = A.st.s.wl, ws = new Set(L.map((r) => r[0])), lo = L.find((r) => r[0] <= -30), hi = L.find((r) => r[0] >= 20), c1 = ws.size >= 3 && !!lo && !!hi, b = A.st.s.birds;
    return [[c1, 25, `Усны түвшинг ${ws.size} утгаар бүртгэсэн (≥ 3, ≤ −30 ба ≥ +20 см; 25)` + (lo && hi ? ` — намгийн бүс ${nf(hi[1], 0)} → ${nf(lo[1], 0)} %, N шүүлт ${nf(hi[2], 0)} → ` +
      `${nf(lo[2], 0)} %, CO₂ ${nf(hi[3], 1)} → ${nf(lo[3], 1)} т/га·жил` : "")],
      [b.length > 0, 20, "Шувуу тоолж Рамсарын 20 000-ын шалгуурт тулгасан (20)" + (b.length ? " — " + b.map((q) => `${sgnS(q[0])} см: ${nf(q[1], 0)}`).join(", ") : "")]]; },
  sum: (A) => `Хүлэр 1 м ≈ 500 т C/га (лавлах 400–700): одоогийн дундаж хүлэр ${nf(A.C.pdm, 1)} м → ${nf(A.C.Cha, 0)} т C/га.`,
  loadS: (s) => ({ wl: arr(s.wl, 12).filter(Array.isArray).map((r) => [num(r[0], -60, 40, 0), num(r[1], 0, 100, 0), num(r[2], 0, 100, 0), num(r[3], 0, 1e3, 0)]),
    birds: arr(s.birds, 12).filter(Array.isArray).map((r) => [num(r[0], -60, 40, 0), Math.round(num(r[1], 0, 1e6, 0))]) }),
};

/* ---------- river — голын үргэлжилсэн байдал (эх → адаг) ---------- */
const RV = {
  zt: (u) => 900 + 1000 * (Math.exp(-2.6 * u) - Math.exp(-2.6)) / (1 - Math.exp(-2.6)), fpw: (u) => 150 + 3300 * Math.pow(u, 1.5),
  dep: (u) => 0.4 + 2.8 * u, wid: (u) => 3 + 140 * u * u, vel: (u) => 1.3 - 0.5 * u, T: (u) => 5 + 15 * Math.pow(u, 0.8), shade: (u) => 0.85 * (1 - sstep(0.15, 0.45, u)),
  turb: (u) => 2 + 60 * u * u, PR: (u) => 0.45 + 2.3 * Math.exp(-(((u - 0.5) / 0.2) ** 2)), cpom: (u) => 0.85 - 0.75 * u,
  ffg: (u) => { const s = 40 - 35 * sstep(0, 0.6, u), g = 12 + 33 * Math.exp(-(((u - 0.45) / 0.2) ** 2)) - 8 * u, p = 12, c = Math.max(5, 100 - s - g - p), t = s + g + p + c;
    return [s / t * 100, g / t * 100, c / t * 100, p / t * 100]; },
  reach: (u) => (u < 1 / 3 ? "Дээд урсгал (уулын)" : u < 2 / 3 ? "Дунд урсгал" : "Доод урсгал (тал)"),
};
const FFG = [["Бутлагч", "#a16207"], ["Хусагч", "#16a34a"], ["Цуглуулагч", "#2563eb"], ["Махчин", "#dc2626"]];
SUB.river = {
  n: "Голын хөндий", title: "Голын хөндийн экосистем: эхээс адаг хүртэлх тасралтгүй өөрчлөлт",
  goal: "Голын <b>уртын зүсэлт</b> (эх → адаг, ≈ 29 км, 1 000 м уналт) дагуу станц бүрт датчик буулгаж T, O₂, гэрэл, урсгалын хурд, өргөн, гүнийг хэмжих; <b>голын үргэлжилсэн " +
    "байдлын үзэл баримтлал</b>-аар бүтээмж/амьсгалын харьцаа (P/R), органик бодисын хэмжээ (CPOM/FPOM), сээр нуруугүйтний тэжээллэгийн бүлэг хэрхэн өөрчлөгдөхийг тогтоох; " +
    "<b>тохойн ой</b> (уляас, бургас), <b>үерийн татам</b>, загасны (хадран, зэвэг, тул, цурхай) тархалтыг харьцуулж, хаврын үерийн нөлөөг турших.",
  kit: ["Голын уртын 3D зүсэлт (97 × 33 нүд, 300 м)", "Олон үзүүлэлтийн датчик", "Гидрометрийн эргүүлэг (хурд)", "Сээр нуруугүйтний гар тор (D-тор)", "Индикатор зүйлийн карт"],
  theory: "<b>Голын үргэлжилсэн байдлын үзэл баримтлал</b> (Ваннот ба бусад, 1980): эхэнд (1–3-р эрэмбэ) мод сүүдэрлэж, навч, мөчир (CPOM) гол хүнс — <b>бутлагч</b> олон, " +
    "P/R &lt; 1 (гетеротроф). Дунд урсгалд (4–6) гэрэл ёроолд хүрч замаг ургана — <b>хусагч</b> олон, P/R &gt; 1. Адагт (&gt; 6) ус булингартай, гүн — нарийн органик (FPOM), " +
    "<b>цуглуулагч</b> давамгай, P/R &lt; 1.<br>Хүйтэн ус илүү O₂ уусгана (ханалт: 5 °C — 12.8, 20 °C — 9.1 мг/л); эхэнд урсгал хурдан, үймээнтэй (агааржина). " +
    "<b>Тохойн ой</b> — уляас, бургас үерийн дараах шинэ хайргат эрэгт сэргэнэ; <b>үерийн татам</b> шим, хурдас хуримтлуулж, загас (цурхай) үржих газар болно.<br>" +
    "Индикатор: сөөлжир, хуурцаг, хувцаст авгалдай (EPT) — цэвэр ус; шавхайн өт, улаан хироном — органик бохирдол. Тул — оройн махчин, хамгаалалттай.",
  safety: "Голд хэмжилт хийхдээ гүн × хурд > 1 м²/с бол бүү ор; аврах хантааз, олс, хамтрагчтай. Хаврын үерийн үед хөндийд бүү буудалла. Загас барихад зөвшөөрөл шаардлагатай; тулыг барьсан бол буцааж тавина.",
  steps: ["Станцыг эхээс адаг руу шилжүүлж (3D, самбар) өөрчлөлтийг ажиглана.", "Нэг станцад датчикийг 5 гүнд буулгаж «Хэмжилт бүртгэх».",
    "Дээд, дунд, доод урсгалын станц бүрт хэмжинэ.", "«Хаврын үер»-ийг асааж татмын үерлэлт, загасны үржлийн газрыг хэмжиж бүртгэнэ.",
    "«Шинэ зүйл таних» — шинж тэмдгээр нь зүйлийг таньж «Хариулт шалгах» (≥ 2 зөв).", "«Дүгнэлт» — оноо ба харьцуулалт."],
  xcol: "Станц", zmax: 3.2, zstep: 0.05, px0: 15, pz0: 0.2, pxName: "Станц: эхнээс адаг хүртэл", psc: 0.45, npp: 250, eff: 0.1, unit: "г/м²·жил", tmax: 25,
  lv: [[1, "Анхдагч бүтээгч + детрит", "замаг, навчны хог"], [2, "Сээр нуруугүйтэн", "сөөлжир, хуурцаг"], [3, "Загас", "хадран, зэвэг"], [4, "Оройн махчин", "тул, цурхай"]],
  chain: ["Навчны хог, замаг", "Сөөлжир, хувцаст авгалдай", "Хадран, зэвэг", "Тул"],
  params: [{ k: "flood", n: "Хаврын үер", bool: true, v: false }],
  acts: [],
  org: [
    { k: "hadran", n: "Хадран", lvl: 3, m: "fish", col: "#64748b", cnt: 6, u: [0.02, 0.42], d: [0, 9], s: 0.11, swim: 1,
      clue: "Нурууны сэрвээ том, далбаа мэт өнгөлөг; хүйтэн, тунгалаг, хурдан урсгалд шавьж иднэ.", ind: "Хүйтэн, O₂ ихтэй, цэвэр уулын голын индикатор" },
    { k: "zeveg", n: "Зэвэг", lvl: 3, m: "fish", col: "#a16207", cnt: 6, u: [0.05, 0.55], d: [0, 9], s: 0.13, swim: 1,
      clue: "Хар толботой, ам нь бага зэрэг доор; хүйтэн голд шавьж, жижиг загас иднэ.", ind: "Хүйтэн устай, ой бүхий голын дээд, дунд урсгал" },
    { k: "tul", n: "Тул", lvl: 4, m: "fish", col: "#9a3412", cnt: 2, u: [0.25, 0.8], d: [0, 9], s: 0.26, swim: 1,
      clue: "Дэлхийн хамгийн том хулд (1.5 м+); улаавтар сүүлтэй; бусад загас, бүр мэрэгч ч иднэ.", ind: "Оройн махчин — голын экосистем бүрэн бүтэн; хамгаалалттай зүйл" },
    { k: "gutaar", n: "Гутаар", lvl: 3, m: "fish", col: "#57534e", cnt: 4, u: [0.35, 1], d: [0, 9], s: 0.15, swim: 1,
      clue: "Эрүүндээ ганц сахалтай, ёроолд шөнө идэвхтэй; өвлийн хүйтэнд түрсээ шахна.", ind: "Хүйтэн, O₂ сайтай ёроолын орчин" },
    { k: "curhai", n: "Цурхай", lvl: 4, m: "fish", col: "#4d7c0f", cnt: 4, u: [0.55, 1], d: [0, 9], s: 0.2, swim: 1,
      clue: "Урт хавтгай хамар, сэрвээ нь ар тийш; усны ургамлын дунд отож барина.", ind: "Удаан урсгал, ургамалтай доод урсгал, үерийн татам" },
    { k: "mayfly", n: "Сөөлжир (авгалдай)", lvl: 2, ic: "insect", col: "#a16207", clue: "Хэвлийн хажууд навч хэлбэрийн заламгай, сүүлэндээ 3 утас; чулуун дор замаг, детрит иднэ.",
      ind: "EPT бүлэг — цэвэр, O₂ ихтэй усны индикатор" },
    { k: "tubifex", n: "Шавхайн өт", lvl: 2, ic: "insect", col: "#dc2626", clue: "Улаан, нимгэн өт; ёроолын лаглагт толгойгоо дарж, сүүлээ хөдөлгөн амьсгална.",
      ind: "Органик бохирдол, O₂ хомсын индикатор" },
    { k: "poplar", n: "Уляас", lvl: 1, ic: "plant", col: "#4f7f2f", clue: "Өндөр навчит мод, үр нь хөвөнтэй; үерийн дараах шинэ хайргат эрэгт соёолно.", ind: "Тохойн ой — үерийн тогтмол горим" },
  ],
  init: () => ({ sta: [], fl: 0 }),
  rcol(z, i, j, A) {
    const n = 97, h = 33, u = i / (n - 1), d = (h - 1 - j) * 300, fp = RV.fpw(u);
    if (j >= h - 2) return [59, 130, 246];
    if (d < fp) return A.P.flood && u > 0.35 && d < fp * sstep(0.35, 0.6, u) ? [107, 155, 214] : u > 0.3 ? [156, 191, 98] : [127, 167, 86];
    const t = clamp((z - RV.zt(u)) / (650 - 350 * u), 0, 1), b = u < 0.5 ? [78, 107, 63] : [127, 160, 86];
    return t < 0.6 ? b.map((v, q) => v + ([110, 124, 80][q] - v) * t / 0.6) : [110 + 51 * (t - 0.6) / 0.4, 124 + 22 * (t - 0.6) / 0.4, 80 + 43 * (t - 0.6) / 0.4];
  },
  dem(A) {
    const n = 97, h = 33, g = grid(n, h, 0, 300), N = noise(hash(17, "river"));
    for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const u = i / (n - 1), d = (h - 1 - j) * 300, zt = RV.zt(u), fp = RV.fpw(u), s = sstep(0, 1, (d - fp) / (1200 + 2500 * u));
      g.a[j * n + i] = j >= h - 1 ? zt - RV.dep(u) : zt + (650 - 350 * u) * s + 45 * s * N.fbm(u * 6, d / 4000, { oct: 4 }) + 1.5 * sstep(0, 1, d / Math.max(300, fp)); }
    return { g, sea: null, vS: 0.00145, lift: 0.35, color: (z, i, j) => SUB.river.rcol(z, i, j, A) };
  },
  dOf: (u) => RV.dep(u),
  yAt: (u, d, A) => A.Sx.wy(A.Sx.zbAt(u)) + (0.02 + 0.05 * u) * (1 - clamp(d / RV.dep(u), 0, 1)) + 0.004,
  env(u, d) { const T = RV.T(u) - 0.2 * d; return { T, O: O2S(T) * (1.02 - 0.12 * u - 0.02 * d), L: 100 * (1 - RV.shade(u)) * Math.exp(-(0.25 + 0.06 * RV.turb(u)) * d), zone: RV.reach(u) }; },
  calc(A) {
    const u = clamp(+A.P.px, 0, 100) / 100, fl = !!A.P.flood; let ia = 0;
    if (fl) for (let i = 0; i < 97; i++) { const uu = i / 96; if (uu > 0.35) ia += RV.fpw(uu) * sstep(0.35, 0.6, uu) * 300 / 1e6; }
    const sl = (RV.zt(Math.max(0, u - 0.02)) - RV.zt(Math.min(1, u + 0.02))) / (0.04 * 28.8);
    return { u, ord: 1 + Math.round(6 * u), w: RV.wid(u), D: RV.dep(u), v: RV.vel(u), Q: RV.wid(u) * RV.dep(u) * RV.vel(u) * 0.8, PR: RV.PR(u), cpom: RV.cpom(u), ffg: RV.ffg(u),
      turb: RV.turb(u), shade: RV.shade(u), sl, fl, ia, spawn: ia * 100 * 0.35, sed: ia * 1e6 * 0.004 * 1.4,
      fish: SUB.river.org.filter((q) => q.m && u >= q.u[0] && u <= q.u[1]).map((q) => q.n) };
  },
  b3d(A) {
    const S = A.Sx, g = S.g, G = A.G, R = rx(hash(17, "rivp")), NT = A.LOW ? 150 : 280, h = g.h;
    const jOf = (d) => clamp(h - 1 - d / 300, 0, h - 1), put = (T0r, k, u, d, s, tint = 0) => { const j = jOf(d); T0r.set(k, S.wx(u), S.wy(S.zAt(u, j)), S.wz(j), s, tint); };
    const con = G.trees(NT, { kind: "conifer" }), lar = G.trees(NT >> 1, { kind: "larch" }), pop = G.trees(NT >> 1, { kind: "broad" }), wil = G.trees(NT >> 1, { kind: "shrub" });
    const gr = G.trees(NT >> 1, { kind: "grass" });
    for (let k = 0; k < NT; k++) { const u = Math.pow(R(), 1.4) * 0.6; put(con, k, u, RV.fpw(u) + 300 + R() * 5500, 0.34 + 0.12 * R()); }
    for (let k = 0; k < NT >> 1; k++) { let u = 0.1 + R() * 0.6; put(lar, k, u, RV.fpw(u) + 1500 + R() * 5000, 0.32 + 0.1 * R());
      u = 0.2 + R() * 0.7; put(pop, k, u, 200 + R() * RV.fpw(u) * 0.9, 0.3 + 0.1 * R()); u = 0.1 + R() * 0.85; put(wil, k, u, 100 + R() * Math.min(900, RV.fpw(u)), 0.5 + 0.2 * R());
      u = 0.4 + R() * 0.6; put(gr, k, u, 300 + R() * RV.fpw(u), 1.1, 0.2); }
    const n = g.w, rp = new Float32Array(n * 6), rg = new T.BufferGeometry(), idx = []; rg.setAttribute("position", new T.BufferAttribute(rp, 3));
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } rg.setIndex(idx);
    const rm = new T.Mesh(rg, A.K.own("#2f7fd8", { r: 0.15, op: 0.85 })); rm.renderOrder = 2; A.X.g.add(rm); A.X.tag(rm, "Голын сувгийн ус (өргөн, гүнийг томруулж харуулав)");
    return {
      upd() { const fl = !!A.P.flood;
        for (let i = 0; i < n; i++) { const u = i / (n - 1), x = S.wx(u), yb = S.wy(S.zb[i]), ff = fl && u > 0.35 ? sstep(0.35, 0.6, u) : 0, wv = 0.05 + 0.2 * u + ff * RV.fpw(u) * S.D / ((h - 1) * 300);
          const y = ff > 0 ? Math.max(yb + 0.02 + 0.05 * u, S.wy(RV.zt(u) + 1.6)) : yb + 0.02 + 0.05 * u; rp.set([x, y, S.fz - wv, x, y, S.fz - 0.006], i * 6); }
        rg.attributes.position.needsUpdate = true; rg.computeVertexNormals(); rg.computeBoundingSphere(); },
      dispose() { rg.dispose(); } };
  },
  face(c, W, H, S, A) {
    const n = S.zb.length, u0 = clamp(+A.P.px, 0, 100) / 100;
    faceStd(c, W, H, S, { sea: null, soil: ["#8b7d6b", "#4a4038"],
      strata: () => { c.fillStyle = "#6b6258"; c.fillRect(0, 0, W, H); c.beginPath(); c.moveTo(0, 0); for (let i = 0; i < n; i++) { const u = i / (n - 1); c.lineTo(u * W, S.py(S.zb[i]) + 8 + 70 * u); }
        c.lineTo(W, 0); c.closePath(); c.fillStyle = "#b9a37a"; c.fill(); c.globalAlpha = 0.12; for (let y = 0, k = 0; y < H; y += 24, k++) { c.fillStyle = k % 2 ? "#000" : "#fff"; c.fillRect(0, y, W, 12); }
        c.globalAlpha = 1; },
      top: () => {
        c.beginPath(); for (let i = 0; i < n; i++) { const u = i / (n - 1); c.lineTo(u * W, S.py(S.zb[i])); } for (let i = n - 1; i >= 0; i--) { const u = i / (n - 1); c.lineTo(u * W, S.py(S.zb[i]) - 6 - 26 * u); }
        c.closePath(); c.fillStyle = "rgba(47,127,216,.85)"; c.fill();
        for (const b of [1 / 3, 2 / 3]) { c.strokeStyle = "rgba(255,255,255,.6)"; c.setLineDash([10, 8]); c.lineWidth = 3; c.beginPath(); c.moveTo(b * W, 0); c.lineTo(b * W, H); c.stroke(); c.setLineDash([]); }
        ["Дээд урсгал", "Дунд урсгал", "Доод урсгал"].forEach((t, q) => T0(c, t, (q + 0.5) / 3 * W, H - 30, 34, "#f8fafc", { a: "center", w: 800, halo: "rgba(0,0,0,.45)", hw: 6 }));
        const x = u0 * W, y = S.py(S.zbAt(u0)); c.strokeStyle = "#facc15"; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y - 40); c.lineTo(x, H); c.stroke();
        T0(c, "Станц", x + (u0 > 0.85 ? -10 : 10), y + 40, 30, "#fde047", { a: u0 > 0.85 ? "right" : "left", w: 800, halo: "rgba(0,0,0,.5)", hw: 6 }); } });
  },
  panel(c, x, y, w, h, A) {
    const C = A.C, U = A.st.s.sta, xs = Array.from({ length: 41 }, (_, k) => k / 40); let yy = panel(c, x, y, w, 300, { t: "Голын үргэлжилсэн байдал (эх → адаг)", s: 19 });
    plot(c, x + 4, yy - 6, w - 8, 300 - (yy - y), [{ pts: xs.map((u) => [u * 100, RV.PR(u)]), c: "#16a34a", n: "P/R" }, { pts: xs.map((u) => [u * 100, RV.cpom(u) * 3]), c: "#a16207", n: "CPOM хувь ×3" },
      { pts: U.map((u) => [u * 100, RV.PR(u)]), c: "#0f172a", line: false, dots: 6, n: "бүртгэсэн станц" }], { xr: [0, 100], yr: [0, 3], s: 14, xl: "Эхнээс, %",
      lines: [{ y: 1, c: "#64748b", n: "P/R = 1" }, { x: C.u * 100, c: "#f59e0b" }] });
    yy = panel(c, x, y + 308, w, 118, { t: `Тэжээллэгийн бүлэг · ${RV.reach(C.u)}`, s: 18 }); let bx = x + 14; const bw = w - 28;
    C.ffg.forEach((v, q) => { const ww = bw * v / 100; c.fillStyle = FFG[q][1]; c.fillRect(bx, yy, ww, 30); if (ww > 60) T0(c, `${nf(v, 0)}%`, bx + ww / 2, yy + 15, 15, "#fff", { a: "center", w: 800 }); bx += ww; });
    FFG.forEach((f, q) => { c.fillStyle = f[1]; c.fillRect(x + 14 + q * (bw / 4), yy + 44, 14, 14); T0(c, f[0], x + 34 + q * (bw / 4), yy + 51, 14, "#334155", { w: 700, max: bw / 4 - 24 }); });
    yy = panel(c, x, y + 434, w, h - 434, { t: "Загасны тархалт", s: 18, sub: C.fl ? `үер: ${nf(C.ia, 1)} км² татам` : "" });
    const fl = SUB.river.org.filter((q) => q.m), rh = (h - 434 - (yy - y - 434) - 8) / fl.length;
    fl.forEach((q, k) => { const y2 = yy + k * rh; T0(c, q.n, x + 14, y2 + rh / 2, 14, "#0f172a", { w: 700, max: 90 }); const xa = x + 110, xw = w - 124; c.fillStyle = "#e2e8f0"; c.fillRect(xa, y2 + rh * 0.25,
      xw, rh * 0.5);
      c.fillStyle = q.col; c.fillRect(xa + xw * q.u[0], y2 + rh * 0.25, xw * (q.u[1] - q.u[0]), rh * 0.5); });
    c.strokeStyle = "#f59e0b"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 110 + (w - 124) * C.u, yy); c.lineTo(x + 110 + (w - 124) * C.u, y + h - 8); c.stroke();
  },
  reads: (A) => [["Голын эрэмбэ", String(A.C.ord)], ["Өргөн / гүн", `${nf(A.C.w, 0)} / ${nf(A.C.D, 1)}`, "м"], ["Урсгалын хурд", nf(A.C.v, 2), "м/с"], ["P/R", nf(A.C.PR, 2)],
    ["Загас", A.C.fish.length ? A.C.fish.join(", ") : "—"]],
  rowx: (A) => `${Math.round(+A.P.px)} %${A.P.flood ? " · үер" : ""}`, rx: (A) => (A.P.flood ? 1 : 0),
  onRec(A) { const u = clamp(+A.P.px, 0, 100) / 100, L = A.st.s.sta; if (!L.some((q) => Math.abs(q - u) < 0.03)) { L.push(+u.toFixed(3)); if (L.length > 20) L.shift(); }
    if (A.P.flood) { A.st.s.fl = 1; A.X.step(3); } if (L.some((q) => q < 1 / 3) && L.some((q) => q >= 1 / 3 && q < 2 / 3) && L.some((q) => q >= 2 / 3)) A.X.step(2); },
  onP(k, A) { if (k === "flood" || k === "*") A.Sx.T.recolor((z, i, j) => SUB.river.rcol(z, i, j, A)); },
  crit(A) { const L = A.st.s.sta, a = L.some((q) => q < 1 / 3), b = L.some((q) => q >= 1 / 3 && q < 2 / 3), cc = L.some((q) => q >= 2 / 3);
    const pr = L.length ? [...L].sort((p, q) => p - q).map((u) => `${Math.round(u * 100)} %: P/R ${nf(RV.PR(u), 1)}, T ${nf(RV.T(u), 0)} °C`).join("; ") : "";
    return [[a && b && cc, 25, `Дээд, дунд, доод урсгалд хэмжсэн (25)${pr ? " — " + pr : ""}`], [!!A.st.s.fl, 20, "Хаврын үерийн үед хэмжилт бүртгэж татмын үерлэлтийг үнэлсэн (20)"]]; },
  sum: () => "Лавлах: эхэнд P/R &lt; 1 (бутлагч), дунд урсгалд P/R &gt; 1 (хусагч), адагт P/R &lt; 1 (цуглуулагч) — Ваннот (1980).",
  loadS: (s) => ({ sta: arr(s.sta, 20).map((v) => num(v, 0, 1, 0)), fl: s.fl ? 1 : 0 }),
};

/* ---------- lake — нуур: давхаргажилт, гэрэл, фосфор (Карлсон 1977, Диллон–Риглер 1974) ---------- */
const SEAS = [["sum", "Зун (давхаргажсан)"], ["spr", "Хавар/намар (холилдоно)"], ["win", "Өвөл (мөсөн бүрхүүл)"]], SK3 = SEAS.map((s) => s[0]);
const chlOf = (tp) => Math.pow(10, 1.449 * Math.log10(tp) - 1.136);
const LK = (P) => { const TP = clamp(+P.tp, 1, 500), chl = chlOf(TP), tc = 9.81 * Math.log(chl) + 30.6, sd = Math.exp((60 - tc) / 14.41), tt = 14.42 * Math.log(TP) + 4.15;
  const tsi = (2 * tc + tt) / 3, k = 1.7 / sd, ss = oneOf(P.season, SK3, "sum");
  return { TP, chl, sd, k, zeu: 4.6 / k, tsiC: tc, tsiP: tt, tsi, ss, zth: 8, hf: clamp(1 - (TP - 8) / 55, 0, 1), cls: tsi < 40 ? "Олиготроф" : tsi < 50 ? "Мезотроф" : tsi < 70 ? "Эвтроф" : "Гиперэвтроф" }; };
SUB.lake = {
  n: "Нуур", title: "Нуурын экосистем: давхаргажилт, гэрэл ба шим тэжээлийн хязгаарлалт, эвтрофикаци",
  goal: "Нуурын 3D зүсэлтэд <b>эрэг орчмын (литораль), задгай усны (пелагиаль), ёроолын (профундаль, бентос)</b> бүсийг ялгаж, датчикаар гүнээр T, O₂, гэрлийг хэмжин " +
    "<b>давхаргажилт</b> (эпилимнион, термоклин, гиполимнион)-ыг тогтоох; фосфорын ачааллыг өөрчилж фитопланктон, тунгалаг (Секки диск), <b>Карлсоны трофик индекс</b>, гиполимнионы " +
    "O₂ хомсдол хэрхэн өөрчлөгдөхийг хэмжих; гэрэл эсвэл фосфор аль нь хязгаарлагч болохыг тодорхойлох.",
  kit: ["Нуурын 3D зүсэлт (2.6 × 1.6 км, гүн 38 м)", "Олон үзүүлэлтийн датчик (T, O₂, гэрэл)", "Секки диск (Ø 20 см)", "Фосфорын шинжилгээ (TP)", "Индикатор зүйлийн карт"],
  theory: "<b>Давхаргажилт:</b> зун дулаан, хөнгөн эпилимнион хүйтэн (≈ 4–6 °C) гиполимнионы дээр тогтож, термоклин холилдохыг хаана; хавар, намар бүх ус холилдоно; өвөл мөсөн " +
    "дор 0 → 4 °C (урвуу давхаргажилт).<br><b>Карлсон (1977):</b> TSI(SD) = 60 − 14.41·ln SD, TSI(Chl) = 9.81·ln Chl + 30.6, TSI(TP) = 14.42·ln TP + 4.15; &lt; 40 олиготроф, " +
    "40–50 мезотроф, 50–70 эвтроф, &gt; 70 гиперэвтроф. <b>Диллон–Риглер (1974):</b> log Chl = 1.449·log TP − 1.136 (мкг/л).<br>" +
    "<b>Гэрэл:</b> I(z) = I₀·e<sup>−kz</sup>, k ≈ 1.7/SD (Пул–Аткинс); гэрэлт бүс (1 %) ≈ 2.7·SD. Гэрэлт бүс холилдох давхаргаас нимгэн бол замаг <b>гэрлээр</b>, эс бөгөөс " +
    "<b>фосфороор</b> хязгаарлагдана.<br><b>Эвтрофикаци:</b> P ↑ → замаг ↑ → үхсэн замаг ёроолд задарч гиполимнионы O₂-ийг дуусгана → загас (хадран) үхэх, P ёроолоос дахин ялгарна.",
  safety: "Завиар ажиллахдаа аврах хантааз заавал; салхитай үед нуурын голд бүү гар. Цэнхэр ногоон замаг цэцэглэсэн усанд бүү сэл, бүү уу (хорт бодис). " +
    "Өвөл мөсний зузаан ≥ 15 см эсэхийг өрөмдөж шалга.",
  steps: ["Улирал ба фосфорын ачааллыг өөрчилж зүсэлт, самбарыг ажиглана.", "Нуурын гүн хэсэгт датчикийг 5-аас доошгүй гүнд буулгаж «Хэмжилт бүртгэх».",
    "Эрэг орчмын (литораль) бүсэд хэмжинэ.", "«Секки диск»-ийг TP бага (TSI < 40) ба их (TSI > 50) үед буулгаж; зун гиполимнионы O₂-ийг хоёр төлөвт хэмжинэ.",
    "«Шинэ зүйл таних» — шинж тэмдгээр нь зүйлийг таньж «Хариулт шалгах» (≥ 2 зөв).", "«Дүгнэлт» — оноо ба харьцуулалт."],
  xcol: "TP, улирал", zmax: 38, zstep: 0.5, px0: 50, pz0: 2, npp: 250, eff: 0.1, unit: "г/м²·жил",
  lv: [[1, "Фитопланктон, усны ургамал", "диатом, цэнхэр ногоон замаг"], [2, "Зоопланктон", "дафни, сэлүүрт хавч"], [3, "Планктон идэштэн загас", "алгана, хадран"], [4, "Махчин загас", "цурхай"]],
  chain: ["Фитопланктон", "Дафни (зоопланктон)", "Алгана", "Цурхай"],
  params: [{ k: "tp", n: "Нийт фосфор (P ачаалал)", u: "мкг/л", min: 5, max: 150, step: 5, v: 10 }, { k: "season", n: "Улирал", opts: SEAS, v: "sum" }],
  acts: [{ k: "sec", n: "Секки диск буулгах", icon: "eye" }],
  org: [
    { k: "cyano", n: "Цэнхэр ногоон замаг", lvl: 1, ic: "plank", col: "#0d9488", clue: "Гадаргад хөвж «цэцэглэлт» үүсгэнэ, зарим нь хорт бодис ялгаруулна; агаарын азотыг шингээж чадна.",
      ind: "Эвтрофикац — P ихтэй, дулаан, тогтуу усны индикатор" },
    { k: "daphnia", n: "Дафни (усны бүүрэг)", lvl: 2, ic: "insect", col: "#f59e0b", clue: "1–3 мм, тунгалаг хясаатай; салаа эвэрээрээ «үсэрч» сэлэн замаг шүүнэ.",
      ind: "Зоопланктон — замгийг хянадаг гол бэлчээрлэгч" },
    { k: "perch", n: "Алгана", lvl: 3, m: "fish", col: "#65a30d", cnt: 12, d: [1, 9], u: [0.1, 0.9], s: 0.13, swim: 1,
      clue: "Ногоовтор нуруунд 5–7 хар судал, улаан сэрвээ, нурууны сэрвээндээ өргөстэй; сүргээрээ хооллоно.", ind: "Дулаан, O₂ дунд зэрэг усыг тэсвэрлэнэ" },
    { k: "pike", n: "Цурхай", lvl: 4, m: "fish", col: "#4d7c0f", cnt: 3, d: [0.5, 4], u: [0.05, 0.95], s: 0.22, swim: 1,
      clue: "Урт хавтгай хамар, сэрвээ нь ар тийш; эргийн ургамлын дунд отож барина.", ind: "Ургамалжилт сайтай литораль" },
    { k: "hadran", n: "Хадран", lvl: 3, m: "fish", col: "#64748b", cnt: 6, d: [10, 30], u: [0.25, 0.75], s: 0.12, swim: 1,
      clue: "Том далбаа мэт нурууны сэрвээтэй; хүйтэн, тунгалаг, O₂ ихтэй усанд.", ind: "Хүйтэн, O₂ ихтэй гиполимнион — олиготроф нуурын индикатор" },
    { k: "chiron", n: "Хироном авгалдай (улаан)", lvl: 2, ic: "insect", col: "#dc2626", clue: "Цусандаа гемоглобинтой тул улаан; ёроолын лаглагт хоолой барьж, бага O₂-д амьдарна.",
      ind: "Ёроолын O₂ хомс, эвтроф нуурын индикатор" },
    { k: "reed", n: "Зэгс", lvl: 1, ic: "plant", col: "#65a30d", clue: "Эргийн гүехэн (0–1.5 м) усанд өтгөн шугуй; давалгаа намдааж, загасны үржлийн газар болно.",
      ind: "Эрэг орчмын бүс (литораль)" },
  ],
  init: () => ({ sec: [] }),
  dem() {
    const n = 65, h = 41, g = grid(n, h, 0, 40), N = noise(hash(17, "lake"));
    for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const u = i / (n - 1), v = j / (h - 1), r = Math.hypot((u - 0.5) / 0.43, (1 - v) / 0.8) + 0.05 * N.fbm(u * 3, v * 3, { oct: 3 }) * (1 - v * 0.6);
      g.a[j * n + i] = r < 1 ? -38 * Math.pow(1 - r * r, 1.2) : 2 + 55 * Math.pow(r - 1, 1.2) + 6 * N.fbm(u * 5, v * 5, { oct: 3 }); }
    return { g, sea: 0, vS: 0.034, lift: 0.4, color: (z) => (z < 3 ? [200, 186, 138] : z < 22 ? [126, 164, 84] : [92, 124, 66]) };
  },
  env(u, d, A) {
    const s = LK(A.P), b = Math.max(0.1, A.dOf(u)); let T, O, L = 100 * Math.exp(-s.k * d);
    if (s.ss === "sum") { const w = sig(-(d - s.zth) / 1.1); T = 5.5 + 14.5 * w; const Oe = O2S(T) * (1 + 0.25 * clamp((s.tsi - 40) / 30, 0, 1)), Oh = O2S(T) * s.hf * (1 - 0.25 * clamp(d / b, 0, 1));
      O = Oe * w + Oh * (1 - w); }
    else if (s.ss === "spr") { T = 6.5 - 0.02 * d; O = O2S(T) * 0.97; }
    else { T = 0.3 + 3.7 * (1 - Math.exp(-d / 5)); O = O2S(T) * 0.95 * (1 - (1 - clamp(1 - (s.TP - 8) / 90, 0.15, 1)) * clamp(d / 30, 0, 1)); L *= 0.25; }
    const zone = b <= Math.min(s.zeu, 6) ? "Эрэг орчмын (литораль)" : b - d < 1 ? "Ёроол (профундаль, бентос)" : d < s.zeu ? "Задгай ус — гэрэлт (пелагиаль)" : "Задгай ус — гүн (афотик)";
    return { T, O, L, zone };
  },
  calc(A) {
    const s = LK(A.P), g = A.Sx.g, lm = Math.min(s.zeu, 6); let za = Infinity, lit = 0, wet = 0, vol = 0, anx = 0;
    for (let d = 0; d <= 38; d += 0.5) if (SUB.lake.env(0.5, d, A).O < 2) { za = d; break; }
    for (let k = 0; k < g.a.length; k++) { const dc = -g.a[k]; if (dc <= 0) continue; wet++; if (dc < lm) lit++; vol += dc; anx += Math.max(0, dc - za); }
    return Object.assign(s, { lit: lit / Math.max(1, wet) * 100, anx: anx / Math.max(1e-9, vol) * 100, za, O25: SUB.lake.env(0.5, 25, A).O,
      lim: s.ss === "win" ? "гэрэл (мөс, цас)" : s.ss === "sum" && s.zeu < s.zth ? "гэрэл (замаг өөрөө сүүдэрлэнэ)" : "фосфор (P)" });
  },
  b3d(A) {
    const S = A.Sx, g = S.g, G = A.G, R = rx(hash(17, "lakep")), NP = A.LOW ? 180 : 320, mac = G.trees(NP, { kind: "grass" }), tr = G.trees(A.LOW ? 60 : 120, { kind: "conifer" }), pos = [];
    for (let t = 0; pos.length < NP && t < 8000; t++) { const u = R(), j = R() * (g.h - 1), z = S.zAt(u, j); if (z < 0 && z > -6.5) pos.push([u, j, z, R()]); }
    for (let k = 0; k < tr.count; k++) for (let t = 0; t < 30; t++) { const u = R(), j = R() * (g.h - 1), z = S.zAt(u, j); if (z > 6) { tr.set(k, S.wx(u), S.wy(z), S.wz(j), 0.32 + 0.14 * R()); break; } }
    const ice = A.X.add(A.X.box(S.W, 0.03, S.D, "#e0f2fe", { op: 0.7, r: 0.25 }), S.at[0], S.wy(0) - 0.005, S.at[2]); A.X.tag(ice, "Мөсөн бүрхүүл");
    const sec = A.K.sculpt("gaqu-secchi", MOD.secchi); sec.visible = false; A.X.g.add(sec); A.X.tag(sec, "Секки диск — харагдахаа больсон гүн = тунгалаг");
    return {
      upd(C) { const lm = Math.min(C.zeu, 6); pos.forEach(([u, j, z, r], k) => { const d = -z; if (d < lm) mac.set(k, S.wx(u), S.wy(z), S.wz(j), d < 1.2 ? 1.3 + 0.5 * r : 0.8 + 0.4 * r, d < 1.2 ? 0.1 : -0.6);
        else mac.hide(k); }); ice.visible = C.ss === "win"; },
      secchi(sd, u) { sec.visible = true; sec.position.set(S.wx(u) + 0.22, A.yAt(u, Math.min(sd, A.dOf(u))), S.fz - 0.3); } };
  },
  okAt: (q, u, d, A) => (q.k === "hadran" ? A.env(u, d).O > 5 : q.k === "perch" ? A.env(u, d).O > 3 : true),
  plank(A) { const C = A.C; return [{ f: clamp(0.12 + 0.13 * Math.log(C.chl), 0.06, 0.8), d: [0, Math.min(C.zeu * 1.2, C.ss === "sum" ? 9 : 30)], u: [0.05, 0.95], col: C.tsi > 55 ? "#0d9488" : "#22c55e" },
    { f: 0.12, d: [0, 14], u: [0.05, 0.95], col: "#fde68a" }]; },
  face(c, W, H, S, A) {
    const C = A.C, gr = mixc("#5fb4e6", "#3f9a4a", clamp((C.tsi - 35) / 40, 0, 1));
    faceStd(c, W, H, S, { sea: 0, stops: [[0, gr + "66"], [0.35, "rgba(30,80,140,.55)"], [1, "rgba(10,25,60,.8)"]],
      water: (c2, W2, H2, ys) => {
        if (C.ss === "sum") { c2.fillStyle = "rgba(124,58,237,.16)"; c2.fillRect(0, S.py(-6.5), W2, S.py(-10) - S.py(-6.5));
          if (C.za < 38) { c2.fillStyle = "rgba(185,28,28,.28)"; c2.fillRect(0, S.py(-C.za), W2, H2); hline(c2, W2, S.py(-C.za), "#fca5a5", "O₂ < 2 мг/л", { x: W2 * 0.5, a: "center", s: 28 }); }
          T0(c2, "Эпилимнион", W2 * 0.5, S.py(-3), 30, "#f8fafc", { a: "center", w: 800, halo: "rgba(0,0,0,.4)", hw: 6 });
          T0(c2, "Термоклин", W2 * 0.5, S.py(-8.2), 28, "#ede9fe", { a: "center", w: 800, halo: "rgba(0,0,0,.4)", hw: 6 });
          T0(c2, "Гиполимнион", W2 * 0.5, S.py(-17), 30, "#e0f2fe", { a: "center", w: 800, halo: "rgba(0,0,0,.4)", hw: 6 }); }
        hline(c2, W2, S.py(-Math.min(C.zeu, 37)), "#fde047", `Гэрэлт бүс ${nf(C.zeu, 1)} м (1 %)`, { x: W2 * 0.82, s: 26 });
        T0(c2, "Литораль", W2 * 0.09, ys + 26, 26, "#dcfce7", { a: "center", w: 800, halo: "rgba(0,0,0,.4)", hw: 5 });
        T0(c2, "Литораль", W2 * 0.91, ys + 26, 26, "#dcfce7", { a: "center", w: 800, halo: "rgba(0,0,0,.4)", hw: 5 });
        if (C.ss === "win") { c2.fillStyle = "rgba(240,249,255,.85)"; c2.fillRect(0, ys, W2, 16); } } });
  },
  panel(c, x, y, w, h, A) {
    const C = A.C; let yy = panel(c, x, y, w, 196, { t: "Трофик төлөв (Карлсоны индекс)", s: 19, sub: C.cls }); const gx = x + 16, gw = w - 32;
    [[0, 40, "#38bdf8"], [40, 50, "#4ade80"], [50, 70, "#facc15"], [70, 100, "#ef4444"]].forEach(([a, b, col]) => { c.fillStyle = col; c.fillRect(gx + gw * a / 100, yy, gw * (b - a) / 100, 26); });
    ["олиго", "мезо", "эвтроф", "гипер"].forEach((t, q) => T0(c, t, gx + gw * [20, 45, 60, 85][q] / 100, yy + 13, 14, "#0f172a", { a: "center", w: 800 }));
    const tx0 = gx + gw * clamp(C.tsi, 0, 100) / 100; c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(tx0, yy + 29); c.lineTo(tx0 - 9, yy + 43); c.lineTo(tx0 + 9, yy + 43); c.fill();
    [[`TSI ${nf(C.tsi, 0)} · TP ${nf(C.TP, 0)} · Chl ${nf(C.chl, 1)} мкг/л · SD ${nf(C.sd, 1)} м`, "#0f172a"], [`Гэрэлт бүс ${nf(C.zeu, 1)} м · хязгаарлагч: ${C.lim}`, "#1e3a8a"],
      [`O₂ (25 м): ${nf(C.O25, 1)} мг/л · O₂ < 2 эзлэхүүн: ${nf(C.anx, 0)} %`, C.O25 < 2 ? "#b91c1c" : "#15803d"]].forEach(([t, col], q) => T0(c, t, x + 14, yy + 62 + q * 27, 16, col, { w: 700, max: w - 28 }));
    const xs = Array.from({ length: 30 }, (_, k) => 5 * Math.pow(30, k / 29)), L = A.st.s.sec;
    plot(c, x, y + 204, w, h - 204, [{ pts: xs.map((p) => [p, chlOf(p)]), c: "#16a34a", n: "Chl (Диллон–Риглер)" }, { pts: L.map((r) => [r[0], chlOf(r[0])]), c: "#0f172a", line: false, dots: 6, n: "Секки хэмжсэн" }],
      { logx: true, logy: true, xr: [5, 150], yr: [0.5, 200], s: 14, xl: "Нийт фосфор TP, мкг/л", yl: "Chl, мкг/л", lines: [{ x: C.TP, c: "#f59e0b" }] });
  },
  plines: (A) => [[A.C.zeu, "1 % гэрэл", "#d97706"], ...(A.C.ss === "sum" ? [[8, "термоклин", "#7c3aed"]] : [])],
  reads: (A) => [["Трофик индекс (TSI)", nf(A.C.tsi, 0)], ["Трофик төлөв", A.C.cls], ["Секки (тооцоо)", nf(A.C.sd, 1), "м"], ["Хлорофилл", nf(A.C.chl, 1), "мкг/л"]],
  rowx: (A) => `${nf(+A.P.tp, 0)} · ${(SEAS.find((s) => s[0] === A.P.season) || SEAS[0])[1].split(" ")[0]}`, rx: (A) => SK3.indexOf(oneOf(A.P.season, SK3, "sum")) * 1000 + +A.P.tp,
  act(k, A) { if (k !== "sec") return; const C = A.C, u = clamp(+A.P.px, 0, 100) / 100, b = A.dOf(u); if (!(b > 0.5)) { A.X.note("Секки дискийг усан дээр буулгана уу", true); return; }
    const R = rx(hash(A.st.seed, "sec", A.st.s.sec.length)), sd = Math.min(b, C.sd * (0.95 + 0.1 * R()) * (C.ss === "win" ? 0.85 : 1)), ts = 60 - 14.41 * Math.log(sd);
    A.st.s.sec.push([C.TP, +sd.toFixed(2), +ts.toFixed(1), SK3.indexOf(C.ss)]); if (A.st.s.sec.length > 16) A.st.s.sec.shift(); A.ext?.secchi?.(sd, u);
    A.X.row([Math.round(+A.P.px), nf(sd, 2), "Секки диск", "—", "—", "—", `TSI(SD) ${nf(ts, 0)}`]); A.X.note(`Секки диск ${nf(sd, 2)} м-т харагдахаа болив → TSI(SD) = ${nf(ts, 0)}`);
    if (A.st.s.sec.some((r) => r[2] < 40) && A.st.s.sec.some((r) => r[2] > 50)) A.X.step(3); },
  crit(A) {
    const L = A.st.s.sec, lo = L.find((r) => r[2] < 40), hi = L.find((r) => r[2] > 50), sum = A.st.rec.filter((r) => r[5] < 1000 && r[1] > 12);
    const an = sum.find((r) => r[3] < 2), ox = sum.find((r) => r[3] > 6);
    return [[!!lo && !!hi, 25, "Секки дискийг олиготроф (TSI < 40) ба эвтроф (TSI > 50) үед хэмжсэн (25)" + (lo && hi ? ` — TP ${nf(lo[0], 0)}: SD ${nf(lo[1], 1)} м; TP ${nf(hi[0], 0)}: SD ${nf(hi[1], 1)} м` : "")],
      [!!an && !!ox, 20, "Зун гиполимнионд (> 12 м) O₂-ийг хоёр төлөвт хэмжсэн: ханасан (> 6) ба хомс (< 2 мг/л) (20)" +
        (an && ox ? ` — TP ${nf(ox[5] % 1000, 0)}: ${nf(ox[3], 1)}; TP ${nf(an[5] % 1000, 0)}: ${nf(an[3], 1)} мг/л` : "")]];
  },
  sum: (A) => `Лавлах: TP 10 мкг/л → Chl ≈ 2.1, SD ≈ 4.6 м (олиготроф); TP 100 → Chl ≈ 57, SD ≈ 0.5 м (гиперэвтроф). Одоо: ${A.C.cls}.`,
  loadS: (s) => ({ sec: arr(s.sec, 16).filter(Array.isArray).map((r) => [num(r[0], 1, 500, 10), num(r[1], 0, 40, 1), num(r[2], 0, 120, 40), Math.round(num(r[3], 0, 2, 0))]) }),
};

/* ---------- ocean — далай: босоо бүс, апвеллинг, Райтерийн гинж, Шеферийн агнуур ---------- */
const OCP = [[0, 60], [0.05, 2], [0.06, -12], [0.33, -180], [0.42, -1500], [0.5, -3000], [0.62, -3900], [1, -4200]];
const ozd = (z) => (z >= 0 ? z * 4 : -4200 * Math.sqrt(-z / 4200));
const OC = (P) => { const up = clamp(+P.up, 0, 100) / 100, F = clamp(+P.F, 0, 100) / 100, PP = 50 * Math.pow(6, up), n = 5 - 3.5 * up, eff = 0.1 + 0.1 * up, r = 0.5, B = [1], Y = [0];
  let b = 1; for (let t = 1; t <= 50; t++) { let y = 0; for (let s = 0; s < 10; s++) { const hv = F * b * 0.1; b = Math.max(0, b + r * b * (1 - b) * 0.1 - hv); y += hv; } B.push(b); Y.push(y); }
  return { up, F, PP, n, eff, FP: PP * Math.pow(eff, n), k: 0.04 + 0.08 * up, B, Y, B50: B[50], Y50: Y[50], msy: r / 4, Fmsy: r / 2, r }; };
SUB.ocean = {
  n: "Далай", title: "Далайн экосистем: гэрэлт, бүрэнхий, харанхуй бүс, апвеллинг, хэт агнуур",
  goal: "Эргээс задгай далай хүртэлх 240 км-ийн 3D зүсэлтэд (эх газрын тавиур → налуу → гүний тал) датчикийг 4 000 м хүртэл буулгаж <b>гэрэлт (эпипелаг), бүрэнхий (мезопелаг), " +
    "харанхуй (батипелаг)</b> бүсийн T, O₂, гэрлийг хэмжих; <b>апвеллинг</b>-ийн эрчмийг өөрчилж анхдагч бүтээмж ба загасны бүтээмжийг <b>Райтерийн</b> аргаар (трофик шат, үр ашиг) " +
    "тооцох; <b>Шеферийн</b> загвараар агнуурын эрчим тогтвортой эсвэл хэт агнуур болохыг 50 жилээр загварчлах.",
  kit: ["Далайн 3D зүсэлт (240 км, гүн 4.2 км, гүний масштаб √)", "CTD-датчик (T, O₂, гэрэл)", "Планктоны тор", "Загас агнуурын хөлөг (загвар)", "Индикатор зүйлийн карт"],
  theory: "<b>Босоо бүс:</b> эпипелаг 0–200 м (фотосинтез), мезопелаг 200–1000 м (бүрэнхий, O₂-ийн доод бүс ≈ 500–900 м), батипелаг 1000–4000 м (гэрэлгүй, 2–4 °C), абиссаль &gt; 4000 м. " +
    "Гэрэл I = I₀·e<sup>−kz</sup> (задгай далайд k ≈ 0.04 /м → 1 % ≈ 115 м). Далайн усны O₂-ийн ханалт цэвэр уснаас ≈ 19 % бага (35 ‰).<br>" +
    "<b>Апвеллинг:</b> эргийн дагуух салхи (Экманы шилжилт) гадаргын усыг задгай тийш түлхэж, шим тэжээлтэй хүйтэн гүний ус дээш гарна → фитопланктон олширно.<br>" +
    "<b>Райтер (1969):</b> загасны бүтээмж = PP·E<sup>n</sup>: задгай далай PP ≈ 50 гC/м²·жил, n ≈ 5, E ≈ 10 %; эргийн бүс 100, n 3, 15 %; апвеллинг 300, n 1.5, 20 % — " +
    "далайн 0.1 % талбай загасны ≈ 50 %-ийг өгнө.<br><b>Шефер:</b> dB/dt = rB(1 − B/K) − F·B; хамгийн их тогтвортой гарц MSY = rK/4, F<sub>MSY</sub> = r/2 (энд r = 0.5 /жил — сургалтын).",
  safety: "Хөлөг дээр аврах хантааз, далайн өвчний эм; CTD-г буулгахдаа троссоос хол зогс. Далайн хөхтөнд 100 м-ээс ойртохгүй. Агнуурын квот, хамгаалалттай зүйлийн дүрмийг мөрдөнө.",
  steps: ["Апвеллингийн эрчмийг өөрчилж зүсэлт (планктон, сум), самбарыг ажиглана.", "Задгай далайд датчикийг 5-аас доошгүй гүнд (0–4000 м) буулгаж «Хэмжилт бүртгэх».",
    "Эх газрын тавиур дээр (неритик бүс) хэмжинэ.", "Апвеллинг ≤ 20 % ба ≥ 70 %-д бүртгэж, «Агнуурын загвар»-ыг F ≤ 25 % ба F ≥ 45 %-д ажиллуулна.",
    "«Шинэ зүйл таних» — шинж тэмдгээр нь зүйлийг таньж «Хариулт шалгах» (≥ 2 зөв).", "«Дүгнэлт» — оноо ба харьцуулалт."],
  xcol: "Апвеллинг, F", zmax: 4000, zstep: 10, px0: 75, pz0: 50, sq: 1, npp: 125, unit: "гC/м²·жил", tmax: 30,
  lv: [[1, "Фитопланктон", "диатом"], [2, "Зоопланктон", "сэлүүрт хавч, крилл"], [3, "Планктон идэштэн", "хамсаа, халим"], [4, "Махчин I", "туна"], [5, "Махчин II", "акул, далайн гахай"]],
  chain: ["Диатом (фитопланктон)", "Сэлүүрт хавч", "Хамсаа", "Туна", "Акул"],
  e1: (A) => A.C.PP, effs: (A) => [A.C.eff], trTxt: (A) => `Райтер: PP ${nf(A.C.PP, 0)} гC/м²·жил, шат n = ${nf(A.C.n, 1)}, үр ашиг ${nf(A.C.eff * 100, 0)} % → загас ${nf(A.C.FP, A.C.FP < 1 ? 3 : 1)} гC/м²·жил.`,
  params: [{ k: "up", n: "Апвеллингийн эрчим", u: "%", min: 0, max: 100, step: 5, v: 20 }, { k: "F", n: "Агнуурын эрчим F (нөөцийн хувь/жил)", u: "%", min: 0, max: 60, step: 5, v: 20 }],
  acts: [{ k: "fish", n: "Агнуурын загвар (50 жил)", icon: "play" }],
  org: [
    { k: "diatom", n: "Диатом (цахиурт замаг)", lvl: 1, ic: "plank", col: "#16a34a", clue: "Цахиурт хоёр хавхлагат бүрхүүлтэй нэг эст замаг; гэрэлт бүсэд, шим тэжээл ихтэй хүйтэн усанд олширно.",
      ind: "Апвеллинг, шим тэжээл ихтэй ус" },
    { k: "copepod", n: "Сэлүүрт хавч (копепод)", lvl: 2, ic: "insect", col: "#f97316", clue: "1–2 мм, урт эвэртэй; замаг шүүж иднэ — далайн хамгийн олон тоотой олон эст амьтан.",
      ind: "Зоопланктон — анхдагч бүтээмжийг загас руу дамжуулна" },
    { k: "anchovy", n: "Хамсаа", lvl: 3, m: "fish", col: "#94a3b8", cnt: 36, d: [5, 90], u: [0.12, 0.7], s: 0.075, swim: 1,
      clue: "Мөнгөлөг жижиг загас, асар том сүргээрээ; планктон шүүж иднэ.", ind: "Апвеллингийн бүсийн гол загас — бүтээмж өндөр" },
    { k: "tuna", n: "Туна", lvl: 4, m: "fish", col: "#1e3a8a", cnt: 5, d: [10, 220], u: [0.3, 1], s: 0.2, swim: 1,
      clue: "Торпед хэлбэр, 70 км/ц хүртэл хурдтай, биеийн дулаанаа хадгална; загас агнана.", ind: "Задгай далайн оройн махчин — хэт агнуурт өртөмтгий" },
    { k: "lantern", n: "Гэрэлт загас", lvl: 3, m: "fish", col: "#38bdf8", cnt: 14, d: [350, 950], u: [0.45, 1], s: 0.075, swim: 1,
      clue: "Биедээ гэрэл ялгаруулах эрхтэнтэй (биолюминесценц); өдөр гүнд, шөнө дээш гарч хооллоно.", ind: "Бүрэнхий бүс (мезопелаг) — өдөр-шөнийн босоо шилжилт" },
    { k: "angler", n: "Загасчин загас", lvl: 4, m: "fish", col: "#292524", cnt: 3, d: [1300, 3200], u: [0.5, 1], s: 0.14, swim: 1,
      clue: "Духан дээрээ гэрэлтэх «өгөөш»-тэй, асар том амтай; харанхуйд отож барина.", ind: "Харанхуй бүс (батипелаг) — хүйтэн, даралт их" },
    { k: "whale", n: "Хөх халим", lvl: 3, m: "whale", col: "#475569", cnt: 1, d: [8, 30], u: [0.45, 0.9], s: 0.3, swim: 1,
      clue: "30 м хүртэл урт; сахал шүүлтүүрээр өдөрт 4 т крилл шүүж иднэ.", ind: "Богино гинж — крилл ихтэй хүйтэн ус" },
  ],
  init: () => ({ ry: [], fish: [] }),
  dem() {
    const n = 97, h = 33, g = grid(n, h, 0, 2500), N = noise(hash(17, "ocean"));
    for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const u = i / (n - 1), v = j / (h - 1), z = pw(OCP, u); g.a[j * n + i] = ozd(z + Math.pow(1 - v, 0.6) * (20 + 0.05 * Math.abs(z)) * N.fbm(u * 8,
      v * 3, { oct: 4 })); }
    return { g, sea: 0, vS: 5.9e-4, lift: 0.35, color: (z) => (z < 12 ? [214, 200, 150] : [118, 150, 84]) };
  },
  zd: (d) => ozd(-d), dOf: (u) => -pw(OCP, u),
  env(u, d, A) {
    const o = OC(A.P), Ts = 25 - 9 * o.up, zml = 50 - 30 * o.up, T = d < zml ? Ts : 2 + (Ts - 2) * Math.exp(-(d - zml) / 420), b = -pw(OCP, u);
    const O = O2S(T) * 0.81 * (1 - (0.5 + 0.3 * o.up) * Math.exp(-(((d - 700) / 380) ** 2))) * (d < 30 ? 1.04 : 1);
    const zone = b < 200 ? (b - d < 5 ? "Тавиурын ёроол (бентос)" : "Тавиурын ус (неритик)") : b - d < 50 ? "Далайн ёроол (бентос)" : d < 200 ? "Гэрэлт бүс (эпипелаг)"
      : d < 1000 ? "Бүрэнхий бүс (мезопелаг)" : "Харанхуй бүс (батипелаг)";
    return { T, O, L: 100 * Math.exp(-o.k * d), zone };
  },
  calc: (A) => { const o = OC(A.P); o.zeu = 4.6 / o.k; return o; },
  b3d(A) {
    const S = A.Sx, boat = A.K.sculpt("gaqu-boat", MOD.boat); boat.scale.setScalar(0.34); A.X.g.add(boat); A.X.tag(boat, "Загас агнуурын хөлөг");
    const z0 = S.fz - 0.5, ar = [0, 1].map(() => A.G.arrow([0, -9, 0], [0, -9, 0.1], "#38bdf8", 0.03)), ek = A.G.arrow([0, -9, 0], [0, -9, 0.1], "#f97316", 0.03);
    return {
      upd(C) { const vis = C.up > 0.12, r = 0.015 + 0.03 * C.up;
        ar.forEach((a, q) => { const z = z0 - q * 0.8; a.set([S.wx(0.48), A.yAt(0.48, 900), z], [S.wx(0.3), A.yAt(0.3, 40), z]); a.g.visible = vis; a.g.scale.set(r / 0.03, 1, r / 0.03); });
        ek.set([S.wx(0.26), A.yAt(0.26, 6), z0 - 0.4], [S.wx(0.58), A.yAt(0.58, 6), z0 - 0.4]); ek.g.visible = vis; boat.visible = C.F > 0; },
      tick(dt, t) { boat.position.set(S.wx(0.36) + 0.3 * Math.sin(t * 0.15), S.wy(0) + 0.01 * Math.sin(t * 1.7), S.fz - 0.9); boat.rotation.z = 0.04 * Math.sin(t * 1.3); } };
  },
  orgF(q, A) { const C = A.C; return q.k === "anchovy" ? clamp(0.25 + 0.75 * C.up, 0, 1) * clamp(C.B50 * 1.4, 0, 1) : q.k === "tuna" ? clamp(C.B50 * 1.6, 0, 1) : 1; },
  plank(A) { const C = A.C; return [{ f: 0.18 + 0.45 * C.up, d: [0, Math.min(C.zeu * 1.2, 160)], u: [0.06, 1], col: "#22c55e" }, { f: 0.12, d: [0, 320], u: [0.06, 1], col: "#fca5a5" },
    { f: 0.08, d: [250, 3500], u: [0.4, 1], col: "#e2e8f0" }]; },
  face(c, W, H, S, A) {
    const C = A.C; faceStd(c, W, H, S, { sea: 0, zmin: ozd(-4200), stops: [[0, mixc("#4fb3e8", "#2f9e6a", C.up * 0.6) + "60"], [0.22, "rgba(20,70,140,.62)"], [0.5, "rgba(10,25,70,.8)"], [1, "rgba(3,6,20,.9)"]],
      water: (c2, W2) => {
        c2.fillStyle = "rgba(220,38,38,.14)"; c2.fillRect(0, S.py(ozd(-500)), W2, S.py(ozd(-950)) - S.py(ozd(-500)));
        hline(c2, W2, S.py(ozd(-200)), "#bae6fd", "200 м — гэрэлт бүсийн хил", { s: 26, x: W2 * 0.44, a: "left" }); hline(c2, W2, S.py(ozd(-1000)), "#c7d2fe", "1000 м — бүрэнхий бүсийн хил", { s: 26,
          x: W2 * 0.44, a: "left" });
        hline(c2, W2, S.py(ozd(-C.zeu)), "#fde047", `1 % гэрэл ${nf(C.zeu, 0)} м`, { s: 24, x: W2 * 0.3, a: "center", dash: [6, 8] });
        T0(c2, "Эпипелаг", W2 * 0.8, S.py(ozd(-90)), 30, "#f0f9ff", { a: "center", w: 800, halo: "rgba(0,0,0,.4)", hw: 6 });
        T0(c2, "Мезопелаг (O₂-ийн доод бүс)", W2 * 0.8, S.py(ozd(-650)), 28, "#fecaca", { a: "center", w: 800, halo: "rgba(0,0,0,.4)", hw: 6 });
        T0(c2, "Батипелаг", W2 * 0.8, S.py(ozd(-2500)), 30, "#e0e7ff", { a: "center", w: 800, halo: "rgba(0,0,0,.4)", hw: 6 });
        T0(c2, "Тавиур", W2 * 0.18, S.py(ozd(-60)), 26, "#dcfce7", { a: "center", w: 800, halo: "rgba(0,0,0,.4)", hw: 5 }); },
      top: () => { for (const d of [100, 500, 2000, 4000]) T0(c, `${d} м`, W - 8, S.py(ozd(-d)), 22, "#e2e8f0", { a: "right", w: 700, halo: "rgba(0,0,0,.6)", hw: 5 });
        T0(c, "гүний масштаб √ (шугаман бус)", 12, H - 22, 22, "#f8fafc", { w: 700, halo: "rgba(0,0,0,.5)", hw: 5 }); } });
  },
  panel(c, x, y, w, h, A) {
    const C = A.C; let yy = panel(c, x, y, w, 236, { t: "Райтерийн хоол тэжээлийн гинж", s: 19, sub: `апвеллинг ${nf(C.up * 100, 0)} %` });
    const rows = [["Анхдагч бүтээмж", C.PP, "#16a34a"], ["Загасны бүтээмж", C.FP, "#2563eb"], ["Задгай далай (лавлах)", 50 * 0.1 ** 5, "#94a3b8"], ["Апвеллинг (лавлах)", 300 * 0.2 ** 1.5, "#94a3b8"]];
    rows.forEach(([t, v, col], q) => { const yb = yy + q * 40, f = clamp((Math.log10(v) + 4) / 7, 0, 1); T0(c, t, x + 14, yb + 14, 15, "#0f172a", { w: 700, max: 170 });
      meter(c, x + 190, yb + 4, w - 300, 20, f, col); T0(c, nf(v, v < 0.01 ? 4 : v < 1 ? 3 : 1), x + w - 14, yb + 14, 15, "#0f172a", { a: "right", w: 800 }); });
    T0(c, `гC/м²·жил (лог хуваарь) · шат n = ${nf(C.n, 1)}, үр ашиг ${nf(C.eff * 100, 0)} %`, x + 14, yy + 168, 14, "#475569", { w: 600, max: w - 28 });
    const ys = Array.from({ length: 51 }, (_, t) => t);
    plot(c, x, y + 244, w, h - 244, [{ pts: ys.map((t) => [t, C.B[t]]), c: "#2563eb", n: "Нөөц B/K" }, { pts: ys.map((t) => [t, C.Y[t] / C.msy]), c: "#ea580c", n: "Гарц / MSY" }],
      { xr: [0, 50], yr: [0, 1.6], s: 14, xl: `Жил (F = ${nf(C.F * 100, 0)} %, F_MSY = ${nf(C.Fmsy * 100, 0)} %)`, lines: [{ y: 0.5, c: "#64748b", n: "B_MSY = K/2" }] });
  },
  plines: (A) => [[A.C.zeu, "1 % гэрэл", "#d97706"], [200, "200 м", "#0ea5e9"], [1000, "1000 м", "#6366f1"]],
  reads: (A) => [["Анхдагч бүтээмж", nf(A.C.PP, 0), "гC/м²·жил"], ["Загасны бүтээмж", nf(A.C.FP, A.C.FP < 1 ? 3 : 1), "гC/м²·жил"], ["Нөөц 50 жилд", nf(A.C.B50 * 100, 0), "% K"]],
  rowx: (A) => `${nf(+A.P.up, 0)} % · F ${nf(+A.P.F, 0)} %`, rx: (A) => +A.P.up,
  onRec(A) { const L = A.st.s.ry, up = +A.P.up, i = L.findIndex((r) => r[0] === up), r = [up, +A.C.FP.toPrecision(4)]; if (i >= 0) L[i] = r; else L.push(r); if (L.length > 12) L.shift();
    if (L.some((q) => q[0] <= 20) && L.some((q) => q[0] >= 70)) A.X.step(3); },
  act(k, A) { if (k !== "fish") return; const C = A.C, L = A.st.s.fish; L.push([Math.round(C.F * 100), +C.B50.toFixed(3), +(C.Y50 / C.msy).toFixed(3)]); if (L.length > 12) L.shift();
    A.X.row(["—", "—", "Агнуур 50 жил", "—", "—", "—", `F ${nf(C.F * 100, 0)} %: B/K ${nf(C.B50, 2)}, гарц ${nf(C.Y50 / C.msy * 100, 0)} % MSY`]);
    A.X.note(C.B50 < 0.2 ? `Хэт агнуур: 50 жилд нөөц ${nf(C.B50 * 100, 0)} % K болж уналаа` : `Тогтвортой: нөөц ${nf(C.B50 * 100, 0)} % K, гарц ${nf(C.Y50 / C.msy * 100, 0)} % MSY`); A.X.step(3); },
  crit(A) { const R = A.st.s.ry, lo = R.find((r) => r[0] <= 20), hi = R.find((r) => r[0] >= 70), F = A.st.s.fish, s1 = F.find((r) => r[0] <= 25 && r[1] >= 0.45), s2 = F.find((r) => r[0] >= 45 && r[1] < 0.2);
    return [[!!lo && !!hi, 25, "Апвеллинг ≤ 20 % ба ≥ 70 %-д загасны бүтээмжийг харьцуулсан (25)" + (lo && hi ? ` — ${nf(lo[1], 3)} → ${nf(hi[1], 1)} гC/м²·жил (≈ ${nf(hi[1] / Math.max(1e-9, lo[1]), 0)} дахин)` : "")],
      [!!s1 && !!s2, 20, "Агнуурыг тогтвортой (F ≤ 25 %, B ≥ 0.45K) ба хэт агнуур (F ≥ 45 %, B < 0.2K) хувилбараар загварчилсан (20)"]]; },
  sum: () => "Лавлах (Райтер 1969): задгай далай 0.0005, апвеллинг ≈ 27 гC/м²·жил загас — ойролцоогоор 50 000 дахин ялгаатай; MSY = rK/4 нь F = r/2-т.",
  loadS: (s) => ({ ry: arr(s.ry, 12).filter(Array.isArray).map((r) => [num(r[0], 0, 100, 0), num(r[1], 0, 1e3, 0)]),
    fish: arr(s.fish, 12).filter(Array.isArray).map((r) => [num(r[0], 0, 100, 0), num(r[1], 0, 1, 0), num(r[2], 0, 10, 0)]) }),
};

/* ---------- reef — шүрэн хад: симбиоз, DHW ба цайралт, сэргэлт ---------- */
const RFP = { fringing: [[0, 2.2], [0.1, 0.2], [0.12, -0.6], [0.4, -1.2], [0.44, -0.3], [0.5, -4], [0.7, -25], [0.85, -45], [1, -60]],
  barrier: [[0, 2], [0.07, 0.1], [0.1, -6], [0.3, -12], [0.44, -10], [0.52, -1.5], [0.55, -0.3], [0.6, -6], [0.78, -30], [1, -60]],
  atoll: [[0, -14], [0.3, -16], [0.38, -6], [0.43, -0.6], [0.46, 1.2], [0.5, -0.4], [0.56, -6], [0.75, -32], [1, -60]] };
const RFZ = { fringing: [[0.1, "Эрэг"], [0.42, "Хадны тавцан"], [0.48, "Хадны орой"], [0.75, "Урд налуу"], [1, "Гүн ус"]],
  barrier: [[0.08, "Эрэг"], [0.5, "Лагун (эргийн нуур)"], [0.57, "Хадны орой"], [0.8, "Урд налуу"], [1, "Гүн ус"]],
  atoll: [[0.4, "Атоллын лагун"], [0.52, "Хадны орой, мото арал"], [0.78, "Урд налуу"], [1, "Гүн ус"]] };
const RTY = [["fringing", "Эргийн (fringing) хад"], ["barrier", "Саадын (barrier) хад"], ["atoll", "Атолл"]], RTK = RTY.map((r) => r[0]);
const RCp = (d) => clamp((100 * Math.exp(-0.065 * d) - 8) / 30, 0, 1) * (d < 0.3 ? 0.15 : 1);
const RF = (P) => { const dT = clamp(+P.dT, 0, 5), wk = clamp(+P.wk, 0, 20), dhw = dT >= 1 ? dT * wk : 0, fq = clamp(+P.freq || 0, 0, 30);
  return { dT, wk, dhw, fq, ty: oneOf(P.rtype, RTK, "fringing"), lvl: dhw >= 8 ? "Түвшин 2 (их цайралт, үхэл)" : dhw >= 4 ? "Түвшин 1 (мэдэгдэхүйц цайралт)" : dT > 0 ? "Анхааруулга" : "Хэвийн",
    bl: (d) => (dhw > 0 ? sig((dhw - 4) / 1.2) * (1 - 0.45 * clamp(d / 30, 0, 1)) : 0), mo: (d) => (dhw > 0 ? 0.85 * sig((dhw - 8) / 1.3) * (1 - 0.4 * clamp(d / 30, 0, 1)) : 0) }; };
SUB.reef = {
  n: "Шүрэн хад", title: "Шүрэн хадны экосистем: симбиоз, температур ба гэрлийн хязгаар, цайралт, сэргэлт",
  goal: "Шүрэн хадны 3D зүсэлтэд (эрэг → лагун → хадны орой → урд налуу → гүн) датчикаар гүнээр гэрэл, T, O₂-ийг хэмжиж <b>шүр ба зооксантеллын симбиоз</b>-ийн гэрлийн хязгаарыг " +
    "тогтоох; далайн гадаргын <b>температурын аномали</b> ба үргэлжлэх хугацаагаар <b>DHW</b> (градус-долоо хоног) тооцож <b>цайралт</b>, үхлийг хэмжих; <b>хадны төрөл</b> (эргийн, " +
    "саадын, атолл)-ийг харьцуулж, цайралтын давтамж ба <b>сэргэлтийн</b> хугацааны харьцааг загварчлах; олон янз байдлыг үнэлэх.",
  kit: ["Шүрэн хадны 3D зүсэлт (1.4 км, гүн 60 м)", "Олон үзүүлэлтийн датчик (T, O₂, гэрэл)", "Шүрний өнгөний карт (цайралт)", "Усан доорх тоолох шугам (трансект)", "Индикатор зүйлийн карт"],
  theory: "<b>Симбиоз:</b> шүрний полипийн эдэд амьдардаг зооксантелл (нэг эст замаг) фотосинтезээр шүрний хоол тэжээлийн 90 % хүртэлхийг өгч, шүр түүнд хоргодох газар, CO₂, азот " +
    "өгнө. Иймээс хад гэрэлтэй (≈ 30–40 м-ээс гүехэн), тунгалаг, 18–30 °C (оптимум 23–29), давсжилт 32–42 ‰ усанд л ургана.<br><b>Цайралт:</b> ус удаан хугацаанд халахад " +
    "зооксантелл шүрнээс гарч, шүр цагаан болно; удаан үргэлжилбэл үхнэ. <b>DHW</b> = сарын дунджийн дээд утгаас ≥ 1 °C халсан градус × долоо хоног (12 долоо хоногийн нийлбэр): " +
    "DHW ≥ 4 — мэдэгдэхүйц цайралт, ≥ 8 — их хэмжээний цайралт, үхэл (NOAA).<br><b>Хадны төрөл</b> (Дарвин): эргийн → саадын (гүн лагунтай) → атолл (арал живж, цагираг хад үлдэнэ).<br>" +
    "<b>Сэргэлт:</b> бүрхэвч ≈ 10–15 жилд сэргэнэ (энд логистик r = 0.22 /жил — сургалтын); цайралт түүнээс олон давтагдвал хад доройтно.",
  safety: "Шумбахдаа хамтрагчтай, гүн, хугацааны хязгаарыг мөрд; шүрэнд бүү хүр (хурц, хортой, гэмтэнэ). Наранд тэсвэртэй тос нь шүрэнд хортой — хамгаалалтын хувцас өмс. " +
    "Акулыг өдөөхгүй, загас бүү тэжээ.",
  steps: ["Хадны төрлийг сольж, зүсэлтийн бүсүүдийг (лагун, орой, урд налуу) ажиглана.", "Урд налууд датчикийг 5-аас доошгүй гүнд (0–60 м) буулгаж «Хэмжилт бүртгэх».",
    "Лагун эсвэл хадны тавцанд хэмжинэ.", "Аномали, хугацааг өөрчилж DHW < 4 ба ≥ 8 үед бүртгээд «Сэргэлтийн загвар»-ыг давтамжийн 2 хувилбараар ажиллуулна.",
    "«Шинэ зүйл таних» — шинж тэмдгээр нь зүйлийг таньж «Хариулт шалгах» (≥ 2 зөв).", "«Дүгнэлт» — оноо ба харьцуулалт."],
  xcol: "DHW", zmax: 60, zstep: 0.5, px0: 66, pz0: 5, npp: 2500, eff: 0.1, unit: "г/м²·жил", tmax: 34,
  lv: [[1, "Анхдагч бүтээгч", "зооксантелл, замаг"], [2, "Шүр, замаг идэштэн", "полип, тоть загас"], [3, "Махчин I", "жижиг махчин загас, далайн од"], [4, "Оройн махчин", "хадны акул"]],
  chain: ["Зооксантелл (шүрний доторх замаг)", "Шүрний полип", "Өргөст далайн од", "Тритон эмгэн"],
  params: [{ k: "rtype", n: "Хадны төрөл", opts: RTY, v: "fringing" }, { k: "dT", n: "Температурын аномали (дээд сарын дунджаас)", u: "°C", min: 0, max: 4, step: 0.5, v: 0 },
    { k: "wk", n: "Халалтын үргэлжлэх хугацаа", u: "долоо хоног", min: 0, max: 16, step: 1, v: 6 },
    { k: "freq", n: "Цайралтын давтамж (загварт)", opts: [[0, "Нэг удаа"], [3, "3 жил тутам"], [6, "6 жил тутам"], [12, "12 жил тутам"]], v: 0 }],
  acts: [{ k: "recov", n: "Сэргэлтийн загвар (30 жил)", icon: "play" }],
  org: [
    { k: "zoox", n: "Зооксантелл", lvl: 1, ic: "plank", col: "#a16207", clue: "Шүрний эдэд амьдардаг нэг эст замаг (динофлагеллат); фотосинтезийн бүтээгдэхүүний ихэнхийг шүрт өгнө.",
      ind: "Симбиоз — гэрэл ихтэй, 18–30 °C усанд л" },
    { k: "acro", n: "Мөчирт шүр (акропора)", lvl: 2, ic: "coral", col: "#c2703d", clue: "Жилд 10–20 см ургадаг салаалсан мөчиртэй; давалгаа ихтэй гүехэн хэсэгт.",
      ind: "Цайралтад хамгийн мэдрэмтгий — дулааралтыг эрт илтгэнэ" },
    { k: "brain", n: "Тархин шүр", lvl: 2, ic: "coral", col: "#65a30d", clue: "Бөмбөгөр, тархины хуниас шиг ховилтой; жилд хэдхэн мм ургаж, зуу гаруй жил амьдарна.",
      ind: "Тэсвэртэй, удаан ургадаг — хадны суурь бүтэц" },
    { k: "parrot", n: "Тоть загас", lvl: 2, m: "fish", col: "#14b8a6", cnt: 6, d: [1, 14], u: [0.1, 0.8], s: 0.11, swim: 1,
      clue: "Хошуу мэт нийлсэн шүдтэй; шүрэн дээрх замгийг хусаж, шохойн чулууг элс болгоно.", ind: "Замаг идэштэн — шүрийг замагт дарагдахаас хамгаална" },
    { k: "tang", n: "Шар тан загас", lvl: 2, m: "fish", col: "#facc15", cnt: 16, d: [1, 16], u: [0.1, 0.85], s: 0.065, swim: 1,
      clue: "Хавтгай, тод шар өнгөтэй; урт хошуугаар шүрний завсрын замгийг иднэ.", ind: "Шүрний бүрхэвч ихтэй, олон янз байдал өндөр хад" },
    { k: "cots", n: "Өргөст далайн од", lvl: 3, ic: "star", col: "#7c2d12", clue: "13–21 сарвуутай, хортой өргөстэй; ходоодоо гадагш гаргаж шүрний полипийг шингээнэ.",
      ind: "Дэгдэлт нь шим тэжээлийн бохирдол, махчин (тритон) цөөрсөнтэй холбоотой" },
    { k: "shark", n: "Хадны акул", lvl: 4, m: "fish", col: "#64748b", cnt: 1, d: [8, 32], u: [0.5, 1], s: 0.32, swim: 1,
      clue: "Сэрвээний үзүүр хар/цагаан; шөнө хадны ан цаваас загас агнана.", ind: "Оройн махчин — эрүүл хадны үзүүлэлт" },
  ],
  init: () => ({ dhw: [], rec30: [] }),
  dem(A) {
    const ty = oneOf(A.P.rtype, RTK, "fringing"), n = 97, h = 33, g = grid(n, h, 0, 15), N = noise(hash(17, "reef"));
    for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const u = i / (n - 1), v = j / (h - 1), z = pw(RFP[ty], u);
      g.a[j * n + i] = z + (0.5 + 0.02 * Math.abs(z)) * N.fbm(u * 10, v * 4, { oct: 4 }) * Math.pow(1 - v, 0.5) + 1.6 * Math.max(0, N.n2(u * 34, v * 12) - 0.55) * (z < -2 ? 1 : 0) * (1 - v); }
    return { g, sea: 0, seaMax: 2.5, vS: 0.038, lift: 0.4, color: (z) => (z < 0.8 ? [236, 224, 190] : [96, 150, 72]) };
  },
  env(u, d, A) { const f = RF(A.P), T = 28.5 + f.dT - 0.03 * d, z = RFZ[f.ty]; let zone = z[z.length - 1][1]; for (const q of z) if (u <= q[0]) { zone = q[1]; break; }
    return { T, O: O2S(T) * 0.81 * 1.02, L: 100 * Math.exp(-0.065 * d), zone }; },
  calc(A) {
    const f = RF(A.P), g = A.Sx.g; let s0 = 0, sl = 0, sb = 0, sd = 0, nw = 0;
    for (let k = 0; k < g.a.length; k++) { const d = -g.a[k]; if (d <= 0) continue; nw++; const cp = RCp(d), m = f.mo(d), b = f.bl(d); s0 += cp; sl += cp * (1 - m); sd += cp * m; sb += cp * Math.max(0, b - m); }
    const live = sl / Math.max(1e-9, s0), dead = sd / Math.max(1e-9, s0), bl = sb / Math.max(1e-9, s0), cover = sl / Math.max(1, nw), S = [1 - dead];
    for (let t = 1; t <= 30; t++) { let c = S[t - 1]; c += 0.22 * c * (1 - c); if (f.fq > 0 && t % f.fq === 0) c *= 1 - dead; S.push(clamp(c, 0, 1)); }
    let tr = NaN; if (dead > 0) for (let t = 0; t <= 30; t++) if (S[t] >= 0.9) { tr = t; break; }
    return Object.assign(f, { live, dead, bl, cover, rich: Math.round(20 + 260 * Math.pow(cover, 0.8)), S, C30: S[30], tr, zl: Math.log(100 / 8) / 0.065 });
  },
  b3d(A) {
    const S = A.Sx, NC = A.LOW ? 45 : 80, H = ["acro", "brain", "table"].map((m) => herd(A.K, m, NC)), cots = herd(A.K, "star", 5);
    const PL = [["#c2703d", "#a855f7", "#d97706"], ["#b45309", "#65a30d", "#be123c"], ["#a16207", "#0e7490", "#c2703d"]]; let CS = [];
    const Q = {
      place() { const R = rx(hash(17, "coral", A.P.rtype)), g = S.g; CS = [];
        H.forEach((hh, q) => { for (let i = 0; i < NC; i++) { let p = null; for (let t = 0; t < 40 && !p; t++) { const u = R(), j = (0.5 + 0.5 * R()) * (g.h - 1), d = -S.zAt(u, j);
              if (d > 0.3 && d < 42 && R() < RCp(d)) p = { u, j, d, r: R(), a: R() * TAU, s: (q === 1 ? 0.22 : 0.3) * (0.7 + 0.6 * R()), q, i }; }
            CS.push(p); if (p) hh.set(i, S.wx(p.u), S.wy(-p.d), S.wz(p.j), p.s, p.a); else hh.hide(i); } });
        const ok2 = CS.filter(Boolean); for (let i = 0; i < 5; i++) { const p = ok2[Math.floor(R() * ok2.length)]; if (p) cots.set(i, S.wx(p.u) + 0.07, S.wy(-p.d) + 0.02, S.wz(p.j) + 0.06, 0.1, R() * TAU);
          else cots.hide(i); cots.color(i, "#7c2d12"); } },
      upd() { const f = RF(A.P); for (const p of CS) if (p) H[p.q].color(p.i, p.r < f.mo(p.d) ? "#7d7b6a" : p.r < f.bl(p.d) ? "#f5f3ee" : PL[p.q][p.i % 3]); } };
    Q.place(); return Q;
  },
  orgF: (q, A) => (q.k === "shark" ? (A.C.live > 0.5 ? 1 : 0) : clamp(0.2 + 0.9 * A.C.live, 0, 1)),
  plank: () => [{ f: 0.1, d: [0, 30], u: [0.1, 1], col: "#fde68a" }],
  face(c, W, H, S, A) {
    const C = A.C, z = RFZ[C.ty];
    faceStd(c, W, H, S, { sea: 0, soil: ["#e3d3ae", "#a8936c"], stops: [[0, "rgba(64,200,240,.26)"], [0.5, "rgba(14,116,170,.5)"], [1, "rgba(8,47,90,.78)"]],
      strata: () => { c.fillStyle = "#cdb98f"; c.fillRect(0, 0, W, H); c.globalAlpha = 0.18; for (let k = 0; k < 300; k++) { c.fillStyle = k % 3 ? "#ffffff" : "#6b5a3a";
        c.beginPath(); c.arc((k * 97.3) % W, (k * 53.7) % H, 3 + (k % 5), 0, TAU); c.fill(); } c.globalAlpha = 1; },
      water: (c2, W2) => { hline(c2, W2, S.py(-C.zl), "#fde047", `≈ ${nf(C.zl, 0)} м — шүрний доод хил (гэрэл 8 %)`, { s: 24, x: W2 - 12 });
        let u0 = 0; for (const [u1, t] of z) { const um = (u0 + u1) / 2; T0(c2, t, um * W2, S.py(0) + 30, 24, "#f0f9ff", { a: "center", w: 800, halo: "rgba(0,0,0,.45)", hw: 5, max: (u1 - u0) * W2 - 6 }); u0 = u1; } } });
  },
  panel(c, x, y, w, h, A) {
    const C = A.C; let yy = panel(c, x, y, w, 214, { t: `Дулааны стресс: DHW = ${nf(C.dhw, 1)} °C·долоо хоног`, s: 19, sub: C.lvl });
    const gx = x + 16, gw = w - 32; [[0, 4, "#4ade80"], [4, 8, "#f59e0b"], [8, 16, "#dc2626"]].forEach(([a, b, col]) => { c.fillStyle = col; c.fillRect(gx + gw * a / 16, yy, gw * (b - a) / 16, 22); });
    [0, 4, 8, 12, 16].forEach((v) => T0(c, String(v), gx + gw * v / 16, yy + 34, 13, "#475569", { a: "center", w: 700 })); const mx = gx + gw * clamp(C.dhw, 0, 16) / 16;
    c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(mx, yy - 2); c.lineTo(mx - 8, yy - 14); c.lineTo(mx + 8, yy - 14); c.fill();
    let bx = gx; [[C.live - C.bl, "#c2703d", "амьд"], [C.bl, "#e7e5e4", "цайрсан"], [C.dead, "#7d7b6a", "үхсэн"]].forEach(([v, col, t]) => { const ww = gw * clamp(v, 0, 1); c.fillStyle = col;
      c.fillRect(bx, yy + 50, ww, 30); if (ww > 70) T0(c, `${t} ${nf(v * 100, 0)}%`, bx + ww / 2, yy + 65, 14, "#0f172a", { a: "center", w: 800 }); bx += ww; });
    T0(c, `Загасны зүйл (тооцоо): ≈ ${C.rich} · шүрний бүрхэвч ${nf(C.cover * 100, 0)} %`, x + 14, yy + 104, 16, "#0f172a", { w: 700, max: w - 28 });
    T0(c, `Шүр ургах хязгаар: 18–30 °C, гэрэл > 8 % (≈ ${nf(C.zl, 0)} м)`, x + 14, yy + 130, 15, "#1e3a8a", { w: 700, max: w - 28 });
    yy = panel(c, x, y + 222, w, 104, { t: "Симбиоз: полип ба зооксантелл", s: 17 }); const nz = Math.round(28 * (1 - C.bl - C.dead)), cx = x + 70, cy = yy + 36;
    c.fillStyle = C.dead > 0.5 ? "#a8a29e" : mixc("#f5f3ee", "#c2703d", clamp(1 - C.bl - C.dead, 0, 1)); c.beginPath(); c.ellipse(cx, cy, 44, 28, 0, 0, TAU); c.fill(); c.strokeStyle = "#7c2d12"; c.stroke();
    c.fillStyle = "#854d0e"; for (let k = 0; k < nz; k++) { const a = k * 2.4, r = 6 + (k % 6) * 6; c.beginPath(); c.arc(cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r * 0.8, 3.2, 0, TAU); c.fill(); }
    T0(c, `Зооксантелл ≈ ${nf(clamp(1 - C.bl - C.dead, 0, 1) * 100, 0)} % (хэвийн 1–5 сая/см²)`, x + 130, cy, 15, "#0f172a", { w: 700, max: w - 150 });
    const ts = Array.from({ length: 31 }, (_, t) => t);
    plot(c, x, y + 334, w, h - 334, [{ pts: ts.map((t) => [t, C.S[t] * 100]), c: "#c2703d", n: "Шүрний бүрхэвч, % (анхныхаас)" }],
      { xr: [0, 30], yr: [0, 105], s: 14, xl: `Жил · давтамж: ${C.fq ? C.fq + " жил тутам" : "нэг удаа"}`, lines: [{ y: 90, c: "#64748b", n: "90 %" }] });
  },
  plines: (A) => [[A.C.zl, "шүрний доод хил", "#d97706"]],
  reads: (A) => [["DHW", nf(A.C.dhw, 1), "°C·д.х"], ["Цайралтын түвшин", A.C.lvl], ["Амьд шүр", nf(A.C.live * 100, 0), "%"], ["Загасны зүйл", nf(A.C.rich, 0)]],
  rowx: (A) => nf(A.C.dhw, 1), rx: (A) => +A.C.dhw.toFixed(2),
  onRec(A) { const L = A.st.s.dhw, v = +A.C.dhw.toFixed(1); if (!L.includes(v)) { L.push(v); if (L.length > 16) L.shift(); } },
  onP(k, A) { if (k === "rtype" || k === "*") { const o = SUB.reef.dem(A); A.Sx.setGrid(o.g); A.ext?.place?.(); A.replace?.(); } },
  act(k, A) { if (k !== "recov") return; const C = A.C, L = A.st.s.rec30; L.push([+C.dhw.toFixed(1), C.fq, +C.C30.toFixed(3)]); if (L.length > 12) L.shift();
    A.X.row(["—", "—", "Сэргэлт 30 жил", "—", "—", "—", `DHW ${nf(C.dhw, 1)}, ${C.fq || "—"} жил: ${nf(C.C30 * 100, 0)} %`]);
    A.X.note(`30 жилийн дараа бүрхэвч ${nf(C.C30 * 100, 0)} %` + (Number.isFinite(C.tr) ? `, 90 %-д ${C.tr} жилд сэргэв` : "")); if (L.length >= 2) A.X.step(3); },
  crit(A) { const L = A.st.s.dhw, lo = L.some((v) => v < 4), hi = L.some((v) => v >= 8), R = A.st.s.rec30, a = R.find((r) => (r[1] === 0 || r[1] >= 12) && r[2] >= 0.8),
    b = R.find((r) => r[1] > 0 && r[1] <= 6 && r[0] >= 8 && r[2] < 0.5);
    return [[lo && hi, 25, "DHW < 4 ба ≥ 8 үед хэмжиж цайралт, үхлийг харьцуулсан (25)"],
      [!!a && !!b, 20, "Сэргэлтийг ховор (≥ 12 жил / нэг удаа) ба олон (≤ 6 жил) цайралтаар загварчилсан (20)" + (a && b ? ` — ${nf(a[2] * 100, 0)} % ба ${nf(b[2] * 100, 0)} %` : "")]]; },
  sum: (A) => `Лавлах: DHW ≥ 4 — цайралт, ≥ 8 — үхэл (NOAA); бүрхэвч сэргэх ≈ 10–15 жил. Одоо: амьд ${nf(A.C.live * 100, 0)} %, загасны зүйл ≈ ${A.C.rich}.`,
  loadS: (s) => ({ dhw: arr(s.dhw, 16).map((v) => num(v, 0, 100, 0)), rec30: arr(s.rec30, 12).filter(Array.isArray).map((r) => [num(r[0], 0, 100, 0), Math.round(num(r[1], 0, 30, 0)), num(r[2], 0, 1, 0)]) }),
};

/* ======================= aqua — нийтлэг гүйцэтгэгч (5 sub нэг загвараар) ======================= */
M.aqua = (X, K, B, G, D, sub) => {
  const SK = Object.prototype.hasOwnProperty.call(SUB, sub) ? sub : "wet", S0 = SUB[SK], P = X.p, SM = K.small, LOW = G.low, ORG = S0.org;
  const st = { seed: seed0(), rec: [], q: { t: 0, n: 0, hit: [] }, s: S0.init() };
  const A = { X, K, G, D, P, st, SM, LOW, S0, Sx: null, C: null, ext: null };
  const bd = mkBoard(G, K, S0.n + " — судалгааны самбар"), TABS = { pro: "Профиль ба туршилт", tro: "Трофик түвшин", qz: "Зүйл таних" };
  let sonde = null, buoy = null, cab = null, lblP = null, lblQ = null, plk = null, PB = [], HD = [], built = false;
  A.sea = () => (S0.sea ? S0.sea(A) : 0);
  A.zd = (d, u) => (S0.zd ? S0.zd(d, u, A) : A.sea() - d);
  A.dOf = (u) => (S0.dOf ? S0.dOf(u, A) : A.sea() - A.Sx.zbAt(u));
  A.yAt = (u, d) => (S0.yAt ? S0.yAt(u, d, A) : A.Sx.wy(A.zd(d, u)));
  A.env = (u, d) => S0.env(u, d, A);
  const pu = () => clamp(+P.px, 0, 100) / 100, pd = () => { const b = A.dOf(pu()); return b > 0 ? Math.min(clamp(+P.pz, 0, S0.zmax), b) : NaN; };
  const okT = () => new Set(st.q.hit.filter((h) => h[1]).map((h) => h[0])).size;
  function place() {
    for (const H of HD) { const q = H.q, R = rx(hash(17, SK, q.k, String(P.rtype || ""))); H.I.forEach((o) => { o.ok = false;
      for (let t = 0; t < 30 && !o.ok; t++) { const u = q.u[0] + (q.u[1] - q.u[0]) * R(), b = A.dOf(u); if (!(b > 0.2)) continue; const d = q.d[0] + (Math.min(q.d[1], b * 0.92) - q.d[0]) * R();
        if (d >= q.d[0] * 0.5 && d < b) { o.u = u; o.d = d; o.ok = true; } } }); }
  }
  A.replace = () => { place(); };
  function build() {
    const o = S0.dem(A);
    A.Sx = sect(X, K, G, { g: o.g, sea: o.sea, seaMax: o.seaMax, vS: o.vS, lift: o.lift, color: o.color, tag: S0.n + " — 3D зүсэлт (дарж датчикийн байршлыг сонгоно)",
      pick: (i) => { X.setParam("px", Math.round(i / (o.g.w - 1) * 100)); probe(); drawB(); X.step(1); } });
    A.ext = S0.b3d ? S0.b3d(A) : null;
    sonde = K.sculpt("gaqu-sonde", MOD.sonde); buoy = K.sculpt("gaqu-buoy", MOD.buoy); cab = K.rod(0.008, "#1f2937"); X.g.add(sonde, buoy, cab);
    X.tag(sonde, "Олон үзүүлэлтийн датчик — T, O₂, гэрэл (гулсуураар байршил, гүнийг солино)"); X.tag(buoy, "Датчикийн хөвүүр");
    lblP = K.label("", [0, 0, 0], { cls: "hot" }); lblQ = K.label("?", [0, 0, 0], { cls: "big", show: false });
    HD = ORG.filter((q) => q.m && !q.air).map((q) => { const n = LOW ? Math.max(1, Math.round(q.cnt * 0.6)) : q.cnt, h = herd(K, q.m, n), R = rx(hash(17, SK, q.k, "z")), I = [];
      for (let i = 0; i < n; i++) { I.push({ u: 0, d: 0, ok: false, on: false, z: A.Sx.fz - 0.12 - R() * (SM ? 0.7 : 1.0), ph: R() * TAU, v: 0.008 + 0.014 * R(), dir: R() < 0.5 ? -1 : 1,
        s: q.s * (0.8 + 0.4 * R()) }); h.color(i, q.col); }
      X.tag(h.g, q.n); return { q, h, I }; });
    place();
    const R = rx(hash(17, SK, "pl")); PB = Array.from({ length: LOW ? 220 : 420 }, () => [R(), R(), R()]); plk = G.parts(PB.length, { size: SM ? 0.055 : 0.045 });
    built = true;
  }
  function put(H, o, i, t) { H.h.set(i, A.Sx.wx(o.u), A.yAt(o.u, o.d) + 0.012 * Math.sin(t * 2 + o.ph), o.z, o.s, o.dir > 0 ? 0 : Math.PI); }
  function upd() {
    A.C = S0.calc ? S0.calc(A) : {}; A.ext?.upd?.(A.C);
    for (const H of HD) { const nv = Math.round(H.I.length * clamp(S0.orgF ? S0.orgF(H.q, A) : 1, 0, 1));
      H.I.forEach((o, i) => { o.on = o.ok && i < nv && (!S0.okAt || S0.okAt(H.q, o.u, o.d, A)); if (o.on) put(H, o, i, 0); else H.h.hide(i); }); }
    let k = 0; for (const gq of S0.plank ? S0.plank(A) : []) { const m = Math.round(PB.length * gq.f);
      for (let c = 0; c < m && k < PB.length; c++, k++) { const [r1, r2, r3] = PB[k], u = gq.u[0] + (gq.u[1] - gq.u[0]) * r1, b = A.dOf(u), d = gq.d[0] + (Math.min(gq.d[1], b) - gq.d[0]) * r2;
        if (!(b > 0) || d > b) { plk.hide(k); continue; } plk.set(k, A.Sx.wx(u), A.yAt(u, d), A.Sx.fz - 0.04 - r3 * (SM ? 0.8 : 1.1)); plk.col(k, gq.col); } }
    for (; k < PB.length; k++) plk.hide(k); plk.flush();
    A.Sx.paint((c, W, H, S) => S0.face(c, W, H, S, A)); probe(); drawB();
  }
  function probe() {
    const u = pu(), b = A.dOf(u), d = pd(), x = A.Sx.wx(u), z = A.Sx.fz - 0.3, sc = S0.psc || 1, ys = S0.yAt ? A.yAt(u, 0) : A.Sx.wy(A.sea());
    if (!(b > 0)) { sonde.visible = cab.visible = false; buoy.position.set(x, A.Sx.wy(A.Sx.zbAt(u)) + 0.1, z); lblP.set("Энд ус байхгүй").at([x, buoy.position.y + 0.45, z]); return; }
    const yd = A.yAt(u, d), e = A.env(u, d); sonde.visible = cab.visible = true; sonde.scale.setScalar(sc); sonde.position.set(x, yd + 0.48 * sc, z); buoy.position.set(x, ys + 0.03, z);
    K.seg(cab, [x, yd + 0.53 * sc, z], [x, ys + 0.03, z]);
    lblP.set(`${nf(d, d < 10 ? 1 : 0)} м · ${nf(e.T, 1)} °C · O₂ ${nf(e.O, 1)} · ${nf(e.L, e.L < 1 ? 2 : 0)} %`).at([x, ys + (SM ? 0.75 : 0.55), z]);
  }
  function troph(c) {
    const ef = S0.effs ? S0.effs(A) : S0.eff, E1 = S0.e1 ? S0.e1(A) : S0.npp; panel(c, 12, 58, 600, 556, { t: "Трофик пирамид (энергийн урсгал)", s: 19, sub: S0.unit });
    pyramid(c, 24, 104, 576, 500, S0.lv, E1, ef, S0.unit, 18); let y = panel(c, 624, 58, 388, 556, { t: "10 %-ийн дүрэм", s: 19 });
    y = wrap(c, `Дараагийн түвшинд ≈ ${nf((Array.isArray(ef) ? ef[0] : ef) * 100, 0)} % шилжинэ; үлдсэн нь амьсгал, дулаан, идэгдээгүй үлдэгдэл, ялгадсаар алдагдана — иймээс гинж 4–5 шатнаас урт болдоггүй.`,
      638, y + 4, 360, 25, { s: 17, w: 600, c: "#334155" }, 7);
    if (S0.trTxt) y = wrap(c, S0.trTxt(A), 638, y + 8, 360, 25, { s: 17, w: 700, c: "#1e3a8a" }, 5);
    y += 12; T0(c, "Хоол тэжээлийн гинж:", 638, y, 18, "#1e3a8a", { w: 800 }); y += 30;
    (S0.chain || []).forEach((s, k) => { T0(c, (k ? "→ " : "") + s, 646, y, 17, "#0f172a", { w: 700, max: 356 }); y += 27; });
  }
  function quiz(c) {
    const q = ORG[st.q.t] || ORG[0], last = st.q.hit[st.q.hit.length - 1], done = last && last[2] === st.q.n;
    const y = panel(c, 12, 58, 1000, 556, { t: `Зүйл таних №${st.q.n + 1} — шинж тэмдгээр нь танина уу`, s: 20, sub: `зөв: ${okT()} зүйл / ${st.q.hit.length} оролдлого` });
    c.fillStyle = "#e0f2fe"; c.fillRect(30, y + 6, 300, 300); icon(c, q.ic || q.m || "plank", 190, y + 156, 84, q.col); if (!done) T0(c, "?", 312, y + 40, 52, "#0f172a", { a: "right", w: 900 });
    let yy = wrap(c, "Шинж тэмдэг: " + q.clue, 352, y + 26, 640, 31, { s: 22, w: 600, c: "#0f172a" }, 7);
    yy = wrap(c, `Трофик түвшин: ${q.lvl} · ${(S0.lv[q.lvl - 1] || [0, "—"])[1]}`, 352, yy + 10, 640, 30, { s: 19, w: 700, c: "#334155" }, 2);
    if (done) { T0(c, last[1] ? `✓ Зөв — ${q.n}` : `✗ Буруу — зөв хариулт: ${q.n}`, 352, yy + 24, 26, last[1] ? "#15803d" : "#b91c1c", { w: 800, max: 640 });
      wrap(c, "Индикатор: " + q.ind, 352, yy + 66, 640, 29, { s: 20, w: 600, c: "#0f172a" }, 4); }
    else wrap(c, "«Таны хариулт (зүйл)» жагсаалтаас сонгоод «Хариулт шалгах»-ыг дарна. 3D дээрх «?» тэмдэг — тухайн зүйл (байвал).", 352, yy + 24, 640, 29, { s: 19, w: 600, c: "#475569" }, 4);
    T0(c, "Зөв таньсан: " + ([...new Set(st.q.hit.filter((h) => h[1]).map((h) => ORG[h[0]]?.n || "—"))].join(", ") || "—"), 30, 600, 18, "#15803d", { w: 700, max: 970 });
  }
  function drawB() {
    if (!built) return; const tab = oneOf(P.tab, ["pro", "tro", "qz"], "pro");
    bd.draw(`${S0.n} — ${TABS[tab]}`, (c) => {
      if (tab === "tro") return troph(c); if (tab === "qz") return quiz(c);
      const u = pu(), b = A.dOf(u), dm = b > 0 ? Math.min(S0.zmax, b) : S0.zmax;
      panel(c, 12, 58, 470, 556, { t: `Гүний профайл · байршил ${Math.round(+P.px)} %`, s: 19 });
      prof(c, 22, 98, 452, 508, (d) => (b > 0 && d <= b ? A.env(u, d) : null), dm, st.rec.filter((r) => Math.abs(r[0] - +P.px) <= 3).map((r) => [r[1], r[2], r[3], r[4]]),
        { s: 17, lines: S0.plines ? S0.plines(A) : null, zd: pd(), tmax: S0.tmax, sq: S0.sq });
      S0.panel(c, 494, 58, 518, 556, A);
    });
  }
  function newQ() { const R = rx(hash(st.seed, "qz", st.q.n)); let t = R.int(0, ORG.length - 1); if (ORG.length > 1 && t === st.q.t) t = (t + 1 + R.int(0, ORG.length - 2)) % ORG.length; st.q.t = t; }
  function score() {
    const byP = {}; st.rec.forEach((r) => { (byP[Math.round(r[0] / 3)] ||= new Set()).add(r[1]); });
    const mx = Math.max(0, ...Object.values(byP).map((s) => s.size)), pxs = [...new Set(st.rec.map((r) => r[0]))].sort((a, b) => a - b);
    const c1 = mx >= 5, c2 = pxs.length >= 2 && pxs[pxs.length - 1] - pxs[0] >= 15, cs = S0.crit(A), n5 = okT(), c5 = n5 >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + cs.reduce((a, q) => a + (q[0] ? q[1] : 0), 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Нэг байршилд ${mx} өөр гүнд хэмжсэн (≥ 5, 20)<br>${ok(c2)} Өөр бүс/байршилд хэмжсэн (≥ 15 %-ийн зайтай, 15)<br>` +
      cs.map((q) => `${ok(q[0])} ${q[2]}`).join("<br>") + `<br>${ok(c5)} Индикатор зүйлийг ${n5} удаа зөв таньсан (≥ 2, 20)` + (S0.sum ? "<br>" + S0.sum(A) : ""));
    X.step(5);
  }
  const zs = S0.zstep || 0.1;
  return {
    title: S0.title, goal: S0.goal, kit: S0.kit, theory: S0.theory, safety: S0.safety, steps: S0.steps,
    params: [{ k: "px", n: S0.pxName || "Датчикийн байршил (зүүнээс)", u: "%", min: 0, max: 100, step: 1, v: S0.px0 }, { k: "pz", n: "Датчикийн гүн", u: "м", min: 0, max: S0.zmax, step: zs, v: S0.pz0 },
      ...S0.params, { k: "tab", n: "Самбар", opts: Object.entries(TABS), v: "pro" }, { k: "ans", n: "Таны хариулт (зүйл)", opts: ORG.map((q) => [q.k, q.n]), v: ORG[0].k }],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, ...S0.acts, { k: "qz", n: "Шинэ зүйл таних", icon: "shuffle" }, { k: "ans", n: "Хариулт шалгах", icon: "tag" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Гүн, м", y: "T °C · O₂ мг/л · гэрэл ÷ 10 %", type: "scatter", series: [{ n: "T, °C", c: "#dc2626" }, { n: "O₂, мг/л", c: "#2563eb" }, { n: "Гэрэл ÷ 10, %", c: "#d97706" }] },
    cols: ["Байршил, %", "Гүн, м", "Бүс", "T, °C", "O₂, мг/л", "Гэрэл, %", S0.xcol],
    view: VIEW(K, { dy: 0.62, ty: 1.0 }),
    reset() { if (!built) build(); st.seed = seed0(); st.rec = []; st.q = { t: 0, n: 0, hit: [] }; st.s = S0.init(); newQ(); X.clearRows(); X.result(null); X.plotClear(); S0.onP?.("*", A); upd(); },
    onParam(k) {
      if (!built) return; if (k === "px" || k === "pz") { probe(); drawB(); X.step(1); return; } if (k === "tab") { drawB(); return; } if (k === "ans") return;
      S0.onP?.(k, A); upd(); X.step(0);
    },
    onAction(k) {
      if (!built) return;
      if (k === "rec") { const u = pu(), d = pd(); if (!(d >= 0)) { X.note("Энд ус байхгүй — датчикийг усан дээр байрлуулна уу", true); return; }
        const e = A.env(u, d); st.rec.push([+P.px, +d.toFixed(2), +e.T.toFixed(2), +e.O.toFixed(2), +e.L.toFixed(3), S0.rx ? S0.rx(A) : 0]); if (st.rec.length > 60) st.rec.shift();
        X.row([Math.round(+P.px), nf(d, d < 10 ? 2 : 0), e.zone, nf(e.T, 1), nf(e.O, 1), nf(e.L, e.L < 1 ? 2 : 1), S0.rowx(A)]);
        X.plot(0, d, +e.T.toFixed(2)); X.plot(1, d, +e.O.toFixed(2)); X.plot(2, d, +(e.L / 10).toFixed(3)); S0.onRec?.(A); drawB();
        if (st.rec.filter((r) => Math.abs(r[0] - +P.px) <= 3).length >= 5) X.step(1); const ps = st.rec.map((r) => r[0]); if (Math.max(...ps) - Math.min(...ps) >= 15) X.step(2); return; }
      if (k === "qz") { st.q.n++; newQ(); X.setParam("tab", "qz"); drawB(); X.note("Шинэ зүйл — самбарын шинж тэмдгийг уншаад хариултаа сонгоно уу"); return; }
      if (k === "ans") { const last = st.q.hit[st.q.hit.length - 1]; if (last && last[2] === st.q.n) { X.note("Энэ зүйлд хариулсан — «Шинэ зүйл таних»-ыг дарна уу", true); return; }
        const okA = P.ans === ORG[st.q.t].k; st.q.hit.push([st.q.t, okA ? 1 : 0, st.q.n]); if (st.q.hit.length > 30) st.q.hit.shift(); X.setParam("tab", "qz"); drawB();
        X.note(okA ? `Зөв: ${ORG[st.q.t].n}` : `Буруу — зөв нь: ${ORG[st.q.t].n}`, !okA); if (okT() >= 2) X.step(4); return; }
      if (k === "chk") { score(); return; }
      S0.act?.(k, A); drawB();
    },
    tick(dt, t) {
      if (!built) return; dt = clamp(dt, 0, 0.05);
      for (const H of HD) if (H.q.swim) H.I.forEach((o, i) => { if (!o.on) return; o.u += o.dir * o.v * dt;
        if (o.u < H.q.u[0] || o.u > H.q.u[1] || !(A.dOf(o.u) > o.d)) { o.dir = -o.dir; o.u = clamp(o.u + o.dir * o.v * dt * 2, H.q.u[0], H.q.u[1]); } put(H, o, i, t); });
      A.ext?.tick?.(dt, t);
      const q = ORG[st.q.t], last = st.q.hit[st.q.hit.length - 1], show = q && !(last && last[2] === st.q.n); let p = null;
      if (show) { const H = HD.find((h) => h.q === q); if (H) { const o = H.I.find((v) => v.on); if (o) p = [A.Sx.wx(o.u), A.yAt(o.u, o.d) + 0.22, o.z]; } else if (A.ext?.qpos) p = A.ext.qpos(q.k); }
      if (p) lblQ.at(p).show(true); else lblQ.show(false);
    },
    read() {
      if (!built) return []; const u = pu(), d = pd(), e = d >= 0 ? A.env(u, d) : null;
      return [["Датчикийн гүн", nf(d, d < 10 ? 2 : 0), "м"], ["Бүс", e ? e.zone : "—"], ["Температур", nf(e?.T, 1), "°C"], ["Ууссан O₂", nf(e?.O, 1), "мг/л"],
        ["Гэрэл", nf(e?.L, e && e.L < 1 ? 2 : 1), "%"], ...S0.reads(A), ["Зүйл таних", `${okT()} / ${st.q.hit.length}`]];
    },
    busy: () => false,
    snap: () => pack({ seed: st.seed, rec: st.rec, q: st.q, s: st.s }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; const n = ORG.length - 1;
      st.rec = arr(s.rec, 60).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [num(r[0], 0, 100, 0), num(r[1], 0, 5000, 0), num(r[2], -5, 45, 0), num(r[3], 0, 25, 0), num(r[4], 0, 100, 0),
        num(r[5], -1e6, 1e6, 0)]);
      const q = s.q && typeof s.q === "object" ? s.q : {}; st.q = { t: Math.round(num(q.t, 0, n, 0)), n: Math.round(num(q.n, 0, 1e5, 0)),
        hit: arr(q.hit, 30).filter(Array.isArray).map((h) => [Math.round(num(h[0], 0, n, 0)), h[1] ? 1 : 0, Math.round(num(h[2], 0, 1e5, 0))]) };
      st.s = S0.loadS(s.s && typeof s.s === "object" ? s.s : {}); if (built) { S0.onP?.("*", A); upd(); }
    },
    dispose() { A.ext?.dispose?.(); A.Sx?.dispose(); },
  };
};

/* ======================= balance — экосистемийн тэнцвэр: тал хээрийн хоол тэжээлийн сүлжээ ======================= */
// биомасс кг/км² (өвс — т/км²-аар харуулна); хугацаа — жил; сургалтын параметрүүд (Холлинг II, махчны нутаг дэвсгэрийн өрсөлдөөн)
const WP = { r: 2.0, aV: 4e-4, hV: 1 / 30, aZ: 2e-4, hZ: 1 / 11, mV: 1.2, mZ: 0.6, qZ: 5e-6, aF: 0.05, hF: 1 / 36, mF: 0.6, qF: 0.02, aWz: 0.017, aWv: 0.001, mW: 0.4, qW: 0.1 };
const SPB = [["G", "Өвс", "#65a30d"], ["V", "Оготно", "#a16207"], ["Z", "Цагаан зээр", "#d6a35c"], ["F", "Хярс (үнэг)", "#ea580c"], ["W", "Чоно", "#64748b"]];
const EVB = [["none", "Гадны нөлөөгүй"], ["fire", "Түймэр"], ["drought", "Ган (3 жил)"], ["wolf", "Чоно устгах (түлхүүр зүйл)"]], EVK = EVB.map((e) => e[0]);
const MDB = [["web", "Хоол тэжээлийн сүлжээ (5 зүйл)"], ["lv", "Лотка–Вольтерра (оготно–хярс)"]];
function webRun(m, ev, te, K, e) {
  if (m === "lv") return sdyn({ stocks: { V: 200, F: 25 }, flows: (s) => ({ V: 1.5 * s.V - 0.05 * s.V * s.F, F: e * 0.05 * s.V * s.F - 0.6 * s.F }), dt: 0.02, T: 60 });
  const W0 = WP;
  return sdyn({ stocks: { G: K * 0.8, V: 300, Z: 800, F: 8, W: 10 },
    aux: (s, t) => { const dr = ev === "drought" && t >= te && t < te + 3, fi = ev === "fire" && t >= te && t < te + 0.1;
      const fV = W0.aV * s.G / (1 + W0.aV * W0.hV * s.G), fZ = W0.aZ * s.G / (1 + W0.aZ * W0.hZ * s.G), fF = W0.aF * s.V / (1 + W0.aF * W0.hF * s.V);
      return { r: W0.r * (dr ? 0.35 : 1), Kk: K * (dr ? 0.4 : 1), fV, fZ, fF, fire: fi ? 20 : 0, kill: ev === "wolf" && t >= te ? 30 : 0, cG: fV * s.V + fZ * s.Z,
        cA: fF * s.F + (W0.aWz * s.Z + W0.aWv * s.V) * s.W }; },
    flows: (s, a) => ({ G: a.r * s.G * (1 - s.G / a.Kk) - a.fV * s.V - a.fZ * s.Z - a.fire * s.G,
      V: e * a.fV * s.V - W0.mV * s.V - a.fF * s.F - W0.aWv * s.V * s.W - a.fire * 0.5 * s.V, Z: e * a.fZ * s.Z - W0.mZ * s.Z - W0.aWz * s.Z * s.W - W0.qZ * s.Z * s.Z,
      F: e * a.fF * s.F - W0.mF * s.F - W0.qF * s.F * s.F, W: e * (W0.aWz * s.Z + W0.aWv * s.V) * s.W - W0.mW * s.W - W0.qW * s.W * s.W - a.kill * s.W }), dt: 0.02, T: 60 });
}
function webStats(R, m, ev, te, e) {
  const n = R.n, iAt = (t) => clamp(Math.round(t / R.dt), 0, n - 1), mean = (k, a, b) => { let s = 0, c = 0; for (let i = iAt(a); i <= iAt(b); i++) { s += R.s[k][i]; c++; } return s / Math.max(1, c); };
  if (m === "lv") { const V = R.s.V, pk = []; for (let i = iAt(5) + 1; i < n - 1; i++) if (V[i] > V[i - 1] && V[i] >= V[i + 1]) pk.push(R.t[i]);
    let vmx = 0, vmn = Infinity; for (let i = iAt(5); i < n; i++) { vmx = Math.max(vmx, V[i]); vmn = Math.min(vmn, V[i]); }
    return { lv: 1, per: pk.length > 1 ? (pk[pk.length - 1] - pk[0]) / (pk.length - 1) : NaN, vmx, vmn, eq: { V: mean("V", 5, 60), F: mean("F", 5, 60) } }; }
  const eq = {}, fn = {}; for (const [k] of SPB) { eq[k] = mean(k, te - 5, te - 0.05); fn[k] = mean(k, 55, 60); }
  let tr = NaN; if (ev === "fire" || ev === "drought") { const t0 = te + (ev === "drought" ? 3 : 0.1);
    for (let t = t0; t <= 56 && !(tr >= 0); t += 0.25) { let good = true; for (let s = t; s <= t + 3 && good; s += 0.25) { const i = iAt(s);
      if (Math.abs(R.s.G[i] - eq.G) / eq.G > 0.1 || Math.abs(R.s.V[i] - eq.V) / Math.max(1, eq.V) > 0.3) good = false; } if (good) tr = t - te; } }
  let gmn = Infinity; for (let i = iAt(te); i < n; i++) gmn = Math.min(gmn, R.s.G[i]);
  const iF = n - 1, P1 = WP.r * R.s.G[iF], I2 = R.a.cG[iF], I3 = R.a.cA[iF], te12 = e * I2 / Math.max(1e-9, P1), te23 = I3 / Math.max(1e-9, I2);
  const ch = (k) => (eq[k] > 1e-6 ? (fn[k] / eq[k] - 1) * 100 : NaN);
  return { lv: 0, eq, fn, tr, gmn: gmn / Math.max(1e-9, eq.G) * 100, te12, te23, ce12: I2 / Math.max(1e-9, P1), ce23: I3 / Math.max(1e-9, e * I2), dZ: ch("Z"), dG: ch("G"), dV: ch("V"), dF: ch("F") };
}
M.balance = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = G.low, st = { seed: seed0(), log: [] }, bd = mkBoard(G, K, "Экосистемийн тэнцвэр — самбар");
  const size = SM ? 5.8 : 9.6, at = SM ? [0, 0, -4.1] : [-3.05, 0, 0.1], NG = LOW ? 260 : 520, NA = { V: 50, Z: 36, F: 12, W: 12 }, MX = { V: 1500, Z: 11000, F: 60, W: 40 };
  let Tr = null, g0 = null, R = null, S = null, tc = 0, play = false, built = false, grass = null, an = {}, ph = "", lblY = null, yr = -1, cmode = "", W = 0, Dd = 0;
  const cfg = () => ({ m: oneOf(P.model, ["web", "lv"], "web"), ev: oneOf(P.ev, EVK, "none"), te: clamp(Math.round(+P.te), 5, 40), K: clamp(+P.K, 40, 400) * 1000, e: clamp(+P.e, 4, 25) / 100 });
  const colF = (z, i, j) => { const n0 = ((i * 7919 + j * 104729) % 97) / 97, base = ph === "burn" ? [70, 62, 52] : ph === "dry" ? [196, 178, 112] : [140, 170, 86];
    return [base[0] * (0.92 + 0.12 * n0) + (z - 1150) * 0.05, base[1] * (0.92 + 0.12 * n0), base[2] * (0.9 + 0.12 * n0)]; };
  const wpos = (x, y) => { const i = clamp(x, 0, g0.w - 1), j = clamp(y, 0, g0.h - 1); return [at[0] - W / 2 + W * i / (g0.w - 1), at[1] + Tr.yOf(GK.bil(g0, i, j)), at[2] - Dd / 2 + Dd * j / (g0.h - 1)]; };
  function build() {
    g0 = GK.terrain(hash(17, "bal"), { n: 65, kind: "hill", cell: 60 }); const sH = size / (64 * 60);
    Tr = G.terrain(g0, { size, hx: 0.0065 / sH, at, color: colF, tag: "Тал хээрийн экосистем (≈ 3.8 × 3.8 км)" }); W = Tr.W; Dd = Tr.D;
    const Rr = rx(hash(17, "balp")); grass = G.trees(NG, { kind: "grass" }); const gp = Array.from({ length: NG }, () => [Rr() * 64, Rr() * 64, Rr()]);
    gp.forEach(([x, y, r], k) => { const p = wpos(x, y); grass.set(k, p[0], p[1], p[2], 0.8 + 0.5 * r, 0.1); }); grass.gp = gp;
    const sh = G.trees(LOW ? 30 : 60, { kind: "shrub" }); for (let k = 0; k < sh.count; k++) { const p = wpos(Rr() * 64, Rr() * 64); sh.set(k, p[0], p[1], p[2], 0.35 + 0.2 * Rr()); }
    [["V", "rodent", 0.075, "#a16207"], ["Z", "quad", 0.17, "#d6a35c"], ["F", "quad", 0.1, "#ea580c"], ["W", "quad", 0.15, "#6b7280"]].forEach(([k, m, s, col]) => {
      const h = herd(K, m, NA[k]), I = Array.from({ length: NA[k] }, () => ({ x: 4 + Rr() * 56, y: 4 + Rr() * 56, a: Rr() * TAU, v: (k === "V" ? 1.5 : 3) * (0.6 + 0.8 * Rr()), s: s * (0.85 + 0.3 * Rr()) }));
      for (let i = 0; i < NA[k]; i++) h.color(i, col); X.tag(h.g, SPB.find((q) => q[0] === k)[1]); an[k] = { h, I, n: 0 }; });
    lblY = K.label("", [at[0], 2.2, at[2] - Dd / 2], { cls: "big", wide: true }); built = true;
  }
  const val = (k, i) => (R && R.s[k] ? R.s[k][clamp(i, 0, R.n - 1)] : 0);
  function compute() { const c = cfg(); cmode = c.m; R = webRun(c.m, c.ev, c.te, c.K, c.e); S = webStats(R, c.m, c.ev, c.te, c.e); tc = 0; play = true; yr = -1;
    X.plotClear(); const keys = c.m === "lv" ? ["V", "F"] : SPB.map((q) => q[0]), ref = c.m === "lv" ? S.eq : S.eq;
    keys.forEach((k) => { const si = SPB.findIndex((q) => q[0] === k), pts = []; for (let t = 0; t <= 60; t += 0.5) pts.push([t, +(val(k, Math.round(t / R.dt)) / Math.max(1e-9, ref[k]) * 100).toFixed(2)]);
      X.plotSet(si, pts); }); frame(true); drawB(); }
  function frame(force) {
    const i = Math.round(tc / R.dt), c = cfg(), y = Math.floor(tc); if (!force && y === yr) return; yr = y;
    const np = c.m === "web" && c.ev === "fire" && tc >= c.te && tc < c.te + 1.5 ? "burn" : c.m === "web" && c.ev === "drought" && tc >= c.te && tc < c.te + 3 ? "dry" : "norm";
    if (np !== ph) { ph = np; Tr.recolor(colF); }
    const gf = c.m === "lv" ? 1 : clamp(val("G", i) / 150000, 0, 1), ng = Math.round(NG * Math.pow(gf, 0.8));
    grass.gp.forEach(([x, yy, r], k) => { if (k < ng) { const p = wpos(x, yy); grass.set(k, p[0], p[1], p[2], 0.8 + 0.5 * r, ph === "dry" ? 0.9 : 0.1); } else grass.hide(k); });
    for (const k of ["V", "Z", "F", "W"]) { const A = an[k], on = c.m === "web" || k === "V" || k === "F"; A.n = on ? Math.round(NA[k] * Math.sqrt(clamp(val(k, i) / (c.m === "lv" ? MX[k] / 4 : MX[k]), 0, 1))) : 0;
      for (let q = A.n; q < NA[k]; q++) A.h.hide(q); }
    lblY.set(`${2025 + y} он${c.m === "web" && c.ev !== "none" && tc >= c.te ? " · " + EVB[EVK.indexOf(c.ev)][1] : ""}`); drawB();
  }
  function drawB() {
    if (!R) return; const c = cfg(), i = Math.round(tc / R.dt), lv = c.m === "lv";
    bd.draw(`Экосистемийн тэнцвэр — ${lv ? "Лотка–Вольтерра" : EVB[EVK.indexOf(c.ev)][1]} · ${Math.floor(tc)}-р жил`, (cx) => {
      const keys = lv ? ["V", "F"] : SPB.map((q) => q[0]), ser = keys.map((k) => { const sp = SPB.find((q) => q[0] === k), pts = []; for (let t = 0; t <= 60; t += 0.5) pts.push([t, val(k,
        Math.round(t / R.dt)) / Math.max(1e-9, S.eq[k]) * 100]);
        return { pts, c: sp[2], n: sp[1], w: 3 }; });
      panel(cx, 12, 58, 500, 556, { t: "Популяцийн динамик (тэнцвэрийн %)", s: 19 });
      plot(cx, 18, 100, 488, 506, ser, { xr: [0, 60], yr: [0, lv ? 400 : 300], s: 15, xl: "Жил", lines: [{ x: tc, c: "#0f172a" }, ...(lv || c.ev === "none" ? [] : [{ x: c.te, c: "#dc2626", n: "нөлөө" }]),
        { y: 100, c: "#94a3b8" }] });
      let y = panel(cx, 524, 58, 488, 290, { t: "Хоол тэжээлийн сүлжээ (одоогийн биомасс)", s: 18 });
      const ND = { G: [768, 268], V: [640, 196], Z: [896, 196], F: [640, 124], W: [896, 124] }, LK0 = lv ? [["V", "F"]] : [["G", "V"], ["G", "Z"], ["V", "F"], ["V", "W"], ["Z", "W"]];
      for (const [a, b] of LK0) { cx.strokeStyle = "#94a3b8"; cx.lineWidth = a === "V" && b === "W" ? 1.5 : 4; cx.beginPath(); cx.moveTo(ND[a][0], ND[a][1] + y - 100); cx.lineTo(ND[b][0], ND[b][1] + y - 100);
        cx.stroke(); }
      for (const k of keys) { const sp = SPB.find((q) => q[0] === k), v = val(k, i), rr = 10 + 22 * Math.sqrt(clamp(v / Math.max(1e-9, S.eq[k]) / 3, 0, 1)), [nx, ny] = ND[k], yy2 = ny + y - 100;
        cx.fillStyle = sp[2]; cx.beginPath(); cx.arc(nx, yy2, rr, 0, TAU); cx.fill(); T0(cx, sp[1], nx, yy2 + rr + 13, 15, "#0f172a", { a: "center", w: 800 });
        T0(cx, k === "G" ? `${nf(v / 1000, 0)} т/км²` : `${nf(v, v < 10 ? 1 : 0)} кг/км²`, nx + rr + 6, yy2, 13, "#475569", { w: 700 });
        if (k === "W" && !lv && c.ev === "wolf" && tc >= c.te) { cx.strokeStyle = "#dc2626"; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(nx - 22, yy2 - 22); cx.lineTo(nx + 22, yy2 + 22); cx.moveTo(nx + 22, yy2 - 22);
          cx.lineTo(nx - 22, yy2 + 22); cx.stroke(); } }
      y = panel(cx, 524, 356, 488, 258, { t: lv ? "Лотка–Вольтерра: мөчлөг" : "Энергийн шилжилт ба үр дүн", s: 18 });
      const L = lv ? [`Мөчлөгийн үе: ${nf(S.per, 1)} жил (онол 2π/√(rm) = ${nf(TAU / Math.sqrt(1.5 * 0.6), 1)})`, `Оготно: ${nf(S.vmn, 0)} – ${nf(S.vmx, 0)} кг/км²`,
        `Тэнцвэр: V* = m/(e·a) = ${nf(0.6 / (c.e * 0.05), 0)}, F* = r/a = ${nf(1.5 / 0.05, 0)}`, "Даацгүй — далайц эхний нөхцлөөс хамаарч хадгалагдана (саармаг мөчлөг)."]
        : [`Өвс → өвсөн тэжээлтэн: идэгдсэн ${nf(S.ce12 * 100, 1)} %, шилжилт ${nf(S.te12 * 100, 2)} %`, `Өвсөн тэжээлтэн → махчин: идэгдсэн ${nf(S.ce23 * 100, 0)} %, шилжилт ${nf(S.te23 * 100, 1)} %`,
          `Хувиргалтын үр ашиг e = ${nf(c.e * 100, 0)} % (10 %-ийн дүрэм)`, c.ev === "wolf" ? `Каскад: зээр ${sgnS(S.dZ)} %, өвс ${sgnS(S.dG)} %, хярс ${sgnS(S.dF)} %` :
          c.ev === "fire" || c.ev === "drought" ? `Сэргэх хугацаа: ${Number.isFinite(S.tr) ? nf(S.tr, 1) + " жил" : "60 жилд сэргээгүй"}, өвсний доод цэг ${nf(S.gmn, 0)} %` :
          `Тэнцвэр: чоно ${nf(S.fn.W, 1)}, хярс ${nf(S.fn.F, 1)} кг/км²`];
      L.forEach((t, q) => wrap(cx, t, 538, y + 6 + q * 46, 460, 21, { s: 16, w: 700, c: q === 3 ? "#1e3a8a" : "#0f172a" }, 2));
    });
  }
  function score() {
    const Lg = st.log, lv = Lg.find((r) => r[0] === 1 && Number.isFinite(r[4]) && r[4] > 0), wf = Lg.find((r) => r[0] === 0 && r[1] === 3 && r[4] > 50 && r[5] < -10);
    const fi = Lg.find((r) => r[0] === 0 && r[1] === 1 && r[4] >= 0), dr = Lg.find((r) => r[0] === 0 && r[1] === 2 && r[4] >= 0), Ks = new Set(Lg.filter((r) => r[0] === 0).map((r) => r[2]));
    const es = new Set(Lg.filter((r) => r[0] === 0).map((r) => r[3])), e1 = Lg.find((r) => r[0] === 0 && r[6] > 0);
    const sc = (lv ? 20 : 0) + (wf ? 20 : 0) + (fi ? 10 : 0) + (dr ? 10 : 0) + (Ks.size >= 2 ? 20 : 0) + (es.size >= 2 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(!!lv)} Лотка–Вольтерра: мөчлөгийн үеийг хэмжсэн (20)${lv ? ` — ${nf(lv[4], 1)} жил (онол ≈ 6.6)` : ""}<br>` +
      `${ok(!!wf)} Түлхүүр зүйл (чоно)-ийг хасаж трофик каскад хэмжсэн (20)${wf ? ` — зээр ${sgnS(wf[4])} %, өвс ${sgnS(wf[5])} %` : ""}<br>` +
      `${ok(!!fi)} Түймрийн дараах сэргэлт (10)${fi ? ` — ${nf(fi[4], 1)} жил` : ""}<br>${ok(!!dr)} Гангийн дараах сэргэлт (10)${dr ? ` — ${nf(dr[4], 1)} жил` : ""}<br>` +
      `${ok(Ks.size >= 2)} Даацыг ${Ks.size} утгаар харьцуулсан (≥ 2, 20)<br>${ok(es.size >= 2)} Шилжилтийн үр ашгийг ${es.size} утгаар туршсан (≥ 2, 20)` +
      (e1 ? ` — өвс → өвсөн тэжээлтэн ${nf(e1[6], 2)} %, → махчин ${nf(e1[7], 1)} % (лавлах 5–20 %, дундаж ≈ 10 %)` : ""));
    X.step(5);
  }
  return {
    title: "Экосистемийн тэнцвэр: хоол тэжээлийн сүлжээ, түлхүүр зүйл, сэргэлт",
    goal: "Тал хээрийн <b>хоол тэжээлийн сүлжээ</b> (өвс → үлийн цагаан оготно, цагаан зээр → хярс, чоно)-г загварчилж (Холлинг II, BIZ.sdyn): <b>Лотка–Вольтерра</b>-гийн мөчлөгийн үеийг " +
      "хэмжих; <b>түлхүүр зүйл</b> (чоно)-ийг хасахад үүсэх <b>трофик каскад</b>-ыг тооцох; <b>түймэр, ган</b>-гийн дараа экосистем сэргэх хугацааг хэмжих; <b>даац</b> ба " +
      "<b>шилжилтийн үр ашиг</b> (10 %-ийн дүрэм) тэнцвэрт хэрхэн нөлөөлөхийг харьцуулах.",
    kit: ["Тал хээрийн 3D загвар (≈ 3.8 × 3.8 км)", "Популяцийн загвар (RK4, 60 жил)", "Хоол тэжээлийн сүлжээний самбар", "Тооллогын хүснэгт", "Энергийн урсгалын тооцоо"],
    theory: "<b>Лотка–Вольтерра:</b> dV/dt = rV − aVF, dF/dt = e·aVF − mF — саармаг мөчлөг, үе T ≈ 2π/√(rm). <b>Даац:</b> ургамлын логистик өсөлт rG(1 − G/K). " +
      "<b>Холлинг II:</b> идэлт f = aN/(1 + ahN) — ханана.<br><b>Түлхүүр зүйл</b> — биомассаараа бага ч экосистемийн бүтцэд асар их нөлөөтэй (Пейн, 1966). Чоно цөөрөхөд зээр " +
      "олширч, өвсийг хэт идэж, оготно, хярс цөөрнө — дээрээс доош чиглэсэн <b>трофик каскад</b> (Йеллоустон).<br><b>Тогтвортой байдал:</b> эсэргүүцэл (нөлөөнд бага өөрчлөгдөх) ба " +
      "сэргэлт (буцаж тэнцвэрт орох хугацаа). <b>10 %-ийн дүрэм</b> (Линдеман, 1942): шилжилтийн үр ашиг = идэлтийн хувь × шингээлт × өсөлтийн үр ашиг ≈ 5–20 %.<br>" +
      "Параметрүүд — сургалтын утга (биомасс кг/км², өвс т/км²).",
    safety: "Компьютерийн загвар. Хээрийн тооллогод: мэрэгчийн нүхэнд гараа бүү хий (тарваган тахал — бүс нутгийн хорио цээрийг мөрд), чоно, нохойноос болгоомжил, " +
      "түймрийн үед салхины эсрэг тал руу бүү яв.",
    steps: ["«Тоглуулах»-аар 60 жилийн динамикийг 3D ба самбар дээр ажиглана.", "«Лотка–Вольтерра» загварыг сонгож мөчлөгийн үеийг бүртгэнэ.",
      "Сүлжээнд «Чоно устгах» — трофик каскадыг бүртгэнэ.", "«Түймэр», «Ган»-гийн дараах сэргэх хугацааг бүртгэнэ.",
      "Даац K ба шилжилтийн үр ашиг e-г өөрчилж тэнцвэр, 10 %-ийн дүрмийг харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [{ k: "model", n: "Загвар", opts: MDB, v: "web" }, { k: "ev", n: "Нөлөө (туршилт)", opts: EVB, v: "none" }, { k: "te", n: "Нөлөөний жил", u: "жил", min: 5, max: 40, step: 1, v: 20 },
      { k: "K", n: "Ургамлын даац K", u: "т/км²", min: 40, max: 300, step: 10, v: 150 }, { k: "e", n: "Шилжилтийн үр ашиг e", u: "%", min: 6, max: 20, step: 1, v: 10 }],
    actions: [{ k: "rec", n: "Үр дүн бүртгэх", icon: "rec", pri: true }, { k: "play", n: "Тоглуулах", icon: "play" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Жил", y: "Хэмжээ, тэнцвэрийн %", type: "line", series: SPB.map((q) => ({ n: q[1], c: q[2] })) },
    cols: ["Загвар", "Нөлөө", "K, т/км²", "e, %", "Үр дүн 1", "Үр дүн 2", "Үр дүн 3"],
    view: VIEW(K, { dy: 0.75, ty: 1.0, tz: -2.5, h: 11 }),
    reset() { if (!built) build(); st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); compute(); },
    onParam(k) { if (!built) return; compute(); X.step(0); },
    onAction(k) {
      if (!built) return;
      if (k === "play") { tc = 0; play = true; yr = -1; X.note("60 жилийг тоглуулж байна"); return; }
      if (k === "chk") { score(); return; }
      if (k !== "rec") return; const c = cfg(), lvm = c.m === "lv" ? 1 : 0, ei = EVK.indexOf(c.ev); let r, cells;
      if (lvm) { r = [1, 0, c.K / 1000, Math.round(c.e * 100), +fin3(S.per), +fin3(S.vmx), +fin3(S.vmn), 0]; cells = ["ЛВ", "—", "—", nf(c.e * 100, 0), `Үе ${nf(S.per, 1)} жил`, `V ${nf(S.vmn, 0)}–${nf(S.vmx, 0)}`,
        "саармаг мөчлөг"]; X.step(1); }
      else if (c.ev === "wolf") { r = [0, 3, c.K / 1000, Math.round(c.e * 100), +fin3(S.dZ), +fin3(S.dG), +fin3(S.dF), 0]; cells = ["Сүлжээ", "Чоно устгах", c.K / 1000, nf(c.e * 100, 0), `Зээр ${sgnS(S.dZ)} %`,
        `Өвс ${sgnS(S.dG)} %`, `Хярс ${sgnS(S.dF)} %`]; X.step(2); }
      else if (c.ev === "fire" || c.ev === "drought") { r = [0, ei, c.K / 1000, Math.round(c.e * 100), Number.isFinite(S.tr) ? +S.tr.toFixed(2) : -1, +fin3(S.gmn), 0, 0];
        cells = ["Сүлжээ", EVB[ei][1], c.K / 1000, nf(c.e * 100, 0), `Сэргэлт ${Number.isFinite(S.tr) ? nf(S.tr, 1) + " жил" : "> 60 жил"}`, `Өвс доод ${nf(S.gmn, 0)} %`, "—"]; X.step(3); }
      else { r = [0, 0, c.K / 1000, Math.round(c.e * 100), +fin3(S.fn.W), +fin3(S.fn.Z), +fin3(S.te12 * 100), +fin3(S.te23 * 100)];
        cells = ["Сүлжээ", "—", c.K / 1000, nf(c.e * 100, 0), `Чоно ${nf(S.fn.W, 1)} кг/км²`, `Шилжилт ${nf(S.te12 * 100, 2)} / ${nf(S.te23 * 100, 1)} %`, `Зээр ${nf(S.fn.Z, 0)}`]; X.step(4); }
      st.log.push(r); if (st.log.length > 40) st.log.shift(); X.row(cells);
    },
    tick(dt, t) {
      if (!built || !R) return; dt = clamp(dt, 0, 0.05);
      if (play) { tc = Math.min(60, tc + dt * 7); if (tc >= 60) play = false; frame(false); }
      const c = cfg();
      for (const k of ["V", "Z", "F", "W"]) { const A = an[k]; for (let q = 0; q < A.n; q++) { const o = A.I[q]; o.a += (Math.sin(t * 0.7 + q * 1.7) * 0.9) * dt; o.x += Math.cos(o.a) * o.v * dt;
        o.y += Math.sin(o.a) * o.v * dt;
        if (o.x < 3 || o.x > 61) { o.a = Math.PI - o.a; o.x = clamp(o.x, 3, 61); } if (o.y < 3 || o.y > 61) { o.a = -o.a; o.y = clamp(o.y, 3, 61); }
        const p = wpos(o.x, o.y); A.h.set(q, p[0], p[1], p[2], o.s, -o.a); } }
      void c;
    },
    read() {
      if (!S) return []; const c = cfg();
      if (S.lv) return [["Загвар", "Лотка–Вольтерра"], ["Мөчлөгийн үе", nf(S.per, 1), "жил"], ["Оготно (хамгийн их)", nf(S.vmx, 0), "кг/км²"], ["Хярс (дундаж)", nf(S.eq.F, 1), "кг/км²"], ["Бүртгэл",
        String(st.log.length)]];
      return [["Нөлөө", EVB[EVK.indexOf(c.ev)][1]], ["Өвс (60-р жил)", nf(S.fn.G / 1000, 0), "т/км²"], ["Зээр (60-р жил)", nf(S.fn.Z, 0), "кг/км²"], ["Чоно (60-р жил)", nf(S.fn.W, 1), "кг/км²"],
        ["Шилжилт 1→2 / 2→3", `${nf(S.te12 * 100, 2)} / ${nf(S.te23 * 100, 1)}`, "%"], ["Сэргэх хугацаа", Number.isFinite(S.tr) ? nf(S.tr, 1) : "—", "жил"], ["Бүртгэл", String(st.log.length)]];
    },
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) { if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [r[0] ? 1 : 0, Math.round(num(r[1], 0, 3, 0)), num(r[2], 0, 1000, 150), num(r[3], 0, 100, 10),
        num(r[4], -1e6, 1e6, 0), num(r[5], -1e6, 1e6, 0), num(r[6], -1e6, 1e6, 0), num(r[7], -1e6, 1e6, 0)]); if (built && !R) compute(); },
    dispose() {},
  };
};
const fin3 = (v) => (Number.isFinite(v) ? +v.toFixed(3) : 0);

/* ======================= human — хүний нөлөө ба хамгаалах арга хэмжээ: нуурын сав газрын хувилбарын загвар ======================= */
// сав газар 5000 км²; хүн ам — мянга; газар — км²; нуурын эзэлхүүн — сая м³; P — тонн; загас — тонн; мөнгө — тэрбум ₮ (сургалтын утга)
const HMS = [["trt", "Цэвэрлэх байгууламж", 80, 3, "#2563eb"], ["zon", "Хамгаалалтын бүс (эргийн зурвас)", 0, 1.5, "#16a34a"], ["sav", "Усалгааны ус хэмнэх (дусал)", 60, 1, "#0891b2"],
  ["quo", "Загасны квот", 0, 0.4, "#7c3aed"], ["ref", "Ой нөхөн сэргээх", 0, 1.2, "#65a30d"]], HMK = HMS.map((m) => m[0]), HA = 5000;
const humCost = (c) => HMS.reduce((s, m) => s + (c[m[0]] ? m[2] + m[3] * 50 : 0), 0);
function humRun(c) {
  return sdyn({ stocks: { Pop: 200, Ag: 600, U: 60, Fo: 1500, V: 1200, Pm: 36, Fi: 780 },
    aux: (s) => { const Vr = Math.max(0.01, s.V / 1200), A23 = Math.pow(Vr, 2 / 3), AL = 120 * A23, Pa = Math.max(0, HA - s.Ag - s.U - s.Fo - AL), TP = s.Pm / Math.max(1, s.V) * 1000;
      const tsi = 14.42 * Math.log(Math.max(0.5, TP)) + 4.15, dead = 60 * sstep(50, 75, tsi), Kf = 2000 * (0.6 + 0.4 * sstep(5, 30, TP)) * clamp(1 - dead / 60, 0.05, 1) * Math.min(1, Vr);
      const Fe0 = 0.0015 * s.Pop, Fe = c.quo ? Math.min(0.2, Fe0) : Fe0, Wd = s.Ag * 0.4 * (c.sav ? 0.6 : 1) + s.Pop * 0.055, E = 96 * A23, Out = 400 * Vr * Vr;
      const Ld = s.Pop * 0.08 * (c.trt ? 0.15 : 1) + s.Ag * 0.015 * (c.zon ? 0.5 : 1) + 0.0012 * (s.Fo + Pa), FP = s.Pop * 1000 * c.fp, BC = (s.Ag * 3 + s.Fo * 1.5 + Pa * 0.5 + AL * 0.5) * 100, ct = Fe * s.Fi;
      const ES = ct * 0.02 + 12 * clamp((70 - tsi) / 30, 0, 1) * Math.min(1, Vr) + 0.03 * s.Pop * (1 - sstep(50, 75, tsi)) + s.Fo * 0.004;
      return { Vr, AL, Pa, TP, tsi, dead, Kf, Fe, Wd, E, Out, Ld, FP, BC, ov: FP / BC, ct, ES, drop: 20 * (1 - Math.cbrt(Vr)) }; },
    flows: (s, a) => ({ Pop: s.Pop * c.pg / 100, Ag: a.Pa > 50 ? 0.1 * (3 * s.Pop - s.Ag) : Math.min(0, 0.1 * (3 * s.Pop - s.Ag)), U: 0.1 * (0.3 * s.Pop - s.U),
      Fo: -0.002 * s.Fo * (s.Pop / 200) * (c.zon ? 0.3 : 1) + (c.ref && a.Pa > 20 ? 12 : 0), V: 750 - a.Wd - a.E - a.Out, Pm: a.Ld - s.Pm * (0.5 + a.Out / Math.max(50, s.V)),
      Fi: 0.5 * s.Fi * (1 - s.Fi / Math.max(1, a.Kf)) - a.Fe * s.Fi }), dt: 0.25, T: 50 });
}
function humStats(R, Rb) {
  const i = R.n - 1, a = (k, j = i) => R.a[k][j]; let oy = -1; for (let j = 0; j < R.n; j++) if (R.a.ov[j] > 1) { oy = R.t[j]; break; }
  const sum = (Q) => Q.a.ES.reduce((x, y) => x + y, 0) * Q.dt;
  return { pop: R.s.Pop[i], ov: a("ov"), oy, tsi: a("tsi"), tsiB: Rb.a.tsi[i], drop: a("drop"), dropB: Rb.a.drop[i], fk: R.s.Fi[i] / Math.max(1, a("Kf")), fi: R.s.Fi[i], dead: a("dead"),
    fo: R.s.Fo[i], es: sum(R), ben: sum(R) - sum(Rb) };
}
const tsiCol = (t) => (t < 40 ? "#2563eb" : t < 50 ? mixc("#2563eb", "#0f9f8f", (t - 40) / 10) : t < 70 ? mixc("#0f9f8f", "#65a30d", (t - 50) / 20) : mixc("#65a30d", "#6b5b1f", clamp((t - 70) / 20, 0, 1)));
M.human = (X, K, B, G) => {
  const P = X.p, SM = K.small, LOW = G.low, st = { seed: seed0(), log: [] }, bd = mkBoard(G, K, "Хүний нөлөө — самбар"), size = SM ? 5.8 : 9.6, at = SM ? [0, 0, -4.1] : [-3.05, 0, 0.1];
  let g0, Tr, N = 0, zs, byA, byD, byT, cls, z0lvl = 0, lvl = 0, wat, trees, tpos, city, lots, boats, bpos, plant, lblY, lblL, R = null, Rb = null, S = null, tc = 0, play = false, yr = -1, built = false;
  const cfg = () => { const c = { pg: clamp(+P.pg, 0, 3), fp: clamp(+P.fp, 1, 6) }; HMK.forEach((k) => { c[k] = P[k] ? 1 : 0; }); return c; };
  const LC = { lake: [37, 99, 235], bed: [222, 210, 170], urb: [148, 148, 160], for: [52, 110, 60], ag: [214, 186, 92], pas: [150, 170, 96] };
  const colF = (z, i, j) => { const k = j * g0.w + i, q = cls ? cls[k] : 5; return q === 0 ? LC.lake : q === 1 ? LC.bed : q === 2 ? LC.urb : q === 3 ? LC.for : q === 4 ? LC.ag : LC.pas; };
  const wp = (i, j) => [at[0] - Tr.W / 2 + Tr.W * i / (g0.w - 1), at[1] + Tr.yOf(GK.bil(g0, i, j)), at[2] - Tr.D / 2 + Tr.D * j / (g0.h - 1)];
  function build() {
    g0 = GK.terrain(hash(17, "hum"), { n: 65, kind: "basin", cell: 1100 }); N = g0.w * g0.h; const sH = size / (64 * 1100);
    Tr = G.terrain(g0, { size, hx: 0.0042 / sH, at, color: colF, tag: "Нуурын сав газар (≈ 70 × 70 км; нуурыг томруулж харуулав)" });
    const idx = Array.from({ length: N }, (_, k) => k); byA = idx.slice().sort((a, b) => g0.a[a] - g0.a[b]); byD = byA.slice().reverse(); zs = byA.map((k) => g0.a[k]);
    z0lvl = zs[Math.floor(N * 0.1)]; let tk = byA.find((k) => g0.a[k] > z0lvl + 15) ?? byA[0]; const ti = tk % g0.w, tj = Math.floor(tk / g0.w);
    byT = idx.slice().sort((a, b) => Math.hypot(a % g0.w - ti, Math.floor(a / g0.w) - tj) - Math.hypot(b % g0.w - ti, Math.floor(b / g0.w) - tj)); cls = new Uint8Array(N).fill(5);
    wat = G.water(Tr.W * 0.999, Tr.D * 0.999, 0, { color: "#2563eb", opacity: 0.86, at }); X.tag(wat, "Нуур — өнгө нь шим тэжээлийн төлөв (TSI)");
    const Rr = rx(hash(17, "humt")), NT = LOW ? 160 : 320; trees = G.trees(NT, { kind: "conifer" }); tpos = byD.slice(0, Math.round(N * 0.45)).filter(() => Rr() < 0.35).slice(0, NT).map((k) => [k, Rr() - 0.5,
      Rr() - 0.5, 0.18 + 0.1 * Rr()]);
    const [tx0, ty0, tz0] = wp(ti, tj); lots = []; for (let q = 0; q < 36; q++) { const a = q * 2.4, r = 0.12 + 0.055 * Math.sqrt(q) * 2.2; lots.push({ x: tx0 + Math.cos(a) * r, z: tz0 + Math.sin(a) * r,
      w: 0.0001, d: 0.0001, h: 0.01, c: "#cbd5e1" }); }
    city = G.city(lots); city.g.position.y = ty0; X.tag(city.g, "Хот, суурин");
    plant = X.add(X.box(0.22, 0.08, 0.16, "#1d4ed8", { r: 0.4 }), tx0 + 0.42, ty0 + 0.04, tz0 + 0.3); X.tag(plant, "Цэвэрлэх байгууламж");
    boats = herd(K, "boat", 8); bpos = byA.slice(0, Math.round(N * 0.03)).filter((_, q) => q % 7 === 0).slice(0, 8); X.tag(boats.g, "Загас агнуурын завь");
    lblY = K.label("", [at[0], 2.4, at[2] - Tr.D / 2], { cls: "big", wide: true }); lblL = K.label("Хот", [tx0, ty0 + 0.6, tz0], {}); built = true; void ty0;
  }
  const v = (Q, k, j) => (Q.s[k] ? Q.s[k][j] : Q.a[k][j]);
  function compute() { const c = cfg(), b = { pg: c.pg, fp: c.fp }; R = humRun(c); Rb = humRun(b); S = humStats(R, Rb); S.cost = humCost(c); tc = 0; play = true; yr = -1;
    X.plotClear(); const ser = [["ov", 100], ["tsi", 1], ["drop", 10]]; ser.forEach(([k, f], si) => { const pts = []; for (let j = 0; j < R.n; j += 4) pts.push([2025 + R.t[j], +(R.a[k][j] * f).toFixed(2)]);
      X.plotSet(si, pts); });
    frame(true); }
  function frame(force) {
    const j = clamp(Math.round(tc / R.dt), 0, R.n - 1), y = Math.floor(tc); if (!force && y === yr) return; yr = y; const a = (k) => R.a[k][j], s = (k) => R.s[k][j];
    const fL = clamp(a("AL") / 1200, 0.004, 0.2); lvl = zs[Math.min(N - 1, Math.floor(N * fL))]; const nl = Math.floor(N * fL), land = N - nl, sc = land / (HA - a("AL"));
    cls.fill(255); for (let q = 0; q < N; q++) { const z = g0.a[q]; if (z < lvl) cls[q] = 0; else if (z < z0lvl) cls[q] = 1; }
    const take = (ord, n, k) => { let m = 0; for (let q = 0; q < N && m < n; q++) { const id = ord[q]; if (cls[id] === 255) { cls[id] = k; m++; } } };
    take(byT, Math.round(s("U") * sc), 2); take(byD, Math.round(s("Fo") * sc), 3); take(byA, Math.round(s("Ag") * sc), 4); for (let q = 0; q < N; q++) if (cls[q] === 255) cls[q] = 5;
    Tr.recolor(colF); const ts = a("tsi"); wat.position.y = at[1] + Tr.yOf(lvl) + 0.004; wat.material.color.set(tsiCol(ts));
    tpos.forEach(([k, dx, dz, sz], q) => { if (cls[k] === 3) { const i = k % g0.w + dx, jj = Math.floor(k / g0.w) + dz, p = wp(i, jj); trees.set(q, p[0], p[1], p[2], sz, 0); } else trees.hide(q); });
    const nU = Math.round(36 * clamp(s("U") / 165, 0.05, 1)); lots.forEach((L0, q) => city.set(q, q < nU ? { w: 0.07 + (q % 3) * 0.02, d: 0.07, h: 0.06 + 0.12 * ((q * 37) % 10) / 10 } : { w: 0.0001, d: 0.0001,
      h: 0.01 }));
    plant.visible = !!cfg().trt; const nb = Math.round(8 * clamp(a("Fe") * R.s.Fi[j] / 400, 0, 1));
    bpos.forEach((k, q) => { if (q < nb && cls[k] === 0) { const p = wp(k % g0.w, Math.floor(k / g0.w)); boats.set(q, p[0], wat.position.y, p[2], 0.13, q * 1.3); } else boats.hide(q); });
    lblY.set(`${2025 + y} он · TSI ${nf(ts, 0)} · ул мөр/даац ${nf(a("ov"), 2)}`); drawB(j);
  }
  function drawB(j) {
    const c = cfg(), A = (k) => R.a[k][j];
    bd.draw(`Сав газрын хувилбар — ${2025 + Math.floor(tc)} он`, (cx) => {
      let y = panel(cx, 12, 58, 500, 556, { t: "Динамик (2025–2075)", s: 19 }); const pl = (k, f, yr2, nm, col, ln) => { const ser = [R, Rb].map((Q, q) => { const pts = []; for (let i = 0; i < Q.n;
        i += 2) pts.push([2025 + Q.t[i], v(Q, k, i) * f]);
        return { pts, c: q ? "#94a3b8" : col, n: q ? "Арга хэмжээгүй" : nm, w: q ? 2 : 3.5, dash: q ? [6, 5] : null }; }); plot(cx, 16, y, 492, 124, ser, { xr: [2025, 2075], yr: yr2, s: 13,
          lines: [{ x: 2025 + tc, c: "#0f172a" }, ...ln] }); y += 128; };
      pl("ov", 1, [0, 2], "Ул мөр / биочадавх", "#dc2626", [{ y: 1, c: "#dc2626" }]); pl("tsi", 1, [30, 95], "Нуурын TSI", "#65a30d", [{ y: 50, c: "#0f9f8f" }, { y: 70, c: "#a16207" }]);
      pl("drop", 1, [-2, 8], "Түвшин буурсан, м", "#0891b2", []); pl("Fi", 1, [0, 1400], "Загас, т", "#7c3aed", []);
      y = panel(cx, 524, 58, 488, 262, { t: "Одоогийн төлөв", s: 18 }); const L = [["Хүн ам", `${nf(R.s.Pop[j], 0)} мянга`], ["Ул мөр / биочадавх", nf(A("ov"), 2)],
        ["Нуур: TSI / P", `${nf(A("tsi"), 0)} / ${nf(A("TP"), 0)} мкг/л`], ["Хүчилтөрөгчгүй ёроол", `${nf(A("dead"), 0)} %`], ["Түвшин буурсан", `${nf(A("drop"), 2)} м`],
        ["Загас (даацын %)", `${nf(R.s.Fi[j] / Math.max(1, A("Kf")) * 100, 0)} %`], ["Ой", `${nf(R.s.Fo[j], 0)} км²`]];
      L.forEach(([k, t], q) => { T0(cx, k, 540, y + 10 + q * 29, 16, "#334155", { w: 700 }); T0(cx, t, 1000, y + 10 + q * 29, 16, "#0f172a", { a: "right", w: 800 }); });
      y = panel(cx, 524, 330, 488, 284, { t: "Зардал ба үр ашиг (50 жил, тэрбум ₮)", s: 18 });
      const ms = HMS.filter((m) => c[m[0]]); if (!ms.length) { wrap(cx, "Арга хэмжээ сонгоогүй — суурь (BAU) хувилбар. Хамгаалах арга хэмжээг асааж зардал, үр ашгийг харьцуулна уу.", 540, y + 14, 456, 22,
        { s: 16 }, 4); return; }
      const mx = Math.max(S.cost, S.ben, 1); KIT.bars(cx, 540, y + 4, 456, 96, [["Зардал", S.cost, "#dc2626", nf(S.cost, 0)], ["Үр ашиг", Math.max(0, S.ben), "#16a34a", nf(S.ben, 0)]], { s: 16, max: mx });
      T0(cx, `Үр ашиг / зардал = ${nf(S.ben / Math.max(1, S.cost), 2)}`, 540, y + 120, 18, S.ben >= S.cost ? "#15803d" : "#b91c1c", { w: 800 });
      wrap(cx, ms.map((m) => m[1]).join(", "), 540, y + 150, 456, 20, { s: 14, c: "#475569" }, 3);
      wrap(cx, "Үр ашиг = экосистемийн үйлчилгээ (загас, аялал жуулчлал, ундны ус, ой)-ний арга хэмжээгүй хувилбараас илүү гарсан дүн.", 540, y + 214, 456, 19, { s: 13, c: "#64748b" }, 3);
    });
  }
  function score() {
    const Lg = st.log, bau = Lg.find((r) => r[0] === 0 && r[3] > 0), tr = Lg.find((r) => r[0] & 1 && r[6] - r[5] >= 5), sv = Lg.find((r) => r[0] & 4 && r[8] > 0.5 && r[7] < r[8] * 0.5);
    const qo = Lg.find((r) => r[0] & 8 && r[9] >= 0.5), su = Lg.find((r) => r[4] <= 1 && r[5] < 55 && r[7] < 2 && r[9] >= 0.4);
    const sc = (bau ? 20 : 0) + (tr ? 20 : 0) + (sv ? 15 : 0) + (qo ? 15 : 0) + (su ? 30 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(!!bau)} Арга хэмжээгүй (BAU) хувилбарт ул мөр даацаас хэтрэх онийг олсон (20)${bau ? ` — ${2025 + Math.round(bau[3])} он` : ""}<br>` +
      `${ok(!!tr)} Цэвэрлэх байгууламж TSI-г ≥ 5-аар бууруулсан (20)${tr ? ` — ${nf(tr[6], 0)} → ${nf(tr[5], 0)}` : ""}<br>` +
      `${ok(!!sv)} Ус хэмнэлт нуурын түвшний бууралтыг хоёр дахин багасгасан (15)${sv ? ` — ${nf(sv[8], 1)} → ${nf(sv[7], 1)} м` : ""}<br>` +
      `${ok(!!qo)} Квоттой үед загасны нөөц даацын ≥ 50 % (15)<br>${ok(!!su)} Тогтвортой хувилбар: ул мөр ≤ 1, TSI < 55, түвшин < 2 м буурсан, загас ≥ 40 % (30)` +
      (su ? ` — үр ашиг/зардал ${nf(su[11] / Math.max(1, su[10]), 2)}` : " — зөвхөн техник хангалтгүй: хүн амын өсөлт, хэрэглээ (ул мөр)-г ч бууруулах хэрэгтэй"));
    X.step(5);
  }
  return {
    title: "Хүний нөлөө: нуурын сав газрын газар ашиглалт, бохирдол ба хамгаалах арга хэмжээ",
    goal: "Нуурын сав газарт <b>хүн амын өсөлт</b>, <b>газар ашиглалт</b>, усалгаа, бохир ус, загас агнуур 50 жилд нуурыг хэрхэн өөрчлөхийг (<b>эвтрофикаци</b>: P → замаг → O₂ ↓ → " +
      "«үхмэл бүс», нуур агших, загасны нөөц сүйрэх) хувилбараар загварчилж; <b>экологийн ул мөр</b>-ийг биочадавхтай харьцуулж; <b>хамгаалах арга хэмжээ</b>-ний " +
      "зардал, үр ашгийг тооцох.",
    kit: ["Сав газрын 3D загвар (газар ашиглалтын ангилал)", "Хувилбарын загвар (50 жил, RK4)", "Нуурын шим тэжээлийн индекс (Карлсон)", "Экологийн ул мөрийн тооцоо", "Зардал–үр ашгийн самбар"],
    theory: "<b>Эвтрофикаци:</b> фосфорын ачаалал ↑ → TP ↑ → хлорофилл, замаг ↑ → ёроолд задрал → O₂ шавхагдах (гипокси) → загас үхэх. TSI = 14.42·ln TP + 4.15 (Карлсон): " +
      "&lt; 40 олиготроф, 40–50 мезотроф, 50–70 эвтроф, &gt; 70 гипертроф.<br><b>Усны тэнцэл:</b> ΔV = орох урсац − ус ашиглалт − ууршилт − гарах урсац — усалгаа нуурыг " +
      "агшаадаг (Арал тэнгис).<br><b>Экологийн ул мөр</b> (га/хүн) ба <b>биочадавх</b> (газрын бүтээмж): харьцаа &gt; 1 бол хэтрэлт — нөөцийг нөхөн сэргэхээс хурдан хэрэглэж байна.<br>" +
      "<b>Загасны нөөц:</b> логистик өсөлт, агнуур F &gt; r/2 бол хэт агнуур. Бүх тоо — сургалтын утга.",
    safety: "Компьютерийн загвар. Хээрийн ажилд: замаг цэцэглэсэн (ногоон, үнэртэй) усанд бүү ор, бүү уу — цианобактерийн хор; бохир усны ойролцоо бээлий өмс.",
    steps: ["Арга хэмжээгүйгээр «Тоглуулах» — газар ашиглалт, нуурын өнгө, түвшин өөрчлөгдөхийг ажиглана.", "Ул мөр биочадавхаас хэтрэх онийг бүртгэнэ.",
      "Цэвэрлэх байгууламж, ус хэмнэлтийг тус тусад нь асааж бүртгэнэ.", "Загасны квот, хамгаалалтын бүс, ой нөхөн сэргээлтийг туршина.",
      "Хүн амын өсөлт, нэг хүний ул мөрийг өөрчилж тогтвортой хувилбар олно.", "«Дүгнэлт» — оноо, зардал ба үр ашиг."],
    params: [{ k: "pg", n: "Хүн амын өсөлт", u: "%/жил", min: 0, max: 3, step: 0.1, v: 2 }, { k: "fp", n: "Нэг хүний ул мөр", u: "га", min: 1, max: 6, step: 0.1, v: 2 },
      ...HMS.map((m) => ({ k: m[0], n: m[1], bool: true, v: false }))],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх", icon: "rec", pri: true }, { k: "play", n: "Тоглуулах", icon: "play" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Он", y: "Ул мөр/даац ×100, TSI, түвшин ×10 м", type: "line", series: [{ n: "Ул мөр/даац ×100", c: "#dc2626" }, { n: "TSI", c: "#65a30d" }, { n: "Түвшин буурсан ×10 м", c: "#0891b2" }] },
    cols: ["Арга хэмжээ", "Өсөлт, %", "Хэтрэлт (он)", "TSI 2075", "Түвшин ↓, м", "Загас, % K", "Үр ашиг/зардал"],
    view: VIEW(K, { dy: 0.8, ty: 1.0, tz: -2.5, h: 11 }),
    reset() { if (!built) build(); st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); compute(); },
    onParam() { if (!built) return; compute(); X.step(0); },
    onAction(k) {
      if (!built) return;
      if (k === "play") { tc = 0; play = true; yr = -1; X.note("2025–2075 онуудыг тоглуулж байна"); return; }
      if (k === "chk") { score(); return; }
      if (k !== "rec") return; const c = cfg(), fl = HMK.reduce((s, m, q) => s + (c[m] ? 1 << q : 0), 0);
      const r = [fl, c.pg, c.fp, S.oy, +fin3(S.ov), +fin3(S.tsi), +fin3(S.tsiB), +fin3(S.drop), +fin3(S.dropB), +fin3(S.fk), +fin3(S.cost), +fin3(S.ben)];
      st.log.push(r); if (st.log.length > 40) st.log.shift();
      X.row([fl ? HMS.filter((m) => c[m[0]]).map((m) => m[1].split(" ")[0]).join(", ") : "Байхгүй (BAU)", nf(c.pg, 1), S.oy >= 0 ? String(2025 + Math.round(S.oy)) : "хэтрээгүй",
        nf(S.tsi, 0), nf(S.drop, 2), nf(S.fk * 100, 0), fl ? nf(S.ben / Math.max(1, S.cost), 2) : "—"]);
      X.step(!fl ? 1 : c.trt || c.sav ? 2 : c.pg < 1.5 || c.fp < 2 ? 4 : 3);
      X.note(`TSI ${nf(S.tsi, 0)} (арга хэмжээгүй ${nf(S.tsiB, 0)}), түвшин ${nf(S.drop, 1)} м буурна, ул мөр/даац ${nf(S.ov, 2)}`);
    },
    tick(dt, t) {
      if (!built || !R) return; dt = clamp(dt, 0, 0.05);
      if (play) { tc = Math.min(50, tc + dt * 6); if (tc >= 50) play = false; frame(false); }
      void t;
    },
    read() { if (!S) return []; return [["Хүн ам (2075)", nf(S.pop, 0), "мянга"], ["Ул мөр / биочадавх", nf(S.ov, 2)], ["TSI (2075)", nf(S.tsi, 0)], ["Түвшин буурсан", nf(S.drop, 2), "м"],
      ["Загас", nf(S.fk * 100, 0), "% даацын"], ["Зардал / үр ашиг", `${nf(S.cost, 0)} / ${nf(S.ben, 0)}`, "тэрбум ₮"], ["Бүртгэл", String(st.log.length)]]; },
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) { if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 12).map((r) => [Math.round(num(r[0], 0, 31, 0)), num(r[1], 0, 3, 2), num(r[2], 1, 6, 2), num(r[3], -1, 50, -1),
        ...r.slice(4, 12).map((x) => num(x, -1e6, 1e6, 0))]); },
    dispose() {},
  };
};

/* ======================= res — байгалийн нөөцийн дэлхийн ба бүс нутгийн тархалт, хангамжийн хугацаа ======================= */
// бүс: Ази, Европ (Оросыг оруулаад), Африк, Хойд Америк, Өмнөд Америк, Австрали ба Далайн орнууд; тоо — ойролцоо, 2020-иод он (сургалтын утга)
const RG = [["world", "Дэлхий"], ["asia", "Ази"], ["europe", "Европ (Оросыг оруулаад)"], ["africa", "Африк"], ["nam", "Хойд Америк"], ["sam", "Өмнөд Америк"], ["aus", "Австрали, Далайн орнууд"]];
const RGK = RG.map((r) => r[0]), RGS = ["Ази", "Европ", "Африк", "Х.Амер", "Ө.Амер", "Австр"];
const CLS3 = [["ren", "Шавхагдашгүй (сэргээгдэх)"], ["cond", "Нөхцөлтэй сэргээгдэх"], ["non", "Сэргээгдэхгүй"]], CLK = CLS3.map((c) => c[0]);
const RS = [
  { k: "forest", n: "Ой", u: "сая га", cl: "cond", col: "#15803d", r: 0.04, v: [623, 1017, 637, 753, 844, 185], txt: "Ойн талбай: Европт Оросын тайга, Өмнөд Америкт Амазон",
    st: [[-4, -62, "Амазон"], [0, 22, "Конгогийн ай сав"], [60, 100, "Сибирийн тайга"], [55, -100, "Канадын тайга"], [0, 113, "Калимантан"]] },
  { k: "water", n: "Цэнгэг ус", u: "км³/жил", cl: "cond", col: "#0284c7", r: 1, v: [12000, 6600, 4000, 7000, 17700, 1700], w: [2500, 330, 230, 600, 270, 26],
    txt: "Жил бүр сэргэх урсац; ашиглалт/урсац > 40 % — усны их дутагдал",
    st: [[-2, -55, "Амазон"], [-2, 17, "Конго"], [62, 89, "Енисей"], [31, 112, "Янцзы"], [53.5, 108, "Байгал нуур"]] },
  { k: "land", n: "Тариалангийн газар", u: "сая га", cl: "cond", col: "#a16207", r: 0.02, v: [480, 280, 250, 220, 130, 50], pop: [4750, 745, 1460, 600, 435, 45], txt: "Хөрс 1 см үүсэхэд зуу зуун жил; элэгдэл, цөлжилт",
    st: [[41, -98, "Их тал"], [49, 33, "Хар шороон бүс"], [26, 82, "Ганга мөрний тал"], [-35, -62, "Пампас"], [36, 116, "Хойд Хятадын тал"]] },
  { k: "solar", n: "Нарны энерги", u: "кВт·ц/м²·жил", cl: "ren", col: "#f59e0b", v: [1500, 1100, 2100, 1500, 1700, 1900], avg: 1, txt: "Дундаж нарны цацраг — хэрэглээнээс үл хамааран шавхагдахгүй",
    st: [[23, 10, "Сахар"], [-24, -69, "Атакама"], [23, 46, "Арабын хойг"], [-25, 133, "Австралийн төв"], [43, 105, "Говь"]] },
  { k: "oil", n: "Газрын тос", u: "млрд баррель", pu: "млрд баррель/жил", cl: "non", col: "#334155", v: [990, 40, 125, 243, 324, 3], p: [18.3, 1.5, 3.1, 8.9, 2.4, 0.15],
    txt: "Азийн нөөцийн ихэнх нь Персийн буланд", st: [[26, 51, "Персийн булан"], [8, -64, "Ориноко"], [61, 73, "Баруун Сибирь"], [57, -111, "Альберта"], [31, -102, "Пермийн сав"]] },
  { k: "gas", n: "Байгалийн хий", u: "трлн м³", pu: "трлн м³/жил", cl: "non", col: "#7c3aed", v: [130, 13, 13, 15, 8, 2.4], p: [1.87, 0.39, 0.24, 1.13, 0.17, 0.15], txt: "Орос, Иран, Катар — дэлхийн нөөцийн тал орчим",
    st: [[70, 70, "Ямал"], [26.5, 52, "Өмнөд Парс"], [37.5, 61.5, "Галкыныш"], [41, -78, "Аппалач"], [-20, 116, "Хойд-баруун тавцан"]] },
  { k: "coal", n: "Нүүрс", u: "млрд т", pu: "млрд т/жил", cl: "non", col: "#1f2937", v: [470, 140, 15, 257, 14, 150], p: [5.9, 0.5, 0.27, 0.68, 0.09, 0.5],
    txt: "Хамгийн урт хангамжтай чулуужсан түлш, гэхдээ хамгийн их CO₂",
    st: [[37.5, 112, "Шаньси"], [44, -106, "Паудер Ривер"], [-23, 148, "Боуэны сав"], [54, 87, "Кузбасс"], [43.6, 105.5, "Тавантолгой"]] },
  { k: "cu", n: "Зэс", u: "сая т", pu: "сая т/жил", cl: "non", col: "#c2410c", v: [150, 40, 60, 120, 300, 95], p: [3.8, 0.6, 2.6, 2.4, 8.3, 0.9],
    txt: "Эрчим хүчний шилжилтэд (утас, мотор) эрэлт өснө; дахин боловсруулж болно",
    st: [[-24.3, -69.1, "Эскондида"], [-15, -72, "Андын бүс"], [43, 106.9, "Оюу толгой"], [-11, 27, "Катанга"], [33, -111, "Аризона"]] }];
const RSK = RS.map((r) => r.k);
const rsum = (a) => a.reduce((s, x) => s + x, 0);
function resCalc(R0, ri, g, h) {
  const v = ri ? R0.v[ri - 1] : R0.avg ? rsum(R0.v) / 6 : rsum(R0.v), o = { v, share: ri && !R0.avg ? v / rsum(R0.v) * 100 : 100 };
  if (R0.cl === "non") { const p = ri ? R0.p[ri - 1] : rsum(R0.p), rp = v / Math.max(1e-9, p), gg = g / 100; o.p = p; o.rp = rp; o.dyn = gg > 0 ? Math.log(1 + gg * rp) / gg : rp;
    o.curve = (t) => Math.max(0, 1 - (gg > 0 ? (Math.exp(gg * t) - 1) / gg : t) / rp); }
  else if (R0.cl === "cond") { const r = R0.r, H = h * r / 4; let S = 0.7, tc = -1; for (let t = 0; t <= 300; t += 0.5) { if (S <= 0.02) { tc = t; break; } S += 0.5 * (r * S * (1 - S) - H); S = Math.max(0, S); }
    o.eq = h <= 1 ? 0.5 + 0.5 * Math.sqrt(1 - h) : 0; o.tc = tc; o.curve = (t) => { let S2 = 0.7; for (let q = 0; q < t; q += 0.5) { S2 += 0.5 * (r * S2 * (1 - S2) - H); if (S2 < 0) return 0; } return S2; };
    if (R0.w) { const wv = ri ? R0.w[ri - 1] : rsum(R0.w); o.stress = wv / v * 100; o.ts = o.stress >= 40 ? 0 : g > 0 ? Math.log(40 / o.stress) / Math.log(1 + g / 100) : -1; }
    if (R0.pop) { const pp = ri ? R0.pop[ri - 1] : rsum(R0.pop); o.pc = v / pp; } }
  return o;
}
M.res = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], cl: {} }, bd = mkBoard(G, K, "Байгалийн нөөц — самбар");
  let gl = null, bars = null, mk = [], built = false, cur = null, C = null, lbl = null; const bcol = ["#64748b"];
  const cfg = () => ({ res: oneOf(P.res, RSK, "oil"), ri: Math.max(0, RGK.indexOf(oneOf(P.reg, RGK, "world"))), g: clamp(+P.g, 0, 5), h: clamp(+P.h, 0.5, 2), cls: oneOf(P.cls, CLK, "non") });
  const R0 = () => RS.find((r) => r.k === cfg().res);
  function paint(ctx, W, H) {
    const r0 = R0(), c = cfg(), mx = Math.max(...r0.v); ctx.fillStyle = "#1e3a5f"; ctx.fillRect(0, 0, W, H);
    for (const ct of D.W.cont) { const q = ["asia", "europe", "africa", "nam", "sam", "aus"].indexOf(ct.k), f = q >= 0 ? r0.v[q] / mx : 0;
      ctx.fillStyle = q < 0 ? "#e2e8f0" : mixc("#fef3c7", r0.col, 0.1 + 0.9 * f); ctx.strokeStyle = q + 1 === c.ri ? "#facc15" : "#0f172a"; ctx.lineWidth = q + 1 === c.ri ? 6 : 1.5;
      for (const pl of ct.polys || [ct.poly]) { ctx.beginPath(); pl.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * W, y = (90 - la) / 180 * H; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
        ctx.closePath(); ctx.fill(); ctx.stroke(); } }
  }
  function build() {
    gl = G.globe({ r: SM ? 1.6 : 2.3, at: SM ? [0, 2.3, -3.7] : [-3.05, 2.75, -0.3], paint, tag: "Дэлхийн бөмбөрцөг — нөөцийн тархалт (өнгө — бүсийн нөөц)" });
    for (let q = 0; q < 5; q++) mk.push(gl.marker(0, 0, "#facc15", 0.07));
    bars = B.bars3d({ n: 6, w: SM ? 0.62 : 0.58, d: 0.4, gap: SM ? 0.42 : 0.36, h: SM ? 1.1 : 1.3, at: SM ? [0, 0, -1.75] : [-3.05, 0, 2.35], vals: true, lh: 0.24, colors: bcol });
    lbl = K.label("", SM ? [0, 4.2, -3.7] : [-3.05, 5.35, -0.3], { cls: "big", wide: true }); built = true;
  }
  function apply(force) {
    const c = cfg(), r0 = R0(), key = c.res + "|" + c.ri; C = resCalc(r0, c.ri, c.g, c.h);
    if (force || key !== cur) { cur = key; gl.repaint(paint); r0.st.forEach(([la, lo], q) => { mk[q].position.copy(gl.ll(la, lo, 1.012)); });
      bcol[0] = r0.col;
      bars.set(r0.v, RGS); lbl.set(`${r0.n} (${r0.u})`); }
    X.plotClear(); const pts = [], p2 = []; for (let t = 0; t <= 200; t += 5) { if (C.curve) pts.push([t, +(C.curve(t) * 100).toFixed(2)]); if (r0.cl === "non") p2.push([t, +(Math.max(0,
      1 - t / C.rp) * 100).toFixed(2)]); }
    X.plotSet(0, pts); X.plotSet(1, p2); drawB();
  }
  function drawB() {
    const c = cfg(), r0 = R0(), rgN = RG[c.ri][1];
    bd.draw(`${r0.n} — ${rgN}`, (cx) => {
      let y = panel(cx, 12, 58, 500, 300, { t: `Бүс нутгийн тархалт (${r0.u})`, s: 18 }), tot = rsum(r0.v);
      KIT.bars(cx, 26, y, 472, 236, r0.v.map((v, q) => [RG[q + 1][1].split(" (")[0], v, q + 1 === c.ri ? "#facc15" : r0.col, r0.avg ? nf(v, 0) : `${nf(v, v < 20 ? 1 : 0)} · ${nf(v / tot * 100, 0)} %`]), { s: 15,
        lw: 0.38 });
      y = panel(cx, 12, 368, 500, 246, { t: "Онцлох газрууд", s: 18 }); r0.st.forEach(([la, lo, nm], q) => T0(cx,
        `• ${nm} (${nf(Math.abs(la), 0)}°${la >= 0 ? "Хө" : "Өө"}, ${nf(Math.abs(lo), 0)}°${lo >= 0 ? "Зү" : "Бү"})`,
        28, y + 12 + q * 32, 16, "#0f172a", { w: 700, max: 470 })); wrap(cx, r0.txt, 28, y + 178, 470, 19, { s: 14, c: "#475569" }, 2);
      y = panel(cx, 524, 58, 488, 330, { t: "Хангамжийн хугацаа", s: 18 }); let L;
      if (r0.cl === "non") { L = [`Нөөц ${nf(C.v, 0)} ${r0.u}, олборлолт ${nf(C.p, 2)} ${r0.pu}`, `Статик хугацаа R/P = ${nf(C.rp, 0)} жил`, `Хэрэглээ жил бүр ${nf(c.g, 1)} % өсвөл: ${nf(C.dyn, 0)} жил`,
        "T = ln(1 + g·R/P) / g — экспоненциал өсөлтөд нөөц хамаагүй хурдан дуусна. Шинэ илрэл, дахин боловсруулалт хугацааг уртасгана."]; }
      else if (r0.cl === "cond") { L = [`Ашиглалт / тогтвортой гарц (MSY) h = ${nf(c.h, 2)}`,
        c.h <= 1 ? `Тогтвортой: нөөц ${nf(C.eq * 100, 0)} %-д тэнцвэржинэ` : `Хэт ашиглалт: ${C.tc >= 0 ? nf(C.tc, 0) + " жилд шавхагдана" : "300 жилд шавхагдана"}`,
        r0.w ? `Ашиглалт/урсац ${nf(C.stress, 0)} %${C.ts > 0 ? `, ${nf(C.ts, 0)} жилд 40 %-д хүрнэ` : C.stress >= 40 ? " — их дутагдал" : ""}`
          : r0.pop ? `Нэг хүнд ${nf(C.pc, 2)} га (хоол хүнсний доод хэмжээ ≈ 0.07 га)` : `Хамрах хувь: ${nf(C.share, 0)} %`,
        "Сэргэх хурдаас бага ашиглавал хэзээ ч дуусахгүй; илүү ашиглавал сэргээгдэх нөөц ч шавхагдана."]; }
      else L = [`Дундаж цацраг ${nf(C.v, 0)} ${r0.u}`, "Хэрэглээнээс үл хамааран дуусахгүй — хязгаарлагч нь технологи, талбай, хадгалалт.", "Нарны цацраг дэлхийн хэрэглээнээс ~ 7000 дахин их.",
        "Салхи, далайн түрлэг, газрын гүний дулаан мөн энэ ангилалд."];
      L.forEach((t, q) => wrap(cx, t, 540, y + 8 + q * 40, 458, 20, { s: q === 3 ? 14 : 16, w: q === 3 ? 600 : 750, c: q === 3 ? "#475569" : "#0f172a" }, 2));
      y = panel(cx, 524, 398, 488, 216, { t: "Ангилал (таны хариулт)", s: 18 }); const nOK = RS.filter((q) => st.cl[q.k] === q.cl).length, nA = Object.keys(st.cl).length;
      RS.forEach((q, i) => { const a = st.cl[q.k], xx = 540 + (i % 2) * 236, yy = y + 12 + Math.floor(i / 2) * 34; T0(cx, `${a ? (a === q.cl ? "✓" : "✗") : "·"} ${q.n}`, xx, yy, 15,
        a ? (a === q.cl ? "#15803d" : "#b91c1c") : "#64748b", { w: 750, max: 226 }); }); T0(cx, `Зөв ${nOK} / ${nA} (нийт 8)`, 540, y + 160, 16, "#1e3a8a", { w: 800 });
    });
  }
  function score() {
    const Lg = st.log, nR = new Set(Lg.map((r) => r[0])).size, nOK = RS.filter((q) => st.cl[q.k] === q.cl).length;
    const dy = Lg.find((r) => RS[r[0]].cl === "non" && r[2] >= 1), hc = RS.some((q, i) => q.cl === "cond" && Lg.some((r) => r[0] === i && r[3] <= 1) && Lg.some((r) => r[0] === i && r[3] > 1));
    let nReg = 0; RS.forEach((q, i) => { nReg = Math.max(nReg, new Set(Lg.filter((r) => r[0] === i && r[1] > 0).map((r) => r[1])).size); });
    const sc = (nR >= 5 ? 20 : 0) + (nOK >= 6 ? 25 : 0) + (dy ? 20 : 0) + (hc ? 15 : 0) + (nReg >= 3 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(nR >= 5)} ${nR} төрлийн нөөц судалсан (≥ 5, 20)<br>${ok(nOK >= 6)} Ангилал: ${nOK}/8 зөв (≥ 6, 25)<br>` +
      `${ok(!!dy)} Сэргээгдэхгүй нөөцийн статик ба өсөлттэй хугацааг харьцуулсан (20)${dy ? ` — ${nf(dy[4], 0)} → ${nf(dy[5], 0)} жил` : ""}<br>` +
      `${ok(hc)} Нөхцөлтэй сэргээгдэх нөөцийг h ≤ 1 ба h > 1-ээр туршсан (15)<br>${ok(nReg >= 3)} Нэг нөөцийг ${nReg} бүсээр харьцуулсан (≥ 3, 20)`);
    X.step(5);
  }
  return {
    title: "Байгалийн нөөц: дэлхийн тархалт, сэргээгдэх ба сэргээгдэхгүй нөөц, хангамжийн хугацаа",
    goal: "Ой, ус, газар, эрдэс, эрчим хүчний нөөцийн <b>дэлхийн ба бүс нутгийн тархалт</b>-ыг бөмбөрцөг, 3D диаграмаар харьцуулж; нөөцийг <b>шавхагдашгүй</b>, <b>нөхцөлтэй сэргээгдэх</b>, " +
      "<b>сэргээгдэхгүй</b> гэж ангилж; <b>хангамжийн хугацаа</b>-г статик (R/P) ба хэрэглээний өсөлттэйгээр тооцож; сэргээгдэх нөөцийг хэт ашиглах үр дагаврыг загварчлах.",
    kit: ["Дэлхийн бөмбөрцөг (бүсийн өнгө, ордын тэмдэг)", "Бүс нутгийн 3D диаграм", "Хангамжийн хугацааны тооцоо", "Ангиллын хүснэгт"],
    theory: "<b>Сэргээгдэхгүй</b> (газрын тос, хий, нүүрс, металл): статик хугацаа R/P (нөөц ÷ жилийн олборлолт); хэрэглээ g-ээр өсвөл T = ln(1 + g·R/P)/g.<br>" +
      "<b>Нөхцөлтэй сэргээгдэх</b> (ой, цэнгэг ус, хөрс, загас): сэргэх хурдаас бага ашиглавал тогтвортой (логистик загвар, MSY = rK/4), их ашиглавал шавхагдана.<br>" +
      "<b>Шавхагдашгүй</b> (нар, салхи, түрлэг, газрын гүний дулаан). Нөөцийн тархалт жигд бус — геологи, уур амьсгалаас хамаарна; энэ нь худалдаа, геополитикийн үндэс.<br>" +
      "Монголд: нүүрс (Тавантолгой), зэс (Оюу толгой), нарны энерги (Говь). Тоо — ойролцоо, сургалтын утга.",
    safety: "Компьютерийн загвар. Уурхай, ордын хээрийн аялалд: хуучин уурхайн нүх, овоолго руу бүү ойрт, тэсэлгээний дохиог мөрд, малгай, хантааз өмс.",
    steps: ["Нөөцийн төрлийг сонгож бөмбөрцөг, 3D диаграмаас тархалтыг ажиглана.", "Бүс нутгийг сонгож хангамжийн хугацааг бүртгэнэ (≥ 3 бүс).",
      "Сэргээгдэхгүй нөөцөд хэрэглээний өсөлт g-г өөрчилж статик хугацаатай харьцуулна.", "Ой, ус, газарт ашиглалтын харьцаа h ≤ 1 ба h > 1-ийг туршина.",
      "Нөөц бүрийг ангилж «Ангилах» дарна.", "«Дүгнэлт» — оноо."],
    params: [{ k: "res", n: "Нөөц", opts: RS.map((r) => [r.k, r.n]), v: "oil" }, { k: "reg", n: "Бүс нутаг", opts: RG, v: "world" },
      { k: "g", n: "Хэрэглээний өсөлт g", u: "%/жил", min: 0, max: 5, step: 0.1, v: 2 }, { k: "h", n: "Ашиглалт / тогтвортой гарц h", min: 0.5, max: 2, step: 0.05, v: 1 },
      { k: "cls", n: "Ангилал (хариулт)", opts: CLS3, v: "non" }],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "clsA", n: "Ангилах", icon: "check" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Жил", y: "Үлдсэн нөөц, %", type: "line", series: [{ n: "Загвар (өсөлттэй / сэргэлттэй)", c: "#dc2626" }, { n: "Статик (тогтмол олборлолт)", c: "#94a3b8" }] },
    cols: ["Нөөц", "Бүс", "Нөөц", "Хувь, %", "g / h", "Хугацаа", "Тайлбар"],
    view: SM ? K.view({ w: 8.9, h: 10.2, target: [0, 1.3, -1.9], dir: [0, 0.9, 1] }) : VIEW(K, { dy: 0.45, ty: 2.0 }),
    reset() { if (!built) build(); st.seed = seed0(); st.log = []; st.cl = {}; X.clearRows(); X.result(null); apply(true); },
    onParam() { if (!built) return; apply(false); },
    onAction(k) {
      if (!built) return; const c = cfg(), r0 = R0(), i = RS.indexOf(r0);
      if (k === "chk") { score(); return; }
      if (k === "clsA") { st.cl[r0.k] = c.cls; X.note(`${r0.n} → ${CLS3[CLK.indexOf(c.cls)][1]}${Object.keys(st.cl).length >= 8 ? " — бүгдийг ангилсан, «Дүгнэлт» дарна уу" : ""}`); X.step(4); drawB(); return; }
      if (k !== "rec") return; const T1 = r0.cl === "non" ? C.rp : r0.cl === "cond" ? (c.h <= 1 ? -1 : C.tc) : -1, T2 = r0.cl === "non" ? C.dyn : -1;
      st.log.push([i, c.ri, c.g, c.h, +fin3(T1), +fin3(T2)]); if (st.log.length > 60) st.log.shift();
      X.row([r0.n, RG[c.ri][1].split(" (")[0], `${nf(C.v, C.v < 20 ? 1 : 0)} ${r0.u}`, r0.avg ? "—" : nf(C.share, 0), r0.cl === "non" ? `g ${nf(c.g, 1)} %` : r0.cl === "cond" ? `h ${nf(c.h, 2)}` : "—",
        r0.cl === "non" ? `${nf(C.rp, 0)} → ${nf(C.dyn, 0)} жил` : r0.cl === "cond" ? (c.h <= 1 ? "тогтвортой" : `${C.tc >= 0 ? nf(C.tc, 0) : "> 300"} жил`) : "шавхагдашгүй",
        r0.w ? `ашиглалт/урсац ${nf(C.stress, 0)} %` : r0.pop ? `${nf(C.pc, 2)} га/хүн` : r0.cl === "non" ? `олборлолт ${nf(C.p, 2)}` : "—"]);
      X.step(r0.cl === "non" && c.g > 0 ? 2 : r0.cl === "cond" ? 3 : c.ri > 0 ? 1 : 0);
    },
    tick(dt) { if (!built) return; dt = clamp(dt, 0, 0.05); gl.spin.rotation.y += dt * 0.12; },
    read() { if (!C) return []; const r0 = R0(), c = cfg(); const o = [["Нөөц", r0.n], ["Бүс", RG[c.ri][1]], ["Хэмжээ", nf(C.v, C.v < 20 ? 1 : 0), r0.u]];
      if (r0.cl === "non") o.push(["Статик R/P", nf(C.rp, 0), "жил"], ["Өсөлттэй", nf(C.dyn, 0), "жил"]); else if (r0.cl === "cond") o.push(["h", nf(c.h, 2)], ["Тэнцвэрийн нөөц", nf(C.eq * 100, 0), "%"]);
      o.push(["Ангилсан", `${Object.keys(st.cl).length} / 8`], ["Бүртгэл", String(st.log.length)]); return o; },
    snap: () => pack({ seed: st.seed, log: st.log, cl: st.cl }),
    load(s) { if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = arr(s.log, 60).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [Math.round(num(r[0], 0, 7, 0)), Math.round(num(r[1], 0, 6, 0)), num(r[2], 0, 5, 0), num(r[3], 0.5, 2, 1),
        num(r[4], -1, 1e6, -1), num(r[5], -1, 1e6, -1)]);
      st.cl = {}; if (s.cl && typeof s.cl === "object") for (const q of RS) if (CLK.includes(s.cl[q.k])) st.cl[q.k] = s.cl[q.k]; if (built) drawB(); },
    dispose() {},
  };
};
GK.engine("gaqu", M);
})();
