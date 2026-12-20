/* surgalt.mn — лабораторийн хөдөлгүүр «fash»: хувцасны дизайн (ангилал «Хувцасны дизайн»), 9 горим — дизайнерын өнцөг.
   design  — загварын эскиз: силуэтийн ангилал (A/H/X/V/O — мөр, бүсэлхий, хормойн өргөний харьцаа), пропорцын шугам (алтан харьцаа,
             1/3), харааны жингийн төв, шугамын чиглэл (Хельмгольцын хуурмаг), онцлох цэг; брифтэй тулгах
   pattern — сэжүүр шилжүүлэх (pivot): BP тойрон эргүүлэх, сэжүүрийн ам w = 2r·sin(α/2), хоёр сэжүүрт хуваах, хуниас болгох;
             оёдлын урт ба талбай хадгалагдах шалгалт, сэжүүрийн үзүүрийн зай
   drape   — дугуй/хагас/А хормойн 3D унжилт (XPBD бөөмсийн загвар): гулзайлтын хатуулаг B, ортотроп E(θ) — хазгай ширхэгийн сунжралт
             (мөлхөлт), долгионы (flare) тоо, хормой тэгшлэх, эргэх хөдөлгөөнд дэлгэрэлт
   fabric  — дизайнд материал сонгох: Кьюсикийн унжилтын коэффициент (ISO 9073-9, BS 5058 — 3D загварчлал, зангилааны тоо), Пирсийн
             гулзайлтын урт (ASTM D1388), KES-F гарт мэдрэгдэх үнэлгээ (Koshi, Numeri, Fukurami, Shinayakasa → THV), чийг шингээлт; матриц
   print   — хээний давталт: block, half-drop, brick, mirror, toss; ротор торны тойрог (64 / 72.6 / 82 / 91.4 см) ба хэвлэх өргөнд тааруулах,
             торны жигд байдал (зурвас үүсэх), өнгө тус бүрийн хамрах хувь, харах зайн орон зайн давтамж (цикл/град), хээ тааруулах нэмэлт
   prop    — биеийн пропорц: 7.5/8/9/10 толгойн канон, эскизийн шугамыг тэмдэгт цэгээр бодит өмсөгч рүү шилжүүлэх (энгийн масштабын
             алдаа), хөл–биеийн харьцаа, өсгий ба бүсэлхийн шугамаар харааны хөлийн шугам
   coll    — коллекц: ангиллын бүтэц, үнийн шат (good/better/best), IMU, өнгөний түүх, хослолын тоо (cross-merchandising), үнийн мэдрэмжтэй
             эрэлтээр 12 долоо хоногийн борлуулалтын симуляц (sell-through, хямдрал, бодит ашиг)
   fit     — нэг загварыг аватар дээр өмсгөх: бүсийн зай (ease), Лапласын хуулиар даралт P = T·κ (кПа, ммМУБ), зайн зураг, хөдөлгөөний
             динамик зай (гар өргөх, урагш сунгах, гүн амьсгал, алхам), RAL-GZ 387 шахалтын анги
   visual  — бүтээгдэхүүний зураг, лукбук: нүхэн камерын проекцоор фокусын урт, зай, өндөр, хазайлт → пропорцын гажилт, кадр дүүргэлт,
             босоо шугамын нийлэлт; саарал ертөнцийн AWB, Брэдфордын дасалтаар өнгөний алдаа ΔE00 (CIEDE2000); зураг авалтын жагсаалт
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; манекен 1:2 (1 см → 0.05 дм), студи 1:4; тооцоо см, м, Н/м, кПа, мм, ₮-өөр.
   Кадр бүрд геометр, материал үүсгэхгүй; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RAD = Math.PI / 180, PHI = (1 + Math.sqrt(5)) / 2, S2 = 0.05;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nset = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const pickOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const mnt = (v) => !Number.isFinite(v) ? "—" : Math.abs(v) >= 1e6 ? nf(v / 1e6, 2) + " сая ₮" : grp(v) + " ₮";
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.poi = (lm) => { if (lm > 40) return Math.max(0, Math.round(lm + Math.sqrt(lm) * f.g())); const Lx = Math.exp(-lm); let k = 0, p = 1; do { k++; p *= f(); } while (p > Lx && k < 200); return k - 1; };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const disposeAll = (list) => { for (const o of list) try { o && o.dispose && o.dispose(); } catch {} };
const mark = (b) => b ? "✓" : "✗";

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; if (o.mw) c.strokeText(s, x, y, o.mw); else c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; if (o.mw) c.fillText(s, x, y, o.mw); else c.fillText(s, x, y); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null;
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
};
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hideI(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// урьдчилан хуваарилсан буфертэй шугам: set([[x,y,z],…])
function pline(X, n, hex, parent, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new (o.seg ? T.LineSegments : T.Line)(g, new T.LineBasicMaterial({ color: X.col(hex), toneMapped: false, transparent: o.op != null, opacity: o.op ?? 1 })); ln.frustumCulled = false; ln.renderOrder = 3; (parent || X.g).add(ln);
  return { ln, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); }, dispose() { g.dispose(); ln.material.dispose(); } };
}
// өнгөний шатлал (дулааны зураг): pal(X, [...], n)(t) → THREE.Color (дахин ашиглагдана)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, o.frame || "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { [-1, 1].forEach((s) => { const leg = X.cyl(0.04, 0.05, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.35, 0, -0.08); g.add(leg); }); }
  return { g, scr };
}
// нормаль (шинэ объект үүсгэхгүй)
function normals(geo) {
  const p = geo.attributes.position.array, n = geo.attributes.normal.array, ix = geo.index.array; n.fill(0);
  for (let k = 0; k < ix.length; k += 3) {
    const a = ix[k] * 3, b = ix[k + 1] * 3, c = ix[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    n[a] += nx; n[a + 1] += ny; n[a + 2] += nz; n[b] += nx; n[b + 1] += ny; n[b + 2] += nz; n[c] += nx; n[c + 1] += ny; n[c + 2] += nz;
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  geo.attributes.normal.needsUpdate = true;
}

/* ---------- биеийн загвар: зууван огтлолын цагиргууд (см) ---------- */
// Раманужаны тойрог, тойргоос хагас тэнхлэг (k = b/a), зуувангийн муруйлт (x = a·sin t, z = b·cos t)
const ellC = (a, b) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
const ellA = (C, k) => C / (Math.PI * (3 * (1 + k) - Math.sqrt((3 + k) * (1 + 3 * k))));
const ellK = (a, b, t) => a * b / Math.pow(a * a * Math.cos(t) ** 2 + b * b * Math.sin(t) ** 2, 1.5);
// толгойн нэгжээр (оройгоос): эрүү, мөр, хөхний толгой, бүсэлхий, ташаа, алцаа, өвдөг, шагай — сургалтын канон
const LMK = ["chin", "sh", "bust", "waist", "hip", "crotch", "knee", "ankle"];
const LMN = { chin: "Эрүү", sh: "Мөр", bust: "Хөхний толгой", waist: "Бүсэлхий", hip: "Ташаа", crotch: "Алцаа", knee: "Өвдөг", ankle: "Шагай" };
const CAN = { "7.5": [7.5, 1, 1.33, 2, 2.85, 3.45, 3.9, 5.6, 7.2], "8": [8, 1, 1.35, 2, 2.9, 3.55, 4, 6, 7.7], "9": [9, 1, 1.4, 2.05, 3, 3.7, 4.2, 6.4, 8.6], "10": [10, 1, 1.42, 2.1, 3.1, 3.8, 4.35, 7, 9.6] };
const canonAt = (n) => { const a = CAN["7.5"], b = CAN["8"], t = (n - 7.5) / 0.5; return a.map((v, i) => (i ? lerp(v, b[i], t) : n)); };
function bodyOf(o) {
  const c = o.can || CAN["8"], n = c[0], H = o.H, hh = H / n, Lm = { H, n, hh }, B = o.B, W = o.W, Hp = o.Hp;
  LMK.forEach((k, i) => (Lm[k] = H * (1 - c[i + 1] / n)));
  const R = (y, C, k, z = 0) => { const a = ellA(C, k); return { y, a, b: a * k, z, x: 0, C }; };
  const shw = o.shw || 0.36 * B + 5.5;
  const torso = [
    R(Lm.chin - 0.1 * hh, 0.37 * B, 0.95, -0.8), R(Lm.sh + 0.2 * hh, 0.41 * B, 0.9, -0.8), { y: Lm.sh, a: shw / 2, b: 0.12 * B, z: -0.6, x: 0, C: 0 },
    R(lerp(Lm.sh, Lm.bust, 0.5), 0.97 * B, 0.62, -0.2), R(Lm.bust, B, 0.74, 1), R(lerp(Lm.bust, Lm.waist, 0.4), lerp(B, W, 0.62), 0.72, 0.3),
    R(Lm.waist, W, 0.72, 0), R(lerp(Lm.waist, Lm.hip, 0.5), lerp(W, Hp, 0.62), 0.72, -0.4), R(Lm.hip, Hp, 0.7, -1),
    R(lerp(Lm.hip, Lm.crotch, 0.6), 0.94 * Hp, 0.72, -0.8), R(Lm.crotch, 0.5 * Hp, 0.6, -0.4)];
  torso[2].C = ellC(torso[2].a, torso[2].b);
  const lx = 0.47 * torso[8].a;
  const leg = (s) => [[lerp(Lm.hip, Lm.crotch, 0.4), 0.62, 0.95, 1], [lerp(Lm.crotch, Lm.knee, 0.15), 0.56, 0.95, 0.92], [lerp(Lm.crotch, Lm.knee, 0.55), 0.48, 0.92, 0.8],
    [Lm.knee + 0.06 * hh, 0.38, 0.9, 0.7], [Lm.knee, 0.37, 0.9, 0.68], [lerp(Lm.knee, Lm.ankle, 0.3), 0.37, 0.85, 0.64], [lerp(Lm.knee, Lm.ankle, 0.8), 0.24, 0.8, 0.6], [Lm.ankle, 0.22, 0.85, 0.58]]
    .map(([y, f, k, xf]) => { const r = R(y, f * Hp, k, 0); r.x = s * lx * xf; return r; });
  const arm = { x: shw / 2 - 0.035 * B, y: Lm.sh - 0.02 * H, z: -0.6, r1: 0.31 * B / TAU, r2: 0.25 * B / TAU, r3: 0.18 * B / TAU, l1: 0.186 * H, l2: 0.146 * H, lh: 0.1 * H };
  return { Lm, torso, legs: [leg(-1), leg(1)], arm, head: { y: H - hh * 0.5, ry: hh * 0.5, rx: hh * 0.34, rz: hh * 0.42 }, B, W, Hp, H, shw, yp: Lm.crotch + 0.3 * (Lm.hip - Lm.crotch) };
}
// тэмдэгт цэгийн жагсаалт (оройгоос шал хүртэл) ба хэсэгчилсэн шугаман буулгалт: A биеийн y → B биеийн y
const lmArr = (Lm) => [Lm.H, Lm.chin, Lm.sh, Lm.bust, Lm.waist, Lm.hip, Lm.crotch, Lm.knee, Lm.ankle, 0];
function mapLm(y, A, B) { for (let k = 0; k < A.length - 1; k++) if (y <= A[k] && y >= A[k + 1]) { const t = (A[k] - y) / ((A[k] - A[k + 1]) || 1); return lerp(B[k], B[k + 1], t); } return y > A[0] ? B[0] : 0; }
// биеийн гадна хүрээ (y өндөрт): их бие эсвэл хоёр хөл (str — алхмын өнцөг)
function bodyEnv(bd, y, str = 0) {
  const t = bd.torso, lg = bd.legs[1];
  if (y >= bd.Lm.crotch) { for (let j = 0; j < t.length - 1; j++) if (y <= t[j].y && y >= t[j + 1].y) { const u = (t[j].y - y) / ((t[j].y - t[j + 1].y) || 1); return { a: lerp(t[j].a, t[j + 1].a, u), b: lerp(t[j].b, t[j + 1].b, u), z: lerp(t[j].z, t[j + 1].z, u) }; } return { a: t[0].a, b: t[0].b, z: 0 }; }
  let r = lg[lg.length - 1]; for (let j = 0; j < lg.length - 1; j++) if (y <= lg[j].y && y >= lg[j + 1].y) { const u = (lg[j].y - y) / ((lg[j].y - lg[j + 1].y) || 1); r = { x: lerp(lg[j].x, lg[j + 1].x, u), a: lerp(lg[j].a, lg[j + 1].a, u), b: lerp(lg[j].b, lg[j + 1].b, u) }; break; }
  return { a: Math.abs(r.x) + r.a, b: r.b + Math.max(0, bd.yp - y) * Math.sin(Math.abs(str)), z: 0 };
}
// цагиргийн гадаргуу: nr цагираг × (seg+1) орой; setRings — байрлал, UV (uvcm — см-ээр цилиндр буулгалт)
function ringGeo(nr, seg) {
  const nv = nr * (seg + 1), g = new T.BufferGeometry(), idx = [];
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(T.DynamicDrawUsage));
  g.setAttribute("normal", new T.BufferAttribute(new Float32Array(nv * 3), 3));
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(nv * 2), 2));
  g.setAttribute("color", new T.BufferAttribute(new Float32Array(nv * 3).fill(1), 3));
  for (let j = 0; j < nr - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  g.setIndex(idx); g.userData = { nr, seg }; return g;
}
function setRings(geo, R, o = {}) {
  const seg = geo.userData.seg, nr = Math.min(R.length, geo.userData.nr), p = geo.attributes.position.array, uv = geo.attributes.uv.array, y0 = R[0].y, y1 = R[nr - 1].y, su = o.uu, sv = o.uv;
  for (let j = 0; j < nr; j++) {
    const r = R[j]; let s = 0, px = 0, pz = 0;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg * TAU, x = (r.x || 0) + r.a * Math.sin(t), z = (r.z || 0) + r.b * Math.cos(t), k = j * (seg + 1) + i;
      if (i) s += Math.hypot(x - px, z - pz); px = x; pz = z;
      p[k * 3] = x; p[k * 3 + 1] = r.y; p[k * 3 + 2] = z;
      uv[k * 2] = su ? s / su : i / seg; uv[k * 2 + 1] = sv ? r.y / sv : (r.y - y1) / ((y0 - y1) || 1);
    }
  }
  geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true; normals(geo);
}
// 1:2 манекен (аватар): их бие, хөл (алхмын тэнхлэгтэй), гар (мөрний үе), толгой, хөлийн тавхай
function avatar(X, o = {}) {
  const g = new T.Group(), mt = own(X, o.col || "#ece6dc", { r: 0.7 }), list = [mt];
  const tg = ringGeo(11, 36), lgs = [ringGeo(8, 20), ringGeo(8, 20)], cg = new T.CylinderGeometry(1, 0.85, 1, 16), sg = new T.SphereGeometry(1, 22, 16);
  cg.translate(0, -0.5, 0); list.push(tg, ...lgs, cg, sg);
  const mk = (geo) => { const m = new T.Mesh(geo, mt); m.castShadow = true; return m; };
  const torso = mk(tg); g.add(torso);
  const hips = lgs.map((q) => { const p = new T.Group(), m = mk(q), f = mk(sg); p.add(m, f); g.add(p); return { p, m, f }; });
  const arms = [-1, 1].map((s) => { const sh = new T.Group(), up = mk(cg), el = new T.Group(), fo = mk(cg), hd = mk(sg); sh.add(up, el); el.add(fo, hd); g.add(sh); return { s, sh, up, el, fo, hd }; });
  const head = mk(sg); g.add(head); g.scale.setScalar(o.sc || S2);
  let bd = null, ab = 0.1, fw = 0, st = 0;
  const A = { g, mt, torso, get bd() { return bd; },
    set(o2) {
      bd = bodyOf(o2); setRings(tg, bd.torso); bd.legs.forEach((r, i) => setRings(lgs[i], r));
      const yp = bd.yp, a = bd.arm;
      hips.forEach((h, i) => { h.p.position.set(0, yp, 0); h.m.position.set(0, -yp, 0); h.f.position.set(bd.legs[i][7].x * 1.08, 3.2 - yp, 4.5); h.f.scale.set(4, 3.2, 11.5); });
      arms.forEach((q) => { q.sh.position.set(q.s * a.x, a.y, a.z); q.up.scale.set(a.r1, a.l1, a.r1); q.el.position.set(0, -a.l1, 0); q.fo.scale.set(a.r2, a.l2, a.r2); q.hd.position.set(0, -a.l2 - a.lh * 0.45, 0); q.hd.scale.set(a.r3 * 0.9, a.lh * 0.5, a.r3 * 1.6); });
      head.position.set(0, bd.head.y, 0.6); head.scale.set(bd.head.rx, bd.head.ry, bd.head.rz); A.pose(ab, fw, st);
    },
    pose(abd = 0.1, fwd = 0, str = 0) { ab = abd; fw = fwd; st = str; arms.forEach((q) => q.sh.rotation.set(-fwd, 0, q.s * abd)); hips[0].p.rotation.x = str; hips[1].p.rotation.x = -str; },
    dispose() { disposeAll(list); } };
  A.set(o); return A;
}
// хувцасны бүрхүүл (14 цагираг): их биеийн 1..8 цагираг (хүзүүний суурь → ташаа) Cf-ээр томруулж, ташаанаас хормой хүртэл 6 цагираг
function shellRings(bd, Cf, yHem, str = 0) {
  const out = [], t = bd.torso, hp = t[8];
  for (let i = 1; i <= 8; i++) { const r = t[i], C = Math.max(r.C * 1.004, Cf(i, r.y, r.C)), f = C / r.C; out.push({ y: r.y, a: r.a * f, b: r.b * f, z: r.z, x: 0, C }); }
  for (let j = 1; j <= 6; j++) {
    const u = j / 6, y = lerp(hp.y, yHem, u), k = lerp(0.7, 0.86, u), C0 = Cf(8 + j, y, null), env = bodyEnv(bd, y, str);
    let a = ellA(C0, k), b = a * k; a = Math.max(a, env.a + 0.5); b = Math.max(b, env.b + 0.5);
    out.push({ y, a, b, z: lerp(hp.z, 0, u), x: 0, C: ellC(a, b), C0 });
  }
  return out;
}

/* ---------- XPBD бөөмсийн даавуу (Macklin 2016, «small steps»): SI нэгж ----------
   dist(i, j, r, α) — зай (α = 0 — сунахгүй, урьдчилсан суналтыг r-д), bend(i, j, k, α, ref, r0) — гулзайлт: вектор C = x_i + x_k − 2x_j − r0·û (3 шугаман хязгаар; û — j-ээс ref рүү, гадаргуу дээрх
   хавтгай эсгүүрийн муруйлтын чиглэл: цагирагийн дагуух гурвалд дотор цагираг руу),
   α = h³/(B·w) (B — гулзайлтын хатуулаг Н·м, h — алхам, w — хамаарах өргөн); w[i] — урвуу масс (0 — бэхлэгдсэн) */
function cloth(np) {
  const d = [], k = [], c = { np, x: new Float32Array(np * 3), p: new Float32Array(np * 3), v: new Float32Array(np * 3), w: new Float32Array(np) };
  c.dist = (i, j, r, a) => d.push(i, j, r, a);
  c.bend = (i, j, q, a, ref = -1, r0 = 0) => k.push(i, j, q, a, ref, r0);
  c.done = () => {
    const nd = d.length / 4, nk = k.length / 6; c.DI = new Int32Array(nd * 2); c.DR = new Float32Array(nd); c.DA = new Float32Array(nd); c.DL = new Float32Array(nd);
    for (let m = 0; m < nd; m++) { c.DI[m * 2] = d[m * 4]; c.DI[m * 2 + 1] = d[m * 4 + 1]; c.DR[m] = d[m * 4 + 2]; c.DA[m] = d[m * 4 + 3]; }
    c.KI = new Int32Array(nk * 3); c.KA = new Float32Array(nk); c.KL = new Float32Array(nk * 3); c.KR = new Int32Array(nk); c.K0 = new Float32Array(nk);
    for (let m = 0; m < nk; m++) { c.KI[m * 3] = k[m * 6]; c.KI[m * 3 + 1] = k[m * 6 + 1]; c.KI[m * 3 + 2] = k[m * 6 + 2]; c.KA[m] = k[m * 6 + 3]; c.KR[m] = k[m * 6 + 4]; c.K0[m] = k[m * 6 + 5]; }
  };
  c.step = (h, it, g, damp, coll) => {
    const { x, p, v, w, DI, DR, DA, DL, KI, KA, KL, KR, K0 } = c, h2 = h * h, kd = 1 - damp;
    for (let i = 0, q = 0; i < np; i++, q += 3) {
      if (w[i] > 0) { v[q] *= kd; v[q + 1] = (v[q + 1] - g * h) * kd; v[q + 2] *= kd; } else v[q] = v[q + 1] = v[q + 2] = 0;
      p[q] = x[q] + v[q] * h; p[q + 1] = x[q + 1] + v[q + 1] * h; p[q + 2] = x[q + 2] + v[q + 2] * h;
    }
    DL.fill(0); KL.fill(0);
    for (let r = 0; r < it; r++) {
      const nd = DR.length, nk = KA.length, rev = r & 1;   // ээлжилсэн дараалал — Гаусс–Зайделийн чиглэлийн шилжилтээс (хуурамч эргэлт) сэргийлнэ
      for (let mm = 0; mm < nd; mm++) {
        const m = rev ? nd - 1 - mm : mm, a = DI[m * 2], b = DI[m * 2 + 1], wa = w[a], wb = w[b], ws = wa + wb; if (!ws) continue;
        const ia = a * 3, ib = b * 3, dx = p[ia] - p[ib], dy = p[ia + 1] - p[ib + 1], dz = p[ia + 2] - p[ib + 2], len = Math.sqrt(dx * dx + dy * dy + dz * dz); if (len < 1e-9) continue;
        const at = DA[m] / h2, dl = (-(len - DR[m]) - at * DL[m]) / (ws + at), s = dl / len; DL[m] += dl;
        p[ia] += wa * s * dx; p[ia + 1] += wa * s * dy; p[ia + 2] += wa * s * dz; p[ib] -= wb * s * dx; p[ib + 1] -= wb * s * dy; p[ib + 2] -= wb * s * dz;
      }
      for (let mm = 0; mm < nk; mm++) {
        const m = rev ? nk - 1 - mm : mm, a = KI[m * 3], b = KI[m * 3 + 1], e = KI[m * 3 + 2], wa = w[a], wb = w[b], we = w[e], ws = wa + we + 4 * wb; if (!ws) continue;
        const at = KA[m] / h2, den = ws + at, rf = KR[m] * 3, b3 = b * 3; let ux = 0, uy = 0, uz = 0;
        if (rf >= 0) { ux = p[rf] - p[b3]; uy = p[rf + 1] - p[b3 + 1]; uz = p[rf + 2] - p[b3 + 2]; const ul = K0[m] / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1); ux *= ul; uy *= ul; uz *= ul; }
        for (let q = 0; q < 3; q++) { const ia = a * 3 + q, ib = b3 + q, ie = e * 3 + q, l = m * 3 + q, dl = (-(p[ia] + p[ie] - 2 * p[ib] - (q === 0 ? ux : q === 1 ? uy : uz)) - at * KL[l]) / den; KL[l] += dl; p[ia] += wa * dl; p[ie] += we * dl; p[ib] -= 2 * wb * dl; }
      }
      if (coll) coll(p);
    }
    let ke = 0;
    for (let i = 0, q = 0; i < np; i++, q += 3) {
      if (w[i] > 0) { v[q] = (p[q] - x[q]) / h; v[q + 1] = (p[q + 1] - x[q + 1]) / h; v[q + 2] = (p[q + 2] - x[q + 2]) / h; ke += v[q] * v[q] + v[q + 1] * v[q + 1] + v[q + 2] * v[q + 2]; }
      if (!(Number.isFinite(p[q]) && Number.isFinite(p[q + 1]) && Number.isFinite(p[q + 2]))) { p[q] = x[q]; p[q + 1] = x[q + 1]; p[q + 2] = x[q + 2]; v[q] = v[q + 1] = v[q + 2] = 0; }
      x[q] = p[q]; x[q + 1] = p[q + 1]; x[q + 2] = p[q + 2];
    }
    if (c.derot != null) {   // үрэлтийн гистерезисийн (2HB, 2HG) орлуулга: y тэнхлэгийн дагуух хуурамч эргэлтийг (ω − ω₀) аажмаар унтраана
      let Lm = 0, Im = 0; for (let i = 0, q = 0; i < np; i++, q += 3) if (w[i] > 0) { const m = 1 / w[i]; Lm += m * (x[q + 2] * v[q] - x[q] * v[q + 2]); Im += m * (x[q] * x[q] + x[q + 2] * x[q + 2]); }
      const dw = Im > 0 ? (Lm / Im - c.derot) * 0.2 : 0;
      if (dw) for (let i = 0, q = 0; i < np; i++, q += 3) if (w[i] > 0) { v[q] -= dw * x[q + 2]; v[q + 2] += dw * x[q]; }
    }
    return Math.sqrt(ke / np);
  };
  return c;
}
// туйлын тор (хавтгай эсгүүр: цагираг j — радиус ρ_j, салбар i — өнцөг ψ_i): дугуй хормой, Кьюсикийн дээж. SI нэгж.
// o: {rho[], NS, Phi, gsm, B(θ) Н·м, G Н/м·рад, pin(j), eps(j, θ) — радиал урьдчилсан суналт, th0 — ψ = 0 дахь гол утасны чиглэл}
function polarCloth(o) {
  const NR = o.rho.length, NS = o.NS, dps = o.Phi / NS, c = cloth(NR * NS), id = (j, i) => j * NS + ((i % NS) + NS) % NS, rho = o.rho, ad = o.gsm / 1000;
  const th = (i) => i * dps + (o.th0 || 0), drj = (j) => rho[Math.min(NR - 1, j + 1)] - rho[Math.max(0, j - 1)];
  for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const m = ad * rho[j] * dps * drj(j) / 2 || 1e-6, q = id(j, i); c.w[q] = o.pin(j) ? 0 : 1 / m; }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) {
    const a = id(j, i), t = th(i);
    if (j < NR - 1) { const dr = rho[j + 1] - rho[j]; c.dist(a, id(j + 1, i), dr * (1 + (o.eps ? o.eps(j, t) : 0)), 0);
      const ld = Math.sqrt(rho[j] ** 2 + rho[j + 1] ** 2 - 2 * rho[j] * rho[j + 1] * Math.cos(dps)), A = dr * (rho[j] + rho[j + 1]) / 2 * dps, al = ld * ld / (2 * o.G * A);
      c.dist(a, id(j + 1, i + 1), ld, al); c.dist(id(j + 1, i), id(j, i + 1), ld, al); }
    if (o.wrap || i < NS - 1) c.dist(a, id(j, i + 1), 2 * rho[j] * Math.sin(dps / 2), 0);
    if (j > 0 && j < NR - 1) { const h = (rho[j + 1] - rho[j - 1]) / 2; c.bend(id(j - 1, i), a, id(j + 1, i), h ** 3 / (o.B(t) * rho[j] * dps)); }
    if (j > 0 && (o.wrap || (i > 0 && i < NS - 1))) { const h = rho[j] * dps; c.bend(id(j, i - 1), a, id(j, i + 1), h ** 3 / (o.B(t + Math.PI / 2) * drj(j) / 2), id(j - 1, i), 2 * rho[j] * (1 - Math.cos(dps))); }
  }
  c.done(); c.NR = NR; c.NS = NS; c.id = id; c.dps = dps; return c;
}
// туйлын торын харагдах гадаргуу (давхардсан оёдлын баганатай): sync(cloth) — байрлал, нормаль
function polarMesh(NR, NS) {
  const g = new T.BufferGeometry(), nv = NR * (NS + 1), idx = [];
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(nv * 3), 3));
  const uv = new Float32Array(nv * 2); for (let j = 0; j < NR; j++) for (let i = 0; i <= NS; i++) { const k = j * (NS + 1) + i; uv[k * 2] = i / NS * 6; uv[k * 2 + 1] = j / (NR - 1) * 2; }
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + 1, c = a + NS + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  g.setIndex(idx);
  g.sync = (cl) => { const p = g.attributes.position.array, x = cl.x; for (let j = 0; j < NR; j++) for (let i = 0; i <= NS; i++) { const k = (j * (NS + 1) + i) * 3, q = (j * NS + (i % NS)) * 3; p[k] = x[q]; p[k + 1] = x[q + 1]; p[k + 2] = x[q + 2]; } g.attributes.position.needsUpdate = true; normals(g); };
  return g;
}
// даавууны сан (сургалтын KES-F утгууд): B [гол, хөндлөн] gf·см²/см, G gf/см·°, MIU, SMD мкм, T мм, gsm г/м², WC gf·см/см², RC %, MR %, E [гол, хөндлөн] Н/м
const FAB = {
  chiffon: { n: "Торгон шифон", fib: "Торго 100 %", B: [0.012, 0.01], G: 0.25, MIU: 0.15, SMD: 1.6, T: 0.18, gsm: 40, WC: 0.06, RC: 55, MR: 11, E: [300, 260], col: "#f9a8d4", wv: "plain" },
  crepe: { n: "Креп-де-шин", fib: "Торго 100 %", B: [0.025, 0.02], G: 0.35, MIU: 0.18, SMD: 3.5, T: 0.22, gsm: 70, WC: 0.08, RC: 52, MR: 11, E: [420, 360], col: "#c4b5fd", wv: "plain" },
  viscose: { n: "Вискоз чалли", fib: "Вискоз 100 %", B: [0.03, 0.025], G: 0.45, MIU: 0.2, SMD: 3, T: 0.3, gsm: 115, WC: 0.1, RC: 45, MR: 13, E: [500, 420], col: "#fdba74", wv: "plain" },
  satin: { n: "Полиэстер атлас", fib: "Полиэстер 100 %", B: [0.04, 0.05], G: 0.6, MIU: 0.13, SMD: 1.2, T: 0.2, gsm: 105, WC: 0.05, RC: 50, MR: 0.4, E: [900, 700], col: "#93c5fd", wv: "satin" },
  jersey: { n: "Вискоз-эластан трикотаж", fib: "Вискоз 95 %, эластан 5 %", B: [0.03, 0.02], G: 0.3, MIU: 0.25, SMD: 4, T: 0.5, gsm: 200, WC: 0.25, RC: 40, MR: 12, E: [60, 30], col: "#86efac", wv: "knit" },
  poplin: { n: "Хөвөн поплин", fib: "Хөвөн 100 %", B: [0.12, 0.09], G: 0.9, MIU: 0.18, SMD: 2.8, T: 0.25, gsm: 115, WC: 0.08, RC: 40, MR: 8.5, E: [1100, 800], col: "#e0f2fe", wv: "plain" },
  linen: { n: "Маалинга", fib: "Маалинга 100 %", B: [0.3, 0.24], G: 1.4, MIU: 0.2, SMD: 7.5, T: 0.4, gsm: 180, WC: 0.15, RC: 35, MR: 12, E: [1500, 1200], col: "#d6c7a1", wv: "plain" },
  gabardine: { n: "Ноосон габардин", fib: "Ноос 100 %", B: [0.18, 0.14], G: 0.9, MIU: 0.2, SMD: 3.2, T: 0.45, gsm: 260, WC: 0.2, RC: 45, MR: 15, E: [1000, 800], col: "#475569", wv: "twill" },
  melton: { n: "Ноосон мелтон", fib: "Ноос 80 %, полиамид 20 %", B: [0.9, 0.75], G: 2.2, MIU: 0.22, SMD: 6.5, T: 2.2, gsm: 450, WC: 0.6, RC: 38, MR: 14, E: [1300, 1100], col: "#7f1d1d", wv: "felt" },
  denim: { n: "Жинс 12 oz", fib: "Хөвөн 100 %", B: [1.8, 1.2], G: 2.8, MIU: 0.25, SMD: 9, T: 0.8, gsm: 400, WC: 0.3, RC: 32, MR: 8, E: [1600, 1200], col: "#1e3a8a", wv: "twill" },
};
const FKEYS = Object.keys(FAB);
const gfB = (b) => b * 9.807e-5, gfG = (g) => g * 9.807e-3 / 0.01 / RAD;   // gf·см²/см → Н·м; gf/см·° → Н/м·рад
const bendLen = (f, th = 0) => Math.cbrt((f.B[0] * Math.cos(th) ** 2 + f.B[1] * Math.sin(th) ** 2) / (f.gsm * 1e-4));   // Пирс: c = (B/W)^⅓, см
// даавууны процедур текстур (нэхээс/сүлжмэл/эсгий)
function weaveTex(X, hex, kind) {
  const [cv, c] = canvas(128, 128), base = X.col(hex), r = Math.round(Math.pow(base.r, 1 / 2.2) * 255), g = Math.round(Math.pow(base.g, 1 / 2.2) * 255), b = Math.round(Math.pow(base.b, 1 / 2.2) * 255);
  const sh = (k) => `rgb(${clamp(Math.round(r * k), 0, 255)},${clamp(Math.round(g * k), 0, 255)},${clamp(Math.round(b * k), 0, 255)})`;
  c.fillStyle = sh(1); c.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) {
    const i = x >> 2, j = y >> 2, up = kind === "twill" ? (i + j) % 4 < 2 : kind === "satin" ? (i * 2 + j) % 5 === 0 : kind === "knit" ? 2 : (i + j) % 2 === 0;
    if (kind === "felt") { c.fillStyle = sh(0.9 + ((i * 7 + j * 13) % 5) * 0.04); c.fillRect(x, y, 4, 4); continue; }
    if (kind === "knit") { c.strokeStyle = sh(0.8); c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2, y + 4); c.lineTo(x + 4, y); c.stroke(); continue; }
    c.fillStyle = sh(up ? 1.12 : 0.86); c.fillRect(x, y, 4, up ? 3 : 4);
  }
  const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

