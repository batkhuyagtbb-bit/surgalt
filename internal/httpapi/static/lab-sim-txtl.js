/* surgalt.mn — лабораторийн хөдөлгүүр «txtl»: текстилийн инженерчлэл (ангилал «textile»).
   fiber — ширхэгийн нарийн: хөндлөн огтлолын микроскоп (IWTO-8 / ASTM D2130 — MFD, CV, CF, SF, хөвөнгийн боловсрол θ), вибраскоп
           (ASTM D1577 — резонансаар дтекс), агаар урсгалын арга (Micronaire ASTM D1448, IWTO-28), чийг шингээлт (ISO 6741-4, GAB изотерм)
   yarn  — бөгжт ээрэх: татлага, мушгиа (Koechlin αe, TPM), Hearle-ийн мушгианы налуу ба гулсалт, Martindale-ийн жигд бус байдал,
           гүйгчийн хурд ба ээрэх таталт → тасралт, ISO 2062 утасны бат бөх, бүтээмж
   weave — нэхмэлийн бүтцийн зохиомж: цэгэн цаас (засварлагч), утас оруулах зураг, өргөлтийн төлөвлөгөө, хөвөлт, Brierley-ийн коэффициент,
           Peirce-ийн бүрхэлт ба атираа, нягтралын хязгаар, г/м²
   loom  — нэхэх технологи: дэлгэцийн геометр (гол утасны суналт), хөндлөн утас оруулах систем (хүрз, рапир, агаар, ус), оруулалтын хурд,
           нягтрал ба хураалт, тасралт → ээлжийн үр ашиг (Пуассон), нэхмэлчний хөндлөнгийн оролцоо (M/M/1)
   knit  — дугуй сүлжмэлийн машин: гогцооны урт, Munden-ий тогтмол (хуурай/нойтон/бүрэн сулруулалт), нягтын коэффициент, г/м²,
           эгнээний налуу (олон тэжээгч), бүтээмж, машины гейж ба утасны нарийн
   test  — даавууны физик-механик сорил: тууз (ISO 13934-1), атгалт (ISO 13934-2), өмдөн урагдалт (ISO 13937-2), гидравлик хагарал
           (ISO 13938-1); эвхрэлт арилах муж, хавчаарын тасралт, 5 дээжийн статистик
   dye   — урвалд ордог будгаар хөвөн будах: шавхалтын кинетик (давс, температур, усны харьцаа), шүлтэн бэхжилт ба гидролиз,
           Бер–Ламбертээр ванн хэмжих, K/S, ΔE, жигд будалт, угаалт ба хаягдал ус
   print — нэхмэлийн хэвлэл: ротор/хавтгай тор/дижитал; пастын псевдопластик зуурамтгай (Брукфилд), торны нүх ба пастын хэмжээ,
           нэвчилт ба тархалт, өнгө бүртгэлийн алдаа ба залруулга, захиалгын уртаар өртгийн харьцуулалт
   qc    — 4 онооны систем (ASTM D5430): шалгах машин, согогийн ангилал ба оноо, 100 yd² / 100 м²-ийн оноо, ороомгийн зэрэг,
           шалгагчийн хурд ба илрүүлэлт, багцын шийдвэр
   smart — ухаалаг нэхмэл: дамжуулагч утасны шугаман эсэргүүцэл (2 ба 4 утсан хэмжилт), халаах нэхмэлийн дулааны тэнцвэр ба халуун
           цэг, суналтын мэдрэгчийн мэдрэмжийн коэффициент (GF), гистерезис, угаалгын элэгдэл
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тоног төхөөрөмжийг масштабтай диорамаар харуулж, тооцоог мм, cN, tex, °C-ээр хийнэ.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, d, a, b) => clamp(fin(+v, d), a, b);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const own = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
const pickK = (o, k, d) => own(o, k) ? k : d;
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
// Стьюдентийн t (95 %, хоёр талт) — итгэлцлийн завсар
const T95 = [12.71, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228];
const tq = (df) => df < 1 ? NaN : df <= 10 ? T95[df - 1] : 1.96 + 2.4 / df;
// хамгийн бага квадратын шулуун y = k·x + b
function lsq(xs, ys) {
  const n = xs.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxx += xs[i] * xs[i]; sxy += xs[i] * ys[i]; syy += ys[i] * ys[i]; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null; const k = (n * sxy - sx * sy) / d, b = (sy - k * sx) / n;
  const st = syy - sy * sy / n, se = syy - b * sy - k * sxy; return { k, b, r2: st > 0 ? clamp(1 - se / st, 0, 1) : 1 };
}
// seed-тэй санамсаргүй тоо (mulberry32); f.g() — стандарт хэвийн тархалт
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 1;
const seedOf = (v, d) => (+v >>> 0) || d;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// чөлөөлөх жагсаалт: B(x) — dispose()-д чөлөөлөгдөх материал/текстур/геометр
function bag() { const a = []; const f = (x) => (a.push(x), x); f.free = () => { for (const x of a) try { x?.dispose?.(); } catch {} a.length = 0; }; return f; }
// дахин барих бүлэг: хуучин геометр, материалыг чөлөөлнө
function wipe(grp, keep) { if (!grp) return; const kd = (x) => { if (x && !(keep && keep.includes(x))) x.dispose(); }; for (let i = grp.children.length - 1; i >= 0; i--) { const o = grp.children[i]; grp.remove(o); o.traverse((q) => { q.geometry?.dispose?.(); const m = q.material; if (Array.isArray(m)) m.forEach(kd); else kd(m); }); } }

/* ---------- 2D канвас ---------- */
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(20); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.mw) { const m = c.measureText(s).width; if (m > o.mw) c.font = (o.f || F(20)).replace(/(\d+)px/, (_, p) => Math.max(14, Math.floor(p * o.mw / m)) + "px"); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// мөр–утга жагсаалт (самбарт): L [[нэр, утга, өнгө?],…]
function kv(c, Ls, x, y, w, dy = 34, o = {}) { for (const [a, v, col] of Ls) { txt(c, a, x, y, { f: F(o.fs || 19, 600), c: "#94a3b8", mw: w * 0.52 }); txt(c, v, x + w, y, { f: F(o.fv || 20), c: col || "#f8fafc", a: "right", mw: w * 0.46 }); y += dy; } return y; }
// мини график: ser [{pts:[[x,y],…], c, lw, dot}], xr/yr — муж, o.hl [{y,c}] · o.vl [{x,c}] — лавлах шугам
function mini(c, x0, y0, w, h, ser, xr, yr, o = {}) {
  c.fillStyle = o.bg || "#0f172a"; c.fillRect(x0, y0, w, h); c.strokeStyle = "#334155"; c.lineWidth = 1;
  for (let i = 1; i < 4; i++) { const yy = y0 + h * i / 4; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + w, yy); c.stroke(); }
  const PX = (v) => clamp(x0 + (v - xr[0]) / ((xr[1] - xr[0]) || 1) * w, x0, x0 + w), PY = (v) => clamp(y0 + h - (v - yr[0]) / ((yr[1] - yr[0]) || 1) * h, y0, y0 + h);
  c.setLineDash([8, 6]); c.lineWidth = 2;
  for (const l of o.hl || []) { c.strokeStyle = l.c; c.beginPath(); c.moveTo(x0, PY(l.y)); c.lineTo(x0 + w, PY(l.y)); c.stroke(); }
  for (const l of o.vl || []) { c.strokeStyle = l.c; c.beginPath(); c.moveTo(PX(l.x), y0); c.lineTo(PX(l.x), y0 + h); c.stroke(); }
  c.setLineDash([]);
  for (const s of ser) { if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c; c.lineWidth = s.lw || 3;
    if (s.dot) for (const p of s.pts) { c.beginPath(); c.arc(PX(p[0]), PY(p[1]), s.dot, 0, TAU); c.fill(); }
    else { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(PX(p[0]), PY(p[1])) : c.moveTo(PX(p[0]), PY(p[1])))); c.stroke(); } }
  if (o.xl) txt(c, o.xl, x0 + w - 8, y0 + h - 16, { a: "right", f: F(17, 600), c: "#94a3b8" });
  if (o.yl) txt(c, o.yl, x0 + 8, y0 + 16, { f: F(17, 600), c: "#94a3b8" });
}
/* ---------- нэхмэлийн бүтэц ---------- */
// m[j][i]: j — хөндлөн утас (пик), i — гол утас; 1 — гол утас дээгүүр гарна
const wgen = (n, f) => Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => (f(i, j) ? 1 : 0)));
const md = (a, n) => ((a % n) + n) % n;
const WV = {
  plain: ["Даалимба 1/1", () => wgen(2, (i, j) => (i + j) % 2 === 0)],
  bask: ["Сагсан 2/2", () => wgen(4, (i, j) => ((i >> 1) + (j >> 1)) % 2 === 0)],
  tw21: ["Диагональ 2/1 Z", () => wgen(3, (i, j) => md(i - j, 3) < 2)],
  tw22: ["Диагональ 2/2 Z", () => wgen(4, (i, j) => md(i - j, 4) < 2)],
  tw31: ["Диагональ 3/1 (жинс)", () => wgen(4, (i, j) => md(i - j, 4) < 3)],
  sat5: ["Атлас 5, алхам 2", () => wgen(5, (i, j) => md(i - 2 * j, 5) !== 0)],
  sat8: ["Атлас 8, алхам 3", () => wgen(8, (i, j) => md(i - 3 * j, 8) !== 0)],
};
const wvOf = (k) => WV[pickK(WV, k, "plain")][1]();
// нэхмэлийн гадаргуугийн зураг: cw/cf — гол/хөндлөн утасны өнгө, px — нүд (утасны алхам)
function weaveDraw(c, x0, y0, w, h, m, cw, cf, px) {
  const R = m.length, C = m[0].length; c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
  for (let y = 0, j = 0; y < h; y += px, j++) for (let x = 0, i = 0; x < w; x += px, i++) {
    const up = m[j % R][i % C], X0 = x0 + x, Y0 = y0 + y;
    c.fillStyle = up ? cw : cf; c.fillRect(X0, Y0, px, px);
    c.fillStyle = "rgba(0,0,0,0.22)"; if (up) { c.fillRect(X0, Y0, px * 0.14, px); c.fillRect(X0 + px * 0.86, Y0, px * 0.14, px); } else { c.fillRect(X0, Y0, px, px * 0.14); c.fillRect(X0, Y0 + px * 0.86, px, px * 0.14); }
    c.fillStyle = "rgba(255,255,255,0.18)"; if (up) c.fillRect(X0 + px * 0.38, Y0 + px * 0.1, px * 0.18, px * 0.8); else c.fillRect(X0 + px * 0.1, Y0 + px * 0.38, px * 0.8, px * 0.18);
  }
  c.restore();
}
// сүлжмэлийн гогцоо (V хэлбэр): cw — өнгө, sx/sy — баганын ба эгнээний алхам px
function knitDraw(c, x0, y0, w, h, col, sx, sy, o = {}) {
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.fillStyle = o.bg || "#1f2937"; c.fillRect(x0, y0, w, h);
  c.lineCap = "round"; c.lineWidth = Math.max(2, sx * 0.36);
  for (let y = -sy; y < h + sy; y += sy) for (let x = 0, k = 0; x < w + sx; x += sx, k++) {
    const back = o.rib && k % 2 === 1; c.strokeStyle = back ? (o.back || "rgba(0,0,0,0.35)") : col;
    const X0 = x0 + x, Y0 = y0 + y + (o.skew || 0) * x;
    c.beginPath(); c.moveTo(X0 - sx * 0.42, Y0 - sy * 0.3); c.quadraticCurveTo(X0 - sx * 0.12, Y0 + sy * 0.5, X0, Y0 + sy * 0.95); c.stroke();
    c.beginPath(); c.moveTo(X0 + sx * 0.42, Y0 - sy * 0.3); c.quadraticCurveTo(X0 + sx * 0.12, Y0 + sy * 0.5, X0, Y0 + sy * 0.95); c.stroke();
  }
  c.restore();
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// z (эсвэл x) тэнхлэгийн дагуух төвтэй цилиндр (бул, гол)
function rod(X, r, len, hex, ax = "z", o = {}) { const g = new T.CylinderGeometry(r, r, len, o.seg || 20); if (ax === "z") g.rotateX(Math.PI / 2); else if (ax === "x") g.rotateZ(Math.PI / 2); return new T.Mesh(g, o.mat || X.mat(hex, { m: o.m ?? 0.8, r: o.r ?? 0.3 })); }
// урьдчилан хуваарилсан буфертэй шугам: a — Float32Array (n·3), upd() — шинэчилсний дараа
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3));
  const ln = new (o.seg ? T.LineSegments : T.Line)(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; (o.parent || X.g).add(ln);
  return { ln, a, n, upd(m) { g.attributes.position.needsUpdate = true; g.setDrawRange(0, m ?? n); } };
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// заагчийн цохилт: ptr.hit(obj) — сүүлийн даралтын туяагаар объектыг (InstancedMesh-ийн instanceId-тай) огтолно
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}
// өөрийн (хуваалцдаггүй) материал — X.mat кэштэй тул tick-д өөрчлөх материалыг үүгээр үүсгэнэ
function mtl(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
}
// байрлалтай хүүхэд объект (Object3D.position нь зөвхөн уншигдах тул set-ээр)
const at = (o, x, y, z) => (o.position.set(x, y, z), o);
const seg6 = (a, x1, y1, z1, x2, y2, z2) => { a[0] = x1; a[1] = y1; a[2] = z1; a[3] = x2; a[4] = y2; a[5] = z2; };
// канвас текстуртай хавтгай: {mesh, cv, c, tex, mat}
function cplane(X, B, w, h, W, H, o = {}) {
  const [cv, c] = canvas(W, H), tex = B(ctex(cv)), mt = B(new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.85, side: T.DoubleSide }));
  if (o.e) { mt.emissive = X.col(o.e); mt.emissiveMap = tex; mt.emissiveIntensity = o.ei ?? 0; }
  const geo = B(new T.PlaneGeometry(w, h, o.sx || 1, o.sy || 1)), mesh = new T.Mesh(geo, mt); return { mesh, cv, c, tex, mat: mt, geo };
}

const M = {};

/* ======================= fiber — ширхэгийн нарийн, хөндлөн огтлол, агаар урсгал, чийг шингээлт ======================= */
M.fiber = (X) => {
  const P = X.p, B = bag(), g10 = gate(8);
  // ρ г/см³; d — дундаж диаметр мкм (ноос төрөл) эсвэл dt — дтекс; cv — нарийны CV %; R65 — 20 °C, 65 % RH-ийн чийг шингээлт %;
  // Rc — худалдааны чийг шингээлт % (ASTM D1909, IWTO, BISFA-гийн жишгээр — сургалтын утга); sh — хөндлөн огтлолын хэлбэр
  const FB = {
    cot: { n: "Хөвөн (G. hirsutum)", rho: 1.52, dt: 1.75, cv: 25, R65: 8.0, Rc: 8.5, sh: "bean", c: "#f5f0e1", tau: 16 },
    wool: { n: "Хонины ноос (мериноос)", rho: 1.31, d: 21, cv: 22, R65: 15.5, Rc: 17, sh: "wool", c: "#efe6d2", tau: 22 },
    cash: { n: "Ямааны ноолуур", rho: 1.31, d: 15.6, cv: 21, R65: 15, Rc: 17, sh: "wool", c: "#d9c7a8", tau: 22 },
    camel: { n: "Тэмээний хөөвөр", rho: 1.31, d: 18.5, cv: 24, R65: 14, Rc: 17, sh: "wool", c: "#b08a5a", tau: 22 },
    pes: { n: "Полиэстер (PET)", rho: 1.38, dt: 1.5, cv: 4, R65: 0.4, Rc: 0.4, sh: "round", c: "#f8fafc", tau: 3 },
    pa: { n: "Полиамид 6.6, гурван дэлбээт", rho: 1.14, dt: 3.3, cv: 4, R65: 4.2, Rc: 4.5, sh: "tri", c: "#e0f2fe", tau: 6 },
    vis: { n: "Вискоз", rho: 1.52, dt: 1.7, cv: 6, R65: 12.5, Rc: 13, sh: "serr", c: "#fef3c7", tau: 12 },
  };
  const TS = { micro: "Хөндлөн огтлолын микроскоп", vib: "Вибраскоп (резонанс)", air: "Агаар урсгал (Micronaire)", reg: "Чийг шингээлт (хатаах)" };
  const fb = () => FB[pickK(FB, P.fib, "wool")], tst = () => pickK(TS, P.test, "micro");
  const dtOf = (f, d) => 0.01 * f.rho * Math.PI * d * d / 4; // Tt, дтекс = 0.01·ρ·A (A, мкм²)
  const dEq = (f, dt) => Math.sqrt(400 * dt / (f.rho * Math.PI));
  const GAB = (f, h, des) => { const Mm = f.R65 / 1.766, K = 0.75, C = 10, kh = K * h; return Mm * C * kh / ((1 - kh) * (1 - kh + C * kh)) * (des ? 1 + 0.14 * Math.sin(Math.PI * h) : 1); };
  const LV = 0.02; // вибраскопын чөлөөт урт, м
  let seed = 1, lot = null, dia = [], vfib = 0, vdt = 1, airN = 0, dry = null, mic = null, dirty = true, vt = 0;

  function genLot() {
    const r = rng(seed), f = fb(), w = f.sh === "wool";
    lot = { mfd: (f.d || dEq(f, f.dt)) * (1 + (w ? 0.06 : 0.02) * r.g()), cv: f.cv * (1 + 0.12 * Math.abs(r.g())), th: f.sh === "bean" ? clamp(0.82 + 0.08 * r.g(), 0.6, 0.98) : 1 };
    dia = []; mic = null; dry = null; airN = 0; vfib = 0; newFib();
  }
  function sampleOne(r) { const s = Math.sqrt(Math.log(1 + (lot.cv / 100) ** 2)); return [lot.mfd * Math.exp(s * r.g() - s * s / 2), fb().sh === "bean" ? clamp(lot.th + 0.14 * r.g(), 0.25, 1) : 1]; }
  function newFib() { const r = rng(seed ^ (0x9e37 * (vfib + 1))); vdt = dtOf(fb(), sampleOne(r)[0]); }
  const f0 = () => 1 / (2 * LV) * Math.sqrt(+P.tw * 1e-6 * 9.81 / (vdt * 1e-7));
  const amp = (f) => { const q = f / f0(), Q = 40; return 1 / Math.sqrt((1 - q * q) ** 2 + (q / Q) ** 2) / Q; };
  function stats() {
    if (!dia.length) return null; const ds = dia.map((x) => x[0]), m = mean(ds), sd = sdev(ds), cv = sd / m * 100, th = dia.map((x) => x[1]);
    return { n: ds.length, m, sd, cv, cf: ds.filter((d) => d <= 30).length / ds.length * 100, sf: 0.881 * m * Math.sqrt(1 + 5 * (cv / 100) ** 2), th: mean(th), pm: th.filter((t) => t >= 0.5).length / th.length * 100, H: dtOf(fb(), Math.sqrt(mean(ds.map((d) => d * d)))) * 100 };
  }

  /* ---- 3D: микроскоп, дэлгэц, агаар урсгалын багаж, вибраскоп, хатаах шүүгээ ба жин ---- */
  X.add(X.rbox(16, 0.06, 5.2, 0.03, "#e2e8f0", { r: 0.8 }), 0, 0, 0.2);
  const ms = X.microscope(); X.add(ms.g, -5.6, 0.06, 0.6); ms.light(true); X.tag(ms.g, "Проекцын микроскоп — хөндлөн огтлол (IWTO-8 / ASTM D2130)");
  const { g: sg, scr } = stand(X, 4.6, 2.7, 0.35, { px: 1024 }); X.add(sg, -2.0, 0.06, -1.9);
  const am = new T.Group(); X.add(am, 1.0, 0.06, 0.6); am.add(X.rbox(1.6, 1.3, 1.3, 0.08, "#e5e7eb", { r: 0.5 }));
  const rt = X.cyl(0.12, 0.12, 1.8, X.glass()); rt.position.set(0.45, 1.3, 0.45); am.add(rt);
  const fl = X.cyl(0.0, 0.1, 0.16, "#dc2626", { m: 0.3 }); fl.rotation.x = Math.PI; am.add(fl);
  const ch = X.cyl(0.26, 0.26, 0.55, "#94a3b8", { m: 0.7, r: 0.3 }); ch.position.set(-0.35, 1.3, 0.1); am.add(ch);
  const plug = X.sphere(0.2, "#f8fafc", { r: 1 }); plug.position.set(-0.35, 1.72, 0.1); am.add(plug);
  const amS = X.screen(0.7, 0.38, { px: 256, bg: "#052e16", fg: "#bbf7d0" }); amS.mesh.position.set(-0.3, 0.8, 0.66); am.add(amS.mesh);
  X.tag(am, "Агаар урсгалын багаж (Micronaire, ASTM D1448 / IWTO-28): 3.24 г залгуур, ротаметр");
  const vb = new T.Group(); X.add(vb, 3.7, 0.06, 0.4); vb.add(X.rbox(1.4, 0.25, 1.0, 0.05, "#334155", { m: 0.3 }));
  [-0.45, 0.45].forEach((x) => { const p = X.cyl(0.05, 0.05, 2.9, "#94a3b8", { m: 0.8 }); p.position.set(x, 0.25, -0.2); vb.add(p); });
  vb.add(at(X.box(1.1, 0.12, 0.3, "#475569", { m: 0.5 }), 0, 2.9, -0.2));
  const knife = X.box(0.4, 0.06, 0.2, "#cbd5e1", { m: 0.9 }); knife.position.set(0, 1.3, -0.1); vb.add(knife);
  const wt = X.cyl(0.08, 0.08, 0.22, "#b45309", { m: 0.7 }); wt.position.set(0, 0.95, -0.1); vb.add(wt);
  const vl = pline(X, 25, "#fde68a", { parent: vb });
  const spk = X.cyl(0.22, 0.16, 0.2, "#1f2937"); spk.rotation.z = Math.PI / 2; spk.position.set(-0.4, 2.2, -0.1); vb.add(spk);
  X.tag(vb, "Вибраскоп (ASTM D1577): ширхэгийн резонансын давтамжаар шугаман нягт");
  const ov = new T.Group(); X.add(ov, 6.3, 0.06, -0.3); ov.add(X.rbox(1.7, 1.6, 1.5, 0.06, "#cbd5e1", { m: 0.4, r: 0.4 }));
  const ovW = X.box(1.0, 0.8, 0.02, B(mtl(X, "#3f1d1d", { e: "#ff6a00", ei: 0 }))); ovW.position.set(0, 0.45, 0.76); ov.add(ovW);
  X.tag(ov, "Хатаах шүүгээ 105 ± 2 °C (ISO 6741-4)");
  const bal = X.device({ w: 1.2, h: 0.5, d: 1.1, color: "#f1f5f9", screen: { w: 0.8, h: 0.28, y: 0.3, bg: "#111827", fg: "#a7f3d0" } }); X.add(bal.g, 5.4, 0.06, 1.4);
  const bott = X.cyl(0.16, 0.16, 0.26, X.glass()); bott.position.set(0, 0.5, 0); bal.g.add(bott); X.tag(bal.g, "Аналитик жин 0.1 мг ба жинлүүрийн шил");
  const look = { micro: [-4.2, 1.6, 0], vib: [3.7, 1.6, 0], air: [1.0, 1.2, 0.4], reg: [5.8, 1.0, 0.4] };

  function drawSec(c, W, H) {
    const f = fb(), r = rng(seed ^ 0x51ed), sc = 120 / (lot.mfd * 2.2); c.fillStyle = "#3b2f1c"; c.fillRect(0, 0, W, H);
    const pts = [];
    for (let k = 0, tries = 0; k < 26 && tries < 900; tries++) {
      const [d, th] = k < dia.length ? dia[dia.length - 1 - k] : sampleOne(r), rad = d / 2 * sc, x = 40 + r() * (W - 80), y = 40 + r() * (H - 120);
      if (pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < p[2] + rad * 1.4 + 6)) continue; pts.push([x, y, rad * 1.4]); k++;
      c.save(); c.translate(x, y); c.rotate(r() * TAU); c.beginPath();
      if (f.sh === "bean") { const a = rad * (1.5 - 0.5 * th), b = rad * (0.4 + 0.6 * th); for (let q = 0; q <= 40; q++) { const p = q / 40 * TAU, dent = (1 - th) * 0.7 * Math.max(0, Math.sin(p)) ** 2; const px = a * Math.cos(p), py = b * Math.sin(p) * (1 - dent); q ? c.lineTo(px, py) : c.moveTo(px, py); } }
      else for (let q = 0; q <= 60; q++) { const p = q / 60 * TAU, rr0 = rad * (f.sh === "tri" ? 1 + 0.32 * Math.cos(3 * p) : f.sh === "serr" ? 1 + 0.06 * Math.sin(22 * p) : 1), ex = f.sh === "wool" ? 1.1 : 1; const px = rr0 * ex * Math.cos(p), py = rr0 / ex * Math.sin(p); q ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.closePath(); c.fillStyle = f.c; c.fill(); c.strokeStyle = "rgba(0,0,0,0.55)"; c.lineWidth = 2; c.stroke();
      if (f.sh === "wool") { c.save(); c.clip(); c.fillStyle = "rgba(120,80,30,0.25)"; c.fillRect(0, -rad * 1.3, rad * 1.3, rad * 2.6); c.restore(); }
      if (f.sh === "bean") { c.fillStyle = "#3b2f1c"; c.beginPath(); c.ellipse(0, 0, rad * (1.1 - 0.6 * th), Math.max(1.5, rad * 0.35 * (1.05 - th)), 0, 0, TAU); c.fill(); }
      c.restore();
    }
    c.fillStyle = "#f8fafc"; c.fillRect(W - 40 - 10 * sc, H - 46, 10 * sc, 8); txt(c, "10 мкм", W - 40 - 5 * sc, H - 66, { a: "center", f: F(18), c: "#f8fafc" });
  }
  function draw() {
    const f = fb(), t = tst(), s = stats();
    scr.set((c, W, H) => {
      if (t === "micro") { c.save(); c.beginPath(); c.rect(0, 0, W * 0.6, H); c.clip(); drawSec(c, W * 0.6, H); c.restore();
        txt(c, f.n, W * 0.62, 30, { f: F(22), c: "#e2e8f0", mw: W * 0.36 });
        kv(c, s ? [["Хэмжсэн ширхэг", String(s.n)], ["MFD", nf(s.m, 2) + " мкм"], ["CV", nf(s.cv, 1) + " %"], f.sh === "bean" ? ["θ / боловсорсон", `${nf(s.th, 2)} / ${nf(s.pm, 0)} %`] : ["CF (≤ 30 мкм)", nf(s.cf, 1) + " %"], f.sh === "bean" ? ["H (нарийн)", nf(s.H, 0) + " мтекс"] : ["SF (Butler)", nf(s.sf, 2) + " мкм"]] : [["Хэмжилт", "«Хэмжих» дар"]], W * 0.62, 78, W * 0.36);
      } else if (t === "vib") {
        const fx = +P.f, f00 = f0(), pts = []; for (let k = 0; k <= 80; k++) { const ff = f00 * (0.5 + k / 80); pts.push([ff, amp(ff)]); }
        txt(c, `Вибраскоп: L = ${LV * 1000} мм, таталтын жин ${+P.tw} мг, ширхэг №${vfib + 1}`, 20, 30, { f: F(22), c: "#e2e8f0", mw: W - 40 });
        mini(c, 20, 60, W - 40, H - 150, [{ pts: [[fx, 0], [fx, amp(fx)]], c: "#f59e0b", lw: 5 }], [f00 * 0.5, f00 * 1.5], [0, 1.05], { xl: "давтамж, Гц", yl: "далайц (осциллограф)", vl: [{ x: fx, c: "#f59e0b" }] });
        kv(c, [["Генераторын давтамж f", nf(fx, 0) + " Гц"], ["Далайц", nf(amp(fx) * 100, 0) + " %", amp(fx) > 0.9 ? "#4ade80" : "#f8fafc"]], 20, H - 66, W - 40, 34);
      } else if (t === "air") {
        txt(c, f.sh === "bean" ? "Micronaire (ASTM D1448): 3.24 г залгуур" : "Агаар урсгалын диаметр (IWTO-28)", 20, 30, { f: F(22), c: "#e2e8f0", mw: W - 40 });
        kv(c, mic ? (f.sh === "bean" ? [["Mic уншилт", nf(mic.v, 2), mic.col], ["Ангилал (USDA)", mic.g, mic.col], ["H·θ (тооцоо)", nf(lot.mfd ? dtOf(f, lot.mfd) * 100 * lot.th : 0, 0) + " мтекс"], ["Анхаар", "Mic ∝ H·θ: нарийн ба боловсорсныг ялгахгүй"]] : [["Агаар урсгалын d", nf(mic.v, 2) + " мкм"], ["Микроскопын MFD", s ? nf(s.m, 2) + " мкм" : "хэмжээгүй"], ["Зөрүү (≈ MFD·CV²)", s ? nf(mic.v - s.m, 2) + " мкм" : "—"]]) : [["Хэмжилт", "«Хэмжих» дар"]], 20, 90, W - 40, 44, { fs: 22, fv: 24 });
      } else {
        txt(c, `Чийг шингээлт: ${+P.rh} % RH-д нөхцөлжүүлж, 105 °C-д тогтмол жин хүртэл хатаана`, 20, 30, { f: F(21), c: "#e2e8f0", mw: W - 40 });
        const ser = [{ pts: [], c: "#38bdf8", lw: 3 }]; if (dry) for (const w of dry.w) ser[0].pts.push([w[0], w[1]]);
        mini(c, 20, 60, W * 0.55, H - 90, ser, [0, 150], dry ? [dry.md * 0.995, dry.mc * 1.003] : [0, 1], { xl: "мин", yl: "жин, г" });
        kv(c, dry ? [["Нөхцөлжсөн жин", nf(dry.mc, 4) + " г"], ["Хуурай жин", dry.done ? nf(dry.md, 4) + " г" : "хатааж байна…"], ["Чийг шингээлт R", dry.done ? nf(dry.R, 2) + " %" : "—"], ["Чийгийн агууламж", dry.done ? nf(dry.R / (100 + dry.R) * 100, 2) + " %" : "—"], ["Худалдааны R (нэрлэсэн)", nf(f.Rc, 1) + " %"]] : [["Хэмжилт", "«Хэмжих» дар"]], W * 0.6, 80, W * 0.38, 40);
      }
    });
    const cs = ms.slide.ctx; cs.fillStyle = "#3b2f1c"; cs.fillRect(0, 0, 256, 256); cs.fillStyle = f.c; for (let k = 0; k < 40; k++) { cs.beginPath(); cs.arc((k * 53) % 240 + 8, (k * 97) % 240 + 8, 5, 0, TAU); cs.fill(); } ms.slide.refresh();
    amS.set(mic ? [f.sh === "bean" ? "Mic " + nf(mic.v, 2) : nf(mic.v, 1) + " мкм"] : ["---"]);
    bal.scr?.set([dry ? nf(dry.m, 4) + " г" : "0.0000 г"]);
  }

  const I = {
    title: "Ширхэгийн нарийн, хөндлөн огтлол ба чийг шингээлт: микроскоп, вибраскоп, агаар урсгал, хатаах арга",
    goal: "Нэхмэлийн ширхэгийн <b>нарийн</b>-ийг гурван бие даасан аргаар — <b>хөндлөн огтлолын микроскоп</b> (диаметрийн тархалт, CV, тав тухын коэффициент; хөвөнгийн <b>боловсрол θ</b>), <b>вибраскоп</b> (резонансын давтамжаар дтекс) ба <b>агаар урсгал</b> (Micronaire) — тодорхойлж, аргуудын ялгааг тайлбарлах; <b>чийг шингээлтийг</b> хатаах аргаар хэмжиж, изотерм ба худалдааны жинг тооцох. Монголын ноолуур, тэмээний хөөврийг ноос, синтетик ширхэгтэй харьцуул.",
    kit: ["Проекцын микроскоп, хөндлөн огтлолын (Hardy) микротом, давирхай", "Вибраскоп: дуун генератор, осциллограф, таталтын жин 100–600 мг", "Агаар урсгалын багаж (Micronaire), 3.24 г залгуур", "Нөхцөлжүүлэх камер 20 °C / 65 % RH (ISO 139), хатаах шүүгээ 105 °C, аналитик жин 0.1 мг"],
    theory: "<p><b>Шугаман нягт:</b> T<sub>t</sub> [дтекс] = 0.01·ρ·A (ρ, г/см³; A, мкм²), эквивалент диаметр d = √(4A/π). <b>Вибраскоп</b> (ASTM D1577): чавхдасны резонанс f₀ = (1/2L)·√(F/μ) → μ = F/(4L²f₀²), 1 дтекс = 10⁻⁷ кг/м.</p>" +
      "<p><b>Микроскоп</b> (IWTO-8, ASTM D2130): MFD, SD, CV = SD/MFD; тав тухын коэффициент CF — d ≤ 30 мкм ширхэгийн хувь; ээрэх нарийн SF = 0.881·MFD·√(1 + 5·CV²) (Butler). Хөвөн: боловсрол θ = 4πA/P² (θ ≥ 0.5 — боловсорсон).</p>" +
      "<p><b>Агаар урсгал:</b> Kozeny–Carman: Q ∝ ε³/((1−ε)²·S²) — тогтмол жин, эзэлхүүнтэй залгуурт урсгал хувийн гадаргуу S-ээр тодорхойлогдоно. Хөвөнд S² ∝ 1/(H·θ) тул <b>Mic ∝ H·θ</b> (энд шугаман сургалтын тохируулга Mic = 0.0275·H·θ); USDA: 3.7–4.2 дээд, 3.5–4.9 үндсэн, ≤ 3.4 ба ≥ 5.0 хямдрал. Ноосонд агаар урсгалын диаметр ≈ MFD·(1 + CV²) — тархалт их бол их гарна.</p>" +
      "<p><b>Чийг шингээлт</b> (ISO 6741-4, ASTM D2654): R = (m<sub>н</sub> − m<sub>х</sub>)/m<sub>х</sub>·100, агууламж M = R/(100 + R)·100; тогтмол жин — дараалсан жинлэлтийн зөрүү &lt; 0.05 %. Изотерм — GAB: R = R<sub>m</sub>·C·K·h/((1−Kh)(1−Kh+CKh)), десорбцын гистерезис. Худалдааны жин m<sub>х</sub>·(1 + R<sub>c</sub>/100).</p>",
    safety: "Микротомын ир маш хурц — хамгаалалттай барих; давирхай, уусгагчийг татах шүүгээнд; хатаах шүүгээнээс халуун шилийг хавчаар, халуунд тэсвэртэй бээлийгээр авах; жинлэхийн өмнө эксикаторт хөргөнө.",
    steps: ["Ширхэгийн төрөл ба сорилын аргыг сонгоно", "Хөндлөн огтлолоос ≥ 300 ширхэгийн диаметрийг хэмжинэ", "Вибраскопоор резонансын давтамжийг олж дтекс тооцно", "Агаар урсгалаар Micronaire / диаметрийг хэмжинэ", "Нөхцөлжүүлсэн дээжийг тогтмол жин хүртэл хатааж R-ийг тооцно", "Аргуудын үр дүнг харьцуулж дүгнэнэ"],
    params: [
      { k: "fib", n: "Ширхэг", opts: Object.keys(FB).map((k) => [k, FB[k].n]), v: "cash" },
      { k: "test", n: "Сорил", opts: Object.keys(TS).map((k) => [k, TS[k]]), v: "micro" },
      { k: "f", n: "Генераторын давтамж", u: "Гц", min: 800, max: 9000, step: 10, v: 2500 },
      { k: "tw", n: "Таталтын жин", u: "мг", min: 100, max: 600, step: 50, v: 300 },
      { k: "rh", n: "Нөхцөлжүүлэх RH", u: "%", min: 20, max: 95, step: 5, v: 65 },
      { k: "des", n: "Нойтон төлвөөс (десорбц)", bool: true, v: false },
    ],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "search" }, { k: "peak", n: "Давтамжийн шүүрдэлт (резонанс)", icon: "zap" }, { k: "nfib", n: "Дараагийн ширхэг", icon: "plus" }, { k: "lot", n: "Шинэ дээж (багц)", icon: "shuffle" }],
    chart: { x: "Диаметр, мкм", y: "Ширхэгийн тоо", type: "line", series: [{ n: "Тархалт", c: "#2563eb" }] },
    cols: ["Сорил", "Ширхэг", "Хэмжсэн", "Үр дүн", "Үнэлгээ"],
    view: { pos: [0.2, 7.0, 15.5], target: [0.2, 1.3, 0] },
    reset() { seed = newSeed(); genLot(); vt = 0; X.plotClear(); X.clearRows(); X.result(null); chartFor(); dirty = true; },
    onParam(k) {
      if (k === "fib") { genLot(); X.plotClear(); chartFor(); }
      if (k === "test") { chartFor(); X.look(look[tst()]); X.step(tst() === "micro" ? 0 : tst() === "vib" ? 2 : tst() === "air" ? 3 : 4); }
      if (k === "tw" || k === "f") { if (tst() !== "vib") { X.setParam("test", "vib"); chartFor(); X.look(look.vib); } }
      if (k === "rh" || k === "des") dry = null;
      dirty = true;
    },
    onAction(k) {
      const f = fb(), t = tst();
      if (k === "lot") { I.reset(); return; }
      if (k === "nfib") { vfib++; newFib(); dirty = true; return; }
      if (k === "peak") {
        if (t !== "vib") { X.setParam("test", "vib"); chartFor(); X.look(look.vib); }
        const f00 = f0(), pts = []; let bf = 0, ba = 0; for (let q = 0; q <= 120; q++) { const ff = f00 * (0.7 + 0.6 * q / 120), a = amp(ff); pts.push([Math.round(ff), +a.toFixed(4)]); if (a > ba) { ba = a; bf = ff; } }
        X.plotSet(0, pts); X.setParam("f", clamp(Math.round(bf / 10) * 10, 800, 9000)); X.note(`Резонанс ≈ ${nf(bf, 0)} Гц`); dirty = true; return;
      }
      if (t === "micro") {
        const r = rng(seed ^ (0x2545 + dia.length * 31)); for (let q = 0; q < 100 && dia.length < 600; q++) dia.push(sampleOne(r));
        const s = stats(), bw = f.sh === "wool" ? 2 : 1, lo = Math.floor((s.m - 3 * s.sd) / bw) * bw, bars = [];
        for (let b = Math.max(0, lo); b < s.m + 3.2 * s.sd && bars.length < 16; b += bw) bars.push([`${b}–${b + bw}`, dia.filter((x) => x[0] >= b && x[0] < b + bw).length, "#2563eb"]);
        X.bars(bars); X.step(0);
        X.row([TS.micro, f.n, `n = ${s.n}`, f.sh === "bean" ? `H = ${nf(s.H, 0)} мтекс, θ = ${nf(s.th, 2)}` : `MFD ${nf(s.m, 2)} мкм, CV ${nf(s.cv, 1)} %`, f.sh === "bean" ? `боловсорсон ${nf(s.pm, 0)} %` : `CF ${nf(s.cf, 1)} %, SF ${nf(s.sf, 2)}`]);
        if (s.n >= 300) X.result(`<b>${f.n}:</b> n = ${s.n}, MFD = <b>${nf(s.m, 2)} мкм</b> (95 % итгэлцэл ±${nf(1.96 * s.sd / Math.sqrt(s.n), 2)}), CV = ${nf(s.cv, 1)} %, ${f.sh === "bean" ? `θ = ${nf(s.th, 2)}, боловсорсон ширхэг ${nf(s.pm, 0)} %, H = ${nf(s.H, 0)} мтекс.` : `CF = ${nf(s.cf, 1)} % (≥ 95 % бол арьсанд загатнахгүй), SF = ${nf(s.sf, 2)} мкм. ${f.sh === "wool" ? (s.m <= 19 ? "MFD ≤ 19 мкм — ноолуурын олон улсын шалгуурт (сургалтын) нийцнэ." : "MFD &gt; 19 мкм — нарийн ноолуурын шалгуураас бүдүүн.") : ""}`}`);
        else X.note(`Хэмжсэн ${s.n} ширхэг — IWTO-8-д дор хаяж 300`);
      } else if (t === "vib") {
        const fx = +P.f, dm = +P.tw * 1e-6 * 9.81 / (4 * LV * LV * fx * fx) * 1e7, err = (dm - vdt) / vdt * 100, a = amp(fx);
        X.step(2);
        X.row([TS.vib, `№${vfib + 1}`, `f = ${nf(fx, 0)} Гц, A = ${nf(a * 100, 0)} %`, `${nf(dm, 3)} дтекс (d ≈ ${nf(dEq(f, dm), 1)} мкм)`, a > 0.9 ? "резонанс ✓" : `резонансаас хол — алдаа ${nf(err, 0)} %`]);
        if (a > 0.9) X.result(`<b>Вибраскоп:</b> F = ${+P.tw} мг·g = ${nf(+P.tw * 9.81e-3, 2)} мН, L = 20 мм, f₀ = ${nf(fx, 0)} Гц → μ = F/(4L²f₀²) = <b>${nf(dm, 3)} дтекс</b>; эквивалент диаметр ${nf(dEq(f, dm), 2)} мкм. f ∝ 1/√μ тул давтамжийн 1 %-ийн алдаа нарийнд 2 % алдаа өгнө.`);
      } else if (t === "air") {
        const r = rng(seed ^ (0x77 + airN * 13)), s = stats(); airN++;
        if (f.sh === "bean") { const v = 0.0275 * dtOf(f, lot.mfd) * 100 * lot.th + 0.04 * r.g(), g = v < 3.5 ? ["хямдрал (нарийн/боловсроогүй)", "#f87171"] : v < 3.7 ? ["үндсэн", "#fbbf24"] : v <= 4.2 ? ["дээд (premium)", "#4ade80"] : v < 5 ? ["үндсэн", "#fbbf24"] : ["хямдрал (бүдүүн)", "#f87171"]; mic = { v, g: g[0], col: g[1] }; }
        else mic = { v: lot.mfd * (1 + (lot.cv / 100) ** 2) * (1 + 0.006 * r.g()), g: "", col: "#f8fafc" };
        X.step(3); X.plot(0, airN, +mic.v.toFixed(3)); X.row([TS.air, f.n, `3.24 г залгуур`, f.sh === "bean" ? `Mic ${nf(mic.v, 2)}` : `d = ${nf(mic.v, 2)} мкм`, f.sh === "bean" ? mic.g : s ? `MFD-ээс +${nf(mic.v - s.m, 2)} мкм` : "микроскопоор шалга"]);
        X.result(f.sh === "bean" ? `<b>Micronaire ${nf(mic.v, 2)}</b> — ${mic.g}. Агаар урсгал нь H·θ үржвэрийг хэмждэг: нэг Mic утга нарийн-боловсорсон эсвэл бүдүүн-боловсроогүй хөвөнд гарч болох тул боловсролыг (θ = ${nf(lot.th, 2)}) хөндлөн огтлолоор тусад нь шалгана.` : `<b>Агаар урсгалын диаметр ${nf(mic.v, 2)} мкм</b>: хувийн гадаргуу Σd/Σd²-аас тул d<sub>af</sub> ≈ MFD·(1 + CV²) = ${nf(lot.mfd, 1)}·(1 + ${nf(lot.cv / 100, 2)}²). ${s ? `Микроскопын MFD ${nf(s.m, 2)} мкм-ээс ${nf(mic.v - s.m, 2)} мкм их.` : "Микроскопын MFD-тэй харьцуул."}`);
      } else { startDry(); X.step(4); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); vt += dt;
      const a = tst() === "vib" ? Math.min(1, amp(+P.f)) : 0, A = vl.a, ph = Math.sin(vt * 40);
      for (let q = 0; q < 25; q++) { const s = q / 24; A[q * 3] = 0.14 * a * Math.sin(Math.PI * s) * ph; A[q * 3 + 1] = lerp(2.85, 1.33, s); A[q * 3 + 2] = -0.1; } vl.upd();
      spk.scale.setScalar(1 + 0.05 * a * Math.abs(ph));
      fl.position.set(0.45, 1.4 + (mic ? clamp((mic.v - 2) / 5, 0, 1) * 1.5 : 0.05), 0.45);
      if (dry && !dry.done) {
        dry.t += dt * 25; const m = dry.md + (dry.mc - dry.md) * Math.exp(-dry.t / dry.tau); dry.m = m;
        if (dry.t >= dry.w.length * 15) { dry.w.push([dry.w.length * 15, m]); const dd = Math.abs(dry.last - m) / m * 100; dry.last = m;
          if (dd < 0.05 || dry.t > 240) { dry.done = true; dry.md = m; dry.R = (dry.mc - m) / m * 100; const f = fb(), bale = 1000 / (1 + dry.R / 100) * (1 + f.Rc / 100);
            X.plot(0, +P.rh, +dry.R.toFixed(3)); X.step(5);
            X.row([TS.reg, f.n, `${+P.rh} % RH${P.des ? " (десорбц)" : ""}, ${nf(dry.t, 0)} мин`, `R = ${nf(dry.R, 2)} %, M = ${nf(dry.R / (100 + dry.R) * 100, 2)} %`, `1000 кг → ${nf(bale, 1)} кг (худалдааны)`]);
            X.result(`<b>Чийг шингээлт:</b> m<sub>н</sub> = ${nf(dry.mc, 4)} г, m<sub>х</sub> = ${nf(m, 4)} г (дараалсан жинлэлтийн зөрүү &lt; 0.05 %) → R = <b>${nf(dry.R, 2)} %</b>. Худалдааны R<sub>c</sub> = ${f.Rc} %: ${+P.rh} % RH-д 1000 кг гэж жинлэгдсэн багцын нэхэмжлэх жин = 1000/(1 + R)·(1 + R<sub>c</sub>) = <b>${nf(bale, 1)} кг</b>. ${P.des ? "Десорбцын замаар хэмжсэн тул адсорбцоос их гарав (гистерезис)." : ""}`); } }
        ovW.material.emissiveIntensity = 0.8;
      } else ovW.material.emissiveIntensity = 0;
      if (dirty || (dry && !dry.done)) { if (g10(dt)) { dirty = false; draw(); } }
    },
    read() { const s = stats(), f = fb(); return [["Ширхэг", f.n], ["MFD (n)", s ? `${nf(s.m, 2)} мкм (${s.n})` : "—"], ["Вибраскопын f₀ (жинхэнэ)", nf(f0(), 0), "Гц"], ["Air / Mic", mic ? nf(mic.v, 2) : "—"], ["R (хатаалт)", dry && dry.done ? nf(dry.R, 2) : "—", "%"]]; },
    busy: () => !!(dry && !dry.done),
    snap: () => ({ seed, n: dia.length, vf: vfib, an: airN, dr: dry ? { t: dry.t, done: dry.done } : null }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed); if (ns !== seed || !lot) { seed = ns; genLot(); }
      const n = clamp(s.n | 0, 0, 600); if (n !== dia.length) { dia = []; for (let b = 0; b < n; b += 100) { const r = rng(seed ^ (0x2545 + b * 31)); for (let q = 0; q < 100 && dia.length < n; q++) dia.push(sampleOne(r)); } }
      const vf = clamp(s.vf | 0, 0, 999); if (vf !== vfib) { vfib = vf; newFib(); } airN = clamp(s.an | 0, 0, 999);
      if (s.dr && typeof s.dr === "object" && tst() === "reg") { if (!dry) startDry(); if (!dry.done) dry.t = Math.max(dry.t, num(s.dr.t, 0, 0, 240)); }
      dirty = true;
    },
    dispose() { B.free(); },
  };
  function startDry() {
    const f = fb(), r = rng(seed ^ 0x3c3c), R = GAB(f, +P.rh / 100, !!P.des) * (1 + 0.01 * r.g()), m0 = 5 + r() * 0.4, mc = m0 * (1 + R / 100);
    dry = { md: m0, mc, R, m: mc, t: 0, tau: 12 + 10 * f.R65 / 16, w: [[0, mc]], done: false, last: mc };
  }
  function chartFor() {
    const t = tst(); X.plotClear();
    if (t === "micro") X.chartCfg({ x: "Диаметр, мкм", y: "Ширхэгийн тоо", type: "line", series: [{ n: "Тархалт", c: "#2563eb" }], xr: undefined, yr: undefined });
    else if (t === "vib") X.chartCfg({ x: "Давтамж, Гц / ширхэг №", y: "Далайц / дтекс", type: "line", series: [{ n: "Вибраскоп", c: "#f59e0b" }], xr: undefined, yr: undefined });
    else if (t === "air") X.chartCfg({ x: "Хэмжилт №", y: "Mic / d", type: "scatter", series: [{ n: "Агаар урсгал", c: "#16a34a" }], xr: undefined, yr: undefined });
    else { X.chartCfg({ x: "Харьцангуй чийглэг, %", y: "Чийг шингээлт R, %", type: "both", series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "GAB адсорбц", c: "#2563eb" }, { n: "GAB десорбц", c: "#93c5fd" }], xr: [0, 100], yr: undefined });
      const f = fb(), a = [], d = []; for (let h = 5; h <= 95; h += 5) { a.push([h, +GAB(f, h / 100, false).toFixed(3)]); d.push([h, +GAB(f, h / 100, true).toFixed(3)]); } X.plotSet(1, a); X.plotSet(2, d); }
  }
  return I;
};

