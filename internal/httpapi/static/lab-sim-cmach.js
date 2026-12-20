/* surgalt.mn — лабораторийн хөдөлгүүр «cmach»: зам, барилгын машин — ажлын тоног төхөөрөмжийн механик ба хөрс–машины харилцан үйлчлэл
   (их сургуулийн «Барилга, замын машин», «Газар шорооны машины онол» хөтөлбөрийн түвшин; ангилал roadmach, 1-р хөдөлгүүр).
   exc    — гидравлик экскаватор: цилиндрийн урт → үений өнцөг (косинусын теорем), шанагын 4 холбоост механизм, шүдний траектор,
            ISO 6015 шанага ба ишний ухах хүч, ISO 7135 ажлын бүсийн хэмжээс, Зелениний k₁·b·h эсэргүүцэл → цилиндрийн даралт ба хавхлага,
            heightmap-аас хөрс хасах, дүүргэлтийн коэффициент, мөчлөг → м³/ц (самосвал зөвхөн ачих цэг — иж бүрдлийн тохируулга биш)
   dozer  — гинжит бульдозер: W = k·b·h + V·γ·(μ₂ + μ₁·cos²α) + G·f, зүтгэх хүч–гулсалт T = T_max(1 − e^(−δ/δ₀)), T_max = A·c + G·tanφ,
            гидротрансформаторын шинж, динамометрээр зүтгэх чадлын оновчтой гулсалт, призм SAE J1265, хажуугийн алдагдал, бүтээмж
   grader — автогрейдер: хутганы ирмэгийн шугамын геометр (β, α, хажуу гаргалт, хоёр талын өргөлт), тэнхлэгүүдийн дунджлах нөлөө,
            зүсэлт–дүүргэлт–далангийн баланс, хажуугийн хүч ↔ урд дугуйн налалт, хөндлөн налуу, 3 м шугамын завсар, нэвтрэлтийн тоо
   roller — нэг бөмбөрт доргиурт индүү: ρ(N) = ρ_lim − (ρ_lim − ρ₀)·e^(−kN), k ~ далайц, цохилтын алхам, чийг, давхаргын зузаан;
            бөмбөр–хөрсний 2 масст загвар (салалттай) → CMV = C·A₂/A₁, ½f үсрэлт, асфальтын хөрөлт ба нягтруулах температурын цонх
   paver  — асфальт дэвсэгч: хөвөгч хавтангийн 1-р эрэмбийн хариу dt/dx = (t_ss − t)/L, хүчний тэнцвэр (жин, хольцын урвал, толгойн даралт),
            шнекийн өмнөх түвшний тохируулга, бункер–самосвалын уялдаа, зогсолтын хотгор, урьдчилсан нягт ба өнхрүүлгийн суулт, T-ийн сегрегаци
   Харьцуулж уншсан, давхардуулаагүй: mine.load/haul (иж бүрдэл, флот), tens.proctor (лабораторийн Проктор — энд ρ_max зөвхөн лавлах утга),
   road.asph (жор, гиратор), road.iri (IRI, quarter-car), veh/vtest (дугуй–замын зүтгэлт), cmsys (гидросхем, кран, дизель, элэгдэл, тогтворжилт).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; машиныг масштабтай диорамаар (горим бүрийн K = дм/м).
   Санамсаргүй тоо — зөвхөн seed-тэй mulberry32. Кадр бүрд геометр, материал, массив үүсгэхгүй; heightmap-ийн зөвхөн position/normal/color
   attribute-ийг шинэчилнэ. Машины хэмжээс, коэффициентүүд — тодорхой үйлдвэрлэгчийн бус, «сургалтын утга» (theory-д тэмдэглэв). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE; if (!T) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GV = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const mt = (X, c, o) => (typeof c === "string" ? X.mat(c, o || {}) : c);
// төвтэй цилиндр (тэнхлэг "x" | "y" | "z") ба төвтэй хайрцаг
const cylA = (X, r, len, c, ax = "y", seg = 18, r2) => { const g = new T.CylinderGeometry(r2 ?? r, r, len, seg); if (ax === "x") g.rotateZ(Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); return new T.Mesh(g, mt(X, c)); };
const boxC = (X, w, h, d, c) => new T.Mesh(new T.BoxGeometry(w, h, d), mt(X, c));
// хавтгай дүрсийг (xy) z тэнхлэгээр зузаалж төвд нь байрлуулна
const slab = (X, pts, depth, c, bev = 0.02) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -depth / 2); return new T.Mesh(g, mt(X, c)); };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const low = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// хамтрагчийн массивыг шүүх: тоон массив, урт хязгаартай
const arrN = (a, max) => (Array.isArray(a) ? a.slice(0, max).map((v) => fin(+v, 0)) : []);
// хүснэгтээс түлхүүрээр (Object.hasOwn — "constructor" г.м. утгаас хамгаална)
const pickT = (tb, k, d) => (k != null && Object.hasOwn(tb, String(k)) ? tb[String(k)] : tb[d]);
// heightmap-ийн өөрчлөлтийг сийрэг, см-ээр хадгална: [индекс, Δсм, …]
// Сийрэг [индекс, Δсм, …] нь өөрчлөгдсөн оройн тоо N/2-оос их бол (16000 тоонд багтахгүй) бүх оройг индексгүйгээр илгээнэ:
// {d: [Δсм × N]} — ингэснээр урт нь тодорхой (N), таслагдахгүй. hmUnpack хоёр хэлбэрийг хоёуланг нь уншиж, урт/индексийг шалгана.
function hmPack(F, K) { let nz = 0; for (let v = 0; v < F.N; v++) if (Math.round((F.H[v] - F.H0[v]) / K * 100)) nz++;
  if (nz * 2 <= F.N) { const out = []; for (let v = 0; v < F.N; v++) { const d = Math.round((F.H[v] - F.H0[v]) / K * 100); if (d) out.push(v, d); } return out; }
  const d = new Array(F.N); for (let v = 0; v < F.N; v++) d[v] = Math.round((F.H[v] - F.H0[v]) / K * 100); return { n: F.N, d }; }
// хамтрагчийн өгөгдлийг түр массивт задалж, зөвхөн өөрчлөгдсөн баганын мужийг (mark) шинэчилнэ — давтан load хурдан
function hmUnpack(F, K, a, lo, hi) { const tg = F._t || (F._t = new Float32Array(F.N)); tg.set(F.H0);
  if (Array.isArray(a)) { const n = Math.min(a.length, F.N * 2) & ~1; for (let k = 0; k < n; k += 2) { const v = a[k], d = num(a[k + 1], lo, hi, 0); if (Number.isInteger(v) && v >= 0 && v < F.N) tg[v] = F.H0[v] + d / 100 * K; } }
  else if (a && typeof a === "object" && a.n === F.N && Array.isArray(a.d) && a.d.length === F.N) { for (let v = 0; v < F.N; v++) tg[v] = F.H0[v] + num(a.d[v], lo, hi, 0) / 100 * K; }
  let i0 = F.nx, i1 = -1; for (let v = 0; v < F.N; v++) if (Math.abs(tg[v] - F.H[v]) > 1e-6) { const i = v % F.nx; if (i < i0) i0 = i; if (i > i1) i1 = i; }
  if (i1 >= 0) { F.H.set(tg); F.mark(i0, i1); } }

/* ---------- 2D канвас ---------- */
const FN = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// txt(..., {mw}) — mw өгвөл measureText-ээр фонтыг багасгаж өргөнд багтаана (канвасаас хэтрэхгүй, давхцахгүй)
function txt(c, s, x, y, o = {}) { const f = o.f || FN(18); c.font = f;
  if (o.mw) { let px = parseFloat((/([\d.]+)px/.exec(f) || [0, 18])[1]); while (px > 10 && c.measureText(s).width > o.mw) { px -= 1; c.font = f.replace(/[\d.]+px/, px + "px"); } }
  c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = "#e2e8f0"; c.font = FN(fs, 600); c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph); c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
    c.setLineDash([]); if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) { c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); } c.stroke(); c.setLineDash([]); }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: FN(fs, 700), c: "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: FN(fs, 700), c: "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}

/* ---------- 3D туслах ---------- */
// анхны харагдацыг 3D талбайн харьцаанд тааруулна (нээх үед нэг удаа): aspect a < a0 (дөрвөлжин, босоо дэлгэц) бол камерыг a0/a дахин холдуулж,
// өргөн дэлгэцэд km хүртэл ойртуулна — машин, тууз, самбар aspect 1.0–1.8-д бүтэн багтана (proj шалгалтаар тохируулсан)
function fitV(X, pos, tgt, a0, km = 1) {
  let a = a0; try { const s = X.size(); if (s && s.w > 1 && s.h > 1) a = s.w / s.h; } catch { /* хуучин цөм */ }
  const k = clamp(a0 / clamp(a, 0.3, 4), km, 1.8); return { pos: pos.map((v, i) => +(tgt[i] + (v - tgt[i]) * k).toFixed(3)), target: tgt.slice() };
}
// хөлтэй самбар (X.screen): {g, scr}; o.tx — камер руу хазайлгах налуу (рад, ар тийш)
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0; g.rotation.order = "YXZ"; g.rotation.x = -(o.tx || 0);
  const scr = X.screen(w, h, { px: o.px || 1024, bg: "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  for (const s of [-1, 1]) { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); }
  return { g, scr };
}
// хүчний сум (+y чиглэлтэй, суурь нь эх цэг дээр): {g, set(урт)}
function arrow(X, c = "#dc2626", r = 0.05) {
  const g = new T.Group(), m = X.mat(c, { r: 0.4 });
  const sg = new T.CylinderGeometry(r, r, 1, 10); sg.translate(0, 0.5, 0); const sh = new T.Mesh(sg, m); g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.4, r * 6, 14), m); g.add(hd);
  return { g, set(len) { const l = Math.max(0.02, Math.abs(len)); sh.scale.y = Math.max(0.001, l - r * 6); hd.position.y = Math.max(0, l - r * 3); g.visible = Math.abs(len) > 0.01; } };
}
// Sprite шошго (CanvasTexture): {sp, set(мөрүүд, өнгө)} — хэмжих шугамын заалт
function spriteLbl(X, w = 1.6) {
  const [cv, c] = canvas(320, 128), tex = ctex(cv), m = new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false });
  const sp = new T.Sprite(m); sp.scale.set(w, w * 0.4, 1); sp.renderOrder = 6;
  return { sp, tex, set(lines, col = "#0f172a") { c.clearRect(0, 0, 320, 128); c.fillStyle = "rgba(255,255,255,.92)"; rr(c, 4, 4, 312, 120, 16); c.fill(); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
    const L2 = [].concat(lines); L2.forEach((s, i) => txt(c, s, 160, 64 + (i - (L2.length - 1) / 2) * 44, { f: FN(L2.length > 1 ? 34 : 40, 800), c: col, a: "center" })); tex.needsUpdate = true; } };
}
// гидравлик цилиндр (их бие + шток): place(ax, ay, bx, by) — хоёр цэгийн хооронд (эцэг группийн xy хавтгайд, z тогтмол)
function hcyl(X, r, base, z = 0, c = "#334155") {
  const g = new T.Group(); g.position.z = z;
  const bg = new T.CylinderGeometry(r, r, base, 14); bg.translate(0, base / 2, 0); const barrel = new T.Mesh(bg, mt(X, c, { m: 0.5, r: 0.4 })); g.add(barrel);
  const rgm = new T.CylinderGeometry(r * 0.55, r * 0.55, 1, 12); rgm.translate(0, 0.5, 0); const rod = new T.Mesh(rgm, X.mat("#e5e7eb", { m: 0.95, r: 0.12 })); g.add(rod);
  return { g, barrel, rod, place(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1e-3; g.position.x = ax; g.position.y = ay; g.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    const rl = Math.max(0.02, l - base * 0.55); rod.position.y = l - rl; rod.scale.y = rl; } };
}

/* ---------- heightmap: туршилтын талбайн хөрсний гадаргуу ----------
   hfield(X, {nx, nz, x0, x1, z0, z1, y, seed, c0 (үндсэн), c1 (зүссэн гүн), c2 (овоолсон), dc, df}) → F
   Нэг BufferGeometry: зөвхөн position.y, normal, color attribute-ийг өөрчлөгдсөн баганын мужид (i0…i1) шинэчилнэ. */
function hfield(X, o) {
  const nx = o.nx, nz = o.nz, N = nx * nz, dx = (o.x1 - o.x0) / (nx - 1), dz = (o.z1 - o.z0) / (nz - 1);
  const H = new Float32Array(N), H0 = new Float32Array(N), tint = new Float32Array(N);
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), cl = new Float32Array(N * 3), r = rng(o.seed || 7);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = j * nx + i; pos[v * 3] = o.x0 + i * dx; pos[v * 3 + 2] = o.z0 + j * dz; H[v] = H0[v] = o.y; tint[v] = 0.88 + 0.22 * r(); }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let k = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.BufferAttribute(nor, 3)); geo.setAttribute("color", new T.BufferAttribute(cl, 3)); geo.setIndex(new T.BufferAttribute(idx, 1));
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
  const mesh = new T.Mesh(geo, mat); mesh.receiveShadow = true; mesh.frustumCulled = false;
  const C0 = X.col(o.c0), C1 = X.col(o.c1 || o.c0), C2 = X.col(o.c2 || o.c0), dc = o.dc || 1, df = o.df || 1;
  const F = { nx, nz, N, dx, dz, x0: o.x0, z0: o.z0, x1: o.x1, z1: o.z1, H, H0, mesh, geo, mat, cl, tint, i0: 0, i1: nx - 1, dirty: true, paint: null,
    // (x, z) → тасралтгүй индекс; at — билинеар өндөр
    at(x, z) { const fi = clamp((x - o.x0) / dx, 0, nx - 1.001), fj = clamp((z - o.z0) / dz, 0, nz - 1.001), i = fi | 0, j = fj | 0, u = fi - i, w = fj - j, v = j * nx + i;
      return (H[v] * (1 - u) + H[v + 1] * u) * (1 - w) + (H[v + nx] * (1 - u) + H[v + nx + 1] * u) * w; },
    mark(a, b) { F.i0 = Math.min(F.i0, a); F.i1 = Math.max(F.i1, b); F.dirty = true; },
    // овоолго: V (дм³) эзлэхүүнийг (x, z) төвтэй Гауссын хэлбэрээр нэмнэ (эзлэхүүн хадгалагдана)
    deposit(x, z, V, sg) {
      if (!(V > 0)) return; const ia = Math.max(1, Math.floor((x - 2.5 * sg - o.x0) / dx)), ib = Math.min(nx - 2, Math.ceil((x + 2.5 * sg - o.x0) / dx));
      const ja = Math.max(1, Math.floor((z - 2.5 * sg - o.z0) / dz)), jb = Math.min(nz - 2, Math.ceil((z + 2.5 * sg - o.z0) / dz)); let s = 0;
      for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) { const ex = o.x0 + i * dx - x, ez = o.z0 + j * dz - z; s += Math.exp(-(ex * ex + ez * ez) / (2 * sg * sg)); }
      if (!(s > 0)) return; const q = V / (s * dx * dz);
      for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) { const ex = o.x0 + i * dx - x, ez = o.z0 + j * dz - z; H[j * nx + i] += q * Math.exp(-(ex * ex + ez * ez) / (2 * sg * sg)); }
      F.mark(ia, ib);
    },
    commit() {
      if (!F.dirty) return; const a = Math.max(0, F.i0 - 1), b = Math.min(nx - 1, F.i1 + 1);
      for (let j = 0; j < nz; j++) for (let i = a; i <= b; i++) {
        const v = j * nx + i, h = H[v]; pos[v * 3 + 1] = h;
        const hl = H[i > 0 ? v - 1 : v], hr = H[i < nx - 1 ? v + 1 : v], hd = H[j > 0 ? v - nx : v], hu = H[j < nz - 1 ? v + nx : v];
        const gx = (hr - hl) / ((i > 0 && i < nx - 1 ? 2 : 1) * dx), gz = (hu - hd) / ((j > 0 && j < nz - 1 ? 2 : 1) * dz), il = 1 / Math.sqrt(gx * gx + 1 + gz * gz);
        nor[v * 3] = -gx * il; nor[v * 3 + 1] = il; nor[v * 3 + 2] = -gz * il;
        if (F.paint) { F.paint(v, i, j); continue; }
        const d = H0[v] - h, tc = d > 0 ? Math.min(1, d / dc) : 0, tf = d < 0 ? Math.min(1, -d / df) : 0, tn = tint[v];
        cl[v * 3] = (C0.r + (C1.r - C0.r) * tc + (C2.r - C0.r) * tf) * tn; cl[v * 3 + 1] = (C0.g + (C1.g - C0.g) * tc + (C2.g - C0.g) * tf) * tn; cl[v * 3 + 2] = (C0.b + (C1.b - C0.b) * tc + (C2.b - C0.b) * tf) * tn;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      F.i0 = nx; F.i1 = -1; F.dirty = false;
    },
  };
  F.commit(); return F;
}
// хөрсний блокийн 4 хана — давхаргын (strata) процедур бүтэцтэй зүсэлт; блокийн дээд тал heightmap
function blockWalls(X, x0, x1, z0, z1, h, layers, seed = 3) {
  const [cv, c] = canvas(512, 256), r = rng(seed); let y = 0;
  for (const [f, col] of layers) { c.fillStyle = col; c.fillRect(0, y * 256, 512, f * 256 + 1); y += f; }
  for (let i = 0; i < 1400; i++) { c.fillStyle = i % 3 ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.12)"; c.fillRect(r() * 512, r() * 256, 1 + r() * 4, 1 + r() * 3); }
  const tex = ctex(cv), m = new T.MeshStandardMaterial({ map: tex, roughness: 0.95 }), g = new T.Group();
  const wall = (w, px, pz, ry) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(px, h / 2, pz); p.rotation.y = ry; g.add(p); };
  wall(x1 - x0, (x0 + x1) / 2, z1, 0); wall(x1 - x0, (x0 + x1) / 2, z0, Math.PI); wall(z1 - z0, x1, (z0 + z1) / 2, Math.PI / 2); wall(z1 - z0, x0, (z0 + z1) / 2, -Math.PI / 2);
  return g;
}
// жижиг самосвал (метрээр; эцэг групп масштаблана): x — урагш (кабин +x), y — дээш. → {g, body, load, wheels[], setLoad(0..1.2), tip(рад)}
function dumpTruck(X, color = "#2563eb") {
  const g = new T.Group(), dark = X.mat("#1f2937", { r: 0.6 }), paint = X.mat(color, { m: 0.35, r: 0.45 }), steel = X.mat("#9ca3af", { m: 0.7, r: 0.35 });
  const fr = boxC(X, 6.2, 0.28, 0.9, dark); fr.position.set(0, 0.95, 0); g.add(fr);
  const cab = X.rbox(1.7, 1.75, 2.35, 0.12, paint); cab.position.set(2.35, 1.05, 0); g.add(cab);
  const gl = boxC(X, 0.05, 0.75, 2.0, X.mat("#1e293b", { m: 0.3, r: 0.1 })); gl.position.set(3.22, 2.25, 0); g.add(gl);
  const wheels = []; const wg = new T.CylinderGeometry(0.55, 0.55, 0.42, 22); wg.rotateX(Math.PI / 2);
  for (const x of [2.3, -1.2, -2.6]) for (const s of [-1, 1]) { const w = new T.Mesh(wg, X.mat("#111827", { r: 0.9 })); w.position.set(x, 0.55, s * 1.02); g.add(w); wheels.push(w); }
  const body = new T.Group(); body.position.set(-3.05, 1.12, 0); g.add(body);   // кузов хойд тэнхлэг дээр эргэнэ
  const bx = (w, h, d, x, y, z) => { const m = boxC(X, w, h, d, steel); m.position.set(x, y, z); body.add(m); return m; };
  bx(4.6, 0.1, 2.3, 2.3, 0.05, 0); bx(4.6, 1.15, 0.08, 2.3, 0.6, 1.11); bx(4.6, 1.15, 0.08, 2.3, 0.6, -1.11); bx(0.1, 1.35, 2.3, 4.55, 0.7, 0); bx(0.08, 1.05, 2.3, 0.04, 0.55, 0);
  const load = X.lathe([[0, 0], [1.0, 0], [0.92, 0.35], [0.5, 0.75], [0, 0.85]], "#8c5f3f", { seg: 20 }); load.scale.set(2.1, 0.01, 1.05); load.position.set(2.3, 0.1, 0); load.visible = false; body.add(load);
  return { g, body, load, wheels, setLoad(f) { f = clamp(fin(f), 0, 1.25); load.visible = f > 0.01; load.scale.y = Math.max(0.01, f * 1.25); }, tip(a) { body.rotation.z = clamp(fin(a), 0, 0.9); } };
}

const M = {};

/* ======================= exc — Гидравлик экскаваторын кинематик, ISO 6015 ухах хүч, ажлын бүс, ухалт ======================= */
// Ажлын тоноглолын геометр (м; сумны хавтгай: x — эргэлтийн тэнхлэгээс урагш, y — газраас дээш). 20 т ангиллын сургалтын загвар.
// A — сумны өлгүүр; O1/P1 — сумны цилиндрийн тулгуур/холбоос (сумны хүрээнд); O2 (сум) / Q2 (ишний сүүл) — ишний цилиндр;
// D, F — ишний хүрээнд шанагын цилиндрийн тулгуур ба чиглүүлэх холбоосын тэнхлэг; FE, EG — 4 холбоост механизмын холбоосууд.
const EXG = { A: [0.25, 1.90], L1: 5.70, O1: [0.72, 0.72], P1: [2.55, -0.48], O2: [2.95, 0.78], Q2: [-0.80, 0.34], L2: 2.92,
  D: [0.42, 0.40], F: [2.50, 0.20], lFE: 0.52, lEG: 0.58, rCG: 0.40, L3: 1.48, bG: -0.67, th1: [-46, 56], th2: [-152, -25], S3: [1.72, 2.50] };