const M = {};

/* ======================= design — загварын эскиз: силуэт, пропорцын шугам, дизайны элемент ======================= */
M.design = (X) => {
  const P = X.p, list = [], BODY = { H: 170, B: 88, W: 68, Hp: 94, can: CAN["8"] }, bd = bodyOf(BODY), Lm = bd.Lm;
  const croq = bodyOf({ ...BODY, can: CAN["9"] }), lmA = lmArr(Lm), lmC = lmArr(croq.Lm);
  const COL = { c1: "#1e293b", c2: "#e7e5e4", acc: "#e11d48", bg: "#e2e8f0" };
  const BR = {
    eve: { n: "Оройн даашинз", sil: "X", div: "phi", focal: "waist", len: ["midi", "maxi"] },
    work: { n: "Ажлын даашинз", sil: "H", div: "third", line: "vert", len: ["knee"] },
    street: { n: "Гудамжны загвар", sil: "V", focal: "shoulder", len: ["mini"], line: "horiz" },
    summer: { n: "Зуны даашинз", sil: "A", wl: "empire", len: ["midi"] },
  };
  const PRE = { A: { shw: 100, wl: "empire", wfit: 4, hem: 220, len: "knee" }, H: { shw: 100, wl: "none", wfit: 0, hem: 100, len: "knee" }, X: { shw: 105, wl: "natural", wfit: 0, hem: 130, len: "knee" },
    V: { shw: 125, wl: "none", wfit: 0, hem: 90, len: "knee" }, O: { shw: 100, wl: "none", wfit: 30, hem: 95, len: "knee" } };
  const SILN = { A: "A — трапец", H: "H — шулуун", X: "X — элсэн цаг", V: "V — урвуу гурвалжин", O: "O — хүр хорхой" };
  const LINEF = { none: 1, vert: 1.03, horiz: 0.96, diag: 1 };   // Хельмгольцын хуурмаг (Thompson & Mikellidou 2011) — сургалтын утга

  /* ---- 3D: 1:2 манекен, хувцасны бүрхүүл (канвас бүтэц — өнгөний хуваалт, шугам), эскизийн самбар ---- */
  const AX = -2.4, av = avatar(X, BODY); X.add(av.g, AX, 0, 0); list.push(av);
  const sg = ringGeo(14, 48), [tcv, tc] = canvas(512, 512), ttex = ctex(tcv), smat = own(X, "#ffffff", { r: 0.8, side: true, map: ttex }); list.push(sg, ttex, smat);
  const shell = new T.Mesh(sg, smat); shell.castShadow = true; shell.scale.setScalar(S2); X.add(shell, AX, 0, 0); X.tag(shell, "Хувцасны силуэт (1:2 манекен)");
  X.add(X.cyl(1.1, 1.2, 0.1, "#334155", { r: 0.5 }), AX, 0, 0);
  const bdd = board(X, 4.4, 5.4, 0.9, { px: 820, bg: "#f8fafc" }); X.add(bdd.g, 3.0, 0, -0.8, -0.28); X.tag(bdd.g, "Эскизийн самбар: 9 толгойн загварын эскиз (croquis)");
  const lbl = X.label("", [AX * 1, 9.4, 0]);

  /* ---- загварын тооцоо (цэвэр функц) ---- */
  function calc(q) {
    const yHem = q.len === "mini" ? lerp(Lm.crotch, Lm.knee, 0.45) : q.len === "knee" ? Lm.knee - 2 : q.len === "midi" ? lerp(Lm.knee, Lm.ankle, 0.45) : Lm.ankle + 3;
    const yS = q.wl === "empire" ? lerp(Lm.bust, Lm.waist, 0.45) : q.wl === "natural" ? Lm.waist : q.wl === "drop" ? Lm.hip - 2 : null;
    const cB = bd.B + 8, bodyC = (y) => { const e = bodyEnv(bd, y); return ellC(e.a, e.b); };
    const ctl = [[Lm.bust, cB]];
    if (yS != null) ctl.push([yS, Math.max(bodyC(yS) + 1, yS > Lm.waist ? lerp(cB, bodyC(yS) + q.wfit, 0.85) : bodyC(yS) + q.wfit)]);
    else ctl.push([Lm.waist, Math.max(bodyC(Lm.waist) + 4, cB - 6) + q.wfit]);
    ctl.push([yHem, q.hem]);
    const lin = (y) => { if (y >= ctl[0][0]) return ctl[0][1]; for (let k = 0; k < ctl.length - 1; k++) if (y <= ctl[k][0] && y >= ctl[k + 1][0]) return lerp(ctl[k][1], ctl[k + 1][1], (ctl[k][0] - y) / ((ctl[k][0] - ctl[k + 1][0]) || 1)); return q.hem; };
    const Cf = (i, y, Cb) => i === 1 ? Cb * 1.06 : i === 2 ? Cb * q.shw / 100 : i === 3 ? Math.max(Cb + 6, lin(y)) : Math.max(bodyC(y) + (yS != null && Math.abs(y - yS) < 3 ? 1 : 4), lin(y));
    const R = shellRings(bd, Cf, yHem), w = R.map((r) => 2 * r.a);
    const Ws = w[1], Hm = w[13]; let Wm = 1e9, Wx = 0; for (let k = 3; k <= 7; k++) Wm = Math.min(Wm, w[k]); for (let k = 4; k <= 10; k++) Wx = Math.max(Wx, w[k]);
    const r1 = Hm / Ws, r2 = Wm / Math.min(Ws, Hm), rO = Wx / Math.max(Ws, Hm);
    const sil = rO > 1.06 ? "O" : r1 <= 0.8 ? "V" : r2 < 0.8 && r1 < 1.6 ? "X" : r1 >= 1.3 ? "A" : "H";
    const yD = yS ?? (q.blk === "two" ? Lm.hip : null), Lg = Lm.sh - yHem, p = yD != null ? (Lm.sh - yD) / Lg : null;
    const dphi = p == null ? 1 : Math.min(Math.abs(p - 1 / PHI / PHI), Math.abs(p - 1 / PHI)), d3 = p == null ? 1 : Math.min(Math.abs(p - 1 / 3), Math.abs(p - 2 / 3));
    const div = p == null ? "none" : dphi < 0.03 ? "phi" : d3 < 0.03 ? "third" : Math.abs(p - 0.5) < 0.04 ? "half" : "free";
    // харааны жингийн төв: урд талын талбай × гэрэлтэлтийн тодрол (дэвсгэрээс) + онцлох цэг (нийтийн 15 %)
    const lum = (h) => { const c = X.col(h); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; }, Lb = lum(COL.bg);
    let sw = 0, sy = 0;
    for (let k = 1; k < 13; k++) { const y0 = R[k].y, y1 = R[k + 1].y, ym = (y0 + y1) / 2, A = (w[k] + w[k + 1]) / 2 * (y0 - y1);
      const hx = q.blk === "two" && yD != null && ym < yD ? COL.c2 : COL.c1, ct = Math.abs(lum(hx) - Lb) + 0.08;
      const eff = q.blk === "panel" ? (0.55 * ct + 0.45 * (Math.abs(lum(COL.c2) - Lb) + 0.08)) : ct; sw += A * eff; sy += A * eff * ym; }
    const yF = q.focal === "neck" ? R[0].y - 3 : q.focal === "shoulder" ? Lm.sh : q.focal === "waist" ? (yS ?? Lm.waist) : yHem + 4, fw = sw * 0.15 / 0.85;
    const yVC = (sy + fw * yF) / (sw + fw), vc = (yVC - Lm.waist) / Lm.H * 100;
    const pw = w[8] * LINEF[q.line] * (q.blk === "panel" ? 0.82 : 1);
    return { R, w, Ws, Wm, Hm, Wx, r1, r2, rO, sil, yHem, yS, yD, p, div, dphi, d3, yVC, vc, pw, Lg };
  }
  const cur = () => ({ shw: +P.shw, wl: P.wl, wfit: +P.wfit, hem: +P.hem, len: P.len, line: P.line, blk: P.blk, focal: P.focal });
  let G = null;

  /* ---- бүрхүүлийн канвас: өнгөний хуваалт, шугам, онцлох элемент ---- */
  function paint(q, g) {
    const c = tc, W = 512, y0 = g.R[0].y, y1 = g.R[13].y, cy = (y) => (y0 - y) / ((y0 - y1) || 1) * W;
    c.fillStyle = COL.c1; c.fillRect(0, 0, W, W);
    if (q.blk === "two" && g.yD != null) { c.fillStyle = COL.c2; c.fillRect(0, 0, W, cy(g.yD)); }
    if (q.blk === "panel") { c.fillStyle = COL.c2; c.fillRect(W * 0.09, 0, W * 0.32, W); c.fillRect(W * 0.59, 0, W * 0.32, W); }
    c.save(); c.globalAlpha = 0.55; c.strokeStyle = q.blk === "two" ? "#94a3b8" : "#cbd5e1"; c.lineWidth = 7;
    if (q.line === "horiz") for (let y = 8; y < W; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    if (q.line === "diag") for (let x = -W; x < W * 2; x += 30) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + W * 0.6, W); c.stroke(); }
    c.restore();
    if (q.line === "vert") { c.strokeStyle = "#f8fafc"; c.lineWidth = 3; [0.075, 0.925, 0.43, 0.57].forEach((u) => { c.beginPath(); c.moveTo(u * W, 0); c.lineTo(u * W, W); c.stroke(); }); }
    if (g.yS != null) { c.strokeStyle = "#f8fafc"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, cy(g.yS)); c.lineTo(W, cy(g.yS)); c.stroke(); }
    c.fillStyle = COL.acc;
    if (q.focal === "neck") c.fillRect(0, 0, W, 16); else if (q.focal === "waist") c.fillRect(0, cy(g.yS ?? Lm.waist) - 12, W, 24); else if (q.focal === "hem") c.fillRect(0, W - 22, W, 22);
    else { c.fillRect(W * 0.2, cy(Lm.sh) - 6, W * 0.1, 26); c.fillRect(W * 0.7, cy(Lm.sh) - 6, W * 0.1, 26); }
    ttex.needsUpdate = true;
  }
  /* ---- эскизийн самбар (2D): 9 толгойн croquis, хувцасны силуэт, пропорцын шугам ---- */
  function sketch(q, g) {
    bdd.scr.set((c, W, H) => {
      const k = (H - 90) / BODY.H, top = 40, cx = 210, Y = (y) => top + (BODY.H - y) * k;
      c.lineWidth = 2; c.strokeStyle = "#94a3b8"; c.fillStyle = "#f1f5f9";
      for (let i = 0; i <= 9; i++) { const y = top + i * croq.Lm.hh * k; c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(40, y); c.lineTo(390, y); c.stroke(); txt(c, String(i), 22, y, { f: F(16, 700), c: "#94a3b8", a: "center" }); }
      c.strokeStyle = "#64748b"; c.beginPath(); c.ellipse(cx, Y(croq.head.y), croq.head.rx * k, croq.head.ry * k, 0, 0, TAU); c.fill(); c.stroke();
      const sideB = (sgn) => { c.beginPath(); croq.torso.forEach((r, i) => { const x = cx + sgn * r.a * k, y = Y(r.y); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); croq.legs[sgn > 0 ? 1 : 0].forEach((r) => c.lineTo(cx + r.x * k + sgn * r.a * k, Y(r.y))); c.stroke(); };
      sideB(1); sideB(-1);
      // хувцасны силуэт (8 толгойн биеэс тэмдэгт цэгээр буулгасан)
      const pts = g.R.map((r) => [mapLm(r.y, lmA, lmC), r.a]);
      const poly = (from, to, fill) => { c.beginPath(); for (let i = from; i <= to; i++) c.lineTo(cx + pts[i][1] * k, Y(pts[i][0])); for (let i = to; i >= from; i--) c.lineTo(cx - pts[i][1] * k, Y(pts[i][0])); c.closePath(); c.fillStyle = fill; c.fill(); };
      c.globalAlpha = 0.88; poly(0, 13, COL.c1);
      if (q.blk === "two" && g.yD != null) { const yd = mapLm(g.yD, lmA, lmC); let j = 0; while (j < 13 && pts[j + 1][0] > yd) j++; poly(0, j, COL.c2); }
      c.globalAlpha = 1; c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(cx + p[1] * k, Y(p[0])) : c.moveTo(cx + p[1] * k, Y(p[0])))); c.stroke();
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(cx - p[1] * k, Y(p[0])) : c.moveTo(cx - p[1] * k, Y(p[0])))); c.stroke();
      // пропорцын шугам: мөр, хуваалт, хормой
      const yS = Y(mapLm(Lm.sh, lmA, lmC)), yH = Y(mapLm(g.yHem, lmA, lmC));
      c.setLineDash([10, 8]); c.strokeStyle = "#2563eb"; c.lineWidth = 2;
      [yS, yH].forEach((y) => { c.beginPath(); c.moveTo(60, y); c.lineTo(400, y); c.stroke(); });
      if (g.yD != null) { const yd = Y(mapLm(g.yD, lmA, lmC)); c.strokeStyle = "#e11d48"; c.beginPath(); c.moveTo(60, yd); c.lineTo(400, yd); c.stroke(); txt(c, `${nf(g.p * 100, 0)} % / ${nf(100 - g.p * 100, 0)} %`, 404, yd, { f: F(20, 800), c: "#e11d48" }); }
      c.setLineDash([]);
      txt(c, g.sil, 610, 150, { f: F(150, 900), c: "#0f172a", a: "center" }); txt(c, SILN[g.sil], 610, 250, { f: F(24, 800), c: "#334155", a: "center", mw: 380 });
      const ln = [`Мөр ${nf(g.Ws, 1)} см · хормой ${nf(g.Hm, 1)} см`, `Хормой/мөр ${nf(g.r1, 2)}`, `Бүсэлхий/нарийн ${nf(g.r2, 2)}`, `Хуваалт: ${g.p == null ? "байхгүй" : nf(g.p, 3)}`,
        `φ-ээс зөрүү ${g.p == null ? "—" : nf(g.dphi, 3)}`, `Харааны төв ${g.vc >= 0 ? "+" : ""}${nf(g.vc, 1)} % H`, `Мэдрэгдэх ташаа ${nf(g.pw, 1)} см`];
      ln.forEach((s, i) => txt(c, s, 440, 330 + i * 44, { f: F(22, 700), c: "#1e293b", mw: W - 450 }));
      txt(c, "Загварын эскиз — 9 толгой", 440, H - 40, { f: F(20, 800), c: "#64748b", mw: W - 450 });
    });
  }
  function chart(g) {
    const bw = [], gw = []; for (let y = 4; y <= Lm.sh; y += 4) { const e = bodyEnv(bd, y); bw.push([y, +(2 * e.a).toFixed(1)]); }
    g.R.slice().reverse().forEach((r) => gw.push([+r.y.toFixed(1), +(2 * r.a).toFixed(1)])); X.plotSet(0, bw); X.plotSet(1, gw);
  }
  function all() { const q = cur(); G = calc(q); setRings(sg, G.R); paint(q, G); sketch(q, G); chart(G); lbl.set(`Силуэт ${G.sil} · хуваалт ${G.p == null ? "—" : nf(G.p, 2)}`); }
  function rowOf(name, g) { X.row([name, +nf(g.Ws, 1), +nf(g.Wm, 1), +nf(g.Hm, 1), +nf(g.r1, 2), +nf(g.r2, 2), g.p == null ? "—" : +nf(g.p, 3), `${g.vc >= 0 ? "+" : ""}${nf(g.vc, 1)} %`, g.sil]); }
  function verdict() {
    const b = BR[P.brief] || BR.eve, q = cur(), g = G, ck = [[`силуэт ${b.sil}`, g.sil === b.sil], [`урт ${b.len.join("/")}`, b.len.includes(q.len)]];
    if (b.div) ck.push([b.div === "phi" ? "алтан хуваалт (|p − 0.382 эсвэл 0.618| < 0.03)" : "1/3 хуваалт", g.div === b.div]);
    if (b.focal) ck.push([`онцлох цэг — ${b.focal === "waist" ? "бүсэлхий" : "мөр"}`, q.focal === b.focal]);
    if (b.line) ck.push([b.line === "vert" ? "босоо шугам" : "хэвтээ хэрчлэг", q.line === b.line]);
    if (b.wl) ck.push(["empire бүсэлхий", q.wl === b.wl]);
    ck.push(["харааны төв бүсэлхийгээс дээш (уртасгах нөлөө)", g.vc > 0]);
    const n = ck.filter((c) => c[1]).length;
    X.result(`<b>${b.n}: ${n}/${ck.length}.</b> ` + ck.map(([t, ok]) => `${mark(ok)} ${t}`).join("; ") + `. Силуэт ${SILN[g.sil]}, хормой/мөр ${nf(g.r1, 2)}, бүсэлхийн тодрол ${nf(g.r2, 2)}.`);
    return n;
  }

  const I = {
    title: "Загварын эскиз: силуэтийн ангилал, пропорцын шугам, харааны төв ба дизайны элемент",
    goal: "Нэг даашинзыг 1:2 манекен ба 9 толгойн эскиз дээр зохиож, <b>силуэтийг (A, H, X, V, O)</b> мөр, бүсэлхий, хормойн урд талын өргөний харьцаагаар ангилах; бүсэлхий/өнгөний хуваалтын шугамаар <b>пропорц</b>ыг (алтан харьцаа 0.382/0.618, 1/3 дүрэм, 1:1) үнэлэх; өнгөний хуваалт, шугамын чиглэл ба онцлох цэгээр <b>харааны жингийн төв</b>ийг тооцож брифийн шаардлагатай тулгах.",
    kit: ["1:2 масштабтай манекен", "Загварын эскизийн самбар (9 толгойн croquis)", "Хэмжих тууз, өнцөгт шугам", "Өнгөний хуваалтын даавууны дээж", "Дизайны бриф"],
    theory: "<p><b>Силуэт:</b> урд талын өргөн — мөр W<sub>s</sub>, бүсэлхийн бүсийн хамгийн нарийн W<sub>m</sub>, хормой W<sub>h</sub>. r₁ = W<sub>h</sub>/W<sub>s</sub>, r₂ = W<sub>m</sub>/min(W<sub>s</sub>, W<sub>h</sub>). O: дунд хэсэг мөр/хормойноос 6 %-иас илүү өргөн; V: r₁ ≤ 0.8; X: r₂ &lt; 0.8 ба r₁ &lt; 1.6; A: r₁ ≥ 1.3; бусад — H (сургалтын босго).</p>" +
      "<p><b>Пропорц:</b> мөрнөөс хормой хүртэлх урт L-ийг хуваах шугамын (бүсэлхийн оёдол эсвэл өнгөний хил) дээд хэсгийн эзлэх хувь p. Алтан харьцаа: p = 1/φ² ≈ 0.382 эсвэл 1/φ ≈ 0.618 (φ = (1 + √5)/2); «1/3 дүрэм»: 0.333/0.667; p ≈ 0.5 — тэнцүү хуваалт нь харааны хувьд монотон.</p>" +
      "<p><b>Харааны жингийн төв:</b> y<sub>v</sub> = Σ A<sub>i</sub>·c<sub>i</sub>·y<sub>i</sub> / Σ A<sub>i</sub>·c<sub>i</sub>, c<sub>i</sub> — хэсгийн гэрэлтэлтийн дэвсгэрээс ялгарах тодрол, онцлох цэг нийт жингийн 15 %. Бүсэлхийгээс дээш бол дүрс уртасч харагдана. <b>Шугамын хуурмаг:</b> хэвтээ судал дүрсийг ~4 % нарийн (Хельмгольц; Thompson, Mikellidou 2011), босоо ~3 % өргөн харагдуулна; ялгаатай хажуугийн хавтас (panel) мэдрэгдэх өргөнийг ~18 % багасгана — сургалтын утга.</p>",
    safety: "Манекен дээр зүү, хайч хэрэглэхдээ зүүний дэрэнд хадгалж, хурц үзүүрийг өөрөөсөө зайтай барина; удаан зурахад нуруу, бугуйн байрлалыг сольж, 45–60 минут тутам завсарлана; эскизийн маркер, спрейг агааржуулалттай өрөөнд хэрэглэнэ.",
    steps: ["Брифийг сонгож шаардлагыг унш", "Мөрний өргөн, бүсэлхийн шугам, зай, хормойн тойргоор силуэт үүсгэ", "Урт ба өнгөний хуваалтаар пропорцын хуваалтыг (p) тааруул", "Шугамын чиглэл, онцлох цэгийг сонгож харааны төвийг шалга", "Таван үндсэн силуэтийг харьцуулж хүснэгтэд бүртгэ", "Брифээр шалгаж оноо ав"],
    params: [
      { k: "brief", n: "Бриф", opts: [["eve", "Оройн даашинз (X, алтан хуваалт)"], ["work", "Ажлын даашинз (H, босоо, 1/3)"], ["street", "Гудамжны загвар (V, богино)"], ["summer", "Зуны даашинз (A, empire)"]], v: "eve" },
      { k: "shw", n: "Мөрний өргөн (биеийнхээс)", u: "%", min: 90, max: 130, step: 1, v: 100 },
      { k: "wl", n: "Бүсэлхийн шугам", opts: [["natural", "Байгалийн"], ["empire", "Empire (цээжний доор)"], ["drop", "Намсгасан (ташаанд)"], ["none", "Оёдолгүй (шулуун)"]], v: "natural" },
      { k: "wfit", n: "Бүсэлхийн зай / эзлэхүүн", u: "см", min: 0, max: 30, step: 1, v: 4 },
      { k: "hem", n: "Хормойн тойрог", u: "см", min: 80, max: 300, step: 5, v: 150 },
      { k: "len", n: "Урт", opts: [["mini", "Мини (гуяны дунд)"], ["knee", "Өвдөг"], ["midi", "Миди (шилбэний дунд)"], ["maxi", "Макси (шагай)"]], v: "knee" },
      { k: "blk", n: "Өнгөний хуваалт", opts: [["mono", "Нэг өнгө"], ["two", "Дээд цайвар / доод бараан"], ["panel", "Хажуугийн тодотгол хавтас"]], v: "mono" },
      { k: "line", n: "Шугамын чиглэл", opts: [["none", "Шугамгүй"], ["vert", "Босоо (принцесс оёдол)"], ["horiz", "Хэвтээ хэрчлэг"], ["diag", "Диагональ"]], v: "none" },
      { k: "focal", n: "Онцлох цэг", opts: [["waist", "Бүсэлхий (бүс)"], ["neck", "Хүзүүвч"], ["shoulder", "Мөр"], ["hem", "Хормой"]], v: "waist" },
    ],
    actions: [{ k: "rec", n: "Эскизийг бүртгэх", pri: true, icon: "rec" }, { k: "cmp", n: "5 силуэт харьцуулах", icon: "search" }, { k: "chk", n: "Брифээр шалгах", icon: "check" }],
    chart: { x: "Өндөр (шалнаас), см", y: "Урд талын өргөн, см", type: "line", series: [{ n: "Бие (их бие, хөл)", c: "#94a3b8" }, { n: "Хувцасны силуэт", c: "#e11d48" }], xr: [0, 150] },
    cols: ["Хувилбар", "Мөр, см", "Бүсэлхий, см", "Хормой, см", "Хормой/мөр", "Бүсэлхий/нарийн", "Хуваалт p", "Харааны төв", "Силуэт"],
    view: { pos: [0.6, 5.6, 14.5], target: [0.4, 4.2, 0] },
    reset() { all(); X.result(null); },
    onParam(k) { all(); if (k === "brief") X.step(0); else if (["shw", "wl", "wfit", "hem"].includes(k)) X.step(1); else if (k === "len" || k === "blk") X.step(2); else X.step(3); },
    onAction(k) {
      if (k === "rec") { rowOf("Одоогийн эскиз", G); X.step(1); X.step(2); X.note(`Силуэт ${SILN[G.sil]}; хуваалт ${G.p == null ? "байхгүй" : nf(G.p, 3)} (${G.div === "phi" ? "алтан харьцаа" : G.div === "third" ? "1/3" : G.div === "half" ? "1:1 — монотон" : "чөлөөт"})`); }
      else if (k === "cmp") { const q0 = cur(); for (const s of ["A", "H", "X", "V", "O"]) { const g = calc({ ...q0, ...PRE[s] }); rowOf(`Жишиг ${s}`, g); } X.step(4); X.note("Жишиг тохиргоонуудын ангилал хүснэгтэд — ангиллын босгыг ажигла"); }
      else if (k === "chk") { const n = verdict(); X.step(5); if (n) X.step(3); }
    },
    read() { return G ? [["Силуэт", SILN[G.sil]], ["Хормой/мөр r₁", nf(G.r1, 2)], ["Бүсэлхий r₂", nf(G.r2, 2)], ["Хуваалт p", G.p == null ? "—" : nf(G.p, 3)], ["Харааны төв", nf(G.vc, 1), "% H"]] : []; },
    busy: () => false,
    snap: () => ({}),
    load() {},
    dispose() { disposeAll(list); },
  };
  return I;
};