/* ======================= yarn — бөгжт ээрэх: татлага, мушгиа, бат бөх, тасралт ======================= */
M.yarn = (X) => {
  const P = X.p, B = bag(), g10 = gate(8);
  // L — ширхэгийн дундаж урт мм, df — диаметр мкм, tf — ширхэгийн tex, tau — ширхэгийн багцын бат бөх cN/tex, eb — тасрах суналт %, rho г/см³, cvd — диаметрийн CV
  const FY = { cot: { n: "Самнасан хөвөн", L: 29, df: 15, tf: 0.16, tau: 34, eb: 7, rho: 1.52, cvd: 25, c: "#f8f5ec" }, pc: { n: "PES/хөвөн 65/35", L: 36, df: 13, tf: 0.14, tau: 44, eb: 14, rho: 1.42, cvd: 15, c: "#eef2ff" }, wool: { n: "Самнасан ноос (камволь)", L: 65, df: 20, tf: 0.42, tau: 14, eb: 30, rho: 1.31, cvd: 22, c: "#efe6d2" } };
  const fy = () => FY[pickK(FY, P.fib, "cot")];
  // ээрэх процессын загвар (ae — Koechlin-ий англи мушгианы коэффициент αe)
  function calc(ae = +P.ae) {
    const f = fy(), tex = +P.rov / +P.dr, Ne = 590.5 / tex, tpi = ae * Math.sqrt(Ne), tpm = tpi * 39.37, d = 0.0357 * Math.sqrt(tex / (0.6 * f.rho));
    const th = Math.atan(Math.PI * d * 1e-3 * tpm), k = 0.125 * Math.sqrt(f.df / 15) * (29 / f.L), eta = Math.max(0.02, Math.cos(th) ** 2 * (1 - k / Math.sin(th)));
    const nf_ = tex / f.tf, cvl = 100 / Math.sqrt(nf_) * Math.sqrt(1 + (f.cvd / 100) ** 2), Ii = 1.18 + 0.006 * (+P.dr - 10) + 0.04 * Math.max(0, +P.rpm - 16000) / 1000, cv = cvl * Ii;
    const ten = f.tau * eta * Math.max(0.3, 1 - 0.012 * cv), Fb = ten * tex, eps = f.eb * 0.7 * (1 + 1.5 * Math.tan(th) ** 2);
    const vt = Math.PI * +P.ring * 1e-3 * +P.rpm / 60, C = +P.trav * 1e-6 * vt * vt / (+P.ring * 5e-4), Tw = 0.12 * C * 100, Ts = 1.6 * Tw, ratio = Ts / Fb;
    let ed = 25 * Math.exp(10 * (ratio - 0.12)) * (cv / 13) ** 2; if (Tw < 8) ed += 30 * (8 - Tw); if (vt > 38) ed += 40 * (vt - 38); if (nf_ < 40) ed += 20 * (40 - nf_);
    const v = +P.rpm / tpm, prod = v * 60 * tex / 1000 * 0.96;
    return { tex, Ne, tpi, tpm, d, th: th * 180 / Math.PI, k, eta, nf: nf_, cvl, cv, ten, Fb, eps, vt, Tw, Ts, ratio, ed: Math.min(ed, 9999), v, prod };
  }
  function optAe() { let b = 0, ba = 3; for (let a = 2.4; a <= 6.0; a += 0.02) { const t = calc(a).ten; if (t > b) { b = t; ba = a; } } return ba; }
  let seed = 1, spun = 0, spinT = 0, test = null, nTest = 0, dirty = true, ang = 0;

  /* ---- 3D: ээрэх машины нэг ээрүүл (дэлгэрүүлсэн), утасны бат бөх шалгагч, дэлгэц ---- */
  X.add(X.rbox(4.0, 0.5, 2.2, 0.05, "#475569", { m: 0.3 }), 0, 0, 0);
  [-1.7, 1.7].forEach((x) => X.add(X.box(0.18, 7.6, 0.3, "#64748b", { m: 0.5 }), x, 0.5, -0.8));
  const rov = X.cyl(0.42, 0.42, 1.3, "#e7dcc6", { r: 0.95 }); rov.rotation.z = Math.PI / 2; X.add(rov, -0.9, 7.4, -0.3); X.tag(rov, "Ровницын ороомог");
  const rz = [[-1.35, 5.7], [-0.6, 5.42], [0.25, 5.15]], rolls = [];
  rz.forEach(([x, y], i) => { const b = rod(X, 0.13, 1.5, "#cbd5e1"); b.position.set(x, y, 0); X.g.add(b); const t = rod(X, 0.17, 0.5, "#111827", "z", { m: 0.1, r: 0.8 }); t.position.set(x, y + 0.3, 0); X.g.add(t); rolls.push(b, t); X.tag(b, ["Арын бул (урьдчилсан татлага)", "Дунд бул ба оосор (apron)", "Урд бул — мушгиа эндээс эхэлнэ"][i]); });
  const apr = X.box(0.75, 0.05, 0.4, "#334155", { r: 0.8 }); apr.position.set(-0.6, 5.62, 0); apr.rotation.z = -0.3; X.g.add(apr);
  const strand = pline(X, 5, "#fde68a"); [[-0.9, 6.8, 0], [-1.35, 5.86, 0], [-0.6, 5.58, 0], [0.25, 5.3, 0], [0.55, 4.3, 0]].forEach((p, i) => strand.a.set(p, i * 3)); strand.upd();
  const SX = 0.55, guide = new T.Mesh(B(new T.TorusGeometry(0.06, 0.012, 6, 16)), X.mat("#e5e7eb", { m: 0.9 })); guide.position.set(SX, 4.3, 0); guide.rotation.x = Math.PI / 2; X.g.add(guide); X.tag(guide, "Утас чиглүүлэгч (lappet)");
  const RY0 = 1.6, ring = new T.Mesh(B(new T.TorusGeometry(0.5, 0.035, 8, 48)), X.mat("#9ca3af", { m: 0.95, r: 0.2 })); ring.rotation.x = Math.PI / 2; X.add(ring, SX, RY0, 0); X.tag(ring, "Бөгж ба гүйгч (traveller)");
  const rail = X.box(3.2, 0.08, 1.4, "#475569", { m: 0.5 }); X.add(rail, 0, RY0 - 0.08, 0);
  const trv = X.box(0.06, 0.08, 0.06, "#111827", { m: 0.8 }); X.g.add(trv);
  X.add(X.cyl(0.05, 0.05, 3.6, "#d1d5db", { m: 0.9 }), SX, 0.5, 0); const tubeB = X.cyl(0.11, 0.08, 2.8, "#f59e0b", { r: 0.5 }); X.add(tubeB, SX, 0.9, 0);
  const cop = X.lathe([[0.1, 0], [0.38, 0.25], [0.38, 1.4], [0.1, 2.0]], "#f8f5ec", { r: 0.95 }); X.add(cop, SX, 0.95, 0); X.tag(cop, "Утасны хусам (cop)");
  const bl = pline(X, 33, "#fde68a");
  const tst = new T.Group(); X.add(tst, 4.4, 0, 0); tst.add(X.rbox(1.8, 0.4, 1.2, 0.05, "#1f2937", { m: 0.3 }));
  [-0.7, 0.7].forEach((x) => { const p = X.cyl(0.06, 0.06, 5.2, "#94a3b8", { m: 0.8 }); p.position.set(x, 0.4, -0.3); tst.add(p); });
  tst.add(at(X.box(1.6, 0.25, 0.4, "#334155"), 0, 5.5, -0.3));
  const upC = X.box(0.4, 0.22, 0.3, "#e5e7eb", { m: 0.6 }); upC.position.set(0, 4.6, -0.1); tst.add(upC);
  const loC = X.box(0.4, 0.22, 0.3, "#e5e7eb", { m: 0.6 }); tst.add(loC); const spec = pline(X, 2, "#fde68a", { parent: tst });
  const tS = X.screen(1.1, 0.5, { px: 256, bg: "#0b1220", fg: "#fde68a" }); tS.mesh.position.set(0, 0.9, 0.62); tst.add(tS.mesh);
  X.tag(tst, "Утасны бат бөхийн CRE машин (ISO 2062): 500 мм, 500 мм/мин");
  const { g: sg, scr } = stand(X, 4.0, 3.0, 0.3, { px: 1024 }); X.add(sg, -4.6, 0, -0.6);

  function draw() {
    const c0 = calc(), o = optAe();
    scr.set((c, W, H) => {
      txt(c, `${fy().n}: ${nf(+P.rov, 0)} tex → татлага ${nf(+P.dr, 1)} → ${nf(c0.tex, 1)} tex (Ne ${nf(c0.Ne, 1)})`, 18, 28, { f: F(22), c: "#e2e8f0", mw: W - 36 });
      const y = kv(c, [["Мушгиа αe → TPI / TPM", `${nf(+P.ae, 2)} → ${nf(c0.tpi, 1)} / ${nf(c0.tpm, 0)}`], ["Утасны d / мушгианы өнцөг θ", `${nf(c0.d, 3)} мм / ${nf(c0.th, 1)}°`], ["Хөндлөн огтлол дахь ширхэг", nf(c0.nf, 0), c0.nf < 60 ? "#f87171" : null],
        ["CV (Martindale хязгаар → бодит)", `${nf(c0.cvl, 1)} → ${nf(c0.cv, 1)} %`], ["Бат бөх (тооцоо) / оновчтой αe", `${nf(c0.ten, 1)} cN/tex / ${nf(o, 2)}`], ["Гүйгчийн хурд", `${nf(c0.vt, 1)} м/с`, c0.vt > 38 ? "#f87171" : null],
        ["Ээрэх таталт / бат бөх", `${nf(c0.Ts, 0)} / ${nf(c0.Fb, 0)} cN (${nf(c0.ratio * 100, 0)} %)`, c0.ratio > 0.2 ? "#f87171" : null], ["Тасралт / 1000 ээрүүл·ц", nf(c0.ed, 0), c0.ed > 80 ? "#f87171" : c0.ed < 40 ? "#4ade80" : "#fbbf24"],
        ["Гаралт / бүтээмж", `${nf(c0.v, 1)} м/мин / ${nf(c0.prod, 1)} г/ц`]], 18, 70, W - 36, 33);
      const pts = []; for (let a = 2.4; a <= 6; a += 0.1) pts.push([a, calc(a).ten]);
      mini(c, 18, y, W - 36, H - y - 12, [{ pts, c: "#38bdf8" }, { pts: [[+P.ae, c0.ten]], c: "#f59e0b", dot: 8 }], [2.4, 6], [0, fy().tau * 0.7], { xl: "αe", yl: "cN/tex", vl: [{ x: o, c: "#4ade80" }] });
    });
    tS.set(test ? [`${nf(test.cur, 0)} cN`, `№${Math.min(test.i + 1, 10)}/10`] : ["ISO 2062", "бэлэн"]);
  }
  function theory() { const pts = []; for (let a = 2.4; a <= 6.0001; a += 0.1) pts.push([+a.toFixed(2), +calc(a).ten.toFixed(2)]); X.plotSet(0, pts); }
  function specs(ae) { const c0 = calc(ae), r = rng(seed ^ (nTest * 977 + Math.round(ae * 100))), sF = c0.cv * 0.7 + 3; return Array.from({ length: 10 }, () => [c0.Fb * (1 + sF / 100 * r.g()), c0.eps * (1 + 0.08 * r.g())]); }
  function record(ae, sp) {
    const c0 = calc(ae), Fs = sp.map((s) => s[0]), m = mean(Fs), cvF = sdev(Fs) / m * 100, e = mean(sp.map((s) => s[1]));
    X.plot(1, +ae.toFixed(2), +(m / c0.tex).toFixed(2));
    X.row([`${nf(c0.Ne, 1)} / ${nf(c0.tex, 1)}`, `${nf(ae, 2)} / ${nf(c0.tpm, 0)}`, nf(c0.th, 1), nf(c0.cv, 1), nf(m / c0.tex, 2), nf(cvF, 1), nf(e, 1), nf(c0.ratio * 100, 0) + " %", nf(c0.ed, 0), nf(c0.prod, 1)]);
    return { m, cvF, e, c0 };
  }
  const I = {
    title: "Бөгжт ээрэх технологи: татлага, мушгиа, утасны нарийн ба бат бөх, ээрэх таталт ба тасралт",
    goal: "Бөгжт ээрэх машины нэг ээрүүл дээр <b>татлага</b> (ровницаас утасны tex/Ne), <b>мушгиа</b> (αe → TPM, мушгианы өнцөг) ба <b>ээрүүлийн хурд, бөгж, гүйгчийн жин</b>-г тохируулж утас ээрэх; ISO 2062-оор 10 дээжийн <b>бат бөх</b> (cN/tex, CV) хэмжиж, <b>оновчтой мушгиа</b>-г Hearle-ийн загвартай харьцуулах; ээрэх таталт ба Martindale-ийн жигд бус байдлаас <b>тасралтын түвшин</b> ба бүтээмжийн тэнцвэрийг олох.",
    kit: ["Бөгжт ээрэх машин: 3 булт татлагын төхөөрөмж (оосортой), бөгж, гүйгч, ээрүүл", "Ровниц 400–1000 tex", "Утасны бат бөхийн CRE машин (ISO 2062), мушгиа хэмжигч (ISO 2061)", "Жигд бус байдлын хэмжигч (капацитив)"],
    theory: "<p><b>Нарийн:</b> T<sub>утас</sub> = T<sub>ровниц</sub>/E (E — нийт татлага); Ne = 590.5/tex. <b>Мушгиа</b> (Koechlin): TPI = αe·√Ne, TPM = 39.37·TPI. Утасны диаметр d ≈ 0.0357·√(tex/ρ<sub>у</sub>) мм (ρ<sub>у</sub> ≈ 0.6ρ), мушгианы өнцөг tan θ = π·d·TPM.</p>" +
      "<p><b>Бат бөх</b> (Hearle-ийн хялбаршуулсан загвар): σ<sub>у</sub>/σ<sub>ш</sub> = cos²θ·(1 − k/sin θ), k ∝ √(d<sub>ш</sub>)/L — бага мушгиад ширхэг гулсана, их мушгиад ташуу байрлал бат бөхийг бууруулна → <b>оновчтой мушгиа</b>. Сул цэгийн нөлөө (1 − 0.012·CV) — сургалтын коэффициент.</p>" +
      "<p><b>Жигд бус байдал</b> (Martindale): CV<sub>lim</sub> = 100/√n·√(1 + CV<sub>d</sub>²), n = T<sub>утас</sub>/T<sub>ширхэг</sub>; бодит CV = I·CV<sub>lim</sub> (I — татлагаас хамаарах индекс).</p>" +
      "<p><b>Ээрэх таталт:</b> гүйгчийн хурд v = π·D·n (≤ 38–40 м/с), төвөөс зугтах хүч C = m·v²/R, ороох таталт T<sub>w</sub> ≈ μ·C, ээрэх таталт ≈ 1.6·T<sub>w</sub>; T/F харьцаа ба CV өсөхөд тасралт экспоненциалаар өснө (сургалтын эмпирик). Хэт хөнгөн гүйгчид баллон тогтворгүй. Бүтээмж = n/TPM·60·tex/1000 г/ц.</p>",
    safety: "Ээрүүл 15–20 мянган эрг/мин — ажиллаж буй ээрүүлд гар бүү хүргэ, тасарсан утсыг залгахдаа зааврын дагуу; булны хавчих цэг (nip) — урт үс, сул хувцас; гүйгч солих багажаар, хөөсөнцрийн тоос (хөвөн) — амьсгал хамгаалал.",
    steps: ["Ширхэг, ровниц, татлагаар утасны нарийнг тогтооно", "Мушгианы коэффициентыг сонгож TPM, θ-г тооцно", "Ээрүүлийн хурд, бөгж, гүйгчийг тохируулж ээрнэ", "ISO 2062-оор 10 дээжийн бат бөхийг хэмжинэ", "Мушгианы шүүрдэлтээр оновчтой αe-г олно", "Тасралт, бүтээмжийн тэнцвэрийг дүгнэнэ"],
    params: [
      { k: "fib", n: "Ширхэг", opts: Object.keys(FY).map((k) => [k, FY[k].n]), v: "cot" },
      { k: "rov", n: "Ровницын нарийн", u: "tex", min: 300, max: 1000, step: 10, v: 600 },
      { k: "dr", n: "Нийт татлага E", min: 10, max: 60, step: 0.5, v: 30 },
      { k: "ae", n: "Мушгианы коэффициент αe", min: 2.4, max: 6, step: 0.05, v: 3.8 },
      { k: "rpm", n: "Ээрүүлийн хурд", u: "эрг/мин", min: 8000, max: 22000, step: 500, v: 16000 },
      { k: "ring", n: "Бөгжний диаметр", u: "мм", min: 36, max: 54, step: 2, v: 42 },
      { k: "trav", n: "Гүйгчийн жин", u: "мг", min: 15, max: 90, step: 5, v: 40 },
    ],
    actions: [{ k: "spin", n: "Ээрэх", pri: true, icon: "play" }, { k: "test", n: "Бат бөхийн сорил (10 дээж)", icon: "zap" }, { k: "sweep", n: "Мушгианы шүүрдэлт", icon: "board" }, { k: "new", n: "Шинэ ровниц", icon: "shuffle" }],
    chart: { x: "Мушгианы коэффициент αe", y: "Бат бөх, cN/tex", type: "both", series: [{ n: "Онол (Hearle)", c: "#94a3b8" }, { n: "Хэмжсэн (ISO 2062)", c: "#2563eb" }], xr: [2.4, 6] },
    cols: ["Ne / tex", "αe / TPM", "θ, °", "CV, %", "Бат бөх, cN/tex", "CV_F, %", "Суналт, %", "T/F", "Тасралт /1000ц", "г/ээрүүл·ц"],
    view: { pos: [0.4, 5.6, 15.0], target: [0, 3.2, 0] },
    reset() { seed = newSeed(); spun = 0; spinT = 0; test = null; nTest = 0; X.plotClear(); X.clearRows(); X.result(null); theory(); dirty = true; },
    onParam(k) { theory(); if (k === "rov" || k === "dr" || k === "fib") { X.step(0); spun = 0; } if (k === "ae") X.step(1); if (k === "rpm" || k === "ring" || k === "trav") X.step(2); dirty = true; },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (k === "spin") { spinT = 4; X.step(2); }
      else if (k === "test") { if (!spun && spinT <= 0) { X.note("Эхлээд утсаа ээрнэ («Ээрэх»)", true); return; } nTest++; test = { sp: specs(+P.ae), i: 0, t: 0, cur: 0 }; X.step(3); }
      else if (k === "sweep") {
        const res = []; for (let a = 3.0; a <= 5.21; a += 0.4) { nTest++; res.push([a, record(a, specs(a))]); } X.step(4);
        const best = res.reduce((p, q) => (q[1].m > p[1].m ? q : p)), o = optAe(), c0 = calc(o);
        X.result(`<b>Мушгианы шүүрдэлт:</b> хэмжсэн хамгийн их бат бөх αe = ${nf(best[0], 1)}-д ${nf(best[1].m / best[1].c0.tex, 2)} cN/tex; Hearle-ийн загварын оновчтой αe = <b>${nf(o, 2)}</b> (θ = ${nf(c0.th, 1)}°). Сүлжмэлийн утсанд (зөөлөн) оновчоос 10–20 % бага, нэхмэлийн гол утсанд оновчтой орчим мушгиа сонгоно; мушгиа ихсэх тусам бүтээмж ${nf(calc(3.4).prod, 1)} → ${nf(calc(4.6).prod, 1)} г/ц болж буурна.`);
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const c0 = calc(), run = spinT > 0;
      if (run) { spinT = Math.max(0, spinT - dt); spun = Math.min(1, spun + dt / 4); if (spinT === 0) { X.step(2); X.note(`Ээрэв: ${nf(c0.tex, 1)} tex, ${nf(c0.tpm, 0)} эрг/м, тасралт ≈ ${nf(c0.ed, 0)}/1000 ээрүүл·ц`); } }
      const w = run ? 1 : 0; ang += dt * w * 9;
      rolls.forEach((m, i) => { m.rotation.z = -ang * (i < 2 ? 0.3 : i < 4 ? 0.45 : 1) * (i % 2 ? -1 : 1); });
      const ry = RY0 + (run ? 0.45 * (0.5 - 0.5 * Math.cos(ang * 0.35)) + spun * 0.5 : spun * 0.5); ring.position.y = ry; rail.position.y = ry - 0.08;
      trv.position.set(SX + 0.5 * Math.cos(ang * 3), ry + 0.04, 0.5 * Math.sin(ang * 3)); trv.rotation.y = -ang * 3;
      cop.scale.set(0.35 + 0.65 * spun, Math.max(0.05, spun), 0.35 + 0.65 * spun);
      const A = bl.a, top = 4.3, bh = top - ry, bR = run ? 0.42 : 0.04;
      for (let q = 0; q <= 32; q++) { const s = q / 32, r = bR * Math.sin(Math.PI * s) * (s < 0.98 ? 1 : 0) + (s > 0.9 ? 0.5 * (s - 0.9) / 0.1 : 0), a = ang * 3 - s * 0.6; A[q * 3] = SX + r * Math.cos(a); A[q * 3 + 1] = top - s * bh; A[q * 3 + 2] = r * Math.sin(a); } bl.upd();
      if (test) {
        test.t += dt; const L0 = 4.49, e = test.sp[test.i], u = clamp(test.t / 0.45, 0, 1), ext = e[1] / 100 * u * 0.9;
        test.cur = e[0] * Math.pow(u, 1.15); loC.position.set(0, L0 - 3.6 - ext * 3, -0.1);
        seg6(spec.a, 0, 4.49, -0.1, 0, u < 1 ? loC.position.y + 0.22 : loC.position.y + 1.2, -0.1); spec.upd();
        if (u >= 1) { test.i++; test.t = 0; if (test.i >= 10) { const r = record(+P.ae, test.sp); X.result(`<b>ISO 2062:</b> 10 дээж — тасрах хүч ${nf(r.m, 0)} cN (CV ${nf(r.cvF, 1)} %), бат бөх <b>${nf(r.m / r.c0.tex, 2)} cN/tex</b> (RKM ≈ ${nf(r.m / r.c0.tex, 1)} км), суналт ${nf(r.e, 1)} %. ${+P.ae < optAe() - 0.3 ? "Мушгиа оновчоос бага — ширхэгийн гулсалт давамгайлж байна." : +P.ae > optAe() + 0.3 ? "Мушгиа оновчоос их — ширхэгийн ташуу байрлал бат бөхийг бууруулж, бүтээмжийг ч бууруулна." : "Мушгиа оновчтой мужид."} Ээрэх таталт/бат бөх = ${nf(r.c0.ratio * 100, 0)} %, тасралт ≈ ${nf(r.c0.ed, 0)}/1000 ээрүүл·ц.`); test = null; X.step(5); } }
      } else { loC.position.set(0, 0.89, -0.1); seg6(spec.a, 0, 4.49, -0.1, 0, 1.11, -0.1); spec.upd(); }
      if ((dirty || test) && g10(dt)) { dirty = false; draw(); }
    },
    read() { const c0 = calc(); return [["Утас", `${nf(c0.tex, 1)} tex / Ne ${nf(c0.Ne, 1)}`], ["TPM", nf(c0.tpm, 0)], ["Бат бөх (тооцоо)", nf(c0.ten, 2), "cN/tex"], ["Гүйгчийн хурд", nf(c0.vt, 1), "м/с"], ["Тасралт", nf(c0.ed, 0), "/1000 ээрүүл·ц"]]; },
    busy: () => spinT > 0 || !!test,
    snap: () => ({ seed, spun, nt: nTest }),
    load(s) { if (!s) return; seed = seedOf(s.seed, seed); spun = num(s.spun, 0, 0, 1); nTest = clamp(s.nt | 0, 0, 1e6); theory(); dirty = true; },
    dispose() { B.free(); },
  };
  return I;
};

