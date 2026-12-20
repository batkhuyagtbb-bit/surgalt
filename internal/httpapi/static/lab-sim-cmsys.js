/* surgalt.mn — лабораторийн хөдөлгүүр «cmsys»: зам, барилгын машины системүүд — өргөх, гидравлик, дизель, явах анги, тогтворжилт
   (их сургуулийн «Барилга, замын машин», «Машины ашиглалт, засвар» хөтөлбөрийн түвшин; ангилал roadmach, 2-р хөдөлгүүр).
   crane  — бүх замын автокран: R = L·cosθ − e, 360°-ын ачааны диаграмм = min(бүтцийн хязгаар, хөмрөлтийн хязгаар (1.25·P + 0.1·F ≤ P_хөм,
            ISO 4305 зарчим), канатын хязгаар S = Q/(m·η_m)), LMI-ийн урьдчилсан дохио 90 % ба таслалт 100 %, A2B, тулгуурын 4 урвал ба
            дэвсгэрийн даралт ↔ хөрсний даац, суулт → хазайлт, EN 13000-ын салхины таамаглал (1.2 м²/т) → v_зөвш = v_диаг·√(1.2·m/(A·c)),
            ачааны дүүжин (ω = √(g/l)), эргэлтийн трапец профиль ба ZV хэлбэржүүлэгчээр савлалтыг намдаах, LMI-г тойрохгүй байх дадал
   lshyd  — экскаваторын load-sensing гидросистем: хувьсах насос p_P = p_LS,max + Δp_LS, даралтын таслалт, дизелийн чадлын хязгаар p·Q ≤ P,
            секцийн Q = C_d·A·√(2Δp/ρ), урьдчилсан (pre) ба дараах (post, урсгал хуваах) компенсатортой хуваарилагчийн ханалтын үеийн ялгаа,
            тохируулгын ба LS-ийн алдагдал, ашигт үйлийн коэффициент, алдагдлын чадал → тосны температур (хөргөгч)
   diesel — гидронасосоор ачаалсан барилгын машины дизель: бүрэн ачааллын (lug) муруй, torque rise, регуляторын droop / изохрон,
            Виллансын шугамаар түлш, ачааллын фактор → л/ц, SAE J1349 / ISO 1585-ын лавлах нөхцлийн засвар, ISO 3046-ын зарчмаар газар дээрх
            чадлын бууралт (өндөр, T), хүйтэн асаалт: тосны зуурамтгай (SAE J300), аккумуляторын багтаамж (T), эргүүлэх хурд, шахалтын эцсийн T,
            түлшний парафинжилт, халаагч
   wear   — гинжит явах анги: 4 үеийн алхам (дотоод элэгдэл), втулкийн гадна диаметр, гинжний өндөр, булны диаметр, шүдний өндөр, элэгдэл
            % = (шинэ − хэмжсэн)/(шинэ − хязгаар), элэгдлийн хурдаар үлдэх цаг, втулк эргүүлэх / солих шийдвэр, унжилт f = √(3·l·ΔL/8),
            таталт T = w·l²/(8f), тосолгооны цилиндрээр тохируулах; тосны спектрийн шинжилгээний чиг хандлага (Fe, Cu, Si, Al, Cr, Na) → эх үүсвэр
   stab   — дугуйт ачигч ба экскаваторын тогтворжилт: 3 тулгуурт (савладаг хойд гүүр) статикаар тэнхлэгийн жингээс ХТ (x, y, h),
            тулах олон өнцөгт ба хөмрөх шугам, статик өнцөг arctan(d/h), бүрэн эргэлтийн хөмрөх ачаа ба 50 % даац (ISO 14397-1), сэрээнд
            60/80 %, экскаваторын өргөх даац (ISO 10567: 75 % хөмрөлт / 87 % гидравлик), налуу, тоормослолт ба эргэлтийн a/g нэмэгдэл
   Харьцуулж уншсан, давхардуулаагүй: mmach.hoist (бөмбөр, канатын ядаргаа), mechx.pulley (полиспастын механик давуу тал), mmach.hyd,
   mtron.hyd, fctl.prop, asys.hyd (тогтмол насос, пропорциональ хавхлага, онгоцны PTU), ice/icesys (шаталт, түлш шахалт, турбо, хөргөлт,
   тосолгоо), locop.rheo (усан реостат), mmach.maint (Вейбулл, MTBF), cmach.* (ухах хүч, үений кинематик), veh.dyn (SSF, эргэлтийн динамик).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; машиныг масштабтай диорамаар (горим бүрийн K = дм/м).
   Санамсаргүй тоо — зөвхөн seed-тэй mulberry32. Кадр бүрд геометр, материал, массив үүсгэхгүй. Машины хэмжээс, коэффициент, хязгаарын тоо —
   тодорхой үйлдвэрлэгчийн паспорт биш, «сургалтын утга» (theory-д тэмдэглэв). */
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
// өөрчилж болох (хуваалцдаггүй) материал — X.mat нь кэшлэгдсэн, хуваалцсан материал буцаадаг тул түүнийг tick-д бүү өөрчил
const ownMat = (X, c, o) => { const m = X.mat(c, o || {}).clone(); m.userData = { shared: false }; return m; };
const cylA = (X, r, len, c, ax = "y", seg = 18, r2) => { const g = new T.CylinderGeometry(r2 ?? r, r, len, seg); if (ax === "x") g.rotateZ(Math.PI / 2); else if (ax === "z") g.rotateX(Math.PI / 2); return new T.Mesh(g, mt(X, c)); };
const boxC = (X, w, h, d, c) => new T.Mesh(new T.BoxGeometry(w, h, d), mt(X, c));
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const low = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const pickT = (tb, k, d) => (k != null && Object.hasOwn(tb, String(k)) ? tb[String(k)] : tb[d]);
const keyT = (tb, k, d) => (k != null && Object.hasOwn(tb, String(k)) ? String(k) : d);
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const arrN = (a, max, lo, hi) => (Array.isArray(a) ? a.slice(0, max).map((v) => num(v, lo, hi, 0)) : []);

/* ---------- 2D канвас ---------- */
const FN = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// txt(..., {mw}) — mw өгвөл measureText-ээр фонтыг багасгаж өргөнд багтаана (канвасаас хэтрэхгүй)
function txt(c, s, x, y, o = {}) { const f = o.f || FN(18); c.font = f;
  if (o.mw) { let px = parseFloat((/([\d.]+)px/.exec(f) || [0, 18])[1]); while (px > 10 && c.measureText(s).width > o.mw) { px -= 1; c.font = f.replace(/[\d.]+px/, px + "px"); } }
  c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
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
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = FN(fs, 600); c.textAlign = "right"; c.textBaseline = "middle";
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
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: FN(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: FN(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}

/* ---------- 3D туслах ---------- */
// анхны харагдацыг 3D талбайн харьцаанд тааруулна (нээх үед нэг удаа): aspect a < a0 бол камерыг a0/a дахин холдуулж, өргөн дэлгэцэд km хүртэл ойртуулна
function fitV(X, pos, tgt, a0, km = 1) {
  let a = a0; try { const s = X.size(); if (s && s.w > 1 && s.h > 1) a = s.w / s.h; } catch { /* хуучин цөм */ }
  const k = clamp(a0 / clamp(a, 0.3, 4), km, 1.8); return { pos: pos.map((v, i) => +(tgt[i] + (v - tgt[i]) * k).toFixed(3)), target: tgt.slice() };
}
// хөлтэй самбар (X.screen): {g, scr}; o.tx — камер руу хазайлгах налуу (рад, ар тийш)
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0; g.rotation.order = "YXZ"; g.rotation.x = -(o.tx || 0);
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  for (const s of [-1, 1]) { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); }
  return { g, scr };
}
// Sprite шошго (CanvasTexture): {sp, set(мөрүүд, өнгө)}
function spriteLbl(w = 1.6) {
  const [cv, c] = canvas(320, 128), tex = ctex(cv), m = new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false });
  const sp = new T.Sprite(m); sp.scale.set(w, w * 0.4, 1); sp.renderOrder = 6;
  return { sp, tex, set(lines, col = "#0f172a") { c.clearRect(0, 0, 320, 128); c.fillStyle = "rgba(255,255,255,.92)"; rr(c, 4, 4, 312, 120, 16); c.fill(); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
    const L2 = [].concat(lines); L2.forEach((s, i) => txt(c, s, 160, 64 + (i - (L2.length - 1) / 2) * 44, { f: FN(L2.length > 1 ? 34 : 40, 800), c: col, a: "center", mw: 296 })); tex.needsUpdate = true; } };
}
// хүчний/чиглэлийн сум (+y чиглэлтэй): {g, set(урт)}
function arrow(X, c = "#dc2626", r = 0.05) {
  const g = new T.Group(), m = X.mat(c, { r: 0.4 });
  const sg = new T.CylinderGeometry(r, r, 1, 10); sg.translate(0, 0.5, 0); const sh = new T.Mesh(sg, m); g.add(sh);
  const hd = new T.Mesh(new T.ConeGeometry(r * 2.4, r * 6, 14), m); g.add(hd);
  return { g, set(len) { const l = Math.max(0.02, Math.abs(len)); sh.scale.y = Math.max(0.001, l - r * 6); hd.position.y = Math.max(0, l - r * 3); g.visible = Math.abs(len) > 0.01; } };
}
// гидравлик цилиндр (их бие + шток): place(ax, ay, bx, by) — эцэг группийн xy хавтгайд
function hcyl(X, r, base, z = 0, c = "#334155") {
  const g = new T.Group(); g.position.z = z;
  const bg = new T.CylinderGeometry(r, r, base, 14); bg.translate(0, base / 2, 0); const barrel = new T.Mesh(bg, mt(X, c, { m: 0.5, r: 0.4 })); g.add(barrel);
  const rgm = new T.CylinderGeometry(r * 0.55, r * 0.55, 1, 12); rgm.translate(0, 0.5, 0); const rod = new T.Mesh(rgm, X.mat("#e5e7eb", { m: 0.95, r: 0.12 })); g.add(rod);
  return { g, barrel, rod, place(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1e-3; g.position.x = ax; g.position.y = ay; g.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    const rl = Math.max(0.02, l - base * 0.55); rod.position.y = l - rl; rod.scale.y = rl; } };
}
// процедур хайрганы/бетоны гадаргуу (давтагдах текстур)
function groundTex(base, dots, seed, rep) {
  const [cv, c] = canvas(256, 256), r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { c.fillStyle = dots[i % dots.length]; const s = 1 + r() * 3.2; c.fillRect(r() * 256, r() * 256, s, s * (0.6 + r() * 0.6)); }
  const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return t;
}
// LineSegments-ийн буфер (n хэрчим, дараа нь position-ийг шинэчилнэ)
function segs(n, color, o = {}) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 6), 3));
  const m = new T.LineBasicMaterial({ color, transparent: !!o.op, opacity: o.op ?? 1, depthTest: o.dt ?? true }); const ls = new T.LineSegments(g, m); ls.frustumCulled = false; return ls; }

/* ---------- тулах олон өнцөгт: хөмрөх ачаа ----------
   Pg — CCW оройнууд [x0,y0,x1,y1,…] (м), n — оройн тоо; W, (gx, gy) — тогтворжуулах массын нийлбэр (т) ба ХТ-ийн проекц;
   (lx, ly) — ачааны босоо хүчний цэг, (ex, ey) — ачаатай пропорциональ нэмэлт мөр (хэвтээ хүч × өндөр / ачаа);
   (mx, my) — ачаанаас үл хамаарах хөмрүүлэх моментын вектор (салхи, т·м). → o.q — хөмрөх ачаа (т), o.e — ирмэгийн индекс,
   o.dm — ХТ-ээс хамгийн ойр ирмэг хүртэлх зай (сөрөг бол ачаагүй үед ч гадна) */
function tipLoad(Pg, n, W, gx, gy, lx, ly, ex, ey, mx, my, o) {
  let best = Infinity, be = -1, dm = Infinity;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = Pg[2 * i], ay = Pg[2 * i + 1], bx = Pg[2 * j], by = Pg[2 * j + 1];
    const vx = bx - ax, vy = by - ay, le = Math.hypot(vx, vy) || 1, nx = vy / le, ny = -vx / le, d = nx * ax + ny * ay;
    const sG = d - (nx * gx + ny * gy); if (sG < dm) dm = sG;
    const sL = nx * lx + ny * ly - d + nx * ex + ny * ey; const st = W * sG - (nx * mx + ny * my);
    if (sL <= 1e-6) { if (st < 0 && 0 < best) { best = 0; be = i; } continue; }
    const q = st / sL; if (q < best) { best = q; be = i; } }
  o.q = best; o.e = be; o.dm = dm; return o;
}
// цэг олон өнцөгтөд орших эсэх ба ирмэг хүртэлх хамгийн бага (тэмдэгтэй) зай
function polyDist(Pg, n, px, py) { let dm = Infinity; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = Pg[2 * i], ay = Pg[2 * i + 1], vx = Pg[2 * j] - ax, vy = Pg[2 * j + 1] - ay, le = Math.hypot(vx, vy) || 1;
  const s = (vy / le) * (ax - px) + (-vx / le) * (ay - py); if (s < dm) dm = s; } return dm; }

const M = {};

/* ======================= crane — Автокран: ачааны диаграмм, LMI, тулгуурын урвал, салхи, ачааны савлалт ======================= */
// 50 т ангиллын бүх замын автокран (сургалтын утга). Координат: эргэх тэнхлэг = эх цэг, x — машины урагш, y — зүүн, z — дээш (м).
// Масс (т): шасси Gc (x = xc), эргэх тавцан Gs (r = rs), эсрэг жин cw (r = rcw), сум Gb = 3.2 + 0.16·L (ХТ 0.45·L·cosθ шарнираас).
const CC = { Gc: 30, xc: 0.9, Gs: 9, rs: -0.9, rcw: -3.9, e: -1.3, hf: 2.9, xF: 4.2, xR: -2.9, L0: 10.8, L1: 40, Qmax: 50, Sal: 5.4, eta: 0.98, vch: 9.0, vr: 2.0, alf: 0.06, sling: 0.1, hang: 2.2 };
const CO = { full: { n: "Бүрэн (7.2 м)", b: 3.6 }, mid: { n: "Дунд (5.0 м)", b: 2.5 }, min: { n: "Хураасан (2.6 м)", b: 1.3 } };
const CL = {
  blk: { n: "Бетон блок 6 т", m: 6.0, Ac: 4.0, R: 16, f: 150, d: [1.8, 1.2, 1.4], c: "#a3a3a3" },
  pipe: { n: "Хоолойн боодол 2.5 т", m: 2.5, Ac: 3.6, R: 27, f: -30, d: [6.0, 0.8, 1.0], c: "#64748b" },
  pan: { n: "Хананы хавтан 4 т", m: 4.0, Ac: 24, R: 19, f: -135, d: [6.0, 3.0, 0.25], c: "#d6d3d1" },
  trf: { n: "Трансформатор 14 т", m: 14, Ac: 9, R: 9, f: 180, d: [2.4, 2.4, 1.6], c: "#4d7c0f" },
};
const CGR = { grav: { n: "Нягт хайрга 400 кПа", q: 400 }, asph: { n: "Асфальт 250 кПа", q: 250 }, clay: { n: "Чийгтэй шавар 120 кПа", q: 120 } };
const CPD = { s: { n: "Таваг 0.2 м²", A: 0.2 }, m: { n: "Мод дэвсгэр 1 м²", A: 1.0 }, l: { n: "Ган хавтан 2.25 м²", A: 2.25 } };
const PICK = { R: 10, f: 90 };
const cGb = (L) => 3.2 + 0.16 * L, cRb = (L, th) => CC.e + 0.45 * L * Math.cos(th);
const cR = (L, th) => L * Math.cos(th) + CC.e, cH = (L, th) => CC.hf + L * Math.sin(th);
const etaM = (m) => (1 - CC.eta ** m) / (m * (1 - CC.eta));
const cHb = (m) => 0.3 + 0.05 * m;
// бүтцийн хязгаар (сургалтын загвар): шарнир дахь гулзайлт ба сунгалтын хэсгийн даацаар
const cQs = (L, R) => Math.max(0, Math.min(CC.Qmax * Math.pow(CC.L0 / L, 0.55), 230 * Math.pow(CC.L0 / L, 0.45) / Math.max(0.5, R - CC.e + 1.0)));
const CPG = new Float64Array(8), _cs = { q: 0, e: -1, dm: 0 };
// эргэлт φ үеийн тогтворжилт: тогтворжуулах масс, ХТ, тулгуурын олон өнцөгт (b — хагас өргөн)
function crMass(o, phi, L, th, cw, b) {
  const c = Math.cos(phi), s = Math.sin(phi), gb = cGb(L), mr = CC.Gs * CC.rs + cw * CC.rcw + gb * cRb(L, th), W = CC.Gc + CC.Gs + cw + gb;
  o.W = W; o.gx = (CC.Gc * CC.xc + mr * c) / W; o.gy = mr * s / W;
  CPG[0] = CC.xR; CPG[1] = -b; CPG[2] = CC.xF; CPG[3] = -b; CPG[4] = CC.xF; CPG[5] = b; CPG[6] = CC.xR; CPG[7] = b; return o;
}
const _cm = { W: 0, gx: 0, gy: 0 };
// 360°-ын ачааны диаграмм (брутто, т): {qs — бүтэц, qt — тогтворжилт (P ≤ (P_хөм − 0.1F)/1.25), qr — канат, q — min}
function crChart(o, L, th, cw, b, m) {
  const R = cR(L, th), F = 0.45 * cGb(L); let qt = Infinity;
  for (let k = 0; k < 36; k++) { const ph = k * TAU / 36; crMass(_cm, ph, L, th, cw, b); tipLoad(CPG, 4, _cm.W, _cm.gx, _cm.gy, R * Math.cos(ph), R * Math.sin(ph), 0, 0, 0, 0, _cs); if (_cs.q < qt) qt = _cs.q; }
  o.qs = cQs(L, R); o.qt = Number.isFinite(qt) ? Math.max(0, (qt - 0.1 * F) / 1.25) : 99; o.qr = CC.Sal * m * etaM(m); o.q = Math.max(0, Math.min(o.qs, o.qt, o.qr, 99)); o.R = R; return o;
}

