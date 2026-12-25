/* surgalt.mn — лабораторийн хөдөлгүүр «gecb»: эдийн засгийн газарзүй — ТЭЭВРИЙН ГАЗАРЗҮЙ (6 горим, SGGeoKit + SGGeoData).
   trans — тээврийн 4 төрлийн нэгж зардал = терминалын + замын зардал (+ ачааны цаг хугацааны үнэ цэнэ); зардлын муруйн огтлолцлын зай, хамгийн хямд төрөл,
           ачаа эргэлт (т·км); 3D рельеф дээрх 8 зангилаат сүлжээний Тааффийн үе шат ба холболтын индекс (α, β, γ, цикломат тоо, диаметр).
   road  — Монголын 22 төвийн авто замын бүдүүвч сүлжээ 3D рельеф дээр: замын урт, нягт, тойруу замын индекс, Шимбелийн хүртээмж; шинэ зам барихад өөрчлөгдөх нь.
   rail  — Монголын төмөр зам (D.MN.rail): коридор, 1520/1435 мм цариг ба хилийн боомт, цариг солих арга, шугамын хүчин чадал, ачаа эргэлт, өндрийн профиль (‰).
   air   — бөмбөрцөг дээр их тойргийн нислэгийн зам ба локсодром, зай, хугацаа (тийрэлтэт урсгал), шууд ба төв-салааны сүлжээ, төв нисэх буудлын сонголт.
   sea   — далайн тээврийн зам, хоолой ба суваг (Малакка, Суэц, Панам, Сайн найдварын хошуу), хөлгийн анги, хурд (түлш ∝ v³), далайд гарцгүй Монголын импорт.
   hub   — логистикийн төвийн байршил: хүндийн төв, Вайсфельдийн жинлэсэн медиан, нийт т·км-ийн гадарга (шулуун, замын сүлжээ, рельефийн өртөг), импортын урсгал.
   Бүх тоо баримт (зардал, хурд, замын сүлжээ, цариг) — ОЙРОЛЦОО, СУРГАЛТЫН утга. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE;
const { clamp, nf, nfi, pack, seed0, tx } = KIT, { rx, hash } = BIZ;
const { hav, bearing, gcPath, map2d, proj, lut, rasterize, costDist, grid, gstats, cmap, textFit } = GK;
const D2R = Math.PI / 180, R2D = 180 / Math.PI, PI = Math.PI;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const NOTE = "Зардал, хурд, сүлжээ, цариг — ойролцоо сургалтын утга";
const T1 = (c, s, x, y, px, col = "#0f172a", a = "left", w = 700, max) => tx(c, s, x, y, { s: px, c: col, a, w, max });
const arrN = (a, n, f) => (Array.isArray(a) ? a.slice(-n) : []).filter(Array.isArray).map(f);
const str = (v, n = 60) => String(v ?? "").slice(0, n);

/* ---------- самбар (канвас) ---------- */
function board(G, K, o, title) {
  const B = G.board(1024, o.ch || 640, { w: o.w, at: o.at, tilt: o.tilt ?? -0.15, title });
  if (o.at[1] > 0.2) for (const s of [-1, 1]) { const r = K.rod(0.05, "#57534e"); K.seg(r, [o.at[0] + s * o.w * 0.4, 0, o.at[2] - 0.1], [o.at[0] + s * o.w * 0.4, o.at[1] + 0.07, o.at[2] - 0.1]); K.root.add(r); }
  B.draw = (head, fn) => {
    const c = B.ctx, w = B.cw, h = B.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, w, h); c.fillStyle = "#0f172a"; c.fillRect(0, 0, w, 44);
    T1(c, head, 16, 22, 22, "#f8fafc", "left", 800, w - 32); try { fn(c, w, h); } catch (e) { console.error(e); }
    T1(c, NOTE, w - 12, h - 12, 12, "#64748b", "right", 600, w - 24); B.dirty();
  };
  return B;
}
function rbox(c, x, y, w, h, fill, stroke) { c.fillStyle = fill; c.fillRect(x, y, w, h); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); } }
// хүснэгт: rows = [[нэр, утга], …]
function kv(c, x, y, w, rows, px = 18, lh = 1.45) {
  rows.forEach(([k, v, col], q) => { const yy = y + q * px * lh; if (q % 2 === 0) rbox(c, x, yy - px * 0.72, w, px * lh, "#eef2f7");
    T1(c, k, x + 8, yy, px * 0.9, "#334155", "left", 600, w * 0.6); T1(c, v, x + w - 8, yy, px, col || "#0f172a", "right", 800, w * 0.42); });
  return y + rows.length * px * lh;
}

/* ---------- граф ---------- */
// spd(n, E [[a, b, урт] …], s, unit) → {d, pv} (Дийкстра, n ≤ 40)
function spd(n, E, s, unit) {
  const d = new Float64Array(n).fill(Infinity), pv = new Int16Array(n).fill(-1), done = new Uint8Array(n); d[s] = 0;
  for (let it = 0; it < n; it++) { let u = -1, b = Infinity; for (let i = 0; i < n; i++) if (!done[i] && d[i] < b) { b = d[i]; u = i; } if (u < 0) break; done[u] = 1;
    for (const e of E) { const v = e[0] === u ? e[1] : e[1] === u ? e[0] : -1; if (v < 0) continue; const nd = d[u] + (unit ? 1 : e[2]); if (nd < d[v] - 1e-9) { d[v] = nd; pv[v] = u; } } }
  return { d, pv };
}
const pathOf = (pv, t) => { const p = []; for (let v = t; v >= 0 && p.length < 60; v = pv[v]) p.unshift(v); return p; };
function netIdx(n, E) {
  const par = [...Array(n).keys()], f = (x) => (par[x] === x ? x : (par[x] = f(par[x]))); for (const e of E) par[f(e[0])] = f(e[1]);
  const p = new Set([...Array(n).keys()].map(f)).size, e = E.length; let dia = 0;
  for (let s = 0; s < n; s++) for (const v of spd(n, E, s, true).d) if (v < Infinity && v > dia) dia = v;
  return { v: n, e, p, beta: e / n, gamma: e / (3 * (n - 2)), alpha: Math.max(0, (e - n + p) / (2 * n - 5)), mu: e - n + p, dia };
}

/* ---------- 3D загварууд (тээврийн хэрэгсэл) — урт тэнхлэг +x ---------- */
const VEH = {
  road: (s) => { s.box(1.0, 0.5, 0.46, -0.18, 0.12, 0, "#e5e7eb").box(0.34, 0.42, 0.44, 0.52, 0.12, 0, "#dc2626").box(0.04, 0.16, 0.38, 0.7, 0.34, 0, "#93c5fd");
    for (const x of [-0.52, -0.3, 0.5]) s.cyl(0.1, 0.1, 0.5, x, 0.1, -0.25, "#111827", { rx: PI / 2 }); },
  rail: (s) => { s.box(1.9, 0.03, 0.05, 0, 0, -0.14, "#9ca3af", { m: 1 }).box(1.9, 0.03, 0.05, 0, 0, 0.14, "#9ca3af", { m: 1 });
    s.box(0.56, 0.5, 0.4, 0.62, 0.1, 0, "#1d4ed8").box(0.2, 0.16, 0.42, 0.78, 0.44, 0, "#bfdbfe").box(0.56, 0.4, 0.4, 0, 0.1, 0, "#78716c").box(0.56, 0.4, 0.4, -0.62, 0.1, 0, "#a16207");
    for (const x of [-0.8, -0.44, -0.18, 0.18, 0.44, 0.8]) s.cyl(0.07, 0.07, 0.36, x, 0.07, -0.18, "#111827", { rx: PI / 2 }); },
  sea: (s) => { s.box(1.3, 0.24, 0.44, -0.1, 0, 0, "#1e3a8a").box(0.31, 0.24, 0.31, 0.55, 0, 0, "#1e3a8a", { ry: PI / 4 }).box(1.32, 0.03, 0.45, -0.1, 0.24, 0, "#b91c1c");
    ["#f97316", "#16a34a", "#2563eb", "#eab308"].forEach((col, i) => s.box(0.22, 0.14, 0.38, -0.42 + i * 0.25, 0.27, 0, col).box(0.22, 0.12, 0.38, -0.3 + i * 0.22, 0.41, 0, i % 2 ? "#dc2626" : "#0891b2"));
    s.box(0.16, 0.36, 0.36, -0.66, 0.27, 0, "#f8fafc"); },
  air: (s) => { s.cyl(0.2, 0.24, 0.04, 0, 0, 0, "#334155").cyl(0.025, 0.025, 0.36, 0, 0.04, 0, "#475569", { m: 1 }).cyl(0.085, 0.085, 1.2, -0.6, 0.46, 0, "#f1f5f9", { rz: -PI / 2 });
    s.sph(0.085, 0.6, 0.46, 0, "#f1f5f9", { sx: 1.7 }).box(0.3, 0.025, 1.3, 0.02, 0.44, 0, "#cbd5e1").box(0.2, 0.26, 0.025, -0.52, 0.5, 0, "#7c3aed").box(0.14, 0.02, 0.44, -0.54, 0.5, 0, "#cbd5e1");
    s.cyl(0.04, 0.04, 0.16, 0.0, 0.4, 0.34, "#64748b", { rz: -PI / 2 }).cyl(0.04, 0.04, 0.16, 0.0, 0.4, -0.34, "#64748b", { rz: -PI / 2 }); },
};
const vehicle = (K, k, sc = 1) => { const m = K.sculpt("gecb-veh-" + k, VEH[k]); m.scale.setScalar(sc); return m; };

/* ---------- бөмбөрцөг ---------- */
function paintWorld(c, W, H, D) {
  const X0 = (lo) => (lo + 180) / 360 * W, Y0 = (la) => (90 - la) / 180 * H;
  c.fillStyle = "#1d4f8f"; c.fillRect(0, 0, W, H);
  const poly = (p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(X0(q[0]), Y0(q[1])) : c.moveTo(X0(q[0]), Y0(q[1])))); c.closePath(); c.fill(); c.stroke(); };
  c.fillStyle = "#cdbd8c"; c.strokeStyle = "#8a7b55"; c.lineWidth = W / 1600; for (const ct of D.W.cont) for (const p of ct.polys) poly(p); for (const s of D.W.isl) poly(s.poly);
  c.fillStyle = "#1d4f8f"; for (const l of D.W.lakes) if (l.area > 3e4) poly(l.poly);
  for (const ct of D.W.cities) { c.fillStyle = "#fde68a"; c.beginPath(); c.arc(X0(ct.at[0]), Y0(ct.at[1]), W / 700, 0, 2 * PI); c.fill(); }
}
function globePick(G, gl) {
  const ray = G.ray(); if (!ray) return null; const c0 = new T.Vector3(); gl.mesh.getWorldPosition(c0); const oc = ray.origin.clone().sub(c0), b = oc.dot(ray.direction), dq = b * b - (oc.lengthSq() - gl.r * gl.r);
  if (dq < 0) return null; const pt = ray.origin.clone().addScaledVector(ray.direction, -b - Math.sqrt(dq)), lp = gl.spin.worldToLocal(pt);
  return [Math.atan2(-lp.z, lp.x) * R2D, Math.asin(clamp(lp.y / gl.r, -1, 1)) * R2D];
}
// бөмбөрцгийг (lon, lat) цэгээр камер руу зөөлөн эргүүлнэ
function aim(gl, lon, lat, dt) {
  const s = gl.spin.rotation, t = -PI / 2 - lon * D2R, d = Math.atan2(Math.sin(t - s.y), Math.cos(t - s.y)), k = Math.min(1, dt * 2.5); s.y += d * k;
  gl.g.rotation.x += (clamp(lat, -45, 62) * D2R * 0.85 - gl.g.rotation.x) * k;
}
function globeStand(X, K, at, r) { X.add(K.sculpt("gecb-gstand", (s) => s.cyl(0.85, 1.05, 0.16, 0, 0, 0, "#3f3a36").cyl(0.06, 0.06, 1, 0, 0.16, 0, "#a8a29e", { m: 1 })), at[0], 0, at[2]).scale.y = 1;
  const rod = K.rod(0.05, "#a8a29e"); K.seg(rod, [at[0], 0.2, at[2]], [at[0], at[1] - r, at[2]]); K.root.add(rod); }
// зам (цэгүүд) → нягт их тойргийн цэгүүд
function dense(pts, step = 250) { const o = [pts[0]]; for (let q = 1; q < pts.length; q++) { const n = Math.max(1, Math.ceil(hav(pts[q - 1], pts[q]) / step)); const p = gcPath(pts[q - 1], pts[q], n);
  for (let k = 1; k < p.length; k++) o.push(p[k]); } return o; }
const plen = (pts) => { let s = 0; for (let q = 1; q < pts.length; q++) s += hav(pts[q - 1], pts[q]); return s; };
// цэгийн дагуух байрлал (u ∈ 0…1) → [lon, lat] эсвэл [i, j]
function along(pts, cum, u) { const L0 = cum[cum.length - 1] * clamp(u, 0, 1); let k = 1; while (k < cum.length - 1 && cum[k] < L0) k++; const f = (L0 - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1);
  return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f, k]; }
const cumOf = (pts, fn) => { const c = [0]; for (let q = 1; q < pts.length; q++) c.push(c[q - 1] + fn(pts[q - 1], pts[q])); return c; };
const MERC = proj("merc");
function worldMap(c, D, x, y, w, h) {
  const M = map2d(c, { x, y, w, h, bbox: [-180, -58, 180, 78], proj: MERC, pad: 2 }); M.bg("#cfe3f5");
  for (const ct of D.W.cont) if (ct.k !== "ant") M.poly(ct.polys, "#ece3c8", "#a8a08a", 0.8); for (const s of D.W.isl) M.poly(s.poly, "#ece3c8", "#a8a08a", 0.6);
  M.grat(30, { color: "rgba(71,85,105,.25)" }); M.frame?.("#94a3b8", 1); return M;
}

