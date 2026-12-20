/* surgalt.mn — лабораторийн хөдөлгүүр «meng»: механик инженерчлэлийн суурь лабораториуд (их сургуулийн машин зохиомж, материалын
   механик, механизмын онол, чичиргээ, дулаан техникийн хөтөлбөр; ангилал mecheng).
   design  — машин зохиомж: даралтат хоолойн боолтон фланц (VDI 2230: момент → урьдчилсан хүч, үрэлтийн тархалт, чангалах үеийн
             эквивалент хүчдэл; Shigley: боолт ба фланцын (конус) хөшүүн чанар, C, холбоосын диаграмм, салах ачаа P₀, Гудман)
             ба шахалтын мушгиа пүршний сорил (k = Gd⁴/8D³N, Валь K_W, Бергштрассер K_B, S_sy, суултын нөөц, суулт, тогтворжилт алдалт)
   tors    — мушгиралтын машин: цул ба хөндий дээж, торсиометр, T–φ, G-ийн тохируулга (ASTM E143), цагиргуудын уян-пластик загвар
             (бэхжилт, буцах зураглал), T_y, T_p, τ(r) тархалт, уян (хөндлөн хавтгай) ба хэврэг (45° мушгиа) хугарал
   linkage — механизм: дөрвөн звенот (Грасгоф, хаалттай шийд, дамжуулах өнцөг, холбогч муруй), мурий-гулсуур (хурдан буцалт,
             хурдатгал), кулачок (гармоник, циклоид, 3-4-5; даралтын өнцөг, булт/хавтгай түлхэгч, контакттай динамик → салалт)
   vibr    — 1 чөлөөний зэрэгтэй масс–пүрш–демпферийн стенд (RK4): чөлөөт унтралт → δ, ζ; тэнцвэргүй роторын албадмал хэлбэлзэл
             (тахо-лавлагаатай 1× синхрон далайц ба фаз), хагас чадлын Q, дамжуулалт TR, хөшүүрэгт динамик шингээгч тааруулах
   boil    — буцлалтын стенд: хэвтээ халаагч цилиндр (Черчилль–Чу → Розенов → Зубер/Линхард → Бромли), чадлаар ба T-ээр удирдах,
             хальсан буцлалт ба шаталт, хамгаалалтын реле, хөргөх ороомог дээрх Нуссельтийн хальсан конденсаци, дулааны баланс
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; загвар нь SI ба мэргэжлийн нэгжээр (мм, Н, кН, МПа, Гц, кВт/м²).
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг зөвхөн өөрчлөгдсөн үед (≤ 10 Гц) зурна; санамсаргүй тоо — seed-тэй mulberry32.
   Норматив биш тоонууд (үрэлтийн коэффициент, материалын тогтмол, C_sf, ядаргааны хязгаар г.м.) — сургалтын утга. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, G0 = 9.81, SB = 5.670e-8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, d = 0, a = -1e9, b = 1e9) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LOW = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const pick = (v, list, d) => list.includes(v) ? v : d;
// tbl(толгой, мөрүүд) — дүгнэлтийн хайрцагт багтах жижиг хүснэгт (утгууд нь тоо эсвэл escape хийсэн мөр)
const tbl = (head, rows) => `<table style="width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed;word-break:break-word;margin:6px 0"><tr>${head.map((h) => `<th style="text-align:left;border-bottom:1px solid #a7f3d0;padding:2px 3px">${h}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td style="padding:2px 3px;border-bottom:1px solid #d1fae5">${c}</td>`).join("")}</tr>`).join("")}</table>`;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// анхны харагдацыг 3D талбайн харьцаанд тааруулна (нээх үед нэг удаа): aspect a < a0 бол камерыг a0/a дахин (≤ 1.8) холдуулна
function fitV(X, pos, tgt, a0) {
  let a = a0; try { const s = X.size?.(); if (s && s.w > 1 && s.h > 1) a = s.w / s.h; } catch { /* хуучин цөм */ }
  const k = clamp(a0 / clamp(a, 0.3, 4), 1, 1.8); return { pos: pos.map((v, i) => +(tgt[i] + (v - tgt[i]) * k).toFixed(3)), target: tgt.slice() };
}
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh && !m.material.isShaderMaterial) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (хуваалцсан материалыг userData.keep/shared-ээр хамгаална)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
const keep = (m) => { m.userData.keep = true; return m; };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; .g() — стандарт хэвийн тархалт
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
// heatS(t) — хөх → ногоон → шар → улаан өнгөний шкал (sRGB 0…1)
function heatS(t, o) { t = clamp(fin(t), 0, 1); o[0] = clamp(1.6 - Math.abs(4.2 * t - 3.3), 0, 1); o[1] = clamp(1.6 - Math.abs(4.2 * t - 2.1), 0, 1); o[2] = clamp(1.6 - Math.abs(4.2 * t - 0.9), 0, 1); return o; }
// хамтрагчийн бүртгэлийг шүүх: зөвхөн заасан тоон талбар (clamp) + key мөр
function cleanRecs(a, spec, max = 60) {
  if (!Array.isArray(a)) return [];
  return a.slice(-max).filter((q) => q && typeof q === "object").map((q) => { const o = { key: String(q.key ?? "").slice(0, 120) }; for (const [k, lo, hi] of spec) o[k] = num(q[k], 0, lo, hi); return o; });
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
// канвас текст: ирмэгээс (эсвэл o.mw-ээс) хэтрэх бол measureText-ээр шахна — давхцал, тасралтгүй
function txt(c, s, x, y, o = {}) {
  c.font = o.f || F(18); const a = o.a || "left"; c.textAlign = a; c.textBaseline = o.b || "middle"; s = String(s);
  const W = c.canvas.width, edge = Math.max(8, a === "left" ? W - x - 3 : a === "right" ? x - 3 : 2 * Math.min(x, W - x) - 6), mw = Math.min(edge, o.mw || Infinity);
  const fit = c.measureText(s).width > mw;
  if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; fit ? c.strokeText(s, x, y, mw) : c.strokeText(s, x, y); }
  c.fillStyle = o.c || "#0f172a"; fit ? c.fillText(s, x, y, mw) : c.fillText(s, x, y);
}
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
const decLbl = (e) => e >= 0 && e <= 5 ? String(10 ** e) : e < 0 && e >= -3 ? String(+(10 ** e).toPrecision(1)) : "1e" + e;
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs, lx, ly}) — канвас дээрх жижиг график (lx/ly — log10 тэнхлэг)
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.4, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  const tx = o.lx ? (v) => Math.log10(Math.max(v, 1e-12)) : (v) => v, ty = o.ly ? (v) => Math.log10(Math.max(v, 1e-12)) : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { const u = tx(p[0]), v = ty(p[1]); if (!Number.isFinite(u) || !Number.isFinite(v)) continue; xa = Math.min(xa, u); xb = Math.max(xb, u); ya = Math.min(ya, v); yb = Math.max(yb, v); }
  if (o.xr) { xa = tx(o.xr[0]); xb = tx(o.xr[1]); } if (o.yr) { ya = ty(o.yr[0]); yb = ty(o.yr[1]); } else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (tx(v) - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (ty(v) - ya) / (yb - ya) * ph;
  const sxr = (u) => X0 + (u - xa) / (xb - xa) * pw, syr = (u) => Y0 + ph - (u - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph); c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  const yt = o.ly ? Array.from({ length: Math.max(0, Math.floor(yb) - Math.ceil(ya) + 1) }, (_, i) => Math.ceil(ya) + i) : ticks(ya, yb, o.ny || 4);
  for (const v of yt) { const yy = syr(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(o.ly ? decLbl(v) : String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  const xt = o.lx ? Array.from({ length: Math.max(0, Math.floor(xb) - Math.ceil(xa) + 1) }, (_, i) => Math.ceil(xa) + i) : ticks(xa, xb, o.nx || 5);
  for (const v of xt) { const xx = sxr(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(o.lx ? decLbl(v) : String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph); c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const ln of o.lines || []) { c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); } c.stroke(); c.setLineDash([]); }
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let pen = false; for (const p of s.pts) { const u = sx(p[0]), v = sy(p[1]); if (!Number.isFinite(u) || !Number.isFinite(v)) { pen = false; continue; } if (pen) c.lineTo(u, v); else { c.moveTo(u, v); pen = true; } } c.stroke(); }
    c.setLineDash([]); if (s.dots) for (const p of s.pts) { const u = sx(p[0]), v = sy(p[1]); if (!Number.isFinite(u) || !Number.isFinite(v)) continue; c.beginPath(); c.arc(u, v, s.dots, 0, TAU); c.fill(); }
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0, scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// заагч багаж (манометр, индикатор): 270° шкал; нүүр +z тийш → {g, set(v)}
function gauge(X, o = {}) {
  const r = o.r || 0.3, max = o.max || 250, g = new T.Group();
  const body = X.cyl(r, r, 0.12, o.body || "#1f2937", { m: 0.6, r: 0.35, seg: 32 }); body.rotation.x = Math.PI / 2; body.position.z = -0.06; g.add(body);
  const [cv, c] = canvas(256, 256); c.fillStyle = "#fbfbf7"; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
  const st = o.step || ticks(0, max, 5)[1] || max / 5;
  for (let v = 0; v <= max + 1e-9; v += st / 5) { const a = (-135 + 270 * v / max) * D2R, maj = Math.abs(v / st - Math.round(v / st)) < 1e-6, l = maj ? 20 : 10; c.strokeStyle = "#111827"; c.lineWidth = maj ? 3 : 1.4; c.beginPath(); c.moveTo(Math.sin(a) * 116, -Math.cos(a) * 116); c.lineTo(Math.sin(a) * (116 - l), -Math.cos(a) * (116 - l)); c.stroke(); }
  c.font = F(20, 800); c.fillStyle = "#111827"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = 0; v <= max + 1e-9; v += st) { const a = (-135 + 270 * v / max) * D2R; c.fillText(String(+v.toFixed(2)), Math.sin(a) * 80, -Math.cos(a) * 80); }
  c.font = F(19, 800); c.fillStyle = "#334155"; c.fillText(o.unit || "", 0, 52);
  const tex = ctex(cv), face = new T.Mesh(new T.CircleGeometry(r * 0.93, 40), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = 0.063; g.add(face);
  const ng = new T.BoxGeometry(0.018, r * 0.82, 0.006); ng.translate(0, r * 0.82 / 2 - r * 0.12, 0);
  const needle = new T.Mesh(ng, X.mat("#dc2626", { r: 0.4 })); needle.position.z = 0.07; g.add(needle);
  return { g, set(v) { const cur = clamp(fin(v), -0.02 * max, max * 1.04); needle.rotation.z = -(-135 + 270 * cur / max) * D2R; } };
}
// зүсэлтийн зураасан (штрих) текстур — инженерийн зургийн огтлол
function hatchTex(bg, fg, cross) {
  const [cv, c] = canvas(128, 128); c.fillStyle = bg; c.fillRect(0, 0, 128, 128); c.strokeStyle = fg; c.lineWidth = 3;
  for (let k = -128; k <= 256; k += 16) { c.beginPath(); c.moveTo(k, 128); c.lineTo(k + 128, 0); c.stroke(); if (cross) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 128, 128); c.stroke(); } }
  const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
// цагираг (ri…ro, өндөр h) — phi0-оос phiL өнцгөөр (огтлолтой харагдац)
function ringGeo(ri, ro, h, ph0 = 0, phL = TAU, seg = 56) {
  const p = [[ri, 0], [ro, 0], [ro, 0], [ro, h], [ro, h], [ri, h], [ri, h], [ri, 0]].map(([a, b]) => new T.Vector2(a, b));
  return new T.LatheGeometry(p, seg, ph0, phL);
}
// огтлолын хавтгай (phi өнцөгт, тэнхлэгийг агуулсан): радиаль ri…ro, өндөр h
function cutFace(ri, ro, h, phi, m) { const g = new T.PlaneGeometry(ro - ri, h); g.translate((ri + ro) / 2, h / 2, 0); const ms = new T.Mesh(g, m); ms.rotation.y = phi - Math.PI / 2; return ms; }
// мушгиа пүршний муруй (нэгж өндөр 0…1, радиус R дм): төгсгөлийн ороодос битүү (squared), идэвхтэй ороодос жигд алхамтай
function helixPts(R, Na, dRel, nPer = 20) {
  const Nt = Na + 2, n = Math.max(8, Math.round(Nt * nPer)), out = [], pAct = (1 - 2 * dRel) / Na;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * Nt, a = u * TAU;
    const y = u < 1 ? u * dRel : u > Nt - 1 ? 1 - (Nt - u) * dRel : dRel + (u - 1) * pAct;
    out.push(new T.Vector3(R * Math.cos(a), clamp(y, 0, 1), R * Math.sin(a)));
  }
  return out;
}

const M = {};

/* ======================= design — боолтон фланцын холбоос ба мушгиа пүрш ======================= */
// ISO 261 том алхамтай утас: d, алхам P, дундаж d₂, дотоод d₃ (мм), суналтын огтлол A_t (мм²), толгойн түлхүүр s, нүх d_h (дунд)
const BOLT = {
  M10: { d: 10, P: 1.5, d2: 9.026, d3: 8.160, At: 58.0, s: 16, dh: 11 },
  M12: { d: 12, P: 1.75, d2: 10.863, d3: 9.853, At: 84.3, s: 18, dh: 13.5 },
  M16: { d: 16, P: 2.0, d2: 14.701, d3: 13.546, At: 157, s: 24, dh: 17.5 },
  M20: { d: 20, P: 2.5, d2: 18.376, d3: 16.933, At: 245, s: 30, dh: 22 },
};
// ISO 898-1 бат бэхийн анги: S_p нотлох, R_p0.2, R_m (≤M16 / >M16); S_e — бүрэн засварласан ядаргааны хязгаар (Shigley, цувисан утас) — сургалтын утга
const BCL = { "8.8": [580, 640, 800, 129, 600, 660, 830], "10.9": [830, 940, 1040, 162], "12.9": [970, 1100, 1220, 190] };
const bcls = (k, d) => { const a = BCL[k] || BCL["8.8"], big = d > 16 && a.length > 4; return { Sp: big ? a[4] : a[0], Sy: big ? a[5] : a[1], Su: big ? a[6] : a[2], Se: a[3] }; };
const FRIC = { oil: ["Тосолсон, μ≈0.12", 0.12], ph: ["Фосфатжсан, μ≈0.14", 0.14], dry: ["Цайрдсан хуурай, μ≈0.18", 0.18] };
const FMAT = { st: ["Ган, E = 207 ГПа", 207e3], ci: ["Саарал ширэм, 100 ГПа", 100e3], al: ["Хөнгөн цагаан, 71 ГПа", 71e3] };
const GASK = { none: ["Жийрэггүй (металл)", 0, 0], fib: ["Ширхэгт, 1.5 мм", 480, 1.5], ptfe: ["PTFE, 2 мм", 240, 2] };
// пүршний утас (Shigley Хүснэгт 10-4…10-6): S_ut = A/d^m, G, E (МПа), S_sy/S_ut — сургалтын утга
const SPM = {
  A228: { n: "Төгөлдөр хуурын утас A228", A: 2211, m: 0.145, G: 81.0e3, E: 200e3, f: 0.45 },
  A229: { n: "Тосонд хатаасан A229", A: 1855, m: 0.187, G: 77.2e3, E: 196.5e3, f: 0.50 },
  A313: { n: "Зэвэрдэггүй 302 (A313)", A: 0, m: 0, G: 69.0e3, E: 193e3, f: 0.35 },
};
const sutOf = (k, d) => k.A ? k.A / d ** k.m : d <= 2.5 ? 1867 / d ** 0.146 : d <= 5 ? 2065 / d ** 0.263 : 2911 / d ** 0.478;
const HF = 20, RBC = 105, RO = 140, RI = 70, DG = 170, AGM = Math.PI / 4 * DG * DG;   // фланцын зузаан, боолтын тойрог, гадна/дотор радиус, даралтын үйлчлэх диаметр (мм)