M.crane = (X) => {
  const P = X.p, K = 0.3;
  const LD = () => pickT(CL, P.ld, "blk"), GR = () => pickT(CGR, P.gr, "grav"), PD = () => pickT(CPD, P.pad, "m");
  const PR = { L: 12, th: 0, sl: 0, cw: 12, m: 4, v10: 5, wd: 0, ws: 1.2, zv: false };
  const prm = () => { PR.L = num(P.L, CC.L0, CC.L1, 12); PR.th = num(P.th, 0, 82, 20) * D2R; PR.sl = num(P.sl, -180, 180, 150) * D2R; PR.cw = [0, 6, 12].includes(+P.cw) ? +P.cw : 12;
    PR.m = [1, 2, 3, 4, 6, 8].includes(+P.m) ? +P.m : 4; PR.v10 = num(P.wv, 0, 20, 5); PR.wd = num(P.wd, 0, 359, 0) * D2R; PR.ws = num(P.ws, 0.5, 2, 1.2); PR.zv = !!P.zv; return PR; };
  const lmiB = () => { const k = keyT(CO, P.lmi, "auto"); return k === "auto" || !Object.hasOwn(CO, String(P.lmi)) ? (os === 2 ? CO[oc].b : 0) : CO[k].b; };
  let seed = newSeed(), rn = rng(seed);
  // төлөв
  let os = 0, oc = "full", ext = 1.25, jack = 0, slewEnd = false, La = 12, tha = 20 * D2R, phi = 90 * D2R, rope = 6, susp = false, att = true, lx = 0, ly = 0, lyaw = 0;
  let ux = 0, uy = 0, vx = 0, vy = 0, tpx = 0, tpy = 0, tvx = 0, tvy = 0, ht = NaN, hold = -1, gv = 0, sett = 0, sdx = 0, sdy = 0, tipA = 0, tipped = false, tex = 0, tey = 0, tax = 1, tay = 0, nOp = 0, wasBlk = "";
  const mv = { on: false, t: 0, p0: 0, D: 0, sg: 1, ta: 0, tc: 0, vp: 0, a: 0, Td: 0, zv: false, T: 0 }, TRp = { p: 0, v: 0 };
  const F = { tlift: false, byp: 0, maxU: 0, maxW: 0, maxP: 0, resid: NaN, done: false, lmi: 0, dist: NaN, noTest: false, cfgBad: false };
  const ch = { qs: 0, qt: 0, qr: 0, q: 0, R: 0 }, st0 = { q: 0, e: -1, dm: 0 }, LPG = new Float64Array(8), live = { util: 0, uFull: 0, Wg: 0, q: 0, R: 0, H: 0, vh: 0, va: 9, S: 0, Rx: [0, 0, 0, 0], pk: [0, 0, 0, 0], blk: "", a2b: false, beta: 0, marg: 0, swing: 0 };
  const BP = Array.from({ length: 40 }, () => [0, 0]), bpts = [], bcur = [[0, 0], [0, 0]], BS = [{ pts: bpts, c: "#38bdf8", w: 3 }, { pts: bcur, c: "#4ade80", w: 4 }];
  /* ---- талбай ---- */
  const yt = groundTex("#b9ad94", ["#8f8572", "#d8cfbd", "#a39882", "#6f675a"], 11, [7, 5]);
  const yard = new T.Mesh(new T.PlaneGeometry(26, 18), new T.MeshStandardMaterial({ map: yt, roughness: 0.97 })); yard.rotation.x = -Math.PI / 2; yard.position.y = 0.004; yard.receiveShadow = true; X.g.add(yard);
  const ringM = (c) => new T.MeshBasicMaterial({ color: X.col(c), transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false });
  const tgt = new T.Mesh(new T.RingGeometry(0.42, 0.5, 40), ringM("#16a34a")); tgt.rotation.x = -Math.PI / 2; tgt.position.y = 0.012; X.g.add(tgt); X.tag(tgt, "Зорилтот байршил (ачааг тавих цэг)");
  const pk = new T.Mesh(new T.RingGeometry(0.42, 0.5, 40), ringM("#f59e0b")); pk.rotation.x = -Math.PI / 2; pk.position.y = 0.012; X.g.add(pk); X.tag(pk, "Ачааг авах цэг");
  const swz = new T.Mesh(new T.RingGeometry(4.6 * K, 4.75 * K, 64), ringM("#dc2626")); swz.rotation.x = -Math.PI / 2; swz.position.y = 0.014; X.g.add(swz); X.tag(swz, "Эсрэг жингийн эргэх бүс — хүн оруулахгүй (хашаалах)");
  /* ---- кран (метрээр, масштаб K) ---- */
  const cr = new T.Group(); cr.scale.setScalar(K); X.g.add(cr);
  const tiltG = new T.Group(); cr.add(tiltG); const body = new T.Group(); tiltG.add(body);
  const yel = X.mat("#f2b705", { m: 0.3, r: 0.45 }), dark = X.mat("#1f2937", { r: 0.6 }), steel = X.mat("#9ca3af", { m: 0.7, r: 0.35 }), tire = X.mat("#111827", { r: 0.9 }), glass = X.mat("#1e293b", { m: 0.3, r: 0.1 }), red = X.mat("#dc2626", { r: 0.5 }), wood = X.mat("#8b5a2b", { r: 0.85 });
  const ad = (p, m, x, y, z) => { m.position.set(x, y, z); p.add(m); return m; };
  X.tag(ad(body, boxC(X, 11.4, 1.1, 2.5, yel), 0.95, 1.55, 0), "Шасси (явах эд анги): Gc = 30 т, ХТ x = +0.9 м (сургалтын утга)");
  ad(body, X.rbox(1.7, 2.3, 2.5, 0.14, yel), 6.0, 0.95, 0); ad(body, boxC(X, 0.06, 1.0, 2.2, glass), 6.86, 2.6, 0); ad(body, boxC(X, 1.2, 1.0, 0.06, glass), 6.0, 2.6, 1.26);
  const wg = new T.CylinderGeometry(0.62, 0.62, 0.55, 20); wg.rotateX(Math.PI / 2);
  for (const x of [5.0, 3.4, -1.6, -3.2]) for (const s of [-1, 1]) ad(body, new T.Mesh(wg, tire), x, 0.62, s * 1.0);
  // тулгуурууд: цацраг (z тэнхлэгийн дагуу сунана), домкрат, таваг, дэвсгэр
  const OUT = []; const bgeo = new T.BoxGeometry(0.42, 0.38, 1); bgeo.translate(0, 0, 0.5);
  for (const x of [CC.xF, CC.xR]) for (const s of [-1, 1]) {
    const bm = new T.Mesh(bgeo, yel); bm.position.set(x, 1.2, 0); bm.rotation.y = s > 0 ? Math.PI : 0; body.add(bm);
    const jk = cylA(X, 0.16, 1, steel, "y", 12); jk.geometry.translate(0, 0.5, 0); body.add(jk);
    const pad = cylA(X, 0.28, 0.12, dark, "y", 18); tiltG.add(pad);
    const mat = boxC(X, 1, 0.12, 1, wood); tiltG.add(mat);
    const lb = spriteLbl(1.5 / K); lb.sp.visible = false; tiltG.add(lb.sp);
    OUT.push({ x, s, bm, jk, pad, mat, lb });
  }
  X.tag(OUT[0].pad, "Тулгуурын таваг: урвал R ба даралт p = R/A ≤ хөрсний даац");
  // эргэх тавцан
  const sup = new T.Group(); sup.position.y = 2.15; body.add(sup);
  ad(sup, cylA(X, 1.1, 0.35, dark, "y", 28), 0, 0.17, 0); ad(sup, boxC(X, 5.6, 0.8, 2.4, yel), -1.8, 0.75, 0);
  const cab = ad(sup, X.rbox(1.6, 1.9, 1.0, 0.1, yel), 0.6, 0.4, -1.25); X.tag(cab, "Операторын бүхээг: LMI дэлгэц, хөшүүрэг");
  ad(sup, boxC(X, 0.05, 1.0, 0.8, glass), 1.42, 1.5, -1.25);
  ad(sup, cylA(X, 0.45, 1.6, dark, "z", 18), -2.6, 1.55, 0);
  const cwM = [0, 1].map((i) => { const m = ad(sup, boxC(X, 1.2, 0.7, 2.5, X.mat("#374151", { r: 0.7 })), CC.rcw, 1.45 + i * 0.72, 0); X.tag(m, "Эсрэг жин 6 т (эргэх тавцантай хамт эргэнэ)"); return m; });
  // сум (шарнир — эргэх тавцангийн координатаар (e, hf − 2.15))
  const boom = new T.Group(); boom.position.set(CC.e, CC.hf - 2.15, 0); sup.add(boom);
  const b0g = new T.BoxGeometry(11.2, 0.95, 0.8); b0g.translate(5.2, 0, 0); X.tag(ad(boom, new T.Mesh(b0g, yel), 0, 0, 0), "Телескоп сум: 4 сунадаг хэсэг, L = 10.8…40 м");
  const SEC = [1, 2, 3, 4].map((i) => { const gg = new T.BoxGeometry(10.2, 0.95 - 0.12 * i, 0.8 - 0.1 * i); gg.translate(-5.1, 0, 0); return ad(boom, new T.Mesh(gg, i % 2 ? X.mat("#e5a800", { m: 0.3, r: 0.45 }) : yel), 10.8, 0, 0); });
  const head = new T.Group(); SEC[3].add(head); ad(head, cylA(X, 0.42, 0.36, steel, "z", 18), 0.25, -0.15, 0);
  const anem = new T.Group(); anem.position.set(-0.4, 0.6, 0.0); head.add(anem); ad(anem, cylA(X, 0.03, 0.7, dark, "y", 6), 0, 0, 0);
  const cups = new T.Group(); cups.position.y = 0.72; anem.add(cups); for (let i = 0; i < 3; i++) { const a = i * TAU / 3, cp = new T.Mesh(new T.SphereGeometry(0.1, 8, 6, 0, TAU, 0, Math.PI / 2), red); cp.position.set(Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25); cp.rotation.z = Math.PI / 2; cups.add(cp); }
  X.tag(anem, "Анемометр (сумны оройд): 3 с-ийн шуурганы хурд");
  const lcyl = hcyl(X, 0.24, 4.2, 0, X.mat("#334155", { m: 0.5, r: 0.4 })); sup.add(lcyl.g);
  // дэгээний блок, канат, ачаа
  const hook = new T.Group(); cr.add(hook); X.tag(ad(hook, boxC(X, 0.5, 0.8, 0.45, X.mat("#f59e0b", { m: 0.3, r: 0.4 })), 0, 0.4, 0), "Дэгээний блок: масс 0.3 + 0.05·m т — диаграммын даацаас хасна");
  ad(hook, new T.Mesh(new T.TorusGeometry(0.18, 0.05, 8, 16, Math.PI * 1.3), steel), 0, -0.12, 0);
  const ropes = segs(8, 0x1f2937); cr.add(ropes); const RP = ropes.geometry.attributes.position.array;
  const slings = segs(4, 0x0ea5e9); cr.add(slings); const SP = slings.geometry.attributes.position.array;
  let ldM = null, ldK = "";
  function buildLoad() { const d = LD(); if (ldM) kill(ldM); ldK = keyT(CL, P.ld, "blk"); ldM = new T.Group(); const bx = boxC(X, d.d[0], d.d[1], d.d[2], X.mat(d.c, { r: 0.7, m: ldK === "pipe" ? 0.6 : 0.1 })); bx.position.y = d.d[1] / 2; ldM.add(bx);
    if (ldK === "trf") for (const s of [-1, 1]) { const f = boxC(X, 0.12, 1.6, 1.3, X.mat("#3f6212")); f.position.set(s * 1.28, 1.2, 0); ldM.add(f); }
    if (ldK === "pipe") for (let i = 0; i < 3; i++) { const p = cylA(X, 0.33, 6.1, X.mat("#475569", { m: 0.6, r: 0.4 }), "x", 14); p.position.set(0, 0.4, (i - 1) * 0.33); ldM.add(p); }
    shadow(ldM); cr.add(ldM); X.tag(bx, `${d.n}: A·c = ${d.Ac} м² (салхины талбай)`); }
  // LMI дэлгэц
  const bd = board(X, 10, 5.4, { y: 0.4, px: 1024, bg: "#0b1220", tx: 0.15 }); X.add(bd.g, -1.0, 0, -5.6, 0.1); X.tag(bd.scr.mesh, "LMI — ачааллын моментын хязгаарлагчийн дэлгэц (бүхээгийнхийг томруулав)");
  const wArr = arrow(X, "#0284c7", 0.06); X.add(wArr.g, 6.4, 0.6, -5.4); wArr.g.rotation.z = -Math.PI / 2; X.tag(wArr.g.children[0], "Салхины чиглэл");
  shadow(cr);
  /* ---- загвар ---- */
  const vAllow = () => { const d = LD(); return Math.min(CC.vch, CC.vch * Math.sqrt(1.2 * d.m / Math.max(0.1, d.Ac))); };
  // брутто: уясан ачаа + строп + дэгээний блок; дэгээнд бодитоор өлгөгдсөн (LMI-ийн даралтын мэдрэгч уншина)
  const gross = (p) => (att ? LD().m + CC.sling : 0) + cHb(p.m), hung = (p) => (att && susp ? LD().m + CC.sling : 0) + cHb(p.m);
  const Hj = () => cH(La, tha) + 0.3 * jack;
  function trap(t) { if (t <= 0) { TRp.p = 0; TRp.v = 0; return TRp; } const { ta, tc, vp, a, D } = mv;
    if (t < ta) { TRp.p = 0.5 * a * t * t; TRp.v = a * t; } else if (t < ta + tc) { TRp.p = 0.5 * a * ta * ta + vp * (t - ta); TRp.v = vp; }
    else if (t < 2 * ta + tc) { const r = 2 * ta + tc - t; TRp.p = D - 0.5 * a * r * r; TRp.v = a * r; } else { TRp.p = D; TRp.v = 0; } return TRp; }
  function slewAt(t) { if (!mv.zv) return mv.p0 + mv.sg * trap(t).p; const a = trap(t).p, b = trap(t - mv.Td).p; return mv.p0 + mv.sg * 0.5 * (a + b); }
  function planSlew(p) { let D = p.sl - phi; D = ((D + Math.PI) % TAU + TAU) % TAU - Math.PI; if (Math.abs(D) < 0.002) return false;
    const vmax = p.ws * TAU / 60, a = CC.alf, Dm = Math.abs(D); let ta = vmax / a, tc; if (Dm < vmax * ta) { ta = Math.sqrt(Dm / a); tc = 0; } else tc = (Dm - vmax * ta) / vmax;
    Object.assign(mv, { on: true, t: 0, p0: phi, D: Dm, sg: Math.sign(D), ta, tc, vp: a * ta, a, Td: Math.PI * Math.sqrt(Math.max(1, rope) / GV), zv: p.zv }); mv.T = 2 * ta + tc + (p.zv ? mv.Td : 0); return true; }
  function tipXY(o) { const R = cR(La, tha); o[0] = R * Math.cos(phi); o[1] = R * Math.sin(phi); return o; }
  const _t2 = [0, 0];
  // оройн хурдыг одоогийн эргэлтээс (ω = φ̇) тооцно: snapshot ачаалсны дараах эхний дэд алхамд худал хурдатгал (савлалтын түлхэлт) өгөхгүй
  function initTip() { tipXY(_t2); tpx = _t2[0]; tpy = _t2[1]; let w = 0; if (mv.on) { w = trap(mv.t).v; if (mv.zv) w = 0.5 * (w + trap(mv.t - mv.Td).v); w *= mv.sg; } tvx = -tpy * w; tvy = tpx * w; }
  // тогтворжилт ба урвал (бодит төлөв: бодит тулгуур, савлалт, салхи, суулт)
  function evalLive(p) {
    const H = Hj(), R = cR(La, tha), Wg = hung(p), b = os === 2 ? ext : 0.95; tipXY(_t2);
    const vh = p.v10 * Math.pow(Math.max(1, H / 10), 0.14) * (1 + 0.22 * gv), q = 0.5 * 1.25 * vh * vh, wdx = Math.cos(p.wd), wdy = Math.sin(p.wd);
    const Fb = q * 0.32 * La / 9810, zb = CC.hf + La * Math.sin(tha) / 2, mwx = Fb * zb * wdx, mwy = Fb * zb * wdy;
    const sl = susp && att ? Math.max(1, rope) : 1e9, beta = sett / (2 * Math.max(1, b)), ex = (susp && att ? ux / sl : 0) * H + sdx * H * beta, ey = (susp && att ? uy / sl : 0) * H + sdy * H * beta;
    crMass(_cm, phi, La, tha, p.cw, b);
    if (os !== 2) tiresPoly();
    tipLoad(CPG, 4, _cm.W, _cm.gx, _cm.gy, _t2[0], _t2[1], ex, ey, mwx, mwy, st0); LPG.set(CPG);
    // урвал: шугаман хуваарилалт (хатуу рам, ижил уян тулгуур); тулгуур i — (x_i, y_i = s·b)
    const Wt = _cm.W + Wg, Sx = _cm.W * _cm.gx + Wg * (_t2[0] + ex) + mwx, Sy = _cm.W * _cm.gy + Wg * (_t2[1] + ey) + mwy, x0 = (CC.xF + CC.xR) / 2, hx = (CC.xF - CC.xR) / 2;
    for (let i = 0; i < 4; i++) { const o = OUT[i], xi = o.x - x0, yi = o.s * b; live.Rx[i] = Math.max(0, Wt / 4 + (Sx - Wt * x0) * xi / (4 * hx * hx) + Sy * yi / (4 * b * b)); live.pk[i] = live.Rx[i] * GV / PD().A; }
    const ql = chOf(p); live.util = ql > 0 ? Wg / ql : 9; live.uFull = ql > 0 ? gross(p) / ql : 9; live.Wg = Wg; live.q = st0.q; live.R = R; live.H = H; live.vh = vh; live.va = vAllow(); live.S = Wg / (p.m * etaM(p.m)); live.beta = beta * R2D;
    live.marg = st0.q / Math.max(0.01, Wg); live.swing = susp && att ? Math.hypot(ux, uy) : 0; live.a2b = rope < 1.25;
  }
  function chOf(p) { const b = lmiB(); if (!b) return 0; crChart(ch, La, tha, p.cw, b, p.m); return ch.q; }
  function tipEdge() { const e = st0.e < 0 ? 0 : st0.e, j = (e + 1) % 4; tex = LPG[2 * e]; tey = LPG[2 * e + 1]; tax = LPG[2 * j] - tex; tay = LPG[2 * j + 1] - tey; const le = Math.hypot(tax, tay) || 1; tax /= le; tay /= le; }
  function doTip() { if (tipped) return; tipped = true; mv.on = false; ht = NaN; tipEdge();
    X.row(["ХӨМРӨЛТ", nf(live.R, 1), nf(live.Wg, 2), nf(ch.q, 2), nf(live.util * 100, 0) + " %", "Тулгуур салж хөмрөв — ажлыг зогсоож, аюулын бүсийг чөлөөлнө"]);
    X.note("Кран хөмрөв! Тогтворжилтын нөөц дууссан (бодит тулгуур, савлалт, салхи эсвэл буруу LMI тохиргоо). «Эхнээс» дарна уу.", true); }
  /* ---- дүрс ---- */
  const _q = new T.Quaternion(), _ax = new T.Vector3(), _pv = new T.Vector3();
  function pose(p) {
    const lift = 0.3 * jack; body.position.y = lift;
    const sA = Math.sqrt(PD().A);
    for (const o of OUT) { o.bm.scale.z = Math.max(0.2, ext - 1.05); o.bm.position.z = -o.s * 1.05; const zt = -o.s * ext, py = (1 - jack) * 0.55;
      o.jk.position.set(o.x, py + 0.12 - lift, zt); o.jk.scale.y = Math.max(0.05, 1.05 - o.jk.position.y);
      o.pad.position.set(o.x, py, zt); o.mat.scale.set(sA, 1, sA); o.mat.position.set(o.x, -0.06, zt); o.mat.visible = os >= 1; o.lb.sp.position.set(o.x, 4.2, zt); o.lb.sp.visible = os === 2; }
    sup.rotation.y = phi; boom.rotation.z = tha; const e = (La - CC.L0) / 4; SEC.forEach((s, i) => (s.position.x = CC.L0 + (i + 1) * e)); cwM[0].visible = p.cw >= 6; cwM[1].visible = p.cw >= 12;
    lcyl.place(1.2, 0.55, CC.e + 4.6 * Math.cos(tha) + 0.45 * Math.sin(tha), CC.hf - 2.15 + 4.6 * Math.sin(tha) - 0.45 * Math.cos(tha));
    // эргэлт/хөмрөлтийн хазайлт
    // хазайлт: хөмрөлт — хөмрөх ирмэгийг тойрон (тэнхлэг = ирмэгийн чиглэл), суулт — сууж буй тулгуур тийш (тэнхлэг = дээш × чиглэл)
    let ang = 0, px = 0, pz = 0;
    if (tipped) { ang = tipA; _ax.set(tax, 0, -tay); px = tex; pz = -tey; } else if (sett > 0.005) { ang = sett / (2 * Math.max(1, ext)); _ax.set(-sdy, 0, -sdx); }
    if (ang && _ax.lengthSq() > 1e-9) { _q.setFromAxisAngle(_ax.normalize(), ang); tiltG.quaternion.copy(_q); _pv.set(px, 0, pz).applyQuaternion(_q); tiltG.position.set(px - _pv.x, -_pv.y, pz - _pv.z); }
    else { tiltG.quaternion.set(0, 0, 0, 1); tiltG.position.set(0, 0, 0); }
    // канат, дэгээ, ачаа (cr координат, y дээш, z = −y_кран)
    const R = cR(La, tha), H = Hj(), tx = R * Math.cos(phi), ty = R * Math.sin(phi), hx = tx + (susp && att ? ux : 0), hy = ty + (susp && att ? uy : 0), hz = H - rope;
    hook.position.set(hx, hz - 0.8, -hy); hook.rotation.y = phi;
    const c = Math.cos(phi + Math.PI / 2) * 0.09, s = Math.sin(phi + Math.PI / 2) * 0.09;
    for (let i = 0; i < 8; i++) { const k = i - (p.m - 1) / 2, on = i < p.m; RP[i * 6] = tx + c * k; RP[i * 6 + 1] = on ? H - 0.1 : hz; RP[i * 6 + 2] = -(ty + s * k); RP[i * 6 + 3] = hx + c * k; RP[i * 6 + 4] = hz; RP[i * 6 + 5] = -(hy + s * k); }
    ropes.geometry.setDrawRange(0, p.m * 2); ropes.geometry.attributes.position.needsUpdate = true;
    const d = LD(); let cx, cy, by;
    if (att && susp) { cx = hx; cy = hy; by = hz - CC.hang - d.d[1]; lyaw = phi; } else { cx = lx; cy = ly; by = 0; }
    if (ldM) { ldM.position.set(cx, by, -cy); ldM.rotation.y = lyaw; }
    const cc = Math.cos(lyaw), ss = Math.sin(lyaw), hw = d.d[0] * 0.42, hd = d.d[2] * 0.42;
    for (let i = 0; i < 4; i++) { const sx = i & 1 ? 1 : -1, sz = i & 2 ? 1 : -1, ox = sx * hw * cc - sz * hd * ss, oy = sx * hw * ss + sz * hd * cc;
      SP[i * 6] = hx; SP[i * 6 + 1] = hz - 0.9; SP[i * 6 + 2] = -hy; SP[i * 6 + 3] = cx + ox; SP[i * 6 + 4] = by + d.d[1]; SP[i * 6 + 5] = -(cy + oy); }
    slings.visible = att; slings.geometry.attributes.position.needsUpdate = true;
    wArr.g.rotation.set(0, -p.wd, -Math.PI / 2); wArr.set(p.v10 > 0.2 ? 0.5 + p.v10 * 0.09 : 0);
  }
  function placeMarks() { const d = LD(); tgt.position.set(d.R * Math.cos(d.f * D2R) * K, 0.012, -d.R * Math.sin(d.f * D2R) * K); pk.position.set(PICK.R * Math.cos(PICK.f * D2R) * K, 0.013, -PICK.R * Math.sin(PICK.f * D2R) * K); const sc = Math.max(d.d[0], d.d[2]) * K * 1.3; tgt.scale.setScalar(sc); pk.scale.setScalar(sc); }
  function relay() { buildLoad(); lx = PICK.R * Math.cos(PICK.f * D2R); ly = PICK.R * Math.sin(PICK.f * D2R); lyaw = PICK.f * D2R; susp = false; att = true; ux = uy = vx = vy = 0; ht = NaN; hold = -1;
    Object.assign(F, { tlift: false, maxU: 0, maxW: 0, maxP: 0, resid: NaN, done: false, dist: NaN, noTest: false, cfgBad: false }); placeMarks(); }
  // ачаа газар дээр (уясан): канат стропыг яг чангална — ачааны ул y = 0
  function rest() { rope = Math.max(1.3, Hj() - (CC.hang + LD().d[1])); }
  // LMI-ээр шалгасан сумны алхам: ачаатай үед ашиглалтыг 100 %-иас давуулах хөдөлгөөнийг таслана
  // + бодит тогтворжилтын хамгаалалт: хөмрөх ачаа өлгөөтэй ачааны 1.1-ээс бага болох (тулгуургүй үед сумыг хэвтээ сунгах г.м.) хөдөлгөөнийг зогсооно
  function tiresPoly() { CPG[0] = -3.6; CPG[1] = -1.1; CPG[2] = 5.4; CPG[3] = -1.1; CPG[4] = 5.4; CPG[5] = 1.1; CPG[6] = -3.6; CPG[7] = 1.1; }
  function qAct(p) { crMass(_cm, phi, La, tha, p.cw, os === 2 ? ext : 0.95); if (os !== 2) tiresPoly(); tipXY(_t2); tipLoad(CPG, 4, _cm.W, _cm.gx, _cm.gy, _t2[0], _t2[1], 0, 0, 0, 0, _cs); return _cs.q; }
  function stepBoom(p, dl, dth) { const L0 = La, t0 = tha, u0 = live.util, q0 = qAct(p), W = hung(p); La += dl; tha += dth; const q = chOf(p), u1 = q > 0 ? live.Wg / q : 9, q1 = qAct(p);
    if ((att && susp && u1 >= 1 && u1 > u0 + 1e-9) || (q1 < 1.1 * W && q1 < q0 - 1e-9)) { La = L0; tha = t0; return false; } return true; }
  /* ---- LMI дэлгэц ---- */
  let bdKey = "";
  function drawBoard(p) {
    const key = [nf(La, 2), nf(tha * R2D, 1), nf(phi * R2D, 0), nf(live.util * 100, 0), nf(live.vh, 1), os, oc, P.lmi, p.cw, p.m, att, susp, live.blk, tipped, nf(live.beta, 1), nf(rope, 1), keyT(CL, P.ld, "blk")].join("|"); if (key === bdKey) return; bdKey = key;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const u = live.util, uc = u >= 1 ? "#ef4444" : u >= 0.9 ? "#facc15" : "#4ade80";
      txt(c, "LMI: ачааллын моментын хязгаарлагч (EN 13000)", 22, 32, { f: FN(34, 800), c: "#f8fafc", mw: W - 44 });
      const cfgN = os === 2 ? CO[oc].n : "суулгаагүй", lk = keyT(CO, P.lmi, "auto"), lmN = Object.hasOwn(CO, String(P.lmi)) ? CO[lk].n + " (гар)" : "мэдрэгч";
      txt(c, `Тулгуур: ${cfgN} · LMI: ${lmN} · эсрэг жин ${p.cw} т · m = ${p.m}`, 22, 76, { f: FN(26, 700), c: lmiB() > (os === 2 ? CO[oc].b : 0) + 1e-6 ? "#fca5a5" : "#cbd5e1", mw: W - 44 });
      // зүүн багана: том тоонууд (шошго 24 px, утга 46 px)
      const big = (lab, v, un, x, y) => { txt(c, lab, x, y, { f: FN(24, 700), c: "#94a3b8" }); txt(c, v, x, y + 40, { f: FN(46, 800), c: "#e2e8f0", mw: 130 }); txt(c, un, x + 140, y + 46, { f: FN(24, 700), c: "#94a3b8" }); };
      big("Радиус R", nf(live.R, 1), "м", 22, 116); big("Сум L", nf(La, 1), "м", 22, 206); big("Өнцөг θ", nf(tha * R2D, 1), "°", 22, 296); big("Өндөр H", nf(live.H, 1), "м", 22, 386);
      // ашиглалтын багана ба мөрүүд (x 230…720)
      const bx = 230, by = 108, bw = 330, bh = 48; c.fillStyle = "#1e293b"; c.fillRect(bx, by, bw, bh); c.fillStyle = uc; c.fillRect(bx, by, bw * clamp(u / 1.2, 0, 1), bh);
      for (const [f, cc] of [[0.9, "#facc15"], [1.0, "#ef4444"]]) { c.fillStyle = cc; c.fillRect(bx + bw * f / 1.2 - 2, by - 8, 4, bh + 16); }
      txt(c, os === 2 || lmiB() ? `${nf(Math.min(u, 9.99) * 100, 0)} %` : "— %", bx + bw + 12, by + bh / 2, { f: FN(42, 800), c: uc, mw: 720 - bx - bw - 12 });
      let y = by + 92; const ln = (s2, cc) => { txt(c, s2, bx, y, { f: FN(30, 700), c: cc || "#e2e8f0", mw: 720 - bx }); y += 42; };
      ln(`Брутто ${nf(live.Wg, 2)} / диаграмм ${nf(ch.q, 2)} т`);
      ln(`Цэвэр даац ${nf(ch.q - cHb(p.m) - CC.sling, 2)} т (− дэгээ, строп)`, "#94a3b8");
      ln(`Бүтэц ${nf(ch.qs, 1)} · тогтв. ${nf(ch.qt, 1)} · канат ${nf(ch.qr, 1)} т`, "#94a3b8");
      ln(`Канат S ${nf(live.S, 2)} т (зөвш. ${CC.Sal} т)`, live.S > CC.Sal ? "#fca5a5" : "");
      ln(`Салхи ${nf(live.vh, 1)} / зөвш. ${nf(live.va, 1)} м/с`, live.vh > live.va ? "#fca5a5" : "");
      ln(`Тэгш. ${nf(live.beta, 2)}° · нөөц ×${nf(Math.min(99, live.marg), 2)}`, live.beta > 0.5 || live.marg < 1.33 ? "#fca5a5" : "");
      // төлөвийн мөр
      let msg = "ХЭВИЙН", mc = "#4ade80";
      if (tipped) { msg = "ХӨМРӨЛТ — БҮХ ХӨДӨЛГӨӨН ЗОГСОВ"; mc = "#ef4444"; } else if (os !== 2) { msg = "ТУЛГУУР СУУЛГААГҮЙ — ӨРГӨЛТ ХОРИГЛОНО"; mc = "#f97316"; }
      else if (live.a2b) { msg = "A2B: ДЭГЭЭ ОРОЙД ТУЛСАН — ӨРГӨЛТ ЗОГСОВ"; mc = "#ef4444"; } else if (live.blk) { msg = "ТАСЛАЛТ: " + live.blk; mc = "#ef4444"; } else if (u >= 0.9) { msg = "УРЬДЧИЛСАН ДОХИО ≥ 90 %"; mc = "#facc15"; }
      c.fillStyle = "#111827"; c.fillRect(0, H - 66, W, 66); txt(c, msg, W / 2, H - 33, { f: FN(34, 800), c: mc, a: "center", mw: W - 40 });
      // ачааны диаграмм (жижиг)
      bpts.length = 0; const bb = lmiB() || 0.95; for (let r = 3, k = 0; r <= 38 && k < BP.length; r += 1.5) { const cth = (r - CC.e) / La; if (cth > 1 || cth < Math.cos(82 * D2R)) continue; crChart(_chq, La, Math.acos(cth), p.cw, bb, p.m); BP[k][0] = r; BP[k][1] = _chq.q; bpts.push(BP[k++]); }
      bcur[0][0] = bcur[1][0] = live.R; bcur[1][1] = live.Wg; BS[1].c = uc; chOf(p);
      gplot(c, 736, 100, 280, H - 176, BS, { fs: 22, bg: "#0f172a", grid: "#1e293b", fg: "#94a3b8", xl: "R, м", yl: "Q, т", lc: "#cbd5e1", l: 60, b: 52, xr: [0, 40], nx: 4, ny: 4 });
    });
  }
  const _chq = { qs: 0, qt: 0, qr: 0, q: 0, R: 0 };
  let lbKey = "";
  function drawPads() { let k = PD().A + "|" + GR().q + "|" + os; for (let i = 0; i < 4; i++) k += "|" + nf(live.Rx[i], 1); if (k === lbKey) return; lbKey = k; const qa = GR().q;
    OUT.forEach((o, i) => o.lb.set([`R ${nf(live.Rx[i], 1)} т`, `${nf(live.pk[i], 0)} кПа`], live.Rx[i] < 0.05 ? "#7c3aed" : live.pk[i] > qa ? "#dc2626" : "#15803d")); }
  /* ---- график ---- */
  let swT = 0;
  function setChart() {
    const p = prm(); X.plotClear();
    if (P.cv === "sw") { X.chartCfg({ x: "t, с", y: "Ачааны хазайлт, м", type: "line", xr: null, yr: null, series: [{ n: "Тангенс (эргэлтийн чиглэл)", c: "#2563eb" }, { n: "Радиал", c: "#dc2626" }], lines: [{ y: 0.3, n: "0.3 м", c: "#16a34a" }, { y: -0.3, n: "", c: "#16a34a" }] }); swT = 0; return; }
    const b = lmiB() || 0.95, s0 = [], s1 = [], s2 = [], s3 = [[live.R, 0], [live.R, live.Wg]];
    for (let r = 2.5; r <= 38.01; r += 0.5) { const cth = (r - CC.e) / La; if (cth > 1 || cth < Math.cos(82 * D2R)) continue; const thx = Math.acos(cth); crChart(_chq, La, thx, p.cw, b, p.m); s0.push([r, +_chq.qs.toFixed(2)]); s1.push([r, +Math.min(60, _chq.qt).toFixed(2)]); s2.push([r, +_chq.q.toFixed(2)]); }
    X.chartCfg({ x: "Радиус R, м", y: "Брутто даац Q, т", type: "line", xr: [0, 40], yr: [0, 50], series: [{ n: "Бүтцийн хязгаар", c: "#94a3b8" }, { n: "Тогтворжилт (360°)", c: "#f59e0b" }, { n: "Ачааны диаграмм", c: "#2563eb" }, { n: "Одоогийн ачаа", c: "#dc2626" }] });
    X.plotSet(0, s0); X.plotSet(1, s1); X.plotSet(2, s2); X.plotSet(3, s3);
  }
  function opRow(what, note) { nOp++; X.row([what, nf(live.R, 1), nf(live.Wg, 2), nf(ch.q, 2), nf(live.util * 100, 0) + " %", note]); }
  function checks() {
    const p = prm(), d = LD(), ok = (b) => (b ? "✓" : "✗"), cfgOK = os === 2 && !Object.hasOwn(CO, String(P.lmi)) || (os === 2 && P.lmi === oc);
    const items = [[os === 2 && P.out === oc, `Тулгуурыг сонгосон тохиргоогоор бүрэн суулгасан (${os === 2 ? CO[oc].n : "суулгаагүй"})`], [cfgOK && !F.cfgBad, "LMI-ийн тохиргоо бодит тулгууртай тохирсон"],
      [F.tlift && !F.noTest, "Туршилтын өргөлт (0.2 м, 3 с барих) хийсэн"], [F.maxU <= 1.0 && F.maxU > 0, `Ашиглалтын хамгийн их утга ${nf(F.maxU * 100, 0)} % ≤ 100 %`],
      [F.maxW <= 1.0, `Салхи ≤ зөвшөөрөгдөх (${nf(F.maxW * 100, 0)} % нь v_зөвш = ${nf(vAllow(), 1)} м/с)`], [F.maxP <= 1.0, `Дэвсгэрийн даралт ≤ хөрсний даац (${nf(F.maxP * 100, 0)} %)`],
      [Number.isFinite(F.resid) && F.resid <= 0.3, `Эргэлтийн дараах үлдэгдэл савлалт ${nf(F.resid, 2)} м ≤ 0.3 м`], [F.done, `Ачааг зорилтод тавьсан (зай ${nf(F.dist, 2)} м ≤ 0.5 м)`], [!F.byp, "LMI-г тойрох оролдлого хийгээгүй"], [!tipped, "Кран хөмрөөгүй"]];
    const sc = items.filter((x) => x[0]).length;
    X.result(`<b>Өргөлтийн дүгнэлт (${d.n}): ${sc}/${items.length}</b><br>` + items.map(([b, s]) => `${ok(b)} ${s}`).join("<br>") +
      `<br><small>Диаграмм (360°) R = ${nf(live.R, 1)} м-т: бүтэц ${nf(ch.qs, 1)} т, тогтворжилт ${nf(ch.qt, 1)} т, канат ${nf(ch.qr, 1)} т → ${nf(ch.q, 2)} т (брутто). Зөвшөөрөгдөх салхи v = ${CC.vch}·√(1.2·${d.m}/${d.Ac}) = ${nf(CC.vch * Math.sqrt(1.2 * d.m / d.Ac), 1)} м/с${d.Ac > 1.2 * d.m ? "" : " → диаграммын " + CC.vch + " м/с"}.</small>`);
    if (sc === items.length) X.step(5);
  }
  const I = {
    title: "Автокран: ачааны диаграмм, LMI, тулгуурын урвал, салхины хязгаар, ачааны савлалтыг намдаах",
    goal: "50 т ангиллын бүх замын автокранаар ачааг авах цэгээс зорилтот цэгт <b>аюулгүй</b> зөөх: сумны урт L ба өнцөг θ-аас радиус R = L·cosθ − e тооцож <b>ачааны диаграмм</b>-аас (бүтцийн, хөмрөлтийн, канатын хязгаарын хамгийн бага нь) брутто даацыг олох, полиспастын салааг S = Q/(m·η) ≤ S<sub>зөвш</sub>-аар сонгох, тулгуурыг бүрэн дэлгэж урвал ба дэвсгэрийн даралтыг хөрсний даацтай харьцуулах, салхины хурдыг ачааны салхины талбайтай уялдуулах, эргэлтийн үеийн савлалтыг намдаах.",
    kit: ["Бүх замын автокран 50 т (1:45 загвар): 4 хэсэгт телескоп сум 10.8–40 м, эсрэг жин 0/6/12 т", "LMI (ачааллын моментын хязгаарлагч): сумны урт, өнцөг, даралтын мэдрэгч, тулгуурын байрлалын мэдрэгч, A2B унтраалга", "Сумны оройн анемометр (3 с шуурга)", "Тулгуурын дэвсгэр: таваг 0.2 м², модон 1 м², ган хавтан 2.25 м²", "Дэгээний блок (1–8 салаа), строп, чиглүүлэх татлага", "Ачаа: бетон блок, хоолойн боодол, хананы хавтан (том салхины талбай), трансформатор"],
    theory: "<p><b>Геометр:</b> R = L·cosθ − e (e = 1.3 м — шарнир эргэх тэнхлэгээс хойш), H = h<sub>ш</sub> + L·sinθ. Даац радиусаас хамаарна — R өсөхөд хөмрүүлэх момент Q·(R − a) өснө.</p>" +
      "<p><b>Ачааны диаграмм</b> = min(<i>бүтцийн хязгаар</i> — сумны гулзайлт, сунгалтын хэсгийн даац, богино радиуст; <i>тогтворжилтын хязгаар</i> — урт радиуст; <i>канатын хязгаар</i>). Тогтворжилтыг тулах олон өнцөгтийн ирмэг (хөмрөх шугам) бүрийн моментоор: P<sub>хөм</sub> = Σm<sub>i</sub>·d<sub>i</sub> / (R − a). Шалгуур (ISO 4305 / EN 13000 зарчим): <b>1.25·P + 0.1·F ≤ P<sub>хөм</sub></b> (F — сумны массын оройд шилжүүлсэн хэсэг). Диаграмм нь <b>брутто</b>: дэгээний блок, строп, татлагын масс түүнд орно. Энд 360°-ын диаграммыг бүх эргэлтийн өнцгийн хамгийн бага утгаар байгуулна; тулгуур, эсрэг жингийн тохиргоо бүрд тусдаа хүснэгт байдаг.</p>" +
      "<p><b>Полиспаст:</b> S = Q/(m·η<sub>m</sub>), η<sub>m</sub> = (1 − η<sup>m</sup>)/(m(1 − η)), η = 0.98 нэг дамарт. Салаа олон бол даац өснө, дэгээний хурд v = v<sub>канат</sub>/m буурна.</p>" +
      "<p><b>LMI:</b> 90 %-д урьдчилсан дохио, 100 %-д ачааллыг өсгөх хөдөлгөөнийг (өргөх, сум буулгах, сунгах) таслана — зөвхөн аюулгүй чиглэлд (ачаа буулгах, сум өргөх, хураах) зөвшөөрнө. LMI нь операторын оруулсан тулгуур, эсрэг жин, салааны тохиргоонд итгэнэ — <b>буруу тохиргоо</b> хамгаалалтыг үгүй хийнэ. LMI-г тойрох түлхүүр нь зөвхөн ачаагүй угсралтын горимд зориулагдсан.</p>" +
      "<p><b>Тулгуур:</b> урвалыг хатуу рам, ижил уян тулгуурын шугаман хуваарилалтаар; даралт p = R/A ≤ хөрсний даац (сургалтын утга: нягт хайрга 400, асфальт 250, чийгтэй шавар 120 кПа). Хэт даралтад таваг сууж кран хазайна; 1°-ийн хазайлт H = 30 м-т радиусыг ≈ 0.5 м нэмнэ.</p>" +
      "<p><b>Салхи:</b> q = ½ρv², F = q·A·c. EN 13000-ын диаграмм нь ачааны салхины талбай 1.2 м²/т, v<sub>диаг</sub> = 9 м/с (3 с шуурга, сумны оройд) гэж тооцдог тул том талбайтай ачаанд v<sub>зөвш</sub> = v<sub>диаг</sub>·√(1.2·m/(A·c)) (сургалтын утга). Оройн хурд v(H) = v<sub>10</sub>·(H/10)<sup>0.14</sup>.</p>" +
      "<p><b>Савлалт:</b> дүүжин ω = √(g/l), T = 2π√(l/g). Хэвтээ хүч W·tanα нь H өндөрт үйлчилж хөмрүүлэх мөрийг H·tanα-аар нэмнэ (LMI үүнийг хэмждэггүй). Эргэлтийг хоёр тэнцүү хэсэгт T/2 зөрүүтэй хуваах (ZV хэлбэржүүлэгч) нь үлдэгдэл савлалтыг тэглэнэ.</p>",
    safety: "Өргөлтийн төлөвлөгөө (ачааны масс, R, тулгуур, хөрс, салхи)-г ажлын өмнө батлуулна. <b>Тулгуурыг бүрэн дэлгэж</b>, дэвсгэр тавьж, ±0.5°-д тэгшилнэ; LMI-д бодит тохиргоог оруулна. <b>LMI-г ачаатай үед хэзээ ч тойрохгүй</b>; таслалт болсон бол ачааг буулгаж, R-ийг багасгана. Салхи зөвшөөрөгдөх хэмжээнээс давбал ажлыг зогсооно (том талбайтай ачаанд бага хурдад). Эхлээд 0.1–0.2 м туршилтын өргөлт хийж тоормос, тогтворжилтыг шалгана. Ачааны доор, эсрэг жингийн эргэх бүсэд хүн оруулахгүй; ачааг чиглүүлэх татлагаар удирдана; цахилгааны шугамаас аюулгүй зай баримтална; дохиочинтой нэг дохионы системээр ажиллана.",
    steps: ["Ачаа, хөрс, дэвсгэр, салхийг үнэлж өргөлтийн төлөвлөгөө гаргана", "Тулгуурыг сонгож суулгаж, LMI-д бодит тохиргоог оруулна", "L, θ, салааг сонгож диаграммаас даацыг шалгана", "Туршилтын өргөлт хийж, ачааг өргөнө", "Эргүүлж (ZV эсвэл хүлээж) савлалтыг намдаана", "Ачааг зорилтод буулгаж дүгнэнэ"],
    params: [
      { k: "ld", n: "Ачаа", opts: Object.entries(CL).map(([a, o]) => [a, o.n]), v: "blk" },
      { k: "out", n: "Тулгуур", opts: Object.entries(CO).map(([a, o]) => [a, o.n]), v: "full" },
      { k: "lmi", n: "LMI тохиргоо", opts: [["auto", "Мэдрэгчээр"], ["full", "Гараар: бүрэн"], ["mid", "Гараар: дунд"], ["min", "Гараар: хураасан"]], v: "auto" },
      { k: "cw", n: "Эсрэг жин", opts: [[0, "0 т"], [6, "6 т"], [12, "12 т"]], v: 12 },
      { k: "m", n: "Полиспастын салаа m", opts: [[1, "1"], [2, "2"], [3, "3"], [4, "4"], [6, "6"], [8, "8"]], v: 4 },
      { k: "L", n: "Сумны урт L", u: "м", min: 10.8, max: 40, step: 0.1, v: 12 },
      { k: "th", n: "Сумны өнцөг θ", u: "°", min: 0, max: 82, step: 0.5, v: 20 },
      { k: "sl", n: "Эргэлтийн зорилт φ", u: "°", min: -180, max: 180, step: 5, v: 150 },
      { k: "ws", n: "Эргэлтийн хурд", u: "эрг/мин", min: 0.5, max: 2, step: 0.1, v: 1.2 },
      { k: "zv", n: "ZV хэлбэржүүлэгч", bool: true, v: false },
      { k: "wv", n: "Салхи v₁₀", u: "м/с", min: 0, max: 20, step: 0.5, v: 5 },
      { k: "wd", n: "Салхины чиглэл", u: "°", min: 0, max: 345, step: 15, v: 0 },
      { k: "gr", n: "Хөрс", opts: Object.entries(CGR).map(([a, o]) => [a, o.n]), v: "grav" },
      { k: "pad", n: "Дэвсгэр", opts: Object.entries(CPD).map(([a, o]) => [a, o.n]), v: "m" },
      { k: "cv", n: "График", opts: [["dg", "Ачааны диаграмм"], ["sw", "Савлалт – хугацаа"]], v: "dg" },
    ],
    actions: [{ k: "set", n: "Тулгуур суулгах", icon: "play" }, { k: "tst", n: "Туршилтын өргөлт 0.2 м", icon: "rec" }, { k: "up", n: "Өргөх 3 м", pri: true, icon: "play" }, { k: "slew", n: "Эргүүлэх → φ", icon: "play" },
      { k: "down", n: "Буулгах", icon: "play" }, { k: "stop", n: "Зогсоох", icon: "stop" }, { k: "byp", n: "LMI-г тойрох", icon: "x" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "R, м", y: "Q, т", type: "line", series: [{ n: "Бүтэц" }, { n: "Тогтворжилт" }, { n: "Диаграмм" }, { n: "Ачаа" }] },
    cols: ["Үйлдэл", "R, м", "Брутто, т", "Диаграмм, т", "Ашиглалт", "Тайлбар"],
    get view() { return fitV(X, [1.8, 12.5, 16.5], [0.8, 2.4, -0.6], 1.3, 0.95); },
    reset() { seed = newSeed(); rn = rng(seed); os = 0; oc = keyT(CO, P.out, "full"); ext = 1.25; jack = 0; slewEnd = false; La = num(P.L, CC.L0, CC.L1, 12); tha = num(P.th, 0, 82, 20) * D2R; phi = PICK.f * D2R; mv.on = false; gv = 0; sett = 0; tipped = false; tipA = 0; nOp = 0; F.byp = 0; F.lmi = 0;
      relay(); rest(); initTip(); const p = prm(); evalLive(p); pose(p); bdKey = ""; lbKey = ""; setChart(); X.result(null); },
    onParam(k) {
      const p = prm();
      if (k === "ld") { relay(); rest(); X.note("Шинэ ачааг дэгээнд уяв (авах цэг дээр)"); X.step(0); }
      if (k === "out" && os === 2 && P.out !== oc) X.note("Тулгуурын шинэ тохиргоо — «Тулгуур суулгах» дарж дахин суулгана");
      if (k === "lmi") { if (os === 2 && Object.hasOwn(CO, String(P.lmi)) && P.lmi !== oc) { X.note("LMI-ийн тохиргоо бодит тулгууртай ТОХИРОХГҮЙ — хамгаалалт буруу диаграммаар ажиллана!", true); F.cfgBad = F.cfgBad || CO[P.lmi].b > CO[oc].b; } X.step(1); }
      if (k === "L" || k === "th" || k === "m" || k === "cw") X.step(2);
      if (k === "gr" || k === "pad" || k === "wv") X.step(0);
      evalLive(p); bdKey = ""; lbKey = ""; if (k !== "ws" && k !== "zv" && k !== "sl") setChart(); pose(p);
    },
    onAction(k) {
      const p = prm();
      if (tipped && k !== "chk") { X.note("Кран хөмөрсөн — «Эхнээс» дарна уу", true); return; }
      if (k === "set") { if (susp) { X.note("Ачаа өлгөөтэй үед тулгуурыг өөрчлөхийг хориглоно", true); return; } if (mv.on) return; oc = keyT(CO, P.out, "full"); os = 1; X.step(1); }
      else if (k === "byp") { F.byp++; X.row(["LMI тойрох", nf(live.R, 1), nf(live.Wg, 2), nf(ch.q, 2), nf(live.util * 100, 0) + " %", "ХОРИГЛОСОН: түлхүүр зөвхөн ачаагүй угсралтад"]); X.note("LMI-г ачаатай үед тойрохыг хориглоно — хязгаарлагч таны амь, хүрээлэн буй хүмүүсийн хамгаалалт", true); }
      else if (k === "tst" || k === "up") {
        if (os !== 2) { X.note("Тулгуурыг бүрэн суулгаагүй байна — тулгуургүй өргөхийг хориглоно", true); return; }
        if (!att) { X.note("Дэгээнд ачаа уягдаагүй (ачааг тавьсан). Шинэ ачааг сонгоно уу."); return; }
        if (!susp) { tipXY(_t2); const dd = Math.hypot(_t2[0] - lx, _t2[1] - ly); if (dd > 0.6) { X.note(`Ташуу татлага: дэгээ ачааны төвөөс ${nf(dd, 2)} м зөрүүтэй — R, φ-г тааруулна уу`, true); return; }
          if (live.uFull >= 1) { F.lmi++; nOp++; X.row(["LMI таслалт", nf(live.R, 1), nf(gross(p), 2), nf(ch.q, 2), nf(live.uFull * 100, 0) + " %", "Ачааг газраас салгахыг хориглов (брутто бүтэн ачаагаар)"]); X.note(`LMI: ${nf(live.uFull * 100, 0)} % — ачааг өргөхийг хориглов. R-ийг багасгах, тулгуур/эсрэг жин/салааг өөрчлөх`, true); return; } }
        if (k === "up" && !F.tlift) { F.noTest = true; X.note("Туршилтын өргөлтгүйгээр өргөж байна — дадлагын алдаа", true); }
        ht = k === "tst" ? 0.2 : 3.0; hold = k === "tst" ? 0 : -1; X.step(3);
      }
      else if (k === "down") { if (!att) return; ht = 0; hold = -1; }
      else if (k === "slew") { if (os !== 2) { X.note("Тулгуургүй эргүүлэхийг хориглоно", true); return; } if (att && !susp) { X.note("Ачаа газарт уягдсан байна — чирэхгүй: эхлээд өргөнө үү", true); return; }
        if (mv.on) { X.note("Эргэж байна…"); return; } if (planSlew(p)) { F.resid = NaN; swT = 0; if (P.cv === "sw") X.plotClear(); X.step(4); } }
      else if (k === "stop") { if (mv.on) { mv.on = false; opRow("Яаралтай зогсолт", "Эргэлт гэнэт зогсов → савлалт"); } ht = NaN; hold = -1; }
      else if (k === "chk") checks();
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05); if (!(st > 0)) return; const p = prm();
      if (tipped) { if (tipA < 0.11) { tipA = Math.min(0.11, tipA + st * 0.25); pose(p); } if (I._g(st)) drawBoard(p); return; }
      // салхины шуурга (OU процесс, seed-тэй)
      gv += (-gv / 6) * st + 0.35 * Math.sqrt(st) * rn.g(); gv = clamp(gv, -1, 1); cups.rotation.y += st * live.vh * 1.8;
      // тулгуур суулгах
      if (os === 1) { const bt = CO[oc].b; if (Math.abs(ext - bt) > 1e-3) ext += clamp(bt - ext, -0.8 * st, 0.8 * st); else if (jack < 1) jack = Math.min(1, jack + 0.5 * st); else { os = 2; opRow("Тулгуур", `${CO[oc].n} суулгав, дугуй газраас салсан`); evalLive(p); bdKey = ""; setChart(); } }
      // сумны хөдөлгөөн (LMI ба тогтворжилтоор хязгаарлагдана)
      live.blk = ""; let mvB = false;
      if (Math.abs(La - p.L) > 0.005) { const dl = clamp(p.L - La, -0.6 * st, 0.6 * st); if (stepBoom(p, dl, 0)) mvB = true; else live.blk = "СУМ СУНГАХ ХОРИГЛОГДСОН"; }
      if (Math.abs(tha - p.th) > 0.0005) { const dth = clamp(p.th - tha, -1.5 * D2R * st, 1.5 * D2R * st); if (stepBoom(p, 0, dth)) mvB = true; else live.blk = dth < 0 ? "СУМ БУУЛГАХ ХОРИГЛОГДСОН" : "СУМ ӨРГӨХ ХОРИГЛОГДСОН"; }
      // дэд алхмууд: эргэлт, өргөлт, дүүжин
      const n = 4, h = st / n, ml = (LD().m + CC.sling) * 1000, hang = CC.hang + LD().d[1], vH = CC.vr / p.m;
      for (let s = 0; s < n; s++) {
        if (mv.on) { mv.t += h; phi = slewAt(mv.t); if (mv.t >= mv.T) { mv.on = false; phi = mv.p0 + mv.sg * mv.D; phi = Math.atan2(Math.sin(phi), Math.cos(phi)); slewEnd = true; mv.t = 0; } }
        if (att) {
          let yb = Hj() - rope - hang;
          if (Number.isFinite(ht)) {
            if (!susp) { if (ht > 0) { if (live.uFull >= 1) { ht = NaN; hold = -1; live.blk = "ӨРГӨЛТ ХОРИГЛОГДСОН"; F.lmi++; X.note(`LMI: ${nf(live.uFull * 100, 0)} % — ачааг газраас салгахыг хориглов (өргөлт зогсов)`, true); } else { susp = true; tipXY(_t2); ux = lx - _t2[0]; uy = ly - _t2[1]; vx = vy = 0; } } else ht = NaN; }
            if (susp && Number.isFinite(ht)) { const dy = ht - yb;
              if (dy > 0 && (live.util >= 1 || rope <= 1.25)) { live.blk = live.util >= 1 ? "ӨРГӨЛТ ХОРИГЛОГДСОН" : "A2B"; if (hold >= 0) { hold = -1; X.note("Туршилтын өргөлт таслагдлаа (LMI/A2B) — ачааг буулгаж, тохиргоог шалгана уу", true); } }
              else if (Math.abs(dy) > 0.002) rope -= clamp(dy, -vH * h, vH * h); else if (hold < 0) ht = NaN; }
            yb = Hj() - rope - hang;
          }
          if (susp && yb <= 0.002 && (ht === 0 || yb < -0.01)) { susp = false; tipXY(_t2); lx = _t2[0] + ux; ly = _t2[1] + uy; ux = uy = vx = vy = 0; ht = NaN; hold = -1; landed(); }
        }
        tipXY(_t2); const nvx = (_t2[0] - tpx) / h, nvy = (_t2[1] - tpy) / h, ax = (nvx - tvx) / h, ay = (nvy - tvy) / h; tpx = _t2[0]; tpy = _t2[1]; tvx = nvx; tvy = nvy;
        if (susp && att) { const w2 = GV / Math.max(1, rope), c = 2 * 0.012 * Math.sqrt(w2), q = 0.5 * 1.25 * live.vh * live.vh * LD().Ac / ml;
          vx += (-w2 * ux - clamp(ax, -40, 40) - c * vx + q * Math.cos(p.wd)) * h; vy += (-w2 * uy - clamp(ay, -40, 40) - c * vy + q * Math.sin(p.wd)) * h; ux += vx * h; uy += vy * h;
          if (!Number.isFinite(ux + uy + vx + vy)) { ux = uy = vx = vy = 0; } }
      }
      if (!susp && att) rest();
      if (live.blk && live.blk !== wasBlk && att && susp) F.lmi++;
      wasBlk = live.blk;
      // туршилтын өргөлтийг барих
      if (hold >= 0 && susp && !Number.isFinite(ht)) { hold += st; if (hold >= 3) { hold = -1; F.tlift = true; opRow("Туршилтын өргөлт", `0.2 м-т 3 с барив: тоормос, тулгуур хэвийн${live.marg < 1.5 ? " — нөөц бага!" : ""}`); X.step(3); } }
      // эргэлтийн дараах үлдэгдэл савлалт: далайц = √(u'² + (v/ω)²) (салхины статик шилжилтээс)
      if (slewEnd) { slewEnd = false; if (susp && att) { const w = Math.sqrt(GV / Math.max(1, rope)), qs = 0.5 * 1.25 * live.vh * live.vh * LD().Ac / ml / (w * w), ex = ux - qs * Math.cos(p.wd), ey = uy - qs * Math.sin(p.wd);
        F.resid = Math.sqrt(ex * ex + ey * ey + (vx * vx + vy * vy) / (w * w)); opRow("Эргэлт дууссан", `Үлдэгдэл савлалт ${nf(F.resid, 2)} м${mv.zv ? " (ZV)" : ""}, T = ${nf(TAU / w, 1)} с`); } }
      // хөрсний суулт
      evalLive(p); const pa = GR().q; let pm = 0, im = 0; for (let i = 0; i < 4; i++) if (live.pk[i] > pm) { pm = live.pk[i]; im = i; }
      if (os === 2 && pm > pa) { if (sett < 0.004) X.note(`Тулгуурын дэвсгэр сууж байна: ${nf(pm, 0)} кПа > ${pa} кПа — ачааг буулгаж, том дэвсгэр тавина уу`, true);
        sett = Math.min(0.25, sett + 0.012 * (pm / pa - 1) * st); const o = OUT[im], le = Math.hypot(o.x, ext) || 1; sdx = o.x / le; sdy = o.s * ext / le; }
      if (att && susp) { F.maxU = Math.max(F.maxU, live.util); F.maxW = Math.max(F.maxW, live.vh / live.va); F.maxP = Math.max(F.maxP, pm / pa); }
      if (live.q < live.Wg || live.q <= 0) doTip();
      pose(p);
      if (P.cv === "sw" && susp && att && I._s(st)) { swT += 0.125; const c = Math.cos(phi), s = Math.sin(phi); X.plot(0, +swT.toFixed(2), +(-ux * s + uy * c).toFixed(3)); X.plot(1, +swT.toFixed(2), +(ux * c + uy * s).toFixed(3)); }
      if (mvB && I._c(st) && P.cv !== "sw") setChart();
      if (I._g(st)) { drawBoard(p); drawPads(); }
    },
    _g: gate(5), _s: gate(8), _c: gate(2),
    read() { const p = prm(); return [
      ["Радиус R / өндөр H", `${nf(live.R, 1)} / ${nf(live.H, 1)}`, "м"], ["Брутто ачаа / диаграмм", `${nf(live.Wg, 2)} / ${nf(ch.q, 2)}`, "т"], ["Ашиглалт (LMI)", nf(live.util * 100, 0), "%"],
      ["Канатын татлага S", nf(live.S, 2), "т"], ["Салхи оройд / зөвшөөрөх", `${nf(live.vh, 1)} / ${nf(live.va, 1)}`, "м/с"], ["Тулгуурын их урвал / даралт", `${nf(Math.max(...live.Rx), 1)} т / ${nf(Math.max(...live.pk), 0)}`, "кПа"],
      ["Савлалт / үе T", `${nf(live.swing, 2)} м / ${nf(TAU * Math.sqrt(Math.max(1, rope) / GV), 1)} с`], ["Хөмрөлтийн нөөц", nf(Math.min(99, live.marg), 2), "×"]]; },
    busy: () => { if (tipped) return false; const p = prm(); return mv.on || os === 1 || (Number.isFinite(ht) && !live.blk) || hold >= 0 || ((Math.abs(La - p.L) > 0.01 || Math.abs(tha - p.th) > 0.001) && !live.blk) || (susp && att && Math.hypot(vx, vy) > 0.05); },
    snap: () => ({ seed, os, oc, ext: +ext.toFixed(3), jack: +jack.toFixed(3), La: +La.toFixed(3), tha: +tha.toFixed(4), phi: +phi.toFixed(4), rope: +rope.toFixed(3), susp, att, lx: +lx.toFixed(3), ly: +ly.toFixed(3), lyaw: +lyaw.toFixed(3),
      u: [ux, uy, vx, vy].map((v) => +v.toFixed(4)), ht: Number.isFinite(ht) ? ht : null, hold: +hold.toFixed(2), mv: mv.on ? { t: mv.t, p0: mv.p0, D: mv.D, sg: mv.sg, ta: mv.ta, tc: mv.tc, vp: mv.vp, a: mv.a, Td: mv.Td, zv: mv.zv, T: mv.T } : null,
      sett: +sett.toFixed(4), sd: [sdx, sdy], tipped, F: { ...F }, nOp }),
    load(o) {
      if (!o || typeof o !== "object") return; const sd = (o.seed >>> 0) || seed; if (sd !== seed) { seed = sd; rn = rng(seed); }
      if (keyT(CL, P.ld, "blk") !== ldK) relay();
      os = [0, 1, 2].includes(o.os) ? o.os : 0; oc = keyT(CO, o.oc, "full"); ext = num(o.ext, 0.9, 3.7, 1.25); jack = num(o.jack, 0, 1, 0);
      La = num(o.La, CC.L0, CC.L1, La); tha = num(o.tha, 0, 82 * D2R, tha); phi = num(o.phi, -10, 10, phi); rope = num(o.rope, 1.2, 50, rope); susp = !!o.susp; att = o.att !== false;
      lx = num(o.lx, -45, 45, lx); ly = num(o.ly, -45, 45, ly); lyaw = num(o.lyaw, -10, 10, 0); const u = arrN(o.u, 4, -20, 20); [ux, uy, vx, vy] = [u[0] || 0, u[1] || 0, u[2] || 0, u[3] || 0];
      ht = o.ht == null ? NaN : num(o.ht, 0, 3, NaN); hold = num(o.hold, -1, 3, -1);
      if (o.mv && typeof o.mv === "object") { const m = o.mv; Object.assign(mv, { on: true, t: num(m.t, 0, 600, 0), p0: num(m.p0, -10, 10, phi), D: num(m.D, 0, Math.PI, 0), sg: m.sg === -1 ? -1 : 1, ta: num(m.ta, 0, 60, 1), tc: num(m.tc, 0, 600, 0), vp: num(m.vp, 0, 1, 0.1), a: num(m.a, 0.001, 1, CC.alf), Td: num(m.Td, 0, 30, 1), zv: !!m.zv, T: num(m.T, 0, 900, 1) }); } else mv.on = false;
      sett = num(o.sett, 0, 0.25, 0); const s2 = arrN(o.sd, 2, -1, 1); sdx = s2[0] || 0; sdy = s2[1] || 0; tipped = !!o.tipped; if (tipped) { tipA = 0.11; evalLive(prm()); tipEdge(); }
      const f = o.F && typeof o.F === "object" ? o.F : {}; F.tlift = !!f.tlift; F.byp = num(f.byp, 0, 1e4, 0) | 0; F.maxU = num(f.maxU, 0, 99, 0); F.maxW = num(f.maxW, 0, 99, 0); F.maxP = num(f.maxP, 0, 99, 0); F.resid = f.resid == null ? NaN : num(f.resid, 0, 99, NaN);
      F.done = !!f.done; F.lmi = num(f.lmi, 0, 1e4, 0) | 0; F.dist = f.dist == null ? NaN : num(f.dist, 0, 999, NaN); F.noTest = !!f.noTest; F.cfgBad = !!f.cfgBad; nOp = num(o.nOp, 0, 1e5, 0) | 0;
      initTip(); const p = prm(); evalLive(p); pose(p);   // самбар/шошго түлхүүрээрээ (төлөв өөрчлөгдсөн үед л) дахин зурагдана
    },
    dispose() { if (ldM) kill(ldM); yt.dispose(); bgeo.dispose(); wg.dispose(); OUT.forEach((o) => { o.lb.tex.dispose(); o.lb.sp.material.dispose(); }); },
  };
  function landed() { const d = LD(), tx = d.R * Math.cos(d.f * D2R), ty = d.R * Math.sin(d.f * D2R), dd = Math.hypot(lx - tx, ly - ty); F.dist = dd;
    if (dd <= 0.5) { F.done = true; att = false; opRow("Байршуулав", `Зорилтоос ${nf(dd, 2)} м — стропыг тайлав`); X.step(5); } else opRow("Буулгав", `Зорилтоос ${nf(dd, 2)} м зөрүүтэй`); }
  relay(); rest(); initTip(); pose(prm());
  return I;
};