/* ======================= pattern — суурь эсгүүрийг загвар руу: сэжүүр шилжүүлэх (pivot), хуваах, хуниас ======================= */
M.pattern = (X) => {
  const P = X.p, list = [], BP = [9.5, 25.5], AF = 16 * RAD, SC = 0.1, X0 = -1.6, Z0 = 2.35, YP = 0.035;
  const rotP = (p, a) => { const c = Math.cos(a), s = Math.sin(a), dx = p[0] - BP[0], dy = p[1] - BP[1]; return [BP[0] + dx * c - dy * s, BP[1] + dx * s + dy * c, p[2]]; };
  const A0 = [13.05, 43.22, "shoulder"], B0 = rotP(A0, -AF);
  const SN = { shoulder: "Мөр", neck: "Хүзүүвч", cf: "Урд төв", waist: "Бүсэлхий", side: "Хажуу оёдол", french: "Франц (хажуу доод)", arm: "Ханцуйн нүх" };
  const LOC = { neck: [5.5, 38.6], cf: [0, 25.5], waist: [9.5, 0.2], french: [22.4, 4.5], side: [23.7, 17], arm: [20.4, 31.5] };
  const SBR = { shoulder: 3, neck: 3.5, cf: 2.5, waist: 2, french: 3, side: 3, arm: 3 };   // сэжүүрийн үзүүрийн BP-ээс зай, см — сургалтын
  const BRF = { side: { n: "Хажуугийн цээжний сэжүүртэй цамц", loc: "side", conv: "dart" }, french: { n: "Франц сэжүүртэй даашинз", loc: "french", conv: "dart" },
    neckg: { n: "Хүзүүвчинд хуниастай цамц", loc: "neck", conv: "gathers" }, split: { n: "Бүсэлхий ба мөрний хоёр сэжүүр (50/50)", loc: "waist", split: 50, conv: "dart" } };
  // эсгүүрийн гинж: A (мөрний сэжүүрийн хүзүүний хөл) → хүзүүвч → урд төв → бүсэлхий → хажуу → ханцуйн нүх → мөрний үзүүр → B
  function dens(pts, curve, tag, out) {
    const n = pts.length;
    for (let i = 0; i < n - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)], m = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.5));
      for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, f = (d) => curve ? 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3) : lerp(p1[d], p2[d], t); out.push([f(0), f(1), tag]); } }
  }
  const CH = [];
  [["shoulder", [A0, [7.5, 44]], 0], ["neck", [[7.5, 44], [7.0, 41.0], [5.5, 38.6], [3.0, 37.2], [0, 36.8]], 1], ["cf", [[0, 36.8], [0, 0]], 0], ["waist", [[0, 0], [11, 0.3], [22, 1.2]], 1],
    ["side", [[22, 1.2], [24.5, 21.8]], 0], ["arm", [[24.5, 21.8], [22.2, 23.4], [20.6, 27], [20.4, 31.5], [21.4, 36], [23, 39.6]], 1], ["shoulder", [[23, 39.6], B0], 0]].forEach(([t, pts, cv]) => dens(pts, cv, t, CH));
  CH.push([B0[0], B0[1], "shoulder"]);
  const SS = [0]; for (let i = 1; i < CH.length; i++) SS.push(SS[i - 1] + Math.hypot(CH[i][0] - CH[i - 1][0], CH[i][1] - CH[i - 1][1]));
  const LT = SS[SS.length - 1];
  const ptAt = (s) => { let k = 0; while (k < CH.length - 2 && SS[k + 1] < s) k++; const t = clamp((s - SS[k]) / ((SS[k + 1] - SS[k]) || 1), 0, 1); return [lerp(CH[k][0], CH[k + 1][0], t), lerp(CH[k][1], CH[k + 1][1], t), CH[k][2]]; };
  const sNear = (q) => { let b = 0, bd = 1e9; CH.forEach((c, i) => { const d = Math.hypot(c[0] - q[0], c[1] - q[1]); if (d < bd) { bd = d; b = i; } }); return SS[b]; };
  const sOf = {}; for (const k in LOC) sOf[k] = sNear(LOC[k]); const sCF = sNear([0, 0]);
  const seamLen = (pcs) => { const o = {}; for (const pc of pcs) for (let i = 0; i < pc.length - 1; i++) o[pc[i][2]] = (o[pc[i][2]] || 0) + Math.hypot(pc[i + 1][0] - pc[i][0], pc[i + 1][1] - pc[i][1]); return o; };
  const area = (pcs) => { let A = 0; for (const pc of pcs) { const q = [BP, ...pc]; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; A += a[0] * b[1] - b[0] * a[1]; } } return Math.abs(A / 2); };

  function cfgOf(q) {
    const d = []; if (q.loc !== "shoulder") d.push({ k: q.loc, a: AF * (q.loc2 === "none" || q.loc2 === "shoulder" ? q.split / 100 : q.split / 100) });
    if (q.loc2 !== "none" && q.loc2 !== "shoulder" && q.loc2 !== q.loc) d.push({ k: q.loc2, a: AF * (1 - q.split / 100) });
    if (q.loc === "shoulder" && d.length) d[0].a = AF * (1 - q.split / 100);
    d.forEach((o) => (o.s = sOf[o.k])); d.sort((a, b) => a.s - b.s); return d;
  }
  function gen(darts, u, conv, sb) {
    const m = darts.length, cuts = [0, ...darts.map((o) => o.s), LT], R = [0]; for (let k = 0; k < m; k++) R.push(R[k] + darts[k].a * u);
    let jc = 0; for (let j = 0; j <= m; j++) if (sCF >= cuts[j] && sCF <= cuts[j + 1]) jc = j;
    const pcs = []; for (let j = 0; j <= m; j++) { const pts = [ptAt(cuts[j])]; for (let i = 0; i < CH.length; i++) if (SS[i] > cuts[j] + 1e-6 && SS[i] < cuts[j + 1] - 1e-6) pts.push(CH[i]); pts.push(ptAt(cuts[j + 1])); pcs.push(pts.map((p) => rotP(p, R[j] - R[jc]))); }
    const apex = (qa, qb, ang, sbb) => { const mx = (qa[0] + qb[0]) / 2, my = (qa[1] + qb[1]) / 2, dx = mx - BP[0], dy = my - BP[1], Lx = Math.hypot(dx, dy) || 1, f = clamp(ang / (2 * RAD), 0, 1); return [lerp(mx, BP[0] + dx / Lx * sbb, f), lerp(my, BP[1] + dy / Lx * sbb, f), "dart"]; };
    const poly = [], dl = [];
    for (let j = 0; j <= m; j++) { for (const p of pcs[j]) poly.push(p);
      if (j < m) { const qa = pcs[j][pcs[j].length - 1], qb = pcs[j + 1][0], ang = darts[j].a * u, k = darts[j].k; if (conv === "gathers") dl.push({ k, g: true, qa, qb, ang, s: darts[j].s }); else { const ap = apex(qa, qb, ang, sb); poly.push(ap); dl.push({ k, qa, qb, ap, ang, s: darts[j].s }); } } }
    const qa = pcs[m][pcs[m].length - 1], qb = pcs[0][0], rem = Math.max(0, AF - R[m]), ap = apex(qa, qb, rem, SBR.shoulder); poly.push(ap); dl.push({ k: "shoulder", qa, qb, ap, ang: rem, s: 0, base: true });
    return { pcs, poly, dl };
  }

  /* ---- 3D: эсгүүрийн дэвсгэр (1 см тор), цаас (BufferGeometry — анимацид зөвхөн байрлал), шугам, BP зүү, жин ---- */
  const [mcv, mc] = canvas(512, 512), mtex = ctex(mcv); list.push(mtex);
  mc.fillStyle = "#14532d"; mc.fillRect(0, 0, 512, 512);
  for (let i = 0; i <= 60; i++) { const v = i / 60 * 512; mc.strokeStyle = i % 10 ? (i % 5 ? "rgba(255,255,255,.18)" : "rgba(255,255,255,.35)") : "rgba(255,255,255,.7)"; mc.lineWidth = i % 10 ? 1 : 2; mc.beginPath(); mc.moveTo(v, 0); mc.lineTo(v, 512); mc.stroke(); mc.beginPath(); mc.moveTo(0, v); mc.lineTo(512, v); mc.stroke(); }
  mtex.needsUpdate = true;
  const matM = own(X, "#ffffff", { r: 0.9, map: mtex }); list.push(matM);
  const mat = X.box(6, 0.02, 6, matM); X.add(mat, X0 + 1.4, 0, Z0 - 2.4); X.tag(mat, "Эсгүүрийн дэвсгэр (1 см тор)");
  const pmat = own(X, "#f3e4c4", { r: 0.95, side: true }); list.push(pmat);
  const pg = new T.BufferGeometry(); let pgN = 0; list.push(pg);
  const paper = new T.Mesh(pg, pmat); paper.rotation.x = -Math.PI / 2; paper.position.set(X0, YP, Z0); paper.scale.setScalar(SC); X.g.add(paper); X.tag(paper, "Урд биеийн эсгүүр (B = 88 см, 1:1)");
  const W2 = (p) => [X0 + p[0] * SC, YP + 0.004, Z0 - p[1] * SC];
  const outl = pline(X, 600, "#0f172a"), ghost = pline(X, 400, "#94a3b8", null, { op: 0.8 }), dartL = pline(X, 64, "#dc2626", null, { seg: true }), gath = pline(X, 120, "#2563eb", null, { seg: true }), grain = pline(X, 6, "#1d4ed8", null, { seg: true });
  list.push(outl, ghost, dartL, gath, grain);
  ghost.set(CH.map(W2));
  grain.set([W2([4, 8]), W2([4, 30]), W2([4, 30]), W2([3.3, 28.5]), W2([4, 30]), W2([4.7, 28.5])]);
  const pin = new T.Group(); pin.add(X.cyl(0.012, 0.012, 0.3, "#cbd5e1", { m: 0.9 })); const ph = X.sphere(0.05, "#dc2626"); ph.position.y = 0.3; pin.add(ph); X.add(pin, ...W2(BP)); X.tag(pin, "BP (цээжний цэг) — эргүүлэх төв");
  [[-0.6, 1.6], [3.9, 1.0], [3.6, -2.6]].forEach(([x, z]) => { const w = X.cyl(0.32, 0.32, 0.16, "#475569", { m: 0.7, r: 0.3 }); X.add(w, X0 + x, 0.02, Z0 + z - 2.0); X.tag(w, "Эсгүүрийн жин"); });
  const sq = new T.Group(); sq.add(X.box(6.0, 0.02, 0.3, "#e5e7eb", { m: 0.8, r: 0.3 })); const sq2 = X.box(0.3, 0.02, 3.6, "#e5e7eb", { m: 0.8, r: 0.3 }); sq2.position.set(-2.85, 0, -1.65); sq.add(sq2); X.add(sq, X0 + 2.2, 0.025, Z0 + 0.7); X.tag(sq, "L хэлбэрийн дизайнерын шугам");
  const LB = [0, 1, 2].map(() => X.label("", [0, 0, 0]));

  /* ---- төлөв ---- */
  let cfg = [], conv = "dart", sb = 3, G = null, u = 1, anim = false;
  const base = gen([], 1, "dart", SBR.shoulder), L0 = seamLen(base.pcs), A0r = area(base.pcs);
  function rebuildGeo() {
    const g1 = gen(cfg, 1, conv, sb), n = g1.poly.length;
    const tri = T.ShapeUtils.triangulateShape(g1.poly.map((p) => new T.Vector2(p[0], p[1])), []), idx = []; tri.forEach((t) => idx.push(t[0], t[1], t[2]));
    if (n !== pgN) { pgN = n; pg.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)); const nn = new Float32Array(n * 3); for (let i = 0; i < n; i++) nn[i * 3 + 2] = 1; pg.setAttribute("normal", new T.BufferAttribute(nn, 3)); }
    pg.setIndex(idx);
  }
  function draw() {
    G = gen(cfg, u, conv, sb); const p = pg.attributes.position.array;
    G.poly.forEach((q, i) => { p[i * 3] = q[0]; p[i * 3 + 1] = q[1]; p[i * 3 + 2] = 0; }); pg.attributes.position.needsUpdate = true; pg.computeBoundingSphere();
    outl.set([...G.poly, G.poly[0]].map(W2));
    const dd = [], gg = [];
    G.dl.forEach((d) => { if (d.g) { const n = 8; for (let i = 1; i < n; i++) { const t = i / n, x = lerp(d.qa[0], d.qb[0], t), y = lerp(d.qa[1], d.qb[1], t), dx = BP[0] - x, dy = BP[1] - y, l = Math.hypot(dx, dy) || 1; gg.push(W2([x, y]), W2([x + dx / l * 0.9, y + dy / l * 0.9])); } } else if (d.ang > 0.3 * RAD) dd.push(W2(d.qa), W2(d.ap), W2(d.qb), W2(d.ap)); });
    dd.push(W2([BP[0] - 0.8, BP[1]]), W2([BP[0] + 0.8, BP[1]]), W2([BP[0], BP[1] - 0.8]), W2([BP[0], BP[1] + 0.8])); dartL.set(dd); gath.set(gg);
    const vis = G.dl.filter((d) => d.ang > 0.3 * RAD);
    LB.forEach((l, i) => { const d = vis[i]; l.show(!!d); if (d) { const q = W2([(d.qa[0] + d.qb[0]) / 2, (d.qa[1] + d.qb[1]) / 2]); l.pos = [q[0], q[1] + 0.25, q[2]]; l.set(`${SN[d.k]} ${nf(d.ang / RAD, 1)}°`); } });
  }
  const cur = () => ({ loc: P.loc, loc2: P.loc2, split: +P.split, conv: P.conv, sb: +P.sb });
  function apply(animate) { const q = cur(); cfg = cfgOf(q); conv = q.conv; sb = q.sb; rebuildGeo(); u = animate ? 0 : 1; anim = !!animate; draw(); chart(); }
  function chart() {
    const pts = []; for (let s = 0; s <= LT; s += 1) { const q = ptAt(s); pts.push([+s.toFixed(1), +(2 * Math.hypot(q[0] - BP[0], q[1] - BP[1]) * Math.sin(AF / 2)).toFixed(2)]); } X.plotSet(0, pts);
    const sp = []; cfg.forEach((d) => { const q = ptAt(d.s), w = 2 * Math.hypot(q[0] - BP[0], q[1] - BP[1]) * Math.sin(d.a / 2); sp.push([+d.s.toFixed(1), 0], [+d.s.toFixed(1), +w.toFixed(2)], [+d.s.toFixed(1), 0]); }); X.plotSet(1, sp);
  }
  function dartRows() {
    G.dl.forEach((d) => { if (d.ang < 0.3 * RAD && d.base) return; const q = ptAt(d.s), r = Math.hypot(q[0] - BP[0], q[1] - BP[1]), w = Math.hypot(d.qa[0] - d.qb[0], d.qa[1] - d.qb[1]), sbb = d.base ? SBR.shoulder : sb;
      X.row([d.g ? "Хуниас" : "Сэжүүр", SN[d.k], +nf(d.ang / RAD, 1), +nf(r, 2), +nf(w, 2), d.g ? `${nf(w, 1)} см хураана` : +nf(r - sbb, 2), d.g ? "—" : +nf(sbb, 1), w > 6 ? "ам > 6 см — хуваа" : Math.abs(sbb - SBR[d.k]) > 1 ? `зай ${SBR[d.k]}±1 см` : "хэвийн"]); });
  }
  function verdict() {
    const b = BRF[P.brief] || BRF.side, q = cur(), ck = [], L1 = seamLen(G.pcs), dA = Math.abs(area(G.pcs) - A0r);
    ck.push([`байрлал — ${SN[b.loc]}`, q.loc === b.loc || q.loc2 === b.loc]);
    ck.push([b.conv === "gathers" ? "хуниас болгосон" : "сэжүүр хэлбэрээр", q.conv === b.conv]);
    if (b.split) ck.push(["50/50 хуваалт, үлдсэн нь мөрөнд", Math.abs(q.split - 50) <= 5 && (q.loc2 === "none" || q.loc2 === "shoulder")]); else ck.push(["бүрэн шилжүүлсэн (мөрөнд үлдэгдэлгүй)", G.dl.find((d) => d.base).ang < 0.3 * RAD]);
    if (b.conv !== "gathers") ck.push([`үзүүрийн зай ${SBR[b.loc]}±1 см`, Math.abs(q.sb - SBR[b.loc]) <= 1]);
    ck.push(["сэжүүр бүрийн ам ≤ 6 см", G.dl.every((d) => Math.hypot(d.qa[0] - d.qb[0], d.qa[1] - d.qb[1]) <= 6)]);
    ck.push(["оёдлын урт ба талбай хадгалагдсан", Object.keys(L0).every((k) => Math.abs((L1[k] || 0) - L0[k]) < 0.05) && dA < 0.5]);
    ck.push(["эргүүлэлт дууссан", !anim && u >= 1]);
    const n = ck.filter((c) => c[1]).length; X.result(`<b>${b.n}: ${n}/${ck.length}.</b> ` + ck.map(([t, ok]) => `${mark(ok)} ${t}`).join("; ") + ".");
  }

  const I = {
    title: "Эсгүүрийн загварчлал: цээжний сэжүүрийг BP тойрон эргүүлж шилжүүлэх, хуваах, хуниас болгох",
    goal: "Мөрний сэжүүртэй урд биеийн суурь эсгүүрийг (B = 88 см, α = 16°) <b>эргүүлэх (pivot) аргаар</b> загварын шаардлагатай байрлал руу — хүзүүвч, урд төв, бүсэлхий, хажуу, франц, ханцуйн нүх — шилжүүлэх, <b>хоёр сэжүүрт хуваах</b>, <b>хуниас болгон задлах</b>; сэжүүрийн ам w = 2r·sin(α/2)-ийн байрлалаас хамаарлыг хэмжиж, оёдлын урт ба талбай хадгалагдахыг батлах.",
    kit: ["Урд биеийн суурь эсгүүр (картон)", "Эсгүүрийн цаас, харандаа", "BP зүү (ухуур)", "L хэлбэрийн дизайнерын шугам, муруй шугам", "Эсгүүрийн жин", "Эсгүүрийн дэвсгэр (1 см тор)"],
    theory: "<p><b>Эргүүлэх арга:</b> сэжүүр нь BP (цээжний цэг) оройтой конусын илүүдлийг хавтгайд буулгасан шаантаг. Шинэ байрлал Q-ээс BP хүртэл зүсээд Q ба хуучин сэжүүрийн хоорондох хэсгийг BP тойрон α өнцгөөр эргүүлэхэд хуучин сэжүүр хаагдаж, Q-д ижил α-тай сэжүүр нээгдэнэ. Эргүүлэлт уртыг хадгалах тул оёдлын урт, эсгүүрийн талбай өөрчлөгдөхгүй.</p>" +
      "<p><b>Сэжүүрийн ам:</b> w = 2r·sin(α/2), r = |BP − Q| — өнцөг ижил ч BP-ээс хол байрлалд (бүсэлхий, мөр) ам өргөн, ойрд (урд төв, хажуу) нарийн. Хоёр сэжүүрт хуваахад α₁ + α₂ = α. Сэжүүрийн үзүүрийг BP-ээс 2–3.5 см зайд зогсооно (сургалтын: бүсэлхий 2, урд төв 2.5, мөр/хажуу/франц/ханцуйн нүх 3, хүзүүвч 3.5 см); ам > 6 см бол хуваах нь зүйтэй.</p>" +
      "<p><b>Хуниас (задлах/дэлгэх):</b> сэжүүрийн оронд оёдлын шугамыг шулуунаар холбож нэмэгдсэн w уртыг хуниасаар хураана; хуниасны харьцаа = (оёдлын урт + w)/оёдлын урт.</p>",
    safety: "Ухуур, BP зүүг үзүүрээр нь өөрөөсөө зайтай барьж хэрэглэсний дараа дэрэнд хатгана; эсгүүрийн хутга (rotary cutter)-ны хамгаалалтыг үргэлж хааж, зүсэхдээ гараа ирний замаас гадуур байлгана; картон эсгүүрийг хайчлахдаа ширээн дээр тогтвортой дарна.",
    steps: ["Брифийг сонгож шаардлагатай сэжүүрийн байрлалыг тодорхойл", "Шинэ байрлал (ба хоёр дахь байрлал)-ыг сонгож BP тойрон эргүүл", "Хувааж эсвэл хуниас болгож хувирга", "Сэжүүрийн үзүүрийн зайг тохируул", "Сэжүүр, оёдлын уртыг хэмжиж хүснэгтэд бүртгэ", "Брифээр шалгаж оноо ав"],
    params: [
      { k: "brief", n: "Бриф", opts: [["side", "Хажуугийн сэжүүртэй цамц"], ["french", "Франц сэжүүртэй даашинз"], ["neckg", "Хүзүүвчинд хуниастай цамц"], ["split", "Бүсэлхий + мөр (50/50)"]], v: "side" },
      { k: "loc", n: "Шинэ байрлал", opts: Object.keys(SN).map((k) => [k, SN[k] + (k === "shoulder" ? " (анхны)" : "")]), v: "shoulder" },
      { k: "split", n: "Эхний байрлалд шилжүүлэх хувь", u: "%", min: 10, max: 100, step: 5, v: 100 },
      { k: "loc2", n: "Үлдэгдлийн байрлал", opts: [["none", "Мөрөнд үлдээх"], ...Object.keys(LOC).map((k) => [k, SN[k]])], v: "none" },
      { k: "conv", n: "Хэлбэр", opts: [["dart", "Сэжүүр"], ["gathers", "Хуниас (задлах)"]], v: "dart" },
      { k: "sb", n: "Сэжүүрийн үзүүр BP-ээс", u: "см", min: 0, max: 5, step: 0.5, v: 3 },
    ],
    actions: [{ k: "pivot", n: "Эргүүлж шилжүүлэх", pri: true, icon: "play" }, { k: "meas", n: "Сэжүүр ба оёдол хэмжих", icon: "rec" }, { k: "cmp", n: "Бүх байрлалыг харьцуулах", icon: "search" }, { k: "chk", n: "Брифээр шалгах", icon: "check" }],
    chart: { x: "Эсгүүрийн хүрээгээр зай (мөрний сэжүүрээс), см", y: "Сэжүүрийн ам w (α = 16°), см", type: "line", series: [{ n: "w = 2r·sin(α/2) хүрээний дагуу", c: "#64748b" }, { n: "Сонгосон сэжүүр", c: "#dc2626" }] },
    cols: ["Хэсэг", "Байрлал", "Өнцөг, °", "Хөл r, см", "Ам w, см", "Урт, см", "Зай BP, см", "Тэмдэглэл"],
    view: { pos: [0.4, 6.4, 6.6], target: [0.0, 0, 0.6] },
    reset() { anim = false; apply(false); X.result(null); },
    onParam(k) { if (k === "brief") { X.step(0); return; } if (k === "sb") { sb = +P.sb; rebuildGeo(); draw(); X.step(3); return; } apply(true); X.step(k === "conv" || k === "split" || k === "loc2" ? 2 : 1); },
    onAction(k) {
      if (k === "pivot") { apply(true); X.step(1); }
      else if (k === "meas") { dartRows(); const L1 = seamLen(G.pcs); ["shoulder", "side", "waist", "neck", "arm", "cf"].forEach((s) => X.row(["Оёдол", SN[s] || s, "—", +nf(L0[s], 2), +nf(L1[s] || 0, 2), "—", "—", Math.abs((L1[s] || 0) - L0[s]) < 0.05 ? "урт хадгалагдсан" : "өөрчлөгдсөн"])); X.row(["Талбай", "Эсгүүр", "—", +nf(A0r, 1), +nf(area(G.pcs), 1), "см²", "—", "эргүүлэлт талбайг хадгална"]); X.step(4); }
      else if (k === "cmp") { for (const key of Object.keys(SN)) { const s = key === "shoulder" ? 0 : sOf[key], q = ptAt(s), r = Math.hypot(q[0] - BP[0], q[1] - BP[1]); X.row(["Жишиг", SN[key], 16, +nf(r, 2), +nf(2 * r * Math.sin(AF / 2), 2), +nf(r - SBR[key], 2), SBR[key], 2 * r * Math.sin(AF / 2) > 6 ? "ам өргөн" : "—"]); } X.note("Ижил 16°-ийн сэжүүрийн ам BP-ээс зайтай пропорциональ"); X.step(4); }
      else if (k === "chk") { verdict(); X.step(5); }
    },
    tick(dt) { if (!anim) return; u = Math.min(1, u + dt / 1.6); draw(); if (u >= 1) { anim = false; X.note("Эргүүлэлт дууслаа — оёдлын урт өөрчлөгдөөгүй"); } },
    read() { if (!G) return []; const v = G.dl.filter((d) => d.ang > 0.3 * RAD); return [["Сэжүүрийн тоо", v.length], ...v.slice(0, 3).map((d) => [SN[d.k], nf(Math.hypot(d.qa[0] - d.qb[0], d.qa[1] - d.qb[1]), 2), d.g ? "см хуниас" : "см ам"]), ["Эргүүлэлт", nf(u * 100, 0), "%"]]; },
    busy: () => anim,
    snap: () => ({ u }),
    load(s) { const v = nset(s && s.u, 0, 1, 1); if (Math.abs(v - u) > 0.05) { u = v; anim = u < 1; draw(); } },
    dispose() { disposeAll(list); },
  };
  return I;
};

/* ======================= drape — хормойн 3D унжилт: гулзайлт, ширхэгийн чиглэл, долгион, хормой тэгшлэх, эргэлт ======================= */
M.drape = (X) => {
  const P = X.p, list = [], bd = bodyOf({ H: 170, B: 88, W: 68, Hp: 94, can: CAN["8"] }), Lm = bd.Lm, NR = 13, low = isLow();
  const CUTS = { circle: { n: "Бүтэн дугуй (360°)", k: 1, ns: low ? 84 : 112 }, half: { n: "Хагас дугуй (180°)", k: 0.5, ns: low ? 72 : 88 }, quarter: { n: "А хэлбэр (90°)", k: 0.25, ns: 64 } };
  const DK = ["chiffon", "crepe", "satin", "jersey", "poplin", "linen", "gabardine", "denim"], H = 1 / 480, NU = 0.2;
  const FX = -0.2, WG = bd.torso[6].C + 1;   // бүсэлхийн тууз: тойрог + 1 см зай
  /* ---- 3D: 1:2 хормойн манекен (бүсэлхий → ташааны доод), тулгуур, хормой ---- */
  const rig = new T.Group(); X.add(rig, FX, 0, 0);
  const form = new T.Group(); rig.add(form);
  const fg = ringGeo(10, 36), fmat = own(X, "#d6c7a8", { r: 0.85 }); setRings(fg, bd.torso.slice(1, 11)); list.push(fg, fmat);
  const fm = new T.Mesh(fg, fmat); fm.castShadow = true; fm.scale.setScalar(S2); form.add(fm); X.tag(fm, "Хувцасны манекен (1:2), бүсэлхий 68 см, ташаа 94 см");
  const cap = X.cyl(bd.torso[1].a * S2, bd.torso[1].a * S2, 0.25, "#a8a29e"); cap.position.y = bd.torso[1].y * S2; form.add(cap);
  const pole = X.cyl(0.08, 0.08, bd.torso[10].y * S2, "#334155", { m: 0.7, r: 0.3 }); form.add(pole);
  rig.add(X.cyl(1.0, 1.1, 0.08, "#1f2937", { m: 0.4 }));
  const band = X.cyl(bd.torso[6].a * S2 * 1.03, bd.torso[6].a * S2 * 1.03, 0.16, "#111827", { open: true, seg: 40 }); band.scale.z = bd.torso[6].b / bd.torso[6].a; band.position.y = bd.torso[6].y * S2 - 0.08; form.add(band);
  let cl = null, geo = null, mesh = null, tex = null, smat = null, hemL = pline(X, 130, "#e11d48", rig); hemL.ln.scale.setScalar(5); list.push(hemL);
  // биеийн мөргөлдөөний цагираг (м): бүсэлхий → алцаа
  const RG = bd.torso.slice(6, 11).map((r) => ({ y: r.y / 100, a: r.a / 100 + 0.004, b: r.b / 100 + 0.004, z: r.z / 100 })), yTop = RG[0].y, yBot = RG[RG.length - 1].y;
  let seed = 1234, trim = null, NS = 64, sec = 0, calm = 0, settled = false, th = 0, om = 0, spin = false, wx = null, wz = null, last = null, prev = null, tsim = 0, cosT = 1, sinT = 0, phi0 = [];
  const fab = () => FAB[P.fab] || FAB.crepe, cut = () => CUTS[P.cut] || CUTS.half;
  // ортотроп сунжралт: 1/E(θ) = cos⁴θ/E₁ + sin⁴θ/E₂ + (κ/G − 2ν/E₁)·sin²θ·cos²θ, κ — мөлхөлтийн коэффициент
  const creep = () => 1 + 0.6 * Math.log10(1 + +P.hang);
  const Eth = (f, t) => { const c2 = Math.cos(t) ** 2, s2 = Math.sin(t) ** 2; return 1 / (c2 * c2 / f.E[0] + s2 * s2 / f.E[1] + (creep() / gfG(f.G) - 2 * NU / f.E[0]) * s2 * c2); };
  function coll(p) {
    for (let k = 0, q = 0; k < cl.np; k++, q += 3) {
      if (p[q + 1] < 0.003) p[q + 1] = 0.003;
      const y = p[q + 1]; if (y > yTop + 0.01 || y < yBot) continue;
      let j = 0; while (j < RG.length - 2 && y < RG[j + 1].y) j++; const r0 = RG[j], r1 = RG[j + 1], t = clamp((r0.y - y) / ((r0.y - r1.y) || 1), 0, 1);
      const a = lerp(r0.a, r1.a, t), b = lerp(r0.b, r1.b, t), zc = lerp(r0.z, r1.z, t), xf = p[q] * cosT - p[q + 2] * sinT, zf = p[q] * sinT + p[q + 2] * cosT, u = xf / a, v = (zf - zc) / b, d2 = u * u + v * v;
      if (d2 < 1 && d2 > 1e-8) { const s = 1 / Math.sqrt(d2), nx = xf * s, nz = zc + (zf - zc) * s; p[q] = nx * cosT + nz * sinT; p[q + 2] = -nx * sinT + nz * cosT; }
    }
  }
  function build() {
    const f = fab(), c = cut(), L = +P.len / 100, Phi = TAU * c.k, rw = WG / 100 / Phi, rh = rw + L, ad = f.gsm / 1000; NS = c.ns;
    const rho = Array.from({ length: NR }, (_, j) => rw + L * j / (NR - 1)), th0 = -Phi / 2 + (P.grain === "bias" ? Math.PI / 4 : 0);
    const eps = (j, t) => { const rm = (rho[j] + rho[j + 1]) / 2; return ad * 9.81 * (rh * rh - rm * rm) / (2 * rm) / Eth(f, t); };
    cl = polarCloth({ rho, NS, Phi, gsm: f.gsm, B: (t) => gfB(f.B[0] * Math.cos(t) ** 2 + f.B[1] * Math.sin(t) ** 2), G: gfG(f.G), pin: (j) => j === 0, eps, wrap: true, th0 });
    if (trim) for (let i = 0; i < NS; i++) { const m = cl.DR.length; for (let q = 0; q < m; q++) if (cl.DI[q * 2] === cl.id(NR - 2, i) && cl.DI[q * 2 + 1] === cl.id(NR - 1, i)) cl.DR[q] = Math.max(cl.DR[q] * 0.3, cl.DR[q] - (trim[i] || 0)); }
    const beta = Math.asin(Math.min(1, Phi / TAU)), yw = bd.torso[6].y / 100, yA = yw + rw * Math.cos(beta), r = rng(seed), aw = bd.torso[6].a / 100 * 1.01, bw = bd.torso[6].b / 100 * 1.01;
    wx = new Float32Array(NS); wz = new Float32Array(NS); phi0 = [];
    for (let i = 0; i < NS; i++) { const ph = Math.PI + i / NS * TAU; phi0.push(ph); wx[i] = aw * Math.sin(ph); wz[i] = bw * Math.cos(ph); }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const q = cl.id(j, i) * 3, R = rho[j] * Math.sin(beta); cl.x[q] = j ? R * Math.sin(phi0[i]) + (r() - 0.5) * 0.004 : wx[i]; cl.x[q + 1] = j ? yA - rho[j] * Math.cos(beta) : yw; cl.x[q + 2] = j ? R * Math.cos(phi0[i]) + (r() - 0.5) * 0.004 : wz[i]; }
    cl.derot = 0;
    if (mesh) { rig.remove(mesh); geo.dispose(); }
    geo = polarMesh(NR, NS); if (!smat) { tex = weaveTex(X, f.col, f.wv); smat = own(X, "#ffffff", { r: f.wv === "satin" ? 0.35 : 0.85, side: true, map: tex }); }
    mesh = new T.Mesh(geo, smat); mesh.scale.setScalar(5); mesh.castShadow = true; rig.add(mesh); X.tag(mesh, "Хормой (XPBD бөөмсийн загвар)");
    sec = 0; calm = 0; settled = false; tsim = 0; geo.sync(cl); hem();
    // тооцоолсон хазгай сунжралт: Δ(θ) = Σ ε_j(θ)·Δρ
    let mn = 1e9, mx = -1e9; for (let i = 0; i < 36; i++) { const t = i / 36 * TAU; let d = 0; for (let j = 0; j < NR - 1; j++) d += eps(j, t) * (rho[j + 1] - rho[j]); mn = Math.min(mn, d); mx = Math.max(mx, d); }
    biasMM = (mx - mn) * 1000; eMin = mn * 1000;
  }
  let biasMM = 0, eMin = 0;
  function retex() { const f = fab(); if (tex) tex.dispose(); tex = weaveTex(X, f.col, f.wv); if (smat) { smat.map = tex; smat.roughness = f.wv === "satin" ? 0.35 : 0.85; smat.needsUpdate = true; } }
  function hem() { const pts = []; for (let i = 0; i <= NS; i++) { const q = cl.id(NR - 1, i % NS) * 3; pts.push([cl.x[q], cl.x[q + 1], cl.x[q + 2]]); } hemL.set(pts); }
  // хормойн хэмжилт: долгионы тоо (радиусын оргил, ≥ 1 см тодрол), дундаж радиус, өндрийн хэлбэлзэл
  function measure() {
    const r = [], y = [], an = []; for (let i = 0; i < NS; i++) { const q = cl.id(NR - 1, i) * 3; r.push(Math.hypot(cl.x[q], cl.x[q + 2])); y.push(cl.x[q + 1]); an.push(((Math.atan2(cl.x[q], cl.x[q + 2]) / RAD) + 360) % 360); }
    const valley = (i, d) => { let k = i; for (let s = 0; s < NS / 2; s++) { const nx = (k + d + NS) % NS; if (r[nx] > r[k] + 1e-6) break; k = nx; } return r[k]; };
    let n = 0; for (let i = 0; i < NS; i++) { const a = r[(i - 1 + NS) % NS], b = r[i], c = r[(i + 1) % NS]; if (b > a && b >= c && b - Math.max(valley(i, -1), valley(i, 1)) > 0.01) n++; }
    const Rm = r.reduce((s, v) => s + v, 0) / NS, ym = y.reduce((s, v) => s + v, 0) / NS, yr = Math.max(...y) - Math.min(...y), hip = bd.torso[8], ang = Math.atan2(Rm - hip.a / 100, hip.y / 100 - ym) / RAD;
    return { n, Rm, ym, yr, ang, ymin: Math.min(...y), pts: an.map((a, i) => [+a.toFixed(1), +(y[i] * 100).toFixed(2)]).sort((p, q) => p[0] - q[0]), y };
  }
  function rowOf(st) { const f = fab(), m = last; if (!m) return; X.row([f.n, cut().n.split(" (")[0], P.grain === "bias" ? "Хазгай" : "Шулуун", +nf(bendLen(f), 2), m.n, +nf(m.Rm * 100, 1), +nf(m.yr * 1000, 0), +nf(biasMM, 1), st]); }

  const I = {
    title: "3D хувцас загварчлал: даавууны гулзайлт, ширхэгийн чиглэл → хормойн унжилт, долгион ба хазгай сунжралт",
    goal: "Дугуй, хагас дугуй, А хэлбэрийн хормойг 1:2 манекен дээр <b>XPBD бөөмсийн загвар</b>аар унжуулж даавууны <b>гулзайлтын хатуулаг B</b> (KES-FB2), <b>шилжилтийн хатуулаг G</b>, жин, <b>ширхэгийн чиглэл</b>ийн нөлөөг долгионы (flare) тоо, хормойн радиус ба хормойн өндрийн хэлбэлзлээр хэмжих; хазгай ширхэгийн мөлхөлтийн сунжралтыг тооцож хормойг тэгшлэх; эргэх хөдөлгөөнд хормойн дэлгэрэлтийг ажиглах.",
    kit: ["1:2 хувцасны манекен (бүсэлхий 68, ташаа 94 см)", "Даавууны дээж (KES-F утгатай)", "Хормой тэгшлэгч (hem marker)", "Тохируулгат эргэдэг тавцан", "Хэмжих тууз, шугам"],
    theory: "<p><b>Загвар:</b> хавтгай эсгүүрийн цагираг (дотор радиус r<sub>w</sub> = W/Φ, Φ = 2π·k) торыг бөөмсөөр илэрхийлж, XPBD-ээр (Macklin 2016) Δt = 1/480 с алхамтай шийднэ: зай (сунахгүй, урьдчилсан суналттай), шилжилт α = l²/(2G·A), гулзайлт C = x<sub>i−1</sub> + x<sub>i+1</sub> − 2x<sub>i</sub>, α = h³/(B·w). B: 1 gf·см²/см = 9.81·10⁻⁵ Н·м; G: 1 gf/см·° = 56.2 Н/м·рад. Пирсийн гулзайлтын урт c = (B/W)<sup>1/3</sup>.</p>" +
      "<p><b>Ширхэгийн чиглэл:</b> ортотроп хуудасны сунах модуль 1/E(θ) = cos⁴θ/E₁ + sin⁴θ/E₂ + (κ/G − 2ν/E₁)·sin²θ·cos²θ; 45° (хазгай)-д E хамгийн бага. Хормойн радиал туузын суналт T(ρ) = m<sub>a</sub>·g·(r<sub>h</sub>² − ρ²)/(2ρ) → ε = T/E(θ) → хормой хазгай хэсэгт сунжирна. κ = 1 + 0.6·lg(1 + t) — өлгөх хугацааны мөлхөлтийн сургалтын коэффициент.</p>" +
      "<p><b>Унжилт:</b> хэт илүүдэл тойрог (дугуй хормойн хормой 2π·r<sub>h</sub>) гулзайж долгион үүсгэнэ — B бага (шифон) бол олон жижиг, B их (жинс) бол цөөн том долгион, хормойн радиус их. Хормойг тэгшлэхдээ шалнаас тогтмол өндрөөр тэмдэглэж илүүдлийг тайрна. Эргэлтэд төвөөс зугтах хүч m·ω²·r хормойг өргөнө.</p>",
    safety: "Манекенийг эргүүлэх тавцангийн хурдыг аажмаар нэмж, ойр зогсохгүй; даавууг зүүгээр тогтоохдоо зүүний үзүүрийг дотогш харуулна; хормой тэгшлэх үед шохой/шүршигч тэмдэглэгээг амьсгалын замаас холуур хэрэглэнэ; уурын индүүгээр хэлбэржүүлэхдээ халуун уураас гараа хамгаална.",
    steps: ["Даавуу, хормойн хэлбэр, ширхэгийн чиглэлийг сонго", "Хормойг өлгөж унжилт тогтворжихыг хүлээ", "Долгион, хормойн радиус ба өндрийн хэлбэлзлийг хэмж", "Шулуун ба хазгай ширхэг, өлгөх хугацааг харьцуул", "Хормойг тэгшилж дахин өлгө", "Эргүүлж хормойн дэлгэрэлтийг ажигла"],
    params: [
      { k: "fab", n: "Даавуу", opts: DK.map((k) => [k, FAB[k].n]), v: "crepe" },
      { k: "cut", n: "Хормойн хэлбэр", opts: Object.keys(CUTS).map((k) => [k, CUTS[k].n]), v: "half" },
      { k: "grain", n: "Урд төв дэх ширхэг", opts: [["straight", "Шулуун (гол утас)"], ["bias", "Хазгай (45°)"]], v: "straight" },
      { k: "len", n: "Хормойн урт", u: "см", min: 40, max: 80, step: 5, v: 60 },
      { k: "hang", n: "Өлгөх хугацаа (мөлхөлт)", u: "ц", min: 0, max: 48, step: 1, v: 0 },
      { k: "rps", n: "Эргэлтийн хурд", u: "эрг/с", min: 0.2, max: 1.5, step: 0.1, v: 0.8 },
    ],
    actions: [{ k: "drop", n: "Дахин өлгөх", pri: true, icon: "play" }, { k: "meas", n: "Хэмжих", icon: "rec" }, { k: "level", n: "Хормой тэгшлэх", icon: "check" }, { k: "spin", n: "Эргүүлэх (дарж байх)", icon: "reset", hold: true }],
    chart: { x: "Хормойн байрлал (урд төвөөс), °", y: "Хормойн өндөр шалнаас, см", type: "line", series: [{ n: "Одоогийн унжилт", c: "#e11d48" }, { n: "Өмнөх унжилт", c: "#64748b" }], xr: [0, 360] },
    cols: ["Даавуу", "Хэлбэр", "Ширхэг", "c, см", "Долгион", "R хормой, см", "Хормойн зөрүү, мм", "Хазгай сунжралт, мм", "Төлөв"],
    view: { pos: [0.4, 5.2, 9.6], target: [-0.2, 3.0, 0] },
    reset() { trim = null; spin = false; om = 0; th = 0; cosT = 1; sinT = 0; form.rotation.y = 0; build(); X.result(null); },
    onParam(k) {
      if (k === "rps") return;
      if (k === "fab") retex();
      if (k === "fab" || k === "cut" || k === "grain" || k === "len" || k === "hang") { if (last) { prev = last; X.plotSet(1, prev.pts); } trim = null; build(); X.step(k === "grain" || k === "hang" ? 3 : 0); }
    },
    onAction(k, down) {
      if (k === "drop") { if (last) { prev = last; X.plotSet(1, prev.pts); } seed = (seed * 1103515245 + 12345) >>> 0 || 7; build(); X.step(1); }
      else if (k === "meas") { if (!settled) { X.note("Унжилт тогтворжоогүй байна — түр хүлээ"); return; } last = measure(); rowOf("хэмжсэн"); X.plotSet(0, last.pts); X.step(2); }
      else if (k === "level") {
        if (!settled) { X.note("Эхлээд унжилтыг тогтворжуул", true); return; }
        const m = measure(); trim = trim || new Float32Array(NS); for (let i = 0; i < NS; i++) trim[i] += m.y[i] - m.ymin;
        X.row([fab().n, cut().n.split(" (")[0], P.grain === "bias" ? "Хазгай" : "Шулуун", "—", "—", "—", +nf(m.yr * 1000, 0), "тайрах ≤ " + nf(m.yr * 1000, 0) + " мм", "тэгшилсэн"]);
        if (last) { prev = last; X.plotSet(1, prev.pts); } build(); X.step(4); X.note(`Хормойг шалнаас ${nf(m.ymin * 100, 1)} см өндрөөр тэмдэглэж тайрлаа — дахин өлгөж байна`);
      }
      else if (k === "spin") { spin = !!down; if (down) { cl.derot = null; settled = false; calm = 0; X.step(5); } }
    },
    tick(dt) {
      if (!cl) return;
      const tgt = spin ? +P.rps * TAU : 0; om += (tgt - om) * Math.min(1, dt * 1.5); if (!spin && Math.abs(om) < 0.03) { om = 0; if (cl.derot == null) { cl.derot = 0; settled = false; calm = 0; } }
      if (settled && !om) return;
      const ns = Math.min(low ? 4 : 8, Math.max(1, Math.ceil(Math.min(dt, 0.05) / H))); let v = 0;
      for (let s = 0; s < ns; s++) {
        th += om * H; cosT = Math.cos(th); sinT = Math.sin(th);
        for (let i = 0; i < NS; i++) { const q = cl.id(0, i) * 3; cl.x[q] = wx[i] * cosT + wz[i] * sinT; cl.x[q + 2] = -wx[i] * sinT + wz[i] * cosT; }
        v = cl.step(H, 4, 9.81, 0.016, coll); tsim += H;
      }
      form.rotation.y = th; geo.sync(cl); hem();
      if (om) { const m = measure(); last = m; return; }
      calm = v < 0.02 ? calm + ns * H : 0;
      if (calm > 0.4 || tsim > 6) { settled = true; last = measure(); X.plotSet(0, last.pts); rowOf("тогтворжсон"); X.step(1);
        const f = fab(); X.result(`<b>${f.n}, ${cut().n}:</b> c = ${nf(bendLen(f), 2)} см → ${last.n} долгион, хормойн радиус ${nf(last.Rm * 100, 1)} см, налуу ${nf(last.ang, 0)}°; хормойн өндрийн хэлбэлзэл ${nf(last.yr * 1000, 0)} мм, тооцоолсон хазгай сунжралт ${nf(biasMM, 1)} мм (${P.grain === "bias" ? "урд төв хазгай" : "урд төв шулуун"}, ${+P.hang} ц).`); }
    },
    read() { const m = last; return [["Даавуу", fab().n], ["Гулзайлтын урт c", nf(bendLen(fab()), 2), "см"], ["Долгион", m ? m.n : "—"], ["Хормойн радиус", m ? nf(m.Rm * 100, 1) : "—", "см"], ["Хормойн хэлбэлзэл", m ? nf(m.yr * 1000, 0) : "—", "мм"], ["Эргэлт", nf(om / TAU, 2), "эрг/с"], ["Төлөв", settled ? "тогтворжсон" : "унжиж байна"]]; },
    busy: () => !settled || !!om,
    snap: () => ({ seed, tr: trim ? Array.from(trim, (v) => +v.toFixed(4)) : null }),
    load(s) {
      if (!s) return; const sd = nset(s.seed, 1, 4294967295, seed) >>> 0, tr = Array.isArray(s.tr) && s.tr.length === NS ? Float32Array.from(s.tr.slice(0, 200), (v) => nset(v, 0, 0.3, 0)) : null;
      const same = sd === seed && ((!tr && !trim) || (tr && trim && tr.every((v, i) => Math.abs(v - trim[i]) < 1e-4)));
      if (!same) { seed = sd; trim = tr; build(); }
    },
    dispose() { if (geo) geo.dispose(); if (tex) tex.dispose(); if (smat) smat.dispose(); disposeAll(list); },
  };
  return I;
};