M.design = (X) => {
  const P = X.p, SJ = 0.015, SS = 0.025, XJ = -5.0, YJ = 2.5, XS = 5.2, MAG = 1500, NB = 12;
  let seed = newSeed(), R1 = rng(seed), RN = rng(seed ^ 0x5bd1e995);
  const muF = new Float64Array(NB), Fi = new Float64Array(NB), Fb = new Float64Array(NB), st = new Uint8Array(NB);   // st: 0 сул, 1 чангалсан, 2 урссан, 3 тасарсан
  let J = null, S = null, pc = 0, wT = 0, recB = [], recS = [], sset = 0, kF = 1, yc = 0, dirtyB = true, dirtyS = true, Tlast = 0, sepAny = false, nSpring = 1, Fmeas = 0, Fb0m = 0, bow = 0, leak = 0, solidN = false;
  const gV = gate(20), gB = gate(6), m4 = new T.Matrix4(), o3 = [0, 0, 0];
  function draw() { R1 = rng(seed); for (let i = 0; i < NB; i++) muF[i] = clamp(1 + 0.12 * R1.g(), 0.7, 1.35); kF = clamp(1 + 0.025 * R1.g(), 0.95, 1.05); RN = rng(seed ^ 0x5bd1e995); }
  const nB = () => clamp(2 * Math.round(num(P.N, 8, 4, 12) / 2), 4, 12);
  const part = () => P.part === "spring" ? "spring" : "bolt";
  /* --- тооцоо: боолт ба фланц (Shigley 8-17, 8-20; VDI 2230 момент) --- */
  function jcalc() {
    const b = BOLT[P.bs] || BOLT.M12, c = bcls(P.cls, b.d), Em = (FMAT[P.fm] || FMAT.st)[1], gk = GASK[P.gk] || GASK.none, mu = (FRIC[P.fr] || FRIC.ph)[1], E = 207e3;
    const l = 2 * HF + gk[2], Hn = 0.8 * b.d, Lb = Math.ceil((l + Hn + 2 * b.P) / 5) * 5, LT = 2 * b.d + 6, ld = clamp(Lb - LT, 0, l), lt = l - ld, Ad = Math.PI * b.d * b.d / 4;
    const kb = Ad * b.At * E / (Ad * lt + b.At * ld), D = 1.5 * b.d;
    const fr = (t, Ex) => 0.5774 * Math.PI * Ex * b.d / Math.log((1.155 * t + D - b.d) * (D + b.d) / ((1.155 * t + D + b.d) * (D - b.d)));
    const kf = fr(HF, Em), Dg = D + 1.155 * HF, kg = gk[2] > 0 ? gk[1] * Math.PI / 4 * (Dg * Dg - b.dh * b.dh) / gk[2] : Infinity, km = 1 / (2 / kf + 1 / kg), C = kb / (kb + km);
    const DKm = (b.s + b.dh) / 2, ds = (b.d2 + b.d3) / 2, Wp = Math.PI * ds ** 3 / 16;
    const Kq = (0.16 * b.P + 0.58 * b.d2 * mu + 0.5 * DKm * mu) / b.d, rt = (0.16 * b.P + 0.58 * b.d2 * mu) * b.At / Wp, fac = Math.sqrt(1 + 3 * rt * rt);
    const Fy = c.Sy * b.At / fac, Fzul = 0.9 * Fy, MAzul = Fzul * Kq * b.d / 1000, Fp = c.Sp * b.At;
    return { b, c, Em, gk, mu, l, Lb, LT, ld, lt, Ad, kb, km, kf, kg, C, DKm, Wp, Kq, rt, fac, Fy, Fzul, MAzul, Fp, tg: gk[2] };
  }
  const muI = (i) => J.mu * muF[i];
  const KqI = (i) => { const b = J.b, m = muI(i); return (0.16 * b.P + 0.58 * b.d2 * m + 0.5 * J.DKm * m) / b.d; };
  const facI = (i) => { const b = J.b, m = muI(i), r = (0.16 * b.P + 0.58 * b.d2 * m) * b.At / J.Wp; return Math.sqrt(1 + 3 * r * r); };
  const Ptot = () => pc * 0.1 * AGM;   // Н (p бар → МПа × A)
  function service() {
    const n = nB(), b = J.b, Fys = J.c.Sy * b.At, Fus = J.c.Su * b.At; let alive = 0, broke = 0, yl = 0; sepAny = false;
    for (let i = 0; i < n; i++) if (st[i] !== 3) alive++;
    const Pb = alive ? Ptot() / alive : 0;
    for (let i = 0; i < n; i++) {
      if (st[i] === 3) { Fb[i] = 0; continue; }
      const P0 = Fi[i] / (1 - J.C), sep = Pb >= P0; let fb = sep ? Pb : Fi[i] + J.C * Pb;
      if (sep && Pb > 1) sepAny = true;
      if (fb > Fus) { st[i] = 3; Fi[i] = 0; Fb[i] = 0; broke++; continue; }
      if (fb > Fys) { Fi[i] = sep ? 0 : Fys - J.C * Pb; if (st[i] !== 2) yl++; st[i] = 2; fb = Fys; }
      Fb[i] = fb;
    }
    for (let i = n; i < NB; i++) Fb[i] = 0;
    if (broke) { X.note(`${broke} боолт тасарлаа! Үлдсэн боолтуудад ачаа шилжинэ`, true); bdraw(); }
    if (yl) X.note(`${yl} боолт урсалтад орлоо (R_p0.2 хэтэрсэн) — урьдчилсан хүч алдагдана, боолтыг дахин хэрэглэхгүй`, true);
    if (n && !Array.prototype.some.call(st.subarray(0, n), (v) => v !== 3)) { X.note("Бүх боолт тасарч холбоос задарлаа — даралт унав", true); X.setParam("p", 0); pc = 0; }
  }
  /* --- пүрш --- */
  function scalc() {
    const m = SPM[P.sm] || SPM.A228, d = num(P.sd, 3, 1, 6), D = num(P.sD, 24, 8, 60), Na = num(P.sN, 8, 2, 20), C = D / d;
    const Kw = (4 * C - 1) / (4 * C - 4) + 0.615 / C, Kb = (4 * C + 2) / (4 * C - 3), k = m.G * d ** 4 / (8 * D ** 3 * Na);
    const Nt = Na + 2, Ls = d * Nt, L0n = num(P.sL, 80, 20, 300), L0 = Math.max(L0n, Ls + 2), L0e = L0 - sset, ys = L0e - Ls, Su = sutOf(m, d), Ssy = m.f * Su;
    const tauF = 8 * D * Kb / (Math.PI * d ** 3), ysy = Ssy / (tauF * k * kF), tauS = tauF * k * ys, ns = Ssy / tauS;
    const lam = 0.5 * L0e / D, C1 = m.E / (2 * (m.E - m.G)), C2 = 2 * Math.PI ** 2 * (m.E - m.G) / (2 * m.G + m.E), disc = 1 - C2 / (lam * lam), ycr = disc > 0 ? L0e * C1 * (1 - Math.sqrt(disc)) : Infinity;
    return { m, d, D, Na, C, Kw, Kb, k, kT: k * kF, Nt, Ls, L0, L0n, L0e, ys, Su, Ssy, tauF, ysy, tauS, ns, lam, ycr, pitch: (L0 - 2 * d) / Na };
  }
  // крейцкопын шилжилт y (анхны L₀-оос) → хүч (Н); суулт (set), суултаас хойших хатуу хүрэлт, тогтворжилт алдалт
  const yTgt = () => Math.min(num(P.sy, 0, 0, 120), sset + S.ys + 0.25);   // битүү үед машин зогсоно (хэт ачааллын хамгаалалт)
  function sforce(y, upd) {
    const s = S, def = y - sset; if (def <= 0) { if (upd) bow = 0; return 0; }
    let dfl = def;
    if (upd && dfl > s.ysy + 0.02 && dfl < s.ys) { const first = sset < 0.01; sset = y - s.ysy; dirtyS = true; S = scalc(); if (first) X.note("τ > S_sy: пүрш суулт өгч байна — үлдэгдэл хэв гажилт үүснэ", true); return sforce(y, false); }
    const Fc = s.kT * Math.min(dfl, s.ys), Fsol = dfl > s.ys ? s.kT * 400 * (dfl - s.ys) : 0;
    let bk = 0; if (dfl > s.ycr) bk = clamp((dfl - s.ycr) / (0.25 * s.L0e), 0, 1);
    if (upd) bow = bk;
    return Fc * (1 - 0.35 * bk) + Fsol;
  }
  /* ---------------- 3D: фланцын холбоос (даралтат хоолой) ---------------- */
  X.add(X.rbox(4.6, 0.25, 3.0, 0.06, "#2b3442", { r: 0.5 }), XJ, 0, 0);
  const lowG = new T.Group(), upG = new T.Group(); X.add(lowG, XJ, 0, 0); X.add(upG, XJ, 0, 0);
  const steelM = keep(own(X, "#8d99a6", { m: 0.75, r: 0.33, side: true })), hatchT = hatchTex("#cbd5e1", "#475569"), hatchM = keep(own(X, "#ffffff", { map: hatchT, side: true, r: 0.7 }));
  const gT = hatchTex("#7c2d12", "#fdba74", true), gM = keep(own(X, "#ffffff", { map: gT, side: true, r: 0.9 })), gEdge = keep(own(X, "#9a3412", { r: 0.9, side: true }));
  const pipeL = X.cyl(RI * SJ, RI * SJ, 1, "#7b8794", { m: 0.7, r: 0.35, seg: 40 }); lowG.add(pipeL);
  const pipeU = X.cyl(RI * SJ, RI * SJ, 1, "#7b8794", { m: 0.7, r: 0.35, seg: 40 }); upG.add(pipeU);
  const cap = X.cyl(RI * SJ + 0.12, RI * SJ + 0.12, 0.22, "#64748b", { m: 0.7, r: 0.35, seg: 40 }); upG.add(cap);
  const pg = gauge(X, { r: 0.34, max: 250, unit: "бар" }); upG.add(pg.g);
  const nip = X.cyl(0.05, 0.05, 0.3, "#9ca3af", { m: 0.8 }); nip.rotation.x = Math.PI / 2; upG.add(nip);
  let flL = null, flU = null, gkG = null;
  const hexG = new T.CylinderGeometry(1, 1, 1, 6); hexG.translate(0, 0.5, 0);
  const rodG = new T.CylinderGeometry(1, 1, 1, 14); rodG.translate(0, 0.5, 0);
  const headIM = new T.InstancedMesh(hexG, X.mat("#3f4651", { m: 0.7, r: 0.35 }), NB), nutIM = new T.InstancedMesh(hexG, X.mat("#3f4651", { m: 0.7, r: 0.35 }), NB), endIM = new T.InstancedMesh(rodG, X.mat("#6b7280", { m: 0.8, r: 0.3 }), NB);
  lowG.add(headIM); upG.add(nutIM); upG.add(endIM);
  const shankM = keep(own(X, "#b7c0ca", { m: 0.6, r: 0.35 }));
  const shank = new T.Mesh(rodG, shankM); lowG.add(shank);
  const head0 = new T.Mesh(hexG, X.mat("#1e3a8a", { m: 0.5, r: 0.4 })); lowG.add(head0);
  const nut0 = new T.Mesh(hexG, X.mat("#3f4651", { m: 0.7, r: 0.35 })); upG.add(nut0);
  X.tag(shank, "Тензо-боолт №1: голд нь наасан тензорезистор → боолтын хүч F_b (өнгө: σ/R_p0.2)");
  const eg = gauge(X, { r: 0.26, max: 300, unit: "мкм", body: "#334155" }); lowG.add(eg.g);
  X.tag(eg.g, "Боолтын суналт хэмжигч (индикатор): δ_b = F_b/k_b, мкм");
  // момент түлхүүр
  const wr = new T.Group(); wr.rotation.y = -0.5; upG.add(wr);
  const wHead = X.cyl(0.2, 0.2, 0.14, "#94a3b8", { m: 0.85, r: 0.25, seg: 20 }); wr.add(wHead);
  const wHand = X.box(2.4, 0.09, 0.16, "#b91c1c", { r: 0.5 }); wHand.position.set(1.3, 0.03, 0); wr.add(wHand);
  const wGrip = X.cyl(0.08, 0.08, 0.8, "#111827", { r: 0.8 }); wGrip.rotation.z = Math.PI / 2; wGrip.position.set(2.3, 0.07, 0); wr.add(wGrip);
  X.tag(wr, "Момент түлхүүр (дарж T моментоор хөндлөн дарааллаар чангална)", () => I.onAction("tight"));
  const spray = new T.Mesh(new T.ConeGeometry(0.22, 1.1, 14, 1, true), keep(new T.MeshBasicMaterial({ color: X.col("#7dd3fc"), transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide }))); spray.rotation.x = Math.PI / 2; spray.visible = false; X.add(spray, XJ, YJ, RO * SJ + 0.5);
  // насос ба өсгөгч
  const pump = X.device({ w: 1.5, h: 1.0, d: 1.0, color: "#1f2937", screen: { w: 1.25, h: 0.5, y: 0.66, px: 300, bg: "#04130c" }, label: "ГИДРО НАСОС", labelColor: "#94a3b8", labelY: 0.18 }); X.add(pump.g, -7.2, 0, 2.3, 0.25);
  X.tag(pump.g, "Гар гидро насос (0–250 бар): хоолойн дотоод даралт → фланцыг салгах хүч P = p·πD_G²/4");
  X.wire([-6.6, 0.6, 2.0], [XJ - 0.6, 0.9, 0.6], "#111827", { sag: 0.4, r: 0.04 });
  const amp = X.device({ w: 1.9, h: 1.15, d: 1.0, color: "#0f172a", screen: { w: 1.7, h: 0.78, y: 0.7, px: 420, bg: "#03140c" }, label: "ТЕНЗО ӨСГӨГЧ", labelColor: "#94a3b8", labelY: 0.15 }); X.add(amp.g, -2.3, 0, 2.2, -0.25);
  X.wire([XJ, YJ - 0.6, RBC * SJ + 0.05], [-2.6, 0.7, 1.75], "#f59e0b", { sag: 0.6, r: 0.02 });
  const bd = board(X, 5.0, 2.95, { y: 1.15, px: 1024 }); X.add(bd.g, -0.4, 0, -2.75); X.tag(bd.g, "Самбар: холбоосын диаграмм, Гудман, боолт тус бүрийн урьдчилсан хүч");
  const lblJ = X.label("", cap, { cls: "big" });
  let yFlB = 0, yFlT = 0, yUpTop = 0;
  function buildJoint() {
    kill(flL); kill(flU); kill(gkG); flL = new T.Group(); flU = new T.Group(); gkG = new T.Group(); lowG.add(flL); upG.add(flU); lowG.add(gkG);
    const n = nB(), W = Math.min(40 * D2R, 0.6 * TAU / n), ph0 = W, phL = TAU - 2 * W, ri = RI * SJ, ro = RO * SJ, h = HF * SJ, tg = J.tg * SJ, b = J.b;
    yFlB = YJ - tg / 2 - h; yFlT = YJ + tg / 2 + h;
    const mk = (g, y0) => { const m = new T.Mesh(ringGeo(ri, ro, h, ph0, phL), steelM); m.position.y = y0; g.add(m); [ph0, ph0 + phL].forEach((a) => { const f = cutFace(ri, ro, h, a, hatchM); f.position.y = y0; g.add(f); }); };
    mk(flL, yFlB); mk(flU, YJ + tg / 2);
    if (tg > 0) { const gm = new T.Mesh(ringGeo(ri, (RBC + 30) * SJ, Math.max(tg, 0.012), ph0, phL), gEdge); gm.position.y = YJ - tg / 2; gkG.add(gm); [ph0, ph0 + phL].forEach((a) => { const f = cutFace(ri, (RBC + 30) * SJ, Math.max(tg, 0.012), a, gM); f.position.y = YJ - tg / 2; gkG.add(f); }); }
    X.tag(flL, `Доод фланц (${(FMAT[P.fm] || FMAT.st)[0]}, зузаан ${HF} мм) — огтлолоор боолт №1 харагдана`); X.tag(flU, "Дээд фланц — гадны ачаагаар дээш шилжинэ (×" + MAG + " томруулсан)");
    if (tg > 0) X.tag(gkG, `Жийрэг: ${(GASK[P.gk] || GASK.none)[0]} — хөшүүн чанар k_g бага тул C өснө`);
    pipeL.position.y = 0.25; pipeL.scale.y = yFlB - 0.25; pipeU.position.y = yFlT; pipeU.scale.y = 1.5; cap.position.y = yFlT + 1.5; yUpTop = yFlT + 1.72;
    nip.position.set(0, yFlT + 1.0, ri - 0.05); pg.g.position.set(0, yFlT + 1.0, ri + 0.37);
    const sw = b.s * SJ / Math.sqrt(3), hh = 0.65 * b.d * SJ, hn = 0.8 * b.d * SJ, rr = b.d * SJ / 2, pr = (2 * b.P + 1) * SJ;
    for (let i = 1; i < NB; i++) {
      if (i >= n) { m4.makeScale(0, 0, 0); headIM.setMatrixAt(i - 1, m4); nutIM.setMatrixAt(i - 1, m4); endIM.setMatrixAt(i - 1, m4); continue; }
      const a = i * TAU / n, x = Math.sin(a) * RBC * SJ, z = Math.cos(a) * RBC * SJ;
      m4.makeScale(sw, hh, sw); m4.setPosition(x, yFlB - hh, z); headIM.setMatrixAt(i - 1, m4);
      m4.makeScale(sw, hn, sw); m4.setPosition(x, yFlT, z); nutIM.setMatrixAt(i - 1, m4);
      m4.makeScale(rr, pr, rr); m4.setPosition(x, yFlT + hn, z); endIM.setMatrixAt(i - 1, m4);
    }
    headIM.count = nutIM.count = endIM.count = n - 1; headIM.instanceMatrix.needsUpdate = nutIM.instanceMatrix.needsUpdate = endIM.instanceMatrix.needsUpdate = true;
    const zb = RBC * SJ;
    head0.scale.set(sw, hh, sw); head0.position.set(0, yFlB - hh, zb); nut0.scale.set(sw, hn, sw); nut0.position.set(0, yFlT, zb);
    shank.position.set(0, yFlB, zb); shank.scale.set(rr, yFlT + hn + pr - yFlB, rr);
    eg.g.position.set(0.0, yFlB - hh - 0.34, zb + 0.08);
    wr.position.set(0, yFlT + hn + 0.02, zb); spray.position.set(XJ, YJ, ro + 0.55);
    shadow(flL); shadow(flU);
  }
  /* ---------------- 3D: пүрш турших машин ---------------- */
  X.add(X.rbox(3.4, 0.5, 2.2, 0.08, "#334155", { r: 0.5 }), XS, 0, 0);
  const plL = X.cyl(0.95, 0.95, 0.12, "#9ca3af", { m: 0.8, r: 0.3 }); X.add(plL, XS, 0.5, 0);
  [-1.4, 1.4].forEach((dx) => { X.add(X.cyl(0.11, 0.11, 6.0, "#cbd5e1", { m: 0.85, r: 0.25 }), XS + dx, 0.5, 0); });
  X.add(X.rbox(3.4, 0.5, 1.0, 0.08, "#334155", { r: 0.5 }), XS, 6.3, 0);
  const chG = new T.Group(); X.add(chG, XS, 5, 0);
  chG.add(X.rbox(3.2, 0.38, 0.9, 0.06, "#1d4ed8", { m: 0.3, r: 0.45 }));
  const lc = X.cyl(0.32, 0.32, 0.34, "#e5e7eb", { m: 0.6, r: 0.3 }); lc.position.y = -0.34; chG.add(lc);
  const plU = X.cyl(0.95, 0.95, 0.1, "#9ca3af", { m: 0.8, r: 0.3 }); plU.position.y = -0.44; chG.add(plU);
  X.tag(chG, "Крейцкопф ба хүч мэдрэгч (5 кН, 0.1 % FS): шахалт y ба хүч F");
  const sprM = keep(own(X, "#a3aab3", { m: 0.85, r: 0.28 })); sprM.morphTargets = true;
  let spr = null;
  const scr = X.device({ w: 1.9, h: 1.25, d: 1.0, color: "#e2e8f0", screen: { w: 1.7, h: 0.82, y: 0.74, px: 420, bg: "#0b1220", fg: "#93c5fd" }, label: "ПҮРШ ТУРШИХ МАШИН", labelColor: "#334155", labelY: 0.16 });
  X.add(scr.g, XS - 2.9, 0, 1.7, 0.3);
  const lblS = X.label("", chG, { cls: "big" });
  function buildSpring() {
    if (spr) { X.g.remove(spr); spr.geometry.dispose(); spr = null; }
    const s = S, Rm = s.D / 2 * SS, pts = helixPts(Rm, s.Na, clamp(s.d / s.L0, 0.004, 0.2));
    const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), Math.min(600, pts.length * 2), Math.max(0.012, s.d / 2 * SS), 8, false);
    const pos = geo.attributes.position, n = pos.count, dl = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) dl[i * 3] = Math.sin(Math.PI * clamp(pos.getY(i), 0, 1));
    geo.morphAttributes.position = [new T.BufferAttribute(dl, 3)]; geo.morphTargetsRelative = true;
    spr = new T.Mesh(geo, sprM); spr.morphTargetInfluences = [0]; spr.castShadow = true; X.add(spr, XS, 0.62, 0);
    X.tag(spr, `Шахалтын пүрш: d = ${s.d} мм, D = ${s.D} мм, N_a = ${s.Na}, төгсгөл битүү-өнгөлсөн (N_t = N_a + 2)`);
  }
  /* --- самбар --- */
  function bdraw() { dirtyB = true; }
  function drawBolt() {
    const n = nB(), b = J.b, i0 = st[0] !== 3 ? 0 : -1, fi = i0 >= 0 ? Fi[0] : 0, fb = i0 >= 0 ? Fb[0] : 0, Pb = (Ptot() / Math.max(1, n - countBroken())), C = J.C;
    bd.scr.set((c, W, H) => {
      txt(c, "Холбоосын диаграмм (боолт №1)", 14, 22, { f: F(21, 800) });
      const db0 = fi / J.kb * 1000, dm0 = fi / J.km * 1000, x1 = fb / J.kb * 1000, xm = Math.max(db0 + dm0, x1, 20) * 1.2, ym = Math.max(fi, fb, 2000) * 1.25 / 1000;
      const fm = i0 >= 0 ? Math.max(0, fb - Pb) : 0;
      const g = gplot(c, 6, 36, 420, H - 40, [
        { pts: [[0, 0], [xm, J.kb * xm / 1e6]], c: "#2563eb", w: 3 },
        { pts: [[db0 + dm0, 0], [db0 - (ym * 1000 - fi) / J.km * 1000, ym]], c: "#16a34a", w: 3 },
        { pts: [[x1, fb / 1000], [x1, fm / 1000]], c: "#e11d48", w: 4, dots: 6 },
      ], { xr: [0, xm], yr: [0, ym], xl: "Хэв гажилт δ, мкм", yl: "Хүч, кН", lines: [{ y: fi / 1000, c: "#94a3b8" }], fs: 17 });
      txt(c, "боолт k_b", g.sx(xm * 0.62), g.sy(J.kb * xm * 0.62 / 1e6) - 16, { f: F(17, 800), c: "#2563eb", halo: "#fff", a: "center" });
      txt(c, "фланц k_m", g.sx(db0 + dm0 * 0.55), g.sy(fi * 0.45 / 1000) + 2, { f: F(17, 800), c: "#16a34a", halo: "#fff" });
      if (Pb > 1 && fi > 0) txt(c, sepAny ? "САЛСАН" : `P = ${nf(Pb / 1000, 1)} кН`, g.sx(x1) + 8, g.sy((fb + fm) / 2000), { f: F(17, 800), c: "#e11d48", halo: "#fff" });
      // Гудман
      const cs = J.c, sa = C * Pb / (2 * b.At), si = fi / b.At, Sa = cs.Se * (cs.Su - si) / (cs.Su + cs.Se), ya = Math.max(cs.Se * 1.6, sa * 1.25, 60);
      txt(c, "Гудман (0 ↔ P)", 446, 22, { f: F(21, 800) });
      const g2 = gplot(c, 432, 36, 330, H - 40, [
        { pts: [[0, cs.Se], [cs.Su, 0]], c: "#7c3aed", w: 3 },
        { pts: [[cs.Sp - ya, ya], [cs.Sp, 0]], c: "#f59e0b", w: 2, dash: [8, 6] },
        { pts: [[si, 0], [si + ya, ya]], c: "#64748b", w: 2, dash: [4, 5] },
        { pts: [[si + sa, sa]], c: "#e11d48", dots: 7, line: false },
        { pts: [[si + Sa, Sa]], c: "#7c3aed", dots: 6, line: false },
      ], { xr: [0, cs.Su * 1.05], yr: [0, ya], xl: "σ_m, МПа", yl: "σ_a, МПа", fs: 16 });
      txt(c, `S_e = ${cs.Se}`, g2.X0 + 6, g2.sy(cs.Se) - 14, { f: F(16, 700), c: "#7c3aed", halo: "#fff" });
      if (sa > 0.05) txt(c, `n_f = ${nf(Sa / sa, 2)}`, g2.X0 + g2.pw - 6, g2.Y0 + 16, { f: F(19, 800), c: Sa / sa >= 1.5 ? "#15803d" : "#b91c1c", a: "right", halo: "#fff" });
      // боолт бүрийн F_i
      const x0 = 780, w0 = W - x0 - 10, y0 = 48, h0 = H - 100;
      txt(c, "F_i боолт бүр", x0, 22, { f: F(21, 800) });
      c.fillStyle = "#f8fafc"; c.fillRect(x0, y0, w0, h0); c.strokeStyle = "#94a3b8"; c.strokeRect(x0, y0, w0, h0);
      const fmx = J.Fy * 1.15, bw = w0 / n;
      for (let i = 0; i < n; i++) {
        const v = st[i] === 3 ? 0 : Fi[i], hh = clamp(v / fmx, 0, 1) * h0;
        c.fillStyle = st[i] === 3 ? "#ef4444" : st[i] === 2 ? "#f97316" : i === 0 ? "#1d4ed8" : "#60a5fa"; c.fillRect(x0 + i * bw + 3, y0 + h0 - hh, bw - 6, hh);
        if (st[i] === 3) txt(c, "✕", x0 + (i + 0.5) * bw, y0 + h0 - 14, { f: F(18, 900), c: "#b91c1c", a: "center" });
      }
      const yz = y0 + h0 - J.Fzul / fmx * h0; c.strokeStyle = "#e11d48"; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(x0, yz); c.lineTo(x0 + w0, yz); c.stroke(); c.setLineDash([]);
      txt(c, "0.9·F_y", x0 + w0 - 4, yz - 12, { f: F(16, 800), c: "#e11d48", a: "right", halo: "#f8fafc" });
      let sm = 0, s2 = 0, k = 0; for (let i = 0; i < n; i++) if (st[i] !== 3 && Fi[i] > 0) { sm += Fi[i]; s2 += Fi[i] ** 2; k++; }
      const mean = k ? sm / k : 0, sd = k > 1 ? Math.sqrt(Math.max(0, (s2 - sm * sm / k) / (k - 1))) : 0;
      txt(c, `F̄ = ${nf(mean / 1000, 1)} кН`, x0, H - 38, { f: F(17, 800) }); txt(c, `CoV = ${k > 1 ? nf(sd / mean * 100, 1) : "—"} %`, x0, H - 14, { f: F(17, 800), c: "#475569" });
    });
  }
  function drawSpring() {
    const s = S, y = yc - sset, F_ = Fmeas, tau = s.tauF * Math.max(0, F_);
    bd.scr.set((c, W, H) => {
      txt(c, "Мушгиа пүрш: хүчдэлийн засварын коэффициент", 14, 22, { f: F(21, 800) });
      const pw = [], pb = []; for (let C = 3; C <= 16.01; C += 0.25) { pw.push([C, (4 * C - 1) / (4 * C - 4) + 0.615 / C]); pb.push([C, (4 * C + 2) / (4 * C - 3)]); }
      const g = gplot(c, 6, 36, 470, H - 40, [{ pts: pw, c: "#7c3aed", w: 3 }, { pts: pb, c: "#0891b2", w: 3, dash: [9, 6] }, { pts: [[s.C, s.Kw], [s.C, s.Kb]], c: "#e11d48", dots: 7, line: false }],
        { xr: [3, 16], yr: [1, 1.6], xl: "Пүршний индекс C = D/d", yl: "K", lines: [{ x: 4, c: "#94a3b8" }, { x: 12, c: "#94a3b8" }], fs: 17 });
      txt(c, "K_W (Валь)", g.sx(9), g.sy(1.19) - 22, { f: F(17, 800), c: "#7c3aed", halo: "#fff" }); txt(c, "K_B (Бергштрассер)", g.sx(9), g.sy(1.14) + 22, { f: F(17, 800), c: "#0891b2", halo: "#fff" });
      const x2 = 500, rows = [["C = D/d", nf(s.C, 2) + (s.C < 4 || s.C > 12 ? "  ✗ (4…12)" : "  ✓")], ["k = Gd⁴/(8D³N_a)", nf(s.k, 2) + " Н/мм"], ["S_ut = A/dᵐ · S_sy", `${nf(s.Su, 0)} · ${nf(s.Ssy, 0)} МПа`],
        ["L_s = d·N_t · y_s", `${nf(s.Ls, 1)} · ${nf(s.ys, 1)} мм`], ["τ_s (битүү) · n_s", `${nf(s.tauS, 0)} МПа · ${nf(s.ns, 2)}`], ["Тогтворжилт", s.ycr === Infinity ? "үнэмлэхүй тогтвортой" : `y_cr = ${nf(s.ycr, 1)} мм`],
        ["Одоо: y − суулт, F", `${nf(Math.max(0, y), 1)} мм, ${nf(F_, 1)} Н`], ["τ = K_B·8FD/(πd³)", `${nf(tau, 0)} МПа`]];
      rows.forEach(([a, v], i) => { const yy = 52 + i * 63; txt(c, a, x2, yy, { f: F(18, 600), c: "#475569" }); txt(c, v, x2, yy + 25, { f: FM(21, 800), c: "#0f172a" }); });
      const r = clamp(tau / s.Ssy, 0, 1.3), bx = W - 46, by = 60, bh = H - 110; c.fillStyle = "#e2e8f0"; c.fillRect(bx, by, 28, bh); c.fillStyle = r > 1 ? "#dc2626" : r > 0.8 ? "#f59e0b" : "#16a34a"; c.fillRect(bx, by + bh - Math.min(1, r / 1.3) * bh, 28, Math.min(1, r / 1.3) * bh);
      const yl = by + bh - bh / 1.3; c.strokeStyle = "#111827"; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - 6, yl); c.lineTo(bx + 34, yl); c.stroke(); txt(c, "S_sy", bx + 14, by - 18, { f: F(16, 800), a: "center" }); txt(c, "τ", bx + 14, H - 30, { f: F(18, 800), a: "center" });
    });
  }
  const countBroken = () => { let k = 0; for (let i = 0; i < nB(); i++) if (st[i] === 3) k++; return k; };
  function drawScreens() {
    const n = nB(), b = J.b, f0 = Fb0m;
    amp.scr.set((c, W) => {
      txt(c, "БООЛТ №1 · ТЕНЗО", 12, 18, { f: F(17, 800), c: "#93c5fd" });
      txt(c, st[0] === 3 ? "ТАСАРСАН" : `F_b = ${nf(f0 / 1000, 2)} кН`, 12, 58, { f: FM(26, 800), c: st[0] === 3 ? "#fca5a5" : "#7dffb2" });
      txt(c, `σ = ${nf(f0 / b.At, 0)} МПа  (R_p ${J.c.Sy})`, 12, 98, { f: FM(18, 700), c: "#a7f3d0" });
      txt(c, `δ_b = ${nf(f0 / J.kb * 1000, 0)} мкм`, 12, 130, { f: FM(18, 700), c: "#a7f3d0" });
      txt(c, sepAny ? "ЖИЙРЭГ САЛСАН!" : st[0] === 2 ? "УРССАН" : "", W - 12, 18, { f: F(16, 800), c: "#fca5a5", a: "right" });
    });
    pump.scr.set([`p = ${nf(pc, 0)} бар`, `P = ${nf(Ptot() / 1000, 1)} кН`]);
  }
  function drawMach() { const s = S; scr.scr.set([`F = ${nf(Fmeas, 1)} Н`, `y = ${nf(yc, 1)} мм`, bow > 0.05 ? "ТОГТВОРЖИЛТ АЛДАВ" : yc - sset > s.ys ? "БИТҮҮ (SOLID)" : `L = ${nf(Math.max(s.Ls, S.L0 - yc), 1)} мм`]); }
  /* --- бүртгэл, график --- */
  const keyB = () => [P.bs, P.cls, P.fr, P.fm, P.gk, nB()].join("|"), keyS = () => [P.sm, P.sd, P.sD, P.sN, P.sL, nSpring].join("|");
  function setChart() {
    if (part() === "bolt") X.chartCfg({ x: "Нэг боолтын гадны ачаа P, кН", y: "Хүч, кН", type: "both", series: [{ n: "F_b (тензо-боолт)", c: "#2563eb" }, { n: "F_m = F_b − P (фланц)", c: "#16a34a" }], lines: J ? [{ y: J.Fp / 1000, n: "F_p (нотлох)", c: "#e11d48" }] : [] });
    else X.chartCfg({ x: "Шахалт y, мм", y: "Хүч F, Н", type: "both", series: [{ n: "F (хэмжсэн)", c: "#2563eb" }, { n: "k·y (онол)", c: "#94a3b8" }], lines: [] });
    replot();
  }
  function replot() {
    if (part() === "bolt") { const k = keyB(), D = recB.filter((q) => q.key === k); X.plotSet(0, D.map((q) => [q.P, q.Fb])); X.plotSet(1, D.map((q) => [q.P, q.Fm])); }
    else { const k = keyS(), D = recS.filter((q) => q.key === k), ym = Math.max(5, S.ys); X.plotSet(0, D.map((q) => [q.y, q.F])); X.plotSet(1, [[0, 0], [ym, S.k * ym]]); }
  }
  function record() {
    if (part() === "bolt") {
      if (st[0] === 3) return X.note("Тензо-боолт №1 тасарсан — шинэ боолт суулгана уу", true);
      if (Fi[0] <= 0 && Fb0m < 50) return X.note("Эхлээд боолтуудыг чангална уу (заалт тэг)", true);
      const n = nB(), Pb = Ptot() / Math.max(1, n - countBroken()), q = { key: keyB(), P: +(Pb / 1000).toFixed(3), Fb: +(Fb0m / 1000).toFixed(3), Fm: +(Math.max(0, Fb0m - Pb) / 1000).toFixed(3), T: Tlast, p: pc };
      recB.push(q); if (recB.length > 60) recB.shift();
      const sa = J.C * Pb / (2 * J.b.At), si = Fi[0] / J.b.At, nfv = sa > 0.05 ? J.c.Se * (J.c.Su - si) / (sa * (J.c.Su + J.c.Se)) : NaN, n0 = Pb > 1 ? Fi[0] / (Pb * (1 - J.C)) : NaN;
      X.row([n, Tlast, +(Fi[0] / 1000).toFixed(2), Math.round(pc), q.P, q.Fb, q.Fm, Number.isFinite(n0) ? +n0.toFixed(2) : "—", Number.isFinite(nfv) ? +nfv.toFixed(2) : "—"]);
      X.step(2); if (q.P > 0.5) X.step(3);
    } else {
      const q = { key: keyS(), y: +yc.toFixed(2), F: +Fmeas.toFixed(2) };
      recS.push(q); if (recS.length > 60) recS.shift();
      X.row(["пүрш", `${S.d}/${S.D}/${S.Na}`, +S.L0e.toFixed(1), "—", q.y, q.F, "—", "—", "—"]); X.step(4);
    }
    replot();
  }
  function evalBolt() {
    const k = keyB(), D = recB.filter((q) => q.key === k);
    const lin = D.filter((q) => q.Fm > 0.05 && q.P > 0.05);
    if (D.length < 4 || lin.length < 3) return X.note("Нэг тохиргоонд ≥ 4 заалт (үүнээс ≥ 3 нь салахаас өмнө, P > 0) бүртгэнэ үү", true);
    const f = X.linfit(lin.map((q) => [q.P, q.Fb])); if (!f) return X.note("Тохируулга хийх боломжгүй — даралтыг өөрчилж бүртгэнэ үү", true);
    const n = nB(), b = J.b, c = J.c, Cm = f.a, Fi0 = f.b * 1000, P0 = Fi0 / (1 - Cm), Pmax = Math.max(...D.map((q) => q.P)) * 1000;
    let sm = 0, s2 = 0, kk = 0, yl = 0, br = 0; for (let i = 0; i < n; i++) { if (st[i] === 3) { br++; continue; } if (st[i] === 2) yl++; if (Fi[i] > 0) { sm += Fi[i]; s2 += Fi[i] ** 2; kk++; } }
    const mean = kk ? sm / kk : 0, cov = kk > 1 ? Math.sqrt(Math.max(0, (s2 - sm * sm / kk) / (kk - 1))) / Math.max(mean, 1) : 0;
    let fmin = Infinity; for (let i = 0; i < n; i++) if (st[i] !== 3) fmin = Math.min(fmin, Fi[i]);
    const sa = J.C * Pmax / (2 * b.At), si = mean / b.At, nfv = c.Se * (c.Su - si) / (sa * (c.Su + c.Se)), n0 = fmin / (Pmax * (1 - J.C)), nL = (c.Sp * b.At - mean) / (J.C * Pmax);
    const eC = Math.abs(Cm - J.C) / J.C * 100; let sc = 100; const bad = [];
    if (eC > 8) { sc -= Math.min(25, (eC - 8) * 2); bad.push(`C-ийн зөрүү ${nf(eC, 1)} % (жийрэг, конусын таамаглал)`); }
    if (br) { sc -= 30; bad.push(`${br} боолт тасарсан`); } if (yl) { sc -= 15; bad.push(`${yl} боолт урссан (момент хэт их эсвэл ачаа хэт их)`); }
    if (sepAny || D.some((q) => q.Fm <= 0.01 && q.P > 0.05)) { sc -= 10; bad.push("жийрэг салсан (алдагдал)"); }
    if (Number.isFinite(n0) && n0 < 1.2) { sc -= 10; bad.push(`салалтын нөөц n₀ = ${nf(n0, 2)} < 1.2`); }
    if (Number.isFinite(nfv) && nfv < 1.5) { sc -= 8; bad.push(`ядаргааны нөөц n_f = ${nf(nfv, 2)} < 1.5`); }
    if (mean < 0.6 * J.Fzul) { sc -= 8; bad.push("урьдчилсан хүч бага (VDI 2230-ийн F_M,zul-ээс хол)"); }
    sc = clamp(Math.round(sc), 0, 100); X.step(5);
    X.result(`<b>Боолтон холбоос (${esc(P.bs)}-${esc(P.cls)}, n = ${n}, ${esc((GASK[P.gk] || GASK.none)[0])}):</b> F_b = F_i + C·P шулуунаар C<sub>хэмж</sub> = <b>${nf(Cm, 3)}</b> (онол C = k<sub>b</sub>/(k<sub>b</sub> + k<sub>m</sub>) = ${nf(J.C, 3)}, R² = ${f.r2.toFixed(4)}), F<sub>i</sub> = ${nf(Fi0 / 1000, 1)} кН → P₀ = F<sub>i</sub>/(1 − C) = ${nf(P0 / 1000, 1)} кН.` +
      tbl(["Хэмжигдэхүүн", "Утга"], [["k_b · k_m, кН/мм", `${nf(J.kb / 1000, 0)} · ${nf(J.km / 1000, 0)}`], ["K = M_A/(F·d) (VDI 2230)", nf(J.Kq, 3)], ["F_M,zul = 0.9·F_y · M_A,zul", `${nf(J.Fzul / 1000, 1)} кН · ${nf(J.MAzul, 0)} Н·м`], ["F̄_i · CoV (моментын тархалт)", `${nf(mean / 1000, 1)} кН · ${nf(cov * 100, 1)} %`], ["n_L = (S_p·A_t − F_i)/(C·P)", nf(nL, 2)], ["n₀ = F_i,min/(P(1 − C))", nf(n0, 2)], ["n_f (Гудман)", nf(nfv, 2)]]) +
      `Дүгнэлт: моментоор чангалахад үрэлтийн тархалтаас F<sub>i</sub> ±${nf(cov * 200, 0)} % хэлбэлзэнэ (2σ) — чухал холбоост суналтаар/өнцгөөр хянана. Зөөлөн жийрэг C-г өсгөж боолтын ачааг нэмдэг тул ядаргааны нөөцийг бууруулна. ` + (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${sc}/100.</b>`);
  }
  function evalSpring() {
    const s = S, k = keyS(), D = recS.filter((q) => q.key === k), lim = Math.min(s.ys, s.ycr, s.ysy) * 0.98;
    const lin = D.filter((q) => q.y - sset > 0.5 && q.y - sset < lim);
    if (lin.length < 4) return X.note("Шугаман мужид (суулт, битүү, тогтворжилт алдахаас өмнө) ≥ 4 цэг бүртгэнэ үү", true);
    const f = X.linfit(lin.map((q) => [q.y, q.F])); if (!f) return X.note("Тохируулга хийх боломжгүй", true);
    const km = f.a, Gm = 8 * s.D ** 3 * s.Na * km / s.d ** 4 / 1000, ek = (km - s.k) / s.k * 100; let sc = 100; const bad = [];
    if (s.C < 4 || s.C > 12) { sc -= 10; bad.push(`C = ${nf(s.C, 1)} — үйлдвэрлэлийн муж 4…12-оос гадуур`); }
    if (s.ns < 1.2) { sc -= 12; bad.push(`битүү үеийн нөөц n_s = ${nf(s.ns, 2)} < 1.2 — битүү шахахад суулт өгнө`); }
    if (sset > 0.05) { sc -= 15; bad.push(`пүрш ${nf(sset, 1)} мм суулт өгсөн`); }
    if (s.ycr < s.ys) { sc -= 8; bad.push(`L₀/D = ${nf(s.L0e / s.D, 2)} > 5.26 — тогтворжилт алдана (дотор гол эсвэл гадна хоолой хэрэгтэй)`); }
    if (f.r2 < 0.998) { sc -= 6; bad.push(`R² = ${f.r2.toFixed(4)}`); }
    sc = clamp(Math.round(sc), 0, 100); X.step(5);
    X.result(`<b>Пүршний сорил (${esc(s.m.n)}, d = ${s.d}, D = ${s.D}, N_a = ${s.Na}):</b> F–y шулуун: k<sub>хэмж</sub> = <b>${nf(km, 2)} Н/мм</b> (онол ${nf(s.k, 2)}, зөрүү ${nf(ek, 1)} %, R² = ${f.r2.toFixed(4)}) → G = 8D³N<sub>a</sub>k/d⁴ = <b>${nf(Gm, 1)} ГПа</b> (лавлах ${nf(s.m.G / 1000, 1)}).` +
      tbl(["Үзүүлэлт", "Утга"], [["C · K_W · K_B", `${nf(s.C, 2)} · ${nf(s.Kw, 3)} · ${nf(s.Kb, 3)}`], ["S_ut · S_sy, МПа", `${nf(s.Su, 0)} · ${nf(s.Ssy, 0)}`], ["Урсах хүч F_sy = k·y_sy", `${nf(s.k * s.ysy, 0)} Н`], ["τ_s (битүү) · n_s", `${nf(s.tauS, 0)} МПа · ${nf(s.ns, 2)}`], ["L₀/D · y_cr", `${nf(s.L0e / s.D, 2)} · ${s.ycr === Infinity ? "∞" : nf(s.ycr, 1) + " мм"}`]]) +
      `K<sub>B</sub> нь статик (муруйлтын засвар), K<sub>W</sub> нь шилжилт + муруйлтын (ядаргааны тооцоонд) коэффициент. Зөрүүний эх үүсвэр: утасны диаметрийн хүлцэл (k ~ d⁴), идэвхтэй ороодсын тоо (төгсгөлийн контакт). ` + (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${sc}/100.</b>`);
  }
  function tighten() {
    if (part() !== "bolt") return X.note("«Фланцын боолтон холбоос» хэсгийг сонгоно уу", true);
    if (pc > 0.5) return X.note("Даралтыг тэглээд чангална (даралттай холбоосыг чангалахгүй!)", true);
    const Tq = num(P.T, 0, 0, 800) * 1000, n = nB(), b = J.b; let br = 0, yl = 0;
    for (let i = 0; i < n; i++) {
      if (st[i] === 3) continue;
      const f = facI(i), Ft = Tq / (KqI(i) * b.d), Fy = J.c.Sy * b.At / f, Fu = J.c.Su * b.At / f;
      if (Ft >= Fu) { st[i] = 3; Fi[i] = 0; br++; continue; }
      const nw = Math.min(Ft, Fy); if (nw > Fi[i]) { Fi[i] = nw; st[i] = Ft > Fy ? 2 : Math.max(st[i], 1); if (Ft > Fy) yl++; }
    }
    Tlast = Math.round(Tq / 1000); wT = 1.4; X.step(0); X.step(1); dirtyB = true; service();
    if (br) X.note(`Чангалах үед ${br} боолт тасарлаа (суналт + мушгиралт): σ_red ≥ R_m`, true);
    else if (yl) X.note(`${yl} боолт чангалах үед урсав: √(σ² + 3τ²) ≥ R_p0.2 (зөвшөөрөх M_A ≈ ${nf(J.MAzul, 0)} Н·м)`, true);
    else X.note(`Хөндлөн (одны) дарааллаар ${n} боолтыг ${Tlast} Н·м-ээр чангаллаа`);
  }
  function newBolts() { seed = newSeed(); draw(); Fi.fill(0); Fb.fill(0); st.fill(0); Tlast = 0; dirtyB = true; }
  function rebuildJ(note) { J = calcJ(); newBolts(); buildJoint(); service(); if (note) X.note("Холбоос дахин угсрагдлаа — шинэ боолтуудыг чангална"); if (part() === "bolt") setChart(); }
  const calcJ = () => jcalc();
  function viewPart() { if (part() === "bolt") X.view([-2.4, 6.0, 13.4], [-2.6, 2.6, 0]); else X.view([3.0, 5.0, 12.0], [3.2, 2.6, 0]); }
  const I = {
    title: "Машин зохиомж: боолтон фланцын холбоос ба мушгиа пүршний сорил",
    goal: "Даралтат хоолойн <b>боолтон фланцыг</b> момент түлхүүрээр чангалж, тензо-боолтоор урьдчилсан хүч F<sub>i</sub>-г хэмжих; үрэлтийн тархалтыг (VDI 2230) үнэлэх; дотоод даралтаар гадны ачаа P өгч <b>холбоосын диаграммаас</b> хөшүүн чанарын харьцаа C, салах ачаа P₀-г тодорхойлох; <b>Гудманы</b> диаграммаар ядаргааны нөөцийг тооцох. Пүрш турших машинд <b>шахалтын мушгиа пүршийг</b> шахаж k-г хэмжиж G-г олох, K<sub>W</sub>, K<sub>B</sub>, суултын нөөц, тогтворжилтыг шалгах.",
    kit: ["Даралтат хоолойн фланцын хос (Ø280/Ø140, зузаан 20 мм, боолтын тойрог Ø210)", "M10–M20 боолт (8.8/10.9/12.9), самар; тензо-боолт №1, суналт хэмжигч индикатор", "Тохируулдаг момент түлхүүр (±4 %)", "Жийрэг: ширхэгт 1.5 мм, PTFE 2 мм", "Гар гидро насос 0–250 бар, манометр", "Пүрш турших машин (5 кН хүч мэдрэгч, шилжилт 0.01 мм)", "Шахалтын пүршнүүд: A228, A229, A313 утас"],
    theory: "<p><b>Момент ↔ урьдчилсан хүч (VDI 2230):</b> M<sub>A</sub> = F<sub>M</sub>·(0.16·P + 0.58·d₂·μ<sub>G</sub> + D<sub>Km</sub>/2·μ<sub>K</sub>) ≈ K·F<sub>M</sub>·d (Shigley: T = K·F<sub>i</sub>·d, K ≈ 0.2). Чангалах үед утсан дахь мушгих момент τ = M<sub>G</sub>/W<sub>p</sub> нэмэгдэж σ<sub>red</sub> = √(σ² + 3τ²) ≤ ν·R<sub>p0.2</sub> (ν = 0.9) байна. Үрэлтийн тархалтаас моментоор чангалах аргын F<sub>i</sub> ±20–30 % хэлбэлзэнэ.</p>" +
      "<p><b>Хөшүүн чанар (Shigley):</b> k<sub>b</sub> = A<sub>d</sub>A<sub>t</sub>E/(A<sub>d</sub>l<sub>t</sub> + A<sub>t</sub>l<sub>d</sub>); фланц — 30° конус: k = 0.5774πEd / ln[(1.155t + D − d)(D + d)/((1.155t + D + d)(D − d))], D = 1.5d; жийрэг цуваа холбогдоно: 1/k<sub>m</sub> = Σ1/k<sub>i</sub>. C = k<sub>b</sub>/(k<sub>b</sub> + k<sub>m</sub>).</p>" +
      "<p><b>Холбоосын диаграмм:</b> F<sub>b</sub> = F<sub>i</sub> + C·P, F<sub>m</sub> = F<sub>i</sub> − (1 − C)·P; салах ачаа P₀ = F<sub>i</sub>/(1 − C), түүнээс хойш F<sub>b</sub> = P. Нөөц: n<sub>L</sub> = (S<sub>p</sub>A<sub>t</sub> − F<sub>i</sub>)/(C·P), n₀ = F<sub>i</sub>/(P(1 − C)). Даралтын ачаа P<sub>нийт</sub> = p·πD<sub>G</sub>²/4 (D<sub>G</sub> = 170 мм).</p>" +
      "<p><b>Ядаргаа (0 ↔ P):</b> σ<sub>a</sub> = C·P/(2A<sub>t</sub>), σ<sub>m</sub> = σ<sub>a</sub> + F<sub>i</sub>/A<sub>t</sub>; Гудман: n<sub>f</sub> = S<sub>e</sub>(S<sub>ut</sub> − σ<sub>i</sub>)/(σ<sub>a</sub>(S<sub>ut</sub> + S<sub>e</sub>)). ISO 898-1 анги, S<sub>e</sub> — сургалтын утга.</p>" +
      "<p><b>Мушгиа пүрш:</b> C = D/d, k = G·d⁴/(8·D³·N<sub>a</sub>), τ = K·8FD/(πd³), K<sub>W</sub> = (4C − 1)/(4C − 4) + 0.615/C, K<sub>B</sub> = (4C + 2)/(4C − 3); S<sub>ut</sub> = A/d<sup>m</sup>, S<sub>sy</sub> ≈ (0.35…0.50)·S<sub>ut</sub>; битүү-өнгөлсөн төгсгөл: N<sub>t</sub> = N<sub>a</sub> + 2, L<sub>s</sub> = d·N<sub>t</sub>; тогтворжилт: L₀ &lt; 2.63·D/α (α = 0.5) бол үнэмлэхүй тогтвортой.</p>",
    safety: "Гидро туршилтыг зөвхөн усаар (агааргүй) хийнэ — шахагдсан хий дэлбэрэх аюултай; даралттай үед боолтыг чангалах, сулруулахыг хориглоно; хамгаалалтын хаалт ба нүдний шил; момент түлхүүрийг шаардлагагүй уртасгахгүй; тасарсан боолтыг дахин хэрэглэхгүй. Пүршийг зөвхөн чиглүүлэгчтэй плитүүдийн хооронд шахна — тогтворжилт алдсан пүрш үсрэн гарч болно.",
    steps: ["Боолтын хэмжээ, анги, үрэлт, жийргийг сонгож M_A-г тооцно", "Хөндлөн дарааллаар чангалж F_i-ийн тархалтыг үзнэ", "Даралтыг 0-ээс шатлан нэмж F_b-г бүртгэнэ", "Салах ачаа P₀ хүртэл ачаалж холбоосын диаграммыг байгуулна", "Пүршийг шатлан шахаж F–y-г бүртгэнэ", "C, n₀, n_f (Гудман) / k, G, n_s-ийг тооцож дүгнэнэ"],
    params: [
      { k: "part", n: "Туршилтын хэсэг", opts: [["bolt", "Фланцын боолтон холбоос"], ["spring", "Шахалтын мушгиа пүрш"]], v: "bolt" },
      { k: "bs", n: "Боолт", opts: Object.keys(BOLT).map((k) => [k, `${k} × ${BOLT[k].P}`]), v: "M12" },
      { k: "cls", n: "Бат бэхийн анги (ISO 898-1)", opts: Object.keys(BCL).map((k) => [k, k]), v: "8.8" },
      { k: "fr", n: "Утас, толгойн үрэлт", opts: Object.entries(FRIC).map(([k, v]) => [k, v[0]]), v: "ph" },
      { k: "N", n: "Боолтын тоо n", min: 4, max: 12, step: 2, v: 8 },
      { k: "fm", n: "Фланцын материал", opts: Object.entries(FMAT).map(([k, v]) => [k, v[0]]), v: "st" },
      { k: "gk", n: "Жийрэг", opts: Object.entries(GASK).map(([k, v]) => [k, v[0]]), v: "none" },
      { k: "T", n: "Чангалах момент M_A", u: "Н·м", min: 0, max: 800, step: 5, v: 70 },
      { k: "p", n: "Туршилтын даралт p", u: "бар", min: 0, max: 250, step: 5, v: 0 },
      { k: "sm", n: "Пүршний утас", opts: Object.entries(SPM).map(([k, v]) => [k, v.n]), v: "A228" },
      { k: "sd", n: "Утасны диаметр d", opts: [["2", "2.0 мм"], ["2.5", "2.5 мм"], ["3", "3.0 мм"], ["4", "4.0 мм"]], v: "3" },
      { k: "sD", n: "Дундаж диаметр D", u: "мм", min: 12, max: 45, step: 1, v: 24 },
      { k: "sN", n: "Идэвхтэй ороодос N_a", min: 3, max: 15, step: 0.5, v: 8 },
      { k: "sL", n: "Чөлөөт урт L₀", u: "мм", min: 30, max: 180, step: 5, v: 80 },
      { k: "sy", n: "Шахалт y", u: "мм", min: 0, max: 120, step: 0.5, v: 0 },
    ],
    actions: [{ k: "tight", n: "Чангалах (одны дараалал)", icon: "check" }, { k: "new", n: "Шинэ боолт / пүрш", icon: "reset" }, { k: "rec", n: "Заалт бүртгэх", icon: "rec", pri: true }, { k: "eval", n: "Тооцоолж дүгнэх", icon: "board" }, { k: "clr", n: "Бүртгэл цэвэрлэх", icon: "reset" }],
    chart: { x: "Нэг боолтын гадны ачаа P, кН", y: "Хүч, кН", type: "both", series: [{ n: "F_b (тензо-боолт)", c: "#2563eb" }, { n: "F_m = F_b − P (фланц)", c: "#16a34a" }] },
    cols: ["n", "M_A, Н·м", "F_i №1, кН", "p, бар", "P (у) / y, кН·мм", "F_b / F, кН·Н", "F_m, кН", "n₀", "n_f"],
    view: { pos: [-2.4, 6.0, 13.4], target: [-2.6, 2.6, 0] },
    reset() { seed = newSeed(); sset = 0; draw(); J = calcJ(); S = scalc(); Fi.fill(0); Fb.fill(0); st.fill(0); pc = num(P.p, 0, 0, 250); yc = Math.min(num(P.sy, 0, 0, 120), S.ys); nSpring = 1; wT = 0; leak = 0; solidN = false; sepAny = false; recB = []; recS = []; Tlast = 0; bow = 0; buildJoint(); buildSpring(); service(); setChart(); X.result(null); dirtyB = dirtyS = true; },
    onParam(k) {
      if (k === "part") { setChart(); viewPart(); dirtyB = dirtyS = true; return; }
      if (["bs", "cls", "fm", "gk", "N"].includes(k)) { if (pc > 0.5) { X.setParam("p", 0); pc = 0; } rebuildJ(true); }
      else if (k === "fr") { J = calcJ(); dirtyB = true; }
      else if (["sm", "sd", "sD", "sN", "sL"].includes(k)) { sset = 0; nSpring++; S = scalc(); buildSpring(); if (part() === "spring") replot(); dirtyS = true; }
      dirtyB = dirtyS = true;
    },
    onAction(k) {
      if (k === "tight") tighten();
      else if (k === "new") { if (part() === "bolt") { if (pc > 0.5) return X.note("Эхлээд даралтыг тэглэнэ үү", true); newBolts(); service(); X.note("Шинэ боолт суулгалаа (сул) — чангална уу"); } else { sset = 0; nSpring++; S = scalc(); X.setParam("sy", 0); yc = 0; replot(); X.note("Шинэ пүрш суулгалаа"); } dirtyB = dirtyS = true; }
      else if (k === "rec") record();
      else if (k === "eval") (part() === "bolt" ? evalBolt : evalSpring)();
      else if (k === "clr") { if (part() === "bolt") recB = []; else recS = []; X.clearRows(); replot(); X.result(null); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      const pt = num(P.p, 0, 0, 250); if (Math.abs(pt - pc) > 0.01) { pc += clamp(pt - pc, -60 * dt, 25 * dt); service(); dirtyB = true; }
      const yp = num(P.sy, 0, 0, 120), yt = yTgt(); if (Math.abs(yt - yc) > 0.001) { yc += clamp(yt - yc, -15 * dt, 15 * dt); dirtyS = true; }
      if (yp > yt + 0.01 && part() === "spring") { if (!solidN) { solidN = true; X.note(`Пүрш битүү болов (L_s = ${nf(S.Ls, 1)} мм) — машин хэт ачааллаас хамгаалж крейцкопыг зогсоов`, true); } } else solidN = false;
      if (wT > 0) { wT = Math.max(0, wT - dt); wr.rotation.y = -0.5 - Math.sin((1.4 - wT) * 7) * 0.45 * Math.min(1, wT * 2); }
      if (!gV(dt)) return;
      // боолт №1 заалт (тензо) — шуугиантай
      Fb0m = st[0] === 3 ? 0 : Math.max(0, Fb[0] * (1 + 0.003 * RN.g()) + 30 * RN.g());
      let disp = 0; for (let i = 0; i < nB(); i++) if (st[i] !== 3) { disp = Math.max(disp, (Fb[i] - Fi[i]) / J.kb); }
      if (sepAny || countBroken() === nB()) disp = Math.max(disp, 0.02);
      upG.position.y = clamp(disp * MAG * SJ, 0, 0.9); spray.visible = sepAny && pc > 2; if (spray.visible) { leak += dt; spray.scale.set(1, 0.8 + 0.2 * Math.sin(leak * 31), 1); }
      heatS(Fb[0] / (J.c.Sy * J.b.At), o3); shankM.color.setRGB(o3[0] * o3[0], o3[1] * o3[1], o3[2] * o3[2]); shank.visible = st[0] !== 3;
      eg.set(st[0] === 3 ? 0 : Fb0m / J.kb * 1000); pg.set(pc);
      const s = S; Fmeas = Math.max(0, sforce(yc, true) * (1 + 0.001 * RN.g()) + 0.15 * RN.g());
      const Lsp = Math.max(s.Ls, Math.min(s.L0e, s.L0 - yc)); if (spr) { spr.scale.y = Math.max(0.05, Lsp * SS); spr.morphTargetInfluences[0] = bow * 0.18 * s.D * SS * 2.2; }
      chG.position.y = 0.62 + Math.max(s.Ls, s.L0 - yc) * SS + 0.44;
      if (gB(dt)) {
        drawScreens(); drawMach();
        if (part() === "bolt" && dirtyB) { drawBolt(); dirtyB = false; } else if (part() === "spring" && dirtyS) { drawSpring(); dirtyS = false; }
        setL(lblJ, `p = ${nf(pc, 0)} бар · F_b№1 = ${nf(Fb0m / 1000, 1)} кН${sepAny ? " · САЛСАН" : ""}`);
        setL(lblS, `F = ${nf(Fmeas, 0)} Н · y = ${nf(yc, 1)} мм`);
      }
    },
    read() {
      if (part() === "bolt") { const n = nB(), Pb = Ptot() / Math.max(1, n - countBroken()); return [["Даралт p", nf(pc, 0), "бар"], ["P нийт / нэг боолт", `${nf(Ptot() / 1000, 1)} / ${nf(Pb / 1000, 2)}`, "кН"], ["F_b №1 (тензо)", nf(Fb0m / 1000, 2), "кН"], ["F_i №1", nf(Fi[0] / 1000, 2), "кН"], ["C (онол)", nf(J.C, 3), ""], ["M_A,zul (VDI 2230)", nf(J.MAzul, 0), "Н·м"], ["Төлөв", countBroken() ? countBroken() + " тасарсан" + (countBroken() === n ? " — задарсан" : "") : sepAny ? "салсан — алдагдал" : "битүү", ""]]; }
      return [["Шахалт y", nf(yc, 1), "мм"], ["Хүч F", nf(Fmeas, 1), "Н"], ["k (онол)", nf(S.k, 2), "Н/мм"], ["Суулт", nf(sset, 2), "мм"], ["C = D/d", nf(S.C, 2), ""]];
    },
    busy: () => Math.abs(num(P.p, 0) - pc) > 0.3 || Math.abs(yTgt() - yc) > 0.05 || wT > 0,
    snap: () => ({ seed, Fi: Array.from(Fi), st: Array.from(st), pc, yc, sset, nSpring, Tlast, recB: recB.slice(-40), recS: recS.slice(-40) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = num(s.seed, seed, 0, 2 ** 32) >>> 0; if (sd !== seed) { seed = sd; draw(); } J = calcJ();
      const fa = Array.isArray(s.Fi) ? s.Fi : [], sa = Array.isArray(s.st) ? s.st : [], Fmax = J.c.Su * J.b.At;
      for (let i = 0; i < NB; i++) { Fi[i] = num(fa[i], 0, 0, Fmax); st[i] = clamp(num(sa[i], 0, 0, 3) | 0, 0, 3); }
      pc = num(s.pc, num(P.p, 0), 0, 250); yc = num(s.yc, num(P.sy, 0), 0, 120); sset = num(s.sset, 0, 0, 100); S = scalc(); if (sset > S.L0 - S.Ls - 1) { sset = Math.max(0, S.L0 - S.Ls - 1); } nSpring = clamp(num(s.nSpring, 1, 1, 1e6) | 0, 1, 1e6); Tlast = num(s.Tlast, 0, 0, 800);
      const nb = recB.length, ns = recS.length;
      recB = cleanRecs(s.recB, [["P", 0, 1e4], ["Fb", 0, 1e4], ["Fm", 0, 1e4], ["T", 0, 800], ["p", 0, 250]]); recS = cleanRecs(s.recS, [["y", 0, 200], ["F", 0, 1e5]]);
      S = scalc(); service(); if (nb !== recB.length || ns !== recS.length) replot(); dirtyB = dirtyS = true;   // геометр param-аар (onParam) аль хэдийн баригдсан
    },
    dispose() { steelM.dispose(); hatchM.dispose(); hatchT.dispose(); gM.dispose(); gT.dispose(); gEdge.dispose(); shankM.dispose(); sprM.dispose(); spray.material.dispose(); hexG.dispose(); rodG.dispose(); spr?.geometry.dispose(); },
  };
  return I;
};

/* ======================= tors — мушгиралтын туршилт (уян-пластик огтлол, G, T_y, T_p, хугарал) ======================= */
// G, τ_y (пропорционалын хязгаар), τ_s (бэхжилтийн ханалт), κ_h — бэхжилтийн хэмжээ, κ_f — хугарах гадаргуун пластик шилжилт; хэврэгт τ_f — хугарах хүчдэл (МПа). Сургалтын утга.
const TMAT = {
  st: { n: "Ган S235 (уян)", G: 79.3e3, ty: 145, ts: 300, kh: 0.12, kf: 1.5, br: 0 },
  al: { n: "Al 6061-T6 (уян)", G: 26.0e3, ty: 160, ts: 215, kh: 0.05, kf: 0.5, br: 0 },
  ci: { n: "Саарал ширэм GJL-250 (хэврэг)", G: 41.0e3, ty: 150, ts: 340, kh: 0.006, kf: 9, br: 1, tf: 290 },
};
const TSEC = { solid: { n: "Цул Ø10 мм", Do: 10, Di: 0 }, tube: { n: "Хөндий Ø12 × 1.5 мм", Do: 12, Di: 9 } };
const TL = 100, TLG = 50, TKM = 4.0e6, TNR = 40;   // ажлын урт, торсиометрийн суурь (мм), машин+хавчаарын мушгих хөшүүн чанар (Н·мм/рад, сургалтын), цагиргийн тоо
// дээжийн гадна радиус x (мм, −88…88) дээр: хавчаар Ø16, налуу шилжилт, ажлын хэсэг
const tRad = (x, R) => { const a = Math.abs(x); return a >= 58 ? 8 : a <= 50 ? R : R + (8 - R) * ((a - 50) / 8) ** 2; };
// хугарлын хавтгай: уян — хөндлөн (x = 0), хэврэг — 45° мушгиа (¾ эргэлт) + тэнхлэгийн дагуух ан цав
const cutX = (th, R, helix) => { if (!helix) return 0; const a = ((th % TAU) + TAU) % TAU, A = 0.75 * Math.PI * R; return a <= 1.5 * Math.PI ? -A + R * a : A - (a - 1.5 * Math.PI) / (0.5 * Math.PI) * 2 * A; };
// хугарсан хагас дээжийн геометр (мм → sc дм): side −1 — зүүн (−88…cut), +1 — баруун (cut…88); twist(x) — үлдэгдэл мушгиралт, рад
function halfGeo(sec, side, helix, sc, twist) {
  const R = sec.Do / 2, ri = sec.Di / 2, NT = 64, NS = 26, NRr = 4, pos = [], uv = [], idx = [];
  const put = (x, r, th) => { const ps = twist ? twist(x) : 0, a = th + ps; pos.push(x * sc, r * Math.cos(a) * sc, r * Math.sin(a) * sc); uv.push(th / TAU, (x + 88) / 176); };
  const grid = (nu, nv, fn) => { const b = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) fn(i / nu, j / nv); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); } };
  const xs = (u, s) => { const xc = cutX(u * TAU, R, helix); return side < 0 ? lerp(-88, xc, s) : lerp(xc, 88, s); };
  grid(NT, NS, (u, s) => { const x = xs(u, s); put(x, tRad(x, R), u * TAU); });
  grid(NT, NRr, (u, s) => { const x = cutX(u * TAU, R, helix); put(x, lerp(Math.max(ri, 0.01), R, s), u * TAU); });
  const xe = side < 0 ? -88 : 88; grid(NT, 2, (u, s) => put(xe, lerp(Math.max(ri, 0.01), 8, s), u * TAU));
  if (ri > 0) grid(NT, NS, (u, s) => put(xs(u, s), ri, u * TAU));
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