/* ======================= lshyd — Load-sensing гидросистем: LS насос, компенсатортой секцүүд, урсгал хуваах, дизелийн чадлын хязгаар ======================= */
// 20 т ангиллын экскаватор (сургалтын утга). p — бар, Q — л/мин, P — кВт (= p·Q/600). Секцийн урсгал Q = C_d·A·√(2Δp/ρ) = 0.591·A[мм²]·√Δp[бар]
// (C_d = 0.65, ρ = 870 кг/м³). Насос V_max = 140 см³/эрг, η_v = 0.95, η_t = 0.88. Тос 250 л: C = 413 кДж/К, хөргөгч k = 1.4 кВт/К.
const HY = { Pr: 110, nr: 2000, Vp: 140, ev: 0.95, et: 0.88, Qlk: 4, Paux: 5, kq: 0.591, C: 413, kc: 1.4, Tw: 85, isw: 8.3 };
const HSc = [
  { n: "Сум", Amax: 60, Ah: 0.02262, Ar: 0.01127, st: 1.2, c: "#2563eb" },
  { n: "Иш", Amax: 56, Ah: 0.01327, Ar: 0.00691, st: 1.5, c: "#16a34a" },
  { n: "Эргэлт", Amax: 42, Vm: 1.4, c: "#d97706" },
];
const hPav = (n) => HY.Pr * Math.pow(n / HY.nr, 0.9);
// ачааллын даралт (бар): сум өргөх/буулгах, иш татах/түлхэх, эргэлт (хурдатгалын үед инерцийн даралт ихэснэ)
const hPL = (i, x, mb, ton) => (i === 0 ? (x >= 0 ? 115 + 35 * mb : 38) : i === 1 ? (x >= 0 ? 150 + 25 * mb : 95) : 85 + 115 * Math.exp(-ton / 2.5));
const HO = { A: [0, 0, 0], pL: [0, 0, 0], Q: [0, 0, 0], dps: [0, 0, 0], stall: [false, false, false], pLS: 0, pP: 0, QP: 0, Qmax: 0, Plim: 0, Pin: 0, Pout: 0, Puse: 0, Pthr: 0, Pls: 0, Plk: 0, Ppump: 0, heat: 0, eta: 0, sat: false, lim: "", n: 2000, lug: false, act: 0 };
let _hs = null;
function hFlow(o, S, pP) { let q = 0; const dpc = 0.85 * S.dls;
  for (let i = 0; i < 3; i++) { let Qi = 0, dp = 0; if (o.A[i] > 0 && !o.stall[i]) { const k = HY.kq * o.A[i];
      if (S.sys === "post") { if (o.pL[i] <= o.pLS + 1e-6) { dp = Math.max(0, pP - o.pLS); Qi = k * Math.sqrt(dp); } }
      else { dp = clamp(pP - o.pL[i], 0, dpc); Qi = k * Math.sqrt(dp); } }
    o.Q[i] = Qi; o.dps[i] = dp; q += Qi; }
  return q + HY.Qlk; }
const hQav = (o, p) => Math.min(o.Qmax, 600 * HY.et * o.Plim / Math.max(1, p));
// насос–хуваарилагчийн тогтсон төлөв: S = {sys, dls, pc, pl, nset, mb, x[3], s[3], ton}
function hSolve(o, S) {
  let n = S.nset; o.lug = false;
  for (let pass = 0; pass < 2; pass++) {
    o.Qmax = HY.Vp * n / 1000 * HY.ev; o.Plim = S.pl / 100 * hPav(S.nset); let pLS = 0, act = 0;
    for (let i = 0; i < 3; i++) { const x = S.x[i], ax = Math.abs(x), A = ax > 8 ? HSc[i].Amax * Math.pow((ax - 8) / 92, 1.3) : 0; o.A[i] = A; o.pL[i] = hPL(i, x, S.mb, S.ton);
      o.stall[i] = i < 2 && A > 0 && ((x > 0 && S.s[i] >= 1) || (x < 0 && S.s[i] <= 0)); if (A > 0) { act++; pLS = Math.max(pLS, o.stall[i] ? S.pc : o.pL[i]); } }
    o.act = act; o.pLS = act ? Math.min(pLS, S.pc - S.dls) : 0;
    if (!act) { o.pP = S.dls; o.QP = hFlow(o, S, o.pP); o.sat = false; o.lim = ""; }
    else { const pHi = o.pLS + S.dls; o.QP = hFlow(o, S, pHi);
      if (o.QP <= hQav(o, pHi)) { o.pP = pHi; o.sat = false; o.lim = ""; }
      else { let lo = S.sys === "post" ? o.pLS : 0, hi = pHi; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (hFlow(o, S, m) > hQav(o, m)) hi = m; else lo = m; }
        o.pP = lo; o.QP = hFlow(o, S, lo); o.sat = true; o.lim = hQav(o, lo) < o.Qmax - 0.5 ? "чадал" : "Q_max"; } }
    o.Pin = o.pP * o.QP / (600 * HY.et) + HY.Paux;
    if (pass === 0 && o.Pin > hPav(S.nset) + 1e-6) { n = S.nset * clamp(1 - 0.5 * (o.Pin / hPav(S.nset) - 1), 0.75, 1); o.lug = true; continue; }
    break;
  }
  o.n = n; let Pu = 0, Ps = 0, Pt = 0;
  for (let i = 0; i < 3; i++) if (o.Q[i] > 0) { Pu += o.pL[i] * o.Q[i] / 600; Ps += o.dps[i] * o.Q[i] / 600; Pt += (o.pP - o.pL[i]) * o.Q[i] / 600; }
  o.Pout = o.pP * o.QP / 600; o.Puse = Pu; o.Pls = Ps; o.Pthr = Math.max(0, Pt - Ps); o.Plk = o.pP * HY.Qlk / 600; o.Ppump = o.Pin - HY.Paux - o.Pout; o.heat = o.Pin - HY.Paux - Pu; o.eta = o.Pin - HY.Paux > 0.1 ? Pu / (o.Pin - HY.Paux) : 0;
  return o;
}
// даралтын өнгө (шугаман RGB): 0 — цэнхэр, 100 — ногоон, 200 — шар, 350 бар — улаан
const PCOL = [[0, 0.11, 0.30, 0.85], [100, 0.10, 0.65, 0.55], [200, 0.95, 0.75, 0.10], [350, 0.85, 0.10, 0.10]];
function pColor(c, p) { let k = 1; while (k < PCOL.length - 1 && p > PCOL[k][0]) k++; const a = PCOL[k - 1], b = PCOL[k], u = clamp((p - a[0]) / (b[0] - a[0]), 0, 1);
  c.setRGB(lerp(a[1], b[1], u) ** 2.2, lerp(a[2], b[2], u) ** 2.2, lerp(a[3], b[3], u) ** 2.2); }