/* ======================= fabric — дизайнд материал сонгох: Кьюсикийн унжилт, KES-F гарт мэдрэгдэх, сонголтын матриц ======================= */
M.fabric = (X) => {
  const P = X.p, list = [], RHO = [0.07, 0.08, 0.09, 0.10, 0.11, 0.12, 0.13, 0.14, 0.15], NS = 72, NB = 72, Y0 = 0.12, HS = 1 / 600, K = 10, CX = -2.2;
  const AD = Math.PI * 0.09 ** 2, AD2 = Math.PI * 0.15 ** 2;
  const TG = {
    gown: { n: "Оройн урсгал даашинз", dc: [15, 40], hv: [3, 7, 4, 8], gsm: [30, 160], mr: 0 },
    blouse: { n: "Зуны цамц", dc: [30, 55], hv: [4, 7, 4, 6], gsm: [60, 140], mr: 5 },
    skirt: { n: "Хэлбэртэй А банзал", dc: [50, 80], hv: [6, 5, 5, 4], gsm: [150, 420], mr: 0 },
    jacket: { n: "Оёмол пиджак", dc: [60, 95], hv: [7, 5, 7, 3], gsm: [220, 480], mr: 0 },
  };
  const HVN = ["Koshi (хатуулаг)", "Numeri (гөлгөр)", "Fukurami (дүүрэн)", "Shinayakasa (уян зөөлөн)"];
  // KES-F үндсэн гарт мэдрэгдэх утга (сургалтын хялбаршуулсан регресс, KN-201 маягийн): HV = 5 + Σ Cᵢ·zᵢ, z — сангийн дундаж ба σ-аар стандартчилсан
  const ln = Math.log, Bm = (f) => (f.B[0] + f.B[1]) / 2, VAR = { lB: (f) => ln(Bm(f)), lG: (f) => ln(f.G), lW: (f) => ln(f.gsm), MIU: (f) => f.MIU, lS: (f) => ln(f.SMD), lT: (f) => ln(f.T), lWC: (f) => ln(f.WC), RC: (f) => f.RC };
  const ST = {}; for (const k in VAR) { const v = FKEYS.map((q) => VAR[k](FAB[q])), m = v.reduce((a, b) => a + b, 0) / v.length; ST[k] = [m, Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) || 1]; }
  const z = (f, k) => (VAR[k](f) - ST[k][0]) / ST[k][1];
  const hv = (f) => [5 + 1.6 * z(f, "lB") + 0.8 * z(f, "lG") + 0.4 * z(f, "lW"), 5 - 1.3 * z(f, "MIU") - 1.5 * z(f, "lS") - 0.4 * z(f, "lB"), 5 + 1.5 * z(f, "lT") + 1.0 * z(f, "lWC") + 0.5 * z(f, "RC"), 5 - 1.5 * z(f, "lB") - 0.7 * z(f, "lG") + 0.3 * z(f, "lT")].map((v) => clamp(v, 0, 10));
  const thv = (h, t) => 5 * Math.exp(-h.reduce((s, v, i) => s + (v - t.hv[i]) ** 2, 0) / 50);

  /* ---- Кьюсикийн дээж: туйлын тор, тавцан r = 9 см (тогтоосон), дээж r = 15 см ---- */
  function specimen(fk, sd) {
    const f = FAB[fk], c = polarCloth({ rho: RHO, NS, Phi: TAU, gsm: f.gsm, B: (t) => gfB(f.B[0] * Math.cos(t) ** 2 + f.B[1] * Math.sin(t) ** 2), G: gfG(f.G), pin: (j) => j <= 2, wrap: true }), r = rng(sd);
    for (let j = 0; j < RHO.length; j++) for (let i = 0; i < NS; i++) { const q = c.id(j, i) * 3, ps = i * c.dps; c.x[q] = RHO[j] * Math.cos(ps); c.x[q + 1] = Y0 + (j > 2 ? (r() - 0.5) * 0.002 : 0); c.x[q + 2] = RHO[j] * Math.sin(ps); }
    c.derot = 0; c.t = 0; c.calm = 0; return c;
  }
  const collOf = (c) => (p) => { for (let k = 0, q = 0; k < c.np; k++, q += 3) { if (p[q + 1] < 0.002) p[q + 1] = 0.002; const rr = Math.hypot(p[q], p[q + 2]); if (rr < 0.0905 && p[q + 1] < Y0) { if (Y0 - p[q + 1] < 0.0905 - rr) p[q + 1] = Y0; else { const s = 0.0905 / (rr || 1e-6); p[q] *= s; p[q + 2] *= s; } } } };
  const rmax = new Float64Array(NB);
  function dcOf(c) {
    rmax.fill(0.09); for (let k = 0, q = 0; k < c.np; k++, q += 3) { const rr = Math.hypot(c.x[q], c.x[q + 2]), b = Math.floor(((Math.atan2(c.x[q + 2], c.x[q]) + TAU) % TAU) / TAU * NB) % NB; if (rr > rmax[b]) rmax[b] = rr; }
    let A = 0; for (let i = 0; i < NB; i++) A += 0.5 * rmax[i] ** 2 * TAU / NB;
    const ro = []; for (let i = 0; i < NS; i++) { const q = c.id(RHO.length - 1, i) * 3; ro.push(Math.hypot(c.x[q], c.x[q + 2])); }
    const valley = (i, d) => { let k = i; for (let s = 0; s < NS / 2; s++) { const nx = (k + d + NS) % NS; if (ro[nx] > ro[k] + 1e-6) break; k = nx; } return ro[k]; };
    let n = 0; for (let i = 0; i < NS; i++) { const a = ro[(i - 1 + NS) % NS], b = ro[i], d = ro[(i + 1) % NS]; if (b > a && b >= d && b - Math.max(valley(i, -1), valley(i, 1)) > 0.004) n++; }
    return { dc: clamp((A - AD) / (AD2 - AD) * 100, 0, 100), n, A };
  }
  const stepC = (c, n) => { let v = 0; const co = collOf(c); for (let s = 0; s < n; s++) { v = c.step(HS, 4, 9.81, 0.012, co); c.t += HS; } c.calm = v < 0.012 ? c.calm + n * HS : 0; return c.calm > 0.3 || c.t > 3.2; };

  /* ---- 3D: Кьюсикийн унжилт хэмжигч (1:1), сүүдрийн цагираг, дээжийн тавиур, KES самбар ---- */
  const dev = new T.Group(); X.add(dev, CX, 0, 0);
  dev.add(X.cyl(2.3, 2.4, 0.35, "#1f2937", { m: 0.3, r: 0.5 }));
  const [rcv, rc] = canvas(512, 512), rtex = ctex(rcv); list.push(rtex);
  rc.fillStyle = "#f8fafc"; rc.fillRect(0, 0, 512, 512); rc.strokeStyle = "#64748b"; rc.lineWidth = 2;
  for (const rr of [9, 12, 15]) { rc.beginPath(); rc.arc(256, 256, rr / 22 * 256, 0, TAU); rc.stroke(); }
  for (let a = 0; a < 36; a++) { const t = a / 36 * TAU; rc.beginPath(); rc.moveTo(256 + Math.cos(t) * 16 / 22 * 256, 256 + Math.sin(t) * 16 / 22 * 256); rc.lineTo(256 + Math.cos(t) * 21 / 22 * 256, 256 + Math.sin(t) * 21 / 22 * 256); rc.stroke(); }
  rtex.needsUpdate = true;
  const ringM = own(X, "#ffffff", { r: 0.9, map: rtex }); list.push(ringM);
  const paperR = new T.Mesh(new T.CircleGeometry(2.2, 64), ringM); paperR.rotation.x = -Math.PI / 2; paperR.position.y = 0.36; dev.add(paperR); X.tag(paperR, "Сүүдрийн цаасан цагираг (r = 9, 12, 15 см)");
  const lamp = X.cyl(0.5, 0.5, 0.02, "#fff7d6", { e: "#fff3b0", ei: 1.4 }); lamp.position.y = 0.36; dev.add(lamp);
  const ped = X.cyl(0.9, 0.9, Y0 * K - 0.36, "#cbd5e1", { m: 0.6, r: 0.3 }); ped.position.y = 0.36; dev.add(ped); X.tag(ped, "Тавцан Ø 18 см (дээж тогтоох диск)");
  const glass = X.cyl(2.25, 2.25, 2.0, "#bfdbfe", { op: 0.12, open: true, seg: 48 }); glass.position.y = 0.35; dev.add(glass);
  const sg = new T.BufferGeometry(), spos = new Float32Array((NB + 2) * 3), sidx = []; for (let i = 1; i <= NB; i++) sidx.push(0, i, i + 1);
  sg.setAttribute("position", new T.BufferAttribute(spos, 3).setUsage(T.DynamicDrawUsage)); sg.setIndex(sidx); const shM = new T.MeshBasicMaterial({ color: X.col("#334155"), transparent: true, opacity: 0.55, depthWrite: false }); list.push(sg, shM);
  const shadow = new T.Mesh(sg, shM); shadow.position.y = 0.37; shadow.frustumCulled = false; shadow.renderOrder = 2; dev.add(shadow);
  const spG = new T.Group(); spG.scale.setScalar(K); dev.add(spG);
  let live = null, lgeo = null, lmesh = null, ltex = null, lmat = null;
  const rack = new T.Group(); X.add(rack, 2.6, 0, 2.2); rack.add(X.box(5.0, 0.08, 0.5, "#94a3b8", { m: 0.5 }));
  const swG = new T.PlaneGeometry(0.42, 0.62); list.push(swG);
  FKEYS.forEach((k, i) => { const f = FAB[k], t = weaveTex(X, f.col, f.wv), m = own(X, "#ffffff", { r: 0.85, map: t, side: true }), s = new T.Mesh(swG, m); list.push(t, m); s.position.set(-2.25 + i * 0.5, 0.42, 0); s.rotation.x = -0.35; rack.add(s); X.tag(s, `${f.n} (${f.gsm} г/м²) — дарж сонгох`, () => { X.setParam("fab", k); I.onParam("fab"); }); });
  const bdd = board(X, 3.6, 3.0, 0.9, { px: 760, bg: "#0b1220" }); X.add(bdd.g, 2.6, 0, -1.4, -0.12); X.tag(bdd.g, "KES-F гарт мэдрэгдэх үнэлгээний самбар");
  const dcL = X.label("", [CX, 3.0, 0]);

  /* ---- төлөв ---- */
  let seed = 4321, meas = {}, job = null, jobC = null, done = false, res = null;
  function buildLive() {
    const f = FAB[P.fab] || FAB.crepe; live = specimen(P.fab, seed); done = false; res = null;
    if (lmesh) { spG.remove(lmesh); lgeo.dispose(); } if (ltex) ltex.dispose(); if (lmat) lmat.dispose();
    lgeo = polarMesh(RHO.length, NS); ltex = weaveTex(X, f.col, f.wv); lmat = own(X, "#ffffff", { r: f.wv === "satin" ? 0.35 : 0.85, side: true, map: ltex });
    lmesh = new T.Mesh(lgeo, lmat); lmesh.castShadow = true; spG.add(lmesh); X.tag(lmesh, `${f.n} — Ø 30 см дээж`); lgeo.sync(live); shadowUpd(); panel();
  }
  function shadowUpd() { const r = dcOf(live); spos[0] = spos[1] = spos[2] = 0; for (let i = 0; i <= NB; i++) { const t = ((i % NB) + 0.5) / NB * TAU, r = rmax[i % NB] * K; spos[(i + 1) * 3] = Math.cos(t) * r; spos[(i + 1) * 3 + 1] = 0; spos[(i + 1) * 3 + 2] = Math.sin(t) * r; } sg.attributes.position.needsUpdate = true; return r; }
  let dcS = "";
  function panel() {
    const f = FAB[P.fab] || FAB.crepe, t = TG[P.target] || TG.gown, h = hv(f), m = meas[P.fab];
    bdd.scr.set((c, W, H) => {
      txt(c, f.n, 24, 34, { f: F(28, 800), c: "#f8fafc", mw: W - 48 }); txt(c, `${f.fib} · ${f.gsm} г/м² · T ${f.T} мм`, 24, 72, { f: F(19, 600), c: "#94a3b8", mw: W - 48 });
      const cx = 200, cy = 300, R = 150, ang = (i) => -Math.PI / 2 + i * Math.PI / 2;
      c.strokeStyle = "#334155"; c.lineWidth = 2; for (const s of [2.5, 5, 7.5, 10]) { c.beginPath(); for (let i = 0; i <= 4; i++) { const a = ang(i % 4); c.lineTo(cx + Math.cos(a) * R * s / 10, cy + Math.sin(a) * R * s / 10); } c.stroke(); }
      const poly = (v, fill, stroke) => { c.beginPath(); for (let i = 0; i <= 4; i++) { const a = ang(i % 4); c.lineTo(cx + Math.cos(a) * R * v[i % 4] / 10, cy + Math.sin(a) * R * v[i % 4] / 10); } if (fill) { c.fillStyle = fill; c.fill(); } c.strokeStyle = stroke; c.lineWidth = 3; c.stroke(); };
      poly(t.hv, null, "#f59e0b"); poly(h, "rgba(56,189,248,.35)", "#38bdf8");
      ["K", "N", "F", "S"].forEach((s, i) => { const a = ang(i); txt(c, s, cx + Math.cos(a) * (R + 24), cy + Math.sin(a) * (R + 24), { f: F(22, 800), c: "#e2e8f0", a: "center" }); });
      const L1 = [`B ${f.B[0]} / ${f.B[1]} gf·см²/см`, `G ${f.G} gf/см·°`, `MIU ${f.MIU} · SMD ${f.SMD} мкм`, `c = ${nf(bendLen(f), 2)} см (ASTM D1388)`, ...HVN.map((n, i) => `${n.split(" ")[0]} ${nf(h[i], 1)} (зорилт ${t.hv[i]})`), `THV ${nf(thv(h, t), 2)} / 5`, `DC ${m ? nf(m.dc, 1) + " %" : "— (сорил хий)"}`];
      L1.forEach((s, i) => txt(c, s, 400, 120 + i * 40, { f: F(19, 700), c: i >= 4 && i < 8 ? "#7dd3fc" : i === 8 ? "#fbbf24" : "#e2e8f0", mw: W - 410 }));
      txt(c, `Зорилт: ${t.n} — DC ${t.dc[0]}–${t.dc[1]} %`, 24, H - 30, { f: F(19, 700), c: "#fbbf24", mw: W - 48 });
    });
  }
  function score(k) {
    const f = FAB[k], t = TG[P.target] || TG.gown, m = meas[k], h = hv(f), th = thv(h, t), ck = [m ? m.dc >= t.dc[0] && m.dc <= t.dc[1] : false, th >= 3.5, f.gsm >= t.gsm[0] && f.gsm <= t.gsm[1], f.MR >= t.mr];
    return { s: (ck[0] ? 2 : 0) + (ck[1] ? 1 : 0) + (ck[2] ? 1 : 0) + (ck[3] ? 1 : 0), ck, th, h, m };
  }
  function rowK(k, tag) { const f = FAB[k], o = score(k); X.row([f.n, f.fib, +nf(bendLen(f), 2), o.m ? +nf(o.m.dc, 1) : "—", o.m ? o.m.n : "—", o.h.map((v) => nf(v, 1)).join(" / "), +nf(o.th, 2), f.MR, `${o.s}/5${tag ? " " + tag : ""}`]); }
  function chart() {
    const t = TG[P.target] || TG.gown; X.chartCfg({ lines: [{ x: t.dc[0], n: "DC доод", c: "#16a34a" }, { x: t.dc[1], n: "DC дээд", c: "#16a34a" }, { y: 3.5, n: "THV 3.5", c: "#f59e0b" }] });
    const pts = []; for (const k of FKEYS) if (meas[k]) pts.push([+meas[k].dc.toFixed(1), +thv(hv(FAB[k]), t).toFixed(2)]); X.plotSet(0, pts.sort((a, b) => a[0] - b[0]));
    const m = meas[P.fab]; X.plotSet(1, m ? [[+m.dc.toFixed(1), +thv(hv(FAB[P.fab]), t).toFixed(2)]] : []);
  }
  function verdict() {
    const t = TG[P.target] || TG.gown, L2 = FKEYS.map((k) => [k, score(k)]).sort((a, b) => b[1].s - a[1].s || b[1].th - a[1].th), best = L2[0], nm = Object.keys(meas).length, sel = score(P.fab);
    X.result(`<b>${t.n}:</b> ${nm}/${FKEYS.length} даавуу сорьсон. Хамгийн тохиромжтой — <b>${FAB[best[0]].n}</b> (${best[1].s}/5, THV ${nf(best[1].th, 2)}${best[1].m ? ", DC " + nf(best[1].m.dc, 1) + " %" : ""}). Сонгосон ${FAB[P.fab].n}: ${sel.s}/5 — ${mark(sel.ck[0])} DC ${t.dc[0]}–${t.dc[1]} %, ${mark(sel.ck[1])} THV ≥ 3.5, ${mark(sel.ck[2])} жин ${t.gsm[0]}–${t.gsm[1]} г/м², ${mark(sel.ck[3])} чийг шингээлт ≥ ${t.mr} %.`);
  }

  const I = {
    title: "Хувцасны материал судлал: Кьюсикийн унжилтын коэффициент, KES-F гарт мэдрэгдэх үнэлгээ ба даавуу сонгох матриц",
    goal: "Загварын зорилтод (урсгал даашинз, зуны цамц, хэлбэртэй банзал, пиджак) тохирох даавууг сонгохын тулд Ø 30 см дээжийг Ø 18 см тавцан дээр <b>3D унжуулж (ISO 9073-9 / BS 5058)</b> сүүдрийн талбайгаас <b>унжилтын коэффициент DC</b> ба зангилааны тоог хэмжих; <b>KES-F</b> параметрээс (B, G, MIU, SMD, T, WC) гарт мэдрэгдэх утга (Koshi, Numeri, Fukurami, Shinayakasa) ба <b>THV</b>-г тооцох; ширхэг, жин, чийг шингээлтийг нэмж сонголтын матриц гаргах.",
    kit: ["Кьюсикийн унжилт хэмжигч (тавцан Ø 18 см)", "Ø 30 см дээж, цаасан цагираг", "KES-F (FB1 суналт/шилжилт, FB2 гулзайлт, FB3 шахалт, FB4 гадаргуу)", "Пирсийн консоль багаж (ASTM D1388)", "Даавууны дээжийн тавиур (10 төрөл)"],
    theory: "<p><b>Унжилтын коэффициент:</b> DC = (A<sub>s</sub> − A<sub>d</sub>)/(A<sub>D</sub> − A<sub>d</sub>)·100 %, A<sub>s</sub> — сүүдрийн талбай, A<sub>d</sub> = π·9², A<sub>D</sub> = π·15² см². DC бага — урсгал (шифон ~20–35 %), их — хэлбэртэй (жинс, мелтон 60–90 %). Дээжийг XPBD бөөмсийн загвараар (гулзайлт B(θ) = B₁cos²θ + B₂sin²θ, шилжилт G) унжуулж сүүдрийг 5°-ийн салбар бүрийн хамгийн их радиусаар тооцно.</p>" +
      "<p><b>Пирсийн гулзайлтын урт:</b> c = (B/W)<sup>1/3</sup>, гулзайлтын хатуулаг G<sub>f</sub> = W·c³. <b>KES-F:</b> HV = 5 + Σ Cᵢ·zᵢ (zᵢ — ln B, ln G, MIU, ln SMD, ln T, ln WC, RC-ийн стандарт утга), Koshi ↑ B, G; Numeri ↓ MIU, SMD; Fukurami ↑ T, WC, RC; Shinayakasa ↓ B, G. THV = 5·exp(−Σ(HV − HV<sub>зорилт</sub>)²/50) — сургалтын хялбаршуулсан регресс (Kawabata KN-201 маягийн).</p>" +
      "<p><b>Сонголтын матриц (5 оноо):</b> DC зорилтын мужид (2), THV ≥ 3.5 (1), жин мужид (1), чийг шингээлт MR ≥ шаардлага (1; торго 11 %, хөвөн 8.5 %, ноос 15 %, полиэстер 0.4 %).</p>",
    safety: "Сорилын өмнө дээжийг ISO 139 стандарт агаарт (20 ± 2 °C, 65 ± 4 % RH) 24 цаг байлгана; Кьюсикийн гэрлийн чийдэн халдаг тул бүрхүүлийг унтраасны дараа онгойлгоно; дээж огтлох хутга, хэвийг хамгаалалттай хэрэглэнэ.",
    steps: ["Зорилтот загварыг сонго", "Даавууны дээжийг тавиураас сонгож Кьюсикийн сорил хий", "DC ба зангилааны тоог бүртгэ", "KES-F гарт мэдрэгдэх утга, THV-г тооцо", "Бүх даавуугаар сонголтын матриц гарга", "Дүгнэлт: тохиромжтой даавууг сонго"],
    params: [
      { k: "target", n: "Зорилтот загвар", opts: Object.keys(TG).map((k) => [k, TG[k].n]), v: "gown" },
      { k: "fab", n: "Даавуу", opts: FKEYS.map((k) => [k, FAB[k].n]), v: "crepe" },
    ],
    actions: [{ k: "test", n: "Кьюсикийн сорил", pri: true, icon: "play" }, { k: "kes", n: "KES-F үнэлгээ", icon: "search" }, { k: "mtx", n: "Сонголтын матриц", icon: "board" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Унжилтын коэффициент DC, %", y: "THV (зорилтот загварт)", type: "scatter", series: [{ n: "Сорьсон даавуу", c: "#2563eb" }, { n: "Сонгосон", c: "#e11d48" }], xr: [0, 100], yr: [0, 5] },
    cols: ["Даавуу", "Ширхэг", "c, см", "DC, %", "Зангилаа", "K / N / F / S", "THV", "MR, %", "Оноо"],
    view: { pos: [0.2, 6.4, 11.5], target: [0, 1.3, 0] },
    reset() { job = null; jobC = null; buildLive(); chart(); X.result(null); },
    onParam(k) { if (k === "fab") { buildLive(); X.step(1); } else { panel(); X.step(0); } chart(); },
    onAction(k) {
      if (k === "test") { seed = (seed * 1664525 + 1013904223) >>> 0 || 3; buildLive(); X.step(1); }
      else if (k === "kes") { rowK(P.fab, "KES"); X.step(3); X.note(`${FAB[P.fab].n}: THV ${nf(score(P.fab).th, 2)} — ${TG[P.target].n}`); }
      else if (k === "mtx") { job = FKEYS.filter((q) => !meas[q]); if (!job.length) { job = null; FKEYS.forEach((q) => rowK(q)); X.step(4); verdict(); return; } jobC = specimen(job[0], seed ^ 0x55); X.note(`Сорилгүй ${job.length} даавууг дараалан унжуулж байна…`); }
      else if (k === "res") { verdict(); X.step(5); }
    },
    tick() {
      if (live && !done) { if (stepC(live, 10)) { done = true; res = dcOf(live); meas[P.fab] = res; rowK(P.fab, "сорил"); X.step(2); chart(); panel(); X.note(`DC = ${nf(res.dc, 1)} %, ${res.n} зангилаа`); } lgeo.sync(live); const r = shadowUpd(), s = `DC ${nf(r.dc, 0)} %`; if (s !== dcS) { dcS = s; dcL.set(s); } }
      if (job && jobC) { if (stepC(jobC, 24)) { const k = job.shift(); meas[k] = dcOf(jobC); rowK(k, "матриц"); chart(); if (job.length) jobC = specimen(job[0], seed ^ 0x55); else { job = null; jobC = null; X.step(4); verdict(); panel(); } } }
    },
    read() { const f = FAB[P.fab] || FAB.crepe, m = meas[P.fab]; return [["Даавуу", f.n], ["c (Пирс)", nf(bendLen(f), 2), "см"], ["DC", m ? nf(m.dc, 1) : "—", "%"], ["Зангилаа", m ? m.n : "—"], ["THV", nf(score(P.fab).th, 2), "/ 5"], ["Матриц", job ? `${FKEYS.length - job.length}/${FKEYS.length}` : "—"]]; },
    busy: () => (live && !done) || !!job,
    snap: () => ({ seed, meas: Object.fromEntries(Object.entries(meas).map(([k, v]) => [k, [+v.dc.toFixed(2), v.n]])) }),
    load(s) {
      if (!s) return; const sd = nset(s.seed, 1, 4294967295, seed) >>> 0;
      if (s.meas && typeof s.meas === "object") for (const k of FKEYS) if (Object.hasOwn(s.meas, k) && Array.isArray(s.meas[k])) meas[k] = { dc: nset(s.meas[k][0], 0, 100, 0), n: nset(s.meas[k][1], 0, 40, 0) | 0, A: 0 };
      if (sd !== seed) { seed = sd; buildLive(); } chart();
    },
    dispose() { if (lgeo) lgeo.dispose(); if (ltex) ltex.dispose(); if (lmat) lmat.dispose(); disposeAll(list); },
  };
  return I;
};

/* ======================= print — хээний давталт (repeat), өнгийн палитр, хээний масштаб ======================= */
M.print = (X) => {
  const P = X.p, list = [], BODY = { H: 170, B: 88, W: 68, Hp: 94, can: CAN["8"] }, bd = bodyOf(BODY), Lm = bd.Lm;
  const PALS = { mn: { n: "Монгол уламжлалт", c: ["#f5ecd7", "#b91c1c", "#1d4ed8", "#f59e0b", "#065f46", "#111827"] }, pastel: { n: "Пастел", c: ["#fdf2f8", "#ec4899", "#6366f1", "#22c55e", "#f59e0b", "#a855f7"] },
    earth: { n: "Байгалийн", c: ["#efe6d8", "#7c2d12", "#a16207", "#3f6212", "#78716c", "#1c1917"] }, mono: { n: "Монохром", c: ["#f8fafc", "#0f172a", "#334155", "#64748b", "#94a3b8", "#cbd5e1"] } };
  const REPN = { block: "Энгийн (block)", halfdrop: "Хагас буулт (half-drop)", brick: "Тоосго (half-brick)", mirror: "Толин (mirror)", toss: "Цацмал (toss)" };
  const PROC = { digital: { n: "Дижитал бэх-тийрэлтэт", C: 0 }, r640: { n: "Ротор тор 64.0 см", C: 64 }, r726: { n: "Ротор тор 72.6 см", C: 72.6 }, r914: { n: "Ротор тор 91.4 см", C: 91.4 }, flat: { n: "Хавтгай тор (≤ 150 см)", C: -150 } };
  const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], s2l = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, l2s = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
  /* ---- 3D: 1:2 манекен ба даашинз (см-ээр UV), хэвлэх ширээн дээрх даавуу (150 см), давталтын тор, давталтын самбар ---- */
  const AX = -4.6, av = avatar(X, BODY); X.add(av.g, AX, 0, 0.4); list.push(av);
  const [tcv, tc] = canvas(512, 512), ttex = ctex(tcv); ttex.wrapS = ttex.wrapT = T.RepeatWrapping; list.push(ttex);
  const dmat = own(X, "#ffffff", { r: 0.8, side: true, map: ttex }), dg = ringGeo(14, 48); list.push(dmat, dg);
  const dress = new T.Mesh(dg, dmat); dress.scale.setScalar(S2); dress.castShadow = true; X.add(dress, AX, 0, 0.4); X.tag(dress, "Хээтэй даашинз (давталт см-ээр буулгасан)");
  const yHem = lerp(Lm.knee, Lm.ankle, 0.25), bodyC = (y) => { const e = bodyEnv(bd, y); return ellC(e.a, e.b); };
  const DR = shellRings(bd, (i, y, Cb) => i === 1 ? Cb * 1.05 : i === 2 ? Cb : i <= 6 ? Math.max(Cb + 6, bodyC(y) + 6) : lerp(bd.Hp + 8, 150, clamp((Lm.hip - y) / (Lm.hip - yHem), 0, 1)), yHem);
  const FW = 7.5, FD = 4.8, FX0 = 2.9, fg = new T.PlaneGeometry(FW, FD), uv0 = Float32Array.from(fg.attributes.uv.array); list.push(fg);
  const fab = new T.Mesh(fg, dmat); fab.rotation.x = -Math.PI / 2; fab.position.set(FX0, 0.03, 0.4); X.g.add(fab); X.tag(fab, "Хэвлэх ширээн дээрх даавуу (1:2)");
  X.add(X.box(FW + 0.4, 0.02, FD + 0.4, "#e5e7eb", { r: 0.6 }), FX0, 0, 0.4);
  const rg = new T.CylinderGeometry(0.32, 0.32, FD + 0.2, 24), roll = new T.Mesh(rg, dmat); list.push(rg); roll.rotation.x = Math.PI / 2; roll.position.set(FX0 + FW / 2 + 0.25, 0.32, 0.4); X.g.add(roll); X.tag(roll, "Даавууны өнхрүүл");
  const grid = pline(X, 400, "#0f172a", null, { seg: true, op: 0.6 }); list.push(grid);
  const bdd = board(X, 3.4, 3.4, 1.2, { px: 640, bg: "#f8fafc" }); X.add(bdd.g, -1.3, 0, -2.4, 0.15); X.tag(bdd.g, "Давталтын хуудас (rapport) — нэг үе");
  const lbl = X.label("", [FX0, 0.6, 0.4 - FD / 2]);

  /* ---- хээ ба давталт ---- */
  let seed = 2024, G = null;
  const per = (q) => q.rep === "halfdrop" ? [2 * q.rw, q.rh] : q.rep === "brick" ? [q.rw, 2 * q.rh] : q.rep === "mirror" ? [2 * q.rw, 2 * q.rh] : [q.rw, q.rh];
  function places(q) {
    const W = q.rw, H = q.rh, r = rng(seed);
    if (q.rep === "block") return [[W / 2, H / 2, 1, 1, 0]];
    if (q.rep === "halfdrop") return [[W / 2, H / 2, 1, 1, 0], [1.5 * W, H, 1, 1, 0]];
    if (q.rep === "brick") return [[W / 2, H / 2, 1, 1, 0], [W, 1.5 * H, 1, 1, 0]];
    if (q.rep === "mirror") return [[W / 2, H / 2, 1, 1, 0], [1.5 * W, H / 2, -1, 1, 0], [W / 2, 1.5 * H, 1, -1, 0], [1.5 * W, 1.5 * H, -1, -1, 0]];
    const s = Math.min(W, H) * q.ms / 100, k = clamp(Math.round(W * H / (s * s * 1.6)), 2, 9), out = [];
    for (let i = 0; i < k * 30 && out.length < k; i++) { const x = r() * W, y = r() * H; if (out.every((o) => Math.hypot(((x - o[0] + W * 1.5) % W) - W / 2, ((y - o[1] + H * 1.5) % H) - H / 2) > s * 0.8)) out.push([x, y, r() < 0.5 ? -1 : 1, 1, r() * TAU]); }
    return out;
  }
  function motif(c, kind, s, cols) {
    const a = cols[0], b = cols[1 % cols.length], d = cols[2 % cols.length], e = cols[3 % cols.length], h = s / 2;
    if (kind === "floral") { c.fillStyle = d; for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * h * 0.55, h * 0.55, h * 0.42, h * 0.16, sg * 0.7, 0, TAU); c.fill(); }
      c.fillStyle = a; for (let i = 0; i < 5; i++) { const t = i / 5 * TAU; c.beginPath(); c.ellipse(Math.cos(t) * h * 0.42, Math.sin(t) * h * 0.42 - h * 0.1, h * 0.36, h * 0.2, t, 0, TAU); c.fill(); }
      c.fillStyle = b; c.beginPath(); c.arc(0, -h * 0.1, h * 0.2, 0, TAU); c.fill(); if (cols.length > 3) { c.fillStyle = e; c.beginPath(); c.arc(0, -h * 0.1, h * 0.08, 0, TAU); c.fill(); } }
    else if (kind === "geo") { const dm = (r, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); c.fill(); }; dm(h, a); dm(h * 0.62, b); dm(h * 0.28, d);
      if (cols.length > 3) { c.strokeStyle = e; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(-h, 0); c.lineTo(h, 0); c.moveTo(0, -h); c.lineTo(0, h); c.stroke(); } }
    else if (kind === "dot") { c.fillStyle = a; c.beginPath(); c.arc(0, 0, h, 0, TAU); c.fill(); c.fillStyle = b; c.beginPath(); c.arc(0, 0, h * 0.55, 0, TAU); c.fill(); if (cols.length > 2) { c.fillStyle = d; c.beginPath(); c.arc(h * 0.15, -h * 0.15, h * 0.18, 0, TAU); c.fill(); } }
    else { const tear = (k, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, h * k); c.bezierCurveTo(h * 0.9 * k, h * 0.5 * k, h * 0.7 * k, -h * 0.9 * k, 0, -h * 0.75 * k); c.bezierCurveTo(-h * 0.55 * k, -h * 0.6 * k, -h * 0.6 * k, h * 0.2 * k, 0, h * k); c.fill(); }; tear(1, a); tear(0.62, b);
      c.fillStyle = d; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-h * 0.05 + i * h * 0.12, -h * 0.25 + i * h * 0.18, h * 0.07, 0, TAU); c.fill(); } }
  }
  function draw(q) {
    const [PW, PH] = per(q), sx = 512 / PW, sy = 512 / PH, cols = (PALS[q.pal] || PALS.mn).c.slice(0, q.ncol), s = Math.min(q.rw, q.rh) * q.ms / 100, pl = places(q);
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.fillStyle = cols[0]; tc.fillRect(0, 0, 512, 512);
    for (const [x, y, fx, fy, ro] of pl) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      tc.setTransform(sx, 0, 0, sy, 0, 0); tc.translate(x + ox * PW, y + oy * PH); tc.rotate(ro); tc.scale(fx, fy); motif(tc, q.motif, s, cols.slice(1)); }
    tc.setTransform(1, 0, 0, 1, 0, 0); ttex.needsUpdate = true;
    // хамрах хувь: пиксел бүрийг хамгийн ойр палитрын өнгөнд
    const id = tc.getImageData(0, 0, 512, 512).data, pr = cols.map(hexRgb), cnt = new Float64Array(cols.length); let tot = 0;
    for (let i = 0; i < id.length; i += 8) { let b = 0, bd2 = 1e9; for (let k = 0; k < pr.length; k++) { const d2 = (id[i] - pr[k][0]) ** 2 + (id[i + 1] - pr[k][1]) ** 2 + (id[i + 2] - pr[k][2]) ** 2; if (d2 < bd2) { bd2 = d2; b = k; } } cnt[b]++; tot++; }
    const cov = Array.from(cnt, (v) => v / tot * 100), lin = [0, 1, 2].map((d) => pr.reduce((acc, c, k) => acc + s2l(c[d]) * cov[k] / 100, 0)), mean = "#" + lin.map((v) => l2s(v).toString(16).padStart(2, "0")).join("");
    // Кларк–Эвансын жигд байдал R ба тэнхлэгтэй зэрэгцсэн хөрш (3×3 үеийн цонхны төв үе)
    const pts = []; for (const p of pl) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) pts.push([p[0] + ox * PW, p[1] + oy * PH, ox === 0 && oy === 0]);
    let sd = 0, al = 0, nc = 0; for (const p of pts) { if (!p[2]) continue; let bd3 = 1e9, bv = null; for (const o of pts) { if (o === p) continue; const d = Math.hypot(o[0] - p[0], o[1] - p[1]); if (d < bd3) { bd3 = d; bv = [o[0] - p[0], o[1] - p[1]]; } } sd += bd3; nc++; const an = Math.abs(Math.atan2(bv[1], bv[0])) % (Math.PI / 2); if (an < 10 * RAD || an > 80 * RAD) al++; }
    const dens = pl.length / (PW * PH), Rce = (sd / nc) / (0.5 / Math.sqrt(dens)), Al = al / nc, sp = Math.sqrt(PW * PH / pl.length);
    const pc = PROC[q.proc] || PROC.digital, C = pc.C, kH = C > 0 ? Math.max(1, Math.round(C / PH)) : 1, eH = C > 0 ? C - kH * PH : C < 0 ? Math.max(0, PH + C) : 0, kW = Math.max(1, Math.round(q.fabW / PW)), eW = q.fabW - kW * PW;
    const fcd = (d) => 1 / (2 * Math.atan(sp / (2 * d)) / RAD);
    const L0 = 2.3 * 150 / q.fabW, match = s >= 2 || q.motif === "geo", Lm2 = L0 + (match ? 3 * PH / 100 : 0), Lt = Lm2 * (q.dir === "one" ? 1.12 : 1);
    return { PW, PH, cols, cov, mean, Rce, Al, sp, s, n: pl.length, kH, eH, kW, eW, C, fcd, L0, Lt, match, dpi: [PW / 2.54 * 300, PH / 2.54 * 300] };
  }
  function apply() {
    const q = cur(); G = draw(q);
    setRings(dg, DR, { uu: G.PW, uv: G.PH });
    const u = fg.attributes.uv.array; for (let i = 0; i < u.length; i += 2) { u[i] = uv0[i] * 150 / G.PW; u[i + 1] = uv0[i + 1] * 100 / G.PH; } fg.attributes.uv.needsUpdate = true;
    const segs = [], x0 = FX0 - FW / 2, z0 = 0.4 + FD / 2, k = FW / 150;
    for (let x = 0; x <= 150 + 1e-6 && segs.length < 380; x += G.PW) segs.push([x0 + x * k, 0.045, z0], [x0 + x * k, 0.045, z0 - FD]);
    for (let y = 0; y <= 100 + 1e-6 && segs.length < 396; y += G.PH) segs.push([x0, 0.045, z0 - y * k], [x0 + FW, 0.045, z0 - y * k]);
    grid.set(segs); grid.ln.visible = !!P.grid;
    sheet(q); lbl.set(`${REPN[q.rep]} · ${nf(G.PW, 1)} × ${nf(G.PH, 1)} см`);
    if (mode === "cov") barsCov();
  }
  function sheet(q) {
    bdd.scr.set((c, W, H) => {
      const m = 30, sz = W - 2 * m, k = sz / Math.max(G.PW, G.PH), w = G.PW * k, h = G.PH * k;
      c.drawImage(tcv, m, m + 40, w, h); c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.strokeRect(m, m + 40, w, h);
      if (q.rep !== "block" && q.rep !== "toss") { c.setLineDash([8, 6]); c.strokeStyle = "#e11d48"; c.lineWidth = 2; c.strokeRect(m, m + 40, q.rw * k, q.rh * k); c.setLineDash([]); }
      txt(c, `${REPN[q.rep]} — үе ${nf(G.PW, 1)} × ${nf(G.PH, 1)} см`, m, 30, { f: F(22, 800), c: "#0f172a", mw: W - 2 * m });
      txt(c, `R = ${nf(G.Rce, 2)} · тэнхлэг ${nf(G.Al * 100, 0)} % · ${G.n} хээ/үе`, m, H - 26, { f: F(20, 700), c: G.Al > 0.5 && G.Rce > 1.6 ? "#dc2626" : "#15803d", mw: W - 2 * m });
    });
  }
  let mode = "cov";
  function barsCov() { X.bars(G.cols.map((c, i) => [i ? `Өнгө ${i}` : "Суурь", +nf(G.cov[i], 1), c])); }
  function consChart() {
    mode = "cons"; X.bars(null); X.chartCfg({ x: "Босоо давталт, см", y: "Даавууны хэрэглээ, м (даашинз)", type: "line", series: [{ n: "Хоёр чиглэлт хээ", c: "#2563eb" }, { n: "Нэг чиглэлт хээ", c: "#e11d48" }], xr: [0, 80], yr: [0, 6], lines: [{ x: G.PH, n: "Одоогийн", c: "#16a34a" }] });
    const a = [], b = []; for (let h = 0; h <= 80; h += 4) { const L = G.L0 + 3 * h / 100; a.push([h, +L.toFixed(2)]); b.push([h, +(L * 1.12).toFixed(2)]); } X.plotSet(0, a); X.plotSet(1, b);
  }
  const cur = () => ({ motif: P.motif, rep: P.rep, rw: +P.rw, rh: +P.rh, ms: +P.ms, ncol: clamp(+P.ncol | 0, 2, 6), pal: P.pal, proc: P.proc, fabW: +P.fabW, dir: P.dir });
  function verdict() {
    const q = cur(), ck = [[`хэвлэх өргөнд бүхэл давталт (|Δ| ≤ 0.5 см: ${nf(G.eW, 2)})`, Math.abs(G.eW) <= 0.5], [G.C > 0 ? `ротор торын тойрогт бүхэл давталт (|Δ| ≤ 0.05 см: ${nf(G.eH, 2)})` : G.C < 0 ? "хавтгай торын уртад багтсан" : "дижитал: 300 dpi файл", G.C > 0 ? Math.abs(G.eH) <= 0.05 : G.C < 0 ? G.eH <= 0 : true],
      ["давталтын зурвасгүй (тэнхлэгтэй зэрэгцэл ≤ 50 % эсвэл R ≤ 1.6)", !(G.Al > 0.5 && G.Rce > 1.6)], [`өнгө бүрийн хамрах хувь ≥ 3 % (хамгийн бага ${nf(Math.min(...G.cov.slice(1)), 1)} %)`, Math.min(...G.cov.slice(1)) >= 3], ["3 м-ээс хээ ялгарна (f ≤ 15 цикл/°)", G.fcd(3) <= 15]];
    const n = ck.filter((c) => c[1]).length; X.result(`<b>Хээний давталт ${n}/${ck.length}.</b> ` + ck.map(([t, ok]) => `${mark(ok)} ${t}`).join("; ") + `. Холоос харагдах дундаж өнгө ${G.mean}; хэрэглээ ${nf(G.Lt, 2)} м (${q.fabW} см өргөн).`);
  }

  const I = {
    title: "Өнгө, хээний зохиомж: давталтын төрөл, ротор торын тааруулалт, өнгө ба масштаб, даавууны хэрэглээ",
    goal: "Хээг <b>block, half-drop, half-brick, mirror, toss</b> давталтаар зохиож 1:2 даашинз ба хэвлэх ширээн дээрх даавуунд буулгах; үеийн хэмжээг <b>ротор торын тойрог</b> (64 / 72.6 / 91.4 см) ба хэвлэх өргөнд бүхэл тоогоор тааруулах; Кларк–Эвансын индексээр давталтын <b>зурвас (tracking)</b>-ыг үнэлэх; өнгө бүрийн <b>хамрах хувь</b>, холоос харагдах дундаж өнгө, харах зайн <b>орон зайн давтамж</b> ба хээ тааруулахад шаардагдах даавууг тооцох.",
    kit: ["Давталтын хуудас (rapport)", "1:2 манекен, даашинз", "Хэвлэх ширээ, даавууны өнхрүүл (112/140/150 см)", "Ротор торын үлгэр (64.0, 72.6, 91.4 см)", "Өнгөний палитр (Pantone TCX маягийн)"],
    theory: "<p><b>Давталтын үе:</b> block — W×H; half-drop — 2W×H (хөрш багана H/2 буусан); half-brick — W×2H; mirror — 2W×2H. Ротор торд босоо үе C/k (k — бүхэл) байх ёстой (тойргийн алдаа ≤ 0.5 мм — сургалтын), хэвлэх өргөнд хэвтээ үе бүхэл тоогоор багтана; дижитал хэвлэлд файл 300 dpi: px = см/2.54·300.</p>" +
      "<p><b>Зурвас (tracking):</b> Кларк–Эвансын индекс R = r̄ / (0.5/√ρ) (r̄ — хамгийн ойрын хөршийн дундаж зай, ρ — нягт): санамсаргүй R ≈ 1, дөрвөлжин тор 2.0, зургаан өнцөгт 2.15. Хөршийн вектор хэвтээ/босоо тэнхлэгтэй (±10°) зэрэгцсэн хувь 50 %-иас их ба R &gt; 1.6 бол хээ мөр, багана болж «зурвас» үүсгэнэ — half-drop-ийг H ≈ 1.15W-ээр авбал хамгийн жигд.</p>" +
      "<p><b>Масштаб:</b> хээний дундаж зай a, харах зай d → f = 1/(2·atan(a/2d))° (цикл/градус): f &gt; 15 — хээ уусч нэг өнгө мэт (дундаж өнгө нь шугаман RGB-гийн хамрах хувиар жигнэсэн дундаж), 3–15 — бүтэц, &lt; 3 — том дүрс (сургалтын босго). <b>Хэрэглээ:</b> L = L₀ + n·H<sub>үе</sub> (хээ тааруулах n = 3 урт), нэг чиглэлт хээнд +12 % (эсгүүрийг 180° эргүүлж болохгүй).</p>",
    safety: "Хэвлэлийн будаг, пигментийн паст, холбогчтой ажиллахдаа бээлий, нүдний шил зүүж, аюулгүйн мэдээллийн хуудас (SDS)-ыг уншина; ротор, хавтгай торын угаалгын усыг хаягдлын шугамд шууд асгахгүй; дижитал хэвлэгчийн бэхний хайрцгийг хүүхдээс хол хадгална.",
    steps: ["Хээ, палитр, өнгөний тоог сонго", "Давталтын төрөл ба үеийн хэмжээг тохируул", "Ротор тор, хэвлэх өргөнд тааруулж шалга", "Давталтын зурвас ба масштабыг үнэл", "Өнгө тус бүрийн хамрах хувь, даавууны хэрэглээг тооцо", "Дүгнэлт гарга"],
    params: [
      { k: "motif", n: "Хээ", opts: [["floral", "Цэцэг"], ["geo", "Геометр (ромбо)"], ["dot", "Толбо"], ["paisley", "Пейсли (дусал)"]], v: "floral" },
      { k: "rep", n: "Давталт", opts: Object.keys(REPN).map((k) => [k, REPN[k]]), v: "block" },
      { k: "rw", n: "Давталтын өргөн W", u: "см", min: 4, max: 40, step: 0.5, v: 16 },
      { k: "rh", n: "Давталтын өндөр H", u: "см", min: 4, max: 40, step: 0.1, v: 16 },
      { k: "ms", n: "Хээний хэмжээ (үеийн)", u: "%", min: 20, max: 90, step: 5, v: 60 },
      { k: "ncol", n: "Өнгөний тоо (суурьтай)", min: 2, max: 6, step: 1, v: 4 },
      { k: "pal", n: "Палитр", opts: Object.keys(PALS).map((k) => [k, PALS[k].n]), v: "mn" },
      { k: "proc", n: "Хэвлэх арга", opts: Object.keys(PROC).map((k) => [k, PROC[k].n]), v: "r640" },
      { k: "fabW", n: "Даавууны өргөн", opts: [["112", "112 см"], ["140", "140 см"], ["150", "150 см"]], v: "150" },
      { k: "dir", n: "Хээний чиглэл", opts: [["two", "Хоёр чиглэлт"], ["one", "Нэг чиглэлт"]], v: "two" },
      { k: "grid", n: "Давталтын торыг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "chk", n: "Давталт шалгах", pri: true, icon: "search" }, { k: "cov", n: "Будгийн хамрах хувь", icon: "drop" }, { k: "cons", n: "Даавууны хэрэглээ", icon: "board" }, { k: "new", n: "Цацмал хээг шинэчлэх", icon: "shuffle" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Өнгө", y: "Хамрах хувь, %", type: "line", series: [{ n: "—" }] },
    cols: ["Шалгалт", "Үе W×H, см", "Хэвтээ (өргөнд)", "Босоо (тор)", "R (Кларк–Эванс)", "Тэнхлэг, %", "f @ 1/3/8 м, цикл/°", "Тэмдэглэл"],
    view: { pos: [-0.4, 6.0, 13.5], target: [-0.6, 2.6, 0] },
    reset() { mode = "cov"; X.chartCfg({ x: "Өнгө", y: "Хамрах хувь, %", type: "line", series: [{ n: "—" }], lines: [] }); apply(); X.result(null); },
    onParam(k) { apply(); X.step(k === "motif" || k === "pal" || k === "ncol" ? 0 : k === "proc" || k === "fabW" ? 2 : 1); },
    onAction(k) {
      const q = cur();
      if (k === "chk") { X.row(["Давталт", `${nf(G.PW, 1)}×${nf(G.PH, 1)}`, `${G.kW} × (Δ ${nf(G.eW, 2)})`, G.C > 0 ? `${G.kH} × (Δ ${nf(G.eH, 2)})` : G.C < 0 ? (G.eH > 0 ? "урт хэтэрсэн" : "багтсан") : `${nf(G.dpi[0], 0)}×${nf(G.dpi[1], 0)} px`, +nf(G.Rce, 2), +nf(G.Al * 100, 0), [1, 3, 8].map((d) => nf(G.fcd(d), 1)).join(" / "), REPN[q.rep]]);
        if (G.C > 0 && Math.abs(G.eH) > 0.05) X.note(`Ротор: H үеийг ${nf(G.C / G.kH, 2)} см болговол тойрогт ${G.kH} удаа багтана`, true); X.step(2); X.step(3); }
      else if (k === "cov") { mode = "cov"; X.chartCfg({ x: "Өнгө", y: "Хамрах хувь, %", type: "line", series: [{ n: "—" }], lines: [] }); barsCov(); G.cols.forEach((c, i) => X.row(["Хамрах хувь", i ? `Өнгө ${i}` : "Суурь", c, "—", "—", "—", +nf(G.cov[i], 1) + " %", i ? `тор/бэх №${i}` : "суурь даавуу"])); X.row(["Дундаж өнгө", "холоос", G.mean, "—", "—", "—", "—", "шугаман RGB жигнэсэн"]); X.step(4); }
      else if (k === "cons") { consChart(); X.row(["Хэрэглээ", `${nf(G.PW, 1)}×${nf(G.PH, 1)}`, `${q.fabW} см`, G.match ? "тааруулна" : "тааруулахгүй", "—", "—", `${nf(G.L0, 2)} → ${nf(G.Lt, 2)} м`, q.dir === "one" ? "нэг чиглэлт +12 %" : "хоёр чиглэлт"]); X.step(4); }
      else if (k === "new") { seed = (seed * 1103515245 + 12345) >>> 0 || 9; apply(); X.step(0); }
      else if (k === "res") { verdict(); X.step(5); }
    },
    read() { return G ? [["Үе", `${nf(G.PW, 1)} × ${nf(G.PH, 1)}`, "см"], ["Ротор/өргөний алдаа", `${nf(G.eH, 2)} / ${nf(G.eW, 2)}`, "см"], ["Кларк–Эванс R", nf(G.Rce, 2)], ["f (3 м)", nf(G.fcd(3), 1), "цикл/°"], ["Дундаж өнгө", G.mean], ["Хэрэглээ", nf(G.Lt, 2), "м"]] : []; },
    busy: () => false,
    snap: () => ({ seed }),
    load(s) { const v = nset(s && s.seed, 1, 4294967295, seed) >>> 0; if (v !== seed) { seed = v; apply(); } },
    dispose() { disposeAll(list); },
  };
  return I;
};