/* ---------- Монголын 3D рельеф + наасан зураг ---------- */
function mnScene(X, K, G, D, o = {}) {
  const MN = D.MN, g0 = MN.dem(G.low ? 96 : 128), w = g0.w, h = g0.h, s0 = gstats(g0), base = Math.round(s0.min - 120);
  const g = { w, h, a: g0.a.map((z) => (z === z ? z : base)), cell: g0.cell, bbox: g0.bbox.slice() };
  const Tm = G.terrain(g, { size: o.size || 11, hx: o.hx || 45, at: o.at || [0, 0, 0.6], color: "elev", lift: 0.08, tag: o.tag || "Монгол орны рельеф (бүдүүвч, босоо өсгөлт ×45)",
    pick: o.pick ? (i, j) => { const q = D.gridLL(g, i, j); o.pick(q[0], q[1], i, j); } : null });
  const CW = G.low ? 1024 : 1536, CH = Math.round(CW * (h - 1) / (w - 1)), k = CW / 1536, mk = () => { const v = document.createElement("canvas"); v.width = CW; v.height = CH; return v; };
  const cv = mk(), c = cv.getContext("2d"), bcv = mk(), bc = bcv.getContext("2d");
  const ij = (lon, lat) => { const q = D.gridIJ(g, lon, lat); return [clamp(q[0], 0, w - 1), clamp(q[1], 0, h - 1)]; };
  const px = (lon, lat) => { const q = ij(lon, lat); return [q[0] / (w - 1) * CW, q[1] / (h - 1) * CH]; };
  const LE = lut("elev"), r = rasterize(g0, (v) => { if (v !== v) return [224, 220, 210]; const q = Math.round(clamp((v - 520) / 3900, 0, 1) * 190) * 3; return [LE[q], LE[q + 1], LE[q + 2]]; }, { slot: "gecb" });
  bc.fillStyle = "#d9d6cc"; bc.fillRect(0, 0, CW, CH); bc.imageSmoothingEnabled = true; bc.drawImage(r, -0.5 * CW / (w - 1), -0.5 * CH / (h - 1), w * CW / (w - 1), h * CH / (h - 1));
  const path = (cx, pts, close) => { cx.beginPath(); pts.forEach((p, q) => { const a = px(p[0], p[1]); if (q) cx.lineTo(a[0], a[1]); else cx.moveTo(a[0], a[1]); }); if (close) cx.closePath(); };
  bc.save(); bc.fillStyle = "#5b9bd5"; for (const l of MN.lakes) if (l.poly) { path(bc, l.poly, true); bc.fill(); }
  bc.strokeStyle = "#3b82c4"; bc.lineWidth = 1.6 * k; for (const rv of MN.rivers) { path(bc, rv.line); bc.stroke(); }
  bc.strokeStyle = "rgba(70,45,30,.4)"; bc.lineWidth = 1.2 * k; bc.setLineDash([6 * k, 4 * k]); for (const a of MN.aimag) for (const p of a.polys) { path(bc, p, true); bc.stroke(); }
  bc.setLineDash([]); bc.strokeStyle = "#7f1d1d"; bc.lineWidth = 3.2 * k; path(bc, MN.outline, true); bc.stroke(); bc.restore();
  const S = { g, g0, w, h, T: Tm, cv, c, CW, CH, k, ij, px, MN,
    path: (pts, close) => path(c, pts, close),
    begin() { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(bcv, 0, 0); },
    end() { Tm.overlay(cv); },
    txt(lon, lat, s, size = 15, col = "#0f172a", dy = -14) { const a = px(lon, lat); c.font = `800 ${size * k}px Manrope, system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
      c.lineWidth = size * k * 0.32; c.strokeStyle = "rgba(255,255,255,.92)"; c.lineJoin = "round"; c.strokeText(s, a[0], a[1] + dy * k); c.fillStyle = col; c.fillText(s, a[0], a[1] + dy * k); },
    dot(lon, lat, rr, fill, stroke = "#ffffff") { const a = px(lon, lat); c.beginPath(); c.arc(a[0], a[1], rr * k, 0, 2 * PI); c.fillStyle = fill; c.fill(); c.lineWidth = 2 * k; c.strokeStyle = stroke; c.stroke(); },
    w3: (lon, lat, lift = 0) => { const q = ij(lon, lat); return Tm.c2w(q[0], q[1], lift); },
  };
  return S;
}
const MNVIEW = (K) => K.view(K.small ? { w: 11.4, h: 10.4, target: [0, 2.3, -0.6], dir: [0, 0.78, 1] } : { w: 12.4, h: 9.2, target: [0, 2.7, -0.7], dir: [0, 0.62, 1] });
const MNBOARD = { w: 10, at: [0, 0.95, -2.75], tilt: -0.08, ch: 560 };

const M = {};

/* ======================= trans — тээврийн төрөл, зардал–зай, сүлжээний индекс ======================= */
const TM = [
  { k: "road", n: "Авто", T: 5, c: 0.09, v: 600, h: 0.5, col: "#dc2626" },
  { k: "rail", n: "Төмөр зам", T: 22, c: 0.04, v: 400, h: 2, col: "#2563eb" },
  { k: "sea", n: "Усан", T: 55, c: 0.012, v: 550, h: 4, col: "#0891b2" },
  { k: "air", n: "Агаар", T: 200, c: 0.45, v: 6000, h: 0.5, col: "#7c3aed" },
];
// [нэр, үнэ $/т, цаг хугацааны алдагдал (үнийн хувь/хоног)]
const CARGO = { coal: ["Нүүрс (бөөн ачаа)", 80, 0.0005], grain: ["Үр тариа", 250, 0.001], cont: ["Чингэлэгтэй бараа", 8000, 0.002], fresh: ["Түргэн муудах хүнс", 4000, 0.03],
  elec: ["Электрон бараа", 60000, 0.01] };
const CK = Object.keys(CARGO);
const cA = (m, cg) => m.T + cg[1] * cg[2] * m.h, cB = (m, cg) => m.c + cg[1] * cg[2] / m.v, gcost = (m, d, cg) => cA(m, cg) + cB(m, cg) * d;
const cross = (a, b, cg) => { const d = (cA(b, cg) - cA(a, cg)) / (cB(a, cg) - cB(b, cg)); return d > 0 && d < 1e5 ? d : NaN; };
const TN = [[10, 12], [30, 8], [52, 14], [8, 34], [30, 30], [54, 36], [16, 54], [44, 54]], TLB = "ABCDEFGH";
const TE = [[0, 1, 1], [1, 4, 1], [3, 6, 1], [5, 7, 1], [2, 5, 1], [4, 3, 2], [4, 5, 2], [0, 3, 3], [1, 2, 3], [6, 7, 3], [4, 6, 4], [4, 7, 4], [0, 4, 4], [2, 4, 4]];
const STG = ["", "1. Салангид шугамууд", "2. Мод (тойрог үгүй)", "3. Тойрог үүссэн", "4. Нягт тор"];

M.trans = (X, K, B, G) => {
  const P = X.p, st = { seed: seed0(), log: [], nets: [] };
  const TA = [-4.3, 0, -0.1], tgOf = (sd) => GK.terrain(sd, { n: 65, kind: "hill", cell: 60 });
  let nodes = TN.map((q) => q.slice()), C = null, NI = null, hs = TM.map(() => 0.05);
  const Tr = G.terrain(tgOf(st.seed), { size: 6.2, hx: 2.2, at: TA, color: "elev", tag: "Бүс нутгийн 8 хот (A–H) ба тээврийн сүлжээ — үе шатыг «Сүлжээний үе шат»-аар солино" });
  const marks = nodes.map(([i, j]) => Tr.mark(i, j, "#f59e0b", 1.3));
  const segPts = (a, b) => Array.from({ length: 11 }, (_, q) => [a[0] + (b[0] - a[0]) * q / 10, a[1] + (b[1] - a[1]) * q / 10]);
  const lines = TE.map(([a, b]) => Tr.line(segPts(nodes[a], nodes[b]), "#1f2937", { max: 10, r: 0.04 }));
  const lets = TLB.split("").map((s) => { const m = K.text(s, { h: 0.36, color: "#0f172a", bg: "#fef3c7" }); m.rotation.x = -0.3; X.add(m); return m; });
  const bd = board(G, K, { w: 7.2, at: [3.4, 0, -1.3], tilt: -0.16 }, "Зардал–зайн муруй, сүлжээний индекс");
  const XS = [0.4, 2.1, 3.8, 5.5], bars = TM.map((m, q) => X.add(X.cyl(0.2, 0.2, 1, m.col, { seg: 20 }), XS[q], 0, 1.35));
  TM.forEach((m, q) => { X.add(K.sculpt("gecb-pod", (s) => s.rbox(1.5, 0.08, 1.05, 0.03, 0, 0, 0, "#334155")), XS[q], 0, 2.35); X.tag(X.add(vehicle(K, m.k, 0.9), XS[q], 0.08, 2.35, 0), m.n + " тээвэр"); });
  const lbs = TM.map((m, q) => X.label("", [XS[q], 0.12, 3.05], { cls: "" }));
  function place() {
    const R = rx(hash(st.seed, "net")); nodes = TN.map(([i, j]) => [clamp(i + (R() - 0.5) * 5, 3, 61), clamp(j + (R() - 0.5) * 5, 3, 61)]);
    nodes.forEach(([i, j], q) => { Tr.place(marks[q], i, j); const p = Tr.c2w(i, j, 0.62); lets[q].position.copy(p); });
    TE.forEach(([a, b], q) => lines[q].set(segPts(nodes[a], nodes[b])));
  }
  function net() {
    const s = +P.stage, E = TE.filter((e) => e[2] <= s).map(([a, b]) => [a, b, 1]); NI = netIdx(8, E);
    TE.forEach((e, q) => { lines[q].mesh.visible = e[2] <= s; lines[q].color(e[2] === s && s > 1 ? "#ea580c" : "#1f2937"); });
  }
  function calc() {
    const cg = CARGO[P.cargo], d = +P.dist, cs = TM.map((m) => gcost(m, d, cg)); let w = 0; cs.forEach((v, q) => { if (v < cs[w]) w = q; });
    C = { cg, d, cs, w, be1: cross(TM[0], TM[1], cg), be2: cross(TM[1], TM[2], cg), be3: cross(TM[0], TM[2], cg), tkm: +P.mass * d };
    const mx = Math.max(...cs.filter((v, q) => q !== 3), cs[w] * 1.2); TM.forEach((m,
      q) => { lbs[q].set(K.small ? (q === w ? `★ ${nf(cs[q], 0)} $/т` : "") : `${m.n}: ${nf(cs[q], 0)} $/т${q === w ? " ★" : ""}`); lbs[q].show(!K.small || q === w); hs[q] = clamp(cs[q] / mx, 0.04, 1) * 1.45; });
    draw();
  }
  function curves(dm) { const cg = CARGO[P.cargo]; return TM.map((m) => Array.from({ length: 41 }, (_, q) => [q * dm / 40, +gcost(m, q * dm / 40, cg).toFixed(2)])); }
  function chart() { const cv = curves(6000); cv.forEach((p, q) => X.plotSet(q, p)); }
  function draw() {
    bd.draw(`${CARGO[P.cargo][0]} · ${nfi(C.d)} км · ${nfi(+P.mass)} т`, (c, W, H) => {
      const dm = Math.max(1500, Math.min(6000, C.d * 1.6)), cv = curves(dm), cg = C.cg, end = TM.map((m) => gcost(m, dm, cg)).sort((a, b) => a - b), ym = Math.max(end[1], end[0] * 1.6) * 1.25;
      const pr = KIT.plot(c, 10, 52, 600, 470, cv.map((pts, q) => ({ pts, c: TM[q].col, w: q === C.w ? 5 : 3, n: TM[q].n })), { xr: [0, dm], yr: [0, ym], xl: "Зай, км", yl: "Нэгж зардал, $/т", s: 17,
        lines: [{ x: C.d, c: "#0f172a", n: "" }] });
      c.save(); c.beginPath(); c.rect(pr.X0, pr.Y0, pr.pw, pr.ph); c.clip();
      [[C.be1, 0, 1], [C.be2, 1, 2], [C.be3, 0, 2]].forEach(([b, a]) => { if (!(b > 0 && b < dm)) return; const y = gcost(TM[a], b, cg); c.fillStyle = "#0f172a"; c.beginPath(); c.arc(pr.sx(b), pr.sy(y),
        6, 0, 2 * PI); c.fill();
        T1(c, `${nfi(b)} км`, pr.sx(b) + 8, pr.sy(y) - 14, 15, "#0f172a", "left", 800); });
      c.restore();
      TM.forEach((m, q) => { rbox(c, 70 + q * 135, 536, 16, 16, m.col); T1(c, m.n, 92 + q * 135, 544, 16, "#0f172a", "left", 700, 110); });
      T1(c, `Хамгийн хямд: ${TM[C.w].n} — ${nf(C.cs[C.w], 1)} $/т; нийт ${nfi(C.cs[C.w] * +P.mass)} $; ачаа эргэлт ${nfi(C.tkm)} т·км`, 16, 580, 17, "#0f172a", "left", 800, 600);
      // сүлжээний бүдүүвч ба индекс
      const x0 = 636, wd = W - x0 - 12; rbox(c, x0, 56, wd, 252, "#ffffff", "#cbd5e1"); T1(c, STG[+P.stage], x0 + 10, 74, 17, "#1e3a8a", "left", 800, wd - 20);
      const nx = (q) => x0 + 26 + nodes[q][0] / 64 * (wd - 52), ny = (q) => 96 + nodes[q][1] / 64 * 196;
      TE.forEach(([a, b, s]) => { if (s > +P.stage) return; c.strokeStyle = s === +P.stage && s > 1 ? "#ea580c" : "#334155"; c.lineWidth = 3; c.beginPath(); c.moveTo(nx(a), ny(a)); c.lineTo(nx(b), ny(b)); c.stroke(); });
      for (let q = 0; q < 8; q++) { c.fillStyle = "#f59e0b"; c.beginPath(); c.arc(nx(q), ny(q), 11, 0, 2 * PI); c.fill(); T1(c, TLB[q], nx(q), ny(q) + 1, 14, "#0f172a", "center", 800); }
      kv(c, x0, 334, wd, [["Зангилаа v / холбоос e", `${NI.v} / ${NI.e}`], ["Бүрдэл p", NI.p], ["β = e / v", nf(NI.beta, 2)], ["γ = e / 3(v − 2)", nf(NI.gamma, 2)],
        ["α = (e − v + p)/(2v − 5)", nf(NI.alpha, 2)], ["Цикломат тоо μ", NI.mu], ["Диаметр (алхам)", NI.p > 1 ? "∞ (салангид)" : NI.dia]], 17, 1.42);
    });
  }
  function score() {
    const Lg = st.log, win = new Set(Lg.map((r) => r[2])), car = new Set(Lg.map((r) => r[0])); let br = null;
    for (const a of Lg) for (const b of Lg) if (a[0] === b[0] && a[2] !== b[2] && Math.abs(a[1] - b[1]) <= 400 && !br) br = [a, b];
    const be = cross(TM[0], TM[1], CARGO.coal), err = Math.abs(+P.be - be) / be;
    const c1 = win.size >= 3, c2 = !!br, c3 = car.size >= 2, c4 = st.nets.length >= 3, c5 = err <= 0.15, sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хамгийн хямд ${win.size} өөр төрөл бүртгэсэн (≥ 3, 25): ${[...win].map((q) => TM[q]?.n || "").join(", ") || "—"}<br>` +
      `${ok(c2)} Огтлолцлын хоёр талд (≤ 400 км зөрүүтэй) хэмжиж, хамгийн хямд төрөл солигдохыг баталсан (20)${br ? ` — ${nfi(br[0][1])} ба ${nfi(br[1][1])} км` : ""}<br>` +
      `${ok(c3)} ${car.size} төрлийн ачаагаар (цаг хугацааны үнэ цэнийн нөлөө) харьцуулсан (≥ 2, 15)<br>${ok(c4)} Сүлжээний ${st.nets.length} үе шатын индексийг бүртгэсэн (≥ 3, 20)<br>` +
      `${ok(c5)} Нүүрсний авто ↔ төмөр замын огтлолцол: таных ${nfi(+P.be)} км, тооцоо d* = (T₂ − T₁)/(k₁ − k₂) = ${nfi(be)} км (зөрүү ${nf(err * 100, 0)} %, ≤ 15 %, 20)<br>` +
      "Лавлах: сурах бичигт авто/төмөр замын огтлолцол ≈ 300–800 км, төмөр/усан ≈ 1 000–1 500 км (терминалын зардлаас хамаарна).");
    X.step(5);
  }
  return {
    title: "Тээврийн газарзүй: зардал–зайн муруй, ачаа эргэлт, сүлжээний холболт",
    goal: "Тээврийн <b>4 төрлийн нэгж зардлыг</b> (терминалын тогтмол + км тутмын зардал + ачааны цаг хугацааны үнэ цэнэ) зайгаар харьцуулж, <b>огтлолцлын зай</b> ба хамгийн хямд төрлийг олох; " +
      "<b>ачаа эргэлт</b> (т·км)-ийг тооцох; бүс нутгийн сүлжээний хөгжлийн үе шатад <b>α, β, γ</b> индекс хэрхэн өсөхийг хэмжих.",
    kit: ["Бүс нутгийн 3D рельеф, 8 хот, 14 боломжит холбоос", "Тээврийн 4 төрлийн загвар (авто, төмөр зам, усан, агаар)", "Зардал–зайн график (самбар, хажуугийн график)", "Сүлжээний индексийн хүснэгт"],
    theory: "<b>Нэгж зардал:</b> C(d) = T + k·d — T нь ачих, буулгах, терминалын тогтмол зардал ($/т), k — км тутмын замын зардал ($/т·км). Авто: T бага, k их; төмөр зам: дунд; усан: T их, k хамгийн бага. " +
      "Хоёр төрлийн огтлолцол <b>d* = (T₂ − T₁)/(k₁ − k₂)</b> — үүнээс хол бол T ихтэй, k багатай төрөл хямд (зардлын «шатлал», taper).<br>" +
      "<b>Ерөнхий зардал:</b> C = T + k·d + V·r·t, t = ачих хугацаа + d/хурд, V — ачааны үнэ, r — өдөрт алдах хувь (хүү, муудах): үнэтэй, түргэн муудах ачаанд хурдан төрөл ашигтай.<br>" +
      "<b>Ачаа эргэлт</b> = ачааны масс × зай (т·км); зорчигч эргэлт = зорчигч × км.<br>" +
      "<b>Сүлжээний индекс</b> (v — зангилаа, e — холбоос, p — бүрдэл): β = e/v (мод < 1), γ = e/[3(v − 2)] (хавтгай графын дээд хязгаарт харьцуулсан, 0…1), " +
      "α = (e − v + p)/(2v − 5) (тойргийн хувь), μ = e − v + p — цикломат тоо. Тааффи–Моррилл–Гоулдын загвар: салангид шугам → мод → тойрог → нягт тор.",
    safety: "Компьютерийн загвар. Зардлын коэффициент нь <b>сургалтын утга</b> — бодит тариф түлшний үнэ, ачааны чиглэл (буцах ачаа), хилийн журам, улирлаас их хамаарна. Тээврийн шийдвэрт бодит" +
      "тариф, хугацааг заавал тулгана.",
    steps: ["Ачааны төрөл, зайг сонгож, зардлын муруй ба хамгийн хямд төрлийг харна.", "Зайг өөрчилж огтлолцлын хоёр талд «Хэмжилт бүртгэх».",
      "Ачааг (нүүрс → электрон бараа) сольж, цаг хугацааны үнэ цэнэ огтлолцлыг хэрхэн зөөхийг бүртгэнэ.", "Сүлжээний үе шатыг 1 → 4 болгон, α, β, γ-г бүртгэнэ.",
      "Нүүрсний авто ↔ төмөр замын огтлолцлыг томьёогоор тооцож, «Таны тооцоо»-нд оруулна.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "cargo", n: "Ачаа", opts: CK.map((k) => [k, CARGO[k][0]]), v: "coal" },
      { k: "dist", n: "Тээвэрлэх зай", u: "км", min: 50, max: 6000, step: 50, v: 800 },
      { k: "mass", n: "Ачааны масс", u: "т", min: 1, max: 5000, step: 1, v: 500 },
      { k: "stage", n: "Сүлжээний үе шат", opts: [[1, STG[1]], [2, STG[2]], [3, STG[3]], [4, STG[4]]], v: 2 },
      { k: "be", n: "Таны тооцоо: авто ↔ төмөр замын огтлолцол (нүүрс)", u: "км", min: 50, max: 1500, step: 10, v: 600 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ бүс нутаг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай, км", y: "Нэгж зардал, $/т", type: "line", series: TM.map((m) => ({ n: m.n, c: m.col })) },
    cols: ["Ачаа", "Зай, км", "Масс, т", "Хямд төрөл", "$/т", "т·км", "β", "γ", "α"],
    view: K.view(K.small ? { w: 13.4, h: 8.4, target: [-0.4, 1.8, 0.4], dir: [0, 0.5, 1] } : { w: 15.6, h: 6.9, target: [-0.3, 2.0, 0.3], dir: [0, 0.45, 1] }),
    reset() { st.seed = seed0(); st.log = []; st.nets = []; X.clearRows(); X.result(null); Tr.set(tgOf(st.seed), { rebase: true }); place(); net(); chart(); calc(); },
    onParam(k) {
      if (k === "cargo") { chart(); calc(); X.step(2); } else if (k === "dist" || k === "mass") { calc(); X.step(0); }
      else if (k === "stage") { net(); draw(); X.step(3); } else if (k === "be") X.step(4);
    },
    onAction(k) {
      if (k === "rec") { X.row([CARGO[P.cargo][0], C.d, +P.mass, TM[C.w].n, +C.cs[C.w].toFixed(2), C.tkm, +NI.beta.toFixed(3), +NI.gamma.toFixed(3), +NI.alpha.toFixed(3)]);
        st.log.push([P.cargo, C.d, C.w, +C.cs[C.w].toFixed(2)]); if (st.log.length > 60) st.log.shift(); if (!st.nets.includes(+P.stage)) st.nets.push(+P.stage);
        X.note(`Бүртгэв: ${nfi(C.d)} км — ${TM[C.w].n} хамгийн хямд`); X.step(1); }
      else if (k === "new") { st.seed = seed0(); Tr.set(tgOf(st.seed), { rebase: true }); place(); X.note("Шинэ бүс нутаг (seed)"); draw(); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); bars.forEach((b, q) => { b.scale.y += (hs[q] - b.scale.y) * Math.min(1, dt * 6); }); },
    read: () => [["Хамгийн хямд төрөл", C ? TM[C.w].n : "—"], ["Нэгж зардал", nf(C?.cs[C.w], 1), "$/т"], ["Нийт зардал", nfi(C ? C.cs[C.w] * +P.mass : NaN), "$"], ["Ачаа эргэлт", nfi(C?.tkm), "т·км"],
      ["Огтлолцол авто ↔ төмөр зам", nf(C?.be1, 0), "км"], ["Огтлолцол төмөр зам ↔ усан", nf(C?.be2, 0), "км"], ["β / γ / α", NI ? `${nf(NI.beta, 2)} / ${nf(NI.gamma, 2)} / ${nf(NI.alpha, 2)}` : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, nets: st.nets }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed) && s.seed !== st.seed) { st.seed = s.seed; Tr.set(tgOf(st.seed), { rebase: true }); place(); }
      st.log = arrN(s.log, 60, (r) => [oneOf(r[0], CK, "coal"), num(r[1], 0, 1e4, 0), Math.round(num(r[2], 0, 3, 0)), num(r[3], 0, 1e7, 0)]);
      st.nets = (Array.isArray(s.nets) ? s.nets.slice(0, 4) : []).filter((v) => [1, 2, 3, 4].includes(v)); net(); calc();
    },
    dispose() {},
  };
};