M.lshyd = (X) => {
  const P = X.p, S = { sys: "post", dls: 20, pc: 330, pl: 90, nset: 2000, mb: 1, x: [0, 0, 0], s: [0.3, 0.3, 0], ton: 0 }, o = HO;
  const prm = () => { S.sys = P.sys === "pre" ? "pre" : "post"; S.dls = num(P.dls, 10, 35, 20); S.pc = num(P.pc, 250, 350, 330); S.pl = num(P.pl, 50, 110, 90); S.nset = [1400, 1700, 2000].includes(+P.rpm) ? +P.rpm : 2000;
    S.mb = num(P.mb, 0, 3, 1); S.x[0] = num(P.x1, -100, 100, 0); S.x[1] = num(P.x2, -100, 100, 0); S.x[2] = num(P.x3, -100, 100, 0); return S; };
  let sw = 0, To = 25, Tmax = 25, tS = 0, rec = { uns: null, post: null, pre: null, pw: null, stall: false }, nRec = 0, smokeA = 0;
  /* ---- стенд ---- */
  X.add(X.box(15.6, 0.12, 7.0, "#4b5563", { m: 0.4, r: 0.6 }), 0, 0, 0);
  const steel = X.mat("#9ca3af", { m: 0.7, r: 0.35 }), dark = X.mat("#1f2937", { r: 0.6 }), yel = X.mat("#f2b705", { m: 0.3, r: 0.45 });
  const ad = (m, x, y, z) => { m.position.set(x, y, z); X.g.add(m); return m; };
  // дизель + насос
  X.tag(ad(X.rbox(2.2, 1.5, 1.5, 0.1, "#475569", { m: 0.4, r: 0.5 }), -6.1, 0.12, -1.6), "Дизель хөдөлгүүр 110 кВт / 2000 эрг/мин (сургалтын утга) — насосны хөтлөгч");
  ad(X.rbox(2.0, 0.45, 1.2, 0.08, "#b91c1c", { r: 0.5 }), -6.1, 1.62, -1.6); const exh = ad(X.cyl(0.11, 0.11, 1.5, "#52525b", { m: 0.6 }), -6.7, 2.0, -2.0);
  ad(cylA(X, 0.22, 0.6, steel, "x", 14), -4.75, 0.82, -1.6);
  const pump = ad(cylA(X, 0.5, 1.3, X.mat("#64748b", { m: 0.6, r: 0.35 }), "x", 24), -3.85, 0.82, -1.6); X.tag(pump, "Хувьсах эзэлхүүнтэй тэнхлэгийн поршент насос: V = 0…140 см³/эрг (налуу дискээр)");
  const swash = new T.Group(); swash.position.set(-4.35, 0.82, -1.6); X.g.add(swash); swash.add(cylA(X, 0.46, 0.07, X.mat("#f59e0b", { m: 0.5, r: 0.3 }), "x", 24)); X.tag(swash.children[0], "Налуу диск: өнцөг α ~ насосны эзэлхүүн (урсгал)");
  const reg = ad(X.rbox(0.8, 0.45, 0.6, 0.05, "#7c3aed", { r: 0.5 }), -3.8, 1.3, -1.6); X.tag(reg, "Насосны зохицуулагч: LS (Δp_LS), даралтын таслалт (p_c), чадлын хязгаарлагч (p·Q ≤ P)");
  const regP = ad(X.cyl(0.08, 0.08, 0.35, "#e5e7eb", { m: 0.9 }), -3.55, 1.72, -1.6);
  // сав, хөргөгч
  X.tag(ad(X.rbox(2.0, 1.6, 1.6, 0.08, "#334155", { r: 0.5 }), -6.1, 0.12, 1.8), "Тосны сав 250 л (ISO VG 46)");
  ad(X.box(0.06, 0.9, 0.3, "#38bdf8", { op: 0.75 }), -5.08, 0.45, 1.8);
  X.tag(ad(X.box(0.35, 1.5, 1.5, "#94a3b8", { m: 0.5 }), -3.5, 0.12, 2.0), "Тосны хөргөгч (агаар) k ≈ 1.4 кВт/К");
  const fan = ad(cylA(X, 0.6, 0.06, dark, "x", 6), -3.25, 0.87, 2.0);
  // хуваарилагч: оролтын секц + 3 секц + төгсгөл
  X.tag(ad(X.box(0.5, 1.0, 1.2, "#475569", { m: 0.5 }), -0.5, 0.12, -0.4), "Оролтын секц (P, T, LS порт)");
  const SX = [0.1, 0.8, 1.5], spools = [], comps = [];
  SX.forEach((x, i) => { X.tag(ad(X.box(0.62, 1.0, 1.2, HSc[i].c, { m: 0.35, r: 0.45 }), x, 0.12, -0.4), `${HSc[i].n}-ын секц: ороох золотник (A ~ хөшүүрэг) + даралтын компенсатор`);
    spools.push(ad(cylA(X, 0.07, 0.9, steel, "z", 10), x, 0.55, 0.45)); comps.push(ad(X.cyl(0.14, 0.14, 0.3, "#e2e8f0", { m: 0.7 }), x, 1.12, -0.4)); });
  ad(X.box(0.4, 1.0, 1.2, "#475569", { m: 0.5 }), 2.0, 0.12, -0.4);
  // гүйцэтгэх механизм
  const CY = [], CZ = [-2.4, -0.9];
  CZ.forEach((z, i) => { const br = ad(cylA(X, 0.34, 2.6, X.mat("#334155", { m: 0.5, r: 0.4 }), "x", 18), 4.7, 0.62, z); X.tag(br, i ? "Ишний цилиндр Ø130/90, явалт 1.5 м" : "Сумны 2 цилиндр Ø120/85 (нэгээр үзүүлэв), явалт 1.2 м");
    const rod = ad(cylA(X, 0.17, 2.4, X.mat("#e5e7eb", { m: 0.95, r: 0.12 }), "x", 12), 6.0, 0.62, z); const wt = ad(X.box(0.6, 0.6, 0.7, "#78716c", { r: 0.8 }), 7.4, 0.32, z); CY.push({ rod, wt }); });
  const swG = new T.Group(); swG.position.set(5.6, 0.12, 1.6); X.g.add(swG); const ring = X.cyl(1.2, 1.2, 0.18, "#6b7280", { m: 0.6, r: 0.4 }); swG.add(ring); X.tag(ring, "Эргэлтийн цагираг араа (i = 8.3)");
  for (let k = 0; k < 8; k++) { const t = X.box(0.25, 0.12, 0.25, "#f2b705"); t.position.set(Math.cos(k * TAU / 8) * 0.95, 0.18, Math.sin(k * TAU / 8) * 0.95); ring.add(t); }
  X.tag(ad(X.cyl(0.35, 0.35, 0.9, "#334155", { m: 0.5 }), 4.15, 0.12, 1.6), "Эргэлтийн гидромотор V_m = 1.4 л/эрг");
  // хөшүүрэг (джойстик)
  const sticks = [-0.2, 0.75, 1.7].map((x, i) => { ad(X.rbox(0.6, 0.3, 0.6, 0.06, "#111827"), x, 0.12, 2.8); const g = new T.Group(); g.position.set(x, 0.42, 2.8); X.g.add(g); const s = X.cyl(0.05, 0.05, 0.9, "#d1d5db", { m: 0.8 }); g.add(s); const kn = X.sphere(0.13, HSc[i].c); kn.position.y = 0.95; g.add(kn); X.tag(kn, `${HSc[i].n}-ын хөшүүрэг (−100…+100 %)`); return g; });
  // шугамууд: өнгө — даралт, урсгал — UV шилжилт
  const [scv, sc] = canvas(64, 8); sc.fillStyle = "#ffffff"; sc.fillRect(0, 0, 64, 8); sc.fillStyle = "#9ca3af"; sc.fillRect(0, 0, 18, 8); const stex = ctex(scv);
  const LN = [];
  function line(pts, r, tag) { let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
    const tx = stex.clone(); tx.needsUpdate = true; tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(Math.max(1, len / 0.5), 1);
    const m = new T.MeshStandardMaterial({ color: 0xffffff, map: tx, roughness: 0.35, metalness: 0.2 }), mesh = X.tube(pts, r, m, { seg: 64 }); X.g.add(mesh); X.tag(mesh, tag); const L2 = { mesh, m, tx, len, r }; LN.push(L2); return L2; }
  const lSuc = line([[-5.2, 0.5, 1.2], [-4.6, 0.4, 0.2], [-4.2, 0.5, -1.0]], 0.11, "Сорох шугам (савнаас насос руу)");
  const lP = line([[-3.3, 0.9, -1.6], [-2.4, 1.3, -1.3], [-1.2, 1.1, -0.6], [-0.5, 0.7, -0.4]], 0.1, "Даралтын шугам P (насос → хуваарилагч)");
  const lLS = line([[0.8, 1.32, -0.4], [-0.6, 1.8, -0.7], [-2.6, 1.9, -1.4], [-3.8, 1.6, -1.6]], 0.045, "LS дохионы шугам: хамгийн их ачааллын даралт (shuttle хавхлагуудаар)");
  const lW = [line([[0.1, 0.55, -1.05], [1.8, 0.45, -2.0], [3.4, 0.62, -2.4]], 0.08, "Сумны цилиндрийн ажлын шугам"), line([[0.8, 0.5, -1.05], [2.2, 0.4, -1.2], [3.4, 0.62, -0.9]], 0.08, "Ишний цилиндрийн ажлын шугам"),
    line([[1.5, 0.55, 0.25], [2.8, 0.4, 1.2], [3.95, 0.5, 1.6]], 0.08, "Эргэлтийн моторын шугам")];
  const lT = line([[2.2, 0.55, -0.4], [2.4, 0.35, 0.9], [-1.0, 0.3, 1.3], [-3.3, 0.5, 2.0]], 0.1, "Буцах шугам T (хуваарилагч → хөргөгч → сав)");
  const lT2 = line([[-3.7, 0.5, 2.0], [-4.4, 0.5, 2.0], [-5.1, 0.6, 1.9]], 0.1, "Хөргөгчөөс сав руу");
  // утаа
  const NS = low() ? 120 : 260, spos = new Float32Array(NS * 3), sage = new Float32Array(NS).fill(9), sr = rng(31);
  const sgeo = new T.BufferGeometry(); sgeo.setAttribute("position", new T.BufferAttribute(spos, 3)); const smat = new T.PointsMaterial({ color: 0x27272a, size: 0.22, transparent: true, opacity: 0.45, depthWrite: false });
  const smoke = new T.Points(sgeo, smat); smoke.frustumCulled = false; X.g.add(smoke); for (let i = 0; i < NS; i++) spos[i * 3 + 1] = -50;
  // шошгууд
  const LB = [spriteLbl(1.9), spriteLbl(1.7), spriteLbl(1.6), spriteLbl(1.6), spriteLbl(1.6)];
  [[-3.85, 2.3, -1.6], [-1.6, 2.4, -0.9], [5.0, 2.1, -2.4], [5.0, 1.45, -0.9], [4.2, 1.9, 2.6]].forEach((q, i) => { LB[i].sp.position.set(...q); X.g.add(LB[i].sp); });
  const bd = board(X, 7.6, 3.6, { y: 1.1, px: 1024, bg: "#0b1220" }); X.add(bd.g, 1.6, 0, -4.8); X.tag(bd.scr.mesh, "p–Q диаграмм: насосны шинж (Q_max, p·Q = P, таслалт) ба ажлын цэг");
  shadow(X.g);
  /* ---- загвар ---- */
  let bdKey = "", lbKey = "";
  function drawBoard() {
    const key = [S.sys, S.dls, S.pc, S.pl, S.nset, nf(o.pP, 0), nf(o.QP, 0), nf(o.Q[0], 0), nf(o.Q[1], 0), nf(o.Q[2], 0), nf(To, 0), o.lug].join("|"); if (key === bdKey) return; bdKey = key;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, `p–Q: ${S.sys === "post" ? "дараах компенсатор" : "урьдчилсан компенсатор"} · n = ${nf(o.n, 0)} эрг/мин`, 20, 30, { f: FN(32, 800), c: "#f8fafc", mw: W - 40 });
      const pw = [], hy = [], cut = [[S.pc, 0], [S.pc, o.Qmax]];
      for (let p = 5; p <= 360; p += 5) hy.push([p, Math.min(300, 600 * HY.et * o.Plim / p)]);
      for (let p = 0; p <= S.pc; p += 5) pw.push([p, hQav(o, Math.max(1, p))]);
      const op = [[o.pP, o.QP]], ld = []; for (let i = 0; i < 3; i++) if (o.A[i] > 0) ld.push([o.pL[i], o.Q[i]]);
      const g = gplot(c, 8, 56, 520, H - 60, [{ pts: hy, c: "#475569", w: 2, dash: [6, 6] }, { pts: pw, c: "#38bdf8", w: 4 }, { pts: cut, c: "#ef4444", w: 3 }, { pts: op, c: "#facc15", line: false, dots: 11 }, { pts: ld, c: "#a3e635", line: false, dots: 7 }],
        { xr: [0, 360], yr: [0, 300], fs: 24, l: 72, b: 58, nx: 4, ny: 3, bg: "#0f172a", grid: "#1e293b", fg: "#94a3b8", xl: "p, бар", yl: "Q, л/мин", lc: "#cbd5e1" });
      if (o.act) { c.strokeStyle = "#facc15"; c.lineWidth = 3; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(g.sx(o.pLS), g.sy(o.QP)); c.lineTo(g.sx(o.pP), g.sy(o.QP)); c.stroke(); c.setLineDash([]); }
      let y = 84; const ln = (s, cc = "#e2e8f0", f = 28) => { txt(c, s, 546, y, { f: FN(f, 700), c: cc, mw: W - 560 }); y += 39; };
      ln(`p_P ${nf(o.pP, 0)} · p_LS ${nf(o.pLS, 0)} бар`, "#facc15", 30); ln(`Q_P ${nf(o.QP, 0)} / Q_max ${nf(o.Qmax, 0)} л/мин`);
      for (let i = 0; i < 3; i++) ln(`${HSc[i].n}: ${o.stall[i] ? "ТУЛСАН" : nf(o.Q[i], 0) + " л/мин"} @ ${nf(o.pL[i], 0)} бар`, o.A[i] > 0 ? HSc[i].c === "#2563eb" ? "#93c5fd" : HSc[i].c === "#16a34a" ? "#86efac" : "#fcd34d" : "#64748b");
      ln(o.sat ? `ХАНАЛТ: ${o.lim === "чадал" ? "p·Q = P хязгаар" : "насосны Q_max"}` : "Ханалтгүй (LS горим)", o.sat ? "#fb923c" : "#4ade80");
      ln(`P_орох ${nf(o.Pin, 1)} · ашигт ${nf(o.Puse, 1)} кВт`); ln(`η ${nf(o.eta * 100, 0)} % · дулаан ${nf(o.heat, 1)} кВт`, o.eta < 0.5 && o.act ? "#fca5a5" : "#e2e8f0");
      ln(`Тос ${nf(To, 1)} °C${To > HY.Tw ? " — ХЭТ ХАЛСАН" : ""}`, To > HY.Tw ? "#ef4444" : "#e2e8f0"); if (o.lug) ln("Дизель ачааллаас унав (lug)", "#ef4444");
    });
  }
  function drawLbl() {
    const key = [nf(o.pP, 0), nf(o.QP, 0), nf(o.pLS, 0), nf(o.Q[0], 0), nf(o.Q[1], 0), nf(o.Q[2], 0), nf(o.pL[0], 0), nf(o.pL[2], 0)].join("|"); if (key === lbKey) return; lbKey = key;
    LB[0].set([`p_P ${nf(o.pP, 0)} бар`, `Q ${nf(o.QP, 0)} л/мин`], "#7c3aed"); LB[1].set([`p_LS ${nf(o.pLS, 0)} бар`, `Δp ${nf(o.pP - o.pLS, 0)} бар`], "#ea580c");
    for (let i = 0; i < 3; i++) LB[2 + i].set([`${HSc[i].n} ${nf(o.pL[i], 0)} бар`, o.stall[i] ? "тулсан" : `${nf(o.Q[i], 0)} л/мин`], o.A[i] > 0 ? HSc[i].c : "#64748b");
  }
  // шугамын өнгө — даралт, бүдүүвч урсгалын хурд ~ Q (UV шилжилт)
  function flow(L2, p, q, dt) { pColor(L2.m.color, p); L2.tx.offset.x = (L2.tx.offset.x - dt * q * 0.008 * L2.tx.repeat.x / L2.len) % 1; }
  function visual(dt) {
    const a = o.QP / Math.max(1, HY.Vp * o.n / 1000 * HY.ev); swash.rotation.z = -0.35 * clamp(a, 0, 1); regP.position.y = 1.72 + 0.25 * clamp(o.pP / 350, 0, 1);
    for (let i = 0; i < 3; i++) { spools[i].position.z = 0.45 + 0.18 * S.x[i] / 100; comps[i].scale.y = 1 + 1.6 * clamp((o.pP - o.pL[i] - o.dps[i]) / 200, 0, 1); sticks[i].rotation.x = 0.45 * S.x[i] / 100; }
    for (let i = 0; i < 2; i++) { CY[i].rod.position.x = 4.9 + 1.7 * S.s[i]; CY[i].wt.position.x = 6.3 + 1.7 * S.s[i]; CY[i].wt.scale.y = i === 0 ? 0.6 + 0.3 * S.mb : 1; }
    swG.rotation.y = -sw / HY.isw; fan.rotation.x += dt * (To > 50 ? 18 : 6);
    // шугам: өнгө даралтаар, урсгалаар шилжинэ
    flow(lSuc, 1, o.QP, dt); flow(lP, o.pP, o.QP, dt); flow(lLS, o.pLS, o.act ? 6 : 0, dt); for (let i = 0; i < 3; i++) flow(lW[i], o.Q[i] > 0 || o.stall[i] ? (o.stall[i] ? S.pc : o.pL[i]) : 0, o.Q[i], dt); flow(lT, 4, o.QP, dt); flow(lT2, 2, o.QP, dt);
    // утаа
    const rate = (o.lug ? 1 : 0.15 + 0.4 * o.Pin / HY.Pr) * (low() ? 0.5 : 1); smat.color.setRGB(o.lug ? 0.02 : 0.25, o.lug ? 0.02 : 0.25, o.lug ? 0.02 : 0.27); smat.opacity = o.lug ? 0.75 : 0.35;
    for (let i = 0; i < NS; i++) { sage[i] += dt; if (sage[i] > 2.4) { if (sr() < rate * dt * 30) { spos[i * 3] = -6.7 + (sr() - 0.5) * 0.1; spos[i * 3 + 1] = 3.5; spos[i * 3 + 2] = -2.0 + (sr() - 0.5) * 0.1; sage[i] = 0; } else { spos[i * 3 + 1] = -50; sage[i] = 2.4 + sr(); } continue; }
      if (spos[i * 3 + 1] > -10) { spos[i * 3 + 1] += 0.9 * dt; spos[i * 3] += 0.35 * dt * (0.5 + sr()); spos[i * 3 + 2] += 0.1 * dt * (sr() - 0.5); } }
    sgeo.attributes.position.needsUpdate = true;
  }
  let pT = 0;
  function setChart() { X.plotClear(); pT = 0;
    if (P.cv === "pw") { X.chartCfg({ x: "", y: "кВт", type: "line", series: [{ n: "Чадал" }] }); bars(); return; }
    X.chartCfg({ x: "t, с", y: "Q, л/мин", type: "line", xr: null, yr: [0, 300], series: [{ n: "Насос Q_P", c: "#7c3aed" }, { n: "Сум", c: "#2563eb" }, { n: "Иш", c: "#16a34a" }, { n: "Эргэлт", c: "#d97706" }] }); }
  function bars() { X.bars([["Ашигтай", +o.Puse.toFixed(1), "#16a34a"], ["Золотник Δp", +o.Pls.toFixed(1), "#f59e0b"], ["Компенсатор", +o.Pthr.toFixed(1), "#dc2626"], ["Алдагдал (сул)", +o.Plk.toFixed(1), "#a855f7"], ["Насосны η", +Math.max(0, o.Ppump).toFixed(1), "#64748b"], ["Нэмэлт", HY.Paux, "#94a3b8"]]); }
  function record() {
    const act = o.A.filter((a) => a > 0).length; let kind = "";
    if (act && !o.sat) { rec.uns = { eta: o.eta }; kind = "ханалтгүй"; }
    if (act >= 2 && o.sat) {
      let SA = 0, SQ = 0; for (let i = 0; i < 3; i++) if (o.A[i] > 0 && !o.stall[i]) { SA += o.A[i]; SQ += o.Q[i]; }
      let dev = 0, hi = -1, hp = -1; for (let i = 0; i < 3; i++) if (o.A[i] > 0 && !o.stall[i]) { dev = Math.max(dev, Math.abs(o.Q[i] / Math.max(1e-6, SQ) - o.A[i] / SA)); if (o.pL[i] > hp) { hp = o.pL[i]; hi = i; } }
      const fr = hi >= 0 ? o.Q[hi] / Math.max(1e-6, SQ) / (o.A[hi] / SA) : 1;
      if (S.sys === "post") { rec.post = { dev }; kind = `ханалт: хуваалт ${dev < 0.03 ? "пропорциональ" : "пропорциональ бус"} (Δ ${nf(dev * 100, 1)} %)`; }
      else { rec.pre = { fr, hi }; kind = `ханалт: ${HSc[hi].n} (p_L их) ${nf(fr * 100, 0)} %-ийн хувь авав`; }
    }
    if (o.sat && o.lim === "чадал") { rec.pw = { pl: S.pl }; kind += kind ? ", чадлын хязгаар" : "чадлын хязгаар"; }
    if (o.stall.some((s) => s)) { rec.stall = true; kind += (kind ? ", " : "") + "төгсгөлд тулсан"; }
    nRec++; X.row([S.sys === "post" ? "Дараах (LUDV)" : "Урьдчилсан", S.x.map((v) => nf(v, 0)).join(" / "), `${nf(o.pP, 0)} / ${nf(o.pLS, 0)}`, o.Q.map((q) => nf(q, 0)).join(" / "), nf(o.QP, 0), nf(o.Pin, 1), nf(o.eta * 100, 0), kind || "—"]);
    X.step(2); if (o.sat) X.step(3);
  }
  function checks() {
    const ok = (b) => (b ? "✓" : "✗");
    const items = [[!!rec.uns, "Ханалтгүй LS горимд хэмжилт хийсэн (бүх секц Δp_LS-тэй, урсгал ачааллаас үл хамаарна)"],
      [!!rec.post && rec.post.dev < 0.03, `Дараах компенсатор: ханалтад урсгал золотникийн талбайд пропорциональ хуваагдсан${rec.post ? ` (Δ ${nf(rec.post.dev * 100, 1)} %)` : ""}`],
      [!!rec.pre && rec.pre.fr < 0.9, `Урьдчилсан компенсатор: ханалтад их ачаалалтай секц урсгалаа алдсан${rec.pre ? ` (${HSc[rec.pre.hi]?.n || ""} ${nf(rec.pre.fr * 100, 0)} %)` : ""}`],
      [!!rec.pw, "Дизелийн чадлын хязгаар (p·Q ≤ P) дээр ажлын цэгийг тогтоосон"], [Tmax <= HY.Tw, `Тосны температур ≤ ${HY.Tw} °C (хамгийн их ${nf(Tmax, 1)} °C)`]];
    const sc = items.filter((x) => x[0]).length;
    X.result(`<b>LS гидросистемийн дүгнэлт: ${sc}/${items.length}</b><br>` + items.map(([b, s]) => `${ok(b)} ${s}`).join("<br>") +
      `<br><small>Одоо: p_P = ${nf(o.pP, 0)} бар = p_LS ${nf(o.pLS, 0)} + Δp ${nf(o.pP - o.pLS, 0)}; Q_P = ${nf(o.QP, 0)} л/мин; P_орох ${nf(o.Pin, 1)} кВт, η = ${nf(o.eta * 100, 0)} %; тохируулгын алдагдал ${nf(o.Pthr + o.Pls, 1)} кВт.</small>`);
    if (sc === items.length) X.step(4);
  }
  const I = {
    title: "Load-sensing гидросистем: LS насос, компенсатортой хуваарилагч, зэрэг хөдөлгөөн, урсгал хуваах, дизелийн чадлын хязгаар",
    goal: "20 т ангиллын экскаваторын <b>load-sensing (LS)</b> гидросистемийн стенд дээр 2–3 хөшүүргийг зэрэг хөдөлгөж насосны даралт <b>p<sub>P</sub> = p<sub>LS,max</sub> + Δp<sub>LS</sub></b>, секцийн урсгал Q = C<sub>d</sub>·A·√(2Δp/ρ)-ийг хэмжих; насос <b>ханах</b> үед (Q<sub>max</sub> эсвэл дизелийн чадал p·Q ≤ P) <b>урьдчилсан</b> ба <b>дараах (урсгал хуваах)</b> компенсатортой системийн ялгааг тогтоох; тохируулгын алдагдал, ашигт үйлийн коэффициент, тосны халалтыг үнэлэх.",
    kit: ["Дизель 110 кВт (хурдны горим 1400/1700/2000 эрг/мин)", "Хувьсах эзэлхүүнтэй насос 140 см³/эрг: LS зохицуулагч, даралтын таслалт, чадлын хязгаарлагч", "3 секцтэй хуваарилагч (сум, иш, эргэлт) — компенсатор, shuttle LS сүлжээ", "Сумны 2 цилиндр, ишний цилиндр, эргэлтийн мотор (1.4 л/эрг, i = 8.3)", "Даралтын мэдрэгч p_P, p_LS, p_A; урсгал хэмжигч (секц бүр)", "Тосны сав 250 л, агаарын хөргөгч, температур мэдрэгч"],
    theory: "<p><b>LS насос:</b> зохицуулагч нь насосны даралтыг хамгийн их ачааллын даралтаас тогтмол зөрүүтэй барина: <b>p<sub>P</sub> = p<sub>LS</sub> + Δp<sub>LS</sub></b> (Δp<sub>LS</sub> ≈ 15–30 бар). Насос шаардлагатай урсгалыг л өгнө — тогтмол насостой (нээлттэй төв) хэлхээ шиг илүүдэл урсгалыг хавхлагаар хаядаггүй. Ажилгүй үед p = Δp<sub>LS</sub>, Q ≈ алдагдал (standby).</p>" +
      "<p><b>Секц:</b> Q<sub>i</sub> = C<sub>d</sub>·A<sub>i</sub>(x)·√(2Δp/ρ). Компенсатор золотник дээрх Δp-г тогтмол барьж урсгалыг зөвхөн хөшүүргийн байрлалаас (A) хамааруулна — ачааллаас үл хамаарах удирдлага.</p>" +
      "<p><b>Ханалт</b> (ΣQ<sub>шаардлага</sub> > Q<sub>боломжит</sub>): <i>урьдчилсан компенсатор</i> (золотникийн өмнө) — насосны даралт унаж, хамгийн их ачаалалтай секцийн Δp эхэлж багасна → тэр хөдөлгөөн удааширч зогсоно, хөнгөн ачаалалтай нь хурдаа хадгална. <i>Дараах компенсатор</i> (урсгал хуваах, LUDV) — бүх золотникийн доод талын даралт p<sub>LS,max</sub>-тай тэнцүү тул нийтлэг Δp буурч <b>бүх урсгал A<sub>i</sub>/ΣA харьцаагаар пропорциональ</b> багасна — хөдөлгөөнүүдийн чиглэл (траектор) хадгалагдана.</p>" +
      "<p><b>Чадлын хязгаар:</b> p<sub>P</sub>·Q<sub>P</sub>/(600·η<sub>t</sub>) ≤ P<sub>хязг</sub> (кВт) — насосны шинж гипербол дагуу. Хязгаарыг дизелийн боломжит чадлаас их тавивал хөдөлгүүр «унаж» (lug), эргэлт буурч хар утаа гарна. <b>Даралтын таслалт</b> p<sub>c</sub>: цилиндр төгсгөлдөө тулахад насос урсгалаа бууруулж, LS дохиог p<sub>c</sub> − Δp<sub>LS</sub>-д хязгаарлана.</p>" +
      "<p><b>Алдагдал:</b> P<sub>орох</sub> = P<sub>ашигтай</sub> + Σ(p<sub>P</sub> − p<sub>L,i</sub>)·Q<sub>i</sub> + p<sub>P</sub>·Q<sub>алд</sub> + насосны η. Ачааллын даралт ялгаатай хөдөлгөөнийг зэрэг хийхэд хөнгөн секцийн компенсатор их даралтыг дулаан болгоно. Тосны T: C·dT/dt = P<sub>дулаан</sub> − k·(T − T<sub>a</sub>). Бүх коэффициент сургалтын утга.</p>",
    safety: "Гидросистемийн шугам, холбогчийг даралттай үед хэзээ ч бүү салга — ажлын хэрэгслийг газарт буулгаж, хөдөлгүүрийг унтрааж, хөшүүргийг хэд хэдэн удаа хөдөлгөж даралтыг гаргана, савны тагийг аажим нээнэ. Нарийн нүхнээс цацарсан тос арьсаар нэвтэрнэ (инжекцийн гэмтэл — яаралтай мэс засал). Халуун тос (> 60 °C) түлэгдэл үүсгэнэ. Даралтын мэдрэгч, манометрийг зөвхөн тэглэсэн системд холбоно. Цилиндрийг төгсгөлд нь удаан тулгаж барих нь тосыг хэт халаана.",
    steps: ["Систем, Δp_LS, таслалт, чадлын хязгаар, хурдны горимыг сонгоно", "Нэг хөшүүргээр ханалтгүй горимыг хэмжинэ", "2–3 хөшүүргийг зэрэг хөдөлгөж ханалтыг үүсгэн бичнэ", "Урьдчилсан ба дараах компенсаторыг харьцуулна", "Алдагдал, η, тосны T-г үнэлж дүгнэнэ"],
    params: [
      { k: "sys", n: "Хуваарилагч", opts: [["post", "Дараах (урсгал хуваах)"], ["pre", "Урьдчилсан компенсатор"]], v: "post" },
      { k: "x1", n: "Сум хөшүүрэг", u: "%", min: -100, max: 100, step: 5, v: 0 },
      { k: "x2", n: "Иш хөшүүрэг", u: "%", min: -100, max: 100, step: 5, v: 0 },
      { k: "x3", n: "Эргэлт хөшүүрэг", u: "%", min: -100, max: 100, step: 5, v: 0 },
      { k: "mb", n: "Шанаганы ачаа", u: "т", min: 0, max: 3, step: 0.25, v: 1 },
      { k: "dls", n: "LS зөрүү Δp_LS", u: "бар", min: 10, max: 35, step: 1, v: 20 },
      { k: "pc", n: "Даралтын таслалт p_c", u: "бар", min: 250, max: 350, step: 5, v: 330 },
      { k: "pl", n: "Чадлын хязгаар", u: "%", min: 50, max: 110, step: 5, v: 90 },
      { k: "rpm", n: "Хурдны горим", opts: [[2000, "2000 эрг/мин (P)"], [1700, "1700 эрг/мин (E)"], [1400, "1400 эрг/мин (L)"]], v: 2000 },
      { k: "ta", n: "Орчны T", u: "°C", min: -20, max: 40, step: 1, v: 25 },
      { k: "ts", n: "Дулааны хугацааны масштаб", u: "×", min: 1, max: 60, step: 1, v: 20 },
      { k: "cv", n: "График", opts: [["tq", "Урсгал – хугацаа"], ["pw", "Чадлын баланс"]], v: "tq" },
    ],
    actions: [{ k: "load", n: "Ачих: сум↑ + эргэлт", pri: true, icon: "play" }, { k: "dig", n: "Ухах: иш + сум↓", icon: "play" }, { k: "all", n: "Гурвуулаа 100 %", icon: "play" }, { k: "zero", n: "Хөшүүрэг тэглэх", icon: "stop" },
      { k: "rec", n: "Хэмжилт бичих", icon: "rec" }, { k: "mid", n: "Цилиндр дунд байрлалд", icon: "timer" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "t, с", y: "Q, л/мин", type: "line", series: [{ n: "Насос" }, { n: "Сум" }, { n: "Иш" }, { n: "Эргэлт" }] },
    cols: ["Систем", "Хөшүүрэг с/и/э, %", "p_P / p_LS, бар", "Q с/и/э, л/мин", "Q_P", "P_орох, кВт", "η, %", "Төлөв"],
    get view() { return fitV(X, [1.0, 9.2, 13.8], [0.4, 0.8, -0.6], 1.23, 1); },
    reset() { S.s[0] = 0.3; S.s[1] = 0.3; sw = 0; S.ton = 0; To = num(P.ta, -20, 40, 25) + 15; Tmax = To; tS = 0; rec = { uns: null, post: null, pre: null, pw: null, stall: false }; nRec = 0; I._w = false; prm(); hSolve(o, S); bdKey = lbKey = ""; setChart(); X.result(null); },
    onParam(k) { prm(); hSolve(o, S); if (k === "sys" || k === "dls" || k === "pc" || k === "pl" || k === "rpm") X.step(0); if (k === "x1" || k === "x2" || k === "x3") X.step(1); if (k === "sys") X.step(3); if (k === "cv") setChart(); if (k === "ta") Tmax = Math.max(Tmax, To); bdKey = ""; },
    onAction(k) {
      const set = (a, b, c) => { X.setParam("x1", a); X.setParam("x2", b); X.setParam("x3", c); prm(); hSolve(o, S); X.step(1); };
      if (k === "load") set(80, 0, 70); else if (k === "dig") set(-30, 90, 0); else if (k === "all") set(100, 100, 100); else if (k === "zero") set(0, 0, 0);
      else if (k === "rec") record(); else if (k === "mid") { S.s[0] = 0.5; S.s[1] = 0.5; } else if (k === "chk") checks();
      bdKey = "";
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05); if (!(st > 0)) return; prm(); tS += st;
      S.ton = Math.abs(S.x[2]) > 8 ? Math.min(60, S.ton + st) : 0; hSolve(o, S);
      for (let i = 0; i < 2; i++) if (o.Q[i] > 0) { const c = HSc[i], A = S.x[i] > 0 ? c.Ah : c.Ar, v = o.Q[i] / 60000 / A; S.s[i] = clamp(S.s[i] + Math.sign(S.x[i]) * v / c.st * st, 0, 1); }
      if (o.Q[2] > 0) sw += Math.sign(S.x[2]) * o.Q[2] / HSc[2].Vm / 60 * TAU * st; if (Math.abs(sw) > 1e4) sw %= TAU * HY.isw;
      const Ta = num(P.ta, -20, 40, 25), ts = num(P.ts, 1, 60, 20); To += (o.heat - HY.kc * (To - Ta)) / HY.C * st * ts; To = clamp(fin(To, Ta), -40, 150); if (To > Tmax) Tmax = To;
      if (To > HY.Tw && !I._w) { I._w = true; X.note(`Тосны температур ${nf(To, 0)} °C > ${HY.Tw} °C: алдагдлыг багасгах (Δp_LS, төгсгөлд тулгахгүй), хөргөгчийг шалгах`, true); } if (To < HY.Tw - 5) I._w = false;
      visual(st);
      if (I._p(st)) { if (P.cv === "pw") bars(); else { pT += 0.5; X.plot(0, +pT.toFixed(1), +o.QP.toFixed(1)); for (let i = 0; i < 3; i++) X.plot(1 + i, +pT.toFixed(1), +(o.Q[i] * Math.sign(S.x[i] || 1)).toFixed(1)); } }
      if (I._g(st)) { drawBoard(); drawLbl(); }
    },
    _g: gate(5), _p: gate(2), _w: false,
    read() { return [["Насосны даралт p_P", nf(o.pP, 0), "бар"], ["LS даралт p_LS", nf(o.pLS, 0), "бар"], ["Насосны урсгал Q_P", nf(o.QP, 0), "л/мин"], ["Урсгал сум / иш / эргэлт", o.Q.map((q) => nf(q, 0)).join(" / "), "л/мин"],
      ["Орох чадал / ашигтай", `${nf(o.Pin, 1)} / ${nf(o.Puse, 1)}`, "кВт"], ["Системийн η", nf(o.eta * 100, 0), "%"], ["Тосны температур", nf(To, 1), "°C"], ["Дизелийн эргэлт", nf(o.n, 0), "эрг/мин"]]; },
    busy: () => o.Q[0] + o.Q[1] + o.Q[2] > 0.5,
    snap: () => ({ s: [+S.s[0].toFixed(4), +S.s[1].toFixed(4)], sw: +sw.toFixed(3), ton: +S.ton.toFixed(2), T: +To.toFixed(2), Tmax: +Tmax.toFixed(2), rec, nRec }),
    load(v) {
      if (!v || typeof v !== "object") return; const s = arrN(v.s, 2, 0, 1); S.s[0] = s[0] ?? 0.3; S.s[1] = s[1] ?? 0.3; sw = num(v.sw, -1e5, 1e5, 0); S.ton = num(v.ton, 0, 60, 0);
      To = num(v.T, -40, 150, To); Tmax = num(v.Tmax, -40, 150, To); nRec = num(v.nRec, 0, 1e5, 0) | 0;
      const r = v.rec && typeof v.rec === "object" ? v.rec : {}, ob = (q) => q && typeof q === "object";
      rec = { uns: ob(r.uns) ? { eta: num(r.uns.eta, 0, 1, 0) } : null, post: ob(r.post) ? { dev: num(r.post.dev, 0, 1, 1) } : null, pre: ob(r.pre) ? { fr: num(r.pre.fr, 0, 9, 1), hi: clamp(r.pre.hi | 0, 0, 2) } : null, pw: ob(r.pw) ? { pl: num(r.pw.pl, 50, 110, 90) } : null, stall: !!r.stall };
      prm(); hSolve(o, S); bdKey = lbKey = "";
    },
    dispose() { stex.dispose(); LN.forEach((l) => l.tx.dispose()); sgeo.dispose(); smat.dispose(); LB.forEach((l) => { l.tex.dispose(); l.sp.material.dispose(); }); },
  };
  prm(); hSolve(o, S);
  return I;
};

/* ======================= diesel — Барилгын машины дизель: lug муруй, torque rise, droop, ачааллын фактор → л/ц, өндөр, хүйтэн асаалт ======================= */
// 6 цилиндрт 7.2 л дизель, P_ном = 125 кВт @ 2100 эрг/мин (SAE J1349 цэвэр, сургалтын утга). Ачааллыг тогтмол эзэлхүүнтэй насос (180 см³/эрг) +
// ачааллын хавхлагаар: M = p·V/(20π·η_hm). Түлш — Виллансын шугам: ṁ = (P_e + P_үрэлт(n))·3600/(η_i·H_u).
const DE = { Pr: 125, nr: 2100, npk: 1400, Vp: 180, ehm: 0.92, Hu: 42.8, ei: 0.46, rf: 0.835, J: 3.2, eps: 17, Tign: 700, nidle: 800 };
const DMr = DE.Pr * 9549.3 / DE.nr;
const DOIL = { w15: { n: "SAE 15W-40", Tc: -20 }, w10: { n: "SAE 10W-30", Tc: -25 }, w5: { n: "SAE 5W-30", Tc: -30 }, w0: { n: "SAE 0W-40", Tc: -35 } };
const DFUEL = { sum: { n: "Зуны (CFPP −5)", cf: -5 }, win: { n: "Өвлийн (CFPP −26)", cf: -26 }, arc: { n: "Арктик (CFPP −44)", cf: -44 } };
const DCYC = { heavy: { n: "Хүнд ухалт", seg: [[5, 0.95], [4, 0.7], [2, 0.35], [4, 0.5]] }, mid: { n: "Ачилт (дунд)", seg: [[4, 0.75], [4, 0.55], [2, 0.3], [4, 0.4], [3, 0.08]] },
  light: { n: "Сул зогсолт их", seg: [[3, 0.6], [3, 0.4], [2, 0.25], [10, 0.04]] } };
// бүрэн ачааллын (lug) муруй, лавлах нөхцөлд, Н·м
function dMfl(n, tr) { const Mpk = DMr * (1 + tr);
  if (n >= DE.npk) { if (n <= DE.nr) { const u = (n - DE.npk) / (DE.nr - DE.npk); return DMr * (1 + tr * (1 - u * u)); } return DMr * Math.max(0.3, 1 - 0.6 * (n - DE.nr) / DE.nr); }
  const v = (DE.npk - n) / (DE.npk - 700); return Mpk * Math.max(0.4, 1 - 0.45 * v * v); }
const dPa = (h) => 101.325 * Math.pow(1 - 2.25577e-5 * h, 5.25588);
// газар дээрх чадлын коэффициент α (сургалтын загвар): турбо — 77 кПа (≈ 2300 м) хүртэл бүрэн, NA — агаарын нягтаар
function dAlpha(turbo, pa, Ta) { const T = Ta + 273.15; if (turbo) return Math.min(1, Math.pow(pa / 77, 0.9)) * (Ta > 30 ? 1 - 0.01 * (Ta - 30) : 1); return Math.min(1.05, (pa / 99) * Math.sqrt(298 / T)); }
// SAE J1349 / ISO 1585 лавлах нөхцлийн засвар (99 кПа хуурай, 25 °C): CF = f_a^f_m, f_m = 1.2
function dCF(turbo, pa, Ta, o) { const T = Ta + 273.15, pd = Math.max(20, pa - 1.0); o.fa = turbo ? Math.pow(99 / pd, 0.7) * Math.pow(T / 298, 1.5) : (99 / pd) * Math.pow(T / 298, 0.7); o.cf = Math.pow(o.fa, 1.2); o.ok = o.fa >= 0.93 && o.fa <= 1.07; return o; }
const dPf = (n) => 8 * (n / DE.nr) ** 2 + 4 * (n / DE.nr);   // үрэлт, сорох-түлхэх (кВт)
const dFan = (n) => 23 * (n / DE.nr) ** 2;                    // сэнсний момент (Н·м)
const dFuel = (Pg, n) => Math.max(0, Pg + dPf(n)) * 3600 / (DE.ei * DE.Hu * 1000);   // кг/ц