const EXK = (() => {
  const g = EXG, aO1 = Math.hypot(g.O1[0] - g.A[0], g.O1[1] - g.A[1]), dO1 = Math.atan2(g.O1[1] - g.A[1], g.O1[0] - g.A[0]), bP1 = Math.hypot(g.P1[0], g.P1[1]), dP1 = Math.atan2(g.P1[1], g.P1[0]);
  const aO2 = Math.hypot(g.O2[0] - g.L1, g.O2[1]), dO2 = Math.atan2(g.O2[1], g.O2[0] - g.L1), bQ2 = Math.hypot(g.Q2[0], g.Q2[1]), dQ2 = Math.atan2(g.Q2[1], g.Q2[0]);
  const s1of = (th) => Math.sqrt(aO1 * aO1 + bP1 * bP1 - 2 * aO1 * bP1 * Math.cos(th - dO1 + dP1));
  const s2of = (th) => Math.sqrt(aO2 * aO2 + bQ2 * bQ2 - 2 * aO2 * bQ2 * Math.cos(dO2 - dQ2 - th));
  return { aO1, dO1, bP1, dP1, aO2, dO2, bQ2, dQ2, s1of, s2of, S1: [s1of(g.th1[0] * D2R), s1of(g.th1[1] * D2R)], S2: [s2of(g.th2[1] * D2R), s2of(g.th2[0] * D2R)], S3: g.S3 };
})();
const cosAng = (a, b, s) => Math.acos(clamp((a * a + b * b - s * s) / (2 * a * b), -1, 1));
// хоёр тойргийн огтлолцол (side = ±1 — салаа); out[0..1]
function circX(x0, y0, r0, x1, y1, r1, side, out, k = 0) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy); if (d < 1e-9) return false;
  const a = (r0 * r0 - r1 * r1 + d * d) / (2 * d), h2 = r0 * r0 - a * a; if (h2 < 0) return false;
  const h = Math.sqrt(h2), mx = x0 + a * dx / d, my = y0 + a * dy / d; out[k] = mx - side * h * dy / d; out[k + 1] = my + side * h * dx / d; return true;
}
// шууд кинематик: явалт s1, s2, s3 (м) → үений өнцөг ба цэгүүд (o-д бичнэ, шинэ объект үүсгэхгүй)
const _ex = new Float64Array(4);
function exFK(s1, s2, s3, o) {
  const g = EXG, k = EXK, th1 = k.dO1 + cosAng(k.aO1, k.bP1, s1) - k.dP1, th2r = k.dO2 - cosAng(k.aO2, k.bQ2, s2) - k.dQ2, th2 = th1 + th2r;
  o.ok = circX(g.D[0], g.D[1], s3, g.F[0], g.F[1], g.lFE, 1, _ex, 0) && circX(_ex[0], _ex[1], g.lEG, g.L2, 0, g.rCG, 1, _ex, 2);
  const psiR = Math.atan2(_ex[3], _ex[2] - g.L2) + g.bG, c1 = Math.cos(th1), n1 = Math.sin(th1), c2 = Math.cos(th2), n2 = Math.sin(th2), psi = th2 + psiR;
  o.th1 = th1; o.th2r = th2r; o.th2 = th2; o.psiR = psiR; o.psi = psi;
  o.Bx = g.A[0] + g.L1 * c1; o.By = g.A[1] + g.L1 * n1; o.Cx = o.Bx + g.L2 * c2; o.Cy = o.By + g.L2 * n2;
  o.Tx = o.Cx + g.L3 * Math.cos(psi); o.Ty = o.Cy + g.L3 * Math.sin(psi);
  // дүрслэлийн цэгүүд (сумны / ишний хүрээнээс хавтгай руу)
  o.P1x = g.A[0] + g.P1[0] * c1 - g.P1[1] * n1; o.P1y = g.A[1] + g.P1[0] * n1 + g.P1[1] * c1;
  o.O2x = g.A[0] + g.O2[0] * c1 - g.O2[1] * n1; o.O2y = g.A[1] + g.O2[0] * n1 + g.O2[1] * c1;
  const ax = (u, v) => o.Bx + u * c2 - v * n2, ay = (u, v) => o.By + u * n2 + v * c2;
  o.Q2x = ax(g.Q2[0], g.Q2[1]); o.Q2y = ay(g.Q2[0], g.Q2[1]); o.Dx = ax(g.D[0], g.D[1]); o.Dy = ay(g.D[0], g.D[1]); o.Fx = ax(g.F[0], g.F[1]); o.Fy = ay(g.F[0], g.F[1]);
  o.Ex = ax(_ex[0], _ex[1]); o.Ey = ay(_ex[0], _ex[1]); o.Gx = ax(_ex[2], _ex[3]); o.Gy = ay(_ex[2], _ex[3]);
  return o;
}
const fkObj = () => ({ ok: true, th1: 0, th2r: 0, th2: 0, psiR: 0, psi: 0, Bx: 0, By: 0, Cx: 0, Cy: 0, Tx: 0, Ty: 0, P1x: 0, P1y: 0, O2x: 0, O2y: 0, Q2x: 0, Q2y: 0, Dx: 0, Dy: 0, Fx: 0, Fy: 0, Ex: 0, Ey: 0, Gx: 0, Gy: 0 });
// шанагын механизм: s3 → ψ_rel (ишний хүрээнд) — бисекц урвуу тооцоонд
function exPsiR(s3) { const g = EXG; if (!(circX(g.D[0], g.D[1], s3, g.F[0], g.F[1], g.lFE, 1, _ex, 0) && circX(_ex[0], _ex[1], g.lEG, g.L2, 0, g.rCG, 1, _ex, 2))) return NaN; return Math.atan2(_ex[3], _ex[2] - g.L2) + g.bG; }
// урвуу кинематик: шүдний байрлал (x, y) ба ψ (абсолют) → [s1, s2, s3] (хязгаарт шахна)
function exIK(x, y, psi, out) {
  const g = EXG, k = EXK, cx = x - g.L3 * Math.cos(psi), cy = y - g.L3 * Math.sin(psi), dx = cx - g.A[0], dy = cy - g.A[1];
  const R = clamp(Math.hypot(dx, dy), Math.abs(g.L1 - g.L2) + 0.05, g.L1 + g.L2 - 0.02);
  const th1 = Math.atan2(dy, dx) + cosAng(g.L1, R, g.L2), th2r = -(Math.PI - cosAng(g.L1, g.L2, R));
  out[0] = clamp(k.s1of(th1), k.S1[0], k.S1[1]); out[1] = clamp(k.s2of(th2r), k.S2[0], k.S2[1]);
  const th1c = k.dO1 + cosAng(k.aO1, k.bP1, out[0]) - k.dP1, th2c = th1c + k.dO2 - cosAng(k.aO2, k.bQ2, out[1]) - k.dQ2, want = psi - th2c;
  let a = k.S3[0], b = k.S3[1]; const wa = exPsiR(a); const w = clamp(((want - wa + Math.PI) % TAU + TAU) % TAU - Math.PI + wa, exPsiR(b), wa);
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (exPsiR(m) > w) a = m; else b = m; }
  out[2] = (a + b) / 2; return out;
}
// гидравлик цилиндрүүд (сургалтын утга): D — поршень, d — шток, n — тоо
const EXH = [{ k: "boom", n: 2, D: 0.120, d: 0.085, ve: 0.58, vr: 0.72 }, { k: "arm", n: 1, D: 0.140, d: 0.100, ve: 0.46, vr: 0.52 }, { k: "bkt", n: 1, D: 0.130, d: 0.090, ve: 0.30, vr: 0.40 }];
EXH.forEach((c) => { c.Ah = c.n * Math.PI / 4 * c.D * c.D; c.Ar = c.n * Math.PI / 4 * (c.D * c.D - c.d * c.d); });
const EXS = {
  I: { n: "I — элс, сул элсэнцэр", k1: 45, Kp: 1.12, rho: 1.60, c: "#c9a46a", c1: "#a8834f" },
  II: { n: "II — элсэнцэр, нарийн хайрга", k1: 90, Kp: 1.22, rho: 1.75, c: "#a98458", c1: "#86623e" },
  III: { n: "III — хүнд шавранцар, шавар", k1: 160, Kp: 1.28, rho: 1.90, c: "#8c5f3f", c1: "#6b4328" },
  IV: { n: "IV — хатуу шавар, хайрга-чулуу", k1: 250, Kp: 1.35, rho: 2.00, c: "#7a6a5c", c1: "#5b4d42" },
};
const EXB = { s: { n: "0.8 м³ (b = 1.00 м)", q: 0.8, b: 1.00 }, m: { n: "1.0 м³ (b = 1.20 м)", q: 1.0, b: 1.20 }, l: { n: "1.2 м³ (b = 1.40 м)", q: 1.2, b: 1.40 } };
M.exc = (X) => {
  const P = X.p, K = 0.55, G0 = 1.65, SX = -4.0, SZ = 0.9, BX0 = -7.8, BX1 = 7.8, BZ0 = -3.4, BZ1 = 3.4, HMIN = G0 - 2.9 * K, TRK = 8.5, PHT = 72 * D2R;
  const k = EXK, S = [k.S1, k.S2, k.S3];
  let seed = newSeed(), s = new Float64Array(3), rate = new Float64Array(3), cmd = new Float64Array(4), pr = new Float64Array(3), relief = new Uint8Array(3), phi = 0, om = 0;
  let Vin = 0, Vmax = 0, Vtr = 0, Vsp = 0, Vgr = 0, dCut = 0, Rres = 0, tSim = 0, hold = "", cyc = null, cycles = [], env = null, isoC = null, lastNote = -9, trkOut = 0;
  const fo = fkObj(), fj = fkObj(), AU = { ph: 0, lp: 0, t: 0, tgt: new Float64Array(3), dmp: new Float64Array(3), r0: 7.2 }, J = new Float64Array(6);
  /* ---- 3D: хөрсний блок (heightmap), экскаватор (масштаб K), самосвал, самбар ---- */
  const soilOf = () => pickT(EXS, P.soil, "II");
  let F = hfield(X, { nx: 157, nz: 69, x0: BX0, x1: BX1, z0: BZ0, z1: BZ1, y: G0, seed: 11, c0: soilOf().c, c1: soilOf().c1, c2: "#b8956a", dc: 0.8, df: 0.3 });
  X.g.add(F.mesh); X.tag(F.mesh, "Туршилтын талбай: хөрсний гадаргуу (heightmap) — шуудуу ухна");
  let walls = blockWalls(X, BX0, BX1, BZ0, BZ1, G0, [[0.08, "#6b8f3a"], [0.3, "#a98458"], [0.35, "#8c5f3f"], [0.27, "#7a6a5c"]]); X.g.add(walls);
  const exG = new T.Group(); exG.scale.setScalar(K); X.add(exG, SX, G0, SZ);
  const yel = X.mat("#e3a21a", { m: 0.3, r: 0.45 }), dark = X.mat("#2f343b", { m: 0.4, r: 0.5 }), blk = X.mat("#18181b", { r: 0.8 }), glass = X.mat("#1e293b", { m: 0.3, r: 0.08 });
  // явах анги: гинжний ул (InstancedMesh, 2 тал), хүрээ, эргэх тулгуур
  (() => {
    const per = 52, im = new T.InstancedMesh(new T.BoxGeometry(0.19, 0.06, 0.6), blk, per * 2), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1);
    const Lh = 1.9, r = 0.38, Ls = 2 * Lh, P0 = 2 * Ls + TAU * r;
    for (let sd = 0; sd < 2; sd++) for (let n = 0; n < per; n++) {
      let u = n / per * P0, x, y, a; if (u < Ls) { x = -Lh + u; y = 0.03; a = 0; } else if (u < Ls + Math.PI * r) { const t = (u - Ls) / r; x = Lh + Math.sin(t) * r; y = r - Math.cos(t) * r; a = t; } else if (u < 2 * Ls + Math.PI * r) { x = Lh - (u - Ls - Math.PI * r); y = 2 * r - 0.03; a = Math.PI; } else { const t = (u - 2 * Ls - Math.PI * r) / r; x = -Lh - Math.sin(t) * r; y = r + Math.cos(t) * r; a = Math.PI + t; }
      e.set(0, 0, a); q.setFromEuler(e); v.set(x, y, (sd ? 1 : -1) * 1.09); m4.compose(v, q, sc); im.setMatrixAt(sd * per + n, m4);
    }
    exG.add(im); X.tag(im, "Гинжит явах анги: тулах урт 3.8 м, ул 600 мм");
    for (const sd of [-1, 1]) { const fr = boxC(X, 3.6, 0.42, 0.42, dark); fr.position.set(0, 0.38, sd * 1.09); exG.add(fr); for (const x of [-1.9, 1.9]) { const w = cylA(X, 0.34, 0.5, dark, "z"); w.position.set(x, 0.38, sd * 1.09); exG.add(w); } }
    const cb = boxC(X, 1.6, 0.4, 1.9, dark); cb.position.set(0, 0.62, 0); exG.add(cb); const ring = cylA(X, 0.75, 0.22, dark); ring.position.y = 0.92; exG.add(ring);
  })();
  const upG = new T.Group(); exG.add(upG);
  const addU = (m, x, y, z) => { m.position.set(x, y, z); upG.add(m); return m; };
  addU(X.rbox(3.85, 0.22, 2.9, 0.06, dark), -0.82, 1.03, 0); addU(X.rbox(2.0, 0.95, 1.75, 0.1, yel), -1.62, 1.25, 0.55);
  const cw = addU(X.rbox(0.6, 1.2, 2.9, 0.22, yel), -2.48, 1.05, 0); X.tag(cw, "Эсрэг жин — сүүлний эргэлтийн радиус 2.75 м");
  const cab = addU(X.rbox(1.9, 1.75, 1.0, 0.1, yel), 0.0, 1.25, -0.95); X.tag(cab, "Операторын бүхээг (ISO 10968: зүүн хөшүүрэг — иш/эргэлт, баруун — сум/шанага)");
  addU(boxC(X, 0.05, 1.05, 0.86, glass), 0.96, 2.45, -0.95); addU(boxC(X, 1.5, 0.95, 0.04, glass), 0.05, 2.4, -1.46);
  addU(X.rbox(0.7, 0.75, 0.8, 0.06, yel), 0.65, 1.25, 0.95); const fb = addU(boxC(X, 0.6, 0.55, 0.62, dark), 0.25, 1.55, 0); fb.rotation.z = 0.2;
  // ажлын тоноглол (үений шатлал: сум → иш → шанага)
  const boomG = new T.Group(); boomG.position.set(EXG.A[0], EXG.A[1], 0); upG.add(boomG);
  boomG.add(slab(X, [[-0.25, 0.25], [1.0, 0.55], [2.55, 1.0], [3.25, 0.98], [5.0, 0.42], [5.9, 0.28], [5.95, -0.25], [5.1, -0.30], [3.2, -0.35], [2.55, -0.70], [1.5, -0.55], [0.1, -0.35]], 0.55, yel, 0.03));
  X.tag(boomG.children[0], "Сум (boom), L₁ = 5.70 м — сумны цилиндр 2 ш");
  const armG = new T.Group(); armG.position.set(EXG.L1, 0, 0); boomG.add(armG);
  armG.add(slab(X, [[-0.95, 0.30], [-0.70, 0.52], [0.55, 0.55], [2.35, 0.32], [3.05, 0.12], [3.05, -0.14], [2.0, -0.22], [0.3, -0.30], [-0.45, -0.18]], 0.42, yel, 0.03));
  X.tag(armG.children[0], "Иш (arm / stick), L₂ = 2.92 м");
  const bktG = new T.Group(); bktG.position.set(EXG.L2, 0, 0); armG.add(bktG);
  let bkMesh = null, soilIn = null;
  function buildBucket() {
    kill(bkMesh); bkMesh = new T.Group(); bktG.add(bkMesh); const b = bk().b, bm = X.mat("#3f3f46", { m: 0.5, r: 0.45 });
    const shp = new T.Shape(); [[-0.02, 0.45], [0.38, 0.80], [0.95, 0.84], [1.35, 0.50], [1.52, 0.04], [1.44, 0.05], [1.28, 0.45], [0.92, 0.76], [0.40, 0.72], [0.04, 0.42]].forEach(([x, y], i) => (i ? shp.lineTo(x, y) : shp.moveTo(x, y))); shp.closePath();
    const sg = new T.ExtrudeGeometry(shp, { depth: b, bevelEnabled: false, curveSegments: 4 }); sg.translate(0, 0, -b / 2); bkMesh.add(new T.Mesh(sg, bm));
    for (const sd of [-1, 1]) { const sp = slab(X, [[-0.12, 0.08], [-0.02, 0.45], [0.38, 0.80], [0.95, 0.84], [1.35, 0.50], [1.52, 0.04], [1.42, -0.05], [0.10, -0.14]], 0.03, bm, 0); sp.position.z = sd * (b / 2 - 0.015); bkMesh.add(sp); }
    const nt = Math.max(4, Math.round(b / 0.26)); for (let i = 0; i < nt; i++) { const t = boxC(X, 0.2, 0.06, 0.08, X.mat("#a8a29e", { m: 0.8, r: 0.3 })); t.position.set(1.58, 0.02, -b / 2 + 0.1 + i * (b - 0.2) / (nt - 1)); bkMesh.add(t); }
    soilIn = new T.Mesh(new T.SphereGeometry(1, 16, 10), X.mat(soilOf().c, { r: 0.95 })); soilIn.position.set(0.72, 0.42, 0); soilIn.visible = false; bkMesh.add(soilIn);
    X.tag(bkMesh.children[0], `Шанага ${bk().n}, R₃ = ${EXG.L3} м (ISO 7451 овоолготой багтаамж)`); shadow(bkMesh);
  }
  const cyl = [hcyl(X, 0.085, EXK.S1[0] - 0.12, -0.42, "#334155"), hcyl(X, 0.085, EXK.S1[0] - 0.12, 0.42, "#334155"), hcyl(X, 0.1, EXK.S2[0] - 0.12, 0, "#334155"), hcyl(X, 0.09, EXK.S3[0] - 0.1, 0, "#334155")];
  cyl.forEach((c) => upG.add(c.g)); X.tag(cyl[0].barrel, "Сумны цилиндр 2×Ø120/85 мм"); X.tag(cyl[2].barrel, "Ишний цилиндр Ø140/100 мм"); X.tag(cyl[3].barrel, "Шанагын цилиндр Ø130/90 мм");
  const link = (c) => { const g = new T.Group(), m = boxC(X, 1, 0.12, 0.06, c); m.position.x = 0.5; g.add(m); upG.add(g); return { g, place(ax, ay, bx, by, z) { g.position.set(ax, ay, z); g.rotation.z = Math.atan2(by - ay, bx - ax); g.scale.x = Math.hypot(bx - ax, by - ay); } }; };
  const lFE = [link(dark), link(dark)], lEG = [link(dark), link(dark)];
  // ажлын бүсийн шугам (эргэлтийн хавтгайд) ба шүдний мөр (дэлхийн координат, цагираг буфер)
  const envGeo = new T.BufferGeometry(); envGeo.setAttribute("position", new T.BufferAttribute(new Float32Array(3 * 260), 3)); envGeo.setDrawRange(0, 0);
  const envLine = new T.Line(envGeo, new T.LineBasicMaterial({ color: X.col("#e11d48"), depthTest: false, transparent: true, opacity: 0.9 })); envLine.renderOrder = 5; envLine.frustumCulled = false; upG.add(envLine);
  const NTR = 240, trA = new Float32Array(3 * NTR), trGeo = new T.BufferGeometry(); trGeo.setAttribute("position", new T.BufferAttribute(trA, 3)); trGeo.setDrawRange(0, 0);
  const trLine = new T.Line(trGeo, new T.LineBasicMaterial({ color: X.col("#2563eb") })); trLine.frustumCulled = false; X.g.add(trLine); let trN = 0;
  // самосвал (зөвхөн ачих цэг)
  const trk = dumpTruck(X, "#2563eb"), trkG = new T.Group(); trkG.scale.setScalar(K); trkG.add(trk.g); X.add(trkG, -2.57, G0, -2.24); shadow(trkG);
  X.tag(trk.body.children[0], `Самосвалын кузов — ${TRK} м³ (овоолготой), ачих цэг`);
  const BOX = { x0: -2.57 - 3.0 * K, x1: -2.57 + 1.45 * K, z0: -2.24 - 1.05 * K, z1: -2.24 + 1.05 * K, y: G0 + 2.37 * K };
  const bd = board(X, 8.4, 4.2, { y: 0.35, px: 1024, tx: 0.15 }); X.add(bd.g, 3.7, G0, -3.3); X.tag(bd.scr.mesh, "Хяналтын самбар: хажуу харагдац, даралт, ухах хүч, бүтээмж");
  const lblT = X.label("", [0, 0, 0]);
  /* ---- загвар ---- */
  const Kp = () => soilOf().Kp, bk = () => pickT(EXB, P.bkt, "m"), prel = () => (+P.prel || 34.3);
  const HOLD = { bu: [0, 1], bd: [0, -1], ai: [1, 1], ao: [1, -1], kc: [2, 1], kd: [2, -1], sl: [3, -1], sr: [3, 1] }, _w = [0, 0, 0];
  // сумны хавтгайн цэг (м) → дэлхийн координат (дм); шинэ массив үүсгэхгүй (_w-д бичнэ)
  const W = (x, y, z) => { const c = Math.cos(phi), n = Math.sin(phi); _w[0] = SX + K * (x * c + z * n); _w[1] = G0 + K * y; _w[2] = SZ + K * (-x * n + z * c); return _w; };
  const canCut = (i, j) => { if (i < 2 || j < 2 || i > F.nx - 3 || j > F.nz - 3) return false; const x = BX0 + i * F.dx, z = BZ0 + j * F.dz;
    if (Math.hypot(x - SX, z - SZ) < 2.6 * K) return false; return !(x > BOX.x0 - 0.25 && x < BOX.x1 + 0.25 && z > BOX.z0 - 0.25 && z < BOX.z1 + 0.25); };
  // шүдний доорх хөрсний гадаргуу (шанагын өргөний зурвас) — тасралтгүй өндөр ба зүсэлт
  function band(cut, tx, ty, ish) {
    const c = Math.cos(phi), n = Math.sin(phi), wx = SX + K * tx * c, wz = SZ - K * tx * n, wy = G0 + K * ty, hb = bk().b / 2 * K, rr2 = hb + 0.15 * K;
    const ia = Math.max(0, Math.floor((wx - rr2 - BX0) / F.dx)), ib = Math.min(F.nx - 1, Math.ceil((wx + rr2 - BX0) / F.dx)), ja = Math.max(0, Math.floor((wz - rr2 - BZ0) / F.dz)), jb = Math.min(F.nz - 1, Math.ceil((wz + rr2 - BZ0) / F.dz));
    let top = -1e9, dv = 0;
    for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) {
      const ex = BX0 + i * F.dx - wx, ez = BZ0 + j * F.dz - wz, al = ex * c - ez * n, ac = ex * n + ez * c; if (Math.abs(ac) > hb || Math.abs(al) > 0.14 * K) continue;
      const v = j * F.nx + i; if (F.H[v] > top) top = F.H[v];
      if (cut && F.H[v] > wy && canCut(i, j)) { const nh = Math.max(wy, HMIN); if (F.H[v] > nh) { dv += F.H[v] - nh; F.H[v] = nh; } }
    }
    if (cut && dv > 0) F.mark(ia, ib);
    if (ish) return dv * F.dx * F.dz / (K * K * K);
    return top < -1e8 ? 0 : Math.max(0, (top - wy) / K);
  }
  function surfAt(xm) { const c = Math.cos(phi), n = Math.sin(phi); return (F.at(SX + K * xm * c, SZ - K * xm * n) - G0) / K; }
  // шүдний хүч: виртуал ажлын зарчмаар (ISO 6015) — F_B (шанага), F_A (иш, R = L₂ + L₃)
  function isoFB(s3) { const e = 1e-4, a = exPsiR(s3), b = exPsiR(s3 + e); const dp = Math.abs(b - a) / e; return dp > 1e-6 ? prel() * 1000 * EXH[2].Ah / dp / EXG.L3 : NaN; }
  function isoFA(s2) { const e = 1e-4, d = Math.abs(cosAng(k.aO2, k.bQ2, s2 + e) - cosAng(k.aO2, k.bQ2, s2)) / e; return d > 1e-6 ? prel() * 1000 * EXH[1].Ah / d / (EXG.L2 + EXG.L3) : NaN; }
  function isoCurves() {
    const fb = [], fa = []; let mb = 0, sb = 0, ma = 0, sa = 0;
    for (let i = 0; i <= 60; i++) { const s3 = lerp(k.S3[0], k.S3[1] - 1e-3, i / 60), v = isoFB(s3); if (Number.isFinite(v)) { fb.push([+s3.toFixed(3), +v.toFixed(1)]); if (v > mb) { mb = v; sb = s3; } } }
    for (let i = 0; i <= 60; i++) { const s2 = lerp(k.S2[0], k.S2[1] - 1e-3, i / 60), v = isoFA(s2); if (Number.isFinite(v)) { fa.push([+s2.toFixed(3), +v.toFixed(1)]); if (v > ma) { ma = v; sa = s2; } } }
    return { fb, fa, mb, sb, ma, sa, p: prel() };
  }
  // ажлын бүс (ISO 7135): явалтын торон дээрх шүдний байрлалууд → гадна хүрээ ба гол хэмжээс
  function envelope() {
    const o = fkObj(), NB = 220, rad = new Float64Array(NB).fill(-1), px = new Float64Array(NB), py = new Float64Array(NB); let reach = 0, reachG = 0, depth = 0, cutH = 0, dumpH = -9;
    for (let i = 0; i <= 36; i++) for (let j = 0; j <= 36; j++) for (let q = 0; q <= 6; q++) {
      exFK(lerp(k.S1[0], k.S1[1], i / 36), lerp(k.S2[0], k.S2[1], j / 36), lerp(k.S3[0], k.S3[1], q / 6), o); if (!o.ok) continue;
      reach = Math.max(reach, Math.hypot(o.Tx, o.Ty)); if (Math.abs(o.Ty) < 0.1) reachG = Math.max(reachG, o.Tx); depth = Math.min(depth, o.Ty); cutH = Math.max(cutH, o.Ty);
      if (q === 0) dumpH = Math.max(dumpH, Math.min(o.Ty, o.Cy - 0.3));
      const a = Math.atan2(o.Ty - EXG.A[1], o.Tx - EXG.A[0]), bi = clamp(Math.floor((a + Math.PI) / TAU * NB), 0, NB - 1), r = Math.hypot(o.Tx - EXG.A[0], o.Ty - EXG.A[1]);
      if (r > rad[bi]) { rad[bi] = r; px[bi] = o.Tx; py[bi] = o.Ty; }
    }
    const pts = []; for (let b = 0; b < NB; b++) if (rad[b] > 0 && (px[b] > -1.5)) pts.push([px[b], py[b]]);
    pts.sort((p, q) => Math.atan2(q[1] - EXG.A[1], q[0] - EXG.A[0]) - Math.atan2(p[1] - EXG.A[1], p[0] - EXG.A[0]));
    return { pts, reach, reachG, depth: -depth, cutH, dumpH };
  }
  function showEnv() {
    const a = envGeo.attributes.position.array; let n = 0; if (env) for (const [x, y] of env.pts) { if (n >= 260) break; a[n * 3] = x; a[n * 3 + 1] = y; a[n * 3 + 2] = 0; n++; }
    envGeo.attributes.position.needsUpdate = true; envGeo.setDrawRange(0, n); envLine.visible = n > 1;
  }
  // нэг дэд алхам: тушаал → явалтын хурд; хөрсний эсэргүүцэл → цилиндрийн хүч, даралт, хавхлага; хөдөлгөөн; зүсэлт; асгалт
  function step(h) {
    for (let i = 0; i < 3; i++) { const c = clamp(cmd[i], -1, 1); rate[i] = c * (c > 0 ? EXH[i].ve : EXH[i].vr); if ((s[i] <= S[i][0] + 1e-4 && rate[i] < 0) || (s[i] >= S[i][1] - 1e-4 && rate[i] > 0)) rate[i] = 0; relief[i] = 0; pr[i] = 0; }
    exFK(s[0], s[1], s[2], fo); const d = band(false, fo.Tx, fo.Ty); dCut = d;
    const fill = Vin * Kp() / bk().q;
    Rres = d > 0.004 ? soilOf().k1 * bk().b * d * (1 + 0.6 * clamp(fill, 0, 1.3)) : 0;
    if (Rres > 0) {
      for (let i = 0; i < 3; i++) { const e = 2e-4; s[i] += e; exFK(s[0], s[1], s[2], fj); s[i] -= e; J[i * 2] = (fj.Tx - fo.Tx) / e; J[i * 2 + 1] = (fj.Ty - fo.Ty) / e; }
      let vx = 0, vy = 0; for (let i = 0; i < 3; i++) { vx += J[i * 2] * rate[i]; vy += J[i * 2 + 1] * rate[i]; } const vm = Math.hypot(vx, vy);
      if (vm > 1e-5) for (let i = 0; i < 3; i++) { if (!rate[i]) continue; const Fc = Rres * (vx * J[i * 2] + vy * J[i * 2 + 1]) / vm; pr[i] = (Fc > 0 ? Fc / EXH[i].Ah : -Fc / EXH[i].Ar) / 1000; if (pr[i] > prel()) { rate[i] = 0; relief[i] = 1; } }
      if (cmd[3] && d > 0.03) { cmd[3] = 0; if (tSim - lastNote > 2) { lastNote = tSim; X.note("Шанага хөрсөнд байхад эргүүлэхгүй — сум, ишийг хажуу ачааллаас хамгаална", true); } }
    }
    const o0 = s[0], o1 = s[1], o2 = s[2];
    for (let i = 0; i < 3; i++) s[i] = clamp(s[i] + rate[i] * h, S[i][0], S[i][1]);
    exFK(s[0], s[1], s[2], fo); if (!fo.ok) { s[0] = o0; s[1] = o1; s[2] = o2; exFK(s[0], s[1], s[2], fo); }
    const wt = clamp(cmd[3], -1, 1) * 1.05; om += clamp(wt - om, -0.9 * h, 0.9 * h); const np = clamp(phi + om * h, -0.6, 2.2); if (np === phi + om * h) phi = np; else { phi = np; om = 0; }
    // зүсэлт → шанагын дүүргэлт (байгалийн эзлэхүүн); дүүрсэн бол илүүдэл урд нь асгарна
    if (Rres > 0 || d > 0) { const dv = band(true, fo.Tx, fo.Ty, true); if (dv > 0) { Vin += dv; cycStart(); }
      const cap = 1.15 * bk().q / Kp(); if (Vin > cap) { const ex = Vin - cap; Vin = cap; Vsp += ex; const w = W(fo.Tx - 0.4, Math.max(0, surfAt(fo.Tx - 0.4)), 0); F.deposit(w[0], w[2], ex * K * K * K, 0.25); } }
    Vmax = Math.max(Vmax, Vin); if (cyc) cyc.vm = Math.max(cyc.vm, Vin);
    // асгалт: шанагын амны нормаль доош харвал (n_y = −cos ψ < −0.3) хөрс асгарна
    const ny = -Math.cos(fo.psi); if (Vin > 1e-4 && d <= 0.004 && ny < -0.3) {
      const dv = Math.min(Vin, (0.15 + Vin * 2.5) * clamp(-ny - 0.3, 0, 1) * h); Vin -= dv;
      const bx = lerp(fo.Cx, fo.Tx, 0.45), by = lerp(fo.Cy, fo.Ty, 0.45), w = W(bx, by, 0);
      if (w[0] > BOX.x0 && w[0] < BOX.x1 && w[2] > BOX.z0 && w[2] < BOX.z1 && w[1] > BOX.y - 0.6 * K && trkOut <= 0) { Vtr += dv; if (cyc) cyc.tr += dv; }
      else { Vgr += dv; if (cyc) cyc.gr += dv; const gx = clamp(w[0], BX0 + 0.4, BX1 - 0.4), gz = clamp(w[2], BZ0 + 0.4, BZ1 - 0.4); F.deposit(gx, gz, dv * K * K * K, 0.22); }
      if (cyc) cyc.dump = true;
    }
  }
  // мөчлөг: хоосон шанагаар хөрсөнд орсноос дараагийн ийм мөч хүртэл (дор хаяж 30 % нь буулгагдсан байх)
  function cycStart() {
    if (cyc && !cyc.done && cyc.dump && cyc.tr + cyc.gr > Math.max(0.05, 0.3 * cyc.vm)) cycEnd();
    if (!cyc || cyc.done) { cyc = { t0: tSim, tr: 0, gr: 0, dump: false, done: false, vm: Vin }; Vmax = Vin; }
  }
  function cycEnd() {
    const tc = tSim - cyc.t0, vb = cyc.tr + cyc.gr, kf = Vmax * Kp() / bk().q, Q = tc > 1 ? 3600 * cyc.tr / tc : 0; cyc.done = true;
    cycles.push({ tc: +tc.toFixed(1), v: +vb.toFixed(3), tr: +cyc.tr.toFixed(3), kf: +kf.toFixed(2), q: +Q.toFixed(1) }); if (cycles.length > 40) cycles.shift();
    X.row(["Мөчлөг " + cycles.length, `t_ц = ${nf(tc, 1)} с`, `V = ${nf(vb, 2)} м³ (самосвалд ${nf(cyc.tr, 2)})`, `K_н = ${nf(kf, 2)}`, `Q = ${nf(Q, 0)} м³/ц`]);
    if (P.cv === "tr") setChart(); X.step(4); Vmax = Vin;
  }
  function autoCtl(h) {
    cmd[0] = cmd[1] = cmd[2] = cmd[3] = 0; if (AU.ph !== AU.lp) { AU.lp = AU.ph; AU.t = 0; } if ((AU.t += h) > 30) { AU.ph = 0; X.note("Авто мөчлөг зогсов (байрлалд хүрсэнгүй)", true); return; } const pc = (i, t) => clamp((t - s[i]) / 0.06, -1, 1), sw = (t) => clamp((t - phi) * 2.2, -1, 1);
    if (AU.ph === 1) { for (let i = 0; i < 3; i++) cmd[i] = pc(i, AU.tgt[i]); cmd[3] = sw(0); if (Math.abs(phi) < 0.02 && Math.abs(s[0] - AU.tgt[0]) + Math.abs(s[1] - AU.tgt[1]) + Math.abs(s[2] - AU.tgt[2]) < 0.04) AU.ph = 2; }
    else if (AU.ph === 2) { exFK(s[0], s[1], s[2], fo); const hs = +P.hs || 0.3; cmd[1] = 1; cmd[2] = 0.45; cmd[0] = dCut < 0.01 ? -1 : clamp((dCut - hs) * 5, -1, 1);
      if (Vin * Kp() >= 0.97 * bk().q || s[1] >= k.S2[1] - 0.02 || fo.Tx < 3.3) { AU.ph = 3; exIK(6.2, 4.0, 2.6, AU.dmp); } }
    else if (AU.ph === 3) { exFK(s[0], s[1], s[2], fo); cmd[2] = 1; cmd[0] = pc(0, AU.dmp[0]); cmd[1] = pc(1, AU.dmp[1]); if (fo.Ty > surfAt(fo.Tx) + 1.0) cmd[3] = sw(PHT);
      if (s[2] >= k.S3[1] - 0.02 && Math.abs(phi - PHT) < 0.03 && Math.abs(s[0] - AU.dmp[0]) + Math.abs(s[1] - AU.dmp[1]) < 0.05) AU.ph = 4; }
    else if (AU.ph === 4) { cmd[2] = -1; cmd[3] = sw(PHT); if (s[2] <= k.S3[0] + 0.02 && Vin < 0.003) { AU.ph = 5; startPose(); } }
    else if (AU.ph === 5) { exFK(s[0], s[1], s[2], fo); cmd[3] = sw(0); if (fo.Ty > surfAt(fo.Tx) + 0.6 || Math.abs(phi) < 0.3) for (let i = 0; i < 3; i++) cmd[i] = pc(i, AU.tgt[i]); else cmd[0] = 1;
      if (Math.abs(phi) < 0.02 && Math.abs(s[0] - AU.tgt[0]) + Math.abs(s[1] - AU.tgt[1]) + Math.abs(s[2] - AU.tgt[2]) < 0.05) { AU.ph = 0; X.note("Авто мөчлөг дууслаа — дахин дарж үргэлжлүүлнэ"); } }
  }
  function startPose() { const sf = surfAt(AU.r0); exIK(AU.r0, sf + 0.35, -55 * D2R, AU.tgt); }
  function digCtl() { exFK(s[0], s[1], s[2], fo); const hs = +P.hs || 0.3; cmd[1] = 1; cmd[2] = 0.45; cmd[0] = dCut < 0.01 ? -1 : clamp((dCut - hs) * 5, -1, 1); cmd[3] = 0; }
  /* ---- дүрслэл ---- */
  function pose() {
    exFK(s[0], s[1], s[2], fo); upG.rotation.y = phi; boomG.rotation.z = fo.th1; armG.rotation.z = fo.th2r; bktG.rotation.z = fo.psiR;
    cyl[0].place(EXG.O1[0], EXG.O1[1], fo.P1x, fo.P1y); cyl[1].place(EXG.O1[0], EXG.O1[1], fo.P1x, fo.P1y); cyl[2].place(fo.O2x, fo.O2y + 0.0, fo.Q2x, fo.Q2y); cyl[3].place(fo.Dx, fo.Dy, fo.Ex, fo.Ey);
    lFE[0].place(fo.Fx, fo.Fy, fo.Ex, fo.Ey, -0.17); lFE[1].place(fo.Fx, fo.Fy, fo.Ex, fo.Ey, 0.17); lEG[0].place(fo.Ex, fo.Ey, fo.Gx, fo.Gy, -0.24); lEG[1].place(fo.Ex, fo.Ey, fo.Gx, fo.Gy, 0.24);
    if (soilIn) { const f = clamp(Vin * Kp() / bk().q, 0, 1.2); soilIn.visible = f > 0.02; const sc = Math.cbrt(Math.max(f, 0.001)); soilIn.scale.set(0.55 * sc, 0.34 * sc, bk().b * 0.45 * Math.max(0.5, sc)); }
    trk.setLoad(Vtr * Kp() / TRK);
  }
  function trace() {
    const c = Math.cos(phi), n = Math.sin(phi), x = SX + K * fo.Tx * c, y = G0 + K * fo.Ty, z = SZ - K * fo.Tx * n;
    if (trN > 0) { const j = (trN - 1) * 3; if (Math.abs(trA[j] - x) + Math.abs(trA[j + 1] - y) + Math.abs(trA[j + 2] - z) < 0.02) return; }
    if (trN >= NTR) { trA.copyWithin(0, 3); trN = NTR - 1; } trA[trN * 3] = x; trA[trN * 3 + 1] = y; trA[trN * 3 + 2] = z; trN++;
    trGeo.attributes.position.needsUpdate = true; trGeo.setDrawRange(0, trN);
  }
  let bdKey = "";
  function drawBoard() {
    const key = [s[0], s[1], s[2], phi, Vin, Vtr].map((v) => v.toFixed(3)).join("|") + (env ? "e" : "") + (isoC ? "i" : "") + pr.join(",") + cycles.length + P.prel;
    if (key === bdKey) return; bdKey = key;
    bd.scr.set((c, Wd, Hd) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, Wd, Hd); c.fillStyle = "#0f172a"; c.fillRect(0, 0, Wd, 62);
      txt(c, "Экскаватор: ISO 6015 хүч, ISO 7135 ажлын бүс", 20, 32, { f: FN(36, 800), c: "#f8fafc", mw: Wd - 40 });
      const sc = 25, ox = 16 + 3 * sc, oy = 74 + 10 * sc, X2 = (x) => ox + x * sc, Y2 = (y) => oy - y * sc;
      c.save(); c.beginPath(); c.rect(12, 66, 448, Hd - 74); c.clip();
      c.fillStyle = "#d6c3a3"; c.beginPath(); c.moveTo(X2(-3), Hd); for (let x = -3; x <= 12.01; x += 0.25) c.lineTo(X2(x), Y2(x > -1.5 && x < 1.5 ? 0 : surfAt(x))); c.lineTo(X2(12), Hd); c.closePath(); c.fill();
      c.strokeStyle = "#78350f"; c.lineWidth = 2; c.beginPath(); for (let x = -3; x <= 12.01; x += 0.25) { const y = Y2(x > -1.5 && x < 1.5 ? 0 : surfAt(x)); x === -3 ? c.moveTo(X2(x), y) : c.lineTo(X2(x), y); } c.stroke();
      if (env) { c.strokeStyle = "#e11d48"; c.lineWidth = 2.5; c.setLineDash([8, 5]); c.beginPath(); env.pts.forEach(([x, y], i) => (i ? c.lineTo(X2(x), Y2(y)) : c.moveTo(X2(x), Y2(y)))); c.stroke(); c.setLineDash([]); }
      c.fillStyle = "#e3a21a"; c.fillRect(X2(-2.8), Y2(2.25), 3.9 * sc, 1.2 * sc); c.fillStyle = "#334155"; c.fillRect(X2(-2.2), Y2(0.8), 4.4 * sc, 0.8 * sc);
      c.strokeStyle = "#b45309"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(X2(EXG.A[0]), Y2(EXG.A[1])); c.lineTo(X2(fo.Bx), Y2(fo.By)); c.lineTo(X2(fo.Cx), Y2(fo.Cy)); c.stroke();
      c.strokeStyle = "#3f3f46"; c.lineWidth = 7; c.beginPath(); c.moveTo(X2(fo.Cx), Y2(fo.Cy)); c.lineTo(X2(fo.Tx), Y2(fo.Ty)); c.stroke();
      c.strokeStyle = "#64748b"; c.lineWidth = 4; for (const [a, b2, q, d2] of [[EXG.O1[0], EXG.O1[1], fo.P1x, fo.P1y], [fo.O2x, fo.O2y, fo.Q2x, fo.Q2y], [fo.Dx, fo.Dy, fo.Ex, fo.Ey]]) { c.beginPath(); c.moveTo(X2(a), Y2(b2)); c.lineTo(X2(q), Y2(d2)); c.stroke(); }
      c.fillStyle = "#dc2626"; c.beginPath(); c.arc(X2(fo.Tx), Y2(fo.Ty), 6, 0, TAU); c.fill(); c.restore();
      txt(c, "Хажуу харагдац, м", 20, Hd - 22, { f: FN(26, 700), c: "#334155", halo: "#f8fafc" });
      // баруун багана: 30–32 px, мөр бүр өргөндөө багтана (mw); даралтын утгыг баруун ирмэгт тэгшилнэ (канвасаас хэтрэхгүй)
      const x0 = 476, xr = Wd - 16; let y = 96; const ln = (s2, o) => { txt(c, s2, x0, y, Object.assign({ f: FN(30, 700) }, o, { mw: xr - x0 })); y += 40; };
      ln(`θ₁ ${nf(fo.th1 * R2D, 0)}° · θ₂ ${nf(fo.th2r * R2D, 0)}° · ψ ${nf(fo.psiR * R2D, 0)}°`, { f: FN(30, 800) });
      ln(`s = ${nf(s[0], 2)} / ${nf(s[1], 2)} / ${nf(s[2], 2)} м`);
      ln(`Шүд R ${nf(fo.Tx, 2)} м · y ${nf(fo.Ty, 2)} м · φ ${nf(phi * R2D, 0)}°`, { f: FN(30, 800), c: "#1e3a8a" });
      const pm = prel(), bx0 = x0 + 118, bw0 = 250; ["Сум", "Иш", "Шанага"].forEach((n2, i) => { const w2 = bw0 * clamp(pr[i] / (pm * 1.1), 0, 1); c.fillStyle = "#e2e8f0"; c.fillRect(bx0, y - 14, bw0, 28); c.fillStyle = relief[i] ? "#dc2626" : pr[i] > 0.8 * pm ? "#f59e0b" : "#16a34a"; c.fillRect(bx0, y - 14, w2, 28);
        c.strokeStyle = "#7f1d1d"; c.lineWidth = 3; c.beginPath(); c.moveTo(bx0 + bw0 / 1.1, y - 18); c.lineTo(bx0 + bw0 / 1.1, y + 18); c.stroke(); txt(c, n2, x0, y, { f: FN(28, 700), mw: 112 });
        txt(c, `${nf(pr[i], 1)} МПа`, xr, y, { f: FN(28, 800), c: relief[i] ? "#dc2626" : "#334155", a: "right", mw: xr - bx0 - bw0 - 10 }); y += 38; });
      ln(`R = k₁bh = ${nf(Rres, 1)} кН (h ${nf(dCut, 2)} м)`, { c: "#7c2d12" });
      ln(`Шанага ${nf(Vin, 2)} м³ → K_н ${nf(Vin * Kp() / bk().q, 2)}`);
      ln(`Самосвал ${nf(Vtr * Kp(), 1)} / ${TRK} м³ (сул)`);
      const lc = cycles[cycles.length - 1]; if (lc) ln(`Мөчлөг ${lc.tc} с → ${nf(lc.q, 0)} м³/ц`, { f: FN(30, 800), c: "#15803d" });
      else if (isoC) ln(`F_B,max ${nf(isoC.mb, 0)} · F_A,max ${nf(isoC.ma, 0)} кН`, { f: FN(30, 800), c: "#0f766e" });
    });
  }
  function setChart() {
    X.plotClear(); const cv = P.cv || "tr";
    if (cv === "tr") { X.chartCfg({ x: "R, м (эргэлтийн тэнхлэгээс)", y: "Шүдний өндөр, м", type: "line", xr: [-1, 11], yr: [-7, 10], series: [{ n: "Шүдний траектор", c: "#2563eb" }, { n: "Ажлын бүс (ISO 7135)", c: "#e11d48" }], lines: [{ y: 0, n: "газар", c: "#78350f" }] }); if (env) X.plotSet(1, env.pts.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)])); }
    else { const C = isoC || (isoC = isoCurves()), a = cv === "fb";
      X.chartCfg({ x: a ? "Шанагын цилиндрийн урт s₃, м" : "Ишний цилиндрийн урт s₂, м", y: "Шүдний хүч, кН", type: "line", xr: null, yr: [0, 200], series: [{ n: a ? "F_B — шанагын ухах хүч" : "F_A — ишний ухах хүч (R = L₂+L₃)", c: a ? "#0f766e" : "#7c3aed" }, { n: "Одоогийн байрлал", c: "#dc2626" }], lines: [] });
      X.plotSet(0, a ? C.fb : C.fa); const v = a ? isoFB(s[2]) : isoFA(s[1]); if (Number.isFinite(v)) X.plotSet(1, [[+(a ? s[2] : s[1]).toFixed(3), +v.toFixed(1)]]); }
  }
  function rebuildSoil() { const so = soilOf(); kill(F.mesh); const old = F.H; F = hfield(X, { nx: 157, nz: 69, x0: BX0, x1: BX1, z0: BZ0, z1: BZ1, y: G0, seed: 11, c0: so.c, c1: so.c1, c2: "#b8956a", dc: 0.8, df: 0.3 }); F.H.set(old); F.mark(0, F.nx - 1); F.commit(); X.g.add(F.mesh); X.tag(F.mesh, "Туршилтын талбай: хөрсний гадаргуу (heightmap) — шуудуу ухна"); }
  function checks() {
    const C = isoC || (isoC = isoCurves()), n = cycles.length; let h = `<b>ISO 6015 (p = ${nf(prel(), 1)} МПа):</b> шанагын ухах хүч F<sub>B,max</sub> = <b>${nf(C.mb, 0)} кН</b> (s₃ = ${nf(C.sb, 2)} м), ишний F<sub>A,max</sub> = <b>${nf(C.ma, 0)} кН</b> (R = L₂ + L₃ = ${nf(EXG.L2 + EXG.L3, 2)} м). Механизмын харьцаа шанагын эргэлтийн дунд хэсэгт хамгийн их, захад огцом буурна.<br>`;
    if (env) { h += `<b>Ажлын бүс (ISO 7135):</b> газрын түвшинд хүрэх ${nf(env.reachG, 2)} м, хамгийн их ухах гүн ${nf(env.depth, 2)} м, зүсэх өндөр ${nf(env.cutH, 2)} м, буулгах өндөр ${nf(env.dumpH, 2)} м.<br>`; X.step(2); }
    if (n) { const tc = cycles.reduce((a, c) => a + c.tc, 0) / n, kf = cycles.reduce((a, c) => a + c.kf, 0) / n, q = cycles.reduce((a, c) => a + c.q, 0) / n, Qt = 3600 * bk().q * kf / (tc * Kp());
      h += `<b>Бүтээмж (${n} мөчлөг):</b> t<sub>ц</sub> = ${nf(tc, 1)} с, K<sub>н</sub> = ${nf(kf, 2)}, K<sub>р</sub> = ${Kp()} → П = 3600·q·K<sub>н</sub>/(t<sub>ц</sub>·K<sub>р</sub>) = <b>${nf(Qt, 0)} м³/ц</b> (самосвалд хүрсэн хэмжилтээр ${nf(q, 0)} м³/ц). ${Vgr > 0.05 ? `Самосвалаас гадуур ${nf(Vgr, 2)} м³ асгасан.` : ""}<br>`; X.step(4); }
    else h += "Мөчлөгийн бүртгэл алга — «Авто мөчлөг» эсвэл хөшүүргээр ухаж самосвалд ачина уу.<br>";
    h += `Хөрсний ангилал ${soilOf().n}: k₁ = ${soilOf().k1} кПа — ${bk().b} м өргөн шанагаар h = ${nf(C.mb / (soilOf().k1 * bk().b), 2)} м-ээс зузаан зүсэлт шанагын хүчийг хэтрүүлнэ (хавхлага нээгдэнэ).`;
    X.result(h); X.step(5);
  }
  const I = {
    title: "Гидравлик экскаватор: цилиндрийн явалт → үений өнцөг, шүдний траектор, ISO 6015 ухах хүч, ажлын бүс, ухалт ба бүтээмж",
    goal: "20 т ангиллын экскаваторын ажлын тоноглолыг <b>цилиндрийн уртаас үений өнцөг</b> (косинусын теорем) ба шанагын <b>4 холбоост механизмаар</b> тооцож, шүдний траекторыг ажиглах; <b>ISO 6015</b>-ийн дагуу шанагын ба ишний ухах хүчийг виртуал ажлын зарчмаар тодорхойлж, механизмын харьцаа байрлалаас хэрхэн хамаарахыг харах; <b>ISO 7135</b>-ийн ажлын бүсийн гол хэмжээсийг зурах; хөрсний ангиллаар k₁·b·h эсэргүүцэл ба хамгаалах хавхлагын даралтыг хянаж шуудуу ухах, самосвалд ачиж <b>дүүргэлтийн коэффициент, мөчлөг → м³/ц</b>-ийг тооцох.",
    kit: ["Гидравлик экскаватор 20 т (1:18 загвар): сум 5.70 м, иш 2.92 м, шанага R = 1.48 м", "Сумны цилиндр 2×Ø120/85, ишний Ø140/100, шанагын Ø130/90 мм (сургалтын утга)", "Хамгаалах хавхлага 25–37 МПа, даралтын мэдрэгч 3 ш", "Шанага 0.8 / 1.0 / 1.2 м³ (ISO 7451 овоолготой)", "Туршилтын талбай: I–IV ангиллын хөрс, 3 м гүн", "Самосвал 8.5 м³ (ачих цэг)", "Хяналтын самбар, секундомер"],
    theory: "<p><b>Цилиндр → өнцөг:</b> тулгуур O, үе A ба холбоос P-ээс тогтох гурвалжинд s² = a² + b² − 2ab·cosγ → γ = arccos((a² + b² − s²)/(2ab)); сумны өнцөг θ₁ = ∠AO + γ − ∠AP. Иш мөн адил (сумны B үеийн гурвалжин). Шанага — D–E–F–G–C <b>4 холбоост механизм</b>: E цэг = тойрог(D, s₃) ∩ тойрог(F, l<sub>FE</sub>), G = тойрог(E, l<sub>EG</sub>) ∩ тойрог(C, r<sub>CG</sub>). Шүд: T = C + L₃·(cosψ, sinψ).</p>" +
      "<p><b>ISO 6015 ухах хүч</b> (тооцооны арга): ажлын даралтаар (хамгаалах хавхлагын тохиргоо) цилиндрийн хүч F<sub>ц</sub> = p·A. Виртуал ажил F<sub>ц</sub>·ds = M·dφ → <b>шанагын ухах хүч F<sub>B</sub> = p·A₃·(ds₃/dψ)/L₃</b> (шүдний тойргийн шүргэгчээр); <b>ишний ухах хүч F<sub>A</sub> = p·A₂·(ds₂/dθ₂)/(L₂ + L₃)</b> — шанагын шүд, шанагын тэнхлэг ба ишний тэнхлэг нэг шулуун дээр байх байрлалаар. ds/dφ (механизмын харьцаа) байрлалаас хамаарч хэлбэлзэнэ. Тогтворжилт, гулсалтаар хязгаарлагдах «ажлын» хүчийг энд тооцоогүй.</p>" +
      "<p><b>Ажлын бүс (ISO 7135):</b> газрын түвшинд хүрэх зай, хамгийн их ухах гүн, зүсэх ба буулгах өндөр — бүх цилиндрийн явалтын хязгаараар шүдний хүрэх мужийн гадна хүрээ.</p>" +
      "<p><b>Ухах эсэргүүцэл</b> (Зелениний хялбаршуулсан): R = k₁·b·h·(1 + 0.6·K<sub>н</sub>), k₁ — хөрсний ухах хувийн эсэргүүцэл (I: 45, II: 90, III: 160, IV: 250 кПа — сургалтын утга), b — шанагын өргөн, h — зүсэлтийн зузаан. Хүчийг хөдөлж буй цилиндрүүдэд J<sub>i</sub> = ∂T/∂s<sub>i</sub>-ээр хуваарилна: F<sub>i</sub> = R·(û·J<sub>i</sub>), p<sub>i</sub> = F<sub>i</sub>/A<sub>i</sub>; p<sub>i</sub> > p<sub>хавхлага</sub> бол цилиндр зогсоно.</p>" +
      "<p><b>Бүтээмж:</b> П = 3600·q·K<sub>н</sub>/(t<sub>ц</sub>·K<sub>р</sub>) м³/ц (байгалийн эзлэхүүнээр), K<sub>н</sub> — дүүргэлтийн, K<sub>р</sub> — сийрэгжилтийн коэффициент (I: 1.12 … IV: 1.35). Мөчлөг = ухах + эргэх + буулгах + буцах. Машины хэмжээс, коэффициентүүд — сургалтын утга.</p>",
    safety: "Экскаваторын эргэлтийн муж (сүүлний радиус + 1 м) ба сумны доор хүн байхгүй; самосвалыг жолоочийн тал руу ачиж, кабин дээгүүр шанага бүү гаргана. Шуудууны ханыг 1.25 м-ээс гүнд бэхэлгээ эсвэл налуугаар хамгаалах; ухсан хөрсийг ирмэгээс ≥ 0.5 м зайд овоолно. Шанага хөрсөнд байхад эргүүлэхгүй, хавхлагыг удаан нээлттэй байлгахгүй (тос халина). Газар доорх кабель, шугамын байршлыг урьдчилан тогтооно.",
    steps: ["Хөрсний ангилал, шанага, хавхлагын даралтыг сонгож ISO 6015-ийн ухах хүчийг тооцно", "Хөшүүргээр сум, иш, шанагыг хөдөлгөж цилиндрийн урт → өнцөг, шүдний траекторыг ажиглана", "Ажлын бүсийн хүрээг зурж ISO 7135-ийн гол хэмжээсийг тодорхойлно", "Зүсэлтийн зузааныг тохируулан шуудуу ухаж эсэргүүцэл, даралт, хавхлагыг хянана", "Самосвалд ачиж мөчлөг, дүүргэлтийн коэффициентоос бүтээмжийг тооцно", "Ухах хүчний хязгаар, бүтээмжид нөлөөлөх хүчин зүйлсийг дүгнэнэ"],
    params: [
      { k: "soil", n: "Хөрсний ангилал", opts: Object.entries(EXS).map(([a, o]) => [a, o.n]), v: "II" },
      { k: "bkt", n: "Шанага", opts: Object.entries(EXB).map(([a, o]) => [a, o.n]), v: "m" },
      { k: "prel", n: "Хамгаалах хавхлагын даралт", u: "МПа", min: 25, max: 37, step: 0.5, v: 34.5 },
      { k: "hs", n: "Зүсэлтийн зузаан (ухах горим)", u: "м", min: 0.1, max: 0.8, step: 0.05, v: 0.3 },
      { k: "cv", n: "График", opts: [["tr", "Шүдний траектор, ажлын бүс"], ["fb", "F_B — шанагын цилиндр s₃"], ["fa", "F_A — ишний цилиндр s₂"]], v: "tr" },
    ],
    actions: [{ k: "bu", n: "Сум ↑", hold: true, icon: "plus" }, { k: "bd", n: "Сум ↓", hold: true, icon: "minus" }, { k: "ai", n: "Иш татах", hold: true }, { k: "ao", n: "Иш түлхэх", hold: true },
      { k: "kc", n: "Шанага хумих", hold: true }, { k: "kd", n: "Шанага задлах", hold: true }, { k: "sl", n: "Эргэх ↺", hold: true }, { k: "sr", n: "Эргэх ↻", hold: true },
      { k: "dig", n: "Ухах (иш + шанага)", hold: true, pri: true }, { k: "auto", n: "Авто мөчлөг", icon: "play" }, { k: "env", n: "Ажлын бүс зурах", icon: "eye" }, { k: "iso", n: "ISO 6015 хүч", icon: "rec" },
      { k: "trk", n: "Самосвал солих", icon: "reset" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "R, м", y: "Өндөр, м", type: "line", series: [{ n: "Шүдний траектор", c: "#2563eb" }, { n: "Ажлын бүс", c: "#e11d48" }] },
    cols: ["Бүртгэл", "Байрлал / хугацаа", "Утга", "Коэффициент", "Дүгнэлт"],
    get view() { return fitV(X, [0.2, 11.0, 16.0], [0.0, 3.4, -0.8], 1.45, 0.85); },
    reset() {
      seed = newSeed(); exIK(6.6, 1.2, -70 * D2R, s); phi = om = 0; lastNote = -9; dCut = Rres = 0; pr.fill(0); relief.fill(0); rate.fill(0); AU.lp = 0; AU.t = 0; cmd.fill(0); Vin = Vmax = Vtr = Vsp = Vgr = 0; tSim = 0; hold = ""; cyc = null; cycles = []; env = null; isoC = null; AU.ph = 0; trkOut = 0; trN = 0; trGeo.setDrawRange(0, 0);
      F.H.set(F.H0); F.mark(0, F.nx - 1); buildBucket(); showEnv(); pose(); bdKey = ""; setChart(); X.result(null);
    },
    onParam(kk) {
      if (kk === "soil") { rebuildSoil(); buildBucket(); X.step(0); } else if (kk === "bkt") { buildBucket(); X.step(0); } else if (kk === "prel") { isoC = null; if (P.cv !== "tr") setChart(); X.step(0); } else if (kk === "cv") setChart();
    },
    onAction(kk, down) {
      if (HOLD[kk] || kk === "dig") { if (down) { AU.ph = 0; hold = kk; X.step(1); if (kk === "dig") X.step(3); } else if (hold === kk) { hold = ""; cmd.fill(0); } return; }
      if (kk === "auto") { if (AU.ph) { AU.ph = 0; cmd.fill(0); X.note("Авто мөчлөгийг зогсоов"); return; } startPose(); AU.ph = 1; X.step(3); }
      else if (kk === "env") { env = envelope(); showEnv(); X.row(["ISO 7135 ажлын бүс", `газарт ${nf(env.reachG, 2)} м`, `гүн ${nf(env.depth, 2)} м`, `зүсэх ${nf(env.cutH, 2)} м`, `буулгах ${nf(env.dumpH, 2)} м`]); X.setParam("cv", "tr"); setChart(); X.step(2); bdKey = ""; }
      else if (kk === "iso") { isoC = isoCurves(); const fb = isoFB(s[2]), fa = isoFA(s[1]);
        X.row(["ISO 6015 F_B", `s₃ = ${nf(s[2], 2)} м`, `${nf(fb, 0)} кН`, `max ${nf(isoC.mb, 0)} кН`, `p = ${nf(prel(), 1)} МПа`]); X.row(["ISO 6015 F_A", `s₂ = ${nf(s[1], 2)} м`, `${nf(fa, 0)} кН`, `max ${nf(isoC.ma, 0)} кН`, `R = ${nf(EXG.L2 + EXG.L3, 2)} м`]);
        X.setParam("cv", "fb"); setChart(); X.step(0); bdKey = ""; }
      else if (kk === "trk") { if (Vtr > 0.01) X.row(["Самосвал", "солив", `${nf(Vtr, 2)} м³ байг.`, `${nf(Vtr * Kp(), 2)} м³ сул`, `${nf(Vtr * Kp() / TRK * 100, 0)} % дүүрэлт`]); Vtr = 0; trkOut = 2.5; }
      else if (kk === "chk") checks();
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05), n = 4, h = st / n; if (!(st > 0)) return;
      for (let q = 0; q < n; q++) {
        if (hold === "dig") digCtl(); else if (hold) { cmd.fill(0); const m = HOLD[hold]; if (m) cmd[m[0]] = m[1]; } else if (AU.ph) autoCtl(h); else cmd.fill(0);
        step(h); tSim += h;
      }
      if (relief[0] + relief[1] + relief[2] && tSim - lastNote > 2.5) { lastNote = tSim; X.note("Хамгаалах хавхлага нээгдэв — зүсэлтийн зузааныг багасгах эсвэл шанагыг хумина уу", true); }
      if (trkOut > 0) { trkOut = Math.max(0, trkOut - st); const off = (trkOut > 1.25 ? 2.5 - trkOut : trkOut) * 6; trkG.position.x = -2.57 - off; trkG.visible = off < 4.5; } else { trkG.position.x = -2.57; trkG.visible = true; }
      if (Vtr * Kp() > TRK * 1.02 && tSim - lastNote > 3) { lastNote = tSim; X.note("Самосвал дүүрлээ — «Самосвал солих»", true); }
      pose(); trace(); F.commit();
      const w = W(fo.Tx, fo.Ty + 0.6, 0); lblT.pos[0] = w[0]; lblT.pos[1] = w[1]; lblT.pos[2] = w[2]; setL(lblT, `R ${nf(fo.Tx, 1)} м · y ${nf(fo.Ty, 1)} м`);
      if (I._g(dt)) { drawBoard();
        if (P.cv === "tr" && (dCut > 0.005 || hold || AU.ph)) X.plot(0, +fo.Tx.toFixed(2), +fo.Ty.toFixed(2));
        else if (P.cv === "fb" || P.cv === "fa") { const a = P.cv === "fb", v = a ? isoFB(s[2]) : isoFA(s[1]); if (Number.isFinite(v)) X.plotSet(1, [[+(a ? s[2] : s[1]).toFixed(3), +v.toFixed(1)]]); } }
    },
    _g: gate(6),
    read() {
      const f = fo; return [["Сум θ₁ / s₁", `${nf(f.th1 * R2D, 1)}° / ${nf(s[0], 3)}`, "м"], ["Иш θ₂ / s₂", `${nf(f.th2r * R2D, 1)}° / ${nf(s[1], 3)}`, "м"], ["Шанага ψ / s₃", `${nf(f.psiR * R2D, 1)}° / ${nf(s[2], 3)}`, "м"],
        ["Шүд R / y", `${nf(f.Tx, 2)} / ${nf(f.Ty, 2)}`, "м"], ["Эргэлт φ", nf(phi * R2D, 0), "°"], ["Зүсэлт h / эсэргүүцэл R", `${nf(dCut, 2)} м / ${nf(Rres, 1)}`, "кН"],
        ["Даралт сум/иш/шанага", `${nf(pr[0], 1)} / ${nf(pr[1], 1)} / ${nf(pr[2], 1)}`, "МПа"], ["F_B / F_A (одоо)", `${nf(isoFB(s[2]), 0)} / ${nf(isoFA(s[1]), 0)}`, "кН"],
        ["Шанагад (байг.) / K_н", `${nf(Vin, 2)} / ${nf(Vin * Kp() / bk().q, 2)}`, "м³"], ["Самосвалд (сул)", `${nf(Vtr * Kp(), 1)} / ${TRK}`, "м³"], ["Мөчлөг", String(cycles.length)]];
    },
    busy: () => !!((hold && (rate[0] || rate[1] || rate[2] || Math.abs(om) > 1e-3)) || AU.ph || Math.abs(om) > 1e-3 || trkOut > 0),
    // авто мөчлөгийн бүх төлөв (үе шат, хугацаа, зорилтот явалт), барьж буй хөшүүрэг, эргэлтийн хурд — дагагч ижил хөдөлгөөнийг өөрөө үргэлжлүүлнэ (1.2 с тутам үсрэхгүй)
    snap: () => ({ seed, s: Array.from(s, (v) => +v.toFixed(4)), phi: +phi.toFixed(4), om: +om.toFixed(4), hold, au: [AU.ph, AU.lp, +AU.t.toFixed(3), ...Array.from(AU.tgt, (v) => +v.toFixed(4)), ...Array.from(AU.dmp, (v) => +v.toFixed(4))],
      tS: +tSim.toFixed(3), trkOut: +trkOut.toFixed(3), Vin: +Vin.toFixed(4), Vtr: +Vtr.toFixed(4), Vgr: +Vgr.toFixed(4), cycles, env: !!env, hm: hmPack(F, K) }),
    load(o) {
      if (!o || typeof o !== "object") return; seed = (o.seed >>> 0) || seed;
      const a = arrN(o.s, 3); for (let i = 0; i < 3; i++) s[i] = num(a[i], S[i][0], S[i][1], s[i]); phi = num(o.phi, -0.6, 2.2, 0); om = num(o.om, -1.2, 1.2, 0);
      hold = typeof o.hold === "string" && (o.hold === "dig" || Object.hasOwn(HOLD, o.hold)) ? o.hold : "";
      const au = arrN(o.au, 9); AU.ph = [0, 1, 2, 3, 4, 5].includes(au[0]) ? au[0] : 0; AU.lp = [0, 1, 2, 3, 4, 5].includes(au[1]) ? au[1] : AU.ph; AU.t = num(au[2], 0, 60, 0);
      for (let i = 0; i < 3; i++) { AU.tgt[i] = num(au[3 + i], S[i][0], S[i][1], s[i]); AU.dmp[i] = num(au[6 + i], S[i][0], S[i][1], s[i]); }
      tSim = num(o.tS, 0, 1e7, tSim); trkOut = num(o.trkOut, 0, 2.5, 0); if (!hold && !AU.ph) cmd.fill(0);
      Vin = num(o.Vin, 0, 3, 0); Vtr = num(o.Vtr, 0, 20, 0); Vgr = num(o.Vgr, 0, 1e3, 0); Vmax = Vin; cyc = null;
      cycles = (Array.isArray(o.cycles) ? o.cycles.slice(-40) : []).filter((c) => c && typeof c === "object").map((c) => ({ tc: num(c.tc, 0, 1e4, 0), v: num(c.v, 0, 10, 0), tr: num(c.tr, 0, 10, 0), kf: num(c.kf, 0, 3, 0), q: num(c.q, 0, 1e4, 0) }));
      if (o.env && !env) { env = envelope(); showEnv(); } else if (!o.env && env) { env = null; showEnv(); } hmUnpack(F, K, o.hm, -400, 300); pose(); F.commit();
    },
    dispose() { kill(bkMesh); },
  };
  return I;
};