/* ======================= road — Монголын авто замын сүлжээ, хүртээмж ======================= */
// хатуу хучилттай замын БҮДҮҮВЧ (аймгийн төвүүдийн хооронд, ойролцоо) ба төлөвлөж буй шинэ замууд
const RD = [["bol", "hov"], ["hov", "uvs"], ["hov", "ga"], ["ga", "zav"], ["ga", "bh"], ["bh", "uvr"], ["uvr", "arh"], ["uvr", "ub"], ["hvs", "bul"], ["bul", "orh"], ["orh", "dar"],
  ["dar", "sel"], ["dar", "ub"], ["ub", "tov"], ["ub", "dun"], ["dun", "omn"], ["ub", "gs"], ["gs", "dg"], ["ub", "hen"], ["hen", "dor"], ["hen", "sb"]];
const RC = [["zav", "hvs", "Улиастай — Мөрөн"], ["arh", "hvs", "Цэцэрлэг — Мөрөн"], ["bh", "omn", "Баянхонгор — Даланзадгад"], ["dg", "sb", "Сайншанд — Баруун-Урт"],
  ["sb", "dor", "Баруун-Урт — Чойбалсан"], ["uvs", "zav", "Улаангом — Улиастай"], ["arh", "bul", "Цэцэрлэг — Булган"], ["omn", "dg", "Даланзадгад — Сайншанд"]];
let RNC = null;
function rnet(D) {
  if (RNC) return RNC; const A = D.MN.aimag, idx = Object.fromEntries(A.map((a, i) => [a.k, i]));
  // замын урт = их тойргийн зай × (1.12 + рельефийн засвар): шулуун шугамын дагуух өндрийн өөрчлөлтийн нийлбэрээс
  const km = (a, b) => { const p = A[a].at, q = A[b].at, d = hav(p, q); let rise = 0, z0 = NaN;
    for (let s = 0; s <= 16; s++) { const z = D.MN.elev(p[0] + (q[0] - p[0]) * s / 16, p[1] + (q[1] - p[1]) * s / 16); if (z === z && z0 === z0) rise += Math.abs(z - z0); if (z === z) z0 = z; }
    return d * (1.12 + clamp(rise / Math.max(d, 1) / 40, 0, 0.3)); };
  return (RNC = { A, idx, n: A.length, E0: RD.map(([a, b]) => [idx[a], idx[b], km(idx[a], idx[b])]), EC: RC.map(([a, b, n]) => [idx[a], idx[b], km(idx[a], idx[b]), n]) });
}
function drive(o, Tm, pts, cum, u, lift = 0.02) {
  if (!pts || pts.length < 2) return; const a = along(pts, cum, u), b = along(pts, cum, Math.min(1, u + 0.012)), p = Tm.c2w(a[0], a[1], lift), q = Tm.c2w(b[0], b[1], lift);
  o.position.copy(p); const dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz > 1e-9) o.rotation.y = Math.atan2(-dz, dx);
}
const ACC = ["#15803d", "#65a30d", "#eab308", "#f97316", "#dc2626"];
const aName = (a) => (a.center === a.name ? a.name : `${a.center} (${a.name})`);