M.diesel = (X) => {
  const P = X.p, S = { turbo: true, mech: true, dr: 0.08, tr: 0.3, nset: 2100, pv: 0, h: 1350, ta: 20, oil: "w15", fuel: "win", bh: false, bw: false, gh: false, soc: 1, ts: 20 };
  const prm = () => { S.turbo = P.asp !== "na"; S.mech = P.gov !== "el"; S.dr = num(P.dr, 3, 12, 8) / 100; S.tr = num(P.tr, 10, 40, 30) / 100; S.nset = num(P.nset, 1400, 2100, 2100); S.pv = num(P.pv, 0, 260, 0);
    S.h = num(P.h, 0, 4500, 1350); S.ta = num(P.ta, -40, 45, 20); S.oil = keyT(DOIL, P.oil, "w15"); S.fuel = keyT(DFUEL, P.fuel, "win"); S.bh = !!P.bh; S.bw = !!P.bw; S.gh = !!P.gh; S.soc = num(P.soc, 30, 100, 90) / 100; S.ts = num(P.ts, 1, 60, 20); return S; };
  const cf = { fa: 1, cf: 1, ok: true }, CK = { mu: 0, Mcr: 0, kb: 0, Mmax: 0, nc: 0, Tc: 0, ign: false, gel: false, Tb: 0 };
  let run = false, n = 0, w = 0, Te = 20, Tst = 20, crank = -1, hot = 0, cold = false, lug = false, stall = false, sweep = -1, swN = 0, stepI = -1, settle = 0, cyc = null, cycT = 0, cycE = 0, cycF = 0, Mf = 0, Pf = 0, Ff = 0, vib = 0;
  const FL = [], FU = [], CY = [], R = { fl: null, dr: { n0: NaN, nr: NaN, ns: 0 }, alt: null, cyc: null, cold: null, coldLoad: false, hotStop: false, starts: 0 };
  /* ---- туршилтын камер ---- */
  X.add(X.box(15.6, 0.1, 7.0, "#52525b", { m: 0.3, r: 0.7 }), 0, 0, 0);
  const ad = (m, x, y, z) => { m.position.set(x, y, z); X.g.add(m); return m; };
  const eng = new T.Group(); eng.position.set(-1.6, 0.1, 0); X.g.add(eng); const ea = (m, x, y, z) => { m.position.set(x, y, z); eng.add(m); return m; };
  for (const z of [-0.7, 0.7]) ea(X.box(4.4, 0.25, 0.25, "#334155", { m: 0.5 }), 0, 0, z);
  X.tag(ea(X.rbox(3.0, 1.5, 1.2, 0.08, "#3f3f46", { m: 0.4, r: 0.5 }), 0, 0.25, 0), "Дизель 6 цил., 7.2 л, 125 кВт @ 2100 эрг/мин (SAE J1349 цэвэр, сургалтын утга)");
  ea(X.rbox(2.9, 0.45, 1.0, 0.06, "#facc15", { r: 0.5 }), 0, 1.75, 0); ea(X.rbox(2.6, 0.22, 0.8, 0.05, "#1f2937"), 0, 2.2, 0);
  const turbo = ea(cylA(X, 0.38, 0.35, X.mat("#a8a29e", { m: 0.8, r: 0.3 }), "z", 20), 0.6, 1.5, -0.95); X.tag(turbo, "Турбо цэнэглэгч + завсрын хөргөгч");
  ea(X.cyl(0.12, 0.12, 2.5, "#52525b", { m: 0.6 }), 0.6, 1.7, -1.15);
  const grid = ea(new T.Mesh(new T.BoxGeometry(0.5, 0.3, 0.3), new T.MeshStandardMaterial({ color: X.col("#3f3f46"), emissive: X.col("#ff3b1f"), emissiveIntensity: 0, roughness: 0.5 })), -0.6, 2.15, 0.75); X.tag(grid, "Сорох агаарын торон халаагч (grid heater): T_орох +45 К");
  const fan = ea(cylA(X, 0.75, 0.08, X.mat("#1f2937"), "x", 7), -1.75, 1.0, 0); ea(X.box(0.2, 1.9, 1.7, "#64748b", { m: 0.4 }), -2.05, 0.1, 0); X.tag(fan, "Хөргөлтийн сэнс (паразит момент ~ n²)");
  const fly = ea(cylA(X, 0.62, 0.3, X.mat("#71717a", { m: 0.7 }), "x", 24), 1.65, 0.9, 0);
  const shaft = ad(cylA(X, 0.09, 1.3, X.mat("#d4d4d8", { m: 0.9 }), "x", 10), 1.0, 1.0, 0); X.tag(shaft, "Кардан ба моментын мэдрэгч (M_гол)");
  X.tag(ad(cylA(X, 0.42, 1.0, X.mat("#7c3aed", { m: 0.5, r: 0.4 }), "x", 20), 2.2, 1.0, 0), "Ачааллын насос 180 см³/эрг: M = p·V/(20π·η_hm)");
  const vlv = ad(X.rbox(0.9, 0.9, 0.9, 0.06, "#b91c1c", { m: 0.4 }), 3.6, 0.1, 0.4); X.tag(vlv, "Ачааллын хавхлага (p — ачаалал)");
  const hw = ad(new T.Mesh(new T.TorusGeometry(0.3, 0.05, 8, 20), X.mat("#111827")), 3.6, 1.25, 0.4); hw.rotation.x = Math.PI / 2;
  X.g.add(X.tube([[2.6, 1.0, 0.3], [3.2, 0.8, 0.5], [3.4, 0.6, 0.4]], 0.07, "#111827"));
  X.tag(ad(X.rbox(1.2, 1.1, 1.0, 0.06, "#334155"), 5.1, 0.1, 0.2), "Тос хөргөх сав, урсгал хэмжигч");
  const fuelT = ad(X.rbox(1.0, 0.8, 0.8, 0.06, "#15803d"), -5.6, 0.1, -2.4); X.tag(fuelT, "Түлшний сав ба жинлүүр (түлшний массын хэмжилт)");
  const batt = ad(X.rbox(1.2, 0.6, 0.8, 0.05, "#111827"), -5.6, 0.1, 2.3); X.tag(batt, "Аккумулятор 2 × 12 В 180 А·ц (24 В), стартер 6 кВт");
  const bwPad = ad(X.box(1.3, 0.06, 0.9, ownMat(X, "#57534e")), -5.6, 0.1, 2.3); X.tag(bwPad, "Аккумуляторын халаагч");
  const cord = X.tube([[-5.6, 0.25, 1.6], [-4.4, 0.2, 1.2], [-3.2, 0.5, 0.65]], 0.04, ownMat(X, "#57534e")); X.g.add(cord); X.tag(cord, "Блок халаагч (хөргөлтийн шингэн/тос 220 В)");
  const ch = ad(X.box(7.4, 3.7, 4.4, ownMat(X, "#bae6fd", { op: 0.1 })), -1.4, 0.1, 0); ch.material.depthWrite = false;
  const CO_ON = X.col("#f97316"), CO_OFF = X.col("#57534e"), CH_C = X.col("#e0f2fe"), CH_H = X.col("#fed7aa"), CH_N = X.col("#bae6fd"); ch.renderOrder = 2; X.tag(ch, "Цаг агаарын камер: −40…+45 °C, даралт 0–4500 м-тэй тэнцүү");
  ad(X.box(7.5, 0.12, 4.5, "#94a3b8", { op: 0.35 }), -1.4, 3.8, 0);
  // утаа (хар — баян хольц/lug, цагаан — хүйтэн асаалт)
  const NS = low() ? 160 : 360, spos = new Float32Array(NS * 3), sage = new Float32Array(NS).fill(9), sr = rng(57);
  const sgeo = new T.BufferGeometry(); sgeo.setAttribute("position", new T.BufferAttribute(spos, 3)); const smat = new T.PointsMaterial({ color: 0x27272a, size: 0.26, transparent: true, opacity: 0.4, depthWrite: false });
  const smoke = new T.Points(sgeo, smat); smoke.frustumCulled = false; X.g.add(smoke); for (let i = 0; i < NS; i++) spos[i * 3 + 1] = -50;
  const bd = board(X, 9.6, 4.8, { y: 2.9, px: 1024, bg: "#0b1220", tx: 0.15 }); X.add(bd.g, 0.4, 0, -4.6);   // доод ирмэг яндангийн оройгоос дээш (камераас харахад далдлагдахгүй) X.tag(bd.scr.mesh, "Стендийн удирдлагын дэлгэц");
  shadow(X.g);
  /* ---- загвар ---- */
  const site = () => dAlpha(S.turbo, dPa(S.h), S.ta);
  const n0 = () => S.nset * (1 + (S.mech ? S.dr : 0.005));
  function Mgov(nn) { if (nn <= S.nset) return Infinity; const a = site(); return a * dMfl(S.nset, S.tr) * Math.max(0, (n0() - nn) / (n0() - S.nset)); }
  const Meng = (nn) => Math.min(site() * dMfl(nn, S.tr), Mgov(nn));
  const Mpump = () => S.pv * DE.Vp / (20 * Math.PI) / DE.ehm;
  const ML = (nn) => Mpump() + dFan(nn);
  // тэнцвэрийн эргэлт (lug муруйн тогтвортой хэсэг дээр), байхгүй бол NaN (зогсоно)
  function nEq() { let lo = DE.npk * 0.9, hi = n0(); if (Meng(lo) < ML(lo)) return NaN; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (Meng(m) >= ML(m)) lo = m; else hi = m; } return lo; }
  function crankCalc() {
    const g = DOIL[S.oil]; CK.Tb = S.bw ? Math.max(S.ta, Math.min(25, S.ta + 25)) : S.ta;
    CK.mu = clamp(6600 * Math.pow(2, (g.Tc - Te) / 9), 15, 5e5); CK.Mcr = 120 + 13 * Math.pow(CK.mu, 0.45);
    CK.kb = clamp(1 - 0.012 * Math.max(0, 25 - CK.Tb), 0.25, 1) * (0.45 + 0.55 * S.soc); CK.Mmax = 2200 * CK.kb; const nfree = 380 * Math.sqrt(CK.kb);
    CK.nc = Math.max(0, nfree * (1 - CK.Mcr / CK.Mmax)); const np = 1.15 + 0.2 * (1 - Math.exp(-CK.nc / 120)), Tin = S.ta + 273.15 + (S.gh ? 45 : 0) + 0.3 * (Te - S.ta);
    CK.Tc = CK.nc < 40 ? Tin : Tin * Math.pow(DE.eps, np - 1); CK.gel = S.ta < DFUEL[S.fuel].cf; CK.ign = CK.nc >= 80 && CK.Tc >= DE.Tign && !CK.gel; return CK; }
  /* ---- хэмжилт ---- */
  const MS = { Ms: 0, Pn: 0, Pc: 0, fu: 0, lh: 0, ge: NaN };
  const meas = () => { const om = n * TAU / 60, Ms = run ? Mpump() : 0, Pn = Ms * om / 1000, Pg = (Ms + dFan(n)) * om / 1000, fu = run ? dFuel(Pg, n) : 0; MS.Ms = Ms; MS.Pn = Pn; MS.Pc = Pn * cf.cf; MS.fu = fu; MS.lh = fu / DE.rf; MS.ge = Pn > 1 ? fu / Pn * 1000 : NaN; return MS; };
  function rowM(tag, note) { const m = meas(); X.row([tag, nf(n, 0), nf(m.Ms, 0), nf(m.Pn, 1), nf(m.Pc, 1), nf(m.lh, 1), nf(m.ge, 0), note || ""]); return m; }
  let bdKey = "";
  function drawBoard() {
    const m = meas(), key = [run, nf(n, 0), nf(m.Ms, 0), nf(Te, 0), crank >= 0, nf(S.h, 0), nf(S.ta, 0), lug, stall, sweep, cyc ? 1 : 0, nf(Tst, 0), nf(S.soc, 2)].join("|"); if (key === bdKey) return; bdKey = key;
    dCF(S.turbo, dPa(S.h), S.ta, cf);
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, `Дизелийн стенд: ${S.turbo ? "турбо + CAC" : "атмосферийн (NA)"}, ${S.mech ? `мех. регулятор δ = ${nf(S.dr * 100, 0)} %` : "электрон (изохрон)"}`, 20, 30, { f: FN(32, 800), c: "#f8fafc", mw: W - 40 });
      const st = stall ? ["ЗОГССОН (ачаалал хэт их)", "#ef4444"] : crank >= 0 ? [`ЭРГҮҮЛЖ БАЙНА ${nf(CK.nc, 0)} эрг/мин`, "#facc15"] : run ? [lug ? "АЧААЛЛААС УНАЖ БАЙНА (lug)" : "АЖИЛЛАЖ БАЙНА", lug ? "#fb923c" : "#4ade80"] : ["УНТАРСАН", "#94a3b8"];
      txt(c, st[0], 20, 72, { f: FN(30, 800), c: st[1], mw: W - 40 });
      const big = (lab, v, un, x, y, cc = "#e2e8f0") => { txt(c, lab, x, y, { f: FN(24, 700), c: "#94a3b8", mw: 236 }); txt(c, v, x, y + 40, { f: FN(44, 800), c: cc, mw: 140 }); txt(c, un, x + 146, y + 46, { f: FN(24, 700), c: "#94a3b8", mw: 96 }); };
      big("Эргэлт n", nf(n, 0), "эрг/мин", 20, 110); big("Момент M", nf(m.Ms, 0), "Н·м", 270, 110); big("P_цэвэр", nf(m.Pn, 1), "кВт", 520, 110); big("Түлш", nf(m.lh, 1), "л/ц", 770, 110);
      big("g_e", nf(m.ge, 0), "г/кВт·ц", 20, 208); big("P (J1349)", nf(m.Pc, 1), "кВт", 270, 208, cf.ok ? "#e2e8f0" : "#fca5a5"); big("Хөдөлгүүр T", nf(Te, 0), "°C", 520, 208, Te < 40 && run ? "#93c5fd" : "#e2e8f0"); big("Ачаалал p", nf(S.pv, 0), "бар", 770, 208);
      let y = 304; const ln = (s, cc = "#cbd5e1") => { txt(c, s, 20, y, { f: FN(28, 700), c: cc, mw: W - 40 }); y += 38; };
      ln(`h ${nf(S.h, 0)} м · p_a ${nf(dPa(S.h), 1)} кПа · T_a ${nf(S.ta, 0)} °C · α ${nf(site(), 3)}`);
      ln(`J1349: f_a ${nf(cf.fa, 3)}, CF ${nf(cf.cf, 3)}${cf.ok ? " (хүчинтэй)" : " — 0.93–1.07-аас гадуур, хүчингүй"}`, cf.ok ? "#cbd5e1" : "#fca5a5");
      crankCalc(); ln(`Тос ${DOIL[S.oil].n}: μ ${nf(CK.mu, 0)} мПа·с → M_эрг ${nf(CK.Mcr, 0)} Н·м`);
      ln(`Акк. ${nf(CK.Tb, 0)} °C, ${nf(CK.kb * 100, 0)} % → n_эрг ${nf(CK.nc, 0)} эрг/мин, T_шах ${nf(CK.Tc - 273.15, 0)} °C`, CK.nc < 80 || CK.Tc < DE.Tign ? "#fca5a5" : "#cbd5e1");
      ln(`Түлш ${DFUEL[S.fuel].n}: ${CK.gel ? "ПАРАФИНЖСАН" : "хэвийн"} · стартер ${nf(Tst, 0)} °C · SOC ${nf(S.soc * 100, 0)} %`, CK.gel ? "#fca5a5" : "#cbd5e1");
      const ex = [sweep >= 0 ? `Бүрэн ачааллын муруй: ${swN} цэг…` : "", cyc ? `Мөчлөг ${nf(cycT, 0)} с, P̄ ${nf(cycE / Math.max(1e-3, cycT), 1)} кВт` : ""].filter(Boolean).join(" · "); if (ex) ln(ex, "#facc15");
    });
  }
  /* ---- график ---- */
  function setChart() {
    X.plotClear(); const cv = P.cv || "fl";
    if (cv === "fu") { X.chartCfg({ x: "P_цэвэр, кВт", y: "Түлш, кг/ц", type: "line", xr: [0, 140], yr: null, series: [{ n: "Виллансын шугам (n_тохир)", c: "#94a3b8" }, { n: "Хэмжилт", c: "#dc2626" }], lines: [] });
      const th = []; for (let p = 0; p <= 130; p += 10) th.push([p, +dFuel(p + dFan(S.nset) * S.nset * TAU / 60 / 1000, S.nset).toFixed(2)]); X.plotSet(0, th); X.plotSet(1, FU.slice()); return; }
    if (cv === "cy") { X.chartCfg({ x: "t, с", y: "P, кВт", type: "line", xr: null, yr: [0, 140], series: [{ n: "Чадал", c: "#2563eb" }, { n: "Түлш ×5, кг/ц", c: "#ea580c" }], lines: [] }); X.plotSet(0, CY.map((q) => [q[0], q[1]])); X.plotSet(1, CY.map((q) => [q[0], q[2]])); return; }
    X.chartCfg({ x: "n, эрг/мин", y: "M, Н·м · P×4, кВт", type: "line", xr: [700, 2400], yr: [0, 900], series: [{ n: "M — загвар (газар)", c: "#94a3b8" }, { n: "M — хэмжилт", c: "#2563eb" }, { n: "P×4 — загвар", c: "#fca5a5" }, { n: "P×4 — хэмжилт", c: "#dc2626" }], lines: [] });
    const a = site(), m1 = [], p1 = []; for (let nn = 800; nn <= n0() + 1; nn += 25) { const M = Math.min(a * dMfl(nn, S.tr), Mgov(nn)) - dFan(nn); m1.push([nn, +M.toFixed(1)]); p1.push([nn, +(M * nn * TAU / 60 / 1000 * 4).toFixed(1)]); }
    X.plotSet(0, m1); X.plotSet(2, p1); X.plotSet(1, FL.map((q) => [q[0], q[1]])); X.plotSet(3, FL.map((q) => [q[0], q[1] * q[0] * TAU / 60 / 1000 * 4]));
  }
  function checks() {
    const ok = (b) => (b ? "✓" : "✗"), fl = R.fl, dr = R.dr;
    const items = [[!!fl, fl ? `Бүрэн ачааллын муруй: M_max ${nf(fl.Mmax, 0)} Н·м @ ${nf(fl.nM, 0)} эрг/мин, M_ном ${nf(fl.Mr, 0)} → torque rise ${nf(fl.tr * 100, 1)} %` : "Бүрэн ачааллын муруйг хэмжих"],
      [Number.isFinite(dr.n0) && Number.isFinite(dr.nr), Number.isFinite(dr.n0) && Number.isFinite(dr.nr) ? `Регуляторын уналт δ = (n₀ − n_ном)/n_ном = (${nf(dr.n0, 0)} − ${nf(dr.nr, 0)})/${nf(dr.nr, 0)} = ${nf((dr.n0 - dr.nr) / dr.nr * 100, 1)} %` : "Ачааллын алхмаар 0 % ба 100 %-ийн эргэлтийг хэмжих"],
      [!!R.alt, R.alt ? `Өндөрт (${nf(R.alt.h, 0)} м) хэмжиж J1349 засвар хийсэн: f_a = ${nf(R.alt.fa, 3)} ${R.alt.ok ? "хүчинтэй" : "хүчингүй муж — газар дээрх α-аар үнэлнэ"}` : "≥ 1000 м өндөрт бүрэн ачааллын хэмжилт хийж засварлах"],
      [!!R.cyc, R.cyc ? `Мөчлөг «${R.cyc.n}»: LF = ${nf(R.cyc.lf, 2)}, хэмжсэн ${nf(R.cyc.lh, 1)} л/ц, тогтмол g_e-ээр тооцоо ${nf(R.cyc.est, 1)} л/ц` : "Ажлын мөчлөгөөр ачааллын фактор ба л/ц-ийг хэмжих"],
      [!!R.cold, R.cold ? `Хүйтэн асаалт T_a = ${nf(R.cold.ta, 0)} °C-т амжилттай (${R.cold.aids})` : "−25 °C-аас хүйтэнд асаах"], [!R.coldLoad, "Хүйтэн хөдөлгүүрийг (T < 40 °C) ачаалаагүй"], [!R.hotStop, "Унтраахын өмнө турбог сул эргэлтэд хөргөсөн"]];
    const sc = items.filter((x) => x[0]).length; X.result(`<b>Дизелийн туршилтын дүгнэлт: ${sc}/${items.length}</b><br>` + items.map(([b, s]) => `${ok(b)} ${s}`).join("<br>")); if (sc === items.length) X.step(5);
  }
  const cycLen = (c) => { let a = 0; for (const s of c.seg) a += s[0]; return a; };
  function startCycle() { const c = pickT(DCYC, P.cyc, "mid"); cyc = c; cycT = 0; cycE = 0; cycF = 0; CY.length = 0; if (P.cv !== "cy") X.setParam("cv", "cy"); setChart(); }
  const I = {
    title: "Барилгын машины дизель: бүрэн ачааллын муруй, моментын нөөц, регуляторын шинж, ачааллын фактор, өндөр ба хүйтний нөлөө",
    goal: "Гидронасосоор ачаалсан барилгын машины дизелийг стенд дээр туршиж <b>бүрэн ачааллын (lug) муруй</b>, <b>моментын нөөц</b> TR = (M<sub>max</sub> − M<sub>ном</sub>)/M<sub>ном</sub>, <b>регуляторын уналт</b> δ-г хэмжих; ажлын мөчлөгөөр <b>ачааллын фактор</b> ба л/ц-ийг тогтоох; өндөр, агаарын температурын нөлөөг SAE J1349-ийн засвар ба газар дээрх чадлын коэффициентоор үнэлэх; <b>−30 °C</b>-т тос, аккумулятор, халаагч, түлшийг зөв сонгож хөдөлгүүрийг асаах.",
    kit: ["Дизель 6 цил. 7.2 л, турбо + CAC / атмосферийн хувилбар, механик эсвэл электрон регулятор", "Ачааллын насос 180 см³/эрг + ачааллын хавхлага, моментын мэдрэгчтэй кардан", "Түлшний жинлүүр (массын хэмжилт), эргэлт хэмжигч", "Цаг агаарын камер: −40…+45 °C, 0–4500 м-ийн даралт", "Аккумулятор 24 В 180 А·ц, стартер 6 кВт; блок халаагч, аккумуляторын халаагч, торон агаар халаагч", "Тос SAE 15W-40 / 10W-30 / 5W-30 / 0W-40; зуны, өвлийн, арктик дизель түлш"],
    theory: "<p><b>Ачаалал:</b> M = p·V<sub>н</sub>/(20π·η<sub>hm</sub>) (p — бар, V — см³), P = M·ω. Барилгын машин хувьсах ачаалалтай тул <b>моментын нөөц</b> TR = (M<sub>max</sub> − M<sub>ном</sub>)/M<sub>ном</sub> (≈ 15–40 %) нь ачаалал өсөхөд эргэлт буурахад хөдөлгүүрийг «унахаас» хамгаална.</p>" +
      "<p><b>Регулятор:</b> механик (пропорциональ) — сул эргэлт n₀ = n<sub>тох</sub>(1 + δ), уналт δ = (n₀ − n<sub>ном</sub>)/n<sub>ном</sub>·100 % (≈ 6–10 %); электрон изохрон — ачааллаас үл хамааран n тогтмол, lug муруйд хүрмэгц буурна. Ачаалал M<sub>max</sub>-аас давбал хөдөлгүүр зогсоно.</p>" +
      "<p><b>Түлш:</b> Виллансын шугам ṁ = (P<sub>e</sub> + P<sub>үр</sub>(n))/(η<sub>i</sub>·H<sub>u</sub>) — бага ачаалалд g<sub>e</sub> (г/кВт·ц) огцом өснө. Ачааллын фактор LF = P̄/P<sub>ном</sub>; зарцуулалт Q ≈ LF·P<sub>ном</sub>·g<sub>e</sub>/ρ<sub>т</sub> (ρ = 0.835 кг/л) — сул зогсолт ихтэй мөчлөгт тогтмол g<sub>e</sub>-ээр тооцох нь дутуу гарна.</p>" +
      "<p><b>Лавлах нөхцөл (SAE J1349 / ISO 1585):</b> 99 кПа хуурай агаар, 25 °C. Турбо + CAC: f<sub>a</sub> = (99/p<sub>d</sub>)<sup>0.7</sup>·(T/298)<sup>1.5</sup>; атмосферийн: f<sub>a</sub> = (99/p<sub>d</sub>)·(T/298)<sup>0.7</sup>; CF = f<sub>a</sub><sup>f<sub>m</sub></sup> (f<sub>m</sub> = 1.2), хүчинтэй муж 0.93 ≤ f<sub>a</sub> ≤ 1.07. <b>Газар дээрх чадал</b> (ISO 3046-1-ийн зарчим): турбо хөдөлгүүр тодорхой өндөр хүртэл (энд 77 кПа ≈ 2300 м, сургалтын утга) чадлаа хадгална, атмосферийн хөдөлгүүрийн чадал агаарын нягттай пропорциональ: α ≈ (p/99)·√(298/T). p(h) = 101.325·(1 − 2.256·10⁻⁵h)<sup>5.256</sup> кПа.</p>" +
      "<p><b>Хүйтэн асаалт:</b> тосны зуурамтгай (SAE J300: CCS ≤ 6600–7000 мПа·с: 15W → −20, 10W → −25, 5W → −30, 0W → −35 °C) эргүүлэх моментыг, аккумуляторын багтаамж (≈ −1.2 %/К) стартерын моментыг тодорхойлно → эргүүлэх хурд n<sub>эрг</sub>. Шахалтын эцсийн T<sub>c</sub> = T<sub>орох</sub>·ε<sup>n−1</sup> (бага эргэлтэд n буурна — дулаан алдагдал, нэвчилт); T<sub>c</sub> ≳ 700 К (сургалтын утга) ба түлш CFPP-ээс дулаан байх ёстой. Бүх тоо — сургалтын утга.</p>",
    safety: "Стендийн эргэдэг хэсэг (кардан, сэнс, дамар)-ийн хамгаалалт хаалттай байх; ачааллын хавхлагыг аажим нээж хаана. Утааг гадагш соруулах, CO мэдрэгч ажиллаж байх. Эфир (асаах шингэн)-ийг торон/лааны халаагчтай хамт хэзээ ч бүү хэрэглэ — дэлбэрнэ. Стартерыг 30 с-ээс удаан эргүүлэхгүй, оролдлого хооронд 2 мин амраана. Хүйтэн хөдөлгүүрийг шингэн 40 °C хүртэл халаахгүйгээр ачаалахгүй; унтраахын өмнө 3–5 мин сул эргэлтэд турбог хөргөнө. Аккумуляторын халаагч, блок халаагчийн утсыг шалгаж, газардуулгатай залгуурт залгана.",
    steps: ["Хөдөлгүүрийн төрөл, регулятор, орчны нөхцөлийг сонгоно", "Хөдөлгүүрийг асааж халаана (хүйтэнд — тос, халаагч, түлш)", "Ачааллыг алхмаар өгч регуляторын уналтыг хэмжинэ", "Бүрэн ачааллын муруйгаас моментын нөөцийг тодорхойлно", "Ажлын мөчлөгөөр ачааллын фактор ба л/ц-ийг хэмжинэ", "Өндөр, хүйтний нөлөөг дүгнэнэ"],
    params: [
      { k: "asp", n: "Агаар цэнэглэлт", opts: [["tc", "Турбо + CAC"], ["na", "Атмосферийн (NA)"]], v: "tc" },
      { k: "gov", n: "Регулятор", opts: [["me", "Механик (droop)"], ["el", "Электрон (изохрон)"]], v: "me" },
      { k: "dr", n: "Уналт δ (механик)", u: "%", min: 3, max: 12, step: 0.5, v: 8 },
      { k: "tr", n: "Моментын нөөц TR", u: "%", min: 10, max: 40, step: 1, v: 30 },
      { k: "nset", n: "Эргэлтийн тохируулга", u: "эрг/мин", min: 1400, max: 2100, step: 50, v: 2100 },
      { k: "pv", n: "Ачааллын даралт p", u: "бар", min: 0, max: 260, step: 2, v: 0 },
      { k: "h", n: "Өндөр (даралт)", u: "м", min: 0, max: 4500, step: 50, v: 1350 },
      { k: "ta", n: "Агаарын T", u: "°C", min: -40, max: 45, step: 1, v: 20 },
      { k: "oil", n: "Мотор тос", opts: Object.entries(DOIL).map(([a, o]) => [a, o.n]), v: "w15" },
      { k: "fuel", n: "Дизель түлш", opts: Object.entries(DFUEL).map(([a, o]) => [a, o.n]), v: "win" },
      { k: "bh", n: "Блок халаагч (2 ц)", bool: true, v: false },
      { k: "bw", n: "Аккумуляторын халаагч", bool: true, v: false },
      { k: "gh", n: "Торон агаар халаагч", bool: true, v: false },
      { k: "soc", n: "Аккумуляторын цэнэг", u: "%", min: 30, max: 100, step: 5, v: 90 },
      { k: "cyc", n: "Ажлын мөчлөг", opts: Object.entries(DCYC).map(([a, o]) => [a, o.n]), v: "mid" },
      { k: "ts", n: "Дулааны хугацааны масштаб", u: "×", min: 1, max: 60, step: 1, v: 20 },
      { k: "cv", n: "График", opts: [["fl", "Бүрэн ачааллын муруй"], ["fu", "Түлш – чадал"], ["cy", "Мөчлөг"]], v: "fl" },
    ],
    actions: [{ k: "start", n: "Асаах", pri: true, icon: "play" }, { k: "step", n: "Ачааллын алхам", icon: "play" }, { k: "sweep", n: "Бүрэн ачааллын муруй", icon: "play" }, { k: "cyc", n: "Ажлын мөчлөг (LF)", icon: "timer" },
      { k: "rec", n: "Хэмжилт бичих", icon: "rec" }, { k: "stop", n: "Унтраах", icon: "stop" }, { k: "chk", n: "Дүгнэх", icon: "check" }],
    chart: { x: "n, эрг/мин", y: "M, Н·м", type: "line", series: [{ n: "M" }, { n: "M хэмж" }, { n: "P×4" }, { n: "P×4 хэмж" }] },
    cols: ["Горим", "n, эрг/мин", "M_гол, Н·м", "P, кВт", "P_J1349, кВт", "Түлш, л/ц", "g_e, г/кВт·ц", "Тайлбар"],
    get view() { return fitV(X, [0.3, 11.0, 15.5], [0.0, 3.4, -1.0], 1.45, 0.85); },
    reset() { prm(); run = false; n = 0; w = 0; Te = S.ta + (S.bh ? 30 : 0); Tst = S.ta; crank = -1; hot = 0; lug = false; stall = false; sweep = -1; swN = 0; stepI = -1; settle = 0; cyc = null; FL.length = 0; FU.length = 0; CY.length = 0;
      R.fl = null; R.dr = { n0: NaN, nr: NaN, ns: 0 }; R.alt = null; R.cyc = null; R.cold = null; R.coldLoad = false; R.hotStop = false; R.starts = 0; I._cw = false; dCF(S.turbo, dPa(S.h), S.ta, cf); bdKey = ""; setChart(); X.result(null); },
    onParam(k) { prm(); dCF(S.turbo, dPa(S.h), S.ta, cf);
      if (k === "bh" && !run) Te = Math.max(Te, S.bh ? S.ta + 30 : S.ta); if (k === "ta" && !run) Te = S.ta + (S.bh ? 30 : 0);
      if (k === "pv" && run && Te < 40 && S.pv > 60) { R.coldLoad = true; X.note("Хөдөлгүүр хүйтэн (T < 40 °C) — эхлээд сул эргэлтэд халаана уу", true); }
      if (["asp", "gov", "dr", "tr", "nset", "h", "ta"].includes(k)) { X.step(0); setChart(); } if (k === "cv") setChart(); bdKey = ""; },
    onAction(k) {
      prm();
      if (k === "start") { if (run) { X.note("Хөдөлгүүр ажиллаж байна"); return; } if (crank >= 0) return; if (Tst > 110) { X.note(`Стартер хэт халсан (${nf(Tst, 0)} °C) — 2 мин хүлээнэ үү`, true); return; }
        if (S.soc < 0.32) { X.note("Аккумулятор цэнэггүй — цэнэглэнэ үү", true); return; } crankCalc(); crank = 0; stall = false; R.starts++; X.step(1); }
      else if (k === "stop") { if (!run) return; if (hot > 0.45) { R.hotStop = true; X.note("Ачааллын дараа шууд унтраав — турбо холхивч тосгүй халах эрсдэлтэй (3–5 мин сул эргэлт)", true); } run = false; sweep = -1; cyc = null; stepI = -1; rowM("Унтраав", hot > 0.45 ? "халуун үед" : "хөргөсний дараа"); }
      else if (!run && k !== "chk" && k !== "rec") { X.note("Эхлээд хөдөлгүүрийг асаана уу", true); return; }
      else if (k === "step") { const L = [0, 0.25, 0.5, 0.75, 1.0, 1.1]; stepI = (stepI + 1) % L.length; const Mt = L[stepI] * (site() * dMfl(S.nset, S.tr) - dFan(S.nset)); X.setParam("pv", Math.round(clamp(Mt * 20 * Math.PI * DE.ehm / DE.Vp, 0, 260) / 2) * 2); prm(); settle = 2.5; X.step(2);
        if (Te < 40 && L[stepI] > 0.3) { R.coldLoad = true; X.note("Хүйтэн хөдөлгүүрийг ачаалж байна", true); } }
      else if (k === "sweep") { if (sweep >= 0) return; FL.length = 0; swN = 0; sweep = 0; X.setParam("pv", 0); prm(); if (P.cv !== "fl") X.setParam("cv", "fl"); setChart(); X.step(3); }
      else if (k === "cyc") { if (cyc) return; startCycle(); X.step(4); }
      if (k === "rec") { const m = rowM("Хэмжилт", `h ${nf(S.h, 0)} м, T_a ${nf(S.ta, 0)} °C, CF ${nf(cf.cf, 3)}`); if (run && m.Pn > 0) { FU.push([+m.Pn.toFixed(1), +m.fu.toFixed(2)]); if (FU.length > 60) FU.shift(); if (P.cv === "fu") setChart(); } }
      if (k === "chk") checks();
      bdKey = "";
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05); if (!(st > 0)) return; prm(); const sc = S.ts;
      // асаалт
      if (crank >= 0) { crank += st; crankCalc(); n = CK.nc; S.soc = Math.max(0.3, S.soc - st * 0.004 * (CK.Mcr / Math.max(1, CK.Mmax))); Tst += st * 7;
        if (CK.ign && crank > 1.5) { crank = -1; run = true; n = Math.max(n, 400); rowM("Асав", `n_эрг ${nf(CK.nc, 0)}, T_c ${nf(CK.Tc - 273.15, 0)} °C`); if (S.ta <= -25) R.cold = { ta: S.ta, aids: [S.bh ? "блок халаагч" : "", S.bw ? "аккум. халаагч" : "", S.gh ? "торон халаагч" : "", DOIL[S.oil].n].filter(Boolean).join(", ") }; X.step(1); }
        else if (crank >= 10) { crank = -1; n = 0; const why = CK.gel ? "түлш парафинжсэн" : CK.nc < 80 ? `эргүүлэх хурд бага (${nf(CK.nc, 0)} < 80)` : `шахалтын T бага (${nf(CK.Tc - 273.15, 0)} °C)`; rowM("Асаагүй", why); X.note("Асаагүй: " + why + ". 2 мин хүлээгээд дахин оролдоно уу", true); }
        if (Math.abs(S.soc * 100 - num(P.soc, 30, 100, 90)) >= 1) X.setParam("soc", Math.round(S.soc * 20) * 5); }
      else Tst += (S.ta - Tst) * Math.min(1, st * 0.02 * sc);
      // хөдөлгүүрийн динамик: J·dω/dt = M_хөд − M_ач (регулятор шууд, lug муруйгаар хязгаарлагдана)
      lug = false;
      if (run) { const ne = nEq(), nsub = 10, h = st / nsub;
        for (let k = 0; k < nsub; k++) { const nn = Math.max(1, n), om = nn * TAU / 60; n = clamp((om + (Meng(nn) - ML(nn)) / DE.J * h) * 60 / TAU, 0, n0() + 50); }
        if (!Number.isFinite(ne)) { lug = true; if (n < 600) { run = false; stall = true; sweep = -1; cyc = null; rowM("Зогсов", "ачаалал M_max-аас их"); X.note("Хөдөлгүүр ачааллаас зогсов — ачааллыг бууруулж дахин асаана уу", true); } }
        else if (n < S.nset * 0.98 && Mpump() > 0) lug = n < DE.npk * 1.05;
        Te += ((88 - Te) / 300 + (Mpump() * n / 9549 / DE.Pr) * 0.05) * st * sc; const lf = Mpump() * n / 9549 / DE.Pr; hot += (lf - hot) * Math.min(1, st * sc / 60);
      } else { n = Math.max(0, n - st * 900); Te += ((S.ta + (S.bh ? 30 : 0)) - Te) / 1800 * st * sc; hot *= Math.max(0, 1 - st * sc / 120); }
      Te = clamp(fin(Te, 20), -45, 120);
      // ачааллын алхмыг тогтворжсоны дараа бичих
      if (settle > 0 && run) { settle -= st; if (settle <= 0) { const m = rowM(`Алхам ${[0, 25, 50, 75, 100, 110][stepI]} %`, lug ? "lug" : "");
        if (stepI === 0) { R.dr.n0 = n; R.dr.ns = S.nset; } if (stepI === 4 && R.dr.ns === S.nset) R.dr.nr = n; if (m.Pn > 0) { FU.push([+m.Pn.toFixed(1), +m.fu.toFixed(2)]); if (FU.length > 60) FU.shift(); } } }
      // бүрэн ачааллын муруй: ачааллыг аажим нэмж 100 эрг/мин тутамд цэг авна
      if (sweep >= 0 && run) { sweep += st; X.setParam("pv", Math.min(260, num(P.pv, 0, 260, 0) + st * 24)); prm();
        // босго: эхлээд n₀ − 30 (регуляторын шулуун), дараа нь 100-д хуваагдах эргэлт бүрт
        const g0 = n0() - 30, nt = swN === 0 ? g0 : Math.floor(g0 / 100) * 100 - (swN - 1) * 100;
        if (n <= nt && sweep > 0.3) { const m = meas(); FL.push([+n.toFixed(0), +m.Ms.toFixed(1)]); swN++; if (P.cv === "fl") setChart(); }
        if (n < DE.npk - 250 || swN > 16 || S.pv >= 259) { sweep = -1; X.setParam("pv", 0); prm(); let Mm = 0, nM = 0; for (const q of FL) if (q[1] > Mm) { Mm = q[1]; nM = q[0]; } let Mr = NaN, best = 1e9; for (const q of FL) if (Math.abs(q[0] - S.nset) < best && q[0] <= S.nset + 5) { best = Math.abs(q[0] - S.nset); Mr = q[1]; }
          if (FL.length >= 4 && Mr > 0) { R.fl = { Mmax: Mm, nM, Mr, tr: (Mm - Mr) / Mr }; X.row(["Lug муруй", nf(nM, 0), nf(Mm, 0), "—", "—", "—", "—", `TR = ${nf((Mm - Mr) / Mr * 100, 1)} %`]); if (S.h >= 1000) { dCF(S.turbo, dPa(S.h), S.ta, cf); R.alt = { h: S.h, fa: cf.fa, ok: cf.ok }; } } setChart(); } }
      // ажлын мөчлөг (×3 хурдасгасан)
      if (cyc && run) { const dtc = st * 3, Lc = cycLen(cyc); cycT += dtc; let tt = cycT % Lc, fr = 0; for (const s of cyc.seg) { if (tt < s[0]) { fr = s[1]; break; } tt -= s[0]; }
        const Mt = fr * site() * dMfl(S.nset, S.tr) - dFan(n); X.setParam("pv", Math.round(clamp(Mt * 20 * Math.PI * DE.ehm / DE.Vp, 0, 260))); prm(); const m = meas(); cycE += m.Pn * dtc; cycF += m.fu * dtc;
        if (I._cy(st)) { CY.push([+cycT.toFixed(1), +m.Pn.toFixed(1), +(m.fu * 5).toFixed(1)]); if (P.cv === "cy") { X.plot(0, +cycT.toFixed(1), +m.Pn.toFixed(1)); X.plot(1, +cycT.toFixed(1), +(m.fu * 5).toFixed(1)); } }
        if (cycT >= 2 * Lc) { const Pm = cycE / cycT, lf = Pm / DE.Pr, lh = cycF / cycT / DE.rf, est = lf * DE.Pr * (dFuel(DE.Pr * 0.75 + dFan(S.nset) * S.nset * TAU / 60000, S.nset) / (DE.Pr * 0.75)) / DE.rf;
          R.cyc = { n: cyc.n, lf, lh, est }; X.row([`Мөчлөг: ${cyc.n}`, nf(S.nset, 0), "—", nf(Pm, 1), "—", nf(lh, 1), cycE > 0 ? nf(cycF / cycE * 1000, 0) : "—", `LF ${nf(lf, 2)}; тогтмол g_e-ээр ${nf(est, 1)} л/ц`]); cyc = null; X.setParam("pv", 0); prm(); X.step(4); } }
      // дүрс
      const om = n * TAU / 60; fan.rotation.x += om * st * 0.5; fly.rotation.x += om * st * 0.2; shaft.rotation.x += om * st * 0.2; hw.rotation.z = -S.pv / 260 * 5;
      const ld = Mpump() / DMr; vib += st * om; eng.position.y = 0.1 + (run || crank >= 0 ? Math.sin(vib * 3) * 0.004 * (1 + 2 * ld) : 0); grid.material.emissiveIntensity = S.gh && (crank >= 0 || !run) ? 1.4 : 0;
      bwPad.material.color.copy(S.bw ? CO_ON : CO_OFF); cord.material.color.copy(S.bh ? CO_ON : CO_OFF); ch.material.color.copy(S.ta < 0 ? CH_C : S.ta > 35 ? CH_H : CH_N); ch.material.opacity = S.ta < -10 ? 0.22 : 0.1;
      const a = site(), black = run ? clamp((ld - 0.7) * 2.2 * (S.turbo ? 0.6 : 1.4 - a) + (lug ? 0.8 : 0), 0, 1) : 0, white = crank >= 0 ? clamp((DE.Tign + 60 - CK.Tc) / 120, 0.2, 1) : run && Te < 30 ? 0.5 : 0, rate = run || crank >= 0 ? 0.2 + 0.8 * Math.max(black, white, ld) : 0;
      smat.color.setRGB(white > black ? 0.85 : 0.05, white > black ? 0.85 : 0.05, white > black ? 0.88 : 0.06); smat.opacity = 0.25 + 0.5 * Math.max(black, white);
      for (let i = 0; i < NS; i++) { sage[i] += st; if (sage[i] > 2.6) { if (sr() < rate * st * 25) { spos[i * 3] = -1.0 + (sr() - 0.5) * 0.1; spos[i * 3 + 1] = 4.3; spos[i * 3 + 2] = -1.15 + (sr() - 0.5) * 0.1; sage[i] = 0; } else { spos[i * 3 + 1] = -50; sage[i] = 2.6 + sr(); } continue; }
        if (spos[i * 3 + 1] > -10) { spos[i * 3 + 1] += 0.8 * st; spos[i * 3] += 0.3 * st * (0.5 + sr()); spos[i * 3 + 2] += 0.12 * st * (sr() - 0.5); } }
      sgeo.attributes.position.needsUpdate = true;
      if (run && Te < 40 && Mpump() > 0.3 * DMr && !I._cw) { I._cw = true; R.coldLoad = true; }
      if (I._g(st)) drawBoard();
    },
    _g: gate(5), _cy: gate(4), _sw: gate(5), _cw: false,
    read() { const m = meas(); return [["Эргэлт n", nf(n, 0), "эрг/мин"], ["Момент (гол)", nf(m.Ms, 0), "Н·м"], ["Цэвэр чадал / J1349", `${nf(m.Pn, 1)} / ${nf(m.Pc, 1)}`, "кВт"], ["Түлш / g_e", `${nf(m.lh, 1)} л/ц / ${nf(m.ge, 0)}`, "г/кВт·ц"],
      ["Газар дээрх α / f_a", `${nf(site(), 3)} / ${nf(cf.fa, 3)}`], ["Хөдөлгүүрийн T", nf(Te, 0), "°C"], ["Эргүүлэх хурд / T_шахалт", `${nf(crankCalc().nc, 0)} / ${nf(CK.Tc - 273.15, 0)}`, "эрг/мин / °C"], ["Аккум. цэнэг / стартер T", `${nf(S.soc * 100, 0)} % / ${nf(Tst, 0)} °C`]]; },
    busy: () => crank >= 0 || sweep >= 0 || !!cyc || settle > 0 || (run && Math.abs(n - (Number.isFinite(nEq()) ? nEq() : 0)) > 5),
    snap: () => ({ run, n: +n.toFixed(1), Te: +Te.toFixed(2), Tst: +Tst.toFixed(1), crank: +crank.toFixed(2), hot: +hot.toFixed(3), stall, sweep: +sweep.toFixed(2), swN, stepI, settle: +settle.toFixed(2), cyc: cyc ? keyT(DCYC, P.cyc, "mid") : null, cycT: +cycT.toFixed(2), cycE: +cycE.toFixed(2), cycF: +cycF.toFixed(4),
      FL: FL.slice(-30), FU: FU.slice(-60), CY: CY.slice(-200), R }),
    load(o) {
      if (!o || typeof o !== "object") return; prm(); run = !!o.run; n = num(o.n, 0, 3000, 0); Te = num(o.Te, -45, 120, Te); Tst = num(o.Tst, -45, 200, Tst); crank = num(o.crank, -1, 10, -1); hot = num(o.hot, 0, 2, 0); stall = !!o.stall;
      sweep = num(o.sweep, -1, 600, -1); swN = num(o.swN, 0, 40, 0) | 0; stepI = clamp(num(o.stepI, -1, 5, -1) | 0, -1, 5); settle = num(o.settle, 0, 5, 0);
      cyc = o.cyc != null && Object.hasOwn(DCYC, String(o.cyc)) ? DCYC[String(o.cyc)] : null; cycT = num(o.cycT, 0, 1e4, 0); cycE = num(o.cycE, 0, 1e7, 0); cycF = num(o.cycF, 0, 1e6, 0);
      const pr = (a, m, k) => (Array.isArray(a) ? a.slice(-m).filter((q) => Array.isArray(q)).map((q) => Array.from({ length: k }, (_, i) => num(q[i], -1e5, 1e5, 0))) : []);
      FL.length = 0; FL.push(...pr(o.FL, 30, 2)); FU.length = 0; FU.push(...pr(o.FU, 60, 2)); CY.length = 0; CY.push(...pr(o.CY, 200, 3));
      const r = o.R && typeof o.R === "object" ? o.R : {}, ob = (q) => q && typeof q === "object";
      R.fl = ob(r.fl) ? { Mmax: num(r.fl.Mmax, 0, 2000, 0), nM: num(r.fl.nM, 0, 3000, 0), Mr: num(r.fl.Mr, 0, 2000, 0), tr: num(r.fl.tr, -1, 2, 0) } : null;
      R.dr = ob(r.dr) ? { n0: r.dr.n0 == null ? NaN : num(r.dr.n0, 0, 3000, NaN), nr: r.dr.nr == null ? NaN : num(r.dr.nr, 0, 3000, NaN), ns: num(r.dr.ns, 0, 3000, 0) } : { n0: NaN, nr: NaN, ns: 0 };
      R.alt = ob(r.alt) ? { h: num(r.alt.h, 0, 5000, 0), fa: num(r.alt.fa, 0, 3, 1), ok: !!r.alt.ok } : null; R.cyc = ob(r.cyc) ? { n: String(r.cyc.n || "").slice(0, 40), lf: num(r.cyc.lf, 0, 2, 0), lh: num(r.cyc.lh, 0, 200, 0), est: num(r.cyc.est, 0, 200, 0) } : null;
      R.cold = ob(r.cold) ? { ta: num(r.cold.ta, -50, 50, 0), aids: String(r.cold.aids || "").slice(0, 120) } : null; R.coldLoad = !!r.coldLoad; R.hotStop = !!r.hotStop; R.starts = num(r.starts, 0, 1e4, 0) | 0;
      dCF(S.turbo, dPa(S.h), S.ta, cf); bdKey = "";
    },
    dispose() { sgeo.dispose(); smat.dispose(); },
  };
  return I;
};