/* ======================= dozer — Бульдозер: түрэх эсэргүүцэл, гинжний зүтгэх хүч–гулсалт, призм, бүтээмж ======================= */
// хөрсний шинж (сургалтын утга): k — зүсэх хувийн эсэргүүцэл кПа, c — наалдац кПа, φ — дотоод үрэлтийн өнцөг, δ₀ — гулсалтын тогтмол,
// μ₂ — хөрс/хөрс, μ₁ — ган/хөрс үрэлт, f — хөдөлгөөний эсэргүүцлийн коэффициент, ρ — нягт т/м³, Kp — сийрэгжилт
const DZS = {
  sand: { n: "Хуурай элс", k: 60, c: 2, phi: 32, d0: 0.06, mu2: 0.62, mu1: 0.45, f: 0.10, rho: 1.65, Kp: 1.12, col: "#d2b48c", col1: "#b8956a" },
  loam: { n: "Элсэнцэр (чийг оновчтой)", k: 110, c: 18, phi: 28, d0: 0.045, mu2: 0.55, mu1: 0.50, f: 0.08, rho: 1.80, Kp: 1.25, col: "#a98458", col1: "#86623e" },
  clay: { n: "Хатуу шавар", k: 170, c: 35, phi: 18, d0: 0.055, mu2: 0.45, mu1: 0.55, f: 0.08, rho: 1.90, Kp: 1.30, col: "#8c5f3f", col1: "#6b4328" },
  wet: { n: "Нойтон шавар", k: 120, c: 12, phi: 7, d0: 0.09, mu2: 0.30, mu1: 0.60, f: 0.14, rho: 1.85, Kp: 1.25, col: "#6b5444", col1: "#54402f" },
};
// 20 т гинжит бульдозер (сургалтын утга): гинжний тулах урт Lt, ул bs, шулуун хусуур b×H, гидротрансформатортой дамжуулга
const DZ = { m: 20000, Lt: 2.70, bs: 0.56, gauge: 1.98, b: 3.40, H: 1.30, P: 120, stall: 2.6, gF: [3.8, 6.8, 11.5], gR: [4.9, 8.8, 14.9], tf: 9, eff: 0.83, phr: 35 };
M.dozer = (X) => {
  const P = X.p, K = 0.5, G0 = 0.5, BX0 = -7.8, BX1 = 7.8, BZ0 = -3.0, BZ1 = 3.0, XS = -4.2, XE = 6.6, XSD = -2.6, A = 2 * DZ.Lt * DZ.bs, VCAP = 0.8 * DZ.b * DZ.H * DZ.H;
  const so = () => pickT(DZS, P.soil, "loam"), Tmax = () => A * so().c + DZ.m * GV * Math.tan(so().phi * D2R) / 1000, R4 = () => DZ.m * GV * so().f / 1000;
  let seed = newSeed(), rn = rng(seed), x = XS, dir = 0, lifted = false, V = 0, Vloss = 0, d = 0, dl = 0, W1 = 0, W2 = 0, W3 = 0, Tq = 0, del = 0, vt = 0, v = 0, conv = 0, slip = false, stallTC = false;
  let tSim = 0, tu = 0, cyc = null, cycles = [], recs = [], lastNote = -9, plotT = 0, dist0 = XS;
  /* ---- 3D: туршилтын зурвас (heightmap), бульдозер (K), динамометрийн чарга, самбар ---- */
  let F = null, walls = null;
  function buildSoil() {
    if (F) kill(F.mesh); const s0 = so(); F = hfield(X, { nx: 157, nz: 61, x0: BX0, x1: BX1, z0: BZ0, z1: BZ1, y: G0, seed: 21, c0: s0.col, c1: s0.col1, c2: "#c4a57a", dc: 0.15, df: 0.12 });
    const r = rng(seed ^ 0x5bd1), ph = [r() * TAU, r() * TAU, r() * TAU, r() * TAU], kx = [0.55 + r() * 0.3, 1.3 + r() * 0.6, 2.9 + r() * 0.9, 0.9 + r()];
    for (let j = 0; j < F.nz; j++) for (let i = 0; i < F.nx; i++) { const xx = BX0 + i * F.dx, zz = BZ0 + j * F.dz, v2 = j * F.nx + i;
      F.H0[v2] = G0 + K * (0.035 * Math.sin(kx[0] * xx + ph[0]) + 0.02 * Math.sin(kx[1] * xx + ph[1]) * Math.cos(kx[3] * zz + ph[3]) + 0.012 * Math.sin(kx[2] * (xx + zz) + ph[2])); }
    F.H.set(F.H0); F.mark(0, F.nx - 1); F.commit(); X.g.add(F.mesh); X.tag(F.mesh, "Туршилтын зурвас 31 × 12 м — хөрсний гадаргуу (heightmap)");
  }
  buildSoil(); walls = blockWalls(X, BX0, BX1, BZ0, BZ1, G0 - 0.08, [[0.15, "#6b8f3a"], [0.85, "#8c6a48"]]); X.g.add(walls);
  const dzG = new T.Group(); dzG.scale.setScalar(K); X.g.add(dzG);
  const yel = X.mat("#e3a21a", { m: 0.3, r: 0.45 }), dark = X.mat("#2f343b", { m: 0.4, r: 0.5 }), blk = X.mat("#18181b", { r: 0.8 }), glass = X.mat("#1e293b", { m: 0.3, r: 0.08 });
  const bodyG = new T.Group(); dzG.add(bodyG);   // гинж + их бие (налалт pitch)
  const ad = (m, x2, y, z) => { m.position.set(x2, y, z); bodyG.add(m); return m; };
  ad(X.rbox(1.6, 1.05, 1.35, 0.1, yel), -1.95, 0.95, 0); ad(X.rbox(1.35, 2.2, 1.65, 0.1, yel), -3.25, 0.95, 0); ad(boxC(X, 0.05, 0.95, 1.45, glass), -2.56, 2.4, 0); ad(boxC(X, 1.1, 0.9, 0.04, glass), -3.25, 2.45, 0.84);
  ad(X.rbox(0.5, 0.9, 1.6, 0.06, yel), -4.15, 0.95, 0); ad(X.rbox(4.0, 0.35, 2.2, 0.06, dark), -2.3, 0.62, 0); ad(cylA(X, 0.07, 0.8, dark), -1.7, 2.35, 0.4);
  X.tag(bodyG.children[1], "Бульдозер 20 т: хөдөлгүүр 150 кВт, гидротрансформатор + planetary хурдны хайрцаг (сургалтын загвар)");
  // гинж (InstancedMesh, 2 тал × 46 ул) — гинжний хурд v_t, газрын хурд v = v_t(1 − δ)
  const NS = 46, shoes = new T.InstancedMesh(new T.BoxGeometry(0.19, 0.07, DZ.bs), blk, NS * 2), m4 = new T.Matrix4(), qq = new T.Quaternion(), ee = new T.Euler(), vv = new T.Vector3(), one = new T.Vector3(1, 1, 1);
  const TR = { x0: -3.9, x1: -0.95, r: 0.42 }, TP = 2 * (TR.x1 - TR.x0) + TAU * TR.r; bodyG.add(shoes); X.tag(shoes, "Гинж: тулах урт 2.70 м, ул 560 мм — хөрсөнд зүтгэх хүч үүсгэнэ");
  function placeShoes() {
    const Ls = TR.x1 - TR.x0, r = TR.r;
    for (let sd = 0; sd < 2; sd++) for (let n = 0; n < NS; n++) {
      let u = ((n / NS * TP - tu) % TP + TP) % TP, xx, y, a;
      if (u < Ls) { xx = TR.x1 - u; y = 0.035; a = 0; } else if (u < Ls + Math.PI * r) { const t = (u - Ls) / r; xx = TR.x0 - Math.sin(t) * r; y = r - Math.cos(t) * r; a = -t; }
      else if (u < 2 * Ls + Math.PI * r) { xx = TR.x0 + (u - Ls - Math.PI * r); y = 2 * r - 0.035; a = Math.PI; } else { const t = (u - 2 * Ls - Math.PI * r) / r; xx = TR.x1 + Math.sin(t) * r; y = r + Math.cos(t) * r; a = Math.PI - t; }
      ee.set(0, 0, a); qq.setFromEuler(ee); vv.set(xx, y, (sd ? 1 : -1) * DZ.gauge / 2); m4.compose(vv, qq, one); shoes.setMatrixAt(sd * NS + n, m4);
    }
    shoes.instanceMatrix.needsUpdate = true;
  }
  for (const sd of [-1, 1]) { const fr = boxC(X, 2.9, 0.4, 0.4, dark); fr.position.set(-2.42, 0.42, sd * DZ.gauge / 2); bodyG.add(fr); for (const xx of [TR.x0, TR.x1]) { const w = cylA(X, 0.38, 0.45, dark, "z"); w.position.set(xx, 0.42, sd * DZ.gauge / 2); bodyG.add(w); } }
  // хусуур: хотгор нүүр (шулуун хусуур b × H), түлхэх рам, өргөх цилиндр
  const bladeG = new T.Group(); dzG.add(bladeG);
  bladeG.add((() => { const s = new T.Shape(); [[0, 0], [-0.12, 0.4], [-0.12, 0.85], [-0.02, 1.15], [0.12, 1.32], [0.04, 1.36], [-0.11, 1.2], [-0.21, 0.86], [-0.21, 0.38], [-0.1, -0.02]].forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: DZ.b, bevelEnabled: false }); g.translate(0, 0, -DZ.b / 2); return new T.Mesh(g, yel); })());
  const edge = boxC(X, 0.12, 0.08, DZ.b, X.mat("#a8a29e", { m: 0.8, r: 0.3 })); edge.position.set(-0.02, 0.03, 0); bladeG.add(edge); X.tag(bladeG.children[0], "Шулуун хусуур 3.40 × 1.30 м, огтлох өнцөг α (SAE J1265 багтаамж 0.8·b·H²)");
  const arms = [-1, 1].map((sd) => { const g = new T.Group(); const m = boxC(X, 1, 0.22, 0.2, yel); m.position.x = 0.5; g.add(m); g.position.z = sd * 1.25; dzG.add(g); return g; });
  const lcyl = [hcyl(X, 0.07, 0.9, -0.75), hcyl(X, 0.07, 0.9, 0.75)]; lcyl.forEach((c) => dzG.add(c.g));
  // призм: нормчлогдсон шаантаг (Lp = Hp = b = 1), seed-тэй жижиг хэлбэлзэлтэй → scale-ээр morph
  const prism = (() => { const nxp = 7, nzp = 9, pos = new Float32Array(nxp * nzp * 3 * 2), r = rng(77); let k = 0; const idx = [];
    for (let j = 0; j < nzp; j++) for (let i = 0; i < nxp; i++) { const u = i / (nxp - 1), w = j / (nzp - 1) - 0.5, edgeF = 1 - Math.pow(Math.abs(w) * 2, 4); pos[k++] = u; pos[k++] = Math.max(0, Math.pow(1 - u, 0.85) * edgeF * (0.92 + 0.12 * r())); pos[k++] = w; }
    for (let j = 0; j < nzp - 1; j++) for (let i = 0; i < nxp - 1; i++) { const a = j * nxp + i; idx.push(a, a + 1, a + nxp, a + 1, a + nxp + 1, a + nxp); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos.subarray(0, nxp * nzp * 3), 3)); g.setIndex(idx); g.computeVertexNormals();
    // өөрийн материал (X.mat-ийн хуваалцсан кэшийг өөрчлөхгүй): өнгийг хөрсөөр солино, dispose-д чөлөөлнө
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: X.col(so().col1), roughness: 0.95, metalness: 0, side: T.DoubleSide })); X.g.add(m); X.tag(m, "Хусуурын өмнөх хөрсний призм (сул эзлэхүүн V)"); return m; })();
  const prismCol = () => prism.material.color.copy(X.col(so().col1));
  // динамометрийн чарга (бетон ачаа) ба гинж/хүчний мэдрэгч
  const sled = new T.Group(); X.g.add(sled); sled.add(X.rbox(1.3, 0.55, 1.1, 0.04, "#9ca3af")); const sk = X.box(1.45, 0.06, 1.2, "#475569"); sled.add(sk);
  const lc = X.screen(0.7, 0.32, { px: 256, bg: "#0b1a12" }); lc.mesh.position.set(0, 0.85, 0.56); sled.add(lc.mesh); X.tag(sled.children[0], "Динамометрийн ачааны чарга — тоормослох хүч DP тохируулна");
  const chainGeo = new T.BufferGeometry(); chainGeo.setAttribute("position", new T.BufferAttribute(new Float32Array(6), 3)); const chain = new T.Line(chainGeo, new T.LineBasicMaterial({ color: X.col("#111827") })); chain.frustumCulled = false; X.g.add(chain);
  const bd = board(X, 10, 5, { y: 0.4, px: 1024, tx: 0.15 }); X.add(bd.g, 0.5, G0, -3.3); X.tag(bd.scr.mesh, "Самбар: эсэргүүцлийн бүрдэл, зүтгэх хүч–гулсалт, хурд, призм");
  const lblV = X.label("", [0, 0, 0]);
  /* ---- загвар ---- */
  const gearV = (rev) => (rev ? DZ.gR : DZ.gF)[clamp((+P.gear || 1) - 1, 0, 2)] / 3.6;
  // гидротрансформатор: v_t(T) = min(v_g, P/T)·(1 − (T/F_st)⁴), F_st = 2.6·P/v_g (сургалтын шинж)
  function vtOf(Tk, rev) { const vg = gearV(rev), Fst = DZ.stall * DZ.P / vg; if (Tk >= Fst) return 0; return Math.min(vg, DZ.P / Math.max(Tk, 1e-3)) * (1 - Math.pow(Tk / Fst, 4)); }
  const slipOf = (Tk) => { const tm = Tmax(); return Tk >= 0.995 * tm ? 1 : -so().d0 * Math.log(1 - Tk / tm); };
  const colAt = (wx) => clamp(Math.round((wx - BX0) / F.dx), 1, F.nx - 2);
  const halfRows = () => { const hb = DZ.b / 2 * K; return [clamp(Math.ceil((-hb - BZ0) / F.dz), 1, F.nz - 2), clamp(Math.floor((hb - BZ0) / F.dz), 1, F.nz - 2)]; };
  const JR = halfRows();
  // гинжний доорх газрын түвшин (урд/хойд) → их биеийн налалт ба хусуурын өндөр
  const trk = { yf: G0, yr: G0 };
  function ground() { let sf = 0, sr = 0, n = 0; for (const zz of [-DZ.gauge / 2 * K, DZ.gauge / 2 * K]) { sf += F.at(x - 1.2 * K, zz) + F.at(x - 1.9 * K, zz); sr += F.at(x - 3.0 * K, zz) + F.at(x - 3.7 * K, zz); n += 2; } trk.yf = sf / n; trk.yr = sr / n; }
  const bladeY = () => { const hc = (+P.h || 0) / 100 * K; if (lifted || dir < 0 || P.test === "dyno") return trk.yf + 0.4 * K; return P.gnss ? G0 - hc : trk.yf + (trk.yf - trk.yr) / (1.8 * K) * 1.55 * K - hc; };   // GNSS: төслийн хавтгай (анхны дундаж түвшин − h)
  function forces(yb) {
    const s0 = so(), al = (+P.al || 55) * D2R, kAl = 1 + 0.012 * ((+P.al || 55) - 55), Gpr = V / s0.Kp * s0.rho * GV;
    let sum = 0, n = 0; const i = colAt(x + 0.5 * F.dx); for (let j = JR[0]; j <= JR[1]; j++) { sum += Math.max(0, F.H[j * F.nx + i] - yb); n++; } d = n ? sum / n / K : 0;
    W1 = dir > 0 && P.test !== "dyno" ? s0.k * kAl * DZ.b * d : 0; W2 = Gpr * s0.mu2; W3 = Gpr * s0.mu1 * Math.cos(al) ** 2;
    return W1 + W2 + W3 + R4() + (P.test === "dyno" && dir > 0 ? +P.dp || 0 : 0);
  }
  function cutCols(xa, xb, yb) {
    const ia = colAt(xa) + 1, ib = colAt(xb), cellV = F.dx * F.dz / (K * K * K), s0 = so(); if (ib < ia) return;
    let cut = 0, fill = 0;
    for (let i = ia; i <= ib; i++) for (let j = JR[0]; j <= JR[1]; j++) { const v2 = j * F.nx + i, hh = F.H[v2];
      if (hh > yb) { cut += hh - yb; F.H[v2] = yb; } else if ((+P.h || 0) < 0 && V > 0.02 && hh < yb) { const f2 = Math.min(yb - hh, V * K * K * K / (F.dx * F.dz)); F.H[v2] += f2; V = Math.max(0, V - f2 * cellV); fill += f2; } }
    V += cut * cellV * s0.Kp; F.mark(ia, ib);
    // хажуугийн алдагдал (далан): V·k_s·Δx, багтаамжаас хэтэрвэл огцом өснө
    const dxm = (xb - xa) / K, ks = 0.025 + 0.09 * Math.max(0, V / VCAP - 0.85), loss = Math.min(V, V * ks * dxm);
    if (loss > 0) { V -= loss; Vloss += loss; const vh = loss / 2 * K * K * K, zz = (DZ.b / 2 + 0.25) * K; F.deposit(xb - 0.3 * K, -zz, vh, 0.16); F.deposit(xb - 0.3 * K, zz, vh, 0.16); }
  }
  function stepF(h) {
    ground(); const yb = bladeY(), rev = dir < 0; Tq = dir ? forces(yb) : R4();
    del = slipOf(Tq); slip = del >= 0.999; const Te = slip ? Tmax() : Tq; vt = dir ? vtOf(Te, rev) : 0; stallTC = dir !== 0 && vt <= 1e-4; v = vt * (1 - Math.min(del, 1));
    tu += vt * h; const xo = x;
    if (dir > 0) { x = Math.min(XE, x + v * h * K); if (P.test !== "dyno") cutCols(xo, x, yb); else if (x >= XE - 1e-3) x = XSD; if (x >= XE - 1e-3 && P.test !== "dyno") { dir = 0; X.note("Зурвасын төгсгөл — призмийг буулгана уу", true); } }
    else if (dir < 0) { x = Math.max(XS, x - v * h * K); if (x <= XS + 1e-3) { dir = 0; if (cyc && cyc.del != null) cycEnd(); } }
  }
  function cycEnd() { const tc = tSim - cyc.t0 + DZ.tf, vb = cyc.del, Q = 3600 * vb * DZ.eff / tc;
    cycles.push({ tc: +tc.toFixed(1), v: +vb.toFixed(2), q: +Q.toFixed(1), L: +cyc.L.toFixed(1), loss: +cyc.loss.toFixed(2) }); if (cycles.length > 30) cycles.shift();
    X.row(["Мөчлөг " + cycles.length, `${nf(cyc.L, 1)} м`, `V = ${nf(vb, 2)} м³ (байг.)`, `t = ${nf(tc, 0)} с (+${DZ.tf} с араа)`, `П = ${nf(Q, 0)} м³/ц`]); cyc = null; X.step(4); }
  function dropPrism() { if (V < 0.01) { lifted = !lifted; return; }
    const vb = V / so().Kp; F.deposit(x + 0.55 * K, 0, V * K * K * K, 0.32 + 0.05 * Math.sqrt(V)); if (cyc) { cyc.del = vb; cyc.L = (x - XS) / K; cyc.loss = Vloss; }
    X.row(["Призм буулгав", `x = ${nf((x - XS) / K, 1)} м`, `V = ${nf(V, 2)} м³ сул`, `${nf(vb, 2)} м³ байг.`, `алдагдал ${nf(Vloss, 2)} м³`]); V = 0; dir = 0; lifted = true; X.step(3); }
  /* ---- дүрслэл ---- */
  function pose() {
    ground(); const pitch = Math.atan2(trk.yf - trk.yr, 1.8 * K), yb = bladeY();
    bodyG.rotation.z = pitch; dzG.position.set(x, (trk.yf + trk.yr) / 2 + Math.sin(pitch) * 2.45 * K, 0); bladeG.position.set(0, (yb - dzG.position.y) / K, 0);
    const by = bladeG.position.y; for (const g of arms) { const ax = -2.2, ay = 0.55 + Math.sin(pitch) * -2.2, bx = -0.2, bY = by + 0.35; g.position.x = ax; g.position.y = ay; g.rotation.z = Math.atan2(bY - ay, bx - ax); g.scale.x = Math.hypot(bx - ax, bY - ay); }
    for (const c of lcyl) c.place(-1.35, 1.75 + Math.sin(pitch) * -1.35, -0.28, by + 1.05);
    placeShoes();
    const s0 = so(), tr = Math.tan(DZ.phr * D2R), Hp = Math.min(DZ.H * 1.2, Math.sqrt(2 * Math.max(V, 0) * tr / DZ.b)), Lp = Hp / tr;
    prism.visible = V > 0.01 && !lifted; prism.position.set(x + 0.02 * K, yb, 0); prism.scale.set(Math.max(0.01, Lp * K), Math.max(0.01, Hp * K), DZ.b * 0.98 * K);
    const dyn = P.test === "dyno"; sled.visible = chain.visible = dyn; lc.mesh.visible = dyn;
    if (dyn) { const sx = x - 7.6 * K, sy = F.at(sx, 0); sled.position.set(sx, sy, 0); const a = chainGeo.attributes.position.array; a[0] = x - 4.35 * K; a[1] = dzG.position.y + 0.3 * K; a[2] = 0; a[3] = sx + 0.65; a[4] = sy + 0.3; a[5] = 0; chainGeo.attributes.position.needsUpdate = true; }
    lblV.pos[0] = x - 2 * K; lblV.pos[1] = dzG.position.y + 3.6 * K; lblV.pos[2] = 0;
  }
  let bdKey = "";
  function drawBoard() {
    const key = [x, V, Tq, del, vt].map((q) => q.toFixed(3)).join("|") + P.test + P.soil + P.gear + recs.length;
    if (key === bdKey) return; bdKey = key; const tm = Tmax();
    bd.scr.set((c, Wd, Hd) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, Wd, Hd); c.fillStyle = "#0f172a"; c.fillRect(0, 0, Wd, 60);
      txt(c, P.test === "dyno" ? "Динамометр: зүтгэх хүч — гулсалт" : "Түрэх эсэргүүцэл W = W₁ + W₂ + W₃ + W₄", 18, 31, { f: FN(34, 800), c: "#f8fafc", mw: Wd - 36 });
      const pts = [], pp = []; for (let i = 0; i <= 40; i++) { const dd = i / 40 * 0.5, T2 = tm * (1 - Math.exp(-dd / so().d0)), vt2 = vtOf(T2, false); pts.push([dd * 100, T2]); pp.push([dd * 100, Math.max(0, (T2 - R4()) * vt2 * (1 - dd))]); }
      gplot(c, 6, 66, 448, Hd - 70, [{ pts, c: "#2563eb", w: 4 }, { pts: pp, c: "#16a34a", w: 4 }, { pts: [[Math.min(del, 0.5) * 100, Math.min(Tq, tm)]], c: "#dc2626", dots: 11, line: false }, { pts: recs.map((r) => [r.d, r.dp + R4()]), c: "#0f172a", dots: 6, line: false }], { fs: 24, xr: [0, 50], yr: [0, Math.max(200, tm * 1.1)], xl: "δ, %", yl: "T кН · P кВт", b: 60, l: 70, nx: 5, ny: 4 });
      const x0 = 472; let y = 96; const ln = (s2, o) => { txt(c, s2, x0, y, Object.assign({ f: FN(30, 700) }, o, { mw: Wd - x0 - 14 })); y += 41; };
      ln(`T_max = ${nf(tm, 0)} кН (A·c + G·tanφ)`, { f: FN(30, 800), c: "#1e3a8a" }); ln(`T = ${nf(Tq, 1)} кН → δ = ${nf(Math.min(del, 1) * 100, 1)} %`, { f: FN(30, 800), c: slip ? "#dc2626" : "#0f172a" });
      ln(`W₁ ${nf(W1, 1)} кН (h ${nf(d * 100, 0)} см)`); ln(`W₂+W₃ ${nf(W2 + W3, 1)} · W₄ ${nf(R4(), 1)} кН`);
      if (P.test === "dyno") ln(`DP = ${nf(+P.dp, 0)} кН`, { f: FN(30, 800), c: "#7c2d12" });
      ln(`v ${nf(v * 3.6, 2)} км/ц (гинж ${nf(vt * 3.6, 2)}, F${P.gear || 1})`, { c: "#0f766e" });
      ln(`Призм ${nf(V, 2)} / ${nf(VCAP, 1)} м³`); ln(`Алдагдал ${nf(Vloss, 2)} м³`);
      if (slip) ln("⚠ Гинж буксуурна (T ≥ T_max)", { f: FN(30, 800), c: "#dc2626" }); else if (stallTC) ln("⚠ Гидротрансформатор зогсолт", { f: FN(30, 800), c: "#dc2626" });
    });
  }
  function setChart() {
    X.plotClear();
    if ((P.cv || "push") === "push") X.chartCfg({ x: "Зай, м", y: "Хүч, кН", type: "line", xr: [0, 22], yr: null, series: [{ n: "W нийт", c: "#dc2626" }, { n: "W₁ зүсэх", c: "#f59e0b" }, { n: "W₂+W₃ призм", c: "#2563eb" }], lines: [{ y: +Tmax().toFixed(0), n: "T_max", c: "#16a34a" }] });
    else { X.chartCfg({ x: "Гулсалт δ, %", y: "DP, кН · P_db, кВт", type: "both", xr: [0, 40], yr: [0, 220], series: [{ n: "DP хэмжилт", c: "#2563eb" }, { n: "P_db хэмжилт", c: "#16a34a" }, { n: "DP загвар", c: "#93c5fd" }, { n: "P_db загвар", c: "#86efac" }], lines: [] });
      X.plotSet(0, recs.map((r) => [r.d, r.dp])); X.plotSet(1, recs.map((r) => [r.d, r.p])); const m1 = [], m2 = [];
      for (let i = 0; i <= 40; i++) { const dd = i / 100, T2 = Tmax() * (1 - Math.exp(-dd / so().d0)), dp = T2 - R4(); if (dp < 0) continue; const vt2 = vtOf(T2, false); m1.push([i, +dp.toFixed(1)]); m2.push([i, +(dp * vt2 * (1 - dd)).toFixed(1)]); }
      X.plotSet(2, m1); X.plotSet(3, m2); }
  }
  function optSlip() { let best = 0, bd2 = 0; for (let i = 1; i <= 400; i++) { const dd = i / 1000, T2 = Tmax() * (1 - Math.exp(-dd / so().d0)), p = (T2 - R4()) * vtOf(T2, false) * (1 - dd); if (p > best) { best = p; bd2 = dd; } } return { d: bd2, p: best }; }
  function checks() {
    const o = optSlip(), tm = Tmax(); let h = `<b>Зүтгэх чадвар (${so().n}):</b> T<sub>max</sub> = A·c + G·tanφ = ${nf(A, 2)}·${so().c} + ${nf(DZ.m * GV / 1000, 0)}·tan${so().phi}° = <b>${nf(tm, 0)} кН</b> (φ<sub>зүт</sub> = ${nf(tm / (DZ.m * GV / 1000), 2)}), δ₀ = ${so().d0}.<br>`;
    if (recs.length >= 3) { const b = recs.reduce((a, r) => (r.p > a.p ? r : a), recs[0]); h += `Динамометр (F${P.gear || 1}, ${recs.length} цэг): зүтгэх чадлын max <b>${nf(b.p, 0)} кВт</b> δ ≈ ${nf(b.d, 1)} %-д (загвар: ${nf(o.p, 0)} кВт, δ<sub>опт</sub> = ${nf(o.d * 100, 1)} %). Гулсалт δ<sub>опт</sub>-оос их бол гинж хөрсийг зүсэж, чадал алдагдана.<br>`; X.step(2); }
    else h += `Загварын оновчтой гулсалт δ<sub>опт</sub> = ${nf(o.d * 100, 1)} % (F${P.gear || 1}, P<sub>db,max</sub> = ${nf(o.p, 0)} кВт) — динамометрээр ≥ 3 цэг бүртгэж баталгаажуулна уу.<br>`;
    if (cycles.length) { const n = cycles.length, q = cycles.reduce((a, c) => a + c.q, 0) / n, vb = cycles.reduce((a, c) => a + c.v, 0) / n; h += `<b>Бүтээмж (${n} мөчлөг):</b> призм ${nf(vb, 2)} м³ (байг.), П = 3600·V·k<sub>ашиг</sub>/t<sub>ц</sub> ≈ <b>${nf(q, 0)} м³/ц</b>; SAE J1265 хусуурын багтаамж ${nf(VCAP, 1)} м³ (сул). Хажуугийн алдагдал зөөх зайтай пропорционал — 30–50 м-ээс хол түрэх нь үр ашиггүй.<br>`; }
    let s2 = 0, n2 = 0, mean = 0; const i0 = colAt(XS + 0.5), i1 = colAt(XE - 1.5); for (let i = i0; i <= i1; i++) for (let j = JR[0] + 2; j <= JR[1] - 2; j++) { mean += F.H[j * F.nx + i]; n2++; } mean /= Math.max(1, n2);
    for (let i = i0; i <= i1; i++) for (let j = JR[0] + 2; j <= JR[1] - 2; j++) { const e = F.H[j * F.nx + i] - mean; s2 += e * e; }
    h += `Зурвасын гадаргуугийн хазайлт σ = ${nf(Math.sqrt(s2 / Math.max(1, n2)) / K * 1000, 0)} мм (${P.gnss ? "GNSS-ийн 3D удирдлагатай — төсөл хавтгайгаар" : "гинжний байрлалаас хамааралтай — гинж ухалт руу ороход гүн нэмэгдэнэ"}).`;
    X.result(h); X.step(5);
  }
  const I = {
    title: "Гинжит бульдозер: түрэх эсэргүүцэл, гинжний зүтгэх хүч–гулсалт, зүтгэх чадлын оновчтой гулсалт, призм ба бүтээмж",
    goal: "Бульдозерын хусуурын <b>зүсэх гүн, огтлох өнцөг, призмийн эзлэхүүнээс</b> түрэх эсэргүүцэл W = k·b·h + V·γ·(μ₂ + μ₁cos²α) + G·f-ийг тодорхойлох; гинж–хөрсний <b>зүтгэх хүч–гулсалтын</b> T = T<sub>max</sub>(1 − e<sup>−δ/δ₀</sup>), T<sub>max</sub> = A·c + G·tanφ хамаарлыг динамометрээр хэмжиж <b>зүтгэх чадлын оновчтой гулсалтыг</b> олох; призмийн өсөлт, хажуугийн алдагдал, зөөх зайнаас <b>бүтээмж</b>, GNSS удирдлагатай/удирдлагагүй <b>тэгшилгээний нарийвчлалыг</b> харьцуулах.",
    kit: ["Гинжит бульдозер 20 т (1:20 загвар), шулуун хусуур 3.40 × 1.30 м", "Гидротрансформатортой дамжуулга F1–F3, R1–R3", "Туршилтын зурвас 31 × 12 м: элс, элсэнцэр, шавар, нойтон шавар", "Динамометр: тоормослох чарга + хүчний мэдрэгч 0–250 кН", "Гинжний ба газрын хурд хэмжигч (гулсалт)", "GNSS/лазер 3D удирдлагын систем (сонголт)", "Хэмжих тууз, нивелир"],
    theory: "<p><b>Түрэх эсэргүүцэл:</b> W = W₁ + W₂ + W₃ + W₄; W₁ = k·b·h — хусуураар зүсэх (k — зүсэх хувийн эсэргүүцэл, огтлох өнцөг α-аас хамаарна), W₂ = G<sub>пр</sub>·μ₂ — призмийг хөрсөн дээгүүр чирэх, W₃ = G<sub>пр</sub>·μ₁·cos²α — хөрс хусуурын нүүрээр дээш гулсах, W₄ = G·f — машины хөдөлгөөний эсэргүүцэл; G<sub>пр</sub> = V·γ.</p>" +
      "<p><b>Гинжний зүтгэх хүч</b> (Мор–Кулон, Янощи–Ханамото): хөрсний зүсэлтийн бат бэх τ = c + σ·tanφ → T<sub>max</sub> = A·c + G·tanφ, A = 2·L·b<sub>ул</sub>. Гулсалтаас хамаарал T = T<sub>max</sub>(1 − e<sup>−δ/δ₀</sup>), δ = 1 − v/v<sub>т</sub>; δ₀ ≈ 2K/L (K — хөрсний зүсэлтийн хэв гажилтын модуль). Хүрэлцэхгүй бол гинж буксуурна.</p>" +
      "<p><b>Зүтгэх чадал:</b> P<sub>db</sub> = DP·v = (T − G·f)·v<sub>т</sub>(1 − δ); гидротрансформатор v<sub>т</sub>(T)-г тодорхойлно (P = const муж, зогсолтод 0). Зүтгэх АҮК η = DP(1 − δ)/T. P<sub>db</sub> хамгийн их байх <b>оновчтой гулсалт</b> гинжит машинд ихэвчлэн 7–15 %.</p>" +
      "<p><b>Призм ба бүтээмж:</b> SAE J1265 шулуун хусуурын багтаамж V = 0.8·b·H²; призм зөөх явцад хажуу тийш асгарч V(x) буурна (k<sub>s</sub> ≈ 0.025 м⁻¹ + хэтэрсэн дүүргэлт). П = 3600·V·k<sub>ашиг</sub>/t<sub>ц</sub>, t<sub>ц</sub> = l<sub>з</sub>/v₁ + l<sub>т</sub>/v₂ + (l<sub>з</sub> + l<sub>т</sub>)/v₃ + t<sub>а</sub>. Бүх коэффициент — сургалтын утга.</p>",
    safety: "Бульдозерын хөдөлгөөний мужид (урд, хойд 5 м) хүн байхгүй; ухрахдаа дуут дохио, толь, камерыг ашиглана. Хусуурыг газарт буулгасан байдалд л зогсооно. Налуу ирмэг, шуудууны захад гинжийг ойртуулахгүй. Динамометрийн туршилтад гинж/трос тасрах аюулын бүсэд (урт × 1.5) зогсохгүй; хүчний мэдрэгчийн хязгаарыг хэтрүүлэхгүй.",
    steps: ["Хөрсний төрөл, араа, хусуурын огтлох өнцгийг сонгоно", "Динамометрээр ачааллыг шатлан нэмж зүтгэх хүч–гулсалтыг бүртгэнэ", "Зүтгэх чадлын оновчтой гулсалтыг тодорхойлно", "Зүсэх гүнийг тохируулж түрэх: W-ийн бүрдэл, призм, хажуугийн алдагдлыг ажиглана", "Призмийг буулгаж буцаад мөчлөг, бүтээмжийг тооцно", "Тэгшилгээний нарийвчлалыг (GNSS-тэй/гүй) үнэлж дүгнэнэ"],
    params: [
      { k: "test", n: "Сорил", opts: [["push", "Түрэх (хусуурын ажил)"], ["dyno", "Динамометр (зүтгэх хүч)"]], v: "push" },
      { k: "soil", n: "Хөрс", opts: Object.entries(DZS).map(([a, o]) => [a, o.n]), v: "loam" },
      { k: "gear", n: "Араа", opts: [[1, "F1 / R1"], [2, "F2 / R2"], [3, "F3 / R3"]], v: 1 },
      { k: "h", n: "Зүсэх гүн h (− өргөсөн)", u: "см", min: -20, max: 40, step: 1, v: 15 },
      { k: "al", n: "Огтлох өнцөг α", u: "°", min: 45, max: 65, step: 1, v: 55 },
      { k: "dp", n: "Динамометрийн ачаалал DP", u: "кН", min: 0, max: 220, step: 5, v: 40 },
      { k: "gnss", n: "Хусуурын 3D удирдлага (GNSS)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["push", "Эсэргүүцэл — зай"], ["dyno", "DP, P_db — гулсалт"]], v: "push" },
    ],
    actions: [{ k: "go", n: "Урагш / зогсох", pri: true, icon: "play" }, { k: "lift", n: "Призм буулгах", icon: "minus" }, { k: "rev", n: "Буцах", icon: "reset" }, { k: "dpu", n: "DP +20 кН", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Зай, м", y: "Хүч, кН", type: "line", series: [{ n: "W нийт", c: "#dc2626" }] },
    cols: ["Бүртгэл", "Байрлал / ачаалал", "Утга 1", "Утга 2", "Дүгнэлт"],
    get view() { return fitV(X, [0.3, 10.5, 16.0], [0.2, 2.4, -0.8], 1.45, 0.85); },
    reset() {
      seed = newSeed(); rn = rng(seed); x = XS; dir = 0; lifted = false; V = Vloss = 0; tSim = 0; tu = 0; cyc = null; cycles = []; recs = []; plotT = 0; lastNote = -9; d = W1 = W2 = W3 = Tq = del = vt = v = 0; slip = stallTC = false; dist0 = XS;
      buildSoil(); prismCol(); pose(); bdKey = ""; setChart(); X.result(null);
    },
    onParam(k) {
      if (k === "soil") { const keep = F.H.slice(); buildSoil(); F.H.set(keep); F.mark(0, F.nx - 1); F.commit(); prismCol(); setChart(); X.step(0); }
      else if (k === "test") { dir = 0; x = P.test === "dyno" ? XSD : XS; lifted = P.test === "dyno"; X.setParam("cv", P.test === "dyno" ? "dyno" : "push"); setChart(); bdKey = ""; }
      else if (k === "cv" || k === "gear") { setChart(); X.step(0); } else if (k === "al") X.step(0);
    },
    onAction(k) {
      if (k === "go") { if (dir > 0) { dir = 0; return; } if (x >= XE - 1e-3 && P.test !== "dyno") { X.note("Зурвасын төгсгөлд байна — «Буцах»", true); return; }
        if (P.test !== "dyno" && x <= XS + 0.05) { cyc = { t0: tSim, del: null, L: 0, loss: 0 }; Vloss = 0; dist0 = x; X.plotClear(); } dir = 1; lifted = false; }
      else if (k === "rev") { if (P.test === "dyno") { x = XSD; dir = 0; return; } if (V > 0.05) dropPrism(); dir = -1; lifted = true; }
      else if (k === "lift") { if (P.test === "dyno") return; dropPrism(); }
      else if (k === "dpu") { if (P.test !== "dyno") { X.setParam("test", "dyno"); I.onParam("test"); } X.setParam("dp", (+P.dp + 20) > 220 ? 0 : +P.dp + 20); X.step(1); }
      else if (k === "rec") {
        if (P.test === "dyno") { if (dir <= 0) { X.note("Бульдозерыг урагш хөдөлгөж (Урагш) байж бүртгэнэ", true); return; } const dp = +P.dp, pdb = dp * v, eta = Tq > 0 ? dp * (1 - del) / Tq : 0;
          recs.push({ dp, d: +(Math.min(del, 1) * 100).toFixed(2), v: +(v * 3.6).toFixed(2), p: +pdb.toFixed(1) }); if (recs.length > 60) recs.shift();
          X.row(["Динамометр F" + (P.gear || 1), `DP = ${dp} кН`, `δ = ${nf(Math.min(del, 1) * 100, 1)} %`, `v = ${nf(v * 3.6, 2)} км/ц`, `P = ${nf(pdb, 0)} кВт, η = ${nf(eta, 2)}`]); setChart(); X.step(1); if (recs.length >= 4) X.step(2); }
        else X.row(["Түрэх", `x = ${nf((x - XS) / K, 1)} м, h = ${nf(d * 100, 0)} см`, `W = ${nf(Tq, 1)} кН`, `δ = ${nf(Math.min(del, 1) * 100, 1)} %`, `V = ${nf(V, 2)} м³`]);
      } else if (k === "chk") checks();
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05); if (!(st > 0)) return; const n = 3;
      for (let q = 0; q < n; q++) { stepF(st / n); tSim += st / n; }
      if (dir > 0 && P.test !== "dyno" && (plotT += st) > 0.25 && P.cv === "push") { plotT = 0; const xm = +((x - dist0) / K).toFixed(2); X.plot(0, xm, +Tq.toFixed(1)); X.plot(1, xm, +W1.toFixed(1)); X.plot(2, xm, +(W2 + W3).toFixed(1)); }
      if ((slip || stallTC) && tSim - lastNote > 3) { lastNote = tSim; X.note(slip ? "Гинж буксуурна — хусуурыг өргөж зүсэх гүнийг багасга" : "Гидротрансформатор зогсолтод — бага араа сонго", true); }
      pose(); F.commit(); setL(lblV, `v ${nf(v * 3.6, 1)} км/ц · δ ${nf(Math.min(del, 1) * 100, 0)} %`);
      if (I._g(dt)) { drawBoard(); if (P.test === "dyno") lc.set([`DP ${nf(+P.dp, 0)} кН`]); }
    },
    _g: gate(6),
    read() { return [["Зүсэх гүн h", nf(d * 100, 0), "см"], ["W₁ / W₂+W₃ / W₄", `${nf(W1, 1)} / ${nf(W2 + W3, 1)} / ${nf(R4(), 1)}`, "кН"], ["Хэрэгтэй T / T_max", `${nf(Tq, 1)} / ${nf(Tmax(), 0)}`, "кН"], ["Гулсалт δ", nf(Math.min(del, 1) * 100, 1), "%"],
      ["Гинжний / газрын хурд", `${nf(vt * 3.6, 2)} / ${nf(v * 3.6, 2)}`, "км/ц"], ["Зүтгэх чадал P_db", nf((P.test === "dyno" ? +P.dp : Tq - R4()) * v, 0), "кВт"], ["Призм V (сул)", `${nf(V, 2)} / ${nf(VCAP, 1)}`, "м³"], ["Хажуугийн алдагдал", nf(Vloss, 2), "м³"], ["Зай", nf((x - XS) / K, 1), "м"], ["Мөчлөг / динамометрийн цэг", `${cycles.length} / ${recs.length}`]]; },
    busy: () => dir !== 0 && v > 1e-3,
    snap: () => ({ seed, x: +x.toFixed(3), dir, V: +V.toFixed(3), Vloss: +Vloss.toFixed(3), lifted, cycles, recs, hm: hmPack(F, K) }),
    load(o) {
      if (!o || typeof o !== "object") return; const sd = (o.seed >>> 0) || seed; if (sd !== seed) { seed = sd; rn = rng(seed); buildSoil(); prismCol(); }
      x = num(o.x, XS, XE, XS); dir = [-1, 0, 1].includes(o.dir) ? o.dir : 0; V = num(o.V, 0, 30, 0); Vloss = num(o.Vloss, 0, 1e3, 0); lifted = !!o.lifted; cyc = null;
      cycles = (Array.isArray(o.cycles) ? o.cycles.slice(-30) : []).filter((c) => c && typeof c === "object").map((c) => ({ tc: num(c.tc, 0, 1e4, 0), v: num(c.v, 0, 50, 0), q: num(c.q, 0, 1e4, 0), L: num(c.L, 0, 100, 0), loss: num(c.loss, 0, 50, 0) }));
      recs = (Array.isArray(o.recs) ? o.recs.slice(-60) : []).filter((c) => c && typeof c === "object").map((c) => ({ dp: num(c.dp, 0, 300, 0), d: num(c.d, 0, 100, 0), v: num(c.v, 0, 30, 0), p: num(c.p, 0, 1e3, 0) }));
      hmUnpack(F, K, o.hm, -200, 400); F.commit(); pose();   // график (цуваа, тэнхлэг)-ийг цөм snapshot-оос сэргээнэ — энд дахин зурахгүй
    },
    dispose() { prism.geometry.dispose(); prism.material.dispose(); },
  };
  return I;
};

/* ======================= grader — Автогрейдер: хутганы геометр, огтлолын профиль, хажуугийн хүч, 3 м шугам ======================= */
const GRS = {
  gravel: { n: "Хайрга-элсэн суурь", k: 120, Kp: 1.15, mu: 0.45, muy: 0.45, phr: 34, c: "#a8977a", c1: "#8a7a60", c2: "#c4b494" },
  loam: { n: "Элсэнцэр хөрсөн далан", k: 90, Kp: 1.20, mu: 0.50, muy: 0.40, phr: 32, c: "#a98458", c1: "#86623e", c2: "#c4a57a" },
  sand: { n: "Элс", k: 50, Kp: 1.10, mu: 0.45, muy: 0.32, phr: 30, c: "#d2b48c", c1: "#b8956a", c2: "#e2c9a0" },
};
// 15 т автогрейдер (сургалтын утга): тандемын төвөөс хутга 2.6 м, урд тэнхлэг 6.0 м, мөр 2.1 м, хутга 3.66 × 0.61 м
const GD = { m: 15000, fF: 0.30, xb: 2.6, xf: 6.0, tw: 2.1, Lb: 3.66, Cg: 0.9, phiT: 0.6, v: 6 / 3.6 };
M.grader = (X) => {
  const P = X.p, K = 0.5, G0 = 0.4, BX0 = -7.8, BX1 = 7.8, BZ0 = -3.3, BZ1 = 3.3, XA = -5.5, XB = 4.5, NZ = 111, ST = [-4.5, -2.5, -0.5, 1.5, 3.5];
  const so = () => pickT(GRS, P.soil, "gravel"), _a = new T.Vector3(), _b = new T.Vector3(), _u = new T.Vector3(), _y = new T.Vector3(0, 1, 0);
  let seed = newSeed(), passes = [], bp = [], cur = null, bx = XA, mode = 0, meas = null, lastNote = -9, tSim = 0, pk = "", bk = "[]";
  /* ---- heightmap: замын суурийн зурвас (31 × 13 м); төсөл: тэнхлэг (z = 0) → баруун тийш 3 % ---- */
  const F = hfield(X, { nx: 157, nz: NZ, x0: BX0, x1: BX1, z0: BZ0, z1: BZ1, y: G0, seed: 31, c0: so().c, c1: so().c1, c2: so().c2, dc: 0.06, df: 0.05 });
  X.g.add(F.mesh); X.tag(F.mesh, "Замын суурь: хөндлөн огтлолыг хутгаар тэгшилнэ (төсөл: тэнхлэгээс баруун тийш 3 %)"); X.g.add(blockWalls(X, BX0, BX1, BZ0, BZ1, G0 - 0.06, [[0.2, "#8a7a60"], [0.8, "#6b5a44"]]));
  function genH0() {
    const r = rng(seed ^ 0x2c1b), p = Array.from({ length: 8 }, () => r() * TAU), kx = [0.7 + r() * 0.3, 1.4 + r() * 0.5, 3.2 + r(), 0.9 + r() * 0.4];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < F.nx; i++) { const xm = (BX0 + i * F.dx) / K, zm = (BZ0 + j * F.dz) / K;
      F.H0[j * F.nx + i] = G0 + K * (0.005 + 0.03 * Math.sin(kx[0] * xm * 0.5 + p[0]) + 0.015 * Math.sin(kx[1] * xm + p[1]) * Math.cos(0.8 * zm + p[2]) + 0.008 * Math.sin(kx[2] * xm + 1.3 * zm + p[3]) + 0.012 * Math.sin(kx[3] * zm + p[4])); }
    F.H.set(F.H0); HB.set(F.H0); F.mark(0, F.nx - 1);
  }
  // HB — «шатаасан» суурь: 40-өөс хуучин нэвтрэлтүүд (bp) шингэсэн өндөр. Дахин тооцоо HB-ээс эхэлж, нэвтрэлтийн дугаар k = bp.length + q (глобал) хадгалагдана
  const HB = new Float32Array(F.N), NPMAX = 40, NBMAX = 200;
  const yD = (zm) => G0 - K * 0.03 * Math.max(0, zm);   // төслийн өндөр (тэнхлэгийн өндөр = G0)
  // зурвасын тэмдэглэгээ: тэнхлэг ба замын хөвөө (z = 0, 4 м) — шон
  for (const zm of [0, 4]) for (const xm of [-6.5, 6.5]) { const st = X.cyl(0.03, 0.03, 0.9, zm ? "#f59e0b" : "#dc2626", { seg: 8 }); X.add(st, xm, G0, zm * K); }
  /* ---- автогрейдер (метрээр, масштаб K): тандемын төв = эх цэг ---- */
  const grG = new T.Group(); grG.scale.setScalar(K); X.g.add(grG);
  const yel = X.mat("#e3a21a", { m: 0.3, r: 0.45 }), dark = X.mat("#2f343b", { m: 0.4, r: 0.5 }), tire = X.mat("#111827", { r: 0.9 }), glass = X.mat("#1e293b", { m: 0.3, r: 0.08 });
  const wg = new T.CylinderGeometry(0.62, 0.62, 0.42, 22); wg.rotateX(Math.PI / 2);
  for (const xx of [-0.78, 0.78]) for (const sd of [-1, 1]) { const w = new T.Mesh(wg, tire); w.position.set(xx, 0.62, sd * GD.tw / 2); grG.add(w); }
  for (const sd of [-1, 1]) { const tb = boxC(X, 2.2, 0.35, 0.22, dark); tb.position.set(0, 0.7, sd * 0.78); grG.add(tb); }
  const gadd = (m, x2, y, z) => { m.position.set(x2, y, z); grG.add(m); return m; };
  gadd(X.rbox(2.8, 1.0, 1.6, 0.1, yel), -0.6, 0.9, 0); gadd(X.rbox(1.3, 1.9, 1.5, 0.1, yel), 1.5, 1.1, 0); gadd(boxC(X, 0.05, 0.9, 1.3, glass), 2.17, 2.45, 0);
  const fr = X.tube([[1.9, 2.2, 0], [3.4, 2.35, 0], [5.1, 1.75, 0], [6.1, 1.2, 0]], 0.17, yel); grG.add(fr); X.tag(fr, "Бөхийлттэй үндсэн рам: урд тэнхлэг 6.0 м, хутга тандемаас 2.6 м-т");
  const fax = cylA(X, 0.1, GD.tw - 0.3, dark, "z"); fax.position.set(GD.xf, 0.6, 0); grG.add(fax);
  const fw = [-1, 1].map((sd) => { const g = new T.Group(); g.position.set(GD.xf, 0.6, sd * GD.tw / 2); const w = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.36, 22).rotateX(Math.PI / 2), tire); g.add(w); grG.add(g); X.tag(w, "Урд дугуй — налалт λ (хажуугийн хүчийг эсэргүүцнэ)"); return g; });
  const dbar = boxC(X, 3.2, 0.14, 0.3, dark); dbar.position.set(4.2, 1.0, 0); dbar.rotation.z = 0.05; grG.add(dbar);
  const circ = new T.Mesh(new T.TorusGeometry(0.85, 0.07, 8, 32), dark); circ.rotation.x = Math.PI / 2; circ.position.set(GD.xb, 0.95, 0); grG.add(circ); X.tag(circ, "Эргэх цагираг — хутганы эргэлтийн өнцөг β");
  // хутга (дэлхийн координатад байрлуулна): хотгор профиль, урт Lb (локал z)
  const blade = new T.Group(); blade.rotation.order = "YXZ"; X.g.add(blade);
  const bm = (() => { const s = new T.Shape(); [[0, 0], [-0.08, 0.2], [-0.1, 0.42], [-0.03, 0.6], [0.04, 0.63], [-0.04, 0.58], [-0.13, 0.42], [-0.12, 0.18], [-0.05, -0.02]].forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: GD.Lb, bevelEnabled: false }); g.translate(0, 0, -GD.Lb / 2); g.scale(K, K, K); return new T.Mesh(g, X.mat("#3f3f46", { m: 0.55, r: 0.4 })); })();
  blade.add(bm); X.tag(bm, "Хутга (moldboard) 3.66 × 0.61 м: β, α, хажуу гаргалт, хоёр талын өргөлт");
  const lift = [0, 1].map(() => { const m = cylA(X, 0.035, 1, X.mat("#e5e7eb", { m: 0.9, r: 0.15 })); X.g.add(m); return m; });
  function seg3(m, ax, ay, az, bx2, by, bz) { _a.set(ax, ay, az); _b.set(bx2, by, bz); _u.subVectors(_b, _a); const l = _u.length() || 1e-3; _u.multiplyScalar(1 / l); m.position.addVectors(_a, _b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_y, _u); m.scale.set(1, l, 1); }
  // 3 м шугам + Sprite заалт (5 станц)
  const edges = ST.map((sx) => { const e = X.box(3 * K, 0.025, 0.05, "#f8fafc"); X.g.add(e); e.visible = false; const sp = spriteLbl(X, 1.5); X.g.add(sp.sp); sp.sp.visible = false; return { e, sp, x: sx }; });
  const bd = board(X, 10, 5, { y: 0.4, px: 1024, tx: 0.15 }); X.add(bd.g, 0.3, G0, -3.6); X.tag(bd.scr.mesh, "Самбар: хөндлөн огтлол, хүчний тэнцвэр, нэвтрэлтийн баланс");
  /* ---- загвар: нэг баганын (x) хөндлөн огтлолыг хутгаар боловсруулах ---- */
  const prm = () => ({ b: num(P.beta, 30, 90, 45), s: P.cast === "L" ? -1 : 1, e: num(P.e, -1, 1, 0), hL: num(P.hL, -25, 25, 0), hR: num(P.hR, -25, 25, -8), lam: num(P.lam, 0, 25, 0), zc: num(P.zc, -1, 4.5, 1.6), sc: !!P.sc, al: num(P.al, 30, 60, 40), soil: Object.hasOwn(GRS, P.soil) ? P.soil : "gravel" });
  const rowZ = (j) => (BZ0 + j * F.dz) / K;
  const hsh = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 1274126177 + seed) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  // pass-ийн хуримтлал (нэвтрэлт бүрт): зүсэлт, дүүргэлт, далан (м²·м), хүч, гулсалт
  const newAcc = (p, k = bp.length + passes.length) => ({ p, k, zc: p.zc, ia: -1, n: 0, cut: 0, fill: 0, wind: 0, fx: 0, fz: 0, ff: 0, cap: 0, drift: 0, slip: false });
  function doCol(A, i) {
    const p = A.p, s0 = GRS[p.soil], b = p.b * D2R, xc = BX0 + i * F.dx - GD.xb * K, xr = xc, xf = xc + GD.xf * K, zc = A.zc * K, ht = GD.tw / 2 * K;
    const yR = (F.at(xr, zc - ht) + F.at(xr, zc + ht)) / 2, yF = (F.at(xf, zc - ht) + F.at(xf, zc + ht)) / 2, roll = (F.at(xr, zc + ht) - F.at(xr, zc - ht)) / (2 * ht);
    const ym = yR + (yF - yR) * GD.xb / GD.xf, czm = A.zc + p.e * Math.sin(b), half = GD.Lb / 2 * Math.sin(b), zL = czm - half, zR = czm + half;
    const yL = p.sc ? yD(zL) + p.hL / 100 * K : ym + (zL - A.zc) * K * roll + p.hL / 100 * K, yRr = p.sc ? yL - 0.03 * (zR - Math.max(0, zL)) * K : ym + (zR - A.zc) * K * roll + p.hR / 100 * K;
    const ja = clamp(Math.ceil((zL * K - BZ0) / F.dz), 1, NZ - 2), jb = clamp(Math.floor((zR * K - BZ0) / F.dz), 1, NZ - 2); if (jb < ja) return;
    let carried = 0, cut = 0, fill = 0; const st = p.s > 0 ? 1 : -1, j0 = st > 0 ? ja : jb, j1 = st > 0 ? jb : ja;
    // ирмэгийн мөрдөлтийн алдаа: ширхэг чирэх (±3 мм, seed-тэй, давтагдахуйц) + хутганы чичиргээ (2.5 м долгион)
    const wav = 0.002 * Math.sin((BX0 + i * F.dx) / K * TAU / 2.5 + A.k * 1.7);
    for (let j = j0; st > 0 ? j <= j1 : j >= j1; j += st) { const v = j * F.nx + i, yb = yL + (yRr - yL) * (rowZ(j) - zL) / (zR - zL) + K * (wav + 0.006 * (hsh(i, j, A.k) - 0.5)), h = F.H[v];
      if (h > yb) { cut += h - yb; carried += (h - yb) * s0.Kp; F.H[v] = yb; } else if (carried > 0) { const f = Math.min(yb - h, carried); F.H[v] = h + f; carried -= f; fill += f; } }
    // далан: үлдсэн хөрсийг хойд үзүүрээс цааш гурвалжин далан болгон (амрах өнцөг φ) — талбай хадгалагдана
    if (carried > 1e-6) { const Aw = carried * F.dz, tp = Math.tan(s0.phr * D2R), hw = Math.sqrt(Aw * tp), bw = Math.max(F.dz, hw / tp), zt = (st > 0 ? zR : zL) * K + st * bw;
      const ka = clamp(Math.ceil((zt - bw - BZ0) / F.dz), 1, NZ - 2), kb = clamp(Math.floor((zt + bw - BZ0) / F.dz), 1, NZ - 2); let sw = 0;
      for (let j = ka; j <= kb; j++) sw += Math.max(0, 1 - Math.abs(BZ0 + j * F.dz - zt) / bw);
      if (sw > 0) for (let j = ka; j <= kb; j++) F.H[j * F.nx + i] += carried * Math.max(0, 1 - Math.abs(BZ0 + j * F.dz - zt) / bw) / sw; }
    const cA = cut * F.dz / (K * K), fA = fill * F.dz / (K * K), wA = carried * F.dz / (K * K);
    A.cut += cA; A.fill += fA; A.wind += wA; A.n++;
    // хүч: F_x = k·k_α·A_зүс + хөрсний чирэлт; хажуугийн F_z = N(cosβ − μ sinβ), N = F_x/(sinβ + μ cosβ); урд тэнхлэгт F_f = F_z·x_b/x_f
    const fx = s0.k * (1 + 0.01 * (p.al - 40)) * cA + 18 * (cA * s0.Kp) * 1.5 * s0.mu, N = fx / (Math.sin(b) + s0.mu * Math.cos(b)), fz = Math.max(0, N * (Math.cos(b) - s0.mu * Math.sin(b))), ff = fz * GD.xb / GD.xf;
    const cap = GD.m * GD.fF * GV / 1000 * (s0.muy + GD.Cg * p.lam * D2R);
    A.fx = Math.max(A.fx, fx); A.fz = Math.max(A.fz, fz); A.ff = Math.max(A.ff, ff); A.cap = cap;
    if (fx + GD.m * GV * 0.04 / 1000 > GD.m * (1 - GD.fF) * GV * GD.phiT / 1000) A.slip = true;
    if (ff > cap) { const dz = -st * clamp(0.05 * (ff / cap - 1), 0, 0.08) * F.dx / K; A.zc += dz; A.drift += Math.abs(dz); }
    F.mark(i, i);
  }
  const colOf = (x2) => Math.floor((x2 - BX0) / F.dx);
  function runTo(A, xto) { const i1 = Math.min(colOf(xto), colOf(XB)); if (A.ia < 0) A.ia = colOf(XA); while (A.ia <= i1) { doCol(A, A.ia); A.ia++; } }
  function replay() { F.H.set(HB); passes.forEach((p, q) => runTo(newAcc(p, bp.length + q), XB)); F.mark(0, F.nx - 1); }
  // хамгийн хуучин нэвтрэлтийг HB-д шингээнэ (дахин тооцоонд алдагдахгүй, k дугаар шилжихгүй)
  function burn() { const old = passes.shift(); F.H.set(HB); runTo(newAcc(old, bp.length), XB); HB.set(F.H); bp.push(old); bk = JSON.stringify(bp); replay(); }
  function finishPass() { const A = cur, n = Math.max(1, A.n), L2 = n * F.dx / K; passes.push(A.p); if (passes.length > NPMAX) burn(); cur = null; pk = JSON.stringify(passes);
    const ac = A.cut / n, af = A.fill / n, aw = A.wind / n, kp = GRS[A.p.soil].Kp;
    X.row([`Нэвтрэлт ${bp.length + passes.length}`, `β ${A.p.b}°, z ${nf(A.p.zc, 1)} м`, `A_з ${nf(ac * 1e4, 0)} / A_д ${nf(af * 1e4, 0)} / A_дал ${nf(aw * 1e4, 0)} см²`, `F_f ${nf(A.ff, 1)} / ${nf(A.cap, 1)} кН`, A.drift > 0.02 ? `гулссан ${nf(A.drift, 2)} м` : A.slip ? "дугуй буксуурав" : "тогтвортой"]);
    X.step(2); if (A.drift > 0.02) X.note(`Урд хэсэг ${nf(A.drift, 2)} м хажуу тийш гулслаа — урд дугуйг хөрс гаргах тал руу налуулна уу`, true); else if (A.p.lam > 0 && A.ff > 0) X.step(3);
    last = { ac, af, aw, kp, L: L2, ff: A.ff, cap: A.cap, fx: A.fx, fz: A.fz, drift: A.drift }; }
  let last = null;
  // хэмжилт: станц бүрт хөндлөн налуу (z = 0.4…3.6 м шугаман регресс), төслөөс хазайлт, 3 м шугамын завсар (z = 2 м, x тэнхлэг)
  function measure() {
    return ST.map((sx) => { const i = clamp(Math.round((sx - BX0) / F.dx), 8, F.nx - 9); let sz = 0, sy = 0, szz = 0, szy = 0, n = 0, dev = 0;
      for (let j = 0; j < NZ; j++) { const zm = rowZ(j); if (zm < 0.4 || zm > 3.6) continue; const ym = (F.H[j * F.nx + i] - G0) / K; sz += zm; sy += ym; szz += zm * zm; szy += zm * ym; n++; dev = Math.max(dev, Math.abs(F.H[j * F.nx + i] - yD(zm)) / K); }
      const sl = (n * szy - sz * sy) / (n * szz - sz * sz) * 100;
      const jz = clamp(Math.round((2 * K - BZ0) / F.dz), 0, NZ - 1), hw = Math.round(1.5 * K / F.dx), pts = [];
      for (let q = -hw; q <= hw; q++) pts.push([q * F.dx / K, (F.H[jz * F.nx + i + q] - G0) / K]);
      const hull = []; for (const p of pts) { while (hull.length >= 2) { const a = hull[hull.length - 2], b = hull[hull.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) hull.pop(); else break; } hull.push(p); }
      let k2 = 0; while (k2 < hull.length - 2 && hull[k2 + 1][0] < 0) k2++; const a = hull[k2], b = hull[k2 + 1] || a; let gap = 0;
      for (const p of pts) { const yl = b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * (p[0] - a[0]) / (b[0] - a[0]); gap = Math.max(gap, yl - p[1]); }
      return { x: sx, slope: sl, dev: dev * 1000, gap: gap * 1000, ok: Math.abs(sl + 3) <= 0.5 && gap * 1000 <= 10 && dev * 1000 <= 20 }; });
  }
  function showMeas() {
    edges.forEach((E, q) => { const on = !!meas; E.e.visible = on; E.sp.sp.visible = on; if (!on) return; const m = meas[q], zz = 2 * K;
      E.e.position.set(E.x, F.at(E.x, zz) + 0.01, zz); E.sp.sp.position.set(E.x, F.at(E.x, zz) + 0.75, zz); E.sp.set([`${nf(m.gap, 0)} мм · ${nf(m.slope, 1)} %`, `Δ ${nf(m.dev, 0)} мм`], m.ok ? "#15803d" : "#b91c1c"); });
  }
  /* ---- дүрслэл ---- */
  function pose() {
    const p = cur ? cur.p : prm(), zc = (cur ? cur.zc : p.zc) * K, xc = bx - GD.xb * K, ht = GD.tw / 2 * K, b = p.b * D2R;
    const yR = (F.at(xc, zc - ht) + F.at(xc, zc + ht)) / 2, yF = (F.at(xc + GD.xf * K, zc - ht) + F.at(xc + GD.xf * K, zc + ht)) / 2, roll = (F.at(xc, zc + ht) - F.at(xc, zc - ht)) / (2 * ht);
    grG.position.set(xc, yR, zc); grG.rotation.set(-Math.atan(roll), 0, Math.atan2(yF - yR, GD.xf * K), "XYZ");
    circ.rotation.z = (90 - p.b) * D2R * p.s; for (const w of fw) w.rotation.x = -p.s * p.lam * D2R;
    const ym = yR + (yF - yR) * GD.xb / GD.xf, czm = (cur ? cur.zc : p.zc) + p.e * Math.sin(b), half = GD.Lb / 2 * Math.sin(b), zL = czm - half, zR = czm + half, zcm = cur ? cur.zc : p.zc;
    const yL = p.sc ? yD(zL) + p.hL / 100 * K : ym + (zL - zcm) * K * roll + p.hL / 100 * K, yRr = p.sc ? yL - 0.03 * (zR - Math.max(0, zL)) * K : ym + (zR - zcm) * K * roll + p.hR / 100 * K, lift2 = mode === 2 ? 0.25 : 0;
    const cx2 = bx + p.e * -p.s * Math.cos(b) * K;
    blade.position.set(cx2, (yL + yRr) / 2 + lift2, czm * K); blade.rotation.y = Math.atan2(-p.s * Math.cos(b), Math.sin(b)); blade.rotation.x = -Math.atan2(yRr - yL, GD.Lb * K) * Math.sign(Math.sin(b) || 1);
    const lx = GD.Lb / 2 * K * -p.s * Math.cos(b);
    seg3(lift[0], xc + 2.4 * K, yR + 2.2 * K, zc - 0.55 * K, cx2 - lx, yL + 0.5 * K + lift2, zL * K); seg3(lift[1], xc + 2.4 * K, yR + 2.2 * K, zc + 0.55 * K, cx2 + lx, yRr + 0.5 * K + lift2, zR * K);
  }
  let bdKey = "";
  function drawBoard() {
    const st = clamp((+P.st || 3) - 1, 0, 4), sx = ST[st], np = bp.length + passes.length, key = `${F.H[100]}|${bx.toFixed(2)}|${np}|${st}|${JSON.stringify(prm())}|${!!meas}`; if (key === bdKey) return; bdKey = key;
    const i = clamp(Math.round((sx - BX0) / F.dx), 0, F.nx - 1), p = prm(), b = p.b * D2R, s0 = so();
    bd.scr.set((c, Wd, Hd) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, Wd, Hd); c.fillStyle = "#0f172a"; c.fillRect(0, 0, Wd, 60);
      txt(c, `Хөндлөн огтлол: станц ${st + 1} (x = ${nf(sx / K, 1)} м) · нэвтрэлт ${np}`, 18, 31, { f: FN(34, 800), c: "#f8fafc", mw: Wd - 36 });
      const ini = [], now = [], des = []; for (let j = 0; j < NZ; j += 2) { const zm = rowZ(j); if (zm < -2 || zm > 6) continue; ini.push([zm, (F.H0[j * F.nx + i] - G0) / K * 100]); now.push([zm, (F.H[j * F.nx + i] - G0) / K * 100]); if (zm >= 0 && zm <= 4) des.push([zm, (yD(zm) - G0) / K * 100]); }
      gplot(c, 6, 66, 470, Hd - 70, [{ pts: ini, c: "#94a3b8", w: 3 }, { pts: des, c: "#dc2626", w: 3, dash: [12, 8] }, { pts: now, c: "#92400e", w: 5 }], { fs: 24, xr: [-2, 6], yr: [-25, 25], xl: "z, м (тэнхлэгээс)", yl: "өндөр, см", b: 60, l: 70, nx: 4, ny: 5 });
      const x0 = 494; let y = 94; const ln = (s2, o) => { txt(c, s2, x0, y, Object.assign({ f: FN(30, 700) }, o, { mw: Wd - x0 - 14 })); y += 40; };
      ln(`β = ${p.b}° (${p.s > 0 ? "баруун" : "зүүн"}), α = ${p.al}°`, { f: FN(30, 800) });
      ln(`L·sinβ ${nf(GD.Lb * Math.sin(b), 2)} м → Δh₃% ${nf(3 * GD.Lb * Math.sin(b), 1)} см`, { c: "#1e3a8a" });
      ln(p.sc ? `2D хянагч: зүүн ${p.hL >= 0 ? "+" : ""}${p.hL} см, −3 %` : `Өргөлт: зүүн ${p.hL}, баруун ${p.hR} см`);
      if (last) { ln(`A_з ${nf(last.ac * 1e4, 0)} · A_д ${nf(last.af * 1e4, 0)} см²`, { c: "#92400e" }); ln(`A_дал ${nf(last.aw * 1e4, 0)} см² (K_р ${last.kp})`, { c: "#92400e" });
        ln(`F_x ${nf(last.fx, 1)} · F_z ${nf(last.fz, 1)} кН`); ln(`Урд тэнхлэг ${nf(last.ff, 1)} / ${nf(last.cap, 1)} кН`, { f: FN(30, 800), c: last.ff > last.cap ? "#dc2626" : "#15803d" }); }
      else ln("Нэвтрэлт хийгээгүй", { f: FN(30, 600), c: "#64748b" });
      ln(`λ = ${p.lam}° → даац ${nf(GD.m * GD.fF * GV / 1000 * (s0.muy + GD.Cg * p.lam * D2R), 1)} кН`, { c: "#0f766e" });
      if (meas) ln(`Хэмжилт: ${meas.filter((q) => q.ok).length}/5 станц тэнцсэн`, { f: FN(30, 800), c: "#1e3a8a" });
    });
  }
  function setChart() {
    X.plotClear(); const st = clamp((+P.st || 3) - 1, 0, 4), sx = ST[st], i = clamp(Math.round((sx - BX0) / F.dx), 0, F.nx - 1);
    if ((P.cv || "cs") === "cs") { X.chartCfg({ x: "z, м (тэнхлэгээс)", y: "Өндөр, см", type: "line", xr: [-2, 6], yr: [-25, 25], series: [{ n: "Анхны", c: "#94a3b8" }, { n: "Одоогийн", c: "#92400e" }, { n: "Төсөл 3 %", c: "#dc2626" }], lines: [] });
      const a = [], b2 = [], d2 = []; for (let j = 0; j < NZ; j++) { const zm = rowZ(j); if (zm < -2 || zm > 6) continue; a.push([+zm.toFixed(2), +((F.H0[j * F.nx + i] - G0) / K * 100).toFixed(2)]); b2.push([+zm.toFixed(2), +((F.H[j * F.nx + i] - G0) / K * 100).toFixed(2)]); if (zm >= 0 && zm <= 4) d2.push([+zm.toFixed(2), +((yD(zm) - G0) / K * 100).toFixed(2)]); }
      X.plotSet(0, a); X.plotSet(1, b2); X.plotSet(2, d2); }
    else { X.chartCfg({ x: "x, м (уртын дагуу)", y: "Өндөр, см (z = 2 м)", type: "line", xr: null, yr: null, series: [{ n: "Анхны", c: "#94a3b8" }, { n: "Одоогийн", c: "#92400e" }, { n: "Төсөл", c: "#dc2626" }], lines: [] });
      const jz = clamp(Math.round((2 * K - BZ0) / F.dz), 0, NZ - 1), a = [], b2 = []; for (let q = colOf(XA - 1); q <= colOf(XB + 1); q++) { const xm = +((BX0 + q * F.dx) / K).toFixed(2); a.push([xm, +((F.H0[jz * F.nx + q] - G0) / K * 100).toFixed(2)]); b2.push([xm, +((F.H[jz * F.nx + q] - G0) / K * 100).toFixed(2)]); }
      X.plotSet(0, a); X.plotSet(1, b2); X.plotSet(2, [[a[0][0], -6], [a[a.length - 1][0], -6]]); }
  }
  function checks() {
    const m = meas || measure(); const okN = m.filter((q) => q.ok).length, ms = m.reduce((a, q) => a + q.slope, 0) / m.length, mg = Math.max(...m.map((q) => q.gap)), md = Math.max(...m.map((q) => q.dev));
    let h = `<b>Хэмжилт (5 станц):</b> хөндлөн налуу дундаж <b>${nf(ms, 2)} %</b> (төсөл −3.0 ± 0.5 %), 3 м шугамын хамгийн их завсар <b>${nf(mg, 0)} мм</b> (≤ 10 мм), төслөөс хазайлт ≤ ${nf(md, 0)} мм (≤ 20 мм) → ${okN}/5 станц тэнцсэн.<br>`;
    h += `<b>Нэвтрэлт:</b> ${bp.length + passes.length}. ${last ? `Сүүлийнх: зүсэлт ${nf(last.ac * 1e4, 0)} см², дүүргэлт ${nf(last.af * 1e4, 0)} см², далан ${nf(last.aw * 1e4, 0)} см² — баланс A<sub>з</sub>·K<sub>р</sub> = A<sub>д</sub> + A<sub>дал</sub> (${nf(last.ac * last.kp * 1e4, 0)} ≈ ${nf((last.af + last.aw) * 1e4, 0)}).` : ""}<br>`;
    h += `Тэнхлэгүүдийн хоорондох урт суурь (6 м) нь хутганы өндрийг урд/хойд дугуйн өндрийн жигнэсэн дунджаар тодорхойлдог тул долгионы урт ≲ 6 м жигд бус байдал нэвтрэлт бүрт багасна; урт долгионыг зөвхөн налуу/өндрийн хянагчаар засна.`;
    X.result(h); if (okN >= 4) X.step(5);
  }
  const I = {
    title: "Автогрейдер: хутганы эргэлт, огтлох өнцөг, хажуу гаргалт, хоёр талын өргөлт → огтлолын профиль, хажуугийн хүч, 3 м шугам",
    goal: "Автогрейдерийн хутганы <b>эргэлтийн өнцөг β, огтлох өнцөг α, хажуу гаргалт, хоёр талын өргөлтөөр</b> ирмэгийн шугамыг тогтоож замын суурьт тэнхлэгээс <b>3 %-ийн хөндлөн налуу</b> үүсгэх; нэвтрэлт бүрийн <b>зүсэлт–дүүргэлт–далангийн</b> баланс, хутганы <b>хажуугийн хүч ↔ урд дугуйн налалт</b>-ын тэнцвэрийг шалгах; 3 м шугам ба налуу хэмжигчээр <b>тэгш байдлыг</b> хэмжиж, шаардлагатай <b>нэвтрэлтийн тоог</b> тогтоох.",
    kit: ["Автогрейдер 15 т (1:20 загвар), хутга 3.66 × 0.61 м, эргэх цагираг", "Урд дугуйн налалт 0–25°, хажуу гаргалт ±1 м", "Хөндлөн налуу хянагч (slope sensor) — сонголт", "Замын суурийн зурвас 31 × 13 м (хайрга-элс, элсэнцэр, элс)", "3 м хэмжих шугам, шаантаг (мм), дижитал налуу хэмжигч", "Нивелир, тэмдэглэгээний шон"],
    theory: "<p><b>Хутганы ирмэгийн шугам:</b> төв = цагирагийн төв + хажуу гаргалт; хөндлөн хүрээ L·sinβ (β — хутга ба хөдөлгөөний чиглэлийн хоорондох захалтын өнцөг), үзүүрүүдийн өндөр — хүрээний лавлах хавтгай + зүүн/баруун өргөлт. Хөндлөн налуу i = Δh/(L·sinβ) → <b>Δh = i·L·sinβ</b>.</p>" +
      "<p><b>Дунджлах нөлөө:</b> хүрээний лавлах өндөр = урд тэнхлэг ба тандемын өндрийн жигнэсэн дундаж (x<sub>b</sub>/x<sub>f</sub> = 2.6/6.0), өнхрөлтийг тандем тодорхойлно — богино долгионы жигд бус байдал нэвтрэлт бүрт буурна.</p>" +
      "<p><b>Огтлолын баланс:</b> хутганы урд үзүүрээс хойд үзүүр рүү хөрс зөөгдөж: зүсэгдсэн хөрс (K<sub>р</sub>-аар сийрэгжсэн) доод хэсгийг дүүргэж, үлдсэн нь хойд үзүүрээс цааш амрах өнцгөөр далан болно: A<sub>з</sub>·K<sub>р</sub> = A<sub>д</sub> + A<sub>дал</sub>.</p>" +
      "<p><b>Хажуугийн хүч:</b> F<sub>x</sub> = k·k<sub>α</sub>·A<sub>з</sub> + чирэлт; нормаль N = F<sub>x</sub>/(sinβ + μcosβ), F<sub>z</sub> = N(cosβ − μ sinβ) — далангийн эсрэг тал руу түлхэнэ. Тандемын төвийн моментоор урд тэнхлэгт F<sub>f</sub> = F<sub>z</sub>·x<sub>b</sub>/x<sub>f</sub>; даац G<sub>f</sub>(μ<sub>y</sub> + C<sub>γ</sub>·λ) — дугуйг хөрс гаргах тал руу налуулахад налалтын (camber) хүч нэмэгдэнэ. Хэтэрвэл урд хэсэг хажуу тийш гулсана.</p>" +
      "<p><b>Хүлцэл</b> (сургалтын утга, суурийн үе): хөндлөн налуу ±0.5 %, 3 м шугамын завсар ≤ 10 мм, төслийн өндрөөс ±20 мм. Бүтээмж П = 1000·L·(l·sinβ − 0.5)·k<sub>в</sub>/(n·(L/v + t<sub>эрг</sub>)) м²/ц.</p>",
    safety: "Грейдерийн хутганы эргэлт, хажуу гаргалтыг машин зогсож, хутга газарт ойр байхад тохируулна; хутганы хүрээнд хүн байхгүй. Хэмжилтийг машин бүрэн зогсож, гар тоормос татагдсаны дараа хийнэ; зам дээр туршилтын хэсгийг хашлага, тэмдгээр хаана. Урд дугуйн налалтыг хурдтай явахад тэглэнэ.",
    steps: ["Хөрс, хутганы эргэлтийн ба огтлох өнцөг, хөрс гаргах талыг сонгоно", "3 %-д тохирох хоёр талын өргөлтийг Δh = i·L·sinβ-ээр тооцож тавина", "Нэвтрэлт хийж зүсэлт–дүүргэлт–далангийн балансыг үнэлнэ", "Хажуугийн хүч ба урд дугуйн налалтыг тохируулж гулсалтгүй нэвтрэлт хийнэ", "3 м шугам ба налуу хэмжигчээр 5 станцыг хэмжинэ", "Нэвтрэлтийн тоо, нарийвчлалыг дүгнэнэ"],
    params: [
      { k: "soil", n: "Суурийн материал", opts: Object.entries(GRS).map(([a, o]) => [a, o.n]), v: "gravel" },
      { k: "beta", n: "Захалтын өнцөг β", u: "°", min: 30, max: 90, step: 1, v: 45 },
      { k: "cast", n: "Хөрс гаргах тал", opts: [["R", "Баруун (z+)"], ["L", "Зүүн (z−)"]], v: "R" },
      { k: "al", n: "Огтлох өнцөг α", u: "°", min: 30, max: 60, step: 1, v: 40 },
      { k: "e", n: "Хажуу гаргалт", u: "м", min: -1, max: 1, step: 0.05, v: 0 },
      { k: "hL", n: "Зүүн үзүүрийн өргөлт", u: "см", min: -25, max: 25, step: 0.5, v: 0 },
      { k: "hR", n: "Баруун үзүүрийн өргөлт", u: "см", min: -25, max: 25, step: 0.5, v: -8 },
      { k: "sc", n: "2D хянагч: утсан шугам + налуу −3 %", bool: true, v: false },
      { k: "lam", n: "Урд дугуйн налалт λ", u: "°", min: 0, max: 25, step: 1, v: 0 },
      { k: "zc", n: "Нэвтрэлтийн шугам z", u: "м", min: -1, max: 4.5, step: 0.1, v: 1.6 },
      { k: "st", n: "Огтлолын станц", min: 1, max: 5, step: 1, v: 3 },
      { k: "cv", n: "График", opts: [["cs", "Хөндлөн огтлол"], ["lp", "Уртын профиль (z = 2 м)"]], v: "cs" },
    ],
    actions: [{ k: "pass", n: "Нэвтрэлт хийх", pri: true, icon: "play" }, { k: "meas", n: "3 м шугам, налуу хэмжих", icon: "rec" }, { k: "undo", n: "Сүүлийн нэвтрэлтийг буцаах", icon: "reset" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "z, м", y: "Өндөр, см", type: "line", series: [{ n: "Анхны" }, { n: "Одоогийн" }, { n: "Төсөл" }] },
    cols: ["Бүртгэл", "Тохиргоо / станц", "Талбай / налуу", "Хүч / завсар", "Дүгнэлт"],
    get view() { return fitV(X, [0.3, 10.5, 16.0], [0.0, 2.3, -0.6], 1.45, 0.85); },
    reset() { seed = newSeed(); passes = []; bp = []; bk = "[]"; cur = null; bx = XA; mode = 0; meas = null; last = null; lastNote = -9; tSim = 0; pk = ""; genH0(); F.commit(); pose(); showMeas(); bdKey = ""; setChart(); X.result(null); },
    onParam(k) { if (k === "soil" || k === "beta" || k === "cast" || k === "al") X.step(0); if (k === "hL" || k === "hR" || k === "sc") X.step(1); if (k === "st" || k === "cv") setChart(); bdKey = ""; if (mode === 0) pose(); },
    onAction(k) {
      if (k === "pass") { if (mode) { X.note("Нэвтрэлт явж байна…"); return; } if (bp.length >= NBMAX) { X.note(`Нэг туршилтад ${NBMAX + NPMAX} хүртэл нэвтрэлт — «Шинэчлэх»-ээр шинэ зурвас эхлүүлнэ үү`, true); return; } cur = newAcc(prm()); cur.ia = colOf(XA); bx = XA; mode = 1; meas = null; showMeas(); }
      else if (k === "meas") { if (mode) { X.note("Машин зогссоны дараа хэмжинэ", true); return; } meas = measure(); showMeas(); meas.forEach((m, q) => X.row([`Хэмжилт ст.${q + 1}`, `x = ${nf(m.x / K, 1)} м`, `i = ${nf(m.slope, 2)} %`, `завсар ${nf(m.gap, 0)} мм`, `Δ ${nf(m.dev, 0)} мм ${m.ok ? "✓" : "✗"}`])); X.step(4); setChart(); }
      else if (k === "undo") { if (mode || !passes.length) return; passes.pop(); pk = JSON.stringify(passes); replay(); F.commit(); meas = null; showMeas(); setChart(); bdKey = ""; }
      else if (k === "chk") checks();
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05); if (!(st > 0)) return; tSim += st;
      if (mode === 1) { bx = Math.min(XB, bx + GD.v * 2 * K * st); runTo(cur, bx); if (bx >= XB - 1e-6) { finishPass(); mode = 2; setChart(); } }
      else if (mode === 2) { bx = Math.max(XA, bx - GD.v * 4 * K * st); if (bx <= XA + 1e-6) mode = 0; }
      if (mode || F.dirty) { pose(); F.commit(); }
      if (I._g(dt)) drawBoard();
    },
    _g: gate(5),
    read() { const p = prm(), b = p.b * D2R; return [["Хутганы хөндлөн хүрээ L·sinβ", nf(GD.Lb * Math.sin(b), 2), "м"], ["3 %-д Δh = i·L·sinβ", nf(3 * GD.Lb * Math.sin(b), 1), "см"], ["Тохирсон Δh (зүүн − баруун)", p.sc ? "налуу хянагч" : nf(p.hL - p.hR, 1), p.sc ? "" : "см"],
      ["Нэвтрэлт", String(bp.length + passes.length)], ["Урд тэнхлэгийн хүч / даац", last ? `${nf(last.ff, 1)} / ${nf(last.cap, 1)}` : "—", "кН"], ["Гулсалт (сүүлийн)", last ? nf(last.drift, 2) : "—", "м"],
      ["Налуу (дундаж)", meas ? nf(meas.reduce((a, q) => a + q.slope, 0) / meas.length, 2) : "—", "%"], ["3 м шугамын max завсар", meas ? nf(Math.max(...meas.map((q) => q.gap)), 0) : "—", "мм"]]; },
    busy: () => mode !== 0,
    snap: () => ({ seed, bp, passes, cur: cur ? { p: cur.p, bx: +bx.toFixed(3) } : null, mode, meas: !!meas }),
    load(o) {
      if (!o || typeof o !== "object") return;
      const okP = (q) => q && typeof q === "object" ? { b: num(q.b, 30, 90, 45), s: q.s === -1 ? -1 : 1, e: num(q.e, -1, 1, 0), hL: num(q.hL, -25, 25, 0), hR: num(q.hR, -25, 25, 0), lam: num(q.lam, 0, 25, 0), zc: num(q.zc, -1, 4.5, 1.6), sc: !!q.sc, al: num(q.al, 30, 60, 40), soil: Object.hasOwn(GRS, String(q.soil)) ? String(q.soil) : "gravel" } : null;
      const sd = (o.seed >>> 0) || seed, bps = (Array.isArray(o.bp) ? o.bp.slice(-NBMAX) : []).map(okP).filter(Boolean), bkey = JSON.stringify(bps);
      let full = false, chg = false;
      // суурь (seed эсвэл шатаасан нэвтрэлтүүд) өөрчлөгдсөн үед л HB-г дахин бүтээнэ
      if (sd !== seed || bkey !== bk) { seed = sd; genH0(); bp = bps; bk = bkey; bps.forEach((q, n) => runTo(newAcc(q, n), XB)); HB.set(F.H); full = true; }
      const ps = (Array.isArray(o.passes) ? o.passes.slice(-NPMAX) : []).map(okP).filter(Boolean), key = JSON.stringify(ps);
      const c = o.cur && typeof o.cur === "object" ? okP(o.cur.p) : null;
      // дагагч түрүүлсэн: удирдагчийн явж буй нэвтрэлтийг энд аль хэдийн дуусгасан (passes = ps + c) — дахин тооцож, мөр/тэмдэглэлийг давхардуулахгүй
      const ahead = !full && c && !cur && passes.length === ps.length + 1 && JSON.stringify(passes.slice(0, -1)) === key && JSON.stringify(passes[passes.length - 1]) === JSON.stringify(c);
      if (!ahead) {
        if (full || key !== pk) { passes = ps; pk = key; replay(); cur = null; chg = true; }
        if (c) { const tbx = num(o.cur.bx, XA, XB, XA);
          if (!cur || JSON.stringify(cur.p) !== JSON.stringify(c)) { if (cur) replay(); cur = newAcc(c); cur.ia = colOf(XA); bx = tbx; chg = true; }
          const ia = cur.ia; runTo(cur, tbx); if (cur.ia !== ia) chg = true; bx = Math.max(bx, tbx); mode = 1; }
        else if (cur) { cur = null; replay(); chg = true; mode = o.mode === 2 ? 2 : 0; } else mode = o.mode === 2 ? 2 : mode === 1 ? 0 : mode;
      }
      if (!!o.meas !== !!meas || (o.meas && chg)) { meas = o.meas ? measure() : null; showMeas(); }
      if (chg || F.dirty) F.commit(); pose();
    },
    dispose() { edges.forEach((E) => E.sp.tex.dispose()); },
  };
  return I;
};