/* ---------- нэхмэлийн бүтцийн шинжилгээ (weave, loom хуваалцана) ---------- */
// Brierley: F = E/I (давталт дахь утас / нүүр солилт), K_max = 16.2·F^m — Peirce-ийн дугуй утасны даалимбын хязгаарт тохируулсан (сургалтын)
const BEXP = { plain: 0.39, bask: 0.45, tw21: 0.39, tw22: 0.39, tw31: 0.39, sat5: 0.42, sat8: 0.42 };
function wanal(m, wk) {
  const R = m.length, C = m[0].length, runs = (get, n) => { let ch = 0, best = 1, run = 0; for (let j = 0; j < 2 * n; j++) { const a = get(j % n), b = get((j + 1) % n); if (j < n && a !== b) ch++; run = a === b ? run + 1 : 0; best = Math.max(best, run + 1); } return [ch, Math.min(best, n)]; };
  let Iw = 0, If = 0, fl = 0; const badW = [], badF = [];
  for (let i = 0; i < C; i++) { const [ch, b] = runs((j) => m[j][i], R); Iw += ch; fl = Math.max(fl, b); if (!ch) badW.push(i + 1); }
  for (let j = 0; j < R; j++) { const [ch, b] = runs((i) => m[j][i], C); If += ch; fl = Math.max(fl, b); if (!ch) badF.push(j + 1); }
  const keys = [], draft = []; for (let i = 0; i < C; i++) { const k = m.map((r) => r[i]).join(""); let s = keys.indexOf(k); if (s < 0) { keys.push(k); s = keys.length - 1; } draft.push(s); }
  const lift = m.map((r, j) => keys.map((k) => +k[j] || 0));
  const Fw = Iw ? R / (Iw / C) : R, Ff = If ? C / (If / R) : C, F = (Fw + Ff) / 2, ex = own(BEXP, wk) ? BEXP[wk] : 0.42;
  return { R, C, Iw: Iw / C, If: If / R, fl, badW, badF, ok: !badW.length && !badF.length, shafts: keys.length, draft, lift, F, Kmax: 16.2 * Math.pow(F, ex) };
}
// даавууны үзүүлэлт: n1/n2 — гол/хөндлөн утас/см, T1/T2 — tex, rho — г/см³
function fabric(an, n1, n2, T1, T2, rho) {
  const d1 = 0.0357 * Math.sqrt(T1 / (0.6 * rho)), d2 = 0.0357 * Math.sqrt(T2 / (0.6 * rho)), K1 = n1 * Math.sqrt(T1) / 10, K2 = n2 * Math.sqrt(T2) / 10, Kc = K1 + K2 - K1 * K2 / 28;
  const D = 0.5 * (d1 + d2), h1 = D * T2 / (T1 + T2), h2 = D - h1, p1 = 10 / n1, p2 = 10 / n2;
  const c1 = Math.min(30, 100 * (4 / 3) * (h1 / p2) ** 2 * (an.Iw / an.R)), c2 = Math.min(30, 100 * (4 / 3) * (h2 / p1) ** 2 * (an.If / an.C));
  const gsm = 0.1 * (n1 * T1 * (1 + c1 / 100) + n2 * T2 * (1 + c2 / 100)), f1 = Math.min(1, d1 * n1 / 10), f2 = Math.min(1, d2 * n2 / 10);
  return { d1, d2, K1, K2, Kc, c1, c2, gsm, open: (1 - f1) * (1 - f2) * 100, tau: (K1 + K2) / (2 * an.Kmax) };
}

/* ======================= weave — нэхмэлийн бүтцийн зохиомж: цэгэн цаас, утас оруулах, өргөлтийн төлөвлөгөө, бүрхэлт ======================= */
M.weave = (X) => {
  const P = X.p, B = bag(), g10 = gate(8), NM = 8, CS = 0.42;
  const FD = { cot: ["Хөвөн", 1.52], pes: ["Полиэстер", 1.38], wool: ["Ноос", 1.31] };
  let m = wvOf("plain"), wk = "plain", edited = false, dirty = true, build = true, an = null, fb = null, nAn = 0;
  const ptr = ptrTrack(X), rho = () => FD[pickK(FD, P.fd, "cot")][1];
  const recalc = () => { an = wanal(m, edited ? "" : wk); fb = fabric(an, +P.n1, +P.n2, +P.t1, +P.t2, rho()); };

  /* ---- 3D: цэгэн цаасны самбар (InstancedMesh), 3D нэхмэлийн загвар (хоолойнууд), утас оруулах/өргөлтийн дэлгэц ---- */
  X.add(X.rbox(16, 0.06, 5.2, 0.03, "#e2e8f0", { r: 0.8 }), 0, 0, 0.2);
  const pb = new T.Group(); X.add(pb, -4.6, 0.6, 0.4); pb.rotation.x = -0.35;
  pb.add(at(X.rbox(NM * CS + 0.5, NM * CS + 0.5, 0.1, 0.04, "#334155", { r: 0.7 }), 0, -0.25, -0.08));
  const leg = X.box(0.2, 0.9, 0.2, "#475569"); X.add(leg, -4.6, 0, 0.0);
  const cells = imesh(X, B(new T.BoxGeometry(CS * 0.9, CS * 0.9, 0.05)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })), NM * NM, pb);
  const cUp = X.col("#1e3a8a"), cDn = X.col("#f8fafc"), cBad = X.col("#ef4444");
  X.tag(cells, "Цэгэн цаас: дарж гол утсыг дээр (хар) / доор (цагаан) болгоно", () => { const h = ptr.hit(cells); if (h && h.instanceId != null) toggle(h.instanceId); });
  const fab = new T.Group(); X.add(fab, 2.4, 1.5, 0.6); fab.rotation.x = -1.0;
  const mW = B(mtl(X, "#2563eb", { r: 0.75 })), mF = B(mtl(X, "#f5efe0", { r: 0.85 }));
  X.tag(fab, "3D нэхмэлийн загвар (давталт ×2): хөх — гол утас, цагаан — хөндлөн утас");
  const { g: sg, scr } = stand(X, 5.4, 2.9, 0.3, { px: 1024 }); X.add(sg, -0.6, 0.06, -2.0);

  function cellsUpd() {
    const R = m.length, C = m[0].length;
    for (let k = 0; k < NM * NM; k++) { const i = k % NM, j = (k / NM) | 0; if (i >= C || j >= R) { hide(cells, k); continue; }
      put(cells, k, (i - (C - 1) / 2) * CS, (j - (R - 1) / 2) * CS, 0); cells.setColorAt(k, an && (an.badW.includes(i + 1) || an.badF.includes(j + 1)) ? cBad : m[j][i] ? cUp : cDn); }
    cells.instanceMatrix.needsUpdate = true; if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
  }
  function fabBuild() {
    wipe(fab, [mW, mF]); const R = m.length, C = m[0].length, Ne = 2 * C, Np = 2 * R, s = Math.min(0.3, 4.2 / Math.max(Ne, Np)), a = s * 0.3, t1 = +P.t1, t2 = +P.t2, tm = Math.max(t1, t2);
    const rw = s * 0.34 * Math.sqrt(t1 / tm), rf = s * 0.34 * Math.sqrt(t2 / tm), x0 = -(Ne - 1) / 2 * s, y0 = -(Np - 1) / 2 * s;
    for (let i = 0; i < Ne; i++) { const pts = [new T.Vector3(x0 + i * s, y0 - s, 0)]; for (let j = 0; j < Np; j++) pts.push(new T.Vector3(x0 + i * s, y0 + j * s, m[j % R][i % C] ? a : -a)); pts.push(new T.Vector3(x0 + i * s, y0 + Np * s, 0));
      fab.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), Np * 5, rw, 6, false), mW)); }
    for (let j = 0; j < Np; j++) { const pts = [new T.Vector3(x0 - s, y0 + j * s, 0)]; for (let i = 0; i < Ne; i++) pts.push(new T.Vector3(x0 + i * s, y0 + j * s, m[j % R][i % C] ? -a : a)); pts.push(new T.Vector3(x0 + Ne * s, y0 + j * s, 0));
      fab.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), Ne * 5, rf, 6, false), mF)); }
  }
  function draw() {
    const R = m.length, C = m[0].length, a = an, f = fb;
    scr.set((c, W, H) => {
      txt(c, `${edited ? "Засварласан бүтэц" : WV[wk][0]} — давталт ${C} × ${R}`, 18, 26, { f: F(22), c: "#e2e8f0", mw: W * 0.6 });
      const cs = Math.min(26, 220 / Math.max(R, C, a.shafts)), gx = 18, gy = 70 + a.shafts * cs + 16, lx = gx + C * cs + 30;
      txt(c, "Утас оруулах (draft)", gx, 58, { f: F(16, 600), c: "#94a3b8" });
      for (let s = 0; s < a.shafts; s++) for (let i = 0; i < C; i++) { c.strokeStyle = "#334155"; c.strokeRect(gx + i * cs, 70 + (a.shafts - 1 - s) * cs, cs, cs); if (a.draft[i] === s) { c.fillStyle = "#38bdf8"; c.fillRect(gx + i * cs + 3, 70 + (a.shafts - 1 - s) * cs + 3, cs - 6, cs - 6); } }
      for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { c.fillStyle = m[j][i] ? "#e2e8f0" : "#1e293b"; c.fillRect(gx + i * cs, gy + (R - 1 - j) * cs, cs - 1, cs - 1); }
      txt(c, "Өргөлт (peg plan)", lx, gy - 12, { f: F(16, 600), c: "#94a3b8" });
      for (let j = 0; j < R; j++) for (let s = 0; s < a.shafts; s++) { c.strokeStyle = "#334155"; c.strokeRect(lx + s * cs, gy + (R - 1 - j) * cs, cs, cs); if (a.lift[j][s]) { c.fillStyle = "#f59e0b"; c.beginPath(); c.arc(lx + (s + 0.5) * cs, gy + (R - 0.5 - j) * cs, cs * 0.3, 0, TAU); c.fill(); } }
      const x2 = W * 0.56, tw = W - x2 - 18;
      kv(c, [["Хүрээ (shaft)", `${a.shafts}${a.shafts > 16 ? " — добби хүрэлцэхгүй" : ""}`], ["Нүүр солилт гол/хөнд.", `${nf(a.Iw, 2)} / ${nf(a.If, 2)}`], ["Хамгийн урт хөвөлт", `${a.fl} утас`, a.fl > 5 ? "#fbbf24" : null], ["Brierley F / K_max", `${nf(a.F, 2)} / ${nf(a.Kmax, 1)}`],
        ["K₁ / K₂ / K_c", `${nf(f.K1, 1)} / ${nf(f.K2, 1)} / ${nf(f.Kc, 1)}`], ["Атираа гол / хөнд.", `${nf(f.c1, 1)} / ${nf(f.c2, 1)} %`], ["Нүхжилт (харагдах)", nf(f.open, 1) + " %"], ["Гадаргын нягт", nf(f.gsm, 0) + " г/м²"],
        ["Нягтралын зэрэг τ", nf(f.tau, 2), f.tau > 1 ? "#f87171" : f.tau > 0.85 ? "#fbbf24" : "#4ade80"], ["Төлөв", a.ok ? (f.tau > 1 ? "хэт нягт (jammed)" : f.tau < 0.5 ? "сул — гулсалт" : "нэхэх боломжтой") : "сул утас бий!", a.ok && f.tau <= 1 ? "#4ade80" : "#f87171"]], x2, 64, tw, 34);
    });
  }
  function toggle(k) { const R = m.length, C = m[0].length, i = k % NM, j = (k / NM) | 0; if (i >= C || j >= R) return; m[j][i] ^= 1; edited = true; recalc(); build = true; dirty = true; X.step(1); }
  function setW(k) { wk = pickK(WV, k, "plain"); m = wvOf(wk); edited = false; recalc(); build = true; dirty = true; }
  function sweep() {
    const pl = wanal(wvOf("plain"), "plain"), s1 = [], s2 = []; let lim = 0, limP = 0;
    for (let n2 = 10; n2 <= 70; n2 += 2) { const t = fabric(an, +P.n1, n2, +P.t1, +P.t2, rho()).tau, tp = fabric(pl, +P.n1, n2, +P.t1, +P.t2, rho()).tau; s1.push([n2, +t.toFixed(3)]); s2.push([n2, +tp.toFixed(3)]); if (t <= 1) lim = n2; if (tp <= 1) limP = n2; }
    X.plotSet(0, s1); X.plotSet(1, s2); return [lim, limP];
  }
  const I = {
    title: "Нэхмэлийн бүтцийн зохиомж: цэгэн цаас, утас оруулах ба өргөлтийн төлөвлөгөө, бүрхэлтийн коэффициент, нягтралын хязгаар",
    goal: "Цэгэн цаасан дээр <b>нэхмэлийн бүтэц</b> зохиож (даалимба, диагональ, атлас, сагсан эсвэл өөрийн), түүнээс <b>утас оруулах зураг</b> (хүрээний тоо), <b>өргөлтийн төлөвлөгөө</b>, хөвөлтийн урт ба <b>Brierley-ийн бүтцийн коэффициент</b>-ийг гаргах; утасны нарийн ба нягтаас <b>Peirce-ийн бүрхэлтийн коэффициент</b>, атираа, г/м²-ийг тооцож, тухайн бүтцээр <b>хамгийн их нягт</b> хүртэл нэхэх боломжтой эсэхийг тогтоох.",
    kit: ["Цэгэн цаас (8×8 давталт), CAD нэхмэлийн программ", "Даавууны шинжилгээний томруулдаг шил (нягт тоолох, ISO 7211-2)", "Утасны нарийн (tex), ширхэгийн нягт ρ", "Добби/жаккард машины хүрээний хязгаар"],
    theory: "<p><b>Бүтэц:</b> 1 — гол утас дээгүүр. Хүрээний тоо = давталт дахь ялгаатай гол утасны хээ; <b>өргөлтийн төлөвлөгөө</b> — пик бүрт өргөгдөх хүрээ. Хөвөлт урт бол даавуу зөөлөн, гялалзсан ч элэгдэл, утас татагдахад сул.</p>" +
      "<p><b>Brierley:</b> F = E/I (E — давталт дахь утас, I — нэг утасны нүүр солилт); хамгийн их нягт ∝ F<sup>m</sup> (m ≈ 0.39 диагональ, 0.42 атлас, 0.45 сагсан). Энд K<sub>max</sub> = 16.2·F<sup>m</sup> — Peirce-ийн дугуй утасны нягтарсан даалимбад тохируулсан сургалтын хязгаар; τ = (K₁ + K₂)/(2K<sub>max</sub>) &gt; 1 бол нэхэх боломжгүй (зэгсний зураас, тасралт).</p>" +
      "<p><b>Бүрхэлт</b> (tex систем): K = n·√T/10 (n — утас/см), бүтэн бүрхэлт 28; K<sub>c</sub> = K₁ + K₂ − K₁K₂/28. Утасны диаметр d = 0.0357·√(T/0.6ρ) мм. <b>Атираа</b> (Peirce, хавтгайрал 0.5): c ≈ (4/3)(h/p)²·(I/E), h₁ + h₂ = D. <b>Гадаргын нягт</b> = 0.1·[n₁T₁(1 + c₁) + n₂T₂(1 + c₂)] г/м² (ISO 3801-ээр хэмжиж шалгана).</p>",
    safety: "Бодит даавууны нягт тоолоход томруулагч шил, хурц зүү (утас салгагч) болгоомжтой; добби/жаккардын программыг машинд ачаалахын өмнө хүрээний тоо, өргөлтийн хязгаарыг шалгана — хэт нягт бүтэц зэгс, хүрээг гэмтээнэ.",
    steps: ["Суурь бүтцийг сонгоно (эсвэл цэгэн цаасан дээр зурна)", "Цэгэн цаасан дээр нүд дарж бүтцийг өөрчилнө", "Утас оруулах ба өргөлтийн төлөвлөгөөг уншина", "Утасны нарийн, нягтаар бүрхэлт, атираа, г/м²-ийг тооцно", "Нягтралын шүүрдэлтээр хамгийн их нягтыг олно", "Бүтцийн хэрэглээг дүгнэнэ"],
    params: [
      { k: "wv", n: "Суурь бүтэц", opts: Object.keys(WV).map((k) => [k, WV[k][0]]), v: "plain" },
      { k: "fd", n: "Ширхэг", opts: Object.keys(FD).map((k) => [k, FD[k][0]]), v: "cot" },
      { k: "t1", n: "Гол утас", u: "tex", min: 8, max: 100, step: 1, v: 20 }, { k: "t2", n: "Хөндлөн утас", u: "tex", min: 8, max: 100, step: 1, v: 20 },
      { k: "n1", n: "Гол утасны нягт", u: "утас/см", min: 10, max: 70, step: 1, v: 36 }, { k: "n2", n: "Хөндлөн утасны нягт", u: "утас/см", min: 10, max: 70, step: 1, v: 30 },
      { k: "ci", n: "Нүд: гол утас №", min: 1, max: 8, step: 1, v: 1 }, { k: "cj", n: "Нүд: пик №", min: 1, max: 8, step: 1, v: 1 },
    ],
    actions: [{ k: "an", n: "Бүтцийг шинжлэх", pri: true, icon: "check" }, { k: "tog", n: "Сонгосон нүдийг солих", icon: "tag" }, { k: "sw", n: "Нягтралын шүүрдэлт", icon: "board" }, { k: "rnd", n: "Нүүрийг солих (урвуу)", icon: "shuffle" }],
    chart: { x: "Хөндлөн утасны нягт, утас/см", y: "Нягтралын зэрэг τ", type: "line", series: [{ n: "Энэ бүтэц", c: "#2563eb" }, { n: "Даалимба (харьцуулах)", c: "#94a3b8" }], lines: [{ y: 1, n: "Brierley хязгаар", c: "#dc2626" }] },
    cols: ["Бүтэц", "Давталт", "Хүрээ", "F", "Хөвөлт", "K₁ / K₂", "K_c", "c₁ / c₂, %", "г/м²", "τ", "Дүгнэлт"],
    view: { pos: [-0.8, 6.0, 12.8], target: [-0.8, 1.6, 0] },
    reset() { setW(P.wv); nAn = 0; X.plotClear(); X.clearRows(); X.result(null); },
    onParam(k) { if (k === "wv") { setW(P.wv); X.step(0); } else if (k === "ci" || k === "cj") { /* сонголт л */ } else { recalc(); X.step(3); if (k === "t1" || k === "t2") build = true; } dirty = true; },
    onAction(k) {
      if (k === "tog") { const C = m[0].length, R = m.length, i = clamp(+P.ci - 1, 0, NM - 1), j = clamp(+P.cj - 1, 0, NM - 1); if (i >= C || j >= R) { X.note(`Давталт ${C} × ${R} — нүд гадна байна`, true); return; } toggle(j * NM + i); return; }
      if (k === "rnd") { for (const r of m) for (let i = 0; i < r.length; i++) r[i] ^= 1; edited = true; recalc(); build = true; dirty = true; X.step(1); return; }
      if (k === "sw") { const [l, lp] = sweep(); X.step(4); X.result(`<b>Нягтралын шүүрдэлт</b> (гол утас ${+P.n1}/см, ${+P.t1}/${+P.t2} tex): энэ бүтцээр хөндлөн утсыг <b>${l || "&lt; 10"} утас/см</b> хүртэл, даалимбаар ${lp || "&lt; 10"} утас/см хүртэл нягтруулж болно. F = ${nf(an.F, 2)} их (хөвөлт урт) тусам утас бие биедээ ойртож, нягт, хүнд даавуу нэхэх боломжтой — гэхдээ бат бөх, элэгдэлд тэсвэр буурна.`); dirty = true; return; }
      if (k === "an") {
        recalc(); nAn++; const a = an, f = fb, nm = edited ? "Өөрийн" : WV[wk][0];
        const v = !a.ok ? `сул утас: гол ${a.badW.join(",") || "—"}, пик ${a.badF.join(",") || "—"}` : f.tau > 1 ? "хэт нягт" : f.tau < 0.5 ? "сул" : a.shafts > 16 ? "жаккард шаардана" : "тохиромжтой";
        X.row([nm, `${a.C}×${a.R}`, a.shafts, nf(a.F, 2), a.fl, `${nf(f.K1, 1)} / ${nf(f.K2, 1)}`, nf(f.Kc, 1), `${nf(f.c1, 1)} / ${nf(f.c2, 1)}`, nf(f.gsm, 0), nf(f.tau, 2), v]); X.step(2); X.step(3); X.step(5);
        X.result(!a.ok ? `<b>Бүтэц буруу:</b> ${v} — тэр утас нэг ч удаа нүүрээ солихгүй тул даавуунаас салангид хөвнө. Цэгэн цаасан дээр улаан мөр/баганыг засна.` : `<b>${nm}:</b> ${a.shafts} хүрээ, хамгийн урт хөвөлт ${a.fl}, F = ${nf(a.F, 2)}, K<sub>c</sub> = ${nf(f.Kc, 1)} (бүрхэлт ${nf(100 - f.open, 0)} %), атираа ${nf(f.c1, 1)}/${nf(f.c2, 1)} %, <b>${nf(f.gsm, 0)} г/м²</b>, τ = ${nf(f.tau, 2)} → ${f.tau > 1 ? "энэ нягтаар нэхэх боломжгүй: хөндлөн утасны нягтыг бууруул эсвэл хөвөлт урттай бүтэц сонго" : f.tau > 0.85 ? "нягт даавуу (поплин, габардин маягийн) — зэгс, тасралтад анхаар" : f.tau < 0.5 ? "сул даавуу — оёдлын гулсалт, хэлбэр алдагдал" : "тэнцвэртэй нягт"}.`);
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (build) { build = false; if (!an) recalc(); cellsUpd(); fabBuild(); }
      fab.rotation.z = Math.sin(performance.now() * 0.0003) * 0.15;
      if (dirty && g10(dt)) { dirty = false; cellsUpd(); draw(); }
    },
    read() { const a = an, f = fb; return a ? [["Давталт", `${a.C} × ${a.R}`], ["Хүрээ", String(a.shafts)], ["K_c", nf(f.Kc, 1)], ["Гадаргын нягт", nf(f.gsm, 0), "г/м²"], ["τ", nf(f.tau, 2)]] : []; },
    busy: () => false,
    snap: () => ({ wk, ed: edited, R: m.length, C: m[0].length, b: m.map((r) => r.join("")).join("") }),
    load(s) {
      if (!s) return; const R = clamp(s.R | 0, 2, NM), C = clamp(s.C | 0, 2, NM), b = typeof s.b === "string" ? s.b : "";
      const nk = pickK(WV, s.wk, wk), cur = m.map((r) => r.join("")).join("");
      if (b.length === R * C && /^[01]+$/.test(b) && (b !== cur || R !== m.length)) { m = Array.from({ length: R }, (_, j) => Array.from({ length: C }, (_, i) => +b[j * C + i])); build = true; }
      wk = nk; edited = !!s.ed; recalc(); dirty = true;
    },
    dispose() { ptr.off(); wipe(fab, [mW, mF]); B.free(); },
  };
  return I;
};