/* ======================= prop — биеийн пропорц: толгойн канон, эскизээс бодит өмсөгч рүү шилжүүлэх, хөлийн шугам ======================= */
M.prop = (X) => {
  const P = X.p, list = [], XS = [-4.3, 0, 4.3], CB = { B: 88, W: 68, Hp: 94 };
  const WLN = { empire: "Empire (цээжний доор)", natural: "Байгалийн бүсэлхий", low: "Намсгасан (ташаанд)" }, HEMN = { mini: "Мини (гуяны дунд)", above: "Өвдөгнөөс дээш", knee: "Өвдөг", midi: "Миди (шилбэний дунд)", maxi: "Макси (шагай)" };
  const TTL = ["Эскиз (croquis)", "Өмсөгч — тэмдэгт цэгээр", "Өмсөгч — энгийн масштаб"], CLR = [["#f1f5f9", "#be123c"], ["#f1f5f9", "#1d4ed8"], ["#f1f5f9", "#64748b"]];
  /* ---- 3D: гурван 1:2 дүрс (эскизийн канон, бодит өмсөгч ×2), даашинз, толгойн нэгжийн самбар, өсгий ---- */
  const F3 = XS.map((x, i) => {
    const av = avatar(X, { H: 170, ...CB, can: CAN["8"] }); X.add(av.g, x, 0, 0); list.push(av);
    const sg = ringGeo(14, 40), sm = own(X, "#ffffff", { r: 0.8, side: true, vc: true }), sh = new T.Mesh(sg, sm); sh.scale.setScalar(S2); sh.castShadow = true; X.add(sh, x, 0, 0); list.push(sg, sm);
    const seam = pline(X, 41, "#0f172a"); seam.ln.scale.setScalar(S2); seam.ln.position.x = x; list.push(seam);
    const [cv, c] = canvas(300, 1100), tx = ctex(cv), bm = new T.MeshBasicMaterial({ map: tx, toneMapped: false, transparent: true }), bg = new T.PlaneGeometry(1, 1), bp = new T.Mesh(bg, bm); list.push(tx, bm, bg); X.g.add(bp);
    const heels = [0, 1].map(() => { const h = X.box(0.4, 1, 0.55, "#111827", { r: 0.4 }); X.g.add(h); return h; });
    X.tag(sh, TTL[i]); const lb = X.label(TTL[i], [x, 9.6, 0]);
    return { av, sg, sh, seam, cv, c, tx, bp, heels, lb, x };
  });
  let G = null, mapped = false, legd = false;
  const HEM = (c, k) => { const v = { mini: lerp(c[6], c[7], 0.4), above: c[7] - 0.3, knee: c[7], midi: lerp(c[7], c[8], 0.5), maxi: c[8] - 0.05 }; return v[k] ?? c[7]; };
  const WL = (c, k) => k === "empire" ? lerp(c[3], c[4], 0.35) : k === "low" ? lerp(c[4], c[5], 0.6) : c[4];
  function calc(q) {
    const cc = CAN[q.canon] || CAN["9"], cw = canonAt(q.hw), H = q.Hw, bc = bodyOf({ H, ...CB, can: cc }), bw = bodyOf({ H, ...CB, can: cw }), A = lmArr(bc.Lm), B = lmArr(bw.Lm);
    const uW = WL(cc, q.wl), uH = HEM(cc, q.hem) + q.off, yc = (u) => H * (1 - u / cc[0]);
    const lines = [["Бүсэлхийн шугам", uW], ["Хормой", uH]].map(([n, u]) => ({ n, u, yc: yc(u), yr: mapLm(yc(u), A, B), yn: yc(u) }));
    lines.forEach((l) => (l.err = l.yn - l.yr));
    const lm = LMK.map((k, i) => { const u = cc[i + 1], y = yc(u); return { n: LMN[k], u, yc: y, yr: bw.Lm[k], yn: y, err: y - bw.Lm[k] }; });
    const h = q.heel, lbr = (bw.Lm.crotch + h) / (H + h), vlr = (lines[0].yr + h) / (H + h), hPhi = Math.max(0, (H / PHI - lines[0].yr) / (1 - 1 / PHI));
    return { cc, cw, bc, bw, A, B, lines, lm, lbr, vlr, hPhi, H, h };
  }
  const cur = () => ({ canon: P.canon, Hw: +P.Hw, hw: +P.hw, wl: P.wl, hem: P.hem, off: +P.off, heel: +P.heel });
  function dress(f, bdy, yW, yH, col) {
    const R = shellRings(bdy, (i, y, Cb) => i === 1 ? Cb * 1.05 : i === 2 ? Cb : i <= 6 ? Cb + 6 : Math.max(bdy.Hp + 6, 110 + (bdy.Lm.hip - y) * 0.6), Math.max(4, yH));
    setRings(f.sg, R); const a = f.sg.attributes.color.array, seg = f.sg.userData.seg, c0 = X.col(col[0]), c1 = X.col(col[1]);
    R.forEach((r, j) => { const c = r.y >= yW ? c0 : c1; for (let i = 0; i <= seg; i++) { const k = (j * (seg + 1) + i) * 3; a[k] = c.r; a[k + 1] = c.g; a[k + 2] = c.b; } }); f.sg.attributes.color.needsUpdate = true;
    let j = 0; while (j < R.length - 2 && R[j + 1].y > yW) j++; const r0 = R[j], r1 = R[j + 1], t = clamp((r0.y - yW) / ((r0.y - r1.y) || 1), 0, 1), a2 = lerp(r0.a, r1.a, t) + 0.3, b2 = lerp(r0.b, r1.b, t) + 0.3, z2 = lerp(r0.z, r1.z, t), pts = [];
    for (let i = 0; i <= 40; i++) { const th = i / 40 * TAU; pts.push([a2 * Math.sin(th), yW, z2 + b2 * Math.cos(th)]); } f.seam.set(pts);
  }
  function headBoard(f, bdy, title, mk) {
    const c = f.c, W = 300, Hh = 1100, n = bdy.Lm.n, k = (Hh - 40) / bdy.H; c.clearRect(0, 0, W, Hh); c.fillStyle = "rgba(248,250,252,0.92)"; c.fillRect(0, 0, W, Hh);
    for (let i = 0; i <= Math.ceil(n); i++) { const y = 20 + i * bdy.Lm.hh * k; if (y > Hh) break; c.strokeStyle = i % 2 ? "#cbd5e1" : "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); txt(c, String(i), 16, y + 18, { f: F(20, 800), c: "#475569" }); }
    LMK.forEach((key) => { const y = 20 + (bdy.H - bdy.Lm[key]) * k; c.strokeStyle = "#f59e0b"; c.lineWidth = 2; c.beginPath(); c.moveTo(W - 120, y); c.lineTo(W, y); c.stroke(); txt(c, LMN[key], W - 6, y - 12, { f: F(16, 700), c: "#92400e", a: "right" }); });
    mk.forEach(([y, col]) => { const yy = 20 + (bdy.H - y) * k; c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); });
    txt(c, title, W / 2, Hh - 14, { f: F(18, 800), c: "#0f172a", a: "center", mw: W - 10 }); f.tx.needsUpdate = true;
    const hh = bdy.H * S2 * (Hh / (Hh - 40)); f.bp.scale.set(hh * W / Hh, hh, 1); f.bp.position.set(f.x, bdy.H * S2 / 2 + (G ? G.h * S2 : 0) - 0.0, -1.6);
  }
  function all() {
    const q = cur(); G = calc(q); const hz = q.heel * S2;
    [[G.bc, G.lines[0].yc, G.lines[1].yc], [G.bw, G.lines[0].yr, G.lines[1].yr], [G.bw, G.lines[0].yn, G.lines[1].yn]].forEach(([bdy, yW, yH], i) => {
      const f = F3[i]; f.av.set({ H: q.Hw, ...CB, can: i ? G.cw : G.cc }); f.av.g.position.y = hz; f.sh.position.y = hz; f.seam.ln.position.y = hz;
      dress(f, bdy, yW, yH, CLR[i]);
      f.heels.forEach((h, s) => { h.visible = q.heel > 0.5; h.scale.y = Math.max(0.01, hz); h.position.set(f.x + bdy.legs[s][7].x * 1.08 * S2, 0, 0.26); });
      headBoard(f, bdy, i ? `${nf(q.hw, 1)} толгой · ${q.Hw} см` : `${G.cc[0]} толгойн канон`, [[yW, "#2563eb"], [yH, "#e11d48"]]);
      f.lb.pos = [f.x, (q.Hw + q.heel) * S2 + 0.6, 0];
    });
    chart();
  }
  function chart() {
    const n = G.cc[0], a = [], b = []; for (let u = 0; u <= n + 1e-6; u += n / 40) { const y = G.H * (1 - u / n); a.push([+u.toFixed(2), +mapLm(y, G.A, G.B).toFixed(1)]); b.push([+u.toFixed(2), +y.toFixed(1)]); }
    X.plotSet(0, a); X.plotSet(1, b); X.chartCfg({ xr: [0, n], lines: G.lines.map((l, i) => ({ x: +l.u.toFixed(2), n: l.n, c: i ? "#e11d48" : "#2563eb" })) });
  }
  function verdict() {
    const q = cur(), ck = [[`эскизийн шугамуудыг тэмдэгт цэгээр шилжүүлсэн (энгийн масштабын алдаа: бүсэлхий ${nf(G.lines[0].err, 1)}, хормой ${nf(G.lines[1].err, 1)} см)`, mapped],
      ["өсгийгөөр хөлийн харьцааг шинжилсэн", legd], [`харааны хөлийн шугам ${nf(G.vlr, 3)} ≈ 1/φ (±0.03)`, Math.abs(G.vlr - 1 / PHI) <= 0.03], [`өсгий ≤ 7 см — өдөр тутмын тав тух (${q.heel} см; φ-д ${nf(G.hPhi, 1)} см хэрэгтэй)`, q.heel <= 7]];
    const n = ck.filter((c) => c[1]).length;
    X.result(`<b>Пропорцын шилжүүлэлт ${n}/${ck.length}.</b> ` + ck.map(([t, ok]) => `${mark(ok)} ${t}`).join("; ") + `. Хөл–биеийн харьцаа ${nf(G.lbr, 3)}; ${G.cc[0]} толгойн эскизийн ${HEMN[q.hem].toLowerCase()} хормой өмсөгч дээр ${nf(G.lines[1].yr, 1)} см өндөрт (энгийн масштабаар ${nf(G.lines[1].yn, 1)} см).`);
  }

  const I = {
    title: "Хувцасны хэмжээ, пропорц: толгойн канон, эскизийн шугамыг бодит өмсөгч рүү шилжүүлэх ба харааны хөлийн шугам",
    goal: "Загварын эскизийн <b>8, 9, 10 толгойн канон</b>ыг бодит биеийн (7–8 толгой) пропорцтой харьцуулах; эскиз дээр тавьсан бүсэлхий, хормойн шугамыг <b>тэмдэгт цэгээр (эрүү, мөр, хөх, бүсэлхий, ташаа, алцаа, өвдөг, шагай) хэсэгчлэн</b> бодит өмсөгч рүү шилжүүлж, өндрөөр энгийн масштаблахад гарах алдааг (см) хэмжих; өсгий ба бүсэлхийн шугамаар <b>харааны хөлийн шугам</b>ыг алтан харьцаатай (0.618) тулгах.",
    kit: ["1:2 дүрс (эскизийн канон, өмсөгч)", "Толгойн нэгжийн самбар", "Антропометр (өндөр, толгойн өндөр)", "Загварын эскиз (8/9/10 толгой)", "Өсгийтэй гутал (0–12 см)"],
    theory: "<p><b>Канон:</b> толгойн тоо n = H/h<sub>толгой</sub>. Бодит насанд хүрсэн эмэгтэй ~7–7.7, академик зураг 8, загварын эскиз 9–10 толгой — нэмэгдсэн урт нь бараг бүхэлдээ хөлд (алцаанаас доош) ногдоно. Тэмдэгт цэгүүдийн байрлал (оройгоос, толгойн нэгжээр) канон бүрт өөр.</p>" +
      "<p><b>Шилжүүлэлт:</b> эскизийн шугам y<sub>э</sub> нь хоёр тэмдэгт цэгийн хооронд t харьцаанд байвал өмсөгч дээр y = y<sub>k</sub> + t·(y<sub>k+1</sub> − y<sub>k</sub>) (хэсэгчилсэн шугаман буулгалт). Энгийн масштаб y = H·(1 − u/n) нь 9 толгойн эскизийн бүсэлхийг ~5–8 см өндөр, хормойг өндөр тавьж алдаа гаргана.</p>" +
      "<p><b>Хөлийн шугам:</b> хөл–биеийн харьцаа LBR = (h<sub>алцаа</sub> + h<sub>өсгий</sub>)/(H + h<sub>өсгий</sub>); харааны хөлийн шугам хувцасны бүсэлхийн шугамаас эхэлнэ: VLR = (y<sub>бүс</sub> + h)/(H + h). VLR = 1/φ ≈ 0.618 болгох өсгий h = (H/φ − y<sub>бүс</sub>)/(1 − 1/φ).</p>",
    safety: "Биеийн хэмжилтийг өмсөгчийн зөвшөөрлөөр, нимгэн хувцастай, хувийн орчинд авна; өндөр өсгийтэй (> 7 см) удаан зогсох нь хөлийн өвдөлт, тэнцвэр алдахад хүргэдэг тул хэмжилт, туршилтыг богино хугацаанд хийнэ.",
    steps: ["Эскизийн канон ба өмсөгчийн өндөр, толгойн тоог сонго", "Бүсэлхий ба хормойн шугамыг эскиз дээр тавь", "Тэмдэгт цэгээр ба энгийн масштабаар шилжүүлж харьцуул", "Шилжүүлэлтийн алдааг хүснэгтэд бүртгэ", "Өсгий, бүсэлхийн шугамаар харааны хөлийн шугамыг тааруул", "Дүгнэлт гарга"],
    params: [
      { k: "canon", n: "Эскизийн канон", opts: [["8", "8 толгой (академик)"], ["9", "9 толгой (загварын)"], ["10", "10 толгой (сунгасан)"]], v: "9" },
      { k: "Hw", n: "Өмсөгчийн өндөр", u: "см", min: 150, max: 185, step: 1, v: 162 },
      { k: "hw", n: "Өмсөгчийн толгойн тоо", min: 7, max: 8, step: 0.1, v: 7.4 },
      { k: "wl", n: "Бүсэлхийн шугам", opts: Object.keys(WLN).map((k) => [k, WLN[k]]), v: "natural" },
      { k: "hem", n: "Хормой (эскиз дээр)", opts: Object.keys(HEMN).map((k) => [k, HEMN[k]]), v: "midi" },
      { k: "off", n: "Хормойн нарийн тохируулга", u: "толгой", min: -0.5, max: 0.5, step: 0.05, v: 0 },
      { k: "heel", n: "Өсгийн өндөр", u: "см", min: 0, max: 12, step: 0.5, v: 0 },
    ],
    actions: [{ k: "map", n: "Шилжүүлэх (хүснэгт)", pri: true, icon: "rec" }, { k: "leg", n: "Хөлийн харьцаа", icon: "search" }, { k: "who", n: "Өмсөгчийг солих", icon: "users" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Эскизийн толгойн нэгж (оройгоос)", y: "Өмсөгч дээрх өндөр, см", type: "line", series: [{ n: "Тэмдэгт цэгээр шилжүүлэх", c: "#1d4ed8" }, { n: "Энгийн масштаб", c: "#94a3b8" }] },
    cols: ["Шугам", "Эскиз, толгой", "Эскиз, см", "Өмсөгч (тэмдэгт цэг), см", "Энгийн масштаб, см", "Алдаа, см"],
    view: { pos: [0, 5.4, 15.5], target: [0, 4.2, 0] },
    reset() { mapped = legd = false; all(); X.result(null); },
    onParam(k) { all(); X.step(k === "canon" || k === "Hw" || k === "hw" ? 0 : k === "heel" ? 4 : 1); },
    onAction(k) {
      if (k === "map") { G.lm.forEach((l) => X.row([l.n, +nf(l.u, 2), +nf(l.yc, 1), +nf(l.yr, 1), +nf(l.yn, 1), +nf(l.err, 1)])); G.lines.forEach((l) => X.row([l.n + " (дизайн)", +nf(l.u, 2), +nf(l.yc, 1), +nf(l.yr, 1), +nf(l.yn, 1), +nf(l.err, 1)])); mapped = true; X.step(2); X.step(3); }
      else if (k === "leg") { const H = G.H, yc = G.bw.Lm.crotch, yw = G.lines[0].yr; for (const h of [0, 5, 10, +P.heel]) X.row([`Өсгий ${h} см`, "—", "LBR " + nf((yc + h) / (H + h), 3), "VLR " + nf((yw + h) / (H + h), 3), "φ⁻¹ 0.618", +nf((yw + h) / (H + h) - 1 / PHI, 3)]); X.row(["φ-д хүрэх өсгий", "—", "—", +nf(G.hPhi, 1), "см", "—"]); legd = true; X.step(4); }
      else if (k === "who") { const L2 = [[155, 7.2], [162, 7.4], [170, 7.6], [178, 7.8]], i = L2.findIndex((w) => w[0] === +P.Hw), nx = L2[(i + 1) % L2.length]; X.setParam("Hw", nx[0]); X.setParam("hw", nx[1]); all(); X.step(0); }
      else if (k === "res") { verdict(); X.step(5); }
    },
    read() { return G ? [["Бүсэлхийн алдаа", nf(G.lines[0].err, 1), "см"], ["Хормойн алдаа", nf(G.lines[1].err, 1), "см"], ["LBR", nf(G.lbr, 3)], ["VLR", nf(G.vlr, 3)], ["φ өсгий", nf(G.hPhi, 1), "см"]] : []; },
    busy: () => false,
    snap: () => ({}),
    load() {},
    dispose() { disposeAll(list); },
  };
  return I;
};

/* ======================= coll — коллекц: ангиллын бүтэц, үнийн шат, өнгөний түүх, хослол, борлуулалтын симуляц ======================= */
M.coll = (X) => {
  const P = X.p, list = [], NMAX = 24;
  const CATS = { top: { n: "Цамц, топ", c0: 28000 }, bottom: { n: "Өмд, банзал", c0: 35000 }, dress: { n: "Даашинз", c0: 52000 }, outer: { n: "Гадуур хувцас", c0: 110000 }, knit: { n: "Сүлжмэл (ноолуур)", c0: 70000 } };
  const CK = Object.keys(CATS), TIERS = { g: { n: "Good (суурь)", k: 1, q: 60, c: "#94a3b8" }, b: { n: "Better (гол)", k: 1.6, q: 40, c: "#2563eb" }, x: { n: "Best (онцлох)", k: 2.7, q: 20, c: "#f59e0b" } }, TK = Object.keys(TIERS);
  const MIX = { fw: { n: "Намар-өвөл", t: { top: 25, bottom: 20, dress: 15, outer: 20, knit: 20 } }, ss: { n: "Хавар-зун", t: { top: 35, bottom: 25, dress: 30, outer: 5, knit: 5 } }, resort: { n: "Амралтын (resort)", t: { top: 30, bottom: 20, dress: 35, outer: 5, knit: 10 } } };
  const THEMES = { gobi: { n: "Говийн өнгө", c: [["#d6c3a0", "Элс", "n"], ["#f3ede2", "Цөцгий", "n"], ["#3f3a36", "Нүүрс", "n"], ["#b45f3c", "Тоосгон улаан", "s"], ["#7c8a6e", "Заг", "s"], ["#1aa3a3", "Оюу", "a"]] },
    steppe: { n: "Хангайн тал", c: [["#e7e5e4", "Цайвар саарал", "n"], ["#1f2937", "Хар хөх", "n"], ["#a8a29e", "Чулуу", "n"], ["#4d7c0f", "Өвс", "s"], ["#0369a1", "Тэнгэр", "s"], ["#facc15", "Алтан шар", "a"]] },
    city: { n: "Хотын шөнө", c: [["#111827", "Хар", "n"], ["#f8fafc", "Цагаан", "n"], ["#6b7280", "Бетон", "n"], ["#7c3aed", "Ягаан хөх", "s"], ["#be123c", "Бургунд", "s"], ["#22d3ee", "Неон", "a"]] } };
  const ROLE = { n: "суурь", s: "хоёрдогч", a: "тодотгол" };
  /* ---- 3D: шоурүүмийн хоёр өлгүүр, хувцасны дүрс (ангилал бүрд InstancedMesh), өлгүүр, үнийн шошго, сэтгэгдлийн самбар ---- */
  const shp = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); const g = new T.ShapeGeometry(s); list.push(g); return g; };
  const GEO = {
    top: shp([[-0.45, 0], [0.45, 0], [0.45, 0.8], [0.75, 0.62], [0.88, 0.8], [0.45, 1.12], [0.14, 1.16], [0, 1.08], [-0.14, 1.16], [-0.45, 1.12], [-0.88, 0.8], [-0.75, 0.62], [-0.45, 0.8]]),
    bottom: shp([[-0.42, 1.5], [0.42, 1.5], [0.46, 0], [0.12, 0], [0, 1.0], [-0.12, 0], [-0.46, 0]]),
    dress: shp([[-0.7, 0], [0.7, 0], [0.32, 1.25], [0.36, 1.8], [0.16, 1.86], [0, 1.74], [-0.16, 1.86], [-0.36, 1.8], [-0.32, 1.25]]),
    outer: shp([[-0.55, 0], [0.55, 0], [0.55, 1.6], [0.95, 1.0], [1.06, 1.12], [0.6, 2.05], [0.18, 2.12], [0, 1.7], [-0.18, 2.12], [-0.6, 2.05], [-1.06, 1.12], [-0.95, 1.0], [-0.55, 1.6]]),
    knit: shp([[-0.52, 0], [0.52, 0], [0.55, 0.9], [0.92, 0.2], [1.02, 0.28], [0.6, 1.2], [0.18, 1.24], [0, 1.12], [-0.18, 1.24], [-0.6, 1.2], [-1.02, 0.28], [-0.92, 0.2], [-0.55, 0.9]]),
  };
  const gm = own(X, "#ffffff", { r: 0.85, side: true }); list.push(gm);
  const IM = {}; CK.forEach((k) => { IM[k] = imesh(X, GEO[k], gm, NMAX); IM[k].count = NMAX; for (let i = 0; i < NMAX; i++) hideI(IM[k], i); X.tag(IM[k], `${CATS[k].n}`); });
  const hgG = new T.TorusGeometry(0.1, 0.014, 6, 14, Math.PI * 1.4), hgM = own(X, "#94a3b8", { m: 0.8, r: 0.3 }), tgG = new T.BoxGeometry(0.14, 0.2, 0.02), tgM = own(X, "#ffffff", { r: 0.5 }); list.push(hgG, hgM, tgG, tgM);
  const hooks = imesh(X, hgG, hgM, NMAX), tags = imesh(X, tgG, tgM, NMAX);
  const RW = [[-3.2, 3.2, 0.6, 2.9], [-3.2, 3.2, -0.9, 3.3]];
  RW.forEach(([x0, x1, z, y]) => { const rail = X.cyl(0.035, 0.035, x1 - x0 + 0.6, "#cbd5e1", { m: 0.9, r: 0.2 }); rail.rotation.z = Math.PI / 2; X.add(rail, (x0 + x1) / 2 + (x1 - x0 + 0.6) / 2, y, z);
    [x0 - 0.3, x1 + 0.3].forEach((x) => X.add(X.cyl(0.035, 0.035, y, "#94a3b8", { m: 0.8 }), x, 0, z)); });
  const bdd = board(X, 3.4, 2.7, 0.8, { px: 720, bg: "#f8fafc" }); X.add(bdd.g, 5.6, 0, -0.8, -0.35); X.tag(bdd.g, "Сэтгэгдлийн самбар: сэдэв, өнгөний түүх, ангиллын бүтэц");
  /* ---- коллекцийн өгөгдөл ---- */
  let seed = 77, S = [], sim = null;
  const pal = () => (THEMES[P.theme] || THEMES.gobi).c, mixT = () => (MIX[P.season] || MIX.fw).t;
  const priceOf = (cost) => Math.max(1000, Math.round(cost * +P.mult / 1000) * 1000 - 100);
  function gen() {
    const r = rng(seed), n = clamp(+P.n | 0, 8, NMAX), t = mixT(), raw = CK.map((k) => [k, t[k] * n / 100]), cnt = {}; let left = n;
    raw.forEach(([k, v]) => { cnt[k] = Math.floor(v); left -= cnt[k]; }); raw.sort((a, b) => (b[1] % 1) - (a[1] % 1)).forEach(([k]) => { if (left > 0) { cnt[k]++; left--; } });
    const roles = []; const nn = Math.round(n * 0.5), ns = Math.round(n * 0.35); for (let i = 0; i < n; i++) roles.push(i < nn ? "n" : i < nn + ns ? "s" : "a"); shuffle(roles, r);
    const tiers = []; for (let i = 0; i < n; i++) tiers.push(i < Math.round(n * 0.4) ? "g" : i < Math.round(n * 0.8) ? "b" : "x"); shuffle(tiers, r);
    const pc = pal(); S = []; let i = 0;
    for (const k of CK) for (let j = 0; j < cnt[k]; j++, i++) { const role = roles[i], ids = pc.map((c, q) => [c, q]).filter(([c]) => c[2] === role), ci = ids[(r() * ids.length) | 0][1], tier = tiers[i], cost = Math.round(CATS[k].c0 * TIERS[tier].k * (0.9 + 0.2 * r()) / 100) * 100;
      S.push({ cat: k, tier, ci, cost, key: tier === "x" && (k === "dress" || k === "outer") }); }
    sim = null;
  }
  function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function analyse() {
    const n = S.length || 1, t = mixT(), pc = pal(), act = {}; CK.forEach((k) => (act[k] = S.filter((s) => s.cat === k).length / n * 100));
    const tvd = CK.reduce((a, k) => a + Math.abs(act[k] - t[k]), 0) / 2, tr = {}; TK.forEach((k) => (tr[k] = S.filter((s) => s.tier === k).length / n * 100));
    const tvdT = (Math.abs(tr.g - 40) + Math.abs(tr.b - 40) + Math.abs(tr.x - 20)) / 2;
    const pidx = {}; TK.forEach((k) => { const v = S.filter((s) => s.tier === k).map((s) => priceOf(s.cost) / CATS[s.cat].c0); pidx[k] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; });
    const lad = [pidx.b / pidx.g, pidx.x / pidx.b], imu = 1 - S.reduce((a, s) => a + s.cost, 0) / (S.reduce((a, s) => a + priceOf(s.cost), 0) || 1);
    const role = (s) => pc[s.ci][2], sh = (r) => S.filter((s) => role(s) === r).length / n * 100, used = [...new Set(S.map((s) => s.ci))], cats = used.map((ci) => new Set(S.filter((s) => s.ci === ci).map((s) => s.cat)).size);
    const story = sh("n") >= 40 && sh("a") <= 20 && cats.every((c) => c >= 2);
    const tops = S.filter((s) => s.cat === "top" || s.cat === "knit"), bots = S.filter((s) => s.cat === "bottom"), ok = (a, b) => role(a) === "n" || role(b) === "n" || a.ci === b.ci;
    let outf = S.filter((s) => s.cat === "dress").length; for (const a of tops) for (const b of bots) if (ok(a, b)) outf++;
    const vers = outf / n;
    return { act, tvd, tr, tvdT, pidx, lad, imu, shN: sh("n"), shA: sh("a"), cats, used, story, outf, vers, ck: [tvd <= 10, tvdT <= 10, lad.every((v) => v >= 1.3 && v <= 2.2), imu >= 0.6, story, vers >= 1.5] };
  }
  function place() {
    const pc = pal(), cnt = {}; CK.forEach((k) => (cnt[k] = 0));
    for (let i = 0; i < NMAX; i++) { CK.forEach((k) => hideI(IM[k], i)); hideI(hooks, i); hideI(tags, i); }
    const used = {}; CK.forEach((k) => (used[k] = 0));
    S.forEach((s, i) => { const row = i < 12 ? 0 : 1, j = i % 12, [x0, x1, z, y] = RW[row], x = x0 + (x1 - x0) * (j + 0.5) / 12, h = s.cat === "outer" ? 2.12 : s.cat === "dress" ? 1.86 : s.cat === "bottom" ? 1.5 : 1.2, q = used[s.cat]++;
      put(IM[s.cat], q, x, y - 0.12 - h * 1.05, z, 0.9, 1.05, 1, 0, -1.05, 0); IM[s.cat].setColorAt(q, X.col(pc[s.ci][0]));
      put(hooks, i, x, y - 0.04, z, 1, 1, 1, 0, Math.PI / 2, 0); put(tags, i, x + 0.12, y - 0.42, z + 0.16, 1, 1, 1, 0, -1.05, 0); tags.setColorAt(i, X.col(s.key ? "#e11d48" : TIERS[s.tier].c)); });
    CK.forEach((k) => { IM[k].instanceMatrix.needsUpdate = true; if (IM[k].instanceColor) IM[k].instanceColor.needsUpdate = true; }); hooks.instanceMatrix.needsUpdate = true; tags.instanceMatrix.needsUpdate = true; if (tags.instanceColor) tags.instanceColor.needsUpdate = true;
  }
  function moodboard(A) {
    const th = THEMES[P.theme] || THEMES.gobi, t = mixT();
    bdd.scr.set((c, W, H) => {
      txt(c, th.n, 24, 34, { f: F(32, 900), c: "#0f172a", mw: W - 48 }); txt(c, `${(MIX[P.season] || MIX.fw).n} · ${S.length} загвар · ×${nf(+P.mult, 1)}`, 24, 72, { f: F(19, 600), c: "#475569", mw: W - 48 });
      th.c.forEach(([hx, nm, rl], i) => { const x = 24 + i * 112; c.fillStyle = hx; rr(c, x, 96, 100, 86, 10); c.fill(); c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.stroke(); txt(c, nm, x + 50, 200, { f: F(16, 700), c: "#0f172a", a: "center", mw: 106 }); txt(c, ROLE[rl], x + 50, 222, { f: F(16, 600), c: "#64748b", a: "center", mw: 106 }); });
      const bx = 24, by = 262, bw = W - 48, bh = 30; CK.forEach((k, i) => { const y = by + i * (bh + 22); txt(c, CATS[k].n, bx, y + bh / 2, { f: F(18, 700), c: "#0f172a", mw: 190 });
        c.fillStyle = "#e2e8f0"; c.fillRect(bx + 200, y, bw - 200, bh); c.fillStyle = "#2563eb"; c.fillRect(bx + 200, y, (bw - 200) * A.act[k] / 50, bh); c.fillStyle = "#e11d48"; c.fillRect(bx + 200 + (bw - 200) * t[k] / 50 - 2, y - 4, 5, bh + 8);
        txt(c, `${nf(A.act[k], 0)} % / ${t[k]} %`, bx + bw - 8, y + bh / 2, { f: F(17, 800), c: "#0f172a", a: "right" }); });
      txt(c, `IMU ${nf(A.imu * 100, 1)} % · шат ${nf(A.lad[0], 2)} / ${nf(A.lad[1], 2)} · хослол ${A.outf} (${nf(A.vers, 2)}/загвар)`, 24, H - 28, { f: F(19, 800), c: "#0f172a", mw: W - 48 });
    });
  }
  function mixBars(A) { const t = mixT(), L2 = []; CK.forEach((k) => { L2.push([CATS[k].n.split(" ")[0], +nf(A.act[k], 1), "#2563eb"]); L2.push(["зорилт", t[k], "#fda4af"]); }); X.bars(L2); }
  let A = null, cmode = "mix";
  function all() { place(); A = analyse(); moodboard(A); if (cmode === "mix") mixBars(A); }
  // 12 долоо хоногийн борлуулалт: λ = λ₀·(P/P₀)^(−e)·k_түлхүүр·k_өнгө·u, 9-р долоо хоногоос 30 % хямдрал (ST < 60 %)
  function sell() {
    const r = rng(seed ^ 0x9e37), e = +P.elas, pc = pal(), W = 12, cum = TK.map(() => new Float64Array(W + 1)), buy = {}, sold = {}, rev = {}, md = {}, cogs = {}; TK.forEach((k) => { buy[k] = 0; sold[k] = 0; rev[k] = 0; md[k] = 0; cogs[k] = 0; });
    const st = S.map((s) => { const p = priceOf(s.cost), p0 = CATS[s.cat].c0 * +P.mult * 1.6, rl = pc[s.ci][2], u = rl === "a" ? 0.5 + r() : 0.75 + 0.5 * r(); return { s, p, q: TIERS[s.tier].q, inv: TIERS[s.tier].q, lam: 4.2 * Math.pow(p / p0, -e) * (s.key ? 1.3 : 1) * (rl === "n" ? 1.1 : rl === "a" ? 0.85 : 1) * u, off: false }; });
    st.forEach((o) => (buy[o.s.tier] += o.q));
    for (let w = 1; w <= W; w++) { for (const o of st) { if (w === 9 && (o.q - o.inv) / o.q < 0.6) o.off = true; const lam = o.lam * (o.off ? Math.pow(0.7, -e) : 1), k = Math.min(o.inv, r.poi(lam)), pr = o.off ? o.p * 0.7 : o.p; o.inv -= k; sold[o.s.tier] += k; rev[o.s.tier] += k * pr; cogs[o.s.tier] += k * o.s.cost; if (o.off) md[o.s.tier] += k * o.p * 0.3; }
      TK.forEach((k, i) => (cum[i][w] = buy[k] ? sold[k] / buy[k] * 100 : 0)); }
    const R = sum => TK.reduce((a, k) => a + sum[k], 0), gm = (R(rev) - R(cogs)) / (R(rev) || 1), left = st.reduce((a, o) => a + o.inv * o.s.cost, 0);
    sim = { cum, buy, sold, rev, md, cogs, gm, left, st: R(sold) / (R(buy) || 1) }; return sim;
  }
  function simChart() { cmode = "sim"; X.bars(null); X.chartCfg({ x: "Долоо хоног", y: "Хуримтлагдсан борлуулалт (sell-through), %", type: "line", series: TK.map((k) => ({ n: TIERS[k].n, c: TIERS[k].c })), xr: [0, 12], yr: [0, 100], lines: [{ x: 9, n: "Хямдрал", c: "#e11d48" }] }); TK.forEach((k, i) => X.plotSet(i, Array.from(sim.cum[i], (v, w) => [w, +v.toFixed(1)]))); }
  function mixChart() { cmode = "mix"; X.chartCfg({ x: "Ангилал", y: "Эзлэх хувь, %", type: "line", series: [{ n: "—" }], lines: [] }); mixBars(A); }
  function verdict() {
    const L2 = ["ангиллын бүтэц зорилтоос ≤ 10 % (TVD)", "үнийн шатлал 40/40/20-оос ≤ 10 %", "шатын харьцаа 1.3–2.2", "IMU ≥ 60 %", "өнгөний түүх (суурь ≥ 40 %, тодотгол ≤ 20 %, өнгө бүр ≥ 2 ангилалд)", "хослол/загвар ≥ 1.5"], n = A.ck.filter(Boolean).length;
    X.result(`<b>Коллекц ${n}/6.</b> ` + L2.map((t, i) => `${mark(A.ck[i])} ${t}`).join("; ") + (sim ? `. Симуляц: sell-through ${nf(sim.st * 100, 0)} %, бодит нийт ашиг ${nf(sim.gm * 100, 1)} %, үлдэгдэл ${mnt(sim.left)} (өртгөөр).` : ". Борлуулалтын симуляцыг ажиллуулж шалгана уу."));
  }

  const I = {
    title: "Хувцасны коллекц боловсруулах: ангиллын бүтэц, үнийн шат, өнгөний түүх, хослол ба борлуулалтын симуляц",
    goal: "Сэдэв (өнгөний түүх) ба улирлын <b>ангиллын зорилтот бүтэц</b>тэй коллекцийг төлөвлөж шоурүүмийн өлгүүр дээр байршуулах; <b>good/better/best</b> үнийн шатлал, шатын харьцаа, анхны нэмэгдэл <b>IMU</b>, өнгөний түүхийн тэнцвэр, <b>хослолын тоо</b> (cross-merchandising)-г шинжлэх; үнийн мэдрэмжтэй эрэлтээр 12 долоо хоногийн <b>борлуулалт, хямдрал, бодит ашиг</b>ийг симуляцлах.",
    kit: ["Шоурүүмийн хоёр өлгүүр (24 байр)", "Сэтгэгдлийн самбар (сэдэв, өнгө)", "Ассортиментын төлөвлөгөө (хүснэгт)", "Өртгийн тооцоо (загвар бүр)", "Борлуулалтын түүхэн мэдээ (сургалтын)"],
    theory: "<p><b>Ангиллын бүтэц:</b> бодит ба зорилтот хувийн нийт хэлбэлзлийн зай TVD = ½·Σ|aᵢ − tᵢ| ≤ 10 %. <b>Үнийн шат:</b> good/better/best ≈ 40/40/20 % загвар; шатын харьцаа P<sub>better</sub>/P<sub>good</sub>, P<sub>best</sub>/P<sub>better</sub> ≈ 1.3–2.2 (ангиллын суурь өртгөөр нормчилсон). Жижиглэн үнэ = өртөг × үржүүлэгч (…900 ₮-өөр төгсгөнө); IMU = 1 − Σ өртөг / Σ үнэ.</p>" +
      "<p><b>Өнгөний түүх:</b> суурь (neutral) ≥ 40 %, хоёрдогч ~35 %, тодотгол ≤ 20 %; өнгө бүр ≥ 2 ангилалд давтагдвал коллекц нэгдмэл. <b>Хослол:</b> цамц/сүлжмэл × өмд, банзал (аль нэг нь суурь өнгө эсвэл ижил өнгө) + даашинз; хослол/загвар ≥ 1.5.</p>" +
      "<p><b>Борлуулалт:</b> долоо хоногийн эрэлт λ = λ₀·(P/P₀)<sup>−e</sup>·k (e — үнийн мэдрэмж), борлуулалт = min(үлдэгдэл, Пуассон(λ)); 9-р долоо хоногт sell-through &lt; 60 % загварыг 30 % хямдруулна. Бодит нийт ашиг GM = (орлого − борлуулсан барааны өртөг)/орлого — сургалтын загвар.</p>",
    safety: "Борлуулалтын симуляц нь сургалтын загвар — бодит худалдан авалтын шийдвэрт өөрийн борлуулалтын түүх, зах зээлийн судалгааг ашиглана; хэрэглэгчийн хувийн мэдээллийг ашиглахдаа хууль, зөвшөөрлийн журмыг мөрдөнө.",
    steps: ["Сэдэв, улирал, загварын тоог сонгож коллекц үүсгэ", "Ангиллын бүтэц, үнийн шатыг зорилттой тулга", "Загвар нэмж/хасаж тэнцвэржүүл", "Өнгөний түүх, хослолын тоог шинжил", "12 долоо хоногийн борлуулалтыг симуляцла", "Дүгнэлт гарга"],
    params: [
      { k: "theme", n: "Сэдэв (өнгөний түүх)", opts: Object.keys(THEMES).map((k) => [k, THEMES[k].n]), v: "gobi" },
      { k: "season", n: "Улирал (зорилтот бүтэц)", opts: Object.keys(MIX).map((k) => [k, MIX[k].n]), v: "fw" },
      { k: "n", n: "Загварын тоо", min: 8, max: 24, step: 1, v: 16 },
      { k: "mult", n: "Үнийн үржүүлэгч (жижиглэн/өртөг)", min: 2, max: 4, step: 0.1, v: 2.6 },
      { k: "elas", n: "Үнийн мэдрэмж e", min: 0.5, max: 2.5, step: 0.1, v: 1.4 },
      { k: "cat", n: "Нэмэх ангилал", opts: CK.map((k) => [k, CATS[k].n]), v: "top" },
      { k: "tier", n: "Нэмэх үнийн шат", opts: TK.map((k) => [k, TIERS[k].n]), v: "b" },
      { k: "ci", n: "Нэмэх өнгө (палитрын №)", min: 1, max: 6, step: 1, v: 1 },
    ],
    actions: [{ k: "gen", n: "Коллекц үүсгэх", pri: true, icon: "shuffle" }, { k: "add", n: "Загвар нэмэх", icon: "plus" }, { k: "del", n: "Сүүлийнхийг хасах", icon: "minus" }, { k: "ana", n: "Шинжилгээ", icon: "search" }, { k: "sim", n: "Борлуулалт (12 д/х)", icon: "play" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Ангилал", y: "Эзлэх хувь, %", type: "line", series: [{ n: "—" }] },
    cols: ["Хэсэг", "Үзүүлэлт", "Утга", "Зорилт / нэмэлт", "Үнэлгээ"],
    view: { pos: [1.0, 4.6, 12.5], target: [0.8, 2.0, -0.2] },
    reset() { gen(); cmode = "mix"; all(); mixChart(); X.result(null); },
    onParam(k) { if (k === "n") { gen(); X.step(0); } else if (k === "theme" || k === "season" || k === "mult") X.step(k === "mult" ? 1 : 0); else if (k === "elas") { sim = null; X.step(4); } all(); },
    onAction(k) {
      if (k === "gen") { seed = (seed * 1103515245 + 12345) >>> 0 || 5; gen(); all(); mixChart(); X.step(0); }
      else if (k === "add") { if (S.length >= NMAX) { X.note("Өлгүүр дүүрсэн (24 загвар)", true); return; } const ci = clamp((+P.ci | 0) - 1, 0, 5), c0 = CATS[P.cat] ? P.cat : "top", tr = TIERS[P.tier] ? P.tier : "b"; S.push({ cat: c0, tier: tr, ci, cost: Math.round(CATS[c0].c0 * TIERS[tr].k / 100) * 100, key: tr === "x" && (c0 === "dress" || c0 === "outer") }); sim = null; all(); X.step(2); }
      else if (k === "del") { if (S.length <= 1) return; S.pop(); sim = null; all(); X.step(2); }
      else if (k === "ana") { const t = mixT(); CK.forEach((c) => X.row(["Ангилал", CATS[c].n, nf(A.act[c], 1) + " %", t[c] + " %", Math.abs(A.act[c] - t[c]) <= 5 ? "✓" : "зөрүүтэй"]));
        X.row(["Бүтэц", "TVD", nf(A.tvd, 1) + " %", "≤ 10 %", mark(A.ck[0])]); X.row(["Үнийн шат", "good/better/best", TK.map((q) => nf(A.tr[q], 0)).join("/") + " %", "40/40/20", mark(A.ck[1])]);
        X.row(["Үнийн шат", "харьцаа b/g, best/b", `${nf(A.lad[0], 2)} / ${nf(A.lad[1], 2)}`, "1.3–2.2", mark(A.ck[2])]); X.row(["Ашиг", "IMU", nf(A.imu * 100, 1) + " %", "≥ 60 %", mark(A.ck[3])]);
        X.row(["Өнгө", "суурь / тодотгол", `${nf(A.shN, 0)} / ${nf(A.shA, 0)} %`, "≥ 40 / ≤ 20 %", mark(A.ck[4])]); X.row(["Хослол", "тоо (хослол/загвар)", `${A.outf} (${nf(A.vers, 2)})`, "≥ 1.5", mark(A.ck[5])]); X.step(1); X.step(3); }
      else if (k === "sim") { sell(); simChart(); TK.forEach((q) => X.row(["Борлуулалт", TIERS[q].n, `${nf(sim.buy[q] ? sim.sold[q] / sim.buy[q] * 100 : 0, 0)} % (${sim.sold[q]}/${sim.buy[q]} ш)`, `орлого ${mnt(sim.rev[q])}`, `хямдрал ${mnt(sim.md[q])}`])); X.row(["Борлуулалт", "Нийт", `${nf(sim.st * 100, 0)} %`, `GM ${nf(sim.gm * 100, 1)} %`, `үлдэгдэл ${mnt(sim.left)}`]); X.step(4); }
      else if (k === "res") { verdict(); X.step(5); }
    },
    read() { return A ? [["Загвар", S.length], ["TVD (бүтэц)", nf(A.tvd, 1), "%"], ["IMU", nf(A.imu * 100, 1), "%"], ["Хослол", A.outf], ["Sell-through", sim ? nf(sim.st * 100, 0) : "—", "%"]] : []; },
    busy: () => false,
    snap: () => ({ seed, S: S.map((s) => [CK.indexOf(s.cat), TK.indexOf(s.tier), s.ci, s.cost, s.key ? 1 : 0]) }),
    load(s) {
      if (!s) return; seed = nset(s.seed, 1, 4294967295, seed) >>> 0;
      if (Array.isArray(s.S)) { const n2 = s.S.slice(0, NMAX).filter((v) => Array.isArray(v)).map((v) => ({ cat: CK[clamp(v[0] | 0, 0, CK.length - 1)], tier: TK[clamp(v[1] | 0, 0, TK.length - 1)], ci: clamp(v[2] | 0, 0, 5), cost: nset(v[3], 1000, 1e7, 30000), key: !!v[4] }));
        const same = n2.length === S.length && n2.every((o, i) => o.cat === S[i].cat && o.tier === S[i].tier && o.ci === S[i].ci && o.cost === S[i].cost); if (!same && n2.length) { S = n2; sim = null; all(); } }
    },
    dispose() { disposeAll(list); },
  };
  return I;
};

/* ======================= fit — нэг загварыг аватар дээр: зай (ease), Лапласын даралт, хөдөлгөөний динамик зай ======================= */
M.fit = (X) => {
  const P = X.p, list = [], AX = -2.2;
  const FABF = { woven: { n: "Нэхмэл (сунахгүй)", K: 4000, lock: 0.025 }, sw: { n: "Сунамтгай нэхмэл (2 % эластан)", K: 1200, lock: 0.12 }, jersey: { n: "Трикотаж (5 % эластан)", K: 300, lock: 0.6 }, power: { n: "Шахах тор (power mesh)", K: 900, lock: 0.8 } };
  const POSE = { stand: { n: "Зогсох", m: {}, abd: 0.1, fwd: 0, str: 0 }, up: { n: "Гараа өргөх", m: { 3: 1.06, 4: 1.03, 5: 1.03 }, abd: 2.6, fwd: 0, str: 0 },
    fwd: { n: "Гараа урагш сунгах", m: { 2: 1.05, 3: 1.08, 4: 1.03 }, abd: 0.15, fwd: 1.45, str: 0 }, breath: { n: "Гүн амьсгал", m: { 3: 1.06, 4: 1.05, 5: 1.07, 6: 1.03 }, abd: 0.1, fwd: 0, str: 0 },
    stride: { n: "Алхам", m: { 8: 1.01 }, abd: 0.12, fwd: 0, str: 0.38 } };
  const PK = Object.keys(POSE), PCOL = ["#0f172a", "#2563eb", "#16a34a", "#f59e0b", "#e11d48"];
  const STY = { fitted: { n: "Бариу (fitted)", e: [6, 3, 4] }, semi: { n: "Хагас бариу", e: [9, 7, 7] }, loose: { n: "Сул", e: [14, 14, 10] }, neg: { n: "Сөрөг зай (сунамтгай)", e: [-6, -5, -6] } };
  const ZONE = { sh: ["Мөр, нуруу", 1], bust: ["Цээж", 3], waist: ["Бүсэлхий", 5], hip: ["Ташаа", 7], thigh: ["Гуя", 9], hem: ["Хормой", 13] };
  const RN = ["Хүзүүний суурь", "Мөр, нуруу", "Цээжний дээд", "Цээж", "Хөхний доод", "Бүсэлхий", "Хэвлий", "Ташаа", "Гуяны дээд", "Гуя", "Гуяны дунд", "Өвдөгний дээд", "Өвдөгний ойр", "Хормой"];
  /* ---- 3D: аватар, даралтын өнгөт бүрхүүл, огтлолын цагираг, огтлолын самбар ---- */
  let bd = null, av = avatar(X, { H: 168, B: 88, W: 70, Hp: 96, can: CAN["8"] }); X.add(av.g, AX, 0, 0); list.push(av);
  const sg = ringGeo(14, 48), sm = own(X, "#ffffff", { r: 0.7, side: true, vc: true, op: 0.93 }); sm.depthWrite = true; list.push(sg, sm);
  const shell = new T.Mesh(sg, sm); shell.scale.setScalar(S2); X.add(shell, AX, 0, 0); X.tag(shell, "Даашинз — даралт/зайн өнгөт зураг");
  const sec = pline(X, 49, "#f8fafc"); sec.ln.scale.setScalar(S2); sec.ln.position.x = AX; list.push(sec);
  const bdd = board(X, 3.6, 3.6, 0.9, { px: 720, bg: "#0b1220" }); X.add(bdd.g, 2.8, 0, -0.9, -0.22); X.tag(bdd.g, "Огтлол: бие ба хувцас, даралтын сум");
  const heat = pal(X, HEAT), gapP = pal(X, ["#f8fafc", "#a5f3fc", "#38bdf8", "#1d4ed8"]);
  let G = null, all5 = null;
  const ten = (e, f) => e <= f.lock ? f.K * e : f.K * f.lock + 15 * f.K * (e - f.lock);
  const cur = () => ({ eB: +P.eB, eW: +P.eW, eH: +P.eH, Ch: +P.Ch, slit: +P.slit, fab: FABF[P.fab] || FABF.woven });
  function calc(pk, q) {
    const po = POSE[pk] || POSE.stand, R = bd.torso, yHem = bd.Lm.knee + 4, e = { 1: 2, 2: 1, 3: q.eB, 4: q.eB, 5: (q.eB + q.eW) / 2, 6: q.eW, 7: (q.eW + q.eH) / 2, 8: q.eH }, out = [];
    for (let i = 1; i <= 8; i++) { const r = R[i]; out.push({ y: r.y, Cs: r.C, Cp: r.C * (po.m[i] || 1), G: r.C + e[i], a0: r.a, b0: r.b, z: r.z, k: r.b / r.a, i }); }
    for (let j = 1; j <= 6; j++) { const y = lerp(R[8].y, yHem, j / 6), e0 = bodyEnv(bd, y, 0), ep = bodyEnv(bd, y, po.str), Cp = ellC(ep.a, ep.b), G2 = lerp(R[8].C + q.eH, q.Ch, j / 6), open = y < yHem + q.slit;
      out.push({ y, Cs: ellC(e0.a, e0.b), Cp, G: open ? Math.max(G2, Cp * 1.001) : G2, env: ep, z: lerp(R[8].z, 0, j / 6), k: lerp(0.7, 0.86, j / 6), i: 8 + j, open }); }
    for (const o of out) {
      o.eps = Math.max(0, o.Cp / o.G - 1); o.T = ten(o.eps, q.fab); o.gap = Math.max(0, o.G - o.Cp) / TAU; const C = Math.max(o.G, o.Cp * 1.003);
      if (o.i <= 8) { const f = C / ellC(o.a0, o.b0); o.a = o.a0 * f; o.b = o.b0 * f; } else { o.a = Math.max(ellA(C, o.k), o.env.a + 0.3); o.b = Math.max(o.a * o.k, o.env.b + 0.3); }
      o.Pmax = o.T * Math.max(ellK(o.a, o.b, 0), ellK(o.a, o.b, Math.PI / 2)) * 100 / 1000;
    }
    const worst = out.reduce((m, o) => (o.Pmax > m.Pmax ? o : m), out[0]), lock = out.some((o) => o.eps > q.fab.lock);
    return { out, worst, lock, pk };
  }
  function show() {
    const q = cur(), pk = POSE[P.pose] ? P.pose : "stand", po = POSE[pk]; bd = av.bd; av.pose(po.abd, po.fwd, po.str);
    G = calc(pk, q); setRings(sg, G.out.map((o) => ({ y: o.y, a: o.a, b: o.b, z: o.z, x: 0 })));
    const a = sg.attributes.color.array, seg = sg.userData.seg, pm = P.map === "gap";
    G.out.forEach((o, j) => { for (let i = 0; i <= seg; i++) { const t = i / seg * TAU, Pk = o.T * ellK(o.a, o.b, t) * 100 / 1000, c = pm ? gapP(o.gap / 5) : o.eps > 0 ? heat(Pk / 4) : gapP(0), k = (j * (seg + 1) + i) * 3; a[k] = c.r; a[k + 1] = c.g; a[k + 2] = c.b; } });
    sg.attributes.color.needsUpdate = true;
    const zi = (ZONE[P.zone] || ZONE.hip)[1], o = G.out[zi], pts = []; for (let i = 0; i <= 48; i++) { const t = i / 48 * TAU; pts.push([(o.a + 0.4) * Math.sin(t), o.y, o.z + (o.b + 0.4) * Math.cos(t)]); } sec.set(pts);
    section(o, q); X.plotSet(PK.indexOf(pk), G.out.map((u) => [+u.y.toFixed(1), +u.Pmax.toFixed(3)]).sort((m, n) => m[0] - n[0]));
  }
  function section(o, q) {
    bdd.scr.set((c, W, H) => {
      const k = Math.min(W * 0.42 / (o.a + 4), H * 0.36 / (o.b + 4)), cx = W * 0.32, cy = H * 0.52, bA = o.i <= 8 ? o.a0 * Math.sqrt(o.Cp / o.Cs) : o.env.a, bB = o.i <= 8 ? o.b0 * Math.sqrt(o.Cp / o.Cs) : o.env.b;
      c.fillStyle = "#e7d8c9"; c.beginPath(); c.ellipse(cx, cy, bA * k, bB * k, 0, 0, TAU); c.fill();
      c.strokeStyle = o.eps > q.fab.lock ? "#ef4444" : o.eps > 0 ? "#f59e0b" : "#38bdf8"; c.lineWidth = 5; c.beginPath(); c.ellipse(cx, cy, o.a * k, o.b * k, 0, 0, TAU); c.stroke();
      if (o.eps > 0) for (let i = 0; i < 24; i++) { const t = i / 24 * TAU, Pk = o.T * ellK(o.a, o.b, t) * 100 / 1000, L2 = clamp(Pk / 4, 0.05, 1) * 70, x = cx + o.a * k * Math.sin(t), y = cy - o.b * k * Math.cos(t), nx = Math.sin(t) * o.b, ny = -Math.cos(t) * o.a, nl = Math.hypot(nx, ny) || 1;
        c.strokeStyle = "#fca5a5"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + nx / nl * L2, y + ny / nl * L2); c.lineTo(x, y); c.stroke(); }
      const nm = RN[G.out.indexOf(o)] || "Огтлол";
      const L1 = [`${nm} — ${POSE[G.pk].n}`, `Бие ${nf(o.Cp, 1)} см`, `Хувцас ${nf(o.G, 1)} см`, o.eps > 0 ? `Суналт ε ${nf(o.eps * 100, 1)} %` : `Зай ${nf(o.G - o.Cp, 1)} см, радиал ${nf(o.gap, 2)}`, `T ${nf(o.T, 0)} Н/м`, `P max ${nf(o.Pmax, 2)} кПа`, `${nf(o.Pmax * 7.5006, 1)} ммМУБ`];
      L1.forEach((s, i) => txt(c, s, W * 0.64, 60 + i * 52, { f: F(i ? 22 : 24, 800), c: i === 5 && o.Pmax > 2.7 ? "#f87171" : "#e2e8f0", mw: W * 0.35 }));
      txt(c, "урд", cx, cy - o.b * k - 22, { f: F(18, 700), c: "#94a3b8", a: "center" });
    });
  }
  function rowsFor(g, tag) { for (const [key, [nm, idx]] of Object.entries(ZONE)) { const o = g.out[idx]; X.row([nm, tag, +nf(o.Cp, 1), +nf(o.G, 1), +nf(o.G - o.Cp, 1), +nf(o.eps * 100, 1), +nf(o.T, 0), +nf(o.Pmax, 2), +nf(o.Pmax * 7.5006, 1), o.eps > (cur().fab.lock) ? "хэт ачаалал" : o.Pmax > 2.7 ? "өндөр даралт" : o.Pmax > 1.33 ? "шахалттай" : o.eps > 0 ? "тав тухтай" : key === "hem" && o.open ? "ангархай" : "зайтай"]); } }
  function verdict() {
    const q = cur(); all5 = PK.map((k) => calc(k, q)); const st = all5[0], worstP = Math.max(...all5.map((g) => g.worst.Pmax)), lockAny = all5.some((g) => g.lock);
    const ck = [["зогсоход бүх бүс тав тухтай (P ≤ 1.33 кПа)", st.out.every((o) => o.Pmax <= 1.33)], [`хөдөлгөөнд даавуу хэт сунахгүй (ε ≤ ${nf(q.fab.lock * 100, 0)} %)`, !lockAny], [`хөдөлгөөний хамгийн их даралт ≤ 2.7 кПа (${nf(worstP, 2)})`, worstP <= 2.7], ["алхамд хормой хязгаарлахгүй", all5[4].out.slice(9).every((o) => o.eps <= q.fab.lock)], ["цээжний бүсэд хувцас ба биеийн хооронд хэт их зай үгүй (≤ 8 см тойрогт)", st.out.slice(2, 4).every((o) => o.G - o.Cp <= 8)]];
    const n = ck.filter((c) => c[1]).length; X.result(`<b>Өмсгөлт ${n}/${ck.length} — ${q.fab.n}.</b> ` + ck.map(([t, ok]) => `${mark(ok)} ${t}`).join("; ") + ".");
  }
  function suggest() {
    const f = cur().fab, need = (idx) => Math.max(...PK.map((k) => { const po = POSE[k]; return idx <= 8 ? bd.torso[idx].C * (po.m[idx] || 1) - bd.torso[idx].C : 0; }));
    let eB, eW, eH, Ch, slit = +P.slit;
    if (f.lock < 0.2) { eB = Math.ceil(Math.max(need(3), need(4)) + 2); eW = Math.ceil(need(6) + 2); eH = Math.ceil(need(8) + 2); const ep = bodyEnv(bd, bd.Lm.knee + 4, POSE.stride.str); Ch = Math.min(180, Math.ceil(ellC(ep.a, ep.b) / (1 + f.lock * 0.8))); if (Ch > 130) { Ch = 110; slit = 22; } }
    else { const tgt = 0.9e3, cOf = (idx) => { const r = bd.torso[idx], k = Math.max(ellK(r.a, r.b, 0), ellK(r.a, r.b, Math.PI / 2)) * 100, T2 = tgt / k, e = T2 / f.K; return -Math.round(r.C * e / (1 + e)); }; eB = cOf(4); eW = cOf(6); eH = cOf(8); Ch = 100; }
    X.setParam("eB", clamp(eB, -15, 20)); X.setParam("eW", clamp(eW, -15, 20)); X.setParam("eH", clamp(eH, -15, 20)); X.setParam("Ch", clamp(Ch, 90, 180)); X.setParam("slit", clamp(slit, 0, 30)); show();
    X.note(`Санал: цээж ${+P.eB}, бүсэлхий ${+P.eW}, ташаа ${+P.eH} см зай, хормой ${+P.Ch} см${+P.slit ? `, ангархай ${+P.slit} см` : ""}`);
  }

  const I = {
    title: "Хувцасны виртуал өмсгөлт: бүсийн зай (ease), Лапласын даралтын зураг ба хөдөлгөөний динамик зай",
    goal: "Нэг даашинзыг аватар дээр өмсгөж бүс бүрийн (мөр/нуруу, цээж, бүсэлхий, ташаа, гуя, хормой) <b>зай (ease)</b> ба даавууны суналтыг тооцох; <b>Лапласын хуулиар</b> P = T·κ даралтын зураг (кПа, ммМУБ) гаргах; гараа өргөх, урагш сунгах, гүн амьсгалах, алхах үеийн <b>динамик</b> өөрчлөлтөөр зайг шалгаж, даавууны төрөлд (нэхмэл, сунамтгай, трикотаж, шахах тор) тохирох зайг санал болгох.",
    kit: ["Параметрт аватар (B, W, Hp)", "Даашинзны эсгүүрийн хэмжээ (бүсийн тойрог)", "Даралт хэмжигч мэдрэгч (сургалтын)", "Даавууны суналтын муруй (K, түгжрэл)", "Огтлолын самбар"],
    theory: "<p><b>Зай:</b> E = G − C (G — хувцасны, C — биеийн тойрог). Нэхмэл бариу даашинзанд цээж 5–7.5, бүсэлхий 2.5–5, ташаа 4–6 см (сургалтын, Armstrong маягийн); сунамтгай даавуунд сөрөг зай. <b>Суналт:</b> G &lt; C бол ε = C/G − 1, хүчдэл T = K·ε (Н/м), ε &gt; ε<sub>түгжрэл</sub> үед T огцом өснө (15K) — даавуу/оёдол хэт ачаалалтай.</p>" +
      "<p><b>Лапласын хууль:</b> P = T·κ, зуувангийн муруйлт κ(t) = ab/(a²cos²t + b²sin²t)<sup>3/2</sup> — хажуу (жижиг радиус)-д даралт их, урд/ард бага. 1 ммМУБ = 133.3 Па. Өдөр тутмын хувцас ≤ 1.33 кПа (10 ммМУБ), биеийн хэлбэр засагч 1.3–2.7 кПа, &gt; 2.7 кПа нь RAL-GZ 387-ийн I ангиллын эмчилгээний шахалттай дүйнэ — сургалтын босго.</p>" +
      "<p><b>Динамик антропометр (сургалтын):</b> гараа өргөхөд цээжний дээд тойрог +6 %, урагш сунгахад нурууны өргөн/цээж +5–8 %, гүн амьсгалд цээж +5–7 %; алхахад хөлийн хооронд үүсэх зай хормойн шаардлагатай тойргийг огцом нэмэгдүүлнэ — нарийн хормойд ангархай эсвэл хавтас хэрэгтэй.</p>",
    safety: "Шахах хувцасны даралт &gt; 20 ммМУБ (2.7 кПа)-ийг эмчийн зөвлөгөөгүйгээр өдөр тутам хэрэглэхгүй — судасны өвчин, мэдрэлийн мэдрэмж буурсан, арьсны гэмтэлтэй хүмүүст эсрэг заалттай; өмсгөлтийн туршилтыг өмсөгчийн зөвшөөрөлтэй, хувийн орчинд хийнэ.",
    steps: ["Даавуу ба хэлбэрийг (бариу, хагас бариу, сул, сөрөг зай) сонго", "Бүсийн зай, хормойн тойргийг тохируул", "Зогсоход даралт ба зайн зургийг тооцо", "Хөдөлгөөний бүх байрлалаар шалга", "Тохирох зайг санал болгож засварла", "Дүгнэлт гарга"],
    params: [
      { k: "fab", n: "Даавуу", opts: Object.keys(FABF).map((k) => [k, FABF[k].n]), v: "woven" },
      { k: "style", n: "Хэлбэр (зайны загвар)", opts: Object.keys(STY).map((k) => [k, STY[k].n]), v: "fitted" },
      { k: "eB", n: "Цээжний зай", u: "см", min: -15, max: 20, step: 0.5, v: 6 },
      { k: "eW", n: "Бүсэлхийн зай", u: "см", min: -15, max: 20, step: 0.5, v: 3 },
      { k: "eH", n: "Ташааны зай", u: "см", min: -15, max: 20, step: 0.5, v: 4 },
      { k: "Ch", n: "Хормойн тойрог", u: "см", min: 90, max: 180, step: 1, v: 104 },
      { k: "slit", n: "Ангархай (хормойноос)", u: "см", min: 0, max: 30, step: 1, v: 0 },
      { k: "B", n: "Аватарын цээж", u: "см", min: 80, max: 110, step: 1, v: 88 },
      { k: "Wa", n: "Аватарын бүсэлхий", u: "см", min: 60, max: 95, step: 1, v: 70 },
      { k: "Hp", n: "Аватарын ташаа", u: "см", min: 86, max: 120, step: 1, v: 96 },
      { k: "pose", n: "Байрлал", opts: PK.map((k) => [k, POSE[k].n]), v: "stand" },
      { k: "zone", n: "Огтлол", opts: Object.keys(ZONE).map((k) => [k, ZONE[k][0]]), v: "hip" },
      { k: "map", n: "Өнгөт зураг", opts: [["press", "Даралт (0–4 кПа)"], ["gap", "Зай (0–5 см)"]], v: "press" },
    ],
    actions: [{ k: "fit", n: "Өмсгөх (тооцоо)", pri: true, icon: "play" }, { k: "move", n: "Хөдөлгөөний шалгалт", icon: "users" }, { k: "sug", n: "Зай санал болгох", icon: "zap" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Биеийн өндөр (шалнаас), см", y: "Хамгийн их даралт, кПа", type: "line", series: PK.map((k, i) => ({ n: POSE[k].n, c: PCOL[i] })), lines: [{ y: 1.33, n: "10 ммМУБ", c: "#16a34a" }, { y: 2.7, n: "20 ммМУБ", c: "#dc2626" }] },
    cols: ["Бүс", "Байрлал", "C бие, см", "G хувцас, см", "Зай, см", "ε, %", "T, Н/м", "P max, кПа", "ммМУБ", "Дүгнэлт"],
    view: { pos: [0.4, 5.4, 13.5], target: [0.2, 4.0, 0] },
    reset() { av.set({ H: 168, B: +P.B, W: +P.Wa, Hp: +P.Hp, can: CAN["8"] }); X.plotClear(); show(); X.result(null); },
    onParam(k) {
      if (k === "style") { const s = STY[P.style] || STY.fitted; X.setParam("eB", s.e[0]); X.setParam("eW", s.e[1]); X.setParam("eH", s.e[2]); X.step(1); }
      if (k === "B" || k === "Wa" || k === "Hp") { av.set({ H: 168, B: +P.B, W: +P.Wa, Hp: +P.Hp, can: CAN["8"] }); X.plotClear(); }
      if (k === "fab") X.step(0); else if (["eB", "eW", "eH", "Ch", "slit"].includes(k)) X.step(1); else if (k === "pose") X.step(3);
      show();
    },
    onAction(k) {
      if (k === "fit") { rowsFor(G, POSE[G.pk].n); X.step(2); }
      else if (k === "move") { const q = cur(); X.plotClear(); PK.forEach((pk, i) => { const g = calc(pk, q); X.plotSet(i, g.out.map((u) => [+u.y.toFixed(1), +u.Pmax.toFixed(3)]).sort((m, n) => m[0] - n[0])); const w = g.worst; X.row([RN[g.out.indexOf(w)] || "—", POSE[pk].n, +nf(w.Cp, 1), +nf(w.G, 1), +nf(w.G - w.Cp, 1), +nf(w.eps * 100, 1), +nf(w.T, 0), +nf(w.Pmax, 2), +nf(w.Pmax * 7.5006, 1), g.lock ? "хэт ачаалал" : w.Pmax > 2.7 ? "өндөр даралт" : w.Pmax > 1.33 ? "шахалттай" : "тав тухтай"]); }); X.step(3); }
      else if (k === "sug") { suggest(); X.step(4); }
      else if (k === "res") { verdict(); X.step(5); }
    },
    read() { if (!G) return []; const w = G.worst; return [["Хамгийн их даралт", nf(w.Pmax, 2), "кПа"], ["", nf(w.Pmax * 7.5006, 1), "ммМУБ"], ["Хэт ачаалал", G.lock ? "тийм" : "үгүй"], ["Байрлал", POSE[G.pk].n]]; },
    busy: () => false,
    snap: () => ({}),
    load() {},
    dispose() { disposeAll(list); },
  };
  return I;
};

/* ======================= visual — лукбукийн зураг: нүхэн камерын проекц, пропорцын гажилт, ЦТ (AWB) ба ΔE00 ======================= */
M.visual = (X) => {
  const P = X.p, list = [], MX = -5.0, WX = -7.1, SC = 0.025, H = 172, SKIN = "#e0b99a";
  /* ---- өнгө хэмжил: sRGB ↔ XYZ (D65), Lab, CIEDE2000, Планкийн шугам (Kim et al. 2002), Брэдфордын дасалт ---- */
  const MS = [[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.072175], [0.0193339, 0.119192, 0.9503041]], MSi = [[3.2404542, -1.5371385, -0.4985314], [-0.969266, 1.8760108, 0.041556], [0.0556434, -0.2040259, 1.0572252]];
  const MB = [[0.8951, 0.2664, -0.1614], [-0.7502, 1.7135, 0.0367], [0.0389, -0.0685, 1.0296]], MBi = [[0.9869929, -0.1470543, 0.1599627], [0.4323053, 0.5183603, 0.0492912], [-0.0085287, 0.0400428, 0.9684867]];
  const D65 = [0.95047, 1, 1.08883], mv = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  const xyzOf = (hex) => { const n = parseInt(hex.slice(1), 16); return mv(MS, [lin((n >> 16 & 255) / 255), lin((n >> 8 & 255) / 255), lin((n & 255) / 255)]); };
  const hexOf = (xyz) => "#" + mv(MSi, xyz).map((c) => clamp(Math.round(gam(clamp(c, 0, 1)) * 255), 0, 255).toString(16).padStart(2, "0")).join("");
  const labOf = (v) => { const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116), fx = f(v[0] / D65[0]), fy = f(v[1]), fz = f(v[2] / D65[2]); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]; };
  function de00(p, q) {
    const [L1, a1, b1] = p, [L2, a2, b2] = q, C7 = (C) => Math.sqrt(C ** 7 / (C ** 7 + 25 ** 7)), Cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, Gk = 0.5 * (1 - C7(Cm));
    const a1p = (1 + Gk) * a1, a2p = (1 + Gk) * a2, C1 = Math.hypot(a1p, b1), C2 = Math.hypot(a2p, b2), hh = (x, y) => { if (!x && !y) return 0; const t = Math.atan2(y, x) / RAD; return t < 0 ? t + 360 : t; }, h1 = hh(a1p, b1), h2 = hh(a2p, b2);
    let dh = 0; if (C1 * C2) { dh = h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
    const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin(dh / 2 * RAD), Lm = (L1 + L2) / 2, Cp = (C1 + C2) / 2;
    let hm = h1 + h2; if (C1 * C2) { if (Math.abs(h1 - h2) > 180) hm += hm < 360 ? 360 : -360; hm /= 2; }
    const Tt = 1 - 0.17 * Math.cos((hm - 30) * RAD) + 0.24 * Math.cos(2 * hm * RAD) + 0.32 * Math.cos((3 * hm + 6) * RAD) - 0.2 * Math.cos((4 * hm - 63) * RAD);
    const SL = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SCc = 1 + 0.045 * Cp, SH = 1 + 0.015 * Cp * Tt, RT = -2 * C7(Cp) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * RAD);
    return Math.sqrt((dL / SL) ** 2 + (dC / SCc) ** 2 + (dH / SH) ** 2 + RT * (dC / SCc) * (dH / SH));
  }
  const planck = (K) => { const t = 1e3 / K, x = K <= 4000 ? -0.2661239 * t ** 3 - 0.2343589 * t ** 2 + 0.8776956 * t + 0.17991 : -3.0258469 * t ** 3 + 2.1070379 * t ** 2 + 0.2226347 * t + 0.24039;
    const y = K <= 2222 ? -1.1063814 * x ** 3 - 1.3481102 * x ** 2 + 2.18555832 * x - 0.20219683 : K <= 4000 ? -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867 : 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483; return [x, y]; };
  const wOf = ([x, y]) => [x / y, 1, (1 - x - y) / y], xyOf = (v) => { const s = v[0] + v[1] + v[2] || 1; return [v[0] / s, v[1] / s]; };
  const mccamy = ([x, y]) => { const n = (x - 0.332) / (0.1858 - y); return 449 * n ** 3 + 3525 * n ** 2 + 6823.3 * n + 5520.33; };
  const adapt = (v, ws, wd) => { const s = mv(MB, ws), d = mv(MB, wd), c = mv(MB, v); return mv(MBi, [c[0] * d[0] / s[0], c[1] * d[1] / s[1], c[2] * d[2] / s[2]]); };
  const BG = { white: ["Цагаан цикло", "#f4f4f2"], gray: ["Саарал (18 %)", "#9e9e9e"], sand: ["Элсэн шар", "#d6b98c"], teal: ["Хар ногоон", "#0f766e"], pink: ["Ягаан", "#f9a8d4"] };
  const GC = { red: ["Улаан", "#b91c1c"], navy: ["Хар хөх", "#1e3a8a"], ivory: ["Цайвар шаргал", "#f2ecdc"], emerald: ["Маргад", "#047857"], black: ["Хар", "#111827"], mustard: ["Гичийн шар", "#ca8a04"] };
  const WB = { card: "Саарал карт (хэмжсэн)", day: "Өдрийн (5500 K)", tung: "Вольфрам (3200 K)", auto: "Автомат (саарал ертөнц)" };
  const SHOT = { 0: "Урд", 45: "3/4", 90: "Хажуу", 180: "Ар" }, TURNS = [0, 45, 90, 180];
  /* ---- 3D: цикло, эргэдэг тавцан, загвар өмсөгч + даашинз, камер штативтай, софтбокс, саарал карт, кадрын пирамид ---- */
  const bgM = own(X, "#f4f4f2", { r: 0.95, side: true }), cove = new T.CylinderGeometry(0.9, 0.9, 6, 16, 1, true, Math.PI * 1.5, Math.PI / 2); cove.rotateX(Math.PI / 2); list.push(bgM, cove);
  const wall = X.box(0.08, 5.6, 6, bgM); X.add(wall, WX - 0.04, 0.9, 0); const flo = X.box(4.2, 0.02, 6, bgM); X.add(flo, WX + 0.9 + 2.1, 0, 0); const cv = new T.Mesh(cove, bgM); X.add(cv, WX + 0.9, 0.9, 0); X.tag(wall, "Цикло (дэвсгэр)");
  const tt = new T.Group(); X.add(tt, MX, 0, 0); const plate = X.cyl(0.75, 0.8, 0.06, "#334155", { m: 0.3 }); tt.add(plate); X.tag(plate, "Эргэдэг тавцан");
  const av = avatar(X, { H, B: 86, W: 66, Hp: 92, can: CAN["8"], sc: SC, col: SKIN }); av.g.position.y = 0.06; tt.add(av.g); list.push(av);
  const bd = av.bd, dg = ringGeo(14, 36), dm = own(X, "#b91c1c", { r: 0.8, side: true }), dress = new T.Mesh(dg, dm); list.push(dg, dm);
  const SR = shellRings(bd, (i, y, C) => (C != null ? C + (i >= 3 ? 7 : 2) : lerp(bd.torso[8].C + 8, 150, (i - 8) / 6)), bd.Lm.knee + 6); setRings(dg, SR); dress.scale.setScalar(SC); dress.position.y = 0.06; tt.add(dress); X.tag(dress, "Даашинз — бүтээгдэхүүн");
  const cam = new T.Group(), head = new T.Group(), col = X.cyl(0.035, 0.035, 1, "#475569", { m: 0.5 }); cam.add(col, head);
  [0, 1, 2].forEach((i) => { const a = i * TAU / 3, lg = X.cyl(0.02, 0.025, 1.1, "#334155", { m: 0.5 }); lg.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42); lg.rotation.set(-Math.sin(a) * 0.38, 0, Math.cos(a) * 0.38); cam.add(lg); });
  const body = X.rbox(0.36, 0.26, 0.2, 0.03, "#111827"); body.position.y = -0.13; const lens = X.cyl(0.075, 0.085, 1, "#1f2937", { m: 0.4 }); lens.rotation.z = Math.PI / 2; lens.position.x = -0.16; head.add(body, lens);
  X.add(cam, 3, 0, 0); X.tag(body, "Камер (24×36 мм, босоо кадр)"); const cl = X.label("Камер", [3, 2, 0]);
  const sbM = own(X, "#ffffff", { e: "#ffffff", ei: 1 }), sb = X.rbox(1.1, 1.3, 0.1, 0.04, sbM); list.push(sbM); X.add(sb, -3.4, 2.2, -2.3, -0.6); X.tag(sb, "Софтбокс — гэрлийн өнгөний температур");
  const st = X.cyl(0.03, 0.04, 2.2, "#475569"); X.add(st, -3.4, 0, -2.3);
  const card = X.box(0.26, 0.34, 0.012, "#7f7f7f", { r: 0.95 }); X.add(card, -4.2, 2.3, 0.9, 1.2); X.tag(card, "18 %-ийн саарал карт");
  const fr = pline(X, 16, "#facc15", null, { seg: true, op: 0.85 }); list.push(fr);
  const lcd = board(X, 3.0, 3.75, 0.9, { px: 640, bg: "#0b1220" }); X.add(lcd.g, 6.0, 0, -1.7, -0.55); X.tag(lcd.g, "Камерын дэлгэц — кадр, гажилт, ΔE00");
  let G = null, shots = [], rot = 0, rotT = 0;
  const gd = gate(12);
  /* ---- нүхэн камерын проекц (см, мм) ---- */
  function geom(hcO) {
    const f = nset(P.f, 24, 200, 85), d = nset(P.d, 1.5, 5.2, 4), hc = hcO ?? nset(P.hc, 30, 200, 100), Dc = d * 100, ym = H / 2, aim = P.aim !== "level";
    const th = aim ? Math.atan2(ym - hc, Dc) : 0, cs = Math.cos(th), sn = Math.sin(th);
    const vp = (y, D = Dc) => { const dy = y - hc; return f * (-D * sn + dy * cs) / (D * cs + dy * sn); }, sp = (y, D = Dc) => f / (D * cs + (y - hc) * sn);
    const top = vp(H), bot = vp(0), shift = aim ? 0 : clamp(-(top + bot) / 2, -12, 12), fill = (top - bot) / 36;
    const cut = top + shift > 18 || bot + shift < -18, mT = 18 - (top + shift), mB = bot + shift + 18;
    const legT = bd.Lm.crotch / H, legI = (vp(bd.Lm.crotch) - bot) / (top - bot), headT = (H - bd.Lm.chin) / H, headI = (top - vp(bd.Lm.chin)) / (top - bot);
    const ks = Math.atan(12 * Math.abs(Math.tan(th)) / f) / RAD;
    return { f, d, hc, th, vp, sp, top, bot, shift, fill, cut, mT, mB, legE: (legI / legT - 1) * 100, headE: (headI / headT - 1) * 100, headI, ks, aim };
  }
  function color(fill) {
    const K = +P.cct || 5500, WL = wOf(planck(K)), g = xyzOf((GC[P.gcol] || GC.red)[1]), b = xyzOf((BG[P.bg] || BG.white)[1]), s = xyzOf(SKIN), n = xyzOf("#7f7f7f");
    const cap = (v) => adapt(v, D65, WL), am = 0.3 * clamp(fill, 0.2, 1), avg = [0, 1, 2].map((i) => (1 - am) * cap(b)[i] + 0.7 * am * cap(g)[i] + 0.3 * am * cap(s)[i]);
    const WA = P.wb === "day" ? wOf(planck(5500)) : P.wb === "tung" ? wOf(planck(3200)) : P.wb === "auto" ? wOf(xyOf(avg)) : WL, out = (v) => adapt(cap(v), WA, D65);
    const de = (v) => de00(labOf(v), labOf(out(v)));
    return { K, WA, Ka: mccamy(xyOf(WA)), dG: de(g), dN: de(n), dB: de(b), sep: de00(labOf(g), labOf(b)), gT: hexOf(g), gR: hexOf(cap(g)), gO: hexOf(out(g)), bO: hexOf(out(b)), sO: hexOf(out(s)), lc: hexOf(WL.map((v) => v / Math.max(...mv(MSi, WL)))) };
  }
  function all() {
    const g = geom(), c = color(g.fill), turn = +P.turn || 0; G = { ...g, ...c, turn, shot: SHOT[turn] || "Урд" };
    G.ok = !g.cut && g.fill >= 0.8 && g.fill <= 0.92 && Math.abs(g.legE) <= 3 && g.ks <= 1.5 && c.dG <= 2;
    const xc = MX + g.d * 100 * SC, yc = g.hc * SC; cam.position.x = xc; col.scale.y = Math.max(0.1, yc - 0.13); head.position.y = yc; head.rotation.z = -g.th; lens.scale.y = 0.12 + g.f / 200 * 0.55; cl.pos = [xc, yc + 0.5, 0]; cl.set(`f ${nf(g.f, 0)} мм · ${nf(g.d, 1)} м · ${nf(g.th / RAD, 1)}°`);
    const cs = Math.cos(g.th), sn = Math.sin(g.th), pts = [], C = [xc, yc, 0], cor = [[-12, -18], [12, -18], [12, 18], [-12, 18]].map(([u, v]) => { const vv = (v - g.shift) / g.f, uu = u / g.f, dir = [-cs + vv * sn, sn + vv * cs, uu], t = (MX - xc) / dir[0]; return [xc + t * dir[0], yc + t * dir[1], t * dir[2]]; });
    cor.forEach((p, i) => { pts.push(C, p, p, cor[(i + 1) % 4]); }); fr.set(pts);
    bgM.color.copy(X.col((BG[P.bg] || BG.white)[1])); dm.color.copy(X.col((GC[P.gcol] || GC.red)[1])); sbM.emissive.copy(X.col(c.lc)); sbM.color.copy(X.col(c.lc)); card.visible = P.wb === "card";
    rotT = turn * RAD; draw(); curve();
  }
  // кадрын дүрс: даашинз, хөл, гар, толгой — эргэлтийн өнцгөөр харагдах өргөн
  function draw() {
    if (!G) return; const g = G, ph = rot, cp = Math.abs(Math.cos(ph)), spn = Math.abs(Math.sin(ph)), hw = (a, b) => Math.sqrt((a * cp) ** 2 + (b * spn) ** 2);
    lcd.scr.set((c, W, Hh) => {
      const k = 12.5, fx = 24, fy = 70, fw = 24 * k, fh = 36 * k, X0 = fx + fw / 2, Y0 = fy + fh / 2, U = (u) => X0 + u * k, V = (v) => Y0 - (v + g.shift) * k;
      c.save(); c.beginPath(); c.rect(fx, fy, fw, fh); c.clip(); c.fillStyle = g.bO; c.fillRect(fx, fy, fw, fh);
      const DW = g.d * 100 + (MX - WX) / SC; c.strokeStyle = "rgba(15,23,42,0.35)"; c.lineWidth = 2; [-90, 90].forEach((z) => { c.beginPath(); c.moveTo(U(z * g.sp(0, DW)), V(g.vp(0, DW))); c.lineTo(U(z * g.sp(260, DW)), V(g.vp(260, DW))); c.stroke(); });
      const poly = (rs, col2) => { c.fillStyle = col2; c.beginPath(); rs.forEach((r, i) => { const x = U((r.x * Math.cos(ph) - r.w) * g.sp(r.y)), y = V(g.vp(r.y)); i ? c.lineTo(x, y) : c.moveTo(x, y); }); for (let i = rs.length - 1; i >= 0; i--) { const r = rs[i]; c.lineTo(U((r.x * Math.cos(ph) + r.w) * g.sp(r.y)), V(g.vp(r.y))); } c.closePath(); c.fill(); };
      bd.legs.forEach((lg) => poly(lg.map((r) => ({ y: r.y, x: r.x, w: hw(r.a, r.b) })), g.sO));
      poly([0, 1].map((i) => ({ y: bd.torso[i].y, x: 0, w: hw(bd.torso[i].a, bd.torso[i].b) })), g.sO); poly(SR.map((r) => ({ y: r.y, x: 0, w: hw(r.a, r.b) })), g.gO);
      const a = bd.arm; [-1, 1].forEach((s) => poly([[a.y, a.r1], [a.y - a.l1, a.r2], [a.y - a.l1 - a.l2, a.r3], [a.y - a.l1 - a.l2 - a.lh, a.r3 * 0.8]].map(([y, r]) => ({ y, x: s * a.x, w: r })), g.sO));
      const hy = V(g.vp(bd.head.y)), hr = (g.vp(bd.head.y + bd.head.ry) - g.vp(bd.head.y - bd.head.ry)) / 2 * k; c.fillStyle = g.sO; c.beginPath(); c.ellipse(X0, hy, hw(bd.head.rx, bd.head.rz) * g.sp(bd.head.y) * k, Math.abs(hr), 0, 0, TAU); c.fill();
      c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 1; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(fx + fw * i / 3, fy); c.lineTo(fx + fw * i / 3, fy + fh); c.moveTo(fx, fy + fh * i / 3); c.lineTo(fx + fw, fy + fh * i / 3); c.stroke(); }
      c.restore(); c.strokeStyle = g.cut ? "#ef4444" : g.ok ? "#22c55e" : "#e2e8f0"; c.lineWidth = 4; c.strokeRect(fx, fy, fw, fh);
      txt(c, `${g.shot} кадр · ${g.aim ? "чиглүүлсэн" : `тэгш, shift ${nf(g.shift, 1)} мм`}`, fx, 36, { f: F(22, 800), c: "#e2e8f0", mw: W - 40 });
      const L1 = [["Дүүргэлт", `${nf(g.fill * 100, 0)} %`, g.fill >= 0.8 && g.fill <= 0.92 && !g.cut], ["Хөлийн урт", `${g.legE >= 0 ? "+" : ""}${nf(g.legE, 1)} %`, Math.abs(g.legE) <= 3], ["Толгой", `${g.headE >= 0 ? "+" : ""}${nf(g.headE, 1)} %`, Math.abs(g.headE) <= 4],
        ["Босоо шугам", `${nf(g.ks, 2)}°`, g.ks <= 1.5], ["Гэрэл", `${g.K} K`, true], ["ЦТ (AWB)", `${nf(g.Ka, 0)} K`, true], ["ΔE00 хувцас", nf(g.dG, 2), g.dG <= 2], ["ΔE00 саарал", nf(g.dN, 2), g.dN <= 2], ["Хувцас/дэвсгэр", nf(g.sep, 1), g.sep >= 20]];
      L1.forEach(([n, v, ok], i) => { const y = 92 + i * 50; txt(c, n, fx + fw + 22, y, { f: F(19, 700), c: "#94a3b8", mw: 140 }); txt(c, v, W - 18, y, { f: F(22, 800), c: ok ? "#e2e8f0" : "#f87171", a: "right", mw: 130 }); });
      [["Жинхэнэ", g.gT], ["Засваргүй", g.gR], ["Засвартай", g.gO]].forEach(([n, h2], i) => { const x = fx + fw + 22 + i * 98, y = 560; c.fillStyle = h2; c.fillRect(x, y, 84, 84); c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x, y, 84, 84); txt(c, n, x + 42, y + 104, { f: F(16, 700), c: "#cbd5e1", a: "center", mw: 94 }); });
      txt(c, `Кадрууд: ${TURNS.map((t) => (shots.some((s) => s.t === t && s.ok) ? "✓" : "·") + SHOT[t]).join("  ")}`, fx, Hh - 34, { f: F(20, 800), c: "#e2e8f0", mw: W - 40 });
    });
  }
  function curve() {
    const pts = []; for (let h = 30; h <= 200; h += 10) pts.push([h, +geom(h).legE.toFixed(2)]);
    X.plotSet(0, pts); X.plotSet(1, shots.map((s) => [s.hc, s.le]).sort((a, b) => a[0] - b[0]));
  }
  const rowOf = (s) => X.row([s.n, s.f, +nf(s.d, 2), s.hc, +nf(s.th, 1), +nf(s.fill * 100, 1), +nf(s.le, 1), +nf(s.hi, 3), +nf(s.ks, 2), +nf(s.de, 2), s.ok ? "хэрэглэнэ" : s.cut ? "тасарсан" : "дахин авах"]);
  function verdict() {
    const last = TURNS.map((t) => [...shots].reverse().find((s) => s.t === t)).filter(Boolean), okA = TURNS.every((t) => shots.some((s) => s.t === t && s.ok));
    const fl = last.map((s) => s.fill), cons = last.length === 4 && Math.max(...fl) - Math.min(...fl) <= 0.04 && last.every((s) => s.f === last[0].f && Math.abs(s.d - last[0].d) <= 0.1);
    const ck = [["4 өнцгийн (урд, 3/4, хажуу, ар) зөв кадр", okA], ["кадрууд нэг ижил хүрээ, линз, зайтай (дүүргэлтийн зөрүү ≤ 4 %)", cons], ["бүх кадрт хөлийн уртын гажилт ≤ 3 %, босоо шугам ≤ 1.5°", last.length > 0 && last.every((s) => Math.abs(s.le) <= 3 && s.ks <= 1.5)], ["бүх кадрт өнгөний алдаа ΔE00 ≤ 2", last.length > 0 && last.every((s) => s.de <= 2)], [`хувцас дэвсгэрээс ялгарна (ΔE00 ${nf(G.sep, 1)} ≥ 20)`, G.sep >= 20]];
    const n = ck.filter((c) => c[1]).length; X.result(`<b>Лукбук ${n}/${ck.length}.</b> ` + ck.map(([t, ok]) => `${mark(ok)} ${t}`).join("; ") + ".");
  }

  const I = {
    title: "Бүтээгдэхүүний зураг ба лукбук: камерын проекц, пропорцын гажилт, цагаан тэнцвэр ба өнгөний алдаа ΔE00",
    goal: "Даашинзны лукбукийн 4 өнцгийн (урд, 3/4, хажуу, ар) кадрыг <b>ижил хүрээтэй</b> авах: фокусын урт, зай, камерын өндрөөр кадрын дүүргэлтийг 80–92 %-д барьж, хазайлтаас үүсэх <b>хөлийн уртын гажилт ≤ 3 %</b>, босоо шугамын нийлэлт ≤ 1.5° байлгах; гэрлийн өнгөний температурт тохирох <b>цагаан тэнцвэр</b> сонгож хувцасны өнгөний алдааг ΔE00 ≤ 2 болгох; дэвсгэрийн өнгийг хувцаснаас ялгарах (ΔE00 ≥ 20)-аар сонгох.",
    kit: ["Камер 24×36 мм (босоо кадр), 24–200 мм объектив", "Штатив, эргэдэг тавцан", "Цикло дэвсгэр (5 өнгө)", "Софтбокс (3200/4300/5500 K)", "18 %-ийн саарал карт", "Студийн загвар 1:4"],
    theory: "<p><b>Нүхэн камер:</b> v = f·Y<sub>c</sub>/Z<sub>c</sub> (мм). Камер θ өнцгөөр хазайсан үед Z<sub>c</sub> = D·cosθ + Δy·sinθ — камерт ойр хэсэг томорно. Кадрын дүүргэлт ≈ f·H/(D·36). Хөлийн уртын гажилт = (v<sub>алцаа</sub> − v<sub>шал</sub>)/(v<sub>орой</sub> − v<sub>шал</sub>) ÷ (h<sub>алцаа</sub>/H) − 1. Тэгш (θ = 0) камерт бүх биеийн хавтгай нэг масштабтай — гажилтгүй; доороос дээш хазайлгавал хөл уртсана, дээрээс доош — богиносно, толгой томорно.</p>" +
      "<p><b>Босоо шугамын нийлэлт (keystone):</b> алга болох цэг v = f/tanθ, кадрын захад δ = atan(12·tanθ/f). Урт фокус ба хол зай θ-г багасгана; shift (±12 мм) объектив нь камерыг тэгш барьж кадрыг шилжүүлнэ.</p>" +
      "<p><b>Өнгө:</b> гэрэл — Планкийн шугамын xy (Kim et al. 2002), камер дасалгүй бүртгэнэ: XYZ<sub>c</sub> = Брэдфорд(D65 → W<sub>гэрэл</sub>); цагаан тэнцвэр: Брэдфорд(W<sub>таамаг</sub> → D65). Таамаг цагаан: саарал карт — жинхэнэ гэрэл; урьдчилсан — 5500/3200 K; саарал ертөнц — кадрын дундаж өнгө (өнгөт дэвсгэр том хувьтай бол хазайна). Ялгаа ΔE00 (CIEDE2000, CIE 142:2001); ЦТ-ийг Маккамигаар xy → K. Цахим худалдаанд ΔE00 ≤ 2 (сургалтын босго).</p>",
    safety: "Штативын хөлийг бүрэн дэлгэж, гэрлийн тавиурыг элсэн уутаар дарна; кабелийг шалан дээр наана. Софтбокс, вольфрам гэрэл халдаг — даавуунд ойртуулахгүй. Загвар өмсөгчийн зургийг гэрээгээр зөвшөөрсөн хүрээнд л ашиглана.",
    steps: ["Дэвсгэр ба хувцасны өнгөний ялгаралтыг шалга", "Фокусын урт, зайгаар кадрын дүүргэлтийг тааруул", "Камерын өндөр, чиглэлээр гажилтыг багасга", "Цагаан тэнцвэрийг гэрэлд тааруул", "4 өнцгийн кадрыг ав", "Лукбукийг дүгнэ"],
    params: [
      { k: "f", n: "Фокусын урт", u: "мм", min: 24, max: 200, step: 1, v: 50 },
      { k: "d", n: "Камерын зай", u: "м", min: 1.5, max: 5.2, step: 0.05, v: 2.4 },
      { k: "hc", n: "Камерын өндөр", u: "см", min: 30, max: 200, step: 1, v: 160 },
      { k: "aim", n: "Камерын чиглэл", opts: [["aim", "Загварын төв рүү хазайлгах"], ["level", "Тэгш + shift объектив"]], v: "aim" },
      { k: "turn", n: "Эргэдэг тавцан", opts: TURNS.map((t) => [String(t), `${SHOT[t]} (${t}°)`]), v: "0" },
      { k: "bg", n: "Дэвсгэр", opts: Object.keys(BG).map((k) => [k, BG[k][0]]), v: "white" },
      { k: "gcol", n: "Хувцасны өнгө", opts: Object.keys(GC).map((k) => [k, GC[k][0]]), v: "red" },
      { k: "cct", n: "Гэрлийн өнгөний температур", opts: [["5500", "5500 K — LED өдрийн"], ["4300", "4300 K — холимог"], ["3200", "3200 K — вольфрам"]], v: "3200" },
      { k: "wb", n: "Цагаан тэнцвэр", opts: Object.keys(WB).map((k) => [k, WB[k]]), v: "day" },
    ],
    actions: [{ k: "shot", n: "Кадр авах", pri: true, icon: "rec" }, { k: "next", n: "Дараагийн өнцөг", icon: "shuffle" }, { k: "opt", n: "Гажилтгүй тохиргоо", icon: "zap" }, { k: "clr", n: "Кадруудыг арилгах", icon: "x" }, { k: "res", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Камерын өндөр, см", y: "Хөлийн уртын гажилт, %", type: "line", series: [{ n: "Одоогийн f, зай", c: "#2563eb" }, { n: "Авсан кадрууд", c: "#e11d48" }], lines: [{ y: 3, n: "+3 %", c: "#16a34a" }, { y: -3, n: "−3 %", c: "#16a34a" }] },
    cols: ["Кадр", "f, мм", "d, м", "Камер, см", "Хазайлт, °", "Дүүргэлт, %", "Хөлийн гажилт, %", "Толгой/өндөр", "Босоо шугам, °", "ΔE00", "Дүгнэлт"],
    view: { pos: [-0.2, 5.2, 15], target: [-0.2, 2.2, 0] },
    reset() { shots = []; rot = rotT = (+P.turn || 0) * RAD; tt.rotation.y = Math.PI / 2 + rot; X.plotClear(); all(); X.result(null); },
    onParam(k) { all(); X.step(k === "bg" || k === "gcol" ? 0 : k === "f" || k === "d" ? 1 : k === "hc" || k === "aim" ? 2 : k === "cct" || k === "wb" ? 3 : 4); },
    onAction(k) {
      if (k === "shot") { const s = { t: G.turn, n: G.shot, f: G.f, d: G.d, hc: G.hc, th: G.th / RAD, fill: G.fill, le: G.legE, hi: G.headI, ks: G.ks, de: G.dG, cut: G.cut, ok: G.ok }; shots.push(s); if (shots.length > 40) shots.shift(); rowOf(s); curve(); draw(); X.step(4); if (!s.ok) X.note("Кадр шаардлага хангахгүй — дэлгэцийн улаан утгыг засна уу", true); }
      else if (k === "next") { const i = TURNS.indexOf(G.turn); X.setParam("turn", String(TURNS[(i + 1) % 4])); all(); }
      else if (k === "opt") { const ym = H / 2; X.setParam("hc", Math.round(ym)); let d = nset(P.f, 24, 200, 50) * H / (0.86 * 36) / 100; if (d > 5.2 || d < 1.5) { d = clamp(d, 1.5, 5.2); X.setParam("f", clamp(Math.round(0.86 * 36 * d * 100 / H), 24, 200)); } X.setParam("d", Math.round(d * 20) / 20); all(); X.step(1); X.step(2); X.note("Камерыг загварын дунд өндөрт, тэгш чиглэлээр — гажилт хамгийн бага"); }
      else if (k === "clr") { shots = []; curve(); draw(); }
      else if (k === "res") { verdict(); X.step(5); }
    },
    tick(dt) {
      if (Math.abs(rotT - rot) > 1e-3) { const s = Math.sign(rotT - rot); rot += s * Math.min(Math.abs(rotT - rot), 1.6 * dt); tt.rotation.y = Math.PI / 2 + rot; if (gd(dt) || Math.abs(rotT - rot) <= 1e-3) draw(); }
    },
    read() { if (!G) return []; return [["Дүүргэлт", nf(G.fill * 100, 0), "%"], ["Хөлийн гажилт", nf(G.legE, 1), "%"], ["ΔE00", nf(G.dG, 2)], ["Кадр", String(shots.length)]]; },
    busy: () => Math.abs(rotT - rot) > 1e-3,
    snap: () => ({ s: shots.map((s) => [s.t, s.f, +s.d.toFixed(2), s.hc, +s.th.toFixed(2), +s.fill.toFixed(4), +s.le.toFixed(2), +s.hi.toFixed(4), +s.ks.toFixed(3), +s.de.toFixed(2), s.cut ? 1 : 0, s.ok ? 1 : 0]) }),
    load(s) {
      if (!s || !Array.isArray(s.s)) return;
      shots = s.s.slice(-40).filter((r) => Array.isArray(r) && r.length >= 12 && TURNS.includes(+r[0])).map((r) => ({ t: +r[0], n: SHOT[+r[0]], f: nset(r[1], 24, 200, 50), d: nset(r[2], 1.5, 5.2, 2.4), hc: nset(r[3], 30, 200, 100), th: nset(r[4], -90, 90, 0), fill: nset(r[5], 0, 5, 0), le: nset(r[6], -100, 100, 0), hi: nset(r[7], 0, 1, 0), ks: nset(r[8], 0, 90, 0), de: nset(r[9], 0, 100, 0), cut: !!r[10], ok: !!r[11] }));
      if (G) { curve(); draw(); }
    },
    dispose() { disposeAll(list); },
  };
  return I;
};

L.sim("fash", (X, mode, sub) => (M[mode] || M.design)(X, sub));
})();