/* ======================= roller — Доргиурт индүү: нэвтрэлт–нягт, CMV (2 масст загвар), асфальтын хөрөлтийн цонх ======================= */
// D — нягтын зэрэг: хөрсөнд лавлах ρ_max-аас (лабораторийн утгыг өгөгдөл гэж авна), асфальтад G_mm-ээс %. Бүх коэффициент сургалтын утга.
const RM = {
  gran: { n: "Мөхлөгт хөрс (хайрга-элс)", soil: 1, D0: 85, Dl: 101, k0: 0.27, sw: 2.5, zf: 1, vf: 1, E0: 20, E1: 180, rho: 2.20, tg: 95, c: "#b59a6e" },
  clay: { n: "Шавранцар (нялцгай)", soil: 1, D0: 84, Dl: 99, k0: 0.16, sw: 1.6, zf: 0.6, vf: 0.5, E0: 10, E1: 95, rho: 1.85, tg: 95, c: "#8f6f4c" },
  asph: { n: "Асфальтбетон (халуун)", soil: 0, D0: 82, Dl: 97, k0: 0.36, sw: 99, zf: 1, vf: 1, E0: 80, E1: 80, rho: 2.45, tg: 92, c: "#2b2b2e" },
};
// 12 т нэг бөмбөрт индүү (сургалтын утга): бөмбөр m_d 2800 кг, бөмбөрийн модулийн рам m_f 3200 кг, резин буфер k_b, бөмбөр Ø1.52 × 2.13 м
const RD = { md: 2800, mf: 3200, kb: 2.4e6, cb: 1.2e4, L: 2.13, r: 0.76, nu: 0.35, Fref: 200, nimp: 15 };
const RE = [10, 15, 20, 30, 40, 55, 70, 90, 110, 135, 160, 190, 220, 260, 320];
// 2 масст загвар: бөмбөр — буфер — рам; хөрс Kelvin–Voigt (зөвхөн шахалт, салж болно): k_s = 0.25·E·L/(1−ν²), c_s = √(k_s·m_d).
// x — доош эерэг. Сүүлийн 8 үед DFT → A₁ (f), A₂ (2f), A½ (f/2); CMV = 300·A₂/A₁, RMV = A½/A₁ (давхар үсрэлтийн илрэл).
function rDyn(E, A0, f, o) {
  const ks = 0.25 * E * 1e6 * RD.L / (1 - RD.nu * RD.nu), cs = Math.sqrt(ks * RD.md), w = TAU * f, F0 = RD.md * A0 * 1e-3 * w * w, NP = 20, NS = 80, dt = 1 / f / NS, W = (RD.md + RD.mf) * GV;
  let xd = W / ks, vd = 0, xf = xd + RD.mf * GV / RD.kb, vf = 0, c1 = 0, s1 = 0, c2 = 0, s2 = 0, ch = 0, sh = 0, loss = 0, n = 0, fm = 0;
  for (let k = 0; k < NP * NS; k++) { const ph = w * k * dt; let Fc = xd > 0 ? ks * xd + cs * vd : 0; if (Fc < 0) Fc = 0; const Fb = RD.kb * (xf - xd) + RD.cb * (vf - vd);
    vd += (F0 * Math.sin(ph) + Fb + RD.md * GV - Fc) / RD.md * dt; xd += vd * dt; vf += (RD.mf * GV - Fb) / RD.mf * dt; xf += vf * dt;
    if (k >= (NP - 8) * NS) { c1 += xd * Math.cos(ph); s1 += xd * Math.sin(ph); c2 += xd * Math.cos(2 * ph); s2 += xd * Math.sin(2 * ph); ch += xd * Math.cos(ph / 2); sh += xd * Math.sin(ph / 2); if (Fc <= 0) loss++; n++; if (Fc > fm) fm = Fc; } }
  const A1 = 2 * Math.hypot(c1, s1) / n, A2 = 2 * Math.hypot(c2, s2) / n, Ah = 2 * Math.hypot(ch, sh) / n;
  o.A1 = A1 * 1e3; o.cmv = A1 > 0 ? 300 * A2 / A1 : 0; o.rmv = A1 > 0 ? Ah / A1 : 0; o.loss = loss / n; o.Fm = fm / 1e3; o.F0 = F0 / 1e3; o.ks = ks / 1e6; return o;
}
const rTabs = new Map();   // (A₀, f) → RE-ийн цэг бүрийн хариу (параметр өөрчлөгдөхөд л тооцно)
function rTab(A0, f) { const key = A0.toFixed(2) + "|" + f.toFixed(1); let t = rTabs.get(key); if (t) return t; t = RE.map((E) => rDyn(E, A0, f, {})); rTabs.set(key, t); if (rTabs.size > 12) rTabs.delete(rTabs.keys().next().value); return t; }
function rAt(tb, E, o) { let k = 0; while (k < RE.length - 2 && E > RE[k + 1]) k++; const u = clamp((E - RE[k]) / (RE[k + 1] - RE[k]), 0, 1), a = tb[k], b = tb[k + 1];
  o.A1 = lerp(a.A1, b.A1, u); o.cmv = lerp(a.cmv, b.cmv, u); o.rmv = lerp(a.rmv, b.rmv, u); o.loss = lerp(a.loss, b.loss, u); o.Fm = lerp(a.Fm, b.Fm, u); o.F0 = a.F0; return o; }