/* ======================= wear — Гинжит явах ангийн элэгдлийн хэмжилт, унжилт, тосны шинжилгээний чиг хандлага ======================= */
// 20 т ангиллын гинжит бульдозерын нэг талын явах анги (сургалтын утга, үйлдвэрлэгчийн хүснэгт биш): алхам 203.2 мм (4 алхам 812.8 мм), 40 үе.
const WC = {
  pitch: { n: "4 үеийн алхам", nw: 812.8, lim: 824.8, up: true, tool: "хэмжих тууз (4 алхам, дээд салаа)", r: [16, 30] },
  bush: { n: "Втулкийн гадна Ø", nw: 66.7, lim: 60.7, tool: "гадна штангенциркуль", r: [12, 26] },
  link: { n: "Гинжний өндөр", nw: 116.0, lim: 106.0, tool: "гүний штангенциркуль", r: [10, 24] },
  roll: { n: "Тулах булны Ø", nw: 200.0, lim: 182.0, tool: "булны хэмжүүр", r: [12, 28] },
  grs: { n: "Шүдний өндөр", nw: 65.0, lim: 25.0, tool: "шугам (шүдний орой хүртэл)", r: [14, 32] },
};
const WK = Object.keys(WC), WN = 40, WL = 1.0, Ww = 1.75, We0 = 40, WSPEC = [25, 40];
const WOIL = {
  eng: { n: "Хөдөлгүүр", base: [12, 3, 5, 3, 1, 2, 3], lim: [[60, 100], [30, 60], [15, 25], [12, 20], [8, 15], [25, 40], [30, 60]], faults: ["ok", "dust", "cool", "brg"] },
  fd: { n: "Эцсийн дамжуулга", base: [90, 4, 8, 2, 2, 1, 3], lim: [[300, 600], [40, 80], [30, 60], [15, 30], [10, 20], [30, 60], [40, 80]], faults: ["ok", "dust", "gear"] },
};
const WEL = ["Fe", "Cu", "Si", "Al", "Cr", "Pb", "Na"], WELC = ["#dc2626", "#d97706", "#2563eb", "#64748b", "#7c3aed", "#0f766e", "#db2777"];
// гэмтлийн «гарын үсэг» (дээж бүрд нэмэгдэх ppm): тоос — Si, Al, Fe, Cr; хөргөлтийн шингэн — Na, Cu; холхивч — Cu, Pb, Fe; араа — Fe, Cr
const WSIG = { dust: [6, 0, 7, 2, 1, 0, 0], cool: [0, 5, 0, 0, 0, 0, 12], brg: [3, 6, 0, 0, 0, 5, 0], gear: [55, 0, 0, 0, 2.5, 0, 0], ok: [0, 0, 0, 0, 0, 0, 0] };
const WDX = [["ok", "Хэвийн"], ["dust", "Тоос нэвтэрсэн"], ["cool", "Хөргөлтийн шингэн"], ["brg", "Холхивчийн элэгдэл"], ["gear", "Арааны элэгдэл"]];
const WDEC = [["cont", "Үргэлжлүүлэх (500 ц)"], ["adj", "Зөвхөн унжилт тохируулах"], ["turn", "Втулк, пальц эргүүлэх"], ["chain", "Гинжийг бүтнээр солих"], ["roll", "Тулах бул солих"]];
const wPct = (c, v) => (c.up ? (v - c.nw) / (c.lim - c.nw) : (c.nw - v) / (c.nw - c.lim)) * 100;

M.wear = (X) => {
  const P = X.p, K = 2.0, NP = 320, PX = new Float32Array(NP), PY = new Float32Array(NP), PS = new Float32Array(NP);
  let seed = newSeed(), SC = null, eG = We0, s0 = 0, drv = 0, taut = false, tool = "", meas = {}, oilS = [], nM = 0, chk = null, dirty = true;
  // хувилбар: машины цаг, бүрдэл бүрийн элэгдэл %, тосны дээж (seed-ээр)
  function scen() {
    const r = rng(seed), H = Math.round((1800 + r() * 3600) / 50) * 50, sev = 0.8 + r() * 0.5, W = {};
    for (const k of WK) { const c = WC[k]; W[k] = clamp((c.r[0] + r() * (c.r[1] - c.r[0])) * sev * H / 1000, 3, 135); }
    if (r() < 0.3) W.link = Math.max(W.link, 62 + r() * 40);
    const cmp = r() < 0.55 ? "eng" : "fd", o = WOIL[cmp], fault = o.faults[(r() * o.faults.length) | 0], k0 = 2 + ((r() * 4) | 0), S = [];
    for (let i = 0; i < 8; i++) { const hrs = Math.max(250, H - (7 - i) * 250), g = Math.max(0, i - k0 + 1), row = [hrs];
      for (let e = 0; e < 7; e++) row.push(Math.max(0, Math.round((o.base[e] * (0.9 + 0.2 * r()) + WSIG[fault][e] * g * g * 0.55 * (cmp === "fd" && e === 2 ? 2 : 1)) * 10) / 10)); S.push(row); }
    const pt = WC.pitch.nw + (WC.pitch.lim - WC.pitch.nw) * W.pitch / 100, exOk = WN * (pt / 4 - WC.pitch.nw / 4) + 3.43, eOk = We0 + (exOk - 8 * 32 * 32 / (3 * 1000 * 0.7)) / 2;
    const e0 = clamp(eOk + (r() < 0.5 ? -(14 + r() * 12) : 20 + r() * 20), 0, 140);
    return { H, W, cmp, fault, S, e0, nz: r() * 1000 | 0 };
  }
  const ptrue = (k) => { const c = WC[k]; return c.nw + (c.lim - c.nw) * SC.W[k] / 100; };
  const excess = (e = eG) => WN * (ptrue("pitch") / 4 - WC.pitch.nw / 4) + 3.43 + 2 * (We0 - e);
  const sagMM = (e) => { const ex = excess(e); return ex <= 0.2 ? 0.5 : Math.sqrt(3 * WL * 1000 * 0.7 * ex / 8); };
  const WSPR = 180, tensKN = () => Math.min(WSPR, Ww * WL * WL / (8 * Math.max(0.5, sagMM()) / 1000));
  const kT = () => { const f = sagMM(); return f < WSPEC[0] ? 1 + 3 * ((WSPEC[0] - f) / WSPEC[0]) ** 2 : 1; };
  // шийдвэр: ирсэн үеийн (тохируулахаас өмнөх) унжилтаар — хэмжээнээс гарсан бол «унжилт тохируулах»
  function decision() { const W = SC.W, f = sagMM(SC.e0);
    if (W.link >= 100 || (W.pitch >= 100 && W.bush >= 100)) return "chain";
    if (W.pitch >= 85) return W.link < 60 && W.bush < 100 ? "turn" : "chain";
    if (W.roll >= 100) return "roll";
    if (f < WSPEC[0] || f > WSPEC[1]) return "adj"; return "cont"; }
  /* ---- 3D: явах анги (метрээр, масштаб K) ---- */
  const uc = new T.Group(); uc.scale.setScalar(K); uc.position.set(-0.6, 0, 0.9); X.g.add(uc);
  const steel = X.mat("#52525b", { m: 0.6, r: 0.45 }), yel = X.mat("#e0a100", { m: 0.3, r: 0.5 }), dark = X.mat("#27272a", { m: 0.5, r: 0.55 });
  const ua = (m, x, y, z) => { m.position.set(x, y, z); uc.add(m); return m; };
  const XS = -1.45, YB = 0.14, RS = 0.40, RI = 0.36, xI = () => 1.50 + eG / 1000, YS = YB + RS, YI = YB + RI, CR1 = 0.65, CR2 = -0.45, YCR = 0.9;
  X.tag(ua(boxC(X, 2.6, 0.32, 0.34, yel), 0.0, 0.52, 0), "Гинжний рам (track frame)");
  const spr = ua(new T.Group(), XS, YS, 0); spr.add(cylA(X, RS - 0.04, 0.16, steel, "z", 28)); for (let i = 0; i < 11; i++) { const t = boxC(X, 0.07, 0.1, 0.12, dark); const a = i * TAU / 11; t.position.set(Math.cos(a) * (RS - 0.01), Math.sin(a) * (RS - 0.01), 0); t.rotation.z = a; spr.add(t); }
  X.tag(spr.children[0], "Хөтлөх од (сегментүүд): шүдний профилийг шаблоноор шалгана");
  const idl = ua(new T.Group(), 1.5, YI, 0); idl.add(cylA(X, RI - 0.02, 0.22, steel, "z", 28)); idl.add(cylA(X, RI + 0.03, 0.05, dark, "z", 28)); X.tag(idl.children[0], "Чиглүүлэх дугуй: тосолгооны цилиндр ба буцаах пүршээр урагш шахагдана");
  const ROL = [-0.95, -0.55, -0.15, 0.25, 0.65, 1.05].map((x) => { const m = ua(cylA(X, 0.1, 0.3, steel, "z", 18), x, YB + 0.1 + 0.035, 0); m.add(cylA(X, 0.115, 0.04, dark, "z", 18)); return m; });
  X.tag(ROL[2], "Тулах бул (6 ш): тойргийн диаметрийг хэмжинэ");
  const CAR = [CR1, CR2].map((x) => ua(cylA(X, 0.08, 0.22, steel, "z", 16), x, YCR, -0.02)); X.tag(CAR[0], "Дэмжих бул (2 ш)");
  const gcyl = ua(cylA(X, 0.06, 0.5, X.mat("#334155", { m: 0.5 }), "x", 12), 0.9, 0.52, 0.2); const grod = ua(cylA(X, 0.035, 0.5, X.mat("#e5e7eb", { m: 0.9 }), "x", 10), 1.2, 0.52, 0.2);
  const nip = ua(X.cyl(0.02, 0.02, 0.07, "#facc15"), 0.72, 0.56, 0.27); X.tag(gcyl, "Тосолгооны (тохируулгын) цилиндр: тос шахахад дугуй урагшилна — хавхлагыг 1 эргэлтээс илүү сулруулахгүй");
  X.tag(nip, "Тос шахах хошуу / сулруулах хавхлага");
  const helix = []; for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU * 7; helix.push([i / 80 * 0.6, Math.cos(a) * 0.07, Math.sin(a) * 0.07]); }
  const spring = X.tube(helix, 0.012, "#16a34a", { seg: 240 }); spring.position.set(0.15, 0.52, 0.2); uc.add(spring); X.tag(spring, "Буцаах пүрш (recoil spring)");
  // гинж: тавцан (shoe), шүд (grouser), хажуу хавтан (link × 2), втулк
  const gShoe = new T.BoxGeometry(0.19, 0.022, 0.56), gGrs = new T.BoxGeometry(0.035, 1, 0.56), gLink = new T.BoxGeometry(0.21, 1, 0.05), gBush = new T.CylinderGeometry(1, 1, 0.34, 14); gGrs.translate(0, 0.5, 0); gBush.rotateX(Math.PI / 2);
  const mShoe = X.mat("#3f3f46", { m: 0.5, r: 0.6 }), mLink = X.mat("#57534e", { m: 0.6, r: 0.45 }), mBush = X.mat("#a8a29e", { m: 0.8, r: 0.3 });
  const iShoe = new T.InstancedMesh(gShoe, mShoe, WN), iGrs = new T.InstancedMesh(gGrs, mShoe, WN), iLink = new T.InstancedMesh(gLink, mLink, WN * 2), iBush = new T.InstancedMesh(gBush, mBush, WN);
  for (const im of [iShoe, iGrs, iLink, iBush]) { im.castShadow = true; im.frustumCulled = false; uc.add(im); }
  X.tag(iLink, "Гинжний үе (link): өндрийг хэмжинэ; пальц–втулкийн дотоод элэгдэл алхмыг уртасгана"); X.tag(iBush, "Втулк: гадна талыг од элэгдүүлнэ — гадна Ø-ийг хэмжинэ"); X.tag(iGrs, "Тавцангийн шүд (grouser)");
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _z = new T.Vector3(0, 0, 1);
  // гинжний зам (хаалттай, CCW): доод салаа → чиглүүлэгч дугуй → дээд салаа (унжилттай, ×4 томруулж) → од
  let PL = 1;
  function buildPath() {
    const xi = xI(), fv = Math.min(0.22, 4 * sagMM() / 1000), nB = 70, nA = 50, nT = 150, nS = NP - nB - nA - nT; let k = 0;
    for (let i = 0; i < nB; i++, k++) { PX[k] = XS + (xi - XS) * i / nB; PY[k] = YB; }
    for (let i = 0; i < nA; i++, k++) { const a = -Math.PI / 2 + Math.PI * i / nA; PX[k] = xi + RI * Math.cos(a); PY[k] = YI + RI * Math.sin(a); }
    // дээд салаа: дугуйн орой → дэмжих булны орой (×2) → одны орой; завсар бүрт параболын унжилт
    const yT0 = YI + RI, yC = YCR + 0.08, yT1 = YS + RS;
    for (let i = 0; i < nT; i++, k++) { const x = xi + (XS - xi) * i / nT; let u, y0, y1, f;
      if (x > CR1) { u = (xi - x) / (xi - CR1); y0 = yT0; y1 = yC; f = fv; } else if (x > CR2) { u = (CR1 - x) / (CR1 - CR2); y0 = yC; y1 = yC; f = 0.35 * fv; } else { u = (CR2 - x) / (CR2 - XS); y0 = yC; y1 = yT1; f = 0.2 * fv; }
      PX[k] = x; PY[k] = y0 + (y1 - y0) * u - f * 4 * u * (1 - u); }
    for (let i = 0; i < nS; i++, k++) { const a = Math.PI / 2 + Math.PI * i / nS; PX[k] = XS + RS * Math.cos(a); PY[k] = YS + RS * Math.sin(a); }
    PS[0] = 0; for (let i = 1; i < NP; i++) PS[i] = PS[i - 1] + Math.hypot(PX[i] - PX[i - 1], PY[i] - PY[i - 1]); PL = PS[NP - 1] + Math.hypot(PX[0] - PX[NP - 1], PY[0] - PY[NP - 1]);
    idl.position.x = xi; grod.position.x = 1.0 + eG / 1000 * 1.5; spring.scale.x = 1 - eG / 1000 * 0.5; dirty = true;
  }
  const PT = { x: 0, y: 0, a: 0 };
  function at(s) { s = ((s % PL) + PL) % PL; let lo = 0, hi = NP - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (PS[m] <= s) lo = m; else hi = m; }
    const j = lo + 1 < NP ? lo + 1 : 0, seg = (j ? PS[j] : PL) - PS[lo] || 1e-6, u = (s - PS[lo]) / seg; PT.x = PX[lo] + (PX[j] - PX[lo]) * u; PT.y = PY[lo] + (PY[j] - PY[lo]) * u; PT.a = Math.atan2(PY[j] - PY[lo], PX[j] - PX[lo]); return PT; }
  function placeChain() {
    const W = SC.W, hL = (WC.link.nw - (WC.link.nw - WC.link.lim) * W.link / 100) / 1000, rB = (WC.bush.nw - (WC.bush.nw - WC.bush.lim) * W.bush / 100) / 2000, hG = (WC.grs.nw - (WC.grs.nw - WC.grs.lim) * W.grs / 100) / 1000, dp = PL / WN;
    for (let k = 0; k < WN; k++) { at(s0 + k * dp); const c = Math.cos(PT.a), s = Math.sin(PT.a), nx = s, ny = -c; _q.setFromAxisAngle(_z, PT.a);
      _p.set(PT.x, PT.y, 0); _s.set(rB, rB, 1); _m.compose(_p, _q, _s); iBush.setMatrixAt(k, _m);
      at(s0 + (k + 0.5) * dp); const c2 = Math.cos(PT.a), s2 = Math.sin(PT.a), nx2 = s2, ny2 = -c2; _q.setFromAxisAngle(_z, PT.a);
      for (const sd of [-1, 1]) { _p.set(PT.x - nx2 * (hL * 0.1), PT.y - ny2 * (hL * 0.1), sd * 0.2); _s.set(1, hL, 1); _m.compose(_p, _q, _s); iLink.setMatrixAt(2 * k + (sd > 0 ? 1 : 0), _m); }
      _p.set(PT.x + nx2 * (hL * 0.4 + 0.012), PT.y + ny2 * (hL * 0.4 + 0.012), 0); _s.set(1, 1, 1); _m.compose(_p, _q, _s); iShoe.setMatrixAt(k, _m);
      _p.set(PT.x + nx2 * (hL * 0.4 + 0.022), PT.y + ny2 * (hL * 0.4 + 0.022), 0); _s.set(1, hG, 1); _q.setFromAxisAngle(_z, PT.a + Math.PI); _m.compose(_p, _q, _s); iGrs.setMatrixAt(k, _m); }
    for (const im of [iShoe, iGrs, iLink, iBush]) im.instanceMatrix.needsUpdate = true;
    const rr0 = (WC.roll.nw - (WC.roll.nw - WC.roll.lim) * W.roll / 100) / 2000; for (const r of ROL) { r.scale.set(rr0 / 0.1, rr0 / 0.1, 1); r.position.y = YB + rr0 + 0.035; }
    dirty = false;
  }
  // хэмжих багаж ба заалт
  const tg = new T.Group(); uc.add(tg); const tMat = X.mat("#facc15", { m: 0.3, r: 0.4 });
  const TL = { pitch: boxC(X, 0.81, 0.008, 0.03, tMat), bush: boxC(X, 0.03, 0.16, 0.03, tMat), link: boxC(X, 0.02, 0.2, 0.06, tMat), roll: new T.Mesh(new T.TorusGeometry(0.1, 0.008, 6, 28), tMat), grs: boxC(X, 0.012, 0.12, 0.04, tMat), sag: boxC(X, 1.0, 0.012, 0.035, X.mat("#38bdf8", { m: 0.4 })) };
  for (const k in TL) { TL[k].visible = false; tg.add(TL[k]); }
  const lbl = spriteLbl(1.7); lbl.sp.visible = false; X.g.add(lbl.sp);
  function showTool(k, txt2) {
    for (const q in TL) TL[q].visible = q === k; tool = k; const t = TL[k]; let px = 0, py = 0;
    if (k === "pitch") { const x = 0.0; t.position.set(x - 0.0, 0.0, 0.31); at(PL * 0.55); t.position.set(PT.x, PT.y + 0.09, 0.31); t.rotation.z = PT.a + Math.PI; px = PT.x; py = PT.y + 0.12; }
    else if (k === "bush") { at(PL * 0.2); t.position.set(PT.x, PT.y, 0.3); px = PT.x; py = PT.y - 0.05; }
    else if (k === "link") { at(PL * 0.3); t.position.set(PT.x, PT.y + 0.03, 0.26); px = PT.x; py = PT.y + 0.1; }
    else if (k === "roll") { const r = ROL[2]; t.position.set(r.position.x, r.position.y, 0.17); t.scale.setScalar(r.scale.x * 1.02); px = r.position.x; py = r.position.y + 0.15; }
    else if (k === "grs") { at(PL * 0.62); t.position.set(PT.x, PT.y + 0.1, 0.3); px = PT.x; py = PT.y + 0.18; }
    else if (k === "sag") { const xi = xI(); t.position.set((xi + CR1) / 2, (YI + RI + YCR + 0.08) / 2 + 0.05, 0.0); t.rotation.z = Math.atan2(YCR + 0.08 - (YI + RI), CR1 - xi); t.scale.x = (xi - CR1) / 1.0; px = (xi + CR1) / 2; py = YI + RI + 0.12; }
    lbl.sp.position.set(uc.position.x + px * K, py * K + 0.35, uc.position.z + 0.9); lbl.sp.visible = true; lbl.set(txt2, "#0f172a");
  }
  // тосны шинжилгээний тайлан
  const bd = board(X, 7.6, 3.8, { y: 1.2, px: 1024, bg: "#ffffff", tx: 0.1 }); X.add(bd.g, 0.4, 0, -4.2); X.tag(bd.scr.mesh, "Тосны спектрийн шинжилгээний тайлан (ppm) — чиг хандлагыг унших");
  let bdKey = "";
  function drawBoard() {
    const key = seed + "|" + nM + "|" + (P.dx || "") + "|" + (chk ? 1 : 0); if (key === bdKey) return; bdKey = key; const o = WOIL[SC.cmp];
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); c.fillStyle = "#0f766e"; c.fillRect(0, 0, W, 58);
      txt(c, `Тосны шинжилгээ (ICP, ppm): ${o.n} · ${SC.H} ц · дээж 250 ц тутам`, 18, 30, { f: FN(32, 800), c: "#ffffff", mw: W - 36 });
      // хүснэгт: толгой + 8 дээж + хязгаарын мөр (анхааруулга/ноцтой) — 26–28 px
      const x0 = 18, cw = (W - 36) / 8, y0 = 62, rh = 36, ty = (y) => y + 16;
      txt(c, "Цаг", x0 + 6, ty(y0), { f: FN(26, 800), c: "#334155" }); WEL.forEach((e, i) => txt(c, e, x0 + cw * (i + 1) + cw / 2, ty(y0), { f: FN(28, 800), c: WELC[i], a: "center" }));
      SC.S.forEach((r, j) => { const y = y0 + rh * (j + 1); c.fillStyle = j % 2 ? "#f8fafc" : "#ffffff"; c.fillRect(x0, y - 2, W - 36, rh); txt(c, String(r[0]), x0 + 6, ty(y), { f: FN(26, 700), c: "#334155" });
        for (let i = 0; i < 7; i++) { const v = r[i + 1], L2 = o.lim[i], cc = v >= L2[1] ? "#dc2626" : v >= L2[0] ? "#d97706" : "#0f172a"; if (v >= L2[0]) { c.fillStyle = v >= L2[1] ? "#fee2e2" : "#fef3c7"; c.fillRect(x0 + cw * (i + 1) + 8, y, cw - 16, rh - 4); }
          txt(c, nf(v, v < 10 ? 1 : 0), x0 + cw * (i + 1) + cw / 2, ty(y), { f: FN(26, 700), c: cc, a: "center", mw: cw - 12 }); } });
      const yl = y0 + rh * (SC.S.length + 1); c.fillStyle = "#e2e8f0"; c.fillRect(x0, yl - 2, W - 36, rh); txt(c, "Хязг.", x0 + 6, ty(yl), { f: FN(24, 800), c: "#475569", mw: cw - 10 });
      for (let i = 0; i < 7; i++) txt(c, `${o.lim[i][0]}/${o.lim[i][1]}`, x0 + cw * (i + 1) + cw / 2, ty(yl), { f: FN(24, 700), c: "#475569", a: "center", mw: cw - 12 });
      txt(c, "Si:Al ≈ 3–4 тоос · Na+Cu хөргөлтийн шингэн · Cu+Pb холхивч · Fe+Cr араа", x0, Math.min(H - 18, yl + rh + 22), { f: FN(24, 700), c: "#475569", mw: W - 36 });
    });
  }
  /* ---- график ---- */
  function setChart() {
    X.plotClear();
    if (P.cv === "wr") { X.chartCfg({ x: "", y: "Элэгдэл, %", type: "line", series: [{ n: "%" }] }); const L2 = []; for (const k of WK) if (meas[k]) L2.push([WC[k].n, +meas[k].w.toFixed(0), meas[k].w >= 100 ? "#dc2626" : meas[k].w >= 70 ? "#f59e0b" : "#16a34a"]); X.bars(L2.length ? L2 : [["Хэмжилт алга", 0]]); return; }
    X.chartCfg({ x: "Машины цаг, ц", y: "ppm", type: "line", series: WEL.map((e, i) => ({ n: e, c: WELC[i] })) });
    for (let i = 0; i < 7; i++) X.plotSet(i, SC.S.map((r) => [r[0], r[i + 1]]));
  }
  function readout(k) { const c = WC[k], r = rng(seed ^ (SC.nz + nM * 7919 + k.length * 131)); let v = ptrue(k) + r.g() * 0.12; if (k === "pitch" && !taut) v -= 0.6 + r() * 1.1; return v; }
  function doMeas(k) {
    if (drv) { X.note("Гинж хөдөлж байна — машиныг зогсоож, хөдөлгүүрийг унтраагаад хэмжинэ", true); return; }
    const c = WC[k], v = readout(k), w = wPct(c, v), kt = k === "pitch" || k === "bush" ? kT() : 1, rem = w >= 100 ? 0 : SC.H * (100 - w) / Math.max(1, w) / kt;
    meas[k] = { v, w, rem, taut: k === "pitch" ? taut : true }; nM++;
    X.row([c.n, nf(c.nw, 1), nf(c.lim, 1), nf(v, 1), nf(w, 0), w >= 100 ? "хэтэрсэн" : nf(rem, 0), `${c.tool}${k === "pitch" && !taut ? " — СУЛ гинж дээр!" : ""}`]);
    showTool(k, [`${c.n}`, `${nf(v, 1)} мм · ${nf(w, 0)} %`]); X.step(k === "pitch" ? 1 : 2); if (P.cv === "wr") setChart();
    if (k === "pitch" && !taut) X.note("Алхмыг сул (унжсан) дээд салаан дээр хэмжвэл пальц–втулкийн завсар тэглэгдэхгүй тул бага гарна — машиныг урагш хөдөлгөж дээд салааг чангална уу", true);
  }
  function checks() {
    const ok = (b) => (b ? "✓" : "✗"), f = sagMM(), dec = keyT(Object.fromEntries(WDEC), P.dec, "cont"), dx = keyT(Object.fromEntries(WDX), P.dx, "ok"), right = decision();
    const allM = WK.every((k) => meas[k]) && !!meas.sag, items = [[allM, "Бүх бүрдлийг (алхам, втулк, гинжний өндөр, бул, шүд) ба унжилтыг хэмжсэн"], [!!meas.pitch && meas.pitch.taut, "Алхмыг чангалсан дээд салаан дээр хэмжсэн"],
      [f >= WSPEC[0] && f <= WSPEC[1], `Унжилт ${nf(f, 0)} мм — шаардлага ${WSPEC[0]}–${WSPEC[1]} мм (T = w·l²/(8f) = ${nf(tensKN(), 1)} кН${tensKN() >= WSPR ? ", пүршний урьдчилсан хүчээр хязгаарлагдав" : ""})`],
      [dec === right, `Явах ангийн шийдвэр: «${WDEC.find((q) => q[0] === dec)[1]}» ${dec === right ? "зөв" : `— зөв нь «${WDEC.find((q) => q[0] === right)[1]}»`}`],
      [dx === SC.fault, `Тосны онош: «${WDX.find((q) => q[0] === dx)[1]}» ${dx === SC.fault ? "зөв" : `— зөв нь «${WDX.find((q) => q[0] === SC.fault)[1]}»`}`]];
    const W = SC.W, sc = items.filter((x) => x[0]).length;
    // цагийн зардал (сургалтын утга, сая ₮): гинжний бүлэг 38, втулк эргүүлэх 9, од 6; эргүүлбэл гинжний ашиглалт ×1.55, эргүүлэхгүй бол од хамт солигдоно
    const H100 = SC.H * 100 / Math.max(1, W.pitch), cTurn = (38 + 9) / (H100 * 1.55) * 1e6, cRun = (38 + 6) / (H100 * 1.1) * 1e6;
    X.result(`<b>Явах анги ба тосны шинжилгээ: ${sc}/${items.length}</b><br>` + items.map(([b, s]) => `${ok(b)} ${s}`).join("<br>") +
      `<br><small>Бодит элэгдэл: ${WK.map((k) => `${WC[k].n} ${nf(W[k], 0)} %`).join(", ")}. Цагийн зардал: втулк эргүүлбэл ≈ ${nf(cTurn, 0)} ₮/ц, эргүүлэхгүй (од хамт) ≈ ${nf(cRun, 0)} ₮/ц (сургалтын утга).</small>`);
    chk = true; if (sc === items.length) X.step(4); else X.step(3);
  }
  const I = {
    title: "Гинжит явах анги: алхам, втулк, бул, шүдний элэгдлийн хэмжилт, унжилт тохируулах, тосны шинжилгээний чиг хандлага",
    goal: "Бульдозерын гинжит явах ангийн <b>4 үеийн алхам</b> (пальц–втулкийн дотоод элэгдэл), <b>втулкийн гадна Ø</b>, <b>гинжний өндөр</b>, <b>булны Ø</b>, <b>шүдний өндөр</b>-ийг хэмжиж элэгдэл % = (шинэ − хэмжсэн)/(шинэ − хязгаар)·100-г тооцох, элэгдлийн хурдаар үлдэх цагийг таамаглах; <b>унжилт</b>-ыг тосолгооны цилиндрээр шаардлагад оруулах; <b>втулк эргүүлэх / солих</b> шийдвэр гаргах; тосны спектрийн шинжилгээний <b>чиг хандлагаас</b> гэмтлийн эх үүсвэрийг тогтоох.",
    kit: ["Гинжит бульдозерын явах анги (1:5 загвар): од, чиглүүлэх дугуй, 6 тулах, 2 дэмжих бул, 40 үе", "Хэмжих тууз (4 алхам), гадна ба гүний штангенциркуль, булны хэмжүүр, шугам", "Тэгш шугам (унжилт хэмжих)", "Тос шахагч, тохируулгын цилиндрийн хавхлагын түлхүүр", "Тосны дээжний сав, ICP спектрийн шинжилгээний тайлан"],
    theory: "<p><b>Элэгдэл %</b> = (шинэ − хэмжсэн)/(шинэ − хязгаар)·100 (алхам, суултад — (хэмжсэн − шинэ)/(хязгаар − шинэ)). Шинэ ба хязгаарын утга нь машины үйлдвэрлэгчийн хүснэгтээс авагдана — энд <b>сургалтын утга</b>. Үлдэх цаг ≈ H·(100 − W)/W (шугаман элэгдэл гэж үзвэл; бодит муруй шугаман бус).</p>" +
      "<p><b>Дотоод элэгдэл:</b> пальц ба втулкийн хоорондох элэгдэл алхмыг уртасгана → гинж одтой таарахгүй болж одны шүд, втулкийн гадна талыг хурдан элэгдүүлнэ. Алхмыг <b>чангалсан</b> дээд салаан дээр (машиныг урагш хөдөлгөөд зогсоосон) 4 алхмаар хэмжинэ. 100 %-д хүрмэгц пальц, втулкийг 180° <b>эргүүлж</b> шинэ гадаргууг ажиллуулна (гинжний өндөр, втулкийн гадна нөөц хангалттай бол); хоцорвол эргүүлэх боломжгүй болно.</p>" +
      "<p><b>Унжилт:</b> гинжний илүүдэл урт ΔL нь дэмжих бул ба чиглүүлэх дугуйн хоорондох l зайд параболоор унжина: f ≈ √(3·l·ΔL/8); таталт T ≈ w·l²/(8f) (w ≈ 1.75 кН/м). Хэт чанга (f бага) бол пальц–втулк, булны элэгдэл хэдэн дахин хурдсана, хэт сул бол гинж мулталж, одны шүд элэгдэнэ. Тохируулгын цилиндрт тос шахахад дугуй урагшилж ΔL-ийг 2·e-ээр нөхнө; цилиндрийн явалт дуусвал үе хасах эсвэл втулк эргүүлнэ.</p>" +
      "<p><b>Тосны шинжилгээ:</b> нэг утга биш <b>чиг хандлага</b> чухал. Si ба Al зэрэг өсөх (Si:Al ≈ 3–4) — тоос (агаар шүүр, битүүмжлэл); Na (K) + Cu — хөргөлтийн шингэн (тос хөргөгч, гэрийн дэвсгэр); Cu + Pb — холхивчийн бүрхүүл; Fe + Cr — араа, холхивч, бөгж. Хязгаарын утга — сургалтын.</p>",
    safety: "Явах ангид ажиллахын өмнө хутга, тоноглолыг газарт буулгаж, хөдөлгүүрийг унтрааж, түгжээ ба «Бүү асаа» шошго (LOTO) байрлуулна; гинжний ойр байхад машиныг хэзээ ч хөдөлгөхгүй — дохиочинтой, бүсээс гарсан үед л. Тохируулгын цилиндрийн тос 300 бар хүртэл даралттай: хавхлагыг 1 эргэлтээс илүү бүү сулла, хошууны урд бүү зогс; буцаах пүршийг хэзээ ч задлахгүй (хуримтлагдсан энерги — зөвхөн тусгай төхөөрөмжөөр). Тосны дээжийг халуун тосноос авахдаа түлэгдэлтээс сэрэмжил.",
    steps: ["Машиныг урагш хөдөлгөж дээд салааг чангалан алхмыг хэмжинэ", "Втулк, гинжний өндөр, бул, шүдийг хэмжинэ", "Унжилтыг хэмжиж тосолгооны цилиндрээр тохируулна", "Тосны шинжилгээний чиг хандлагыг уншиж онош тавина", "Явах ангийн шийдвэр гаргаж шалгана"],
    params: [
      { k: "dec", n: "Явах ангийн шийдвэр", opts: WDEC, v: "cont" },
      { k: "dx", n: "Тосны онош", opts: WDX, v: "ok" },
      { k: "cv", n: "График", opts: [["oil", "Тосны чиг хандлага"], ["wr", "Элэгдэл, %"]], v: "oil" },
    ],
    actions: [{ k: "fwd", n: "Урагш хөдөлгөх", icon: "play" }, { k: "pitch", n: "Алхам хэмжих", pri: true, icon: "rec" }, { k: "bush", n: "Втулк хэмжих", icon: "rec" }, { k: "link", n: "Гинжний өндөр", icon: "rec" },
      { k: "roll", n: "Бул хэмжих", icon: "rec" }, { k: "grs", n: "Шүд хэмжих", icon: "rec" }, { k: "sag", n: "Унжилт хэмжих", icon: "rec" }, { k: "gin", n: "Тос шахах (+10 мм)", icon: "play" }, { k: "gout", n: "Тос гаргах (−10 мм)", icon: "stop" },
      { k: "rev", n: "Ухрах", icon: "play" }, { k: "chk", n: "Шийдвэр шалгах", icon: "check" }, { k: "new", n: "Өөр машин", icon: "timer" }],
    chart: { x: "Цаг", y: "ppm", type: "line", series: WEL.map((e) => ({ n: e })) },
    cols: ["Бүрдэл", "Шинэ", "Хязгаар", "Хэмжсэн", "Элэгдэл, %", "Үлдэх цаг", "Багаж / тайлбар"],
    get view() { return fitV(X, [0.6, 5.6, 11.6], [0.0, 1.2, -0.6], 1.23, 1); },
    reset() { seed = newSeed(); SC = scen(); eG = SC.e0; s0 = 0; drv = 0; taut = false; meas = {}; nM = 0; chk = null; for (const q in TL) TL[q].visible = false; lbl.sp.visible = false; tool = ""; buildPath(); placeChain(); bdKey = ""; setChart(); X.result(null); },
    onParam(k) { if (k === "cv") setChart(); if (k === "dec" || k === "dx") X.step(3); bdKey = ""; },
    onAction(k) {
      if (Object.hasOwn(WC, k)) return doMeas(k);
      if (k === "fwd" || k === "rev") { if (drv) return; drv = k === "fwd" ? 0.6 : -0.6; for (const q in TL) TL[q].visible = false; lbl.sp.visible = false; X.step(0); }
      else if (k === "sag") { if (drv) { X.note("Гинж хөдөлж байна", true); return; } const f = sagMM(), r = rng(seed ^ (nM * 31 + 7)), v = Math.max(0, f + r.g() * 1.5); meas.sag = { v }; nM++;
        X.row(["Унжилт f", `${WSPEC[0]}–${WSPEC[1]}`, "—", nf(v, 0), "—", "—", `тэгш шугам (дэмжих бул ↔ дугуй); T ≈ ${nf(tensKN(), 1)} кН${tensKN() >= WSPR ? " — пүрш шахагдав: ХЭТ ЧАНГА" : ""}`]); showTool("sag", ["Унжилт f", `${nf(v, 0)} мм`]); X.step(2); }
      else if (k === "gin" || k === "gout") { if (drv) return; const e1 = clamp(eG + (k === "gin" ? 10 : -10), 0, 140); if (e1 === eG) { X.note(k === "gin" ? "Цилиндрийн явалт дууссан (140 мм) — гинжнээс үе хасах эсвэл втулк эргүүлэх шаардлагатай" : "Цилиндр бүрэн орсон", true); return; }
        eG = e1; buildPath(); placeChain(); X.row([k === "gin" ? "Тос шахав" : "Тос гаргав", "—", "—", `e = ${nf(eG, 0)} мм`, "—", "—", "унжилтыг дахин хэмжинэ үү"]); if (meas.sag) delete meas.sag; X.step(2); }
      else if (k === "new") { I.reset(); X.clearRows(); X.note("Шинэ машин: явах анги, тосны дээж шинэчлэгдэв"); }
      else if (k === "chk") checks();
      bdKey = "";
    },
    tick(dt) {
      const st = clamp(dt, 0, 0.05); if (!(st > 0)) return;
      if (drv) { const d = Math.sign(drv) * Math.min(Math.abs(drv), 0.35 * st); drv -= d; if (Math.abs(drv) < 1e-4) { drv = 0; taut = d > 0; X.note(taut ? "Урагш хөдөлж зогсов: дээд салаа (татах тал) чангарсан — алхмыг хэмжиж болно" : "Ухарч зогсов: дээд салаа сул"); }
        s0 -= d; spr.rotation.z += d / RS; idl.rotation.z += d / RI; for (const r of ROL) r.rotation.z += d / 0.1; for (const c of CAR) c.rotation.z += d / 0.08; dirty = true; }
      if (dirty) placeChain();
      if (I._g(st)) drawBoard();
    },
    _g: gate(4),
    read() { const f = sagMM(); return [["Машины цаг", SC.H, "ц"], ["Унжилт f (жинхэнэ)", meas.sag ? nf(f, 0) : "хэмжээгүй", "мм"], ["Тохируулгын цилиндр e", nf(eG, 0), "мм"], ["Гинжний таталт T", meas.sag ? nf(tensKN(), 1) : "—", "кН"],
      ["Дээд салаа", taut ? "чангалсан" : "сул"], ["Хэмжсэн бүрдэл", `${WK.filter((k) => meas[k]).length} / ${WK.length}`], ["Тосны дээж", WOIL[SC.cmp].n]]; },
    busy: () => drv !== 0,
    snap: () => ({ seed, eG, s0: +s0.toFixed(4), drv: +drv.toFixed(4), taut, meas, nM, chk: !!chk, tool }),
    load(o) {
      if (!o || typeof o !== "object") return; const sd = (num(o.seed, 0, 4294967295, 0) >>> 0) || seed, seedCh = sd !== seed; if (seedCh) { seed = sd; SC = scen(); }
      const e1 = num(o.eG, 0, 140, eG), pathCh = e1 !== eG; eG = e1; s0 = num(o.s0, -1e4, 1e4, 0); drv = num(o.drv, -1, 1, 0); taut = !!o.taut; nM = num(o.nM, 0, 1e5, 0) | 0; chk = o.chk ? true : null;
      const m = o.meas && typeof o.meas === "object" ? o.meas : {}; meas = {};
      for (const k of WK) if (m[k] && typeof m[k] === "object") meas[k] = { v: num(m[k].v, 0, 2000, 0), w: num(m[k].w, -100, 500, 0), rem: num(m[k].rem, 0, 1e6, 0), taut: !!m[k].taut };
      if (m.sag && typeof m.sag === "object") meas.sag = { v: num(m.sag.v, 0, 1000, 0) };
      if (pathCh || seedCh) buildPath(); dirty = true; const t = String(o.tool || ""), v = Object.hasOwn(TL, t) ? meas[t]?.v : null;
      if (v != null) { if (tool !== t || !lbl.sp.visible) showTool(t, [t === "sag" ? "Унжилт f" : WC[t].n, `${nf(v, t === "sag" ? 0 : 1)} мм`]); }
      else { for (const q in TL) TL[q].visible = false; lbl.sp.visible = false; tool = ""; }
      bdKey = "";
    },
    dispose() { lbl.tex.dispose(); lbl.sp.material.dispose(); },
  };
  SC = scen(); eG = SC.e0; buildPath(); placeChain();
  return I;
};