M.tors = (X) => {
  const P = X.p, SC = 0.04, XC = -0.6, YA = 2.25;
  let seed = newSeed(), R1 = rng(seed), RN = rng(seed ^ 0x27d4eb2f);
  const rr = new Float64Array(TNR), dA = new Float64Array(TNR), gp = new Float64Array(TNR), kap = new Float64Array(TNR), tau = new Float64Array(TNR);
  let mt = null, sec = null, Gt = 0, tyt = 0, kft = 0, tft = 0, R = 5, Ri = 0, Jp = 0, phi = 0, phd = 0, Tq = 0, Kt = 0, frac = 0, phdF = 0, phiRes = 0, att = true, ph0g = 0, tsBroke = false, run = 0, holdD = 0, rHold = 0, nSpec = 1;
  let crv = [], recT = [], dirtyV = true, dirtyB = true, lastCrv = -1e9, Tmax = 0;
  const gV = gate(15), gB = gate(6), o3 = [0, 0, 0];
  const key = () => [P.mat, P.sec, nSpec].join("|");
  function setup() {
    mt = TMAT[P.mat] || TMAT.st; sec = TSEC[P.sec] || TSEC.solid; R1 = rng(seed);
    Gt = mt.G * (1 + 0.02 * R1.g()); tyt = mt.ty * (1 + 0.04 * R1.g()); kft = mt.kf * clamp(1 + 0.1 * R1.g(), 0.7, 1.3); tft = (mt.tf || 1e9) * clamp(1 + 0.03 * R1.g(), 0.9, 1.1);
    R = sec.Do / 2; Ri = sec.Di / 2; Jp = Math.PI * (sec.Do ** 4 - sec.Di ** 4) / 32;
    const dr = (R - Ri) / TNR; for (let k = 0; k < TNR; k++) { rr[k] = Ri + (k + 0.5) * dr; dA[k] = TAU * rr[k] * dr; }
    gp.fill(0); kap.fill(0); tau.fill(0); phi = phd = Tq = 0; frac = 0; phdF = 0; phiRes = 0; Tmax = 0; run = 0; rHold = 0; tsBroke = false; ph0g = 0;
    Kt = Gt * Jp / TL; crv = []; lastCrv = -1e9; dirtyV = dirtyB = true;
  }
  const tflow = (k) => tyt + (mt.ts - tyt) * (1 - Math.exp(-k / mt.kh));
  const hmod = (k) => (mt.ts - tyt) / mt.kh * Math.exp(-k / mt.kh);
  // гадаргуун шилжилт γ_R = R·φ/L үед цагираг бүрийн буцах зураглал (изотроп бэхжилт) → T (Н·мм), Kt (шүргэгч, Н·мм/рад)
  function solve(ph) {
    const gR = R * ph / TL; let Tn = 0, K = 0;
    for (let k = 0; k < TNR; k++) {
      const g = gR * rr[k] / R, tr = Gt * (g - gp[k]), ff = Math.abs(tr) - tflow(kap[k]);
      if (ff > 0) {
        const sgn = Math.sign(tr); let d = 0;
        for (let it = 0; it < 5; it++) { const fv = Math.abs(tr) - Gt * d - tflow(kap[k] + d), df = -Gt - hmod(kap[k] + d); d = Math.max(0, d - fv / df); }
        gp[k] += sgn * d; kap[k] += d; tau[k] = sgn * tflow(kap[k]); const H = hmod(kap[k]); K += Gt * H / (Gt + H) * rr[k] * rr[k] * dA[k];
      } else { tau[k] = tr; K += Gt * rr[k] * rr[k] * dA[k]; }
      Tn += tau[k] * rr[k] * dA[k];
    }
    Tq = Tn; Kt = K / TL; phi = ph;
  }
  // хөтлөгчийн өнцгийг d (рад) -ээр өөрчилнө: машины хөшүүн чанар TKM-тэй цуваа — φ_d = φ + T/k_м
  function drive(d) {
    if (frac) { phd += d; dirtyV = true; return; }
    const n = clamp(Math.ceil(Math.abs(d) / 0.004), 1, 80), dd = d / n;
    for (let i = 0; i < n; i++) {
      phd += dd; const dp = dd * TKM / (TKM + Math.max(Kt, 1)); solve(phi + dp);
      const ext = phd - (phi + Tq / TKM); if (Math.abs(ext) > 1e-9) { solve(phi + ext * TKM / (TKM + Math.max(Kt, 1))); }
      if (Math.abs(Tq) > Tmax) Tmax = Math.abs(Tq);
      const ts = Math.abs(tau[TNR - 1]);
      if (mt.br ? ts >= tft : kap[TNR - 1] >= kft) { fracture(null); break; }
      if (run === 2 && Tq <= 0) { solve(phi - Tq / Math.max(Kt, 1)); phd = phi + Tq / TKM; run = 0; X.note(`Ачааг буулгалаа: үлдэгдэл мушгиралт φ = ${nf(phi * R2D, 2)}°`); X.step(4); break; }
    }
    if (att && !tsBroke && Math.abs((phi - ph0g) * TLG / TL) * R2D > 5) { tsBroke = true; X.note("Торсиометрийн хязгаар (±5°) хэтэрлээ — багаж гэмтэв! Урсалтаас өмнө салгах ёстой", true); }
    logCrv(); dirtyV = dirtyB = true;
  }
  // pr — хамтрагчаас ирсэн үлдэгдэл мушгиралт (null бол өөрийн төлвөөс тооцно)
  function fracture(pr) {
    frac = mt.br ? 2 : 1; phdF = phd; phiRes = pr ?? (phi - Tq * TL / (Gt * Jp)); Tq = 0; run = 0; Kt = 0; rHold = 0;
    X.note(mt.br ? "Хэврэг хугарал: 45° мушгиа гадаргуу (хамгийн их суналтын хүчдэл σ₁ = τ)" : "Уян хугарал: тэнхлэгт перпендикуляр хавтгай (хамгийн их шилжилтийн хүчдэл)", !!mt.br);
    buildHalves(); intact.visible = false; X.step(5); logCrv(true);
  }
  function logCrv(force) {
    const de = Math.abs(phd - lastCrv); if (!force && de < Math.max(0.0008, 0.008 * Math.abs(phd))) return; lastCrv = phd;   // уян мужид нягт, цаашид логарифм алхам
    crv.push([+(phd * R2D).toFixed(3), att && !tsBroke ? +(((phi - ph0g) * R2D)).toFixed(4) : null, +(Tq / 1000).toFixed(3)]);
    if (crv.length > 900) crv = crv.filter((_, i) => i < 150 || i % 2 === 0 || i > crv.length - 50);   // эхний (уян) хэсгийг сийрэгжүүлэхгүй
    chartDirty = true;
  }
  let chartDirty = true;
  function plotC() {
    if (P.graph === "full") { X.plotSet(0, crv.map((q) => [q[0], q[2]])); X.plotSet(1, []); }
    else { X.plotSet(0, crv.filter((q) => q[1] != null).map((q) => [q[1] * TLG / TL, q[2]])); X.plotSet(1, crv.filter((q) => q[0] < 20).map((q) => [q[0] * TLG / TL, q[2]])); }
    chartDirty = false;
  }
  function setChart() {
    if (P.graph === "full") X.chartCfg({ x: "Хөтлөгчийн өнцөг φ (энкодер), °", y: "Мушгих момент T, Н·м", type: "line", series: [{ n: "T–φ (бүтэн)", c: "#2563eb" }, { n: "—", c: "#cbd5e1" }], xr: undefined });
    else X.chartCfg({ x: "Суурь L_g = 50 мм дахь мушгиралт φ_g, °", y: "Мушгих момент T, Н·м", type: "both", series: [{ n: "торсиометр", c: "#2563eb" }, { n: "энкодер × L_g/L", c: "#e11d48" }], xr: undefined });
    plotC();
  }
  /* ---------------- 3D ---------------- */
  X.add(X.rbox(11.6, 0.7, 2.0, 0.08, "#334155", { r: 0.5 }), XC, 0, 0);
  X.add(X.rbox(1.9, 2.7, 1.9, 0.1, "#1e40af", { m: 0.25, r: 0.45 }), -5.45, 0.7, 0);
  X.add(X.rbox(1.6, 1.2, 1.2, 0.08, "#475569", { m: 0.4 }), -5.45, 3.4, 0);
  const drvG = new T.Group(); X.add(drvG, -4.5, YA, 0);
  const drum = X.cyl(0.72, 0.72, 0.42, "#e5e7eb", { m: 0.5, r: 0.35, seg: 48 }); drum.rotation.z = -Math.PI / 2; drum.position.x = -0.05;
  const [dcv, dcx] = canvas(1024, 128); dcx.fillStyle = "#f8fafc"; dcx.fillRect(0, 0, 1024, 128); dcx.strokeStyle = "#111827"; dcx.fillStyle = "#111827";
  for (let a = 0; a < 360; a += 2) { const x = a / 360 * 1024, mj = a % 10 === 0; dcx.lineWidth = mj ? 3 : 1.5; dcx.beginPath(); dcx.moveTo(x, 0); dcx.lineTo(x, mj ? 46 : 24); dcx.stroke(); if (a % 30 === 0) txt(dcx, String(a), x + 3, 80, { f: F(30, 800), a: "left" }); }
  const dtex = ctex(dcv), drumM = keep(new T.MeshStandardMaterial({ map: dtex, roughness: 0.45, metalness: 0.2 })); drum.material = drumM; drvG.add(drum);
  const chk1 = X.cyl(0.5, 0.5, 0.55, "#6b7280", { m: 0.8, r: 0.3, seg: 6 }); chk1.rotation.z = -Math.PI / 2; chk1.position.x = 0.4; drvG.add(chk1);
  X.tag(drvG, "Хөтлөх толгой: червяк редуктор + сервомотор, өнцгийн барабан (энкодер) — φ_d");
  const ptr = X.box(0.05, 0.25, 0.05, "#dc2626"); X.add(ptr, -4.55, YA + 0.72, 0.1);
  X.add(X.rbox(1.5, 2.7, 1.9, 0.1, "#1e40af", { m: 0.25, r: 0.45 }), 3.75, 0.7, 0);
  const cell = X.cyl(0.34, 0.34, 0.5, "#e5e7eb", { m: 0.6, r: 0.3, seg: 32 }); cell.rotation.z = -Math.PI / 2; X.add(cell, 2.95, YA, 0);
  const chk2 = X.cyl(0.5, 0.5, 0.55, "#6b7280", { m: 0.8, r: 0.3, seg: 6 }); chk2.rotation.z = -Math.PI / 2; X.add(chk2, 2.45, YA, 0);
  X.tag(cell, "Хэмжих толгой: мушгих моментын мэдрэгч (тензо, 200 Н·м, 0.5 анги)");
  const disp = X.device({ w: 2.0, h: 1.3, d: 1.0, color: "#0f172a", screen: { w: 1.8, h: 0.86, y: 0.76, px: 420, bg: "#03140c" }, label: "ТОРСИОН · 200 Н·м", labelColor: "#94a3b8", labelY: 0.16 });
  X.add(disp.g, 4.6, 0, 2.3, -0.3);
  // дээж
  const [scv, scx] = canvas(512, 64); scx.fillStyle = "#c3cad3"; scx.fillRect(0, 0, 512, 64); scx.fillStyle = "#1f2937"; for (let i = 0; i < 16; i++) scx.fillRect(i * 32 + 13, 0, 5, 64);
  const stex = ctex(scv); stex.wrapS = stex.wrapT = T.RepeatWrapping;
  const specM = keep(own(X, "#ffffff", { m: 0.65, r: 0.38, map: stex })), halfM = keep(own(X, "#ffffff", { m: 0.65, r: 0.42, map: stex, side: true }));
  let intact = null, bp = null, bn = null, halves = null;
  function buildSpec() {
    if (intact) { X.g.remove(intact); intact.geometry.dispose(); }
    kill(halves); halves = null;
    const Ro = sec.Do / 2, ri = sec.Di / 2, pts = [];
    const ys = []; for (let y = -88; y <= -58; y += 10) ys.push(y); for (let y = -57; y <= -50; y += 1) ys.push(y); for (let y = -46; y <= 46; y += 4) ys.push(y); for (let y = 50; y <= 57; y += 1) ys.push(y); for (let y = 58; y <= 88; y += 10) ys.push(y);
    pts.push(new T.Vector2(Math.max(ri, 0.001), -88)); for (const y of ys) pts.push(new T.Vector2(tRad(y, Ro), y)); pts.push(new T.Vector2(Math.max(ri, 0.001), 88)); if (ri > 0) pts.push(new T.Vector2(ri, -88));
    const geo = new T.LatheGeometry(pts, 48); geo.rotateZ(-Math.PI / 2); geo.scale(SC, SC, SC); geo.computeVertexNormals();
    geo.attributes.position.setUsage(T.DynamicDrawUsage); geo.attributes.normal.setUsage(T.DynamicDrawUsage);
    bp = Float32Array.from(geo.attributes.position.array); bn = Float32Array.from(geo.attributes.normal.array);
    intact = new T.Mesh(geo, specM); intact.castShadow = true; X.add(intact, XC, YA, 0);
    X.tag(intact, `Дээж: ${sec.n}, ажлын урт L = ${TL} мм, ${mt.n} — уртын зураас мушгиралтаар мушгиа болно`);
    dirtyV = true;
  }
  const psi = (xm, ph) => ph * clamp((50 - xm) / TL, 0, 1);
  function twistV() {
    if (!intact || frac) return;
    const pa = intact.geometry.attributes.position.array, na = intact.geometry.attributes.normal.array, n = bp.length / 3;
    for (let i = 0; i < n; i++) {
      const x = bp[i * 3], a = psi(x / SC, phi), c = Math.cos(a), s = Math.sin(a), y = bp[i * 3 + 1], z = bp[i * 3 + 2], ny = bn[i * 3 + 1], nz = bn[i * 3 + 2];
      pa[i * 3 + 1] = y * c - z * s; pa[i * 3 + 2] = y * s + z * c; na[i * 3 + 1] = ny * c - nz * s; na[i * 3 + 2] = ny * s + nz * c;
    }
    intact.geometry.attributes.position.needsUpdate = true; intact.geometry.attributes.normal.needsUpdate = true;
  }
  function buildHalves() {
    kill(halves); halves = new T.Group(); X.add(halves, XC, YA, 0);
    const tw = (x) => psi(x, phiRes), helix = frac === 2;
    const l = new T.Mesh(halfGeo(sec, -1, helix, SC, tw), halfM), r = new T.Mesh(halfGeo(sec, 1, helix, SC, tw), halfM);
    l.name = "L"; l.position.x = -0.06; halves.add(l, r);
    X.tag(halves, helix ? "Хэврэг хугарал: 45° мушгиа гадаргуу — σ₁ = τ хамгийн их суналтын чиглэлд перпендикуляр" : "Уян хугарал: хөндлөн хавтгай — τ_max (хөндлөн огтлол дээрх шилжилт), гадаргуу дээр эргэлдсэн ул мөр");
  }
  // торсиометр: хоёр хавчаар цагираг (x = ±25 мм), заагч ба шкал
  const tsG = new T.Group(); X.add(tsG, XC, YA, 0);
  const ringA = new T.Group(), ringB = new T.Group(); tsG.add(ringA, ringB); ringA.position.x = -25 * SC; ringB.position.x = 25 * SC;
  [ringA, ringB].forEach((g) => { const t = new T.Mesh(new T.TorusGeometry(0.42, 0.06, 10, 32), X.mat("#b45309", { m: 0.5, r: 0.4 })); t.rotation.y = Math.PI / 2; g.add(t); [0, 1, 2].forEach((k) => { const sc = X.cyl(0.03, 0.03, 0.22, "#111827"); const a = k * TAU / 3; sc.rotation.x = a; sc.position.set(0, Math.cos(a) * 0.2, Math.sin(a) * 0.2); g.add(sc); }); });
  const armA = X.box(0.05, 0.05, 1.0, "#111827"); armA.position.set(0, 0.55, 0.0); armA.rotation.x = Math.PI / 2; ringA.add(armA);
  const armT = X.box(1.0, 0.04, 0.04, "#111827"); armT.position.set(0.5, 0.55, 0); ringA.add(armT);
  const dialB = X.cyl(0.18, 0.18, 0.08, "#f8fafc", { seg: 24 }); dialB.rotation.z = Math.PI / 2; dialB.position.set(-0.02, 0.62, 0); ringB.add(dialB);
  X.tag(tsG, "Торсиометр (L_g = 50 мм, ±5°, нарийвчлал 0.001°): хоёр огтлолын харьцангуй эргэлт φ_g — урсалтаас өмнө салгана!", () => I.onAction("ts"));
  // жишээ хугарлууд (тавиур)
  const tray = new T.Group(); X.add(tray, -3.6, 0, 2.5);
  tray.add(X.rbox(3.0, 0.12, 1.3, 0.04, "#475569", { r: 0.6 }));
  const exG = [];
  [[false, -0.42, "Жишээ: зөөлөн гангийн уян хугарал — хөндлөн хавтгай"], [true, 0.42, "Жишээ: ширмийн хэврэг хугарал — 45° мушгиа"]].forEach(([hx, z, nm]) => {
    const gg = new T.Group(); gg.position.set(0, 0.32, z); tray.add(gg);
    [-1, 1].forEach((sd) => { const g = halfGeo(TSEC.solid, sd, hx, 0.016, null); exG.push(g); const m = new T.Mesh(g, halfM); m.position.x = sd * 0.08; gg.add(m); });
    X.tag(gg, nm);
  });
  const bd = board(X, 6.4, 2.5, { y: 3.25, px: 1024 }); X.add(bd.g, XC, 0, -2.8); X.tag(bd.g, "Самбар: огтлолын уян/пластик бүс ба τ(r) тархалт");
  const lbl = X.label("", cell, { cls: "big" });
  function drawBoard() {
    const gy = tyt / Gt, gR = R * phi / TL, Ty = tyt * Jp / R, Tp = TAU / 3 * tyt * (R ** 3 - Ri ** 3);
    bd.scr.set((c, W, H) => {
      txt(c, "Огтлол: уян цөм ба пластик бүс", 16, 24, { f: F(22, 800) });
      const cx = 190, cy = H / 2 + 18, Rp = Math.min(150, H / 2 - 36), dr = Rp / R;
      for (let k = TNR - 1; k >= 0; k--) {
        const r1 = (rr[k] + (R - Ri) / TNR / 2) * dr, t = Math.abs(tau[k]) / Math.max(tyt, 1);
        c.fillStyle = frac ? "#94a3b8" : kap[k] > 1e-7 ? `rgb(${Math.round(240 - 30 * clamp(t - 1, 0, 1))},${Math.round(140 - 60 * clamp(t - 1, 0, 1))},40)` : `rgb(${Math.round(70 + 150 * (1 - t))},${Math.round(120 + 110 * (1 - t))},${Math.round(235)})`;
        c.beginPath(); c.arc(cx, cy, r1, 0, TAU); c.fill();
      }
      if (Ri > 0) { c.fillStyle = "#ffffff"; c.beginPath(); c.arc(cx, cy, Ri * dr, 0, TAU); c.fill(); }
      c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, Rp, 0, TAU); c.stroke();
      let rho = -1; for (let k = 0; k < TNR; k++) if (kap[k] > 1e-7) { rho = rr[k] - (R - Ri) / TNR / 2; break; }
      txt(c, rho < 0 ? "Бүхэлдээ уян" : `ρ_y ≈ ${nf(Math.max(rho, Ri), 2)} мм`, cx, cy + Rp + 18, { f: F(19, 800), a: "center", c: rho < 0 ? "#1d4ed8" : "#c2410c" });
      const pts = []; for (let k = TNR - 1; k >= 0; k--) pts.push([-rr[k], -tau[k]]); for (let k = 0; k < TNR; k++) pts.push([rr[k], tau[k]]);
      const tm = Math.max(mt.ts, tyt) * 1.15;
      txt(c, "Шилжилтийн хүчдэл τ(r), МПа", 400, 24, { f: F(22, 800) });
      gplot(c, 380, 40, 400, H - 46, [{ pts, c: "#7c3aed", w: 4 }], { xr: [-R, R], yr: [-tm, tm], xl: "r, мм", yl: "τ, МПа", lines: [{ y: tyt, c: "#f59e0b" }, { y: -tyt, c: "#f59e0b" }, { y: 0, c: "#94a3b8" }], fs: 17 });
      const x2 = 800, rows = [["T, Н·м", nf(Tq / 1000, 2)], ["γ_R = Rφ/L", nf(gR, 5)], ["γ_y = τ_y/G", nf(gy, 5)], ["T_y = τ_y·J/R", nf(Ty / 1000, 2)], ["T_p (бүрэн пласт.)", nf(Tp / 1000, 2)], ["T_p/T_y", nf(Tp / Ty, 3)]];
      rows.forEach(([a, b], i) => { txt(c, a, x2, 44 + i * 64, { f: F(18, 600), c: "#475569" }); txt(c, b, x2, 70 + i * 64, { f: FM(22, 800) }); });
    });
  }
  function drawDisp() {
    const pg = (phi - ph0g) * TLG / TL * R2D;
    disp.scr.set((c, W) => {
      txt(c, frac ? (frac === 2 ? "ХУГАРСАН · 45°" : "ХУГАРСАН · ХӨНДЛӨН") : run === 1 ? "МУШГИЖ БАЙНА" : run === 2 ? "БУУЛГАЖ БАЙНА" : "БЭЛЭН", 12, 18, { f: F(17, 800), c: frac ? "#fca5a5" : "#93c5fd" });
      txt(c, `T  = ${nf(Tq / 1000, 2)} Н·м`, 12, 60, { f: FM(26, 800), c: "#7dffb2" });
      txt(c, `φ  = ${nf(phd * R2D, 2)}°`, 12, 102, { f: FM(22, 700), c: "#a7f3d0" });
      txt(c, att ? (tsBroke ? "φg = ГЭМТСЭН" : `φg = ${nf(pg, 3)}°`) : "φg = (салгасан)", 12, 140, { f: FM(22, 700), c: tsBroke ? "#fca5a5" : "#a7f3d0" });
    });
  }
  function record() {
    if (frac) return X.note("Дээж хугарсан — «Шинэ дээж» суулгана уу", true);
    const el = kap[TNR - 1] < 1e-7, pg = att && !tsBroke ? (phi - ph0g) * TLG / TL * R2D * (1 + 0.002 * RN.g()) + 0.0005 * RN.g() : null, Tm = Tq / 1000 * (1 + 0.003 * RN.g()) + 0.01 * RN.g();
    const q = { key: key(), phe: +(phd * R2D).toFixed(4), phg: pg == null ? -1 : +pg.toFixed(5), T: +Tm.toFixed(4), el: el ? 1 : 0 };
    recT.push(q); if (recT.length > 60) recT.shift();
    X.row([P.mat, q.phe, pg == null ? "—" : q.phg, q.T, +(Tm * 1000 * R / Jp).toFixed(1), +(R * phi / TL).toFixed(5), el ? "уян" : "пластик"]);
    X.step(0); if (pg != null && el) X.step(1);
  }
  function evaluate() {
    const D = recT.filter((q) => q.key === key()), E = D.filter((q) => q.el && q.phg >= 0 && q.T > 0.2), Ee = D.filter((q) => q.el && q.T > 0.2);
    if (E.length < 3) return X.note("Торсиометр залгаатай уян мужид ≥ 3 шат бүртгэнэ үү (Δφ = 0.25°)", true);
    const f = X.linfit(E.map((q) => [q.phg * D2R, q.T * 1000])), fe = X.linfit(Ee.map((q) => [q.phe * D2R, q.T * 1000]));
    if (!f) return X.note("Тохируулга хийх боломжгүй", true);
    const Gm = f.a * TLG / Jp, Ge = fe ? fe.a * TL / Jp : NaN, kmach = fe ? 1 / (1 / fe.a - TL / (Gm * Jp)) : NaN;
    // T_y: энкодерын муруй шугамаас 2 % хазайх цэг
    let Tyx = NaN; if (fe) for (const q of crv) { if (q[0] <= 0 || q[2] < 0.2) continue; const lin = fe.a * q[0] * D2R / 1000; if (q[2] < 0.98 * lin) { Tyx = q[2]; break; } }
    const Ty = tyt * Jp / R / 1000, Tp = TAU / 3 * tyt * (R ** 3 - Ri ** 3) / 1000, TmN = Tmax / 1000;
    const tuE = Tmax * R / Jp, tuN = Tmax / (TAU / 3 * (R ** 3 - Ri ** 3));
    const eG = Math.abs(Gm - mt.G) / mt.G * 100; let sc = 100; const bad = [];
    if (eG > 3) { sc -= Math.min(25, (eG - 3) * 3); bad.push(`G-ийн зөрүү ${nf(eG, 1)} %`); }
    if (f.r2 < 0.999) { sc -= 6; bad.push(`R² = ${f.r2.toFixed(4)}`); }
    if (tsBroke) { sc -= 20; bad.push("торсиометрийг урсалтаас өмнө салгаагүй — багаж гэмтсэн"); }
    const pr = P.pred; if (frac) { if (pr === "none") { sc -= 5; bad.push("хугарлын хэлбэрийг урьдчилан таамаглаагүй"); } else if ((pr === "helix") !== (frac === 2)) { sc -= 15; bad.push("хугарлын хэлбэрийн таамаг буруу"); } } else { sc -= 10; bad.push("хугартал мушгиагүй (T_max, хугарлын хэлбэр үнэлэгдсэнгүй)"); }
    sc = clamp(Math.round(sc), 0, 100); X.step(5);
    X.result(`<b>Мушгиралт (${esc(mt.n)}, ${esc(sec.n)}):</b> торсиометрийн T–φ<sub>g</sub> налалтаас G = T·L<sub>g</sub>/(J·φ<sub>g</sub>) = <b>${nf(Gm / 1000, 2)} ГПа</b> (лавлах ${nf(mt.G / 1000, 1)}, R² = ${f.r2.toFixed(5)}); энкодероор G<sub>энк</sub> = ${nf(Ge / 1000, 2)} ГПа — машин, хавчаарын уян хатан байдлаас бага гарна (k<sub>м</sub> ≈ ${nf(kmach / 1e6, 2)} кН·м/рад).` +
      tbl(["Хэмжигдэхүүн", "Туршилт", "Онол"], [["T_y (шугамаас 2 % хазайлт), Н·м", nf(Tyx, 2), `${nf(Ty, 2)} (анхны урсалт τ_y·J/R)`], ["T_max, Н·м", nf(TmN, 2), `T_p = ${nf(Tp, 2)} (бэхжилтгүй)`], ["T_max/T_y · T_p/T_y", Number.isFinite(Tyx) ? nf(TmN / Tyx, 2) + " (бэхжилттэй)" : "—", nf(Tp / Ty, 3) + (Ri > 0 ? " (хөндий)" : " = 4/3")], ["τ_u = T_max·R/J (уян томьёо)", nf(tuE, 0) + " МПа", "хэтрүүлнэ"], ["τ_u (бүрэн пластик, Надаи)", nf(tuN, 0) + " МПа", mt.br ? "—" : nf(mt.ts, 0)]]) +
      `Хугарал: ${frac === 2 ? "<b>45° мушгиа</b> — хэврэг материал хамгийн их суналтын хүчдэл σ₁ = τ-д эвдэрнэ" : frac === 1 ? "<b>хөндлөн хавтгай</b> — уян материал шилжилтийн хүчдэлээр эвдэрнэ" : "—"}. Хөндий огтлолд пластик нөөц бага (T<sub>p</sub>/T<sub>y</sub> → 1), харин масс тутамд хөшүүн чанар их. ` + (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${sc}/100.</b>`);
  }
  const I = {
    title: "Мушгиралтын туршилт: G, урсалт, бүрэн пластик момент, хугарлын хэлбэр",
    goal: "Мушгиралтын машинд <b>цул ба хөндий</b> дээжийг шатлан мушгиж <b>торсиометрээр</b> T–φ бүртгэж <b>шилжилтийн модуль G</b>-г (ASTM E143) тодорхойлох; машины уян хатан байдлын нөлөөг энкодерын өнцөгтэй харьцуулж олох; урсалтын <b>T_y</b>, бүрэн пластик <b>T_p</b>-г онолтой тулгах; огтлолын уян цөм, пластик бүсийн <b>τ(r)</b> тархалтыг ажиглах; <b>хугартал</b> мушгиж уян ба хэврэг материалын хугарлын хэлбэрийг таамаглаж харьцуулах.",
    kit: ["Мушгиралтын машин 200 Н·м (сервомотор, червяк редуктор, энкодер 0.01°)", "Мушгих моментын тензо мэдрэгч (0.5 анги)", "Торсиометр L_g = 50 мм, ±5°, 0.001°", "Дээж: S235, Al 6061-T6, GJL-250; цул Ø10, хөндий Ø12×1.5; L = 100 мм, хавчаар Ø16", "Тэмдэглэгч, микрометр", "Жишээ хугарсан дээжүүдийн тавиур"],
    theory: "<p><b>Уян мушгиралт:</b> τ = T·r/J, φ = T·L/(G·J), J = π(D⁴ − d⁴)/32. G = T·L<sub>g</sub>/(J·φ<sub>g</sub>) — налалтаас (ASTM E143). Энкодерын өнцөг машин, хавчаарын мушгиралтыг агуулна: φ<sub>d</sub> = T·L/(GJ) + T/k<sub>м</sub>.</p>" +
      "<p><b>Уян-пластик:</b> урсалт гадаргуугаас эхэлнэ: T<sub>y</sub> = τ<sub>y</sub>·J/R. Уян цөмийн радиус ρ<sub>y</sub> = R·γ<sub>y</sub>/γ<sub>R</sub>, цул дээжинд T = (4/3)·T<sub>y</sub>·[1 − ¼(ρ<sub>y</sub>/R)³]; бүрэн пластик T<sub>p</sub> = (2π/3)·τ<sub>y</sub>·(R³ − r<sub>i</sub>³) ⇒ цул: T<sub>p</sub> = (4/3)·T<sub>y</sub>. Буулгахад уян буцалт үлдэгдэл мушгиралт ба үлдэгдэл хүчдэл (өөрөө тэнцвэржсэн) үлдээнэ. Загвар: цагиргуудын буцах зураглал, изотроп экспоненциал бэхжилт τ<sub>fl</sub>(κ) = τ<sub>y</sub> + (τ<sub>s</sub> − τ<sub>y</sub>)(1 − e<sup>−κ/κh</sup>).</p>" +
      "<p><b>Хугарал:</b> цэвэр шилжилтэд гол хүчдэл σ<sub>1,2</sub> = ±τ, тэнхлэгтэй 45°. Уян (ган, хөнгөн цагаан) — τ<sub>max</sub> хөндлөн хавтгайд → хөндлөн хугарал, их мушгиралтын дараа. Хэврэг (ширэм) — σ₁-д перпендикуляр 45° мушгиа гадаргуу, бага мушгиралтад. τ<sub>u</sub> = T<sub>max</sub>R/J нь уян материалд бодит бат бэхийг хэтрүүлнэ (Надаи: τ = 3T/(2πR³)). Материалын тоо — сургалтын утга.</p>",
    safety: "Хугарах үед хагархай үсэрч болох тул хамгаалалтын тунгалаг бүрхүүлийг хаана; хэврэг дээжийн хэлтэрхийнээс нүдний шилээр хамгаална; дээжийг хавчаарт бүрэн суулгаж хавчаарын боолтыг тэнцүү чангална; торсиометрийг урсалтаас өмнө салгана (багаж эвдэрнэ); эргэлдэх хэсэгт гар, хувцас ойртуулахгүй.",
    steps: ["Дээж, огтлолыг сонгож тэгийг шалгана, шатлан бүртгэнэ", "Уян мужид (Δφ = 0.25°) торсиометрээр T–φ_g-г бүртгэнэ", "Урсалт эхлэхэд торсиометрийг салгана", "Хугарлын хэлбэрийг таамаглаад хугартал мушгина", "Буулгаж үлдэгдэл мушгиралтыг ажиглана (сонголтоор)", "G, T_y, T_p, τ_u-г тооцож хугарлыг дүгнэнэ"],
    params: [
      { k: "mat", n: "Материал", opts: Object.entries(TMAT).map(([k, v]) => [k, v.n]), v: "st" },
      { k: "sec", n: "Огтлол", opts: Object.entries(TSEC).map(([k, v]) => [k, v.n]), v: "solid" },
      { k: "dphi", n: "Алхам Δφ (хөтлөгч)", opts: [["0.25", "0.25°"], ["0.5", "0.5°"], ["2", "2°"], ["10", "10°"], ["45", "45°"]], v: "0.25" },
      { k: "rate", n: "Мушгих хурд", u: "°/с", min: 1, max: 180, step: 1, v: 30 },
      { k: "pred", n: "Хугарлын таамаг", opts: [["none", "— (сонгоогүй)"], ["flat", "Хөндлөн хавтгай"], ["helix", "45° мушгиа"]], v: "none" },
      { k: "graph", n: "График", opts: [["el", "Уян муж (торсиометр)"], ["full", "Бүтэн муруй (энкодер)"]], v: "el" },
    ],
    actions: [{ k: "step", n: "Алхам +Δφ", icon: "play" }, { k: "twist", n: "Мушгих (дарж байх)", hold: true }, { k: "run", n: "Хугартал мушгих", icon: "play" }, { k: "unload", n: "Ачаа буулгах", icon: "reset" }, { k: "ts", n: "Торсиометр салгах/угсрах", icon: "check" }, { k: "rec", n: "Заалт бүртгэх", icon: "rec", pri: true }, { k: "eval", n: "Тооцоолж дүгнэх", icon: "board" }, { k: "new", n: "Шинэ дээж", icon: "reset" }],
    chart: { x: "Суурь L_g = 50 мм дахь мушгиралт φ_g, °", y: "Мушгих момент T, Н·м", type: "both", series: [{ n: "торсиометр", c: "#2563eb" }, { n: "энкодер × L_g/L", c: "#e11d48" }] },
    cols: ["Материал", "φ_энк, °", "φ_g, °", "T, Н·м", "τ = TR/J, МПа", "γ_R", "Төлөв"],
    view: { pos: [-0.4, 5.4, 11.8], target: [-0.4, 2.6, 0] },
    reset() { seed = newSeed(); nSpec = 1; holdD = 0; setup(); att = true; recT = []; chartDirty = true; buildSpec(); tsG.visible = true; setChart(); X.result(null); },
    onParam(k) {
      if (k === "mat" || k === "sec") { seed = newSeed(); nSpec++; setup(); att = true; tsG.visible = true; buildSpec(); setChart(); X.note("Шинэ дээж хавчаарт суулгалаа"); }
      else if (k === "graph") setChart();
    },
    onAction(k, down) {
      if (k === "twist") { holdD = down ? 1 : 0; if (down && frac) X.note("Дээж хугарсан", true); return; }
      if (k === "step") { if (frac) return X.note("Дээж хугарсан — «Шинэ дээж»", true); drive(num(P.dphi, 0.25, 0.05, 90) * D2R); }
      else if (k === "run") { if (frac) return X.note("Дээж хугарсан — «Шинэ дээж»", true); run = run === 1 ? 0 : 1; if (run && att && !tsBroke) X.note("Анхаар: торсиометр залгаатай байна — урсалтын дараа гэмтэнэ", true); }
      else if (k === "unload") { if (frac) return; if (Tq <= 0) return X.note("Ачаа аль хэдийн тэг", true); run = 2; }
      else if (k === "ts") { if (frac) return; att = !att; tsG.visible = att; if (att) { ph0g = phi; tsBroke = false; X.note("Торсиометр угсарч тэглэлээ"); } else { X.note("Торсиометр салгалаа"); X.step(2); } dirtyV = true; }
      else if (k === "rec") record();
      else if (k === "eval") evaluate();
      else if (k === "new") { seed = newSeed(); nSpec++; setup(); att = true; tsG.visible = true; buildSpec(); setChart(); X.result(null); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      const rate = num(P.rate, 30, 1, 180) * D2R;
      if (rHold > 0) rHold = Math.max(0, rHold - dt);   // хамтрагчийн «дарж байх» мушгилт: шинэ snapshot ирэхгүй бол 1.5 с-д зогсоно
      if (run === 1 || holdD || rHold > 0) drive(rate * dt); else if (run === 2) drive(-rate * dt);
      if (gB(dt)) { if (chartDirty) plotC(); drawDisp(); if (dirtyB) { drawBoard(); dirtyB = false; } setL(lbl, `T = ${nf(Tq / 1000, 1)} Н·м · φ = ${nf(phd * R2D, 1)}°`); }
      if (!gV(dt)) return;
      drvG.rotation.x = phd; chk2.rotation.x = Tq / 2e7;
      if (dirtyV) { dirtyV = false; twistV(); ringA.rotation.x = psi(-25, phi); ringB.rotation.x = psi(25, phi); if (halves) { const l = halves.getObjectByName("L"); if (l) l.rotation.x = phd - phdF; } }
    },
    read() { return [["Мушгих момент T", nf(Tq / 1000, 2), "Н·м"], ["Хөтлөгчийн өнцөг φ", nf(phd * R2D, 2), "°"], ["Торсиометр φ_g", att && !tsBroke ? nf((phi - ph0g) * TLG / TL * R2D, 3) : "—", "°"], ["τ_max (уян томьёо)", nf(Tq * R / Jp, 0), "МПа"], ["Гадаргуун γ_R", nf(R * phi / TL, 4), ""], ["Төлөв", frac ? "хугарсан" : kap[TNR - 1] > 1e-7 ? "уян-пластик" : "уян", ""]]; },
    busy: () => run > 0 || holdD > 0,
    snap: () => ({ seed, nSpec, phd, att, ph0g, tsBroke, recT: recT.slice(-40), frac, phiRes, Tmax, run, hd: holdD ? 1 : 0 }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = num(s.seed, seed, 0, 2 ** 32) >>> 0, ns = clamp(num(s.nSpec, 1, 1, 1e6) | 0, 1, 1e6), nr = recT.length;
      // бүтэц (seed, дээж) өөрчлөгдсөн үед л дээжийг шинээр барина; эс бөгөөс одоогийн төлвөөс үргэлжлүүлнэ
      if (sd !== seed || ns !== nSpec) { seed = sd; nSpec = ns; setup(); buildSpec(); intact.visible = true; }
      recT = cleanRecs(s.recT, [["phe", -1e5, 1e5], ["phg", -1, 100], ["T", -1e3, 1e3], ["el", 0, 1]]);
      att = s.att !== false; tsG.visible = att; tsBroke = !!s.tsBroke; ph0g = num(s.ph0g, 0, -100, 2000);
      // удирдагч мушгиж байхад дагагч ижил хурдаар локал интерполяц хийнэ (run, hd); явах чиглэлд ≤ 1.5 с түрүүлсэн бага зөрүүг
      // буцааж мушгихгүй — буцалт нь уян-пластик замыг (гистерезис) гажуудуулна. Бусад үед ижил загвараар өнцгийн зөрүүг л мушгина (≤ 80 дэд алхам)
      const rs = clamp(num(s.run, 0, 0, 2) | 0, 0, 2), hd = s.hd === 1 || s.hd === true, rate = num(P.rate, 30, 1, 180) * D2R;
      const d = num(s.phd, 0, -20, 2000) - phd, ahead = ((rs === 1 || hd) && d < 0 && d > -1.5 * rate) || (rs === 2 && d > 0 && d < 1.5 * rate);
      if (Math.abs(d) > 1e-6 && !ahead) drive(d);
      if (s.frac && !frac) fracture(num(s.phiRes, 0, -100, 100));   // удирдагчийн дээж хугарсан бол дагагч ч хугална (замын ялгаанаас үл хамааран)
      Tmax = Math.max(Tmax, num(s.Tmax, 0, 0, 1e9));
      if (frac) { run = 0; rHold = 0; } else { run = rs; rHold = hd ? 1.5 : 0; }
      if (nr !== recT.length) chartDirty = true;
    },
    dispose() { drumM.dispose(); dtex.dispose(); specM.dispose(); halfM.dispose(); stex.dispose(); intact?.geometry.dispose(); exG.forEach((g) => g.dispose()); },
  };
  return I;
};

/* ======================= linkage — дөрвөн звенот, мурий-гулсуур, кулачок ======================= */
const CPT = { p1: ["P1: холбогчийн дунд", 0.5, 0], p2: ["P2: дээш оффсеттэй", 0.5, 0.6], p3: ["P3: гадагш үргэлжилсэн", 1.3, 0.3] };
const GRA = { none: "— (сонгоогүй)", cr: "Мурий-коромысло", dc: "Хос мурий", dr: "Хос коромысло (Грасгоф)", cp: "Өөрчлөгдөх цэг", tr: "Гурвалсан коромысло" };
// кулачокийн хөдөлгөөний хууль: x = θ/β (0…1) → [s/h, β·s'/h, β²·s''/h]
function camLaw(law, x, o) {
  if (law === "harm") { o[0] = 0.5 * (1 - Math.cos(Math.PI * x)); o[1] = Math.PI / 2 * Math.sin(Math.PI * x); o[2] = Math.PI * Math.PI / 2 * Math.cos(Math.PI * x); }
  else if (law === "cyc") { o[0] = x - Math.sin(TAU * x) / TAU; o[1] = 1 - Math.cos(TAU * x); o[2] = TAU * Math.sin(TAU * x); }
  else { const x2 = x * x, x3 = x2 * x; o[0] = 10 * x3 - 15 * x3 * x + 6 * x3 * x2; o[1] = 30 * x2 - 60 * x3 + 30 * x3 * x; o[2] = 60 * x - 180 * x2 + 120 * x3; }
  return o;
}

M.linkage = (X) => {
  const P = X.p, SL = 0.02, SCm = 0.025, O2x = -4.6, OSx = -6.4, O2y = 2.6, OCx = -2.2, OCy = 2.3, DW = 30 * D2R, MF = 0.8, KS = 2.0, RF = 10;
  const FB = { ok: false, t3: 0, t4: 0, ax: 0, ay: 0, bx: 0, by: 0, px: 0, py: 0 }, cl = [0, 0, 0], CS = { s: 0, v: 0, a: 0 };
  const cyc = { t4: new Float32Array(361), mu: new Float32Array(361), px: new Float32Array(361), py: new Float32Array(361), ok: new Uint8Array(361), v: new Float32Array(361), a: new Float32Array(361) };
  let th = 0, dir = 1, on = false, cls = "cr", gr = null, Q = 1, muMin = 0, muMax = 0, recL = [], jumpRpm = 0, bounces = 0, gapMax = 0, sweep = false, sweepOwn = false, sweepT = 0, cy = 0, cv = 0, contact = true, Ncur = 0, camInfo = null, dirtyB = true, dirtyC = true, sAmp = { S: 0, Q: 1, amax: 0, vmax: 0, ok: true };
  const gV = gate(30), gB = gate(5);
  const mech = () => pick(P.mech, ["fourbar", "slider", "cam"], "fourbar");
  const om = () => num(P.rpm, 60, 0, 1200) * TAU / 60;
  /* --- дөрвөн звенот: хаалттай шийд (Нортон), ачааллын шугам --- */
  function fbPos(t2) {
    const a = num(P.a, 40, 10, 300), b = num(P.b, 120, 10, 300), c = num(P.c, 90, 10, 300), d = num(P.d, 110, 10, 300), sg = P.conf === "cross" ? 1 : -1;
    const ct = Math.cos(t2), st = Math.sin(t2), K1 = d / a, K2 = d / c, K3 = (a * a - b * b + c * c + d * d) / (2 * a * c);
    const A = ct - K1 - K2 * ct + K3, B = -2 * st, C = K1 - (K2 + 1) * ct + K3, disc = B * B - 4 * A * C;
    if (disc < 0) { FB.ok = false; return FB; }
    const t4 = 2 * Math.atan2(-B + sg * Math.sqrt(disc), 2 * A), ax = a * ct, ay = a * st, bx = d + c * Math.cos(t4), by = c * Math.sin(t4), t3 = Math.atan2(by - ay, bx - ax);
    const cp = CPT[P.cp] || CPT.p1, u = cp[1] * b, v = cp[2] * b, c3 = Math.cos(t3), s3 = Math.sin(t3);
    FB.ok = true; FB.t3 = t3; FB.t4 = t4; FB.ax = ax; FB.ay = ay; FB.bx = bx; FB.by = by; FB.px = ax + u * c3 - v * s3; FB.py = ay + u * s3 + v * c3; return FB;
  }
  const muOf = (t3, t4) => { let m = Math.abs(t3 - t4) % TAU; if (m > Math.PI) m = TAU - m; return m > Math.PI / 2 ? Math.PI - m : m; };
  function grashof() {
    const L4 = [num(P.a, 40), num(P.b, 120), num(P.c, 90), num(P.d, 110)], so = L4.slice().sort((x, y) => x - y), s = so[0], l = so[3], pq = so[1] + so[2];
    const sh = L4.indexOf(s);
    if (Math.abs(s + l - pq) < 0.5) return "cp";
    if (s + l > pq) return "tr";
    return sh === 3 ? "dc" : sh === 0 ? "cr" : sh === 2 ? "cr" : "dr";   // хамгийн богино нь газар → хос мурий; оролт (эсвэл гаралт) → мурий-коромысло; холбогч → хос коромысло
  }
  function fbCycle() {
    let mn = 180, mx = 0, t4min = 1e9, t4max = -1e9, iMin = -1, iMax = -1;
    for (let i = 0; i <= 360; i++) {
      const t = i * D2R, r = fbPos(t); cyc.ok[i] = r.ok ? 1 : 0; if (!r.ok) continue;
      cyc.t4[i] = r.t4; cyc.px[i] = r.px; cyc.py[i] = r.py; const m = muOf(r.t3, r.t4) * R2D; cyc.mu[i] = m; mn = Math.min(mn, m); mx = Math.max(mx, m);
      let t4 = r.t4; while (t4 < 0) t4 += TAU; if (t4 < t4min) { t4min = t4; iMin = i; } if (t4 > t4max) { t4max = t4; iMax = i; }
    }
    muMin = mn; muMax = mx; cls = grashof();
    // хурдан буцалтын харьцаа: коромыслын хоёр хязгаарын хоорондох оролтын өнцөг
    Q = 1; if (cls === "cr" && iMin >= 0 && iMax >= 0 && Math.abs(num(P.a) - Math.min(num(P.a), num(P.b), num(P.c), num(P.d))) < 1e-9) { const fw = ((iMax - iMin) % 360 + 360) % 360; Q = Math.max(fw, 360 - fw) / Math.max(1, Math.min(fw, 360 - fw)); }
    sAmp.swing = (t4max - t4min) * R2D;
    const pa = curve.geometry.attributes.position.array;
    for (let i = 0; i < 360; i++) {
      const j = i + 1, ok = cyc.ok[i] && cyc.ok[j], x0 = O2x + cyc.px[i] * SL, y0 = O2y + cyc.py[i] * SL;
      pa[i * 6] = x0; pa[i * 6 + 1] = y0; pa[i * 6 + 2] = 0.52; pa[i * 6 + 3] = ok ? O2x + cyc.px[j] * SL : x0; pa[i * 6 + 4] = ok ? O2y + cyc.py[j] * SL : y0; pa[i * 6 + 5] = 0.52;
    }
    curve.geometry.attributes.position.needsUpdate = true; curve.geometry.computeBoundingSphere();
    // гаралтын хурд, холбогч цэгийн хурдатгал (тоон дифференциал, ω₂ = 1)
    for (let i = 0; i <= 360; i++) { const im = (i + 359) % 360, ip = (i + 1) % 360; if (!cyc.ok[i] || !cyc.ok[im] || !cyc.ok[ip]) { cyc.v[i] = NaN; cyc.a[i] = NaN; continue; } let dv = cyc.t4[ip] - cyc.t4[im]; dv -= TAU * Math.round(dv / TAU); cyc.v[i] = dv / (2 * D2R); const ax = (cyc.px[ip] - 2 * cyc.px[i] + cyc.px[im]) / (D2R * D2R), ay = (cyc.py[ip] - 2 * cyc.py[i] + cyc.py[im]) / (D2R * D2R); cyc.a[i] = Math.hypot(ax, ay); }
  }
  /* --- мурий-гулсуур --- */
  function scPos(t, o) { const a = num(P.a, 40, 10, 300), b = num(P.b, 120, 10, 300), e = num(P.e, 0, 0, 80), q = b * b - (a * Math.sin(t) - e) ** 2; if (q < 0) return false; o[0] = a * Math.cos(t) + Math.sqrt(q); o[1] = Math.atan2(e - a * Math.sin(t), o[0] - a * Math.cos(t)); return true; }
  const so = [0, 0], so2 = [0, 0];
  function scCycle() {
    const a = num(P.a, 40), b = num(P.b, 120), e = num(P.e, 0); sAmp.ok = b > a + e + 0.5;
    sAmp.S = sAmp.ok ? Math.sqrt((b + a) ** 2 - e * e) - Math.sqrt((b - a) ** 2 - e * e) : NaN;
    const al = sAmp.ok ? Math.asin(e / (b - a)) - Math.asin(e / (b + a)) : 0; sAmp.Q = (Math.PI + al) / (Math.PI - al); sAmp.al = al * R2D;
    let am = 0, vm = 0, mn = 180;
    for (let i = 0; i <= 360; i++) { const t = i * D2R, h = 0.5 * D2R; if (!scPos(t - h, so) || !scPos(t + h, so2)) { cyc.ok[i] = 0; continue; } const xm = so[0], xp = so2[0]; scPos(t, so); cyc.ok[i] = 1; cyc.px[i] = so[0]; cyc.v[i] = (xp - xm) / (2 * h); cyc.a[i] = (xp - 2 * so[0] + xm) / (h * h); am = Math.max(am, Math.abs(cyc.a[i])); vm = Math.max(vm, Math.abs(cyc.v[i])); const m = 90 - Math.abs(so[1]) * R2D; cyc.mu[i] = m; mn = Math.min(mn, m); }
    sAmp.amax = am; sAmp.vmax = vm; muMin = mn;
  }
  /* --- кулачок --- */
  function camAt(t) {
    const h = num(P.h, 25, 5, 40), be = clamp(num(P.beta, 120, 60, 160), 60, 160) * D2R, law = pick(P.law, ["harm", "cyc", "345"], "cyc");
    let x = ((t % TAU) + TAU) % TAU;
    if (x < be) { camLaw(law, x / be, cl); CS.s = h * cl[0]; CS.v = h * cl[1] / be; CS.a = h * cl[2] / (be * be); }
    else if (x < be + DW) { CS.s = h; CS.v = 0; CS.a = 0; }
    else if (x < 2 * be + DW) { camLaw(law, (x - be - DW) / be, cl); CS.s = h * (1 - cl[0]); CS.v = -h * cl[1] / be; CS.a = -h * cl[2] / (be * be); }
    else { CS.s = 0; CS.v = 0; CS.a = 0; }
    return CS;
  }
  let camMesh = null;
  function camBuild() {
    const Rb = num(P.Rb, 40, 20, 50), roll = P.fol !== "flat", pts = [], g = { phi: 0, rmin: 1e9, conv: true, njump: Infinity, smax: 0 };
    let wmin = Infinity;
    for (let i = 0; i < 360; i++) {
      const t = i * D2R, c = camAt(t), ps = Math.PI / 2 - t, ux = Math.cos(ps), uy = Math.sin(ps), px = -uy, py = ux;
      let x, y;
      if (roll) { const rho = Rb + RF + c.s, rp = -c.v, n = Math.hypot(rho, rp), nx = (rho * ux - rp * px) / n, ny = (rho * uy - rp * py) / n; x = rho * ux - RF * nx; y = rho * uy - RF * ny;
        g.phi = Math.max(g.phi, Math.atan(Math.abs(c.v) / rho) * R2D); const den = rho * rho + 2 * rp * rp - rho * c.a; if (den > 0) g.rmin = Math.min(g.rmin, (rho * rho + rp * rp) ** 1.5 / den); }
      else { const hh = Rb + c.s; x = hh * ux + c.v * px; y = hh * uy + c.v * py; if (Rb + c.s + c.a <= 0) g.conv = false; g.rmin = Math.min(g.rmin, Rb + c.s + c.a); g.smax = Math.max(g.smax, Math.abs(c.v)); }
      pts.push(new T.Vector2(x * SCm, y * SCm));
      if (c.a < -1e-9) { const w = Math.sqrt((num(P.F0, 30) + KS * c.s + MF * G0) / (MF * -c.a * 1e-3)); wmin = Math.min(wmin, w); }
    }
    g.njump = wmin * 60 / TAU; camInfo = g;
    if (camMesh) { camG.remove(camMesh); camMesh.geometry.dispose(); }
    const geo = new T.ExtrudeGeometry(new T.Shape(pts), { depth: 0.24, bevelEnabled: false, curveSegments: 1 }); geo.translate(0, 0, 0.12);
    camMesh = new T.Mesh(geo, camM); camMesh.castShadow = true; camG.add(camMesh);
    X.tag(camMesh, `Диск кулачок: R_b = ${Rb} мм, h = ${num(P.h, 25)} мм, β = ${num(P.beta, 120)}°, хууль — ${({ harm: "гармоник", cyc: "циклоид", "345": "3-4-5 полином" })[P.law] || "циклоид"}`);
    plate.scale.x = Math.max(0.6, (2 * g.smax + 16) * SCm); roller.visible = roll; plate.visible = !roll;
  }
  /* ---------------- 3D ---------------- */
  X.add(X.rbox(15.2, 5.6, 0.2, 0.06, "#e2e8f0", { r: 0.6 }), 0, 0.4, -0.3);
  const [pcv, pcx] = canvas(512, 192); pcx.fillStyle = "#e5e7eb"; pcx.fillRect(0, 0, 512, 192); pcx.fillStyle = "#94a3b8"; for (let i = 8; i < 512; i += 16) for (let j = 8; j < 192; j += 16) { pcx.beginPath(); pcx.arc(i, j, 2.6, 0, TAU); pcx.fill(); }
  const ptex = ctex(pcv), panM = keep(new T.MeshStandardMaterial({ map: ptex, roughness: 0.8 })), pan = new T.Mesh(new T.PlaneGeometry(10.2, 5.4), panM); X.add(pan, -2.4, 3.1, -0.19);
  X.tag(pan, "Нүхтэй монтажны самбар: звенын урт, тулгуурын байрлалыг өөрчилж болно");
  const linkG = new T.BoxGeometry(1, 0.16, 0.07); linkG.translate(0.5, 0, 0);
  const pinG = new T.CylinderGeometry(0.07, 0.07, 0.3, 14); pinG.rotateX(Math.PI / 2);
  const mkLink = (c, z) => { const m = new T.Mesh(linkG, X.mat(c, { m: 0.3, r: 0.45 })); m.position.z = z; return m; };
  const mkPin = (g, c = "#111827") => { const m = new T.Mesh(pinG, X.mat(c, { m: 0.7, r: 0.3 })); g.add(m); return m; };
  // дөрвөн звенот
  const fbG = new T.Group(); X.g.add(fbG);
  const lA = mkLink("#dc2626", 0.12), lB = mkLink("#2563eb", 0.22), lC = mkLink("#16a34a", 0.12), lP1 = mkLink("#60a5fa", 0.3), lP2 = mkLink("#60a5fa", 0.3); fbG.add(lA, lB, lC, lP1, lP2);
  const pO2 = mkPin(fbG), pO4 = mkPin(fbG), pA = mkPin(fbG), pB = mkPin(fbG), pP = mkPin(fbG, "#f59e0b");
  const br1 = X.box(0.5, 0.5, 0.12, "#334155"), br2 = X.box(0.5, 0.5, 0.12, "#334155"); fbG.add(br1, br2);
  X.tag(lA, "Оролтын звено a (мотороор эргэнэ, ω₂)"); X.tag(lB, "Холбогч звено b (холбогч цэгтэй)"); X.tag(lC, "Гаралтын звено c (коромысло/мурий)"); X.tag(pP, "Холбогч цэг P — траекторыг шар шугамаар зурна");
  const curve = new T.LineSegments(new T.BufferGeometry(), keep(new T.LineBasicMaterial({ color: X.col("#f59e0b") })));
  curve.geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(360 * 6), 3)); curve.frustumCulled = false; fbG.add(curve);
  // мурий-гулсуур
  const scG = new T.Group(); X.g.add(scG);
  const sA = mkLink("#dc2626", 0.12), sB = mkLink("#2563eb", 0.22); scG.add(sA, sB);
  const sO = mkPin(scG), sPa = mkPin(scG), sPb = mkPin(scG); const sbr = X.box(0.5, 0.5, 0.12, "#334155"); scG.add(sbr);
  const rail = X.box(1, 0.1, 0.1, "#475569", { m: 0.6 }); scG.add(rail);
  const slider = X.rbox(0.7, 0.42, 0.34, 0.05, "#7c3aed", { m: 0.3, r: 0.4 }); scG.add(slider); X.tag(slider, "Гулсуур (масс 1.5 кг) — инерцийн хүч F = m·a");
  // кулачок
  const kG = new T.Group(); X.g.add(kG);
  const camG = new T.Group(); camG.position.set(OCx, OCy, 0); kG.add(camG);
  const camM = keep(own(X, "#94a3b8", { m: 0.8, r: 0.3 }));
  const shaft = X.cyl(0.12, 0.12, 0.6, "#111827", { m: 0.7 }); shaft.rotation.x = Math.PI / 2; shaft.position.set(OCx, OCy, 0.4); kG.add(shaft);
  const folG = new T.Group(); kG.add(folG);
  const rod = X.cyl(0.07, 0.07, 2.2, "#cbd5e1", { m: 0.85, r: 0.25 }); folG.add(rod);
  const roller = new T.Mesh(new T.CylinderGeometry(RF * SCm, RF * SCm, 0.2, 24), X.mat("#1f2937", { m: 0.6, r: 0.35 })); roller.rotation.x = Math.PI / 2; roller.position.z = 0.24; folG.add(roller);
  const plate = X.box(1, 0.06, 0.32, "#1f2937", { m: 0.6 }); plate.position.z = 0.24; folG.add(plate);
  const collar = X.cyl(0.2, 0.2, 0.08, "#475569", { m: 0.6 }); folG.add(collar);
  const guide = X.box(0.5, 0.5, 0.4, "#334155", { m: 0.4 }); X.add(guide, OCx, 5.4, 0.05); kG.add(guide);
  const springK = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(helixPts(0.16, 8, 0.04, 16)), 220, 0.018, 6, false), X.mat("#9ca3af", { m: 0.85, r: 0.28 })); kG.add(springK);
  X.tag(folG, "Түлхэгч (0.8 кг) ба буцаах пүрш (k = 2 Н/мм): контакт хүч N ≥ 0 байх ёстой");
  const bd = board(X, 4.8, 4.0, { y: 1.1, px: 1024 }); X.add(bd.g, 4.6, 0, -0.05); X.tag(bd.g, "Самбар: кинематик шинжилгээ, ангилал");
  const lbl = X.label("", [O2x + 1.1, O2y - 0.95, 0.6], { cls: "big" });   // механизмын доор — звенүүдийг халхлахгүй
  function vis() { const m = mech(); fbG.visible = m === "fourbar"; scG.visible = m === "slider"; kG.visible = m === "cam"; lbl.show(m === "fourbar"); }
  function rebuild() {
    const m = mech();
    if (m === "fourbar") { fbCycle(); if (!fbPos(th).ok) { for (let i = 0; i < 360; i++) if (cyc.ok[i]) { th = i * D2R; break; } } br1.position.set(O2x, O2y - 0.25, 0); br2.position.set(O2x + num(P.d, 110) * SL, O2y - 0.25, 0); pO2.position.set(O2x, O2y, 0.2); pO4.position.set(O2x + num(P.d, 110) * SL, O2y, 0.2); }
    else if (m === "slider") { scCycle(); let x0 = 1e9, x1 = -1e9; for (let i = 0; i <= 360; i++) if (cyc.ok[i]) { x0 = Math.min(x0, cyc.px[i]); x1 = Math.max(x1, cyc.px[i]); } if (x0 > x1) { x0 = 0; x1 = 100; }
      rail.scale.x = (x1 - x0) * SL + 1.2; rail.position.set(OSx + x0 * SL - 0.6, O2y + num(P.e, 0) * SL - 0.26, 0.05); sbr.position.set(OSx, O2y - 0.25, 0); sO.position.set(OSx, O2y, 0.2); }
    else { camBuild(); }
    vis(); setChart(); dirtyB = true;
  }
  function setChart() {
    const m = mech();
    if (m === "fourbar") { X.chartCfg({ x: "Оролтын өнцөг θ₂, °", y: "Өнцөг, °", type: "line", series: [{ n: "μ — дамжуулах өнцөг", c: "#e11d48" }, { n: "θ₄ — гаралт", c: "#16a34a" }], lines: [{ y: 40, n: "μ_min = 40°", c: "#f59e0b" }], xr: [0, 360] });
      const a = [], b = []; for (let i = 0; i <= 360; i += 2) { a.push(cyc.ok[i] ? [i, +cyc.mu[i].toFixed(2)] : [i, NaN]); let t4 = cyc.t4[i] * R2D; t4 = ((t4 % 360) + 360) % 360; b.push(cyc.ok[i] ? [i, +t4.toFixed(2)] : [i, NaN]); }
      X.plotSet(0, a.filter((p) => Number.isFinite(p[1]))); X.plotSet(1, b.filter((p) => Number.isFinite(p[1]))); }
    else if (m === "slider") { const w = om(), a = [], b = [], aa = num(P.a, 40), bb = num(P.b, 120); for (let i = 0; i <= 360; i += 3) { if (cyc.ok[i]) a.push([i, +(cyc.a[i] * w * w / 1000).toFixed(3)]); const t = i * D2R; b.push([i, +(-aa * w * w * (Math.cos(t) + aa / bb * Math.cos(2 * t)) / 1000).toFixed(3)]); }
      X.chartCfg({ x: "Муриййн өнцөг θ, °", y: "Гулсуурын хурдатгал a_B, м/с²", type: "line", series: [{ n: "Яг шийд (тоон)", c: "#7c3aed" }, { n: "Ойролцоо rω²(cosθ + λcos2θ)", c: "#94a3b8" }], lines: [], xr: [0, 360] }); X.plotSet(0, a); X.plotSet(1, num(P.e, 0) > 0 ? [] : b); }
    else { const w = om(), a = [], b = [], F0 = num(P.F0, 30, 0, 200); for (let i = 0; i <= 360; i += 2) { const c = camAt(i * D2R), Fs = F0 + KS * c.s + MF * G0; a.push([i, +(Fs + MF * c.a * w * w * 1e-3).toFixed(2)]); b.push([i, +Fs.toFixed(2)]); }
      X.chartCfg({ x: "Кулачокийн өнцөг θ, °", y: "Хүч, Н", type: "line", series: [{ n: "N — контакт хүч (ω-ээр)", c: "#2563eb" }, { n: "F_пүрш + mg", c: "#94a3b8" }], lines: [{ y: 0, n: "N = 0 → салалт", c: "#e11d48" }], xr: [0, 360] }); X.plotSet(0, a); X.plotSet(1, b); }
  }
  const setLink = (m, x0, y0, x1, y1) => { m.position.x = x0; m.position.y = y0; m.scale.x = Math.max(0.01, Math.hypot(x1 - x0, y1 - y0)); m.rotation.z = Math.atan2(y1 - y0, x1 - x0); };
  function pose() {
    const m = mech();
    if (m === "fourbar") { const r = fbPos(th); if (!r.ok) return; const ax = O2x + r.ax * SL, ay = O2y + r.ay * SL, bx = O2x + r.bx * SL, by = O2y + r.by * SL, px = O2x + r.px * SL, py = O2y + r.py * SL, dx = O2x + num(P.d, 110) * SL;
      setLink(lA, O2x, O2y, ax, ay); setLink(lB, ax, ay, bx, by); setLink(lC, dx, O2y, bx, by); setLink(lP1, ax, ay, px, py); setLink(lP2, bx, by, px, py);
      const cp = CPT[P.cp] || CPT.p1, tri = Math.abs(cp[2]) > 1e-6 || cp[1] > 1; lP1.visible = lP2.visible = tri;
      pA.position.set(ax, ay, 0.2); pB.position.set(bx, by, 0.2); pP.position.set(px, py, 0.35); }
    else if (m === "slider") { if (!scPos(th, so)) return; const ax = OSx + num(P.a, 40) * Math.cos(th) * SL, ay = O2y + num(P.a, 40) * Math.sin(th) * SL, bx = OSx + so[0] * SL, by = O2y + num(P.e, 0) * SL;
      setLink(sA, OSx, O2y, ax, ay); setLink(sB, ax, ay, bx, by); sPa.position.set(ax, ay, 0.2); sPb.position.set(bx, by, 0.3); slider.position.set(bx, by - 0.21, 0.02); }
    else { const Rb = num(P.Rb, 40, 20, 50), roll = P.fol !== "flat", yb = OCy + (Rb + (roll ? RF : 0) + cy) * SCm;
      camG.rotation.z = th; folG.position.set(OCx, yb, 0); roller.position.y = 0; plate.position.y = 0; rod.position.y = 0; collar.position.y = 0.6;
      const gy = 5.4, top = yb + 0.68; springK.position.set(OCx, top, 0); springK.scale.y = Math.max(0.05, gy - top); }
  }
  // кулачок: түлхэгчийн контакттай динамик (пүрш + жин), салалт ба цохилт
  function camDyn(dt) {
    const w = on ? om() : 0, F0 = num(P.F0, 30, 0, 200), n = clamp(Math.ceil(dt / 2e-4), 1, 300), hs = dt / n; let jumped = false;
    for (let i = 0; i < n; i++) {
      th += dir * w * hs; const c = camAt(th), sv = c.v * w, sa = c.a * w * w;
      if (contact) { cy = c.s; cv = sv; Ncur = F0 + KS * cy + MF * G0 + MF * sa * 1e-3; if (Ncur < 0) { contact = false; jumped = true; } }
      else { const acc = -(F0 + KS * cy + MF * G0) / MF * 1e3; cv += acc * hs; cy += cv * hs; Ncur = 0; gapMax = Math.max(gapMax, cy - c.s);
        if (cy <= c.s) { if (cv - sv < -30) bounces++; cy = c.s; cv = sv; contact = true; } }
    }
    if (jumped && !jumpRpm && on) { jumpRpm = num(P.rpm, 0); X.note(`Түлхэгч кулачокоос салав (${jumpRpm} эрг/мин): инерцийн хүч > пүршний хүч`, true); X.step(4); if (sweep) { sweep = false; X.act("sweep", { on: false }); } }
    th = ((th % TAU) + TAU) % TAU;
  }
  function drawBoard() {
    const m = mech(), w = om();
    bd.scr.set((c, W, H) => {
      if (m === "fourbar") {
        const L4 = [["a", num(P.a)], ["b", num(P.b)], ["c", num(P.c)], ["d", num(P.d)]], so_ = L4.slice().sort((x, y) => x[1] - y[1]), s = so_[0][1], l = so_[3][1], pq = so_[1][1] + so_[2][1];
        txt(c, "Дөрвөн звенот: Грасгофын нөхцөл", 18, 28, { f: F(26, 800) });
        txt(c, `s + l = ${so_[0][0]} + ${so_[3][0]} = ${s + l} мм`, 18, 74, { f: FM(23, 700) });
        txt(c, `p + q = ${so_[1][0]} + ${so_[2][0]} = ${pq} мм`, 18, 110, { f: FM(23, 700) });
        txt(c, s + l < pq ? "s + l < p + q → Грасгоф (бүтэн эргэх звенотой)" : s + l > pq ? "s + l > p + q → Грасгоф биш (бүтэн эргэхгүй)" : "s + l = p + q → өөрчлөгдөх цэг", 18, 148, { f: F(21, 800), c: s + l <= pq ? "#15803d" : "#b91c1c" });
        const rows = [["Хамгийн богино", so_[0][0]], ["Дамжуулах өнцөг μ", `${nf(muMin, 1)}° … ${nf(muMax, 1)}°`], ["Коромыслын далайц", Number.isFinite(sAmp.swing) ? nf(sAmp.swing, 1) + "°" : "—"], ["Хурдан буцалт Q", nf(Q, 3)]];
        rows.forEach(([a, b], i) => { txt(c, a, 18, 196 + i * 34, { f: F(20, 600), c: "#475569", mw: 300 }); txt(c, b, 330, 196 + i * 34, { f: FM(21, 800) }); });
        const vp = [], ap = []; for (let i = 0; i <= 360; i += 3) { vp.push([i, cyc.v[i]]); ap.push([i, cyc.a[i] * w * w / 1e3]); }
        gplot(c, 6, 340, W / 2 - 10, H - 344, [{ pts: vp, c: "#16a34a", w: 3 }], { xr: [0, 360], xl: "θ₂, °", yl: "ω₄/ω₂", fs: 17, lines: [{ x: th * R2D, c: "#e11d48" }] });
        gplot(c, W / 2, 340, W / 2 - 6, H - 344, [{ pts: ap, c: "#f59e0b", w: 3 }], { xr: [0, 360], xl: "θ₂, °", yl: "a_P, м/с²", fs: 17, lines: [{ x: th * R2D, c: "#e11d48" }] });
      } else if (m === "slider") {
        txt(c, "Мурий-гулсуур: кинематик", 18, 28, { f: F(26, 800) });
        const rows = [["λ = a/b", nf(num(P.a) / num(P.b), 3)], ["Ход S", sAmp.ok ? nf(sAmp.S, 1) + " мм" : "угсрагдахгүй (b ≤ a + e)"], ["Хурдан буцалт Q", nf(sAmp.Q, 3) + (num(P.e) > 0 ? ` (α = ${nf(sAmp.al, 2)}°)` : "")], ["v_max", nf(sAmp.vmax * w / 1000, 3) + " м/с"], ["a_max", nf(sAmp.amax * w * w / 1000, 1) + " м/с²"], ["F_ин,max = m·a", nf(1.5 * sAmp.amax * w * w / 1000, 1) + " Н"], ["μ_min", nf(muMin, 1) + "°"]];
        rows.forEach(([a, b], i) => { txt(c, a, 18, 76 + i * 36, { f: F(20, 600), c: "#475569", mw: 270 }); txt(c, b, 300, 76 + i * 36, { f: FM(21, 800) }); });
        const xp = [], vp = []; for (let i = 0; i <= 360; i += 3) if (cyc.ok[i]) { xp.push([i, cyc.px[i]]); vp.push([i, cyc.v[i] * w / 1000]); }
        gplot(c, 6, 340, W / 2 - 10, H - 344, [{ pts: xp, c: "#7c3aed", w: 3 }], { xr: [0, 360], xl: "θ, °", yl: "x_B, мм", fs: 17, lines: [{ x: th * R2D, c: "#e11d48" }] });
        gplot(c, W / 2, 340, W / 2 - 6, H - 344, [{ pts: vp, c: "#0891b2", w: 3 }], { xr: [0, 360], xl: "θ, °", yl: "v_B, м/с", fs: 17, lines: [{ x: th * R2D, c: "#e11d48" }] });
      } else {
        const g = camInfo || {}, roll = P.fol !== "flat";
        txt(c, "Кулачок: S-V-A диаграмм, салалт", 18, 28, { f: F(26, 800) });
        const rows = [[roll ? "Даралтын өнцөг φ_max" : "Даралтын өнцөг", roll ? nf(g.phi, 1) + "°" + (g.phi > 30 ? " ✗ (> 30°)" : " ✓") : "0° (хавтгай)"], [roll ? "Профилийн ρ_min (pitch)" : "R_b + s + s″ (min)", nf(g.rmin, 1) + " мм" + (roll ? (g.rmin < RF ? " ✗ < r_р" : " ✓") : (g.conv ? " ✓" : " ✗ орой үүснэ"))], ["Салах хурд n_салах", Number.isFinite(g.njump) ? nf(g.njump, 0) + " эрг/мин" : "∞"], ["Илэрсэн салалт", jumpRpm ? jumpRpm + " эрг/мин" : "—"], ["Цохилт / их зай", `${bounces} / ${nf(gapMax, 2)} мм`]];
        rows.forEach(([a, b], i) => { txt(c, a, 18, 76 + i * 36, { f: F(20, 600), c: "#475569", mw: 350 }); txt(c, b, 380, 76 + i * 36, { f: FM(21, 800) }); });
        const sp = [], vp = [], ap = []; for (let i = 0; i <= 360; i += 3) { const k = camAt(i * D2R); sp.push([i, k.s]); vp.push([i, k.v]); ap.push([i, k.a]); }
        const hh = (H - 270) / 3; [[sp, "s, мм", "#2563eb"], [vp, "s′, мм/рад", "#16a34a"], [ap, "s″, мм/рад²", "#e11d48"]].forEach(([pts, yl, col], i) => gplot(c, 6, 262 + i * hh, W - 12, hh, [{ pts, c: col, w: 3 }], { xr: [0, 360], yl, fs: 16, b: i === 2 ? 40 : 10, xl: i === 2 ? "θ, °" : "", lines: [{ x: (((th * R2D) % 360) + 360) % 360, c: "#94a3b8" }] }));
      }
    });
  }
  function record() {
    const m = mech(), w = om(), i = ((Math.round(th * R2D) % 360) + 360) % 360; let row;   // урвуу эргэлтэд th < 0 байж болно — индексийг 0…359-д
    if (m === "fourbar") { const r = fbPos(th); if (!r.ok) return; row = ["4-звено", +(th * R2D).toFixed(1), +(((r.t4 * R2D) % 360 + 360) % 360).toFixed(2), +(fin(cyc.v[i]) * w).toFixed(3), +(muOf(r.t3, r.t4) * R2D).toFixed(2), `P(${nf(r.px, 1)}; ${nf(r.py, 1)})`]; }
    else if (m === "slider") { if (!scPos(th, so)) return; row = ["гулсуур", +(th * R2D).toFixed(1), +so[0].toFixed(2), +(fin(cyc.v[i]) * w / 1000).toFixed(4), +(90 - Math.abs(so[1]) * R2D).toFixed(2), `a = ${nf(cyc.a[i] * w * w / 1000, 2)} м/с²`]; }
    else { const k = camAt(th), roll = P.fol !== "flat", phi = roll ? Math.atan(Math.abs(k.v) / (num(P.Rb, 40) + RF + k.s)) * R2D : 0; row = ["кулачок", +(th * R2D).toFixed(1), +cy.toFixed(3), +(k.v * w / 1000).toFixed(4), +phi.toFixed(2), `N = ${nf(Ncur, 1)} Н, ${num(P.rpm)} эрг/мин`]; }
    recL.push({ key: m, t: row[1] }); if (recL.length > 120) recL.shift(); X.row(row); X.step(1);
  }
  function evaluate() {
    const m = mech(), n = recL.filter((q) => q.key === m).length; let sc = 100; const bad = [];
    if (n < 4) { sc -= 20; bad.push("бүртгэсэн байрлал цөөн (≥ 4)"); }
    if (m === "fourbar") {
      const pr = P.pred; if (pr === "none") { sc -= 20; bad.push("Грасгофын ангиллыг урьдчилан таамаглаагүй"); } else if (pr !== cls) { sc -= 30; bad.push(`ангиллын таамаг буруу (зөв: ${GRA[cls]})`); }
      if (muMin < 40) { sc -= 10; bad.push(`μ_min = ${nf(muMin, 1)}° < 40° — хүч дамжуулалт муу (түгжрэх эрсдэл)`); }
      X.result(`<b>Дөрвөн звенот:</b> ангилал — <b>${GRA[cls]}</b>; дамжуулах өнцөг ${nf(muMin, 1)}°…${nf(muMax, 1)}°; ${cls === "cr" ? `коромыслын далайц ${nf(sAmp.swing, 1)}°, хурдан буцалтын харьцаа Q = ${nf(Q, 3)}` : "оролт бүтэн эргэхгүй эсвэл гаралт мурий"}. Грасгоф: s + l ≤ p + q үед хамгийн богино звено бүтэн эргэнэ; аль звено газар болохоос ангилал хамаарна (инверс). ` + (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${clamp(sc, 0, 100)}/100.</b>`);
    } else if (m === "slider") {
      if (!sAmp.ok) { sc -= 30; bad.push("b ≤ a + e — механизм угсрагдахгүй"); } if (muMin < 45) { sc -= 10; bad.push(`μ_min = ${nf(muMin, 1)}° бага (λ хэт их)`); }
      const w = om();
      X.result(`<b>Мурий-гулсуур:</b> ход S = ${nf(sAmp.S, 1)} мм (e = 0 үед 2a), хурдан буцалт Q = ${nf(sAmp.Q, 3)}, ${num(P.rpm)} эрг/мин-д a<sub>max</sub> = ${nf(sAmp.amax * w * w / 1000, 1)} м/с² → гулсуурын инерцийн хүч ${nf(1.5 * sAmp.amax * w * w / 1000, 0)} Н (ω²-тэй пропорциональ). a ≈ rω²(cos θ + λ cos 2θ) ойролцоо томьёо λ = a/b бага үед яг шийдтэй давхцана. ` + (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${clamp(sc, 0, 100)}/100.</b>`);
    } else {
      const g = camInfo || {}, roll = P.fol !== "flat";
      if (!jumpRpm) { sc -= 25; bad.push("салалтын хурдыг туршилтаар олоогүй («Хурд шүүрдэх»)"); }
      else { const e = Math.abs(jumpRpm - g.njump) / g.njump * 100; if (e > 8) { sc -= Math.min(20, e); bad.push(`илэрсэн салалт онолоос ${nf(e, 0)} % зөрүүтэй (шүүрдэлтийг удаан хий)`); } }
      if (roll && g.phi > 30) { sc -= 10; bad.push(`φ_max = ${nf(g.phi, 1)}° > 30° — R_b-г ихэсгэ`); }
      if (roll ? g.rmin < RF : !g.conv) { sc -= 15; bad.push("профиль огтлогдоно (undercut/орой) — R_b-г ихэсгэ"); }
      X.result(`<b>Кулачок (${({ harm: "гармоник", cyc: "циклоид", "345": "3-4-5" })[P.law] || ""}, ${roll ? "булт" : "хавтгай"} түлхэгч):</b> онолын салах хурд n = (60/2π)·√(min[(F₀ + k·s + mg)/(m·|s″|)]) = <b>${nf(g.njump, 0)} эрг/мин</b>; туршилтаар ${jumpRpm ? jumpRpm + " эрг/мин" : "—"}. Гармоник хуульд s″ үсрэлттэй (хязгааргүй jerk) тул чичиргээ их; циклоид ба 3-4-5 нь хурдатгалын үсрэлтгүй. Салалтаас сэргийлэх: F₀ эсвэл k-г өсгөх, β-г уртасгах, түлхэгчийн массыг багасгах. ` + (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${clamp(sc, 0, 100)}/100.</b>`);
    }
    X.step(5);
  }
  const I = {
    title: "Механизмын кинематик: дөрвөн звенот, мурий-гулсуур, кулачок",
    goal: "Звенын урт солигддог <b>дөрвөн звенот</b> механизмын <b>Грасгофын</b> ангиллыг урьдчилан таамаглаж шалгах, холбогч цэгийн траектор, гаралтын өнцөг, <b>дамжуулах өнцөг</b>, хурдан буцалтыг тодорхойлох; <b>мурий-гулсуурын</b> ход, хурд, хурдатгал, инерцийн хүчийг тооцох; <b>кулачокийн</b> хөдөлгөөний хуулиудыг харьцуулж даралтын өнцөг, профилийн муруйлтыг шалгаад хурдыг нэмж <b>түлхэгч салах</b> хурдыг олох.",
    kit: ["Нүхтэй монтажны самбар, урт солигддог звенонууд (20–300 мм), тулгуур, тээрэм холхивч", "Энкодертэй DC мотор 0–1200 эрг/мин", "Мурий-гулсуурын хос (гулсуур 1.5 кг, чиглүүлэгч)", "Диск кулачокууд (гармоник, циклоид, 3-4-5), булт ба хавтгай түлхэгч, буцаах пүрш 2 Н/мм", "Тахометр/стробоскоп, ажиглалтын хуудас"],
    theory: "<p><b>Грасгоф:</b> s + l ≤ p + q бол хамгийн богино звено s нь бүтэн эргэнэ: s нь газрын хөрш (оролт) → мурий-коромысло; s газар → хос мурий; s холбогч → хос коромысло; тэнцвэл өөрчлөгдөх цэг; s + l > p + q → гурвалсан коромысло. <b>Байрлалын шийд (Нортон):</b> K₁ = d/a, K₂ = d/c, K₃ = (a² − b² + c² + d²)/(2ac); A = cosθ₂ − K₁ − K₂cosθ₂ + K₃, B = −2sinθ₂, C = K₁ − (K₂ + 1)cosθ₂ + K₃; θ₄ = 2·atan2(−B ∓ √(B² − 4AC), 2A) (нээлттэй/хөндлөн). <b>Дамжуулах өнцөг</b> μ = |θ₃ − θ₄| (хурц), μ<sub>min</sub> ≥ 40° зөвлөмж.</p>" +
      "<p><b>Мурий-гулсуур:</b> x = a cosθ + √(b² − (a sinθ − e)²); e = 0 үед a ≈ −aω²(cosθ + λcos2θ), λ = a/b; ход S = √((b + a)² − e²) − √((b − a)² − e²); хурдан буцалт Q = (180° + α)/(180° − α), α = asin(e/(b − a)) − asin(e/(b + a)).</p>" +
      "<p><b>Кулачок:</b> өргөлт h, өнцөг β (x = θ/β): гармоник s = h/2(1 − cosπx); циклоид s = h(x − sin2πx/2π); 3-4-5 s = h(10x³ − 15x⁴ + 6x⁵). Булт түлхэгч: tanφ = s′/(R<sub>b</sub> + r<sub>р</sub> + s), φ<sub>max</sub> ≤ 30°; pitch муруйн муруйлтын радиус ρ > r<sub>р</sub> (огтлолгүй). Хавтгай түлхэгч: R<sub>b</sub> + s + s″ > 0. <b>Салалт:</b> N = F₀ + k·s + mg + m·s″ω² ≥ 0 ⇒ ω<sub>салах</sub> = √(min (F₀ + ks + mg)/(m|s″|)).</p>",
    safety: "Мотор асаахаас өмнө звенонуудын тээрмийг шалгаж, эргэх мужид гар, үзэг, хувцас оруулахгүй; звенын уртыг зөвхөн мотор зогссон үед солино; өндөр хурдад түлхэгч салж цохилт өгөх тул хамгаалалтын хаалтыг хаана; стробоскопоор харахад хөдөлгөөнгүй мэт харагдах хэсэгт хүрэхгүй.",
    steps: ["Звенын уртыг тохируулж Грасгофын ангиллыг таамаглана", "Механизмыг эргүүлж байрлал, гаралт, μ-г бүртгэнэ", "Холбогч цэг ба угсрах хэлбэрийг солиж траекторыг харьцуулна", "Мурий-гулсуурын ход, хурдатгал, инерцийн хүчийг тодорхойлно", "Кулачокийн хурдыг нэмж түлхэгч салах хурдыг олно", "Онолтой тулгаж дүгнэнэ"],
    params: [
      { k: "mech", n: "Механизм", opts: [["fourbar", "Дөрвөн звенот"], ["slider", "Мурий-гулсуур"], ["cam", "Кулачок"]], v: "fourbar" },
      { k: "a", n: "a — оролт (мурий)", u: "мм", min: 20, max: 120, step: 5, v: 40 },
      { k: "b", n: "b — холбогч (шатун)", u: "мм", min: 40, max: 250, step: 5, v: 120 },
      { k: "c", n: "c — гаралт (коромысло)", u: "мм", min: 30, max: 200, step: 5, v: 90 },
      { k: "d", n: "d — газар (тулгуур хооронд)", u: "мм", min: 40, max: 250, step: 5, v: 110 },
      { k: "conf", n: "Угсрах хэлбэр", opts: [["open", "Нээлттэй"], ["cross", "Хөндлөн"]], v: "open" },
      { k: "cp", n: "Холбогч цэг", opts: Object.entries(CPT).map(([k, v]) => [k, v[0]]), v: "p2" },
      { k: "pred", n: "Грасгофын таамаг", opts: Object.entries(GRA).map(([k, v]) => [k, v]), v: "none" },
      { k: "e", n: "Гулсуурын оффсет e", u: "мм", min: 0, max: 60, step: 5, v: 0 },
      { k: "law", n: "Кулачокийн хууль", opts: [["harm", "Гармоник"], ["cyc", "Циклоид"], ["345", "3-4-5 полином"]], v: "cyc" },
      { k: "fol", n: "Түлхэгч", opts: [["roll", "Булт (r = 10 мм)"], ["flat", "Хавтгай"]], v: "roll" },
      { k: "h", n: "Өргөлт h", u: "мм", min: 5, max: 35, step: 1, v: 25 },
      { k: "beta", n: "Өргөлтийн өнцөг β", u: "°", min: 60, max: 160, step: 5, v: 120 },
      { k: "Rb", n: "Суурь тойрог R_b", u: "мм", min: 20, max: 50, step: 1, v: 40 },
      { k: "F0", n: "Пүршний урьдчилсан хүч F₀", u: "Н", min: 5, max: 120, step: 5, v: 30 },
      { k: "rpm", n: "Хурд n", u: "эрг/мин", min: 0, max: 1200, step: 10, v: 60 },
    ],
    actions: [{ k: "run", n: "Мотор асаах/унтраах", icon: "play" }, { k: "stepf", n: "Алхам +10°", icon: "play" }, { k: "sweep", n: "Хурд шүүрдэх (кулачок)", icon: "bolt" }, { k: "rec", n: "Байрлал бүртгэх", icon: "rec", pri: true }, { k: "eval", n: "Шалгаж дүгнэх", icon: "board" }, { k: "clr", n: "Бүртгэл цэвэрлэх", icon: "reset" }],
    chart: { x: "Оролтын өнцөг θ₂, °", y: "Өнцөг, °", type: "line", series: [{ n: "μ — дамжуулах өнцөг", c: "#e11d48" }, { n: "θ₄ — гаралт", c: "#16a34a" }] },
    cols: ["Механизм", "θ, °", "Гаралт (θ₄° / x мм / s мм)", "ω₄ рад/с · v м/с", "μ / φ, °", "Нэмэлт"],
    // самбар (x 2.2…7.0) ба монтажны самбар (x −7.5…2.7): aspect ≥ 1.42-д 14.7 дм-ээс, нарийн дэлгэцэд холдож бүтэн багтана
    view: fitV(X, [-0.6, 4.8, 14.6], [-0.4, 3.0, 0], 1.42),
    reset() { th = 0; dir = 1; on = false; recL = []; jumpRpm = 0; bounces = 0; gapMax = 0; sweep = false; sweepOwn = false; sweepT = 0; dirtyB = dirtyC = true; cy = 0; cv = 0; contact = true; Ncur = 0; rebuild(); pose(); X.result(null); X.act("run", { on: false }); X.act("sweep", { on: false }); },
    onParam(k) {
      if (k === "rpm") { if (mech() !== "fourbar") setChart(); dirtyB = true; return; }
      if (k === "pred") return;
      if (["law", "fol", "h", "beta", "Rb", "F0"].includes(k)) { jumpRpm = 0; bounces = 0; gapMax = 0; }
      rebuild(); pose(); if (k === "mech") X.step(0);
    },
    onAction(k) {
      if (k === "run") { on = !on; X.act("run", { on }); if (on) X.step(1); }
      else if (k === "stepf") { if (mech() === "cam") { th += 10 * D2R; camDyn(0); } else { const t = th + dir * 10 * D2R; if ((mech() === "fourbar" ? fbPos(t).ok : scPos(t, so))) th = ((t % TAU) + TAU) % TAU; else { dir = -dir; X.note("Хязгаарын (үхэл) байрлал — оролт эргэж буцна"); } } pose(); dirtyB = true; }
      else if (k === "sweep") { if (mech() !== "cam") return X.note("«Кулачок» механизмыг сонгоно уу", true); sweep = !sweep; sweepOwn = sweep; X.act("sweep", { on: sweep }); if (sweep) { jumpRpm = 0; bounces = 0; gapMax = 0; on = true; X.act("run", { on: true }); if (num(P.rpm, 0) > 200) X.setParam("rpm", 100); setChart(); } }
      else if (k === "rec") record();
      else if (k === "eval") evaluate();
      else if (k === "clr") { recL = []; X.clearRows(); X.result(null); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05); const m = mech();
      // шүүрдэлтийн rpm-ийг зөвхөн эхлүүлсэн тал (удирдагч) өсгөнө; дагагчид rpm параметрээр ирнэ
      if (sweep && sweepOwn) { sweepT += dt; if (sweepT > 0.6) { sweepT = 0; const r = num(P.rpm, 0) + 10; if (r > 1200) { sweep = false; X.act("sweep", { on: false }); X.note("1200 эрг/мин хүртэл салалт илэрсэнгүй"); } else { X.setParam("rpm", r); setChart(); } } }
      if (m === "cam") camDyn(dt);
      else if (on) { const t = th + dir * om() * dt; if (m === "fourbar" ? fbPos(t).ok : scPos(t, so)) th = ((t % TAU) + TAU) % TAU; else dir = -dir; }
      if (!gV(dt)) return;
      pose();
      if (gB(dt) && (on || dirtyB)) { dirtyB = false; drawBoard(); setL(lbl, m === "fourbar" ? `θ₂ = ${nf(th * R2D, 0)}° · ${GRA[cls]}` : `θ = ${nf(th * R2D, 0)}°`); }
    },
    read() {
      const m = mech();
      if (m === "fourbar") { const r = fbPos(th); return [["Ангилал", GRA[cls], ""], ["θ₂", nf(th * R2D, 1), "°"], ["θ₄", r.ok ? nf((((r.t4 * R2D) % 360) + 360) % 360, 1) : "—", "°"], ["μ", r.ok ? nf(muOf(r.t3, r.t4) * R2D, 1) : "—", "°"], ["μ_min", nf(muMin, 1), "°"]]; }
      if (m === "slider") return [["θ", nf(th * R2D, 1), "°"], ["Ход S", nf(sAmp.S, 1), "мм"], ["Q", nf(sAmp.Q, 3), ""], ["a_max", nf(sAmp.amax * om() ** 2 / 1000, 1), "м/с²"]];
      return [["θ", nf(th * R2D, 1), "°"], ["Түлхэгч s", nf(cy, 2), "мм"], ["Контакт хүч N", nf(Ncur, 1), "Н"], ["Онолын n_салах", nf(camInfo?.njump, 0), "эрг/мин"], ["Илэрсэн салалт", jumpRpm ? String(jumpRpm) : "—", "эрг/мин"]];
    },
    busy: () => (on && num(P.rpm, 0) > 0) || sweep,
    snap: () => ({ th, dir, on, jumpRpm, bounces, sweep, recL: recL.slice(-60) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const thR = ((num(s.th, 0, -1e4, 1e4) % TAU) + TAU) % TAU, on2 = !!s.on, sw2 = !!s.sweep;
      // ажиллаж байхад дагагч локал эргэлтээ үргэлжлүүлнэ: зөвхөн их зөрүүтэй (> 0.5 рад) үед өнцгийг тааруулна — кулачокийн
      // түлхэгчийн салалт/цохилтын анимейшн 1.2 с тутам тасрахгүй
      let dth = Math.abs(thR - th) % TAU; if (dth > Math.PI) dth = TAU - dth;
      const jump = !on2 || !on || dth > 0.5; if (jump) th = thR;
      dir = num(s.dir, 1) < 0 ? -1 : 1; on = on2; jumpRpm = num(s.jumpRpm, 0, 0, 1200); bounces = clamp(num(s.bounces, 0, 0, 1e6) | 0, 0, 1e6);
      if (sw2 !== sweep) { sweep = sw2; sweepOwn = false; } else if (!sweep) sweepOwn = false;
      recL = Array.isArray(s.recL) ? s.recL.slice(-60).filter((q) => q && typeof q === "object").map((q) => ({ key: pick(q.key, ["fourbar", "slider", "cam"], "fourbar"), t: num(q.t, 0, -1e4, 1e4) })) : [];
      if (mech() === "cam" && jump) { const c = camAt(th); if (!on || cy < c.s) { cy = c.s; cv = 0; contact = true; } }
      X.act("run", { on }); X.act("sweep", { on: sweep }); pose(); dirtyB = true;
    },
    dispose() { linkG.dispose(); pinG.dispose(); ptex.dispose(); panM.dispose(); curve.material.dispose(); curve.geometry.dispose(); camM.dispose(); camMesh?.geometry.dispose(); springK.geometry.dispose(); },
  };
  return I;
};

/* ======================= vibr — 1 чөлөөний зэрэгтэй стенд: унтралт, албадмал хэлбэлзэл, TR, динамик шингээгч ======================= */
const VK = { k10: ["2 × 5 кН/м (зөөлөн)", 10e3], k20: ["2 × 10 кН/м (дунд)", 20e3], k40: ["2 × 20 кН/м (хатуу)", 40e3] };
const VEI = 3 * 206e3 * (30 * 2 ** 3 / 12) * 1e-6;   // шингээгчийн хавтгай пүрш 30 × 2 мм: 3EI, Н·м² (E·I Н·мм² → ×1e-6; k_a = 3EI/L³ ≈ 2 кН/м L = 184 мм-т)

M.vibr = (X) => {
  const P = X.p, XR = -2.8, YB = 0.45, Y0 = 2.6, MAGV = 5;   // хэв гажилт ×5 томруулсан (1 мм = 0.05 дм)
  let seed = newSeed(), RN = rng(seed), kT = 20e3, cX = 6;
  let x1 = 0, v1 = 0, x2 = 0, v2 = 0, psi = 0, W = 0, Wt = 0, on = false, sweep = false, Sxs = 0, Sxc = 0, Sfs = 0, Sfc = 0, Sta = 0, nRev = 0, Xa = 0, Ph = 0, TRa = 0, Fa = 0, lockOk = false;
  let decay = 0, decR = false, dT = 0, dCnt = 0, pk = [], dPrev = 0, dPrev2 = 0, dRes = null, swp = [], pts = [], showTh = false, dirtyC = true, dirtyB = true, sT = 0, stl = 0;
  const NS = 600, tr = new Float32Array(NS), trF = new Float32Array(NS); let trI = 0, trAcc = 0;
  const A4 = new Float64Array(2), gV = gate(30), gB = gate(8), m4 = new T.Matrix4();
  const mM = () => num(P.m, 12, 4, 40), kN = () => (VK[P.k] || VK.k20)[1], cN = () => num(P.c, 40, 0, 400), me = () => num(P.me, 1, 0.1, 5) * 1e-3;
  const absOn = () => !!P.abs, ma = () => num(P.ma, 1.2, 0.3, 3), La = () => num(P.La, 180, 60, 260) / 1000;
  const ka = () => VEI / La() ** 3, ca = () => 2 * 0.01 * Math.sqrt(ka() * ma());
  function truth() { const r = rng(seed); kT = kN() * (1 + 0.02 * r.g()); cX = 6 * (1 + 0.2 * r.g()); }   // нуурсаг чиглүүлэгчийн нэмэлт демпфер (сургалтын)
  const cT = () => cN() + cX;
  // албадмал хэлбэлзлийн шилжилтийн процесс: τ = 1/(ζω_n) = 2m/c; тогтвортой 1× хэмжилтэд ~5τ хүлээнэ (≤ 15 с)
  const tSet = () => Math.min(15, 5 * 2 * mM() / Math.max(1, cT()));
  function acc(a, b, c2, d, ps) {
    const F = me() * W * W * Math.sin(ps), fa = absOn() ? ka() * (c2 - a) + ca() * (d - b) : 0;
    A4[0] = (F - kT * a - cT() * b + fa) / mM(); A4[1] = absOn() ? -fa / ma() : 0;
  }
  // RK4 (тогтмол дэд алхам ≤ 0.4 мс), 1× синхрон (тахо-лавлагаа) хэмжилт
  function step(dt) {
    const n = clamp(Math.ceil(dt / 4e-4), 1, 150), h = dt / n;
    for (let i = 0; i < n; i++) {
      const dW = Wt - W, lim = (sweep ? 0 : 25) * h; W = sweep ? Wt : W + clamp(dW, -lim - 2 * h, lim + 2 * h);
      acc(x1, v1, x2, v2, psi); const k1x = v1, k1v = A4[0], k1y = v2, k1w = A4[1];
      acc(x1 + k1x * h / 2, v1 + k1v * h / 2, x2 + k1y * h / 2, v2 + k1w * h / 2, psi + W * h / 2); const k2x = v1 + k1v * h / 2, k2v = A4[0], k2y = v2 + k1w * h / 2, k2w = A4[1];
      acc(x1 + k2x * h / 2, v1 + k2v * h / 2, x2 + k2y * h / 2, v2 + k2w * h / 2, psi + W * h / 2); const k3x = v1 + k2v * h / 2, k3v = A4[0], k3y = v2 + k2w * h / 2, k3w = A4[1];
      acc(x1 + k3x * h, v1 + k3v * h, x2 + k3y * h, v2 + k3w * h, psi + W * h); const k4x = v1 + k3v * h, k4v = A4[0], k4y = v2 + k3w * h, k4w = A4[1];
      x1 += h / 6 * (k1x + 2 * k2x + 2 * k3x + k4x); v1 += h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
      if (absOn()) { x2 += h / 6 * (k1y + 2 * k2y + 2 * k3y + k4y); v2 += h / 6 * (k1w + 2 * k2w + 2 * k3w + k4w); } else { x2 = x1; v2 = v1; }
      if (!Number.isFinite(x1) || Math.abs(x1) > 0.1) { x1 = v1 = x2 = v2 = 0; }
      psi += W * h;
      const FT = kT * x1 + cT() * v1, s = Math.sin(psi), c = Math.cos(psi);
      Sxs += x1 * s * h; Sxc += x1 * c * h; Sfs += FT * s * h; Sfc += FT * c * h; Sta += h;
      if (psi >= TAU) { psi -= TAU; revDone(); }
      if (decay) { dT += h; trAcc += h; if (trAcc >= 1 / 200) { trAcc = 0; const xv = x1 + 2e-6 * RN.g(); if (dCnt >= 2 && dPrev > dPrev2 && dPrev >= xv && dPrev > 0.02 * 5e-3 && pk.length < 40) { const den = dPrev2 - 2 * dPrev + xv, q = den < 0 ? clamp(0.5 * (dPrev2 - xv) / den, -0.5, 0.5) : 0; pk.push([dT - (1 - q) / 200, dPrev - 0.25 * (dPrev2 - xv) * q]); } dPrev2 = dPrev; dPrev = xv; dCnt++; } if (dT > 8 || (pk.length > 3 && pk[pk.length - 1][1] < 0.03 * pk[0][1])) finishDecay(); }
    }
    if (W < 0.3) { lockOk = false; }
  }
  function revDone() {
    if (Sta <= 0 || W < 1) { Sxs = Sxc = Sfs = Sfc = Sta = 0; return; }
    const Xs = 2 * Sxs / Sta, Xc = 2 * Sxc / Sta, X0 = Math.hypot(Xs, Xc), ph = Math.atan2(-Xc, Xs), F0 = me() * W * W, FT = Math.hypot(2 * Sfs / Sta, 2 * Sfc / Sta);
    const al = lockOk ? 0.35 : 1; Xa = lerp(Xa, X0, al); Ph = lockOk ? Ph + al * ((((ph - Ph) + Math.PI) % TAU + TAU) % TAU - Math.PI) : ph; TRa = lerp(TRa, F0 > 1e-9 ? FT / F0 : 0, al); Fa = F0; lockOk = true;
    Sxs = Sxc = Sfs = Sfc = Sta = 0; nRev++;
    if (sweep && (!swp.length || W / TAU - swp[swp.length - 1][0] >= 0.025)) { swp.push([+(W / TAU).toFixed(3), +(Xa * 1000 * (1 + 0.005 * RN.g())).toFixed(4), +(((Ph * R2D) % 360 + 360) % 360).toFixed(2), +TRa.toFixed(4)]); if (swp.length > 1100) swp.shift(); dirtyC = true; }
  }
  function finishDecay() {
    decay = 0; if (decR) { decR = false; return; }   // хамтрагчаас эхэлсэн унтралт: үр дүн (dRes) ба мөрийг удирдагч илгээнэ — давхар мөргүй
    const n = Math.min(pk.length - 1, 10);
    if (n < 2) { dRes = null; X.note("Унтралт хэт хурдан (ζ их) — демпферийг сулруулж дахин татна уу", true); return; }
    const dl = Math.log(pk[0][1] / pk[n][1]) / n, z = dl / Math.sqrt(4 * Math.PI ** 2 + dl * dl), Td = (pk[n][0] - pk[0][0]) / n, fd = 1 / Td, fn = fd / Math.sqrt(1 - z * z);
    dRes = { dl, z, fd, fn, n, k: mM() * (TAU * fn) ** 2, c: 2 * z * Math.sqrt(mM() * mM() * (TAU * fn) ** 2), abs: absOn() };
    X.row(["унтралт", +fn.toFixed(3), "—", +(pk[0][1] * 1000).toFixed(3), `δ = ${dl.toFixed(4)}`, `ζ = ${z.toFixed(4)}`, "—"]); X.step(0); X.step(1);
    X.note(`Унтралт: ${n} үе, δ = ${dl.toFixed(4)}, ζ = ${z.toFixed(4)}, f_n = ${fn.toFixed(2)} Гц`); dirtyB = true;
  }
  // онолын тогтвортой хариу (комплекс): X₁, φ, TR
  const TH = { X: 0, ph: 0, TR: 0 };
  function theo(Om) {
    const m = mM(), k = kT, c = cT(), F = me() * Om * Om;
    let nr = 1, ni = 0, ar = k - m * Om * Om, ai = Om * c;
    if (absOn()) { const kr = ka(), cr = ca() * Om, mr = ma(); const br = kr - mr * Om * Om, bi = cr;   // X₁ = F·(k_a − m_aΩ² + iΩc_a) / [(k + k_a − mΩ² + iΩ(c + c_a))(k_a − m_aΩ² + iΩc_a) − (k_a + iΩc_a)²]
      const pr = (ar + kr) * br - (ai + cr) * bi, pi = (ar + kr) * bi + (ai + cr) * br, qr = kr * kr - cr * cr, qi = 2 * kr * cr; ar = pr - qr; ai = pi - qi; nr = br; ni = bi; }
    const d2 = ar * ar + ai * ai, xr = F * (nr * ar + ni * ai) / d2, xi = F * (ni * ar - nr * ai) / d2;
    TH.X = Math.hypot(xr, xi); TH.ph = ((Math.atan2(-xi, xr) * R2D) % 360 + 360) % 360; TH.TR = F > 0 ? Math.hypot(k * xr - c * Om * xi, k * xi + c * Om * xr) / F : 0; return TH;
  }
  /* ---------------- 3D ---------------- */
  X.add(X.rbox(4.8, YB, 3.0, 0.08, "#3f4651", { m: 0.4, r: 0.5 }), XR, 0, 0);
  [-1.5, 1.5].forEach((dx) => [-1, 1].forEach((dz) => X.add(X.cyl(0.18, 0.2, 0.12, "#111827"), XR + dx, -0.0, dz * 1.1)));
  [-1.9, 1.9].forEach((dx) => X.add(X.cyl(0.08, 0.08, 5.0, "#cbd5e1", { m: 0.9, r: 0.2 }), XR + dx, YB, -0.6));
  X.add(X.rbox(4.4, 0.25, 0.5, 0.05, "#475569", { m: 0.4 }), XR, YB + 5.0, -0.6);
  const lcell = X.cyl(0.3, 0.3, 0.2, "#e5e7eb", { m: 0.5 }); X.add(lcell, XR, YB, 0.9); X.tag(lcell, "Хүч мэдрэгч (суурийн доор): дамжуулсан хүч F_T = kx + cẋ → TR");
  const mG = new T.Group(); X.add(mG, XR, Y0, 0);
  const plIM = new T.InstancedMesh(new T.BoxGeometry(3.6, 0.2, 2.2), X.mat("#64748b", { m: 0.6, r: 0.35 }), 12); mG.add(plIM);
  X.tag(mG, "Хөдөлгөөнт масс (ган хавтангууд + мотор), босоо чиглүүлэгчтэй — хэв гажилт ×5");
  const bush = [-1.9, 1.9].map((dx) => { const b = X.cyl(0.16, 0.16, 0.5, "#1f2937", { m: 0.5 }); b.position.set(dx, -0.05, -0.6); mG.add(b); return b; });
  const motor = X.cyl(0.45, 0.45, 1.0, "#1d4ed8", { m: 0.3, r: 0.45 }); motor.rotation.x = Math.PI / 2; mG.add(motor);
  const rotor = new T.Group(); mG.add(rotor);
  const disc = X.cyl(0.55, 0.55, 0.08, "#d1d5db", { m: 0.8, r: 0.3, seg: 36 }); disc.rotation.x = Math.PI / 2; rotor.add(disc);
  const ecc = X.cyl(0.12, 0.12, 0.14, "#dc2626", { m: 0.4 }); ecc.rotation.x = Math.PI / 2; ecc.position.set(0.38, 0, 0.02); rotor.add(ecc);
  X.tag(rotor, "Тэнцвэргүй ротор: m_e·e — албадах хүч F = m_e·e·Ω²·sin Ωt (тахо тэмдэгтэй)");
  const accel = X.box(0.22, 0.22, 0.22, "#f59e0b"); mG.add(accel); X.tag(accel, "Пьезо акселерометр (100 мВ/g) — синхрон шүүлтүүрээр X, φ");
  const sprG = new T.TubeGeometry(new T.CatmullRomCurve3(helixPts(0.32, 7, 0.03, 18)), 280, 0.045, 7, false);
  const sprs = [-1.1, 1.1].map((dx) => { const s = new T.Mesh(sprG, X.mat("#9ca3af", { m: 0.85, r: 0.3 })); X.add(s, XR + dx, YB, 0.2); return s; });
  X.tag(sprs[0], "Ороомог пүрш (хос) — k");
  const dpB = X.cyl(0.22, 0.22, 1.1, "#334155", { m: 0.5 }); X.add(dpB, XR, YB, 0.7);
  const dpR = X.cyl(0.07, 0.07, 1.4, "#e5e7eb", { m: 0.9, r: 0.2 }); X.add(dpR, XR, YB + 1.0, 0.7); X.tag(dpB, "Тосон демпфер (нүхний хавхлагаар c-г тохируулна)");
  // динамик шингээгч: хавтгай пүрш (консоль) + гулсдаг масс
  const abG = new T.Group(); abG.position.set(1.9, 0.6, 0.9); mG.add(abG);
  const clampB = X.box(0.3, 0.4, 0.5, "#111827"); abG.add(clampB);
  const strip = new T.Group(); strip.position.set(0.15, 0.2, 0); abG.add(strip);
  const stripM = X.box(1, 0.04, 0.3, "#94a3b8", { m: 0.8, r: 0.3 }); stripM.position.y = -0.02; strip.add(stripM);
  const amass = X.box(0.34, 0.34, 0.5, "#b45309", { m: 0.5 }); strip.add(amass);
  X.tag(abG, "Динамик шингээгч: хавтгай пүрш 30×2 мм, k_a = 3EI/L³; массыг гулсуулж ω_a = √(k_a/m_a)-г тааруулна");
  const vm = X.device({ w: 2.3, h: 1.4, d: 1.1, color: "#0f172a", screen: { w: 2.1, h: 0.96, y: 0.82, px: 460, bg: "#03140c" }, label: "ВИБРОМЕТР · 1× ШҮҮЛТҮҮР", labelColor: "#94a3b8", labelY: 0.17 });
  X.add(vm.g, 0.9, 0, 2.3, -0.25);
  X.wire([XR + 0.2, Y0 + 0.4, 1.0], [0.4, 1.0, 1.8], "#111827", { sag: 0.8, r: 0.025 });
  const bd = board(X, 5.2, 3.1, { y: 1.2, px: 1024 }); X.add(bd.g, 3.9, 0, -2.6); X.tag(bd.g, "Осциллограф: x(t) ба тахо импульс; унтралтын оргилууд");
  const lbl = X.label("", motor, { cls: "big" });
  function layout() {
    const n = clamp(Math.round((mM() - 4) / 3) + 1, 1, 12);
    for (let i = 0; i < 12; i++) { if (i < n) m4.makeTranslation(0, -0.45 + i * 0.21, 0); else m4.makeScale(0, 0, 0); plIM.setMatrixAt(i, m4); }
    plIM.count = n; plIM.instanceMatrix.needsUpdate = true; const top = -0.45 + n * 0.21;
    motor.position.set(-0.6, top + 0.45, -0.6); rotor.position.set(-0.6, top + 0.45, 0.45); accel.position.set(0.9, top, 0.5); bush.forEach((b) => (b.position.y = -0.4));
    abG.visible = absOn(); stripM.scale.x = 2.6; stripM.position.x = 1.3; amass.position.set(La() * 10, 0.05, 0);   // 1 мм = 0.01 дм
    dirtyB = true;
  }
  const chartSet = () => {
    const g = pick(P.graph, ["amp", "ph", "tr"], "amp");
    X.chartCfg(g === "amp" ? { x: "Давтамж f, Гц", y: "Далайц X, мм", type: "both", series: [{ n: "шүүрдэлт", c: "#2563eb" }, { n: "тогтвортой цэг", c: "#e11d48" }, { n: "онол", c: "#94a3b8" }], lines: [] }
      : g === "ph" ? { x: "Давтамж f, Гц", y: "Фаз φ (хүчнээс хоцрох), °", type: "both", series: [{ n: "шүүрдэлт", c: "#2563eb" }, { n: "тогтвортой цэг", c: "#e11d48" }, { n: "онол", c: "#94a3b8" }], lines: [{ y: 90, c: "#f59e0b" }] }
        : { x: "Давтамж f, Гц", y: "Дамжуулалт TR = F_T/F₀", type: "both", series: [{ n: "шүүрдэлт", c: "#2563eb" }, { n: "тогтвортой цэг", c: "#e11d48" }, { n: "онол", c: "#94a3b8" }], lines: [{ y: 1, n: "TR = 1", c: "#f59e0b" }] });
    replot();
  };
  function replot() {
    const g = pick(P.graph, ["amp", "ph", "tr"], "amp"), j = g === "amp" ? 1 : g === "ph" ? 2 : 3;
    X.plotSet(0, swp.map((q) => [q[0], q[j]])); X.plotSet(1, pts.map((q) => [q[0], q[j]]));
    if (showTh) { const a = []; for (let f = 0.5; f <= 25; f += 0.1) { const t = theo(TAU * f); a.push([+f.toFixed(2), +(j === 1 ? t.X * 1000 : j === 2 ? t.ph : t.TR).toFixed(4)]); } X.plotSet(2, a); } else X.plotSet(2, []);
    dirtyC = false;
  }
  function drawBoard() {
    bd.scr.set((c, W_, H) => {
      txt(c, decay ? "Чөлөөт унтралт x(t)" : "x(t) ба тахо (1×) лавлагаа", 16, 24, { f: F(23, 800) });
      let mx = 1e-4; for (let i = 0; i < NS; i++) mx = Math.max(mx, Math.abs(tr[i])); const pw = W_ - 360, ph = H - 70, x0 = 14, y0 = 46, sc = mx * 1.15;
      c.fillStyle = "#0b1220"; c.fillRect(x0, y0, pw, ph); c.strokeStyle = "#1e3a5f"; c.lineWidth = 1; for (let i = 1; i < 10; i++) { c.beginPath(); c.moveTo(x0 + pw * i / 10, y0); c.lineTo(x0 + pw * i / 10, y0 + ph); c.stroke(); } for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(x0, y0 + ph * i / 8); c.lineTo(x0 + pw, y0 + ph * i / 8); c.stroke(); }
      c.strokeStyle = "#7dffb2"; c.lineWidth = 2.5; c.beginPath();
      for (let i = 0; i < NS; i++) { const k = (trI + i) % NS, xx = x0 + pw * i / (NS - 1), yy = y0 + ph / 2 - tr[k] / sc * ph / 2; if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); } c.stroke();
      c.fillStyle = "#fbbf24"; for (let i = 0; i < NS; i++) { const k = (trI + i) % NS; if (trF[k] > 0.5) c.fillRect(x0 + pw * i / (NS - 1) - 1.5, y0 + ph - 16, 3, 14); }
      txt(c, `±${nf(sc * 1000, 2)} мм · 3 с`, x0 + 8, y0 + 16, { f: F(17, 700), c: "#93c5fd" });
      const xr = W_ - 334, rows = dRes ? [["δ = ln(x₀/xₙ)/n", nf(dRes.dl, 4)], ["ζ = δ/√(4π² + δ²)", nf(dRes.z, 4)], ["f_d · f_n, Гц", `${nf(dRes.fd, 3)} · ${nf(dRes.fn, 3)}`], ["k = m(2πf_n)², кН/м", nf(dRes.k / 1000, 2)]] : [];
      const r2 = [["f = Ω/2π, Гц", nf(W / TAU, 2)], ["X (1×), мм", lockOk ? nf(Xa * 1000, 3) : "—"], ["φ (хоцрол), °", lockOk ? nf(((Ph * R2D) % 360 + 360) % 360, 1) : "—"], ["TR", lockOk ? nf(TRa, 3) : "—"]];
      [...r2, ...rows].forEach(([a, b], i) => { txt(c, a, xr, 48 + i * 46, { f: F(17, 600), c: "#475569" }); txt(c, b, xr, 70 + i * 46, { f: FM(20, 800) }); });
    });
  }
  function drawVM() {
    vm.scr.set((c, W_) => {
      txt(c, sweep ? "ШҮҮРДЭЛТ" : decay ? "УНТРАЛТ" : on ? "АЖИЛЛАЖ БАЙНА" : "ЗОГССОН", 12, 18, { f: F(17, 800), c: "#93c5fd" }); txt(c, `${nf(W / TAU * 60, 0)} эрг/мин`, W_ - 12, 18, { f: F(17, 800), c: "#fde68a", a: "right" });
      txt(c, `f = ${nf(W / TAU, 2)} Гц`, 12, 58, { f: FM(24, 800), c: "#7dffb2" });
      txt(c, lockOk ? `X = ${nf(Xa * 1000, 3)} мм` : "X = —", 12, 100, { f: FM(24, 800), c: "#7dffb2" });
      txt(c, lockOk ? `φ = ${nf(((Ph * R2D) % 360 + 360) % 360, 1)}°  a = ${nf(Xa * W * W, 2)} м/с²` : "φ = —", 12, 142, { f: FM(19, 700), c: "#a7f3d0" });
      txt(c, lockOk ? `TR = ${nf(TRa, 3)}  F_T = ${nf(TRa * Fa, 1)} Н` : "", 12, 178, { f: FM(19, 700), c: "#a7f3d0" });
    });
  }
  function record() {
    if (!on || W < 1 || !lockOk) return X.note("Моторыг тогтмол хурдаар ажиллуулж, тогтворжсоны дараа бүртгэнэ (1× хэмжилт)", true);
    if (Math.abs(Wt - W) > 0.05) return X.note("Хурд тогтворжоогүй байна", true);
    if (stl < tSet()) return X.note(`Шилжилтийн процесс унтраагүй: 5τ = 10m/c ≈ ${nf(tSet(), 1)} с хүлээнэ (үлдсэн ${nf(tSet() - stl, 1)} с)`, true);
    const q = [+(W / TAU).toFixed(3), +(Xa * 1000).toFixed(4), +(((Ph * R2D) % 360 + 360) % 360).toFixed(2), +TRa.toFixed(4), absOn() ? 1 : 0];
    pts.push(q); if (pts.length > 60) pts.shift();
    X.row([absOn() ? "албадмал + шингээгч" : "албадмал", q[0], +(W * 60 / TAU).toFixed(0), q[1], q[2], q[3], +(Xa * W * W).toFixed(3)]); X.step(2); replot();
  }
  function evaluate() {
    const m = mM(), wn = Math.sqrt(kT / m), zt = cT() / (2 * Math.sqrt(kT * m)), fn = wn / TAU; let sc = 100; const bad = [];
    let hp = null; const S = swp.filter((q) => q[1] > 0); if (S.length > 20) { let im = 0; S.forEach((q, i) => { if (q[1] > S[im][1]) im = i; }); const Xm = S[im][1], lv = Xm / Math.SQRT2; let f1 = NaN, f2 = NaN;
      for (let i = im; i > 0; i--) if (S[i - 1][1] < lv) { f1 = lerp(S[i - 1][0], S[i][0], (lv - S[i - 1][1]) / (S[i][1] - S[i - 1][1])); break; }
      for (let i = im; i < S.length - 1; i++) if (S[i + 1][1] < lv) { f2 = lerp(S[i][0], S[i + 1][0], (S[i][1] - lv) / (S[i][1] - S[i + 1][1])); break; }
      if (Number.isFinite(f1) && Number.isFinite(f2)) hp = { fp: S[im][0], Xm, f1, f2, Qf: S[im][0] / (f2 - f1), z: (f2 - f1) / (2 * S[im][0]) }; }
    if (!dRes) { sc -= 25; bad.push("чөлөөт унтралтаар δ, ζ-г тодорхойлоогүй"); } else if (Math.abs(dRes.z - zt) / zt > 0.2) { sc -= 10; bad.push("унтралтын ζ онолоос > 20 % зөрүүтэй (шингээгч асаалттай эсвэл цөөн үе)"); }
    if (!hp) { sc -= 20; bad.push("резонансыг бүтэн хамарсан шүүрдэлт байхгүй (хагас чадлын цэгүүд олдсонгүй)"); }
    const iso = pts.filter((q) => q[0] > fn * Math.SQRT2 * 1.1 && q[3] < 1).length; if (!iso) { sc -= 10; bad.push("r > √2 мужид тусгаарлалтыг (TR < 1) шалгаагүй"); }
    let abTxt = ""; const fa = Math.sqrt(ka() / ma()) / TAU;
    if (absOn()) { const fop = W / TAU, t1 = theo(W).X; abTxt = ` Шингээгч: f<sub>a</sub> = √(k<sub>a</sub>/m<sub>a</sub>)/2π = <b>${nf(fa, 2)} Гц</b> (L = ${nf(La() * 1000, 0)} мм), ажлын f = ${nf(fop, 2)} Гц → ${Math.abs(fa - fop) / Math.max(fop, 0.1) < 0.04 ? "тааруулсан ✓" : "тааруулаагүй"}; X₁ = ${nf(t1 * 1000, 3)} мм. Ден Хартог: f<sub>opt</sub> = f<sub>n</sub>/(1 + μ), μ = m<sub>a</sub>/m = ${nf(ma() / m, 3)}.`; if (Math.abs(fa - fop) / Math.max(fop, 0.1) >= 0.04) { sc -= 10; bad.push("шингээгчийг ажлын давтамжид тааруулаагүй"); } }
    showTh = true; replot(); sc = clamp(Math.round(sc), 0, 100); X.step(5);
    X.result(`<b>Чичиргээний стенд (m = ${m} кг, k ≈ ${nf(kN() / 1000, 0)} кН/м, c = ${cN()} Н·с/м):</b> онол f<sub>n</sub> = √(k/m)/2π = ${nf(fn, 3)} Гц, ζ = c/(2√(km)) ≈ ${nf(zt, 4)} (чиглүүлэгчийн үрэлттэй).` +
      tbl(["Арга", "f_n, Гц", "ζ", "Q"], [["Унтралт (лог. декремент)", dRes ? nf(dRes.fn, 3) : "—", dRes ? nf(dRes.z, 4) : "—", dRes ? nf(1 / (2 * dRes.z), 1) : "—"], ["Хагас чадлын зурвас", hp ? nf(hp.fp, 3) : "—", hp ? nf(hp.z, 4) : "—", hp ? nf(hp.Qf, 1) : "—"], ["Онол", nf(fn, 3), nf(zt, 4), nf(1 / (2 * zt), 1)]]) +
      `Резонансад φ = 90°, X = m<sub>e</sub>e/(2ζm); r ≫ 1 үед X → m<sub>e</sub>e/m, φ → 180°. Тусгаарлалт TR &lt; 1 зөвхөн r &gt; √2 үед; демпфер резонансыг багасгах ч тусгаарлалтыг муутгана.${abTxt} Шүүрдэлт хурдан бол оргил бууран, хойш шилжинэ. ` + (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${sc}/100.</b>`);
  }
  function stopAll() { on = false; sweep = false; Wt = 0; X.act("run", { on: false }); X.act("sweep", { on: false }); }
  const I = {
    title: "Чичиргээ: чөлөөт унтралт, албадмал хэлбэлзэл, тусгаарлалт, динамик шингээгч",
    goal: "Масс–пүрш–демпферийн стендийг татаж тавиад <b>логарифм декрементээр</b> ζ, f<sub>n</sub>-г тодорхойлох; <b>тэнцвэргүй роторын</b> хурдыг шүүрдэж 1× синхрон хэмжилтээр далайц–давтамж, фазын муруй байгуулах, <b>хагас чадлын</b> аргаар Q, ζ-г олох; суурьт дамжих хүчээр <b>TR</b>-ийг хэмжиж тусгаарлалтын мужийг тогтоох; <b>динамик шингээгчийг</b> ажлын хурдад тааруулж массын чичиргээг унтраах.",
    kit: ["Чиглүүлэгчтэй хөдөлгөөнт масс 4–40 кг (ган хавтан)", "Ороомог пүрш (хос) 10/20/40 кН/м", "Тохируулгат тосон демпфер 0–400 Н·с/м", "Тэнцвэргүй ротортой мотор 0–1800 эрг/мин, тахо", "Пьезо акселерометр, 1× синхрон шүүлтүүртэй виброметр, хүч мэдрэгч", "Динамик шингээгч: хавтгай пүрш 30×2 мм, гулсдаг масс 0.3–3 кг"],
    theory: "<p><b>Чөлөөт унтралт:</b> m·ẍ + c·ẋ + k·x = 0; ω<sub>n</sub> = √(k/m), ζ = c/(2√(km)); δ = (1/n)·ln(x₀/x<sub>n</sub>), ζ = δ/√(4π² + δ²), ω<sub>d</sub> = ω<sub>n</sub>√(1 − ζ²).</p>" +
      "<p><b>Тэнцвэргүй роторын албадмал хэлбэлзэл:</b> F = m<sub>e</sub>·e·Ω²·sin Ωt, r = Ω/ω<sub>n</sub>: X = (m<sub>e</sub>e/m)·r²/√((1 − r²)² + (2ζr)²), tan φ = 2ζr/(1 − r²). Хагас чадлын зурвас: Q = f<sub>n</sub>/(f₂ − f₁) ≈ 1/(2ζ).</p>" +
      "<p><b>Дамжуулалт:</b> F<sub>T</sub> = kx + cẋ, TR = F<sub>T</sub>/F₀ = √(1 + (2ζr)²)/√((1 − r²)² + (2ζr)²); TR &lt; 1 ⇔ r &gt; √2.</p>" +
      "<p><b>Динамик шингээгч:</b> k<sub>a</sub> = 3EI/L³, ω<sub>a</sub> = √(k<sub>a</sub>/m<sub>a</sub>) = Ω бол үндсэн массын X₁ → 0 (шингээгчийн хүч k<sub>a</sub>X₂ = −F₀); систем хоёр шинэ резонанстай болно. Ден Хартог: f<sub>opt</sub> = 1/(1 + μ), ζ<sub>opt</sub> = √(3μ/(8(1 + μ)³)). Загвар: RK4, 1× синхрон (lock-in) хэмжилт, чиглүүлэгчийн нэмэлт демпфер — сургалтын утга.</p>",
    safety: "Мотор асаахаас өмнө тэнцвэргүй жингийн боолт, хавтангуудын бэхэлгээг шалгана; резонансад удаан байлгахгүй (далайцын хязгаарлагч); эргэх ротор, пүршний ороодос хооронд гар оруулахгүй; шингээгчийн массыг зөвхөн мотор зогссон үед гулсуулна; акселерометрийн кабелийг хөдөлгөөнт хэсэгт ороохгүй.",
    steps: ["Моторыг зогсоож массыг татаж тавина — унтралтаас δ, ζ, f_n", "Моторын хурдыг шүүрдэж X–f, φ–f муруй байгуулна", "Тогтвортой хурдуудад X, φ, TR-ийг бүртгэнэ (r < 1, ≈ 1, > √2)", "Ажлын хурдыг резонанст тавиад шингээгчийг асааж тааруулна", "Шингээгчтэй шүүрдэлтээр хоёр шинэ резонансыг ажиглана", "Аргуудыг харьцуулж дүгнэнэ"],
    params: [
      { k: "m", n: "Масс m", u: "кг", min: 4, max: 40, step: 1, v: 12 },
      { k: "k", n: "Пүрш k", opts: Object.entries(VK).map(([k, v]) => [k, v[0]]), v: "k20" },
      { k: "c", n: "Демпфер c", u: "Н·с/м", min: 0, max: 400, step: 5, v: 40 },
      { k: "me", n: "Тэнцвэргүй байдал m_e·e", u: "кг·мм", min: 0.2, max: 4, step: 0.1, v: 1 },
      { k: "rpm", n: "Моторын хурд", u: "эрг/мин", min: 0, max: 1500, step: 5, v: 300 },
      { k: "srate", n: "Шүүрдэх хурд", opts: [["0.1", "0.1 Гц/с (удаан)"], ["0.25", "0.25 Гц/с"], ["0.6", "0.6 Гц/с (хурдан)"]], v: "0.1" },
      { k: "abs", n: "Динамик шингээгч", bool: true, v: false },
      { k: "ma", n: "Шингээгчийн масс m_a", u: "кг", min: 0.3, max: 3, step: 0.1, v: 1.2 },
      { k: "La", n: "Массын байрлал L", u: "мм", min: 60, max: 260, step: 1, v: 200 },
      { k: "graph", n: "График", opts: [["amp", "Далайц X–f"], ["ph", "Фаз φ–f"], ["tr", "Дамжуулалт TR–f"]], v: "amp" },
    ],
    actions: [{ k: "pluck", n: "Татаж тавих (5 мм)", icon: "drop" }, { k: "run", n: "Мотор асаах/унтраах", icon: "play" }, { k: "sweep", n: "Хурд шүүрдэх 1→25 Гц", icon: "bolt" }, { k: "rec", n: "Цэг бүртгэх", icon: "rec", pri: true }, { k: "eval", n: "Тооцоолж дүгнэх", icon: "board" }, { k: "clr", n: "Өгөгдөл цэвэрлэх", icon: "reset" }],
    chart: { x: "Давтамж f, Гц", y: "Далайц X, мм", type: "both", series: [{ n: "шүүрдэлт", c: "#2563eb" }, { n: "тогтвортой цэг", c: "#e11d48" }, { n: "онол", c: "#94a3b8" }] },
    cols: ["Горим", "f, Гц", "эрг/мин", "X, мм", "φ, °", "TR", "a, м/с²"],
    view: { pos: [0.2, 5.4, 13.2], target: [0.3, 2.6, 0] },
    reset() { seed = newSeed(); RN = rng(seed ^ 0x9e3779b9); truth(); x1 = v1 = x2 = v2 = 0; psi = 0; W = Wt = 0; on = sweep = false; decay = 0; decR = false; stl = 0; dT = 0; dCnt = 0; dPrev = dPrev2 = 0; sT = 0; dirtyC = dirtyB = true; dRes = null; pk = []; swp = []; pts = []; showTh = false; lockOk = false; Xa = Ph = TRa = 0; nRev = 0; tr.fill(0); trF.fill(0); trI = 0; Sxs = Sxc = Sfs = Sfc = Sta = 0; layout(); chartSet(); X.result(null); X.act("run", { on: false }); X.act("sweep", { on: false }); },
    onParam(k) {
      if (k === "k") truth();
      if (k === "graph") return chartSet();
      if (["m", "k", "c", "me", "rpm", "abs", "ma", "La"].includes(k)) stl = 0;   // систем өөрчлөгдсөн — шилжилтийн процесс дахин эхэлнэ
      if (k === "rpm" && on && !sweep) Wt = num(P.rpm, 0, 0, 1500) * TAU / 60;
      if (["m", "abs", "ma", "La"].includes(k)) layout();
      if (k === "abs" || k === "La" || k === "ma") { if (showTh) replot(); }
      dirtyB = true;
    },
    onAction(k) {
      if (k === "pluck") { stopAll(); W = 0; x1 = 5e-3; v1 = 0; x2 = x1; v2 = 0; decay = 1; decR = false; dT = 0; dCnt = 0; pk = []; dPrev = dPrev2 = 0; lockOk = false; if (absOn()) X.note("Шингээгч асаалттай — унтралт хоёр хэлбэрийн нийлбэр болно (δ буруу гарна)", true); }
      else if (k === "run") { if (sweep) { sweep = false; X.act("sweep", { on: false }); } on = !on; decay = 0; Wt = on ? num(P.rpm, 0, 0, 1500) * TAU / 60 : 0; X.act("run", { on }); }
      else if (k === "sweep") { sweep = !sweep; X.act("sweep", { on: sweep }); if (sweep) { decay = 0; on = true; X.act("run", { on: true }); Wt = W = TAU * 1.0; swp = []; lockOk = false; X.step(1); } else { Wt = W; } replot(); }
      else if (k === "rec") record();
      else if (k === "eval") evaluate();
      else if (k === "clr") { swp = []; pts = []; dRes = null; showTh = false; X.clearRows(); X.result(null); replot(); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (sweep) { Wt = Math.min(TAU * 25, Wt + TAU * num(P.srate, 0.25, 0.05, 1) * dt); if (Wt >= TAU * 25 - 1e-6) { sweep = false; X.act("sweep", { on: false }); X.note("Шүүрдэлт дууслаа (25 Гц)"); } }
      step(dt);
      stl = on && !sweep && W > 1 && Math.abs(Wt - W) <= 0.05 ? stl + dt : 0;
      sT += dt; if (sT >= 3 / NS) { sT = 0; tr[trI] = x1; trF[trI] = psi < 0.35 && W > 1 ? 1 : 0; trI = (trI + 1) % NS; }
      if (!gV(dt)) return;
      const yd = x1 * 1000 * 0.01 * MAGV; mG.position.y = Y0 + yd; rotor.rotation.z = -psi;
      sprs.forEach((s) => (s.scale.y = Math.max(0.1, Y0 + yd - 0.55 - YB)));
      dpR.position.y = YB + 1.0 + yd;
      if (absOn()) strip.rotation.z = clamp((x2 - x1) * 1000 * 0.01 * MAGV / Math.max(0.3, La() * 10), -0.4, 0.4);
      if (gB(dt)) { drawBoard(); drawVM(); if (dirtyC) replot(); setL(lbl, `${nf(W * 60 / TAU, 0)} эрг/мин · X = ${lockOk ? nf(Xa * 1000, 2) : "—"} мм`); }
    },
    read() { const fa = Math.sqrt(ka() / ma()) / TAU; return [["Хурд f", nf(W / TAU, 2), "Гц"], ["Далайц X (1×)", lockOk ? nf(Xa * 1000, 3) : "—", "мм"], ["Фаз φ", lockOk ? nf(((Ph * R2D) % 360 + 360) % 360, 1) : "—", "°"], ["TR", lockOk ? nf(TRa, 3) : "—", ""], ["Шингээгчийн f_a", absOn() ? nf(fa, 2) : "—", "Гц"], ["Унтралтын ζ", dRes ? nf(dRes.z, 4) : "—", ""]]; },
    busy: () => sweep || (decay > 0 && !decR) || (on && (Math.abs(Wt - W) > 0.05 || (W > 1 && stl < tSet()))),
    snap: () => ({ seed, on, sweep, W, Wt, dec: decay && !decR ? { x1, v1, x2, v2, dT } : null, swp: swp.length > 300 ? swp.filter((_, i) => i % Math.ceil(swp.length / 300) === 0) : swp, pts: pts.slice(-40), dRes, showTh }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = num(s.seed, seed, 0, 2 ** 32) >>> 0; if (sd !== seed) { seed = sd; RN = rng(seed ^ 0x9e3779b9); truth(); }
      on = !!s.on; sweep = !!s.sweep; W = num(s.W, 0, 0, TAU * 25); Wt = num(s.Wt, 0, 0, TAU * 25); showTh = !!s.showTh;
      // удирдагч массыг татаж тавьсан: дагагч унтралтыг локал RK4-өөр нэг удаа эхлүүлнэ (явж байгааг тасалдуулахгүй)
      const dc = s.dec && typeof s.dec === "object" ? s.dec : null;
      if (dc && !decay) { x1 = num(dc.x1, 0, -0.02, 0.02); v1 = num(dc.v1, 0, -5, 5); x2 = absOn() ? num(dc.x2, x1, -0.05, 0.05) : x1; v2 = absOn() ? num(dc.v2, v1, -10, 10) : v1; dT = num(dc.dT, 0, 0, 8); decay = 1; decR = true; dCnt = 0; pk = []; dPrev = dPrev2 = 0; lockOk = false; }
      else if (!dc && decR && (on || sweep)) { decay = 0; decR = false; }   // удирдагч мотор асаасан — унтралт тасарна
      const arr = (a, n, w) => Array.isArray(a) ? a.slice(-n).filter((q) => Array.isArray(q) && q.length >= w).map((q) => q.slice(0, w).map((v) => num(v, 0, -1e4, 1e4))) : [];
      swp = arr(s.swp, 300, 4); pts = arr(s.pts, 40, 5);
      const d = s.dRes; dRes = d && typeof d === "object" && num(d.z, 0, 0, 1) > 0 && num(d.fn, 0, 0, 100) > 0 ? { dl: num(d.dl, 0, 0, 10), z: num(d.z, 0, 0, 1), fd: num(d.fd, 0, 0, 100), fn: num(d.fn, 0, 0, 100), n: clamp(num(d.n, 0, 0, 40) | 0, 0, 40), k: num(d.k, 0, 0, 1e7), c: num(d.c, 0, 0, 1e5), abs: !!d.abs } : null;
      X.act("run", { on }); X.act("sweep", { on: sweep }); dirtyC = dirtyB = true;
    },
    dispose() { sprG.dispose(); plIM.geometry.dispose(); },
  };
  return I;
};

/* ======================= boil — буцлалтын муруй (Нукияма) ба хальсан конденсаци ======================= */
// Ус, 100 °C (Incropera A.6): шингэн/уур — ρ, μ, k, c_p, Pr, σ, h_fg. Уурын шинж хальсны T_f-ээр (шугаман ойролцоо) — сургалтын утга.
const WL = { rho: 957.9, mu: 279e-6, k: 0.680, cp: 4217, Pr: 1.76, beta: 7.5e-4, sig: 58.9e-3, hfg: 2257e3, rv: 0.5955 };
const WC = { rho: 977.5, mu: 404e-6, k: 0.663, cp: 4190 };   // конденсатын хальс (~70 °C)
const BSURF = { cu: ["Зэс, өнгөлсөн (C_sf 0.0128)", 0.0128, 1000], cus: ["Зэс, зүлгэсэн (C_sf 0.0068)", 0.0068, 1000], ss: ["Зэвэрдэггүй (C_sf 0.0132)", 0.0132, 1250] };
const HD = 0.008, HL = 0.08, HA = Math.PI * HD * HL, HC = 25, CDo = 0.010, CDi = 0.008, CLc = 1.5, EPS = 0.6;   // халаагч Ø8 × 80 мм, дулаан багтаамж Дж/К; ороомог Ø10/8, 1.5 м; цацруулалт
// T-удирдлага: T_s-ийг T_set рүү τ_c = 0.05 с-ийн экспоненциалаар түгжинэ (өндөр өсгөлттэй хаалттай хүрээ, K_p ≫ A·|dq/dT|);
// шаардлагатай чадал [0, P_max]-аас гарвал ханасан чадлаар нээлттэй хүрээ — шилжилтийн сөрөг налуутай мужид ч тогтвортой
const PMAX = 4000, TAUC = 0.05;

M.boil = (X) => {
  const P = X.p, XV = -2.6, YV = 0.6, WLV = 3.0, SV = 0.04;   // сав, усны түвшин (дм), харагдац 1 мм = 0.04 дм
  let seed = newSeed(), R1 = rng(seed), RV = rng(seed ^ 0x51ed270b), Csf = 0.0128, Ts = 100, Tsat = 100, pAbs = 101325, rvP = WL.rv, Pel = 0, trip = false, burnt = false, qNow = 0, regN = 0, dTdt = 0, qJump = 0, wasNuc = true, recB = [], dirtyB = true, PI_ = 0;
  let cond = { Q: 0, Qcap: 0, Tw: 20, Tout: 15, ho: 0, mc: 0, vent: 0, frac: 0 }, dTmax = 20, dTmin = 120, qmax = 1e6, qmin = 2e4, onb = 4;
  const gV = gate(30), gB = gate(5), gC = gate(4), m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), o3 = [0, 0, 0];
  const surf = () => BSURF[P.surf] || BSURF.cu;
  const gdr = Math.sqrt(G0 * (WL.rho - WL.rv) / WL.sig);
  /* --- буцлалтын муруй --- */
  function qNC(dT) { if (dT <= 0) return 0; const nu = WL.mu / WL.rho, al = WL.k / (WL.rho * WL.cp), Ra = G0 * WL.beta * dT * HD ** 3 / (nu * al), Nu = (0.60 + 0.387 * Ra ** (1 / 6) / (1 + (0.559 / WL.Pr) ** (9 / 16)) ** (8 / 27)) ** 2; return Nu * WL.k / HD * dT; }
  const qNB = (dT, cs) => dT <= 0 ? 0 : WL.mu * WL.hfg * gdr * (WL.cp * dT / (cs * WL.hfg * WL.Pr)) ** 3;
  const qNuc = (dT, cs) => Math.cbrt(qNC(dT) ** 3 + qNB(dT, cs) ** 3);
  function qFilm(dT) {
    if (dT <= 0) return 0; const Tf = Tsat + 273.15 + dT / 2, kv = 0.0246 + 8.0e-5 * (Tf - 373), mv = 12.0e-6 + 3.9e-8 * (Tf - 373), rv = pAbs / (461.5 * Tf), cpv = 2080;
    const hp = WL.hfg + 0.80 * cpv * dT, hc = 0.62 * (kv ** 3 * rv * G0 * (WL.rho - rv) * hp / (mv * HD * dT)) ** 0.25, Tw = Tsat + 273.15 + dT, hr = EPS * SB * (Tw ** 4 - (Tsat + 273.15) ** 4) / dT;
    return (hc + 0.75 * hr) * dT;
  }
  function curveSetup() {
    const Rp = HD / 2 * gdr, C = Rp >= 1.2 ? 0.118 : 0.12 * Rp ** -0.25;
    // уурын нягт даралтаас (идеал хий, ханасан): ρ_v = p/(R_v·T_sat) → q_max ∝ ρ_v^½, q_min ∝ ρ_v; бусад шинж 100 °C-ийнх (сургалтын хялбарчлал)
    rvP = pAbs / (461.5 * (Tsat + 273.15)) * (WL.rv / (101325 / (461.5 * 373.15)));
    qmax = C * WL.hfg * rvP * (WL.sig * G0 * (WL.rho - rvP) / rvP ** 2) ** 0.25;
    qmin = 0.09 * rvP * WL.hfg * (G0 * WL.sig * (WL.rho - rvP) / (WL.rho + rvP) ** 2) ** 0.25;
    let a = 1, b = 200; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (qNuc(m, Csf) < qmax) a = m; else b = m; } dTmax = (a + b) / 2;
    a = 10; b = 2500; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (qFilm(m) < qmin) a = m; else b = m; } dTmin = Math.max(dTmax * 1.5, (a + b) / 2);
    a = 0.1; b = 30; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (qNB(m, Csf) < qNC(m)) a = m; else b = m; } onb = (a + b) / 2;
  }
  function qOf(dT) {
    if (dT <= 0) return 0;
    if (dT < dTmax) return qNuc(dT, Csf);
    if (dT < dTmin) return qmax * (dT / dTmax) ** (Math.log(qmin / qmax) / Math.log(dTmin / dTmax));
    return qFilm(dT);
  }
  const regOf = (dT) => dT < onb ? 0 : dT < 0.55 * dTmax ? 1 : dT < dTmax ? 2 : dT < dTmin ? 3 : 4;
  const REG = ["Чөлөөт конвекц", "Цөмт: тусгаар бөмбөлөг", "Цөмт: багана, бөөгнөрөл", "Шилжилтийн буцлалт", "Хальсан буцлалт"];
  /* --- конденсац (Нуссельт, хэвтээ хоолой) + хөргөгчийн тал --- */
  function condenser(Qv) {
    const mc = Math.max(1e-4, num(P.mc, 10, 0, 40) / 1000), Tin = num(P.Tin, 15, 5, 35), cpc = 4180, Ai = Math.PI * CDi * CLc, Ao = Math.PI * CDo * CLc, Re = 4 * mc / (Math.PI * CDi * 1.0e-3);
    const hi = (Re > 2300 ? 0.023 * Re ** 0.8 * 7 ** 0.4 : 3.66 * 1.6) * 0.6 / CDi;   // ороомгийн дотор: Диттус–Белтер / ламинар (ороомгийн нэмэгдлийг 1.6 гэж, сургалтын)
    let a = Tin, b = Tsat - 0.01, Q = 0, ho = 0, Tw = Tin;
    for (let i = 0; i < 50; i++) {
      Tw = (a + b) / 2; const dw = Tsat - Tw, hp = WL.hfg + 0.68 * WC.cp * dw; ho = 0.729 * (G0 * WC.rho * (WC.rho - WL.rv) * WC.k ** 3 * hp / (WC.mu * dw * CDo)) ** 0.25;
      Q = ho * Ao * dw; const Tcm = Tin + Q / (2 * mc * cpc), r = Q - hi * Ai * (Tw - Tcm); if (r > 0) a = Tw; else b = Tw;
    }
    const Qc = Math.min(Q, Math.max(0, Qv)), frac = Q > 0 ? Qc / Q : 0;
    cond.Q = Qc; cond.Qcap = Q; cond.ho = ho; cond.mc = mc; cond.Tw = Qc > 0 ? Tw : Tin; cond.Tout = Tin + Qc / (mc * cpc); cond.vent = Math.max(0, Qv - Q); cond.frac = frac; cond.hi = hi;
  }
  /* --- халаагчийн динамик --- */
  function sim(dt) {
    const n = clamp(Math.ceil(dt / 0.002), 1, 60), h = dt / n, ek = Math.exp(-h / TAUC), Tset = num(P.Tset, 110, 100, 1100); let T0 = Ts;
    for (let i = 0; i < n; i++) {
      const dT = Ts - Tsat, q = qOf(dT);
      if (burnt || trip) Pel = 0;
      else if (P.ctrl === "T") {
        const Tn = Tset + (Ts - Tset) * ek, qn = qOf(Tn - Tsat), need = HA * qn + HC * (Tn - Ts) / h;
        if (need >= 0 && need <= PMAX) { Pel = need; Ts = Tn; qNow = qn; continue; }   // түгжигдсэн: T_s = T_set-ийн экспоненциал (тогтвортой)
        Pel = clamp(need, 0, PMAX);
      } else Pel = num(P.Pw, 0, 0, 3000);
      Ts += h * (Pel - HA * q) / HC; if (!Number.isFinite(Ts)) Ts = Tsat; Ts = clamp(Ts, Tsat - 5, 2000); qNow = q;
    }
    dTdt = lerp(dTdt, (Ts - T0) / Math.max(dt, 1e-6), 0.2);
    const r = regOf(Ts - Tsat);
    if (wasNuc && r >= 3 && P.ctrl !== "T") { qJump = Pel / HA; X.note(`Критик дулааны урсгал хэтэрлээ! q ≈ ${nf(qJump / 1000, 0)} кВт/м² — хальсан буцлалт руу үсрэв (температур огцом өснө)`, true); X.step(2); }
    wasNuc = r < 3; regN = r;
    if (!trip && !burnt && P.prot && P.ctrl !== "T" && Ts > 300) { trip = true; X.note("Хамгаалалтын реле: T_s > 300 °C — халаагчийн тэжээл тасарлаа", true); }
    if (!burnt && Ts > surf()[2]) { burnt = true; X.note(`Халаагч шатлаа (burnout, T_s > ${surf()[2]} °C)! Хамгаалалтгүй чадлын удирдлагад CHF-ээс дээш гарах аюултай`, true); }
  }
  /* ---------------- 3D ---------------- */
  X.add(X.rbox(6.8, YV, 3.4, 0.06, "#334155", { r: 0.5 }), XV, 0, 0);
  const glass = new T.Mesh(new T.BoxGeometry(6.0, 4.9, 2.6), X.glass()); glass.renderOrder = 2; X.add(glass, XV, YV + 2.45, 0);
  X.tag(glass, "Тунгалаг сав (боросиликат): ханасан ус, атмосферийн даралт");
  const waterM = keep(own(X, "#3b9ad9", { op: 0.38, r: 0.15 })); waterM.side = T.DoubleSide;
  const water = new T.Mesh(new T.BoxGeometry(5.9, WLV, 2.5), waterM); water.renderOrder = 1; X.add(water, XV, YV + WLV / 2, 0);
  X.add(X.rbox(6.2, 0.2, 2.8, 0.04, "#475569", { m: 0.4 }), XV, YV + 4.9, 0);
  const YH = YV + 1.0, RH = HD / 2 * 1000 * SV, LH = HL * 1000 * SV;
  const heatM = keep(own(X, "#b87333", { m: 0.7, r: 0.35, e: "#000000", ei: 1 }));
  const heater = new T.Mesh(new T.CylinderGeometry(RH, RH, LH, 28), heatM); heater.rotation.z = Math.PI / 2; X.add(heater, XV, YH, 0);
  X.tag(heater, "Хэвтээ халаагч цилиндр Ø8 × 80 мм (A = 20.1 см²), гадаргуугийн 3 термопар — T_s");
  [-1, 1].forEach((s) => { const lead = X.cyl(0.06, 0.06, 1.0, "#1f2937"); lead.rotation.z = Math.PI / 2; X.add(lead, s > 0 ? XV + LH / 2 + 1.0 : XV - LH / 2, YH, 0); });
  const filmM = keep(new T.MeshBasicMaterial({ color: X.col("#f1f5f9"), transparent: true, opacity: 0.5, depthWrite: false }));
  const film = new T.Mesh(new T.CylinderGeometry(RH * 1.55, RH * 1.55, LH * 1.02, 24, 1, true), filmM); film.rotation.z = Math.PI / 2; film.visible = false; X.add(film, XV, YH, 0);
  X.tag(film, "Уурын хальс: шингэн гадаргууд хүрэхгүй — дулаан уурын давхаргаар дамжиж (k_v бага) дамжуулалт огцом буурна");
  const coilG = new T.TubeGeometry(new T.CatmullRomCurve3(helixPts(0.42, 6, 0.02, 18).map((p) => new T.Vector3(p.y * 4.2 - 2.1, p.x, p.z))), 300, 0.06, 8, false);
  const coil = new T.Mesh(coilG, X.mat("#c2703d", { m: 0.85, r: 0.3 })); X.add(coil, XV, YV + 4.15, 0);
  X.tag(coil, "Хөргөх ороомог (зэс Ø10/8 мм, 1.5 м): гадаргуу дээр хальсан конденсаци (Нуссельт)");
  const NBb = LOW() ? 350 : 900, bub = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), keep(own(X, "#ffffff", { op: 0.55, r: 0.1 })), NBb); bub.renderOrder = 3; bub.frustumCulled = false; X.add(bub, XV, 0, 0);
  const bx = new Float32Array(NBb), by = new Float32Array(NBb), bz = new Float32Array(NBb), br = new Float32Array(NBb), bv = new Float32Array(NBb), bp = new Float32Array(NBb); let bAcc = 0, bHead = 0;
  for (let i = 0; i < NBb; i++) { by[i] = -1; m4.makeScale(0, 0, 0); bub.setMatrixAt(i, m4); }
  const ND = 40, drop = new T.InstancedMesh(new T.SphereGeometry(0.035, 8, 6), keep(own(X, "#bfe3ff", { op: 0.8 })), ND); drop.frustumCulled = false; X.add(drop, XV, 0, 0);
  const dx = new Float32Array(ND), dy = new Float32Array(ND), dv = new Float32Array(ND); let dAcc = 0, dHead = 0; for (let i = 0; i < ND; i++) { dy[i] = -1; drop.setMatrixAt(i, m4); }
  // багажууд
  const tc = X.device({ w: 2.3, h: 1.6, d: 1.0, color: "#0f172a", screen: { w: 2.1, h: 1.14, y: 0.92, px: 460, bg: "#03140c" }, label: "ТЕРМОПАР · 5 СУВАГ", labelColor: "#94a3b8", labelY: 0.17 }); X.add(tc.g, 1.6, 0, 2.3, -0.25);
  const wm = X.device({ w: 2.0, h: 1.3, d: 1.0, color: "#1f2937", screen: { w: 1.8, h: 0.8, y: 0.8, px: 420, bg: "#100a00", fg: "#fbbf24" }, label: "ЧАДАЛ · ХАМГААЛАЛТ", labelColor: "#94a3b8", labelY: 0.17 }); X.add(wm.g, -6.6, 0, 2.3, 0.3);
  const lamp = new T.Mesh(new T.SphereGeometry(0.1, 12, 10), keep(own(X, "#7f1d1d", { e: "#ef4444", ei: 0 }))); lamp.position.set(0.75, 0.3, 0.52); wm.g.add(lamp);
  X.tag(wm.g, "Ваттметр (V·I) ба хамгаалалтын реле (T_s > 300 °C)", () => I.onAction("rst"));
  const rot = X.cyl(0.14, 0.14, 2.4, X.glass(), { seg: 16 }); rot.renderOrder = 2; X.add(rot, 1.0, 0.2, -0.6);
  const flt = X.cyl(0.11, 0.02, 0.14, "#dc2626", { m: 0.4 }); X.add(flt, 1.0, 0.3, -0.6); X.tag(rot, "Ротаметр: хөргөх усны зарцуулалт ṁ_c, г/с");
  X.wire([1.0, 2.6, -0.6], [XV + 2.1, YV + 4.15, 0], "#1d4ed8", { sag: -0.3, r: 0.05 }); X.wire([XV - 2.1, YV + 4.15, 0], [XV - 3.6, YV + 4.6, -0.9], "#dc2626", { sag: 0.2, r: 0.05 });
  const bd = board(X, 5.0, 3.2, { y: 1.3, px: 1024 }); X.add(bd.g, 3.6, 0, -2.6); X.tag(bd.g, "Самбар: буцлалтын муруй q–ΔT_e (log–log), конденсацын баланс");
  const lbl = X.label("", heater, { cls: "big" });
  function emit(dt) {
    const r = burnt ? -1 : regN, f = clamp(qNow / qmax, 0, 1.2); let rate = 0, r0 = 0.04, vy0 = 2.0;
    if (r === 1) { rate = 25 + 220 * f; r0 = 0.035; } else if (r === 2) { rate = 160 + 520 * f; r0 = 0.05 + 0.06 * f; vy0 = 2.6; } else if (r === 3) { rate = 60; r0 = 0.16; vy0 = 2.4; } else if (r === 4) { rate = 7; r0 = 0.3; vy0 = 2.2; }
    if (LOW()) rate *= 0.4;
    bAcc += rate * dt; let k = 0;
    while (bAcc >= 1 && k < 40) {
      bAcc -= 1; k++; const i = bHead; bHead = (bHead + 1) % NBb;
      const site = r === 4 ? (Math.floor(RV() * 3) - 1) * LH * 0.33 + (RV() - 0.5) * 0.15 : (RV() - 0.5) * LH * 0.95;
      bx[i] = site; by[i] = YH + RH * (r === 4 ? 1.5 : 1.0); bz[i] = (RV() - 0.5) * RH * 1.4; br[i] = r0 * (0.6 + 0.8 * RV()); bv[i] = vy0 * (0.8 + 0.4 * RV()); bp[i] = RV() * 6;
    }
    if (bAcc > 5) bAcc = 0;
    const top = YV + WLV - 0.04;
    for (let i = 0; i < NBb; i++) {
      if (by[i] < 0) continue;
      by[i] += bv[i] * dt; br[i] *= 1 + 0.25 * dt; bp[i] += dt * 7;
      if (by[i] > top) { by[i] = -1; m4.makeScale(0, 0, 0); bub.setMatrixAt(i, m4); continue; }
      const s = br[i]; v3.set(bx[i] + Math.sin(bp[i]) * 0.03, by[i], bz[i] + Math.cos(bp[i]) * 0.03); s3.set(s, s * (r >= 3 ? 0.75 : 1), s); m4.compose(v3, q4, s3); bub.setMatrixAt(i, m4);
    }
    bub.instanceMatrix.needsUpdate = true;
    const mrate = cond.Q / WL.hfg * 1000; dAcc += clamp(mrate * 6, 0, 30) * dt; k = 0;   // г/с → харагдах дусал
    while (dAcc >= 1 && k < 5) { dAcc -= 1; k++; const i = dHead; dHead = (dHead + 1) % ND; dx[i] = (RV() - 0.5) * 4; dy[i] = YV + 3.7; dv[i] = 0; }
    for (let i = 0; i < ND; i++) { if (dy[i] < 0) continue; dv[i] += 30 * dt; dy[i] -= dv[i] * dt; if (dy[i] < YV + WLV) { dy[i] = -1; m4.makeScale(0, 0, 0); } else m4.makeTranslation(dx[i], dy[i], 0.3); drop.setMatrixAt(i, m4); }
    drop.instanceMatrix.needsUpdate = true;
  }
  function drawBoard() {
    const csN = surf()[1];
    bd.scr.set((c, W_, H) => {
      txt(c, `Буцлалтын муруй (Нукияма), ус ${nf(pAbs / 1000, 1)} кПа`, 16, 24, { f: F(23, 800), mw: 640 });
      const th = [], tn = [];
      for (let i = 0; i <= 140; i++) { const dT = 10 ** (0 + 3.2 * i / 140); th.push([dT, Math.max(1e3, qOf(dT))]); }
      for (let i = 0; i <= 60; i++) { const dT = 10 ** (0.3 + 1.4 * i / 60); tn.push([dT, Math.max(1e3, qNuc(dT, csN))]); }
      const meas = recB.map((q) => [q.dT, q.q * 1000]);
      const g = gplot(c, 6, 40, 640, H - 44, [{ pts: th, c: "#94a3b8", w: 2, dash: [8, 6] }, { pts: tn, c: "#c4b5fd", w: 2 }, { pts: meas, c: "#2563eb", dots: 6, line: false }, { pts: [[Math.max(1, Ts - Tsat), Math.max(1e3, qNow)]], c: "#e11d48", dots: 9, line: false }],
        { xr: [1, 1500], yr: [1e3, 3e6], lx: true, ly: true, xl: "ΔT_e = T_s − T_sat, K", yl: "q, Вт/м²", fs: 17, lines: [{ y: qmax, c: "#e11d48" }, { y: qmin, c: "#f59e0b" }] });
      txt(c, `q_max ≈ ${nf(qmax / 1000, 0)} кВт/м²`, g.X0 + 8, g.sy(qmax) - 14, { f: F(16, 800), c: "#e11d48", halo: "#fff" });
      txt(c, `q_min ≈ ${nf(qmin / 1000, 1)}`, g.X0 + g.pw - 8, g.sy(qmin) + 16, { f: F(16, 800), c: "#b45309", halo: "#fff", a: "right" });
      [["чөлөөт", 2.2, 5e3], ["цөмт", Math.max(onb * 1.6, 7), 2.2e5], ["шилжилт", Math.sqrt(dTmax * dTmin), 1.1e5], ["хальсан", Math.min(1100, dTmin * 3), 1.4e4]].forEach(([t, xx, yy]) => txt(c, t, g.sx(xx), g.sy(yy), { f: F(17, 800), c: "#334155", a: "center", halo: "#fff" }));
      const x2 = 668, rows = [["Горим", REG[burnt ? 4 : regN]], ["T_s · ΔT_e", `${nf(Ts, 1)} °C · ${nf(Ts - Tsat, 1)} K`], ["q · h", `${nf(qNow / 1000, 1)} кВт/м² · ${nf(qNow / Math.max(0.1, Ts - Tsat) / 1000, 2)}`], ["P_эл", `${nf(Pel, 0)} Вт`], ["Q_конд (ṁc_pΔT)", `${nf(cond.Q, 0)} Вт`], ["h_o Нуссельт", `${nf(cond.ho, 0)} Вт/м²К`], ["Агаарт гарах уур", `${nf(cond.vent, 0)} Вт`]];
      rows.forEach(([a, b], i) => { txt(c, a, x2, 52 + i * 52, { f: F(17, 600), c: "#475569" }); txt(c, b, x2, 74 + i * 52, { f: FM(18, 800) }); });
    });
  }
  function drawInst() {
    const n = (v) => v + 0.15 * RV.g();
    tc.scr.set((c) => { const L_ = [["T_s", Ts], ["T_sat", Tsat], ["T_w ор.", cond.Tw], ["T_in", num(P.Tin, 15)], ["T_out", cond.Tout]]; L_.forEach(([a, v], i) => { txt(c, a, 14, 26 + i * 44, { f: FM(22, 700), c: "#93c5fd" }); txt(c, `${nf(n(v), 1)} °C`, 446, 26 + i * 44, { f: FM(26, 800), c: i === 0 && Ts > 250 ? "#fca5a5" : "#7dffb2", a: "right" }); }); });
    const V = Math.sqrt(Pel * 18), Ia = V / 18;
    wm.scr.set([burnt ? "ХАЛААГЧ ШАТСАН" : trip ? "РЕЛЕ ТАСАРСАН" : `P = ${nf(Pel, 0)} Вт`, `${nf(V, 0)} В · ${nf(Ia, 2)} А`]);
    lamp.material.emissiveIntensity = trip || burnt ? 2.5 : 0;
  }
  function record() {
    if (burnt) return X.note("Халаагч шатсан — «Шинэ халаагч»", true);
    if (Math.abs(dTdt) > 0.08) return X.note(`Тогтворжоогүй (dT/dt = ${nf(dTdt, 2)} K/с) — хүлээгээд бүртгэнэ`, true);
    const dT = (Ts + 0.15 * R1.g()) - Tsat, q = Pel / HA * (1 + 0.004 * R1.g()), Qc = cond.mc * 4180 * (cond.Tout - num(P.Tin, 15)) * (1 + 0.01 * R1.g()), bal = Pel > 1 ? (Pel - Qc) / Pel * 100 : 0;
    const e = { key: P.surf, P: +Pel.toFixed(1), dT: +dT.toFixed(2), q: +(q / 1000).toFixed(3), r: regN, Qc: +Qc.toFixed(1), Tw: +cond.Tw.toFixed(2), mc: +(cond.mc * 1000).toFixed(2), qc: +((Qc) / (Math.PI * CDo * CLc * Math.max(cond.frac, 1e-3))).toFixed(1) };
    recB.push(e); if (recB.length > 60) recB.shift();
    X.row([Math.round(Pel), +Ts.toFixed(1), e.dT, e.q, +(e.q / Math.max(0.1, dT)).toFixed(3), REG[regN], e.mc, +(cond.Tout - num(P.Tin, 15)).toFixed(2), e.Qc, +bal.toFixed(1)]);
    X.plot(0, Math.max(0.1, e.dT), e.q); X.step(0); if (regN >= 1 && regN <= 2) X.step(1);
    const Dk = recB.filter((q) => q.key === P.surf); if (Dk.some((q) => q.r === 3) && Dk.some((q) => q.r === 4)) X.step(3);   // шилжилтийн (сөрөг налуу) ба хальсан цэг
    if (new Set(Dk.filter((q) => q.Qc > 20).map((q) => q.mc)).size >= 2) X.step(4); dirtyB = true;
  }
  function evaluate() {
    const D = recB.filter((q) => q.key === P.surf), nb = D.filter((q) => (q.r === 1 || q.r === 2) && q.dT > 3);
    if (nb.length < 3) return X.note("Цөмт буцлалтын мужид ≥ 3 тогтвортой цэг бүртгэнэ үү", true);
    const cs = nb.map((q) => WL.cp * q.dT / (WL.hfg * WL.Pr) * Math.cbrt(WL.mu * WL.hfg * gdr / (q.q * 1000))), cm = cs.reduce((a, b) => a + b, 0) / cs.length;
    const lf = X.linfit(nb.map((q) => [Math.log10(q.dT), Math.log10(q.q)])), csN = surf()[1];
    const cnd = D.filter((q) => q.Qc > 20), hoM = cnd.length ? cnd[cnd.length - 1].qc / Math.max(0.5, Tsat - cnd[cnd.length - 1].Tw) : NaN;
    let sc = 100; const bad = [];
    if (burnt) { sc -= 40; bad.push("халаагч шатсан (CHF-ээс дээш чадлаар хамгаалалтгүй)"); }
    if (!qJump && P.ctrl !== "T") { sc -= 10; bad.push("критик урсгалыг туршилтаар тогтоогоогүй"); }
    if (!D.some((q) => q.r === 4)) { sc -= 10; bad.push("хальсан буцлалтын цэг бүртгээгүй (T-удирдлагаар хүрнэ)"); }
    if (!D.some((q) => q.r === 3)) { sc -= 5; bad.push("шилжилтийн мужийн (dq/dT < 0) цэг бүртгээгүй — T-удирдлагаар ΔT_max…ΔT_min-д тогтооно"); }
    if (!cnd.length) { sc -= 10; bad.push("конденсацын дулааны балансыг хэмжээгүй"); }
    sc = clamp(Math.round(sc), 0, 100); X.step(5);
    X.result(`<b>Буцлалт (${esc(surf()[0])}):</b> цөмт мужийн log q – log ΔT налалт <b>${lf ? nf(lf.a, 2) : "—"}</b> (Розенов: 3); тооцсон C<sub>sf</sub> = <b>${nf(cm, 4)}</b> (лавлах ${csN}) — гадаргуугийн бүдүүлэг, хуучралтаас хамаарна.` +
      tbl(["Хэмжигдэхүүн", "Туршилт", "Онол"], [["q_max (CHF), кВт/м²", qJump ? nf(qJump / 1000, 0) : "—", `${nf(qmax / 1000, 0)} (Зубер/Линхард)`], ["ΔT_e (CHF), K", "—", nf(dTmax, 1)], ["q_min (Лейденфрост), кВт/м²", "—", nf(qmin / 1000, 1)], ["ΔT_e (q_min), K", "—", nf(dTmin, 0)], ["h_o конденсац, Вт/м²К", nf(hoM, 0), `${nf(cond.ho, 0)} (Нуссельт)`]]) +
      `Чадлаар удирдахад CHF-ийн дараа ажлын цэг цөмт муруйгаас хальсан муруй руу хэвтээ үсэрч ΔT хэдэн зуу K болдог (burnout) — иймээс уурын зуух, реакторт CHF-ийн нөөцийг (DNBR) хянадаг; температураар удирдвал шилжилтийн муж (сөрөг налалт) тогтвортой ажиглагдана. Буурахад хальс q<sub>min</sub>-д тасарна (гистерезис). ` + (bad.length ? `<b>Анхаар:</b> ${esc(bad.join("; "))}. ` : "") + `<b>Оноо: ${sc}/100.</b>`);
  }
  function setup() { R1 = rng(seed); RV = rng(seed ^ 0x51ed270b); Csf = surf()[1] * clamp(1 + 0.1 * R1.g(), 0.75, 1.3); const ub = P.patm === "ub"; Tsat = ub ? 95.3 : 100; pAbs = ub ? 86.0e3 : 101325; curveSetup(); }
  const I = {
    title: "Буцлалтын дулаан солилцоо: q–ΔT муруй, критик урсгал, хальсан конденсаци",
    goal: "Хэвтээ халаагч цилиндрийн чадлыг шатлан нэмж <b>буцлалтын муруйг</b> (Нукияма) байгуулах: <b>чөлөөт конвекц</b> → <b>цөмт буцлалт</b> (Розенов, C<sub>sf</sub>-г олох) → <b>критик дулааны урсгал</b> (Зубер/Линхард) → <b>хальсан буцлалт</b> (Бромли); чадал ба температураар удирдахын ялгаа, хамгаалалтын ач холбогдлыг ойлгох; хөргөх ороомог дээрх <b>Нуссельтийн хальсан конденсаци</b>, савны <b>дулааны балансыг</b> шалгах.",
    kit: ["Тунгалаг боросиликат сав (ханасан ус, атмосферийн даралт)", "Хэвтээ халаагч Ø8 × 80 мм (зэс/зэвэрдэггүй бүрхүүл), 3 гадаргуун термопар", "Тэжээлийн блок 0–3 кВт, ваттметр, T_s > 300 °C хамгаалалтын реле", "Зэс хөргөх ороомог Ø10/8 мм, 1.5 м; ротаметр 0–40 г/с; оролт/гаралтын термопар", "5 сувгийн термопарын хэмжүүр"],
    theory: "<p><b>Чөлөөт конвекц (Черчилль–Чу):</b> Nu<sub>D</sub> = {0.60 + 0.387·Ra<sup>1/6</sup>/[1 + (0.559/Pr)<sup>9/16</sup>]<sup>8/27</sup>}².</p>" +
      "<p><b>Цөмт буцлалт (Розенов):</b> q = μ<sub>l</sub>h<sub>fg</sub>·[g(ρ<sub>l</sub> − ρ<sub>v</sub>)/σ]<sup>1/2</sup>·[c<sub>p,l</sub>ΔT<sub>e</sub>/(C<sub>sf</sub>h<sub>fg</sub>Pr<sub>l</sub><sup>n</sup>)]³, ус n = 1. C<sub>sf</sub> гадаргуу–шингэний хосоос хамаарна (±25 % тархалт).</p>" +
      "<p><b>Критик урсгал (Зубер, Линхард–Дир):</b> q<sub>max</sub> = C·h<sub>fg</sub>ρ<sub>v</sub>[σg(ρ<sub>l</sub> − ρ<sub>v</sub>)/ρ<sub>v</sub>²]<sup>1/4</sup>, том цилиндр (R′ ≥ 1.2) C = 0.118, Зубер π/24 ≈ 0.131. <b>Хамгийн бага урсгал:</b> q<sub>min</sub> = 0.09ρ<sub>v</sub>h<sub>fg</sub>[gσ(ρ<sub>l</sub> − ρ<sub>v</sub>)/(ρ<sub>l</sub> + ρ<sub>v</sub>)²]<sup>1/4</sup>. Даралт буурахад (Улаанбаатар ≈ 86 кПа) T<sub>sat</sub> ба ρ<sub>v</sub> = p/(R<sub>v</sub>T<sub>sat</sub>) буурч q<sub>max</sub> ∝ ρ<sub>v</sub><sup>1/2</sup> ≈ 7 % багасна; σ, h<sub>fg</sub>, шингэний шинжийг 100 °C-ийнхээр авсан (сургалтын хялбарчлал).</p>" +
      "<p><b>Хальсан буцлалт (Бромли):</b> Nu<sub>D</sub> = 0.62[g(ρ<sub>l</sub> − ρ<sub>v</sub>)h′<sub>fg</sub>D³/(ν<sub>v</sub>k<sub>v</sub>ΔT<sub>e</sub>)]<sup>1/4</sup>, h′<sub>fg</sub> = h<sub>fg</sub> + 0.80c<sub>p,v</sub>ΔT<sub>e</sub>; цацрал h<sub>rad</sub> = εσ(T<sub>s</sub>⁴ − T<sub>sat</sub>⁴)/ΔT<sub>e</sub>, h ≈ h<sub>conv</sub> + ¾h<sub>rad</sub>. Шилжилтийн мужийг log–log интерполяцаар. <b>Удирдлагын тогтвортой байдал:</b> C·dT<sub>s</sub>/dt = P − A·q(T<sub>s</sub>); шилжилтийн мужид dq/dT &lt; 0 тул чадлын удирдлага тогтворгүй (CHF-ээс үсрэнэ). T-удирдлага нь өндөр өсгөлттэй хаалттай хүрээ (K<sub>p</sub> &gt; A·|dq/dT|, τ<sub>c</sub> ≈ 0.05 с) — ажлын цэгийг сөрөг налуутай мужид барьж хэмжих боломж олгоно (Дрю ба Мюллер, 1937).</p>" +
      "<p><b>Хальсан конденсац (Нуссельт, хэвтээ хоолой):</b> h<sub>D</sub> = 0.729[gρ<sub>l</sub>(ρ<sub>l</sub> − ρ<sub>v</sub>)k<sub>l</sub>³h′<sub>fg</sub>/(μ<sub>l</sub>(T<sub>sat</sub> − T<sub>w</sub>)D)]<sup>1/4</sup>, h′<sub>fg</sub> = h<sub>fg</sub> + 0.68c<sub>p,l</sub>ΔT. <b>Баланс:</b> P<sub>эл</sub> = Q<sub>конд</sub> + Q<sub>уур</sub> + Q<sub>алдагдал</sub>, Q<sub>конд</sub> = ṁ<sub>c</sub>c<sub>p</sub>(T<sub>out</sub> − T<sub>in</sub>). Шинж чанар 100 °C-ийн (Incropera A.6) — сургалтын утга.</p>",
    safety: "Халаагчийг заавал усанд бүрэн живсэн үед асаана (агаарт шатна); хамгаалалтын релег унтраах нь зөвхөн багшийн хяналтад; хальсан буцлалтад халаагч улайсч, сав хагарах аюултай — хамгаалалтын хаалт; уур, буцалж буй уснаас түлэгдэхээс сэргийлж бээлий, нүдний шил; хөргөх усыг халаагчаас өмнө нээнэ.",
    steps: ["Хөргөх усыг нээж, бага чадлаас эхлэн тогтворжуулж бүртгэнэ", "Чөлөөт конвекц ба цөмт буцлалтын цэгүүдийг бүртгэнэ", "Хамгаалалт асаалттай чадлыг нэмж CHF-ийг илрүүлнэ", "Температурын удирдлагаар шилжилтийн ба хальсан мужийг бүртгэнэ", "Хөргөх усны зарцуулалтыг өөрчилж конденсаци, балансыг шалгана", "C_sf, q_max, h_o-г онолтой тулгаж дүгнэнэ"],
    params: [
      { k: "surf", n: "Халаагчийн гадаргуу", opts: Object.entries(BSURF).map(([k, v]) => [k, v[0]]), v: "cu" },
      { k: "ctrl", n: "Удирдлага", opts: [["P", "Чадлаар (P)"], ["T", "Гадаргуун T-ээр"]], v: "P" },
      { k: "Pw", n: "Халаагчийн чадал P", u: "Вт", min: 0, max: 3000, step: 10, v: 100 },
      { k: "Tset", n: "T_s тохиргоо (T-удирдлага)", u: "°C", min: 100, max: 1100, step: 1, v: 110 },
      { k: "prot", n: "Хамгаалалтын реле (300 °C)", bool: true, v: true },
      { k: "mc", n: "Хөргөх ус ṁ_c", u: "г/с", min: 0, max: 40, step: 0.5, v: 10 },
      { k: "Tin", n: "Хөргөх усны T_in", u: "°C", min: 5, max: 30, step: 1, v: 15 },
      { k: "patm", n: "Агаарын даралт", opts: [["sea", "101.3 кПа (T_sat 100 °C)"], ["ub", "≈ 86 кПа, УБ (95.3 °C)"]], v: "sea" },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["1", "1×"], ["5", "5×"], ["20", "20×"]], v: "1" },
    ],
    actions: [{ k: "rec", n: "Тогтвортой цэг бүртгэх", icon: "rec", pri: true }, { k: "rst", n: "Релег сэргээх", icon: "check" }, { k: "new", n: "Шинэ халаагч", icon: "reset" }, { k: "eval", n: "Тооцоолж дүгнэх", icon: "board" }, { k: "clr", n: "Бүртгэл цэвэрлэх", icon: "reset" }],
    chart: { x: "ΔT_e = T_s − T_sat, K", y: "q, кВт/м² (log)", type: "scatter", logy: true, series: [{ n: "хэмжсэн", c: "#2563eb" }] },
    cols: ["P, Вт", "T_s, °C", "ΔT_e, K", "q, кВт/м²", "h, кВт/м²К", "Горим", "ṁ_c, г/с", "ΔT_c, K", "Q_конд, Вт", "Баланс, %"],
    view: { pos: [-0.8, 5.2, 13.8], target: [-0.6, 2.7, 0] },
    reset() { seed = newSeed(); setup(); Ts = Tsat; Pel = 0; PI_ = 0; trip = false; burnt = false; qNow = 0; regN = 0; dTdt = 0; qJump = 0; wasNuc = true; recB = []; bAcc = dAcc = 0; for (let i = 0; i < NBb; i++) by[i] = -1; for (let i = 0; i < ND; i++) dy[i] = -1; X.plotClear(); X.result(null); dirtyB = true; },
    onParam(k) {
      if (k === "surf" || k === "patm") { const ts0 = Tsat; setup(); Ts += Tsat - ts0; X.plotClear(); recB.filter((q) => q.key === P.surf).forEach((q) => X.plot(0, Math.max(0.1, q.dT), q.q)); }
      if (k === "ctrl") wasNuc = regOf(Ts - Tsat) < 3;
      dirtyB = true;
    },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "rst") { if (burnt) return X.note("Халаагч шатсан — шинээр солино", true); if (Ts > 250) return X.note("T_s хэт өндөр — хөрөхийг хүлээнэ", true); trip = false; X.note("Реле сэргээлээ — чадлыг бага утгаас эхлүүлнэ үү"); }
      else if (k === "new") { burnt = false; trip = false; Ts = Tsat; wasNuc = true; heatM.color.copy(X.col("#b87333")); X.note("Шинэ халаагч суулгалаа"); }
      else if (k === "eval") evaluate();
      else if (k === "clr") { recB = []; X.clearRows(); X.plotClear(); X.result(null); dirtyB = true; }
      dirtyB = true;
    },
    tick(dt) {
      dt = Math.min(dt, 0.05); const sp = clamp(num(P.spd, 1, 1, 20), 1, 20);
      sim(dt * sp);
      if (gC(dt)) { const Qv = Math.max(0, HA * qNow - 1.2 * (Tsat - 20)); condenser(Qv); }
      if (!gV(dt)) return;
      emit(1 / 30);
      const t = clamp((Ts - 480) / 520, 0, 1); heatM.emissive.setRGB(t, t * t * 0.35, 0); heatM.emissiveIntensity = burnt ? 0 : 1.6 * t; if (burnt) heatM.color.setRGB(0.05, 0.05, 0.05);
      film.visible = !burnt && regN >= 3; if (film.visible) { const w = 1 + 0.06 * Math.sin(performance.now() / 180); film.scale.set(w, 1, w); filmM.opacity = regN === 4 ? 0.5 : 0.28; }
      flt.position.y = 0.3 + clamp(num(P.mc, 10, 0, 40) / 40, 0, 1) * 2.0;
      if (gB(dt)) { drawBoard(); drawInst(); setL(lbl, `${REG[burnt ? 4 : regN]} · ΔT_e = ${nf(Ts - Tsat, 1)} K`); }
    },
    read() { return [["T_s", nf(Ts, 1), "°C"], ["ΔT_e", nf(Ts - Tsat, 1), "K"], ["q", nf(qNow / 1000, 1), "кВт/м²"], ["P_эл", nf(Pel, 0), "Вт"], ["Горим", burnt ? "шатсан" : REG[regN], ""], ["q_max (онол)", nf(qmax / 1000, 0), "кВт/м²"], ["Q_конд", nf(cond.Q, 0), "Вт"], ["dT_s/dt", nf(dTdt, 2), "K/с"]]; },
    busy: () => !burnt && Math.abs(dTdt) > 0.08,
    snap: () => ({ seed, Ts, trip, burnt, qJump, recB: recB.slice(-40) }),
    load(s) {
      if (!s || typeof s !== "object") return;
      const sd = num(s.seed, seed, 0, 2 ** 32) >>> 0; if (sd !== seed) { seed = sd; setup(); }
      Ts = num(s.Ts, Tsat, 90, 2000); trip = !!s.trip; burnt = !!s.burnt; qJump = num(s.qJump, 0, 0, 1e7); wasNuc = regOf(Ts - Tsat) < 3;
      const n0 = recB.length; recB = cleanRecs(s.recB, [["P", 0, 4000], ["dT", -10, 2000], ["q", -10, 1e4], ["r", 0, 4], ["Qc", -1e4, 1e4], ["Tw", 0, 200], ["mc", 0, 40], ["qc", -1e6, 1e7]]).map((q) => ({ ...q, key: pick(q.key, Object.keys(BSURF), "cu"), r: clamp(q.r | 0, 0, 4) }));
      if (n0 !== recB.length) { X.plotClear(); recB.filter((q) => q.key === P.surf).forEach((q) => X.plot(0, Math.max(0.1, q.dT), q.q)); } dirtyB = true;
    },
    dispose() { coilG.dispose(); for (const m of [waterM, heatM, filmM, bub.material, drop.material, lamp.material]) m.dispose(); },
  };
  return I;
};

L.sim("meng", (X, mode, sub) => (M[mode] || M.design)(X, sub));
})();