M.road = (X, K, B, G, D) => {
  const P = X.p, RN = rnet(D), A = RN.A, NA = A.length, AK = A.map((a) => a.k), st = { seed: seed0(), add: [], log: [], pk: 0 };
  let R = null, rpts = null, rcum = null, cu = 0;
  const sc = mnScene(X, K, G, D, { tag: "Монгол орны рельеф ба авто замын бүдүүвч сүлжээ — дарж эх (1-р), очих (2-р) төвийг сонгоно",
    pick: (lon, lat) => { let b = 0, bd0 = Infinity; A.forEach((a, q) => { const d = hav([lon, lat], a.at); if (d < bd0) { bd0 = d; b = q; } });
      X.setParam(st.pk++ % 2 ? "b" : "a", A[b].k); calc(); X.step(1); } });
  const bd = board(G, K, MNBOARD, "Авто замын сүлжээ — хүртээмж");
  const route = sc.T.line([[0, 0], [1, 1]], "#facc15", { max: 240, r: 0.06, glow: true, lift: 0.05 });
  const mA = sc.T.mark(0, 0, "#16a34a", 1.6), mB = sc.T.mark(0, 0, "#dc2626", 1.6), car = X.add(vehicle(K, "road", 0.34)); X.tag(car, "Ачааны машин — сонгосон маршрутаар");
  const edges = () => RN.E0.concat(st.add.map((q) => RN.EC[q]));
  function calc() {
    const E = edges(), ia = Math.max(0, AK.indexOf(P.a)), ib = Math.max(0, AK.indexOf(P.b)), Dm = [], Sm = [];
    for (let s = 0; s < NA; s++) { Dm.push(spd(NA, E, s).d); Sm.push(spd(NA, E, s, true).d); }
    const As = Sm.map((r) => r.reduce((a, b) => a + b, 0)), Ds = Dm.map((r) => r.reduce((a, b) => a + b, 0)); let best = 0;
    for (let q = 1; q < NA; q++) if (As[q] < As[best] || (As[q] === As[best] && Ds[q] < Ds[best])) best = q;
    let sd = 0, nd = 0; for (let i = 0; i < NA; i++) for (let j = i + 1; j < NA; j++) { const h = hav(A[i].at, A[j].at); if (h > 60) { sd += Dm[i][j] / h; nd++; } }
    const Lk = E.reduce((s, e) => s + e[2], 0), path = ia === ib ? [ia] : pathOf(spd(NA, E, ia).pv, ib), hab = hav(A[ia].at, A[ib].at);
    R = { E, ia, ib, As, Ds, best, Lk, dens: Lk / (D.MN.area / 1000), I: netIdx(NA, E), dab: Dm[ia][ib], hab, det: hab > 1 ? Dm[ia][ib] / hab : NaN, mdet: nd ? sd / nd : NaN, path,
      kon: Math.max(...Sm[ia]) };
    const pts = []; for (let q = 1; q < path.length; q++) { const p = A[path[q - 1]].at, r2 = A[path[q]].at; for (let s = q > 1 ? 1 : 0; s <= 10; s++) pts.push(sc.ij(p[0] + (r2[0] - p[0]) * s / 10, p[1] +
      (r2[1] - p[1]) * s / 10)); }
    if (pts.length < 2) { const p = sc.ij(A[ia].at[0], A[ia].at[1]); pts.push(p, [p[0] + 0.01, p[1]]); }
    route.set(pts); rpts = pts; rcum = cumOf(pts, (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])); cu = 0;
    sc.T.place(mA, ...sc.ij(A[ia].at[0], A[ia].at[1])); sc.T.place(mB, ...sc.ij(A[ib].at[0], A[ib].at[1]));
    paint(); draw(); X.act("build", { n: st.add.includes(+P.cand) ? "Замыг хасах" : "Шинэ зам барих" });
  }
  function paint() {
    sc.begin(); const c = sc.c, k = sc.k, col = P.col === "km" ? R.Ds : R.As, mn = Math.min(...col), mx = Math.max(...col);
    RN.EC.forEach((e, q) => { if (st.add.includes(q)) return; const on = q === +P.cand; c.strokeStyle = on ? "rgba(234,88,12,.95)" : "rgba(71,85,105,.5)"; c.lineWidth = (on ? 4.5 : 2.5) * k;
      c.setLineDash([10 * k, 7 * k]); sc.path([A[e[0]].at, A[e[1]].at]); c.stroke(); });
    c.setLineDash([]); c.lineCap = "round";
    R.E.forEach((e, q) => { sc.path([A[e[0]].at, A[e[1]].at]); c.strokeStyle = "#ffffff"; c.lineWidth = 8 * k; c.stroke(); c.strokeStyle = q >= RN.E0.length ? "#ea580c" : "#3f2a1d"; c.lineWidth = 4.5 * k; c.stroke(); });
    A.forEach((a, q) => sc.dot(a.at[0], a.at[1], 6 + Math.sqrt(a.pop) * 0.3, ACC[Math.min(4, Math.floor((col[q] - mn) / ((mx - mn) || 1) * 5))]));
    A.forEach((a, q) => { if (a.k !== "tov") sc.txt(a.at[0], a.at[1], a.center, q === R.ia || q === R.ib ? 19 : 14, q === R.ia ? "#15803d" : q === R.ib ? "#b91c1c" : "#1e293b", -16); });
    sc.end();
  }
  function draw() {
    bd.draw(`${A[R.ia].center} → ${A[R.ib].center}: сүлжээгээр ${nfi(R.dab)} км, шулуун ${nfi(R.hab)} км`, (c, W, H) => {
      const ord = [...Array(NA).keys()].sort((a, b) => R.As[a] - R.As[b] || R.Ds[a] - R.Ds[b]), mx = Math.max(...R.As);
      T1(c, "Шимбелийн индекс A = Σ алхам (бага — хүртээмж сайн)", 16, 66, 17, "#1e3a8a", "left", 800, 520);
      ord.slice(0, 11).forEach((q, r) => { const y = 84 + r * 37, bw = R.As[q] / mx * 200; rbox(c, 186, y, bw, 26, q === R.ia ? "#16a34a" : q === R.best ? "#f59e0b" : "#64748b");
        T1(c, `${r + 1}. ${A[q].center}`, 16, y + 13, 16, "#0f172a", "left", 700, 164); T1(c, `${R.As[q]} · ${nfi(R.Ds[q])} км`, 192 + bw, y + 13, 14, "#0f172a", "left", 700, 540 - 196 - bw); });
      const x0 = 556, I = R.I;
      kv(c, x0, 72, W - x0 - 12, [["Замын нийт урт", nfi(R.Lk) + " км"], ["Сүлжээний нягт", nf(R.dens, 2) + " км/1000 км²"], ["α / β / γ", `${nf(I.alpha, 2)} / ${nf(I.beta, 2)} / ${nf(I.gamma, 2)}`],
        ["Тойруу замын индекс (хос)", nf(R.det, 2)], ["Дундаж тойруу индекс", nf(R.mdet, 2)], [`Шимбел: ${A[R.ia].center}`, R.As[R.ia] + " алхам"], ["Кёнигийн тоо (эх)", R.kon + " алхам"],
        ["Хамгийн хүртээмжтэй", A[R.best].center, "#b45309"], ["Шинэ зам", st.add.length ? st.add.length + " (" + nfi(st.add.reduce((s, q) => s + RN.EC[q][2], 0)) + " км)" : "—"]], 17, 1.42);
      T1(c, "Тойруу индекс = сүлжээн дэх зай / шулуун зай (1 = шулуун). Улбар — шинэ зам, тасархай — төлөвлөж буй.", 16, H - 40, 14, "#475569", "left", 600, W - 32);
    });
  }
  function score() {
    const Lg = st.log, pairs = new Set(Lg.filter((r) => r[0] !== r[1]).map((r) => Math.min(r[0], r[1]) + "-" + Math.max(r[0], r[1]))), Ls = new Set(Lg.map((r) => Math.round(r[3])));
    let dec = null; for (const a of Lg) for (const b of Lg) if (a[0] === b[0] && b[3] > a[3] + 1 && b[5] < a[5] && !dec) dec = [a, b];
    const c1 = pairs.size >= 3, c2 = Ls.size >= 2, c3 = Lg.some((r) => r[4] > 0), c4 = P.ans === AK[R.best], c5 = !!dec, sc0 = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 25 : 0);
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(c1)} ${pairs.size} хос төвийн тойруу замын индексийг бүртгэсэн (≥ 3, 20)<br>${ok(c2)} Сүлжээний ${Ls.size} өөр төлөвийг (замын урт) харьцуулсан (≥ 2, 20)<br>` +
      `${ok(c3)} Шинэ замаар тойрог үүсгэж α > 0 болгосон (15)<br>${ok(c4)} Хамгийн хүртээмжтэй төв: таны хариулт ${A[Math.max(0, AK.indexOf(P.ans))].center}, тооцоо ${A[R.best].center} (Шимбелийн` +
        `индекс ${R.As[R.best]}) (20)<br>` +
      `${ok(c5)} Шинэ зам барьсны дараа нэг төвийн Шимбелийн индекс буурсныг бүртгэсэн (25)${dec ? ` — ${A[dec[0][0]].center}: ${dec[0][5]} → ${dec[1][5]} алхам` : ""}<br>` +
      `Одоогийн сүлжээ: ${nfi(R.Lk)} км, нягт ${nf(R.dens, 2)} км/1000 км² (лавлах: Монголын хатуу хучилттай замын нягт ≈ 7–9 км/1000 км², Япон, Европт бүх төрлийн зам 300–3 000 — ойролцоо).`);
    X.step(5);
  }
  const AO = A.map((a) => [a.k, aName(a)]);
  return {
    title: "Авто замын сүлжээ: нягт, тойруу замын индекс, Шимбелийн хүртээмж",
    goal: "Монголын аймгийн төвүүдийн хоорондох хатуу хучилттай замын <b>бүдүүвч сүлжээ</b> дээр <b>замын нягт</b>, хос төвийн <b>тойруу замын индекс</b>, төв бүрийн <b>Шимбелийн хүртээмж</b>-ийг хэмжиж, " +
      "<b>шинэ зам</b> барихад хүртээмж, холболтын индекс хэрхэн өөрчлөгдөхийг тогтоох; хамгийн хүртээмжтэй төвийг олох.",
    kit: ["Монгол орны 3D рельеф (бүдүүвч өндрийн загвар)", "22 төв (аймгийн төв, нийслэл), 21 замын холбоос", "Төлөвлөж буй 8 шинэ зам", "Зайн матриц (Дийкстра), хүртээмжийн самбар"],
    theory: "<b>Замын нягт</b> = замын нийт урт / нутаг дэвсгэрийн талбай (км/1000 км²) — эсвэл 10 000 хүнд ногдох км. <b>Тойруу замын индекс</b> (detour index) = сүлжээн дэх хамгийн богино зай / шулуун зай; " +
      "1.0-д ойр бол шууд, 1.5-аас их бол сүлжээ сул. <b>Шимбелийн индекс</b> A<sub>i</sub> = Σ<sub>j</sub> d<sub>ij</sub> — i зангилаанаас бусад бүх зангилаа хүртэлх хамгийн богино замын" +
        "<b>алхмын</b> (эсвэл км) нийлбэр: бага бол хүртээмж сайн. " +
      "<b>Кёнигийн тоо</b> — хамгийн алс зангилаа хүртэлх алхам. Модон сүлжээ (e = v − 1)-д α = 0; шинэ холбоос тойрог үүсгэж α, γ-г өсгөж, тойруу индексийг бууруулна.<br>" +
      "Замын урт = их тойргийн зай × (1.12 + рельефийн засвар) — <b>ойролцоо</b>; бүдүүвч нь бодит замын чиглэл, хучилтын төлөвийг бүрэн илэрхийлэхгүй.",
    safety: "Компьютерийн загвар. Хээрийн замын судалгаанд зам тээврийн аюулгүй байдлын дүрмийг мөрдөж, хөдөлгөөнтэй замын хажууд хэмжилт хийхдээ тусгай хантааз өмсөж, зогсоолын талбай ашиглана. " +
      "Сүлжээ ба урт — сургалтын бүдүүвч, албан ёсны замын сангийн өгөгдөл биш.",
    steps: ["Эх ба очих төвийг сонгож (эсвэл рельеф дээр дарж) тойруу замын индексийг уншина.", "3-аас доошгүй хос төвийг бүртгэнэ.",
      "Хүртээмжийн өнгөөр (Шимбел) хамгийн хүртээмжтэй төвийг тодорхойлж «Таны хариулт»-нд сонгоно.", "Төлөвлөж буй замыг сонгож «Шинэ зам барих» — α, нягт, Шимбел хэрхэн өөрчлөгдөхийг бүртгэнэ.",
      "Шинэ замаар нэг төвийн хүртээмж сайжирсныг харьцуулна.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "a", n: "Эх төв", opts: AO, v: "uvs" },
      { k: "b", n: "Очих төв", opts: AO, v: "hvs" },
      { k: "cand", n: "Төлөвлөж буй зам", opts: RC.map((r, q) => [q, r[2]]), v: 0 },
      { k: "col", n: "Хүртээмжийн өнгө", opts: [["step", "Шимбел — алхмаар"], ["km", "Зайгаар (км)"]], v: "step" },
      { k: "ans", n: "Таны хариулт: хамгийн хүртээмжтэй төв", opts: AO, v: "zav" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "build", n: "Шинэ зам барих", icon: "plus" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Сүлжээ", "Урт, км", "Нягт", "α", "Хос", "Зай, км", "Тойруу", "Шимбел (эх)"],
    view: MNVIEW(K),
    reset() { st.seed = seed0(); st.add = []; st.log = []; st.pk = 0; X.clearRows(); X.result(null); calc(); },
    onParam(k) { calc(); if (k === "a" || k === "b") X.step(0); else if (k === "ans" || k === "col") X.step(2); else if (k === "cand") X.step(3); },
    onAction(k) {
      if (k === "rec") { const I = R.I; X.row([st.add.length ? "+" + st.add.length + " зам" : "Одоогийн", Math.round(R.Lk), +R.dens.toFixed(2), +I.alpha.toFixed(3), `${A[R.ia].center}–${A[R.ib].center}`,
        Math.round(R.dab), +(R.det || 0).toFixed(3), R.As[R.ia]]); st.log.push([R.ia, R.ib, +(R.det || 0).toFixed(3), Math.round(R.Lk), +I.alpha.toFixed(3), R.As[R.ia]]);
        if (st.log.length > 60) st.log.shift(); X.note(`Бүртгэв: тойруу индекс ${nf(R.det, 2)}, Шимбел ${R.As[R.ia]}`); X.step(1); if (st.add.length) X.step(4); }
      else if (k === "build") { const q = +P.cand, i = st.add.indexOf(q); if (i >= 0) st.add.splice(i, 1); else st.add.push(q); calc();
        X.note(i >= 0 ? `Хасав: ${RC[q][2]}` : `Барив: ${RC[q][2]} (${nfi(RN.EC[q][2])} км)`); X.step(3); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); cu = (cu + dt * 0.07) % 1; drive(car, sc.T, rpts, rcum, cu); },
    read: () => [["Замын нийт урт", nfi(R?.Lk), "км"], ["Сүлжээний нягт", nf(R?.dens, 2), "км/1000 км²"], ["α / β / γ", R ? `${nf(R.I.alpha, 2)} / ${nf(R.I.beta, 2)} / ${nf(R.I.gamma, 2)}` : "—"],
      ["Сүлжээн дэх зай", nfi(R?.dab), "км"], ["Шулуун зай", nfi(R?.hab), "км"], ["Тойруу замын индекс", nf(R?.det, 2)], ["Шимбелийн индекс (эх)", R ? R.As[R.ia] : "—", "алхам"],
      ["Дундаж тойруу индекс", nf(R?.mdet, 2)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, add: st.add, log: st.log, pk: st.pk }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.pk = Math.round(num(s.pk, 0, 1e6, 0));
      st.add = [...new Set((Array.isArray(s.add) ? s.add.slice(0, RC.length) : []).filter((v) => Number.isInteger(v) && v >= 0 && v < RC.length))];
      st.log = arrN(s.log, 60, (r) => [Math.round(num(r[0], 0, NA - 1, 0)), Math.round(num(r[1], 0, NA - 1, 0)), num(r[2], 0, 50, 0), num(r[3], 0, 1e6, 0), num(r[4], 0, 1, 0), Math.round(num(r[5], 0, 1e4, 0))]);
      calc();
    },
    dispose() {},
  };
};

/* ======================= rail — Монголын төмөр замын сүлжээ, коридор, цариг ======================= */
// өртөө: [нэр, D.MN.rail-ийн шугам, цэгийн индекс, хилийн боомт бол хөршийн өртөө]
const RST = { sb: ["Сүхбаатар", 0, 0, "Наушки (ОХУ)"], dar: ["Дархан", 0, 1], ub: ["Улаанбаатар", 0, 3], choir: ["Чойр", 0, 5], sain: ["Сайншанд", 0, 7], zu: ["Замын-Үүд", 0, 8, "Эрээн (БНХАУ)"],
  erd: ["Эрдэнэт", 1, 3], cho: ["Чойбалсан", 2, 0], ere: ["Эрээнцав", 2, 3, "Соловьевск (ОХУ)"], tt: ["Тавантолгой", 3, 0], gs: ["Гашуунсухайт", 3, 3, "Ганцмод (БНХАУ)"], zb: ["Зүүнбаян", 4, 0],
  kh: ["Ханги", 4, 3, "Мандал (БНХАУ)"] };
// D.MN.rail-д байхгүй холбоос (ойролцоо): Тавантолгой — Зүүнбаян, Сайншанд — Зүүнбаян
const XTZ = [[105.5, 43.6], [106.6, 43.78], [107.9, 43.98], [109.1, 44.28], [110.12, 44.55]], XSZ = [[110.13, 44.89], [110.12, 44.55]];
const RSEG = [["sb", "dar", 0, 0, 1], ["dar", "ub", 0, 1, 3], ["ub", "choir", 0, 3, 5], ["choir", "sain", 0, 5, 7], ["sain", "zu", 0, 7, 8], ["dar", "erd", 1, 0, 3], ["cho", "ere", 2, 0, 3],
  ["tt", "gs", 3, 0, 3, 1435], ["zb", "kh", 4, 0, 3], ["tt", "zb", -1], ["sain", "zb", -2]];
const RT = [
  { k: "tr", n: "Транзит: Улаан-Үд → Сүхбаатар → Замын-Үүд → Бээжин", st: ["sb", "dar", "ub", "choir", "sain", "zu"], fin: ["Улаан-Үд — Наушки", 255, 1520], fout: ["Эрээн — Бээжин", 840, 1435], dest: "cn" },
  { k: "ttg", n: "Нүүрс: Тавантолгой → Гашуунсухайт → Баотоу", st: ["tt", "gs"], fout: ["Ганцмод — Баотоу", 480, 1435], dest: "cn" },
  { k: "ttk", n: "Нүүрс: Тавантолгой → Зүүнбаян → Ханги → Баотоу", st: ["tt", "zb", "kh"], fout: ["Мандал — Баотоу", 420, 1435], dest: "cn" },
  { k: "ttz", n: "Нүүрс: Тавантолгой → Зүүнбаян → Замын-Үүд → Баотоу", st: ["tt", "zb", "sain", "zu"], fout: ["Эрээн — Баотоу", 600, 1435], dest: "cn" },
  { k: "erd", n: "Зэсийн баяжмал: Эрдэнэт → Замын-Үүд → Тяньжинь боомт", st: ["erd", "dar", "ub", "choir", "sain", "zu"], fout: ["Эрээн — Тяньжинь боомт", 1000, 1435], dest: "cn" },
  { k: "imp", n: "Импорт: Тяньжинь боомт → Замын-Үүд → Улаанбаатар", st: ["zu", "sain", "choir", "ub"], fin: ["Тяньжинь боомт — Эрээн", 1000, 1435], dest: "mn" },
  { k: "vos", n: "Нүүрс: Тавантолгой → Сүхбаатар → Восточный боомт (ОХУ)", st: ["tt", "zb", "sain", "choir", "ub", "dar", "sb"], fout: ["Наушки — Восточный боомт", 4250, 1520], dest: "ru" },
  { k: "cho", n: "Чойбалсан → Эрээнцав → Борзя (ОХУ)", st: ["cho", "ere"], fout: ["Соловьевск — Борзя", 110, 1520], dest: "ru" },
];
const RTK = RT.map((r) => r.k);
const GMT = { reload: ["Ачааг шилжүүлэн ачих", 7, 1.5], bogie: ["Тэргэнцэр солих", 3.5, 0.6], dual: ["Хос царигийн зам (1520 + 1435)", 0.8, 0.15] };
const GMK = Object.keys(GMT), GCOL = { 1520: "#b91c1c", 1435: "#1d4ed8" };
const stLL = (D, k) => D.MN.rail[RST[k][1]].line[RST[k][2]];
const segLine = (D, s) => (s[2] >= 0 ? D.MN.rail[s[2]].line.slice(s[3], s[4] + 1) : s[2] === -1 ? XTZ : XSZ);
// төмөр зам хөндийгөөр явдаг тул: цэгийн эргэн тойрны (≈ ±18 км) хамгийн нам өндөр — бүдүүвч DEM-ийн оргилыг тойрно
const vz = (D, lo, la) => { let m = Infinity;
  for (const a of [-0.25, -0.12, 0, 0.12, 0.25]) for (const b of [-0.15, -0.08, 0, 0.08, 0.15]) { const z = D.MN.elev(lo + a, la + b); if (z < m) m = z; } return m < Infinity ? m : NaN; };
function railRoute(D, r) {
  const pts = [], segs = []; let dom = 0;
  for (let q = 1; q < r.st.length; q++) { const a = r.st[q - 1], b = r.st[q], s = RSEG.find((e) => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)); let ln = segLine(D, s);
    if (s[0] !== a) ln = ln.slice().reverse();
    const km = plen(ln) * 1.08; segs.push({ n: RST[a][0] + " — " + RST[b][0], km, g: s[5] || 1520, f: 0 }); dom += km; ln.forEach((p, i) => { if (q === 1 || i) pts.push(p); }); }
  const legs = [...(r.fin ? [{ n: r.fin[0], km: r.fin[1], g: r.fin[2], f: 1 }] : []), ...segs, ...(r.fout ? [{ n: r.fout[0], km: r.fout[1], g: r.fout[2], f: 1 }] : [])];
  let br = 0; for (let q = 1; q < legs.length; q++) if (legs[q].g !== legs[q - 1].g) br++;
  // өндрийн профиль: 5 км алхмаар (D.MN.elev), өгсүүр — 10 км-ийн цонхоор (‰ = м/км)
  const prof = []; let acc = 0, zp = 1000;
  for (let q = 1; q < pts.length; q++) { const d = hav(pts[q - 1], pts[q]) * 1.08, n = Math.max(1, Math.round(d / 5));
    for (let s = q > 1 ? 1 : 0; s <= n; s++) { const lo = pts[q - 1][0] + (pts[q][0] - pts[q - 1][0]) * s / n, la = pts[q - 1][1] + (pts[q][1] - pts[q - 1][1]) * s / n, z = vz(D, lo, la); if (z === z) zp = z;
      prof.push([+(acc + d * s / n).toFixed(1), Math.round(zp)]); } acc += d; }
  let gmax = 0; for (let q = 2; q < prof.length; q++) { const dd = prof[q][0] - prof[q - 2][0]; if (dd > 0) gmax = Math.max(gmax, Math.abs(prof[q][1] - prof[q - 2][1]) / dd); }
  return { pts, legs, dom, tot: legs.reduce((s, l) => s + l.km, 0), br, bor: (r.fin ? 1 : 0) + (r.fout ? 1 : 0), prof, gmax };
}

M.rail = (X, K, B, G, D) => {
  const P = X.p, st = { seed: seed0(), log: [] }; let R = null, C = null, tp = null, tc = null, cu = 0;
  const sc = mnScene(X, K, G, D, { tag: "Монгол орны рельеф ба төмөр замын сүлжээ (улаан — 1520 мм, цэнхэр — 1435 мм цариг)" });
  const bd = board(G, K, MNBOARD, "Төмөр замын коридор");
  const route = sc.T.line([[0, 0], [1, 1]], "#facc15", { max: 200, r: 0.065, glow: true, lift: 0.06 });
  const borders = Object.keys(RST).filter((k) => RST[k][3]).map((k) => { const q = sc.ij(...stLL(D, k)), m = sc.T.mark(q[0], q[1], "#dc2626", 1.5); X.tag(m.head,
    `Хилийн боомт: ${RST[k][0]} — ${RST[k][3]}`); return m; });
  const train = X.add(vehicle(K, "rail", 0.36)); X.tag(train, "Ачааны галт тэрэг — сонгосон коридороор");
  function calc() {
    const r = RT[Math.max(0, RTK.indexOf(P.route))], gm = GMT[P.gm]; R = railRoute(D, r); R.r = r;
    const cost = R.legs.reduce((s, l) => s + l.km * (l.g === 1520 ? 0.032 : 0.028), 0) + R.br * gm[1] + R.bor * 3 + 4, time = R.tot / 720 + R.br * gm[2] + R.bor * 0.5 + 1;
    const cap = +P.trains * +P.mass * 365 / 1e6; C = { cost, time, cap, util: +P.q / cap, tkm: +P.q * R.tot / 1000, tdom: +P.q * R.dom / 1000 };
    tp = R.pts.map((p) => sc.ij(p[0], p[1])); tc = cumOf(tp, (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])); route.set(tp); cu = 0;
    X.plotSet(0, R.prof.filter((_, q) => q % 2 === 0).slice(0, 300)); paint(); draw();
  }
  function paint() {
    sc.begin(); const c = sc.c, k = sc.k; c.lineCap = c.lineJoin = "round";
    for (const s of RSEG) { const ln = segLine(D, s); sc.path(ln); c.strokeStyle = "#ffffff"; c.lineWidth = 9 * k; c.stroke(); c.strokeStyle = GCOL[s[5] || 1520]; c.lineWidth = 5 * k;
      c.setLineDash(s[2] < 0 ? [12 * k, 6 * k] : []);
      c.stroke(); c.setLineDash([]); }
    for (const kk of Object.keys(RST)) { const p = stLL(D, kk), bo = !!RST[kk][3]; sc.dot(p[0], p[1], bo ? 9 : 7, bo ? "#dc2626" : "#0f172a"); sc.txt(p[0], p[1], RST[kk][0], 15,
      bo ? "#991b1b" : "#0f172a", kk === "zb" || kk === "dar" ? 18 : -18); }
    const r = R.r, lab = (kk, s, up) => { const p = stLL(D, kk); sc.txt(p[0], p[1], s, 16, "#1e3a8a", up ? -40 : 40); };
    if (r.fin) lab(r.st[0], "← " + r.fin[0] + " " + nfi(r.fin[1]) + " км", true); if (r.fout) lab(r.st[r.st.length - 1], "→ " + r.fout[0] + " " + nfi(r.fout[1]) + " км", false);
    sc.end();
  }
  function draw() {
    const r = R.r; bd.draw(r.n, (c, W, H) => {
      const pr = KIT.plot(c, 6, 50, 560, 250, [{ pts: R.prof, c: "#7c2d12", w: 3, fill: true }], { xl: "Монголын нутаг дахь зай, км", yl: "Өндөр, м", s: 15 });
      T1(c, `Хамгийн их өгсүүр (10 км-ийн дундаж): ${nf(R.gmax, 1)} ‰`, pr.X0 + 8, pr.Y0 + 14, 15, "#7c2d12", "left", 800, 480);
      // цариг ба хилийн туузан бүдүүвч
      const y0 = 340, x0 = 16, w0 = 540; T1(c, "Царигийн бүдүүвч (зайгаар):", x0, y0 - 16, 16, "#0f172a", "left", 800, w0); let xx = x0;
      R.legs.forEach((l, q) => { const lw = Math.max(18, l.km / R.tot * w0); c.fillStyle = GCOL[l.g]; c.globalAlpha = l.f ? 0.45 : 1; c.fillRect(xx, y0, lw - 2, 28); c.globalAlpha = 1;
        if (q && l.g !== R.legs[q - 1].g) { c.fillStyle = "#f59e0b"; c.beginPath(); c.moveTo(xx - 1, y0 - 6); c.lineTo(xx + 7, y0 + 14); c.lineTo(xx - 1, y0 + 34); c.lineTo(xx - 9, y0 + 14); c.fill(); }
        xx += lw; });
      T1(c, "■ 1520 мм (ОХУ, Монгол)", x0, y0 + 50, 15, GCOL[1520], "left", 800, 260); T1(c, "■ 1435 мм (БНХАУ, стандарт)", x0 + 270, y0 + 50, 15, GCOL[1435], "left", 800, 270);
      T1(c, "◆ цариг солих цэг · бүдэг — гадаад хэсэг", x0, y0 + 74, 15, "#b45309", "left", 700, w0);
      R.legs.slice(0, 5).forEach((l, q) => T1(c, `${l.f ? "гадаад" : "дотоод"} · ${l.n}: ${nfi(l.km)} км, ${l.g} мм`, x0, y0 + 104 + q * 22, 14, "#334155", "left", 600, w0));
      kv(c, 580, 72, W - 592, [["Нийт зай / Монголд", `${nfi(R.tot)} / ${nfi(R.dom)} км`], ["Цариг солих", `${R.br} удаа`], ["Хилийн боомт", `${R.bor}`], ["Арга", GMT[P.gm][0]],
        ["Хугацаа", nf(C.time, 1) + " хоног"], ["Тээврийн зардал", nf(C.cost, 1) + " $/т"], ["Ачаа эргэлт", nf(C.tkm, 2) + " тэрбум т·км/жил"], ["Монголын нутагт", nf(C.tdom, 2) + " тэрбум т·км"],
        ["Шугамын хүчин чадал", nf(C.cap, 1) + " сая т/жил"], ["Ачаалал", nf(C.util * 100, 0) + " %", C.util > 1 ? "#dc2626" : C.util > 0.85 ? "#d97706" : "#15803d"]], 17, 1.42);
    });
  }
  function score() {
    const Lg = st.log, rs = new Set(Lg.map((r) => r[0])), dests = new Set(Lg.map((r) => RT[RTK.indexOf(r[0])]?.dest));
    let gm2 = false; for (const k of rs) { const g = new Set(Lg.filter((r) => r[0] === k && r[5] > 0).map((r) => r[1])); if (g.size >= 2) gm2 = true; }
    const c1 = rs.size >= 4, c2 = rs.has("ttg") && (rs.has("ttk") || rs.has("ttz")), c3 = gm2, c4 = Lg.some((r) => r[2] >= 20 && r[6] <= 0.85), c5 = dests.has("ru") && dests.has("cn");
    const sc0 = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0), a = Lg.find((r) => r[0] === "ttg"), b = Lg.find((r) => r[0] === "ttz" || r[0] === "ttk");
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(c1)} ${rs.size} коридорыг харьцуулсан (≥ 4, 20)<br>` +
      `${ok(c2)} Тавантолгойн нүүрсний экспортыг 1435 мм (Гашуунсухайт) ба 1520 мм (цариг солих) замаар харьцуулсан (20)${a && b ? ` — ${nf(a[7], 1)} ба ${nf(b[7], 1)} $/т, ${nf(a[8], 1)} ба` +
        `${nf(b[8], 1)} хоног` : ""}<br>` +
      `${ok(c3)} Цариг солих 2-оос олон аргыг нэг коридорт туршсан (20)<br>${ok(c4)} Жилд ≥ 20 сая т ачаанд ачааллыг ≤ 85 % болгосон (галт тэрэгний тоо, жин) (20)<br>` +
      `${ok(c5)} ОХУ ба БНХАУ-ын чиглэлийг хоёуланг нь бүртгэсэн (20)<br>Лавлах: Монголын төмөр зам 1520 мм; Хятад 1435 мм — Замын-Үүд/Эрээнд цариг солино; Чойбалсангийн шугам үндсэн сүлжээнээс тусдаа (ойролцоо).`);
    X.step(5);
  }
  return {
    title: "Төмөр замын сүлжээ: коридор, цариг, хилийн боомт, ачаа эргэлт",
    goal: "Монголын төмөр замын <b>сүлжээ, коридорыг</b> 3D рельеф дээр судалж, экспорт, импорт, транзитын чиглэл бүрийн <b>зай, хилийн боомт, цариг солих</b> (1520 ↔ 1435 мм) тоо, хугацаа, зардлыг харьцуулах; " +
      "<b>ачаа эргэлт</b> (т·км) ба шугамын <b>хүчин чадлын ачаалал</b>-ыг тооцож, өндрийн профайлаас өгсүүрийг (‰) унших.",
    kit: ["Монгол орны 3D рельеф, төмөр замын 11 хэсэг (D.MN.rail + 2 холбоос, ойролцоо)", "5 хилийн боомт, 8 тээврийн чиглэл", "Цариг солих 3 арга", "Өндрийн профиль (график), царигийн бүдүүвч"],
    theory: "<b>Цариг</b> — төмөр замын хоёр төмрийн хоорондох зай: ОХУ, Монгол 1520 мм, Хятад, Европ 1435 мм. Цариг өөр хилд ачааг <b>шилжүүлэн ачих</b>, вагоны <b>тэргэнцэр солих</b> эсвэл <b>хос" +
      "царигийн</b> зам тавих " +
      "(хөрөнгө оруулалт их, шилжилт бараг үгүй) шаардана. <b>Коридор</b> — гол ачааны урсгал дамжих тээврийн тэнхлэг (Улаан-Үд — Улаанбаатар — Бээжин). <b>Ачаа эргэлт</b> = ачааны масс × зай (т·км); " +
      "<b>хүчин чадал</b> ≈ хоногт галт тэрэгний тоо × цэвэр жин × 365; ачаалал 85 %-иас их бол саатал огцом өснө. <b>Өгсүүр</b> ‰ = өндрийн өөрчлөлт (м) / зай (км); хүнд ачааны шугамд удирдах өгсүүр" +
        "ихэвчлэн 6–12 ‰.<br>" +
      "Профиль 10 км-ийн дундаж налуу (бүдүүвч DEM) тул бодит хамгийн их өгсүүрээс бага гарна. Зардал, хурд — <b>сургалтын утга</b>: 1520 мм 0.032 $/т·км, 1435 мм 0.028 $/т·км, хил 3 $/т ба 0.5" +
        "хоног, дундаж хурд 720 км/хоног.",
    safety: "Компьютерийн загвар. Төмөр замын ойролцоо хээрийн ажилд зөвхөн зөвшөөрөгдсөн гарцаар гарч, замын хамгаалалтын бүсэд (төмрөөс 5 м дотор) зогсохгүй; галт тэрэгний дохиог үргэлж сонсоно. " +
      "Шугамын урт, цариг, хүчин чадал — ойролцоо, албан ёсны мэдээлэл биш.",
    steps: ["Чиглэлийг сонгож 3D коридор, профиль, царигийн бүдүүвчийг харна.", "Тавантолгойн нүүрсний 3 чиглэлийг (Гашуунсухайт, Ханги, Замын-Үүд) бүртгэж харьцуулна.",
      "Цариг солих аргыг сольж хугацаа, зардлын ялгааг бүртгэнэ.", "Жилийн ачааг 20 сая т-оос дээш болгож, галт тэрэгний тоо, жингээр ачааллыг ≤ 85 % болгоно.",
      "ОХУ-ын (Восточный, Борзя) ба Хятадын чиглэлийг харьцуулна.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "route", n: "Тээврийн чиглэл", opts: RT.map((r) => [r.k, r.n]), v: "tr" },
      { k: "gm", n: "Цариг солих арга", opts: GMK.map((k) => [k, GMT[k][0]]), v: "reload" },
      { k: "q", n: "Жилийн ачаа", u: "сая т", min: 1, max: 50, step: 1, v: 15 },
      { k: "trains", n: "Хоногт галт тэрэг (нэг чиглэлд)", u: "", min: 2, max: 40, step: 1, v: 10 },
      { k: "mass", n: "Галт тэрэгний цэвэр жин", u: "т", min: 2000, max: 6000, step: 500, v: 4000 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Монголын нутаг дахь зай, км", y: "Өндөр, м", type: "line", series: [{ n: "Өндрийн профиль", c: "#7c2d12" }] },
    cols: ["Чиглэл", "Зай, км", "Цариг солих", "Арга", "Хоног", "$/т", "тэрбум т·км", "Ачаалал, %"],
    view: MNVIEW(K),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); calc(); },
    onParam(k) { calc(); X.step(k === "route" ? 0 : k === "gm" ? 2 : 3); },
    onAction(k) {
      if (k === "rec") { X.row([R.r.n.split(":")[0] + ": " + RST[R.r.st[0]][0] + " → " + (R.r.fout ? R.r.fout[0].split(" — ")[1] : RST[R.r.st[R.r.st.length - 1]][0]), Math.round(R.tot), R.br,
        GMT[P.gm][0], +C.time.toFixed(2), +C.cost.toFixed(2), +C.tkm.toFixed(3), Math.round(C.util * 100)]);
        st.log.push([P.route, P.gm, +P.q, +P.trains, +P.mass, R.br, +C.util.toFixed(3), +C.cost.toFixed(2), +C.time.toFixed(2)]); if (st.log.length > 60) st.log.shift();
        X.note(`Бүртгэв: ${nfi(R.tot)} км, ${R.br} удаа цариг солих`); X.step(1); if (RT[RTK.indexOf(P.route)].dest === "ru") X.step(4); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); cu = (cu + dt * 0.06) % 1; drive(train, sc.T, tp, tc, cu, 0.03); },
    read: () => [["Нийт зай", nfi(R?.tot), "км"], ["Монголын нутагт", nfi(R?.dom), "км"], ["Цариг солих", R ? R.br : "—", "удаа"], ["Хилийн боомт", R ? R.bor : "—"], ["Хугацаа", nf(C?.time, 1), "хоног"],
      ["Зардал", nf(C?.cost, 1), "$/т"], ["Ачаа эргэлт", nf(C?.tkm, 2), "тэрбум т·км/жил"], ["Хүчин чадлын ачаалал", nf(C ? C.util * 100 : NaN, 0), "%"], ["Хамгийн их өгсүүр (10 км)", nf(R?.gmax, 1), "‰"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = arrN(s.log, 60, (r) => [oneOf(r[0], RTK, "tr"), oneOf(r[1], GMK, "reload"), num(r[2], 1, 50, 1), num(r[3], 2, 40, 2), num(r[4], 2000, 6000, 4000), Math.round(num(r[5], 0, 5, 0)), num(r[6], 0, 100, 0),
        num(r[7], 0, 1e4, 0), num(r[8], 0, 1e3, 0)]);
      calc();
    },
    dispose() {},
  };
};