/* ======================= stab — Хазайдаг тавцан: тэнхлэгийн жинлүүрээр ХТ тодорхойлох, тулах олон өнцөгт, хөмрөх ачаа, ISO 14397-1 ======================= */
// Машины координат (м): x — урагш, y — зүүн, z — дээш; эх цэг — хугарлын шарнир (ачигч) / эргэх тэнхлэг (экскаватор). Масс — т (сургалтын утга).
// Ачигч ≈ 17 т: хойд тэнхлэг савладаг (дундаа шарниртай) тул тулах олон өнцөгт = гурвалжин (урд 2 дугуй + хойд тэнхлэгийн шарнир).
const SL = { xF: 1.65, xR: -1.65, b: 2.1, rw: 0.78, mR: 9.6, gR: [-1.35, 1.25], mCW: 1.5, gCW: [-3.05, 1.05], mF: 3.3, gF: [0.85, 1.0], ax: 1.05, az: 2.25, al: 2.95, mA: 1.6, mB: 1.35, bk: [0.45, -0.2], ld: [0.75, 0.05], gmax: 40 };
// Экскаватор ≈ 22 т: хөмрөх шугам — урд/хойд нь чиглүүлэх дугуй/одны тэнхлэг (±trL/2), хажуу нь гинжний голын шугам (±trG/2) (ISO 10567-ийн загвар).
const SE = { trL: 3.65, trG: 2.39, mU: 8.4, hU: 0.55, mS: 7.4, gS: [-0.25, 1.35], mC: 3.8, gC: [-2.45, 1.25], mBo: 2.4, foot: [0.3, 1.9], L1: 5.7, L2: 2.9, Ht: 2.0, hang: 1.0, hy: 26 };
const SATT = { bkt: { n: "Шанага — 50 %", k: 0.5 }, fkf: { n: "Сэрээ, хатуу тэгш — 80 %", k: 0.8 }, fkr: { n: "Сэрээ, тэгш бус — 60 %", k: 0.6 } };
const SAX = { side: "Хажуу (баруун тал уруу)", fwd: "Урагш (урд тал уруу)", back: "Хойш (хойд тал уруу)" };
const SNM = ["Урд-зүүн", "Урд-баруун", "Хойд-зүүн", "Хойд-баруун"];
const sHyd = (R) => SE.hy / Math.max(0.5, R - 0.4);