/* ======================= loom — нэхэх технологи: дэлгэц, хөндлөн утас оруулах, нягтрал, ээлжийн үр ашиг ======================= */
M.loom = (X) => {
  const P = X.p, B = bag(), g10 = gate(8), NE = 36, LB = 600, TEX = 20, NEND = 40;
  // rpm — эргэлтийн дээд хязгаар, ins — оруулалтын хурдны хязгаар м/мин, h — зэгсний өмнөх дэлгэцэнд шаардах өндөр мм,
  // wb — хөндлөн утасны тасралт /10⁵ пик, rep — хөндлөн тасралтыг засах хугацаа мин (сургалтын утга)
  const SYS = {
    shut: { n: "Хөлөг (shuttle)", rpm: 220, ins: 420, h: 40, wb: 4, rep: 2.5 }, proj: { n: "Сум (projectile)", rpm: 420, ins: 1100, h: 16, wb: 3, rep: 2.0 },
    rap: { n: "Рапир (уян тууз)", rpm: 650, ins: 1500, h: 26, wb: 3, rep: 1.5 }, air: { n: "Агаарын тийрэлт", rpm: 1100, ins: 2400, h: 12, wb: 6, rep: 1.0 }, wat: { n: "Усны тийрэлт (синтетик)", rpm: 1000, ins: 2200, h: 12, wb: 5, rep: 1.0 },
  };
  const QY = { good: ["Сайн цардсан", 340, 0.7], avg: ["Дунд", 320, 1.0], poor: ["Үсэрхэг, сул цардсан", 290, 1.8] };
  const LW = ["plain", "tw22", "tw31", "sat5"];
  const sy = () => SYS[pickK(SYS, P.sys, "rap")], qy = () => QY[pickK(QY, P.q, "avg")], wk = () => (LW.includes(P.wv) ? P.wv : "plain");
  function calc() {
    const s = sy(), q = qy(), w = +P.w, lim = Math.min(s.rpm, s.ins * 100 / w), rpm = Math.min(+P.rpm, lim * 1.05), ins = rpm * w / 100;
    const lf = +P.lf, h = +P.h / 2, eps = (Math.hypot(lf, h) + Math.hypot(LB, h) - lf - LB) / (lf + LB), open = 0.55 * +P.h;
    const an = wanal(wvOf(wk()), wk()), fb = fabric(an, NEND, +P.ppcm, TEX, TEX, 1.52), dTb = +P.T0 * Math.max(0, fb.tau - 0.85) / 0.15;
    const Tp = +P.T0 + dTb + 8000 * eps, r = Tp / q[1], N = NEND * w;
    const bw = 3 * q[2] * Math.exp(8 * (r - 0.3)) * N / 7600, pen = open < s.h ? 1 + 4 * (s.h / open - 1) : 1, bf = s.wb * (1 + 3 * Math.max(0, +P.rpm / lim - 0.85)) * pen;
    const sh = (bw + bf) * rpm * 60 / 1e5, tr = (bw * 3.5 + bf * s.rep) / Math.max(1e-9, bw + bf) / 60, lam = +P.nl * sh, mu = 1 / tr, rho = lam / mu;
    const Wq = rho < 0.97 ? lam / (mu * (mu - lam)) : 5, eta = 1 / (1 + sh * (tr + Wq)), mh = rpm * 60 * eta / (+P.ppcm * 100);
    return { s, lim, rpm, ins, eps, open, an, fb, Tp, r, bw, bf, sh, tr, rho, Wq, eta, mh, N };
  }
  let seed = 1, phi = 0, pick = 0, sim = null, dirty = true, lastC = null, roll = 0;

  /* ---- 3D: гол утасны зөөгүүр, арын тулгуур, хүрээнүүд, зэгс ба батан, нэхмэлийн ирмэг, хөндлөн утас оруулагч ---- */
  [-3.9, 3.9].forEach((x) => X.add(X.rbox(0.35, 4.2, 6.4, 0.05, "#334155", { m: 0.4 }), x, 0, -1.2));
  const beam = rod(X, 0.6, 7.2, "#e7dcc6", "x", { m: 0, r: 0.9 }); beam.position.set(0, 1.7, -4.0); X.g.add(beam); X.tag(beam, "Гол утасны зөөгүүр (warp beam)");
  [-3.6, 3.6].forEach((x) => { const d = rod(X, 0.75, 0.06, "#64748b", "x"); d.position.set(x, 1.7, -4.0); X.g.add(d); });
  const br = rod(X, 0.12, 7.2, "#cbd5e1", "x"); br.position.set(0, 3.2, -3.4); X.g.add(br); X.tag(br, "Арын тулгуур (back rest) — гол утасны таталт");
  const frames = [], FZ0 = -1.75, NF = 5;
  for (let k = 0; k < NF; k++) { const g = new T.Group(); g.position.set(0, 3.2, FZ0 + k * 0.2); X.g.add(g); [1.3, -1.3].forEach((y) => g.add(at(X.box(7.2, 0.1, 0.06, "#78350f", { r: 0.7 }), 0, y - 0.05, 0))); [-3.55, 3.55].forEach((x) => g.add(at(X.box(0.08, 2.6, 0.06, "#78350f"), x, -1.3, 0)));
    const hf = X.box(7.0, 2.4, 0.01, X.mat("#94a3b8", { m: 0.8, op: 0.25 })); hf.position.y = -1.2; g.add(hf); frames.push(g); X.tag(g, `Хүрээ ${k + 1} (гурвалж, heald frame)`); }
  const sley = new T.Group(); X.g.add(sley); sley.add(at(X.box(7.2, 0.3, 0.4, "#475569", { m: 0.5 }), 0, -0.85, 0)); sley.add(at(X.box(7.0, 1.4, 0.03, X.mat("#cbd5e1", { m: 0.9, op: 0.45 })), 0, -0.6, 0));
  X.tag(sley, "Зэгс ба батан — хөндлөн утсыг нэхмэлийн ирмэг рүү шахна");
  const FELL = 0.8, BRZ = 2.0, Y0 = 3.2;
  const fabP = cplane(X, B, 7.0, BRZ - FELL, 512, 128); fabP.mesh.rotation.x = -Math.PI / 2; X.add(fabP.mesh, 0, Y0, (FELL + BRZ) / 2); fabP.tex.wrapS = fabP.tex.wrapT = T.RepeatWrapping;
  const brb = rod(X, 0.14, 7.2, "#cbd5e1", "x"); brb.position.set(0, Y0 - 0.14, BRZ); X.g.add(brb);
  const cr = rod(X, 0.45, 7.0, "#93c5fd", "x", { m: 0, r: 0.85 }); cr.position.set(0, 1.3, 1.8); X.g.add(cr); X.tag(cr, "Нэхмэлийн ороомог (cloth roll)");
  const wl = pline(X, NE * 4, "#f5efe0", { seg: true });
  const lt = X.sphere(0.16, B(mtl(X, "#22c55e", { e: "#22c55e", ei: 1.2 }))); X.add(lt, 3.9, 4.5, -1.2); X.tag(lt, "Төлөвийн гэрэл: ногоон — ажиллаж байна, улаан — зогсолт");
  const cG = X.col("#22c55e"), cR = X.col("#ef4444");
  const car = { shut: at(X.rbox(0.6, 0.14, 0.18, 0.06, "#a16207", { r: 0.4 }), 0, 0, 0), proj: at(X.box(0.22, 0.07, 0.08, "#64748b", { m: 0.9 }), 0, 0, 0), rap: at(X.box(0.35, 0.05, 0.12, "#0ea5e9", { m: 0.6 }), 0, 0, 0), rap2: at(X.box(0.35, 0.05, 0.12, "#0284c7", { m: 0.6 }), 0, 0, 0) };
  Object.values(car).forEach((o) => X.g.add(o));
  const noz = imesh(X, B(new T.CylinderGeometry(0.03, 0.03, 0.3, 6)), B(mtl(X, "#a855f7", { m: 0.6 })), 12);
  for (let i = 0; i < 12; i++) put(noz, i, -3.2 + i * 0.58, Y0 - 0.2, FELL + 0.45); noz.instanceMatrix.needsUpdate = true; X.tag(noz, "Дамжуулах цоргууд (relay nozzles)");
  const weft = pline(X, 3, "#fde68a"); const pkg = X.cyl(0.32, 0.18, 0.8, "#fde68a", { r: 0.9 }); X.add(pkg, -4.7, 1.6, 0.6); X.tag(pkg, "Хөндлөн утасны боодол, урьдчилан ороогч (accumulator)");
  const { g: sg, scr } = stand(X, 4.4, 2.7, 0.3, { px: 1024 }); X.add(sg, -6.3, 0, -2.4); sg.rotation.y = 0.5;

  function fabTex() { const c = fabP.c, m = wvOf(wk()); weaveDraw(c, 0, 0, 512, 128, m, "#dbeafe", "#f5efe0", Math.max(3, Math.round(120 / +P.ppcm))); fabP.tex.needsUpdate = true; }
  function draw() {
    const c0 = lastC || calc();
    scr.set((c, W, H) => {
      txt(c, `${c0.s.n} · ${nf(c0.rpm, 0)} эрг/мин · ${+P.w} см · ${WV[wk()][0]}`, 18, 26, { f: F(22), c: "#e2e8f0", mw: W - 36 });
      const y = kv(c, [["Оруулалтын хурд", `${nf(c0.ins, 0)} м/мин (хязгаар ${nf(c0.s.ins, 0)})`, c0.rpm > c0.lim ? "#f87171" : null], ["Дэлгэцийн суналт ε / өнцөг", `${nf(c0.eps * 100, 2)} % / ${nf(2 * Math.atan(+P.h / 2 / +P.lf) * 180 / Math.PI, 0)}°`],
        ["Зэгсний өмнөх нээлт / шаардлага", `${nf(c0.open, 0)} / ${c0.s.h} мм`, c0.open < c0.s.h ? "#f87171" : "#4ade80"], ["Оргил таталт / бат бөх", `${nf(c0.Tp, 0)} / ${qy()[1]} cN (${nf(c0.r * 100, 0)} %)`, c0.r > 0.4 ? "#f87171" : null],
        ["Тасралт гол / хөнд. (10⁵ пик)", `${nf(c0.bw, 1)} / ${nf(c0.bf, 1)}`], ["Нэхмэлчний ачаалал ρ", `${nf(c0.rho * 100, 0)} %`, c0.rho > 0.8 ? "#f87171" : null], ["Үр ашиг η / бүтээмж", `${nf(c0.eta * 100, 1)} % / ${nf(c0.mh, 2)} м/ц`]], 18, 64, W - 36, 32);
      if (sim) { const pts = sim.cum.map((p) => [p[0], p[1]]); mini(c, 18, y + 4, W - 36, H - y - 14, [{ pts: [[0, 0], [8, c0.rpm * 60 * 8 / (+P.ppcm * 100)]], c: "#475569" }, { pts, c: "#38bdf8" }], [0, 8], [0, c0.rpm * 60 * 8 / (+P.ppcm * 100) * 1.05], { xl: "ц", yl: "м" }); }
      else txt(c, "«Ээлж ажиллуулах» — 8 цагийн симуляц", 18, y + 30, { f: F(19, 600), c: "#94a3b8" });
    });
  }
  function startSim() {
    const c0 = calc(), r = rng(seed ^ 0x51a7), pw = c0.bw / (c0.bw + c0.bf);
    sim = { t: 0, run: 0, m: 0, stopUntil: 0, nw: 0, nf: 0, next: -Math.log(1 - r()) / Math.max(1e-6, c0.sh), cum: [[0, 0]], r, pw, c0 };
    X.plotClear(); X.plotSet(1, [[0, 0], [8, +(c0.rpm * 60 * 8 / (+P.ppcm * 100)).toFixed(1)]]);
  }
  function simStep(dh) {
    const s = sim, c0 = s.c0; let left = dh, guard = 0;
    while (left > 1e-9 && s.t < 8 && guard++ < 5000) {
      if (s.t < s.stopUntil) { const d = Math.min(left, s.stopUntil - s.t); s.t += d; left -= d; continue; }
      const d = Math.min(left, s.next - s.run, 8 - s.t); s.t += d; s.run += d; left -= d; s.m += c0.rpm * 60 * d / (+P.ppcm * 100);
      if (s.run >= s.next - 1e-9) { const warp = s.r() < s.pw; if (warp) s.nw++; else s.nf++; const rep = (warp ? 3.5 : c0.s.rep) / 60 * (-Math.log(1 - s.r())), wait = c0.Wq * (-Math.log(1 - s.r()));
        s.stopUntil = s.t + rep + wait; s.next = s.run - Math.log(1 - s.r()) / Math.max(1e-6, c0.sh); }
    }
    const last = s.cum[s.cum.length - 1]; if (s.t - last[0] >= 1 / 6 || s.t >= 8) { s.cum.push([+s.t.toFixed(3), +s.m.toFixed(2)]); X.plot(0, +s.t.toFixed(3), +s.m.toFixed(2)); }
  }
  function finish() {
    const s = sim, c0 = s.c0, eta = s.m / (c0.rpm * 60 * 8 / (+P.ppcm * 100)) * 100;
    X.row([c0.s.n, nf(c0.rpm, 0), +P.w, nf(c0.ins, 0), +P.ppcm, nf(c0.eps * 100, 2), nf(c0.r, 2), s.nw, s.nf, nf(eta, 1), nf(s.m, 1)]); X.step(4); X.step(5);
    X.result(`<b>8 цагийн ээлж:</b> гол утасны тасралт ${s.nw}, хөндлөн ${s.nf} → бодит үр ашиг <b>${nf(eta, 1)} %</b> (тооцоолсон ${nf(c0.eta * 100, 1)} %), нэхмэл <b>${nf(s.m, 1)} м</b> (${nf(s.m / 8, 2)} м/ц). ${c0.rpm < +P.rpm ? `Эргэлт оруулалтын хязгаараар ${nf(c0.lim, 0)} эрг/мин-д хязгаарлагдав. ` : ""}${c0.open < c0.s.h ? "Зэгсний өмнөх дэлгэц хангалтгүй — хөндлөн утас оруулахад гацна, дэлгэцийн гүнийг нэм. " : ""}${c0.r > 0.4 ? "Гол утасны оргил таталт өндөр — дэлгэцийн гүн/урд уртыг тохируулж, суурь таталтыг бууруул. " : ""}${c0.rho > 0.8 ? `Нэхмэлчинд ${+P.nl} машин хэт их (ачаалал ${nf(c0.rho * 100, 0)} %) — хүлээлт үр ашгийг идэж байна.` : ""}`);
    sim.done = true;
  }
  const I = {
    title: "Нэхэх технологи: дэлгэцийн геометр, хөндлөн утас оруулах систем, нягтрал ба ээлжийн үр ашиг",
    goal: "Нэхмэлийн машины <b>дэлгэц</b> (гүн, урд урт → гол утасны суналт, зэгсний өмнөх нээлт), <b>хөндлөн утас оруулах систем</b> (хөлөг, сум, рапир, агаар, ус) ба эргэлт, зэгсний өргөн, <b>хөндлөн утасны нягт</b>-ыг тохируулж <b>оруулалтын хурд</b>, гол/хөндлөн утасны тасралт, нэхмэлчний ачааллаас <b>ээлжийн үр ашиг</b> ба бүтээмжийг тооцох; 8 цагийн ээлжийг симуляцлан тооцоотой харьцуулах.",
    kit: ["Нэхмэлийн машин (хүрээ 2–4, зэгс, батан)", "Хөндлөн утас оруулах: хөлөг/сум/рапир/агаар/усны тийрэлт", "Гол утасны таталт хэмжигч (cN/утас), тасралтын тоолуур", "Ээлжийн тайлан (пик, зогсолт, засварын хугацаа)"],
    theory: "<p><b>Оруулалтын хурд</b> = эргэлт·зэгсний өргөн (м/мин) — системийн хязгаар (сургалтын: хөлөг ~420, сум ~1100, рапир ~1500, агаар ~2400 м/мин); эргэлт ≤ min(n<sub>max</sub>, v<sub>max</sub>/B).</p>" +
      "<p><b>Дэлгэцийн суналт:</b> ε = [√(l<sub>f</sub>² + (h/2)²) + √(l<sub>b</sub>² + (h/2)²) − l<sub>f</sub> − l<sub>b</sub>]/(l<sub>f</sub> + l<sub>b</sub>); оргил таталт T = T₀ + E·ε + T<sub>батан</sub> (E ≈ 8000 cN — 20 tex хөвөн, батангийн нэмэгдэл нягтрал τ &gt; 0.8 үед). Зэгсний өмнөх нээлт ≈ 0.55h ≥ оруулагчийн өндөр.</p>" +
      "<p><b>Тасралт</b> (сургалтын эмпирик): гол — 3·Q·e<sup>8(T/F − 0.3)</sup>·N/7600 /10⁵ пик, хөндлөн — системийн суурь × хурдны ба дэлгэцийн торгууль. Зогсолтын давтамж s = (b<sub>г</sub> + b<sub>х</sub>)·n·60/10⁵ /ц.</p>" +
      "<p><b>Үр ашиг:</b> η = 1/(1 + s·(t<sub>з</sub> + W<sub>q</sub>)); нэхмэлчний хөндлөнгийн хүлээлт M/M/1: λ = k·s, μ = 1/t<sub>з</sub>, W<sub>q</sub> = λ/(μ(μ − λ)). Бүтээмж = n·60·η/(пик/см·100) м/ц. Ээлжийг Пуассоны зогсолттойгоор симуляцлана.</p>",
    safety: "Ажиллаж буй машины батан, хүрээ, оруулагчийн замд гар бүү оруул; сум/хөлөг нисэх аюул — хамгаалалтын тор, хаалт; засварын өмнө машиныг зогсоож, тоормосыг шалга; агаарын тийрэлтийн дуу чимээ &gt; 85 дБ(A) — чихэвч.",
    steps: ["Оруулах систем, зэгсний өргөн, эргэлтийг сонгоно", "Дэлгэцийн гүн ба урд уртаар суналт, нээлтийг шалгана", "Хөндлөн утасны нягт, бүтцээр батангийн ачааллыг тооцно", "Гол утасны чанар, суурь таталтыг тохируулна", "8 цагийн ээлжийг симуляцална", "Үр ашиг, бүтээмжийг тооцоотой харьцуулж дүгнэнэ"],
    params: [
      { k: "sys", n: "Оруулах систем", opts: Object.keys(SYS).map((k) => [k, SYS[k].n]), v: "rap" },
      { k: "w", n: "Зэгсний өргөн", u: "см", min: 150, max: 360, step: 10, v: 190 },
      { k: "rpm", n: "Эргэлт", u: "эрг/мин", min: 150, max: 1200, step: 10, v: 550 },
      { k: "ppcm", n: "Хөндлөн утасны нягт", u: "пик/см", min: 12, max: 50, step: 1, v: 24 },
      { k: "wv", n: "Бүтэц", opts: LW.map((k) => [k, WV[k][0]]), v: "plain" },
      { k: "h", n: "Дэлгэцийн гүн (хүрээн дээр)", u: "мм", min: 50, max: 150, step: 5, v: 90 },
      { k: "lf", n: "Урд урт (ирмэг → хүрээ)", u: "мм", min: 160, max: 360, step: 10, v: 250 },
      { k: "T0", n: "Суурь таталт", u: "cN/утас", min: 20, max: 100, step: 5, v: 45 },
      { k: "q", n: "Гол утас", opts: Object.keys(QY).map((k) => [k, QY[k][0]]), v: "avg" },
      { k: "nl", n: "Нэхмэлчинд оногдох машин", min: 1, max: 16, step: 1, v: 6 },
    ],
    actions: [{ k: "run", n: "Ээлж ажиллуулах (8 ц)", pri: true, icon: "play" }, { k: "calc", n: "Тооцоо гаргах", icon: "check" }, { k: "seed", n: "Шинэ ээлж (санамсаргүй)", icon: "shuffle" }],
    chart: { x: "Ээлжийн хугацаа, ц", y: "Нэхмэл, м", type: "line", series: [{ n: "Бодит (симуляц)", c: "#2563eb" }, { n: "Онолын (η = 100 %)", c: "#94a3b8" }], xr: [0, 8] },
    cols: ["Систем", "эрг/мин", "Өргөн, см", "м/мин", "Пик/см", "ε, %", "T/F", "Гол тасралт", "Хөнд. тасралт", "η, %", "м/ээлж"],
    view: { pos: [7.5, 7.0, 8.5], target: [0, 2.6, -0.8] },
    reset() { seed = newSeed(); sim = null; phi = 0; pick = 0; roll = 0; lastC = calc(); fabTex(); X.plotClear(); X.clearRows(); X.result(null); dirty = true; },
    onParam(k) { lastC = calc(); if (k === "ppcm" || k === "wv") fabTex(); X.step(k === "sys" || k === "w" || k === "rpm" ? 0 : k === "h" || k === "lf" ? 1 : k === "ppcm" || k === "wv" ? 2 : 3); dirty = true; },
    onAction(k) {
      if (k === "seed") { seed = newSeed(); sim = null; X.plotClear(); dirty = true; return; }
      if (k === "run") { startSim(); X.step(4); }
      if (k === "calc") { const c0 = calc(); lastC = c0; X.result(`<b>Тооцоо:</b> ${c0.s.n}, ${nf(c0.rpm, 0)} эрг/мин × ${+P.w} см = <b>${nf(c0.ins, 0)} м/мин</b>. ε = ${nf(c0.eps * 100, 2)} %, оргил таталт ${nf(c0.Tp, 0)} cN (бат бөхийн ${nf(c0.r * 100, 0)} %), нягтралын зэрэг τ = ${nf(c0.fb.tau, 2)}. Зогсолт ${nf(c0.sh, 2)}/ц, нэхмэлчний ачаалал ${nf(c0.rho * 100, 0)} %, хүлээлт ${nf(c0.Wq * 60, 1)} мин → η = <b>${nf(c0.eta * 100, 1)} %</b>, ${nf(c0.mh, 2)} м/ц (${nf(c0.mh * 8, 1)} м/ээлж).`); X.step(1); X.step(2); X.step(3); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const c0 = lastC || (lastC = calc());
      let running = true;
      if (sim && !sim.done) { simStep(dt); running = sim.t >= sim.stopUntil; if (sim.t >= 8) finish(); dirty = true; }
      lt.material.color.copy(running ? cG : cR); lt.material.emissive.copy(lt.material.color);
      if (running) { phi += dt * 1.3 * 360; if (phi >= 360) { phi -= 360; pick++; roll += 1; } }
      const ph = phi / 360, beat = Math.pow(Math.max(0, Math.cos(ph * TAU)), 6), an = c0.an, R = an.R, ns = an.shafts, prev = an.lift[(pick + R - 1) % R], curL = an.lift[pick % R];
      const sw = clamp((ph - 0.05) / 0.3, 0, 1), sm = sw * sw * (3 - 2 * sw), H = 0.35 * +P.h / 90;
      for (let k = 0; k < NF; k++) { const f = frames[k], on = k < ns; f.visible = on; if (!on) continue; const a = (prev[k] ? 1 : -1), b = (curL[k] ? 1 : -1); f.position.y = Y0 + lerp(a, b, sm) * H; }
      sley.position.set(0, Y0, FELL + 0.12 + 0.55 * (1 - beat));
      const A = wl.a; for (let e = 0; e < NE; e++) { const x = -3.2 + e * 6.4 / (NE - 1), sh = an.draft[e % an.C], fz = FZ0 + sh * 0.2, fy = frames[sh].position.y, o = e * 12;
        A[o] = x; A[o + 1] = Y0; A[o + 2] = -3.4; A[o + 3] = x; A[o + 4] = fy; A[o + 5] = fz; A[o + 6] = x; A[o + 7] = fy; A[o + 8] = fz; A[o + 9] = x; A[o + 10] = Y0; A[o + 11] = FELL; } wl.upd();
      const u = clamp((ph - 0.3) / 0.4, 0, 1), sk = pickK(SYS, P.sys, "rap"), zI = FELL + 0.35, tipX = -3.6 + 7.2 * u;
      car.shut.visible = sk === "shut"; car.proj.visible = sk === "proj"; car.rap.visible = car.rap2.visible = sk === "rap"; noz.visible = sk === "air" || sk === "wat";
      car.shut.position.set(pick % 2 ? 3.6 - 7.2 * u : tipX, Y0 + 0.02, zI); car.proj.position.set(tipX, Y0 + 0.02, zI);
      const ru = u < 0.5 ? u * 2 : 2 - u * 2; car.rap.position.set(-3.6 + 3.6 * ru, Y0 + 0.02, zI); car.rap2.position.set(3.6 - 3.6 * ru, Y0 + 0.02, zI);
      const wa = weft.a; wa[0] = -4.7; wa[1] = 2.4; wa[2] = 0.6; wa[3] = -4.0; wa[4] = Y0 + 0.02; wa[5] = zI; wa[6] = sk === "rap" ? (u < 0.5 ? -3.6 + 3.6 * ru : 3.6 - 3.6 * ru) : tipX; wa[7] = Y0 + 0.02; wa[8] = zI; weft.upd();
      fabP.tex.offset.y = -(roll * +P.ppcm / 4000) % 1; cr.scale.set(1, 1 + Math.min(0.5, roll / 4000), 1 + Math.min(0.5, roll / 4000)); beam.rotation.x = -roll * 0.002; cr.rotation.x = -roll * 0.004;
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const c0 = lastC || calc(); return [["Оруулалт", nf(c0.ins, 0), "м/мин"], ["ε (дэлгэц)", nf(c0.eps * 100, 2), "%"], ["Зогсолт", nf(c0.sh, 2), "/ц"], ["η (тооцоо)", nf(c0.eta * 100, 1), "%"], ["Ээлж", sim ? `${nf(sim.t, 2)} ц, ${nf(sim.m, 1)} м` : "—"]]; },
    busy: () => !!(sim && !sim.done),
    snap: () => ({ seed, st: sim ? (sim.done ? 8 : sim.t) : -1 }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed), st = num(s.st, -1, -1, 8); lastC = calc();
      if (ns !== seed) { seed = ns; sim = null; }
      if (st >= 0) { if (!sim) startSim(); if (sim.t < st) { let g = 0; while (sim.t < st - 1e-6 && g++ < 2000) simStep(Math.min(0.05, st - sim.t)); if (sim.t >= 8 && !sim.done) finish(); } }
      fabTex(); dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= knit — дугуй сүлжмэлийн машин: гогцооны урт, Munden-ий тогтмол, нягт, бүтээмж ======================= */
M.knit = (X) => {
  const P = X.p, B = bag(), g10 = gate(8), NN = isLow() ? 72 : 120, NFV = 6, RC = 1.5, CY = 2.6;
  // Munden-ий тогтмол [kc, kw] — хуурай / нойтон / бүрэн сулруулалт (сургалтын утга); lpf — нэг тэжээгчид ногдох гогцоо (×N), cpr — эргэлтэд ногдох эгнээ (×тэжээгч),
  // te — гейжид тохирох утасны нарийн tex ≈ te/E² (туршлагын дүрэм), tf — нягтын коэффициентын хэвийн муж
  const ST = {
    sj: { n: "Ганц нүүрт (single jersey)", k: [[5.0, 3.8], [5.3, 4.0], [5.5, 4.2]], lam: 1, lpf: 1, cpr: 1, te: 16500, tf: [1.35, 1.6], spi: true, dial: false },
    rib: { n: "Резин 1×1 (rib)", k: [[5.1, 2.6], [5.4, 2.75], [5.7, 2.9]], lam: 2, lpf: 2, cpr: 1, te: 13000, tf: [1.3, 1.55], spi: false, dial: true },
    int: { n: "Интерлок", k: [[5.2, 3.3], [5.5, 3.45], [5.8, 3.6]], lam: 2, lpf: 1, cpr: 0.5, te: 10000, tf: [1.25, 1.5], spi: false, dial: true },
    pq: { n: "Нэг нүүрт пике (татлагатай)", k: [[4.6, 4.3], [4.85, 4.5], [5.1, 4.7]], lam: 1.25, lpf: 1.25, cpr: 1, te: 16500, tf: [1.3, 1.55], spi: true, dial: false },
  };
  const RS = ["Хуурай сулруулалт (ISO 139, 24 ц)", "Нойтон сулруулалт (усанд 24 ц)", "Бүрэн сулруулалт (угааж, хатааж)"];
  const st = () => ST[pickK(ST, P.st, "sj")], rsI = () => clamp(+P.rs | 0, 0, 2);
  function calc(l = +P.l, rs = rsI()) {
    const s = st(), [kc, kw] = s.k[rs], lc = l / 10, cpc = kc / lc, wpc = kw / lc, S = cpc * wpc, tex = +P.tex, gsm = S * s.lam * l * tex * 0.01;
    return { cpc, wpc, S, gsm, tf: Math.sqrt(tex) / l };
  }
  function mach() {
    const s = st(), N = Math.round(Math.PI * +P.D * +P.E), Fd = +P.Fd, l = +P.l, tex = +P.tex, d = calc(l, 0), f = calc(l, rsI());
    const kgh = Fd * +P.rpm * 60 * N * s.lpf * l * tex * 0.9 / 1e9, mh = Fd * s.cpr * +P.rpm * 60 * 0.9 / (d.cpc * 100), wOpen = N / f.wpc;
    const topt = s.te / (+P.E) ** 2, cinc = Math.atan(Fd * s.cpr / d.cpc / (Math.PI * +P.D * 2.54)) * 180 / Math.PI;
    const spi = s.spi ? 4.0 * (+P.ae - 2.8) * (1.5 / f.tf) ** 2 * (1 + 0.3 * rsI()) : 0;
    return { N, kgh, mh, wOpen, topt, cinc, spi: Math.max(0, spi), shL: (1 - d.cpc / f.cpc) * 100, shW: (1 - d.wpc / f.wpc) * 100 };
  }
  let seed = 1, run = 0, rot = 0, roll = 0, dirty = true, build = true, nM = 0;

  /* ---- 3D: цилиндр ба зүүнүүд (кам), диск, тэжээгчүүд, сүлжмэлийн хоолой, татах бул, гогцооны томруулсан загвар ---- */
  X.add(X.rbox(6.2, 0.4, 4.6, 0.05, "#334155", { m: 0.3 }), -2.6, 0, 0);
  [[-5.2, -1.8], [0, -1.8], [-5.2, 1.8], [0, 1.8]].forEach(([x, z]) => X.add(X.cyl(0.1, 0.1, 5.0, "#64748b", { m: 0.6 }), x, 0.4, z));
  X.add(X.rbox(6.0, 0.2, 4.2, 0.05, "#475569", { m: 0.4 }), -2.6, CY - 0.25, 0);
  const cyl = X.cyl(RC, RC, 0.7, "#9ca3af", { m: 0.85, r: 0.3, open: true, seg: 48 }); X.add(cyl, -2.6, CY - 0.1, 0); X.tag(cyl, "Зүүний цилиндр — гейж E (зүү/инч)");
  const sink = new T.Mesh(B(new T.TorusGeometry(RC + 0.08, 0.05, 6, 48)), X.mat("#cbd5e1", { m: 0.9 })); sink.rotation.x = Math.PI / 2; X.add(sink, -2.6, CY + 0.6, 0); X.tag(sink, "Шингэр (sinker) цагираг");
  const ndl = imesh(X, B(new T.BoxGeometry(0.035, 0.55, 0.035)), B(mtl(X, "#e5e7eb", { m: 0.9, r: 0.25 })), NN); X.tag(ndl, "Хэлтэй зүү — камын замаар өргөгдөж (цэвэрлэх), буух (гогцоо үүсгэх) — буух гүн нь гогцооны урт");
  const dial = new T.Group(); X.add(dial, -2.6, CY + 0.95, 0); dial.add(X.cyl(RC - 0.05, RC - 0.05, 0.12, "#94a3b8", { m: 0.8 }));
  const dn = imesh(X, B(new T.BoxGeometry(0.4, 0.03, 0.03)), B(mtl(X, "#e5e7eb", { m: 0.9 })), NN / 2, dial); X.tag(dial, "Диск (dial) — хоёр нүүрт сүлжмэлийн хэвтээ зүүнүүд");
  const yl = pline(X, NFV * 4, "#fde68a", { seg: true }), fdr = [];
  for (let k = 0; k < NFV; k++) { const a = k / NFV * TAU, w = X.cyl(0.22, 0.22, 0.12, "#0ea5e9", { m: 0.4 }); w.rotation.x = Math.PI / 2; X.add(w, -2.6 + 2.7 * Math.cos(a), 4.9, 2.7 * Math.sin(a)); fdr.push(w);
    const o = k * 12, ex = -2.6 + 2.7 * Math.cos(a), ez = 2.7 * Math.sin(a), gx = -2.6 + (RC + 0.45) * Math.cos(a), gz = (RC + 0.45) * Math.sin(a);
    yl.a.set([ex, 4.8, ez, gx, CY + 1.0, gz, gx, CY + 1.0, gz, -2.6 + RC * Math.cos(a), CY + 0.62, RC * Math.sin(a)], o); }
  yl.upd(); X.tag(fdr[0], "Эерэг тэжээгч (IRO маягийн) — утасны тэжээх хурд гогцооны уртыг тогтооно");
  const tub = cplane(X, B, 1, 1, 512, 512); tub.mesh.geometry.dispose(); tub.mesh.geometry = B(new T.CylinderGeometry(RC * 0.97, RC * 0.6, 2.0, 40, 1, true)); tub.tex.wrapS = tub.tex.wrapT = T.RepeatWrapping; tub.tex.repeat.set(4, 1);
  X.add(tub.mesh, -2.6, CY - 1.15, 0); X.tag(tub.mesh, "Сүлжмэлийн хоолой (дугуй даавуу)");
  [-0.18, 0.18].forEach((z) => { const r0 = rod(X, 0.14, 2.2, "#475569", "x"); r0.position.set(-2.6, 0.75, z); X.g.add(r0); });
  const loop = new T.Group(); X.add(loop, 2.6, 2.1, 1.0); loop.rotation.x = -0.25; const mY = B(mtl(X, "#f59e0b", { r: 0.6 })), mY2 = B(mtl(X, "#38bdf8", { r: 0.6 }));
  X.tag(loop, "Гогцооны томруулсан загвар: шар — нүүрэн гогцоо, цэнхэр — ар талын гогцоо");
  const { g: sg, scr } = stand(X, 4.4, 2.6, 0.3, { px: 1024 }); X.add(sg, 6.2, 0.06, -1.4); sg.rotation.y = -0.45;

  function loopBuild() {
    wipe(loop, [mY, mY2]); const s = st(), f = calc(), w = 10 / f.wpc, c = 10 / f.cpc, sc = 3.0 / (5 * w), W = w * sc, Hc = c * sc, d = 0.07, rib = s.dial, r = Math.min(0.05, W * 0.09);
    for (let j = 0; j < 4; j++) { const pts = [], y0 = (j - 1.5) * Hc;
      for (let k = 0; k < 5; k++) { const x0 = (k - 2.5) * W, z = rib && k % 2 ? -1 : 1, tk = (pickK(ST, P.st, "sj") === "pq") && j % 2 === 1 && k % 2 === 0;
        pts.push(new T.Vector3(x0, y0 - 0.15 * Hc, -d * z), new T.Vector3(x0 + 0.22 * W, y0 + 0.35 * Hc, d * z), new T.Vector3(x0 + 0.12 * W, y0 + (tk ? 0.8 : 1.15) * Hc, -d * z * 0.5),
          new T.Vector3(x0 + 0.5 * W, y0 + (tk ? 0.95 : 1.4) * Hc, -d * z), new T.Vector3(x0 + 0.88 * W, y0 + (tk ? 0.8 : 1.15) * Hc, -d * z * 0.5), new T.Vector3(x0 + 0.78 * W, y0 + 0.35 * Hc, d * z)); }
      pts.push(new T.Vector3(2.5 * W, y0 - 0.15 * Hc, -d));
      const mesh = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 160, r, 6, false), j % 2 && rib ? mY2 : mY); loop.add(mesh); }
  }
  function tubTex() { const s = st(), f = calc(), sx = clamp(8 * f.wpc / 12, 6, 24), sy = clamp(sx * f.wpc / f.cpc * 1.1, 5, 30); knitDraw(tub.c, 0, 0, 512, 512, "#e0e7ff", sx, sy, { rib: s.dial, back: "#6366f1", bg: "#312e81" }); tub.tex.needsUpdate = true; }
  function draw() {
    const s = st(), f = calc(), m = mach();
    scr.set((c, W) => {
      txt(c, `${s.n} · ${+P.tex} tex · ℓ = ${nf(+P.l, 2)} мм · ${RS[rsI()]}`, 18, 26, { f: F(21), c: "#e2e8f0", mw: W - 36 });
      kv(c, [["Эгнээ / багана (см)", `${nf(f.cpc, 1)} / ${nf(f.wpc, 1)}`], ["Гогцооны нягт S", `${nf(f.S, 0)} /см²`], ["Нягтын коэффициент TF = √tex/ℓ", nf(f.tf, 2), f.tf < s.tf[0] || f.tf > s.tf[1] ? "#fbbf24" : "#4ade80"], ["Гадаргын нягт", `${nf(f.gsm, 0)} г/м²`],
        ["Агшилт урт / өргөн (хуурайгаас)", `${nf(m.shL, 1)} / ${nf(m.shW, 1)} %`], ["Мушгиралт (spirality)", s.spi ? `${nf(m.spi + m.cinc, 1)}° (эгнээний налуу ${nf(m.cinc, 1)}°)` : "—", m.spi + m.cinc > 5 ? "#f87171" : null],
        [`Машин ${+P.D}″ E${+P.E}: зүү / тэжээгч`, `${m.N} / ${+P.Fd}`], ["Гейжид тохирох утас", `≈ ${nf(m.topt, 0)} tex`, +P.tex > 1.6 * m.topt || +P.tex < 0.6 * m.topt ? "#f87171" : null], ["Бүтээмж / нээлттэй өргөн", `${nf(m.kgh, 1)} кг/ц / ${nf(m.wOpen, 0)} см`]], 18, 64, W - 36, 33);
    });
  }
  const I = {
    title: "Дугуй сүлжмэлийн технологи: гогцооны урт, эгнээ ба баганын нягт, сулруулалт, бүтээмж",
    goal: "Дугуй сүлжмэлийн машин дээр <b>сүлжилтийн бүтэц</b> (ганц нүүрт, резин, интерлок, пике), <b>гогцооны урт ℓ</b> (камын гүн, эерэг тэжээгч), утасны нарийн, машины гейж ба диаметрийг тохируулж даавуу сүлжих; хуурай, нойтон, бүрэн <b>сулруулалтын</b> дараах эгнээ/баганын нягтыг хэмжиж <b>Munden-ий тогтмолыг</b> (k<sub>c</sub>, k<sub>w</sub>) ℓ-ийн шүүрдэлтээр тодорхойлох; г/м², нягтын коэффициент, агшилт, мушгиралт ба машины бүтээмжийг тооцох.",
    kit: ["Дугуй сүлжмэлийн машин (26–34″, E14–32), эерэг тэжээгч", "Утасны урт хэмжигч (гогцооны урт, ISO 7211-3-ийн зарчмаар буцааж задлах)", "Эгнээ/багана тоолох томруулдаг шил (ISO 7211-2), дугуй хайчлагч 100 см² (ISO 3801)", "Нөхцөлжүүлэх камер 20 °C / 65 % RH (ISO 139)"],
    theory: "<p><b>Munden:</b> сулруулсан сүлжмэлийн хэмжээ зөвхөн гогцооны уртаас (ℓ) хамаарна: CPC = k<sub>c</sub>/ℓ, WPC = k<sub>w</sub>/ℓ, S = k<sub>s</sub>/ℓ² (ℓ, см). Тогтмол нь сулруулалтын төлөвөөс хамаарна (хуурай &lt; нойтон &lt; бүрэн) — энд сургалтын утга.</p>" +
      "<p><b>Нягтын коэффициент</b> TF = √tex/ℓ(мм) — ганц нүүрт ≈ 1.35–1.6. <b>Гадаргын нягт</b> = S·λ·ℓ·tex·0.01 г/м² (λ — харагдах гогцоонд ногдох утасны гогцоо: резин, интерлок 2, пике ≈ 1.25).</p>" +
      "<p><b>Машин:</b> зүү N = π·D·E; бүтээмж = тэжээгч·эрг/мин·60·N·λ<sub>f</sub>·ℓ·tex·η/10⁹ кг/ц; нээлттэй өргөн = N/WPC. Гейжид тохирох утас ≈ 16 500/E² tex (ганц нүүрт, туршлагын дүрэм). Олон тэжээгчтэй машинд эгнээ спираль хэлбэртэй: tan β = (F/CPC)/(π·D); ганц нүүрт сүлжмэлийн мушгиралт утасны мушгианы идэвх (αe) ба сул нягтаас өснө.</p>",
    safety: "Цилиндр, диск эргэж байхад зүү, тэжээгчид гар бүү хүргэ; зүү солихдоо машиныг унтрааж түгжих (LOTO); хөвөнгийн тоос, тосон манан — агааржуулалт, хамгаалалтын нүдний шил; татах булны хавчих цэг.",
    steps: ["Бүтэц, утас, машины гейж ба диаметрийг сонгоно", "Гогцооны уртыг (камын гүн) тохируулж сүлжинэ", "Сулруулалтын төлөвийг сонгож эгнээ/багана, г/м²-ийг хэмжинэ", "ℓ-ийн шүүрдэлтээр Munden-ий тогтмолыг олно", "Агшилт, мушгиралт, нягтын коэффициентыг үнэлнэ", "Машины бүтээмж ба өргөнийг тооцож дүгнэнэ"],
    params: [
      { k: "st", n: "Бүтэц", opts: Object.keys(ST).map((k) => [k, ST[k].n]), v: "sj" },
      { k: "tex", n: "Утас", u: "tex", min: 8, max: 50, step: 1, v: 20 },
      { k: "l", n: "Гогцооны урт ℓ", u: "мм", min: 2.2, max: 4.2, step: 0.05, v: 2.9 },
      { k: "rs", n: "Сулруулалтын төлөв", opts: RS.map((n, i) => [String(i), n]), v: "0" },
      { k: "E", n: "Гейж E", u: "зүү/инч", min: 14, max: 32, step: 2, v: 28 },
      { k: "D", n: "Цилиндрийн диаметр", u: "инч", min: 20, max: 38, step: 2, v: 30 },
      { k: "Fd", n: "Тэжээгчийн тоо", min: 24, max: 120, step: 6, v: 90 },
      { k: "rpm", n: "Эргэлт", u: "эрг/мин", min: 10, max: 40, step: 1, v: 26 },
      { k: "ae", n: "Утасны мушгиа αe", min: 2.8, max: 4.6, step: 0.1, v: 3.6 },
    ],
    actions: [{ k: "knit", n: "Сүлжих", pri: true, icon: "play" }, { k: "meas", n: "Хэмжих (эгнээ, багана, г/м²)", icon: "search" }, { k: "sw", n: "ℓ-ийн шүүрдэлт (Munden)", icon: "board" }],
    chart: { x: "1/ℓ, мм⁻¹", y: "Эгнээ, багана /см", type: "both", series: [{ n: "Эгнээ CPC", c: "#2563eb" }, { n: "Багана WPC", c: "#f59e0b" }], fit: true },
    cols: ["Бүтэц", "ℓ, мм", "Төлөв", "CPC", "WPC", "S, /см²", "TF", "г/м²", "Агшилт У/Ө, %", "кг/ц"],
    view: { pos: [0.2, 7.4, 14.2], target: [0.2, 2.4, 0] },
    reset() { seed = newSeed(); run = 0; nM = 0; X.plotClear(); X.clearRows(); X.result(null); build = true; dirty = true; },
    onParam(k) { if (k === "st" || k === "l" || k === "rs" || k === "tex") build = true; X.step(k === "rs" ? 2 : k === "l" ? 1 : k === "ae" ? 4 : k === "st" || k === "tex" ? 0 : 5); dirty = true; },
    onAction(k) {
      if (k === "knit") { run = 3; X.step(1); }
      else if (k === "meas") {
        const s = st(), r = rng(seed ^ (++nM * 131)), f = calc(), m = mach(), e1 = 1 + 0.015 * r.g(), e2 = 1 + 0.015 * r.g(), cpc = f.cpc * e1, wpc = f.wpc * e2, gsm = f.gsm * e1 * e2;
        X.row([s.n, nf(+P.l, 2), RS[rsI()].split(" (")[0], nf(cpc, 1), nf(wpc, 1), nf(cpc * wpc, 0), nf(f.tf, 2), nf(gsm, 0), `${nf(m.shL, 1)} / ${nf(m.shW, 1)}`, nf(m.kgh, 1)]); X.step(2);
        X.result(`<b>${s.n}, ℓ = ${nf(+P.l, 2)} мм, ${RS[rsI()].toLowerCase()}:</b> CPC ${nf(cpc, 1)}, WPC ${nf(wpc, 1)}, S = ${nf(cpc * wpc, 0)} /см², <b>${nf(gsm, 0)} г/м²</b>, TF = ${nf(f.tf, 2)} ${f.tf < s.tf[0] ? "(сул — хэлбэр алдах, үрэгдэх эрсдэл)" : f.tf > s.tf[1] ? "(хэт нягт — зүү ачаалал, хатуу гар мэдрэмж)" : "(хэвийн мужид)"}. Хуурайгаас ${nf(m.shL, 1)} % урт, ${nf(m.shW, 1)} % өргөн агшина. ${s.spi ? `Мушгиралт ≈ ${nf(m.spi + m.cinc, 1)}°${m.spi + m.cinc > 5 ? " — хувцасны оёдол мушгирна: утасны мушгиаг бууруулах, тэжээгчийг цөөлөх эсвэл нягтруулах" : ""}.` : "Хоёр нүүрт бүтэц тэнцвэртэй — мушгиралтгүй."}`);
      } else if (k === "sw") {
        X.plotClear(); const xs = [], yc = [], yw = [], r = rng(seed ^ 0x5eed);
        for (let l = 2.4; l <= 3.81; l += 0.2) { const f = calc(l); const c = f.cpc * (1 + 0.015 * r.g()), w = f.wpc * (1 + 0.015 * r.g()); xs.push(1 / l); yc.push(c); yw.push(w); X.plot(0, +(1 / l).toFixed(4), +c.toFixed(2)); X.plot(1, +(1 / l).toFixed(4), +w.toFixed(2)); }
        const fc = lsq(xs, yc), fw = lsq(xs, yw), s = st(); X.step(3);
        X.result(`<b>Munden-ий тогтмол</b> (${RS[rsI()].toLowerCase()}, ℓ — мм → см-ээр): CPC = k<sub>c</sub>/ℓ → k<sub>c</sub> = <b>${nf(fc.k / 10, 2)}</b> (R² = ${nf(fc.r2, 3)}), WPC → k<sub>w</sub> = <b>${nf(fw.k / 10, 2)}</b> (R² = ${nf(fw.r2, 3)}), k<sub>s</sub> = ${nf(fc.k * fw.k / 100, 1)}, k<sub>c</sub>/k<sub>w</sub> = ${nf(fc.k / fw.k, 2)}. Сургалтын утга ${nf(s.k[rsI()][0], 2)} / ${nf(s.k[rsI()][1], 2)}. Шулууны огтлолцол ≈ 0 (${nf(fc.b, 2)}) — хэмжээ ℓ-ээр л тодорхойлогдож буйн баталгаа; иймээс ℓ-ийг эерэг тэжээгчээр тогтвортой барих нь чанарын гол хяналт.`);
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const s = st();
      if (build) { build = false; loopBuild(); tubTex(); dial.visible = s.dial; }
      if (run > 0) { run = Math.max(0, run - dt); rot += dt * +P.rpm / 60 * TAU * 0.25; roll += dt * 0.05; if (run === 0) { X.step(1); X.note(`Сүлжив: ${nf(mach().kgh, 1)} кг/ц`); } }
      const kd = 0.12 + (+P.l - 2.2) * 0.14, pk = pickK(ST, P.st, "sj") === "pq";
      for (let i = 0; i < NN; i++) { const a = i / NN * TAU + rot, p = ((a * NFV / TAU) % 1 + 1) % 1, fi = Math.floor(((a * NFV / TAU) % NFV + NFV) % NFV), tk = pk && fi % 2 === 1 && i % 2 === 0;
        const y = p < 0.35 ? (tk ? 0.18 : 0.38) * Math.sin(p / 0.35 * Math.PI / 2) : p < 0.5 ? (tk ? 0.18 : 0.38) : p < 0.75 ? lerp(tk ? 0.18 : 0.38, -kd, (p - 0.5) / 0.25) : lerp(-kd, 0, (p - 0.75) / 0.25);
        put(ndl, i, -2.6 + (RC + 0.02) * Math.cos(a), CY + 0.3 + y, (RC + 0.02) * Math.sin(a), 1, 1, 1, 0, -a, 0); }
      ndl.instanceMatrix.needsUpdate = true;
      if (s.dial) { for (let i = 0; i < NN / 2; i++) { const a = (i + 0.5) / (NN / 2) * TAU + rot, p = ((a * NFV / TAU) % 1 + 1) % 1, ext = p > 0.2 && p < 0.6 ? 0.25 : 0; put(dn, i, (RC - 0.25 + ext) * Math.cos(a), 0.1, (RC - 0.25 + ext) * Math.sin(a), 1, 1, 1, 0, -a, 0); } dn.instanceMatrix.needsUpdate = true; }
      cyl.rotation.y = -rot; tub.mesh.rotation.y = -rot; tub.tex.offset.y = roll % 1; fdr.forEach((w) => { w.rotation.y += run > 0 ? dt * 6 : 0; });
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const f = calc(), m = mach(); return [["CPC / WPC", `${nf(f.cpc, 1)} / ${nf(f.wpc, 1)}`, "/см"], ["Гадаргын нягт", nf(f.gsm, 0), "г/м²"], ["TF", nf(f.tf, 2)], ["Бүтээмж", nf(m.kgh, 1), "кг/ц"], ["Зүү", String(m.N)]]; },
    busy: () => run > 0,
    snap: () => ({ seed, nM }),
    load(s) { if (!s) return; seed = seedOf(s.seed, seed); nM = clamp(s.nM | 0, 0, 1e6); build = true; dirty = true; },
    dispose() { wipe(loop, [mY, mY2]); B.free(); },
  };
  return I;
};

/* ======================= test — даавууны физик-механик сорил: тууз, атгалт, урагдалт, хагарал ======================= */
M.test = (X) => {
  const P = X.p, B = bag(), g10 = gate(10), NS = 5, A = 15.25;
  // e — гол/хөндлөн утас/см, F — утасны тасрах хүч cN, eb — утасны тасрах суналт %, c — атираа %, mob — утасны хөдөлгөөнт чанар (урагдалтын «гурвалжин» бүс) — сургалтын утга
  const FAB = {
    pop: { n: "Хөвөн поплин 1/1, ~120 г/м²", e: [52, 28], F: [230, 230], eb: [6, 6], c: [9, 3], mob: 0.3, wv: "plain", col: ["#f1f5f9", "#cbd5e1"] },
    den: { n: "Жинс 3/1, ~400 г/м²", e: [28, 18], F: [1100, 900], eb: [7, 8], c: [10, 5], mob: 0.8, wv: "tw31", col: ["#1e3a8a", "#e5e7eb"] },
    taf: { n: "PES тафта 1/1, ~70 г/м²", e: [48, 36], F: [330, 330], eb: [25, 25], c: [4, 3], mob: 0.4, wv: "plain", col: ["#e0f2fe", "#7dd3fc"] },
    gab: { n: "Ноосон габардин 2/2, ~260 г/м²", e: [44, 26], F: [420, 400], eb: [22, 24], c: [12, 6], mob: 0.6, wv: "tw22", col: ["#4b5563", "#9ca3af"] },
  };
  const TS = { strip: ["Тууз (ISO 13934-1)", 200, 100], grab: ["Атгалт (ISO 13934-2)", 100, 50], tear: ["Өмдөн урагдалт (ISO 13937-2)", 100, 100], burst: ["Гидравлик хагарал (ISO 13938-1)", 0, 0] };
  const fab = () => FAB[pickK(FAB, P.fab, "pop")], tk = () => pickK(TS, P.test, "strip"), dir = () => (P.dir === "f" ? 1 : 0);
  function base() {
    const f = fab(), d = dir(), rs = P.fin === "res", kF = rs ? 0.75 : 1, mob = f.mob * (rs ? 0.6 : 1), eb = f.eb.map((v) => v * (rs ? 0.85 : 1)), t = tk();
    const strip = (k) => f.e[k] * 5 * f.F[k] * kF / 100 * 0.92, epsS = (k) => f.c[k] + eb[k] * (1 + f.c[k] / 100);
    if (t === "strip") return { F: strip(d), eps: epsS(d), L0: 200 };
    if (t === "grab") return { F: f.e[d] * 2.5 * f.F[d] * kF / 100 * (1.2 + 0.5 * (1 - mob)), eps: 1.15 * epsS(d), L0: 100 };
    if (t === "tear") { const x = 1 - d; return { F: f.F[x] * kF / 100 * 0.9 * (2 + 6 * mob), np: Math.min(110, Math.round(f.e[x] * 7.5)), L0: 100 }; }
    const Nb = Math.min(strip(0), strip(1)) / 50 * 0.85, eb2 = 0.8 * Math.min(epsS(0), epsS(1)) / 100; return { Nb, eb: eb2 };
  }
  // нэг дээжийн муруй: [[суналт мм | хотойлт мм, хүч Н | даралт кПа], …]
  function curve(i) {
    const r = rng(seed ^ (i * 7919 + 13)), b = base(), t = tk(), cp = +P.cp, pts = [];
    if (t === "burst") { const Nb = b.Nb * (1 + 0.05 * r.g()), hb = A * Math.sqrt(1.5 * b.eb * (1 + 0.06 * r.g())); for (let k = 1; k <= 60; k++) { const h = hb * k / 60, e = (2 / 3) * (h / A) ** 2, N = Nb * Math.pow(e / b.eb, 1.3), R = (A * A + h * h) / (2 * h); pts.push([h, 2 * N / R * 1000]); } return { pts, peak: pts[pts.length - 1][1], ext: hb, flag: "" }; }
    if (t === "tear") { let x = 8; const pk = []; pts.push([0, 0], [x, b.F * 0.6]); for (let k = 0; k < b.np; k++) { const p = b.F * (1 + 0.14 * r.g()); x += 140 / b.np; pts.push([x - 70 / b.np, p], [x, p * (0.68 + 0.08 * r())]); pk.push([x - 70 / b.np, p]); }
      const x0 = pk[0][0], x1 = pk[pk.length - 1][0], use = pk.filter((q) => q[0] >= x0 + (x1 - x0) / 4).map((q) => q[1]); return { pts, peak: mean(use), ext: x, flag: "" }; }
    const Fb = b.F * (1 + 0.05 * r.g()), eb = b.eps * (1 + 0.06 * r.g()), c = fab().c[dir()], slipLim = 2.5 + Fb / 400, slip = cp < slipLim, jaw = !slip && r() < 0.04 + 0.12 * Math.max(0, cp - 6) / 2;
    const Fm = slip ? Fb * (0.55 + 0.1 * r()) : jaw ? Fb * (0.82 + 0.06 * r()) : Fb, em = jaw ? eb * 0.85 : eb;
    for (let k = 0; k <= 50; k++) { const e = em * k / 50, f = e < c ? 0.08 * (e / c) ** 2 : 0.08 + 0.92 * Math.pow(Math.max(0, (e - c) / Math.max(0.1, em - c)), 1.15); pts.push([e / 100 * b.L0, Math.min(Fm, f * Fb)]); }
    if (slip) for (let k = 1; k <= 12; k++) pts.push([em / 100 * b.L0 * (1 + k * 0.05), Fm * (0.97 + 0.03 * Math.sin(k * 2.3))]);
    pts.push([pts[pts.length - 1][0] + 1, Fm * 0.25], [pts[pts.length - 1][0] + 2, 0]);
    return { pts, peak: Fm, ext: em / 100 * b.L0, flag: slip ? "гулсалт" : jaw ? "хавчаарын тасралт" : "" };
  }
  let seed = 1, sp = [], cur = null, dirty = true;

  /* ---- 3D: CRE сорилын машин (хөндлөвч, хүчний мэдрэгч, пневматик хавчаар), дээжүүд, гидравлик хагаргагч ---- */
  const MX = -1.4, BY = 1.2;
  X.add(X.rbox(3.4, BY, 1.8, 0.06, "#334155", { m: 0.3 }), MX, 0, 0); [-1.25, 1.25].forEach((x) => X.add(X.cyl(0.1, 0.1, 7.6, "#cbd5e1", { m: 0.85, r: 0.25 }), MX + x, BY, -0.2));
  X.add(X.rbox(3.0, 0.45, 0.8, 0.05, "#334155"), MX, BY + 7.6, -0.2);
  const head = new T.Group(); X.g.add(head); head.add(X.rbox(2.8, 0.35, 0.7, 0.04, "#f59e0b", { r: 0.5 })); head.add(at(X.cyl(0.14, 0.14, 0.3, "#1f2937"), 0, -0.3, 0)); X.tag(head, "Хөдөлгөөнт хөндлөвч, хүчний мэдрэгч (CRE)");
  const upJ = X.box(0.7, 0.3, 0.3, "#94a3b8", { m: 0.7 }); upJ.position.y = -0.6; head.add(upJ);
  const loJ = X.box(0.7, 0.3, 0.3, "#94a3b8", { m: 0.7 }); X.add(loJ, MX, BY + 0.5, 0); X.tag(loJ, "Пневматик хавчаар");
  const cw = B(ctex(canvas(256, 256)[0])), cMat = B(new T.MeshStandardMaterial({ map: cw, roughness: 0.85, side: T.DoubleSide }));
  const sA = new T.Mesh(B(new T.PlaneGeometry(1, 1)), cMat), sB = new T.Mesh(B(new T.PlaneGeometry(1, 1)), cMat), sC = new T.Mesh(B(new T.PlaneGeometry(1, 1)), cMat); [sA, sB, sC].forEach((m) => X.g.add(m));
  X.tag(sA, "Даавууны дээж");
  const bt = new T.Group(); X.add(bt, 3.4, 0, 0.2); bt.add(X.rbox(2.6, 1.6, 2.2, 0.06, "#e5e7eb", { r: 0.5 }));
  const ringM = new T.Mesh(B(new T.TorusGeometry(0.62, 0.08, 8, 40)), X.mat("#9ca3af", { m: 0.9 })); ringM.rotation.x = Math.PI / 2; ringM.position.y = 1.68; bt.add(ringM);
  const dome = new T.Mesh(B(new T.SphereGeometry(0.6, 32, 12, 0, TAU, 0, Math.PI / 2)), cMat); dome.position.y = 1.64; bt.add(dome);
  const bS = X.screen(1.2, 0.5, { px: 256, bg: "#0b1220", fg: "#fde68a" }); bS.mesh.position.set(0, 0.9, 1.11); bt.add(bS.mesh); X.tag(bt, "Гидравлик хагаргагч (ISO 13938-1): 7.3 см² (Ø 30.5 мм), мембран");
  const { g: sg, scr } = stand(X, 4.0, 2.8, 0.3, { px: 1024 }); X.add(sg, -5.8, 0, -0.8); sg.rotation.y = 0.35;

  function texFab() { const f = fab(), [cv2, c2] = canvas(256, 256); weaveDraw(c2, 0, 0, 256, 256, wvOf(f.wv), f.col[0], f.col[1], 10); cw.image = cv2; cw.needsUpdate = true; }
  function pose(ext, broken, tearX) {
    const t = tk(), b = base(); sA.visible = sB.visible = t !== "burst"; sC.visible = t === "tear"; dome.visible = t === "burst";
    if (t === "burst") { head.position.set(MX, BY + 3.6, -0.2); loJ.position.set(MX, BY + 0.5, 0); dome.scale.set(1, Math.max(0.02, ext / A), 1); return; }
    const L = (t === "tear" ? 75 : b.L0) / 100, w = t === "strip" ? 0.5 : t === "grab" ? 1.0 : 0.25, y0 = BY + 0.8, e = (ext || 0) / 100, top = y0 + L + e;
    head.position.set(MX, top + 0.75, -0.2); loJ.position.set(MX, BY + 0.5, 0); upJ.scale.x = loJ.scale.x = t === "grab" ? 0.36 : t === "tear" ? 0.45 : 0.8;
    if (t === "tear") { const tx = tearX || 0, ty = y0 + L / 2 + e / 2; sA.scale.set(w, ty - y0 + 0.05, 1); sA.position.set(MX - 0.13, (y0 + ty) / 2, 0); sB.scale.set(w, top - ty + 0.05, 1); sB.position.set(MX + 0.13, (ty + top) / 2, 0);
      const rest = Math.max(0.05, 1.25 - tx); sC.scale.set(0.5, rest, 1); sC.position.set(MX, ty, rest / 2); sC.rotation.x = Math.PI / 2; return; }
    const neck = t === "grab" ? 1 - 0.3 * Math.min(1, e / L) : 1 - 0.12 * Math.min(1, e / L), mid = y0 + (L + e) / 2, gap = broken ? 0.25 : 0;
    sA.scale.set(w * neck, (L + e) / 2, 1); sA.position.set(MX, y0 + (L + e) / 4, 0); sB.scale.set(w * neck, (L + e) / 2, 1); sB.position.set(MX, mid + (L + e) / 4 + gap, 0); sA.rotation.x = sB.rotation.x = 0;
  }
  function stats() { const ok = sp.filter((s) => !s.flag), v = ok.map((s) => s.peak), m = mean(v), sd = sdev(v); return { n: ok.length, m, sd, cv: sd / m * 100, ci: tq(ok.length - 1) * sd / Math.sqrt(Math.max(1, ok.length)), bad: sp.length - ok.length }; }
  const unit = () => (tk() === "burst" ? "кПа" : "Н");
  function speedOK() { const t = tk(), b = base(), v = +P.v; if (t === "strip") return (b.eps < 8 ? v === 20 : v === 100); if (t === "grab") return v === 50; if (t === "tear") return v === 100; return true; }
  function draw() {
    const t = tk(), s = stats();
    scr.set((c, W, H) => {
      txt(c, `${TS[t][0]} · ${fab().n}`, 18, 26, { f: F(21), c: "#e2e8f0", mw: W - 36 });
      const L = [["Чиглэл", t === "burst" ? "хоёр тэнхлэгт" : dir() ? "хөндлөн утас" : "гол утас"], ["Хурд / ISO шаардлага", t === "burst" ? "хагарах хугацаа 20 ± 5 с" : `${+P.v} мм/мин ${speedOK() ? "✓" : "✗"}`, speedOK() ? "#4ade80" : "#f87171"],
        ["Хавчаарын даралт", t === "burst" ? "цагираг 7.3 см²" : `${+P.cp} бар`], ["Дээж (хүчинтэй / хасагдсан)", `${s.n} / ${s.bad}`], ["Сүүлийн дээж", cur ? `${nf(cur.cv.peak, t === "burst" ? 0 : 1)} ${unit()} ${cur.cv.flag}` : sp.length ? `${nf(sp[sp.length - 1].peak, 1)} ${unit()} ${sp[sp.length - 1].flag}` : "—"],
        ["Дундаж ± 95 % итгэлцэл", s.n >= 2 ? `${nf(s.m, 1)} ± ${nf(s.ci, 1)} ${unit()}` : "—"], ["CV", s.n >= 2 ? nf(s.cv, 1) + " %" : "—"]];
      kv(c, L, 18, 70, W - 36, 38);
    });
    bS.set(t === "burst" && cur ? [`${nf(cur.y, 0)} кПа`, `h ${nf(cur.x, 1)} мм`] : ["0 кПа", "h 0.0 мм"]);
  }
  function chartFor() {
    const t = tk(), cols = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed"];
    X.chartCfg({ x: t === "burst" ? "Хотойлт h, мм" : t === "tear" ? "Хөндлөвчний шилжилт, мм" : "Суналт, мм", y: t === "burst" ? "Даралт, кПа" : "Хүч, Н", type: "line", series: cols.map((c, i) => ({ n: `Дээж ${i + 1}`, c })) });
  }
  function startNext() { if (sp.length >= NS) { X.note("5 дээж дууссан — «Тайлан» эсвэл «Шинэ цуврал»", true); return false; } const cv = curve(sp.length + 100 * dir()); cur = { cv, k: 0, done: 0, x: 0, y: 0, si: sp.length }; X.step(2); return true; }
  function finishSpec() { sp.push({ peak: cur.cv.peak, ext: cur.cv.ext, flag: cur.cv.flag }); const t = tk(), c = cur.cv;
    X.row([sp.length, TS[t][0].split(" (")[0], t === "burst" ? "—" : dir() ? "хөндлөн" : "гол", nf(c.peak, t === "burst" ? 0 : 1) + " " + unit(), nf(c.ext, 1), c.flag || "хүчинтэй", speedOK() ? "тийм" : "үгүй"]); cur = null; dirty = true; }
  function report() {
    const s = stats(), t = tk(), f = fab(); if (s.n < 2) { X.note("Дор хаяж 2 хүчинтэй дээж хэрэгтэй", true); return; } X.step(4); X.step(5);
    const extra = t === "tear" ? ` Урагдалтын хүчийг ISO 13937-2-оор: муруйг 4 хувааж эхний хэсгийг хасаад, үлдсэн оргилуудын дундаж. Хөдөлгөөнт утас (хөвөлт урт, сул нягт) «гурвалжин» бүсэд олон утсыг зэрэг ачаалж урагдалтын хүчийг өсгөнө${P.fin === "res" ? "; давирхайн боловсруулалт утсыг хөдөлгөөнгүй болгож урагдалтыг огцом бууруулав" : ""}.`
      : t === "burst" ? ` Хагарлын даралт p = 2N/R, R = (a² + h²)/2h (a = ${A} мм) — хоёр тэнхлэгт сул чиглэлээрээ хагарна; мембраны засварыг (хоосон мембраны даралт) хасах ёстой.` : t === "grab" ? " Атгалтад хавчаараас гадуурх утас туслах тул 25 мм-ийн туузын хүчнээс их гарна (даавууны туслалт)." : ` Тасрах суналт ${nf(base().eps, 1)} % — атирааны (decrimping) хэсэг муруйн эхний зөөлөн мужийг үүсгэнэ.`;
    X.result(`<b>${TS[t][0]}, ${f.n}:</b> хүчинтэй ${s.n} дээж (хасагдсан ${s.bad}) — дундаж <b>${nf(s.m, 1)} ${unit()}</b>, SD ${nf(s.sd, 1)}, CV ${nf(s.cv, 1)} %, 95 % итгэлцэл ±${nf(s.ci, 1)} ${unit()}.${speedOK() ? "" : " <b>Анхаар:</b> сорилын хурд стандартад нийцэхгүй — үр дүнг тайланд хүчингүй."}${extra}`);
  }
  const I = {
    title: "Даавууны физик-механик шинжилгээ: туузан ба атгалтын суналт, өмдөн урагдалт, гидравлик хагарал",
    goal: "CRE (тогтмол суналтын хурдтай) машин дээр даавууны <b>тасрах хүч ба суналт</b>-ыг туузан (ISO 13934-1) ба атгалтын (ISO 13934-2) аргаар, <b>урагдалтын хүч</b>-ийг өмдөн дээжээр (ISO 13937-2), <b>хагарлын даралт</b>-ыг гидравлик хагаргагчаар (ISO 13938-1) хэмжих; гол/хөндлөн чиглэл бүрт 5 дээж туршиж хавчаарын тасралт, гулсалтыг хасах, дундаж, CV, 95 % итгэлцлийг тооцож, давирхайн боловсруулалтын нөлөөг тайлбарлах.",
    kit: ["CRE сорилын машин, 1–5 кН хүчний мэдрэгч, пневматик хавчаар (25×25 / 25×50 мм)", "Дээж хайчлах хэв: тууз 50×300 мм (утсыг сөхсөн), атгалт 100×150 мм, өмд 50×200 мм (100 мм зүсэлттэй)", "Гидравлик хагаргагч, 7.3 см² цагираг, резин мембран", "Нөхцөлжүүлэх камер 20 °C / 65 % RH (ISO 139)"],
    theory: "<p><b>Тууз:</b> F<sub>b</sub> ≈ n·F<sub>утас</sub>·η (n — 50 мм дахь утас, η ≈ 0.92 сул цэгийн нөлөө); суналт ≈ атираа + утасны суналт. Хурд: ε<sub>b</sub> &lt; 8 % → 20 мм/мин, ≥ 8 % → 100 мм/мин (200 мм зай). <b>Атгалт:</b> 100 мм өргөн, 25 мм хавчаар, 50 мм/мин — хавчаараас гадуурх утас туслана.</p>" +
      "<p><b>Өмдөн урагдалт:</b> 100 мм/мин; урагдалтын «гурвалжин» бүсэд хэд хэдэн хөндлөн утас зэрэг ачаалагдана: F ≈ F<sub>утас</sub>·n<sub>бүс</sub> — хөдөлгөөнт утас n-ийг өсгөнө, нягт/давирхайтай даавуунд урагдалт бага.</p>" +
      "<p><b>Хагарал:</b> бөмбөлгийн мембран p = 2N/R, R = (a² + h²)/(2h), суналт ε ≈ (2/3)(h/a)²; хагарах хугацаа 20 ± 5 с. <b>Статистик:</b> x̄ ± t<sub>0.975, n−1</sub>·s/√n; хавчаараас ≤ 5 мм-т тасарсан эсвэл гулссан дээжийг хасаж нөхөнө (сургалтын хялбаршуулал — утасны тоо ба хүч сургалтын утга).</p>",
    safety: "Машины хөдөлгөөнт хөндлөвчийн замд гар бүү оруул; хавчаарын хавчих цэг; хагарлын сорилд хамгаалалтын тагийг заавал хааж, даралтыг бүрэн буулгасны дараа нээ; аваарын товчийг шалгах.",
    steps: ["Даавуу, сорилын төрөл ба чиглэлийг сонгоно", "Стандартын хурд, хавчаарын даралтыг тохируулна", "Дээжийг туршиж хүч–суналтын муруйг бүртгэнэ", "5 дээжийг туршиж хасагдсан дээжийг нөхнө", "Дундаж, CV, 95 % итгэлцлийг тооцно", "Даавуу, боловсруулалтын нөлөөг дүгнэнэ"],
    params: [
      { k: "fab", n: "Даавуу", opts: Object.keys(FAB).map((k) => [k, FAB[k].n]), v: "pop" },
      { k: "test", n: "Сорил", opts: Object.keys(TS).map((k) => [k, TS[k][0]]), v: "strip" },
      { k: "dir", n: "Чиглэл", opts: [["w", "Гол утасны дагуу"], ["f", "Хөндлөн утасны дагуу"]], v: "w" },
      { k: "fin", n: "Боловсруулалт", opts: [["none", "Боловсруулаагүй"], ["res", "Үрчлээсгүй давирхай (DMDHEU)"]], v: "none" },
      { k: "v", n: "Хөндлөвчний хурд", opts: [["20", "20 мм/мин"], ["50", "50 мм/мин"], ["100", "100 мм/мин"], ["200", "200 мм/мин"]], v: "20" },
      { k: "cp", n: "Хавчаарын даралт", u: "бар", min: 2, max: 8, step: 0.5, v: 5 },
    ],
    actions: [{ k: "one", n: "Дээж турших", pri: true, icon: "play" }, { k: "all", n: "Бүх дээжийг турших", icon: "zap" }, { k: "rep", n: "Тайлан (x̄, CV, 95 %)", icon: "check" }, { k: "new", n: "Шинэ цуврал", icon: "reset" }],
    chart: { x: "Суналт, мм", y: "Хүч, Н", type: "line", series: [{ n: "Дээж 1", c: "#2563eb" }] },
    cols: ["№", "Сорил", "Чиглэл", "Оргил", "Суналт/h, мм", "Төлөв", "Хурд ISO"],
    view: { pos: [-0.8, 6.6, 13.8], target: [-0.8, 3.0, 0] },
    reset() { seed = newSeed(); sp = []; cur = null; texFab(); chartFor(); pose(0); X.clearRows(); X.result(null); dirty = true; },
    onParam(k) { if (k === "fab") texFab(); if (["fab", "test", "dir", "fin"].includes(k)) { sp = []; cur = null; chartFor(); X.step(0); } else X.step(1); pose(0); dirty = true; },
    onAction(k) {
      if (k === "new") { seed = newSeed(); sp = []; cur = null; chartFor(); pose(0); dirty = true; return; }
      if (k === "one") { if (!cur) startNext(); }
      else if (k === "all") { if (cur) { X.plotSet(cur.si, cur.cv.pts.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)])); finishSpec(); } while (sp.length < NS) { const cv = curve(sp.length + 100 * dir()); cur = { cv, k: 0, done: 0, x: 0, y: 0, si: sp.length }; X.plotSet(cur.si, cv.pts.map((p) => [+p[0].toFixed(2), +p[1].toFixed(2)])); finishSpec(); } X.step(2); X.step(3); pose(0); }
      else if (k === "rep") report();
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (cur) { const p = cur.cv.pts, n = p.length; cur.k += dt * n / 2.2; while (Math.floor(cur.k) > cur.done && cur.done < n) { const q = p[cur.done]; X.plot(cur.si, +q[0].toFixed(2), +q[1].toFixed(2)); cur.x = q[0]; cur.y = q[1]; cur.done++; }
        const t = tk(); pose(cur.x, cur.done >= n - 2 && t !== "tear", t === "tear" ? cur.x / 150 * 1.2 : 0); if (cur.done >= n) { finishSpec(); if (sp.length >= NS) X.step(3); } dirty = true; }
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const s = stats(); return [["Дээж", `${sp.length}/${NS}`], ["Дундаж", s.n ? nf(s.m, 1) : "—", unit()], ["CV", s.n >= 2 ? nf(s.cv, 1) : "—", "%"], ["Хурд ISO", speedOK() ? "нийцнэ" : "нийцэхгүй"]]; },
    busy: () => !!cur,
    snap: () => ({ seed, n: sp.length }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed), n = clamp(s.n | 0, 0, NS);
      if (ns !== seed || n < sp.length) { seed = ns; sp = []; cur = null; }
      while (sp.length < n) { const cv = curve(sp.length + 100 * dir()); sp.push({ peak: cv.peak, ext: cv.ext, flag: cv.flag }); if (cur && cur.si < sp.length) cur = null; }
      pose(0); dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= dye — урвалд ордог будгаар хөвөн будах: шавхалт, бэхжилт, гидролиз, угаалт ======================= */
M.dye = (X) => {
  const P = X.p, B = bag(), g10 = gate(8), RG = 8.314, MASS = 500, EPS = 20, DIL = 50;
  // K0 — 60 °C, давс 50 г/л-ийн тархалтын коэффициент; dH — шингээлтийн энтальпи Ж/моль; kd — шавхалтын хурд 1/мин (60 °C); Ea — Ж/моль;
  // kf — бэхжих, kh — ванн дахь гидролизийн хурд 1/мин (сод 20 г/л, Topt-д) — сургалтын утга
  const DY = {
    vs: { n: "Винилсульфон (60 °C)", K0: 30, dH: -25000, kd: 0.12, Ea: 35000, kf: 0.06, kh: 0.012, To: 60, col: "#1d4ed8" },
    mct: { n: "Монохлортриазин (80 °C)", K0: 40, dH: -20000, kd: 0.08, Ea: 40000, kf: 0.03, kh: 0.004, To: 80, col: "#b91c1c" },
    bif: { n: "Хоёр функцтэй MCT/VS (65 °C)", K0: 45, dH: -22000, kd: 0.1, Ea: 38000, kf: 0.07, kh: 0.01, To: 65, col: "#15803d" },
  };
  const dy = () => DY[pickK(DY, P.dye, "vs")], tEnd = () => +P.ta + +P.tf;
  let S = null, seed = 1, run = false, wash = 0, unf0 = 0, dirty = true, U = 0;
  function init() { S = { t: 0, T: 30, Db: +P.sh * 10, Df: 0, Dx: 0, Hb: 0, Hf: 0, E10: null, last: -1 }; wash = 0; U = 0; unf0 = 0; }
  const salt = (t) => (P.dose === "once" ? +P.salt : +P.salt * clamp(t / 20, 0, 1)), soda = (t) => (t < +P.ta ? 0 : P.dose === "once" ? +P.soda : +P.soda * clamp((t - +P.ta) / 10, 0, 1));
  function step(h) {
    const d = dy(), s = S, Tk = s.T + 273.15, LR = +P.lr, sa = Math.max(2, salt(s.t)), so = soda(s.t);
    const K = d.K0 * Math.pow(sa / 50, 0.8) * Math.exp(-d.dH / RG * (1 / Tk - 1 / 333.15)), Eq = K / (K + LR), kd = d.kd * Math.exp(-d.Ea / RG * (1 / Tk - 1 / 333.15));
    const af = so > 0 ? Math.pow(so / 20, 0.7) : 0, kT = Math.exp(-60000 / RG * (1 / Tk - 1 / (d.To + 273.15))), kf = d.kf * af * kT, kh = d.kh * af * kT;
    const tr = kd * (Eq * (s.Df + s.Db) - s.Df), dx = kf * s.Df, hb = kh * s.Db, hf = 0.2 * kh * s.Df;
    s.Df = Math.max(0, s.Df + h * (tr - dx - hf)); s.Db = Math.max(0, s.Db + h * (-tr - hb)); s.Dx += h * dx; s.Hb += h * hb; s.Hf += h * hf;
    s.T = Math.min(+P.T, s.T + +P.gr * h); s.t += h;
  }
  const Dt = () => +P.sh * 10, Ex = () => (1 - (S.Db + S.Hb) / Dt()) * 100, Fx = () => S.Dx / Dt() * 100, Ab = () => EPS * (S.Db + S.Hb) / +P.lr / DIL;
  const unfixed = () => (S.Df + S.Hf) * Math.pow(0.3, wash);
  const KS = () => 0.55 * (S.Dx + unfixed()), KSt = () => 0.55 * +P.sh * 10 * 0.72, dE = () => 15 * Math.abs(Math.log(Math.max(1e-6, KS()) / KSt())) + 3 * U;
  const grade = () => clamp(5 - 1.2 * Math.log10(Math.max(1e-4, unfixed()) / 0.01), 1, 5);

  /* ---- 3D: тийрэлтэт будах машин (хэсэгчлэн харагдах), даавууны олс, насос, дулаан солилцуур, нэмэлтийн сав, спектрофотометр ---- */
  const VX = -2.0, VY = 2.2;
  const shell = rod(X, 1.25, 5.0, "#cbd5e1", "x", { mat: B(mtl(X, "#cbd5e1", { m: 0.7, r: 0.3, op: 0.28, side: 1 })) }); shell.position.set(VX, VY, 0); X.g.add(shell); X.tag(shell, "Тийрэлтэт будах машин (jet), усны харьцаа 1:5–1:20");
  [-4.4, 0.4].forEach((x) => { const e = rod(X, 1.27, 0.08, "#94a3b8", "x"); e.position.set(x + 0.1 * Math.sign(x), VY, 0); X.g.add(e); });
  const liqM = B(mtl(X, "#dbeafe", { op: 0.75, r: 0.1 })), liq = new T.Mesh(B(new T.CylinderGeometry(1.15, 1.15, 4.8, 32, 1, false, Math.PI / 2, Math.PI)), liqM); liq.rotation.z = Math.PI / 2; liq.position.set(VX, VY, 0); X.g.add(liq);
  const ropeTx = cplane(X, B, 1, 1, 256, 64); ropeTx.tex.wrapS = ropeTx.tex.wrapT = T.RepeatWrapping; ropeTx.tex.repeat.set(12, 1);
  const rc = ropeTx.c; rc.fillStyle = "#ffffff"; rc.fillRect(0, 0, 256, 64); rc.fillStyle = "rgba(0,0,0,0.12)"; for (let x = 0; x < 256; x += 32) rc.fillRect(x, 0, 12, 64); ropeTx.tex.needsUpdate = true;
  const ropeC = new T.CatmullRomCurve3([[-4.2, 1.4, 0.3], [-2.0, 1.15, 0.35], [0.0, 1.5, 0.3], [0.5, 2.6, 0.2], [0.3, 3.5, 0], [-0.6, 3.75, 0], [-1.6, 3.4, -0.1], [-3.0, 2.6, -0.4], [-4.3, 2.0, -0.2]].map((p) => new T.Vector3(VX + 2 + p[0], p[1] - 2.2 + VY, p[2])), true);
  const rope = new T.Mesh(B(new T.TubeGeometry(ropeC, 120, 0.2, 10, true)), ropeTx.mat); X.g.add(rope); X.tag(rope, "Даавууны олс — тийрэлтээр эргэлдэнэ");
  const ropeM = ropeTx.mat; ropeM.color = X.col("#ffffff");
  const reel = rod(X, 0.32, 0.9, "#64748b", "z"); reel.position.set(VX + 1.9, VY + 1.55, 0); X.g.add(reel); X.tag(reel, "Ороох бул (winch)");
  X.add(X.cyl(0.18, 0.12, 0.6, "#475569", { m: 0.7 }), VX + 2.3, VY + 0.6, 0.0).rotation.z = 0.8;
  const pump = X.cyl(0.45, 0.45, 0.6, "#1d4ed8", { m: 0.4 }); X.add(pump, VX - 1.5, 0, 1.4); X.tag(pump, "Эргэлтийн насос");
  const hx = X.rbox(1.6, 0.7, 0.6, 0.05, "#94a3b8", { m: 0.6 }); X.add(hx, VX + 0.8, 0, 1.4); X.tag(hx, "Дулаан солилцуур (уур/хөргөх ус)");
  X.wire([VX - 1.5, 0.5, 1.4], [VX - 2.5, VY - 1.0, 0.6], "#64748b", { r: 0.07, sag: 0.1 }); X.wire([VX + 0.8, 0.7, 1.4], [VX + 1.5, VY - 1.0, 0.6], "#64748b", { r: 0.07, sag: 0.1 });
  const dt1 = X.vessel("beaker", { r: 0.45, h: 1.3, color: "#f1f5f9", level: 0.8 }); X.add(dt1.g, VX + 3.6, 0, 0.6); X.tag(dt1.g, "Нэмэлтийн сав: давс (Na₂SO₄), сод (Na₂CO₃) — шугаман тун");
  const ctl = X.device({ w: 1.5, h: 1.1, d: 0.5, color: "#e5e7eb", screen: { w: 1.2, h: 0.62, y: 0.65, bg: "#0b1220", fg: "#7dd3fc", px: 320 } }); X.add(ctl.g, VX + 3.6, 1.6, -0.9); X.tag(ctl.g, "Программын удирдлага: температур, хугацаа, тун");
  const sp = X.device({ w: 1.6, h: 0.7, d: 1.2, color: "#f8fafc", screen: { w: 1.0, h: 0.32, y: 0.48, bg: "#111827", fg: "#a7f3d0", px: 256 } }); X.add(sp.g, 4.6, 0, 1.0); X.tag(sp.g, "Спектрофотометр: λmax-д шингээлт (Бер–Ламберт), 1:50 шингэлэлт");
  const cuv = X.box(0.14, 0.4, 0.14, B(mtl(X, "#dbeafe", { op: 0.8, r: 0.1 }))); X.add(cuv, 4.2, 0.7, 1.0);
  const { g: sg, scr } = stand(X, 4.0, 2.6, 0.3, { px: 1024 }); X.add(sg, 4.4, 0, -1.6); sg.rotation.y = -0.3;
  const cW = X.col("#ffffff"), cWat = X.col("#dbeafe"), cD = X.col("#1d4ed8"), cTmp = X.col("#ffffff"), DC = {}; for (const k in DY) DC[k] = X.col(DY[k].col);

  function colors() {
    cD.copy(DC[pickK(DY, P.dye, "vs")]); const cb = clamp((S.Db + S.Hb) / +P.lr / 3, 0, 1); cTmp.copy(cWat).lerp(cD, 0.15 + 0.75 * cb); liqM.color.copy(cTmp); cuv.material.color.copy(cWat).lerp(cD, clamp(Ab() / 1.5, 0, 1) * 0.9);
    ropeM.color.copy(cW).lerp(cD, clamp(KS() / 14, 0, 0.92)); const rc2 = ropeTx.c; rc2.fillStyle = "#ffffff"; rc2.fillRect(0, 0, 256, 64);
    if (U > 0.05) { const r = rng(seed ^ 0x77); rc2.fillStyle = `rgba(0,0,0,${0.35 * U})`; for (let k = 0; k < 14; k++) { rc2.beginPath(); rc2.ellipse(r() * 256, r() * 64, 8 + r() * 20, 5 + r() * 12, 0, 0, TAU); rc2.fill(); } }
    rc2.fillStyle = "rgba(0,0,0,0.1)"; for (let x = 0; x < 256; x += 32) rc2.fillRect(x, 0, 12, 64); ropeTx.tex.needsUpdate = true;
  }
  function draw() {
    const d = dy();
    scr.set((c, W, H) => {
      txt(c, `${d.n} · ${nf(+P.sh, 1)} % owf · 1:${+P.lr} · давс ${+P.salt} г/л · сод ${+P.soda} г/л`, 18, 26, { f: F(20), c: "#e2e8f0", mw: W - 36 });
      const y = kv(c, [["Хугацаа / температур", `${nf(S.t, 0)} мин / ${nf(S.T, 1)} °C`], ["Шавхалт E / бэхжилт F", `${nf(Ex(), 1)} / ${nf(Fx(), 1)} %`], ["Ванны шингээлт A (1:50)", nf(Ab(), 3)],
        ["Жигд бус байдал", U > 0.35 ? "толботой" : U > 0.15 ? "анхаар" : "жигд", U > 0.35 ? "#f87171" : U > 0.15 ? "#fbbf24" : "#4ade80"], ["K/S / ΔE (стандарттай)", `${nf(KS(), 1)} / ${nf(dE(), 2)}`, dE() <= 1 ? "#4ade80" : "#f87171"],
        ["Угаалт / будгийн тогтвор (ISO 105-C06)", `${wash} удаа / ${nf(grade(), 1)}`]], 18, 62, W - 36, 34);
      mini(c, 18, y, W - 36, H - y - 10, [{ pts: hist.E, c: "#38bdf8" }, { pts: hist.F, c: "#4ade80" }, { pts: hist.T, c: "#f87171", lw: 2 }], [0, Math.max(60, tEnd())], [0, 100], { xl: "мин", yl: "% / °C", vl: [{ x: +P.ta, c: "#fbbf24" }] });
    });
    ctl.scr?.set([`${nf(S.T, 0)}°C ${nf(S.t, 0)}′`, run ? (S.t < +P.ta ? "ШАВХАЛТ" : "БЭХЖИЛТ") : S.t > 0 ? "ДУУССАН" : "БЭЛЭН"]); sp.scr?.set([`A = ${nf(Ab(), 3)}`]);
  }
  const hist = { E: [], F: [], T: [] };
  function rec() { const t = +S.t.toFixed(1); hist.E.push([t, Ex()]); hist.F.push([t, Fx()]); hist.T.push([t, S.T]); X.plot(0, t, +Ex().toFixed(2)); X.plot(1, t, +Fx().toFixed(2)); X.plot(2, t, +S.T.toFixed(1)); }
  function sample() { X.row([nf(S.t, 0), nf(S.T, 1), nf(salt(S.t), 0), nf(soda(S.t), 1), nf(Ab(), 3), nf(Ex(), 1), nf(Fx(), 1), wash ? `${wash} угаалт` : "—"]); X.step(2); }
  function done() {
    run = false; const d = dy(), wst = (Dt() - S.Dx) * MASS / 1000, sk = +P.salt * +P.lr * MASS / 1e6;
    unf0 = S.Df + S.Hf; sample(); X.step(3);
    X.result(`<b>${d.n}:</b> ${nf(tEnd(), 0)} минутад шавхалт <b>${nf(Ex(), 1)} %</b>, бэхжилт <b>${nf(Fx(), 1)} %</b> (бэхжилтийн үр ашиг ${nf(Fx() / Math.max(1, Ex()) * 100, 0)} %). Даавуунд бэхжээгүй/гидролизжсэн будаг ${nf(unf0, 2)} г/кг — угааж зайлуулна. ${U > 0.35 ? "<b>Толботой будалт:</b> давс/сод нэг дор нэмж, эхний 10 минутад хэт хурдан шингэв (strike) — шугаман тун хэрэглэ. " : ""}500 кг партид хаягдал усанд ${nf(wst, 1)} кг будаг, ${nf(sk, 0)} кг давс гарна — усны харьцааг багасгах нь хаягдлыг бууруулна.`);
  }
  const I = {
    title: "Урвалд ордог будгаар хөвөн будах: шавхалтын кинетик, шүлтэн бэхжилт, гидролиз, угаалт ба хаягдал",
    goal: "Тийрэлтэт будах машинд хөвөн трикотажийг <b>урвалд ордог будгаар</b> будах программыг (будгийн анги, өнгөний гүн % owf, усны харьцаа, давс, сод, температур, тун) зохиож, ваннаас сорьц авч <b>Бер–Ламбертээр шавхалтыг</b> хэмжих, <b>бэхжилт ба гидролизийн</b> өрсөлдөөнийг тайлбарлах; угаалтаар бэхжээгүй будгийг зайлуулж <b>будгийн тогтвор</b>, K/S, стандарттай <b>ΔE</b>, жигд будалт ба хаягдал усны ачааллыг үнэлэх.",
    kit: ["Тийрэлтэт (jet) будах машин, программын удирдлага", "Урвалд ордог будаг (VS, MCT, хоёр функцтэй), Na₂SO₄, Na₂CO₃, саван (ISO 105-C06-д)", "Спектрофотометр (λmax), 10 мм кювет, пипетк", "Өнгө хэмжигч (K/S, CIELAB ΔE), саарал шатлал"],
    theory: "<p><b>Шавхалт</b> (сургалтын кинетик загвар): dD<sub>f</sub>/dt = k<sub>d</sub>(T)·[E<sub>eq</sub>·(D<sub>f</sub> + D<sub>b</sub>) − D<sub>f</sub>], E<sub>eq</sub> = K/(K + УХ); K = K₀·(давс/50)<sup>0.8</sup>·exp[−ΔH/R·(1/T − 1/T₀)] — давс электролитээр цахилгаан түлхэлтийг дарж K-г өсгөнө, шингээлт экзотерм тул T өсөхөд K буурна, харин k<sub>d</sub> (Аррениус) өснө.</p>" +
      "<p><b>Бэхжилт ба гидролиз:</b> сод (pH 10.5–11) целлюлозыг Cell-O⁻ болгож будагтай ковалент холбоо үүсгэнэ: dD<sub>x</sub>/dt = k<sub>f</sub>·D<sub>f</sub>; ванн дахь будаг устай урвалд орж гидролизжинэ: dH/dt = k<sub>h</sub>·D<sub>b</sub> — гидролизжсэн будаг дахин бэхжихгүй. Энд F = D<sub>x</sub>/D<sub>нийт</sub>.</p>" +
      "<p><b>Хэмжилт:</b> A = ε·b·c (Бер–Ламберт), E = (1 − A<sub>t</sub>/A₀)·100 %. Өнгө: K/S = (1 − R)²/2R ∝ бэхжсэн будаг; ΔE ≈ 15·|ln(K/S ÷ K/S<sub>ст</sub>)| (гүний зөрүүгийн ойролцоо, хүлцэл ≤ 1). Угаалт: савантай 95 °C-д нэг удаа ≈ 70 % зайлуулна; угаалгын тогтворын саарал шатлал үлдэгдэл будгаас (сургалтын хамаарал).</p>",
    safety: "Будгийн нунтаг амьсгалын замын харшил үүсгэнэ (реактив будаг) — тоосны маск, бээлий; сод, халуун шүлтэн уусмал — нүдний шил; даралтат машиныг 85 °C-аас дээш халуунд нээхгүй, хөргөсний дараа даралтыг буулгана; хаягдал усыг саармагжуулж цэвэрлэх байгууламж руу.",
    steps: ["Будгийн анги, өнгөний гүн, усны харьцааг сонгоно", "Давс, сод, температур, тунгийн программыг тохируулна", "Будах процессыг ажиллуулж ваннаас сорьц авна", "Шавхалт, бэхжилтийн кинетикийг шинжилнэ", "Угааж бэхжээгүй будгийг зайлуулан тогтворыг үнэлнэ", "Өнгө, хаягдал усыг дүгнэнэ"],
    params: [
      { k: "dye", n: "Будгийн анги", opts: Object.keys(DY).map((k) => [k, DY[k].n]), v: "vs" },
      { k: "sh", n: "Өнгөний гүн", u: "% owf", min: 0.5, max: 6, step: 0.1, v: 3 },
      { k: "lr", n: "Усны харьцаа 1:", min: 4, max: 20, step: 1, v: 8 },
      { k: "salt", n: "Давс (Na₂SO₄)", u: "г/л", min: 0, max: 100, step: 5, v: 60 },
      { k: "soda", n: "Сод (Na₂CO₃)", u: "г/л", min: 0, max: 25, step: 1, v: 20 },
      { k: "T", n: "Будах температур", u: "°C", min: 40, max: 95, step: 1, v: 60 },
      { k: "gr", n: "Халаах хурд", u: "°C/мин", min: 0.5, max: 4, step: 0.5, v: 1.5 },
      { k: "ta", n: "Сод нэмэх хугацаа", u: "мин", min: 15, max: 60, step: 5, v: 30 },
      { k: "tf", n: "Бэхжилтийн хугацаа", u: "мин", min: 15, max: 90, step: 5, v: 45 },
      { k: "dose", n: "Тун", opts: [["prog", "Шугаман (прогрессив)"], ["once", "Нэг дор"]], v: "prog" },
    ],
    actions: [{ k: "run", n: "Будах процесс эхлүүлэх", pri: true, icon: "play" }, { k: "smp", n: "Ваннаас сорьц авах", icon: "drop" }, { k: "wash", n: "Савантай угаах (95 °C)", icon: "reset" }, { k: "new", n: "Шинэ партид", icon: "shuffle" }],
    chart: { x: "Хугацаа, мин", y: "%, °C", type: "line", series: [{ n: "Шавхалт E, %", c: "#2563eb" }, { n: "Бэхжилт F, %", c: "#16a34a" }, { n: "Температур, °C", c: "#dc2626" }] },
    cols: ["t, мин", "T, °C", "Давс, г/л", "Сод, г/л", "A", "E, %", "F, %", "Угаалт"],
    view: { pos: [0.2, 6.2, 13.6], target: [0.2, 1.9, 0] },
    reset() { seed = newSeed(); run = false; init(); hist.E.length = hist.F.length = hist.T.length = 0; X.plotClear(); X.clearRows(); X.result(null); colors(); dirty = true; },
    onParam(k) { if (!run && S.t === 0) { init(); colors(); } X.step(k === "dye" || k === "sh" || k === "lr" ? 0 : 1); dirty = true; },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (k === "run") { init(); hist.E.length = hist.F.length = hist.T.length = 0; X.plotClear(); run = true; X.step(2); rec(); }
      else if (k === "smp") { if (S.t <= 0) { X.note("Процесс эхлээгүй байна", true); return; } sample(); }
      else if (k === "wash") {
        if (run || S.t < tEnd()) { X.note("Будалт дуусаагүй — эхлээд процессыг дуусга", true); return; } if (wash >= 6) { X.note("6 угаалт хангалттай", true); return; }
        wash++; colors(); X.step(4); sample(); const g = grade();
        X.result(`<b>${wash}-р угаалт</b> (савантай 95 °C, 10 мин): даавуунд үлдсэн бэхжээгүй будаг ${nf(unfixed(), 3)} г/кг → угаалгын тогтвор (будах) ≈ <b>${nf(g, 1)}</b> (саарал шатлал). K/S = ${nf(KS(), 1)}, ΔE = ${nf(dE(), 2)} ${dE() <= 1 ? "— стандарттай тохирсон." : KS() > KSt() ? "— хэт бараан: өнгөний гүнийг бууруул." : "— цайвар: бэхжилтийг сайжруул (сод, температур, хугацаа)."} Ус: ${wash} × ${+P.lr} л/кг.${g >= 4 ? " Тогтвор хангалттай." : " Дахин угаана."}`);
        if (g >= 4) X.step(5);
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run) { const span = dt * 12; let k = 0; while (k < 40 && S.t < tEnd() - 1e-9) { const h = Math.min(0.25, tEnd() - S.t); step(h); k++; if (k * 0.25 >= span) break; }
        if (S.E10 == null && S.t >= 10) { S.E10 = Ex(); U = clamp((S.E10 - 35) / 40, 0, 1) * (P.dose === "once" ? 1 : 0.35) + (+P.gr > 2.5 ? 0.15 : 0); }
        if (P.dose === "once" && S.t >= +P.ta && S.t < +P.ta + 1) U = Math.min(1, U + 0.004);
        if (S.t - S.last >= 2) { S.last = S.t; rec(); colors(); }
        if (S.t >= tEnd() - 1e-9) { rec(); colors(); done(); } dirty = true; }
      const v = run ? 1 : 0; ropeTx.tex.offset.x -= dt * 0.8 * v; reel.rotation.z -= dt * 4 * v; pump.rotation.y += dt * 8 * v;
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { return [["Хугацаа", nf(S.t, 0), "мин"], ["Температур", nf(S.T, 1), "°C"], ["Шавхалт E", nf(Ex(), 1), "%"], ["Бэхжилт F", nf(Fx(), 1), "%"], ["ΔE", nf(dE(), 2)]]; },
    busy: () => run,
    snap: () => ({ seed, t: S.t, run, w: wash }),
    load(s) {
      if (!s) return; seed = seedOf(s.seed, seed); const t = num(s.t, 0, 0, 200), w = clamp(s.w | 0, 0, 6);
      if (t < S.t - 1e-6) { init(); hist.E.length = hist.F.length = hist.T.length = 0; }
      let g = 0; while (S.t < Math.min(t, tEnd()) - 1e-9 && g++ < 1000) { step(Math.min(0.25, t - S.t)); if (S.E10 == null && S.t >= 10) { S.E10 = Ex(); U = clamp((S.E10 - 35) / 40, 0, 1) * (P.dose === "once" ? 1 : 0.35) + (+P.gr > 2.5 ? 0.15 : 0); } if (S.t - S.last >= 2) { S.last = S.t; hist.E.push([+S.t.toFixed(1), Ex()]); hist.F.push([+S.t.toFixed(1), Fx()]); hist.T.push([+S.t.toFixed(1), S.T]); } }
      run = !!s.run && S.t < tEnd(); wash = w; colors(); dirty = true;
    },
    dispose() { B.free(); },
  };
  init();
  return I;
};

/* ======================= print — нэхмэлийн хэвлэл: ротор/хавтгай тор/дижитал, пастын зуурамтгай, бүртгэл, өртөг ======================= */
M.print = (X) => {
  const P = X.p, B = bag(), g10 = gate(8), EX = 25;
  // өтгөрүүлэгч: K — 1 %-ийн консистенцийн коэффициент мПа·сⁿ, n — урсгалын индекс, k — концентрацийн илтгэгч (сургалтын утга)
  const TH = { alg: { nm: "Натрийн альгинат (реактив хэвлэл)", K: 3000, n: 0.72, k: 1.6 }, syn: { nm: "Синтетик акрилат (пигмент)", K: 1500, n: 0.32, k: 2.2 }, gum: { nm: "Гуар/цардуулын эфир", K: 2200, n: 0.55, k: 1.9 } };
  const MS = { m40: ["40 mesh", 22, 130], m60: ["60 mesh", 16, 105], m80: ["80 mesh", 14, 100], m125: ["125 mesh", 11, 90] }; // [нэр, нээлттэй талбай %, зузаан мкм]
  // систем: v — хурдны муж м/мин, su — өнгө бүрийн бэлтгэл ₮, ink — бэх/паст ₮/м, mh — машины цагийн өртөг ₮/ц (сургалтын)
  const SY = { rot: { n: "Ротор тор", v: [20, 100], su: 450000, ink: 600, mh: 180000 }, flat: { n: "Хавтгай тор", v: [6, 25], su: 250000, ink: 650, mh: 120000 }, dig: { n: "Дижитал бэхэн (олон дамжилт)", v: [1, 6], su: 50000, ink: 3200, mh: 90000 } };
  const COL = ["#dc2626", "#2563eb", "#f59e0b"], sys = () => pickK(SY, P.sys, "rot"), th = () => TH[pickK(TH, P.th, "alg")], ms = () => MS[pickK(MS, P.mesh, "m60")];
  const eta = (g) => { const t = th(); return t.K * Math.pow(+P.c, t.k) * Math.pow(g, t.n - 1); };
  function calc() {
    const s = sys(), v = clamp(+P.v, SY[s].v[0], SY[s].v[1]), m = ms();
    if (s === "dig") return { s, v, dig: true, ep: 8, er: 8, dep: 14, pen: 35, bleed: 0.08, ks: 95 };
    const ep = eta(100 * v), er = eta(0.1), vth = m[1] / 100 * m[2], te = 1 / (1 + ep / (2000 * +P.sq / 3)), dep = vth * 1.1 * (2 + 2 * +P.sq / 5) * te;
    const pen = clamp(100 * dep / 60 / (1 + er / 40000), 0, 100), bleed = 0.05 + 4 * (dep / 60) * Math.pow(1000 / er, 0.75), ks = dep / 40 * (1 - 0.5 * pen / 100) * 100;
    return { s, v, ep, er, vth, dep, pen, bleed, ks };
  }
  let seed = 1, off = [[0, 0], [0, 0], [0, 0]], dyn = [0, 0, 0], prog = 0, run = 0, dirty = true, redo = true, chartM = "visc";
  function genOff() { const r = rng(seed); off = [[0, 0], [0.8 * (r() * 2 - 1), 0.6 * (r() * 2 - 1)], [0.8 * (r() * 2 - 1), 0.6 * (r() * 2 - 1)]]; dyn = [0, r() < 0.5 ? -1 : 1, r() < 0.5 ? -1 : 1]; }
  const corr = (i) => (i === 1 ? [+P.s2x, +P.s2y] : i === 2 ? [+P.s3x, +P.s3y] : [0, 0]);
  function mis(i) { const c0 = calc(); if (c0.dig) return [0.03, 0.02]; const c = corr(i); return [off[i][0] - c[0] + dyn[i] * 0.004 * c0.v, off[i][1] - c[1]]; }
  const misMax = () => Math.max(Math.hypot(...mis(1)), Math.hypot(...mis(2)));

  /* ---- 3D: резинэн туузан конвейер, 3 ротор тор (эсвэл хавтгай тор, дижитал толгой), хатаагч, бүртгэлийн камер, Брукфилд ---- */
  X.add(X.rbox(11, 1.3, 2.6, 0.08, "#334155", { m: 0.3 }), -1.5, 0, 0); [-6.8, 3.8].forEach((x) => { const r0 = rod(X, 0.35, 2.4, "#64748b"); r0.position.set(x, 1.3, 0); X.g.add(r0); });
  const belt = X.box(10.6, 0.04, 2.3, "#1f2937", { r: 0.9 }); X.add(belt, -1.5, 1.3, 0);
  const fab = cplane(X, B, 10.4, 1.9, 1024, 256); fab.mesh.rotation.x = -Math.PI / 2; X.add(fab.mesh, -1.5, 1.36, 0); fab.tex.wrapS = T.RepeatWrapping; X.tag(fab.mesh, "Хэвлэж буй даавуу (давталт 640 мм, бүртгэлийн алдааг ×25 томруулж харуулав)");
  const SXp = [-4.6, -3.0, -1.4], rots = [], flats = [];
  const meshT = cplane(X, B, 1, 1, 128, 128); { const c = meshT.c; c.fillStyle = "#d1d5db"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#475569"; for (let y = 0; y < 128; y += 6) for (let x = (y / 6) % 2 ? 3 : 0; x < 128; x += 6) c.fillRect(x, y, 3, 3); meshT.tex.wrapS = meshT.tex.wrapT = T.RepeatWrapping; meshT.tex.repeat.set(4, 6); meshT.tex.needsUpdate = true; }
  SXp.forEach((x, i) => {
    const g = new T.Group(); g.position.set(x, 1.68, 0); X.g.add(g); const cy = new T.Mesh(B(new T.CylinderGeometry(0.32, 0.32, 2.0, 32, 1, true)), meshT.mat); cy.rotation.x = Math.PI / 2; g.add(cy);
    const sq = rod(X, 0.06, 2.0, COL[i], "z", { m: 0.3 }); sq.position.y = -0.18; g.add(sq); const end = rod(X, 0.36, 0.06, COL[i], "z", { m: 0.3 }); end.position.z = 1.02; g.add(end); rots.push(g); X.tag(g, `Ротор тор ${i + 1} (${["улаан", "хөх", "шар"][i]}): дотор нь ракель (squeegee)`);
    const fg = new T.Group(); fg.position.set(x, 1.45, 0); X.g.add(fg); [[0, -1.0], [0, 1.0]].forEach(([, z]) => fg.add(at(X.box(1.3, 0.1, 0.1, COL[i]), 0, 0, z))); [-0.6, 0.6].forEach((dx) => fg.add(at(X.box(0.1, 0.1, 2.0, COL[i]), dx, 0, 0)));
    fg.add(at(new T.Mesh(B(new T.PlaneGeometry(1.1, 1.9)), meshT.mat), 0, 0.02, 0)); fg.children[fg.children.length - 1].rotation.x = -Math.PI / 2; flats.push(fg); X.tag(fg, `Хавтгай тор ${i + 1}`);
  });
  const gan = new T.Group(); X.add(gan, -3.0, 0, 0); gan.add(at(X.box(0.2, 2.6, 0.2, "#475569"), 0, 1.3, -1.4)); gan.add(at(X.box(0.2, 2.6, 0.2, "#475569"), 0, 1.3, 1.4)); gan.add(at(X.box(0.3, 0.2, 3.0, "#64748b"), 0, 2.6, 0));
  const ph = X.rbox(0.6, 0.35, 0.5, 0.04, "#0f172a", { m: 0.4 }); gan.add(ph); X.tag(gan, "Дижитал хэвлэх толгой (piezo, CMYK)");
  const dry = X.rbox(2.2, 1.6, 2.6, 0.06, "#e5e7eb", { r: 0.5 }); X.add(dry, 2.6, 1.3, 0); const glow = X.box(1.8, 0.05, 2.2, B(mtl(X, "#7f1d1d", { e: "#ef4444", ei: 0.6 }))); X.add(glow, 2.6, 1.45, 0); X.tag(dry, "Хатаагч / бэхжүүлэгч (пигмент 150 °C, 3 мин)");
  const cam = X.box(0.3, 0.3, 0.4, "#111827"); X.add(cam, 0.6, 2.4, 0.6); X.tag(cam, "Бүртгэлийн камер — тэмдгийн шилжилтийг уншина");
  const bk = X.vessel("beaker", { r: 0.5, h: 1.0, color: "#fca5a5", level: 0.8, op: 0.95 }); X.add(bk.g, 5.6, 0, 1.2);
  const bst = X.stand(4); X.add(bst.g, 6.6, 0, 1.6); const bm = X.rbox(0.8, 0.9, 0.7, 0.06, "#f59e0b", { r: 0.5 }); X.add(bm, 5.6, 2.4, 1.2); const spn = X.cyl(0.04, 0.04, 1.6, "#cbd5e1", { m: 0.9 }); X.add(spn, 5.6, 0.8, 1.2); X.tag(bm, "Брукфилдийн зуурамтгай хэмжигч (RV, шпиндель №6)");
  const { g: sg, scr } = stand(X, 4.4, 2.6, 0.3, { px: 1024 }); X.add(sg, -1.5, 0, -2.6);

  function design() {
    const c = fab.c, c0 = calc(), W = 1024, H = 256, k = W / 1280; // 1024 px = 1280 мм (2 давталт)
    c.fillStyle = "#f8f5ec"; c.fillRect(0, 0, W, H); const alpha = c0.dig ? 1 : clamp(1 - 0.4 * c0.pen / 100, 0.45, 1);
    for (let i = 0; i < 3; i++) { const [mx, my] = mis(i), dx = mx * EX * k, dy = my * EX * k; c.save(); c.globalAlpha = alpha; c.fillStyle = COL[i]; c.shadowColor = COL[i]; c.shadowBlur = Math.min(24, c0.bleed * EX * k * 0.8);
      for (let rpt = 0; rpt < 2; rpt++) for (let q = 0; q < 3; q++) { const x0 = rpt * 512 + 90 + q * 160 + dx, y0 = 70 + (q % 2) * 110 + dy;
        const blob = (x, y, a, b, r0) => { c.beginPath(); c.ellipse(x, y, a, b, r0, 0, TAU); c.fill(); };
        if (i === 0) { for (let p = 0; p < 6; p++) blob(x0 + 26 * Math.cos(p), y0 + 26 * Math.sin(p), 18, 10, p); } else if (i === 1) { blob(x0 - 40, y0 + 34, 30, 10, -0.6); blob(x0 + 42, y0 - 30, 28, 9, -0.6); } else blob(x0, y0, 12, 12, 0); }
      c.restore(); c.strokeStyle = COL[i]; c.lineWidth = 2; const rx = 1000 + dx * 0.4, ry = 24 + dy * 0.4; c.beginPath(); c.moveTo(rx - 14, ry); c.lineTo(rx + 14, ry); c.moveTo(rx, ry - 14); c.lineTo(rx, ry + 14); c.stroke(); }
    fab.tex.needsUpdate = true;
  }
  function draw() {
    const c0 = calc(), s = SY[c0.s];
    scr.set((c, W, H) => {
      txt(c, `${s.n} · ${c0.dig ? "бэх 8 мПа·с" : th().nm + " " + nf(+P.c, 1) + " %"} · ${nf(c0.v, 0)} м/мин${c0.v !== +P.v ? " (хязгаарлав)" : ""}`, 18, 26, { f: F(20), c: "#e2e8f0", mw: W - 36 });
      kv(c, [["η хэвлэх (γ̇ ≈ 100·v) / тайван (0.1 с⁻¹)", c0.dig ? "8 / 8 мПа·с" : `${grp(c0.ep)} / ${grp(c0.er)} мПа·с`], ["Тор: онолын эзэлхүүн", c0.dig ? "—" : `${ms()[0]}: ${nf(c0.vth, 1)} см³/м²`], ["Пастын хэмжээ / нэвчилт", `${nf(c0.dep, 0)} г/м² / ${nf(c0.pen, 0)} %`],
        ["Тархалт (ирмэг)", `${nf(c0.bleed, 2)} мм`, c0.bleed > 0.3 ? "#f87171" : "#4ade80"], ["Өнгөний гарц K/S (харьц.)", `${nf(c0.ks, 0)} %`], ["Бүртгэлийн алдаа 2 / 3", `${nf(Math.hypot(...mis(1)), 2)} / ${nf(Math.hypot(...mis(2)), 2)} мм`, misMax() > 0.3 ? "#f87171" : misMax() > 0.2 ? "#fbbf24" : "#4ade80"]], 18, 66, W - 36, 34);
      const cx = W - 150, cy = H - 70; c.strokeStyle = "#334155"; c.strokeRect(cx - 120, cy - 60, 240, 120); txt(c, "тэмдэг ×100", cx - 115, cy - 48, { f: F(15, 600), c: "#94a3b8" });
      for (let i = 0; i < 3; i++) { const [mx, my] = mis(i), x = cx + mx * 100, y = cy + my * 100; c.strokeStyle = COL[i]; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x + 30, y); c.moveTo(x, y - 30); c.lineTo(x, y + 30); c.stroke(); }
    });
  }
  function visc() { X.chartCfg({ x: "Шпинделийн эргэлт, эрг/мин", y: "η, мПа·с", type: "both", series: [{ n: th().nm, c: "#7c3aed" }], lines: [] }); const pts = []; for (const rpm of [2.5, 5, 10, 20, 50, 100]) pts.push([rpm, Math.round(eta(0.21 * rpm))]); X.plotSet(0, pts); chartM = "visc"; return pts; }
  function cost() {
    X.chartCfg({ x: "Захиалгын урт, м", y: "Өртөг, ₮/м", type: "line", series: Object.keys(SY).map((k, i) => ({ n: SY[k].n, c: ["#2563eb", "#16a34a", "#f59e0b"][i] })), lines: [] }); chartM = "cost";
    const nc = +P.nc, cpm = (k, Lm) => { const s = SY[k], vm = (s.v[0] + s.v[1]) / 2; return (s.su * (k === "dig" ? 1 : nc)) / Lm + s.ink + s.mh / (vm * 60); };
    Object.keys(SY).forEach((k, i) => { const pts = []; for (let Lm = 100; Lm <= 6000; Lm += 100) pts.push([Lm, Math.round(cpm(k, Lm))]); X.plotSet(i, pts); });
    const cr = cpm("rot", 1e9), cd = cpm("dig", 1e9), Ls = (SY.rot.su * nc - SY.dig.su) / Math.max(1, cd - cr); return { Ls, cr, cd };
  }
  const I = {
    title: "Нэхмэлийн хэвлэл: ротор ба хавтгай тор, дижитал хэвлэл — пастын зуурамтгай, нэвчилт, өнгө бүртгэл, өртөг",
    goal: "Ротор тор, хавтгай тор ба дижитал хэвлэлийг харьцуулан: өтгөрүүлэгчийн <b>псевдопластик зуурамтгай</b>-г Брукфилдээр хэмжих, торны нүх ба ракелийн даралтаар <b>пастын хэмжээ, нэвчилт, ирмэгийн тархалт</b>-ыг тооцох, 3 өнгийн <b>бүртгэлийн тэмдгийг</b> камераар уншиж торны байрлалыг залруулж алдааг ≤ 0.2 мм болгох, захиалгын уртаас хамааран <b>нэгж өртөг ба тэнцэх цэг</b>-ийг олох.",
    kit: ["Ротор хэвлэх машин (640 мм давталт), никель ротор тор 40–125 mesh", "Хавтгай торны машин, дижитал piezo хэвлэгч", "Брукфилдийн RV зуурамтгай хэмжигч, шпиндель", "Бүртгэлийн камер, өнгө хэмжигч (K/S)"],
    theory: "<p><b>Паст</b> — псевдопластик: η = K·γ̇<sup>n−1</sup> (n &lt; 1). Тор дотуур ракелийн доор γ̇ ≈ 10³–10⁴ с⁻¹ үед зуурамтгай бага → нүхээр сайн гарна; даавуунд буусны дараа (γ̇ → 0) зуурамтгай өндөр → капилляраар тархахгүй, ирмэг хурц. Синтетик өтгөрүүлэгч (n ≈ 0.3) энэ хоёр шаардлагыг хамтад нь хангана.</p>" +
      "<p><b>Пастын хэмжээ:</b> онолын эзэлхүүн = нээлттэй талбай·торны зузаан (см³/м²); дамжуулалт ≈ 1/(1 + η<sub>хэвлэх</sub>/η<sub>ref</sub>) — ракелийн даралтаар η<sub>ref</sub> өснө. Нэвчилт их бол урд талын өнгө (K/S) буурна; тархалт ∝ хэмжээ·√(1/η<sub>тайван</sub>) — сургалтын хамаарал.</p>" +
      "<p><b>Бүртгэл:</b> өнгө бүрийн тор эхний өнгөнөөс (dx, dy) шилжинэ: тогтмол (суурилуулалт) + динамик (туузны суналт ∝ хурд). Хүлцэл: нарийн хээ ≤ 0.2 мм, энгийн ≤ 0.3 мм. <b>Өртөг</b>/м = бэлтгэл·өнгө/урт + паст/бэх + машины цаг/хурд; тэнцэх цэг L* = (S<sub>ротор</sub>·n − S<sub>диж</sub>)/(c<sub>диж</sub> − c<sub>ротор</sub>).</p>",
    safety: "Ротор тор, туузны хавчих цэгт гар бүү хүргэ; ракелийн соронзон даралтыг унтраасны дараа торыг солих; хатаагчийн гадаргуу халуун (150 °C); пигментийн байгаль орчинд — өтгөрүүлэгч, бэхийн хаягдлыг тусад нь цуглуулах; уусгагчгүй угаагч.",
    steps: ["Хэвлэх систем, өтгөрүүлэгч, концентрацийг сонгоно", "Брукфилдээр пастын зуурамтгайн муруйг хэмжинэ", "Тор, ракелийн даралт, хурдыг тохируулж хэвлэнэ", "Нэвчилт, тархалт, өнгөний гарцыг үнэлнэ", "Бүртгэлийн тэмдгийг уншиж тор 2, 3-ыг залруулна", "Захиалгын уртаар өртгийг харьцуулж дүгнэнэ"],
    params: [
      { k: "sys", n: "Хэвлэх систем", opts: Object.keys(SY).map((k) => [k, SY[k].n]), v: "rot" },
      { k: "th", n: "Өтгөрүүлэгч", opts: Object.keys(TH).map((k) => [k, TH[k].nm]), v: "alg" },
      { k: "c", n: "Өтгөрүүлэгчийн концентрац", u: "%", min: 1, max: 5, step: 0.1, v: 3 },
      { k: "mesh", n: "Ротор тор", opts: Object.keys(MS).map((k) => [k, MS[k][0]]), v: "m60" },
      { k: "sq", n: "Ракелийн даралт (соронз)", min: 1, max: 5, step: 0.5, v: 3 },
      { k: "v", n: "Хэвлэх хурд", u: "м/мин", min: 1, max: 100, step: 1, v: 40 },
      { k: "s2x", n: "Тор 2 залруулга X", u: "мм", min: -1.5, max: 1.5, step: 0.05, v: 0 }, { k: "s2y", n: "Тор 2 залруулга Y", u: "мм", min: -1.5, max: 1.5, step: 0.05, v: 0 },
      { k: "s3x", n: "Тор 3 залруулга X", u: "мм", min: -1.5, max: 1.5, step: 0.05, v: 0 }, { k: "s3y", n: "Тор 3 залруулга Y", u: "мм", min: -1.5, max: 1.5, step: 0.05, v: 0 },
      { k: "nc", n: "Өнгөний тоо (өртөгт)", min: 1, max: 8, step: 1, v: 4 },
    ],
    actions: [{ k: "print", n: "Хэвлэх", pri: true, icon: "play" }, { k: "visc", n: "Брукфилд хэмжилт", icon: "drop" }, { k: "reg", n: "Бүртгэлийн тэмдэг унших", icon: "eye" }, { k: "auto", n: "Автомат залруулга", icon: "check" }, { k: "cost", n: "Өртгийн харьцуулалт", icon: "board" }],
    chart: { x: "Шпинделийн эргэлт, эрг/мин", y: "η, мПа·с", type: "both", series: [{ n: "Паст", c: "#7c3aed" }] },
    cols: ["Систем", "Паст / тор", "η хэвлэх, мПа·с", "Паст, г/м²", "Нэвчилт, %", "Тархалт, мм", "Бүртгэл max, мм", "Дүгнэлт"],
    view: { pos: [0, 7.4, 14.2], target: [-0.2, 1.6, 0] },
    reset() { seed = newSeed(); genOff(); prog = 0; run = 0; X.clearRows(); X.result(null); X.plotClear(); visc(); redo = true; dirty = true; },
    onParam(k) { if (k === "th" || k === "c") { if (chartM === "visc") visc(); } if (k === "nc" && chartM === "cost") cost(); X.step(k === "sys" || k === "th" || k === "c" ? 0 : k === "mesh" || k === "sq" || k === "v" ? 2 : k === "nc" ? 5 : 4); redo = true; dirty = true; },
    onAction(k) {
      if (k === "visc") { const pts = visc(), fit = lsq(pts.map((p) => Math.log(p[0])), pts.map((p) => Math.log(p[1]))); X.step(1); X.result(`<b>Брукфилд</b> (${th().nm}, ${nf(+P.c, 1)} %): 2.5 эрг/мин-д ${grp(pts[0][1])} мПа·с → 100 эрг/мин-д ${grp(pts[5][1])} мПа·с; log η – log N шулууны налуу ${nf(fit.k, 3)} → урсгалын индекс n = 1 + налуу = <b>${nf(1 + fit.k, 2)}</b>. Псевдопластик чанар (n бага) хэвлэх үед паст амархан урсаж, даавуун дээр хурц ирмэгтэй үлдэхийг хангана.`); }
      else if (k === "print") { run = 3; X.step(2); }
      else if (k === "reg" || k === "auto") {
        const r = rng(seed ^ 0xabc ^ Math.round(+P.v)), m2 = mis(1).map((v) => v + 0.02 * r.g()), m3 = mis(2).map((v) => v + 0.02 * r.g());
        if (k === "auto") { if (calc().dig) { X.note("Дижитал хэвлэлд тор байхгүй — бүртгэл толгойн тохиргоогоор", true); return; }
          const q = (v) => Math.round(clamp(v, -1.5, 1.5) / 0.05) * 0.05; X.setParam("s2x", +q(+P.s2x + m2[0]).toFixed(2)); X.setParam("s2y", +q(+P.s2y + m2[1]).toFixed(2)); X.setParam("s3x", +q(+P.s3x + m3[0]).toFixed(2)); X.setParam("s3y", +q(+P.s3y + m3[1]).toFixed(2)); redo = true; }
        X.step(4); X.result(`<b>Бүртгэлийн тэмдэг</b> (камер, ±0.02 мм): тор 2 → dx ${nf(m2[0], 2)}, dy ${nf(m2[1], 2)} мм; тор 3 → dx ${nf(m3[0], 2)}, dy ${nf(m3[1], 2)} мм. ${k === "auto" ? "Залруулгыг автоматаар оруулав — хурдтай холбоотой динамик шилжилт (туузны суналт) хурд өөрчлөгдөхөд дахин гарна." : "Залруулахдаа тор 2, 3-ын X/Y-д эдгээр утгыг нэм (эсвэл «Автомат залруулга»)."}`);
      } else if (k === "cost") { const c = cost(); X.step(5); X.result(`<b>Өртөг</b> (${+P.nc} өнгө): урт захиалгад ротор ≈ ${grp(c.cr)} ₮/м, дижитал ≈ ${grp(c.cd)} ₮/м. Тэнцэх цэг <b>≈ ${grp(c.Ls)} м</b> — үүнээс богино захиалгыг (дээж, жижиг цуврал) дижиталаар, урт цувралыг ротороор хэвлэх нь хэмнэлттэй. Хавтгай тор дунд зэргийн урттай, олон өнгөтэй, том давталттай хээнд.`); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const s = sys(), c0 = calc();
      rots.forEach((g) => (g.visible = s === "rot")); flats.forEach((g) => (g.visible = s === "flat")); gan.visible = s === "dig";
      if (redo) { redo = false; design(); }
      if (run > 0) { run = Math.max(0, run - dt); prog += dt;
        if (run === 0) { const v = !c0.dig && c0.bleed > 0.3 ? "тархалт их" : misMax() > 0.3 ? "бүртгэл зөрсөн" : c0.pen < 20 ? "нэвчилт бага" : "тэнцсэн";
          X.row([SY[s].n, c0.dig ? "бэх" : `${th().nm.split(" (")[0]} ${nf(+P.c, 1)} % / ${ms()[0]}`, c0.dig ? "8" : grp(c0.ep), nf(c0.dep, 0), nf(c0.pen, 0), nf(c0.bleed, 2), nf(misMax(), 2), v]); X.step(3);
          X.result(`<b>Хэвлэлт:</b> ${nf(c0.dep, 0)} г/м² паст, нэвчилт ${nf(c0.pen, 0)} %, ирмэгийн тархалт ${nf(c0.bleed, 2)} мм, бүртгэлийн хамгийн их алдаа ${nf(misMax(), 2)} мм → <b>${v}</b>. ${!c0.dig && c0.bleed > 0.3 ? "Тайван үеийн зуурамтгай бага — концентрацийг өсгөх эсвэл синтетик өтгөрүүлэгч хэрэглэ. " : ""}${!c0.dig && c0.pen > 80 ? "Хэт нэвчилт урд талын өнгийг цайруулна — нарийн тор, бага даралт. " : ""}`); } }
      const sp = run > 0 ? c0.v / 40 : 0; fab.tex.offset.x -= dt * 0.12 * sp; rots.forEach((g) => (g.rotation.z -= dt * 3 * sp)); flats.forEach((g, i) => (g.position.y = 1.45 + (run > 0 ? 0.25 * Math.max(0, Math.sin(prog * 3 + i)) : 0.3)));
      ph.position.set(0, 2.35, run > 0 ? 1.0 * Math.sin(prog * 2.5) : 0); spn.rotation.y += dt * (chartM === "visc" ? 6 : 0);
      if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const c0 = calc(); return [["η хэвлэх", c0.dig ? "8" : grp(c0.ep), "мПа·с"], ["Паст", nf(c0.dep, 0), "г/м²"], ["Нэвчилт", nf(c0.pen, 0), "%"], ["Тархалт", nf(c0.bleed, 2), "мм"], ["Бүртгэл max", nf(misMax(), 2), "мм"]]; },
    busy: () => run > 0,
    snap: () => ({ seed }),
    load(s) { if (!s) return; const ns = seedOf(s.seed, seed); if (ns !== seed) { seed = ns; genOff(); } redo = true; dirty = true; },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= qc — 4 онооны систем (ASTM D5430): шалгах машин, согогийн оноо, ороомгийн зэрэг ======================= */
M.qc = (X) => {
  const P = X.p, B = bag(), g10 = gate(10), NR = 10, VIEW = 2.4, YD = 0.9144;
  // k: len — уртаар оноо, hole — нүх, full — бүтэн өргөнөөр (4), cont — уртын дагуу үргэлжилсэн (ярд бүрд 4); L — урт см; pd — илрэх магадлал (8 м/мин-д); w — давтамжийн жин
  const DT = {
    slub: { n: "Зангилаа, бүдүүн хэсэг", k: "len", L: [1, 6], pd: 0.85, w: 0.25, c: "#57534e" }, mpick: { n: "Хөндлөн утас дутуу (mispick)", k: "len", L: [10, 150], pd: 0.9, w: 0.15, c: "#a8a29e" },
    float: { n: "Хөвөлт", k: "len", L: [3, 20], pd: 0.8, w: 0.15, c: "#44403c" }, hole: { n: "Нүх", k: "hole", L: [0.3, 4], pd: 0.95, w: 0.1, c: "#0f172a" },
    stain: { n: "Тосон толбо", k: "len", L: [1, 12], pd: 0.75, w: 0.15, c: "#a16207" }, barre: { n: "Өнгөний зураас (barré)", k: "full", L: [0, 0], pd: 0.7, w: 0.08, c: "#64748b" },
    bend: { n: "Гол утас тасарсан (уртын дагуу)", k: "cont", L: [30, 300], pd: 0.92, w: 0.12, c: "#334155" },
  };
  const DK = Object.keys(DT);
  const ptsOf = (d) => { const t = DT[d.t], Lin = d.L / 2.54; if (t.k === "hole") return Lin <= 1 ? 2 : 4; if (t.k === "full") return 4; if (t.k === "cont") return 4 * Math.ceil(d.L / (YD * 100)); return Lin <= 3 ? 1 : Lin <= 6 ? 2 : Lin <= 9 ? 3 : 4; };
  let seed = 1, rolls = [], cur = null, nDone = 0, dirty = true, redraw = true;
  function genRoll(i) {
    const r = rng(seed ^ ((i + 1) * 0x9e3779b1)), Lr = +P.len * (0.96 + 0.08 * r()), w = +P.w, rate = +P.dr * (0.45 + 1.2 * r()), n = Math.min(120, Math.round(rate * Lr / 100 + r.g() * Math.sqrt(rate * Lr / 100))), ds = [];
    for (let k = 0; k < Math.max(0, n); k++) { let u = r(), t = DK[0]; for (const q of DK) { u -= DT[q].w; if (u <= 0) { t = q; break; } }
      const T0 = DT[t], L = T0.k === "full" ? w : Math.exp(lerp(Math.log(Math.max(0.2, T0.L[0])), Math.log(T0.L[1]), r()));
      ds.push({ id: k, t, pos: 0.5 + r() * (Lr - 1), x: T0.k === "full" ? w / 2 : 5 + r() * (w - 10), L, found: false, seen: false, man: false }); }
    ds.sort((a, b) => a.pos - b.pos); return { i, Lr, w, ds, done: false, res: null };
  }
  function genLot() { rolls = Array.from({ length: NR }, (_, i) => genRoll(i)); cur = null; nDone = 0; }
  function score(R, all) {
    const yp = new Map(); for (const d of R.ds) { if (!all && !d.found) continue; const p = ptsOf(d), y0 = Math.floor(d.pos / YD);
      if (DT[d.t].k === "cont") { const ny = Math.ceil(d.L / (YD * 100)); for (let y = y0; y < y0 + ny; y++) yp.set(y, 4); } else yp.set(y0, Math.min(4, (yp.get(y0) || 0) + p)); }
    let pts = 0; for (const v of yp.values()) pts += v; const yd = R.Lr / YD, win = R.w / 2.54;
    return { pts, p100y: pts * 3600 / (yd * win), p100m: pts * 100 / (R.Lr * R.w / 100), n: all ? R.ds.length : R.ds.filter((d) => d.found).length };
  }
  const grade = (v) => (v <= 20 ? "A" : v <= 40 ? "B" : "C");
  const pDet = (d) => { const t = DT[d.t]; return P.ins === "cam" ? Math.min(0.99, t.pd + 0.08) : t.pd * clamp(1.15 - 0.025 * +P.v, 0.3, 1); };

  /* ---- 3D: шалгах машин (гэрэлтэй хазгай самбар), задлах ба ороох булнууд, метр тоолуур, ороомгийн багц ---- */
  [-2.1, 2.1].forEach((x) => X.add(X.rbox(0.25, 5.2, 2.6, 0.05, "#334155", { m: 0.4 }), x, 0, -0.6));
  const brd = new T.Group(); X.add(brd, 0, 3.0, -0.4); brd.rotation.x = -0.45;
  const lit = X.box(3.9, 2.9, 0.05, B(mtl(X, "#f8fafc", { e: "#ffffff", ei: 0.55 }))); lit.position.set(0, -1.45, -0.08); brd.add(lit);
  const fab = cplane(X, B, 3.6, 2.8, 512, 512, { e: "#ffffff", ei: 0.25 }); brd.add(fab.mesh); X.tag(fab.mesh, "Шалгаж буй даавуу — дарж согог тэмдэглэнэ (улаан шугамын орчимд)", () => mark());
  const line = X.box(3.8, 0.03, 0.03, B(mtl(X, "#ef4444", { e: "#ef4444", ei: 1 }))); line.position.set(0, -0.03, 0.04); brd.add(line);
  const unw = rod(X, 0.6, 3.6, "#93c5fd", "x", { m: 0, r: 0.8 }); unw.position.set(0, 0.9, -1.3); X.g.add(unw); X.tag(unw, "Задлах ороомог");
  const tup = rod(X, 0.2, 3.6, "#93c5fd", "x", { m: 0, r: 0.8 }); tup.position.set(0, 4.6, 0.3); X.g.add(tup); X.tag(tup, "Ороох ороомог");
  const mc = X.device({ w: 1.2, h: 0.6, d: 0.5, color: "#1f2937", screen: { w: 0.95, h: 0.36, y: 0.32, bg: "#0b1220", fg: "#fde68a", px: 256 } }); X.add(mc.g, 2.9, 2.8, 0.2); X.tag(mc.g, "Метр тоолуур, хурд");
  const lot = imesh(X, B(new T.CylinderGeometry(0.42, 0.42, 1.8, 20).rotateZ(Math.PI / 2)), B(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 })), NR); X.tag(lot, "Багцын ороомгууд: саарал — шалгаагүй, ногоон A, шар B, улаан C");
  const cG = { "": X.col("#cbd5e1"), A: X.col("#22c55e"), B: X.col("#facc15"), C: X.col("#ef4444") };
  const { g: sg, scr } = stand(X, 4.0, 2.7, 0.3, { px: 1024 }); X.add(sg, -5.0, 0, -0.6); sg.rotation.y = 0.3;
  const [bcv, bcx] = canvas(256, 256); weaveDraw(bcx, 0, 0, 256, 256, wvOf("tw21"), "#e2e8f0", "#f8fafc", 8);

  function lotUpd() { for (let i = 0; i < NR; i++) { put(lot, i, 4.0 + (i % 2) * 2.0, 0.42, -1.8 + Math.floor(i / 2) * 0.9); lot.setColorAt(i, cG[rolls[i]?.res ? grade(rolls[i].res.p100y) : ""]); } lot.instanceMatrix.needsUpdate = true; if (lot.instanceColor) lot.instanceColor.needsUpdate = true; }
  function drawFab() {
    const c = fab.c, W = 512, H = 512, pos = cur ? cur.pos : 0, R = cur ? rolls[cur.r] : rolls[0], oy = ((pos / VIEW * H) % 256 + 256) % 256;
    for (let y = -256; y < H + 256; y += 256) for (let x = 0; x < W; x += 256) c.drawImage(bcv, x, y + oy);
    if (R) for (const d of R.ds) { const dy = (pos - d.pos) / VIEW * H; if (Math.abs(dy) > H / 2 + 120) continue; const y = H / 2 + dy, x = d.x / R.w * W, t = DT[d.t], s = W / R.w;
      c.fillStyle = c.strokeStyle = t.c;
      if (t.k === "hole") { c.beginPath(); c.arc(x, y, Math.max(3, d.L * s / 2), 0, TAU); c.fill(); }
      else if (t.k === "full") { c.globalAlpha = 0.35; c.fillRect(0, y - 5, W, 10); c.globalAlpha = 1; }
      else if (t.k === "cont") { c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - d.L / 100 / VIEW * H); c.stroke(); }
      else if (d.t === "stain") { c.globalAlpha = 0.6; c.beginPath(); c.ellipse(x, y, Math.max(3, d.L * s / 2), Math.max(3, d.L * s / 3), 0.4, 0, TAU); c.fill(); c.globalAlpha = 1; }
      else if (d.t === "mpick") { c.lineWidth = 3; c.beginPath(); c.moveTo(x - d.L * s / 2, y); c.lineTo(x + d.L * s / 2, y); c.stroke(); }
      else { c.lineWidth = d.t === "slub" ? 6 : 3; c.beginPath(); c.moveTo(x, y - Math.max(3, d.L * s / 2)); c.lineTo(x, y + Math.max(3, d.L * s / 2)); c.stroke(); }
      if (d.found) { c.fillStyle = d.man ? "#22c55e" : "#facc15"; c.fillRect(W - 26, y - 8, 22, 16); } }
    fab.tex.needsUpdate = true;
  }
  function draw() {
    const R = cur ? rolls[cur.r] : null, sF = R ? score(R, false) : null;
    scr.set((c, W, H) => {
      txt(c, `4 онооны систем (ASTM D5430) · ${P.ins === "cam" ? "камер (AI)" : "шалгагч"} · ${+P.v} м/мин`, 18, 26, { f: F(21), c: "#e2e8f0", mw: W - 36 });
      const y = kv(c, [["Ороомог", R ? `№${R.i + 1}: ${nf(cur.pos, 1)} / ${nf(R.Lr, 1)} м × ${R.w} см` : "«Ороомог шалгах»"], ["Илэрсэн согог / оноо", sF ? `${sF.n} / ${sF.pts}` : "—"], ["Оноо / 100 yd² (100 м²)", sF ? `${nf(sF.p100y * Math.min(1, R.Lr / Math.max(1, cur.pos)), 1)} (${nf(sF.p100m * Math.min(1, R.Lr / Math.max(1, cur.pos)), 1)})` : "—"],
        ["Шалгасан ороомог", `${nDone} / ${NR}`]], 18, 64, W - 36, 34);
      const ys = []; rolls.forEach((q, i) => { if (q.res) ys.push([i + 1, q.res.p100y]); }); mini(c, 18, y + 4, W - 36, H - y - 14, [{ pts: ys, c: "#38bdf8", dot: 7 }], [0, NR + 1], [0, 80], { hl: [{ y: 40, c: "#ef4444" }, { y: 20, c: "#22c55e" }], xl: "ороомог", yl: "оноо/100 yd²" });
    });
    mc.scr?.set(cur ? [`${nf(cur.pos, 1)} м`, `${+P.v} м/мин`] : ["0.0 м", "зогссон"]);
  }
  function startRoll() { const k = rolls.findIndex((q) => !q.done); if (k < 0) { X.note("Бүх ороомог шалгагдсан — «Багцын шийдвэр»", true); return; } cur = { r: k, pos: 0, run: true }; X.step(1); redraw = true; }
  function mark() {
    if (!cur) { X.note("Эхлээд ороомгийг шалгаж эхлүүл", true); return; } const R = rolls[cur.r]; let best = null;
    for (const d of R.ds) if (!d.found && Math.abs(d.pos - cur.pos) < 0.5 && (!best || Math.abs(d.pos - cur.pos) < Math.abs(best.pos - cur.pos))) best = d;
    if (!best) { X.note("Улаан шугамын орчимд (±0.5 м) тэмдэглээгүй согог алга", true); return; } best.found = best.man = best.seen = true; X.step(2); X.note(`${DT[best.t].n}, ${nf(best.L, 1)} см → ${ptsOf(best)} оноо`); redraw = true; dirty = true;
  }
  function finishRoll() {
    const R = rolls[cur.r], sF = score(R, false), sT = score(R, true); R.done = true; R.res = sF; nDone++;
    X.row([R.i + 1, nf(R.Lr, 1), R.w, `${sF.n} / ${sT.n}`, sF.pts, nf(sF.p100y, 1), nf(sF.p100m, 1), grade(sF.p100y)]); X.plot(0, R.i + 1, +sF.p100y.toFixed(2)); X.plot(1, R.i + 1, +sT.p100y.toFixed(2)); X.step(3);
    X.result(`<b>Ороомог №${R.i + 1}</b> (${nf(R.Lr, 1)} м × ${R.w} см = ${nf(R.Lr / YD, 1)} yd × ${nf(R.w / 2.54, 1)} in): оноо ${sF.pts} → <b>${nf(sF.p100y, 1)} оноо/100 yd²</b> (${nf(sF.p100m, 1)}/100 м²) → зэрэг <b>${grade(sF.p100y)}</b>. Бодит ${sT.n} согогоос ${sF.n} илэрсэн (${nf(sF.n / Math.max(1, sT.n) * 100, 0)} %); бодит оноо ${nf(sT.p100y, 1)}. ${sT.p100y > 40 && sF.p100y <= 40 ? "<b>Анхаар:</b> дутуу илрүүлснээс муу ороомог тэнцсэн — хурдыг бууруул." : ""}`);
    cur = null; lotUpd(); redraw = true;
  }
  const I = {
    title: "Текстилийн чанарын хяналт: 4 онооны систем, согогийн ангилал, ороомгийн зэрэг ба багцын шийдвэр",
    goal: "Даавуу шалгах машин дээр ороомгийг гэрэлтэй самбараар гүйлгэж <b>согогийг илрүүлэх, ангилах</b> (зангилаа, хөндлөн утас дутуу, хөвөлт, нүх, толбо, өнгөний зураас, гол утас тасрах), <b>ASTM D5430 4 онооны</b> дүрмээр оноо өгөх (ярдад ≤ 4), <b>оноо/100 yd²</b> ба 100 м²-ийг тооцож ороомгийн <b>зэрэг</b> тогтоох; шалгах хурд ба аргын (хүн, камер) <b>илрүүлэлтэд үзүүлэх нөлөөг</b> бодит согогтой харьцуулж, багцын шийдвэр гаргах.",
    kit: ["Даавуу шалгах машин (гэрэлтэй хазгай самбар, 5–40 м/мин), метр тоолуур", "Согогийн ангиллын каталог, туузан метр, тэмдэглэгээний наалт", "Камерт суурилсан автомат шалгагч (харьцуулах)", "Ороомгийн шалгалтын хуудас, ASTM D5430"],
    theory: "<p><b>4 онооны систем</b> (ASTM D5430): согогийн урт ≤ 3 in (7.5 см) — 1, 3–6 in — 2, 6–9 in — 3, &gt; 9 in (23 см) — 4 оноо; нүх, цоорхой ≤ 1 in — 2, &gt; 1 in — 4; нэг шугаман ярдад 4-өөс илүү оноо өгөхгүй; уртын дагуу үргэлжилсэн согогт ярд бүрд 4.</p>" +
      "<p><b>Оноо/100 yd²</b> = нийт оноо·3600/(шалгасан ярд·өргөн, in); метрээр: оноо·100/(м·өргөн, м). Хүлээн авах шалгуурыг худалдан авагч тогтооно — энд сургалтын: ≤ 20 — A, ≤ 40 — B (тэнцэнэ), &gt; 40 — C (татгалзах/хямдрал). Багц: шалгасан ороомгийн дундаж ≤ 40 ба нэг ч ороомог 60-аас ихгүй.</p>" +
      "<p><b>Илрүүлэлт:</b> хүний шалгагчийн илрүүлэх магадлал хурд өсөхөд буурна (сургалтын: p = p₀·(1.15 − 0.025·v)); камерт систем хурднаас бараг хамаарахгүй. Дутуу илрүүлэлт нь муу ороомгийг тэнцүүлэх (2-р төрлийн алдаа) эрсдэлтэй.</p>",
    safety: "Шалгах машины булны хавчих цэг, ороомгийн жин (50–100 кг) — өргөх төхөөрөмж; гэрэлтүүлэг тольдохгүй байх (нүдний ядаргаа, 1000–1500 лк), шалгагч 2 цаг тутам завсарлана.",
    steps: ["Ороомгийн урт, өргөн, шалгах хурд, аргыг тохируулна", "Ороомгийг машинаар гүйлгэж шалгана", "Улаан шугамын орчимд согогийг тэмдэглэнэ", "4 онооны дүрмээр оноо, оноо/100 yd²-ийг тооцно", "Ороомгийн зэргийг тогтооно", "Багцын шийдвэр гаргана"],
    params: [
      { k: "len", n: "Ороомгийн урт", opts: [["50", "50 м"], ["80", "80 м"], ["100", "100 м"]], v: "50" },
      { k: "w", n: "Даавууны өргөн", u: "см", min: 110, max: 180, step: 10, v: 150 },
      { k: "dr", n: "Согогийн давтамж (процесс)", u: "/100 м", min: 3, max: 30, step: 1, v: 10 },
      { k: "v", n: "Шалгах хурд", u: "м/мин", min: 5, max: 40, step: 1, v: 15 },
      { k: "ins", n: "Шалгах арга", opts: [["hum", "Хүн шалгагч"], ["cam", "Камер (AI)"]], v: "hum" },
    ],
    actions: [{ k: "insp", n: "Ороомог шалгах", pri: true, icon: "play" }, { k: "mark", n: "Согог тэмдэглэх", icon: "tag" }, { k: "dec", n: "Багцын шийдвэр", icon: "check" }, { k: "new", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Ороомог №", y: "Оноо / 100 yd²", type: "both", series: [{ n: "Илэрсэн (үнэлсэн)", c: "#2563eb" }, { n: "Бодит (бүх согог)", c: "#94a3b8" }], lines: [{ y: 40, n: "Хүлээн авах хязгаар", c: "#dc2626" }, { y: 20, n: "A зэрэг", c: "#16a34a" }], xr: [0, NR + 1] },
    cols: ["Ороомог", "Урт, м", "Өргөн, см", "Илэрсэн / бодит", "Оноо", "оноо/100 yd²", "оноо/100 м²", "Зэрэг"],
    view: { pos: [0.6, 6.2, 12.8], target: [0.4, 2.4, -0.4] },
    reset() { seed = newSeed(); genLot(); X.plotClear(); X.clearRows(); X.result(null); lotUpd(); redraw = true; dirty = true; },
    onParam(k) { if (k === "len" || k === "w" || k === "dr") { if (!nDone && !cur) genLot(); else X.note("Шинэ параметр дараагийн багцад («Шинэ багц»)"); lotUpd(); } X.step(0); redraw = true; dirty = true; },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (k === "insp") { if (cur) { cur.run = !cur.run; X.note(cur.run ? "Үргэлжлүүлэв" : "Түр зогсоов"); } else startRoll(); }
      else if (k === "mark") mark();
      else if (k === "dec") {
        const done = rolls.filter((q) => q.done); if (done.length < 3) { X.note("Дор хаяж 3 ороомог шалга (≈ √N)", true); return; }
        const av = mean(done.map((q) => q.res.p100y)), mx = Math.max(...done.map((q) => q.res.p100y)), tv = mean(done.map((q) => score(q, true).p100y)), ok = av <= 40 && mx <= 60; X.step(5);
        X.result(`<b>Багцын шийдвэр:</b> ${done.length}/${NR} ороомог, дундаж <b>${nf(av, 1)}</b> оноо/100 yd², хамгийн их ${nf(mx, 1)} → <b>${ok ? "багцыг хүлээн авна" : "багцыг татгалзах / 100 % дахин шалгах"}</b>. Бодит согогоор дундаж ${nf(tv, 1)} — ${tv > 40 && ok ? "<b>шалгалт дутуу илрүүлснээс буруу хүлээн авсан</b>; хурдыг бууруулах эсвэл камерын систем хэрэглэ." : "шийдвэр бодит чанартай нийцэж байна."}`);
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (cur && cur.run) { const R = rolls[cur.r], np = Math.min(R.Lr, cur.pos + +P.v * dt); // 1 бодит с = 1 мин
        for (const d of R.ds) if (!d.seen && d.pos <= np) { d.seen = true; const r = rng(seed ^ (R.i * 977 + d.id * 131 + Math.round(+P.v))); if (r() < pDet(d)) d.found = true; }
        cur.pos = np; unw.scale.set(1, 1 - 0.6 * np / R.Lr, 1 - 0.6 * np / R.Lr); tup.scale.set(1, 1 + 2 * np / R.Lr, 1 + 2 * np / R.Lr); unw.rotation.x -= dt * 2; tup.rotation.x -= dt * 2;
        redraw = dirty = true; if (np >= R.Lr - 1e-9) finishRoll(); }
      if ((redraw || dirty) && g10(dt)) { if (redraw) { redraw = false; drawFab(); } dirty = false; draw(); }
    },
    read() { return [["Шалгасан", `${nDone}/${NR}`], ["Байрлал", cur ? nf(cur.pos, 1) : "—", "м"], ["Сүүлийн зэрэг", (() => { const q = rolls.filter((r) => r.res).pop(); return q ? `${grade(q.res.p100y)} (${nf(q.res.p100y, 1)})` : "—"; })()]]; },
    busy: () => !!(cur && cur.run),
    snap: () => ({ seed, d: rolls.map((q) => (q.done ? 1 : 0)).join(""), c: cur ? [cur.r, +cur.pos.toFixed(2)] : null }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed); if (ns !== seed || !rolls.length) { seed = ns; genLot(); }
      const dd = typeof s.d === "string" ? s.d.slice(0, NR) : "";
      for (let i = 0; i < NR; i++) { if (dd[i] === "1" && !rolls[i].done) { const R = rolls[i]; for (const d of R.ds) { d.seen = true; const r = rng(seed ^ (R.i * 977 + d.id * 131 + Math.round(+P.v))); d.found = r() < pDet(d); } R.done = true; R.res = score(R, false); nDone++; } }
      if (Array.isArray(s.c) && s.c.length === 2) { const r = clamp(s.c[0] | 0, 0, NR - 1); if (!rolls[r].done) { if (!cur || cur.r !== r) cur = { r, pos: 0, run: true }; const R = rolls[r], np = num(s.c[1], 0, 0, R.Lr); for (const d of R.ds) if (!d.seen && d.pos <= np) { d.seen = true; const rr0 = rng(seed ^ (R.i * 977 + d.id * 131 + Math.round(+P.v))); if (rr0() < pDet(d)) d.found = true; } cur.pos = Math.max(cur.pos, np); } }
      lotUpd(); redraw = dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

/* ======================= smart — ухаалаг нэхмэл: дамжуулагч утас, халаах нэхмэл, суналтын мэдрэгч ======================= */
M.smart = (X) => {
  const P = X.p, B = bag(), g10 = gate(8), NX = 48, LS = [5, 10, 20, 30, 50], NLM = 20, CA = 350, KT = 1e-3, IMAX = 3;
  // утас: R — шугаман эсэргүүцэл Ω/м, a — температурын коэффициент 1/K, wd — угаалгын элэгдлийн дээд харьцаа, rc — холбоосын эсэргүүцэл Ω (сургалтын утга)
  const YN = { ag: { n: "Мөнгөөр бүрсэн PA 235 дтекс", R: 50, a: 0.0035, wd: 0.6, rc: 0.8 }, ss: { n: "Зэвэрдэггүй ган/PES холимог", R: 35, a: 0.001, wd: 0.08, rc: 1.2 }, cb: { n: "Нүүрстөрөгч бүрсэн PES", R: 2500, a: -0.0005, wd: 0.25, rc: 15 } };
  // мэдрэгч: GF — мэдрэмжийн коэффициент, q — квадрат гишүүн, H — гистерезис, R0 Ω, em — ажлын суналт %
  const SN = { knit: { n: "Сүлжмэл мөнгөн утас", GF: 1.4, q: 2.5, H: 0.12, R0: 120, em: 40 }, cb: { n: "Нүүрстөрөгч бүрсэн нэхмэл", GF: 3.2, q: 1.0, H: 0.07, R0: 2200, em: 15 }, cnt: { n: "CNT/эластомер бүрсэн утас", GF: 12, q: 8, H: 0.2, R0: 5400, em: 60 } };
  const TS = { res: "Утасны эсэргүүцэл (2 ба 4 утас)", heat: "Халаах нэхмэл", strain: "Суналтын мэдрэгч" };
  const ENV = { in: ["Тасалгаа 20 °C", 20, 9], cold: ["Гадаа −20 °C, нам салхи", -20, 14], wind: ["Гадаа −20 °C, салхитай", -20, 30] };
  const yn = () => YN[pickK(YN, P.yarn, "ag")], sn = () => SN[pickK(SN, P.sen, "knit")], tst = () => pickK(TS, P.test, "res"), env = () => ENV[pickK(ENV, P.env, "in")];
  let seed = 1, wsh = 0, pw = false, tH = 0, Tn = new Float64Array(NX), lines = [], cyc = null, dirty = true, tdirty = true, lastQ = 0, dmg = 1, ssT = 0;
  const Rlin = (Tc = 20) => { const y = yn(); return y.R * (1 + y.wd * (1 - Math.exp(-wsh / 10)) + 0.004 * wsh) * (1 + y.a * (Tc - 20)); };
  function genLines() { const r = rng(seed ^ (wsh * 31 + 7)), pb = clamp((wsh - 20) / 80, 0, 0.5) * (pickK(YN, P.yarn, "ag") === "ag" ? 1 : 0.3); lines = []; for (let i = 0; i < NLM; i++) lines.push({ f: 1 + 0.05 * r.g(), open: r() < pb }); }
  const Wmm = () => (+P.N - 1) * 10 + 20, dxm = () => Wmm() / NX / 1000;
  // модулийн буфер (tick дотор шинээр үүсгэхгүй): шугамын зангилаа, эсэргүүцэл, дулааны эх үүсвэр, дараагийн температур
  const RK = new Int32Array(NLM), RR = new Float64Array(NLM), QB = new Float64Array(NX), NT = new Float64Array(NX), HS = { n: 0, Ve: 0, I: 0, Pt: 0, A: 1, dx: 0.001, Lp: 0.2 }, TQ = [0, 0];
  function heatState() {
    const N = +P.N, Lp = +P.Lp / 100, dx = dxm(), V = +P.V; let G = 0;
    for (let i = 0; i < N; i++) { const k = clamp(Math.round((10 + i * 10) / Wmm() * NX - 0.5), 0, NX - 1), R = lines[i].open ? Infinity : Rlin(Tn[k]) * Lp * lines[i].f; RK[i] = k; RR[i] = R; G += 1 / R; }
    const I0 = V * G, Ve = I0 > IMAX ? V * IMAX / I0 : V; let Pt = 0; for (let i = 0; i < N; i++) Pt += Ve * Ve / RR[i];
    HS.n = N; HS.Ve = Ve; HS.I = Ve * G; HS.Pt = Pt; HS.A = Wmm() / 1000 * Lp; HS.dx = dx; HS.Lp = Lp; return HS;
  }
  function heatStep(h, hs) {
    const Ta = env()[1], hc = env()[2]; QB.fill(0); if (pw) for (let i = 0; i < hs.n; i++) if (Number.isFinite(RR[i])) QB[RK[i]] += hs.Ve * hs.Ve / RR[i] / (hs.Lp * hs.dx);
    let mx = 0; for (let k = 0; k < NX; k++) { const l = Tn[k > 0 ? k - 1 : 1], r = Tn[k < NX - 1 ? k + 1 : NX - 2], d = (QB[k] - hc * (Tn[k] - Ta) + KT * (l - 2 * Tn[k] + r) / (hs.dx * hs.dx)) / CA; NT[k] = Tn[k] + h * d; mx = Math.max(mx, Math.abs(d)); }
    Tn.set(NT); return mx;
  }
  const Tstat = () => { let m = -1e9, s = 0; for (let k = 0; k < NX; k++) { m = Math.max(m, Tn[k]); s += Tn[k]; } TQ[0] = m; TQ[1] = s / NX; return TQ; };
  const sensY = (e, load) => { const s = sn(), em = cyc ? cyc.em : 0, y = s.GF * e + s.q * e * e; return load ? y : y + s.H * (s.GF * em + s.q * em * em) * 4 * (e / Math.max(1e-6, em)) * (1 - e / Math.max(1e-6, em)); };

  /* ---- 3D: халаах нэхмэлийн самбар (дулааны камерын зураг), тэжээлийн блок, 4 утсан хэмжилтийн ширээ, суналтын төхөөрөмж ---- */
  X.add(X.rbox(16, 0.06, 5.2, 0.03, "#e2e8f0", { r: 0.8 }), 0, 0, 0.2);
  const hp = new T.Group(); X.add(hp, -2.6, 1.05, -0.2); hp.rotation.x = -0.9; hp.add(at(X.rbox(4.4, 3.0, 0.12, 0.04, "#1f2937", { r: 0.8 }), 0, -1.5, -0.1));
  const fab = cplane(X, B, 4.0, 2.6, 256, 128, { e: "#ffffff", ei: 0 }); hp.add(fab.mesh); X.tag(fab.mesh, "Халаах нэхмэл: мөнгөн утасны зэрэгцээ шугамууд, зэс шин — дулааны камерын зураг");
  const ln = imesh(X, B(new T.BoxGeometry(0.04, 2.4, 0.02)), B(new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0.8, roughness: 0.3 })), NLM, hp);
  [1.3, -1.3].forEach((y) => hp.add(at(X.box(4.0, 0.12, 0.04, "#b45309", { m: 0.9, r: 0.3 }), 0, y - 0.06, 0.02)));
  const cAg = X.col("#d1d5db"), cOpen = X.col("#ef4444");
  const psu = X.device({ w: 1.6, h: 1.0, d: 1.2, color: "#1f2937", screen: { w: 1.2, h: 0.4, y: 0.66, bg: "#000000", fg: "#fbbf24", px: 256 }, knobs: [[-0.4, 0.25], [0.4, 0.25]] }); X.add(psu.g, -5.8, 0.06, 0.6); X.tag(psu.g, "Тогтмол гүйдлийн тэжээл (CV/CC, 3 А хязгаар)");
  X.wire([-5.4, 0.6, 1.2], [-4.6, 0.9, 0.6], "#dc2626", { r: 0.03, sag: 0.3 }); X.wire([-5.0, 0.6, 1.2], [-4.6, 0.5, 1.2], "#111827", { r: 0.03, sag: 0.3 });
  const camT = new T.Group(); X.add(camT, -2.6, 0, -2.3); camT.add(X.cyl(0.05, 0.05, 4.2, "#475569")); const camH = at(X.rbox(0.5, 0.4, 0.6, 0.05, "#111827"), 0, 4.2, 0.35); camH.rotation.x = 0.7; camT.add(camH); X.tag(camT, "Дулааны камер (IR) — самбарыг дээрээс харна");
  const rb = new T.Group(); X.add(rb, 1.6, 0.06, 1.6); rb.add(X.box(3.4, 0.08, 0.5, "#fde68a", { r: 0.6 })); const yl = pline(X, 2, "#9ca3af", { parent: rb }); seg6(yl.a, -1.6, 0.12, 0, 1.6, 0.12, 0); yl.upd();
  const clips = imesh(X, B(new T.CylinderGeometry(0.06, 0.06, 0.3, 10)), B(mtl(X, "#dc2626", { m: 0.3 })), 4, rb); X.tag(rb, "4 утсан (Кельвин) хэмжилт: гадна хавчаар — гүйдэл, дотор — хүчдэл, шугам 50 см");
  const dmm = X.device({ w: 1.2, h: 0.5, d: 0.9, color: "#facc15", screen: { w: 0.9, h: 0.3, y: 0.3, bg: "#111827", fg: "#a7f3d0", px: 256 } }); X.add(dmm.g, 4.0, 0.06, 1.8);
  const sj = new T.Group(); X.add(sj, 2.4, 0.06, -0.9); sj.add(X.rbox(4.2, 0.3, 0.9, 0.04, "#334155", { m: 0.4 })); const cl1 = X.box(0.3, 0.5, 0.6, "#94a3b8", { m: 0.7 }); cl1.position.set(-1.6, 0.3, 0); sj.add(cl1); const cl2 = X.box(0.3, 0.5, 0.6, "#94a3b8", { m: 0.7 }); sj.add(cl2);
  const sen = cplane(X, B, 1, 0.4, 256, 128); sj.add(sen.mesh); knitDraw(sen.c, 0, 0, 256, 128, "#e5e7eb", 14, 12, { bg: "#475569" }); sen.tex.needsUpdate = true; X.tag(sj, "Мөчлөгт суналтын төхөөрөмж ба мэдрэгчийн тууз (L₀ = 100 мм)");
  const { g: sg, scr } = stand(X, 4.0, 2.5, 0.3, { px: 1024 }); X.add(sg, 2.0, 0.06, -2.4);
  // дулааны зургийн өнгөний хүснэгт (256 түвшин) ба ирмэгийн (шин орчмын) хөргөлтийн коэффициент — нэг удаа тооцно
  const LUT = new Uint8Array(256 * 3), TW = 256, TH2 = 128, EDGE = new Float32Array(TH2), IMG = fab.c.createImageData(TW, TH2);
  { const st = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444", "#ffffff"].map((h) => [1, 3, 5].map((o) => parseInt(h.slice(o, o + 2), 16)));
    for (let i = 0; i < 256; i++) { const u = i / 255 * (st.length - 1), k = Math.min(st.length - 2, Math.floor(u)), f = u - k; for (let j = 0; j < 3; j++) LUT[i * 3 + j] = Math.round(lerp(st[k][j], st[k + 1][j], f)); }
    for (let y = 0; y < TH2; y++) EDGE[y] = 1 - 0.35 * Math.pow(Math.abs(y - TH2 / 2) / (TH2 / 2), 6); }
  function heatTex() {
    const Ta = env()[1], on = tst() === "heat", D = IMG.data;
    for (let x = 0; x < TW; x++) { const T0 = Tn[Math.min(NX - 1, Math.floor(x / TW * NX))];
      for (let y = 0; y < TH2; y++) { const o = (y * TW + x) * 4; if (on) { const li = clamp(Math.round((T0 - Ta) * EDGE[y] / 45 * 255), 0, 255) * 3; D[o] = LUT[li]; D[o + 1] = LUT[li + 1]; D[o + 2] = LUT[li + 2]; } else { D[o] = 200; D[o + 1] = 200; D[o + 2] = 205; } D[o + 3] = 255; } }
    fab.c.putImageData(IMG, 0, 0); fab.tex.needsUpdate = true; fab.mat.emissiveIntensity = on ? 0.7 : 0;
  }
  function linesUpd() { const N = +P.N, Wv = 4.0 * Wmm() / 210; for (let i = 0; i < NLM; i++) { if (i >= N) { hide(ln, i); continue; } put(ln, i, -Wv / 2 + (10 + i * 10) / Wmm() * Wv, 0, 0.015, 1, lines[i].open ? 0.6 : 1, 1); ln.setColorAt(i, lines[i].open ? cOpen : cAg); } ln.instanceMatrix.needsUpdate = true; if (ln.instanceColor) ln.instanceColor.needsUpdate = true; fab.mesh.scale.x = Wv / 4.0; }
  function draw() {
    const t = tst(), y = yn(), s = sn(), hs = heatState(), [Tm, Tav] = Tstat();
    scr.set((c, W) => {
      txt(c, `${TS[t]} · угаалт ${wsh} (ISO 6330)`, 18, 26, { f: F(21), c: "#e2e8f0", mw: W - 36 });
      const L = t === "res" ? [["Утас", y.n], ["R′ (20 °C)", `${nf(Rlin(), 2)} Ω/м`], ["Холбоосын эсэргүүцэл (2 утас)", `≈ 2 × ${nf(y.rc, 1)} Ω`], ["Температурын коэфф. α", `${y.a} 1/K`]]
        : t === "heat" ? [["Шугам / өргөн / урт", `${+P.N} / ${Wmm()} мм / ${+P.Lp} см`], ["Тэжээл", pw ? `${nf(hs.Ve, 2)} В, ${nf(hs.I, 2)} А${hs.Ve < +P.V - 1e-6 ? " (CC хязгаар)" : ""}` : "унтраалттай"], ["Чадал / нягт", `${nf(pw ? hs.Pt : 0, 2)} Вт / ${nf(pw ? hs.Pt / hs.A : 0, 0)} Вт/м²`],
          ["T max / дундаж", `${nf(Tm, 1)} / ${nf(Tav, 1)} °C`, Tm > 45 ? "#f87171" : Tm > 43 ? "#fbbf24" : "#4ade80"], ["Орчин", env()[0]], ["Тасарсан шугам", String(lines.slice(0, +P.N).filter((q) => q.open).length), lines.slice(0, +P.N).some((q) => q.open) ? "#f87171" : null]]
          : [["Мэдрэгч", s.n], ["R₀ / ажлын суналт", `${nf(s.R0 * dmg, 0)} Ω / ${s.em} %`], ["Мөчлөг", cyc ? `${Math.min(3, cyc.n + 1)}/3, ε = ${nf(cyc.e * 100, 1)} %` : "—"], ["ΔR/R₀", cyc ? `${nf(cyc.y * 100, 1)} %` : "—"]];
      kv(c, L, 18, 66, W - 36, 38);
    });
    psu.scr?.set(pw ? [`${nf(hs.Ve, 2)}V ${nf(hs.I, 2)}A`] : ["OFF"]);
    dmm.scr?.set(t === "strain" && cyc ? [`${nf(s.R0 * dmg * (1 + cyc.y), 1)} Ω`] : t === "res" ? [`${nf(Rlin() * 0.5, 3)} Ω`] : ["---"]);
  }
  function chartFor() {
    const t = tst(); X.plotClear();
    if (t === "res") X.chartCfg({ x: "Урт L, см", y: "Эсэргүүцэл R, Ω", type: "both", series: [{ n: "2 утсаар", c: "#dc2626" }, { n: "4 утсаар (Кельвин)", c: "#2563eb" }], lines: [], fit: true });
    else if (t === "heat") X.chartCfg({ x: "Хугацаа, с", y: "Температур, °C", type: "line", series: [{ n: "T max", c: "#dc2626" }, { n: "T дундаж", c: "#f59e0b" }], lines: [{ y: 43, n: "Арьсны хязгаар (сургалтын)", c: "#7c3aed" }], fit: false });
    else X.chartCfg({ x: "Суналт ε, %", y: "ΔR/R₀, %", type: "line", series: [{ n: "Ачаалах", c: "#2563eb" }, { n: "Буулгах", c: "#f59e0b" }], lines: [], fit: false });
  }
  function setTest(t) { if (tst() !== t) { X.setParam("test", t); chartFor(); } X.look(t === "heat" ? [-2.6, 1.2, 0] : t === "res" ? [1.6, 0.6, 1.6] : [2.4, 0.6, -0.9]); }
  function measRes() {
    const y = yn(), r = rng(seed ^ (wsh * 17 + 3)), xs = [], y2 = [], y4 = [];
    for (const Lc of LS) { const R4 = Rlin() * Lc / 100 * (1 + 0.003 * r.g()), R2 = R4 + 2 * y.rc * (1 + 0.2 * r.g()); xs.push(Lc); y2.push(R2); y4.push(R4); X.plot(0, Lc, +R2.toFixed(3)); X.plot(1, Lc, +R4.toFixed(3)); X.row([TS.res, `L = ${Lc} см`, `${nf(R2, 2)} Ω`, `${nf(R4, 3)} Ω`, `${nf(R4 / Lc * 100, 2)} Ω/м`]); }
    const f2 = lsq(xs, y2), f4 = lsq(xs, y4); X.step(0);
    X.result(`<b>${y.n}:</b> 4 утсаар R′ = <b>${nf(f4.k * 100, 2)} Ω/м</b> (R² = ${nf(f4.r2, 4)}); 2 утсаар налуу ижил боловч огтлолцол ${nf(f2.b, 2)} Ω = хоёр холбоос, утасны эсэргүүцэл. 5 см-т 2 утсан хэмжилтийн алдаа ${nf((y2[0] - y4[0]) / y4[0] * 100, 0)} % — бага эсэргүүцлийг Кельвиний аргаар хэмжинэ. ${wsh ? `${wsh} угаалгын дараа R′ анхныхаас ${nf((Rlin() / y.R - 1) * 100, 0)} % өссөн.` : ""}`);
  }
  const I = {
    title: "Ухаалаг нэхмэл: дамжуулагч утасны эсэргүүцэл, халаах нэхмэлийн дулааны тэнцвэр, суналтын мэдрэгч",
    goal: "Дамжуулагч утасны <b>шугаман эсэргүүцлийг</b> 2 ба 4 утсан аргаар хэмжиж холбоосын алдааг ялгах; зэрэгцээ мөнгөн шугамтай <b>халаах нэхмэл</b>-ийн чадал, гадаргын температур, халуун цэгийг тэжээлийн хүчдэл, шугамын тоо ба <b>орчин (−20 °C салхи)</b>-оор тооцож дулааны камераар шалгах; сүлжмэл <b>суналтын мэдрэгч</b>-ийн мэдрэмжийн коэффициент (GF), шугаман чанар, гистерезисийг мөчлөгт суналтаар тодорхойлох; <b>угаалгын элэгдлийн</b> нөлөөг үнэлэх.",
    kit: ["Мөнгөөр бүрсэн PA, зэвэрдэггүй ган, нүүрстөрөгчөөр бүрсэн утас", "Мультиметр (4 утсан), тогтмол гүйдлийн тэжээл 0–12 В / 3 А", "Дулааны (IR) камер, термопар", "Мөчлөгт суналтын төхөөрөмж, угаалгын машин (ISO 6330)"],
    theory: "<p><b>Эсэргүүцэл:</b> R = R′·L; 2 утсан хэмжилт R₂ = R′·L + 2R<sub>c</sub> — холбоос ба утасны эсэргүүцэл орно; 4 утсан (Кельвин) аргад хүчдэлийн хавчаараар гүйдэл гүйхгүй тул R<sub>c</sub> үл нөлөөлнө. R(T) = R₂₀(1 + α(T − 20)).</p>" +
      "<p><b>Халаах нэхмэл:</b> N зэрэгцээ шугам, P = ΣV²/R<sub>i</sub>, тэжээлийн гүйдлийн хязгаарт (CC) хүчдэл буурна. Гадаргын дулааны тэнцвэр: C<sub>a</sub>·∂T/∂t = q − h(T − T<sub>a</sub>) + k<sub>t</sub>·∂²T/∂x² (C<sub>a</sub> ≈ 350 Ж/м²K, h ≈ 9–30 Вт/м²K — салхинаас) → тогтворжсон T ≈ T<sub>a</sub> + P/(hA), хугацааны тогтмол τ = C<sub>a</sub>/h. Шугам тасрахад хөрш шугамууд хүйтэн зурвас үлдээнэ. Арьсанд удаан хүрэх гадаргууг 41–43 °C-аас бүү хэтрүүл (сургалтын хязгаар).</p>" +
      "<p><b>Суналтын мэдрэгч:</b> ΔR/R₀ = GF·ε + q·ε², гистерезис = буулгах ба ачаалах муруйн хамгийн их зөрүү/ΔR<sub>max</sub>. Сүлжмэлд гогцооны контакт өөрчлөгдөж GF ≈ 1–2, бүрхүүлтэй утсанд ан цав нээгдэж GF ≫ 1 ч гистерезис их. Ажлын мужаас хэтэрвэл бүрхүүл гэмтэж R₀ өснө.</p>",
    safety: "Халаах нэхмэлийг зөвхөн бага хүчдэлээр (≤ 12 В) тэжээх, гүйдлийн хязгаар тохируулах; хэт халалтаас — термостат/термопар; шугам богиносож очлохоос — даавууг тэжээлтэй үед нугалахгүй; мөнгөн бүрхүүлтэй утсыг угаахдаа хлоргүй угаагч.",
    steps: ["Утас ба хэмжилтийн аргыг сонгоно", "5 уртад 2 ба 4 утсаар эсэргүүцлийг хэмжинэ", "Халаах нэхмэлийг тэжээж дулааны тэнцвэрийг ажиглана", "Орчин, хүчдэлээр гадаргын температурыг тохируулна", "Мэдрэгчийг 3 мөчлөг сунгаж GF, гистерезисийг тодорхойлно", "Угаалгын дараах өөрчлөлтийг үнэлнэ"],
    params: [
      { k: "test", n: "Сорил", opts: Object.keys(TS).map((k) => [k, TS[k]]), v: "res" },
      { k: "yarn", n: "Дамжуулагч утас", opts: Object.keys(YN).map((k) => [k, YN[k].n]), v: "ag" },
      { k: "N", n: "Халаах шугамын тоо", min: 4, max: 20, step: 1, v: 10 },
      { k: "Lp", n: "Шугамын урт (шин хооронд)", u: "см", min: 10, max: 40, step: 1, v: 30 },
      { k: "V", n: "Тэжээлийн хүчдэл", u: "В", min: 1.5, max: 12, step: 0.5, v: 3 },
      { k: "env", n: "Орчин", opts: Object.keys(ENV).map((k) => [k, ENV[k][0]]), v: "in" },
      { k: "sen", n: "Суналтын мэдрэгч", opts: Object.keys(SN).map((k) => [k, SN[k].n]), v: "knit" },
      { k: "em", n: "Мөчлөгийн хамгийн их суналт", u: "%", min: 5, max: 80, step: 5, v: 30 },
    ],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "search" }, { k: "pwr", n: "Тэжээл асаах / унтраах", icon: "bolt" }, { k: "cyc", n: "Мөчлөгт суналт (3 мөчлөг)", icon: "zap" }, { k: "wash", n: "Угаах (+5, ISO 6330)", icon: "drop" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Урт L, см", y: "Эсэргүүцэл R, Ω", type: "both", series: [{ n: "2 утсаар", c: "#dc2626" }, { n: "4 утсаар (Кельвин)", c: "#2563eb" }], fit: true },
    cols: ["Сорил", "Нөхцөл", "Хэмжилт 1", "Хэмжилт 2", "Үр дүн"],
    view: { pos: [-0.6, 7.2, 13.6], target: [-0.6, 1.0, 0] },
    reset() { seed = newSeed(); wsh = 0; pw = false; tH = 0; cyc = null; dmg = 1; ssT = 0; Tn.fill(env()[1]); genLines(); linesUpd(); chartFor(); X.clearRows(); X.result(null); tdirty = dirty = true; },
    onParam(k) {
      if (k === "test") { chartFor(); setTest(tst()); } if (k === "N" || k === "yarn") { genLines(); linesUpd(); } if (k === "env" && !pw) Tn.fill(env()[1]);
      if (["N", "Lp", "V", "env"].includes(k) && tst() !== "heat") setTest("heat"); if ((k === "sen" || k === "em") && tst() !== "strain") setTest("strain");
      X.step(k === "yarn" ? 0 : k === "sen" || k === "em" ? 4 : 3); ssT = 0; tdirty = dirty = true;
    },
    onAction(k) {
      if (k === "new") { I.reset(); return; }
      if (k === "wash") { wsh = Math.min(100, wsh + 5); genLines(); linesUpd(); dmg *= pickK(SN, P.sen, "knit") === "knit" ? 1.01 : 1.03; X.step(5); X.note(`Угаалт ${wsh}: R′ = ${nf(Rlin(), 2)} Ω/м`); tdirty = dirty = true; return; }
      if (k === "pwr") { setTest("heat"); pw = !pw; tH = 0; ssT = 0; if (pw) { X.plotClear(); X.step(2); } }
      else if (k === "cyc") { setTest("strain"); X.plotClear(); cyc = { t: 0, n: 0, e: 0, y: 0, em: +P.em / 100, lp: [], up: [] }; X.step(4); }
      else if (k === "meas") {
        const t = tst();
        if (t === "res") measRes();
        else if (t === "heat") { const hs = heatState(), [Tm, Tav] = Tstat(), [, Ta, hc] = env(); X.row([TS.heat, `${nf(hs.Ve, 1)} В, ${env()[0]}`, `${nf(pw ? hs.Pt : 0, 2)} Вт (${nf(pw ? hs.Pt / hs.A : 0, 0)} Вт/м²)`, `T max ${nf(Tm, 1)} / дундаж ${nf(Tav, 1)} °C`, Tm > 43 ? "хэт халуун" : Tav - Ta < 8 ? "дулаан хүрэлцэхгүй" : "тохиромжтой"]); X.step(3);
          X.result(`<b>Халаах нэхмэл:</b> ${+P.N} шугам × ${+P.Lp} см, ${nf(hs.Ve, 2)} В → I = ${nf(hs.I, 2)} А, P = <b>${nf(hs.Pt, 2)} Вт</b> (${nf(hs.Pt / hs.A, 0)} Вт/м²). Тогтворжсон дундаж T ≈ T<sub>a</sub> + P/(hA) = ${nf(Ta + hs.Pt / (hc * hs.A), 1)} °C, τ = C<sub>a</sub>/h = ${nf(CA / hc, 0)} с. Хэмжсэн T max ${nf(Tm, 1)} °C — ${Tm > 43 ? "арьсанд хүрэх хязгаараас их: хүчдэлийг бууруулах эсвэл PWM удирдлага." : Tav - Ta < 8 ? "салхинд дулаан хүрэлцэхгүй: хүчдэл/шугамын тоог нэмэх, дулаалгын давхарга." : "тохиромжтой мужид."} ${lines.slice(0, +P.N).some((q) => q.open) ? "<b>Тасарсан шугамаас хүйтэн зурвас үүссэн</b> — угаалгын элэгдэл." : ""}`); }
        else { if (!cyc) I.onAction("cyc"); return; }
      }
      tdirty = dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const t = tst();
      if (t === "heat" && (pw || ssT < 30)) {
        const hs = heatState(), simT = dt * 10, dx = hs.dx, [, , hc] = env(), hmax = 0.8 * CA * dx * dx / (2 * KT + hc * dx * dx), n = clamp(Math.ceil(simT / hmax), 1, 60), h = simT / n; let mx = 0;
        for (let i = 0; i < n; i++) mx = heatStep(h, hs); tH += simT; ssT = mx < 0.01 ? ssT + simT : 0;
        if (tH - lastQ >= 5) { lastQ = tH; const [Tm, Tav] = Tstat(); X.plot(0, +tH.toFixed(0), +Tm.toFixed(2)); X.plot(1, +tH.toFixed(0), +Tav.toFixed(2)); }
        tdirty = dirty = true;
      }
      if (cyc) { const s = sn(), per = 2.0; cyc.t += dt; const ph = (cyc.t % per) / per, load = ph < 0.5; cyc.n = Math.floor(cyc.t / per); cyc.e = cyc.em * (load ? ph * 2 : 2 - ph * 2);
        if (cyc.em * 100 > s.em) dmg = Math.max(dmg, 1 + 0.15 * (cyc.em * 100 / s.em - 1)); cyc.y = sensY(cyc.e, load) * (1 + 0.02 * s.H * cyc.n);
        X.plot(load ? 0 : 1, +(cyc.e * 100).toFixed(2), +(cyc.y * 100).toFixed(2)); if (cyc.n === 2 && load) cyc.lp.push([cyc.e, cyc.y]);
        cl2.position.set(-0.3 + cyc.e, 0.3, 0); sen.mesh.scale.x = 1 + cyc.e; sen.mesh.position.set(-1.45 + (1 + cyc.e) / 2, 0.55, 0);
        if (cyc.t >= 3 * per) { const f = lsq(cyc.lp.map((p) => p[0]), cyc.lp.map((p) => p[1])) || { k: 0, r2: 0 }, ym = sensY(cyc.em, true), hy = s.H * (s.GF * cyc.em + s.q * cyc.em ** 2) / Math.max(1e-9, ym) * 100;
          X.row([TS.strain, `${s.n}, ε max ${nf(cyc.em * 100, 0)} %`, `GF = ${nf(f.k, 2)}`, `R² = ${nf(f.r2, 4)}, гистерезис ${nf(hy, 0)} %`, cyc.em * 100 > s.em ? "ажлын мужаас хэтэрсэн" : "хэвийн"]); X.step(4);
          X.result(`<b>${s.n}:</b> 3-р мөчлөгийн ачаалах муруйгаар GF = <b>${nf(f.k, 2)}</b> (шугаман R² = ${nf(f.r2, 4)}), гистерезис ≈ <b>${nf(hy, 0)} %</b>, ΔR/R₀ max ${nf(ym * 100, 1)} %. ${cyc.em * 100 > s.em ? `Ажлын суналт ${s.em} %-иас хэтэрсэн тул R₀ ${nf((dmg - 1) * 100, 0)} % өсөв — мэдрэгчийг ажлын мужид ашигла.` : "Ажлын мужид — хөдөлгөөн хянах хувцсанд калибрлах боломжтой (мөчлөг бүрийн шилжилтийг тэглэнэ)."}`); cyc = null; }
        dirty = true; }
      else { cl2.position.set(-0.3, 0.3, 0); sen.mesh.scale.x = 1; sen.mesh.position.set(-0.95, 0.55, 0); }
      for (let i = 0; i < 4; i++) put(clips, i, [-1.55, -1.25, 1.25, 1.55][i], 0.2, 0, 1, i === 1 || i === 2 ? 0.7 : 1, 1); clips.instanceMatrix.needsUpdate = true;
      if (tdirty && g10(dt)) { tdirty = false; heatTex(); draw(); dirty = false; } else if (dirty && g10(dt)) { dirty = false; draw(); }
    },
    read() { const [Tm, Tav] = Tstat(), hs = heatState(); return [["R′", nf(Rlin(), 2), "Ω/м"], ["Угаалт", String(wsh)], ["Чадал", pw ? nf(hs.Pt, 2) : "0", "Вт"], ["T max / дундаж", `${nf(Tm, 1)} / ${nf(Tav, 1)}`, "°C"], ["ΔR/R₀", cyc ? nf(cyc.y * 100, 1) : "—", "%"]]; },
    busy: () => !!cyc || (tst() === "heat" && ssT < 30 && (pw || Tstat()[0] > env()[1] + 0.2)),
    snap: () => ({ seed, w: wsh, pw, dm: +dmg.toFixed(4) }),
    load(s) {
      if (!s) return; const ns = seedOf(s.seed, seed), w = clamp(s.w | 0, 0, 100); if (ns !== seed || w !== wsh) { seed = ns; wsh = w; genLines(); linesUpd(); }
      const p = !!s.pw; if (p !== pw) { pw = p; ssT = 0; } dmg = num(s.dm, 1, 1, 3); tdirty = dirty = true;
    },
    dispose() { B.free(); },
  };
  return I;
};

L.sim("txtl", (X, mode, sub) => (M[mode] || M.fiber)(X, sub));
})();