// өнгөний шатлал: [утга, r, g, b]
const PAL_D = [[86, 0.75, 0.10, 0.10], [90, 0.95, 0.45, 0.10], [94, 0.98, 0.85, 0.20], [95.5, 0.30, 0.75, 0.25], [100, 0.05, 0.50, 0.25]];
const PAL_A = [[84, 0.75, 0.10, 0.10], [88, 0.95, 0.45, 0.10], [91.5, 0.98, 0.85, 0.20], [92.5, 0.30, 0.75, 0.25], [96, 0.05, 0.50, 0.25]];
const PAL_N = [[0, 0.55, 0.55, 0.58], [1, 0.85, 0.20, 0.15], [3, 0.98, 0.75, 0.20], [5, 0.35, 0.75, 0.30], [8, 0.10, 0.40, 0.80]];
const PAL_C = [[0, 0.70, 0.15, 0.15], [8, 0.95, 0.60, 0.15], [16, 0.95, 0.90, 0.30], [24, 0.30, 0.75, 0.30], [40, 0.10, 0.35, 0.75]];
const PAL_T = [[40, 0.05, 0.05, 0.25], [79, 0.25, 0.10, 0.55], [100, 0.75, 0.15, 0.45], [125, 0.95, 0.45, 0.10], [150, 1.0, 0.85, 0.25], [170, 1.0, 1.0, 0.85]];
function palAt(pl, v, o) { if (!(v > pl[0][0])) { o[0] = pl[0][1]; o[1] = pl[0][2]; o[2] = pl[0][3]; return o; } for (let k = 1; k < pl.length; k++) if (v <= pl[k][0]) { const a = pl[k - 1], b = pl[k], u = (v - a[0]) / (b[0] - a[0]); o[0] = lerp(a[1], b[1], u); o[1] = lerp(a[2], b[2], u); o[2] = lerp(a[3], b[3], u); return o; }
  const e = pl[pl.length - 1]; o[0] = e[1]; o[1] = e[2]; o[2] = e[3]; return o; }