/* ======================= air — агаарын тээврийн сүлжээ ======================= */
const ASET = { asia: ["Улаанбаатар", "Бээжин", "Сөүл", "Токио", "Шанхай", "Бангкок", "Сингапур", "Дели"], world: ["Лондон", "Парис", "Москва", "Нью-Йорк", "Лос-Анжелес", "Токио", "Сингапур", "Сидней"],
  mix: ["Улаанбаатар", "Москва", "Истанбул", "Дели", "Бээжин", "Сөүл", "Токио", "Бангкок"] };
const ASN = { asia: "Зүүн, Зүүн өмнөд Азийн 8 хот", world: "Дэлхийн 8 том хот", mix: "Евразийн 8 хот (Улаанбаатартай)" };
// локсодром (тогтмол азимуттай шугам): Меркаторын координатаар шулуун
function rhumb(a, b, n = 80) {
  const f1 = a[1] * D2R, f2 = b[1] * D2R, y = (f) => Math.log(Math.tan(PI / 4 + clamp(f, -1.5, 1.5) / 2)); let dl = b[0] - a[0]; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
  const y1 = y(f1), y2 = y(f2), pts = []; for (let s = 0; s <= n; s++) { const t = s / n; let lon = a[0] + dl * t; if (lon > 180) lon -= 360; if (lon < -180) lon += 360; pts.push([lon,
    (2 * Math.atan(Math.exp(y1 + (y2 - y1) * t)) - PI / 2) * R2D]); }
  const dp = y2 - y1, df = f2 - f1, q = Math.abs(dp) > 1e-12 ? df / dp : Math.cos(f1); return { pts, d: Math.sqrt(df * df + q * q * (dl * D2R) ** 2) * 6371 };
}
// нислэгийн хугацаа (ц): 850 км/ц аялалын хурд + 0.6 ц (хөөрөх, буух); тийрэлтэт урсгал — 40° өргөрөгт хамгийн хүчтэй баруун салхи
function ftime(a, b, w) {
  const p = gcPath(a, b, 24); let s = 0; for (let q = 1; q < p.length; q++) { const br = bearing(p[q - 1], p[q]) * D2R, la = (p[q - 1][1] + p[q][1]) / 2;
    s += Math.sin(br) * Math.exp(-(((Math.abs(la) - 40) / 18) ** 2)); }
  return hav(a, b) / Math.max(300, 850 + w * s / (p.length - 1)) + 0.6;
}

