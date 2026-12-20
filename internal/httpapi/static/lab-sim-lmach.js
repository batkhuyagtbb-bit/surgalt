/* surgalt.mn — лабораторийн хөдөлгүүр «lmach»: хөнгөн үйлдвэрлэлийн машин, тоног төхөөрөмж (ангилал «lightmach»).
   sew     — 301 цоожин оёдлын машины механизм: зүүний савааны кривошип-гулсуур, эргэдэг дэгээний тохиргоо (зүүний өгсөлт, хошууны зай) →
             гогцооны тэлэлт ба алгасалтын магадлал, дискний таталт + Эйлерийн капстан → холбоосны байрлал, динамик оргил таталт ба тасралт,
             доод / дифференциал / алхагч хөлийн тэжээгч → бодит оёдлын урт, давхарга шилжилт, үрчлээний зэрэг (ISO 7770), шпулийн уналтын сорил
   cutter  — автомат эсгүүрийн цогц: дэлгэгч (F/F ба F/U, таталт → сулралтын агшилт, үзүүрийн алдагдал), вакуум ба хальсаар давхаргыг шахах,
             хэлбэлздэг хутганы хазайлт → доод давхаргын алдаа, хутганы халалт ба синтетик наалдалт, зүсэх замын дараалал (жагсаалт, хамгийн
             ойрын хөрш, 2-opt) → агаарын шилжилт ба мөчлөгийн хугацаа, конвейерийн хазалт
   loom    — нэхмэлийн машины гол голын цагийн диаграмм: батаны кривошип-савлуур (шилжилт, хурдатгал, инерцийн хүч), галааны кам (зогсолт,
             солигдох өнцөг), рапирын орох/гарах цонх ба дэлгэцийн зай, гол утасны таталтын мөчлөг, эргүүлэх моментын хэлбэлзэл → маховик
   leather — арьсны машин: махлах (бүлтэй хутганы цилиндр, хусалтын алхам p = v/(n·z)), хуваах (туузан хутга, цагираган булны нөхөлт),
             хусах (зорилтот зузаан, нэг удаагийн авалт, халалт); ISO 2589 цэгээр зузааны тархалт, CV, хүлцэлд орсон талбай, гарц
   laser   — CO₂ / шилэн лазер ба цэвэр усан зүсэлт: шингээлт, толбоны диаметр ба фокус, шугамын энерги P/v, энергийн тэнцвэрээр нэвтрэлт,
             зүсэлтийн өргөн, дулаанд нөлөөлсөн бүс (синтетик ирмэг битүүмжлэх), усны тийрэлтийн хурд; хурдны шатлалын сорил, P–v цонх
   auto    — пневматик автомат товч дарах станц: цилиндрийн динамик (камерын даралт, урсгал тохируулагч, үрэлт), дарах хүч, төгсгөлийн дэрний
             энерги, байрлалаар ба хугацаагаар шилжих дараалал, шилжилт–хугацааны диаграмм, мөчлөг, агаарын зарцуулалт ба өртөг
   embroid — CNC хатгамал: татами дүүргэлт, сатин багана, суурь оёдол, татах нөхөлт → оёдлын файл (DST: ±12.1 мм бичлэг, үсрэлт, өнгө солих),
             рамкын хязгаар, XY рамкын хурдатгал → оёдлын уртаас хамаарах хурдны хязгаар, ажлын хугацаа, утасны зарцуулалт
   maint   — урьдчилан сэргийлэх засварын төлөвлөлт: машины оёдлын / моторын цагийн тоолуурт суурилсан PM карт (зүү, тосолгоо, дэгээний цаг,
             хутга, тэжээгч шүд, дэгээ, серво), засварчны нөөцөд тэгшилсэн 13 долоо хоногийн календарь ба хоцрогдол (backlog), TPM бие даасан
             засварын шалгах хуудас, тосолгооны маршрут, сэлбэгийн иж бүрдлээр MTTR бууруулах, PMP ба PM-ийн биелэлт (EN 15341)
   oee     — дугуй сүлжмэлийн машины ээлж: үйл явдлын бүртгэлээс зургаан том алдагдлыг ангилах, A·P·Q = OEE ба TEEP (ISO 22400-2), Парето,
             сайжруулалтын арга хэмжээ (SMED, бие даасан засвар, утасны мэдрэгч) → дараагийн ээлжийн харьцуулалт
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (машиныг масштабтай диорамаар); тооцоо мм, сН, Н, бар, с, ₮-өөр. Тоон коэффициентүүд —
   сургалтын утга (тодорхой үйлдвэрлэгчийн паспорт биш). Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц;
   санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap()/load()-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a) => ((a % 360) + 360) % 360;
const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32); f.g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 7;
const mix = (a, b) => (Math.imul((a >>> 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b >>> 0) + 0x632be5ab, 0xc2b2ae35)) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// хэвийн тархалтын функц Φ (A&S 7.1.26)
function Phi(z) { if (!Number.isFinite(z)) return z > 0 ? 1 : 0; const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); }
// оноо: [[нөхцөл, оноо, "тайлбар"], …] → {s, html}
function score(list) {
  let s = 0, tot = 0; const li = list.map(([ok, p, t]) => { tot += p; if (ok) s += p; return `<li>${ok ? "✔" : "✘"} ${t} (${ok ? p : 0}/${p})</li>`; });
  return { s, tot, html: `<b>Оноо: ${s}/${tot}</b><ul>${li.join("")}</ul>` };
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#e2e8f0"; if (o.mw) c.fillText(s, x, y, o.mw); else c.fillText(s, x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, _c = T ? new T.Color() : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function tint(X, im, n, hex) { const c = X.col(hex); for (let i = 0; i < n; i++) im.setColorAt(i, c); if (im.instanceColor) im.instanceColor.needsUpdate = true; }
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
// at(эцэг, объект, x, y, z, rx, ry, rz) — байрлуулж нэмнэ
function at(p, o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { o.position.set(x, y, z); if (rx || ry || rz) o.rotation.set(rx, ry, rz); p.add(o); return o; }
// x тэнхлэгийн дагуух цилиндр (төвтэй)
function hcyl(X, r, len, c, o = {}) { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.z = -Math.PI / 2; return m; }
// z тэнхлэгийн дагуух цилиндр (төвтэй)
function zcyl(X, r, len, c, o = {}) { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.rotation.x = Math.PI / 2; return m; }
// урьдчилан хуваарилсан буфертэй шугам: p(i, x, y, z) · n(тоо)
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new (o.seg ? T.LineSegments : T.Line)(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, a, max: n, p(i, x, y, z) { if (i < n) { a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; } }, n(m) { g.attributes.position.needsUpdate = true; g.setDrawRange(0, Math.min(n, m)); } };
}
// бөөмс (Points, vertex color): {p, a, c, upd()}
function dots(X, n, size, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3), c = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setAttribute("color", new T.BufferAttribute(c, 3));
  const p = new T.Points(g, new T.PointsMaterial({ size, vertexColors: true, transparent: true, opacity: o.op ?? 0.95, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending })); p.frustumCulled = false; p.renderOrder = 3; (o.parent || X.g).add(p);
  return { p, a, c, n, upd() { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; } };
}
// тулгууртай дэлгэц (HMI): {g, scr}
function panel(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// гэрлэн дохионы багана (andon / статус): {g, set(0 ногоон | 1 шар | 2 улаан | -1 унтраах)}
function lamp(X, n = 3) {
  const g = new T.Group(), cs = ["#22c55e", "#f59e0b", "#ef4444", "#3b82f6"], ms = [];
  at(g, X.cyl(0.03, 0.03, 0.5, "#475569"));
  for (let i = 0; i < n; i++) { const m = own(X, cs[i], { e: cs[i], ei: 0.05, r: 0.3, op: 0.9 }); ms.push(m); at(g, new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.18, 16), m), 0, 0.6 + (n - 1 - i) * 0.19, 0); }
  return { g, set(k) { ms.forEach((m, i) => (m.emissiveIntensity = i === k ? 1.6 : 0.05)); } };
}

const M = {};

/* ======================= sew — 301 цоожин оёдлын машин: дэгээний тохиргоо, утасны таталт, тэжээгч ======================= */
M.sew = (X) => {
  const P = X.p, K = 0.014, XN = -2.5, ZN = 0.3, YB = 0.55, RC = 15.3, LC = 47, CMIN = 0.35, YT0 = YB - 18 * K, HC = 0.21, HR = 0.15;
  const FAB = {
    shirt: { t: 0.2, loop: 1.0, flag: 0, d0: 0.45, mff: 0.35, mpf: 0.2, st: 0.01, R0: 9.5, sens: 1.4, thin: true, dog: [0.7, 1.0], c1: "#e2e8f0", c2: "#bae6fd", th: "#1e293b" },
    denim: { t: 0.65, loop: 1.1, flag: 0, d0: 0.9, mff: 0.5, mpf: 0.25, st: 0.005, R0: 10.5, sens: 0.6, thin: false, dog: [1.1, 1.4], c1: "#1e3a8a", c2: "#3352a8", th: "#f59e0b" },
    knit: { t: 0.5, loop: 0.82, flag: 0.05, d0: 0.6, mff: 0.45, mpf: 0.3, st: 0.06, R0: 8.5, sens: 1.0, thin: true, dog: [0.7, 1.0], c1: "#fda4af", c2: "#fecdd3", th: "#111827" } };
  const TX = { 27: { S: 1100, ok: 110, bb: [15, 22] }, 40: { S: 1700, ok: 150, bb: [20, 30] }, 60: { S: 2500, ok: 210, bb: [28, 40] } };
  const FEED = { drop: "доод", diff: "дифференциал", walk: "алхагч хөл" };
  const fabOf = () => FAB[P.fab] || FAB.shirt, txOf = () => TX[P.tex] || TX[40];
  // зүүний саваа (BDC-ээс, мм): кривошип-гулсуур r = 15.3, l = 47 мм; утас татагчийн нүд; тэжээгч шүдний өндөр
  const yN = (th) => { const s = Math.sin(th * D2R); return RC * Math.cos(th * D2R) + Math.sqrt(LC * LC - RC * RC * s * s) - (LC - RC); };
  const tuF = (th) => 30 * Math.pow(0.5 + 0.5 * Math.cos((th - 70) * D2R), 1.6);
  const dogF = (th, h) => { const u = wrap(th + 90); return u <= 180 ? h * Math.pow(Math.sin(u * D2R), 0.6) : -0.8 * Math.sin((u - 180) * D2R); };
  function thMeet(h) { let a = 180, b = 360; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (yN(m) < h) a = m; else b = m; } return (a + b) / 2; }
  function model() {
    const f = fabOf(), tx = txOf(), dn = (+P.nm || 90) / 100, tex = +P.tex || 40, spm = +P.spm || 3000, rise = +P.rise, gap = +P.gap;
    const hp = 1.6 + 0.5 * dn + 0.006 * tex, bmax = f.loop * (0.75 + 0.35 * dn) * Math.pow(40 / tex, 0.15);
    const bulge = (h) => h <= 0 ? 0 : bmax * Math.exp(-(((h - hp) / 0.8) ** 2));
    const sig = 0.08 + 0.03 * spm / 5000 + f.flag, m = bulge(rise) - gap - CMIN, pSkip = Phi(-m / sig), pStrike = Phi((0.03 - gap) / 0.007);
    const Tu = P.tu * Math.exp(0.16 * 2.8), R = Tu / Math.max(1, +P.tb), zi = 0.5 + 0.5 * Math.tanh(1.8 * Math.log(R / f.R0));
    const Tpk = Tu * (1.6 + 0.35 * spm / 1000) + 20, Se = tx.S * (1 - 0.05 * spm / 1000), pBrk = Phi((Tpk - 0.75 * Se) / (0.07 * Se));
    const eta = 1 - Math.exp(-(P.dog / f.d0) * (P.foot / 40)), sEff = P.sl * eta;
    const psi = P.feed === "walk" ? 0.006 : f.mpf / (f.mff + f.mpf) * 0.06 * Math.pow(P.foot / 60, 0.3), shift = 300 * psi;
    const eps = f.st * Math.sqrt(P.foot / 60) * (P.feed === "walk" ? 0.4 : 1) - (P.feed === "diff" ? 0.15 * (P.dr - 1) : 0);
    const pt = Math.max(0, P.tu / tx.ok - 1.1) * 2, dmg = f.thin && P.dog > 1.25 ? (P.dog - 1.25) * 3 : 0;
    const PI = f.sens * (pt + shift / 8 + Math.max(0, Math.abs(eps) - 0.015) * 25 + dmg + (P.foot > 100 && f.thin ? 0.4 : 0));
    return { f, tx, hp, bmax, bulge, sig, m, pSkip, pStrike, Tu, R, zi, Tpk, Se, pBrk, eta, sEff, psi, shift, eps, PI, grade: clamp(Math.round((5 - PI) * 2) / 2, 1, 5) };
  }

  /* ---- 3D: машины толгой (1 : 1.4) ---- */
  const steel = X.mat("#cbd5e1", { m: 0.85, r: 0.28 }), paint = "#e5ebf2";
  X.add(X.rbox(4.6, YB, 2.4, 0.06, paint, { r: 0.45 }), 0.7, 0, 0);
  X.add(X.box(1.8, 0.08, 2.4, paint, { r: 0.45 }), -2.5, YB - 0.08, 0);
  X.add(X.box(1.8, 0.04, 2.4, "#94a3b8"), -2.5, 0, 0);
  X.add(X.box(1.8, YB - 0.12, 0.9, paint), -2.5, 0.04, -0.75);
  X.add(X.box(0.08, YB - 0.12, 2.4, paint), -3.36, 0.04, 0);
  X.add(X.box(1.0, 0.022, 0.9, steel), XN, YB, ZN);
  X.add(X.rbox(1.1, 2.35, 1.3, 0.1, paint, { r: 0.45 }), 2.3, YB, 0);
  X.add(X.rbox(5.5, 0.95, 1.1, 0.12, paint, { r: 0.45 }), 0.15, 2.8, 0);
  X.add(X.rbox(1.0, 1.95, 1.2, 0.1, paint, { r: 0.45 }), XN, 1.95, 0);
  const plate = X.text("301 · цоожин оёдол · 1:1.4", { w: 2.4, size: 44, color: "#334155" }); X.add(plate, 0.2, 3.25, 0.56);
  const hw = at(X.g, new T.Group(), 3.0, 3.25, 0);
  at(hw, hcyl(X, 0.62, 0.2, "#475569", { m: 0.4, r: 0.4 }), 0.1, 0, 0); at(hw, X.box(0.06, 0.55, 0.1, "#f59e0b"), 0.22, 0, 0);
  const nb = at(X.g, new T.Group(), XN, YT0, ZN);
  at(nb, X.cyl(0.011, 0.016, 0.45, steel, { seg: 10 })); at(nb, X.box(0.1, 0.08, 0.1, steel), 0, 0.45, 0); at(nb, X.cyl(0.045, 0.045, 1.7, steel), 0, 0.5, 0);
  at(X.g, X.cyl(0.03, 0.03, 1.4, steel), XN + 0.15, YB + 0.06, ZN - 0.08);
  const foot = at(X.g, X.box(0.3, 0.035, 0.5, steel), XN + 0.03, YB + 0.03, ZN);
  const hk = at(X.g, new T.Group(), XN - 0.08, HC, ZN), hr = at(hk, new T.Group());
  at(hr, hcyl(X, HR, 0.05, steel), -0.03, 0, 0);
  at(hr, new T.Mesh(new T.TorusGeometry(HR, 0.018, 8, 36), steel), 0, 0, 0, 0, Math.PI / 2, 0);
  at(hr, new T.Mesh(new T.ConeGeometry(0.025, 0.12, 8), X.mat("#f97316", { m: 0.6, r: 0.3 })), 0.02, HR, -0.05, -Math.PI / 2, 0, 0);
  at(hk, hcyl(X, 0.1, 0.09, "#475569", { m: 0.5 }), 0.03, 0, 0);
  const fd = at(X.g, new T.Group(), XN, YB - 0.03, ZN);
  for (const dx of [-0.12, 0, 0.12]) at(fd, X.box(0.05, 0.03, 0.36, "#64748b", { m: 0.5 }), dx, 0, 0);
  const tl = at(X.g, X.box(0.55, 0.06, 0.06, "#94a3b8", { m: 0.6 }), XN + 0.22, 3.0, 0.63);
  at(X.g, zcyl(X, 0.09, 0.03, steel), XN + 0.32, 3.35, 0.62); at(X.g, zcyl(X, 0.09, 0.03, steel), XN + 0.32, 3.35, 0.66); at(X.g, zcyl(X, 0.04, 0.12, "#f59e0b"), XN + 0.32, 3.35, 0.73);
  const cone = X.lathe([[0.05, 0], [0.32, 0.05], [0.22, 1.1], [0.05, 1.15]], own(X, "#1e293b", { r: 0.8 })); X.add(cone, 1.4, 0, -1.75);
  X.add(X.cyl(0.03, 0.03, 4.9, steel), 1.75, 0, -1.75); X.add(X.box(0.9, 0.04, 0.04, steel), 1.4, 4.85, -1.75);
  const fab = at(X.g, new T.Group());
  const m1 = own(X, "#e2e8f0", { r: 0.9 }), m2 = own(X, "#bae6fd", { r: 0.9 }), m3 = own(X, "#ffffff", { r: 0.7 });
  const ply1 = at(fab, new T.Mesh(boxG(1.9, 1, 5.0), m1), XN + 0.15, YB + 0.022, ZN + 2.1), ply2 = at(fab, new T.Mesh(boxG(1.9, 1, 5.0), m2), XN + 0.15, YB + 0.022, ZN + 2.1);
  const NS = 130, stIM = imesh(X, boxG(0.024, 0.012, 1), m3, NS, fab); tint(X, stIM, NS, "#ffffff"); stIM.count = 0;
  const pl = pline(X, 10, "#1e293b"), pb = pline(X, 3, "#f8fafc");
  const bc = at(X.g, new T.Group(), -5.2, 3.4, 1.3); at(bc, zcyl(X, 0.13, 0.12, "#475569", { m: 0.5 })); const pd = pline(X, 2, "#f8fafc");
  X.label("Эргэдэг дэгээ", [XN - 0.1, 0.02, ZN + 0.45]); X.label("Утас татагч", [XN + 0.5, 3.5, 0.7]); X.label("Таталтын диск", [XN + 0.35, 3.7, 0.7]);
  X.label("Шпулийн хайрцаг (уналтын сорил)", [-5.2, 3.75, 1.3]);
  const ov = X.overlay({ title: "Дэгээ ба зүү (томруулсан схем)", w: 270, h: 230 }), og = gate(10);

  let seed = 1, run = 0, u = 0, on = false, hand = false, ang = 0, N = 0, st = [], brkAt = -1, md = null, thM = 270, sK = 0.04, hv = 0.012, res = null, drop = null;
  const shK = () => (md ? md.shift * K : 0);
  function refresh() {
    md = model(); thM = thMeet(+P.rise); const f = md.f; hv = Math.max(0.012, f.t * K * 4);
    m1.color.copy(X.col(f.c1)); m2.color.copy(X.col(f.c2)); ply1.scale.y = ply2.scale.y = hv; ply2.position.y = YB + 0.022 + hv; foot.position.y = YB + 0.024 + 2 * hv;
    if (!on) sK = md.sEff * K;
  }
  function prepare() {
    md = model(); sK = md.sEff * K; const r = rng(mix(seed, run));
    N = clamp(Math.round(180 / Math.max(0.5, md.sEff)), 30, 120); st = []; brkAt = -1;
    for (let i = 0; i < N; i++) { const s = { skip: r() < md.pSkip, brk: r() < md.pBrk, hit: r() < md.pStrike }; st.push(s); if ((s.brk || s.hit) && brkAt < 0) brkAt = i; }
    const yT = 2 * hv + 0.006, f = md.f;
    for (let i = 0; i < N; i++) {
      const s = st[i], sk = s.skip && i > 0;
      put(stIM, i, XN, YB + 0.022 + yT, ZN + (i + 0.5) * sK, 0, 0, 0, sk ? 1.6 : 1, sk ? 1.6 : 1, sK * (sk ? 1.0 : 0.82));
      stIM.setColorAt(i, X.col(s.skip ? "#ef4444" : md.zi > 0.8 ? "#facc15" : md.zi < 0.2 ? "#a855f7" : f.th));
    }
    stIM.instanceMatrix.needsUpdate = true; if (stIM.instanceColor) stIM.instanceColor.needsUpdate = true; stIM.count = 0;
  }
  function finish(broken) {
    on = false; const n = broken ? brkAt : N; let sk = 0; for (let i = 0; i < n; i++) if (st[i].skip) sk++;
    const hit = broken && st[brkAt].hit, d = md, sErr = Math.abs(d.sEff - P.sl) / P.sl;
    res = { n, sk, broken, hit };
    X.row([`№${run}`, `${nf(+P.rise, 1)} / ${nf(+P.gap, 2)}`, `${nf(d.Tu, 0)} / ${nf(+P.tb, 0)}`, `${FEED[P.feed] || "доод"}, ${nf(+P.dog, 2)} мм, ${nf(+P.foot, 0)} Н`, `${sk} / ${broken ? (hit ? "зүү мөргөсөн" : "утас тасарсан") : 0} (${n} оёдол)`, +nf(d.zi, 2), `${nf(d.sEff, 2)} / ${nf(d.shift, 1)}`, d.grade]);
    const sc = score([[!broken && sk === 0, 25, "Алгасалтгүй, тасралтгүй оёдол"], [!broken, 15, "Утас тасрахгүй, зүү дэгээнд хүрэхгүй"], [d.zi >= 0.35 && d.zi <= 0.65, 20, `Холбоос давхаргын дунд (${nf(d.zi, 2)})`],
      [sErr <= 0.05, 10, `Бодит урт тохиргооноос ≤ 5 % зөрүүтэй (${nf(sErr * 100, 1)} %)`], [d.shift <= 3, 10, `Давхарга шилжилт ≤ 3 мм (${nf(d.shift, 1)} мм)`], [Math.abs(d.eps) <= 0.015, 10, `Оёдлын суналт/хураалт ≤ 1.5 % (${nf(d.eps * 100, 1)} %)`], [d.grade >= 4, 10, `Үрчлээний зэрэг ≥ 4 (${nf(d.grade, 1)})`]]);
    const why = [];
    if (sk) why.push(`гогцооны барих нөөц m = ${nf(d.m, 2)} мм (зүүний өгсөлтийг гогцооны оргил ${nf(d.hp, 1)} мм-т ойртуул, хошууны зайг багасга)`);
    if (broken) why.push(hit ? "хошууны зай хэт бага — зүү дэгээнд цохиулав" : `оргил таталт ${nf(d.Tpk, 0)} сН ≥ утасны бат бөхийн ~75 % (${nf(0.75 * d.Se, 0)} сН)`);
    if (d.zi > 0.65) why.push("дээд утас хэт чанга эсвэл шпуль сул — шпулийн утас нүүрэн талд гарна"); if (d.zi < 0.35) why.push("дээд утас сул — доод талд гогцоо (шувууны үүр)");
    if (d.shift > 3) why.push("дээд давхарга хоцорч байна — алхагч хөл эсвэл зүүт тэжээгч хэрэглэ");
    if (Math.abs(d.eps) > 0.015) why.push(d.eps > 0 ? "оёдол сунаж долгиолсон — дифференциалыг > 1 болгох/хөлний даралт бууруул" : "оёдол хураагдсан — дифференциалыг бууруул");
    X.result(`${sc.html}${why.length ? "<b>Шалтгаан:</b> " + why.join("; ") + "." : "Механизм зөв тохируулагдсан."}`); X.step(3);
  }
  function setChart() {
    const d = md || model();
    if (P.cv === "loop") {
      X.chartCfg({ x: "Зүүний өгсөлт BDC-ээс, мм", y: "мм / магадлал", type: "line", xr: [0, 5], yr: [0, 1.6], series: [{ n: "Гогцооны тэлэлт b(h), мм", c: "#2563eb" }, { n: "Шаардлага: зай + 0.35 мм", c: "#e11d48" }, { n: "Алгасах магадлал (1 оёдолд)", c: "#f59e0b" }], lines: [{ x: +P.rise, n: "тохиргоо", c: "#16a34a" }] });
      const a = [], b = [], c = []; for (let i = 0; i <= 50; i++) { const h = i / 10; a.push([h, d.bulge(h)]); b.push([h, +P.gap + CMIN]); c.push([h, Phi(-(d.bulge(h) - P.gap - CMIN) / d.sig)]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c);
    } else {
      X.chartCfg({ x: "Гол голын өнцөг θ, ° (0 — зүү дээд цэгт)", y: "Шилжилт, мм", type: "line", xr: [0, 360], yr: [-2, 32], series: [{ n: "Зүүний саваа", c: "#2563eb" }, { n: "Утас татагч", c: "#e11d48" }, { n: "Тэжээгч шүд ×10", c: "#16a34a" }, { n: "Гогцоо b ×10", c: "#f59e0b" }], lines: [{ x: thM, n: "дэгээ ↔ зүү", c: "#7c3aed" }] });
      const a = [], b = [], c = [], e = []; for (let t = 0; t <= 360; t += 5) { a.push([t, yN(t)]); b.push([t, tuF(t)]); c.push([t, 10 * dogF(t, +P.dog)]); e.push([t, t >= 180 ? 10 * d.bulge(yN(t)) : 0]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); X.plotSet(3, e);
    }
  }
  function pose(th, off, prog) {
    const tip = YT0 + yN(th) * K; nb.position.y = tip; hr.rotation.x = 2 * (th - thM) * D2R; hw.rotation.x = -th * D2R;
    const tuy = 2.95 + tuF(th) / 30 * 0.45; tl.position.y = tuy;
    fd.position.set(XN, YB - 0.03 + Math.max(-0.02, dogF(th, +P.dog) * K), ZN + sK / 2 * Math.cos(wrap(th + 90) * D2R));
    fab.position.z = -off; ply2.position.z = ZN + 2.1 + shK() * prog;
    const fy = YB + 0.024 + 2 * hv;
    pl.p(0, 1.4, 1.15, -1.75); pl.p(1, 1.4, 4.85, -1.75); pl.p(2, -1.2, 3.76, 0.05); pl.p(3, XN + 0.32, 3.35, 0.64); pl.p(4, XN - 0.03, tuy + 0.03, 0.67);
    pl.p(5, XN + 0.02, 2.05, 0.64); pl.p(6, XN, tip + 0.5, ZN + 0.06); pl.p(7, XN, tip + 0.03, ZN); let n = 8; if (tip > fy) { pl.p(8, XN, fy, ZN - 0.02); n = 9; } pl.n(n);
    pb.p(0, XN - 0.04, HC, ZN); pb.p(1, XN, YB, ZN - 0.02); pb.n(2);
  }
  function drawOv(th) {
    const c = ov.ctx, W = ov.W, H = ov.H, d = md, s = 6, x0 = 150, y0 = 24; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#475569"; c.fillRect(0, y0 - 3, W, 3); txt(c, "хөшиг хавтан", 6, y0 - 12, { f: F(16, 600), c: "#94a3b8" });
    const cy = y0 + (YB - HC) / K * s, rr0 = HR / K * s; c.strokeStyle = "#64748b"; c.lineWidth = 3; c.beginPath(); c.arc(x0, cy, rr0, 0, TAU); c.stroke();
    const a = 2 * (th - thM) * D2R, px = x0 + rr0 * Math.sin(a), py = cy - rr0 * Math.cos(a);
    const h = th >= 180 ? yN(th) : 0, tipY = y0 + (18 - yN(th)) * s, nw = Math.max(3, (+P.nm || 90) / 100 * s);
    c.fillStyle = "#cbd5e1"; c.fillRect(x0 - nw / 2, 0, nw, tipY); c.fillStyle = "#0b1220"; c.fillRect(x0 - 1.2, tipY - 3 * s, 2.4, 1.6 * s);
    if (th >= 180 && h < 7) { const b = d.bulge(h) * s * 2.2; c.strokeStyle = "#facc15"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0 + nw / 2, tipY - 3 * s); c.bezierCurveTo(x0 + nw / 2 + b * 1.3, tipY - 3.2 * s, x0 + nw / 2 + b * 1.3, tipY - 7 * s, x0 + nw / 2, tipY - 7.5 * s); c.stroke(); }
    c.setLineDash([4, 4]); c.strokeStyle = "#f97316"; c.lineWidth = 1.5; const gx = x0 + nw / 2 + (+P.gap) * s * 2.2; c.beginPath(); c.moveTo(gx, y0); c.lineTo(gx, H - 50); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#f97316"; c.beginPath(); c.arc(px, py, 6, 0, TAU); c.fill();
    txt(c, `θ = ${nf(wrap(th), 0)}°  өгсөлт ${nf(h, 2)} мм`, 8, H - 38, { f: F(16, 700) });
    txt(c, `тэлэлт b = ${nf(th >= 180 ? d.bulge(h) : 0, 2)} мм · нөөц m = ${nf(d.m, 2)} мм`, 8, H - 16, { f: F(16, 600), c: d.m > 0.15 ? "#86efac" : "#fca5a5", mw: W - 12 });
  }
  const curTh = () => on ? 180 + (u - Math.floor(u)) * 360 : ang;

  const I = {
    title: "Оёдлын машины механизм: эргэдэг дэгээний тохиргоо, утасны таталтын тэнцвэр, тэжээгч",
    goal: "301 цоожин оёдлын үйлдвэрийн машины <b>дэгээ–зүүний цагийн тохиргоо</b> (зүүний доод цэгээс өгсөлт, хошуу–зүүний зай), <b>утасны таталтын тэнцвэр</b> (дискний пүрш ба шпулийн хайрцаг) ба <b>тэжээгчийн</b> (шүдний өндөр, хөлний даралт, дифференциал, алхагч хөл) тохиргоог хийж туршилтын оёдлоор алгасалт, тасралт, холбоосны байрлал, бодит оёдлын урт, давхарга шилжилт ба үрчлээг хэмжинэ.",
    kit: ["Үйлдвэрийн 1 зүүт цоожин оёдлын машин (эргэдэг дэгээ, 2:1)", "Зүү DB×1 Nm 65–110, полиэстер утас Tex 27/40/60", "Шпулийн хайрцгийн таталт хэмжигч (сН), утасны таталт хэмжигч", "Дэгээний тохиргооны хэмжигч (зүүний саваа өгсөлт, мм), шилэн хэмжигч 0.05 мм", "Туршилтын даавуу: поплин, жинс, джерси (2 давхар)", "ISO 7770 үрчлээний эталон зураг"],
    theory: "<p><b>Зүүний саваа</b> кривошип-гулсуураар хөдөлнө: y(θ) = r·cos θ + √(l² − r²·sin²θ) − (l − r), r = 15.3 мм, l = 47 мм (цохилт 30.6 мм, θ = 0 — дээд цэг). Зүү доод цэгээс (θ = 180°) өгсөхөд нүдний богино ховилын талд утас үрэлтээр саатаж <b>гогцоо</b> үүсгэнэ; түүний тэлэлт b(h) өгсөлт h-ийн оргил h<sub>p</sub> ≈ 1.6 + 0.5·d<sub>зүү</sub> + 0.006·Tex мм орчимд хамгийн их байна. Эргэдэг дэгээ гол голоос <b>2 дахин</b> хурдан эргэж, хошуу нь зүүний төвтэй h өгсөлтөд таарна.</p>" +
      "<p><b>Алгасалт:</b> барих нөөц m = b(h) − e − 0.35 мм (e — хошуу ба зүүний ховилын зай); оёдол бүрийн тархалт σ ≈ 0.08 + 0.03·n/5000 мм (+ трикотажийн «далбаалалт»), P<sub>алгас</sub> = Φ(−m/σ). e ≲ 0.05 мм бол хошуу зүүг мөргөх эрсдэлтэй. (сургалтын утга)</p>" +
      "<p><b>Утасны таталт:</b> дискний таталт T<sub>д</sub> чиглүүлэгчдээр Эйлер–Эйтелвейний хуулиар өснө: T = T<sub>д</sub>·e<sup>μΣα</sup> (μ ≈ 0.16, Σα ≈ 2.8 рад). Холбоосны байрлал z = 0.5 + 0.5·tanh(1.8·ln(R/R₀)), R = T/T<sub>шпуль</sub>; 0.35–0.65 бол холбоо даавууны дунд. Утас татагчийн оргил динамик таталт T<sub>max</sub> ≈ T·(1.6 + 0.35·n/1000) + 20 сН; утасны бат бөх зүүний нүдний халалтаар n-ээс хамаарч буурна, T<sub>max</sub> &gt; ~0.75·S бол тасарна.</p>" +
      "<p><b>Тэжээгч:</b> барьц η = 1 − exp(−(h<sub>шүд</sub>/h₀)·(F<sub>хөл</sub>/40 Н)), бодит урт s = s<sub>тох</sub>·η. Доод тэжээгчид дээд давхарга хөлний үрэлтээр хоцорно: ψ ≈ 0.06·μ<sub>хөл</sub>/(μ<sub>д–д</sub> + μ<sub>хөл</sub>); алхагч хөлд ψ ≈ 0.006. Трикотаж хөлний даралтаар сунана — дифференциал харьцаа k &gt; 1 нөхнө: ε = ε₀·√(F/60) − 0.15·(k − 1). Оёдлын үрчлээг ISO 7770 (AATCC 88B) 1–5 зэргээр үнэлнэ.</p>",
    safety: "Тохиргоо, зүү солих, дэгээ тохируулахдаа серво моторын тэжээлийг салгаж, гар дугуйг зөвхөн гараар эргүүлнэ; хуруугаа зүү, утас татагчийн доор бүү оруул (хурууны хамгаалалтыг авахгүй); дэгээний хошуу хурц — бээлий ба хамгаалалтын нүдний шил хэрэглэ; хугарсан зүүний хэсгийг бүгдийг олж зүүний бүртгэлд тэмдэглэнэ; урт үсээ боож, сул хувцас өмсөхгүй.",
    steps: ["Даавуу, зүү, утсаа сонгоод шпулийн хайрцгийн уналтын сорил хийж шпулийн таталтыг тохируул", "Гар дугуйг эргүүлж цагийн диаграмм ба томруулсан схемээр дэгээ–зүүний таарах өнцгийг ажигла", "Зүүний өгсөлт ба хошууны зайг гогцооны оргилд тааруулж тохируул", "Туршилтын оёдол хийж алгасалт, тасралт, холбоосны байрлалыг хэмж", "Тэжээгчийн төрөл, шүдний өндөр, хөлний даралт, дифференциалыг тохируулж давхарга шилжилт ба үрчлээг багасга", "Оноо ≥ 85 болтол тохиргоог давтан шалгаж дүгнэ"],
    params: [
      { k: "fab", n: "Даавуу (2 давхар)", opts: [["shirt", "Цамцны поплин 2×0.20 мм"], ["denim", "Жинс 12 oz 2×0.65 мм"], ["knit", "Трикотаж джерси 2×0.50 мм"]], v: "shirt" },
      { k: "nm", n: "Зүүний дугаар", opts: [["65", "Nm 65 (9)"], ["80", "Nm 80 (12)"], ["90", "Nm 90 (14)"], ["110", "Nm 110 (18)"]], v: "90" },
      { k: "tex", n: "Утас (полиэстер цөмтэй)", opts: [["27", "Tex 27"], ["40", "Tex 40"], ["60", "Tex 60"]], v: "40" },
      { k: "rise", n: "Дэгээ: зүүний өгсөлт доод цэгээс", u: "мм", min: 0.8, max: 4.0, step: 0.1, v: 1.8 },
      { k: "gap", n: "Дэгээний хошуу – зүүний ховилын зай", u: "мм", min: 0.02, max: 0.40, step: 0.01, v: 0.18 },
      { k: "tu", n: "Дээд утасны дискний таталт", u: "сН", min: 40, max: 260, step: 5, v: 170 },
      { k: "tb", n: "Шпулийн утасны таталт", u: "сН", min: 8, max: 60, step: 1, v: 22 },
      { k: "feed", n: "Тэжээгчийн систем", opts: [["drop", "Доод тэжээгч (drop feed)"], ["diff", "Дифференциал тэжээгч"], ["walk", "Алхагч хөл (walking foot)"]], v: "drop" },
      { k: "dog", n: "Тэжээгч шүдний өндөр", u: "мм", min: 0.4, max: 1.6, step: 0.05, v: 1.0 },
      { k: "foot", n: "Хөлний даралт", u: "Н", min: 20, max: 120, step: 5, v: 60 },
      { k: "dr", n: "Дифференциалын харьцаа k", min: 0.7, max: 1.6, step: 0.05, v: 1.0 },
      { k: "sl", n: "Оёдлын урт (тохируулсан)", u: "мм", min: 1.5, max: 5.0, step: 0.1, v: 3.0 },
      { k: "spm", n: "Машины хурд", u: "оёдол/мин", min: 1000, max: 5000, step: 100, v: 3500 },
      { k: "cv", n: "График", opts: [["timing", "Цагийн диаграмм (θ)"], ["loop", "Гогцоо ба алгасах магадлал"]], v: "timing" },
    ],
    actions: [{ k: "sew", n: "Туршилтын оёдол (18 см)", icon: "play", pri: true }, { k: "hand", n: "Гар дугуйг эргүүлэх", icon: "r2", hold: true }, { k: "drop", n: "Шпулийн уналтын сорил", icon: "drop" }, { k: "check", n: "Хяналтын хуудас (паспорт)", icon: "check" }, { k: "new", n: "Шинэ даавууны багц (seed)", icon: "shuffle" }],
    chart: { x: "θ, °", y: "мм", type: "line", series: [{ n: "Зүүний саваа" }] },
    cols: ["Туршилт", "Өгсөлт / зай, мм", "T дээд / шпуль, сН", "Тэжээгч", "Алгасалт / тасралт", "Холбоос (0–1)", "Урт / шилжилт, мм", "Үрчлээ (ISO 7770)"],
    view: { pos: [-0.4, 2.9, 8.8], target: [-1.3, 1.3, 0.2] },
    reset() { seed = newSeed(); run = 0; u = 0; on = false; hand = false; ang = 20; st = []; N = 0; res = null; drop = null; stIM.count = 0; refresh(); pose(ang, 0, 0); setChart(); drawOv(ang); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (on) { on = false; X.note("Тохиргоо өөрчлөгдсөн — оёдлыг зогсоов"); }
      refresh(); setChart(); stIM.count = 0; u = 0; pose(curTh(), 0, 0); drawOv(curTh());
    },
    onAction(k, down) {
      if (k === "hand") { hand = !!down && !on; return; }
      if (k === "sew") { if (on) return; run++; prepare(); u = 0; on = true; res = null; X.result(null); X.step(2); X.note(`Туршилтын оёдол: ${N} оёдол, ${nf(md.sEff, 2)} мм`); return; }
      if (k === "drop") {
        const tb = +P.tb, b = txOf().bb, dcm = tb < b[0] ? 30 : tb > b[1] ? 0 : clamp((b[1] - tb) / (b[1] - b[0]) * 4 + 1, 1, 5);
        drop = { t: 0, d: dcm * 0.06, dcm }; X.step(0);
        X.row(["Уналтын сорил", "—", `шпуль ${nf(tb, 0)} сН`, "—", tb < b[0] ? "чөлөөтэй унана — сул" : tb > b[1] ? "унахгүй — хэт чанга" : `${nf(dcm, 1)} см уначихаад зогсоно — хэвийн`, "—", "—", "—"]);
        X.note(`Tex ${P.tex}: шпулийн зөвлөмж ${b[0]}–${b[1]} сН`); return;
      }
      if (k === "check") {
        const d = md, f = d.f, b = txOf().bb, ok = (c) => (c ? "✔" : "✘"), L2 = [];
        L2.push(`${ok(Math.abs(+P.rise - d.hp) <= 0.45)} Зүүний өгсөлт ${nf(+P.rise, 1)} мм (паспорт: ${nf(d.hp - 0.4, 1)}–${nf(d.hp + 0.4, 1)} мм)`);
        L2.push(`${ok(P.gap >= 0.06 && P.gap <= 0.12)} Хошууны зай ${nf(+P.gap, 2)} мм (0.06–0.12 мм)`);
        L2.push(`${ok(P.tb >= b[0] && P.tb <= b[1])} Шпулийн таталт ${P.tb} сН (Tex ${P.tex}: ${b[0]}–${b[1]} сН)`);
        L2.push(`${ok(P.dog >= f.dog[0] && P.dog <= f.dog[1])} Тэжээгч шүд ${nf(+P.dog, 2)} мм (энэ даавуунд ${f.dog[0]}–${f.dog[1]} мм)`);
        L2.push(`${ok(d.Tpk < 0.6 * d.Se)} Оргил таталт ${nf(d.Tpk, 0)} сН &lt; 0.6·S = ${nf(0.6 * d.Se, 0)} сН`);
        X.result("<b>Хяналтын хуудас (сургалтын паспорт):</b><br>" + L2.join("<br>")); X.step(1); return;
      }
      if (k === "new") { seed = (seed * 1664525 + 1013904223) >>> 0; run = 0; on = false; u = 0; stIM.count = 0; res = null; X.result(null); pose(curTh(), 0, 0); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (on) {
        const rate = clamp(N / 15, 2, 6); u = Math.min(N, u + dt * rate);
        const fm = (thM - 180) / 360; if (brkAt >= 0 && u >= brkAt + fm) { u = brkAt + fm; finish(true); X.note(st[brkAt].hit ? "Зүү дэгээнд цохиулав!" : "Утас тасарлаа!", true); }
        else if (u >= N) { u = N; finish(false); }
        stIM.count = clamp(Math.floor(u - 0.75) + 1, 0, N);
      } else if (hand) ang = wrap(ang + 90 * dt);
      const th = curTh(), i = Math.floor(u), tc = 180 + (u - i) * 360, f = st.length ? (tc < 270 ? 0 : tc > 450 ? 1 : (1 - Math.cos((tc - 270) * D2R)) / 2) : 0;
      const off = st.length ? (Math.min(i, N) + (u >= N ? 0 : f)) * sK : 0; pose(th, off, N ? off / (N * sK || 1) : 0);
      if (drop) { drop.t += dt; const y = Math.min(drop.d, 0.5 * 9 * drop.t * drop.t); bc.position.y = 3.4 - y; pd.p(0, -5.2, 4.3, 1.3); pd.p(1, -5.2, bc.position.y + 0.13, 1.3); pd.n(2); if (drop.t > 3) { drop = null; bc.position.y = 3.4; } }
      else { pd.p(0, -5.2, 4.3, 1.3); pd.p(1, -5.2, 3.53, 1.3); pd.n(2); }
      if ((on || hand) && og(dt)) drawOv(th);
    },
    read() {
      const d = md || model(), th = curTh();
      return [["Гол голын өнцөг θ", nf(wrap(th), 0), "°"], ["Зүүний өгсөлт (BDC-ээс)", nf(wrap(th) >= 180 ? yN(th) : 0, 2), "мм"], ["Дэгээ ↔ зүү таарах өнцөг", nf(thM, 1), "°"],
        ["Гогцооны тэлэлт b / нөөц m", `${nf(d.bulge(+P.rise), 2)} / ${nf(d.m, 2)}`, "мм"], ["Алгасах магадлал (1 оёдолд)", nf(d.pSkip * 100, 2), "%"], ["Дээд утас (зүүнд) / шпуль", `${nf(d.Tu, 0)} / ${nf(+P.tb, 0)}`, "сН"],
        ["Холбоосны байрлал (0 доод – 1 дээд)", nf(d.zi, 2)], ["Оргил таталт / бат бөх", `${nf(d.Tpk, 0)} / ${nf(d.Se, 0)}`, "сН"], ["Бодит оёдлын урт", nf(d.sEff, 2), "мм"], ["Оёсон", N ? `${Math.min(N, Math.floor(u))}/${N}` : "—"]];
    },
    busy: () => on || hand || !!drop,
    snap: () => ({ seed, run, u: +u.toFixed(3), on, ang: +ang.toFixed(1) }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, rn = clamp(+s.run | 0, 0, 1e6), same = sd === seed && rn === run && st.length > 0;
      seed = sd; run = rn; ang = wrap(fin(+s.ang, 0)); refresh();
      if (!same && rn > 0) prepare();
      u = st.length ? clamp(fin(+s.u, 0), 0, N) : 0; on = !!s.on && st.length > 0 && u < N && !(brkAt >= 0 && u >= brkAt + (thM - 180) / 360);
      stIM.count = st.length ? clamp(Math.floor(u - 0.75) + 1, 0, N) : 0; setChart(); drawOv(curTh());
    },
    dispose() {},
  };
  return I;
};

/* ======================= cutter — автомат эсгүүр: давхарга дэлгэх, вакуум, хутганы зам ======================= */
M.cutter = (X) => {
  const P = X.p, SC = 4, LM = 3.0, WM = 1.5, X0 = -6, Z0 = -3, TY = 0.5, VAIR = 40 / 60, KNIFE = 72, TOL = 1.0, TPLY = 0.008;
  const FAB = {
    cot: { t: 0.45, gsm: 240, k: 900, c: 0.35, rf: 1.0, slip: 1.0, syn: false, col: "#c8b496", n: "хөвөн твил" },
    pes: { t: 0.12, gsm: 70, k: 250, c: 0.45, rf: 0.6, slip: 2.2, syn: true, col: "#f5a9c9", n: "полиэстер шифон" },
    den: { t: 0.75, gsm: 400, k: 1500, c: 0.2, rf: 1.6, slip: 0.8, syn: false, col: "#3b5b92", n: "жинс" },
    knit: { t: 0.55, gsm: 180, k: 120, c: 0.5, rf: 0.8, slip: 1.3, syn: false, col: "#7fd6a0", n: "трикотаж" } };
  const ORD = { list: "Жагсаалтын дараалал", nn: "Хамгийн ойрын хөрш", opt: "Ойрын хөрш + 2-opt" };
  const fabOf = () => FAB[P.fab] || FAB.cot;
  let seed = 1, pcs = [], stage = 0, vacOn = false, anim = null, sp0 = null, cutR = null, wp = [], wl = [], wT = 0, prog = 0;

  /* ---- маркер (эсгүүрийн зохиомж) ---- */
  function shape(r, x, z, w, h) {
    const k = (r() * 4) | 0, c = Math.min(w, h) * (0.15 + r() * 0.15); let v;
    if (k === 0) v = [[x + c, z], [x + w, z], [x + w, z + h - c], [x + w - c, z + h], [x, z + h], [x, z + c]];
    else if (k === 1) { const d = w * (0.1 + r() * 0.2); v = [[x, z], [x + w, z], [x + w - d, z + h], [x + d, z + h]]; }
    else if (k === 2) v = [[x, z], [x + w, z], [x + w, z + h * 0.6], [x + w / 2, z + h], [x, z + h * 0.6]];
    else v = [[x + w * 0.25, z], [x + w * 0.75, z], [x + w, z + h / 2], [x + w * 0.75, z + h], [x + w * 0.25, z + h], [x, z + h / 2]];
    let per = 0, ar = 0; for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); ar += a[0] * b[1] - b[0] * a[1]; }
    return { v, per, area: Math.abs(ar) / 2, cx: x + w / 2, cz: z + h / 2, nt: 1 + ((r() * 3) | 0) };
  }
  function genMarker() {
    const r = rng(seed); pcs = []; let x = 0.02;
    while (x < LM - 0.25 && pcs.length < 18) {
      const cw = Math.min(0.35 + r() * 0.45, LM - x); let z = 0.02;
      while (z < WM - 0.2 && pcs.length < 18) { const h = Math.min(WM - 0.02 - z, 0.25 + r() * 0.45); if (h < 0.18 || cw < 0.22) break; pcs.push(shape(r, x, z, cw - 0.03, h - 0.03)); z += h; }
      x += cw;
    }
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // замын дараалал: 2 хазалт (конвейер) — эхний хагасын эд анги эхэнд; vertex-ээр орж, тойроод тэр цэгтээ гарна
  function route(kind) {
    const idx = pcs.map((_, i) => i), bite = (i) => (pcs[i].cx < LM / 2 ? 0 : 1), seq = []; let cur = [0, 0];
    for (const b of [0, 1]) {
      let pool = idx.filter((i) => bite(i) === b);
      if (kind !== "list") {
        const s = []; let c = cur; while (pool.length) { let bi = 0, bd = Infinity; pool.forEach((i, j) => { for (const v of pcs[i].v) { const d = dist(c, v); if (d < bd) { bd = d; bi = j; } } }); const i = pool.splice(bi, 1)[0]; s.push(i); c = [pcs[i].cx, pcs[i].cz]; }
        if (kind === "opt") { const pt = (i) => [pcs[i].cx, pcs[i].cz], L0 = (a, k) => (k < 0 ? cur : pt(a[k]));
          for (let it = 0, imp = true; imp && it < 60; it++) { imp = false;
            for (let i = 0; i < s.length - 1; i++) for (let j = i + 1; j < s.length; j++) {
              const a = L0(s, i - 1), b2 = pt(s[i]), c2 = pt(s[j]), d2 = j + 1 < s.length ? pt(s[j + 1]) : null;
              const before = dist(a, b2) + (d2 ? dist(c2, d2) : 0), after = dist(a, c2) + (d2 ? dist(b2, d2) : 0);
              if (after < before - 1e-9) { const rv = s.slice(i, j + 1).reverse(); s.splice(i, j - i + 1, ...rv); imp = true; } } } }
        pool = s;
      }
      for (const i of pool) { let be = 0, bd = Infinity; pcs[i].v.forEach((v, k) => { const d = dist(cur, v); if (d < bd) { bd = d; be = k; } }); seq.push({ i, e: be, air: bd }); cur = pcs[i].v[be]; }
    }
    const air = seq.reduce((a, s) => a + s.air, 0) + dist(cur, [0, 0]);
    return { seq, air };
  }
  /* ---- дэлгэлт, шахалт, зүсэлтийн тооцоо ---- */
  function spreadCalc() {
    const f = fabOf(), N = +P.ply, e = P.spm === "ff" ? 0.012 : 0.008, vs = P.vs / 60, L1 = LM + 2 * e;
    const tPly = P.spm === "ff" ? L1 / vs + 3 : L1 / vs + LM / (1.5 * vs) + 5, eps = P.ten / f.k;
    return { N, e, tS: N * tPly, eps, shr: 0.7 * eps, edge: 0.8 * Math.pow(P.vs / 50, 1.5) * f.slip * (P.ten < 2 ? 1.4 : 1), H0: N * f.t, kg: N * L1 * WM * f.gsm / 1000, eff: LM / L1 };
  }
  const vEff = () => (P.foil ? +P.vac : 0.3 * P.vac);
  const Hof = (N, vac) => N * fabOf().t * (1 - fabOf().c * (1 - Math.exp(-(vac ? vEff() : 0) / 8)));
  function errOf(H, vc, vac) {
    const f = fabOf(), ratio = 2 * P.kf / (vc * 1000), blunt = 1 + 0.03 * P.sharp / 2;
    return 0.012 * f.rf * vc * (H / 10) ** 2 / Math.sqrt(P.kf / 4000) * blunt + (vac && P.foil ? 0 : 0.6) + Math.max(0, 0.5 - ratio) * 3;
  }
  const tempOf = (H, vc) => 25 + 9 * Math.pow(P.kf / 1000, 1.3) * Math.pow(Math.max(1, H) / 10, 0.7) / Math.sqrt(vc / 10);
  function cutCalc() {
    const f = fabOf(), H = Hof(+P.ply, vacOn), R = route(P.ord), per = pcs.reduce((a, p) => a + p.per, 0), cor = pcs.reduce((a, p) => a + p.v.length, 0), nt = pcs.reduce((a, p) => a + p.nt, 0);
    const stops = Math.floor(per / P.sharp), tMot = per / (P.vc / 60) + R.air / VAIR, t = tMot + cor * 0.35 + nt * 0.6 + pcs.length * 0.8 + 2 * 20 + stops * 4;
    const err = errOf(H, +P.vc, vacOn), T0 = tempOf(H, +P.vc), fuse = f.syn && T0 > 180;
    return { H, R, per, cor, nt, stops, t, tMot, err, T: T0, fuse, ratio: 2 * P.kf / (P.vc * 1000) };
  }

  /* ---- 3D ---- */
  const steel = X.mat("#cbd5e1", { m: 0.8, r: 0.3 });
  X.add(X.box(13.4, TY - 0.03, 6.8, "#1f2937", { r: 0.6 }), 0, 0, 0); X.add(X.box(13.2, 0.03, 6.6, "#475569", { r: 0.95 }), 0, TY - 0.03, 0);
  for (const z of [-3.5, 3.5]) X.add(X.box(13.4, 0.12, 0.14, steel), 0, TY, z);
  const cvT = document.createElement("canvas"); cvT.width = 1024; cvT.height = 512; const cx = cvT.getContext("2d"), tex = new T.CanvasTexture(cvT); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
  const cvS = document.createElement("canvas"); cvS.width = 8; cvS.height = 64; const cs = cvS.getContext("2d"), stex = new T.CanvasTexture(cvS); stex.encoding = T.sRGBEncoding; stex.wrapS = stex.wrapT = T.RepeatWrapping;
  const mTop = new T.MeshStandardMaterial({ map: tex, roughness: 0.92 }), mSide = new T.MeshStandardMaterial({ map: stex, roughness: 0.92 });
  const lay = new T.Mesh(boxG(LM * SC, 1, WM * SC), [mSide, mSide, mTop, mSide, mSide, mSide]); at(X.g, lay, 0, TY, 0); lay.scale.y = 0.001; lay.visible = false;
  const foil = at(X.g, new T.Mesh(boxG(LM * SC + 0.3, 0.01, WM * SC + 0.3), own(X, "#e0f2fe", { op: 0.28, r: 0.1 })), 0, TY, 0); foil.visible = false;
  const gy = at(X.g, new T.Group(), -6.5, 0, 0);
  for (const z of [-3.5, 3.5]) at(gy, X.box(0.34, 2.0, 0.3, "#e2e8f0", { r: 0.5 }), 0, TY + 0.1, z);
  at(gy, X.box(0.42, 0.34, 7.3, "#e2e8f0", { r: 0.5 }), 0, TY + 1.9, 0);
  const hd = at(gy, new T.Group(), 0, 0, 0);
  at(hd, X.rbox(0.7, 0.6, 0.6, 0.06, "#f59e0b", { r: 0.5 }), 0, TY + 1.45, 0);
  const knife = at(hd, X.box(0.04, 0.7, 0.14, steel), 0, TY, 0);
  const ring = at(hd, new T.Mesh(new T.TorusGeometry(0.14, 0.025, 8, 24), steel), 0, TY + 0.1, 0, Math.PI / 2, 0, 0);
  const spr = at(X.g, new T.Group(), 6.5, 0, 0);
  at(spr, X.rbox(0.9, 1.5, 7.0, 0.08, "#0ea5e9", { r: 0.5 }), 0, TY + 0.65, 0);
  const roll = at(spr, zcyl(X, 0.38, 6.2, own(X, "#c8b496", { r: 0.9 })), -0.6, TY + 1.4, 0);
  const sheet = at(spr, new T.Mesh(boxG(0.02, 1, WM * SC), own(X, "#c8b496", { r: 0.9, side: true })), -0.75, TY, 0);
  const pth = pline(X, 400, "#facc15"); pth.ln.position.y = 0.002;
  const hmi = panel(X, 2.4, 1.3, 1.6, { px: 768 }); X.add(hmi.g, 7.5, 0, 2.7, -0.5);
  X.label("Вакуум ширээ (щеткан гадаргуу)", [-6.6, TY + 0.1, 3.4]); X.label("Дэлгэгч", [6.5, TY + 2.4, -3.2]); X.label("Зүсэх толгой", [-6.5, TY + 2.4, 0]);

  function paintSide() { const f = fabOf(), c0 = X.col(f.col); cs.fillStyle = f.col; cs.fillRect(0, 0, 8, 64); cs.fillStyle = "rgba(0,0,0,.22)"; for (let i = 0; i < 8; i++) cs.fillRect(0, i * 8 + 6, 8, 2); stex.needsUpdate = true; roll.material.color.copy(c0); sheet.material.color.copy(c0); }
  const PXm = 1024 / LM, PZm = 512 / WM;
  function paintTop() {
    const f = fabOf(); cx.fillStyle = f.col; cx.fillRect(0, 0, 1024, 512);
    cx.lineJoin = "round";
    pcs.forEach((p, k) => {
      cx.beginPath(); p.v.forEach((v, i) => (i ? cx.lineTo(v[0] * PXm, v[1] * PZm) : cx.moveTo(v[0] * PXm, v[1] * PZm))); cx.closePath();
      cx.fillStyle = "rgba(255,255,255,.18)"; cx.fill(); cx.strokeStyle = "rgba(15,23,42,.75)"; cx.lineWidth = 3; cx.stroke();
      const a = p.v[0], b = p.v[1]; for (let j = 0; j < p.nt; j++) { const t = (j + 1) / (p.nt + 1), x = lerp(a[0], b[0], t) * PXm, z = lerp(a[1], b[1], t) * PZm; cx.beginPath(); cx.moveTo(x - 6, z); cx.lineTo(x, z + 10); cx.lineTo(x + 6, z); cx.stroke(); }
      txt(cx, String(k + 1), p.cx * PXm, p.cz * PZm, { a: "center", f: F(26, 800), c: "#0f172a" });
    });
    if (wp.length > 1) { // хийсэн зам
      const s = prog * wT; cx.lineWidth = 4;
      for (let i = 1; i < wp.length && wl[i - 1] < s; i++) { const a = wp[i - 1], b = wp[i], t = clamp((s - wl[i - 1]) / Math.max(1e-9, wl[i] - wl[i - 1]), 0, 1);
        cx.strokeStyle = b.c ? "#b91c1c" : "rgba(250,204,21,.9)"; cx.setLineDash(b.c ? [] : [10, 8]); cx.beginPath(); cx.moveTo(a.x * PXm, a.z * PZm); cx.lineTo(lerp(a.x, b.x, t) * PXm, lerp(a.z, b.z, t) * PZm); cx.stroke(); }
      cx.setLineDash([]);
    }
    tex.needsUpdate = true;
  }
  function buildWay() {
    wp = [{ x: 0, z: 0, c: false }]; for (const s of cutR.R.seq) { const v = pcs[s.i].v, n = v.length; wp.push({ x: v[s.e][0], z: v[s.e][1], c: false }); for (let k = 1; k <= n; k++) { const q = v[(s.e + k) % n]; wp.push({ x: q[0], z: q[1], c: true }); } }
    wp.push({ x: 0, z: 0, c: false });
    // хугацааны жин: зүсэлт v_c, агаар v_air (бодит харьцаагаар)
    wl = []; let acc = 0; for (let i = 1; i < wp.length; i++) { const d = Math.hypot(wp[i].x - wp[i - 1].x, wp[i].z - wp[i - 1].z); acc += d / (wp[i].c ? P.vc / 60 : VAIR); wl.push(acc); } wl.unshift(0); wT = acc || 1;
    // 3D шугам — агаарын шилжилт
    let n = 0; for (let i = 1; i < wp.length && n < 398; i++) if (!wp[i].c) { pth.p(n++, X0 + wp[i - 1].x * SC, TY + 0.01, Z0 + wp[i - 1].z * SC); pth.p(n++, X0 + wp[i].x * SC, TY + 0.01, Z0 + wp[i].z * SC); }
    pth.n(0);
  }
  const hVis = (Hmm) => Math.max(0.002, Hmm * 0.008);
  function headAt(s) {
    let i = 1; while (i < wl.length - 1 && wl[i] < s) i++; const a = wp[i - 1], b = wp[i], t = clamp((s - wl[i - 1]) / Math.max(1e-9, wl[i] - wl[i - 1]), 0, 1);
    gy.position.x = X0 + lerp(a.x, b.x, t) * SC; hd.position.z = Z0 + lerp(a.z, b.z, t) * SC; return b.c;
  }
  function setChart() {
    X.bars(null);
    if (P.cv === "err") {
      X.chartCfg({ x: "Давхаргын тоо", y: "Доод давхаргын алдаа, мм", type: "line", xr: [10, 120], yr: null, series: [{ n: `v = ${P.vc} м/мин`, c: "#2563eb" }, { n: `v = ${nf(P.vc / 2, 1)} м/мин`, c: "#16a34a" }], lines: [{ y: TOL, n: "хүлцэл 1 мм", c: "#e11d48" }, { x: +P.ply, n: "одоо", c: "#7c3aed" }] });
      const a = [], b = []; for (let n = 10; n <= 120; n += 5) { const H = Hof(n, true); if (H > KNIFE) break; a.push([n, errOf(H, +P.vc, true)]); b.push([n, errOf(H, P.vc / 2, true)]); } X.plotSet(0, a); X.plotSet(1, b);
    } else if (P.cv === "heat") {
      const H = Hof(+P.ply, true);
      X.chartCfg({ x: "Зүсэх хурд, м/мин", y: "Хутганы температур, °C", type: "line", xr: [5, 25], yr: null, series: [{ n: `${P.kf} эрг/мин`, c: "#e11d48" }, { n: `${Math.max(2000, P.kf - 1500)} эрг/мин`, c: "#2563eb" }], lines: fabOf().syn ? [{ y: 180, n: "синтетик наалдах ~180 °C", c: "#f59e0b" }, { x: +P.vc, n: "одоо", c: "#7c3aed" }] : [{ x: +P.vc, n: "одоо", c: "#7c3aed" }] });
      const a = [], b = [], k0 = P.kf; for (let v = 5; v <= 25; v += 1) { a.push([v, tempOf(H, v)]); P.kf = Math.max(2000, k0 - 1500); b.push([v, tempOf(H, v)]); P.kf = k0; } X.plotSet(0, a); X.plotSet(1, b);
    } else {
      X.chartCfg({ x: "Зүсэх дараалал", y: "Агаарын шилжилт, м", type: "line", xr: null, yr: null, series: [], lines: [] });
      if (pcs.length) X.bars(["list", "nn", "opt"].map((k, i) => [ORD[k].split(" ")[0] + (k === "opt" ? " +2-opt" : k === "nn" ? " ойрын" : ""), +nf(route(k).air, 2), ["#94a3b8", "#2563eb", "#16a34a"][i]]));
    }
  }
  function hmiDraw() {
    const sp = sp0, c = cutR;
    hmi.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, "ЭСГҮҮРИЙН ЦОГЦ · HMI", 20, 30, { f: F(26, 800), c: "#38bdf8" });
      const L2 = [[`Маркер: ${pcs.length} эд анги, ${nf(pcs.reduce((a, p) => a + p.per, 0), 1)} м контур`, "#e2e8f0"], [`Давхарга: ${stage ? sp.N : 0} · H₀ ${stage ? nf(sp.H0, 1) : "—"} мм → H ${stage ? nf(Hof(sp.N, vacOn), 1) : "—"} мм`, "#e2e8f0"],
        [`Вакуум: ${vacOn ? P.vac + " кПа" : "унтраатай"} · хальс ${P.foil ? "тийм" : "үгүй"}`, vacOn ? "#86efac" : "#fca5a5"], [`Хутга: ${P.kf} эрг/мин · ${P.vc} м/мин · ${nf(2 * P.kf / (P.vc * 1000), 2)} цохилт/мм`, "#e2e8f0"],
        [c ? `Алдаа ${nf(c.err, 2)} мм · T ${nf(c.T, 0)} °C · ${nf(c.t, 0)} с` : "Зүсэлт хийгдээгүй", c ? (c.err <= TOL && !c.fuse ? "#86efac" : "#fca5a5") : "#94a3b8"]];
      L2.forEach(([s, cc], i) => txt(g, s, 20, 80 + i * 44, { f: F(22, 700), c: cc, mw: W - 40 })); });
  }
  function rebuildLay() { paintSide(); stage = 0; vacOn = false; cutR = null; wp = []; prog = 0; anim = null; lay.visible = false; foil.visible = false; pth.n(0); paintTop(); hmiDraw(); setChart(); }
  function endSpread() {
    anim = null; stage = 1; lay.visible = true; lay.scale.y = hVis(sp0.H0); stex.repeat.set(1, Math.max(1, sp0.N / 8)); spr.position.x = 6.5; sheet.visible = false;
    X.row(["Дэлгэлт", `${sp0.N} / ${nf(sp0.H0, 1)}`, `${P.spm === "ff" ? "F/F зигзаг" : "F/U нэг чиглэл"}, ${P.vs} м/мин`, +nf(sp0.tS, 0), "—", `сулралт ${nf(sp0.shr * 100, 2)} %`, "—", `${nf(sp0.kg, 1)} кг, гарц ${nf(sp0.eff * 100, 1)} %, ирмэг σ ${nf(sp0.edge, 1)} мм`]);
    X.step(0); hmiDraw();
  }
  function endVac() { anim = null; lay.scale.y = hVis(Hof(sp0.N, true)); }
  function finishCut() {
    anim = null; prog = 1; paintTop(); const c = cutR, sp = sp0, best = Math.min(route("nn").air, route("opt").air, route("list").air);
    const rate = sp.N * pcs.length / ((sp.tS + c.t) / 60);
    X.row(["Зүсэлт", `${sp.N} / ${nf(c.H, 1)}`, `${ORD[P.ord]}, ${P.vc} м/мин`, +nf(c.t, 0), +nf(c.R.air, 2), +nf(c.err, 2), +nf(c.T, 0), `${c.err <= TOL ? "хүлцэлд" : "хүлцлээс гарсан"}${c.fuse ? ", давхарга наалдсан" : ""}`]);
    const sc = score([[c.err <= TOL, 25, `Доод давхаргын алдаа ≤ ${TOL} мм (${nf(c.err, 2)} мм)`], [!c.fuse, 15, `Синтетик давхарга наалдаагүй (хутга ${nf(c.T, 0)} °C)`], [sp.shr <= 0.005, 15, `Сулралтын агшилт ≤ 0.5 % (${nf(sp.shr * 100, 2)} %)`],
      [c.R.air <= best * 1.1 + 1e-9, 15, `Агаарын шилжилт оновчтойд ойр (${nf(c.R.air, 1)} / ${nf(best, 1)} м)`], [rate >= 50, 20, `Бүтээмж ≥ 50 эд анги/мин (${nf(rate, 0)})`], [vacOn && P.foil, 10, "Вакуум + хальсан бүрээс"]]);
    X.result(`${sc.html}Дэлгэлт ${nf(sp.tS / 60, 1)} мин + зүсэлт ${nf(c.t / 60, 1)} мин (хурцлах зогсолт ${c.stops}, хазалт 2). ${c.ratio < 0.5 ? "Хутганы цохилт/мм бага — даавуу чирэгдэнэ. " : ""}${c.H > 50 ? "Өндөр давхаргад хутганы хазайлт H²-тай пропорциональ өснө. " : ""}`);
    X.step(3); X.step(4); hmiDraw();
  }

  const I = {
    title: "Автомат эсгүүрийн машин: давхарга дэлгэх, вакуумаар шахах, хутганы замын оновчлол",
    goal: "Конвейертэй автомат эсгүүрийн цогцод (дэлгэгч + вакуум ширээ + хэлбэлздэг хутгатай CNC толгой) даавууны давхаргыг <b>дэлгэх</b> горим, хурд, таталтыг сонгож, <b>вакуум ба хальсаар</b> шахаж, хутганы давтамж, зүсэх хурд, хурцлах интервал ба <b>замын дараалал</b>-ыг тохируулан доод давхаргын нарийвчлал, хутганы халалт, агаарын шилжилт, мөчлөгийн хугацааг хэмжинэ.",
    kit: ["Автомат дэлгэгч (ирмэг тэгшлэгч мэдрэгч, үзүүрийн хайч/нугалагч)", "Конвейертэй вакуум ширээ (щеткан гадаргуу), полиэтилен хальс", "Хэлбэлздэг шулуун хутгатай CNC толгой (хутга 72 мм, автомат хурцлагч, ховил гаргагч)", "Маркерын файл (эд ангийн контур, ховил)", "Шугам, штангенциркуль — доод ба дээд давхаргын хэмжээг харьцуулах"],
    theory: "<p><b>Дэлгэлт:</b> F/F (нүүр-нүүрээр зигзаг) горимд дэлгэгч хоёр тийш ажилладаг; F/U (нэг чиглэл) горимд давхарга бүрийг үзүүрт тасдаж хоосон буцна — хавтгай хээ, үстэй (nap), чиглэлтэй даавуунд заавал. Давхаргын хугацаа t = L/v + t<sub>эргэлт</sub>. Таталт F нь суналт ε = F/k үүсгэж, зүссэний дараа ~70 % нь сулралтаар агшина (эд анги богиносно) — трикотажид F ≈ 0.</p>" +
      "<p><b>Шахалт:</b> H = H₀·[1 − c·(1 − e<sup>−p/p₀</sup>)], p₀ ≈ 8 кПа; хальсгүй бол агаар нэвчиж p<sub>эфф</sub> ≈ 0.3·p, давхарга зүсэх үед гулсана. H нь хутганы ажлын уртаас (72 мм) хэтэрч болохгүй.</p>" +
      "<p><b>Хутга:</b> хажуугийн хүч ∝ v<sub>c</sub>·H, консол хутганы хазайлт δ = F·L³/(3EI) ⇒ доод давхаргын алдаа δ ≈ k·r<sub>f</sub>·v<sub>c</sub>·(H/10)²·b/√(n/4000) (b — мохолт). Цохилт/мм = 2n/(1000·v<sub>c</sub>) ≥ 0.5 байхгүй бол даавууг чирнэ. Үрэлтийн дулаан T ≈ 25 + 9·(n/1000)<sup>1.3</sup>·(H/10)<sup>0.7</sup>/√(v<sub>c</sub>/10); полиэстерт ~180 °C-ээс давхарга наалдана. (сургалтын утга)</p>" +
      "<p><b>Зам:</b> t = ΣP/v<sub>c</sub> + n<sub>булан</sub>·0.35 + n<sub>ховил</sub>·0.6 + n<sub>эд анги</sub>·0.8 + L<sub>агаар</sub>/v<sub>агаар</sub> + 2 хазалт × 20 с + хурцлалт. Агаарын замыг хамгийн ойрын хөрш ба 2-opt (TSP-ийн эвристик) аргаар богиносгоно.</p>",
    safety: "Зүсэх толгойн хөдөлгөөний бүсэд гэрлэн хашаа ба яаралтай зогсоох товчийг шалгана; хутга, хурцлагчид гар бүү хүргэ — хутга солихдоо тэжээлийг салгаж (LOTO), зүсэлтэд тэсвэртэй бээлий өмсөнө; дэлгэгчийн ороомгийн хавчих цэгээс хол бай; вакуум сэнсний дуу чимээнд чихэвч хэрэглэнэ.",
    steps: ["Даавуу, давхаргын тоо, дэлгэх горим, хурд, таталтыг сонгоод давхаргаа дэлгэ", "Вакуумын даралт ба хальсаа тохируулж давхаргыг шахаж H-ийг хэмж", "Хутганы давтамж, зүсэх хурд, хурцлах интервалыг сонго (алдаа ба температурын графикаар)", "Зүсэх дарааллыг харьцуулж хамгийн богино агаарын замтайг сонго", "Зүсэлт хийж доод давхаргын алдаа, хутганы температур, хугацааг бүртгэ", "Оноо ≥ 85 болтол параметрээ оновчилж дүгнэ"],
    params: [
      { k: "fab", n: "Даавуу", opts: [["cot", "Хөвөн твил 240 г/м², 0.45 мм"], ["pes", "Полиэстер шифон 70 г/м², 0.12 мм"], ["den", "Жинс 400 г/м², 0.75 мм"], ["knit", "Трикотаж 180 г/м², 0.55 мм"]], v: "cot" },
      { k: "ply", n: "Давхаргын тоо", min: 10, max: 120, step: 5, v: 60 },
      { k: "spm", n: "Дэлгэх горим", opts: [["ff", "F/F — нүүр-нүүрээр, зигзаг"], ["ow", "F/U — нэг чиглэлд, нүүр дээш"]], v: "ff" },
      { k: "vs", n: "Дэлгэх хурд", u: "м/мин", min: 20, max: 100, step: 5, v: 60 },
      { k: "ten", n: "Дэлгэх таталт", u: "Н", min: 0, max: 30, step: 1, v: 8 },
      { k: "vac", n: "Вакуумын даралт", u: "кПа", min: 5, max: 30, step: 1, v: 18 },
      { k: "foil", n: "Полиэтилен хальсан бүрээс", bool: true, v: true },
      { k: "kf", n: "Хутганы хэлбэлзлийн давтамж", u: "эрг/мин", min: 2000, max: 6000, step: 100, v: 4000 },
      { k: "vc", n: "Зүсэх хурд", u: "м/мин", min: 4, max: 25, step: 1, v: 12 },
      { k: "sharp", n: "Хутга хурцлах интервал", u: "м", min: 2, max: 20, step: 1, v: 8 },
      { k: "ord", n: "Зүсэх дараалал", opts: [["list", "Жагсаалтын дараалал"], ["nn", "Хамгийн ойрын хөрш"], ["opt", "Ойрын хөрш + 2-opt"]], v: "list" },
      { k: "cv", n: "График", opts: [["path", "Агаарын шилжилт — дарааллаар"], ["err", "Доод давхаргын алдаа – давхаргын тоо"], ["heat", "Хутганы температур – хурд"]], v: "path" },
    ],
    actions: [{ k: "spread", n: "Давхарга дэлгэх", icon: "play", pri: true }, { k: "vac", n: "Вакуум асаах", icon: "bolt" }, { k: "cut", n: "Зүсэх (CNC)", icon: "zap" }, { k: "cmp", n: "Дарааллыг харьцуулах", icon: "check" }, { k: "new", n: "Шинэ маркер", icon: "shuffle" }],
    chart: { x: "Дараалал", y: "м", type: "line", series: [] },
    cols: ["Үе шат", "Давхарга / H, мм", "Горим / дараалал", "Хугацаа, с", "Агаарын зам, м", "Доод давхаргын алдаа, мм", "Хутга, °C", "Тэмдэглэл"],
    view: { pos: [3.5, 9.5, 11.5], target: [0, 0.6, 0] },
    reset() { seed = newSeed(); genMarker(); rebuildLay(); gy.position.x = -6.5; hd.position.z = 0; spr.position.x = 6.5; sheet.visible = false; X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (anim && anim.k === "cut") { anim = null; X.note("Тохиргоо өөрчлөгдсөн — зүсэлтийг зогсоов"); }
      if (["fab", "ply", "spm", "vs", "ten"].includes(k)) { rebuildLay(); return; }
      if ((k === "vac" || k === "foil") && stage >= 1 && !anim) { lay.scale.y = hVis(Hof(sp0.N, vacOn)); foil.visible = vacOn && !!P.foil; }
      if (k === "ord" && cutR) { cutR = null; wp = []; prog = 0; pth.n(0); paintTop(); }
      hmiDraw(); setChart();
    },
    onAction(k) {
      if (k === "spread") { if (anim && anim.k === "cut") { X.note("Зүсэлт явагдаж байна", true); return; } sp0 = spreadCalc(); stage = 0; vacOn = false; cutR = null; wp = []; prog = 0; pth.n(0); paintTop(); foil.visible = false; lay.visible = true; stex.repeat.set(1, Math.max(1, sp0.N / 8)); anim = { k: "spread", t: 0, T: 6 }; return; }
      if (k === "vac") { if (anim?.k === "spread") endSpread(); if (stage < 1) { X.note("Эхлээд давхарга дэлгэ", true); return; } if (anim?.k === "cut") return; vacOn = true; stage = Math.max(stage, 2); foil.visible = !!P.foil; anim = { k: "vac", t: 0, T: 1.2, h0: lay.scale.y, h1: hVis(Hof(sp0.N, true)) };
        const H = Hof(sp0.N, true); X.row(["Вакуум", `${sp0.N} / ${nf(H, 1)}`, `${P.vac} кПа, ${P.foil ? "хальстай" : "хальсгүй"}`, 0, "—", "—", "—", `шахалт ${nf((1 - H / sp0.H0) * 100, 0)} %${H > KNIFE ? " — хутганаас өндөр!" : ""}`]); X.step(1); hmiDraw(); return; }
      if (k === "cut") {
        if (anim?.k === "spread") endSpread(); if (anim?.k === "vac") endVac(); if (anim?.k === "cut") return;
        if (stage < 1) { X.note("Эхлээд давхарга дэлгэ", true); return; }
        const H = Hof(sp0.N, vacOn); if (H > KNIFE) { X.row(["Зүсэлт", `${sp0.N} / ${nf(H, 1)}`, "—", 0, "—", "—", "—", `H > ${KNIFE} мм — хутга хүрэхгүй`]); X.result(`<b>Зүсэх боломжгүй:</b> давхаргын өндөр ${nf(H, 1)} мм нь хутганы ажлын уртаас (${KNIFE} мм) их. Давхаргын тоог бууруул эсвэл вакуумаар шахаарай.`); return; }
        if (!vacOn) X.note("Вакуумгүй зүсэж байна — давхарга гулсана", true);
        cutR = cutCalc(); buildWay(); prog = 0; anim = { k: "cut", t: 0, T: 12 }; X.step(2); return;
      }
      if (k === "cmp") {
        for (const o of ["list", "nn", "opt"]) { const R = route(o), per = pcs.reduce((a, p) => a + p.per, 0); X.row(["Дараалал", `${pcs.length} эд анги`, ORD[o], +nf(per / (P.vc / 60) + R.air / VAIR, 0), +nf(R.air, 2), "—", "—", o === P.ord ? "сонгосон" : ""]); }
        X.step(3); if (P.cv !== "path") X.setParam("cv", "path"); setChart(); return;
      }
      if (k === "new") { seed = (seed * 1664525 + 1013904223) >>> 0; genMarker(); rebuildLay(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!anim) { knife.position.y = TY + (lay.visible ? lay.scale.y : 0) + 0.02; return; }
      anim.t += dt; const a = anim, u = clamp(a.t / a.T, 0, 1);
      if (a.k === "spread") { const pass = u * 10, f = pass - Math.floor(pass), dir = Math.floor(pass) % 2; spr.position.x = dir ? lerp(-6.4, 6.4, f) : lerp(6.4, -6.4, f); lay.scale.y = hVis(sp0.H0 * Math.max(0.02, u)); sheet.visible = true; sheet.scale.y = 1.4 - lay.scale.y; sheet.position.y = TY + lay.scale.y; if (u >= 1) endSpread(); }
      else if (a.k === "vac") { lay.scale.y = lerp(a.h0, a.h1, sm(u)); if (u >= 1) endVac(); }
      else if (a.k === "cut") {
        prog = u; const c = headAt(prog * wT), top = TY + lay.scale.y; knife.position.y = c ? TY + 0.005 + Math.sin(a.t * 80) * 0.03 : top + 0.25; ring.position.y = top + 0.03;
        let n = 0; const s = prog * wT; for (let i = 1; i < wp.length && n < 398; i++) { if (wp[i].c || wl[i - 1] > s) continue; pth.p(n++, X0 + wp[i - 1].x * SC, top + 0.02, Z0 + wp[i - 1].z * SC); const t = clamp((s - wl[i - 1]) / Math.max(1e-9, wl[i] - wl[i - 1]), 0, 1); pth.p(n++, X0 + lerp(wp[i - 1].x, wp[i].x, t) * SC, top + 0.02, Z0 + lerp(wp[i - 1].z, wp[i].z, t) * SC); }
        pth.n(n);
        a.g = (a.g || 0) + dt; if (a.g > 0.1) { a.g = 0; paintTop(); }
        if (u >= 1) finishCut();
      }
    },
    read() {
      const sp = sp0 || spreadCalc(), H = Hof(sp.N, vacOn), c = cutR;
      return [["Давхарга / өндөр H₀ → H", `${sp.N} / ${nf(sp.H0, 1)} → ${nf(H, 1)}`, "мм"], ["Дэлгэлтийн хугацаа", nf(sp.tS / 60, 1), "мин"], ["Сулралтын агшилт", nf(sp.shr * 1000, 1), "мм/м"], ["Даавууны зарцуулалт", nf(sp.kg, 1), "кг"],
        ["Хутганы цохилт / мм", nf(2 * P.kf / (P.vc * 1000), 2)], ["Доод давхаргын алдаа (тооцоо)", nf(errOf(H, +P.vc, vacOn), 2), "мм"], ["Хутганы температур", nf(tempOf(H, +P.vc), 0), "°C"],
        ["Агаарын зам (сонгосон)", nf(route(P.ord).air, 2), "м"], ["Зүсэлтийн явц", c ? nf(prog * 100, 0) : "—", "%"]];
    },
    busy: () => !!anim,
    snap: () => ({ seed, stage, vac: vacOn, k: anim ? anim.k : "", t: anim ? +anim.t.toFixed(2) : 0, cut: !!cutR }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, st = clamp(s.stage | 0, 0, 3);
      if (sd !== seed) { seed = sd; genMarker(); rebuildLay(); }
      const kind = ["spread", "vac", "cut"].includes(s.k) ? s.k : "", t = clamp(fin(+s.t, 0), 0, 12);
      if (anim && anim.k === kind) { anim.t = Math.max(anim.t, t); return; }
      if (st >= 1 || kind) { sp0 = spreadCalc(); paintSide(); stage = Math.max(1, st); lay.visible = true; stex.repeat.set(1, Math.max(1, sp0.N / 8)); vacOn = !!s.vac; foil.visible = vacOn && !!P.foil; lay.scale.y = hVis(Hof(sp0.N, vacOn)); }
      if (kind === "spread") { stage = 0; anim = { k: "spread", t, T: 6 }; }
      else if (kind === "cut" || s.cut) { cutR = cutCalc(); buildWay(); if (kind === "cut") { anim = { k: "cut", t, T: 12 }; prog = t / 12; } else { anim = null; prog = 1; } paintTop(); }
      else anim = null;
      hmiDraw(); setChart();
    },
    dispose() { tex.dispose(); stex.dispose(); mTop.dispose(); mSide.dispose(); },
  };
  return I;
};

/* ======================= loom — рапирт нэхмэлийн машины механизмын цагийн диаграмм ======================= */
M.loom = (X) => {
  const P = X.p, KS = 0.011, XF = -1.0, YF = 2.4, LF = 200, LB = 450, HRAP = 12, CMIN = 3, NW = 18, WZ = 2.0, XC = -2.2, YC = 0.9;
  const XA = XF + LF * KS + 0.05, XB = XA + 0.22, FLIM = 12, TLIM = 125, VLIM = 45;
  const A = { yA: new Float32Array(361), d: new Float32Array(361), z: new Float32Array(361), hr: new Float32Array(361), c: new Float32Array(361), a: new Float32Array(361), M: new Float32Array(361), T: new Float32Array(361) };
  let TH = 0, runOn = false, inch = false, R = null, swp = null, nChk = 0;
  const hg = gate(8), cRed = X.col("#ef4444"), cBlk = X.col("#000000");
  const sley = (th) => { if (P.sd === "cam") { const h = P.bs / 2, t = (((th % 360) + 540) % 360) - 180; return Math.abs(t) >= h ? 2 * P.r : P.r * (1 - Math.cos(Math.PI * t / h)); } const l = 1 / P.rl, s = Math.sin(th * D2R); return P.r * ((1 - Math.cos(th * D2R)) + l * (1 - Math.sqrt(Math.max(0, 1 - (s / l) ** 2)))); };
  // галаа 1-ийн байрлал (−1…+1): гармоник кам, хөдлөх өнцөг β = 360° − зогсолт, θ<sub>c</sub> — тэгшрэх (солигдох) өнцөг; галаа 2 = −галаа 1
  function heald(th) { const beta = Math.max(20, 360 - P.dwell), k = Math.round((th - P.cross) / 360), d = th - P.cross - 360 * k, y = Math.abs(d) >= beta / 2 ? Math.sign(d) : Math.sin(d / (beta / 2) * Math.PI / 2); return ((((k % 2) + 2) % 2) === 0 ? 1 : -1) * y; }
  const inShed = (th) => th >= P.tin && th <= P.tout;
  const rapZ = (th) => { if (!inShed(th)) return 0; const s = th <= 180 ? (th - P.tin) / (180 - P.tin) : (P.tout - th) / (P.tout - 180); return (1 - Math.cos(Math.PI * clamp(s, 0, 1))) / 2; };
  function calc() {
    const w = P.rpm * TAU / 60, W = P.wid / 100, ease = P.ease ? 0.6 : 1, psi = clamp(360 - P.cross, 0, 90), T0 = +P.t0;
    let cmin = Infinity, cAt = 0, aMax = 0, Tpk = 0, Msum = 0, Mpk = 0;
    for (let i = 0; i <= 360; i++) {
      const th = i, y = heald(th + 360), d = sley(th), d1 = (sley(th + 1) - sley(th - 1)) / (2 * D2R), d2 = (sley(th + 1) - 2 * d + sley(th - 1)) / (D2R * D2R);
      const a = d2 / 1000 * w * w, M = P.ms * a * d1 / 1000, h = P.hs / 2 * Math.abs(y), eps = (Math.hypot(LF, h) + Math.hypot(LB, h) - LF - LB) / 2150, tr = ((th + 180) % 360) - 180;
      const T = T0 + 250 * eps * ease * 100 + T0 * (0.4 + 0.02 * psi) * Math.exp(-((tr / 8) ** 2)), hr = P.hs * Math.abs(y) * Math.max(0, d - 5) / LF, c = hr - HRAP;
      A.yA[i] = P.hs / 2 * y; A.d[i] = d; A.z[i] = rapZ(th) * 100; A.hr[i] = hr; A.c[i] = c; A.a[i] = a; A.M[i] = M; A.T[i] = T;
      if (inShed(th) && c < cmin) { cmin = c; cAt = th; } aMax = Math.max(aMax, Math.abs(a)); Tpk = Math.max(Tpk, T); if (i < 360) Msum += M; Mpk = Math.max(Mpk, Math.abs(M));
    }
    const Mm = Msum / 360; let E = 0, Emin = 0, Emax = 0; for (let i = 0; i < 360; i++) { E += (A.M[i] - Mm) * D2R; Emin = Math.min(Emin, E); Emax = Math.max(Emax, E); }
    const t1 = (180 - P.tin) / 360 * 60 / P.rpm, t2 = (P.tout - 180) / 360 * 60 / P.rpm, vR = Math.max((W / 2) * (Math.PI / 2) / t1, (W / 2) * (Math.PI / 2) / t2);
    return { w, W, psi, cmin, cAt, aMax, F: P.ms * aMax / 1000, Tpk, Mpk, dE: Emax - Emin, J: (Emax - Emin) / (0.02 * w * w), vR, ins: P.rpm * W };
  }

  /* ---- 3D ---- */
  const steel = X.mat("#cbd5e1", { m: 0.8, r: 0.3 }), frameC = "#1e3a5f";
  for (const z of [-(WZ + 0.55), WZ + 0.55]) { X.add(X.rbox(8.2, 0.35, 0.3, 0.05, frameC), 1.0, 0, z); X.add(X.rbox(0.35, 3.0, 0.3, 0.05, frameC), -2.9, 0, z); X.add(X.rbox(0.35, 3.2, 0.3, 0.05, frameC), 4.9, 0, z); X.add(X.rbox(7.8, 0.25, 0.3, 0.05, frameC), 1.0, 3.0, z); }
  at(X.g, zcyl(X, 0.75, 2 * WZ + 0.6, "#8b5a2b"), 5.0, 1.3, 0); at(X.g, zcyl(X, 0.62, 2 * WZ, own(X, "#f1f5f9", { r: 0.9 })), 5.0, 1.3, 0.001);
  at(X.g, zcyl(X, 0.1, 2 * WZ + 0.8, steel), 4.2, YF + 0.3, 0);
  const hf = [XA, XB].map((x, s) => {
    const g = at(X.g, new T.Group(), x, YF, 0);
    for (const y of [-0.9, 0.9]) at(g, X.box(0.07, 0.1, 2 * WZ + 0.4, s ? "#f59e0b" : "#0ea5e9", { r: 0.5 }), 0, y - 0.05, 0);
    for (const z of [-(WZ + 0.2), WZ + 0.2]) at(g, X.box(0.07, 1.9, 0.07, s ? "#f59e0b" : "#0ea5e9"), 0, -0.95, z);
    const im = imesh(X, boxG(0.012, 1.8, 0.012, 0, -0.9), X.mat("#94a3b8", { m: 0.7 }), NW, g); for (let k = 0; k < NW; k++) put(im, k, 0, 0, -WZ + (k * 2 + s + 0.5) * WZ / NW); im.instanceMatrix.needsUpdate = true;
    return g;
  });
  const reed = at(X.g, new T.Group(), XF, 0, 0);
  at(reed, X.box(0.05, 1.05, 2 * WZ, X.mat("#94a3b8", { m: 0.85, r: 0.25, op: 0.55 })), 0, YF - 0.38, 0);
  at(reed, X.box(0.32, 0.06, 2 * WZ + 0.3, "#475569", { m: 0.4 }), -0.12, YF - 0.44, 0);
  for (const z of [-(WZ + 0.2), WZ + 0.2]) at(reed, X.box(0.12, YF - 0.75, 0.12, "#334155", { m: 0.5 }), 0, 0.3, z);
  const cvC = document.createElement("canvas"); cvC.width = 128; cvC.height = 128; const cc = cvC.getContext("2d"); cc.fillStyle = "#e8e2d0"; cc.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 4) { cc.fillStyle = (i / 4) % 2 ? "rgba(30,58,95,.25)" : "rgba(30,58,95,.08)"; cc.fillRect(i, 0, 2, 128); cc.fillRect(0, i, 128, 2); }
  const ctexC = new T.CanvasTexture(cvC); ctexC.encoding = T.sRGBEncoding; ctexC.wrapS = ctexC.wrapT = T.RepeatWrapping; ctexC.repeat.set(4, 8);
  at(X.g, new T.Mesh(boxG(1.7, 0.02, 2 * WZ), new T.MeshStandardMaterial({ map: ctexC, roughness: 0.9 })), XF - 0.85, YF - 0.02, 0);
  at(X.g, zcyl(X, 0.12, 2 * WZ + 0.6, steel), -2.75, YF - 0.12, 0); at(X.g, zcyl(X, 0.3, 2 * WZ + 0.4, "#64748b"), -2.55, 1.3, 0); at(X.g, zcyl(X, 0.55, 2 * WZ, own(X, "#e8e2d0", { r: 0.9 })), -1.6, 0.62, 0);
  const crank = at(X.g, new T.Group(), XC, YC, WZ + 0.85); at(crank, zcyl(X, 0.5, 0.12, "#334155", { m: 0.6 })); const pin = at(crank, zcyl(X, 0.06, 0.25, "#f59e0b"), 0.45, 0, 0.1);
  const rod = at(X.g, X.box(1, 0.08, 0.08, "#64748b", { m: 0.6 }), 0, 0, WZ + 0.95); rod.geometry.translate(0.5, -0.04, 0);
  const wl = pline(X, NW * 8 + 4, "#e2e8f0", { seg: true }), weft = pline(X, 2, "#dc2626");
  const rapM = [own(X, "#16a34a", { m: 0.5 }), own(X, "#7c3aed", { m: 0.5 })], rh = [0, 1].map((s) => at(X.g, X.box(0.14, 0.06, 0.22, rapM[s]), 0, 0, 0)), tp = [0, 1].map(() => at(X.g, X.box(0.06, 0.012, 1, "#334155"), 0, 0, 0));
  tp.forEach((t) => t.geometry.translate(0, 0, 0.5));
  const hmi = panel(X, 2.6, 1.5, 1.4, { px: 768 }); X.add(hmi.g, -5.6, 0, 1.6, 0.5);
  X.label("Галаа 1 / 2 (кам)", [XA + 0.1, YF + 1.15, -WZ]); X.label("Батан ба зэгс", [XF, YF + 0.85, WZ - 0.3]); X.label("Батаны кривошип", [XC, YC + 0.75, WZ + 0.9]); X.label("Гол утасны ороомог", [5.0, 2.3, -WZ]);

  function hmiDraw() {
    const r = R; hmi.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, "ГОЛ ГОЛ · ЦАГИЙН ДИАГРАММ", 20, 30, { f: F(24, 800), c: "#38bdf8" });
      const th = wrap(TH); g.strokeStyle = "#334155"; g.lineWidth = 10; g.beginPath(); g.arc(120, 150, 70, 0, TAU); g.stroke();
      const seg = (a0, a1, c) => { g.strokeStyle = c; g.beginPath(); g.arc(120, 150, 70, (a0 - 90) * D2R, (a1 - 90) * D2R); g.stroke(); };
      seg(P.tin, P.tout, "#22c55e"); seg(P.cross - 3, P.cross + 3, "#f59e0b"); seg(-4, 4, "#ef4444");
      g.strokeStyle = "#f8fafc"; g.lineWidth = 4; g.beginPath(); g.moveTo(120, 150); g.lineTo(120 + 62 * Math.sin(th * D2R), 150 - 62 * Math.cos(th * D2R)); g.stroke();
      txt(g, `θ = ${nf(th, 0)}°`, 120, 245, { a: "center", f: F(24, 800) });
      const L2 = [[`Рапир ${P.tin}°–${P.tout}° · v ${nf(r.vR, 1)} м/с`, r.vR <= VLIM ? "#86efac" : "#fca5a5"], [`Дэлгэцийн зай min ${nf(r.cmin, 1)} мм (${nf(r.cAt, 0)}°)`, r.cmin >= CMIN ? "#86efac" : "#fca5a5"], [`Батан F ${nf(r.F, 2)} кН · a ${nf(r.aMax, 0)} м/с²`, r.F <= FLIM ? "#86efac" : "#fca5a5"], [`Гол утас T ${nf(r.Tpk, 0)} сН · ψ ${nf(r.psi, 0)}°`, r.Tpk <= TLIM ? "#86efac" : "#fca5a5"], [`Маховик J ${nf(r.J, 2)} кг·м²`, "#e2e8f0"]];
      L2.forEach(([s, c], i) => txt(g, s, 230, 90 + i * 40, { f: F(21, 700), c, mw: W - 240 })); });
  }
  function setChart() {
    X.bars(null); const lines = [{ x: +P.tin, n: "рапир орно", c: "#16a34a" }, { x: +P.tout, n: "гарна", c: "#16a34a" }];
    const ser = (i, arr, k = 1) => { const p = []; for (let t = 0; t <= 360; t += 4) p.push([t, arr[t] * k]); X.plotSet(i, p); };
    if (P.cv === "clr") { X.chartCfg({ x: "θ, °", y: "Зай, мм", type: "line", xr: [0, 360], yr: null, series: [{ n: "Зэгсний өмнөх дэлгэцийн өндөр", c: "#2563eb" }, { n: "Рапирын толгойн дээрх зай", c: "#e11d48" }], lines: lines.concat([{ y: CMIN, n: "min 3 мм", c: "#f59e0b" }]) }); ser(0, A.hr); ser(1, A.c); }
    else if (P.cv === "acc") { X.chartCfg({ x: "θ, °", y: "м/с² · Н·м", type: "line", xr: [0, 360], yr: null, series: [{ n: "Батаны хурдатгал, м/с²", c: "#2563eb" }, { n: "Инерцийн момент, Н·м", c: "#e11d48" }], lines: [] }); ser(0, A.a); ser(1, A.M); }
    else if (P.cv === "ten") { X.chartCfg({ x: "θ, °", y: "Гол утасны таталт, сН/утас", type: "line", xr: [0, 360], yr: null, series: [{ n: "T(θ)", c: "#7c3aed" }], lines: [{ y: TLIM, n: "хязгаар", c: "#e11d48" }, { x: +P.cross, n: "солигдох", c: "#f59e0b" }] }); ser(0, A.T); }
    else if (P.cv === "rpm" && swp) { X.chartCfg({ x: "Эргэлт, эрг/мин", y: "м/с · кН", type: "line", xr: null, yr: null, series: [{ n: "Рапирын v_max, м/с", c: "#16a34a" }, { n: "Батан F_max ×5, кН", c: "#e11d48" }], lines: [{ y: VLIM, n: `рапир ${VLIM} м/с`, c: "#16a34a" }, { y: FLIM * 5, n: `батан ${FLIM} кН (×5)`, c: "#e11d48" }] }); X.plotSet(0, swp.v); X.plotSet(1, swp.f); }
    else { X.chartCfg({ x: "θ, ° (0 — зэгс цохих)", y: "мм / %", type: "line", xr: [0, 360], yr: null, series: [{ n: "Галаа 1, мм", c: "#0ea5e9" }, { n: "Галаа 2, мм", c: "#f59e0b" }, { n: "Батан (ирмэгээс), мм", c: "#334155" }, { n: "Рапир, % (½ өргөн)", c: "#16a34a" }], lines: lines.concat([{ x: +P.cross, n: "солигдох", c: "#e11d48" }]) });
      ser(0, A.yA); ser(1, A.yA, -1); ser(2, A.d); ser(3, A.z); }
  }
  function pose() {
    const th = wrap(TH), y = heald(TH), d = sley(th), xr = XF + d * KS;
    hf[0].position.y = YF + y * P.hs / 2 * KS * 1.6; hf[1].position.y = YF - y * P.hs / 2 * KS * 1.6; reed.position.x = XF + d * KS;
    crank.rotation.z = -th * D2R; const rv = 0.45, px = XC - rv * Math.cos(th * D2R), py = YC + rv * Math.sin(th * D2R), tx = xr - 0.05, ty = 1.0;
    rod.position.set(px, py, WZ + 0.95); rod.scale.x = Math.hypot(tx - px, ty - py); rod.rotation.z = Math.atan2(ty - py, tx - px);
    let n = 0; const yAe = hf[0].position.y, yBe = hf[1].position.y;
    for (let k = 0; k < NW * 2; k++) { const z = -WZ + (k + 0.5) * WZ / NW, s = k % 2, xe = s ? XB : XA, ye = s ? yBe : yAe;
      wl.p(n++, 4.2, YF + 0.4, z); wl.p(n++, xe, ye, z); wl.p(n++, xe, ye, z); wl.p(n++, XF, YF, z); }
    wl.n(n);
    const inS = inShed(th), zf = rapZ(th), c = A.c[Math.round(th)] ?? 0, hit = inS && c < 0, yr = YF - 0.36, xh = xr - 0.12;
    rh[0].position.set(xh, yr, inS ? -WZ + WZ * zf : -WZ - 0.4); rh[1].position.set(xh, yr, inS ? WZ - WZ * zf : WZ + 0.4);
    rapM.forEach((m) => m.emissive.copy(hit ? cRed : cBlk));
    tp[0].position.set(xh, yr, -WZ - 2.2); tp[0].scale.z = Math.max(0.01, rh[0].position.z + WZ + 2.2); tp[1].position.set(xh, yr, WZ + 2.2); tp[1].rotation.y = Math.PI; tp[1].scale.z = Math.max(0.01, WZ + 2.2 - rh[1].position.z);
    const zw = th >= P.tin && th <= 180 ? rh[0].position.z : th > 180 && th <= P.tout ? rh[1].position.z : th > P.tout ? WZ : -WZ;
    weft.p(0, xr - 0.06, yr + 0.06, -WZ - 0.1); weft.p(1, xr - 0.06, yr + 0.06, zw); weft.n(2);
  }
  function check() {
    const r = R; nChk++;
    X.row([+P.rpm, `${P.cross} / ${P.dwell}`, `${P.tin}–${P.tout}`, +nf(r.cmin, 1), +nf(r.vR, 1), +nf(r.F, 2), +nf(r.Tpk, 0), +nf(r.J, 3)]);
    const sc = score([[r.cmin >= CMIN, 25, `Рапирын дээрх зай ≥ ${CMIN} мм (${nf(r.cmin, 1)} мм, θ = ${nf(r.cAt, 0)}°)`], [r.vR <= VLIM, 15, `Рапирын оргил хурд ≤ ${VLIM} м/с (${nf(r.vR, 1)})`], [r.F <= FLIM, 15, `Батаны инерцийн хүч ≤ ${FLIM} кН (${nf(r.F, 2)})`],
      [r.Tpk <= TLIM, 15, `Гол утасны оргил таталт ≤ ${TLIM} сН (${nf(r.Tpk, 0)})`], [r.psi >= 25 && r.psi <= 60, 15, `Зэгс цохихоос өмнө дэлгэц солигдоно: ψ = ${nf(r.psi, 0)}° (25–60°)`], [r.ins >= 900, 15, `Хөндлөн утас оруулах хурд ≥ 900 м/мин (${nf(r.ins, 0)})`]]);
    X.result(`${sc.html}Маховикийн шаардлагатай инерц J = ΔE/(δ·ω²) = ${nf(r.dE, 1)} Ж / (0.02·${nf(r.w, 1)}²) = <b>${nf(r.J, 3)} кг·м²</b>.`); X.step(4);
  }
  const I = {
    title: "Нэхмэлийн машины механизм: гол голын цагийн диаграмм, батан, галаа, рапирын цонх",
    goal: "Рапирт нэхмэлийн машины гол голын нэг эргэлтэд (θ = 0…360°, 0 — зэгс цохилт) <b>батаны кривошип-савлуурын</b> шилжилт, хурдатгал, инерцийн хүч, <b>галааны кам</b>ын зогсолт ба солигдох өнцөг, <b>рапирын</b> орох/гарах цонх, гол утасны таталтын мөчлөгийг уялдуулж цагийн диаграмм зурна; рапирын толгой гол утсанд хүрэхгүй, батан ба хөтлөгч хэт ачаалагдахгүй тохиргоог олж, маховикийн инерцийг тооцно.",
    kit: ["Рапирт нэхмэлийн машин (2 галаатай кам механизм, батаны кривошип)", "Гол голын өнцгийн хуваарь (0–360°), стробоскоп", "Галааны өндөр хэмжигч, зэгсний байрлалын шугам", "Гол утасны таталт хэмжигч (сН/утас)", "Хурдатгал мэдрэгч (батан), моментын тооцооны хүснэгт"],
    theory: "<p><b>Батан</b> (кривошип-савлуур, гулсуурын ойролцоолол): x(θ) = r·[(1 − cos θ) + (1/λ)(1 − √(1 − λ²sin²θ))], λ = r/l. Хурдатгал a ≈ r·ω²·(cos θ + λ·cos 2θ) — зэгс цохих үед (θ = 0) хамгийн их: a<sub>max</sub> = rω²(1 + λ); инерцийн хүч F = m·a. λ ихсэхэд батан арын байрлалд удаан байж рапирт цонх нэмэгдэх боловч a<sub>max</sub> өснө. <b>Хос кам</b>тай батан β<sub>б</sub> өнцөгт гармоникаар урагшилж, бусад үед арын байрлалд бүрэн зогсоно: x = r·(1 − cos(πθ/(β<sub>б</sub>/2))), a<sub>max</sub> = r·(π/(β<sub>б</sub>/2))²·ω² — рапирт өргөн цонх өгөх боловч хурдатгал кривошипоос 3–5 дахин их тул батаныг хөнгөн хийнэ.</p>" +
      "<p><b>Галаа:</b> гармоник кам — β = 360° − зогсолт өнцөгт хөдөлж, θ<sub>c</sub>-д тэгшрэнэ (дэлгэц солигдоно). Зэгсний өмнөх дэлгэцийн өндөр h<sub>з</sub> = H·|y|·x/L<sub>f</sub> (L<sub>f</sub> = 200 мм — нэхмэлийн ирмэгээс галаа хүртэл). Рапирын толгой (12 мм) дээр ≥ 3 мм зай байх ёстой. Зэгс цохихоос өмнө солигдох ψ = 360° − θ<sub>c</sub> ихсэхэд хөндлөн утсыг гол утас хавчиж нягт нэхмэл гарах боловч цохилтын таталт өснө.</p>" +
      "<p><b>Рапир:</b> өгөгч ба авагч хоёр тал руугаа ½W замыг θ<sub>in</sub>…180° ба 180°…θ<sub>out</sub>-д туулна; гармоник профильд v<sub>max</sub> = (π/2)·(W/2)/t. Оруулах хурд = n·W (м/мин).</p>" +
      "<p><b>Гол утас:</b> дэлгэцийн суналт ε = (√(L<sub>f</sub>² + h²) + √(L<sub>b</sub>² + h²) − L<sub>f</sub> − L<sub>b</sub>)/L, арын булны савлалт ~40 % нөхнө; цохилтын оргил ∝ T₀(0.4 + 0.02ψ). <b>Момент</b> M(θ) = m·a·dx/dθ; энергийн хэлбэлзэл ΔE = max∫(M − M̄)dθ − min∫…, маховик J = ΔE/(δ·ω²), δ = 0.02. (сургалтын утга)</p>",
    safety: "Тохиргоог зөвхөн машиныг зогсоож, гол голыг гараар (inch) эргүүлж хийнэ; батан, рапирын тууз, галааны хоорондох хавчих бүсэд гар бүү оруул; хөдөлгөөнт хамгаалалтын хаалт ба яаралтай зогсоох товчийг шалга; гол утас тасарвал машиныг бүрэн зогсоож залгана; чимээ 85 дБ-ээс их тул чихэвч зүүнэ.",
    steps: ["Гол голыг гараар эргүүлж цагийн диаграммыг ажигла (галаа, батан, рапир)", "Галааны солигдох ба зогсолтын өнцгийг тохируул", "Рапирын орох/гарах өнцгийг дэлгэцийн зайн графикаар тааруул", "Батаны хөтлөгч (кривошип эсвэл кам), r, массаар хурдатгал, инерцийн хүчийг тооцоол", "Эргэлтийн тоог шүүрдэж рапирын хурд ба батаны хүчний хязгаарыг тогтоо", "Тохиргоог шалгаж маховикийн инерцийг тооцоод дүгнэ"],
    params: [
      { k: "rpm", n: "Гол голын эргэлт", u: "эрг/мин", min: 300, max: 900, step: 10, v: 550 },
      { k: "wid", n: "Зэгсний өргөн (нэхмэлийн)", u: "см", min: 150, max: 360, step: 10, v: 190 },
      { k: "cross", n: "Галаа солигдох (тэгшрэх) өнцөг θc", u: "°", min: 270, max: 350, step: 5, v: 330 },
      { k: "dwell", n: "Галааны зогсолтын өнцөг", u: "°", min: 0, max: 180, step: 10, v: 60 },
      { k: "hs", n: "Галааны цохилт (дэлгэцийн өндөр)", u: "мм", min: 60, max: 120, step: 5, v: 90 },
      { k: "tin", n: "Рапир орох өнцөг", u: "°", min: 30, max: 120, step: 5, v: 60 },
      { k: "tout", n: "Рапир гарах өнцөг", u: "°", min: 240, max: 330, step: 5, v: 300 },
      { k: "sd", n: "Батаны хөтлөгч", opts: [["crank", "Кривошип-савлуур"], ["cam", "Хос кам (арын зогсолттой)"]], v: "crank" },
      { k: "r", n: "Батаны цохилтын хагас r", u: "мм", min: 30, max: 80, step: 1, v: 50 },
      { k: "rl", n: "Кривошип: λ = r/l", min: 0.10, max: 0.40, step: 0.01, v: 0.25 },
      { k: "bs", n: "Кам: батаны хөдлөх өнцөг", u: "°", min: 100, max: 220, step: 10, v: 180 },
      { k: "ms", n: "Батаны масс (зэгстэй)", u: "кг", min: 15, max: 60, step: 1, v: 35 },
      { k: "t0", n: "Гол утасны урьдчилсан таталт", u: "сН/утас", min: 20, max: 80, step: 1, v: 45 },
      { k: "ease", n: "Арын булны савлалт (easing)", bool: true, v: true },
      { k: "cv", n: "График", opts: [["timing", "Цагийн диаграмм"], ["clr", "Рапирын дээрх зай"], ["acc", "Батаны хурдатгал, момент"], ["ten", "Гол утасны таталт"], ["rpm", "Эргэлтийн шүүрдэлт"]], v: "timing" },
    ],
    actions: [{ k: "run", n: "Ажиллуулах / зогсоох", icon: "play", pri: true }, { k: "inch", n: "Гараар эргүүлэх (inch)", icon: "r2", hold: true }, { k: "check", n: "Тохиргоог шалгах", icon: "check" }, { k: "sweep", n: "Эргэлтийн шүүрдэлт", icon: "timer" }],
    chart: { x: "θ, °", y: "мм", type: "line", series: [{ n: "Галаа" }] },
    cols: ["Эргэлт, эрг/мин", "Солигдох / зогсолт, °", "Рапир, °", "Зай min, мм", "Рапир v, м/с", "Батан F, кН", "T max, сН", "Маховик J, кг·м²"],
    view: { pos: [-6.8, 5.6, 7.6], target: [0.6, 1.9, 0] },
    reset() { TH = 0; runOn = false; inch = false; swp = null; nChk = 0; R = calc(); pose(); setChart(); hmiDraw(); X.result(null); },
    onParam(k) { if (k !== "cv") { R = calc(); if (["rpm", "wid", "ms", "r", "rl", "sd", "bs", "tin", "tout"].includes(k)) swp = null; } if (P.cv === "rpm" && !swp) doSweep(); setChart(); hmiDraw(); pose(); },
    onAction(k, down) {
      if (k === "inch") { inch = !!down; if (down) runOn = false; return; }
      if (k === "run") { runOn = !runOn; X.act("run", { on: runOn }); if (runOn) X.step(0); return; }
      if (k === "check") { check(); return; }
      if (k === "sweep") { doSweep(); X.setParam("cv", "rpm"); setChart(); X.step(4); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!runOn && !inch) return;
      TH += (runOn ? 120 : 45) * dt; if (TH > 3.6e6) TH -= 3.6e6; pose();
      if (hg(dt)) hmiDraw();
    },
    read() { const r = R, th = wrap(TH);
      return [["Гол голын өнцөг θ", nf(th, 0), "°"], ["Галаа 1 / батан (ирмэгээс)", `${nf(A.yA[Math.round(th)], 1)} / ${nf(A.d[Math.round(th)], 1)}`, "мм"], ["Зэгсний өмнөх дэлгэц", nf(A.hr[Math.round(th)], 1), "мм"],
        ["Рапирын дээрх зай (min)", nf(r.cmin, 1), "мм"], ["Рапир v_max", nf(r.vR, 1), "м/с"], ["Батаны a_max / F_max", `${nf(r.aMax, 0)} м/с² / ${nf(r.F, 2)} кН`], ["Гол утасны T_max", nf(r.Tpk, 0), "сН"], ["Оруулах хурд", nf(r.ins, 0), "м/мин"], ["Маховик J", nf(r.J, 3), "кг·м²"]]; },
    busy: () => runOn || inch,
    snap: () => ({ th: +TH.toFixed(1), on: runOn }),
    load(s) { if (!s) return; TH = clamp(fin(+s.th, 0), 0, 3.6e6); runOn = !!s.on; X.act("run", { on: runOn }); pose(); },
    dispose() { ctexC.dispose(); },
  };
  function doSweep() {
    const r0 = P.rpm, v = [], f = []; for (let n = 300; n <= 900; n += 50) { P.rpm = n; const r = calc(); v.push([n, r.vR]); f.push([n, r.F * 5]); X.row([n, `${P.cross} / ${P.dwell}`, `${P.tin}–${P.tout}`, +nf(r.cmin, 1), +nf(r.vR, 1), +nf(r.F, 2), +nf(r.Tpk, 0), +nf(r.J, 3)]); }
    P.rpm = r0; R = calc(); swp = { v, f };
  }
  return I;
};

/* ======================= leather — арьс боловсруулах машин: махлах, хуваах, хусах ======================= */
M.leather = (X) => {
  const P = X.p, NX = 48, NZ = 32, NV = NX * NZ, Y0 = 1.1, LV = 5.0, WV = 3.8, RMAX = 0.8;
  const HIDE = { cow: { L: 2.4, pelt: 5.6, flesh: 1.6, wb: 2.2, sc: 1, n: "үхрийн" }, goat: { L: 1.0, pelt: 3.0, flesh: 0.9, wb: 1.3, sc: 0.55, n: "ямааны" } };
  const MC = { flesh: { n: "Махлах", def: 5.6, tol: 0, tgt: 150 }, split: { n: "Хуваах", def: 1.8, tol: 0.2, tgt: 120 }, shave: { n: "Хусах", def: 1.4, tol: 0.1, tgt: 60 } };
  const hideOf = () => HIDE[P.hide] || HIDE.cow, mcOf = () => (has(MC, P.mc) ? P.mc : "flesh");
  const ISO = [[-0.6, 0.15], [-0.2, 0.15], [0.2, 0.15], [0.6, 0.15], [-0.5, 0.7], [0, 0.75], [0.5, 0.7], [-0.3, -0.45], [0.1, -0.5], [0.5, -0.45]];
  const pre = new Float32Array(NV), preF = new Float32Array(NV), CH = { flesh: [0.85, 0.45, 0.35], split: [0.8, 0.7, 0.6], shave: [0.55, 0.65, 0.75] };
  const t0 = new Float32Array(NV), fl0 = new Float32Array(NV), cur = new Float32Array(NV), fl = new Float32Array(NV), spl = new Float32Array(NV), def = new Uint8Array(NV), ins = new Uint8Array(NV), done = new Uint8Array(NV);
  const inside = (x, z) => (x / 1.0) ** 2 + (z / 0.86) ** 2 <= 1 || [[0.72, 0.84], [0.72, -0.84], [-0.78, 0.8], [-0.78, -0.8]].some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.05) || (x > 0.85 && Math.abs(z) < 0.32 && x < 1.06);
  let seed = 1, passN = 0, anim = null, st = null, stIn = null, sp = null, mcCur = "flesh", chipsOn = false;

  /* ---- 3D ---- */
  const steel = X.mat("#cbd5e1", { m: 0.85, r: 0.3 }), body = "#2f5d50";
  for (const z of [-2.75, 2.75]) X.add(X.rbox(1.8, 2.9, 0.55, 0.08, body, { r: 0.5 }), 0, 0, z);
  X.add(X.rbox(1.6, 0.5, 6.0, 0.08, body, { r: 0.5 }), 0, 2.9, 0);
  X.add(X.box(4.6, 0.08, 4.4, "#94a3b8", { m: 0.4 }), -2.9, Y0 - 0.08, 0); X.add(X.box(4.6, 0.08, 4.4, "#94a3b8", { m: 0.4 }), 2.9, Y0 - 0.08, 0);
  for (const x of [-4.9, -1.0, 1.0, 4.9]) for (const z of [-2.0, 2.0]) X.add(X.box(0.1, Y0 - 0.08, 0.1, "#475569"), x, 0, z);
  const cylG = at(X.g, new T.Group(), 0, Y0 + 0.42, 0); at(cylG, zcyl(X, 0.32, 5.2, steel));
  const NB = 24, SEG = 14, blades = imesh(X, new T.BoxGeometry(0.05, 0.1, 5.2 / SEG * 1.05), X.mat("#e2e8f0", { m: 0.9, r: 0.2 }), NB * SEG, cylG);
  const roll = at(X.g, zcyl(X, 0.3, 5.0, "#1f2937", { r: 0.8 }), 0, Y0 - 0.31, 0);
  const band = at(X.g, new T.Group(), 0, 0, 0);
  for (const z of [-3.0, 3.0]) { at(band, X.cyl(0.62, 0.62, 0.14, "#64748b", { m: 0.6 }), -0.62, Y0 - 0.07, z); }
  at(band, X.box(0.05, 0.03, 6.0, X.mat("#f1f5f9", { m: 0.95, r: 0.15 })), 0, Y0 - 0.015, 0); at(band, X.box(0.05, 0.03, 6.0, steel), -1.24, Y0 - 0.015, 0);
  const rings = imesh(X, new T.CylinderGeometry(0.22, 0.22, 0.17, 18), X.mat("#475569", { m: 0.5 }), 26, band); for (let i = 0; i < 26; i++) put(rings, i, 0.35, Y0 - 0.26, -2.5 + i * 0.2, Math.PI / 2, 0, 0); rings.instanceMatrix.needsUpdate = true;
  const geo = new T.PlaneGeometry(LV, WV, NX - 1, NZ - 1); geo.rotateX(-Math.PI / 2); const colA = new Float32Array(NV * 3); geo.setAttribute("color", new T.BufferAttribute(colA, 3));
  const [mcv, mctx] = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; return [c, c.getContext("2d")]; })();
  const amap = new T.CanvasTexture(mcv), mHide = new T.MeshStandardMaterial({ vertexColors: true, alphaMap: amap, alphaTest: 0.5, transparent: false, roughness: 0.85, side: T.DoubleSide });
  const hideG = at(X.g, new T.Group(), -2.8, Y0 + 0.01, 0); at(hideG, new T.Mesh(geo, mHide));
  const geoS = new T.PlaneGeometry(LV, WV, NX - 1, NZ - 1); geoS.rotateX(-Math.PI / 2); const splM = at(hideG, new T.Mesh(geoS, new T.MeshStandardMaterial({ color: X.col("#c9a27e"), alphaMap: amap, alphaTest: 0.5, roughness: 0.9, side: T.DoubleSide })));
  const isoIM = imesh(X, new T.SphereGeometry(0.06, 10, 8), X.mat("#facc15", { e: "#facc15", ei: 0.6 }), ISO.length, hideG);
  const chips = dots(X, isLow() ? 300 : 700, 0.06), chipV = new Float32Array(chips.n * 3), chipL = new Float32Array(chips.n); for (let i = 0; i < chips.n; i++) chips.a[i * 3 + 1] = -5; chips.upd();
  const hmi = panel(X, 2.4, 1.5, 1.2, { px: 768 }); X.add(hmi.g, 5.6, 0, -2.4, -0.6);
  const lb = [X.label("Бүлтэй хутганы цилиндр", [0, Y0 + 1.0, 2.2]), X.label("Туузан хутга ба цагираган бул", [-0.6, Y0 + 0.35, 2.4])];
  (function paintMask() { const id = mctx.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const xn = x / 127 * 2 - 1, zn = y / 127 * 2 - 1, v = inside(xn, zn) ? 255 : 0, o = (y * 128 + x) * 4; id.data[o] = id.data[o + 1] = id.data[o + 2] = v; id.data[o + 3] = 255; } mctx.putImageData(id, 0, 0); amap.needsUpdate = true; })();

  function placeBlades() {
    const z = +P.z, ang0 = 0.9; let k = 0;
    for (let b = 0; b < NB; b++) for (let s = 0; s < SEG; s++) {
      if (b >= z) { hide(blades, k++); continue; }
      const zz = -2.6 + (s + 0.5) * 5.2 / SEG, side = zz < 0 ? -1 : 1, a = b / z * TAU + side * (Math.abs(zz) / 2.6) * ang0;
      put(blades, k++, Math.cos(a) * 0.36, Math.sin(a) * 0.36, zz, 0, 0, a - Math.PI / 2);
    }
    blades.instanceMatrix.needsUpdate = true;
  }
  function genHide() {
    const r = rng(seed), h = hideOf(), m = mcOf(), W = [], Q = [];
    for (let k = 0; k < 6; k++) W.push([0.8 + r() * 3, 0.8 + r() * 3, r() * TAU, (r() - 0.5) * 0.12]); for (let k = 0; k < 4; k++) Q.push([1 + r() * 4, 1 + r() * 4, r() * TAU]);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, xn = i / (NX - 1) * 2 - 1, zn = j / (NZ - 1) * 2 - 1; ins[k] = inside(xn, zn) ? 1 : 0;
      let nz = 0; for (const w of W) nz += w[3] * Math.sin(w[0] * xn * 3 + w[1] * zn * 3 + w[2]); let q = 0; for (const w of Q) q += Math.sin(w[0] * xn * 2 + w[1] * zn * 2 + w[2]) / 4;
      const base = 1 + 0.16 * (1 - zn * zn) - 0.22 * zn ** 4 - 0.06 * xn + (xn < -0.6 ? 0.08 * (-0.6 - xn) / 0.4 : 0);
      t0[k] = (m === "shave" ? h.wb * (1 + 1.6 * nz) * (0.92 + 0.12 * base) : h.pelt * base * (1 + nz)); fl0[k] = m === "flesh" ? h.flesh * (0.35 + 0.65 * (0.5 + 0.5 * q)) * (1 + 0.6 * zn * zn) : 0;
    }
    cur.set(t0); fl.set(fl0); pre.set(t0); preF.set(fl0); spl.fill(0); def.fill(0); done.fill(0); passN = 0; st = null; stIn = stats(cur); sp = null;
    hideG.scale.set(h.sc, 1, h.sc); hideG.position.x = -LV * h.sc / 2 - 0.1; mcCur = m;
    ISO.forEach(([x, z], i) => put(isoIM, i, x * LV / 2, 0.03, z * WV / 2)); isoIM.instanceMatrix.needsUpdate = true;
    paint(-1e9); hmiDraw();
  }
  function stats(a) { let n = 0, s = 0, s2 = 0, mn = 1e9, mx = -1e9; for (let k = 0; k < NV; k++) if (ins[k]) { const v = a[k]; n++; s += v; s2 += v * v; mn = Math.min(mn, v); mx = Math.max(mx, v); } const m = s / Math.max(1, n); return { n, m, sd: Math.sqrt(Math.max(0, s2 / Math.max(1, n) - m * m)), mn, mx }; }
  const pitch = () => P.vf * 1000 / (P.n * P.z);
  function process() {
    const m = mcOf(), set = +P.set, r = rng(mix(seed, ++passN)), sharp = P.sharp / 100, p = pitch(), tm = stats(cur).m; let burn = 0, cut = 0, hole = 0; pre.set(cur); preF.set(fl);
    const sk = 0.03 + 0.25 * Math.exp(-(P.vk * 60 / P.vf) / 40) + (1 - sharp) * 0.2, ss = 0.03 + 0.05 * (p / 0.6) ** 2 + (P.wat > 58 ? (P.wat - 58) * 0.015 : 0) + (1 - sharp) * 0.08;
    for (let k = 0; k < NV; k++) {
      if (!ins[k]) continue; const g = r.g();
      if (m === "flesh") { const tt = cur[k], f = fl[k], rc = Math.max(0, tt + f - (set + 0.95 * (tt - tm) + 0.05 * g)), into = Math.max(0, rc - f); fl[k] = f - Math.min(f, rc) * (1 - (1 - sharp) * 0.3); cur[k] = tt - into; if (into > 0.3) { def[k] = 1; cut++; } }
      else if (m === "split") { let gr = P.comp ? set + sk * g : cur[k] - (tm - set) + sk * g; gr = clamp(gr, 0.3, Math.max(0.3, cur[k] - 0.3)); spl[k] = Math.max(0, cur[k] - gr - 0.1); cur[k] = gr; if (gr < set - 0.4) { def[k] = 2; hole++; } }
      else { const rn = Math.max(0, cur[k] - (set + ss * g)), rm = Math.min(rn, RMAX); cur[k] -= rm; const B = rm * (P.n / 1200) * (P.z / 16) * Math.sqrt(12 / P.vf) * (55 / P.wat) ** 2 / Math.sqrt(Math.max(0.3, sharp)); if (B > 0.9) { def[k] = 3; burn++; } }
    }
    return { sk, ss, p, cut, hole, burn };
  }
  const C = { ok: X.col("#22c55e"), hi: X.col("#f97316"), lo: X.col("#3b82f6"), bad: X.col("#111827"), clean: X.col("#f1e4cf"), fat: X.col("#e07a5f"), cut: X.col("#7f1d1d") }, heat = [X.col("#1e3a8a"), X.col("#0ea5e9"), X.col("#22c55e"), X.col("#facc15"), X.col("#ef4444")];
  function heatC(t) { t = clamp(t, 0, 0.999) * 4; const i = Math.floor(t); return _c.copy(heat[i]).lerp(heat[i + 1], t - i); }
  // xLine — дэлхийн x: түүнээс өмнө (боловсруулаагүй) / хойно (боловсруулсан)
  function paint(xLine) {
    const m = mcCur, set = +P.set, tol = MC[m].tol || 0.1, sc = hideOf().sc, sa = geoS.attributes.position.array, x0 = hideG.position.x;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, wx = x0 + (-LV / 2 + i * LV / (NX - 1)) * sc, after = wx > xLine && passN > 0; let c;
      if (!after) c = m === "flesh" ? _c.copy(C.clean).lerp(C.fat, clamp(preF[k] / 2.5, 0, 1)) : heatC((pre[k] - stIn.m) / (4 * Math.max(0.05, stIn.sd)) + 0.5);
      else if (def[k]) c = def[k] === 1 ? C.cut : C.bad;
      else if (m === "flesh") c = _c.copy(C.clean).lerp(C.fat, clamp(fl[k] / 0.6, 0, 1));
      else { const d = cur[k] - set; c = Math.abs(d) <= tol ? C.ok : d > 0 ? C.hi : C.lo; }
      colA[k * 3] = c.r; colA[k * 3 + 1] = c.g; colA[k * 3 + 2] = c.b;
      sa[k * 3 + 1] = m === "split" && after ? -0.35 - Math.min(0.4, (wx - xLine) * 0.15) : -0.004;
    }
    geo.attributes.color.needsUpdate = true; geoS.attributes.position.needsUpdate = true; splM.visible = m === "split" && passN > 0;
  }
  function hmiDraw() {
    const m = mcCur, s = st, si = stIn; hmi.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, `${MC[m].n.toUpperCase()} МАШИН · ${hideOf().n} арьс`, 20, 30, { f: F(24, 800), c: "#38bdf8", mw: W - 40 });
      const L2 = [[`Өмнө: ${nf(si.m, 2)} ± ${nf(si.sd, 2)} мм`, "#e2e8f0"], [`Алхам p = v/(n·z) = ${nf(pitch(), 2)} мм`, pitch() <= (m === "shave" ? 0.6 : 1.2) ? "#86efac" : "#fca5a5"], [s ? `Дараа: ${nf(s.m, 2)} ± ${nf(s.sd, 2)} мм (CV ${nf(s.sd / s.m * 100, 1)} %)` : "Боловсруулаагүй", "#e2e8f0"], [`Хурц байдал ${P.sharp} % · давталт ${passN}`, P.sharp >= 75 ? "#e2e8f0" : "#fca5a5"]];
      L2.forEach(([t, c], i) => txt(g, t, 20, 78 + i * 42, { f: F(21, 700), c, mw: W - 40 }));
      const lg = m === "flesh" ? [["#f1e4cf", "цэвэр"], ["#e07a5f", "мах үлдсэн"], ["#7f1d1d", "зүсэлт"]] : [["#22c55e", "хүлцэлд"], ["#f97316", "зузаан"], ["#3b82f6", "нимгэн"], ["#111827", m === "shave" ? "түлэгдэлт" : "нүх"]];
      lg.forEach(([c, t], i) => { g.fillStyle = c; g.fillRect(20 + i * 180, H - 44, 26, 26); txt(g, t, 54 + i * 180, H - 31, { f: F(18, 600) }); }); });
  }
  function finishPass() {
    anim = null; const m = mcCur, set = +P.set, tol = MC[m].tol, s = stats(cur), h = hideOf(); st = s; let nIn = 0, nT = 0, nOk = 0, fr = 0, f0 = 0, nSp = 0;
    for (let k = 0; k < NV; k++) if (ins[k]) { nT++; if (def[k]) nIn++; if (Math.abs(cur[k] - set) <= tol) nOk++; fr += fl[k]; f0 += fl0[k]; if (spl[k] >= 1.0) nSp++; }
    const okP = nOk / nT * 100, defP = nIn / nT * 100, eff = f0 > 0 ? (1 - fr / f0) * 100 : 0, rate = P.vf * 60 / (h.L + 0.6), p = pitch();
    const dn = m === "flesh" ? `зүсэлт ${nf(defP, 1)} %` : m === "split" ? `нүх ${nf(defP, 1)} %` : `түлэгдэлт ${nf(defP, 1)} %`;
    X.row([`${MC[m].n} / ${h.n} №${passN}`, +nf(set, 2), `${P.vf} · ${P.n}×${P.z}`, +nf(p, 2), `${nf(s.m, 2)} ± ${nf(s.sd, 2)}`, m === "flesh" ? `мах ${nf(eff, 1)} %` : +nf(okP, 1), dn, +nf(rate, 0)]);
    let sc;
    if (m === "flesh") sc = score([[eff >= 95, 30, `Махан давхарга ≥ 95 % авагдсан (${nf(eff, 1)} %)`], [defP <= 1, 30, `Арьсанд зүсэлт ≤ 1 % талбай (${nf(defP, 1)} %)`], [p <= 1.2, 20, `Хутганы алхам ≤ 1.2 мм (${nf(p, 2)})`], [rate >= MC.flesh.tgt, 20, `Бүтээмж ≥ ${MC.flesh.tgt} арьс/ц (${nf(rate, 0)})`]]);
    else if (m === "split") sc = score([[okP >= 90, 35, `Нүүрэн давхарга ±0.2 мм-д ≥ 90 % (${nf(okP, 1)} %)`], [s.sd / s.m <= 0.08, 20, `CV ≤ 8 % (${nf(s.sd / s.m * 100, 1)} %)`], [nSp / nT >= 0.7, 15, `Доод давхарга (split) ≥ 1.0 мм — ${nf(nSp / nT * 100, 0)} % талбай`], [P.vk * 60 / P.vf >= 35, 15, `Хутга/тэжээлийн хурдны харьцаа ≥ 35 (${nf(P.vk * 60 / P.vf, 0)})`], [rate >= MC.split.tgt, 15, `Бүтээмж ≥ ${MC.split.tgt} арьс/ц (${nf(rate, 0)})`]]);
    else sc = score([[okP >= 85, 35, `±0.1 мм-д ≥ 85 % талбай (${nf(okP, 1)} %)`], [defP === 0, 25, `Түлэгдэлтгүй (${nf(defP, 1)} %)`], [passN <= 2, 10, `≤ 2 давталт (${passN})`], [p <= 0.6, 15, `Хусалтын алхам ≤ 0.6 мм (${nf(p, 2)})`], [rate >= MC.shave.tgt, 15, `Бүтээмж ≥ ${MC.shave.tgt} арьс/ц (${nf(rate, 0)})`]]);
    const note = m === "shave" && s.mx > set + 0.15 ? ` Нэг удаад ≤ ${RMAX} мм л авна — зузаан хэсэгт дахин хусах шаардлагатай.` : m === "split" && !P.comp ? " Цагираган булны нөхөлтгүй үед нүүрэн давхарга арьсны зузааны хэлбэлзлийг дагана." : "";
    X.result(sc.html + note); X.step(2); hmiDraw();
    X.setParam("sharp", Math.max(30, P.sharp - (m === "split" ? 1 : 3)));
  }
  function measure() {
    const v = ISO.map(([x, z]) => { const i = clamp(Math.round((x + 1) / 2 * (NX - 1)), 0, NX - 1), j = clamp(Math.round((z + 1) / 2 * (NZ - 1)), 0, NZ - 1), k = j * NX + i; return cur[k] + (mcCur === "flesh" ? fl[k] : 0); });
    const m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1));
    X.row([`ISO 2589 (${passN ? "дараа" : "өмнө"})`, "10 цэг", "—", "—", `${nf(m, 2)} ± ${nf(sd, 2)}`, `${nf(Math.min(...v), 2)}–${nf(Math.max(...v), 2)}`, "—", "—"]);
    X.result(`<b>ISO 2589 зузаан (мм), цэг 1–10:</b> ${v.map((x) => nf(x, 2)).join(", ")}. Дундаж ${nf(m, 2)} мм, s = ${nf(sd, 2)} мм. Албан ёсны дээжийн байрлал — ISO 2418 (сээрний хэсэг, нурууны шугамаас).`); X.step(3);
  }
  function setChart() {
    X.bars(null);
    if (P.cv === "hist") {
      X.chartCfg({ x: "Зузаан, мм", y: "Талбайн хувь, %", type: "line", xr: null, yr: null, series: [{ n: "Өмнө", c: "#94a3b8" }, { n: "Дараа", c: "#2563eb" }], lines: [{ x: +P.set, n: "тохиргоо", c: "#e11d48" }] });
      const h = (a, src) => { const s = stats(src), lo = Math.max(0, s.mn - 0.2), hi = s.mx + 0.2, nb = 30, b = new Array(nb).fill(0); let n = 0; for (let k = 0; k < NV; k++) if (ins[k]) { b[clamp(Math.floor((src[k] - lo) / (hi - lo) * nb), 0, nb - 1)]++; n++; } return b.map((c, i) => [lo + (i + 0.5) * (hi - lo) / nb, c / Math.max(1, n) * 100]); };
      X.plotSet(0, h(0, t0)); X.plotSet(1, passN ? h(1, cur) : []);
    } else if (P.cv === "pitch") {
      X.chartCfg({ x: "Тэжээлийн хурд v_f, м/мин", y: "Алхам p, мм", type: "line", xr: [4, 30], yr: null, series: [{ n: `z = ${P.z}`, c: "#2563eb" }, { n: `z = ${Math.min(24, P.z * 2)}`, c: "#16a34a" }], lines: [{ y: mcOf() === "shave" ? 0.6 : 1.2, n: "хязгаар", c: "#e11d48" }, { x: +P.vf, n: "одоо", c: "#7c3aed" }] });
      const a = [], b = []; for (let v = 4; v <= 30; v++) { a.push([v, v * 1000 / (P.n * P.z)]); b.push([v, v * 1000 / (P.n * Math.min(24, P.z * 2))]); } X.plotSet(0, a); X.plotSet(1, b);
    } else {
      X.chartCfg({ x: "Нурууны шугамын дагуу (сүүл → хүзүү), %", y: "Зузаан, мм", type: "line", xr: [0, 100], yr: null, series: [{ n: "Өмнө", c: "#94a3b8" }, { n: "Дараа", c: "#2563eb" }, { n: "Хэвлий (захын) — дараа", c: "#f59e0b" }], lines: [{ y: +P.set, n: "тохиргоо", c: "#e11d48" }] });
      const a = [], b = [], c = [], j0 = Math.round(NZ / 2), j1 = Math.round(NZ * 0.8); for (let i = 0; i < NX; i++) { const k = j0 * NX + i, k2 = j1 * NX + i; if (!ins[k]) continue; a.push([i / (NX - 1) * 100, mcCur === "flesh" ? t0[k] + fl0[k] : t0[k]]); if (passN) { b.push([i / (NX - 1) * 100, mcCur === "flesh" ? cur[k] + fl[k] : cur[k]]); if (ins[k2]) c.push([i / (NX - 1) * 100, cur[k2]]); } }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c);
    }
  }
  function setMachine() { const m = mcOf(); cylG.visible = m !== "split"; band.visible = m === "split"; lb[0].show(m !== "split"); lb[1].show(m === "split"); placeBlades(); }
  const I = {
    title: "Арьс боловсруулах машин: махлах, хуваах, хусах — тохиргоо ба зузааны нарийвчлал",
    goal: "Үйлдвэрийн <b>махлах</b> (бүлтэй хутганы цилиндр), <b>хуваах</b> (туузан хутга, цагираган бул) ба <b>хусах</b> (wet-blue) машинд хутганы цилиндрийн эргэлт, хутганы тоо, тэжээлийн хурд, зай/зузааны тохиргоо, туузан хутганы хурд, хутганы хурц байдлыг тохируулж арьсыг дамжуулан зузааны тархалтыг ISO 2589-ийн цэгүүдээр хэмжинэ; махлалтын үр ашиг, зүсэлт, нүүрэн давхаргын нарийвчлал, түлэгдэлт ба бүтээмжийг үнэлнэ.",
    kit: ["Дамжуулах махлах машин (спираль хутгатай цилиндр, резинэн бул)", "Туузан хутгатай хуваах машин (цагираган бул, хурцлах чулуу)", "Хусах машин (16–24 хутгатай цилиндр, хурцлагч)", "Цаг хэлбэрийн зузаан хэмжигч ISO 2589 (0.01 мм)", "Шохойжуулсан ба wet-blue арьс", "Хутга хурцлах төхөөрөмж"],
    theory: "<p><b>Бүлтэй хутганы цилиндр</b> (махлах, хусах): хутга бүр нэг удаа зүсэх тул хусалтын алхам p = v<sub>f</sub>·1000/(n·z) мм (v<sub>f</sub> — м/мин, n — эрг/мин, z — хутгын тоо); ирмэгийн долгионы өндөр h ≈ p²/(8R). Хутганууд баруун, зүүн спиральтай тул арьсыг төвөөс хоёр тийш тэлж үрчлээг арилгана. Махлахад резинэн бул арьсны зузааныг ~95 % дагаж шахагдана: авалт = max(0, t + f − s − 0.95·(t − t̄)); f-ээс хэтэрвэл дермийг зүснэ — зайг дермийн дундаж зузаанаас 0.1–0.2 мм бага тавина.</p>" +
      "<p><b>Хуваах:</b> туузан хутга нүүрэн талын (дээд) булнаас g зайд зүснэ. Сегментлэсэн <b>цагираган бул</b> арьсыг дээд булад шахаж нүүрэн давхаргыг g ± σ болгоно; нөхөлтгүй бол лавлагаа доод талд байх тул g<sub>i</sub> = t<sub>i</sub> − (t̄ − g) — арьсны зузааны хэлбэлзэл бүхэлдээ нүүрэн давхаргад орно. Хутганы долгион σ<sub>k</sub> ≈ 0.03 + 0.25·exp(−(v<sub>k</sub>/v<sub>f</sub>)/40) мм.</p>" +
      "<p><b>Хусах:</b> wet-blue-г зорилтот зузаанд (±0.1 мм) хүргэнэ; нэг удаад ≲ 0.8 мм. Хутганы үрэлтийн дулаан авалт, n·z ба чийгшлээс хамаарна — чийг &lt; 45 % бол коллаген түлэгдэнэ (Ts-ээс доош температурт ч орон нутгийн гэмтэл), &gt; 60 % бол гулсаж жигд бус хусна. Зузааг ISO 2589-ээр, дээжийн байрлалыг ISO 2418-аар тогтооно. (сургалтын утга)</p>",
    safety: "Хутганы цилиндр, туузан хутга маш хурц ба хурдан — хамгаалалтын хаалт, хоёр гарын удирдлага, яаралтай зогсоох утас (trip wire) ажиллаж буйг шалга; арьсыг хуруугаараа булны хооронд бүү түлх; хутга солих, хурцлахдаа LOTO хийж, зүсэлтэд тэсвэртэй бээлий өмс; шохойтой арьс (pH 12–13) ба хромтой wet-blue-тэй ажиллахдаа нүдний шил, химийн бээлий хэрэглэнэ.",
    steps: ["Машин ба арьсны төрлийг сонгож зузааны анхны тархалтыг (ISO 2589) хэмж", "Зай/зорилтот зузаан, эргэлт, хутганы тоо, тэжээлийн хурдыг тохируул", "Арьсыг машинд оруулж боловсруул", "Дахин хэмжиж хүлцэлд орсон талбай, согогийг тодорхойл", "Шаардлагатай бол хутгаа хурцалж, хоёр дахь давталт хий", "Бүтээмж ба чанарыг харьцуулж дүгнэ"],
    params: [
      { k: "mc", n: "Машин", opts: [["flesh", "Махлах машин (шохойтой арьс)"], ["split", "Хуваах машин (туузан хутга)"], ["shave", "Хусах машин (wet-blue)"]], v: "flesh" },
      { k: "hide", n: "Арьс", opts: [["cow", "Үхрийн арьс (2.4 м)"], ["goat", "Ямааны арьс (1.0 м)"]], v: "cow" },
      { k: "set", n: "Зай / зорилтот зузаан", u: "мм", min: 0.8, max: 8.0, step: 0.05, v: 5.6 },
      { k: "vf", n: "Тэжээлийн хурд", u: "м/мин", min: 4, max: 30, step: 1, v: 12 },
      { k: "n", n: "Хутганы цилиндрийн эргэлт", u: "эрг/мин", min: 600, max: 1800, step: 50, v: 1200 },
      { k: "z", n: "Хутганы тоо", min: 4, max: 24, step: 2, v: 12 },
      { k: "vk", n: "Туузан хутганы хурд (хуваах)", u: "м/с", min: 3, max: 12, step: 0.5, v: 8 },
      { k: "comp", n: "Цагираган булны нөхөлт (хуваах)", bool: true, v: true },
      { k: "wat", n: "Wet-blue чийгшил (хусах)", u: "%", min: 40, max: 65, step: 1, v: 55 },
      { k: "sharp", n: "Хутганы хурц байдал", u: "%", min: 30, max: 100, step: 1, v: 90 },
      { k: "cv", n: "График", opts: [["prof", "Нурууны дагуух зузаан"], ["hist", "Зузааны тархалт"], ["pitch", "Хусалтын алхам – тэжээл"]], v: "prof" },
    ],
    actions: [{ k: "pass", n: "Арьсыг машинд оруулах", icon: "play", pri: true }, { k: "meas", n: "Зузаан хэмжих (ISO 2589)", icon: "search" }, { k: "sharpen", n: "Хутга хурцлах", icon: "zap" }, { k: "new", n: "Шинэ арьс", icon: "shuffle" }],
    chart: { x: "%", y: "мм", type: "line", series: [{ n: "Өмнө" }] },
    cols: ["Машин / арьс", "Тохиргоо, мм", "v_f · n×z", "Алхам p, мм", "Зузаан, мм", "Хүлцэлд, %", "Согог", "Бүтээмж, арьс/ц"],
    view: { pos: [-3.2, 6.4, 8.6], target: [0, 1.0, 0] },
    reset() { seed = newSeed(); anim = null; setMachine(); genHide(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "mc") { const d = MC[mcOf()].def; X.setParam("set", d); if (mcOf() === "shave" && P.z < 16) X.setParam("z", 16); }
      if (k === "mc" || k === "hide") { anim = null; setMachine(); genHide(); setChart(); X.result(null); return; }
      if (k === "z") placeBlades(); if (!anim) { paint(passN ? -1e9 : 1e9); } hmiDraw(); setChart();
    },
    onAction(k) {
      if (k === "pass") { if (anim) return; if (mcOf() !== mcCur) genHide(); sp = process(); hideG.position.x = -LV * hideOf().sc / 2 - 0.1; anim = { t: 0, T: 5 }; X.step(1); return; }
      if (k === "meas") { measure(); if (!passN) X.step(0); return; }
      if (k === "sharpen") { X.setParam("sharp", 100); X.note("Хутгыг хурцлав (100 %)"); hmiDraw(); return; }
      if (k === "new") { seed = (seed * 1664525 + 1013904223) >>> 0; anim = null; genHide(); setChart(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const run = !!anim; cylG.rotation.z -= (run ? 9 : 1.5) * dt;
      if (anim) {
        anim.t += dt; const h = hideOf(), Lh = LV * h.sc, u = clamp(anim.t / anim.T, 0, 1); hideG.position.x = lerp(-Lh / 2 - 0.1, Lh / 2 + 0.3, u);
        if ((anim.g = (anim.g || 0) + dt) > 0.1) { anim.g = 0; paint(0); }
        const a = chips.a, col = CH[mcCur] || CH.flesh; chipsOn = true;
        for (let i = 0; i < chips.n; i++) { if (chipL[i] <= 0) { if ((i * 7 + Math.floor(anim.t * 60)) % 9) continue; chipL[i] = 0.8; a[i * 3] = 0.05; a[i * 3 + 1] = Y0 + 0.1; a[i * 3 + 2] = ((i * 0.618) % 1) * 4.4 - 2.2; chipV[i * 3] = -1.5 - (i % 5) * 0.3; chipV[i * 3 + 1] = 1.5 + (i % 7) * 0.25; chipV[i * 3 + 2] = ((i % 3) - 1) * 0.3; chips.c[i * 3] = col[0]; chips.c[i * 3 + 1] = col[1]; chips.c[i * 3 + 2] = col[2]; }
          chipL[i] -= dt; chipV[i * 3 + 1] -= 6 * dt; for (let q = 0; q < 3; q++) a[i * 3 + q] += chipV[i * 3 + q] * dt; if (chipL[i] <= 0) a[i * 3 + 1] = -5; }
        chips.upd(); if (u >= 1) { paint(-1e9); finishPass(); setChart(); }
      } else if (chipsOn) { chipsOn = false; chipL.fill(0); for (let i = 0; i < chips.n; i++) chips.a[i * 3 + 1] = -5; chips.upd(); }
    },
    read() { const s = st, si = stIn, h = hideOf();
      return [["Машин / арьс", `${MC[mcCur].n} / ${h.n}`], [mcCur === "flesh" ? "Дермийн зузаан (махгүй)" : "Анхны зузаан (дундаж ± σ)", `${nf(si.m, 2)} ± ${nf(si.sd, 2)}`, "мм"], ...(mcCur === "flesh" ? [["Махан давхарга (дундаж)", nf(stats(fl0).m, 2), "мм"]] : []), ["Хусалтын алхам p", nf(pitch(), 2), "мм"], ["Ирмэгийн долгион h = p²/8R", nf(pitch() ** 2 / (8 * 120) * 1000, 2), "мкм"],
        ["Хутга/тэжээлийн хурдны харьцаа", nf(P.vk * 60 / P.vf, 0)], ["Боловсруулсны дараа", s ? `${nf(s.m, 2)} ± ${nf(s.sd, 2)}` : "—", "мм"], ["Давталт", passN], ["Бүтээмж", nf(P.vf * 60 / (h.L + 0.6), 0), "арьс/ц"]]; },
    busy: () => !!anim,
    snap: () => ({ seed, pass: passN, t: anim ? +anim.t.toFixed(2) : -1 }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, n = clamp(s.pass | 0, 0, 12), t = fin(+s.t, -1);
      if (sd === seed && mcOf() === mcCur && n === passN) { if (anim && t >= 0) anim.t = Math.max(anim.t, t); return; }
      seed = sd; anim = null; setMachine(); genHide(); for (let i = 0; i < n; i++) sp = process();
      if (t >= 0 && n > 0) { passN = n; anim = { t: clamp(t, 0, 5), T: 5 }; } else if (n > 0) { st = stats(cur); paint(-1e9); hmiDraw(); }
      setChart();
    },
    dispose() { amap.dispose(); geoS.dispose(); },
  };
  return I;
};

/* ======================= laser — лазер ба усан тийрэлтээр зүсэх: хүч, хурд, зүсэлтийн өргөн ======================= */
M.laser = (X) => {
  const P = X.p, YB = 1.0, SCm = 0.02, SW = 400, SH = 225, PX = 1024 / SW, KX = 10;
  const MAT = {
    pes: { t: 0.3, Q: 0.9, Qw: 4, A: { co2: 0.9, fib: 0.25 }, haz: 0.05, syn: true, flame: false, col: "#c7d2fe", n: "полиэстер даавуу 0.3 мм" },
    cot: { t: 0.4, Q: 0.8, Qw: 5, A: { co2: 0.88, fib: 0.3 }, haz: 0.07, syn: false, flame: true, col: "#f3ead7", n: "хөвөн даавуу 0.4 мм" },
    lea: { t: 1.4, Q: 2.2, Qw: 8, A: { co2: 0.85, fib: 0.6 }, haz: 0.09, syn: false, flame: false, col: "#9a6a3f", n: "хромын арьс 1.4 мм" },
    felt: { t: 4.0, Q: 0.6, Qw: 3, A: { co2: 0.9, fib: 0.35 }, haz: 0.06, syn: false, flame: true, col: "#6b7280", n: "ноосон эсгий 4 мм" },
    pmma: { t: 3.0, Q: 1.7, Qw: 150, A: { co2: 0.95, fib: 0.05 }, haz: 0.02, syn: false, flame: false, col: "#bfe3f5", n: "акрил хэв (PMMA) 3 мм" } };
  const SRC = { co2: { d0: 0.2, zR: 1.5, n: "CO₂ лазер" }, fib: { d0: 0.05, zR: 0.6, n: "Шилэн лазер" }, wj: { n: "Усан тийрэлт" } };
  const LAD = [0.4, 0.55, 0.75, 1, 1.35, 1.8, 2.4, 3.2];
  const mk = () => (has(MAT, P.mat) ? P.mat : "pes"), matOf = () => MAT[mk()], src = () => (has(SRC, P.src) ? P.src : "co2");
  let seed = 1, segs = [], job = null, last = null, nTest = 0, winOk = 0;
  const SPC = { wj: [0.75, 0.85, 1], hot: [1, 0.75, 0.35], ash: [0.5, 0.45, 0.4] };
  function cutM(v, pow) {
    const m = matOf(), s = src(); v = Math.max(1, v);
    if (s === "wj") { const pw = pow ?? +P.pw, d = +P.d, vj = 0.9 * Math.sqrt(2 * pw * 1e6 / 1000), Q = 0.7 * Math.PI * (d / 1000) ** 2 / 4 * vj, Ph = pw * 1e6 * Q, w = d * 1.15, h = 0.12 * Ph / (v * w * m.Qw);
      return { w, h, r: h / m.t, haz: 0, E: 0, vj, Q: Q * 6e4, Ph }; }
    const L = SRC[s], pw = pow ?? +P.P, A = m.A[s], de = L.d0 * Math.sqrt(1 + ((P.f - m.t / 2) / L.zR) ** 2), E = pw / v, w = de * (1 + 0.25 * Math.sqrt(E / 0.5)), eta = 0.6 + (P.air ? 0.05 : 0);
    const h = eta * A * pw / (v * w * m.Q); return { w, h, r: h / m.t, haz: m.haz * Math.sqrt(E) * (P.air ? 0.8 : 1), E, de, A };
  }
  function verdict(c) {
    const m = matOf(), k = mk(), s = src(); let ok = true, q;
    if (c.r < 1) return { ok: false, q: `нэвтрээгүй (${nf(c.r * 100, 0)} %)`, k: 0 };
    if (c.r < 1.15) { ok = false; q = "хэсэгчлэн холбоотой"; }
    else if (s === "wj") { ok = !(m.syn || k === "cot"); q = !ok ? "ирмэг сэмэрнэ (битүүмжлэлгүй)" : k === "lea" ? "нойтон ирмэг — хатаана" : "цэвэр ирмэг, HAZ-гүй"; }
    else if (m.syn) { ok = c.haz >= 0.02 && c.haz <= 0.12; q = c.haz < 0.02 ? "битүүмжлэгдээгүй — сэмэрнэ" : c.haz > 0.12 ? "хатуу хайлмал ирмэг" : "битүүмжлэгдсэн ирмэг"; }
    else if (k === "pmma") { ok = c.haz <= 0.05; q = ok ? "гялгар ирмэг" : "хөөсөрсөн ирмэг"; }
    else { ok = c.haz <= (k === "lea" ? 0.2 : 0.15); q = ok ? "бага зэрэг харласан" : "харласан/түлэгдсэн ирмэг"; }
    if (m.flame && !P.air && c.E > 1 && s !== "wj") { ok = false; q += ", дөл гарсан"; }
    return { ok, q, k: ok ? 2 : 1 };
  }
  const meas = (c, i) => { const r = rng(mix(seed, i + 101)); return c.w * (1 + 0.03 * r.g()); };

  /* ---- 3D ---- */
  const steel = X.mat("#cbd5e1", { m: 0.8, r: 0.3 });
  X.add(X.rbox(10.4, YB - 0.06, 6.6, 0.08, "#e5e7eb", { r: 0.5 }), 0, 0, 0);
  const cvH = document.createElement("canvas"); cvH.width = cvH.height = 128; const ch = cvH.getContext("2d"); ch.fillStyle = "#9ca3af"; ch.fillRect(0, 0, 128, 128); ch.strokeStyle = "#4b5563"; ch.lineWidth = 3;
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const cx0 = x * 30 + (y % 2) * 15, cy0 = y * 26; ch.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ch.lineTo(cx0 + 14 * Math.cos(a), cy0 + 14 * Math.sin(a)); } ch.closePath(); ch.stroke(); }
  const htex = new T.CanvasTexture(cvH); htex.wrapS = htex.wrapT = T.RepeatWrapping; htex.repeat.set(10, 6);
  const bed = at(X.g, new T.Mesh(boxG(9.0, 0.06, 5.4), new T.MeshStandardMaterial({ map: htex, metalness: 0.5, roughness: 0.5 })), 0, YB - 0.06, 0);
  const tank = at(X.g, new T.Group(), 0, 0, 0); at(tank, X.box(9.2, 0.08, 5.6, "#1e3a5f"), 0, YB - 0.4, 0); at(tank, X.box(9.0, 0.02, 5.4, own(X, "#38bdf8", { op: 0.55, r: 0.1 })), 0, YB - 0.2, 0);
  for (let i = 0; i < 12; i++) at(tank, X.box(0.04, 0.2, 5.4, "#64748b", { m: 0.5 }), -4.2 + i * 0.76, YB - 0.2, 0);
  const cvS = document.createElement("canvas"); cvS.width = 1024; cvS.height = 576; const cs = cvS.getContext("2d"), stex = new T.CanvasTexture(cvS); stex.encoding = T.sRGBEncoding; stex.anisotropy = 4;
  const bgc = document.createElement("canvas"); bgc.width = 1024; bgc.height = 576; const bg = bgc.getContext("2d");
  const sheet = at(X.g, new T.Mesh(boxG(SW * SCm, 0.02, SH * SCm), [own(X, "#cccccc"), own(X, "#cccccc"), new T.MeshStandardMaterial({ map: stex, roughness: 0.8 }), own(X, "#cccccc"), own(X, "#cccccc"), own(X, "#cccccc")]), 0, YB, 0);
  for (const z of [-2.95, 2.95]) X.add(X.box(10.2, 0.12, 0.16, steel), 0, 2.2, z);
  for (const x of [-5.0, 5.0]) for (const z of [-2.95, 2.95]) X.add(X.box(0.16, 2.2 - YB + 0.06, 0.16, "#94a3b8"), x, YB - 0.06, z);
  const beam = at(X.g, X.box(10.0, 0.26, 0.3, "#334155", { m: 0.4 }), 0, 2.05, 0);
  const head = at(X.g, new T.Group(), 0, 0, 0);
  at(head, X.rbox(0.5, 0.45, 0.45, 0.05, "#f97316", { r: 0.4 }), 0, 1.6, 0); at(head, X.cyl(0.08, 0.08, 1.4 - YB, steel), 0, YB + 0.22, 0);
  at(head, X.cyl(0.07, 0.02, 0.18, X.mat("#b45309", { m: 0.8, r: 0.3 })), 0, YB + 0.06, 0);
  const bmM = new T.MeshBasicMaterial({ color: X.col("#ff4d2e"), transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ray = at(head, new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 1, 10, 1, true), bmM), 0, YB + 0.035, 0); ray.scale.y = 0.07;
  const glow = at(head, new T.Mesh(new T.SphereGeometry(0.06, 12, 8), new T.MeshBasicMaterial({ color: X.col("#ffd27a"), transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })), 0, YB + 0.025, 0);
  const sp = dots(X, isLow() ? 300 : 800, 0.05, { add: true }), spV = new Float32Array(sp.n * 3), spL = new Float32Array(sp.n); for (let i = 0; i < sp.n; i++) sp.a[i * 3 + 1] = -5; sp.upd();
  at(X.g, X.cyl(0.32, 0.32, 1.4, "#94a3b8", { m: 0.6 }), 4.4, 2.3, -3.0);
  const hmi = panel(X, 2.2, 1.3, 1.1, { px: 768 }); X.add(hmi.g, 6.6, 0, 1.8, -0.55);
  const ov = X.overlay({ title: "Зүсэлтийн хөндлөн огтлол (томруулсан)", w: 280, h: 200, hidden: true });
  X.label("Толгой (хушуу)", [0, 2.6, 0]); X.label("Зүсэх хуудас", [-3.8, YB + 0.1, 2.4]);

  function paintBg() {
    const m = matOf(), k = mk(); bg.fillStyle = m.col; bg.fillRect(0, 0, 1024, 576);
    if (k === "pes" || k === "cot") { bg.strokeStyle = "rgba(0,0,0,.07)"; bg.lineWidth = 1; for (let i = 0; i < 1024; i += 4) { bg.beginPath(); bg.moveTo(i, 0); bg.lineTo(i, 576); bg.stroke(); } for (let j = 0; j < 576; j += 4) { bg.beginPath(); bg.moveTo(0, j); bg.lineTo(1024, j); bg.stroke(); } }
    else if (k === "lea") { const r = rng(seed); bg.fillStyle = "rgba(60,30,10,.18)"; for (let i = 0; i < 2500; i++) { bg.beginPath(); bg.arc(r() * 1024, r() * 576, 1 + r() * 2, 0, TAU); bg.fill(); } }
    else if (k === "felt") { const r = rng(seed); bg.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < 4000; i++) bg.fillRect(r() * 1024, r() * 576, 2, 2); }
    else { const gr = bg.createLinearGradient(0, 0, 1024, 576); gr.addColorStop(0, "rgba(255,255,255,.35)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,.25)"); bg.fillStyle = gr; bg.fillRect(0, 0, 1024, 576); }
    sheet.material[2].color.copy(X.col("#ffffff")); for (const i of [0, 1, 4, 5]) sheet.material[i].color.copy(X.col(m.col));
  }
  // segs: {x0,z0,x1,z1 (мм), c: зүсэх эсэх, k: үр дүн, w, haz, lbl}
  function paint(upto) {
    cs.drawImage(bgc, 0, 0); const k0 = mk();
    let acc = 0;
    for (const s of segs) {
      const L = Math.hypot(s.x1 - s.x0, s.z1 - s.z0); if (!s.c) { acc += L; continue; }
      const f = upto == null ? 1 : clamp((upto - acc) / Math.max(1e-9, L), 0, 1); acc += L; if (f <= 0) { if (s.lbl) txt(cs, s.lbl, s.x0 * PX, (s.z0 - 10) * PX, { a: "center", f: F(18, 800), c: "#0f172a" }); continue; }
      const xe = lerp(s.x0, s.x1, f), ze = lerp(s.z0, s.z1, f), wpx = Math.max(1.5, s.w * KX * PX), hz = Math.max(0, s.haz * KX * PX);
      cs.lineCap = "round";
      if (hz > 0.5) { cs.strokeStyle = s.syn ? "rgba(146,104,60,.55)" : k0 === "pmma" ? "rgba(255,255,255,.7)" : "rgba(60,30,10,.7)"; cs.lineWidth = wpx + 2 * hz; cs.beginPath(); cs.moveTo(s.x0 * PX, s.z0 * PX); cs.lineTo(xe * PX, ze * PX); cs.stroke(); }
      cs.strokeStyle = s.k === 0 ? `rgba(30,30,30,${0.25 + 0.5 * clamp(s.r, 0, 1)})` : s.wet ? "rgba(30,64,120,.85)" : "#0b0b0b"; cs.lineWidth = wpx; cs.beginPath(); cs.moveTo(s.x0 * PX, s.z0 * PX); cs.lineTo(xe * PX, ze * PX); cs.stroke();
      if (s.lbl) txt(cs, s.lbl, s.x0 * PX, (s.z0 - 10) * PX, { a: "center", f: F(18, 800), c: s.k === 2 ? "#166534" : s.k === 1 ? "#9a3412" : "#475569" });
    }
    txt(cs, `зүсэлтийн өргөн ба HAZ ×${KX}`, 12, 560, { f: F(18, 700), c: "rgba(15,23,42,.7)" }); stex.needsUpdate = true;
  }
  function addLine(x0, z0, x1, z1, v, lbl, i) { const c = cutM(v), vd = verdict(c); segs.push({ x0, z0, x1, z1, c: true, v, w: meas(c, i), r: c.r, haz: c.haz, k: vd.k, q: vd.q, syn: matOf().syn, wet: src() === "wj" && mk() !== "pmma", lbl }); return { c, vd }; }
  function travel(x1, z1) { const p = segs.length ? segs[segs.length - 1] : { x1: 0, z1: 0 }; segs.push({ x0: p.x1, z0: p.z1, x1, z1, c: false }); }
  function startJob(kind) {
    segs = segs.filter((q) => q.c && (kind === "ladder" ? q.z0 >= 165 : q.z0 < 165)); const i0 = nTest * 10, start = segs.length;
    if (kind === "ladder") LAD.forEach((f, i) => { const x = 40 + i * 45, v = clamp(Math.round(P.v * f), 1, 1000); travel(x, 30); addLine(x, 30, x, 150, v, `${v}`, i0 + i); });
    else { const v = +P.v, r = 8, x0 = 40, x1 = 360, z0 = 175, z1 = 212; travel(x0 + r, z0);
      const pts = [[x1 - r, z0], [x1, z0 + r], [x1, z1 - r], [x1 - r, z1], [x0 + r, z1], [x0, z1 - r], [x0, z0 + r], [x0 + r, z0]]; let p = [x0 + r, z0]; pts.forEach((q, i) => { addLine(p[0], p[1], q[0], q[1], v, i === 0 ? `эсгүүр ${v} мм/с` : "", i0 + i); p = q; }); }
    travel(0, 0); let a = 0; for (const q of segs) { q.s0 = a; a += Math.hypot(q.x1 - q.x0, q.z1 - q.z0); }
    job = { kind, L: a, s: segs[start] ? segs[start].s0 : 0 }; nTest++;
  }
  function hmiDraw() {
    const s = src(), m = matOf(), c = cutM(+P.v), vd = verdict(c);
    hmi.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, `${SRC[s].n.toUpperCase()} · ${m.n}`, 18, 30, { f: F(22, 800), c: "#38bdf8", mw: W - 36 });
      const L2 = s === "wj" ? [[`p = ${P.pw} МПа · d₀ = ${nf(+P.d, 2)} мм`, "#e2e8f0"], [`v_j = ${nf(c.vj, 0)} м/с · Q = ${nf(c.Q, 2)} л/мин`, "#e2e8f0"], [`Гидравлик чадал ${nf(c.Ph / 1000, 2)} кВт`, "#e2e8f0"]]
        : [[`P = ${P.P} Вт · фокус ${nf(+P.f, 2)} мм · ${P.air ? "агаар үлээлттэй" : "үлээлтгүй"}`, "#e2e8f0"], [`Толбо d = ${nf(c.de, 3)} мм · A = ${nf(c.A, 2)}`, c.A < 0.2 ? "#fca5a5" : "#e2e8f0"], [`E = P/v = ${nf(c.E, 3)} Ж/мм`, "#e2e8f0"]];
      L2.push([`v = ${P.v} мм/с → h/t = ${nf(c.r, 2)} · w = ${nf(c.w, 3)} мм`, c.r >= 1.15 ? "#86efac" : "#fca5a5"], [`${vd.q}`, vd.ok ? "#86efac" : "#fca5a5"]);
      L2.forEach(([t, cc], i) => txt(g, t, 18, 76 + i * 40, { f: F(20, 700), c: cc, mw: W - 36 })); });
  }
  function drawOv(c) {
    const g = ov.ctx, W = ov.W, H = ov.H, m = matOf(), tpx = 110, x0 = W / 2, y0 = 40, sc = tpx / m.t, wt = Math.max(3, c.w * sc * 4), d = Math.min(1, c.r) * tpx, wb = c.r >= 1 ? wt * Math.max(0.3, 1 - 0.5 / c.r) : 1;
    g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); g.fillStyle = m.col; g.fillRect(20, y0, W - 40, tpx);
    if (c.haz > 0) { g.fillStyle = m.syn ? "rgba(146,104,60,.7)" : "rgba(60,30,10,.7)"; const hz = Math.max(2, c.haz * sc * 4); g.beginPath(); g.moveTo(x0 - wt / 2 - hz, y0); g.lineTo(x0 + wt / 2 + hz, y0); g.lineTo(x0 + wb / 2 + hz, y0 + d); g.lineTo(x0 - wb / 2 - hz, y0 + d); g.fill(); }
    g.fillStyle = "#0b1220"; g.beginPath(); g.moveTo(x0 - wt / 2, y0); g.lineTo(x0 + wt / 2, y0); g.lineTo(x0 + wb / 2, y0 + d); g.lineTo(x0 - wb / 2, y0 + d); g.fill();
    txt(g, `t = ${m.t} мм · h/t = ${nf(c.r, 2)}`, 12, H - 40, { f: F(16, 700) }); txt(g, `w = ${nf(c.w, 3)} мм · HAZ = ${nf(c.haz, 3)} мм (өргөн ×4)`, 12, H - 18, { f: F(16, 600), c: "#cbd5e1", mw: W - 20 });
  }
  function grid() {
    const s = src(), P0 = s === "wj" ? [100, 400, 20] : [20, 400, 20], V = [5, 8, 12, 20, 30, 50, 80, 120, 200, 300, 450, 600], o = [[], [], []];
    for (let p = P0[0]; p <= P0[1]; p += P0[2]) for (const v of V) { const vd = verdict(cutM(v, p)); o[vd.k].push([Math.log10(v), p]); }
    return o;
  }
  function setChart() {
    X.bars(null); const s = src();
    if (P.cv === "map") { const o = grid(); winOk = o[2].length;
      X.chartCfg({ x: "lg v (v — мм/с)", y: s === "wj" ? "Даралт p, МПа" : "Чадал P, Вт", type: "scatter", xr: [0.6, 2.85], yr: null, series: [{ n: "Нэвтрээгүй", c: "#94a3b8" }, { n: "Нэвтэрсэн, ирмэг муу", c: "#f97316" }, { n: "Зөв цонх", c: "#16a34a" }], lines: [{ x: Math.log10(Math.max(1, P.v)), n: "v", c: "#7c3aed" }, { y: s === "wj" ? +P.pw : +P.P, n: "одоо", c: "#7c3aed" }] });
      o.forEach((a, i) => X.plotSet(i, a)); return; }
    X.chartCfg({ x: "Зүсэх хурд v, мм/с", y: "h/t · мм ×10", type: "both", xr: null, yr: null, series: [{ n: "Нэвтрэлт h/t", c: "#2563eb" }, { n: "Зүсэлтийн өргөн ×10, мм", c: "#16a34a" }, { n: "HAZ ×10, мм", c: "#e11d48" }], lines: [{ y: 1, n: "h = t", c: "#64748b" }, { y: 1.15, n: "цэвэр тасрах", c: "#f59e0b" }] });
    const a = [], b = [], c = []; for (let i = 0; i <= 40; i++) { const v = P.v * 0.3 * Math.pow(12, i / 40), q = cutM(v); a.push([v, Math.min(q.r, 4)]); b.push([v, q.w * 10]); c.push([v, q.haz * 10]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c);
  }
  function finishJob() {
    const j = job; job = null; glow.visible = ray.visible = false; paint(null);
    const mine = segs.filter((s) => s.c && (j.kind === "ladder" ? s.z0 < 165 : s.z0 >= 165)); if (!mine.length) return;
    const s = src(), pw = s === "wj" ? `${P.pw} МПа` : `${P.P} Вт`;
    if (j.kind === "ladder") {
      let vbest = 0; for (const q of mine) { X.row([`Шат №${nTest}`, `${SRC[s].n} / ${mk()}`, pw, q.v, +nf(q.w, 3), +nf(q.r, 2), +nf(q.haz, 3), q.q]); if (q.k === 2) vbest = Math.max(vbest, q.v); }
      X.result(vbest ? `<b>Хурдны шат:</b> зөв ирмэгтэй, бүрэн тасарсан хамгийн их хурд ≈ <b>${vbest} мм/с</b>. Хурдыг тохируулж «Эсгүүр зүсэх»-ээр баталгаажуул.` : "<b>Хурдны шат:</b> аль ч хурдад зөв зүсэлт гараагүй — чадал/даралт, фокус, эх үүсвэрээ өөрчил."); X.step(1); return;
    }
    const q = mine[0], c = cutM(+P.v), vd = verdict(c); last = c; drawOv(c);
    X.row([`Эсгүүр №${nTest}`, `${SRC[s].n} / ${mk()}`, pw, +P.v, +nf(q.w, 3), +nf(c.r, 2), +nf(c.haz, 3), vd.q]);
    let vmax = 0; for (let v = 1000; v >= 1; v = Math.floor(v * 0.97) - (v < 40 ? 1 : 0)) { if (verdict(cutM(v)).ok) { vmax = v; break; } }
    const safe = !(s === "fib" && mk() === "pmma") && (P.air || !matOf().flame || s === "wj");
    const sc = score([[c.r >= 1.15, 30, `Бүрэн тасарсан h/t ≥ 1.15 (${nf(c.r, 2)})`], [vd.ok, 30, `Ирмэгийн чанар: ${vd.q}`], [vmax > 0 && P.v >= 0.6 * vmax, 20, `Бүтээмж: v ≥ 0.6·v<sub>max</sub> (${P.v} / ${vmax || "—"} мм/с)`], [safe, 20, "Аюулгүй тохиргоо (дөл, тусгалт, шингээлт)"]]);
    X.result(`${sc.html}${s === "fib" && mk() === "pmma" ? "Шилэн лазерын 1.07 мкм цацраг акрилд шингэхгүй, нэвтэрч ширээ, хүрээг шатаана — CO₂ лазер хэрэглэ. " : ""}${!P.air && matOf().flame && s !== "wj" ? "Шатамхай материалд агаар үлээлтгүй ажиллахгүй. " : ""}`); X.step(3); X.step(4);
  }
  const I = {
    title: "Материал зүсэх төхөөрөмж: CO₂ ба шилэн лазер, усан тийрэлт — хүч, хурд, зүсэлтийн өргөн",
    goal: "Хөнгөн үйлдвэрийн материалыг (синтетик ба хөвөн даавуу, арьс, эсгий, акрил хэв) <b>CO₂ лазер</b>, <b>шилэн лазер</b> ба <b>цэвэр усан тийрэлтээр</b> зүсэхэд чадал/даралт, хурд, фокус, агаар үлээлтийн нөлөөг хурдны шатлалын сорилоор хэмжиж, нэвтрэлт h/t, зүсэлтийн өргөн, дулаанд нөлөөлсөн бүс (HAZ), ирмэгийн чанарын P–v процессын цонхыг тогтоож, бүтээмжтэй ба аюулгүй горимыг сонгоно.",
    kit: ["CO₂ лазер зүсэгч 10.6 мкм (линз 2.5\", агаар үлээлт, утаа сорогч)", "Шилэн лазер 1.07 мкм (харьцуулалтад)", "Цэвэр усан тийрэлтийн зүсэгч (≤ 400 МПа, хушуу 0.08–0.30 мм)", "Зөгийн сархинаган ширээ, усны барих сав", "Хэмжих микроскоп (×50), штангенциркуль", "Лазерын хамгаалалтын нүдний шил (долгионы уртад тохирсон)"],
    theory: "<p><b>Толбо:</b> d(f) = d₀·√(1 + ((f − t/2)/z<sub>R</sub>)²) — фокусыг материалын дунд (f ≈ t/2) байрлуулахад зузаан материалд хамгийн нарийн. <b>Шугамын энерги</b> E = P/v (Ж/мм). Энергийн тэнцвэрээр нэвтрэлт h = η·A·P/(v·w·Q*), Q* — нэгж эзэлхүүнийг ууршуулах/задлах энерги (Ж/мм³), A — шингээлт (10.6 мкм-ийг органик материал 85–95 % шингээнэ; 1.07 мкм-ийг даавуу 25–35 %, акрил ~5 %). Зүсэлтийн өргөн w ≈ d·(1 + 0.25·√(E/0.5)).</p>" +
      "<p><b>HAZ</b> ≈ k·√E: синтетикт 0.02–0.12 мм хайлмал ирмэгийг <b>битүүмжилж</b> сэмрэхээс хамгаална, хэтэрвэл хатуу; хөвөн, эсгий, арьсанд харлалт. h ≥ 1.15·t бол цэвэр тасарна. (коэффициентүүд — сургалтын утга)</p>" +
      "<p><b>Усан тийрэлт:</b> v<sub>j</sub> = C<sub>v</sub>·√(2p/ρ), Q = C<sub>d</sub>·πd²/4·v<sub>j</sub>, гидравлик чадал P<sub>h</sub> = p·Q; h = η·P<sub>h</sub>/(v·w·Q*<sub>w</sub>). HAZ байхгүй ч синтетик ирмэг битүүмжлэгдэхгүй, арьсыг хатаана. Лазерын аюулгүй ажиллагааны ангилал — IEC 60825-1, машины — ISO 11553-1.</p>",
    safety: "Лазерын хаалттай бүхээгийн түгжээ (IEC 60825-1, 1-р анги) ажиллаж байхад л асаа; тусгалтаас хамгаалах долгионы уртад тохирсон нүдний шил зүү; хүлэмжийн хийг (PVC, винил) хэзээ ч зүсэхгүй — хлор ялгарна; утаа сорогчийг асааж, шатамхай материалд агаар үлээлттэй ажиллаж, гал унтраагуурыг ойр байлга; усан тийрэлтийн 400 МПа урсгал арьсыг нэвт зүснэ — хушууны доор гар бүү оруул.",
    steps: ["Эх үүсвэр ба материалаа сонгож аюулгүй байдлын шалгалт хий", "Чадал/даралт, фокус, агаар үлээлтийг тохируул", "Хурдны шатлалын сорил (8 зураас) хийж h/t, w, HAZ-ийг хэмж", "P–v процессын цонхыг байгуулж зөв бүсийг тодорхойл", "Сонгосон хурдаар эсгүүр зүсэж ирмэгийг томруулж шалга", "Бүтээмж ба чанарыг үнэлж дүгнэ"],
    params: [
      { k: "src", n: "Эх үүсвэр", opts: [["co2", "CO₂ лазер 10.6 мкм"], ["fib", "Шилэн лазер 1.07 мкм"], ["wj", "Цэвэр усан тийрэлт"]], v: "co2" },
      { k: "mat", n: "Материал", opts: [["pes", "Полиэстер даавуу 0.3 мм"], ["cot", "Хөвөн даавуу 0.4 мм"], ["lea", "Хромын арьс 1.4 мм"], ["felt", "Ноосон эсгий 4 мм"], ["pmma", "Акрил хэв (PMMA) 3 мм"]], v: "pes" },
      { k: "P", n: "Лазерын чадал", u: "Вт", min: 20, max: 400, step: 5, v: 60 },
      { k: "v", n: "Зүсэх хурд", u: "мм/с", min: 2, max: 600, step: 2, v: 150 },
      { k: "f", n: "Фокусын байрлал (гадаргаас доош +)", u: "мм", min: -3, max: 3, step: 0.25, v: 0 },
      { k: "air", n: "Агаар үлээлт (air assist)", bool: true, v: true },
      { k: "pw", n: "Усны даралт (усан тийрэлт)", u: "МПа", min: 100, max: 400, step: 10, v: 350 },
      { k: "d", n: "Хушууны диаметр (усан тийрэлт)", u: "мм", min: 0.08, max: 0.30, step: 0.01, v: 0.15 },
      { k: "cv", n: "График", opts: [["ladder", "Хурд → h/t, өргөн, HAZ"], ["map", "P–v процессын цонх"]], v: "ladder" },
    ],
    actions: [{ k: "ladder", n: "Хурдны шатлалын сорил", icon: "play", pri: true }, { k: "cut", n: "Эсгүүр зүсэх (тохиргоогоор)", icon: "zap" }, { k: "micro", n: "Ирмэгийг томруулж үзэх", icon: "eye" }, { k: "map", n: "Процессын цонх", icon: "board" }, { k: "new", n: "Шинэ хуудас", icon: "reset" }],
    chart: { x: "v, мм/с", y: "h/t", type: "line", series: [{ n: "h/t" }] },
    cols: ["Сорил", "Эх үүсвэр / материал", "P (p)", "v, мм/с", "Өргөн w, мм", "h/t", "HAZ, мм", "Ирмэг"],
    view: { pos: [2.5, 7.2, 8.4], target: [0, 1.0, 0.2] },
    reset() { seed = newSeed(); segs = []; job = null; last = null; nTest = 0; paintBg(); paint(null); setVis(); hmiDraw(); setChart(); head.position.set(-4.2, 0, -2.4); beam.position.z = -2.4; glow.visible = ray.visible = false; ov.show(false); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "mat" || k === "src") { job = null; segs = []; paintBg(); paint(null); setVis(); glow.visible = ray.visible = false; }
      hmiDraw(); setChart();
    },
    onAction(k) {
      if (k === "ladder" || k === "cut") { if (job) return; if (src() === "fib" && mk() === "pmma") X.note("Анхаар: 1.07 мкм цацраг акрилаар нэвтэрнэ!", true); startJob(k); X.step(k === "ladder" ? 0 : 3); return; }
      if (k === "micro") { const c = last || cutM(+P.v); drawOv(c); ov.show(true); X.step(4); return; }
      if (k === "map") { X.setParam("cv", "map"); setChart(); X.row(["P–v цонх", `${SRC[src()].n} / ${mk()}`, "—", "—", "—", "—", "—", `зөв цэг ${winOk}`]); X.step(2); return; }
      if (k === "new") { job = null; segs = []; seed = (seed * 1664525 + 1013904223) >>> 0; paintBg(); paint(null); glow.visible = ray.visible = false; }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const wj = src() === "wj";
      if (job) {
        let i = 0;
        while (i < segs.length - 1 && segs[i].s0 + Math.hypot(segs[i].x1 - segs[i].x0, segs[i].z1 - segs[i].z0) < job.s) i++;
        const sg = segs[i], L = Math.hypot(sg.x1 - sg.x0, sg.z1 - sg.z0), f = clamp((job.s - sg.s0) / Math.max(1e-9, L), 0, 1), mx = lerp(sg.x0, sg.x1, f), mz = lerp(sg.z0, sg.z1, f);
        head.position.x = -SW * SCm / 2 + mx * SCm; head.position.z = -SH * SCm / 2 + mz * SCm; beam.position.z = head.position.z;
        const cutting = sg.c && sg.r >= 0; ray.visible = cutting; glow.visible = cutting && !wj; job.s += dt * (cutting ? 160 : 420);
        if ((job.g = (job.g || 0) + dt) > 0.1) { job.g = 0; paint(job.s); }
        if (cutting) for (let k = 0; k < sp.n; k++) { if (spL[k] > 0 || ((k + Math.floor(job.s)) % 7)) continue; spL[k] = 0.5; sp.a[k * 3] = head.position.x; sp.a[k * 3 + 1] = YB + 0.03; sp.a[k * 3 + 2] = head.position.z; const a = (k * 2.39996) % TAU;
          spV[k * 3] = Math.cos(a) * (wj ? 0.4 : 0.9); spV[k * 3 + 1] = wj ? 0.6 : 1.6; spV[k * 3 + 2] = Math.sin(a) * (wj ? 0.4 : 0.9); const c = wj ? SPC.wj : matOf().syn || mk() === "pmma" ? SPC.hot : SPC.ash; sp.c[k * 3] = c[0]; sp.c[k * 3 + 1] = c[1]; sp.c[k * 3 + 2] = c[2]; }
        if (job.s >= job.L) finishJob();
      }
      let any = false; for (let k = 0; k < sp.n; k++) { if (spL[k] <= 0) continue; any = true; spL[k] -= dt; spV[k * 3 + 1] -= 3 * dt; for (let q = 0; q < 3; q++) sp.a[k * 3 + q] += spV[k * 3 + q] * dt; if (spL[k] <= 0) sp.a[k * 3 + 1] = -5; }
      if (any || job) sp.upd();
    },
    read() { const c = cutM(+P.v), vd = verdict(c), s = src();
      return [["Эх үүсвэр / материал", `${SRC[s].n} / ${matOf().n}`], s === "wj" ? ["Тийрэлтийн хурд / урсгал", `${nf(c.vj, 0)} м/с / ${nf(c.Q, 2)} л/мин`] : ["Толбо / шингээлт", `${nf(c.de, 3)} мм / ${nf(c.A, 2)}`], s === "wj" ? ["Гидравлик чадал", nf(c.Ph / 1000, 2), "кВт"] : ["Шугамын энерги P/v", nf(c.E, 3), "Ж/мм"],
        ["Нэвтрэлт h / t", `${nf(c.h, 2)} / ${matOf().t}`, "мм"], ["Зүсэлтийн өргөн", nf(c.w, 3), "мм"], ["HAZ (нэг тал)", nf(c.haz, 3), "мм"], ["Ирмэг", vd.q]]; },
    busy: () => !!job,
    snap: () => ({ seed, n: nTest, segs: segs.filter((s) => s.c).slice(0, 40).map((s) => [s.x0, s.z0, s.x1, s.z1, s.v]), job: job ? job.kind : "", s: job ? +job.s.toFixed(1) : 0 }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; nTest = clamp(s.n | 0, 0, 1e5);
      const kind = s.job === "ladder" || s.job === "cut" ? s.job : "", arr = Array.isArray(s.segs) ? s.segs.slice(0, 40) : [];
      if (job && job.kind === kind) { job.s = Math.max(job.s, clamp(fin(+s.s, 0), 0, job.L)); return; }
      paintBg(); segs = []; for (const q of arr) { if (!Array.isArray(q)) continue; const n = q.map((v) => clamp(fin(+v, 0), 0, 1000)); travel(n[0], n[1]); addLine(n[0], n[1], n[2], n[3], Math.max(1, n[4]), "", segs.length); }
      job = null; if (kind) { const n0 = nTest - 1; startJob(kind); nTest = n0 + 1; job.s = clamp(fin(+s.s, 0), 0, job.L); } paint(job ? job.s : null); hmiDraw(); setChart();
    },
    dispose() { htex.dispose(); stex.dispose(); },
  };
  function setVis() { const wj = src() === "wj"; bed.visible = !wj; tank.visible = wj; bmM.color.copy(X.col(wj ? "#cfe8ff" : src() === "fib" ? "#ff2bd6" : "#ff4d2e")); bmM.opacity = wj ? 0.55 : 0.85; ray.scale.set(wj ? 1.4 : 1, 0.07, wj ? 1.4 : 1); }
  return I;
};

/* ======================= auto — пневматик автомат товч дарах станц: динамик, дараалал, мөчлөг, агаар ======================= */
M.auto = (X) => {
  const P = X.p, PA = 101325, RT = 287 * 293, RHO0 = 1.185, DT = 2e-4, ROD = { 16: 6, 20: 8, 25: 10, 32: 12, 40: 16, 50: 20, 63: 20 };
  const CUSH = { bump: { n: "резин бампер", k: 0.0003 }, adj: { n: "тохируулдаг пневматик дэр", k: 0.002 }, shock: { n: "гидравлик амортизатор", k: 0 } };
  const SA = 150, SB = 50, SC0 = 80, XCON = 45, KA = 0.0167, KB = 0.012, KC = 0.012;
  let res = null, play = null, nCyc = 0, autoN = 0, parts = 0;
  const flow = (pu, pd, C) => { if (pu <= pd) return 0; const r = pd / pu, b = 0.3; return C * pu * RHO0 * (r <= b ? 1 : Math.sqrt(Math.max(0, 1 - ((r - b) / (1 - b)) ** 2))); };
  function cylOf(D, s, M, f, cush, vert) { const d = ROD[D] || D * 0.4, A1 = Math.PI * (D / 1000) ** 2 / 4, A2 = A1 - Math.PI * (d / 1000) ** 2 / 4, V0 = A1 * 0.005 + (D >= 32 ? 2.83e-5 : 1.26e-5);
    return { D, s: s / 1000, M, f: Math.max(0.03, f), cush, vert, A1, A2, V0, C: 1.0e-8 * Math.pow(D / 25, 1.5), x: 0, v: 0, pc: PA, pr: PA, cmd: -1, Fc: 0, air: 0, vImp: 0, eIn: 0, vCon: 0, con: false, F: 0 }; }
  // одоогийн тохиргоогоор нэг мөчлөгийг (A+ B+ хүлээлт B− A− C+ C−) тогтмол алхмаар (2·10⁻⁴ с) загварчилна
  function simCycle() {
    const ps = (+P.p) * 1e5 + PA, cy = [cylOf(+P.dA, SA, 2.5, P.fA / 100, P.cush, false), cylOf(+P.dB, SB, +P.mB + 0.5, P.fB / 100, "adj", true), cylOf(16, SC0, 0.3, 0.6, "bump", false)];
    cy.forEach((c) => { c.pr = ps; c.Fc = 0.03 * (ps - PA) * c.A1 + (c.vert ? 0 : 0.15 * c.M * GW); });
    const ST = P.seq === "tim" ? [[0, 1], [1, 1], [1, -1], [0, -1], [2, 1], [2, -1]] : [[0, 1], [1, 1], [-1, 0], [1, -1], [0, -1], [2, 1], [2, -1]];
    const tr = { a: [], b: [], c: [], p: [] }, faults = []; let t = 0, k = 0, t0 = 0, Fmax = 0, tPress = -1, rec = 0, cut = false, wait = -1;
    const begin = () => { const [i, d] = ST[k]; if (i >= 0) cy[i].cmd = d; t0 = t; };
    begin();
    while (t < 8 && k < ST.length) {
      for (const c of cy) {
        const ext = c.cmd > 0, near = ext ? c.s - c.x : c.x, cz = c.cush === "adj" && near < 0.015 ? 0.12 : 1, Cs = c.C, Ce = c.C * c.f * cz;
        const Vc = c.V0 + c.A1 * c.x, Vr = c.V0 + c.A2 * (c.s - c.x);
        const gci = ext ? flow(ps, c.pc, Cs) : 0, gco = ext ? 0 : flow(c.pc, PA, Ce), gri = ext ? 0 : flow(ps, c.pr, Cs), gro = ext ? flow(c.pr, PA, Ce) : 0;
        c.air += (gci + gri) * DT;
        c.pc = clamp(c.pc + (RT * (gci - gco) - c.pc * c.A1 * c.v) / Vc * DT, PA, 3 * ps); c.pr = clamp(c.pr + (RT * (gri - gro) + c.pr * c.A2 * c.v) / Vr * DT, PA, 3 * ps);
        let F = c.pc * c.A1 - c.pr * c.A2 - PA * (c.A1 - c.A2) + (c.vert ? c.M * GW : 0); c.F = F;
        if (c.cush === "shock" && near < 0.01) F -= Math.sign(c.v) * 4000 * c.v * c.v;
        if (c.cush === "adj" || c.cush === "shock") { if (near < (c.cush === "shock" ? 0.01 : 0.015) && !c.inZ) { c.inZ = true; c.eIn = Math.max(c.eIn, 0.5 * c.M * c.v * c.v); } if (near > 0.02) c.inZ = false; }
        if (c.v === 0 && Math.abs(F) <= c.Fc) { /* тогтворгүй үрэлт — хөдлөхгүй */ }
        else { const a = (F - Math.sign(c.v || F) * c.Fc - 30 * c.v) / c.M; c.v += a * DT; c.x += c.v * DT; }
        const lim = c.vert ? XCON / 1000 : c.s;
        if (c.x >= lim) { if (c.v > 0) { if (c.vert) { if (!c.con) { c.con = true; c.vCon = c.v; } } else c.vImp = Math.max(c.vImp, c.v); } c.x = lim; c.v = Math.min(0, c.v); }
        if (c.x <= 0) { if (c.v < 0 && !c.vert) { c.vImp = Math.max(c.vImp, -c.v); } c.x = 0; c.v = Math.max(0, c.v); }
        if (c.vert && c.x < lim - 0.001) c.con = false;
      }
      const B = cy[1]; if (B.con) { Fmax = Math.max(Fmax, B.F - B.Fc); if (tPress < 0 && B.F - B.Fc >= P.freq) tPress = t; }
      t += DT; if ((rec += DT) >= 0.01 - 1e-9) { rec = 0; tr.a.push([t, cy[0].x / cy[0].s * 100]); tr.b.push([t, B.x / B.s * 100]); tr.c.push([t, cy[2].x / cy[2].s * 100]); tr.p.push([t, (B.pc - PA) / 1e5, (B.pr - PA) / 1e5, (cy[0].pc - PA) / 1e5]); }
      if (wait >= 0) { if (t >= wait) { wait = -1; begin(); } continue; }
      const [i, d] = ST[k], c = i >= 0 ? cy[i] : null, el = t - t0;
      let done = false;
      if (P.seq === "tim") {
        const T0 = +P.tt + (i === 1 && d > 0 ? +P.dw : 0);
        if (el >= T0) { done = true;
          if (k === 0 && cy[0].x < cy[0].s - 0.002) faults.push("A+ байрлалдаа хүрээгүй — товч буруу байрлалд дарагдав");
          if (k === 1 && (tPress < 0 || t - tPress < +P.dw * 0.8)) faults.push("Дарах хүч/хугацаа хүрэлцээгүй — дутуу дарсан");
          if (k === 2 && B.x > 0.005) faults.push("B бүрэн дээшлээгүй байхад A буцав — мөргөлдөөн!");
          if (k === 3 && cy[0].x > 0.002) faults.push("A буцаж амжаагүй — түлхэгч хоосон ажиллав"); }
      } else if (i < 0) done = tPress >= 0 ? t - tPress >= +P.dw : el > 1.2;
      else if (i === 1 && d > 0) { if (tPress >= 0) done = true; else if (el > 1.2) { done = true; cut = true; faults.push("Дарах хүч шаардлагад хүрэхгүй (даралтын мэдрэгч ажиллаагүй)"); } }
      else done = d > 0 ? c.x >= c.s - 0.0005 : c.x <= 0.0005;
      if (done) { k++; if (k < ST.length) wait = t + 0.015; }
    }
    const air = cy.reduce((a, c) => a + c.air, 0) / RHO0 * 1000, E = 0.5 * cy[0].M * cy[0].vImp ** 2, Fst = ((+P.p) * 1e5) * cy[1].A1 + cy[1].M * GW - cy[1].Fc;
    const cap = P.cush === "shock" ? 6 : (CUSH[P.cush] || CUSH.bump).k * (+P.dA) ** 2, Ein = P.cush === "bump" ? E : cy[0].eIn;
    return { T: t, tr, tPress, faults: [...new Set(faults)], F: Fmax, Fst, vImp: cy[0].vImp, E, Ein, cap, vCon: cy[1].vCon, air, cut, done: k >= ST.length };
  }
  function airRef() { const keep = [P.dA, P.dB]; let dBmin = 63; for (const d of [16, 20, 25, 32, 40, 50, 63]) { const A = Math.PI * (d / 1000) ** 2 / 4; if (P.p * 1e5 * A * 0.97 + (+P.mB + 0.5) * GW >= P.freq * 1.05) { dBmin = d; break; } } P.dA = "20"; P.dB = String(dBmin); const r = simCycle(); P.dA = keep[0]; P.dB = keep[1]; return r.air; }

  /* ---- 3D ---- */
  const steel = X.mat("#cbd5e1", { m: 0.85, r: 0.25 }), alu = X.mat("#e2e8f0", { m: 0.6, r: 0.35 });
  X.add(X.rbox(9.0, 0.3, 5.0, 0.06, "#334155", { r: 0.6 }), 0, 0, 0);
  X.add(X.box(4.2, 0.12, 0.5, steel), -0.4, 0.3, 0.5);
  at(X.g, hcyl(X, 0.2, 2.2, alu), -3.6, 0.75, 0.5); const rodA = at(X.g, hcyl(X, 0.06, 1, steel), -2.5, 0.75, 0.5); rodA.geometry.translate(0, 0.5, 0);
  const car = at(X.g, X.rbox(0.7, 0.32, 0.8, 0.04, "#0ea5e9", { r: 0.4 }), -1.0, 0.42, 0.5);
  const mag = at(X.g, X.cyl(0.26, 0.26, 1.6, X.mat("#ffffff", { op: 0.25, r: 0.1 }), { open: true }), -1.0, 0.95, 0.5);
  const stackIM = imesh(X, new T.CylinderGeometry(0.2, 0.2, 0.08, 20), X.mat("#f59e0b", { m: 0.6, r: 0.3 }), 14); for (let i = 0; i < 14; i++) put(stackIM, i, -1.0, 1.0 + i * 0.1, 0.5); stackIM.instanceMatrix.needsUpdate = true;
  const partM = own(X, "#f59e0b", { m: 0.6, r: 0.3 }), part = at(X.g, new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.08, 20), partM), -1.0, 0.78, 0.5);
  X.add(X.box(0.5, 3.7, 0.5, "#475569", { m: 0.3 }), 1.5, 0.3, -0.9); X.add(X.box(0.6, 0.5, 2.0, "#475569", { m: 0.3 }), 1.5, 3.5, -0.2);
  at(X.g, X.cyl(0.3, 0.3, 1.5, alu), 1.5, 2.0, 0.5); const rodB = at(X.g, X.cyl(0.08, 0.08, 1.5, steel), 1.5, 1.55, 0.5); const tool = at(X.g, X.cyl(0.2, 0.17, 0.25, "#1f2937", { m: 0.6 }), 1.5, 1.36, 0.5);
  at(X.g, zcyl(X, 0.13, 1.2, alu), -1.0, 0.62, -1.4); const rodC = at(X.g, zcyl(X, 0.04, 1, steel), -1.0, 0.62, -0.8); rodC.geometry.translate(0, 0.5, 0);
  at(X.g, X.box(1.0, 0.5, 0.9, X.mat("#16a34a", { op: 0.6 })), -1.0, 0.3, 2.1);
  const vt = at(X.g, new T.Group(), 3.4, 0.3, -1.6); at(vt, X.box(1.6, 0.25, 0.7, "#1f2937")); const led = [0, 1, 2].map((i) => { at(vt, X.box(0.38, 0.45, 0.5, "#0f766e"), -0.5 + i * 0.5, 0.25, 0); const m = own(X, "#22c55e", { e: "#22c55e", ei: 0.05 }); at(vt, new T.Mesh(new T.SphereGeometry(0.06, 10, 8), m), -0.5 + i * 0.5, 0.75, 0.2); return m; });
  X.tube([[2.9, 0.75, -1.6], [0.5, 0.9, -1.2], [-2.3, 0.95, 0.2]], 0.035, "#2563eb"); X.tube([[3.4, 0.75, -1.6], [2.6, 2.5, -0.6], [1.75, 2.9, 0.5]], 0.035, "#2563eb"); X.tube([[3.9, 0.75, -1.6], [1.0, 0.6, -2.0], [-0.6, 0.62, -1.95]], 0.035, "#2563eb");
  const gauge = X.screen(0.9, 0.9, { px: 256, bg: "#f8fafc" }); X.add(gauge.mesh, 3.4, 1.6, -1.25); X.add(X.cyl(0.04, 0.04, 1.0, "#475569"), 3.4, 0.55, -1.3);
  const hmi = panel(X, 2.6, 1.5, 1.1, { px: 768 }); X.add(hmi.g, -3.8, 0, -1.6, 0.45);
  X.label("A — тэжээх гулсуур", [-3.0, 1.2, 0.5]); X.label("B — пресс", [1.5, 4.2, 0.5]); X.label("C — түлхэгч", [-1.0, 1.0, -1.9]); X.label("Хавхлагын блок 5/2", [3.4, 1.4, -1.6]);

  function drawGauge(bar) { gauge.set((g, W, H) => { g.fillStyle = "#f8fafc"; g.fillRect(0, 0, W, H); g.strokeStyle = "#0f172a"; g.lineWidth = 6; g.beginPath(); g.arc(W / 2, H / 2, W * 0.42, 0, TAU); g.stroke();
    for (let i = 0; i <= 10; i++) { const a = (-225 + i * 27) * D2R; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * W * 0.34, H / 2 + Math.sin(a) * W * 0.34); g.lineTo(W / 2 + Math.cos(a) * W * 0.4, H / 2 + Math.sin(a) * W * 0.4); g.stroke(); }
    const a = (-225 + clamp(bar, 0, 10) * 27) * D2R; g.strokeStyle = "#dc2626"; g.lineWidth = 5; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.cos(a) * W * 0.36, H / 2 + Math.sin(a) * W * 0.36); g.stroke();
    txt(g, `${nf(bar, 1)} бар`, W / 2, H * 0.78, { a: "center", f: F(30, 800), c: "#0f172a" }); }); }
  function hmiDraw() {
    const r = res; hmi.scr.set((g, W, H) => { g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, "СТАНЦ · МӨЧЛӨГ", 20, 28, { f: F(24, 800), c: "#38bdf8" });
      const x0 = 20, y0 = 60, w = W - 40, h = 150, T0 = Math.max(0.5, r.T), cs = [["#0ea5e9", r.tr.a, "A"], ["#f59e0b", r.tr.b, "B"], ["#22c55e", r.tr.c, "C"]];
      cs.forEach(([c, a, n], i) => { const yy = y0 + i * 52; g.strokeStyle = "#1e293b"; g.strokeRect(x0, yy, w, 44); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); a.forEach(([t, v], j) => { const px = x0 + t / T0 * w, py = yy + 42 - v / 100 * 40; j ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); txt(g, n, x0 + 6, yy + 12, { f: F(18, 800), c }); });
      if (play) { const px = x0 + clamp(play.t / T0, 0, 1) * w; g.strokeStyle = "#f8fafc"; g.lineWidth = 2; g.beginPath(); g.moveTo(px, y0); g.lineTo(px, y0 + h + 6); g.stroke(); }
      txt(g, `T = ${nf(r.T, 2)} с · ${nf(3600 / r.T, 0)} ш/ц · агаар ${nf(r.air, 2)} NL`, 20, y0 + h + 30, { f: F(21, 700), mw: W - 40 });
      txt(g, r.faults.length ? r.faults[0] : `F = ${nf(r.F, 0)} Н (шаардлага ${P.freq} Н)`, 20, y0 + h + 66, { f: F(20, 700), c: r.faults.length ? "#fca5a5" : r.F >= P.freq ? "#86efac" : "#fca5a5", mw: W - 40 }); });
  }
  const sample = (a, t) => { if (!a.length) return 0; let lo = 0, hi = a.length - 1; if (t <= a[0][0]) return a[0][1]; if (t >= a[hi][0]) return a[hi][1]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (a[m][0] < t) lo = m; else hi = m; } const f = (t - a[lo][0]) / (a[hi][0] - a[lo][0] || 1); return lerp(a[lo][1], a[hi][1], f); };
  const cRaw = X.col("#f59e0b"), cDone = X.col("#92400e");
  function pose(t) {
    const r = res, xa = sample(r.tr.a, t) / 100 * SA, xb = sample(r.tr.b, t) / 100 * SB, xc = sample(r.tr.c, t) / 100 * SC0;
    car.position.x = -1.0 + xa * KA; rodA.scale.y = Math.max(0.05, car.position.x + 2.15);
    rodB.position.y = 1.55 - xb * KB; tool.position.y = 1.36 - xb * KB; rodC.scale.y = 0.85 + xc * KC;
    part.position.set(car.position.x, 0.78, 0.5 + xc * KC); partM.color.copy(r.tPress >= 0 && t >= r.tPress ? cDone : cRaw);
    led[0].emissiveIntensity = xa > 1 ? 1.5 : 0.05; led[1].emissiveIntensity = xb > 1 ? 1.5 : 0.05; led[2].emissiveIntensity = xc > 1 ? 1.5 : 0.05;
  }
  function setChart() {
    const r = res; X.bars(null);
    if (P.cv === "pr") { X.chartCfg({ x: "Хугацаа t, с", y: "Даралт, бар (илүүдэл)", type: "line", xr: [0, r.T], yr: [0, Math.max(8, +P.p + 0.5)], series: [{ n: "B — бүлүүрийн тал", c: "#f59e0b" }, { n: "B — савааны тал", c: "#7c3aed" }, { n: "A — бүлүүрийн тал", c: "#0ea5e9" }], lines: [{ y: +P.p, n: "тэжээл", c: "#e11d48" }] });
      X.plotSet(0, r.tr.p.map((q) => [q[0], q[1]])); X.plotSet(1, r.tr.p.map((q) => [q[0], q[2]])); X.plotSet(2, r.tr.p.map((q) => [q[0], q[3]])); return; }
    if (P.cv === "air") { X.chartCfg({ x: "Цилиндр B-ийн диаметр, мм", y: "Агаар, NL/мөчлөг · хүч, кН×1", type: "line", xr: null, yr: null, series: [{ n: "Агаарын зарцуулалт, NL/мөчлөг", c: "#2563eb" }, { n: "Дарах хүч, кН", c: "#e11d48" }], lines: [{ y: P.freq / 1000, n: "шаардлагатай хүч", c: "#f59e0b" }] });
      const keep = P.dB, a = [], b = []; for (const d of [16, 20, 25, 32, 40, 50, 63]) { P.dB = String(d); const q = simCycle(); a.push([d, q.air]); b.push([d, q.Fst / 1000]); } P.dB = keep; X.plotSet(0, a); X.plotSet(1, b); return; }
    X.chartCfg({ x: "Хугацаа t, с", y: "Шилжилт, % цохилт", type: "line", xr: [0, r.T], yr: [-5, 105], series: [{ n: "A — гулсуур", c: "#0ea5e9" }, { n: "B — пресс", c: "#f59e0b" }, { n: "C — түлхэгч", c: "#16a34a" }], lines: [] });
    X.plotSet(0, r.tr.a); X.plotSet(1, r.tr.b); X.plotSet(2, r.tr.c);
  }
  function recompute() { res = simCycle(); res.ref = airRef(); setChart(); hmiDraw(); drawGauge(+P.p); }
  function report() {
    const r = res; nCyc++; const okE = r.Ein <= r.cap, rate = 3600 / r.T;
    X.row([`№${nCyc}`, `${P.dA} / ${P.dB}`, `${P.p} бар, ${P.fA}/${P.fB} %`, +nf(r.T, 2), +nf(r.F, 0), `${nf(r.Ein, 2)} / ${nf(r.cap, 2)} Ж`, +nf(r.air, 2), r.faults.length ? r.faults[0] : "хэвийн"]);
    const sc = score([[r.F >= P.freq && !r.cut, 20, `Дарах хүч ≥ ${P.freq} Н (${nf(r.F, 0)} Н)`], [okE, 20, `A-гийн төгсгөлийн энерги ≤ дэрний багтаамж (${nf(r.Ein, 2)} / ${nf(r.cap, 2)} Ж)`], [r.vCon <= 0.5, 15, `Багаж товчинд ≤ 0.5 м/с хурдтай хүрнэ (${nf(r.vCon, 2)} м/с)`],
      [!r.faults.length, 15, "Дарааллын алдаагүй (мөргөлдөөн, дутуу байрлал)"], [rate >= 1800, 15, `Бүтээмж ≥ 1800 ш/ц (${nf(rate, 0)})`], [r.air <= r.ref * 1.25, 15, `Агаар ≤ 1.25 × оновчтой (${nf(r.air, 2)} / ${nf(r.ref, 2)} NL)`]]);
    const kwh = r.air / 1000 * (8 * 3600 / r.T) * 0.11;
    X.result(`${sc.html}Ээлжийн (8 ц) агаарын зарцуулалт ≈ ${nf(r.air / 1000 * 8 * 3600 / r.T, 0)} Нм³ → компрессорын цахилгаан ≈ ${nf(kwh, 1)} кВт·ц (${grp(kwh * 300)} ₮, 0.11 кВт·ц/Нм³, 300 ₮/кВт·ц — сургалтын утга).`);
    X.step(2); if (!r.faults.length) X.step(3);
  }
  const I = {
    title: "Пневматик автомат станц: цилиндрийн динамик, дараалал, мөчлөгийн хугацаа ба агаарын зарцуулалт",
    goal: "Хувцасны товч (snap) дарах пневматик автомат станцын тэжээх гулсуур (A), пресс (B), түлхэгч (C) цилиндрийн <b>диаметр</b>, <b>тэжээлийн даралт</b>, <b>урсгал тохируулагч</b>, <b>төгсгөлийн дэр</b> ба <b>дарааллын арга</b>-ыг (байрлалын мэдрэгч эсвэл таймер) сонгож, камерын даралт–хөдөлгөөний динамикаар шилжилт–хугацааны диаграмм, мөчлөгийн хугацаа, дарах хүч, цохилтын энерги, агаарын зарцуулалтыг тооцож хэмжинэ.",
    kit: ["Пневматик цилиндр ISO 15552 / ISO 6432 (Ø16–63 мм), соронзон бүлүүр, байрлалын мэдрэгч", "5/2 соленоид хавхлагын блок, урсгал тохируулагч (meter-out)", "Агаар бэлтгэх төхөөрөмж (шүүлтүүр, редуктор, манометр)", "Даралтын мэдрэгч (дарах хүчний баталгаа)", "Секундомер / PLC-ийн цаг, урсгал хэмжигч (NL)", "Товч, тэжээгч магазин"],
    theory: "<p><b>Хүч:</b> F = p·A₁ − p₂·A₂ − p<sub>a</sub>(A₁ − A₂) ± m·g − F<sub>үрэлт</sub>, A₁ = πD²/4, A₂ = π(D² − d²)/4. Статик дарах хүч F ≈ p<sub>илүүдэл</sub>·A₁ + m·g − F<sub>үрэлт</sub>.</p>" +
      "<p><b>Динамик:</b> камер бүрийн масс тэнцвэр (изотерм): dp/dt = [RT·(ṁ<sub>орох</sub> − ṁ<sub>гарах</sub>) ∓ p·A·v]/V, хавхлагын урсгал ṁ = C·p<sub>дээд</sub>·ρ₀·φ(p<sub>доод</sub>/p<sub>дээд</sub>), φ = 1 (r ≤ b) эсвэл √(1 − ((r − b)/(1 − b))²), b = 0.3. Meter-out тохируулагч гарах урсгалыг хааж эсрэг даралт үүсгэн хурдыг тогтворжуулна. m·dv/dt = F − F<sub>c</sub>·sgn v − c·v.</p>" +
      "<p><b>Дэр:</b> төгсгөлийн кинетик энерги E = ½·m·v² нь дэрний багтаамжаас (резин бампер ≈ 0.0003·D², тохируулдаг пневматик дэр ≈ 0.002·D² Ж, амортизатор ≈ 6 Ж — сургалтын утга) бага байх ёстой. <b>Дараалал:</b> байрлалын мэдрэгчээр (reed switch) шилжвэл цилиндр бүр бүрэн хүрсний дараа дараагийн алхам эхэлнэ; таймерээр шилжвэл хурд өөрчлөгдөхөд мөргөлдөөн, дутуу дарах эрсдэлтэй.</p>" +
      "<p><b>Агаар:</b> V<sub>чөлөөт</sub> = Σ(A·s + V₀)·p<sub>илүүдэл</sub>/p<sub>a</sub> (NL/мөчлөг); компрессорын хувийн зарцуулалт ≈ 0.11 кВт·ц/Нм³. Даралтыг 1 бараар бууруулахад зарцуулалт ~14 % буурна.</p>",
    safety: "Тохиргоо, засварын өмнө агаарыг хааж, системийн даралтыг гаргаж (LOTO, даралтгүй болгох хавхлага) манометрээр 0 бар эсэхийг шалгана; прессийн бүсэд хоёр гарын удирдлага ба гэрлэн хашаа (ISO 13851, ISO 13855) байх ёстой; урсгал тохируулагчийг бүрэн нээж эхлэхгүй — цилиндр огцом цохино; хоолой салгахын өмнө даралтыг гарга.",
    steps: ["Шаардлагатай дарах хүчинд тохирох B цилиндрийн диаметр ба даралтыг сонго", "Нэг мөчлөг ажиллуулж шилжилт–хугацааны диаграммыг ажигла", "A-гийн урсгал тохируулагч ба дэрээр төгсгөлийн энергийг багтаамжид оруул", "B-ийн хурдыг багажийн хүрэх хурд ≤ 0.5 м/с болтол тохируул", "Таймер ба байрлалын мэдрэгчээр шилжих дарааллыг харьцуул", "Мөчлөг, бүтээмж, агаарын зарцуулалт, өртгийг тооцож дүгнэ"],
    params: [
      { k: "freq", n: "Шаардлагатай дарах хүч", u: "Н", min: 300, max: 3000, step: 50, v: 1500 },
      { k: "dB", n: "B прессийн цилиндр Ø", opts: [["25", "Ø25 мм"], ["32", "Ø32 мм"], ["40", "Ø40 мм"], ["50", "Ø50 мм"], ["63", "Ø63 мм"]], v: "50" },
      { k: "dA", n: "A гулсуурын цилиндр Ø", opts: [["16", "Ø16 мм"], ["20", "Ø20 мм"], ["25", "Ø25 мм"], ["32", "Ø32 мм"]], v: "25" },
      { k: "p", n: "Тэжээлийн даралт (илүүдэл)", u: "бар", min: 3, max: 8, step: 0.5, v: 6 },
      { k: "fA", n: "A урсгал тохируулагч (meter-out)", u: "%", min: 10, max: 100, step: 5, v: 80 },
      { k: "fB", n: "B урсгал тохируулагч (meter-out)", u: "%", min: 10, max: 100, step: 5, v: 80 },
      { k: "cush", n: "A төгсгөлийн дэр", opts: [["bump", "Резин бампер"], ["adj", "Тохируулдаг пневматик дэр"], ["shock", "Гидравлик амортизатор"]], v: "bump" },
      { k: "mB", n: "Прессийн багажийн масс", u: "кг", min: 1, max: 15, step: 0.5, v: 4 },
      { k: "dw", n: "Дарж барих хугацаа", u: "с", min: 0, max: 1.5, step: 0.05, v: 0.3 },
      { k: "seq", n: "Алхам шилжих арга", opts: [["pos", "Байрлалын мэдрэгчээр"], ["tim", "Таймерээр"]], v: "pos" },
      { k: "tt", n: "Алхмын таймер (таймер горимд)", u: "с", min: 0.1, max: 1.0, step: 0.05, v: 0.3 },
      { k: "cv", n: "График", opts: [["xt", "Шилжилт–хугацаа"], ["pr", "Камерын даралт"], ["air", "Агаар ба хүч – B-ийн диаметр"]], v: "xt" },
    ],
    actions: [{ k: "cycle", n: "Нэг мөчлөг", icon: "play", pri: true }, { k: "auto", n: "Автомат 10 мөчлөг", icon: "r2" }, { k: "stop", n: "Зогсоох", icon: "stop" }, { k: "meas", n: "Мөчлөгийг бүртгэх", icon: "timer" }],
    chart: { x: "t, с", y: "%", type: "line", series: [{ n: "A" }] },
    cols: ["Мөчлөг", "Ø A / B, мм", "Даралт, тохируулагч", "T, с", "F дарах, Н", "Дэр: E / багтаамж", "Агаар, NL", "Төлөв"],
    view: { pos: [2.2, 5.6, 9.2], target: [-0.3, 1.2, 0] },
    reset() { play = null; nCyc = 0; autoN = 0; parts = 0; recompute(); pose(0); X.result(null); },
    onParam(k) { if (k === "cv") { setChart(); return; } recompute(); if (!play) pose(0); },
    onAction(k) {
      if (k === "cycle") { if (play) return; play = { t: 0 }; autoN = 0; X.step(1); return; }
      if (k === "auto") { if (play && autoN) return; play = { t: 0 }; autoN = 10; return; }
      if (k === "stop") { play = null; autoN = 0; pose(0); hmiDraw(); return; }
      if (k === "meas") { report(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!play) return; play.t += dt * 0.5; pose(play.t);
      if ((play.g = (play.g || 0) + dt) > 0.1) { play.g = 0; hmiDraw(); drawGauge((+P.p) * (play.t < res.T ? 0.95 + 0.05 * Math.cos(play.t * 9) : 1)); }
      if (play.t >= res.T + 0.15) { parts++; if (autoN > 1) { autoN--; play.t = 0; } else { const was = autoN; play = null; autoN = 0; pose(0); hmiDraw(); report(); if (was) X.note(`Автомат горим: ${parts} товч`); } }
    },
    read() { const r = res; const A1 = Math.PI * (P.dB / 1000) ** 2 / 4;
      return [["Мөчлөгийн хугацаа", nf(r.T, 2), "с"], ["Бүтээмж", nf(3600 / r.T, 0), "ш/ц"], ["Дарах хүч (динамик / статик)", `${nf(r.F, 0)} / ${nf(r.Fst, 0)}`, "Н"], ["B-ийн бүлүүрийн талбай", nf(A1 * 1e4, 2), "см²"],
        ["A-гийн оргил хурд / энерги", `${nf(r.vImp, 2)} м/с / ${nf(r.Ein, 2)} Ж`], ["Дэрний багтаамж", nf(r.cap, 2), "Ж"], ["Багаж товчинд хүрэх хурд", nf(r.vCon, 2), "м/с"], ["Агаар / мөчлөг", nf(r.air, 2), "NL"], ["Хийсэн товч", parts]]; },
    busy: () => !!play,
    snap: () => ({ t: play ? +play.t.toFixed(3) : -1, n: autoN, parts }),
    load(s) { if (!s) return; parts = clamp(s.parts | 0, 0, 1e6); autoN = clamp(s.n | 0, 0, 10); const t = fin(+s.t, -1); if (t >= 0) { if (!play) play = { t: 0 }; play.t = clamp(t, 0, res.T + 0.15); } else { play = null; pose(0); } },
    dispose() {},
  };
  return I;
};

/* ======================= embroid — CNC хатгамал: оёдлын файл (DST), рамк, XY рамкын хөдөлгөөн ======================= */
M.embroid = (X) => {
  const P = X.p, TY = 1.0, S = 0.016, FLD = 360, CPX = 1024, PXM = CPX / FLD, ZN = 0.75, NP = 0.16, BZ = 2.05, TW = 0.40, MARG = 10, MAXR = 121, NMAX = 1200;
  const HOOP = {
    r10: { w: 100, h: 100, a: 30, rnd: true, n: "Дугуй Ø120 (талбай 100×100)" },
    s15: { w: 150, h: 150, a: 25, n: "Дөрвөлжин 150×150" },
    r30: { w: 300, h: 200, a: 16, n: "Том 300×200" } };
  const FB = {
    twill: { n: "хөвөн твил", phi: 0.25, cmin: 0.95, tf: 0.6, bg: "#c9b98f", ln: "rgba(90,70,30,.2)" },
    pique: { n: "пике трикотаж", phi: 0.55, cmin: 1.0, tf: 1.0, knit: true, bg: "#1e3a8a", ln: "rgba(255,255,255,.12)" },
    towel: { n: "алчуур (терри)", phi: 0.45, cmin: 1.0, tf: 3.0, pile: true, bg: "#e9eef5", ln: "rgba(100,116,139,.25)" } };
  // зүү 1–12-ын утасны өнгө; загварын өнгөний индекс = зүүний индекс
  const TH = ["#dc2626", "#facc15", "#f8fafc", "#16a34a", "#14532d", "#b91c1c", "#2563eb", "#f97316", "#7c3aed", "#0f172a", "#ec4899", "#94a3b8"];
  const DN = { logo: "LOGO", text: "MON", leaf: "LEAF" }, HK = ["r10", "s15", "r30"];
  const hk = () => (has(HOOP, P.hoop) ? P.hoop : "s15"), fk = () => (has(FB, P.fab) ? P.fab : "twill"), dk = () => (has(DN, P.des) ? P.des : "logo");
  // рамк d мм-ийг зүү гарсан ~45 % мөчлөгт a хурдатгалаар туулна: 2√(d/a) ≤ 0.45·60/n
  const nlim = (d, a) => Math.min(NMAX, 60 * 0.45 / (2 * Math.sqrt(Math.max(0.3, d) / 1000 / a)));

  /* ---- загвар → оёдлын жагсаалт (мм, y дээш) ---- */
  const circ = (rx, ry, n) => { const a = []; for (let i = 0; i < n; i++) { const t = i / n * TAU; a.push([rx * Math.cos(t), ry * Math.sin(t)]); } return a; };
  const scl = (a, k) => a.map(([x, y]) => [x * k, y * k]);
  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  function design(z, sw) {
    const d = dk();
    if (d === "text") { const a = -0.48, b = 0.2, h = 0.25, o = (pts, close) => ({ t: "satin", c: 5, w: sw, close: !!close, pts: scl(pts, z) });
      return [o([[a, -h], [a, h], [a + 0.14, -0.05], [a + 0.28, h], [a + 0.28, -h]]), o(circ(0.115, 0.225, 36), true), o([[b, -h], [b, h]]), o([[b, 0], [b + 0.28, 0]]), o([[b + 0.28, h], [b + 0.28, -h]])]; }
    if (d === "leaf") { const up = [], dn = [];
      for (let i = 0; i <= 24; i++) { const t = i / 24, cx = -0.42 + 0.84 * t, cy = -0.18 + 0.36 * t, hw = 0.2 * Math.sin(Math.PI * t); up.push([cx - 0.394 * hw, cy + 0.919 * hw]); dn.push([cx + 0.394 * hw, cy - 0.919 * hw]); }
      return [{ t: "fill", c: 3, ang: 45, pts: scl(up.concat(dn.reverse().slice(1, -1)), z) }, { t: "satin", c: 4, w: sw * 0.6, pts: scl([[-0.52, -0.25], [-0.42, -0.18], [0, 0], [0.3, 0.13]], z) }]; }
    const R = 0.4 * z, Rr = R + sw / 2 - 1;
    return [{ t: "fill", c: 0, ang: 0, pts: circ(R, R, 64) }, { t: "satin", c: 1, w: sw, close: true, pts: circ(Rr, Rr, 80) }, { t: "satin", c: 2, w: sw * 0.8, pts: scl([[-0.2, 0.08], [0, -0.12], [0.2, 0.08]], z) }];
  }
  // татами: ang өнцгөөр мөр, s зай, L урт, мөр бүрд L/3 шилжилт; ext — мөрийн үзүүрийг сунгах (+нөхөлт / −суурь оёдлын inset)
  function fillRows(poly, ang, sp, L, ext, out) {
    const a = ang * D2R, pr = poly.map(([x, y]) => rot(x, y, -a)); let y0 = 1e9, y1 = -1e9, row = 0;
    for (const p of pr) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = y0 + sp / 2; y < y1 && row < 3000; y += sp) {
      let xa = 1e9, xb = -1e9;
      for (let i = 0; i < pr.length; i++) { const p = pr[i], q = pr[(i + 1) % pr.length]; if ((p[1] <= y) !== (q[1] <= y)) { const x = p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); xa = Math.min(xa, x); xb = Math.max(xb, x); } }
      xa -= ext; xb += ext; if (xb - xa < 0.8) continue;
      const off = (row % 3) / 3 * L, seg = [xa]; for (let x = Math.ceil((xa + 0.5 - off) / L) * L + off; x < xb - 0.5; x += L) seg.push(x); seg.push(xb);
      if (row % 2) seg.reverse(); row++; for (const x of seg) out.push(rot(x, y, a));
    }
  }
  function resample(pts, close, st) {
    const Q = close ? pts.concat([pts[0]]) : pts, out = []; let carry = 0;
    for (let i = 0; i < Q.length - 1; i++) { const x0 = Q[i][0], y0 = Q[i][1], dx = Q[i + 1][0] - x0, dy = Q[i + 1][1] - y0, L = Math.hypot(dx, dy); if (L < 1e-6) continue;
      let s = carry; for (; s < L; s += st) out.push([x0 + dx * s / L, y0 + dy * s / L, dx / L, dy / L]); carry = s - L; }
    if (!close && Q.length > 1) { const a = Q[Q.length - 2], b = Q[Q.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out.push([b[0], b[1], (b[0] - a[0]) / L, (b[1] - a[1]) / L]); }
    return out;
  }
  const satin = (pts, close, w, sp, out) => resample(pts, close, sp).forEach(([x, y, tx, ty], i) => { const s = (i % 2 ? 0.5 : -0.5) * w; out.push([x - ty * s, y + tx * s]); });
  function offRun(pts, close, d, L, out, rev) { const a = resample(pts, close, L).map(([x, y, tx, ty]) => [x - ty * d, y + tx * d]); if (rev) a.reverse(); for (const p of a) out.push(p); }
  let D = null;
  function build() {
    const z = +P.size, sw = +P.sw, sp = +P.dens, L = +P.slen, pc = +P.pc, und = !!P.und, H = HOOP[hk()], fb = FB[fk()], ns = +P.spm, objs = design(z, sw);
    const xs = [], ys = [], cs = [], fs = [], spd = [], lim = [], lens = []; // fs: 0 оёдол · 1 обрез+үсрэлт · 2 өнгө солих · 3 үсрэлт
    let jumpR = 0, trims = 0, cc = 0, sRec = 0, longS = 0, len = 0, tSew = 0, nSt = 0, c0 = -1, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, hasFill = false, maxSat = 0;
    for (const o of objs) {
      const R = [];
      if (o.t === "fill") { hasFill = true; if (und) { const u = []; fillRows(o.pts, o.ang + 90, 2.2, 3.5, -1.0, u); if (u.length) R.push(u); } const t = []; fillRows(o.pts, o.ang, sp, L, pc, t); R.push(t); }
      else { maxSat = Math.max(maxSat, o.w + 2 * pc); const cr = und && o.w < 3 && !o.close;
        if (und) { const u = []; if (o.w >= 3) { offRun(o.pts, o.close, o.w / 2 - 0.6, 2.5, u, false); offRun(o.pts, o.close, -(o.w / 2 - 0.6), 2.5, u, true); } else offRun(o.pts, o.close, 0, 2.5, u, false); R.push(u); }
        const t = []; satin(cr ? o.pts.slice().reverse() : o.pts, o.close, o.w + 2 * pc, sp, t); R.push(t); }
      R.forEach((run, ri) => run.forEach(([x, y], i) => {
        const n = xs.length; let f = 0, v = 0, lm = 0;
        if (n) { const d = Math.hypot(x - xs[n - 1], y - ys[n - 1]);
          if (i === 0 && o.c !== c0) { f = 2; cc++; trims++; } else if (i === 0 && ri === 0 && d > 2) { f = 1; trims++; } else if (i === 0 && d > 2) f = 3;
          if (f) jumpR += Math.max(1, Math.ceil(d * 10 / MAXR));
          else { const r = Math.max(1, Math.ceil(Math.max(Math.abs(x - xs[n - 1]), Math.abs(y - ys[n - 1])) * 10 / MAXR)); sRec += r; if (r > 1) longS++; len += d; lm = nlim(d, H.a); v = Math.min(ns, lm); tSew += 60 / v; nSt++; lens.push(d); } }
        if (!n || f) sRec++;
        xs.push(x); ys.push(y); cs.push(o.c); fs.push(f); spd.push(v); lim.push(lm); c0 = o.c;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }));
    }
    const N = xs.length, recs = sRec + jumpR + 3 * trims + cc + 1, ex = Math.max(Math.abs(x0), Math.abs(x1)) + MARG, ey = Math.max(Math.abs(y0), Math.abs(y1)) + MARG;
    const fits = (k) => ex <= HOOP[k].w / 2 && ey <= HOOP[k].h / 2, covT = TW / sp, flag = Math.max(x1 - x0, y1 - y0) / Math.min(H.w, H.h) < 0.4;
    const delta = fb.phi * covT * (und ? 0.6 : 1) * (P.stab === "cut" ? 0.7 : fb.knit ? 1.4 : 1) * (flag ? 1.25 : 1), nAvg = nSt ? nSt * 60 / tSew : 0;
    const lam = nSt / 1000 * 0.05 * (nAvg / 800) ** 2 * (covT > 1.3 ? 3 : 1) * (hasFill && L < 2.5 ? 1.5 : 1) * (fb.pile && !P.top ? 1.4 : 1);
    lens.sort((a, b) => a - b);
    D = { xs, ys, cs, fs, spd, lim, N, nSt, recs, bytes: 512 + 3 * recs, jumpR, trims, cc, longS, len, tSew, tTrim: trims * 2.5, tCC: cc * 4, tJump: jumpR * 0.06, bb: [x0, x1, y0, y1], bw: x1 - x0, bh: y1 - y0,
      fit: fits(hk()), small: HK.find(fits) || "", covT, cov: covT + (und ? 0.08 : 0), delta, flag, nAvg, lam, hasFill, maxSat, med: lens.length ? lens[lens.length >> 1] : 0,
      top: (len + nSt * 2 * fb.tf * 0.67) / 1000, bob: (len * 0.4 + nSt * 2 * fb.tf * 0.33) / 1000, cols: [...new Set(cs)] };
  }
  const tBase = () => D.tSew + D.tTrim + D.tCC + D.tJump;
  // Tajima DST бичлэг: тэнцвэртэй гуравтын ±1, ±3, ±9, ±27, ±81 битүүд (0.1 мм); k: 0 оёдол, 1 үсрэлт, 2 өнгө солих
  function dstRec(dx, dy, k) {
    if (k === 2) return [0, 0, 0xC3];
    let b0 = 0, b1 = 0, b2 = 3, x = dx, y = dy; if (k === 1) b2 |= 0x80;
    if (x > 40) { b2 |= 4; x -= 81; } if (x < -40) { b2 |= 8; x += 81; } if (x > 13) { b1 |= 4; x -= 27; } if (x < -13) { b1 |= 8; x += 27; }
    if (x > 4) { b0 |= 4; x -= 9; } if (x < -4) { b0 |= 8; x += 9; } if (x > 1) { b1 |= 1; x -= 3; } if (x < -1) { b1 |= 2; x += 3; } if (x > 0) b0 |= 1; if (x < 0) b0 |= 2;
    if (y > 40) { b2 |= 0x20; y -= 81; } if (y < -40) { b2 |= 0x10; y += 81; } if (y > 13) { b1 |= 0x20; y -= 27; } if (y < -13) { b1 |= 0x10; y += 27; }
    if (y > 4) { b0 |= 0x20; y -= 9; } if (y < -4) { b0 |= 0x10; y += 9; } if (y > 1) { b1 |= 0x80; y -= 3; } if (y < -1) { b1 |= 0x40; y += 3; } if (y > 0) b0 |= 0x80; if (y < 0) b0 |= 0x40;
    return [b0, b1, b2];
  }
  function firstRecs(m) {
    const out = []; let px = 0, py = 0;
    for (let i = 0; i < D.N && out.length < m; i++) {
      const tx = Math.round(D.xs[i] * 10), ty = Math.round(D.ys[i] * 10), j = !i || D.fs[i] > 0; let dx = tx - px, dy = ty - py;
      if (D.fs[i] === 2) out.push({ dx: 0, dy: 0, k: 2 });
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / MAXR));
      for (let s = 0; s < n && out.length < m; s++) { const ex = Math.round(dx / (n - s)), ey = Math.round(dy / (n - s)); out.push({ dx: ex, dy: ey, k: j ? 1 : 0 }); dx -= ex; dy -= ey; }
      if (j && out.length < m) out.push({ dx: 0, dy: 0, k: 0 }); px = tx; py = ty;
    }
    return out;
  }

  /* ---- 3D ---- */
  const steel = X.mat("#cbd5e1", { m: 0.8, r: 0.3 }), shell = X.mat("#e8eef5", { r: 0.45 });
  X.add(X.rbox(10.0, TY - 0.04, 6.6, 0.06, "#94a3b8", { r: 0.6 }), 0, 0, 0); X.add(X.box(9.8, 0.04, 6.4, "#475569"), 0, TY - 0.04, 0);
  X.add(X.rbox(8.4, 2.9, 1.0, 0.1, shell), 0, TY, -2.75); X.add(X.rbox(2.3, 0.8, 3.1, 0.12, shell), 0, TY + 1.7, -1.0);
  X.add(X.box(2.5, 0.05, 0.5, "#64748b"), 0, TY + 2.5, -1.0); X.add(X.box(2.3, 0.04, 0.06, steel), 0, TY + 2.52, 0.6);
  for (const sx of [-4.75, 4.75]) X.add(X.box(0.16, 0.06, 5.6, "#64748b", { m: 0.4 }), sx, TY, 0.4);
  const caseG = at(X.g, new T.Group()); at(caseG, X.rbox(12 * NP + 0.2, 0.75, 0.3, 0.04, "#f1f5f9"), 0, TY + 0.95, 0.5);
  const barG = new T.CylinderGeometry(0.022, 0.022, 0.5, 8); barG.translate(0, -0.25, 0); const barIM = imesh(X, barG, steel, 12, caseG);
  const ndl = at(caseG, X.cyl(0.008, 0.008, 0.2, steel)), foot = at(caseG, new T.Mesh(new T.TorusGeometry(0.05, 0.012, 6, 16), steel), 0, 0, ZN, Math.PI / 2, 0, 0);
  const coneG = new T.CylinderGeometry(0.035, 0.08, 0.32, 12); coneG.translate(0, 0.16, 0); const coneIM = imesh(X, coneG, own(X, "#ffffff", { r: 0.7 }), 12);
  for (let j = 0; j < 12; j++) { put(coneIM, j, (j - 5.5) * 0.19, TY + 2.55, -1.0); coneIM.setColorAt(j, X.col(TH[j])); } coneIM.instanceMatrix.needsUpdate = true; if (coneIM.instanceColor) coneIM.instanceColor.needsUpdate = true;
  const thP = pline(X, 48, "#94a3b8", { seg: true, op: 0.7 });
  const hoopG = at(X.g, new T.Group(), 0, 0, ZN), beam = at(X.g, X.box(9.4, 0.1, 0.22, "#475569", { m: 0.4 }), 0, TY + 0.02, ZN + BZ);
  const cvs = document.createElement("canvas"); cvs.width = cvs.height = CPX; const cx = cvs.getContext("2d"), tex = new T.CanvasTexture(cvs); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
  const bgc = document.createElement("canvas"); bgc.width = bgc.height = CPX; const bg = bgc.getContext("2d");
  const fab = at(hoopG, new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: tex, roughness: 0.9 })), 0, TY + 0.012, 0, -Math.PI / 2, 0, 0);
  const hoops = {}, frM = X.mat("#d6c7a1", { r: 0.6 });
  for (const k of HK) {
    const h = HOOP[k], g = at(hoopG, new T.Group()), w = (h.w + 16) * S, d = (h.h + 16) * S, th = 0.13; let hz;
    if (h.rnd) { at(g, new T.Mesh(new T.TorusGeometry(60 * S + 0.04, 0.05, 8, 48), frM), 0, TY + 0.05, 0, Math.PI / 2, 0, 0); hz = 60 * S + 0.09; }
    else { at(g, X.box(w + 2 * th, 0.1, th, frM), 0, TY, -d / 2 - th / 2); at(g, X.box(w + 2 * th, 0.1, th, frM), 0, TY, d / 2 + th / 2); at(g, X.box(th, 0.1, d, frM), -w / 2 - th / 2, TY, 0); at(g, X.box(th, 0.1, d, frM), w / 2 + th / 2, TY, 0); hz = d / 2 + th; }
    for (const sx of [-1, 1]) at(g, X.box(0.12, 0.06, BZ - hz, "#94a3b8", { m: 0.5 }), sx * Math.min(w / 2, 0.8), TY + 0.03, (hz + BZ) / 2);
    hoops[k] = g;
  }
  const fieldP = pline(X, 5, "#64748b", { parent: hoopG }), traceP = pline(X, 5, "#22c55e", { parent: hoopG });
  const hmi = panel(X, 2.4, 1.5, 1.0, { px: 768 }); X.add(hmi.g, 6.4, 0, 1.0, -0.55);
  const lp = lamp(X); X.add(lp.g, 3.6, TY + 2.9, -2.75);
  X.label("Зүүний хайрцаг (12 зүү)", [1.3, TY + 1.5, 0.7]); X.label("Утасны 12 ороомог", [0, TY + 3.05, -1.0]); X.label("Рамк + XY пантограф", [-3.4, TY + 0.15, ZN + BZ]);
  const ovF = X.overlay({ title: "DST файл — толгой ба эхний бичлэгүүд", w: 300, h: 250, hidden: true }), ovR = X.overlay({ title: "Татах нөхөлт: сатин баганын огтлол", w: 300, h: 220, hidden: true });

  let seed = 1, nRun = 0, job = null, drawn = 0, last = null, needle = 0, dirty = false, ph = 0;
  const gt = gate(12), px = (x) => (x + FLD / 2) * PXM, py = (y) => (FLD / 2 - y) * PXM;
  function paintBg() {
    const fb = FB[fk()], r = rng(mix(seed, 77)); bg.fillStyle = fb.bg; bg.fillRect(0, 0, CPX, CPX); bg.strokeStyle = bg.fillStyle = fb.ln; bg.lineWidth = 1;
    if (fk() === "twill") { bg.beginPath(); for (let k = -CPX; k < CPX; k += 6) { bg.moveTo(k, 0); bg.lineTo(k + CPX, CPX); } bg.stroke(); }
    else if (fk() === "pique") { for (let y = 0; y < CPX; y += 6) for (let x = (y / 6 % 2) * 3; x < CPX; x += 6) bg.fillRect(x, y, 2, 2); }
    else for (let k = 0; k < 2600; k++) { bg.beginPath(); bg.arc(r() * CPX, r() * CPX, 1.5 + r() * 2, 0, TAU); bg.stroke(); }
  }
  function drawRange(a, b, al) {
    cx.globalAlpha = al; cx.lineCap = "round"; cx.lineWidth = Math.max(1, TW * PXM); let cur = -1;
    for (let i = Math.max(1, a); i <= b; i++) {
      if (D.fs[i]) continue; const c = D.cs[i];
      if (c !== cur) { if (cur >= 0) cx.stroke(); cur = c; cx.strokeStyle = TH[c]; cx.beginPath(); }
      cx.moveTo(px(D.xs[i - 1]), py(D.ys[i - 1])); cx.lineTo(px(D.xs[i]), py(D.ys[i]));
    }
    if (cur >= 0) cx.stroke(); cx.globalAlpha = 1;
  }
  function redraw() { cx.globalAlpha = 1; cx.drawImage(bgc, 0, 0); if (drawn) drawRange(1, drawn, 1); else if (!job) drawRange(1, D.N - 1, 0.3); tex.needsUpdate = true; }
  function setHoopVis() {
    const k = hk(), h = HOOP[k], fw = h.w + 40, fh = h.h + 40; for (const q of HK) hoops[q].visible = q === k;
    fab.scale.set(fw * S, fh * S, 1); tex.repeat.set(fw / FLD, fh / FLD); tex.offset.set((1 - fw / FLD) / 2, (1 - fh / FLD) / 2);
    [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].forEach(([a, b], i) => fieldP.p(i, a * h.w / 2 * S, TY + 0.016, -b * h.h / 2 * S)); fieldP.n(5);
  }
  function setHoop(x, y) { hoopG.position.set(-x * S, 0, ZN + y * S); beam.position.z = hoopG.position.z + BZ; }
  function thr() {
    const c0 = caseG.position.x;
    for (let j = 0; j < 12; j++) { const a = (j - 5.5) * 0.19, b = c0 + (j - 5.5) * NP, o = j * 4;
      thP.p(o, a, TY + 2.87, -1.0); thP.p(o + 1, a * 0.95, TY + 2.56, 0.6); thP.p(o + 2, a * 0.95, TY + 2.56, 0.6); thP.p(o + 3, b, TY + 1.72, 0.62); }
    thP.n(48);
  }
  function poseNeedles(s) {
    for (let j = 0; j < 12; j++) put(barIM, j, (j - 5.5) * NP, TY + 1.0 - (j === needle ? 0.3 * s : 0), ZN); barIM.instanceMatrix.needsUpdate = true;
    ndl.position.set((needle - 5.5) * NP, TY + 0.3 - 0.3 * s, ZN); foot.position.set((needle - 5.5) * NP, TY + 0.06 + 0.04 * (1 - s), ZN);
  }
  function hmiDraw() {
    const d = D, H = HOOP[hk()], pr = job && job.kind === "run" ? job.i / Math.max(1, d.N - 1) : drawn ? 1 : 0, e = d.bb.map((v) => Math.round(Math.abs(v) * 10));
    hmi.scr.set((g, W, Hh) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, Hh); txt(g, `DST · LA:${DN[dk()]}  ST:${d.N}  CO:${d.cc}`, 20, 30, { f: F(24, 800), c: "#38bdf8", mw: W - 40 });
      [[`+X ${e[1]}  −X ${e[0]}  +Y ${e[3]}  −Y ${e[2]} (0.1 мм)`, "#e2e8f0"], [`Файл: 512 + 3×${grp(d.recs)} = ${grp(d.bytes)} байт`, "#e2e8f0"],
        [`Рамк ${H.n}: ${d.fit ? "багтана" : "ХЭТЭРНЭ"}`, d.fit ? "#86efac" : "#fca5a5"], [`Хурд ${P.spm} → дундаж ${nf(d.nAvg, 0)} эрг/мин`, "#e2e8f0"],
        [`Хугацаа ≈ ${nf(tBase() / 60, 1)} мин · утас ${nf(d.top, 1)} + ${nf(d.bob, 1)} м`, "#e2e8f0"]].forEach(([s, c], i) => txt(g, s, 20, 74 + i * 42, { f: F(20, 700), c, mw: W - 40 }));
      g.fillStyle = "#1e293b"; g.fillRect(20, Hh - 36, W - 40, 16); g.fillStyle = "#22c55e"; g.fillRect(20, Hh - 36, (W - 40) * clamp(pr, 0, 1), 16);
    });
  }
  function setChart() {
    X.bars(null); const d = D;
    if (P.cv === "time") { const b = (last ? last.brk : d.lam) * 40;
      X.chartCfg({ x: "Хугацааны бүрэлдэхүүн", y: "мин", type: "line", xr: null, yr: null, series: [], lines: [] });
      X.bars([["Оёх", +nf(d.tSew / 60, 2), "#2563eb"], ["Обрез", +nf(d.tTrim / 60, 2), "#f59e0b"], ["Өнгө солих", +nf(d.tCC / 60, 2), "#7c3aed"], ["Үсрэлт", +nf(d.tJump / 60, 2), "#94a3b8"], ["Тасралт", +nf(b / 60, 2), "#ef4444"]]); return; }
    if (P.cv === "lim") {
      X.chartCfg({ x: "Оёдлын урт d, мм", y: "n_max, эрг/мин", type: "line", xr: [0.5, 12], yr: [0, 1300], series: HK.map((k, i) => ({ n: `${HOOP[k].n}, a = ${HOOP[k].a} м/с²`, c: ["#16a34a", "#2563eb", "#e11d48"][i] })), lines: [{ y: +P.spm, n: "тохируулсан", c: "#7c3aed" }, { x: d.med, n: "медиан d", c: "#f59e0b" }] });
      HK.forEach((k, i) => { const a = []; for (let x = 0.5; x <= 12.01; x += 0.25) a.push([x, nlim(x, HOOP[k].a)]); X.plotSet(i, a); }); return; }
    X.chartCfg({ x: "Оёдлын дугаар", y: "n, эрг/мин", type: "line", xr: null, yr: [0, 1300], series: [{ n: "Бодит хурд (блокийн дундаж)", c: "#2563eb" }, { n: "Хязгаар n_max(d) (блокийн доод)", c: "#e11d48" }], lines: [{ y: +P.spm, n: "тохируулсан", c: "#7c3aed" }] });
    const B = Math.max(1, Math.ceil(d.N / 250)), a = [], b = [];
    for (let i = 0; i < d.N; i += B) { let s = 0, n = 0, mn = NMAX; for (let k = i; k < Math.min(d.N, i + B); k++) { if (!d.spd[k]) continue; s += d.spd[k]; n++; mn = Math.min(mn, d.lim[k]); } if (n) { a.push([i, s / n]); b.push([i, mn]); } }
    X.plotSet(0, a); X.plotSet(1, b);
  }
  function drawOvF() {
    const g = ovF.ctx, W = ovF.W, H = ovF.H, d = D, e = d.bb.map((v) => Math.round(Math.abs(v) * 10)), mono = "600 12px ui-monospace, Consolas, monospace", KN = ["оёд", "үср", "өнгө"];
    g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
    txt(g, `LA:${DN[dk()]}  ST:${d.N}  CO:${d.cc}`, 10, 14, { f: F(13, 800), c: "#38bdf8", mw: W - 20 }); txt(g, `+X:${e[1]} -X:${e[0]} +Y:${e[3]} -Y:${e[2]}`, 10, 32, { f: F(12, 600), c: "#cbd5e1", mw: W - 20 });
    txt(g, " №    dx    dy  төрөл  байт (hex)", 10, 52, { f: mono, c: "#94a3b8" });
    firstRecs(9).forEach((r, i) => { const b = dstRec(r.dx, r.dy, r.k).map((v) => v.toString(16).toUpperCase().padStart(2, "0")).join(" ");
      txt(g, `${String(i + 1).padStart(2)} ${String(r.dx).padStart(5)} ${String(r.dy).padStart(5)}  ${KN[r.k].padEnd(5)} ${b}`, 10, 70 + i * 17, { f: mono, c: r.k ? "#fcd34d" : "#e2e8f0" }); });
    txt(g, `Файл = 512 + 3·${grp(d.recs)} = ${grp(d.bytes)} байт`, 10, H - 14, { f: F(12, 700), c: "#86efac", mw: W - 20 });
  }
  function drawOvR() {
    const g = ovR.ctx, W = ovR.W, H = ovR.H, d = D, pc = +P.pc, w = dk() === "leaf" ? P.sw * 0.6 : +P.sw, reg = pc - d.delta, wa = w + 2 * reg, k = Math.min(16, (W - 60) / Math.max(w + 2 * pc, wa, 1)), x0 = W / 2, y = 64;
    g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); g.fillStyle = FB[fk()].bg; g.fillRect(10, y + 22, W - 20, 14);
    g.fillStyle = TH[dk() === "leaf" ? 4 : dk() === "text" ? 5 : 1]; rr(g, x0 - wa * k / 2, y, wa * k, 22, 8); g.fill();
    g.setLineDash([5, 4]); g.strokeStyle = "#38bdf8"; g.lineWidth = 2; g.strokeRect(x0 - w * k / 2, y - 10, w * k, 42); g.setLineDash([]);
    const ok = reg >= -0.15 && reg <= 0.25;
    [[`Зураг w = ${nf(w, 2)} мм · оёсон w + 2pc = ${nf(w + 2 * pc, 2)} мм`, "#e2e8f0"], [`δ = φ·c·k_суурь·k_тогтв = ${nf(d.delta, 2)} мм/тал`, "#cbd5e1"],
      [`Татагдсаны дараа ${nf(wa, 2)} мм (pc − δ = ${nf(reg, 2)})`, "#e2e8f0"], [ok ? "Зөв: хүрээ, дүүргэлт давхцана" : reg < 0 ? "Нарийссан — дүүргэлтээс салж цоорхой гарна" : "Хэт өргөн — хүрээнээс халина", ok ? "#86efac" : "#fca5a5"]]
      .forEach(([s, c], i) => txt(g, s, 12, 122 + i * 22, { f: F(13, 700), c, mw: W - 24 }));
  }
  function report() {
    const d = D, fb = FB[fk()], cmin = fb.pile && !P.top ? 1.35 : fb.cmin, reg = P.pc - d.delta, stOk = (!fb.knit || P.stab === "cut") && (!fb.pile || !!P.top);
    const r = last || { brk: d.lam, eff: d.tSew / (tBase() + d.lam * 40), pred: true };
    const sc = score([
      [d.fit && hk() === d.small, 15, `Рамк: загвар + 10 мм багтана, хамгийн жижиг тохирох нь (${HOOP[hk()].n}${d.small && hk() !== d.small ? ` → ${HOOP[d.small].n}` : ""})`],
      [d.cov >= cmin && d.covT <= 1.3, 20, `Хамралт c = w<sub>t</sub>/s ∈ [${nf(cmin, 2)}; 1.3] (${nf(d.cov, 2)})`],
      [reg >= -0.15 && reg <= 0.25, 20, `Татах нөхөлт pc − δ ∈ [−0.15; 0.25] мм (${nf(reg, 2)})`],
      [d.maxSat <= 7.5 && (!d.hasFill || (P.slen >= 2.5 && P.slen <= 5)), 15, `Сатин ≤ 7.5 мм (${nf(d.maxSat, 1)}), татамийн алхам 2.5–5 мм`],
      [stOk, 15, "Тогтворжуулагч ба бүрхүүл даавуунд тохирсон"],
      [r.eff >= 0.7 && r.brk <= 1, 15, `Машины ашиглалт ≥ 70 % (${nf(r.eff * 100, 0)} %), тасралт ≤ 1 (${r.pred ? `хүлээгдэх ${nf(r.brk, 2)}` : r.brk})`]]);
    const tip = [];
    if (!d.fit) tip.push("Рамкын хязгаар хэтэрнэ — машин «Frame limit» алдаа өгнө.");
    if (d.flag) tip.push("Рамк загвараасаа хэт том — даавуу дэрвэж (flagging) татагдалт өснө.");
    if (d.longS) tip.push(`${d.longS} оёдол 12.1 мм-ээс урт тул DST-д хуваагдана; урт сатин дэгээдэгдэнэ — split satin эсвэл татами хэрэглэ.`);
    if (fb.knit && P.stab !== "cut") tip.push("Трикотажид урж авдаг тогтворжуулагч хангалтгүй — угаасны дараа үрчийнэ; хайчилдаг (cut-away) хэрэглэ.");
    if (fb.pile && !P.top) tip.push("Алчуурын хөвөн оёдлын завсраар цухуйна — усанд уусдаг бүрхүүл (topping) тавь.");
    if (d.covT > 1.3) tip.push("Хэт нягт: хатгамал «хуяг» шиг хатуурч, зүү хазайж утас тасарна.");
    X.result(`${sc.html}${r.pred ? "<p>Урьдчилсан үнэлгээ — «Хатгах»-аар баталгаажуул.</p>" : ""}${tip.length ? `<p>${tip.join(" ")}</p>` : ""}`);
    return sc.s;
  }
  function rowOf(name, extra) { const d = D; X.row([name, `${DN[dk()]} / ${FB[fk()].n}`, d.nSt, `${d.cols.length} / ${d.trims}`, d.bytes, +nf(d.cov, 2), +nf(P.pc - d.delta, 2), extra ?? +nf(tBase() / 60, 2)]); }
  function finish() {
    const j = job; job = null; drawn = D.N - 1; redraw(); needle = D.cs[D.N - 1]; poseNeedles(0);
    const brk = j.br.length, tot = tBase() + brk * 40; last = { brk, tot, eff: D.tSew / tot };
    rowOf(`Хатгалт №${nRun}`, +nf(tot / 60, 2)); lp.set(-1); hmiDraw(); setChart(); report(); X.step(4); X.step(5);
  }
  function fresh() { job = null; drawn = 0; last = null; build(); redraw(); setHoop(0, 0); poseNeedles(0); hmiDraw(); setChart(); }
  const I = {
    title: "CNC хатгамлын машин: оёдлын файл (DST), рамк, XY рамкын хөдөлгөөн",
    goal: "Лого, бичвэр, навчны хатгамлыг 12 зүүтэй CNC машинд бэлтгэхдээ татами ба сатины нягт, оёдлын урт, суурь оёдол, татах нөхөлтийг даавуу ба тогтворжуулагчид тохируулж, Tajima DST файлын бичлэг ба хэмжээг тооцоолж, рамкын хязгаарыг шалгаж, XY рамкын хурдатгалаас хамаарах хурдны хязгаар, ажлын хугацаа, утасны зарцуулалтыг хэмжинэ.",
    kit: ["12 зүүтэй нэг толгойт CNC хатгамлын машин (≤ 1200 эрг/мин, XY пантограф)", "Рамк: дугуй Ø120, дөрвөлжин 150×150, том 300×200", "Тогтворжуулагч: урж авдаг ба хайчилдаг; усанд уусдаг бүрхүүл", "40 wt полиэстер хатгамлын утас (≈ Tex 27), 60 wt шпулийн утас", "Хатгамлын зүү 75/11 (трикотажид бөмбөрцөг үзүүртэй)", "Дижитайзинг программ, DST файл"],
    theory: "<p><b>Оёдлын файл.</b> CNC хатгамлын машин (304 зигзаг цоожин оёдол, ISO 4915) зөвхөн рамкын XY шилжилтийн дарааллыг гүйцэтгэнэ. Tajima DST: 512 байтын толгой (LA, ST, CO, ±X, ±Y — 0.1 мм) + бичлэг бүр 3 байт; dx, dy-г тэнцвэртэй гуравтын ±1, ±3, ±9, ±27, ±81 битээр кодлох тул нэг бичлэг ≤ ±121 (12.1 мм). Урт шилжилтийг хэд хэдэн үсрэлт (jump) болгож хуваана, обрез ≈ 3 хоосон үсрэлт, өнгө солих — тусгай бичлэг. Файл = 512 + 3·N<sub>бичлэг</sub> байт.</p>" +
      "<p><b>Дүүргэлт ба сатин.</b> Татами: мөр хоорондын зай s, оёдлын урт L, мөр бүрд L/3 шилжсэн тоосгон байрлал. Сатин: баганыг хөндлөн зигзагаар бүрхэнэ, оёдлын урт ≈ баганын өргөн; 7–8 мм-ээс өргөн бол дэгээдэгдэнэ. Хамралт c = w<sub>t</sub>/s (40 wt утас ≈ 0.40 мм) — нэхмэлд ≥ 0.95, трикотажид ≥ 1.0, бүрхүүлгүй алчуурт ≥ 1.35; 1.3-аас нягт бол хатуурч утас тасарна. Суурь оёдол (underlay) даавууг тогтворжуулж хамралтыг нэмнэ.</p>" +
      "<p><b>Татах нөхөлт.</b> Оёдол даавууг утасны чиглэлд татаж багана нарийсна: δ ≈ φ<sub>даавуу</sub>·c·k<sub>суурь</sub>·k<sub>тогтв</sub> (мм/тал); зурагт тал бүрт pc нэмж нөхнө: бодит өргөн = w + 2(pc − δ). Рамк загвараасаа хэт том бол даавуу дэрвэж (flagging) δ өснө.</p>" +
      "<p><b>XY рамкын хурд.</b> Зүү даавуунаас гарсан ~160° (≈ 45 % мөчлөг)-д рамк d зайг a хурдатгалаар туулна: t = 2√(d/a) ≤ 0.45·60/n ⇒ n<sub>max</sub>(d) = 13.5/√(d/a) эрг/мин (d — м). Том рамкын инерц a-г бууруулна. Хугацаа = Σ 60/n<sub>i</sub> + обрез·2.5 с + өнгө солих·4 с + тасралт·40 с. (коэффициентүүд — сургалтын утга)</p>",
    safety: "Пантограф ба зүүний хайрцаг гэнэт хөдөлнө — ажиллаж байхад рамк, зүүний доор гар бүү хий; утас сүвлэх, зүү солихдоо машиныг зогсоох товчоор зогсоо; рамк суулгахдаа хуруугаа хавчуулахаас болгоомжил; урт үс, сул хувцсыг хамгаал.",
    steps: ["Загвар, даавуу, рамкаа сонго", "Нягт, оёдлын урт, сатины өргөн, суурь оёдол, татах нөхөлтийг тохируул", "DST файл үүсгэж бичлэг ба хэмжээг шалга", "Рамкын хязгаарыг trace-ээр шалга", "Хатгаж хурд, хугацаа, тасралтыг ажигла", "Чанарыг үнэлж дүгнэ"],
    params: [
      { k: "des", n: "Загвар", opts: [["logo", "Лого: татами дугуй + сатин хүрээ (3 өнгө)"], ["text", "Бичвэр «МОН»: сатин багана"], ["leaf", "Навч: 45° татами + сатин судал"]], v: "logo" },
      { k: "size", n: "Загварын өргөн", u: "мм", min: 40, max: 200, step: 5, v: 90 },
      { k: "hoop", n: "Рамк", opts: HK.map((k) => [k, HOOP[k].n]), v: "s15" },
      { k: "fab", n: "Даавуу", opts: [["twill", "Хөвөн твил (нэхмэл)"], ["pique", "Пике трикотаж (поло)"], ["towel", "Алчуур (терри)"]], v: "twill" },
      { k: "stab", n: "Тогтворжуулагч (доор)", opts: [["tear", "Урж авдаг (tear-away)"], ["cut", "Хайчилдаг (cut-away)"]], v: "tear" },
      { k: "top", n: "Усанд уусдаг бүрхүүл (topping)", bool: true, v: false },
      { k: "dens", n: "Нягт — мөр / зигзагийн зай s", u: "мм", min: 0.25, max: 0.7, step: 0.01, v: 0.5 },
      { k: "slen", n: "Татамийн оёдлын урт L", u: "мм", min: 1.5, max: 7, step: 0.1, v: 4 },
      { k: "sw", n: "Сатин баганын өргөн", u: "мм", min: 1.5, max: 14, step: 0.5, v: 5 },
      { k: "und", n: "Суурь оёдол (underlay)", bool: true, v: true },
      { k: "pc", n: "Татах нөхөлт (тал бүрт)", u: "мм", min: 0, max: 0.8, step: 0.05, v: 0 },
      { k: "spm", n: "Машины хурд", u: "эрг/мин", min: 400, max: 1200, step: 50, v: 1000 },
      { k: "cv", n: "График", opts: [["speed", "Оёдол бүрийн хурд"], ["lim", "Хурдны хязгаар n_max(d)"], ["time", "Хугацааны бүрэлдэхүүн"]], v: "speed" },
    ],
    actions: [{ k: "run", n: "Хатгах", icon: "play", pri: true }, { k: "gen", n: "DST файл үүсгэх", icon: "dl" }, { k: "trace", n: "Рамкын хязгаар (trace)", icon: "search" }, { k: "stop", n: "Зогсоох", icon: "stop" }, { k: "qc", n: "Чанарыг үнэлэх", icon: "check" }],
    chart: { x: "Оёдлын дугаар", y: "эрг/мин", type: "line", series: [{ n: "Хурд" }] },
    cols: ["Ажил", "Загвар / даавуу", "Оёдол, ш", "Өнгө / обрез", "DST, байт", "Хамралт c", "pc − δ, мм", "Хугацаа, мин"],
    view: { pos: [3.0, 5.4, 8.2], target: [0, 1.2, 0.4] },
    reset() { seed = newSeed(); nRun = 0; needle = 0; caseG.position.x = -(needle - 5.5) * NP; thr(); paintBg(); setHoopVis(); fresh(); lp.set(-1); ovF.show(false); ovR.show(false); X.result(null); },
    onParam(k) {
      if (k === "cv") { setChart(); return; }
      if (k === "fab") paintBg(); if (k === "hoop") setHoopVis(); fresh(); traceP.n(0); X.step(1);
    },
    onAction(k) {
      if (k === "gen") { drawOvF(); ovF.show(true); rowOf("DST файл"); X.step(2); return; }
      if (k === "qc") { drawOvR(); ovR.show(true); report(); X.step(5); return; }
      if (k === "stop") { if (!job) return; const r = job.kind === "run"; job = null; lp.set(1); poseNeedles(0); if (r) X.note(`Зогсоолоо: ${grp(drawn)} / ${grp(D.N)} оёдол хийгдсэн.`); hmiDraw(); return; }
      if (job) return;
      if (k === "trace") {
        const [x0, x1, y0, y1] = D.bb, Q = [[0, 0], [x0 - MARG, y0 - MARG], [x1 + MARG, y0 - MARG], [x1 + MARG, y1 + MARG], [x0 - MARG, y1 + MARG], [x0 - MARG, y0 - MARG], [0, 0]];
        Q.slice(1, 6).forEach(([x, y], i) => traceP.p(i, x * S, TY + 0.02, -y * S)); traceP.n(5); traceP.ln.material.color.set(D.fit ? "#22c55e" : "#ef4444");
        job = { kind: "trace", t: 0, pts: Q }; lp.set(0); X.step(3); return;
      }
      if (k === "run") {
        if (!D.fit) { lp.set(2); X.note("Frame limit: загвар + 10 мм зай рамкын талбайд багтахгүй — том рамк сонго эсвэл хэмжээг багасга.", true); rowOf("Хатгалт", "рамк хэтэрсэн"); return; }
        nRun++; const r = rng(mix(seed, nRun)); let n = 0, p = Math.exp(-D.lam), cum = p; const u = r(); while (u > cum && n < 12) { n++; p *= D.lam / n; cum += p; }
        const br = []; for (let i = 0; i < n; i++) br.push(1 + Math.floor(r() * (D.N - 2))); br.sort((a, b) => a - b);
        job = { kind: "run", i: 0, br, bi: 0, pause: 0 }; drawn = 0; last = null; redraw(); lp.set(0); X.step(4);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); ph += dt;
      const tx = -(needle - 5.5) * NP; if (Math.abs(caseG.position.x - tx) > 1e-4) { caseG.position.x += clamp(tx - caseG.position.x, -dt * 1.5, dt * 1.5); thr(); }
      if (!job) return;
      if (job.kind === "trace") {
        job.t += dt; const Q = job.pts, u = clamp(job.t / 2.4, 0, 1) * (Q.length - 1), s = Math.min(Q.length - 2, Math.floor(u)), f = u - s, H = HOOP[hk()];
        let x = lerp(Q[s][0], Q[s + 1][0], f), y = lerp(Q[s][1], Q[s + 1][1], f);
        if (Math.abs(x) > H.w / 2 || Math.abs(y) > H.h / 2) { setHoop(clamp(x, -H.w / 2, H.w / 2), clamp(y, -H.h / 2, H.h / 2)); job = null; lp.set(2); X.note("Frame limit: рамкын хязгаарт тулж зогслоо — загвар + 10 мм зай талбайд багтахгүй.", true); rowOf("Trace", "хэтэрсэн"); return; }
        setHoop(x, y); if (job.t >= 2.4) { job = null; lp.set(-1); setHoop(0, 0); X.note(`Trace: ${nf(D.bw + 2 * MARG, 0)} × ${nf(D.bh + 2 * MARG, 0)} мм — ${HOOP[hk()].n} талбайд багтана.`); }
        return;
      }
      if (job.pause > 0) { job.pause -= dt; poseNeedles(0); if (job.pause <= 0) lp.set(0); return; }
      job.i = Math.min(D.N - 1, job.i + Math.max(240, D.N / 7) * dt);
      if (job.bi < job.br.length && job.i >= job.br[job.bi]) { job.i = job.br[job.bi]; job.bi++; job.pause = 0.8; lp.set(2); X.note(`Утас тасарлаа (оёдол №${grp(job.i)}): мэдрэгч машиныг зогсоолоо — утсыг сүвлэж, 3–5 оёдол буцаад үргэлжлүүлнэ (+40 с).`, true); }
      const k = Math.floor(job.i), k1 = Math.min(D.N - 1, k + 1), f = sm(job.i - k);
      if (k > drawn) { drawRange(drawn + 1, k, 1); drawn = k; dirty = true; }
      needle = D.cs[k]; setHoop(lerp(D.xs[k], D.xs[k1], f), lerp(D.ys[k], D.ys[k1], f)); poseNeedles(0.5 + 0.5 * Math.sin(ph * TAU * 7));
      if (gt(dt)) { if (dirty) { tex.needsUpdate = true; dirty = false; } hmiDraw(); }
      if (job.i >= D.N - 1) finish();
    },
    read() { const d = D, H = HOOP[hk()];
      return [["Оёдол / DST бичлэг", `${grp(d.nSt)} / ${grp(d.recs)}`], ["Файлын хэмжээ", grp(d.bytes), "байт"], ["Өнгө солих / обрез / үсрэлтийн бичлэг", `${d.cc} / ${d.trims} / ${d.jumpR}`],
        ["Хэмжээ (өргөн × өндөр)", `${nf(d.bw, 1)} × ${nf(d.bh, 1)}`, "мм"], ["Рамк", `${H.n} — ${d.fit ? "багтана" : "хэтэрнэ"}`], ["Хамралт c / татагдалт δ", `${nf(d.cov, 2)} / ${nf(d.delta, 2)} мм`],
        ["Дундаж хурд", nf(d.nAvg, 0), "эрг/мин"], ["Хугацаа (тасралтгүй)", nf(tBase() / 60, 2), "мин"], ["Утас: дээд / шпуль", `${nf(d.top, 1)} / ${nf(d.bob, 1)}`, "м"]]; },
    busy: () => !!job,
    snap: () => ({ seed, n: nRun, job: job ? job.kind : "", i: job && job.kind === "run" ? Math.floor(job.i) : 0, br: job && job.kind === "run" ? job.br.slice(0, 12) : [], bi: job && job.kind === "run" ? job.bi : 0, dr: drawn, last }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, nf2 = sd !== seed; seed = sd; nRun = clamp(s.n | 0, 0, 1e5); build(); if (nf2) paintBg(); setHoopVis();
      if (s.job === "run" && D.fit) { const i = clamp(fin(+s.i, 0), 0, D.N - 1);
        if (!job || job.kind !== "run") job = { kind: "run", i, br: [], bi: 0, pause: 0 }; job.i = Math.max(job.i, i);
        job.br = Array.isArray(s.br) ? s.br.slice(0, 12).map((v) => clamp(Math.floor(fin(+v, 0)), 1, D.N - 1)) : []; job.bi = clamp(s.bi | 0, 0, job.br.length); }
      else if (job && job.kind === "run") job = null;
      drawn = clamp(job && job.kind === "run" ? Math.floor(job.i) : (s.dr | 0), 0, D.N - 1);
      last = s.last && typeof s.last === "object" ? { brk: clamp(s.last.brk | 0, 0, 99), tot: fin(+s.last.tot, 0), eff: clamp(fin(+s.last.eff, 0), 0, 1) } : null;
      redraw(); hmiDraw(); setChart();
    },
    dispose() { tex.dispose(); },
  };
  return I;
};

/* ======================= maint — урьдчилан сэргийлэх засварын төлөвлөлт: тоолуурт суурилсан PM карт, тэгшилсэн календарь, TPM, PMP, MTTR ======================= */
M.maint = (X) => {
  const P = X.p, NM = 24, NW = 13, HW = 80, LB0 = 0.03;
  // машины төрөл: spm — ачаалалтай үеийн дундаж оёдлын хурд, oil — тосолгооны цэг, df — засварын хугацааны коэффициент (сургалтын утга)
  const MT = { LS: { n: "Цоожин 301", spm: 3000, oil: 6, df: 1.0, c: "#475569" }, OL: { n: "Оверлок 504", spm: 4200, oil: 9, df: 1.25, c: "#0f766e" },
    CS: { n: "Хучих 406", spm: 3400, oil: 8, df: 1.15, c: "#6d28d9" }, BH: { n: "Товчны нүх", spm: 2200, oil: 10, df: 1.5, c: "#b45309" } };
  const TYP = Array.from({ length: NM }, (_, m) => (m < 12 ? "LS" : m < 18 ? "OL" : m < 22 ? "CS" : "BH"));
  // PM карт: ctr — тоолуур (h — моторын ажлын цаг, s — сая оёдол), iv — интервал, d — ажлын мин, am — операторт шилжүүлж болох (TPM), r — хоцролтын эрсдэлийн жин
  const TK = [
    { s: "Зүү солих", n: "Зүү солих, зүүний хавтан шалгах", ctr: "s", iv: 8, d: 4, am: true, r: 0.25, c: "#a3e635" },
    { s: "Тосолгоо, хөвөн", n: "Тосолгоо, хөвөн цэвэрлэгээ", ctr: "h", iv: 64, d: 12, am: true, r: 0.5, c: "#14b8a6" },
    { s: "Цаг, таталт", n: "Дэгээний цаг, утасны таталт тохируулах", ctr: "s", iv: 18, d: 25, am: false, r: 0.4, c: "#3b82f6" },
    { s: "Хутга", n: "Утас тайрагч / оверлокийн хутга солих", ctr: "s", iv: 26, d: 20, am: false, r: 0.35, c: "#8b5cf6" },
    { s: "Тэжээгч шүд", n: "Тэжээгч шүд, зүүний хавтан солих", ctr: "s", iv: 42, d: 35, am: false, r: 0.45, c: "#0ea5e9" },
    { s: "Дэгээ, гогцоологч", n: "Дэгээ / гогцоологч солих", ctr: "s", iv: 60, d: 50, am: false, r: 0.8, c: "#ef4444" },
    { s: "Серво, оосор", n: "Серво мотор, оосор, тоормос шалгах", ctr: "h", iv: 420, d: 20, am: false, r: 0.3, c: "#f59e0b" } ];
  const NT = TK.length, AMI = ["Хөвөн, тоос цэвэрлэх", "Тосны түвшин, толбо", "Зүү, зүүний хавтан", "Боолт, хамгаалалт", "Утасны зам, таталт"], DAYS = ["Да", "Мя", "Лх", "Пү", "Ба"];
  const METH = { due: "Тоолуураар (тэгшлэхгүй)", lev: "Тоолуураар + тэгшлэх цонх", fix: "Хуанлийн тогтмол (бүх машин нэг дор)" };
  const meth = () => (has(METH, P.meth) ? P.meth : "due"), selK = () => clamp((+P.mc | 0) - 1, 0, NM - 1);
  let seed = 1, FL = null, POS = new Int16Array(NM), SIM = null, anim = null, walk = null, nRun = 0, routeDone = false, mTgt = -1, rtL = null;

  // машины тогтмол өгөгдөл (seed-ээс): u — оёх хувь, ru — моторын ажлын хувь, c0 — эхний тоолуур, id — хөрөнгийн дугаар (машин зөөгдсөн тул байрлалтай таарахгүй)
  function mkFleet() {
    const r = rng(mix(seed, 11)), u = [], ru = [], c0 = [], id = [...Array(NM).keys()];
    for (let m = 0; m < NM; m++) { u.push(0.17 + 0.15 * r()); ru.push(0.45 + 0.3 * r()); c0.push(TK.map((q) => q.iv * 0.95 * r())); }
    for (let i = NM - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = id[i]; id[i] = id[j]; id[j] = t; }
    FL = { u, ru, c0, id }; id.forEach((k, m) => (POS[k] = m));
  }
  const rate = (m, t) => (TK[t].ctr === "h" ? HW * FL.ru[m] : MT[TYP[m]].spm * 60 * HW * FL.u[m] / 1e6);       // тоолуурын өсөлт / долоо хоног
  const dur = (m, t, kit) => TK[t].d * MT[TYP[m]].df * (kit ? 0.9 : 1) + (kit ? 4 : 10);                          // засварчны мин: ажил + бэлтгэл, сэлбэг авах
  const mttr = (m, kit) => 15 + (kit ? 6 : 30) + 30 * MT[TYP[m]].df * (kit ? 0.9 : 1) + 5;                          // онош + сэлбэг + засвар + туршилт, мин
  const amSet = (am) => { const k = Math.round(NM * am); return Array.from({ length: NM }, (_, m) => (m * 7) % NM < k); };
  const opts = () => ({ meth: meth(), cap: clamp(fin(+P.cap, 18), 4, 60), tol: clamp(fin(+P.tol, 0), 0, 50) / 100, am: clamp(fin(+P.am, 0), 0, 100) / 100, kit: !!P.kit });
  const keyOf = (plan) => { const o = opts(); return `${seed}|${nRun}|${plan ? 1 : 0}|${o.meth}|${o.cap}|${o.tol}|${o.am}|${o.kit}`; };
  // аналитик: долоо хоногийн дундаж хэрэгцээ — засварчны PM ба операторт шилжих AM (ц)
  function demand(o) { const on = amSet(o.am); let pm = 0, am = 0; for (let m = 0; m < NM; m++) for (let t = 0; t < NT; t++) { const f = rate(m, t) / TK[t].iv; if (TK[t].am && on[m]) am += f * TK[t].d * 1.2 / 60; else pm += f * dur(m, t, o.kit) / 60; } return { pm, am }; }

  // улирлын (13 долоо хоног) гүйцэтгэл; plan = true — хүлээгдэх ачаалал (хэлбэлзэл, эвдрэлгүй)
  function simulate(o, sd, plan) {
    const r = rng(sd), cnt = FL.c0.map((a) => a.slice()), pend = FL.c0.map(() => new Uint8Array(NT)), on = amSet(o.am), cells = [], W = [];
    const per = TK.map((q, t) => { let s = 0; for (let m = 0; m < NM; m++) s += rate(m, t); return Math.max(1, Math.round(q.iv / (s / NM))); });
    const lvl = Math.min(0.85 * o.cap, 1.1 * demand(o).pm + 1);   // тэгшлэх дээд хязгаар: дундаж хэрэгцээ (+10 %), нөөцийн 85 %-аас ихгүй
    const risk = (m, t) => TK[t].r * (0.3 + 6 * Math.max(0, cnt[m][t] / TK[t].iv - 1));
    let PMh = 0, AMh = 0, CMh = 0, nB = 0, down = 0, onT = 0, late = 0, unused = 0, nRep = 0, OT = 0, mt = 0;
    for (let w = 0; w < NW; w++) {
      const f = []; for (let m = 0; m < NM; m++) f.push(plan ? 1 : clamp(1 + 0.12 * r.g(), 0.6, 1.4));
      let cm = 0, nb = 0;
      // эвдрэл: хоцорсон ажлын эрсдэлийн жингээс (суурь λ₀ = 0.03 / машин·долоо хоног, AM хийдэг машинд ×0.6)
      if (!plan) for (let m = 0; m < NM; m++) {
        let s = 0; for (let t = 0; t < NT; t++) s += risk(m, t);
        let k = 1; for (let t = 0; t < NT; t++) k += TK[t].r * 6 * Math.max(0, cnt[m][t] / TK[t].iv - 1);
        if (r() < Math.min(0.6, LB0 * f[m] * k * (on[m] ? 0.6 : 1))) {
          let x = r() * s, t = 0; for (; t < NT - 1; t++) { x -= risk(m, t); if (x <= 0) break; }
          cm += mttr(m, o.kit) / 60; nb++; cnt[m][t] = 0; pend[m][t] = 0; cells.push([m, w, 4, t]);
        }
      }
      // энэ долоо хоногийн PM жагсаалт: хугацаа болсон (due) → эхэлж, тэгшлэх цонхонд орсон (early) → нөөц үлдвэл
      const list = [];
      for (let m = 0; m < NM; m++) for (let t = 0; t < NT; t++) {
        const ex = (cnt[m][t] + rate(m, t) * f[m]) / TK[t].iv; let due = !!pend[m][t], early = false;
        if (o.meth === "fix") due = due || (w + 1) % per[t] === 0; else { due = due || ex >= 1; early = !due && o.meth === "lev" && ex >= 1 - o.tol; }
        if (due || early) list.push([m, t, ex, due ? 1 : 0]);
      }
      list.sort((a, b) => b[3] - a[3] || b[2] - a[2]);
      let cap = o.cap - cm, pm = 0, am = 0, dem = cm; if (cap < 0) { OT -= cap; cap = 0; }
      for (const [m, t, ex, due] of list) {
        const q = TK[t], d = dur(m, t, o.kit) / 60, a = q.am && on[m];
        if (a) am += q.d * 1.2 / 60;
        else { if (due) dem += d; if (due ? d > cap + 1e-9 : pm + cm + d > lvl) { if (due) { pend[m][t] = 1; cells.push([m, w, 3, t]); } continue; } cap -= d; pm += d; if (!due) dem += d; }
        const ratio = cnt[m][t] / q.iv; if (ratio <= 1.1) onT++; else late++;
        if (q.ctr === "s" && t > 0) { unused += Math.max(0, 1 - ex); nRep++; }
        cnt[m][t] = 0; pend[m][t] = 0; cells.push([m, w, a ? 2 : 1, t]);
      }
      const wait = 0.05 + 0.2 * Math.min(1, (pm + cm) / Math.max(1, o.cap));   // засварчин чөлөөлөгдөхийг хүлээх (эвдрэл PM-ээс түрүүлнэ)
      down += cm + nb * wait; mt += cm * 60 + nb * wait * 60;
      for (let m = 0; m < NM; m++) for (let t = 0; t < NT; t++) cnt[m][t] += rate(m, t) * f[m];
      let bl = 0; for (let m = 0; m < NM; m++) for (let t = 0; t < NT; t++) if (pend[m][t]) bl += dur(m, t, o.kit) / 60;
      PMh += pm; AMh += am; CMh += cm; nB += nb; W.push({ pm, am, cm, dem, bl, nb });
    }
    for (let m = 0; m < NM; m++) for (let t = 0; t < NT; t++) if (!(TK[t].am && on[m]) && (pend[m][t] || cnt[m][t] > TK[t].iv * 1.1)) late++;
    const tot = PMh + AMh + CMh;
    return { plan, cells, W, cnt, PMh, AMh, CMh, nB, OT, pmp: tot > 0 ? (PMh + AMh) / tot * 100 : 100, pmc: onT + late ? onT / (onT + late) * 100 : 100,
      mttr: nB ? mt / nB : 0, A: 1 - down / (NM * HW * NW), un: nRep ? unused / nRep * 100 : 0, bl: W[NW - 1].bl, peak: Math.max(...W.map((x) => x.dem)) / Math.max(1, o.cap) * 100 };
  }
  const runSim = (plan) => Object.assign(simulate(opts(), mix(seed, plan ? 77 : nRun), plan), { key: keyOf(plan) });

  /* ---- 3D: цех (24 машин, статусын гэрэл), сэлбэг ба тосны агуулах, засварчин, маршрут, календарь ---- */
  const mx = (m) => -6.2 + (m % 6) * 1.45, mz = (m) => -2.2 + Math.floor(m / 6) * 1.4, SXm = 1.6 / 1.45, SZm = 2.2 / 1.4;
  X.add(X.box(10.4, 0.03, 6.9, "#d6d3d1"), -2.1, 0, 0);
  const cabIM = imesh(X, boxG(0.9, 0.68, 0.42), X.mat("#ffffff", { r: 0.6 }), NM), topIM = imesh(X, boxG(1.05, 0.04, 0.56), X.mat("#e7e5e4", { r: 0.7 }), NM);
  const armIM = imesh(X, boxG(0.52, 0.09, 0.13), X.mat("#1f2937", { r: 0.4 }), NM), colIM = imesh(X, boxG(0.11, 0.24, 0.13), X.mat("#1f2937", { r: 0.4 }), NM), nbIM = imesh(X, boxG(0.05, 0.12, 0.05), X.mat("#94a3b8", { m: 0.6 }), NM);
  const poleIM = imesh(X, boxG(0.02, 0.46, 0.02), X.mat("#94a3b8"), NM), lmIM = imesh(X, new T.SphereGeometry(0.07, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NM);
  for (let m = 0; m < NM; m++) { const x = mx(m), z = mz(m); put(cabIM, m, x, 0, z); put(topIM, m, x, 0.68, z); put(armIM, m, x - 0.04, 0.95, z); put(colIM, m, x + 0.17, 0.72, z); put(nbIM, m, x - 0.24, 0.84, z); put(poleIM, m, x - 0.42, 0.72, z - 0.2); put(lmIM, m, x - 0.42, 1.22, z - 0.2); }
  [cabIM, topIM, armIM, colIM, nbIM, poleIM, lmIM].forEach((im) => (im.instanceMatrix.needsUpdate = true)); TYP.forEach((ty, m) => cabIM.setColorAt(m, X.col(MT[ty].c))); cabIM.instanceColor.needsUpdate = true;
  const LC = ["#22c55e", "#3b82f6", "#14b8a6", "#f59e0b", "#ef4444"].map((h) => X.col(h)), lk = new Int8Array(NM).fill(-1), wk = new Int8Array(NM), PRI = [0, 2, 1, 3, 4];
  function lampSet(m, k) { if (lk[m] === k) return; lk[m] = k; lmIM.setColorAt(m, LC[k]); if (lmIM.instanceColor) lmIM.instanceColor.needsUpdate = true; }
  for (let m = 0; m < NM; m++) lampSet(m, 0);
  const store = at(X.g, new T.Group(), 2.6, 0, -2.6); at(store, X.box(1.5, 1.5, 0.4, "#64748b", { r: 0.6 })); for (let i = 0; i < 3; i++) at(store, X.box(1.4, 0.03, 0.42, "#cbd5e1"), 0, 0.4 + i * 0.4, 0.02);
  for (let i = 0; i < 4; i++) at(store, X.cyl(0.07, 0.07, 0.22, "#fbbf24", { r: 0.4, m: 0.3 }), -0.5 + i * 0.16, 0.43, 0.08);
  const kitG = at(store, new T.Group()); for (let i = 2; i < NT; i++) at(kitG, X.box(0.2, 0.14, 0.2, TK[i].c, { r: 0.5 }), -0.55 + (i - 2) * 0.27, 0.83 + (i % 2) * 0.4, 0.06);
  const mech = at(X.g, new T.Group(), 2.6, 0, -1.9); at(mech, X.cyl(0.12, 0.15, 0.62, "#f97316", { r: 0.6 })); at(mech, X.sphere(0.1, "#fcd34d"), 0, 0.74, 0);
  const cart = at(mech, X.box(0.3, 0.24, 0.2, "#334155", { r: 0.5 }), 0.3, 0, 0); at(cart, X.cyl(0.05, 0.05, 0.14, "#fbbf24"), 0, 0.24, 0);
  const mk = at(X.g, new T.Mesh(new T.ConeGeometry(0.12, 0.26, 4), own(X, "#facc15", { e: "#facc15", ei: 0.7 })), 0, 1.62, 0, Math.PI), mkL = X.label("M01", mk);
  const rl = pline(X, 60, "#f59e0b");
  const bd = panel(X, 4.4, 2.8, 0.45, { px: 1024 }); X.add(bd.g, 5.7, 0, -0.3, -0.6);
  X.label("24 оёдлын машин: тоолуур, PM гэрэл", [-3.0, 1.55, -2.9]); X.label("Сэлбэгийн иж бүрдэл, тос", [2.6, 1.75, -2.6]); X.label("PM календарь", [5.7, 3.9, -0.3]);
  const ov = X.overlay({ title: "PM карт ба TPM шалгах хуудас", w: 320, h: 330, hidden: true });
  function marker() { const k = selK(), m = POS[k]; mk.position.set(mx(m) - 0.04, 1.62, mz(m)); mkL.set(`M${String(k + 1).padStart(2, "0")}`); kitG.visible = !!P.kit; }

  const KC = ["", "#3b82f6", "#14b8a6", "#f59e0b", "#ef4444"];
  function board() {
    const S = SIM, wN = anim ? anim.w : NW, o = opts();
    bd.scr.set((g, W, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
      txt(g, `PM КАЛЕНДАРЬ · ${S ? (S.plan ? "төлөвлөгөө" : `гүйцэтгэл №${nRun}`) : "—"} · ${METH[o.meth]}`, 20, 26, { f: F(24, 800), c: "#38bdf8", mw: W - 40 });
      const x0 = 70, y0 = 52, gw = W - x0 - 16, gh = 312, rh = gh / NM, cw = gw / NW, sw = cw / NT;
      for (let k = 0; k < NM; k++) { if (k % 2 === 0) { g.fillStyle = "rgba(148,163,184,.07)"; g.fillRect(x0, y0 + k * rh, gw, rh); } if (k % 4 === 0) txt(g, `M${String(k + 1).padStart(2, "0")}`, 8, y0 + (k + 0.5) * rh, { f: F(16, 700), c: "#94a3b8" }); }
      g.strokeStyle = "#1e293b"; g.lineWidth = 1;
      for (let w = 0; w <= NW; w++) { const x = x0 + w * cw; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + gh); g.stroke(); if (w < NW) txt(g, String(w + 1), x + cw / 2, y0 + gh + 14, { f: F(16, 700), c: "#64748b", a: "center" }); }
      if (S) for (const [m, w, k, t] of S.cells) { if (w >= wN) continue; g.fillStyle = KC[k]; g.fillRect(x0 + w * cw + t * sw + 1, y0 + FL.id[m] * rh + 1, Math.max(2, sw - 2), Math.max(2, rh - 2)); }
      const yb = y0 + gh + 36, hb = H - yb - 46, mxv = Math.max(o.cap * 1.5, ...(S ? S.W.map((x) => x.dem + x.am) : [1]));
      g.fillStyle = "#111a2e"; g.fillRect(x0, yb, gw, hb);
      if (S) S.W.forEach((x, w) => { if (w >= wN) return; const bx = x0 + w * cw + cw * 0.18, bw = cw * 0.64; let y = yb + hb;
        for (const [v, c] of [[x.pm, "#3b82f6"], [x.cm, "#ef4444"], [Math.max(0, x.dem - x.pm - x.cm), "#f59e0b"], [x.am, "#14b8a6"]]) { const h = hb * v / mxv; g.fillStyle = c; g.fillRect(bx, y - h, bw, h); y -= h; } });
      const yc = yb + hb * (1 - o.cap / mxv); g.strokeStyle = "#facc15"; g.setLineDash([8, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(x0, yc); g.lineTo(x0 + gw, yc); g.stroke(); g.setLineDash([]);
      txt(g, `нөөц ${o.cap} ц`, x0 + gw - 6, yc - 12, { f: F(16, 700), c: "#facc15", a: "right" }); txt(g, "ц", 40, yb + 10, { f: F(16, 700), c: "#94a3b8" });
      [["PM", "#3b82f6"], ["AM", "#14b8a6"], ["хоцорсон", "#f59e0b"], ["эвдрэл", "#ef4444"]].forEach(([s, c], i) => { g.fillStyle = c; g.fillRect(20 + i * 150, H - 30, 16, 16); txt(g, s, 42 + i * 150, H - 22, { f: F(17, 700) }); });
      if (S && !anim && !S.plan) txt(g, `PMP ${nf(S.pmp, 1)} % · биелэлт ${nf(S.pmc, 0)} % · MTTR ${nf(S.mttr, 0)} мин`, W - 16, H - 22, { f: F(18, 700), c: "#86efac", a: "right", mw: W - 640 });
    });
  }
  function drawCard() {
    const g = ov.ctx, W = ov.W, H = ov.H, k = selK(), m = POS[k], o = opts(), amOn = amSet(o.am)[m], cn = SIM && !anim && !SIM.plan ? SIM.cnt[m] : FL.c0[m];
    g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H);
    txt(g, `M${String(k + 1).padStart(2, "0")} · ${MT[TYP[m]].n} · ${nf(rate(m, 0), 1)} сая оёдол/д.х`, 8, 14, { f: F(16, 800), c: "#38bdf8", mw: W - 16 });
    TK.forEach((q, t) => { const y = 38 + t * 22, f = cn[t] / q.iv, col = f > 1 ? "#ef4444" : f > 0.8 ? "#f59e0b" : "#22c55e";
      txt(g, q.s, 8, y, { f: F(16, 600), mw: 140 }); g.fillStyle = "#1e293b"; g.fillRect(152, y - 7, 110, 14); g.fillStyle = col; g.fillRect(152, y - 7, 110 * Math.min(1.25, f) / 1.25, 14);
      txt(g, `${nf(f * 100, 0)}%`, W - 6, y, { f: F(16, 700), c: col, a: "right" }); });
    const y1 = 38 + NT * 22; txt(g, `TPM бие даасан засвар: ${amOn ? "оператор хийнэ" : "хийгдэхгүй"}`, 8, y1, { f: F(16, 700), c: amOn ? "#5eead4" : "#fca5a5", mw: W - 16 });
    DAYS.forEach((d, i) => txt(g, d, 200 + i * 25, y1 + 22, { f: F(16, 700), c: "#94a3b8", a: "center" }));
    AMI.forEach((s, j) => { const y = y1 + 44 + j * 21; txt(g, s, 8, y, { f: F(16, 600), c: "#cbd5e1", mw: 180 }); for (let i = 0; i < 5; i++) txt(g, amOn ? "✓" : "·", 200 + i * 25, y, { f: F(17, 800), c: amOn ? "#22c55e" : "#475569", a: "center" }); });
  }
  function setChart() {
    X.bars(null); const S = SIM, cv = P.cv, cap = opts().cap;
    if (cv === "back") { X.chartCfg({ x: "Долоо хоног", y: "ц · тоо", type: "both", xr: [1, NW], yr: null, series: [{ n: "PM хоцрогдол (backlog), ц", c: "#f59e0b" }, { n: "Эвдрэл, тоо", c: "#ef4444" }], lines: [{ y: +(cap / 4).toFixed(2), n: "¼ долоо хоногийн нөөц", c: "#64748b" }] });
      X.plotSet(0, S ? S.W.map((w, i) => [i + 1, +w.bl.toFixed(2)]) : []); X.plotSet(1, S ? S.W.map((w, i) => [i + 1, w.nb]) : []); return; }
    if (cv === "pmp") { X.chartCfg({ x: "Долоо хоног", y: "%", type: "both", xr: [1, NW], yr: [0, 160], series: [{ n: "PMP (хуримтлагдсан), %", c: "#2563eb" }, { n: "Засварчны ачаалал, %", c: "#e11d48" }], lines: [{ y: 85, n: "PMP зорилт 85 %", c: "#16a34a" }, { y: 100, n: "нөөц", c: "#64748b" }] });
      let a = 0, b = 0; X.plotSet(0, S ? S.W.map((w, i) => { a += w.pm + w.am; b += w.pm + w.am + w.cm; return [i + 1, +(b ? a / b * 100 : 100).toFixed(1)]; }) : []); X.plotSet(1, S ? S.W.map((w, i) => [i + 1, +(w.dem / cap * 100).toFixed(1)]) : []); return; }
    X.chartCfg({ x: "Долоо хоног", y: "Цаг / долоо хоног", type: "both", xr: [1, NW], yr: null, series: [{ n: "Хэрэгцээ (PM + засвар), ц", c: "#f59e0b" }, { n: "Гүйцэтгэсэн PM, ц", c: "#2563eb" }, { n: "Эвдрэлийн засвар, ц", c: "#e11d48" }, { n: "AM (оператор), ц", c: "#0d9488" }], lines: [{ y: cap, n: "Засварчны нөөц", c: "#ca8a04" }] });
    ["dem", "pm", "cm", "am"].forEach((f, i) => X.plotSet(i, S ? S.W.map((w, j) => [j + 1, +w[f].toFixed(2)]) : []));
  }
  const cfgS = (o) => `${METH[o.meth].split(" (")[0]}${o.meth === "lev" ? ` ${Math.round(o.tol * 100)} %` : ""} · ${o.cap} ц · AM ${Math.round(o.am * 100)} % · ${o.kit ? "иж бүрдэл" : "иж бүрдэлгүй"}`;
  function lampsWeek(w) {
    wk.fill(0); mTgt = -1; for (const [m, ww, k] of SIM.cells) if (ww === w && PRI[k] > PRI[wk[m]]) wk[m] = k;
    for (let m = 0; m < NM; m++) { lampSet(m, wk[m]); if (wk[m] === 4 || (wk[m] === 1 && mTgt < 0)) mTgt = m; }
  }
  function finish() {
    anim = null; const S = SIM, o = opts(); for (let m = 0; m < NM; m++) lampSet(m, 0);
    X.row([`Улирал №${nRun}`, cfgS(o), +nf(S.pmp, 1), +nf(S.pmc, 1), +nf(S.bl, 1), S.nB, +nf(S.mttr, 0), +nf(S.peak, 0), +nf(S.un, 1)]);
    const sc = score([
      [S.pmp >= 85, 20, `Төлөвлөгөөт засварын хувь PMP ≥ 85 % (${nf(S.pmp, 1)} %)`], [S.pmc >= 90, 20, `PM хугацаандаа биелсэн ≥ 90 % (${nf(S.pmc, 1)} %)`],
      [S.bl <= o.cap / 4, 15, `Улирлын эцсийн хоцрогдол ≤ ¼ долоо хоногийн нөөц (${nf(S.bl, 1)} ц)`], [S.peak <= 100, 15, `Долоо хоногийн оргил хэрэгцээ ≤ нөөц (${nf(S.peak, 0)} %)`],
      [S.mttr <= 75, 10, `MTTR ≤ 75 мин (${nf(S.mttr, 0)} мин)`], [o.am >= 0.75, 10, `TPM бие даасан засвар ≥ 75 % машинд (${Math.round(o.am * 100)} %)`], [routeDone, 10, "Тосолгооны маршрутыг байрлалаар (S-маршрут) оновчилсон"]]);
    const tip = [];
    if (S.peak > 100) tip.push("Оргил долоо хоногт засварчны нөөц хүрэлцэхгүй — тэгшлэх цонх, AM-д шилжүүлэлт эсвэл нөөцийг нэм.");
    if (o.meth === "fix") tip.push(`Хуанлийн тогтмол хуваарь бүх машиныг нэг долоо хоногт засварлаж оргил үүсгэнэ: бага ачаалалтай машинд сэлбэгийг эрт сольж (ашиглаагүй насжилт ${nf(S.un, 0)} %), их ачаалалтайд хоцорно.`);
    if (o.meth === "lev" && S.un > 15) tip.push("Тэгшлэх цонх хэт өргөн — сэлбэгийг эрт сольж насжилт гээгдэж байна.");
    if (!o.kit) tip.push("Сэлбэгийн иж бүрдэлгүй үед засвар бүрт сэлбэг хайхад ~30 мин зарцуулж MTTR уртасна.");
    tip.push(`Засварчны илүү цаг ${nf(S.OT, 1)} ц; AM-аар операторт шилжсэн ${nf(S.AMh, 0)} ц; бэлэн байдал ${nf(S.A * 100, 2)} %.`);
    X.result(`${sc.html}<p>${tip.join(" ")}</p>`); board(); setChart(); drawCard(); X.step(4); if (o.kit) X.step(5);
  }
  function route(kind) {
    const ord = kind === "id" ? [...POS] : [...Array(NM).keys()].map((i) => { const row = Math.floor(i / 6), k = i % 6; return row * 6 + (row % 2 ? 5 - k : k); });
    const pts = [[2.6, -1.9]]; let L = 0, tm = 0, px = 2.6, pz = -1.9;
    for (const m of ord) { const x = mx(m) + 0.3, z = mz(m) + 0.55; L += Math.abs(x - px) * SXm + Math.abs(z - pz) * SZm; pts.push([px, z], [x, z]); px = x; pz = z; tm += MT[TYP[m]].oil * 12 + 45; }
    L += Math.abs(2.6 - px) * SXm + Math.abs(-1.9 - pz) * SZm; pts.push([px, -1.9], [2.6, -1.9]);
    return { kind, pts, L, t: L / 0.9 + tm };
  }
  function showRoute(R) { R.pts.forEach(([x, z], i) => rl.p(i, x, 0.05, z)); rl.n(R.pts.length); }
  const I = {
    title: "Урьдчилан сэргийлэх засварын төлөвлөлт: тоолуурт суурилсан PM, тэгшилсэн календарь, TPM",
    goal: "24 машинтай оёдлын цехэд машины <b>оёдлын ба цагийн тоолуурт</b> суурилсан PM картаар (зүү, тосолгоо, дэгээний цаг, хутга, тэжээгч шүд, дэгээ, серво) долоо хоног бүрийн засварын хэрэгцээг тооцож, <b>засварчны нөөцөд тэгшилсэн</b> 13 долоо хоногийн PM календарь гаргах; хоцрогдол (backlog)-ыг хянах, энгийн ажлыг <b>TPM бие даасан засвар</b>аар операторт шилжүүлэх, тосолгооны маршрутыг оновчлох, <b>сэлбэгийн иж бүрдэл</b>ээр MTTR-ийг бууруулж <b>PMP</b> ба PM-ийн биелэлтийг үнэлэх.",
    kit: ["24 үйлдвэрийн оёдлын машин (цоожин, оверлок, хучих, товчны нүх), 2 ээлж — 80 ц/долоо хоног", "Машины оёдлын ба моторын цагийн тоолуур (серво удирдлагаас)", "CMMS — PM карт, ажлын захиалга, хоцрогдлын бүртгэл", "Сэлбэгийн иж бүрдэл (kit): дэгээ, хутга, тэжээгч шүд, зүү", "Тосны сав ISO VG 10 (цагаан тос), хөвөн цэвэрлэгч", "TPM бие даасан засварын шалгах хуудас (өдөр бүр)"],
    theory: "<p><b>Тоолуурт суурилсан PM:</b> ажлын i-ийн дараагийн хугацаа нь тоолуур c<sub>i</sub> интервал I<sub>i</sub>-д хүрэх долоо хоног; тоолуурын өсөлт — оёдол: n·60·H·u (сая), моторын цаг: H·u<sub>м</sub>. Долоо хоногийн хэрэгцээ D = Σ (өсөлт/I)·t<sub>ажил</sub>. Хуанлийн тогтмол хуваарь бүх машиныг нэг дор засварлаж оргил ачаалал, эрт солилт (ашиглаагүй насжилт), их ачаалалтай машинд хоцрогдол үүсгэнэ.</p>" +
      "<p><b>Тэгшлэх (heijunka):</b> ажлыг [I·(1 − ε), I] цонхонд урагшлуулж ачаалал дундаж хэрэгцээнээс (+10 %, нөөцийн 85 %-аас ихгүй) бага долоо хоногт шилжүүлнэ; эхлээд хугацаа болсон, дараа нь хугацаандаа ойртсон ажил. Нөөцөөс хэтэрсэн ажил хоцрогдол (backlog) болж, хоцорсон ажил эвдрэлийн эрсдэлийг (λ = λ₀·(1 + Σ6·r<sub>i</sub>·хоцролт)) нэмнэ.</p>" +
      "<p><b>TPM бие даасан засвар</b> (JIPM-ийн 7 алхам): оператор өдөр бүр цэвэрлэх, тослох, шалгах, зүү солих → засварчны ачаалал буурч, хөвөн, тосны дутагдлаас үүсэх эвдрэл ~40 % буурна. <b>Үзүүлэлт</b> (EN 15341, EN 13306): PMP = төлөвлөгөөт (PM + AM) цаг / нийт засварын цаг ≥ 85 %; PM-ийн биелэлт = хугацаандаа (≤ 1.1·I) хийсэн / хийх ёстой; MTTR = онош + сэлбэг авах + засвар + туршилт (+ засварчин хүлээх) — сэлбэгийн иж бүрдэл сэлбэг хайх 30 мин-ийг ~6 мин болгоно. (тоон утгууд — сургалтын)</p>",
    safety: "Зүү, дэгээ, хутга солих, тослохын өмнө машиныг унтрааж залгуурыг салга (lockout/tagout); серво мотор унтарсны дараа ч хэдэн секунд эргэлдэнэ; хурц хутга, дэгээтэй ажиллахад бээлий өмс; хөвөн цэвэрлэхэд шахсан агаарыг нүүр рүү бүү чиглүүл; асгарсан тосыг шууд арчиж гулсахаас сэргийл; хуучин зүүг тусгай саванд хаяж тоол.",
    steps: ["Машины PM картаас тоолуур, интервалыг судал", "Төлөвлөгөө гаргаж долоо хоногийн хэрэгцээг засварчны нөөцтэй харьцуул", "Тэгшлэх арга, цонх, TPM бие даасан засварыг тохируулж оргилыг арилга", "Тосолгооны маршрутыг байрлалаар оновчил", "Улирлыг гүйцэтгэж PMP, биелэлт, хоцрогдол, MTTR-ийг ажигла", "Сэлбэгийн иж бүрдлээр MTTR-ийг бууруулж харьцуул"],
    params: [
      { k: "meth", n: "PM төлөвлөх арга", opts: Object.entries(METH), v: "due" },
      { k: "tol", n: "Тэгшлэх цонх (интервалаас урагшлуулах)", u: "%", min: 0, max: 40, step: 5, v: 15 },
      { k: "cap", n: "Засварчны нөөц (PM ба засварт)", u: "ц/д.х", min: 8, max: 40, step: 1, v: 18 },
      { k: "am", n: "TPM бие даасан засвар хийдэг машин", u: "%", min: 0, max: 100, step: 25, v: 0 },
      { k: "kit", n: "Сэлбэгийн иж бүрдэл (kit) бэлтгэх", bool: true, v: false },
      { k: "mc", n: "PM карт: машин", opts: Array.from({ length: NM }, (_, k) => [String(k + 1), `M${String(k + 1).padStart(2, "0")}`]), v: "1" },
      { k: "rt", n: "Тосолгооны маршрут", opts: [["id", "Хөрөнгийн дугаарын дарааллаар"], ["snake", "Байрлалаар (S-маршрут)"]], v: "id" },
      { k: "cv", n: "График", opts: [["load", "Долоо хоногийн ачаалал ба нөөц"], ["back", "Хоцрогдол ба эвдрэл"], ["pmp", "PMP ба засварчны ачаалал"]], v: "load" },
    ],
    actions: [{ k: "run", n: "Улирал гүйцэтгэх", icon: "play", pri: true }, { k: "plan", n: "PM төлөвлөгөө гаргах", icon: "board" }, { k: "card", n: "PM карт, TPM хуудас", icon: "eye" }, { k: "route", n: "Тосолгооны маршрут", icon: "search" }, { k: "new", n: "Шинэ улирал", icon: "reset" }],
    chart: { x: "Долоо хоног", y: "ц", type: "both", series: [{ n: "Хэрэгцээ" }] },
    cols: ["Ажил", "Тохиргоо", "PMP, %", "Биелэлт, %", "Хоцрогдол, ц", "Эвдрэл", "MTTR, мин", "Оргил, %", "Эрт солилт, %"],
    view: { pos: [-0.6, 7.2, 9.4], target: [0.2, 0.6, -0.2] },
    reset() { seed = newSeed(); mkFleet(); SIM = null; anim = null; walk = null; nRun = 0; routeDone = false; rtL = null; mTgt = -1; rl.n(0); mech.position.set(2.6, 0, -1.9); for (let m = 0; m < NM; m++) lampSet(m, 0); marker(); board(); setChart(); drawCard(); ov.show(false); X.result(null); },
    onParam(k) {
      if (k === "mc") { marker(); drawCard(); return; } if (k === "cv") { setChart(); return; } if (k === "rt") return;
      marker(); if (anim) { anim = null; for (let m = 0; m < NM; m++) lampSet(m, 0); } SIM = null; board(); setChart(); drawCard(); X.step(2);
    },
    onAction(k) {
      if (k === "new") { seed = (seed * 1664525 + 1013904223) >>> 0; mkFleet(); anim = null; SIM = null; walk = null; rtL = null; rl.n(0); for (let m = 0; m < NM; m++) lampSet(m, 0); marker(); board(); setChart(); drawCard(); X.result(null); return; }
      if (k === "card") { drawCard(); ov.show(true); X.step(0); return; }
      if (k === "plan") { if (anim) return; SIM = runSim(true); const o = opts(), d = demand(o); board(); setChart();
        X.row(["Төлөвлөгөө", cfgS(o), "—", "—", +nf(SIM.bl, 1), "—", "—", +nf(SIM.peak, 0), +nf(SIM.un, 1)]);
        X.note(`Дундаж хэрэгцээ ${nf(d.pm, 1)} ц/д.х (нөөц ${o.cap} ц), AM ${nf(d.am, 1)} ц; оргил ${nf(SIM.peak, 0)} %${SIM.peak > 100 ? " — нөөцөөс хэтэрсэн долоо хоног байна" : ""}.`, SIM.peak > 100); X.step(1); return; }
      if (k === "route") { if (anim) return; const kind = P.rt === "snake" ? "snake" : "id", R = route(kind), R2 = route(kind === "snake" ? "id" : "snake"); rtL = R; showRoute(R); walk = { i: 1, pts: R.pts };
        if (kind === "snake") { routeDone = true; X.step(3); }
        X.row(["Тосолгооны маршрут", `${kind === "snake" ? "S-маршрут" : "Дугаараар"} · ${nf(R.L, 0)} м · ${nf(R.t / 60, 0)} мин`, "—", "—", "—", "—", "—", "—", "—"]);
        X.note(`Маршрут ${nf(R.L, 0)} м, ${nf(R.t / 60, 0)} мин (нөгөө арга: ${nf(R2.L, 0)} м). ${TYP.reduce((s, t) => s + MT[t].oil, 0)} тосолгооны цэг.`); return; }
      if (k === "run") { if (anim) return; walk = null; nRun++; SIM = runSim(false); anim = { w: 0, last: -1 }; for (let m = 0; m < NM; m++) lampSet(m, 0); board(); setChart(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim && SIM) { anim.w = Math.min(NW, anim.w + dt / 0.7); const wi = Math.floor(anim.w); if (wi !== anim.last && wi < NW) { anim.last = wi; lampsWeek(wi); board(); } if (anim.w >= NW) finish(); }
      let tx = 2.6, tz = -1.9, sp = 7;
      if (walk) { const p = walk.pts[walk.i]; tx = p[0]; tz = p[1]; sp = 6; } else if (mTgt >= 0) { tx = mx(mTgt) - 0.1; tz = mz(mTgt) + 0.55; }
      const dx = tx - mech.position.x, dz = tz - mech.position.z, d = Math.hypot(dx, dz);
      if (d > 0.02) { const s = Math.min(d, dt * sp); mech.position.x += dx / d * s; mech.position.z += dz / d * s; }
      else if (walk) { if (++walk.i >= walk.pts.length) walk = null; } else if (!anim && mTgt >= 0) mTgt = -1;
    },
    read() { if (!FL) return []; const o = opts(), d = demand(o), k = selK(), m = POS[k];
      return [["PM хэрэгцээ (дундаж)", nf(d.pm, 1), "ц/д.х"], ["Засварчны нөөц", o.cap, "ц/д.х"], ["Ачаалал (PM)", nf(d.pm / o.cap * 100, 0), "%"], ["Операторт шилжсэн (AM)", nf(d.am, 1), "ц/д.х"],
        ["MTTR (сонгосон машин)", nf(mttr(m, o.kit), 0), "мин"], [`M${String(k + 1).padStart(2, "0")}: оёдол`, nf(rate(m, 0), 2), "сая/д.х"], ["Тосолгооны маршрут", rtL ? `${nf(rtL.L, 0)} м · ${nf(rtL.t / 60, 0)} мин` : "—"]]; },
    busy: () => !!(anim || walk),
    snap: () => ({ seed, n: nRun, w: anim ? +anim.w.toFixed(2) : SIM ? (SIM.plan ? -3 : -2) : -1, rd: routeDone ? 1 : 0 }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, w = fin(+s.w, -1); routeDone = !!s.rd;
      if (sd !== seed) { seed = sd; mkFleet(); SIM = null; anim = null; marker(); }
      nRun = clamp(fin(+s.n, 0) | 0, 0, 1e5);
      if (w >= 0 && nRun) { if (!anim || !SIM || SIM.key !== keyOf(false)) { SIM = runSim(false); anim = { w: 0, last: -1 }; } anim.w = Math.max(anim.w, clamp(w, 0, NW)); }
      else if (w === -2 && nRun) { if (anim && SIM && SIM.key === keyOf(false)) anim.w = NW; else if (!SIM || SIM.key !== keyOf(false)) { SIM = runSim(false); anim = null; } }
      else if (w === -3) { anim = null; if (!SIM || SIM.key !== keyOf(true)) SIM = runSim(true); }
      else { anim = null; SIM = null; for (let m = 0; m < NM; m++) lampSet(m, 0); }
      board(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= oee — дугуй сүлжмэлийн машины ээлж: OEE, зургаан том алдагдал, сул зогсолтын шалтгаан ======================= */
M.oee = (X) => {
  const P = X.p, SH = 480, PL = 40, N0 = 32, BUD = 10, MX = -1.6, T0 = 8 * 60;
  // 30" × 28 G (2640 зүү), 90 тэжээгч, гогцооны урт 2.8 мм, Ne 30/1 (19.7 текс): кг/ц = F·N·ℓ·Tt·n·60 / 10⁹
  const Rk = (n) => 90 * 2640 * 2.8 * 19.7 * n * 60 / 1e9, R0 = Rk(N0);
  const CL = ["— ангилаагүй —", "Төлөвлөсөн зогсолт (OEE-д орохгүй)", "Эвдрэл", "Тохируулга / сэлгэлт", "Жижиг зогсолт", "Хурдны алдагдал", "Процессын согог", "Эхлэлийн хаягдал"];
  const BK = [0, 0, 1, 1, 2, 2, 3, 3], CC = ["#94a3b8", "#64748b", "#ef4444", "#3b82f6", "#f59e0b", "#eab308", "#a855f7", "#ec4899"];
  const IMP = { smed: { n: "SMED", c: 4 }, am: { n: "AM", c: 3 }, ysen: { n: "мэдрэгч", c: 6 }, yq: { n: "утасны шалгалт", c: 2 }, fa: { n: "эхний шалгалт", c: 1 } }, IK = Object.keys(IMP);
  const pkg = () => IK.filter((k) => !!P[k]), costOf = (a) => a.reduce((s, k) => s + IMP[k].c, 0), pct = (v) => +nf(v * 100, 1);
  const mul = (a) => { const h = (k) => a.includes(k); return { su: h("smed") ? 0.5 : 1, bk: h("am") ? 0.6 : 1, li: h("am") ? 0.4 : 1, oil: h("am") ? 0.5 : 1, yb: h("ysen") ? 0.5 : 1, sl: h("yq") ? 0.3 : 1, df: h("yq") ? 0.7 : 1, st: h("fa") ? 0.4 : 1 }; };
  const YB = (n) => 20 * (n / 28) ** 5; // ээлжийн утас тасралтын тоо — хурдны 5-р зэрэг
  function expOEE(n, a) {
    const m = mul(a), PBT = SH - PL, LA = 38 * m.su + 1.6 * 20 * m.bk, mn = YB(n) * 1.7 * m.yb + 11 * m.li, APT = PBT - LA, sl = Math.min(90 * m.sl, APT - mn);
    const LP = mn + (APT - mn) * (1 - n / N0) + sl * Math.max(0, n - 22) / N0, kq = 8 * (n / 28) ** 2 * m.df + 2 * m.oil + 3.2 * m.st;
    return (PBT - LA - LP - kq / R0 * 60) / PBT;
  }
  const nBest = (a) => { let b = 24, v = -1; for (let n = 24; n <= N0; n++) { const e = expOEE(n, a); if (e > v) { v = e; b = n; } } return { n: b, v }; };
  function bestPkg(n) { const e0 = expOEE(n, []); let best = { a: [], g: 0 }; for (let mk = 1; mk < 32; mk++) { const a = IK.filter((_, i) => mk & (1 << i)); if (costOf(a) > BUD) continue; const g = expOEE(n, a) - e0; if (g > best.g) best = { a, g }; } return best; }
  // алдагдлын мод (ISO 22400-2): PBT → APT → NOT → VOT; L — эквивалент алдагдсан минут
  function calc(log, cl) {
    let pl = 0, la = 0, lp = 0, lq = 0, un = 0;
    log.forEach((e, i) => { const c = cl[i] | 0, b = BK[c]; if (c === 1) pl += e.L; else if (!c) un++; else if (b === 1) la += e.L; else if (b === 2) lp += e.L; else lq += e.L; });
    const PBT = SH - pl, APT = PBT - la, NOT = APT - lp, VOT = NOT - lq, A = APT / PBT, Pp = NOT / Math.max(1e-6, APT), Q = VOT / Math.max(1e-6, NOT);
    return { A, P: Pp, Q, O: A * Pp * Q, TE: A * Pp * Q * PBT / SH, PBT, un };
  }
  const BRK = ["Зүү хугарч, цилиндрийн зүү солих", "Утас тэжээгчийн мотор гацсан", "Шүдэн дамжуулгын холхивч халсан", "Даавуу татагч булны дамар мулталсан"];
  const hm = (t) => { const m = Math.round(T0 + t); return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  function genShift(k, n, a) {
    const r = rng(mix(seed, k)), m = mul(a), seg = [[0, 10, "plan"], [240, 30, "plan"]], occ = [[0, 10], [240, 270]], log = [];
    const place = (d) => { for (let i = 0; i < 60; i++) { const s = 12 + r() * (SH - 14 - d); if (occ.every(([p, q]) => s + d + 1 < p || s > q + 1)) { occ.push([s, s + d]); return s; } } return -1; };
    const pois = (l) => { let c = 0, p = Math.exp(-l), cum = p; const u = r(); while (u > cum && c < 40) { c++; p *= l / c; cum += p; } return c; };
    log.push({ t: 0, txt: `${hm(0)}–${hm(10)} · Ээлж хүлээлцэх хурал (төлөвлөсөн), 10 мин`, c: 1, L: 10 }, { t: 240, txt: `${hm(240)}–${hm(270)} · Хоолны завсарлага, 30 мин`, c: 1, L: 30 });
    const ds = (32 + r() * 12) * m.su, ss = place(ds); if (ss >= 0) { seg.push([ss, ds, "setup"]); log.push({ t: ss, txt: `${hm(ss)}–${hm(ss + ds)} · Утасны партид солих, нягтын тохируулга, ${nf(ds, 0)} мин`, c: 3, L: ds }); }
    const nb = Math.min(3, pois(1.6 * m.bk)); for (let i = 0; i < nb; i++) { const d = 10 + r() * 20, s = place(d), w = BRK[Math.floor(r() * BRK.length)]; if (s < 0) continue; seg.push([s, d, "brk"]); log.push({ t: s, txt: `${hm(s)}–${hm(s + d)} · ${w}, ${nf(d, 0)} мин`, c: 2, L: d }); }
    const dsl = (70 + r() * 40) * m.sl, sl = dsl >= 5 ? place(dsl) : -1; if (sl >= 0) { seg.push([sl, dsl, "slow"]); log.push({ t: sl, txt: `${hm(sl)}–${hm(sl + dsl)} · Утасны чанар муу: хурдыг ${n}→22 эрг/мин бууруулсан, ${nf(dsl, 0)} мин`, c: 5, L: dsl * Math.max(0, n - 22) / N0 }); }
    let yb = 0, ybN = 0, li = 0, liN = 0; const yN = pois(YB(n) * m.yb), lN = Math.round(4 * m.li + r() * 0.6);
    for (let i = 0; i < yN; i++) { const d = 1 + r() * 1.4, s = place(d); if (s >= 0) { seg.push([s, d, "minor"]); yb += d; ybN++; } }
    for (let i = 0; i < lN; i++) { const d = 2.2 + r() * 1.1, s = place(d); if (s >= 0) { seg.push([s, d, "minor"]); li += d; liN++; } }
    seg.sort((p, q) => p[0] - q[0]); const tl = []; let t = 0, la = 0, mn = 0;
    for (const [s, d, st] of seg) { if (s > t) tl.push([t, s, "run"]); tl.push([s, s + d, st]); t = s + d; if (st === "brk" || st === "setup") la += d; if (st === "minor") mn += d; } if (t < SH) tl.push([t, SH, "run"]);
    const runT = SH - PL - la - mn, chr = runT * (1 - n / N0), sLoss = sl >= 0 ? dsl * Math.max(0, n - 22) / N0 : 0, prod = R0 / 60 * (runT - chr - sLoss);
    const kst = 3.2 * (0.85 + 0.3 * r()) * m.st, kdf = 8 * (n / 28) ** 2 * (0.8 + 0.4 * r()) * m.df, koil = 2 * (0.7 + 0.6 * r()) * m.oil;
    log.push({ t: 10.5, txt: `${hm(10)} · Ээлжийн эхний даавуу (тохируулга): ${nf(kst, 1)} кг хаягдал`, c: 7, L: kst / R0 * 60 },
      { t: 1e3, txt: `Ээлжийн нийт · Утас тасарч зогссон ${ybN} удаа, ${nf(yb, 0)} мин`, c: 4, L: yb }, { t: 1e3 + 1, txt: `Ээлжийн нийт · Хөвөн цэвэрлэх зогсолт ${liN} удаа, ${nf(li, 0)} мин`, c: 4, L: li });
    if (n < N0) log.push({ t: 1e3 + 2, txt: `Ээлжийн нийт · ${n} эрг/мин-д ажилласан (паспорт ${N0}), ажлын ${nf(runT, 0)} мин`, c: 5, L: chr });
    log.push({ t: 1e3 + 3, txt: `Чанарын шалгалт · Нүх, дусал зүү (drop stitch): ${nf(kdf, 1)} кг 2-р зэрэг`, c: 6, L: kdf / R0 * 60 }, { t: 1e3 + 4, txt: `Чанарын шалгалт · Тосны толбо: ${nf(koil, 1)} кг`, c: 6, L: koil / R0 * 60 });
    log.sort((p, q) => p.t - q.t);
    const cum = [0]; for (let i = 0; i < tl.length; i++) cum.push(cum[i] + rateOf(tl[i][2], n) * (tl[i][1] - tl[i][0]));
    const sh = { k, n, a: a.slice(), log, tl, cum, prod, good: prod - kst - kdf - koil }; sh.tv = calc(log, log.map((e) => e.c)); return sh;
  }
  const rateOf = (st, n) => (st === "run" ? Rk(n) / 60 : st === "slow" ? Rk(22) / 60 : 0);

  /* ---- 3D: дугуй сүлжмэлийн машин ---- */
  const steel = X.mat("#cbd5e1", { m: 0.8, r: 0.3 }), frame = X.mat("#334155", { m: 0.4, r: 0.5 });
  X.add(X.box(7.6, 0.03, 6.4, "#d6d3d1"), -0.4, 0, 0);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; X.add(X.box(0.16, 1.32, 0.16, frame), MX + 1.35 * Math.cos(a), 0, 1.35 * Math.sin(a)); }
  X.add(X.cyl(1.6, 1.6, 0.12, frame), MX, 1.32, 0);
  const cylG = at(X.g, new T.Group(), MX, 1.44, 0); at(cylG, X.cyl(1.0, 1.0, 0.36, steel));
  const NND = 96, ndIM = imesh(X, boxG(0.014, 0.3, 0.024), X.mat("#e2e8f0", { m: 0.9, r: 0.2 }), NND, cylG);
  for (let i = 0; i < NND; i++) { const a = i / NND * TAU; put(ndIM, i, 1.012 * Math.cos(a), 0.08, 1.012 * Math.sin(a), 0, -a, 0); } ndIM.instanceMatrix.needsUpdate = true;
  at(X.g, new T.Mesh(new T.TorusGeometry(1.1, 0.07, 8, 48), X.mat("#475569", { m: 0.6, r: 0.4 })), MX, 1.68, 0, Math.PI / 2, 0, 0);
  at(X.g, new T.Mesh(new T.TorusGeometry(1.4, 0.03, 6, 48), steel), MX, 2.2, 0, Math.PI / 2, 0, 0);
  at(X.g, new T.Mesh(new T.TorusGeometry(1.95, 0.04, 6, 56), steel), MX, 3.42, 0, Math.PI / 2, 0, 0);
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.3; X.add(X.cyl(0.035, 0.035, 0.88, steel), MX + 1.4 * Math.cos(a), 1.32, 1.4 * Math.sin(a)); }
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 1.2; X.add(X.cyl(0.04, 0.04, 2.1, steel), MX + 1.6 * Math.cos(a), 1.38, 1.6 * Math.sin(a)); }
  const NF = 30, fdIM = imesh(X, boxG(0.07, 0.1, 0.07), X.mat("#0f172a"), NF), cg = new T.CylinderGeometry(0.05, 0.12, 0.34, 10); cg.translate(0, 0.17, 0);
  const coneIM = imesh(X, cg, own(X, "#ffffff", { r: 0.8 }), NF), yarn = pline(X, NF * 2, "#e2e8f0", { seg: true, op: 0.6 }), YC = ["#f8fafc", "#fde68a", "#bfdbfe"];
  for (let i = 0; i < NF; i++) { const a = i / NF * TAU, c = Math.cos(a), s = Math.sin(a); put(fdIM, i, MX + 1.4 * c, 2.2, 1.4 * s); put(coneIM, i, MX + 1.95 * c, 3.45, 1.95 * s); coneIM.setColorAt(i, X.col(YC[i % 3])); yarn.p(i * 2, MX + 1.95 * c, 3.79, 1.95 * s); yarn.p(i * 2 + 1, MX + 1.4 * c, 2.3, 1.4 * s); }
  fdIM.instanceMatrix.needsUpdate = coneIM.instanceMatrix.needsUpdate = true; if (coneIM.instanceColor) coneIM.instanceColor.needsUpdate = true; yarn.n(NF * 2);
  const fc = document.createElement("canvas"); fc.width = fc.height = 256; const fx = fc.getContext("2d"); fx.fillStyle = "#e5e7eb"; fx.fillRect(0, 0, 256, 256); fx.strokeStyle = "#9ca3af"; fx.lineWidth = 2;
  for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 12) { fx.beginPath(); fx.moveTo(x, y); fx.lineTo(x + 6, y + 14); fx.lineTo(x + 12, y); fx.stroke(); }
  const fabT = new T.CanvasTexture(fc); fabT.wrapS = fabT.wrapT = T.RepeatWrapping; fabT.repeat.set(10, 3); fabT.encoding = T.sRGBEncoding;
  X.add(X.cyl(0.95, 0.55, 0.9, own(X, "#ffffff", { map: fabT, side: true, r: 0.9 }), { open: true, seg: 40 }), MX, 0.42, 0);
  const roll = hcyl(X, 1, 1.3, own(X, "#e5e7eb", { r: 0.9 })); at(X.g, roll, MX, 0.26, 0); X.add(X.box(1.6, 0.06, 0.1, frame), MX, 0.08, 0.3);
  const lp = lamp(X, 4); X.add(lp.g, MX + 1.15, 1.44, -1.05);
  const hmi = panel(X, 2.6, 1.6, 1.0, { px: 768 }); X.add(hmi.g, 2.5, 0, 1.3, -0.5);
  X.label("Креел (утасны ороомог)", [MX, 4.05, 0]); X.label("Зүүний цилиндр", [MX + 1.25, 1.75, 1.0]); X.label("Сүлжмэл даавууны хоолой", [MX + 1.0, 0.7, 0.9]); X.label("Андон", [MX + 1.15, 2.95, -1.05]);

  let seed = 1, SHf = null, play = null, cls = [], rev = false, hist = [], spin = 0, sels = [], uiK = -1, sumEl = null;
  const gt = gate(10), LS = { run: 0, slow: 1, minor: 1, brk: 2, setup: 3, plan: -1 }, SC = { run: "#22c55e", plan: "#64748b", brk: "#ef4444", setup: "#3b82f6", minor: "#f59e0b", slow: "#eab308" }, STN = { run: "Ажиллаж байна", slow: "Бууруулсан хурд", minor: "Жижиг зогсолт", brk: "ЭВДРЭЛ", setup: "Тохируулга / сэлгэлт", plan: "Төлөвлөсөн зогсолт" };
  function prodAt(t) { if (!SHf) return 0; const tl = SHf.tl; let i = 0; while (i < tl.length - 1 && tl[i][1] <= t) i++; return SHf.cum[i] + rateOf(tl[i][2], SHf.n) * clamp(t - tl[i][0], 0, tl[i][1] - tl[i][0]); }
  function rollSet() { const kg = play ? prodAt(play.t) : SHf ? SHf.prod : 0, r = 0.12 + 0.14 * Math.sqrt(kg / 200); roll.scale.set(r, 1, r); }
  function hmiDraw() {
    const t = play ? play.t : SHf ? SH : 0, st = play && SHf ? SHf.tl[play.si][2] : "", kg = play ? prodAt(t) : SHf ? SHf.prod : 0;
    hmi.scr.set((g, W, H) => {
      g.fillStyle = "#0b1220"; g.fillRect(0, 0, W, H); txt(g, `ДУГУЙ СҮЛЖМЭЛ 30"×28G · ЭЭЛЖ №${SHf ? SHf.k : "—"} · ${hm(t)}`, 20, 30, { f: F(23, 800), c: "#38bdf8", mw: W - 40 });
      [[`Төлөв: ${play ? STN[st] : SHf ? "Ээлж дууссан" : "Хүлээгдэж байна"}`, st === "brk" ? "#fca5a5" : st === "run" ? "#86efac" : "#fde68a"], [`Хурд: ${play ? Math.round(spin) : 0} эрг/мин (паспорт ${N0})`, "#e2e8f0"],
        [`Үйлдвэрлэсэн: ${nf(kg, 1)} кг · R₀ = ${nf(R0, 1)} кг/ц`, "#e2e8f0"], [SHf && !play ? `OEE ${pct(SHf.tv.O)} % · сайн ${nf(SHf.good, 1)} кг` : "OEE: ээлжийн төгсгөлд", "#e2e8f0"],
        [`Сайжруулалт: ${pkg().map((k) => IMP[k].n).join(", ") || "—"} (${costOf(pkg())}/${BUD} сая ₮)`, costOf(pkg()) > BUD ? "#fca5a5" : "#cbd5e1"]].forEach(([s, c], i) => txt(g, s, 20, 78 + i * 44, { f: F(21, 700), c, mw: W - 40 }));
      g.fillStyle = "#1e293b"; g.fillRect(20, H - 36, W - 40, 16); if (SHf) for (const [a, b, s] of SHf.tl) { if (a > t) break; g.fillStyle = SC[s] || "#22c55e"; g.fillRect(20 + (W - 40) * a / SH, H - 36, Math.max(1, (W - 40) * (Math.min(b, t) - a) / SH), 16); }
    });
  }
  function sumLine() {
    if (!sumEl || !SHf) return; const v = calc(SHf.log, cls), done = cls.filter((c) => c > 0).length;
    sumEl.textContent = `Таны ангиллаар: A ${pct(v.A)} % · P ${pct(v.P)} % · Q ${pct(v.Q)} % · OEE ${pct(v.O)} % (${done}/${cls.length} ангилсан)`;
  }
  function ui() {
    sels = []; sumEl = null; uiK = -1;
    const box = X.ui('<div class="lm-oee" style="display:grid;gap:6px;font-size:13px;line-height:1.35"></div>'), root = (box.querySelector && box.querySelector(".lm-oee")) || box;
    if (!SHf || play) { root.textContent = play ? "Ээлж явагдаж байна… дууссаны дараа үйл явдлын бүртгэл гарна." : "«Ээлж тоглуулах» — үйл явдлын бүртгэл гарч, алдагдал бүрийг ангилна."; return; }
    const h = document.createElement("b"); h.textContent = `Ээлж №${SHf.k}: бүртгэлийн мөр бүрийг зургаан том алдагдлаар ангил`; root.appendChild(h);
    SHf.log.forEach((e, i) => {
      const row = document.createElement("label"); row.style.cssText = "display:grid;gap:3px;padding:5px 0;border-bottom:1px solid rgba(148,163,184,.35)";
      const s = document.createElement("span"); s.textContent = e.txt; row.appendChild(s);
      const sel = document.createElement("select"); sel.style.cssText = "width:100%;min-height:36px;font:inherit";
      CL.forEach((n, j) => { const o = document.createElement("option"); o.value = String(j); o.textContent = n; sel.appendChild(o); });
      sel.value = String(cls[i] | 0); sel.addEventListener("change", () => { cls[i] = clamp(+sel.value | 0, 0, 7); sumLine(); if (P.cv === "par" || P.cv === "apq") setChart(); });
      row.appendChild(sel); root.appendChild(row); sels.push(sel);
    });
    sumEl = document.createElement("div"); sumEl.style.cssText = "font-weight:700;padding-top:4px"; root.appendChild(sumEl); sumLine(); uiK = SHf.k;
  }
  function syncUi() { if (SHf && !play && uiK === SHf.k && sels.length === cls.length) { sels.forEach((s, i) => (s.value = String(cls[i] | 0))); sumLine(); } else ui(); }
  function setChart() {
    X.bars(null); const cv = P.cv;
    if (cv === "rpm") { const a = pkg();
      X.chartCfg({ x: "Хурд n, эрг/мин", y: "Хүлээгдэх OEE, %", type: "line", xr: [24, 32], yr: null, series: [{ n: "Сайжруулалтгүй", c: "#94a3b8" }, { n: "Сонгосон багцтай", c: "#16a34a" }], lines: [{ x: +P.rpm, n: "одоо", c: "#7c3aed" }] });
      const p = [], q = []; for (let n = 24; n <= 32; n += 0.5) { p.push([n, expOEE(n, []) * 100]); q.push([n, expOEE(n, a) * 100]); } X.plotSet(0, p); X.plotSet(1, q); return; }
    X.chartCfg({ x: cv === "hist" ? "Ээлж" : cv === "apq" ? "Үзүүлэлт (таны ангиллаар)" : "Алдагдлын төрөл (таны ангиллаар)", y: cv === "par" ? "эквивалент мин" : "%", type: "line", xr: null, yr: null, series: [], lines: [] });
    if (cv === "hist") { X.bars(hist.map(([k, o]) => [`№${k}`, pct(o), k >= 2 ? "#16a34a" : "#64748b"])); return; }
    if (!SHf || play) return;
    if (cv === "apq") { const v = calc(SHf.log, cls); X.bars([["A", pct(v.A), "#3b82f6"], ["P", pct(v.P), "#f59e0b"], ["Q", pct(v.Q), "#a855f7"], ["OEE", pct(v.O), "#16a34a"], ["TEEP", pct(v.TE), "#0ea5e9"]]); return; }
    const s = new Array(8).fill(0); SHf.log.forEach((e, i) => { const c = cls[i] | 0; if (c !== 1) s[c] += e.L; });
    X.bars(s.map((v, c) => [c ? CL[c].split(" /")[0] : "ангилаагүй", +nf(v, 1), CC[c]]).filter((b, c) => c !== 1 && b[1] > 0).sort((p, q) => q[1] - p[1]));
  }
  function finishShift() {
    play = null; const v = SHf.tv; hist.push([SHf.k, v.O]); if (hist.length > 20) hist.shift(); lp.set(-1);
    X.row([`Ээлж №${SHf.k}`, SHf.n, SHf.a.map((k) => IMP[k].n).join(", ") || "—", pct(v.A), pct(v.P), pct(v.Q), pct(v.O), +nf(SHf.good, 1)]);
    X.note(`Ээлж дууслаа: ${SHf.log.length} мөр бүртгэл — хажуугийн самбарт ангилаад «Ангилал шалгах».`); ui(); hmiDraw(); setChart(); rollSet(); X.step(1);
  }
  function check() {
    const tv = SHf.tv, sv = calc(SHf.log, cls), ok = SHf.log.filter((e, i) => cls[i] === e.c).length, tot = SHf.log.length, n = +P.rpm, a = pkg(), nb = nBest(a), bp = bestPkg(n), g = expOEE(n, a) - expOEE(n, []);
    const base = hist.find((h) => h[0] === 1), lastI = hist.filter((h) => h[0] >= 2).pop(), d = Math.abs(sv.A - tv.A) <= 0.01 && Math.abs(sv.P - tv.P) <= 0.01 && Math.abs(sv.Q - tv.Q) <= 0.01;
    X.row(["Таны ангилал", SHf.n, `${ok}/${tot} зөв${rev ? " (харсан)" : ""}`, pct(sv.A), pct(sv.P), pct(sv.Q), pct(sv.O), "—"]);
    const sc = score([
      [!rev && ok / tot >= 0.9, 30, `Бүртгэлийг зургаан том алдагдлаар ≥ 90 % зөв ангилсан (${ok}/${tot})`],
      [!rev && d, 20, `A, P, Q-ийн задаргаа үнэн утгаас ≤ 1 % (үнэн: ${pct(tv.A)} / ${pct(tv.P)} / ${pct(tv.Q)} %, OEE ${pct(tv.O)} %)`],
      [expOEE(n, a) >= nb.v - 0.005, 15, `Хурд оновчтой: ${n} эрг/мин (хүлээгдэх оновчтой ≈ ${nb.n})`],
      [costOf(a) <= BUD && g >= 0.9 * bp.g - 1e-9, 25, `Сайжруулалтын багц төсөвт (${costOf(a)}/${BUD} сая ₮), OEE-ийн өсөлт ≥ 90 % хамгийн сайнаас (+${nf(g * 100, 1)} / +${nf(bp.g * 100, 1)} нэгж)`],
      [!!(base && lastI && lastI[1] - base[1] >= 0.07), 10, `Сайжруулалттай ээлжийн OEE суурийнхаас ≥ 7 нэгжээр өссөн${base && lastI ? ` (${pct(base[1])} → ${pct(lastI[1])} %)` : " (дараагийн ээлж хийгээгүй)"}`]]);
    X.result(`${sc.html}<p>Хамгийн сайн багц: ${bp.a.map((k) => IMP[k].n).join(" + ") || "—"} (${costOf(bp.a)} сая ₮). Дэлхийн жишиг OEE ≈ 85 %; TEEP = OEE × PBT/${SH} = ${pct(tv.TE)} %.</p>`);
    X.setParam("cv", "apq"); setChart(); X.step(2);
  }
  const I = {
    title: "Машины бүтээмж: дугуй сүлжмэлийн машины OEE, зургаан том алдагдал, сул зогсолтын шалтгаан",
    goal: "Дугуй сүлжмэлийн машины 8 цагийн ээлжийн үйл явдлын бүртгэлийг TPM-ийн зургаан том алдагдлаар (эвдрэл, тохируулга, жижиг зогсолт, хурдны алдагдал, процессын согог, эхлэлийн хаягдал) ангилж, ISO 22400-2-ын алдагдлын модоор бэлэн байдал A, гүйцэтгэл P, чанар Q, OEE ба TEEP-ийг тооцоолж, Парето шинжилгээгээр гол шалтгааныг тодорхойлон, ажлын хурд ба төсөвт багтах сайжруулалтын багцыг сонгож дараагийн ээлжийн үр дүнг харьцуулна.",
    kit: ["Дугуй сүлжмэлийн машин 30\" × 28G, 90 тэжээгч (паспорт 32 эрг/мин)", "Креел, positive тэжээгч, утас тасралтын мэдрэгч", "Ne 30/1 хөвөн утас (19.7 текс), гогцооны урт 2.8 мм", "MES/андон: төлөв, зогсолтын бүртгэл", "Даавуу шалгах ширээ (4 онооны систем)", "Сайжруулалтын төсөв 10 сая ₮"],
    theory: "<p><b>Онолын гарц:</b> R₀ = F·N·ℓ·Tt·n₀·60/10⁹ кг/ц (F — тэжээгч, N — зүү, ℓ — гогцооны урт, мм, Tt — текс, n₀ — паспортын хурд). <b>Алдагдлын мод (ISO 22400-2):</b> төлөвлөсөн ажлын хугацаа PBT = ээлж − төлөвлөсөн зогсолт; APT = PBT − (эвдрэл + тохируулга); NOT = APT − (жижиг зогсолт + хурдны алдагдал); VOT = NOT − (согог + эхлэлийн хаягдал)·60/R₀.</p>" +
      "<p><b>A</b> = APT/PBT, <b>P</b> = NOT/APT = үйлдвэрлэсэн/(R₀·APT), <b>Q</b> = VOT/NOT = сайн/үйлдвэрлэсэн, <b>OEE</b> = A·P·Q = сайн·(60/R₀)/PBT; <b>TEEP</b> = OEE·PBT/календарийн хугацаа. Хурдыг паспортоос бууруулсан нь (1 − n/n₀) хурдны алдагдал; хурдыг өсгөхөд утас тасралт ~n⁵, нүх согог ~n² өснө — оновчтой хурд байна.</p>" +
      "<p><b>Сайжруулалт (TPM):</b> SMED — сэлгэлтийг ~50 % богиносгоно (4 сая ₮); бие даасан засвар AM — эвдрэл −40 %, хөвөн зогсолт −60 % (3 сая ₮); утасны мэдрэгч, тэжээгч — тасралт −50 % (6 сая ₮); утасны орох шалгалт — бууруулсан хурдны хугацаа −70 %, согог −30 % (2 сая ₮); эхний бүтээгдэхүүний шалгалт — эхлэлийн хаягдал −60 % (1 сая ₮). (тоон утгууд — сургалтын)</p>",
    safety: "Цилиндр эргэж байхад хамгаалалтын хаалгыг онгойлгохгүй — хаалганы түгжээ машиныг зогсооно; зүү солих, хөвөн цэвэрлэхдээ машиныг «inch» горимд биш, бүрэн зогсоож түгж; эргэдэг даавуу ороох булны ойролцоо сул хувцас, урт үсийг хамгаал; хөвөн тоос шатамхай — шахсан агаараар үлээхгүй, сорогчоор цэвэрлэ.",
    steps: ["Ээлжийг тоглуулж андон, HMI-ийн төлөвийг ажигла", "Үйл явдлын бүртгэлийг зургаан том алдагдлаар ангил", "A, P, Q, OEE, TEEP-ийг тооцоолж Парето-гоор гол шалтгааныг ол", "Хурд ба төсөвт багтах сайжруулалтын багцыг сонго", "Дараагийн ээлжийг тоглуулж OEE-ийн өөрчлөлтийг харьцуул"],
    params: [
      { k: "rpm", n: "Ажлын хурд (паспорт 32)", u: "эрг/мин", min: 24, max: 32, step: 1, v: 25 },
      { k: "smed", n: "SMED — сэлгэлт богиносгох (4 сая ₮)", bool: true, v: false },
      { k: "am", n: "Бие даасан засвар AM (3 сая ₮)", bool: true, v: false },
      { k: "ysen", n: "Утасны мэдрэгч, positive тэжээгч (6 сая ₮)", bool: true, v: false },
      { k: "yq", n: "Утасны орох чанарын шалгалт (2 сая ₮)", bool: true, v: false },
      { k: "fa", n: "Эхний бүтээгдэхүүний шалгалт (1 сая ₮)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["par", "Алдагдлын Парето"], ["apq", "A, P, Q, OEE, TEEP"], ["rpm", "Хүлээгдэх OEE – хурд"], ["hist", "Ээлжүүдийн OEE"]], v: "par" },
    ],
    actions: [{ k: "run", n: "Ээлж тоглуулах", icon: "play", pri: true }, { k: "check", n: "Ангилал шалгах", icon: "check" }, { k: "reveal", n: "Зөв ангилал харах", icon: "eye" }, { k: "new", n: "Шинэ ээлжийн цуврал", icon: "reset" }],
    chart: { x: "Алдагдлын төрөл", y: "мин", type: "line", series: [{ n: "Алдагдал" }] },
    cols: ["Ээлж", "Хурд, эрг/мин", "Сайжруулалт", "A, %", "P, %", "Q, %", "OEE, %", "Сайн, кг"],
    view: { pos: [1.8, 5.2, 9.8], target: [-0.3, 1.6, 0.2] },
    reset() { seed = newSeed(); SHf = null; play = null; cls = []; rev = false; hist = []; spin = 0; lp.set(-1); rollSet(); ui(); hmiDraw(); setChart(); X.result(null); },
    onParam(k) { setChart(); hmiDraw(); if (k !== "cv") X.step(3); },
    onAction(k) {
      if (k === "new") { if (play) return; seed = (seed * 1664525 + 1013904223) >>> 0; SHf = null; cls = []; rev = false; hist = []; rollSet(); ui(); hmiDraw(); setChart(); X.result(null); return; }
      if (k === "run") { if (play) return; const nk = (SHf ? SHf.k : 0) + 1, want = nk >= 2 ? pkg() : [], over = costOf(want) > BUD;
        if (nk >= 2 && over) X.note(`Төсөв хэтэрсэн (${costOf(want)} / ${BUD} сая ₮) — сайжруулалт хэрэгжээгүй.`, true);
        SHf = genShift(nk, +P.rpm, over ? [] : want); cls = new Array(SHf.log.length).fill(0); rev = false; play = { t: 0, si: 0, st: "" }; ui(); setChart(); X.step(0); if (nk >= 2) X.step(4); return; }
      if (!SHf || play) { X.note("Эхлээд ээлжийг бүрэн тоглуул.", true); return; }
      if (k === "reveal") { cls = SHf.log.map((e) => e.c); rev = true; syncUi(); setChart(); return; }
      if (k === "check") check();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); let tg = 0;
      if (play && SHf) {
        play.t = Math.min(SH, play.t + dt * 40); const tl = SHf.tl; while (play.si < tl.length - 1 && tl[play.si][1] <= play.t) play.si++;
        const st = tl[play.si][2]; tg = st === "run" ? SHf.n : st === "slow" ? 22 : 0; if (st !== play.st) { play.st = st; lp.set(LS[st]); }
        if (gt(dt)) { rollSet(); hmiDraw(); }
        if (play.t >= SH) finishShift();
      }
      spin += (tg - spin) * Math.min(1, dt * 4);
      if (spin > 0.05) { cylG.rotation.y += spin / N0 * 2.2 * dt; fabT.offset.y -= spin / N0 * 0.25 * dt; }
    },
    read() { const s = SHf, v = s ? s.tv : null, a = pkg();
      return [["Ээлж", s ? `№${s.k} (${s.n} эрг/мин)` : "—"], ["Онолын гарц R₀ (32 эрг/мин)", nf(R0, 1), "кг/ц"], ["PBT", v ? nf(v.PBT, 0) : "—", "мин"],
        ["A / P / Q (үнэн)", v && !play ? `${pct(v.A)} / ${pct(v.P)} / ${pct(v.Q)}` : "—", "%"], ["OEE / TEEP (үнэн)", v && !play ? `${pct(v.O)} / ${pct(v.TE)}` : "—", "%"],
        ["Үйлдвэрлэсэн / сайн", s && !play ? `${nf(s.prod, 1)} / ${nf(s.good, 1)}` : "—", "кг"], ["Сонгосон багц", `${a.map((k) => IMP[k].n).join(", ") || "—"} (${costOf(a)}/${BUD} сая ₮)`],
        ["Хүлээгдэх OEE (одоогийн хурд, багц)", pct(expOEE(+P.rpm, a)), "%"]]; },
    busy: () => !!play,
    snap: () => ({ seed, k: SHf ? SHf.k : 0, n: SHf ? SHf.n : 0, a: SHf ? SHf.a.slice() : [], t: play ? Math.round(play.t * 10) / 10 : -1, cls: cls.slice(0, 20), rev, hist: hist.map(([k, o]) => [k, +o.toFixed(4)]) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; hist = Array.isArray(s.hist) ? s.hist.slice(-20).filter(Array.isArray).map(([k, o]) => [clamp(k | 0, 1, 1e4), clamp(fin(+o, 0), 0, 1)]) : [];
      const k = clamp(s.k | 0, 0, 1e4);
      if (!k) { SHf = null; play = null; cls = []; ui(); hmiDraw(); setChart(); rollSet(); return; }
      const n = clamp(Math.round(fin(+s.n, 28)), 24, N0), a = Array.isArray(s.a) ? IK.filter((x) => s.a.includes(x)) : [], wasPlay = !!play;
      if (!SHf || SHf.k !== k || SHf.n !== n || SHf.a.join() !== a.join()) { SHf = genShift(k, n, a); play = null; uiK = -1; }
      cls = SHf.log.map((_, i) => clamp((Array.isArray(s.cls) ? s.cls[i] : 0) | 0, 0, 7)); rev = !!s.rev;
      const t = fin(+s.t, -1); if (t >= 0) { if (!play) play = { t: 0, si: 0, st: "" }; play.t = Math.max(play.t, clamp(t, 0, SH)); } else if (play) { play = null; lp.set(-1); }
      if (!!play !== wasPlay || uiK !== SHf.k) ui(); else syncUi(); hmiDraw(); setChart(); rollSet();
    },
    dispose() { X.ui(""); },
  };
  return I;
};

L.sim("lmach", (X, mode, sub) => (M[mode] || M.sew)(X, sub));
})();
