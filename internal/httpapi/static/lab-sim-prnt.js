/* surgalt.mn — лабораторийн хөдөлгүүр «prnt»: хэвлэл, медиа үйлдвэрлэлийн технологи (ангилал «Хэвлэл, медиа үйлдвэрлэлийн технологи»), 10 горим.
   prepress — эх бэлтгэл: нугалааг алхам алхмаар загварчилж хуудас байрлуулах (8/16/32 хуудас, толгой-толгой), sheetwise / work-and-turn /
              work-and-tumble, saddle stitch-ийн creep ба shingling, нейтрал нягтаар (ND) trapping-ийн чиглэл ба цагаан завсрын магадлал,
              RIP-ийн саарлын түвшин (dpi/lpi)²+1, CTP гадаад хүрдний бичилтийн хугацаа
   sep      — өнгө ялгалт: Юл–Нильсений засвартай Нойгебауэрын CMYK загвар (16 анхдагч), CIELAB гамутын 3D бие, Левенберг–Марквардтаар Lab → CMYK,
              UCR ба GCR, TAC хязгаар, relative / perceptual (хар цэгийн нөхөлт), CIEDE2000, хэвлэлийн хэлбэлзэлд саарлын тогтвортой байдал
   offset   — офсет секц: Уолкер–Фецкогийн бэх шилжилт, Толленаар–Эрнстийн нягт, бэхний галт тэрэгний хугацааны тогтмол, бэх–усны цонх
              (scumming ↔ эмульс), механик (цэгийн тэлэлт) ба оптик (Юл–Нильсен) цэгийн өсөлт, Мюррей–Дэвисийн TVI (ISO 12647-2)
   digital  — дижитал хэвлэл: пьезо inkjet-ийн дуслын байрлалын алдаа (шидэлтийн зай, хурдны хэлбэлзэл), бэхний зарцуулалт мл/м², электрофотографийн
              PIDC ба тонерын масс, хувьсах өгөгдөл (PDF/VT давтагдах объект) — RIP ба хөдөлгүүрийн гүйцэтгэл, офсеттой эргэлтийн цэг
   flexo    — флексо: араа ба repeat, хавтангийн гажилт K = 2π(t − t_суурь), анилокс BCM → нойтон/хуурай хальс → нягт, анилокс/хавтангийн
              шугамын харьцаа (dot dipping), даралт (kiss + мкм) ба TVI
   mat      — хэвлэлийн материал: грамм жин (ISO 536), зузаан ба овор (ISO 534), Кубелка–Мункийн тунгалаг бус байдал (ISO 2471),
              IGT pick (ISO 3783, VVP), бэхний наалдамхайн дараалал ба нойтон-нойтон trapping
   post     — хэвлэлийн дараах: buckle нугалагчийн зогсоолын тохиргоо (roll, Z, gate), нугалаасны клиренс, ширхэгийн чиглэл ба хагарал,
              нугалаасны суваг; наалт хавсаргалт — нурууны өргөн, фрезерлэлт, EVA/PUR хуудас таталт (Н/см), гурван хутгатай тайралт
   pack     — уян сав баглаа боодлын гравюр хэвлэл: хальсны суналт ε = T/(E·t), дулааны тэлэлт → өнгө хоорондын бүртгэлийн алдаа, хоцролттой
              PI бүртгэлийн хяналт, эсийн эзэлхүүн → хуурай давхарга, хатаагчийн үлдэгдэл уусгагч, коронагийн гадаргуугийн энерги
   qc       — чанарын хяналт: сканнердах спектрофотометр, 16 бэхний бүсийн нягт, CIEDE2000, TVI, Preucil trap, саарлын тэнцвэр,
              бэхний түлхүүрийн хаалттай хүрээний залруулга, ISO 12647-2-ийн үйлдвэрлэлийн хэлбэлзлийн статистик
   media    — медиа контент үйлдвэрлэл: редакцын урсгалын дискрет үзэгдлийн симуляц (Пуассон ирэлт, лог-хэвийн үйлчилгээ, c ажилтан), Эрланг C,
              print-first ба digital-first (нэг эх сурвалж), олон сувгийн хувиргалт (rendition), хэвлэлийн хаалтын цаг
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тооцоог мм, мкм, г/м², Н/см, мин-ээр хийнэ.
   Кадр бүрд геометр, материал үүсгэхгүй; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const mnt = (v) => !Number.isFinite(v) ? "—" : Math.abs(v) >= 1e6 ? nf(v / 1e6, 2) + " сая ₮" : grp(v) + " ₮";
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const pickOpt = (v, list, d) => list.includes(String(v)) ? String(v) : d;
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
function Phi(z) { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); }
const mean = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MONO = (px) => `700 ${px}px ui-monospace, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(20); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// мөр бүрийг өргөнд багтаана (measureText) — CanvasTexture-ээс хэтрэхгүй
function fit(c, s, w, px, wt = 700) { let p = px; c.font = F(p, wt); while (p > 16 && c.measureText(s).width > w) { p -= 1; c.font = F(p, wt); } return F(p, wt); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
// bag — хөдөлгүүрийн өөрийн материал, текстурын бүртгэл (солигддог, mesh-д холбогдоогүйг ч dispose-д чөлөөлнө)
function bag(X) {
  const a = [];
  return {
    m(hex, o = {}) { const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 }); if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; } if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; a.push(m); return m; },
    t(cv) { const t = ctex(cv); a.push(t); return t; },
    b(tex, o = {}) { const m = new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: o.side ? T.DoubleSide : T.FrontSide }); if (o.tr) { m.transparent = true; m.opacity = o.op ?? 1; m.depthWrite = false; } if (o.color) m.color = X.col(o.color); a.push(m); return m; },
    k(x) { a.push(x); return x; },
    free() { for (const x of a) x.dispose?.(); a.length = 0; },
  };
}
function plane(X, w, h, m, x, y, z, rx = -Math.PI / 2, par) { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.rotation.x = rx; p.position.set(x, y, z); (par || X.g).add(p); return p; }
// hcyl — хэвтээ цилиндр (тэнхлэг "z" эсвэл "x"), төв нь (x, y, z)
function hcyl(X, r, len, m, x, y, z, ax = "z", par, o = {}) { const g = new T.CylinderGeometry(r, r, len, o.seg || 32, 1, !!o.open); if (ax === "z") g.rotateX(Math.PI / 2); else g.rotateZ(Math.PI / 2); const c = new T.Mesh(g, typeof m === "string" ? X.mat(m, o) : m); c.position.set(x, y, z); (par || X.g).add(c); return c; }
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// урьдчилан хуваарилсан буфертэй шугам (Line): set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), toneMapped: false })); ln.frustumCulled = false; (o.parent || X.g).add(ln);
  return { ln, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}

// заагчийн цохилт: ptr.hit(obj) — сүүлийн даралтын туяагаар объектыг огтолно (uv, instanceId)
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}

/* ---------- колориметр (D50): CIELAB ↔ XYZ, sRGB, CIEDE2000 ---------- */
const WP = [96.422, 100, 82.521], EPS = 216 / 24389, KAP = 24389 / 27;
const fL = (t) => t > EPS ? Math.cbrt(t) : (KAP * t + 16) / 116, fI = (f) => { const f3 = f * f * f; return f3 > EPS ? f3 : (116 * f - 16) / KAP; };
function xyz2lab(x, y, z, o) { const fx = fL(x / WP[0]), fy = fL(y / WP[1]), fz = fL(z / WP[2]); o[0] = 116 * fy - 16; o[1] = 500 * (fx - fy); o[2] = 200 * (fy - fz); return o; }
function lab2xyz(l, a, b, o) { const fy = (l + 16) / 116; o[0] = WP[0] * fI(fy + a / 500); o[1] = WP[1] * fI(fy); o[2] = WP[2] * fI(fy - b / 200); return o; }
const _x3 = [0, 0, 0], _x4 = [0, 0, 0];
// Lab (D50) → шугаман sRGB 0…1 (Брэдфордын дасгалтай матриц) · gam — sRGB гамма
function lab2lin(l, a, b, o) { const q = lab2xyz(l, a, b, _x3), x = q[0] / 100, y = q[1] / 100, z = q[2] / 100;
  o[0] = clamp(3.1338561 * x - 1.6168667 * y - 0.4906146 * z, 0, 1); o[1] = clamp(-0.9787684 * x + 1.9161415 * y + 0.033454 * z, 0, 1); o[2] = clamp(0.0719453 * x - 0.2289914 * y + 1.4052427 * z, 0, 1); return o; }
const gam = (v) => v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
function lab2css(l, a, b) { const o = lab2lin(l, a, b, _x4); return `rgb(${Math.round(gam(o[0]) * 255)},${Math.round(gam(o[1]) * 255)},${Math.round(gam(o[2]) * 255)})`; }
// CIEDE2000 (CIE 142-2001)
function de00(L1, a1, b1, L2, a2, b2) {
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2, C7 = Cm ** 7, G = 0.5 * (1 - Math.sqrt(C7 / (C7 + 6103515625)));
  const a1p = a1 * (1 + G), a2p = a2 * (1 + G), C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h1 = C1p ? (Math.atan2(b1, a1p) + TAU) % TAU : 0, h2 = C2p ? (Math.atan2(b2, a2p) + TAU) % TAU : 0;
  const dL = L2 - L1, dC = C2p - C1p; let dh = 0;
  if (C1p * C2p) { dh = h2 - h1; if (dh > Math.PI) dh -= TAU; else if (dh < -Math.PI) dh += TAU; }
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(dh / 2), Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
  let hm = h1 + h2; if (C1p * C2p) { if (Math.abs(h1 - h2) > Math.PI) hm += hm < TAU ? TAU : -TAU; hm /= 2; }
  const Tt = 1 - 0.17 * Math.cos(hm - 30 * RAD) + 0.24 * Math.cos(2 * hm) + 0.32 * Math.cos(3 * hm + 6 * RAD) - 0.2 * Math.cos(4 * hm - 63 * RAD);
  const dTh = 30 * RAD * Math.exp(-(((hm / RAD - 275) / 25) ** 2)), Cm7 = Cmp ** 7, Rc = 2 * Math.sqrt(Cm7 / (Cm7 + 6103515625));
  const Sl = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), Sc = 1 + 0.045 * Cmp, Sh = 1 + 0.015 * Cmp * Tt, Rt = -Math.sin(2 * dTh) * Rc;
  return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh));
}
const de76 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
// Толленаар–Эрнст: бэхний хальс h (мкм) → нягт D = D∞·(1 − e^(−m·h))
const tollenaar = (h, Dinf, m) => Dinf * (1 - Math.exp(-m * Math.max(0, h)));
// цул нягтаас өнгө: XYZ(D) = XYZ_цаас·(XYZ_цул/XYZ_цаас)^(D/D_ref) — Бэр–Ламбертын хялбарчилсан загвар
function inkLab(paper, solid, ratio, o) {
  const p = lab2xyz(paper[0], paper[1], paper[2], [0, 0, 0]), s = lab2xyz(solid[0], solid[1], solid[2], [0, 0, 0]), r = Math.max(0, ratio);
  return xyz2lab(p[0] * Math.pow(s[0] / p[0], r), p[1] * Math.pow(s[1] / p[1], r), p[2] * Math.pow(s[2] / p[2], r), o);
}

/* ---------- CMYK хэвлэлийн загвар: Юл–Нильсений засвартай Нойгебауэр (XYZ, 16 анхдагч, Демишелийн жин) ----------
   Анхдагчдын Lab — хэвлэлийн нөхцлийн ойролцоо (сургалтын утга): PC1 ~ ISO 12647-2 бүрсэн цаас, PC5 ~ бүрээсгүй, NP ~ ISO 12647-3 сонин.
   mg — механик цэгийн өсөлт (50 %-д), yn — Юл–Нильсений n (оптик өсөлт). */
const COND = {
  pc1: { n: "Бүрсэн цаас (PC1)", mg: 0.07, yn: 1.75, W: [95, 0, -2], C: [55, -37, -50], M: [48, 74, -3], Y: [89, -5, 93], K: [16, 0, 0], R: [47, 68, 48], G: [50, -65, 27], B: [24, 22, -46], CMY: [23, 0, 0], tac: 330 },
  pc5: { n: "Бүрээсгүй цаас (PC5)", mg: 0.1, yn: 2.0, W: [95, 0, -2], C: [60, -26, -44], M: [56, 61, -2], Y: [89, -4, 78], K: [31, 1, 1], R: [54, 58, 30], G: [54, -44, 14], B: [38, 12, -32], CMY: [36, 0, -2], tac: 300 },
  np: { n: "Сонины цаас (ISO 12647-3)", mg: 0.12, yn: 2.2, W: [82, 0, 3], C: [57, -23, -27], M: [54, 44, 2], Y: [78, -3, 58], K: [36, 1, 4], R: [53, 41, 25], G: [53, -27, 12], B: [41, 9, -19], CMY: [40, 0, 2], tac: 240 },
};
function pmodel(key) {
  const cd = COND[key] || COND.pc1, P = [cd.W, cd.C, cd.M, cd.B, cd.Y, cd.G, cd.R, cd.CMY].map((l) => lab2xyz(l[0], l[1], l[2], [0, 0, 0]));
  const kx = lab2xyz(cd.K[0], cd.K[1], cd.K[2], [0, 0, 0]), w = P[0];
  for (let i = 0; i < 8; i++) P.push(P[i].map((v, j) => i ? v * kx[j] / w[j] + 0.006 * w[j] : kx[j])); // K-тэй давхцал: үржвэр + гадаргуугийн ойлт ~0.6 %
  const n = cd.yn, Q = new Float64Array(48); for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) Q[i * 3 + j] = Math.pow(P[i][j] / 100, 1 / n);
  return { key, cd, Q, n, mg: cd.mg };
}
// prn(md, c, m, y, k, out[, механик өсөлт]) → Lab. Индекс: бит 1 = C, 2 = M, 4 = Y, 8 = K
function prn(md, c, m, y, k, out, mg = md.mg) {
  const e = (a) => { a = clamp(fin(a), 0, 1); return clamp(a + 4 * mg * a * (1 - a), 0, 1); };
  const ec = e(c), em = e(m), ey = e(y), ek = e(k), Q = md.Q; let x = 0, yy = 0, z = 0;
  for (let i = 0; i < 16; i++) { const w = (i & 1 ? ec : 1 - ec) * (i & 2 ? em : 1 - em) * (i & 4 ? ey : 1 - ey) * (i & 8 ? ek : 1 - ek); if (w < 1e-10) continue; x += w * Q[i * 3]; yy += w * Q[i * 3 + 1]; z += w * Q[i * 3 + 2]; }
  return xyz2lab(Math.pow(x, md.n) * 100, Math.pow(yy, md.n) * 100, Math.pow(z, md.n) * 100, out);
}
// урвуу: K тогтмол үед Lab-д хамгийн ойр CMY (Левенберг–Марквардт, [0,1] хайрцагт) → [c, m, y, ΔE76]
const _f0 = [0, 0, 0], _f1 = [0, 0, 0];
function invCMY(md, L0, a0, b0, k, g) {
  let v = [clamp(g[0], 0, 1), clamp(g[1], 0, 1), clamp(g[2], 0, 1)], lam = 0.01, err = 1e9; const J = new Float64Array(9);
  for (let it = 0; it < 30; it++) {
    prn(md, v[0], v[1], v[2], k, _f0); const r = [_f0[0] - L0, _f0[1] - a0, _f0[2] - b0]; err = Math.hypot(r[0], r[1], r[2]); if (err < 0.05) break;
    for (let j = 0; j < 3; j++) { const s = v[j] > 0.5 ? -2e-3 : 2e-3; v[j] += s; prn(md, v[0], v[1], v[2], k, _f1); v[j] -= s; for (let i = 0; i < 3; i++) J[i * 3 + j] = (_f1[i] - _f0[i]) / s; }
    const A = new Float64Array(9), gv = [0, 0, 0];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let q = 0; q < 3; q++) s += J[q * 3 + i] * J[q * 3 + j]; A[i * 3 + j] = s; }
    for (let i = 0; i < 3; i++) { let s = 0; for (let q = 0; q < 3; q++) s += J[q * 3 + i] * r[q]; gv[i] = -s; }
    const tr = (A[0] + A[4] + A[8]) / 3 || 1; for (let i = 0; i < 3; i++) A[i * 4] += lam * tr;
    const d = solve3(A, gv); if (!d) break;
    const nv = [clamp(v[0] + d[0], 0, 1), clamp(v[1] + d[1], 0, 1), clamp(v[2] + d[2], 0, 1)];
    prn(md, nv[0], nv[1], nv[2], k, _f1); const ne = Math.hypot(_f1[0] - L0, _f1[1] - a0, _f1[2] - b0);
    if (ne < err) { v = nv; lam = Math.max(1e-4, lam * 0.4); } else { lam *= 4; if (lam > 1e3) break; }
  }
  prn(md, v[0], v[1], v[2], k, _f0); return [v[0], v[1], v[2], Math.hypot(_f0[0] - L0, _f0[1] - a0, _f0[2] - b0)];
}
function solve3(A, b) {
  const d = A[0] * (A[4] * A[8] - A[5] * A[7]) - A[1] * (A[3] * A[8] - A[5] * A[6]) + A[2] * (A[3] * A[7] - A[4] * A[6]); if (!Number.isFinite(d) || Math.abs(d) < 1e-14) return null;
  const s = (c0, c1, c2) => c0[0] * (c1[1] * c2[2] - c1[2] * c2[1]) - c1[0] * (c0[1] * c2[2] - c0[2] * c2[1]) + c2[0] * (c0[1] * c1[2] - c0[2] * c1[1]);
  const c0 = [A[0], A[3], A[6]], c1 = [A[1], A[4], A[7]], c2 = [A[2], A[5], A[8]];
  return [s(b, c1, c2) / d, s(c0, b, c2) / d, s(c0, c1, b) / d];
}
const CMYKC = ["#00a0e3", "#e5007e", "#ffe600", "#1a1a1a"], CMYKN = ["C", "M", "Y", "K"];

const M = {};