M.air = (X, K, B, G, D) => {
  const P = X.p, CI = D.W.cities, CN = CI.map((c) => c.name), st = { seed: seed0(), log: [] }, SK = Object.keys(ASET);
  const ids = (k) => ASET[k].map((n) => CN.indexOf(n)).filter((i) => i >= 0);
  const GA = [-3.7, 3.05, -0.3], GR = 2.35; let F = null, H = null, mid = [0, 30], fp = null, fc = null, fu = 0;
  const gl = G.globe({ r: GR, at: GA, tilt: 0, paint: (c, W, Hh) => paintWorld(c, W, Hh, D), tag: "Бөмбөрцөг — их тойргийн нислэгийн зам; хот дээр дарж очих газрыг сонгоно" }); globeStand(X, K, GA, GR);
  X.tag(gl.mesh, "Бөмбөрцөг — хот дээр дарж очих газрыг сонгоно", () => { const q = globePick(G, gl); if (!q) return; let b = 0, bd0 = Infinity; CI.forEach((c, i) => { const d = hav(q, c.at);
    if (d < bd0) { bd0 = d; b = i; } });
    if (bd0 > 1500) { X.note("Хотоос хол — 40 хотын аль нэгэнд ойр дарна уу", true); return; } X.setParam("to", CN[b]); calc(); X.step(0); });
  const cm = CI.map((c) => gl.marker(c.at[1], c.at[0], "#fde047", GR * 0.018));
  const arc = gl.arc(CI[0].at, CI[1].at, "#facc15", 0.05), rh = K.trace(80, "#f97316", GR * 0.007, { parent: gl.spin }), netA = Array.from({ length: 28 }, () => gl.arc(CI[0].at, CI[1].at, "#38bdf8", 0.025));
  const fly = new T.Group(), fm = K.sculpt("gecb-fly", (s) => s.cyl(0.085, 0.085, 1.2, -0.6, 0, 0, "#f8fafc", { rz: -PI / 2 }).sph(0.085, 0.6, 0, 0, "#f8fafc", { sx: 1.7 }).box(0.3, 0.025, 1.3, 0.02, -0.02, 0, "#e11d48")
    .box(0.2, 0.26, 0.025, -0.52, 0.02, 0, "#e11d48")); fm.rotation.y = -PI / 2; fm.scale.setScalar(0.22); fly.add(fm); X.add(fly);
  const bd = board(G, K, { w: 7.9, at: [3.55, 0, -1.0], tilt: -0.14 }, "Нислэгийн зам ба сүлжээ");
  X.add(K.sculpt("gecb-pod", (s) => s.rbox(1.5, 0.08, 1.05, 0.03, 0, 0, 0, "#334155")), -0.3, 0, 2.3); X.tag(X.add(vehicle(K, "air", 1.1), -0.3, 0.08, 2.3, 0.5), "Зорчигч тээврийн онгоцны загвар");
  const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3();
  function hubCalc(S, h) {
    let p2p = 0, hub = 0, rk = 0, hk = 0; const sp = S.filter((i) => i !== h);
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const a = CI[S[i]], b = CI[S[j]], d = hav(a.at, b.at), f = a.pop * b.pop / Math.max(0.3, d / 1000);
      p2p += f * d; rk += d; hub += f * (S[i] === h || S[j] === h ? d : hav(a.at, CI[h].at) + hav(CI[h].at, b.at)); }
    for (const i of sp) hk += hav(CI[i].at, CI[h].at); return { p2p, hub, rk, hk, nr: S.length * (S.length - 1) / 2, nh: sp.length, det: hub / p2p - 1 };
  }
  function calc() {
    const a = CI[Math.max(0, CN.indexOf(P.from))], b = CI[Math.max(0, CN.indexOf(P.to))], w = +P.wind, r = rhumb(a.at, b.at), gp = gcPath(a.at, b.at, 64);
    F = { a, b, gc: hav(a.at, b.at), rh: r.d, tA: ftime(a.at, b.at, w), tB: ftime(b.at, a.at, w), brg: bearing(a.at, b.at), vmax: Math.max(...gp.map((p) => Math.abs(p[1]))), gp, rp: r.pts };
    F.sav = F.rh > 1 ? (1 - F.gc / F.rh) * 100 : 0;
    const S = ids(P.set), h = Math.max(0, CN.indexOf(P.hub)); H = hubCalc(S, h); H.S = S; H.h = h; let bi = 0, bv = Infinity; CI.forEach((_, i) => { const v = hubCalc(S, i).hub; if (v < bv) { bv = v;
      bi = i; } }); H.best = bi; H.bv = bv;
    arc.set(a.at, b.at, Math.min(0.12, F.gc / 60000)); rh.set(r.pts.map(([lo, la]) => gl.ll(la, lo, 1.006)));
    let q = 0; if (P.net === "p2p") { for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { netA[q].set(CI[S[i]].at, CI[S[j]].at, 0.02); netA[q++].mesh.visible = true; } }
    else for (const i of S) if (i !== h) { netA[q].set(CI[i].at, CI[h].at, 0.03); netA[q++].mesh.visible = true; }
    for (; q < 28; q++) netA[q].mesh.visible = false;
    cm.forEach((m, i) => { const on = S.includes(i), hb = i === h; m.material = X.mat(hb ? "#ef4444" : on ? "#38bdf8" : "#fde047", { e: hb ? "#ef4444" : on ? "#38bdf8" : "#fde047", ei: 0.5 });
      m.scale.setScalar(GR * (hb ? 0.04 : on ? 0.028 : 0.016)); });
    const m0 = gp[32]; mid = [m0[0], m0[1]]; fp = gp; fc = cumOf(gp, (p, q2) => hav(p, q2)); fu = 0; draw();
  }
  function draw() {
    bd.draw(`${F.a.name} → ${F.b.name}: ${nfi(F.gc)} км (их тойрог)`, (c, W, Hh) => {
      const Mp = worldMap(c, D, 8, 50, W - 16, 300);
      if (P.net === "p2p") { for (let i = 0; i < H.S.length; i++) for (let j = i + 1; j < H.S.length; j++) Mp.line(gcPath(CI[H.S[i]].at, CI[H.S[j]].at, 24), "rgba(14,116,144,.45)", 1.4); }
      else for (const i of H.S) if (i !== H.h) Mp.line(gcPath(CI[i].at, CI[H.h].at, 24), "rgba(14,116,144,.6)", 1.8);
      Mp.line(F.rp, "#ea580c", 2.6, [8, 5]); Mp.line(F.gp, "#b91c1c", 3.2); H.S.forEach((i) => Mp.pt(CI[i].at, 4, i === H.h ? "#ef4444" : "#0e7490"));
      Mp.pt(F.a.at, 6, "#16a34a"); Mp.pt(F.b.at, 6, "#dc2626"); Mp.text(F.a.at, F.a.name, { size: 14, dy: -12 }); Mp.text(F.b.at, F.b.name, { size: 14, dy: -12 });
      T1(c, "Меркатор: улаан — их тойрог (муруй), улбар тасархай — локсодром (шулуун)", 16, 366, 14, "#475569", "left", 600, W - 32);
      kv(c, 12, 396, 490, [["Их тойргийн зай", nfi(F.gc) + " км"], ["Локсодромын зай", nfi(F.rh) + " км"], ["Хэмнэлт", nf(F.sav, 1) + " %"], ["Анхны азимут", nf(F.brg, 0) + "°"],
        ["Хамгийн өндөр өргөрөг", nf(F.vmax, 1) + "°"], ["Хугацаа: очих / буцах", `${nf(F.tA, 1)} / ${nf(F.tB, 1)} ц`]], 16, 1.4);
      kv(c, 520, 396, W - 532, [["Сүлжээ", P.net === "p2p" ? "Шууд (цэгээс цэг)" : "Төв-салаа (" + CI[H.h].name + ")"], ["Чиглэлийн тоо: шууд / төв", `${H.nr} / ${H.nh}`],
        ["Чиглэлийн урт: шууд / төв", `${nfi(H.rk)} / ${nfi(H.hk)} км`], ["Зорчигч·км (төв / шууд)", nf(H.hub / H.p2p, 3)], ["Тойруу нэмэгдэл", nf(H.det * 100, 1) + " %"],
        ["Хамгийн тохиромжтой төв", "тооцоолно — бүртгэ"]], 16, 1.4);
    });
  }
  function score() {
    const Lg = st.log, fl = new Set(Lg.map((r) => r[0] + ">" + r[1])), bySet = {}; for (const r of Lg) (bySet[r[6]] ||= new Set()).add(r[7]);
    const c1 = fl.size >= 3, c2 = Lg.some((r) => r[3] >= 10), c3 = Lg.some((r) => r[8] >= 100 && Math.abs(r[4] - r[5]) >= 1), c4 = Object.values(bySet).some((s) => s.size >= 3), c5 = Lg.some((r) => r[9] === 1);
    const sc0 = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 30 : 0);
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(c1)} ${fl.size} нислэгийн чиглэл бүртгэсэн (≥ 3, 20)<br>${ok(c2)} Локсодромоос ≥ 10 % богино их тойргийн замыг олсон (өндөр өргөрөг, урт зай) (15)<br>` +
      `${ok(c3)} Тийрэлтэт урсгал ≥ 100 км/ц үед очих, буцах хугацааны зөрүү ≥ 1 ц-ийг хэмжсэн (15)<br>${ok(c4)} Нэг сүлжээнд 3 ба түүнээс олон төвийг туршсан (20)<br>` +
      `${ok(c5)} Зорчигч·км хамгийн бага төвийг олсон (30) — ${ASN[P.set]}: ${CI[H.best].name} (төв-салаа нь шуудаас ${nf((H.bv / H.p2p - 1) * 100, 1)} % их зорчигч·км, харин чиглэл ${H.nr} → ${H.S.length - 1})<br>` +
      "Лавлах: Улаанбаатар — Нью-Йорк их тойрог ≈ 10 300 км (Хойд мөсөн далайн ойролцоо), тийрэлтэт урсгал 100–250 км/ц.");
    X.step(5);
  }
  const CO = CN.map((n) => [n, n]);
  return {
    title: "Агаарын тээврийн сүлжээ: их тойрог, нислэгийн хугацаа, төв нисэх буудал",
    goal: "Бөмбөрцөг дээр хоёр хотын <b>их тойргийн</b> (хамгийн богино) нислэгийн замыг <b>локсодромтой</b> харьцуулж, зай, азимут, хамгийн өндөр өргөрөгийг хэмжих; <b>тийрэлтэт урсгал</b> очих," +
      "буцах хугацааг хэрхэн ялгахыг тооцох; " +
      "<b>шууд</b> ба <b>төв-салааны</b> сүлжээг чиглэлийн тоо, зорчигч·км-ээр харьцуулж, хамгийн тохиромжтой <b>төв нисэх буудлыг</b> сонгох.",
    kit: ["Бөмбөрцөг (тивүүд, дэлхийн 40 том хот)", "Их тойргийн нум, локсодром, сүлжээний нумууд", "Меркаторын газрын зураг (самбар)", "Онгоцны загвар"],
    theory: "<b>Их тойрог</b> — бөмбөрцгийн төвийг дайрсан хавтгайн огтлол; хоёр цэгийн хамгийн богино зам. Хаверсин: d = 2R·arcsin√[sin²(Δφ/2) + cos φ₁ cos φ₂ sin²(Δλ/2)], R = 6 371 км. " +
      "<b>Локсодром</b> — меридиануудыг ижил өнцгөөр огтлох шугам (Меркатор дээр шулуун), их тойргоос урт. Их тойргийн нислэг хойд хагаст туйл руу «тахийна».<br>" +
      "<b>Хугацаа</b> t = d / (V + w) + 0.6 ц, V = 850 км/ц, w — замын дагуух салхины бүрдэл (40°-ийн орчим баруунаас зүүн тийш үлээх тийрэлтэт урсгал: зүүн тийш хурдан).<br>" +
      "<b>Төв-салаа</b> (hub-and-spoke): n хотод шууд сүлжээ n(n − 1)/2 чиглэл, төвтэй сүлжээ n − 1 чиглэл — чиглэл цөөн, ачаалал их, харин зорчигч тойрч нисэнэ. " +
      "Урсгал — таталцлын загвар F<sub>ij</sub> = P<sub>i</sub>P<sub>j</sub>/d<sub>ij</sub>; төвийн үнэлгээ = Σ F·(d<sub>ih</sub> + d<sub>hj</sub>) (бага бол сайн). Хурд, салхи — <b>сургалтын утга</b>.",
    safety: "Компьютерийн загвар. Бодит нислэгийн зам агаарын орон зайн хязгаарлалт, салхи, ETOPS дүрмээр өөрчлөгдөнө; хугацааг агаарын тээврийн компанийн хуваариар шалгана.",
    steps: ["Эх, очих хотыг сонгож (эсвэл бөмбөрцөг дээр дарж) их тойрог ба локсодромын зайг уншина.", "Өндөр өргөрөгт урт нислэгийг (Улаанбаатар → Нью-Йорк) бүртгэж хэмнэлтийг харна.",
      "Тийрэлтэт урсгалыг ≥ 100 км/ц болгож очих, буцах хугацааг харьцуулна.", "Сүлжээний хотуудыг сонгож, шууд ба төв-салааны сүлжээг харьцуулна.", "Төвийг сольж бүртгэн, зорчигч·км хамгийн бага төвийг олно.",
      "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "from", n: "Эх хот", opts: CO, v: "Улаанбаатар" }, { k: "to", n: "Очих хот", opts: CO, v: "Нью-Йорк" },
      { k: "wind", n: "Тийрэлтэт урсгал (баруун салхи)", u: "км/ц", min: 0, max: 250, step: 10, v: 120 },
      { k: "set", n: "Сүлжээний хотууд", opts: SK.map((k) => [k, ASN[k]]), v: "asia" }, { k: "net", n: "Сүлжээний хэлбэр", opts: [["hub", "Төв-салаа"], ["p2p", "Шууд (цэгээс цэг)"]], v: "hub" },
      { k: "hub", n: "Төв нисэх буудал", opts: CO, v: "Улаанбаатар" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Чиглэл", "Их тойрог, км", "Локсодром, км", "Хэмнэлт, %", "Очих, ц", "Буцах, ц", "Төв", "Тойруу, %"],
    view: K.view(K.small ? { w: 13.8, h: 8.6, target: [-0.1, 2.45, 0.2], dir: [0, 0.32, 1] } : { w: 16, h: 7.2, target: [0, 2.5, 0.2], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); calc(); },
    onParam(k) { calc(); X.step(k === "wind" ? 2 : k === "set" || k === "net" ? 3 : k === "hub" ? 4 : 0); },
    onAction(k) {
      if (k === "rec") { const best = H.h === H.best ? 1 : 0; X.row([`${F.a.name} → ${F.b.name}`, Math.round(F.gc), Math.round(F.rh), +F.sav.toFixed(2), +F.tA.toFixed(2), +F.tB.toFixed(2), CI[H.h].name,
        +(H.det * 100).toFixed(2)]);
        st.log.push([F.a.name, F.b.name, Math.round(F.gc), +F.sav.toFixed(2), +F.tA.toFixed(2), +F.tB.toFixed(2), P.set, CI[H.h].name, +P.wind, best]); if (st.log.length > 60) st.log.shift();
        X.note(best ? `Бүртгэв — ${CI[H.h].name} энэ сүлжээний хамгийн тохиромжтой төв!` : `Бүртгэв: ${nfi(F.gc)} км, төв ${CI[H.h].name}`); X.step(1); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); aim(gl, mid[0], mid[1], dt); if (!fp) return; fu = (fu + dt * 0.12) % 1;
      const a = along(fp, fc, fu), b = along(fp, fc, Math.min(1, fu + 0.01)); gl.spin.updateWorldMatrix(true, false); gl.g.getWorldPosition(_c);
      _a.copy(gl.ll(a[1], a[0], 1.05)); gl.spin.localToWorld(_a); _b.copy(gl.ll(b[1], b[0], 1.05)); gl.spin.localToWorld(_b);
      fly.position.copy(_a); fly.up.copy(_a).sub(_c).normalize(); if (_b.distanceToSquared(_a) > 1e-10) fly.lookAt(_b);
    },
    read: () => [["Их тойргийн зай", nfi(F?.gc), "км"], ["Локсодромын зай", nfi(F?.rh), "км"], ["Хэмнэлт", nf(F?.sav, 1), "%"], ["Нислэг: очих", nf(F?.tA, 1), "ц"], ["Нислэг: буцах", nf(F?.tB, 1), "ц"],
      ["Чиглэлийн тоо (шууд / төв)", H ? `${H.nr} / ${H.nh}` : "—"], ["Тойруу нэмэгдэл (төв)", nf(H ? H.det * 100 : NaN, 1), "%"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = arrN(s.log, 60, (r) => [oneOf(r[0], CN, CN[0]), oneOf(r[1], CN, CN[0]), num(r[2], 0, 3e4, 0), num(r[3], 0, 100, 0), num(r[4], 0, 100, 0), num(r[5], 0, 100, 0), oneOf(r[6], SK, "asia"),
        oneOf(r[7], CN, CN[0]), num(r[8], 0, 250, 0), r[9] === 1 ? 1 : 0]);
      calc();
    },
    dispose() {},
  };
};

/* ======================= sea — далайн тээврийн зам, хоолой, далайд гарцгүй орон ======================= */
const SP = { sha: [122.3, 31.0], zj: [122.6, 27.8], tw: [120.2, 24.8], hk: [115.5, 21.6], vn: [110.5, 13.5], vs: [106.5, 6.5], sgp: [104.2, 1.25], mal: [100.9, 2.7], mal2: [97.8, 5.4], ace: [95.0, 6.3],
  lk: [80.6, 5.5], ara: [62, 13.5], aden: [48, 12.3], bab: [43.4, 12.6], red: [38.4, 20.5], red2: [34.0, 27.3], gsz: [33.0, 28.9], suez: [32.55, 29.95], said: [32.35, 31.4], cre: [24, 34.0],
  sic: [12.2, 37.3], alb: [1.0, 37.3], gib: [-5.6, 35.95], stv: [-9.8, 37.0], fin: [-10, 43.6], ush: [-5.8, 48.3], chn: [1.0, 50.4], rot: [4.05, 51.98],
  mad: [57, -18], mad2: [47, -30], agu: [30, -35.6], cape: [18.3, -35.0], nam: [10.5, -24], gui: [-1, -5], lib: [-9, 1.5], sen: [-19.5, 13], can: [-19, 27], por: [-12, 36.0],
  jp: [131.5, 30.5], jp2: [141.5, 34.0], pac: [-170, 38.0], pac2: [-125, 24], pan0: [-86.5, 9.2], panP: [-79.55, 8.85], panC: [-79.9, 9.4], car: [-76.5, 13.5], wind: [-73.8, 20.0], bah: [-71.5, 24.5],
  atl: [-71.5, 33], ny: [-73.9, 40.4], azo: [-30, 38.5], ysea: [123.3, 36.0], boh: [121.0, 38.3], tj: [117.9, 38.95] };
const SW1 = ["sha", "zj", "tw", "hk", "vn", "vs", "sgp", "mal", "mal2", "ace", "lk"], SW2 = ["ara", "aden", "bab", "red", "red2", "gsz", "suez", "said", "cre", "sic", "alb", "gib"], SW3 = ["stv", "fin",
  "ush", "chn", "rot"];
const RAIL_TJ = [[117.9, 38.95], [116.4, 39.9], [113.1, 41.0], [112.0, 43.65], [111.9, 43.72], [110.13, 44.89], [108.36, 46.36], [106.92, 47.92]];
const RAIL_TS = [[4.05, 51.98], [13.4, 52.5], [21.0, 52.2], [23.7, 52.1], [37.6, 55.75], [49.1, 55.8], [60.6, 56.8], [73.4, 55.0], [82.9, 55.0], [92.9, 56.0], [104.3, 52.3], [107.6, 51.8], [106.2, 50.23],
  [106.92, 47.92]];
const SR = [
  { k: "suez", n: "Шанхай → Роттердам (Малакка, Суэц)", w: [...SW1, ...SW2, ...SW3], can: "suez", ch: ["Малакка", "Баб-эль-Мандеб", "Суэц", "Гибралтар"] },
  { k: "cape", n: "Шанхай → Роттердам (Сайн найдварын хошуу)", w: [...SW1, "mad", "mad2", "agu", "cape", "nam", "gui", "lib", "sen", "can", "por", ...SW3], can: "", ch: ["Малакка", "Сайн найдварын хошуу"] },
  { k: "pan", n: "Шанхай → Нью-Йорк (Панамын суваг)", w: ["sha", "jp", "jp2", "pac", "pac2", "pan0", "panP", "panC", "car", "wind", "bah", "atl", "ny"], can: "pan", ch: ["Панам", "Виндвордын хоолой"] },
  { k: "suezny", n: "Шанхай → Нью-Йорк (Суэц)", w: [...SW1, ...SW2, "azo", "ny"], can: "suez", ch: ["Малакка", "Баб-эль-Мандеб", "Суэц", "Гибралтар"] },
  { k: "mnsea", n: "Роттердам → Улаанбаатар (далай + Тяньжинь боомт + төмөр зам)", w: [...SW3].reverse().concat([...SW2].reverse(), [...SW1].reverse(), ["ysea", "boh", "tj"]), can: "suez", rail: RAIL_TJ,
    brk: 1, ch: ["Гибралтар", "Суэц", "Баб-эль-Мандеб", "Малакка", "Эрээн — Замын-Үүд (цариг)"] },
  { k: "mnrail", n: "Роттердам → Улаанбаатар (Транс-Сибирийн төмөр зам)", w: [], can: "", rail: RAIL_TS, brk: 1, ch: ["Брест (1435 → 1520 мм)", "Наушки — Сүхбаатар"] },
];
const SRK = SR.map((r) => r.k);
const SCL = { pmx: { n: "Панамакс (5 000 TEU)", teu: 5000, f0: 70, ch: 30000, pan: 1, sl: 0.85 }, npx: { n: "Нео-Панамакс (13 000 TEU)", teu: 13000, f0: 120, ch: 55000, pan: 1, sl: 1.15 },
  ulcv: { n: "Хэт том хөлөг (24 000 TEU)", teu: 24000, f0: 165, ch: 85000, pan: 0, sl: 1.45 } };
const SCK = Object.keys(SCL);
const CHK = [["Малакка", 100.5, 2.9], ["Суэц", 32.55, 30.2], ["Панам", -79.7, 9.1], ["Гибралтар", -5.6, 35.95], ["Баб-эль-Мандеб", 43.4, 12.6], ["Ормуз", 56.4, 26.5], ["Сайн найдварын хошуу", 18.5, -34.4],
  ["Виндвордын хоолой", -73.8, 20.0]];
// зардал $/TEU: түлш (f0·(v/18)³ т/хоног), хөлөлтийн өдрийн төлбөр, 85 % ачаалал, суваг, боомт, ачааны хөрөнгийн өртөг 12 $/TEU·хоног; төмөр зам 0.75 $/TEU·км
function seaCost(r, cl, v, fuelP) {
  const pts = r.w.map((k) => SP[k]), km = pts.length > 1 ? plen(pts) * 1.06 : 0, rkm = r.rail ? plen(r.rail) * 1.12 : 0, nmi = km / 1.852;
  const can = r.can === "suez" ? [45, 1] : r.can === "pan" ? [70, 1.5] : [0, 0], bad = r.can === "pan" && !cl.pan;
  const sd = km ? nmi / (24 * v) : 0, port = km ? 4 : 0, fuel = km ? cl.f0 * (v / 18) ** 3 * sd : 0, rd = r.rail ? rkm / 700 + (r.brk || 0) * 1.5 + 1 : 0, days = sd + can[1] + port + rd;
  const sea = km ? (fuel * fuelP + cl.ch * (sd + can[1] + port)) / (cl.teu * 0.85) + can[0] + 240 : 0, rail = r.rail ? rkm * 0.75 + (r.brk || 0) * 180 : 0, inv = 12 * days;
  return { km, rkm, nmi, sd, days, fuel, bad, sea, rail, inv, tot: bad ? NaN : sea + rail + inv, co2: (km ? fuel * 3.114 / (cl.teu * 0.85) * 1000 : 0) + rkm * 0.25 };
}

M.sea = (X, K, B, G, D) => {
  const P = X.p, st = { seed: seed0(), log: [] }, GA = [-3.7, 3.05, -0.3], GR = 2.35; let C = null, mid = [60, 20], sp = null, scum = null, su = 0, vbest = 18;
  const gl = G.globe({ r: GR, at: GA, tilt: 0, paint: (c, W, H) => paintWorld(c, W, H, D), tag: "Бөмбөрцөг — далайн тээврийн зам (шар), төмөр зам (улаан), хоолой, суваг (улаан цэг)" }); globeStand(X, K, GA, GR);
  CHK.forEach(([n, lo, la]) => X.tag(gl.marker(la, lo, "#ef4444", GR * 0.03), "Хоолой/суваг: " + n));
  const tr = K.trace(300, "#facc15", GR * 0.008, { parent: gl.spin, glow: true }), trR = K.trace(60, "#ef4444", GR * 0.009, { parent: gl.spin, glow: true });
  const ship = new T.Group(), sm = K.sculpt("gecb-shipfly", VEH.sea); sm.rotation.y = -PI / 2; sm.scale.setScalar(0.2); ship.add(sm); X.add(ship);
  const bd = board(G, K, { w: 7.9, at: [3.55, 0, -1.0], tilt: -0.14 }, "Далайн тээврийн зам");
  G.water(4.0, 1.5, 0.05, { at: [-0.4, 0, 2.3], amp: 0.01 }); const hull = X.add(vehicle(K, "sea", 1), -0.4, 0.02, 2.3, 0.35); X.tag(hull, "Чингэлэг тээврийн хөлгийн загвар (хэмжээ нь ангиас хамаарна)");
  const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3();
  function calc() {
    const r = SR[Math.max(0, SRK.indexOf(P.route))], cl = SCL[P.cls], v = +P.spd, fp = +P.fuelp; C = seaCost(r, cl, v, fp); C.r = r; C.cl = cl;
    let bv = 10, bc = Infinity; const curve = []; for (let s = 10; s <= 24; s += 0.5) { const q = seaCost(r, cl, s, fp); curve.push([s, +(q.tot || 0).toFixed(1)]); if (q.tot < bc) { bc = q.tot; bv = s; } }
    vbest = bv; C.vbest = r.w.length ? bv : NaN; X.plotSet(0, r.w.length && !C.bad ? curve : []);
    const sea = r.w.length ? dense(r.w.map((k) => SP[k]), 300) : [], rail = r.rail ? dense(r.rail, 300) : [];
    tr.set(sea.map(([lo, la]) => gl.ll(la, lo, 1.006))); trR.set(rail.map(([lo, la]) => gl.ll(la, lo, 1.008)));
    sp = sea.length > 1 ? sea : rail; scum = cumOf(sp, (a, b) => hav(a, b)); su = 0; const m0 = sp[Math.floor(sp.length / 2)]; mid = [m0[0], clamp(m0[1], -20, 45)];
    hull.scale.set(cl.sl, cl.sl * 0.9, cl.sl * 0.95); draw();
  }
  function draw() {
    const r = C.r; bd.draw(r.n, (c, W, H) => {
      const Mp = worldMap(c, D, 8, 50, W - 16, 300), sea = r.w.map((k) => SP[k]);
      if (sea.length) Mp.line(dense(sea, 300), "#0369a1", 3.2); if (r.rail) Mp.line(r.rail, "#dc2626", 3.2, [7, 4]);
      CHK.forEach(([n, lo, la]) => { const on = r.ch.some((q) => q.startsWith(n.split(" ")[0])); Mp.pt([lo, la], on ? 6 : 4, on ? "#dc2626" : "#94a3b8"); if (on) Mp.text([lo, la], n, { size: 13, dy: -13 }); });
      if (r.k.startsWith("mn")) { Mp.pt([106.92, 47.92], 6, "#16a34a"); Mp.text([106.92, 47.92], "Улаанбаатар", { size: 13, dy: 14 }); }
      T1(c, "Хоолой, суваг: " + r.ch.join(" · "), 16, 366, 15, "#7f1d1d", "left", 700, W - 32);
      kv(c, 12, 396, 490, [["Далайн зай", r.w.length ? `${nfi(C.km)} км (${nfi(C.nmi)} миль)` : "—"], ["Төмөр зам", r.rail ? `${nfi(C.rkm)} км, цариг солих ${r.brk}` : "—"],
        ["Хугацаа", nf(C.days, 1) + " хоног"], ["Түлш (хөлөг)", r.w.length ? nfi(C.fuel) + " т" : "—"], ["CO₂", nfi(C.co2) + " кг/TEU"], ["Хурд (оновчтой)",
          r.w.length ? `${+P.spd} (${nf(C.vbest, 1)}) зангилаа` : "—"]], 16, 1.4);
      const x0 = 520, w0 = W - x0 - 12; T1(c, C.bad ? "Боломжгүй: хөлөг Панамын шлюзэд багтахгүй" : `Нийт: ${nfi(C.tot)} $/TEU`, x0, 408, 20, C.bad ? "#dc2626" : "#0f172a", "left", 800, w0);
      if (!C.bad) { const parts = [["Далай (түлш, хөлөг, суваг, боомт)", C.sea, "#0369a1"], ["Төмөр зам", C.rail, "#dc2626"], ["Ачааны хөрөнгийн өртөг", C.inv, "#a16207"]], tot = C.tot || 1; let xx = x0;
        parts.forEach(([n, v, col], q) => { const bw = v / tot * w0; rbox(c, xx, 430, Math.max(0, bw), 30, col); xx += bw; T1(c, `■ ${n}: ${nfi(v)} $`, x0, 486 + q * 24, 15, col, "left", 700, w0); }); }
      else T1(c, "Нео-Панамакс эсвэл Панамакс сонгох, эсвэл Суэцээр явна.", x0, 444, 16, "#7f1d1d", "left", 700, w0);
    });
  }
  function score() {
    const Lg = st.log, rs = new Set(Lg.filter((r) => r[6] > 0).map((r) => r[0])); let spd = null;
    const grp = {}; for (const r of Lg) if (r[6] > 0 && r[0] !== "mnrail") (grp[r[0] + "|" + r[1]] ||= []).push(r);
    for (const g of Object.values(grp)) { const s = new Set(g.map((r) => r[2])); if (s.size >= 3) { const b = g.reduce((a, r) => (r[6] < a[6] ? r : a)); if (Math.abs(b[2] - b[7]) <= 2) spd = b; } }
    const c1 = rs.has("suez") && rs.has("cape"), c2 = rs.has("pan") && rs.has("suezny"), c3 = !!spd, c4 = rs.has("mnsea") && rs.has("mnrail"), c5 = new Set(Lg.filter((r) => r[6] > 0).map((r) => r[1])).size >= 2;
    const sc0 = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 25 : 0) + (c5 ? 15 : 0), m1 = Lg.find((r) => r[0] === "mnsea"), m2 = Lg.find((r) => r[0] === "mnrail");
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(c1)} Шанхай → Роттердамыг Суэц ба Сайн найдварын хошуугаар харьцуулсан (20)<br>${ok(c2)} Шанхай → Нью-Йоркийг Панам ба Суэцээр харьцуулсан (15)<br>` +
      `${ok(c3)} Нэг зам, нэг хөлөгт ≥ 3 хурд туршиж, оновчтой хурдыг ±2 зангилаанд олсон (25)${spd ? ` — ${spd[2]} зангилаа (тооцоо ${nf(spd[7], 1)})` : ""}<br>` +
      `${ok(c4)} Далайд гарцгүй Монголын 2 замыг (далай + боомт + төмөр зам, Транс-Сибирь) харьцуулсан (25)${m1 && m2 ? ` — ${nfi(m1[6])} ба ${nfi(m2[6])} $/TEU, ${nf(m1[5], 0)} ба ${nf(m2[5], 0)} хоног` : ""}<br>` +
      `${ok(c5)} 2-оос олон ангийн хөлөг харьцуулсан (15)<br>Лавлах: Шанхай — Роттердам Суэцээр ≈ 19 500 км, Сайн найдварын хошуугаар ≈ 25 000 км; хурд буурахад түлш ≈ v²-тай пропорциональ буурна (ойролцоо).`);
    X.step(5);
  }
  return {
    title: "Далайн тээврийн сүлжээ: хоолой, суваг, хөлгийн хурд, далайд гарцгүй орон",
    goal: "Дэлхийн гол <b>далайн тээврийн замууд</b>-ыг бөмбөрцөг дээр мөрдөж, <b>Малакка, Суэц, Панам</b>-ын хоолой, сувгийн ач холбогдлыг зай, хугацаа, зардлаар хэмжих; хөлгийн анги ба" +
      "<b>хурдны</b> (түлш ∝ v³) нөлөөгөөр TEU-д ногдох зардлыг " +
      "багасгах; <b>далайд гарцгүй</b> Монголын импортын замыг (боомт + төмөр зам эсвэл Транс-Сибирь) харьцуулах.",
    kit: ["Бөмбөрцөг, 8 хоолой/суваг (улаан цэг)", "6 тээврийн зам (далай, төмөр зам)", "Хөлгийн 3 анги, чингэлэг хөлгийн загвар", "Зардлын задаргаа, хурд–зардлын муруй"],
    theory: "<b>Хоолой, суваг</b> (chokepoint): Малакка — Энэтхэг ба Номхон далайг холбох, Суэц (1869) — Газар дундын тэнгис ба Улаан тэнгис, Панам (1914, шинэ шлюз 2016) — Атлант ба Номхон далай. " +
      "Хаагдвал хөлөг Сайн найдварын хошуугаар (≈ +6 000 км, +10 хоног) тойрно. Панамакс — хуучин шлюзийн хэмжээ; хамгийн том хөлөг (24 000 TEU) Панамаар нэвтрэхгүй.<br>" +
      "<b>Түлш:</b> F = F₀(v/v₀)³ т/хоног → нэг аяллын түлш ∝ v²; хөлгийн өдрийн төлбөр ∝ 1/v. Нийт зардлын хамгийн бага цэг — <b>оновчтой хурд</b> (удаан явалт, slow steaming).<br>" +
      "<b>Далайд гарцгүй орон:</b> боомт хүртэлх төмөр зам, транзит, хилийн журам нэмэгдэнэ — Монголын хамгийн ойр боомт Тяньжинь (≈ 1 700 км), Восточный (≈ 4 000 км). " +
      "Тариф, хурд, түлшний хэрэглээ — <b>сургалтын утга</b>; 1 миль = 1.852 км, 1 зангилаа = 1 миль/ц, түлшний CO₂ 3.114 т/т.",
    safety: "Компьютерийн загвар. Бодит далайн тээвэрт цаг агаар, далайн дээрэм, сувгийн дараалал, даатгал, тарифын хэлбэлзэл нөлөөлнө — тээврийн гэрээнд эдгээрийг тусгана.",
    steps: ["Замыг сонгож бөмбөрцөг, газрын зураг дээр хоолой, сувгийг тодорхойлно.", "Шанхай → Роттердамыг Суэц ба Сайн найдварын хошуугаар бүртгэж харьцуулна.",
      "Хурдыг 10 → 24 зангилаа хүртэл өөрчилж, хамгийн бага зардалтай хурдыг олж бүртгэнэ.", "Хөлгийн ангийг сольж Панамын хязгаарлалт, зардлын ялгааг харна.",
      "Роттердам → Улаанбаатарын хоёр замыг харьцуулна.", "«Дүгнэлт» — оноо ба лавлахтай харьцуулалт."],
    params: [
      { k: "route", n: "Тээврийн зам", opts: SR.map((r) => [r.k, r.n]), v: "suez" },
      { k: "cls", n: "Хөлгийн анги", opts: SCK.map((k) => [k, SCL[k].n]), v: "npx" },
      { k: "spd", n: "Хөлгийн хурд", u: "зангилаа", min: 10, max: 24, step: 1, v: 18 },
      { k: "fuelp", n: "Түлшний үнэ", u: "$/т", min: 300, max: 1000, step: 50, v: 600 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хурд, зангилаа", y: "Зардал, $/TEU", type: "line", series: [{ n: "Нийт зардал", c: "#0369a1" }] },
    cols: ["Зам", "Хөлөг", "Хурд", "Зай, км", "Хоног", "$/TEU", "CO₂, кг/TEU"],
    view: K.view(K.small ? { w: 13.8, h: 8.6, target: [-0.1, 2.45, 0.2], dir: [0, 0.32, 1] } : { w: 16, h: 7.2, target: [0, 2.5, 0.2], dir: [0, 0.3, 1] }),
    reset() { st.seed = seed0(); st.log = []; X.clearRows(); X.result(null); calc(); },
    onParam(k) { calc(); X.step(k === "route" ? 0 : k === "spd" ? 2 : k === "cls" ? 3 : 2); },
    onAction(k) {
      if (k === "rec") { const r = C.r; X.row([r.n, r.w.length ? C.cl.n : "—", r.w.length ? +P.spd : 0, Math.round(C.km + C.rkm), +C.days.toFixed(1), C.bad ? "боломжгүй" : Math.round(C.tot), Math.round(C.co2)]);
        st.log.push([P.route, P.cls, +P.spd, Math.round(C.km + C.rkm), +C.days.toFixed(2), +C.days.toFixed(2), C.bad ? 0 : Math.round(C.tot), r.w.length ? vbest : 0]); if (st.log.length > 60) st.log.shift();
        X.note(C.bad ? "Бүртгэв: энэ хөлөг Панамаар нэвтрэхгүй" : `Бүртгэв: ${nfi(C.tot)} $/TEU, ${nf(C.days, 0)} хоног`, C.bad); X.step(1); if (P.route.startsWith("mn")) X.step(4); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); aim(gl, mid[0], mid[1], dt); if (!sp || sp.length < 2) return; su = (su + dt * 0.05) % 1;
      const a = along(sp, scum, su), b = along(sp, scum, Math.min(1, su + 0.01)); gl.spin.updateWorldMatrix(true, false); gl.g.getWorldPosition(_c);
      _a.copy(gl.ll(a[1], a[0], 1.012)); gl.spin.localToWorld(_a); _b.copy(gl.ll(b[1], b[0], 1.012)); gl.spin.localToWorld(_b);
      ship.position.copy(_a); ship.up.copy(_a).sub(_c).normalize(); if (_b.distanceToSquared(_a) > 1e-10) ship.lookAt(_b);
    },
    read: () => [["Далайн зай", nfi(C?.km), "км"], ["Төмөр замын зай", nfi(C?.rkm), "км"], ["Хугацаа", nf(C?.days, 1), "хоног"], ["Зардал", C?.bad ? "боломжгүй" : nfi(C?.tot), "$/TEU"],
      ["CO₂", nfi(C?.co2), "кг/TEU"], ["Оновчтой хурд", nf(C?.vbest, 1), "зангилаа"], ["Хоолой, суваг", C ? String(C.r.ch.length) : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.log = arrN(s.log, 60, (r) => [oneOf(r[0], SRK, "suez"), oneOf(r[1], SCK, "npx"), num(r[2], 10, 24, 18), num(r[3], 0, 1e5, 0), num(r[4], 0, 500, 0), num(r[5], 0, 500, 0), num(r[6], 0, 1e5, 0),
        num(r[7], 0, 24, 0)]);
      calc();
    },
    dispose() {},
  };
};

/* ======================= hub — логистикийн төвийн байршил ======================= */
const REG = { all: ["Бүх Монгол (22 төв)", null], west: ["Баруун ба Хангайн бүс", ["баруун", "хангай"]], east: ["Төв, Говь, Зүүн бүс", ["төв", "говь", "зүүн"]] };
const RGK = Object.keys(REG), ZU = [111.9, 43.72], MET = { gc: "Шулуун зай (их тойрог)", road: "Авто замын сүлжээгээр", terr: "Рельефийн өртгөөр" }, METK = Object.keys(MET);
const WTN = { pop: "Хүн ам (мян.) — 1 т/хүн/жил", frt: "Ачааны эрэлт (seed, сургалтын)" };

M.hub = (X, K, B, G, D) => {
  const P = X.p, A = D.MN.aimag, RN = rnet(D), NA = A.length, dg = RN.idx.dg, st = { seed: seed0(), log: [], cog: 0, wz: 0, done: 0 };
  let Q = [], F = null, Fk = "", U = null, CG = null, WZ = null, OP = null, its = [], CGR = null; const TD = {};
  const sc = mnScene(X, K, G, D, { tag: "Монгол орны рельеф — дарж логистикийн төвийн байршлыг сонгоно (өнгө — нийт т·км: цэнхэр бага, улаан их)",
    pick: (lon, lat) => { if (!D.MN.inside(lon, lat)) { X.note("Хилийн гадна — Монгол орны нутагт дарна уу", true); return; } X.setParam("lon", +lon.toFixed(1)); X.setParam("lat", +lat.toFixed(1)); upd();
      X.step(2); } });
  const bd = board(G, K, MNBOARD, "Логистикийн төвийн байршил");
  const Dn = Array.from({ length: NA }, (_, s) => spd(NA, RN.E0, s).d);
  const marks = A.map(() => sc.T.mark(0, 0, "#7c3aed", 1.2)).concat([sc.T.mark(0, 0, "#dc2626", 1.2)]); const H0 = marks[0].stem.scale.y;
  const mC = sc.T.mark(0, 0, "#2563eb", 1.5), mW = sc.T.mark(0, 0, "#16a34a", 1.5), mO = sc.T.mark(0, 0, "#facc15", 1.8);
  const flows = marks.map(() => sc.T.line([[0, 0], [1, 1]], "#0ea5e9", { max: 6, r: 0.022, lift: 0.04 }));
  const wh = X.add(K.sculpt("gecb-wh", (s) => s.box(0.72, 0.3, 0.5, 0, 0, 0, "#e2e8f0").box(0.76, 0.04, 0.32, 0, 0.36, 0.11, "#b91c1c", { rx: 0.45 }).box(0.76, 0.04, 0.32, 0, 0.36, -0.11, "#b91c1c", { rx: -0.45 })
    .box(0.2, 0.2, 0.02, -0.15, 0, 0.26, "#475569").box(0.2, 0.2, 0.02, 0.15, 0, 0.26, "#475569").cyl(0.015, 0.015, 0.8, 0.3, 0, -0.2, "#94a3b8", { m: 1 }).box(0.2, 0.12, 0.01, 0.4, 0.66, -0.2, "#f59e0b")));
  X.tag(wh, "Логистикийн төв (агуулах) — таны сонгосон байршил");
  const fcv = document.createElement("canvas"); fcv.width = sc.w; fcv.height = sc.h; const fctx = fcv.getContext("2d"), fim = fctx.createImageData(sc.w, sc.h);
  function pts() {
    const R = rx(hash(st.seed, "frt")), reg = REG[P.reg][1], out = [];
    A.forEach((a, q) => { const f = 0.5 + R(); if (reg && !reg.includes(a.region)) return; out.push({ q, n: a.center, at: a.at, w: P.wt === "pop" ? a.pop : Math.round(a.pop * f) }); });
    const sw = out.reduce((s, p) => s + p.w, 0); if (+P.imp > 0) out.push({ q: NA, n: "Замын-Үүд (импорт)", at: ZU, w: Math.round(sw * +P.imp / 100) });
    out.forEach((p) => { p.dn = Dn.map((r) => (p.q < NA ? r[p.q] : r[dg] + hav(A[dg].at, ZU) * 1.2)); }); return out;
  }
  const cgrid = () => { if (CGR) return CGR; const g = sc.g, sl = GK.slope(g, { unit: "pct" }), o = grid(g.w, g.h, 1, g.cell);
    for (let k = 0; k < o.a.length; k++) { const z = sc.g0.a[k]; o.a[k] = 1 + 40 * sl.a[k] / 100 + Math.max(0, g.a[k] - 1500) / 1200 + (z === z ? 0 : 1.5); } return (CGR = o); };
  const tdist = (p) => { const key = p.q; if (!TD[key]) { const c = sc.ij(p.at[0], p.at[1]); TD[key] = costDist(cgrid(), [[Math.round(c[0]), Math.round(c[1])]]); } return TD[key]; };
  function dist(L, p, ijL) {
    if (P.met === "gc") return hav(L, p.at);
    if (P.met === "road") { let m = Infinity; for (let n = 0; n < NA; n++) { const v = 1.3 * hav(L, A[n].at) + p.dn[n]; if (v < m) m = v; } return m; }
    const g = tdist(p), c = ijL || sc.ij(L[0], L[1]); return GK.bil(g, c[0], c[1]) / 1000;
  }
  const cost = (L) => { const c = sc.ij(L[0], L[1]); let s = 0; for (const p of Q) s += p.w * dist(L, p, c); return s; };
  function field() {
    const key = [st.seed, P.reg, P.wt, P.imp, P.met].join("|"); if (key === Fk) return; Fk = key; Q = pts(); const g = sc.g, w = g.w, h = g.h; F = grid(w, h, 0, g.cell);
    const hn = new Float64Array(NA), tg = P.met === "terr" ? Q.map(tdist) : null; let best = Infinity, bk = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, L = D.gridLL(g, i, j); let s = 0;
      if (P.met === "gc") for (const p of Q) s += p.w * hav(L, p.at);
      else if (P.met === "road") { for (let n = 0; n < NA; n++) hn[n] = 1.3 * hav(L, A[n].at); for (const p of Q) { let m = Infinity; for (let n = 0; n < NA; n++) { const v = hn[n] + p.dn[n];
        if (v < m) m = v; } s += p.w * m; } }
      else Q.forEach((p, q) => { s += p.w * tg[q].a[k] / 1000; });
      F.a[k] = s; if (sc.g0.a[k] === sc.g0.a[k] && s < best) { best = s; bk = k; } }
    OP = { at: D.gridLL(g, bk % w, Math.floor(bk / w)), v: best };
    const sw = Q.reduce((s, p) => s + p.w, 0); CG = [Q.reduce((s, p) => s + p.w * p.at[0], 0) / sw, Q.reduce((s, p) => s + p.w * p.at[1], 0) / sw];
    // Вайсфельд (хавтгай: x = λ·cos 47°, y = φ), хүндийн төвөөс эхэлнэ
    const cx = Math.cos(47 * D2R); let x = CG[0] * cx, y = CG[1]; its = [];
    for (let t = 0; t < 40; t++) { let sx = 0, sy = 0, sw2 = 0; for (const p of Q) { const d = Math.max(1e-4, Math.hypot(p.at[0] * cx - x, p.at[1] - y)), ww = p.w / d; sx += ww * p.at[0] * cx;
      sy += ww * p.at[1]; sw2 += ww; }
      its.push([t, +(Q.reduce((s, p) => s + p.w * hav([x / cx, y], p.at), 0) / 1000).toFixed(3)]); x = sx / sw2; y = sy / sw2; }
    WZ = [x / cx, y]; X.plotSet(0, its); CG.v = cost(CG); WZ.v = cost(WZ);
    const s0 = gstats(F), im = fim.data; for (let k = 0; k < w * h; k++) { const z = sc.g0.a[k]; if (z !== z) { im[k * 4 + 3] = 0; continue; } const c = cmap("temp",
      clamp((F.a[k] - s0.min) / ((s0.max - s0.min) || 1), 0, 1));
      im[k * 4] = c[0]; im[k * 4 + 1] = c[1]; im[k * 4 + 2] = c[2]; im[k * 4 + 3] = 150; }
    fctx.putImageData(fim, 0, 0);
    const wm = Math.max(...Q.map((p) => p.w)); marks.forEach((m) => (m.visible = false));
    Q.forEach((p) => { const m = marks[p.q], c = sc.ij(p.at[0], p.at[1]), hh = H0 * (0.4 + 2.2 * p.w / wm); m.visible = true; sc.T.place(m, c[0], c[1]); m.stem.scale.y = hh; m.head.position.y = hh; });
  }
  function upd() {
    field(); U = [+P.lon, +P.lat]; U.v = cost(U); const cu = sc.ij(U[0], U[1]), sw = Q.reduce((s, p) => s + p.w, 0); let cov = 0;
    flows.forEach((f) => (f.mesh.visible = false));
    Q.forEach((p) => { const c = sc.ij(p.at[0], p.at[1]), d = dist(U, p, cu); if (d <= 500) cov += p.w; const f = flows[p.q]; f.mesh.visible = true;
      f.set(Array.from({ length: 7 }, (_, s) => [cu[0] + (c[0] - cu[0]) * s / 6, cu[1] + (c[1] - cu[1]) * s / 6])); f.color(d <= 500 ? "#0ea5e9" : "#f97316"); });
    U.cov = cov / (sw || 1); U.avg = U.v / (sw || 1); U.near = D.MN.cities.reduce((b, c) => (hav(c.at, U) < hav(b.at, U) ? c : b), D.MN.cities[0]);
    wh.position.copy(sc.T.c2w(cu[0], cu[1], 0)); const put = (m, L, on) => { m.visible = !!on; if (on) { const c = sc.ij(L[0], L[1]); sc.T.place(m, c[0], c[1]); } };
    put(mC, CG, st.cog); put(mW, WZ, st.wz); put(mO, OP.at, st.done); paint(); draw();
  }
  function paint() {
    sc.begin(); const c = sc.c, k = sc.k; c.save(); c.imageSmoothingEnabled = true; c.drawImage(fcv, -0.5 * sc.CW / (sc.w - 1), -0.5 * sc.CH / (sc.h - 1), sc.w * sc.CW / (sc.w - 1),
      sc.h * sc.CH / (sc.h - 1)); c.restore();
    c.strokeStyle = "rgba(127,29,29,.8)"; c.lineWidth = 3 * k; sc.path(D.MN.outline, true); c.stroke(); c.lineCap = "round";
    for (const e of RN.E0) { sc.path([A[e[0]].at, A[e[1]].at]); c.strokeStyle = P.met === "road" ? "#3f2a1d" : "rgba(63,42,29,.35)"; c.lineWidth = (P.met === "road" ? 3.5 : 2) * k; c.stroke(); }
    const wm = Math.max(...Q.map((p) => p.w)); Q.forEach((p) => { sc.dot(p.at[0], p.at[1], 4 + 14 * Math.sqrt(p.w / wm), p.q === NA ? "#dc2626" : "#7c3aed");
      if (p.w > wm * 0.12 || p.q === NA) sc.txt(p.at[0], p.at[1], p.n, 14, "#1e293b", -18); });
    if (st.cog) sc.dot(CG[0], CG[1], 9, "#2563eb"); if (st.wz) sc.dot(WZ[0], WZ[1], 9, "#16a34a"); if (st.done) sc.dot(OP.at[0], OP.at[1], 10, "#facc15", "#0f172a");
    sc.dot(U[0], U[1], 10, "#f8fafc", "#0f172a"); sc.end();
  }
  function draw() {
    bd.draw(`${REG[P.reg][0]} · ${MET[P.met]} · импорт ${+P.imp} %`, (c, W) => {
      const ref = st.done ? OP.v : Math.min(U.v, st.cog ? CG.v : Infinity, st.wz ? WZ.v : Infinity), row = (n, L, v, show, col) => [n,
        show ? `${nf(L[1], 1)}° ${nf(L[0], 1)}° · ${nf(v / 1000, 2)} сая т·км · +${nf((v / ref - 1) * 100, 1)} %` : "— (тооцоогүй)", col];
      T1(c, "Байршлын харьцуулалт (Σ w·d — бага нь сайн):", 16, 68, 18, "#1e3a8a", "left", 800, W - 32);
      kv(c, 12, 98, W - 24, [row("Таны байршил", U, U.v, 1, "#0f172a"), row("Хүндийн төв (жинлэсэн дундаж)", CG, CG.v, st.cog, "#1d4ed8"), row("Вайсфельд (жинлэсэн медиан)", WZ, WZ.v, st.wz, "#15803d"),
        row("Оновчтой (торын хайлт)", OP.at, OP.v, st.done, "#a16207")], 18, 1.5);
      kv(c, 12, 250, 470, [["Ойрын хот", U.near.name], ["Дундаж зай", nf(U.avg, 0) + " км"], ["500 км дотор эрэлт", nf(U.cov * 100, 0) + " %"], ["Эрэлтийн цэг", Q.length + ""],
        ["Нийт эрэлт", nfi(Q.reduce((s, p) => s + p.w, 0)) + " мян. т"]], 17, 1.45);
      const x0 = 500, w0 = W - x0 - 12, ord = Q.slice().sort((a, b) => b.w - a.w).slice(0, 8), wm = ord[0]?.w || 1; T1(c, "Гол эрэлтийн цэгүүд (жин):", x0, 250, 16, "#334155", "left", 800, w0);
      ord.forEach((p, q) => { const y = 268 + q * 26; rbox(c, x0 + 150, y, p.w / wm * (w0 - 230), 18, p.q === NA ? "#dc2626" : "#7c3aed"); T1(c, p.n, x0, y + 9, 14, "#0f172a", "left", 700, 146);
        T1(c, nfi(p.w), x0 + 156 + p.w / wm * (w0 - 230), y + 9, 13, "#0f172a", "left", 700, 70); });
      T1(c, "Тайлбар: цэнхэр гадарга — нийт т·км бага; улбар шугам — 500 км-ээс хол эрэлт.", 16, 500, 14, "#475569", "left", 600, W - 32);
    });
  }
  function score() {
    st.done = 1; upd(); const Lg = st.log, gap = (r) => r[7] / Math.max(1, r[8]) - 1;
    const c1 = !!(st.cog && st.wz), good = Lg.find((r) => gap(r) <= 0.05), c2 = !!good, c3 = new Set(Lg.map((r) => r[0])).size >= 2, c4 = Lg.some((r) => r[3] === 0) && Lg.some((r) => r[3] >= 30),
      c5 = new Set(Lg.map((r) => r[1] + "|" + r[2])).size >= 2, sc0 = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc0}/100</b><br>${ok(c1)} Хүндийн төв ба Вайсфельдийн аргыг хоёуланг нь тооцсон (20)<br>` +
      `${ok(c2)} Өөрийн байршлыг оновчтойгоос ≤ 5 % зөрүүтэй сонгож бүртгэсэн (25)${good ? ` — +${nf(gap(good) * 100, 1)} %` : ""}<br>${ok(c3)} 2-оос олон зайн аргаар (шулуун, зам, рельеф) харьцуулсан (20)<br>` +
      `${ok(c4)} Импортын урсгалгүй (0 %) ба ≥ 30 %-тай үед байршил шилжихийг бүртгэсэн (20)<br>${ok(c5)} 2-оос олон бүс/жингийн хувилбар туршсан (15)<br>` +
      `Одоогийн оновчтой цэг: ${nf(OP.at[1], 1)}° ${nf(OP.at[0], 1)}° (${D.MN.cities.reduce((b, c) => (hav(c.at, OP.at) < hav(b.at, OP.at) ? c : b), D.MN.cities[0]).name}-ийн орчим); ` +
      `хүндийн төв нь Σ w·d-г шууд багасгадаггүй (+${nf((CG.v / OP.v - 1) * 100, 1)} %), Вайсфельдийн медиан ойр (+${nf((WZ.v / OP.v - 1) * 100, 1)} %).`);
    X.step(5);
  }
  return {
    title: "Логистикийн төвийн байршил: хүндийн төв, жинлэсэн медиан, т·км-ийн гадарга",
    goal: "Монголын аймгийн төвүүдийн <b>ачааны эрэлтийг</b> жин болгон, нэг <b>логистикийн төв (агуулах)</b>-ийн байршлыг сонгох: <b>хүндийн төвийн арга</b>, <b>Вайсфельдийн</b> жинлэсэн медиан ба нийт т·км-ийн " +
      "гадаргын хамгийн бага цэгийг харьцуулж, зайн арга (шулуун, замын сүлжээ, рельеф), бүс, <b>импортын урсгал</b> (Замын-Үүд) байршлыг хэрхэн шилжүүлэхийг хэмжих.",
    kit: ["Монгол орны 3D рельеф, эрэлтийн багана (жин)", "Нийт т·км-ийн өнгөт гадарга", "Агуулахын загвар, урсгалын шугам", "Вайсфельдийн давталтын график"],
    theory: "<b>Хүндийн төв:</b> x̄ = Σw<sub>i</sub>x<sub>i</sub>/Σw<sub>i</sub>, ȳ = Σw<sub>i</sub>y<sub>i</sub>/Σw<sub>i</sub> — квадрат зайн нийлбэрийг багасгана, хялбар боловч т·км-ийн хамгийн бага цэг БИШ.<br>" +
      "<b>Жинлэсэн медиан (Вебер):</b> min Σ w<sub>i</sub>·d<sub>i</sub>(x, y); <b>Вайсфельдийн давталт</b> x<sub>k+1</sub> = Σ(w<sub>i</sub>x<sub>i</sub>/d<sub>i</sub>) /" +
        "Σ(w<sub>i</sub>/d<sub>i</sub>) — хүндийн төвөөс эхэлж нийлбэр зайг алхам бүрт бууруулна.<br>" +
      "<b>Зайн арга:</b> шулуун (их тойрог), замын сүлжээ (хамгийн ойр төв хүртэл 1.3 × шулуун + Дийкстра), рельефийн өртөг (налуу, өндөр 1 500 м-ээс дээш үнэтэй; costDist). " +
      "<b>Импорт:</b> Замын-Үүдээр орох ачааг тусдаа цэг болгон нэмэхэд төв өмнө зүг рүү шилжинэ. Эрэлт (хүн амаас) — <b>ойролцоо, сургалтын утга</b>.",
    safety: "Компьютерийн загвар. Бодит агуулахын байршилд газрын эрх, дэд бүтэц (цахилгаан, ус, төмөр замын салаа), ажиллах хүч, хилийн боомтын хүчин чадал, байгаль орчны нөлөөллийн үнэлгээг заавал тооцно.",
    steps: ["Бүс, жингийн төрлийг сонгож эрэлтийн баганыг харна.", "«Хүндийн төв», «Вайсфельдийн арга»-аар тооцоолж, маркеруудыг харьцуулна.",
      "Рельеф дээр дарж (эсвэл уртраг, өргөрөгөөр) өөрийн байршлыг сонгож, т·км-ийн гадаргын бага цэгийг хайж «Байршил бүртгэх».", "Зайн аргыг (шулуун → зам → рельеф) сольж бүртгэнэ.",
      "Импортын урсгалыг 0 → 30 %+ болгож, байршлын шилжилтийг бүртгэнэ.", "«Дүгнэлт» — оновчтой цэгтэй харьцуулалт, оноо."],
    params: [
      { k: "reg", n: "Бүс", opts: RGK.map((k) => [k, REG[k][0]]), v: "all" },
      { k: "wt", n: "Эрэлтийн жин", opts: Object.keys(WTN).map((k) => [k, WTN[k]]), v: "pop" },
      { k: "met", n: "Зайн арга", opts: METK.map((k) => [k, MET[k]]), v: "gc" },
      { k: "imp", n: "Импортын урсгал (Замын-Үүд)", u: "%", min: 0, max: 60, step: 5, v: 0 },
      { k: "lon", n: "Төвийн уртраг", u: "°", min: 88, max: 119.5, step: 0.1, v: 100 },
      { k: "lat", n: "Төвийн өргөрөг", u: "°", min: 42, max: 52, step: 0.1, v: 47.5 },
    ],
    actions: [{ k: "rec", n: "Байршил бүртгэх", icon: "rec", pri: true }, { k: "cog", n: "Хүндийн төв", icon: "target" }, { k: "wz", n: "Вайсфельдийн арга", icon: "refresh" },
      { k: "new", n: "Шинэ эрэлт", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Давталт", y: "Σ w·d, сая т·км (шулуун)", type: "line", series: [{ n: "Вайсфельд", c: "#16a34a" }] },
    cols: ["Зайн арга", "Бүс", "Жин", "Импорт, %", "Байршил", "Σ w·d, сая т·км", "Оновчтойгоос, %", "500 км дотор, %"],
    view: MNVIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.cog = 0; st.wz = 0; st.done = 0; Fk = ""; X.clearRows(); X.result(null); upd(); },
    onParam(k) { if (k === "met" && P.met === "terr") X.note("Рельефийн өртгийн зайг тооцож байна…"); upd(); X.step(k === "lon" || k === "lat" ? 2 : k === "met" ? 3 : k === "imp" ? 4 : 0); },
    onAction(k) {
      if (k === "rec") { const gp = U.v / OP.v - 1; X.row([MET[P.met], REG[P.reg][0], P.wt === "pop" ? "хүн ам" : "ачаа", +P.imp, `${nf(U[1], 1)}° ${nf(U[0], 1)}°`, +(U.v / 1000).toFixed(3), +(gp * 100).toFixed(2),
        Math.round(U.cov * 100)]); st.log.push([P.met, P.reg, P.wt, +P.imp, +U[0].toFixed(2), +U[1].toFixed(2), 0, Math.round(U.v), Math.round(OP.v)]); if (st.log.length > 60) st.log.shift();
        X.note(`Бүртгэв: ${nf(U.v / 1000, 2)} сая т·км`); X.step(2); if (+P.imp >= 30) X.step(4); }
      else if (k === "cog") { st.cog = 1; upd(); X.note(`Хүндийн төв: ${nf(CG[1], 2)}° ${nf(CG[0], 2)}°`); X.step(1); }
      else if (k === "wz") { st.wz = 1; upd(); X.note(`Вайсфельд (40 давталт): ${nf(WZ[1], 2)}° ${nf(WZ[0], 2)}°`); X.step(1); }
      else if (k === "new") { st.seed = seed0(); Fk = ""; upd(); X.note("Шинэ эрэлт (seed)"); }
      else if (k === "chk") score();
    },
    tick() {},
    read: () => [["Таны байршил", U ? `${nf(U[1], 1)}° ${nf(U[0], 1)}°` : "—"], ["Ойрын хот", U ? U.near.name : "—"], ["Σ w·d (таных)", nf(U ? U.v / 1000 : NaN, 2), "сая т·км"], ["Дундаж зай", nf(U?.avg, 0), "км"],
      ["500 км дотор эрэлт", nf(U ? U.cov * 100 : NaN, 0), "%"], ["Хүндийн төв", st.cog && CG ? `${nf(CG[1], 2)}° ${nf(CG[0], 2)}°` : "тооцоогүй"], ["Вайсфельд",
        st.wz && WZ ? `${nf(WZ[1], 2)}° ${nf(WZ[0], 2)}°` : "тооцоогүй"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, cog: st.cog, wz: st.wz, done: st.done }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.cog = s.cog === 1 ? 1 : 0; st.wz = s.wz === 1 ? 1 : 0; st.done = s.done === 1 ? 1 : 0;
      st.log = arrN(s.log, 60, (r) => [oneOf(r[0], METK, "gc"), oneOf(r[1], RGK, "all"), oneOf(r[2], ["pop", "frt"], "pop"), num(r[3], 0, 60, 0), num(r[4], 80, 125, 100), num(r[5], 40, 55, 47), 0, num(r[7], 0, 1e12, 0),
        num(r[8], 1, 1e12, 1)]);
      Fk = ""; upd();
    },
    dispose() {},
  };
};

GK.engine("gecb", M);
})();