const rgbS = (o) => `rgb(${(o[0] * 255) | 0},${(o[1] * 255) | 0},${(o[2] * 255) | 0})`;

M.roller = (X) => {
  const P = X.p, K = 0.5, G0 = 0.12, XS = -5.4, XE = 7.2, NX = 85, NZ = 21, ZW = 1.0, NV = NX * NZ, dxU = (XE - XS) / (NX - 1), dzU = 2 * ZW / (NZ - 1), HW = RD.L / 2 * K, XA = XS - 0.25, XB = XE + 0.25, VP = 5 / 60;
  const mat = () => pickT(RM, P.mat, "gran"), _o = {}, _q = {}, _rgb = [0, 0, 0], LAN = { l2: [-0.99, 0.99], gap: [-1.12, 1.12], c1: [0] }, ALV = [1, 0.7, 0.45, 0.3];
  const hq = (a, b) => { let h = (a * 374761393 + b * 668265263 + seed) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  let seed = newSeed(), rn = rng(seed ^ 0x51ed);
  const het = new Float32Array(NV), Dv = new Float32Array(NV), Nn = new Float32Array(NV), Cm = new Float32Array(NV), tl = new Float32Array(NV);
  let tS = 0, clk = false, cnt = null, gzL = [], dn = [], plan = [], pi = 0, run = 0, rx = XA, rz = 0, zTo = 0, dir = 1, lc = -1, dist = 0, nT = 0, trv = null, last = null, ver = 0, stK = -1;
  const cur = { A1: 0, cmv: 0, rmv: 0, loss: 0, Fm: 0, F0: 0, Aa: 0, E: 0 };
  /* ---- суурь ба туршилтын зурвас (25.2 × 4 м) ---- */
  const base = X.box(16.0, G0, 3.2, "#7d7469"); X.add(base, 0.2, 0, 0); X.tag(base, "Нягтруулсан суурь (хатуу давхарга)");
  const pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), col = new Float32Array(NV * 3), idx = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const v = j * NX + i; pos[v * 3] = XS + i * dxU; pos[v * 3 + 1] = G0; pos[v * 3 + 2] = -ZW + j * dzU; nor[v * 3 + 1] = 1; }
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1); }
  const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(pos, 3)); sg.setAttribute("normal", new T.BufferAttribute(nor, 3)); sg.setAttribute("color", new T.BufferAttribute(col, 3)); sg.setIndex(idx);
  const strip = new T.Mesh(sg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 })); strip.receiveShadow = true; strip.frustumCulled = false; X.g.add(strip);
  X.tag(strip, "Туршилтын зурвас: нягт / нэвтрэлт / CMV / температурын зураглал (IC)");
  // захын хана (perimeter skirt): дээд оройг зурвасаас авна
  const PER = []; for (let i = 0; i < NX; i++) PER.push(i); for (let j = 1; j < NZ; j++) PER.push(j * NX + NX - 1); for (let i = NX - 2; i >= 0; i--) PER.push((NZ - 1) * NX + i); for (let j = NZ - 2; j >= 0; j--) PER.push(j * NX);
  const NPm = PER.length, kp = new Float32Array(NPm * 6), ki = []; for (let q = 0; q < NPm - 1; q++) { const a = q * 2; ki.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const kg = new T.BufferGeometry(); kg.setAttribute("position", new T.BufferAttribute(kp, 3)); kg.setIndex(ki); kg.computeVertexNormals();
  const skirtM = new T.MeshStandardMaterial({ color: 0x6b5a44, roughness: 0.95, side: T.DoubleSide }), skirt = new T.Mesh(kg, skirtM); skirt.frustumCulled = false; X.g.add(skirt);
  /* ---- индүү (метрээр, масштаб K): бөмбөрийн тэнхлэг = эх цэг ---- */
  const rG = new T.Group(); rG.scale.setScalar(K); X.g.add(rG);
  const yel = X.mat("#e3a21a", { m: 0.3, r: 0.45 }), dark = X.mat("#2f343b", { m: 0.4, r: 0.5 }), glass = X.mat("#1e293b", { m: 0.3, r: 0.08 }), tire = X.mat("#111827", { r: 0.9 });
  const drG = new T.Group(); rG.add(drG);
  const drum = cylA(X, RD.r, RD.L, X.mat("#59606b", { m: 0.75, r: 0.35 }), "z", 30); drG.add(drum); X.tag(drum, "Доргиурт бөмбөр Ø1.52 × 2.13 м: эксцентрик гол (A₀ = m_e·r/m_d, ISO 8811)");
  for (let q = 0; q < 6; q++) { const s = boxC(X, 0.05, 0.03, RD.L + 0.01, dark); const a = q / 6 * TAU; s.position.set(Math.cos(a) * (RD.r + 0.005), Math.sin(a) * (RD.r + 0.005), 0); s.rotation.z = a; drum.add(s); }
  for (const sd of [-1, 1]) { const pl = slab(X, [[-0.9, 0.2], [0.9, 0.2], [0.75, 1.25], [-0.95, 1.3]], 0.08, yel); pl.position.set(0, -0.2, sd * (RD.L / 2 + 0.1) - 0.04); rG.add(pl); }
  const addR = (m, x, y, z) => { m.position.set(x, y, z); rG.add(m); return m; };
  addR(boxC(X, 1.9, 0.18, RD.L + 0.3, yel), -0.05, 1.15, 0); addR(boxC(X, 0.6, 0.5, 0.8, dark), -1.25, 0.95, 0);
  addR(X.rbox(2.3, 1.05, 1.8, 0.12, yel), -2.95, 1.45, 0); addR(X.rbox(1.25, 1.5, 1.5, 0.1, yel), -1.95, 2.45, 0); addR(boxC(X, 1.0, 1.0, 1.52, glass), -1.9, 2.6, 0);
  addR(boxC(X, 1.5, 0.08, 1.7, dark), -1.95, 3.25, 0); for (const sd of [-1, 1]) for (const xx of [-2.6, -1.3]) addR(boxC(X, 0.07, 1.0, 0.07, dark), xx, 2.75, sd * 0.8);
  const rw = new T.CylinderGeometry(0.78, 0.78, 0.55, 22); rw.rotateX(Math.PI / 2); const rws = [-1, 1].map((sd) => addR(new T.Mesh(rw, tire), -3.0, 0.78, sd * 0.72));
  shadow(rG);
  // цөмийн нягт хэмжигч + станцын туг
  const gG = new T.Group(); X.g.add(gG); const gb = X.rbox(0.3, 0.1, 0.17, 0.02, "#facc15"); gb.position.y = 0.05; gG.add(gb); const gh = boxC(X, 0.03, 0.14, 0.03, "#111827"); gh.position.set(0.08, 0.16, 0); gG.add(gh);
  const flag = X.cyl(0.012, 0.012, 0.45, "#dc2626", { seg: 6 }); flag.position.set(-0.12, 0, 0.06); gG.add(flag); const fl = boxC(X, 0.12, 0.07, 0.01, "#dc2626"); fl.position.set(-0.06, 0.4, 0.06); gG.add(fl);
  X.tag(gb, "Цөмийн нягт хэмжигч (ASTM D6938 хөрс / ASTM D2950 асфальт): хэмжих цэг");
  // асфальтын уур (Points)
  const NPt = low() ? 300 : 700, ppos = new Float32Array(NPt * 3), page = new Float32Array(NPt), vr = rng(77);
  const pgeo = new T.BufferGeometry(); pgeo.setAttribute("position", new T.BufferAttribute(ppos, 3));
  const pmat = new T.PointsMaterial({ color: 0xf1f5f9, size: 0.09, transparent: true, opacity: 0.35, depthWrite: false }), steam = new T.Points(pgeo, pmat); steam.frustumCulled = false; X.g.add(steam);
  for (let q = 0; q < NPt; q++) { ppos[q * 3 + 1] = -50; page[q] = 9; }
  const bd = board(X, 10, 5, { y: 0.5, px: 1024, tx: 0.15 }); X.add(bd.g, 0, 0, -2.6); X.tag(bd.scr.mesh, "Бүхээгийн IC дэлгэц: тасралтгүй нягтын хяналтын зураглал");
  /* ---- загвар ---- */
  const _pr = {}, prm = () => (_pr.f = num(P.f, 25, 45, 30), _pr.A = num(P.A, 0.3, 2.0, 1.8), _pr.vib = P.vib !== false, _pr.aa = !!P.aa, _pr.v = num(P.v, 2, 6, 3), _pr.np = Math.round(num(P.np, 1, 10, 4)), _pr.dw = num(P.dw, -4, 4, 0), _pr.t = num(P.t, 15, 50, 30), _pr.ta = num(P.ta, 3, 10, 5), _pr.T0 = num(P.T0, 120, 170, 150), _pr.Ta = num(P.Ta, -5, 35, 10), _pr.ts = num(P.ts, 1, 20, 8), _pr);
  const tau = (p) => 60 * 24 * Math.pow(p.ta / 5, 1.6) * (1 + 0.006 * (p.Ta - 10));
  const Tof = (v, p) => p.Ta + (p.T0 - p.Ta) * Math.exp(-Math.max(0, tS - tl[v]) / tau(p));
  const Fs = (RD.md + RD.mf) * GV / 1000;
  const Eof = (m, v, D, p) => (m.soil ? (m.E0 + (m.E1 - m.E0) * Math.pow(clamp((D - 80) / (m.Dl - 80), 0, 1.1), 2)) * Math.exp(-0.15 * Math.max(0, p.dw)) : 80 + Math.max(0, 140 - Tof(v, p))) * het[v];
  const tLoose = (p, m) => (m.soil ? p.t : p.ta) / 100;
  // бөмбөрийн хариу: авто далайц асаалттай бол RMV < 0.2 болтол A₀-г шатлан бууруулна
  function dynFor(p, E, o) { const lv = p.aa ? 4 : 1; let A = p.A; for (let l = 0; l < lv; l++) { A = p.A * ALV[l]; rAt(rTab(A, p.f), E, o); if (o.rmv < 0.2) break; } o.Aa = A; o.E = E; return o; }
  function genHet() { const r = rng(seed ^ 0x77aa), a = Array.from({ length: 6 }, () => r() * TAU);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const xm = i * dxU / K, zm = j * dzU / K; het[j * NX + i] = 1 + 0.07 * Math.sin(xm * 0.42 + a[0]) + 0.05 * Math.sin(xm * 1.1 + zm * 0.9 + a[1]) + 0.04 * Math.sin(zm * 1.7 + a[2]) + 0.03 * (r() - 0.5); } }
  function relay() { const m = mat(); for (let v = 0; v < NV; v++) { Dv[v] = m.D0 + (het[v] - 1) * 6; Nn[v] = 0; Cm[v] = -1; tl[v] = -((XE - pos[v * 3]) / K) / VP; }
    tS = 0; clk = false; cnt = { jump: 0, crush: 0, rip: 0, tender: 0, cold: 0 }; gzL = []; dn = []; plan = []; pi = 0; run = 0; rx = XA; rz = 0; zTo = 0; dir = 1; lc = -1; nT = 0; trv = null; last = null; stK = -1;
    for (const q of Object.keys(cur)) cur[q] = 0; strip.material.color.setRGB(1, 1, 1); ver++; geomAll(); }
  function geomAll() { const p = prm(), m = mat(), tL = tLoose(p, m) * K; for (let v = 0; v < NV; v++) pos[v * 3 + 1] = G0 + tL * m.D0 / Math.max(50, Dv[v]); normals(0, NX - 1); paint(); }
  function normals(i0, i1) { for (let j = 0; j < NZ; j++) for (let i = Math.max(0, i0 - 1); i <= Math.min(NX - 1, i1 + 1); i++) { const v = j * NX + i;
      const gx = (pos[(i < NX - 1 ? v + 1 : v) * 3 + 1] - pos[(i > 0 ? v - 1 : v) * 3 + 1]) / (2 * dxU), gz = (pos[(j < NZ - 1 ? v + NX : v) * 3 + 1] - pos[(j > 0 ? v - NX : v) * 3 + 1]) / (2 * dzU), il = 1 / Math.sqrt(gx * gx + 1 + gz * gz);
      nor[v * 3] = -gx * il; nor[v * 3 + 1] = il; nor[v * 3 + 2] = -gz * il; }
    for (let q = 0; q < NPm; q++) { const v = PER[q]; kp[q * 6] = kp[q * 6 + 3] = pos[v * 3]; kp[q * 6 + 2] = kp[q * 6 + 5] = pos[v * 3 + 2]; kp[q * 6 + 1] = pos[v * 3 + 1]; kp[q * 6 + 4] = G0 - 0.002; }
    sg.attributes.position.needsUpdate = true; sg.attributes.normal.needsUpdate = true; kg.attributes.position.needsUpdate = true; }
  const mapK = () => (Object.hasOwn({ D: 1, N: 1, C: 1, T: 1 }, P.map) ? P.map : "D");
  function colV(v, mk, m, p, o) {
    if (mk === "N") return palAt(PAL_N, Nn[v], o); if (mk === "C") { if (!m.soil || Cm[v] < 0) { o[0] = o[1] = o[2] = 0.45; return o; } return palAt(PAL_C, Cm[v], o); }
    if (mk === "T") { if (m.soil) { o[0] = o[1] = o[2] = 0.45; return o; } return palAt(PAL_T, Tof(v, p), o); }
    return palAt(m.soil ? PAL_D : PAL_A, Dv[v], o);
  }
  function paint() { const mk = mapK(), m = mat(), p = prm(); for (let v = 0; v < NV; v++) { colV(v, mk, m, p, _rgb); const tn = 0.93 + 0.07 * het[v]; col[v * 3] = (_rgb[0] * tn) ** 2.2; col[v * 3 + 1] = (_rgb[1] * tn) ** 2.2; col[v * 3 + 2] = (_rgb[2] * tn) ** 2.2; } sg.attributes.color.needsUpdate = true; skirtSet(m.soil ? m.c : "#1f1f22"); }
  // хананы өнгө: sRGB → linear (X.col), материал солигдох үед л (tick-д объект үүсгэхгүй)
  let skC = ""; const skirtSet = (hex) => { if (hex !== skC) { skC = hex; skirtM.color.copy(X.col(hex)); } };
  // нэг цэгийн нэг нэвтрэлт
  function passV(v, p, m, tr) {
    let D = Dv[v]; const vms = p.v / 3.6, E = Eof(m, v, D, p);
    if (p.vib) dynFor(p, E, _o); else { _o.A1 = 0; _o.cmv = 0; _o.rmv = 0; _o.loss = 0; _o.F0 = 0; _o.Fm = Fs; _o.Aa = 0; _o.E = E; }
    const Feff = Fs + m.vf * (p.vib ? _o.F0 : 0), phF = Math.pow(Feff / RD.Fref, 0.7), phV = p.vib ? 1 - Math.exp(-(p.f / vms) / RD.nimp) : clamp(Math.pow(3 / p.v, 0.4), 0.7, 1.3);
    let k = m.k0 * phF * phV, Dl = m.Dl, jump = p.vib && _o.rmv > 0.25;
    if (m.soil) { const zeff = 0.30 * Math.sqrt(Feff / 100) * m.zf; k *= Math.pow(Math.min(1, zeff / (p.t / 100)), 1.2) * Math.exp(-0.5 * (p.dw / m.sw) ** 2); Dl -= 0.25 * p.dw * p.dw + Math.max(0, p.dw) * 0.8;
      if (jump) { Dl -= 1.5; k *= 0.7; tr.jump++; } }
    else { const T = Tof(v, p); k *= T < 79 ? 0 : Math.min(1, (T - 79) / 61); if (T < 79) tr.cold++; if (T > 152) { k *= 0.7; tr.tender++; }
      if (p.vib && T < 100) { D -= 0.25; k = 0; tr.crush++; } if (jump) { D -= 0.3; k *= 0.5; tr.jump++; } }
    if (D < Dl) D = Dl - (Dl - D) * Math.exp(-k);
    Dv[v] = clamp(D, 60, 105); Nn[v] = Math.min(99, Nn[v] + 1); // CMV: −1 — хэмжээгүй (асфальт/статик), −2 — хүчингүй (давхар үсрэлт RMV > 0.25: 2f гармоник субгармониктай холилдоно) — зураглалд саарал, калибровкоос хасна
    Cm[v] = m.soil && p.vib ? (_o.rmv <= 0.25 ? Math.max(0, _o.cmv * (0.85 + 0.3 * hq(v, Nn[v])) + 3 * (hq(Nn[v], v) - 0.5)) : -2) : -1;
    tr.n++; tr.sD += Dv[v]; if (Cm[v] >= 0) { tr.sC += Cm[v]; tr.nC++; } if (!m.soil) tr.sT += Tof(v, p);
  }
  function passCol(i, p, m) { const tL = tLoose(p, m) * K; let best = 9, bv = -1;
    for (let j = 0; j < NZ; j++) { const v = j * NX + i, dz = Math.abs(pos[v * 3 + 2] - rz); if (dz > HW) continue; passV(v, p, m, trv); pos[v * 3 + 1] = G0 + tL * m.D0 / Math.max(50, Dv[v]); if (dz < best) { best = dz; bv = v; Object.assign(cur, _o); } if (v === stK) { dn.push([Nn[v], +Dv[v].toFixed(2)]); if (dn.length > 40) dn.shift(); } }
    normals(i, i); ver++; return bv; }
  const colOf = (x) => clamp(Math.round((x - XS) / dxU), -1, NX);
  const stV = () => { const i = clamp(Math.round(num(P.gx, 1, 24, 12) * K / dxU), 0, NX - 1), j = clamp(Math.round((num(P.gz, -1.8, 1.8, 0) * K + ZW) / dzU), 0, NZ - 1); return j * NX + i; };
  function surfY(x, z) { if (x < XS || x > XE || z < -ZW || z > ZW) return G0; const fi = clamp((x - XS) / dxU, 0, NX - 1.001), fj = clamp((z + ZW) / dzU, 0, NZ - 1.001), i = fi | 0, j = fj | 0, u = fi - i, w = fj - j, v = j * NX + i;
    return (pos[v * 3 + 1] * (1 - u) + pos[(v + 1) * 3 + 1] * u) * (1 - w) + (pos[(v + NX) * 3 + 1] * (1 - u) + pos[(v + NX + 1) * 3 + 1] * u) * w; }
  function pose() { const yD = surfY(rx, rz), yR = surfY(rx - 1.5, rz); rG.position.set(rx, yD, rz); rG.rotation.z = Math.atan2(yD - yR, 1.5); drG.position.y = RD.r; drum.rotation.z = -dist / (RD.r * K);
    for (const w of rws) w.rotation.z = -dist / (0.78 * K); const v = stV(); gG.position.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); }
  function buildPlan(single) { const p = prm(), ln = pickT(LAN, P.sch, "l2"); plan = []; let d = rx < (XS + XE) / 2 ? 1 : -1;
    if (single) { plan.push({ z: clamp(num(P.gz, -1.8, 1.8, 0) * K, -ZW + HW - 0.06, ZW - HW + 0.06), d }); return; }
    for (const z of ln) for (let q = 0; q < p.np; q++) { plan.push({ z: z * K, d }); d = -d; } }
  function startTrv() { const e = plan[pi]; zTo = e.z; dir = e.d; lc = -2; trv = { n: 0, sD: 0, sC: 0, nC: 0, sT: 0, jump: 0, crush: 0, rip: 0, tender: 0, cold: 0, z: e.z, d: e.d }; run = Math.abs(rz - zTo) > 1e-3 ? 2 : 1; }
  function endTrv() { const p = prm(), m = mat(), t = trv; nT++; const a = p.v / 3.6 / p.f * 1000, rip = !m.soil && p.vib && a > 35; if (rip) cnt.rip++;
    cnt.jump += t.jump ? 1 : 0; cnt.crush += t.crush ? 1 : 0; cnt.tender += t.tender ? 1 : 0; cnt.cold += t.cold ? 1 : 0;
    const fl = [t.jump ? "давхар үсрэлт" : "", t.crush ? "буталт (<100 °C vib)" : "", t.cold ? "хүйтэн (<79 °C)" : "", t.tender ? "зөөлөн хольц (>152 °C)" : "", rip ? `долгион a=${nf(a, 0)} мм` : ""].filter(Boolean).join(", ") || "хэвийн";
    const mD = t.n ? t.sD / t.n : NaN; last = { mD, mC: t.nC ? t.sC / t.nC : NaN, mT: t.n ? t.sT / t.n : NaN };
    X.row([`Нэвтрэлт ${nT}`, `z ${nf(t.z / K, 2)} м ${t.d > 0 ? "→" : "←"}`, `D̄ ${nf(mD, 1)} %`, m.soil ? (t.nC ? `CMV̄ ${nf(last.mC, 1)}` : "CMV —") : `T̄ ${nf(last.mT, 0)} °C`, fl]);
    if (t.jump && !p.aa) X.note("Бөмбөр давхар үсэрч байна (RMV > 0.25): далайцыг бууруулах эсвэл авто далайцыг асаана уу", true);
    if (t.crush) X.note("100 °C-аас хүйтэн асфальтыг доргиулахад чулуу бутарна — доргиулгыг унтраана уу", true);
    X.step(2); if (!m.soil && !t.cold && !t.crush && t.n && mD >= m.tg) X.step(4); trv = null; }
  /* ---- самбар: IC дэлгэц ---- */
  let bdKey = "";
  function stats() { const m = mat(), p = prm(), tg = m.tg, np = p.np; let ok = 0, cov = 0, zero = 0, sD = 0, mn = 1e9, sC = 0, nC = 0;
    for (let v = 0; v < NV; v++) { if (Dv[v] >= tg) ok++; if (Nn[v] >= np) cov++; if (!Nn[v]) zero++; sD += Dv[v]; mn = Math.min(mn, Dv[v]); if (Cm[v] >= 0) { sC += Cm[v]; nC++; } }
    return { ok: ok / NV * 100, cov: cov / NV * 100, zero: zero / NV * 100, mD: sD / NV, mn, mC: nC ? sC / nC : NaN }; }
  function drawBoard() {
    const mk = mapK(), key = `${ver}|${mk}|${(rx * 20) | 0}|${(rz * 20) | 0}|${stV()}|${mk === "T" || !mat().soil ? (tS / 10) | 0 : 0}|${JSON.stringify(prm())}|${P.mat}`; if (key === bdKey) return; bdKey = key;
    const m = mat(), p = prm(), S = stats(), sv = stV(), bad = p.vib && cur.rmv > 0.25;
    bd.scr.set((c, Wd, Hd) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, Wd, Hd); const nm = { D: m.soil ? "нягт, % ρ_max" : "нягт, % G_mm", N: "нэвтрэлтийн тоо", C: "CMV", T: "гадаргын T, °C" }[mk];
      txt(c, `IC дэлгэц: ${nm} · ${m.n}`, 20, 30, { f: FN(34, 800), c: "#f8fafc", mw: Wd - 40 });
      const X0 = 20, Y0 = 62, Wm = 984, Hm = 150, cw = Wm / NX, ch2 = Hm / NZ;
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { colV(j * NX + i, mk, m, p, _rgb); c.fillStyle = rgbS(_rgb); c.fillRect(X0 + i * cw, Y0 + j * ch2, cw + 0.6, ch2 + 0.6); }
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.strokeRect(X0, Y0, Wm, Hm);
      const sx = (x) => X0 + (x - XS) / (XE - XS) * Wm, sz = (z) => Y0 + (z + ZW) / (2 * ZW) * Hm;
      const mx = clamp(sx(rx), X0 + 12, X0 + Wm - 12);   // зурвасаас гадна (эхлэл/төгсгөл) бол захад зурна — зураглалаас хэтрэхгүй
      c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.strokeRect(mx - 10, sz(rz - HW), 20, sz(rz + HW) - sz(rz - HW)); if (sx(rx - 1.5) > X0 + 8) { c.fillStyle = "#facc15"; c.fillRect(sx(rx - 1.5) - 8, sz(rz) - 10, 16, 20); }
      c.strokeStyle = "#ef4444"; c.lineWidth = 4; c.beginPath(); c.arc(sx(pos[sv * 3]), sz(pos[sv * 3 + 2]), 10, 0, TAU); c.stroke();
      const pl = mk === "N" ? PAL_N : mk === "C" ? PAL_C : mk === "T" ? PAL_T : m.soil ? PAL_D : PAL_A, lo = pl[0][0], hi = pl[pl.length - 1][0];
      for (let q = 0; q < 200; q++) { palAt(pl, lo + (hi - lo) * q / 199, _rgb); c.fillStyle = rgbS(_rgb); c.fillRect(X0 + q * 2, 224, 2.2, 24); }
      txt(c, nf(lo, 0), X0, 266, { f: FN(26, 700), c: "#cbd5e1" }); txt(c, nf(hi, 0), X0 + 400, 266, { f: FN(26, 700), c: "#cbd5e1", a: "right" });
      txt(c, mk === "D" ? `шаардлага ≥ ${m.tg} %` : mk === "N" ? `зорилт ≥ ${p.np} нэвтрэлт` : mk === "T" ? "79 °C: нягтруулалт зогсоно" : "саарал: CMV хүчингүй / хэмжээгүй", X0 + 430, 238, { f: FN(28, 700), c: "#e2e8f0", mw: Wd - X0 - 450 });
      const xa = X0, xb = 524, wa = 492, wb = Wd - xb - 18; let y = 306; const ln = (s2, cc, x0, w) => txt(c, s2, x0, y, { f: FN(28, 700), c: cc || "#e2e8f0", mw: w });
      const row = (a, ca, b, cb) => { ln(a, ca, xa, wa); ln(b, cb, xb, wb); y += 40; };
      const mode = !p.vib ? "статик" : bad ? "ДАВХАР ҮСРЭЛТ" : cur.loss > 0.05 ? "хэсэгчилсэн өргөлт" : "тасралтгүй контакт";
      row(`Шаардлага хангасан ${nf(S.ok, 1)} %`, S.ok >= 90 ? "#4ade80" : "#fca5a5", `F₀ ${nf(p.vib ? RD.md * (cur.Aa || p.A) * 1e-3 * (TAU * p.f) ** 2 / 1000 : 0, 0)} кН · A ${nf(p.vib ? cur.Aa || p.A : 0, 2)} мм`);
      row(`N ≥ ${p.np}: ${nf(S.cov, 0)} % · N = 0: ${nf(S.zero, 0)} %`, "", `a = v/f = ${p.vib ? nf(p.v / 3.6 / p.f * 1000, 0) + " мм" : "—"}`);
      row(`D̄ ${nf(S.mD, 1)} % · min ${nf(S.mn, 1)} %`, "", m.soil ? (!p.vib ? "CMV — (статик)" : bad ? `CMV хүчингүй (RMV ${nf(cur.rmv, 2)})` : `CMV ${nf(cur.cmv, 1)} · RMV ${nf(cur.rmv, 2)}`) : `Цонх ${nf(tau(p) * Math.log((p.T0 - p.Ta) / Math.max(1, 79 - p.Ta)) / 60, 1)} мин (T₀ ${p.T0} °C)`, bad && m.soil ? "#94a3b8" : "");
      row(`Цэг: N ${Nn[sv]} · D ${nf(Dv[sv], 1)} %${m.soil ? "" : ` · ${nf(Tof(sv, p), 0)} °C`}`, "#fca5a5", `Бөмбөр: ${mode}`, bad ? "#fca5a5" : "");
      row(clk ? `Хугацаа ${nf(tS / 60, 1)} мин (×${p.ts})` : "Хугацаа: эхлээгүй", "#94a3b8", run ? `Явж байна ${pi + 1}/${plan.length}` : "Зогссон", run ? "#facc15" : "#94a3b8");
    });
  }
  // загвар ρ(N): хэмжих цэгт шаардлагад хүрэх нэвтрэлтийн тоо (цэгийн төлөвийг сэргээнэ); хүрэхгүй бол −1
  function nReq(v, p, m) { const sv = Dv[v], sn = Nn[v], sC = Cm[v], tr = { n: 0, sD: 0, sC: 0, nC: 0, sT: 0, jump: 0, crush: 0, rip: 0, tender: 0, cold: 0 }; let n = 0;
    Dv[v] = m.D0 + (het[v] - 1) * 6; Nn[v] = 0; while (n < 20 && Dv[v] < m.tg) { passV(v, p, m, tr); n++; } const ok = Dv[v] >= m.tg; Dv[v] = sv; Nn[v] = sn; Cm[v] = sC; return ok ? n : -1; }
  function setChart() {
    const cv = P.cv || "dn", m = mat(), p = prm(); X.plotClear();
    if (cv === "cal") { X.chartCfg({ x: "CMV", y: m.soil ? "D, % ρ_max (хэмжигч)" : "D, % G_mm", type: "scatter", xr: null, yr: null, series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Регресс", c: "#dc2626" }], lines: [{ y: m.tg, n: "шаардлага", c: "#16a34a" }] });
      const pts = gzL.filter((g) => g.c >= 0).map((g) => [+g.c.toFixed(2), +g.d.toFixed(2)]); X.plotSet(0, pts); const fit = linF(pts);
      if (fit) { const xa = Math.min(...pts.map((q) => q[0])), xb = Math.max(...pts.map((q) => q[0])), ln2 = []; for (let q = 0; q <= 30; q++) { const x = xa + (xb - xa) * q / 30; ln2.push([+x.toFixed(2), +(fit.a + fit.b * x).toFixed(2)]); } X.plotSet(1, ln2); } }
    else if (cv === "tt") { const v = stV(), t0 = tl[v], ln2 = [], tau2 = tau(p); X.chartCfg({ x: "Дэвссэнээс хойш, мин", y: "T, °C", type: "line", xr: [0, 40], yr: [0, 175], series: [{ n: "Хөрөлт (загвар)", c: "#ea580c" }, { n: "Одоо", c: "#2563eb" }], lines: [{ y: 79, n: "79 °C", c: "#7c3aed" }, { y: 100, n: "100 °C (vib)", c: "#dc2626" }] });
      for (let q = 0; q <= 80; q++) { const t = q * 0.5; ln2.push([t, +(p.Ta + (p.T0 - p.Ta) * Math.exp(-t * 60 / tau2)).toFixed(1)]); } X.plotSet(0, ln2); const tn = Math.max(0, tS - t0) / 60; if (!m.soil) X.plotSet(1, [[+tn.toFixed(2), 0], [+tn.toFixed(2), +Tof(v, p).toFixed(1)]]); }
    else { X.chartCfg({ x: "Нэвтрэлт N", y: m.soil ? "D, % ρ_max" : "D, % G_mm", type: "line", xr: [0, 12], yr: null, series: [{ n: "Хэмжих цэг", c: "#2563eb" }, { n: "Загвар ρ(N)", c: "#94a3b8" }], lines: [{ y: m.tg, n: "шаардлага", c: "#16a34a" }] });
      const v = stV(); X.plotSet(0, [[0, +(m.D0 + (het[v] - 1) * 6).toFixed(2)]].concat(dn)); const th = []; let D = m.D0 + (het[v] - 1) * 6; const sv = Dv[v], sn = Nn[v], sC = Cm[v];
      for (let n = 0; n <= 12; n++) { th.push([n, +D.toFixed(2)]); const tr = { n: 0, sD: 0, sC: 0, nC: 0, sT: 0, jump: 0, crush: 0, rip: 0, tender: 0, cold: 0 }; Dv[v] = D; passV(v, p, m, tr); D = Dv[v]; }
      Dv[v] = sv; Nn[v] = sn; Cm[v] = sC; X.plotSet(1, th); }
  }
  function linF(pts) { const n = pts.length; if (n < 3) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
    const dx2 = n * sxx - sx * sx, dy2 = n * syy - sy * sy; if (!(dx2 > 1e-9)) return null; const b = (n * sxy - sx * sy) / dx2, a = (sy - b * sx) / n, r2 = dy2 > 1e-9 ? (n * sxy - sx * sy) ** 2 / (dx2 * dy2) : 0; return { a, b, r2 }; }
  function checks() {
    const m = mat(), p = prm(), S = stats(), fit = linF(gzL.filter((g) => g.c >= 0).map((g) => [g.c, g.d]));
    let h = `<b>Талбай:</b> шаардлага (D ≥ ${m.tg} % ${m.soil ? "ρ_max" : "G_mm"}) хангасан <b>${nf(S.ok, 1)} %</b> (зорилт ≥ 90 %), дундаж ${nf(S.mD, 1)} %, хамгийн бага ${nf(S.mn, 1)} %; нэвтрэлтгүй үлдсэн ${nf(S.zero, 1)} %.<br>`;
    h += `<b>Хэмжилт:</b> ${gzL.length} цэг.${fit ? ` CMV–D регресс: D = ${nf(fit.a, 1)} + ${nf(fit.b, 3)}·CMV, r² = <b>${nf(fit.r2, 2)}</b> ${fit.r2 >= 0.5 ? "(калибровк хүчинтэй, r² ≥ 0.5)" : "(сул — нэг ижил далайц, хурдтай калибровк хийнэ үү)"}.` : m.soil ? " Калибровкт CMV-тэй ≥ 3 цэг хэрэгтэй." : ""}<br>`;
    if (m.soil) { const nr = nReq(stV(), p, m); h += `<b>Нэвтрэлтийн тоо:</b> загвар ρ(N)-ээр хэмжих цэгт D ≥ ${m.tg} % ${nr > 0 ? `<b>${nr}</b> нэвтрэлтэд хүрнэ (эгнээ бүрт ${p.np}${nr > p.np ? " — хангалтгүй, нэмнэ үү" : ""})` : "энэ горимоор хүрэхгүй — далайц, үеийн зузаан, чийгийг өөрчилнө үү"}.<br>`; }
    if (m.soil) h += `<b>Горим:</b> давхар үсрэлттэй нэвтрэлт ${cnt.jump} (энэ үеийн CMV хүчингүй). Чийгийн хазайлт Δw = ${p.dw} % → хязгаар нягт ${nf(m.Dl - 0.25 * p.dw * p.dw - Math.max(0, p.dw) * 0.8, 1)} %. Үйлчлэх гүн z ≈ ${nf(0.30 * Math.sqrt((Fs + m.vf * (p.vib ? RD.md * p.A * 1e-3 * (TAU * p.f) ** 2 / 1000 : 0)) / 100) * m.zf, 2)} м (үе ${p.t} см).`;
    else h += `<b>Асфальт:</b> хүйтэн (< 79 °C) нэвтрэлт ${cnt.cold}, доргиулгатай буталт ${cnt.crush}, зөөлөн хольцын шилжилт ${cnt.tender}, долгион (a > 35 мм) ${cnt.rip}. Хөрөлтийн цонх ≈ ${nf(tau(p) * Math.log((p.T0 - p.Ta) / Math.max(1, 79 - p.Ta)) / 60, 1)} мин (τ = ${nf(tau(p) / 60, 1)} мин).`;
    X.result(h); if (S.ok >= 90 && !cnt.crush) X.step(5);
  }
  /* ---- уур ---- */
  function steamTick(dt, m, p) {
    if (m.soil) { if (steam.visible) steam.visible = false; return; } steam.visible = true;
    for (let q = 0; q < NPt; q++) { page[q] += dt; if (page[q] > 2.2) { const v = (vr() * NV) | 0, T = Tof(v, p); if (T > 95 && vr() < (T - 95) / 60) { ppos[q * 3] = pos[v * 3] + (vr() - 0.5) * 0.1; ppos[q * 3 + 1] = pos[v * 3 + 1] + 0.01; ppos[q * 3 + 2] = pos[v * 3 + 2] + (vr() - 0.5) * 0.1; page[q] = vr() * 0.8; } else { ppos[q * 3 + 1] = -50; page[q] = 1.5 + vr() * 0.7; } continue; }
      if (ppos[q * 3 + 1] > -10) { ppos[q * 3 + 1] += 0.22 * dt; ppos[q * 3] += 0.06 * dt; } }
    pgeo.attributes.position.needsUpdate = true;
  }
  const I = {
    title: "Доргиурт индүү: давтамж, далайц, хурд, нэвтрэлтийн схем → нягтын муруй, CMV-ийн тасралтгүй хяналт, асфальтын хөрөлтийн цонх",
    goal: "Нэг бөмбөрт доргиурт индүүгээр хөрс ба асфальтын үеийг нягтруулж <b>нэвтрэлт–нягтын муруй ρ(N)</b>-ийг далайц, давтамж, хурд, давхаргын зузаан, <b>чийгийн хазайлтаар</b> харьцуулах; бөмбөр–хөрсний <b>2 масст загвараар CMV</b> (тасралтгүй нягтын хяналт)-ийг тооцож цөмийн нягт хэмжигчийн утгаар <b>калибровк</b> хийх; давхар үсрэлтийг таньж, асфальтыг <b>хөрөлтийн цонхонд</b> (79 °C хүртэл) амжуулан ≥ 90 % талбайд шаардлага хангуулах.",
    kit: ["Нэг бөмбөрт доргиурт индүү 12 т (1:20 загвар), бөмбөр Ø1.52 × 2.13 м, хоёр далайцтай эксцентрик", "Бөмбөрийн хурдатгал мэдрэгч + IC дэлгэц (CMV, RMV, нэвтрэлтийн зураглал)", "Цөмийн нягт хэмжигч (ASTM D6938 / D2950)", "Хэт улаан температур мэдрэгч (асфальт)", "Туршилтын зурвас 25.2 × 4 м: мөхлөгт хөрс, шавранцар, халуун асфальт", "Лабораторийн лавлах утга: ρ_max, w_opt (Проктор — өгөгдөл), G_mm (асфальт)"],
    theory: "<p><b>Нэвтрэлт–нягт:</b> ρ(N) = ρ<sub>хяз</sub> − (ρ<sub>хяз</sub> − ρ₀)·e<sup>−kN</sup>; k = k₀·(F/F<sub>ref</sub>)<sup>0.7</sup>·(1 − e<sup>−(f/v)/n₀</sup>)·min(1, z<sub>эф</sub>/t)<sup>1.2</sup>·e<sup>−½(Δw/σ<sub>w</sub>)²</sup>. Үйлчлэх хүч F = m·g + F₀, F₀ = m<sub>d</sub>·A₀·ω² (A₀ = m<sub>e</sub>r/m<sub>d</sub> — нэрлэсэн далайц, ISO 8811), үйлчлэх гүн z<sub>эф</sub> ≈ 0.30·√(F/100 кН) м. Чийгийн хазайлт хязгаар нягтыг бууруулна (ρ<sub>max</sub> нь лабораторийн лавлах утга).</p>" +
      "<p><b>Цохилтын алхам</b> a = v/f: хөрсөнд ≈ 20–40 мм, асфальтад ≤ 30–35 мм — эс бөгөөс гадаргуу долгиорно.</p>" +
      "<p><b>CMV (2 масст загвар):</b> бөмбөр m<sub>d</sub> — резин буфер — рам m<sub>f</sub>; хөрс — зөвхөн шахалтанд ажиллах пүрш-сааруулагч k<sub>s</sub> ≈ 0.25·E·L/(1−ν²), c<sub>s</sub> = √(k<sub>s</sub>m<sub>d</sub>). Бөмбөр хөрснөөс хэсэгчлэн салахад хурдатгалд 2f гармоник гарна: <b>CMV = C·A₂/A₁</b> (C = 300). Хөрс хатуурах тусам CMV өснө; харин <b>давхар үсрэлт</b> (f/2 субгармоник, RMV = A½/A₁ > 0.25) үүсэхэд CMV найдваргүй болж (IC дэлгэц энэ үеийн CMV-г <b>хүчингүй</b> — саарал гэж тэмдэглэж, калибровкоос хасна), гадаргуу сийрэгжинэ — далайцыг бууруулна. Тасралтгүй нягтын хяналтын (CCC/IC) зөвлөмжөөр CMV–нягтын шугаман регрессийн r² ≥ 0.5 бол калибровк хүчинтэй (сургалтын утга).</p>" +
      "<p><b>Асфальтын хөрөлт:</b> T(t) = T<sub>a</sub> + (T₀ − T<sub>a</sub>)·e<sup>−t/τ</sup>, τ ≈ 24 мин·(h/5 см)<sup>1.6</sup> (сургалтын хялбар загвар). Нягтруулалт 140→79 °C-д явагдана; 100 °C-аас доош доргиулахад чулуу бутарна, 150 °C-аас дээш хольц хажуу тийш шилжинэ. Шаардлага (сургалтын утга): хөрс ≥ 95 % ρ<sub>max</sub>, асфальт ≥ 92 % G<sub>mm</sub>.</p>",
    safety: "Доргиурт индүүгээр налуу, ирмэг дээр ажиллахдаа хөмрөлтийн хамгаалалттай бүхээг (ROPS) ба суудлын бүс заавал; доргиулгыг машин зогсох үед унтраана (нэг цэгт доргиулбал хөрс сийрэгжиж, барилга, шугам хоолойд гэмтэл учруулна). Цөмийн нягт хэмжигчийг зөвхөн цацрагийн аюулгүй ажиллагааны эрхтэй ажилтан ашиглаж, 5 м-ийн хамгаалалтын бүс, дозиметр, тээвэрлэлтийн хайрцагтай байна. Халуун асфальт (150 °C+) — түлэгдэл, уурын хамгаалалт.",
    steps: ["Материал, давхаргын зузаан, чийгийн хазайлтыг сонгоно", "Давтамж, далайц, хурдыг сонгож цохилтын алхам a = v/f-ийг шалгана", "Нэвтрэлтийн схемээр индүүдэж IC зураглал ба ρ(N)-ээр шаардлагатай нэвтрэлтийн тоог тогтооно", "Цөмийн нягт хэмжигчээр цэгүүдийг хэмжиж CMV–нягтын калибровк хийнэ", "Асфальтыг хөрөлтийн цонхонд (≥ 79 °C) нягтруулна", "Талбайн ≥ 90 % шаардлага хангасныг дүгнэнэ"],
    params: [
      { k: "mat", n: "Материал", opts: Object.entries(RM).map(([a, o]) => [a, o.n]), v: "gran" },
      { k: "f", n: "Давтамж f", u: "Гц", min: 25, max: 45, step: 1, v: 30 },
      { k: "A", n: "Нэрлэсэн далайц A₀", u: "мм", min: 0.3, max: 2.0, step: 0.1, v: 0.9 },
      { k: "vib", n: "Доргиулга", bool: true, v: true },
      { k: "aa", n: "Авто далайц (үсрэлтээс)", bool: true, v: false },
      { k: "v", n: "Хурд v", u: "км/ц", min: 2, max: 6, step: 0.5, v: 3 },
      { k: "sch", n: "Нэвтрэлтийн схем", opts: [["l2", "2 эгнээ, 15 см давхцал"], ["gap", "2 эгнээ, давхцалгүй"], ["c1", "1 эгнээ (төв)"]], v: "l2" },
      { k: "np", n: "Эгнээ бүрт нэвтрэлт", min: 1, max: 10, step: 1, v: 4 },
      { k: "dw", n: "Чийгийн хазайлт Δw", u: "%", min: -4, max: 4, step: 0.5, v: 0 },
      { k: "t", n: "Хөрсний үе (сул)", u: "см", min: 15, max: 50, step: 5, v: 30 },
      { k: "ta", n: "Асфальтын үе", u: "см", min: 3, max: 10, step: 1, v: 5 },
      { k: "T0", n: "Дэвссэн үеийн T₀", u: "°C", min: 120, max: 170, step: 5, v: 150 },
      { k: "Ta", n: "Агаарын T", u: "°C", min: -5, max: 35, step: 1, v: 10 },
      { k: "ts", n: "Хугацааны масштаб", u: "×", min: 1, max: 20, step: 1, v: 8 },
      { k: "gx", n: "Хэмжих цэг x", u: "м", min: 1, max: 24, step: 0.5, v: 12 },
      { k: "gz", n: "Хэмжих цэг z", u: "м", min: -1.8, max: 1.8, step: 0.1, v: -1.0 },
      { k: "map", n: "IC зураглал", opts: [["D", "Нягт"], ["N", "Нэвтрэлт"], ["C", "CMV"], ["T", "Температур"]], v: "D" },
      { k: "cv", n: "График", opts: [["dn", "Нягт – нэвтрэлт"], ["cal", "CMV – нягт"], ["tt", "Хөрөлт T – t"]], v: "dn" },
    ],
    actions: [{ k: "run", n: "Схемээр индүүдэх", pri: true, icon: "play" }, { k: "one", n: "Нэг нэвтрэлт", icon: "play" }, { k: "stop", n: "Зогсох", icon: "stop" }, { k: "gauge", n: "Нягт хэмжих", icon: "rec" }, { k: "wait", n: "2 мин хүлээх", icon: "timer" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Нэвтрэлт N", y: "D, %", type: "line", series: [{ n: "Хэмжих цэг" }, { n: "Загвар" }] },
    cols: ["Бүртгэл", "Байрлал", "Нягт", "CMV / T", "Тайлбар"],
    get view() { return fitV(X, [0.0, 10.0, 15.5], [0.0, 2.3, -0.6], 1.25, 0.8); },
    reset() { seed = newSeed(); rn = rng(seed ^ 0x51ed); genHet(); relay(); pose(); bdKey = ""; setChart(); X.result(null); },
    onParam(k) {
      if (["mat", "t", "ta", "dw", "T0"].includes(k)) { relay(); X.step(0); if (k === "mat" && P.mat === "asph" && P.cv !== "tt") X.note("Асфальт: хөрөлтийн цонх эхний нэвтрэлтээс эхэлнэ — бага далайц (0.3–0.6 мм), өндөр давтамж сонгоно уу"); }
      if (k === "f" || k === "A" || k === "v" || k === "vib" || k === "aa") X.step(1);
      if (k === "gx" || k === "gz") { dn = []; stK = stV(); }
      if (k === "map") paint();
      if (k !== "ts") setChart(); bdKey = ""; pose();
    },
    onAction(k) {
      if (k === "run" || k === "one") { if (run) { X.note("Индүү явж байна…"); return; } buildPlan(k === "one"); pi = 0; clk = true; startTrv(); stK = stV(); }
      else if (k === "stop") { if (run && trv) endTrv(); run = 0; plan = []; }
      else if (k === "gauge") { if (run) { X.note("Хэмжилтийг индүү зогссоны дараа хийнэ", true); return; } const v = stV(), m = mat(), p = prm(), d = Dv[v] + rn.g() * 0.7, c = Cm[v];
        gzL.push({ d, c, n: Nn[v] }); if (gzL.length > 60) gzL.shift();
        X.row([`Хэмжилт ${gzL.length}`, `x ${nf(num(P.gx, 1, 24, 12), 1)} м, z ${nf(num(P.gz, -1.8, 1.8, 0), 1)} м`, `D ${nf(d, 1)} % (ρ ${nf(m.rho * d / 100, 3)} т/м³)`, m.soil ? (c >= 0 ? `CMV ${nf(c, 1)}` : c === -2 ? "CMV хүчингүй (үсрэлт)" : "CMV —") : `T ${nf(Tof(v, p), 0)} °C`, `N = ${Nn[v]}${d >= m.tg ? " ✓" : " ✗"}`]);
        X.step(3); if (P.cv === "cal") setChart(); }
      else if (k === "wait") { if (mat().soil) { X.note("Хөрсөнд хөрөлтийн хугацаа нөлөөлөхгүй"); return; } clk = true; tS += 120; paint(); ver++; if (P.cv === "tt") setChart(); }   // хүлээх нь алхам биш: алхам 5 зөвхөн цонхонд шаардлагад хүрсэн нэвтрэлтээр
      else if (k === "chk") checks();
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05); if (!(st > 0)) return; const p = prm(), m = mat();
      if (clk && !m.soil) tS += st * p.ts;
      if (run === 2) { const dz = zTo - rz, s = 0.6 * st * Math.sign(dz); rz = Math.abs(dz) <= Math.abs(s) ? zTo : rz + s; if (rz === zTo) run = 1; pose(); }
      else if (run === 1) {
        const vU = p.v / 3.6 * K * p.ts, dx = dir * vU * st; rx = clamp(rx + dx, XA, XB); dist += dx;
        const c = colOf(rx); if (lc === -2) lc = dir > 0 ? Math.max(-1, c - 1) : Math.min(NX, c + 1);
        if (!Number.isInteger(lc) || (dir > 0 && lc > c) || (dir < 0 && lc < c)) lc = c;   // хамтрагчийн хоцорсон snapshot: буцаж давтахгүй
        while (lc !== c) { lc += dir > 0 ? 1 : -1; if (lc >= 0 && lc < NX) passCol(lc, p, m); }
        if ((dir > 0 && rx >= XB) || (dir < 0 && rx <= XA)) { endTrv(); pi++; if (pi < plan.length) startTrv(); else { run = 0; plan = []; } setChart(); }
        pose(); if (I._p(st)) paint();
      }
      if (p.vib && run === 1) drG.position.y = RD.r + Math.sin(tS * 57) * (cur.rmv > 0.25 ? 0.05 : 0.012); else drG.position.y = RD.r;
      if (!m.soil && clk && I._c(st)) { paint(); if (P.cv === "tt") setChart(); }
      steamTick(st, m, p);
      if (I._g(st)) drawBoard();
    },
    _g: gate(4), _p: gate(8), _c: gate(1),
    read() { const p = prm(), m = mat(), v = stV(), F0 = p.vib ? RD.md * (cur.Aa || p.A) * 1e-3 * (TAU * p.f) ** 2 / 1000 : 0; return [
      ["Төвөөс зугтах хүч F₀", nf(F0, 0), "кН"], ["Статик шугаман ачаалал", nf((RD.md + RD.mf) / (RD.L * 100), 1), "кг/см"], ["Цохилтын алхам a = v/f", p.vib ? nf(p.v / 3.6 / p.f * 1000, 0) : "—", "мм"],
      ["Бөмбөр: A₁ / CMV / RMV", p.vib ? `${nf(cur.A1, 2)} / ${cur.rmv > 0.25 ? "хүчингүй" : nf(cur.cmv, 1)} / ${nf(cur.rmv, 2)}` : "—"], ["Ажлын далайц", p.vib ? nf(cur.Aa || p.A, 2) : "—", "мм"],
      ["Хэмжих цэг: N / D", `${Nn[v]} / ${nf(Dv[v], 1)}`, "%"], m.soil ? ["Чийгийн хазайлт Δw", nf(p.dw, 1), "%"] : ["Хэмжих цэгийн T", nf(Tof(v, p), 0), "°C"], ["Нэвтрэлт / хэмжилт", `${nT} / ${gzL.length}`]]; },
    busy: () => run !== 0,
    snap: () => ({ seed, tS: +tS.toFixed(1), clk, D: Array.from(Dv, (d) => Math.round(d * 100)), N: Array.from(Nn), C: Array.from(Cm, (c) => Math.round(c * 10)), cnt, gz: gzL, dn, run, pi, plan, rx: +rx.toFixed(3), rz: +rz.toFixed(3), dir, nT }),
    load(o) {
      if (!o || typeof o !== "object") return; const sd = (o.seed >>> 0) || seed; let chg = false; if (sd !== seed) { seed = sd; rn = rng(seed ^ 0x51ed); genHet(); chg = true; }
      const m = mat(); for (let v = 0; v < NV; v++) tl[v] = -((XE - pos[v * 3]) / K) / VP;
      const A = Array.isArray(o.D) && o.D.length === NV ? o.D : null, B = Array.isArray(o.N) && o.N.length === NV ? o.N : null, C = Array.isArray(o.C) && o.C.length === NV ? o.C : null;
      // зураглал өөрчлөгдсөн үед л геометр/өнгийг шинэчилнэ (ижил snapshot → дахин зурахгүй)
      for (let v = 0; v < NV; v++) { const d = Math.fround(A ? num(A[v] / 100, 60, 105, m.D0) : m.D0 + (het[v] - 1) * 6), n = B ? Math.round(num(B[v], 0, 99, 0)) : 0, c0 = C ? num(C[v] / 10, -2, 200, -1) : -1, cc = Math.fround(c0 <= -1.5 ? -2 : c0 < 0 ? -1 : c0);
        if (d !== Dv[v] || n !== Nn[v] || cc !== Cm[v]) { chg = true; Dv[v] = d; Nn[v] = n; Cm[v] = cc; } }
      tS = num(o.tS, 0, 1e6, 0); clk = !!o.clk; const c = o.cnt && typeof o.cnt === "object" ? o.cnt : {}; cnt = { jump: num(c.jump, 0, 1e4, 0) | 0, crush: num(c.crush, 0, 1e4, 0) | 0, rip: num(c.rip, 0, 1e4, 0) | 0, tender: num(c.tender, 0, 1e4, 0) | 0, cold: num(c.cold, 0, 1e4, 0) | 0 };
      gzL = (Array.isArray(o.gz) ? o.gz.slice(-60) : []).filter((g) => g && typeof g === "object").map((g) => ({ d: num(g.d, 0, 120, 0), c: num(g.c, -2, 200, -1), n: num(g.n, 0, 99, 0) | 0 }));
      dn = (Array.isArray(o.dn) ? o.dn.slice(-40) : []).filter((q) => Array.isArray(q)).map((q) => [num(q[0], 0, 99, 0), num(q[1], 0, 120, 0)]);
      const pl = (Array.isArray(o.plan) ? o.plan.slice(0, 40) : []).filter((q) => q && typeof q === "object").map((q) => ({ z: num(q.z, -ZW, ZW, 0), d: q.d === -1 ? -1 : 1 }));
      const r = o.run === 1 || o.run === 2 ? o.run : 0, ip = Math.round(num(o.pi, 0, 39, 0));
      rx = num(o.rx, XA, XB, XA); rz = num(o.rz, -ZW, ZW, 0); dir = o.dir === -1 ? -1 : 1; nT = Math.round(num(o.nT, 0, 1e4, 0)); stK = stV();
      if (r && pl.length && ip < pl.length) { const same = run && plan.length === pl.length && pi === ip; plan = pl; pi = ip; if (!same || !trv) { zTo = pl[ip].z; dir = pl[ip].d; trv = { n: 0, sD: 0, sC: 0, nC: 0, sT: 0, jump: 0, crush: 0, rip: 0, tender: 0, cold: 0, z: zTo, d: dir }; } run = r; if (!same) lc = colOf(rx); }
      else { run = 0; plan = []; trv = null; }
      if (chg) { ver++; geomAll(); } pose();
    },
    dispose() { pgeo.dispose(); pmat.dispose(); kg.dispose(); skirtM.dispose(); sg.dispose(); strip.material.dispose(); },
  };
  genHet(); relay(); stK = stV(); pose();
  return I;
};

/* ======================= paver — Асфальт дэвсэгч: хөвөгч хавтангийн тэнцвэр, 1-р эрэмбийн хариу, нийлүүлэлт, T-сегрегаци ======================= */
// Хөвөгч хавтан (сургалтын утга): чирэх гар L = 3 м, хавтангийн жин W_s = 24.5 кН, өргөн w = 3.5 м, шнекийн камер l_c = 0.6 м
const PV = { L: 3.0, Ws: 24.5, w: 3.5, gam: 19, Kh: 1.5, eL: 0.8, aref: 0.5, vref: 4, hRef: 0.30, rhoL: 2.05, cap: 12, trM: 8, dis: 6, lc: 0.6, smax: 0.006, taus: 40, ftmp: 25, mu: 0.35, ds: 0.2, LC: 29.6 };
const pFh = (h) => 0.5 * PV.gam * h * h * PV.w * PV.Kh;                     // шнекийн өмнөх хольцын хэвтээ даралт, кН
const pNr = (h) => PV.Ws - PV.eL * pFh(h);                                  // хавтанг дэмжих шаардлагатай босоо урвал, кН
const PNREF = pNr(PV.hRef);
// тэнцвэрийн довтлох өнцөг: α_eq = α_ref·(N/N_ref)·(v/v_ref)^0.3·(η_ref/η)^0.3, η/η_ref = e^(−0.035(T−150))
const pAeq = (v, T, h) => PV.aref * (pNr(h) / PNREF) * Math.pow(Math.max(0.5, v) / PV.vref, 0.3) * Math.exp(0.3 * 0.035 * (clamp(T, 90, 180) - 150));
const PAL_TH = [[-10, 0.10, 0.25, 0.80], [-4, 0.20, 0.70, 0.90], [0, 0.25, 0.75, 0.30], [4, 0.98, 0.85, 0.20], [10, 0.85, 0.15, 0.10]];
M.paver = (X) => {
  const P = X.p, K = 0.35, G0 = 0.12, VZ = 4, XS = -7.2, NS = Math.round(PV.LC / PV.ds) + 1, NW = 9, VPS = NW + 2, hw = PV.w / 2;
  const wx = (xm) => XS + xm * K, wy = (ym) => G0 + VZ * K * ym;
  let seed = newSeed(), bp = null;
  const yb = (x) => bp ? bp.a1 * Math.sin(x / bp.l1 * TAU + bp.p1) + bp.a2 * Math.sin(x / bp.l2 * TAU + bp.p2) + 0.0012 * Math.sin(x / 1.7 * TAU + bp.p3) + 0.010 * Math.exp(-(((x - bp.xb) / 0.6) ** 2)) : 0;
  function genBase() { const r = rng(seed ^ 0x9a7e); bp = { a1: 0.004 + 0.003 * r(), l1: 9 + 5 * r(), p1: r() * TAU, a2: 0.0015 + 0.001 * r(), l2: 3.5 + 1.5 * r(), p2: r() * TAU, p3: r() * TAU, xb: 13 + 5 * r() }; }
  const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263 + seed) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  /* ---- суурь (exaggerated ×4 босоо) ---- */
  const slabB = X.box(16.0, G0, 2.2, "#7d7469"); X.add(slabB, 0.2, 0, 0);
  const NB = 260, BX0 = -7.6, BX1 = 7.9, bpos = new Float32Array(NB * 2 * 3), bidx = [];
  for (let i = 0; i < NB - 1; i++) { const a = i * 2; bidx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const bgeo = new T.BufferGeometry(); bgeo.setAttribute("position", new T.BufferAttribute(bpos, 3)); bgeo.setIndex(bidx);
  const baseM = new T.Mesh(bgeo, new T.MeshStandardMaterial({ color: 0x8b8378, roughness: 0.97 })); baseM.receiveShadow = true; baseM.frustumCulled = false; X.g.add(baseM);
  X.tag(baseM, "Суурийн үе (тэгш бус байдал ×4 томруулсан): хөвөгч хавтан богино долгионыг шүүнэ");
  function baseGeom() { for (let i = 0; i < NB; i++) { const x = BX0 + (BX1 - BX0) * i / (NB - 1), y = wy(yb((x - XS) / K)); for (let s = 0; s < 2; s++) { const v = (i * 2 + s) * 3; bpos[v] = x; bpos[v + 1] = y; bpos[v + 2] = (s ? 1 : -1) * (hw + 0.7) * K; } }
    bgeo.attributes.position.needsUpdate = true; bgeo.computeVertexNormals(); }
  /* ---- дэвссэн давхарга: нэг BufferGeometry-д огтлол бүрийг нэмж бичнэ (setDrawRange) ---- */
  const mpos = new Float32Array(NS * VPS * 3), mnor = new Float32Array(NS * VPS * 3), mcol = new Float32Array(NS * VPS * 3), midx = new Uint32Array((NS - 1) * 60);
  for (let k = 1, q = 0; k < NS; k++) { const a0 = (k - 1) * VPS, c0 = k * VPS;
    for (let j = 0; j < NW - 1; j++) { const a = a0 + j, b = a + 1, c = c0 + j, d = c + 1; midx[q++] = a; midx[q++] = b; midx[q++] = c; midx[q++] = b; midx[q++] = d; midx[q++] = c; }
    for (const [t2, b2] of [[0, NW], [NW - 1, NW + 1]]) { const a = a0 + t2, ab = a0 + b2, c = c0 + t2, cb = c0 + b2; midx[q++] = a; midx[q++] = c; midx[q++] = ab; midx[q++] = ab; midx[q++] = c; midx[q++] = cb; } }
  const mgeo = new T.BufferGeometry(); mgeo.setAttribute("position", new T.BufferAttribute(mpos, 3)); mgeo.setAttribute("normal", new T.BufferAttribute(mnor, 3)); mgeo.setAttribute("color", new T.BufferAttribute(mcol, 3)); mgeo.setIndex(new T.BufferAttribute(midx, 1)); mgeo.setDrawRange(0, 0);
  const matM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }), matMesh = new T.Mesh(mgeo, matM); matMesh.frustumCulled = false; matMesh.receiveShadow = true; X.g.add(matMesh);
  X.tag(matMesh, "Дэвссэн асфальтын давхарга (зузаан ×4): IR температур / зузааны зураглал");
  /* ---- дэвсэгч (метрээр, масштаб K): трактор — эх цэг нь чирэх цэгийн x ---- */
  const yel = X.mat("#e3a21a", { m: 0.3, r: 0.45 }), dark = X.mat("#2f343b", { m: 0.4, r: 0.5 }), steel = X.mat("#9ca3af", { m: 0.7, r: 0.35 });
  const tG = new T.Group(); tG.scale.setScalar(K); X.g.add(tG); const ta = (m, x, y, z) => { m.position.set(x, y, z); tG.add(m); return m; };
  for (const sd of [-1, 1]) { ta(X.rbox(3.0, 0.55, 0.42, 0.12, dark), 1.6, 0.28, sd * 1.05); }
  ta(X.rbox(2.4, 1.2, 2.3, 0.1, yel), 1.0, 1.15, 0); ta(boxC(X, 1.0, 0.1, 2.6, dark), -0.2, 1.8, 0); ta(X.rbox(0.6, 0.9, 0.5, 0.06, dark), -0.3, 2.25, -0.6);
  for (const sd of [-1, 1]) for (const xx of [-0.7, 0.4]) ta(boxC(X, 0.06, 1.3, 0.06, dark), xx, 2.45, sd * 1.15); ta(boxC(X, 1.4, 0.07, 2.5, yel), -0.15, 3.1, 0);
  const hopF = ta(boxC(X, 2.0, 0.08, 1.4, steel), 3.2, 0.62, 0), hopL = ta(boxC(X, 2.0, 1, 1.4, X.mat("#1c1917", { r: 0.95 })), 3.2, 0.66, 0); hopL.scale.y = 0.01;
  X.tag(hopF, "Бункер 12 т ба дамжуулагч: самосвалаас хольц хүлээн авна");
  const wings = [-1, 1].map((sd) => { const g = new T.Group(); g.position.set(3.2, 0.62, sd * 0.7); tG.add(g); const m = boxC(X, 2.0, 0.06, 0.75, steel); m.position.set(0, 0, sd * 0.37); g.add(m); const lip = boxC(X, 2.0, 0.45, 0.05, steel); lip.position.set(0, 0.22, sd * 0.74); g.add(lip); return { g, sd }; });
  ta(cylA(X, 0.12, 0.9, dark, "z"), 4.25, 0.55, -0.6); ta(cylA(X, 0.12, 0.9, dark, "z"), 4.25, 0.55, 0.6);
  // шнек (хоёр мушгиа) ба шнекийн өмнөх хольцын түвшин
  const augG = new T.Group(); augG.position.set(-2.25, 0.22, 0); tG.add(augG);
  for (const sd of [-1, 1]) { const pts = []; for (let q = 0; q <= 48; q++) { const a = q / 48 * TAU * 5, zz = sd * (0.15 + q / 48 * 1.55); pts.push([Math.cos(a) * 0.16, Math.sin(a) * 0.16, zz]); } const hx = X.tube(pts, 0.025, steel); augG.add(hx); }
  const shaft = cylA(X, 0.04, 3.4, dark, "z"); augG.add(shaft); X.tag(shaft, "Шнек: хольцыг хавтангийн өмнө хөндлөн тараана (түвшний мэдрэгчтэй)");
  const headM = ta(boxC(X, 0.6, 1, PV.w - 0.1, X.mat("#1f1d1b", { r: 0.95 })), -2.2, 0.5, 0); X.tag(headM, "Шнекийн өмнөх хольцын түвшин (head of material) — хавтанд хэвтээ хүч F_h өгнө");
  // хавтан (тусдаа групп: байрлал = хавтангийн арын ирмэг, y = хавтангийн ул)
  const sG = new T.Group(); sG.scale.setScalar(K); X.g.add(sG); const sa = (m, x, y, z) => { m.position.set(x, y, z); sG.add(m); return m; };
  const plate = sa(boxC(X, 0.5, 0.12, PV.w, steel), 0.25, 0.06, 0); X.tag(plate, "Хөвөгч хавтан (screed) 3.5 м: довтлох өнцөг α, тамперын урьдчилсан нягтруулалт");
  sa(X.rbox(0.55, 0.55, PV.w + 0.04, 0.06, yel), 0.3, 0.4, 0); sa(boxC(X, 0.35, 0.05, PV.w, dark), -0.15, 0.32, 0);
  for (const sd of [-1, 1]) sa(boxC(X, 0.9, 0.45, 0.04, yel), 0.4, 0.2, sd * (hw + 0.02));
  const arms = [-1, 1].map(() => { const m = boxC(X, 1, 0.045, 0.035, yel); X.g.add(m); return m; });
  const armT = arms[0]; X.tag(armT, "Чирэх гар L = 3 м: чирэх цэгийн өндөр → хавтангийн өнцөг");
  // хүчний сумнууд (кН → 0.06 м/кН)
  const arW = arrow(X, "#dc2626", 0.04), arN = arrow(X, "#16a34a", 0.04), arF = arrow(X, "#ea580c", 0.04), arT = arrow(X, "#2563eb", 0.04);
  for (const a of [arW, arN, arF, arT]) sG.add(a.g); arW.g.rotation.z = Math.PI; arW.g.position.set(0.3, 1.9, hw + 0.3); arN.g.position.set(0.25, -0.02, hw + 0.3); arF.g.rotation.z = Math.PI / 2; arF.g.position.set(1.0, 0.3, hw + 0.3); arT.g.rotation.z = -Math.PI / 2; arT.g.position.set(0.7, 0.75, -hw - 0.3);
  // самосвал
  const trk = dumpTruck(X, "#2563eb"); trk.g.scale.setScalar(K); X.g.add(trk.g); shadow(trk.g); shadow(tG); shadow(sG);
  const bd = board(X, 10, 5, { y: 0.55, px: 1024, tx: 0.15 }); X.add(bd.g, 0.4, 0, -2.6); X.tag(bd.scr.mesh, "Самбар: хавтангийн хүчний тэнцвэр, нийлүүлэлт, IR");
  /* ---- төлөв ---- */
  const tA = new Float32Array(NS), SA = new Float32Array(NS), TL = new Float32Array(NS), EL = new Float32Array(NS), tLd = new Float32Array(NS), DP = new Float32Array(NS), STp = new Float32Array(NS);
  const PM = new Float32Array(64), PT = new Float32Array(64), PC = new Float32Array(64), REC = new Float32Array(3 * 400);
  let ph0 = 0, pn = 0, nL = 0, run = 0, halt = false, mv = false, xs = 0, S = 0, Ii = 0, hC = 0.3, TC = 150, CC = 0, tS = 0, stT = 0, S0 = 0, nStop = 0, stSum = 0, why = "", tr = null, nextK = 1, nRec = 0, recT = 0, wingA = 0, wingT = 0, ovf = 0, last5 = 0, _tT = 0, _tC = 0, qf = 0, qu = 0;
  const _pv = {}, prm = () => (_pv.ytp = num(P.ytp, 20, 100, 50), _pv.aset = num(P.aset, 0, 1, 0.5), _pv.v = num(P.v, 2, 10, 4), _pv.head = num(P.head, 150, 450, 300), _pv.aug = P.aug === "m" ? "m" : "a", _pv.feed = num(P.feed, 0.5, 4, 1.5), _pv.gc = !!P.gc, _pv.tt = num(P.tt, 30, 100, 50), _pv.Tm = num(P.Tm, 140, 175, 160), _pv.th = num(P.th, 5, 60, 30), _pv.ti = num(P.ti, 3, 15, 10), _pv.wing = P.wing !== false, _pv.mtv = !!P.mtv, _pv.Ta = num(P.Ta, -5, 35, 10), _pv.ts = num(P.ts, 5, 60, 20), _pv);
  const hop = () => { let s = 0; for (let q = 0; q < pn; q++) s += PM[(ph0 + q) & 63]; return s; };
  function push(m, Tt, c) { if (!(m > 0)) return; if (pn > 0) { const l = (ph0 + pn - 1) & 63; if ((Math.abs(PT[l] - Tt) < 0.3 && Math.abs(PC[l] - c) < 0.02) || pn >= 64) { PT[l] = (PT[l] * PM[l] + Tt * m) / (PM[l] + m); PC[l] = (PC[l] * PM[l] + c * m) / (PM[l] + m); PM[l] += m; return; } }
    const l = (ph0 + pn) & 63; PM[l] = m; PT[l] = Tt; PC[l] = c; pn++; }
  function take(m) { let got = 0, sT = 0, sC = 0; while (m > 1e-9 && pn > 0) { const l = ph0 & 63, d = Math.min(m, PM[l]); PM[l] -= d; m -= d; got += d; sT += PT[l] * d; sC += PC[l] * d; if (PM[l] <= 1e-9) { ph0 = (ph0 + 1) & 63; pn--; } }
    _tT = got > 0 ? sT / got : TC; _tC = got > 0 ? sC / got : 0; return got; }
  const _tc = [0, 0], truckT = (p) => { _tc[0] = p.Tm - (p.Tm - p.Ta) * 0.03 * p.th / 30; _tc[1] = (p.Tm - p.Ta) * 0.25 * (1 - Math.exp(-p.th / 25)); return _tc; };
  function truckTick(p, sdt) {
    if (!tr) return;
    if (tr.ph === 0) { if (tS >= nextK * p.ti * 60) { tr.k = nextK; nextK++; tr.ph = 1; tr.a = 0; tr.m = PV.trM; } }
    else if (tr.ph === 1) { tr.a += sdt / 20; if (tr.a >= 1) { tr.a = 1; tr.ph = 2; } }
    else if (tr.ph === 2) { const room = (p.mtv ? PV.cap + 25 : PV.cap) - hop(), dm = Math.min(PV.dis * sdt / 60, tr.m, Math.max(0, room)); if (dm > 0) {
        const tt0 = truckT(p), core = tt0[0], dTc = tt0[1], done = PV.trM - tr.m;
        if (p.mtv) push(dm, core - 0.1 * dTc, 0); else if (p.wing) { if (done >= PV.trM * 0.8) push(dm, core - dTc, 1); else push(dm, core, 0); } else push(dm, core - 0.2 * dTc, 0.2);
        tr.m -= dm; }
      if (tr.m <= 1e-6) { tr.ph = 3; tr.a = 0; if (p.wing && !p.mtv) wingT = 1; } }
    else if (tr.ph === 3) { tr.a += sdt / 15; if (tr.a >= 1) tr.ph = 0; }
  }
  function layAt(k, p) {
    const x = k * PV.ds; tA[k] = Math.max(0.003, S - yb(x)); SA[k] = S; const n = PV.ftmp * 60 / (p.v * 100);
    TL[k] = TC + 1.5 * (hsh(k, 7) - 0.5); EL[k] = 3 + 0.5 * CC * truckT(p)[1] + 1.2 * hsh(k, 3); tLd[k] = tS; DP[k] = (78 + 10 * (1 - Math.exp(-n / 2.5))) * (1 - 0.002 * Math.max(0, 140 - TC));
    STp[k] = 0; secGeom(k);
    const cv = P.cv || "th"; if (cv === "th") { X.plot(0, +x.toFixed(1), +(tA[k] * 1000).toFixed(1)); X.plot(1, +x.toFixed(1), +(tA[k] * 1000 * DP[k] / 93).toFixed(1)); } else if (cv === "tm") { X.plot(0, +x.toFixed(1), +TL[k].toFixed(1)); X.plot(1, +x.toFixed(1), +(TL[k] - EL[k]).toFixed(1)); }
  }
  function secGeom(k) { const x = wx(k * PV.ds), yB = wy(yb(k * PV.ds)), yT = wy(yb(k * PV.ds) + tA[k]);
    for (let j = 0; j < VPS; j++) { const v = (k * VPS + j) * 3, top = j < NW, z = top ? (-hw + j * PV.w / (NW - 1)) * K : (j === NW ? -hw : hw) * K; mpos[v] = x; mpos[v + 1] = top ? yT : yB - 0.004; mpos[v + 2] = z; mnor[v] = 0; mnor[v + 1] = top ? 1 : 0; mnor[v + 2] = top ? 0 : Math.sign(z); }
    mgeo.attributes.position.needsUpdate = true; mgeo.attributes.normal.needsUpdate = true; mgeo.setDrawRange(0, Math.max(0, Math.max(nL, k + 1) - 1) * 60); }
  const _rgb = [0, 0, 0];
  function paint() { const p = prm(), mk = P.mp === "t" ? "t" : "T";
    for (let k = 0; k < nL; k++) { const tau = 60 * 24 * Math.pow(Math.max(0.02, tA[k]) / 0.05, 1.6), Tk = p.Ta + (TL[k] - p.Ta) * Math.exp(-Math.max(0, tS - tLd[k]) / tau);
      for (let j = 0; j < VPS; j++) { const zz = j < NW ? Math.abs(-1 + 2 * j / (NW - 1)) : 1, v = (k * VPS + j) * 3;
        if (mk === "t") palAt(PAL_TH, (tA[k] - p.tt / 1000) * 1000, _rgb); else palAt(PAL_T, Tk - EL[k] * zz * zz * Math.exp(-Math.max(0, tS - tLd[k]) / tau), _rgb);
        const f = j < NW ? 1 : 0.6; mcol[v] = (_rgb[0] * f) ** 2.2; mcol[v + 1] = (_rgb[1] * f) ** 2.2; mcol[v + 2] = (_rgb[2] * f) ** 2.2; } }
    mgeo.attributes.color.needsUpdate = true; }
  /* ---- нэг дэд алхам ---- */
  function ytrack(x) { let s = 0; for (let q = 0; q < 7; q++) s += yb(x + PV.L + (q - 3) * 0.5); return s / 7; }
  function yref(x) { let s = 0; for (let q = -9; q <= 9; q++) s += yb(x + q * 0.5); return s / 19; }
  let ytpA = 0.05;
  function towPt(p, e) { return clamp(p.ytp / 1000 + (p.gc ? 3 * e + Ii : 0), 0, 0.15); }
  function sub(p, sdt) {
    const ms = PV.rhoL * PV.w * PV.lc; let vm = mv ? p.v : 0; const dx = vm / 60 * sdt;
    qu = vm * PV.w * Math.max(0.003, S - yb(xs)) * PV.rhoL;                 // т/мин
    qf = p.aug === "a" ? clamp(qu + (p.head / 1000 - hC) * ms / 10 * 60, 0, 4) : p.feed; const want = qf * sdt / 60, got = take(want);
    if (got > 0) { const mh = ms * hC; TC = (TC * mh + _tT * got) / (mh + got); CC = (CC * mh + _tC * got) / (mh + got); hC += got / ms; }
    hC = Math.max(0.03, hC - qu * sdt / 60 / ms); if (hC > 0.5) { if (!ovf) X.note("Хольц шнекийн дээгүүр халив (түвшин > 500 мм) — тэжээлийг бууруулна уу", true); ovf++; hC = 0.5; }
    TC -= (TC - p.Ta) * (1 - Math.exp(-sdt / ((mv ? 60 : 15) * 60)));
    if (mv && dx > 0) { const e = yref(xs) + p.tt / 1000 - S; if (p.gc) Ii = clamp(Ii + 0.6 * e * dx, -0.05, 0.05); ytpA = towPt(p, e);
      S += (p.aset * D2R + (ytrack(xs) + ytpA - S) / PV.L - pAeq(p.v, TC, hC) * D2R) * dx; xs += dx;
      while (nL < NS && nL * PV.ds <= xs) { layAt(nL, p); nL++; } }
  }
  function beginStop(r) { mv = false; stT = 0; S0 = S; why = r; nStop++; X.row([`Зогсолт ${nStop}`, `x = ${nf(xs, 1)} м`, r, `бункер ${nf(hop(), 1)} т`, "хавтан суух, хольц хөрнө"]); }
  function endStop() { mv = true; if (xs <= 0) { stT = 0; X.row(["Эхэлсэн", "x = 0 м", `бункер ${nf(hop(), 1)} т`, `камерын T ${nf(TC, 0)} °C`, "хавтанг халаасан"]); return; } stSum += stT; if (nL > 0) STp[nL - 1] = stT; X.row([`Хөдөлсөн`, `x = ${nf(xs, 1)} м`, `зогсолт ${nf(stT, 0)} с`, `суулт ${nf((S0 - S) * 1000, 1)} мм`, `камерын T ${nf(TC, 0)} °C`]); }
  function finish() { run = 0; mv = false; X.row(["Дууссан", `${nf(PV.LC, 1)} м`, `зогсолт ${nStop}`, `нийт ${nf(stSum / 60, 1)} мин`, `хугацаа ${nf(tS / 60, 1)} мин`]); if (!nStop) X.step(3); }
  /* ---- дүрслэл ---- */
  function pose() {
    const p = prm(), xt = xs + PV.L, yT = ytrack(xs);
    tG.position.set(wx(xt), wy(yT), 0); sG.position.set(wx(xs), wy(S), 0); sG.rotation.z = Math.atan2(wy(yT + ytpA) - wy(S), PV.L * K) * 0.25;
    for (const [q, a] of arms.entries()) { const ax = wx(xs) + 0.45 * K, ay = wy(S) + 0.3 * K, bx = wx(xt), by = wy(yT + ytpA) + 0.3 * K, z = (q ? 1 : -1) * (hw + 0.15) * K; a.position.set((ax + bx) / 2, (ay + by) / 2, z); a.rotation.z = Math.atan2(by - ay, bx - ax); a.scale.x = Math.hypot(bx - ax, by - ay); }
    hopL.scale.y = Math.max(0.01, Math.min(1, hop() / PV.cap) * 0.75); hopL.position.y = 0.66 + hopL.scale.y / 2;
    headM.scale.y = hC; headM.position.y = hC / 2;
    for (const w of wings) w.g.rotation.x = -w.sd * wingA * 1.0;
    const W = PV.Ws, Fh = pFh(hC), N = pNr(hC); arW.set(W * 0.06); arN.set(N * 0.06); arF.set(Fh * 0.06); arT.set((Fh + PV.mu * N) * 0.06);
    if (tr && tr.ph) { const dock = xt + 4.3 + 3.25; let x = dock; if (tr.ph === 1) x = dock + (1 - tr.a) * 9; else if (tr.ph === 3) x = dock + tr.a * 12; trk.g.visible = wx(x) < 8.6; trk.g.position.set(wx(x), wy(ytrack(x - PV.L)), 0);
      trk.tip(tr.ph === 2 ? 0.75 : tr.ph === 3 ? 0.75 * (1 - tr.a) : 0); trk.setLoad(tr.m / PV.trM); } else trk.g.visible = false;
  }
  let bdKey = "";
  function drawBoard() {
    const p = prm(), key = `${nL}|${mv}|${(hC * 200) | 0}|${(hop() * 4) | 0}|${(S * 1e4) | 0}|${(tS / 5) | 0}|${JSON.stringify(p)}|${run}`; if (key === bdKey) return; bdKey = key;
    const Fh = pFh(hC), N = pNr(hC), aeq = pAeq(p.v, TC, hC), tss = ytrack(xs) + ytpA - yb(xs) + PV.L * (p.aset - aeq) * D2R, H = hop();
    bd.scr.set((c, Wd, Hd) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, Wd, Hd); c.fillStyle = "#0f172a"; c.fillRect(0, 0, Wd, 60);
      txt(c, "Хөвөгч хавтан: хүчний тэнцвэр ба нийлүүлэлт", 18, 31, { f: FN(34, 800), c: "#f8fafc", mw: Wd - 36 });
      // схем: хавтан, чирэх гар, хүч (зүүн 470 px; шошго бүр өөрийн байрлалтай — давхцахгүй)
      const ox = 110, oy = 320; c.fillStyle = "#1c1917"; c.fillRect(ox - 40, oy, 160, 18); c.fillStyle = "#94a3b8"; c.fillRect(ox, oy - 26, 80, 26);
      c.strokeStyle = "#e3a21a"; c.lineWidth = 8; c.beginPath(); c.moveTo(ox + 60, oy - 40); c.lineTo(ox + 340, oy - 70); c.stroke(); c.fillStyle = "#0f172a"; c.beginPath(); c.arc(ox + 340, oy - 70, 10, 0, TAU); c.fill();
      txt(c, "L = 3 м", ox + 270, oy - 94, { f: FN(26, 700), c: "#92400e", a: "center" }); c.fillStyle = "#3f3a36"; c.beginPath(); c.moveTo(ox + 85, oy + 18); c.lineTo(ox + 85, oy - 20 - hC * 150); c.lineTo(ox + 165, oy + 18); c.fill();
      const arr = (x0, y0, dx, dy, col, s2, lx, ly, a) => { c.strokeStyle = c.fillStyle = col; c.lineWidth = 6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx, y0 + dy); c.stroke(); const an = Math.atan2(dy, dx); c.beginPath(); c.moveTo(x0 + dx, y0 + dy); c.lineTo(x0 + dx - 16 * Math.cos(an - 0.4), y0 + dy - 16 * Math.sin(an - 0.4)); c.lineTo(x0 + dx - 16 * Math.cos(an + 0.4), y0 + dy - 16 * Math.sin(an + 0.4)); c.fill(); txt(c, s2, lx, ly, { f: FN(26, 800), c: col, a, mw: 150 }); };
      arr(ox + 40, oy - 60, 0, 2 + W2(PV.Ws), "#dc2626", `W ${nf(PV.Ws, 1)}`, ox + 30, oy - 80, "center");
      arr(ox + 30, oy + 60, 0, -W2(N), "#16a34a", `N ${nf(N, 1)}`, ox + 30, oy + 84, "center");
      arr(ox + 150, oy - 5, -W2(Fh) - 10, 0, "#ea580c", `F_h ${nf(Fh, 1)}`, ox + 172, oy - 14, "left");
      arr(ox + 200, oy - 130, W2(Fh + PV.mu * N), 0, "#2563eb", `F_чир ${nf(Fh + PV.mu * N, 1)}`, ox + 200, oy - 156, "left");
      txt(c, "Хүч, кН", 20, 88, { f: FN(26, 700), c: "#64748b" });
      const x0 = 488; let y = 92; const ln = (s2, o) => { txt(c, s2, x0, y, Object.assign({ f: FN(30, 700) }, o, { mw: Wd - x0 - 14 })); y += 40; };
      ln(`α_тох ${nf(p.aset, 2)}° · α_eq ${nf(aeq, 3)}°`, { f: FN(30, 800) }); ln(`Чирэх цэг ${nf(ytpA * 1000, 1)} мм${p.gc ? " (цана 9 м)" : ""}`);
      ln(`t_ss ≈ ${nf(tss * 1000, 1)} мм`, { f: FN(30, 800), c: "#1e3a8a" }); ln(`Зузаан ${nf((S - yb(xs)) * 1000, 1)} мм (зорилт ${p.tt})`, { c: "#92400e" });
      ln(`Шнекийн түвшин ${nf(hC * 1000, 0)} мм${p.aug === "a" ? ` → ${p.head}` : " (гар)"}`); ln(`Тэжээл ${nf(qf, 2)} / хэрэглээ ${nf(qu, 2)} т/мин`);
      ln(`Бункер ${nf(H, 1)} т${p.mtv ? " (+MTV)" : ""} · ${nf(TC, 0)} °C`, { c: H < 1 ? "#dc2626" : "#0f172a" });
      ln(`v_opt = Q/(w·t·ρ) = ${nf(PV.trM / p.ti / (PV.w * p.tt / 1000 * PV.rhoL), 2)} м/мин`, { c: "#0f766e" });
      ln(`${run ? (mv ? "Дэвсэж байна" : `Зогссон: ${why} ${nf(stT, 0)} с`) : nL ? "Дууссан / зогссон" : "Бэлэн"} · x ${nf(xs, 1)} м · зогсолт ${nStop}`, { c: mv ? "#15803d" : "#b45309" });
      txt(c, "F_h ↑ → хавтан өгсөнө; хурд ↑ → доошилно; хольц хүйтэн → өгсөнө", 18, Hd - 24, { f: FN(26, 600), c: "#475569", mw: Wd - 36 });
    });
  }
  const W2 = (f) => clamp(f * 4.2, 8, 150);
  function setChart() {
    const cv = P.cv || "th", p = prm(); X.plotClear();
    if (cv === "tm") { X.chartCfg({ x: "x, м", y: "Дэвсэх үеийн T, °C", type: "line", xr: [0, PV.LC], yr: null, series: [{ n: "Тэнхлэг", c: "#ea580c" }, { n: "Ирмэг", c: "#7c3aed" }], lines: [] });
      const a = [], b = []; for (let k = 0; k < nL; k++) { a.push([+(k * PV.ds).toFixed(1), +TL[k].toFixed(1)]); b.push([+(k * PV.ds).toFixed(1), +(TL[k] - EL[k]).toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (cv === "hp") { X.chartCfg({ x: "t, мин", y: "Бункер т / түвшин см", type: "line", xr: null, yr: null, series: [{ n: "Бункер, т", c: "#2563eb" }, { n: "Шнекийн өмнөх түвшин, см", c: "#92400e" }], lines: [] });
      const a = [], b = []; for (let q = 0; q < nRec; q++) { a.push([+REC[q * 3].toFixed(2), +REC[q * 3 + 1].toFixed(2)]); b.push([+REC[q * 3].toFixed(2), +REC[q * 3 + 2].toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else { X.chartCfg({ x: "x, м", y: "Зузаан, мм", type: "line", xr: [0, PV.LC], yr: null, series: [{ n: "Сул (хавтангийн ард)", c: "#92400e" }, { n: "Нягтруулсны дараа", c: "#2563eb" }], lines: [{ y: p.tt, n: "зорилт", c: "#dc2626" }] });
      const a = [], b = []; for (let k = 0; k < nL; k++) { a.push([+(k * PV.ds).toFixed(1), +(tA[k] * 1000).toFixed(1)]); b.push([+(k * PV.ds).toFixed(1), +(tA[k] * 1000 * DP[k] / 93).toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b); }
  }
  // 3 м шугам: эцсийн гадарга F = y_b + t·D_pre/93 (ялгаатай суулт)
  function edgeGap() { let g = 0; const n = Math.round(3 / PV.ds); for (let s = 2; s + n < nL; s += 2) { const pts = []; for (let q = 0; q <= n; q++) { const k = s + q; pts.push([q * PV.ds, yb(k * PV.ds) + tA[k] * DP[k] / 93]); }
      const hull = []; for (const p2 of pts) { while (hull.length >= 2) { const a = hull[hull.length - 2], b = hull[hull.length - 1]; if ((b[0] - a[0]) * (p2[1] - a[1]) - (b[1] - a[1]) * (p2[0] - a[0]) >= 0) hull.pop(); else break; } hull.push(p2); }
      let h = 0; for (const p2 of pts) { let yl = p2[1]; for (let q = 0; q < hull.length - 1; q++) if (p2[0] >= hull[q][0] && p2[0] <= hull[q + 1][0]) { const a = hull[q], b = hull[q + 1]; yl = b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * (p2[0] - a[0]) / (b[0] - a[0]); break; } h = Math.max(h, yl - p2[1]); } g = Math.max(g, h); }
    return g * 1000; }
  function irStats() { const k0 = Math.min(nL, 10); let mx = -1e9, mn = 1e9; for (let k = k0; k < nL; k++) { mx = Math.max(mx, TL[k]); mn = Math.min(mn, TL[k] - EL[k]); } return nL > k0 ? mx - mn : NaN; }
  const dCls = (d) => (!Number.isFinite(d) ? "—" : d < 14 ? "жигд" : d < 28 ? "дунд сегрегаци" : "хүчтэй сегрегаци");
  function checks() {
    const p = prm(); if (nL < 20) { X.result("Хамгийн багадаа 4 м дэвссэний дараа дүгнэнэ."); return; }
    let s = 0, s2 = 0, sc = 0, sd2 = 0; const k0 = 5; for (let k = k0; k < nL; k++) { const t = tA[k] * 1000; s += t; s2 += t * t; sc += t * DP[k] / 93; sd2 += DP[k]; } const n = nL - k0, mt = s / n, sdv = Math.sqrt(Math.max(0, s2 / n - mt * mt)), gap = edgeGap(), dT = irStats();
    const okT = Math.abs(mt - p.tt) <= 3, okG = gap <= 4, okS = Number.isFinite(dT) && dT < 14;
    let h = `<b>Зузаан (сул):</b> дундаж <b>${nf(mt, 1)} мм</b> (зорилт ${p.tt} ± 3 мм ${okT ? "✓" : "✗"}), σ = ${nf(sdv, 1)} мм; нягтруулсны дараа ≈ ${nf(sc / n, 1)} мм (урьдчилсан нягт ${nf(sd2 / n, 1)} % → 93 %).<br>`;
    h += `<b>Тэгш байдал:</b> 3 м шугамын хамгийн их завсар <b>${nf(gap, 1)} мм</b> (≤ 4 мм ${okG ? "✓" : "✗"}). Зогсолт ${nStop} (нийт ${nf(stSum / 60, 1)} мин) — зогсолт бүр хавтанг суулгаж, хольцыг хөргөнө.<br>`;
    h += `<b>Температур (IR):</b> ΔT = ${nf(dT, 1)} °C → <b>${dCls(dT)}</b> (< 14 °C жигд, 14–28 дунд, > 28 хүчтэй) ${okS ? "✓" : "✗"}. ${p.wing && !p.mtv ? "Самосвал бүрийн дараа далавч эвхэхэд хүйтэн царцдас нэг дор орж ирдэг." : ""}<br>`;
    h += `<b>Нийлүүлэлт:</b> v_opt = ${nf(PV.trM / p.ti / (PV.w * p.tt / 1000 * PV.rhoL), 2)} м/мин (сонгосон ${p.v} м/мин).`;
    X.result(h); if (okT && okG && okS && !nStop) X.step(5);
  }
  function resetRun() { const p = prm(); nL = 0; run = 0; halt = false; mv = false; xs = 0; S = yb(0) + p.ytp / 1000 + PV.L * (p.aset - pAeq(p.v, 150, 0.3)) * D2R; Ii = 0; hC = 0.3; TC = truckT(p)[0] - 0.2 * truckT(p)[1]; CC = 0.2; tS = 0; stT = 0; S0 = S; nStop = 0; stSum = 0; why = "";
    ph0 = 0; pn = 0; push(1, TC, 0.2); tr = { ph: 1, k: 0, m: PV.trM, a: 0.5 }; nextK = 1; nRec = 0; recT = 0; wingA = 0; wingT = 0; ovf = 0; last5 = 0; ytpA = p.ytp / 1000; qf = 0; qu = 0; mgeo.setDrawRange(0, 0); }
  const I = {
    title: "Асфальт дэвсэгч: хөвөгч хавтангийн хүчний тэнцвэр, чирэх цэг → зузааны 1-р эрэмбийн хариу, нийлүүлэлт, температурын сегрегаци",
    goal: "Асфальт дэвсэгчийн <b>хөвөгч хавтангийн</b> хүчний тэнцвэрээс (жин, хольцын урвал, шнекийн өмнөх хольцын хэвтээ хүч, чирэх хүч) тэнцвэрийн довтлох өнцгийг тодорхойлж, <b>чирэх цэгийн өндөр, хавтангийн өнцөг, хурд, түвшин</b> өөрчлөгдөхөд зузаан <b>чирэх гарын ~5 уртад</b> тогтворжихыг харах; самосвалын нийлүүлэлтийг хурдтай уялдуулж <b>зогсолтгүй</b> дэвсэх, IR сканнераар <b>температурын сегрегаци</b>-г үнэлэх.",
    kit: ["Асфальт дэвсэгч (1:20 загвар): 12 т бункер, дамжуулагч, хоёр шнек, хөвөгч хавтан 3.5 м, тампер", "Чирэх гарын цилиндр (tow point), хавтангийн өнцгийн бариул", "Шнекийн өмнөх түвшний мэдрэгч (авто / гар)", "Тэгшилгээний автомат: 9 м дундчилах цана (сонголт)", "Самосвал 8 т (интервал тохируулна), хольц дамжуулагч машин MTV (сонголт)", "IR сканнер (термо профайл), 3 м шугам, зузаан хэмжих щуп"],
    theory: "<p><b>Хөвөгч хавтан:</b> хавтан чирэх гараар (L ≈ 3 м) тракторт нугасаар холбогдож, хольц дээр «хөвнө». Хавтангийн өнцөг α = α<sub>тох</sub> + (Y<sub>чир</sub> − S)/L. Хавтан тэнцвэрийн өнцгөөс их өнцөгтэй бол өгсөж, бага бол доошилно: <b>dS/dx = α − α<sub>eq</sub></b> → 1-р эрэмбийн хариу, тогтмол урт L: t(x) = t<sub>ss</sub> + (t₀ − t<sub>ss</sub>)e<sup>−x/L</sup> — 5L ≈ 15 м-т 99 %.</p>" +
      "<p><b>Тогтвортой зузаан:</b> t<sub>ss</sub> = Y<sub>чир</sub> + L(α<sub>тох</sub> − α<sub>eq</sub>). <b>Хүчний тэнцвэр:</b> W<sub>s</sub> = N + e·F<sub>h</sub>/L; F<sub>h</sub> = ½γh²wK<sub>h</sub> — шнекийн өмнөх хольцын даралт (h — түвшин); α<sub>eq</sub> = α<sub>ref</sub>·(N/N<sub>ref</sub>)·(v/v<sub>ref</sub>)<sup>0.3</sup>·(η<sub>ref</sub>/η)<sup>0.3</sup>. Иймд түвшин ↑ → хавтан өгсөнө, хурд ↑ → доошилно, хүйтэн (зуурамтгай) хольц → өгсөнө. Чирэх хүч F<sub>чир</sub> ≈ F<sub>h</sub> + μN.</p>" +
      "<p><b>Тэгшилгээ:</b> трактор суурийн тэгш бус байдлыг чирэх цэгээр дамжуулна, хавтан L-ээс богино долгионыг шүүнэ (давхарга хотгорыг дүүргэнэ). Зогсолтод хавтан халуун хольцонд s = s<sub>max</sub>(1 − e<sup>−t/τ</sup>) суух, шнекийн камерын хольц хөрөх тул хотгор ба хүйтэн зурвас үүснэ. <b>Нийлүүлэлт:</b> v<sub>opt</sub> = Q<sub>нийл</sub>/(w·t·ρ).</p>" +
      "<p><b>Урьдчилсан нягт</b> (тампер, 25 Гц): D<sub>pre</sub> ≈ 78 + 10(1 − e<sup>−n/2.5</sup>) %, n — см тутмын цохилт; нягтруулсны дараах зузаан t·D<sub>pre</sub>/93. <b>Температурын сегрегаци</b> (IR термо профайл, сургалтын ангилал): ΔT < 14 °C жигд, 14–28 °C дунд, > 28 °C хүчтэй. Хүлцэл (сургалтын утга): зузаан ±3 мм, 3 м шугам ≤ 4 мм.</p>",
    safety: "Дэвсэгчийн бункерийн далавч, дамжуулагч, шнекийн бүсэд ажиллаж байхад гар, хөл бүү оруул; самосвалыг дэвсэгч рүү дохиогчийн дохиогоор ухраана, хооронд хүн бүү зогс. Халуун хольц (150 °C+) ба хавтангийн халаагуур — түлэгдэл; битумын утаанаас хамгаалах амьсгалын хэрэгсэл, тод өнгийн хувцас; хөдөлгөөнт замд хашлага, дохиочин.",
    steps: ["Чирэх цэгийн өндөр, хавтангийн өнцгөөр тогтвортой зузааныг тооцоолно", "Дэвсэж эхлээд зузааны 1-р эрэмбийн хариуг (≈ 5·L) ажиглана", "Шнекийн өмнөх түвшин, хурдыг өөрчилж хүчний тэнцвэрийн нөлөөг харна", "Самосвалын нийлүүлэлтийг хурдтай уялдуулж зогсолтгүй дэвсэнэ", "IR сканнераар температурын сегрегацийг хэмжинэ", "Зузаан, тэгш байдал, ΔT-г дүгнэнэ"],
    params: [
      { k: "ytp", n: "Чирэх цэгийн өндөр", u: "мм", min: 20, max: 100, step: 1, v: 50 },
      { k: "aset", n: "Хавтангийн өнцөг α", u: "°", min: 0, max: 1, step: 0.05, v: 0.5 },
      { k: "v", n: "Дэвсэх хурд", u: "м/мин", min: 2, max: 10, step: 0.5, v: 4 },
      { k: "aug", n: "Шнекийн түвшин", opts: [["a", "Автомат мэдрэгч"], ["m", "Гар (тогтмол тэжээл)"]], v: "a" },
      { k: "head", n: "Түвшний зорилт", u: "мм", min: 150, max: 450, step: 10, v: 300 },
      { k: "feed", n: "Гар тэжээл", u: "т/мин", min: 0.5, max: 4, step: 0.1, v: 1.5 },
      { k: "gc", n: "Тэгшилгээ: 9 м цана (авто)", bool: true, v: false },
      { k: "tt", n: "Зорилтот зузаан (сул)", u: "мм", min: 30, max: 100, step: 1, v: 50 },
      { k: "Tm", n: "Хольцын T (үйлдвэр)", u: "°C", min: 140, max: 175, step: 1, v: 160 },
      { k: "th", n: "Тээврийн хугацаа", u: "мин", min: 5, max: 60, step: 1, v: 30 },
      { k: "ti", n: "Самосвалын интервал", u: "мин", min: 3, max: 15, step: 0.5, v: 10 },
      { k: "wing", n: "Далавч эвхэх (самосвал бүрт)", bool: true, v: true },
      { k: "mtv", n: "Хольц дамжуулагч (MTV)", bool: true, v: false },
      { k: "Ta", n: "Агаарын T", u: "°C", min: -5, max: 35, step: 1, v: 10 },
      { k: "ts", n: "Хугацааны масштаб", u: "×", min: 5, max: 60, step: 1, v: 20 },
      { k: "mp", n: "Давхаргын зураглал", opts: [["T", "IR температур"], ["t", "Зузаан"]], v: "T" },
      { k: "cv", n: "График", opts: [["th", "Зузаан – x"], ["tm", "Дэвсэх T – x"], ["hp", "Бункер, түвшин – t"]], v: "th" },
    ],
    actions: [{ k: "go", n: "Дэвсэх / үргэлжлүүлэх", pri: true, icon: "play" }, { k: "halt", n: "Зогсоох", icon: "stop" }, { k: "ir", n: "IR профайл хэмжих", icon: "eye" }, { k: "new", n: "Шинэ зурвас", icon: "reset" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "x, м", y: "Зузаан, мм", type: "line", series: [{ n: "Сул" }, { n: "Нягтруулсны дараа" }] },
    cols: ["Үйл явдал", "Байрлал", "Утга", "Нэмэлт", "Тайлбар"],
    get view() { return fitV(X, [0.3, 10.0, 15.5], [0.3, 2.3, -0.6], 1.45, 0.85); },
    reset() { seed = newSeed(); genBase(); baseGeom(); resetRun(); pose(); bdKey = ""; setChart(); X.result(null); },
    onParam(k) {
      if (k === "ytp" || k === "aset") { X.step(0); if (run && mv) X.note(`Хавтангийн шинэ тэнцвэр: зузаан ≈ 5·L = ${nf(5 * PV.L, 0)} м-т тогтворжино`); }
      if ((k === "v" || k === "head" || k === "aug" || k === "feed") && run) X.step(2);
      if (k === "cv") setChart(); if (k === "mp" || k === "Ta") paint(); if (k === "tt" && (P.cv || "th") === "th") setChart(); bdKey = ""; if (!run) pose();
    },
    onAction(k) {
      if (k === "go") { if (nL >= NS || xs >= PV.LC) { X.note("Зурвас дууссан — «Шинэ зурвас» дарна уу"); return; } if (!run) { run = 1; if (!nL) X.step(1); } halt = false; }
      else if (k === "halt") { if (run && mv) { halt = true; beginStop("гараар зогсоосон"); } else if (run) halt = true; }
      else if (k === "ir") { if (nL < 10) { X.note("IR профайлд хамгийн багадаа 2 м дэвссэн байх ёстой"); return; } const seg = Math.round(5 / PV.ds);
        for (let a = 0; a < nL; a += seg) { const b = Math.min(nL, a + seg); let mx = -1e9, mn = 1e9; for (let q = a; q < b; q++) { mx = Math.max(mx, TL[q]); mn = Math.min(mn, TL[q] - EL[q]); } X.row([`IR ${nf(a * PV.ds, 0)}–${nf(b * PV.ds, 0)} м`, `T_max ${nf(mx, 0)} °C`, `T_min ${nf(mn, 0)} °C`, `ΔT ${nf(mx - mn, 1)} °C`, dCls(mx - mn)]); }
        X.step(4); }
      else if (k === "new") { resetRun(); pose(); setChart(); bdKey = ""; X.result(null); }
      else if (k === "chk") checks();
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05); if (!(st > 0)) return; const p = prm();
      if (run) {
        const sdt = st * p.ts; tS += sdt; truckTick(p, sdt);
        const H = hop(), want = !halt && (mv ? H > 0.05 || hC > 0.12 : H >= 2 || (H > 0.05 && tr && tr.ph === 0 && hC > 0.2));
        if (mv && !want) beginStop(halt ? "гараар" : "бункер хоосон"); else if (!mv && want) endStop();
        const n = Math.max(1, Math.ceil((mv ? p.v / 60 * sdt : 0) / 0.02)); for (let q = 0; q < n; q++) sub(p, sdt / n);
        if (!mv) { stT += sdt; S = S0 - PV.smax * (TC / 150) ** 2 * (1 - Math.exp(-stT / PV.taus)); }
        recT += sdt; if (recT >= 6 && nRec < 400) { recT = 0; REC[nRec * 3] = tS / 60; REC[nRec * 3 + 1] = hop(); REC[nRec * 3 + 2] = hC * 100; nRec++; if (P.cv === "hp") { X.plot(0, +(tS / 60).toFixed(2), +hop().toFixed(2)); X.plot(1, +(tS / 60).toFixed(2), +(hC * 100).toFixed(1)); } }
        const s5 = Math.floor(xs / 5); if (s5 > last5 && nL > 2) { last5 = s5; const a = Math.max(0, nL - 25); let sm = 0; for (let q = a; q < nL; q++) sm += tA[q]; X.row([`Хэсэг ${s5 * 5 - 5}–${s5 * 5} м`, `t̄ ${nf(sm / (nL - a) * 1000, 1)} мм`, `T ${nf(TL[nL - 1], 0)} °C`, `D_pre ${nf(DP[nL - 1], 1)} %`, `чирэх цэг ${nf(ytpA * 1000, 1)} мм`]); }
        if (xs >= PV.LC) finish();
        if (wingT > 0) { wingT -= sdt / 8; wingA = Math.sin(Math.PI * clamp(1 - wingT, 0, 1)); if (wingT <= 0) { wingT = 0; wingA = 0; } }
        augG.rotation.z += st * (qf > 0.05 ? 9 : 0); pose();
      }
      if (I._c(st)) paint();
      if (I._g(st)) drawBoard();
    },
    _g: gate(4), _c: gate(2),
    read() { const p = prm(), aeq = pAeq(p.v, TC, hC); return [["Зузаан (хавтангийн ард)", nf((S - yb(xs)) * 1000, 1), "мм"], ["Тогтвортой t_ss", nf((ytrack(xs) + ytpA - yb(xs) + PV.L * (p.aset - aeq) * D2R) * 1000, 1), "мм"], ["α_eq", nf(aeq, 3), "°"],
      ["F_h / N", `${nf(pFh(hC), 1)} / ${nf(pNr(hC), 1)}`, "кН"], ["Шнекийн өмнөх түвшин", nf(hC * 1000, 0), "мм"], ["Бункер", nf(hop(), 1), "т"], ["Урьдчилсан нягт D_pre", nL ? nf(DP[nL - 1], 1) : "—", "%"], ["Зогсолт / нийт", `${nStop} / ${nf(stSum / 60, 1)} мин`]]; },
    busy: () => run !== 0 && !halt,
    snap: () => ({ seed, run, halt, mv, xs: +xs.toFixed(4), S: +S.toFixed(6), Ii: +Ii.toFixed(6), hC: +hC.toFixed(4), TC: +TC.toFixed(2), CC: +CC.toFixed(3), tS: +tS.toFixed(1), stT: +stT.toFixed(1), S0: +S0.toFixed(6), nStop, stSum: +stSum.toFixed(1), why, nextK, ytpA: +ytpA.toFixed(5), last5,
      hop: Array.from({ length: pn }, (_, q) => { const l = (ph0 + q) & 63; return [+PM[l].toFixed(3), +PT[l].toFixed(1), +PC[l].toFixed(2)]; }), tr: tr ? { ph: tr.ph, k: tr.k, m: +tr.m.toFixed(3), a: +tr.a.toFixed(3) } : null,
      n: nL, t: Array.from(tA.subarray(0, nL), (v) => Math.round(v * 1e5)), Tl: Array.from(TL.subarray(0, nL), (v) => Math.round(v * 10)), El: Array.from(EL.subarray(0, nL), (v) => Math.round(v * 10)), tl: Array.from(tLd.subarray(0, nL), (v) => Math.round(v)), d: Array.from(DP.subarray(0, nL), (v) => Math.round(v * 10)), sp: Array.from(STp.subarray(0, nL), (v) => Math.round(v)),
      rec: Array.from(REC.subarray(0, nRec * 3), (v) => +v.toFixed(2)) }),
    load(o) {
      if (!o || typeof o !== "object") return; const sd = (o.seed >>> 0) || seed; if (sd !== seed) { seed = sd; genBase(); baseGeom(); }
      run = o.run ? 1 : 0; halt = !!o.halt; mv = !!o.mv && run === 1; xs = num(o.xs, 0, PV.LC + 1, 0); S = num(o.S, -0.2, 0.3, 0.05); Ii = num(o.Ii, -0.05, 0.05, 0); hC = num(o.hC, 0.03, 0.5, 0.3); TC = num(o.TC, -10, 200, 150); CC = num(o.CC, 0, 1, 0);
      tS = num(o.tS, 0, 1e6, 0); stT = num(o.stT, 0, 1e6, 0); S0 = num(o.S0, -0.2, 0.3, S); nStop = num(o.nStop, 0, 1e4, 0) | 0; stSum = num(o.stSum, 0, 1e7, 0); why = typeof o.why === "string" ? o.why.slice(0, 40) : ""; nextK = num(o.nextK, 1, 1e4, 1) | 0; ytpA = num(o.ytpA, 0, 0.15, 0.05); last5 = num(o.last5, 0, 100, 0) | 0;
      ph0 = 0; pn = 0; for (const q of (Array.isArray(o.hop) ? o.hop.slice(0, 64) : [])) if (Array.isArray(q)) { const m = num(q[0], 0, 50, 0); if (m > 0 && pn < 64) { PM[pn] = m; PT[pn] = num(q[1], -10, 200, 150); PC[pn] = num(q[2], 0, 1, 0); pn++; } }
      tr = o.tr && typeof o.tr === "object" ? { ph: [0, 1, 2, 3].includes(o.tr.ph) ? o.tr.ph : 0, k: num(o.tr.k, 0, 1e4, 0) | 0, m: num(o.tr.m, 0, PV.trM, 0), a: num(o.tr.a, 0, 1, 0) } : null;
      const n = Math.round(num(o.n, 0, NS, 0)), ar = (a) => (Array.isArray(a) && a.length >= n ? a : null), A = ar(o.t), B = ar(o.Tl), C = ar(o.El), D = ar(o.tl), E = ar(o.d), F2 = ar(o.sp); nL = A ? n : 0;
      for (let k = 0; k < nL; k++) { tA[k] = num(A[k] / 1e5, 0.003, 0.3, 0.05); TL[k] = B ? num(B[k] / 10, -10, 200, 150) : 150; EL[k] = C ? num(C[k] / 10, 0, 60, 3) : 3; tLd[k] = D ? num(D[k], 0, 1e6, 0) : 0; DP[k] = E ? num(E[k] / 10, 50, 100, 85) : 85; STp[k] = F2 ? num(F2[k], 0, 1e6, 0) : 0; SA[k] = yb(k * PV.ds) + tA[k]; secGeom(k); }
      mgeo.setDrawRange(0, Math.max(0, nL - 1) * 60);
      const R = Array.isArray(o.rec) ? o.rec.slice(0, 1200) : []; nRec = Math.floor(R.length / 3); for (let q = 0; q < nRec * 3; q++) REC[q] = num(R[q], -1e3, 1e5, 0);
      paint(); pose(); bdKey = "";
    },
    dispose() { bgeo.dispose(); mgeo.dispose(); matM.dispose(); baseM.material.dispose(); },
  };
  genBase(); baseGeom(); resetRun(); pose();
  return I;
};

L.sim("cmach", (X, mode, sub) => (M[mode] || M.exc)(X, sub));
})();
