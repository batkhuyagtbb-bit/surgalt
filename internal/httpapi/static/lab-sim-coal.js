/* surgalt.mn — лабораторийн хөдөлгүүр «coal»: нүүрсний боловсруулалтын технологи (их сургуулийн «Нүүрс баяжуулалт» хөтөлбөр, ангилал coalproc).
   struct — петрографи: ISO 7404-3 мацерал цэгийн тоолол (95 % итгэлцэл), ISO 7404-5 витринитийн ойлт Ro (гистограмм, V-шат), ойролцоо шинжилгээ
            (ISO 17246: M, V, A, FC — тигель, муфель, жин), зэрэглэл ISO 11760 / ASTM D388, Ro ↔ V_daf уялдааны шалгалт
   size   — хоёр тавцант доргионт шигшүүр: Розин–Раммлер (ln(−ln R) шулуутгал), Годэний нэвтрэх магадлал × оролдлогын тоо → ангилах муруй, d50, d80,
            дутуу/илүү ширхэг, үр ашиг, доргилтын G = Aω²/g, давхаргын зузаан, VSMA-ийн хүчин зүйлтэй шаардлагатай талбай
   crush  — хоёр валцтай ба алхан бутлуур: валцын барих нөхцөл, хүчин чадал, Бродбент–Калкоттын бутлалтын функц, нунтаг (−0.5 мм) үүсэлт, Хардгровын
            индекс (ISO 5074 / ASTM D409, 4 жишиг дээжээр тохируулга), Риттингер / Кик / Бонд (Wi = 435/HGI^0.91) ↔ Хуккигийн «бодит» энерги
   dense  — хүнд орчны циклоны (DMC) хэлхээ: магнетит суспензийн нягт, Томасын зуурамтгай чанар, суурьшилт, оролтын даралт (D-ээр) → нягтын ялгавар ба
            тусгаарлах нягтын шилжилт, нягтын PI тохируулга (ус / хуваагч), соронзон сепараторын авалт, магнетитын зарцуулалт кг/т
   flot   — нүүрсний флотац: керосин ба MIBC-ийн тун, ширхэг × үнслэгийн ангиар нэгдүгээр эрэмбийн кинетик, батч туршилтаас k ба R∞ тааруулах,
            хэсэгчилсэн концентратын гарц–үнслэг, механик зөөгдөл (усны авалт), N камерын банкны авалт
   wash   — угаах үйлдвэрийн схем: ROM → бутлах → шигшүүр → DMC → спираль → флотац → усгүйжүүлэлт; хэлхээ бүрийн өсөлтийн үнслэг λ(Y),
            «ижил өсөлтийн үнслэг»-ийн зарчмаар нийт гарцыг оновчлох, 2 бүтээгдэхүүний томьёогоор баланс тулгах
   qual   — чанарын гэрчилгээ: ISO 1170 суурь хувиргалт (ar, ad, d, daf), ISO 1928 QGR → QNet, Эшкагийн хүхэр (ISO 334, BaSO₄), CSN (ISO 501),
            Рогагийн индекс (ISO 335), Грей–Кинг (ISO 502), үнсний хайлах температур (ISO 540: DT, ST, HT, FT), B/A ба шлаклах индекс
   dry    — усгүйжүүлэх: вакуум дискэн шүүлтүүр (Дарсигийн бялуу, Уэйкманы хатаалт), чичиргээт төвөөс зугтах, буцалгах давхаргат хатаагч
            (дулааны баланс), чийг ↔ QNet ↔ зардал, өвлийн тээвэрт Стефаны хөлдөлтийн гүн
   tail   — хаягдал: шламын өтгөрүүлэгч (флокулянт, өргөлтийн хурд, доод урсгалын нягт), жилийн усны баланс, эргэлтийн ус, далангийн фреатик
            шугам (Козени/Казагранде, анизотропи) ба Дарсигийн шүүрэлт, хормойн дренаж ба Терцагийн шүүлтүүрийн шалгуур,
            чөлөөт өндөр (аадар, долгион, нэмэгдэл) ба хөвөөний урт, нөхөн сэргээлтийн эзэлхүүн
   twin   — дижитал ихэр: 12 цагийн ээлжийн минут тутмын симуляци (түүхий эдийн AR(1) хэлбэлзэл, бункер, гэмтэл ба засвар), OEE ба KPI,
            мэдрэгчийн гажиг (шилжилт, холхивч, хаалт) — 3σ / EWMA / CUSUM илрүүлэлт, хоцрогдол ба хуурамч дохио
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. 1 = 1 дм; үйлдвэрийн тоног төхөөрөмжийг масштабтай диорамаар, тооцоог бодит SI/үйлдвэрийн нэгжээр.
   Монголын ордын (Таван толгой, Нарийн сухайт, Багануур, Шивээ-Овоо …) тоон утгууд — сургалтын утга. Санамсаргүй тоо зөвхөн seed-тэй mulberry32;
   кадр бүрд геометр, материал үүсгэхгүй; давтагдах биет — InstancedMesh; канвасыг өөрчлөгдсөн үед ≤ 10 Гц-ээр зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
// load()-д: итгэлгүй тоо → хүрээнд; итгэлгүй сонголт → мэдэгдэх жагсаалтаас
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 7;
// хамгийн бага квадратын шулуун y = a·x + b
function lfit(xs, ys) {
  const n = Math.min(xs.length, ys.length); if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxx += xs[i] * xs[i]; sxy += xs[i] * ys[i]; syy += ys[i] * ys[i]; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null; const a = (n * sxy - sx * sy) / d, b = (sy - a * sx) / n;
  const st = syy - sy * sy / n, se = ys.slice(0, n).reduce((s, y, i) => s + (y - a * xs[i] - b) ** 2, 0); return { a, b, r2: st > 1e-12 ? 1 - se / st : 1 };
}
// интерполяц (xs өсөх)
const interp = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[ys.length - 1]; };
// хоёртын хуваалтаар f(x) = 0 (f(a), f(b) эсрэг тэмдэгтэй)
function bisect(f, a, b, it = 60) { let fa = f(a); for (let i = 0; i < it; i++) { const m = (a + b) / 2, fm = f(m); if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.mw) { let p = o.px || 18; while (p > 16 && c.measureText(s).width > o.mw) { p--; c.font = F(p, o.w || 700); } } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y, o.mw || undefined); }
const tk = (v) => { const a = Math.abs(v); return a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3).replace(/0+$/, "").replace(/\.$/, ""); };
// pane(c, x, y, w, h, {xr, yr, xl, yl, title, ser:[{pts, c, w, dash, dots}], hl:[{y, c, t}], vl:[{x, c, t}]}) — HMI дэлгэцийн график
function pane(c, x, y, w, h, o) {
  const ml = 70, mr = 16, mt = o.title ? 44 : 16, mb = 48, pw = w - ml - mr, ph = h - mt - mb, [xa, xb] = o.xr, [ya, yb] = o.yr;
  const PX = (v) => x + ml + (v - xa) / ((xb - xa) || 1) * pw, PY = (v) => y + mt + ph - (v - ya) / ((yb - ya) || 1) * ph;
  c.save(); c.fillStyle = o.bg || "#0b1222"; c.fillRect(x, y, w, h);
  if (o.title) txt(c, o.title, x + 12, y + 22, { f: F(20), c: "#e2e8f0", mw: w - 24, px: 20 });
  c.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const yy = y + mt + ph * i / 4, xx = x + ml + pw * i / 4; c.strokeStyle = "#1e293b"; c.beginPath(); c.moveTo(x + ml, yy); c.lineTo(x + ml + pw, yy); c.stroke();
    txt(c, tk(yb - (yb - ya) * i / 4), x + ml - 6, yy, { f: F(16, 600), c: "#94a3b8", a: "right" }); txt(c, tk(xa + (xb - xa) * i / 4), xx, y + mt + ph + 15, { f: F(16, 600), c: "#94a3b8", a: "center" }); }
  if (o.xl) txt(c, o.xl, x + ml + pw, y + h - 10, { f: F(16), c: "#cbd5e1", a: "right" });
  if (o.yl) txt(c, o.yl, x + ml + 6, y + mt + 12, { f: F(16), c: "#cbd5e1" });
  c.beginPath(); c.rect(x + ml, y + mt, pw, ph); c.clip();
  for (const l of o.hl || []) { c.strokeStyle = l.c || "#f43f5e"; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(x + ml, PY(l.y)); c.lineTo(x + ml + pw, PY(l.y)); c.stroke(); c.setLineDash([]); if (l.t) txt(c, l.t, x + ml + pw - 6, PY(l.y) - 12, { f: F(16), c: l.c || "#f43f5e", a: "right" }); }
  for (const l of o.vl || []) { c.strokeStyle = l.c || "#f43f5e"; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(PX(l.x), y + mt); c.lineTo(PX(l.x), y + mt + ph); c.stroke(); c.setLineDash([]); if (l.t) txt(c, l.t, PX(l.x) + 6, y + mt + 14, { f: F(16), c: l.c || "#f43f5e" }); }
  for (const s of o.ser || []) { if (!s.pts || !s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#38bdf8"; c.lineWidth = s.w || 3; if (s.dash) c.setLineDash(s.dash);
    if (!s.dotsOnly) { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(PX(p[0]), PY(p[1])) : c.moveTo(PX(p[0]), PY(p[1])))); c.stroke(); } c.setLineDash([]);
    if (s.dots || s.dotsOnly) for (const p of s.pts) { c.beginPath(); c.arc(PX(p[0]), PY(p[1]), 5, 0, TAU); c.fill(); } }
  c.restore();
}
// kv(c, x, y, w, rows [[нэр, утга, өнгө?]], lh) — HMI-ийн түлхүүр–утга мөрүүд (≥ 16 px)
function kv(c, x, y, w, rows, lh = 30, px = 18) {
  rows.forEach((r, i) => { const yy = y + i * lh; txt(c, r[0], x, yy, { f: F(px, 600), c: "#94a3b8", mw: w * 0.6, px }); txt(c, String(r[1]), x + w, yy, { f: F(px), c: r[2] || "#e2e8f0", a: "right", mw: w * 0.42, px }); });
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
const _e = T ? new T.Euler() : null, _c = T ? new T.Color() : null, _o = T ? new T.Object3D() : null, _p = T ? new T.Vector3() : null;
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
}
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 16, r2 = r) => { const g = new T.CylinderGeometry(r, r2, h, seg); g.translate(x, y + h / 2, z); return g; };
// orient(geo, a, b) — +Z тэнхлэгтэй геометрийг a → b чиглэлд, дундад нь байрлуулна
function orient(geo, a, b) { _o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); _o.rotation.set(0, 0, 0); _o.up.set(0, 1, 0); _o.lookAt(b[0], b[1], b[2]); _o.updateMatrix(); geo.applyMatrix4(_o.matrix); return geo; }
const barG = (a, b, t = 0.06) => orient(new T.BoxGeometry(t, t, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])), a, b);
function mergeG(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of gs) {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, ov * 2);
    if (g.index) { const a = g.index.array; for (let k = 0; k < a.length; k++) idx[oi + k] = a[k] + ov; oi += a.length; } else { for (let k = 0; k < n; k++) idx[oi + k] = ov + k; oi += n; }
    ov += n; g.dispose();
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.BufferAttribute(pos, 3)); m.setAttribute("normal", new T.BufferAttribute(nor, 3)); m.setAttribute("uv", new T.BufferAttribute(uv, 2)); m.setIndex(new T.BufferAttribute(idx, 1)); return m;
}
const solid = (X, gs, hex, o, parent) => { const m = new T.Mesh(mergeG(gs), own(X, hex, o)); m.castShadow = true; (parent || X.g).add(m); return m; };
// урьдчилан хуваарилсан шугам: set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 3; (o.parent || X.g).add(ln);
  return { ln, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// хөлтэй HMI дэлгэц: {g, scr} (X.screen, канвас ≥ 768 px өргөн)
function board(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 900, bg: o.bg || "#0b1222" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.35, 0, -0.06); g.add(leg); }); }
  if (o.at) { g.position.set(o.at[0], o.at[1] || 0, o.at[2]); g.rotation.y = o.ry || 0; } X.g.add(g);
  return { g, scr };
}
// үйлдвэрийн шал (бетон, шар аюулгүйн зураас) — диорамын суурь
function slab(X, w, d, x = 0, z = 0, o = {}) {
  const [cv, c] = canvas(512, 256); c.fillStyle = o.c || "#9aa1a9"; c.fillRect(0, 0, 512, 256); const r = rng(77);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() < 0.5 ? "60,64,70" : "220,224,228"},${0.05 + r() * 0.08})`; c.fillRect(r() * 512, r() * 256, 2 + r() * 4, 2 + r() * 4); }
  c.strokeStyle = "#eab308"; c.lineWidth = 6; c.strokeRect(8, 8, 496, 240);
  const m = X.box(w, 0.08, d, own(X, "#ffffff", { r: 0.9, map: ctex(cv) })); m.receiveShadow = true; m.position.set(x, 0, z); X.g.add(m); return m;
}
// ган хүрээ (багана + дам нуруу) — нэг draw call
function frame(X, x0, x1, z0, z1, h, o = {}) {
  const t = o.t || 0.09, gs = [];
  for (const x of [x0, x1]) for (const z of [z0, z1]) gs.push(boxG(t, h, t, x, 0, z));
  for (const y of o.lv || [h]) { gs.push(boxG(x1 - x0 + t, t, t, (x0 + x1) / 2, y - t, z0), boxG(x1 - x0 + t, t, t, (x0 + x1) / 2, y - t, z1), boxG(t, t, z1 - z0, x0, y - t, (z0 + z1) / 2), boxG(t, t, z1 - z0, x1, y - t, (z0 + z1) / 2)); }
  return solid(X, gs, o.c || "#2563eb", { m: 0.4, r: 0.45 });
}
// туузан дамжуурга: pts — туузны дээд гадаргын цэгүүд; {len, at(s) → _p, run(v), tick(dt)} — тууз текстурын шилжилтээр хөдөлнө
function conveyor(X, pts, w = 0.5, o = {}) {
  const [cv, c] = canvas(64, 128); c.fillStyle = "#1c1f24"; c.fillRect(0, 0, 64, 128); c.strokeStyle = "#3b4048"; c.lineWidth = 6;
  for (let y = 0; y < 128; y += 32) { c.beginPath(); c.moveTo(4, y + 20); c.lineTo(32, y + 6); c.lineTo(60, y + 20); c.stroke(); }
  const tex = ctex(cv); tex.wrapS = tex.wrapT = T.RepeatWrapping;
  const segs = [], beltG = [], steel = [], idl = []; let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); segs.push({ a, b, l, s0: len }); len += l;
    const pg = new T.PlaneGeometry(w, l); pg.rotateX(-Math.PI / 2); const uv = pg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * l * 1.6); beltG.push(orient(pg, a, b));
    for (const sd of [-1, 1]) { const g = new T.BoxGeometry(0.05, 0.1, l); g.translate(sd * (w / 2 + 0.04), -0.06, 0); steel.push(orient(g, a, b)); }
    const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), pitch = -Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]));
    for (let s = 0.15; s < l; s += 0.32) { const f = s / l; idl.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f) - 0.045, lerp(a[2], b[2], f), yaw, pitch]); }
    for (let s = 0.3; s < l; s += 1.4) { const f = s / l, x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), z = lerp(a[2], b[2], f); if (y > 0.25) steel.push(boxG(0.06, y - 0.1, 0.06, x, 0, z)); }
  }
  const belt = new T.Mesh(mergeG(beltG), own(X, "#ffffff", { r: 0.85, map: tex })); X.g.add(belt);
  const st = solid(X, steel, o.c || "#64748b", { m: 0.5, r: 0.4 });
  const ig = new T.CylinderGeometry(0.035, 0.035, w * 0.98, 10); ig.rotateZ(Math.PI / 2);
  const im = imesh(X, ig, own(X, "#9ca3af", { m: 0.7, r: 0.3 }), Math.max(1, idl.length)); idl.forEach((p, i) => put(im, i, p[0], p[1], p[2], 1, 1, 1, p[3], p[4], 0)); im.instanceMatrix.needsUpdate = true;
  let v = 0;
  const C = { len, belt, steel: st, w, segs,
    at(s, out = _p) { s = clamp(s, 0, len); let k = 0; while (k < segs.length - 1 && s > segs[k].s0 + segs[k].l) k++; const g = segs[k], f = g.l > 0 ? (s - g.s0) / g.l : 0; return out.set(lerp(g.a[0], g.b[0], f), lerp(g.a[1], g.b[1], f), lerp(g.a[2], g.b[2], f)); },
    run(sp) { v = fin(sp); }, get v() { return v; },
    tick(dt) { if (v) { tex.offset.y = (tex.offset.y - v * dt * 1.6) % 1; } } };
  return C;
}
// нүүрсний хэсгүүд: InstancedMesh (икосаэдр, flat) + төлвийн массив — горим өөрөө хөдөлгөнө
function lumps(X, n, o = {}) {
  const im = imesh(X, new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.15, flatShading: true }), n, o.parent);
  const B = { im, n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), vz: new Float32Array(n),
    s: new Float32Array(n), u: new Float32Array(n), k: new Int16Array(n), on: new Uint8Array(n),
    col(i, hex) { im.setColorAt(i, typeof hex === "string" ? X.col(hex) : hex); },
    show(i) { const s = B.s[i]; put(im, i, B.x[i], B.y[i], B.z[i], s, s * 0.78, s * 0.92, i * 2.39 + B.u[i] * 0.7, i * 1.3, 0); },
    off(i) { B.on[i] = 0; hide(im, i); },
    flush() { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } };
  const r = rng(o.seed || 11); for (let i = 0; i < n; i++) { hide(im, i); _c.copy(X.col(o.hex || "#22252a")).multiplyScalar(0.6 + r() * 0.6); im.setColorAt(i, _c); } B.flush();
  return B;
}
// шингэн/дээж урсах хоолой (тэнхлэгийн дагуу гүйх зураастай)
function pipe(X, pts, r = 0.06, hex = "#475569") { const m = X.tube(pts, r, hex, { r: 0.4, m: 0.5 }); X.g.add(m); return m; }
// эргэх биет (сэнс, хүрд) — тойрог зураастай тэмдэг
const spinMark = (X, r, hex = "#facc15") => { const m = X.box(r * 1.9, 0.02, 0.06, hex); return m; };

const M = {};

/* ======================= struct — петрографи (мацерал, Ro), ойролцоо шинжилгээ, зэрэглэл ======================= */
M.struct = (X) => {
  const P = X.p;
  // мацерал [V, I, L, MM] эзл. %, Ro — витринитийн (хүрэнд гуминитийн) ойлт, %; M_ad, A_ad, V_daf, % — сургалтын утга
  const CS = {
    tt: { n: "Таван толгой (Цанхи) — коксжих нүүрс", Ro: 1.06, sd: 0.06, mac: [64, 31, 2, 3], M: 1.1, A: 17.8, Vd: 27.5, lump: "#141518" },
    ns: { n: "Нарийн сухайт — тослог нүүрс", Ro: 0.82, sd: 0.05, mac: [70, 23, 4, 3], M: 1.8, A: 12.6, Vd: 33.0, lump: "#18191c" },
    nl: { n: "Налайх — дэгдэмхий ихтэй битум", Ro: 0.58, sd: 0.045, mac: [74, 17, 6, 3], M: 4.6, A: 15.5, Vd: 40.5, lump: "#1d1d1f" },
    bn: { n: "Багануур — хүрэн нүүрс", Ro: 0.37, sd: 0.035, mac: [79, 11, 6, 4], M: 13.5, A: 11.2, Vd: 46.5, lump: "#2b2118" },
    sh: { n: "Шивээ-Овоо — хүрэн нүүрс", Ro: 0.31, sd: 0.03, mac: [76, 13, 6, 5], M: 15.2, A: 14.8, Vd: 48.0, lump: "#30251a" },
    an: { n: "Антрацит (жишиг дээж)", Ro: 3.05, sd: 0.14, mac: [86, 12, 0, 2], M: 1.4, A: 8.6, Vd: 6.2, lump: "#0d0e10" },
  };
  const STD = { sp: ["Сапфир 0.59 %", 0.59], yag: ["Иттрий-хөнгөн цагааны гранат 0.90 %", 0.90], ggg: ["Гадолини-галлийн гранат 1.72 %", 1.72], cz: ["Куб циркони 3.16 %", 3.16] };
  const RO = [0.25, 0.4, 0.5, 0.7, 0.9, 1.1, 1.3, 1.6, 2.0, 2.5, 3.0, 4.0], VD = [53, 48, 44, 38, 33, 28, 24, 19, 12, 8, 6, 4];
  const MN = ["Витринит V", "Инертинит I", "Липтинит L", "Эрдэс MM"], MC = ["#8b8f97", "#e7dcc0", "#3a3340", "#a16207"];
  const ST = [{ n: "Чийг M_ad (ISO 11722)", T: 107, c: 0 }, { n: "Дэгдэмхий V_ad (ISO 562)", T: 900, c: 1 }, { n: "Үнс A_ad (ISO 1171)", T: 815, c: 2 }];
  /* ---- 3D: петрографийн ба химийн лабораторийн хэсэг ---- */
  slab(X, 15.6, 6.8, 0, 0, { c: "#b8bec6" });
  const mic = X.microscope(); X.add(mic.g, -5.4, 0.08, -0.9); X.tag(mic.g, "Ойлтын гэрлийн микроскоп, тосон иммерс ×500, фотометр (ISO 7404-5)");
  const pel = X.cyl(0.36, 0.36, 0.16, own(X, "#101114", { m: 0.55, r: 0.12 })); pel.position.set(0, mic.stageY + 0.02, 0.25); mic.g.add(pel);
  const pm = X.rbox(0.55, 0.45, 0.5, 0.05, "#334155"); pm.position.set(0, 4.45, -0.55); mic.g.add(pm);
  const fur = new T.Group(); X.add(fur, -1.7, 0.08, -1.8); fur.add(X.rbox(2.6, 2.3, 2.0, 0.1, "#d4d8de", { r: 0.5 }));
  const glowM = own(X, "#3b0d0d", { e: "#ff5a1f", ei: 0 }), cav = new T.Mesh(new T.BoxGeometry(1.4, 0.9, 0.04), glowM); cav.position.set(0, 1.05, 1.0); fur.add(cav);
  const door = X.rbox(1.7, 0.18, 0.5, 0.04, "#94a3b8", { m: 0.3 }); door.position.set(0, 0.42, 1.25); fur.add(door);
  const fscr = X.screen(1.1, 0.42, { px: 420, bg: "#111827", fg: "#fb923c" }); fscr.mesh.position.set(0, 1.92, 1.012); fur.add(fscr.mesh); X.tag(fur, "Муфель зуух: 107 °C (N₂), 900 °C × 7 мин, 815 °C");
  const bal = X.device({ w: 1.7, h: 0.6, d: 1.5, screen: { w: 1.2, h: 0.32, y: 0.36, px: 420, fg: "#a7f3d0" } }); X.add(bal.g, 1.1, 0.08, -1.1); X.tag(bal.g, "Аналитик жин 0.1 мг");
  const pan = X.cyl(0.42, 0.42, 0.03, "#cbd5e1", { m: 0.8, r: 0.2 }); pan.position.set(0, 0.6, -0.1); bal.g.add(pan);
  const des = X.lathe([[0.01, 0], [0.75, 0], [0.8, 0.5], [0.7, 0.9], [0.3, 1.15], [0.01, 1.2]], X.glass()); des.renderOrder = 2; X.add(des, 2.9, 0.08, -1.3); X.tag(des, "Эксикатор (силикагель)");
  const cruG = new T.LatheGeometry([[0.01, 0], [0.16, 0], [0.22, 0.24], [0.24, 0.26]].map((p) => new T.Vector2(p[0], p[1])), 20), cru = [];
  const HOME = [[-0.2, 0.08, 0.6], [0.35, 0.08, 0.6], [0.9, 0.08, 0.6]], IN = [-1.7, 0.7, -1.4];
  for (let i = 0; i < 3; i++) { const m = new T.Mesh(cruG, own(X, i === 1 ? "#e5e7eb" : "#f5f5f4", { r: 0.35, side: true })); m.position.set(...HOME[i]); X.g.add(m); cru.push(m);
    const smp = new T.Mesh(new T.CircleGeometry(0.17, 16), own(X, "#111111", { r: 0.9 })); smp.rotation.x = -Math.PI / 2; smp.position.y = 0.06; m.add(smp); m.userData.smp = smp; }
  X.tag(cru[0], "Шилэн аяга — чийг"); X.tag(cru[1], "Тагтай цахиурын тигель — дэгдэмхий"); X.tag(cru[2], "Шаазан аяга — үнс");
  const tray = X.box(2.2, 0.12, 1.3, "#57534e", { m: 0.3 }); X.add(tray, 3.3, 0.08, 1.5); X.tag(tray, "Нүүрсний дээж (−212 мкм аналитик ба кесок)");
  const LB = lumps(X, 36, { seed: 5 }); for (let i = 0; i < 36; i++) { LB.x[i] = 2.4 + (i % 9) * 0.22; LB.z[i] = 1.05 + ((i / 9) | 0) * 0.28; LB.y[i] = 0.3; LB.s[i] = 0.09 + (i * 37 % 7) * 0.008; LB.show(i); } LB.flush();
  const hm = board(X, 4.6, 2.8, 0.9, { at: [5.3, 0.08, -1.4], ry: -0.38 });
  const ov = X.overlay({ title: "Микроскопын талбай (тосонд ×500)", round: true, w: 260, h: 260 });
  X.label("Микроскоп + фотометр", [-5.4, 5.4, -0.9]); X.label("Муфель зуух", [-1.7, 2.9, -1.8]); X.label("HMI: Ro, мацерал, зэрэглэл", [5.3, 4.0, -1.4]);

  /* ---- төлөв ---- */
  let seed = 1, cnt = [0, 0, 0, 0], N = 0, ro = [], px = null, pxN = 0, job = null, ranked = null, rPC = null, rRO = null, fT = 20, dirty = true, lastCls = 0, shownT = -1;
  const S = () => CS[P.smp] || CS.tt, gHM = gate(8);
  const vdCurve = (r) => interp(RO, VD, r);
  const bias = () => 0.03 * (S().Ro - (STD[P.std] || STD.yag)[1]);
  function pickCls(r) { const m = S().mac; let u = r() * 100; for (let k = 0; k < 4; k++) { if ((u -= m[k]) < 0) return k; } return 0; }
  function addPoint() { const k = pickCls(rPC); cnt[k]++; N++; lastCls = k; return k; }
  function addRo() { const s = S(), v = Math.max(0.1, s.Ro + bias() + s.sd * rRO.g() + 0.008 * rRO.g()); ro.push(v); return v; }
  function proxCalc() {
    const s = S(), r = rng(seed ^ 0x3333), Vad = s.Vd * (100 - s.M - s.A) / 100, out = [];
    for (let d = 0; d < 2; d++) {
      const m1 = 15 + r() * 4, ms1 = 1 + 0.03 * r.g(), m2 = m1 + ms1, m3 = m2 - ms1 * (s.M + 0.04 * r.g()) / 100;
      const m4 = 12 + r() * 3, ms2 = 1 + 0.03 * r.g(), m5 = m4 + ms2, m6 = m5 - ms2 * (s.M + Vad + 0.1 * r.g()) / 100;
      const m7 = 17 + r() * 4, ms3 = 1 + 0.03 * r.g(), m8 = m7 + ms3, m9 = m7 + ms3 * (s.A + 0.06 * r.g()) / 100;
      const q = (v) => Math.round(v * 1e4) / 1e4, M_ = (q(m2) - q(m3)) / (q(m2) - q(m1)) * 100;
      out.push({ m: [[q(m1), q(m2), q(m3)], [q(m4), q(m5), q(m6)], [q(m7), q(m8), q(m9)]], M: M_, V: (q(m5) - q(m6)) / (q(m5) - q(m4)) * 100 - M_, A: (q(m9) - q(m7)) / (q(m8) - q(m7)) * 100 });
    }
    return out;
  }
  const avg = (k) => px ? (px[0][k] + px[1][k]) / 2 : NaN;
  const rLim = (k, v) => k === "M" ? (v < 5 ? 0.15 : 0.25) : k === "V" ? 0.3 : v < 10 ? 0.2 : 0.02 * v; // давталтын хязгаар — сургалтын утга
  const roStat = () => { const n = ro.length; if (!n) return null; let s = 0, s2 = 0, a = 9, b = 0; for (const v of ro) { s += v; s2 += v * v; a = Math.min(a, v); b = Math.max(b, v); } const m = s / n; return { n, m, sd: n > 1 ? Math.sqrt(Math.max(0, (s2 - n * m * m) / (n - 1))) : 0, a, b }; };
  function rankOf(r) {
    if (r < 0.5) return ["Бага зэрэглэл (low rank)", r < 0.4 ? "хүрэн нүүрс (лигнит)" : "суббитум"]; if (r < 0.6) return ["Дунд зэрэглэл D", "өндөр дэгдэмхийт битум"];
    if (r < 1.0) return ["Дунд зэрэглэл C", "битум"]; if (r < 1.4) return ["Дунд зэрэглэл B", "битум (коксжих цонх)"]; if (r < 2.0) return ["Дунд зэрэглэл A", "дэгдэмхий багатай битум"];
    if (r < 3.0) return ["Өндөр зэрэглэл C", "хагас антрацит"]; if (r < 4.0) return ["Өндөр зэрэглэл B", "антрацит"]; return ["Өндөр зэрэглэл A", "мета-антрацит"];
  }
  function astmOf(vd) { const fc = 100 - vd; return fc >= 98 ? "мета-антрацит (ma)" : fc >= 92 ? "антрацит (an)" : fc >= 86 ? "хагас антрацит (sa)" : fc >= 78 ? "дэгдэмхий багатай битум (lvb)" : fc >= 69 ? "дунд дэгдэмхийт битум (mvb)" : vd > 45 ? "хүрэн / суббитум (илчлэгээр тодруулна)" : "өндөр дэгдэмхийт битум (hvb A/B/C — илчлэгээр)"; }
  const vdaf = () => { const M_ = avg("M"), A_ = avg("A"), V_ = avg("V"); return V_ / (100 - M_ - A_) * 100; };

  /* ---- харагдац ---- */
  function field(k, cls, roV) {
    const c = ov.ctx, W = ov.W, H = ov.H, r = rng(seed ^ (k * 7919 + 13)), s = S(), g = clamp(55 + s.Ro * 52, 50, 215) | 0;
    const shade = [`rgb(${g},${g + 2},${g + 6})`, `rgb(${clamp(g + 70, 150, 245) | 0},${clamp(g + 62, 140, 238) | 0},${clamp(g + 40, 120, 220) | 0})`, "#2a2430", "#4b4038"];
    c.fillStyle = "#0c0c0f"; c.fillRect(0, 0, W, H);
    const blob = (x, y, rx, ry, a, cl) => { c.fillStyle = shade[cl]; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); if (cl === 3 && r() < 0.6) { c.fillStyle = "#f2e39b"; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + (r() - 0.5) * rx, y + (r() - 0.5) * ry, 2 + r() * 3, 0, TAU); c.fill(); } } };
    for (let i = 0; i < 14; i++) blob(r() * W, r() * H, 30 + r() * 70, 18 + r() * 40, r() * 3, pickCls(r));
    blob(W / 2 + (r() - 0.5) * 10, H / 2 + (r() - 0.5) * 10, 34 + r() * 16, 22 + r() * 12, r() * 3, cls);
    if (cls === 2) { c.strokeStyle = "#5b4b66"; c.lineWidth = 3; c.beginPath(); c.ellipse(W / 2, H / 2, 30, 8, 0.4, 0, TAU); c.stroke(); }
    c.strokeStyle = "rgba(248,250,252,.9)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(W / 2 - 40, H / 2); c.lineTo(W / 2 + 40, H / 2); c.moveTo(W / 2, H / 2 - 40); c.lineTo(W / 2, H / 2 + 40); c.stroke();
    if (roV != null) { c.strokeStyle = "#22d3ee"; c.lineWidth = 2; c.beginPath(); c.arc(W / 2, H / 2, 8, 0, TAU); c.stroke(); txt(c, `R = ${roV.toFixed(2)} %`, W / 2, H * 0.8, { f: F(18), c: "#22d3ee", a: "center" }); }
    else { c.fillStyle = "rgba(2,6,23,.7)"; c.fillRect(W / 2 - 92, H * 0.8 - 14, 184, 28); txt(c, `${MN[cls]} · N ${N}`, W / 2, H * 0.8, { f: F(16), c: "#e2e8f0", a: "center" }); }
  }
  function drawHM() {
    const c = hm.scr.ctx, W = hm.scr.W, H = hm.scr.H, rs = roStat(), s = S();
    c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, H); txt(c, "ПЕТРОГРАФИ · ОЙРОЛЦОО ШИНЖИЛГЭЭ", 18, 26, { f: F(22), c: "#fbbf24", mw: W - 36, px: 22 });
    txt(c, s.n, 18, 58, { f: F(18, 600), c: "#cbd5e1", mw: W - 36 });
    const bw = W * 0.52, bh = H - 96; c.fillStyle = "#111a2e"; c.fillRect(14, 80, bw, bh);
    if (rs) { const lo = Math.floor(rs.a / 0.05) * 0.05, nb = clamp(Math.ceil((rs.b - lo) / 0.05) + 1, 1, 40), h = new Array(nb).fill(0); for (const v of ro) h[clamp(((v - lo) / 0.05) | 0, 0, nb - 1)]++; const mx = Math.max(...h);
      for (let i = 0; i < nb; i++) { const x = 30 + i * (bw - 40) / nb, hh = h[i] / mx * (bh - 70); c.fillStyle = "#38bdf8"; c.fillRect(x, 80 + bh - 34 - hh, (bw - 40) / nb - 3, hh); }
      txt(c, `Ro: R̄ = ${rs.m.toFixed(3)} %, s = ${rs.sd.toFixed(3)}, n = ${rs.n}`, 26, 100, { f: F(18), c: "#e2e8f0", mw: bw - 30 }); txt(c, `${lo.toFixed(2)} … ${(lo + nb * 0.05).toFixed(2)} % (0.05 % анги)`, 26, 80 + bh - 16, { f: F(16, 600), c: "#94a3b8", mw: bw - 30 });
    } else txt(c, "Ro уншилт алга", 30, 80 + bh / 2, { f: F(20), c: "#64748b" });
    const rows = [["Цэг N", N, N >= 500 ? "#4ade80" : "#fbbf24"]]; for (let k = 0; k < 4; k++) rows.push([MN[k], N ? nf(cnt[k] / N * 100, 1) + " %" : "—", MC[k]]);
    if (pxN >= 1) rows.push(["M_ad", nf(avg("M"), 2) + " %"]); if (pxN >= 2) rows.push(["V_ad / V_daf", nf(avg("V"), 2) + " / " + nf(vdaf(), 1) + " %"]); if (pxN >= 3) rows.push(["A_ad / FC_ad", nf(avg("A"), 2) + " / " + nf(100 - avg("M") - avg("V") - avg("A"), 2) + " %"]);
    if (ranked) rows.push(["ISO 11760", ranked[0], "#fbbf24"]);
    kv(c, bw + 30, 100, W - bw - 46, rows, 40, 22);
    hm.scr.mesh.material.map.needsUpdate = true;
  }
  function setChart() {
    const cv = P.cv, rs = roStat();
    if (cv === "ro") { X.chartCfg({ x: "Ro, % (0.05 % анги)", y: "Уншилтын тоо", type: "line", series: [{ n: "Ro", c: "#0284c7" }], lines: rs ? [{ y: 0, n: `R̄ ${rs.m.toFixed(2)} %` }] : [] }); X.plotClear();
      if (rs) { const lo = Math.floor(rs.a / 0.05) * 0.05, nb = clamp(Math.ceil((rs.b - lo) / 0.05) + 1, 1, 40), h = new Array(nb).fill(0); for (const v of ro) h[clamp(((v - lo) / 0.05) | 0, 0, nb - 1)]++; X.bars(h.map((v, i) => [(lo + i * 0.05).toFixed(2), v, "#0284c7"])); } return; }
    if (cv === "mac") { X.chartCfg({ x: "Мацерал", y: "Эзлэхүүн, %", type: "line", series: [{ n: "%" }], lines: [] }); X.plotClear(); if (N) X.bars(cnt.map((v, k) => [MN[k], +(v / N * 100).toFixed(1), MC[k]])); return; }
    if (cv === "px") { X.chartCfg({ x: "Үзүүлэлт (ad)", y: "%", type: "line", series: [{ n: "%" }], lines: [] }); X.plotClear(); if (pxN >= 3) X.bars([["M", +avg("M").toFixed(2), "#38bdf8"], ["V", +avg("V").toFixed(2), "#f97316"], ["A", +avg("A").toFixed(2), "#a8a29e"], ["FC", +(100 - avg("M") - avg("V") - avg("A")).toFixed(2), "#1f2937"]]); return; }
    X.chartCfg({ x: "Ro, %", y: "V_daf, %", type: "line", xr: [0, 3.5], yr: [0, 56], series: [{ n: "Витринитэд баян нүүрсний муруй", c: "#64748b" }, { n: "Дээж (хэмжсэн)", c: "#e11d48" }], lines: [{ x: 0.5, n: "0.5" }, { x: 2.0, n: "2.0" }] }); X.plotClear();
    X.plotSet(0, RO.filter((r) => r <= 3.5).map((r, i) => [r, VD[i]])); if (rs && pxN >= 3) X.plotSet(1, [[rs.m, vdaf()]]);
  }
  function setLumps() { const c = X.col(S().lump); for (let i = 0; i < 36; i++) { _c.copy(c).multiplyScalar(0.7 + (i * 13 % 9) * 0.07); LB.col(i, _c); } LB.flush(); pel.material.color.copy(X.col(S().lump)); }
  function startJob(k) {
    if (job) { X.note("Өмнөх ажил дуусаагүй байна"); return; }
    if (k === "pc") { ov.show(true); job = { k, left: +P.pts, t: 0 }; }
    else if (k === "ro") { ov.show(true); job = { k, left: +P.nro, t: 0 }; }
    else if (k === "px") { if (pxN >= 3) { X.note("Ойролцоо шинжилгээ хийгдсэн — шинэ брикет авна уу"); return; } job = { k, st: pxN, t: 0 }; }
  }
  function pxRows(st) { const d = ST[st], key = ["M", "V", "A"][st]; for (let i = 0; i < 2; i++) { const m = px[i].m[st]; X.row([d.n, `${i + 1}-р давталт`, m[0].toFixed(4), m[1].toFixed(4), m[2].toFixed(4), nf(px[i][key], 2) + " %"]); }
    const dd = Math.abs(px[0][key] - px[1][key]), lim = rLim(key, avg(key)); X.row([d.n, "Дундаж, зөрүү", "—", "—", "r ≤ " + nf(lim, 2), `${nf(avg(key), 2)} % (Δ ${nf(dd, 2)} ${dd <= lim ? "✓" : "✗ давт"})`]); }
  function rank() {
    const rs = roStat(); if (!rs || rs.n < 50 || pxN < 3 || N < 100) { X.note("Ro ≥ 50 уншилт, ≥ 100 цэг, ойролцоо шинжилгээ шаардлагатай", true); return; }
    ranked = rankOf(rs.m); const s = S(), vd = vdaf(), dv = vd - vdCurve(rs.m), ciV = 1.96 * Math.sqrt(cnt[0] / N * (1 - cnt[0] / N) / N) * 100;
    const okV = Math.abs(cnt[0] / N * 100 - s.mac[0]) <= ciV + 0.5, okR = Math.abs(rs.m - s.Ro) <= 0.03, okP = ["M", "V", "A"].every((k) => Math.abs(px[0][k] - px[1][k]) <= rLim(k, avg(k)));
    let sc = 0; sc += N >= 500 ? 20 : N / 25; sc += rs.n >= 100 ? 20 : rs.n / 5; sc += okV ? 15 : 0; sc += okR ? 20 : Math.abs(bias()) > 0.03 ? 5 : 10; sc += okP ? 15 : 5; sc += Math.abs(dv) <= 4 ? 10 : 5; sc = Math.round(Math.min(100, sc));
    X.row(["Зэрэглэл", `Ro n = ${rs.n}`, `R̄ ${rs.m.toFixed(3)}`, `s ${rs.sd.toFixed(3)}`, `V_daf ${nf(vd, 1)}`, ranked[0]]);
    X.result(`<b>${ranked[0]}</b> (ISO 11760) — ${ranked[1]}; ASTM D388 (FC_daf ≈ ${nf(100 - vd, 1)} %): ${astmOf(vd)}. R̄<sub>o</sub> = ${rs.m.toFixed(3)} % (s = ${rs.sd.toFixed(3)}, n = ${rs.n}${rs.n < 100 ? " — ISO 7404-5-д 100 уншилт зөвлөнө" : ""}); жишиг ${(STD[P.std] || STD.yag)[0]}${Math.abs(bias()) > 0.02 ? " — дээжийн ойлтоос хол, шугаман бус алдаа ≈ " + nf(bias(), 3) + " %" : ""}. ` +
      `Витринит ${nf(cnt[0] / N * 100, 1)} ± ${nf(ciV, 1)} % (95 %, N = ${N}). V<sub>daf</sub> = ${nf(vd, 1)} % ба муруйн ${nf(vdCurve(rs.m), 1)} %: ${Math.abs(dv) <= 4 ? "нийцтэй" : dv < 0 ? "бага — инертинит их" : "их — липтинит их эсвэл исэлдсэн"}. Ойролцоо шинжилгээний давталт ${okP ? "хязгаарт" : "хэтэрсэн — давтах"}. <b>Оноо ${sc}/100</b>`);
    X.step(5); setChart(); dirty = true;
  }
  const clearAll = () => { cnt = [0, 0, 0, 0]; N = 0; ro = []; pxN = 0; ranked = null; job = null; rPC = rng(seed ^ 0x1111); rRO = rng(seed ^ 0x2222); px = proxCalc(); cru.forEach((m, i) => m.position.set(...HOME[i])); dirty = true; };

  const I = {
    title: "Нүүрсний бүтэц: мацералын петрографи, витринитийн ойлт Ro ба ойролцоо шинжилгээгээр зэрэглэл тогтоох",
    goal: "Өнгөлсөн брикетэд <b>ISO 7404-3</b>-аар мацералын цэгийн тоолол хийж витринит, инертинит, липтинит, эрдэс бодисын хувийг 95 % итгэлцэлтэй тодорхойлох; <b>ISO 7404-5</b>-аар витринитийн ойлтын гистограммыг (R̄<sub>o</sub>, s) авах; <b>ISO 17246</b>-ийн ойролцоо шинжилгээг (чийг, дэгдэмхий, үнс, тогтмол C) давхар тодорхойлж давталтыг шалгах; <b>ISO 11760</b> ба <b>ASTM D388</b>-аар зэрэглэлийг тогтоож Ro ↔ V<sub>daf</sub> уялдааг үнэлэх.",
    kit: ["Ойлтын гэрлийн микроскоп, тосон иммерсийн объектив ×50, фотометр (546 нм)", "Ойлтын жишиг: сапфир, YAG, GGG, куб циркони", "Өнгөлсөн брикет (−1 мм нүүрс + эпокси, ISO 7404-2)", "Цэгийн тоолуур (механик шат 0.4 мм)", "Муфель зуух 1000 °C, хатаах шүүгээ 107 °C (N₂)", "Аналитик жин 0.1 мг, эксикатор", "Шилэн аяга, тагтай цахиурын тигель, шаазан аяга"],
    theory: "<p><b>Мацерал</b> — нүүрсний органик бүрэлдэхүүн: витринит (V, ургамлын модлог эд, хүрэн нүүрсэнд гуминит), инертинит (I, шатсан/исэлдсэн эд — фюзинит, семифюзинит, инертжих), липтинит (L, спор, давирхай, кутикул — устөрөгчөөр баян). Цэгийн тоолол (ISO 7404-3): ≥ 500 цэг, хувь p = n<sub>i</sub>/N, 95 % итгэлцэл ±1.96·√(p(1 − p)/N).</p>" +
      "<p><b>Витринитийн ойлт</b> (ISO 7404-5, ASTM D2798): тосонд (n = 1.518), 546 нм; фотометрийг дээжийн ойлттой ойрын жишгээр тохируулна (шугаман бус алдаа). R̄<sub>o</sub> — дундаж, s — стандарт хазайлт; гистограмм 0.05 %-ийн ангиар (V-шат, ASTM D2799) — нэг давхаргын нүүрсэнд нэг оргилтой, холимогт олон оргилтой. Ro нь зэрэглэлийн (метаморфизмын) хамгийн найдвартай үзүүлэлт.</p>" +
      "<p><b>Ойролцоо шинжилгээ</b> (ISO 17246): M<sub>ad</sub> = (m₂ − m₃)/(m₂ − m₁)·100 (ISO 11722, 107 °C, N₂); V<sub>ad</sub> = (m₅ − m₆)/(m₅ − m₄)·100 − M<sub>ad</sub> (ISO 562, 900 °C, 7 мин, таглаатай); A<sub>ad</sub> = (m₉ − m₇)/(m₈ − m₇)·100 (ISO 1171, 815 °C); FC<sub>ad</sub> = 100 − M − V − A; V<sub>daf</sub> = V<sub>ad</sub>·100/(100 − M<sub>ad</sub> − A<sub>ad</sub>). Давхар тодорхойлолтын зөрүү давталтын хязгаараас (r) ихгүй байна.</p>" +
      "<p><b>Зэрэглэл:</b> ISO 11760 — Ro &lt; 0.5 % бага зэрэглэл; 0.5–0.6 D, 0.6–1.0 C, 1.0–1.4 B, 1.4–2.0 A — дунд (битум); 2.0–3.0 C, 3.0–4.0 B, &gt; 4.0 A — өндөр (антрацит). ASTM D388 — FC<sub>dmmf</sub> (энд ≈ 100 − V<sub>daf</sub>) ≥ 69 % бол дэгдэмхийгээр, бага бол илчлэгээр ангилна. Метаморфизм ихсэх тусам V<sub>daf</sub> буурч Ro өснө; муруйгаас хазайвал мацералын найрлага эсвэл исэлдэлтийг сэжиглэнэ. Энд дээжийн тоон утгууд — сургалтын утга.</p>",
    safety: "Иммерсийн тос, эпоксид бээлийтэй ажиллана; муфель зуухны 815–900 °C тигелийг урт хавчаар, халуунд тэсвэртэй бээлий, нүүрний хамгаалалттайгаар гаргаж эксикаторт хөргөнө; дэгдэмхийн туршилтад утааг соруулгаар зайлуулна; нүүрсний тоосонд P2 амны хаалт; цахилгаан зуухны хаалгыг унтраалгүй нээхгүй.",
    steps: ["Дээжийг сонгож өнгөлсөн брикетийг микроскопын тавцанд тавина (ISO 7404-2)", "≥ 500 цэгээр мацералын тоолол хийнэ (ISO 7404-3)", "Тохирох жишгээр фотометрийг тохируулж витринит дээр ≥ 100 ойлтын уншилт авна", "Чийг, дэгдэмхий, үнсийг давхар тодорхойлно (ISO 11722, 562, 1171)", "FC, V_daf-ийг тооцож давталтын хязгаартай тулгана", "ISO 11760 ба ASTM D388-аар зэрэглэлийг тогтоож Ro ↔ V_daf уялдааг шалгана"],
    params: [
      { k: "smp", n: "Нүүрсний дээж", opts: Object.keys(CS).map((k) => [k, CS[k].n]), v: "tt" },
      { k: "std", n: "Фотометрийн жишиг", opts: Object.keys(STD).map((k) => [k, STD[k][0]]), v: "ggg" },
      { k: "pts", n: "Нэг удаад тоолох цэг", min: 25, max: 100, step: 25, v: 50 },
      { k: "nro", n: "Нэг удаагийн Ro уншилт", min: 10, max: 50, step: 5, v: 25 },
      { k: "cv", n: "График", opts: [["rank", "Ro ↔ V_daf (зэрэглэл)"], ["ro", "Ro гистограмм"], ["mac", "Мацералын найрлага"], ["px", "Ойролцоо шинжилгээ"]], v: "rank" },
    ],
    actions: [{ k: "pc", n: "Цэг тоолох (ISO 7404-3)", icon: "eye", pri: true }, { k: "ro", n: "Ойлт хэмжих (Ro)", icon: "search" }, { k: "px", n: "Ойролцоо шинжилгээ (M → V → A)", icon: "fire" }, { k: "rank", n: "Зэрэглэл тогтоох", icon: "check" }, { k: "new", n: "Шинэ брикет", icon: "shuffle" }],
    chart: { x: "Ro, %", y: "V_daf, %", type: "line", series: [{ n: "Муруй" }] },
    cols: ["Шинжилгээ", "Давталт / N", "m₁ / утга", "m₂ / утга", "m₃ / утга", "Үр дүн"],
    view: { pos: [0.2, 8.8, 14.2], target: [0, 1.2, -0.8] },
    reset() { seed = newSeed(); clearAll(); setLumps(); field(0, 0); setChart(); X.result(null); },
    onParam(k) { if (k === "smp" || k === "std") { clearAll(); setLumps(); field(0, 0); X.clearRows(); X.result(null); } if (k !== "pts" && k !== "nro") setChart(); dirty = true; },
    onAction(k) {
      if (k === "pc" || k === "ro" || k === "px") { startJob(k); if (k === "pc") X.step(0); }
      else if (k === "rank") rank();
      else if (k === "new") { seed = newSeed(); clearAll(); setLumps(); field(0, 0); X.clearRows(); setChart(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const tgt = job && job.k === "px" ? ST[job.st].T : 20; fT += (tgt - fT) * Math.min(1, dt * 1.6);
      glowM.emissiveIntensity = clamp((fT - 450) / 500, 0, 1.6);
      if (job) {
        job.t += dt;
        if (job.k === "pc" || job.k === "ro") {
          if (job.t >= 0.1) { job.t = 0; if (job.k === "pc") { const k = addPoint(); field(N, k); } else field(5000 + ro.length, 0, addRo());
            pel.position.x = Math.sin(N * 0.7 + ro.length) * 0.12; pel.position.z = 0.25 + Math.cos(N * 0.37) * 0.1; dirty = true;
            if (--job.left <= 0) { const k = job.k; job = null;
              if (k === "pc") { X.row(["Мацерал (ISO 7404-3)", N, `V ${nf(cnt[0] / N * 100, 1)}`, `I ${nf(cnt[1] / N * 100, 1)}`, `L ${nf(cnt[2] / N * 100, 1)}`, `MM ${nf(cnt[3] / N * 100, 1)} %`]); if (N >= 500) X.step(1); }
              else { const rs = roStat(); X.row(["Ro (ISO 7404-5)", rs.n, `R̄ ${rs.m.toFixed(3)}`, `s ${rs.sd.toFixed(3)}`, `${rs.a.toFixed(2)}–${rs.b.toFixed(2)}`, "%"]); if (rs.n >= 100) X.step(2); }
              setChart(); } }
        } else if (job.k === "px") {
          const d = ST[job.st], m = cru[d.c], f = job.t / 2.6, a = HOME[d.c];
          const u = f < 0.25 ? ease(f / 0.25) : f > 0.75 ? ease((1 - f) / 0.25) : 1; m.position.set(lerp(a[0], IN[0], u), lerp(a[1], IN[1], u) + Math.sin(u * Math.PI) * 0.6, lerp(a[2], IN[2], u));
          m.userData.smp.material.color.copy(X.col(job.st === 2 && f > 0.6 ? "#c9c2b8" : S().lump));
          if (job.t >= 2.6) { m.position.set(...a); pxN = job.st + 1; pxRows(job.st); job = pxN < 3 ? { k: "px", st: pxN, t: 0 } : null; if (pxN >= 3) { X.step(3); X.step(4); } setChart(); dirty = true; }
        }
      }
      if (gHM(dt)) { if (dirty) { dirty = false; drawHM(); bal.scr.set(job && job.k === "px" ? [`${(px[0].m[job.st][1]).toFixed(4)} г`] : ["0.0000 г"]); }
        const tf = Math.round(fT); if (tf !== shownT) { shownT = tf; fscr.set([`${tf} °C`]); } }
    },
    read() {
      const rs = roStat(), r = [["Дээж", S().n], ["Тоолсон цэг N", N], ["Витринит / инертинит", N ? `${nf(cnt[0] / N * 100, 1)} / ${nf(cnt[1] / N * 100, 1)}` : "—", "%"]];
      if (rs) r.push(["Ro: R̄ ± s (n)", `${rs.m.toFixed(3)} ± ${rs.sd.toFixed(3)} (${rs.n})`, "%"]);
      if (pxN >= 3) r.push(["M / V / A / FC (ad)", `${nf(avg("M"), 2)} / ${nf(avg("V"), 2)} / ${nf(avg("A"), 2)} / ${nf(100 - avg("M") - avg("V") - avg("A"), 2)}`, "%"], ["V_daf", nf(vdaf(), 1), "%"]);
      r.push(["Зуухны температур", Math.round(fT), "°C"]); if (ranked) r.push(["Зэрэглэл", ranked[0]]); return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, N, nro: ro.length, pxN, rk: !!ranked }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, n = num(s.N, 0, 3000, 0) | 0, nr = num(s.nro, 0, 1000, 0) | 0, pn = num(s.pxN, 0, 3, 0) | 0;
      if (sd !== seed || n < N || nr < ro.length) { seed = sd; clearAll(); setLumps(); }
      job = null; while (N < n) addPoint(); while (ro.length < nr) addRo(); pxN = pn; cru.forEach((m, i) => m.position.set(...HOME[i]));
      if (s.rk && roStat() && pxN >= 3 && N >= 100) ranked = rankOf(roStat().m); field(N, lastCls); setChart(); dirty = true;
    },
    dispose() { cruG.dispose(); },
  };
  return I;
};

/* ======================= size — хоёр тавцант доргионт шигшүүр ======================= */
M.size = (X) => {
  const P = X.p, low = isLow();
  const DB = [0.5, 1, 2, 3.15, 4, 6.3, 8, 10, 13.2, 16, 20, 25, 31.5, 40, 50, 63, 80, 100, 125], NC = DB.length;
  const DM = DB.map((d, i) => i ? Math.sqrt(d * DB[i - 1]) : 0.25);
  const AP = [1, 3, 6, 10, 13, 20, 25, 32, 50, 75], AV = [4.5, 11, 18, 26, 30, 38, 42, 48, 60, 72]; // VSMA суурь багтаамж, т/ц·м² (1.6 т/м³) — сургалтын утга
  const SZ = { s: ["2.4 × 6.1 м", 2.4, 6.1], m: ["3.0 × 7.3 м", 3.0, 7.3], l: ["3.6 × 8.5 м", 3.6, 8.5] }, RHO = 0.85;
  const PN = ["Том ширхэг (дээд тавцан)", "Жижиг (доод тавцан)", "Нарийн (доод тавцан доор)"], PC = ["#ef4444", "#f59e0b", "#22c55e"];
  /* ---- 3D ---- */
  slab(X, 15.6, 6.8);
  const feed = conveyor(X, [[-7.7, 0.55, 0], [-4.5, 3.75, 0]], 0.55); X.tag(feed.belt, "Тэжээх туузан дамжуурга (бутласан ROM нүүрс)");
  const cO = conveyor(X, [[1.2, 0.9, -1.7], [7.5, 1.5, -1.7]], 0.5), cM = conveyor(X, [[0.9, 0.55, 0], [7.5, 1.15, 0]], 0.5), cU = conveyor(X, [[-3.6, 0.35, 1.75], [7.5, 0.95, 1.75]], 0.5);
  [cO, cM, cU].forEach((c, i) => X.tag(c.belt, PN[i] + " — бүтээгдэхүүний тууз"));
  const piv = new T.Group(); X.add(piv, -4.2, 3.25, 0); const body = new T.Group(); piv.add(body);
  const LL = 4.8, WW = 1.5;
  const sideM = own(X, "#c2410c", { m: 0.3, r: 0.5 }); [-1, 1].forEach((s) => { const sp = new T.Mesh(new T.BoxGeometry(LL + 0.2, 1.0, 0.05), sideM); sp.position.set(LL / 2, -0.15, s * (WW / 2 + 0.03)); body.add(sp); });
  function meshTex(n) { const [cv, c] = canvas(256, 256); c.clearRect(0, 0, 256, 256); c.strokeStyle = "#cbd5e1"; c.lineWidth = Math.max(3, 40 / n); for (let i = 0; i <= n; i++) { const p = i * 256 / n; c.beginPath(); c.moveTo(p, 0); c.lineTo(p, 256); c.moveTo(0, p); c.lineTo(256, p); c.stroke(); } const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 1.25); return t; }
  const deckM = [10, 22].map((n) => new T.MeshStandardMaterial({ map: meshTex(n), transparent: true, alphaTest: 0.4, side: T.DoubleSide, metalness: 0.6, roughness: 0.35 }));
  [0, -0.45].forEach((y, i) => { const d = new T.Mesh(new T.PlaneGeometry(LL, WW), deckM[i]); d.rotation.x = -Math.PI / 2; d.position.set(LL / 2, y, 0); body.add(d); X.tag(d, i ? "Доод тавцан (полиуретан торон хавтан)" : "Дээд тавцан (ган утсан тор)"); });
  const exc = X.cyl(0.16, 0.16, WW + 0.3, "#334155", { m: 0.6 }); exc.rotation.x = Math.PI / 2; exc.position.set(LL * 0.45, 0.55, -(WW + 0.3) / 2); body.add(exc); X.tag(exc, "Хос тэнцвэргүй жингийн доргиогч");
  const excMark = X.box(0.05, 0.36, 0.05, "#facc15"); excMark.position.set(LL * 0.45, 0.55, WW / 2 + 0.17); body.add(excMark);
  const fbox = X.box(0.5, 0.6, WW, "#475569", { m: 0.4 }); fbox.position.set(-0.1, -0.05, 0); body.add(fbox);
  const sprM = own(X, "#64748b", { m: 0.7 }), spr = []; for (const x of [0.3, LL - 0.3]) for (const z of [-1, 1]) { const s = new T.Mesh(cylG(0.08, 0.5, 0, -0.5, 0, 10), sprM); s.position.set(x, -0.6, z * (WW / 2 + 0.1)); body.add(s); spr.push(s); }
  const hop = solid(X, [boxG(4.6, 0.12, 1.9, -1.8, 0.95, 0), boxG(4.6, 0.6, 0.06, -1.8, 0.95, -0.95), boxG(4.6, 0.6, 0.06, -1.8, 0.95, 0.95), boxG(0.5, 0.95, 0.5, -1.8, 0, 0.9)], "#57534e", { m: 0.3 }); X.tag(hop, "Нарийн ширхгийн юүлүүр");
  frame(X, -4.6, 1.0, -1.05, 1.05, 3.9, { lv: [3.9, 2.0], c: "#1d4ed8" });
  const chute = X.box(0.9, 0.08, 1.9, "#78716c", { m: 0.4 }); chute.rotation.x = 0.5; X.add(chute, 1.1, 1.15, -0.85);
  const hm = board(X, 4.6, 2.3, 1.75, { at: [4.2, 0.08, -3.0] });
  X.label("Доргионт шигшүүр", [-1.8, 4.7, 0]); X.label("Том ширхэг", [7.2, 2.0, -1.7]); X.label("Жижиг", [7.2, 1.6, 0]); X.label("Нарийн", [7.2, 1.4, 1.75]);
  const NL = low ? 260 : 560, B = lumps(X, NL, { seed: 21 }), cls = new Int8Array(NL), prod = new Int8Array(NL);
  /* ---- загвар ---- */
  let seed = 1, rV = rng(1), run = false, ft = 0, phase = 0, md = null, samp = null, fitR = null, evald = false, spawnAcc = 0, dirty = true;
  const gHM = gate(6);
  function model() {
    const dp = +P.dp, n = +P.n, Q = +P.Q, a1 = +P.a1, a2 = +P.a2, th = +P.th * Math.PI / 180, st = +P.st / 1000, fz = +P.rpm / 60, w = SZ[P.sz] || SZ.s, Mo = +P.M, wet = !!P.spr;
    const Fp = (d) => 1 - Math.exp(-Math.pow(d / dp, n)); const f = DB.map((d, i) => Fp(d) - (i ? Fp(DB[i - 1]) : 0)), sf = f.reduce((a, b) => a + b, 0); for (let i = 0; i < NC; i++) f[i] /= sf;
    const om = TAU * fz, K = st / 2 * om * om / GW, v = clamp(0.06 * K * Math.sqrt(st * 1000 / 10) * (1 + th * 180 / Math.PI / 25), 0.08, 0.9);
    const phi = clamp((Mo - 5) / 8, 0, 0.7) * (wet ? 0.3 : 1);
    function deck(fin_, a, dk) {
      const tot = fin_.reduce((s, x) => s + x, 0) * Q, OA = Math.pow(a / (a + 0.22 * a), 2) * (1 - 0.5 * phi * (a < 10 ? 1 : 0.3)), ae = a * Math.cos(th);
      let ov = 0; for (let i = 0; i < NC; i++) if (DM[i] >= a) ov += fin_[i] * Q;
      const hF = tot / RHO / 3600 / (w[1] * v) * 1000, hD = ov / RHO / 3600 / (w[1] * v) * 1000, hm_ = (hF + hD) / 2;
      const N0 = w[2] / v * fz * 0.12, Ne = N0 / (1 + 0.25 * hm_ / a) * (K < 3 ? K / 3 : 1);
      const E = DM.map((d) => { if (d >= ae) return 0; let p = OA * Math.pow(1 - d / ae, 2); if (d < 2) p *= 1 - phi; return 1 - Math.pow(1 - clamp(p, 0, 0.999), Ne); });
      const und = fin_.map((x, i) => x * E[i]), ovs = fin_.map((x, i) => x * (1 - E[i]));
      let mu = 0, mo = 0, mfu = 0, mfo = 0, H = 0; for (let i = 0; i < NC; i++) { if (DM[i] < a) { mfu += fin_[i]; mu += und[i]; } else { mfo += fin_[i]; mo += ovs[i]; } if (DM[i] < a / 2) H += fin_[i]; }
      const Eu = mfu > 0 ? mu / mfu : 1, Eo = mfo > 0 ? mo / mfo : 1;
      const d50 = (() => { for (let i = 1; i < NC; i++) if (E[i] < 0.5 && E[i - 1] >= 0.5) return Math.exp(lerp(Math.log(DM[i - 1]), Math.log(DM[i]), (E[i - 1] - 0.5) / (E[i - 1] - E[i] || 1))); return E[0] < 0.5 ? DM[0] : ae; })();
      const tf = tot > 0 ? tot / Q : 1, Opct = tf > 0 ? mfo / tf * 100 : 0, Hpct = tf > 0 ? H / tf * 100 : 0;
      const A = interp(AP, AV, a), Bf = clamp(1.12 - 0.005 * Opct, 0.55, 1.1), C = interp([0, 20, 40, 60, 80, 90, 100], [0.4, 0.7, 1.0, 1.4, 2.2, 3.0, 3.5], Hpct), D = dk ? 0.9 : 1, Ef = wet && a <= 10 ? 1.25 : 1, Ff = RHO / 1.6;
      const U = und.reduce((s, x) => s + x, 0) * Q, Areq = U / (A * Bf * C * D * Ef * Ff);
      return { E, und, ovs, Eu, Eo, eff: Eu * Eo, d50, hF, hD, Ne, U, Areq, fac: [A, Bf, C, D, Ef, Ff], Opct, Hpct };
    }
    const d1 = deck(f, a1, 0), d2 = deck(d1.und, a2, 1);
    const prods = [d1.ovs, d2.ovs, d2.und].map((p) => { const m = p.reduce((s, x) => s + x, 0); return { t: m * Q, f: p.map((x) => m > 0 ? x / m : 0) }; });
    const cum = (fr) => { const c = []; let s = 0; for (let i = 0; i < NC; i++) { s += fr[i]; c.push(s); } return c; };
    const dX = (fr, q) => { const c = cum(fr); for (let i = 0; i < NC; i++) if (c[i] >= q) { const c0 = i ? c[i - 1] : 0, d0 = i ? DB[i - 1] : 0; return lerp(d0, DB[i], (q - c0) / ((c[i] - c0) || 1)); } return DB[NC - 1]; };
    md = { f, K, v, phi, d1, d2, prods, dX, cum, Ainst: w[1] * w[2] * 0.9, w, a1, a2, Q };
  }
  const pctBelow = (fr, a) => { let s = 0; for (let i = 0; i < NC; i++) if (DM[i] < a) s += fr[i]; return s * 100; };
  function calcSample() {
    const r = rng(seed ^ 0x5a5a ^ Math.round(+P.Q * 7 + +P.dp * 131 + +P.a1 * 17 + +P.a2 * 3)), sets = [{ n: "Тэжээл", t: md.Q, f: md.f }].concat(md.prods.map((p, i) => ({ n: PN[i], t: p.t, f: p.f })));
    samp = sets.map((s) => { const nP = 900; const fr = s.f.map((x) => Math.max(0, x + Math.sqrt(x * (1 - x) / nP) * r.g())); const t = fr.reduce((a, b) => a + b, 0) || 1; return { n: s.n, t: s.t, f: fr.map((x) => x / t) }; });
    const c = md.cum(samp[0].f), xs = [], ys = []; for (let i = 1; i < NC - 1; i++) { const R = 1 - c[i]; if (R > 0.005 && R < 0.995) { xs.push(Math.log(DB[i])); ys.push(Math.log(-Math.log(R))); } }
    const fl = lfit(xs, ys); fitR = fl ? { n: fl.a, dp: Math.exp(-fl.b / fl.a), r2: fl.r2, xs, ys } : null;
  }
  function sample() {
    calcSample(); for (const s of samp) X.row([s.n, nf(s.t, 0), nf(md.dX(s.f, 0.8), 1), nf(md.dX(s.f, 0.5), 1), nf(pctBelow(s.f, md.a2), 1), nf(100 - pctBelow(s.f, md.a1), 1)]);
    if (fitR) X.row(["Розин–Раммлер тааруулга", "—", `n = ${nf(fitR.n, 2)}`, `d′ = ${nf(fitR.dp, 1)}`, `R² ${fitR.r2.toFixed(3)}`, "—"]);
    X.step(2); setChart(); dirty = true;
  }
  function evaluate() {
    const d1 = md.d1, d2 = md.d2, Ai = md.Ainst, ok1 = d1.Areq <= Ai, ok2 = d2.Areq <= Ai, kOK = md.K >= 3.5 && md.K <= 5.5;
    X.row(["Дээд тавцан " + md.a1 + " мм", nf(d1.U, 0), `E ${nf(d1.eff * 100, 1)} %`, `d50 ${nf(d1.d50, 1)}`, `A_шаард ${nf(d1.Areq, 1)} м²`, ok1 ? "хүрэлцэнэ" : "ачаалал хэтэрсэн"]);
    X.row(["Доод тавцан " + md.a2 + " мм", nf(d2.U, 0), `E ${nf(d2.eff * 100, 1)} %`, `d50 ${nf(d2.d50, 1)}`, `A_шаард ${nf(d2.Areq, 1)} м²`, ok2 ? "хүрэлцэнэ" : "ачаалал хэтэрсэн"]);
    let sc = 0; sc += clamp(d1.eff * 40, 0, 35); sc += clamp(d2.eff * 40, 0, 30); sc += ok1 && ok2 ? 20 : ok1 || ok2 ? 10 : 0; sc += kOK ? 10 : 0; sc += samp ? 5 : 0; sc = Math.round(Math.min(100, sc)); evald = true;
    X.result(`<b>Дээд тавцан (${md.a1} мм):</b> үр ашиг E = E<sub>u</sub>·E<sub>o</sub> = ${nf(d1.Eu * 100, 1)} % × ${nf(d1.Eo * 100, 1)} % = <b>${nf(d1.eff * 100, 1)} %</b>, d<sub>50</sub> = ${nf(d1.d50, 1)} мм, давхарга ${nf(d1.hF, 0)}→${nf(d1.hD, 0)} мм. <b>Доод (${md.a2} мм):</b> ${nf(d2.eff * 100, 1)} %, d<sub>50</sub> = ${nf(d2.d50, 1)} мм, давхарга ${nf(d2.hF, 0)} мм (${nf(d2.hF / md.a2, 1)}·a). ` +
      `G = Aω²/g = ${nf(md.K, 2)} ${kOK ? "(3.5–5.5 хүрээнд)" : "— хүрээнээс гарсан"}; тээвэрлэх хурд ${nf(md.v, 2)} м/с. VSMA: шаардлагатай ${nf(d1.Areq, 1)} / ${nf(d2.Areq, 1)} м² ба ашигтай ${nf(Ai, 1)} м² (${(SZ[P.sz] || SZ.s)[0]}). ${md.phi > 0.2 ? "Гадаргын чийг их — нарийн ширхэг наалдаж доод тавцангийн бүтээгдэхүүнд шилжиж байна; шүршлэг асаах эсвэл нүхийг томсгох." : ""} <b>Оноо ${sc}/100</b>`);
    X.step(3); X.step(4); dirty = true;
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "part") { X.chartCfg({ x: "Ширхэгийн хэмжээ d, мм", y: "Нарийн бүтээгдэхүүнд, %", type: "line", xr: [0, Math.max(60, md.a1 * 1.3)], yr: [0, 100], series: [{ n: `Дээд тавцан ${md.a1} мм`, c: "#ef4444" }, { n: `Доод тавцан ${md.a2} мм`, c: "#f59e0b" }], lines: [{ x: md.a1, n: "a₁" }, { x: md.a2, n: "a₂" }, { y: 50, n: "50 %" }] });
      X.plotClear(); const pts = (E) => DM.map((d, i) => [d, E[i] * 100]).filter((p) => p[0] <= Math.max(60, md.a1 * 1.3)); X.plotSet(0, pts(md.d1.E)); X.plotSet(1, pts(md.d2.E)); return; }
    if (cv === "psd") { X.chartCfg({ x: "d, мм", y: "Нийлбэр нэвтрэлт, %", type: "line", xr: [0, 100], yr: [0, 100], series: [{ n: "Тэжээл", c: "#334155" }].concat(PN.map((n, i) => ({ n, c: PC[i] }))), lines: [{ y: 80, n: "80 %" }] }); X.plotClear();
      [md.f].concat(md.prods.map((p) => p.f)).forEach((fr, k) => { const c = md.cum(fr); X.plotSet(k, [[0, 0]].concat(DB.map((d, i) => [d, c[i] * 100]))); }); return; }
    X.chartCfg({ x: "ln d (мм)", y: "ln(−ln R)", type: "both", fit: true, series: [{ n: "Тэжээлийн дээж", c: "#2563eb" }], lines: [] }); X.plotClear();
    if (fitR) X.plotSet(0, fitR.xs.map((x, i) => [x, fitR.ys[i]]));
  }
  function drawHM() {
    const c = hm.scr.ctx, W = hm.scr.W, H = hm.scr.H; c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, H);
    txt(c, "ДОРГИОНТ ШИГШҮҮР · HMI", 16, 24, { f: F(22), c: "#fbbf24" }); txt(c, run ? "АЖИЛЛАЖ БАЙНА" : "ЗОГССОН", W - 16, 24, { f: F(20), c: run ? "#4ade80" : "#f87171", a: "right" });
    kv(c, 16, 62, W * 0.44, [["Тэжээл", nf(md.Q, 0) + " т/ц"], ["G (Aω²/g)", nf(md.K, 2), md.K < 3.5 || md.K > 5.5 ? "#f87171" : "#4ade80"], ["Хурд", nf(md.v, 2) + " м/с"], ["Давхарга (дээд)", nf(md.d1.hF, 0) + " мм"], ["E дээд / доод", nf(md.d1.eff * 100, 0) + " / " + nf(md.d2.eff * 100, 0) + " %"], ["d50 дээд / доод", nf(md.d1.d50, 1) + " / " + nf(md.d2.d50, 1) + " мм"]], 31, 18);
    pane(c, W * 0.5, 44, W * 0.49, H - 50, { xr: [0, Math.max(60, md.a1 * 1.3)], yr: [0, 100], title: "Ангилах муруй E(d), %", ser: [{ pts: DM.map((d, i) => [d, md.d1.E[i] * 100]), c: "#ef4444" }, { pts: DM.map((d, i) => [d, md.d2.E[i] * 100]), c: "#f59e0b" }], vl: [{ x: md.a1, c: "#ef4444" }, { x: md.a2, c: "#f59e0b" }] });
    hm.scr.mesh.material.map.needsUpdate = true;
  }
  function pose() { piv.rotation.z = -(+P.th) * Math.PI / 180; }
  const deckW = (u, dk, z, out) => { const th = (+P.th) * Math.PI / 180, lx = u * LL, ly = dk ? -0.45 : 0, c = Math.cos(th), s = Math.sin(th); return out.set(-4.2 + lx * c + ly * s + body.position.x, 3.25 - lx * s + ly * c + body.position.y, z); };
  function spawn(i) {
    let u = rV() , k = 0; for (; k < NC - 1; k++) { if ((u -= md.f[k]) < 0) break; }
    cls[i] = k; B.k[i] = 0; B.u[i] = 0; B.on[i] = 1; B.z[i] = (rV() - 0.5) * 0.35; B.s[i] = clamp(0.035 + Math.pow(DM[k], 0.55) * 0.017, 0.03, 0.17);
    const sh = 0.55 + rV() * 0.5; _c.setRGB(0.05 * sh, 0.052 * sh, 0.058 * sh); B.col(i, _c);
  }
  function stepLumps(dt) {
    const sp = run ? 1 : 0; feed.run(run ? 1.4 : 0); cO.run(run ? 1.2 : 0); cM.run(run ? 1.2 : 0); cU.run(run ? 1.2 : 0);
    if (run) { spawnAcc += dt * (low ? 14 : 30) * clamp(md.Q / 500, 0.4, 1.6); while (spawnAcc >= 1) { spawnAcc--; for (let i = 0; i < NL; i++) if (!B.on[i]) { spawn(i); break; } } }
    const T1 = LL / 1.0 / clamp(md.v / 0.5, 0.5, 1.8);
    for (let i = 0; i < NL; i++) {
      if (!B.on[i]) continue; const k = B.k[i], c = cls[i];
      if (k === 0) { if (!sp) { B.show(i); continue; } B.u[i] += 1.4 * dt; const p = feed.at(B.u[i]); B.x[i] = p.x; B.y[i] = p.y + B.s[i]; B.z[i] = clamp(B.z[i], -0.2, 0.2); if (B.u[i] >= feed.len) { B.k[i] = 2; B.u[i] = 0; B.z[i] = (rV() - 0.5) * WW * 0.85; } }
      else if (k === 2 || k === 4) {
        if (!sp) { B.show(i); continue; } const dk = k === 4 ? 1 : 0; B.u[i] += dt / T1; const E = dk ? md.d2.E[c] : md.d1.E[c], lam = E >= 0.999 ? 6 : -Math.log(1 - E) / T1;
        deckW(B.u[i], dk, B.z[i], _p); B.x[i] = _p.x; B.y[i] = _p.y + B.s[i] + Math.abs(Math.sin(phase * 2 + i)) * 0.03;
        if (rV() < 1 - Math.exp(-lam * dt)) { B.k[i] = dk ? 5 : 3; B.vy[i] = 0; }
        else if (B.u[i] >= 1) { B.k[i] = 6; prod[i] = dk; B.vy[i] = 0; B.u[i] = 0; B.vx[i] = B.x[i]; B.vz[i] = B.y[i]; }
      }
      else if (k === 3 || k === 5) { B.vy[i] -= 12 * dt; B.y[i] += B.vy[i] * dt;
        if (k === 3) { const uu = clamp((B.x[i] + 4.2) / (LL * Math.cos(+P.th * Math.PI / 180)), 0, 1); deckW(uu, 1, B.z[i], _p); if (B.y[i] <= _p.y + B.s[i]) { B.k[i] = 4; B.u[i] = uu; } }
        else if (B.y[i] <= 1.1) { B.k[i] = 7; prod[i] = 2; B.u[i] = 1.8; } }
      else if (k === 6) { B.u[i] += dt * 1.6; const t = clamp(B.u[i], 0, 1), dst = prod[i] ? cM.at(0.15) : cO.at(0.15); B.x[i] = lerp(B.vx[i], dst.x, t); B.z[i] = lerp(B.z[i], dst.z + (prod[i] ? 0 : 0), t * 0.2); B.y[i] = lerp(B.vz[i], dst.y + B.s[i], t) + Math.sin(t * Math.PI) * 0.2; if (t >= 1) { B.k[i] = 7; B.u[i] = 0.15; } }
      else if (k === 7) { if (!sp) { B.show(i); continue; } const cv = prod[i] === 0 ? cO : prod[i] === 1 ? cM : cU; B.u[i] += 1.2 * dt; const p = cv.at(B.u[i]); B.x[i] = p.x; B.y[i] = p.y + B.s[i]; B.z[i] = p.z + clamp(B.z[i] - p.z, -0.18, 0.18); if (B.u[i] >= cv.len) { B.off(i); continue; } }
      B.show(i);
    }
    B.flush();
  }
  const I = {
    title: "Нүүрсний ширхэглэл: хоёр тавцант доргионт шигшүүрийн ангилах муруй, үр ашиг ба VSMA хүчин чадал",
    goal: "Бутласан ROM нүүрсийг үйлдвэрийн <b>хоёр тавцант доргионт шигшүүрээр</b> гурван бүтээгдэхүүнд ангилах: тэжээлийн ширхэглэлийг <b>Розин–Раммлерийн</b> загвараар (d′, n) тодорхойлох, нүхний хэмжээ, налуу, доргилтын G, ачаалал, гадаргын чийгийн нөлөөг <b>ангилах муруй E(d)</b>, тусгаарлах хэмжээ d<sub>50</sub>, бүтээгдэхүүний d<sub>80</sub> ба шигшүүрийн үр ашгаар үнэлэх; <b>VSMA</b>-ийн хүчин зүйлийн аргаар шаардлагатай талбайг тооцох.",
    kit: ["Хоёр тавцант налуу доргионт шигшүүр (2.4×6.1 … 3.6×8.5 м), тэнцвэргүй жингийн доргиогч", "Дээд тавцан — ган утсан тор, доод — полиуретан хавтан", "Тэжээлийн ба бүтээгдэхүүний туузан дамжуурга, туузны жин", "Механик дээж авагч (ISO 13909), шигшүүрийн цуврал ISO 565", "Доргилтын анализатор (далайц, давтамж)", "Усан шүршлэгийн хоолой"],
    theory: "<p><b>Розин–Раммлер:</b> үлдэц R(d) = exp[−(d/d′)<sup>n</sup>], нэвтрэлт F = 1 − R; ln(−ln R) = n·ln d − n·ln d′ — шулуутгаж n ба d′-ийг олно. d<sub>80</sub> — 80 % нэвтрэх хэмжээ.</p>" +
      "<p><b>Нэвтрэх магадлал (Годэн):</b> дөрвөлжин нүхэнд p = [a/(a + w)]²·(1 − d/a′)², a′ = a·cosθ (налуу тавцангийн проекц), w — утасны диаметр. N удаагийн оролдлогын дараа доош нэвтрэх хувь E(d) = 1 − (1 − p)<sup>N</sup>; N = (L/v)·f·κ / (1 + 0.25·h/a) — давхарга зузаан (h) бол нарийн ширхэг тор хүрэхгүй (stratification). Тээвэрлэх хурд v ∝ G, G = Aω²/g (3.5–5.5 g хэвийн). Гадаргын чийг 6–8 %-аас дээш бол нарийн ширхэг наалдаж, тор бөглөрнө (blinding) — шүршлэг хэрэглэнэ.</p>" +
      "<p><b>Үр ашиг:</b> E = E<sub>u</sub>·E<sub>o</sub>; E<sub>u</sub> — тэжээлийн −a хэсгээс доош нэвтэрсэн хувь, E<sub>o</sub> — +a хэсгээс дээр үлдсэн хувь; d<sub>50</sub> — E(d) = 0.5 хэмжээ. <b>VSMA:</b> A<sub>шаард</sub> = U / (A·B·C·D·E·F): A — нүхний суурь багтаамж, B — дээр үлдэх хувь, C — хагас хэмжээний (−a/2) хувь, D — тавцангийн байрлал, E — нойтон шигшилт, F = ρ<sub>овоо</sub>/1.6. Энд коэффициентүүд — сургалтын утга.</p>",
    safety: "Шигшүүрийг асаахаас өмнө LOTO (цахилгаан таслаж, цоожилж, шошголох), хамгаалалтын хаалт бүрэн эсэхийг шалгана; ажиллаж буй шигшүүрийн тавцан дээр гарахгүй, тор солихдоо доргиогчийг тэнцвэржүүлж бэхэлнэ; тууз дээрээс дээж авахдаа туузыг зогсоож (stopped-belt) түгжинэ; нүүрсний тоос — соруулга, P2 амны хаалт, чимээ 85 дБ(A)-аас их — чихэвч.",
    steps: ["Тэжээлийн ширхэглэл (d′, n), ачаалал ба нүхний хэмжээг тохируулна", "Шигшүүрийг асааж G, тээвэрлэх хурд, давхаргын зузааныг HMI-ээс уншина", "Тууз зогсоож тэжээл ба гурван бүтээгдэхүүнээс дээж авч шигшинэ (ISO 13909)", "Розин–Раммлерийг шулуутгаж n, d′-ийг олно; ангилах муруйгаас d50-г тодорхойлно", "Үр ашиг ба VSMA-ийн шаардлагатай талбайг тооцож дүгнэнэ"],
    params: [
      { k: "Q", n: "Тэжээлийн ачаалал", u: "т/ц", min: 100, max: 900, step: 25, v: 400 },
      { k: "dp", n: "Тэжээлийн d′ (Розин–Раммлер)", u: "мм", min: 5, max: 60, step: 1, v: 22 },
      { k: "n", n: "Жигд байдлын илтгэгч n", min: 0.6, max: 1.8, step: 0.05, v: 0.95 },
      { k: "a1", n: "Дээд тавцангийн нүх", opts: [["25", "25 мм"], ["32", "32 мм"], ["50", "50 мм"]], v: "32" },
      { k: "a2", n: "Доод тавцангийн нүх", opts: [["6", "6 мм"], ["10", "10 мм"], ["13", "13 мм"]], v: "10" },
      { k: "th", n: "Тавцангийн налуу θ", u: "°", min: 0, max: 25, step: 1, v: 18 },
      { k: "st", n: "Цохилтын далайц (2A)", u: "мм", min: 6, max: 14, step: 0.5, v: 9 },
      { k: "rpm", n: "Доргиогчийн хурд", u: "эрг/мин", min: 700, max: 1000, step: 10, v: 880 },
      { k: "sz", n: "Шигшүүрийн хэмжээ (W × L)", opts: Object.keys(SZ).map((k) => [k, SZ[k][0]]), v: "m" },
      { k: "M", n: "Гадаргын чийг", u: "%", min: 2, max: 14, step: 0.5, v: 6 },
      { k: "spr", n: "Усан шүршлэг (нойтон шигшилт)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["part", "Ангилах муруй E(d)"], ["psd", "Нийлбэр ширхэглэл"], ["rr", "Розин–Раммлерийн шулуутгал"]], v: "part" },
    ],
    actions: [{ k: "run", n: "Шигшүүр асаах / зогсоох", icon: "play", pri: true }, { k: "smp", n: "Дээж авч шигших (ISO 13909)", icon: "search" }, { k: "eval", n: "Үр ашиг ба VSMA тооцох", icon: "check" }, { k: "new", n: "Шинэ тэжээл (seed)", icon: "shuffle" }],
    chart: { x: "d, мм", y: "E, %", type: "line", series: [{ n: "E" }] },
    cols: ["Урсгал / тавцан", "т/ц", "d80, мм / E", "d50, мм", "−a₂ %, A", "+a₁ %, дүгнэлт"],
    view: { pos: [0.4, 7.6, 11.4], target: [0, 1.6, -0.2] },
    reset() { seed = newSeed(); rV = rng(seed); run = false; samp = null; fitR = null; evald = false; for (let i = 0; i < NL; i++) B.off(i); B.flush(); model(); pose(); setChart(); X.result(null); X.act("run", { n: "Шигшүүр асаах", on: false }); dirty = true; },
    onParam(k) { if (k !== "cv") { model(); pose(); } setChart(); dirty = true; if (k === "spr" && P.spr) X.note("Шүршлэг: нарийн ширхгийн наалдалт буурч, VSMA-ийн E хүчин зүйл 1.25"); },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Шигшүүр зогсоох" : "Шигшүүр асаах", on: run }); if (run) X.step(1); X.step(0); dirty = true; }
      else if (k === "smp") { if (run) X.note("Дээж авахын тулд туузыг зогсоож түгжив (stopped-belt)"); run = false; X.act("run", { n: "Шигшүүр асаах", on: false }); sample(); }
      else if (k === "eval") evaluate();
      else if (k === "new") { seed = newSeed(); rV = rng(seed); X.setParam("dp", 12 + (seed % 30)); X.setParam("n", +(0.75 + (seed % 9) * 0.08).toFixed(2)); model(); samp = null; fitR = null; setChart(); X.result(null); dirty = true; }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); phase += dt * (run ? 30 : 0);
      const amp = run ? 0.018 * (+P.st / 10) : 0; body.position.set(Math.cos(phase) * amp * 0.7, Math.sin(phase) * amp, 0); excMark.rotation.x = run ? phase : 0;
      feed.tick(dt); cO.tick(dt); cM.tick(dt); cU.tick(dt); stepLumps(dt);
      if (dirty && gHM(dt)) { dirty = false; drawHM(); }
    },
    read() {
      if (!md) return []; return [["Тэжээл", nf(md.Q, 0), "т/ц"], ["G = Aω²/g", nf(md.K, 2)], ["Тээвэрлэх хурд", nf(md.v, 2), "м/с"], ["Дээд тавцангийн давхарга", `${nf(md.d1.hF, 0)} → ${nf(md.d1.hD, 0)}`, "мм"],
        ["Үр ашиг дээд / доод", `${nf(md.d1.eff * 100, 1)} / ${nf(md.d2.eff * 100, 1)}`, "%"], ["d50 дээд / доод", `${nf(md.d1.d50, 1)} / ${nf(md.d2.d50, 1)}`, "мм"],
        ["Бүтээгдэхүүн том / жижиг / нарийн", md.prods.map((p) => nf(p.t, 0)).join(" / "), "т/ц"], ["d80 тэжээл", nf(md.dX(md.f, 0.8), 1), "мм"], ["VSMA шаард. (дээд/доод) / ашигтай", `${nf(md.d1.Areq, 1)} / ${nf(md.d2.Areq, 1)} / ${nf(md.Ainst, 1)}`, "м²"]];
    },
    busy: () => run,
    snap: () => ({ seed, run, smp: !!samp, ev: evald }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; rV = rng(seed); }
      model(); pose(); run = !!s.run; X.act("run", { n: run ? "Шигшүүр зогсоох" : "Шигшүүр асаах", on: run });
      if (s.smp) calcSample(); else { samp = null; fitR = null; } evald = !!s.ev; setChart(); dirty = true;
    },
    dispose() { deckM.forEach((m) => { m.map.dispose(); m.dispose(); }); },
  };
  return I;
};

/* ======================= crush — валцтай ба алхан бутлуур, HGI, энергийн хуулиуд ======================= */
M.crush = (X) => {
  const P = X.p, low = isLow();
  // HGI, ρ_овоо т/м³ — сургалтын утга
  const CS = { tt: ["Таван толгой — коксжих (зөөлөн)", 88], ns: ["Нарийн сухайт — тослог", 72], nl: ["Налайх — битум", 58], bn: ["Багануур — хүрэн нүүрс", 48], an: ["Антрацит (жишиг)", 38] };
  const REF = [36, 49, 68, 95]; // HGI-ийн жишиг дээжүүд (гэрчилгээтэй) — сургалтын утга
  const SV = [0.075, 0.15, 0.25, 0.5, 1, 2, 3, 6, 10, 13, 20, 31.5, 40, 50, 75, 100, 150, 200, 300];
  /* ---- 3D ---- */
  slab(X, 15.6, 6.8);
  frame(X, -5.9, -3.3, -1.1, 0.7, 1.85, { c: "#1d4ed8" }); frame(X, -1.8, 0.6, -1.0, 0.6, 1.25, { c: "#1d4ed8" });
  const prodC = conveyor(X, [[-6.9, 0.6, -0.2], [3.2, 1.05, -0.2]], 0.6); X.tag(prodC.belt, "Бүтээгдэхүүний тууз → дээж авагч");
  const RC = [-4.6, 2.65, -0.2], RR = 0.55, RLEN = 1.5;
  const rollG = () => { const gs = [new T.CylinderGeometry(RR, RR, RLEN, 28).rotateX(Math.PI / 2)]; for (let a = 0; a < 12; a++) for (let z = 0; z < 4; z++) { const g = new T.BoxGeometry(0.13, 0.13, 0.26); const an = a * TAU / 12 + z * 0.26; g.rotateZ(an); g.translate(Math.cos(an) * RR, Math.sin(an) * RR, -RLEN / 2 + 0.2 + z * 0.37); gs.push(g); } return mergeG(gs); };
  const rollM = own(X, "#6b7280", { m: 0.75, r: 0.35 }), rolls = [-1, 1].map((s) => { const m = new T.Mesh(rollG(), rollM); m.position.set(RC[0] + s * (RR + 0.06), RC[1], RC[2]); X.g.add(m); return m; });
  X.tag(rolls[0], "Шүдтэй валц Ø1.0 м — хоёр валцтай бутлуур"); X.tag(rolls[1], "Шүдтэй валц (эсрэг эргэнэ, хөдөлгөөнт тулгуур + пүрш)");
  const rcH = solid(X, [boxG(2.8, 1.5, 0.08, RC[0], 2.0, RC[2] - RLEN / 2 - 0.1), boxG(2.8, 1.5, 0.08, RC[0], 2.0, RC[2] + RLEN / 2 + 0.1), boxG(0.08, 1.5, RLEN + 0.2, RC[0] - 1.4, 2.0, RC[2]), boxG(0.08, 1.5, RLEN + 0.2, RC[0] + 1.4, 2.0, RC[2]),
    boxG(2.2, 0.08, 1.4, RC[0], 3.95, RC[2]), boxG(0.06, 0.7, 1.4, RC[0] - 1.1, 3.6, RC[2]), boxG(0.06, 0.7, 1.4, RC[0] + 1.1, 3.6, RC[2])], "#0f766e", { m: 0.35, r: 0.5, op: 0.55 });
  const mot = X.rbox(0.8, 0.6, 0.6, 0.06, "#1e3a8a", { m: 0.4 }); X.add(mot, -4.6, 1.9, -1.45); X.tag(mot, "Цахилгаан хөдөлгүүр 2 × 75 кВт (V-оосор)");
  const HC = [-0.6, 2.2, -0.2];
  const hmCase = X.cyl(1.0, 1.0, 1.3, own(X, "#b45309", { m: 0.3, r: 0.5, op: 0.4, side: true }), { open: true, seg: 32 }); hmCase.rotation.x = Math.PI / 2; X.add(hmCase, HC[0], HC[1], HC[2] + 0.65); X.tag(hmCase, "Алхан бутлуурын их бие (урд таг ил)");
  const rotor = new T.Group(); X.add(rotor, HC[0], HC[1], HC[2]);
  const disc = X.cyl(0.42, 0.42, 1.1, "#475569", { m: 0.7 }); disc.rotation.x = Math.PI / 2; disc.position.z = 0.55; rotor.add(disc);
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8, h = X.box(0.14, 0.42, 0.22, "#d1d5db", { m: 0.8, r: 0.3 }); h.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, (k % 2 ? 0.25 : -0.25)); h.rotation.z = a - Math.PI / 2; rotor.add(h); }
  const grI = imesh(X, new T.BoxGeometry(0.08, 0.08, 1.2), own(X, "#9ca3af", { m: 0.8 }), 9); for (let k = 0; k < 9; k++) { const a = Math.PI * (1.15 + k * 0.7 / 8); put(grI, k, HC[0] + Math.cos(a) * 0.95, HC[1] + Math.sin(a) * 0.95, HC[2]); } grI.instanceMatrix.needsUpdate = true; X.tag(grI, "Сараалж (grate) — бүтээгдэхүүний дээд хэмжээ");
  const hin = X.box(0.8, 0.9, 1.0, "#78716c", { m: 0.3 }); X.add(hin, HC[0] - 0.3, 3.05, HC[2]);
  // Хардгровын машин (ISO 5074)
  const HG = new T.Group(); X.add(HG, 5.2, 0.08, 0.7); HG.add(X.rbox(1.6, 0.9, 1.4, 0.08, "#e5e7eb", { r: 0.5 }));
  const bowl = X.cyl(0.5, 0.45, 0.22, "#64748b", { m: 0.7 }); bowl.position.y = 0.9; HG.add(bowl);
  const ballI = imesh(X, new T.SphereGeometry(0.08, 12, 8), own(X, "#e2e8f0", { m: 0.9, r: 0.15 }), 8, HG); for (let b = 0; b < 8; b++) put(ballI, b, Math.cos(b * TAU / 8) * 0.32, 1.17, Math.sin(b * TAU / 8) * 0.32); ballI.instanceMatrix.needsUpdate = true;
  const ring = new T.Group(); ring.position.y = 1.2; HG.add(ring); const rg = X.cyl(0.42, 0.42, 0.12, "#334155", { m: 0.6 }); ring.add(rg); const mk = X.box(0.8, 0.03, 0.06, "#facc15"); mk.position.y = 0.12; ring.add(mk);
  const sp = X.cyl(0.05, 0.05, 1.2, "#94a3b8", { m: 0.8 }); sp.position.y = 1.32; HG.add(sp); const wt = X.cyl(0.18, 0.18, 0.3, "#1f2937"); wt.position.y = 2.2; HG.add(wt);
  const cnt = X.screen(0.9, 0.32, { px: 360, bg: "#111827", fg: "#fde68a" }); cnt.mesh.position.set(0, 0.55, 0.71); HG.add(cnt.mesh); X.tag(HG, "Хардгровын нунтаглагдах чанарын машин (ISO 5074 / ASTM D409): 8 бөмбөлөг, 290 Н, 60 эргэлт");
  const sv = new T.Group(); X.add(sv, 7.0, 0.08, 1.5); sv.add(X.cyl(0.4, 0.4, 0.12, "#a3a3a3", { m: 0.6 })); const svT = X.cyl(0.38, 0.38, 0.25, "#d4d4d8", { m: 0.7, open: true }); svT.position.y = 0.12; sv.add(svT); X.tag(sv, "75 мкм шигшүүр + тавиур");
  const hm = board(X, 4.2, 2.3, 1.4, { at: [4.9, 0.08, -2.7] });
  X.label("Хоёр валцтай бутлуур", [RC[0], 4.6, RC[2]]); X.label("Алхан бутлуур", [HC[0], 3.8, HC[2]]); X.label("Хардгров (HGI)", [5.2, 2.7, 0.7]);
  const NB = low ? 70 : 140, NS = low ? 260 : 600, BIG = lumps(X, NB, { seed: 3 }), SM = lumps(X, NS, { seed: 4 });
  const dustN = low ? 150 : 400, dg = new T.BufferGeometry(), dpos = new Float32Array(dustN * 3), dl = new Float32Array(dustN); dg.setAttribute("position", new T.BufferAttribute(dpos, 3));
  const dust = new T.Points(dg, new T.PointsMaterial({ color: X.col("#6b7280"), size: 0.07, transparent: true, opacity: 0.45, depthWrite: false })); dust.frustumCulled = false; X.g.add(dust);
  /* ---- загвар ---- */
  let seed = 1, rV = rng(1), run = false, md = null, hgi = null, cal = null, job = null, meas = [], acc = 0, dIdx = 0, dirty = true; const gHM = gate(6), gC = gate(8);
  const Wi = () => 435 / Math.pow(CS[P.smp][1], 0.91) * 1.1023; // кВт·ц/т (метрийн)
  const gH = (x) => 1.5 - 0.15 * Math.tanh(Math.log10(x) - 3);
  function Etrue(F, Pp, wi) { if (!(F > Pp)) return 0; const n = 120, a = Math.log(Pp), b = Math.log(F), h = (b - a) / n; let s = 0; for (let i = 0; i <= n; i++) { const x = Math.exp(a + i * h), f = 5 * wi * Math.pow(1000, -1.5) * Math.pow(x / 1000, -gH(x)) * x; s += (i === 0 || i === n ? 0.5 : 1) * f; } return s * h; }
  const Ebond = (F, Pp, wi) => 10 * wi * (1 / Math.sqrt(Pp) - 1 / Math.sqrt(F));
  function lawsK(wi) { const KK = Etrue(150000, 40000, wi) / Math.log(150000 / 40000), KR = Etrue(1000, 75, wi) / (1 / 75 - 1 / 1000); return { KK, KR }; }
  const BC = (x, y) => clamp((1 - Math.exp(-x / y)) / (1 - Math.exp(-1)), 0, 1);
  function model() {
    const roll = P.eq === "roll", H = CS[P.smp][1], wi = Wi(), F80 = +P.F80, nRR = 1.0, dpF = F80 / Math.pow(-Math.log(0.2), 1 / nRR), Pf = (x) => 1 - Math.exp(-Math.pow(x / dpF, nRR));
    const D = 1.0, R = D * 500, s = +P.gap, nr = +P.rpm, vRoll = Math.PI * D * nr / 60, mu = 0.6, dmax = 2 * (R + s / 2) / Math.cos(Math.atan(mu)) - 2 * R;
    const g = +P.grate, vt = +P.tip, y = roll ? s * 1.25 : g * Math.pow(40 / vt, 0.6), mf = (H / 60) * (roll ? Math.pow(vRoll / 6, 0.3) : 1.3 * Math.pow(vt / 40, 0.4)), beta = 1 / Math.max(0.3, mf);
    const top = F80 * 2.2, nip = roll ? clamp(dmax / top, 0, 1) : 1;
    const Pp = (x) => Math.max(Pf(x), Math.pow(BC(x, y), beta));
    const d80 = (fn) => bisect((x) => fn(x) - 0.8, 0.01, 400), P80 = d80(Pp);
    const Qcap = roll ? 3600 * vRoll * (s / 1000) * 1.5 * 0.85 * 0.3 * (0.5 + 0.5 * nip) : 3.2 * vt * g / 6 * (H / 60), Q = Math.min(+P.Q, Qcap);
    const eta = roll ? 0.85 : 0.45, Et = Etrue(F80 * 1000, P80 * 1000, wi), Eb = Ebond(F80 * 1000, P80 * 1000, wi), K = lawsK(wi), Ek = K.KK * Math.log(F80 / P80), Er = K.KR * (1 / (P80 * 1000) - 1 / (F80 * 1000));
    const kW = Et / eta * Q + (roll ? 12 : 30);
    md = { roll, H, wi, F80, P80, dmax, nip, vRoll, y, beta, Pp, Pf, Q, Qcap, over: +P.Q > Qcap, eta, Et, Eb, Ek, Er, K, kW, Em: kW / Math.max(Q, 1), f05: Pp(0.5) * 100, f3: Pp(3) * 100, top };
  }
  function measure() {
    const r = rng(seed ^ (meas.length + 1) * 977), kWm = md.kW * (1 + 0.02 * r.g()), Em = kWm / Math.max(md.Q, 1), Pm = md.P80 * (1 + 0.03 * r.g()), f05 = md.f05 * (1 + 0.04 * r.g());
    meas.push({ eq: md.roll ? "Валц" : "Алх", F: md.F80, P: Pm, Em, Et: md.Et, Eb: md.Eb, Ek: md.Ek, Er: md.Er, f05 });
    X.row([`${md.roll ? "Валцтай" : "Алхан"}: F80 ${nf(md.F80, 0)} мм`, nf(Pm, 2), nf(f05, 1), nf(kWm, 0), nf(Em, 2), `Б ${nf(md.Eb, 2)} · К ${nf(md.Ek, 2)} · Р ${nf(md.Er, 2)}`]);
    X.step(2); setChart(); dirty = true;
  }
  // HGI: машины хазайлт (km, b) — жишигээр тохируулахгүй бол үлдэнэ
  const mach = () => { const r = rng(seed ^ 0x4747); return { km: 0.93 + r() * 0.14, b: (r() - 0.5) * 0.5 }; };
  const mOf = (H, k) => { const mc = mach(), r = rng(seed ^ (k * 131 + 7)); return clamp(((H - 13) / 6.93) * mc.km + mc.b + 0.08 * r.g(), 0.3, 15); };
  function hgiResult() { const m = mOf(CS[P.smp][1], 99), raw = 13 + 6.93 * m; hgi = { m, raw, cal: cal ? cal.a * m + cal.b : null }; X.row(["HGI (ISO 5074): " + CS[P.smp][0].split(" —")[0], "50.00 г", nf(50 - m, 2) + " г (+75)", nf(m, 2) + " г (−75)", nf(raw, 1) + " (13 + 6.93m)", cal ? nf(hgi.cal, 1) + " (тохируулсан)" : "тохируулгагүй"]); X.step(1); }
  function calResult() { const ms = REF.map((H, i) => mOf(H, 1000 + i)), f = lfit(ms, REF); cal = { a: f.a, b: f.b, r2: f.r2, ms }; REF.forEach((H, i) => X.row([`Жишиг HGI ${H}`, "50.00 г", "—", nf(ms[i], 2) + " г", nf(13 + 6.93 * ms[i], 1), "гэрчилгээ " + H])); X.row(["Тохируулгын шулуун", "—", "—", `a = ${nf(f.a, 3)}`, `b = ${nf(f.b, 2)}`, `R² ${f.r2.toFixed(4)}`]); if (hgi) hgi.cal = cal.a * hgi.m + cal.b; X.step(0); }
  function setChart() {
    const cv = P.cv;
    if (cv === "en") { const wi = Wi(), K = md.K, F = md.F80 * 1000, pts = [[], [], [], []]; for (let lg = 1.6; lg <= Math.log10(F) - 0.15; lg += 0.1) { const p = Math.pow(10, lg); pts[0].push([lg, Etrue(F, p, wi)]); pts[1].push([lg, Ebond(F, p, wi)]); pts[2].push([lg, K.KK * Math.log(F / p)]); pts[3].push([lg, K.KR * (1 / p - 1 / F)]); }
      X.chartCfg({ x: "lg P80, мкм (F80 = " + nf(md.F80, 0) + " мм)", y: "Хувийн энерги, кВт·ц/т", type: "line", logy: true, series: [{ n: "«Бодит» (Хукки)", c: "#0f172a" }, { n: "Бонд (Wi = " + nf(wi, 1) + ")", c: "#2563eb" }, { n: "Кик", c: "#16a34a" }, { n: "Риттингер", c: "#e11d48" }], lines: [{ x: Math.log10(md.P80 * 1000), n: "P80" }] });
      X.plotClear(); pts.forEach((p, i) => X.plotSet(i, p)); return; }
    if (cv === "psd") { X.chartCfg({ x: "d, мм", y: "Нийлбэр нэвтрэлт, %", type: "line", logy: false, xr: [0, Math.min(300, md.top)], yr: [0, 100], series: [{ n: "Тэжээл", c: "#64748b" }, { n: "Бүтээгдэхүүн", c: "#ea580c" }], lines: [{ x: 0.5, n: "0.5 мм" }, { y: 80, n: "80 %" }] }); X.plotClear();
      const xs = []; for (let i = 0; i <= 60; i++) xs.push(Math.min(300, md.top) * Math.pow(i / 60, 2)); X.plotSet(0, xs.map((x) => [x, md.Pf(x) * 100])); X.plotSet(1, xs.map((x) => [x, md.Pp(x) * 100])); return; }
    X.chartCfg({ x: "m (−75 мкм), г", y: "HGI", type: "both", logy: false, fit: true, series: [{ n: "Жишиг дээжүүд", c: "#7c3aed" }], lines: hgi ? [{ x: hgi.m, n: "дээж" }] : [] }); X.plotClear();
    if (cal) X.plotSet(0, cal.ms.map((m, i) => [m, REF[i]]));
  }
  function drawHM() {
    const c = hm.scr.ctx, W = hm.scr.W, H = hm.scr.H; c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, H);
    txt(c, (md.roll ? "ХОЁР ВАЛЦТАЙ" : "АЛХАН") + " БУТЛУУР · HMI", 16, 26, { f: F(24), c: "#fbbf24" }); txt(c, run ? "АЖИЛЛАЖ БАЙНА" : "ЗОГССОН", W - 16, 26, { f: F(22), c: run ? "#4ade80" : "#f87171", a: "right" });
    kv(c, 16, 70, W * 0.46, [["Ачаалал / багтаамж", `${nf(md.Q, 0)} / ${nf(md.Qcap, 0)} т/ц`, md.over ? "#f87171" : "#e2e8f0"], ["Хөдөлгүүрийн чадал", nf(md.kW, 0) + " кВт"], ["Хувийн энерги", nf(md.Em, 2) + " кВт·ц/т"], ["F80 → P80", `${nf(md.F80, 0)} → ${nf(md.P80, 1)} мм`], ["−0.5 мм нунтаг", nf(md.f05, 1) + " %", md.f05 > 15 ? "#f87171" : "#4ade80"], [md.roll ? "Барих дээд хэмжээ" : "Үзүүрийн хурд", md.roll ? nf(md.dmax, 0) + " мм" : nf(+P.tip, 0) + " м/с", md.roll && md.nip < 1 ? "#f87171" : "#e2e8f0"]], 38, 22);
    const xs = []; for (let i = 0; i <= 40; i++) xs.push(Math.min(300, md.top) * Math.pow(i / 40, 2));
    pane(c, W * 0.5, 48, W * 0.49, H - 54, { xr: [0, Math.min(300, md.top)], yr: [0, 100], title: "Ширхэглэл, % нэвтрэлт", ser: [{ pts: xs.map((x) => [x, md.Pf(x) * 100]), c: "#94a3b8" }, { pts: xs.map((x) => [x, md.Pp(x) * 100]), c: "#fb923c" }], hl: [{ y: 80, c: "#64748b" }] });
    hm.scr.mesh.material.map.needsUpdate = true;
  }
  function placeRolls() { const gv = clamp(+P.gap / 60 * 0.25, 0.03, 0.25); rolls[0].position.x = RC[0] - RR - gv / 2; rolls[1].position.x = RC[0] + RR + gv / 2; }
  function emitSmall(x, y, z, n, sz) { for (let k = 0, i = 0; k < n && i < NS; i++) { const j = (dIdx + i) % NS; if (SM.on[j]) continue; SM.on[j] = 1; SM.k[j] = 0; SM.x[j] = x + (rV() - 0.5) * 0.3; SM.y[j] = y; SM.z[j] = z + (rV() - 0.5) * 0.6; SM.vy[j] = -0.5; SM.s[j] = sz * (0.5 + rV() * 0.7); SM.u[j] = 0; k++; dIdx = (j + 1) % NS; } }
  function puff(x, y, z, n) { for (let k = 0; k < n; k++) { const i = (acc * 7 + k * 13) % dustN | 0; dpos[i * 3] = x + (rV() - 0.5) * 0.8; dpos[i * 3 + 1] = y + rV() * 0.3; dpos[i * 3 + 2] = z + (rV() - 0.5) * 1.0; dl[i] = 1.5; } acc = (acc + 1) % 9973; }
  function stepParticles(dt) {
    const roll = md.roll, src = roll ? [RC[0], 4.4, RC[2]] : [HC[0] - 0.3, 3.7, HC[2]];
    if (run && rV() < dt * (low ? 2.5 : 4.5)) for (let i = 0; i < NB; i++) if (!BIG.on[i]) { BIG.on[i] = 1; BIG.k[i] = 0; BIG.x[i] = src[0] + (rV() - 0.5) * 0.5; BIG.y[i] = src[1]; BIG.z[i] = src[2] + (rV() - 0.5) * 0.9; BIG.vy[i] = 0; BIG.s[i] = 0.12 + rV() * 0.12; break; }
    for (let i = 0; i < NB; i++) { if (!BIG.on[i]) continue; BIG.vy[i] -= 9 * dt; BIG.y[i] += BIG.vy[i] * dt; BIG.u[i] += dt;
      const lim = roll ? RC[1] + 0.1 : HC[1] + 0.7; if (BIG.y[i] <= lim) { const n = roll ? 3 : 4; emitSmall(BIG.x[i], roll ? RC[1] - 0.45 : HC[1] - 0.95, BIG.z[i], n, roll ? clamp(md.P80 / 60, 0.03, 0.09) : 0.03); if (md.f05 > 8 || !roll) puff(BIG.x[i], roll ? RC[1] - 0.3 : HC[1] - 0.9, BIG.z[i], Math.round(md.f05 / 4)); BIG.off(i); continue; }
      BIG.show(i); }
    for (let i = 0; i < NS; i++) { if (!SM.on[i]) continue;
      if (SM.k[i] === 0) { SM.vy[i] -= 9 * dt; SM.y[i] += SM.vy[i] * dt; if (SM.y[i] <= 0.72 + SM.s[i]) { SM.k[i] = 1; SM.u[i] = clamp(SM.x[i] + 6.9, 0, prodC.len); } }
      else { SM.u[i] += dt * (run ? 1.3 : 0); const p = prodC.at(SM.u[i]); SM.x[i] = p.x; SM.y[i] = p.y + SM.s[i]; SM.z[i] = p.z + clamp(SM.z[i] - p.z, -0.22, 0.22); if (SM.u[i] >= prodC.len - 0.05) { SM.off(i); continue; } }
      SM.show(i); }
    BIG.flush(); SM.flush();
    for (let i = 0; i < dustN; i++) { if (dl[i] > 0) { dl[i] -= dt; dpos[i * 3 + 1] += dt * 0.25; if (dl[i] <= 0) dpos[i * 3 + 1] = -50; } else if (dpos[i * 3 + 1] > -40) dpos[i * 3 + 1] = -50; }
    dg.attributes.position.needsUpdate = true;
  }
  const I = {
    title: "Нүүрс бутлах: валцтай ба алхан бутлуур, нунтаг үүсэлт, Хардгровын индекс ба бутлалтын энергийн хуулиуд",
    goal: "ROM нүүрсийг <b>хоёр валцтай бутлуураар</b> (−50 мм, кокс/цахилгааны нүүрс) ба <b>алхан бутлуураар</b> (коксжих шихт 80–90 % −3 мм) бутлах: валцын барих нөхцөл, хүчин чадал, бүтээгдэхүүний ширхэглэл ба <b>−0.5 мм нунтгийн</b> үүсэлтийг харьцуулах; <b>Хардгровын нунтаглагдах индексийг</b> (HGI, ISO 5074) 4 жишиг дээжээр тохируулсан машинаар тодорхойлох; хэмжсэн хувийн энергийг <b>Риттингер, Кик, Бондын</b> хуулиудтай харьцуулж хэрэглэх мужийг тогтоох.",
    kit: ["Хоёр валцтай шүдтэй бутлуур Ø1.0 × 1.5 м, 2 × 75 кВт", "Алхан бутлуур (ротор, савлах алх, сараалж)", "Хардгровын машин (ISO 5074): 8 × Ø25.4 мм бөмбөлөг, 290 Н ачаалал, 60 эргэлт", "4 гэрчилгээтэй HGI жишиг дээж", "75 мкм шигшүүр, шигшүүр сэгсрэгч, жин 0.01 г", "Чадлын анализатор (кВт), туузны жин"],
    theory: "<p><b>Валцын барих нөхцөл:</b> cos(θ/2)·(R + d/2) = R + s/2, барих өнцөг θ/2 ≤ φ (tanφ = μ) ⇒ d<sub>max</sub> = 2(R + s/2)/cosφ − 2R (шүдтэй валцад μ ≈ 0.6). Хүчин чадал Q = 3600·v·s·L·ρ·k, v = πDn/60.</p>" +
      "<p><b>Бутлалтын функц (Бродбент–Калкотт):</b> B(x, y) = (1 − e<sup>−x/y</sup>)/(1 − e<sup>−1</sup>); y — валцад ≈ 1.25·s, алхан бутлуурт ≈ g·(40/v<sub>t</sub>)<sup>0.6</sup> (g — сараалжийн нүх). Зөөлөн нүүрс (HGI их) ба цохилт (алх, хурд) нунтгийг ихэсгэнэ: P(x) = B<sup>β</sup>, β = 1/m<sub>f</sub>. −0.5 мм нь флотацид очиж гарцыг бууруулна.</p>" +
      "<p><b>HGI</b> (ISO 5074, ASTM D409): 0.6–1.18 мм хэмжээтэй 50 г дээжийг 60 эргэлт нунтаглаж 75 мкм-ээр шигшинэ; m — нэвтэрсэн масс. Хуучин томьёо HGI = 13 + 6.93·m; одоогийн стандартаар 4 жишиг дээжээр HGI = a·m + b шулууныг тааруулж машины хазайлтыг арилгана. Бондын ажлын индекс Wi ≈ 435/HGI<sup>0.91</sup> кВт·ц/sh.t (×1.1023 → кВт·ц/т).</p>" +
      "<p><b>Энергийн хуулиуд</b> (P, F — 80 % нэвтрэх хэмжээ, мкм): Риттингер E = K<sub>R</sub>(1/P − 1/F) — нарийн нунтаглалт; Кик E = K<sub>K</sub>·ln(F/P) — бүдүүн бутлалт; Бонд E = 10·Wi·(1/√P − 1/√F) — дунд муж. Хуккигийн ерөнхий хэлбэр dE = −C·dx/x<sup>g(x)</sup>, g: 1 (Кик) → 1.5 (Бонд) → 2 (Риттингер). Энд K<sub>K</sub>-г 150→40 мм, K<sub>R</sub>-г 1→0.075 мм туршилтаар тохируулав; «бодит» муруй g(x) = 1.5 − 0.15·th(lg x − 3) — сургалтын загвар. Моторын хувийн энерги = E/η<sub>машин</sub> + сул явалт.</p>",
    safety: "Бутлуурын тэжээх нүхэнд гар, багаж хийхгүй; гацсан чулууг зөвхөн LOTO-ийн дараа гаргана; алхан бутлуурын ротор бүрэн зогссоныг (тахометр) шалгаж байж таг нээнэ; нүүрсний тоос тэсрэх аюултай — соруулга, тоос дарах шүршлэг, гал унтраах систем; чимээ > 85 дБ(A) — чихэвч; Хардгровын машины ачааны жинг өргөхдөө хуруу хавчуулахаас болгоомжил.",
    steps: ["4 жишиг дээжээр Хардгровын машиныг тохируулна", "Нүүрсний дээжийн HGI-г тодорхойлж Wi-г тооцно", "Бутлуурыг сонгож завсар/сараалж, хурдыг тохируулан ажиллуулна", "Бүтээгдэхүүний дээж авч P80, −0.5 мм хувь, чадлыг хэмжинэ", "Хэмжсэн энергийг Риттингер, Кик, Бондын хуулиудтай харьцуулж дүгнэнэ"],
    params: [
      { k: "smp", n: "Нүүрс", opts: Object.keys(CS).map((k) => [k, CS[k][0]]), v: "tt" },
      { k: "eq", n: "Бутлуур", opts: [["roll", "Хоёр валцтай (шүдтэй)"], ["ham", "Алхан бутлуур"]], v: "roll" },
      { k: "F80", n: "Тэжээлийн F80", u: "мм", min: 15, max: 250, step: 5, v: 150 },
      { k: "gap", n: "Валцын завсар s", u: "мм", min: 10, max: 60, step: 1, v: 30 },
      { k: "rpm", n: "Валцын эргэлт", u: "эрг/мин", min: 60, max: 250, step: 5, v: 120 },
      { k: "grate", n: "Сараалжийн нүх g", u: "мм", min: 3, max: 25, step: 1, v: 6 },
      { k: "tip", n: "Алхны үзүүрийн хурд", u: "м/с", min: 25, max: 75, step: 1, v: 50 },
      { k: "Q", n: "Тэжээлийн ачаалал", u: "т/ц", min: 20, max: 500, step: 10, v: 200 },
      { k: "cv", n: "График", opts: [["en", "Энергийн хуулиуд"], ["psd", "Ширхэглэл"], ["hgi", "HGI тохируулга"]], v: "en" },
    ],
    actions: [{ k: "run", n: "Бутлуур асаах / зогсоох", icon: "play", pri: true }, { k: "meas", n: "Дээж, чадал хэмжих", icon: "search" }, { k: "cal", n: "HGI тохируулга (4 жишиг)", icon: "check" }, { k: "hgi", n: "HGI тодорхойлох (60 эргэлт)", icon: "reset" }, { k: "cmp", n: "Хуулиудыг дүгнэх", icon: "board" }],
    chart: { x: "lg P80", y: "кВт·ц/т", type: "line", series: [{ n: "E" }] },
    cols: ["Туршилт", "P80, мм / масс", "−0.5 мм, % / +75", "кВт / −75", "кВт·ц/т / HGI", "Бонд · Кик · Риттингер / HGI*"],
    view: { pos: [0.4, 8.4, 13.6], target: [0, 1.7, -0.4] },
    reset() { seed = newSeed(); rV = rng(seed); run = false; hgi = null; cal = null; job = null; meas = []; for (let i = 0; i < NB; i++) BIG.off(i); for (let i = 0; i < NS; i++) SM.off(i); BIG.flush(); SM.flush(); dpos.fill(-50); dl.fill(0); model(); placeRolls(); setChart(); X.result(null); X.act("run", { n: "Бутлуур асаах", on: false }); dirty = true; },
    onParam(k) { if (k === "smp") { hgi = null; } model(); placeRolls(); setChart(); dirty = true; if (k === "eq") X.note(md.roll ? "Валцтай бутлуур: завсар s ба эргэлтийг тохируулна" : "Алхан бутлуур: сараалж g ба үзүүрийн хурдыг тохируулна"); },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Бутлуур зогсоох" : "Бутлуур асаах", on: run }); if (run) X.step(2); if (run && !md.roll && +P.F80 > 80) X.note("Алхан бутлуурын тэжээл ихэвчлэн ≤ 80 мм — эхлээд валцаар бутална", true); if (run && md.roll && md.nip < 1) X.note(`Тэжээлийн дээд хэмжээ (~${nf(md.top, 0)} мм) > d_max ${nf(md.dmax, 0)} мм — валц хальтирна`, true); dirty = true; }
      else if (k === "meas") { if (!run) { X.note("Эхлээд бутлуурыг ажиллуулна уу", true); return; } measure(); }
      else if (k === "cal" || k === "hgi") { if (job) { X.note("Хардгровын машин ажиллаж байна"); return; } job = { k, t: 0, n: k === "cal" ? 4 : 1, i: 0 }; }
      else if (k === "cmp") {
        if (meas.length < 2) { X.note("Дор хаяж 2 хэмжилт (өөр F80/P80 эсвэл бутлуур) хийнэ үү", true); return; }
        const mv = meas.filter((m) => m.Et > 1e-4), err = (k2) => mv.length ? mv.reduce((s, m) => s + Math.abs(m[k2] / m.Et - 1), 0) / mv.length * 100 : NaN, eB = err("Eb"), eK = err("Ek"), eR = err("Er"), rM = meas.filter((m) => m.eq === "Валц"), hM = meas.filter((m) => m.eq === "Алх");
        let sc = 30 + (cal ? 25 : 0) + (hgi && hgi.cal != null ? 15 : hgi ? 5 : 0) + Math.min(20, meas.length * 5) + (rM.length && hM.length ? 10 : 0);
        X.result(`Бутлалтын (машины η-гүй) энергитэй харьцуулахад дундаж алдаа: <b>Бонд ${nf(eB, 0)} %</b>, Кик ${nf(eK, 0)} %, Риттингер ${nf(eR, 0)} %. Кик бүдүүн (≥ 10 мм), Риттингер нарийн (≤ 0.1 мм) мужид, Бонд дунд мужид ойр. ` +
          (rM.length && hM.length ? `Моторын хувийн энерги: валц ${nf(rM.reduce((s, m) => s + m.Em, 0) / rM.length, 2)}, алх ${nf(hM.reduce((s, m) => s + m.Em, 0) / hM.length, 2)} кВт·ц/т — цохилтын бутлалтын η бага, нунтаг их. ` : "Хоёр бутлуураар хэмжиж харьцуулаарай. ") +
          (hgi ? `HGI: ${hgi.cal != null ? "тохируулсан " + nf(hgi.cal, 1) : "тохируулгагүй " + nf(hgi.raw, 1)} (бодит ${CS[P.smp][1]}). ` : "") + `<b>Оноо ${Math.min(100, sc)}/100</b>`);
        X.step(4); setChart();
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const roll = md.roll, w = run ? 1 : 0;
      rolls[0].rotation.z -= dt * w * (roll ? +P.rpm / 60 * TAU * 0.25 : 0); rolls[1].rotation.z += dt * w * (roll ? +P.rpm / 60 * TAU * 0.25 : 0); rotor.rotation.z += dt * w * (roll ? 0 : +P.tip / 0.45 * 0.12);
      prodC.run(run ? 1.3 : 0); prodC.tick(dt); stepParticles(dt);
      if (job) { job.t += dt; const per = job.k === "cal" ? 1.6 : 4.0, f = clamp(job.t / per, 0, 1), rev = Math.floor(f * 60);
        ring.rotation.y = f * 60 * TAU / 20; for (let b = 0; b < 8; b++) { const a = b * TAU / 8 + f * 60 * TAU / 40; put(ballI, b, Math.cos(a) * 0.32, 1.17, Math.sin(a) * 0.32); } ballI.instanceMatrix.needsUpdate = true; svT.position.x = f > 0.8 ? Math.sin(job.t * 60) * 0.02 : 0;
        if (gC(dt)) cnt.set([`${rev} / 60 эрг`]);
        if (job.t >= per) { job.i++; job.t = 0; if (job.i >= job.n) { const k = job.k; job = null; if (k === "cal") calResult(); else hgiResult(); setChart(); cnt.set(["60 / 60 эрг"]); dirty = true; } } }
      if (dirty && gHM(dt)) { dirty = false; drawHM(); }
    },
    read() {
      const r = [["Бутлуур", md.roll ? "Хоёр валцтай" : "Алхан"], ["Ачаалал / багтаамж", `${nf(md.Q, 0)} / ${nf(md.Qcap, 0)}`, "т/ц"], ["F80 → P80", `${nf(md.F80, 0)} → ${nf(md.P80, 2)}`, "мм"], ["−0.5 мм нунтаг", nf(md.f05, 1), "%"], ["Чадал", nf(md.kW, 0), "кВт"], ["Хувийн энерги (мотор)", nf(md.Em, 2), "кВт·ц/т"], ["Бонд Wi (HGI-ээс)", nf(md.wi, 1), "кВт·ц/т"]];
      if (md.roll) r.push(["Барих дээд хэмжээ d_max", nf(md.dmax, 0), "мм"], ["Валцын тойргийн хурд", nf(md.vRoll, 2), "м/с"]);
      if (hgi) r.push(["HGI (13 + 6.93m / тохируулсан)", `${nf(hgi.raw, 1)} / ${hgi.cal != null ? nf(hgi.cal, 1) : "—"}`]); return r;
    },
    busy: () => run || !!job,
    snap: () => ({ seed, run, cal: !!cal, hgi: !!hgi, meas: meas.slice(-12) }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; rV = rng(seed); }
      model(); placeRolls(); run = !!s.run; job = null; X.act("run", { n: run ? "Бутлуур зогсоох" : "Бутлуур асаах", on: run });
      if (s.cal) { const ms = REF.map((H, i) => mOf(H, 1000 + i)), f = lfit(ms, REF); cal = { a: f.a, b: f.b, r2: f.r2, ms }; } else cal = null;
      if (s.hgi) { const m = mOf(CS[P.smp][1], 99); hgi = { m, raw: 13 + 6.93 * m, cal: cal ? cal.a * m + cal.b : null }; } else hgi = null;
      meas = (Array.isArray(s.meas) ? s.meas.slice(-12) : []).map((m) => ({ eq: m && m.eq === "Алх" ? "Алх" : "Валц", F: num(m && m.F, 1, 400, 100), P: num(m && m.P, 0.01, 400, 10), Em: num(m && m.Em, 0, 100, 0), Et: num(m && m.Et, 1e-6, 100, 1), Eb: num(m && m.Eb, 0, 100, 0), Ek: num(m && m.Ek, 0, 100, 0), Er: num(m && m.Er, 0, 1e4, 0), f05: num(m && m.f05, 0, 100, 0) }));
      setChart(); dirty = true;
    },
    dispose() { dg.dispose(); dust.material.dispose(); },
  };
  return I;
};

/* ======================= dense — хүнд орчны циклоны (DMC) хэлхээ: магнетит суспенз, нягтын хяналт, сэргээлт ======================= */
M.dense = (X) => {
  const P = X.p, low = isLow();
  const GR = { c: ["Бүдүүн (75 % −45 мкм), d50 ≈ 30 мкм", 30], s: ["Стандарт (90 % −45 мкм), d50 ≈ 15 мкм", 15], f: ["Нарийн (95 % −45 мкм), d50 ≈ 8 мкм", 8] };
  const RHOM = 4.9, RHONM = 1.9, VT = 30, RC = 2.4; // магнетит, немагнит (шавар, нүүрсний шлам) т/м³; CM савны эзлэхүүн м³; сэргээсэн өтгөрүүлэгийн нягт
  /* ---- 3D ---- */
  slab(X, 15.6, 6.8);
  const flowTex = (() => { const [cv, c] = canvas(128, 16); c.fillStyle = "#3f3f46"; c.fillRect(0, 0, 128, 16); c.fillStyle = "#71717a"; for (let x = 0; x < 128; x += 32) c.fillRect(x, 0, 12, 16); const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(8, 1); return t; })();
  const flowM = new T.MeshStandardMaterial({ map: flowTex, roughness: 0.5, metalness: 0.3 });
  const tubeF = (pts, r = 0.07) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 40, r, 8, false), flowM); X.g.add(m); return m; };
  const cmT = X.cyl(0.95, 0.95, 1.7, own(X, "#94a3b8", { m: 0.5, r: 0.4, op: 0.55, side: true }), { open: true, seg: 32 }); X.add(cmT, -6.2, 0.08, -1.7); X.tag(cmT, "Зөв нягтын суспензийн (CM) сав, 30 м³, хутгууртай");
  const cmS = X.cyl(0.92, 0.92, 1.0, own(X, "#3f3f46", { r: 0.3 })); X.add(cmS, -6.2, 0.1, -1.7); const agit = X.box(1.4, 0.06, 0.12, "#facc15"); X.add(agit, -6.2, 1.25, -1.7);
  const pump = X.cyl(0.4, 0.4, 0.35, "#1d4ed8", { m: 0.4 }); pump.rotation.x = Math.PI / 2; X.add(pump, -4.9, 0.5, -1.0); X.tag(pump, "Циклоны тэжээлийн насос (давтамж хувиргууртай)");
  const pmot = X.rbox(0.7, 0.5, 0.5, 0.05, "#1e3a8a"); X.add(pmot, -4.9, 0.25, -1.75);
  const ng = X.box(0.32, 0.32, 0.32, "#facc15", { m: 0.2 }); X.add(ng, -4.4, 1.6, -0.75); X.tag(ng, "Цөмийн нягт хэмжигч (Cs-137) — CM шугам");
  const gauge = X.screen(0.6, 0.6, { px: 256, bg: "#f8fafc", fg: "#0f172a" }); gauge.mesh.position.set(-3.75, 3.65, -0.25); X.g.add(gauge.mesh); X.tag(gauge.mesh, "Оролтын даралтын манометр");
  // DMC: оролтын төгсгөл A (дээр), оройн хоолой B (доор), 10° налуу
  const A = [-3.5, 3.15, -0.6], Bp = [-0.7, 2.66, -0.6];
  const dmcG = new T.LatheGeometry([[0.02, 0], [0.12, 0], [0.18, 0.25], [0.44, 1.75], [0.44, 2.85], [0.02, 2.86]].map((p) => new T.Vector2(p[0], p[1])), 28);
  const dmc = new T.Mesh(dmcG, own(X, "#e2e8f0", { m: 0.3, r: 0.3, op: 0.35, side: true })); dmc.position.set(...Bp); dmc.rotation.z = Math.atan2(A[0] - Bp[0], A[1] - Bp[1]) * -1; X.g.add(dmc);
  dmc.lookAt(A[0], A[1], A[2]); dmc.rotateX(Math.PI / 2); X.tag(dmc, "Хүнд орчны циклон (DMC), 10° налуу");
  tubeF([[-4.9, 0.85, -1.0], [-4.6, 2.2, -0.9], [-3.8, 3.4, -0.95], [-3.3, 3.35, -0.62]], 0.09);
  tubeF([[-3.7, 3.2, -0.6], [-4.6, 3.0, -0.2], [-5.4, 2.0, 0.9], [-5.6, 1.85, 1.3]], 0.1); tubeF([[-0.6, 2.6, -0.6], [-0.4, 2.1, 0.2], [-0.5, 1.7, 1.2]], 0.1);
  const drs = [[-5.8, 1.7, 1.35], [-0.7, 1.5, 1.35]].map((p, i) => { const g = new T.Group(); X.add(g, p[0], p[1], p[2]); g.rotation.z = -0.1;
    const d = X.box(2.6, 0.06, 1.1, own(X, "#94a3b8", { m: 0.6 })); d.position.x = 1.3; g.add(d); [-1, 1].forEach((s) => { const sd = X.box(2.6, 0.4, 0.04, "#0f766e", { m: 0.3 }); sd.position.set(1.3, -0.1, s * 0.57); g.add(sd); });
    const bar = X.cyl(0.03, 0.03, 1.1, "#38bdf8"); bar.rotation.x = Math.PI / 2; bar.position.set(1.9, 0.45, -0.55); g.add(bar);
    X.tag(d, i ? "Хаягдлын (живсэн) шүүрүүлэх-угаах шигшүүр 0.5 мм" : "Цэвэр нүүрсний шүүрүүлэх-угаах (D&R) шигшүүр 0.5 мм"); return g; });
  frame(X, -6.0, -0.5, -1.1, 0.2, 3.0, { c: "#1d4ed8" });
  const dil = X.cyl(0.6, 0.6, 0.9, own(X, "#64748b", { m: 0.4, op: 0.6, side: true }), { open: true }); X.add(dil, 2.6, 0.08, 1.7); X.tag(dil, "Шингэрүүлсэн суспензийн сав");
  const ms = new T.Group(); X.add(ms, 3.6, 0.08, -0.6); ms.add(X.box(1.9, 0.8, 1.2, "#475569", { m: 0.4 }));
  const drum = X.cyl(0.42, 0.42, 1.6, "#cbd5e1", { m: 0.8, r: 0.25 }); drum.rotation.x = Math.PI / 2; drum.position.set(0, 1.05, 0); ms.add(drum);
  const mag = new T.Mesh(new T.CylinderGeometry(0.44, 0.44, 1.5, 24, 1, true, -0.4, 2.2), own(X, "#18181b", { r: 0.8, side: true })); mag.rotation.x = Math.PI / 2; mag.position.set(0, 1.05, 0); ms.add(mag);
  const dmk = X.box(0.05, 0.05, 1.62, "#ef4444"); dmk.position.set(0.42, 1.05, 0); ms.add(dmk); X.tag(ms, "Соронзон сепаратор (байнгын соронзон, Ø914 мм хүрд, эсрэг урсгалт тэвш)");
  tubeF([[2.6, 0.5, 1.7], [3.2, 1.3, 0.6], [3.4, 1.6, -0.4]], 0.07); tubeF([[3.0, 1.4, -1.0], [0, 1.6, -2.3], [-5.2, 1.9, -2.2], [-6.0, 1.9, -1.8]], 0.07);
  tubeF([[-6.2, 0.4, -1.0], [-5.4, 0.45, -0.9], [-4.9, 0.5, -1.0]], 0.09);
  const bag = X.rbox(0.8, 0.9, 0.8, 0.1, "#e7e5e4"); X.add(bag, -7.3, 1.4, -1.0); X.tag(bag, "Магнетитын уут (1 т) — нэмэлт");
  const hm = board(X, 3.8, 2.3, 1.2, { at: [5.9, 0.08, -2.7] });
  X.label("DMC", [-2.1, 4.0, -0.6]); X.label("CM сав", [-6.2, 2.3, -1.7]); X.label("Соронзон сепаратор", [3.6, 2.2, -0.6]); X.label("D&R: цэвэр", [-4.6, 2.3, 1.35]); X.label("D&R: хаягдал", [0.5, 2.1, 1.35]);
  const NL = low ? 160 : 320, B = lumps(X, NL, { seed: 9 }), pd = new Float32Array(NL);
  /* ---- загвар ---- */
  let seed = 1, rV = rng(1), rD = rng(2), run = false, tH = 0, rho = 1.5, I_ = 0, bias = 0, hist = [], acc = 0, md = null, sampN = 0, mags = 0, added = 0, lossCum = 0, coalCum = 0, dirty = true, ph = 0, e0 = 0;
  const gHM = gate(6);
  const rel = (r) => clamp((r - 1) / (RHOM - 1), 0, 0.6);
  function circuit(rf) {
    const nm = +P.nm / 100, rs = 1 / ((1 - nm) / RHOM + nm / RHONM), phi = clamp((rf - 1) / (rs - 1), 0, 0.6), d50 = (GR[P.gr] || GR.s)[1];
    const mur = (1 + 2.5 * phi + 10.05 * phi * phi + 0.00273 * Math.exp(16.6 * phi)) * (1 + 3 * nm * nm) * (d50 < 10 ? 1.15 : d50 > 20 ? 0.92 : 1), mu = 1.0 * mur; // мПа·с
    const vt = GW * Math.pow(d50 * 1e-6, 2) * (RHOM - rf) * 1000 / (18 * mu * 1e-3), vs = vt * Math.pow(1 - phi, 4.65) * 1000 * 60; // мм/мин
    const D = +P.Dc / 1000, H = +P.H, pk = rf * GW * H * D, vin = Math.sqrt(GW * H * D), Qp = 0.025 * D * D * vin * 3600, Cmax = Qp / 3.5;
    const mu0 = 1 + 2.5 * 0.13 + 10.05 * 0.017 + 0.00273 * Math.exp(16.6 * 0.13), dRho = 0.3 * Math.pow(H / 9, 0.6) * Math.pow(d50 / 15, 0.8) * Math.pow(mu0 / mur, 0.4);
    const rhoO = rf - 0.35 * dRho, rhoU = rf + 0.65 * dRho, over = +P.Qc > Cmax, r50 = rf + 0.06 + 0.25 * dRho + 0.02 * (mur / mu0 - 1) + (over ? 0.04 * (+P.Qc / Cmax - 1) * 5 : 0);
    const cm = phi * (1 - nm) * RHOM * 1000 / ((1 - nm) + nm * RHOM / RHONM); // кг магнетит / м³ суспенз
    const Qc = +P.Qc, wsp = +P.spray, rres = Math.exp(-wsp / 0.15), Ladh = 0.08 * rres * cm; // кг/т
    const Qdrain = 0.3 * Qp, b = run && P.auto ? clamp(I_ > 0 ? 0.05 + I_ * 0.3 : 0.05, 0, 0.4) : +P.bleed / 100;
    const Mb = b * Qdrain * cm / 1000, Mr = 0.08 * (1 - rres) * cm / 1000 * Qc, Qdil = b * Qdrain + Qc * wsp, load = Qdil / (+P.drum * 3.0), Rm = clamp(1 - 0.001 * Math.exp((load - 60) / 25) - (d50 < 10 ? 0.003 : 0), 0.9, 0.9995);
    const Lms = (1 - Rm) * (Mb + Mr) * 1000 / Math.max(Qc, 1), Qconc = Rm * (Mb + Mr) / ((RC - 1) / (RHOM - 1) * RHOM);
    const Win = Qc * +P.Msurf / 100, Wadd = run && P.auto ? clamp(I_ < 0 ? -I_ * 40 : 0, 0, 40) : +P.water;
    const Y = 100 * 0.92 * (1 - Math.exp(-Math.pow(Math.max(0, r50 - 1.25) / 0.25, 1.6))), Aash = 4 + 12 * Math.pow(Math.max(0, r50 - 1.25) / 0.6, 1.5);
    return { nm, rs, phi, mu, vs, D, H, pk, Qp, Cmax, dRho, rhoO, rhoU, r50, cm, Ladh, b, Mb, Mr, Qdil, load, Rm, Lms, Qconc, Win, Wadd, Y, A: Aash, over, L: Ladh + Lms };
  }
  function stepSim(h) { // h — цаг
    md = circuit(rho); const e = +P.rho - (rho + bias); // регулятор цөмийн хэмжигчийн заалтаар ажиллана
    if (P.auto) I_ = clamp(I_ + 8 * (e - e0) + 40 * e * h, -1, 1); e0 = e;
    const Lm = md.L * +P.Qc / 1000; // т/ц
    const drho = (md.Qconc * (RC - rho) + (md.Wadd + md.Win) * (1 - rho) - Lm * (1 - 1 / RHOM)) / VT;
    rho = clamp(rho + drho * h + 0.002 * rD.g() * Math.sqrt(h), 1.0, 2.3); bias += 0.0004 * rD.g() * Math.sqrt(h) + 0.003 * h; bias = clamp(bias, -0.08, 0.08);
    lossCum += Lm * h; coalCum += +P.Qc * h; tH += h;
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "trend") { X.chartCfg({ x: "Хугацаа, ц", y: "Нягт, т/м³", type: "line", xr: null, yr: [1.2, 2.0], series: [{ n: "CM нягт (бодит)", c: "#0f172a" }, { n: "Цөмийн хэмжигч", c: "#f59e0b" }, { n: "Тогтоосон", c: "#e11d48" }], lines: [] }); X.plotClear();
      X.plotSet(0, hist.map((p) => [p[0], p[1]])); X.plotSet(1, hist.map((p) => [p[0], p[2]])); X.plotSet(2, hist.map((p) => [p[0], p[3]])); return; }
    if (cv === "press") { const pts = [[], [], []], r0 = rho; for (let H = 5; H <= 16; H += 0.5) { const s = +P.H; P.H = H; const c = circuit(r0); P.H = s; pts[0].push([H, c.rhoO]); pts[1].push([H, c.rhoU]); pts[2].push([H, c.r50]); }
      X.chartCfg({ x: "Оролтын даралт, циклоны диаметрээр (H/D)", y: "Нягт, т/м³", type: "line", xr: [5, 16], yr: null, series: [{ n: "Дээд урсгал ρ_o", c: "#16a34a" }, { n: "Доод урсгал ρ_u", c: "#7c2d12" }, { n: "Тусгаарлах нягт ρ50", c: "#e11d48" }], lines: [{ x: 9, n: "9D" }] }); X.plotClear(); pts.forEach((p, i) => X.plotSet(i, p)); return; }
    const pts = [[], [], []], rr = [1.35, 1.55, 1.75], s0 = P.nm; for (let k = 0; k < 3; k++) for (let n = 0; n <= 50; n += 2.5) { P.nm = n; pts[k].push([n, circuit(rr[k]).mu]); } P.nm = s0;
    X.chartCfg({ x: "Немагнит бохирдол, % (хатуу хэсгийн)", y: "Зуурамтгай чанар, мПа·с (Томас)", type: "line", xr: [0, 50], yr: null, series: rr.map((r, i) => ({ n: "ρ = " + r, c: ["#22c55e", "#f59e0b", "#dc2626"][i] })), lines: [{ x: +P.nm, n: "одоо" }] }); X.plotClear(); pts.forEach((p, i) => X.plotSet(i, p));
  }
  function drawHM() {
    const c = hm.scr.ctx, W = hm.scr.W, H = hm.scr.H, m = md; c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, H);
    txt(c, "DMC ХЭЛХЭЭ · СУСПЕНЗ", 16, 26, { f: F(24), c: "#fbbf24" }); txt(c, `t = ${nf(tH, 1)} ц ${P.auto ? "AUTO" : "ГАР"}`, W - 16, 26, { f: F(20), c: run ? "#4ade80" : "#94a3b8", a: "right" });
    kv(c, 16, 68, W * 0.46, [["CM нягт (цөм.)", nf(rho + bias, 3) + " т/м³", Math.abs(rho + bias - +P.rho) > 0.02 ? "#fbbf24" : "#4ade80"], ["Оролтын даралт", nf(m.pk, 0) + " кПа"], ["ρo / ρu / ρ50", `${nf(m.rhoO, 2)} / ${nf(m.rhoU, 2)} / ${nf(m.r50, 2)}`], ["Зуурамтгай", nf(m.mu, 1) + " мПа·с", m.mu > 12 ? "#f87171" : "#e2e8f0"], ["Суурьшилт", nf(m.vs, 1) + " мм/мин"], ["Сеп. ачаалал", nf(m.load, 0) + " м³/ц·м", m.load > 60 ? "#f87171" : "#e2e8f0"], ["Магнетит алдагдал", nf(m.L, 2) + " кг/т", m.L > 1 ? "#f87171" : "#4ade80"]], 34, 20);
    const pts = hist.slice(-120);
    pane(c, W * 0.5, 46, W * 0.49, H - 52, { xr: [pts.length ? pts[0][0] : 0, Math.max(1, pts.length ? pts[pts.length - 1][0] : 1)], yr: [1.2, 2.0], title: "CM нягтын тренд", ser: [{ pts: pts.map((p) => [p[0], p[2]]), c: "#f59e0b" }, { pts: pts.map((p) => [p[0], p[1]]), c: "#e2e8f0", w: 2 }], hl: [{ y: +P.rho, c: "#f43f5e" }] });
    hm.scr.mesh.material.map.needsUpdate = true;
    gauge.set((ctx, w, h) => { ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.47, 0, TAU); ctx.fill(); ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 4; ctx.stroke();
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + i * 0.15); ctx.beginPath(); ctx.moveTo(w / 2 + Math.cos(a) * w * 0.38, h / 2 + Math.sin(a) * h * 0.38); ctx.lineTo(w / 2 + Math.cos(a) * w * 0.44, h / 2 + Math.sin(a) * h * 0.44); ctx.stroke(); }
      const a = Math.PI * (0.75 + clamp(m.pk / 300, 0, 1) * 1.5); ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(w / 2, h / 2); ctx.lineTo(w / 2 + Math.cos(a) * w * 0.36, h / 2 + Math.sin(a) * h * 0.36); ctx.stroke();
      txt(ctx, nf(m.pk, 0) + " кПа", w / 2, h * 0.78, { f: F(26), c: "#0f172a", a: "center" }); });
  }
  function spawn(i) {
    const u = rV(), rp = 1.25 + 0.25 * Math.pow(-Math.log(1 - u * 0.999), 1 / 1.6); pd[i] = clamp(rp, 1.22, 2.6);
    B.on[i] = 1; B.k[i] = 0; B.u[i] = 0; B.s[i] = 0.045 + rV() * 0.05; B.vx[i] = rV() * TAU; _c.copy(X.col(pd[i] < 1.6 ? "#16171a" : pd[i] < 1.9 ? "#3f3a35" : "#6b6258")).multiplyScalar(0.8 + rV() * 0.4); B.col(i, _c);
  }
  function stepLumps(dt) {
    if (run && (acc += dt * (low ? 10 : 18) * clamp(+P.Qc / 200, 0.4, 1.5)) >= 1) { acc = 0; for (let i = 0; i < NL; i++) if (!B.on[i]) { spawn(i); break; } }
    for (let i = 0; i < NL; i++) {
      if (!B.on[i]) continue; const k = B.k[i];
      if (k === 0) { B.u[i] += dt * (run ? 0.9 : 0); const f = clamp(B.u[i], 0, 1), sink = pd[i] > md.r50, ff = sink ? f : (f < 0.5 ? f : 1 - f) * 0.5, r = 0.32 * (1 - ff * 0.7), a = B.vx[i] + B.u[i] * 18;
        B.x[i] = lerp(A[0], Bp[0], ff); B.y[i] = lerp(A[1], Bp[1], ff) + Math.cos(a) * r; B.z[i] = A[2] + Math.sin(a) * r;
        if (B.u[i] >= 1) { B.k[i] = sink ? 2 : 1; B.u[i] = 0; } }
      else if (k === 1 || k === 2) { B.u[i] += dt * (run ? 0.7 : 0); const f = clamp(B.u[i], 0, 1), g = drs[k - 1], x0 = k === 1 ? -3.6 : Bp[0], y0 = k === 1 ? 3.2 : Bp[1];
        if (f < 0.35) { const t = f / 0.35; B.x[i] = lerp(x0, g.position.x + 0.2, t); B.y[i] = lerp(y0, g.position.y + 0.1, t) + Math.sin(t * Math.PI) * 0.2; B.z[i] = lerp(-0.6, 1.35, t); }
        else { const t = (f - 0.35) / 0.65; B.x[i] = g.position.x + 0.2 + t * 2.4; B.y[i] = g.position.y + 0.08 - t * 0.25 + B.s[i]; B.z[i] = 1.35 + Math.sin(i) * 0.35; }
        if (f >= 1) { B.off(i); continue; } }
      B.show(i);
    }
    B.flush();
  }
  function marcy() { const r = rng(seed ^ (sampN + 1) * 613), m0 = 0.512 + 0.01 * r(), mm = rho * 1.0 + 0.002 * r.g(), gaugeR = rho + bias; sampN++;
    X.row([`Маркусын жин (t = ${nf(tH, 1)} ц)`, nf(m0, 3) + " кг (сав)", nf(m0 + mm, 3) + " кг (1 л)", nf(mm, 3) + " т/м³", nf(gaugeR, 3) + " т/м³", Math.abs(gaugeR - mm) > 0.015 ? "хэмжигчийг тохируулав" : "зөрүү хүлцэлд"]);
    if (Math.abs(gaugeR - mm) > 0.015) bias = 0; X.step(2); dirty = true; }
  function magSample() { const m = md; mags++; X.row([`Сепараторын хаягдал (ачаалал ${nf(m.load, 0)} м³/ц·м)`, nf(m.Qdil, 0) + " м³/ц", `R = ${nf(m.Rm * 100, 2)} %`, nf((1 - m.Rm) * (m.Mb + m.Mr) * 1e3 / Math.max(m.Qdil, 1) * 1000, 0) + " г/м³", nf(m.Lms, 3) + " кг/т", m.load > 60 ? "ачаалал хэтэрсэн" : "хэвийн"]); X.step(3); }
  function balance() {
    const m = md, cons = coalCum > 0.1 ? lossCum / coalCum * 1000 : m.L, dev = hist.length ? Math.sqrt(hist.reduce((s, p) => s + (p[1] - p[3]) ** 2, 0) / hist.length) : NaN;
    let sc = 20; sc += m.L <= 0.6 ? 25 : m.L <= 1 ? 15 : 5; sc += Number.isFinite(dev) ? (dev < 0.02 ? 20 : dev < 0.05 ? 10 : 3) : 0; sc += m.H >= 8 && m.H <= 12 ? 10 : 3; sc += m.mu <= 10 ? 10 : 3; sc += sampN ? 10 : 0; sc += mags ? 5 : 0; sc = Math.min(100, sc);
    X.row(["Магнетитын баланс", nf(coalCum, 0) + " т нүүрс", nf(lossCum * 1000, 0) + " кг алдсан", nf(added, 0) + " т нэмсэн", nf(cons, 2) + " кг/т", `наалдалт ${nf(m.Ladh, 2)} + сеп. ${nf(m.Lms, 2)}`]);
    X.result(`<b>Магнетитын зарцуулалт ${nf(cons, 2)} кг/т</b> (бүтээгдэхүүнд наалдаж ${nf(m.Ladh, 2)}, сепараторын хаягдлаар ${nf(m.Lms, 2)} кг/т; сайн практик ≤ 0.5–1.0). CM нягтын хазайлт RMS ${nf(dev, 3)} т/м³. ` +
      `Даралт ${nf(m.pk, 0)} кПа (${nf(m.H, 1)}D): ρ<sub>o</sub> ${nf(m.rhoO, 2)}, ρ<sub>u</sub> ${nf(m.rhoU, 2)} (ялгавар ${nf(m.dRho, 2)}), тусгаарлах нягт ρ<sub>50</sub> ≈ ${nf(m.r50, 2)} — суспензийн нягтаас ${nf(m.r50 - (rho), 2)}-аар их; зуурамтгай ${nf(m.mu, 1)} мПа·с${m.mu > 10 ? " — немагнитыг хуваагчаар (bleed) гаргах" : ""}. ` +
      `${m.over ? "Циклон хэт ачаалалтай (" + nf(m.Cmax, 0) + " т/ц-аас их) — ρ50 өснө. " : ""}Цэвэр нүүрсний тооцоот гарц ${nf(m.Y, 1)} %, үнс ${nf(m.A, 1)} % (тохиромжит ялгалт). <b>Оноо ${sc}/100</b>`);
    X.step(4);
  }
  const I = {
    title: "Хүнд орчны циклоны хэлхээ: магнетит суспензийн нягт, зуурамтгай чанар, даралт ба магнетитын сэргээлт",
    goal: "Нүүрс угаах үйлдвэрийн <b>DMC хэлхээг</b> ажиллуулах: магнетит суспензийн нягтыг <b>PI тохируулгаар</b> (ус нэмэх ба хуваагч/bleed) тогтоосон утгад барих, цөмийн нягт хэмжигчийг <b>Маркусын жингээр</b> шалгах; немагнит бохирдол ба магнетитын нарийн ширхгийн <b>зуурамтгай чанар, тогтворшилд</b> нөлөөлөх, <b>оролтын даралт (H/D)</b> → дээд/доод урсгалын нягтын ялгавар ба тусгаарлах нягтын шилжилтийг тодорхойлох; соронзон сепараторын ачаалал, авалт ба <b>магнетитын зарцуулалтыг (кг/т)</b> тооцох.",
    kit: ["Хүнд орчны циклон Ø710–1150 мм, 10° налуу", "Зөв нягтын (CM) сав 30 м³, хутгуур, тэжээлийн насос (VFD)", "Цөмийн нягт хэмжигч, Маркусын жин (1 л)", "Шүүрүүлэх-угаах шигшүүр 0.5 мм, шүршлэгийн хоолой", "Шингэрүүлсэн суспензийн сав, соронзон хүрдэн сепаратор (эсрэг урсгалт)", "Магнетит (95 %, Fe₃O₄), даралтын манометр"],
    theory: "<p><b>Суспенз:</b> ρ = 1 + φ(ρ<sub>s</sub> − 1), ρ<sub>s</sub> = 1/[(1 − x<sub>nm</sub>)/4.9 + x<sub>nm</sub>/1.9]. Томасын харьцангуй зуурамтгай: μ<sub>r</sub> = 1 + 2.5φ + 10.05φ² + 0.00273·e<sup>16.6φ</sup>; немагнит (шавар, шлам) ба нарийн магнетит зуурамтгайг өсгөнө — ялгалтын нарийвчлал муудна. Тогтворшил: магнетитын суурьших хурд v = v<sub>Стокс</sub>·(1 − φ)<sup>4.65</sup> (Ричардсон–Заки) — бүдүүн магнетит хурдан суурьшиж, циклонд нягтын ялгаврыг ихэсгэнэ.</p>" +
      "<p><b>DMC:</b> оролтын даралт p = ρ·g·H·D (стандарт H ≥ 9D); төвөөс зугтах хүчээр суспенз өтгөрч доод урсгалын нягт ρ<sub>u</sub> &gt; ρ<sub>f</sub> &gt; ρ<sub>o</sub>. Тусгаарлах нягт ρ<sub>50</sub> нь CM нягтаас 0.05–0.15-аар их байдаг (ялгавар, зуурамтгай, ачааллаар өснө) — нягтын тохируулгын тогтоосон утгыг үүнийг тооцож сонгоно. Нэвтрүүлэх чадвар Q ≈ 0.025·D²·√(gHD)·3600 м³/ц, нүүрс ≈ Q/3.5 т/ц (сургалтын утга).</p>" +
      "<p><b>Нягтын тэнцэл</b> (CM сав, V = 30 м³): V·dρ/dt = Q<sub>conc</sub>(ρ<sub>conc</sub> − ρ) + (W<sub>нэм</sub> + W<sub>чийг</sub>)(1 − ρ) − L<sub>m</sub>(1 − 1/ρ<sub>m</sub>). Нягт их бол ус нэмнэ, бага бол хуваагчаар (bleed) шингэрүүлсэн хэлхээнд илгээж соронзон сепаратороор өтгөрүүлж буцаана, эсвэл магнетит нэмнэ. <b>Алдагдал:</b> бүтээгдэхүүнд наалдсан суспенз (шүршлэгийн ус q, м³/т-ээр exp(−q/0.15)) ба сепараторын хаягдал (1 − R), R ачааллаас (≤ 60 м³/ц·м хүрдний урт) хамаарна. Зарцуулалт = (L<sub>наалдалт</sub> + L<sub>сеп</sub>) кг/т. Коэффициентүүд — сургалтын утга.</p>",
    safety: "Цөмийн нягт хэмжигч (Cs-137) — цацрагийн бүс, хаалтыг нээхгүй, засвар зөвхөн эрх бүхий ажилтан, дозиметр; насос, хутгуурыг LOTO-гүйгээр засахгүй; суспензийн хоолойн даралтыг тайлж байж салгана; магнетит тоосонд амны хаалт, нүдний шил; гулгамтгай шал — суспенз асгарвал шууд цэвэрлэнэ.",
    steps: ["Тогтоосон нягт, магнетитын зэрэг, циклоны хэмжээ, даралтыг сонгоно", "Хэлхээг AUTO горимд ажиллуулж CM нягтын трендийг ажиглана", "Маркусын жингээр нягтыг шалгаж цөмийн хэмжигчийг тохируулна", "Соронзон сепараторын хаягдлаас дээж авч авалт, алдагдлыг тодорхойлно", "Магнетитын баланс, зарцуулалт кг/т-ийг тооцож дүгнэнэ"],
    params: [
      { k: "rho", n: "Суспензийн тогтоосон нягт", u: "т/м³", min: 1.30, max: 1.85, step: 0.01, v: 1.50 },
      { k: "gr", n: "Магнетитын ширхэглэл", opts: Object.keys(GR).map((k) => [k, GR[k][0]]), v: "s" },
      { k: "nm", n: "Немагнит бохирдол", u: "%", min: 0, max: 50, step: 1, v: 15 },
      { k: "Dc", n: "Циклоны диаметр", opts: [["710", "710 мм"], ["900", "900 мм"], ["1000", "1000 мм"], ["1150", "1150 мм"]], v: "1000" },
      { k: "H", n: "Оролтын даралт (H/D)", min: 5, max: 16, step: 0.5, v: 9 },
      { k: "Qc", n: "Нүүрсний тэжээл", u: "т/ц", min: 50, max: 400, step: 10, v: 200 },
      { k: "Msurf", n: "Тэжээлийн гадаргын чийг", u: "%", min: 2, max: 15, step: 0.5, v: 7 },
      { k: "spray", n: "Угаах шүршлэг", u: "м³/т", min: 0.2, max: 1.5, step: 0.05, v: 0.7 },
      { k: "drum", n: "Сепараторын хүрдний тоо (3 м)", min: 1, max: 3, step: 1, v: 1 },
      { k: "auto", n: "Нягтын автомат тохируулга (PI)", bool: true, v: true },
      { k: "bleed", n: "Хуваагч (гар горим)", u: "%", min: 0, max: 40, step: 1, v: 10 },
      { k: "water", n: "Ус нэмэх (гар горим)", u: "м³/ц", min: 0, max: 40, step: 1, v: 0 },
      { k: "cv", n: "График", opts: [["trend", "Нягтын тренд"], ["press", "Даралт → ρo, ρu, ρ50"], ["rheo", "Зуурамтгай ↔ немагнит"]], v: "trend" },
    ],
    actions: [{ k: "run", n: "Хэлхээ ажиллуулах / зогсоох", icon: "play", pri: true }, { k: "marcy", n: "Маркусын жингээр нягт шалгах", icon: "drop" }, { k: "mag", n: "Сепараторын хаягдлын дээж", icon: "search" }, { k: "add", n: "Магнетит нэмэх (1 т)", icon: "plus" }, { k: "bal", n: "Магнетитын баланс", icon: "check" }],
    chart: { x: "ц", y: "т/м³", type: "line", series: [{ n: "ρ" }] },
    cols: ["Хэмжилт", "Урсгал / сав", "Утга 1", "Утга 2", "Утга 3", "Дүгнэлт"],
    view: { pos: [0.3, 8.2, 13.0], target: [-0.6, 1.8, -0.2] },
    reset() { seed = newSeed(); rV = rng(seed); rD = rng(seed ^ 0xd00d); run = false; tH = 0; rho = 1.42 + (seed % 7) * 0.02; I_ = 0; bias = 0.02; hist = []; sampN = 0; mags = 0; added = 0; lossCum = 0; coalCum = 0; e0 = 0; for (let i = 0; i < NL; i++) B.off(i); B.flush(); md = circuit(rho); setChart(); X.result(null); X.act("run", { n: "Хэлхээ ажиллуулах", on: false }); dirty = true; },
    onParam(k) { md = circuit(rho); if (k !== "auto" && k !== "bleed" && k !== "water") setChart(); else if (k === "auto" && !P.auto) I_ = 0; dirty = true; if (k === "H" && +P.H < 8) X.note("H < 9D — нягтын ялгавар ба ялгалтын нарийвчлал буурна"); },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Хэлхээ зогсоох" : "Хэлхээ ажиллуулах", on: run }); X.step(0); if (run) X.step(1); dirty = true; }
      else if (k === "marcy") marcy();
      else if (k === "mag") magSample();
      else if (k === "add") { rho = clamp(rho + 1 * (1 - 1 / RHOM) / VT, 1, 2.3); added += 1; X.row([`Магнетит нэмэв (t = ${nf(tH, 1)} ц)`, "CM сав", "+1 т", nf(rho, 3) + " т/м³", "—", "нягт өсөв"]); dirty = true; }
      else if (k === "bal") balance();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); ph += dt;
      if (run) { const hT = dt * 600 / 3600; let n = Math.max(1, Math.ceil(hT / 0.01)); const h = hT / n; while (n--) stepSim(h);
        if (!hist.length || tH - hist[hist.length - 1][0] >= 0.05) { hist.push([+tH.toFixed(3), rho, rho + bias, +P.rho]); if (hist.length > 600) hist.shift(); if (P.cv === "trend") { X.plot(0, +tH.toFixed(3), rho); X.plot(1, +tH.toFixed(3), rho + bias); X.plot(2, +tH.toFixed(3), +P.rho); } dirty = true; } }
      flowTex.offset.x = (flowTex.offset.x - dt * (run ? 1.2 : 0)) % 1; agit.rotation.y += dt * (run ? 4 : 0); drum.rotation.y += 0; dmk.position.set(Math.cos(ph * (run ? 1.5 : 0)) * 0.42, 1.05 + Math.sin(ph * (run ? 1.5 : 0)) * 0.42, 0);
      cmS.scale.y = clamp(0.9 + (rho - 1.5), 0.6, 1.4); stepLumps(dt);
      if (dirty && gHM(dt)) { dirty = false; drawHM(); }
    },
    read() { const m = md; return [["CM нягт: бодит / хэмжигч", `${nf(rho, 3)} / ${nf(rho + bias, 3)}`, "т/м³"], ["Хатуу хэсгийн эзл. φ", nf(m.phi * 100, 1), "%"], ["Зуурамтгай (Томас)", nf(m.mu, 2), "мПа·с"], ["Суурьших хурд", nf(m.vs, 1), "мм/мин"], ["Оролтын даралт", `${nf(m.pk, 0)} (${nf(m.H, 1)}D)`, "кПа"],
      ["ρo / ρu / ρ50", `${nf(m.rhoO, 3)} / ${nf(m.rhoU, 3)} / ${nf(m.r50, 3)}`, "т/м³"], ["Хуваагч / ус нэмэлт", `${nf(m.b * 100, 0)} % / ${nf(m.Wadd, 1)} м³/ц`], ["Сепараторын ачаалал / авалт", `${nf(m.load, 0)} м³/ц·м / ${nf(m.Rm * 100, 2)} %`], ["Магнетитын алдагдал", nf(m.L, 3), "кг/т"], ["Хугацаа", nf(tH, 2), "ц"]]; },
    busy: () => run,
    snap: () => ({ seed, run, tH: +tH.toFixed(4), rho: +rho.toFixed(5), I: +I_.toFixed(4), bias: +bias.toFixed(5), sampN, mags, added, lossCum: +lossCum.toFixed(5), coalCum: +coalCum.toFixed(3) }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; rV = rng(seed); rD = rng(seed ^ 0xd00d); hist = []; }
      run = !!s.run; tH = num(s.tH, 0, 1e5, tH); rho = num(s.rho, 1, 2.3, rho); I_ = num(s.I, -1, 1, 0); bias = num(s.bias, -0.08, 0.08, 0); sampN = num(s.sampN, 0, 1e4, 0) | 0; mags = num(s.mags, 0, 1e4, 0) | 0; added = num(s.added, 0, 1e4, 0); lossCum = num(s.lossCum, 0, 1e6, 0); coalCum = num(s.coalCum, 0, 1e8, 0);
      if (hist.length && hist[hist.length - 1][0] > tH) hist = []; md = circuit(rho); X.act("run", { n: run ? "Хэлхээ зогсоох" : "Хэлхээ ажиллуулах", on: run }); dirty = true;
    },
    dispose() { flowTex.dispose(); flowM.dispose(); dmcG.dispose(); },
  };
  return I;
};

/* ======================= flot — нүүрсний флотац: реагент, кинетик, гарц–үнслэг, ширхэгийн нөлөө ======================= */
M.flot = (X) => {
  const P = X.p, low = isLow();
  const DS = [700, 350, 180, 100, 55, 20], DN = ["+500", "250–500", "125–250", "75–125", "38–75", "−38"];
  const FD = { n: ["Хэвийн (−0.5 мм шлам)", [8, 18, 22, 18, 14, 20]], f: ["Нарийн (−38 мкм их)", [3, 10, 17, 18, 17, 35]], c: ["Бүдүүн (+250 мкм их)", [18, 26, 21, 14, 9, 12]] };
  const CA = [6, 35, 82], CN = ["Нүүрсэнд баян", "Завсрын", "Чулуулаг (шавар)"], RINF = [0.985, 0.8, 0];
  const TR = [0.5, 1, 2, 4, 8]; // концентрат авах хугацаа, мин
  /* ---- 3D ---- */
  slab(X, 15.6, 6.8);
  const frothTex = (() => { const [cv, c] = canvas(256, 256); c.fillStyle = "#2b2d31"; c.fillRect(0, 0, 256, 256); const r = rng(31); for (let i = 0; i < 420; i++) { const x = r() * 256, y = r() * 256, rr_ = 4 + r() * 12; c.fillStyle = `rgba(${r() < 0.3 ? "180,184,190" : "70,72,78"},0.8)`; c.beginPath(); c.arc(x, y, rr_, 0, TAU); c.fill(); c.strokeStyle = "rgba(15,15,18,.9)"; c.lineWidth = 2; c.stroke(); } const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
  const frothM = new T.MeshStandardMaterial({ map: frothTex, color: X.col("#7a7a7a"), roughness: 0.35, metalness: 0.1 }), pulpM = own(X, "#3a3d42", { op: 0.55, r: 0.3 });
  const CX = [-6.5, -5.25, -4.0, -2.75], cells = [];
  for (let k = 0; k < 4; k++) {
    const g = new T.Group(); X.add(g, CX[k], 0.08, -1.3); g.add(X.box(1.15, 1.3, 1.2, own(X, "#d1d5db", { m: 0.4, op: 0.35, side: true })));
    const pulp = new T.Mesh(boxG(1.08, 1.05, 1.12), pulpM); g.add(pulp);
    const fr = new T.Mesh(boxG(1.1, 0.16, 1.15), frothM); fr.position.y = 1.08; g.add(fr);
    const sh = X.cyl(0.04, 0.04, 1.2, "#94a3b8", { m: 0.8 }); sh.position.y = 0.3; g.add(sh); const imp = X.box(0.5, 0.08, 0.12, "#f59e0b", { m: 0.5 }); imp.position.y = 0.35; g.add(imp);
    const mt = X.rbox(0.42, 0.4, 0.42, 0.05, "#1e3a8a"); mt.position.y = 1.55; g.add(mt); X.tag(g, `Механик флотацийн камер №${k + 1} (8 м³)`); cells.push({ g, fr, imp });
  }
  const laund = X.box(5.2, 0.12, 0.35, "#57534e", { m: 0.3 }); laund.rotation.z = -0.04; X.add(laund, -4.6, 1.22, -0.55); X.tag(laund, "Хөөсний тэвш (концентрат)");
  const lfr = X.box(5.0, 0.06, 0.28, frothM); lfr.rotation.z = -0.04; X.add(lfr, -4.6, 1.33, -0.55);
  frame(X, -7.2, -2.1, -2.0, -0.4, 1.4, { c: "#1d4ed8" });
  const rt = [["Керосин (коллектор)", "#fde68a", -7.3], ["MIBC (хөөсрүүлэгч)", "#bfdbfe", -6.6]].map((d) => { const t = X.cyl(0.25, 0.25, 0.8, own(X, d[1], { op: 0.8 })); X.add(t, d[2], 0.08, 0.6); X.tag(t, d[0] + " — тунлах насос"); return t; });
  pipe(X, [[-7.3, 0.9, 0.6], [-7.0, 1.6, -0.3], [-6.6, 1.55, -1.0]], 0.03, "#ca8a04"); pipe(X, [[-6.6, 0.9, 0.6], [-6.7, 1.5, -0.2], [-6.5, 1.5, -1.0]], 0.03, "#2563eb");
  // лабораторийн Денвер камер (батч)
  const LC = [2.2, 0.08, 0.2]; const lab = new T.Group(); X.add(lab, ...LC);
  const lglass = X.box(1.1, 1.1, 1.0, X.glass()); lglass.renderOrder = 2; lab.add(lglass); const lp = new T.Mesh(boxG(1.0, 0.85, 0.9), own(X, "#3a3d42", { op: 0.6 })); lab.add(lp);
  const lf = new T.Mesh(boxG(1.02, 0.12, 0.92), frothM); lf.position.y = 0.86; lab.add(lf);
  const lsh = X.cyl(0.03, 0.03, 1.4, "#94a3b8", { m: 0.8 }); lsh.position.y = 0.25; lab.add(lsh); const lim = X.box(0.32, 0.05, 0.08, "#f59e0b"); lim.position.y = 0.3; lab.add(lim);
  const lhead = X.rbox(0.6, 0.5, 0.6, 0.05, "#e5e7eb"); lhead.position.y = 1.65; lab.add(lhead); const pad = X.box(0.08, 0.04, 0.9, "#ef4444"); pad.position.set(0.5, 1.0, 0); lab.add(pad);
  X.tag(lab, "Денвер маягийн лабораторийн флотацийн машин (2.5 л, 1200 эрг/мин)");
  const trays = TR.map((t, i) => { const tg = new T.Group(); X.add(tg, 1.1 + i * 0.62, 0.08, 1.6); tg.add(X.box(0.5, 0.12, 0.6, "#e5e7eb")); const f = new T.Mesh(boxG(0.44, 0.1, 0.54), own(X, "#18181b", { r: 0.4 })); f.position.y = 0.04; f.scale.y = 0.01; tg.add(f); X.tag(tg, `Концентрат C${i + 1} (${i ? TR[i - 1] : 0}–${t} мин)`); return f; });
  const tmr = X.screen(1.0, 0.36, { px: 360, bg: "#111827", fg: "#fde68a" }); tmr.mesh.position.set(2.2, 2.3, 0.2); X.g.add(tmr.mesh); tmr.set(["0.0 мин"]);
  const hm = board(X, 4.0, 2.3, 1.3, { at: [5.6, 0.08, -2.6] });
  X.label("Флотацийн банк (4 камер)", [-4.6, 2.6, -1.3]); X.label("Батч кинетик туршилт", [2.2, 2.9, 0.2]);
  const NBb = low ? 140 : 320, bub = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#e5e7eb", { op: 0.5, r: 0.1 }), NBb), bx = new Float32Array(NBb * 4);
  const spk = imesh(X, new T.IcosahedronGeometry(1, 0), own(X, "#0a0a0c", { r: 0.4, flat: true }), NBb);
  /* ---- загвар ---- */
  let seed = 1, md = null, batch = null, job = null, fit = null, sized = false, banked = null, dirty = true, ph = 0; const gHM = gate(6), gT = gate(8);
  function feed() {
    const r = rng(seed ^ 0x5151), fd = (FD[P.feed] || FD.n)[1], Af = +P.Af, sz = fd.map((v) => v / 100);
    // ширхэгийн анги бүрийн нүүрс/завсрын/чулуулгийн хувь: нарийн ширхэгт шавар их
    const comp = DS.map((d, i) => { let g = 0.12 + 0.5 * Math.pow(i / 5, 2.2) + 0.03 * (r() - 0.5), m = 0.2 + 0.02 * (r() - 0.5); g = clamp(g, 0.05, 0.75); return [1 - g - m, m, g]; });
    const ash = () => comp.reduce((s, c, i) => s + sz[i] * (c[0] * CA[0] + c[1] * CA[1] + c[2] * CA[2]), 0), a0 = ash();
    const sc = clamp((Af - CA[0]) / Math.max(1, a0 - CA[0]), 0.4, 2.2); for (const c of comp) { c[2] = clamp(c[2] * sc, 0.02, 0.9); c[1] = clamp(c[1] * (0.6 + 0.4 * sc), 0.05, 0.5); c[0] = Math.max(0.02, 1 - c[1] - c[2]); }
    return { sz, comp };
  }
  function kin() {
    const fd = feed(), c = +P.coll, f = +P.froth, Jg = +P.Jg, sol = +P.sol, db = 1.2 + 2.0 * Math.exp(-f / 50), Sb = 6 * Jg / (db / 10) * 60; // 1/мин
    const fc = [1 - Math.exp(-c / 0.35), 1 - Math.exp(-c / 1.1), 0], fsol = Math.pow(sol / 10, 0.2), kw = 0.05 * Math.pow(f / 100, 0.7) * Jg * Math.pow(sol / 10, 0.3);
    const k = DS.map((d) => { const fs = Math.exp(-Math.pow(Math.log(d / 150), 2) / (2 * 1.1 * 1.1)); return [0, 1, 2].map((j) => 0.004 * fs * [1, 0.3, 0][j] * fc[j] * fsol * Sb / 4); });
    const ent = DS.map((d) => Math.exp(-0.693 * Math.pow(d / 30, 1.5)) * Math.pow(sol / 10, 0.5));
    return { fd, k, ent, kw, db, Sb };
  }
  // t минутын дараах нийлбэр гарц ба үнс (батч)
  function batchAt(t, m) {
    let Y = 0, YA = 0, Rc = 0, Cf = 0, Rw = 1 - Math.exp(-m.kw * t);
    m.fd.sz.forEach((w, i) => m.fd.comp[i].forEach((x, j) => { const mf = w * x, rec = clamp(RINF[j] * (1 - Math.exp(-m.k[i][j] * t)) + (1 - RINF[j] * (1 - Math.exp(-m.k[i][j] * t))) * m.ent[i] * Rw, 0, 1);
      Y += mf * rec; YA += mf * rec * CA[j]; Rc += mf * rec * (100 - CA[j]); Cf += mf * (100 - CA[j]); }));
    return { Y: Y * 100, A: Y > 0 ? YA / Y : 0, Rc: Cf > 0 ? Rc / Cf * 100 : 0, Rw: Rw * 100 };
  }
  function bankCalc(m) {
    const N = +P.N, tau = +P.tau, Rw = 1 - Math.pow(1 + m.kw * tau / N, -N); let Y = 0, YA = 0, Rc = 0, Cf = 0, FA = 0;
    m.fd.sz.forEach((w, i) => m.fd.comp[i].forEach((x, j) => { const mf = w * x, rt = RINF[j] * (1 - Math.pow(1 + m.k[i][j] * tau / N, -N)), rec = clamp(rt + (1 - rt) * m.ent[i] * Rw, 0, 1);
      Y += mf * rec; YA += mf * rec * CA[j]; Rc += mf * rec * (100 - CA[j]); Cf += mf * (100 - CA[j]); FA += mf * CA[j]; }));
    const Ac = Y > 0 ? YA / Y : 0, At = (FA - YA) / Math.max(1e-6, 1 - Y);
    return { Y: Y * 100, Ac, At, Rc: Rc / Cf * 100, Fa: FA, Rw: Rw * 100, SE: Rc / Cf * 100 - (YA / Math.max(1e-9, FA)) * 100 };
  }
  function idealCurve(m) { const parts = []; m.fd.sz.forEach((w, i) => m.fd.comp[i].forEach((x, j) => parts.push([w * x, CA[j]]))); parts.sort((a, b) => a[1] - b[1]); const pts = [[0, parts[0][1]]]; let Y = 0, YA = 0; for (const p of parts) { Y += p[0]; YA += p[0] * p[1]; pts.push([Y * 100, YA / Y]); } return pts; }
  function recompute() { md = kin(); banked = bankCalc(md); dirty = true; }
  function calcFit() {
    const ts = TR, rs = batch.map((b) => b.Rc); let best = null;
    for (let k = 0.05; k <= 8; k *= 1.03) { const e = ts.map((t) => 1 - Math.exp(-k * t)), Rinf = clamp(e.reduce((s, v, i) => s + v * rs[i], 0) / e.reduce((s, v) => s + v * v, 0), 0, 100), sse = e.reduce((s, v, i) => s + (Rinf * v - rs[i]) ** 2, 0); if (!best || sse < best.sse) best = { k, Rinf, sse }; }
    let kl = null; for (let k = 0.05; k <= 12; k *= 1.03) { const e = ts.map((t) => 1 - (1 - Math.exp(-k * t)) / (k * t)), Rinf = clamp(e.reduce((s, v, i) => s + v * rs[i], 0) / e.reduce((s, v) => s + v * v, 0), 0, 100), sse = e.reduce((s, v, i) => s + (Rinf * v - rs[i]) ** 2, 0); if (!kl || sse < kl.sse) kl = { k, Rinf, sse }; }
    fit = { k: best.k, Rinf: best.Rinf, sse: best.sse, kk: kl.k, kR: kl.Rinf, ksse: kl.sse };
  }
  function doFit() {
    if (!batch || batch.length < TR.length) { X.note("Эхлээд батч кинетик туршилтыг бүрэн хийнэ үү", true); return; }
    calcFit();
    X.row(["Нэгдүгээр эрэмбэ R = R∞(1 − e^(−kt))", "—", `k = ${nf(fit.k, 2)} 1/мин`, `R∞ = ${nf(fit.Rinf, 1)} %`, `SSE ${nf(fit.sse, 2)}`, "—"]);
    X.row(["Климпел R = R∞[1 − (1 − e^(−kt))/(kt)]", "—", `k = ${nf(fit.kk, 2)} 1/мин`, `R∞ = ${nf(fit.kR, 1)} %`, `SSE ${nf(fit.ksse, 2)}`, fit.ksse < fit.sse ? "илүү тохирсон" : "—"]);
    X.step(2); setChart();
  }
  function sizeRows() { md.fd.sz.forEach((w, i) => { const c = md.fd.comp[i], a = c[0] * CA[0] + c[1] * CA[1] + c[2] * CA[2], kc = md.k[i][0], b = bankCalc({ ...md, fd: { sz: md.fd.sz.map((_, q) => q === i ? 1 : 0), comp: md.fd.comp } }); X.row([`Анги ${DN[i]} мкм`, nf(w * 100, 1) + " %", `тэжээл ${nf(a, 1)} %`, `k₍нүүрс₎ ${nf(kc, 2)}`, `гарц ${nf(b.Y, 1)} %`, `конц. ${nf(b.Ac, 1)} %`]); }); sized = true; X.step(3); setChart(); }
  function setChart() {
    const cv = P.cv;
    if (cv === "kin") { X.chartCfg({ x: "Флотацийн хугацаа, мин", y: "Шатах хэсгийн авалт, %", type: "line", xr: [0, 8.5], yr: [0, 100], series: [{ n: "Батч (хэмжсэн)", c: "#2563eb" }, { n: "R∞(1 − e^−kt)", c: "#e11d48" }, { n: "Климпел", c: "#16a34a" }], lines: [] }); X.plotClear();
      if (batch) X.plotSet(0, batch.map((b) => [b.t, b.Rc])); if (fit) { const p1 = [], p2 = []; for (let t = 0; t <= 8.5; t += 0.25) { p1.push([t, fit.Rinf * (1 - Math.exp(-fit.k * t))]); p2.push([t, t > 0 ? fit.kR * (1 - (1 - Math.exp(-fit.kk * t)) / (fit.kk * t)) : 0]); } X.plotSet(1, p1); X.plotSet(2, p2); } return; }
    if (cv === "ya") { X.chartCfg({ x: "Нийлбэр гарц, %", y: "Нийлбэр концентратын үнс, %", type: "line", xr: [0, 100], yr: [0, 45], series: [{ n: "Батч концентратууд", c: "#2563eb" }, { n: "Хамгийн сайн ялгалт (бүрэлдэхүүнээр)", c: "#64748b" }, { n: "Банк", c: "#e11d48" }], lines: [{ y: +P.Atgt, n: "зорилтот үнс" }] }); X.plotClear();
      if (batch) X.plotSet(0, batch.map((b) => [b.Y, b.A])); X.plotSet(1, idealCurve(md)); X.plotSet(2, [[banked.Y, banked.Ac]]); return; }
    X.chartCfg({ x: "Ширхэгийн хэмжээ, мкм", y: "k (нүүрсэнд баян), 1/мин", type: "line", xr: [0, 750], yr: null, series: [{ n: "k(d)", c: "#7c3aed" }, { n: "Зөөгдлийн зэрэг ×k_max", c: "#94a3b8" }], lines: [] }); X.plotClear();
    const km = Math.max(...md.k.map((r) => r[0])); X.plotSet(0, DS.map((d, i) => [d, md.k[i][0]]).reverse()); X.plotSet(1, DS.map((d, i) => [d, md.ent[i] * km]).reverse());
  }
  function drawHM() {
    const c = hm.scr.ctx, W = hm.scr.W, H = hm.scr.H, b = banked; c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, H);
    txt(c, "ФЛОТАЦ · HMI", 16, 26, { f: F(24), c: "#fbbf24" }); txt(c, `${P.N} камер, τ = ${P.tau} мин`, W - 16, 26, { f: F(20), c: "#cbd5e1", a: "right" });
    kv(c, 16, 68, W * 0.46, [["Керосин / MIBC", `${nf(+P.coll, 2)} кг/т · ${P.froth} г/т`], ["Бөмбөлөг d_b / S_b", `${nf(md.db, 2)} мм · ${nf(md.Sb / 60, 0)} 1/с`], ["Тэжээлийн үнс", nf(b.Fa, 1) + " %"], ["Гарц (банк)", nf(b.Y, 1) + " %", "#4ade80"], ["Концентрат / хаягдлын үнс", `${nf(b.Ac, 1)} / ${nf(b.At, 1)} %`, b.Ac > +P.Atgt ? "#f87171" : "#4ade80"], ["Шатах хэсгийн авалт", nf(b.Rc, 1) + " %"], ["Усны авалт", nf(b.Rw, 1) + " %"]], 34, 20);
    const pts = []; for (let t = 0; t <= 8; t += 0.25) pts.push([t, batchAt(t, md).Rc]);
    pane(c, W * 0.5, 46, W * 0.49, H - 52, { xr: [0, 8], yr: [0, 100], title: "Загварын авалт R(t), %", ser: [{ pts, c: "#38bdf8" }, { pts: batch ? batch.map((q) => [q.t, q.Rc]) : [], c: "#f97316", dotsOnly: true }] });
    hm.scr.mesh.material.map.needsUpdate = true;
  }
  function startBatch() { if (job) return; batch = []; fit = null; trays.forEach((t) => (t.scale.y = 0.01)); job = { t: 0, i: 0 }; X.step(1); }
  function stepBatch(dt) {
    if (!batch) { job = null; return; } job.t += dt * 1.1; const tm = job.t; // 1 с ≈ 1.1 мин
    if (job.i < TR.length && tm >= TR[job.i]) {
      const r = rng(seed ^ (job.i + 1) * 4099 ^ Math.round(+P.coll * 100 + +P.froth + +P.Jg * 10 + +P.sol * 7)), cu = batchAt(TR[job.i], md), pr = job.i ? batchAt(TR[job.i - 1], md) : { Y: 0, A: 0, Rc: 0 };
      const dY = Math.max(0.01, cu.Y - pr.Y) * (1 + 0.02 * r.g()), dA = clamp((cu.Y * cu.A - pr.Y * pr.A) / Math.max(1e-6, cu.Y - pr.Y) + 0.3 * r.g(), 0, 90);
      const mF = 250, cumY = (job.i ? batch[job.i - 1].Y : 0) + dY, cumA = ((job.i ? batch[job.i - 1].Y * batch[job.i - 1].A : 0) + dY * dA) / cumY, Rc = cumY * (100 - cumA) / Math.max(1, 100 - banked.Fa);
      batch.push({ t: TR[job.i], dY, dA, Y: cumY, A: cumA, Rc: clamp(Rc, 0, 100) });
      X.row([`C${job.i + 1}: ${job.i ? TR[job.i - 1] : 0}–${TR[job.i]} мин`, nf(dY / 100 * mF, 1) + " г", nf(dA, 1) + " %", nf(cumY, 1) + " %", nf(cumA, 1) + " %", nf(clamp(Rc, 0, 100), 1) + " %"]);
      trays[job.i].scale.y = clamp(dY / 12, 0.05, 1.6); job.i++; setChart(); dirty = true;
    }
    if (tm >= 8.3) { job = null; const t = batch[batch.length - 1]; X.row(["Хаягдал (камерт үлдсэн)", nf((100 - t.Y) / 100 * 250, 1) + " г", nf((banked.Fa - t.Y * t.A / 100) / Math.max(1e-6, 1 - t.Y / 100), 1) + " %", "—", "—", "—"]); X.step(1); }
  }
  function bankResult() {
    const b = banked, ok = b.Ac <= +P.Atgt; let sc = 20 + (batch && batch.length === TR.length ? 15 : 0) + (fit ? 15 : 0) + (sized ? 10 : 0) + (ok ? 20 : 0) + clamp((b.Rc - 70) * 0.8, 0, 20); sc = Math.round(Math.min(100, sc));
    X.row([`Банк: ${P.N} камер, τ ${P.tau} мин`, `${nf(+P.coll, 2)} кг/т · ${P.froth} г/т`, `гарц ${nf(b.Y, 1)} %`, `конц. ${nf(b.Ac, 1)} %`, `хаяг. ${nf(b.At, 1)} %`, `ε ${nf(b.Rc, 1)} %`]);
    X.result(`<b>Банк:</b> гарц ${nf(b.Y, 1)} %, концентрат ${nf(b.Ac, 1)} % үнс (зорилт ≤ ${P.Atgt} % — ${ok ? "хангав" : "хангаагүй"}), хаягдал ${nf(b.At, 1)} %, шатах хэсгийн авалт ${nf(b.Rc, 1)} %, усны авалт ${nf(b.Rw, 1)} %. ` +
      (fit ? `Батчаас k = ${nf(fit.k, 2)} 1/мин, R∞ = ${nf(fit.Rinf, 1)} % — N камерын банкны авалт R = R∞[1 − (1 + kτ/N)<sup>−N</sup>]. ` : "") +
      `${+P.coll > 1.5 ? "Керосин хэт их — завсрын хэсэг хөвж сонгомол чанар буурав. " : ""}${+P.froth > 200 ? "Хөөсрүүлэгч их — хөөс тогтвортой, ус ба шавар механикаар зөөгдөж концентратын үнс өсөв. " : ""}${md.fd.sz[5] > 0.3 ? "−38 мкм шлам их — шавар зөөгдөнө; угаах ус (froth wash) эсвэл баганат флотац хэрэглэх. " : ""}<b>Оноо ${sc}/100</b>`);
    X.step(4); setChart();
  }
  function bubbles(dt) {
    const on = (P.Jg > 0) ? 1 : 0;
    for (let i = 0; i < NBb; i++) { let x = bx[i * 4], y = bx[i * 4 + 1], z = bx[i * 4 + 2], c = bx[i * 4 + 3] | 0; const lab_ = i % 5 === 0, top = lab_ ? 0.9 : 1.1;
      if (y <= 0 || y > top) { const r = (i * 9301 + ((ph * 1000) | 0) * 49297) % 233280 / 233280; c = (i % 4); if (lab_) { if (!job) { hide(bub, i); hide(spk, i); continue; } x = LC[0] + (r - 0.5) * 0.8; z = LC[2] + ((i * 7 % 11) / 11 - 0.5) * 0.7; } else { x = CX[c] + (r - 0.5) * 0.9; z = -1.3 + ((i * 7 % 13) / 13 - 0.5) * 0.9; } y = 0.12 + r * 0.1; }
      y += dt * (0.35 + (i % 7) * 0.05) * on * (+P.Jg); bx[i * 4] = x; bx[i * 4 + 1] = y; bx[i * 4 + 2] = z; bx[i * 4 + 3] = c;
      const s = md.db * 0.02 * (0.7 + (i % 5) * 0.12); put(bub, i, x, y + 0.08, z, s); if ((i % 3) !== 2) put(spk, i, x + s * 0.7, y + 0.08 + s * 0.4, z, s * 0.35); else hide(spk, i); }
    bub.instanceMatrix.needsUpdate = true; spk.instanceMatrix.needsUpdate = true;
  }
  const I = {
    title: "Нүүрсний флотац: керосин ба MIBC-ийн тун, кинетикийн тогтмол k ба R∞, гарц–үнслэг ба ширхэгийн нөлөө",
    goal: "−0.5 мм нүүрсний шламыг <b>флотацаар</b> баяжуулах: Денвер камерт <b>батч кинетик туршилт</b> хийж хэсэгчилсэн концентратуудын гарц, үнслэгийг хэмжих; шатах хэсгийн авалтад <b>нэгдүгээр эрэмбийн</b> ба <b>Климпелийн</b> загварыг тааруулж k, R∞-ийг олох; <b>керосин, MIBC</b>-ийн тун, агаарын хурд, хатуу хэсгийн хувь, <b>ширхэгийн хэмжээ</b>-ний нөлөөг гарц–үнслэгийн муруй ба механик зөөгдлөөр тайлбарлах; камерын банкны (N цуваа) үр дүнг зорилтот үнстэй тулгах.",
    kit: ["Механик флотацийн камерын банк 4 × 8 м³", "Денвер маягийн лабораторийн машин 2.5 л, агаарын хэмжүүр", "Керосин (дизель) коллектор, MIBC хөөсрүүлэгч, микропипетк", "Концентратын тавиур 5 ш, секундомер, хусуур", "Шүүлтүүр, хатаах шүүгээ 105 °C, муфель (үнс, ISO 1171)", "Ширхэглэлийн шигшүүр 38–500 мкм"],
    theory: "<p><b>Кинетик:</b> бүрэлдэхүүн бүрд R(t) = R∞(1 − e<sup>−kt</sup>) (нэгдүгээр эрэмбэ); Климпел R = R∞[1 − (1 − e<sup>−kt</sup>)/(kt)] — k-ийн тэгш өнцөгт тархалт. Батчаас тааруулсан k-г N ширхэг бүрэн холилдсон камерын банкинд R = R∞[1 − (1 + kτ/N)<sup>−N</sup>]-аар шилжүүлнэ.</p>" +
      "<p><b>k = P·S<sub>b</sub>/4</b> (Горейн): S<sub>b</sub> = 6J<sub>g</sub>/d<sub>b</sub> — бөмбөлгийн гадаргын урсгал; MIBC d<sub>b</sub>-г багасгана. P — мөргөлдөх × наалдах × тогтох магадлал: керосин нүүрсний гадаргыг гидрофоб болгоно (0.3–1.5 кг/т), хэт их бол завсрын хэсэг хөвнө; ширхэгийн хэмжээгээр P нь ~100–200 мкм-т оргилтой: нарийнд мөргөлдөх магадлал бага, бүдүүнд (&gt; 500 мкм) салж унана.</p>" +
      "<p><b>Механик зөөгдөл:</b> R<sub>ent</sub> = ENT(d)·R<sub>w</sub>, ENT = exp[−0.693(d/30 мкм)<sup>1.5</sup>]; хөөсрүүлэгч ба хатуу хэсэг ихсэхэд R<sub>w</sub> өсөж −38 мкм шавар концентратад орно. <b>Шатах хэсгийн авалт</b> ε = γ(100 − A<sub>c</sub>)/(100 − A<sub>f</sub>). Гарц–үнслэгийн муруйг бүрэлдэхүүнээр эрэмбэлсэн хамгийн сайн ялгалттай харьцуулна. Энд P₀ = 0.004, бүрэлдэхүүний үнс 6/35/82 % — сургалтын утга.</p>",
    safety: "Керосин шатамхай — гал, оч гаргахгүй, соруулгатай хайрцагт тунлана; MIBC ууршилт амьсгалын замыг цочроох тул бээлий, нүдний шил, сайн агааржуулалт; флотацийн машины импеллерт гар хийхгүй, тагийг унтраасны дараа нээнэ; камерын дээрх тавцан дээр хамгаалах хашлага, гулгамтгай шал.",
    steps: ["Тэжээлийн ширхэглэл, үнс, реагентийн тун, агаар, хатуу хэсгийг тохируулна", "Денвер камерт батч туршилт хийж 0.5, 1, 2, 4, 8 минутын концентратуудыг авна", "Шатах хэсгийн авалтад нэгдүгээр эрэмбэ ба Климпелийн загварыг тааруулна", "Ширхэгийн ангиар k ба концентратын үнсийг шинжилнэ", "Банкны үр дүнг зорилтот үнстэй тулгаж реагентийн горимыг дүгнэнэ"],
    params: [
      { k: "coll", n: "Керосин (коллектор)", u: "кг/т", min: 0.1, max: 3.0, step: 0.05, v: 0.8 },
      { k: "froth", n: "MIBC (хөөсрүүлэгч)", u: "г/т", min: 20, max: 300, step: 5, v: 120 },
      { k: "Jg", n: "Агаарын гадаргын хурд J_g", u: "см/с", min: 0.4, max: 2.2, step: 0.1, v: 1.0 },
      { k: "sol", n: "Хатуу хэсэг (пульп)", u: "%", min: 4, max: 16, step: 0.5, v: 9 },
      { k: "feed", n: "Тэжээлийн ширхэглэл", opts: Object.keys(FD).map((k) => [k, FD[k][0]]), v: "n" },
      { k: "Af", n: "Тэжээлийн үнс", u: "%", min: 15, max: 45, step: 1, v: 28 },
      { k: "N", n: "Банкны камерын тоо N", min: 2, max: 8, step: 1, v: 4 },
      { k: "tau", n: "Банкны нийт хугацаа τ", u: "мин", min: 2, max: 15, step: 0.5, v: 6 },
      { k: "Atgt", n: "Концентратын зорилтот үнс", u: "%", min: 6, max: 14, step: 0.5, v: 10 },
      { k: "cv", n: "График", opts: [["kin", "Кинетик R(t)"], ["ya", "Гарц–үнслэг"], ["size", "k ↔ ширхэгийн хэмжээ"]], v: "kin" },
    ],
    actions: [{ k: "batch", n: "Батч кинетик туршилт (8 мин)", icon: "timer", pri: true }, { k: "fit", n: "k, R∞ тааруулах", icon: "board" }, { k: "size", n: "Ширхэгийн ангиар шинжлэх", icon: "search" }, { k: "bank", n: "Банкны үр дүн", icon: "check" }, { k: "new", n: "Шинэ тэжээл (seed)", icon: "shuffle" }],
    chart: { x: "мин", y: "%", type: "line", series: [{ n: "R" }] },
    cols: ["Бүтээгдэхүүн / анги", "Масс / тун", "Үнс / утга", "Нийлбэр гарц", "Нийлбэр үнс", "Шатах авалт ε"],
    view: { pos: [-0.3, 8.8, 14.6], target: [-0.5, 1.2, -0.6] },
    reset() { seed = newSeed(); batch = null; job = null; fit = null; sized = false; bx.fill(0); trays.forEach((t) => (t.scale.y = 0.01)); recompute(); setChart(); X.result(null); },
    onParam(k) { if (k !== "cv" && k !== "Atgt") { recompute(); if (k !== "N" && k !== "tau" && batch && !job) X.note("Нөхцөл өөрчлөгдөв — батч туршилтыг давтана уу"); } setChart(); dirty = true; },
    onAction(k) {
      if (k === "batch") { if (job) { X.note("Туршилт явж байна"); return; } startBatch(); X.step(0); }
      else if (k === "fit") doFit();
      else if (k === "size") sizeRows();
      else if (k === "bank") bankResult();
      else if (k === "new") { seed = newSeed(); batch = null; job = null; fit = null; trays.forEach((t) => (t.scale.y = 0.01)); recompute(); setChart(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); ph += dt; for (const c of cells) { c.imp.rotation.y += dt * 12; c.fr.material.map.offset.x = (ph * 0.05) % 1; }
      lim.rotation.y += dt * (job ? 20 : 2); pad.rotation.x = job ? ph * 4 : 0; lfr.position.x = -4.6 + Math.sin(ph * 2) * 0.01;
      if (job) { stepBatch(dt); if (gT(dt)) tmr.set([`${nf(job ? job.t : 8, 1)} мин`]); }
      bubbles(dt); if (dirty && gHM(dt)) { dirty = false; drawHM(); }
    },
    read() { const b = banked; return [["Бөмбөлгийн хэмжээ d_b", nf(md.db, 2), "мм"], ["S_b", nf(md.Sb / 60, 1), "1/с"], ["Тэжээлийн үнс", nf(b.Fa, 1), "%"], ["Банк: гарц / конц. үнс", `${nf(b.Y, 1)} / ${nf(b.Ac, 1)}`, "%"], ["Хаягдлын үнс", nf(b.At, 1), "%"], ["Шатах хэсгийн авалт ε", nf(b.Rc, 1), "%"], ["Усны авалт", nf(b.Rw, 1), "%"],
      ["Батч: концентрат", batch ? `${batch.length} / ${TR.length}` : "—"], ["k / R∞ (1-р эрэмбэ)", fit ? `${nf(fit.k, 2)} / ${nf(fit.Rinf, 1)}` : "—"]]; },
    busy: () => !!job,
    snap: () => ({ seed, nb: batch ? batch.length : -1, fit: !!fit, sz: sized }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) seed = sd; recompute(); job = null;
      const nb = num(s.nb, -1, TR.length, -1) | 0; if (nb >= 0) { batch = []; let pY = 0, pYA = 0; for (let i = 0; i < nb; i++) { const cu = batchAt(TR[i], md); const dY = cu.Y - pY, dA = (cu.Y * cu.A - pYA) / Math.max(1e-6, dY); batch.push({ t: TR[i], dY, dA, Y: cu.Y, A: cu.A, Rc: cu.Rc }); pY = cu.Y; pYA = cu.Y * cu.A; trays[i].scale.y = clamp(dY / 12, 0.05, 1.6); } } else batch = null;
      fit = null; if (s.fit && batch && batch.length === TR.length) calcFit();
      sized = !!s.sz; setChart(); dirty = true;
    },
    dispose() { frothTex.dispose(); frothM.dispose(); },
  };
  return I;
};

/* ======================= wash — угаах үйлдвэрийн схем, баланс, ижил өсөлтийн үнслэгээр оновчлох ======================= */
M.wash = (X) => {
  const P = X.p, low = isLow();
  // хэлхээ: [ROM-ийн хувь, λ(0) a, λ(1) b, муруйн илтгэгч p]; шлам (−45 мкм) — хаягдал руу шууд; чийг усгүйжүүлэлтийн дараа — сургалтын утга
  const ROM = {
    tt: { n: "Таван толгой — коксжих ROM", m: [0.62, 0.16, 0.12], sl: 0.10, c: [[4, 88, 2.2], [6, 85, 1.8], [6, 80, 1.5]], As: 55, tg: 10.5 },
    ns: { n: "Нарийн сухайт — тослог ROM", m: [0.60, 0.18, 0.13], sl: 0.09, c: [[5, 86, 2.6], [7, 84, 2.0], [7, 78, 1.7]], As: 52, tg: 11 },
    bn: { n: "Багануур — эрчим хүчний нүүрс", m: [0.70, 0.15, 0.10], sl: 0.05, c: [[6, 70, 3.0], [8, 70, 2.4], [9, 68, 2.0]], As: 45, tg: 16 },
  };
  const CN = ["DMC (−50+1.4 мм)", "Спираль (−1.4+0.25 мм)", "Флотац (−0.25 мм)"], CC = ["#2563eb", "#f59e0b", "#16a34a"], MOI = [6.5, 11, 22];
  /* ---- 3D ---- */
  slab(X, 15.6, 6.8);
  const sel = { i: 0 }, units = [];
  const unit = (obj, name, i) => { X.tag(obj, name, () => { sel.i = i; dirty = true; X.note(name); }); units.push(obj); return obj; };
  const bin = X.lathe([[0.2, 0], [0.2, 0.9], [1.0, 1.7], [1.0, 2.6]], "#78716c", { m: 0.3 }); X.add(bin, -7.1, 0.9, -2.3); frame(X, -7.8, -6.4, -3.0, -1.6, 1.0, { c: "#1d4ed8" }); X.tag(bin, "ROM бункер 300 т");
  const brk = X.cyl(0.5, 0.5, 1.4, "#475569", { m: 0.5 }); brk.rotation.z = Math.PI / 2; X.add(brk, -5.9, 2.2, -2.3); X.tag(brk, "Эргэдэг бутлуур (Брэдфорд) −50 мм");
  const cRom = conveyor(X, [[-7.1, 0.75, -1.6], [-5.2, 2.6, -0.9]], 0.45);
  const scr = X.box(1.6, 0.1, 1.1, own(X, "#94a3b8", { m: 0.6 })); scr.rotation.z = -0.25; X.add(scr, -4.6, 2.6, -0.9); unit(scr, "Шлам ялгах шигшүүр 1.4 мм / 0.25 мм (нойтон)", 0);
  frame(X, -5.4, -3.8, -1.5, -0.3, 2.4, { c: "#1d4ed8" });
  const dmcU = X.lathe([[0.02, 0], [0.12, 0], [0.35, 1.0], [0.35, 1.7], [0.02, 1.71]], "#cbd5e1", { m: 0.5 }); dmcU.rotation.z = 1.4; X.add(dmcU, -2.4, 2.2, -1.4); unit(dmcU, "DMC хэлхээ — " + CN[0], 0);
  const drU = X.box(1.8, 0.1, 0.9, "#0f766e", { m: 0.4 }); drU.rotation.z = -0.08; X.add(drU, -2.6, 1.2, -0.2); frame(X, -3.6, -1.4, -1.9, 0.4, 1.2, { c: "#1d4ed8" });
  const spG = []; for (let k = 0; k < 3; k++) { const pts = []; for (let t = 0; t <= 1.0001; t += 1 / 80) { const a = t * TAU * 4.5; pts.push(new T.Vector3(Math.cos(a) * 0.32, 2.4 - t * 2.0, Math.sin(a) * 0.32)); } const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 160, 0.08, 6, false); g.translate(-0.3 + k * 0.9, 0.2, -1.3); spG.push(g, cylG(0.05, 2.6, -0.3 + k * 0.9, 0, -1.3, 8)); }
  const spirals = solid(X, spG, "#e5e7eb", { r: 0.4 }); unit(spirals, "Спиралийн банк — " + CN[1], 1);
  const fl = []; for (let k = 0; k < 3; k++) { fl.push(boxG(0.8, 1.0, 0.9, 2.3 + k * 0.85, 0, -1.3)); } const flot = solid(X, fl, "#a8a29e", { m: 0.3 }); unit(flot, "Флотацийн камерууд — " + CN[2], 2);
  const flFr = X.box(2.5, 0.1, 0.85, "#3f3f46", { r: 0.3 }); X.add(flFr, 3.15, 1.0, -1.3);
  const cen = X.cyl(0.45, 0.3, 0.7, "#64748b", { m: 0.6 }); X.add(cen, 4.9, 1.0, 0.4); X.tag(cen, "Чичиргээт центрифуг (0.5–50 мм), шламын шнек центрифуг");
  const fil = X.cyl(0.55, 0.55, 1.2, "#334155", { m: 0.4 }); fil.rotation.z = Math.PI / 2; X.add(fil, 4.6, 0.7, -1.4); X.tag(fil, "Вакуум дискэн шүүлтүүр (флотацийн концентрат)");
  frame(X, 4.2, 5.6, -0.2, 1.0, 1.0, { c: "#1d4ed8" });
  const thk = X.cyl(1.0, 1.0, 0.5, own(X, "#94a3b8", { m: 0.3, op: 0.8 })); X.add(thk, -5.5, 0.08, 2.2); X.tag(thk, "Өтгөрүүлэгч (хаягдал, эргэлтийн ус)");
  const cProd = conveyor(X, [[-1.6, 1.0, 0.6], [4.6, 1.3, 0.6], [6.4, 2.2, 0.6]], 0.45), cRej = conveyor(X, [[-2.2, 0.7, 1.6], [3.0, 0.9, 2.6], [5.0, 1.4, 2.6]], 0.4);
  const pile = X.lathe([[0.01, 0], [1.3, 0], [0.01, 1.4]], own(X, "#111214", { r: 0.7 }), { seg: 24 }); X.add(pile, 6.9, 0.08, -0.6); X.tag(pile, "Цэвэр нүүрсний овоолго");
  const rpile = X.lathe([[0.01, 0], [1.0, 0], [0.01, 0.9]], own(X, "#57534e", { r: 0.9 }), { seg: 20 }); X.add(rpile, 6.0, 0.08, 2.6); X.tag(rpile, "Хаягдлын (чулуулаг) овоолго");
  const hm = board(X, 6.0, 2.7, 2.3, { at: [0.4, 0.08, -3.05], px: 1024 });
  X.label("ROM", [-7.1, 4.3, -2.3]); X.label("DMC", [-2.4, 3.2, -1.4]); X.label("Спираль", [0.6, 3.0, -1.3]); X.label("Флотац", [3.15, 1.8, -1.3]); X.label("Усгүйжүүлэлт", [4.8, 2.1, -0.4]); X.label("Бүтээгдэхүүн", [6.9, 2.0, -0.6]);
  const NL = low ? 160 : 360, B = lumps(X, NL, { seed: 15 }), path = new Int8Array(NL);
  /* ---- загвар ---- */
  let seed = 1, C = null, st = null, opt = null, run = false, acc = 0, samp = 0, dirty = true; const gHM = gate(5);
  const R = () => ROM[P.feed] || ROM.tt;
  function curves() { const r = rng(seed ^ 0x77), f = R(); C = f.c.map((c) => ({ a: c[0] * (0.92 + 0.16 * r()), b: c[1] * (0.97 + 0.06 * r()), p: c[2] * (0.9 + 0.2 * r()) })); }
  const lam = (c, y) => c.a + (c.b - c.a) * Math.pow(clamp(y, 0, 1), c.p), Acum = (c, Y) => Y > 1e-9 ? c.a + (c.b - c.a) * Math.pow(Y, c.p) / (c.p + 1) : c.a, yOfLam = (c, l) => clamp(Math.pow(clamp((l - c.a) / (c.b - c.a), 0, 1), 1 / c.p), 0, 1);
  const Y1 = (rho) => 1 - Math.exp(-Math.pow(Math.max(0, rho - 1.25) / 0.32, 1.7)), rho1 = (y) => 1.25 + 0.32 * Math.pow(-Math.log(1 - clamp(y, 0, 0.9995)), 1 / 1.7);
  const Y2 = (s) => clamp(0.2 + 0.75 * s / 100, 0, 0.98), spl2 = (y) => clamp((y - 0.2) / 0.75 * 100, 0, 100);
  const Y3 = (c) => 0.9 * (1 - Math.exp(-c / 0.5)), col3 = (y) => -0.5 * Math.log(1 - clamp(y / 0.9, 0, 0.999));
  function plant(Ys) {
    const f = R(), Q = +P.Q, m = f.m; let Yt = 0, YA = 0, FA = 0, W = 0; const cir = C.map((c, i) => { const y = Ys[i], A = Acum(c, y), fa = Acum(c, 1), rj = y < 1 ? (fa - y * A) / (1 - y) : c.b; Yt += m[i] * y; YA += m[i] * y * A; FA += m[i] * fa; W += m[i] * y * MOI[i]; return { y, A, fa, rj, lam: lam(c, y), t: Q * m[i], tp: Q * m[i] * y }; });
    FA += f.sl * f.As; const Ap = Yt > 0 ? YA / Yt : 0, Mp = Yt > 0 ? W / Yt : 0;
    return { cir, Y: Yt * 100, A: Ap, Mp, FA, Q, prod: Q * Yt, wet: Q * Yt / (1 - Mp / 100), rej: Q * (1 - Yt - f.sl), sl: Q * f.sl };
  }
  // ижил өсөлтийн үнслэг: λ* — нийт үнс = A_зорилт
  function optimize(At) { const f = R(), solve = (l) => { const Ys = C.map((c) => yOfLam(c, l)); return plant(Ys); };
    const lo = Math.min(...C.map((c) => c.a)) + 1e-6, hi = Math.max(...C.map((c) => c.b)); if (solve(hi).A <= At) return { l: hi, ...solve(hi), Ys: C.map(() => 1) };
    const l = bisect((x) => solve(x).A - At, lo, hi, 50), r = solve(l); void f; return { l, ...r, Ys: C.map((c) => yOfLam(c, l)) }; }
  function current() { return [Y1(+P.rho), Y2(+P.spl), Y3(+P.coll)]; }
  function recompute() { st = plant(current()); opt = optimize(st.A); dirty = true; }
  function setChart() {
    const cv = P.cv;
    if (cv === "lam") { X.chartCfg({ x: "Хэлхээний гарц Y, %", y: "Өсөлтийн үнслэг λ, %", type: "line", xr: [0, 100], yr: [0, 90], series: CN.map((n, i) => ({ n, c: CC[i] })).concat([{ n: "Одоогийн цэгүүд", c: "#0f172a" }]), lines: [{ y: opt.l, n: `λ* = ${nf(opt.l, 1)} %` }] }); X.plotClear();
      C.forEach((c, i) => { const p = []; for (let y = 0; y <= 1.0001; y += 0.04) p.push([y * 100, lam(c, y)]); X.plotSet(i, p); }); X.plotSet(3, st.cir.map((q) => [q.y * 100, q.lam])); return; }
    if (cv === "ya") { X.chartCfg({ x: "Нийлбэр гарц, %", y: "Нийлбэр үнс, %", type: "line", xr: [0, 100], yr: [0, 45], series: CN.map((n, i) => ({ n, c: CC[i] })).concat([{ n: "Үйлдвэр (одоо)", c: "#e11d48" }, { n: "Оновчтой", c: "#7c3aed" }]), lines: [{ y: +P.Atgt, n: "зорилт" }] }); X.plotClear();
      C.forEach((c, i) => { const p = []; for (let y = 0.02; y <= 1.0001; y += 0.04) p.push([y * 100, Acum(c, y)]); X.plotSet(i, p); }); X.plotSet(3, [[st.Y / (1 - R().sl), st.A]]); X.plotSet(4, [[opt.Y / (1 - R().sl), opt.A]]); return; }
    X.chartCfg({ x: "Хэлхээ", y: "Гарц, %", type: "line", series: [{ n: "Гарц" }], lines: [] }); X.plotClear();
    X.bars([["DMC одоо", +(st.cir[0].y * 100).toFixed(1), CC[0]], ["DMC опт.", +(opt.Ys[0] * 100).toFixed(1), "#93c5fd"], ["Спир. одоо", +(st.cir[1].y * 100).toFixed(1), CC[1]], ["Спир. опт.", +(opt.Ys[1] * 100).toFixed(1), "#fcd34d"], ["Флот. одоо", +(st.cir[2].y * 100).toFixed(1), CC[2]], ["Флот. опт.", +(opt.Ys[2] * 100).toFixed(1), "#86efac"]]);
  }
  function drawHM() {
    const c = hm.scr.ctx, W = hm.scr.W, H = hm.scr.H; c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, H);
    txt(c, "УГААХ ҮЙЛДВЭРИЙН СХЕМ · БАЛАНС", 18, 28, { f: F(26), c: "#fbbf24" }); txt(c, `${R().n} · ${nf(st.Q, 0)} т/ц`, W - 18, 28, { f: F(20, 600), c: "#cbd5e1", a: "right", mw: W * 0.45 });
    const bx = (x, y, w, h, t, s, col, hi) => { c.fillStyle = hi ? "#1e3a8a" : "#111a2e"; rr(c, x, y, w, h, 10); c.fill(); c.strokeStyle = col; c.lineWidth = hi ? 5 : 3; c.stroke(); txt(c, t, x + w / 2, y + 24, { f: F(20), c: "#e2e8f0", a: "center", mw: w - 12 }); s.forEach((l, k) => txt(c, l, x + w / 2, y + 52 + k * 26, { f: F(18, 600), c: "#cbd5e1", a: "center", mw: w - 12 })); };
    const ar = (x0, y0, x1, y1) => { c.strokeStyle = "#64748b"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); c.fillStyle = "#64748b"; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - 14 * Math.cos(a - 0.4), y1 - 14 * Math.sin(a - 0.4)); c.lineTo(x1 - 14 * Math.cos(a + 0.4), y1 - 14 * Math.sin(a + 0.4)); c.fill(); };
    const f = R(), y0 = 70, bw = W * 0.2, bh = 112;
    bx(16, y0 + 90, bw * 0.85, bh, "ROM → бутлах", [`${nf(st.Q, 0)} т/ц`, `үнс ${nf(st.FA, 1)} %`], "#94a3b8");
    st.cir.forEach((q, i) => { const x = 40 + bw * 0.95 + i * (bw * 1.02), y = y0 + 10 + (i % 2) * 150; ar(16 + bw * 0.85, y0 + 146, x, y + bh / 2);
      bx(x, y, bw * 0.92, bh + 24, CN[i].split(" (")[0], [`${nf(q.t, 0)} → ${nf(q.tp, 0)} т/ц (${nf(q.y * 100, 0)} %)`, `конц. ${nf(q.A, 1)} %, λ ${nf(q.lam, 1)} %`, `хаяг. ${nf(q.rj, 1)} %`], CC[i], sel.i === i); });
    const xr = 40 + bw * 0.95 + 3 * bw * 1.02; bx(xr, y0 + 30, W - xr - 16, bh + 26, "Бүтээгдэхүүн", [`${nf(st.prod, 0)} т/ц хуурай`, `үнс ${nf(st.A, 2)} %`, `чийг ${nf(st.Mp, 1)} %`], st.A <= +P.Atgt ? "#4ade80" : "#f87171");
    bx(xr, y0 + 190, W - xr - 16, bh, "Хаягдал + шлам", [`${nf(st.rej, 0)} + ${nf(st.sl, 0)} т/ц`, `шлам ${nf(f.As, 0)} % үнс`], "#a8a29e");
    txt(c, `Оновчтой (λ* = ${nf(opt.l, 1)} %): гарц ${nf(opt.Y, 2)} % ↔ одоо ${nf(st.Y, 2)} % (ижил ${nf(st.A, 2)} % үнсэнд)`, 18, H - 26, { f: F(20), c: "#a5b4fc", mw: W - 36 });
    hm.scr.mesh.material.map.needsUpdate = true;
  }
  function balRows() {
    st.cir.forEach((q, i) => X.row([CN[i], nf(q.t, 1), nf(q.fa, 2), `${nf(q.tp, 1)} т/ц · ${nf(q.A, 2)} %`, `${nf(q.t - q.tp, 1)} т/ц · ${nf(q.rj, 2)} %`, `Y ${nf(q.y * 100, 1)} %, λ ${nf(q.lam, 1)} %`]));
    X.row(["Шлам (−45 мкм) → өтгөрүүлэгч", nf(st.sl, 1), nf(R().As, 1), "—", `${nf(st.sl, 1)} т/ц`, "шууд хаягдал"]);
    X.row(["Үйлдвэр бүхэлдээ", nf(st.Q, 1), nf(st.FA, 2), `${nf(st.prod, 1)} т/ц · ${nf(st.A, 2)} %`, `${nf(st.rej + st.sl, 1)} т/ц`, `Y ${nf(st.Y, 2)} %, чийг ${nf(st.Mp, 1)} % → ${nf(st.wet, 0)} т/ц`]); X.step(1); dirty = true;
  }
  function sample() {
    const r = rng(seed ^ (++samp) * 2654435761), e = () => 0.3 * r.g();
    st.cir.forEach((q, i) => { const fa = q.fa + e(), ca = q.A + e(), ta = q.rj + e(), Yc = (fa - ta) / (ca - ta) * 100, sY = Math.sqrt(((ta - ca) ** 2 * 0.09 + (fa - ta) ** 2 * 0.09 + (ca - fa) ** 2 * 0.09)) / Math.abs(ca - ta) ** 2 * 100;
      X.row([`Дээж: ${CN[i].split(" (")[0]}`, `f ${nf(fa, 2)} %`, `c ${nf(ca, 2)} %`, `t ${nf(ta, 2)} %`, `Y = (f − t)/(c − t) = ${nf(Yc, 1)} ± ${nf(sY, 1)} %`, `жинхэнэ ${nf(q.y * 100, 1)} %`]); });
    X.step(2);
  }
  function applyOpt() {
    const At = +P.Atgt, o = optimize(At), gain = o.Y - plant(current()).Y;
    X.setParam("rho", +rho1(o.Ys[0]).toFixed(2)); X.setParam("spl", Math.round(spl2(o.Ys[1]))); X.setParam("coll", +clamp(col3(o.Ys[2]), 0.1, 2.5).toFixed(2));
    const st0 = st; recompute();
    X.row(["Оновчлол (λ тэнцүүлэх)", `λ* ${nf(o.l, 2)} %`, `ρ50 ${nf(+P.rho, 2)}`, `спир. ${P.spl} %`, `керосин ${P.coll} кг/т`, `Y ${nf(st.Y, 2)} %, A ${nf(st.A, 2)} %`]);
    const sc = Math.round(clamp(40 + (Math.abs(st.A - At) < 0.3 ? 30 : 10) + Math.min(20, samp * 7) + 10, 0, 100));
    X.result(`<b>Ижил өсөлтийн үнслэгийн зарчим:</b> зорилтот ${nf(At, 1)} % үнсэнд нийт гарц хамгийн их байх нөхцөл — бүх хэлхээний сүүлийн нэмэгдэл бүтээгдэхүүний үнс тэнцүү, λ<sub>1</sub> = λ<sub>2</sub> = λ<sub>3</sub> = <b>${nf(o.l, 1)} %</b>. ` +
      `Оновчтой: DMC ρ<sub>50</sub> ≈ ${nf(rho1(o.Ys[0]), 2)} (Y ${nf(o.Ys[0] * 100, 1)} %), спираль ${nf(o.Ys[1] * 100, 1)} %, флотац ${nf(o.Ys[2] * 100, 1)} % → нийт гарц <b>${nf(o.Y, 2)} %</b> (өмнөх тохиргооноос ${gain >= 0 ? "+" : ""}${nf(gain, 2)} пункт; өмнөх үнс ${nf(st0.A, 2)} %). ` +
      `${nf(st.Q, 0)} т/ц-д жилд 6000 ц ажиллахад ≈ ${nf(Math.abs(gain) / 100 * st.Q * 6000 / 1000, 0)} мянган т ${gain >= 0 ? "нэмэлт" : "дутуу"} бүтээгдэхүүн. <b>Оноо ${sc}/100</b>`);
    X.step(3); X.step(4); setChart();
  }
  function stepLumps(dt) {
    cRom.run(run ? 1.1 : 0); cProd.run(run ? 1.1 : 0); cRej.run(run ? 1.0 : 0); cRom.tick(dt); cProd.tick(dt); cRej.tick(dt);
    if (run && (acc += dt * (low ? 9 : 18)) >= 1) { acc = 0; for (let i = 0; i < NL; i++) if (!B.on[i]) { B.on[i] = 1; B.k[i] = 0; B.u[i] = 0; B.s[i] = 0.05 + (i % 5) * 0.012; B.z[i] = 0; path[i] = 0; B.col(i, "#1f2023"); break; } }
    for (let i = 0; i < NL; i++) { if (!B.on[i]) continue;
      if (B.k[i] === 0) { if (run) B.u[i] += dt * 1.1; const p = cRom.at(B.u[i]); B.x[i] = p.x; B.y[i] = p.y + B.s[i]; B.z[i] = p.z; if (B.u[i] >= cRom.len) { B.k[i] = 1; B.u[i] = 0; const pr = st.Y / 100; path[i] = ((i * 7919 + seed) % 1000) / 1000 < pr ? 1 : 2; B.col(i, path[i] === 1 ? "#0f1012" : "#6b625a"); } }
      else if (B.k[i] === 1) { if (run) B.u[i] += dt * 0.6; const t = clamp(B.u[i], 0, 1), cv = path[i] === 1 ? cProd : cRej, q = cv.at(0.1, _v); B.x[i] = lerp(-5.2, q.x, t); B.y[i] = lerp(2.6, q.y, t) + Math.sin(t * Math.PI) * 0.6 + B.s[i]; B.z[i] = lerp(-0.9, q.z, t); if (t >= 1) { B.k[i] = 2; B.u[i] = 0.1; } }
      else { if (run) B.u[i] += dt * 1.1; const cv = path[i] === 1 ? cProd : cRej, p = cv.at(B.u[i]); B.x[i] = p.x; B.y[i] = p.y + B.s[i]; B.z[i] = p.z; if (B.u[i] >= cv.len) { B.off(i); continue; } }
      B.show(i); }
    B.flush();
  }
  const I = {
    title: "Нүүрс угаах үйлдвэр: процессын схем, бүтээгдэхүүний баланс ба ижил өсөлтийн үнслэгээр нийт гарцыг оновчлох",
    goal: "Угаах үйлдвэрийн <b>бүтэн схемийг</b> (ROM → бутлах → шлам ялгах шигшүүр → DMC → спираль → флотац → усгүйжүүлэлт) ажиллуулж <b>материалын балансыг</b> (т/ц, үнс, чийг) гаргах; процессын дээжээс <b>2 бүтээгдэхүүний томьёогоор</b> хэлхээ бүрийн гарцыг тулгах; хэлхээ бүрийн <b>өсөлтийн үнслэг λ(Y)</b>-ийг харьцуулж, зорилтот үнсэнд нийт гарцыг хамгийн их болгох <b>«ижил өсөлтийн үнслэг»</b>-ийн зарчмаар DMC-ийн тусгаарлах нягт, спиралийн хуваагч, флотацийн тунг оновчлох.",
    kit: ["ROM бункер, эргэдэг бутлуур, нойтон шлам ялгах шигшүүр", "DMC хэлхээ (шүүрүүлэх-угаах шигшүүртэй)", "Спиралийн банк (−1.4+0.25 мм)", "Флотацийн камерууд (−0.25 мм)", "Чичиргээт ба шнек центрифуг, вакуум шүүлтүүр", "Өтгөрүүлэгч, туузны жин, автомат дээж авагч, үнс шинжилгээ (ISO 1171)"],
    theory: "<p><b>Хэлхээ бүрийн гарц–үнслэг:</b> хэлхээний тэжээлийг цэвэрээс нь эрэмбэлсэн үед нэмэгдэл хэсгийн үнс λ(y) = a + (b − a)·y<sup>p</sup>, нийлбэр үнс A(Y) = a + (b − a)·Y<sup>p</sup>/(p + 1). λ — <b>өсөлтийн (marginal) үнслэг</b>: гарцыг бага зэрэг нэмэхэд орж ирэх материалын үнс.</p>" +
      "<p><b>Ижил өсөлтийн үнслэгийн зарчим</b> (Мохнс, Дэлл): нийт үнс A = Σm<sub>i</sub>Y<sub>i</sub>A<sub>i</sub> / Σm<sub>i</sub>Y<sub>i</sub> ≤ A<sub>з</sub> нөхцөлд нийт гарц ΣmY хамгийн их байх нь Лагранжийн нөхцөлөөр бүх хэлхээнд λ<sub>i</sub>(Y<sub>i</sub>) = λ* болно. Нэг хэлхээнд λ өндөр бол түүнийг чангалж (гарцыг бууруулж), λ бага хэлхээг сулруулж ижил үнсэнд илүү гарц авна. λ*-ийг хоёртын хуваалтаар олно.</p>" +
      "<p><b>2 бүтээгдэхүүний томьёо:</b> Y = (f − t)/(c − t)·100 (f, c, t — тэжээл, концентрат, хаягдлын үнс); c ≈ t үед алдаа өснө. Бүтээгдэхүүний чийг = Σ(тп<sub>i</sub>·M<sub>i</sub>)/Σтп<sub>i</sub> (центрифуг 6–7 %, спиралийн бүтээгдэхүүн 10–12 %, шүүлтүүрийн бялуу 20–24 %). Хэлхээний муруй ба хувиуд — сургалтын утга.</p>",
    safety: "Үйлдвэрийн хэсэгт хамгаалах малгай, тод хантааз, чихэвч, хамгаалах гутал; туузан дамжуургын олс таслуур (pull-cord) ба хамгаалалтыг шалгана; дээж авахдаа автомат дээж авагчийн бүсэд LOTO; өтгөрүүлэгчийн гүүрэн дээр хашлагатай явна; нүүрсний тоос — тэсрэлтийн аюулгүй цахилгаан тоног төхөөрөмж.",
    steps: ["ROM-ийн төрөл, ачаалал, зорилтот үнсийг сонгоно", "Үйлдвэрийг ажиллуулж материалын балансыг гаргана", "Хэлхээ бүрээс дээж авч 2 бүтээгдэхүүний томьёогоор гарцыг тулгана", "λ(Y) муруйг харьцуулж ижил өсөлтийн үнслэгээр оновчилно", "Гарцын өсөлт, жилийн нэмэлт бүтээгдэхүүнийг дүгнэнэ"],
    params: [
      { k: "feed", n: "ROM нүүрс", opts: Object.keys(ROM).map((k) => [k, ROM[k].n]), v: "tt" },
      { k: "Q", n: "ROM ачаалал", u: "т/ц", min: 200, max: 1200, step: 50, v: 600 },
      { k: "Atgt", n: "Бүтээгдэхүүний зорилтот үнс", u: "%", min: 6, max: 20, step: 0.5, v: 10.5 },
      { k: "rho", n: "DMC тусгаарлах нягт ρ50", u: "т/м³", min: 1.35, max: 1.95, step: 0.01, v: 1.55 },
      { k: "spl", n: "Спиралийн хуваагчийн байрлал", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "coll", n: "Флотацийн керосин", u: "кг/т", min: 0.1, max: 2.5, step: 0.05, v: 0.8 },
      { k: "cv", n: "График", opts: [["lam", "Өсөлтийн үнслэг λ(Y)"], ["ya", "Гарц–үнслэг"], ["cmp", "Гарц: одоо ба оновчтой"]], v: "lam" },
    ],
    actions: [{ k: "run", n: "Үйлдвэр ажиллуулах / зогсоох", icon: "play", pri: true }, { k: "bal", n: "Материалын баланс", icon: "board" }, { k: "smp", n: "Процессын дээж (2 бүтээгдэхүүн)", icon: "search" }, { k: "opt", n: "Ижил өсөлтийн үнслэгээр оновчлох", icon: "zap" }, { k: "new", n: "Шинэ ROM (seed)", icon: "shuffle" }],
    chart: { x: "Y, %", y: "λ, %", type: "line", series: [{ n: "λ" }] },
    cols: ["Хэлхээ / урсгал", "Тэжээл, т/ц", "Тэжээлийн үнс, %", "Бүтээгдэхүүн", "Хаягдал", "Гарц / дүгнэлт"],
    view: { pos: [0.2, 9.0, 13.8], target: [0, 1.4, -0.6] },
    reset() { seed = newSeed(); run = false; samp = 0; sel.i = 0; for (let i = 0; i < NL; i++) B.off(i); B.flush(); X.setParam("Atgt", R().tg); curves(); recompute(); setChart(); X.result(null); X.act("run", { n: "Үйлдвэр ажиллуулах", on: false }); },
    onParam(k) { if (k === "feed") { X.setParam("Atgt", R().tg); curves(); } recompute(); setChart(); },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Үйлдвэр зогсоох" : "Үйлдвэр ажиллуулах", on: run }); X.step(0); }
      else if (k === "bal") balRows();
      else if (k === "smp") sample();
      else if (k === "opt") applyOpt();
      else if (k === "new") { seed = newSeed(); curves(); recompute(); setChart(); X.result(null); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); brk.rotation.x += dt * (run ? 2 : 0); cen.rotation.y += dt * (run ? 8 : 0); fil.rotation.x += dt * (run ? 0.6 : 0); scr.position.y = 2.6 + (run ? Math.sin(t * 40) * 0.01 : 0);
      units.forEach((u, i) => { const on = [0, 0, 1, 2][i] === sel.i || (i === 0 && sel.i === 0); u.scale.setScalar(on && Math.sin(t * 4) > 0.6 ? 1.03 : 1); });
      stepLumps(dt); if (dirty && gHM(dt)) { dirty = false; drawHM(); }
    },
    read() { const r = [["Нийт гарц / үнс", `${nf(st.Y, 2)} / ${nf(st.A, 2)}`, "%"], ["Бүтээгдэхүүн (хуурай / чийгтэй)", `${nf(st.prod, 0)} / ${nf(st.wet, 0)}`, "т/ц"], ["Бүтээгдэхүүний чийг", nf(st.Mp, 1), "%"], ["Тэжээлийн үнс", nf(st.FA, 1), "%"]];
      st.cir.forEach((q, i) => r.push([CN[i].split(" (")[0] + ": Y / A / λ", `${nf(q.y * 100, 1)} / ${nf(q.A, 1)} / ${nf(q.lam, 1)}`, "%"])); r.push(["Оновчтой λ* / гарц", `${nf(opt.l, 1)} / ${nf(opt.Y, 2)}`, "%"]); return r; },
    busy: () => run,
    snap: () => ({ seed, run, samp, sel: sel.i }),
    load(s) { if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; curves(); } run = !!s.run; samp = num(s.samp, 0, 1e4, 0) | 0; sel.i = num(s.sel, 0, 2, 0) | 0; recompute(); setChart(); X.act("run", { n: run ? "Үйлдвэр зогсоох" : "Үйлдвэр ажиллуулах", on: run }); },
    dispose() {},
  };
  return I;
};

/* ======================= qual — чанарын гэрчилгээ: суурь хувиргалт, QNet, Эшка, CSN, Рога, Грей–Кинг, AFT ======================= */
M.qual = (X) => {
  const P = X.p;
  // ad суурь, %; Q_gr,ad МЖ/кг (бомбон калориметрийн гэрчилгээнээс); үнсний найрлага, % — сургалтын утга
  const CS = {
    tt: { n: "Таван толгой — угаасан коксжих", Mt: 8, M: 1.0, A: 10.2, V: 24.5, C: 77.5, H: 4.6, N: 1.2, S: 0.62, Q: 31.6, csn: 7.5, G: 78, gk: "G5", ash: { SiO2: 55, Al2O3: 30, TiO2: 1.3, Fe2O3: 5, CaO: 3, MgO: 1, Na2O: 0.5, K2O: 1.2 } },
    ns: { n: "Нарийн сухайт — тослог", Mt: 9, M: 1.6, A: 11.5, V: 29.5, C: 72.5, H: 4.9, N: 1.1, S: 0.7, Q: 30.4, csn: 6, G: 65, gk: "G2", ash: { SiO2: 50, Al2O3: 28, TiO2: 1.2, Fe2O3: 8, CaO: 5, MgO: 1.5, Na2O: 0.8, K2O: 1.0 } },
    nl: { n: "Налайх — битум", Mt: 12, M: 4.0, A: 14, V: 32, C: 64, H: 4.4, N: 1.0, S: 0.8, Q: 26.2, csn: 2, G: 20, gk: "C", ash: { SiO2: 48, Al2O3: 24, TiO2: 1.0, Fe2O3: 10, CaO: 8, MgO: 2, Na2O: 1.0, K2O: 1.2 } },
    bn: { n: "Багануур — хүрэн нүүрс", Mt: 33, M: 12, A: 10.5, V: 38, C: 55, H: 3.7, N: 0.8, S: 0.45, Q: 21.2, csn: 0, G: 0, gk: "A", ash: { SiO2: 38, Al2O3: 14, TiO2: 0.7, Fe2O3: 9, CaO: 24, MgO: 4, Na2O: 1.5, K2O: 0.6 } },
    sh: { n: "Шивээ-Овоо — хүрэн нүүрс", Mt: 40, M: 14, A: 13, V: 36, C: 51, H: 3.5, N: 0.7, S: 0.9, Q: 19.6, csn: 0, G: 0, gk: "A", ash: { SiO2: 32, Al2O3: 12, TiO2: 0.6, Fe2O3: 12, CaO: 28, MgO: 4, Na2O: 2.0, K2O: 0.5 } },
  };
  const BN = { ar: "ар — хүлээн авсан", ad: "ad — агаарын хуурай", d: "d — хуурай", daf: "daf — хуурай үнсгүй" };
  /* ---- 3D ---- */
  slab(X, 15.6, 6.8, 0, 0, { c: "#b8bec6" });
  const mf = new T.Group(); X.add(mf, -5.6, 0.08, -1.7); mf.add(X.rbox(2.2, 2.0, 1.8, 0.1, "#d4d8de", { r: 0.5 }));
  const mfG = own(X, "#3b0d0d", { e: "#ff5a1f", ei: 0 }), mfw = new T.Mesh(new T.BoxGeometry(1.2, 0.8, 0.04), mfG); mfw.position.set(0, 1.0, 0.91); mf.add(mfw); X.tag(mf, "Муфель зуух 800 °C — Эшкагийн хүхэр (ISO 334)");
  const bk = X.vessel("beaker", { r: 0.32, h: 0.8, color: "#f8fafc", level: 0.6, op: 0.5 }); X.add(bk.g, -3.7, 0.08, -0.6); X.tag(bk.g, "BaCl₂-оор BaSO₄ тунадасжуулах");
  const ppt = X.cyl(0.25, 0.28, 0.04, own(X, "#ffffff", { r: 0.8 })); ppt.position.y = 0.06; ppt.scale.y = 0.01; bk.g.add(ppt);
  const aft = new T.Group(); X.add(aft, -1.6, 0.08, -1.8); const tube = X.cyl(0.55, 0.55, 2.4, "#e5e7eb", { m: 0.2, r: 0.5 }); tube.rotation.z = Math.PI / 2; tube.position.set(0, 1.2, 0); aft.add(tube);
  aft.add(X.box(2.6, 0.62, 1.2, "#9ca3af", { m: 0.3 })); const aftG = own(X, "#3b0d0d", { e: "#ffb020", ei: 0 }), aftW = new T.Mesh(new T.CircleGeometry(0.22, 24), aftG); aftW.position.set(1.21, 1.2, 0); aftW.rotation.y = Math.PI / 2; aft.add(aftW);
  const cam = X.box(0.4, 0.3, 0.3, "#111827"); cam.position.set(1.6, 1.2, 0); aft.add(cam); X.tag(aft, "Үнсний хайлах температурын нагалах микроскоп (ISO 540, CO/CO₂ 60:40)");
  const brn = X.burner(); X.add(brn.g, 1.4, 0.08, 0.4); X.tag(brn.g, "CSN шатаагч — 800 °C (ISO 501)");
  const tri = X.cyl(0.32, 0.32, 0.03, "#94a3b8", { m: 0.7, open: true }); X.add(tri, 1.4, 2.55, 0.4);
  const crc = X.lathe([[0.01, 0], [0.16, 0], [0.24, 0.3], [0.26, 0.32]], own(X, "#f5f5f4", { r: 0.3, side: true })); X.add(crc, 1.4, 2.56, 0.4); X.tag(crc, "Цахиурын тигель + таг (CSN)");
  const btn = X.lathe([[0.01, 0], [0.18, 0], [0.2, 0.25], [0.12, 0.7], [0.01, 0.75]], own(X, "#26282c", { r: 0.25, m: 0.5 }), { seg: 24 }); btn.position.y = 0.04; btn.scale.set(1, 0.05, 1); crc.add(btn);
  const drum = X.cyl(0.55, 0.55, 0.5, "#475569", { m: 0.6 }); drum.rotation.x = Math.PI / 2; X.add(drum, 3.6, 1.0, -1.4); X.tag(drum, "Рогагийн бөмбөр (50 эрг/мин, 3 × 5 мин) — ISO 335");
  X.add(X.box(1.4, 0.45, 0.8, "#334155"), 3.6, 0.08, -1.4); const dmk = X.box(0.9, 0.05, 0.08, "#facc15"); dmk.position.set(0, 0, 0.26); drum.add(dmk);
  const bal = X.device({ w: 1.5, h: 0.55, d: 1.4, screen: { w: 1.1, h: 0.3, y: 0.33, px: 420, fg: "#a7f3d0" } }); X.add(bal.g, -3.6, 0.08, 1.4); X.tag(bal.g, "Аналитик жин 0.1 мг");
  const hm = board(X, 4.4, 2.7, 1.0, { at: [5.4, 0.08, -2.4], px: 1024, ry: -0.2 });
  const ov = X.overlay({ title: "Нагалах микроскоп: үнсний цилиндр", w: 270, h: 210 }); ov.show(false);
  X.label("Эшка (S)", [-5.6, 2.5, -1.7]); X.label("AFT (ISO 540)", [-1.6, 2.3, -1.8]); X.label("CSN", [1.4, 3.4, 0.4]); X.label("Рога", [3.6, 2.0, -1.4]); X.label("Шинжилгээний гэрчилгээ", [5.4, 4.0, -2.4]);
  /* ---- загвар ---- */
  let seed = 1, job = null, res = {}, fT = 20, dirty = true, shown = -1; const gHM = gate(6), gF = gate(8), gB = gate(4);
  const S = () => CS[P.smp] || CS.tt;
  const conv = (v, b, s, Mt) => b === "ad" ? v : b === "d" ? v * 100 / (100 - s.M) : b === "ar" ? v * (100 - Mt) / (100 - s.M) : v * 100 / (100 - s.M - s.A);
  function qnet(s, Mt) { const d = (v) => v * 100 / (100 - s.M), O = 100 - s.M - s.A - s.C - s.H - s.N - s.S, Qd = d(s.Q) * 1000; const q = (Qd - 212.2 * d(s.H) - 0.8 * (d(O) + d(s.N))) * (1 - 0.01 * Mt) - 24.43 * Mt; return { O, Qd: Qd / 1000, Qar_gr: conv(s.Q, "ar", s, Mt), Qnet: q / 1000 }; }
  function ashIdx(s) { const a = s.ash, B = a.Fe2O3 + a.CaO + a.MgO + a.Na2O + a.K2O, Ac = a.SiO2 + a.Al2O3 + a.TiO2, BA = B / Ac, Sd = s.S * 100 / (100 - s.M);
    const ox = P.atm === "ox", HT = clamp(1170 + 520 * Math.pow(BA - 0.85, 2) + 4 * (a.Al2O3 - 20) + (ox ? 40 : 0), 1080, 1600);
    return { BA, Rs: BA * Sd, Rf: BA * a.Na2O, DT: HT - 55 - 4 * a.Fe2O3 * (ox ? 0.4 : 1), ST: HT - 22, HT, FT: HT + 35 + 3 * a.SiO2 / a.Al2O3 }; }
  // нагалах микроскопын дүрс: h/w (цилиндр 3×3 мм → бөмбөрцөг → хагас бөмбөрцөг → урсах)
  function shapeAt(T_, ai) { if (T_ < ai.DT) return { h: 1, w: 1, r: 0 }; if (T_ < ai.ST) { const f = (T_ - ai.DT) / (ai.ST - ai.DT); return { h: lerp(1, 0.92, f), w: lerp(1, 0.92, f), r: f }; }
    if (T_ < ai.HT) { const f = (T_ - ai.ST) / (ai.HT - ai.ST); return { h: lerp(0.92, 0.55, f), w: lerp(0.92, 1.1, f), r: 1 + f }; } if (T_ < ai.FT) { const f = (T_ - ai.HT) / (ai.FT - ai.HT); return { h: lerp(0.55, 0.18, f), w: lerp(1.1, 1.8, f), r: 2 + f }; } return { h: 0.15, w: 1.9, r: 3 }; }
  function drawOv(T_, ai) {
    const c = ov.ctx, W = ov.W, H = ov.H, sh = shapeAt(T_, ai), base = H * 0.78, bw = 70 * sh.w, bh = 70 * sh.h; c.fillStyle = T_ > 1000 ? "#fde68a" : "#f8fafc"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#1f2937"; c.fillRect(0, base, W, 6); c.fillStyle = "#334155"; c.beginPath();
    if (sh.r < 1) { const rr_ = sh.r * 18; c.moveTo(W / 2 - bw / 2, base); c.lineTo(W / 2 - bw / 2, base - bh + rr_); c.quadraticCurveTo(W / 2 - bw / 2, base - bh, W / 2 - bw / 2 + rr_, base - bh); c.lineTo(W / 2 + bw / 2 - rr_, base - bh); c.quadraticCurveTo(W / 2 + bw / 2, base - bh, W / 2 + bw / 2, base - bh + rr_); c.lineTo(W / 2 + bw / 2, base); }
    else c.ellipse(W / 2, base, bw / 2, bh, 0, Math.PI, TAU); c.fill();
    txt(c, `${Math.round(T_)} °C · h/w ${nf(sh.h / sh.w, 2)}`, 10, 20, { f: F(17), c: "#0f172a" });
    const ev = T_ >= ai.FT ? "FT — урсах" : T_ >= ai.HT ? "HT — хагас бөмбөрцөг" : T_ >= ai.ST ? "ST — бөмбөрцөг" : T_ >= ai.DT ? "DT — гажилт эхлэв" : ""; if (ev) txt(c, ev, 10, H - 18, { f: F(17), c: "#b91c1c" });
  }
  function drawHM() {
    const c = hm.scr.ctx, W = hm.scr.W, H = hm.scr.H, s = S(), Mt = +P.Mt, b = P.basis, q = qnet(s, Mt), cv = (v) => nf(conv(v, b, s, Mt), 2); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#1e3a8a"; c.fillRect(0, 0, W, 56); txt(c, "ШИНЖИЛГЭЭНИЙ ГЭРЧИЛГЭЭ (CoA)", 18, 28, { f: F(26), c: "#ffffff" }); txt(c, BN[b], W - 18, 28, { f: F(20, 600), c: "#bfdbfe", a: "right" });
    txt(c, s.n, 18, 80, { f: F(20), c: "#0f172a", mw: W - 36 });
    const rows = [["Нийт чийг M_t (ar)", nf(Mt, 1) + " %"], ["Чийг M_ad", nf(s.M, 2) + " %"], ["Үнс A", cv(s.A) + " %"], ["Дэгдэмхий V", cv(s.V) + " %"], ["Тогтмол C (FC)", cv(100 - s.M - s.A - s.V) + " %"], ["Нийт хүхэр S_t", res.S ? cv(res.S) + " %" : "—"],
      ["Q_gr (" + b + ")", nf(conv(s.Q, b, s, Mt), 2) + " МЖ/кг"], ["Q_net,ar", res.Q ? `${nf(q.Qnet, 2)} МЖ/кг = ${nf(q.Qnet * 238.85, 0)} ккал/кг` : "—"], ["CSN (ISO 501)", res.csn != null ? nf(res.csn, 1) : "—"], ["Рогагийн индекс RI", res.ri != null ? nf(res.ri, 0) : "—"],
      ["Грей–Кинг", res.ri != null ? s.gk : "—"], ["AFT DT/HT/FT, °C", res.aft ? `${Math.round(res.aft.DT)} / ${Math.round(res.aft.HT)} / ${Math.round(res.aft.FT)}` : "—"]];
    rows.forEach((r, i) => { const x = i < 6 ? 18 : W / 2 + 10, y = 120 + (i % 6) * 44; txt(c, r[0], x, y, { f: F(20, 600), c: "#475569", mw: W * 0.24 }); txt(c, r[1], x + W / 2 - 34, y, { f: F(20), c: "#0f172a", a: "right", mw: W * 0.22 }); });
    if (res.grade) { c.fillStyle = res.grade[1]; rr(c, 18, H - 70, W - 36, 52, 10); c.fill(); txt(c, res.grade[0], W / 2, H - 44, { f: F(22), c: "#ffffff", a: "center", mw: W - 60 }); }
    hm.scr.mesh.material.map.needsUpdate = true;
  }
  function grade() { const s = S(), q = qnet(s, +P.Mt), Ad = conv(s.A, "d", s, 0), Sd = res.S ? conv(res.S, "d", s, 0) : conv(s.S, "d", s, 0), Vdaf = conv(s.V, "daf", s, 0);
    if (res.csn != null && res.csn >= 7 && Ad <= 10.5 && Sd <= 0.8) return ["Хатуу коксжих нүүрс (HCC) — шаардлага хангав", "#15803d"];
    if (res.csn != null && res.csn >= 3.5 && Vdaf < 40) return ["Хагас хатуу / тослог коксжих (SHCC/SSCC)", "#b45309"];
    return [`Эрчим хүчний нүүрс — Q_net,ar ${nf(q.Qnet * 238.85, 0)} ккал/кг`, "#1d4ed8"]; }
  function setChart() {
    const cv = P.cv, s = S(), ai = ashIdx(s);
    if (cv === "aft") { X.chartCfg({ x: "Температур, °C", y: "Өндөр/өргөн h/w", type: "line", xr: [1000, 1600], yr: [0, 1.1], series: [{ n: "Дүрсний харьцаа", c: "#b91c1c" }], lines: res.aft ? [{ x: ai.DT, n: "DT" }, { x: ai.HT, n: "HT" }, { x: ai.FT, n: "FT" }] : [] }); X.plotClear();
      if (res.aft) { const p = []; for (let t = 1000; t <= 1600; t += 10) { const sh = shapeAt(t, ai); p.push([t, sh.h / sh.w]); } X.plotSet(0, p); } return; }
    if (cv === "q") { X.chartCfg({ x: "Нийт чийг M_t, %", y: "Q_net,ar, МЖ/кг", type: "line", xr: [0, 50], yr: null, series: [{ n: "Q_net,ar (ISO 1928)", c: "#2563eb" }, { n: "Q_gr,ar", c: "#94a3b8" }, { n: "Дээж", c: "#e11d48" }], lines: [] }); X.plotClear();
      const a = [], g = []; for (let m = Math.ceil(s.M); m <= 50; m += 1) { const q = qnet(s, m); a.push([m, q.Qnet]); g.push([m, q.Qar_gr]); } X.plotSet(0, a); X.plotSet(1, g); X.plotSet(2, [[+P.Mt, qnet(s, +P.Mt).Qnet]]); return; }
    X.chartCfg({ x: "Үзүүлэлт × суурь", y: "%", type: "line", series: [{ n: "%" }], lines: [] }); X.plotClear(); const Mt = +P.Mt;
    X.bars([["A ar", +conv(s.A, "ar", s, Mt).toFixed(2), "#a8a29e"], ["A ad", +s.A.toFixed(2), "#78716c"], ["A d", +conv(s.A, "d", s, Mt).toFixed(2), "#57534e"], ["V ar", +conv(s.V, "ar", s, Mt).toFixed(2), "#fdba74"], ["V ad", s.V, "#f97316"], ["V d", +conv(s.V, "d", s, Mt).toFixed(2), "#ea580c"], ["V daf", +conv(s.V, "daf", s, Mt).toFixed(2), "#9a3412"]]);
  }
  const JD = { esh: 3.2, csn: 2.8, aft: 6.5, roga: 3.6 };
  function finish(k, quiet) {
    const row = quiet ? () => {} : (c) => row(c), step = quiet ? () => {} : (n) => step(n);
    const s = S(), r = rng(seed ^ ({ esh: 11, csn: 22, aft: 33, roga: 44 }[k]) * 7919);
    if (k === "esh") { const m1 = [1.0 + 0.02 * r.g(), 1.0 + 0.02 * r.g()], blank = 0.0012, out = m1.map((m) => { const mb = s.S * m / 13.74 + blank + 0.0002 * r.g(); return { m, mb, S: 13.74 * (mb - blank) / m }; }); res.S = (out[0].S + out[1].S) / 2; ppt.scale.y = 1;
      out.forEach((o, i) => row([`Эшка S_t,ad — ${i + 1}-р`, nf(o.m, 4) + " г", nf(o.mb, 4) + " г BaSO₄", `хоосон ${blank.toFixed(4)} г`, nf(o.S, 3) + " %", "S = 13.74(m₂ − m₃)/m₁"])); row(["Эшка — дундаж", "—", "—", `Δ ${nf(Math.abs(out[0].S - out[1].S), 3)}`, nf(res.S, 3) + " %", Math.abs(out[0].S - out[1].S) <= 0.05 ? "давталт ≤ 0.05 ✓" : "давтах ✗"]); step(1); }
    else if (k === "csn") { const v = [0, 1, 2].map(() => clamp(Math.round((s.csn + 0.35 * r.g()) * 2) / 2, 0, 9)); res.csn = Math.round(v.reduce((a, b) => a + b, 0) / 3 * 2) / 2;
      btn.scale.set(1 + res.csn * 0.03, res.csn < 1 ? 0.05 : 0.12 + res.csn * 0.09, 1 + res.csn * 0.03); row(["CSN (ISO 501)", "1.00 г, 820 °C", `товчнууд ${v.join(", ")}`, "жишиг профиль 1–9", nf(res.csn, 1), res.csn >= 1 ? "бөөгнөрнө" : "бөөгнөрөхгүй"]); step(2); }
    else if (k === "aft") { res.aft = ashIdx(s); const a = res.aft; row([`AFT (${P.atm === "ox" ? "исэлдүүлэх" : "ангижруулах"})`, `DT ${Math.round(a.DT)} °C`, `ST ${Math.round(a.ST)} °C`, `HT ${Math.round(a.HT)} °C`, `FT ${Math.round(a.FT)} °C`, `B/A ${nf(a.BA, 2)}`]); step(3); }
    else if (k === "roga") { const Q = 6 * (1 + 0.01 * r.g()), keep = clamp(s.G / 100 * 0.95 + 0.05, 0.05, 0.98), a = Q * (0.35 + 0.6 * keep), b = a * (0.55 + 0.42 * keep), c2 = b * (0.6 + 0.38 * keep); res.ri = clamp((a / 2 + b + c2) / (3 * Q) * 100, 0, 100);
      row(["Рогагийн индекс (ISO 335)", `Q ${nf(Q, 2)} г`, `a ${nf(a, 2)} г`, `b ${nf(b, 2)} г`, `c ${nf(c2, 2)} г`, `RI = (a/2 + b + c)/(3Q)·100 = ${nf(res.ri, 0)}; Грей–Кинг ${s.gk}`]); step(2); }
    setChart(); dirty = true;
  }
  function calc() {
    const s = S(), Mt = +P.Mt, q = qnet(s, Mt), ai = ashIdx(s); res.Q = true;
    for (const [nm, v] of [["Үнс A", s.A], ["Дэгдэмхий V", s.V], ["Нүүрстөрөгч C", s.C], ["Хүхэр S_t", res.S || s.S]]) X.row([nm, nf(conv(v, "ar", s, Mt), 2), nf(v, 2), nf(conv(v, "d", s, Mt), 2), nf(conv(v, "daf", s, Mt), 2), "ar / ad / d / daf (ISO 1170)"]);
    X.row(["Илчлэг (ISO 1928)", `Q_gr,ad ${nf(s.Q, 2)}`, `Q_gr,d ${nf(q.Qd, 2)}`, `Q_gr,ar ${nf(q.Qar_gr, 2)}`, `Q_net,ar ${nf(q.Qnet, 2)} МЖ/кг`, `${nf(q.Qnet * 238.85, 0)} ккал/кг (O = ${nf(q.O, 2)} % зөрүүгээр)`]);
    res.grade = grade(); const missing = ["S", "csn", "aft", "ri"].filter((k) => res[k] == null);
    const sc = Math.round(30 + (res.S != null ? 15 : 0) + (res.csn != null ? 15 : 0) + (res.aft ? 15 : 0) + (res.ri != null ? 10 : 0) + 15);
    X.result(`<b>${res.grade[0]}.</b> Q<sub>net,ar</sub> = [Q<sub>gr,d</sub> − 212.2·H<sub>d</sub> − 0.8(O<sub>d</sub> + N<sub>d</sub>)](1 − 0.01M<sub>t</sub>) − 24.43·M<sub>t</sub> = <b>${nf(q.Qnet, 2)} МЖ/кг</b> (${nf(q.Qnet * 238.85, 0)} ккал/кг) M<sub>t</sub> = ${nf(Mt, 1)} %-д; чийг 1 %-иар өсөхөд ≈ ${nf(qnet(s, Mt).Qnet - qnet(s, Mt + 1).Qnet, 3)} МЖ/кг буурна. ` +
      `Үнсний B/A = ${nf(ai.BA, 2)}, шлаклах индекс R<sub>s</sub> = ${nf(ai.Rs, 2)} (${ai.Rs < 0.6 ? "бага" : ai.Rs < 2 ? "дунд" : ai.Rs < 2.6 ? "их" : "маш их"}), бохирдуулах R<sub>f</sub> = ${nf(ai.Rf, 2)} (${ai.Rf < 0.2 ? "бага" : ai.Rf < 0.5 ? "дунд" : ai.Rf < 1 ? "их" : "маш их"}); HT ${Math.round(ai.HT)} °C ${ai.HT < 1250 ? "— зууханд шлак үүсэх эрсдэлтэй" : ""}. ` +
      (missing.length ? `Хийгдээгүй: ${missing.map((k) => ({ S: "Эшка", csn: "CSN", aft: "AFT", ri: "Рога" })[k]).join(", ")}. ` : "") + `<b>Оноо ${Math.min(100, sc)}/100</b>`);
    X.step(4); X.step(0); dirty = true;
  }
  const I = {
    title: "Нүүрсний чанарын гэрчилгээ: суурь хувиргалт, Q_net, Эшкагийн хүхэр, CSN, Рога, Грей–Кинг ба үнсний хайлах температур",
    goal: "Нүүрсний дээжийн <b>шинжилгээний гэрчилгээ (CoA)</b> бүрдүүлэх: <b>Эшкагийн аргаар</b> нийт хүхрийг (ISO 334) давхар тодорхойлох; <b>CSN</b> (ISO 501), <b>Рогагийн индекс</b> (ISO 335), Грей–Кингийн коксын төрлөөр кокслох шинжийг үнэлэх; нагалах микроскопоор <b>үнсний хайлах температурыг</b> (ISO 540: DT, ST, HT, FT) тогтоож B/A, шлаклах индексийг тооцох; бомбон калориметрийн Q<sub>gr,ad</sub>-аас <b>ISO 1928</b>-аар Q<sub>net,ar</sub>-г, <b>ISO 1170</b>-аар ar/ad/d/daf суурийн утгуудыг гаргаж бүтээгдэхүүний ангиллыг тодорхойлох.",
    kit: ["Муфель зуух 800 °C, Эшкагийн хольц (2MgO + Na₂CO₃), BaCl₂ 10 %, шүүлтүүр", "CSN тигель + таг, хийн шатаагч, жишиг профиль 1–9", "Рогагийн бөмбөр, жишиг антрацит, 1 мм шигшүүр", "Нагалах микроскоп 1600 °C, CO/CO₂ хий, үнсний цилиндр 3 × 3 мм", "Аналитик жин 0.1 мг", "Бомбон калориметрийн гэрчилгээ (Q_gr,ad), элементийн шинжилгээ (C, H, N)"],
    theory: "<p><b>Суурь (ISO 1170):</b> ar = ad·(100 − M<sub>t</sub>)/(100 − M<sub>ad</sub>); d = ad·100/(100 − M<sub>ad</sub>); daf = ad·100/(100 − M<sub>ad</sub> − A<sub>ad</sub>). <b>Илчлэг (ISO 1928):</b> тогтмол эзэлхүүний өндөр илчлэгээс тогтмол даралтын доод илчлэг q<sub>net,p,ar</sub> = [q<sub>gr,v,d</sub> − 212.2·w(H)<sub>d</sub> − 0.8·(w(O)<sub>d</sub> + w(N)<sub>d</sub>)]·(1 − 0.01M<sub>t</sub>) − 24.43·M<sub>t</sub> (Ж/г). 1 МЖ/кг = 238.85 ккал/кг.</p>" +
      "<p><b>Эшка (ISO 334):</b> дээжийг Эшкагийн хольцтой 800 °C-т шатааж хүхрийг сульфат болгоно, BaSO₄ тунадасжуулж жигнэнэ: S = 13.74·(m₂ − m₃)/m₁ (13.74 = 100·M(S)/M(BaSO₄)); давталт ≤ 0.05 % (S &lt; 2 %). <b>CSN</b> (ISO 501): 1 г дээжийг 820 °C-т 2.5 мин халааж коксын товчийг 1–9 жишиг профильтэй харьцуулна (0.5 алхамтай, хэд хэдэн тодорхойлолтын дундаж). <b>Рога</b> (ISO 335): 1 г нүүрс + 5 г антрацит 850 °C → кокс Q, бөмбөрт 3 удаа эргүүлж 1 мм-ээс дээш үлдэх a, b, c: RI = (a/2 + b + c)/(3Q)·100. Грей–Кинг (ISO 502): A (бөөгнөрөхгүй) … G, G1–G12 (хөөрнө).</p>" +
      "<p><b>Үнсний хайлах (ISO 540):</b> DT — ирмэг бөөрөнхийлөх, ST — бөмбөрцөг (h = w), HT — хагас бөмбөрцөг (h = w/2), FT — h ≤ 1/3·HT. Суурь/хүчлийн харьцаа B/A = (Fe₂O₃ + CaO + MgO + Na₂O + K₂O)/(SiO₂ + Al₂O₃ + TiO₂) ≈ 0.7–1-д хайлах температур хамгийн бага; шлаклах R<sub>s</sub> = B/A·S<sub>d</sub>, бохирдуулах R<sub>f</sub> = B/A·Na₂O. AFT-ийн загвар ба дээжийн тоонууд — сургалтын утга.</p>",
    safety: "Муфель ба шатаагчийн халуун тигелийг урт хавчаар, халуунд тэсвэртэй бээлийтэй барина; BaCl₂ хортой — бээлий, нүдний шил; CO агуулсан хий — нагалах микроскопыг соруулгатай ажиллуулж CO мэдрэгч асаалттай байлгана; хийн шатаагчийн хоолой, гоожилтыг шалгана; Рогагийн бөмбөрийг таглаж байж эргүүлнэ.",
    steps: ["Дээжийг сонгож нийт чийг M_t-ийг оруулна", "Эшкагийн аргаар хүхрийг давхар тодорхойлно", "CSN ба Рогагийн индексээр кокслох шинжийг үнэлнэ", "Нагалах микроскопоор DT, ST, HT, FT-ийг тогтооно", "ISO 1170, 1928-аар хувиргаж гэрчилгээ, ангиллыг гаргана"],
    params: [
      { k: "smp", n: "Нүүрсний дээж", opts: Object.keys(CS).map((k) => [k, CS[k].n]), v: "tt" },
      { k: "Mt", n: "Нийт чийг M_t (хүлээн авсан)", u: "%", min: 2, max: 45, step: 0.5, v: 8 },
      { k: "atm", n: "AFT-ийн орчин", opts: [["red", "Ангижруулах (CO/CO₂ 60:40)"], ["ox", "Исэлдүүлэх (агаар)"]], v: "red" },
      { k: "basis", n: "Гэрчилгээний суурь", opts: Object.keys(BN).map((k) => [k, BN[k]]), v: "ad" },
      { k: "cv", n: "График", opts: [["aft", "AFT: h/w ↔ T"], ["q", "Q_net,ar ↔ M_t"], ["basis", "Суурь хувиргалт"]], v: "q" },
    ],
    actions: [{ k: "esh", n: "Эшкагийн хүхэр (ISO 334)", icon: "fire", pri: true }, { k: "csn", n: "CSN (ISO 501)", icon: "flask" }, { k: "roga", n: "Рога / Грей–Кинг", icon: "reset" }, { k: "aft", n: "Үнсний хайлах T (ISO 540)", icon: "eye" }, { k: "calc", n: "Хувиргаж гэрчилгээ гаргах", icon: "check" }],
    chart: { x: "M_t, %", y: "МЖ/кг", type: "line", series: [{ n: "Q" }] },
    cols: ["Шинжилгээ", "ar / оролт", "ad / утга 1", "d / утга 2", "daf / үр дүн", "Тайлбар"],
    view: { pos: [0.2, 8.6, 13.6], target: [0, 1.3, -0.6] },
    reset() { seed = newSeed(); res = {}; job = null; fT = 20; ppt.scale.y = 0.01; btn.scale.set(1, 0.05, 1); ov.show(false); X.setParam("Mt", S().Mt); setChart(); X.result(null); dirty = true; },
    onParam(k) { if (k === "smp") { res = {}; ppt.scale.y = 0.01; btn.scale.set(1, 0.05, 1); X.setParam("Mt", S().Mt); X.result(null); } if (k === "atm" && res.aft) res.aft = ashIdx(S()); setChart(); dirty = true; },
    onAction(k) {
      if (k === "calc") { calc(); return; }
      if (job) { X.note("Өмнөх шинжилгээ явж байна"); return; }
      job = { k, t: 0 }; if (k === "aft") ov.show(true); if (k === "esh") ppt.scale.y = 0.01;
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); const k = job ? job.k : null, tgt = k === "esh" ? 800 : 20; fT += (tgt - fT) * Math.min(1, dt * 1.4); mfG.emissiveIntensity = clamp((fT - 400) / 400, 0, 1.4);
      brn.set(k === "csn" ? 1 : 0); drum.rotation.z += dt * (k === "roga" ? 5.2 : 0);
      if (job) { job.t += dt; const d = JD[k], f = clamp(job.t / d, 0, 1);
        if (k === "esh") ppt.scale.y = Math.max(0.01, f > 0.6 ? (f - 0.6) / 0.4 : 0.01);
        if (k === "csn") btn.scale.y = lerp(0.05, S().csn < 1 ? 0.05 : 0.12 + S().csn * 0.09, ease(f));
        if (k === "aft") { const T_ = 815 + f * 785, ai = ashIdx(S()); aftG.emissiveIntensity = clamp((T_ - 700) / 600, 0, 1.6); if (gF(dt)) drawOv(T_, ai); }
        if (job.t >= d) { job = null; finish(k); if (k === "aft") drawOv(1600, ashIdx(S())); aftG.emissiveIntensity = 0; } }
      if (dirty && gHM(dt)) { dirty = false; drawHM(); }
      if (gB(dt)) { const v = job && job.k === "esh" ? 1.0012 : 0; const s_ = v ? `${v.toFixed(4)} г` : "0.0000 г"; if (shown !== s_) { shown = s_; bal.scr.set([s_]); } }
    },
    read() { const s = S(), q = qnet(s, +P.Mt), ai = ashIdx(s); const r = [["Дээж", s.n], ["M_t / M_ad", `${nf(+P.Mt, 1)} / ${nf(s.M, 2)}`, "%"], ["A_d / V_daf", `${nf(conv(s.A, "d", s, 0), 2)} / ${nf(conv(s.V, "daf", s, 0), 2)}`, "%"], ["Q_gr,ad / Q_net,ar", `${nf(s.Q, 2)} / ${nf(q.Qnet, 2)}`, "МЖ/кг"]];
      if (res.S != null) r.push(["S_t,ad (Эшка)", nf(res.S, 3), "%"]); if (res.csn != null) r.push(["CSN", nf(res.csn, 1)]); if (res.ri != null) r.push(["RI / Грей–Кинг", `${nf(res.ri, 0)} / ${s.gk}`]); if (res.aft) r.push(["DT / HT / FT", `${Math.round(res.aft.DT)} / ${Math.round(res.aft.HT)} / ${Math.round(res.aft.FT)}`, "°C"]);
      r.push(["B/A, R_s", `${nf(ai.BA, 2)}, ${nf(ai.Rs, 2)}`]); if (job) r.push(["Явц", `${job.k} ${nf(job.t, 1)} с`]); return r; },
    busy: () => !!job,
    snap: () => ({ seed, done: ["esh", "csn", "aft", "roga"].filter((k) => (k === "esh" ? res.S : k === "csn" ? res.csn : k === "aft" ? res.aft : res.ri) != null), Q: !!res.Q }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; job = null; const keep = res; res = {}; const done = Array.isArray(s.done) ? s.done.filter((k) => ["esh", "csn", "aft", "roga"].includes(k)).slice(0, 4) : [];
      void keep; for (const k of done) finish(k, true);
      if (s.Q) { res.Q = true; res.grade = grade(); } if (!res.S) ppt.scale.y = 0.01; if (res.csn == null) btn.scale.set(1, 0.05, 1); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= dry — усгүйжүүлэх: вакуум шүүлтүүр, центрифуг, хатаагч, өвлийн хөлдөлт ======================= */
M.dry = (X) => {
  const P = X.p, low = isLow();
  const RS = 1450, MU = 1e-3, EPS = 0.45, NDISC = 8, ADISC = 8.8, QD = 25.5, MI = 1.2; // нүүрсний нягт, ус, сүвшил; дискний тоо, нэг дискний талбай м²; хуурай нүүрсний Q_net,d МЖ/кг; дотоод чийг % — сургалтын утга
  /* ---- 3D ---- */
  slab(X, 15.6, 6.8);
  const vf = new T.Group(); X.add(vf, -5.4, 0.08, -0.9); vf.add(X.box(2.8, 0.9, 1.6, own(X, "#64748b", { m: 0.4, op: 0.85 })));
  const slurry = X.box(2.7, 0.05, 1.5, own(X, "#2d2f33", { r: 0.2 })); slurry.position.y = 0.82; vf.add(slurry);
  const discTex = (() => { const [cv, c] = canvas(256, 256); c.fillStyle = "#9ca3af"; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); for (let k = 0; k < 12; k++) { c.strokeStyle = "#4b5563"; c.lineWidth = 3; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(k * TAU / 12) * 126, 128 + Math.sin(k * TAU / 12) * 126); c.stroke(); } c.fillStyle = "#1c1d20"; c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 124, 0.2, 3.6); c.closePath(); c.fill(); c.fillStyle = "#6b7280"; c.beginPath(); c.arc(128, 128, 40, 0, TAU); c.fill(); return ctex(cv); })();
  const discM = new T.MeshStandardMaterial({ map: discTex, roughness: 0.6, metalness: 0.2 }), shaft = new T.Group(); shaft.position.y = 1.05; vf.add(shaft);
  for (let k = 0; k < 6; k++) { const d = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 0.06, 28), discM); d.rotation.z = Math.PI / 2; d.position.x = -1.1 + k * 0.44; shaft.add(d); }
  const sh = X.cyl(0.06, 0.06, 2.9, "#cbd5e1", { m: 0.8 }); sh.rotation.z = Math.PI / 2; sh.position.set(-1.45, 0, 0); shaft.add(sh); X.tag(vf, "Вакуум дискэн шүүлтүүр (8 диск × 8.8 м²)");
  const rec = X.cyl(0.35, 0.35, 1.2, "#1e3a8a", { m: 0.5 }); X.add(rec, -7.3, 0.08, -1.6); X.tag(rec, "Вакуумын хүлээн авагч + усан цагирагт насос");
  pipe(X, [[-7.3, 1.2, -1.6], [-6.9, 1.3, -1.2], [-6.8, 1.05, -0.9]], 0.05, "#1e40af");
  const cf = new T.Group(); X.add(cf, -1.7, 0.08, -0.9); cf.add(X.cyl(0.9, 0.9, 0.9, "#475569", { m: 0.5 }));
  const bsk = X.lathe([[0.25, 0], [0.75, 0.55], [0.8, 0.6]], own(X, "#e5e7eb", { m: 0.7, r: 0.3, op: 0.55, side: true }), { seg: 28 }); bsk.position.y = 0.95; cf.add(bsk);
  const bm = X.box(0.06, 0.06, 1.4, "#ef4444"); bm.position.y = 1.3; cf.add(bm); X.tag(cf, "Чичиргээт сагсан центрифуг (−50+0.5 мм)");
  const fb = new T.Group(); X.add(fb, 2.2, 0.08, -1.0); const col = X.box(1.4, 2.6, 1.2, own(X, "#cbd5e1", { m: 0.4, op: 0.4, side: true })); col.position.y = 0.6; fb.add(col);
  const fur = X.rbox(1.2, 1.0, 1.1, 0.06, "#7f1d1d", { m: 0.3 }); fur.position.set(-1.5, 0, 0); fb.add(fur); const flm = own(X, "#3b0d0d", { e: "#ff7a1a", ei: 0 }), fw = new T.Mesh(new T.CircleGeometry(0.22, 20), flm); fw.position.set(-1.5, 0.5, 0.56); fb.add(fw);
  const cyc = X.lathe([[0.05, 0], [0.12, 0], [0.35, 0.7], [0.35, 1.2], [0.05, 1.25]], "#94a3b8", { m: 0.5 }); cyc.position.set(1.3, 2.2, 0); fb.add(cyc); const stk = X.cyl(0.12, 0.14, 2.2, "#57534e", { m: 0.4 }); stk.position.set(1.3, 3.4, 0); fb.add(stk);
  pipe(X, [[2.2, 3.1, -1.0], [2.9, 3.6, -1.0], [3.5, 3.5, -1.0]], 0.08, "#94a3b8"); X.tag(fb, "Буцалгах давхаргат дулааны хатаагч + зуух, циклон, яндан");
  const prodC = conveyor(X, [[-6.0, 0.55, 0.6], [3.6, 0.85, 0.6], [5.0, 1.9, 1.5]], 0.5);
  const wg = new T.Group(); X.add(wg, 6.1, 0.08, 1.6); wg.add(X.box(2.6, 0.18, 1.3, "#1f2937", { m: 0.5 }));
  [[-1.0, 0], [1.0, 0]].forEach(([x]) => { [-0.5, 0.5].forEach((z) => { const wh = X.cyl(0.22, 0.22, 0.08, "#374151", { m: 0.7 }); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.0, z * 1.3); wg.add(wh); }); });
  const body = solid(X, [boxG(2.6, 1.1, 0.06, 0, 0.18, -0.63), boxG(2.6, 1.1, 0.06, 0, 0.18, 0.63), boxG(0.06, 1.1, 1.3, -1.3, 0.18, 0), boxG(0.06, 1.1, 1.3, 1.3, 0.18, 0)], "#7c2d12", { m: 0.4 }, wg);
  const load = X.box(2.5, 0.95, 1.2, own(X, "#141518", { r: 0.7 })); load.position.y = 0.2; wg.add(load);
  const ice = X.box(2.52, 0.97, 1.22, own(X, "#e0f2fe", { op: 0.0, r: 0.15 })); ice.position.y = 0.2; wg.add(ice); X.tag(wg, "Төмөр замын вагон (60 т) — өвлийн тээвэр");
  const thermo = X.screen(1.1, 0.4, { px: 360, bg: "#0c4a6e", fg: "#e0f2fe" }); thermo.mesh.position.set(6.1, 2.0, 0.85); X.g.add(thermo.mesh);
  const hm = board(X, 4.2, 2.4, 1.2, { at: [5.4, 0.08, -2.5] });
  X.label("Вакуум шүүлтүүр", [-5.4, 2.3, -0.9]); X.label("Центрифуг", [-1.7, 2.1, -0.9]); X.label("Хатаагч", [2.2, 3.6, -1.0]); X.label("Вагон", [6.1, 2.6, 1.6]);
  const NL = low ? 160 : 340, B = lumps(X, NL, { seed: 17 }), NBed = low ? 60 : 140, bed = lumps(X, NBed, { seed: 18 });
  for (let i = 0; i < NBed; i++) { bed.on[i] = 1; bed.s[i] = 0.04 + (i % 4) * 0.008; }
  /* ---- загвар ---- */
  let seed = 1, run = false, md = null, acc = 0, ph = 0, smpN = 0, dirty = true, did = {}; const gHM = gate(6);
  const X_ = (M) => M / (100 - M), M_ = (x) => 100 * x / (1 + x);
  function filt(dP, n, fines) {
    const alpha = 1e10 * (1 + 0.12 * fines), Sinf = 0.2 + 0.004 * fines, c = 330, tf = 0.35 * 60 / n, td = 0.45 * 60 / n;
    const w = Math.sqrt(2 * dP * 1000 * c * tf / (alpha * MU)), Lc = w / ((1 - EPS) * RS), k = 1 / (alpha * RS * (1 - EPS)), th = k * dP * 1000 * td / (MU * EPS * (1 - Sinf) * Lc * Lc);
    const SR = 1 / (1 + 1.08 * Math.pow(th, 0.88)), S = Sinf + (1 - Sinf) * SR, M = S * EPS * 1000 / (S * EPS * 1000 + (1 - EPS) * RS) * 100;
    return { alpha, Sinf, tf, td, w, Lc, th, S, M, cap: w * n * 60 / 1000 }; // т/м²·ц
  }
  function model() {
    const f = filt(+P.dP, +P.rpm, +P.fines), Areq = +P.Qf / Math.max(1e-6, f.cap), Ainst = NDISC * ADISC, over = Areq > Ainst;
    const G = +P.G, Mc = 4.5 + 0.08 * 12 + (15 - 4.5) * Math.exp(-0.0015 * G * 10), Qs = +P.Qs, Qf = +P.Qf;
    const Mf = f.M + (over ? 2.5 * (Areq / Ainst - 1) : 0), mix = (Qf * X_(Mf) + Qs * X_(Mc)) / (Qf + Qs), Mmix = M_(mix);
    const fd = +P.fd / 100, Mout = Math.min(+P.Mout, Mmix), dryT = (Qf + Qs) * fd, Wev = dryT * (mix - X_(Mout)), Tin = +P.Tin, Tex = 95;
    const qUse = Wev * 1000 * (2.36 + 1.88e-3 * (Tex - 60)) + dryT * 1000 * 1.3e-3 * (65 - 10), qGas = qUse / 0.92, mg = qGas / (1.1e-3 * (Tin - Tex)), qFuel = mg * 1.1e-3 * (Tin + 10) / 0.85; // МЖ/ц
    const Mprod = M_((Qf + Qs) * mix * (1 - fd) / (Qf + Qs) + fd * X_(Mout)), Qnet = (QD * (1 - Mprod / 100) - 0.02443 * Mprod), Qnet0 = QD * (1 - Mmix / 100) - 0.02443 * Mmix;
    const Pprod = (Qf + Qs) / (1 - Mprod / 100) * (1 - 0), gain = (Qnet - Qnet0) * (Qf + Qs) / (1 - Mprod / 100) * 1000; // МЖ/ц: бүтээгдэхүүний нэмэгдсэн илчлэг
    const fuelT = qFuel / 20000; // т/ц (20 МЖ/кг түлш)
    const Tf = -1.6 * +P.cacl, w = Math.max(0, Mprod - MI) / 100, Tair = +P.Tair, th = +P.th * 3600, dT = Math.max(0, Tf - Tair);
    const Xf = w > 0.005 ? Math.sqrt(2 * 0.5 * dT * th / (850 * w * 334000)) : 0, fr = clamp(1 - Math.max(0, 3 - 2 * Xf) * Math.max(0, 2.5 - 2 * Xf) / 7.5, 0, 1);
    const bond = (Mprod - MI > 6 ? 1 : 0.4) * (1 - 0.25 * +P.cacl) * (dT > 0 ? 1 : 0), risk = fr * bond;
    md = { f, Areq, Ainst, over, Mf, Mc, Mmix, Mout, Wev, qUse, qFuel, spec: Wev > 0 ? qFuel / (Wev * 1000) : 0, mg, Mprod, Qnet, Qnet0, gain, fuelT, eRet: qFuel > 0 ? gain / qFuel : 0, Tf, Xf, fr, risk, dryT, Pprod, G, Qs, Qf, Tin };
    dirty = true;
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "flt") { X.chartCfg({ x: "Хатаалтын хугацаа t_d, с", y: "Бялуун чийг, %", type: "line", xr: [0, 90], yr: [10, 40], series: [{ n: "ΔP 40 кПа", c: "#94a3b8" }, { n: `ΔP ${P.dP} кПа (одоо)`, c: "#2563eb" }, { n: "ΔP 85 кПа", c: "#16a34a" }], lines: [{ x: md.f.td, n: "одоо" }] }); X.plotClear();
      [40, +P.dP, 85].forEach((dp, s) => { const p = []; for (let td = 2; td <= 90; td += 2) { const n = 0.45 * 60 / td, f = filt(dp, n, +P.fines); p.push([td, f.M]); } X.plotSet(s, p); }); return; }
    if (cv === "frz") { X.chartCfg({ x: "Тээврийн хугацаа, ц", y: "Хөлдсөн давхарга, мм", type: "line", xr: [0, 96], yr: null, series: [6, 9, 12].map((m, i) => ({ n: `Гадаргын чийг ${m} %`, c: ["#22c55e", "#f59e0b", "#dc2626"][i] })).concat([{ n: "Одоогийн бүтээгдэхүүн", c: "#0f172a" }]), lines: [] }); X.plotClear();
      const dT = Math.max(0, md.Tf - +P.Tair); [6, 9, 12, Math.max(0.5, md.Mprod - MI)].forEach((m, s) => { const p = []; for (let h = 0; h <= 96; h += 4) p.push([h, Math.sqrt(2 * 0.5 * dT * h * 3600 / (850 * m / 100 * 334000)) * 1000]); X.plotSet(s, p); }); return; }
    X.chartCfg({ x: "Бүтээгдэхүүний чийг, %", y: "Q_net,ar, МЖ/кг", type: "line", xr: [0, 25], yr: null, series: [{ n: "Q_net,ar", c: "#2563eb" }, { n: "Хатаагчийн түлш, МЖ/т бүтээгдэхүүн ÷ 100", c: "#e11d48" }, { n: "Одоо", c: "#0f172a" }], lines: [] }); X.plotClear();
    const a = [], b = []; for (let m = 2; m <= 25; m += 0.5) { a.push([m, QD * (1 - m / 100) - 0.02443 * m]); const x0 = X_(md.Mmix), x1 = X_(Math.min(m, md.Mmix)), q = (x0 - x1) * 1000 * 2.36 / 0.92 * 1.25; b.push([m, q / 100]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[md.Mprod, md.Qnet]]);
  }
  function drawHM() {
    const c = hm.scr.ctx, W = hm.scr.W, H = hm.scr.H, m = md; c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, H);
    txt(c, "УСГҮЙЖҮҮЛЭЛТ · ХАТААЛТ", 16, 26, { f: F(24), c: "#fbbf24" }); txt(c, run ? "АЖИЛЛАЖ БАЙНА" : "ЗОГССОН", W - 16, 26, { f: F(20), c: run ? "#4ade80" : "#f87171", a: "right" });
    kv(c, 16, 66, W * 0.47, [["Шүүлтүүр: бялуу / чийг", `${nf(m.f.Lc * 1000, 1)} мм · ${nf(m.Mf, 1)} %`, m.over ? "#f87171" : "#e2e8f0"], ["Талбай шаард./байгаа", `${nf(m.Areq, 0)} / ${nf(m.Ainst, 0)} м²`], ["Центрифуг G / чийг", `${nf(m.G, 0)} · ${nf(m.Mc, 1)} %`], ["Холимог → бүтээгдэхүүн", `${nf(m.Mmix, 1)} → ${nf(m.Mprod, 1)} %`], ["Ууршуулсан ус", nf(m.Wev, 1) + " т/ц"], ["Хувийн дулаан", m.Wev > 0 ? nf(m.spec, 2) + " МЖ/кг ус" : "—"], ["Q_net,ar", nf(m.Qnet, 2) + " МЖ/кг"]], 34, 20);
    txt(c, `Вагон: ${P.Tair} °C, ${P.th} ц`, W * 0.52, 66, { f: F(20), c: "#bae6fd" }); txt(c, `Хөлдөлт ${nf(m.Xf * 1000, 0)} мм · ачааны ${nf(m.fr * 100, 0)} %`, W * 0.52, 100, { f: F(20), c: m.risk > 0.3 ? "#f87171" : m.risk > 0.1 ? "#fbbf24" : "#4ade80", mw: W * 0.46 });
    const bx = W * 0.55, by = 130, bw = W * 0.4, bh = H - 160; c.strokeStyle = "#94a3b8"; c.lineWidth = 3; c.strokeRect(bx, by, bw, bh); const xf = clamp(m.Xf / 1.5, 0, 0.5);
    c.fillStyle = "#e0f2fe"; c.fillRect(bx, by, bw, bh); c.fillStyle = "#18181b"; c.fillRect(bx + bw * xf, by + bh * xf * 0.6, bw * (1 - 2 * xf), bh * (1 - xf * 1.6)); txt(c, "вагоны хөндлөн огтлол", bx + bw / 2, by + bh + 16, { f: F(16, 600), c: "#94a3b8", a: "center" });
    hm.scr.mesh.material.map.needsUpdate = true; thermo.set([`${P.Tair} °C`]);
  }
  function sampleRow(kind) {
    const r = rng(seed ^ (++smpN) * 7907), m = kind === "f" ? md.Mf : kind === "c" ? md.Mc : md.Mprod, m1 = 30 + 5 * r(), mw = 300 + 40 * r(), dry = mw * (1 - (m + 0.25 * r.g()) / 100), M = (mw - dry) / mw * 100;
    X.row([kind === "f" ? "Шүүлтүүрийн бялуу" : kind === "c" ? "Центрифугийн бүтээгдэхүүн" : "Нийт бүтээгдэхүүн", `таваг ${nf(m1, 2)} г`, `нойтон ${nf(mw, 2)} г`, `хуурай ${nf(dry, 2)} г (105 °C)`, nf(M, 2) + " %", "ISO 589 (нийт чийг, B арга)"]);
  }
  function heatRows() { const m = md; X.row(["Хатаагчийн дулааны баланс", `${nf(m.dryT, 0)} т/ц (${P.fd} %)`, `ус ${nf(m.Wev, 2)} т/ц`, `ашигт ${nf(m.qUse / 1000, 1)} ГЖ/ц`, `түлш ${nf(m.qFuel / 1000, 1)} ГЖ/ц (${nf(m.fuelT, 2)} т/ц)`, `${nf(m.spec, 2)} МЖ/кг ус`]);
    X.row(["Илчлэгийн өсөлт", `${nf(m.Mmix, 1)} → ${nf(m.Mprod, 1)} %`, `Q_net ${nf(m.Qnet0, 2)} → ${nf(m.Qnet, 2)} МЖ/кг`, `нэмэгдэл ${nf(m.gain / 1000, 1)} ГЖ/ц`, `харьцаа ${nf(m.eRet, 2)}`, m.Tin > 550 && !P.inert ? "O₂ их — гал/тэсрэлтийн эрсдэл" : "аюулгүй горим"]); }
  function winterRows() { const m = md; X.row(["Өвлийн тээвэр (Стефан)", `T_агаар ${P.Tair} °C, ${P.th} ц`, `гадаргын чийг ${nf(m.Mprod - MI, 1)} %`, `T_хөлд ${nf(m.Tf, 1)} °C (CaCl₂ ${P.cacl} кг/т)`, `X = ${nf(m.Xf * 1000, 0)} мм`, `хөлдсөн ${nf(m.fr * 100, 0)} % · эрсдэл ${m.risk > 0.3 ? "их" : m.risk > 0.1 ? "дунд" : "бага"}`]); }
  function evaluate() {
    const m = md; let sc = 20; sc += m.over ? 0 : 15; sc += m.Mprod <= 10 ? 20 : m.Mprod <= 12 ? 10 : 0; sc += m.risk <= 0.1 ? 20 : m.risk <= 0.3 ? 10 : 0; sc += m.Wev > 0 ? (m.spec < 4.2 ? 10 : 5) : 5; sc += (m.Tin > 550 && !P.inert) ? 0 : 10; sc += smpN ? 5 : 0; sc = Math.min(100, sc);
    X.result(`<b>Шүүлтүүр:</b> бялуу ${nf(m.f.w, 1)} кг/м² (${nf(m.f.Lc * 1000, 1)} мм), θ = ${nf(m.f.th, 2)}, S = ${nf(m.f.S, 2)} → чийг ${nf(m.Mf, 1)} %; шаардлагатай ${nf(m.Areq, 0)} м² ${m.over ? "> байгаа " + m.Ainst + " м² — хэт ачаалал" : "≤ " + m.Ainst + " м²"}. <b>Центрифуг</b> ${nf(m.Mc, 1)} %. Холимог ${nf(m.Mmix, 1)} % → бүтээгдэхүүн <b>${nf(m.Mprod, 1)} %</b>, Q<sub>net,ar</sub> ${nf(m.Qnet0, 2)} → ${nf(m.Qnet, 2)} МЖ/кг. ` +
      (m.Wev > 0 ? `Хатаагч ${nf(m.Wev, 1)} т/ц ус ууршуулж ${nf(m.spec, 2)} МЖ/кг ус зарцуулна (түлш ${nf(m.fuelT, 2)} т/ц); бүтээгдэхүүний илчлэгийн өсөлт / түлшний дулаан = ${nf(m.eRet, 2)}. ` : "Дулааны хатаагч ашиглаагүй. ") +
      `<b>Өвөл:</b> ${P.Tair} °C-т ${P.th} ц тээвэрлэхэд вагоны ханаас ${nf(m.Xf * 1000, 0)} мм хөлдөж (ачааны ${nf(m.fr * 100, 0)} %) — ${m.risk > 0.3 ? "буулгалт хүндрэнэ: гадаргын чийгийг ≤ 6 % болгох, CaCl₂ шүрших, вагоныг дулаалах" : m.risk > 0.1 ? "дунд эрсдэл" : "эрсдэл бага"}. <b>Оноо ${sc}/100</b>`);
    X.step(4);
  }
  function stepLumps(dt) {
    prodC.run(run ? 1.0 : 0); prodC.tick(dt);
    if (run && (acc += dt * (low ? 8 : 16)) >= 1) { acc = 0; for (let i = 0; i < NL; i++) if (!B.on[i]) { const fromF = (i % 3) !== 0; B.on[i] = 1; B.k[i] = fromF ? 0 : 1; B.x[i] = fromF ? -5.4 + ((i * 37) % 9) * 0.25 - 1 : -1.7; B.y[i] = fromF ? 1.6 : 1.0; B.z[i] = fromF ? -0.3 : -0.3; B.vy[i] = 0; B.s[i] = fromF ? 0.035 : 0.05; B.col(i, fromF ? "#2a2b2f" : "#151619"); break; } }
    for (let i = 0; i < NL; i++) { if (!B.on[i]) continue;
      if (B.k[i] <= 1) { B.vy[i] -= 8 * dt; B.y[i] += B.vy[i] * dt; B.z[i] += dt * 0.9; if (B.y[i] <= 0.7 || B.z[i] >= 0.6) { B.k[i] = 2; B.u[i] = clamp(B.x[i] + 6.0, 0, prodC.len); } }
      else { B.u[i] += dt * (run ? 1.0 : 0); const p = prodC.at(B.u[i]); B.x[i] = p.x; B.y[i] = p.y + B.s[i]; B.z[i] = p.z + ((i % 5) - 2) * 0.06; if (B.u[i] >= prodC.len) { B.off(i); continue; } }
      B.show(i); }
    B.flush();
    const fd = +P.fd / 100; for (let i = 0; i < NBed; i++) { const a = i * 2.39, r = 0.15 + (i % 7) * 0.07; bed.x[i] = 2.2 + Math.cos(a) * r * 1.3; bed.z[i] = -1.0 + Math.sin(a) * r; bed.y[i] = 0.75 + (i % 5) * 0.08 + (run && fd > 0 ? Math.abs(Math.sin(ph * 6 + i)) * 0.25 : 0); bed.u[i] = ph * (run ? 1 : 0); bed.show(i); } bed.flush();
  }
  const I = {
    title: "Нүүрс усгүйжүүлэх: вакуум дискэн шүүлтүүр, центрифуг, буцалгах давхаргат хатаагч ба өвлийн хөлдөлтийн эрсдэл",
    goal: "Угаасан нүүрсний чийгийг бууруулах хэлхээг тооцох: <b>вакуум дискэн шүүлтүүрт</b> Дарсийн бялуу үүсэлт ба Уэйкманы хатаалтын загвараар флотацийн концентратын бялуун чийг, хүчин чадлыг; <b>чичиргээт центрифугт</b> G-ийн нөлөөг; <b>буцалгах давхаргат хатаагчийн</b> дулааны балансыг (МЖ/кг ус, түлш) тодорхойлж <b>чийг ↔ Q<sub>net,ar</sub> ↔ эрчим хүч</b>-ний харьцааг үнэлэх; Монголын өвлийн −30…−40 °C-т вагонд <b>хөлдөх гүнийг</b> Стефаны тэгшитгэлээр тооцож чийгийн дээд хязгаар ба CaCl₂-ийн хэрэглээг шийдэх.",
    kit: ["Вакуум дискэн шүүлтүүр 8 × 8.8 м², вакуум насос, хүлээн авагч", "Чичиргээт сагсан центрифуг", "Буцалгах давхаргат хатаагч, халуун хийн зуух, циклон, яндангийн O₂ анализатор", "Чийг тодорхойлох шүүгээ 105 °C, тавгууд (ISO 589)", "Вагоны термометр, CaCl₂ шүршигч", "Туузан дамжуурга, туузны жин"],
    theory: "<p><b>Бялуу үүсэлт (Дарси, шүүлтүүрийн эсэргүүцэл үл тооцно):</b> w = √(2ΔP·c·t<sub>f</sub>/(α·μ)) кг/м², зузаан L = w/[(1 − ε)ρ<sub>s</sub>]; нарийн ширхэг (−45 мкм) α-г өсгөнө. Хүчин чадал = w·n·60 кг/м²·ц, t<sub>f</sub> = 0.35·60/n, t<sub>d</sub> = 0.45·60/n.</p>" +
      "<p><b>Хатаалт (Уэйкман):</b> θ = k·ΔP·t<sub>d</sub>/[μ·ε·(1 − S<sub>∞</sub>)·L²], k = 1/[αρ<sub>s</sub>(1 − ε)]; S<sub>R</sub> = 1/(1 + 1.08θ<sup>0.88</sup>), S = S<sub>∞</sub> + (1 − S<sub>∞</sub>)S<sub>R</sub>; чийг M = Sερ<sub>w</sub>/(Sερ<sub>w</sub> + (1 − ε)ρ<sub>s</sub>). <b>Центрифуг:</b> M = M<sub>∞</sub> + (M<sub>0</sub> − M<sub>∞</sub>)·e<sup>−kGt</sup>, G = ω²r/g.</p>" +
      "<p><b>Хатаагч:</b> ууршуулах ус W = m<sub>хуурай</sub>(X<sub>1</sub> − X<sub>2</sub>), X = M/(100 − M); Q = W(2.36 + 1.88·10⁻³(T<sub>гарах</sub> − 60)) + m·c(ΔT); хийн урсгал = Q/[c<sub>p</sub>(T<sub>орох</sub> − T<sub>гарах</sub>)], түлш = хий·c<sub>p</sub>(T<sub>орох</sub> − T<sub>0</sub>)/η<sub>зуух</sub>. Хувийн зарцуулалт 3.5–4.5 МЖ/кг ус. Q<sub>net,ar</sub> = Q<sub>net,d</sub>(1 − M/100) − 0.02443·M. Орох хийн O₂-ийг дахин эргэлтээр бууруулж (≤ 10–12 %) гал, тэсрэлтээс сэргийлнэ.</p>" +
      "<p><b>Хөлдөлт (Стефан):</b> X = √(2k<sub>f</sub>(T<sub>хөлд</sub> − T<sub>агаар</sub>)t / (ρ<sub>овоо</sub>·w·L<sub>f</sub>)), k<sub>f</sub> = 0.5 Вт/м·К, ρ = 850 кг/м³, L<sub>f</sub> = 334 кЖ/кг, w — гадаргын чийг (нийт − дотоод). Гадаргын чийг &gt; 6 % бол мөсний холбоос хүчтэй. CaCl₂ хөлдөх цэгийг бууруулж мөсийг сулруулна. Энд α, S<sub>∞</sub>, k, коэффициентүүд — сургалтын утга.</p>",
    safety: "Хатаагч — нүүрсний тоос, CO-ийн тэсрэлт, галын аюул: орох хийн O₂, гарах температур, CO-ийн хяналт, тэсрэлтийн хавхлага, аварийн ус шүршигч; центрифугийн таг, тэнцвэр, чичиргээний хамгаалалт; вакуум системийн хоолойг даралт тэнцүүлж байж салгана; CaCl₂ — нүд, арьс цочроох тул шил, бээлий; өвлийн вагоны хөлдсөн нүүрсийг хүрз, лоом, гараар цохиж буулгахыг хориглоно.",
    steps: ["Шүүлтүүрийн вакуум, эргэлт, нарийн ширхгийн хувийг тохируулна", "Бялуу ба центрифугийн бүтээгдэхүүнээс чийгийн дээж авна (ISO 589)", "Хатаагчаар дамжуулах хувь, гарах чийг, орох хийн T-г сонгож дулааны балансыг гаргана", "Өвлийн температур, тээврийн хугацаагаар хөлдөлтийн эрсдэлийг тооцно", "Чийг ↔ илчлэг ↔ эрчим хүч ↔ эрсдэлийг нэгтгэн дүгнэнэ"],
    params: [
      { k: "Qf", n: "Флотацийн концентрат (хуурай)", u: "т/ц", min: 10, max: 150, step: 5, v: 60 },
      { k: "fines", n: "−45 мкм хэсэг", u: "%", min: 10, max: 60, step: 1, v: 30 },
      { k: "dP", n: "Вакуум ΔP", u: "кПа", min: 35, max: 85, step: 1, v: 60 },
      { k: "rpm", n: "Дискний эргэлт", u: "эрг/мин", min: 0.4, max: 2.5, step: 0.1, v: 1.0 },
      { k: "Qs", n: "Жижиг нүүрс → центрифуг (хуурай)", u: "т/ц", min: 50, max: 400, step: 10, v: 180 },
      { k: "G", n: "Центрифугийн G", min: 40, max: 150, step: 5, v: 90 },
      { k: "fd", n: "Хатаагчаар дамжуулах хувь", u: "%", min: 0, max: 100, step: 5, v: 0 },
      { k: "Mout", n: "Хатаагчийн гарах чийг", u: "%", min: 3, max: 12, step: 0.5, v: 7 },
      { k: "Tin", n: "Орох хийн температур", u: "°C", min: 250, max: 650, step: 10, v: 450 },
      { k: "inert", n: "Хийн дахин эргэлт (O₂ ≤ 12 %)", bool: true, v: true },
      { k: "Tair", n: "Агаарын температур (тээвэр)", u: "°C", min: -40, max: 10, step: 1, v: -28 },
      { k: "th", n: "Тээврийн хугацаа", u: "ц", min: 6, max: 96, step: 2, v: 36 },
      { k: "cacl", n: "CaCl₂ шүршилт", u: "кг/т", min: 0, max: 3, step: 0.25, v: 0 },
      { k: "cv", n: "График", opts: [["mq", "Чийг ↔ Q_net ↔ түлш"], ["flt", "Шүүлтүүрийн бялуун чийг"], ["frz", "Хөлдөлтийн гүн"]], v: "mq" },
    ],
    actions: [{ k: "run", n: "Хэлхээ ажиллуулах / зогсоох", icon: "play", pri: true }, { k: "smp", n: "Чийгийн дээж (ISO 589)", icon: "drop" }, { k: "heat", n: "Хатаагчийн дулааны баланс", icon: "fire" }, { k: "win", n: "Өвлийн тээврийн эрсдэл", icon: "timer" }, { k: "eval", n: "Дүгнэх", icon: "check" }],
    chart: { x: "M, %", y: "МЖ/кг", type: "line", series: [{ n: "Q" }] },
    cols: ["Урсгал / тооцоо", "Оролт", "Утга 1", "Утга 2", "Үр дүн", "Тайлбар"],
    view: { pos: [0.3, 8.6, 13.8], target: [0, 1.3, -0.4] },
    reset() { seed = newSeed(); run = false; smpN = 0; did = {}; for (let i = 0; i < NL; i++) B.off(i); B.flush(); model(); setChart(); X.result(null); X.act("run", { n: "Хэлхээ ажиллуулах", on: false }); },
    onParam(k) { model(); setChart(); if (k === "Tin" && +P.Tin > 550 && !P.inert) X.note("Орох хий > 550 °C, дахин эргэлтгүй — хүчилтөрөгч их, галын эрсдэл", true); },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Хэлхээ зогсоох" : "Хэлхээ ажиллуулах", on: run }); X.step(0); }
      else if (k === "smp") { sampleRow("f"); sampleRow("c"); sampleRow("p"); X.step(1); did.s = 1; }
      else if (k === "heat") { heatRows(); X.step(2); did.h = 1; }
      else if (k === "win") { winterRows(); X.step(3); did.w = 1; }
      else if (k === "eval") evaluate();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); ph += dt; const w = run ? 1 : 0;
      shaft.rotation.x += dt * w * (+P.rpm) / 60 * TAU * 4; bsk.rotation.y += dt * w * 18; bm.rotation.y = bsk.rotation.y; bsk.position.y = 0.95 + w * Math.sin(ph * 50) * 0.01;
      flm.emissiveIntensity = run && +P.fd > 0 ? 0.8 + 0.3 * Math.sin(ph * 17) : 0;
      ice.material.opacity = clamp(md.fr * 0.9, 0, 0.85); ice.visible = md.fr > 0.01; slurry.position.y = 0.82 + Math.sin(ph * 2) * 0.005;
      stepLumps(dt); if (dirty && gHM(dt)) { dirty = false; drawHM(); }
    },
    read() { const m = md; return [["Бялуу w / L", `${nf(m.f.w, 2)} кг/м² / ${nf(m.f.Lc * 1000, 1)} мм`], ["Уэйкман θ / S", `${nf(m.f.th, 2)} / ${nf(m.f.S, 3)}`], ["Бялуун чийг", nf(m.Mf, 1), "%"], ["Шүүлтүүр: шаард./байгаа", `${nf(m.Areq, 0)} / ${nf(m.Ainst, 0)}`, "м²"], ["Центрифугийн чийг", nf(m.Mc, 1), "%"],
      ["Бүтээгдэхүүний чийг", nf(m.Mprod, 2), "%"], ["Ууршуулсан ус / түлш", `${nf(m.Wev, 2)} / ${nf(m.fuelT, 2)}`, "т/ц"], ["Q_net,ar", nf(m.Qnet, 2), "МЖ/кг"], ["Хөлдсөн давхарга", nf(m.Xf * 1000, 0), "мм"], ["Хөлдсөн ачааны хувь", nf(m.fr * 100, 0), "%"]]; },
    busy: () => run,
    snap: () => ({ seed, run, smpN }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; run = !!s.run; smpN = num(s.smpN, 0, 1e4, 0) | 0; model(); setChart(); X.act("run", { n: run ? "Хэлхээ зогсоох" : "Хэлхээ ажиллуулах", on: run }); },
    dispose() { discTex.dispose(); discM.dispose(); },
  };
  return I;
};

/* ======================= tail — хаягдал: өтгөрүүлэгч, усны баланс, фреатик шугам, шүүлтүүр, чөлөөт өндөр ======================= */
M.tail = (X) => {
  const P = X.p, low = isLow();
  // нэр, хур тунадас мм/жил, ууршилт мм/жил, тооцооны аадар (1:1000, 72 ц) мм — сургалтын утга
  const CL = { gobi: ["Говь (Таван толгой маягийн): P 120 мм, E 2300 мм", 120, 2300, 110], cen: ["Төв бүс (Багануур маягийн): P 250 мм, E 1150 мм", 250, 1150, 160] };
  const GW_ = 9.81, GS = 1.8, RHOD = 1.15, HRS = 6000, VEX = 2.2, ZF = 1.5, YS = 3.156e7; // хаягдлын хатуу нягт, эцсийн хуурай нягт т/м³; жилийн ажлын цаг; босоо масштаб; с/жил
  const BS = 0.005, CATCH = 2.5, LMIN = 50, D85B = 0.25, D15B = 0.012, KB = 5e-10, YE0 = 0.3; // хөвөөний налуу, ус хурах талбай/сан, хөвөөний доод хязгаар м, даланы шороо D85/D15 мм, суурийн k, зөвшөөрөх гарах өндөр м — сургалтын утга
  /* ---- 3D: өтгөрүүлэгч ---- */
  slab(X, 15.6, 6.8);
  const TC = [-5.4, 0.08, 0.2], th = new T.Group(); X.add(th, ...TC);
  th.add(X.cyl(1.55, 1.55, 0.75, own(X, "#9ca3af", { m: 0.3, op: 0.5, side: true }), { open: true, seg: 40 })); th.add(X.cyl(1.6, 1.6, 0.05, "#6b7280", { m: 0.3 }));
  const mud = X.cyl(1.5, 1.5, 0.3, own(X, "#3f3a36", { r: 0.9 }), { seg: 40 }); mud.position.y = 0.05; th.add(mud);
  const watM = own(X, "#6b8e9e", { op: 0.65, r: 0.1 }), wat = new T.Mesh(new T.CircleGeometry(1.5, 40), watM); wat.rotation.x = -Math.PI / 2; wat.position.y = 0.72; th.add(wat);
  const laund = new T.Mesh(new T.TorusGeometry(1.58, 0.05, 6, 48), own(X, "#475569", { m: 0.5 })); laund.rotation.x = Math.PI / 2; laund.position.y = 0.74; th.add(laund);
  const rake = new T.Group(); rake.position.y = 0.12; th.add(rake); [0, Math.PI].forEach((a) => { const arm = X.box(1.45, 0.05, 0.06, "#f59e0b", { m: 0.4 }); arm.position.set(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72); arm.rotation.y = -a; rake.add(arm); });
  const fw = X.cyl(0.28, 0.28, 0.5, "#94a3b8", { m: 0.5, open: true }); fw.position.y = 0.45; th.add(fw); const br = X.box(3.3, 0.06, 0.22, "#64748b", { m: 0.5 }); br.position.y = 0.95; th.add(br); X.tag(th, "Шламын өтгөрүүлэгч (хурдан тунгаах, флокулянттай)");
  pipe(X, [[-5.4, 0.15, 0.2], [-4.2, 0.2, 1.4], [-1.0, 0.3, 1.9], [0.6, 0.9, 1.2]], 0.06, "#7c2d12"); pipe(X, [[2.0, 0.9, -1.0], [0.0, 0.7, -2.4], [-3.6, 0.9, -1.8], [-4.7, 1.0, -0.6]], 0.06, "#0369a1");
  const hm = board(X, 4.0, 2.2, 1.6, { at: [-2.3, 0.08, -2.85] });
  /* ---- далан (хөндлөн огтлол, z-ээр сунгасан) ---- */
  const damM = own(X, "#a16207", { r: 0.9 }), tlM = own(X, "#57534e", { r: 0.95 }), pondM = own(X, "#38bdf8", { op: 0.6, r: 0.1 }), drM = own(X, "#d6d3d1", { r: 0.95 });
  let damMesh = null, tlMesh = null, pondMesh = null, drMesh = null;
  const phr = pline(X, 80, "#1d4ed8");
  const NPZ = 4, pz = imesh(X, new T.CylinderGeometry(0.025, 0.025, 1, 6), own(X, "#e5e7eb", { m: 0.6 }), NPZ), pzw = imesh(X, new T.SphereGeometry(0.06, 10, 8), own(X, "#2563eb", { e: "#1d4ed8", ei: 0.6 }), NPZ);
  const NV = low ? 60 : 140, veg = imesh(X, new T.ConeGeometry(0.06, 0.18, 6), own(X, "#15803d", { r: 0.8 }), NV);
  const barge = X.box(0.4, 0.1, 0.3, "#f97316"); X.g.add(barge); X.tag(barge, "Эргэлтийн усны хөвөгч насос");
  X.label("Өтгөрүүлэгч", [-5.4, 1.9, 0.2]); const lblD = X.label("Хаягдлын сан ба далан (огтлол, босоо ×2.2)", [3.4, 2.4, 0]);
  /* ---- загвар ---- */
  let seed = 1, run = false, md = null, sec = null, piez = 0, rehab = false, dirty = true, ph = 0; const gHM = gate(5);
  function thick(dose = +P.dose) {
    const Qs = +P.Qs, D = +P.Dth, A = Math.PI * D * D / 4, Cf = 5, Wf = Qs * (100 - Cf) / Cf;
    const vs = 0.35 + 7 * (1 - Math.exp(-dose / 18)), Cu = clamp(22 + 23 * (1 - Math.exp(-dose / 22)) * clamp(Math.sqrt(A / (Qs * 12)), 0.4, 1.1), 18, 50), Wu = Qs * (100 - Cu) / Cu, Qo = Wf - Wu, RR = Qo / A;
    const ppm = clamp(150 * Math.exp(3 * (RR / vs - 0.6)), 20, 20000), torque = Qs * Cu * 0.02 * D / 30;
    return { Qs, dose, D, A, Wf, Wu, Qo, RR, vs, Cu, ppm, torque, floc: dose * Qs / 1000 };
  }
  // огтлол + фреатик шугам + шүүрэлт (k_x/k_z анизотропийг x_t = x·√(k_z/k_x) хувиргалтаар)
  function section(beach = +P.beach) {
    const H = +P.H, mu = 2.5, mdn = +P.md, Bc = 8, ht = H - 1.0, hw = ht - BS * beach;
    const xu = 0, xc1 = mu * H, xc2 = xc1 + Bc, xt = xc2 + mdn * H, xb = mu * ht, xpe = xb - beach, xl = Math.min(xpe - 60, -40), xr = xt + 0.12 * (xt - xl), s = 7.6 / (xr - xl);
    const W = (x, y, z = 0) => [-0.3 + (x - xl) * s, 0.09 + y * s * VEX, z];
    const yg = (x) => x <= xpe ? hw : x <= xb ? lerp(hw, ht, (x - xpe) / (xb - xpe)) : x <= xc1 ? x / mu : x <= xc2 ? H : x <= xt ? H - (x - xc2) / mdn : 0;
    const drain = !!P.drain, kr = +P.kr, r = 1 / Math.sqrt(kr), kx = 10 ** +P.lk, keff = kx * r, xF = drain ? xt - 0.25 * mdn * H : xt, dd = (xF - xpe) * r, y0 = Math.sqrt(dd * dd + hw * hw) - dd;
    const beta = Math.atan(1 / mdn), bt = Math.atan(1 / (mdn * r)); let yp, xe = xF, ye = 0, a = 0, q;
    if (drain) { yp = (x) => x <= xpe ? hw : x >= xF ? 0 : Math.sqrt(Math.max(0, y0 * y0 + 2 * y0 * (xF - x) * r)); q = keff * y0; }
    else {
      const deg = bt * 180 / Math.PI, cb = Math.cos(bt), sb = Math.sin(bt);
      if (deg <= 30) { const A = dd / cb; a = Math.max(0.3, A - Math.sqrt(Math.max(0, A * A - hw * hw / (sb * sb)))); q = keff * a * sb * sb; }
      else { a = y0 / (1 - cb) * (1 - clamp(0.36 - 0.1 * (deg - 30) / 60, 0.2, 0.36)); q = keff * y0; } // суурь парабол + Казаграндегийн Δa засвар
      ye = Math.min(a * sb, 0.9 * hw); xe = Math.max(xt - a * cb / r, xpe + 1);
      yp = (x) => x <= xpe ? hw : x >= xe ? Math.max(0, ye - (x - xe) / mdn) : Math.sqrt(Math.max(0, hw * hw - (hw * hw - ye * ye) * (x - xpe) / (xe - xpe)));
    }
    const d15 = +P.d15, flt = { ret: d15 / D85B, perm: d15 / D15B }; flt.ok = flt.ret <= 4 && flt.perm >= 4;
    return { H, mu, mdn, Bc, beach, ht, hw, xu, xc1, xc2, xt, xb, xpe, xl, xr, s, W, yg, yp, xe, ye, a, drain, kr, r, kx, keff, xF, dd, y0, q, flt, phOK: drain ? flt.ok : ye <= YE0, beta };
  }
  // чөлөөт өндөр: аадрын нэмэгдэл + салхины түрэлт + долгионы өгсөлт + 0.5 м нөөц (сургалтын утга)
  function freeboard(S_) {
    const cl = CL[P.clim] || CL.gobi, Ah = +P.Atsf * 1e4, Ab = Math.min(0.9 * Ah, 2 * Math.sqrt(Ah) * S_.beach), Ap = Ah - Ab, dh = cl[3] / 1000 * CATCH * Ah * 0.8 / Ap;
    const F = Math.sqrt(Ap) / 1000, Uk = +P.U * 3.6, Hw = Math.max(0.1, 0.032 * Math.sqrt(Uk * F) + 0.763 - 0.271 * F ** 0.25), Sw = Uk * Uk * F / (63000 * 3);
    const Lr = S_.beach - (dh + Sw) / BS, onDam = Lr <= 0, xi = Math.min(2, (onDam ? 1 / S_.mu : BS) / Math.sqrt(0.05)), R = xi * Hw, req = dh + Sw + R + 0.5, av = S_.H - S_.hw, mg = av - req;
    return { Ah, Ab, Ap, dh, F, Hw, Sw, Lr, onDam, xi, R, req, av, mg, Pst: cl[3], Ld: 2 * Math.sqrt(Ah), ok: mg >= 0 && Lr >= LMIN };
  }
  function waterBal(t, S_, f) {
    const cl = CL[P.clim] || CL.gobi, Ah = f.Ah, Ap = f.Ap, Ab = f.Ab, rain = cl[1] / 1000 * Ah * 0.6, evap = cl[2] / 1000 * (0.75 * Ap + 0.25 * Ab);
    const solids = t.Qs * HRS, lock = solids * ((GS / RHOD - 1) / GS) * 0.95, slurryW = t.Wu * HRS, damS = S_.q * f.Ld * YS, base = KB * Ap * YS, seep = base + (S_.drain ? 0 : damS), seepR = S_.drain ? damS : 0;
    const decant = Math.max(0, slurryW + rain - evap - lock - base - damS), retTh = t.Qo * HRS, ret = decant + retTh + seepR;
    const rom = t.Qs / 0.08 * HRS, romW = rom * 0.04, prodW = rom * 0.7 * 0.09, rejW = rom * 0.18 * 0.12; // шлам ≈ ROM-ийн 8 %
    const makeup = Math.max(0, prodW + rejW + lock + evap + seep - rain - romW);
    return { cl, Ah, Ap, Ab, rain, evap, solids, lock, slurryW, damS, base, seep, seepR, decant, retTh, ret, rom, romW, prodW, rejW, makeup, spec: makeup / rom, recyc: ret / Math.max(1, ret + makeup) * 100 };
  }
  const Ql = (S_, f) => S_.q * f.Ld * 1000; // далангаар шүүрэх нийт урсгал, л/с
  function build() {
    const S_ = sec, sh = (pts) => { const s = new T.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const g = new T.ExtrudeGeometry(s, { depth: 2 * ZF, bevelEnabled: false }); g.translate(0, 0, -ZF); return g; };
    const W2 = (x, y) => { const w = S_.W(x, y); return [w[0], w[1]]; };
    [damMesh, tlMesh, pondMesh, drMesh].forEach((m) => { if (m) { X.g.remove(m); m.geometry.dispose(); } }); drMesh = null;
    damMesh = new T.Mesh(sh([W2(S_.xu, 0), W2(S_.xc1, S_.H), W2(S_.xc2, S_.H), W2(S_.xt, 0)]), damM); X.g.add(damMesh); X.tag(damMesh, `Далан H = ${S_.H} м, доод налуу ${S_.mdn}:1`);
    tlMesh = new T.Mesh(sh([W2(S_.xl, 0), W2(S_.xu, 0), W2(S_.xb, S_.ht), W2(S_.xpe, S_.hw), W2(S_.xpe - 6, S_.hw - 2), W2(S_.xl, S_.hw - 2)]), tlM); X.g.add(tlMesh); X.tag(tlMesh, "Хаягдал (шлам) — хөвөө");
    pondMesh = new T.Mesh(sh([W2(S_.xl, S_.hw - 2), W2(S_.xpe - 6, S_.hw - 2), W2(S_.xpe, S_.hw), W2(S_.xl, S_.hw)]), pondM); pondMesh.position.y = 0.005; X.g.add(pondMesh); X.tag(pondMesh, "Тунгалаг усны цөөрөм");
    if (S_.drain) { drMesh = new T.Mesh(sh([W2(S_.xF, 0), W2(S_.xt + 4, 0), W2(S_.xt + 4, 1.2), W2(S_.xF, 1.2)]), drM); drMesh.position.z = 0.002; X.g.add(drMesh); X.tag(drMesh, `Хормойн дренаж (шүүлтүүр D15 = ${P.d15} мм)`); }
    const p = []; for (let k = 0; k < 80; k++) { const x = lerp(S_.xpe, S_.drain ? S_.xF : S_.xt, k / 79); p.push(S_.W(x, S_.yp(x), ZF + 0.02)); } phr.set(p);
    const bw = S_.W(S_.xpe - 20, S_.hw, 0); barge.position.set(bw[0], bw[1] + 0.03, 0);
    const px = [S_.xc2 - 2, S_.xc2 + 0.3 * S_.mdn * S_.H, S_.xc2 + 0.6 * S_.mdn * S_.H, S_.xc2 + 0.85 * S_.mdn * S_.H];
    px.forEach((x, i) => { const top = S_.yg(x), w = S_.W(x, top / 2, ZF + 0.06); put(pz, i, w[0], w[1], w[2], 1, top * S_.s * VEX, 1); const ww = S_.W(x, S_.yp(x), ZF + 0.06); put(pzw, i, ww[0], ww[1], ww[2]); }); pz.instanceMatrix.needsUpdate = pzw.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NV; i++) { if (!rehab) { hide(veg, i); continue; } const f = ((i * 0.618) % 1), onDam = i % 2 === 0, x = onDam ? lerp(S_.xc2, S_.xt, f) : lerp(S_.xl + 10, S_.xb, f), y = onDam ? S_.yg(x) : S_.yg(x), z = ((i * 0.377) % 1 - 0.5) * 2 * ZF * 0.9, w = S_.W(x, y, z); put(veg, i, w[0], w[1] + 0.06, w[2], 0.8 + (i % 3) * 0.2); } veg.instanceMatrix.needsUpdate = true;
    lblD.set(`Хаягдлын сан ба далан (огтлол, босоо ×${VEX}) — шүүрэлт ${nf(Ql(S_, md.f), 1)} л/с`);
  }
  function recompute() { const t = thick(), S_ = section(), f = freeboard(S_); sec = S_; md = { t, f, wb: waterBal(t, S_, f) }; build(); watM.color.copy(X.col(t.ppm > 1000 ? "#57534e" : t.ppm > 300 ? "#7a8a8a" : "#6b8e9e")); mud.scale.y = clamp(t.Cu / 30, 0.6, 1.8); dirty = true; }
  function setChart() {
    const cv = P.cv;
    if (cv === "wb") { const w = md.wb, k = 1e-3; X.chartCfg({ x: "Усны балансын бүрдэл", y: "мянган м³/жил", type: "line", series: [{ n: "м³" }], lines: [] }); X.plotClear();
      X.bars([["Борoо", +(w.rain * k).toFixed(1), "#38bdf8"], ["ROM чийг", +(w.romW * k).toFixed(1), "#7dd3fc"], ["Нэмэлт ус", +(w.makeup * k).toFixed(1), "#2563eb"], ["Ууршилт", -(w.evap * k).toFixed(1), "#f97316"], ["Сүвэнд", -(w.lock * k).toFixed(1), "#a16207"], ["Шүүрэлт (алдагдал)", -(w.seep * k).toFixed(1), "#78716c"], ["Бүтээгдэхүүн", -((w.prodW + w.rejW) * k).toFixed(1), "#1f2937"], ["Эргэлт", +(w.ret * k).toFixed(1), "#16a34a"]]); return; }
    if (cv === "fb") { const a = [], b = []; X.chartCfg({ x: "Хөвөөний урт, м", y: "Нөөц, м  ·  шүүрэлт, л/с", type: "line", xr: [50, 400], yr: null, series: [{ n: "Чөлөөт өндрийн нөөц (байгаа − шаардлагатай), м", c: "#2563eb" }, { n: "Далангаар шүүрэх урсгал, л/с", c: "#0d9488" }], lines: [{ y: 0, n: "0" }] }); X.plotClear();
      for (let L = 50; L <= 400; L += 25) { const S_ = section(L), f = freeboard(S_); a.push([L, +f.mg.toFixed(3)]); b.push([L, +Ql(S_, f).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    const p1 = [], p2 = []; X.chartCfg({ x: "Флокулянтын тун, г/т", y: "Доод урсгал %  /  дээд урсгал lg(мг/л)×10", type: "line", xr: [0, 60], yr: null, series: [{ n: "Доод урсгалын хатуу, %", c: "#7c2d12" }, { n: "Дээд урсгалын булингар, 10·lg(мг/л)", c: "#0284c7" }], lines: [] }); X.plotClear();
    for (let d = 0; d <= 60; d += 3) { const t = thick(d); p1.push([d, t.Cu]); p2.push([d, 10 * Math.log10(t.ppm)]); } X.plotSet(0, p1); X.plotSet(1, p2);
  }
  const fltTxt = (S_) => S_.drain ? (S_.flt.ok ? "шалгуур хангав" : "шалгуур хангаагүй") : "дренажгүй";
  function drawHM() {
    const c = hm.scr.ctx, W = hm.scr.W, H = hm.scr.H, t = md.t, w = md.wb, f = md.f, S_ = sec; c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, H);
    txt(c, "ХАЯГДАЛ · УС · ДАЛАН", 16, 26, { f: F(24), c: "#fbbf24" }); txt(c, `шүүрэлт ${nf(Ql(S_, f), 1)} л/с`, W - 16, 26, { f: F(22), c: S_.drain ? "#4ade80" : "#fbbf24", a: "right" });
    kv(c, 16, 70, W * 0.47, [["Өргөлтийн хурд / суурьшилт", `${nf(t.RR, 2)} / ${nf(t.vs, 2)} м/ц`, t.RR > t.vs * 0.8 ? "#f87171" : "#4ade80"], ["Доод урсгал", nf(t.Cu, 1) + " % хатуу"], ["Дээд урсгал", nf(t.ppm, 0) + " мг/л", t.ppm > 500 ? "#f87171" : "#e2e8f0"], ["Эргэлтийн ус", nf(w.recyc, 1) + " %"], ["Нэмэлт цэвэр ус", nf(w.spec, 3) + " м³/т ROM"]], 38, 20);
    kv(c, W * 0.52, 70, W * 0.45, [["Борoо / ууршилт", `${nf(w.rain / 1e3, 0)} / ${nf(w.evap / 1e3, 0)} мян.м³`], ["Шүүрэлт q (Дарси)", `${nf(S_.q * 86400, 3)} м³/сут·м`], ["Фреатик гарах цэг", S_.drain ? "дренаж" : `налуу дээр ${nf(S_.ye, 1)} м`, S_.drain ? "#4ade80" : S_.ye > 0.5 ? "#f87171" : "#fbbf24"], ["Шүүлтүүр", fltTxt(S_), S_.drain ? (S_.flt.ok ? "#4ade80" : "#f87171") : "#94a3b8"], ["Чөлөөт өндрийн нөөц", nf(f.mg, 2) + " м", f.ok ? "#4ade80" : "#f87171"]], 38, 20);
    hm.scr.mesh.material.map.needsUpdate = true;
  }
  function thkRows() { const t = md.t; X.row(["Өтгөрүүлэгч", `${nf(t.Qs, 0)} т/ц хатуу, Ø${t.D} м`, `флок ${t.dose} г/т (${nf(t.floc, 2)} кг/ц)`, `RR ${nf(t.RR, 2)} м/ц ≤ v ${nf(t.vs, 2)}`, `доод ${nf(t.Cu, 1)} %, дээд ${nf(t.ppm, 0)} мг/л`, t.RR > t.vs * 0.8 ? "булингартай — талбай/тун нэмэх" : "хэвийн"]); X.step(0); }
  function wbRows() { const w = md.wb, k = (v) => nf(v / 1e3, 0); X.row(["Усны баланс (жил)", `ROM ${nf(w.rom / 1e6, 2)} сая т`, `орох: борoо ${k(w.rain)} + ROM ${k(w.romW)}`, `гарах: ууршилт ${k(w.evap)}, сүв ${k(w.lock)}, шүүрэлт ${k(w.seep)}`, `эргэлт ${k(w.ret)} мян.м³ (${nf(w.recyc, 0)} %)`, `нэмэлт ${k(w.makeup)} мян.м³ = ${nf(w.spec, 3)} м³/т`]); X.step(1); setChart(); }
  function piezoRows() { const S_ = sec, r = rng(seed ^ (++piez) * 911), px = [S_.xc2 - 2, S_.xc2 + 0.3 * S_.mdn * S_.H, S_.xc2 + 0.6 * S_.mdn * S_.H, S_.xc2 + 0.85 * S_.mdn * S_.H];
    px.forEach((x, i) => { const h = Math.max(0, S_.yp(x) + 0.15 * r.g()); X.row([`Пьезометр П-${i + 1}`, `x = ${nf(x - S_.xt, 0)} м (хормойгоос)`, `газар ${nf(S_.yg(x), 1)} м`, `ус ${nf(h, 2)} м`, `u = ${nf(h * GW_, 0)} кПа`, h > 0.7 * S_.yg(x) ? "өндөр — шалгах" : "хэвийн"]); }); X.step(2); }
  function summary() {
    const t = md.t, w = md.wb, f = md.f, S_ = sec, Q = Ql(S_, f);
    const sc = Math.min(100, 20 + (S_.phOK ? 25 : 5) + (f.ok ? 15 : 3) + (t.RR <= t.vs * 0.8 ? 10 : 3) + (w.recyc >= 70 ? 10 : 3) + (piez ? 10 : 0) + (rehab ? 10 : 0));
    X.result(`<b>Фреатик шугам:</b> ${S_.drain ? `Козени парабол y₀ = ${nf(S_.y0, 2)} м, шугам хормойн дренажид орно` : `Казагранде — доод налуу дээр ${nf(S_.ye, 1)} м өндөрт гарна (${S_.phOK ? "≤" : ">"} ${YE0} м)`}; Дарсигаар q = ${nf(S_.q * 86400, 3)} м³/сут·м, далангийн ${nf(f.Ld, 0)} м уртаар ${nf(Q, 1)} л/с — ${S_.drain ? "дренажаар цуглуулж эргэлтэд буцаана" : "хормой ба налуугаар гарч алдагдана"}. ` +
      `<b>Шүүлтүүр:</b> ${S_.drain ? `D15F/D85B = ${nf(S_.flt.ret, 1)} (≤ 4), D15F/D15B = ${nf(S_.flt.perm, 1)} (≥ 4) — ${S_.flt.ok ? "хангав" : "хангаагүй"}` : "дренаж сонгоогүй — фреатик шугамыг налуунаас доош буулгахад хормойн дренаж хэрэгтэй"}. ` +
      `<b>Чөлөөт өндөр:</b> байгаа ${nf(f.av, 2)} м, шаардлагатай ${nf(f.req, 2)} м (аадар ${nf(f.dh, 2)} + түрэлт ${nf(f.Sw, 2)} + өгсөлт ${nf(f.R, 2)} + 0.5); аадрын үед хөвөө ${nf(Math.max(0, f.Lr), 0)} м үлдэнэ (≥ ${LMIN} м) — ${f.ok ? "хангав" : "хангаагүй"}. ` +
      `<b>Өтгөрүүлэгч:</b> доод урсгал ${nf(t.Cu, 1)} %, дээд урсгал ${nf(t.ppm, 0)} мг/л. <b>Ус:</b> эргэлт ${nf(w.recyc, 0)} %, нэмэлт цэвэр ус ${nf(w.spec, 3)} м³/т ROM (${w.cl[0].split(":")[0]}). <b>Оноо ${sc}/100</b>`);
  }
  function phrRows() {
    const S_ = sec, f = md.f;
    X.row(["Фреатик шугам", `k_x 10^${P.lk} м/с, k_x/k_z ${S_.kr}`, `h ${nf(S_.hw, 1)} м, d′ ${nf(S_.dd, 0)} м`, S_.drain ? `Козени y₀ ${nf(S_.y0, 2)} м` : `Казагранде a ${nf(S_.a, 1)} м, гарах ${nf(S_.ye, 1)} м`, `q ${nf(S_.q * 86400, 3)} м³/сут·м, Q ${nf(Ql(S_, f), 1)} л/с`, S_.drain ? "дренажид орно" : S_.phOK ? "налуунд бараг хүрэхгүй" : "налуу дээр гарна — дренаж"]);
    X.row(["Шүүлтүүр (Терцаги)", `D15F ${P.d15} мм`, `D85B ${D85B}, D15B ${D15B} мм`, `D15F/D85B ${nf(S_.flt.ret, 1)} (≤ 4)`, `D15F/D15B ${nf(S_.flt.perm, 1)} (≥ 4)`, !S_.drain ? "дренаж сонгоогүй" : S_.flt.ok ? "хангав" : S_.flt.ret > 4 ? "хэт бүдүүн — шороо угаагдана" : "хэт нарийн — ус нэвтрүүлэхгүй"]);
    X.step(3); summary();
  }
  function fbRows() {
    const f = md.f; X.row(["Чөлөөт өндөр", `аадар ${f.Pst} мм → Δh ${nf(f.dh, 2)} м`, `долгион H ${nf(f.Hw, 2)} м (F ${nf(f.F, 2)} км), R ${nf(f.R, 2)} м`, `түрэлт ${nf(f.Sw, 3)} м`, `шаардлагатай ${nf(f.req, 2)} / байгаа ${nf(f.av, 2)} м`, f.mg >= 0 ? "хангав" : "дутуу — хөвөөг уртасгах/далан өндөрлөх"]);
    X.row(["Хөвөө (аадрын үед)", `${P.beach} м → ${nf(Math.max(0, f.Lr), 0)} м`, `цөөрөм ${nf(f.Ap / 1e4, 0)} га`, `хөвөө ${nf(f.Ab / 1e4, 0)} га`, f.onDam ? "цөөрөм далан хүрнэ — өгсөлт далангийн налуу дээр" : "долгион хөвөөн дээр унтарна", f.Lr >= LMIN ? "хангав" : `< ${LMIN} м`]);
    X.step(4); summary();
  }
  function rehabRows() { rehab = true; build(); const A = +P.Atsf * 1e4, sub = A * 0.3, top = A * 0.2; X.row(["Нөхөн сэргээлт", `${P.Atsf} га`, `хөрсний доод давхарга 0.3 м: ${nf(sub / 1e3, 0)} мян.м³`, `үржил шимт 0.2 м: ${nf(top / 1e3, 0)} мян.м³`, `үр ${nf(+P.Atsf * 25, 0)} кг (25 кг/га)`, "техникийн → биологийн үе шат"]); X.step(5); summary(); }
  const I = {
    title: "Нүүрсний хаягдал: шламын өтгөрүүлэгч, усны баланс, эргэлтийн ус, далангийн шүүрэлт ба чөлөөт өндөр",
    goal: "Угаах үйлдвэрийн шламыг <b>өтгөрүүлэгчээр</b> (флокулянтын тун, өргөлтийн хурд, доод урсгалын нягт) боловсруулж <b>хаягдлын санд</b> хадгалах: Монголын нөхцөлд (Говь ба төв бүсийн борoо/ууршилт) <b>жилийн усны баланс</b>, эргэлтийн усны хувь ба м³/т цэвэр усны зарцуулалтыг тооцох; далан доторх <b>фреатик шугамыг</b> (Козени/Казагранде, анизотропи) байгуулж пьезометрээр шалгах; <b>Дарсигаар</b> далангаар шүүрэх урсгалыг тооцож, хормойн дренаж ба түүний <b>шүүлтүүрийн шалгуурыг</b> (Терцаги) үнэлэх; аадар, долгионоор <b>чөлөөт өндөр ба хөвөөний уртыг</b> шалгаж, <b>нөхөн сэргээлтийн</b> эзэлхүүнийг гаргах.",
    kit: ["Хурдан тунгаах өтгөрүүлэгч Ø20–60 м, флокулянт бэлтгэх төхөөрөмж", "Доод урсгалын насос, хаягдлын шугам", "Хаягдлын сан: шороон далан, хөвөө, тунгалаг усны цөөрөм, хөвөгч насос", "Босоо хоолойт пьезометрүүд П-1…П-4", "Хормойн дренаж, шүүрэлтийн V-хэлбэрийн хэмжүүр (weir)", "Цаг уурын станц (хур тунадас, ууршилт, салхи)", "Шүүрэлтийн коэффициентийн туршилт, ширхэглэлийн шинжилгээ (шүүлтүүр)"],
    theory: "<p><b>Өтгөрүүлэгч:</b> өргөлтийн хурд RR = Q<sub>дээд</sub>/A нь флокулжсон бөөгнөрлийн суурьших хурднаас бага байх ёстой (RR ≤ 0.8·v<sub>s</sub>); флокулянт v<sub>s</sub> ба доод урсгалын хатуу C<sub>u</sub>-г өсгөнө. Ус: W<sub>тэжээл</sub> = S(100 − C<sub>f</sub>)/C<sub>f</sub>, W<sub>доод</sub> = S(100 − C<sub>u</sub>)/C<sub>u</sub>, Q<sub>дээд</sub> = W<sub>тэжээл</sub> − W<sub>доод</sub>.</p>" +
      "<p><b>Усны баланс:</b> орох (хур тунадас × урсацын коэфф., ROM-ийн чийг, нэмэлт ус) = гарах (цөөрөм ба хөвөөний ууршилт, сүвэнд түгжигдэх ус e/G<sub>s</sub> м³/т, шүүрэлт, бүтээгдэхүүн ба чулуулгийн чийг) + хуримтлал. Эргэлтийн ус = өтгөрүүлэгчийн дээд урсгал + цөөрмөөс буцаах ус + дренажаар цуглуулсан шүүрэлт. Говьд ууршилт хур тунадаснаас ~20 дахин их — хөвөөг урт, цөөрмийг жижиг байлгаж усыг хэмнэнэ.</p>" +
      "<p><b>Фреатик шугам ба шүүрэлт:</b> анизотропийг x<sub>t</sub> = x√(k<sub>z</sub>/k<sub>x</sub>), k′ = √(k<sub>x</sub>k<sub>z</sub>) хувиргалтаар тооцно. Хормойн дренажтай — Козени парабол y² = y₀² + 2y₀x′, y₀ = √(d² + h²) − d, q = k′y₀; дренажгүй — Казагранде: a = d/cosβ − √(d²/cos²β − h²/sin²β), q = k′a·sin²β (β &gt; 30° бол суурь парабол + Δa засвар). Фреатик шугам доод налуу дээр гарвал (шүүрэлтийн нүүр) налууг элэгдүүлдэг тул хормойн дренажаар доош буулгана. Шүүлтүүр (Терцаги): D15<sub>F</sub>/D85<sub>B</sub> ≤ 4 (барих), D15<sub>F</sub>/D15<sub>B</sub> ≥ 4 (нэвчүүлэх).</p>" +
      "<p><b>Чөлөөт өндөр:</b> F<sub>шаард</sub> = Δh<sub>аадар</sub> + S<sub>салхи</sub> + R + 0.5 м; Δh = P·A<sub>хурах</sub>·C/A<sub>цөөрөм</sub>; долгион H = 0.032√(UF) + 0.763 − 0.271F<sup>¼</sup> (Стивенсон–Молитор, U км/ц, F км); өгсөлт R = ξH, ξ = tanα/√(H/L₀) (Хант); түрэлт S = U²F/(63000·D). Аадрын үед хөвөөний үлдэх урт ≥ 50 м. Огтлол босоо тэнхлэгээр ×2.2 томруулсан; материалын бүх утга — сургалтын утга, далан нэгэн төрлийн гэж үзсэн.</p>",
    safety: "Өтгөрүүлэгчийн гүүр, хаягдлын шугамын дагуу хашлага, аврах цагираг; цөөрөм ба шламын хөвөө рүү ганцаараа гарахгүй (живэх аюул); далангийн хормойд булингартай шүүрэлт, шүүрэлтийн нүүр, нуралт, цууралт илэрвэл шууд мэдээлж хөдөлгөөнийг хязгаарлана; флокулянт асгарвал маш гулгамтгай; пьезометр, дренажийн хэмжүүр уншихдаа далангийн налуу дээр хамгаалах гутал, бэхэлгээ.",
    steps: ["Шламын ачаалал, флокулянт, өтгөрүүлэгчийн хэмжээг тохируулж өргөлтийн хурдыг шалгана", "Уур амьсгал, сангийн талбайгаар жилийн усны баланс, эргэлтийн усыг тооцно", "Пьезометрээр фреатик түвшинг хэмжиж загвартай тулгана", "Фреатик шугам, Дарсигийн шүүрэлтийг тооцож, дренаж ба шүүлтүүрийн шалгуурыг шалгана", "Аадар, долгионоор чөлөөт өндөр ба хөвөөний уртыг шалгана", "Нөхөн сэргээлтийн давхаргын эзэлхүүнийг тооцно"],
    params: [
      { k: "Qs", n: "Шламын хатуу хэсэг", u: "т/ц", min: 10, max: 120, step: 5, v: 45 },
      { k: "dose", n: "Флокулянтын тун", u: "г/т", min: 0, max: 60, step: 1, v: 20 },
      { k: "Dth", n: "Өтгөрүүлэгчийн диаметр", u: "м", min: 20, max: 60, step: 2, v: 36 },
      { k: "clim", n: "Уур амьсгал", opts: Object.keys(CL).map((k) => [k, CL[k][0]]), v: "gobi" },
      { k: "Atsf", n: "Хаягдлын сангийн талбай", u: "га", min: 30, max: 300, step: 10, v: 120 },
      { k: "H", n: "Далангийн өндөр", u: "м", min: 10, max: 40, step: 1, v: 24 },
      { k: "md", n: "Доод налуу (H:V)", min: 2.0, max: 4.0, step: 0.1, v: 2.5 },
      { k: "beach", n: "Хөвөөний урт", u: "м", min: 50, max: 400, step: 10, v: 150 },
      { k: "drain", n: "Хормойн дренаж (шүүлтүүр)", bool: true, v: false },
      { k: "lk", n: "Шүүрэлтийн коэфф. lg k_x", u: "м/с", min: -8, max: -4, step: 0.1, v: -6 },
      { k: "kr", n: "Анизотропи k_x/k_z", min: 1, max: 16, step: 0.5, v: 4 },
      { k: "d15", n: "Шүүлтүүрийн D15", u: "мм", min: 0.02, max: 3, step: 0.01, v: 0.5 },
      { k: "U", n: "Тооцооны салхи", u: "м/с", min: 10, max: 35, step: 1, v: 25 },
      { k: "cv", n: "График", opts: [["wb", "Усны баланс"], ["fb", "Хөвөө ↔ чөлөөт өндөр, шүүрэлт"], ["thk", "Өтгөрүүлэгч ↔ флокулянт"]], v: "wb" },
    ],
    actions: [{ k: "run", n: "Өтгөрүүлэгч, насос ажиллуулах", icon: "play", pri: true }, { k: "thk", n: "Өтгөрүүлэгчийг шалгах", icon: "search" }, { k: "wb", n: "Жилийн усны баланс", icon: "drop" }, { k: "pz", n: "Пьезометр унших", icon: "eye" }, { k: "phr", n: "Фреатик шугам ба шүүлтүүр", icon: "check" }, { k: "fb", n: "Чөлөөт өндөр, хөвөө", icon: "info" }, { k: "rh", n: "Нөхөн сэргээлт", icon: "plus" }],
    chart: { x: "", y: "м³", type: "line", series: [{ n: "" }] },
    cols: ["Объект", "Оролт", "Утга 1", "Утга 2", "Утга 3", "Дүгнэлт"],
    view: { pos: [0.4, 7.8, 12.4], target: [0.6, 1.0, 0] },
    reset() { seed = newSeed(); run = false; piez = 0; rehab = false; recompute(); setChart(); X.result(null); X.act("run", { n: "Өтгөрүүлэгч, насос ажиллуулах", on: false }); },
    onParam(k) { if (k !== "cv") recompute(); setChart(); },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Өтгөрүүлэгч, насос ажиллуулах", on: run }); }
      else if (k === "thk") thkRows(); else if (k === "wb") wbRows(); else if (k === "pz") piezoRows(); else if (k === "phr") phrRows(); else if (k === "fb") fbRows(); else if (k === "rh") rehabRows();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); ph += dt; rake.rotation.y += dt * (run ? 0.6 : 0); barge.rotation.y = Math.sin(ph * 0.7) * 0.1;
      if (dirty && gHM(dt)) { dirty = false; drawHM(); }
    },
    read() { const t = md.t, w = md.wb, f = md.f, S_ = sec; return [["Өргөлтийн хурд / v_s", `${nf(t.RR, 2)} / ${nf(t.vs, 2)}`, "м/ц"], ["Доод урсгалын хатуу", nf(t.Cu, 1), "%"], ["Дээд урсгалын булингар", nf(t.ppm, 0), "мг/л"], ["Эргэлтийн усны хувь", nf(w.recyc, 1), "%"],
      ["Нэмэлт цэвэр ус", nf(w.spec, 3), "м³/т ROM"], ["Ууршилт / борoо", `${nf(w.evap / 1e3, 0)} / ${nf(w.rain / 1e3, 0)}`, "мян.м³/жил"], ["Далангаар шүүрэлт", nf(Ql(S_, f), 2), "л/с"], ["Фреатик гарах өндөр", S_.drain ? "дренаж" : nf(S_.ye, 2), S_.drain ? "" : "м"], ["Чөлөөт өндрийн нөөц", nf(f.mg, 2), "м"]]; },
    busy: () => false,
    snap: () => ({ seed, run, piez, rehab }),
    load(s) { if (!s) return; seed = (+s.seed >>> 0) || seed; run = !!s.run; piez = num(s.piez, 0, 1e4, 0) | 0; const rh = !!s.rehab; if (rh !== rehab || !sec) { rehab = rh; recompute(); } setChart(); X.act("run", { n: run ? "Зогсоох" : "Өтгөрүүлэгч, насос ажиллуулах", on: run }); },
    dispose() { [damMesh, tlMesh, pondMesh, drMesh].forEach((m) => m && m.geometry.dispose()); damM.dispose(); tlM.dispose(); pondM.dispose(); drM.dispose(); },
  };
  return I;
};

/* ======================= twin — дижитал ихэр: ээлжийн динамик, OEE, мэдрэгчийн гажиг илрүүлэх ======================= */
M.twin = (X) => {
  const P = X.p, low = isLow();
  const U = [["ROM тэжээгч", 40, 30], ["Бутлуур", 30, 60], ["Шигшүүр", 50, 40], ["DMC хэлхээ", 60, 45], ["Флотац", 45, 35], ["Ачилтын тууз", 70, 25]]; // нэр, MTBF ц, MTTR мин — сургалтын утга
  const AN = { none: "Гажиггүй (суурь)", drift: "Нягт хэмжигчийн шилжилт", bear: "Бутлуурын холхивч халах", chute: "Шигшүүрийн юүлүүр бөглөрөх" };
  const SN = ["Бүтээгдэхүүний үнс (онлайн анализатор)", "Бутлуурын холхивчийн T", "Туузны жин"], SIG = [0.45, 0.6, 0.03];
  const NT = 720, TR0 = 120, TRI = 240, TRAIN = 1800; // галт тэрэг ≈ 26 вагон × 70 т — сургалтын утга
  /* ---- 3D ---- */
  slab(X, 15.6, 6.8);
  const rom = X.lathe([[0.01, 0], [1.2, 0], [0.01, 1.1]], own(X, "#2a2622", { r: 0.9 }), { seg: 24 }); X.add(rom, -6.7, 0.08, -1.6); X.tag(rom, "ROM овоолго");
  const cr = X.rbox(1.0, 0.9, 0.9, 0.06, "#475569", { m: 0.4 }); X.add(cr, -5.3, 0.08, -0.3); X.tag(cr, "Тэжээгч + бутлуур (холхивчийн T мэдрэгч)");
  const c1 = conveyor(X, [[-5.3, 0.95, -0.3], [-3.6, 2.6, -0.3]], 0.42);
  const bin = X.cyl(0.6, 0.6, 2.4, own(X, "#cbd5e1", { m: 0.4, op: 0.45, side: true }), { open: true }); X.add(bin, -3.2, 0.5, -0.3); const binF = X.cyl(0.57, 0.57, 2.3, own(X, "#1c1d20", { r: 0.8 })); X.add(binF, -3.2, 0.52, -0.3); X.tag(bin, "Зохицуулах бункер (surge bin)");
  frame(X, -3.8, -2.6, -0.9, 0.3, 0.5, { c: "#1d4ed8" });
  const c2 = conveyor(X, [[-3.2, 0.45, 0.4], [-1.4, 1.6, 0.4]], 0.42);
  const bld = X.box(3.4, 2.2, 2.2, own(X, "#94a3b8", { m: 0.2, op: 0.3, side: true })); X.add(bld, 0.4, 0.08, -0.3); X.tag(bld, "Угаах байр: шигшүүр, DMC, флотац (ил хана)");
  const scrM = X.box(1.0, 0.08, 0.8, "#64748b", { m: 0.6 }); scrM.rotation.z = -0.2; X.add(scrM, -0.6, 1.5, -0.3);
  const dmc = X.lathe([[0.02, 0], [0.1, 0], [0.28, 0.8], [0.28, 1.3], [0.02, 1.31]], "#e2e8f0", { m: 0.5 }); dmc.rotation.z = 1.4; X.add(dmc, 0.5, 1.2, -0.6);
  solid(X, [boxG(0.5, 0.6, 0.6, 1.2, 0.08, 0.3), boxG(0.5, 0.6, 0.6, 1.75, 0.08, 0.3)], "#a8a29e", { m: 0.3 });
  const c3 = conveyor(X, [[2.2, 0.9, -0.3], [4.6, 2.0, -1.2]], 0.42);
  const pile = X.lathe([[0.01, 0], [1.1, 0], [0.01, 1.0]], own(X, "#111214", { r: 0.7 }), { seg: 24 }); X.add(pile, 5.3, 0.08, -1.3); X.tag(pile, "Бүтээгдэхүүний овоолго");
  const c4 = conveyor(X, [[5.6, 0.3, -0.5], [6.6, 3.15, 1.0]], 0.4); X.add(X.box(16, 0.04, 0.7, "#57534e", { r: 0.8 }), 0, 0.08, 1.4); const silo = X.cyl(0.5, 0.5, 1.6, "#64748b", { m: 0.4 }); X.add(silo, 6.6, 1.2, 1.4); X.tag(silo, "Вагон ачих бункер");
  const NW = 6, wag = imesh(X, new T.BoxGeometry(0.86, 0.4, 0.5), own(X, "#7c2d12", { m: 0.4 }), NW), wagL = imesh(X, new T.BoxGeometry(0.78, 0.14, 0.42), own(X, "#141518", { r: 0.8 }), NW);
  const bea = imesh(X, new T.SphereGeometry(0.11, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 6), BP = [[-5.3, 1.25, -0.3], [-5.0, 1.25, -0.3], [-0.6, 2.45, -0.3], [0.5, 2.45, -0.6], [1.5, 2.45, 0.4], [4.6, 2.3, -1.2]];
  BP.forEach((p, i) => { put(bea, i, p[0], p[1], p[2]); bea.setColorAt(i, X.col("#22c55e")); }); bea.instanceMatrix.needsUpdate = true; bea.instanceColor.needsUpdate = true;
  const hm = board(X, 7.2, 2.6, 2.4, { at: [0.2, 0.08, -3.1], px: 1280 });
  X.label("Бункер", [-3.2, 3.3, -0.3]); X.label("Угаах байр", [0.4, 2.8, -0.3]); X.label("Ачилт", [6.0, 3.4, 1.4]);
  const NL = low ? 150 : 320, B = lumps(X, NL, { seed: 25 }), seg = new Int8Array(NL);
  /* ---- загвар (минутын алхам) ---- */
  const H = { thr: new Float32Array(NT + 1), bin: new Float32Array(NT + 1), fa: new Float32Array(NT + 1), pa: new Float32Array(NT + 1), z: [new Float32Array(NT + 1), new Float32Array(NT + 1), new Float32Array(NT + 1)], al: new Int8Array(NT + 1) };
  let seed = 1, S = null, run = false, accT = 0, accL = 0, dirty = true, ph = 0; const gHM = gate(5);
  function init() {
    const r = rng(seed), rel = +P.rel;
    S = { r, t: 0, rom: 3000, bin: +P.binC * 0.5, stock: 1500, fa: 32, down: new Float32Array(6), cause: new Int8Array(6), dmin: new Float32Array(6), next: U.map((u) => -Math.log(1 - r() * 0.999) * u[1] * 60 * rel), truck: 0,
      ton: 150 + r() * 330, an: P.an, anOn: false, anFix: false, det: -1, fa_: 0, alarms: [], falseA: 0, ew: [0, 0, 0], cp: [0, 0, 0], cm: [0, 0, 0], latch: [0, 0, 0], bias: 0, Tb: 50,
      fed: 0, prod: 0, spec: 0, run: 0, ideal: 0, short: 0, trains: 0, aCum: 0, stopped: 0, tripped: false };
    H.thr.fill(0); H.bin.fill(0); H.fa.fill(0); H.pa.fill(0); H.z.forEach((a) => a.fill(0)); H.al.fill(0); X.plotClear(); setChart(); dirty = true;
  }
  const upAll = (a, b) => { for (let k = a; k <= b; k++) if (S.down[k] > 0) return false; return true; };
  function detect(i, z, t) {
    const m = P.det, L = +P.L; let a = false;
    if (m === "sh") a = Math.abs(z) > L;
    else if (m === "ew") { S.ew[i] = 0.2 * z + 0.8 * S.ew[i]; a = Math.abs(S.ew[i]) > L * Math.sqrt(0.2 / 1.8); }
    else { S.cp[i] = Math.max(0, S.cp[i] + z - 0.5); S.cm[i] = Math.max(0, S.cm[i] - z - 0.5); a = S.cp[i] > 1.6 * L || S.cm[i] > 1.6 * L; if (a) { S.cp[i] = 0; S.cm[i] = 0; } }
    if (!a || t < S.latch[i]) return false; S.latch[i] = t + 15;
    const own_ = (S.an === "drift" && i === 0) || (S.an === "bear" && i === 1) || (S.an === "chute" && i === 2), real = own_ && S.anOn && !S.anFix;
    S.alarms.push([t, i, real]); if (S.alarms.length > 40) S.alarms.shift();
    if (real) { if (S.det < 0) S.det = t - S.ton; S.anFix = true; if (S.an === "bear") { S.down[1] = 20; S.cause[1] = 2; } else if (S.an === "chute") { S.down[2] = 10; S.cause[2] = 2; } else S.bias = 0; }
    else S.falseA++;
    return true;
  }
  function step() {
    const t = S.t, r = S.r, Fn = +P.F / 60, cap = +P.binC, rel = +P.rel;
    // гэмтэл ба засвар
    for (let k = 0; k < 6; k++) { if (S.down[k] > 0) { S.down[k] -= 1; S.dmin[k] += 1; if (S.down[k] <= 0) { S.down[k] = 0; S.next[k] = t - Math.log(1 - r() * 0.999) * U[k][1] * 60 * rel; } } else if (t >= S.next[k]) { S.down[k] = U[k][2] * (0.5 + r()); S.cause[k] = 1; } }
    // түүхий эд: ачааны машин, AR(1) үнс
    if (t >= S.truck) { S.rom += 220; S.truck = t - Math.log(1 - r() * 0.999) * 220 / (Fn * 1.05); }
    S.fa = 32 + 0.97 * (S.fa - 32) + +P.var * 0.25 * r.g();
    // гажиг
    if (S.an !== "none" && t >= S.ton && !S.anFix) S.anOn = true;
    if (S.anOn && !S.anFix && S.an === "drift") S.bias = 0.0012 * (t - S.ton);
    const load = upAll(0, 1) ? 1 : 0; S.Tb += ((48 + 22 * load) - S.Tb) * 0.08; let Tex = 0; if (S.anOn && !S.anFix && S.an === "bear") Tex = 1.2 * (Math.exp((t - S.ton) / 45) - 1);
    if (S.Tb + Tex > 95 && !S.tripped) { S.tripped = true; S.anFix = true; S.down[1] = 180; S.cause[1] = 3; }
    // урсгал
    const crush = upAll(0, 1) && S.rom > 0 ? Math.min(Fn * 1.15, S.rom, cap - S.bin) : 0; S.rom -= crush; S.bin += crush;
    const chute = S.anOn && !S.anFix && S.an === "chute", blk = chute ? Math.min(1, ((t - S.ton) / 90) ** 2) : 0, plantUp = upAll(2, 5), pf = plantUp ? Math.min(Fn, S.bin) : 0, pfe = pf * (1 - blk); S.bin -= pfe;
    if (blk >= 0.6 && !S.tripped) { S.tripped = true; S.anFix = true; S.down[2] = 60; S.cause[2] = 3; }
    const dRho = -S.bias, Y = clamp(0.95 - 1.15 * S.fa / 100 + 1.2 * dRho, 0.3, 0.9), Ap = 9.0 + 0.25 * (S.fa - 32) + 10 * dRho + 0.35 * r.g(), Apred = 9.0 + 0.25 * (S.fa - 32);
    const pr = pfe * Y; S.stock += pr; S.prod += pr; if (Ap <= +P.Atgt) S.spec += pr; S.aCum += pr * Ap; S.fed += pfe; if (plantUp) S.run += 1; S.ideal += Fn;
    if (t >= TR0 && (t - TR0) % TRI === 0) { const ld = Math.min(S.stock, TRAIN); S.stock -= ld; S.short += TRAIN - ld; S.trains++; }
    // мэдрэгч, ихрийн таамаг, үлдэгдэл z
    const ashM = Ap + 0.2 * r.g(), Tm = S.Tb + Tex + 0.5 * r.g(), Tp = S.Tb, bsM = pfe * 60 * (1 + 0.02 * r.g()), bsP = pf * 60;
    const z = [(ashM - Apred) / SIG[0], (Tm - Tp) / SIG[1], bsP > 1 ? (bsM - bsP) / (SIG[2] * bsP) : 0];
    let al = 0; for (let i = 0; i < 3; i++) if (detect(i, z[i], t)) al |= 1 << i;
    H.thr[t] = pfe * 60; H.bin[t] = S.bin / cap * 100; H.fa[t] = S.fa; H.pa[t] = ashM; for (let i = 0; i < 3; i++) H.z[i][t] = z[i]; H.al[t] = al;
    if (P.cv === "trend") { X.plot(0, t / 60, pfe * 60); X.plot(1, t / 60, S.bin / cap * 1000); } else if (P.cv === "res") { const i = P.an === "bear" ? 1 : P.an === "chute" ? 2 : 0; X.plot(0, t / 60, z[i]); }
    S.t++;
  }
  function kpi() { const A = S.t ? S.run / S.t : 0, Pf = S.run ? Math.min(1, S.fed / (S.run * +P.F / 60)) : 0, Q = S.prod ? S.spec / S.prod : 0; return { A, Pf, Q, OEE: A * Pf * Q, Y: S.fed ? S.prod / S.fed * 100 : 0, Ap: S.prod ? S.aCum / S.prod : 0 }; }
  function setChart() {
    const cv = P.cv;
    if (cv === "trend") { X.chartCfg({ x: "Ээлжийн цаг", y: "т/ц  ·  бункер ‰", type: "line", xr: [0, 12], yr: [0, 1300], series: [{ n: "Тэжээл (туузны жин), т/ц", c: "#2563eb" }, { n: "Бункерийн дүүргэлт ×10, %", c: "#f59e0b" }], lines: [] }); X.plotClear();
      if (S) for (let t = 0; t < S.t; t += 2) { X.plot(0, t / 60, H.thr[t]); X.plot(1, t / 60, H.bin[t] * 10); } return; }
    if (cv === "res") { const i = P.an === "bear" ? 1 : P.an === "chute" ? 2 : 0; X.chartCfg({ x: "Ээлжийн цаг", y: "Үлдэгдэл z = (хэмжсэн − ихэр)/σ", type: "line", xr: [0, 12], yr: [-8, 8], series: [{ n: SN[i], c: "#7c3aed" }], lines: [{ y: +P.L, n: "+L" }, { y: -P.L, n: "−L" }].concat(S && S.an !== "none" ? [{ x: S.ton / 60, n: "гажиг эхлэв" }] : []) }); X.plotClear();
      if (S) for (let t = 0; t < S.t; t += 2) X.plot(0, t / 60, H.z[i][t]); return; }
    if (cv === "oee") { const k = S ? kpi() : { A: 0, Pf: 0, Q: 0, OEE: 0 }; X.chartCfg({ x: "OEE бүрдэл", y: "%", type: "line", series: [{ n: "%" }], lines: [{ y: 85, n: "дэлхийн жишиг 85 %" }] }); X.plotClear();
      X.bars([["Бэлэн байдал A", +(k.A * 100).toFixed(1), "#2563eb"], ["Гүйцэтгэл P", +(k.Pf * 100).toFixed(1), "#16a34a"], ["Чанар Q", +(k.Q * 100).toFixed(1), "#f59e0b"], ["OEE", +(k.OEE * 100).toFixed(1), "#7c3aed"]]); return; }
    X.chartCfg({ x: "Тоног төхөөрөмж", y: "Зогсолт, мин", type: "line", series: [{ n: "мин" }], lines: [] }); X.plotClear(); if (S) X.bars(U.map((u, k) => [u[0], Math.round(S.dmin[k]), ["#64748b", "#dc2626", "#f59e0b", "#2563eb", "#16a34a", "#7c3aed"][k]]).sort((a, b) => b[1] - a[1]));
  }
  function spark(c, x, y, w, h, arr, lo, hi, col, n) { c.strokeStyle = "#1e293b"; c.strokeRect(x, y, w, h); if (n < 2) return; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); for (let t = 0; t < n; t++) { const px = x + t / NT * w, py = y + h - clamp((arr[t] - lo) / (hi - lo), 0, 1) * h; t ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
  function drawHM() {
    const c = hm.scr.ctx, W = hm.scr.W, Hh = hm.scr.H, k = kpi(), n = S.t; c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, Hh);
    txt(c, "ДИЖИТАЛ ИХЭР · ЭЭЛЖИЙН ХЯНАЛТ", 18, 28, { f: F(26), c: "#fbbf24" }); txt(c, `${String(Math.floor(n / 60) + 8).padStart(2, "0")}:${String(n % 60).padStart(2, "0")} · ${nf(n / 60, 1)} / 12 ц`, W - 18, 28, { f: F(24), c: run ? "#4ade80" : "#94a3b8", a: "right" });
    const tiles = [["OEE", nf(k.OEE * 100, 1) + " %", k.OEE > 0.75 ? "#4ade80" : "#fbbf24"], ["A · P · Q", `${nf(k.A * 100, 0)}·${nf(k.Pf * 100, 0)}·${nf(k.Q * 100, 0)} %`, "#e2e8f0"], ["Боловсруулсан", nf(S.fed, 0) + " т", "#e2e8f0"], ["Бүтээгдэхүүн", `${nf(S.prod, 0)} т · ${nf(k.Ap, 2)} %`, "#e2e8f0"], ["Галт тэрэг", `${S.trains} · дутуу ${nf(S.short, 0)} т`, S.short > 0 ? "#f87171" : "#4ade80"], ["Сэрэмжлүүлэг", `${S.alarms.length} (хуурамч ${S.falseA})`, S.falseA > 2 ? "#f87171" : "#e2e8f0"]];
    tiles.forEach((tl, i) => { const x = 18 + (i % 3) * (W * 0.16), y = 56 + ((i / 3) | 0) * 78; c.fillStyle = "#111a2e"; rr(c, x, y, W * 0.155, 70, 8); c.fill(); txt(c, tl[0], x + 10, y + 20, { f: F(17, 600), c: "#94a3b8", mw: W * 0.14 }); txt(c, tl[1], x + 10, y + 50, { f: F(21), c: tl[2], mw: W * 0.14 }); });
    U.forEach((u, i) => { const y = 230 + i * 30, dn = S.down[i] > 0; c.fillStyle = dn ? (S.cause[i] === 2 ? "#f59e0b" : "#ef4444") : "#22c55e"; c.beginPath(); c.arc(30, y, 9, 0, TAU); c.fill(); txt(c, `${u[0]} ${dn ? "— зогссон " + Math.ceil(S.down[i]) + " мин" : ""}`, 48, y, { f: F(18, 600), c: "#e2e8f0", mw: W * 0.42 }); });
    const gx = W * 0.5, gw = W * 0.48, gh = (Hh - 80) / 3;
    [["Тэжээл, т/ц", H.thr, 0, 1300, "#38bdf8"], ["Бүтээгдэхүүний үнс, % (зорилт " + P.Atgt + ")", H.pa, 6, 14, "#f97316"], [`z: ${SN[P.an === "bear" ? 1 : P.an === "chute" ? 2 : 0]}`, H.z[P.an === "bear" ? 1 : P.an === "chute" ? 2 : 0], -8, 8, "#a78bfa"]].forEach((g, i) => {
      const y = 50 + i * (gh + 8); txt(c, g[0], gx, y + 12, { f: F(17, 600), c: "#cbd5e1", mw: gw }); spark(c, gx, y + 24, gw, gh - 24, g[1], g[2], g[3], g[4], n);
      if (i === 2) { const L = +P.L, yy = (v) => y + 24 + (gh - 24) - (v - g[2]) / (g[3] - g[2]) * (gh - 24); c.strokeStyle = "#f43f5e"; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(gx, yy(L)); c.lineTo(gx + gw, yy(L)); c.moveTo(gx, yy(-L)); c.lineTo(gx + gw, yy(-L)); c.stroke(); c.setLineDash([]); } });
    hm.scr.mesh.material.map.needsUpdate = true;
  }
  function beacons() { for (let i = 0; i < 6; i++) { const dn = S.down[i] > 0; bea.setColorAt(i, X.col(dn ? (S.cause[i] === 2 ? "#f59e0b" : "#ef4444") : "#22c55e")); } bea.instanceColor.needsUpdate = true; }
  function visuals(dt) {
    const f = S.t ? H.thr[Math.max(0, S.t - 1)] / Math.max(1, +P.F) : 0, cOn = upAll(0, 1) && run, pOn = upAll(2, 5) && run && f > 0.01;
    c1.run(cOn ? 1.2 : 0); c2.run(pOn ? 1.2 : 0); c3.run(pOn ? 1.2 : 0); c4.run(run ? 1.0 : 0); [c1, c2, c3, c4].forEach((cv) => cv.tick(dt));
    binF.scale.y = clamp(S.bin / +P.binC, 0.02, 1); pile.scale.set(1, clamp(S.stock / 6000, 0.1, 1.6), 1); rom.scale.set(1, clamp(S.rom / 4000, 0.15, 1.5), 1);
    const tt = S.t - TR0 + (S.t ? accT : 0), tr = tt >= 0 ? (tt % TRI) : -1, off = tr >= 0 && tr < 40 ? tr / 40 * (NW + 2) * 1.0 : 0;
    for (let i = 0; i < NW; i++) { const x = 6.6 - (i + 1) * 1.0 + off, vis = x < 8.2 ? 1 : 0.001, ld = x > 6.6 && vis === 1 ? 1 : 0.001; put(wag, i, x, 0.32, 1.4, vis); put(wagL, i, x, 0.55, 1.4, ld); } wag.instanceMatrix.needsUpdate = wagL.instanceMatrix.needsUpdate = true;
    if (run && (accL += dt * (low ? 8 : 16)) >= 1) { accL = 0; let need = (cOn ? 1 : 0) | (pOn ? 2 : 0); for (let i = 0; i < NL && need; i++) if (!B.on[i]) { const k = need & 1 ? 0 : 1; need &= ~(1 << k); B.on[i] = 1; B.u[i] = 0; seg[i] = k; B.s[i] = 0.05 + (i % 4) * 0.012; } }
    const cs = [c1, c2, c3, c4], on = [cOn, pOn, pOn, run];
    for (let i = 0; i < NL; i++) { if (!B.on[i]) continue; const k = seg[i]; if (on[k]) B.u[i] += dt * 1.2; const p = cs[k].at(B.u[i]); B.x[i] = p.x; B.y[i] = p.y + B.s[i]; B.z[i] = p.z;
      if (B.u[i] >= cs[k].len) { if (k === 0 || k === 3) { B.off(i); continue; } seg[i] = k + 1; B.u[i] = 0; } B.show(i); }
    B.flush();
  }
  function finishShift() { while (S.t < NT) step(); run = false; X.act("run", { n: "Ээлж эхлүүлэх", on: false }); report(); }
  function report() {
    if (!S.t) { X.note("Ээлж эхлээгүй байна — эхлээд «Ээлж эхлүүлэх»"); return; }
    const k = kpi(), d = S.det, an = S.an; let sc = 30 + clamp((k.OEE - 0.5) * 100, 0, 30) + (S.short === 0 ? 10 : 0) - Math.min(15, S.falseA * 3);
    if (an !== "none") sc += d >= 0 ? clamp(30 - d / 3, 5, 30) : 0; else sc += S.falseA === 0 ? 30 : 10; sc = Math.round(clamp(sc, 0, 100));
    const top = U.map((u, i) => [u[0], S.dmin[i]]).sort((a, b) => b[1] - a[1])[0];
    X.row([`Ээлж (seed ${seed})`, `${nf(S.fed, 0)} т`, `${nf(S.prod, 0)} т (${nf(k.Y, 1)} %)`, `${nf(k.Ap, 2)} %`, `OEE ${nf(k.OEE * 100, 1)} %`, an === "none" ? `хуурамч ${S.falseA}` : d >= 0 ? `илрүүлсэн +${Math.round(d)} мин` : S.tripped ? "илрүүлээгүй → осол" : "илрүүлээгүй"]);
    X.result(`<b>OEE = A·P·Q = ${nf(k.A * 100, 1)} % × ${nf(k.Pf * 100, 1)} % × ${nf(k.Q * 100, 1)} % = ${nf(k.OEE * 100, 1)} %</b>. Боловсруулсан ${nf(S.fed, 0)} т, бүтээгдэхүүн ${nf(S.prod, 0)} т (гарц ${nf(k.Y, 1)} %, үнс ${nf(k.Ap, 2)} %), галт тэрэг ${S.trains}, дутуу ачилт ${nf(S.short, 0)} т. Хамгийн их зогсолт: ${top[0]} ${Math.round(top[1])} мин. ` +
      (an === "none" ? `Гажиггүй ээлжид ${S.falseA} хуурамч дохио — босго L = ${P.L} (${({ sh: "3σ Шухарт", ew: "EWMA λ = 0.2", cu: "CUSUM k = 0.5" })[P.det]}). ` : `${AN[an]} ${nf(S.ton / 60, 1)} ц-т эхэлсэн; ${d >= 0 ? "ихрийн үлдэгдлээр <b>" + Math.round(d) + " мин</b>-д илрүүлж арга хэмжээ авав" : S.tripped ? "илрүүлээгүй тул төлөвлөгөөт бус зогсолт болов" : "илрүүлээгүй"}; хуурамч дохио ${S.falseA}. EWMA/CUSUM жижиг шилжилтийг 3σ-оос эрт илрүүлдэг. `) + `<b>Оноо ${sc}/100</b>`);
    X.step(4); setChart(); dirty = true;
  }
  const I = {
    title: "Нүүрс боловсруулах үйлдвэрийн дижитал ихэр: 12 цагийн ээлжийн динамик, OEE ба мэдрэгчийн гажиг илрүүлэлт",
    goal: "Угаах үйлдвэрийн <b>дижитал ихрийг</b> ажиллуулах: 12 цагийн ээлжийг минут тутам симуляцлах — ROM-ийн ирэлт, үнсний <b>AR(1)</b> хэлбэлзэл, бутлуур ба угаах хэсгийн хоорондох <b>бункер</b>, тоног төхөөрөмжийн <b>санамсаргүй гэмтэл/засвар</b> (MTBF, MTTR), бүтээгдэхүүний овоолго ба <b>галт тэрэгний ачилт</b>; <b>OEE = A·P·Q</b> ба KPI-г тооцож зогсолтын Парето гаргах; ихрийн загварын таамаг ба мэдрэгчийн хэмжилтийн <b>үлдэгдлээр</b> (3σ, EWMA, CUSUM) нягт хэмжигчийн шилжилт, холхивчийн халалт, юүлүүрийн бөглөрлийг илрүүлж хоцрогдол ба хуурамч дохиог үнэлэх.",
    kit: ["Үйлдвэрийн SCADA/историан (минутын өгөгдөл)", "Туузны жин, цөмийн нягт хэмжигч, онлайн үнсний анализатор (PGNAA)", "Холхивчийн температур, чичиргээний мэдрэгч", "Ихрийн процессын загвар (масс баланс, гарц–үнс, найдвартай байдал)", "Статистик процессын хяналт: Шухарт, EWMA, CUSUM", "Галт тэрэгний хуваарь, овоолгын бүртгэл"],
    theory: "<p><b>Ихэр</b> = процессын загвар + бодит цагийн мэдрэгч: загвар хэмжилт бүрийн хүлээгдэх утгыг таамаглаж (ŷ), үлдэгдэл r = y − ŷ, z = r/σ<sub>r</sub>. Хяналтын дүрэм: Шухарт |z| &gt; L; EWMA e<sub>t</sub> = λz<sub>t</sub> + (1 − λ)e<sub>t−1</sub>, |e| &gt; L·√(λ/(2 − λ)); CUSUM C⁺ = max(0, C⁺ + z − k), C⁻ = max(0, C⁻ − z − k), C &gt; h (энд h = 1.6L, k = 0.5). Хоцрогдол ↔ хуурамч дохионы (ARL₀) тэнцвэрийг L-ээр тохируулна. Нягт хэмжигч шилжвэл тохируулагч бодит нягтыг өөрчилж бүтээгдэхүүний үнс таамгаас хазайна — хэмжигч өөрөө «хэвийн» харагдах тул зөвхөн загварын үлдэгдлээр илэрнэ.</p>" +
      "<p><b>Динамик:</b> үнс a<sub>t</sub> = μ + 0.97(a<sub>t−1</sub> − μ) + σε; гэмтлийн хоорондох хугацаа ~ Exp(MTBF), засвар ~ MTTR·U(0.5; 1.5); бункер нь бутлуурын ба угаах хэсгийн зогсолтыг тусгаарлана. <b>OEE</b> = бэлэн байдал (ажилласан/төлөвлөсөн хугацаа) × гүйцэтгэл (бодит/нэрлэсэн бүтээмж) × чанар (шаардлага хангасан/нийт бүтээгдэхүүн). MTBF, MTTR, загварын коэффициентүүд — сургалтын утга.</p>",
    safety: "Ихрийн зөвлөмжөөр зогсолт хийхдээ LOTO-г заавал мөрдөнө; бөглөрсөн юүлүүрийг цэвэрлэхдээ тэжээгчийг түгжиж, хаалттай орон зайн зөвшөөрөлтэй ажиллана; цөмийн нягт хэмжигчийн тохируулгыг зөвхөн эрх бүхий ажилтан; хэт халсан холхивчид ойртохгүй (гал, тос цацрах) — зайнаас IR термометрээр шалгана.",
    steps: ["Сценари (гажиг), илрүүлэх арга, босгыг сонгоно", "Ээлжийг ажиллуулж урсгал, бункер, гэмтлийг ажиглана", "Үлдэгдлийн z графикаас гажиг илэрсэн хугацааг тэмдэглэнэ", "OEE, зогсолтын Парето, ачилтыг шинжилнэ", "Илрүүлэх арга, босгыг харьцуулж дүгнэнэ"],
    params: [
      { k: "an", n: "Гажгийн сценари", opts: Object.keys(AN).map((k) => [k, AN[k]]), v: "drift" },
      { k: "det", n: "Илрүүлэх арга", opts: [["sh", "Шухарт 3σ"], ["ew", "EWMA (λ = 0.2)"], ["cu", "CUSUM (k = 0.5)"]], v: "ew" },
      { k: "L", n: "Босго L (σ-ээр)", min: 2, max: 5, step: 0.1, v: 3 },
      { k: "F", n: "Нэрлэсэн тэжээл", u: "т/ц", min: 400, max: 1200, step: 50, v: 800 },
      { k: "binC", n: "Бункерийн багтаамж", u: "т", min: 100, max: 2000, step: 50, v: 600 },
      { k: "rel", n: "Найдвартай байдлын үржүүлэгч (MTBF)", min: 0.3, max: 3, step: 0.1, v: 1 },
      { k: "var", n: "Түүхий эдийн үнсний хэлбэлзэл σ", u: "%", min: 0.2, max: 3, step: 0.1, v: 1 },
      { k: "Atgt", n: "Бүтээгдэхүүний үнсний зорилт", u: "%", min: 8, max: 13, step: 0.5, v: 10.5 },
      { k: "spd", n: "Симуляцийн хурд", u: "мин/с", min: 5, max: 90, step: 5, v: 30 },
      { k: "cv", n: "График", opts: [["trend", "Тэжээл, бункер"], ["res", "Үлдэгдэл z"], ["oee", "OEE"], ["par", "Зогсолтын Парето"]], v: "res" },
    ],
    actions: [{ k: "run", n: "Ээлж эхлүүлэх / түр зогсоох", icon: "play", pri: true }, { k: "fast", n: "Ээлжийг шууд дуусгах", icon: "zap" }, { k: "rep", n: "KPI тайлан", icon: "board" }, { k: "new", n: "Шинэ ээлж (seed)", icon: "shuffle" }],
    chart: { x: "ц", y: "z", type: "line", series: [{ n: "z" }] },
    cols: ["Ээлж", "Боловсруулсан", "Бүтээгдэхүүн (гарц)", "Үнс", "OEE", "Гажиг илрүүлэлт"],
    view: { pos: [0.4, 9.4, 14.4], target: [0.4, 1.3, -0.3] },
    reset() { seed = newSeed(); run = false; init(); for (let i = 0; i < NL; i++) B.off(i); B.flush(); X.result(null); X.act("run", { n: "Ээлж эхлүүлэх", on: false }); },
    onParam(k) { if (k === "an") { if (S.t === 0) init(); else { S.an = P.an; X.note("Шинэ сценари дараагийн ээлжид бүрэн хэрэгжинэ — «Шинэ ээлж»"); } } if (k === "cv" || k === "L" || k === "an") setChart(); dirty = true; },
    onAction(k) {
      if (k === "run") { if (S.t >= NT) { X.note("Ээлж дууссан — «Шинэ ээлж»"); return; } run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run }); X.step(0); if (run) X.step(1); }
      else if (k === "fast") { if (S.t < NT) finishShift(); else report(); X.step(2); X.step(3); }
      else if (k === "rep") { report(); X.step(3); }
      else if (k === "new") { seed = newSeed(); run = false; init(); X.result(null); X.act("run", { n: "Ээлж эхлүүлэх", on: false }); }
    },
    tick(dt) {
      if (!S) return; dt = clamp(fin(dt), 0, 0.05); ph += dt;
      if (run && S.t < NT) { accT += dt * +P.spd; let n = 0; while (accT >= 1 && S.t < NT && n < 120) { accT -= 1; step(); n++; } if (n) { dirty = true; beacons(); } if (S.t >= NT) { run = false; X.act("run", { n: "Ээлж дууссан", on: false }); report(); } }
      visuals(dt); if (dirty && gHM(dt)) { dirty = false; drawHM(); }
    },
    read() { if (!S) return []; const k = kpi(); return [["Ээлжийн хугацаа", `${nf(S.t / 60, 2)} / 12`, "ц"], ["Тэжээл (одоо)", nf(S.t ? H.thr[S.t - 1] : 0, 0), "т/ц"], ["Бункер", nf(S.bin, 0), "т"], ["ROM / бүтээгдэхүүний овоолго", `${nf(S.rom, 0)} / ${nf(S.stock, 0)}`, "т"], ["Түүхий эдийн үнс", nf(S.fa, 1), "%"],
      ["OEE (A·P·Q)", `${nf(k.OEE * 100, 1)} (${nf(k.A * 100, 0)}·${nf(k.Pf * 100, 0)}·${nf(k.Q * 100, 0)})`, "%"], ["Гарц / бүтээгдэхүүний үнс", `${nf(k.Y, 1)} / ${nf(k.Ap, 2)}`, "%"], ["Сэрэмжлүүлэг / хуурамч", `${S.alarms.length} / ${S.falseA}`], ["Илрүүлэлтийн хоцрогдол", S.det >= 0 ? Math.round(S.det) : "—", "мин"]]; },
    busy: () => run && S.t < NT,
    snap: () => ({ seed, t: S.t, run, an: S.an }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, tt = num(s.t, 0, NT, 0) | 0, an = oneOf(s.an, Object.keys(AN), P.an);
      if (sd !== seed || tt < S.t || an !== S.an) { seed = sd; init(); S.an = an; }
      while (S.t < tt) step(); run = !!s.run && S.t < NT; beacons(); setChart(); X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run }); dirty = true;
    },
    dispose() {},
  };
  return I;
};

L.sim("coal", (X, mode, sub) => (M[mode] || M.struct)(X, sub));
})();