M.stab = (X) => {
  const P = X.p, K = 1.05, TOP = 0.3, LP = 10.6, WP = 6.0, OX = -0.7;
  const BM = new Float64Array(6 * 5), PG = new Float64Array(8), GE = new Float64Array(3), RX = new Float64Array(4), O = { q: 0, e: 0, dm: 0 }, PJ = { px: 0, py: 0, W: 0, gx: 0, gy: 0, h: 0, Wn: 1, dm: 0, e: -1 };
  let nb = 0, np = 3, mach = "loader", al = 0, alT = 0, tilting = false, tipA = 0, tipT = 0, tipped = false, crash = false, tipE = 0, ev = 0, evT = 0, evD = 0, evA = 0, axD = 0, ayD = 0;
  let psi = 90, psiT = 90, slewing = false, angMeas = null, mLev = null, mTilt = null, qRes = null, dynOK = false, dynTip = false, TA = [], DY = [], dirty = true, lastAx = "side";
  // ---- массын бүрдлүүд: [m, x, y, z, z_эфф] (z_эфф — өлгөгдсөн ачааны хувьд өлгөх цэгийн өндөр) ----
  function put(i, m, x, y, z, ze) { const k = i * 5; BM[k] = m; BM[k + 1] = x; BM[k + 2] = y; BM[k + 3] = z; BM[k + 4] = ze ?? z; }
  const SS = { ld: 0, g: 0, f: 0, R: 6 }, st = () => { SS.ld = num(P.ld, 0, 12, 0); SS.g = num(P.art, -SL.gmax, SL.gmax, 0) * D2R; SS.f = num(P.lift, -35, 50, -30) * D2R; SS.R = num(P.R, 3, 8, 6); return SS; };
  function build(ldIn, gIn, fIn, RIn, psIn, wLoad) {
    if (mach === "loader") { const c = Math.cos(gIn), s = Math.sin(gIn), rx = (x, y) => x * c - y * s, ry = (x, y) => x * s + y * c;
      const pX = SL.ax + SL.al * Math.cos(fIn), pZ = SL.az + SL.al * Math.sin(fIn), aX = SL.ax + SL.al / 2 * Math.cos(fIn), aZ = SL.az + SL.al / 2 * Math.sin(fIn);
      put(0, SL.mR, SL.gR[0], 0, SL.gR[1]); put(1, SL.mCW, SL.gCW[0], 0, SL.gCW[1]); put(2, SL.mF, rx(SL.gF[0], 0), ry(SL.gF[0], 0), SL.gF[1]); put(3, SL.mA, rx(aX, 0), ry(aX, 0), aZ);
      put(4, SL.mB, rx(pX + SL.bk[0], 0), ry(pX + SL.bk[0], 0), pZ + SL.bk[1]); put(5, wLoad ? ldIn : 0, rx(pX + SL.ld[0], 0), ry(pX + SL.ld[0], 0), pZ + SL.ld[1]); nb = 6;
      PG[0] = rx(SL.xF, SL.b / 2); PG[1] = ry(SL.xF, SL.b / 2); PG[2] = SL.xR; PG[3] = 0; PG[4] = rx(SL.xF, -SL.b / 2); PG[5] = ry(SL.xF, -SL.b / 2); np = 3;
    } else { const c = Math.cos(psIn), s = Math.sin(psIn);
      put(0, SE.mU, 0, 0, SE.hU); put(1, SE.mS, SE.gS[0] * c, SE.gS[0] * s, SE.gS[1]); put(2, SE.mC, SE.gC[0] * c, SE.gC[0] * s, SE.gC[1]); put(3, SE.mBo, 0.45 * RIn * c, 0.45 * RIn * s, 2.6);
      put(4, wLoad ? ldIn : 0, RIn * c, RIn * s, SE.Ht - SE.hang, SE.Ht); nb = 5; const a = SE.trL / 2, b = SE.trG / 2;
      PG[0] = a; PG[1] = b; PG[2] = -a; PG[3] = b; PG[4] = -a; PG[5] = -b; PG[6] = a; PG[7] = -b; np = 4; }
  }
  // үйлчлэх «хүндийн хүчний» нэгж вектор: тавцангийн хазайлт + инерцийн хурдатгал (g-ээр)
  function grav(axk, aDeg, adx, ady) { const a = aDeg * D2R, s = Math.sin(a), c = Math.cos(a);
    if (axk === "side") { GE[0] = 0; GE[1] = -s; } else if (axk === "fwd") { GE[0] = s; GE[1] = 0; } else { GE[0] = -s; GE[1] = 0; } GE[2] = -c; GE[0] += adx * c; GE[1] += ady * c; }
  // ХТ-ийн GE чиглэлийн дагуух проекц, нийт масс, жинхэнэ ХТ
  function proj(o) { let M = 0, sx = 0, sy = 0, gx = 0, gy = 0, gz = 0; const kz = 1 / -GE[2];
    for (let i = 0; i < nb; i++) { const k = i * 5, m = BM[k]; if (!(m > 0)) continue; M += m; sx += m * (BM[k + 1] + GE[0] * BM[k + 4] * kz); sy += m * (BM[k + 2] + GE[1] * BM[k + 4] * kz); gx += m * BM[k + 1]; gy += m * BM[k + 2]; gz += m * BM[k + 3]; }
    o.W = M; o.px = sx / M; o.py = sy / M; o.gx = gx / M; o.gy = gy / M; o.h = gz / M; o.Wn = M * Math.hypot(GE[0], GE[1], GE[2]) * (-GE[2] / Math.hypot(GE[0], GE[1], GE[2]));
    let dm = Infinity, be = -1; for (let i = 0; i < np; i++) { const j = (i + 1) % np, ax0 = PG[2 * i], ay0 = PG[2 * i + 1], vx = PG[2 * j] - ax0, vy = PG[2 * j + 1] - ay0, le = Math.hypot(vx, vy) || 1, s = (vy / le) * (ax0 - o.px) + (-vx / le) * (ay0 - o.py); if (s < dm) { dm = s; be = i; } }
    o.dm = dm; o.e = be; return o; }
  // тулгуурын урвал (т): ачигч — гурвалжны барицентр координат, экскаватор — гинжний 4 үзүүрт билинеар хуваарилалт
  function reac(o) { const W = o.W * -GE[2];
    if (mach === "loader") { const Ax = PG[0], Ay = PG[1], Cx = PG[2], Cy = PG[3], Bx = PG[4], By = PG[5], dn = (By - Cy) * (Ax - Cx) + (Cx - Bx) * (Ay - Cy);
      const la = ((By - Cy) * (o.px - Cx) + (Cx - Bx) * (o.py - Cy)) / dn, lb = ((Cy - Ay) * (o.px - Cx) + (Ax - Cx) * (o.py - Cy)) / dn, lc = 1 - la - lb;
      RX[0] = W * la; RX[1] = W * lb; RX[2] = RX[3] = W * lc / 2; }
    else { const u = clamp((o.px + SE.trL / 2) / SE.trL, 0, 1), v = clamp((o.py + SE.trG / 2) / SE.trG, 0, 1); RX[0] = W * u * v; RX[1] = W * u * (1 - v); RX[2] = W * (1 - u) * v; RX[3] = W * (1 - u) * (1 - v); }
    return RX; }
  // одоогийн байдал
  function evalNow() { const s = st(); build(s.ld, s.g, s.f, s.R, psi * D2R, true); grav(P.ax, al, axD, ayD); proj(PJ); reac(PJ); return PJ; }
  // статик хөмрөлтийн өнцөг (сонгосон тэнхлэгээр, динамикгүй) — хоёрчлон хуваах
  const T0 = { px: 0, py: 0, W: 0, gx: 0, gy: 0, h: 0, Wn: 0, dm: 0, e: -1 };
  function statAng(axk) { const s = st(); build(s.ld, s.g, s.f, s.R, psi * D2R, true); grav(axk, 0, 0, 0); if (proj(T0).dm <= 0) return 0; grav(axk, 60, 0, 0); if (proj(T0).dm > 0) return 60;
    let lo = 0, hi = 60; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; grav(axk, m, 0, 0); if (proj(T0).dm > 0) lo = m; else hi = m; } return (lo + hi) / 2; }
  // хөмрөх ачаа (т): ISO 14397-1 — сум хэвтээ (шанаганы тэнхлэг хамгийн хол), бүрэн эргэлт γ = 40°; экскаватор — R, ψ
  function qTip(gIn, fIn, RIn, psIn) { build(0, gIn, fIn, RIn, psIn, false); grav("side", 0, 0, 0); proj(T0); const k = (nb - 1) * 5;
    tipLoad(PG, np, T0.W, T0.gx, T0.gy, BM[k + 1], BM[k + 2], 0, 0, 0, 0, O); return O.q; }
  function lRef() { const k = (nb - 1) * 5; return [BM[k + 1], BM[k + 2]]; }
  function qLoadPt(gIn, fIn, RIn, psIn) { build(1, gIn, fIn, RIn, psIn, true); return lRef(); }

  /* ---- 3D ---- */
  const pivot = new T.Group(), plat = new T.Group(); X.g.add(pivot); pivot.add(plat);
  const plate = boxC(X, LP, 0.22, WP, X.mat("#64748b", { m: 0.5, r: 0.5 })); plate.position.y = TOP - 0.11; plat.add(plate); X.tag(plate, "Хазайдаг тавцан (тэнхлэгийн жинлүүртэй)");
  const stripeM = X.mat("#facc15", { r: 0.6 }); for (const zz of [-WP / 2 + 0.08, WP / 2 - 0.08]) { const s2 = boxC(X, LP, 0.03, 0.16, stripeM); s2.position.set(0, TOP + 0.005, zz); plat.add(s2); }
  for (const xx of [-LP / 2 + 0.08, LP / 2 - 0.08]) { const s2 = boxC(X, 0.16, 0.03, WP, stripeM); s2.position.set(xx, TOP + 0.005, 0); plat.add(s2); }
  const jack = new T.Group(); X.g.add(jack); const jB = cylA(X, 0.2, 1, "#334155", "y", 14), jR = cylA(X, 0.12, 1, X.mat("#e5e7eb", { m: 0.9, r: 0.15 }), "y", 12); jack.add(jB); jack.add(jR); X.tag(jB, "Тавцан өргөх гидроцилиндр");
  const hinge = cylA(X, 0.14, LP, "#1f2937", "x", 12); X.g.add(hinge); const base = boxC(X, LP + 1, 0.12, WP + 1, X.mat("#3f3f46", { r: 0.8 })); base.position.y = 0.06; X.g.add(base);
  // машины (базын) хүрээ: x → x, z → дээш, y → −z (rotation.x = −π/2), масштаб K
  const padG = new T.Group(), mG = new T.Group(); for (const g of [padG, mG]) { g.rotation.x = -Math.PI / 2; g.scale.setScalar(K); g.position.set(OX, TOP, 0); plat.add(g); }
  const q0 = mG.quaternion.clone(), p0 = mG.position.clone();
  const padM = X.mat("#0f172a", { m: 0.4, r: 0.5 }), pads = []; for (let i = 0; i < 4; i++) { const p = boxC(X, 0.95, 0.75, 0.05, padM); padG.add(p); pads.push(p); }
  X.tag(pads[0], "Дугуйн (тэнхлэгийн) жинлүүрийн тавцан — урвал N-ийг хэмжинэ");
  const polyL = new T.LineLoop(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(12), 3)), new T.LineBasicMaterial({ color: "#22d3ee", depthTest: false }));
  polyL.renderOrder = 5; polyL.frustumCulled = false; padG.add(polyL); X.tag(polyL, "Тулах олон өнцөгт (хөмрөх шугамууд)");
  const edgeL = segs(1, "#ef4444", { dt: false }); edgeL.renderOrder = 6; padG.add(edgeL);
  const gLine = segs(1, "#7c3aed", { dt: false }); gLine.renderOrder = 6; padG.add(gLine);
  const cgM = new T.Mesh(new T.SphereGeometry(0.2, 16, 12), new T.MeshBasicMaterial({ color: "#7c3aed", depthTest: false })); cgM.renderOrder = 7; padG.add(cgM); X.tag(cgM, "Хүндийн төв (ачаатай)");
  const prM = new T.Mesh(new T.RingGeometry(0.16, 0.3, 28), new T.MeshBasicMaterial({ color: "#16a34a", depthTest: false, side: T.DoubleSide })); prM.renderOrder = 7; padG.add(prM); X.tag(prM, "ХТ-ийн проекц (үйлчлэх хүндийн хүчний чиглэлээр)");
  const inA = arrow(X, "#a855f7", 0.04); padG.add(inA.g); inA.set(0);
  // гинж (хамгаалалт): тавцангийн бэхэлгээ → машин
  const chainL = segs(2, "#f97316"), CHA = [[-1.2, 2.9], [0.9, 2.9]], _v = new T.Vector3(), _w = new T.Vector3(), _ax = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Vector3(); chainL.frustumCulled = false; plat.add(chainL);
  const anc = CHA.map(([x]) => { const m = cylA(X, 0.08, 0.14, "#f97316", "y", 10); m.position.set(OX + x * K, TOP + 0.07, -2.6); plat.add(m); return m; });
  // --- ачигч ---
  const yel = X.mat("#eab308", { m: 0.3, r: 0.5 }), drk = X.mat("#27272a", { m: 0.4, r: 0.6 }), tire = X.mat("#18181b", { r: 0.9 }), glass = X.mat("#7dd3fc", { m: 0.2, r: 0.1, op: 0.55 }), stl = X.mat("#52525b", { m: 0.6, r: 0.4 });
  const mb = (g, sx, sy, sz, c, x, y, z) => { const m = boxC(X, sx, sy, sz, c); m.position.set(x, y, z); g.add(m); return m; };
  const LD = new T.Group(); mG.add(LD); const rear = new T.Group(), front = new T.Group(), arm = new T.Group(), bkt = new T.Group(); LD.add(rear); LD.add(front); front.add(arm); arm.add(bkt);
  X.tag(mb(rear, 2.3, 1.9, 1.3, yel, -2.15, 0, 1.55), "Хойд рам: хөдөлгүүр");
  X.tag(mb(rear, 0.45, 2.2, 1.1, drk, -3.2, 0, 1.0), "Эсрэг жин (1.5 т)");
  const cab = mb(rear, 1.4, 1.5, 1.6, yel, -0.75, 0, 2.4); mb(rear, 1.42, 1.3, 0.8, glass, -0.75, 0, 2.6); X.tag(cab, "Кабин (хойд рам дээр)"); mb(rear, 3.6, 1.1, 0.5, yel, -1.6, 0, 0.95);
  const axR = cylA(X, 0.13, 2.2, stl, "y", 12); axR.position.set(SL.xR, 0, SL.rw); rear.add(axR); X.tag(axR, "Савладаг хойд тэнхлэг: дундаа шарниртай — хойд тулгуур нэг цэг болно");
  for (const yy of [-1.05, 1.05]) { const w = cylA(X, SL.rw, 0.55, tire, "y", 22); w.position.set(SL.xR, yy, SL.rw); rear.add(w); }
  mb(front, 1.9, 1.1, 0.7, yel, 0.85, 0, 1.0); const axF = cylA(X, 0.13, 2.2, stl, "y", 12); axF.position.set(SL.xF, 0, SL.rw); front.add(axF);
  for (const yy of [-1.05, 1.05]) { const w = cylA(X, SL.rw, 0.55, tire, "y", 22); w.position.set(SL.xF, yy, SL.rw); front.add(w); }
  X.tag(mb(front, 0.3, 0.3, 0.3, stl, 0, 0, 0.9), "Хугарлын шарнир (γ)");
  arm.position.set(SL.ax, 0, SL.az); for (const yy of [-0.75, 0.75]) { const a = mb(arm, SL.al, 0.16, 0.32, yel, SL.al / 2, yy, 0); X.tag(a, "Өргөх сум"); } mb(arm, 0.2, 1.5, 0.2, yel, SL.al * 0.55, 0, 0);
  bkt.position.set(SL.al, 0, 0); mb(bkt, 1.15, 2.5, 0.06, stl, 0.5, 0, -0.62); mb(bkt, 0.06, 2.5, 0.95, stl, -0.03, 0, -0.15); for (const yy of [-1.22, 1.22]) mb(bkt, 1.15, 0.06, 0.7, stl, 0.5, yy, -0.3);
  const heapG = new T.ConeGeometry(0.62, 0.55, 14); heapG.rotateX(Math.PI / 2); const heap = new T.Mesh(heapG, X.mat("#a16207", { flat: true, r: 1 })); heap.position.set(0.5, 0, -0.32); heap.scale.set(1, 1.9, 1); bkt.add(heap); X.tag(heap, "Шанаган дахь ачаа");
  // --- экскаватор ---
  const EX = new T.Group(); mG.add(EX); const up = new T.Group(), boom = new T.Group(), sarm = new T.Group(); EX.add(up); up.add(boom); boom.add(sarm);
  for (const yy of [-SE.trG / 2, SE.trG / 2]) { const t = mb(EX, 4.5, 0.6, 0.8, drk, 0, yy, 0.42); X.tag(t, "Гинж: хажуугийн хөмрөх шугам — гинжний голоор"); for (const xx of [-SE.trL / 2, SE.trL / 2]) { const w = cylA(X, 0.38, 0.62, stl, "y", 16); w.position.set(xx, yy, 0.42); EX.add(w); } }
  mb(EX, 1.4, 1.6, 0.4, stl, 0, 0, 0.75); mb(up, 3.0, 2.5, 1.0, yel, -0.6, 0, 1.45); X.tag(mb(up, 0.9, 2.5, 0.9, drk, -2.45, 0, 1.4), "Эсрэг жин (3.8 т)"); mb(up, 1.0, 0.9, 1.5, glass, 0.55, 0.75, 2.2);
  const bG = new T.BoxGeometry(SE.L1, 0.45, 0.5); bG.translate(SE.L1 / 2, 0, 0); const aG = new T.BoxGeometry(SE.L2, 0.35, 0.36); aG.translate(SE.L2 / 2, 0, 0);
  const boomM = new T.Mesh(bG, yel), armM = new T.Mesh(aG, yel); boom.add(boomM); sarm.add(armM); boom.position.set(SE.foot[0], 0, SE.foot[1]); X.tag(boomM, "Сум ба иш: R — ачааны радиус (эргэх тэнхлэгээс)");
  const hookL = segs(1, "#111827"); EX.add(hookL); const eLoad = boxC(X, 1.0, 1.0, 0.6, X.mat("#94a3b8", { m: 0.4 })); EX.add(eLoad); X.tag(eLoad, "Өлгөсөн ачаа: өлгөх цэгээс үйлчилнэ");
  // самбар
  const bd = board(X, 9.0, 4.9, { y: 1.3, px: 1024, bg: "#ffffff", tx: 0.1 }); X.add(bd.g, 1.2, 0, -7.4, -0.12); X.tag(bd.scr.mesh, "Жинлүүрийн дэлгэц ба тогтворжилтын тооцоо");
  for (const o of [LD, EX, plate, base]) shadow(o);
  let tipTx = 0;
  /* ---- байрлал ---- */
  const _pa = new Float32Array(12);
  function pose() {
    const s = st(); mach = P.mach === "exc" ? "exc" : "loader"; LD.visible = mach === "loader"; EX.visible = !LD.visible;
    if (mach === "loader") { front.rotation.z = s.g; arm.rotation.y = -s.f; bkt.rotation.y = s.f; const sc = Math.cbrt(s.ld / 4); heap.visible = s.ld > 0.05; heap.scale.set(sc, sc * 1.9, sc); }
    else { const ps = psi * D2R; up.rotation.z = ps; const fx = SE.foot[0], fz = SE.foot[1], dx = s.R - fx, dz = SE.Ht - fz, d = clamp(Math.hypot(dx, dz), Math.abs(SE.L1 - SE.L2) + 0.02, SE.L1 + SE.L2 - 0.02);
      const a0 = Math.atan2(dz, dx), cb = clamp((SE.L1 * SE.L1 + d * d - SE.L2 * SE.L2) / (2 * SE.L1 * d), -1, 1), t1 = a0 + Math.acos(cb), ex = fx + SE.L1 * Math.cos(t1), ez = fz + SE.L1 * Math.sin(t1), t2 = Math.atan2(SE.Ht - ez, s.R - ex);
      boom.rotation.y = -t1; sarm.position.set(SE.L1, 0, 0); sarm.rotation.y = -(t2 - t1); const c = Math.cos(ps), sn = Math.sin(ps), tx = s.R * c, ty = s.R * sn;
      const a = hookL.geometry.attributes.position.array; a[0] = tx; a[1] = ty; a[2] = SE.Ht; a[3] = tx; a[4] = ty; a[5] = SE.Ht - SE.hang + 0.3; hookL.geometry.attributes.position.needsUpdate = true;
      eLoad.position.set(tx, ty, SE.Ht - SE.hang); eLoad.rotation.z = ps; eLoad.visible = s.ld > 0.05; const sc = clamp(Math.cbrt(s.ld / 4), 0.4, 1.4); eLoad.scale.set(sc, sc, sc); }
    build(s.ld, s.g, s.f, s.R, psi * D2R, true);
    for (let i = 0; i < 4; i++) pads[i].visible = false;
    if (mach === "loader") { for (let i = 0; i < 2; i++) { pads[i].visible = true; pads[i].position.set(PG[4 * i], PG[4 * i + 1], -0.02); pads[i].rotation.z = s.g; }
      for (let i = 0; i < 2; i++) { pads[2 + i].visible = true; pads[2 + i].position.set(SL.xR, i ? -1.05 : 1.05, -0.02); pads[2 + i].rotation.z = 0; } }
    else { for (let i = 0; i < 4; i++) { pads[i].visible = true; pads[i].position.set(i < 2 ? SE.trL / 2 : -SE.trL / 2, i % 2 ? -SE.trG / 2 : SE.trG / 2, -0.02); pads[i].rotation.z = 0; } }
    for (let i = 0; i < 4; i++) { const j = i < np ? i : np - 1; _pa[3 * i] = PG[2 * j]; _pa[3 * i + 1] = PG[2 * j + 1]; _pa[3 * i + 2] = 0.03; }
    polyL.geometry.attributes.position.array.set(_pa); polyL.geometry.attributes.position.needsUpdate = true; polyL.geometry.setDrawRange(0, np);
    dirty = true;
  }
  function jk(y) { const H = y + 0.28, lb = Math.max(0.25, H * 0.55); jB.scale.y = lb; jB.position.y = lb / 2; jR.scale.y = H; jR.position.y = H / 2; jack.visible = y > 0.02; }
  function platPose() {
    const a = al * D2R, axk = P.ax; pivot.rotation.set(0, 0, 0);
    if (axk === "side") { pivot.position.set(0, 0.32, WP / 2); plat.position.set(0, 0, -WP / 2); pivot.rotation.x = a; hinge.rotation.set(0, 0, 0); hinge.position.set(0, 0.32, WP / 2);
      const hz = WP * 0.8; jack.position.set(0, 0.12, WP / 2 - hz * Math.cos(a)); jk(hz * Math.sin(a)); }
    else { const sg = axk === "fwd" ? 1 : -1; pivot.position.set(sg * LP / 2, 0.32, 0); plat.position.set(-sg * LP / 2, 0, 0); pivot.rotation.z = -sg * a; hinge.rotation.set(0, Math.PI / 2, 0); hinge.position.set(sg * LP / 2, 0.32, 0);
      const hx = LP * 0.8; jack.position.set(sg * (LP / 2 - hx * Math.cos(a)), 0.12, 0); jk(hx * Math.sin(a)); }
  }
  // хөмрөлтийн дүрслэл: машиныг хөмрөх ирмэгийг тойруулан tipA-аар эргүүлнэ (тавцангийн хүрээнд)
  function tipPose() {
    const e = Math.min(tipE, np - 1), j = (e + 1) % np; _v.set(PG[2 * e], PG[2 * e + 1], 0); _w.set(PG[2 * j], PG[2 * j + 1], 0);
    _v.applyQuaternion(q0).multiplyScalar(K).add(p0); _w.applyQuaternion(q0).multiplyScalar(K).add(p0); _ax.copy(_w).sub(_v).normalize();
    _q.setFromAxisAngle(_ax, -tipA * D2R); mG.quaternion.copy(_q).multiply(q0); _e.copy(p0).sub(_v).applyQuaternion(_q).add(_v); mG.position.copy(_e);
  }
  function chains() { const a = chainL.geometry.attributes.position.array, on = !!P.chn; chainL.visible = on; for (const m of anc) m.visible = on; if (!on) return;
    for (let i = 0; i < 2; i++) { const m = anc[i]; _v.set(CHA[i][0], 1.0, 1.0); mG.localToWorld(_v); plat.worldToLocal(_v); a[6 * i] = m.position.x; a[6 * i + 1] = m.position.y; a[6 * i + 2] = m.position.z; a[6 * i + 3] = _v.x; a[6 * i + 4] = _v.y; a[6 * i + 5] = _v.z; }
    chainL.geometry.attributes.position.needsUpdate = true; chainL.material.color.setHex(tipped && tipA > 1 ? 0xdc2626 : 0xf97316); }
  function markers() {
    const p = PJ, a = gLine.geometry.attributes.position.array; cgM.position.set(p.gx, p.gy, p.h); prM.position.set(p.px, p.py, 0.04); a[0] = p.gx; a[1] = p.gy; a[2] = p.h; a[3] = p.px; a[4] = p.py; a[5] = 0.04; gLine.geometry.attributes.position.needsUpdate = true;
    prM.material.color.setHex(p.dm > 0.25 ? 0x16a34a : p.dm > 0 ? 0xf59e0b : 0xdc2626);
    const e = p.e, j = (e + 1) % np, b = edgeL.geometry.attributes.position.array; b[0] = PG[2 * e]; b[1] = PG[2 * e + 1]; b[2] = 0.05; b[3] = PG[2 * j]; b[4] = PG[2 * j + 1]; b[5] = 0.05; edgeL.geometry.attributes.position.needsUpdate = true;
    const ia = Math.hypot(axD, ayD); inA.g.visible = ia > 0.01; if (ia > 0.01) { inA.g.position.set(p.gx, p.gy, p.h); inA.g.rotation.set(0, 0, Math.atan2(ayD, axD) - Math.PI / 2); inA.set(ia * 4); }
  }
  /* ---- самбар ---- */
  let bkey = "";
  function drawBoard() {
    const p = PJ, kg = (t) => Math.round(Math.max(0, t) * 1000 / 5) * 5, key = `${mach}|${al.toFixed(1)}|${RX[0].toFixed(2)}|${RX[1].toFixed(2)}|${RX[2].toFixed(2)}|${RX[3].toFixed(2)}|${p.dm.toFixed(2)}|${tipped}|${crash}|${qRes ? qRes.k : ""}|${P.ax}|${axD.toFixed(2)}${ayD.toFixed(2)}`; if (key === bkey) return; bkey = key;
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); txt(c, `Тэнхлэгийн жинлүүр · α = ${nf(al, 1)}° (${SAX[keyT(SAX, P.ax, "side")]})`, 22, 34, { f: FN(34, 800), c: "#e2e8f0", mw: W - 44 });
      const pw = (W - 60) / 4; for (let i = 0; i < 4; i++) { const x = 20 + i * (pw + 7), lo = RX[i] <= 0.02; c.fillStyle = lo ? "#7f1d1d" : "#111827"; rr(c, x, 66, pw, 120, 12); c.fill(); c.strokeStyle = lo ? "#ef4444" : "#334155"; c.lineWidth = 3; c.stroke();
        txt(c, SNM[i], x + pw / 2, 96, { f: FN(26, 700), c: "#94a3b8", a: "center", mw: pw - 16 }); txt(c, `${kg(RX[i])} кг`, x + pw / 2, 148, { f: FN(42, 800), c: lo ? "#fca5a5" : "#4ade80", a: "center", mw: pw - 16 }); }
      const tot = RX[0] + RX[1] + RX[2] + RX[3]; txt(c, `Нийт N ${kg(tot)} кг · m ${nf(p.W, 2)} т · ${mach === "loader" ? "хойд тэнхлэг савладаг" : "гинжний 4 үзүүр"}`, 22, 218, { f: FN(30, 700), c: "#cbd5e1", mw: W - 44 });
      const dmC = p.dm > 0.25 ? "#4ade80" : p.dm > 0 ? "#fbbf24" : "#f87171";
      txt(c, `ХТ-ийн проекц → хөмрөх шугам: ${nf(p.dm, 2)} м`, 22, 258, { f: FN(30, 800), c: dmC, mw: W - 44 });
      txt(c, `Динамик: a_x ${nf(axD, 2)}g, a_y ${nf(ayD, 2)}g`, 22, 298, { f: FN(28, 700), c: "#a5b4fc", mw: W - 44 });
      if (qRes) { txt(c, qRes.l1, 22, 338, { f: FN(28, 700), c: "#e2e8f0", mw: W - 44 }); txt(c, qRes.l2, 22, 376, { f: FN(28, 800), c: "#fde68a", mw: W - 44 }); }
      else txt(c, "«Хөмрөх ачаа, даац» товчоор ISO тооцоог гаргана", 22, 356, { f: FN(28, 600), c: "#64748b", mw: W - 44 });
      const sCol = crash ? "#dc2626" : tipped ? "#f59e0b" : "#16a34a", sTx = crash ? "ОСОЛ: машин хөмөрсөн" : tipped ? (P.chn ? "ХӨМРӨЛТ — гинжинд тогтов" : "ХӨМРӨЛТ") : "ТОГТВОРТОЙ";
      c.fillStyle = sCol; rr(c, 22, 406, W - 44, 66, 14); c.fill(); txt(c, sTx, W / 2, 439, { f: FN(36, 800), c: "#ffffff", a: "center", mw: W - 80 });
      txt(c, "Утгууд — сургалтын загвар (үйлдвэрлэгчийн өгөгдөл биш)", 22, Math.min(H - 22, 510), { f: FN(24, 600), c: "#64748b", mw: W - 44 });
    });
  }
  /* ---- график ---- */
  let chCv = null;   // одоогийн графикийн тохиргоо (load-д дахин тохируулахгүйн тулд)
  function setChart() {
    X.plotClear(); chCv = P.cv;
    if (P.cv === "dyn") { X.chartCfg({ x: "t, с", y: "Тэнхлэгийн ачаалал, т", type: "line", xr: null, yr: null, series: [{ n: "Урд тэнхлэг", c: "#dc2626" }, { n: "Хойд тэнхлэг", c: "#2563eb" }] }); X.plotSet(0, DY.map((d) => [d[0], d[1]])); X.plotSet(1, DY.map((d) => [d[0], d[2]])); }
    else if (P.cv === "tilt") { X.chartCfg({ x: "α, °", y: "м / т", type: "line", xr: null, yr: null, series: [{ n: "Тогтворжилтын нөөц, м ×10", c: "#16a34a" }, { n: "Хамгийн бага урвал, т", c: "#d97706" }] }); X.plotSet(0, TA.map((d) => [d[0], d[1] * 10])); X.plotSet(1, TA.map((d) => [d[0], d[2]])); }
    else { X.chartCfg({ x: "", y: "т", type: "line", xr: null, yr: null, series: [{ n: "N" }] }); X.bars(SNM.map((n, i) => [n, +Math.max(0, RX[i]).toFixed(2), RX[i] <= 0.02 ? "#dc2626" : i < 2 ? "#2563eb" : "#64748b"])); }
  }
  let barT = 1;
  /* ---- хэмжилт ---- */
  const nz = (i) => rng(7 + i * 977 + Math.round(al * 10)).g() * 0.004;
  function weighLevel() {
    if (tilting || ev || tipped || slewing) { X.note("Тавцан хөдөлгөөнгүй, машин тогтвортой үед жинлэнэ", true); return; }
    if (al > 0.05) { X.note("Эхлээд тавцанг тэгш (α = 0°) болгоно уу", true); return; }
    evalNow(); const N = [RX[0] + nz(1), RX[1] + nz(2), RX[2] + RX[3] + nz(3)], W = N[0] + N[1] + N[2];
    let xg, yg; if (mach === "loader") { xg = (N[0] * PG[0] + N[1] * PG[4] + N[2] * SL.xR) / W; yg = (N[0] * PG[1] + N[1] * PG[5]) / W; }
    else { xg = ((RX[0] + RX[1]) - (RX[2] + RX[3])) / W * SE.trL / 2; yg = ((RX[0] + RX[2]) - (RX[1] + RX[3])) / W * SE.trG / 2; }
    mLev = { W, xg, yg, mach, ld: st().ld, cfg: cfgKey() };
    X.row(["Тэгш (α = 0)", nf(N[0] * 1000, 0), nf(N[1] * 1000, 0), nf(N[2] * 1000, 0), nf(W * 1000, 0), `x_G = ${nf(xg, 3)} м`, `y_G = ${nf(yg, 3)} м`]);
    X.note(`Моментын тэнцвэр: x_G = Σ(N_i·x_i)/W = ${nf(xg, 3)} м, y_G = ${nf(yg, 3)} м`); X.step(0); setChart();
  }
  function cfgKey() { const s = st(); return mach === "loader" ? `L${s.ld}|${s.g.toFixed(3)}|${s.f.toFixed(3)}` : `E${s.ld}|${s.R}|${psi.toFixed(1)}`; }
  function weighTilt() {
    if (tilting || ev || tipped || slewing) { X.note("Тавцан хөдөлгөөнгүй, машин тогтвортой үед жинлэнэ", true); return; }
    if (mach !== "loader") { X.note("Өндрийн хэмжилтийг ачигч дээр (урд/хойд тэнхлэгээр) хийнэ", true); return; }
    if (Math.abs(st().g) > 0.01) { X.note("Өндрийг хугаралгүй (γ = 0) байдалд хэмжинэ", true); return; }
    if (P.ax === "side" || al < 8) { X.note("ХТ-ийн өндрийг олохдоо тавцанг урагш/хойш 8°-аас их хазайлгаж жинлэнэ", true); return; }
    if (!mLev || mLev.cfg !== cfgKey()) { X.note("Эхлээд яг ийм тохиргоотой (ачаа, γ, φ) тэгш байдалд жинлэнэ үү", true); return; }
    evalNow(); const a = al * D2R, sg = P.ax === "fwd" ? 1 : -1, NF = RX[0] + RX[1] + nz(5), L = SL.xF - SL.xR;
    const h = sg * (NF * L / (mLev.W * Math.cos(a)) + SL.xR - mLev.xg) / Math.tan(a);
    mTilt = { h, a: al }; X.row([`Хазгай (α = ${nf(al, 1)}°)`, nf(RX[0] * 1000, 0), nf(RX[1] * 1000, 0), nf((RX[2] + RX[3]) * 1000, 0), nf((RX[0] + RX[1] + RX[2] + RX[3]) * 1000, 0), `N_F = ${nf(NF * 1000, 0)} кг`, `h = ${nf(h, 3)} м`]);
    X.note(`h = [N_F·L/(W·cosα) − (x_G − x_R)]/tanα = ${nf(h, 3)} м`); X.step(1); }
  function tipCalc() {
    if (mach === "loader") { const qS = qTip(0, 0, 0, 0), qF = Math.min(qTip(SL.gmax * D2R, 0, 0, 0), qTip(-SL.gmax * D2R, 0, 0, 0)), at = pickT(SATT, P.att, "bkt"), roc = at.k * qF, s = st(), qN = qTip(s.g, s.f, 0, 0);
      qRes = { k: `L${P.att}`, qS, qF, roc, qN, l1: `Хөмрөх ачаа: шулуун ${nf(qS, 2)} т, бүрэн эргэлт (40°) ${nf(qF, 2)} т`, l2: `ROC = ${Math.round(at.k * 100)} % × ${nf(qF, 2)} = ${nf(roc, 2)} т · одоо ачаа ${nf(s.ld, 2)} т` };
      X.row(["ISO 14397-1", "—", "—", "—", "—", `q_шулуун ${nf(qS, 2)} т, q_40° ${nf(qF, 2)} т`, `ROC ${nf(roc, 2)} т (${at.n})`]); }
    else { const s = st(), ps = psi * D2R, qN = qTip(0, 0, s.R, ps), qFr = qTip(0, 0, s.R, 0), qSd = qTip(0, 0, s.R, Math.PI / 2), hy = sHyd(s.R), rN = Math.min(0.75 * qN, 0.87 * hy), rS = Math.min(0.75 * qSd, 0.87 * hy);
      qRes = { k: `E${s.R}|${psi.toFixed(0)}`, qS: qFr, qF: qSd, roc: rN, qN, l1: `R = ${nf(s.R, 1)} м: хөмрөх урд ${nf(qFr, 2)} т, хажуу ${nf(qSd, 2)} т, гидр. ${nf(hy, 2)} т`, l2: `Даац (ψ = ${nf(psi, 0)}°) = min(75 %·${nf(qN, 2)}; 87 %·${nf(hy, 2)}) = ${nf(rN, 2)} т` };
      X.row(["ISO 10567", "—", "—", "—", "—", `q_урд ${nf(qFr, 2)}, q_хажуу ${nf(qSd, 2)} т`, `даац ${nf(rN, 2)} т (хажуу ${nf(rS, 2)} т)`]); }
    X.step(2); bkey = ""; evalNow(); dirty = true;
  }
  /* ---- шалгалт ---- */
  function checks() {
    const ok = (b) => (b ? "✓" : "✗"), p = evalNow(), s = st(), lev = mLev && mLev.mach === mach && mLev.cfg === cfgKey();
    const ex = lev ? Math.hypot(mLev.xg - p.gx, mLev.yg - p.gy) : 9, eh = mTilt ? Math.abs(mTilt.h - p.h) : 9, rocOK = qRes && s.ld <= qRes.roc + 1e-6;
    const items = [[lev && ex < 0.03, `ХТ-ийн хэвтээ байрлал (жинлүүрээр) ${lev ? `x_G = ${nf(mLev.xg, 3)}, y_G = ${nf(mLev.yg, 3)} м (жинхэнэ ${nf(p.gx, 3)}, ${nf(p.gy, 3)})` : mLev ? "— тохиргоо (ачаа, γ, φ, R, ψ) өөрчлөгдсөн тул дахин жинлэ" : "хэмжээгүй"}`],
      [mach === "exc" || (!!mTilt && eh < 0.05), mach === "exc" ? "Экскаватор: ХТ-ийн өндрийг ачигчийн туршилтаар үзнэ" : `ХТ-ийн өндөр h ${mTilt ? `${nf(mTilt.h, 3)} м (жинхэнэ ${nf(p.h, 3)} м)` : "хэмжээгүй"}`],
      [angMeas != null, `Статик хөмрөлтийн өнцөг: ${angMeas != null ? `туршилтаар ${nf(angMeas, 1)}°` : "туршаагүй"} · тооцоо ${nf(statAng(P.ax), 1)}° · arctan(d/h) = ${nf(Math.atan(Math.max(0, evalNow().dm) / Math.max(0.1, PJ.h)) * R2D, 1)}° (хамгийн ойр ирмэг)`],
      [!!rocOK, qRes ? `Ачаа ${nf(s.ld, 2)} т ${rocOK ? "≤" : ">"} зөвшөөрөгдөх даац ${nf(qRes.roc, 2)} т` : "Хөмрөх ачаа, даацыг тооцоогүй"],
      [dynOK && !dynTip, dynOK ? (dynTip ? "Динамик туршилтад хөмрөлт гарсан — хурд, тоормослолт, ачааны өндрийг багасга" : "Тоормослолт/эргэлтийн динамик туршилт аюулгүй") : "Динамик (тоормослолт эсвэл эргэлт) туршилт хийгээгүй"],
      [!!P.chn && !crash, crash ? "Хамгаалалтын гинжгүй хөмрөлт — ОСОЛ" : P.chn ? "Хамгаалалтын гинж холбосон" : "Хамгаалалтын гинж холбоогүй"]];
    const sc = items.filter((x) => x[0]).length;
    X.result(`<b>Тогтворжилтын туршилт: ${sc}/${items.length}</b><br>` + items.map(([b, t]) => `${ok(b)} ${t}`).join("<br>"));
    evalNow(); if (sc === items.length) X.step(4); else X.step(3);
  }
  /* ---- үйл ажиллагаа ---- */
  function startTip() { if (tipped) return; tipped = true; tipE = Math.max(0, PJ.e); tipT = P.chn ? 5 : 38; if (!P.chn) crash = true; tilting = false; alT = al;
    X.note(P.chn ? "Хөмрөлт эхэлсэн — хамгаалалтын гинж барив. Ачааг бууруулж, тавцанг буулгана уу" : "ОСОЛ: хамгаалалтын гинжгүй машин хөмөрлөө. Туршилтыг ЗААВАЛ гинжтэй хийнэ", true); }
  function recover() { tipped = false; crash = false; tipT = 0; tilting = false; alT = 0; al = 0; ev = 0; axD = 0; ayD = 0; tipA = 0; mG.quaternion.copy(q0); mG.position.copy(p0); platPose(); dirty = true; }
  const I = {
    title: "Барилгын машины тогтворжилт: тэнхлэгийн жинлүүрээр хүндийн төв, хазайдаг тавцан, хөмрөх ачаа (ISO 14397-1, ISO 10567)",
    goal: "Дугуйт ачигч ба гинжит экскаваторын <b>хүндийн төв</b>-ийг тэнхлэгийн жинлүүрээр (тэгш ба хазгай байдалд) <b>моментын тэнцвэр</b>-ээр олох; <b>тулах олон өнцөгт</b> (савладаг хойд тэнхлэгтэй ачигчид гурвалжин) ба ХТ-ийн проекцоор хөмрөлтийг таамаглах; статик хөмрөлтийн өнцөг = arctan(d/h)-ийг туршилтаар шалгах; ISO 14397-1-ээр <b>бүрэн эргэлтийн хөмрөх ачаа</b> ба ажлын даац (шанага 50 %), ISO 10567-аар экскаваторын даацыг тооцох; тоормослолт, эргэлтийн <b>a/g</b> нэмэгдлийг харах.",
    kit: ["Хазайдаг тавцан (0–40°, гидроцилиндртэй, нугастай)", "4 дугуйн/тэнхлэгийн жинлүүр (5 кг-ын нарийвчлал)", "Дугуйт ачигч ≈ 17 т (хугардаг рам, савладаг хойд тэнхлэг)", "Гинжит экскаватор ≈ 22 т", "Хамгаалалтын гинж, бэхэлгээ", "Туршилтын ачаа (шанага / дэгээнд)"],
    theory: "<p><b>Хүндийн төв:</b> тэгш тавцан дээр x<sub>G</sub> = Σ(N<sub>i</sub>·x<sub>i</sub>)/W, y<sub>G</sub> = (N<sub>ЗҮ</sub> − N<sub>Б</sub>)·(b/2)/W. Тавцанг α-гаар урагш/хойш хазайлгахад урвалын нормаль бүрдэл хувирна: N<sub>F</sub>·L = W·cosα·(x<sub>G</sub> − x<sub>R</sub>) ± W·sinα·h ⇒ h = [N<sub>F</sub>·L/(W·cosα) − (x<sub>G</sub> − x<sub>R</sub>)]/tanα. α бага бол хэмжилтийн алдаа 1/tanα-гаар өснө.</p>" +
      "<p><b>Тулах олон өнцөгт:</b> савладаг хойд тэнхлэг дундаа шарниртай тул хойд талын тулгуур нэг цэг — олон өнцөгт гурвалжин (урд 2 дугуй + шарнир) болж хажуугийн тогтворжилт буурна; хугарлын γ өнцөг урд дугуйнуудыг эргүүлж гурвалжны нэг ирмэгийг ХТ-д ойртуулна. Гинжит машинд — тэгш өнцөгт (урд/хойд: чиглүүлэх дугуй/одны тэнхлэг, хажуу: гинжний гол). Хөмрөлт нь ХТ-ийн <b>үйлчлэх хүндийн хүчний чиглэлээрх проекц</b> ирмэгээс гарахад эхэлнэ: статик өнцөг θ = arctan(d/h). Өлгөсөн ачааны хүч өлгөх цэгээс үйлчилнэ.</p>" +
      "<p><b>Хөмрөх ачаа (ISO 14397-1):</b> сум хэвтээ (ачааны ХТ хамгийн хол), хугарал бүрэн (γ<sub>max</sub>) байхад хойд тулгуур газраас хөндийрөх ачаа = W·d<sub>G</sub>/d<sub>Q</sub>. Ажлын даац (ROC): шанага — бүрэн эргэлтийн хөмрөх ачааны 50 %, сэрээ — 60 % (тэгш бус) / 80 % (хатуу тэгш). Экскаватор (ISO 10567): min(75 % хөмрөх ачаа; 87 % гидравлик өргөх чадал).</p>" +
      "<p><b>Динамик:</b> тоормослолт a<sub>x</sub>, эргэлтийн a<sub>y</sub> = v²/r (хугардаг рамд r ≈ (L/2)/tan(γ/2)) нь хүндийн хүчийг (a/g)-ээр хазайлгасантай адил: ХТ-ийн проекц h·a/g-ээр шилжинэ. Иймээс ачааг өндөрт өргөж хурдтай явах, огцом тоормослох, эргэх нь статик нөөцийг хурдан шавхана. Бүх утга — <b>сургалтын</b>.</p>",
    safety: "Хазайлгах туршилтыг зөвхөн <b>хамгаалалтын гинж</b> (эсвэл тулгуур) холбосон үед хийнэ; тавцан хазайж байхад машин дотор, доор, уруу тал руу хүн байхгүй. Ачаатай шанагыг өндөрт өргөж явахгүй — газраас 30–40 см-т барина. Даацын хүснэгт (ROC)-ээс хэтрүүлэхгүй; налуу дээр эргэхгүй, налууг шулуун өгсөж уруудна. Экскаватороор ачаа өргөхдөө хажуу тийш эргэхэд даац буурна — ачааны дохиолол, шланг хамгаалах хавхлагыг унтраахгүй.",
    steps: ["Тэгш тавцан дээр жинлэж x_G, y_G-ийг олно", "Тавцанг урагш/хойш хазайлгаж жинлээд h-ийг олно", "Хөмрөх ачаа, даацыг (ISO 14397-1 / ISO 10567) тооцно", "Тавцанг хөмрөлт хүртэл хазайлгаж, тоормослолт/эргэлтийг туршина", "Дүгнэлтийг шалгана"],
    params: [
      { k: "mach", n: "Машин", opts: [["loader", "Дугуйт ачигч"], ["exc", "Гинжит экскаватор"]], v: "loader" },
      { k: "ld", n: "Ачаа", min: 0, max: 12, step: 0.25, v: 0, u: "т" },
      { k: "lift", n: "Сумны өнцөг φ (ачигч)", min: -35, max: 50, step: 5, v: -30, u: "°" },
      { k: "art", n: "Хугарал γ (ачигч)", min: -40, max: 40, step: 5, v: 0, u: "°" },
      { k: "R", n: "Ачааны радиус R (экск.)", min: 3, max: 8, step: 0.5, v: 6, u: "м" },
      { k: "psi", n: "Эргэлт ψ (экск.)", min: 0, max: 180, step: 15, v: 90, u: "°" },
      { k: "ax", n: "Хазайлгах чиглэл", opts: [["side", "Хажуу"], ["fwd", "Урагш уруу"], ["back", "Хойш уруу"]], v: "side" },
      { k: "ang", n: "Тавцангийн өнцөг", min: 0, max: 40, step: 1, v: 20, u: "°" },
      { k: "att", n: "Тоноглол (ачигч)", opts: [["bkt", "Шанага 50 %"], ["fkf", "Сэрээ 80 %"], ["fkr", "Сэрээ 60 %"]], v: "bkt" },
      { k: "v", n: "Хурд", min: 4, max: 30, step: 1, v: 15, u: "км/ц" },
      { k: "ab", n: "Тоормослолт a/g", min: 0.1, max: 0.6, step: 0.05, v: 0.35 },
      { k: "chn", n: "Хамгаалалтын гинж", bool: true, v: true },
      { k: "cv", n: "График", opts: [["rx", "Урвал"], ["tilt", "Хазайлт"], ["dyn", "Динамик"]], v: "rx" },
    ],
    actions: [{ k: "wlev", n: "Тэгш үед жинлэх", pri: true, icon: "rec" }, { k: "tilt", n: "Тавцанг хазайлгах", icon: "play" }, { k: "wtilt", n: "Хазгай үед жинлэх", icon: "rec" }, { k: "down", n: "Тавцанг буулгах", icon: "stop" },
      { k: "add", n: "+0.5 т ачаа", icon: "play" }, { k: "tipq", n: "Хөмрөх ачаа, даац", icon: "rec" }, { k: "brake", n: "Тоормослох", icon: "play" }, { k: "turn", n: "Эргэлт / эргүүлэх", icon: "play" },
      { k: "rec", n: "Сэргээх", icon: "timer" }, { k: "chk", n: "Шалгах", icon: "check" }],
    chart: { x: "", y: "т", type: "line", series: [{ n: "N" }] },
    cols: ["Хэмжилт", "N₁, кг", "N₂, кг", "N₃ (хойд), кг", "W, кг", "Үр дүн 1", "Үр дүн 2"],
    get view() { return fitV(X, [6.0, 9.5, 15.0], [-0.4, 2.0, -1.6], 1.23, 1); },
    reset() { recover(); psi = psiT = num(P.psi, 0, 180, 90); slewing = false; angMeas = null; mLev = null; mTilt = null; qRes = null; dynOK = false; dynTip = false; TA = []; DY = []; lastAx = P.ax;
      inA.set(0); pose(); evalNow(); markers(); bkey = ""; drawBoard(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "ax") { if (P.ax !== lastAx) { lastAx = P.ax; if (al > 0 || tipped) { recover(); X.note("Тавцанг тэгш болгож, чиглэлийг солив"); } platPose(); TA = []; } }
      else if (k === "psi") { if (!slewing) psi = psiT = num(P.psi, 0, 180, 90); }
      else if (k === "mach") { recover(); mLev = null; mTilt = null; qRes = null; TA = []; DY = []; }
      if (k === "mach" || k === "ld" || k === "lift" || k === "art" || k === "R" || k === "psi") { pose(); if (qRes && !qRes.k.startsWith(mach === "loader" ? "L" : "E")) qRes = null; }
      if (k === "cv") setChart(); if (k === "chn") chains(); dirty = true; bkey = "";
    },
    onAction(k) {
      if (k === "wlev") weighLevel();
      else if (k === "wtilt") weighTilt();
      else if (k === "tipq") tipCalc();
      else if (k === "rec") { recover(); X.note("Машиныг тэгш тавцанд буцааж байрлуулав"); }
      else if (k === "chk") checks();
      else if (k === "add") { if (tipped) return; X.setParam("ld", Math.min(12, num(P.ld, 0, 12, 0) + 0.5)); pose(); dirty = true; }
      else if (crash) { X.note("Осол — «Сэргээх» товчоор эхлүүлнэ", true); }
      else if (k === "tilt") { if (tipped || ev || slewing) return; alT = num(P.ang, 0, 40, 20); if (alT <= al + 0.01) { X.note("Зорилтот өнцөг одоогийнхоос их байх ёстой", true); return; } if (!P.chn) X.note("Анхаар: хамгаалалтын гинж холбоогүй!", true); tilting = true; TA = []; if (P.cv === "tilt") setChart(); X.step(3); }
      else if (k === "down") { if (ev || slewing) return; if (tipped) { tipT = 0; } alT = 0; tilting = al > 0; }
      else if (k === "brake" || k === "turn") { if (tilting || ev || tipped || slewing) return; if (al > 0.05) { X.note("Динамик туршилтыг тэгш газарт хийнэ — тавцанг буулгана уу", true); return; }
        const s = st(), v = num(P.v, 4, 30, 15) / 3.6;
        if (k === "turn" && mach === "exc") { psiT = psi + 90 > 180 ? psi - 90 : psi + 90; slewing = true; X.note(`Дээд хэсгийг ψ = ${nf(psi, 0)}° → ${nf(psiT, 0)}° эргүүлж байна — даацын өөрчлөлтийг ажигла`); return; }
        if (k === "turn" && Math.abs(s.g) < 10 * D2R) { X.note("Эргэлтэд хугарлын γ-г ≥ 10° болгоно уу", true); return; }
        ev = k === "brake" ? 1 : 2; evT = 0; DY = []; if (P.cv === "dyn") setChart();
        if (ev === 1) { evA = num(P.ab, 0.1, 0.6, 0.35); evD = v / (evA * GV) + 1.0; }
        else { const r = (SL.xF - SL.xR) / 2 / Math.tan(Math.abs(s.g) / 2); evA = Math.sign(s.g) * v * v / r / GV; evD = 3.5; X.note(`Эргэлтийн радиус r ≈ ${nf(r, 1)} м, a_y = v²/r = ${nf(Math.abs(evA), 2)}g`); } }
      bkey = "";
    },
    tick(dt) {
      const d = clamp(dt, 0, 0.05); if (!(d > 0)) return;
      if (tilting) { const da = 6 * d; al = al < alT ? Math.min(alT, al + da) : Math.max(alT, al - da); platPose(); if (Math.abs(al - alT) < 1e-6) { tilting = false; if (alT > 0) X.note(`Тавцан α = ${nf(al, 1)}°-д зогсов`); } dirty = true; }
      if (slewing) { const dp = 20 * d; psi = psi < psiT ? Math.min(psiT, psi + dp) : Math.max(psiT, psi - dp); pose(); if (Math.abs(psi - psiT) < 1e-6) { slewing = false; X.setParam("psi", psi); dynOK = true; } }
      if (ev) { evT += d; const ramp = clamp(evT / 0.25, 0, 1) * clamp((evD - evT) / 0.3, 0, 1); if (ev === 1) { axD = evA * ramp; ayD = 0; } else { ayD = -evA * ramp; axD = 0; }
        if (evT >= evD) { ev = 0; axD = 0; ayD = 0; dynOK = true; X.note(dynTip ? "Динамик ачаалалд хөмрөлт гарлаа" : "Динамик туршилт дууслаа: тогтвортой"); } dirty = true; }
      if (dirty || tipped) {
        const p = evalNow();
        if (!tipped && p.dm < 0) { startTip(); if (ev) dynTip = true; if (al > 0) { angMeas = al; X.row([`Хөмрөлт (${SAX[keyT(SAX, P.ax, "side")]})`, "—", "—", "—", "—", `α = ${nf(al, 1)}°`, `тооцоо ${nf(statAng(P.ax), 1)}°`]); evalNow(); } }
        else if (tipped && !crash && p.dm > 0.03 && tipA < 5.5) tipT = 0;
        if (tilting && P.cv === "tilt") { const mn = Math.min(RX[0], RX[1], RX[2] + (mach === "loader" ? RX[3] : 0), mach === "exc" ? RX[3] : 1e9); if (!TA.length || al - TA[TA.length - 1][0] > 0.5) { TA.push([+al.toFixed(2), +p.dm.toFixed(3), +mn.toFixed(2)]); if (TA.length > 200) TA.shift(); X.plot(0, al, p.dm * 10); X.plot(1, al, mn); } }
        else if (tilting) { const mn = Math.min(RX[0], RX[1], RX[2] + (mach === "loader" ? RX[3] : 0), mach === "exc" ? RX[3] : 1e9); if (!TA.length || al - TA[TA.length - 1][0] > 0.5) { TA.push([+al.toFixed(2), +p.dm.toFixed(3), +mn.toFixed(2)]); if (TA.length > 200) TA.shift(); } }
        if (ev) { const dl = DY.length ? DY[DY.length - 1][0] : -1; if (evT - dl > 0.05) { const f = RX[0] + RX[1], r = RX[2] + RX[3]; DY.push([+evT.toFixed(2), +f.toFixed(2), +r.toFixed(2)]); if (DY.length > 300) DY.shift(); if (P.cv === "dyn") { X.plot(0, evT, f); X.plot(1, evT, r); } } }
        markers(); dirty = false;
      }
      if (tipped || tipA > 0) { const tgt = tipped ? tipT : 0, sp = (crash ? 40 : 12) * d; tipA = tipA < tgt ? Math.min(tgt, tipA + sp) : Math.max(tgt, tipA - sp); tipPose(); if (tipped && tipT === 0 && tipA <= 1e-6) { tipped = false; X.note("Машин тулгуур дээрээ буцаж суув"); } }
      chains();
      if ((barT += d) > 0.3) { barT = 0; if (P.cv === "rx") X.bars(SNM.map((n, i) => [n, +Math.max(0, RX[i]).toFixed(2), RX[i] <= 0.02 ? "#dc2626" : i < 2 ? "#2563eb" : "#64748b"])); drawBoard(); }
    },
    read() { const p = PJ; return [["Нийт масс", nf(p.W, 2), "т"], ["ХТ x, y, h", `${nf(p.gx, 2)}, ${nf(p.gy, 2)}, ${nf(p.h, 2)}`, "м"], ["Проекцоос ирмэг хүртэл d", nf(p.dm, 3), "м"],
      ["Статик өнцөг (" + (P.ax === "side" ? "хажуу" : P.ax === "fwd" ? "урагш" : "хойш") + ")", nf(statAng(P.ax), 1), "°"], ["Тавцан α", nf(al, 1), "°"], ["Ажлын даац", qRes ? nf(qRes.roc, 2) : "—", "т"], ["Төлөв", crash ? "осол" : tipped ? "хөмрөлт" : "тогтвортой"]]; },
    busy: () => tilting || ev !== 0 || slewing || Math.abs(tipA - (tipped ? tipT : 0)) > 1e-3,
    snap: () => ({ al: +al.toFixed(3), alT: +alT.toFixed(3), tilting, tipA: +tipA.toFixed(3), tipT, tipped, crash, tipE, ev, evT: +evT.toFixed(3), evD: +evD.toFixed(3), evA: +evA.toFixed(4), psi: +psi.toFixed(3), psiT: +psiT.toFixed(3), slewing,
      angMeas, mLev, mTilt, qRes, dynOK, dynTip, TA: TA.slice(-120), DY: DY.slice(-150) }),
    load(o) {
      if (!o || typeof o !== "object") return; const ob = (v) => v && typeof v === "object" && !Array.isArray(v);
      al = num(o.al, 0, 40, 0); alT = num(o.alT, 0, 40, al); tilting = !!o.tilting; tipA = num(o.tipA, 0, 40, 0); tipT = num(o.tipT, 0, 40, 0); tipped = !!o.tipped; crash = !!o.crash; tipE = num(o.tipE, 0, 3, 0) | 0;
      ev = [0, 1, 2].includes(o.ev) ? o.ev : 0; evT = num(o.evT, 0, 60, 0); evD = num(o.evD, 0, 60, 0); evA = num(o.evA, -2, 2, 0); if (!ev) { axD = 0; ayD = 0; }
      const ps = num(o.psi, 0, 180, psi), pt = num(o.psiT, 0, 180, ps), poseCh = ps !== psi; psi = ps; psiT = pt; slewing = !!o.slewing && psi !== psiT;
      angMeas = o.angMeas == null ? null : num(o.angMeas, 0, 60, 0);
      mLev = ob(o.mLev) ? { W: num(o.mLev.W, 0, 100, 0), xg: num(o.mLev.xg, -10, 10, 0), yg: num(o.mLev.yg, -10, 10, 0), mach: o.mLev.mach === "exc" ? "exc" : "loader", ld: num(o.mLev.ld, 0, 12, 0), cfg: String(o.mLev.cfg || "").slice(0, 40) } : null;
      mTilt = ob(o.mTilt) ? { h: num(o.mTilt.h, -10, 10, 0), a: num(o.mTilt.a, 0, 40, 0) } : null;
      const q = o.qRes; qRes = ob(q) ? { k: String(q.k || "").slice(0, 24), qS: num(q.qS, 0, 1e3, 0), qF: num(q.qF, 0, 1e3, 0), roc: num(q.roc, 0, 1e3, 0), qN: num(q.qN, 0, 1e3, 0), l1: String(q.l1 || "").slice(0, 120), l2: String(q.l2 || "").slice(0, 120) } : null;
      dynOK = !!o.dynOK; dynTip = !!o.dynTip;
      const rows = (a, n, w) => (Array.isArray(a) ? a.slice(-n).filter((r) => Array.isArray(r) && r.length === w).map((r) => r.map((v) => num(v, -1e4, 1e4, 0))) : []); TA = rows(o.TA, 120, 3); DY = rows(o.DY, 150, 3);
      if (poseCh || (P.mach === "exc") !== (mach === "exc")) pose(); platPose(); if (tipA > 0) tipPose(); else { mG.quaternion.copy(q0); mG.position.copy(p0); }
      if (ev) { const r = clamp(evT / 0.25, 0, 1) * clamp((evD - evT) / 0.3, 0, 1); axD = ev === 1 ? evA * r : 0; ayD = ev === 2 ? -evA * r : 0; }
      // цувааг цөм snapshot-оос сэргээнэ: график зөвхөн төрөл (cv) нь өөрчлөгдсөн үед дахин тохируулагдана; самбар түлхүүрээрээ шинэчлэгдэнэ
      lastAx = P.ax; dirty = true; evalNow(); markers(); if (chCv !== P.cv) setChart();
    },
    dispose() {},
  };
  platPose(); pose(); evalNow(); markers();
  return I;
};

L.sim("cmsys", (X, mode, sub) => (M[mode] || M.crane)(X, sub));
})();