/* ======================= prepress — imposition, creep, trapping, RIP, CTP ======================= */
M.prepress = (X) => {
  const P = X.p, B = bag(X);
  const PG = { a4: [210, 297, "A4"], a5: [148, 210, "A5"] }, FOLD = { "8": { c: 2, r: 2, seq: "HV" }, "16": { c: 4, r: 2, seq: "VHV" }, "32": { c: 4, r: 4, seq: "HVHV" } };
  const PRESS = { b2: [530, 740, "B2 (530×740 мм)"], b1: [740, 1050, "B1 (740×1050 мм)"] }, SIG = { sf: 0.025, wo: 0.05, fx: 0.1 }, SGN = { sf: "Хуудсан офсет", wo: "Ороомгийн офсет", fx: "Флексо" };
  const STY = { sw: "Sheetwise (2 хавтангийн иж)", wt: "Work-and-turn", wtb: "Work-and-tumble" }, RUN = 5000;
  const ND = [0.61, 0.76, 0.16, 1.7]; // нейтрал нягт (C, M, Y, K цул) — Adobe-ийн анхдагч утга
  const TRP = [
    { n: "Шар лого (Y) / цэнхэр дэвсгэр (C)", fg: [0, 0, 1, 0], bg: [1, 0, 0, 0] },
    { n: "Улаан гарчиг (M+Y) / ногоон дэвсгэр (C+Y)", fg: [0, 1, 1, 0], bg: [1, 0, 1, 0] },
    { n: "Ягаан тууз (M) / цэнхэр дэвсгэр (C)", fg: [0, 1, 0, 0], bg: [1, 0, 0, 0] },
    { n: "Хар текст (K) / шар дэвсгэр (Y)", fg: [0, 0, 0, 1], bg: [0, 0, 1, 0], op: true },
  ];
  let seed = 1, imp = null, cr = null, trp = null, rip = null, ctp = null, job = null, prog = 0, graded = false;
  const gp = gate(8), nd = (v) => v.reduce((s, a, i) => s + a * ND[i], 0);

  /* ---- 3D: CTP (гадаад хүрд), гэрлийн ширээ, creep-ийн загвар, RIP дэлгэц ---- */
  const CX = -4.9, CZ = -0.9, DY = 2.05, DL = 3.4, DR = 0.55;
  X.add(X.rbox(4.4, 1.45, 2.3, 0.08, "#cbd5e1", { r: 0.5 }), CX, 0, CZ); X.add(X.box(4.4, 0.06, 2.3, "#64748b"), CX, 1.45, CZ);
  for (const s of [-1, 1]) X.add(X.box(0.16, 1.15, 1.1, "#475569", { m: 0.4 }), CX + s * (DL / 2 + 0.12), 1.5, CZ);
  const drum = hcyl(X, DR, DL, "#94a3b8", CX, DY, CZ, "x", null, { m: 0.85, r: 0.25 });
  const [pcv, pc] = canvas(1024, 512), ptex = B.t(pcv), plateM = B.b(ptex);
  const plate = hcyl(X, DR + 0.012, DL * 0.86, plateM, 0, 0, 0, "x", drum, { open: true, seg: 48 });
  X.add(X.box(DL + 0.3, 0.07, 0.08, "#334155", { m: 0.6 }), CX, 1.92, CZ - 0.85);
  const head = X.add(X.rbox(0.34, 0.3, 0.3, 0.04, "#1e293b"), CX - DL / 2, 1.85, CZ - 0.78);
  const beam = hcyl(X, 0.012, 0.42, B.m("#ef4444", { e: "#ef4444", ei: 2 }), 0, 0.2, 0.3, "z", head); beam.visible = false;
  X.tag(drum, "Термал CTP-ийн гадаад хүрд (830 нм лазер, олон сувагт толгой)");
  // гэрлийн ширээ: нүүр ба ар тал (хуудасны бүдүүвч)
  const LT = new T.Group(); X.add(LT, 2.9, 0, -0.6);
  LT.add(X.box(7.0, 0.85, 2.7, "#e2e8f0", { r: 0.6 }));
  const top = new T.Group(); top.position.set(0, 1.32, 0); top.rotation.x = 0.32; LT.add(top); const sup = X.box(7.0, 0.5, 0.3, "#cbd5e1"); sup.position.set(0, 0.85, -1.1); LT.add(sup);
  top.add(X.box(7.0, 0.06, 2.6, "#f8fafc", { e: "#f1f5f9", ei: 0.35 }));
  const SC = [0, 1].map(() => { const [cv, c] = canvas(1024, 724); const t = B.t(cv); return { cv, c, t }; });
  const sheets = SC.map((s, i) => plane(X, 3.2, 2.26, B.b(s.t), i ? 1.7 : -1.7, 0.07, 0, -Math.PI / 2, top));
  const lblS = [X.label("Нүүр тал", [1.2, 2.7, -0.5]), X.label("Ар тал", [4.6, 2.7, -0.5])];
  // creep: нийлүүлсэн хоёр нүүртүүдийн огтлол (×15 томруулсан)
  const NLF = 64, lf = imesh(X, new T.BoxGeometry(1, 1, 1), B.m("#fafaf9", { r: 0.9 }), NLF); lf.position.set(-3.6, 0, 2.3);
  const trimL = X.add(X.box(0.02, 0.9, 1.0, "#ef4444", { op: 0.55 }), -1.25, 0, 2.3); X.label("Creep (зузаан ×15)", [-2.6, 1.15, 2.3]);
  const mon = stand(X, 2.6, 1.45, 0.5); X.add(mon.g, -1.6, 0, -2.7);

  function impose() {
    const f = FOLD[P.fold] || FOLD["16"], nc = f.c, nr = f.r, cells = [];
    for (let y = 0; y < nr; y++) for (let x = 0; x < nc; x++) cells.push({ x0: x, y0: y, x, y, z: 0, up: 1, fy: 0 });
    let w = nc, h = nr, H = 1;
    for (const s of f.seq) {
      for (const p of cells) {
        if (s === "V" && p.x >= w / 2) { p.x = w - 1 - p.x; p.z = 2 * H - 1 - p.z; p.up ^= 1; }
        else if (s === "H" && p.y >= h / 2) { p.y = h - 1 - p.y; p.z = 2 * H - 1 - p.z; p.up ^= 1; p.fy ^= 1; }
      }
      if (s === "V") w /= 2; else h /= 2; H *= 2;
    }
    // сүүлийн нугалаа V — нуруу баруун талд тул хурааснаа эргүүлж уншина: доод давхрын доод нүүр = 1-р хуудас
    for (const p of cells) { const dn = 2 * p.z + 1, upn = 2 * p.z + 2; p.front = p.up ? upn : dn; p.back = p.up ? dn : upn; p.inv = p.fy; }
    const [pw, ph] = PG[P.fmt] || PG.a4, gw = pw + 6, gh = ph + 6, Wm = nc * gw * (P.style === "wt" ? 2 : 1) + 20, Hm = nr * gh * (P.style === "wtb" ? 2 : 1) + 30;
    const pr = PRESS[P.press] || PRESS.b1, fits = (Wm <= pr[1] && Hm <= pr[0]) || (Wm <= pr[0] && Hm <= pr[1]);
    const pp = nc * nr * 2, pages = +P.pages, nsig = Math.ceil(pages / pp), blank = nsig * pp - pages, two = P.style !== "sw";
    const sheetsSig = (two ? RUN / 2 : RUN) * 1.03 + (two ? 150 : 300), plates = nsig * (two ? 4 : 8), mr = nsig * (two ? 1 : 2);
    imp = { nc, nr, cells, pp, Wm, Hm, fits, nsig, blank, plates, mr, sheets: nsig * sheetsSig, impr: nsig * (two ? RUN : 2 * RUN) };
  }
  function drawSheet(c, W, H, side) {
    c.fillStyle = "#f8f7f2"; c.fillRect(0, 0, W, H); if (!imp) return;
    const [pw, ph] = PG[P.fmt] || PG.a4, gw = pw + 6, gh = ph + 6, s = Math.min((W - 24) / imp.Wm, (H - 24) / imp.Hm), ox = (W - imp.Wm * s) / 2, oy = (H - imp.Hm * s) / 2;
    c.fillStyle = "#cbd5e1"; c.fillRect(ox, oy + (imp.Hm - 12) * s, imp.Wm * s, 12 * s); txt(c, "гриппер ▼", ox + 8, oy + (imp.Hm - 6) * s, { f: F(18), c: "#334155" });
    for (let i = 0; i < 24; i++) { c.fillStyle = CMYKC[i % 4]; c.globalAlpha = i % 8 < 4 ? 1 : 0.5; c.fillRect(ox + (10 + i * (imp.Wm - 20) / 24) * s, oy + 3 * s, (imp.Wm - 20) / 24 * s - 1, 6 * s); } c.globalAlpha = 1;
    const reg = (x, y) => { c.strokeStyle = "#111"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.moveTo(x - 15, y); c.lineTo(x + 15, y); c.moveTo(x, y - 15); c.lineTo(x, y + 15); c.stroke(); };
    reg(ox + 5 * s, oy + imp.Hm * s / 2); reg(ox + (imp.Wm - 5) * s, oy + imp.Hm * s / 2);
    const two = P.style === "wt" ? [[0, 0], [1, 0]] : P.style === "wtb" ? [[0, 0], [0, 1]] : [[0, 0]];
    two.forEach(([hx, hy], k) => {
      const sd = two.length > 1 ? k : side, rot = P.style === "wtb" && k === 1;
      for (const p of imp.cells) {
        const cx = sd ? imp.nc - 1 - p.x0 : p.x0, ry = imp.nr - 1 - p.y0, X0 = ox + (10 + (hx * imp.nc + cx) * gw + 3) * s, Y0 = oy + (13 + (hy * imp.nr + (rot ? imp.nr - 1 - ry : ry)) * gh + 3) * s;
        const inv = rot ? !p.inv : !!p.inv, n = sd ? p.back : p.front, cr0 = cr && P.shingle && P.bind === "saddle" ? (cr.list[Math.min(cr.list.length - 1, Math.floor((Math.min(n, imp.pp + 1 - n) - 1) / 2))] || 0) : 0;
        c.fillStyle = sd ? "#eef2ff" : "#ffffff"; c.fillRect(X0, Y0, pw * s, ph * s); c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.strokeRect(X0, Y0, pw * s, ph * s);
        c.fillStyle = "#1d4ed8"; c.fillRect(X0 + 4, inv ? Y0 + ph * s - 12 : Y0 + 4, pw * s - 8, 8);
        c.save(); c.translate(X0 + pw * s / 2, Y0 + ph * s / 2); if (inv) c.rotate(Math.PI); txt(c, String(n), 0, -6, { f: F(Math.max(26, Math.min(60, ph * s * 0.32)), 800), a: "center", c: "#0f172a" });
        if (cr0 > 0) txt(c, `↔ ${nf(cr0, 2)} мм`, 0, ph * s * 0.28, { f: F(18), a: "center", c: "#b91c1c" }); c.restore();
      }
      c.setLineDash([10, 8]); c.strokeStyle = "#ef4444"; c.lineWidth = 2;
      for (let i = 1; i < imp.nc; i++) { const x = ox + (10 + (hx * imp.nc + i) * gw) * s; c.beginPath(); c.moveTo(x, oy + (13 + hy * imp.nr * gh) * s); c.lineTo(x, oy + (13 + (hy + 1) * imp.nr * gh) * s); c.stroke(); }
      for (let j = 1; j < imp.nr; j++) { const y = oy + (13 + (hy * imp.nr + j) * gh) * s; c.beginPath(); c.moveTo(ox + (10 + hx * imp.nc * gw) * s, y); c.lineTo(ox + (10 + (hx + 1) * imp.nc * gw) * s, y); c.stroke(); }
      c.setLineDash([]);
    });
    if (!imp.fits) { c.fillStyle = "rgba(220,38,38,0.85)"; rr(c, W / 2 - 300, H / 2 - 34, 600, 68, 12); c.fill(); txt(c, "Хэвлэлийн машинд багтахгүй!", W / 2, H / 2, { f: F(30, 800), a: "center", c: "#fff" }); }
  }
  function drawSheets() { drawSheet(SC[0].c, 1024, 724, 0); SC[0].t.needsUpdate = true; drawSheet(SC[1].c, 1024, 724, 1); SC[1].t.needsUpdate = true; const one = P.style !== "sw"; lblS[0].set(one ? "Нэг хавтан: нүүр + ар" : "Нүүр тал (хавтан A)"); lblS[1].set(one ? "Эргүүлж хэвлэсний дараа" : "Ар тал (хавтан B)"); }
  function drawPlate(pr) {
    const c = pc, W = 1024, H = 512; c.fillStyle = "#4f8a8b"; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.rect(0, 0, W, H * pr); c.clip(); c.globalAlpha = 0.85; c.translate(W / 2, H / 2); c.rotate(Math.PI / 2); c.drawImage(SC[0].cv, -H / 2, -W / 2, H, W); c.restore();
    if (pr > 0 && pr < 1) { c.fillStyle = "#ef4444"; c.fillRect(0, H * pr - 3, W, 6); } ptex.needsUpdate = true;
  }
  function doCreep() {
    const t = +P.cal / 1000, pages = +P.pages, saddle = P.bind === "saddle", bif = saddle ? Math.ceil(pages / 4) : (imp ? imp.pp / 4 : 4), list = [];
    for (let j = 0; j < bif; j++) list.push(j * t);
    const mx = list[list.length - 1] || 0, grind = saddle ? 0 : 3; cr = { list, mx, bif, grind, t, saddle };
    const n = Math.min(NLF, bif * 2), th = Math.max(0.006, t * 0.15), pwd = 1.6; let k = 0;
    for (let j = 0; j < bif && k < n; j++) { const ex = list[j] * 0.15, y = 0.05 + (bif * 2 - 1 - j) * th; put(lf, k++, pwd / 2 + ex / 2, y, 0, pwd + ex, th * 0.85, 0.9); }
    for (let j = bif - 1; j >= 0 && k < n; j--) { const ex = list[j] * 0.15, y = 0.05 + j * th; put(lf, k++, pwd / 2 + ex / 2, y, 0, pwd + ex, th * 0.85, 0.9); }
    for (; k < NLF; k++) hide(lf, k); lf.instanceMatrix.needsUpdate = true; trimL.position.x = -3.6 + pwd - 0.04; trimL.scale.y = Math.max(0.2, bif * 2 * th + 0.1) / 0.9;
  }
  function doTrap() {
    const sg = SIG[P.reg] * (P.style === "wtb" ? 1.4 : 1), w = +P.trap, wreq = 2.576 * Math.SQRT2 * sg;
    trp = TRP.map((t) => { const a = nd(t.fg), b = nd(t.bg), type = t.op ? "давхарлах (overprint)" : Math.abs(a - b) < 0.1 ? "төвийн шугам" : a < b ? "тэлэх (spread)" : "агшаах (choke)";
      const pg = t.op ? 0 : (1 - Phi(w / (Math.SQRT2 * sg))) * 100, vis = !t.op && w > Math.max(0.25, 2 * wreq); return { n: t.n, a, b, type, pg, vis, ok: t.op || (pg <= 0.5 && !vis) }; });
    trp.sg = sg; trp.wreq = wreq;
  }
  function doRip() {
    const lpi = +P.lpi, dpi = +P.dpi, lv = Math.min(256, (dpi / lpi) ** 2 + 1), cell = 25.4 / lpi * 1000, dot1 = (lpi / dpi) ** 2 * 100;
    const Wm = imp ? imp.Wm : 900, Hm = imp ? imp.Hm : 640, bytes = (Wm / 25.4 * dpi) * (Hm / 25.4 * dpi) / 8 * 4, axis = Math.max(Wm, Hm) + 20;
    const ch = 64, rpm = 900, rev = axis / 25.4 * dpi / ch, texp = rev / (rpm / 60), pph = 3600 / (texp + 75);
    rip = { lpi, dpi, lv, cell, dot1, bytes, texp, pph, band: lv < 150 };
  }
  function drawMon() {
    mon.scr.set((c, W, H) => {
      txt(c, "RIP · Adobe PDF Print Engine (сургалт)", 24, 34, { f: F(28, 800), c: "#93c5fd" });
      if (!rip) { txt(c, "RIP хийгдээгүй", W / 2, H / 2, { f: F(34), a: "center", c: "#64748b" }); return; }
      const L2 = [`Растр: AM ${rip.lpi} lpi, ${rip.dpi} dpi`, `Нүдний хэмжээ ${nf(rip.cell, 0)} мкм · 1 пиксел = ${nf(rip.dot1, 2)} %`, `Саарлын түвшин: ${Math.round(rip.lv)}${rip.band ? "  ← шатлал харагдана" : ""}`,
        `1 битийн өгөгдөл (4 өнгө): ${nf(rip.bytes / 2 ** 30, 2)} ГБ`, `CTP бичилт: ${nf(rip.texp, 0)} с/хавтан · ${nf(rip.pph, 1)} хавтан/цаг`];
      L2.forEach((s, i) => txt(c, s, 24, 92 + i * 52, { f: fit(c, s, W - 300, 26), c: i === 2 && rip.band ? "#fca5a5" : "#e2e8f0" }));
      const cx = W - 140, cy = H - 150, ang = [[15, 0], [75, 1], [0, 2], [45, 3]];
      for (const [a, i] of ang) { c.strokeStyle = CMYKC[i] === "#1a1a1a" ? "#e2e8f0" : CMYKC[i]; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - Math.cos(a * RAD) * 110, cy + Math.sin(a * RAD) * 110); c.lineTo(cx + Math.cos(a * RAD) * 110, cy - Math.sin(a * RAD) * 110); c.stroke(); txt(c, `${CMYKN[i]} ${a}°`, cx + Math.cos(a * RAD) * 118, cy - Math.sin(a * RAD) * 118 - 4, { f: F(18), c: "#e2e8f0", a: "center" }); }
    });
  }
  function setChart() {
    if (P.cv === "trap") {
      const lines = [{ x: +P.trap, n: "Сонгосон trap", c: "#dc2626" }, { y: 0.5, n: "0.5 %", c: "#16a34a" }];
      X.chartCfg({ x: "Trap-ийн өргөн, мм", y: "Цагаан завсрын магадлал, %", type: "line", series: Object.keys(SIG).map((k, i) => ({ n: SGN[k], c: ["#2563eb", "#f59e0b", "#a855f7"][i] })), xr: [0, 0.4], yr: [0, 50], lines });
      Object.keys(SIG).forEach((k, i) => { const pts = []; for (let w = 0; w <= 0.4001; w += 0.01) pts.push([+w.toFixed(2), +((1 - Phi(w / (Math.SQRT2 * SIG[k]))) * 100).toFixed(3)]); X.plotSet(i, pts); });
    } else {
      X.chartCfg({ x: "Хоёр нүүрт (гаднаас дотогш)", y: "Creep, мм", type: "both", series: [{ n: "Creep (түлхэлт)", c: "#2563eb" }, { n: "Shingling-ийн дараах үлдэгдэл", c: "#16a34a" }], xr: null, yr: null, lines: [{ y: 3, n: "Гадна захын нөөц 3 мм", c: "#dc2626" }] });
      if (cr) { X.plotSet(0, cr.list.map((v, j) => [j + 1, +v.toFixed(3)])); X.plotSet(1, cr.list.map((v, j) => [j + 1, P.shingle ? 0 : +v.toFixed(3)])); } else X.plotClear();
    }
  }
  function grade() {
    if (!imp || !cr || !trp || !rip || !ctp?.done) { X.note("Эхлээд байрлуулалт, creep, trapping, RIP, CTP-г бүгдийг гүйцэтгэнэ үү", true); return; }
    let sc = 100; const m = [];
    if (!imp.fits) { sc -= 30; m.push("хуудас машинд багтахгүй"); }
    if (imp.blank) { sc -= 10; m.push(`${imp.blank} хоосон хуудас`); }
    if (P.bind === "saddle" && cr.mx > 0.3 && !P.shingle) { sc -= 20; m.push("shingling хийгээгүй"); }
    if (P.bind === "saddle" && +P.pages > 96) { sc -= 10; m.push("saddle stitch-д хэт олон хуудас (> 96)"); }
    const bad = trp.filter((t) => !t.ok).length; if (bad) { sc -= 8 * bad; m.push(`${bad} хос trapping тохиромжгүй`); }
    if (rip.band) { sc -= 10; m.push("саарлын түвшин < 150"); }
    sc = Math.max(0, sc); graded = true; X.step(5);
    X.result(`<b>Эх бэлтгэлийн үнэлгээ: ${sc}/100.</b> ${imp.nsig} хэсэг (${imp.pp} хуудастай), ${STY[P.style]}: ${imp.plates} хавтан, ${imp.mr} тохируулга, ${grp(imp.sheets)} хуудас цаас (${RUN} хувь, 3 % + тохируулгын гарз). Creep ${nf(cr.mx, 2)} мм, trap ${nf(+P.trap, 2)} мм (шаардлага ≥ ${nf(trp.wreq, 3)} мм), ${Math.round(rip.lv)} саарлын түвшин, CTP ${nf(rip.texp, 0)} с/хавтан. ${m.length ? "Засах: " + m.join("; ") + "." : "Бүх шалгуур хангагдсан."}`);
  }

  return {
    title: "Хэвлэлийн эх бэлтгэл: хуудас байрлуулалт (imposition), creep, trapping, RIP ба CTP хавтан",
    goal: "Нугалааны схемийг алхам алхмаар загварчилж <b>8/16/32 хуудасны</b> хэсгийн хуудас байрлуулалт гаргах; <b>sheetwise, work-and-turn, work-and-tumble</b>-ийн хавтан, цаас, тохируулгыг харьцуулах; saddle stitch-ийн <b>creep</b>-ийг тооцож shingling оруулах; нейтрал нягтаар <b>trapping</b>-ийн чиглэл, өргөнийг сонгох; RIP-ийн растр ба <b>CTP</b> бичилтийн хугацааг тооцох.",
    kit: ["Imposition программ (сургалтын)", "RIP (PDF-ээс 1 битийн TIFF)", "Термал CTP — гадаад хүрд, 64 сувагт 830 нм лазер толгой", "Позитив термал хавтан", "Гэрлийн ширээ, нугалааны загвар (dummy)", "Микрометр (цаасны зузаан)"],
    theory: "<p><b>Imposition:</b> хуудсыг нугалаа бүрээр хагасаар нугалахад давхаргын дараалал z′ = 2H − 1 − z, нүүр солигдоно; хөндлөн (H) нугалаа хуудсыг 180° эргүүлнэ (толгой-толгой). Эцсийн овоолгыг уншихад давхарга бүрийн хоёр нүүр дараалсан хуудас болно — иймээс нэг талын зэрэгцээ хоёр хуудасны нийлбэр = хэсгийн хуудасны тоо + 1. <b>Work-and-turn</b>: нэг хавтанд хоёр тал, хуудсыг хажуу тийш эргүүлнэ (нэг гриппер); <b>work-and-tumble</b>: толгой-сүүлээр эргүүлж гриппер солигдоно → бүртгэлийн хазайлт өснө.</p>" +
      "<p><b>Creep (saddle stitch):</b> гаднаас j-р хоёр нүүрт гадна тийш c<sub>j</sub> ≈ j·t (t — цаасны зузаан) түлхэгдэнэ; shingling — тухайн хуудасны агуулгыг нуруу руу c<sub>j</sub>-ээр шилжүүлнэ. Наалт хавсаргалтад хэсгүүд давхцахгүй тул creep бага, харин нурууг 3 мм фрезерлэнэ.</p>" +
      "<p><b>Trapping:</b> нейтрал нягт ND (C 0.61, M 0.76, Y 0.16, K 1.70) бага өнгө өндөр өнгө рүү тэлнэ; ND ойролцоо бол төвийн шугам; хар нь давхарлана. Хоёр хавтан тус бүр σ хазайлттай бол харьцангуй хазайлт √2·σ, цагаан завсрын магадлал P = 1 − Φ(w / (√2σ)); P ≤ 0.5 %-д w ≥ 2.576·√2·σ.</p>" +
      "<p><b>RIP:</b> AM растрын саарлын түвшин N = (dpi/lpi)² + 1 (PostScript-д ≤ 256); өнцөг C 15°, M 75°, Y 0°, K 45° (муаре багасгах). <b>CTP:</b> эргэлтийн тоо = (тэнхлэгийн урт / 25.4)·dpi / сувгийн тоо, хугацаа = эргэлт / (rpm/60). Машины бүртгэлийн σ-ийн утгууд — сургалтын.</p>",
    safety: "CTP-ийн лазер 4-р ангиллын (830 нм, үл үзэгдэх) — хаалт, түгжээг бүү тойруул; хавтангийн ирмэг хурц, хоёр гараар барина; хавтан угаагч, хөгжүүлэгчийн уусмалтай ажиллахдаа бээлий, нүдний шил; хаягдал химийг тусгай саванд цуглуулна.",
    steps: ["Нугалааны схем, хэмжээ, хавсаргалтын аргыг сонгож хуудас байрлуулна", "Хэвлэх арга ба машины хэмжээгээр хавтан, цаас, тохируулгыг тооцно", "Creep-ийг тооцож shingling-ийн шийдвэр гаргана", "Өнгөний хосуудын trapping-ийн чиглэл ба өргөнийг шалгана", "RIP-ийн растр (lpi, dpi), саарлын түвшинг тогтооно", "CTP-д хавтан бичиж бүх шалгуураар дүгнэнэ"],
    params: [
      { k: "fold", n: "Хэсгийн хуудас (нугалааны схем)", opts: [["8", "8 хуудас (2 нугалаа)"], ["16", "16 хуудас (3 нугалаа)"], ["32", "32 хуудас (4 нугалаа)"]], v: "16" },
      { k: "fmt", n: "Хуудасны хэмжээ", opts: [["a4", "A4 (210×297)"], ["a5", "A5 (148×210)"]], v: "a4" },
      { k: "bind", n: "Хавсаргалт", opts: [["saddle", "Үдээс (saddle stitch)"], ["perfect", "Наалт (perfect binding)"]], v: "saddle" },
      { k: "pages", n: "Номын нийт хуудас", min: 16, max: 128, step: 8, v: 48 },
      { k: "cal", n: "Цаасны зузаан", u: "мкм", min: 60, max: 200, step: 5, v: 100 },
      { k: "style", n: "Хэвлэх арга", opts: [["sw", STY.sw], ["wt", STY.wt], ["wtb", STY.wtb]], v: "sw" },
      { k: "press", n: "Хэвлэлийн машин", opts: [["b1", PRESS.b1[2]], ["b2", PRESS.b2[2]]], v: "b1" },
      { k: "reg", n: "Бүртгэлийн хазайлт (σ)", opts: [["sf", "Хуудсан офсет σ 0.025 мм"], ["wo", "Ороомгийн офсет σ 0.05 мм"], ["fx", "Флексо σ 0.10 мм"]], v: "sf" },
      { k: "trap", n: "Trap-ийн өргөн", u: "мм", min: 0, max: 0.4, step: 0.01, v: 0.05 },
      { k: "lpi", n: "Растрын шугам", u: "lpi", min: 100, max: 200, step: 5, v: 175 },
      { k: "dpi", n: "CTP нягтрал", opts: [["1200", "1200 dpi"], ["2400", "2400 dpi"], ["2540", "2540 dpi"], ["3200", "3200 dpi"]], v: "2400" },
      { k: "shingle", n: "Shingling (creep-ийн нөхөлт)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["creep", "Creep хоёр нүүрт тус бүрээр"], ["trap", "Trap → цагаан завсрын магадлал"]], v: "creep" },
    ],
    actions: [{ k: "imp", n: "Хуудас байрлуулах", pri: true, icon: "board" }, { k: "creep", n: "Creep тооцох", icon: "info" }, { k: "trap", n: "Trapping шалгах", icon: "eye" }, { k: "rip", n: "RIP боловсруулах", icon: "zap" }, { k: "ctp", n: "CTP-д бичих", icon: "play" }, { k: "grade", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Хоёр нүүрт", y: "Creep, мм", type: "both", series: [{ n: "Creep" }, { n: "Үлдэгдэл" }] },
    cols: ["Алхам", "Тохиргоо", "Тоо", "Үр дүн"],
    view: { pos: [0, 7.6, 12.6], target: [0, 1.1, -0.4] },
    reset() { seed = newSeed(); imp = cr = trp = rip = ctp = job = null; prog = 0; graded = false; impose(); doCreep(); cr = null; drawSheets(); drawPlate(0); drawMon(); beam.visible = false; head.position.x = CX - DL / 2; setChart(); X.result(null); },
    onParam(k) {
      if (["fold", "fmt", "style", "press", "pages", "bind", "cal", "shingle"].includes(k)) { impose(); if (cr || k === "cal" || k === "pages" || k === "bind") doCreep(); drawSheets(); if (!job) drawPlate(ctp?.done ? 1 : 0); if (rip) { doRip(); drawMon(); } }
      if ((k === "trap" || k === "reg" || k === "style") && trp) doTrap();
      if ((k === "lpi" || k === "dpi") && rip) { doRip(); drawMon(); }
      setChart();
    },
    onAction(k) {
      if (k === "imp") { impose(); drawSheets(); X.step(0); X.step(1);
        X.row(["Байрлуулалт", `${P.fold} х., ${PG[P.fmt][2]}, ${STY[P.style]}`, imp.nsig, `${Math.round(imp.Wm)}×${Math.round(imp.Hm)} мм ${imp.fits ? "багтана" : "БАГТАХГҮЙ"}; ${imp.plates} хавтан, ${grp(imp.sheets)} хуудас`]);
        X.result(`<b>Imposition:</b> ${imp.nc}×${imp.nr} хуудас нэг талд, нугалааны дараалал ${FOLD[P.fold].seq.split("").map((s) => s === "V" ? "босоо" : "хөндлөн").join(" → ")}. Давхарга бүрийн хоёр нүүр дараалсан хуудас (жишээ: ${imp.cells[0].front}/${imp.cells[0].back}), зэрэгцээ хоёр хуудасны нийлбэр ${imp.pp + 1}. Хавтгай хэмжээ ${Math.round(imp.Wm)}×${Math.round(imp.Hm)} мм → ${PRESS[P.press][2]}: <b>${imp.fits ? "багтана" : "багтахгүй"}</b>. ${imp.blank ? `${imp.blank} хоосон хуудас үлдэнэ — хуудасны тоог ${imp.pp}-ийн үржвэр болго.` : ""}`); }
      else if (k === "creep") { doCreep(); drawSheets(); X.step(2); X.setParam("cv", "creep"); setChart();
        X.row(["Creep", `${cr.saddle ? "үдээс" : "наалт"}, t ${P.cal} мкм`, cr.bif, `хамгийн дотор ${nf(cr.mx, 2)} мм${cr.grind ? `, фрезер ${cr.grind} мм` : ""}${P.shingle ? ", shingling хийсэн" : ""}`]);
        X.result(`<b>Creep:</b> ${cr.bif} хоёр нүүрт, хамгийн дотор талынх нь ${nf(cr.mx, 2)} мм гадагш түлхэгдэнэ (c = (n − 1)·t). ${cr.mx > 0.3 && cr.saddle ? (P.shingle ? "Shingling-ээр агуулгыг нуруу руу шилжүүлсэн — гадна захын зай жигд." : "Shingling хийхгүй бол дотор хуудасны гадна захын зай " + nf(cr.mx, 2) + " мм-ээр багасна.") : "Creep бага — нөхөлт шаардлагагүй."}`); }
      else if (k === "trap") { doTrap(); X.step(3); X.setParam("cv", "trap"); setChart();
        for (const t of trp) X.row(["Trapping", t.n, +nf(t.pg, 3), `${t.type}, ND ${nf(t.a, 2)}/${nf(t.b, 2)}${t.vis ? ", trap харагдана" : ""}${t.ok ? " ✓" : " ✗"}`]);
        X.result(`<b>Trapping:</b> харьцангуй хазайлт √2·σ = ${nf(trp.sg * Math.SQRT2, 3)} мм${P.style === "wtb" ? " (work-and-tumble — гриппер солигдсон ×1.4)" : ""}; 0.5 %-иас бага завсарт w ≥ <b>${nf(trp.wreq, 3)} мм</b>. Сонгосон ${nf(+P.trap, 2)} мм: ${trp.filter((t) => t.ok).length}/${trp.length} хос тэнцэв. Цайвар өнгө бараан руу тэлдэг тул ирмэг харагдахгүй.`); }
      else if (k === "rip") { if (!imp) impose(); doRip(); drawMon(); X.step(4);
        X.row(["RIP", `${rip.lpi} lpi / ${rip.dpi} dpi`, Math.round(rip.lv), `нүд ${nf(rip.cell, 0)} мкм, ${nf(rip.bytes / 2 ** 30, 2)} ГБ${rip.band ? ", шатлал харагдах эрсдэл" : ""}`]); }
      else if (k === "ctp") { if (job) { X.note("Хавтан бичиж байна…"); return; } if (!rip) { doRip(); drawMon(); } job = { t: 0 }; prog = 0; beam.visible = true; X.note(`CTP: ${nf(rip.texp, 0)} с (64 суваг, 900 эрг/мин) — хурдасгаж харуулна`); }
      else if (k === "grade") grade();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) { drum.rotation.x += dt * 18; job.t += dt; prog = Math.min(1, job.t / 5); head.position.x = CX - DL * 0.43 + DL * 0.86 * prog;
        if (gp(dt) || prog >= 1) drawPlate(prog);
        if (prog >= 1) { job = null; beam.visible = false; ctp = { done: true }; X.step(5); X.row(["CTP", `${rip.dpi} dpi, 64 суваг`, +nf(rip.texp, 0), `${nf(rip.pph, 1)} хавтан/цаг; хамгийн бага цэг 1 px = ${nf(rip.dot1, 2)} %`]); } }
    },
    read() {
      const r = [];
      if (imp) r.push(["Хавтгай хуудас", `${Math.round(imp.Wm)}×${Math.round(imp.Hm)}`, "мм"], ["Хэсэг / хавтан / тохируулга", `${imp.nsig} / ${imp.plates} / ${imp.mr}`]);
      if (cr) r.push(["Хамгийн их creep", nf(cr.mx, 2), "мм"]);
      if (trp) r.push(["Trap-ийн шаардлага (P ≤ 0.5 %)", nf(trp.wreq, 3), "мм"]);
      if (rip) r.push(["Саарлын түвшин", Math.round(rip.lv)], ["CTP бичилт", nf(rip.texp, 0), "с"]);
      if (job) r.push(["Бичилт", nf(prog * 100, 0), "%"]);
      return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, cr: !!cr, trp: !!trp, rip: !!rip, ctp: !!ctp?.done, g: graded }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; impose();
      if (s.cr) doCreep(); else cr = null; if (s.trp) doTrap(); else trp = null; if (s.rip) doRip(); else rip = null;
      if (s.ctp && !job) ctp = { done: true }; drawSheets(); if (!job) drawPlate(ctp?.done ? 1 : 0); drawMon(); setChart();
    },
    dispose() { B.free(); },
  };
};
/* ======================= sep — өнгө ялгалт: ICC хэвлэлийн загвар, GCR/UCR, TAC, рендеринг, ΔE00 ======================= */
M.sep = (X) => {
  const P = X.p, B = bag(X), ptr = ptrTrack(X);
  // ColorChecker 24 (D50, CIELAB) + 6 «дэлгэцийн» тод өнгө (хэвлэлийн хүрээнээс гадуур байж болно)
  const PT = [["Бараан арьс", 37.99, 13.56, 14.06], ["Цайвар арьс", 65.71, 18.13, 17.81], ["Тэнгэр", 49.93, -4.88, -21.93], ["Навч", 43.14, -13.1, 21.91], ["Цэцэг", 55.11, 8.84, -25.4], ["Цэнхэр-ногоон", 70.72, -33.4, -0.2],
    ["Улбар шар", 62.66, 36.07, 57.1], ["Хөх ягаан", 40.02, 10.41, -45.96], ["Улаавтар", 51.12, 48.24, 16.25], ["Нил ягаан", 30.33, 22.98, -21.59], ["Шар-ногоон", 72.53, -23.71, 57.26], ["Улбар шар-шар", 71.94, 19.36, 67.86],
    ["Хөх", 28.78, 14.18, -50.3], ["Ногоон", 55.26, -38.34, 31.37], ["Улаан", 42.1, 53.38, 28.19], ["Шар", 81.73, 4.04, 79.82], ["Ягаан", 51.94, 49.99, -14.57], ["Цэнхэр", 51.04, -28.63, -28.64],
    ["Цагаан", 96.54, -0.43, 1.19], ["Саарал 8", 81.26, -0.64, -0.34], ["Саарал 6.5", 66.77, -0.73, -0.5], ["Саарал 5", 50.87, -0.15, -0.27], ["Саарал 3.5", 35.66, -0.42, -1.23], ["Хар", 20.46, -0.08, -0.97],
    ["sRGB хөх", 29.6, 68.3, -112], ["sRGB ногоон", 87.8, -79.3, 81], ["sRGB улаан", 54.3, 80.8, 69.9], ["Брэндийн улбар", 64, 58, 78], ["Тод ягаан нил", 45, 75, -55], ["Тод оюу", 70, -55, -20]];
  const NP = PT.length, SY = 0.034, SA = 0.021, GX = -3.7, GZ = -0.5, G0 = 0.35;
  let md = pmodel("pc1"), seed = 1, res = null, stab = null, sel = 22, graded = false;
  const gp = (l, a, b, o) => o.set(GX + a * SA, G0 + l * SY, GZ - b * SA);

  /* ---- 3D: Lab гамутын бие, сорьцын цэгүүд, тест хуудас, спектрофотометр, дэлгэц ---- */
  X.add(X.cyl(1.4, 1.6, 0.3, "#334155", { m: 0.4 }), GX, 0, GZ);
  const NG = 11, NV = 6 * NG * NG, gpos = new Float32Array(NV * 3), gcol = new Float32Array(NV * 3), gidx = [];
  for (let f = 0; f < 6; f++) for (let i = 0; i < NG - 1; i++) for (let j = 0; j < NG - 1; j++) { const o = f * NG * NG + i * NG + j; gidx.push(o, o + NG, o + 1, o + 1, o + NG, o + NG + 1); }
  const ggeo = new T.BufferGeometry(); ggeo.setAttribute("position", new T.BufferAttribute(gpos, 3)); ggeo.setAttribute("color", new T.BufferAttribute(gcol, 3)); ggeo.setIndex(gidx);
  const gmat = B.k(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: 0.78, depthWrite: false, toneMapped: false }));
  const gmesh = new T.Mesh(ggeo, gmat); X.g.add(gmesh); const gwire = new T.Mesh(ggeo, B.k(new T.MeshBasicMaterial({ color: X.col("#0f172a"), wireframe: true, transparent: true, opacity: 0.18 }))); X.g.add(gwire);
  X.tag(gmesh, "Хэвлэлийн нөхцлийн CIELAB гамут (L* босоо, a* баруун, b* хойш)");
  const ax = pline(X, 2, "#e2e8f0"), axA = pline(X, 2, "#ef4444"), axB = pline(X, 2, "#eab308");
  ax.set([[GX, G0, GZ], [GX, G0 + 100 * SY, GZ]]); axA.set([[GX - 110 * SA, G0 + 50 * SY, GZ], [GX + 110 * SA, G0 + 50 * SY, GZ]]); axB.set([[GX, G0 + 50 * SY, GZ + 110 * SA], [GX, G0 + 50 * SY, GZ - 110 * SA]]);
  X.label("L*", [GX, G0 + 100 * SY + 0.2, GZ]); X.label("+a*", [GX + 115 * SA, G0 + 50 * SY, GZ]); X.label("+b*", [GX, G0 + 50 * SY, GZ - 115 * SA]);
  const dots = imesh(X, new T.SphereGeometry(0.075, 12, 8), B.m("#ffffff", { r: 0.4 }), NP);
  const segA = new Float32Array(NP * 6), segG = new T.BufferGeometry(); segG.setAttribute("position", new T.BufferAttribute(segA, 3));
  const segs = new T.LineSegments(segG, B.k(new T.LineBasicMaterial({ color: X.col("#dc2626"), toneMapped: false }))); segs.frustumCulled = false; X.g.add(segs);
  const ring = X.add(new T.Mesh(new T.TorusGeometry(0.13, 0.02, 8, 24), B.m("#111827", { e: "#facc15", ei: 0.8 })), 0, 0, 0);
  X.add(X.rbox(4.2, 0.8, 2.8, 0.06, "#e7e5e4", { r: 0.7 }), 1.3, 0, 0.6);
  const [ccv, cc] = canvas(1024, 720), ctx2 = B.t(ccv), chartM = plane(X, 3.6, 2.53, B.b(ctx2), 1.3, 0.81, 0.6);
  X.tag(chartM, "Тест хуудас: том талбай — зорилтот өнгө, дотор дөрвөлжин — хэвлэсэн өнгө. Дарж сонгоно", () => { const h = ptr.hit(chartM); if (!h?.uv) return; const i = Math.floor(h.uv.x * 6), j = Math.floor((1 - h.uv.y) * 5); selPatch(clamp(j * 6 + i, 0, NP - 1)); });
  const spec = X.add(X.rbox(0.5, 0.32, 0.8, 0.08, "#1e293b", { r: 0.4 }), 0, 0.95, 0); const specL = X.add(X.cyl(0.05, 0.05, 0.02, B.m("#ef4444", { e: "#ef4444", ei: 1.5 })), 0, 0.93, 0);
  X.tag(spec, "Спектрофотометр (D50, 2°, M1) — сонгосон талбайг хэмжинэ");
  const mon = stand(X, 3.2, 1.8, 0.6); X.add(mon.g, 5.0, 0, -1.4); mon.g.rotation.y = -0.35;

  function buildGamut() {
    const kmax = +P.kmax / 100, o = [0, 0, 0], lin = [0, 0, 0]; let v = 0;
    for (let f = 0; f < 6; f++) for (let i = 0; i < NG; i++) for (let j = 0; j < NG; j++) {
      const u = i / (NG - 1), w = j / (NG - 1), ax0 = f % 3, val = f < 3 ? 0 : 1, q = [0, 0, 0]; q[ax0] = val; q[(ax0 + 1) % 3] = u; q[(ax0 + 2) % 3] = w;
      prn(md, q[0], q[1], q[2], kmax * Math.min(q[0], q[1], q[2]), o); gp(o[0], o[1], o[2], _v);
      gpos[v * 3] = _v.x; gpos[v * 3 + 1] = _v.y; gpos[v * 3 + 2] = _v.z; lab2lin(o[0], o[1], o[2], lin); gcol[v * 3] = lin[0]; gcol[v * 3 + 1] = lin[1]; gcol[v * 3 + 2] = lin[2]; v++;
    }
    ggeo.attributes.position.needsUpdate = true; ggeo.attributes.color.needsUpdate = true; ggeo.computeBoundingSphere();
    const bk = prn(md, 1, 1, 1, kmax, [0, 0, 0]); md.blackL = bk[0];
  }
  function sepOne(L0, a0, b0, amtO) {
    let Lm = L0, a = a0, b = b0;
    if (P.intent === "perc") { const Lk = md.blackL, Lw = md.cd.W[0]; Lm = Lk + L0 * (Lw - Lk) / 100; a *= 0.88; b *= 0.88; }
    const s0 = invCMY(md, Lm, a, b, 0, [0.4, 0.4, 0.4]), g = Math.min(s0[0], s0[1], s0[2]), C = Math.hypot(a, b), amt = (amtO ?? +P.amt) / 100, kmax = +P.kmax / 100, tac = +P.tac / 100;
    let k = Math.min(kmax, P.meth === "gcr" ? amt * g : amt * g * clamp((g - 0.45) / 0.4, 0, 1) * clamp(1 - C / 25, 0, 1));
    let s = k > 0.004 ? invCMY(md, Lm, a, b, k, [s0[0] - 0.7 * k, s0[1] - 0.7 * k, s0[2] - 0.7 * k]) : s0, it = 0;
    while (s[0] + s[1] + s[2] + k > tac + 1e-6 && k < kmax - 1e-6 && it++ < 12) { k = Math.min(kmax, k + 0.05); s = invCMY(md, Lm, a, b, k, s); }
    let c = s[0], m = s[1], y = s[2]; const cmy = c + m + y; if (cmy + k > tac && cmy > 0) { const f = Math.max(0, (tac - k) / cmy); c *= f; m *= f; y *= f; }
    const out = prn(md, c, m, y, k, [0, 0, 0]);
    return { c, m, y, k, out, de: de00(L0, a0, b0, out[0], out[1], out[2]), tac: (c + m + y + k) * 100, clip: s[3] > 1.0 };
  }
  function sepAll() { res = PT.map((p) => sepOne(p[1], p[2], p[3])); placeDots(); drawChart(); drawMon(); }
  function placeDots() {
    for (let i = 0; i < NP; i++) {
      const p = PT[i], c = X.col(lab2css(p[1], p[2], p[3])); gp(p[1], p[2], p[3], _v); put(dots, i, _v.x, _v.y, _v.z, i === sel ? 1.6 : 1, i === sel ? 1.6 : 1, i === sel ? 1.6 : 1); dots.setColorAt(i, c);
      segA[i * 6] = _v.x; segA[i * 6 + 1] = _v.y; segA[i * 6 + 2] = _v.z;
      if (res) gp(res[i].out[0], res[i].out[1], res[i].out[2], _v); segA[i * 6 + 3] = _v.x; segA[i * 6 + 4] = _v.y; segA[i * 6 + 5] = _v.z;
    }
    dots.instanceMatrix.needsUpdate = true; if (dots.instanceColor) dots.instanceColor.needsUpdate = true; segG.attributes.position.needsUpdate = true;
    const p = PT[sel]; gp(p[1], p[2], p[3], ring.position); ring.lookAt(_v.set(0, 9, 14));
    const i = sel % 6, j = (sel / 6) | 0; spec.position.set(1.3 - 1.8 + (i + 0.5) * 0.6, 0.95, 0.6 - 1.265 + (j + 0.5) * 0.506); specL.position.set(spec.position.x, 0.83, spec.position.z);
  }
  function drawChart() {
    const c = cc, W = 1024, H = 720, cw = W / 6, ch = H / 5; c.fillStyle = "#f5f5f4"; c.fillRect(0, 0, W, H);
    for (let n = 0; n < NP; n++) { const i = n % 6, j = (n / 6) | 0, p = PT[n], x = i * cw, y = j * ch;
      c.fillStyle = lab2css(p[1], p[2], p[3]); c.fillRect(x + 6, y + 6, cw - 12, ch - 12);
      if (res) { const o = res[n].out; c.fillStyle = lab2css(o[0], o[1], o[2]); c.fillRect(x + cw * 0.3, y + ch * 0.28, cw * 0.4, ch * 0.44); txt(c, "ΔE " + nf(res[n].de, 1), x + cw / 2, y + ch - 20, { f: F(18, 800), a: "center", c: p[1] > 55 ? "#0f172a" : "#f8fafc" }); }
      if (n === sel) { c.strokeStyle = "#facc15"; c.lineWidth = 8; c.strokeRect(x + 4, y + 4, cw - 8, ch - 8); } }
    ctx2.needsUpdate = true;
  }
  function drawMon() {
    mon.scr.set((c, W, H) => {
      txt(c, `Ялгалт · ${md.cd.n} · ${P.meth.toUpperCase()} ${P.amt} % · TAC ${P.tac} %`, 20, 30, { f: fit(c, `Ялгалт · ${md.cd.n} · ${P.meth.toUpperCase()} ${P.amt} % · TAC ${P.tac} %`, W - 40, 26), c: "#93c5fd" });
      const pw = (W - 60) / 4, ph = H * 0.42;
      for (let k = 0; k < 4; k++) { const x0 = 20 + k * (pw + 6), y0 = 62; txt(c, CMYKN[k] + " хавтан", x0 + pw / 2, y0 + 12, { f: F(20, 800), a: "center", c: CMYKC[k] === "#1a1a1a" ? "#e2e8f0" : CMYKC[k] });
        for (let n = 0; n < NP; n++) { const v = res ? [res[n].c, res[n].m, res[n].y, res[n].k][k] : 0, g = Math.round(255 * (1 - v)); c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(x0 + (n % 6) * pw / 6, y0 + 28 + ((n / 6) | 0) * ph / 5, pw / 6 - 2, ph / 5 - 2); } }
      const r = res?.[sel], p = PT[sel], y1 = 62 + 28 + ph + 34;
      txt(c, `${p[0]}: L* ${nf(p[1], 1)}  a* ${nf(p[2], 1)}  b* ${nf(p[3], 1)}`, 20, y1, { f: F(24, 800), c: "#f8fafc" });
      if (r) { txt(c, `C ${nf(r.c * 100, 0)}  M ${nf(r.m * 100, 0)}  Y ${nf(r.y * 100, 0)}  K ${nf(r.k * 100, 0)}  ·  TAC ${nf(r.tac, 0)} %`, 20, y1 + 42, { f: MONO(26), c: "#e2e8f0" });
        txt(c, `Хэвлэлт L* ${nf(r.out[0], 1)} a* ${nf(r.out[1], 1)} b* ${nf(r.out[2], 1)} → ΔE00 ${nf(r.de, 2)}${r.clip ? " (хүрээнээс гадуур)" : ""}`, 20, y1 + 84, { f: fit(c, "Хэвлэлт L* 00.0 a* 00.0 b* 00.0 → ΔE00 00.00 (хүрээнээс гадуур)", W - 40, 24), c: r.de > 3 ? "#fca5a5" : "#86efac" }); }
      else txt(c, "«Өнгө ялгах»-ыг дарна уу", 20, y1 + 42, { f: F(24), c: "#64748b" });
    });
  }
  function selPatch(i) { sel = clamp(i | 0, 0, NP - 1); X.setParam("pt", sel + 1); placeDots(); drawChart(); drawMon(); }
  function doStab() {
    const r = rng(seed ^ 0x51ab), sg = +P.sig / 100, grays = [35, 50, 70], o = [0, 0, 0], pts = [], ink = [];
    for (let a = 0; a <= 100; a += 10) {
      let s = 0, n = 0, tot = 0;
      for (const Lg of grays) { const q = sepOne(Lg, 0, 0, a), ref = prn(md, q.c, q.m, q.y, q.k, [0, 0, 0]); tot += q.c + q.m + q.y;
        for (let t = 0; t < 120; t++) { prn(md, q.c + r.g() * sg, q.m + r.g() * sg, q.y + r.g() * sg, q.k + r.g() * sg, o); s += de00(ref[0], ref[1], ref[2], o[0], o[1], o[2]); n++; } }
      pts.push([a, +(s / n).toFixed(3)]); ink.push([a, +(tot / 3).toFixed(3)]);
    }
    stab = { pts, ink };
  }
  function setChart() {
    if (P.cv === "curve") {
      X.chartCfg({ x: "L* (саарал шатлал)", y: "Бэхний хувь, %", type: "line", series: CMYKN.map((n, i) => ({ n, c: ["#0ea5e9", "#db2777", "#ca8a04", "#111827"][i] })), xr: [10, 95], yr: [0, 100], lines: [] });
      const S = [[], [], [], []]; for (let Lg = 10; Lg <= 95; Lg += 5) { const q = sepOne(Lg, 0, 0); S[0].push([Lg, +(q.c * 100).toFixed(1)]); S[1].push([Lg, +(q.m * 100).toFixed(1)]); S[2].push([Lg, +(q.y * 100).toFixed(1)]); S[3].push([Lg, +(q.k * 100).toFixed(1)]); }
      S.forEach((s, i) => X.plotSet(i, s));
    } else {
      X.chartCfg({ x: `${P.meth.toUpperCase()}-ийн түвшин, %`, y: "ΔE00 (дундаж) · CMY нийлбэр/100", type: "both", series: [{ n: "Саарлын хэлбэлзэл ΔE00", c: "#dc2626" }, { n: "CMY бэх (саарал), ×100 %", c: "#2563eb" }], xr: [0, 100], yr: null, lines: [{ x: +P.amt, n: "Одоогийн", c: "#16a34a" }] });
      if (stab) { X.plotSet(0, stab.pts); X.plotSet(1, stab.ink); } else X.plotClear();
    }
  }
  function rebuild() { md = pmodel(P.cond); buildGamut(); if (res) sepAll(); else { placeDots(); drawChart(); drawMon(); } }

  return {
    title: "Өнгө ялгалт: ICC хэвлэлийн загвар, GCR/UCR, бэхний нийт хязгаар (TAC), гамутын зураглал ба ΔE00",
    goal: "Хэвлэлийн нөхцлийн (PC1, PC5, сонин) <b>CMYK загварыг</b> CIELAB гамутаар харж, сорьцын өнгийг Lab → CMYK болгон ялгах; <b>UCR ба GCR</b>-ийн хар бэхний түвшин, <b>TAC</b> хязгаар, <b>relative/perceptual</b> рендерингийн нөлөөг <b>CIEDE2000</b>-аар үнэлэх; GCR саарлын тогтвортой байдлыг хэвлэлийн хэлбэлзлийн Монте-Карлогоор батлах.",
    kit: ["Спектрофотометр (D50/2°, M1 хэмжилтийн нөхцөл)", "ICC профайл үүсгэгч (сургалтын)", "ColorChecker 24 + дэлгэцийн тод өнгөнүүд", "Тест хуудас ба proof цаас", "Өнгө ялгалтын программ (RIP-ийн CMM)"],
    theory: "<p><b>Хэвлэлийн загвар:</b> Юл–Нильсений засвартай Нойгебауэр — 16 анхдагчийн (цаас, C, M, Y, K ба давхцлууд) XYZ<sup>1/n</sup>-ийг Демишелийн жингээр (w = Π a<sub>i</sub> эсвэл 1 − a<sub>i</sub>) нэгтгэнэ; a<sub>i</sub> = a + 4·TVI<sub>мех</sub>·a(1 − a). Анхдагчдын Lab — ISO 12647-2/3-ийн ойролцоо сургалтын утга.</p>" +
      "<p><b>Ялгалт (B2A):</b> K = 0 үед CMY-г Левенберг–Марквардтаар олж, саарал бүрэлдэхүүн g = min(C, M, Y). <b>GCR</b>: K = α·g бүх өнгөнд; <b>UCR</b>: зөвхөн бараан саарал (g > 0.45, C* < 25) хэсэгт. Дараа нь K-г тогтоож CMY-г дахин шийднэ; C+M+Y+K > TAC бол K-г нэмж, эцэст нь CMY-г бууруулна.</p>" +
      "<p><b>Рендеринг:</b> relative colorimetric — хүрээн доторх өнгийг яг хуулж, гадуурхыг хамгийн ойр (ΔE) цэгт тайрна; perceptual — L*-ийг хар цэгээс цаасны цагаан хүртэл шахаж (black point compensation), хромыг 0.88 дахин шахна. <b>CIEDE2000</b> (ISO/CIE 11664-6) — L, C, H-ийн жинтэй зай.</p>" +
      "<p><b>Тогтвортой байдал:</b> хэвлэлийн үед C, M, Y, K бүр σ цэгийн хувиар хэлбэлзэнэ; CMY-ийн тэнцвэр алдагдахад саарал өнгө ялгардаг тул GCR өндөр байх тусам саарлын ΔE00 багасна, бэхний зарцуулалт буурна.</p>",
    safety: "Үзлэгийн гэрэл ISO 3664 (D50, 2000 лк) — тохируулаагүй гэрлийн дор өнгө бүү шийд; спектрофотометрийг цагаан хавтангаар тохируулж, хэмжилтийн цэгийг хуруугаар бүү хүр; уусгагчтай proof-ын бэхтэй ажиллахдаа агааржуулалт.",
    steps: ["Хэвлэлийн нөхцлийг (ICC профайл) сонгож CIELAB гамутыг судална", "Сорьцуудыг CMYK болгон ялгаж ΔE00-ийг хэмжинэ", "UCR ба GCR-ийн түвшин, TAC хязгаарыг өөрчилж харьцуулна", "Relative ба perceptual рендерингийг хүрээнээс гадуурх өнгөнд харьцуулна", "Саарлын тогтвортой байдлын Монте-Карлог GCR-ийн түвшнээр гүйцэтгэнэ", "Ялгалтын тохиргоог дүгнэнэ"],
    params: [
      { k: "cond", n: "Хэвлэлийн нөхцөл (ICC)", opts: [["pc1", COND.pc1.n], ["pc5", COND.pc5.n], ["np", COND.np.n]], v: "pc1" },
      { k: "meth", n: "Хар бэхний арга", opts: [["gcr", "GCR (саарал бүрэлдэхүүн солих)"], ["ucr", "UCR (бараан саарлаас хасах)"]], v: "gcr" },
      { k: "amt", n: "GCR / UCR-ийн түвшин", u: "%", min: 0, max: 100, step: 10, v: 50 },
      { k: "tac", n: "Бэхний нийт хязгаар (TAC)", u: "%", min: 220, max: 360, step: 10, v: 300 },
      { k: "kmax", n: "K-ийн дээд хязгаар", u: "%", min: 80, max: 100, step: 5, v: 95 },
      { k: "intent", n: "Рендерингийн зорилго", opts: [["rel", "Relative colorimetric"], ["perc", "Perceptual (BPC)"]], v: "rel" },
      { k: "sig", n: "Хэвлэлийн хэлбэлзэл σ", u: "% цэг", min: 1, max: 6, step: 0.5, v: 3 },
      { k: "pt", n: "Сонгосон сорьц", min: 1, max: NP, step: 1, v: 23 },
      { k: "cv", n: "График", opts: [["gcr", "GCR → саарлын тогтвортой байдал"], ["curve", "Саарал шатлалын ялгалтын муруй"]], v: "gcr" },
    ],
    actions: [{ k: "sep", n: "Өнгө ялгах (бүх сорьц)", pri: true, icon: "zap" }, { k: "one", n: "Сонгосон сорьцыг хэмжих", icon: "search" }, { k: "stab", n: "Тогтвортой байдал (Монте-Карло)", icon: "shuffle" }, { k: "curve", n: "Ялгалтын муруй", icon: "info" }, { k: "grade", n: "Дүгнэх", icon: "check" }],
    chart: { x: "GCR, %", y: "ΔE00", type: "both", series: [{ n: "ΔE00" }, { n: "CMY" }] },
    cols: ["Алхам", "Тохиргоо", "ΔE00", "Үр дүн"],
    view: { pos: [0.2, 6.6, 11.2], target: [0.2, 1.5, -0.4] },
    reset() { seed = newSeed(); res = stab = null; graded = false; sel = clamp((+P.pt | 0) - 1, 0, NP - 1); rebuild(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "pt") { sel = clamp((+P.pt | 0) - 1, 0, NP - 1); placeDots(); drawChart(); drawMon(); return; }
      if (k === "cond" || k === "kmax") { rebuild(); if (stab) doStab(); setChart(); return; }
      if (["meth", "amt", "tac", "intent"].includes(k)) { if (res) sepAll(); else drawMon(); if (stab && k !== "amt") doStab(); setChart(); return; }
      if (k === "sig" && stab) doStab();
      setChart();
    },
    onAction(k) {
      if (k === "sep") { sepAll(); X.step(0); X.step(1); const inG = res.filter((r) => !r.clip), d = res.map((r) => r.de), mx = Math.max(...res.map((r) => r.tac));
        X.row(["Ялгалт", `${md.cd.n}, ${P.meth.toUpperCase()} ${P.amt} %, ${P.intent === "rel" ? "relative" : "perceptual"}`, +nf(mean(d), 2), `хүрээнд ${inG.length}/${NP}: ΔE00 ${nf(mean(inG.map((r) => r.de)), 2)}; TAC max ${nf(mx, 0)} %`]);
        X.result(`<b>Ялгалт:</b> хүрээн доторх ${inG.length} сорьцын дундаж ΔE00 = <b>${nf(mean(inG.map((r) => r.de)), 2)}</b>, хүрээнээс гадуурх ${NP - inG.length} өнгө (ихэнх нь sRGB-ийн тод өнгө) хамгийн ихдээ ΔE00 ${nf(Math.max(...d), 1)}. Бэхний нийлбэр ≤ ${nf(mx, 0)} % (хязгаар ${P.tac} %). Гамутын биед улаан шугам — зорилтоос хэвлэгдэх өнгө хүртэлх зураглал.`); }
      else if (k === "one") { if (!res) sepAll(); const r = res[sel], p = PT[sel]; X.step(1);
        X.row([p[0], `Lab ${nf(p[1], 1)}/${nf(p[2], 1)}/${nf(p[3], 1)}`, +nf(r.de, 2), `C${nf(r.c * 100, 0)} M${nf(r.m * 100, 0)} Y${nf(r.y * 100, 0)} K${nf(r.k * 100, 0)}, TAC ${nf(r.tac, 0)} %${r.clip ? ", хүрээнээс гадуур" : ""}`]); }
      else if (k === "stab") { doStab(); X.step(4); X.setParam("cv", "gcr"); setChart(); const a = stab.pts[0][1], b = stab.pts[stab.pts.length - 1][1];
        X.row(["Монте-Карло", `σ ${P.sig} % цэг, 3 саарал × 120`, +nf(stab.pts[+P.amt / 10]?.[1], 2), `GCR 0 %: ${nf(a, 2)} → 100 %: ${nf(b, 2)}; CMY ${nf(stab.ink[0][1] * 100, 0)} → ${nf(stab.ink[10][1] * 100, 0)} %`]);
        X.result(`<b>Саарлын тогтвортой байдал:</b> хэвлэлийн хэлбэлзэл σ = ${P.sig} % цэгт GCR 0 %-д ΔE00 ${nf(a, 2)}, 100 %-д ${nf(b, 2)} — ${b < a ? "хар бэх саарлыг тогтворжуулж, CMY бэхийг хэмнэнэ" : "энэ нөхцөлд GCR-ийн ашиг бага"}. Гэхдээ GCR өндөр бол сүүдэр «хуурай», арьсны өнгө бохир харагдаж болно — ихэвчлэн дунд (40–60 %) түвшин.`); }
      else if (k === "curve") { X.setParam("cv", "curve"); setChart(); X.step(2); }
      else if (k === "grade") {
        if (!res || !stab) { X.note("Эхлээд ялгалт ба Монте-Карлогийн туршилтыг гүйцэтгэнэ үү", true); return; }
        const inG = res.filter((r) => !r.clip), dIn = mean(inG.map((r) => r.de)), mx = Math.max(...res.map((r) => r.tac)), st = stab.pts[+P.amt / 10]?.[1] ?? 9, best = Math.min(...stab.pts.map((p) => p[1]));
        let sc = 100; const m = []; if (mx > md.cd.tac + 0.5) { sc -= 25; m.push(`TAC ${nf(mx, 0)} % > нөхцлийн ${md.cd.tac} %`); } if (dIn > 2) { sc -= 20; m.push("хүрээн доторх ΔE00 > 2"); } if (st > best * 1.35) { sc -= 15; m.push("GCR-ийн түвшин тогтвортой байдлын хувьд сул"); } if (+P.amt >= 90) { sc -= 10; m.push("GCR хэт өндөр — сүүдрийн нягт буурна"); }
        graded = true; X.step(3); X.step(5); X.result(`<b>Ялгалтын үнэлгээ: ${Math.max(0, sc)}/100.</b> ${md.cd.n}: TAC ${nf(mx, 0)} % (зөвлөмж ≤ ${md.cd.tac} %), хүрээн доторх ΔE00 ${nf(dIn, 2)}, саарлын хэлбэлзэл ${nf(st, 2)} (хамгийн бага ${nf(best, 2)}). ${m.length ? "Засах: " + m.join("; ") + "." : "Тохиргоо оновчтой."}`);
      }
    },
    tick(dt, t) { dt = clamp(fin(dt), 0, 0.05); ring.rotation.z += dt * 1.5; specL.material.emissiveIntensity = 1 + 0.5 * Math.sin(fin(t) * 6); },
    read() {
      const r = [["Хэвлэлийн нөхцөл", md.cd.n], ["Хар цэг L*", nf(md.blackL, 1)]];
      const q = res?.[sel]; if (q) r.push(["Сонгосон: CMYK", `${nf(q.c * 100, 0)}/${nf(q.m * 100, 0)}/${nf(q.y * 100, 0)}/${nf(q.k * 100, 0)}`, "%"], ["Сонгосон: ΔE00", nf(q.de, 2)]);
      if (res) r.push(["Дундаж ΔE00 (бүгд)", nf(mean(res.map((x) => x.de)), 2)]);
      return r;
    },
    busy: () => false,
    snap: () => ({ seed, res: !!res, stab: !!stab, sel, g: graded }),
    load(s) { if (!s) return; const sd = (+s.seed >>> 0) || seed, ch = sd !== seed; seed = sd; sel = clamp(+s.sel | 0, 0, NP - 1); if (s.res && !res) sepAll(); if (s.stab && (!stab || ch)) doStab(); placeDots(); drawChart(); drawMon(); setChart(); },
    dispose() { ptr.off(); B.free(); },
  };
};
/* ======================= offset — бэх–усны тэнцвэр, бэх шилжилт, цэгийн өсөлт ======================= */
M.offset = (X) => {
  const P = X.p, B = bag(X);
  // цаасны төрөл: Уолкер–Фецко (k, b, f), Толленаар–Эрнст (D∞, m), Юл–Нильсен n, нэмэлт тэлэлт; зорилтот цул нягт, TVI₅₀ (сургалтын утга)
  const PAP = { coated: { n: "Бүрсэн (PC1)", k: 1.0, b: 0.6, f: 0.45, Di: 1.85, m: 1.15, yn: 1.45, dx: 0, D0: 1.45, tvi: 15 }, uncoated: { n: "Бүрээсгүй (PC5)", k: 0.6, b: 1.2, f: 0.4, Di: 1.4, m: 1.0, yn: 2.0, dx: 1.5, D0: 1.2, tvi: 22 } };
  const TAU_I = 25, TAU_W = 15, SOLID = [55, -37, -50];
  let seed = 1, xp = 2.0, em = 12, run = false, sheet = 0, acc = 0, hist = [], meas = null, lastCh = 0, graded = false, win = null;
  const pp = () => PAP[P.paper] || PAP.coated;
  const xss = () => 0.05 * +P.key; // тогтвортой үеийн хавтан дээрх бэхний хальс, мкм
  const wmin = () => 18 + 0.18 * +P.key + 4 * (+P.spd / 10000);
  const emSS = () => 10 + 0.8 * Math.max(0, +P.damp - wmin());
  const wf = (x, q) => (1 - Math.exp(-q.k * x)) * (q.b * (1 - Math.exp(-x / q.b)) + q.f * (x - q.b * (1 - Math.exp(-x / q.b))));
  // цул нягт ба цэгийн өсөлт (хавтангийн хальс x, эмульс e%)
  function solid(x, e) { const q = pp(), y = wf(x, q) * (1 - e / 100) / 0.9; return { y, D: tollenaar(y, q.Di, q.m) * (e > 30 ? 1 - (e - 30) / 60 : 1) }; }
  function tone(a, x, Ds) {
    const q = pp(), s = 25400 / +P.lpi, dl = 0.5 + 15 * (+P.sq - 0.05) + 0.6 * x + q.dx; let ap;
    if (a <= 0.5) { const r = s * Math.sqrt(a / Math.PI) + (a > 0 ? dl : 0); ap = Math.min(1, Math.PI * r * r / (s * s)); }
    else { const rh = Math.max(0, s * Math.sqrt((1 - a) / Math.PI) - dl); ap = 1 - Math.PI * rh * rh / (s * s); }
    const Rs = Math.pow(10, -Ds), Rt = Math.pow(ap * Math.pow(Rs, 1 / q.yn) + (1 - ap), q.yn), Dt = -Math.log10(Rt);
    return { ap, Dt, a: (1 - Math.pow(10, -Dt)) / (1 - Rs) };
  }
  const tonD = (d) => d < wmin() ? 0.004 * (wmin() - d) ** 1.5 : 0;
  function measure() {
    const s = solid(xp, em), r = rng(seed + sheet * 7919), nz = () => r.g() * 0.008;
    const t = [0.25, 0.5, 0.75].map((a) => tone(a, xp, s.D)), tv = t.map((o, i) => (o.a - [0.25, 0.5, 0.75][i]) * 100 + r.g() * 0.4);
    return { sh: sheet, D: s.D + nz(), y: s.y, tv, ton: tonD(+P.damp) * (1 + 0.1 * r.g()), e: em, mech: (t[1].ap - 0.5) * 100 };
  }

  /* ---- 3D: офсет секц (хавтан, офсет, даралтын цилиндр; бэхний ба чийглэх систем), хуудас ---- */
  const LZ = 2.6, Cp = [-1.1, 3.72], Cb = [0, 2.7], Ci = [0, 1.2], RC = 0.75;
  X.add(X.box(7.2, 6.0, 0.18, "#475569", { m: 0.3 }), 0, 0, -1.45); X.add(X.box(7.6, 0.3, 3.2, "#334155"), 0, 0, 0);
  const cylM = B.m("#cbd5e1", { m: 0.8, r: 0.3 }), blkM = B.m("#1f2937", { r: 0.8 }), plM = B.m("#9fb7c9", { m: 0.6, r: 0.35 });
  const cP = hcyl(X, RC, LZ, plM, Cp[0], Cp[1], 0), cB = hcyl(X, RC, LZ, blkM, Cb[0], Cb[1], 0), cI = hcyl(X, RC, LZ, cylM, Ci[0], Ci[1], 0);
  X.tag(cP, "Хавтангийн цилиндр (CTP хавтан)"); X.tag(cB, "Офсет (резин) цилиндр — бэхийг цаасанд шилжүүлнэ"); X.tag(cI, "Даралтын цилиндр");
  const inkM = B.m("#9ca3af", { r: 0.55 }), wtrM = B.m("#60a5fa", { r: 0.2, op: 0.75 }), rolls = [], RR = [];
  for (const th of [55, 85, 115]) { const x = Cp[0] + (RC + 0.22) * Math.cos(th * RAD), y = Cp[1] + (RC + 0.22) * Math.sin(th * RAD); rolls.push(hcyl(X, 0.22, LZ, inkM, x, y, 0)); RR.push(0.22); }
  for (const [x, y, r] of [[-1.35, 5.05, 0.3], [-0.55, 5.15, 0.3], [0.25, 5.3, 0.22], [1.0, 5.45, 0.28], [1.75, 5.55, 0.22]]) { rolls.push(hcyl(X, r, LZ, inkM, x, y, 0)); RR.push(r); }
  const fount = X.add(X.box(0.8, 0.45, LZ, "#64748b", { m: 0.4 }), 2.35, 5.3, 0); X.tag(fount, "Бэхний сав ба түлхүүрүүд (ink keys) — нээлтээр бэхний урсгалыг тохируулна");
  const fInk = X.add(X.box(0.6, 0.18, LZ - 0.2, B.m("#00a0e3", { r: 0.3 })), 2.35, 5.6, 0);
  const dth = 205, dx0 = Cp[0] + (RC + 0.22) * Math.cos(dth * RAD), dy0 = Cp[1] + (RC + 0.22) * Math.sin(dth * RAD);
  const damp = hcyl(X, 0.22, LZ, wtrM, dx0, dy0, 0), panR = hcyl(X, 0.24, LZ, "#94a3b8", dx0 - 0.5, dy0 - 0.55, 0, "z", null, { m: 0.7 });
  X.add(X.box(0.9, 0.35, LZ, "#1e3a8a", { op: 0.7 }), dx0 - 0.55, dy0 - 1.0, 0); X.tag(damp, "Чийглэх (усны) ороох булул — изопропанол/усны уусмал (fountain solution)");
  const [scv, sc] = canvas(1024, 640), stex = B.t(scv), sheetM = B.b(stex);
  X.add(X.box(1.6, 0.6, 2.2, "#f5f5f4", { r: 0.9 }), -4.6, 0.3, 0.2); const pile = X.add(X.box(1.6, 0.05, 2.2, "#f5f5f4", { r: 0.9 }), 4.6, 0.3, 0.2);
  const pileTop = plane(X, 1.6, 2.2, sheetM, 4.6, 0.36, 0.2); const mov = plane(X, 1.5, 2.1, sheetM, -3, 1.96, 0.2); mov.visible = false;
  X.tag(pileTop, "Гаргалтын овоо — хамгийн сүүлийн хуудас");
  const scr = stand(X, 2.2, 1.25, 0.35); X.add(scr.g, 5.6, 0.3, -1.5); scr.g.rotation.y = -0.45;
  X.label("Хавтан", [Cp[0] - 0.9, Cp[1] + 0.4, 1.4]); X.label("Офсет", [0.9, Cb[1], 1.4]); X.label("Даралт", [0.9, Ci[1], 1.4]);
  const gd = gate(8);

  function drawSheet(m) {
    const c = sc, W = 1024, H = 640, q = pp(), ref = q.D0; c.fillStyle = lab2css(...COND.pc1.W); c.fillRect(0, 0, W, H);
    if (m && m.ton > 0) { c.fillStyle = `rgba(0,140,210,${clamp(m.ton * 8, 0, 0.35)})`; c.fillRect(0, 0, W, H); }
    const D = m ? m.D : 0, col = (frac) => { const o = inkLab(COND.pc1.W, SOLID, D / ref * frac, [0, 0, 0]); return lab2css(o[0], o[1], o[2]); };
    txt(c, "1 өнгийн секц · цэнхэр (C) · хяналтын мөр", 24, 30, { f: F(24, 800), c: "#334155" });
    [[1, "100"], [0.75, "75"], [0.5, "50"], [0.25, "25"]].forEach(([a, n], i) => { const ap = m ? tone(a, xp, D).a : a; c.fillStyle = col(ap); c.fillRect(24 + i * 130, 58, 116, 80); txt(c, n + " %", 82 + i * 130, 158, { f: F(20), a: "center", c: "#334155" }); });
    c.save(); c.beginPath(); c.rect(560, 58, 440, 540); c.clip(); c.fillStyle = col(1);
    for (let yy = 0; yy < 30; yy++) for (let xx = 0; xx < 24; xx++) { const u = xx / 23, v = yy / 29, a = clamp(0.5 + 0.45 * Math.sin(u * 5 + v * 3) * Math.cos(v * 4 - u * 2), 0, 1), ap = m ? tone(a, xp, D).ap : a, r = 9.2 * Math.sqrt(ap); c.beginPath(); c.arc(570 + xx * 18.4, 68 + yy * 18.4, r, 0, TAU); c.fill(); }
    c.restore(); txt(c, m ? `Хуудас №${m.sh}: D = ${nf(m.D, 2)}, TVI₅₀ = ${nf(m.tv[1], 1)} %` : "Хэвлэгдээгүй", 24, 220, { f: F(26, 800) });
    if (m) { txt(c, `Эмульс ${nf(m.e, 0)} %, тонинг ${nf(m.ton, 3)}`, 24, 264, { f: F(24), c: m.ton > 0.02 ? "#b91c1c" : "#334155" }); if (m.e > 30) txt(c, "Угаагдал (washout) — бэх хэт эмульслэгдсэн", 24, 306, { f: F(24, 800), c: "#b91c1c" }); if (m.ton > 0.02) txt(c, "Бохирдол (scumming) — ус дутуу", 24, 306, { f: F(24, 800), c: "#b91c1c" }); }
    stex.needsUpdate = true;
  }
  function drawScr() {
    const s = solid(xp, em); scr.scr.set((c, W, H) => {
      txt(c, "Пульт · CP 2000 (сургалт)", 20, 34, { f: F(28, 800), c: "#93c5fd" });
      const L2 = [`${run ? "▶ Хэвлэж байна" : "■ Зогссон"} · ${grp(+P.spd)} хуудас/ц`, `Хуудас №${sheet}`, `Хавтан дээрх хальс ${nf(xp, 2)} мкм`, `Цаасан дээр ${nf(s.y, 2)} мкм → D ${nf(s.D, 2)}`, `Эмульс ${nf(em, 0)} %, ус ≥ ${nf(wmin(), 0)} %`];
      L2.forEach((t, i) => txt(c, t, 20, 92 + i * 48, { f: fit(c, t, W - 40, 26), c: "#e2e8f0" }));
    });
  }
  function paintRolls() { const f = clamp(xp / 4, 0, 1); _c.copy(X.col("#a1a1aa")).lerp(X.col("#0284c7"), 0.25 + 0.75 * f); inkM.color.copy(_c); wtrM.opacity = clamp(0.3 + +P.damp / 120, 0.3, 0.95); }
  function setChart() {
    const q = pp();
    if (P.cv === "win") {
      X.chartCfg({ x: "Чийглэлт, %", y: "Нягт D · тонинг ×10", type: "line", series: [{ n: "Цул нягт", c: "#0284c7" }, { n: "Тонинг ×10", c: "#dc2626" }, { n: "Эмульс/100", c: "#16a34a" }], xr: [10, 100], yr: [0, 2], lines: [{ x: +P.damp, n: "Одоогийн", c: "#111827" }, { y: q.D0, n: "Зорилт D", c: "#64748b" }] });
      const a = [], b = [], e = []; for (let d = 10; d <= 100; d += 2) { const ee = 10 + 0.8 * Math.max(0, d - wmin()), s = solid(xss(), ee); a.push([d, +s.D.toFixed(3)]); b.push([d, +(tonD(d) * 10).toFixed(3)]); e.push([d, +(ee / 100).toFixed(3)]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, e);
    } else if (P.cv === "tvi") {
      X.chartCfg({ x: "Нэрлэсэн талбай, %", y: "TVI, %", type: "line", series: [{ n: "Нийт TVI (Мюррей–Дэвис)", c: "#7c3aed" }, { n: "Механик өсөлт", c: "#f59e0b" }, { n: "ISO 12647-2 зорилт (парабол)", c: "#64748b" }], xr: [0, 100], yr: [0, 30], lines: [] });
      const s = solid(xp, em), a = [], b = [], c = []; for (let p = 0; p <= 100; p += 5) { const t = tone(p / 100, xp, s.D); a.push([p, +((t.a - p / 100) * 100).toFixed(2)]); b.push([p, +((t.ap - p / 100) * 100).toFixed(2)]); c.push([p, +(4 * q.tvi * (p / 100) * (1 - p / 100)).toFixed(2)]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c);
    } else {
      X.chartCfg({ x: "Хуудасны дугаар", y: "Нягт D · TVI₅₀/100", type: "line", series: [{ n: "Цул нягт", c: "#0284c7" }, { n: "TVI₅₀ / 100", c: "#7c3aed" }, { n: "Тонинг ×10", c: "#dc2626" }], xr: null, yr: [0, 2], lines: [{ y: q.D0 + 0.07, n: "+0.07", c: "#16a34a" }, { y: q.D0 - 0.07, n: "−0.07", c: "#16a34a" }] });
      X.plotSet(0, hist.map((h) => [h.sh, +h.D.toFixed(3)])); X.plotSet(1, hist.map((h) => [h.sh, +(h.tv[1] / 100).toFixed(3)])); X.plotSet(2, hist.map((h) => [h.sh, +(h.ton * 10).toFixed(3)]));
    }
  }
  function pull() {
    meas = measure(); drawSheet(meas); const q = pp(), ok = Math.abs(meas.D - q.D0) <= 0.07 && Math.abs(meas.tv[1] - q.tvi) <= 3 && meas.ton < 0.02 && meas.e <= 30;
    X.row([`Хуудас №${meas.sh}`, `түлхүүр ${P.key} %, ус ${P.damp} %, ${P.sq} мм`, +nf(meas.D, 2), `TVI 25/50/75: ${meas.tv.map((v) => nf(v, 1)).join("/")} %; эмульс ${nf(meas.e, 0)} %, тонинг ${nf(meas.ton, 3)} ${ok ? "✓" : "✗"}`]);
    X.step(2); if (Math.abs(meas.tv[1] - q.tvi) <= 3) X.step(3);
    return ok;
  }
  return {
    title: "Офсет хэвлэлийн секц: бэх–усны тэнцвэр, бэх шилжилт, цул нягт ба цэгийн өсөлт (TVI)",
    goal: "Бэхний түлхүүр, чийглэлт, офсет резиний шахалт, растрын шугамыг тохируулж <b>бэх–усны цонхонд</b> (бохирдол ба угаагдлын хооронд) хэвлэх; <b>Уолкер–Фецко</b> ба <b>Толленаар–Эрнстээр</b> цул нягтыг, механик ба оптик цэгийн өсөлтөөс <b>Мюррей–Дэвисийн TVI</b>-г тооцож ISO 12647-2-ийн зорилттой тулгах; бэхний галт тэрэгний хоцролтыг хуудсаар ажиглах.",
    kit: ["Хуудсан офсет машины нэг өнгийн секц (B2)", "CTP хавтан, офсет резин (шахалтын доор доторлогоо)", "Бэхний сав ба 32 түлхүүр (энд нэг бүс)", "Чийглэх систем (усны уусмал, IPA)", "Отражение денситометр (Status E/T) ба хяналтын мөр", "Хэвлэлийн цаас: бүрсэн ба бүрээсгүй"],
    theory: "<p><b>Бэх шилжилт (Уолкер–Фецко):</b> y = (1 − e<sup>−kx</sup>)·[b(1 − e<sup>−x/b</sup>) + f(x − b(1 − e<sup>−x/b</sup>))]; x — хавтан/резин дээрх хальс, k — цаасны гөлгөр байдал, b — шингээх багтаамж, f — задрах хувь. <b>Толленаар–Эрнст:</b> D = D∞(1 − e<sup>−m·y</sup>).</p>" +
      "<p><b>Бэх–ус:</b> хоосон талбайг цэвэр байлгах хамгийн бага чийглэлт w<sub>min</sub> бэхний хэмжээ ба хурдаар өснө; доош нь бохирдол (scumming/toning), их ус бэхийг эмульслэж (> 30 %) нягт буурч угаагдал (washout) үүснэ. Бэхний галт тэрэг ~25 хуудасны хугацааны тогтмолтой (x<sub>n</sub> = x<sub>n−1</sub> + (x<sub>ss</sub> − x<sub>n−1</sub>)/τ).</p>" +
      "<p><b>Цэгийн өсөлт:</b> механик — цэгийн ирмэг δ = 0.5 + 15(шахалт − 0.05) + 0.6·x мкм тэлнэ (нүд s = 25.4 мм/lpi; 50 %-иас дээш нүхний радиус багасна); оптик — цаасанд гэрэл сарних (Юл–Нильсен: R<sub>t</sub> = [a′R<sub>s</sub><sup>1/n</sup> + 1 − a′]<sup>n</sup>). Денситометрийн хэмжилт — Мюррей–Дэвис: a = (1 − 10<sup>−D<sub>t</sub></sup>)/(1 − 10<sup>−D<sub>s</sub></sup>), TVI = a − a<sub>нэрлэсэн</sub>.</p>" +
      "<p><b>Зорилт (сургалтын утга, ISO 12647-2-ийн ойролцоо):</b> бүрсэн цаас — цэнхэр D ≈ 1.45, TVI₅₀ ≈ 15 ± 3 %; бүрээсгүй — D ≈ 1.20, TVI₅₀ ≈ 22 ± 3 %. Цул нягтын хүлцэл ±0.07.</p>",
    safety: "Эргэлдэж буй цилиндрийн хавчих цэгт (nip) гар, ханцуй ойртуулахгүй — угаах, хавтан солихдоо машиныг «inch» горимд, хамгаалалтыг хаалттай; IPA ба угаагч уусгагч шатамхай — агааржуулалт, бээлий; бэхэнд хүрсэн алчуурыг галд тэсвэртэй саванд.",
    steps: ["Цаас, растрын шугам, шахалтыг сонгож машиныг асаана", "Бэхний түлхүүрээр цул нягтыг зорилтод хүргэнэ (хоцролтыг ажигла)", "Чийглэлтийг бэх–усны цонхонд тохируулж хуудас татаж хэмжинэ", "TVI₅₀-ийг ISO 12647-2-ийн зорилтод (±3 %) оруулна", "Бэх–усны цонх ба TVI муруйг байгуулна", "Тогтвортой хэвлэлийг дүгнэнэ"],
    params: [
      { k: "paper", n: "Цаас", opts: [["coated", PAP.coated.n], ["uncoated", PAP.uncoated.n]], v: "coated" },
      { k: "key", n: "Бэхний түлхүүрийн нээлт", u: "%", min: 10, max: 100, step: 1, v: 35 },
      { k: "damp", n: "Чийглэлт (усны булулын хурд)", u: "%", min: 10, max: 100, step: 1, v: 28 },
      { k: "sq", n: "Офсет резиний шахалт", u: "мм", min: 0.05, max: 0.25, step: 0.01, v: 0.12 },
      { k: "lpi", n: "Растрын шугам", opts: [["133", "133 lpi"], ["150", "150 lpi"], ["175", "175 lpi"], ["200", "200 lpi"]], v: "175" },
      { k: "spd", n: "Машины хурд", u: "хуудас/ц", min: 5000, max: 16000, step: 500, v: 10000 },
      { k: "cv", n: "График", opts: [["run", "Хуудсаар: нягт, TVI, тонинг"], ["win", "Бэх–усны цонх"], ["tvi", "TVI муруй"]], v: "run" },
    ],
    actions: [{ k: "run", n: "Машин асаах / зогсоох", pri: true, icon: "play" }, { k: "pull", n: "Хуудас татаж хэмжих", icon: "search" }, { k: "win", n: "Бэх–усны цонх", icon: "drop" }, { k: "curve", n: "TVI муруй", icon: "info" }, { k: "wash", n: "Резин угаах (эхнээс)", icon: "reset" }, { k: "grade", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Хуудас", y: "D", type: "line", series: [{ n: "D" }, { n: "TVI" }, { n: "Тонинг" }] },
    cols: ["Хуудас", "Тохиргоо", "D", "Хэмжилт"],
    view: { pos: [0.4, 5.4, 11.6], target: [0, 2.7, 0] },
    reset() { seed = newSeed(); xp = 0.4 * xss(); em = 10; run = false; X.act("run", { n: "Машин асаах", icon: "play" }); sheet = 0; acc = 0; hist = []; meas = null; lastCh = 0; graded = false; win = null; mov.visible = false; pile.scale.y = 1; drawSheet(null); drawScr(); paintRolls(); setChart(); X.result(null); },
    onParam(k) { if (k !== "cv") lastCh = sheet; paintRolls(); drawScr(); setChart(); },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Машин зогсоох" : "Машин асаах", icon: run ? "pause" : "play" }); X.step(0); drawScr(); }
      else if (k === "pull") { if (!sheet) { X.note("Эхлээд машиныг асааж хэдэн хуудас хэвлэнэ үү", true); return; } pull(); X.step(1); }
      else if (k === "win") { X.setParam("cv", "win"); setChart(); X.step(4); const w0 = wmin(); win = [w0, w0 + 25];
        X.row(["Бэх–усны цонх", `түлхүүр ${P.key} %, ${grp(+P.spd)} х/ц`, +nf(solid(xss(), 10).D, 2), `ус ${nf(w0, 0)}–${nf(w0 + 25, 0)} % (доор — бохирдол, дээр — эмульс > 30 %)`]);
        X.result(`<b>Бэх–усны цонх:</b> одоогийн бэхний хэмжээнд чийглэлт <b>${nf(w0, 0)}–${nf(w0 + 25, 0)} %</b>. Доод хил — хоосон талбай бэх авч эхэлнэ (тонинг), дээд хил — эмульс 30 %-иас давж нягт унаж, «цасан ширхэг» толбо үүснэ. Ихэвчлэн доод хилээс 3–5 %-иар дээш ажиллана.`); }
      else if (k === "curve") { X.setParam("cv", "tvi"); setChart(); X.step(4); }
      else if (k === "wash") { xp = 0.4 * xss(); em = 10; hist = []; sheet = 0; meas = null; lastCh = 0; pile.scale.y = 1; drawSheet(null); setChart(); X.note("Резин угааж бэхний хальсыг шинээр эхлүүлэв"); }
      else if (k === "grade") {
        if (!meas) { X.note("Эхлээд хуудас татаж хэмжинэ үү", true); return; }
        const q = pp(), stable = meas.sh - lastCh >= 3 * TAU_I, dD = meas.D - q.D0, dT = meas.tv[1] - q.tvi; let s = 100; const m = [];
        if (Math.abs(dD) > 0.07) { s -= 25; m.push(`цул нягт ${dD > 0 ? "их" : "бага"} (${nf(meas.D, 2)})`); } if (Math.abs(dT) > 3) { s -= 20; m.push(`TVI₅₀ ${nf(meas.tv[1], 1)} % (зорилт ${q.tvi} ± 3)`); }
        if (meas.ton >= 0.02) { s -= 20; m.push("бохирдол — ус нэм"); } if (meas.e > 30) { s -= 20; m.push("эмульс их — ус багасга"); } if (!stable) { s -= 15; m.push(`тохиргооноос хойш ${meas.sh - lastCh} хуудас — ≥ ${3 * TAU_I} хүлээ`); }
        graded = true; X.step(5); X.result(`<b>Офсетын үнэлгээ: ${Math.max(0, s)}/100.</b> ${q.n}: D = ${nf(meas.D, 2)} (зорилт ${q.D0} ± 0.07), TVI₅₀ = ${nf(meas.tv[1], 1)} % (механик ${nf(meas.mech, 1)} % + оптик), эмульс ${nf(meas.e, 0)} %, тонинг ${nf(meas.ton, 3)}. ${m.length ? "Засах: " + m.join("; ") + "." : "Бэх–ус тэнцвэртэй, хэвлэлт стандартад нийцнэ."}`);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const w = run ? 1.6 : 0;
      cP.rotation.z -= w * dt; cB.rotation.z += w * dt; cI.rotation.z -= w * dt; for (let i = 0; i < rolls.length; i++) rolls[i].rotation.z += (i % 2 ? -1 : 1) * w * dt * RC / RR[i]; damp.rotation.z += w * dt * RC / 0.22; panR.rotation.z -= w * dt * 0.5;
      if (run) {
        acc += dt; const per = 0.1;
        while (acc >= per) { acc -= per; sheet++; xp += (xss() - xp) / TAU_I; em += (emSS() - em) / TAU_W; xp = fin(xp, 1); em = fin(em, 10);
          if (sheet % 10 === 0) { hist.push(measure()); if (hist.length > 120) hist.shift(); if (P.cv === "run") setChart(); } }
        const ph = (acc / per); mov.visible = true; mov.position.x = lerp(-3, 3.4, ph); pile.scale.y = 1 + Math.min(10, sheet / 120);
        pileTop.position.y = 0.3 + 0.05 * pile.scale.y + 0.01; if (gd(dt)) { paintRolls(); drawScr(); if (sheet % 5 === 0) drawSheet(hist[hist.length - 1] || null); }
      }
    },
    read() {
      const s = solid(xp, em), q = pp();
      return [["Хавтан дээрх хальс", nf(xp, 2), "мкм"], ["Цаасан дээрх хальс", nf(s.y, 2), "мкм"], ["Цул нягт (тооцоо)", nf(s.D, 2)], ["Зорилт", `${q.D0} ± 0.07`], ["Эмульс", nf(em, 0), "%"], ["Хамгийн бага чийглэлт", nf(wmin(), 0), "%"], ["Хуудас", sheet]];
    },
    busy: () => run,
    snap: () => ({ seed, xp, em, run, sheet, lastCh, hist: hist.slice(-40).map((h) => [h.sh, +h.D.toFixed(3), +h.tv[1].toFixed(2), +h.ton.toFixed(4)]), meas: meas ? [meas.sh, meas.D, meas.tv, meas.ton, meas.e, meas.mech] : null }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; xp = num(s.xp, 0, 6, xp); em = num(s.em, 0, 80, em); sheet = num(s.sheet, 0, 1e7, sheet) | 0; lastCh = num(s.lastCh, 0, 1e7, 0) | 0;
      const r = !!s.run; if (r !== run) { run = r; X.act("run", { n: run ? "Машин зогсоох" : "Машин асаах", icon: run ? "pause" : "play" }); }
      if (Array.isArray(s.hist)) hist = s.hist.slice(-40).filter(Array.isArray).map((h) => ({ sh: num(h[0], 0, 1e7, 0), D: num(h[1], 0, 3, 0), tv: [0, num(h[2], -50, 80, 0), 0], ton: num(h[3], 0, 1, 0) }));
      if (Array.isArray(s.meas)) { const a = s.meas; meas = { sh: num(a[0], 0, 1e7, 0), D: num(a[1], 0, 3, 0), tv: Array.isArray(a[2]) ? a[2].slice(0, 3).map((v) => num(v, -50, 80, 0)) : [0, 0, 0], ton: num(a[3], 0, 1, 0), e: num(a[4], 0, 80, 10), mech: num(a[5], -50, 80, 0) }; while (meas.tv.length < 3) meas.tv.push(0); drawSheet(meas); }
      paintRolls(); drawScr(); setChart();
    },
    dispose() { B.free(); },
  };
};
/* ======================= digital — inkjet / тонер, дуслын байрлал, хувьсах өгөгдөл (VDP), эргэлтийн цэг ======================= */
M.digital = (X) => {
  const P = X.p, B = bag(X), low = isLow();
  const GN = ["Бат-Эрдэнэ", "Сарнай", "Тэмүүлэн", "Номин", "Анужин", "Мөнх-Эрдэнэ", "Хулан", "Тэмүүжин", "Энхжин", "Билгүүн", "Ариунаа", "Ганбаатар", "Солонго", "Төгөлдөр", "Мишээл", "Отгонбаяр"];
  const CITY = ["Улаанбаатар", "Дархан", "Эрдэнэт", "Ховд", "Мөрөн", "Чойбалсан", "Даланзадгад", "Сайншанд"];
  const VD = 7, A4 = 0.21 * 0.297, PIN = 250, PTN = 120, OFF_SET = 4 * 45000 + 120000 + 300 * 60, OFF_PER = 28; // сургалтын үнэ: бэх ₮/мл, тонер ₮/г, офсетын бэлтгэл ба нэгж
  let seed = 1, recs = [], job = null, done = 0, plc = null, rip = null, cost = null, graded = false;
  const dpi = () => +P.dpi, pitch = () => 25400 / dpi();
  function inkjet() {
    const v = +P.freq * 1000 / (dpi() / 25.4) / 1000, sp = v * +P.gap * (+P.sv / 100) / VD * 1e3, air = 1.5 * (+P.gap) ** 2 * (v / 0.5), sg = Math.hypot(sp, air);
    const dd = Math.cbrt(6 * +P.drop * 1e-15 / Math.PI) * 1e6, dot = 2.0 * dd, need = Math.SQRT2 * pitch(), ml = +P.cov / 100 * (dpi() / 0.0254) ** 2 * +P.drop * 1e-9;
    return { v, ppm: v * 60 / 0.307, sp, air, sg, dd, dot, need, fill: dot >= need, ml, perA4: ml * A4 * PIN + 15, D: tollenaar(ml / 4, 1.6, 0.55) };
  }
  function toner() {
    const V0 = -650, Vr = -100, E = 1.0, E0 = 0.35, Vb = -450, Vx = Vr + (V0 - Vr) * Math.exp(-E / E0), dV = Math.abs(Vb - Vx), qm = +P.qm, ma = 0.47 * dV / qm * (+P.cov / 100) / 1.2;
    const fog = 0.002 * (30 / qm) ** 3, ppm = dpi() === 1200 ? 60 : 100;
    return { Vx, dV, ma, fog, ppm, v: ppm * 0.307 / 60, D: tollenaar(ma / (+P.cov / 100 / 1.2 || 1), 1.6, 0.5), perA4: ma * A4 * PTN + 40, sg: 0 };
  }
  const eng = () => P.tech === "ep" ? toner() : inkjet();
  function doRip() { const e = eng(), tf = 2.4 * (dpi() / 1200) ** 2, tv = tf * (+P.vdp / 100) * 1.1, n = +P.run, t = P.cache ? tv + tf / n : tf, rppm = 60 * 4 / t; rip = { tf, tv, t, rppm, eppm: e.ppm, thr: Math.min(rppm, e.ppm), bott: rppm < e.ppm ? "RIP" : "хэвлэх хөдөлгүүр" }; return rip; }
  function doCost() { const e = eng(), unit = e.perA4, be = OFF_SET / Math.max(1, unit - OFF_PER); cost = { unit, be: unit > OFF_PER ? be : Infinity }; return cost; }
  function genRecs() { const r = rng(seed); recs = []; for (let i = 0; i < 400; i++) recs.push({ id: 100001 + i, n: GN[(r() * GN.length) | 0], c: CITY[(r() * CITY.length) | 0], pts: 50 + ((r() * 950) | 0) }); }

  /* ---- 3D: тээвэрлэх тууз, 4 толгойн самбар (inkjet) эсвэл OPC хүрд + лазер + халаагч (тонер), RIP сервер, гаргалт ---- */
  X.add(X.box(9.4, 0.9, 2.6, "#cbd5e1", { r: 0.6 }), -0.6, 0, 0); const belt = X.add(X.box(9.0, 0.05, 2.2, "#1f2937", { r: 0.9 }), -0.6, 0.9, 0);
  const IJ = new T.Group(), EP = new T.Group(); X.add(IJ); X.add(EP);
  const HX = [-2.4, -1.5, -0.6, 0.3]; HX.forEach((x, i) => { const h = X.box(0.55, 0.45, 2.4, "#334155", { m: 0.4 }); h.position.set(x, 1.3, 0); IJ.add(h); const st = X.box(0.5, 0.06, 2.3, CMYKC[i] === "#1a1a1a" ? "#111827" : CMYKC[i]); st.position.set(x, 1.75, 0); IJ.add(st); });
  X.tag(IJ.children[0], "Пьезо inkjet толгойн самбар (page-wide, 1200 сопло/инч)");
  const NDp = low ? 160 : 400, dpos = new Float32Array(NDp * 3), dcol = new Float32Array(NDp * 3), dph = new Float32Array(NDp);
  const dgeo = new T.BufferGeometry(); dgeo.setAttribute("position", new T.BufferAttribute(dpos, 3)); dgeo.setAttribute("color", new T.BufferAttribute(dcol, 3));
  const drops = new T.Points(dgeo, B.k(new T.PointsMaterial({ size: 0.05, vertexColors: true, toneMapped: false }))); drops.frustumCulled = false; IJ.add(drops);
  { const r = rng(7); for (let i = 0; i < NDp; i++) { const k = i % 4, c = X.col(CMYKC[k]); dph[i] = r(); dpos[i * 3] = HX[k] + (r() - 0.5) * 0.4; dpos[i * 3 + 2] = (r() - 0.5) * 2.0; dcol[i * 3] = c.r; dcol[i * 3 + 1] = c.g; dcol[i * 3 + 2] = c.b; } }
  const opc = hcyl(X, 0.45, 2.3, "#15803d", -1.4, 1.42, 0, "z", EP, { r: 0.3 }); EP.add(X.box(0.9, 0.5, 2.0, "#475569")); EP.children[EP.children.length - 1].position.set(-1.4, 2.0, 0);
  const fuser = [hcyl(X, 0.25, 2.3, "#f97316", 1.0, 1.2, 0, "z", EP), hcyl(X, 0.25, 2.3, "#94a3b8", 1.0, 0.7, 0, "z", EP)]; X.tag(opc, "Фото-дамжуулагч (OPC) хүрд: цэнэглэх → лазер → тонер → шилжүүлэх"); X.tag(fuser[0], "Халаагч (fuser) — 180 °C-д тонерыг хайлуулж бэхжүүлнэ");
  const NS = 3, SH = []; for (let i = 0; i < NS; i++) { const [cv, c] = canvas(512, 724), t = B.t(cv), m = plane(X, 1.45, 2.05, B.b(t), -5, 0.97, 0); m.visible = false; SH.push({ cv, c, t, m, rec: -1, x: 0 }); }
  const tray = X.add(X.box(1.7, 0.05, 2.3, "#f5f5f4", { r: 0.9 }), 5.0, 0.9, 0); X.add(X.box(1.9, 0.9, 2.5, "#94a3b8"), 5.0, 0, 0);
  X.add(X.box(1.0, 2.6, 1.0, "#111827", { m: 0.3 }), -5.6, 0, -2.4); const leds = imesh(X, new T.BoxGeometry(0.08, 0.05, 0.02), B.m("#22c55e", { e: "#22c55e", ei: 1.4 }), 12);
  for (let i = 0; i < 12; i++) put(leds, i, -5.95 + (i % 4) * 0.22, 0.5 + ((i / 4) | 0) * 0.7, -1.89); leds.instanceMatrix.needsUpdate = true; X.label("RIP сервер (4 цөм)", [-5.6, 2.9, -2.4]);
  const mon = stand(X, 2.8, 1.6, 0.5); X.add(mon.g, 4.2, 0, -2.4); mon.g.rotation.y = -0.3;
  const gd = gate(6);

  function drawRec(s, i) {
    const c = s.c, W = 512, H = 724, r = recs[i % recs.length]; s.rec = i; c.fillStyle = "#fafaf9"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#1d4ed8"; c.fillRect(0, 0, W, 120); txt(c, "Хөнгөлөлтийн карт", 24, 60, { f: F(34, 800), c: "#fff" });
    c.fillStyle = "#fde68a"; c.fillRect(24, 150, W - 48, 260); txt(c, "Статик давхарга (давтагдах)", W / 2, 280, { f: F(22), a: "center", c: "#92400e" });
    c.fillStyle = "#e0f2fe"; rr(c, 24, 440, W - 48, 250, 14); c.fill(); c.strokeStyle = "#0284c7"; c.lineWidth = 3; c.stroke();
    txt(c, r.n, 44, 490, { f: fit(c, r.n, W - 90, 40, 800), c: "#0f172a" }); txt(c, r.c + " хот", 44, 545, { f: F(26), c: "#334155" });
    txt(c, `№ ${r.id}`, 44, 600, { f: MONO(30), c: "#0f172a" }); txt(c, `${r.pts} оноо`, W - 44, 650, { f: F(30, 800), a: "right", c: "#b91c1c" }); s.t.needsUpdate = true;
  }
  function drawMon() {
    const e = eng(); mon.scr.set((c, W, H) => {
      txt(c, P.tech === "ep" ? "Электрофотограф (тонер)" : "Пьезо inkjet (усан пигмент)", 20, 34, { f: F(28, 800), c: "#93c5fd" });
      const L2 = P.tech === "ep" ? [`Гэрэлтүүлсэн потенциал ${nf(e.Vx, 0)} В, ΔV = ${nf(e.dV, 0)} В`, `Тонерын масс ${nf(e.ma, 2)} г/м² (q/m ${P.qm} мкКл/г)`, `Арын бохирдол (fog) ${nf(e.fog, 4)}`, `${e.ppm} A4/мин · ${nf(e.perA4, 0)} ₮/хуудас`]
        : [`Хурд ${nf(e.v * 60, 1)} м/мин · ${nf(e.ppm, 0)} A4/мин`, `Байрлал σ = ${nf(e.sg, 1)} мкм (пиксел ${nf(pitch(), 1)} мкм)`, `Цэг ${nf(e.dot, 0)} мкм, шаардлага ≥ ${nf(e.need, 0)} мкм ${e.fill ? "✓" : "✗ цагаан шугам"}`, `${nf(e.ml, 1)} мл/м² · ${nf(e.perA4, 0)} ₮/хуудас`];
      L2.forEach((t, i) => txt(c, t, 20, 90 + i * 46, { f: fit(c, t, W - 40, 26), c: "#e2e8f0" }));
      const j = job ? `Ажил: ${done}/${P.run} хувь` : rip ? `RIP ${nf(rip.rppm, 0)} / хөдөлгүүр ${nf(rip.eppm, 0)} хуудас/мин → ${rip.bott}` : "VDP ажил бэлэн";
      txt(c, j, 20, H - 40, { f: fit(c, j, W - 40, 26, 800), c: "#fde68a" });
    });
  }
  function setChart() {
    if (P.cv === "place") {
      X.chartCfg({ x: "Шидэлтийн зай, мм", y: "Байрлалын σ, мкм", type: "line", series: [{ n: "Нийт σ", c: "#dc2626" }, { n: "Хурдны хэлбэлзэл", c: "#2563eb" }, { n: "Агаарын урсгал", c: "#16a34a" }], xr: [0.5, 3], yr: null, lines: [{ y: pitch() / 4, n: "¼ пиксел", c: "#111827" }, { x: +P.gap, n: "Одоогийн", c: "#f59e0b" }] });
      const a = [], b = [], c = [], v = +P.freq * 1000 / (dpi() / 25.4) / 1000; for (let g = 0.5; g <= 3.001; g += 0.1) { const sp = v * g * (+P.sv / 100) / VD * 1e3, air = 1.5 * g * g * (v / 0.5); a.push([+g.toFixed(1), +Math.hypot(sp, air).toFixed(2)]); b.push([+g.toFixed(1), +sp.toFixed(2)]); c.push([+g.toFixed(1), +air.toFixed(2)]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c);
    } else {
      const u = eng().perA4; X.chartCfg({ x: "Хувь (тираж)", y: "Нэг хувийн өртөг, ₮", type: "line", series: [{ n: P.tech === "ep" ? "Дижитал (тонер)" : "Дижитал (inkjet)", c: "#7c3aed" }, { n: "Офсет", c: "#0f766e" }], xr: [100, 5000], yr: [0, Math.max(400, u * 2)], lines: [{ x: +P.run, n: "Захиалга", c: "#f59e0b" }] });
      const a = [], b = []; for (let n = 100; n <= 5000; n += 100) { a.push([n, +u.toFixed(1)]); b.push([n, +(OFF_SET / n + OFF_PER).toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b);
    }
  }
  function startJob() { if (job) { X.note("Ажил хэвлэгдэж байна"); return; } doRip(); job = { t: 0, n: +P.run, sim: 0 }; done = 0; SH.forEach((s, i) => { s.x = -5 - i * 1.9; drawRec(s, i); s.m.visible = i === 0; }); X.step(2); drawMon(); }

  return {
    title: "Дижитал хэвлэл: inkjet ба тонер, дуслын байрлалын алдаа, хувьсах өгөгдөл (VDP) ба эргэлтийн цэг",
    goal: "Пьезо inkjet-ийн <b>давтамж, dpi, шидэлтийн зай</b>-аас хурд ба дуслын байрлалын алдааг, дуслын эзэлхүүнээс бүрхэлт ба <b>мл/м²</b>-ийг тооцох; электрофотографийн <b>PIDC</b> ба <b>q/m</b>-ээс тонерын масс, бохирдлыг үнэлэх; <b>PDF/VT</b>-ийн давтагдах объектоор RIP-ийн гүйцэтгэлийг хөдөлгүүртэй харьцуулж гацаа олох; офсеттой <b>эргэлтийн цэгийн</b> тиражийг олох.",
    kit: ["Хуудсан inkjet хэвлэгч (page-wide, CMYK пьезо толгой)", "Тонерын (электрофотограф) хэвлэгч", "RIP сервер (4 цөм), PDF/VT ажил", "Хувьсах өгөгдлийн файл (CSV, 400 бичлэг)", "Микроскоп (дуслын байрлал), денситометр"],
    theory: "<p><b>Inkjet:</b> хамгийн их хурд v = f / (dpi/25.4) (f — сопло бүрийн давтамж). Дусал нисэх хугацаа t = h/v<sub>д</sub> (h — шидэлтийн зай, v<sub>д</sub> ≈ 7 м/с); хурдны хэлбэлзэл σ<sub>v</sub>-ээс байрлалын алдаа σ = v·h·σ<sub>v</sub>/v<sub>д</sub>, том зайд агаарын урсгал ба хиймэл дусал (satellite) нэмэгдэнэ (≈ 1.5·h²·v/0.5 мкм, сургалтын загвар). Дуслын диаметр d = ∛(6V/π), цаасанд ~2 дахин тэлнэ; бүрэн бүрхэхэд цэг ≥ √2·пиксел. Бэх: мл/м² = бүрхэлт·(dpi/0.0254)²·V.</p>" +
      "<p><b>Электрофотограф:</b> OPC-г V₀ ≈ −650 В цэнэглэж, лазераар PIDC: V = V<sub>r</sub> + (V₀ − V<sub>r</sub>)·e<sup>−E/E₀</sup>; хөгжүүлэх потенциал ΔV = |V<sub>bias</sub> − V|; тонерын масс M/A ∝ ΔV / (q/m). q/m бага — их тонер, арын бохирдол (fog); их — цайвар хэвлэлт.</p>" +
      "<p><b>VDP (ISO 16612-2 PDF/VT):</b> статик давхаргыг нэг удаа RIP-лээд кэшлэвэл хуудас бүрд зөвхөн хувьсах хэсгийг: t = t<sub>хувьсах</sub> + t<sub>бүтэн</sub>/N. Гүйцэтгэл = min(RIP, хөдөлгүүр). <b>Эргэлтийн цэг:</b> N* = бэлтгэл<sub>офсет</sub> / (нэгж<sub>дижитал</sub> − нэгж<sub>офсет</sub>). Үнэ, тогтмолууд — сургалтын утга.</p>",
    safety: "Inkjet толгойг гараар бүү арчи (соплын хавтан гэмтэнэ), цэвэрлэгээг автомат горимоор; тонерын нунтаг амьсгалд орохоос сэргийл (тоосны маск, хог сорогч — энгийн тоос сорогч хориотой, тэсрэх эрсдэл); халаагч 180 °C — хөргөж байж гацсан цаас гаргана.",
    steps: ["Технологи ба нягтралыг сонгож хурд, бүрхэлтийг тооцно", "Шидэлтийн зай, хурдны хэлбэлзлээр дуслын байрлалын алдааг шалгана", "Хувьсах өгөгдлийн ажлыг RIP-лээд хэвлэнэ", "Кэш (PDF/VT)-тэй ба кэшгүй RIP-ийн гацааг харьцуулна", "Офсеттой эргэлтийн цэгийг олно", "Захиалгад тохирох технологийг дүгнэнэ"],
    params: [
      { k: "tech", n: "Технологи", opts: [["ij", "Пьезо inkjet"], ["ep", "Электрофотограф (тонер)"]], v: "ij" },
      { k: "dpi", n: "Нягтрал", opts: [["600", "600 dpi"], ["1200", "1200 dpi"]], v: "1200" },
      { k: "drop", n: "Дуслын эзэлхүүн (inkjet)", u: "пл", min: 2, max: 12, step: 0.5, v: 4 },
      { k: "freq", n: "Соплын давтамж (inkjet)", u: "кГц", min: 10, max: 60, step: 5, v: 30 },
      { k: "gap", n: "Шидэлтийн зай (inkjet)", u: "мм", min: 0.5, max: 3, step: 0.1, v: 1.0 },
      { k: "sv", n: "Дуслын хурдны хэлбэлзэл σ", u: "%", min: 1, max: 8, step: 0.5, v: 3 },
      { k: "qm", n: "Тонерын цэнэг q/m (тонер)", u: "мкКл/г", min: 15, max: 45, step: 1, v: 30 },
      { k: "cov", n: "Дундаж бүрхэлт (CMYK нийлбэр)", u: "%", min: 10, max: 250, step: 10, v: 120 },
      { k: "vdp", n: "Хувьсах хэсгийн хувь", u: "%", min: 5, max: 100, step: 5, v: 20 },
      { k: "cache", n: "PDF/VT давтагдах объектын кэш", bool: true, v: false },
      { k: "run", n: "Тираж (хувь)", min: 100, max: 5000, step: 100, v: 1000 },
      { k: "cv", n: "График", opts: [["cost", "Нэг хувийн өртөг ба тираж"], ["place", "Шидэлтийн зай → байрлалын алдаа"]], v: "cost" },
    ],
    actions: [{ k: "print", n: "VDP ажил хэвлэх", pri: true, icon: "play" }, { k: "place", n: "Дуслын байрлал хэмжих", icon: "search" }, { k: "rip", n: "RIP-ийн гүйцэтгэл", icon: "zap" }, { k: "cost", n: "Эргэлтийн цэг", icon: "info" }, { k: "data", n: "Шинэ өгөгдлийн файл", icon: "shuffle" }, { k: "grade", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Хувь", y: "₮", type: "line", series: [{ n: "Дижитал" }, { n: "Офсет" }] },
    cols: ["Алхам", "Тохиргоо", "Тоо", "Үр дүн"],
    view: { pos: [0, 6.0, 11.4], target: [-0.2, 1.1, -0.4] },
    reset() { seed = newSeed(); genRecs(); job = null; done = 0; plc = rip = cost = null; graded = false; SH.forEach((s) => (s.m.visible = false)); IJ.visible = P.tech !== "ep"; EP.visible = P.tech === "ep"; tray.scale.y = 1; drawMon(); setChart(); X.result(null); },
    onParam(k) { IJ.visible = P.tech !== "ep"; EP.visible = P.tech === "ep"; if (rip) doRip(); if (cost) doCost(); if (k === "run" && job) X.note("Тираж дараагийн ажилд хэрэглэгдэнэ"); drawMon(); setChart(); },
    onAction(k) {
      const e = eng();
      if (k === "print") { startJob(); X.step(0); }
      else if (k === "place") { if (P.tech === "ep") { X.row(["Тонер", `q/m ${P.qm} мкКл/г, ΔV ${nf(e.dV, 0)} В`, +nf(e.ma, 2), `M/A ${nf(e.ma, 2)} г/м², D ≈ ${nf(e.D, 2)}, fog ${nf(e.fog, 4)}${e.fog > 0.004 ? " ✗ бохирдол" : ""}`]); X.step(1); return; }
        plc = e; X.setParam("cv", "place"); setChart(); X.step(1);
        X.row(["Дуслын байрлал", `${P.dpi} dpi, ${P.drop} пл, h ${P.gap} мм, σv ${P.sv} %`, +nf(e.sg, 2), `${nf(e.v * 60, 1)} м/мин; σ/пиксел ${nf(e.sg / pitch() * 100, 0)} %; цэг ${nf(e.dot, 0)}/${nf(e.need, 0)} мкм ${e.fill ? "✓" : "✗"}`]);
        X.result(`<b>Дуслын байрлал:</b> хурд ${nf(e.v * 60, 1)} м/мин-д нисэх хугацаа ${nf(+P.gap / VD * 1000, 0)} мкс; хурдны хэлбэлзлээс ${nf(e.sp, 1)} мкм, агаарын урсгалаас ${nf(e.air, 1)} мкм → нийт σ = <b>${nf(e.sg, 1)} мкм</b> (пикселийн ${nf(e.sg / pitch() * 100, 0)} %). ${e.sg > pitch() / 4 ? "¼ пикселээс их — судал (banding), ширхэглэг харагдана: шидэлтийн зайг багасга." : "Хүлцэлд байна."} ${e.fill ? "" : `Дусал ${P.drop} пл хэт жижиг — ${P.dpi} dpi-д цагаан шугам үлдэнэ.`}`); }
      else if (k === "rip") { const r = doRip(); X.step(3);
        X.row(["RIP", `${P.cache ? "PDF/VT кэштэй" : "кэшгүй"}, хувьсах ${P.vdp} %`, +nf(r.thr, 0), `RIP ${nf(r.rppm, 0)} / хөдөлгүүр ${nf(r.eppm, 0)} хуудас/мин → гацаа: ${r.bott}`]);
        X.result(`<b>RIP:</b> бүтэн хуудас ${nf(r.tf, 2)} с, хувьсах хэсэг ${nf(r.tv, 2)} с. ${P.cache ? "Статик давхаргыг нэг удаа RIP-лэв" : "Хуудас бүрийг бүтнээр нь RIP-лэж байна"} → ${nf(r.rppm, 0)} хуудас/мин, хөдөлгүүр ${nf(r.eppm, 0)}. Гацаа: <b>${r.bott}</b>; ${P.run} хувь ≈ ${nf(+P.run / r.thr, 1)} мин.`); }
      else if (k === "cost") { const c = doCost(); X.setParam("cv", "cost"); setChart(); X.step(4);
        X.row(["Эргэлтийн цэг", `${P.tech === "ep" ? "тонер" : "inkjet"} ${nf(c.unit, 0)} ₮/х, офсет ${mnt(OFF_SET)} + ${OFF_PER} ₮/х`, Number.isFinite(c.be) ? Math.round(c.be) : "—", Number.isFinite(c.be) ? `${grp(c.be)} хувиас дээш офсет хямд` : "дижитал үргэлж хямд"]);
        X.result(`<b>Эргэлтийн цэг:</b> N* = ${mnt(OFF_SET)} / (${nf(c.unit, 0)} − ${OFF_PER}) ≈ <b>${Number.isFinite(c.be) ? grp(c.be) : "∞"} хувь</b>. Захиалга ${P.run} хувь — ${+P.run < c.be ? "дижитал хэвлэл хямд, хувьсах өгөгдөл боломжтой" : "офсет хямд (гэхдээ хувьсах өгөгдөл хэвлэж чадахгүй)"}.`); }
      else if (k === "data") { seed = (seed * 1664525 + 1013904223) >>> 0; genRecs(); SH.forEach((s, i) => { if (s.m.visible) drawRec(s, s.rec >= 0 ? s.rec : i); }); X.note("Шинэ өгөгдлийн файл (400 бичлэг)"); }
      else if (k === "grade") {
        const r = rip || doRip(), c = cost || doCost(); let s = 100; const m = [];
        if (P.tech === "ij") { if (e.sg > pitch() / 4) { s -= 20; m.push("дуслын байрлал > ¼ пиксел"); } if (!e.fill) { s -= 20; m.push("бүрхэлт дутуу (цагаан шугам)"); } if (e.ml > 14) { s -= 10; m.push("бэх их — цаас долгиорно, хатаалт удаан"); } }
        else if (e.fog > 0.004 || e.D < 1.3) { s -= 20; m.push(e.fog > 0.004 ? "тонерын бохирдол" : "цайвар хэвлэлт (q/m их)"); }
        if (r.rppm < r.eppm) { s -= 15; m.push("RIP гацаа — кэш асаа"); } if (+P.run > c.be) { s -= 15; m.push("энэ тиражид офсет хямд"); }
        graded = true; X.step(5); X.result(`<b>Дижитал хэвлэлийн үнэлгээ: ${Math.max(0, s)}/100.</b> ${P.tech === "ep" ? "Тонер" : "Inkjet"}, ${P.dpi} dpi: ${nf(e.perA4, 0)} ₮/хуудас, гүйцэтгэл ${nf(r.thr, 0)} хуудас/мин, эргэлтийн цэг ${Number.isFinite(c.be) ? grp(c.be) : "∞"} хувь. ${m.length ? "Засах: " + m.join("; ") + "." : "Тохиргоо оновчтой."}`);
      }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (job) {
        const rate = Math.max(0.5, Math.min(rip.thr / 60 * 6, 4)), spd = 1.9 * rate; job.t += dt; job.sim += dt * rate;
        const stp = Math.max(1, Math.round(job.n / 60));
        for (const s of SH) { s.x += spd * dt; s.m.position.x = s.x; s.m.visible = s.x > -5.3 && s.x < 5.0; if (s.x >= 5.0) { done = Math.min(job.n, done + stp); s.x -= NS * 1.9; if (done < job.n) drawRec(s, (s.rec + NS * stp) % recs.length); } }
        tray.scale.y = 1 + Math.min(12, done / Math.max(1, job.n) * 12);
        if (P.tech === "ep") { opc.rotation.z -= dt * 4; fuser[0].rotation.z -= dt * 6; fuser[1].rotation.z += dt * 6; }
        else for (let i = 0; i < NDp; i++) { dph[i] = (dph[i] + dt * 3) % 1; dpos[i * 3 + 1] = 1.07 - dph[i] * 0.14; }
        if (!(P.tech === "ep")) dgeo.attributes.position.needsUpdate = true;
        for (let i = 0; i < 12; i++) { const on = Math.sin(t * 9 + i * 1.7) > 0; put(leds, i, -5.95 + (i % 4) * 0.22, 0.5 + ((i / 4) | 0) * 0.7, -1.89, on ? 1 : 0.2, on ? 1 : 0.2, 1); } leds.instanceMatrix.needsUpdate = true;
        if (gd(dt)) drawMon();
        if (done >= job.n || job.t > 25) { const n = job.n, r = rip; job = null; done = n; SH.forEach((s) => (s.m.visible = false)); drawMon(); X.step(0);
          X.row(["VDP хэвлэлт", `${P.tech === "ep" ? "тонер" : "inkjet"}, ${P.cache ? "кэштэй" : "кэшгүй"}`, n, `${nf(r.thr, 0)} хуудас/мин → ${nf(n / r.thr, 1)} мин; гацаа ${r.bott}`]); }
      }
    },
    read() {
      const e = eng(), r = [[P.tech === "ep" ? "Хөдөлгүүр" : "Хурд", P.tech === "ep" ? `${e.ppm} A4/мин` : `${nf(e.v * 60, 1)} м/мин`], ["Нэг хуудасны өртөг", nf(e.perA4, 0), "₮"]];
      if (P.tech === "ij") r.push(["Дуслын байрлал σ", nf(e.sg, 1), "мкм"], ["Бэх", nf(e.ml, 1), "мл/м²"]); else r.push(["Тонерын масс", nf(e.ma, 2), "г/м²"], ["Арын бохирдол", nf(e.fog, 4)]);
      if (rip) r.push(["RIP / хөдөлгүүр", `${nf(rip.rppm, 0)} / ${nf(rip.eppm, 0)}`, "х/мин"]); if (job) r.push(["Хэвлэсэн", `${done}/${job.n}`]);
      return r;
    },
    busy: () => !!job,
    snap: () => ({ seed, job: !!job, done, plc: !!plc, rip: !!rip, cost: !!cost }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; genRecs(); }
      if (s.rip) doRip(); if (s.cost) doCost(); if (s.plc && P.tech === "ij") plc = eng();
      if (s.job && !job) startJob(); else if (!s.job && job) { job = null; SH.forEach((q) => (q.m.visible = false)); }
      if (job) done = num(s.done, 0, job.n, done) | 0; IJ.visible = P.tech !== "ep"; EP.visible = P.tech === "ep"; drawMon(); setChart();
    },
    dispose() { B.free(); },
  };
};
/* ======================= flexo — repeat ба араа, хавтангийн гажилт, анилокс, даралт ======================= */
M.flexo = (X) => {
  const P = X.p, B = bag(X);
  const CP = 3.175, TB = { "1.14": 0.125, "1.70": 0.178, "2.84": 0.178 }, SUB = { film: { n: "BOPP хальс", Di: 1.8, m: 4, t2: 0.5, tvi: 14 }, paper: { n: "Шошгоны цаас", Di: 1.6, m: 3.5, t2: 0.55, tvi: 18 } }, SOL = 0.35;
  let seed = 1, mount = null, prt = null, run = false, rot = 0, graded = false, hist = [];
  function calc(o = {}) {
    const v = (k) => +(o[k] ?? P[k]);
    const R = v("teeth") * CP, pt = v("pt"), tb = TB[P.pt] ?? 0.125, tape = v("tape"), Dp = R / Math.PI, Dc = Dp - 2 * (pt + tape);
    const nA = Math.floor(R / (v("lab") + 3)), gap = nA ? R / nA - v("lab") : NaN, K = 2 * Math.PI * (pt - tb), dist = K / R * 100, corrI = 100 - dist;
    const printed = v("lab") * (v("corr") / 100) * R / (R - K), err = printed - v("lab");
    const s = SUB[P.sub] || SUB.film, V = 1.55 * v("bcm"), t1 = clamp(0.42 - 0.00008 * (v("alpi") - 400), 0.3, 0.45), wet = V * t1 * s.t2, dry = wet * SOL, cf = 1 - Math.exp(-(v("imp") + 10) / 25);
    const ratio = v("alpi") / v("plpi"), d2 = 2 * Math.sqrt(0.02 / Math.PI) * (25.4 / v("plpi")), co = 25.4 / v("alpi") * 0.85, dip = ratio < 4.5 || d2 < 1.5 * co;
    const D = tollenaar(dry, s.Di, s.m) * cf, tvi = s.tvi + 0.1 * v("imp") + (ratio < 4.5 ? 3 * (4.5 - ratio) ** 2 : 0) + 3 * Math.max(0, dry - 1), halo = v("imp") > 100;
    return { R, Dp, Dc, nA, gap, K, dist, corrI, printed, err, V, t1, wet, dry, D, tvi, ratio, d2, co, dip, halo, cf };
  }

  /* ---- 3D: CI хүрд, хэвлэх секц (анилокс, камерын ракель, хавтангийн цилиндр + араа), тууз ---- */
  const DR = 1.8, DX = 1.2, DY = 2.2, LZ = 2.4, RA = 0.35;
  X.add(X.box(7.4, 0.35, 3.0, "#334155"), -0.6, 0, 0); X.add(X.box(6.8, 4.4, 0.16, "#64748b", { m: 0.3 }), -0.6, 0.35, -1.4);
  const drum = hcyl(X, DR, LZ, "#cbd5e1", DX, DY, 0, "z", null, { m: 0.85, r: 0.25, seg: 64 }); X.tag(drum, "Төв даралтын (CI) хүрд — температур тогтворжсон");
  const [wcv, wc] = canvas(1024, 256), wtex = B.t(wcv);
  const web = new T.Mesh(new T.CylinderGeometry(DR + 0.012, DR + 0.012, LZ * 0.9, 64, 1, true, Math.PI * 0.55, Math.PI * 1.1), B.b(wtex, { side: true })); web.geometry.rotateX(Math.PI / 2); web.position.set(DX, DY, 0); X.g.add(web);
  const pcG = new T.Group(); X.add(pcG); const pcyl = hcyl(X, 1, LZ, "#94a3b8", 0, 0, 0, "z", pcG, { m: 0.8, r: 0.3 });
  const [plcv, plc] = canvas(1024, 256), pltex = B.t(plcv); const pshell = hcyl(X, 1.02, LZ * 0.8, B.b(pltex), 0, 0, 0, "z", pcG, { open: true, seg: 48 });
  const teeth = imesh(X, new T.BoxGeometry(0.03, 0.05, 0.12), B.m("#a16207", { m: 0.7, r: 0.35 }), 160, pcG); X.tag(pcyl, "Хавтангийн цилиндр (ханцуй + наалтын тууз + фотополимер хавтан), араа 1/8″ CP");
  const anx = hcyl(X, RA, LZ, B.m("#9ca3af", { m: 0.9, r: 0.2 }), 0, 0, 0, "z"); X.tag(anx, "Анилокс булул — керамик, лазер сийлбэртэй эс (60°)");
  const chamber = X.add(X.box(0.35, 0.7, LZ, "#1e3a8a", { m: 0.3 }), 0, 0, 0); X.tag(chamber, "Камерын ракель (хоёр ир) — бэхийг анилоксоос хусаж эзэлхүүнийг тогтооно");
  const inkM = B.m("#0ea5e9", { r: 0.4 }); X.add(X.cyl(0.35, 0.3, 0.6, inkM), -4.6, 0.35, 1.0); X.label("Бэхний сав", [-4.6, 1.2, 1.0]);
  const mon = stand(X, 2.6, 1.5, 0.5); X.add(mon.g, -4.5, 0.35, -1.3); mon.g.rotation.y = 0.35;
  function place(c) {
    const rp = c.Dp / 200; pcG.position.set(DX - DR - rp, DY, 0); pcyl.scale.set(rp, rp, 1); pshell.scale.set(rp, rp, 1);
    const n = Math.min(160, +P.teeth); for (let i = 0; i < 160; i++) { if (i >= n) { hide(teeth, i); continue; } const a = i / n * TAU; _q.setFromAxisAngle(_v.set(0, 0, 1), a); _m4.compose(_v.set(Math.cos(a) * (rp + 0.02), Math.sin(a) * (rp + 0.02), LZ / 2 + 0.06), _q, _s.set(1, 1, 1)); teeth.setMatrixAt(i, _m4); }
    teeth.instanceMatrix.needsUpdate = true; const ax = DX - DR - 2 * rp - RA; anx.position.set(ax, DY, 0); chamber.position.set(ax - RA - 0.16, DY - 0.35, 0);
  }
  function drawWeb(c) {
    const g = wc, W = 1024, H = 256; g.fillStyle = P.sub === "paper" ? "#fafaf9" : "#e0f2fe"; g.fillRect(0, 0, W, H); if (!c.nA) { txt(g, "Шошго repeat-д багтахгүй", W / 2, H / 2, { f: F(28, 800), a: "center", c: "#b91c1c" }); wtex.needsUpdate = true; return; }
    const s = W / c.R, col = lab2css(...inkLab([95, 0, -2], [55, -37, -50], c.D / 1.4, [0, 0, 0]));
    for (let i = 0; i < c.nA; i++) { const x = i * (c.printed + c.gap) * s, w = c.printed * s; g.fillStyle = col; rr(g, x + 4, 24, w - 8, H - 48, 10); g.fill();
      txt(g, `${nf(c.printed, 2)} мм`, x + w / 2, H / 2 - 18, { f: fit(g, "000.00 мм", w - 16, 26, 800), a: "center", c: "#fff" }); txt(g, `${c.err >= 0 ? "+" : ""}${nf(c.err, 2)}`, x + w / 2, H / 2 + 22, { f: F(22, 800), a: "center", c: Math.abs(c.err) <= 0.2 ? "#bbf7d0" : "#fecaca" }); }
    if (c.halo) { g.strokeStyle = "rgba(14,116,144,0.6)"; g.lineWidth = 6; for (let i = 0; i < c.nA; i++) g.strokeRect(i * (c.printed + c.gap) * s + 2, 22, c.printed * s - 4, H - 44); }
    wtex.needsUpdate = true;
    const p = plc; p.fillStyle = "#b45309"; p.fillRect(0, 0, 1024, 256); for (let i = 0; i < c.nA; i++) { const x = i * (+P.lab * +P.corr / 100 + c.gap) * s; p.fillStyle = "#78350f"; p.fillRect(x + 6, 30, +P.lab * +P.corr / 100 * s - 12, 196); } pltex.needsUpdate = true;
  }
  function drawMon(c) {
    mon.scr.set((g, W, H) => {
      txt(g, `Анилокс ${P.alpi} lpi · ${P.bcm} BCM`, 20, 32, { f: F(28, 800), c: "#93c5fd" });
      const cw = Math.max(18, Math.min(60, 9000 / +P.alpi)), open = 0.85, x0 = 30, y0 = 70; g.fillStyle = "#475569"; g.fillRect(x0, y0, 420, H - 100);
      g.save(); g.beginPath(); g.rect(x0, y0, 420, H - 100); g.clip(); g.fillStyle = "#0c4a6e";
      for (let r = 0; r * cw * 0.87 < H; r++) for (let q = 0; q * cw < 440; q++) { const cx = x0 + q * cw + (r % 2 ? cw / 2 : 0), cy = y0 + r * cw * 0.87; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; g.lineTo(cx + Math.cos(a) * cw * open / 2, cy + Math.sin(a) * cw * open / 2); } g.fill(); }
      const dd = Math.max(6, c.d2 / (25.4 / +P.alpi) * cw); g.fillStyle = c.dip ? "#ef4444" : "#facc15"; g.beginPath(); g.arc(x0 + 210, y0 + (H - 100) / 2, dd / 2, 0, TAU); g.fill(); g.restore();
      const L2 = [`Эзэлхүүн ${nf(c.V, 2)} см³/м²`, `Нойтон ${nf(c.wet, 2)} мкм`, `Хуурай ${nf(c.dry, 2)} мкм`, `D = ${nf(c.D, 2)}`, `Харьцаа ${nf(c.ratio, 1)} : 1`, c.dip ? "Цэг эсэд унана!" : "Цэг эс дээр тогтоно"];
      L2.forEach((t, i) => txt(g, t, 470, 90 + i * 44, { f: fit(g, t, W - 490, 26), c: i === 5 && c.dip ? "#fca5a5" : "#e2e8f0" }));
    });
  }
  function upd() { const c = calc(); place(c); drawWeb(c); drawMon(c); return c; }
  function setChart() {
    if (P.cv === "imp") {
      X.chartCfg({ x: "Даралт (kiss-ээс дээш), мкм", y: "TVI₅₀, % · нягт ×10", type: "line", series: [{ n: "TVI₅₀", c: "#7c3aed" }, { n: "Нягт D ×10", c: "#0284c7" }], xr: [0, 150], yr: [0, 40], lines: [{ x: +P.imp, n: "Одоогийн", c: "#f59e0b" }, { x: 100, n: "Halo эхлэх", c: "#dc2626" }] });
      const a = [], b = []; for (let i = 0; i <= 150; i += 10) { const c = calc({ imp: i }); a.push([i, +c.tvi.toFixed(2)]); b.push([i, +(c.D * 10).toFixed(2)]); } X.plotSet(0, a); X.plotSet(1, b);
    } else {
      X.chartCfg({ x: "Анилоксын эзэлхүүн, BCM", y: "Цул нягт D", type: "both", series: [{ n: "Тооцоо", c: "#0284c7" }, { n: "Хэмжилт", c: "#dc2626" }], xr: [1, 8], yr: [0, 2], lines: [{ y: 1.3, n: "1.30", c: "#16a34a" }, { y: 1.45, n: "1.45", c: "#16a34a" }] });
      const a = []; for (let v = 1; v <= 8.001; v += 0.25) a.push([+v.toFixed(2), +calc({ bcm: v }).D.toFixed(3)]); X.plotSet(0, a); X.plotSet(1, hist.map((h) => [h.bcm, h.D]));
    }
  }
  return {
    title: "Флексо хэвлэл: repeat ба араа, хавтангийн гажилтын нөхөлт, анилокс эзэлхүүн ба даралт",
    goal: "Арааны шүдний тооноос <b>repeat</b>, хавтангийн цилиндрийн диаметр, шошгоны байршлыг тооцох; фотополимер хавтанг ороохоос үүсэх <b>гажилтыг</b> K = 2π(t − t<sub>суурь</sub>)-ээр нөхөх; <b>анилоксын</b> шугам ба BCM-ээс нойтон/хуурай хальс ба нягтыг тооцож, анилокс/хавтангийн харьцаа (dot dipping) ба <b>даралтын</b> TVI, halo-д үзүүлэх нөлөөг судлах.",
    kit: ["CI флексо машины нэг секц", "Керамик анилокс (200–1200 lpi, 1–8 BCM)", "Камерын ракель, усан/уусгагчийн бэх (хатуу бодис 35 %)", "Фотополимер хавтан 1.14 / 1.70 / 2.84 мм, наалтын тууз", "Ханцуй ба араа (1/8″ circular pitch)", "Денситометр, луп, микрометр"],
    theory: "<p><b>Repeat:</b> R = N<sub>шүд</sub>·3.175 мм (1/8″ CP), хуваах (pitch) диаметр D<sub>p</sub> = R/π; цилиндр (ханцуй)-ийн диаметр = D<sub>p</sub> − 2(t<sub>хавтан</sub> + t<sub>тууз</sub>). Шошго тойрогт n = ⌊R/(L + 3)⌋, завсар R/n − L.</p>" +
      "<p><b>Гажилт:</b> хавтгай хавтанг цилиндрт ороход гадаргуу нь саармаг тэнхлэгээс (полиэстер суурь) холдож сунана: K = 2π(t − t<sub>суурь</sub>), гажилт % = K/R·100. Эх зургийг хэвлэх чиглэлд (100 − K/R·100) %-иар агшааж хавтанг гаргана.</p>" +
      "<p><b>Анилокс:</b> 1 BCM (тэрбум мкм³/инч²) = 1.55 см³/м². Нойтон хальс = V·t<sub>1</sub>·t<sub>2</sub> (анилокс → хавтан ≈ 0.3–0.45, хавтан → материал ≈ 0.5), хуурай = нойтон × хатуу бодис; нягт — Толленаар–Эрнст. Анилокс/хавтангийн шугамын харьцаа ≥ 4.5–6 : 1 ба 2 %-ийн цэг эсийн нүхнээс ≥ 1.5 дахин том — эс бөгөөс цэг эсэд унана (dot dipping).</p>" +
      "<p><b>Даралт:</b> «kiss» (зөвхөн хүрэлцэх) байрлалаас дээш мкм тутамд цэг шахагдаж TVI өснө; ~100 мкм-ээс дээш ирмэгт бэх шахагдаж halo үүснэ. Зорилт (сургалтын утга): процессын цэнхэр D 1.30–1.45, TVI₅₀ ≤ 22 %, урт ±0.2 мм.</p>",
    safety: "Анилокс ба CI хүрдний хавчих цэгт гар хүргэхгүй; ракелийн ир маш хурц — тусгай бээлийтэй солино; уусгагчийн бэх шатамхай — газардуулга, статик цахилгаан арилгагч, агааржуулалт; хавтан угаагчийн уурыг амьсгалахгүй.",
    steps: ["Шошгоны урт ба арааны шүдээр repeat ба тойрог дахь тоог тооцно", "Хавтангийн зузаанаар гажилтыг тооцож эх зургийг нөхнө", "Хавтанг цилиндрт наалдуулж (mount) урт хэмжинэ", "Анилоксын шугам ба BCM-ийг хавтангийн шугамтай тулгана", "Даралтыг kiss-ээс тохируулж хэвлэж нягт, TVI хэмжинэ", "Тохиргоог дүгнэнэ"],
    params: [
      { k: "lab", n: "Шошгоны урт (хэвлэх чиглэл)", u: "мм", min: 60, max: 200, step: 1, v: 85 },
      { k: "teeth", n: "Арааны шүдний тоо", min: 60, max: 160, step: 1, v: 112 },
      { k: "pt", n: "Хавтангийн зузаан", opts: [["1.14", "1.14 мм (суурь 0.125)"], ["1.70", "1.70 мм (суурь 0.178)"], ["2.84", "2.84 мм (суурь 0.178)"]], v: "1.14" },
      { k: "tape", n: "Наалтын тууз", opts: [["0.38", "0.38 мм"], ["0.50", "0.50 мм"], ["0.55", "0.55 мм"]], v: "0.50" },
      { k: "corr", n: "Эх зургийн масштаб (хэвлэх чиглэл)", u: "%", min: 97, max: 100, step: 0.05, v: 100 },
      { k: "alpi", n: "Анилоксын шугам", u: "lpi", min: 200, max: 1200, step: 50, v: 500 },
      { k: "bcm", n: "Анилоксын эзэлхүүн", u: "BCM", min: 1, max: 8, step: 0.1, v: 3.0 },
      { k: "plpi", n: "Хавтангийн растр", u: "lpi", min: 85, max: 175, step: 5, v: 150 },
      { k: "imp", n: "Даралт (kiss-ээс дээш)", u: "мкм", min: 0, max: 150, step: 10, v: 60 },
      { k: "sub", n: "Хэвлэх материал", opts: [["film", SUB.film.n], ["paper", SUB.paper.n]], v: "film" },
      { k: "cv", n: "График", opts: [["bcm", "BCM → цул нягт"], ["imp", "Даралт → TVI, нягт"]], v: "bcm" },
    ],
    actions: [{ k: "mount", n: "Хавтан наах (mount)", pri: true, icon: "board" }, { k: "run", n: "Хэвлэх / зогсоох", icon: "play" }, { k: "meas", n: "Шошго хэмжих", icon: "search" }, { k: "kiss", n: "Kiss тохируулах", icon: "minus" }, { k: "grade", n: "Дүгнэх", icon: "check" }],
    chart: { x: "BCM", y: "D", type: "both", series: [{ n: "Тооцоо" }, { n: "Хэмжилт" }] },
    cols: ["Алхам", "Тохиргоо", "Тоо", "Үр дүн"],
    view: { pos: [-5.0, 4.8, 8.6], target: [-0.6, 1.9, 0] },
    reset() { seed = newSeed(); mount = prt = null; run = false; rot = 0; hist = []; graded = false; upd(); setChart(); X.result(null); X.act("run", { n: "Хэвлэх", icon: "play" }); },
    onParam(k) { const c = upd(); if (mount && ["teeth", "pt", "tape", "corr", "lab"].includes(k)) mount = c; setChart(); },
    onAction(k) {
      const c = calc();
      if (k === "mount") { mount = c; X.step(0); X.step(1); X.step(2);
        X.row(["Mount", `${P.teeth} шүд, хавтан ${P.pt} + тууз ${P.tape} мм, масштаб ${nf(+P.corr, 2)} %`, +nf(c.R, 2), `D_ц ${nf(c.Dc, 2)} мм; ${c.nA} шошго, завсар ${nf(c.gap, 2)} мм; гажилт ${nf(c.dist, 2)} % → хэвлэсэн ${nf(c.printed, 2)} мм (${c.err >= 0 ? "+" : ""}${nf(c.err, 2)})`]);
        X.result(`<b>Mount:</b> repeat ${nf(c.R, 2)} мм, хуваах диаметр ${nf(c.Dp, 2)} мм, ханцуй ${nf(c.Dc, 2)} мм. ${c.nA ? `Тойрогт ${c.nA} шошго, завсар ${nf(c.gap, 2)} мм.` : "Шошго багтахгүй!"} K = 2π(${P.pt} − ${TB[P.pt]}) = ${nf(c.K, 2)} мм → гажилт <b>${nf(c.dist, 2)} %</b>; эх зургийг <b>${nf(c.corrI, 2)} %</b> болгох ёстой (одоо ${nf(+P.corr, 2)} %), хэвлэсэн урт ${nf(c.printed, 2)} мм.`); }
      else if (k === "run") { if (!mount) { X.note("Эхлээд хавтанг наана уу (mount)", true); return; } run = !run; X.act("run", { n: run ? "Зогсоох" : "Хэвлэх", icon: run ? "pause" : "play" }); X.step(4); }
      else if (k === "meas") { if (!mount) { X.note("Эхлээд хавтанг наана уу", true); return; } const r = rng(seed + hist.length * 31), D = c.D + r.g() * 0.01, tv = c.tvi + r.g() * 0.5, L2 = c.printed + r.g() * 0.03;
        prt = { D, tv, L: L2, c }; hist.push({ bcm: +P.bcm, D: +D.toFixed(3) }); if (hist.length > 60) hist.shift(); setChart(); X.step(3); X.step(4);
        X.row(["Хэмжилт", `${P.alpi} lpi/${P.bcm} BCM, ${P.imp} мкм, ${SUB[P.sub].n}`, +nf(D, 2), `TVI₅₀ ${nf(tv, 1)} %, урт ${nf(L2, 2)} мм, харьцаа ${nf(c.ratio, 1)}:1${c.dip ? ", dot dipping" : ""}${c.halo ? ", halo" : ""}`]); }
      else if (k === "kiss") { X.setParam("imp", 30); const c2 = upd(); setChart(); X.note(`Kiss + 30 мкм: D ${nf(c2.D, 2)}, TVI₅₀ ${nf(c2.tvi, 1)} %`); }
      else if (k === "grade") {
        if (!mount || !prt) { X.note("Эхлээд mount хийж, шошго хэмжинэ үү", true); return; } const q = prt.c; let s = 100; const m = [];
        if (!q.nA) { s -= 40; m.push("шошго багтахгүй"); } else if (q.gap < 3) { s -= 10; m.push("завсар < 3 мм"); }
        if (Math.abs(q.err) > 0.2) { s -= 25; m.push(`урт ${q.err >= 0 ? "+" : ""}${nf(q.err, 2)} мм — масштабыг ${nf(q.corrI, 2)} % болго`); }
        if (prt.D < 1.3 || prt.D > 1.5) { s -= 15; m.push(`нягт ${nf(prt.D, 2)} (1.30–1.45)`); } if (q.dip) { s -= 15; m.push("dot dipping — анилоксын шугамыг нэм"); } if (q.halo || prt.tv > 22) { s -= 15; m.push("даралт их (TVI/halo)"); }
        graded = true; X.step(5); X.result(`<b>Флексогийн үнэлгээ: ${Math.max(0, s)}/100.</b> Repeat ${nf(q.R, 1)} мм, гажилт ${nf(q.dist, 2)} %, урт ${nf(prt.L, 2)} мм, D ${nf(prt.D, 2)}, TVI₅₀ ${nf(prt.tv, 1)} %, анилокс/хавтан ${nf(q.ratio, 1)}:1. ${m.length ? "Засах: " + m.join("; ") + "." : "Бүх шалгуур хангагдсан."}`);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!run) return; const w = 1.2; rot += w * dt;
      drum.rotation.z -= w * dt; web.rotation.z -= w * dt; const rp = pcyl.scale.x; pcG.rotation.z += w * dt * DR / rp; anx.rotation.z -= w * dt * DR / RA;
    },
    read() { const c = calc(); return [["Repeat", nf(c.R, 2), "мм"], ["Ханцуйн диаметр", nf(c.Dc, 2), "мм"], ["Гажилт", nf(c.dist, 2), "%"], ["Шаардлагатай масштаб", nf(c.corrI, 2), "%"], ["Хэвлэсэн урт", nf(c.printed, 2), "мм"], ["Хуурай хальс", nf(c.dry, 2), "мкм"], ["Нягт D", nf(c.D, 2)], ["TVI₅₀", nf(c.tvi, 1), "%"]]; },
    busy: () => run,
    snap: () => ({ seed, mount: !!mount, run, hist: hist.slice(-30).map((h) => [h.bcm, h.D]), prt: prt ? [prt.D, prt.tv, prt.L] : null }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; const c = calc(); mount = s.mount ? c : null; // зураг onParam/reset-ээр аль хэдийн шинэчлэгдсэн
      if (!!s.run !== run) { run = !!s.run && !!mount; X.act("run", { n: run ? "Зогсоох" : "Хэвлэх", icon: run ? "pause" : "play" }); }
      const n0 = hist.length; if (Array.isArray(s.hist)) hist = s.hist.slice(-30).filter(Array.isArray).map((h) => ({ bcm: num(h[0], 1, 8, 3), D: num(h[1], 0, 3, 0) }));
      if (Array.isArray(s.prt) && mount) prt = { D: num(s.prt[0], 0, 3, 0), tv: num(s.prt[1], 0, 80, 0), L: num(s.prt[2], 0, 400, 0), c }; else if (!mount) prt = null;
      if (hist.length !== n0) setChart();
    },
    dispose() { B.free(); },
  };
};
/* ======================= mat — цаас ба бэхний шинж: грамм жин, зузаан, тунгалаг бус байдал, IGT pick, наалдамхай ======================= */
M.mat = (X) => {
  const P = X.p, B = bag(X);
  // сургалтын утга: нэрлэсэн g (г/м²), овор (см³/г), Кубелка–Мункийн s, k (м²/кг), IGT VVP (Н/м), дүүргэгч %
  const GR = { art: { n: "Бүрсэн арт цаас 115 г/м²", g: 115, bulk: 0.85, s: 90, k: 0.25, vvp: 80, f0: 25, c: "#fafaf9" }, off: { n: "Офсет цаас 80 г/м²", g: 80, bulk: 1.25, s: 55, k: 0.3, vvp: 55, f0: 15, c: "#fefce8" },
    lwc: { n: "LWC 60 г/м²", g: 60, bulk: 0.95, s: 75, k: 0.5, vvp: 45, f0: 20, c: "#f8fafc" }, news: { n: "Сонины цаас 45 г/м²", g: 45, bulk: 1.5, s: 50, k: 1.8, vvp: 30, f0: 8, c: "#e7e5e4" }, board: { n: "GC1 картон 250 г/м²", g: 250, bulk: 1.4, s: 40, k: 0.4, vvp: 70, f0: 10, c: "#f5f5f4" } };
  const OIL = { lo: 10, mid: 20, hi: 40 }, ORD = ["tK", "tC", "tM", "tY"];
  let seed = 1, gm = null, cal = null, opq = null, pick = null, tack = null, graded = false, busyT = 0, ptsOp = [], ptsPk = [];
  const gr = () => GR[P.grade] || GR.off;
  const sEff = () => gr().s * (1 + 0.025 * (+P.fill - gr().f0)), vvp = () => gr().vvp * (1 - 0.012 * (+P.fill - gr().f0));
  function km(g, s = sEff(), k = gr().k) { const a = 1 + k / s, b = Math.sqrt(a * a - 1), SW = s * g / 1000, Ri = a - b, R0 = 1 / (a + b / Math.tanh(b * SW)); return { Ri, R0, op: R0 / Ri * 100 }; }
  const trap = (prev, cur) => clamp(96 - 14 * Math.max(0, cur - prev + 1), 40, 96);

  /* ---- 3D: цаасны боодол, дугуй хайчуур, аналитик жин, микрометр, тунгалаг бусын хэмжүүр, IGT, инкометр ---- */
  X.add(X.box(15, 0.12, 4.6, "#d6d3d1", { r: 0.8 }), 0, 0, -0.2);
  const stack = X.add(X.box(1.5, 0.5, 2.1, "#fafaf9", { r: 0.9 }), -6.3, 0.12, 0.2); X.tag(stack, "Цаасны дээж (ISO 187 нөхцөлд 23 °C, 50 % RH-д тэнцвэржүүлсэн)");
  X.add(X.cyl(0.42, 0.45, 0.5, "#475569", { m: 0.4 }), -4.6, 0.12, 0.6); X.tag(X.g.children[X.g.children.length - 1], "Дугуй хайчуур — 100 см² дээж");
  X.add(X.rbox(1.4, 0.35, 1.5, 0.06, "#e2e8f0"), -2.8, 0.12, 0); const shield = X.add(X.box(1.1, 1.0, 1.1, X.glass()), -2.8, 0.47, -0.1);
  const pan = X.add(X.cyl(0.32, 0.32, 0.03, "#cbd5e1", { m: 0.8 }), -2.8, 0.5, -0.1); const balS = X.screen(0.9, 0.24, { px: 384, bg: "#0b1220" }); X.add(balS.mesh, -2.8, 0.3, 0.76); X.tag(shield, "Аналитик жин 0.1 мг (ISO 536)");
  const disc = X.add(X.cyl(0.28, 0.28, 0.01, B.m("#ffffff", { r: 0.9 })), -2.8, 0.53, -0.1); disc.visible = false;
  X.add(X.box(0.9, 0.2, 1.2, "#334155", { m: 0.4 }), -0.9, 0.12, 0); X.add(X.box(0.18, 1.1, 0.18, "#334155", { m: 0.4 }), -0.9, 0.12, -0.45);
  const anvil = X.add(X.cyl(0.13, 0.13, 0.3, "#cbd5e1", { m: 0.9 }), -0.9, 0.6, -0.05); const micS = X.screen(0.7, 0.3, { px: 320, bg: "#0b1220" }); X.add(micS.mesh, -0.9, 1.0, 0.1); X.tag(anvil, "Цаасны микрометр (ISO 534: 100 кПа, 2 см² гишгүүр)");
  X.add(X.rbox(1.2, 0.9, 1.2, 0.08, "#1e293b"), 1.0, 0.12, -0.3); const opS = X.screen(0.9, 0.3, { px: 384, bg: "#0b1220" }); X.add(opS.mesh, 1.0, 0.75, 0.31);
  X.add(X.box(0.5, 0.02, 0.5, "#111111"), 0.7, 0.12, 0.65); X.add(X.box(0.5, 0.02, 0.5, "#ffffff"), 1.3, 0.12, 0.65); X.label("Хар / цагаан дэвсгэр", [1.0, 0.5, 0.95]);
  const opSpec = X.add(X.cyl(0.24, 0.24, 0.02, B.m("#ffffff", { r: 0.9, op: 0.85 })), 0.7, 0.15, 0.65); X.tag(opSpec, "Тунгалаг бус байдал (ISO 2471): R₀ (хар дэвсгэр) / R∞ (дэвсгэр бүхий овоо)");
  X.add(X.box(1.6, 0.6, 1.0, "#7c2d12", { m: 0.2 }), 3.1, 0.12, -0.1); const sector = hcyl(X, 0.55, 0.12, "#a8a29e", 3.1, 1.15, -0.1, "z", null, { m: 0.8 });
  const [icv, ic] = canvas(1024, 160), itex = B.t(icv); plane(X, 1.55, 0.24, B.b(itex), 3.1, 0.74, 0.45); X.tag(sector, "IGT хэвлэлийн туршуур (ISO 3783) — хурдатгалтай хэвлэж pick эхлэх хурдыг хэмжинэ");
  X.add(X.box(1.6, 0.55, 1.1, "#334155", { m: 0.3 }), 5.6, 0.12, -0.2); const irol = [hcyl(X, 0.22, 0.9, "#cbd5e1", 5.25, 0.95, -0.2, "z", null, { m: 0.8 }), hcyl(X, 0.22, 0.9, "#1f2937", 5.6, 1.12, -0.2, "z"), hcyl(X, 0.22, 0.9, "#cbd5e1", 5.95, 0.95, -0.2, "z", null, { m: 0.8 })];
  const tkS = X.screen(1.2, 0.3, { px: 448, bg: "#0b1220" }); X.add(tkS.mesh, 5.6, 0.4, 0.36); X.tag(irol[1], "Инкометр (ASTM D4361) — бэхний наалдамхай (tack), 1200 эрг/мин, 32 °C");
  const mon = stand(X, 3.0, 1.6, 0.4); X.add(mon.g, 0.2, 0.12, -2.2);

  function drawIGT() {
    const c = ic, W = 1024, H = 160; c.fillStyle = gr().c; c.fillRect(0, 0, W, H); c.fillStyle = "#111827"; c.fillRect(20, 30, W - 40, 100);
    if (pick) { const x0 = 20 + (W - 40) * pick.pos, r = rng(seed ^ 0x77); c.fillStyle = gr().c; for (let i = 0; i < 160; i++) { const x = x0 + Math.pow(r(), 0.6) * (W - 20 - x0), y = 34 + r() * 92, w = 2 + r() * 6 * (x - x0) / (W - x0); c.fillRect(x, y, w, w * 0.7); }
      c.strokeStyle = "#ef4444"; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, 20); c.lineTo(x0, 140); c.stroke(); txt(c, `pick ${nf(pick.v, 2)} м/с`, Math.min(W - 160, x0 + 8), 16, { f: F(20, 800), c: "#b91c1c", b: "top" }); }
    itex.needsUpdate = true;
  }
  function drawMon() {
    mon.scr.set((c, W, H) => {
      txt(c, `Дээж: ${gr().n} · дүүргэгч ${P.fill} %`, 20, 32, { f: fit(c, `Дээж: ${gr().n} · дүүргэгч ${P.fill} %`, W - 40, 26, 800), c: "#93c5fd" });
      const L2 = [gm ? `Грамм жин ${nf(gm.m, 1)} ± ${nf(gm.s, 1)} г/м² (CV ${nf(gm.cv, 1)} %)` : "Грамм жин — хэмжээгүй", cal ? `Зузаан ${nf(cal.t, 0)} мкм, овор ${nf(cal.bulk, 2)} см³/г, нягт ${nf(cal.rho, 2)} г/см³` : "Зузаан — хэмжээгүй",
        opq ? `Тунгалаг бус ${nf(opq.op, 1)} %, R∞ ${nf(opq.Ri * 100, 1)} %` : "Тунгалаг бус байдал — хэмжээгүй", pick ? `IGT pick ${nf(pick.v, 2)} м/с (тос ${OIL[P.oil]} Па·с) → VVP ${nf(pick.vvp, 0)} Н/м` : "IGT — хэмжээгүй",
        tack ? `Наалдамхай K/C/M/Y: ${tack.t.map((v) => nf(v, 1)).join(" / ")}` : "Наалдамхай — хэмжээгүй", tack ? `Trap: C ${nf(tack.tr[0], 0)} %, M ${nf(tack.tr[1], 0)} %, Y ${nf(tack.tr[2], 0)} %` : ""];
      L2.forEach((t, i) => t && txt(c, t, 20, 84 + i * 46, { f: fit(c, t, W - 40, 24), c: "#e2e8f0" }));
    });
  }
  function setChart() {
    if (P.cv === "pick") {
      X.chartCfg({ x: "IGT тосны зуурамтгай, Па·с", y: "Pick эхлэх хурд, м/с", type: "both", series: [{ n: "VVP/η загвар", c: "#7c2d12" }, { n: "Хэмжилт", c: "#dc2626" }], xr: [5, 45], yr: [0, 8], lines: [{ y: +P.spd, n: "Машины хурд", c: "#2563eb" }] });
      const a = []; for (let e = 5; e <= 45; e += 1) a.push([e, +Math.min(8, vvp() / e).toFixed(3)]); X.plotSet(0, a); X.plotSet(1, ptsPk);
    } else {
      X.chartCfg({ x: "Грамм жин, г/м²", y: "Тунгалаг бус байдал, %", type: "both", series: [{ n: "Кубелка–Мунк (одоогийн s, k)", c: "#0f766e" }, { n: "Хэмжилт", c: "#dc2626" }], xr: [30, 300], yr: [60, 100], lines: [{ x: gr().g, n: "Нэрлэсэн", c: "#64748b" }] });
      const a = []; for (let g = 30; g <= 300; g += 5) a.push([g, +km(g).op.toFixed(2)]); X.plotSet(0, a); X.plotSet(1, ptsOp);
    }
  }
  function doGm() { const r = rng(seed ^ 0x101), q = gr(), m = []; for (let i = 0; i < 10; i++) m.push(q.g * (1 + r.g() * 0.012) * (1 + (+P.fill - q.f0) * 0.002)); gm = { list: m, m: mean(m), s: sdev(m) }; gm.cv = gm.s / gm.m * 100; disc.visible = true; busyT = 1.2; balS.set([`${nf(gm.list[9] / 100, 4)} г`]); }
  function doCal() { const r = rng(seed ^ 0x202), g = gm ? gm.m : gr().g, t = []; for (let i = 0; i < 10; i++) t.push(g * gr().bulk * (1 - 0.004 * (+P.fill - gr().f0)) * (1 + r.g() * 0.015)); const tm = mean(t); cal = { t: tm, s: sdev(t), bulk: tm / g, rho: g / tm }; micS.set([`${nf(tm, 0)} мкм`]); anvil.position.y = 0.6 - 0.08; busyT = 0.8; }
  function doOp() { const g = gm ? gm.m : gr().g, r = rng(seed ^ 0x303), o = km(g), e = 1 + r.g() * 0.003; opq = { op: o.op * e, Ri: o.Ri, R0: o.R0 * e, g }; ptsOp.push([+g.toFixed(1), +opq.op.toFixed(2)]); if (ptsOp.length > 30) ptsOp.shift(); opS.set([`${nf(opq.op, 1)} %`]); }
  function doPick() { const r = rng(seed ^ (0x404 + ptsPk.length)), eta = OIL[P.oil] || 20, v = Math.min(7, vvp() / eta * (1 + r.g() * 0.05)); pick = { v, eta, vvp: v * eta, pos: clamp((v / 7) ** 2, 0.02, 0.98) }; ptsPk.push([eta, +v.toFixed(3)]); if (ptsPk.length > 30) ptsPk.shift(); drawIGT(); busyT = 1.5; }
  function doTack() { const t = ORD.map((k) => +P[k] * Math.pow(+P.spd / 3, 0.3)), tr = [trap(t[0], t[1]), trap(t[1], t[2]), trap(t[2], t[3])], lim = vvp() / 5; tack = { t, tr, lim, pick1: t[0] > lim }; tkS.set([`${t.map((v) => nf(v, 1)).join(" ")}`]); busyT = 2.0; }

  return {
    title: "Хэвлэлийн материал: грамм жин, зузаан ба овор, тунгалаг бус байдал (Кубелка–Мунк), IGT pick ба бэхний наалдамхай",
    goal: "Цаасны <b>грамм жин</b> (ISO 536), <b>зузаан, овор, нягт</b> (ISO 534)-ыг давталттай хэмжиж статистик гаргах; <b>Кубелка–Мункийн</b> онолоор тунгалаг бус байдлыг (ISO 2471) грамм жин, дүүргэгчээс хамааруулах; <b>IGT</b>-ийн pick хурдаас (ISO 3783) VVP олж хэвлэлийн хурдтай тулгах; нойтон-нойтон хэвлэлд бэхний <b>наалдамхайн дараалал</b>-ыг trapping-тай холбох.",
    kit: ["Цаасны дээж (5 төрөл), ISO 187 тэнцвэржүүлэлт", "Дугуй хайчуур 100 см², аналитик жин 0.1 мг", "Цаасны микрометр (ISO 534)", "Тунгалаг бусын хэмжүүр / спектрофотометр (ISO 2471)", "IGT туршуур, стандарт тос (10/20/40 Па·с)", "Инкометр (ASTM D4361), офсет бэх CMYK"],
    theory: "<p><b>Грамм жин</b> g = m/A (ISO 536), <b>овор</b> = t/g (см³/г), <b>нягт</b> ρ = g/t (г/см³). Давталтын CV ≤ 2 % (сургалтын).</p>" +
      "<p><b>Кубелка–Мунк:</b> a = 1 + k/s, b = √(a² − 1), R∞ = a − b, R₀ = 1/(a + b·coth(b·s·W)), W — грамм жин (кг/м²). Тунгалаг бус байдал = R₀/R∞·100 (ISO 2471). Дүүргэгч (каолин, CaCO₃) сарнилт s-ийг нэмж тунгалаг бус байдлыг сайжруулах ч гадаргуугийн бат бэхийг бууруулна; механик целлюлоз (лигнин) k-г өсгөж цайралтыг бууруулна.</p>" +
      "<p><b>IGT (ISO 3783):</b> хурдатгалтай хэвлэхэд гадаргууг тасдах хүчдэл ∝ η·v; pick эхлэх үед VVP = η·v (Н/м) — цаасны гадаргуугийн бат бэхийн үзүүлэлт. <b>Наалдамхай (tack):</b> хурдаар өснө (∝ v<sup>0.3</sup>); нэгдүгээр бэхний tack > VVP/5 бол хэвлэлд pick. Нойтон-нойтон хэвлэлд дараагийн бэх бүр ≥ 1 нэгжээр бага tack-тай байх ёстой — эс бөгөөс өмнөх бэхийг ухраан татаж trap буурна. Утгууд — сургалтын.</p>",
    safety: "Дугуй хайчуурын ир маш хурц — хамгаалалттай, хуруугаа ирний замаас гадна; IGT ба инкометрийн булулууд эргэлдэж байхад гар хүргэхгүй; бэх, угаагч уусгагчтай бээлийтэй ажиллаж, агааржуулалт хангана.",
    steps: ["Цаасны төрлийг сонгож 10 дээжийн грамм жинг хэмжинэ", "Микрометрээр зузаан хэмжиж овор, нягтыг тооцно", "Тунгалаг бус байдлыг хэмжиж Кубелка–Мункийн муруйтай тулгана", "IGT-ээр pick эхлэх хурдыг хэмжиж VVP-г олно", "Инкометрээр бэхний наалдамхайг хэмжиж дарааллыг шалгана", "Материал ба бэхний нийцлийг дүгнэнэ"],
    params: [
      { k: "grade", n: "Цаасны төрөл", opts: Object.keys(GR).map((k) => [k, GR[k].n]), v: "off" },
      { k: "fill", n: "Дүүргэгч (үнс)", u: "%", min: 0, max: 30, step: 1, v: 15 },
      { k: "oil", n: "IGT тос", opts: [["lo", "Бага зуурамтгай (10 Па·с)"], ["mid", "Дунд (20 Па·с)"], ["hi", "Их (40 Па·с)"]], v: "mid" },
      { k: "spd", n: "Хэвлэлийн машины хурд", u: "м/с", min: 1, max: 6, step: 0.5, v: 3 },
      { k: "tK", n: "Tack: K (1-р секц)", min: 6, max: 20, step: 0.5, v: 14 },
      { k: "tC", n: "Tack: C (2-р секц)", min: 6, max: 20, step: 0.5, v: 14 },
      { k: "tM", n: "Tack: M (3-р секц)", min: 6, max: 20, step: 0.5, v: 15 },
      { k: "tY", n: "Tack: Y (4-р секц)", min: 6, max: 20, step: 0.5, v: 11 },
      { k: "cv", n: "График", opts: [["op", "Грамм жин → тунгалаг бус байдал"], ["pick", "IGT: тос → pick хурд"]], v: "op" },
    ],
    actions: [{ k: "gm", n: "Грамм жин (10 дээж)", pri: true, icon: "flask" }, { k: "cal", n: "Зузаан (микрометр)", icon: "minus" }, { k: "op", n: "Тунгалаг бус байдал", icon: "eye" }, { k: "pick", n: "IGT pick туршилт", icon: "zap" }, { k: "tack", n: "Инкометр (tack)", icon: "timer" }, { k: "grade", n: "Дүгнэх", icon: "check" }],
    chart: { x: "г/м²", y: "%", type: "both", series: [{ n: "KM" }, { n: "Хэмжилт" }] },
    cols: ["Туршилт", "Стандарт / нөхцөл", "Утга", "Тайлбар"],
    view: { pos: [0, 6.2, 12.2], target: [0, 0.8, -0.4] },
    reset() { seed = newSeed(); gm = cal = opq = pick = tack = null; ptsOp = []; ptsPk = []; graded = false; busyT = 0; disc.visible = false; balS.set(["0.0000 г"]); micS.set(["— мкм"]); opS.set(["— %"]); tkS.set(["—"]); drawIGT(); drawMon(); setChart(); X.result(null); },
    onParam(k) { if (k === "grade" || k === "fill") { gm = cal = opq = pick = null; ptsOp = []; ptsPk = []; drawIGT(); stack.material = X.mat(gr().c, { r: 0.9 }); } if (tack && (k[0] === "t" || k === "spd")) doTack(); drawMon(); setChart(); },
    onAction(k) {
      if (k === "gm") { doGm(); X.step(0); X.row(["Грамм жин", "ISO 536, 10 × 100 см²", +nf(gm.m, 1), `s = ${nf(gm.s, 2)} г/м², CV ${nf(gm.cv, 2)} %${gm.cv > 2 ? " — жигд бус" : ""}`]); }
      else if (k === "cal") { doCal(); X.step(1); X.row(["Зузаан", "ISO 534, 10 хэмжилт", +nf(cal.t, 0), `овор ${nf(cal.bulk, 2)} см³/г, нягт ${nf(cal.rho, 3)} г/см³`]); }
      else if (k === "op") { doOp(); X.setParam("cv", "op"); setChart(); X.step(2); X.row(["Тунгалаг бус", "ISO 2471 (R₀/R∞)", +nf(opq.op, 1), `s ${nf(sEff(), 0)}, k ${gr().k} м²/кг, R∞ ${nf(opq.Ri * 100, 1)} %`]);
        X.result(`<b>Тунгалаг бус байдал:</b> ${nf(opq.g, 1)} г/м²-д s·W = ${nf(sEff() * opq.g / 1000, 2)} → R₀ = ${nf(opq.R0 * 100, 1)} %, R∞ = ${nf(opq.Ri * 100, 1)} %, <b>${nf(opq.op, 1)} %</b>. Хоёр талт хэвлэлд ихэвчлэн ≥ 90 % шаардана; грамм жинг ${nf(km(opq.g + 10).op - opq.op, 1)} %-иар өсгөхөд +10 г/м², эсвэл дүүргэгчийг нэмнэ.`); }
      else if (k === "pick") { doPick(); X.setParam("cv", "pick"); setChart(); X.step(3); X.row(["IGT pick", `ISO 3783, тос ${pick.eta} Па·с`, +nf(pick.v, 2), `VVP = ${nf(pick.vvp, 0)} Н/м`]); }
      else if (k === "tack") { doTack(); X.step(4); const bad = tack.tr.filter((v) => v < 85).length;
        X.row(["Наалдамхай", `инкометр, ${P.spd} м/с`, +nf(tack.t[0], 1), `K/C/M/Y ${tack.t.map((v) => nf(v, 1)).join("/")}; trap ${tack.tr.map((v) => nf(v, 0)).join("/")} %${tack.pick1 ? "; 1-р бэх pick үүсгэнэ" : ""}`]);
        X.result(`<b>Наалдамхайн дараалал:</b> ${tack.t.map((v, i) => "KCMY"[i] + " " + nf(v, 1)).join(" → ")}. ${bad ? `${bad} бэх өмнөхөөсөө ≥ 1 нэгжээр бага биш — нойтон-нойтон trap буурна (< 85 %).` : "Дараалал зөв — trap ≥ 85 %."} Цаасны зөвшөөрөх tack ≈ VVP/5 = ${nf(tack.lim, 1)}${tack.pick1 ? " — 1-р бэх хэт наалдамхай, гадаргууг тасдана (pick)." : "."}`); }
      else if (k === "grade") {
        if (!gm || !cal || !opq || !pick || !tack) { X.note("Эхлээд таван туршилтыг бүгдийг хийнэ үү", true); return; }
        let s = 100; const m = []; if (opq.op < 85) { s -= 15; m.push(`тунгалаг бус ${nf(opq.op, 1)} % < 85 %`); } if (tack.tr.some((v) => v < 85)) { s -= 20; m.push("наалдамхайн дараалал буруу"); } if (tack.pick1) { s -= 20; m.push("1-р бэх pick үүсгэнэ — tack буулга"); }
        graded = true; X.step(5); X.result(`<b>Материалын үнэлгээ: ${Math.max(0, s)}/100.</b> ${gr().n}: ${nf(gm.m, 1)} г/м², ${nf(cal.t, 0)} мкм (овор ${nf(cal.bulk, 2)}), тунгалаг бус ${nf(opq.op, 1)} %, VVP ${nf(pick.vvp, 0)} Н/м, trap ${tack.tr.map((v) => nf(v, 0)).join("/")} %. ${m.length ? "Засах: " + m.join("; ") + "." : "Цаас, бэх, хурд нийцтэй."}`);
      }
      drawMon();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (busyT <= 0) return; busyT = Math.max(0, busyT - dt);
      sector.rotation.z -= dt * 6; for (let i = 0; i < 3; i++) irol[i].rotation.z += (i === 1 ? -1 : 1) * dt * 8; if (!busyT) { anvil.position.y = 0.6; }
    },
    read() {
      const q = gr(), r = [["Нэрлэсэн грамм жин", q.g, "г/м²"], ["Сарнилт s (дүүргэгчтэй)", nf(sEff(), 0), "м²/кг"], ["VVP (загвар)", nf(vvp(), 0), "Н/м"]];
      if (gm) r.push(["Хэмжсэн грамм жин", nf(gm.m, 1), "г/м²"]); if (cal) r.push(["Овор", nf(cal.bulk, 2), "см³/г"]); if (opq) r.push(["Тунгалаг бус", nf(opq.op, 1), "%"]); if (pick) r.push(["Pick хурд", nf(pick.v, 2), "м/с"]);
      return r;
    },
    busy: () => busyT > 0,
    snap: () => ({ seed, gm: !!gm, cal: !!cal, opq: !!opq, pick: !!pick, tack: !!tack, op: ptsOp.slice(-30), pk: ptsPk.slice(-30) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed;
      const arr = (a) => Array.isArray(a) ? a.slice(-30).filter((p) => Array.isArray(p)).map((p) => [num(p[0], 0, 400, 0), num(p[1], 0, 100, 0)]) : [];
      ptsOp = arr(s.op); ptsPk = arr(s.pk); if (s.gm) doGm(); else gm = null; if (s.cal) doCal(); else cal = null;
      if (s.opq) { const g = gm ? gm.m : gr().g, o = km(g); opq = { op: o.op, Ri: o.Ri, R0: o.R0, g }; } else opq = null;
      if (s.pick) { const eta = OIL[P.oil] || 20, v = Math.min(7, vvp() / eta); pick = { v, eta, vvp: v * eta, pos: clamp((v / 7) ** 2, 0.02, 0.98) }; } else pick = null;
      if (s.tack) doTack(); else tack = null; busyT = 0; anvil.position.y = 0.6; drawIGT(); drawMon(); setChart();
    },
    dispose() { B.free(); },
  };
};
/* ======================= post — нугалах (buckle), хагарал ба нугалаасны суваг, наалт хавсаргалт, таталт, тайралт ======================= */
M.post = (X) => {
  const P = X.p, B = bag(X);
  const FN = { letter: "Ороомог (letter, roll)", z: "Z (зигзаг)", gate: "Хаалга (gate)" };
  let seed = 1, fold = null, crack = null, bind = null, pull = null, anim = null, graded = false;
  const cal = () => +P.gsm * 0.9 / 1000; // мм (бүрсэн цаас, овор ≈ 0.9 см³/г)
  function panels() {
    const W = +P.W, s1 = +P.s1, s2 = +P.s2, t = cal(), dq = 1.0 + 3 * t; let p = [s1, s2, W - s1 - s2], ok = true; const m = [];
    if (p[2] <= 10) { ok = false; m.push("зогсоол хэт хол — 3-р хэсэг үлдэхгүй"); }
    if (P.fold === "letter") { const ideal2 = (W + dq) / 3; if (Math.abs(p[1] - p[2]) > 1) { ok = false; m.push(`2-р ба 3-р хэсэг тэнцүү биш (${nf(p[1], 1)}/${nf(p[2], 1)})`); } if (p[0] > p[1] - dq + 1e-9) { ok = false; m.push(`дотогш орох хэсэг урт — ≥ ${nf(dq, 1)} мм богино байх ёстой (бөхийнө)`); } else if (p[0] < p[1] - dq - 2) m.push("дотор хэсэг хэт богино — завсар харагдана"); p.ideal = [(W - 2 * dq) / 3, ideal2, ideal2]; }
    else if (P.fold === "z") { const e = W / 3; if (p.some((v) => Math.abs(v - e) > 0.5)) { ok = false; m.push(`гурван хэсэг тэнцүү (${nf(e, 1)} ± 0.5 мм) байх ёстой`); } p.ideal = [e, e, e]; }
    else { const f = (W - 2 - 2 * dq) / 4; p = [s1, W - s1 - s2, s2]; if (Math.abs(p[0] - p[2]) > 0.5) { ok = false; m.push("хоёр хаалга тэнцүү биш"); } if (p[1] - p[0] - p[2] < 2 + 2 * t) { ok = false; m.push("хаалганууд дунд нь мөргөлдөнө (завсар ≥ 2 мм)"); } p.ideal = [f, W - 2 * f, f]; }
    return { p, ok, m, dq, t };
  }
  function crackRisk(g = +P.gsm, grain = P.grain, cr = !!P.crease) { return (g / 150) ** 1.5 * (grain === "cross" ? 1.8 : 1) * (cr ? 0.3 : 1); }
  function spine() { const t = cal(), sp = +P.pages / 2 * t + 2 * 0.3 + 0.4; return { sp, hinge: 6, gut: 15 - +P.mill }; }
  function pullBase() { const coated = +P.gsm >= 100, base = P.glue === "pur" ? (coated ? 8.5 : 9.5) : (coated ? 4.0 : 6.5), fm = clamp(1 - 0.35 * Math.abs(+P.mill - 1.8) / 1.3, 0.5, 1); return base * fm * (P.grain === "cross" ? 0.75 : 1); }

  /* ---- 3D: buckle нугалагч (тэжээх ширээ, булулууд, 2 нугалах хавтан + зогсоол), нугалсан хуудас, наах машин, таталтын туршуур ---- */
  X.add(X.box(2.0, 0.9, 2.4, "#475569", { m: 0.3 }), -5.6, 0, -0.4); X.add(X.box(2.0, 0.04, 2.2, "#e2e8f0"), -5.6, 0.9, -0.4);
  X.add(X.box(1.6, 1.4, 2.4, "#334155", { m: 0.3 }), -3.9, 0, -0.4);
  const rolls = [[-3.95, 1.55], [-3.6, 1.2], [-3.95, 0.85]].map(([x, y]) => hcyl(X, 0.17, 2.2, "#94a3b8", x, y, -0.4, "z", null, { m: 0.7 }));
  const plates = [0, 1].map((i) => { const g = new T.Group(); g.position.set(-3.6, i ? 0.95 : 1.4, -0.4); g.rotation.z = i ? -0.35 : 0.35; X.g.add(g); const pl = X.box(2.3, 0.03, 2.0, "#cbd5e1", { m: 0.6 }); pl.position.x = 1.2; g.add(pl);
    const st = X.box(0.06, 0.14, 2.0, "#ef4444"); g.add(st); return { g, st }; });
  X.tag(plates[0].g.children[0], "Нугалах хавтан 1 — зогсоолын байрлал = 1-р хэсгийн урт (s₁)"); X.tag(plates[1].g.children[0], "Нугалах хавтан 2 — зогсоол = s₂");
  const SG = new T.Group(); X.add(SG, -0.6, 1.0, 0.6); const sheetM = B.m("#f8fafc", { r: 0.85, side: true }), badM = B.m("#fca5a5", { r: 0.85, side: true });
  X.add(X.box(3.6, 0.95, 2.6, "#e7e5e4", { r: 0.7 }), -0.6, 0, 0.6);
  const hin = [new T.Group(), new T.Group()], pm = [0, 1, 2].map(() => new T.Mesh(new T.BoxGeometry(1, 0.012, 2.1), sheetM));
  SG.add(pm[1]); SG.add(hin[0]); SG.add(hin[1]); hin[0].add(pm[0]); hin[1].add(pm[2]); X.tag(pm[1], "Нугалсан хуудас (масштаб 1 дм = 100 мм)");
  const binder = X.add(X.box(2.4, 1.2, 2.2, "#1e3a8a", { m: 0.3 }), 3.2, 0, -0.6); const glue = X.add(X.box(1.4, 0.12, 0.5, "#f59e0b", { r: 0.3 }), 3.2, 1.2, 0.2);
  const mill = hcyl(X, 0.32, 0.06, "#e5e7eb", 2.6, 1.35, -0.6, "z", null, { m: 0.9 }); X.tag(binder, "Наалт хавсаргах машин: фрезер → цавуу (EVA 170 °C / PUR 120 °C) → хавтас → хавчих");
  const book = X.add(X.box(1.48, 1, 2.1, B.m("#f5f5f4", { r: 0.8 })), 3.2, 1.32, 1.6); const cover = X.add(X.box(1.5, 0.02, 2.12, B.m("#be123c", { r: 0.5 })), 3.2, 1.32, 1.6);
  X.add(X.box(0.4, 2.6, 0.4, "#334155", { m: 0.4 }), 5.9, 0, -0.8); const jaw = X.add(X.box(0.9, 0.15, 0.3, "#64748b", { m: 0.6 }), 5.9, 2.2, -0.45);
  const gs = X.screen(1.1, 0.4, { px: 384, bg: "#0b1220" }); X.add(gs.mesh, 5.9, 1.4, -0.58); X.tag(jaw, "Хуудас таталтын туршуур (Н/см, FOGRA-ийн арга зүйн ойролцоо)");
  const mon = stand(X, 2.8, 1.5, 0.5); X.add(mon.g, -0.6, 0, -2.4);

  function layout(f) {
    const s = 0.01, p = f.p.map((v) => Math.max(5, fin(v, 5))); pm[0].scale.x = p[0] * s; pm[1].scale.x = p[1] * s; pm[2].scale.x = p[2] * s;
    pm[1].position.x = p[1] * s / 2; hin[0].position.x = 0; pm[0].position.x = -p[0] * s / 2; hin[1].position.x = p[1] * s; pm[2].position.x = p[2] * s / 2;
    SG.position.x = -0.6 - p[1] * s / 2; pm[0].material = f.ok ? sheetM : badM;
    plates[0].st.position.x = clamp(+P.s1 / 100, 0.1, 2.3); plates[1].st.position.x = clamp(+P.s2 / 100, 0.1, 2.3);
  }
  function setAng(k) {
    const z = P.fold === "z", a0 = z ? clamp(k * 2, 0, 1) : P.fold === "letter" ? clamp(k * 2, 0, 1) : clamp(k, 0, 1), a1 = z ? clamp(k * 2 - 1, 0, 1) : P.fold === "letter" ? clamp(k * 2 - 1, 0, 1) : clamp(k, 0, 1);
    const bad = fold && !fold.ok && P.fold === "letter" ? 0.18 : 0;
    hin[0].rotation.z = -(Math.PI - bad) * a0; hin[0].position.y = 0.013 * a0; hin[1].rotation.z = (z ? -1 : 1) * Math.PI * a1; hin[1].position.y = (z ? -0.013 : P.fold === "letter" ? 0.026 : 0.013) * a1;
  }
  function drawMon() {
    mon.scr.set((c, W, H) => {
      txt(c, `${FN[P.fold]} · ${P.W} мм · ${P.gsm} г/м² (${nf(cal() * 1000, 0)} мкм)`, 20, 32, { f: fit(c, `${FN[P.fold]} · ${P.W} мм · ${P.gsm} г/м² (${nf(cal() * 1000, 0)} мкм)`, W - 40, 26, 800), c: "#93c5fd" });
      const f = panels(), L2 = [`Хэсгүүд: ${f.p.map((v) => nf(v, 1)).join(" / ")} мм`, `Зөвлөмж: ${f.p.ideal.map((v) => nf(v, 1)).join(" / ")} мм (клиренс ${nf(f.dq, 1)} мм)`,
        `Хагарлын индекс ${nf(crackRisk(), 2)} ${crackRisk() > 1 ? "— хагарна!" : "— хэвийн"} · суваг ${nf(0.71 + 1.5 * cal(), 2)} мм`, bind ? `Нуруу ${nf(bind.sp, 1)} мм, дотор зах ${nf(bind.gut, 1)} мм` : "Наалт: —", pull ? `Таталт: дундаж ${nf(pull.m, 2)}, min ${nf(pull.min, 2)} Н/см` : "Таталт: —"];
      L2.forEach((t, i) => txt(c, t, 20, 84 + i * 48, { f: fit(c, t, W - 40, 26), c: i === 2 && crackRisk() > 1 ? "#fca5a5" : "#e2e8f0" }));
    });
  }
  function setChart() {
    if (P.cv === "crack") {
      X.chartCfg({ x: "Грамм жин, г/м²", y: "Хагарлын индекс (> 1 — хагарна)", type: "line", series: [{ n: "Ширхэгийн дагуу", c: "#16a34a" }, { n: "Ширхэг хөндлөн", c: "#dc2626" }, { n: "Хөндлөн + суваг (crease)", c: "#2563eb" }], xr: [80, 300], yr: [0, 4], lines: [{ y: 1, n: "Хагарлын хил", c: "#111827" }, { x: +P.gsm, n: "Одоогийн", c: "#f59e0b" }] });
      const a = [], b = [], d = []; for (let g = 80; g <= 300; g += 10) { a.push([g, +crackRisk(g, "par", false).toFixed(3)]); b.push([g, +crackRisk(g, "cross", false).toFixed(3)]); d.push([g, +crackRisk(g, "cross", true).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, d);
    } else {
      X.chartCfg({ x: "Хуудасны байрлал (номын эхнээс), %", y: "Таталтын хүч, Н/см", type: "scatter", series: [{ n: P.glue === "pur" ? "PUR" : "EVA", c: "#7c3aed" }], xr: [0, 100], yr: [0, 12], lines: [{ y: 5, n: "Сайн ≥ 5", c: "#16a34a" }, { y: 4, n: "Хамгийн бага 4", c: "#dc2626" }] });
      X.plotSet(0, pull ? pull.list.map((v, i) => [Math.round(i / 9 * 100), +v.toFixed(2)]) : []);
    }
  }
  function doFold() { fold = panels(); layout(fold); anim = { k: "fold", t: 0 }; X.step(0); }
  function doBind() { bind = spine(); anim = { k: "bind", t: 0 }; book.scale.y = Math.max(0.02, bind.sp * 0.03); cover.position.y = 1.32 + book.scale.y; X.step(2); }
  function doPull() { if (!bind) doBind(); const r = rng(seed ^ (0x99 + (pull ? pull.n : 0))), b = pullBase(), list = []; for (let i = 0; i < 10; i++) list.push(Math.max(0.5, b * (1 + r.g() * 0.1) * (i === 0 || i === 9 ? 0.9 : 1))); pull = { list, m: mean(list), min: Math.min(...list), n: (pull ? pull.n : 0) + 1 }; anim = { k: "pull", t: 0 }; X.step(3); }

  return {
    title: "Хэвлэлийн дараах боловсруулалт: buckle нугалагчийн тохиргоо, хагарал ба нугалаасны суваг, наалт хавсаргалт, таталтын туршилт",
    goal: "Buckle нугалагчийн хоёр <b>зогсоолыг</b> тохируулж ороомог, Z, хаалга нугалааны хэсгүүдийг цаасны зузааны <b>клиренстэй</b> гаргах; ширхэгийн чиглэл, грамм жингээс <b>хагарлын</b> эрсдэлийг үнэлж нугалаасны суваг (crease) сонгох; наалт хавсаргалтын <b>нурууны өргөн</b>, фрезерлэлт, EVA/PUR цавууны <b>хуудас таталтын</b> бат бэхийг хэмжиж гурван хутгатай тайралтын дараах захын зайг шалгах.",
    kit: ["Buckle нугалагч (2 нугалах хавтан, 3 булул)", "Нугалаасны суваг гаргагч (crease rule 2pt = 0.71 мм)", "Наалт хавсаргах машин: фрезер, EVA/PUR цавуу, хавтас хавчуур", "Гурван хутгатай тайрагч", "Хуудас таталтын туршуур", "Микрометр, шугам"],
    theory: "<p><b>Нугалаа:</b> buckle нугалагчид хуудас хавтан руу орж зогсоолд тулаад нугалагдана — 1-р зогсоол s₁ = 1-р хэсэг, 2-р зогсоол s₂ = 2-р хэсэг. Дотогш орох хэсгийг цаасны зузааныг тооцож Δ ≈ 1 + 3t мм-ээр богиносгоно (ороомог: p₁ = (W − 2Δ)/3, p₂ = p₃ = (W + Δ)/3); Z нугалаанд гурвуулаа тэнцүү; хаалганы хоёр хэсэг тэнцүү, дунд нь ≥ 2 мм завсар.</p>" +
      "<p><b>Хагарал:</b> бүрсэн цаасыг ширхэгийн хөндлөн, сувгүй нугалахад бүрхүүл ба утас хагарна; индекс (g/150)<sup>1.5</sup>·(хөндлөн 1.8)·(суваг 0.3) > 1 бол хагарна (сургалтын загвар). Сувгийн өргөн ≈ шугамын зузаан + 1.5·t.</p>" +
      "<p><b>Наалт:</b> нурууны өргөн = (хуудас/2)·t + 2·t<sub>хавтас</sub> + цавуу; нурууг 1.5–2 мм фрезерлэж утсыг ил гаргана (хэт бага — нугалаас үлдэж наалдахгүй, хэт их — захын зай алга); ширхэг нуруутай зэрэгцээ. Бүрсэн цаасанд EVA сул, PUR бат бэх. Хуудас таталт ≥ 5 Н/см сайн, 4–5 хүлээн зөвшөөрөх, < 4 муу (сургалтын утга). Гурван хутгатай тайралт толгой, хөл, урд захаас 3 мм.</p>",
    safety: "Нугалагч ба тайрагчийн хамгаалалтыг бүү тайл; гурван хутгатай тайрагчид хоёр гарын удирдлага, гэрлийн хөшиг; халуун цавуу (EVA 170 °C) түлэнхийн аюултай — хамгаалалтын бээлий, нүдний шил; PUR-ын уур (изоцианат) — сорох агааржуулалт.",
    steps: ["Нугалааны төрөл ба хуудасны өргөнөөр хэсгүүдийг тооцно", "Хоёр зогсоолыг тохируулж хуудсыг нугалж шалгана", "Ширхэг, грамм жингээр хагарлын эрсдэл ба сувгийг шийднэ", "Номыг наалтаар хавсаргаж нурууны өргөн, захын зайг тооцно", "Хуудас таталтын туршилтаар цавууны бат бэхийг хэмжинэ", "Боловсруулалтын тохиргоог дүгнэнэ"],
    params: [
      { k: "fold", n: "Нугалааны төрөл", opts: Object.keys(FN).map((k) => [k, FN[k]]), v: "letter" },
      { k: "W", n: "Хавтгай хуудасны өргөн", u: "мм", min: 210, max: 630, step: 1, v: 297 },
      { k: "s1", n: "1-р зогсоол (s₁)", u: "мм", min: 40, max: 220, step: 0.5, v: 99 },
      { k: "s2", n: "2-р зогсоол (s₂)", u: "мм", min: 40, max: 220, step: 0.5, v: 99 },
      { k: "gsm", n: "Цаасны грамм жин (бүрсэн)", u: "г/м²", min: 80, max: 300, step: 10, v: 170 },
      { k: "grain", n: "Ширхэгийн чиглэл (нугалаа/нуруутай)", opts: [["par", "Зэрэгцээ"], ["cross", "Хөндлөн"]], v: "cross" },
      { k: "crease", n: "Нугалаасны суваг (crease)", bool: true, v: false },
      { k: "pages", n: "Номын хуудас", min: 64, max: 480, step: 16, v: 192 },
      { k: "glue", n: "Цавуу", opts: [["eva", "EVA халуун цавуу"], ["pur", "PUR (полиуретан)"]], v: "eva" },
      { k: "mill", n: "Нурууны фрезер", u: "мм", min: 0.5, max: 3, step: 0.1, v: 1.0 },
      { k: "cv", n: "График", opts: [["pull", "Хуудас таталтын хүч"], ["crack", "Хагарлын индекс"]], v: "pull" },
    ],
    actions: [{ k: "fold", n: "Нугалах", pri: true, icon: "play" }, { k: "crack", n: "Хагарлын шалгалт", icon: "eye" }, { k: "bind", n: "Наалтаар хавсаргах", icon: "board" }, { k: "pull", n: "Таталтын туршилт", icon: "zap" }, { k: "trim", n: "Гурван хутгатай тайралт", icon: "minus" }, { k: "grade", n: "Дүгнэх", icon: "check" }],
    chart: { x: "%", y: "Н/см", type: "scatter", series: [{ n: "Таталт" }] },
    cols: ["Алхам", "Тохиргоо", "Тоо", "Үр дүн"],
    view: { pos: [0, 6.6, 12.6], target: [0, 1.0, -0.3] },
    reset() { seed = newSeed(); fold = crack = bind = pull = anim = null; graded = false; const f = panels(); layout(f); setAng(0); book.scale.y = 0.3; cover.position.y = 1.62; gs.set(["— Н/см"]); jaw.position.y = 2.2; drawMon(); setChart(); X.result(null); },
    onParam(k) { if (["W", "s1", "s2", "fold", "gsm"].includes(k)) { const f = panels(); layout(f); if (fold) { fold = f; setAng(1); } else setAng(0); } if (bind && (k === "pages" || k === "gsm" || k === "mill")) { bind = spine(); book.scale.y = Math.max(0.02, bind.sp * 0.03); cover.position.y = 1.32 + book.scale.y; } drawMon(); setChart(); },
    onAction(k) {
      if (anim && (k === "fold" || k === "bind" || k === "pull")) { X.note("Өмнөх үйлдэл дуусахыг хүлээнэ үү"); return; }
      if (k === "fold") { doFold(); X.row(["Нугалаа", `${FN[P.fold]}, s₁ ${P.s1}, s₂ ${P.s2} мм`, +nf(fold.p[0], 1), `${fold.p.map((v) => nf(v, 1)).join("/")} мм ${fold.ok ? "✓" : "✗ " + fold.m.join("; ")}`]); X.step(1);
        X.result(`<b>Нугалаа:</b> хэсгүүд ${fold.p.map((v) => nf(v, 1)).join(" / ")} мм; зөвлөмж ${fold.p.ideal.map((v) => nf(v, 1)).join(" / ")} мм (t = ${nf(cal() * 1000, 0)} мкм, клиренс ${nf(fold.dq, 1)} мм). ${fold.ok ? "Зөв нугалагдлаа." : fold.m.join("; ") + "."} Зогсоолыг s₁ = ${nf(fold.p.ideal[0], 1)}, s₂ = ${nf(P.fold === "gate" ? fold.p.ideal[2] : fold.p.ideal[1], 1)} мм болгоно.`); }
      else if (k === "crack") { const r = crackRisk(); crack = { r, ch: 0.71 + 1.5 * cal() }; X.setParam("cv", "crack"); setChart(); X.step(2);
        X.row(["Хагарал", `${P.gsm} г/м², ${P.grain === "par" ? "ширхэг зэрэгцээ" : "ширхэг хөндлөн"}, ${P.crease ? "сувагтай" : "сувгүй"}`, +nf(r, 2), r > 1 ? "хагарна ✗" : "хагарахгүй ✓"]);
        X.result(`<b>Хагарал:</b> индекс ${nf(r, 2)} — ${r > 1 ? "хагарна. Ширхэгийг нугалаатай зэрэгцээ болгох эсвэл суваг (crease) гаргана" : "хэвийн"}. Сувгийн өргөн ≈ 0.71 + 1.5·${nf(cal(), 2)} = <b>${nf(crack.ch, 2)} мм</b>.`); }
      else if (k === "bind") { doBind(); X.row(["Наалт", `${P.pages} хуудас, ${P.glue.toUpperCase()}, фрезер ${P.mill} мм`, +nf(bind.sp, 1), `нуруу ${nf(bind.sp, 1)} мм, хавтасны нугалаас ± ${bind.hinge} мм, дотор зах ${nf(bind.gut, 1)} мм`]); }
      else if (k === "pull") { doPull(); X.setParam("cv", "pull"); setChart(); gs.set([`${nf(pull.m, 2)} Н/см`]);
        X.row(["Таталт", `${P.glue.toUpperCase()}, ${P.grain === "par" ? "ширхэг ∥ нуруу" : "ширхэг ⊥ нуруу"}`, +nf(pull.m, 2), `min ${nf(pull.min, 2)} Н/см — ${pull.min >= 5 ? "сайн" : pull.min >= 4 ? "хүлээн зөвшөөрөх" : "муу"}`]); }
      else if (k === "trim") { const sp = bind || spine(); X.step(4); X.row(["Тайралт", "3 хутга: толгой/хөл/урд 3 мм", 3, `154×216 → 148×210 мм (A5); дотор зах ${nf(sp.gut, 1)} мм${sp.gut < 12 ? " — фрезер их" : ""}`]); }
      else if (k === "grade") {
        if (!fold || !crack || !bind || !pull) { X.note("Нугалаа, хагарал, наалт, таталтыг гүйцэтгэнэ үү", true); return; } let s = 100; const m = [];
        if (!fold.ok) { s -= 25; m.push("нугалааны хэсгүүд буруу"); } if (crack.r > 1) { s -= 20; m.push("хагарна"); } if (pull.min < 4) { s -= 25; m.push("таталт < 4 Н/см"); } else if (pull.min < 5) { s -= 10; m.push("таталт 4–5 Н/см"); } if (bind.gut < 12) { s -= 10; m.push("дотор зах < 12 мм"); }
        graded = true; X.step(5); X.result(`<b>Боловсруулалтын үнэлгээ: ${Math.max(0, s)}/100.</b> ${FN[P.fold]} ${fold.ok ? "зөв" : "алдаатай"}, хагарлын индекс ${nf(crack.r, 2)}, нуруу ${nf(bind.sp, 1)} мм, таталт min ${nf(pull.min, 2)} Н/см (${P.glue.toUpperCase()}). ${m.length ? "Засах: " + m.join("; ") + "." : "Бүх шалгуур хангагдсан."}`);
      }
      drawMon();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (anim?.k === "fold") for (let i = 0; i < 3; i++) rolls[i].rotation.z += (i % 2 ? -1 : 1) * dt * 6;
      if (!anim) return; anim.t += dt;
      if (anim.k === "fold") { setAng(Math.min(1, anim.t / 2)); if (anim.t >= 2) anim = null; }
      else if (anim.k === "bind") { mill.rotation.z += dt * 20; glue.position.y = 1.2 + 0.05 * Math.sin(anim.t * 10); if (anim.t >= 1.5) { anim = null; glue.position.y = 1.2; } }
      else if (anim.k === "pull") { jaw.position.y = 2.2 + 0.25 * Math.min(1, anim.t / 1.2); if (anim.t >= 1.5) { anim = null; jaw.position.y = 2.2; } }
    },
    read() { const f = panels(), r = [["Хэсгүүд", f.p.map((v) => nf(v, 1)).join(" / "), "мм"], ["Клиренс Δ", nf(f.dq, 2), "мм"], ["Хагарлын индекс", nf(crackRisk(), 2)], ["Нурууны өргөн", nf(spine().sp, 1), "мм"], ["Таталт (загвар)", nf(pullBase(), 2), "Н/см"]]; if (pull) r.push(["Таталт min", nf(pull.min, 2), "Н/см"]); return r; },
    busy: () => !!anim,
    snap: () => ({ seed, fold: !!fold, crack: !!crack, bind: !!bind, pull: pull ? pull.n : 0 }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; const f = panels(); layout(f); fold = s.fold ? f : null; setAng(fold ? 1 : 0); crack = s.crack ? { r: crackRisk(), ch: 0.71 + 1.5 * cal() } : null;
      if (s.bind) { bind = spine(); book.scale.y = Math.max(0.02, bind.sp * 0.03); cover.position.y = 1.32 + book.scale.y; } else bind = null;
      const n = num(s.pull, 0, 1000, 0) | 0; if (n && (!pull || pull.n !== n)) { pull = { n: n - 1 }; doPull(); anim = null; jaw.position.y = 2.2; gs.set([`${nf(pull.m, 2)} Н/см`]); } else if (!n) pull = null;
      drawMon(); setChart();
    },
    dispose() { B.free(); },
  };
};
/* ======================= pack — уян савлагааны гравюр: хальсны суналт, бүртгэлийн хяналт, бэхний давхарга, үлдэгдэл уусгагч, корона ======================= */
M.pack = (X) => {
  const P = X.p, B = bag(X);
  // хальс: E (ГПа), t (мкм), γ₀ (мН/м), зөөлрөх/агших температур (°C) — сургалтын утга
  const FL = { bopp: { n: "BOPP 20 мкм", E: 2.0, t: 20, g0: 30, soft: 80, c: "#e0f2fe" }, pet: { n: "PET 12 мкм", E: 4.0, t: 12, g0: 42, soft: 110, c: "#f1f5f9" }, pe: { n: "LDPE 50 мкм", E: 0.25, t: 50, g0: 31, soft: 60, c: "#f8fafc" } };
  const UX = [-4.2, -1.8, 0.6, 3.0], NU = 4, LR = 600, SPAN = 2000, DLY = 3, HN = 240, TRS = 0.6, LDRY = 10, RHO = 0.85;
  let seed = 1, r = rng(1), run = false, acc = 0, k = 0, d = [0, 0, 0], c = [0, 0, 0], eh = [[], [], []], buf = [[], [], []], spl = 0, meas = null, graded = false, rms = [0, 0, 0];
  const fl = () => FL[P.sub] || FL.bopp;
  function strain(i, dT = +P.dT) { const f = fl(), Ee = f.E * 1e9 * (1 - 0.012 * Math.max(0, dT - f.soft)), T = +P.ten * (1 + 0.04 * i); return T / (Ee * f.t * 1e-6); }
  function offset(i) { // i = 1..3 (M, Y, K) — C-тэй харьцуулсан тогтмол алдаа, мм
    const f = fl(), dT = +P.dT, th = Math.max(0, dT - f.soft) * 0.012 * i; return (strain(i) - strain(0)) * SPAN * i - th; }
  function ink() { const wet = +P.cell * TRS, dry = wet * +P.sol / 100, S0 = wet * (1 - +P.sol / 100) * RHO * 1000, t = LDRY / (+P.spd / 60), k1 = 6 * Math.exp(0.035 * (+P.dT - 60)), k2 = 1.0 * Math.exp(0.035 * (+P.dT - 60)), res = S0 * (0.97 * Math.exp(-k1 * t) + 0.03 * Math.exp(-k2 * t)); return { wet, dry, S0, t, res }; }
  const surf = () => fl().g0 + (P.sub === "pet" ? 6 : 14) * (1 - Math.exp(-+P.cor / 12));
  const lim = () => 2 * Math.sin(Math.PI / (2 * (2 * DLY + 1)));

  /* ---- 3D: задлагч, 4 гравюр секц (цилиндр + бэхний ванн + даралтын булул + хатаагч + камер + компенсатор), тууз, ороогч ---- */
  X.add(X.box(14.4, 0.4, 2.6, "#334155"), 0, 0, -0.2);
  const unw = hcyl(X, 0.7, 1.9, B.m("#bae6fd", { r: 0.3, op: 0.85 }), -6.4, 1.2, 0), rew = hcyl(X, 0.4, 1.9, B.m("#bae6fd", { r: 0.3, op: 0.85 }), 6.4, 1.2, 0); X.tag(unw, "Задлагч (хальсны ороомог) — суналтын хяналттай");
  const [wcv, wc] = canvas(1024, 128), wtex = B.t(wcv); wtex.wrapS = T.RepeatWrapping; wtex.repeat.set(6, 1);
  const web = plane(X, 12.8, 1.6, B.b(wtex, { side: true }), 0, 1.05, 0); X.tag(web, "Хэвлэсэн тууз (repeat 600 мм) ба бүртгэлийн тэмдэг");
  const gcyl = [], comp = [], cams = []; const inkC = ["#00a0e3", "#e5007e", "#ffe600", "#1a1a1a"];
  UX.forEach((x, i) => {
    gcyl.push(hcyl(X, 0.3, 1.8, "#d4d4d8", x, 0.72, 0, "z", null, { m: 0.95, r: 0.15 })); hcyl(X, 0.2, 1.8, "#1f2937", x, 1.28, 0); X.add(X.box(0.9, 0.35, 1.9, B.m(inkC[i], { r: 0.3 })), x, 0.4, 0);
    X.add(X.box(1.5, 0.45, 2.0, "#94a3b8", { m: 0.4 }), x + 1.2, 1.55, 0); const cm = X.add(X.box(0.2, 0.2, 0.25, "#111827"), x + 0.45, 1.45, 0.55); cams.push(cm);
    comp.push(hcyl(X, 0.1, 1.8, "#e5e7eb", x - 0.6, 0.95, 0, "z", null, { m: 0.8 }));
  });
  X.tag(gcyl[0], "Гравюр цилиндр — лазер/электромеханик сийлбэртэй эс (см³/м²)"); X.tag(cams[1], "Бүртгэлийн камер — тэмдгийн байрлалыг repeat бүрд хэмжинэ"); X.tag(comp[1], "Компенсатор булул — замын уртыг өөрчилж бүртгэлийг засна");
  const mon = stand(X, 3.0, 1.6, 0.4); X.add(mon.g, 0, 0.4, -2.0);
  const gd = gate(8);

  function drawWeb() {
    const g = wc, W = 1024, H = 128; g.fillStyle = fl().c; g.fillRect(0, 0, W, H); g.fillStyle = "#0ea5e9"; g.globalAlpha = 0.25; g.fillRect(60, 14, 700, 100); g.globalAlpha = 1;
    txt(g, "ТАРАГ 500 г", 380, 64, { f: F(40, 800), a: "center", c: "#1d4ed8" });
    for (let i = 0; i < NU; i++) { const off = i ? clamp((d[i - 1] - c[i - 1]) * 60, -40, 40) : 0, x = 880 + off; g.strokeStyle = inkC[i]; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 18, 30 + i * 22); g.lineTo(x + 18, 30 + i * 22); g.moveTo(x, 18 + i * 22); g.lineTo(x, 42 + i * 22); g.stroke(); }
    wtex.needsUpdate = true;
  }
  function drawMon() {
    const q = ink(); mon.scr.set((g, W, H) => {
      txt(g, `Бүртгэлийн хяналт · ${fl().n} · ${P.spd} м/мин`, 20, 32, { f: fit(g, `Бүртгэлийн хяналт · ${fl().n} · ${P.spd} м/мин`, W - 40, 26, 800), c: "#93c5fd" });
      ["M", "Y", "K"].forEach((n, i) => { const e = (d[i] - c[i]), y = 90 + i * 60, x0 = 360; txt(g, `${n}–C: ${e >= 0 ? "+" : ""}${nf(e, 3)} мм`, 20, y, { f: MONO(26), c: Math.abs(e) <= 0.1 ? "#86efac" : "#fca5a5" });
        g.fillStyle = "#334155"; g.fillRect(x0, y - 14, 600, 28); g.fillStyle = "#16a34a"; g.fillRect(x0 + 300 - 60, y - 14, 120, 28); g.fillStyle = "#f8fafc"; g.fillRect(x0 + 300 + clamp(e * 600, -296, 296) - 4, y - 18, 8, 36); });
      const L2 = [`Суналт ε = ${nf(strain(0) * 100, 3)} %, Kp = ${P.kp} (хил ${nf(lim(), 2)})`, `Хуурай давхарга ${nf(q.dry, 2)} мкм, үлдэгдэл ${nf(q.res, 1)} мг/м²`, `Гадаргуу γ = ${nf(surf(), 1)} мН/м`];
      L2.forEach((t, i) => txt(g, t, 20, 290 + i * 44, { f: fit(g, t, W - 40, 24), c: "#e2e8f0" }));
    });
  }
  function setChart() {
    if (P.cv === "dry") {
      X.chartCfg({ x: "Хурд, м/мин", y: "Үлдэгдэл уусгагч, мг/м²", type: "line", series: [{ n: `${P.dT} °C`, c: "#dc2626" }, { n: `${+P.dT + 15} °C`, c: "#f59e0b" }], xr: [100, 400], yr: [0, 40], lines: [{ y: 10, n: "Хязгаар 10 мг/м²", c: "#16a34a" }, { x: +P.spd, n: "Одоогийн", c: "#111827" }] });
      const q0 = ink(), a = [], b = []; for (let v = 100; v <= 400; v += 10) { const t = LDRY / (v / 60); for (const [arr, dT] of [[a, +P.dT], [b, +P.dT + 15]]) { const k1 = 6 * Math.exp(0.035 * (dT - 60)), k2 = Math.exp(0.035 * (dT - 60)); arr.push([v, +Math.min(40, q0.S0 * (0.97 * Math.exp(-k1 * t) + 0.03 * Math.exp(-k2 * t))).toFixed(2)]); } }
      X.plotSet(0, a); X.plotSet(1, b);
    } else {
      X.chartCfg({ x: "Repeat (хэвлэлийн давталт)", y: "Бүртгэлийн алдаа, мм", type: "line", series: [{ n: "M − C", c: "#db2777" }, { n: "Y − C", c: "#ca8a04" }, { n: "K − C", c: "#111827" }], xr: null, yr: [-0.6, 0.6], lines: [{ y: 0.1, n: "+0.1", c: "#16a34a" }, { y: -0.1, n: "−0.1", c: "#16a34a" }] });
      for (let i = 0; i < 3; i++) X.plotSet(i, eh[i]);
    }
  }
  function stepReg() {
    k++; const kp = +P.kp, base = [offset(1), offset(2), offset(3)], sg = 0.004 * (1 + strain(0) * 60);
    for (let i = 0; i < 3; i++) {
      d[i] += (base[i] - d[i]) * 0.05 + r.g() * sg + (spl > 0 ? 0.03 * (i + 1) * spl : 0); const e = d[i] - c[i]; buf[i].push(e); if (buf[i].length > DLY) c[i] += kp * buf[i].shift();
      c[i] = clamp(fin(c[i]), -20, 20); d[i] = clamp(fin(d[i]), -20, 20); if (k % 2 === 0) { eh[i].push([k, +clamp(e, -0.6, 0.6).toFixed(4)]); if (eh[i].length > HN) eh[i].shift(); }
    }
    if (spl > 0) spl = Math.max(0, spl - 0.08);
  }
  function stats() { for (let i = 0; i < 3; i++) { const a = eh[i].slice(-60).map((p) => p[1]); rms[i] = a.length ? Math.sqrt(mean(a.map((v) => v * v))) : 0; } return rms; }
  function restart() { r = rng(seed); k = 0; acc = 0; spl = 0; d = [offset(1), offset(2), offset(3)]; c = [0, 0, 0]; eh = [[], [], []]; buf = [[], [], []]; }

  return {
    title: "Сав баглаа боодлын гравюр хэвлэл: хальсны суналт ба бүртгэлийн хяналт, бэхний давхарга, үлдэгдэл уусгагч, корона",
    goal: "Хальсны <b>суналт</b> ε = T/(E·t) ба хатаагчийн <b>дулааны</b> нөлөөнөөс үүсэх өнгө хоорондын <b>бүртгэлийн алдааг</b> тооцож, хоцролттой бүртгэлийн <b>хяналтын</b> өсгөлтийг тогтвортой мужид сонгох; гравюр эсийн эзэлхүүнээс <b>хуурай давхарга</b>, хатаагчийн хурд-температураас <b>үлдэгдэл уусгагчийг</b> (≤ 10 мг/м²) тооцох; <b>коронагаар</b> гадаргуугийн энергийг ≥ 38 мН/м болгож наалдацыг хангах.",
    kit: ["4 секцтэй гравюр машин (хальсан савлагаа)", "Хальс: BOPP, PET, LDPE", "Бүртгэлийн камер ба компенсатор булулын хянагч", "Уусгагчийн бэх (хатуу бодис 15–40 %)", "Хатаагчийн хонгил (нийт 10 м), корона боловсруулагч", "Газ хроматограф (үлдэгдэл уусгагч), дайн бэх (мН/м), скоч тууз (ASTM F2252)"],
    theory: "<p><b>Суналт:</b> ε = T/(E·t) (T — өргөний нэгжид Н/м). Секц бүрт суналт ялгаатай (булулын үрэлт, хатаагчийн температур E-г бууруулна) тул секц хоорондын зайд (2 м) өнгө шилжинэ: Δ ≈ (ε<sub>i</sub> − ε<sub>1</sub>)·L; хальс зөөлрөх температураас дээш агшина.</p>" +
      "<p><b>Бүртгэлийн хяналт:</b> камер repeat бүрд алдааг хэмжиж компенсатор c<sub>k+1</sub> = c<sub>k</sub> + K<sub>p</sub>·e<sub>k−D</sub> (тээвэрлэлтийн хоцролт D = 3 repeat). Интегралын хянагч хоцролттой үед K<sub>p</sub> < 2·sin(π/(2(2D + 1))) ≈ 0.45 үед л тогтвортой — их өсгөлт хэлбэлзэл үүсгэнэ. Хүлцэл ±0.1 мм.</p>" +
      "<p><b>Бэхний давхарга:</b> нойтон = V<sub>эс</sub>·0.6 (шилжилт), хуурай = нойтон·хатуу бодис; уусгагч S₀ = нойтон·(1 − хатуу)·ρ. Хатаалт хоёр шатлалтай: гадаргуугийн ууршилт (k₁) ба хальс/давхаргаас диффузи (k₂), хугацаа t = L<sub>хатаагч</sub>/v; үлдэгдэл ≤ 10 мг/м² (хүнсний савлагааны сургалтын хязгаар, EuPIA-ийн зарчим).</p>" +
      "<p><b>Корона:</b> γ = γ₀ + Δγ·(1 − e<sup>−доз/12</sup>) (доз — Вт·мин/м²); бэх наалдахад γ ≥ 38 мН/м (дайн бэх, ISO 8296). Утгууд — сургалтын.</p>",
    safety: "Уусгагчийн уур тэсрэх аюултай (ATEX бүс) — газардуулга, статик цахилгаан арилгагч, очгүй багаж; корона өндөр хүчдэл ба озон — хамгаалалтын хаалт, сорох агааржуулалт; гравюр цилиндр ба ракелийн хавчих цэгт гар ойртуулахгүй.",
    steps: ["Хальс ба суналтыг сонгож машиныг асаана", "Бүртгэлийн алдааг ажиглаж хянагчийн өсгөлтийг тохируулна", "Ороомог солих (splice) үеийн цочролыг шалгана", "Эсийн эзэлхүүн, хатуу бодисоор хуурай давхаргыг тооцно", "Хурд ба хатаагчийн температураар үлдэгдэл уусгагчийг хангана", "Корона боловсруулалт, наалдацыг шалгаж дүгнэнэ"],
    params: [
      { k: "sub", n: "Хальс", opts: Object.keys(FL).map((q) => [q, FL[q].n]), v: "bopp" },
      { k: "ten", n: "Туузны суналт (өргөний нэгжид)", u: "Н/м", min: 50, max: 400, step: 10, v: 150 },
      { k: "spd", n: "Машины хурд", u: "м/мин", min: 100, max: 400, step: 10, v: 250 },
      { k: "dT", n: "Хатаагчийн агаарын температур", u: "°C", min: 40, max: 90, step: 5, v: 60 },
      { k: "kp", n: "Бүртгэлийн хянагчийн өсгөлт Kp", min: 0, max: 1, step: 0.05, v: 0.6 },
      { k: "cell", n: "Эсийн эзэлхүүн", u: "см³/м²", min: 4, max: 20, step: 0.5, v: 10 },
      { k: "sol", n: "Бэхний хатуу бодис", u: "%", min: 15, max: 40, step: 1, v: 25 },
      { k: "cor", n: "Коронагийн доз", u: "Вт·мин/м²", min: 0, max: 60, step: 2, v: 8 },
      { k: "cv", n: "График", opts: [["reg", "Бүртгэлийн алдаа"], ["dry", "Хурд → үлдэгдэл уусгагч"]], v: "reg" },
    ],
    actions: [{ k: "run", n: "Машин асаах / зогсоох", pri: true, icon: "play" }, { k: "splice", n: "Ороомог солих (splice)", icon: "zap" }, { k: "meas", n: "Дээж авч хэмжих", icon: "search" }, { k: "tape", n: "Скоч туузны туршилт", icon: "tag" }, { k: "grade", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Repeat", y: "мм", type: "line", series: [{ n: "M" }, { n: "Y" }, { n: "K" }] },
    cols: ["Алхам", "Тохиргоо", "Утга", "Үр дүн"],
    view: { pos: [0, 7.0, 13.6], target: [0, 1.1, -0.3] },
    reset() { seed = newSeed(); restart(); run = false; meas = null; graded = false; X.act("run", { n: "Машин асаах", icon: "play" }); drawWeb(); drawMon(); setChart(); X.result(null); },
    onParam(q) { if (q === "sub") restart(); drawMon(); setChart(); },
    onAction(q) {
      if (q === "run") { run = !run; X.act("run", { n: run ? "Машин зогсоох" : "Машин асаах", icon: run ? "pause" : "play" }); X.step(0); }
      else if (q === "splice") { if (!run) { X.note("Машин ажиллаж байх үед ороомог солино", true); return; } spl = 1; X.step(2); X.note("Splice: суналтын цочрол — бүртгэлийн хариуг ажигла"); }
      else if (q === "meas") { const s = stats(), qq = ink(), mx = Math.max(...eh.map((a) => Math.max(0, ...a.slice(-60).map((p) => Math.abs(p[1]))))); meas = { rms: s.slice(), mx, ink: qq, g: surf() }; X.step(1); X.step(3); X.step(4);
        X.row(["Дээж (repeat " + k + ")", `${fl().n}, ${P.ten} Н/м, Kp ${P.kp}, ${P.spd} м/мин, ${P.dT} °C`, +nf(mx, 3), `RMS M/Y/K ${s.map((v) => nf(v, 3)).join("/")} мм; хуурай ${nf(qq.dry, 2)} мкм; үлдэгдэл ${nf(qq.res, 1)} мг/м²`]);
        X.result(`<b>Хэмжилт:</b> сүүлийн 120 repeat-ийн хамгийн их бүртгэлийн алдаа <b>${nf(mx, 3)} мм</b> (хүлцэл ±0.1). ${+P.kp >= lim() ? `Kp ${P.kp} ≥ тогтвортой хил ${nf(lim(), 2)} — хянагч хэлбэлзэж байна.` : +P.kp < 0.1 ? "Kp хэт бага — алдаа удаан засагдана." : ""} Нойтон ${nf(qq.wet, 1)} мкм → хуурай ${nf(qq.dry, 2)} мкм; уусгагч ${nf(qq.S0, 0)} → ${nf(qq.res, 1)} мг/м² (хатаагчид ${nf(qq.t, 1)} с).`); }
      else if (q === "tape") { const g = surf(), ok = g >= 38; X.step(5); X.row(["Скоч тууз", `корона ${P.cor} Вт·мин/м²`, +nf(g, 1), ok ? "бэх наалдсан ✓" : "бэх хуулагдсан ✗ (γ < 38 мН/м)"]); if (+P.cor > 40) X.note("Хэт их корона — ар тал боловсрогдож, наалдалт (blocking) үүсэх эрсдэл", true); }
      else if (q === "grade") {
        if (!meas) { X.note("Эхлээд машинаа ажиллуулж дээж хэмжинэ үү", true); return; } let s = 100; const m = [];
        if (meas.mx > 0.1) { s -= 30; m.push(`бүртгэл ${nf(meas.mx, 3)} мм > 0.1`); } if (meas.ink.res > 10) { s -= 25; m.push(`үлдэгдэл уусгагч ${nf(meas.ink.res, 1)} мг/м²`); } if (surf() < 38) { s -= 20; m.push("гадаргуугийн энерги < 38 мН/м"); } if (meas.ink.dry < 1 || meas.ink.dry > 4) { s -= 10; m.push(`хуурай давхарга ${nf(meas.ink.dry, 2)} мкм (1–4)`); }
        graded = true; X.result(`<b>Савлагааны хэвлэлийн үнэлгээ: ${Math.max(0, s)}/100.</b> ${fl().n}: бүртгэл ${nf(meas.mx, 3)} мм, хуурай давхарга ${nf(meas.ink.dry, 2)} мкм, үлдэгдэл ${nf(meas.ink.res, 1)} мг/м², γ ${nf(surf(), 1)} мН/м. ${m.length ? "Засах: " + m.join("; ") + "." : "Бүх шалгуур хангагдсан."}`);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!run) return; const rps = +P.spd / 60 / (LR / 1000); acc += dt * Math.min(rps, 12); let n = 0;
      while (acc >= 1 && n++ < 20) { acc -= 1; stepReg(); }
      const w = dt * +P.spd / 60 / 0.3; for (let i = 0; i < NU; i++) gcyl[i].rotation.z -= w; unw.rotation.z -= w * 0.4; rew.rotation.z -= w * 0.7; wtex.offset.x -= dt * +P.spd / 60 / 2.13;
      for (let i = 1; i < NU; i++) comp[i].position.y = 0.95 - clamp(c[i - 1] * 0.2, -0.3, 0.3);
      if (gd(dt)) { drawWeb(); drawMon(); if (P.cv === "reg") setChart(); }
    },
    read() { const q = ink(); stats(); return [["Суналт ε (1-р секц)", nf(strain(0) * 100, 3), "%"], ["Тогтмол алдаа M/Y/K", [1, 2, 3].map((i) => nf(offset(i), 2)).join(" / "), "мм"], ["RMS M/Y/K", rms.map((v) => nf(v, 3)).join(" / "), "мм"], ["Тогтвортой Kp <", nf(lim(), 2)], ["Хуурай давхарга", nf(q.dry, 2), "мкм"], ["Үлдэгдэл уусгагч", nf(q.res, 1), "мг/м²"], ["Гадаргуугийн энерги", nf(surf(), 1), "мН/м"]]; },
    busy: () => run,
    snap: () => ({ seed, run, k, d: d.map((v) => +v.toFixed(4)), c: c.map((v) => +v.toFixed(4)), spl, meas: !!meas }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; restart(); }
      const ar = (a, n) => Array.isArray(a) ? a.slice(0, n).map((v) => num(v, -20, 20, 0)) : null; const dd = ar(s.d, 3), cc = ar(s.c, 3);
      if (dd && dd.length === 3) d = dd; if (cc && cc.length === 3) c = cc; k = num(s.k, 0, 1e9, k) | 0; spl = num(s.spl, 0, 1, 0);
      if (!!s.run !== run) { run = !!s.run; X.act("run", { n: run ? "Машин зогсоох" : "Машин асаах", icon: run ? "pause" : "play" }); }
      if (s.meas && !meas) { const qq = ink(); meas = { rms: stats().slice(), mx: 0, ink: qq, g: surf() }; } drawWeb(); drawMon(); setChart();
    },
    dispose() { B.free(); },
  };
};
/* ======================= qc — хяналтын мөр, бэхний бүс, ΔE00, TVI, trap, саарлын тэнцвэр, хаалттай хүрээ ======================= */
M.qc = (X) => {
  const P = X.p, B = bag(X), NZ = 16, IN = ["C", "M", "Y", "K"];
  // зорилт (сургалтын утга, ISO 12647-2-ийн ойролцоо): цул Lab, лавлах нягт (Status E/T), D∞, TVI₅₀
  const STD = { pc1: { n: "PC1 бүрсэн цаас", W: COND.pc1.W, L: [COND.pc1.C, COND.pc1.M, COND.pc1.Y, COND.pc1.K], Dr: [1.45, 1.45, 1.0, 1.75], Di: [1.85, 1.85, 1.25, 2.15], tvi: [15, 15, 15, 18] },
    pc5: { n: "PC5 бүрээсгүй", W: COND.pc5.W, L: [COND.pc5.C, COND.pc5.M, COND.pc5.Y, COND.pc5.K], Dr: [1.2, 1.2, 0.95, 1.35], Di: [1.5, 1.5, 1.15, 1.7], tvi: [22, 22, 22, 25] } };
  let seed = 1, key = [], cov = [], dist = [], meas = null, runS = null, scan = null, auto = 0, graded = false;
  const sd = () => STD[P.std] || STD.pc1;
  const ii = () => Math.max(0, IN.indexOf(P.ink)), zz = () => clamp((+P.zone | 0) - 1, 0, NZ - 1);
  function init() {
    const r = rng(seed); key = IN.map(() => new Float64Array(NZ).fill(50)); cov = new Float64Array(NZ); dist = IN.map(() => new Float64Array(NZ));
    for (let z = 0; z < NZ; z++) cov[z] = clamp(0.45 + 0.35 * Math.sin(z * 0.7 + r() * 6) * r(), 0.08, 0.9);
    for (let i = 0; i < 4; i++) { const ph = r() * 6, a = 0.08 + r() * 0.1; for (let z = 0; z < NZ; z++) dist[i][z] = 1 + a * Math.sin(z / NZ * TAU + ph) + r.g() * 0.04; }
  }
  function film(i, z) { const k = key[i], e = 0.15 * (k[z - 1] ?? k[z]) + 0.7 * k[z] + 0.15 * (k[z + 1] ?? k[z]); return 0.028 * e * (1.25 - 0.5 * cov[z]) * dist[i][z]; }
  const dens = (i, z, h = film(i, z)) => tollenaar(h, sd().Di[i], 1.15);
  function zoneM(z, nz = null) {
    const s = sd(), D = [0, 1, 2, 3].map((i) => Math.max(0.05, dens(i, z) + (nz ? nz() : 0))), lab = D.map((d, i) => inkLab(s.W, s.L[i], d / s.Dr[i], [0, 0, 0]));
    const de = lab.map((l, i) => de00(s.L[i][0], s.L[i][1], s.L[i][2], l[0], l[1], l[2])), rr0 = D.map((d, i) => d / s.Dr[i]);
    const tvi = rr0.map((q, i) => s.tvi[i] + 10 * (q - 1)), ga = 20 * (rr0[1] - 1) - 8 * (rr0[0] - 1) - 4 * (rr0[2] - 1), gb = 22 * (rr0[2] - 1) - 14 * (rr0[0] - 1) - 4 * (rr0[1] - 1);
    const h = [0, 1, 2].map((i) => film(i, z)), tr = (h1, h2) => clamp(96 - 30 * Math.max(0, h2 / h1 - 1.05), 60, 98);
    return { D, lab, de, tvi, dCh: Math.hypot(ga, gb), trap: [tr(h[0], h[1]), tr(h[0], h[2]), tr(h[1], h[2])] };
  }
  function measureAll() { meas = []; for (let z = 0; z < NZ; z++) meas.push(zoneM(z)); return meas; }

  /* ---- 3D: удирдлагын пульт, D50 үзлэгийн гэрэл, хуудас (16 бүс), сканнердах спектрофотометр, бэхний түлхүүрийн самбар ---- */
  const desk = new T.Group(); X.add(desk, 0, 0, 0.2); desk.add(X.box(8.4, 1.0, 3.0, "#475569", { m: 0.2 }));
  const top = new T.Group(); top.position.set(0, 1.25, 0); top.rotation.x = 0.28; desk.add(top); top.add(X.box(8.2, 0.05, 2.8, "#1f2937"));
  const [scv, sc] = canvas(1024, 600), stex = B.t(scv); const sheet = plane(X, 6.4, 3.75 * 0.62, B.b(stex), 0, 0.06, -0.25, -Math.PI / 2, top);
  X.tag(sheet, "Хэвлэсэн хуудас: доод талд 16 бэхний бүсийн хяналтын мөр (C, M, Y, K цул, 50 %, R/G/B давхцал, саарал)");
  const bar = X.box(6.6, 0.12, 0.3, "#0f172a", { m: 0.4 }); top.add(bar); bar.position.set(0, 0.06, 0.7); const barL = X.box(6.4, 0.02, 0.06, B.m("#ef4444", { e: "#ef4444", ei: 1.4 })); bar.add(barL); barL.position.set(0, -0.01, 0.0);
  X.tag(bar, "Сканнердах спектрофотометр (M1, D50/2°) — хяналтын мөрийг бүхэлд нь уншина");
  for (const s of [-1, 1]) X.add(X.box(0.1, 3.4, 0.1, "#94a3b8", { m: 0.6 }), s * 3.6, 1.2, -1.5); const hood = X.add(X.box(7.4, 0.12, 1.4, B.m("#fefce8", { e: "#fef9c3", ei: 0.8 })), 0, 4.6, -1.0);
  X.tag(hood, "Үзлэгийн гэрэл ISO 3664 (D50, 2000 лк, Ra ≥ 90)");
  const kg = new T.BoxGeometry(0.3, 1, 0.12); kg.translate(0, 0.5, 0); X.add(X.box(6.6, 0.05, 1.0, "#0f172a"), 0, 0.97, 1.95);
  const keys = imesh(X, kg, B.m("#ffffff", { r: 0.5 }), 4 * NZ); keys.position.set(0, 1.02, 1.95);
  for (let i = 0; i < 4; i++) for (let z = 0; z < NZ; z++) keys.setColorAt(i * NZ + z, X.col(CMYKC[i] === "#1a1a1a" ? "#334155" : CMYKC[i]));
  const selB = X.add(X.box(0.38, 0.05, 0.9, B.m("#facc15", { e: "#facc15", ei: 0.8 })), 0, 1.02, 1.95); X.label("Бэхний түлхүүр (16 бүс × 4 өнгө)", [0, 2.2, 2.0]);
  const mon = stand(X, 3.2, 1.8, 0.4); X.add(mon.g, 5.6, 0, -1.6); mon.g.rotation.y = -0.4;
  const zx = (z) => -3.0 + (z + 0.5) * 6.0 / NZ;

  function paintKeys() { for (let i = 0; i < 4; i++) for (let z = 0; z < NZ; z++) { const h = 0.05 + key[i][z] / 100 * 0.9; put(keys, i * NZ + z, zx(z), 0, (i - 1.5) * 0.2, 1, h, 1); } keys.instanceMatrix.needsUpdate = true; if (keys.instanceColor) keys.instanceColor.needsUpdate = true; selB.position.x = zx(zz()); }
  function drawSheet() {
    const c = sc, W = 1024, H = 600, s = sd(); c.fillStyle = lab2css(...s.W); c.fillRect(0, 0, W, H);
    const m = []; for (let z = 0; z < NZ; z++) m.push(zoneM(z));
    for (let z = 0; z < NZ; z++) { const x = 32 + z * 60; for (let i = 0; i < 4; i++) { c.fillStyle = lab2css(...m[z].lab[i]); c.fillRect(x, 40 + i * 70, 56, 64); } c.fillStyle = lab2css(...inkLab(s.W, s.L[ii()], m[z].D[ii()] / s.Dr[ii()] * 0.7, [0, 0, 0])); c.fillRect(x, 330, 56, 60); }
    c.fillStyle = "#64748b"; c.font = F(18); for (let z = 0; z < NZ; z += 3) txt(c, String(z + 1), 60 + z * 60, 22, { f: F(18, 800), a: "center", c: "#334155" });
    for (let z = 0; z < NZ; z++) { const x = 32 + z * 60, g = m[z]; c.fillStyle = `rgb(${clamp(128 + g.dCh * 6, 0, 255) | 0},128,${clamp(128 - g.dCh * 4, 0, 255) | 0})`; c.fillRect(x, 410, 56, 40); }
    txt(c, "Хяналтын мөр: C · M · Y · K цул | 70 % сонгосон өнгө | саарлын тэнцвэр (C50 M40 Y40)", 32, 480, { f: fit(c, "Хяналтын мөр: C · M · Y · K цул | 70 % сонгосон өнгө | саарлын тэнцвэр (C50 M40 Y40)", W - 64, 22), c: "#334155" });
    c.strokeStyle = "#facc15"; c.lineWidth = 5; c.strokeRect(30 + zz() * 60, 36, 60, 418); stex.needsUpdate = true;
  }
  function drawMon() {
    mon.scr.set((c, W, H) => {
      txt(c, `Чанарын хяналт · ${sd().n}`, 20, 32, { f: F(28, 800), c: "#93c5fd" });
      if (!meas) { txt(c, "Хуудсыг сканнердана уу", W / 2, H / 2, { f: F(30), a: "center", c: "#64748b" }); return; }
      for (let i = 0; i < 4; i++) for (let z = 0; z < NZ; z++) { const e = meas[z].de[i], x = 80 + z * 56, y = 70 + i * 62; c.fillStyle = e <= 2 ? "#16a34a" : e <= 3.5 ? "#ca8a04" : "#dc2626"; c.fillRect(x, y, 52, 56); if (z % 2 === 0) txt(c, nf(e, 1), x + 26, y + 28, { f: F(18, 800), a: "center", c: "#fff" }); }
      IN.forEach((n, i) => txt(c, n, 30, 98 + i * 62, { f: F(26, 800), c: "#e2e8f0" }));
      const g = meas[zz()]; txt(c, `Бүс ${zz() + 1}: D ${g.D.map((v) => nf(v, 2)).join("/")} · ΔCh ${nf(g.dCh, 1)} · trap ${g.trap.map((v) => nf(v, 0)).join("/")} %`, 20, H - 40, { f: fit(c, `Бүс 16: D 0.00/0.00/0.00/0.00 · ΔCh 00.0 · trap 00/00/00 %`, W - 40, 24), c: "#fde68a" });
    });
  }
  function setChart() {
    const i = ii(), s = sd();
    if (P.cv === "run") {
      X.chartCfg({ x: "Хуудас", y: "Хамгийн их ΔE00 (цул)", type: "line", series: [{ n: "Хуудас бүрийн max ΔE00", c: "#dc2626" }], xr: null, yr: [0, 8], lines: [{ y: 3.5, n: "Хүлцэл 3.5", c: "#16a34a" }] });
      X.plotSet(0, runS ? runS.pts : []);
    } else {
      X.chartCfg({ x: "Бэхний бүс", y: `${IN[i]} цул нягт`, type: "both", series: [{ n: "Хэмжсэн", c: CMYKC[i] === "#1a1a1a" ? "#111827" : CMYKC[i] }, { n: "Түлхүүр/100", c: "#64748b" }], xr: [1, NZ], yr: [0, 2.4], lines: [{ y: s.Dr[i] + 0.07, n: "+0.07", c: "#16a34a" }, { y: s.Dr[i] - 0.07, n: "−0.07", c: "#16a34a" }] });
      X.plotSet(0, meas ? meas.map((m, z) => [z + 1, +m.D[i].toFixed(3)]) : []); X.plotSet(1, Array.from(key[i], (k, z) => [z + 1, +(k / 100).toFixed(3)]));
    }
  }
  function autoCorr() {
    const s = sd(), g = +P.gain; let mx = 0;
    for (let i = 0; i < 4; i++) for (let z = 0; z < NZ; z++) { const d0 = dens(i, z), h = film(i, z), dd = (tollenaar(h * 1.02, s.Di[i], 1.15) - d0) / (0.02 * key[i][z] || 1), dk = clamp(g * (s.Dr[i] - d0) / Math.max(1e-4, dd), -25, 25); key[i][z] = clamp(key[i][z] + dk, 0, 100); mx = Math.max(mx, Math.abs(dk)); }
    auto++; return mx;
  }
  function prodRun() {
    const r = rng(seed ^ (0xabc + auto)), s = sd(), dr = +P.drift, pts = []; let ok = 0;
    for (let n = 1; n <= 200; n++) { const sh = [r.g(), r.g(), r.g(), r.g()].map((v) => v * dr * 0.6); let mx = 0;
      for (let z = 0; z < NZ; z++) for (let i = 0; i < 4; i++) { const D = Math.max(0.05, dens(i, z) + sh[i] + r.g() * dr * 0.5), l = inkLab(s.W, s.L[i], D / s.Dr[i], _x4); mx = Math.max(mx, de00(s.L[i][0], s.L[i][1], s.L[i][2], l[0], l[1], l[2])); }
      if (mx <= 3.5) ok++; if (n % 2 === 0) pts.push([n, +mx.toFixed(3)]); }
    runS = { pts, ok: ok / 2 }; return runS;
  }

  return {
    title: "Хэвлэлийн чанарын хяналт: денситометр ба спектрофотометр, бэхний бүс, ΔE00, TVI, trap, саарлын тэнцвэр",
    goal: "Хуудасны <b>хяналтын мөрийг</b> сканнердаж 16 бэхний бүс бүрийн цул <b>нягт</b>, <b>CIEDE2000</b>, TVI, Preucil-ийн <b>trap</b>, саарлын тэнцвэрийн <b>ΔCh</b>-ийг хэмжих; бэхний түлхүүрийг гараар ба <b>хаалттай хүрээний</b> залруулгаар зорилтод оруулах; 200 хуудасны үйлдвэрлэлийн хэлбэлзлээр ISO 12647-2-ийн <b>≥ 68 %</b> шалгуурыг шалгах.",
    kit: ["Хэвлэлийн машины удирдлагын пульт (бэхний түлхүүр 16 бүс × 4)", "Сканнердах спектрофотометр (M1, D50/2°) ба денситометр (Status E)", "Үзлэгийн гэрэл ISO 3664", "Хяналтын мөр (FOGRA/Ugra-ийн төрлийн)", "ISO 12647-2 зорилтын хүснэгт (сургалтын)"],
    theory: "<p><b>Бүсийн нягт:</b> түлхүүрийн нээлт осциллятор булулуудаар хөрш бүс рүү тархана (0.15–0.7–0.15); зургийн бүрхэлт их бүсэд бэх их зарцуулагдаж хальс нимгэрнэ. Цул нягт D = D∞(1 − e<sup>−m·h</sup>), өнгө Lab — цаасны ба цулын XYZ хоорондох экспоненциал (D/D<sub>ref</sub>).</p>" +
      "<p><b>Хэмжүүрүүд:</b> ΔE00 (ISO/CIE 11664-6) цулын зорилтоос; TVI₅₀ ≈ зорилт + 10·(D/D<sub>ref</sub> − 1); Preucil-ийн trap = (D<sub>давхцал</sub> − D₁)/D₂ — хоёр дахь бэхний хальс эхнийхээс зузаан бол trap буурна; саарлын тэнцвэр C50 M40 Y40-ийн ΔCh = √(Δa*² + Δb*²) (G7-ийн санаа).</p>" +
      "<p><b>Хаалттай хүрээ:</b> Δk = g·(D<sub>ref</sub> − D)/(∂D/∂k) бүс бүрт; g < 1 бол хэт залруулахаас сэргийлнэ. <b>Үйлдвэрлэл:</b> хуудас бүрийн хэлбэлзэл (бүх бүсэд нийтлэг + бүсийн) — цулын ΔE00 ≤ 3.5 хуудас ≥ 68 % байх (сургалтын хүлцэл, ISO 12647-2-ийн зарчим).</p>",
    safety: "Ажиллаж буй машинаас хуудас авахдаа гаргалтын хамгаалалтыг ашиглана, гараа гаргалтын гинжинд бүү хүргэ; үзлэгийн гэрлийг тогтмол шалгаж (лампын насжилт), нүдийг ядраахгүйн тулд завсарлага; уусгагчтай алчуурыг тусгай саванд.",
    steps: ["Хэвлэлийн нөхцлийг сонгож хуудсыг сканнердана", "Бүсийн нягт, ΔE00, TVI, trap, саарлын тэнцвэрийг шинжилнэ", "Сонгосон бүсийн түлхүүрийг гараар засна", "Хаалттай хүрээний автомат залруулга хийж дахин сканнердана", "200 хуудасны үйлдвэрлэлийн статистик гаргана", "ISO 12647-2-ийн шалгуураар дүгнэнэ"],
    params: [
      { k: "std", n: "Хэвлэлийн нөхцөл", opts: [["pc1", STD.pc1.n], ["pc5", STD.pc5.n]], v: "pc1" },
      { k: "ink", n: "Өнгө (гар залруулга, график)", opts: IN.map((n) => [n, n]), v: "C" },
      { k: "zone", n: "Бэхний бүс", min: 1, max: NZ, step: 1, v: 8 },
      { k: "dk", n: "Гар залруулгын алхам", u: "%", min: 1, max: 10, step: 1, v: 3 },
      { k: "gain", n: "Автомат залруулгын өсгөлт", min: 0.2, max: 1.2, step: 0.1, v: 0.6 },
      { k: "drift", n: "Үйлдвэрлэлийн хэлбэлзэл σ(D)", min: 0.01, max: 0.08, step: 0.005, v: 0.03 },
      { k: "cv", n: "График", opts: [["zone", "Бүсийн нягт"], ["run", "Үйлдвэрлэлийн ΔE00"]], v: "zone" },
    ],
    actions: [{ k: "scan", n: "Сканнердах", pri: true, icon: "search" }, { k: "up", n: "Түлхүүр нээх (+)", icon: "plus" }, { k: "down", n: "Түлхүүр хаах (−)", icon: "minus" }, { k: "auto", n: "Автомат залруулга", icon: "zap" }, { k: "run", n: "200 хуудас (статистик)", icon: "play" }, { k: "grade", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Бүс", y: "D", type: "both", series: [{ n: "D" }, { n: "Түлхүүр" }] },
    cols: ["Алхам", "Нөхцөл", "ΔE00 max", "Үр дүн"],
    view: { pos: [0.6, 7.2, 11.4], target: [0.6, 1.4, -0.3] },
    reset() { seed = newSeed(); init(); meas = runS = scan = null; auto = 0; graded = false; bar.position.z = 0.7; paintKeys(); drawSheet(); drawMon(); setChart(); X.result(null); },
    onParam(k) { if (k === "std") meas = null; paintKeys(); drawSheet(); drawMon(); setChart(); },
    onAction(k) {
      if (k === "scan") { if (scan) return; scan = { t: 0 }; }
      else if (k === "up" || k === "down") { const i = ii(), z = zz(); key[i][z] = clamp(key[i][z] + (k === "up" ? 1 : -1) * +P.dk, 0, 100); paintKeys(); drawSheet(); X.step(2); X.row(["Гар залруулга", `${IN[i]} бүс ${z + 1}`, "—", `түлхүүр ${nf(key[i][z], 0)} %`]); }
      else if (k === "auto") { const mx = autoCorr(); paintKeys(); drawSheet(); X.step(3); X.row(["Автомат залруулга", `g = ${P.gain}, #${auto}`, "—", `хамгийн их Δk ${nf(mx, 1)} % — дахин сканнердана уу`]); }
      else if (k === "run") { const s = prodRun(); X.setParam("cv", "run"); setChart(); X.step(4);
        X.row(["Үйлдвэрлэл", `200 хуудас, σ(D) ${P.drift}`, +nf(Math.max(...s.pts.map((p) => p[1])), 2), `хүлцэлд ${nf(s.ok, 0)} % ${s.ok >= 68 ? "✓ (≥ 68 %)" : "✗ (< 68 %)"}`]);
        X.result(`<b>Үйлдвэрлэлийн хэлбэлзэл:</b> 200 хуудасны ${nf(s.ok, 0)} % нь бүх бүс, бүх өнгөнд ΔE00 ≤ 3.5. ISO 12647-2-ийн зарчмаар ≥ 68 % байх ёстой — ${s.ok >= 68 ? "хангасан" : "хангаагүй: эхлээд дундаж нягтыг зорилтод оруул (автомат залруулга), дараа нь хэлбэлзлийг (бэх–ус, температур) багасга"}.`); }
      else if (k === "grade") {
        if (!meas || !runS) { X.note("Эхлээд сканнердаж, 200 хуудасны статистик гаргана уу", true); return; } const s = sd(); let sc = 100; const m = [];
        const deMax = Math.max(...meas.map((g) => Math.max(...g.de))), dDev = Math.max(...meas.flatMap((g) => g.D.map((d, i) => Math.abs(d - s.Dr[i])))), tv = meas.map((g) => g.tvi), tvSpread = Math.max(...tv.map((t) => Math.max(t[0], t[1], t[2]) - Math.min(t[0], t[1], t[2]))), ch = Math.max(...meas.map((g) => g.dCh)), tr = Math.min(...meas.flatMap((g) => g.trap));
        if (deMax > 3.5) { sc -= 20; m.push(`цулын ΔE00 max ${nf(deMax, 1)}`); } if (dDev > 0.1) { sc -= 10; m.push(`нягтын хазайлт ${nf(dDev, 2)}`); } if (tvSpread > 4) { sc -= 10; m.push(`CMY TVI-ийн зөрүү ${nf(tvSpread, 1)} %`); } if (ch > 3) { sc -= 15; m.push(`саарлын ΔCh ${nf(ch, 1)}`); } if (tr < 80) { sc -= 10; m.push(`trap ${nf(tr, 0)} %`); } if (runS.ok < 68) { sc -= 20; m.push(`үйлдвэрлэл ${nf(runS.ok, 0)} % < 68 %`); }
        graded = true; X.step(5); X.result(`<b>Чанарын үнэлгээ: ${Math.max(0, sc)}/100.</b> ${s.n}: ΔE00 max ${nf(deMax, 2)}, нягтын хазайлт ≤ ${nf(dDev, 2)}, TVI зөрүү ${nf(tvSpread, 1)} %, саарлын ΔCh ≤ ${nf(ch, 1)}, trap ≥ ${nf(tr, 0)} %, үйлдвэрлэл ${nf(runS.ok, 0)} %. ${m.length ? "Засах: " + m.join("; ") + "." : "Хэвлэлт стандартад нийцнэ."}`);
      }
      drawMon();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!scan) return; scan.t += dt; const p = Math.min(1, scan.t / 1.8); bar.position.z = 0.7 - p * 1.6; barL.material.emissiveIntensity = 1 + Math.sin(scan.t * 30);
      if (p >= 1) { scan = null; bar.position.z = 0.7; measureAll(); drawMon(); setChart(); X.step(0); X.step(1); const s = sd();
        IN.forEach((n, i) => { const D = meas.map((g) => g.D[i]), de = meas.map((g) => g.de[i]); X.row([`Скан ${n}`, `${s.n}, D_ref ${s.Dr[i]}`, +nf(Math.max(...de), 2), `D ${nf(Math.min(...D), 2)}–${nf(Math.max(...D), 2)}, TVI₅₀ ${nf(mean(meas.map((g) => g.tvi[i])), 1)} %`]); });
        const ch = Math.max(...meas.map((g) => g.dCh)), tr = Math.min(...meas.flatMap((g) => g.trap));
        X.result(`<b>Скан:</b> 16 бүс × 4 өнгө. Хамгийн их ΔE00: ${IN.map((n, i) => `${n} ${nf(Math.max(...meas.map((g) => g.de[i])), 1)}`).join(", ")}. Саарлын тэнцвэр ΔCh ≤ ${nf(ch, 1)}, хамгийн бага trap ${nf(tr, 0)} %. Сонгосон бүсийг гараар эсвэл автомат залруулгаар засна.`); }
    },
    read() { const g = zoneM(zz()), i = ii(), s = sd(); return [[`Бүс ${zz() + 1}: ${IN[i]} түлхүүр`, nf(key[i][zz()], 0), "%"], [`${IN[i]} нягт (тооцоо)`, nf(g.D[i], 2)], ["Лавлах нягт", s.Dr[i]], [`${IN[i]} ΔE00`, nf(g.de[i], 2)], ["TVI₅₀", nf(g.tvi[i], 1), "%"], ["Саарлын ΔCh", nf(g.dCh, 1)], ["Trap B/G/R", g.trap.map((v) => nf(v, 0)).join(" / "), "%"]]; },
    busy: () => !!scan,
    snap: () => ({ seed, key: key.map((a) => Array.from(a, (v) => +v.toFixed(2))), meas: !!meas, run: !!runS, auto }),
    load(s) {
      if (!s) return; const sd0 = (+s.seed >>> 0) || seed, newSd = sd0 !== seed; if (newSd) { seed = sd0; init(); }
      if (Array.isArray(s.key) && s.key.length === 4) s.key.forEach((a, i) => { if (Array.isArray(a)) for (let z = 0; z < NZ; z++) key[i][z] = num(a[z], 0, 100, key[i][z]); });
      const au = num(s.auto, 0, 1e6, auto) | 0, chg = au !== auto || newSd; auto = au; if (s.meas) measureAll(); else meas = null; if (s.run) { if (!runS || chg) prodRun(); } else runS = null; paintKeys(); drawSheet(); drawMon(); setChart();
    },
    dispose() { B.free(); },
  };
};
/* ======================= media — редакцын урсгалын дискрет үзэгдлийн симуляц, Эрланг C, олон сувгийн хувиргалт ======================= */
M.media = (X) => {
  const P = X.p, B = bag(X), MAXJ = 150, T0 = 8 * 60, TA = 19 * 60;
  // үе шат: [түлхүүр, нэр, дундаж мин, ажилтны параметр, байрлал x]
  const ST = [["ph", "Фото редактор", 20, "ph", -5.6], ["ed", "Редактор", 30, "ed", -3.4], ["cp", "Хянан засварлагч", 15, "cp", -1.2], ["ap", "Ерөнхий редактор", 5, null, 1.0], ["ly", "Хуудас эвлүүлэгч", 25, "ly", 3.0], ["dg", "Дижитал продюсер", 12, "dg", 5.2]];
  const SI = Object.fromEntries(ST.map((s, i) => [s[0], i])), WAGE = 160000; // өдрийн цалин ₮ (сургалтын)
  let seed = 1, sim = null, play = null, graded = false, runs = 0;
  const nCh = () => P.soc ? 3 : 1, staff = (i) => ST[i][3] ? +P[ST[i][3]] : 1;
  const lnorm = (r, m, cv = 0.5) => { const s2 = Math.log(1 + cv * cv); return m * Math.exp(r.g() * Math.sqrt(s2) - s2 / 2); };
  // FIFO c-сервертэй үе шат: ирэх хугацаа a[], үйлчилгээ s[] → эхлэх, дуусах (ирсэн дарааллаар)
  function stage(ids, arr, svc, c, out) {
    const ord = ids.slice().sort((p, q) => arr[p] - arr[q] || p - q), free = new Array(Math.max(1, c)).fill(0); let busy = 0, wsum = 0;
    for (const j of ord) { let k = 0; for (let i = 1; i < free.length; i++) if (free[i] < free[k]) k = i; const st = Math.max(arr[j], free[k]); out.s[j] = st; out.f[j] = st + svc[j]; free[k] = out.f[j]; busy += svc[j]; wsum += st - arr[j]; }
    out.busy = busy; out.wq = ord.length ? wsum / ord.length : 0; out.n = ord.length; return out;
  }
  function simulate(flowO) {
    const r = rng(seed), lam = +P.rate / 60, arr = []; for (let t = T0; arr.length < MAXJ;) { t += -Math.log(1 - r() * 0.999999) / lam; if (t > TA) break; arr.push(t); }
    const N = arr.length, ids = arr.map((_, i) => i), hasPh = arr.map(() => r() < 0.7), sv = ST.map((s, i) => arr.map(() => i === 5 ? (P.auto ? 1 : lnorm(r, s[2])) * nCh() : lnorm(r, s[2])));
    const S = ST.map(() => ({ s: new Float64Array(N), f: new Float64Array(N) })), dig = (flowO ?? P.flow) === "digital";
    const a0 = arr.slice(); const phIds = ids.filter((j) => hasPh[j]); stage(phIds, a0, sv[0], staff(0), S[0]); for (const j of ids) if (!hasPh[j]) { S[0].s[j] = S[0].f[j] = a0[j]; }
    stage(ids, S[0].f, sv[1], staff(1), S[1]);
    if (dig) { stage(ids, S[1].f, sv[2], staff(2), S[2]); stage(ids, S[2].f, sv[3], 1, S[3]); stage(ids, S[3].f, sv[5], P.auto ? 99 : staff(5), S[5]); stage(ids, S[3].f, sv[4], staff(4), S[4]); }
    else { stage(ids, S[1].f, sv[4], staff(4), S[4]); stage(ids, S[4].f, sv[2], staff(2), S[2]); stage(ids, S[2].f, sv[3], 1, S[3]); stage(ids, S[3].f, sv[5], P.auto ? 99 : staff(5), S[5]); }
    const ready = ids.map((j) => dig ? Math.max(S[4].f[j], S[3].f[j]) : S[3].f[j]), web = ids.map((j) => S[5].f[j]), DL = +P.dl * 60;
    const onT = ready.filter((t) => t <= DL).length, lat = web.map((t, j) => t - arr[j]).sort((p, q) => p - q), end = Math.max(...web, ...ready, T0 + 60);
    const util = ST.map((s, i) => S[i].busy / ((i === 5 && P.auto ? 1e9 : staff(i)) * (end - T0))), bi = util.indexOf(Math.max(...util));
    const head = ST.reduce((a, s, i) => a + (s[3] ? staff(i) : 0), 0) + 1;
    return { N, arr, S, ready, web, onT, pOn: N ? onT / N * 100 : 0, lat: mean(lat), p90: lat[Math.floor(lat.length * 0.9)] || 0, util, bi, end, head, cost: head * WAGE, dig };
  }
  // Эрланг C: λ, μ (1/мин), c → P(хүлээх), W_q
  function erlangC(lam, mu, c) { const a = lam / mu, rho = a / c; if (rho >= 1) return { pw: 1, wq: Infinity, rho }; let s = 0, t = 1; for (let k = 0; k < c; k++) { if (k) t *= a / k; s += t; } const tc = t * a / c, pc = tc / (1 - rho); const pw = pc / (s + pc); return { pw, wq: pw / (c * mu - lam), rho }; }

  /* ---- 3D: редакцын өрөө — ширээ, ажилтнууд, мэдээний карт (InstancedMesh), Канбан самбар, хэвлэх машин ба сувгийн дэлгэц ---- */
  X.add(X.box(15.6, 0.05, 6.6, "#e7e5e4", { r: 0.9 }), 0, 0, -0.3);
  ST.forEach((s) => { X.add(X.rbox(1.7, 0.75, 1.0, 0.05, "#a16207", { r: 0.6 }), s[4], 0, 0.6); X.label(s[1], [s[4], 2.1, 0.6]); });
  const NP = 6, bodies = imesh(X, new T.CylinderGeometry(0.14, 0.17, 0.7, 12).translate(0, 0.35, 0), B.m("#334155", { r: 0.7 }), ST.length * NP), heads = imesh(X, new T.SphereGeometry(0.13, 12, 8), B.m("#f5d0a9", { r: 0.6 }), ST.length * NP);
  const cards = imesh(X, new T.BoxGeometry(0.22, 0.03, 0.3), B.m("#ffffff", { r: 0.6 }), MAXJ); X.tag(cards, "Мэдээ (карт): шар — хүлээж буй, цэнхэр — ажиллаж буй, ногоон — нийтлэгдсэн");
  const press = X.add(X.rbox(2.4, 1.3, 1.2, 0.06, "#1e3a8a", { m: 0.3 }), -4.6, 0, -2.9); X.tag(press, "Хэвлэх үйлдвэр — хаалтын цаг хүртэл бэлэн болсон хуудас");
  const wall = stand(X, 4.6, 2.2, 0.6); X.add(wall.g, 0.4, 0, -3.2); const clock = stand(X, 1.6, 0.8, 1.6); X.add(clock.g, 4.6, 0, -3.2);
  const cWait = X.col("#facc15"), cWork = X.col("#3b82f6"), cDone = X.col("#22c55e"), cMiss = X.col("#ef4444");
  const gd = gate(8);

  function placeStaff() { let k = 0; ST.forEach((s, i) => { const n = Math.min(NP, i === 5 && P.auto ? 0 : staff(i)); for (let j = 0; j < NP; j++, k++) { if (j < n) { const x = s[4] - 0.6 + (j % 3) * 0.6, z = 1.35 + ((j / 3) | 0) * 0.5; put(bodies, k, x, 0, z); put(heads, k, x, 0.85, z); } else { hide(bodies, k); hide(heads, k); } } }); bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; }
  const SEQD = [0, 1, 2, 3, 5], SEQP = [0, 1, 4, 2, 3, 5], _w = [0, 0, 0, 0], W4 = (x, y, z, k) => { _w[0] = x; _w[1] = y; _w[2] = z; _w[3] = k; return _w; };
  function where(j, t) { // карт хаана байна: [x, y, z, төлөв] (дахин ашиглагдах буфер)
    const S = sim.S, seq = sim.dig ? SEQD : SEQP;
    if (t < sim.arr[j]) return null;
    for (const i of seq) { if (i === 0 && S[0].s[j] === S[0].f[j]) continue; if (t < S[i].s[j]) return W4(ST[i][4] + 0.95, 0.06, 0.1 - 0.04 * (j % 20), 0); if (t < S[i].f[j]) return W4(ST[i][4] - 0.5 + (j % 3) * 0.5, 0.78, 0.6, 1); }
    if (sim.dig && t < S[4].f[j]) return t < S[4].s[j] ? W4(ST[4][4] + 0.95, 0.06, 0.1 - 0.04 * (j % 20), 0) : W4(ST[4][4], 0.78, 0.6, 1);
    return W4(-1.2 + (j % 30) * 0.18, 0.06 + ((j / 30) | 0) * 0.04, -2.2, sim.ready[j] <= +P.dl * 60 ? 2 : 3);
  }
  function drawCards(t) {
    if (!sim) { for (let j = 0; j < MAXJ; j++) hide(cards, j); cards.instanceMatrix.needsUpdate = true; return; }
    for (let j = 0; j < MAXJ; j++) { const w = j < sim.N ? where(j, t) : null; if (!w) { hide(cards, j); continue; } put(cards, j, w[0], w[1], w[2]); cards.setColorAt(j, w[3] === 0 ? cWait : w[3] === 1 ? cWork : w[3] === 2 ? cDone : cMiss); }
    cards.instanceMatrix.needsUpdate = true; if (cards.instanceColor) cards.instanceColor.needsUpdate = true;
  }
  const hm = (t) => `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  function drawWall(t) {
    wall.scr.set((c, W, H) => {
      txt(c, `Канбан · ${P.flow === "digital" ? "Digital-first (нэг эх сурвалж)" : "Print-first"} · ${nCh()} суваг`, 20, 32, { f: fit(c, "Канбан · Digital-first (нэг эх сурвалж) · 3 суваг", W - 40, 26, 800), c: "#93c5fd" });
      if (!sim) { txt(c, "«Өдрийг симуляцлах»-ыг дарна уу", W / 2, H / 2, { f: F(28), a: "center", c: "#64748b" }); return; }
      const cw = (W - 40) / ST.length; ST.forEach((s, i) => { let q = 0, w = 0; for (let j = 0; j < sim.N; j++) { if (sim.arr[j] > t) continue; const st = sim.S[i].s[j], f = sim.S[i].f[j]; if (i === 0 && st === f) continue; if (t >= f) continue; if (t >= st) w++; else if (t >= prevF(i, j)) q++; }
        const x = 20 + i * cw; txt(c, s[1].split(" ")[0], x + cw / 2, 80, { f: fit(c, s[1].split(" ")[0], cw - 8, 22, 800), a: "center", c: "#e2e8f0" });
        c.fillStyle = "#facc15"; c.fillRect(x + 10, H - 60 - q * 14, cw / 2 - 14, q * 14); c.fillStyle = "#3b82f6"; c.fillRect(x + cw / 2, H - 60 - w * 14, cw / 2 - 14, w * 14); txt(c, `${q}/${w}`, x + cw / 2, H - 34, { f: F(20, 800), a: "center", c: "#e2e8f0" }); });
    });
    let web = 0, pr = 0; if (sim) { const tl = Math.min(t, +P.dl * 60); for (let j = 0; j < sim.N; j++) { if (sim.web[j] <= t) web++; if (sim.ready[j] <= tl) pr++; } }
    clock.scr.set([hm(t), `веб ${web} · хэвлэл ${pr}`]);
  }
  function prevF(i, j) { const S = sim.S; if (sim.dig) return i === 0 ? sim.arr[j] : i === 1 ? S[0].f[j] : i === 2 ? S[1].f[j] : i === 3 ? S[2].f[j] : i === 4 ? S[3].f[j] : S[3].f[j]; return i === 0 ? sim.arr[j] : i === 1 ? S[0].f[j] : i === 4 ? S[1].f[j] : i === 2 ? S[4].f[j] : i === 3 ? S[2].f[j] : S[3].f[j]; }
  function setChart() {
    const DL = +P.dl;
    if (P.cv === "util") {
      X.chartCfg({ x: "Үе шат", y: "Ачаалал ρ", type: "line", series: [{ n: "ρ" }], xr: null, yr: [0, 1.2], lines: [{ y: 0.85, n: "Эрсдэлтэй 0.85", c: "#dc2626" }] });
      X.bars(sim ? ST.map((s, i) => [s[1].split(" ")[0], +clamp(sim.util[i], 0, 1.5).toFixed(3), i === sim.bi ? "#dc2626" : "#2563eb"]) : []);
    } else {
      X.bars(null); X.chartCfg({ x: "Цаг", y: "Хуримтлагдсан мэдээ", type: "line", series: [{ n: "Вебэд нийтлэгдсэн", c: "#16a34a" }, { n: "Хэвлэлд бэлэн", c: "#1e3a8a" }, { n: "Ирсэн", c: "#94a3b8" }], xr: [8, Math.ceil(Math.max(24, sim ? sim.end / 60 : 24))], yr: null, lines: [{ x: DL, n: "Хэвлэлийн хаалт", c: "#dc2626" }] });
      if (!sim) { X.plotClear(); return; } const cum = (arr) => { const a = arr.slice().sort((p, q) => p - q), o = []; a.forEach((t, i) => { if (i % 2 === 0 || i === a.length - 1) o.push([+(t / 60).toFixed(3), i + 1]); }); return o; };
      X.plotSet(0, cum(sim.web)); X.plotSet(1, cum(sim.ready)); X.plotSet(2, cum(sim.arr));
    }
  }
  function runDay() {
    sim = simulate(); runs++; play = { t: T0, dur: 14 }; placeStaff(); setChart(); X.step(0); X.step(1);
    const b = sim.bi, lam = sim.N / (TA - T0), mu = 1 / (b === 5 && P.auto ? 1 * nCh() : b === 5 ? ST[5][2] * nCh() : ST[b][2]), c = b === 5 && P.auto ? 99 : b === 3 ? 1 : staff(b), ec = erlangC(lam * (b === 0 ? 0.7 : 1), mu, c);
    X.row([`Өдөр #${runs}`, `${P.flow === "digital" ? "digital-first" : "print-first"}, ${P.rate}/ц, баг ${sim.head} хүн${P.auto ? ", автомат хувиргалт" : ""}`, +nf(sim.pOn, 0), `веб хоцрол ${nf(sim.lat, 0)} мин (p90 ${nf(sim.p90, 0)}), гацаа: ${ST[b][1]} ρ=${nf(sim.util[b], 2)}`]);
    X.result(`<b>Өдрийн симуляц:</b> ${sim.N} мэдээ (λ = ${P.rate}/ц). Хэвлэлийн хаалт ${P.dl}:00 хүртэл бэлэн — <b>${nf(sim.pOn, 0)} %</b>; вебэд нийтлэх хоцрол дундаж <b>${nf(sim.lat, 0)} мин</b>, 90 % нь ≤ ${nf(sim.p90, 0)} мин. Гацаа — <b>${ST[b][1]}</b> (ρ = ${nf(sim.util[b], 2)}); Эрланг C (M/M/${c}): P(хүлээх) = ${nf(ec.pw, 2)}, W<sub>q</sub> ≈ ${Number.isFinite(ec.wq) ? nf(ec.wq, 0) + " мин" : "∞ (ρ ≥ 1)"}, симуляцад ${nf(sim.S[b].wq, 0)} мин. Багийн зардал ${mnt(sim.cost)}/өдөр.`);
  }

  return {
    title: "Медиа контент үйлдвэрлэл: редакцын урсгалын симуляц, ажилтны хуваарилалт, олон сувгийн нийтлэл ба хэвлэлийн хаалт",
    goal: "Өдрийн мэдээний урсгалыг (Пуассон ирэлт) редакцын үе шатуудаар <b>дискрет үзэгдлийн симуляцаар</b> гүйлгэж, ажилтны тоогоор <b>гацааг</b> олох; <b>print-first</b> ба <b>digital-first</b> (нэг эх сурвалжаас олон суваг) урсгалыг вебэд нийтлэх хоцрол, <b>хэвлэлийн хаалтад</b> амжих хувиар харьцуулах; гацааны үе шатыг <b>Эрланг C</b>-ээр шалгаж, автомат хувиргалт (template rendition)-ын нөлөөг үнэлэх.",
    kit: ["Редакцын контент удирдлагын систем (CMS, XML нэг эх сурвалж)", "Канбан самбар", "Ажилтнууд: фото, редактор, хянан засварлагч, эвлүүлэгч, дижитал продюсер, ерөнхий редактор", "Хэвлэх үйлдвэр (хаалтын цаг)", "Веб, апп, нийгмийн сүлжээний сувгууд"],
    theory: "<p><b>Ирэлт:</b> мэдээ 08:00–19:00 хооронд Пуассон урсгалаар (λ мэдээ/цаг), завсар ~ Exp(λ). <b>Үйлчилгээ</b> — лог-хэвийн (CV 0.5): фото 20, редактор 30, хянан засвар 15, ерөнхий редактор 5, эвлүүлэг 25, суваг бүрийн гар хувиргалт 12 мин (автомат template — 1 мин). Үе шат бүр c ажилтантай FIFO дараалал.</p>" +
      "<p><b>Урсгал:</b> print-first — редактор → хуудас эвлүүлэг → хянан засвар → батлах → вебэд (хэвлэлийн PDF-ээс гараар хувиргах); digital-first — редактор → хянан засвар → батлах → шууд веб/апп/сүлжээ, хэвлэлийн эвлүүлэг зэрэгцээ. <b>Ачаалал</b> ρ = λ·E[S]/c; ρ → 1 дөхөхөд дараалал огцом өснө.</p>" +
      "<p><b>Эрланг C</b> (M/M/c): a = λ/μ, P(хүлээх) = [a<sup>c</sup>/c!·1/(1−ρ)] / [Σ<sub>k&lt;c</sub> a<sup>k</sup>/k! + a<sup>c</sup>/c!·1/(1−ρ)], W<sub>q</sub> = P/(cμ − λ). Симуляцын лог-хэвийн үйлчилгээ (CV 0.5 < 1) тул хүлээлт Эрланг C-ээс бага гарна. Цалин — сургалтын утга.</p>",
    safety: "Хэвлэлийн хаалтын өмнөх ачааллыг ээлжээр хуваарилж, илүү цагийг хязгаарлана (ажилтны эрүүл мэнд); дэлгэцийн ажилд 20-20-20 дүрэм, ергономик сандал ширээ; эх сурвалж, хувийн мэдээллийн нууцлалыг CMS-ийн эрхээр хамгаална.",
    steps: ["Мэдээний урсгал ба ажилтны тоог тохируулна", "Өдрийг симуляцлаж хэвлэлийн хаалт, веб хоцролыг хэмжинэ", "Гацааны үе шатыг ачаалал ба Эрланг C-ээр шалгана", "Print-first ба digital-first урсгалыг харьцуулна", "Автомат хувиргалт ба сувгийн тооны нөлөөг судална", "Хамгийн бага зардлаар зорилтод хүрэх багийг дүгнэнэ"],
    params: [
      { k: "flow", n: "Ажлын урсгал", opts: [["print", "Print-first"], ["digital", "Digital-first (нэг эх сурвалж)"]], v: "print" },
      { k: "rate", n: "Мэдээний урсгал λ", u: "мэдээ/цаг", min: 2, max: 12, step: 1, v: 7 },
      { k: "ph", n: "Фото редактор", min: 1, max: 4, step: 1, v: 1 },
      { k: "ed", n: "Редактор", min: 1, max: 6, step: 1, v: 3 },
      { k: "cp", n: "Хянан засварлагч", min: 1, max: 5, step: 1, v: 2 },
      { k: "ly", n: "Хуудас эвлүүлэгч", min: 1, max: 4, step: 1, v: 2 },
      { k: "dg", n: "Дижитал продюсер", min: 1, max: 4, step: 1, v: 1 },
      { k: "dl", n: "Хэвлэлийн хаалт", u: "цаг", min: 20, max: 23, step: 1, v: 21 },
      { k: "soc", n: "Апп ба нийгмийн сүлжээнд нийтлэх", bool: true, v: true },
      { k: "auto", n: "Автомат хувиргалт (template)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["pub", "Хуримтлагдсан нийтлэл"], ["util", "Үе шатын ачаалал ρ"]], v: "pub" },
    ],
    actions: [{ k: "run", n: "Өдрийг симуляцлах", pri: true, icon: "play" }, { k: "skip", n: "Дуусгах (хурдан)", icon: "zap" }, { k: "erl", n: "Гацааг Эрланг C-ээр шалгах", icon: "info" }, { k: "cmp", n: "Print- ба digital-first харьцуулах", icon: "shuffle" }, { k: "seed", n: "Шинэ өдөр (санамсаргүй)", icon: "reset" }, { k: "grade", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Цаг", y: "Мэдээ", type: "line", series: [{ n: "Веб" }, { n: "Хэвлэл" }, { n: "Ирсэн" }] },
    cols: ["Өдөр", "Тохиргоо", "Хаалтад амжсан, %", "Үр дүн"],
    view: { pos: [0, 8.2, 13.8], target: [0, 0.9, -0.8] },
    reset() { seed = newSeed(); sim = play = null; runs = 0; graded = false; placeStaff(); drawCards(T0); drawWall(T0); setChart(); X.result(null); },
    onParam(k) { placeStaff(); if (k !== "cv" && sim && !play) X.note("Тохиргоо өөрчлөгдлөө — өдрийг дахин симуляцлана уу"); setChart(); },
    onAction(k) {
      if (k === "run") runDay();
      else if (k === "skip") { if (!sim) runDay(); play = null; drawCards(sim.end); drawWall(sim.end); }
      else if (k === "erl") { if (!sim) { X.note("Эхлээд өдрийг симуляцлана уу", true); return; } X.setParam("cv", "util"); setChart(); X.step(2); const lam = sim.N / (TA - T0);
        ST.forEach((s, i) => { const c = i === 3 ? 1 : i === 5 && P.auto ? 99 : staff(i), m = i === 5 ? (P.auto ? 1 : s[2]) * nCh() : s[2], ec = erlangC(lam * (i === 0 ? 0.7 : 1), 1 / m, c); X.row([s[1], `c = ${c}, E[S] = ${nf(m, 0)} мин`, +nf(ec.rho, 2), `Эрланг C: W_q ${Number.isFinite(ec.wq) ? nf(ec.wq, 1) : "∞"} мин; симуляц ${nf(sim.S[i].wq, 1)} мин`]); }); }
      else if (k === "cmp") { const res = {}; for (const f of ["print", "digital"]) res[f] = simulate(f); X.step(3);
        for (const f of ["print", "digital"]) X.row([f === "print" ? "Print-first" : "Digital-first", `ижил өдөр, баг ${res[f].head}`, +nf(res[f].pOn, 0), `веб ${nf(res[f].lat, 0)} мин (p90 ${nf(res[f].p90, 0)})`]);
        X.result(`<b>Харьцуулалт (ижил ирэлт):</b> print-first — вебэд ${nf(res.print.lat, 0)} мин, хэвлэлд ${nf(res.print.pOn, 0)} %; digital-first — вебэд <b>${nf(res.digital.lat, 0)} мин</b>, хэвлэлд ${nf(res.digital.pOn, 0)} %. Нэг эх сурвалжаас (XML) сувгуудад шууд нийтэлснээр веб хоцрол багасна, харин эвлүүлэг ба дижитал продюсерын ачаалал ${P.auto ? "автомат хувиргалтаар хөнгөрсөн" : "өснө — автомат хувиргалтыг туршина уу"}.`); }
      else if (k === "seed") { seed = (seed * 1664525 + 1013904223) >>> 0; sim = play = null; drawCards(T0); drawWall(T0); setChart(); X.note("Шинэ өдрийн ирэлт (seed)"); }
      else if (k === "grade") {
        if (!sim) { X.note("Эхлээд өдрийг симуляцлана уу", true); return; } let s = 100; const m = [];
        if (sim.pOn < 95) { s -= 30; m.push(`хэвлэлд амжсан ${nf(sim.pOn, 0)} % < 95 %`); } if (sim.lat > 60) { s -= 20; m.push(`веб хоцрол ${nf(sim.lat, 0)} мин > 60`); } if (Math.max(...sim.util.slice(0, 5)) > 0.9) { s -= 10; m.push("ачаалал > 0.9 — тасалдалд эмзэг"); } if (sim.head > 14) { s -= 10; m.push(`баг ${sim.head} хүн — зардал их`); }
        graded = true; X.step(4); X.step(5); X.result(`<b>Үйлдвэрлэлийн урсгалын үнэлгээ: ${Math.max(0, s)}/100.</b> ${P.flow === "digital" ? "Digital-first" : "Print-first"}, ${sim.head} хүн (${mnt(sim.cost)}/өдөр): хэвлэлд ${nf(sim.pOn, 0)} %, веб ${nf(sim.lat, 0)} мин, гацаа ${ST[sim.bi][1]}. ${m.length ? "Засах: " + m.join("; ") + "." : "Зорилтод хүрсэн."}`);
      }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!play || !sim) return; play.t += dt * (sim.end - T0) / play.dur; const t = Math.min(play.t, sim.end);
      if (gd(dt)) { drawCards(t); drawWall(t); } if (play.t >= sim.end) { play = null; drawCards(sim.end); drawWall(sim.end); }
    },
    read() { if (!sim) return [["Баг", ST.reduce((a, s, i) => a + (s[3] ? staff(i) : 0), 0) + 1, "хүн"]]; return [["Мэдээ", sim.N], ["Хаалтад амжсан", nf(sim.pOn, 0), "%"], ["Веб хоцрол (дундаж / p90)", `${nf(sim.lat, 0)} / ${nf(sim.p90, 0)}`, "мин"], ["Гацаа", `${ST[sim.bi][1]} ρ=${nf(sim.util[sim.bi], 2)}`], ["Багийн зардал", mnt(sim.cost)], ["Цаг", play ? hm(play.t) : hm(sim.end)]]; },
    busy: () => !!play,
    snap: () => ({ seed, sim: !!sim, play: play ? +play.t.toFixed(1) : 0, runs }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, nr = num(s.runs, 0, 1e6, runs) | 0, ch = sd !== seed || nr !== runs; seed = sd; runs = nr;
      if (s.sim && (!sim || ch)) { sim = simulate(); placeStaff(); } else if (!s.sim) sim = null;
      const pt = num(s.play, 0, 2000, 0), was = !!play; if (sim && pt) { if (!play) play = { t: pt, dur: 14 }; else play.t = pt; } else play = null;
      if (play && was && !ch) return; // тоглуулалт үргэлжилж байна — tick өөрөө зурна
      const t = sim ? (play ? play.t : sim.end) : T0; drawCards(t); drawWall(t); setChart();
    },
    dispose() { B.free(); },
  };
};

L.sim("prnt", (X, mode, sub) => (M[mode] || M.prepress)(X, sub));
})();
