/* surgalt.mn — лабораторийн хөдөлгүүр «rail»: төмөр замын хөдөлгөөний зохион байгуулалт (ангилал «railops»).
   move   — нэг замт шугамын 4 замтай өртөө, маршрут-релейн төвлөрсөн түгжээ (МРЦ): маршрут бэлтгэх (сум хөрвүүлэх → түгжих →
            дохио нээх), дайсагнагч маршрутын матриц, хэсэгчилсэн задрал, ойртолтын түгжээ (3 мин хоцрогдолтой цуцлалт),
            зөрлөг/гүйцэлт, замын ашигтай урт, өртөөний интервал τ_нп, τ_скр, хагас автомат блокировк (ПАБ), саатлын оноо
   signal — хос замт хэсгийн автоблокировк (АБ): замын хэлхээ (дамжуулах шугамын тэгшитгэл, хэвийн/шунтын/хяналтын горим,
            шунтын мэдрэг чанар R_ш ≥ 0.06 Ом), 3 ба 4 утгат дохионы логик, l_бл ↔ тоормосны зам v²/2b, интервал
            I = 0.06·(k·l_бл + l_г.т)/v, гэмтлийн аюулгүй төлөв (fail-safe), туйлшрал ээлжлэх
   disp   — нэг замт 6 зөрлөгтэй хэсгийн бодит хугацааны диспетчер: зөрөлт/гүйцэлтийн цэгийн шийдэл, хуваарийг урагш
            тархаах (alternative graph), жигнэсэн саатал Σw·d, greedy ба салаалж хязгаарлах (B&B) шийдэгч, гүйцэтгэлийн график
   graph  — хөдөлгөөний график төлөвлөх: графикийн үе T = t′ + t″ + τ_нп + τ_скр + t_рз, хязгаарлах хэсэг,
            N = (1440 − t_тех)·α_н/T, зэрэгцээ ба зэрэгцээ бус график, хасах коэффициент ε, хэсгийн ба техникийн хурд
   net    — уурхай → хилийн боомт шинэ шугамын трасс: seeded газрын гадарга, эргэлтийн цэг ба муруй, уртааш профиль (удирдах
            өгсүүр + муруйн эсэргүүцэл 700/R), зүсэлт–дүүргэлт, Q = (F_к − P·g(w′+i))/(g(w″+i)), зөрлөгийн зай → нэвтрүүлэх
            ба тээвэрлэх чадвар, 1520/1435 мм царигийн шилжүүлэн ачилт, CAPEX/OPEX/NPV-ээр хувилбар харьцуулах
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; диорам масштабтай (хөндлөн масштаб томруулсан), тооцоо м, км, мин, т, $-оор.
   Кадр бүрд геометр, материал үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, GR = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < 0 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? (v < 0 ? "−" : "") + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Date.now() * 2654435761 >>> 0) || 1;
const hm = (min) => { if (!Number.isFinite(min)) return "—"; let m = Math.round(min); m = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const hms = (sec) => { if (!Number.isFinite(sec)) return "—"; const s = Math.max(0, Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
// imesh — динамик InstancedMesh (col — анхны instanceColor-ийг эхний рендерээс өмнө үүсгэнэ)
function imesh(X, geo, mt, n, parent, col) { const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); for (let i = 0; i < Math.max(1, n); i++) hide(m, i); if (col) { const c = X.col(col); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, c); } return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const upd = (...ims) => { for (const im of ims) U(im); };
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const cylG = (r, h, x = 0, y = 0, z = 0, seg = 12, r2) => { const g = new T.CylinderGeometry(r, r2 ?? r, h, seg); g.translate(x, y + h / 2, z); return g; };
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
// хөлтэй дэлгэц (X.screen): {g, scr}
function stand(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(s * w * 0.38, 0, -0.06); g.add(leg); }); }
  return { g, scr };
}
// заагчийн цохилт: ptr.hit(obj) — сүүлийн даралтын туяагаар объектыг огтолно (uv, instanceId, point)
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}
// тэгш өнцөгт шошго (Sprite): зөвхөн өөрчлөгдөхөд дахин зурна
function plate(X, w = 0.7) {
  const [cv, c] = canvas(192, 64), tex = ctex(cv), sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  sp.scale.set(w, w / 3, 1); sp.renderOrder = 7; sp.visible = false; X.g.add(sp);
  const S = { sp, k: "", set(t, bg = "#0f172a", fg = "#ffffff") { const k = t + bg + fg; if (k === S.k) return; S.k = k; c.clearRect(0, 0, 192, 64); c.fillStyle = bg; rr(c, 4, 6, 184, 52, 14); c.fill(); txt(c, t, 96, 33, { f: F(t.length > 7 ? 26 : 32, 800), c: fg, a: "center" }); tex.needsUpdate = true; } };
  return S;
}
// төмөр зам: зам төмөр (нэг merged mesh), балласт (merged), дэр модыг InstancedMesh-ээр — нэг удаа барина
function railKit(X, o = {}) {
  const ga = o.ga ?? 0.07, sp = o.sp ?? 0.1, y0 = o.y ?? 0, rails = [], bal = [], sl = [];
  const K = {
    seg(x1, z1, x2, z2) {
      const dx = x2 - x1, dz = z2 - z1, Ln = Math.hypot(dx, dz); if (Ln < 1e-4) return;
      const ry = Math.atan2(-dz, dx), nx = -dz / Ln, nz = dx / Ln, cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
      for (const s of [-1, 1]) { const g = new T.BoxGeometry(Ln + 0.012, 0.016, 0.011); g.rotateY(ry); g.translate(cx + nx * s * ga / 2, y0 + 0.032, cz + nz * s * ga / 2); rails.push(g); }
      const b = new T.BoxGeometry(Ln + 0.05, 0.02, ga * 2.3); b.rotateY(ry); b.translate(cx, y0 + 0.01, cz); bal.push(b);
      const n = Math.max(1, Math.floor(Ln / sp)); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; sl.push([lerp(x1, x2, f), lerp(z1, z2, f), ry]); }
    },
    done() {
      const rm = new T.Mesh(mergeG(rails), own(X, o.rail || "#a1a1aa", { m: 0.8, r: 0.35 })), bm = new T.Mesh(mergeG(bal), own(X, o.bal || "#8b857a", { r: 0.95 }));
      bm.receiveShadow = true; X.g.add(rm, bm);
      const sm = new T.InstancedMesh(new T.BoxGeometry(0.03, 0.012, ga * 1.75), own(X, "#5b4636", { r: 0.9 }), Math.max(1, sl.length));
      sl.forEach(([x, z, ry], i) => put(sm, i, x, y0 + 0.022, z, 1, 1, 1, ry)); U(sm); X.g.add(sm);
      return { rm, bm, sm };
    } };
  return K;
}
// гэрлэн дохионууд: тулгуур, толгой, дэнлүү (InstancedMesh, дэнлүүний өнгө instanceColor-оор)
function sigKit(X, defs, o = {}) {
  const sc = o.s ?? 1, nS = defs.length, nL = defs.reduce((a, d) => a + d.L.length, 0), off = "#27272a";
  const mast = imesh(X, cylG(0.016, 1), own(X, "#9ca3af", { m: 0.6, r: 0.4 }), nS);
  const head = imesh(X, new T.BoxGeometry(1, 1, 1), own(X, "#111827", { r: 0.6 }), nS);
  const lamp = imesh(X, new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), nL, null, off);
  const base = [], cOff = X.col(off); let k = 0;
  const place = (i, x, z, vis = true) => { const d = defs[i], b = base[i], h = (d.h ?? 0.5) * sc, n = d.L.length, ls = 0.042 * sc, hh = n * ls * 1.3 + ls * 0.5;
    if (!vis) { hide(mast, i); hide(head, i); for (let j = 0; j < n; j++) hide(lamp, b + j); return; }
    put(mast, i, x, 0, z, sc, h + hh * 0.3, sc); put(head, i, x, h + hh / 2, z, 0.085 * sc, hh, 0.05 * sc);
    for (let j = 0; j < n; j++) put(lamp, b + j, x, h + hh - ls * 0.9 - j * ls * 1.3, z + (d.f ?? 1) * 0.03 * sc, ls * 0.5, ls * 0.5, ls * 0.5); };
  defs.forEach((d, i) => { base.push(k); k += d.L.length; place(i, d.x, d.z, d.vis !== false); });
  upd(mast, head, lamp);
  const cache = new Array(nL).fill(""), cc = {};
  const colOf = (hex) => cc[hex] || (cc[hex] = X.col(hex));
  return { mast, head, lamp, base, move(i, x, z, vis) { place(i, x, z, vis); upd(mast, head, lamp); },
    // set(i, [hex|null…]) — дохионы дэнлүүнүүдийг асаана; өөрчлөгдсөн үед л буфер шинэчилнэ
    set(i, arr) { let ch = false; const b = base[i]; defs[i].L.forEach((_, j) => { const v = arr[j] || ""; if (cache[b + j] !== v) { cache[b + j] = v; lamp.setColorAt(b + j, v ? colOf(v) : cOff); ch = true; } }); if (ch) lamp.instanceColor.needsUpdate = true; } };
}
// замын дагуух байрлал: Path — хэрчмүүд {len, map(u, o)} ба хуримтлагдсан урт
function Path() {
  const segs = [], cum = [0];
  return { segs, cum, get len() { return cum[cum.length - 1]; },
    push(sg) { segs.push(sg); cum.push(cum[cum.length - 1] + sg.len); },
    cut(n) { segs.length = n; cum.length = n + 1; },
    idx(s) { let i = 0; while (i < segs.length - 1 && cum[i + 1] <= s) i++; return i; },
    at(s, o) { const i = this.idx(s); const sg = segs[i]; if (!sg) { o.hid = true; return o; } sg.map(clamp(s - cum[i], 0, sg.len), o); return o; } };
}
// шулуун хэрчим (загварын координат): u — бодит м, sc — 1 дм-д ногдох м
function lineSeg(a, b, sec, sc, extra = {}) {
  const dx = b[0] - a[0], dz = b[1] - a[1], Ln = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
  return Object.assign({ sec, len: Ln * sc, a, b, map(u, o) { const f = Ln > 0 ? u / (Ln * sc) : 0; o.x = a[0] + dx * f; o.z = a[1] + dz * f; o.ry = ry; o.hid = false; return o; } }, extra);
}
// галт тэрэгний вагонуудыг замын дагуу байрлуулах (нэг InstancedMesh, өнгө instanceColor)
const _pp = { x: 0, z: 0, ry: 0, hid: false, d: 0 };
// массивыг шинээр үүсгэлгүй (tick дотор) — хэсгээс гарсан галт тэрэгийг хасна
function compact(a, Lt) { let j = 0; for (let i = 0; i < a.length; i++) if (a[i].s - a[i].len < Lt) a[j++] = a[i]; a.length = j; }
function placeTrain(im, k0, path, s, cars, o) {
  let off = 0, k = k0; const p = _pp;
  for (const cr of cars) {
    const sc = s - off - cr.l / 2; off += cr.l;
    if (sc < 0) { hide(im, k++); continue; }
    path.at(sc, p); if (p.hid || (o.hideFn && o.hideFn(p, sc))) { hide(im, k++); continue; }
    put(im, k, p.x, o.y ?? 0.035, p.z, cr.l / o.sc * 0.9, cr.h, o.w ?? 0.075, p.ry); im.setColorAt(k, cr.c); k++;
  }
  return k;
}

const M = {};

/* ======================= move — өртөөний төвлөрсөн түгжээ (МРЦ), маршрут, зөрлөг ======================= */
M.move = (X) => {
  const swIn = (r) => { for (const n in r.sw) if (sw[n].pos !== r.sw[n]) return false; return true; };
  const P = X.p, SC = 100, H = 0.25, LA = 6000, LB = 7000, APP = 1500, PF = [-2.4, 2.4], ZT = [0, -1.2, -0.2, 0.8, 1.8];
  // замын хэсгүүд (загварын x,z; зүүнээс баруун тийш) ба хамаарах изоляцтай хэсэг
  const PC = {
    L0: [[-7, -1.2], [-6.4, -1.2], "1СП"], L1m: [[-6.4, -1.2], [-5.9, -1.2], "1СП"], L1d: [[-6.4, -1.2], [-5.9, -0.2], "1СП"],
    L2m: [[-5.9, -0.2], [-5.4, -0.2], "3-5СП"], L3d: [[-5.9, -0.2], [-5.4, 0.8], "3-5СП"], L3m: [[-5.4, 0.8], [-4.9, 0.8], "3-5СП"], L4d: [[-5.4, 0.8], [-4.9, 1.8], "3-5СП"], L4m: [[-4.9, 1.8], [-4.4, 1.8], "3-5СП"],
    T1: [[-5.9, -1.2], [5.9, -1.2], "1П"], T2: [[-5.4, -0.2], [5.4, -0.2], "2П"], T3: [[-4.9, 0.8], [4.9, 0.8], "3П"], T4: [[-4.4, 1.8], [2.6, 1.8], "4П"],
    R1m: [[5.9, -1.2], [6.4, -1.2], "2СП"], R1d: [[5.9, -0.2], [6.4, -1.2], "2СП"], R0: [[6.4, -1.2], [7, -1.2], "2СП"],
    R2m: [[5.4, -0.2], [5.9, -0.2], "4-6СП"], R3d: [[5.4, 0.8], [5.9, -0.2], "4-6СП"], R3m: [[4.9, 0.8], [5.4, 0.8], "4-6СП"], R4d: [[4.9, 1.8], [5.4, 0.8], "4-6СП"], R4m: [[4.4, 1.8], [4.9, 1.8], "4-6СП"],
    R4a1: [[2.6, 1.8], [3.0, 1.8], "8СП"], R4a2: [[3.0, 1.8], [4.4, 1.8], "8СП"], D1: [[3.0, 1.8], [3.4, 2.6], "8СП"], D2: [[3.4, 2.6], [6.6, 2.6], "ТП"] };
  const LT = { 1: ["L0", "L1m"], 2: ["L0", "L1d", "L2m"], 3: ["L0", "L1d", "L3d", "L3m"], 4: ["L0", "L1d", "L3d", "L4d", "L4m"] };
  const RT = { 1: ["R1m", "R0"], 2: ["R2m", "R1d", "R0"], 3: ["R3m", "R3d", "R1d", "R0"], 4: ["R4a1", "R4a2", "R4m", "R4d", "R3d", "R1d", "R0"] };
  const LS = { 1: { 1: 0 }, 2: { 1: 1, 3: 0 }, 3: { 1: 1, 3: 1, 5: 0 }, 4: { 1: 1, 3: 1, 5: 1 } }, RS = { 1: { 2: 0 }, 2: { 2: 1, 4: 0 }, 3: { 2: 1, 4: 1, 6: 0 }, 4: { 2: 1, 4: 1, 6: 1, 8: 0 } };
  const ULEN = { 1: 1180, 2: 1080, 3: 980, 4: 700 };
  const SW = { 1: [[-6.4, -1.2], [-5.9, -1.2], [-5.9, -0.2]], 3: [[-5.9, -0.2], [-5.4, -0.2], [-5.4, 0.8]], 5: [[-5.4, 0.8], [-4.9, 0.8], [-4.9, 1.8]],
    2: [[6.4, -1.2], [5.9, -1.2], [5.9, -0.2]], 4: [[5.9, -0.2], [5.4, -0.2], [5.4, 0.8]], 6: [[5.4, 0.8], [4.9, 0.8], [4.9, 1.8]], 8: [[3.0, 1.8], [3.5, 1.8], [3.4, 2.6]] };
  const SWN = [1, 3, 5, 2, 4, 6, 8], SWSEC = { 1: "1СП", 3: "3-5СП", 5: "3-5СП", 2: "2СП", 4: "4-6СП", 6: "4-6СП", 8: "8СП" };
  const SECS = ["ПЕР-А", "НП", "1СП", "3-5СП", "1П", "2П", "3П", "4П", "2СП", "4-6СП", "8СП", "ТП", "ЧП", "ПЕР-Б"];
  const EX = { 1: [-5.9, 5.9], 2: [-5.4, 5.4], 3: [-4.9, 4.9], 4: [-4.4, 2.6] };
  // гэрлэн дохио: орох (5 дэнлүү: Ш, Н, У, Ш2, Ц), гарах (Н, У), сэлгээний М8 (Х, Ц)
  const cY = "#facc15", cG = "#22c55e", cR = "#ef4444", cW = "#f1f5f9", cB = "#3b82f6";
  const SG = [{ k: "Н", x: -7.0, z: -1.5, L: [cY, cG, cR, cY, cW], h: 0.62 }, { k: "Ч", x: 7.0, z: -1.5, L: [cY, cG, cR, cY, cW], h: 0.62 }];
  for (let k = 1; k <= 4; k++) { SG.push({ k: "Н" + k, x: EX[k][1] - 0.05, z: ZT[k] - 0.3, L: [cG, cR], h: 0.36 }); SG.push({ k: "Ч" + k, x: EX[k][0] + 0.05, z: ZT[k] - 0.3, L: [cG, cR], h: 0.36 }); }
  SG.push({ k: "М8", x: 3.75, z: 2.9, L: [cB, cW], h: 0.3 });
  const SI = (k) => SG.findIndex((s) => s.k === k);
  // маршрутууд: хүлээн авах (arr), явуулах (dep), сэлгээ (sh)
  const RO = [];
  const mkR = (key, name, sig, type, dir, k, ids, extra, sw, ovl) => { const lk = []; for (const id of ids.concat(extra)) { const s = PC[id] ? PC[id][2] : id; if (!lk.includes(s)) lk.push(s); } RO.push({ key, name, sig, type, dir, k, ids: ids.filter((i) => PC[i]), locks: lk, sw, ovl }); };
  for (let k = 1; k <= 4; k++) {
    mkR("o" + k, `Н → ${k}`, SI("Н"), "arr", 1, k, LT[k].concat("T" + k), [], LS[k], k === 1 ? "2СП" : k === 4 ? "8СП" : "4-6СП");
    mkR("O" + k, `Н${k} → Б`, SI("Н" + k), "dep", 1, k, RT[k], ["ЧП", "ПЕР-Б"], RS[k], null);
    mkR("e" + k, `Ч → ${k}`, SI("Ч"), "arr", -1, k, RT[k].slice().reverse().concat("T" + k), [], RS[k], k === 1 ? "1СП" : "3-5СП");
    mkR("E" + k, `Ч${k} → А`, SI("Ч" + k), "dep", -1, k, LT[k].slice().reverse(), ["НП", "ПЕР-А"], LS[k], null);
  }
  mkR("m8", "М8: тупик ↔ 4", SI("М8"), "sh", -1, 4, ["D2", "D1", "R4a1"], ["4П"], { 8: 1 }, null);
  const NR = RO.length, MAXC = 400, MAXST = 60000; // snap-ийн командын ба алхмын дээд хязгаар (60000 × 0.25 с ≈ 4 ц 10 мин — ээлж хүчээр дуусна)
  // simOn — «хамгаалах тупиктэй» горимын одоогийн утга (P.sim-ийг onParam/replay-ээр дагана); бэлтгэсэн маршрут өөрийн түгжсэн
  // хэсгүүдийг q.lk-д хадгална — горим дараа солигдсон ч задрахдаа яг тэдгээрийг чөлөөлнө
  let simOn = false, sim0 = false;
  const lockSet = (r) => simOn || !r.ovl ? r.locks : r.locks.concat(r.ovl);
  // сквозной: нэг замаар хүлээн авах ба мөн тэр чиглэлд явуулах маршрут — хамгаалах хэсэг нь явуулах маршрутад багтана
  const thru = (a, b) => a.type === "arr" && b.type === "dep" && a.dir === b.dir && a.k === b.k;
  function hostile(a, b, A0, B0) {
    if (a === b) return false; let A = A0 || lockSet(a), B = B0 || lockSet(b);
    if (thru(a, b)) A = a.locks; else if (thru(b, a)) B = b.locks;
    if (A.some((s) => B.includes(s))) return true;
    for (const n in a.sw) if (n in b.sw && a.sw[n] !== b.sw[n]) return true; return false;
  }

  /* ---- төлөв ---- */
  let seed = 1, TR = [], R = [], sw = {}, occ = {}, lk = {}, t = 0, acc = 0, run = true, cmds = [], step = 0, pend = null, viol = [], tries = 0, done = false, shReq = null, sh = null, lastArr = { 1: null, "-1": null }, meas = { skr: [], np: [] }, rows = [];
  const g4 = gate(4), g3 = gate(3); let dirty = true, uiKey = "", chartT = 0;
  const vdiv = () => +P.vdiv / 3.6, vmain = () => 80 / 3.6;
  function scen() {
    const r = rng(seed), n = clamp(Math.round(+P.n), 4, 8); TR = []; let tO = 2 + r() * 4, tE = 4 + r() * 5, pO = 0, pE = 0;
    for (let i = 0; i < n; i++) {
      const dir = (i % 2 === 0) === (r() < 0.75) ? 1 : -1, pas = r() < 0.3, len = pas ? 420 : Math.round((620 + r() * 430) / 10) * 10;
      const t0 = dir > 0 ? (tO += 7 + r() * 14) : (tE += 7 + r() * 14);
      const no = pas ? (dir > 0 ? 271 + 2 * pO++ : 272 + 2 * pE++) : (dir > 0 ? 2101 + 2 * i : 2102 + 2 * i);
      TR.push({ id: i, no: String(no), dir, pas, len, t0: t0 * 60, vmax: (pas ? 100 : 80) / 3.6, a: pas ? 0.3 : 0.12, w: pas ? 3 : 1, st: "sched", s: 0, v: 0, k: 0, dl: 0, stops: 0, mv: false, dwell: pas ? 120 : 0, stopAt: Infinity, path: null, routes: [], log: {}, foul: false, plat: false, tIn: null, tOut: null, tArr: null });
    }
    TR.sort((a, b) => a.t0 - b.t0); TR.forEach((tr, i) => (tr.id = i));
    shReq = { t: (14 + r() * 22) * 60, on: false, wait: 0, done: false };
  }
  function resetSim() {
    t = 0; acc = 0; step = 0; R = []; occ = {}; lk = {}; viol = []; tries = 0; done = false; pend = null; sh = null; lastArr = { 1: null, "-1": null }; meas = { skr: [], np: [] }; rows = [];
    sw = {}; for (const n of SWN) sw[n] = { pos: 0, tgt: 0, pr: 0 }; sim0 = simOn = !!P.sim;
    scen(); X.clearRows(); X.result(null); dirty = true; uiKey = "";
  }

  /* ---- маршрут ---- */
  const secOcc = (s) => occ[s] != null;
  function canSet(r) {
    if (R.some((q) => q.r === r)) return "маршрут аль хэдийн бэлэн";
    for (const q of R) if (q.st !== "used" && hostile(r, q.r, null, q.lk)) return `дайсагнагч маршрут «${q.r.name}» бэлэн байна`;
    for (const s of lockSet(r)) { if (secOcc(s)) return `${s} хэсэг эзлэгдсэн`; if (lk[s] && !(thru(lk[s].r, r) && lk[s].r.ovl === s)) return `${s} хэсэг түгжигдсэн`; }
    for (const n in r.sw) if (sw[n].pos !== r.sw[n] && secOcc(SWSEC[n])) return `${n}-р сумын хэсэгт хөдлөх бүрэлдэхүүн байна`;
    return "";
  }
  function setRoute(r, quiet) {
    const why = canSet(r);
    if (why) { tries++; if (!quiet) X.note(`«${r.name}» бэлтгэх боломжгүй: ${why} (түгжээ татгалзав)`, true); return false; }
    const q = { r, st: "mv", tm: 0, tr: null, rel: new Set(), s0: 0, lk: lockSet(r) };
    for (const n in r.sw) sw[n].tgt = r.sw[n];
    for (const s of q.lk) lk[s] = q;
    R.push(q); X.step(0); if (!quiet) X.note(`«${r.name}»: сумыг хөрвүүлж байна…`); dirty = true; return true;
  }
  function releaseSec(q, s) { if (lk[s] === q) delete lk[s]; q.rel.add(s); }
  function dropRoute(q) { for (const s of q.lk) if (lk[s] === q) delete lk[s]; R.splice(R.indexOf(q), 1); dirty = true; }
  function cancel(r) {
    const q = R.find((x) => x.r === r); if (!q) return;
    if (q.st === "used") { X.note(`«${r.name}»: галт тэрэг маршрутаар явж байна — хэсэгчлэн задарна`, true); return; }
    const tr = q.tr;
    if (tr && q.st === "set") {
      const dist = q.s0 - tr.s, bd = tr.v * tr.v / (2 * 0.45) + tr.v * 3;
      if (dist < bd) { X.note(`«${r.name}»: галт тэрэг дохионд хэт ойр (${nf(dist, 0)} м < тоормосны ${nf(bd, 0)} м) — цуцлах боломжгүй`, true); return; }
      q.st = "cxl"; q.tm = r.type === "sh" ? 60 : 180; unassign(q); X.note(`«${r.name}» цуцлагдлаа: ойртолтын хэсэг эзлэгдсэн тул ${r.type === "sh" ? 1 : 3} минутын хугацааны дараа задарна`); dirty = true; return;
    }
    unassign(q); dropRoute(q); X.note(`«${r.name}» цуцлагдав`);
  }
  function unassign(q) { const tr = q.tr; if (!tr) return; if (q.cut != null && tr.s < q.s0) { tr.path.cut(q.cut); tr.routes = tr.routes.filter((x) => x !== q); tr.k = q.r.type === "arr" ? 0 : tr.k; tr.stopAt = Infinity; } q.tr = null; }
  // галт тэрэгт маршрутын хэрчмүүдийг залгах
  function segsFor(r) { return r.ids.map((id) => { const [a, b, sec] = PC[id], rev = r.dir < 0; const sg = lineSeg(rev ? b : a, rev ? a : b, sec, SC); sg.vl = r.k === 1 || r.type === "sh" ? (r.type === "sh" ? 25 / 3.6 : vmain()) : vdiv(); return sg; }); }
  function stageSeg(side, d0, d1, sec, vl) { const z = ZT[1], dir = side * Math.sign(d1 - d0), ry = dir > 0 ? 0 : Math.PI; return { sec, len: Math.abs(d1 - d0), vl, stage: true, map(u, o) { const d = lerp(d0, d1, u / Math.abs(d1 - d0)); o.x = side * (7 + (1 - Math.exp(-d / 1500))); o.z = z; o.ry = ry; o.hid = d > 2600; o.d = d; return o; } }; }
  function assign(q, tr) {
    const r = q.r; q.tr = tr; q.cut = tr.path.segs.length; q.s0 = tr.path.len; tr.routes.push(q);
    for (const sg of segsFor(r)) tr.path.push(sg);
    if (r.type === "arr") { tr.k = r.k; if (tr.pas) tr.stopAt = q.s0 + segOffsetX(tr, q.cut, tr.dir > 0 ? PF[1] - 0.1 : PF[0] + 0.1); }
    if (r.type === "dep") { const side = tr.dir; tr.path.push(stageSeg(side, 0, APP, side > 0 ? "ЧП" : "НП", tr.vmax)); tr.path.push(stageSeg(side, APP, side > 0 ? LB : LA, side > 0 ? "ПЕР-Б" : "ПЕР-А", tr.vmax)); X.step(3); }
    q.end = tr.path.segs.length;
  }
  function segOffsetX(tr, from, x) { let s = 0; for (let i = from; i < tr.path.segs.length; i++) { const sg = tr.path.segs[i]; if (sg.sec === "1П" || sg.sec === "2П" || sg.sec === "3П" || sg.sec === "4П") { return s + Math.abs(x - sg.a[0]) * SC; } s += sg.len; } return s; }

  /* ---- нэг алхам (H сек): сум, маршрут, галт тэрэг, түгжээ задрал ---- */
  function stepSim() {
    t += H; step++;
    // сум хөрвөх
    for (const n of SWN) { const w = sw[n]; if (w.pos !== w.tgt) { w.pr += H / Math.max(0.5, +P.tsw); if (w.pr >= 1) { w.pr = 0; w.pos = w.tgt; dirty = true; } } }
    // маршрутын төлөв
    for (const q of R.slice()) {
      if (q.st === "mv") { if (swIn(q.r)) { q.tm += H; if (q.tm >= 2) { q.st = "set"; dirty = true; X.step(1); } } }
      else if (q.st === "cxl") { q.tm -= H; if (q.tm <= 0) dropRoute(q); }
    }
    // галт тэрэг гаргах (ПАБ: хэсэг чөлөөтэй үед л хөрш өртөө явуулна)
    for (const tr of TR) if (tr.st === "sched" && t >= tr.t0) tr.st = "wait";
    for (const tr of TR) if (tr.st === "wait") {
      const st = tr.dir > 0 ? "ПЕР-А" : "ПЕР-Б", ap = tr.dir > 0 ? "НП" : "ЧП";
      if (!secOcc(st) && !lk[st] && !secOcc(ap) && !lk[ap] && !TR.some((o) => o !== tr && o.st === "run" && o.dir === tr.dir && o.path.segs.length <= 2)) {
        tr.st = "run"; tr.path = Path(); const side = -tr.dir; tr.path.push(stageSeg(side, tr.dir > 0 ? LA : LB, APP, st, tr.vmax)); tr.path.push(stageSeg(side, APP, 0, ap, tr.vmax)); tr.s = Math.min(tr.len, 300); tr.v = tr.vmax * 0.9; tr.mv = true; tr.tIn = t;
      } else tr.dl += H;
    }
    // бэлэн маршрутыг галт тэрэгт оноох
    for (const q of R) if (!q.tr && q.st !== "cxl") {
      const r = q.r;
      if (r.type === "arr") { const tr = TR.find((x) => x.st === "run" && x.dir === r.dir && !x.k && x.path.segs.length === 2); if (tr) assign(q, tr); }
      else if (r.type === "dep") { const tr = TR.find((x) => x.st === "run" && x.dir === r.dir && x.k === r.k && !x.routes.some((y) => y.r.type === "dep") && x.routes.some((y) => y.r.type === "arr")); if (tr) assign(q, tr); }
    }
    // хөдөлгөөн
    for (const tr of TR) if (tr.st === "run") moveTrain(tr);
    shuntStep();
    // эзлэлт
    occ = {};
    for (const tr of TR) if (tr.st === "run") markOcc(tr.path, tr.s - tr.len, tr.s, tr.id);
    if (sh) markOcc(sh.path, sh.s - sh.len, sh.s, "S");
    // хэсэгчилсэн задрал
    for (const q of R.slice()) {
      if (q.st !== "used" || q.r.type === "sh") continue;
      const tr = q.tr; if (!tr) { dropRoute(q); continue; }
      const tail = tr.s - tr.len; let all = true;
      for (let i = q.cut; i < q.end; i++) { const sg = tr.path.segs[i], e = tr.path.cum[i + 1]; if (/^[1-4]П$/.test(sg.sec)) continue; if (sg.stage) { if (tr.st === "done") releaseSec(q, sg.sec); else all = false; continue; } if (tail > e) { if (!q.rel.has(sg.sec) && !segAhead(tr, i, sg.sec, tail)) releaseSec(q, sg.sec); } else all = false; }
      if (q.r.type === "arr") {
        if (!all) continue; if (!q.arr) { q.arr = true; arrived(tr); }
        const ovl = q.r.ovl && q.lk.includes(q.r.ovl) ? q.r.ovl : null; if (ovl && lk[ovl] === q && (tr.v < 0.1 || tr.routes.some((y) => y.r.type === "dep"))) releaseSec(q, ovl);
        if (!ovl || lk[ovl] !== q) dropRoute(q);
      } else if (all || tr.st === "done") dropRoute(q);
    }
    if (shReq && !shReq.done && t >= shReq.t) { if (!shReq.on) { shReq.on = true; X.note("Сэлгээний бригад: «тупикээс 4-р зам руу вагон татах зөвшөөрөл хүсье» — М8 маршрут бэлтгэнэ үү"); dirty = true; } if (!sh) shReq.wait += H; }
    if (!done && TR.every((x) => x.st === "done") && (!shReq || shReq.done) && !sh) { done = true; run = false; X.act("run", { n: "Үргэлжлүүлэх", on: false, icon: "play" }); summary(true); }
    // ээлжийн дээд хугацаа (snap-ийн алхмын хязгаар) — хамтрагч replay-ээр яг энэ цэгт зогсоно
    if (!done && step >= MAXST) { done = true; run = false; X.act("run", { n: "Үргэлжлүүлэх", on: false, icon: "play" }); X.note("Ээлжийн хугацаа (4 ц 10 мин) дууслаа", true); summary(true); }
  }
  function segAhead(tr, i, sec, tail) { for (let j = i + 1; j < tr.path.segs.length; j++) if (tr.path.segs[j].sec === sec && tail <= tr.path.cum[j + 1]) return true; return false; }
  function markOcc(path, a, b, id) { for (let i = 0; i < path.segs.length; i++) { const s0 = path.cum[i], s1 = path.cum[i + 1]; if (s1 > a && s0 < b) occ[path.segs[i].sec] = id; } }
  function eoa(tr) {
    let e = tr.path.len - (tr.path.segs[tr.path.segs.length - 1].stage && tr.routes.some((y) => y.r.type === "dep") ? -1e9 : 25);
    for (const q of tr.routes) if ((q.st === "mv" || q.st === "cxl") && tr.s <= q.s0 + 1) e = Math.min(e, q.s0 - 25);
    if (tr.pas && tr.dwell > 0 && tr.stopAt < Infinity) e = Math.min(e, tr.stopAt);
    return e;
  }
  function moveTrain(tr) {
    const p = tr.path, e = eoa(tr), b = 0.45;
    let vt = Math.sqrt(Math.max(0, 2 * b * (e - tr.s))), i = p.idx(tr.s);
    vt = Math.min(vt, tr.vmax, p.segs[i].vl || tr.vmax);
    // хурдны хязгаарлалт урагшаа (сумаар салаа замд)
    for (let j = i + 1; j < p.segs.length && p.cum[j] - tr.s < 1500; j++) { const vl = p.segs[j].vl || tr.vmax; vt = Math.min(vt, Math.sqrt(vl * vl + 2 * b * Math.max(0, p.cum[j] - tr.s))); }
    // сүүл нь салаа сумыг өнгөртөл хурдыг хязгаарлана
    const tail = tr.s - tr.len; for (let j = 0; j <= i; j++) if (p.cum[j + 1] > tail && p.segs[j].vl) vt = Math.min(vt, Math.max(p.segs[j].vl, j === i ? 0 : p.segs[j].vl));
    const v0 = tr.v;
    tr.v = tr.v < vt ? Math.min(vt, tr.v + tr.a * H) : Math.max(vt, tr.v - 0.9 * H);
    tr.s = Math.min(tr.s + tr.v * H, Math.max(tr.s, e));
    // дохио өнгөрөх → дохио хаагдаж маршрут «ашиглагдсан»
    for (const q of tr.routes) if (q.st === "set" && tr.s > q.s0) { q.st = "used"; dirty = true; if (q.r.type === "dep") { tr.tDep = t; noteSkr(tr); } if (q.r.type === "arr") { tr.tEnt = t; noteNp(tr); } }
    for (const q of tr.routes) if ((q.st === "mv" || q.st === "cxl") && tr.s > q.s0 + 1) { viol.push(`${tr.no}: хориглосон дохиог давсан (SPAD)`); q.st = "used"; }
    // зогсолт, саатал
    const sched = tr.pas && tr.dwell > 0 && tr.s >= tr.stopAt - 3;
    if (tr.v < 0.3) { if (sched) { tr.dwell -= H; if (!tr.plat) { tr.plat = true; if (tr.k !== 1) viol.push(`№${tr.no}: зорчигчийн галт тэрэгийг тавцангүй ${tr.k}-р замд хүлээн авав`); } } else { tr.dl += H; if (tr.mv) { tr.stops++; tr.mv = false; } } }
    else if (tr.v > 1) tr.mv = true;
    if (v0 > 0.3 && tr.v <= 0.3 && tr.k && !tr.foul) { const tl = tr.s - tr.len, j = p.idx(Math.max(0, tl)); if (/СП/.test(p.segs[j].sec) && !tr.routes.some((y) => y.r.type === "dep")) { tr.foul = true; viol.push(`№${tr.no} (${tr.len} м) ${tr.k}-р замд багтсангүй (ашигтай урт ${ULEN[tr.k]} м): сүүл нь ${p.segs[j].sec}-д — габарит зөрчил`); dirty = true; } }
    if (tr.s - tr.len > p.len - 1) { tr.st = "done"; tr.tOut = t; finishRow(tr); dirty = true; }
  }
  function arrived(tr, q) { tr.tArr = t; lastArr[tr.dir] = { t, no: tr.no }; }
  function noteSkr(tr) { const o = lastArr[-tr.dir]; if (o && t - o.t < 1200) meas.skr.push((t - o.t) / 60); }
  function noteNp(tr) { const o = lastArr[-tr.dir]; if (o && t - o.t < 1200) meas.np.push((t - o.t) / 60); }
  function finishRow(tr) { const d = tr.dl / 60 + tr.stops * 3; rows.push(tr); X.row([`№${tr.no}`, tr.dir > 0 ? "тэгш бус (А→Б)" : "тэгш (Б→А)", tr.pas ? "зорчигч" : "ачаа", tr.len, tr.k || "—", hm(600 + tr.t0 / 60), hm(600 + t / 60), +nf(d, 1), +nf(d * tr.w, 1), tr.foul || tr.plat && tr.k !== 1 ? "зөрчил" : tr.stops ? `${tr.stops} зогсолт` : "саадгүй"]); }

  /* ---- сэлгээ: тупикээс 4-р зам руу вагон татаад буцах ---- */
  function shuntStep() {
    const q = R.find((x) => x.r.type === "sh");
    if (!sh && q && q.st === "set") {
      sh = { path: Path(), s: 0, v: 0, len: 110, ph: 0, q }; for (const sg of segsFor(q.r)) sh.path.push(sg); sh.path.push(lineSeg([2.6, 1.8], [-1.0, 1.8], "4П", SC, { vl: 25 / 3.6 }));
      sh.s = 140; q.st = "used"; dirty = true; if (shReq) { shReq.done = true; shReq.on = false; }
    }
    if (!sh) return;
    const tgt = sh.ph === 0 ? sh.path.len - 20 : sh.ph === 2 ? 140 : sh.s, b = 0.3;
    if (sh.ph === 1) { sh.wt = (sh.wt || 0) + H; if (sh.wt > 90) sh.ph = 2; return; }
    const dir = sh.ph === 0 ? 1 : -1, dist = dir > 0 ? tgt - sh.s : sh.s - tgt, vt = Math.min(25 / 3.6, Math.sqrt(Math.max(0, 2 * b * dist)));
    sh.v = sh.v < vt ? Math.min(vt, sh.v + 0.25 * H) : Math.max(vt, sh.v - 0.6 * H); sh.s += dir * sh.v * H;
    if (dist < 0.5 && sh.v < 0.2) { if (sh.ph === 0) { sh.ph = 1; sh.wt = 0; } else { const qq = sh.q; sh = null; if (R.includes(qq)) dropRoute(qq); X.note("Сэлгээ дууссан: бүлэг тупикт буцаж М8 маршрут задарлаа"); } }
  }

  /* ---- 3D ---- */
  const rk = railKit(X);
  for (const id in PC) { const [a, b] = PC[id]; rk.seg(a[0], a[1], b[0], b[1]); }
  rk.seg(-8, -1.2, -7, -1.2); rk.seg(7, -1.2, 8, -1.2);
  const trk = rk.done(); X.tag(trk.bm, "Өртөөний зам — дарж хүлээн авах замыг сонгоно (эхлээд орох дохиог дарна)", () => { const h = ptr.hit(trk.bm); if (h) pickTrack(h.point.z - X.g.position.z); });
  const ptr = ptrTrack(X);
  // тавцан, вокзал, тупикийн хаалт, ашигтай уртын тэмдэг
  const plat = X.box(PF[1] - PF[0], 0.09, 0.42, "#d6d3d1", { r: 0.85 }); X.add(plat, 0, 0, -1.72); X.tag(plat, "Зорчигчийн тавцан (1-р замын дагуу) — зорчигчийн галт тэрэг зөвхөн 1-р замд 2 минут зогсоно");
  const bld = X.box(2.2, 0.55, 0.7, "#f5f5f4", { r: 0.7 }); X.add(bld, -0.6, 0, -2.55); const roof = X.box(2.4, 0.08, 0.85, "#7f1d1d", { r: 0.6 }); X.add(roof, -0.6, 0.55, -2.55); X.tag(bld, "Өртөөний байр, жижүүрийн (ДСП) өрөө");
  const stop = X.box(0.08, 0.12, 0.2, "#b91c1c", { r: 0.5 }); X.add(stop, 6.68, 0, 2.6); X.tag(stop, "Тупикийн хаалт (упор)");
  // сумын хэл ба хөтлүүр (СП-6)
  const bladeG = new T.BoxGeometry(1, 1, 1); bladeG.translate(0.5, 0.5, 0);
  const blade = imesh(X, bladeG, own(X, "#e5e7eb", { m: 0.85, r: 0.3 }), SWN.length), pm = imesh(X, boxG(0.16, 0.07, 0.1), own(X, "#ffffff", { r: 0.6 }), SWN.length, null, "#64748b");
  X.tag(blade, "Сумын хэл (остряк): + — шулуун, − — салаа чиглэл; хөрвөх хугацаа 2–8 с");
  SWN.forEach((n, i) => { const [a] = SW[n]; put(pm, i, a[0] + 0.12, 0, a[1] + (a[1] > 1.5 ? -0.22 : 0.22)); }); U(pm);
  const sk = sigKit(X, SG); X.tag(sk.head, "Гэрлэн дохио — гарах дохиог дарвал явуулах маршрут, орох дохиог дарвал хүлээн авах замыг сонгоно", () => { const h = ptr.hit(sk.head) || ptr.hit(sk.mast); if (h && h.instanceId != null) pickSig(SG[h.instanceId].k); });
  const NC = 720, car = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.55, m: 0.15 }), NC, null, "#78716c"); X.tag(car, "Галт тэрэг (дугаар — шошгон дээр)");
  const plates = Array.from({ length: 9 }, () => plate(X, 0.75));
  const pan = stand(X, 9.4, 2.9, 0.5, { px: 1600, bg: "#0b1220" }); X.add(pan.g, 0, 0, -3.3);
  X.tag(pan.scr.mesh, "Пульт-табло (мнемосхем): дохио эсвэл замын товчийг дарж маршрут бэлтгэнэ", () => { const h = ptr.hit(pan.scr.mesh); if (h && h.uv) panelClick(h.uv.x * pan.scr.W, (1 - h.uv.y) * pan.scr.H); });
  X.label("А өртөө ←", [-7.6, 0.5, -1.2]); X.label("→ Б өртөө", [7.6, 0.5, -1.2]);
  [1, 2, 3, 4].forEach((k) => X.label(`${k}-р зам · ${ULEN[k]} м`, [EX[k][0] + 1.2, 0.22, ZT[k] + 0.3]));
  const cFr = ["#7c2d12", "#57534e", "#1e3a8a", "#78350f", "#3f3f46"].map((h) => X.col(h)), cPas = X.col("#15803d"), cLoc = X.col("#b45309"), cLocP = X.col("#0e7490"), cSh = X.col("#ca8a04");
  function carsOf(tr) {
    if (tr._cars) return tr._cars; const r = rng(seed * 31 + tr.id * 7), cs = [{ l: 36, h: 0.1, c: tr.pas ? cLocP : cLoc }];
    const cl = tr.pas ? 24.5 : 14, n = Math.max(1, Math.round((tr.len - 36) / cl)); for (let i = 0; i < n; i++) cs.push({ l: cl, h: tr.pas ? 0.095 : 0.08, c: tr.pas ? cPas : cFr[(r() * cFr.length) | 0] });
    return (tr._cars = cs);
  }
  const cAm = X.col("#f59e0b"), cYe = X.col("#eab308"), cGr = X.col("#22c55e");
  const shCars = [{ l: 17, h: 0.09, c: cSh }, ...Array.from({ length: 6 }, () => ({ l: 15.5, h: 0.08, c: X.col("#44403c") }))];
  const o3 = { sc: SC }, p3 = { x: 0, z: 0, ry: 0, hid: false }, park = Path(); park.push(lineSeg([6.5, 2.6], [3.4, 2.6], "ТП", SC));
  function draw3D() {
    let k = 0, pi = 0; const o = o3, p = p3;
    for (const tr of TR) {
      if (tr.st !== "run") continue; k = placeTrain(car, k, tr.path, tr.s, carsOf(tr), o);
      if (pi < plates.length) { const pl = plates[pi++]; tr.path.at(Math.max(0, tr.s - 20), p); pl.sp.visible = !p.hid; pl.sp.position.set(p.x, 0.42, p.z); pl.set(`№${tr.no}`, tr.pas ? "#0e7490" : "#7c2d12"); }
    }
    if (sh) k = placeTrain(car, k, sh.path, sh.s, shCars, o);
    else k = placeTrain(car, k, park, 130, shCars, o);
    for (; k < NC; k++) hide(car, k); U(car);
    for (; pi < plates.length; pi++) plates[pi].sp.visible = false;
    SWN.forEach((n, i) => { const [a, s, d] = SW[n], w = sw[n], f = w.pos === w.tgt ? w.pos : (w.pos ? 1 - w.pr : w.pr), as = Math.atan2(-(s[1] - a[1]), s[0] - a[0]);
      let da = Math.atan2(-(d[1] - a[1]), d[0] - a[0]) - as; da = Math.atan2(Math.sin(da), Math.cos(da));
      put(blade, i, a[0], 0.04, a[1], 0.34, 0.016, 0.018, as + da * f); pm.setColorAt(i, w.pos !== w.tgt ? cAm : w.pos ? cYe : cGr); }); upd(blade, pm);
  }
  // дохионы утга
  let blink = 0;
  const A_MW = [null, cW], A_MB = [cB, null], A_XG = [cG, null], A_XR = [null, cR], A_R = [null, null, cR, null, null], A_G = [null, cG, null, null, null], A_Y = [cY, null, null, null, null],
    A_FY = [cY, null, null, cY, null], A_FY0 = [null, null, null, cY, null];
  function aspect(i) {
    const sg = SG[i]; let q = null; for (const x of R) if (x.r.sig === i && x.st === "set") { q = x; break; }
    if (sg.k === "М8") return q ? A_MW : A_MB;
    if (sg.L.length === 2) return q ? A_XG : A_XR;
    if (!q) return A_R;
    const k = q.r.k; let dep = false; for (const x of R) if (x.r.type === "dep" && x.r.dir === q.r.dir && x.r.k === k && x.st === "set") dep = true;
    if (k === 1) return dep ? A_G : A_Y;
    return dep ? (blink < 0.5 ? A_FY : A_FY0) : A_FY;
  }

  /* ---- пульт-табло ---- */
  const HS = []; // товчны байрлал
  const PX = (x) => 80 + (x + 7.7) / 15.4 * 1440, PY = (z) => 140 + (z + 1.2) / 3.8 * 250;
  const sigXY = (sg) => { if (sg.k === "Н" || sg.k === "Ч") return [PX(sg.x), PY(-1.2) - 40]; if (sg.k === "М8") return [PX(sg.x), PY(2.6) + 34]; return [PX(sg.x), PY(ZT[+sg.k.slice(1)]) - 32]; };
  function drawPanel() {
    HS.length = 0;
    pan.scr.set((c, W, Hh) => {
      txt(c, "ПУЛЬТ-ТАБЛО · МРЦ · нэг замт шугам, ПАБ", 30, 38, { f: F(32, 800), c: "#93c5fd" });
      txt(c, `Цаг ${hm(600 + t / 60)}  ·  ×${+P.ts}`, W - 30, 38, { f: F(32, 800), c: "#fde68a", a: "right" });
      const col = (s) => secOcc(s) ? "#ef4444" : lk[s] ? "#f8fafc" : "#475569";
      for (const id in PC) { const [a, b, s] = PC[id]; line(c, PX(a[0]), PY(a[1]), PX(b[0]), PY(b[1]), col(s), 9); }
      // ПАБ-ын хэсгүүд
      [["ПЕР-А", "НП", -1], ["ПЕР-Б", "ЧП", 1]].forEach(([st, ap, sd]) => { const x0 = PX(sd * 7), x1 = PX(sd * 7.7), x2 = sd < 0 ? 18 : W - 18; line(c, x0, PY(-1.2), x1, PY(-1.2), col(ap), 9); line(c, x1, PY(-1.2), x2, PY(-1.2), col(st), 9, [16, 8]); txt(c, sd < 0 ? "А" : "Б", sd < 0 ? 34 : W - 34, PY(-1.2) - 30, { f: F(26, 800), c: "#cbd5e1", a: "center" }); });
      // сум
      SWN.forEach((n) => { const [a] = SW[n], w = sw[n]; c.fillStyle = w.pos !== w.tgt ? "#f59e0b" : w.pos ? "#eab308" : "#22c55e"; c.beginPath(); c.arc(PX(a[0]), PY(a[1]), 10, 0, TAU); c.fill(); txt(c, String(n), PX(a[0]), PY(a[1]) + (a[1] > 1.5 ? 30 : -26), { f: F(20, 800), c: "#e2e8f0", a: "center" }); });
      // дохио (товч)
      SG.forEach((sg, i) => { const asp = aspect(i), lit = asp.filter(Boolean), [x, y] = sigXY(sg);
        c.fillStyle = "#0b1220"; c.beginPath(); c.arc(x, y, 18, 0, TAU); c.fill(); c.lineWidth = 4; c.strokeStyle = pend === sg.k ? "#fde047" : "#94a3b8"; c.stroke();
        lit.forEach((cl, j) => { c.fillStyle = cl; c.beginPath(); c.arc(x + (lit.length > 1 ? (j - 0.5) * 12 : 0), y, lit.length > 1 ? 7 : 11, 0, TAU); c.fill(); });
        txt(c, sg.k, x + 24, y - 14, { f: F(20, 800), c: "#e2e8f0" }); HS.push({ x, y, k: "s:" + sg.k }); });
      // замын товч
      [1, 2, 3, 4].forEach((k) => { const x = PX((EX[k][0] + EX[k][1]) / 2), y = PY(ZT[k]); c.fillStyle = "#1e293b"; rr(c, x - 44, y - 20, 88, 40, 10); c.fill(); c.strokeStyle = pend ? "#fde047" : "#64748b"; c.lineWidth = 3; c.stroke(); txt(c, `${k}П`, x, y + 1, { f: F(24, 800), c: "#f8fafc", a: "center" }); HS.push({ x, y, k: "t:" + k }); });
      // галт тэрэгний дугаар
      for (const tr of TR) if (tr.st === "run") { const p = tr.path.at(Math.max(0, tr.s - 10), {}); const x = clamp(PX(clamp(p.x, -7.7, 7.7)), 70, W - 70), y = PY(p.z) - 30; c.fillStyle = tr.pas ? "#0e7490" : "#7c2d12"; rr(c, x - 44, y - 16, 88, 30, 8); c.fill(); txt(c, tr.no, x, y, { f: F(20, 800), c: "#fff", a: "center" }); }
      // ойртож буй галт тэрэг, бэлэн маршрут
      const nx = TR.filter((x) => x.st === "sched" || x.st === "wait" || (x.st === "run" && !x.k)).slice(0, 4).map((x) => `${x.dir > 0 ? "→" : "←"}№${x.no} ${x.pas ? "зорч." : x.len + " м"} ${x.st === "run" ? "хэсэгт" : x.st === "wait" ? "хүлээж" : hm(600 + x.t0 / 60)}`);
      txt(c, "Ойртож буй: " + (nx.join(" · ") || "—"), 30, Hh - 66, { f: F(22, 700), c: "#cbd5e1" });
      txt(c, "Бэлэн маршрут: " + (R.map((q) => `${q.r.name}${q.st === "mv" ? " (сум)" : q.st === "cxl" ? ` (задрал ${Math.ceil(q.tm)}с)` : q.st === "used" ? " (ашиглагдаж)" : ""}`).join(" · ") || "—"), 30, Hh - 30, { f: F(22, 700), c: "#86efac" });
      if (pend) txt(c, `«${pend}» сонгосон — замын товчийг дарна уу`, W - 30, Hh - 30, { f: F(22, 800), c: "#fde047", a: "right" });
    });
  }
  function panelClick(x, y) { let b = null, bd = 48; for (const h of HS) { const d = Math.hypot(h.x - x, h.y - y); if (d < bd) { bd = d; b = h; } } if (!b) return; const [ty, k] = b.k.split(":"); if (ty === "s") pickSig(k); else pickTrack(ZT[+k]); }
  function pickSig(k) {
    if (k === "Н" || k === "Ч") { pend = pend === k ? null : k; X.note(pend ? `Эхлэх товч «${k}» — одоо хүлээн авах замыг дарна уу` : "Сонголт цуцлагдав"); dirty = true; return; }
    const r = RO.find((x) => x.sig === SI(k)); if (!r) return; pend = null; toggle(r);
  }
  function pickTrack(z) { let k = 1, bd = 9; for (let j = 1; j <= 4; j++) if (Math.abs(ZT[j] - z) < bd) { bd = Math.abs(ZT[j] - z); k = j; } if (!pend) { X.note(`${k}-р зам: ашигтай урт ${ULEN[k]} м${k === 1 ? ", тавцантай" : ""}. Маршрут бэлтгэхийн тулд эхлээд орох дохиог (Н эсвэл Ч) дарна уу`); return; } const r = RO.find((x) => x.type === "arr" && x.k === k && x.sig === SI(pend)); pend = null; dirty = true; if (r) toggle(r); }
  const toggle = (r) => cmd(r.key);
  // маршрут бэлтгэх/цуцлах команд — алхмын дугаартай бүртгэж, хамтрагч дээр детерминистээр давтана (snap/load)
  function cmd(key) { const r = RO.find((x) => x.key === key); if (!r) return; if (cmds.length >= MAXC) { X.note(`Ээлжийн командын дээд хязгаар (${MAXC}) хүрэв — «Шинэ ээлж»-ээр дахин эхлүүлнэ үү`, true); return; } cmds.push({ st: step, key }); if (R.some((q) => q.r === r)) cancel(r); else setRoute(r); dirty = true; X.sync(); }

  /* ---- туслах: ойрын галт тэрэгт маршрут санал болгох ---- */
  function assist() {
    for (const tr of TR) if (tr.st === "run" && tr.k && !tr.routes.some((y) => y.r.type === "dep") && (!tr.pas || tr.dwell <= 0)) { const r = RO.find((x) => x.type === "dep" && x.dir === tr.dir && x.k === tr.k); if (r && !canSet(r)) { cmd(r.key); X.note(`Санал: №${tr.no}-г «${r.name}» маршрутаар явуулав`); return; } }
    const tr = TR.find((x) => (x.st === "run" || x.st === "wait") && !x.k); if (!tr) { X.note("Одоогоор маршрут хэрэгтэй галт тэрэг алга"); return; }
    const opp = TR.some((x) => x !== tr && x.dir !== tr.dir && (x.st === "run" || x.st === "wait") && !x.routes.some((y) => y.r.type === "dep"));
    const ks = tr.pas ? [1] : opp ? [2, 3, 4, 1] : [1, 2, 3, 4];
    for (const k of ks) { if (ULEN[k] < tr.len) continue; const r = RO.find((x) => x.type === "arr" && x.dir === tr.dir && x.k === k); if (r && !canSet(r)) { cmd(r.key); X.note(`Санал: №${tr.no} (${tr.len} м) → ${k}-р зам${opp ? " (эсрэг галт тэрэгтэй зөрөх тул салаа замд)" : ""}`); return; } }
    X.note(`№${tr.no}-д тохирох чөлөөтэй зам алга — дайсагнагч маршрут эсвэл эзлэгдсэн хэсэг байна`, true);
  }

  /* ---- дүгнэлт ---- */
  function totals() { let wd = 0, d = 0, st = 0; for (const tr of TR) { const x = tr.dl / 60 + tr.stops * 3; d += x; wd += x * tr.w; st += tr.stops; } return { wd, d, st }; }
  function summary(fin) {
    X.step(4); const s = totals(), sc = clamp(Math.round(100 - 2.5 * s.wd / Math.max(1, TR.length) - 15 * viol.length - 2 * tries - (shReq ? shReq.wait / 60 * 0.3 : 0)), 0, 100), tn = tauNp();
    const ms = meas.skr.length ? nf(meas.skr.reduce((a, b) => a + b, 0) / meas.skr.length, 1) : "—", mn = meas.np.length ? nf(Math.min(...meas.np), 1) : "—";
    X.result(`<b>${fin ? "Ээлж дууслаа" : "Явцын дүгнэлт"}:</b> ${TR.filter((x) => x.st === "done").length}/${TR.length} галт тэрэг өнгөрөв. Нийт саатал ${nf(s.d, 1)} мин (төлөвлөгдөөгүй зогсолт ${s.st} × 3 мин t<sub>рз</sub>-тэй), <b>жигнэсэн саатал Σw·d = ${nf(s.wd, 1)}</b> (зорчигч w = 3, ачаа w = 1). Сэлгээний хүлээлт ${nf(shReq ? shReq.wait / 60 : 0, 1)} мин. Түгжээ татгалзсан оролдлого: ${tries}. ${viol.length ? `<b style="color:#b91c1c">Зөрчил: ${esc(viol.join("; "))}.</b>` : "Аюулгүйн зөрчил алга."} Хэмжсэн τ<sub>скр</sub> ≈ ${ms} мин, хамгийн бага τ<sub>нп</sub> ≈ ${mn} мин (тооцоо τ<sub>нп</sub> = ${nf(tn, 1)} мин). Оноо: <b>${sc}/100</b>.`);
    return sc;
  }
  function tauNp() { const lp = Math.max(...TR.map((x) => x.len)), lt = (80 / 3.6) ** 2 / (2 * 0.45), top = (3 * +P.tsw + 2) / 60 + 0.1; return top + 0.06 * (0.5 * lp + lt + 1250 + 50) / +P.vdiv; }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "occ") { X.chartCfg({ x: "Зам", y: "Ашигтай урт ба галт тэрэгний урт, м", type: "line", series: [{ n: "м" }], lines: [], xr: null, yr: null });
      X.bars([1, 2, 3, 4].map((k) => [`${k}-р зам`, ULEN[k], k === 1 ? "#0e7490" : "#64748b"]).concat(TR.slice(0, 6).map((x) => [`№${x.no}`, x.len, x.pas ? "#15803d" : "#9a3412"]))); return; }
    if (cv === "int") { X.chartCfg({ x: "Интервал", y: "мин", type: "line", series: [{ n: "мин" }], lines: [], xr: null, yr: null });
      X.bars([["τнп тооцоо", +nf(tauNp(), 2), "#2563eb"], ["τнп хэмжсэн", meas.np.length ? +nf(Math.min(...meas.np), 2) : 0, "#93c5fd"], ["τскр хэмжсэн", meas.skr.length ? +nf(Math.min(...meas.skr), 2) : 0, "#16a34a"]]); return; }
    X.chartCfg({ x: "Галт тэрэг", y: "Жигнэсэн саатал w·d, мин", type: "line", series: [{ n: "w·d" }], lines: [], xr: null, yr: null });
    X.bars(TR.map((x) => [`№${x.no}`, +nf((x.dl / 60 + x.stops * 3) * x.w, 1), x.pas ? "#0e7490" : "#9a3412"]));
  }

  /* ---- хажуугийн самбар: маршрутын товч ба дайсагнагч маршрутын матриц ---- */
  function drawUI() {
    // 2 — бэлэн (ногоон), 1 — татгалзана (canSet шалтгаан буцаасан: саарал), 0 — бэлтгэж болно (цагаан)
    const st = RO.map((r) => R.find((q) => q.r === r) ? 2 : canSet(r) ? 1 : 0), key = st.join("") + (+simOn) + (pend || ""); if (key === uiKey) return; uiKey = key;
    const btn = (r, i) => `<button type="button" data-r="${i}" style="min-height:34px;min-width:64px;margin:2px;padding:3px 6px;border-radius:8px;border:1px solid ${st[i] === 2 ? "#15803d" : "#cbd5e1"};background:${st[i] === 2 ? "#dcfce7" : st[i] === 1 ? "#f1f5f9" : "#fff"};color:${st[i] === 1 ? "#94a3b8" : "#0f172a"};font-weight:800;font-size:12px;cursor:pointer">${esc(r.name)}</button>`;
    const grpH = (f, t) => `<div style="margin:4px 0 2px;font-weight:800;font-size:12px;color:#475569">${t}</div><div>${RO.map((r, i) => f(r) ? btn(r, i) : "").join("")}</div>`;
    const ab = RO.map((r) => r.name.replace(" → ", "→").replace(": тупик ↔ 4", ""));
    let m = `<table style="border-collapse:collapse;font-size:10.5px;font-variant-numeric:tabular-nums"><tr><td></td>${ab.map((a) => `<th style="writing-mode:vertical-rl;transform:rotate(180deg);padding:2px;font-weight:700">${esc(a)}</th>`).join("")}</tr>`;
    RO.forEach((a, i) => { m += `<tr><th style="text-align:left;padding:1px 4px;white-space:nowrap;${st[i] === 2 ? "background:#dcfce7" : ""}">${esc(ab[i])}</th>${RO.map((b, j) => `<td style="width:15px;height:15px;text-align:center;border:1px solid #e2e8f0;${hostile(a, b) ? `background:${st[i] === 2 || st[j] === 2 ? "#fecaca" : "#fee2e2"};color:#b91c1c` : ""}">${i === j ? "·" : hostile(a, b) ? "✕" : ""}</td>`).join("")}</tr>`; });
    m += "</table>";
    const box = X.ui(`<div style="font-weight:800;margin:2px 0 4px">Маршрут бэлтгэх (ногоон — бэлэн, саарал — дайсагнагч/эзлэгдсэн)</div>${grpH((r) => r.dir > 0 && r.type !== "sh", "Тэгш бус чиглэл (А → Б)")}${grpH((r) => r.dir < 0 && r.type !== "sh", "Тэгш чиглэл (Б → А)")}${grpH((r) => r.type === "sh", "Сэлгээ")}<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">Дайсагнагч маршрутын матриц (${simOn ? "хамгаалах тупиктэй" : "хамгаалах хэсэг тооцсон"})</summary><div style="overflow:auto;max-height:340px;margin-top:4px">${m}</div></details>`);
    box.onclick = (e) => { const b = e.target.closest && e.target.closest("button[data-r]"); if (b) { pend = null; toggle(RO[+b.dataset.r]); } };
  }

  const I = {
    title: "Өртөөний жижүүр: маршрут-релейн төвлөрсөн түгжээ (МРЦ), зөрлөг ба гүйцэлт",
    goal: "Нэг замт, хагас автомат блокировктой (ПАБ) шугамын <b>4 замтай завсрын өртөөнд</b> хоёр талаас ирэх галт тэрэгнүүдийг хүлээн авч явуулах: маршрутыг <b>сум хөрвүүлэх → түгжих → дохио нээх</b> дарааллаар бэлтгэх, <b>дайсагнагч маршрутын матрицыг</b> ойлгох, зөрлөг (скрещение) ба гүйцэлтийг (обгон) зохион байгуулах, галт тэрэгний уртыг <b>замын ашигтай урттай</b> тулгах, сэлгээг зөвшөөрөх; <b>жигнэсэн саатал Σw·d</b>-ийг багасгаж, аюулгүйн зөрчилгүй ажиллах. Хэмжсэн өртөөний интервалыг τ<sub>нп</sub>, τ<sub>скр</sub>-ийн тооцоотой харьцуулах.",
    kit: ["Пульт-табло (мнемосхем, маршрутын эхлэх/төгсөх товч)", "Маршрут-релейн төвлөрсөн түгжээ (МРЦ), замын хэлхээ (изоляцтай хэсэг)", "Цахилгаан сумын хөтлүүр СП-6 тайпын (хөрвөх ≈ 4 с — сургалтын)", "Орох (Н, Ч), гарах (Н1–Н4, Ч1–Ч4), сэлгээний (М8) гэрлэн дохио", "Хагас автомат блокировк (ПАБ) — хөрш өртөөтэй", "Галт тэрэгний хөдөлгөөний бүртгэлийн журнал, радио холбоо"],
    theory: "<p><b>Маршрут</b> — галт тэрэг/сэлгээний бүрэлдэхүүний өртөө доторх зам: түүнд хамаарах сумыг шаардлагатай байрлалд хөрвүүлж, байрлалыг <b>хянаж</b>, сум ба хэсгийг <b>түгжиж</b>, бүх хэсэг чөлөөтэй, дайсагнагч маршрут бэлтгэгдээгүй үед л дохио нээгдэнэ. Галт тэрэг дохиог өнгөрмөгц дохио автоматаар хаагдаж, сүүл нь хэсэг бүрийг чөлөөлөх тусам маршрут <b>хэсэгчлэн задарна</b>.</p>" +
      "<p><b>Дайсагнагч маршрут</b> (враждебные): (1) нэг сумын өөр байрлал шаарддаг; (2) нэг изоляцтай хэсгийг ашигладаг; (3) нэг замд эсрэг талаас хүлээн авах; (4) хамгаалах тупик/хэсэггүй өртөөнд эсрэг чиглэлийн галт тэрэгнүүдийг зэрэг хүлээн авах — хүлээн авах маршрут гарах дохионы цаадах <b>хамгаалах хэсгийг</b> (зона перебега) түгжинэ. Матриц: R<sub>i</sub> ✕ R<sub>j</sub> ⇔ L(R<sub>i</sub>) ∩ L(R<sub>j</sub>) ≠ ∅ эсвэл сумын байрлал зөрнө.</p>" +
      "<p><b>Орох дохионы утга</b> (1520 мм-ийн дохиоллын заавар, хялбаршуулсан): нэг ногоон — үндсэн замаар өнгөрөх, гарах дохио нээлттэй; нэг шар — үндсэн замд зогсох; хоёр шар — сумаар салаа замд хүлээн авах (хурд хязгаартай); дээд шар анивчих + доод шар — салаа замаар, гарах дохио нээлттэй; улаан — зогс. Салаа замын хурд: 1/9 сумаар 40, 1/11 — 50, 1/18 — 80 км/ц.</p>" +
      "<p><b>Ойртолтын түгжээ:</b> нээлттэй дохиог галт тэрэг ойртож байхад цуцалбал маршрут шууд задрахгүй — галт тэрэгний маршрут 3 мин, сэлгээний 1 мин хугацааны дараа задарна. Галт тэрэг тоормосны замаас ойр бол цуцлах нь хориглосон дохиог давах (SPAD) эрсдэл үүсгэнэ.</p>" +
      "<p><b>Ашигтай урт</b> — хоёр хязгаарын багана (эсвэл гарах дохио) хоорондох урт; галт тэрэгний урт l<sub>г.т</sub> ≤ l<sub>аш</sub> байх ёстой, эс бөгөөс сүүл нь сумын хэсгийг эзэлж (габарит зөрчил), хөрш маршрутуудыг хаана.</p>" +
      "<p><b>Өртөөний интервал:</b> эсрэг чиглэлийн галт тэрэг зэрэг бус ирэх τ<sub>нп</sub> = t<sub>оп</sub> + 0.06·(0.5·l<sub>г.т</sub> + l<sub>т</sub> + l<sub>ор</sub> + l<sub>бэх</sub>)/v<sub>ор</sub> (мин; урт м, хурд км/ц), l<sub>т</sub> ≈ v²/2b — тоормосны зам, l<sub>ор</sub> — орох дохионоос зогсох цэг хүртэл; зөрлөгийн интервал τ<sub>скр</sub> = t<sub>оп</sub> + t<sub>хөдлөх</sub> (нэг галт тэрэг ирсний дараа эсрэгийг явуулах). ПАБ-д хэсэгт нэг л галт тэрэг; хөрш өртөө хэсэг чөлөөлөгдөөгүй бол дараагийнхыг явуулахгүй.</p>" +
      "<p><b>Саатлын оноо:</b> d = төлөвлөгдөөгүй зогссон хугацаа + 3 мин × зогсолтын тоо (хурдлах, удаашрах алдагдал t<sub>рз</sub>, сургалтын утга); Σw·d, w<sub>зорчигч</sub> = 3, w<sub>ачаа</sub> = 1.</p>",
    safety: "Өртөөний жижүүр (ДСП) галт тэрэг хүлээн авахын өмнө зам чөлөөтэй эсэхийг табло болон биечлэн шалгаж, хүлээн авах замыг сэлгээнээс хамгаална; дайсагнагч маршрут бэлтгэхгүй; хүлээн авах-явуулах замд хүн, ажил байгаа үед маршрут бэлтгэхгүй; ойртож буй галт тэрэгний өмнө маршрутыг цуцлахгүй (зөвхөн хугацааны хоцрогдолтой, журналд бүртгэж); галт тэрэгний урт ашигтай уртаас их бол үндсэн замд хүлээн авна; зорчигчийн галт тэрэгийг зөвхөн тавцантай замд хүлээн авна; сэлгээг галт тэрэгний маршруттай дайсагнахгүй үед л зөвшөөрнө; машинчтай радио харилцааны журмыг мөрдөнө.",
    steps: ["Ойртож буй галт тэрэгний чиглэл, төрөл, уртыг табло ба хүснэгтээс уншина", "Орох дохио (Н/Ч) → замын товч: сум хөрвөж, түгжигдэж, дохио нээгдэхийг ажиглана", "Эсрэг чиглэлийн галт тэрэгтэй зөрөлтийг салаа замд зохион байгуулна", "Гарах дохиог дарж ПАБ-ын хэсэг чөлөөтэй үед явуулах маршрут бэлтгэнэ", "Ээлжийн дүгнэлт: жигнэсэн саатал, зөрчил, өртөөний интервалыг үнэлнэ", "Сэлгээний хүсэлтэд М8 маршрутыг дайсагналгүй цонхонд өгнө"],
    params: [
      { k: "n", n: "Ээлжийн галт тэрэгний тоо", min: 4, max: 8, step: 1, v: 6 },
      { k: "ts", n: "Цагийн хурдасгал", u: "×", min: 5, max: 60, step: 5, v: 20 },
      { k: "vdiv", n: "Сумын марк (салаа замын хурд)", opts: [[40, "1/9 — 40 км/ц"], [50, "1/11 — 50 км/ц"], [80, "1/18 — 80 км/ц"]], v: 50 },
      { k: "tsw", n: "Сум хөрвөх хугацаа", u: "с", min: 2, max: 8, step: 0.5, v: 4 },
      { k: "sim", n: "Хамгаалах тупиктэй (эсрэг галт тэрэгийг зэрэг хүлээн авч болно)", bool: true, v: false },
      { k: "cv", n: "График", opts: [["dl", "Галт тэрэг бүрийн жигнэсэн саатал"], ["occ", "Ашигтай урт ба галт тэрэгний урт"], ["int", "Өртөөний интервал: тооцоо ба хэмжилт"]], v: "dl" },
    ],
    actions: [{ k: "run", n: "Түр зогсоох", icon: "pause" }, { k: "hint", n: "Ойрын галт тэрэгт маршрут санал болгох", icon: "zap", pri: true }, { k: "cxl", n: "Сүүлийн маршрутыг цуцлах", icon: "x" }, { k: "sh", n: "Сэлгээг зөвшөөрөх (М8)", icon: "shuffle" }, { k: "chk", n: "Ээлжийг дүгнэх", icon: "check" }, { k: "new", n: "Шинэ ээлж (сценари)", icon: "reset" }],
    chart: { x: "Галт тэрэг", y: "Жигнэсэн саатал w·d, мин", type: "line", series: [{ n: "w·d" }] },
    cols: ["Галт тэрэг", "Чиглэл", "Төрөл", "Урт, м", "Зам", "Хэсэгт орсон", "Өнгөрсөн", "Саатал, мин", "w·d", "Тэмдэглэл"],
    view: { pos: [0, 9.6, 10.6], target: [0, 0.2, -0.4] },
    reset() { seed = newSeed(); run = true; cmds = []; resetSim(); setChart(); X.act("run", { n: "Түр зогсоох", on: false, icon: "pause" }); },
    onParam(k) {
      if (k === "n") { cmds = []; resetSim(); setChart(); return; }
      if (k === "sim") {
        // горимын солилтыг командын жагсаалтад бүртгэнэ — хамтрагчийн replay яг тэр алхмаас шинэ горимоор түгжинэ
        if (cmds.length >= MAXC) { X.setParam("sim", simOn); X.note(`Ээлжийн командын дээд хязгаар (${MAXC}) хүрэв`, true); return; }
        simOn = !!P.sim; cmds.push({ st: step, key: "sim", v: simOn ? 1 : 0 }); uiKey = ""; dirty = true; return;
      }
      if (k === "cv") setChart();
    },
    onAction(k) {
      if (k === "run") { if (done) { X.note("Ээлж дууссан — «Шинэ ээлж»-ээр дахин эхлүүлнэ үү"); return; } run = !run; X.act("run", run ? { n: "Түр зогсоох", icon: "pause", on: false } : { n: "Үргэлжлүүлэх", icon: "play", on: true }); }
      else if (k === "hint") assist();
      else if (k === "cxl") { const q = R.slice().reverse().find((x) => x.st === "mv" || x.st === "set"); if (q) cmd(q.r.key); else X.note("Цуцлах боломжтой маршрут алга", true); }
      else if (k === "sh") { const r = RO.find((x) => x.type === "sh"); if (R.some((q) => q.r === r)) X.note("Сэлгээний маршрут аль хэдийн бэлэн"); else cmd(r.key); X.step(5); }
      else if (k === "chk") { summary(done); setChart(); }
      else if (k === "new") { seed = newSeed(); cmds = []; run = true; resetSim(); setChart(); X.act("run", { n: "Түр зогсоох", on: false, icon: "pause" }); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); blink = (blink + dt) % 1;
      if (run) { acc += dt * +P.ts; let n = 0; while (acc >= H && n < 400) { acc -= H; stepSim(); n++; } }
      for (let i = 0; i < SG.length; i++) sk.set(i, aspect(i));
      draw3D();
      if (g4(dt)) drawPanel();
      if (g3(dt)) { drawUI(); chartT += 1; if (chartT % 6 === 0) setChart(); }
    },
    read() {
      const s = totals(), act = TR.filter((x) => x.st === "run").length;
      return [["Цаг", hm(600 + t / 60)], ["Галт тэрэг (явж буй / өнгөрсөн / нийт)", `${act} / ${TR.filter((x) => x.st === "done").length} / ${TR.length}`], ["Бэлэн маршрут", R.length ? R.map((q) => q.r.name).join(", ") : "—"],
        ["Жигнэсэн саатал Σw·d", nf(s.wd, 1), "мин"], ["Төлөвлөгдөөгүй зогсолт", s.st], ["τнп (тооцоо)", nf(tauNp(), 1), "мин"], ["Зөрчил / татгалзал", `${viol.length} / ${tries}`]];
    },
    // бодитоор хөдөлж буй зүйл (галт тэрэг, сэлгээ, сум, маршрутын хугацаа) байх үед л — бүгд зогсож хүлээж буй үед төлөв детерминист тул sync шаардлагагүй
    busy: () => run && !done && (!!sh || R.some((q) => q.st === "mv" || q.st === "cxl") || TR.some((tr) => tr.st === "run" && tr.v > 0.05)),
    // cmds — ээлжийн эхнээс бүх команд (≤ MAXC, cmd() хязгаарт хүрвэл татгалзана), st ≤ MAXST (ээлж тэнд хүчээр дуусна)
    snap: () => ({ seed, cmds: cmds.slice(0, MAXC), st: step, n: P.n, s0: sim0 ? 1 : 0, run }),
    load(s) {
      if (!s) return;
      const sd = (+s.seed >>> 0) || seed, end = clamp(+s.st | 0, 0, MAXST), s0 = s.s0 == null ? !!P.sim : !!s.s0;
      const inc = Array.isArray(s.cmds) ? s.cmds.slice(0, MAXC).filter((c) => c && typeof c.key === "string" && (c.key === "sim" || RO.some((x) => x.key === c.key)))
        .map((c) => (c.key === "sim" ? { st: clamp(+c.st | 0, 0, MAXST), key: "sim", v: c.v ? 1 : 0 } : { st: clamp(+c.st | 0, 0, MAXST), key: c.key })) : [];
      // ижил ээлж (seed, эхний горим), өөрийн командууд ирсэн жагсаалтын угтвар, шинэ командууд одоогийн алхмаас хойш бол одоогийн
      // төлвөөс үргэлжлүүлнэ (бүтэн replay биш); хамтрагчаас бага зэрэг түрүүлсэн (сүлжээний саатал) бол детерминист тул хэвээр үлдээнэ
      let cont = sd === seed && s0 === sim0 && cmds.length <= inc.length && step - end <= Math.max(400, 3 * +P.ts / H) && !(s.run === false && step > end);
      for (let i = 0; cont && i < cmds.length; i++) if (cmds[i].st !== inc[i].st || cmds[i].key !== inc[i].key || (cmds[i].v | 0) !== (inc[i].v | 0)) cont = false;
      for (let i = cmds.length; cont && i < inc.length; i++) if (inc[i].st < step) cont = false;
      let ci = cmds.length;
      if (!cont) { seed = sd; resetSim(); sim0 = simOn = s0; ci = 0; }
      cmds = inc;
      const apply = () => { while (ci < cmds.length && cmds[ci].st <= step) { const c = cmds[ci++]; if (c.key === "sim") { simOn = !!c.v; uiKey = ""; continue; } const r = RO.find((x) => x.key === c.key); if (r) { if (R.some((q) => q.r === r)) cancel(r); else setRoute(r, true); } } };
      apply(); while (step < end && !done) { stepSim(); apply(); }
      simOn = !!P.sim;
      if (typeof s.run === "boolean" && !done && s.run !== run) { run = s.run; X.act("run", run ? { n: "Түр зогсоох", icon: "pause", on: false } : { n: "Үргэлжлүүлэх", icon: "play", on: true }); }
      if (!cont) setChart();
    },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= signal — хос замт хэсгийн автоблокировк (АБ), замын хэлхээ ======================= */
M.signal = (X) => {
  const P = X.p, H = 0.5, NMX = 8, X0 = -7.4, X1 = 7.4, Z1 = -0.55, Z2 = 0.55, TP = 8;
  const RR = 0.6, RP = 4.0, IP = 0.20, ID = 0.12, RSN = 0.06, RIMIN = 1, RIMAX = 50; // Ом/км, Ом, А — сургалтын утга
  const cY = "#facc15", cG = "#22c55e", cR = "#ef4444";
  /* ---- замын хэлхээ: тогтмол гүйдлийн дамжуулах шугамын гинжин матриц [A B; C D] ---- */
  function M2(d, ri) { const g = 1 / Math.max(0.05, ri), gm = Math.sqrt(RR * g), zc = Math.sqrt(RR / g), x = gm * Math.max(0, d), ch = Math.cosh(x), sh = Math.sinh(x); return [ch, zc * sh, sh / zc, ch]; }
  const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]];
  const RB = (ri) => 5 * ri + 1; // тасарсан зам төмрийг тойрох балласт–газрын замын эквивалент, Ом (сургалтын)
  // реле гүйдэл I_р: l — км; ev — [{x (км, релейн төгсгөлөөс), sh — шунт Ом | br — цуваа эсэргүүцэл Ом}]
  function relI(l, ri, E, Ro, ev) {
    let K = [1, 0, 0, 1], x0 = 0; const es = (ev || []).slice().sort((a, b) => a.x - b.x);
    for (const e of es) { const x = clamp(e.x, 0, l); K = mul(M2(x - x0, ri), K); K = mul(e.sh != null ? [1, 0, 1 / Math.max(1e-4, e.sh), 1] : [1, e.br, 0, 1], K); x0 = x; }
    K = mul(M2(l - x0, ri), K);
    return E / Math.max(1e-9, K[0] * RP + K[1] + Ro * (K[2] * RP + K[3]));
  }
  const worstSh = (l, E, Ro, R) => Math.max(relI(l, RIMAX, E, Ro, [{ x: 0, sh: R }]), relI(l, RIMAX, E, Ro, [{ x: l / 2, sh: R }]), relI(l, RIMAX, E, Ro, [{ x: l, sh: R }]));
  function checks(l, E, Ro) {
    const nI = relI(l, RIMIN, E, Ro), shI = worstSh(l, E, Ro, RSN); let cI = 0, cRi = 1;
    for (const ri of [1, 1.5, 2, 3, 4, 6, 10, 20, 50]) { const v = relI(l, ri, E, Ro, [{ x: l / 2, br: RB(ri) }]); if (v > cI) { cI = v; cRi = ri; } }
    let lo = 0.001, hi = 3, rs = 0; if (worstSh(l, E, Ro, lo) <= ID) { for (let k = 0; k < 28; k++) { const m = Math.sqrt(lo * hi); if (worstSh(l, E, Ro, m) <= ID) lo = m; else hi = m; } rs = lo; }
    return { nI, shI, cI, cRi, rs, okN: nI >= IP, okS: shI <= ID, okC: cI <= ID };
  }
  let lmax = null;
  function lRange() { const E = +P.E, Ro = +P.Ro; let a = null, b = null; for (let l = 0.4; l <= 4.0001; l += 0.05) { const c = checks(l, E, Ro); if (c.okN && c.okS && c.okC) { if (a == null) a = l; b = l; } } lmax = { a, b }; }

  /* ---- төлөв ---- */
  let seed = 1, t = 0, acc = 0, run = true, B = [], B2 = [], T1 = [], T2 = [], nextT = 0, next2 = 0, idc = 0, pass = [], over = 0, dang = 0, near = 0, flt = null, warned = {}, dirty = true;
  const g4 = gate(4), g2 = gate(2);
  const nb = () => clamp(Math.round(+P.nb), 4, NMX), lb = () => +P.lb, Ltot = () => nb() * lb(), sx = () => (X1 - X0) / Ltot();
  const vmax = () => +P.vmax / 3.6, bd = () => +P.bdec;
  const sBrake = (v) => v * TP + v * v / (2 * bd());
  function resetSim() {
    t = 0; acc = 0; T1 = []; T2 = []; pass = []; over = 0; dang = 0; near = 0; warned = {}; nextT = 20; idc = 0; const r = rng(seed); next2 = 60 + r() * 240;
    B = Array.from({ length: NMX }, () => ({ pick: true, I: 0.3, ang: 0, truth: false, xs: 0 })); B2 = Array.from({ length: NMX }, () => false); dirty = true;
  }
  /* ---- хэсгийн эзлэлт ба реле ---- */
  function relays() {
    const n = nb(), l = lb() / 1000, ri = +P.ri, E = +P.E, Ro = +P.Ro, fi = clamp(Math.round(+P.sb) - 1, 0, n - 1);
    for (let i = 0; i < n; i++) {
      const b = B[i], a0 = i * lb(), a1 = a0 + lb(); let xs = Infinity;
      for (const tr of T1) { const tl = tr.s - tr.len; if (tr.s > a0 && tl < a1) xs = Math.min(xs, Math.max(tl, a0) - a0); }
      b.truth = xs < Infinity; b.xs = xs;
      const ev = []; if (b.truth) ev.push({ x: xs / 1000, sh: +P.Rsh });
      let EE = E; if (flt && flt.i === i) { if (flt.k === "brk") ev.push({ x: l / 2, br: RB(ri) }); else if (flt.k === "sc") ev.push({ x: l / 2, sh: 0.002 }); else if (flt.k === "pw") EE = 0; }
      let I = relI(l, ri, EE, Ro, ev);
      if (flt && flt.k === "ij" && flt.i === i && i > 0) { const inj = 0.8 * E / (Ro + RP); I = P.pol ? I - inj : I + inj; }
      I = Math.max(0, I); b.I = I; if (I >= IP) b.pick = true; else if (I <= ID) b.pick = false;
      if (b.truth && b.pick && !warned["d" + i]) { warned["d" + i] = 1; dang++; X.note(`АЮУЛТАЙ ГЭМТЭЛ: ${i + 1}П-д галт тэрэг байхад реле татсан (хэсэг чөлөөтэй харагдана) — fail-safe зөрчигдөв`, true); X.step(4); }
      if (!b.truth || !b.pick) warned["d" + i] = 0;
    }
    for (let i = 0; i < n; i++) { const a0 = i * lb(), a1 = a0 + lb(); B2[i] = T2.some((tr) => tr.s > a0 && tr.s - tr.len < a1); }
  }
  const occ = (i) => i < nb() && !B[i].pick;
  function freeAhead(j) { const n = nb(), A = +P.asp; let f = 0; while (f < A - 1 && j + f < n && !occ(j + f)) f++; if (j + f >= n && f < A - 1) return 9; return f; }
  const LR = [null, null, cR], LY = [cY, null, null], LYG = [cY, cG, null], LG = [null, cG, null];
  function lampsOf(f) { if (f === 0) return LR; if (f === 1) return LY; if (+P.asp === 4 && f === 2) return LYG; return LG; }
  /* ---- галт тэрэгний хөдөлгөөн (дохионы мэдээллийн хүрээнд тоормосны муруй) ---- */
  function stepSim() {
    t += H; const n = nb(), L = lb(), Lt = Ltot(), b = bd(), vm = vmax();
    if (t >= nextT) { const head = T1[T1.length - 1]; if (!occ(0) && (!head || head.s - head.len > 60)) { T1.push({ id: ++idc, s: 30, v: vm * 0.85, len: +P.lp, pj: 0, em: false }); nextT += +P.hp * 60; } }
    if (t >= next2) { T2.push({ s: 0, v: 22, len: 800 }); next2 += 540; }
    T1.forEach((tr, k) => {
      let j = Math.floor(tr.s / L + 1e-9) + 1, eoa = Infinity;
      if (j < n) { const f = freeAhead(j); eoa = f >= 9 ? Infinity : (j + f) * L - 30; }
      const ah = T1[k - 1]; if (ah) { const gap = ah.s - ah.len - tr.s; if (gap < 250) { eoa = Math.min(eoa, tr.s + gap - 120); if (!tr.em && gap < 220) { tr.em = true; near++; X.note(`№${tr.id}: урд галт тэрэгний сүүл ${nf(gap, 0)} м-т — яаралтай тоормос (дохио буруу мэдээлэл өгсөн байж болзошгүй)`, true); } } else tr.em = false; }
      const d = eoa - tr.s, va = d <= 0 ? 0 : b * (-TP + Math.sqrt(TP * TP + 2 * d / b));
      const vt = Math.min(vm, va);
      tr.v = tr.v < vt ? Math.min(vt, tr.v + 0.15 * H) : Math.max(0, tr.v - Math.min(1.6 * b, Math.max(b, (tr.v - vt) / H)) * H);
      const s0 = tr.s; tr.s += tr.v * H;
      if (tr.s > eoa + 5 && eoa < Infinity && !tr.ov) { tr.ov = true; over++; X.note(`№${tr.id} хориглосон дохиог давлаа: дохио гэнэт хаагдаж тоормосны зай хүрсэнгүй (S_т = ${nf(sBrake(tr.v), 0)} м)`, true); }
      const jm = Math.floor(n / 2) * L; if (s0 < jm && tr.s >= jm) { pass.push(t); X.step(2); }
      const bj = Math.floor(s0 / L), bj2 = Math.floor(tr.s / L); if (bj2 !== bj) tr.ov = false;
    });
    compact(T1, Lt);
    for (const tr of T2) tr.s += tr.v * H; compact(T2, Lt);
    relays();
  }
  function headway() {
    const iv = []; for (let i = 1; i < pass.length; i++) iv.push((pass[i] - pass[i - 1]) / 60);
    const A = +P.asp, v = +P.vmax, L = lb(), lp = +P.lp, Ig = 0.06 * (A === 4 ? 4 : 3) * L / v + 0.06 * lp / v, Iy = 0.06 * ((A === 4 ? 3 : 2) * L + lp) / v;
    return { iv, min: iv.length ? Math.min(...iv) : NaN, mean: iv.length ? iv.reduce((a, b) => a + b, 0) / iv.length : NaN, Ig, Iy };
  }

  /* ---- 3D ---- */
  const rk = railKit(X, { sp: 0.12 }); rk.seg(-7.9, Z1, 7.9, Z1); rk.seg(-7.9, Z2, 7.9, Z2); rk.done();
  const ptr = ptrTrack(X);
  const strip = imesh(X, boxG(1, 0.012, 1), own(X, "#ffffff", { r: 0.8 }), NMX * 2, null, "#16a34a"); X.tag(strip, "Блок хэсэг (замын хэлхээ): ногоон — чөлөөтэй, улаан — эзлэгдсэн, улбар — аюултай (эзлэгдсэн боловч чөлөөтэй харагдана), ягаан — хуурамч эзлэлт. Дарвал шинжлэх блокоор сонгоно", () => { const h = ptr.hit(strip); if (h && h.instanceId != null && h.instanceId % NMX < nb()) selB(h.instanceId % NMX); });
  const joint = imesh(X, boxG(0.03, 0.045, 0.02), own(X, "#dc2626", { r: 0.5 }), (NMX + 1) * 4); X.tag(joint, "Изоляцтай холбоос — хөрш замын хэлхээг тусгаарлана");
  const cab = imesh(X, boxG(0.13, 0.2, 0.11), own(X, "#9ca3af", { r: 0.6, m: 0.3 }), NMX + 1); X.tag(cab, "Релейн шүүгээ (замын реле, кодын төхөөрөмж) — дохионы дэргэд, релейн төгсгөл");
  const bat = imesh(X, boxG(0.1, 0.1, 0.09), own(X, "#475569", { r: 0.6 }), NMX + 1); X.tag(bat, "Тэжээлийн төгсгөл: трансформатор/батарей + хязгаарлах эсэргүүцэл R_о");
  const SD = []; for (let i = 0; i < NMX; i++) SD.push({ x: 0, z: Z1 - 0.32, L: [cY, cG, cR], h: 0.42, vis: false }); for (let i = 0; i < NMX; i++) SD.push({ x: 0, z: Z2 + 0.32, L: [cY, cG, cR], h: 0.42, vis: false, f: -1 });
  const sk = sigKit(X, SD); X.tag(sk.head, "Автоблокировкийн гэрлэн дохио: Ш — шар, Н — ногоон, У — улаан (дээрээс доош)");
  const tb = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.55, m: 0.15 }), 24, null, "#7c2d12"); X.tag(tb, "Галт тэрэг (биеийн урт масштабтай)");
  const cLoc = X.col("#b45309"), cBody = X.col("#57534e"), cBody2 = X.col("#1e3a8a"), cStr = { f: X.col("#16a34a"), o: X.col("#dc2626"), d: X.col("#f97316"), s: X.col("#c026d3"), g: X.col("#334155") };
  // релейн өрөө: N замын реле (тунгалаг бүрхүүл, якорь, контактын дэнлүү)
  const RX = (i) => -3.2 + i * 0.92, RZ = 2.55;
  const rack = X.box(7.9, 0.06, 0.7, "#334155", { r: 0.6 }); X.add(rack, 0, 0.55, RZ); const rack2 = X.box(7.9, 0.55, 0.06, "#1f2937", { r: 0.6 }); X.add(rack2, 0, 0, RZ - 0.32);
  const rcase = imesh(X, boxG(0.62, 0.72, 0.5), own(X, "#e2e8f0", { op: 0.28, r: 0.1 }), NMX); X.tag(rcase, "Замын реле (татах 0.20 А, буух 0.12 А — сургалтын) — дарвал тухайн блокийг сонгоно", () => { const h = ptr.hit(rcase); if (h && h.instanceId != null && h.instanceId < nb()) selB(h.instanceId); });
  const coil = imesh(X, cylG(0.1, 0.32), own(X, "#b45309", { m: 0.3, r: 0.5 }), NMX * 2);
  const armG = new T.BoxGeometry(0.46, 0.035, 0.16); armG.translate(0.2, 0, 0); const arm = imesh(X, armG, own(X, "#cbd5e1", { m: 0.85, r: 0.3 }), NMX); X.tag(arm, "Якорь: татсан (дээш) — хэсэг чөлөөтэй; буусан — эзлэгдсэн/гэмтэл (fail-safe: тэжээл тасарвал буна)");
  const clamp_ = imesh(X, new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NMX * 2, null, "#27272a");
  const rl = Array.from({ length: NMX }, (_, i) => X.label("", [RX(i), 1.42, RZ]));
  const bl = Array.from({ length: NMX }, () => X.label("", [0, 0.2, Z1 - 0.62]));
  const scr = stand(X, 7.6, 2.8, 0.45, { px: 1280, bg: "#0b1220" }); X.add(scr.g, 0, 0, -2.6); X.tag(scr.scr.mesh, "Сонгосон блокийн замын хэлхээ: схем, реле гүйдэл, 3 горимын шалгалт");
  X.label("Тэгш бус зам (1) →", [-5.9, 0.3, Z1 - 0.05]); X.label("← Тэгш зам (2)", [5.9, 0.3, Z2 + 0.05]);
  const _e = new T.Euler(), _qq = new T.Quaternion();
  function layout() {
    const n = nb(), s = sx(), L = lb();
    for (let i = 0; i < NMX; i++) {
      const vis = i < n, x0 = X0 + i * L * s, w = L * s;
      if (vis) { put(strip, i, x0 + w / 2, 0.001, Z1, w - 0.02, 1, 0.3); put(strip, NMX + i, X1 - i * L * s - w / 2, 0.001, Z2, w - 0.02, 1, 0.3); } else { hide(strip, i); hide(strip, NMX + i); }
      sk.move(i, x0 + 0.06, Z1 - 0.32, vis); sk.move(NMX + i, X1 - i * L * s - 0.06, Z2 + 0.32, vis);
      if (vis) { put(cab, i, x0 + 0.2, 0, Z1 - 0.38); put(bat, i, x0 + w - 0.15, 0, Z1 - 0.3); put(rcase, i, RX(i), 0.61, RZ); put(coil, i * 2, RX(i) - 0.12, 0.65, RZ); put(coil, i * 2 + 1, RX(i) + 0.12, 0.65, RZ); } else { hide(cab, i); hide(bat, i); hide(rcase, i); hide(coil, i * 2); hide(coil, i * 2 + 1); hide(arm, i); hide(clamp_, i * 2); hide(clamp_, i * 2 + 1); }
      rl[i].show(vis); bl[i].show(vis); if (vis) { setL(rl[i], `${i + 1}П`); bl[i].pos = [x0 + w / 2, 0.2, Z1 - 0.66]; setL(bl[i], `${i + 1}П`); }
    }
    let k = 0; for (let i = 0; i <= NMX; i++) for (const [z, xx] of [[Z1, X0 + i * L * s], [Z2, X1 - i * L * s]]) for (const dz of [-0.035, 0.035]) { if (i <= n) put(joint, k, xx, 0.02, z + dz); else hide(joint, k); k++; }
    upd(strip, joint, cab, bat, rcase, coil); dirty = true;
  }
  function draw3D(dt) {
    const n = nb(), s = sx(); let k = 0;
    for (const tr of T1) { const xh = X0 + tr.s * s, xt = X0 + Math.max(0, tr.s - tr.len) * s, lo = Math.max(0.1, 36 * s); if (xh < X0) continue; const xb = Math.min(xh - lo, X1); put(tb, k, (Math.min(xh, X1 + 0.3) + Math.max(xh - lo, X0 - 0.3)) / 2, 0.035, Z1, Math.max(0.01, Math.min(xh, X1 + 0.3) - Math.max(xh - lo, X0 - 0.3)), 0.11, 0.085); tb.setColorAt(k++, cLoc);
      const a = Math.max(xt, X0 - 0.3), bb = Math.min(xb, X1 + 0.3); if (bb > a) { put(tb, k, (a + bb) / 2, 0.035, Z1, bb - a, 0.09, 0.08); tb.setColorAt(k++, cBody); } }
    for (const tr of T2) { const xh = X1 - tr.s * s, xt = X1 - Math.max(0, tr.s - tr.len) * s, lo = Math.max(0.1, 36 * s), a = Math.max(xh, X0 - 0.3), bb = Math.min(xt, X1 + 0.3); if (bb > a) { put(tb, k, (a + Math.min(a + lo, bb)) / 2, 0.035, Z2, Math.min(lo, bb - a), 0.11, 0.085); tb.setColorAt(k++, cLoc); if (bb > a + lo) { put(tb, k, (a + lo + bb) / 2, 0.035, Z2, bb - a - lo, 0.09, 0.08); tb.setColorAt(k++, cBody2); } } }
    for (; k < 24; k++) hide(tb, k); U(tb);
    for (let i = 0; i < n; i++) {
      const b = B[i]; strip.setColorAt(i, b.truth && b.pick ? cStr.d : !b.truth && !b.pick ? cStr.s : b.truth ? cStr.o : cStr.f); strip.setColorAt(NMX + i, B2[i] ? cStr.o : cStr.f);
      sk.set(i, lampsOf(freeAhead(i))); let f2 = 0; while (f2 < +P.asp - 1 && i + f2 < n && !B2[i + f2]) f2++; sk.set(NMX + i, lampsOf(i + f2 >= n && f2 < +P.asp - 1 ? 9 : f2));
      b.ang += ((b.pick ? 0 : -0.32) - b.ang) * Math.min(1, dt * 10);
      _e.set(0, 0, b.ang); _qq.setFromEuler(_e); _m4.compose(_v.set(RX(i) - 0.22, 0.9, RZ + 0.05), _qq, _s.set(1, 1, 1)); arm.setMatrixAt(i, _m4);
      put(clamp_, i * 2, RX(i) - 0.14, 1.22, RZ + 0.26, 0.05, 0.05, 0.05); put(clamp_, i * 2 + 1, RX(i) + 0.14, 1.22, RZ + 0.26, 0.05, 0.05, 0.05);
      clamp_.setColorAt(i * 2, b.pick ? cStr.f : cStr.g); clamp_.setColorAt(i * 2 + 1, b.pick ? cStr.g : cStr.o);
      setL(rl[i], `${i + 1}П · ${nf(b.I, 2)} А`);
    }
    upd(strip, arm, clamp_);
  }
  function drawScr() {
    dirty = false; const n = nb(), i = clamp(Math.round(+P.sb) - 1, 0, n - 1), b = B[i], l = lb() / 1000, c3 = checks(l, +P.E, +P.Ro), f = freeAhead(i), hw = headway();
    scr.scr.set((c, W, Hh) => {
      txt(c, `${i + 1}П замын хэлхээ · l = ${grp(lb())} м · r_и = ${nf(+P.ri, 1)} Ом·км · E = ${nf(+P.E, 1)} В · R_о = ${nf(+P.Ro, 2)} Ом`, 24, 32, { f: F(26, 800), c: "#93c5fd" });
      const xa = 230, xb = W - 230, y1 = 110, y2 = 190;
      line(c, xa, y1, xb, y1, "#cbd5e1", 7); line(c, xa, y2, xb, y2, "#cbd5e1", 7);
      if (flt && flt.i === i && flt.k === "brk") { c.fillStyle = "#0b1220"; c.fillRect((xa + xb) / 2 - 9, y1 - 8, 18, 16); txt(c, "тасархай", (xa + xb) / 2, y1 - 24, { f: F(20, 800), c: "#fca5a5", a: "center" }); }
      if (flt && flt.i === i && flt.k === "sc") { line(c, (xa + xb) / 2, y1, (xa + xb) / 2, y2, "#f472b6", 6); txt(c, "богино холбоо", (xa + xb) / 2 + 10, (y1 + y2) / 2, { f: F(20, 800), c: "#f9a8d4" }); }
      // реле (зүүн — дохионы тал), тэжээл (баруун)
      c.fillStyle = b.pick ? "#14532d" : "#7f1d1d"; rr(c, 40, 100, 150, 100, 12); c.fill(); txt(c, "Реле", 115, 128, { f: F(24, 800), c: "#fff", a: "center" }); txt(c, b.pick ? "татсан" : "буусан", 115, 168, { f: F(22, 800), c: b.pick ? "#86efac" : "#fca5a5", a: "center" });
      line(c, 190, 130, xa, y1, "#94a3b8", 3); line(c, 190, 170, xa, y2, "#94a3b8", 3);
      c.fillStyle = "#1e293b"; rr(c, W - 190, 100, 150, 100, 12); c.fill(); txt(c, flt && flt.i === i && flt.k === "pw" ? "E = 0 В" : `E ${nf(+P.E, 1)} В`, W - 115, 128, { f: F(22, 800), c: flt && flt.i === i && flt.k === "pw" ? "#fca5a5" : "#fde68a", a: "center" }); txt(c, `R_о ${nf(+P.Ro, 2)} Ом`, W - 115, 168, { f: F(20, 700), c: "#e2e8f0", a: "center" });
      line(c, W - 190, 130, xb, y1, "#94a3b8", 3); line(c, W - 190, 170, xb, y2, "#94a3b8", 3);
      if (b.truth) { const x = xa + clamp(b.xs / lb(), 0, 1) * (xb - xa); line(c, x, y1 - 14, x, y2 + 14, "#f97316", 8); txt(c, `R_ш = ${nf(+P.Rsh, 2)} Ом (тэрэгний тэнхлэг)`, x + 12, y2 + 30, { f: F(20, 800), c: "#fdba74" }); }
      txt(c, `I_р = ${nf(b.I, 3)} А   (татах ≥ ${IP}, буух ≤ ${ID})`, 40, 250, { f: F(30, 800), c: b.pick ? "#86efac" : "#fca5a5" });
      txt(c, `Дохио ${i + 1}: ${["УЛААН", "ШАР", +P.asp === 4 ? "ШАР + НОГООН" : "НОГООН", "НОГООН"][Math.min(3, f >= 9 ? 3 : f)]}`, W - 40, 250, { f: F(28, 800), c: "#fde68a", a: "right" });
      const rowY = 296, ok = (v) => (v ? "✓" : "✗");
      [[`Хэвийн (r_и = 1): I = ${nf(c3.nI, 3)} А ≥ ${IP}`, c3.okN], [`Шунт (R_ш = 0.06, r_и = 50): I = ${nf(c3.shI, 3)} А ≤ ${ID}`, c3.okS], [`Хяналт (тасархай, r_и.кр ≈ ${c3.cRi}): I = ${nf(c3.cI, 3)} А ≤ ${ID}`, c3.okC]].forEach(([s, g], k) => txt(c, `${ok(g)} ${s}`, 40, rowY + k * 40, { f: F(25, 700), c: g ? "#bbf7d0" : "#fecaca" }));
      txt(c, `Шунтын мэдрэг чанар R_ш.чув = ${nf(c3.rs, 3)} Ом (норм ≥ 0.06)`, 40, Hh - 24, { f: F(25, 800), c: c3.rs >= RSN ? "#bbf7d0" : "#fecaca" });
      txt(c, lmax && lmax.b ? `Зөвшөөрөгдөх урт: ${nf(lmax.a, 2)}–${nf(lmax.b, 2)} км` : "Энэ E, R_о-д 3 горим зэрэг хангагдахгүй", W - 40, rowY, { f: F(24, 800), c: "#e2e8f0", a: "right" });
      txt(c, `S_т(v_max) = ${grp(sBrake(vmax()))} м · l_бл = ${grp(lb())} м`, W - 40, rowY + 40, { f: F(24, 700), c: (+P.asp === 3 ? lb() : 2 * lb()) >= sBrake(vmax()) ? "#bbf7d0" : "#fecaca", a: "right" });
      txt(c, `I_тооц = ${nf(hw.Ig, 1)} мин · хэмжсэн ${Number.isFinite(hw.min) ? nf(hw.min, 1) : "—"} мин`, W - 40, rowY + 80, { f: F(24, 700), c: "#e2e8f0", a: "right" });
      txt(c, `Цаг ${hms(t)} · дохио давсан ${over} · аюултай гэмтэл ${dang} · яаралтай тоормос ${near}`, W - 40, rowY + 80 + 48, { f: F(22, 700), c: dang || over ? "#fca5a5" : "#94a3b8", a: "right" });
    });
  }
  function selB(i) { X.setParam("sb", i + 1); if (flt) flt.i = i; dirty = true; setChart(); X.note(`${i + 1}П блок сонгогдлоо`); }
  function setChart() {
    const cv = P.cv, l = lb() / 1000, E = +P.E, Ro = +P.Ro; X.bars(null);
    if (cv === "len") {
      X.chartCfg({ x: "Блокийн урт l, км", y: "Реле гүйдэл I_р, А", type: "line", series: [{ n: "Хэвийн (r_и=1)", c: "#16a34a" }, { n: "Шунт 0.06 Ом (r_и=50)", c: "#dc2626" }, { n: "Тасархай (r_и.кр)", c: "#7c3aed" }], lines: [{ y: IP, n: "I_тат", c: "#16a34a" }, { y: ID, n: "I_буух", c: "#dc2626" }, { x: l, n: "l_бл", c: "#0f172a" }], xr: [0.4, 4], yr: null });
      const a = [], b = [], cc = []; for (let x = 0.4; x <= 4.0001; x += 0.1) { const q = checks(x, E, Ro); a.push([+x.toFixed(2), +q.nI.toFixed(4)]); b.push([+x.toFixed(2), +q.shI.toFixed(4)]); cc.push([+x.toFixed(2), +q.cI.toFixed(4)]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, cc); return;
    }
    if (cv === "hw") {
      const v = +P.vmax, lp = +P.lp, hw = headway();
      X.chartCfg({ x: "Блокийн урт l_бл, м", y: "Интервал I, мин", type: "line", series: [{ n: "3 утга, ногоон (k=3)", c: "#16a34a" }, { n: "3 утга, шар (k=2)", c: "#ca8a04" }, { n: "4 утга, ногоон (k=4)", c: "#2563eb" }, { n: "Хэмжсэн", c: "#dc2626" }], lines: [], xr: [1000, 2600], yr: null });
      for (let k = 0; k < 3; k++) { const kk = [3, 2, 4][k], pts = []; for (let x = 1000; x <= 2600; x += 100) pts.push([x, +(0.06 * (kk * x + lp) / v).toFixed(3)]); X.plotSet(k, pts); }
      X.plotSet(3, Number.isFinite(hw.min) ? [[lb(), +hw.min.toFixed(2)], [lb() + 1, +hw.min.toFixed(2)]] : []); return;
    }
    X.chartCfg({ x: "Шунтын байрлал (релейн төгсгөлөөс), км", y: "Реле гүйдэл I_р, А", type: "line", series: [{ n: "R_ш = 0.06 Ом, r_и = 50 (норм)", c: "#dc2626" }, { n: `R_ш = ${nf(+P.Rsh, 2)} Ом, r_и = ${nf(+P.ri, 1)} (одоо)`, c: "#f97316" }, { n: "Шунтгүй, r_и = 1", c: "#16a34a" }], lines: [{ y: IP, n: "I_тат", c: "#16a34a" }, { y: ID, n: "I_буух", c: "#dc2626" }], xr: [0, l], yr: null });
    const a = [], b = [], cc = []; for (let k = 0; k <= 30; k++) { const x = l * k / 30; a.push([+x.toFixed(3), +relI(l, RIMAX, E, Ro, [{ x, sh: RSN }]).toFixed(4)]); b.push([+x.toFixed(3), +relI(l, +P.ri, E, Ro, [{ x, sh: +P.Rsh }]).toFixed(4)]); cc.push([+x.toFixed(3), +relI(l, RIMIN, E, Ro).toFixed(4)]); }
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, cc);
  }
  function check() {
    X.step(1); const l = lb() / 1000, c3 = checks(l, +P.E, +P.Ro), sb = sBrake(vmax()), A = +P.asp, okL = (A === 3 ? lb() : 2 * lb()) >= sb, ok = (v) => (v ? "✓" : "✗");
    X.row(["Хэвийн горим", lb(), `r_и = 1 Ом·км, E = ${nf(+P.E, 1)} В, R_о = ${nf(+P.Ro, 2)}`, `I ≥ ${IP} А`, `${nf(c3.nI, 3)} А`, ok(c3.okN)]);
    X.row(["Шунтын горим", lb(), "R_ш = 0.06 Ом, r_и = 50, хамгийн муу цэг", `I ≤ ${ID} А`, `${nf(c3.shI, 3)} А`, ok(c3.okS)]);
    X.row(["Шунтын мэдрэг чанар", lb(), "хамгийн муу цэг, r_и = 50", "≥ 0.06 Ом", `${nf(c3.rs, 3)} Ом`, ok(c3.rs >= RSN)]);
    X.row(["Хяналтын горим", lb(), `зам төмөр тасрах, r_и.кр = ${c3.cRi}`, `I ≤ ${ID} А`, `${nf(c3.cI, 3)} А`, ok(c3.okC)]);
    X.row(["Блокийн урт ↔ тоормос", lb(), `${A} утга, v = ${+P.vmax} км/ц, b = ${nf(bd(), 2)}`, `${A === 3 ? "l_бл" : "2·l_бл"} ≥ S_т`, `S_т = ${grp(sb)} м`, ok(okL)]);
    const all = c3.okN && c3.okS && c3.okC && c3.rs >= RSN && okL;
    X.result(`<b>Замын хэлхээ ба блокийн тооцоо ${all ? "— бүх шаардлага хангагдав ✓" : "— шаардлага хангагдаагүй ✗"}:</b> хэвийн горимд I<sub>р</sub> = ${nf(c3.nI, 3)} А (татах ${IP} А), шунтын горимд ${nf(c3.shI, 3)} А (буух ${ID} А), R<sub>ш.чув</sub> = ${nf(c3.rs, 3)} Ом, тасархай үед ${nf(c3.cI, 3)} А (r<sub>и.кр</sub> ≈ ${c3.cRi} Ом·км). ${lmax && lmax.b ? `Энэ E, R<sub>о</sub>-д зөвшөөрөгдөх хэлхээний урт ${nf(lmax.a, 2)}–${nf(lmax.b, 2)} км.` : "Энэ E, R<sub>о</sub>-д гурван горим зэрэг хангагдах урт алга — E эсвэл R<sub>о</sub>-г өөрчил."} Тоормосны зам S<sub>т</sub> = v·t<sub>п</sub> + v²/2b = ${grp(sb)} м ${okL ? "≤" : ">"} ${A === 3 ? "l<sub>бл</sub>" : "2·l<sub>бл</sub>"} = ${grp(A === 3 ? lb() : 2 * lb())} м.`);
  }
  function hwRow() {
    X.step(5); const hw = headway(), A = +P.asp;
    X.row([`Интервал (${A} утга)`, lb(), `v = ${+P.vmax} км/ц, l_г.т = ${+P.lp} м`, `ногоон ${nf(hw.Ig, 2)} / шар ${nf(hw.Iy, 2)} мин`, Number.isFinite(hw.min) ? `мин ${nf(hw.min, 2)}, дундаж ${nf(hw.mean, 2)} мин` : "хэмжилт хангалтгүй", Number.isFinite(hw.min) ? (hw.min >= hw.Iy - 0.05 ? "✓" : "?") : "—"]);
    X.result(`<b>Галт тэрэг хоорондын интервал:</b> тооцоо I = 0.06·(k·l<sub>бл</sub> + l<sub>г.т</sub>)/v — ногоон дохиогоор (k = ${A === 4 ? 4 : 3}) <b>${nf(hw.Ig, 2)} мин</b>, шараар (k = ${A === 4 ? 3 : 2}) ${nf(hw.Iy, 2)} мин. ${hw.iv.length ? `Хэсгийн дунд (${Math.floor(nb() / 2) + 1}-р дохио) хэмжсэн ${hw.iv.length} интервал: хамгийн бага <b>${nf(hw.min, 2)} мин</b>, дундаж ${nf(hw.mean, 2)} мин (төлөвлөсөн ${+P.hp} мин).` : "Хэмжилт хангалтгүй — галт тэрэг явуулна уу."} Нэвтрүүлэх чадвар N ≈ 1440/I = ${nf(1440 / hw.Ig, 0)} галт тэрэг/хоног (нэг чиглэлд, техникийн цонхгүй).`);
  }

  const I = {
    title: "Автоблокировк: замын хэлхээ, дохионы утга, блокийн урт ба интервал",
    goal: "Хос замт хэсгийн <b>автоматаар блоклох систем (АБ)</b>-ийг загварчлах: блок хэсэг бүрийн <b>замын хэлхээг</b> (тэжээл, R<sub>о</sub>, зам төмөр, балласт, реле) <b>хэвийн, шунтын, хяналтын</b> гурван горимоор тооцож <b>шунтын мэдрэг чанар</b> ≥ 0.06 Ом эсэхийг шалгах; <b>3 ба 4 утгат</b> дохионы логикийг ажиглах; блокийн уртыг <b>тоормосны зам</b> v²/2b-тэй тулгах; гэмтэл (зам төмөр тасрах, богино холбоо, тэжээл тасрах, изоляцын эвдрэл) оруулж <b>аюулгүй төлөвт шилжих</b> (fail-safe) зарчмыг батлах; галт тэрэг хоорондын <b>интервалыг</b> хэмжиж I = 0.06·(k·l<sub>бл</sub> + l<sub>г.т</sub>)/v-тэй харьцуулах.",
    kit: ["Хос замт хэсэг (1 — тэгш бус, 2 — тэгш чиглэл), 4–8 блок хэсэг", "Замын хэлхээ: тэжээлийн трансформатор, хязгаарлах эсэргүүцэл R_о, изоляцтай холбоос, замын реле", "Гурван дэнлүүт автоблокировкийн дохио (шар, ногоон, улаан)", "Релейн шүүгээ ба релейн өрөө (якорь, урд/ар контакт)", "Шунтын хэмжүүр 0.06 Ом, амперметр"],
    theory: "<p><b>Замын хэлхээ</b> — зам төмрийг дамжуулагч болгосон цахилгаан хэлхээ: тэжээлийн төгсгөлд E ба R<sub>о</sub>, релейн төгсгөлд замын реле (R<sub>р</sub> = 4 Ом, татах 0.20 А, буух 0.12 А — сургалтын). Зам төмрийн эсэргүүцэл r = 0.6 Ом/км, балластын (тусгаарлалтын) эсэргүүцэл r<sub>и</sub> = 1 (нойтон) … 50 (хуурай) Ом·км. Дамжуулах шугамын тэгшитгэл: γ = √(r/r<sub>и</sub>), Z<sub>в</sub> = √(r·r<sub>и</sub>), [U; I]<sub>тэж</sub> = [ch γl, Z<sub>в</sub>sh γl; sh γl/Z<sub>в</sub>, ch γl]·[U; I]<sub>р</sub>; шунт — [1, 0; 1/R<sub>ш</sub>, 1], тасархай — [1, R<sub>т</sub>; 0, 1]; I<sub>р</sub> = E / (K<sub>11</sub>R<sub>р</sub> + K<sub>12</sub> + R<sub>о</sub>(K<sub>21</sub>R<sub>р</sub> + K<sub>22</sub>)).</p>" +
      "<p><b>Гурван горим:</b> (1) <b>хэвийн</b> — хэсэг чөлөөтэй, r<sub>и.min</sub> = 1 Ом·км үед реле найдвартай татна (I ≥ I<sub>тат</sub>); (2) <b>шунтын</b> — хамгийн муу цэгт R<sub>ш</sub> = 0.06 Ом (норматив), r<sub>и</sub> → ∞ үед реле буна (I ≤ I<sub>буух</sub>); <b>шунтын мэдрэг чанар</b> R<sub>ш.чув</sub> — реле буусаар байх хамгийн их шунт, ≥ 0.06 Ом байх ёстой; (3) <b>хяналтын</b> — зам төмөр тасрахад (тойрох зам R<sub>т</sub> = 5r<sub>и</sub> + 1 Ом — сургалтын) критик r<sub>и</sub>-д ч реле буна. E, R<sub>о</sub> ихсэхэд хэвийн горим сайжирч, шунт ба хяналтын горим муудна — зөвшөөрөгдөх уртын муж үүснэ.</p>" +
      "<p><b>Дохионы утга:</b> 3 утгат — улаан (блок эзлэгдсэн), шар (урд 1 блок чөлөөтэй), ногоон (≥ 2); 4 утгат — шар+ногоон (2 блок), ногоон (≥ 3). <b>Тоормосны зам</b> S<sub>т</sub> = v·t<sub>п</sub> + v²/(2b) (t<sub>п</sub> = 8 с бэлтгэлийн хугацаа); 3 утгат АБ-д l<sub>бл</sub> ≥ S<sub>т</sub>, 4 утгатад 2·l<sub>бл</sub> ≥ S<sub>т</sub>. Загварт машинч дохионы мэдээллийн хүрээнд (дараагийн дохионы утга) тоормосны муруйгаар явна — тоормосны физикийг биш, зөвхөн томьёог ашиглана.</p>" +
      "<p><b>Интервал:</b> I = 0.06·(k·l<sub>бл</sub> + l<sub>г.т</sub>)/v (мин; м, км/ц), k = 3 (3 утга, ногооноор), 2 (шараар), 4 (4 утга, ногооноор). <b>Fail-safe:</b> аливаа гэмтэл (тэжээл, тасархай, богино холбоо) реле буух → эзэлсэн → улаан руу шилжинэ. Изоляцтай холбоос эвдэрвэл хөрш хэлхээний гүйдэл орж ирнэ — хөрш хэлхээний <b>туйлшрал ээлжилсэн</b> бол туйлшралт реле буруу туйлшилд татахгүй (аюулгүй), ээлжлээгүй бол эзлэгдсэн хэсэг чөлөөтэй харагдаж болно (аюултай гэмтэл, wrong-side failure).</p>",
    safety: "Замын хэлхээ, дохионы төхөөрөмжид зөвхөн дохиолол-холбооны (ШЧ) эрх бүхий ажилтан, галт тэрэгний хөдөлгөөнийг зохицуулсны дараа «Журнал ДУ-46»-д бичилт хийж ажиллана; ажиллаж буй замд дохиогоор хамгаалж, галт тэрэг ойртоход замаас 2 м-ээс дээш зайд зайлна; изоляцтай холбоосыг металл эд зүйлээр холбохгүй; шунтын шалгалтыг 0.06 Ом-ын шунтаар хийнэ; зэвэрсэн зам төмөр, хөнгөн бүрэлдэхүүнд (шунт алдагдах эрсдэл) тусгай журам мөрдөнө; гэмтэл илэрвэл дохиог хаалттай байлгаж, галт тэрэгийг зөвшөөрлөөр явуулна.",
    steps: ["Блокийн тоо, урт, дохионы утгын тоог сонгоно", "Замын хэлхээг 3 горимоор шалгаж шунтын мэдрэг чанарыг тодорхойлно", "Галт тэрэг явуулж дохионы утга солигдохыг ажиглана", "Гэмтэл оруулж аюулгүй төлөвт (улаан) шилжихийг шалгана", "Туйлшралын ээлжлэлгүй үед изоляцын эвдрэлийн аюулыг харна", "Интервалыг хэмжиж тооцоотой харьцуулна"],
    params: [
      { k: "asp", n: "Дохионы утгын тоо", opts: [[3, "3 утгат АБ"], [4, "4 утгат АБ"]], v: 3 },
      { k: "nb", n: "Блок хэсгийн тоо", min: 4, max: 8, step: 1, v: 6 },
      { k: "lb", n: "Блок хэсгийн урт l_бл", u: "м", min: 1000, max: 2600, step: 50, v: 1800 },
      { k: "vmax", n: "Галт тэрэгний дээд хурд", u: "км/ц", min: 60, max: 120, step: 5, v: 80 },
      { k: "bdec", n: "Ажлын тоормосны удаашрал b", u: "м/с²", min: 0.2, max: 0.8, step: 0.05, v: 0.35 },
      { k: "lp", n: "Галт тэрэгний урт", u: "м", min: 400, max: 1050, step: 50, v: 850 },
      { k: "hp", n: "Төлөвлөсөн интервал (явуулах)", u: "мин", min: 3, max: 15, step: 0.5, v: 6 },
      { k: "E", n: "Тэжээлийн хүчдэл E", u: "В", min: 2, max: 10, step: 0.1, v: 5.5 },
      { k: "Ro", n: "Хязгаарлах эсэргүүцэл R_о", u: "Ом", min: 0.1, max: 3, step: 0.05, v: 0.6 },
      { k: "ri", n: "Балластын эсэргүүцэл (одоо)", u: "Ом·км", min: 0.5, max: 50, step: 0.5, v: 5 },
      { k: "Rsh", n: "Галт тэрэгний шунтын эсэргүүцэл", u: "Ом", min: 0.01, max: 0.5, step: 0.01, v: 0.03 },
      { k: "sb", n: "Шинжлэх / гэмтэлтэй блок", min: 1, max: 8, step: 1, v: 3 },
      { k: "flt", n: "Гэмтлийн төрөл", opts: [["brk", "Зам төмөр тасрах"], ["sc", "Богино холбоо (металл)"], ["pw", "Тэжээл тасрах"], ["ij", "Изоляцтай холбоос эвдрэх (блокийн эхэнд)"]], v: "brk" },
      { k: "pol", n: "Хөрш хэлхээний туйлшрал ээлжилсэн", bool: true, v: true },
      { k: "ts", n: "Цагийн хурдасгал", u: "×", min: 5, max: 60, step: 5, v: 20 },
      { k: "cv", n: "График", opts: [["x", "Шунтын байрлал → реле гүйдэл"], ["len", "Хэлхээний урт → гүйдэл (3 горим)"], ["hw", "Интервал ↔ блокийн урт"]], v: "x" },
    ],
    actions: [{ k: "chk", n: "Хэлхээг 3 горимоор шалгах", pri: true, icon: "check" }, { k: "run", n: "Түр зогсоох", icon: "pause" }, { k: "flt", n: "Гэмтэл оруулах", icon: "zap" }, { k: "fix", n: "Гэмтэл арилгах", icon: "reset" }, { k: "hw", n: "Интервал хэмжих (дүгнэлт)", icon: "timer" }, { k: "new", n: "Галт тэрэгний урсгалыг шинэчлэх", icon: "play" }],
    chart: { x: "Шунтын байрлал, км", y: "Реле гүйдэл I_р, А", type: "line", series: [{ n: "" }] },
    cols: ["Шалгалт", "l_бл, м", "Нөхцөл", "Шаардлага / тооцоо", "Үр дүн", "Дүгнэлт"],
    view: { pos: [0, 8.2, 9.4], target: [0, 0.4, 0] },
    reset() { seed = newSeed(); run = true; flt = null; resetSim(); layout(); lRange(); setChart(); X.act("run", { n: "Түр зогсоох", on: false, icon: "pause" }); },
    onParam(k) {
      if (k === "nb" || k === "lb") { resetSim(); layout(); setChart(); X.step(0); }
      if (k === "asp") X.step(0);
      if (k === "E" || k === "Ro") lRange();
      if (k === "sb" && flt) flt.i = clamp(Math.round(+P.sb) - 1, 0, nb() - 1);
      if (k === "pol" && flt && flt.k === "ij") { warned = {}; }
      if (k !== "ts") { setChart(); dirty = true; }
    },
    onAction(k) {
      if (k === "chk") { check(); setChart(); }
      else if (k === "run") { run = !run; X.act("run", run ? { n: "Түр зогсоох", icon: "pause", on: false } : { n: "Үргэлжлүүлэх", icon: "play", on: true }); }
      else if (k === "flt") { flt = { k: P.flt, i: clamp(Math.round(+P.sb) - 1, 0, nb() - 1), t /* оруулсан цаг — хамтрагчийн replay тэр мөчөөс хэрэглэнэ */ }; warned = {}; X.step(3); if (flt.k === "ij" && !P.pol) X.step(4);
        X.note(`${flt.i + 1}П: «${{ brk: "зам төмөр тасарсан", sc: "богино холбоо", pw: "тэжээл тасарсан", ij: "изоляцтай холбоос эвдэрсэн" }[flt.k]}» — реле, дохионы төлвийг ажиглана уу`); }
      else if (k === "fix") { flt = null; X.note("Гэмтэл арилгагдав"); }
      else if (k === "hw") { hwRow(); X.setParam("cv", "hw"); setChart(); }
      else if (k === "new") { seed = newSeed(); resetSim(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run) { acc += dt * +P.ts; let n = 0; while (acc >= H && n < 200) { acc -= H; stepSim(); n++; } }
      else relays();
      draw3D(dt);
      if (g4(dt)) drawScr();
    },
    read() {
      const i = clamp(Math.round(+P.sb) - 1, 0, nb() - 1), hw = headway();
      return [["Хэсгийн урт", nf(Ltot() / 1000, 1), "км"], [`${i + 1}П реле гүйдэл`, nf(B[i].I, 3), "А"], [`${i + 1}П реле`, B[i].pick ? "татсан (чөлөөтэй)" : "буусан (эзлэгдсэн)"], ["Тоормосны зам S_т", grp(sBrake(vmax())), "м"],
        ["Интервал тооцоо (ногоон)", nf(hw.Ig, 1), "мин"], ["Хэмжсэн хамгийн бага интервал", Number.isFinite(hw.min) ? nf(hw.min, 1) : "—", "мин"], ["Хэсэгт буй галт тэрэг", T1.length], ["Дохио давсан / аюултай / яаралтай", `${over} / ${dang} / ${near}`]];
    },
    // хөдөлж буй галт тэрэг байх үед л (гэмтлээр бүгд улаан дохионд зогссон, эсвэл хэсэг хоосон үед төлөв детерминист)
    busy: () => run && T1.some((tr) => tr.v > 0.05),
    snap: () => ({ seed, flt, t, run }),
    load(s) {
      if (!s) return;
      const sd = (+s.seed >>> 0) || seed, end = clamp(+s.t || 0, 0, 864000);
      let pf = s.flt && ["brk", "sc", "pw", "ij"].includes(s.flt.k) ? { k: s.flt.k, i: clamp(+s.flt.i | 0, 0, NMX - 1), t: clamp(+s.flt.t || 0, 0, 864000) } : null;
      const sameF = (a, b) => a && b && a.k === b.k && Math.abs(a.t - b.t) < 1e-6;
      // ижил seed, хамтрагчаас хэт түрүүлээгүй, шинэ гэмтэл одоогийн цагаас хойш бол одоогийн төлвөөс үргэлжлүүлнэ (бүтэн replay биш)
      let cont = sd === seed && t - end <= Math.max(30, 3 * +P.ts) && !(s.run === false && t > end + 1e-9);
      if (cont && pf && !sameF(flt, pf) && pf.t < t - 1e-9) cont = false;
      if (!cont) { seed = sd; flt = null; resetSim(); layout(); lRange(); }
      if (pf && sameF(flt, pf)) { flt.i = pf.i; pf = null; } else if (!pf) flt = null; // гэмтэл арилгагдсан
      const act = () => { if (pf && t >= pf.t - 1e-9) { flt = pf; pf = null; warned = {}; } };
      // нэг load-д ≤ 7200 с (14400 алхам) — урт явсан хамтрагчийг дараагийн load-уудаар гүйцнэ
      const lim = t + 7200; act(); while (t < end - 1e-9 && t < lim) { stepSim(); act(); }
      if (pf) { flt = pf; warned = {}; } // (хамтрагчаас 7200 с-ээс их хоцорсон ховор тохиолдолд гэмтлийг шууд хэрэглэнэ)
      if (typeof s.run === "boolean" && s.run !== run) { run = s.run; X.act("run", run ? { n: "Түр зогсоох", icon: "pause", on: false } : { n: "Үргэлжлүүлэх", icon: "play", on: true }); }
      if (!cont) setChart(); dirty = true;
    },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= disp — нэг замт хэсгийн бодит хугацааны диспетчер ======================= */
M.disp = (X) => {
  const P = X.p, NS = 7, XA = -7.2, XB = 7.2, ZL = 0.95, ZS = 0.5, HZ = 300, LIM = 2500, NBB = 9;
  const TY = { P: { n: "Зорчигч", v: 75, c: "#2563eb", l: 0.42, w: 4 }, C: { n: "Чингэлэг", v: 65, c: "#7c3aed", l: 0.7, w: 2 }, F: { n: "Ачаа", v: 50, c: "#9a3412", l: 0.9, w: 1 } };
  const SN = ["А", "Баянтал", "Хөндий", "Сайр", "Улаанбулаг", "Цагаан", "Б"];
  let seed = 1, km = [], TR = [], PR = [], dec = {}, plan = null, S = null, flt = [], rst = [], now = 0, run = true, acc = 0, hist = [], open = [], cmpRes = null, dirty = true, uiKey = "", openT = 0;
  const g2 = gate(2), g1 = gate(1);
  const ev = (i, g, d) => (i * NS + g) * 2 + d;
  const RE = [0, 1, 2, 3, 4, 5, 6], RW = [6, 5, 4, 3, 2, 1, 0], rt = (tr) => (tr.dir > 0 ? RE : RW);
  const pos = (tr, g) => (tr.dir > 0 ? g : 6 - g);
  const xOf = (g) => XA + km[g] / km[6] * (XB - XA);
  const wOf = (tr) => (tr.ty === "P" ? +P.wP : TY[tr.ty].w);
  /* ---- сценари: хэсгийн урт, галт тэрэг ---- */
  function scen() {
    const r = rng(seed), n = clamp(Math.round(+P.nt), 6, 10); km = [0]; for (let g = 1; g < NS; g++) km.push(km[g - 1] + 8 + Math.round(r() * 5));
    TR = []; let tE = 0, tW = 6; const no = { 1: 0, "-1": 0 };
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? -1 : 1, u = r(), ty = u < 0.25 ? "P" : u < 0.5 ? "C" : "F", t0 = dir > 0 ? (tE += 14 + r() * 30) : (tW += 14 + r() * 30);
      const num = ty === "P" ? (dir > 0 ? 201 : 202) + 2 * no[dir]++ : ty === "C" ? (dir > 0 ? 1301 : 1302) + 2 * no[dir]++ : (dir > 0 ? 2401 : 2402) + 2 * no[dir]++;
      TR.push({ id: i, no: String(num), dir, ty, v: TY[ty].v, t0: Math.round(t0), dw: ty === "P" ? { 3: 2 } : {} });
    }
    PR = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      const A = TR[a], B = TR[b];
      if (A.dir !== B.dir) { const e = A.dir > 0 ? a : b, w = A.dir > 0 ? b : a; PR.push({ key: `o${e}-${w}`, t: "o", i: e, j: w }); }
      else { const ah = A.t0 <= B.t0 ? a : b, bh = ah === a ? b : a; PR.push({ key: `f${ah}-${bh}`, t: "f", i: ah, j: bh }); }
    }
  }
  /* ---- хуваарийг урагш тархаах (alternative graph): шийдвэр → цагууд, саатал ---- */
  const runT = (tr, g, h, td) => { let f = 1; for (const q of rst) if (Math.min(g, h) === q.s && td >= q.t) f = Math.max(f, q.f); return Math.abs(km[h] - km[g]) / tr.v * 60 * f; };
  function cons(d, skip) {
    const C = [], tau = +P.tau;
    for (const p of PR) {
      if (skip && skip.has(p.key)) continue; const m = d[p.key];
      if (p.t === "o") { if (m < 6) C.push(ev(p.i, m, 1), ev(p.j, m, 0), tau); if (m > 0) C.push(ev(p.j, m, 1), ev(p.i, m, 0), tau); }
      else { const A = TR[p.i], r = rt(A); for (let k = 0; k < 6; k++) { const a = r[k], b = r[k + 1]; if (m < 0 || pos(A, b) <= pos(A, m)) C.push(ev(p.j, a, 1), ev(p.i, b, 0), 1); else C.push(ev(p.i, a, 1), ev(p.j, b, 0), 1); } }
    }
    return C;
  }
  function prop(d, o = {}) {
    const n = TR.length, V = new Float64Array(n * NS * 2), fx = o.fix, lb0 = o.now || 0, C = cons(d, o.skip);
    for (let k = 0; k < V.length; k++) V[k] = fx && !Number.isNaN(fx[k]) ? fx[k] : lb0;
    let ch = true, it = 0, bad = 0;
    const set = (e, v) => { if (v > V[e] + 1e-7) { if (fx && !Number.isNaN(fx[e])) { if (v > V[e] + 0.5) bad++; return; } V[e] = v; ch = true; } };
    while (ch && it < 80) {
      ch = false; it++;
      for (const tr of TR) {
        const r = rt(tr), i = tr.id; set(ev(i, r[0], 0), tr.t0); set(ev(i, r[0], 1), tr.t0);
        for (let k = 0; k < 7; k++) {
          const g = r[k]; let dw = tr.dw[g] || 0; for (const f of flt) if (f.i === i && f.g === g) { dw += f.x; set(ev(i, g, 1), f.t + f.x); }
          set(ev(i, g, 1), V[ev(i, g, 0)] + dw);
          if (o.pb && plan && tr.ty === "P" && k > 0 && k < 6) set(ev(i, g, 1), plan.V[ev(i, g, 1)]);
          if (k < 6) { const h = r[k + 1], td = V[ev(i, g, 1)]; set(ev(i, h, 0), td + runT(tr, g, h, td)); }
        }
      }
      for (let k = 0; k < C.length; k += 3) set(C[k], V[C[k + 1]] + C[k + 2]);
    }
    const dead = ch;
    let base = 0, cap = 0; const dl = [];
    for (const tr of TR) { const f = rt(tr)[6], a = V[ev(tr.id, f, 0)], b0 = o.base ? o.base[tr.id] : plan ? plan.arr[tr.id] : a, x = Math.max(0, a - b0); dl.push(x); base += wOf(tr) * x; }
    const capAt = [];
    for (let g = 1; g < 6; g++) { const iv = []; for (const tr of TR) { const a = V[ev(tr.id, g, 0)], b = V[ev(tr.id, g, 1)]; if (b - a > 0.05) iv.push([a, 1], [b, -1]); } iv.sort((x, y) => x[0] - y[0] || x[1] - y[1]); let c = 0; for (const [, s] of iv) { c += s; if (c > 2) { cap++; capAt.push(g); break; } } }
    return { V, base, cap, capAt, dead, bad, dl, cost: base + 300 * cap + (dead ? 1e5 : 0) + bad * 1e4 };
  }
  // одоо болсон үйл явдлыг бэхлэх (өнгөрснийг өөрчлөхгүй)
  function fixNow(V) { const fx = new Float64Array(V.length).fill(NaN); for (let k = 0; k < V.length; k++) if (V[k] <= now + 1e-6) fx[k] = V[k]; return fx; }
  function nxt(tr, V) { const r = rt(tr); for (let k = 0; k < 7; k++) { const g = r[k]; if (k === 6) return V[ev(tr.id, g, 0)] > now ? g : -1; if (V[ev(tr.id, g, 1)] > now) return g; } return -1; }
  /* ---- нээлттэй шийдвэр ба сонголт ---- */
  function options(V, all) {
    const out = [];
    for (const p of PR) {
      const A = TR[p.i], B = TR[p.j], cur = dec[p.key]; let ops = [];
      if (p.t === "o") {
        const lo = all ? 0 : nxt(A, V), hi = all ? 6 : nxt(B, V); if (lo < 0 || hi < 0 || lo > hi) continue;
        let c = lo, bd = Infinity; for (let g = lo; g <= hi; g++) { const d = Math.abs(V[ev(A.id, g, 0)] - V[ev(B.id, g, 0)]); if (d < bd) { bd = d; c = g; } }
        for (let g = Math.max(lo, c - 1); g <= Math.min(hi, c + 1); g++) ops.push(g); if (cur >= lo && cur <= hi && !ops.includes(cur)) ops.push(cur);
        if (ops.length > 1) out.push({ p, ops: ops.sort((a, b) => a - b), tm: Math.min(V[ev(A.id, c, 0)], V[ev(B.id, c, 0)]) });
      } else {
        if (B.v <= A.v && cur < 0) continue;
        const na = all ? (A.dir > 0 ? 0 : 6) : nxt(A, V), nb_ = all ? (A.dir > 0 ? 0 : 6) : nxt(B, V); if (na < 0 || nb_ < 0) continue;
        const lo = Math.max(pos(A, na), pos(A, nb_)); if (cur >= 0 && pos(A, cur) < lo) continue;
        ops = [-1]; for (let q = Math.max(1, lo); q <= 5; q++) { const g = A.dir > 0 ? q : 6 - q, gap = V[ev(B.id, g, 0)] - V[ev(A.id, g, 0)]; if (gap < 30 && gap > -30) ops.push(g); }
        ops = ops.slice(0, 4); if (cur >= 0 && !ops.includes(cur)) ops.push(cur);
        if (ops.length > 1) out.push({ p, ops, tm: V[ev(B.id, A.dir > 0 ? 0 : 6, 1)] });
      }
    }
    return out.filter((o) => all || o.tm < now + 150).sort((a, b) => a.tm - b.tm);
  }
  /* ---- шийдэгчид: greedy (дараалсан миопик) ба салаалж хязгаарлах (B&B) ---- */
  function greedy(ctx, opn) {
    const d = Object.assign({}, dec); let nodes = 0;
    for (const o of opn) { let bo = d[o.p.key], bc = Infinity; for (const m of o.ops) { d[o.p.key] = m; const c = prop(d, ctx).cost; nodes++; if (c < bc - 1e-9) { bc = c; bo = m; } } d[o.p.key] = bo; }
    const r = prop(d, ctx); return { d, r, nodes };
  }
  function bnb(ctx, opn) {
    // rolling horizon: эхний NBB шийдвэрийг бүрэн хайна, үлдсэнийг greedy-ийн утгаар бэхэлнэ
    const g = greedy(ctx, opn); let best = g.r.cost, bd = Object.assign({}, g.d), nodes = g.nodes, full = true; opn = opn.slice(0, NBB);
    const d = Object.assign({}, g.d), rest = opn.map((o, k) => new Set(opn.slice(k + 1).map((q) => q.p.key)));
    (function dfs(k) {
      if (nodes > LIM) { full = false; return; }
      if (k === opn.length) { const r = prop(d, ctx); nodes++; if (r.cost < best - 1e-9) { best = r.cost; bd = Object.assign({}, d); } return; }
      const o = opn[k], ord = o.ops.slice().sort((a, b) => (a === g.d[o.p.key] ? -1 : b === g.d[o.p.key] ? 1 : 0));
      for (const m of ord) { d[o.p.key] = m; const lb = prop(d, Object.assign({}, ctx, { skip: rest[k] })); nodes++; if (lb.base < best - 1e-9) dfs(k + 1); if (nodes > LIM) break; }
      d[o.p.key] = g.d[o.p.key];
    })(0);
    return { d: bd, r: prop(bd, ctx), nodes, full };
  }
  const ctxNow = () => ({ fix: S ? fixNow(S.V) : null, now, pb: true });
  function recompute(noHist) { S = prop(dec, ctxNow()); open = options(S.V, false); if (!noHist) hist.push([+(now / 60).toFixed(3), +S.base.toFixed(1)]); if (hist.length > 300) hist.shift(); dirty = true; uiKey = ""; }
  function makePlan() {
    plan = null; dec = {};
    const free = prop({}, { skip: new Set(PR.map((p) => p.key)) }), base = TR.map((tr) => free.V[ev(tr.id, rt(tr)[6], 0)]);
    for (const p of PR) { if (p.t === "f") { dec[p.key] = -1; continue; } const A = TR[p.i], B = TR[p.j]; let c = 0, bd = Infinity; for (let g = 0; g <= 6; g++) { const x = Math.abs(free.V[ev(A.id, g, 0)] - free.V[ev(B.id, g, 0)]); if (x < bd) { bd = x; c = g; } } dec[p.key] = c; }
    const ctx = { base }, cur = prop(dec, ctx), opn = options(cur.V, true), b = bnb(ctx, opn); dec = b.d;
    const V = prop(dec, ctx).V; plan = { V: V.slice(), arr: TR.map((tr) => V[ev(tr.id, rt(tr)[6], 0)]), dec: Object.assign({}, dec), wait: b.r.base };
    S = prop(dec, { now: 0, pb: true }); open = options(S.V, false); hist = []; dirty = true; uiKey = "";
  }

  /* ---- 3D: шугам, зөрлөг, галт тэрэг, диспетчерийн дэлгэц ---- */
  let rk = null, trkM = [];
  const blds = imesh(X, boxG(0.42, 0.26, 0.3), own(X, "#f5f5f4", { r: 0.7 }), NS); X.tag(blds, "Зөрлөг / өртөөний байр (дарвал тухайн цэгийг дараагийн зөрөлтөд сонгоно)", () => { const h = ptr.hit(blds); if (h && h.instanceId != null) pickSt(h.instanceId); });
  const roofs = imesh(X, boxG(0.48, 0.05, 0.36), own(X, "#7f1d1d", { r: 0.6 }), NS);
  const ptr = ptrTrack(X);
  const tb = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.5, m: 0.15 }), 24, null, "#57534e"); X.tag(tb, "Галт тэрэг (өнгө — төрөл: цэнхэр зорчигч, ягаан чингэлэг, хүрэн ачаа)");
  const pl = Array.from({ length: 10 }, () => plate(X, 0.62)), cf = Array.from({ length: 5 }, () => plate(X, 0.9));
  const stl = Array.from({ length: NS }, () => X.label("", [0, 0.6, 1.55]));
  const scr = stand(X, 11.2, 3.5, 0.2, { px: 1600, bg: "#f8fafc" }); X.add(scr.g, 0, 0, -2.0); X.tag(scr.scr.mesh, "Гүйцэтгэлийн график (бодит хугацаа): тасархай — төлөвлөгөө, бүдүүн — гүйцэтгэсэн, нимгэн — таамаг");
  const cT = { P: X.col(TY.P.c), C: X.col(TY.C.c), F: X.col(TY.F.c), L: X.col("#1f2937") };
  function buildLine() {
    if (rk) { for (const m of trkM) { X.g.remove(m); m.geometry.dispose(); m.material.dispose(); } }
    rk = railKit(X, { sp: 0.11 }); rk.seg(-7.8, ZL, 7.8, ZL);
    for (let g = 0; g < NS; g++) { const x = xOf(g), hw = g === 0 || g === 6 ? 0.9 : 0.55, d = 0.3; const x0 = g === 0 ? x - 0.4 : x - hw, x1 = g === 6 ? x + 0.4 : x + hw;
      if (g > 0) rk.seg(x0 - d, ZL, x0, ZS); rk.seg(x0, ZS, x1, ZS); if (g < 6) rk.seg(x1, ZS, x1 + d, ZL);
      if (g === 0 || g === 6) { const s = g === 0 ? 1 : -1; rk.seg(x - s * 0.4, ZS - 0.4, x + s * 1.0, ZS - 0.4); rk.seg(x + s * 1.0, ZS - 0.4, x + s * 1.3, ZS); }
      put(blds, g, x, 0, 1.55); put(roofs, g, x, 0.26, 1.55); stl[g].pos = [x, 0.62, 1.55]; setL(stl[g], g === 0 || g === 6 ? `${SN[g]} өртөө · ${km[g]} км` : `${SN[g]} · ${km[g]} км`); }
    const o = rk.done(); trkM = [o.rm, o.bm, o.sm]; X.tag(o.bm, "Нэг замт хэсэг ба зөрлөгийн салаа зам (хоёр замтай: үндсэн + зөрөх)"); upd(blds, roofs);
  }
  const stQ = Array.from({ length: NS }, () => []), zOf = new Float32Array(12); let stG = 0;
  const byArr = (x, y) => S.V[ev(x, stG, 0)] - S.V[ev(y, stG, 0)];
  function draw3D() {
    let k = 0, pi = 0; for (const q of stQ) q.length = 0; zOf.fill(NaN);
    for (const tr of TR) { const r = rt(tr), i = tr.id; for (let q = 0; q < 6; q++) { const g = r[q], a = S.V[ev(i, g, 0)], b = S.V[ev(i, g, 1)]; if (now >= a && now <= b && (q > 0 || now >= tr.t0 - 15)) { stQ[g].push(i); stG = g; } } }
    for (let g = 0; g < NS; g++) { stG = g; stQ[g].sort(byArr); stQ[g].forEach((i, q) => (zOf[i] = q === 0 ? ZS : q === 1 ? ZL : ZS - 0.4)); }
    for (const tr of TR) {
      const r = rt(tr), i = tr.id, V = S.V; let x = null, z = ZL;
      if (now < tr.t0 - 15 || now > V[ev(i, r[6], 0)] + 4) { continue; }
      for (let q = 0; q < 7; q++) { const g = r[q], a = V[ev(i, g, 0)], b = V[ev(i, g, 1)]; if (now <= b || q === 6) { if (now >= a || q === 0) { x = xOf(g); z = Number.isNaN(zOf[i]) ? (q === 6 ? ZS - 0.4 : ZL) : zOf[i]; } else { const pb = V[ev(i, r[q - 1], 1)], f = clamp((now - pb) / Math.max(1e-6, a - pb), 0, 1); x = lerp(xOf(r[q - 1]), xOf(g), f); } break; } }
      if (x == null) continue;
      const L = TY[tr.ty].l, s = tr.dir, xl = x + s * 0.0, xb = x - s * (0.08 + L / 2);
      put(tb, k, xl - s * 0.04, 0.035, z, 0.1, 0.11, 0.085); tb.setColorAt(k++, cT.L); put(tb, k, xb, 0.035, z, L, 0.09, 0.08); tb.setColorAt(k++, cT[tr.ty]);
      if (pi < pl.length) { const p = pl[pi++]; p.sp.visible = true; p.sp.position.set(x - s * 0.3, 0.42, z); p.set(`№${tr.no}`, TY[tr.ty].c); }
    }
    for (; k < 24; k++) hide(tb, k); U(tb); for (; pi < pl.length; pi++) pl[pi].sp.visible = false;
    let ci = 0; for (const g of S.capAt) if (ci < cf.length) { const p = cf[ci++]; p.sp.visible = true; p.sp.position.set(xOf(g), 0.95, ZS); p.set("! багтаамж", "#dc2626"); }
    for (const o of open) { if (ci >= cf.length) break; if (o.p.t !== "o") continue; const m = dec[o.p.key]; if (o.tm - now > 50) continue; const p = cf[ci++]; p.sp.visible = true; p.sp.position.set(xOf(m), 0.75 + 0.18 * (ci % 2), ZS); p.set(`${TR[o.p.i].no}⇄${TR[o.p.j].no}`, "#0f766e"); }
    for (; ci < cf.length; ci++) cf[ci].sp.visible = false;
  }
  function drawGraph() {
    dirty = false; if (!S) return;
    scr.scr.set((c, W, Hh) => {
      const x0 = 150, x1 = W - 30, y0 = 70, y1 = Hh - 50, tx = (t) => x0 + clamp(t, 0, HZ) / HZ * (x1 - x0), ty = (g) => y1 - km[g] / km[6] * (y1 - y0);
      txt(c, "ГҮЙЦЭТГЭЛИЙН ГРАФИК · нэг замт хэсэг А–Б", 24, 32, { f: F(30, 800), c: "#0f172a" });
      txt(c, `Одоо ${hm(360 + now)} · Σw·d = ${nf(S.base, 0)} мин${S.cap ? ` · багтаамжийн зөрчил ${S.cap}` : ""}${S.dead ? " · ГАЦАА (deadlock)" : ""}`, W - 24, 32, { f: F(28, 800), c: S.cap || S.dead ? "#b91c1c" : "#0f766e", a: "right" });
      for (let g = 0; g < NS; g++) { line(c, x0, ty(g), x1, ty(g), g === 0 || g === 6 ? "#64748b" : "#cbd5e1", g === 0 || g === 6 ? 3 : 2); txt(c, SN[g], x0 - 14, ty(g), { f: F(24, 800), c: "#334155", a: "right" }); }
      for (let m = 0; m <= HZ; m += 30) { line(c, tx(m), y0, tx(m), y1, "#e2e8f0", 1); txt(c, hm(360 + m), tx(m), y1 + 24, { f: F(18, 700), c: "#64748b", a: "center" }); }
      for (const tr of TR) {
        const r = rt(tr), V = S.V, PV = plan.V, col = TY[tr.ty].c;
        c.setLineDash([10, 8]); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); r.forEach((g, q) => { const a = PV[ev(tr.id, g, 0)], b = PV[ev(tr.id, g, 1)]; q ? c.lineTo(tx(a), ty(g)) : c.moveTo(tx(a), ty(g)); c.lineTo(tx(b), ty(g)); }); c.stroke(); c.setLineDash([]);
        const pts = []; r.forEach((g) => { pts.push([V[ev(tr.id, g, 0)], g]); pts.push([V[ev(tr.id, g, 1)], g]); }); pts.pop();
        c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); pts.forEach(([t, g], q) => (q ? c.lineTo(tx(t), ty(g)) : c.moveTo(tx(t), ty(g)))); c.stroke();
        c.lineWidth = 6; c.beginPath(); let st = false; for (let q = 0; q < pts.length; q++) { const [t, g] = pts[q]; if (t > now) { if (q > 0 && st) { const [tp, gp] = pts[q - 1], f = (now - tp) / Math.max(1e-6, t - tp), y = ty(gp) + (ty(g) - ty(gp)) * clamp(f, 0, 1); c.lineTo(tx(now), y); } break; } st ? c.lineTo(tx(t), ty(g)) : c.moveTo(tx(t), ty(g)); st = true; } c.stroke();
        const [t1, g1] = pts[1]; txt(c, tr.no, tx(t1) + 6, ty(g1) + (tr.dir > 0 ? -14 : 14), { f: F(18, 800), c: col });
      }
      for (const g of S.capAt) { c.strokeStyle = "#dc2626"; c.lineWidth = 4; c.beginPath(); c.arc(x0 + 20, ty(g), 14, 0, TAU); c.stroke(); }
      line(c, tx(now), y0 - 10, tx(now), y1, "#dc2626", 3);
    });
  }
  function drawUI() {
    const key = open.map((o) => o.p.key + dec[o.p.key] + o.ops.join(",")).join("|"); if (key === uiKey) return; uiKey = key;
    const rows = open.slice(0, 8).map((o, k) => { const A = TR[o.p.i], B = TR[o.p.j], lab = o.p.t === "o" ? `№${A.no} ⇄ №${B.no} зөрөх` : `№${B.no} → №${A.no}-г гүйцэх`;
      return `<div style="margin:3px 0"><span style="font-weight:800;font-size:12px">${esc(lab)} <span style="color:#64748b">(~${hm(360 + o.tm)})</span></span><br>${o.ops.map((m) => `<button type="button" data-k="${k}" data-m="${m}" style="min-height:32px;min-width:44px;margin:2px;border-radius:8px;border:1px solid ${dec[o.p.key] === m ? "#0f766e" : "#cbd5e1"};background:${dec[o.p.key] === m ? "#ccfbf1" : "#fff"};font-weight:800;cursor:pointer">${m < 0 ? "үгүй" : SN[m]}</button>`).join("")}</div>`; });
    const box = X.ui(`<div style="font-weight:800;margin:2px 0 4px">Нээлттэй шийдвэр (зөрөх / гүйцэх цэг)</div>${rows.join("") || '<div style="color:#64748b">Одоогоор сонгох шийдвэр алга</div>'}`);
    box.onclick = (e) => { const b = e.target.closest && e.target.closest("button[data-k]"); if (!b) return; const o = open[+b.dataset.k]; if (!o) return; setDec(o.p.key, +b.dataset.m); };
  }
  function setDec(key, m) { const old = dec[key]; dec[key] = m; recompute(); X.step(2); X.note(`Шийдвэр: ${key[0] === "o" ? "зөрөх" : "гүйцэх"} цэг → ${m < 0 ? "гүйцэлтгүй" : SN[m]} · Σw·d = ${nf(S.base, 0)} мин${S.cap ? ` · багтаамжийн зөрчил ${S.cap}` : ""}${S.dead ? " · ГАЦАА" : ""}`, S.cap > 0 || S.dead); if (old !== m) X.sync(); }
  function pickSt(g) { const o = open.find((q) => q.p.t === "o" && q.ops.includes(g)); if (!o) { X.note(`${SN[g]}: энэ цэгийг сонгох нээлттэй зөрөлт алга`); return; } setDec(o.p.key, g); }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "cmp" && cmpRes) { X.chartCfg({ x: "Шийд", y: "Жигнэсэн саатал Σw·d, мин", type: "line", series: [{ n: "Σw·d" }], lines: [], xr: null, yr: null }); X.bars(cmpRes.map(([n, r, c]) => [n, +nf(r.base, 1), c])); return; }
    if (cv === "hist") { X.chartCfg({ x: "Цаг (эхнээс), ц", y: "Таамагласан Σw·d, мин", type: "line", series: [{ n: "Σw·d", c: "#dc2626" }], lines: [], xr: null, yr: null }); X.plotSet(0, hist); return; }
    X.chartCfg({ x: "Галт тэрэг", y: "Төгсгөлд хоцрох, мин (w-ээр жигнээгүй)", type: "line", series: [{ n: "мин" }], lines: [], xr: null, yr: null });
    if (S) X.bars(TR.map((tr) => [`№${tr.no}`, +nf(S.dl[tr.id], 1), TY[tr.ty].c]));
  }
  function solve(kind) {
    const ctx = ctxNow(), opn = options(S.V, false); if (!opn.length) { X.note("Нээлттэй шийдвэр алга — шийдэх зүйлгүй"); return null; }
    const t0 = performance.now(), res = kind === "bnb" ? bnb(ctx, opn) : greedy(ctx, opn), ms = performance.now() - t0; res.ms = ms; return res;
  }
  function apply(kind) {
    const before = S.base, res = solve(kind); if (!res) return; dec = res.d; recompute(); X.step(kind === "bnb" ? 4 : 3);
    X.row([kind === "bnb" ? `B&B${res.full ? "" : " (хязгаарт хүрсэн)"}` : "Greedy", hm(360 + now), +nf(S.base, 1), +nf(S.dl.reduce((a, b) => a + b, 0), 1), S.cap, res.nodes, `${nf(res.ms, 0)} мс`]);
    X.result(`<b>${kind === "bnb" ? "Салаалж хязгаарлах (B&B)" : "Greedy (дараалсан миопик)"}:</b> ${open.length} нээлттэй шийдвэр, ${res.nodes} тооцоолсон зангилаа (${nf(res.ms, 0)} мс)${kind === "bnb" ? (res.full ? " — бүрэн хайлт, оновчтой" : " — зангилааны хязгаарт хүрсэн, сайн шийд") : ""}. Σw·d: ${nf(before, 1)} → <b>${nf(S.base, 1)} мин</b>${S.cap ? `, багтаамжийн зөрчил ${S.cap}` : ""}.`);
    setChart();
  }
  function compare() {
    const a = prop(dec, ctxNow()), g = solve("gr"), b = solve("bnb"); if (!g || !b) return;
    cmpRes = [["Одоогийн", a, "#64748b"], ["Greedy", g.r, "#ca8a04"], ["B&B", b.r, "#0f766e"]];
    for (const [n, r] of cmpRes) X.row([n, hm(360 + now), +nf(r.base, 1), +nf(r.dl.reduce((x, y) => x + y, 0), 1), r.cap, n === "Greedy" ? g.nodes : n === "B&B" ? b.nodes : 1, n === "B&B" ? (b.full ? "оновчтой" : "хязгаарт") : n === "Greedy" ? `${nf(g.ms, 0)} мс` : "—"]);
    const gap = g.r.base > 0 ? (g.r.base - b.r.base) / g.r.base * 100 : 0;
    X.result(`<b>Шийдлүүдийн харьцуулалт (${hm(360 + now)}):</b> одоогийн шийдвэр Σw·d = ${nf(a.base, 1)}, greedy = ${nf(g.r.base, 1)} (${g.nodes} үнэлгээ), B&B = <b>${nf(b.r.base, 1)}</b> (${b.nodes} зангилаа${b.full ? ", бүрэн" : ", хязгаартай"}). Greedy-ээс B&B ${nf(gap, 1)} %-иар бага. Таны шийдвэр оновчоос ${nf(a.base - b.r.base, 1)} мин·w илүү.`);
    X.setParam("cv", "cmp"); setChart(); X.step(5);
  }
  function disturb() {
    const r = rng(seed * 7 + Math.round(now * 13)), cand = TR.filter((tr) => nxt(tr, S.V) >= 0 && nxt(tr, S.V) !== rt(tr)[6]);
    if (!cand.length) { X.note("Саатуулах галт тэрэг алга", true); return; }
    const tr = cand[(r() * cand.length) | 0], g = nxt(tr, S.V), x = +P.dmag;
    if (P.dk === "loco") { flt.push({ i: tr.id, g, x, t: now }); X.note(`№${tr.no}: зүтгүүрийн гэмтэл — ${SN[g]}-д ${x} мин зогсоно`, true); }
    else { const sg = clamp(tr.dir > 0 ? g : g - 1, 0, 5); rst.push({ s: sg, t: now, f: 1 + x / 20 }); X.note(`${SN[sg]}–${SN[sg + 1]} хэсэгт замын засвар: явах хугацаа ×${nf(1 + x / 20, 2)}`, true); }
    X.step(1); recompute(); setChart(); X.sync();
  }

  const I = {
    title: "Галт тэрэгний диспетчер: саатлын үед зөрөх, гүйцэх цэгийн шийдвэр (greedy ба B&B)",
    goal: "Таван зөрлөгтэй <b>нэг замт хэсгийг</b> төвлөрсөн диспетчерийн удирдлагаар бодит хугацаанд хөтлөх: саатал (зүтгүүрийн гэмтэл, замын засвар) гармагц ирээдүйн <b>зөрчлийг</b> (нэг хэсэгт эсрэг галт тэрэг, зөрлөгийн багтаамж) урьдчилан харж, <b>зөрөх ба гүйцэх цэгийг</b> сонгох; <b>жигнэсэн нийт саатал Σw·d</b>-ийг багасгах; өөрийн шийдвэрийг <b>greedy</b> ба <b>салаалж хязгаарлах (B&B)</b> шийдэгчийн шийдтэй харьцуулах; гүйцэтгэлийн графикийг бодит хугацаанд хөтлөх.",
    kit: ["Диспетчерийн төвлөрсөн удирдлага (ДЦ) — нэг замт хэсэг А–Б, 5 зөрлөг", "Гүйцэтгэлийн график (план ба бодит)", "Галт тэрэгний мэдээлэл: дугаар, төрөл, эрэмбийн жин w", "Шийдвэр дэмжих систем: greedy, B&B шийдэгч"],
    theory: "<p><b>Загвар (alternative graph, Mascis–Pacciarelli 2002):</b> галт тэрэг i-ийн зангилаа бүрт ирэх a<sub>i,g</sub>, явах d<sub>i,g</sub> цаг. Тогтмол нум: a<sub>i,g+1</sub> ≥ d<sub>i,g</sub> + t<sub>явах</sub>, d<sub>i,g</sub> ≥ a<sub>i,g</sub> + t<sub>зогс</sub>. Сонголтот нум (шийдвэр): эсрэг чиглэлийн хос (i, j) зөрлөг m дээр зөрвөл d<sub>i,m</sub> ≥ a<sub>j,m</sub> + τ, d<sub>j,m</sub> ≥ a<sub>i,m</sub> + τ (τ — зөрлөгийн интервал); нэг чиглэлийн хосын хувьд хэсэг бүрд дараалал (ПАБ — хэсэгт нэг галт тэрэг), j нь i-г m дээр гүйцвэл m-ээс хойш дараалал солигдоно. Шийдвэр тогтсоны дараа цагийг хамгийн урт замын (Bellman–Ford) тархаалтаар олно; эерэг цикл = <b>гацаа (deadlock)</b>.</p>" +
      "<p><b>Зорилтын функц:</b> min Σ w<sub>i</sub>·max(0, a<sub>i,эцэс</sub> − a<sub>i,план</sub>) + торгууль (зөрлөгт 2-оос олон галт тэрэг — багтаамжийн зөрчил). Жин: зорчигч w = 3–6 (параметр), чингэлэг 2, ачаа 1. Зорчигчийн галт тэрэг хуваарийн цагаас эрт хөдлөхгүй. Өнгөрсөн үйл явдлыг бэхэлж, зөвхөн ирээдүйн шийдвэрийг өөрчилнө (rolling horizon).</p>" +
      "<p><b>Greedy:</b> нээлттэй шийдвэрийг цагийн дарааллаар нэг удаа авч, тус бүрд одоогийн нөхцөлд хамгийн бага Σw·d өгөх сонголтыг тогтооно (буцаж засахгүй). <b>B&B:</b> гүнээр хайх мод; доод хязгаар — шийдэгдээгүй сонголтот нумыг хасаад (сулруулга) тархаасан саатал; LB ≥ одоогийн хамгийн сайн бол салааг тайрна; эхний дээд хязгаар — greedy. Rolling horizon: цагийн дарааллаар эхний 9 шийдвэрт бүрэн хайлт, үлдсэнийг greedy-ийн утгаар бэхэлнэ; зангилааны хязгаар 2500.</p>",
    safety: "Хэсгийн диспетчерийн тушаал нь өртөөний жижүүрүүдэд заавал биелэгдэнэ; галт тэрэгний хөдөлгөөний захирамжийг бүртгэлийн журналд цаг, дугаартай тэмдэглэнэ; зөрөлтийг зөвхөн хүлээн авах-явуулах замын ашигтай урт хүрэлцэх зөрлөгт хийнэ; замын засварын үед хурд хязгаарлалтын анхааруулгыг галт тэрэг бүрт олгоно; зүтгүүр гэмтсэн галт тэрэгт туслах зүтгүүр явуулахдаа хэсгийг хаах журмыг мөрдөнө.",
    steps: ["Төлөвлөгөөт графикийг (тасархай) судалж галт тэрэгний эрэмбийг тогтооно", "Саатал оруулж, графикт гарсан зөрчил, багтаамжийн тэмдгийг ажиглана", "Нээлттэй зөрөлт/гүйцэлтийн цэгийг өөрөө сонгож Σw·d-ийг багасгана", "Greedy шийдэгчийг ажиллуулна", "B&B шийдэгчийг ажиллуулж зангилааны тоо, оновчийг харна", "Гурван шийдийг харьцуулж дүгнэнэ"],
    params: [
      { k: "nt", n: "Галт тэрэгний тоо (2 чиглэлд)", min: 6, max: 10, step: 1, v: 8 },
      { k: "wP", n: "Зорчигчийн галт тэрэгний жин w", min: 1, max: 6, step: 1, v: 4 },
      { k: "tau", n: "Зөрлөгийн интервал τ", u: "мин", min: 1, max: 4, step: 0.5, v: 2 },
      { k: "dk", n: "Саатлын төрөл", opts: [["loco", "Зүтгүүрийн гэмтэл (зогсолт)"], ["slow", "Замын засвар (хурд хязгаарлалт)"]], v: "loco" },
      { k: "dmag", n: "Саатлын хэмжээ", u: "мин", min: 5, max: 45, step: 5, v: 25 },
      { k: "ts", n: "Цагийн хурд", u: "мин/с", min: 0.5, max: 8, step: 0.5, v: 2 },
      { k: "cv", n: "График", opts: [["tr", "Галт тэрэг бүрийн хоцролт"], ["cmp", "Шийдлүүдийн Σw·d"], ["hist", "Таамагласан Σw·d — цаг"]], v: "tr" },
    ],
    actions: [{ k: "dist", n: "Саатал оруулах", icon: "zap", pri: true }, { k: "gr", n: "Greedy шийдэх", icon: "play" }, { k: "bnb", n: "B&B шийдэх", icon: "search" }, { k: "cmp", n: "Шийдлүүдийг харьцуулах", icon: "check" }, { k: "run", n: "Түр зогсоох", icon: "pause" }, { k: "new", n: "Шинэ өдөр (график)", icon: "reset" }],
    chart: { x: "Галт тэрэг", y: "Хоцролт, мин", type: "line", series: [{ n: "мин" }] },
    cols: ["Хувилбар", "Цаг", "Σw·d", "Нийт хоцролт, мин", "Багтаамжийн зөрчил", "Зангилаа/үнэлгээ", "Тэмдэглэл"],
    view: { pos: [0, 10.2, 15.6], target: [0, 1.0, -0.4] },
    reset() { seed = newSeed(); now = 0; acc = 0; flt = []; rst = []; cmpRes = null; run = true; scen(); buildLine(); makePlan(); setChart(); X.result(null); X.clearRows(); X.act("run", { n: "Түр зогсоох", on: false, icon: "pause" }); X.step(0); },
    onParam(k) {
      if (k === "nt") { now = 0; flt = []; rst = []; scen(); buildLine(); makePlan(); setChart(); return; }
      if (k === "wP" || k === "tau") { recompute(); setChart(); return; }
      if (k === "cv") setChart();
    },
    onAction(k) {
      if (k === "dist") disturb();
      else if (k === "gr") apply("gr");
      else if (k === "bnb") apply("bnb");
      else if (k === "cmp") compare();
      else if (k === "run") { run = !run; X.act("run", run ? { n: "Түр зогсоох", icon: "pause", on: false } : { n: "Үргэлжлүүлэх", icon: "play", on: true }); }
      else if (k === "new") { seed = newSeed(); now = 0; flt = []; rst = []; cmpRes = null; scen(); buildLine(); makePlan(); setChart(); X.clearRows(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run && S) { now = Math.min(HZ, now + dt * +P.ts); if (g1(dt)) { const o2 = options(S.V, false); const k2 = o2.map((o) => o.p.key).join(); if (k2 !== open.map((o) => o.p.key).join()) { open = o2; uiKey = ""; } dirty = true; openT++; if (openT % 5 === 0 && hist.length < 400) { hist.push([+(now / 60).toFixed(3), +S.base.toFixed(1)]); if (P.cv === "hist") setChart(); } } }
      if (S) draw3D();
      if (g2(dt) && dirty) drawGraph();
      if (g2(dt)) drawUI();
    },
    read() {
      if (!S) return [];
      const act = TR.filter((tr) => now >= tr.t0 && now <= S.V[ev(tr.id, rt(tr)[6], 0)]).length;
      return [["Цаг", hm(360 + now)], ["Хэсэгт буй галт тэрэг", act], ["Таамагласан Σw·d", nf(S.base, 1), "мин"], ["Нийт хоцролт", nf(S.dl.reduce((a, b) => a + b, 0), 1), "мин"], ["Багтаамжийн зөрчил", S.cap], ["Нээлттэй шийдвэр", open.length], ["Төлөвлөгөөт зөрөлтийн хүлээлт", nf(plan ? plan.wait : 0, 0), "мин·w"]];
    },
    busy: () => run && now < HZ, // цонхны төгсгөлд (HZ) цаг зогсоно
    snap: () => ({ seed, now, flt, rst, dec }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed;
      // seed (ба галт тэрэгний тоо) өөрчлөгдөөгүй бол шугам, төлөвлөгөөт графикийг (B&B) дахин барихгүй — шийдвэрийг төлөвлөгөөний утгаас эхлүүлнэ
      const same = sd === seed && plan && TR.length === clamp(Math.round(+P.nt), 6, 10);
      flt = []; rst = []; now = 0; // төлөвлөгөө саатлгүйгээр бүтнэ
      if (same) dec = Object.assign({}, plan.dec); else { seed = sd; scen(); buildLine(); makePlan(); }
      if (Array.isArray(s.flt)) flt = s.flt.slice(0, 20).filter((f) => f && TR.some((x) => x.id === +f.i) && Number.isFinite(+f.g)).map((f) => ({ i: +f.i | 0, g: clamp(+f.g | 0, 0, NS - 1), x: clamp(+f.x || 0, 0, 120), t: clamp(+f.t || 0, 0, HZ) }));
      if (Array.isArray(s.rst)) rst = s.rst.slice(0, 20).filter((f) => f && Number.isFinite(+f.s)).map((f) => ({ s: clamp(+f.s | 0, 0, NS - 2), t: clamp(+f.t || 0, 0, HZ), f: clamp(+f.f || 1, 1, 8) }));
      if (s.dec && typeof s.dec === "object") for (const p of PR) { const v = +s.dec[p.key]; if (Number.isFinite(v)) dec[p.key] = p.t === "f" ? clamp(Math.round(v), -1, NS - 1) : clamp(Math.round(v), 0, NS - 1); }
      now = clamp(+s.now || 0, 0, HZ); S = prop(dec, { now: 0, pb: true }); recompute(same); setChart();
    },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= graph — хөдөлгөөний график, нэвтрүүлэх чадвар ======================= */
M.graph = (X) => {
  const P = X.p, NS = 5, W0 = 360, XA = -6.8, XB = 6.8, ZL = 1.95, ZS = 1.55, TR_MAX = 48, TRP = 2, TZM = 1; // t_р, t_з — мин (сургалтын)
  const SN = ["Хайлааст", "Эрдэнэ", "Талбулаг", "Хүрэн", "Шивээ"];
  let seed = 1, km = [], gk = [], TRN = [], OCC = [], ARR = [], sel = -1, conf = [], tc = 0, idc = 0, dirty = true, res = null;
  const g4 = gate(4);
  const R1 = [0, 1, 2, 3, 4], R2 = [4, 3, 2, 1, 0], rt = (d) => (d > 0 ? R1 : R2);
  const xOf = (g) => XA + km[g] / km[NS - 1] * (XB - XA);
  function scen() { const r = rng(seed); km = [0]; gk = []; for (let k = 0; k < NS - 1; k++) { km.push(km[k] + 11 + Math.round(r() * 6)); gk.push(+(r() * 0.9 + 0.1).toFixed(2)); } }
  // хэсэг туулах хугацаа: тэгш бус (ачаатай, өгсүүр) t′, тэгш t″; хурдлах/удаашрахгүй цэвэр хугацаа
  const tRun = (ty, dir, k) => { const L = km[k + 1] - km[k]; if (ty === "P") return L / +P.vP * 60; const v = dir > 0 ? +P.vF * (1 - 0.18 * gk[k]) : +P.vF * (1 + 0.08 * gk[k]); return L / v * 60; };
  // графикийн үе: 4 схем (зөрлөг a ба b дээр «скр» эсвэл «нп»), T = t′ + t″ + τ_a + τ_b + t_рз
  function period(k) {
    const t1 = tRun("F", 1, k), t2 = tRun("F", -1, k), tn = +P.tnp, ts = +P.tsk; let best = null;
    for (const a of ["скр", "нп"]) for (const b of ["скр", "нп"]) {
      const T = t1 + t2 + (a === "скр" ? ts + TRP : tn + TZM) + (b === "скр" ? ts + TRP : tn + TZM);
      if (!best || T < best.T) best = { T, a, b, t1, t2 };
    }
    return best;
  }
  const lim = () => { let k0 = 0, T = 0; for (let k = 0; k < NS - 1; k++) { const p = period(k); if (p.T > T) { T = p.T; k0 = k; } } return { k: k0, T }; };
  const Nday = (T) => (1440 - +P.ttech) * +P.alpha / T;
  /* ---- график барих: эрэмбээр (зорчигч эхэнд) хамгийн эрт боломжит цагаар, зөрлөгийн интервалыг хангаж ---- */
  function sched(tr, commit, force) {
    const r = rt(tr.dir), A = new Float64Array(NS), D = new Float64Array(NS), auto = force || (!!P.auto || tr.ty === "F" && tr.auto), tn = +P.tnp, ts = +P.tsk, tpb = +P.tpab;
    let mask = 0; // зогсох (удаашрах t_з) өртөөнүүд — тодорхой болтол дахин тооцно
    for (let pass = 0; pass < NS; pass++) {
      A[r[0]] = tr.t0; let add = 0;
      for (let q = 0; q < NS - 1; q++) {
        const s = r[q], s2 = r[q + 1], k = Math.min(s, s2), dw = tr.ty === "P" && q > 0 && s === 2 ? 2 : 0, st = q === 0 || dw > 0 || (mask >> s) & 1;
        const runOf = (d) => tRun(tr.ty, tr.dir, k) + (st || d > A[s] + dw + 0.01 ? TRP : 0) + (q === NS - 2 || (mask >> s2) & 1 ? TZM : 0);
        let dep = A[s] + dw, it = 0;
        while (auto && it++ < 120) {
          let mv = false; const a2 = dep + runOf(dep);
          for (const o of OCC[k]) { const sep = o.dir === tr.dir ? tpb : ts; if (dep < o.a + sep && a2 + sep > o.d) { dep = o.a + sep; mv = true; break; } }
          if (!mv) for (const x of ARR[s2]) if (x.dir !== tr.dir && a2 > x.t - tn && a2 < x.t + tn) { dep += x.t + tn - a2 + 0.01; mv = true; break; }
          if (!mv || dep > W0 + 600) break;
        }
        if (q > 0 && dep > A[s] + dw + 0.01 && !((mask >> s) & 1)) add |= 1 << s;
        D[s] = dep; A[s2] = dep + runOf(dep);
      }
      if (!add) break; mask |= add;
    }
    D[r[NS - 1]] = A[r[NS - 1]];
    if (commit) { tr.A = A; tr.D = D; for (let q = 0; q < NS - 1; q++) { const s = r[q], s2 = r[q + 1]; OCC[Math.min(s, s2)].push({ d: D[s], a: A[s2], dir: tr.dir, id: tr.id }); ARR[s2].push({ t: A[s2], dir: tr.dir }); } }
    return { A, D };
  }
  function build() {
    OCC = Array.from({ length: NS - 1 }, () => []); ARR = Array.from({ length: NS }, () => []);
    const ord = TRN.filter((t) => t.ty === "P").concat(TRN.filter((t) => t.ty !== "P"));
    for (const tr of ord) if (tr.fx && tr.A) commit(tr); else sched(tr, true);
    check(); dirty = true;
  }
  function check() {
    conf = []; const tn = +P.tnp, ts = +P.tsk, tpb = +P.tpab;
    for (let k = 0; k < NS - 1; k++) { const L = OCC[k]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], sep = a.dir === b.dir ? tpb : ts; if (a.d < b.a + sep - 0.01 && b.d < a.a + sep - 0.01) conf.push({ k, t: (Math.max(a.d, b.d) + Math.min(a.a, b.a)) / 2, why: a.dir === b.dir ? "нэг хэсэгт хоёр галт тэрэг (ПАБ)" : "эсрэг галт тэрэг нэг хэсэгт" }); } }
    for (let g = 1; g < NS - 1; g++) { const L = ARR[g]; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i].dir !== L[j].dir && Math.abs(L[i].t - L[j].t) < tn - 0.01) conf.push({ g, t: (L[i].t + L[j].t) / 2, why: "τ_нп зөрчигдсөн" }); }
    if (conf.length > 60) conf.length = 60;
  }
  /* ---- зэрэгцээ хосолсон график (үечилсэн): зөрлөг бүрт аль чиглэл хүлээхийг (2^3 хувилбар) сонгож, үечилсэн хамгийн урт замын
     (Bellman-Ford) аргаар хамгийн бага үе T*-г хоёртын хайлтаар олно. Үйл явдал: өртөө s бүрт aO, dO, aE, dE; тэгш бус o_0 нь s-д тэгш e_(s−2)-тэй зөрнө. */
  const NV = NS * 4, EU = new Int16Array(160), EV = new Int16Array(160), EW = new Float64Array(160), EH = new Float64Array(160), POT = new Float64Array(NV);
  let ne = 0, lat = null;
  const edge = (u, v, w, h) => { if (ne < 160) { EU[ne] = u; EV[ne] = v; EW[ne] = w; EH[ne] = h; ne++; } };
  function latEdges(pat) {
    ne = 0; const ts = +P.tsk, tn = +P.tnp;
    const wo = (s) => (s === 0 ? true : s === NS - 1 ? false : !!((pat >> (s - 1)) & 1)), stO = (s) => s === NS - 1 || wo(s), stE = (s) => s === 0 || !wo(s);
    for (let s = 0; s < NS; s++) {
      const aO = s * 4, dO = aO + 1, aE = aO + 2, dE = aO + 3, h = s - 2;
      edge(aO, dO, 0, 0); edge(aE, dE, 0, 0);
      if (wo(s)) { edge(aE, dO, ts, h); if (s > 0) { edge(aO, aE, tn, -h); edge(dE, aE, 0, 0); } }
      else { edge(aO, dE, ts, -h); if (s < NS - 1) { edge(aE, aO, tn, h); edge(dO, aO, 0, 0); } }
      if (s < NS - 1) {
        edge(dO, (s + 1) * 4, tRun("F", 1, s) + (stO(s) ? TRP : 0) + (stO(s + 1) ? TZM : 0), 0);
        edge((s + 1) * 4 + 3, aE, tRun("F", -1, s) + (stE(s + 1) ? TRP : 0) + (stE(s) ? TZM : 0), 0);
      }
    }
  }
  function latOk(T) {
    POT.fill(0);
    for (let it = 0; it <= NV + 1; it++) { let ch = false; for (let e = 0; e < ne; e++) { const v = POT[EU[e]] + EW[e] + EH[e] * T; if (v > POT[EV[e]] + 1e-7) { POT[EV[e]] = v; ch = true; } } if (!ch) return true; }
    return false;
  }
  function lattice() {
    let best = null;
    for (let pat = 0; pat < 1 << (NS - 2); pat++) {
      latEdges(pat); let lo = 5, hi = 400; if (!latOk(hi)) continue;
      for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (latOk(m)) hi = m; else lo = m; }
      if (!best || hi < best.T - 1e-6) best = { T: hi, pat };
    }
    if (!best) return null;
    latEdges(best.pat); latOk(best.T + 1e-4); best.P = Float64Array.from(POT); return best;
  }
  // конфликт: шинэ галт тэрэг (A, D) нь OCC/ARR-д байгаа (зорчигчийн) замтай зөрчилдөх эсэх
  function clash(tr) {
    const r = rt(tr.dir), tn = +P.tnp, ts = +P.tsk, tpb = +P.tpab;
    for (let q = 0; q < NS - 1; q++) { const s = r[q], s2 = r[q + 1], d = tr.D[s], a = tr.A[s2];
      for (const o of OCC[Math.min(s, s2)]) { const sep = o.dir === tr.dir ? tpb : ts; if (d < o.a + sep - 0.01 && o.d < a + sep - 0.01) return true; }
      if (s2 > 0 && s2 < NS - 1) for (const x of ARR[s2]) if (x.dir !== tr.dir && Math.abs(x.t - a) < tn - 0.01) return true; }
    return false;
  }
  function fill() {
    const base = TRN.filter((t) => t.ty === "P" || !t.fx); TRN = base; build(); lat = lattice(); if (!lat) return 0;
    const T = lat.T, L = lat.P, rem = []; let n = 0;
    for (let h = 0; h < 2; h++) {
      const dir = h ? -1 : 1, org = h ? (NS - 1) * 4 + 3 : 1, m0 = Math.ceil(-L[org] / T - 1e-9);
      for (let m = m0; L[org] + m * T <= W0 && m < m0 + 40 && TRN.length < TR_MAX; m++) {
        const A = new Float64Array(NS), D = new Float64Array(NS);
        for (let s = 0; s < NS; s++) { A[s] = L[s * 4 + (h ? 2 : 0)] + m * T; D[s] = L[s * 4 + (h ? 3 : 1)] + m * T; }
        if (h) { A[NS - 1] = D[NS - 1]; D[0] = A[0]; } else { A[0] = D[0]; D[NS - 1] = A[NS - 1]; }
        const tr = { id: ++idc, dir, ty: "F", t0: h ? D[NS - 1] : D[0], fx: true, A, D };
        if (clash(tr)) { rem.push(tr); continue; } // зорчигчийн замтай давхцах ачааны замыг графикаас хасна
        commit(tr); TRN.push(tr); n++;
      }
    }
    // хасагдсан замыг үлдсэн завсарт хамгийн эрт боломжит цагаар (нэмэлт зөрөлт, гүйцэлтээр) дахин оруулахыг оролдоно
    rem.sort((a, b) => a.t0 - b.t0);
    for (const tr of rem) {
      if (TRN.length >= TR_MAX) break; const o = tr.dir > 0 ? 0 : NS - 1, f = NS - 1 - o, pure = Math.abs(tr.A[f] - tr.D[o]), t00 = tr.t0; let bst = null;
      for (let dt = -Math.round(T); dt <= 2 * T; dt += 2) { // эрт/орой шилжүүлж хамгийн богино аяллыг сонгоно (хязгаартай давталт)
        tr.t0 = t00 + dt; if (tr.t0 < 0) continue; const r = sched(tr, false, true), trip = r.A[f] - r.D[o];
        if (r.D[o] > W0 || trip > pure * 2) continue; const sc = trip + 0.2 * Math.abs(r.D[o] - t00); if (!bst || sc < bst.sc) bst = { sc, r };
      }
      if (!bst) continue; tr.A = bst.r.A; tr.D = bst.r.D; tr.t0 = tr.D[o]; tr.re = true; commit(tr); TRN.push(tr); n++;
    }
    check(); dirty = true; return n;
  }
  function commit(tr) { const r = rt(tr.dir); for (let q = 0; q < NS - 1; q++) { const s = r[q], s2 = r[q + 1]; OCC[Math.min(s, s2)].push({ d: tr.D[s], a: tr.A[s2], dir: tr.dir, id: tr.id }); ARR[s2].push({ t: tr.A[s2], dir: tr.dir }); } }
  const latTxt = () => (lat ? `зөрлөгт хүлээх: ${SN.slice(1, NS - 1).map((n, i) => `${n} — ${(lat.pat >> i) & 1 ? "тэгш бус" : "тэгш"}`).join(", ")}` : "");
  // тогтворжсон цонхонд (05:00–09:00, WA…WB) хязгаарлах хэсэгт орсон галт тэрэгний хос — захын нөлөөгүй
  const WA = 60, WB = 300;
  const pairs = (ty) => { const k = lim().k; let n = 0; for (const t of TRN) { if (t.ty !== ty || !t.A) continue; const en = t.D[t.dir > 0 ? k : k + 1]; if (en >= WA && en < WB) n++; } return n / 2; };
  function speeds() {
    let L = 0, Tu = 0, Tt = 0, Th = 0, n = 0;
    for (const tr of TRN) { if (tr.ty !== "F" || !tr.A) continue; const r = rt(tr.dir), f = r[NS - 1]; n++; L += km[NS - 1];
      Tu += tr.A[f] - tr.D[r[0]]; let wait = 0, stops = 0; for (let q = 1; q < NS - 1; q++) { const w = tr.D[r[q]] - tr.A[r[q]]; if (w > 0.01) { wait += w; stops++; } } Tt += tr.A[f] - tr.D[r[0]] - wait; for (let k = 0; k < NS - 1; k++) Th += tRun("F", tr.dir, k); }
    return n ? { n, vu: L / Tu * 60, vt: L / Tt * 60, vh: L / Th * 60 } : null;
  }

  /* ---- 3D ---- */
  const ptr = ptrTrack(X);
  const blds = imesh(X, boxG(0.5, 0.28, 0.32), own(X, "#f5f5f4", { r: 0.7 }), NS), roofs = imesh(X, boxG(0.56, 0.05, 0.38), own(X, "#14532d", { r: 0.6 }), NS);
  let trkO = null; const stl = Array.from({ length: NS }, () => X.label("", [0, 0.6, 2.6]));
  const tb = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.5, m: 0.15 }), TR_MAX * 2, null, "#57534e"); X.tag(tb, "Галт тэрэг (курсорын цагт графикаас байрлана)");
  const board = stand(X, 11.6, 4.3, 0.2, { px: 1600, bg: "#fffdf7" }); X.add(board.g, 0, 0, -1.7);
  X.tag(board.scr.mesh, "Хөдөлгөөний график: хоосон газар дарвал галт тэрэг нэмнэ (доод хагас — тэгш бус А→, дээд хагас — тэгш), шугамыг дарвал сонгоно", () => { const h = ptr.hit(board.scr.mesh); if (h && h.uv) boardClick(h.uv.x * board.scr.W, (1 - h.uv.y) * board.scr.H); });
  function buildTrack() {
    if (trkO) { for (const m of [trkO.rm, trkO.bm, trkO.sm]) { X.g.remove(m); m.geometry.dispose(); m.material.dispose(); } }
    const k2 = railKit(X, { sp: 0.11 }); k2.seg(-7.6, ZL, 7.6, ZL);
    for (let g = 0; g < NS; g++) { const x = xOf(g), hw = 0.6; k2.seg(x - hw - 0.3, ZL, x - hw, ZS); k2.seg(x - hw, ZS, x + hw, ZS); k2.seg(x + hw, ZS, x + hw + 0.3, ZL); put(blds, g, x, 0, 2.55); put(roofs, g, x, 0.28, 2.55); stl[g].pos = [x, 0.62, 2.55]; setL(stl[g], `${SN[g]} · ${km[g]} км`); }
    trkO = k2.done(); upd(blds, roofs);
  }
  const cT = { P: X.col("#dc2626"), F: X.col("#1e3a8a"), L: X.col("#1f2937") };
  function draw3D() {
    let k = 0;
    for (const tr of TRN) {
      if (!tr.A || k > TR_MAX * 2 - 2) continue; const r = rt(tr.dir); if (tc < tr.D[r[0]] - 3 || tc > tr.A[r[NS - 1]] + 2) continue;
      let x = 0, z = ZL;
      for (let q = 0; q < NS; q++) { const s = r[q]; if (tc <= tr.D[s] || q === NS - 1) { if (tc >= tr.A[s] || q === 0) { x = xOf(s); z = tr.D[s] - tr.A[s] > 0.05 || q === 0 || q === NS - 1 ? ZS : ZL; } else { const pd = tr.D[r[q - 1]], f = clamp((tc - pd) / Math.max(1e-6, tr.A[s] - pd), 0, 1); x = lerp(xOf(r[q - 1]), xOf(s), f); } break; } }
      const sd = tr.dir, L = tr.ty === "P" ? 0.4 : 0.8; put(tb, k, x - sd * 0.05, 0.035, z, 0.1, 0.11, 0.085); tb.setColorAt(k++, cT.L); put(tb, k, x - sd * (0.1 + L / 2), 0.035, z, L, 0.09, 0.08); tb.setColorAt(k++, cT[tr.ty]);
    }
    for (; k < TR_MAX * 2; k++) hide(tb, k); U(tb);
  }
  // самбар
  const GX0 = 190, GY0 = 104, GM = 60;
  function gxy(W, Hh) { const x1 = W - 30, y1 = Hh - GM; return { tx: (t) => GX0 + clamp(t, -60, W0 + 240) / W0 * (x1 - GX0), ty: (g) => y1 - km[g] / km[NS - 1] * (y1 - GY0), t: (px) => (px - GX0) / (x1 - GX0) * W0, x1, y1 }; }
  function drawBoard() {
    dirty = false; const lm = lim(), sp = speeds();
    board.scr.set((c, W, Hh) => {
      c.fillStyle = "#fffdf7"; c.fillRect(0, 0, W, Hh); const G = gxy(W, Hh);
      txt(c, `ХӨДӨЛГӨӨНИЙ ГРАФИК · ${SN[0]} – ${SN[NS - 1]} (нэг замт, ПАБ)`, 24, 34, { f: F(30, 800), c: "#14532d" });
      txt(c, `Хязгаарлах хэсэг ${SN[lm.k]}–${SN[lm.k + 1]}: T_үе = ${nf(lm.T, 1)} мин · N = ${nf(Nday(lm.T), 1)} хос/хоног · графикт ачаа ${pairs("F")} хос, зорчигч ${pairs("P")} хос${conf.length ? ` · ЗӨРЧИЛ ${conf.length}` : " · зөрчилгүй"}`, 24, 70, { f: F(24, 800), c: conf.length ? "#b91c1c" : "#0f172a" });
      for (let m = 0; m <= W0; m += 10) line(c, G.tx(m), GY0, G.tx(m), G.y1, m % 60 === 0 ? "#86efac" : m % 30 === 0 ? "#bbf7d0" : "#dcfce7", m % 60 === 0 ? 2.5 : 1);
      for (let m = 0; m <= W0; m += 30) txt(c, hm(240 + m), G.tx(m), G.y1 + 24, { f: F(18, 700), c: "#166534", a: "center" });
      for (let g = 0; g < NS; g++) { line(c, GX0, G.ty(g), G.x1, G.ty(g), "#15803d", 2); txt(c, SN[g], GX0 - 12, G.ty(g), { f: F(22, 800), c: "#14532d", a: "right" }); }
      // хязгаарлах хэсгийг тодруулах
      c.fillStyle = "rgba(250,204,21,0.12)"; c.fillRect(GX0, G.ty(lm.k + 1), G.x1 - GX0, G.ty(lm.k) - G.ty(lm.k + 1));
      c.fillStyle = "rgba(15,23,42,0.05)"; c.fillRect(GX0, GY0, G.tx(WA) - GX0, G.y1 - GY0); c.fillRect(G.tx(WB), GY0, G.x1 - G.tx(WB), G.y1 - GY0);
      c.save(); c.beginPath(); c.rect(GX0, GY0 - 10, G.x1 - GX0 + 2, G.y1 - GY0 + 20); c.clip();
      for (const tr of TRN) {
        if (!tr.A) continue; const r = rt(tr.dir), isS = tr.id === sel; c.strokeStyle = isS ? "#f59e0b" : tr.ty === "P" ? "#dc2626" : "#1e3a8a"; c.lineWidth = isS ? 5 : tr.ty === "P" ? 3.5 : 2.5;
        c.beginPath(); r.forEach((s, q) => { q ? c.lineTo(G.tx(tr.A[s]), G.ty(s)) : c.moveTo(G.tx(tr.D[s]), G.ty(s)); if (q && q < NS - 1) c.lineTo(G.tx(tr.D[s]), G.ty(s)); }); c.stroke();
      }
      for (const cf of conf) { const y = cf.g != null ? G.ty(cf.g) : (G.ty(cf.k) + G.ty(cf.k + 1)) / 2; c.strokeStyle = "#dc2626"; c.lineWidth = 4; c.beginPath(); c.arc(G.tx(cf.t), y, 16, 0, TAU); c.stroke(); }
      c.restore(); line(c, G.tx(tc), GY0 - 8, G.tx(tc), G.y1, "#f97316", 3);
      txt(c, sp ? `v_ход ${nf(sp.vh, 1)} · v_тех ${nf(sp.vt, 1)} · v_хэсгийн ${nf(sp.vu, 1)} км/ц · β = ${nf(sp.vu / sp.vt, 2)}` : "Хурд: ачааны галт тэрэг алга", 24, Hh - 18, { f: F(22, 800), c: "#334155" });
    });
  }
  function boardClick(px, py) {
    const G = gxy(board.scr.W, board.scr.H); if (px < GX0 - 10 || py < GY0 - 20 || py > G.y1 + 10) return;
    let best = -1, bd = 16; const t = G.t(px);
    for (const tr of TRN) { if (!tr.A) continue; const r = rt(tr.dir); for (let q = 0; q < NS - 1; q++) { const s = r[q], s2 = r[q + 1], ax = G.tx(tr.D[s]), ay = G.ty(s), bx = G.tx(tr.A[s2]), by = G.ty(s2), dx = bx - ax, dy = by - ay, u = clamp(((px - ax) * dx + (py - ay) * dy) / Math.max(1e-6, dx * dx + dy * dy), 0, 1), d = Math.hypot(ax + u * dx - px, ay + u * dy - py); if (d < bd) { bd = d; best = tr.id; } } }
    if (best >= 0) { sel = best; const tr = TRN.find((x) => x.id === best); X.note(`Сонгосон: ${tr.ty === "P" ? "зорчигч" : "ачаа"} ${tr.dir > 0 ? "тэгш бус" : "тэгш"}, хөдлөх ${hm(240 + tr.t0)} — «← / →» товчоор шилжүүлнэ`); dirty = true; return; }
    if (t < 0 || t > W0) return; addTrain(py > (GY0 + G.y1) / 2 ? 1 : -1, P.ty, Math.round(t));
  }
  function addTrain(dir, ty, t0) { if (TRN.length >= TR_MAX) { X.note(`Галт тэрэгний дээд тоо ${TR_MAX}`, true); return; } const tr = { id: ++idc, dir, ty, t0: clamp(t0, 0, W0) }; TRN.push(tr); sel = tr.id; build(); X.step(ty === "P" ? 3 : 0); X.note(`${ty === "P" ? "Зорчигчийн" : "Ачааны"} ${dir > 0 ? "тэгш бус" : "тэгш"} галт тэрэг ${hm(240 + tr.t0)}-д нэмэгдэв${conf.length ? ` · зөрчил ${conf.length}` : ""}`, conf.length > 0); X.sync(); }
  function report() {
    X.step(4); const lm = lim(), nF = pairs("F"), nP = pairs("P"); X.clearRows();
    for (let k = 0; k < NS - 1; k++) { const p = period(k); X.row([`${SN[k]}–${SN[k + 1]}${k === lm.k ? " (хязгаарлах)" : ""}`, km[k + 1] - km[k], +nf(p.t1, 1), +nf(p.t2, 1), `${p.a} / ${p.b}`, +nf(p.T, 1), `N = ${nf(Nday(p.T), 1)} хос/хоног`]); }
    const sp = speeds(), hasL = lat && TRN.some((t) => t.fx);
    if (hasL) X.row(["Уялдсан зэрэгцээ график", km[NS - 1], "—", "—", latTxt().replace("зөрлөгт хүлээх: ", ""), +nf(lat.T, 1), `T* ≥ T_max · N* = ${nf(Nday(lat.T), 1)} хос/хоног`]);
    X.row([`График (${(WB - WA) / 60} ц)`, km[NS - 1], "—", "—", `ачаа ${nF}, зорчигч ${nP} хос`, +nf(lm.T, 1), `${conf.length} зөрчил · ${sp ? `v_хэс ${nf(sp.vu, 1)} км/ц` : ""}`]);
    X.result(`<b>Нэвтрүүлэх чадвар:</b> хязгаарлах хэсэг ${SN[lm.k]}–${SN[lm.k + 1]}, T<sub>үе</sub> = ${nf(lm.T, 1)} мин → N = (1440 − ${+P.ttech})·${+P.alpha}/${nf(lm.T, 1)} = <b>${nf(Nday(lm.T), 1)} хос/хоног</b>. тогтворжсон ${(WB - WA) / 60} цагийн цонхонд (${hm(240 + WA)}–${hm(240 + WB)}) хязгаарлах хэсгээр онолоор W/T = ${nf((WB - WA) / lm.T, 1)} хос, графикт ${nF} хос ачаа + ${nP} хос зорчигч (хэсэгт орсон цагаар тоолов).${hasL ? ` Зөрлөг бүрт ээлжлэн зөрөх уялдсан графикийн үе T* = ${nf(lat.T, 1)} мин (${latTxt()}) — зэргэлдээ хэсгүүдийн зөрөлтийн схем нэг өртөөгөөр холбогддог тул T* ≥ T<sub>max</sub>.` : ""} ${conf.length ? `<b style="color:#b91c1c">${conf.length} зөрчил</b> (улаан тойрог).` : "Зөрчилгүй."}${sp ? ` Хурд: явах ${nf(sp.vh, 1)}, техникийн ${nf(sp.vt, 1)}, хэсгийн ${nf(sp.vu, 1)} км/ц, β = v<sub>хэс</sub>/v<sub>тех</sub> = ${nf(sp.vu / sp.vt, 2)}.` : ""}`);
    setChart();
  }
  function epsCalc() {
    const keep = TRN.slice(); TRN = keep.filter((t) => t.ty === "P"); build(); const nP = pairs("P");
    if (!nP) { TRN = keep; build(); X.note(`Эхлээд ${hm(240 + WA)}–${hm(240 + WB)} цонхонд хязгаарлах хэсгээр өнгөрөх зорчигчийн хос галт тэрэг нэмнэ үү`, true); return; }
    fill(); const nPs = TRN.slice(); TRN = []; build(); fill(); const n0 = pairs("F");
    TRN = nPs; build(); const n1 = pairs("F"), eps = (n0 - n1) / nP;
    X.step(5); X.row(["Хасах коэффициент ε", km[NS - 1], "—", "—", `${nP} хос зорчигч`, +nf(lim().T, 1), `ачаа ${n0} → ${n1} хос · ε = ${nf(eps, 2)}`]);
    X.result(`<b>Зэрэгцээ бус график:</b> зорчигчгүй үед ${hm(240 + WA)}–${hm(240 + WB)} цонхонд <b>${n0}</b> хос ачааны зам багтаж байсан; ${nP} хос зорчигчийн галт тэрэг оруулахад <b>${n1}</b> хос үлдэв. Хасах коэффициент ε = (${n0} − ${n1})/${nP} = <b>${nf(eps, 2)}</b> (нэг замт шугамд ихэвчлэн ≈ 1.2–2.0 — сургалтын; зорчигчийн хос цөөн тул цонхны захын нөлөөгөөр хэлбэлзэнэ). Ачааны нэвтрүүлэх чадвар N<sub>ач</sub> = N<sub>зэрэгцээ</sub> − ε·N<sub>зорч</sub>.`);
    res = { n0, n1, eps }; X.setParam("cv", "eps"); setChart();
  }
  function setChart() {
    const cv = P.cv; X.bars(null);
    if (cv === "N") { X.chartCfg({ x: "Техникийн цонх t_тех, мин", y: "N, хос/хоног", type: "line", series: [{ n: `α = ${+P.alpha}`, c: "#15803d" }, { n: "α = 1", c: "#94a3b8" }], lines: [{ x: +P.ttech, n: "одоо", c: "#dc2626" }], xr: [0, 240], yr: null });
      const T = lim().T, a = [], b = []; for (let t = 0; t <= 240; t += 10) { a.push([t, +((1440 - t) * +P.alpha / T).toFixed(2)]); b.push([t, +((1440 - t) / T).toFixed(2)]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    if (cv === "eps") { X.chartCfg({ x: "Хувилбар", y: `Ачааны хос (${(WB - WA) / 60} ц)`, type: "line", series: [{ n: "хос" }], lines: [], xr: null, yr: null }); X.bars(res ? [["Зорчигчгүй", res.n0, "#1e3a8a"], ["Зорчигчтой", res.n1, "#dc2626"]] : [["—", 0]]); return; }
    if (cv === "spd") { const sp = speeds(); X.chartCfg({ x: "Хурд", y: "км/ц", type: "line", series: [{ n: "км/ц" }], lines: [], xr: null, yr: null }); X.bars(sp ? [["Явах", +nf(sp.vh, 1), "#16a34a"], ["Техникийн", +nf(sp.vt, 1), "#2563eb"], ["Хэсгийн", +nf(sp.vu, 1), "#dc2626"]] : [["—", 0]]); return; }
    const lm = lim(); X.chartCfg({ x: "Хэсэг", y: "Графикийн үе T, мин", type: "line", series: [{ n: "T" }], lines: [], xr: null, yr: null });
    X.bars(Array.from({ length: NS - 1 }, (_, k) => [`${k + 1}: ${SN[k].slice(0, 4)}–${SN[k + 1].slice(0, 4)}`, +nf(period(k).T, 1), k === lm.k ? "#ca8a04" : "#15803d"]));
  }

  const I = {
    title: "Хөдөлгөөний график: графикийн үе, хязгаарлах хэсэг, нэвтрүүлэх чадвар, хасах коэффициент",
    goal: "Нэг замт, хагас автомат блокировктой хэсгийн <b>хөдөлгөөний графикийг</b> төлөвлөх: хэсэг бүрийн туулах хугацаа t′, t″ ба өртөөний интервалаар (τ<sub>нп</sub>, τ<sub>скр</sub>) <b>графикийн үе</b> T-г 4 схемээр тооцож <b>хязгаарлах хэсгийг</b> олох; <b>нэвтрүүлэх чадвар</b> N = (1440 − t<sub>тех</sub>)·α<sub>н</sub>/T-г тодорхойлох; галт тэрэгний шугам татаж <b>зэрэгцээ</b> график зохиож, <b>зорчигчийн</b> галт тэрэг нэмж <b>зэрэгцээ бус</b> график, <b>хасах коэффициент ε</b>-ийг олох; хэсгийн, техникийн хурдыг тооцох; графикийн зөрчлийг шалгах.",
    kit: ["Хөдөлгөөний графикийн хуудас (хугацаа × зай, 10 минутын тор)", "Хэсгийн профиль, хэсэг туулах хугацааны хүснэгт (тяговые расчёты)", "Өртөөний интервалын норм τ_нп, τ_скр", "Техникийн цонх (засвар), найдвартын коэффициент α_н", "Графикийн програм хангамж"],
    theory: "<p><b>Графикийн үе</b> (нэг замт, хосолсон зэрэгцээ график): T = t′ + t″ + τ<sub>a</sub> + τ<sub>b</sub> + Σt<sub>рз</sub>. Хэсгийн хоёр төгсгөлийн зөрлөг бүр дээр зөрөлтийн схем: «скр» — хэсэг рүү орох галт тэрэг хүлээнэ (τ<sub>скр</sub> + t<sub>р</sub> = хурдлах), «нп» — хэсгээс ирэх галт тэрэг хүлээнэ (τ<sub>нп</sub> + t<sub>з</sub> = удаашрах). 4 схемээс хамгийн бага T-г сонгоно. t<sub>р</sub> = 2, t<sub>з</sub> = 1 мин (сургалтын).</p>" +
      "<p><b>Хязгаарлах хэсэг</b> — T хамгийн их хэсэг; нэвтрүүлэх чадвар N = (1440 − t<sub>тех</sub>)·α<sub>н</sub>/T<sub>max</sub> (хос/хоног), α<sub>н</sub> — техникийн хэрэгслийн найдвартын коэффициент (≈ 0.88–0.95, сургалтын).</p>" +
      "<p><b>Зэрэгцээ бус график:</b> зорчигчийн галт тэрэг хурдан тул графикаас ачааны замыг «хасна»: N<sub>ач</sub> = N<sub>зэрэгцээ</sub> − ε<sub>зорч</sub>·N<sub>зорч</sub>, ε = (ачааны хос зорчигчгүй − зорчигчтой)/зорчигчийн хос. <b>Хурд:</b> явах v<sub>ях</sub> = ΣnL/Σnt<sub>цэвэр</sub>; техникийн v<sub>т</sub> = ΣnL/Σn(t<sub>цэвэр</sub> + t<sub>рз</sub>); хэсгийн v<sub>х</sub> = ΣnL/Σn(t<sub>т</sub> + зогсолт); β = v<sub>х</sub>/v<sub>т</sub>.</p>" +
      "<p><b>Тэгш бус чиглэл</b> (ачаатай, өгсүүр) удаан: v′ = v<sub>ач</sub>(1 − 0.18g), тэгш v″ = v<sub>ач</sub>(1 + 0.08g), g — хэсгийн уртааш профилийн нөлөө (seed-ээр). Графикийг барихдаа зорчигчийг эрэмбээр түрүүлж, ачааныг хамгийн эрт боломжит цагаар (ПАБ: хэсэгт нэг галт тэрэг, τ<sub>скр</sub>, τ<sub>нп</sub>) байрлуулна. Энэ нь <b>төлөвлөлт</b> — бодит хугацааны диспетчер биш.</p>",
    safety: "Хөдөлгөөний графикийг ПТЭ ба галт тэрэгний хөдөлгөөний зааврын шаардлагаар зохиож, нэг хэсэгт эсрэг чиглэлийн хоёр галт тэрэг, ПАБ-д нэг чиглэлийн хоёр галт тэрэг байх, өртөөний интервал зөрчих замыг батлахгүй; техникийн цонхыг замын засварын аюулгүй ажиллагааны хугацаагаар төлөвлөнө; зорчигчийн галт тэрэгний зогсолтыг тавцантай замд төлөвлөнө; бригадын ажлын цагийн хэм хэмжээг хангана.",
    steps: ["Графикт галт тэрэгний шугам татна (самбарыг дарж эсвэл товчоор)", "Хэсэг бүрийн графикийн үеийг 4 схемээр тооцож хязгаарлах хэсгийг олно", "Зэрэгцээ ачааны графикийг бүтээнэ", "Зорчигчийн хос галт тэрэг нэмж зэрэгцээ бус график зохионо", "Зөрчлийг шалгаж нэвтрүүлэх чадварыг тайлагнана", "Хасах коэффициент ε-ийг тооцно"],
    params: [
      { k: "ty", n: "Нэмэх галт тэрэгний төрөл", opts: [["F", "Ачааны"], ["P", "Зорчигчийн"]], v: "F" },
      { k: "auto", n: "Зөрлөг, хүлээлтийг автоматаар оруулах", bool: true, v: true },
      { k: "vF", n: "Ачааны галт тэрэгний хурд", u: "км/ц", min: 40, max: 70, step: 1, v: 52 },
      { k: "vP", n: "Зорчигчийн галт тэрэгний хурд", u: "км/ц", min: 70, max: 110, step: 5, v: 85 },
      { k: "tnp", n: "τ_нп (зэрэг бус ирэх)", u: "мин", min: 2, max: 6, step: 0.5, v: 3.5 },
      { k: "tsk", n: "τ_скр (зөрөлт)", u: "мин", min: 1, max: 3, step: 0.5, v: 1.5 },
      { k: "tpab", n: "Нэг чиглэлийн интервал (ПАБ)", u: "мин", min: 1, max: 4, step: 0.5, v: 2 },
      { k: "ttech", n: "Техникийн цонх t_тех", u: "мин", min: 0, max: 180, step: 10, v: 90 },
      { k: "alpha", n: "Найдвартын коэффициент α_н", min: 0.85, max: 1, step: 0.01, v: 0.91 },
      { k: "cur", n: "Курсорын хурд (3D синхрон)", u: "мин/с", min: 0, max: 20, step: 1, v: 6 },
      { k: "cv", n: "График", opts: [["T", "Хэсэг бүрийн графикийн үе"], ["N", "N ↔ техникийн цонх"], ["spd", "Хэсгийн, техникийн хурд"], ["eps", "Хасах коэффициент"]], v: "T" },
    ],
    actions: [{ k: "par", n: "Зэрэгцээ ачааны график бүтээх", pri: true, icon: "zap" }, { k: "pas", n: "Зорчигчийн хос нэмэх", icon: "plus" }, { k: "rep", n: "Зөрчил шалгах, чадвар тооцох", icon: "check" }, { k: "eps", n: "Хасах коэффициент ε", icon: "search" }, { k: "left", n: "Сонгосныг ← 1 мин", icon: "back" }, { k: "right", n: "Сонгосныг → 1 мин", icon: "play" }, { k: "del", n: "Сонгосныг устгах", icon: "x" }, { k: "clr", n: "Графикийг цэвэрлэх", icon: "reset" }],
    chart: { x: "Хэсэг", y: "T, мин", type: "line", series: [{ n: "T" }] },
    cols: ["Хэсэг / үзүүлэлт", "L, км", "t′, мин", "t″, мин", "Схем (a / b)", "T_үе, мин", "Тэмдэглэл"],
    view: { pos: [0, 6.6, 11.8], target: [0, 1.9, -0.6] },
    reset() { seed = newSeed(); scen(); idc = 0; sel = -1; res = null; tc = 0; TRN = [{ id: ++idc, dir: 1, ty: "F", t0: 10 }, { id: ++idc, dir: -1, ty: "F", t0: 12 }]; buildTrack(); build(); setChart(); X.result(null); X.note("Жишээ: нэг хос ачааны галт тэрэг. Самбарыг дарж шугам нэмэх эсвэл «Зэрэгцээ ачааны график бүтээх»"); },
    onParam(k) {
      if (k === "cur" || k === "ty") return;
      if (k === "cv") { setChart(); return; }
      if (TRN.some((t) => t.fx)) fill(); else build(); setChart();
    },
    onAction(k) {
      const tr = TRN.find((x) => x.id === sel);
      if (k === "par") { TRN = TRN.filter((t) => t.ty === "P"); build(); const n = fill(); X.step(2); X.note(`Зэрэгцээ график: ${n} ачааны зам нэмэгдэв · ${pairs("F")} хос (онол ${nf(W0 / lim().T, 1)} хос)`); }
      else if (k === "pas") { const t = (TRN.filter((x) => x.ty === "P").length / 2 * 80 + 45) % (W0 - 100); TRN.push({ id: ++idc, dir: 1, ty: "P", t0: Math.round(t) }, { id: ++idc, dir: -1, ty: "P", t0: Math.round(t + 15) }); build(); X.step(3); X.note(`Зорчигчийн хос ${hm(240 + t)}-д нэмэгдэв (ачааны зам нь зөрчил болох эсвэл хойшилно — «Зэрэгцээ график бүтээх»-ээр дахин нөхнө)`); }
      else if (k === "rep") report();
      else if (k === "eps") epsCalc();
      else if ((k === "left" || k === "right") && tr) { const d = k === "left" ? -1 : 1; if (tr.fx) { for (let g = 0; g < NS; g++) { tr.A[g] += d; tr.D[g] += d; } tr.t0 += d; } else tr.t0 = clamp(tr.t0 + d, 0, W0); build(); }
      else if (k === "del" && tr) { TRN = TRN.filter((x) => x !== tr); sel = -1; build(); }
      else if (k === "clr") { TRN = []; sel = -1; build(); }
      else if (!tr && (k === "left" || k === "right" || k === "del")) X.note("Эхлээд графикаас шугам сонгоно уу (шугамыг дарна)", true);
      setChart(); X.sync();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (+P.cur > 0) { tc += dt * +P.cur; if (tc > W0) tc = 0; dirty = true; }
      draw3D(); if (dirty && g4(dt)) drawBoard();
    },
    read() {
      const lm = lim(), tr = TRN.find((x) => x.id === sel), sp = speeds();
      return [["Хязгаарлах хэсэг", `${SN[lm.k]}–${SN[lm.k + 1]}`], ["Графикийн үе T", nf(lm.T, 1), "мин"], ["Нэвтрүүлэх чадвар N", nf(Nday(lm.T), 1), "хос/хоног"], ["Графикт (ачаа / зорчигч)", `${pairs("F")} / ${pairs("P")} хос`], ["Зөрчил", conf.length],
        ["Хэсгийн хурд", sp ? nf(sp.vu, 1) : "—", "км/ц"], ["Сонгосон", tr ? `${tr.ty === "P" ? "зорчигч" : "ачаа"} ${tr.dir > 0 ? "→" : "←"} ${hm(240 + tr.t0)}` : "—"], ["Курсор", hm(240 + tc)]];
    },
    // бүх галт тэрэг TRN-ийн дарааллаар; тогтмол (fx) замыг ←/→ шилжүүлсэн, дахин оруулсан (re) байдлаар нь A, D-тэй нь хадгална
    snap: () => ({ seed, tr: TRN.slice(0, TR_MAX).map((t) => (t.fx && t.A ? [t.dir, t.ty, t.t0, Array.from(t.A), Array.from(t.D), t.re ? 1 : 0] : [t.dir, t.ty, t.t0])), par: TRN.some((t) => t.fx) ? 1 : 0 }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; scen(); buildTrack(); idc = 0; sel = -1;
      const arr = (a) => (Array.isArray(a) && a.length === NS && a.every((v) => Number.isFinite(+v)) ? Float64Array.from(a, (v) => clamp(+v, -2 * W0, 3 * W0)) : null);
      TRN = (Array.isArray(s.tr) ? s.tr.slice(0, TR_MAX) : []).filter((a) => Array.isArray(a)).map((a) => {
        const tr = { id: ++idc, dir: +a[0] < 0 ? -1 : 1, ty: a[1] === "P" ? "P" : "F", t0: clamp(+a[2] || 0, -W0, 2 * W0) }, A = arr(a[3]), D = arr(a[4]);
        if (A && D && tr.ty === "F") { tr.fx = true; tr.A = A; tr.D = D; if (a[5]) tr.re = true; } else tr.t0 = clamp(tr.t0, 0, W0);
        return tr;
      });
      // хуучин snap (fx-гүй, par = 1) — зэрэгцээ графикийг дахин үүсгэнэ; шинэд нь тогтмол замыг шууд хэрэглэж lattice-ийг тайланд тооцно
      if (TRN.some((t) => t.fx)) { lat = lattice(); build(); } else if (s.par === 1) fill(); else build();
      setChart();
    },
    dispose() { ptr.off(); },
  };
  return I;
};

/* ======================= net — уурхай → хилийн боомт шинэ шугамын трасс ба царигийн шилжилт ======================= */
M.net = (X) => {
  const P = X.p, SCX = 15, X0 = -7.0, X1 = 7.0, Z0 = -2.4, Z1 = 3.2, GXN = 96, GZN = 36, HB = 900, VE = 0.0013, MAXPI = 8, NSMP = 900, MAXV = 8;
  // зүтгүүр (сургалтын утга): F_кр — тооцооны таталтын хүч, кН; P — жин, т; v_р — тооцооны хурд, км/ц; l — урт, м; c — үнэ, $ сая; e — $/галт тэрэг·км
  const LOCO = { "2te": { n: "2ТЭ116", F: 506, P: 276, vp: 24.2, l: 36, c: 4.5, e: 26 }, "3te": { n: "3ТЭ116У", F: 760, P: 414, vp: 24.2, l: 54, c: 6.8, e: 34 }, "22te": { n: "2×2ТЭ116 (давхар тяга)", F: 1012, P: 552, vp: 24.2, l: 72, c: 9, e: 50 } };
  // шилжүүлэн ачилт (сургалтын): cap — сая т/жил нэг нэгжид; capex — $ сая/нэгж; opex — $/т
  const TECH = { grab: { s: "Грейфер", n: "Грейфер кран, задгай талбай", cap: 5, capex: 18, opex: 3.5 }, dump: { s: "Хөмрөгч", n: "Вагон хөмрөгч + конвейер", cap: 12, capex: 70, opex: 1.3 },
    bogie: { s: "Тэргэнцэр", n: "Тэргэнцэр солих цех", cap: 4, capex: 15, opex: 4.5 }, dual: { s: "Холимог", n: "Холимог цариг 1520/1435 (бүх шугамд)", cap: 0, capex: 0, opex: 0.4 } };
  const QB = 94, QN = 70, QT = 24, LCAR = 14.7; // 4 тэнхлэгт вагон: брутто, цэвэр ачаа, сав жин, т; урт, м
  let seed = 1, HG = new Float32Array((GXN + 1) * (GZN + 1)), S0 = [0, 0], E0 = [0, 0], PI = [], vars = [], R = null, dirty = true, trS = 0;
  const SX = new Float32Array(NSMP), SZ = new Float32Array(NSMP), SS = new Float32Array(NSMP), SG = new Float32Array(NSMP), SD = new Float32Array(NSMP), SR = new Float32Array(NSMP), SI = new Float32Array(NSMP);
  let NS = 0;
  /* ---- газрын гадарга (м): уурхайн тал өндөр, хил рүү намсана; голоор нуруу, түүний даваа; толгод ---- */
  function terrain() {
    const r = rng(seed), hills = []; for (let i = 0; i < 9; i++) hills.push([lerp(X0, X1, r()), lerp(Z0, Z1, r()), 40 + r() * 160, 0.5 + r() * 1.1]);
    const rx = -1.5 + r() * 3, rw = 0.9 + r() * 0.6, rh = 260 + r() * 220, pz = lerp(Z0 + 1, Z1 - 1, r()), pw = 0.7 + r() * 0.5, sk = (r() - 0.5) * 0.5, ph = [r() * 6, r() * 6, r() * 6];
    for (let j = 0; j <= GZN; j++) for (let i = 0; i <= GXN; i++) {
      const x = lerp(X0, X1, i / GXN), z = lerp(Z0, Z1, j / GZN); let h = 1420 - (x - X0) / (X1 - X0) * 320;
      const xr = rx + sk * (z - 0.4), dr = (x - xr) / rw; h += rh * Math.exp(-dr * dr) * (1 - 0.72 * Math.exp(-(((z - pz) / pw) ** 2)));
      for (const [hx, hz, hh, hs] of hills) h += hh * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (hs * hs));
      h += 18 * Math.sin(x * 1.7 + ph[0]) * Math.cos(z * 2.1 + ph[1]) + 10 * Math.sin(x * 3.9 + z * 2.7 + ph[2]);
      HG[j * (GXN + 1) + i] = h;
    }
    S0 = [-6.4, lerp(Z0 + 0.8, Z1 - 0.8, r())]; E0 = [6.4, lerp(Z0 + 0.8, Z1 - 0.8, r())];
  }
  const hAt = (x, z) => { const fx = clamp((x - X0) / (X1 - X0) * GXN, 0, GXN - 1e-6), fz = clamp((z - Z0) / (Z1 - Z0) * GZN, 0, GZN - 1e-6), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, W = GXN + 1;
    return lerp(lerp(HG[j * W + i], HG[j * W + i + 1], u), lerp(HG[(j + 1) * W + i], HG[(j + 1) * W + i + 1], u), v); };
  const yOf = (h) => (h - HB) * VE;
  // давхардсан (буланд хавчигдсан) ЭЦ — урт ≈ 0 хэсэг la = 0 → NaN үүсгэнэ: өмнөх цэгээс PMIN-ээс ойрыг хасна (төгсгөлийн цэг үлдэнэ)
  const PMIN = 0.02; let dsS = 0.5; // dsS — тэнхлэгийн дээжийн алхам, км
  function dedupPts(pts) {
    const o = [pts[0]]; for (let k = 1; k < pts.length; k++) { const p = pts[k], q = o[o.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= PMIN) o.push(p); else if (k === pts.length - 1) o[o.length - 1] = p; }
    if (o.length < 2) o.push(pts[pts.length - 1]); return o;
  }
  /* ---- тэнхлэг: шулуун + тойргийн муруй (R), ≥ 0.5 км тутам дээж ---- */
  function axis() {
    const pts = dedupPts([S0, ...PI, E0]), Rm = +P.R, n = pts.length; NS = 0; let s = 0, bad = 0, rmin = Infinity;
    // дээжийн алхам ≥ 0.5 км; урт трасст (зигзаг) NSMP дээжид бүтэн багтахаар томруулна (полилинийн урт ≥ тэнхлэгийн урт)
    let Lp = 0; for (let k = 1; k < n; k++) Lp += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) * SCX;
    const ds = Math.max(0.5, Lp / (NSMP - 1 - 2 * n)); dsS = ds;
    const push = (x, z, rad) => { if (NS >= NSMP) return; SX[NS] = x; SZ[NS] = z; SS[NS] = s; SR[NS] = rad; NS++; };
    const T_ = new Float64Array(n); // тангенсын урт, дм
    for (let k = 1; k < n - 1; k++) {
      const ax = pts[k][0] - pts[k - 1][0], az = pts[k][1] - pts[k - 1][1], bx = pts[k + 1][0] - pts[k][0], bz = pts[k + 1][1] - pts[k][1];
      const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), D = Math.acos(clamp((ax * bx + az * bz) / Math.max(1e-9, la * lb), -1, 1));
      let t = Rm / 1000 / SCX * Math.tan(D / 2); const tm = 0.48 * Math.min(la, lb); if (t > tm) { t = tm; bad++; } T_[k] = t;
    }
    let px = pts[0][0], pz = pts[0][1]; push(px, pz, 0);
    for (let k = 1; k < n; k++) {
      const ax = pts[k][0] - pts[k - 1][0], az = pts[k][1] - pts[k - 1][1], la = Math.hypot(ax, az), ux = ax / la, uz = az / la;
      const ex = pts[k][0] - ux * T_[k], ez = pts[k][1] - uz * T_[k], Ls = Math.hypot(ex - px, ez - pz), m = Math.max(1, Math.ceil(Ls * SCX / ds));
      for (let i = 1; i <= m; i++) { s += Ls * SCX / m; push(lerp(px, ex, i / m), lerp(pz, ez, i / m), 0); }
      px = ex; pz = ez;
      if (k < n - 1 && T_[k] > 1e-6) { // муруй: тангенсын хоёр цэгийн хооронд тойргийн нум
        const bx = pts[k + 1][0] - pts[k][0], bz = pts[k + 1][1] - pts[k][1], lb = Math.hypot(bx, bz), vx = bx / lb, vz = bz / lb;
        const D = Math.acos(clamp(ux * vx + uz * vz, -1, 1)), Rd = T_[k] / Math.tan(D / 2), sg = ux * vz - uz * vx > 0 ? 1 : -1, cx = px - uz * Rd * sg, cz = pz + ux * Rd * sg;
        const a0 = Math.atan2(pz - cz, px - cx), Lc = Rd * D, m2 = Math.max(1, Math.ceil(Lc * SCX / ds)), Rr = Rd * SCX * 1000; rmin = Math.min(rmin, Rr);
        for (let i = 1; i <= m2; i++) { s += Lc * SCX / m2; const a = a0 + sg * D * i / m2; push(cx + Rd * Math.cos(a), cz + Rd * Math.sin(a), Rr); }
        px = cx + Rd * Math.cos(a0 + sg * D); pz = cz + Rd * Math.sin(a0 + sg * D);
      }
    }
    for (let k = 0; k < NS; k++) SG[k] = hAt(SX[k], SZ[k]);
    return { L: s, bad, rmin };
  }
  /* ---- уртааш профиль: налуугийн хязгаартай (i − 700/R, зөрлөг дээр ≤ 1.5‰) дээд/доод бүрхүүлийн дундаж, төгсгөлийг газарт бэхэлнэ ---- */
  const UP = new Float32Array(NSMP), LO = new Float32Array(NSMP), SID = [];
  function profile() {
    const ir = +P.ir, sp = +P.sid, lsd = (+P.lp + 400) / 1000; SID.length = 0;
    const L = SS[NS - 1], ns = Math.max(0, Math.floor(L / sp - 0.3)); for (let q = 1; q <= ns && SID.length < 40; q++) SID.push(L * q / (ns + 1));
    for (let k = 0; k < NS; k++) { let i = SR[k] > 0 ? Math.max(1, ir - 700 / SR[k]) : ir; for (const c of SID) if (Math.abs(SS[k] - c) < Math.max(lsd / 2 + 0.3, dsS * 0.51)) i = 1.5; SI[k] = i; }
    const lim = (k) => Math.min(SI[k], SI[k - 1]) * (SS[k] - SS[k - 1]); // м (‰ × км)
    UP[0] = SG[0]; for (let k = 1; k < NS; k++) UP[k] = Math.min(SG[k], UP[k - 1] + lim(k)); for (let k = NS - 2; k >= 0; k--) UP[k] = Math.min(UP[k], UP[k + 1] + lim(k + 1));
    LO[0] = SG[0]; for (let k = 1; k < NS; k++) LO[k] = Math.max(SG[k], LO[k - 1] - lim(k)); for (let k = NS - 2; k >= 0; k--) LO[k] = Math.max(LO[k], LO[k + 1] - lim(k + 1));
    for (let k = 0; k < NS; k++) SD[k] = (UP[k] + LO[k]) / 2;
    SD[0] = SG[0]; for (let k = 1; k < NS; k++) SD[k] = clamp(SD[k], SD[k - 1] - lim(k), SD[k - 1] + lim(k));
    let feas = true; SD[NS - 1] = SG[NS - 1]; for (let k = NS - 2; k >= 0; k--) { const a = SD[k + 1] - lim(k + 1), b = SD[k + 1] + lim(k + 1); if (k === 0 && (SD[0] < a - 0.5 || SD[0] > b + 0.5)) feas = false; SD[k] = clamp(SD[k], a, b); }
    return feas;
  }
  /* ---- тооцоо: шороо, гүүр/хонгил, жин Q, хурд, нэвтрүүлэх ба тээвэрлэх чадвар, CAPEX/OPEX/NPV ---- */
  const resist = (v, i, q0) => [1.9 + 0.01 * v + 0.0003 * v * v + i, 0.7 + (3 + 0.1 * v + 0.0025 * v * v) / q0 + i];
  // тэнцвэрийн хурд: F_кр·v_р/v = g(P·w′ + Q·w″), кН (тогтмол чадлын муруй), v ∈ [v_р, v_max]
  function vEq(lo, Q, q0, i, vmax) { let v = vmax; for (let it = 0; it < 6; it++) { const [w1, w2] = resist(v, i, q0), W = GR * (lo.P * w1 + Q * w2) / 1000; if (W <= 0) return vmax; v = clamp(lo.F * lo.vp / W, lo.vp, vmax); } return v; }
  function evalAll() {
    const ax = axis(), feas = profile(), lo = LOCO[P.loco] || LOCO["2te"], te = TECH[P.tech] || TECH.grab;
    let Vc = 0, Vf = 0, Lb = 0, Lt = 0, iu = 0, id = 0, nBr = 0, nTu = 0, inB = false, inT = false;
    const b = 7.6, mS = 1.5; // сүүлийн өргөн, м; налуу 1:m (сургалтын)
    for (let k = 1; k < NS; k++) {
      const ds = (SS[k] - SS[k - 1]) * 1000, h = SD[k] - SG[k], g = (SD[k] - SD[k - 1]) / ds * 1000; iu = Math.max(iu, g); id = Math.max(id, -g);
      if (h > 18) { Lb += ds; if (!inB) nBr++; inB = true; } else { inB = false; if (h < -25) { Lt += ds; if (!inT) nTu++; inT = true; } else { inT = false; const A = b * Math.abs(h) + mS * h * h; if (h > 0) Vf += A * ds; else Vc += A * ds; } }
    }
    const L = ax.L, ir = Math.max(2, iu), q0 = QB / 4;
    const Qt = Math.max(0, (lo.F * 1000 - lo.P * GR * resist(lo.vp, ir, q0)[0]) / (GR * resist(lo.vp, ir, q0)[1])), nLen = Math.floor((+P.lp - lo.l - 10) / LCAR);
    const nc = Math.max(0, Math.min(nLen, Math.floor(Qt / QB))), Q = nc * QB, Qn = nc * QN, lim = Qt / QB > nLen ? "ашигтай урт" : "удирдах өгсүүр";
    // хэсэг бүрийн туулах хугацаа (ачаатай → боомт, хоосон ← уурхай), графикийн үе T = t′ + t″ + τ_нп + τ_скр + t_рз
    const cuts = [0, ...SID, L]; let Tm = 0, kL = 0, tL = 0, tE = 0, k = 1;
    for (let q = 0; q < cuts.length - 1; q++) {
      let t1 = 0, t2 = 0;
      for (; k < NS && SS[k] <= cuts[q + 1] + 1e-6; k++) { const ds = SS[k] - SS[k - 1], g = (SD[k] - SD[k - 1]) / (ds * 1000) * 1000; t1 += ds / vEq(lo, Q, q0, g, 60) * 60; t2 += ds / vEq(lo, nc * QT, QT / 4, -g, 75) * 60; }
      tL += t1; tE += t2; const Tq = t1 + t2 + 3.5 + 1.5 + 3; if (Tq > Tm) { Tm = Tq; kL = q; }
    }
    const N = Tm > 0 ? (1440 - 120) * 0.91 / Tm : 0, Nf = Math.max(0, N - 1.3 * 1), G = Nf * Qn * 365 / 1e6 / 1.15, dem = +P.dem;
    const units = te.cap ? clamp(Math.ceil(Math.min(dem, G) / te.cap), 1, 8) : 0, Ct = te.cap ? units * te.cap : Infinity, V = Math.max(0, Math.min(dem, G, Ct));
    // CAPEX, $ сая (сургалтын нэгж үнэ)
    const cTrack = L * +P.ck, cEarth = (Vc * 1.0 + Vf * 0.8) * +P.ce / 1e6, cBr = Lb * 0.03, cTu = Lt * 0.06, cSid = SID.length * 4, cTer = units * te.capex + (P.tech === "dual" ? L * 0.45 : 0);
    const nd = Qn > 0 ? V * 1e6 / 365 / Qn : 0, th = (tL + tE) / 60 + 14, sets = Math.ceil(nd * th / 24 * 1.12), cRoll = sets * (lo.c + nc * 0.085 * (P.tech === "bogie" ? 1.1 : 1));
    const capex = cTrack + cEarth + cBr + cTu + cSid + cTer + cRoll;
    const opex = (nd * 365 * 2 * L * lo.e + L * 30000 + V * 1e6 * te.opex) / 1e6, rev = V * +P.tar, r = +P.rr / 100;
    let npv = 0, pay = null, cum = 0; const flow = [];
    for (let y = 0; y < 28; y++) { const ramp = y < 3 ? 0 : y === 3 ? 0.6 : y === 4 ? 0.85 : 1, cf = (y < 3 ? -capex * [0.3, 0.4, 0.3][y] : 0) + ramp * (rev - opex), d = cf / (1 + r) ** y; npv += d; cum += d; flow.push(cum); if (pay == null && y >= 3 && cum >= 0) pay = y; }
    return { L, Lst: Math.hypot(E0[0] - S0[0], E0[1] - S0[1]) * SCX, bad: ax.bad, rmin: ax.rmin, feas, iu, id, Vc, Vf, Lb, Lt, nBr, nTu, Qt, nLen, nc, Q, Qn, lim, Tm, kL, N, Nf, G, units, Ct, V, dem,
      cTrack, cEarth, cBr, cTu, cSid, cTer, cRoll, capex, opex, rev, npv, pay, flow, nd, sets, lo, te, tL, tE };
  }

  /* ---- 3D ---- */
  const ptr = ptrTrack(X);
  let ter = null, tube = null, curt = null;
  const terMat = own(X, "#ffffff", { r: 0.95, vc: true }), tubeMat = own(X, "#ffffff", { r: 0.5, vc: true }), curtMat = own(X, "#c8a46a", { r: 0.9, side: true });
  function buildTerrain() {
    if (ter) { X.g.remove(ter); ter.geometry.dispose(); }
    const g = new T.PlaneGeometry(X1 - X0, Z1 - Z0, GXN, GZN); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new T.Color();
    const stops = [[900, "#c9a66b"], [1150, "#b89558"], [1300, "#8f9a55"], [1450, "#6f7a45"], [1650, "#7a5c44"], [1900, "#9c8f86"]].map(([h, x]) => [h, X.col(x)]);
    for (let i = 0; i < pos.count; i++) {
      const h = hAt(pos.getX(i), pos.getZ(i)); pos.setY(i, yOf(h)); let a = 0; while (a < stops.length - 2 && h > stops[a + 1][0]) a++;
      c.copy(stops[a][1]).lerp(stops[a + 1][1], clamp((h - stops[a][0]) / (stops[a + 1][0] - stops[a][0]), 0, 1)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new T.BufferAttribute(col, 3)); g.computeVertexNormals();
    ter = new T.Mesh(g, terMat); ter.receiveShadow = true; X.g.add(ter);
    X.tag(ter, "Газрын гадарга: дарвал трассын эргэлтийн цэг (ЭЦ) нэмнэ", () => { const h = ptr.hit(ter); if (h && h.uv) addPI(X0 + h.uv.x * (X1 - X0), Z0 + (1 - h.uv.y) * (Z1 - Z0)); });
    mineG.position.set(S0[0], yOf(hAt(S0[0], S0[1])), S0[1]); portG.position.set(E0[0], yOf(hAt(E0[0], E0[1])), E0[1]);
    lblM.pos = [S0[0], yOf(hAt(S0[0], S0[1])) + 0.75, S0[1]]; lblP.pos = [E0[0], yOf(hAt(E0[0], E0[1])) + 0.75, E0[1]];
    for (let q = 0; q < 28; q++) { const z = lerp(Z0 + 0.1, Z1 - 0.1, q / 27); put(border, q, X1 - 0.12, yOf(hAt(X1 - 0.12, z)), z); } U(border);
  }
  const cCut = X.col("#dc2626"), cFill = X.col("#2563eb"), cBr = X.col("#06b6d4"), cTu = X.col("#7c3aed"), cGr = X.col("#1f2937"), cDual = X.col("#f59e0b");
  const piers = imesh(X, boxG(0.035, 1, 0.035), own(X, "#94a3b8", { m: 0.3 }), 80), portals = imesh(X, boxG(0.16, 0.12, 0.05), own(X, "#475569"), 24);
  const sids = imesh(X, boxG(0.5, 0.025, 0.06), own(X, "#16a34a"), 40), pis = imesh(X, new T.SphereGeometry(0.09, 14, 10), own(X, "#f97316", { e: "#f97316", ei: 0.5 }), MAXPI);
  X.tag(pis, "Эргэлтийн цэг: дарвал устгана", () => { const h = ptr.hit(pis); if (h && h.instanceId != null && h.instanceId < PI.length) { PI.splice(h.instanceId, 1); X.note(`ЭЦ ${h.instanceId + 1} устгав`); change(); } });
  const piL = Array.from({ length: MAXPI }, (_, i) => X.label(`ЭЦ${i + 1}`, [0, -5, 0]));
  const train = imesh(X, boxG(1, 1, 1), own(X, "#ffffff", { r: 0.6 }), 14, null, "#1f2937");
  function buildLine() {
    for (const o of [tube, curt]) if (o) { X.g.remove(o); o.geometry.dispose(); }
    const pts = [], up = []; const st = Math.max(1, Math.ceil(NS / 260));
    for (let k = 0; k < NS; k += st) { pts.push(new T.Vector3(SX[k], yOf(Math.max(SD[k], SG[k] - 25)) + 0.03, SZ[k])); up.push(k); }
    if (up[up.length - 1] !== NS - 1) { pts.push(new T.Vector3(SX[NS - 1], yOf(SD[NS - 1]) + 0.03, SZ[NS - 1])); up.push(NS - 1); }
    const segs = Math.min(600, pts.length * 2), g = new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, "centripetal"), segs, 0.03, 6, false), col = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i <= segs; i++) { const k = clamp(Math.round(i / segs * (NS - 1)), 0, NS - 1), h = SD[k] - SG[k], c = h > 18 ? cBr : h < -25 ? cTu : h > 1 ? cFill : h < -1 ? cCut : P.tech === "dual" ? cDual : cGr;
      for (let j = 0; j <= 6; j++) { const v = (i * 7 + j) * 3; if (v + 2 < col.length) { col[v] = c.r; col[v + 1] = c.g; col[v + 2] = c.b; } } }
    g.setAttribute("color", new T.BufferAttribute(col, 3)); tube = new T.Mesh(g, tubeMat); X.g.add(tube);
    X.tag(tube, "Трасс: улаан — зүсэлт, цэнхэр — дүүргэлт, цэнхэр-ногоон — гүүр, ягаан — хонгил, хар — газрын түвшинд");
    // дүүргэлтийн хөшиг (далан): дээд — төслийн тэмдэгт, доод — газар
    const vp = new Float32Array(NS * 6), ix = []; for (let k = 0; k < NS; k++) { const yd = yOf(SD[k]) + 0.02, yg = yOf(SG[k]); vp.set([SX[k], Math.max(yd, yg), SZ[k], SX[k], yg, SZ[k]], k * 6); if (k) ix.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k - 1, 2 * k + 1, 2 * k); }
    const cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(vp, 3)); cg.setIndex(ix); cg.computeVertexNormals(); curt = new T.Mesh(cg, curtMat); X.g.add(curt);
    let np = 0, nt = 0; for (let k = 2; k < NS && np < 80; k += 2) { const h = SD[k] - SG[k]; if (h > 18) { put(piers, np++, SX[k], yOf(SG[k]), SZ[k], 1, h * VE, 1); } }
    for (let k = 1; k < NS && nt < 24; k++) { const a = SD[k - 1] - SG[k - 1] < -25, b = SD[k] - SG[k] < -25; if (a !== b) { const ry = Math.atan2(-(SZ[k] - SZ[k - 1]), SX[k] - SX[k - 1]) + Math.PI / 2; put(portals, nt++, SX[k], yOf(SD[k]), SZ[k], 1, 1, 1, ry); } }
    for (let i = np; i < 80; i++) hide(piers, i); for (let i = nt; i < 24; i++) hide(portals, i);
    let ns = 0; for (const c of SID) { let k = 0; while (k < NS - 1 && SS[k] < c) k++; const ry = Math.atan2(-(SZ[Math.min(NS - 1, k + 1)] - SZ[Math.max(0, k - 1)]), SX[Math.min(NS - 1, k + 1)] - SX[Math.max(0, k - 1)]); put(sids, ns++, SX[k] - Math.sin(ry) * 0.07, yOf(SD[k]) + 0.03, SZ[k] - Math.cos(ry) * 0.07, 1, 1, 1, ry); }
    for (let i = ns; i < 40; i++) hide(sids, i);
    for (let i = 0; i < MAXPI; i++) { if (i < PI.length) { const y = yOf(hAt(PI[i][0], PI[i][1])) + 0.1; put(pis, i, PI[i][0], y, PI[i][1]); piL[i].pos = [PI[i][0], y + 0.22, PI[i][1]]; piL[i].show(true); } else { hide(pis, i); piL[i].show(false); } }
    upd(piers, portals, sids, pis);
  }
  // уурхай, боомт, хил
  const mineG = new T.Group(), portG = new T.Group(); X.g.add(mineG, portG);
  mineG.add(X.cyl(0.42, 0.3, 0.06, "#3f3a36", { open: false })); const cone = new T.ConeGeometry(0.16, 0.2, 10); cone.translate(0, 0.1, 0);
  for (const [dx, dz] of [[0.42, -0.3], [0.55, 0.05], [0.36, 0.32]]) { const m = new T.Mesh(cone, own(X, "#111827", { r: 0.9 })); m.position.set(dx, 0, dz); mineG.add(m); }
  { const s = X.box(0.14, 0.42, 0.14, "#64748b", { m: 0.4 }); s.position.set(0.62, 0, -0.05); mineG.add(s); }
  const border = imesh(X, boxG(0.035, 0.16, 0.035), own(X, "#dc2626"), 28); X.tag(border, "Улсын хил (1520 | 1435 мм)");
  const techG = {}; for (const k of Object.keys(TECH)) { techG[k] = new T.Group(); portG.add(techG[k]); }
  { const g = techG.grab; for (const dz of [-0.25, 0.25]) for (const dx of [-0.3, 0.3]) { const l = X.box(0.04, 0.5, 0.04, "#f59e0b"); l.position.set(dx, 0, dz); g.add(l); } const bm = X.box(0.7, 0.05, 0.6, "#f59e0b"); bm.position.set(0, 0.5, 0); g.add(bm); const pile = new T.Mesh(cone, own(X, "#1c1917")); pile.position.set(0, 0, 0.5); pile.scale.set(1.6, 1.3, 1.6); g.add(pile); }
  { const g = techG.dump, b = X.box(0.5, 0.36, 0.4, "#e2e8f0"); g.add(b); const cv = X.box(0.9, 0.04, 0.08, "#475569"); cv.position.set(0.55, 0.28, 0.1); cv.rotation.z = 0.25; g.add(cv); const pile = new T.Mesh(cone, own(X, "#1c1917")); pile.position.set(0.9, 0, 0.1); pile.scale.set(1.6, 1.3, 1.6); g.add(pile); }
  { const g = techG.bogie, b = X.box(0.8, 0.3, 0.32, "#cbd5e1"); g.add(b); const r1 = X.box(0.8, 0.02, 0.03, "#1d4ed8"); r1.position.set(0, 0.31, -0.08); g.add(r1); const r2 = X.box(0.8, 0.02, 0.03, "#ea580c"); r2.position.set(0, 0.31, 0.08); g.add(r2); }
  { const g = techG.dual, s = X.box(0.05, 0.4, 0.05, "#64748b"); g.add(s); const pl = X.box(0.3, 0.16, 0.03, "#f59e0b"); pl.position.set(0, 0.36, 0); g.add(pl); }
  for (const k of Object.keys(techG)) X.tag(techG[k], `Царигийн шилжилт: ${TECH[k].n}`);
  const lblM = X.label("Уурхай (ачилтын станц)", [0, 0, 0]), lblP = X.label("Хилийн боомт · 1520 → 1435 мм", [0, 0, 0]);
  // профайлын самбар
  const board = stand(X, 12.4, 2.35, 0.55, { px: 1600, bg: "#f8fafc" }); X.add(board.g, 0, 0, -3.05);
  X.tag(board.scr.mesh, "Уртааш профиль: газар (шаргал), төслийн тэмдэгт (хар), зүсэлт/дүүргэлт, гүүр, хонгил, зөрлөг");
  function drawBoard() {
    dirty = false; const r = R;
    board.scr.set((c, W, H) => {
      c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); if (!r || NS < 2) return;
      const x0 = 110, x1 = W - 30, y0 = 76, y1 = H - 46, L = SS[NS - 1]; let hmn = Infinity, hmx = -Infinity; for (let k = 0; k < NS; k++) { hmn = Math.min(hmn, SG[k], SD[k]); hmx = Math.max(hmx, SG[k], SD[k]); }
      hmn = Math.floor(hmn / 50) * 50 - 20; hmx = Math.ceil(hmx / 50) * 50 + 20; const tx = (s) => x0 + s / L * (x1 - x0), ty = (h) => y1 - (h - hmn) / (hmx - hmn) * (y1 - y0);
      txt(c, `УРТААШ ПРОФИЛЬ · L = ${nf(r.L, 1)} км (шулуунаас ×${nf(r.L / r.Lst, 2)}) · i_max ↑${nf(r.iu, 1)}‰ / ↓${nf(r.id, 1)}‰ · R_min ${Number.isFinite(r.rmin) ? grp(r.rmin) + " м" : "—"} · зөрлөг ${SID.length}`, 20, 30, { f: F(26, 800), c: "#0f172a" });
      txt(c, `Q = ${grp(r.Q)} т (${r.nc} вагон, хязгаар: ${r.lim}) · G = ${nf(r.G, 1)} сая т/жил · NPV = ${nf(r.npv, 0)} $ сая${r.feas ? "" : " · ПРОФИЛЬ БОЛОМЖГҮЙ"}${r.bad ? ` · ${r.bad} муруй багтахгүй` : ""}`, 20, 58, { f: F(22, 700), c: r.feas && !r.bad ? "#334155" : "#b91c1c" });
      for (let h = hmn; h <= hmx; h += 50) { line(c, x0, ty(h), x1, ty(h), "#e2e8f0", 1); if (h % 100 === 0) txt(c, `${h} м`, x0 - 8, ty(h), { f: F(16, 700), c: "#64748b", a: "right" }); }
      for (let s = 0; s <= L; s += 20) { line(c, tx(s), y1, tx(s), y1 + 6, "#64748b", 2); txt(c, `${s}`, tx(s), y1 + 20, { f: F(16, 700), c: "#64748b", a: "center" }); }
      c.fillStyle = "#e7d3a8"; c.beginPath(); c.moveTo(tx(0), y1); for (let k = 0; k < NS; k++) c.lineTo(tx(SS[k]), ty(SG[k])); c.lineTo(tx(L), y1); c.closePath(); c.fill();
      for (let k = 1; k < NS; k++) { const h = SD[k] - SG[k]; if (Math.abs(h) < 1) continue; c.fillStyle = h > 18 ? "rgba(6,182,212,0.35)" : h < -25 ? "rgba(124,58,237,0.35)" : h > 0 ? "rgba(37,99,235,0.35)" : "rgba(220,38,38,0.35)";
        c.fillRect(tx(SS[k - 1]), Math.min(ty(SD[k]), ty(SG[k])), tx(SS[k]) - tx(SS[k - 1]) + 0.6, Math.abs(ty(SD[k]) - ty(SG[k]))); }
      c.strokeStyle = "#0f172a"; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < NS; k++) (k ? c.lineTo : c.moveTo).call(c, tx(SS[k]), ty(SD[k])); c.stroke();
      for (const s of SID) { line(c, tx(s), y0, tx(s), y1, "#16a34a", 2, [6, 5]); }
      txt(c, "км", x1, y1 + 38, { f: F(16, 700), c: "#64748b", a: "right" });
    });
  }
  /* ---- трассын засвар ---- */
  function addPI(x, z) {
    if (PI.length >= MAXPI) { X.note(`Эргэлтийн цэг ${MAXPI}-аас ихгүй`, true); return; }
    x = clamp(x, S0[0] + 0.3, E0[0] - 0.3); z = clamp(z, Z0 + 0.15, Z1 - 0.15); const pts = [S0, ...PI, E0]; let bi = 0, bd = Infinity;
    if (pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < PMIN)) { X.note("Энэ байрлалд эргэлтийн цэг аль хэдийн бий", true); return; }
    for (let k = 0; k < pts.length - 1; k++) { const d = Math.hypot(x - pts[k][0], z - pts[k][1]) + Math.hypot(pts[k + 1][0] - x, pts[k + 1][1] - z) - Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); if (d < bd) { bd = d; bi = k; } }
    PI.splice(bi, 0, [+x.toFixed(3), +z.toFixed(3)]); X.step(0); X.note(`ЭЦ нэмэв (${PI.length}/${MAXPI})`); change();
  }
  // хамгийн бага өртөгтэй коридор: 12 багана × 15 мөрийн тор, төлөв (багана, мөр, өмнөх мөр) — урт + налуугийн илүүдэл + газрын тэгш бус байдал + эргэлт
  function autoRoute() {
    const NC = 12, NZ = 15, ir = +P.ir, zs = (j) => lerp(Z0 + 0.25, Z1 - 0.25, j / (NZ - 1)), xs = (c) => lerp(S0[0], E0[0], c / NC);
    const node = (c, j) => (c === 0 ? S0 : c === NC ? E0 : [xs(c), zs(j)]);
    const ecost = (a, b) => { const Lk = Math.hypot(b[0] - a[0], b[1] - a[1]) * SCX; let rough = 0; const h0 = hAt(a[0], a[1]), h1 = hAt(b[0], b[1]);
      for (let q = 1; q < 8; q++) { const f = q / 8, hg = hAt(lerp(a[0], b[0], f), lerp(a[1], b[1], f)), hl = lerp(h0, h1, f); rough += Math.abs(hg - hl); }
      const hb = rough / 7, ex = Math.max(0, Math.abs(h1 - h0) - ir * Lk * 0.8); return Lk * +P.ck + (7.6 * hb + 1.5 * hb * hb) * +P.ce / 1000 * Lk * 0.6 + ex * 0.9; };
    const INF = 1e18, D = new Float64Array((NC + 1) * NZ * NZ).fill(INF), B = new Int16Array((NC + 1) * NZ * NZ).fill(-1), id = (c, j, p) => (c * NZ + j) * NZ + p;
    for (let j = 0; j < NZ; j++) D[id(1, j, 0)] = ecost(S0, node(1, j));
    for (let c = 1; c < NC; c++) for (let j = 0; j < NZ; j++) for (let p = 0; p < NZ; p++) {
      const v = D[id(c, j, p)]; if (v >= INF) continue; const a = c === 1 ? S0 : node(c - 1, p), b = node(c, j);
      for (let k = 0; k < NZ; k++) { if (c + 1 === NC && k > 0) break; const n2 = node(c + 1, k), a1 = Math.atan2(b[1] - a[1], b[0] - a[0]), a2 = Math.atan2(n2[1] - b[1], n2[0] - b[0]), turn = Math.abs(a2 - a1);
        const w = v + ecost(b, n2) + turn * 6; if (w < D[id(c + 1, k, j)]) { D[id(c + 1, k, j)] = w; B[id(c + 1, k, j)] = p; } }
    }
    let bj = 0, bv = INF; for (let j = 0; j < NZ; j++) if (D[id(NC, 0, j)] < bv) { bv = D[id(NC, 0, j)]; bj = j; }
    const path = []; let c = NC, j = 0, p = bj; while (c > 1 && path.length < NC) { path.unshift(node(c - 1, p)); const pp = B[id(c, j, p)]; j = p; p = pp; c--; if (p < 0) break; }
    // эргэлт бага цэгийг хасаж ЭЦ ≤ 8 үлдээнэ
    const pts = [S0, ...path, E0]; for (let guard = 0; guard < 40; guard++) { let mi = -1, md = Infinity;
      for (let k = 1; k < pts.length - 1; k++) { const a1 = Math.atan2(pts[k][1] - pts[k - 1][1], pts[k][0] - pts[k - 1][0]), a2 = Math.atan2(pts[k + 1][1] - pts[k][1], pts[k + 1][0] - pts[k][0]), d = Math.abs(a2 - a1); if (d < md) { md = d; mi = k; } }
      if (mi < 0 || (md > 0.07 && pts.length - 2 <= MAXPI)) break; pts.splice(mi, 1); }
    PI = pts.slice(1, -1).map((q) => [+q[0].toFixed(3), +q[1].toFixed(3)]);
  }
  function change() { R = evalAll(); buildLine(); dirty = true; setChart(); X.sync(); }
  function report() {
    const r = R; X.step(5);
    X.result(`<b>Трасс:</b> L = ${nf(r.L, 1)} км (сунгалтын коэффициент ${nf(r.L / r.Lst, 2)}), ${PI.length} эргэлтийн цэг, R<sub>min</sub> = ${Number.isFinite(r.rmin) ? grp(r.rmin) + " м" : "муруйгүй"}${r.bad ? ` <b style="color:#b91c1c">(${r.bad} муруй тангенс багтахгүй — R багасгасан)</b>` : ""}. Профиль: ачаатай чиглэлд i<sub>max</sub> = ${nf(r.iu, 1)}‰${r.feas ? "" : ` <b style="color:#b91c1c">— өгсүүрийн хязгаараар төгсгөлүүдийг холбох боломжгүй</b>`}; зүсэлт ${grp(r.Vc / 1e3)} мянга м³, дүүргэлт ${grp(r.Vf / 1e3)} мянга м³, гүүр ${nf(r.Lb / 1000, 2)} км (${r.nBr}), хонгил ${nf(r.Lt / 1000, 2)} км (${r.nTu}).<br>` +
      `<b>Галт тэрэг:</b> ${r.lo.n}, Q = (F<sub>кр</sub> − P·g(w′₀ + i))/(g(w″₀ + i)) = ${grp(r.Qt)} т; ашигтай урт ${+P.lp} м → ${r.nLen} вагон; <b>Q = ${grp(r.Q)} т</b> (${r.nc} вагон, цэвэр ${grp(r.Qn)} т, хязгаар — ${r.lim}).<br>` +
      `<b>Чадвар:</b> хязгаарлах хэсэг №${r.kL + 1}, T = t′ + t″ + τ<sub>нп</sub> + τ<sub>скр</sub> + t<sub>рз</sub> = ${nf(r.Tm, 1)} мин → N = ${nf(r.N, 1)} хос/хоног, ачааны ${nf(r.Nf, 1)} → тээвэрлэх чадвар <b>G = ${nf(r.G, 1)} сая т/жил</b>; эрэлт ${r.dem}, терминал ${r.te.cap ? `${r.units} × ${r.te.cap} = ${r.Ct}` : "шаардлагагүй"} → <b>V = ${nf(r.V, 1)} сая т/жил</b>${r.V < r.dem - 0.05 ? ` <b style="color:#b91c1c">(эрэлтийг хангахгүй — ${r.G < r.dem ? "зөрлөгийн зай/Q" : "терминал"})</b>` : ""}.<br>` +
      `<b>Эдийн засаг (сургалтын үнэ):</b> CAPEX ${nf(r.capex, 0)} $ сая (зам ${nf(r.cTrack, 0)}, шороо ${nf(r.cEarth, 0)}, гүүр ${nf(r.cBr, 0)}, хонгил ${nf(r.cTu, 0)}, зөрлөг ${nf(r.cSid, 0)}, терминал ${nf(r.cTer, 0)}, хөдлөх бүрэлдэхүүн ${nf(r.cRoll, 0)} — ${r.sets} бүрэлдэхүүн), OPEX ${nf(r.opex, 0)} $ сая/жил, орлого ${nf(r.rev, 0)} $ сая/жил → <b>NPV(${+P.rr}%) = ${nf(r.npv, 0)} $ сая</b>${r.pay != null ? `, өгөөж ${r.pay}-р жилд` : ", 28 жилд нөхөгдөхгүй"}.`);
    X.clearRows(); for (const v of vars) X.row(v.row); setChart();
  }
  function saveVar() {
    const r = R; if (vars.length >= MAXV) vars.shift(); const nm = `В${(vars.length ? vars[vars.length - 1].i : 0) + 1}`;
    vars.push({ i: +nm.slice(1), nm, npv: r.npv, row: [nm, +r.L.toFixed(1), +r.iu.toFixed(1), Number.isFinite(r.rmin) ? Math.round(r.rmin) : "—", Math.round(r.Q), +r.G.toFixed(1), +r.V.toFixed(1), r.te.s, Math.round(r.capex), Math.round(r.npv)] });
    X.step(4); X.clearRows(); for (const v of vars) X.row(v.row); X.note(`${nm} хадгалав: NPV ${nf(r.npv, 0)} $ сая`); X.setParam("cv", "var"); setChart();
  }
  function setChart() {
    const cv = P.cv; X.bars(null); if (!R) return;
    if (cv === "q") { const lo = R.lo; X.chartCfg({ x: "Удирдах өгсүүр i_р, ‰", y: "Галт тэрэгний жин Q, т", type: "line", series: [{ n: `${lo.n} (таталт)`, c: "#dc2626" }, { n: "Ашигтай уртын хязгаар", c: "#16a34a" }], lines: [{ x: R.iu, n: "трасс", c: "#0f172a" }], xr: [2, 16], yr: null });
      const a = [], b = []; for (let i = 2; i <= 16; i += 0.5) { a.push([i, Math.round((lo.F * 1000 - lo.P * GR * resist(lo.vp, i, QB / 4)[0]) / (GR * resist(lo.vp, i, QB / 4)[1]))]); b.push([i, R.nLen * QB]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    if (cv === "npv") { X.chartCfg({ x: "Жил", y: "Хуримтлагдсан хорогдуулсан мөнгөн урсгал, $ сая", type: "line", series: [{ n: "Σ DCF", c: "#2563eb" }], lines: [{ y: 0, n: "0", c: "#94a3b8" }], xr: [0, 27], yr: null }); X.plotSet(0, R.flow.map((v, y) => [y, +v.toFixed(1)])); return; }
    if (cv === "var") { X.chartCfg({ x: "Хувилбар", y: "NPV, $ сая", type: "line", series: [{ n: "NPV" }], lines: [], xr: null, yr: null }); X.bars(vars.length ? vars.map((v) => [v.nm, +v.npv.toFixed(0), v.npv >= 0 ? "#16a34a" : "#dc2626"]) : [["—", 0]]); return; }
    X.chartCfg({ x: "Км", y: "Өндөр, м", type: "line", series: [{ n: "Газар", c: "#b08d57" }, { n: "Төслийн тэмдэгт", c: "#0f172a" }], lines: [], xr: [0, Math.ceil(SS[NS - 1] || 1)], yr: null });
    const a = [], b = [], st = Math.max(1, Math.ceil(NS / 280)); for (let k = 0; k < NS; k += st) { a.push([+SS[k].toFixed(2), Math.round(SG[k])]); b.push([+SS[k].toFixed(2), Math.round(SD[k])]); } X.plotSet(0, a); X.plotSet(1, b);
  }
  function showTech() { for (const k of Object.keys(techG)) techG[k].visible = k === P.tech; }

  const I = {
    title: "Шинэ шугамын трасс: удирдах өгсүүр, муруй, шороон ажил, нэвтрүүлэх чадвар ба царигийн шилжилт",
    goal: "Уурхайгаас хилийн боомт хүртэл <b>нэг замт 1520 мм</b> шинэ шугамын трассыг газрын гадарга дээр <b>эргэлтийн цэг</b> тавьж төлөвлөх; <b>удирдах өгсүүр</b> ба <b>хамгийн бага радиусаар</b> уртааш профиль, <b>зүсэлт–дүүргэлт</b>, гүүр, хонгилыг тооцох; <b>Q = (F<sub>кр</sub> − P·g(w′₀+i))/(g(w″₀+i))</b>-ээр галт тэрэгний жинг, <b>зөрлөгийн зайгаар</b> нэвтрүүлэх ба тээвэрлэх чадварыг олох; хил дээрх <b>1520 → 1435 мм</b> шилжүүлэн ачих технологийг сонгож, хувилбаруудыг <b>CAPEX, OPEX, NPV</b>-ээр харьцуулах.",
    kit: ["Газрын гадаргын загвар (seed-тэй, өндөр 900–1900 м)", "Трассын эргэлтийн цэг, тойргийн муруй R", "Уртааш профиль, зүсэлт–дүүргэлтийн хөндлөн огтлол (b = 7.6 м, 1:1.5)", "Зүтгүүр 2ТЭ116 / 3ТЭ116У-ийн таталтын үзүүлэлт", "Зөрлөг (ашигтай урт 850–1700 м)", "Шилжүүлэн ачих терминалын хувилбар", "NPV тооцоо"],
    theory: "<p><b>Трасс:</b> эргэлтийн цэг (ЭЦ) дээр тойргийн муруй, тангенс T = R·tan(Δ/2), нум K = R·Δ. Хоёр муруйн тангенс сегментэд багтахгүй бол R-ийг багасгана (зөрчил). Сунгалтын коэффициент = L/L<sub>шулуун</sub>.</p>" +
      "<p><b>Профиль:</b> налуу ≤ i<sub>р</sub>, муруйд i<sub>р</sub> − 700/R (муруйн эсэргүүцлийн эквивалент налуу w<sub>r</sub> = 700/R), зөрлөг дээр ≤ 1.5‰. Төслийн тэмдэгт = налуугийн хязгаартай дээд (бүхэлдээ зүсэлт) ба доод (бүхэлдээ дүүргэлт) бүрхүүлийн дундаж, төгсгөл нь газрын түвшинд. Хөндлөн огтлолын талбай A = b·|h| + m·h², эзлэхүүн V = ΣA·Δs. Дүүргэлт h > 18 м — гүүр, зүсэлт > 25 м — хонгил (сургалтын босго).</p>" +
      "<p><b>Галт тэрэгний жин</b> (ПТР): Q = (F<sub>кр</sub> − P·g·(w′₀ + i<sub>р</sub>))/(g·(w″₀ + i<sub>р</sub>)), w′₀ = 1.9 + 0.01v + 0.0003v², w″₀ = 0.7 + (3 + 0.1v + 0.0025v²)/q₀ (Н/кН, v = v<sub>р</sub>). Ашигтай уртаар: n = (l<sub>п</sub> − l<sub>з</sub> − 10)/14.7, Q ≤ 94·n т. Хурд — тэнцвэрийн хурд F<sub>кр</sub>·v<sub>р</sub>/v = g(P·w′ + Q·w″).</p>" +
      "<p><b>Чадвар:</b> зөрлөг хоорондын хэсэг бүрт T = t′ + t″ + τ<sub>нп</sub> + τ<sub>скр</sub> + t<sub>рз</sub> (3.5 + 1.5 + 3 мин), N = (1440 − 120)·0.91/T<sub>max</sub>, N<sub>ач</sub> = N − ε·N<sub>зорч</sub> (ε = 1.3, 1 хос), G = N<sub>ач</sub>·Q<sub>цэвэр</sub>·365/k<sub>нж</sub> (k<sub>нж</sub> = 1.15). <b>NPV</b> = Σ CF<sub>t</sub>/(1+r)<sup>t</sup>: 3 жил барилга (30/40/30%), 60–85–100% хүчин чадалд хүрнэ. Бүх үнэ, норм — <i>сургалтын утга</i>.</p>",
    safety: "Трассыг ПТЭ ба төмөр замын зураг төслийн нормоор (удирдах өгсүүр, муруйн хамгийн бага радиус, зөрлөг дээрх налуу) зохиож, үер, элсний нүүдэл, мөнх цэвдэг, хөрсний гулсалтын бүсийг тойрно; гүүр, хонгил, гүн зүсэлтэд инженер-геологийн судалгаа хийнэ; хилийн боомтод гаалийн бүсийг тусгаарлаж, шилжүүлэн ачих терминалын тоосжилт, кран, хөмрөгчийн аюулгүй ажиллагааг хангана; зэрлэг амьтны нүүдлийн гарцыг (Говийн бүс) төлөвлөнө.",
    steps: ["Газрын гадаргыг дарж эргэлтийн цэгүүд тавина (эсвэл «Автомат трасс»)", "Удирдах өгсүүр, хамгийн бага радиусаар профиль, шороон ажлыг шалгана", "Зүтгүүр, ашигтай уртаар галт тэрэгний жин Q-г тодорхойлно", "Зөрлөгийн зайгаар нэвтрүүлэх, тээвэрлэх чадварыг эрэлттэй харьцуулна", "Царигийн шилжүүлэн ачих технологийг сонгоно", "Хувилбаруудыг хадгалж CAPEX, NPV-ээр харьцуулна"],
    params: [
      { k: "ir", n: "Удирдах өгсүүр i_р", u: "‰", min: 4, max: 15, step: 0.5, v: 9 },
      { k: "R", n: "Хамгийн бага муруйн радиус", u: "м", min: 300, max: 1500, step: 50, v: 600 },
      { k: "sid", n: "Зөрлөг хоорондын зай", u: "км", min: 8, max: 30, step: 1, v: 16 },
      { k: "lp", n: "Зөрлөгийн ашигтай урт", u: "м", min: 850, max: 1700, step: 50, v: 1050 },
      { k: "loco", n: "Зүтгүүр", opts: [["2te", "2ТЭ116"], ["3te", "3ТЭ116У"], ["22te", "2×2ТЭ116"]], v: "2te" },
      { k: "tech", n: "Царигийн шилжилт", opts: [["grab", "Грейфер кран"], ["dump", "Вагон хөмрөгч + конвейер"], ["bogie", "Тэргэнцэр солих"], ["dual", "Холимог цариг 1520/1435"]], v: "dump" },
      { k: "dem", n: "Тээврийн эрэлт", u: "сая т/жил", min: 5, max: 50, step: 1, v: 20 },
      { k: "tar", n: "Тариф", u: "$/т", min: 6, max: 30, step: 0.5, v: 14 },
      { k: "ck", n: "Замын барилгын үнэ", u: "$ сая/км", min: 0.6, max: 3, step: 0.1, v: 1.4 },
      { k: "ce", n: "Шороон ажлын үнэ", u: "$/м³", min: 2, max: 12, step: 0.5, v: 5 },
      { k: "rr", n: "Хорогдуулалтын хувь", u: "%", min: 4, max: 14, step: 0.5, v: 8 },
      { k: "cv", n: "График", opts: [["prof", "Уртааш профиль"], ["q", "Q ↔ удирдах өгсүүр"], ["npv", "Хуримтлагдсан DCF"], ["var", "Хувилбаруудын NPV"]], v: "prof" },
    ],
    actions: [{ k: "auto", n: "Автомат трасс (бага өртөгтэй коридор)", pri: true, icon: "zap" }, { k: "rep", n: "Тооцоо, NPV", icon: "check" }, { k: "save", n: "Хувилбар хадгалах", icon: "plus" }, { k: "undo", n: "Сүүлийн ЭЦ устгах", icon: "back" }, { k: "str", n: "Шулуун трасс", icon: "minus" }, { k: "new", n: "Шинэ газар (seed)", icon: "shuffle" }],
    chart: { x: "Км", y: "Өндөр, м", type: "line", series: [{ n: "Газар" }, { n: "Төслийн тэмдэгт" }] },
    cols: ["Хувилбар", "L, км", "i_max, ‰", "R_min, м", "Q, т", "G, сая т", "V, сая т", "Шилжилт", "CAPEX, $ сая", "NPV, $ сая"],
    view: { pos: [0, 12.2, 12.4], target: [0, 0.3, -0.4] },
    reset() { seed = newSeed(); terrain(); PI = []; vars = []; buildTerrain(); showTech(); X.clearRows(); X.result(null); change(); X.note("Шулуун трасс (ЭЦ-гүй) — газрыг дарж эргэлтийн цэг тавих эсвэл «Автомат трасс»"); },
    onParam(k) { if (k === "cv") { setChart(); return; } if (k === "tech") showTech(); change(); },
    onAction(k) {
      if (k === "auto") { const t0 = performance.now(); autoRoute(); change(); X.step(1); X.note(`Автомат трасс: ${PI.length} ЭЦ, L = ${nf(R.L, 1)} км, NPV ${nf(R.npv, 0)} $ сая (${Math.round(performance.now() - t0)} мс)`); }
      else if (k === "rep") report();
      else if (k === "save") saveVar();
      else if (k === "undo") { if (PI.length) { PI.pop(); change(); } else X.note("Эргэлтийн цэг алга", true); }
      else if (k === "str") { PI = []; change(); }
      else if (k === "new") { seed = newSeed(); terrain(); PI = []; buildTerrain(); change(); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (dirty) drawBoard();
      if (NS < 2) return; const L = SS[NS - 1]; trS = (trS + dt * 6) % (L + 30); let k = 0, kk = 0;
      for (let c = 0; c < 14; c++) { const s = trS - c * 0.9; if (s < 0 || s > L) { hide(train, c); continue; } while (k < NS - 2 && SS[k + 1] < s) k++; kk = Math.min(NS - 1, k + 1);
        const f = clamp((s - SS[k]) / Math.max(1e-6, SS[kk] - SS[k]), 0, 1), x = lerp(SX[k], SX[kk], f), z = lerp(SZ[k], SZ[kk], f), y = yOf(Math.max(lerp(SD[k], SD[kk], f), lerp(SG[k], SG[kk], f) - 25)) + 0.065;
        const ry = Math.atan2(-(SZ[kk] - SZ[k]), SX[kk] - SX[k]); put(train, c, x, y, z, c === 0 ? 0.13 : 0.11, c === 0 ? 0.07 : 0.055, 0.06, ry); train.setColorAt(c, c === 0 ? cDual : cGr); }
      U(train);
    },
    read() {
      const r = R; if (!r) return [];
      return [["Трассын урт", nf(r.L, 1), "км"], ["Эргэлтийн цэг", `${PI.length}/${MAXPI}`], ["i_max (ачаатай чиглэл)", nf(r.iu, 1), "‰"], ["Зүсэлт / дүүргэлт", `${grp(r.Vc / 1e3)} / ${grp(r.Vf / 1e3)}`, "мянга м³"],
        ["Гүүр / хонгил", `${nf(r.Lb / 1000, 2)} / ${nf(r.Lt / 1000, 2)}`, "км"], ["Галт тэрэгний жин Q", grp(r.Q), "т"], ["Нэвтрүүлэх чадвар N", nf(r.N, 1), "хос/хоног"], ["Тээвэрлэх чадвар G", nf(r.G, 1), "сая т/жил"],
        ["Тээвэрлэлт V", nf(r.V, 1), "сая т/жил"], ["CAPEX", nf(r.capex, 0), "$ сая"], ["NPV", nf(r.npv, 0), "$ сая"]];
    },
    snap: () => ({ seed, pi: PI.slice(0, MAXPI), vars: vars.map((v) => ({ i: v.i, nm: v.nm, npv: v.npv, row: v.row })) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; terrain();
      PI = (Array.isArray(s.pi) ? s.pi.slice(0, MAXPI) : []).filter((p) => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1])).map((p) => [clamp(+p[0], S0[0] + 0.3, E0[0] - 0.3), clamp(+p[1], Z0 + 0.15, Z1 - 0.15)]);
      PI = dedupPts([S0, ...PI, E0]).slice(1, -1); // давхардсан (хавчигдсан) ЭЦ-ийг хасна
      vars = (Array.isArray(s.vars) ? s.vars.slice(-MAXV) : []).filter((v) => v && Array.isArray(v.row)).map((v, i) => ({ i: clamp(+v.i | 0, 1, 999), nm: esc(String(v.nm ?? `В${i + 1}`).slice(0, 6)), npv: clamp(+v.npv || 0, -1e6, 1e6),
        row: v.row.slice(0, 10).map((c) => (typeof c === "number" && Number.isFinite(c) ? c : esc(String(c ?? "").slice(0, 24)))) }));
      buildTerrain(); showTech(); X.clearRows(); for (const v of vars) X.row(v.row); change();
    },
    dispose() { ptr.off(); for (const o of [ter, tube, curt]) if (o) o.geometry.dispose(); cone.dispose(); },
  };
  return I;
};


L.sim("rail", (X, mode, sub) => (M[mode] || M.move)(X, sub));
})();
