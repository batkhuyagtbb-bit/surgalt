/* surgalt.mn — лабораторийн хөдөлгүүр «frst»: ойн инженерчлэл (ангилал «forestry»).
   eco      — цоорхойн загвар (JABOWA/FORET): мод бүрийн диаметрийн өсөлт (гэрэл, GDD, хөрс), байгалийн ба стрессийн үхэл, сэргэн
              ургалт, түймрийн давтамж → сукцесс (хус → шинэс → хуш), биомасс ба нүүрстөрөгчийн сан (IPCC 2006, AFOLU)
   inv      — ойн тооллого: тогтмол радиустай ба Биттерлихийн өнцгийн тооллого, системтэй / санамсаргүй / үечилсэн түүвэр, га-ийн
              эзэлхүүн, SE, t-ийн итгэлийн интервал, шаардлагатай талбайн тоо n = (t·CV/E)², «үнэн» нөөцтэй харьцуулах, хамралт
   tax      — таксаци: хөндлөн хэмжигч ба π-туузаар DBH (зууван огтлол), клинометрээр өндөр (налуугийн засвар), унагасан загвар модыг
              Хуберийн хэсгээр эзэлхүүн, f₁.₃, q₂, Шумахер–Холлын тэгшитгэл → хоёр орцтой эзэлхүүний хүснэгт
   rs       — агаарын LiDAR / фотограмметрийн (DAP) цэгэн үүл: газрын шүүлтүүр → DTM (RMSE), CHM = DSM − DTM, локал максимумаар мод
              тус бүрийг илрүүлэх (цонх ↔ титэм, хэт/дутуу хуваалт), хээрийн тулгалт (r, p, F, өндрийн bias/RMSE), h95-аас эзэлхүүний ABA
   monitor  — байнгын дээжийн талбай: дугаарласан модыг 5/10 жил тутам дахин хэмжих, PAI, үхэл ба нөхөн ургалтын жилийн хувь
              (Sheil 1995), титмийн навчгүйдлийн анги (ICP Forests), давхар үнэлгээ (QA), Манн–Кендалл ба Сений налуу
   species  — Монголын 8 модны зүйлийг дихотом түлхүүрээр 3D дээжээр тодорхойлох; өрмийн дээжийн цагираг хэмжих, мастер хронологитой
              сегментийн корреляцаар хөндлөн огноолох, алга болсон цагираг, детренд → RWI, модны нас
   nursery  — үржүүлгийн газар: контейнерт суулгац (савны эзэлхүүн, N бордоо, услалт, сүүдэр, нягт) → H, RCD, H/D, Диксоны индекс,
              стандартын ангилалт, тарих нягт, 3 жилийн амьдралт (логистик), га-д тогтсон мод, нэг модны өртөг
   fire     — түймрийн тархалт: 25 м эсийн автомат, Ротермелийн (1972) хурд — салхи, налуу (вектор нийлбэр), чийгийн бууралт, эллипс
              (Андерсон 1983), хамгийн бага хүрэх хугацаа (Дейкстра), Байрамын эрчим, дөлийн урт, галын зурвас
   pest     — хортон шавжийн дэгдэлт: торон ландшафтад Рикерийн өсөлт ба салхины тархалт, феромон урхины сүлжээ (Пуассон барилт),
              арга хэмжээний босго, Bt шүршилт, навчгүйдэл ба хатах, илрүүлэлтийн хоцрогдол (ISPM 6)
   mgmt     — тогтвортой менежмент: Чапмен–Ричардсын ургалт, MAI/CAI, Фаустманы эргэлт, жилийн зөвшөөрөгдөх огтлол (талбай, Ханзлик,
              Австри, фон Мантель), 100 жилийн огтлолын хуваарь, насны ангийн бүтэц ба хэвийн ой
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; ой, талбайг масштабтай диорамаар харуулж, тооцоог м, см, га, м³, т-оор хийнэ.
   Кадр бүрд геометр, материал үүсгэхгүй; давтагдах биет — InstancedMesh; канвас ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
// хамтрагчаас ирсэн тоо → хүрээнд шахна, буруу бол d
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; g() — стандарт хэвийн, po(λ) — Пуассон
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.po = (lam) => { lam = Math.max(0, fin(lam)); if (lam > 30) return Math.max(0, Math.round(lam + Math.sqrt(lam) * f.g())); const Lm = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= f(); } while (p > Lm && k < 200); return k - 1; };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const mean = (a) => { if (!a.length) return NaN; let s = 0; for (const v of a) s += v; return s / a.length; };
const sdev = (a) => { const n = a.length; if (n < 2) return NaN; const m = mean(a); let s = 0; for (const v of a) s += (v - m) ** 2; return Math.sqrt(s / (n - 1)); };
const Phi = (z) => { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), p = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t, e = 1 - p * Math.exp(-z * z / 2); return z >= 0 ? 0.5 * (1 + e) : 0.5 * (1 - e); };
function zInv(p) {
  p = clamp(p, 1e-9, 1 - 1e-9);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155211781];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const tail = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
// Стьюдентийн t-ийн хоёр талт квантиль: df ≤ 5 — хүснэгт, бусад — Корниш–Фишерийн задаргаа
const TT = { "0.9": [6.314, 2.92, 2.353, 2.132, 2.015], "0.95": [12.706, 4.303, 3.182, 2.776, 2.571], "0.99": [63.657, 9.925, 5.841, 4.604, 4.032] };
function tq(conf, df) {
  df = Math.max(1, Math.round(fin(df, 1))); const tb = TT[String(conf)]; if (df <= 5 && tb) return tb[df - 1];
  const z = zInv(1 - (1 - conf) / 2), z3 = z ** 3, z5 = z ** 5, z7 = z ** 7;
  return z + (z3 + z) / (4 * df) + (5 * z5 + 16 * z3 + 3 * z) / (96 * df * df) + (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * df ** 3);
}
// k×k шугаман систем A·x = b (Гауссын арга, тэргүүлэх элементээр) — A, b-г өөрчилнө
function solve(A, b, k) {
  for (let i = 0; i < k; i++) { let p = i; for (let r = i + 1; r < k; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; const d = A[i][i] || 1e-12;
    for (let r = 0; r < k; r++) if (r !== i) { const f = A[r][i] / d; for (let c = i; c < k; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
  return b.map((v, i) => v / (A[i][i] || 1e-12));
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(24); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#e2e8f0"; if (o.mw) { let fs = parseInt(c.font.match(/(\d+)px/)?.[1] || "24", 10); while (fs > 16 && c.measureText(s).width > o.mw) { fs -= 2; c.font = F(fs, o.w || 700); } } c.fillText(s, x, y); }
// хэвтээ баганан диаграм: items [[нэр, утга, өнгө]], vmax
function hbars(c, items, x, y, w, rowH, vmax, unit = "") {
  items.forEach(([n, v, col], i) => { const yy = y + i * rowH, bw = Math.max(0, Math.min(1, fin(v) / (vmax || 1))) * (w - 300);
    txt(c, n, x, yy + rowH / 2, { f: F(22, 600), mw: 180 }); c.fillStyle = col; rr(c, x + 190, yy + 6, Math.max(2, bw), rowH - 12, 5); c.fill();
    txt(c, nf(v, 1) + unit, x + 198 + bw, yy + rowH / 2, { f: F(20, 600), c: "#cbd5e1" }); });
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function initCol(X, im, n, hex = "#ffffff") { const c = X.col(hex); for (let i = 0; i < n; i++) { hide(im, i); im.setColorAt(i, c); } im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
const imDone = (...ms) => { for (const m of ms) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
const boxG = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y + h / 2, z); return g; };
const coneG = (r, h, y0, seg = 7) => { const g = new T.ConeGeometry(r, h, seg, 1); g.translate(0, y0 + h / 2, 0); return g; };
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
// forest(X, n) — модыг 3 InstancedMesh-ээр (их бие, шилмүүст титэм, навчит титэм) зурна.
// set(i, x, y, z, h, cr, kind, cCrown, cTrunk): kind 0 шилмүүст · 1 навчит · 2 хатсан (их бие л) · 3 хожуул · −1 нуух; h, cr — дм
function forest(X, n, parent) {
  const tg = new T.CylinderGeometry(0.55, 1, 1, 6); tg.translate(0, 0.5, 0);
  const cg = mergeG([coneG(1, 0.55, 0), coneG(0.78, 0.5, 0.3), coneG(0.52, 0.42, 0.58)]), bg = new T.IcosahedronGeometry(1, 1);
  const mk = () => new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.85, flatShading: true });
  const tr = imesh(X, tg, mk(), n, parent), co = imesh(X, cg, mk(), n, parent), br = imesh(X, bg, mk(), n, parent);
  initCol(X, tr, n, "#6b4a2f"); initCol(X, co, n); initCol(X, br, n);
  return { n, tr, co, br,
    set(i, x, y, z, h, cr, kind, cc, tc) {
      if (i < 0 || i >= n) return; h = Math.max(0.02, fin(h, 0.02)); cr = Math.max(0.008, fin(cr, 0.01));
      if (kind < 0) { hide(tr, i); hide(co, i); hide(br, i); return; }
      const tw = Math.max(0.008, Math.min(cr * 0.22, h * 0.04));
      if (kind === 3) { put(tr, i, x, y, z, tw * 1.2, 0.04, tw * 1.2); hide(co, i); hide(br, i); }
      else if (kind === 2) { put(tr, i, x, y, z, tw, h, tw); hide(co, i); hide(br, i); }
      else if (kind === 0) { const cl = h * 0.7; put(tr, i, x, y, z, tw, h * 0.45, tw); put(co, i, x, y + h - cl, z, cr, cl, cr, i * 0.7); hide(br, i); if (cc) co.setColorAt(i, cc); }
      else { const cl = h * 0.52; put(tr, i, x, y, z, tw, h * 0.74, tw); put(br, i, x, y + h - cl / 2, z, cr, cl / 2, cr, i * 0.7); hide(co, i); if (cc) br.setColorAt(i, cc); }
      if (tc) tr.setColorAt(i, tc);
    },
    hide(i) { if (i >= 0 && i < n) { hide(tr, i); hide(co, i); hide(br, i); } },
    done() { imDone(tr, co, br); },
  };
}
// ground(X, nx, nz, w, d, hf) — өндөртэй, оройн өнгөтэй газрын гадаргуу; i = j·(nx+1) + k (k — x, j — z урагш)
function ground(X, nx, nz, w, d, hf, o = {}) {
  const g = new T.PlaneGeometry(w, d, nx, nz); g.rotateX(-Math.PI / 2);
  const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, fin(hf(pa.getX(i), pa.getZ(i))));
  g.computeVertexNormals(); const col = new Float32Array(pa.count * 3).fill(0.5); g.setAttribute("color", new T.BufferAttribute(col, 3));
  const m = new T.MeshStandardMaterial({ color: X.col("#ffffff"), vertexColors: true, roughness: 0.95, map: o.map || null });
  const mesh = new T.Mesh(g, m); mesh.receiveShadow = true;
  return { mesh, g, col, n: pa.count, setV(i, c) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }, upd() { g.attributes.color.needsUpdate = true; } };
}
// заагчийн цохилт: ptr.hit(obj) — сүүлийн даралтын туяагаар объектыг огтолно (uv, point)
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}
// хөлтэй дэлгэц (X.screen): {g, scr}
function board(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// дугуй бөөмийн текстур ба Points: pts(X, n, size, o) → {p, a (байрлал), c (өнгө), upd()}
function dotTex() { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d"), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); return new T.CanvasTexture(cv); }
function pts(X, n, size, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3), c = new Float32Array(n * 3).fill(1); for (let i = 0; i < n; i++) a[i * 3 + 1] = -50;
  g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setAttribute("color", new T.BufferAttribute(c, 3));
  const tex = dotTex(), m = new T.PointsMaterial({ size, map: tex, vertexColors: true, transparent: true, opacity: o.op ?? 0.9, depthWrite: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending, sizeAttenuation: true });
  const p = new T.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; X.g.add(p);
  return { p, a, c, n, tex, upd() { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; } };
}
// өнгөний шатлал: pal(X, ["#..",…]) → (t ∈ [0,1]) → THREE.Color (дахин ашиглагдана — бүү өөрчил)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
// хүн (хэмжигч) — энгийн дүрс
function person(X, c = "#f97316") { const g = new T.Group(); const b = X.cyl(0.07, 0.09, 0.42, c); b.position.y = 0.32; g.add(b); const lg = X.cyl(0.05, 0.05, 0.32, "#334155"); g.add(lg); const hd = X.sphere(0.07, "#f1c27d"); hd.position.y = 0.82; g.add(hd); const hat = X.cyl(0.08, 0.08, 0.04, "#facc15"); hat.position.y = 0.88; g.add(hat); return g; }

const M = {};

/* ======================= eco — цоорхойн загвар: ургалт, сукцесс, нүүрстөрөгчийн сан ======================= */
M.eco = (X) => {
  const P = X.p, NPX = 6, NPZ = 4, NP = NPX * NPZ, PM = 10, NT = NP * PM, PA = 400, AREA = NP * PA / 1e4, YMAX = 400, KL = 0.4, CF = 0.47, RS = 0.25;
  const PX = 1.4, PZ = 1.5, X0 = -6.8, Z0 = -3.0, SC = 0.07; // 20 м талбай = 1.4 дм
  // зүйлийн параметр (JABOWA маягийн, сургалтын утга): Dm см, Hm см, G, Am — дээд нас, tol — сүүдэрт тэсвэртэй, g0/g1 — GDD хязгаар,
  // sen — хөрсний мэдрэг чанар, rec — талбайд жилд суух дундаж тоо, fs — түймэрт амьд үлдэх, sp — түймрийн дараах ёзоор, a/b — AGB аллометр
  const SP = [
    { n: "Хус", ln: "Betula platyphylla", kind: 1, Dm: 50, Hm: 2500, G: 150, Am: 120, tol: 0, g0: 600, g1: 2300, sen: 0.3, rec: 0.6, fs: 0.05, sp: 4, a: -2.25, b: 2.45, c: "#8fbf4a", c2: "#c9c25a" },
    { n: "Улиангар", ln: "Populus tremula", kind: 1, Dm: 55, Hm: 2600, G: 160, Am: 110, tol: 0, g0: 700, g1: 2500, sen: 0.5, rec: 0.35, fs: 0.05, sp: 3, a: -2.3, b: 2.45, c: "#b5cf52", c2: "#d4c55a" },
    { n: "Шинэс", ln: "Larix sibirica", kind: 0, Dm: 90, Hm: 3500, G: 110, Am: 400, tol: 0, g0: 400, g1: 2000, sen: 0.4, rec: 0.35, fs: 0.6, sp: 0, a: -2.0, b: 2.4, c: "#6f9f3c", c2: "#a8a548" },
    { n: "Нарс", ln: "Pinus sylvestris", kind: 0, Dm: 80, Hm: 3200, G: 120, Am: 300, tol: 0, g0: 700, g1: 2500, sen: 0.2, rec: 0.3, fs: 0.45, sp: 0, a: -2.1, b: 2.42, c: "#2f6b3a", c2: "#6f7d3a" },
    { n: "Хуш", ln: "Pinus sibirica", kind: 0, Dm: 100, Hm: 3000, G: 70, Am: 500, tol: 1, g0: 400, g1: 1600, sen: 0.6, rec: 0.12, fs: 0.08, sp: 0, a: -2.0, b: 2.45, c: "#1d4a32", c2: "#4b6a3a" },
  ];
  SP.forEach((s) => { s.b2 = 2 * (s.Hm - 137) / s.Dm; s.b3 = (s.Hm - 137) / (s.Dm * s.Dm); s.cc = X.col(s.c); s.cw = X.col(s.c2); });
  const H = (s, d) => 137 + s.b2 * d - s.b3 * d * d, agb = (s, d) => Math.exp(s.a) * Math.pow(Math.max(0, d), s.b), la = (d) => 0.12 * d * d;
  const fT = (s, g) => clamp(4 * (g - s.g0) * (s.g1 - g) / ((s.g1 - s.g0) ** 2), 0, 1);
  const fL = (s, a) => s.tol ? Math.max(0, 1 - Math.exp(-4.64 * (a - 0.05))) : Math.max(0, 2.24 * (1 - Math.exp(-1.136 * (a - 0.08))));
  const opt = (s, d) => s.G * d * (1 - d * H(s, d) / (s.Dm * s.Hm)) / (274 + 3 * s.b2 * d - 4 * s.b3 * d * d);

  const sp = new Int8Array(NT).fill(-1), dia = new Float32Array(NT), age = new Int16Array(NT), hh = new Float32Array(NT), al = new Float32Array(NT).fill(1), pos = new Float32Array(NT * 2), burn = new Float32Array(NP);
  const st = { n: 0, ba: 0, agb: 0, cA: 0, cB: 0, baS: new Float64Array(5), cS: new Float64Array(5), dom: -1 };
  let seed = 1, r = rng(1), yr = 0, run = false, acc = 0, DW = 0, LT = 0, emis = 0, fires = 0, lastF = 0, mf = [], domSeq = [], lastDom = -1, warmUsed = false, gdd = 1300, dirty = true;
  const g10 = gate(8);

  /* ---- 3D: хөрсний блок, 24 талбайн хавтан, мод, самбар ---- */
  X.add(X.box(NPX * PX + 0.3, 0.12, NPZ * PZ + 0.3, "#4a3a28", { r: 0.95 }), X0 + NPX * PX / 2, 0, 0);
  const tiles = imesh(X, boxG(PX * 0.97, 0.02, PZ * 0.97), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.95 }), NP); initCol(X, tiles, NP);
  for (let p = 0; p < NP; p++) put(tiles, p, X0 + (p % NPX + 0.5) * PX, 0.12, Z0 + (((p / NPX) | 0) + 0.5) * PZ); imDone(tiles);
  const FO = forest(X, NT);
  const cLit = X.col("#6b5b35"), cBurn = X.col("#1c1917"), _c = X.col("#000000").clone();
  const B = board(X, 4.6, 3.0, 0.55); X.add(B.g, 5.0, 0, -0.9, -0.3); const scr = B.scr;
  X.label("1 га (24 × 400 м² цоорхой)", [X0 + NPX * PX / 2, 0.35, Z0 - 0.2]);

  function kill(i) { const s = SP[sp[i]]; DW += agb(s, dia[i]) / 1000 / AREA * CF; sp[i] = -1; }
  function free(o) { for (let k = 0; k < PM; k++) if (sp[o + k] < 0) return o + k; return -1; }
  function plant(i, si, d, a) { if (i < 0) return; sp[i] = si; dia[i] = d; age[i] = a; al[i] = 1; }
  function stats() {
    st.n = st.ba = st.agb = 0; st.baS.fill(0); st.cS.fill(0);
    for (let i = 0; i < NT; i++) { const si = sp[i]; if (si < 0) continue; const d = dia[i], g = Math.PI * d * d / 4e4, b = agb(SP[si], d) / 1000;
      if (d >= 5) st.n++; st.ba += g; st.baS[si] += g; st.agb += b; st.cS[si] += b * (1 + RS) * CF; }
    st.n /= AREA; st.ba /= AREA; st.agb /= AREA; for (let k = 0; k < 5; k++) { st.baS[k] /= AREA; st.cS[k] /= AREA; }
    st.cA = st.agb * CF; st.cB = st.agb * RS * CF; let m = -1, bm = 0.3; for (let k = 0; k < 5; k++) if (st.baS[k] > bm) { bm = st.baS[k]; m = k; } st.dom = m;
  }
  function burnNow() {
    fires++; const frac = 0.45 + 0.55 * r(), lost = LT * 0.8 + DW * 0.3; LT *= 0.2; DW *= 0.7; emis += lost * 44 / 12;
    for (let p = 0; p < NP; p++) { if (r() > frac) continue; burn[p] = 1; const o = p * PM;
      for (let k = 0; k < PM; k++) { const i = o + k; if (sp[i] < 0) continue; if (r() > SP[sp[i]].fs * Math.min(1, dia[i] / 20)) kill(i); }
      for (let si = 0; si < 2; si++) { let n = Math.floor(SP[si].sp * fT(SP[si], gdd) * 0.5 + r()); while (n-- > 0) plant(free(o), si, 0.6 + r() * 0.6, 0); } }
    stats();
  }
  function applyMF() { for (let i = 0; i < mf.length; i++) if (mf[i] === yr) burnNow(); }
  function grow1() {
    yr++; const warm = +P.warm || 0; if (warm > 0) warmUsed = true;
    gdd = (+P.gdd || 1300) + 1.5 * warm * Math.min(yr, 100); const soil = clamp(+P.soil || 0.75, 0.2, 1);
    for (let p = 0; p < NP; p++) {
      const o = p * PM; let tot = 0;
      for (let k = 0; k < PM; k++) { const i = o + k; if (sp[i] >= 0) hh[i] = H(SP[sp[i]], dia[i]); }
      for (let k = 0; k < PM; k++) { const i = o + k; if (sp[i] < 0) continue; let a = 0;
        for (let j = 0; j < PM; j++) { const q = o + j; if (q !== i && sp[q] >= 0 && hh[q] > hh[i]) a += la(dia[q]); }
        al[i] = Math.exp(-KL * a / PA); tot += la(dia[i]); }
      for (let k = 0; k < PM; k++) { const i = o + k, si = sp[i]; if (si < 0) continue; const s = SP[si];
        const op = Math.max(0, opt(s, dia[i])), dd = op * fL(s, al[i]) * fT(s, gdd) * (1 - s.sen * (1 - soil));
        dia[i] += Math.max(0, fin(dd)); age[i]++;
        if (r() < 4.605 / s.Am + (dd < 0.01 || dd < 0.1 * op ? 0.368 : 0)) kill(i); }
      const g0 = Math.exp(-KL * tot / PA), s0 = (r() * SP.length) | 0;
      for (let q = 0; q < SP.length; q++) { const si = (s0 + q) % SP.length, s = SP[si]; if (s.tol ? g0 < 0.03 : g0 < 0.35) continue;
        let n = Math.floor(s.rec * fT(s, gdd) * (s.tol ? 1 : g0) * (0.5 + soil * 0.5) + r()); while (n-- > 0) { const i = free(o); if (i < 0) break; plant(i, si, 0.5 + r() * 0.8, 0); al[i] = g0; } }
      if (burn[p] > 0) burn[p] = Math.max(0, burn[p] - 1 / 15);
    }
    let ag = 0; for (let i = 0; i < NT; i++) if (sp[i] >= 0) ag += agb(SP[sp[i]], dia[i]);
    const kf = clamp(gdd / 1200, 0.3, 2); LT = LT * Math.exp(-0.25 * kf) + 0.02 * ag / 1000 / AREA * CF; DW *= Math.exp(-0.04 * kf);
    const u = r(), fri = +P.fri || 0; stats(); if (fri > 0 && u < 1 / fri) burnNow(); applyMF();
    if (st.dom >= 0 && st.dom !== lastDom) { lastDom = st.dom; if (domSeq.length < 30) domSeq.push([st.dom, yr]); }
    for (let k = 0; k < 5; k++) X.plot(k, yr, st.cS[k]); X.plot(5, yr, DW + LT);
    if (yr % 25 === 0) rowNow(); if (yr >= 200) X.step(1); if (warmUsed && yr >= 100) X.step(4);
  }
  function rowNow() { const ev = fires > lastF ? `Түймэр ×${fires - lastF}` : ""; lastF = fires;
    X.row([yr, Math.round(st.n), +nf(st.ba, 1), +nf(st.agb, 1), +nf(st.cA + st.cB, 1), +nf(DW + LT, 1), st.dom >= 0 ? SP[st.dom].n : "—", ev || "—"]); }
  function restart() {
    r = rng(seed); yr = 0; acc = 0; DW = LT = emis = 0; fires = lastF = 0; mf = []; domSeq = []; lastDom = -1; warmUsed = false;
    sp.fill(-1); dia.fill(0); age.fill(0); al.fill(1); burn.fill(0); gdd = +P.gdd || 1300;
    const pr = rng(seed ^ 0x51f3); for (let i = 0; i < NT; i++) { const p = (i / PM) | 0; pos[i * 2] = X0 + (p % NPX + 0.12 + pr() * 0.76) * PX; pos[i * 2 + 1] = Z0 + (((p / NPX) | 0) + 0.12 + pr() * 0.76) * PZ; }
    const init = P.init;
    if (init === "larch") { DW = 12; LT = 4; for (let p = 0; p < NP; p++) { const o = p * PM; for (let k = 0; k < 5; k++) plant(o + k, 2, 30 + r() * 15, 150); plant(o + 5, 0, 18 + r() * 6, 60); plant(o + 6, 4, 2 + r() * 3, 25); } }
    else if (init === "birch") { DW = 8; LT = 3; for (let p = 0; p < NP; p++) { const o = p * PM; for (let k = 0; k < 8; k++) plant(o + k, r() < 0.8 ? 0 : 1, 10 + r() * 8, 40); plant(o + 8, 2, 2 + r() * 3, 15); } }
    else { burn.fill(1); DW = 35; LT = 1.5; }
    X.clearRows(); X.plotClear(); stats(); lastDom = st.dom; if (st.dom >= 0) domSeq.push([st.dom, 0]);
    for (let k = 0; k < 5; k++) X.plot(k, 0, st.cS[k]); X.plot(5, 0, DW + LT); dirty = true;
  }
  function paint() {
    for (let i = 0; i < NT; i++) { const si = sp[i]; if (si < 0) { FO.hide(i); continue; } const s = SP[si], d = dia[i];
      FO.set(i, pos[i * 2], 0.13, pos[i * 2 + 1], H(s, d) / 100 * SC, (s.kind ? 0.9 + 0.08 * d : 0.6 + 0.055 * d) * SC, s.kind, al[i] < 0.15 ? s.cw : s.cc); }
    FO.done(); for (let p = 0; p < NP; p++) { _c.copy(cLit).lerp(cBurn, burn[p]); tiles.setColorAt(p, _c); } imDone(tiles);
  }
  function drawP() {
    scr.set((c, W) => {
      txt(c, `Жил ${yr} · GDD₅ ${nf(gdd, 0)} °C·өдөр`, 30, 40, { f: F(34, 800), mw: W - 60 });
      txt(c, `Мод (D ≥ 5 см) ${grp(st.n)} /га · G ${nf(st.ba, 1)} м²/га · давамгай: ${st.dom >= 0 ? SP[st.dom].n : "—"}`, 30, 88, { f: F(24, 600), c: "#93c5fd", mw: W - 60 });
      const vm = Math.max(20, st.cA, DW, LT, st.cB);
      hbars(c, [["Газар дээрх C", st.cA, "#22c55e"], ["Үндэсний C", st.cB, "#a3e635"], ["Үхмэл мод", DW, "#a16207"], ["Хог давхарга", LT, "#d97706"]], 30, 120, W - 30, 46, vm, " т C/га");
      txt(c, "Хөндлөн огтлолын талбай зүйлээр, м²/га", 30, 330, { f: F(22, 700), c: "#fbbf24" });
      hbars(c, SP.map((s, i) => [s.n, st.baS[i], s.c]), 30, 350, W - 30, 40, Math.max(5, ...st.baS));
      txt(c, `Түймэр: ${fires} удаа · ялгарал ${nf(emis, 0)} т CO₂/га · нийт C ${nf(st.cA + st.cB + DW + LT, 1)} т/га`, 30, 590, { f: F(22, 600), c: "#fca5a5", mw: W - 60 });
      txt(c, run ? "▶ загвар ажиллаж байна" : "⏸ зогссон", 30, 632, { f: F(22, 600), c: run ? "#86efac" : "#94a3b8" });
    });
  }
  function setRun(v) { run = !!v && yr < YMAX; X.act("run", { n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play", on: run }); dirty = true; }
  function conclude() {
    stats(); const seq = domSeq.map(([s, y]) => `${SP[s].n} (${y} ж)`).join(" → ") || "тодорхойгүй", tc = st.cA + st.cB + DW + LT;
    const pts = (yr >= 200 ? 25 : 0) + (domSeq.length >= 3 ? 25 : domSeq.length === 2 ? 15 : 0) + (fires > 0 ? 25 : 0) + (warmUsed ? 25 : 0);
    X.result(`<b>Сукцесс:</b> ${seq}.<br><b>${yr}-р жил:</b> амьд биомассын C ${nf(st.cA + st.cB, 1)} т C/га (AGB ${nf(st.agb, 0)} т/га), үхмэл мод + хог ${nf(DW + LT, 1)} т C/га, нийт ${nf(tc, 1)} т C/га ≈ ${nf(tc * 44 / 12, 0)} т CO₂-экв/га; түймэр ${fires} удаа, ялгарал ${nf(emis, 0)} т CO₂/га.<br>Бореал шилмүүст ойн газар дээрх биомасс ~50–120 т/га (сургалтын жишиг) — ${st.agb < 50 ? "доогуур (залуу эсвэл шатсан төлөв)" : st.agb > 120 ? "дээгүүр" : "жишгийн хүрээнд"}.<br><b>Оноо: ${pts}/100</b>${pts < 100 ? " — 200+ жил, давамгай зүйлийн ≥ 2 солигдол, түймэр, дулаарлын хувилбарыг гүйцээнэ үү." : ""}`);
    X.step(5);
  }

  return {
    title: "Ойн экосистемийн цоорхойн загвар: ургалт, сукцесс, нүүрстөрөгчийн сан (JABOWA/FORET, IPCC 2006)",
    goal: "1 га ойг 24 цоорхойгоор (20 × 20 м) загварчилж мод бүрийн диаметрийн өсөлтийг <b>гэрэл, дулааны нийлбэр (GDD₅), хөрс</b>-өөр тооцох; анхдагч <b>хус, улиангар</b> → гэрэлсэг <b>шинэс, нарс</b> → сүүдэрт тэсвэртэй <b>хуш</b> гэсэн сукцессийн дарааллыг ажиглах; түймрийн давтамж ба уур амьсгалын дулаарлын нөлөөг харьцуулж амьд биомасс, үхмэл мод, хог давхаргын <b>нүүрстөрөгчийн санг</b> (т C/га, CO₂-экв) IPCC 2006-ийн аргаар тооцох.",
    kit: ["Цоорхойн загварын программ (JABOWA/FORET төрөл)", "Байнгын талбайн өгөгдөл: зүйл, DBH, нас", "Биомассын аллометр AGB = e^a·D^b", "Цаг уурын өгөгдөл (GDD₅, 5 °C-ээс дээш)", "IPCC 2006 AFOLU (4-р боть) коэффициент"],
    theory: "<p><b>Диаметрийн өсөлт (Botkin 1972):</b> ΔD = G·D·(1 − D·H/(D<sub>max</sub>H<sub>max</sub>)) / (274 + 3b₂D − 4b₃D²) · f(AL)·f(GDD)·f(хөрс); H = 137 + b₂D − b₃D² (см), b₂ = 2(H<sub>max</sub> − 137)/D<sub>max</sub>, b₃ = (H<sub>max</sub> − 137)/D<sub>max</sub>².</p>" +
      "<p><b>Гэрэл:</b> AL = exp(−k·ΣLA<sub>дээрх</sub>/S), LA = 0.12·D² м², k = 0.4. Сүүдэрт тэсвэртэй: f = 1 − e<sup>−4.64(AL−0.05)</sup>; гэрэлсэг: f = 2.24(1 − e<sup>−1.136(AL−0.08)</sup>). <b>Дулаан:</b> f(GDD) = 4(GDD − GDD<sub>min</sub>)(GDD<sub>max</sub> − GDD)/(GDD<sub>max</sub> − GDD<sub>min</sub>)². Дулаарал: +150 GDD/°C.</p>" +
      "<p><b>Үхэл:</b> жилийн магадлал 4.605/A<sub>max</sub> (1 % нь дээд насанд хүрнэ) + стресс 0.368 (ΔD &lt; 0.01 см). <b>Сэргэн ургалт:</b> гэрэлсэг зүйл зөвхөн цоорхойд (AL<sub>газар</sub> &gt; 0.35), хуш саравчин доор; түймрийн дараа хус, улиангар ёзоороор.</p>" +
      "<p><b>Нүүрстөрөгч (IPCC 2006, 4-р боть):</b> AGB = e<sup>a</sup>·D<sup>b</sup> (кг), BGB = R·AGB, R = 0.25; C = CF·биомасс, CF = 0.47; CO₂ = C·44/12. Үхмэл мод ба хог: dC/dt = I − k·C, k = 0.04 ба 0.25 жил⁻¹ (GDD/1200-аар масштаблана). Түймэр хогны 80 %, үхмэл модны 30 %-ийг шатаана. Тоон параметр — сургалтын утга.</p>",
    safety: "Хээрийн хэмжилтэд хоёроос доошгүй хүн, холбоо (радио, GPS), анхны тусламжийн хэрэгсэлтэй явна; хачигнаас (энцефалит) хамгаалах хувцас, вакцин; ойн түймрийн аюултай үед гал түлэхгүй, тамхи татахгүй; хатсан мод (унах аюултай) доор зогсохгүй.",
    steps: ["Эхлэх төлөв, GDD₅, хөрсний индекс, түймрийн давтамжийг сонгоно", "Загварыг 200-аас доошгүй жил ажиллуулж зүйлийн бүрэлдэхүүнийг ажиглана", "25 жил тутмын хэмжилтийг (N, G, AGB, C) хүснэгтэд бүртгэнэ", "Түймэр үүсгэж нүүрстөрөгчийн алдагдал ба сэргэлтийг тооцно", "Дулаарлын хувилбарыг (+°C/100 жил) ажиллуулж харьцуулна", "Сукцессийн дараалал ба нүүрстөрөгчийн санг дүгнэнэ"],
    params: [
      { k: "init", n: "Эхлэх төлөв", opts: [["bare", "Түймрийн дараах ил талбай"], ["birch", "40 настай хусан ой"], ["larch", "150 настай шинэсэн ой"]], v: "birch" },
      { k: "gdd", n: "Дулааны нийлбэр (GDD₅)", u: "°C·өдөр", min: 500, max: 2200, step: 50, v: 1300 },
      { k: "soil", n: "Хөрсний чийг, үржил шимийн индекс", min: 0.3, max: 1, step: 0.05, v: 0.75 },
      { k: "fri", n: "Түймрийн давтамж", opts: [["0", "Түймэргүй"], ["30", "30 жил тутам"], ["80", "80 жил тутам"], ["150", "150 жил тутам"]], v: "0" },
      { k: "warm", n: "Дулаарал (100 жилд)", u: "°C", min: 0, max: 4, step: 0.5, v: 0 },
      { k: "spd", n: "Загварын хурд", u: "жил/с", min: 2, max: 40, step: 2, v: 12 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "y10", n: "+10 жил", icon: "plus" }, { k: "fire", n: "Түймэр (одоо)", icon: "fire" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "end", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Жил", y: "Нүүрстөрөгч, т C/га", type: "line", series: SP.map((s) => ({ n: s.n, c: s.c })).concat([{ n: "Үхмэл мод + хог", c: "#a16207" }]) },
    cols: ["Жил", "Мод/га", "G, м²/га", "AGB, т/га", "Амьд C, т/га", "Үхмэл C, т/га", "Давамгай", "Үйл явдал"],
    view: { pos: [-0.6, 7.4, 10.2], target: [-1.2, 0.6, 0] },
    reset() { seed = newSeed(); setRun(false); restart(); paint(); drawP(); X.result(null); },
    onParam(k) { if (k === "spd") return; setRun(false); restart(); paint(); drawP(); X.result(null); X.step(0); X.note("Шинэ нөхцөлөөр загварыг 0-р жилээс эхлүүлэв"); },
    onAction(k) {
      if (k === "run") { if (yr >= YMAX) { X.note(`Дээд хугацаа ${YMAX} жил — «Эхнээс» дарна уу`); return; } setRun(!run); }
      else if (k === "y10") { for (let i = 0; i < 10 && yr < YMAX; i++) grow1(); paint(); dirty = true; }
      else if (k === "fire") { mf.push(yr); if (mf.length > 60) mf.shift(); burnNow(); paint(); dirty = true; X.step(3); X.note(`Түймэр: ${yr}-р жил, ялгарал нийт ${nf(emis, 0)} т CO₂/га`); }
      else if (k === "rec") { stats(); rowNow(); X.step(2); }
      else if (k === "end") conclude();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run) { acc += dt * (+P.spd || 10); let k = 0; while (acc >= 1 && yr < YMAX && k < 4) { acc -= 1; grow1(); k++; }
        if (k) { paint(); dirty = true; } if (yr >= YMAX) { acc = 0; setRun(false); conclude(); } }
      if (dirty && g10(dt)) { dirty = false; drawP(); }
    },
    read() {
      return [["Жил", yr], ["GDD₅", nf(gdd, 0), "°C·өдөр"], ["Мод (D ≥ 5 см)", grp(st.n), "/га"], ["Хөндлөн огтлолын талбай G", nf(st.ba, 1), "м²/га"], ["Газар дээрх биомасс", nf(st.agb, 1), "т/га"],
        ["Амьд биомассын C", nf(st.cA + st.cB, 1), "т C/га"], ["Үхмэл мод + хог", nf(DW + LT, 1), "т C/га"], ["Түймрийн ялгарал (нийт)", nf(emis, 0), "т CO₂/га"], ["Давамгай зүйл", st.dom >= 0 ? `${SP[st.dom].n} (${SP[st.dom].ln})` : "—"]];
    },
    busy: () => run,
    snap: () => ({ seed, yr, mf: mf.slice(-60), run }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, y = num(s.yr, 0, YMAX, 0) | 0;
      const m = Array.isArray(s.mf) ? s.mf.slice(-60).map((v) => num(v, -1, YMAX, -1) | 0).filter((v) => v >= 0 && v <= y) : [];
      let same = sd === seed && y >= yr && mf.length <= m.length && mf.every((v, i) => m[i] === v);
      if (same) for (let i = mf.length; i < m.length; i++) if (m[i] < yr) same = false;
      if (!same) { seed = sd; restart(); mf = m; applyMF(); }
      else { const o = mf.length; mf = m; for (let i = o; i < m.length; i++) if (m[i] === yr) burnNow(); }
      while (yr < y) grow1();
      setRun(!!s.run); paint(); drawP();
    },
    dispose() {},
  };
};

/* ======================= inv — ойн тооллого: дээжийн талбай, га-ийн нөөц, итгэлийн интервал ======================= */
M.inv = (X) => {
  const P = X.p, UW = 600, VW = 300, AHA = UW * VW / 1e4, XA = -7.4, ZA = -2.4, S = 0.016, NM = 60, TB = 3000, G13 = 0.8959;
  const SN = ["Залуу хус-шинэс", "Боловсорсон шинэс"], HC = [[1.6, 0.18, 0.47], [1.4, 0.2, 0.5]]; // Näslund a, b; хэлбэрийн коэфф. (шинэс, хус)
  const hgt = (s, d) => 1.3 + d * d / (HC[s][0] + HC[s][1] * d) ** 2, vol = (s, d, h) => HC[s][2] * Math.PI * d * d / 4e4 * h;
  const TX = new Float32Array(TB), TY = new Float32Array(TB), TD = new Float32Array(TB), TS = new Int8Array(TB), TI = new Uint8Array(TB);
  let seed = 1, sseed = 1, bumps = [], bumps2 = [], phi0 = 0, TRUE = { V: 0, G: 0, W0: 0.5 }, pts = [], vals = [], walk = null, nT = 0, last = -1, mc = null, done = false, dirty = true;
  const g10 = gate(8);
  const ub = (v) => 260 + 60 * Math.sin(v / VW * Math.PI * 1.3 + phi0), strat = (u, v) => u < ub(v) ? 0 : 1;
  const bsum = (Bs, u, v) => { let s = 0; for (let k = 0; k < Bs.length; k++) { const b = Bs[k], d2 = (u - b[0]) ** 2 + (v - b[1]) ** 2; s += b[2] * Math.exp(-d2 / (2 * b[3] * b[3])); } return s; };
  const het = () => clamp(+P.het || 0, 0, 1);
  const lam = (u, v) => (strat(u, v) ? 420 : 1100) * Math.max(0.25, 1 + het() * 0.8 * bsum(bumps, u, v));
  const muD = (u, v) => (strat(u, v) ? 30 : 13) * Math.max(0.6, 1 + 0.18 * bsum(bumps2, u, v));
  const pinfo = () => { const pt = P.plot, baf = pt === "baf2" ? 2 : pt === "baf4" ? 4 : 0, R = pt === "r1784" ? 17.84 : 11.28; return { baf, R, a: baf ? 0 : Math.PI * R * R / 1e4 }; };

  /* ---- 3D: тасгийн суурь (давхаргын зурагтай), мод, талбайн тэмдэг, хэмжигч, самбар ---- */
  const [gcv, gctx] = (() => { const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; return [cv, cv.getContext("2d")]; })();
  const gtex = new T.CanvasTexture(gcv); gtex.encoding = T.sRGBEncoding;
  const baseM = new T.MeshStandardMaterial({ color: X.col("#ffffff"), map: gtex, roughness: 0.95 });
  const base = new T.Mesh(boxG(UW * S + 0.2, 0.1, VW * S + 0.2), baseM); X.add(base, XA + UW * S / 2, 0, ZA + VW * S / 2);
  const ND = isLow() ? 600 : 1400, FO = forest(X, ND);
  const ring = imesh(X, new T.TorusGeometry(1, 0.05, 6, 40), new T.MeshBasicMaterial({ color: X.col("#ffffff"), toneMapped: false }), NM); initCol(X, ring, NM);
  ring.rotation.x = 0; const pole = imesh(X, boxG(0.03, 0.5, 0.03), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.5 }), NM); initCol(X, pole, NM);
  const crew = person(X); crew.scale.setScalar(0.45); X.add(crew, XA - 0.3, 0.1, ZA);
  const B = board(X, 4.2, 3.2, 0.5); X.add(B.g, 5.4, 0, -0.7, -0.32); const scr = B.scr;
  const cP = X.col("#94a3b8"), cM = X.col("#22c55e"), cR = X.col("#f59e0b"), cL = [X.col("#6f9f3c"), X.col("#9cc44f")], cTr = X.col("#5b3a24"), _c = X.col("#000000").clone();
  const wx = (u) => XA + u * S, wz = (v) => ZA + v * S;

  function buildStand() {
    const r = rng(seed); phi0 = r() * TAU; bumps = []; bumps2 = [];
    for (let k = 0; k < 9; k++) bumps.push([r() * UW, r() * VW, r() * 2 - 1, 40 + r() * 60]);
    for (let k = 0; k < 6; k++) bumps2.push([r() * UW, r() * VW, r() * 2 - 1, 60 + r() * 60]);
    // «үнэн» нөөц: 10 м эсээр λ·E[v] интеграл (Вейбуллийн 16 квантиль)
    let sV = 0, sG = 0, a0 = 0, n = 0;
    for (let i = 0; i < 60; i++) for (let j = 0; j < 30; j++) { const u = (i + 0.5) * 10, v = (j + 0.5) * 10, l = lam(u, v), h = strat(u, v), sc = Math.max(1, (muD(u, v) - 6) / G13), pl = h ? 0.85 : 0.4; let ev = 0, eg = 0;
      for (let q = 0; q < 16; q++) { const d = Math.min(78, 6 + sc * Math.pow(-Math.log(1 - (q + 0.5) / 16), 1 / 3.2)); ev += (pl * vol(0, d, hgt(0, d)) + (1 - pl) * vol(1, d, hgt(1, d))) / 16; eg += Math.PI * d * d / 4e4 / 16; }
      sV += l * ev; sG += l * eg; if (!h) a0++; n++; }
    TRUE = { V: sV / n, G: sG / n, W0: a0 / n };
    // суурийн зураг: давхарга ба хил
    gctx.fillStyle = "#7c8a4a"; gctx.fillRect(0, 0, 512, 256); gctx.fillStyle = "#5f7a3a"; gctx.beginPath(); gctx.moveTo(0, 0);
    for (let j = 0; j <= 30; j++) gctx.lineTo(ub(j * 10) / UW * 512, j / 30 * 256); gctx.lineTo(0, 256); gctx.closePath(); gctx.fill();
    gctx.strokeStyle = "#fde68a"; gctx.lineWidth = 3; gctx.setLineDash([10, 8]); gctx.beginPath(); for (let j = 0; j <= 30; j++) { const x = ub(j * 10) / UW * 512, y = j / 30 * 256; j ? gctx.lineTo(x, y) : gctx.moveTo(x, y); } gctx.stroke(); gctx.setLineDash([]);
    gctx.strokeStyle = "#f8fafc"; gctx.lineWidth = 4; gctx.strokeRect(2, 2, 508, 252); gtex.needsUpdate = true;
    // харагдах мод (төлөөлөх дээж): λ-аар татгалзах түүвэр
    const rd = rng(seed ^ 0x77aa); let k = 0;
    for (let t = 0; t < ND * 20 && k < ND; t++) { const u = rd() * UW, v = rd() * VW; if (rd() * 2200 > lam(u, v)) continue; const h = strat(u, v), d = muD(u, v) * (0.6 + rd() * 0.8), s = rd() < (h ? 0.85 : 0.4) ? 0 : 1;
      FO.set(k++, wx(u), 0.1, wz(v), hgt(s, d) * S * 2, (0.5 + 0.08 * d) * S * 2, s, cL[s], cTr); }
    for (; k < ND; k++) FO.hide(k); FO.done();
  }
  function layout() {
    const r = rng(sseed ^ seed), n = clamp(+P.n | 0, 2, 40), d = P.design; pts = [];
    if (d === "sys") { const sp = Math.sqrt(UW * VW / n), u0 = r() * sp, v0 = r() * sp; for (let v = v0; v < VW && pts.length < NM; v += sp) for (let u = u0; u < UW && pts.length < NM; u += sp) pts.push({ u, v, h: strat(u, v) }); }
    else if (d === "str") { const n0 = clamp(Math.round(n * TRUE.W0), 2, n - 2), nh = [n0, n - n0];
      for (let h = 0; h < 2; h++) for (let k = 0, t = 0; k < nh[h] && t < 5000; t++) { const u = r() * UW, v = r() * VW; if (strat(u, v) !== h) continue; pts.push({ u, v, h }); k++; } }
    else for (let k = 0; k < n; k++) { const u = r() * UW, v = r() * VW; pts.push({ u, v, h: strat(u, v) }); }
    vals = []; last = -1; walk = null; done = false; mc = null; X.chartCfg({ lines: [] }); X.plotClear(); X.clearRows(); markers(); crew.position.set(XA - 0.3, 0.1, ZA); dirty = true;
  }
  function markers() {
    const { baf, R } = pinfo(), rv = (baf ? 20 : R) * S * 2.2;
    for (let k = 0; k < NM; k++) { const p = pts[k]; if (!p) { hide(ring, k); hide(pole, k); continue; }
      _q.setFromAxisAngle(_v.set(1, 0, 0), Math.PI / 2); _m4.compose(_v.set(wx(p.u), 0.13, wz(p.v)), _q, _s.set(rv, rv, rv)); ring.setMatrixAt(k, _m4);
      put(pole, k, wx(p.u), 0.1, wz(p.v)); const c = k < vals.length ? (vals[k].V > TRUE.V * 1.25 ? cR : cM) : cP; ring.setColorAt(k, c); pole.setColorAt(k, c); }
    imDone(ring, pole);
  }
  // талбай дээрх модыг үүсгэж хэмжинэ (seed-тэй): тогтмол талбай — R дотор; Биттерлих — r ≤ D/(2√BAF)
  function measure(p, r) {
    const { baf, R, a } = pinfo(), Rg = baf ? 80 / (2 * Math.sqrt(baf)) : R, l = lam(p.u, p.v), h = strat(p.u, p.v), sc = Math.max(1, (muD(p.u, p.v) - 6) / G13), pl = h ? 0.85 : 0.4;
    const n = Math.min(TB, r.po(l * Math.PI * Rg * Rg / 1e4)); let cnt = 0, N = 0, G = 0, V = 0; nT = n;
    for (let i = 0; i < n; i++) { const an = r() * TAU, rd = Rg * Math.sqrt(r()), d = Math.min(78, 6 + sc * Math.pow(-Math.log(1 - r() * 0.999999), 1 / 3.2)), s = r() < pl ? 0 : 1;
      const hh = hgt(s, d) * (1 + 0.07 * r.g()), g = Math.PI * d * d / 4e4, vv = vol(s, d, hh), inn = baf ? rd <= d / (2 * Math.sqrt(baf)) : rd <= R;
      TX[i] = Math.cos(an) * rd; TY[i] = Math.sin(an) * rd; TD[i] = d; TS[i] = s; TI[i] = inn ? 1 : 0;
      if (inn) { cnt++; if (baf) { N += baf / g; G += baf; V += baf * vv / g; } else { N++; G += g; V += vv; } } }
    if (a) { N /= a; G /= a; V /= a; }
    return { cnt, N, G, V, h, Rg };
  }
  const prng = (k, s0 = sseed) => rng((Math.imul(seed, 31) + Math.imul(s0, 7) + Math.imul(k + 1, 2654435761)) >>> 0);
  function est(vs) {
    const n = vs.length, conf = +P.conf || 0.95; if (n < 2) return null;
    const { a } = pinfo(), Nu = a ? AHA / a : Infinity, fpc = a ? Math.max(0, 1 - n / Nu) : 1, all = vs.map((o) => o.V), sAll = sdev(all);
    let m, vr, df;
    const g = [[], []]; for (const o of vs) g[o.h].push(o.V);
    if (P.design === "str" && g[0].length >= 2 && g[1].length >= 2) { const W = [TRUE.W0, 1 - TRUE.W0]; m = 0; vr = 0; let nu = 0, de = 0;
      for (let h = 0; h < 2; h++) { const s2 = sdev(g[h]) ** 2, gh = W[h] * W[h] / g[h].length; m += W[h] * mean(g[h]); vr += gh * s2; nu += gh * s2; de += (gh * s2) ** 2 / (g[h].length - 1); }
      vr *= fpc; df = de > 0 ? nu * nu / de : n - 2; }
    else { m = mean(all); vr = sAll * sAll / n * fpc; df = n - 1; }
    const se = Math.sqrt(Math.max(0, vr)), t = tq(conf, df), ci = t * se, E = m > 0 ? ci / m * 100 : NaN, cv = m > 0 ? sAll / m * 100 : NaN;
    let nr = n; for (let it = 0; it < 4; it++) { const tt = tq(conf, Math.max(1, nr - 1)); nr = Math.ceil((tt * cv / (+P.E || 10)) ** 2); if (a) nr = Math.ceil(nr / (1 + nr / Nu)); nr = Math.max(2, fin(nr, 2)); }
    return { n, m, cv, se, t, ci, E, df, nr };
  }
  function addVal(k, quiet) {
    const p = pts[k], o = measure(p, prng(k)); vals.push(o); last = k; const e = est(vals);
    if (e) { X.plot(0, vals.length, e.m); X.plot(1, vals.length, e.m - e.ci); X.plot(2, vals.length, e.m + e.ci); }
    X.row([k + 1, SN[o.h], o.cnt, Math.round(o.N), +nf(o.G, 1), +nf(o.V, 1), e ? `${nf(e.m, 1)} ± ${nf(e.ci, 1)}` : "—"]);
    if (!quiet) { markers(); crew.position.set(wx(p.u) + 0.12, 0.1, wz(p.v)); }
    X.step(1); if (vals.length >= pts.length) X.step(2); dirty = true;
  }
  function conclude() {
    const e = est(vals); if (!e) { X.note("Дор хаяж 2 талбай хэмжинэ үү", true); return; }
    done = true; const conf = Math.round((+P.conf || 0.95) * 100), inCI = Math.abs(e.m - TRUE.V) <= e.ci, okE = e.E <= (+P.E || 10);
    const pts0 = (inCI ? 35 : 10) + (okE ? 30 : 0) + (vals.length >= pts.length ? 15 : 0) + (mc ? 20 : 0);
    X.chartCfg({ lines: [{ y: TRUE.V, n: "Үнэн нөөц", c: "#16a34a" }] });
    X.result(`<b>Үнэлгээ:</b> M̄ = ${nf(e.m, 1)} ± ${nf(e.ci, 1)} м³/га (${conf} %, t = ${nf(e.t, 3)}, df = ${nf(e.df, 1)}), түүврийн алдаа E = ${nf(e.E, 1)} %, CV = ${nf(e.cv, 1)} %.<br>` +
      `<b>Тасгийн нийт нөөц (${AHA} га):</b> ${grp(e.m * AHA)} ± ${grp(e.ci * AHA)} м³.<br><b>«Үнэн» нөөц:</b> ${nf(TRUE.V, 1)} м³/га (G ${nf(TRUE.G, 1)} м²/га) — ${inCI ? "интервалд багтсан ✓" : "интервалаас гадуур ✗ (санамсаргүй тохиолдол байж болно — хамралтыг давталтаар шалга)"}.<br>` +
      `Зорилтот алдаа ${+P.E} %-д хүрэхэд n ≈ <b>${e.nr}</b> талбай ${okE ? "(хангасан ✓)" : "(хангаагүй — талбай нэмэх эсвэл том талбай/үечилсэн түүвэр)"}.${mc ? `<br>Давталт: ${mc.reps} удаад интервалын хамралт ${nf(mc.cov, 0)} % (нэрлэсэн ${conf} %), дундаж E ${nf(mc.E, 1)} %.` : ""}<br><b>Оноо: ${pts0}/100</b>`);
    X.step(4); markers();
  }
  function monte() {
    const reps = 100, n = pts.length; let cov = 0, sE = 0, ok = 0; const keep = vals;
    for (let r0 = 1; r0 <= reps; r0++) { const s0 = (sseed + r0 * 7919) >>> 0, sv = sseed; sseed = s0; const save = pts; layoutQuiet(); const vs = []; for (let k = 0; k < pts.length; k++) vs.push(measure(pts[k], prng(k)));
      const e = est(vs); if (e) { ok++; if (Math.abs(e.m - TRUE.V) <= e.ci) cov++; sE += e.E; } pts = save; sseed = sv; }
    vals = keep; mc = { reps: ok, cov: ok ? cov / ok * 100 : 0, E: ok ? sE / ok : 0, n };
    if (last >= 0) measure(pts[last], prng(last)); X.row(["Давталт", P.design === "sys" ? "систем" : P.design === "str" ? "үечилсэн" : "санамсаргүй", n, "—", "—", `хамралт ${nf(mc.cov, 0)} %`, `E ${nf(mc.E, 1)} %`]); X.step(3); dirty = true;
  }
  function layoutQuiet() {
    const r = rng(sseed ^ seed), n = clamp(+P.n | 0, 2, 40), d = P.design; pts = [];
    if (d === "sys") { const sp = Math.sqrt(UW * VW / n), u0 = r() * sp, v0 = r() * sp; for (let v = v0; v < VW && pts.length < NM; v += sp) for (let u = u0; u < UW && pts.length < NM; u += sp) pts.push({ u, v, h: strat(u, v) }); }
    else if (d === "str") { const n0 = clamp(Math.round(n * TRUE.W0), 2, n - 2), nh = [n0, n - n0]; for (let h = 0; h < 2; h++) for (let k = 0, t = 0; k < nh[h] && t < 5000; t++) { const u = r() * UW, v = r() * VW; if (strat(u, v) !== h) continue; pts.push({ u, v, h }); k++; } }
    else for (let k = 0; k < n; k++) { const u = r() * UW, v = r() * VW; pts.push({ u, v, h: strat(u, v) }); }
  }
  function drawP() {
    const e = est(vals), { baf, R } = pinfo();
    scr.set((c, W, Hh) => {
      txt(c, "Талбайн хэмжилт ба статистик", 28, 36, { f: F(30, 800) });
      const cx = 200, cy = 250, rad = 170; c.strokeStyle = "#475569"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, rad, 0, TAU); c.stroke();
      if (last >= 0) { const o = vals[vals.length - 1], Rg = baf ? 80 / (2 * Math.sqrt(baf)) : R, k = rad / Rg;
        for (let i = 0; i < nT; i++) { const x = cx + TX[i] * k, y = cy + TY[i] * k, rr0 = Math.max(2, TD[i] * 0.22); c.fillStyle = TI[i] ? (TS[i] ? "#a3e635" : "#22c55e") : "#334155"; c.beginPath(); c.arc(x, y, rr0, 0, TAU); c.fill(); }
        c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(cx, cy, 5, 0, TAU); c.fill();
        txt(c, `№${last + 1}: ${o.cnt} мод ${baf ? "тоологдсон" : "талбайд"}`, 28, 450, { f: F(22, 700), c: "#86efac" });
        txt(c, `N ${grp(o.N)}/га · G ${nf(o.G, 1)} м²/га`, 28, 482, { f: F(22, 600) }); txt(c, `M ${nf(o.V, 1)} м³/га`, 28, 514, { f: F(24, 800), c: "#fbbf24" }); }
      else txt(c, "Талбай хэмжээгүй", cx, cy, { a: "center", f: F(22, 600), c: "#94a3b8" });
      txt(c, baf ? `Биттерлих BAF ${baf}: тоологдох R = D/(2√BAF)` : `Тогтмол тойрог R = ${R} м (${nf(Math.PI * R * R / 1e4, 3)} га)`, 28, 560, { f: F(20, 600), c: "#93c5fd", mw: 400 });
      const x0 = 440, L = e ? [["Хэмжсэн талбай n", `${vals.length} / ${pts.length}`], ["Дундаж M̄", nf(e.m, 1) + " м³/га"], ["Вариацын коэфф. CV", nf(e.cv, 1) + " %"], ["Стандарт алдаа SE", nf(e.se, 2) + " м³/га"],
        [`t (${Math.round((+P.conf || 0.95) * 100)} %, df ${nf(e.df, 0)})`, nf(e.t, 3)], ["Итгэлийн интервал", `± ${nf(e.ci, 1)} м³/га`], ["Түүврийн алдаа E", nf(e.E, 1) + " %"], [`Шаардлагатай n (E ${+P.E} %)`, String(e.nr)]] : [["Хэмжсэн талбай n", `${vals.length} / ${pts.length}`], ["Статистик", "n ≥ 2 үед"]];
      L.forEach(([a, b], i) => { txt(c, a, x0, 100 + i * 52, { f: F(22, 600), c: "#cbd5e1", mw: 330 }); txt(c, b, W - 28, 100 + i * 52, { a: "right", f: F(24, 800), c: i === 6 && e && e.E <= +P.E ? "#86efac" : "#f8fafc" }); });
      if (done) txt(c, `Үнэн: ${nf(TRUE.V, 1)} м³/га`, x0, 100 + 8 * 52 + 10, { f: F(24, 800), c: "#4ade80" });
      if (mc) txt(c, `Хамралт ${nf(mc.cov, 0)} % (${mc.reps} давталт)`, x0, Hh - 40, { f: F(22, 700), c: "#fbbf24" });
    });
  }

  return {
    title: "Ойн тооллого: дээжийн талбай, га-ийн нөөц ба итгэлийн интервал (тогтмол тойрог, Биттерлих)",
    goal: "18 га тасагт <b>системтэй, энгийн санамсаргүй</b> эсвэл <b>үечилсэн</b> түүврээр тойрог (0.04/0.1 га) эсвэл <b>Биттерлихийн өнцгийн</b> талбай байрлуулж хэмжих; талбай бүрийн N, G, M (м³/га)-ийг тооцож дундаж, <b>SE, t-ийн итгэлийн интервал</b>, түүврийн алдаа E %-ийг гаргах; зорилтот алдаанд хүрэх талбайн тоог n = (t·CV/E)²-аар тооцох; «үнэн» нөөц ба давталтын хамралттай харьцуулах.",
    kit: ["GPS, луужин, 30 м хэмжих тууз", "Талбайн төвийн гадас, тойргийн олс (R 11.28 / 17.84 м)", "Биттерлихийн призм / реласкоп (BAF 2, 4)", "Хөндлөн хэмжигч (DBH), өндөр хэмжигч", "Тооллогын хуудас, тасгийн зураг (давхаргын хил)"],
    theory: "<p><b>Тогтмол талбай:</b> N = n/a, G = Σg/a, M = Σv/a (a — га), g = πD²/40000 м². <b>Биттерлих:</b> мод тоологдох нөхцөл r ≤ D/(2√BAF) (r — м, D — см); G = BAF·z, N = BAF·Σ1/g<sub>i</sub>, M = BAF·Σ v<sub>i</sub>/g<sub>i</sub>.</p>" +
      "<p><b>Статистик (Cochran):</b> ȳ = Σy/n, s² = Σ(y − ȳ)²/(n − 1), SE = √(s²/n · (1 − n/N)), CI = ȳ ± t<sub>α,n−1</sub>·SE, E % = t·SE/ȳ·100. Системтэй торд энгийн санамсаргүйн томьёо (болгоомжтой үнэлгээ). <b>Үечилсэн:</b> ȳ<sub>st</sub> = ΣW<sub>h</sub>ȳ<sub>h</sub>, V = ΣW<sub>h</sub>²s<sub>h</sub>²/n<sub>h</sub>, df — Саттертуэйт; хуваарилалт талбайн жинтэй пропорциональ.</p>" +
      "<p><b>Талбайн тоо:</b> n = (t·CV/E)², хязгаарлагдмал хүн амд n' = n/(1 + n/N) (t-г давтан шинэчилнэ). <b>Модны эзэлхүүн:</b> v = f·g·H, Näslund H = 1.3 + D²/(a + bD)², f = 0.47–0.50. Ойн тасгийн бүтэц, тоон утга — сургалтын; хилийн засвар (mirage) хийсэн гэж үзнэ. Аргачлал: FAO NFMA, үндэсний ойн тооллогын (NFI) практик.</p>",
    safety: "Ойд дор хаяж хоёулаа, GPS ба холбоотой явна; хачигнаас хамгаалах хувцас; налуу, хадтай газарт гулсахгүй гутал; хэмжих туузыг модны хооронд татахад нүд, нүүрийг хамгаална; аянга, түймрийн аюулын үед ажлыг зогсооно.",
    steps: ["Түүврийн загвар, талбайн төрөл, n-ийг сонгож талбайг төлөвлөнө", "Талбай бүрт очиж мод тоолж хэмжинэ (N, G, M)", "Бүх талбайг хэмжиж дундаж ба итгэлийн интервалыг гаргана", "Давталтаар интервалын хамралтыг шалгана", "Зорилтот алдаа, шаардлагатай n, «үнэн» нөөцтэй харьцуулж дүгнэнэ"],
    params: [
      { k: "design", n: "Түүврийн загвар", opts: [["sys", "Системтэй тор"], ["srs", "Энгийн санамсаргүй"], ["str", "Үечилсэн (2 давхарга)"]], v: "sys" },
      { k: "plot", n: "Талбайн төрөл", opts: [["r1128", "Тойрог 0.04 га (R 11.28 м)"], ["r1784", "Тойрог 0.1 га (R 17.84 м)"], ["baf2", "Биттерлих BAF 2"], ["baf4", "Биттерлих BAF 4"]], v: "r1128" },
      { k: "n", n: "Талбайн тоо n", min: 5, max: 40, step: 1, v: 16 },
      { k: "conf", n: "Итгэлийн түвшин", opts: [["0.95", "95 %"], ["0.9", "90 %"], ["0.99", "99 %"]], v: "0.95" },
      { k: "E", n: "Зорилтот түүврийн алдаа", u: "%", min: 5, max: 20, step: 1, v: 10 },
      { k: "het", n: "Ойн жигд бус байдал", min: 0, max: 1, step: 0.1, v: 0.5 },
    ],
    actions: [{ k: "meas", n: "Дараагийн талбай хэмжих", icon: "play", pri: true }, { k: "all", n: "Бүх талбайг хэмжих", icon: "zap" }, { k: "calc", n: "Үнэлж дүгнэх", icon: "check" },
      { k: "mc", n: "100 давталт (хамралт)", icon: "shuffle" }, { k: "lay", n: "Талбай шинээр төлөвлөх", icon: "reset" }, { k: "new", n: "Шинэ тасаг", icon: "plus" }],
    chart: { x: "Хэмжсэн талбайн тоо", y: "M, м³/га", type: "line", series: [{ n: "Гүйх дундаж", c: "#2563eb" }, { n: "Доод хязгаар", c: "#94a3b8" }, { n: "Дээд хязгаар", c: "#94a3b8" }] },
    cols: ["Талбай", "Давхарга", "Тоолсон мод", "N, мод/га", "G, м²/га", "M, м³/га", "M̄ ± CI"],
    view: { pos: [-0.8, 7.6, 8.6], target: [-1.2, 0.4, 0] },
    reset() { seed = newSeed(); sseed = (seed ^ 0x2468) >>> 0; buildStand(); layout(); X.result(null); },
    onParam(k) { if (k === "het") { buildStand(); layout(); } else if (k === "conf" || k === "E") { dirty = true; if (done) conclude(); } else layout(); X.result(null); },
    onAction(k) {
      if (k === "meas") { if (walk) return; const i = vals.length; if (i >= pts.length) { X.note("Бүх талбайг хэмжсэн — «Үнэлж дүгнэх»"); return; } const p = pts[i]; walk = { k: i, t: 0, x0: crew.position.x, z0: crew.position.z, x1: wx(p.u) + 0.12, z1: wz(p.v) }; }
      else if (k === "all") { walk = null; while (vals.length < pts.length) addVal(vals.length, true); markers(); const p = pts[pts.length - 1]; if (p) crew.position.set(wx(p.u) + 0.12, 0.1, wz(p.v)); }
      else if (k === "calc") conclude();
      else if (k === "mc") { if (pts.length < 2) return; monte(); if (done) conclude(); }
      else if (k === "lay") { sseed = (sseed * 1664525 + 1013904223) >>> 0; layout(); X.result(null); X.step(0); }
      else if (k === "new") { seed = (seed * 22695477 + 1) >>> 0; buildStand(); layout(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (walk) { walk.t = Math.min(1, walk.t + dt / 0.7); const e = walk.t * walk.t * (3 - 2 * walk.t); crew.position.set(lerp(walk.x0, walk.x1, e), 0.1 + Math.abs(Math.sin(walk.t * 12)) * 0.03, lerp(walk.z0, walk.z1, e));
        if (walk.t >= 1) { const k = walk.k; walk = null; if (k === vals.length) addVal(k); } }
      if (dirty && g10(dt)) { dirty = false; drawP(); }
    },
    read() {
      const e = est(vals), { baf, R } = pinfo();
      const r = [["Тасгийн талбай", AHA, "га"], ["Талбайн төрөл", baf ? `Биттерлих BAF ${baf}` : `тойрог R ${R} м`], ["Хэмжсэн талбай", `${vals.length} / ${pts.length}`]];
      if (e) r.push(["Дундаж нөөц M̄", nf(e.m, 1), "м³/га"], ["Итгэлийн интервал", "± " + nf(e.ci, 1), "м³/га"], ["Түүврийн алдаа E", nf(e.E, 1), "%"], ["Шаардлагатай n", e.nr]);
      if (done) r.push(["«Үнэн» нөөц", nf(TRUE.V, 1), "м³/га"]); return r;
    },
    busy: () => !!walk,
    snap: () => ({ seed, sseed, k: vals.length, done, mc: !!mc }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, ss = (+s.sseed >>> 0) || sseed, k = num(s.k, 0, NM, 0) | 0;
      if (sd !== seed) { seed = sd; sseed = ss; buildStand(); layout(); } else if (ss !== sseed || k < vals.length) { sseed = ss; layout(); }
      walk = null; while (vals.length < Math.min(k, pts.length)) addVal(vals.length, true); markers();
      if (s.mc && !mc && vals.length >= 2) monte(); if (s.done && vals.length >= 2) conclude(); dirty = true;
    },
    dispose() { gtex.dispose(); baseM.dispose(); },
  };
};

/* ======================= tax — таксаци: DBH, өндөр, хэлбэрийн коэффициент, эзэлхүүний хүснэгт ======================= */
M.tax = (X) => {
  const P = X.p, S = 0.2, TXc = 0.6, TZ = -0.6, YB = 0.2, MAXT = 30, NR = 50, RX = 3; // 1 м = 0.2 дм; их биеийн радиусыг ×3 томруулж харуулна
  const SPC = [
    { k: "larch", n: "Шинэс", ln: "Larix sibirica", a: 1.6, b: 0.18, p: 0.72, kind: 0, c: "#6f9f3c", bark: ["#6b3f2a", "#9a6040"] },
    { k: "pine", n: "Нарс", ln: "Pinus sylvestris", a: 1.5, b: 0.19, p: 0.68, kind: 0, c: "#2f6b3a", bark: ["#8a4f2e", "#c07a45"] },
    { k: "birch", n: "Хус", ln: "Betula platyphylla", a: 1.4, b: 0.2, p: 0.8, kind: 1, c: "#8fbf4a", bark: ["#e9e7e1", "#2b2b2b"] },
  ];
  const spi = () => Math.max(0, SPC.findIndex((s) => s.k === P.sp));
  let seed = 1, trees = [], cur = null, fit = null, anim = null, used = { cal: false, tape: false, corr: false }, dirty = true;
  const g10 = gate(8);

  function treeK(k, si) { const r = rng((seed + Math.imul(k + 1, 977)) >>> 0), s = SPC[si], D = 14 + 30 * r();
    return { k, si, D, H: (1.3 + D * D / (s.a + s.b * D) ** 2) * (1 + 0.06 * r.g()), p: s.p + 0.05 * r.g(), eu: 0.5 + r(), th: r() * Math.PI, n: [r.g(), r.g(), r.g(), r.g()] }; }
  // хэлбэрийн муруй: d(h) = D·((H − h)/(H − 1.3))^p · (1 + 0.35e^(−6h)) / (1 + 0.35e^(−7.8)) — ёроолын өргөсөлттэй
  const dAt = (t, h) => h >= t.H ? 0 : t.D * Math.pow((t.H - h) / (t.H - 1.3), t.p) * (1 + 0.35 * Math.exp(-6 * h)) / (1 + 0.35 * Math.exp(-7.8));
  function vTrue(t) { let v = 0; const n = 600, dh = t.H / n; for (let i = 0; i < n; i++) { const d = dAt(t, (i + 0.5) * dh) / 100; v += Math.PI / 4 * d * d * dh; } return v; }
  function vHuber(t, l) { let v = 0, h = 0, ns = 0; for (; h + l <= t.H + 1e-9; h += l) { const d = dAt(t, h + l / 2) / 100; v += Math.PI / 4 * d * d * l; ns++; }
    const lt = t.H - h; if (lt > 1e-6) { const d = dAt(t, h) / 100; v += Math.PI / 4 * d * d * lt / 3; ns++; } return { v, ns }; }
  const geomS = () => { const s = clamp(+P.dist || 20, 5, 50), beta = Math.atan(clamp(+P.slope || 0, 0, 60) / 100); return { s, beta, dh: s * Math.cos(beta) }; };
  // хөндлөн хэмжигч: зууван огтлолын θ ба θ+90° чиглэлийн өргөний дундаж; π-тууз: тойргийн урт/π (Раманужан)
  function measD(t) { const e = 1 + (clamp(+P.ell || 1, 1, 1.4) - 1) * t.eu, a = t.D / 2 * Math.sqrt(e), b = t.D / 2 / Math.sqrt(e);
    if (P.dm === "tape") { const per = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); return { v: Math.round(per / Math.PI * 10) / 10, r1: per, r2: null, e }; }
    const w = (th) => 2 * Math.sqrt((a * Math.cos(th)) ** 2 + (b * Math.sin(th)) ** 2), r1 = w(t.th) + 0.15 * t.n[0], r2 = w(t.th + Math.PI / 2) + 0.15 * t.n[1];
    return { v: Math.round((r1 + r2) / 2 * 10) / 10, r1, r2, e }; }
  // клинометр (%): хэмжигч модноос дээш налууд зогсоно; H = d·(орой% − суурь%)/100, d — хэвтээ (засвартай) эсвэл налуугийн зай
  function measH(t) { const { s, beta, dh } = geomS(), err = clamp(+P.err || 0, 0, 2), up = dh * Math.tan(beta), eye = 1.6;
    const top = 100 * (t.H - up - eye) / dh + err * t.n[2], base = 100 * (-up - eye) / dh + err * t.n[3], du = P.corr ? dh : s;
    return { v: du * (top - base) / 100, top, base, du }; }

  /* ---- 3D: тавцан, налуу, хэмжигч, их бие (Lathe), титэм, хэсгийн цагираг, хэмжигч багаж, харааны шугам ---- */
  X.add(X.box(7.8, YB, 4.0, "#5b4a32", { r: 0.95 }), TXc + 3.7, 0, TZ);
  const slG = new T.BoxGeometry(1, 0.1, 4.0); slG.translate(-0.5, -0.05, 0);
  const slope = new T.Mesh(slG, new T.MeshStandardMaterial({ color: X.col("#6b7a3a"), roughness: 0.95 })); X.add(slope, TXc, YB, TZ);
  const op = person(X); op.scale.setScalar(0.36); X.g.add(op);
  const clino = X.box(0.05, 0.03, 0.03, "#f59e0b"); op.add(clino); clino.position.set(0.12, 0.88, 0);
  const stemG = new T.Group(); X.add(stemG, TXc, YB, TZ);
  const [bcv, bctx] = (() => { const cv = document.createElement("canvas"); cv.width = 128; cv.height = 256; return [cv, cv.getContext("2d")]; })();
  const btex = new T.CanvasTexture(bcv); btex.wrapS = btex.wrapT = T.RepeatWrapping; btex.encoding = T.sRGBEncoding;
  const stemM = new T.MeshStandardMaterial({ color: X.col("#ffffff"), map: btex, roughness: 0.9 }), crownM = new T.MeshStandardMaterial({ color: X.col("#6f9f3c"), roughness: 0.85, flatShading: true });
  let stem = null, crown = null;
  const rings = imesh(X, (() => { const g = new T.TorusGeometry(1, 0.06, 6, 28); g.rotateX(Math.PI / 2); return g; })(), new T.MeshBasicMaterial({ color: X.col("#ffffff"), toneMapped: false }), NR, stemG); initCol(X, rings, NR);
  const calG = new T.Group(); [[0, 0, 0, 0.5, 0.025, 0.03], [-0.22, 0, 0.09, 0.025, 0.02, 0.18], [0.22, 0, 0.09, 0.025, 0.02, 0.18]].forEach(([x, y, z, w, h, d]) => { const b = X.box(w, h, d, "#cbd5e1", { m: 0.7, r: 0.3 }); b.position.set(x, y, z); calG.add(b); });
  calG.position.y = 1.3 * S; calG.visible = false; stemG.add(calG);
  const tape = X.cyl(1, 1, 0.025, "#facc15", { open: true, seg: 32, side: 2 }); tape.position.y = 1.3 * S - 0.012; tape.visible = false; stemG.add(tape);
  const lg = new T.BufferGeometry(), la = new Float32Array(12); lg.setAttribute("position", new T.BufferAttribute(la, 3));
  const sight = new T.LineSegments(lg, new T.LineBasicMaterial({ color: X.col("#ef4444"), toneMapped: false })); sight.visible = false; sight.frustumCulled = false; X.g.add(sight);
  const B = board(X, 4.4, 3.0, 0.7); X.add(B.g, 4.2, 0, -3.0, -0.12); const scr = B.scr;
  const cRing = [X.col("#38bdf8"), X.col("#f472b6")];

  function barkTex(s) { const c = bctx, [a, b] = s.bark; c.fillStyle = a; c.fillRect(0, 0, 128, 256); const r = rng(seed ^ 0x3131);
    if (s.k === "birch") { c.fillStyle = b; for (let i = 0; i < 40; i++) c.fillRect(r() * 128, r() * 256, 6 + r() * 18, 2 + r() * 3); }
    else { c.strokeStyle = b; c.lineWidth = 3; for (let i = 0; i < 14; i++) { const x = r() * 128; c.beginPath(); c.moveTo(x, 0); for (let y = 0; y <= 256; y += 32) c.lineTo(x + (r() - 0.5) * 14, y); c.stroke(); } }
    btex.needsUpdate = true; }
  const rVis = (t, h) => dAt(t, h) / 200 * S * RX;
  function buildTree() {
    const t = cur.t, s = SPC[t.si]; if (stem) { stemG.remove(stem); stem.geometry.dispose(); } if (crown) { stemG.remove(crown); crown.geometry.dispose(); }
    const pr = []; for (let i = 0; i <= 48; i++) { const h = t.H * (i / 48) ** 1.15; pr.push(new T.Vector2(Math.max(0.0005, rVis(t, h)), h * S)); }
    stem = new T.Mesh(new T.LatheGeometry(pr, 14), stemM); stemG.add(stem); barkTex(s); btex.repeat.set(2, Math.max(2, t.H / 4));
    const cl = (s.kind ? 0.5 : 0.62) * t.H * S, cr = (s.kind ? 0.16 : 0.12) * t.H * S;
    const cg = s.kind ? new T.SphereGeometry(1, 12, 9) : new T.ConeGeometry(1, 1, 10); if (s.kind) cg.scale(cr, cl / 2, cr); else cg.scale(cr, cl, cr);
    cg.translate(0, t.H * S - (s.kind ? cl / 2 : cl / 2), 0); crown = new T.Mesh(cg, crownM); crownM.color.copy(X.col(s.c)); stemG.add(crown);
    crown.visible = !cur.felled; stemG.rotation.z = cur.felled ? -Math.PI / 2 : 0; calG.visible = tape.visible = sight.visible = false; showRings(); place();
  }
  function showRings() { const t = cur.t, l = +P.sec || 2; let i = 0;
    if (cur.felled) for (let h = 0; h < t.H && i < NR; h += l, i++) { const hm = Math.min(h + l / 2, (h + t.H) / 2), r0 = rVis(t, hm) * 1.25 + 0.01; put(rings, i, 0, hm * S, 0, r0, r0, r0); rings.setColorAt(i, cRing[i % 2]); }
    for (; i < NR; i++) hide(rings, i); imDone(rings); }
  function place() { const { beta, dh } = geomS(), L = dh * S; slope.scale.x = L / Math.cos(beta) + 0.6; slope.rotation.z = -beta;
    op.position.set(TXc - L, YB + L * Math.tan(beta), TZ + 0.25); }
  function newTree(k) { cur = { t: treeK(k, spi()), Dm: null, Hm: null, dR: null, hR: null, felled: false }; anim = null; buildTree(); dirty = true; }
  function doD(quiet) { const m = measD(cur.t); cur.Dm = m.v; cur.dR = m; if (P.dm === "tape") used.tape = true; else used.cal = true;
    if (!quiet) { anim = { k: "d", t: 0 }; calG.visible = P.dm !== "tape"; tape.visible = P.dm === "tape"; const r0 = rVis(cur.t, 1.3) * 1.05 + 0.005; tape.scale.set(r0, 1, r0); calG.rotation.y = cur.t.th; calG.scale.setScalar(Math.max(0.4, rVis(cur.t, 1.3) / 0.22 * 1.1)); }
    X.step(0); dirty = true; }
  function doH(quiet) { const m = measH(cur.t); cur.Hm = m.v; cur.hR = m; if (P.corr && +P.slope >= 10) used.corr = true;
    if (!quiet) { anim = { k: "h", t: 0 }; const e = op.position, ey = e.y + 1.6 * S, H = cur.t.H * S; la.set([e.x + 0.04, ey, e.z, TXc, YB + H, TZ, e.x + 0.04, ey, e.z, TXc, YB, TZ]); lg.attributes.position.needsUpdate = true; sight.visible = true; }
    X.step(1); dirty = true; }
  function doFell() {
    if (cur.felled) { X.note("Энэ модыг аль хэдийн хэсэглэсэн — «Дараагийн загвар мод»"); return; }
    if (cur.Dm == null) doD(true); if (cur.Hm == null) doH(true);
    const t = cur.t, l = +P.sec || 2, hb = vHuber(t, l), vt = vTrue(t), g = Math.PI * (t.D / 100) ** 2 / 4, f = vt / (g * t.H), q2 = dAt(t, t.H / 2) / t.D, fs = 0.14 + 0.66 * q2 * q2 + 0.32 / (q2 * t.H);
    cur.felled = true; cur.res = { Vh: hb.v, ns: hb.ns, Vt: vt, f, q2, fs };
    if (trees.length < MAXT) { trees.push({ k: t.k, si: t.si, Dm: cur.Dm, Hm: cur.Hm, Vh: hb.v, Vt: vt, f, q2, fs, D: t.D, H: t.H }); addRow(trees[trees.length - 1]); X.plot(0, (cur.Dm / 100) ** 2 * cur.Hm, hb.v); }
    else X.note(`Загвар модны дээд тоо ${MAXT} — бүртгэлд нэмэгдсэнгүй`); X.step(2); dirty = true;
  }
  const addRow = (o) => X.row([trees.indexOf(o) + 1, SPC[o.si].n, +nf(o.Dm, 1), +nf(o.Hm, 1), +o.Vh.toFixed(4), +o.Vt.toFixed(4), +nf((o.Vh / o.Vt - 1) * 100, 2), +o.f.toFixed(3), +o.q2.toFixed(3), +o.fs.toFixed(3)]);
  function doFit() {
    const n = trees.length; if (n < 6) { X.note(`Эзэлхүүний тэгшитгэлд ≥ 6 загвар мод хэрэгтэй (одоо ${n})`, true); return; }
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
    for (const o of trees) { const x = [1, Math.log(o.Dm), Math.log(o.Hm)], y = Math.log(o.Vh); for (let i = 0; i < 3; i++) { b[i] += x[i] * y; for (let j = 0; j < 3; j++) A[i][j] += x[i] * x[j]; } }
    const c = solve(A, b, 3); let sse = 0, sy = 0, syy = 0;
    for (const o of trees) { const y = Math.log(o.Vh), e = y - (c[0] + c[1] * Math.log(o.Dm) + c[2] * Math.log(o.Hm)); sse += e * e; sy += y; syy += y * y; }
    const s2 = sse / Math.max(1, n - 3), r2 = 1 - sse / Math.max(1e-12, syy - sy * sy / n), cf = Math.exp(s2 / 2), lf = X.linfit(trees.map((o) => [(o.Dm / 100) ** 2 * o.Hm, o.Vh]));
    fit = { c, s2, r2, cf, lf, n }; X.step(3);
    const fm = mean(trees.map((o) => o.f)), fsm = mean(trees.map((o) => o.fs)), eh = mean(trees.map((o) => Math.abs(o.Vh / o.Vt - 1) * 100));
    const pts = (n >= 6 ? 30 : 0) + 30 + (used.cal && used.tape ? 20 : 0) + (+P.slope >= 10 ? (used.corr ? 20 : 0) : 20);
    X.result(`<b>Шумахер–Холл:</b> V = ${c[0] >= -50 ? Math.exp(c[0]).toExponential(3) : "—"}·D<sup>${nf(c[1], 3)}</sup>·H<sup>${nf(c[2], 3)}</sup> × ${nf(cf, 4)} (логарифмын засвар e<sup>s²/2</sup>), R² = ${nf(r2, 4)}, SEE = ${nf(Math.sqrt(s2) * 100, 1)} %, n = ${n}.<br>` +
      `<b>Спуррын нэгдсэн хувьсагч:</b> V = ${nf(lf ? lf.b : NaN, 4)} + ${nf(lf ? lf.a : NaN, 4)}·D²H (D — м), R² = ${nf(lf ? lf.r2 : NaN, 4)}.<br>` +
      `Хэлбэрийн коэфф. f₁.₃ дундаж ${nf(fm, 3)}, Шиффелийн томьёогоор ${nf(fsm, 3)}; Хуберийн хэсгийн алдаа дунджаар ${nf(eh, 2)} % (${+P.sec} м хэсэг). ` +
      `${used.cal && used.tape ? "" : "Хөндлөн хэмжигч ба π-туузыг нэг модон дээр харьцуулна уу. "}${+P.slope >= 10 && !used.corr ? "Налуу ≥ 10 % — налуугийн засварыг асаана уу. " : ""}<br><b>Оноо: ${pts}/100</b> · Самбарт «Эзэлхүүний хүснэгт»-ийг сонгоно.`);
    X.setParam("pv", "table"); dirty = true;
  }
  const vTab = (D, H) => fit ? Math.exp(fit.c[0] + fit.c[1] * Math.log(D) + fit.c[2] * Math.log(H)) * fit.cf : NaN;
  function drawP() {
    scr.set((c, W, Hh) => {
      if (P.pv === "table" && fit) { txt(c, `Хоёр орцтой эзэлхүүний хүснэгт, м³ (${SPC[spi()].n}, n = ${fit.n})`, 24, 34, { f: F(26, 800), mw: W - 48 });
        const Ds = [12, 16, 20, 24, 28, 32, 36, 40, 44, 48], Hs = [12, 15, 18, 21, 24, 27, 30], cw = (W - 130) / Ds.length, rh = (Hh - 110) / (Hs.length + 1);
        txt(c, "H, м \\ D, см", 16, 80, { f: F(18, 700), c: "#93c5fd" }); Ds.forEach((d, j) => txt(c, String(d), 130 + cw * (j + 0.5), 80, { a: "center", f: F(20, 800), c: "#93c5fd" }));
        Hs.forEach((h, i) => { const y = 80 + rh * (i + 1); if (i % 2 === 0) { c.fillStyle = "#111c33"; c.fillRect(8, y - rh / 2, W - 16, rh); } txt(c, String(h), 60, y, { a: "center", f: F(20, 800), c: "#93c5fd" });
          Ds.forEach((d, j) => txt(c, vTab(d, h).toFixed(d < 24 ? 3 : 2), 130 + cw * (j + 0.5), y, { a: "center", f: F(18, 600) })); });
        return; }
      const t = cur.t, s = SPC[t.si], { s: sd, dh, beta } = geomS();
      txt(c, `Загвар мод №${trees.length + (cur.felled ? 0 : 1)} — ${s.n} (${s.ln})`, 24, 36, { f: F(28, 800), mw: W - 48 });
      const L = [["D₁.₃ (" + (P.dm === "tape" ? "π-тууз" : "хөндлөн хэмжигч") + ")", cur.Dm == null ? "—" : `${nf(cur.Dm, 1)} см` + (cur.dR && cur.dR.r2 != null ? ` (${nf(cur.dR.r1, 1)} / ${nf(cur.dR.r2, 1)})` : "")],
        ["Огтлолын зууван хэлбэр a/b", cur.dR ? nf(cur.dR.e, 2) : "—"], ["Налуугийн зай / хэвтээ", `${nf(sd, 1)} / ${nf(dh, 1)} м (${nf(Math.tan(beta) * 100, 0)} %)`],
        ["Клинометр орой / суурь", cur.hR ? `${nf(cur.hR.top, 1)} % / ${nf(cur.hR.base, 1)} %` : "—"], ["Өндөр H", cur.Hm == null ? "—" : `${nf(cur.Hm, 2)} м (d = ${nf(cur.hR.du, 1)} м)`]];
      if (cur.felled) { const r = cur.res; L.push(["Хубер V (" + r.ns + " хэсэг)", `${r.Vh.toFixed(4)} м³`], ["Үнэн V (интеграл)", `${r.Vt.toFixed(4)} м³ (${nf((r.Vh / r.Vt - 1) * 100, 2)} %)`], ["f₁.₃ / Шиффел", `${r.f.toFixed(3)} / ${r.fs.toFixed(3)}`], ["q₂ = d(H/2)/D", r.q2.toFixed(3)],
        ["Үнэн D / H (шалгах)", `${nf(t.D, 1)} см / ${nf(t.H, 2)} м`]); }
      L.forEach(([a, b], i) => { txt(c, a, 24, 92 + i * 50, { f: F(22, 600), c: "#cbd5e1", mw: 420 }); txt(c, b, W - 24, 92 + i * 50, { a: "right", f: F(23, 800), mw: W - 470 }); });
      txt(c, `Хэмжсэн загвар мод: ${trees.length} / ${MAXT}${fit ? " · тэгшитгэл бэлэн" : " (≥ 6 → тэгшитгэл)"}`, 24, Hh - 30, { f: F(22, 700), c: "#fbbf24" });
    });
  }
  function snapT() { return trees.map((o) => [o.k, o.si, +o.Dm.toFixed(2), +o.Hm.toFixed(3)]); }

  return {
    title: "Ойн таксаци: DBH, өндөр, хэлбэрийн коэффициент ба хоёр орцтой эзэлхүүний хүснэгт",
    goal: "Загвар модны <b>D₁.₃</b>-ийг хөндлөн хэмжигч (хоёр перпендикуляр уншилт) ба <b>π-туузаар</b> хэмжиж зууван огтлолын алдааг харьцуулах; <b>клинометрээр</b> өндрийг хэмжиж налуугийн засварын нөлөөг тогтоох; модыг унагаж <b>Хуберийн хэсгээр</b> эзэлхүүн, хэлбэрийн коэффициент <b>f₁.₃</b>, квоциент <b>q₂</b>-ийг тооцох; ≥ 6 загвар модоор <b>Шумахер–Холлын</b> тэгшитгэл үнэлж хоёр орцтой эзэлхүүний хүснэгт гаргах.",
    kit: ["Хөндлөн хэмжигч (caliper), диаметрийн π-тууз", "Клинометр / гипсометр (Suunto, %-ийн шкал), 30 м тууз", "Гинжин хөрөө, хамгаалах хэрэгсэл", "Модны хэмжих тууз, хэсгийн тэмдэг", "Таксацийн хуудас, тооцоолуур"],
    theory: "<p><b>DBH:</b> 1.3 м өндөрт; хөндлөн хэмжигчээр θ ба θ + 90° уншилтын дундаж, π-тууз d = C/π. Зууван огтлолд (a/b > 1) π-тууз талбайтай тэнцүү диаметрээс <i>их</i> гарна (тойргийн урт хамгийн бага нь тойрогт).</p>" +
      "<p><b>Өндөр (клинометр, %):</b> H = d·(P<sub>орой</sub> − P<sub>суурь</sub>)/100; d — <i>хэвтээ</i> зай = s·cos β. Налуугийн засваргүйгээр H 1/cos β дахин их гарна.</p>" +
      "<p><b>Хуберийн томьёо:</b> V = Σ g<sub>дунд</sub>·l + оройн конус g·l/3. <b>Хэлбэрийн коэффициент</b> f₁.₃ = V/(g₁.₃·H), <b>квоциент</b> q₂ = d<sub>H/2</sub>/D₁.₃; Шиффел: f ≈ 0.14 + 0.66q₂² + 0.32/(q₂·H).</p>" +
      "<p><b>Эзэлхүүний тэгшитгэл:</b> Шумахер–Холл ln V = b₀ + b₁ ln D + b₂ ln H (хамгийн бага квадрат), логарифмын засвар CF = e<sup>s²/2</sup> (Baskerville 1972); Спуррын V = b₀ + b₁·D²H. Хэлбэрийн муруй, тоон утга — сургалтын.</p>",
    safety: "Мод унагахад зөвхөн бэлтгэгдсэн хөрөөчин; дуулга, нүүрний тор, чихэвч, хөрөөний өмд, ган хамартай гутал; унах бүсийн радиус ≥ 2 модны өндөр, зугтах зам урьдчилан; налуу дээр модыг налуугийн дагуу доош бүү унага, хэмжигч дээд талд зогсоно.",
    steps: ["Загвар модны D₁.₃-ийг хэмжинэ (хөндлөн хэмжигч ба π-тууз)", "Клинометрээр орой, суурийн уншилт авч өндрийг тооцно (налуугийн засвар)", "Модыг унагаж хэсэглэн Хуберийн эзэлхүүн, f₁.₃, q₂-ийг тооцно", "≥ 6 загвар модоор Шумахер–Холлын тэгшитгэл үнэлж эзэлхүүний хүснэгт гаргана"],
    params: [
      { k: "sp", n: "Модны зүйл", opts: SPC.map((s) => [s.k, `${s.n} (${s.ln})`]), v: "larch" },
      { k: "dm", n: "Диаметр хэмжих багаж", opts: [["cal", "Хөндлөн хэмжигч (2 уншилт)"], ["tape", "π-тууз"]], v: "cal" },
      { k: "ell", n: "Огтлолын зууван хэлбэр a/b", min: 1, max: 1.3, step: 0.02, v: 1.08 },
      { k: "dist", n: "Мод хүртэлх налуугийн зай", u: "м", min: 10, max: 40, step: 1, v: 22 },
      { k: "slope", n: "Газрын налуу", u: "%", min: 0, max: 40, step: 2, v: 18 },
      { k: "corr", n: "Налуугийн засвар (d = s·cos β)", bool: true, v: true },
      { k: "err", n: "Клинометрийн уншилтын алдаа (σ)", u: "%", min: 0, max: 1.5, step: 0.1, v: 0.4 },
      { k: "sec", n: "Хэсгийн урт (Хубер)", opts: [["2", "2 м"], ["1", "1 м"], ["4", "4 м"]], v: "2" },
      { k: "pv", n: "Самбар", opts: [["sheet", "Хэмжилтийн хуудас"], ["table", "Эзэлхүүний хүснэгт"]], v: "sheet" },
    ],
    actions: [{ k: "dbh", n: "D₁.₃ хэмжих", icon: "search", pri: true }, { k: "ht", n: "Өндөр хэмжих (клинометр)", icon: "eye" }, { k: "fell", n: "Унагаж хэсэглэх", icon: "play" },
      { k: "next", n: "Дараагийн загвар мод", icon: "plus" }, { k: "fit", n: "Эзэлхүүний тэгшитгэл, хүснэгт", icon: "check" }, { k: "new", n: "Шинэ тасаг (шинэ мод)", icon: "shuffle" }],
    chart: { x: "D²H, м³ (D — м, H — м)", y: "V (Хубер), м³", type: "scatter", fit: true, series: [{ n: "Загвар мод", c: "#2563eb" }] },
    cols: ["№", "Зүйл", "D₁.₃, см", "H, м", "V Хубер, м³", "V үнэн, м³", "Алдаа, %", "f₁.₃", "q₂", "f Шиффел"],
    view: { pos: [-0.6, 5.2, 10.4], target: [0.6, 1.9, -1.0] },
    reset() { seed = newSeed(); trees = []; fit = null; used = { cal: false, tape: false, corr: false }; X.clearRows(); X.plotClear(); X.setParam("pv", "sheet"); newTree(0); X.result(null); },
    onParam(k) {
      if (k === "sp") { if (!cur.felled) { newTree(cur.t.k); } else X.note("Зүйл дараагийн загвар модноос өөрчлөгдөнө"); }
      else if (k === "dist" || k === "slope") { place(); if (cur.Hm != null && !cur.felled) { cur.Hm = null; cur.hR = null; } }
      else if (k === "ell" || k === "dm") { if (!cur.felled) { cur.Dm = null; cur.dR = null; } }
      else if (k === "corr" || k === "err") { if (!cur.felled) { cur.Hm = null; cur.hR = null; } }
      else if (k === "sec") showRings();
      dirty = true;
    },
    onAction(k) {
      if (anim && anim.k === "f") return;
      if (k === "dbh") { if (cur.felled) { X.note("Мод унагасан — дараагийн загвар мод"); return; } doD(false); X.note(`D₁.₃ = ${nf(cur.Dm, 1)} см`); }
      else if (k === "ht") { if (cur.felled) { X.note("Мод унагасан — дараагийн загвар мод"); return; } doH(false); X.note(`H = ${nf(cur.Hm, 2)} м`); }
      else if (k === "fell") { if (cur.felled) { X.note("Аль хэдийн хэсэглэсэн"); return; } crown.visible = true; anim = { k: "f", t: 0 }; }
      else if (k === "next") { if (!cur.felled) X.note("Өмнөх модыг хэсэглээгүй тул алгасав"); newTree(cur.t.k + 1); }
      else if (k === "fit") doFit();
      else if (k === "new") { seed = (seed * 1664525 + 1013904223) >>> 0; trees = []; fit = null; X.clearRows(); X.plotClear(); X.result(null); X.setParam("pv", "sheet"); newTree(0); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim) { anim.t += dt;
        if (anim.k === "f") { const u = Math.min(1, anim.t / 1.6); stemG.rotation.z = -Math.PI / 2 * u * u; if (u >= 1) { anim = null; crown.visible = false; doFell(); showRings(); } }
        else if (anim.t > 1.4) { anim = null; calG.visible = tape.visible = sight.visible = false; } }
      if (dirty && g10(dt)) { dirty = false; drawP(); }
    },
    read() {
      const t = cur.t, r = [["Загвар мод", `№${trees.length + (cur.felled ? 0 : 1)} · ${SPC[t.si].n}`], ["D₁.₃ хэмжсэн", cur.Dm == null ? "—" : nf(cur.Dm, 1), "см"], ["H хэмжсэн", cur.Hm == null ? "—" : nf(cur.Hm, 2), "м"]];
      if (cur.felled) r.push(["V Хубер", cur.res.Vh.toFixed(4), "м³"], ["f₁.₃", cur.res.f.toFixed(3)], ["q₂", cur.res.q2.toFixed(3)]);
      r.push(["Загвар модны тоо", trees.length]); if (fit) r.push(["Шумахер–Холл R²", nf(fit.r2, 4)]); return r;
    },
    busy: () => !!anim,
    snap: () => ({ seed, k: cur.t.k, si: cur.t.si, d: cur.Dm, h: cur.Hm, f: cur.felled, tr: snapT(), fit: !!fit }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, k = num(s.k, 0, 999, 0) | 0, si = num(s.si, 0, SPC.length - 1, 0) | 0;
      const tr = Array.isArray(s.tr) ? s.tr.slice(0, MAXT).filter((a) => Array.isArray(a) && a.length >= 4) : [];
      const sameTr = sd === seed && tr.length === trees.length;
      if (!sameTr) { seed = sd; trees = []; fit = null; X.clearRows(); X.plotClear();
        for (const a of tr) { const t = treeK(num(a[0], 0, 999, 0) | 0, num(a[1], 0, SPC.length - 1, 0) | 0), Dm = num(a[2], 3, 120, t.D), Hm = num(a[3], 1, 60, t.H), l = +P.sec || 2, vt = vTrue(t), q2 = dAt(t, t.H / 2) / t.D;
          const o = { k: t.k, si: t.si, Dm, Hm, Vh: vHuber(t, l).v, Vt: vt, f: vt / (Math.PI * (t.D / 100) ** 2 / 4 * t.H), q2, fs: 0.14 + 0.66 * q2 * q2 + 0.32 / (q2 * t.H), D: t.D, H: t.H }; trees.push(o); addRow(o); X.plot(0, (Dm / 100) ** 2 * Hm, o.Vh); } }
      if (!cur || cur.t.k !== k || cur.t.si !== si || !sameTr) { cur = { t: treeK(k, si), Dm: null, Hm: null, dR: null, hR: null, felled: false }; anim = null; }
      if (s.d != null && cur.Dm == null) { cur.dR = measD(cur.t); cur.Dm = num(s.d, 3, 120, cur.dR.v); }
      if (s.h != null && cur.Hm == null) { cur.hR = measH(cur.t); cur.Hm = num(s.h, 1, 60, cur.hR.v); }
      if (s.f && !cur.felled) { const t = cur.t, l = +P.sec || 2, hb = vHuber(t, l), vt = vTrue(t), q2 = dAt(t, t.H / 2) / t.D; cur.felled = true; cur.res = { Vh: hb.v, ns: hb.ns, Vt: vt, f: vt / (Math.PI * (t.D / 100) ** 2 / 4 * t.H), q2, fs: 0.14 + 0.66 * q2 * q2 + 0.32 / (q2 * t.H) }; anim = null; }
      buildTree(); if (s.fit && !fit && trees.length >= 6) doFit(); dirty = true;
    },
    dispose() { if (stem) stem.geometry.dispose(); if (crown) crown.geometry.dispose(); btex.dispose(); stemM.dispose(); crownM.dispose(); },
  };
};

/* ======================= rs — агаарын LiDAR / фотограмметрийн цэгэн үүл: DTM, CHM, мод тус бүрийн илрүүлэлт, ABA ======================= */
M.rs = (X) => {
  const P = X.p, AW = 100, AD = 60, S = 0.09, GX = -2.9, Y0 = 0.14, PS = 20, NPX = AW / PS, NPZ = AD / PS, NPL = NPX * NPZ;
  const NTM = 900, BC = 5, NBX = AW / BC, NBY = AD / BC, NMK = 1500, NDISP = isLow() ? 1500 : 4000, MAXP = AW * AD * 40 + 16;
  const wx = (x) => GX - AW * S / 2 + x * S, wz = (y) => -AD * S / 2 + y * S, wy = (z) => Y0 + z * S;
  // газрын үнэн гадаргуу, м (налуу + долгион; seed-ээр)
  const TP = [3.5, 1.5, 0, 0, 0], terr = (x, y) => TP[0] + 0.05 * x + TP[1] * Math.sin(0.06 * x + TP[2]) * Math.cos(0.08 * y + TP[3]) + 0.9 * Math.sin(0.11 * y + 0.04 * x + TP[4]);
  // цэгэн үүл: x, y, z (м), ойлт (1 — эхний/ганц, 2 — сүүлийн), газрын анги (LAS 1.4 анги 2)
  const PXa = new Float32Array(MAXP), PYa = new Float32Array(MAXP), PZa = new Float32Array(MAXP), PR = new Uint8Array(MAXP), PG = new Uint8Array(MAXP), dX = new Float32Array(NDISP);
  const WIN = new Set(["3", "5", "7", "var"]), RES = new Set(["0.5", "1", "2"]), DSP = new Set(["forest", "cloud", "class", "dtm", "chm"]);
  const dens = () => num(P.dens, 1, 20, 6), resM = () => RES.has(String(P.res)) ? +P.res : 1, hmin = () => num(P.hmin, 2, 12, 5), isDap = () => P.sensor === "dap", disp = () => DSP.has(P.disp) ? P.disp : "forest";
  const winK = () => WIN.has(String(P.win)) ? String(P.win) : "var", winTxt = () => winK() === "var" ? "хувьсах" : winK() + " м", pc0 = (v) => nf(v * 100, 0) + " %";
  const sigNow = () => [isDap(), dens(), resM(), !!P.sm, winK(), hmin(), P.model === "lin"].join("|"), cfgT = () => `${isDap() ? "DAP" : "ALS"} · ${nf(dens(), 0)}/м²`;
  let seed = 1, stage = 0, tr = [], BK = [], np = 0, GR = null, det = [], val = null, aba = null, fly = -1, nDisp = 0, chartK = "val", runSig = "", hitSp = 0, gR = 1, gX = 100, gY = 60, rid = null, dirty = true;
  const g10 = gate(8), ci = (x, y) => Math.min(gY - 1, Math.max(0, (y / gR) | 0)) * gX + Math.min(gX - 1, Math.max(0, (x / gR) | 0));

  /* ---- 3D: хөрсний блок, газрын гадаргуу (DTM/CHM-ээр), мод, цэгэн үүл, оройн тэмдэг, талбайн тор, онгоц ба лазерын сэнс, самбар ---- */
  X.add(X.box(AW * S + 0.2, Y0, AD * S + 0.2, "#3f3326", { r: 0.95 }), GX, 0, 0);
  const GM = ground(X, AW, AD, AW * S, AD * S, () => Y0); X.add(GM.mesh, GX, 0, 0); X.tag(GM.mesh, "Ойн хэсэг 100 × 60 м: 15 хээрийн дээжийн талбай (20 × 20 м)");
  const FO = forest(X, NTM), cCon = X.col("#2f6b3a"), cDec = X.col("#8fbf4a"), cUnd = X.col("#4d6b35"), cSoil = X.col("#6b5a3e");
  const PC = pts(X, NDISP, 0.05, { op: 0.95 }), palH = pal(X, ["#8b5a2b", "#15803d", "#84cc16", "#facc15", "#ef4444"]), cGnd = X.col("#c2410c"), cVeg = X.col("#22c55e");
  const MK = imesh(X, new T.OctahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: X.col("#ffffff"), toneMapped: false }), NMK + NTM); initCol(X, MK, NMK + NTM);
  const cDet = X.col("#38bdf8"), cTP = X.col("#22c55e"), cFP = X.col("#ef4444"), cFN = X.col("#facc15");
  const palC = pal(X, ["#3f2d1d", "#4d7c0f", "#a3e635", "#facc15", "#f97316"]), palE = pal(X, ["#1d4ed8", "#e2e8f0", "#dc2626"]);
  const lgM = []; for (let i = 0; i <= NPX; i++) for (let y = 0; y < AD; y += 2) lgM.push(i * PS, y, i * PS, y + 2); for (let j = 0; j <= NPZ; j++) for (let x = 0; x < AW; x += 2) lgM.push(x, j * PS, x + 2, j * PS);
  const LGN = lgM.length / 2, lgA = new Float32Array(LGN * 3), lgG = new T.BufferGeometry(); for (let q = 0; q < LGN; q++) { lgA[q * 3] = wx(lgM[q * 2]); lgA[q * 3 + 2] = wz(lgM[q * 2 + 1]); }
  lgG.setAttribute("position", new T.BufferAttribute(lgA, 3)); const LG = new T.LineSegments(lgG, new T.LineBasicMaterial({ color: X.col("#f8fafc"), transparent: true, opacity: 0.5 })); LG.frustumCulled = false; X.g.add(LG);
  const plane = new T.Group(), fus = X.cyl(0.08, 0.06, 0.9, "#e5e7eb", { m: 0.4, r: 0.4 }); fus.rotation.z = -Math.PI / 2; fus.position.x = -0.45; plane.add(fus);
  plane.add(X.box(0.26, 0.03, 1.3, "#cbd5e1", { m: 0.4 })); const tail = X.box(0.14, 0.2, 0.03, "#94a3b8"); tail.position.x = -0.38; plane.add(tail);
  const sen = X.cyl(0.05, 0.05, 0.08, "#111827"); sen.position.set(0.1, -0.1, 0); plane.add(sen); X.add(plane, wx(-10), 3.9, 0);
  X.tag(plane, "Нисэх онгоц: LiDAR сканнер + GNSS/IMU эсвэл метрийн камер (масштабгүй)");
  const fanG = new T.BufferGeometry(), fanA = new Float32Array(9); fanG.setAttribute("position", new T.BufferAttribute(fanA, 3));
  const fan = new T.Mesh(fanG, new T.MeshBasicMaterial({ color: X.col("#22d3ee"), transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, toneMapped: false })); fan.frustumCulled = false; fan.visible = false; X.g.add(fan);
  const BD = board(X, 4.6, 3.4, 0.4); X.add(BD.g, 4.9, 0, -0.5, -0.3); const scr = BD.scr;
  const rcv = document.createElement("canvas"); rcv.width = 200; rcv.height = 120; const rcx = rcv.getContext("2d");
  const lut = (st) => { const h = st.map((s) => [1, 3, 5].map((o) => parseInt(s.slice(o, o + 2), 16))), o = new Uint8Array(192); for (let i = 0; i < 64; i++) { const t = i / 63 * (h.length - 1), k = Math.min(h.length - 2, t | 0); for (let c = 0; c < 3; c++) o[i * 3 + c] = Math.round(lerp(h[k][c], h[k + 1][c], t - k)); } return o; };
  const LUC = lut(["#1e293b", "#3f6212", "#84cc16", "#facc15", "#f97316"]), LUE = lut(["#1d4ed8", "#f1f5f9", "#dc2626"]);

  /* ---- ойн хэсэг (seed): насны талбар, огтлолтын сэргэлт, давамгай давхарга (Пуассоны диск) ба доод давхарга ---- */
  function genStand() {
    const r = rng(seed); TP[1] = 1 + r() * 1.5; TP[2] = r() * TAU; TP[3] = r() * TAU; TP[4] = r() * TAU;
    const a1 = r() * TAU, a2 = r() * TAU, cx = 15 + r() * 70, cy = 12 + r() * 36;
    const age = (x, y) => clamp(0.55 + 0.3 * Math.sin(0.05 * x + a1) + 0.2 * Math.cos(0.08 * y + a2) - (Math.hypot(x - cx, y - cy) < 10 ? 0.5 : 0), 0.1, 1);
    tr = []; BK = Array.from({ length: NBX * NBY }, () => []);
    const add = (x, y, h, u, sp) => { const d = 0.95 * h ** 1.1 * (1 + 0.1 * r.g()), b = clamp((y / BC) | 0, 0, NBY - 1) * NBX + clamp((x / BC) | 0, 0, NBX - 1);
      BK[b].push(tr.length); tr.push({ x, y, h, cr: sp ? 0.7 + 0.11 * h : 0.6 + 0.09 * h, sp, u, ph: r() * TAU, d, hf: h + 0.4 * r.g(), v: 0.42 * Math.PI / 4 * (d / 100) ** 2 * h }); };
    for (let t = 0; t < 7000 && tr.length < NTM; t++) {
      const x = r() * AW, y = r() * AD, a = age(x, y), sp = r() < 0.3 + 0.35 * (1 - a) ? 1 : 0, h = (4 + 24 * a) * (0.82 + 0.22 * r()), cr = sp ? 0.7 + 0.11 * h : 0.6 + 0.09 * h;
      const bx = clamp((x / BC) | 0, 0, NBX - 1), by = clamp((y / BC) | 0, 0, NBY - 1); let ok = true;
      for (let j = Math.max(0, by - 1); ok && j <= Math.min(NBY - 1, by + 1); j++) for (let i = Math.max(0, bx - 1); ok && i <= Math.min(NBX - 1, bx + 1); i++)
        for (const k of BK[j * NBX + i]) { const q = tr[k]; if ((q.x - x) ** 2 + (q.y - y) ** 2 < (0.95 * (q.cr + cr)) ** 2) { ok = false; break; } }
      if (ok) add(x, y, h, false, sp); }
    const nu = Math.min(NTM - tr.length, Math.round(tr.length * 0.2));
    for (let t = 0, k = 0; t < 5000 && k < nu; t++) { const x = r() * AW, y = r() * AD, a = age(x, y); if (a < 0.4) continue; add(x, y, (4 + 24 * a) * (0.35 + 0.25 * r()), true, r() < 0.5 ? 1 : 0); k++; }
  }
  // (x, y) цэгийн дээрх хамгийн өндөр титмийн гадаргуу (газраас, м) эсвэл −1; навчит — 2 салаат орой, DAP — тэлсэн, оройг тайрсан гадаргуу
  function surf(x, y, dap) {
    const bx = clamp((x / BC) | 0, 0, NBX - 1), by = clamp((y / BC) | 0, 0, NBY - 1), ex = dap ? 1 : 0; let best = -1;
    for (let j = Math.max(0, by - 1); j <= Math.min(NBY - 1, by + 1); j++) for (let i = Math.max(0, bx - 1); i <= Math.min(NBX - 1, bx + 1); i++) for (const k of BK[j * NBX + i]) {
      const t = tr[k], cr = t.cr + ex, dx = x - t.x, dy = y - t.y, d2 = dx * dx + dy * dy; if (d2 >= cr * cr) continue;
      const u = Math.sqrt(d2) / cr; let z = t.sp ? t.h - 0.25 * t.h * (1 - Math.sqrt(1 - u * u)) + 0.28 * t.h * u * (1 - u) * Math.max(0, Math.cos(2 * Math.atan2(dy, dx) + t.ph)) : t.h - 0.6 * t.h * u ** 1.6;
      if (dap) z -= 0.4 + 0.04 * t.h * (1 - u);
      if (z > best) { best = z; hitSp = t.sp; } }
    return best;
  }
  /* ---- скан: ALS — титэмд ойж (сүвшил 20–30 %), 45 %-д нь сүүлийн ойлт газарт; DAP — зөвхөн харагдах гадаргуу ---- */
  function scan() {
    const r = rng(((seed ^ 0x5ca7) + Math.round(dens() * 7)) >>> 0), dap = isDap(), n = Math.min((MAXP / 2) | 0, Math.round(AW * AD * dens())); np = 0;
    const push = (x, y, z, rt) => { PXa[np] = x; PYa[np] = y; PZa[np] = z; PR[np] = rt; PG[np] = 0; np++; };
    for (let i = 0; i < n; i++) { const x = r() * AW, y = r() * AD, g = terr(x, y), s = surf(x, y, dap);
      if (dap) push(x, y, g + Math.max(0, s) + 0.2 * r.g(), 1);
      else if (s > 0 && r() > (hitSp ? 0.2 : 0.3)) { push(x, y, g + s - 0.15 + 0.08 * r.g(), 1); if (r() < 0.45) push(x, y, g + 0.05 * r.g(), 2); }
      else push(x, y, g + 0.05 * r.g(), 1); }
  }
  // хоосон нүдийг 8 хөршийн дунджаар давтан нөхнө (хялбар интерполяц)
  function fillG(a, nx, ny, bad) {
    const m = new Uint8Array(nx * ny), add = []; let left = 0; for (let i = 0; i < a.length; i++) if (bad(a[i])) { m[i] = 1; left++; }
    for (let pass = 0; pass < 300 && left; pass++) { add.length = 0;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (!m[k]) continue; let s = 0, n = 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < nx && jj < ny && !m[jj * nx + ii]) { s += a[jj * nx + ii]; n++; } }
        if (n) add.push(k, s / n); }
      if (!add.length) break; for (let t = 0; t < add.length; t += 2) { a[add[t]] = add[t + 1]; m[add[t]] = 0; left--; } }
    if (left) for (let i = 0; i < a.length; i++) if (m[i]) a[i] = 0;
  }
  /* ---- газрын шүүлтүүр (8 м блокийн минимум → 2 давталт) → DTM; DSM — нүдний хамгийн өндөр цэг ---- */
  function grids() {
    const res = resM(), nx = Math.round(AW / res), ny = Math.round(AD / res), nc = nx * ny, B = 8, bx = Math.ceil(AW / B), by = Math.ceil(AD / B), bm = new Float32Array(bx * by).fill(1e9);
    gR = res; gX = nx; gY = ny;
    for (let i = 0; i < np; i++) { const k = Math.min(by - 1, (PYa[i] / B) | 0) * bx + Math.min(bx - 1, (PXa[i] / B) | 0); if (PZa[i] < bm[k]) bm[k] = PZa[i]; }
    fillG(bm, bx, by, (v) => v > 1e8);
    const z0 = (x, y) => { const fx = clamp(x / B - 0.5, 0, bx - 1), fy = clamp(y / B - 0.5, 0, by - 1), i = Math.min(bx - 2, fx | 0), j = Math.min(by - 2, fy | 0), u = fx - i, v = fy - j;
      return lerp(lerp(bm[j * bx + i], bm[j * bx + i + 1], u), lerp(bm[(j + 1) * bx + i], bm[(j + 1) * bx + i + 1], u), v); };
    let dt = null, ng = 0, emp = 0;
    for (let it = 0; it < 2; it++) { const d2 = new Float32Array(nc), cn = new Uint16Array(nc), thr = it ? 0.4 : 1.0; ng = 0; emp = 0;
      for (let i = 0; i < np; i++) { const c = ci(PXa[i], PYa[i]), g = PZa[i] - (dt ? dt[c] : z0(PXa[i], PYa[i])) < thr; PG[i] = g ? 1 : 0; if (g) { d2[c] += PZa[i]; cn[c]++; ng++; } }
      for (let c = 0; c < nc; c++) { if (cn[c]) d2[c] /= cn[c]; else { d2[c] = NaN; emp++; } } fillG(d2, nx, ny, (v) => v !== v); dt = d2; }
    const ds = new Float32Array(nc).fill(-1e9); for (let i = 0; i < np; i++) { const c = ci(PXa[i], PYa[i]); if (PZa[i] > ds[c]) ds[c] = PZa[i]; } fillG(ds, nx, ny, (v) => v < -1e8);
    let se = 0, sb = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = dt[j * nx + i] - terr((i + 0.5) * res, (j + 0.5) * res); se += e * e; sb += e; }
    GR = { res, nx, ny, dt, ds, chm: null, ng, emp: emp / nc, rmse: Math.sqrt(se / nc), bias: sb / nc, mx: 0, cc: 0 }; rid = rcx.createImageData(nx, ny);
  }
  function chmB() {
    const { nx, ny, dt, ds } = GR, n = nx * ny, c0 = new Float32Array(n); for (let k = 0; k < n; k++) c0[k] = Math.max(0, ds[k] - dt[k]);
    let ch = c0; if (P.sm) { ch = new Float32Array(n); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let s = 0, ws = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const q = (2 - Math.abs(di)) * (2 - Math.abs(dj)); s += c0[jj * nx + ii] * q; ws += q; }
      ch[j * nx + i] = s / ws; } }
    let mx = 0, cv = 0; for (let k = 0; k < n; k++) { if (ch[k] > mx) mx = ch[k]; if (ch[k] > 2) cv++; } GR.chm = ch; GR.raw = c0; GR.mx = mx; GR.cc = cv / n;
  }
  /* ---- локал максимум: тогтмол эсвэл хувьсах цонх w = 2.51503 + 0.00901·h² (Popescu & Wynne 2004) ---- */
  function itd() {
    const { res, nx, ny, chm, raw } = GR, hm = hmin(), wk = winK(), OF = new Map(); det = [];
    // цонхны радиусыг ¼ нүдээр квантлана; хамгийн багадаа 8 хөрш
    const off = (q) => { if (!OF.has(q)) { const o = [], rd = Math.max(1.5, q / 4), n = Math.ceil(rd); for (let dj = -n; dj <= n; dj++) for (let di = -n; di <= n; di++) if ((di || dj) && di * di + dj * dj <= rd * rd) o.push(di, dj); OF.set(q, o); } return OF.get(q); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, h = chm[k]; if (h < hm) continue;
      const o = off(clamp(Math.round((wk === "var" ? 2.51503 + 0.00901 * h * h : +wk) / 2 / res * 4), 4, 48)); let mx = true;
      for (let t = 0; t < o.length; t += 2) { const ii = i + o[t], jj = j + o[t + 1]; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const q = jj * nx + ii, v = chm[q]; if (v > h || (v === h && q < k)) { mx = false; break; } }
      if (!mx || det.length >= NMK) continue; let hr = 0; // байршлыг гөлгөр CHM-ээс, өндрийг түүхий CHM-ийн 3×3-ын максимумаас
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < nx && jj < ny) hr = Math.max(hr, raw[jj * nx + ii]); }
      det.push({ x: (i + 0.5) * res, y: (j + 0.5) * res, h: hr }); }
  }
  /* ---- хээрийн тулгалт: хамгийн ойрыг шунахай хосолно (зай ≤ max(1.5, 0.6·r_титэм + 0.5) м, |ΔH| ≤ max(2 м, 30 %)) ---- */
  function validate() {
    const hm = hmin(), cand = [], mD = new Int32Array(det.length).fill(-1), mT = new Int32Array(tr.length).fill(-1);
    det.forEach((d, a) => { const bx = clamp((d.x / BC) | 0, 0, NBX - 1), by = clamp((d.y / BC) | 0, 0, NBY - 1);
      for (let j = Math.max(0, by - 1); j <= Math.min(NBY - 1, by + 1); j++) for (let i = Math.max(0, bx - 1); i <= Math.min(NBX - 1, bx + 1); i++) for (const k of BK[j * NBX + i]) {
        const t = tr[k], dd = Math.hypot(d.x - t.x, d.y - t.y); if (t.hf >= hm && dd <= Math.max(1.5, 0.6 * t.cr + 0.5) && Math.abs(d.h - t.hf) <= Math.max(2, 0.3 * t.hf)) cand.push([dd, a, k]); } });
    cand.sort((p, q) => p[0] - q[0]); for (const [, a, k] of cand) if (mD[a] < 0 && mT[k] < 0) { mD[a] = k; mT[k] = a; }
    let nF = 0, tp = 0, nd = 0, dTp = 0, nu = 0, uTp = 0, se = 0, sb = 0, sh = 0; const pairs = [];
    tr.forEach((t, k) => { if (t.hf < hm) return; nF++; const hit = mT[k] >= 0; if (t.u) { nu++; if (hit) uTp++; } else { nd++; if (hit) dTp++; }
      if (hit) { tp++; const e = det[mT[k]].h - t.hf; se += e * e; sb += e; sh += t.hf; pairs.push([t.hf, det[mT[k]].h]); } });
    const rc = tp / Math.max(1, nF), pr = tp / Math.max(1, det.length), rmse = tp ? Math.sqrt(se / tp) : NaN;
    val = { tp, fn: nF - tp, fp: det.length - tp, nF, rc, pr, f1: rc + pr > 0 ? 2 * rc * pr / (rc + pr) : 0, bias: tp ? sb / tp : NaN, rmse, rp: tp ? rmse / (sh / tp) * 100 : NaN, dR: dTp / Math.max(1, nd), uR: uTp / Math.max(1, nu), pairs, mD, mT, hm };
  }
  /* ---- ABA (Næsset 2002): талбай бүрийн нормчилсон өндрийн h95, бүрхэц CC → эзэлхүүн; OLS, LOOCV ---- */
  const feats = (q, m) => m === "pow" ? [1, Math.log(q.h95), Math.log(q.cc)] : [1, q.h95], yv = (q, m) => m === "pow" ? Math.log(Math.max(1, q.v)) : q.v;
  function ols(rows, m) {
    const k = m === "pow" ? 3 : 2, A = Array.from({ length: k }, () => new Array(k).fill(0)), b = new Array(k).fill(0);
    for (const q of rows) { const f = feats(q, m), y = yv(q, m); for (let i = 0; i < k; i++) { b[i] += f[i] * y; for (let j = 0; j < k; j++) A[i][j] += f[i] * f[j]; } }
    for (let i = 1; i < k; i++) A[i][i] += 1e-9; const beta = solve(A, b, k).map((v) => fin(v)); let sse = 0;
    for (const q of rows) { const f = feats(q, m); let yh = 0; for (let i = 0; i < k; i++) yh += beta[i] * f[i]; sse += (yv(q, m) - yh) ** 2; }
    return { beta, k, m, cf: m === "pow" ? Math.exp(sse / Math.max(1, rows.length - k) / 2) : 1 };
  }
  const pred = (fm, q) => { const f = feats(q, fm.m); let y = 0; for (let i = 0; i < fm.k; i++) y += fm.beta[i] * f[i]; return fin(fm.m === "pow" ? Math.exp(clamp(y, -20, 20)) * fm.cf : y); };
  function abaFit() {
    const hs = Array.from({ length: NPL }, () => []), n1 = new Float64Array(NPL), V = new Float64Array(NPL), pk = (x, y) => Math.min(NPZ - 1, (y / PS) | 0) * NPX + Math.min(NPX - 1, (x / PS) | 0);
    for (const t of tr) if (t.d >= 7) V[pk(t.x, t.y)] += t.v / (PS * PS / 1e4);
    for (let i = 0; i < np; i++) { if (PR[i] !== 1) continue; const k = pk(PXa[i], PYa[i]), hn = PZa[i] - GR.dt[ci(PXa[i], PYa[i])]; n1[k]++; if (hn > 2) hs[k].push(hn); }
    const rows = hs.map((h, k) => { h.sort((a, b) => a - b); return { k, v: V[k], h95: Math.max(2, h.length ? h[Math.round(0.95 * (h.length - 1))] : 2), cc: clamp(h.length / Math.max(1, n1[k]), 0.01, 1), vp: 0 }; });
    const m = P.model === "lin" ? "lin" : "pow", fm = ols(rows, m), vm = mean(rows.map((q) => q.v)); let ss = 0, st = 0, sc = 0;
    for (const q of rows) { q.vp = pred(fm, q); ss += (q.v - q.vp) ** 2; st += (q.v - vm) ** 2; sc += (q.v - pred(ols(rows.filter((o) => o !== q), m), q)) ** 2; }
    const rmse = Math.sqrt(ss / NPL); aba = { m, fm, rows, vm, r2: 1 - ss / (st || 1), rmse, rp: rmse / (vm || 1) * 100, cv: Math.sqrt(sc / NPL) / (vm || 1) * 100 };
  }
  function pipeline(st) { st = clamp(st | 0, 0, 6); det = []; val = null; aba = null; GR = null; np = 0; if (st >= 1) scan(); if (st >= 2) grids(); if (st >= 3) chmB(); if (st >= 4) itd(); if (st >= 5) validate(); if (st >= 6) abaFit(); stage = st; runSig = sigNow(); }

  /* ---- 3D шинэчлэл ---- */
  function setTrees() { for (let k = 0; k < NTM; k++) { const t = tr[k]; if (!t) { FO.hide(k); continue; } FO.set(k, wx(t.x), wy(terr(t.x, t.y)), wz(t.y), t.h * S, t.cr * S, t.sp, t.u ? cUnd : t.sp ? cDec : cCon); } FO.done(); }
  function setPts() {
    nDisp = 0; if (stage < 1 || !np) { PC.p.geometry.setDrawRange(0, 0); return; }
    const st = Math.max(1, Math.ceil(np / NDISP)), idx = []; for (let i = 0; i < np && idx.length < NDISP; i += st) idx.push(i); idx.sort((a, b) => PXa[a] - PXa[b]);
    const cls = disp() === "class" && stage >= 2;
    idx.forEach((i, q) => { const x = PXa[i], y = PYa[i], c = cls ? (PG[i] ? cGnd : cVeg) : palH(clamp((PZa[i] - terr(x, y)) / 30, 0, 1));
      PC.a[q * 3] = wx(x); PC.a[q * 3 + 1] = wy(PZa[i]) + 0.01; PC.a[q * 3 + 2] = wz(y); dX[q] = x; PC.c[q * 3] = c.r; PC.c[q * 3 + 1] = c.g; PC.c[q * 3 + 2] = c.b; });
    nDisp = idx.length; PC.upd(); PC.p.geometry.setDrawRange(0, fly >= 0 ? 0 : nDisp);
  }
  function setGround() {
    const md = disp(), pa = GM.g.attributes.position, g = GR;
    for (let j = 0; j <= AD; j++) for (let k = 0; k <= AW; k++) { const v = j * (AW + 1) + k, tz = terr(k, j); let y = tz, c = cSoil;
      if (g && (md === "dtm" || (md === "chm" && g.chm))) { const q = ci(Math.min(AW - 0.01, k), Math.min(AD - 0.01, j));
        if (md === "dtm") { y = g.dt[q]; c = palE(clamp(0.5 + (g.dt[q] - tz) / 2, 0, 1)); } else { y = g.dt[q] + g.chm[q]; c = palC(clamp(g.chm[q] / 30, 0, 1)); } }
      pa.setY(v, wy(y)); GM.setV(v, c); }
    pa.needsUpdate = true; GM.g.computeVertexNormals(); GM.upd();
    for (let q = 0; q < LGN; q++) lgA[q * 3 + 1] = wy(terr(lgM[q * 2], lgM[q * 2 + 1])) + 0.015; lgG.attributes.position.needsUpdate = true;
    FO.tr.visible = FO.co.visible = FO.br.visible = md === "forest"; PC.p.visible = md === "cloud" || md === "class"; MK.visible = md === "forest" || md === "chm";
  }
  function setMarks() {
    let m = 0; const sz = 0.05;
    if (stage >= 4 && GR) det.forEach((d, a) => { if (m >= NMK) return; put(MK, m, wx(d.x), wy(GR.dt[ci(d.x, d.y)] + d.h) + 0.06, wz(d.y), sz, sz * 1.4, sz); MK.setColorAt(m++, val ? (val.mD[a] >= 0 ? cTP : cFP) : cDet); });
    if (val) tr.forEach((t, k) => { if (t.hf < val.hm || val.mT[k] >= 0 || m >= NMK + NTM) return; put(MK, m, wx(t.x), wy(terr(t.x, t.y) + t.h) + 0.06, wz(t.y), sz * 0.8, sz * 1.1, sz * 0.8); MK.setColorAt(m++, cFN); });
    for (; m < NMK + NTM; m++) hide(MK, m); imDone(MK);
  }
  function paintR() {
    if (!GR || !rid) return; const { nx, ny, dt, chm, res } = GR, d = rid.data, lu = chm ? LUC : LUE;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, t = chm ? clamp(chm[k] / 30, 0, 1) : clamp(0.5 + (dt[k] - terr((i + 0.5) * res, (j + 0.5) * res)) / 2, 0, 1), q = Math.round(t * 63) * 3, o = k * 4;
      d[o] = lu[q]; d[o + 1] = lu[q + 1]; d[o + 2] = lu[q + 2]; d[o + 3] = 255; }
    rcx.putImageData(rid, 0, 0);
  }
  function refresh() { setPts(); setGround(); setMarks(); paintR(); setChart(); dirty = true; }
  function finishFly() { if (fly < 0) return; fly = -1; fan.visible = false; plane.position.set(wx(-10), 3.9, 0); PC.p.geometry.setDrawRange(0, nDisp); dirty = true; }

  /* ---- самбар: растер (CHM / DTM-ийн алдаа), орой, тор, үзүүлэлт ---- */
  function drawP() {
    scr.set((c, W, H) => {
      const SL = ["скан хийгээгүй", "цэгэн үүл", "DTM ба алдааны зураг", "CHM = DSM − DTM", "локал максимум", "хээрийн тулгалт", "ABA регресс"];
      txt(c, `${isDap() ? "Фотограмметр (DAP)" : "Агаарын LiDAR (ALS)"} — ${SL[clamp(stage, 0, 6)]}`, 20, 30, { f: F(24, 800), mw: W - 40 });
      const x0 = 20, y0 = 62, rw = 500, rh = 300, k = rw / AW; c.fillStyle = "#111827"; c.fillRect(x0, y0, rw, rh);
      if (GR) { c.imageSmoothingEnabled = false; c.drawImage(rcv, 0, 0, GR.nx, GR.ny, x0, y0, rw, rh); c.imageSmoothingEnabled = true; }
      else if (np) { const st = Math.max(1, Math.ceil(np / 5000)); for (let i = 0; i < np; i += st) { c.fillStyle = PR[i] === 2 ? "#f59e0b" : "#38bdf8"; c.fillRect(x0 + PXa[i] * k, y0 + PYa[i] * k, 2, 2); } }
      else txt(c, "«Нислэг» товчоор скан хийнэ үү", x0 + rw / 2, y0 + rh / 2, { a: "center", f: F(22, 700), c: "#64748b" });
      c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 1.5;
      for (let i = 0; i <= NPX; i++) { c.beginPath(); c.moveTo(x0 + i * PS * k, y0); c.lineTo(x0 + i * PS * k, y0 + rh); c.stroke(); }
      for (let j = 0; j <= NPZ; j++) { c.beginPath(); c.moveTo(x0, y0 + j * PS * k); c.lineTo(x0 + rw, y0 + j * PS * k); c.stroke(); }
      if (stage >= 4) det.forEach((d, a) => { c.fillStyle = val ? (val.mD[a] >= 0 ? "#22c55e" : "#ef4444") : "#38bdf8"; c.beginPath(); c.arc(x0 + d.x * k, y0 + d.y * k, 2.6, 0, TAU); c.fill(); });
      if (val) { c.strokeStyle = "#facc15"; tr.forEach((t, q) => { if (t.hf >= val.hm && val.mT[q] < 0) { c.beginPath(); c.arc(x0 + t.x * k, y0 + t.y * k, 3.4, 0, TAU); c.stroke(); } }); }
      const ly = y0 + rh + 22;
      if (GR) { const lu = GR.chm ? LUC : LUE; for (let i = 0; i < 64; i++) { c.fillStyle = `rgb(${lu[i * 3]},${lu[i * 3 + 1]},${lu[i * 3 + 2]})`; c.fillRect(x0 + i * 4, ly - 8, 4, 16); }
        txt(c, GR.chm ? "CHM: 0 … 30 м" : "DTM − үнэн: −1 … +1 м", x0 + 270, ly, { f: F(18, 600), c: "#cbd5e1", mw: 230 }); }
      if (val) [["● зөв (TP)", "#22c55e"], ["● хуурамч (FP)", "#ef4444"], ["○ алгассан (FN)", "#facc15"]].forEach(([s, cl], i) => txt(c, s, x0 + i * 170, ly + 36, { f: F(18, 700), c: cl, mw: 165 }));
      else if (stage >= 4) txt(c, "● илрүүлсэн орой", x0, ly + 36, { f: F(18, 700), c: "#38bdf8" });
      const NT = [];
      if (val) NT.push(`Давамгай давхарга ${pc0(val.dR)} · доод давхарга ${pc0(val.uR)}`, `Commission ${val.fp} · omission ${val.fn} · F = ${nf(val.f1, 2)}`);
      if (aba) { const b = aba.fm.beta; NT.push(aba.m === "pow" ? `V̂ = e^${nf(b[0], 2)} · h95^${nf(b[1], 2)} · CC^${nf(b[2], 2)} · ${nf(aba.fm.cf, 3)}` : `V̂ = ${nf(b[0], 1)} + ${nf(b[1], 2)} · h95`, `R² ${nf(aba.r2, 3)} · RMSE ${nf(aba.rp, 1)} % · LOOCV ${nf(aba.cv, 1)} %`); }
      if (!NT.length) NT.push("1 Нислэг → 2 DTM → 3 CHM → 4 Мод илрүүлэх", "→ 5 Хээрийн тулгалт → 6 ABA регресс");
      NT.slice(0, 5).forEach((s, i) => txt(c, s, x0, ly + 84 + i * 44, { f: F(20, 600), c: "#e2e8f0", mw: rw }));
      const KV = [["Мэдрэгч", isDap() ? "DAP, гадаргуу" : "ALS, олон ойлт"], ["Импульсийн нягт", nf(dens(), 0) + " /м²"], ["Нийт цэг", np ? grp(np) : "—"]];
      if (GR) KV.push(["Газрын цэг", nf(GR.ng / (AW * AD), 2) + " /м²"], ["Хоосон нүд (DTM)", pc0(GR.emp)], ["DTM RMSE / bias", `${nf(GR.rmse, 2)} / ${nf(GR.bias, 2)} м`]);
      if (GR?.chm) KV.push(["CHM max / бүрхэц", `${nf(GR.mx, 1)} м / ${pc0(GR.cc)}`]);
      if (stage >= 4) KV.push(["Илрүүлсэн орой", `${grp(det.length)} (${winTxt()})`]);
      if (val) KV.push(["Хээрийн мод h ≥ h_min", grp(val.nF)], ["r / p / F", `${nf(val.rc, 2)} / ${nf(val.pr, 2)} / ${nf(val.f1, 2)}`], ["ΔH bias / RMSE", `${nf(val.bias, 2)} / ${nf(val.rmse, 2)} м`]);
      if (aba) KV.push(["ABA R² / RMSE%", `${nf(aba.r2, 3)} / ${nf(aba.rp, 1)} %`], ["LOOCV RMSE%", nf(aba.cv, 1) + " %"]);
      KV.forEach(([a, b], i) => { const y = 82 + i * 46; txt(c, a, 540, y, { f: F(19, 600), c: "#94a3b8", mw: 220 }); txt(c, b, W - 20, y, { a: "right", f: F(21, 800), mw: 220 }); });
    });
  }
  const line11 = (m) => { const o = []; for (let i = 0; i <= 40; i++) o.push([m * i / 40, m * i / 40]); return o; };
  function setChart() {
    if (aba) { if (chartK !== "aba") { X.chartCfg({ x: "Хээрийн эзэлхүүн V, м³/га", y: "LiDAR-аар таамагласан V̂, м³/га", type: "scatter", series: [{ n: "Дээжийн талбай", c: "#2563eb" }, { n: "1:1", c: "#94a3b8" }] }); chartK = "aba"; }
      X.plotSet(0, aba.rows.map((q) => [q.v, q.vp])); X.plotSet(1, line11(Math.max(10, ...aba.rows.map((q) => Math.max(q.v, q.vp))))); return; }
    if (chartK !== "val") { X.chartCfg({ x: "Хээрийн өндөр H (Vertex), м", y: "LiDAR-ын өндөр (CHM-ийн орой), м", type: "scatter", series: [{ n: "Тохирсон мод", c: "#16a34a" }, { n: "1:1", c: "#94a3b8" }] }); chartK = "val"; }
    X.plotSet(0, val ? val.pairs : []); X.plotSet(1, val ? line11(32) : []);
  }
  function report() {
    let pts = 0, s = "";
    if (val) { pts += (val.f1 >= 0.8 ? 30 : val.f1 >= 0.65 ? 18 : 6) + (Math.abs(val.bias) <= 1 && val.rmse <= 1.5 ? 20 : val.rmse <= 2.5 ? 10 : 0);
      s += `<b>Мод тус бүрийн илрүүлэлт</b> (цонх ${winTxt()}, h<sub>min</sub> ${nf(hmin(), 0)} м): TP ${val.tp}, FP ${val.fp} (хэт хуваалт), FN ${val.fn} (дутуу хуваалт, далдлагдсан) → r = ${nf(val.rc, 2)}, p = ${nf(val.pr, 2)}, <b>F = ${nf(val.f1, 2)}</b>; давамгай давхаргын ${pc0(val.dR)}, доод давхаргын ${pc0(val.uR)}-ийг илрүүлэв.<br>` +
        `<b>Өндөр</b> (n = ${val.tp}): bias = ${nf(val.bias, 2)} м, RMSE = ${nf(val.rmse, 2)} м (${nf(val.rp, 1)} %)${val.bias < -0.3 ? " — импульс оройг алгасдаг тул LiDAR өндрийг дутуу үнэлнэ (нягт бага, гөлгөржүүлэлт, DAP-д илүү)" : ""}.<br>`; }
    if (aba) { pts += (aba.r2 >= 0.8 ? 25 : aba.r2 >= 0.6 ? 12 : 0) + (aba.cv <= 30 ? 25 : aba.cv <= 40 ? 12 : 0);
      s += `<b>ABA</b> (${aba.m === "pow" ? "ln V = b₀ + b₁ ln h95 + b₂ ln CC" : "V = b₀ + b₁·h95"}, n = ${NPL} талбай): R² = ${nf(aba.r2, 3)}, RMSE = ${nf(aba.rmse, 1)} м³/га (${nf(aba.rp, 1)} %), LOOCV RMSE = <b>${nf(aba.cv, 1)} %</b>; дундаж ${nf(aba.vm, 0)} м³/га.<br>`; }
    X.result(s + `${GR ? `DTM RMSE = ${nf(GR.rmse, 2)} м (газрын цэг ${nf(GR.ng / (AW * AD), 2)}/м²). ` : ""}Зорилт (сургалтын): F ≥ 0.8, |bias| ≤ 1 м, RMSE ≤ 1.5 м, R² ≥ 0.8, LOOCV ≤ 30 %.<br><b>Оноо: ${pts}/${aba ? 100 : 50}</b>`);
  }
  function rowFor(k) {
    if (k === "fly") X.row(["Скан", cfgT(), "—", `${grp(np)} цэг`, "—", isDap() ? "зөвхөн гадаргуу" : "1-р ба сүүлийн ойлт"]);
    else if (k === "dtm") X.row(["DTM", cfgT(), `${nf(GR.res, 1)} м нүд`, `газар ${nf(GR.ng / (AW * AD), 2)}/м²`, `RMSE ${nf(GR.rmse, 2)} м`, `хоосон нүд ${pc0(GR.emp)}`]);
    else if (k === "chm") X.row(["CHM", cfgT(), P.sm ? "Гаусс 3×3" : "гөлгөржүүлээгүй", `max ${nf(GR.mx, 1)} м`, "—", `бүрхэц ${pc0(GR.cc)}`]);
    else if (k === "itd") X.row(["Локал максимум", cfgT(), `цонх ${winTxt()}, h ≥ ${nf(hmin(), 0)} м`, `${det.length} орой`, "—", "—"]);
    else if (k === "val") X.row(["Тулгалт", cfgT(), `цонх ${winTxt()}`, `F ${nf(val.f1, 2)} (r ${nf(val.rc, 2)}, p ${nf(val.pr, 2)})`, `ΔH ${nf(val.bias, 2)} / ${nf(val.rmse, 2)} м`, `доод давхарга ${pc0(val.uR)}`]);
    else if (k === "aba") X.row(["ABA", cfgT(), aba.m === "pow" ? "ln V ~ ln h95 + ln CC" : "V ~ h95", `R² ${nf(aba.r2, 3)}`, `RMSE ${nf(aba.rp, 1)} %`, `LOOCV ${nf(aba.cv, 1)} %`]);
  }

  return {
    title: "Агаарын LiDAR ба фотограмметр: DTM, CHM, мод тус бүрийн илрүүлэлт, эзэлхүүний ABA регресс",
    goal: "Агаарын <b>LiDAR</b> (олон ойлт) эсвэл <b>фотограмметрийн (DAP)</b> цэгэн үүлээс газрын цэгийг шүүж <b>DTM</b>-ийг байгуулан нарийвчлалыг үнэлэх; <b>CHM = DSM − DTM</b> растераас <b>локал максимум</b>ын цонхоор мод тус бүрийг илрүүлж цонх ↔ титмийн диаметр, хэт ба дутуу хуваалтыг шинжлэх; хээрийн хэмжилттэй тулгаж <b>r, p, F</b>, өндрийн <b>bias, RMSE</b>-г тооцох; 15 дээжийн талбайн <b>h95</b> ба бүрхэцээс эзэлхүүний <b>ABA регресс</b> (R², RMSE%, LOOCV) байгуулах.",
    kit: ["Агаарын LiDAR (олон ойлттой, GNSS/IMU) эсвэл метрийн камертай дрон (DAP)", "LAS 1.4 цэгэн үүл боловсруулах GIS программ", "GNSS RTK хүлээн авагч (талбайн төв, модны байрлал)", "Vertex хипсометр, хөндлөн хэмжигч (DBH)", "20 × 20 м хээрийн дээжийн 15 талбай"],
    theory: "<p><b>Цэгэн үүл:</b> ALS-ийн импульс титэмд ойж (1-р ойлт), хэсэг нь цоорхойгоор газарт хүрнэ (сүүлийн ойлт); DAP нь зургийн тааруулалтаар зөвхөн харагдах гадаргууг өгдөг тул газрын цэг зөвхөн нээлттэй цоорхойд гарна. Ангилал — ASPRS LAS 1.4 (2 — газар, 3–5 — ургамал). Нягтын түвшин: USGS Lidar Base Specification QL2 ≥ 2, QL1 ≥ 8 цэг/м².</p>" +
      "<p><b>Газрын шүүлтүүр:</b> 8 м блокийн хамгийн нам цэгээс анхдагч гадаргуу z₀ → |z − z₀| ≤ 1 м цэгийг газар гэж үзэж DTM₁, дараа нь |z − DTM₁| ≤ 0.4 м (прогрессив морфологийн шүүлтүүрийн хялбаршуулсан хэлбэр, Zhang 2003); хоосон нүдийг хөршийн дунджаар нөхнө. Нарийвчлал RMSE<sub>z</sub> = √(Σ(z<sub>DTM</sub> − z)²/n) (ASPRS Positional Accuracy Standards, NVA/VVA).</p>" +
      "<p><b>CHM = DSM − DTM</b> (DSM — нүдний хамгийн өндөр цэг); Гауссын 3×3 шүүлтүүр хуурамч оройг багасгана. <b>Локал максимум:</b> CHM ≥ h<sub>min</sub> нүд цонх доторх хамгийн өндөр бол орой; хувьсах цонх w = 2.51503 + 0.00901·h² м (Popescu & Wynne 2004). Жижиг цонх — нэг титэмд олон орой (хэт хуваалт, FP), том цонх — зэргэлдээ модыг нийлүүлнэ (дутуу хуваалт, FN).</p>" +
      "<p><b>Тулгалт:</b> r = TP/(TP + FN), p = TP/(TP + FP), F = 2rp/(r + p); ΔH = H<sub>LiDAR</sub> − H<sub>хээр</sub>, bias = ΔH̄, RMSE = √(ΣΔH²/n). <b>ABA (Næsset 2002):</b> талбайн 1-р ойлтын нормчилсон өндрийн h95 ба бүрхэц CC (> 2 м) → V = b₀ + b₁·h95 эсвэл ln V = b₀ + b₁ ln h95 + b₂ ln CC (буцаахад exp(s²/2) засвар); RMSE% = RMSE/V̄·100, LOOCV — нэгийг үлдээх хөндлөн шалгалт. Тоон утгууд — сургалтынх.</p>",
    safety: "Нислэгийг ИНЕГ-ын зөвшөөрөлтэй, хүн амын дээгүүр биш гүйцэтгэнэ; лазерын нүдний аюулгүй байдлын ангилал (IEC 60825-1), нүдний аюулгүй зай (NOHD)-г шалгана. Хээрийн тулгалтад хоёроос доошгүй хүн, холбоо, GNSS-тэй явна; хатсан мод, унасан гуалин, эгц налуу, хачиг, түймрийн аюулаас болгоомжилно.",
    steps: ["Агаарын скан хийж цэгэн үүл авна (мэдрэгч, нягт)", "Газрын цэгийг шүүж DTM байгуулж, алдааг үнэлнэ", "DSM − DTM → CHM растер байгуулна", "Локал максимумаар мод бүрийг илрүүлнэ (цонх, h_min)", "Хээрийн хэмжилттэй тулгаж r, p, F, өндрийн алдааг тооцно", "15 талбайн h95, бүрхэцээс эзэлхүүний ABA регресс байгуулна"],
    params: [
      { k: "sensor", n: "Мэдрэгч", opts: [["als", "Агаарын LiDAR (олон ойлт)"], ["dap", "Фотограмметр (DAP, зургийн тааруулалт)"]], v: "als" },
      { k: "dens", n: "Импульсийн нягт", u: "цэг/м²", min: 1, max: 20, step: 1, v: 6 },
      { k: "res", n: "Растерын нүд", opts: [["0.5", "0.5 м"], ["1", "1 м"], ["2", "2 м"]], v: "1" },
      { k: "sm", n: "CHM-ийг гөлгөржүүлэх (Гаусс 3×3)", bool: true, v: true },
      { k: "win", n: "Локал максимумын цонх", opts: [["var", "Хувьсах (Popescu–Wynne)"], ["3", "3 м тогтмол"], ["5", "5 м тогтмол"], ["7", "7 м тогтмол"]], v: "var" },
      { k: "hmin", n: "Модны доод өндөр h_min", u: "м", min: 2, max: 12, step: 1, v: 5 },
      { k: "model", n: "ABA загвар", opts: [["pow", "ln V = b₀ + b₁ ln h95 + b₂ ln CC"], ["lin", "V = b₀ + b₁·h95"]], v: "pow" },
      { k: "disp", n: "3D харагдац", opts: [["forest", "Ой ба илрүүлсэн оройнууд"], ["cloud", "Цэгэн үүл (өндрөөр)"], ["class", "Ангилал: газар / ургамал"], ["dtm", "DTM ба түүний алдаа"], ["chm", "CHM гадаргуу (DSM − DTM)"]], v: "forest" },
    ],
    actions: [{ k: "fly", n: "Нислэг: скан хийх", icon: "play", pri: true }, { k: "dtm", n: "Газрын шүүлтүүр → DTM", icon: "zap" }, { k: "chm", n: "CHM байгуулах", icon: "eye" },
      { k: "itd", n: "Мод илрүүлэх", icon: "search" }, { k: "val", n: "Хээрийн тулгалт", icon: "check" }, { k: "aba", n: "ABA регресс", icon: "tag" }, { k: "new", n: "Шинэ ойн хэсэг", icon: "shuffle" }],
    chart: { x: "Хээрийн өндөр H (Vertex), м", y: "LiDAR-ын өндөр (CHM-ийн орой), м", type: "scatter", series: [{ n: "Тохирсон мод", c: "#16a34a" }, { n: "1:1", c: "#94a3b8" }] },
    cols: ["Алхам", "Мэдрэгч, нягт", "Тохиргоо", "Үр дүн", "Алдаа", "Тайлбар"],
    view: { pos: [-0.2, 9.6, 12.6], target: [-0.2, 0.9, 0] },
    reset() { seed = newSeed(); fly = 0; finishFly(); genStand(); setTrees(); pipeline(0); X.clearRows(); X.result(null); refresh(); },
    onParam(k) {
      if (k === "disp") { setPts(); setGround(); return; }
      const from = { sensor: 1, dens: 1, res: 2, sm: 3, win: 4, hmin: 4, model: 6 }[k];
      if (from && stage >= from) { finishFly(); pipeline(stage); refresh(); if (val || aba) report(); }
      dirty = true;
    },
    onAction(k) {
      if (k === "new") { seed = (seed * 22695477 + 1) >>> 0; finishFly(); genStand(); setTrees(); pipeline(0); X.result(null); refresh(); return; }
      if (k === "fly") { finishFly(); pipeline(1); fly = 0; fan.visible = true; X.setParam("disp", "cloud"); refresh(); X.step(0); rowFor("fly"); return; }
      const need = { dtm: 2, chm: 3, itd: 4, val: 5, aba: 6 }[k]; if (!need) return;
      finishFly(); if (stage < need || runSig !== sigNow()) pipeline(need);
      X.setParam("disp", { dtm: "dtm", chm: "chm", itd: "chm", val: "forest", aba: "forest" }[k]); refresh();
      for (let i = 0; i < need; i++) X.step(i); rowFor(k);
      if (k === "val" || k === "aba") report(); else X.note(k === "dtm" ? `DTM: RMSE ${nf(GR.rmse, 2)} м` : k === "chm" ? `CHM: max ${nf(GR.mx, 1)} м` : `${det.length} орой илрүүлэв`);
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (fly >= 0) { fly = Math.min(1, fly + dt / 3.5); const xp = fly * AW, px = wx(xp); plane.position.set(px, 3.9, 0);
        fanA[0] = px; fanA[1] = 3.8; fanA[2] = 0; fanA[3] = px; fanA[4] = wy(terr(xp, 0)); fanA[5] = wz(0); fanA[6] = px; fanA[7] = wy(terr(xp, AD)); fanA[8] = wz(AD); fanG.attributes.position.needsUpdate = true;
        let lo = 0, hi = nDisp; while (lo < hi) { const m = (lo + hi) >> 1; if (dX[m] <= xp) lo = m + 1; else hi = m; } PC.p.geometry.setDrawRange(0, lo);
        if (fly >= 1) finishFly(); }
      else plane.position.y = 3.9 + 0.04 * Math.sin(t * 1.3);
      if (dirty && g10(dt)) { dirty = false; drawP(); }
    },
    read() {
      const r = [["Цэгийн нягт", nf(dens(), 0), "имп/м²"], ["Нийт цэг", np ? grp(np) : "—"]];
      if (GR) r.push(["DTM RMSE", nf(GR.rmse, 2), "м"]); if (stage >= 4) r.push(["Илрүүлсэн орой", grp(det.length)]);
      if (val) r.push(["F-оноо", nf(val.f1, 2)], ["Өндрийн RMSE", nf(val.rmse, 2), "м"]); if (aba) r.push(["ABA R²", nf(aba.r2, 3)], ["LOOCV RMSE", nf(aba.cv, 1), "%"]);
      return r;
    },
    busy: () => fly >= 0,
    snap: () => ({ seed, stage }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (+s.seed >>> 0) || seed, st = num(s.stage, 0, 6, 0) | 0; let ch = false;
      if (sd !== seed) { seed = sd; genStand(); setTrees(); ch = true; }
      if (ch || st !== stage || runSig !== sigNow()) { finishFly(); pipeline(st); refresh(); if (val || aba) report(); else X.result(null); }
    },
    dispose() { PC.tex.dispose(); },
  };
};

/* ======================= monitor — байнгын дээжийн талбай: дахин хэмжилт, эрүүл мэнд, чиг хандлага ======================= */
M.monitor = (X) => {
  const P = X.p, NMX = 260, PL = 50, AHA = PL * PL / 1e4, S = 0.12, CX0 = -2.4, CMAX = 8;
  const SPN = ["Шинэс", "Хус", "Нарс"], G0 = [0.28, 0.22, 0.3], SUS = [1, 0.6, 0.8], KIND = [0, 1, 0];
  const CLS = ["0 (0–10 %)", "1 (11–25 %)", "2 (26–60 %)", "3 (61–99 %)", "4 (хатсан)"], CC = ["#16a34a", "#84cc16", "#facc15", "#f97316", "#78716c"], WHI = [1, 0.75, 0.4, 0.1, 0];
  const sp = new Int8Array(NMX), px = new Float32Array(NMX), pz = new Float32Array(NMX), D = new Float32Array(NMX), Do = new Float32Array(NMX), D1 = new Float32Array(NMX), st = new Int8Array(NMX), df = new Float32Array(NMX), dfo = new Float32Array(NMX), died = new Int8Array(NMX), born = new Int8Array(NMX);
  let seed = 1, nT = 0, cyc = -1, hist = [], walk = null, qa = [], trend = null, dirty = true;
  const g10 = gate(8), cls5 = (d, s) => s ? 4 : d <= 10 ? 0 : d <= 25 ? 1 : d <= 60 ? 2 : d < 100 ? 3 : 4;

  /* ---- 3D: талбай, булангийн шон, хил, төвийн гадас, мод, хэмжигч, тэмдэг ---- */
  const W = PL * S; X.add(X.box(W + 0.6, 0.1, W + 0.6, "#5d6b3a", { r: 0.95 }), CX0, 0, 0);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => X.add(X.cyl(0.03, 0.03, 0.4, "#f43f5e"), CX0 + a * W / 2, 0.1, b * W / 2));
  X.add(X.cyl(0.02, 0.02, 0.3, "#f8fafc"), CX0, 0.1, 0);
  const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1].map((v, i) => i % 3 === 1 ? 0.12 : v * W / 2 + (i % 3 === 0 ? CX0 : 0))), 3));
  const loop = new T.LineLoop(lg, new T.LineBasicMaterial({ color: X.col("#fef08a"), toneMapped: false })); X.g.add(loop);
  const FO = forest(X, NMX), cCls = CC.map((h) => X.col(h)), cTr = X.col("#5b3a24"), cSnag = X.col("#9ca3af"), _c = X.col("#000000").clone();
  const crew = person(X, "#2563eb"); crew.scale.setScalar(0.3); X.add(crew, CX0 - W / 2 - 0.3, 0.1, W / 2);
  const mark = new T.Mesh((() => { const g = new T.TorusGeometry(0.16, 0.02, 6, 24); g.rotateX(Math.PI / 2); return g; })(), new T.MeshBasicMaterial({ color: X.col("#22d3ee"), toneMapped: false })); mark.visible = false; X.g.add(mark);
  const B = board(X, 4.4, 3.4, 0.5); X.add(B.g, 4.9, 0, -0.6, -0.32); const scr = B.scr;
  X.label(`Байнгын талбай 50 × 50 м (${AHA} га)`, [CX0, 0.5, -W / 2 - 0.3]);

  const ht = (s, d) => s === 1 ? 1.3 + d * d / (1.4 + 0.2 * d) ** 2 : 1.3 + d * d / (1.6 + 0.18 * d) ** 2;
  function paintTree(i) { if (st[i] < 0) { FO.hide(i); return; } const s = sp[i], d = Do[i] || D[i], h = ht(s, d) * S;
    if (st[i] === 1) { FO.set(i, px[i], 0.1, pz[i], h * 0.8, 0.02, 2, null, cSnag); return; }
    const k = cls5(dfo[i], 0); _c.copy(cCls[k]); FO.set(i, px[i], 0.1, pz[i], h, (0.5 + 0.07 * d) * S * (1 - 0.45 * df[i] / 100), KIND[s], _c, cTr); }
  function paintAll() { for (let i = 0; i < NMX; i++) paintTree(i); FO.done(); }
  function establish() {
    const r = rng(seed); st.fill(-1); nT = 0; hist = []; qa = []; trend = null; cyc = -1; walk = null; mark.visible = false;
    const n = clamp(r.po(640 * AHA), 100, 200);
    for (let k = 0; k < n; k++) { const i = nT++, u = r(); sp[i] = u < 0.7 ? 0 : u < 0.95 ? 1 : 2; px[i] = CX0 + (r() - 0.5) * W * 0.96; pz[i] = (r() - 0.5) * W * 0.96;
      D[i] = sp[i] === 1 ? 8 + r() * 17 : 10 + r() * 30; st[i] = 0; df[i] = clamp(10 + 8 * r.g(), 0, 60); died[i] = -1; born[i] = 0; }
    X.clearRows(); X.plotClear(); measureCycle(true);
  }
  const stress = (c, s) => { const I = clamp(+P.inten || 0, 0, 2), sc = P.scen;
    if (sc === "drought") return (c === 2 || c === 3 ? 30 : 3) * I * SUS[s]; if (sc === "poll") return 6 * I * c * SUS[s]; if (sc === "pest") return (c === 2 ? 50 : c === 3 ? 15 : 0) * I * (s === 0 ? 1 : 0.2); return 0; };
  // нэг мөчлөг (Δ жил): ургалт, навчгүйдэл, үхэл, нөхөн ургалт → ажиглалт (хэмжилтийн алдаа, ажиглагчийн хазайлт)
  function measureCycle(first) {
    const c = cyc + 1, r = rng((seed + Math.imul(c + 1, 7919)) >>> 0), dt = +P.int || 5, sd = clamp(+P.obs || 0, 0, 20), bias = clamp(+P.bias || 0, -15, 15);
    let ba0 = 0; for (let i = 0; i < nT; i++) if (st[i] === 0) ba0 += Math.PI * D[i] * D[i] / 4e4 / AHA;
    for (let i = 0; i < nT; i++) D1[i] = st[i] === 0 ? Do[i] || D[i] : 0;
    if (!first) {
      for (let i = 0; i < nT; i++) { if (st[i] !== 0) continue; const s = sp[i];
        df[i] = clamp(0.45 * df[i] + 8 + stress(c, s) + 6 * r.g(), 0, 99);
        D[i] += Math.max(0, dt * G0[s] * Math.pow(1 - df[i] / 100, 1.5) * (D[i] / (D[i] + 10)) * (1 - 0.3 * Math.min(1, ba0 / 30)) + 0.05 * r.g());
        const ma = 0.004 + 0.08 * (df[i] / 100) ** 3 + (df[i] > 80 ? 0.1 : 0); if (r() < 1 - (1 - ma) ** dt) { st[i] = 1; died[i] = c; df[i] = 100; } }
      const nin = r.po(dt * AHA * 6 * (1 + Math.max(0, (25 - ba0) / 25))); for (let k = 0; k < nin && nT < NMX; k++) { const i = nT++; sp[i] = r() < 0.6 ? 1 : 0; px[i] = CX0 + (r() - 0.5) * W * 0.96; pz[i] = (r() - 0.5) * W * 0.96; D[i] = 8 + r() * 1.5; st[i] = 0; df[i] = clamp(12 + 6 * r.g(), 0, 50); died[i] = -1; born[i] = c; } }
    for (let i = 0; i < nT; i++) { if (st[i] < 0) continue; Do[i] = Math.round((D[i] + 0.15 * r.g()) * 10) / 10; dfo[i] = st[i] === 1 ? 100 : clamp(Math.round((df[i] + bias + sd * r.g()) / 5) * 5, 0, 95); }
    cyc = c; X.step(first ? 0 : 1);
    // үзүүлэлт
    let nL = 0, ba = 0, n0 = 0, nS = 0, baS = 0, baS1 = 0, nIn = 0, sdf = 0, n24 = 0, nC = 0, hi = 0;
    for (let i = 0; i < nT; i++) { if (st[i] < 0) continue; const g = Math.PI * Do[i] * Do[i] / 4e4;
      if (st[i] === 0) { nL++; ba += g; sdf += dfo[i]; if (born[i] === c && !first) nIn++; }
      if (!first && D1[i] > 0) { n0++; if (st[i] === 0) { nS++; baS += g; baS1 += Math.PI * D1[i] * D1[i] / 4e4; } }
      if (st[i] === 0 || died[i] === c) { const k = cls5(dfo[i], st[i] === 1); nC++; if (k >= 2) n24++; hi += WHI[k]; } }
    const h = { c, yr: hist.length ? hist[hist.length - 1].yr + dt : 0, n: nL / AHA, ba: ba / AHA, pai: first ? NaN : (baS - baS1) / AHA / dt, m: first || !n0 ? NaN : (1 - Math.pow(nS / n0, 1 / dt)) * 100,
      rin: first || !nL ? NaN : (1 - Math.pow(1 - nIn / nL, 1 / dt)) * 100, md: nL ? sdf / nL : NaN, s24: nC ? n24 / nC * 100 : 0, hi: nC ? hi / nC * 100 : 0, cnt: [0, 0, 0, 0, 0] };
    for (let i = 0; i < nT; i++) if (st[i] === 0 || (st[i] === 1 && died[i] === c)) h.cnt[cls5(dfo[i], st[i] === 1)]++;
    hist.push(h); X.row([`${c} (${h.yr} он)`, Math.round(h.n), +nf(h.ba, 2), Number.isFinite(h.pai) ? +h.pai.toFixed(3) : "—", Number.isFinite(h.m) ? +nf(h.m, 2) : "—", Number.isFinite(h.rin) ? +nf(h.rin, 2) : "—", +nf(h.md, 1), +nf(h.s24, 1)]);
    X.plot(0, h.yr, h.md); X.plot(1, h.yr, h.s24); if (Number.isFinite(h.m)) X.plot(2, h.yr, h.m); dirty = true;
  }
  function doQA() {
    if (cyc < 0) return; const r = rng((seed ^ 0x9a9a) + cyc * 31 + qa.length), live = []; for (let i = 0; i < nT; i++) if (st[i] === 0) live.push(i);
    const n = Math.max(5, Math.round(live.length * 0.1)); let sd = 0, sa = 0, okD = 0, okF = 0, dd = 0;
    for (let k = 0; k < n; k++) { const i = live[(r() * live.length) | 0], ref = clamp(Math.round((df[i] + 3 * r.g()) / 5) * 5, 0, 95), dref = Math.round((D[i] + 0.1 * r.g()) * 10) / 10;
      const e = dfo[i] - ref; sd += e; sa += Math.abs(e); if (Math.abs(e) <= 10) okF++; if (Math.abs(Do[i] - dref) <= 0.3) okD++; dd += Do[i] - dref; }
    const o = { c: cyc, n, bias: sd / n, mad: sa / n, okF: okF / n * 100, okD: okD / n * 100 }; qa.push(o); X.step(2);
    X.row([`QA (${cyc})`, n, "—", "—", "—", "—", `хаз. ${nf(o.bias, 1)}`, `±10 %: ${nf(o.okF, 0)} %`]);
    X.note(`Давхар үнэлгээ: навчгүйдлийн хазайлт ${nf(o.bias, 1)} %, ±10 %-д ${nf(o.okF, 0)} % (зорилт ≥ 90 %), D ±3 мм-д ${nf(o.okD, 0)} %`, o.okF < 90); dirty = true;
  }
  function doTrend() {
    const xs = hist.map((h) => h.md), ts = hist.map((h) => h.yr), n = xs.length; if (n < 4) { X.note("Чиг хандлагад ≥ 4 мөчлөг хэрэгтэй", true); return; }
    let S0 = 0; const sl = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { S0 += Math.sign(xs[j] - xs[i]); sl.push((xs[j] - xs[i]) / (ts[j] - ts[i])); }
    sl.sort((a, b) => a - b); const sen = sl.length % 2 ? sl[(sl.length - 1) / 2] : (sl[sl.length / 2 - 1] + sl[sl.length / 2]) / 2;
    const vs = n * (n - 1) * (2 * n + 5) / 18, Z = S0 > 0 ? (S0 - 1) / Math.sqrt(vs) : S0 < 0 ? (S0 + 1) / Math.sqrt(vs) : 0, p = 2 * (1 - Phi(Math.abs(Z)));
    trend = { S: S0, Z, p, sen, n }; X.step(3);
    const last = hist[hist.length - 1], q = qa[qa.length - 1], pts = (n >= 5 ? 30 : 15) + (qa.length ? 25 : 0) + 25 + ((P.scen === "none") === (p >= 0.05) ? 20 : 0);
    X.result(`<b>Манн–Кендалл:</b> S = ${S0}, Z = ${nf(Z, 2)}, p = ${nf(p, 3)} → ${p < 0.05 ? `<b>${sen > 0 ? "өсөх" : "буурах"} чиг хандлага статистикийн хувьд ач холбогдолтой</b>` : "ач холбогдолтой чиг хандлага илрээгүй"} (α = 0.05, n = ${n}).<br>` +
      `<b>Сений налуу:</b> ${nf(sen, 2)} %/жил. Сүүлийн мөчлөг: дундаж навчгүйдэл ${nf(last.md, 1)} %, 2–4-р анги ${nf(last.s24, 1)} %, эрүүл мэндийн индекс ${nf(last.hi, 0)}/100, үхэл ${nf(last.m, 2)} %/жил.<br>` +
      `${q ? `Давхар үнэлгээ: хазайлт ${nf(q.bias, 1)} %, ±10 %-д ${nf(q.okF, 0)} % ${q.okF >= 90 ? "✓" : "— ажиглагчийг дахин калибрлана"}.` : "Давхар үнэлгээ (QA) хийгээгүй — ажиглагчийн хазайлт үнэлэгдээгүй."}<br><b>Оноо: ${pts}/100</b>`);
    dirty = true;
  }
  function drawP() {
    const h = hist[hist.length - 1]; if (!h) return;
    scr.set((c, Wc, Hc) => {
      txt(c, `Мөчлөг ${h.c} · ${h.yr}-р жил · Δ = ${+P.int} жил`, 24, 34, { f: F(30, 800), mw: Wc - 48 });
      txt(c, "Титмийн навчгүйдлийн анги (ICP Forests)", 24, 82, { f: F(22, 700), c: "#fbbf24" });
      const tot = h.cnt.reduce((a, b) => a + b, 0) || 1; hbars(c, CLS.map((n, k) => [n, h.cnt[k] / tot * 100, CC[k]]), 24, 100, Wc - 24, 44, 100, " %");
      const L = [["Амьд мод", `${grp(h.n)} /га`], ["G", `${nf(h.ba, 2)} м²/га`], ["PAI (G)", Number.isFinite(h.pai) ? `${nf(h.pai, 3)} м²/га/жил` : "—"], ["Үхэл / нөхөн ургалт", Number.isFinite(h.m) ? `${nf(h.m, 2)} / ${nf(h.rin, 2)} %/жил` : "—"], ["Эрүүл мэндийн индекс", `${nf(h.hi, 0)}/100`]];
      L.forEach(([a, b], i) => { txt(c, a, 24, 345 + i * 44, { f: F(21, 600), c: "#cbd5e1" }); txt(c, b, Wc - 24, 345 + i * 44, { a: "right", f: F(22, 800) }); });
      if (trend) txt(c, `Тренд: Сен ${nf(trend.sen, 2)} %/жил, p = ${nf(trend.p, 3)}`, 24, Hc - 30, { f: F(22, 800), c: trend.p < 0.05 ? "#fca5a5" : "#86efac", mw: Wc - 48 });
      else if (walk) txt(c, `Хэмжиж байна… мод №${walk.k + 1}/${nT}`, 24, Hc - 30, { f: F(22, 700), c: "#22d3ee" });
    });
  }
  const scenN = { none: "стрессгүй", drought: "ган (2–3-р мөчлөг)", poll: "агаарын бохирдол (архаг)", pest: "навч идэгч дэгдэлт (2-р мөчлөг)" };

  return {
    title: "Ойн мониторинг: байнгын дээжийн талбайн дахин хэмжилт, титмийн эрүүл мэнд, чиг хандлага (ICP Forests)",
    goal: "0.25 га байнгын талбайн <b>дугаарласан мод</b> бүрийг 5 эсвэл 10 жил тутам дахин хэмжиж <b>G, PAI</b>, жилийн <b>үхэл ба нөхөн ургалтын хувь</b>-ийг (Sheil 1995) тооцох; титмийн <b>навчгүйдлийг ICP Forests-ийн 0–4 ангиар</b> үнэлж эрүүл мэндийн индекс гаргах; <b>давхар үнэлгээгээр (QA)</b> ажиглагчийн хазайлтыг шалгах; мөчлөгүүдийн дундаж навчгүйдэлд <b>Манн–Кендаллын тест ба Сений налуу</b>-гаар чиг хандлага тогтоох.",
    kit: ["Талбайн булангийн шон, төвийн гадас, GPS", "Модны дугаарын хаяг (хөнгөн цагаан), будаг (1.3 м тэмдэг)", "Диаметрийн π-тууз (0.1 см)", "Дуран, ICP Forests-ийн жишиг зургийн цомог", "Мониторингийн маягт, мэдээллийн сан"],
    theory: "<p><b>Үхэл ба нөхөн ургалт (Sheil, Burslem & Alder 1995):</b> m = 1 − (N<sub>1</sub>/N<sub>0</sub>)<sup>1/Δt</sup>, r = 1 − (1 − N<sub>r</sub>/N<sub>t</sub>)<sup>1/Δt</sup> — хугацааны урттай хамааралгүй жилийн хувь. <b>PAI</b> = (G<sub>амьд үлдсэн, t2</sub> − G<sub>тэдгээр, t1</sub>)/Δt.</p>" +
      "<p><b>Навчгүйдэл (ICP Forests Manual, Part IV):</b> 5 %-ийн алхамтай; анги 0: 0–10 %, 1: 11–25 %, 2: 26–60 %, 3: 61–99 %, 4: хатсан. «Гэмтсэн» мод — 2–4-р анги. Эрүүл мэндийн индекс HI = 100·Σw<sub>k</sub>n<sub>k</sub>/n, w = 1; 0.75; 0.4; 0.1; 0 (сургалтын). Чанарын зорилт (MQO): навчгүйдэл ±10 %-д ≥ 90 %, D ±3 мм (сургалтын).</p>" +
      "<p><b>Манн–Кендалл:</b> S = Σ<sub>i&lt;j</sub> sgn(x<sub>j</sub> − x<sub>i</sub>), Var(S) = n(n − 1)(2n + 5)/18, Z = (S ∓ 1)/√Var, p = 2(1 − Φ(|Z|)). <b>Сений налуу</b> — хос налуунуудын медиан. Загварын коэффициент — сургалтын.</p>",
    safety: "Байнгын талбайд модыг гэмтээхгүй (хаягийг хадаасаар хэт гүн бүү хадах), хатсан, хазайсан модны доор удаан бүү зогс; хачиг, могойноос хамгаалах; салхитай үед титмийн үнэлгээг хойшлуулна (унах мөчир).",
    steps: ["Талбайг байгуулж мод бүрийг дугаарлан анхны хэмжилт (0-р мөчлөг) хийнэ", "Мөчлөг бүрт дахин хэмжиж ургалт, үхэл, нөхөн ургалт, навчгүйдлийг бүртгэнэ", "Давхар үнэлгээгээр (QA) ажиглагчийн хазайлтыг шалгана", "≥ 4 мөчлөгийн дараа Манн–Кендалл ба Сений налуугаар чиг хандлагыг дүгнэнэ"],
    params: [
      { k: "scen", n: "Стрессийн хувилбар", opts: [["drought", "Ган (2–3-р мөчлөг)"], ["none", "Стрессгүй"], ["poll", "Агаарын бохирдол (архаг)"], ["pest", "Навч идэгч дэгдэлт (2-р мөчлөг)"]], v: "drought" },
      { k: "inten", n: "Стрессийн эрчим", min: 0, max: 1.5, step: 0.1, v: 1 },
      { k: "int", n: "Дахин хэмжих давтамж", opts: [["5", "5 жил тутам"], ["10", "10 жил тутам"]], v: "5" },
      { k: "obs", n: "Ажиглагчийн санамсаргүй алдаа (σ)", u: "%", min: 0, max: 15, step: 1, v: 5 },
      { k: "bias", n: "Ажиглагчийн хазайлт", u: "%", min: -10, max: 10, step: 1, v: 0 },
    ],
    actions: [{ k: "meas", n: "Дахин хэмжих (дараагийн мөчлөг)", icon: "play", pri: true }, { k: "all", n: "Бүх мөчлөг (8)", icon: "zap" }, { k: "qa", n: "Давхар үнэлгээ (QA)", icon: "eye" },
      { k: "trend", n: "Чиг хандлага (Манн–Кендалл)", icon: "check" }, { k: "new", n: "Шинэ талбай", icon: "shuffle" }],
    chart: { x: "Жил", y: "%", type: "both", series: [{ n: "Дундаж навчгүйдэл", c: "#f59e0b" }, { n: "2–4-р анги", c: "#ef4444" }, { n: "Үхэл, %/жил", c: "#64748b" }] },
    cols: ["Мөчлөг (он)", "Амьд, мод/га", "G, м²/га", "PAI, м²/га/жил", "Үхэл, %/жил", "Нөхөн ургалт, %/жил", "Навчгүйдэл, %", "2–4 анги, %"],
    view: { pos: [0.7, 7.9, 9.9], target: [0.5, 0.8, 0] },
    reset() { seed = newSeed(); establish(); paintAll(); X.result(null); crew.position.set(CX0 - W / 2 - 0.3, 0.1, W / 2); },
    onParam(k) { if (k === "obs" || k === "bias") X.note("Ажиглагчийн тохиргоо дараагийн хэмжилтээс үйлчилнэ"); else if (cyc > 0) X.note(`Хувилбар: ${scenN[P.scen] || "—"} — дараагийн мөчлөгөөс үйлчилнэ`); dirty = true; },
    onAction(k) {
      if (k === "meas") { if (walk) return; if (cyc >= CMAX) { X.note(`Дээд тал нь ${CMAX} мөчлөг — «Шинэ талбай»`); return; } measureCycle(false); walk = { k: 0, t: 0 }; mark.visible = true; paintAll(); }
      else if (k === "all") { walk = null; mark.visible = false; while (cyc < CMAX) measureCycle(false); paintAll(); }
      else if (k === "qa") doQA();
      else if (k === "trend") doTrend();
      else if (k === "new") { seed = (seed * 1664525 + 1013904223) >>> 0; establish(); paintAll(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (walk) { walk.t += dt; const k = Math.min(nT - 1, (walk.t / 2.6 * nT) | 0); if (k !== walk.k) walk.k = k; mark.position.set(px[k], 0.14, pz[k]); crew.position.set(px[k] - 0.2, 0.1, pz[k] + 0.15);
        if (walk.t >= 2.6) { walk = null; mark.visible = false; } dirty = true; }
      if (dirty && g10(dt)) { dirty = false; drawP(); }
    },
    read() { const h = hist[hist.length - 1]; if (!h) return []; return [["Мөчлөг / он", `${h.c} / ${h.yr}`], ["Амьд мод", grp(h.n), "/га"], ["G", nf(h.ba, 2), "м²/га"], ["Дундаж навчгүйдэл", nf(h.md, 1), "%"], ["2–4-р анги", nf(h.s24, 1), "%"], ["Эрүүл мэндийн индекс", nf(h.hi, 0), "/100"], ["Хувилбар", scenN[P.scen] || "—"]]; },
    busy: () => !!walk,
    snap: () => ({ seed, c: cyc, qa: qa.length, tr: !!trend }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, c = num(s.c, 0, CMAX, 0) | 0;
      if (sd !== seed || c < cyc) { seed = sd; establish(); }
      walk = null; mark.visible = false; while (cyc < c) measureCycle(false);
      const nq = num(s.qa, 0, 20, 0) | 0; while (qa.length < nq) doQA(); if (s.tr && !trend && hist.length >= 4) doTrend(); paintAll(); dirty = true;
    },
    dispose() {},
  };
};

/* ======================= species — модны төрөл тодорхойлох түлхүүр, жилийн цагираг ======================= */
M.species = (X) => {
  const P = X.p, NN = 720, NL = 14, Y1 = 2024, Y0 = 1780, NY = Y1 - Y0 + 1;
  const SPX = [
    { n: "Шинэс", ln: "Larix sibirica", ty: "spur", nc: "#9acd5a", len: 0.28, bark: ["#7a3f2a", "#b8664a", "scale"] },
    { n: "Нарс", ln: "Pinus sylvestris", ty: "f2", nc: "#4e7f5a", len: 0.5, bark: ["#b45f34", "#e0915a", "plate"] },
    { n: "Хуш", ln: "Pinus sibirica", ty: "f5", nc: "#2f5f48", len: 0.78, bark: ["#6b6b66", "#8f8f88", "scale"] },
    { n: "Гацуур", ln: "Picea obovata", ty: "sq", nc: "#2d5a3a", len: 0.2, bark: ["#6e5a4a", "#9a8370", "scale"] },
    { n: "Жодоо", ln: "Abies sibirica", ty: "flat", nc: "#3f7a4a", len: 0.28, bark: ["#8a8f8f", "#c8d0d0", "smooth"] },
    { n: "Хус", ln: "Betula platyphylla", ty: "birch", nc: "#7cbf4a", bark: ["#f1efe9", "#1f1f1f", "lent"] },
    { n: "Улиангар", ln: "Populus tremula", ty: "aspen", nc: "#8fc45a", bark: ["#b9c4a4", "#4b5540", "diam"] },
    { n: "Хайлаас", ln: "Ulmus pumila", ty: "elm", nc: "#5f9a3a", bark: ["#5b4b3f", "#2e2620", "furrow"] },
  ];
  // дихотом түлхүүр: [асуулт, а) [тайлбар, дараах], б) [тайлбар, дараах]]; дараах < 0 → зүйл −(s+1)
  const K = { 1: ["Навч зүү хэлбэртэй (шилмүүс) юу?", ["Тийм — шилмүүст", 2], ["Үгүй — өргөн навчтай", 6]],
    2: ["Шилмүүс богино найлзуур дээр 20–40-өөр баглаа үүсгэж, намар унадаг уу?", ["Тийм — баглаа", -1], ["Үгүй — багц эсвэл ганц", 3]],
    3: ["Шилмүүс бүрээстэй багцад (2 эсвэл 5-аар) байх уу?", ["Тийм — багцтай", 4], ["Үгүй — ганц ганцаар", 5]],
    4: ["Багц дахь шилмүүсний тоо, урт?", ["2 шилмүүс, 4–7 см", -2], ["5 шилмүүс, 6–12 см", -3]],
    5: ["Шилмүүсний хэлбэр ба боргоцой?", ["4 талт, хурц; боргоцой унжсан", -4], ["Хавтгай, мохоо; боргоцой босоо", -5]],
    6: ["Холтос цагаан, хальсалдаг; навч гурвалжин-өндгөн, давхар шүдлэг үү?", ["Тийм", -6], ["Үгүй", 7]],
    7: ["Навч дугуй, иш нь хажуу талаасаа хавтгай (чичирдэг) уу?", ["Тийм — дугуй навч", -7], ["Үгүй — жижиг, суурь тэгш бус", -8]] };
  let seed = 1, perm = [], kk = 0, si = 0, node = 1, path = "", idOk = 0, idN = 0, done = false, dirty = true;
  let ring = null, cored = false, mt = -1, xd = null, fixed = null, aged = null;
  const g10 = gate(8), _e = new T.Euler(), _d = new T.Vector3();

  /* ---- 3D: дээжийн самбар, мөчир, шилмүүс (Instanced), навч, боргоцой, холтос; модны хөндлөн огтлол, өрмийн дээж ---- */
  X.add(X.rbox(5.0, 0.1, 3.2, 0.05, "#f8fafc", { r: 0.7 }), -4.7, 0, -0.2);
  const XA = -6.8, XB = -2.6, YT = 0.35, ZT = 0.2;
  X.add(X.tube([[XA, YT, ZT], [(XA + XB) / 2, YT + 0.04, ZT - 0.05], [XB, YT, ZT + 0.02]], 0.035, "#6b4a2f", { seg: 24 }));
  const ndl = imesh(X, boxG(1, 1, 1), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.7 }), NN); initCol(X, ndl, NN);
  const leafM = new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.6, side: T.DoubleSide }); let leafIM = null;
  const coneM = new T.MeshStandardMaterial({ color: X.col("#8a5a2b"), roughness: 0.8, flatShading: true }); let cones = [];
  const [bcv, bctx] = (() => { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256; return [cv, cv.getContext("2d")]; })();
  const btex = new T.CanvasTexture(bcv); btex.encoding = T.sRGBEncoding; btex.wrapS = T.RepeatWrapping;
  const barkM = new T.MeshStandardMaterial({ color: X.col("#ffffff"), map: btex, roughness: 0.9 }); const bark = new T.Mesh(new T.CylinderGeometry(0.32, 0.34, 1.1, 24), barkM); X.add(bark, -6.3, 0.65, -1.15);
  X.label("Холтосны дээж", [-6.3, 1.4, -1.15]);
  const [dcv, dctx] = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 512; return [cv, cv.getContext("2d")]; })();
  const dtex = new T.CanvasTexture(dcv); dtex.encoding = T.sRGBEncoding;
  const disc = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 0.22, 48), [new T.MeshStandardMaterial({ color: X.col("#6b4a2f"), roughness: 0.9 }), new T.MeshStandardMaterial({ color: X.col("#ffffff"), map: dtex, roughness: 0.8 }), new T.MeshStandardMaterial({ color: X.col("#c9a27a") })]);
  X.add(disc, 0.0, 0.11, 1.3); X.label("Хөндлөн огтлол (диск)", [0.0, 0.6, 1.3]);
  const [ccv, cctx] = (() => { const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 64; return [cv, cv.getContext("2d")]; })();
  const ctex = new T.CanvasTexture(ccv); ctex.encoding = T.sRGBEncoding;
  X.add(X.rbox(5.0, 0.12, 0.6, 0.04, "#475569", { r: 0.5 }), 4.3, 0, 2.0);
  const core = new T.Mesh(new T.BoxGeometry(4.6, 0.07, 0.12), [0, 0, 1, 0, 0, 0].map((k) => k ? new T.MeshStandardMaterial({ color: X.col("#ffffff"), map: ctex, roughness: 0.7 }) : new T.MeshStandardMaterial({ color: X.col("#d6b48a"), roughness: 0.7 })));
  X.add(core, 4.3, 0.155, 2.0); core.visible = false; X.label("Өрмийн дээж (холтос ← → голч)", [4.3, 0.5, 2.0]);
  const hair = X.box(0.02, 0.25, 0.3, "#ef4444", { e: "#ef4444", ei: 0.8 }); hair.visible = false; X.add(hair, 2.0, 0.12, 2.0);
  const B = board(X, 5.2, 3.0, 0.45); X.add(B.g, 3.0, 0, -2.3, -0.1); const scr = B.scr;

  function setN(i, x, y, z, dx, dy, dz, len, w, t) { _d.set(dx, dy, dz).normalize(); _q.setFromUnitVectors(UPV, _d); _m4.compose(_v.set(x, y, z), _q, _s.set(w, len, t)); ndl.setMatrixAt(i, _m4); }
  function mkCone(L, R, hang, x, y, z, cyl) { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12, r = cyl ? R * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 0.35) : R * Math.sin(Math.PI * u) * (1 - 0.35 * u); pts.push(new T.Vector2(Math.max(0.001, r), u * L)); }
    const g = new T.LatheGeometry(pts, 10), m = new T.Mesh(g, coneM); m.position.set(x, y, z); if (hang) m.rotation.z = -Math.PI / 2; X.g.add(m); cones.push(m); }
  function leafGeo(ty) { const sh = new T.Shape(), L = ty === "birch" ? 0.5 : ty === "aspen" ? 0.42 : 0.38, pet = ty === "aspen" ? 0.3 : ty === "birch" ? 0.14 : 0.05, n = 24, pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n, ser = (i % 2 ? 1 : 0.9);
      const w = ty === "birch" ? 0.2 * Math.pow(1 - u, 0.9) * Math.min(1, u * 5) * (1 + 0.6 * (1 - u)) * 0.75 : ty === "aspen" ? 0.21 * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 0.7 : 0.12 * Math.sin(Math.PI * u);
      pts.push([w * ser, pet + u * L]); }
    sh.moveTo(0.008, 0); pts.forEach(([w, y]) => sh.lineTo(w, y)); for (let i = n; i >= 0; i--) { const [w, y] = pts[i]; sh.lineTo(-w * (ty === "elm" ? 0.8 : 1), y - (ty === "elm" && i < 4 ? 0.03 : 0)); } sh.lineTo(-0.008, 0); sh.closePath();
    return new T.ShapeGeometry(sh, 2); }
  function barkTex(s) { const c = bctx, [a, b, k] = s.bark, r = rng(seed ^ 0x6161); c.fillStyle = a; c.fillRect(0, 0, 256, 256);
    if (k === "lent") { c.fillStyle = b; for (let i = 0; i < 60; i++) c.fillRect(r() * 256, r() * 256, 8 + r() * 30, 2 + r() * 3); }
    else if (k === "diam") { c.fillStyle = b; for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 256; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 6, y); c.lineTo(x, y + 8); c.lineTo(x - 6, y); c.fill(); } }
    else if (k === "smooth") { c.fillStyle = b; for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(r() * 256, r() * 256, 3 + r() * 4, 0, TAU); c.fill(); } }
    else { c.strokeStyle = b; c.lineWidth = k === "furrow" ? 6 : 3; for (let i = 0; i < (k === "plate" ? 40 : 70); i++) { const x = r() * 256, y = r() * 256, w = k === "plate" ? 40 : 18; c.strokeRect(x, y, w * (0.6 + r()), w * 0.5 * (0.6 + r())); } }
    btex.needsUpdate = true; }
  function specimen() {
    const s = SPX[si], r = rng((seed ^ 0x4e4e) + kk * 131); let n = 0; for (const m of cones) { X.g.remove(m); m.geometry.dispose(); } cones = [];
    if (leafIM) { X.g.remove(leafIM); leafIM.geometry.dispose(); leafIM.dispose?.(); leafIM = null; }
    const at = (u) => [lerp(XA + 0.3, XB - 0.2, u), YT + 0.03, ZT + 0.02 * Math.sin(u * 6)], c = X.col(s.nc);
    if (s.ty === "spur") for (let k = 0; k < 9; k++) { const [x, y, z] = at((k + 0.5) / 9); for (let j = 0; j < 26 && n < NN; j++) { const a = j / 26 * TAU, e = 0.5 + r() * 0.6; setN(n++, x, y + 0.03, z, Math.cos(a) * Math.sin(e), Math.cos(e) + 0.3, Math.sin(a) * Math.sin(e), s.len * (0.8 + r() * 0.3), 0.012, 0.008); } }
    else if (s.ty === "f2" || s.ty === "f5") { const m = s.ty === "f2" ? 2 : 5, nf0 = s.ty === "f2" ? 26 : 18; for (let k = 0; k < nf0; k++) { const [x, y, z] = at((k + 0.5) / nf0), a = k * 2.4; for (let j = 0; j < m && n < NN; j++) { const sp0 = m === 2 ? (j ? 0.35 : -0.35) : (j - 2) * 0.09; setN(n++, x, y, z, 0.55, Math.cos(a) * 0.6 + sp0, Math.sin(a) * 0.6 + sp0 * 0.5, s.len * (0.9 + r() * 0.2), 0.012, 0.012); } } }
    else if (s.ty === "sq") for (let k = 0; k < 170 && n < NN; k++) { const [x, y, z] = at(k / 170), a = k * 2.4; setN(n++, x, y, z, 0.5, Math.cos(a), Math.sin(a), s.len, 0.016, 0.016); }
    else if (s.ty === "flat") for (let k = 0; k < 130 && n < NN; k++) { const [x, y, z] = at(k / 130), sd = k % 2 ? 1 : -1; setN(n++, x, y, z, 0.35, 0.18, sd, s.len, 0.032, 0.007); }
    else { const geo = leafGeo(s.ty), nl = s.ty === "elm" ? 12 : s.ty === "birch" ? 9 : 8; leafIM = new T.InstancedMesh(geo, leafM, NL); leafIM.frustumCulled = false; X.g.add(leafIM); leafM.color.copy(c);
      for (let k = 0; k < NL; k++) { if (k >= nl) { hide(leafIM, k); continue; } const [x, y, z] = at((k + 0.5) / nl), sd = k % 2 ? 1 : -1; _e.set(-Math.PI / 2 + 0.25, sd * (1.1 + r() * 0.3), 0); _q.setFromEuler(_e); _m4.compose(_v.set(x, y + 0.02, z), _q, _s.set(1, 1, 1)); leafIM.setMatrixAt(k, _m4); }
      leafIM.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < NN; i++) { if (i >= n) hide(ndl, i); else ndl.setColorAt(i, c); } imDone(ndl);
    if (s.ty === "spur") { mkCone(0.24, 0.1, false, XA + 1.1, YT + 0.05, ZT, false); mkCone(0.22, 0.09, false, XA + 2.6, YT + 0.05, ZT, false); }
    else if (s.ty === "f2") mkCone(0.42, 0.15, true, XB - 0.6, YT - 0.02, ZT + 0.25, false);
    else if (s.ty === "f5") mkCone(0.75, 0.3, false, XB - 0.7, YT + 0.04, ZT - 0.5, false);
    else if (s.ty === "sq") mkCone(0.85, 0.16, true, XB - 0.9, YT - 0.02, ZT + 0.4, true);
    else if (s.ty === "flat") mkCone(0.7, 0.17, false, XB - 0.9, YT + 0.04, ZT - 0.2, true);
    barkTex(s); dirty = true;
  }
  function newSpec(k) { kk = k; si = perm[kk % SPX.length]; node = 1; path = ""; done = false; specimen(); setActs(); }
  function setActs() { const q = K[node]; X.act("a", { n: done ? "а) —" : "а) " + q[1][0], disabled: done }); X.act("b", { n: done ? "б) —" : "б) " + q[2][0], disabled: done }); }
  function choose(ch, quiet) {
    if (done) return; const q = K[node], nx = (ch === "a" ? q[1] : q[2])[1]; path += ch;
    if (nx < 0) { done = true; const res = -nx - 1, ok = res === si; idN++; if (ok) idOk++; X.step(0);
      X.row(["Түлхүүр", `Дээж №${kk + 1}`, path.split("").map((c, i) => `${i + 1}${c === "a" ? "а" : "б"}`).join("-"), SPX[res].n, ok ? "зөв ✓" : `буруу ✗ (${SPX[si].n})`]);
      if (!quiet) X.note(ok ? `Зөв: ${SPX[res].n} (${SPX[res].ln})` : `Буруу — ${SPX[si].n} (${SPX[si].ln}) байсан`, !ok); }
    else node = nx; setActs(); dirty = true;
  }
  /* ---- цагираг: мастер хронологи, дээжийн өргөн (нас, уур амьсгал, алга болсон цагираг) ---- */
  function makeRings() {
    const r = rng(seed ^ 0x2a2a), z = new Float32Array(NY); let p = 0; for (let i = 0; i < NY; i++) { p = 0.35 * p + r.g(); z[i] = p; }
    const dr = []; for (let k = 0; k < 5; k++) { const i = 20 + ((r() * (NY - 40)) | 0); z[i] = -2.8; dr.push(i); }
    const A = 110 + ((r() * 100) | 0), yp = Y1 - A + 1, sens = clamp(+P.sens || 0.3, 0.05, 0.6), w = [], yrs = [];
    for (let y = yp; y <= Y1; y++) { const t = y - yp + 1; w.push(Math.max(0.05, (2.2 * Math.exp(-0.025 * t) + 0.6) * (1 + sens * z[y - Y0]) * Math.exp(0.12 * r.g()))); yrs.push(y); }
    let miss = -1; if (P.miss) { let best = 1e9; for (let i = 12; i < w.length - 12; i++) { const zz = z[yrs[i] - Y0]; if (zz < best) { best = zz; miss = i; } } }
    const meas = []; for (let i = w.length - 1; i >= 0; i--) if (i !== miss) meas.push(Math.max(0.02, w[i] + 0.01 * r.g())); // холтосноос голч руу
    const dp = 3 + r() * 9, h13 = 5 + ((r() * 8) | 0);
    ring = { z, w, yrs, yp, A, miss, missY: miss >= 0 ? yrs[miss] : null, meas, dp, h13 }; cored = false; mt = -1; xd = null; fixed = null; aged = null;
    drawDisc(); core.visible = false; hair.visible = false; X.plotClear(); X.plotSet(0, yrs.map((y) => [y, 1 + 0.25 * z[y - Y0]])); dirty = true;
  }
  function drawDisc() {
    const c = dctx, R = ring.w.reduce((a, b) => a + b, 0) + ring.dp, k = 236 / R; c.fillStyle = "#5b3a24"; c.fillRect(0, 0, 512, 512); let rad = R;
    for (let i = ring.w.length - 1; i >= 0; i--) { if (i === ring.miss) continue; c.fillStyle = "#e8c99a"; c.beginPath(); c.arc(256, 256, rad * k, 0, TAU); c.fill(); c.strokeStyle = "#8a5a33"; c.lineWidth = Math.max(1.2, ring.w[i] * k * 0.3); c.beginPath(); c.arc(256, 256, Math.max(0, rad * k - c.lineWidth / 2), 0, TAU); c.stroke(); rad -= ring.w[i]; }
    if (ring.miss >= 0) { let rr0 = R; for (let i = ring.w.length - 1; i > ring.miss; i--) rr0 -= ring.w[i]; c.strokeStyle = "#7a4a2a"; c.lineWidth = 3; c.beginPath(); c.arc(256, 256, rr0 * k, Math.PI * 0.75, Math.PI * 1.25); c.stroke(); }
    c.fillStyle = "#6b3f22"; c.beginPath(); c.arc(256, 256, 4, 0, TAU); c.fill(); c.strokeStyle = "#ef4444"; c.lineWidth = 6; c.beginPath(); c.moveTo(256 + 236, 256); c.lineTo(256 + 236 - 130, 256); c.stroke(); dtex.needsUpdate = true;
  }
  function drawCore(upto) { const c = cctx, m = ring.meas, tot = m.reduce((a, b) => a + b, 0), k = 1000 / Math.max(tot, 1); c.fillStyle = "#d6b48a"; c.fillRect(0, 0, 1024, 64); let x = 12;
    for (let i = 0; i < m.length; i++) { const w = m[i] * k; c.fillStyle = "#ecd2a8"; c.fillRect(x, 0, w * 0.75, 64); c.fillStyle = "#8a5a33"; c.fillRect(x + w * 0.75, 0, Math.max(1, w * 0.25), 64); if (i < upto && i % 10 === 9) { c.fillStyle = "#1d4ed8"; c.fillRect(x + w - 1, 0, 2, 14); } x += w; }
    ctex.needsUpdate = true; }
  // огноолсон цуврал: measured (холтосноос) → оноор; ins — оруулсан алга болсон цагирагийн он (түүнээс хуучин он −1 шилжинэ)
  function dated(ins) { const m = ring.meas, out = []; let y = Y1; for (let i = 0; i < m.length; i++) { if (ins != null && y === ins) { out.push([y, 0]); y--; } out.push([y, m[i]]); y--; } return out.reverse(); }
  function detr(ser) { const n = ser.length, t = ser.map((_, i) => i + 1), fit = new Float64Array(n);
    if (P.detr === "ma31") for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - 15); j <= Math.min(n - 1, i + 15); j++) { s += ser[j][1]; c++; } fit[i] = s / c; }
    else { const f = X.linfit(ser.filter((p) => p[1] > 0).map((p, i) => [t[i], Math.log(p[1])])); for (let i = 0; i < n; i++) fit[i] = f ? Math.exp(f.a * t[i] + f.b) : 1; }
    return ser.map((p, i) => [p[0], p[1] / Math.max(1e-6, fit[i])]); }
  function corr(rw, lag, ya, yb) { let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, n = 0; for (const [y, v] of rw) { const ym = y + lag; if (ym < ya || ym > yb || ym < Y0 || ym > Y1) continue; const m = 1 + 0.25 * ring.z[ym - Y0]; sx += v; sy += m; sxx += v * v; syy += m * m; sxy += v * m; n++; }
    const d = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy)); return n > 5 && d > 0 ? (n * sxy - sx * sy) / d : NaN; }
  function crossdate(ins) { const rw = detr(dated(ins)), ya = rw[0][0], segs = [];
    for (let s = Y1 - 39; s >= ya; s -= 20) { const r0 = corr(rw, 0, s, s + 39); let bl = 0, br = r0; for (let l = -2; l <= 2; l++) { const v = corr(rw, l, s, s + 39); if (v > br + 1e-9) { br = v; bl = l; } } segs.push({ a: s, b: s + 39, r0, bl, br, flag: bl !== 0 || !(r0 > 0.37) }); }
    return { rw, segs, rAll: corr(rw, 0, ya, Y1), first: ya }; }
  function doCore() { if (mt >= 0) return; core.visible = true; hair.visible = true; mt = 0; drawCore(0); X.step(1); }
  function doXD() { if (!cored) { X.note("Эхлээд дээж өрмөдөж хэмжинэ үү", true); return; } xd = crossdate(fixed ? fixed.y : null); X.plotSet(1, xd.rw);
    const bad = xd.segs.filter((s) => s.flag); X.row(["Огноолол", `${ring.meas.length} цагираг`, fixed ? `+1 (${fixed.y})` : "засваргүй", `r = ${nf(xd.rAll, 3)}`, bad.length ? `${bad.length} сегмент тэмдэглэгдэв (${bad.map((s) => s.a + "–" + s.b).join(", ")})` : "бүх сегмент тохирсон ✓"]); X.step(2); dirty = true; }
  function doFix() { if (!xd) { X.note("Эхлээд хөндлөн огноолно уу", true); return; } const bad = xd.segs.filter((s) => s.flag && s.bl !== 0); if (!bad.length) { X.note("Шилжсэн сегмент илрээгүй — алга болсон цагираг алга"); return; }
    const hi = Math.max(...bad.map((s) => s.b)) + 20, lo = Math.max(xd.first + 5, Math.min(...bad.map((s) => s.a))); let best = -2, by = null;
    for (let y = Math.min(Y1 - 2, hi); y >= lo; y--) { const v = crossdate(y).rAll; if (v > best) { best = v; by = y; } }
    fixed = { y: by, r: best }; xd = crossdate(by); X.plotSet(1, xd.rw); X.row(["Засвар", "алга болсон цагираг", `${by} он оруулав`, `r = ${nf(best, 3)}`, ring.missY != null ? (by === ring.missY ? "зөв он ✓" : `үнэн он ${ring.missY}`) : "—"]); X.step(3); dirty = true; }
  function doAge() { if (!cored) { X.note("Эхлээд дээж өрмөдөж хэмжинэ үү", true); return; } const m = ring.meas, inn = m.slice(-5), mw = mean(inn), toP = Math.round(ring.dp / Math.max(0.05, mw)), nR = m.length + (fixed ? 1 : 0), est = nR + toP + (+P.hgt || 8), tru = ring.A + ring.h13;
    aged = { nR, toP, est, tru, mw: mean(m) }; if (!xd) doXD();
    X.row(["Нас", `${nR} цагираг`, `голч хүртэл +${toP}, 1.3 м хүртэл +${+P.hgt}`, `${est} жил`, `үнэн ${tru} жил (${est === tru ? "✓" : nf(est - tru, 0)})`]); X.step(4);
    const okId = idN ? idOk / idN : 0, ptsv = Math.round(okId * 40) + (xd ? 15 : 0) + (ring.miss >= 0 ? (fixed && fixed.y === ring.missY ? 25 : 0) : 25) + (Math.abs(est - tru) <= 3 ? 20 : Math.abs(est - tru) <= 8 ? 10 : 0);
    X.result(`<b>Түлхүүр:</b> ${idOk}/${idN} дээж зөв тодорхойлсон.<br><b>Цагираг:</b> ${nR} цагираг (${fixed ? `${fixed.y} онд алга болсон цагираг оруулсан` : "засваргүй"}), дундаж өргөн ${nf(aged.mw, 2)} мм, мастертай корреляц r = ${nf(xd.rAll, 3)} (${P.detr === "ma31" ? "31 жилийн хөдөлгөөнт дундаж" : "сөрөг экспоненциал"} детренд).<br>` +
      `<b>Нас:</b> ${est} жил (үнэн ${tru}); голч хүртэлх ${toP} цагирагийг дотор талын 5 цагирагийн дундаж өргөнөөр, 1.3 м хүрэх хугацааг ${+P.hgt} жил гэж тооцов.<br><b>Оноо: ${ptsv}/100</b>`); dirty = true; }
  function drawP() {
    scr.set((c, W, H) => { const q = K[node];
      txt(c, `Тодорхойлох түлхүүр · дээж №${kk + 1}`, 24, 32, { f: F(26, 800), mw: W - 48 });
      if (!done) { txt(c, `${node}. ${q[0]}`, 24, 78, { f: F(23, 700), c: "#fde68a", mw: W - 48 }); txt(c, `а) ${q[1][0]}`, 44, 118, { f: F(22, 600), mw: W - 80 }); txt(c, `б) ${q[2][0]}`, 44, 154, { f: F(22, 600), mw: W - 80 }); }
      else { const last = K[node], res = -((path.slice(-1) === "a" ? last[1] : last[2])[1]) - 1; txt(c, `Тодорхойлсон: ${SPX[res].n} (${SPX[res].ln})`, 24, 90, { f: F(26, 800), c: res === si ? "#86efac" : "#fca5a5", mw: W - 48 }); txt(c, res === si ? "Зөв ✓" : `Буруу — ${SPX[si].n}`, 24, 136, { f: F(22, 700), c: "#cbd5e1" }); }
      txt(c, `Зам: ${path ? path.split("").map((ch, i) => `${i + 1}${ch === "a" ? "а" : "б"}`).join(" → ") : "—"} · зөв ${idOk}/${idN}`, 24, 194, { f: F(20, 600), c: "#93c5fd", mw: W - 48 });
      c.fillStyle = "#334155"; c.fillRect(24, 222, W - 48, 3);
      txt(c, "Жилийн цагираг (Pressler өрөм, 1.3 м)", 24, 258, { f: F(24, 800), c: "#fbbf24" });
      const L = [["Хэмжсэн цагираг", cored ? `${ring.meas.length} (${Y1}-аас голч руу)` : mt >= 0 ? `хэмжиж байна… ${mt}` : "—"], ["Мастертай корреляц r", xd ? nf(xd.rAll, 3) : "—"],
        ["Тэмдэглэсэн сегмент", xd ? (xd.segs.filter((s) => s.flag).map((s) => `${s.a}–${s.b} (${s.bl > 0 ? "+" : ""}${s.bl})`).join(", ") || "байхгүй") : "—"], ["Оруулсан цагираг", fixed ? `${fixed.y} он` : "—"], ["Насны үнэлгээ", aged ? `${aged.est} жил` : "—"]];
      L.forEach(([a, b], i) => { txt(c, a, 24, 304 + i * 46, { f: F(21, 600), c: "#cbd5e1", mw: 330 }); txt(c, b, W - 24, 304 + i * 46, { a: "right", f: F(21, 800), mw: W - 380 }); });
    });
  }

  return {
    title: "Модны төрөл ба бүтэц: дихотом тодорхойлох түлхүүр ба жилийн цагирагийн хөндлөн огноолол",
    goal: "Монголын ойн 8 модны зүйлийн 3D дээжийг (шилмүүс/навч, багц, боргоцой, холтос) <b>дихотом түлхүүрээр</b> алхам алхмаар тодорхойлох; Пресслерийн өрмөөр авсан дээжийн <b>цагирагийн өргөнийг</b> хэмжиж <b>мастер хронологитой</b> сегментийн корреляцаар хөндлөн огноолох, <b>алга болсон цагирагийг</b> илрүүлж засах; детренд хийж <b>RWI</b>, модны насыг тогтоох.",
    kit: ["Ургамлын тодорхойлох түлхүүр, гар томруулагч (10×)", "Боргоцой, навчны хадгалсан дээж", "Пресслерийн өрөм (increment borer), дээж хадгалах суваг", "Цагираг хэмжих ширээ (0.01 мм), стерео микроскоп", "Бүс нутгийн мастер хронологи, COFECHA төрлийн программ"],
    theory: "<p><b>Дихотом түлхүүр:</b> алхам бүрт эсрэг тэсрэг хоёр шинж (а/б) — сонголт дараагийн алхам эсвэл зүйл рүү хөтөлнө. Шилмүүст: баглаа (шинэс), 2 ба 5 шилмүүстэй багц (нарс, хуш), ганц 4 талт (гацуур) ба хавтгай (жодоо); навчит: хус, улиангар, хайлаас.</p>" +
      "<p><b>Хөндлөн огноолол:</b> RWI = w/ŵ (детренд: сөрөг экспоненциал ln w = a + bt эсвэл 31 жилийн хөдөлгөөнт дундаж); 40 жилийн сегментийг 20 жилээр давхцуулан мастертай Пирсоны r-ээр харьцуулна, хоцрогдол −2…+2 дээр r их бол огноо шилжсэн; r &lt; 0.37 сул (COFECHA-ийн зарчим). Гангийн жил <b>алга болсон цагираг</b> огноог 1 жилээр шилжүүлнэ.</p>" +
      "<p><b>Нас:</b> T = n<sub>цагираг</sub> + n<sub>голч хүртэл</sub> + n<sub>1.3 м</sub>, n<sub>голч хүртэл</sub> ≈ зай/дотор цагирагийн дундаж өргөн. Цуврал, коэффициент — сургалтын.</p>",
    safety: "Өрмийг модонд перпендикуляр, хоёр гараар эргүүлнэ; өрмийн үзүүр хурц — хамгаалах бүрээстэй зөөнө; нэг модноос 2-оос илүү дээж авахгүй, нүхийг битүүмжилнэ (өвчин, хортон); хадгалсан дээжинд хорт бодис (хадгалалтын) байж болох тул бээлий.",
    steps: ["Дээжийн шинжийг ажиглаж түлхүүрийн алхам бүрт а/б сонгоно", "Модноос өрмийн дээж авч цагирагийн өргөнийг хэмжинэ", "Мастер хронологитой хөндлөн огноолно (сегментийн корреляц)", "Алга болсон цагирагийг илрүүлж оруулна", "Детренд хийж RWI ба модны насыг тогтооно"],
    params: [
      { k: "miss", n: "Ганд алга болсон цагираг байх", bool: true, v: true },
      { k: "sens", n: "Цагирагийн уур амьсгалын мэдрэг чанар", min: 0.1, max: 0.5, step: 0.05, v: 0.3 },
      { k: "detr", n: "Детренд", opts: [["nexp", "Сөрөг экспоненциал"], ["ma31", "31 жилийн хөдөлгөөнт дундаж"]], v: "nexp" },
      { k: "hgt", n: "1.3 м өндөрт хүрэх хугацаа (үнэлгээ)", u: "жил", min: 3, max: 15, step: 1, v: 8 },
    ],
    actions: [{ k: "a", n: "а)", icon: "check", pri: true }, { k: "b", n: "б)", icon: "check" }, { k: "spec", n: "Шинэ дээж", icon: "shuffle" },
      { k: "core", n: "Өрмөдөж цагираг хэмжих", icon: "search" }, { k: "xd", n: "Хөндлөн огноолох", icon: "eye" }, { k: "fix", n: "Алга болсон цагираг оруулах", icon: "plus" }, { k: "age", n: "Детренд ба нас", icon: "timer" }],
    chart: { x: "Он", y: "Цагирагийн индекс (RWI)", type: "line", series: [{ n: "Мастер хронологи", c: "#94a3b8" }, { n: "Дээж (огноолсон)", c: "#b45309" }] },
    cols: ["Ажил", "Дээж", "Зам / үр дүн", "Үзүүлэлт", "Дүгнэлт"],
    view: { pos: [-0.8, 6.4, 8.4], target: [-0.6, 0.4, 0.2] },
    reset() { seed = newSeed(); const r = rng(seed); perm = Array.from({ length: SPX.length }, (_, i) => i); for (let i = perm.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [perm[i], perm[j]] = [perm[j], perm[i]]; }
      idOk = idN = 0; X.clearRows(); X.result(null); newSpec(0); makeRings(); },
    onParam(k) { if (k === "miss" || k === "sens") makeRings(); else if (k === "detr" && xd) { xd = crossdate(fixed ? fixed.y : null); X.plotSet(1, xd.rw); if (aged) doAge(); } dirty = true; },
    onAction(k) {
      if (k === "a" || k === "b") choose(k);
      else if (k === "spec") newSpec(kk + 1);
      else if (k === "core") doCore(); else if (k === "xd") doXD(); else if (k === "fix") doFix(); else if (k === "age") doAge();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); disc.rotation.y = Math.sin(t * 0.2) * 0.15;
      if (mt >= 0) { mt = Math.min(ring.meas.length, mt + dt * 40); const m = ring.meas, tot = m.reduce((a, b) => a + b, 0); let s = 0; for (let i = 0; i < (mt | 0); i++) s += m[i]; hair.position.x = 4.3 - 2.3 + 4.6 * (12 + s / tot * 1000) / 1024;
        if (g10(dt)) { drawCore(mt | 0); dirty = true; } if (mt >= ring.meas.length) { mt = -1; cored = true; hair.visible = false; drawCore(m.length); X.note(`${m.length} цагираг хэмжив`); } return; }
      if (dirty && g10(dt)) { dirty = false; drawP(); }
    },
    read() { return [["Дээж", `№${kk + 1}`], ["Түлхүүрийн алхам", done ? "дууссан" : String(node)], ["Зөв тодорхойлсон", `${idOk}/${idN}`], ["Цагираг", cored ? ring.meas.length : "—"], ["Корреляц r", xd ? nf(xd.rAll, 3) : "—"], ["Нас (үнэлгээ)", aged ? aged.est : "—", "жил"]]; },
    busy: () => mt >= 0,
    snap: () => ({ seed, kk, path, ok: idOk, n: idN, cored: cored || mt >= 0, xd: !!xd, fx: fixed ? fixed.y : null, ag: !!aged }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, k = num(s.kk, 0, 999, 0) | 0, pth = typeof s.path === "string" ? s.path.slice(0, 8).replace(/[^ab]/g, "") : "";
      if (sd !== seed) { seed = sd; const r = rng(seed); perm = Array.from({ length: SPX.length }, (_, i) => i); for (let i = perm.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [perm[i], perm[j]] = [perm[j], perm[i]]; } makeRings(); kk = -1; }
      if (k !== kk || !pth.startsWith(path)) newSpec(k); for (let i = path.length; i < pth.length && !done; i++) choose(pth[i], true);
      idOk = num(s.ok, 0, 999, idOk) | 0; idN = num(s.n, idOk, 999, idN) | 0;
      if (s.cored && !cored) { mt = -1; cored = true; core.visible = true; hair.visible = false; drawCore(ring.meas.length); }
      if (s.xd && !xd) doXD(); const fy = s.fx == null ? null : num(s.fx, Y0, Y1, null); if (fy != null && (!fixed || fixed.y !== fy) && xd) { fixed = { y: fy | 0, r: crossdate(fy | 0).rAll }; xd = crossdate(fixed.y); X.plotSet(1, xd.rw); }
      if (s.ag && !aged) doAge(); setActs(); dirty = true;
    },
    dispose() { for (const m of cones) m.geometry.dispose(); if (leafIM) leafIM.geometry.dispose(); leafM.dispose(); coneM.dispose(); barkM.dispose(); btex.dispose(); dtex.dispose(); ctex.dispose(); },
  };
};

/* ======================= nursery — үржүүлгийн газар: суулгацын өсөлт, чанар, тарих нягт, амьдралт ======================= */
M.nursery = (X) => {
  const P = X.p, NS = 240, TC = 10, TR = 6, PITCH = 0.2, BY = 0.62, NPL = 120, WK = 20;
  // зүйл: Hm — 1 улирлын боломжит өсөлт (см), Rk — RCD (мм), tol — сүүдэрт тэсвэртэй, germ — соёололт; std — [H, RCD] 1+0 ба 2+0 (сургалтын, ГОСТ 3317 маягийн)
  const SPN = { larch: { n: "Шинэс", ln: "Larix sibirica", Hm: 16, Rk: 1.6, tol: 0, germ: 0.75, c: "#8fc45a", std: [[12, 2.5], [18, 3.5]] },
    pine: { n: "Нарс", ln: "Pinus sylvestris", Hm: 7, Rk: 1.3, tol: 0, germ: 0.85, c: "#3f7a4a", std: [[7, 2.0], [12, 3.0]] },
    cedar: { n: "Хуш", ln: "Pinus sibirica", Hm: 5, Rk: 1.4, tol: 1, germ: 0.6, c: "#2f5f48", std: [[5, 2.0], [10, 3.0]] } };
  const sp = () => SPN[P.sp] || SPN.larch, ns = () => P.age === "2" ? 2 : 1;
  const vig = new Float32Array(NS), Hf = new Float32Array(NS), Rf = new Float32Array(NS), al = new Uint8Array(NS), plant = new Int16Array(NPL).fill(-1), surv = new Uint8Array(NPL);
  let seed = 1, stage = 0, wk = 0, grow = false, gr = null, pl = null, sv = null, cmpN = 0, dirty = true;
  const g10 = gate(8);

  /* ---- 3D: хүлэмж, ширээ, контейнерийн тавиур, суулгац, услалтын хошуу, тарих талбай, самбар ---- */
  const BX = -4.2; X.add(X.box(5.0, 0.06, 3.0, "#64748b", { m: 0.4, r: 0.5 }), BX, BY - 0.06, 0.2);
  [[-2.4, -1.3], [2.4, -1.3], [-2.4, 1.7], [2.4, 1.7]].forEach(([a, b]) => X.add(X.cyl(0.04, 0.04, BY - 0.06, "#475569", { m: 0.6 }), BX + a, 0, 0.2 + b));
  for (let k = 0; k < 3; k++) { const x = BX - 2.2 + k * 2.2, pts = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; pts.push([x, Math.sin(a) * 2.4, 0.2 - Math.cos(a) * 1.9]); } X.add(X.tube(pts, 0.025, "#cbd5e1", { seg: 24 })); }
  const tray = (tx, tz) => { const g = X.box(TC * PITCH + 0.08, 0.14, TR * PITCH + 0.08, "#1f2937", { r: 0.6 }); X.add(g, tx, BY, tz); };
  const TP = [[-1.15, -0.55], [1.15, -0.55], [-1.15, 0.95], [1.15, 0.95]]; TP.forEach(([a, b]) => tray(BX + a, 0.2 + b));
  const cellX = (i) => { const t = (i / (TC * TR)) | 0, k = i % (TC * TR); return BX + TP[t][0] + ((k % TC) - TC / 2 + 0.5) * PITCH; }, cellZ = (i) => { const t = (i / (TC * TR)) | 0, k = i % (TC * TR); return 0.2 + TP[t][1] + (((k / TC) | 0) - TR / 2 + 0.5) * PITCH; };
  const FO = forest(X, NS), FP = forest(X, NPL);
  const boom = X.box(0.08, 0.06, 3.0, "#0ea5e9", { m: 0.5 }); X.add(boom, BX - 2.4, BY + 0.9, 0.2);
  const WD = pts(X, isLow() ? 120 : 300, 0.05, { op: 0.7 }); for (let i = 0; i < WD.n; i++) { WD.c[i * 3] = 0.55; WD.c[i * 3 + 1] = 0.8; WD.c[i * 3 + 2] = 1; } WD.p.visible = false;
  const SX0 = 0.9, SX1 = 7.6, SZ0 = -1.9, SZ1 = 2.9, site = X.box(SX1 - SX0 + 0.3, 0.1, SZ1 - SZ0 + 0.3, "#8a7a4a", { r: 0.95 }); X.add(site, (SX0 + SX1) / 2, 0, (SZ0 + SZ1) / 2);
  const B = board(X, 4.2, 2.6, 0.9); X.add(B.g, 3.9, 0, -3.0, -0.1); const scr = B.scr;
  X.label("Контейнерийн суулгац", [BX, BY + 1.0, -1.4]); X.label("Ойжуулах талбай", [(SX0 + SX1) / 2, 0.45, SZ1 + 0.1]);
  const cSd = () => X.col(sp().c), cTr = X.col("#7c4a2a"), cDead = X.col("#a16207");

  // хүчин зүйлс → улирлын төгсгөлийн H, RCD (суулгац бүрт lognormal хэлбэлзэл)
  function factors() { const s = sp(), V = clamp(+P.vol || 90, 20, 400), N = clamp(+P.N || 0, 0, 300), sh = clamp(+P.shade || 0, 0, 0.8), d = clamp(+P.dens || 500, 100, 1500);
    const fV = Math.min(1.15, (1 - Math.exp(-V / 90)) / (1 - Math.exp(-150 / 90))), fN = 0.25 + 0.75 * (N / (N + 35)) / 0.74 * (1 - Math.max(0, N - 150) / 250);
    const irr = P.irr === "def" ? [0.65, 0.8, 0.08] : P.irr === "exc" ? [0.85, 0.85, 0.1] : [1, 1, 0.02], fB = s.tol ? 1 - 1.6 * (sh - 0.3) ** 2 + 0.144 : 1 - 0.9 * sh, hA = 1 + 0.6 * sh;
    const fDH = 1 + 0.15 * (d - 400) / 400, fDR = clamp(1 - 0.35 * (d - 400) / 600, 0.45, 1.2), k2 = ns() === 2;
    return { Hp: s.Hm * (k2 ? 2.8 : 1) * fV ** 0.6 * fN * irr[0] * fB * hA * fDH, Rp: s.Rk * (k2 ? 2.3 : 1) * fV ** 0.8 * fN ** 0.8 * irr[1] * fB / (1 + 0.3 * sh) * fDR, pm: irr[2], fV, fN }; }
  function sow() {
    const s = sp(), r = rng(seed), f = factors(); stage = 0; wk = 0; grow = false; gr = pl = sv = null; cmpN = 0; plant.fill(-1);
    for (let i = 0; i < NS; i++) { al[i] = r() < s.germ && r() > f.pm ? 1 : 0; const m = Math.exp(0.22 * r.g()); vig[i] = m; Hf[i] = 1 + f.Hp * m; Rf[i] = 0.5 + f.Rp * Math.pow(m, 0.7) * Math.exp(0.1 * r.g()); }
    X.clearRows(); X.plotClear(); X.result(null); paintN(); for (let k = 0; k < NPL; k++) FP.hide(k); FP.done(); dirty = true;
  }
  const L1 = (u) => 1 / (1 + Math.exp(-9 * (u - 0.45))), Fw = (w) => { const n = ns(); if (n === 1) return L1(w / WK); const s1 = 1 / 2.8; return w <= WK ? s1 * L1(w / WK) : s1 + (1 - s1) * L1((w - WK) / WK); };
  const Hw = (i, w) => 0.8 + (Hf[i] - 0.8) * Fw(w), Rw = (i, w) => 0.3 + (Rf[i] - 0.3) * Fw(w);
  function paintN() { const c = cSd(); for (let i = 0; i < NS; i++) { if (!al[i] || (stage >= 4 && gr && gr.pick.has(i))) { FO.hide(i); continue; } const h = Hw(i, wk); FO.set(i, cellX(i), BY + 0.14, cellZ(i), h * 0.022, 0.012 + h * 0.0024, 0, c, cTr); } FO.done(); }
  function plotWeek() { const hs = []; for (let i = 0; i < NS; i++) if (al[i]) hs.push(Hw(i, wk)); hs.sort((a, b) => a - b); if (!hs.length) return; X.plot(0, wk, mean(hs)); X.plot(1, wk, hs[(hs.length * 0.1) | 0]); X.plot(2, wk, hs[(hs.length * 0.9) | 0]); }
  function grade() {
    const s = sp(), [hm, rm] = s.std[ns() - 1], ids = []; for (let i = 0; i < NS; i++) if (al[i]) ids.push(i);
    let ok = 0; const okSet = new Set(); for (const i of ids) { const sq = Hf[i] / Rf[i]; if (Hf[i] >= hm && Rf[i] >= rm && sq <= 7) { ok++; okSet.add(i); } }
    const r = rng(seed ^ 0x3c3c), smp = []; for (let k = 0; k < 30 && ids.length; k++) smp.push(ids[(r() * ids.length) | 0]);
    const H = mean(smp.map((i) => Hf[i])), R = mean(smp.map((i) => Rf[i])), SQ = mean(smp.map((i) => Hf[i] / Rf[i])), V = clamp(+P.vol || 90, 20, 400);
    const sdw = (i) => 0.0045 * Hf[i] * Rf[i] ** 2, rdw = (i) => 0.0035 * Rf[i] ** 2 * Math.sqrt(Math.min(1.15, (1 - Math.exp(-V / 90)) / 0.811)), dqi = mean(smp.map((i) => (sdw(i) + rdw(i)) / (Hf[i] / Rf[i] + sdw(i) / rdw(i))));
    gr = { H, R, SQ, dqi, ok, n: ids.length, cells: NS, okSet, pick: new Set(), pct: ids.length ? ok / ids.length * 100 : 0, hm, rm, cost: (250 + 1.5 * V) * NS / Math.max(1, ok) };
    stage = 3; X.row(["Ангилалт (n = 30)", +nf(H, 1), +nf(R, 2), +nf(SQ, 2), +nf(dqi, 3), `тэнцсэн ${nf(gr.pct, 0)} %`, `${grp(gr.cost)} ₮/суулгац`]); X.step(2); dirty = true;
  }
  const spacing = () => Math.sqrt(1e4 / clamp(+P.pd || 2500, 500, 8000));
  function doPlant() {
    if (!gr) grade(); const r = rng(seed ^ 0x7777), a = spacing(), vs = clamp(a * 0.55, 0.45, 1.8), nc = Math.max(1, Math.floor((SX1 - SX0) / vs)), nr = Math.max(1, Math.floor((SZ1 - SZ0) / vs)), okL = [...gr.okSet];
    plant.fill(-1); surv.fill(0); let k = 0; gr.pick = new Set();
    for (let j = 0; j < nr && k < NPL; j++) for (let i = 0; i < nc && k < NPL; i++) { if (!okL.length) break; const id = okL[(r() * okL.length) | 0]; plant[k] = id; gr.pick.add(id); FP.set(k, SX0 + (i + 0.5) * vs, 0.1, SZ0 + (j + 0.5) * vs, Hf[id] * 0.022, 0.012 + Hf[id] * 0.0024, 0, cSd(), cTr); k++; }
    for (; k < NPL; k++) FP.hide(k); FP.done(); pl = { n: plant.filter((v) => v >= 0).length, a, dens: +P.pd }; stage = 4; sv = null; paintN();
    X.row(["Тарилт", "—", "—", "—", "—", `${grp(+P.pd)} мод/га`, `${nf(a, 2)} × ${nf(a, 2)} м`]); X.step(3); dirty = true;
  }
  // 3 жилийн амьдралт (логистик): logit p = 1.2 + 0.7(RCD − 3.5) − 0.25(H/D − 6) + талбай + улирал + услалт
  const pS = (id) => { const z = 1.2 + 0.7 * (Rf[id] - 3.5) - 0.25 * (Hf[id] / Rf[id] - 6) + (P.site === "dry" ? -1.3 : 0) + (P.seas === "aut" ? -0.3 : 0) + (P.irr === "exc" ? -0.2 : 0); return 1 / (1 + Math.exp(-z)); };
  function survey() {
    if (!pl) doPlant(); const r = rng(seed ^ 0x5151); let n = 0, s = 0, ps = 0;
    for (let k = 0; k < NPL; k++) { const id = plant[k]; if (id < 0) continue; n++; const p = pS(id); ps += p; surv[k] = r() < p ? 1 : 0; s += surv[k]; }
    // үхсэнийг хүрэн хожуулаар
    const a = spacing(), vs = clamp(a * 0.55, 0.45, 1.8), nc = Math.max(1, Math.floor((SX1 - SX0) / vs));
    for (let k = 0; k < NPL; k++) { const id = plant[k]; if (id < 0) continue; const x = SX0 + ((k % nc) + 0.5) * vs, z = SZ0 + (((k / nc) | 0) + 0.5) * vs; if (surv[k]) FP.set(k, x, 0.1, z, Hf[id] * 0.022 * 1.8, 0.02 + Hf[id] * 0.004, 0, cSd(), cTr); else FP.set(k, x, 0.1, z, 0.06, 0.02, 2, null, cDead); }
    FP.done(); const sr = n ? s / n : 0, est = +P.pd * sr, cost = (+P.pd * (gr.cost + 700) + 150000) / Math.max(1, est);
    sv = { n, s, sr: sr * 100, exp: n ? ps / n * 100 : 0, est, cost }; stage = 5;
    X.row(["3 жилийн тооллого", "—", "—", "—", "—", `амьдралт ${nf(sv.sr, 0)} %`, `${grp(est)} мод/га · ${grp(cost)} ₮/мод`]); X.step(4); conclude(); dirty = true;
  }
  function compare() {
    if (!gr) { X.note("Эхлээд ургуулж ангилна уу", true); return; } let ps = 0, n = 0; for (const id of gr.okSet) { ps += pS(id); n++; } const p = n ? ps / n : 0;
    for (const d of [1500, 2500, 3500, 4500]) { const est = d * p, cost = (d * (gr.cost + 700) + 150000) / Math.max(1, est); X.row(["Нягтын харьцуулалт", "—", "—", "—", "—", `${grp(d)}/га → ${grp(est)}/га`, `${grp(cost)} ₮/мод ${est >= 2000 ? "✓" : "✗"}`]); }
    cmpN++; X.step(5);
  }
  function conclude() {
    const s = sp(), okQ = gr.pct >= 80, okS = sv.est >= 2000 && sv.sr >= 70, pts = (okQ ? 30 : gr.pct >= 60 ? 15 : 0) + (gr.SQ <= 6 ? 15 : 0) + (okS ? 35 : sv.est >= 1500 ? 15 : 0) + (cmpN ? 20 : 0);
    X.result(`<b>Суулгац (${s.n}, ${ns()}+0):</b> H ${nf(gr.H, 1)} см, RCD ${nf(gr.R, 2)} мм, H/D ${nf(gr.SQ, 2)} ${gr.SQ <= 6 ? "(бат бөх ✓)" : "(сунасан — сүүдэр, нягт, илүү N-ийг багасга)"}, Диксоны индекс ${nf(gr.dqi, 3)}; стандартад (H ≥ ${gr.hm} см, RCD ≥ ${gr.rm} мм, H/D ≤ 7) тэнцсэн ${nf(gr.pct, 0)} %.<br>` +
      `<b>Ойжуулалт:</b> ${grp(+P.pd)} мод/га (${nf(pl.a, 2)} × ${nf(pl.a, 2)} м), 3 жилийн амьдралт ${nf(sv.sr, 0)} % (загварын хүлээлт ${nf(sv.exp, 0)} %) → ${grp(sv.est)} мод/га ${okS ? "— амжилттай ✓" : "— шаардлага (≥ 2000/га, ≥ 70 %) хангаагүй ✗"}; нэг тогтсон модны өртөг ${grp(sv.cost)} ₮.<br><b>Оноо: ${pts}/100</b>${cmpN ? "" : " · «Нягтыг харьцуулах»-аар хамгийн хямд хувилбарыг ол."}`);
  }
  function drawP() {
    scr.set((c, W, H) => { const s = sp();
      txt(c, `${s.n} (${s.ln}) · ${ns()}+0 · ${["тариалсан", "ургаж байна", "ургасан", "ангилсан", "тарьсан", "тоолсон"][stage]}`, 22, 34, { f: F(26, 800), mw: W - 44 });
      const live = al.reduce((a, b) => a + b, 0), hs = []; for (let i = 0; i < NS; i++) if (al[i]) hs.push(Hw(i, wk));
      const L = [["Долоо хоног", `${Math.round(wk)} / ${WK * ns()}`], ["Соёолсон, амьд", `${live} / ${NS} үүр (${nf(live / NS * 100, 0)} %)`], ["Дундаж өндөр", hs.length ? `${nf(mean(hs), 1)} см` : "—"]];
      if (gr) L.push(["Стандартад тэнцсэн", `${gr.ok} (${nf(gr.pct, 0)} %)`], ["H/D · Диксон", `${nf(gr.SQ, 2)} · ${nf(gr.dqi, 3)}`]);
      if (sv) L.push(["Амьдралт · тогтсон", `${nf(sv.sr, 0)} % · ${grp(sv.est)}/га`]);
      L.forEach(([a, b], i) => { txt(c, a, 22, 84 + i * 44, { f: F(21, 600), c: "#cbd5e1" }); txt(c, b, W - 22, 84 + i * 44, { a: "right", f: F(22, 800), mw: W - 330 }); });
      if (hs.length) { const x0 = 22, y0 = H - 18, w = W - 44, hh = 120, bins = new Array(12).fill(0), mx = Math.max(...hs, 1); for (const h of hs) bins[Math.min(11, (h / mx * 12) | 0)]++; const bm = Math.max(...bins, 1);
        bins.forEach((b, i) => { c.fillStyle = gr && (i + 0.5) / 12 * mx >= gr.hm ? "#22c55e" : "#64748b"; c.fillRect(x0 + i * w / 12 + 2, y0 - b / bm * hh, w / 12 - 4, b / bm * hh); }); txt(c, `Өндрийн тархалт (0–${nf(mx, 0)} см)`, x0, y0 - hh - 14, { f: F(18, 600), c: "#94a3b8" }); }
    });
  }

  return {
    title: "Ойжуулалт, мод үржүүлэг: контейнерт суулгацын өсөлт, чанарын үзүүлэлт, тарих нягт ба амьдралт",
    goal: "Шинэс, нарс, хушны суулгацыг контейнерт ургуулж <b>савны эзэлхүүн, азотын бордоо, услалт, сүүдэр, тариалалтын нягтын</b> өндөр (H), үндэсний хүзүүний диаметр (<b>RCD</b>)-т үзүүлэх нөлөөг тогтоох; <b>H/D бат бөхийн коэффициент</b> ба <b>Диксоны чанарын индекс</b>-ээр ангилж стандартад тэнцэх хувийг гаргах; тарих нягтыг сонгож <b>3 жилийн амьдралт</b>, га-д тогтсон мод, нэг модны өртгийг тооцох.",
    kit: ["Хүлэмж, контейнерийн тавиур (үүр 40–300 см³)", "Хүлэрт-перлит субстрат, усанд уусдаг NPK бордоо", "Автомат услалтын хошуу, сүүдрийн тор", "Штангенциркуль (0.1 мм), шугам, жин (хуурай жин)", "Суулгацын стандарт (сургалтын), ойжуулалтын бүртгэлийн маягт"],
    theory: "<p><b>Чанарын үзүүлэлт:</b> бат бөхийн коэффициент SQ = H(см)/RCD(мм) — 6-аас бага бол бат бөх; Диксоны индекс DQI = TDW/(H/RCD + SDW/RDW) (Dickson 1960), SDW ≈ k·H·RCD², RDW ≈ k·RCD²·f(V).</p>" +
      "<p><b>Өсөлт:</b> улирлын логистик муруй H(t) = H₀ + (H<sub>к</sub> − H₀)/(1 + e<sup>−9(t/20 − 0.45)</sup>); H<sub>к</sub>, RCD нь савны эзэлхүүн (1 − e<sup>−V/90</sup>), N-ийн хангамж (Михаэлис–Ментен, 150 мг/л-ээс дээш хордлого), услалт, сүүдэр (гэрэлсэг зүйлд сунах), нягтаас (өрсөлдөөн) хамаарна. 2+0 суулгац 2 улирал ургана.</p>" +
      "<p><b>Амьдралт (логистик):</b> logit p = 1.2 + 0.7(RCD − 3.5) − 0.25(SQ − 6) + талбайн чийг + улирал. Тогтсон мод = нягт × амьдралт; өртөг/мод = (нягт·(суулгац + тарих) + талбай бэлтгэх)/тогтсон мод. Шалгуур (≥ 2000/га, ≥ 70 %), коэффициент — сургалтын.</p>",
    safety: "Бордоо, ургамал хамгааллын бодистой бээлий, нүдний шил, амны хаалттай ажиллана; хүлэмжийн халалтад (≥ 35 °C) ус уух, сэрүүцэх; услалтын цахилгаан тоноглолыг усаас хамгаална; тарих ажилд хүрзээр гэмтэхээс сэргийлж гутал, бээлий.",
    steps: ["Зүйл, нас, савны эзэлхүүн, нягт, бордоо, услалт, сүүдрийг тохируулж тариална", "Улирлыг ургуулж өсөлтийн муруйг ажиглана", "30 суулгацын түүврээр H, RCD, H/D, Диксоны индексийг тооцож ангилна", "Тарих нягтыг сонгож талбайд суулгана", "3 жилийн дараах амьдралт, тогтсон мод, өртгийг тооцно", "Нягтын хувилбаруудыг харьцуулна"],
    params: [
      { k: "sp", n: "Модны зүйл", opts: [["larch", "Шинэс (Larix sibirica)"], ["pine", "Нарс (Pinus sylvestris)"], ["cedar", "Хуш (Pinus sibirica)"]], v: "larch" },
      { k: "age", n: "Суулгацын нас", opts: [["2", "2+0 (2 улирал)"], ["1", "1+0 (1 улирал)"]], v: "2" },
      { k: "vol", n: "Контейнерийн үүрний эзэлхүүн", u: "см³", min: 40, max: 300, step: 10, v: 90 },
      { k: "dens", n: "Тавиурын нягт", u: "үүр/м²", min: 200, max: 1000, step: 50, v: 500 },
      { k: "N", n: "Азот (бордоо уусмал)", u: "мг/л", min: 0, max: 250, step: 10, v: 100 },
      { k: "irr", n: "Услалт", opts: [["opt", "Оновчтой"], ["def", "Дутуу (ган)"], ["exc", "Илүүдэл (үндэс ялзрах)"]], v: "opt" },
      { k: "shade", n: "Сүүдрийн тор", min: 0, max: 0.6, step: 0.05, v: 0 },
      { k: "pd", n: "Тарих нягт", u: "мод/га", min: 1000, max: 5000, step: 250, v: 2500 },
      { k: "site", n: "Тарих талбай", opts: [["fresh", "Чийглэг (хойд энгэр)"], ["dry", "Хуурай (ойт хээрийн зах)"]], v: "fresh" },
      { k: "seas", n: "Тарих улирал", opts: [["spr", "Хавар"], ["aut", "Намар"]], v: "spr" },
    ],
    actions: [{ k: "grow", n: "Ургуулах (улирал)", icon: "play", pri: true }, { k: "grade", n: "Ангилах (n = 30)", icon: "search" }, { k: "plant", n: "Талбайд суулгах", icon: "dl" },
      { k: "survey", n: "3 жилийн дараах тооллого", icon: "check" }, { k: "cmp", n: "Нягтыг харьцуулах", icon: "eye" }, { k: "sow", n: "Шинэ багц тариалах", icon: "shuffle" }],
    chart: { x: "Долоо хоног", y: "Өндөр, см", type: "line", series: [{ n: "Дундаж H", c: "#16a34a" }, { n: "10-р перцентиль", c: "#94a3b8" }, { n: "90-р перцентиль", c: "#0ea5e9" }] },
    cols: ["Үе шат", "H, см", "RCD, мм", "H/D", "DQI", "Тэнцсэн / нягт", "Өртөг / үр дүн"],
    view: { pos: [-0.6, 6.0, 9.4], target: [-0.4, 0.8, 0] },
    reset() { seed = newSeed(); sow(); },
    onParam(k) {
      if (["sp", "age", "vol", "dens", "N", "irr", "shade"].includes(k)) { sow(); X.note("Нөхцөл өөрчлөгдсөн тул шинэ багц тариалав"); return; }
      if (k === "pd" && stage >= 4) { const s5 = stage === 5; doPlant(); if (s5) survey(); }
      else if ((k === "site" || k === "seas") && stage === 5) survey();
      dirty = true;
    },
    onAction(k) {
      if (k === "grow") { if (stage >= 2) { X.note("Энэ багц ургаж дууссан — «Ангилах»"); return; } grow = true; stage = 1; WD.p.visible = true; X.step(1); }
      else if (k === "grade") { if (stage < 2) { X.note("Эхлээд улирлыг ургуулна уу", true); return; } grade(); }
      else if (k === "plant") { if (stage < 2) { X.note("Эхлээд ургуулна уу", true); return; } doPlant(); }
      else if (k === "survey") { if (stage < 2) { X.note("Эхлээд ургуулна уу", true); return; } survey(); }
      else if (k === "cmp") compare();
      else if (k === "sow") { seed = (seed * 1664525 + 1013904223) >>> 0; sow(); X.step(0); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (grow) { const w0 = Math.floor(wk); wk = Math.min(WK * ns(), wk + dt * 7); boom.position.x = BX - 2.4 + 4.8 * (0.5 + 0.5 * Math.sin(t * 1.6));
        for (let i = 0; i < WD.n; i++) { let y = WD.a[i * 3 + 1] - dt * 3; if (y < BY + 0.15) { y = BY + 0.85; WD.a[i * 3] = boom.position.x + (Math.sin(i * 12.9 + t) * 0.06); WD.a[i * 3 + 2] = 0.2 + ((i * 0.618) % 1 - 0.5) * 2.8; } WD.a[i * 3 + 1] = y; } WD.upd();
        if (Math.floor(wk) !== w0) { plotWeek(); paintN(); dirty = true; }
        if (wk >= WK * ns()) { grow = false; stage = 2; WD.p.visible = false; paintN(); X.note(`Ургалтын улирал дууслаа: дундаж өндөр ${nf(mean(Array.from(al).map((a, i) => a ? Hf[i] : NaN).filter(Number.isFinite)), 1)} см`); } }
      if (dirty && g10(dt)) { dirty = false; drawP(); }
    },
    read() { const r = [["Долоо хоног", Math.round(wk)], ["Соёололт", nf(al.reduce((a, b) => a + b, 0) / NS * 100, 0), "%"]]; if (gr) r.push(["H / RCD", `${nf(gr.H, 1)} см / ${nf(gr.R, 2)} мм`], ["H/D", nf(gr.SQ, 2)], ["Тэнцсэн", nf(gr.pct, 0), "%"]);
      if (pl) r.push(["Тарих зай", `${nf(pl.a, 2)} × ${nf(pl.a, 2)}`, "м"]); if (sv) r.push(["3 жилийн амьдралт", nf(sv.sr, 0), "%"], ["Тогтсон мод", grp(sv.est), "/га"]); return r; },
    busy: () => grow,
    snap: () => ({ seed, stage, wk: Math.round(wk * 10) / 10, cmp: cmpN }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, st = num(s.stage, 0, 5, 0) | 0, w = num(s.wk, 0, WK * 2, 0);
      if (sd !== seed || st < stage) { seed = sd; sow(); }
      if (st === 1) { stage = 1; grow = true; wk = Math.max(wk, w); WD.p.visible = true; }
      else if (st >= 2 && stage < 2) { grow = false; WD.p.visible = false; wk = WK * ns(); stage = 2; for (let k = 0; k <= wk; k++) { const w0 = wk; wk = k; plotWeek(); wk = w0; } }
      if (st >= 3 && stage < 3) grade(); if (st >= 4 && stage < 4) doPlant(); if (st >= 5 && stage < 5) survey();
      const c = num(s.cmp, 0, 20, 0) | 0; while (cmpN < c && gr) compare(); paintN(); dirty = true;
    },
    dispose() { WD.tex.dispose(); },
  };
};

/* ======================= fire — түймрийн тархалт: Ротермел, эсийн автомат, хамгийн бага хүрэх хугацаа ======================= */
M.fire = (X) => {
  const P = X.p, NX = 120, NZ = 60, NC = NX * NZ, CS = 25, GW = 12.4, GD = 6.2, GX = -1.0, SC = GW / (NX * CS), VEX = 2.2, TMAX = 720, CHA = CS * CS / 1e4;
  // түлшний загвар (Anderson 1982 / Scott–Burgan маягийн, сургалтын): σ 1/фут, br = β/β_op, β, R0 м/мин (Mf 6 %, салхигүй), Mx %, w кг/м², tb мин, waf
  const FM = [
    { n: "Хээрийн өвс (FM1)", c: "#d6c46a", sig: 3500, br: 0.26, be: 0.0011, R0: 0.9, Mx: 12, w: 0.17, tb: 4, waf: 0.5 },
    { n: "Шинэсэн ой, өвслөг (FM2)", c: "#7d9a3e", sig: 2800, br: 0.4, be: 0.006, R0: 0.55, Mx: 15, w: 0.45, tb: 10, waf: 0.4 },
    { n: "Нарсан ойн хог (FM9)", c: "#3f6a3a", sig: 2450, br: 0.8, be: 0.017, R0: 0.22, Mx: 25, w: 0.65, tb: 16, waf: 0.25 },
    { n: "Шилмүүст ой, доод давхарга (FM10)", c: "#21482f", sig: 1980, br: 1.2, be: 0.02, R0: 0.2, Mx: 25, w: 1.4, tb: 24, waf: 0.2 },
    { n: "Сөөг (FM5)", c: "#8f8a3c", sig: 1870, br: 0.65, be: 0.0063, R0: 0.35, Mx: 20, w: 0.6, tb: 8, waf: 0.4 },
  ];
  FM.forEach((f) => { f.C = 7.47 * Math.exp(-0.133 * f.sig ** 0.55); f.B = 0.02526 * f.sig ** 0.54; f.E = 0.715 * Math.exp(-3.59e-4 * f.sig); });
  const WATER = 5, ROCK = 6, BREAK = 7, NBC = { 5: "#3b82f6", 6: "#9ca3af", 7: "#a16207" };
  const fuel = new Uint8Array(NC), el = new Float32Array(NC), Rh = new Float32Array(NC), th = new Float32Array(NC), ec = new Float32Array(NC), ta = new Float32Array(NC), st8 = new Uint8Array(NC);
  const heap = new Int32Array(NC * 17), hk = new Float32Array(NC * 17), done = new Uint8Array(NC), burnL = new Int32Array(NC);
  const NBR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
  let seed = 1, t = 0, run = false, lit = false, runs = 0, ig = -1, nB = 0, maxI = 0, endRow = false, dirty = true, tEnd = 0, repaint = false;
  const g10 = gate(10), low = isLow();

  /* ---- 3D: газрын гадаргуу (оройн өнгө), мод, дөл ба утааны бөөмс, салхины сум, гал тавих тэмдэг, самбар ---- */
  const G = ground(X, NX - 1, NZ - 1, GW, GD, () => 0); X.add(G.mesh, GX, 0.12, 0.3); X.add(X.box(GW + 0.2, 0.12, GD + 0.2, "#3f3a33", { r: 0.9 }), GX, 0, 0.3);
  const NTR = low ? 450 : 900, FO = forest(X, NTR), trC = new Int32Array(NTR).fill(-1), trS = new Int8Array(NTR).fill(-1);
  const FL = pts(X, low ? 600 : 1500, 0.14, { add: true, op: 0.95 }), SM = pts(X, low ? 260 : 600, 0.34, { op: 0.35 }), flA = new Float32Array(FL.n), smA = new Float32Array(SM.n);
  const arrow = new T.Group(); const sh = X.cyl(0.05, 0.05, 1.0, "#e2e8f0"); sh.rotation.z = -Math.PI / 2; sh.position.x = -0.5; arrow.add(sh); const hd = new T.Mesh(new T.ConeGeometry(0.14, 0.32, 12), new T.MeshStandardMaterial({ color: X.col("#38bdf8") })); hd.rotation.z = -Math.PI / 2; hd.position.x = 0.62; arrow.add(hd); X.add(arrow, 6.0, 1.6, -2.0);
  X.label("Салхи", [6.0, 2.1, -2.0]);
  const pin = X.cyl(0.04, 0.04, 0.6, "#ef4444", { e: "#ef4444", ei: 0.8 }); X.g.add(pin);
  const B = board(X, 5.4, 1.5, 1.2); X.add(B.g, 2.8, 0, -3.5); const scr = B.scr;
  const ptr = ptrTrack(X);
  const cF = FM.map((f) => X.col(f.c)), cN = {}; for (const k in NBC) cN[k] = X.col(NBC[k]);
  const cBurn = X.col("#ff5a1a"), cHot = X.col("#ffd166"), cAsh = X.col("#26221f"), cTreeB = X.col("#1c1917"), cTrunk = X.col("#5b3a24"), _c = X.col("#000000").clone();
  const ci = (x, z) => z * NX + x, wxp = (x) => GX - GW / 2 + x * GW / (NX - 1), wzp = (z) => 0.3 - GD / 2 + z * GD / (NZ - 1), wy = (i) => 0.12 + el[i] * SC * VEX;
  X.tag(G.mesh, "Ландшафт — дарж гал тавих цэгээ сонгоно", () => { const h = ptr.hit(G.mesh); if (!h || !h.uv) return; const x = clamp(h.uv.x, 0, 1) * (NX - 1) * CS, z = (1 - clamp(h.uv.y, 0, 1)) * (NZ - 1) * CS;
    X.setParam("ix", Math.round(x / 25) * 25); X.setParam("iz", Math.round(z / 25) * 25); compute(); X.step(0); X.note(`Гал тавих цэг: (${Math.round(x)}; ${Math.round(z)}) м`); });

  function sfield(r, n, sc) { const W = []; for (let k = 0; k < n; k++) { const a = r() * TAU, w = (0.6 + r() * 1.4) * sc; W.push([Math.cos(a) * w, Math.sin(a) * w, r() * TAU, 1 / (k + 1)]); } return (x, z) => { let s = 0, m = 0; for (const q of W) { s += q[3] * Math.sin(q[0] * x + q[1] * z + q[2]); m += q[3]; } return 0.5 + 0.5 * s / m; }; }
  function build() {
    const r = rng(seed), hmax = [0, 120, 300][clamp(+P.relief | 0, 0, 2)], hills = []; for (let k = 0; k < 5; k++) hills.push([r() * NX, r() * NZ, 8 + r() * 18, 0.4 + r() * 0.6]);
    const fA = sfield(r, 4, 0.12), fB = sfield(r, 4, 0.2), lx = 15 + r() * 90, lz = 10 + r() * 40;
    let mx = 1e-9; for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { let e = 0; for (const [hx, hz, rr, a] of hills) e += a * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (2 * rr * rr)); el[ci(x, z)] = e; if (e > mx) mx = e; }
    for (let i = 0; i < NC; i++) { el[i] = el[i] / mx * hmax; const x = i % NX, z = (i / NX) | 0, e = hmax ? el[i] / hmax : fA(x, z), a = fA(x, z), b = fB(x, z), north = z > 0 && z < NZ - 1 ? el[i - NX] - el[i + NX] : 0;
      let f; if (((x - lx) / 9) ** 2 + ((z - lz) / 5) ** 2 < 1) f = WATER; else if (hmax && e > 0.88) f = ROCK; else if (a < 0.38) f = 0; else if (a < 0.45) f = 4; else if (b > 0.6) f = 2; else f = north > 2 || b < 0.4 ? 3 : 1; fuel[i] = f; }
    if (hmax) for (let i = 0; i < NC; i++) if (fuel[i] === WATER) el[i] = Math.min(el[i], hmax * 0.05);
    const pa = G.g.attributes.position; for (let i = 0; i < NC; i++) pa.setY(i, el[i] * SC * VEX); pa.needsUpdate = true; G.g.computeVertexNormals();
    const rt = rng(seed ^ 0x7e7e); let k = 0; for (let tries = 0; tries < NTR * 12 && k < NTR; tries++) { const i = (rt() * NC) | 0; if (fuel[i] < 1 || fuel[i] > 3) continue; trC[k] = i; trS[k] = -1; k++; } for (; k < NTR; k++) trC[k] = -1;
  }
  const breakCol = () => P.fb ? clamp(Math.round(+P.fbx / CS), 1, NX - 3) : -1;
  const eta = (rm) => rm >= 1 ? 0 : Math.max(0, 1 - 2.59 * rm + 5.11 * rm * rm - 3.52 * rm ** 3);
  // эс бүрийн хамгийн их тархалтын хурд, чиглэл, эллипсийн эксцентриситет (Ротермел: салхи + налуу вектор, Андерсон LB)
  function spreadProps() {
    const U = clamp(+P.ws || 0, 0, 20), Mf = clamp(+P.mf || 8, 2, 40), wto = ((+P.wd || 0) + 180) * D2R, wx = Math.sin(wto), wz = -Math.cos(wto), bc = breakCol();
    for (let i = 0; i < NC; i++) { const x = i % NX, z = (i / NX) | 0; let f = fuel[i]; if (bc >= 0 && (x === bc || x === bc + 1) && f < 5) f = BREAK; st8[i] = f;
      if (f >= 5) { Rh[i] = 0; continue; } const F0 = FM[f], dm = eta(Mf / F0.Mx) / Math.max(1e-6, eta(6 / F0.Mx)); if (dm <= 0) { Rh[i] = 0; continue; }
      const um = U * F0.waf * 196.85, pw = um > 0 ? F0.C * um ** F0.B * F0.br ** -F0.E : 0;
      const gx = (el[ci(Math.min(NX - 1, x + 1), z)] - el[ci(Math.max(0, x - 1), z)]) / (2 * CS), gz = (el[ci(x, Math.min(NZ - 1, z + 1))] - el[ci(x, Math.max(0, z - 1))]) / (2 * CS), tn2 = gx * gx + gz * gz, gl = Math.sqrt(tn2) || 1;
      const ps = 5.275 * F0.be ** -0.3 * tn2, vx = pw * wx + ps * gx / gl, vz = pw * wz + ps * gz / gl, pe = Math.hypot(vx, vz);
      const ue = pe > 0 ? (pe * F0.br ** F0.E / F0.C) ** (1 / F0.B) / 88 : 0, lb = clamp(0.936 * Math.exp(0.2566 * ue) + 0.461 * Math.exp(-0.1548 * ue) - 0.397, 1, 8);
      Rh[i] = F0.R0 * dm * (1 + pe); th[i] = Math.atan2(vz, vx); ec[i] = Math.sqrt(Math.max(0, lb * lb - 1)) / lb; }
  }
  const rDir = (i, a) => { const e = ec[i]; return Rh[i] * (1 - e) / Math.max(1e-6, 1 - e * Math.cos(a - th[i])); };
  // Дейкстра (хоёртын овоо): гал тавьсан эсээс бусад эс хүрэх хамгийн бага хугацаа ta (мин)
  function arrival() {
    ta.fill(Infinity); done.fill(0); if (ig < 0 || Rh[ig] <= 0) return; let n = 0;
    const push = (i, k) => { let j = n++; heap[j] = i; hk[j] = k; while (j > 0) { const p = (j - 1) >> 1; if (hk[p] <= hk[j]) break; [heap[p], heap[j]] = [heap[j], heap[p]]; [hk[p], hk[j]] = [hk[j], hk[p]]; j = p; } };
    const pop = () => { const top = heap[0]; n--; heap[0] = heap[n]; hk[0] = hk[n]; let j = 0; for (;;) { const a = 2 * j + 1, b = a + 1; let m = j; if (a < n && hk[a] < hk[m]) m = a; if (b < n && hk[b] < hk[m]) m = b; if (m === j) break; [heap[m], heap[j]] = [heap[j], heap[m]]; [hk[m], hk[j]] = [hk[j], hk[m]]; j = m; } return top; };
    ta[ig] = 0; push(ig, 0);
    while (n > 0) { const i = pop(); if (done[i]) continue; done[i] = 1; const x = i % NX, z = (i / NX) | 0;
      for (const [dx, dz] of NBR) { const x2 = x + dx, z2 = z + dz; if (x2 < 0 || z2 < 0 || x2 >= NX || z2 >= NZ) continue; const j = ci(x2, z2); if (done[j] || Rh[j] <= 0) continue;
        if (Math.abs(dx) + Math.abs(dz) === 3 && (Rh[ci(x + Math.sign(dx) * (Math.abs(dx) > 1 ? 1 : 0), z + Math.sign(dz) * (Math.abs(dz) > 1 ? 1 : 0))] <= 0)) continue;
        const a = Math.atan2(dz, dx), d = Math.hypot(dx * CS, dz * CS, el[j] - el[i]), tt = ta[i] + d * 0.5 * (1 / Math.max(1e-4, rDir(i, a)) + 1 / Math.max(1e-4, rDir(j, a)));
        if (tt < ta[j] && n < heap.length - 1) { ta[j] = tt; push(j, tt); } } }
    tEnd = 0; for (let i = 0; i < NC; i++) if (ta[i] < Infinity) tEnd = Math.max(tEnd, ta[i] + FM[st8[i]].tb);
  }
  const ixz = () => [clamp(Math.round(+P.ix / CS), 0, NX - 1), clamp(Math.round(+P.iz / CS), 0, NZ - 1)];
  function compute() { spreadProps(); const [x, z] = ixz(); ig = ci(x, z); pin.position.set(wxp(x), wy(ig), wzp(z)); arrival(); arrow.rotation.y = -(((+P.wd || 0) + 180) * D2R - Math.PI / 2); arrow.scale.setScalar(0.6 + clamp(+P.ws || 0, 0, 20) / 12); paint(); dirty = true; }
  const iB = (i) => 18000 * FM[Math.min(4, st8[i])].w * Rh[i] / 60, fLen = (I) => 0.0775 * Math.pow(Math.max(0, I), 0.46);
  function stats() { let a = 0, per = 0; for (let i = 0; i < NC; i++) if (ta[i] <= t) { a++; const x = i % NX, z = (i / NX) | 0; if ((x > 0 && ta[i - 1] > t) || (x < NX - 1 && ta[i + 1] > t) || (z > 0 && ta[i - NX] > t) || (z < NZ - 1 && ta[i + NX] > t)) per++; } return { A: a * CHA, per: per * CS }; }
  function paint() {
    nB = 0; for (let i = 0; i < NC; i++) { const f = st8[i]; let c = f < 5 ? cF[f] : cN[f];
      if (lit && ta[i] <= t) { const tb = FM[Math.min(4, f)].tb; if (t < ta[i] + tb) { c = (t - ta[i]) / tb < 0.3 ? cHot : cBurn; if (nB < NC) burnL[nB++] = i; const I = iB(i); if (I > maxI) maxI = I; } else c = cAsh; }
      G.setV(i, c); }
    G.upd(); for (let k = 0; k < NTR; k++) { const i = trC[k]; if (i < 0) { FO.hide(k); continue; } const s = lit && ta[i] <= t ? 1 : 0; if (trS[k] === s) continue; trS[k] = s; const x = i % NX, z = (i / NX) | 0, h = 0.16 + ((k * 37) % 10) * 0.012;
      if (s) FO.set(k, wxp(x) + ((k * 13) % 7 - 3) * 0.008, wy(i), wzp(z), h, 0.01, 2, null, cTreeB); else { _c.copy(cF[st8[i] < 5 ? st8[i] : 1]).multiplyScalar(0.8); FO.set(k, wxp(x) + ((k * 13) % 7 - 3) * 0.008, wy(i), wzp(z), h, 0.045, 0, _c, cTrunk); } }
    FO.done();
  }
  function addRow() { const s = stats(), R0 = ig >= 0 ? Rh[ig] : 0, I0 = ig >= 0 ? iB(ig) : 0;
    X.row([runs, `${+P.ws} м/с, ${+P.wd}°`, +P.mf, ["тэгш", "толгод", "уулархаг"][clamp(+P.relief | 0, 0, 2)], P.fb ? `${+P.fbx} м` : "—", Math.round(t), +nf(s.A, 1), +nf(R0, 2), Math.round(I0), +nf(fLen(I0), 2)]); }
  const cls = (I) => I < 350 ? "гар багажаар унтраах боломжтой" : I < 1700 ? "техник (бульдозер, ус)" : I < 3500 ? "агаараас, шууд довтолгоо хүнд" : "титмийн түймэр, шууд довтолгоо боломжгүй";
  function conclude() {
    const s = stats(), R0 = ig >= 0 ? Rh[ig] : 0, I0 = ig >= 0 ? iB(ig) : 0, crossed = P.fb && (() => { const bc = breakCol(), side = (ig % NX) <= bc; for (let i = 0; i < NC; i++) { const x = i % NX; if (ta[i] <= t && (side ? x > bc + 1 : x < bc)) return true; } return false; })();
    const pts0 = 30 + (runs >= 2 ? 25 : 0) + (runs >= 3 ? 15 : 0) + (P.fb ? (crossed ? 10 : 30) : 0);
    X.result(`<b>${runs}-р гал (${Math.round(t)} мин):</b> шатсан талбай ${nf(s.A, 1)} га, периметр ≈ ${grp(s.per)} м; тавьсан цэгийн толгой хурд ${nf(R0, 2)} м/мин, Байрамын эрчим ${grp(I0)} кВт/м, дөлийн урт ${nf(fLen(I0), 2)} м — ${cls(I0)}; хамгийн их эрчим ${grp(maxI)} кВт/м.<br>` +
      `${P.fb ? (crossed ? "Галын зурвасыг давсан ✗ (зурвас өргөсгөх, урьдчилан шатаах)." : "Галын зурвас тархалтыг зогсоосон ✓.") : "Галын зурвасгүй."} Чийг ${+P.mf} % (FM10-ийн унтрах чийг 25 %).<br><b>Оноо: ${pts0}/100</b>${runs < 3 ? " — салхи, чийг, налуугийн ≥ 3 хувилбарыг харьцуулна уу." : ""}`); X.step(4);
  }
  function drawP() {
    const s = stats(), R0 = ig >= 0 ? Rh[ig] : 0, I0 = ig >= 0 ? iB(ig) : 0;
    scr.set((c, W, H) => { txt(c, `${lit ? `${runs}-р гал · ${Math.floor(t / 60)} ц ${Math.round(t % 60)} мин` : "Гал тавиагүй"} · шатсан ${nf(s.A, 1)} га · периметр ${grp(s.per)} м`, 20, H * 0.24, { f: F(26, 800), mw: W - 40 });
      txt(c, `Толгой хурд ${nf(R0, 2)} м/мин · I = ${grp(I0)} кВт/м · дөл ${nf(fLen(I0), 2)} м · ${ig >= 0 && st8[ig] < 5 ? FM[st8[ig]].n : "түлшгүй эс"}`, 20, H * 0.55, { f: F(22, 600), c: "#fde68a", mw: W - 40 });
      txt(c, `Салхи ${+P.ws} м/с (${+P.wd}°-аас) · чийг ${+P.mf} % · ${cls(I0)}`, 20, H * 0.82, { f: F(20, 600), c: "#93c5fd", mw: W - 40 }); });
  }

  return {
    title: "Ойн түймрийн тархалтын загвар: салхи, налуу, түлшний чийг (Ротермел, эсийн автомат)",
    goal: "3 × 1.5 км ландшафтыг 25 м эсээр загварчилж эс бүрийн түлшний загвар (FM1, 2, 5, 9, 10), налуу, <b>салхи</b>, <b>үхмэл түлшний чийг</b>-ээр <b>Ротермелийн</b> толгой хурд, эллипс тархалтыг тооцох; гал тавьсан цэгээс <b>хамгийн бага хүрэх хугацааны</b> аргаар галын фронтын хөгжлийг гаргах; шатсан талбай, периметр, <b>Байрамын эрчим</b>, дөлийн уртыг тодорхойлж унтраах аргыг сонгох; <b>галын зурвасын</b> үр дүнг шалгах.",
    kit: ["Түлшний загварын зураг (GIS), өндрийн загвар (DEM)", "Цаг уурын станц: салхины хурд, чиглэл", "Түлшний чийг хэмжигч (10 цагийн мод)", "Түймрийн тархалтын программ (FARSITE/BehavePlus төрлийн)", "Галын зурвасын техник (бульдозер, анжис)"],
    theory: "<p><b>Ротермел (1972):</b> R = R₀·η<sub>M</sub>·(1 + φ<sub>w</sub> + φ<sub>s</sub>); φ<sub>w</sub> = C·U<sup>B</sup>·(β/β<sub>op</sub>)<sup>−E</sup>, C = 7.47e<sup>−0.133σ<sup>0.55</sup></sup>, B = 0.02526σ<sup>0.54</sup>, E = 0.715e<sup>−3.59·10⁻⁴σ</sup> (U — фут/мин, дөлийн түвшний салхи = WAF·U₁₀); φ<sub>s</sub> = 5.275β<sup>−0.3</sup>tan²θ. Салхи ба налууг вектороор нийлүүлнэ.</p>" +
      "<p><b>Чийг:</b> η<sub>M</sub> = 1 − 2.59r + 5.11r² − 3.52r³, r = M<sub>f</sub>/M<sub>x</sub> (M<sub>x</sub> — унтрах чийг). <b>Эллипс (Андерсон 1983):</b> LB = 0.936e<sup>0.2566U</sup> + 0.461e<sup>−0.1548U</sup> − 0.397 (U — миль/ц), e = √(LB² − 1)/LB, R(ψ) = R<sub>толгой</sub>(1 − e)/(1 − e·cos ψ).</p>" +
      "<p><b>Хамгийн бага хүрэх хугацаа:</b> 16 хөршийн графаар Дейкстра, ирмэгийн хугацаа = d/2·(1/R<sub>i</sub>(ψ) + 1/R<sub>j</sub>(ψ)). <b>Байрамын эрчим</b> I = h·w·R (h = 18 000 кДж/кг) кВт/м, дөлийн урт L = 0.0775·I<sup>0.46</sup> м; &lt; 350 — гар багаж, &lt; 1700 — техник, &gt; 3500 — титмийн түймэр. Түлшний параметр — сургалтын.</p>",
    safety: "Бодит түймэрт: салхины чиглэлийг байнга хянах, зугтах зам ба аюулгүй бүсийг (шатсан талбай) урьдчилан тогтоох (LACES), налуу дээр галаас дээш бүү бай; хамгаалах хувцас, дуулга, амьсгалын хаалт; галын зурвасыг зөвхөн бэлтгэгдсэн баг, техникээр гаргана.",
    steps: ["Ландшафт, түлш, салхи, чийгийг тохируулж гал тавих цэгийг сонгоно (газрыг дарж эсвэл гулсуураар)", "Гал тавьж фронтын тархалт, шатсан талбайг ажиглана", "Толгой хурд, Байрамын эрчим, дөлийн уртыг тооцож унтраах аргыг сонгоно", "Салхи, чийг, налуугийн хувилбаруудыг харьцуулна", "Галын зурвас гаргаж үр дүнг шалгаж дүгнэнэ"],
    params: [
      { k: "ws", n: "Салхины хурд (10 м)", u: "м/с", min: 0, max: 15, step: 0.5, v: 5 },
      { k: "wd", n: "Салхины чиглэл (хаанаас)", u: "°", min: 0, max: 345, step: 15, v: 270 },
      { k: "mf", n: "Үхмэл түлшний чийг (1 цаг)", u: "%", min: 3, max: 30, step: 1, v: 8 },
      { k: "relief", n: "Газрын гадаргуу", opts: [["1", "Толгодтой (±120 м)"], ["0", "Тэгш тал"], ["2", "Уулархаг (±300 м)"]], v: "1" },
      { k: "ix", n: "Гал тавих цэг x", u: "м", min: 0, max: 2975, step: 25, v: 600 },
      { k: "iz", n: "Гал тавих цэг z", u: "м", min: 0, max: 1475, step: 25, v: 750 },
      { k: "fb", n: "Галын зурвас (50 м минерал зурвас)", bool: true, v: false },
      { k: "fbx", n: "Галын зурвасын байрлал x", u: "м", min: 300, max: 2700, step: 50, v: 1800 },
      { k: "spd", n: "Загварын хурд", u: "мин/с", min: 2, max: 60, step: 2, v: 20 },
    ],
    actions: [{ k: "ign", n: "Гал тавих", icon: "fire", pri: true }, { k: "pause", n: "Түр зогсоох / үргэлжлүүлэх", icon: "pause" }, { k: "rec", n: "Үзүүлэлт бүртгэх", icon: "rec" },
      { k: "end", n: "Дүгнэх", icon: "check" }, { k: "new", n: "Шинэ ландшафт", icon: "shuffle" }],
    chart: { x: "Хугацаа, мин", y: "Шатсан талбай, га", type: "line", series: [{ n: "1-р гал", c: "#ef4444" }, { n: "2-р гал", c: "#f59e0b" }, { n: "3-р гал", c: "#2563eb" }, { n: "4-р гал", c: "#16a34a" }] },
    cols: ["Гал", "Салхи", "Чийг, %", "Гадаргуу", "Зурвас", "t, мин", "Талбай, га", "R толгой, м/мин", "I, кВт/м", "Дөл, м"],
    view: { pos: [-0.8, 8.4, 8.6], target: [-0.8, 0.4, 0.2] },
    reset() { seed = newSeed(); t = 0; run = lit = false; runs = 0; maxI = 0; trS.fill(-1); build(); compute(); X.plotClear(); X.clearRows(); X.result(null); },
    onParam(k) {
      if (k === "spd") return; if (k === "relief") { build(); trS.fill(-1); }
      compute(); if (lit) X.note("Шинэ нөхцөлөөр тархалтыг дахин тооцов (гал тавьснаас хойш)");
    },
    onAction(k) {
      if (k === "ign") { if (ig < 0 || Rh[ig] <= 0) { X.note("Энэ эс шатахгүй (ус, чулуу, зурвас эсвэл хэт чийгтэй) — өөр цэг сонгоно уу", true); return; }
        runs++; t = 0; maxI = 0; lit = true; run = true; endRow = false; trS.fill(-1); X.plotSet((runs - 1) % 4, [[0, 0]]); paint(); X.step(1); if (P.fb) X.step(3); }
      else if (k === "pause") { if (lit && t < Math.min(TMAX, tEnd)) run = !run; }
      else if (k === "rec") { if (lit) { addRow(); X.step(2); } }
      else if (k === "end") { if (lit) conclude(); else X.note("Эхлээд гал тавина уу", true); }
      else if (k === "new") { seed = (seed * 1664525 + 1013904223) >>> 0; t = 0; run = lit = false; trS.fill(-1); build(); compute(); X.result(null); }
    },
    tick(dt, tt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run) { t = Math.min(TMAX, t + dt * clamp(+P.spd || 20, 1, 120)); if (t >= Math.min(TMAX, tEnd)) { run = false; repaint = true; if (!endRow) { endRow = true; addRow(); conclude(); } } }
      if (g10(dt)) { if (lit && (run || repaint)) { repaint = false; paint(); if (run) X.plot((runs - 1) % 4, Math.round(t * 10) / 10, stats().A); } dirty = true; }
      // дөл ба утаа: шатаж буй эсүүдээс
      const on = lit && nB > 0, wto = ((+P.wd || 0) + 180) * D2R, ws = clamp(+P.ws || 0, 0, 20) * 0.02;
      for (let i = 0; i < FL.n; i++) { flA[i] -= dt; if (flA[i] <= 0) { if (!on) { FL.a[i * 3 + 1] = -50; flA[i] = 0.2; continue; } const c0 = burnL[(i * 7919 + ((tt * 60) | 0)) % nB]; FL.a[i * 3] = wxp(c0 % NX) + ((i * 0.37) % 1 - 0.5) * 0.1; FL.a[i * 3 + 1] = wy(c0); FL.a[i * 3 + 2] = wzp((c0 / NX) | 0) + ((i * 0.61) % 1 - 0.5) * 0.1; flA[i] = 0.35 + (i % 7) * 0.05; }
        else { FL.a[i * 3 + 1] += dt * 0.6; FL.a[i * 3] += Math.sin(wto) * ws * dt * 4; FL.a[i * 3 + 2] -= Math.cos(wto) * ws * dt * 4; } const u = clamp(flA[i] / 0.6, 0, 1); FL.c[i * 3] = 1; FL.c[i * 3 + 1] = 0.25 + 0.6 * u; FL.c[i * 3 + 2] = 0.05 * u; }
      for (let i = 0; i < SM.n; i++) { smA[i] -= dt; if (smA[i] <= 0) { if (!on) { SM.a[i * 3 + 1] = -50; smA[i] = 0.3; continue; } const c0 = burnL[(i * 104729 + ((tt * 30) | 0)) % nB]; SM.a[i * 3] = wxp(c0 % NX); SM.a[i * 3 + 1] = wy(c0) + 0.3; SM.a[i * 3 + 2] = wzp((c0 / NX) | 0); smA[i] = 2 + (i % 5) * 0.4; }
        else { SM.a[i * 3 + 1] += dt * 0.5; SM.a[i * 3] += Math.sin(wto) * (0.15 + ws * 6) * dt; SM.a[i * 3 + 2] -= Math.cos(wto) * (0.15 + ws * 6) * dt; } SM.c[i * 3] = SM.c[i * 3 + 1] = SM.c[i * 3 + 2] = 0.55; }
      FL.upd(); SM.upd();
      if (dirty) { dirty = false; drawP(); }
    },
    read() { const s = stats(), R0 = ig >= 0 ? Rh[ig] : 0, I0 = ig >= 0 ? iB(ig) : 0;
      return [["Хугацаа", Math.round(t), "мин"], ["Шатсан талбай", nf(s.A, 1), "га"], ["Периметр", grp(s.per), "м"], ["Толгой хурд (тавьсан цэг)", nf(R0, 2), "м/мин"], ["Байрамын эрчим", grp(I0), "кВт/м"], ["Дөлийн урт", nf(fLen(I0), 2), "м"], ["Түлш (тавьсан цэг)", ig >= 0 && st8[ig] < 5 ? FM[st8[ig]].n : "түлшгүй"]]; },
    busy: () => run,
    snap: () => ({ seed, t: Math.round(t * 10) / 10, run, lit, runs }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; trS.fill(-1); build(); compute(); }
      runs = num(s.runs, 0, 999, runs) | 0; lit = !!s.lit; t = num(s.t, 0, TMAX, 0); run = !!s.run && lit; endRow = !run && lit; trS.fill(-1); paint(); dirty = true;
    },
    dispose() { ptr.off(); FL.tex.dispose(); SM.tex.dispose(); },
  };
};

/* ======================= pest — хортон шавжийн дэгдэлт, феромон урхи, арга хэмжээний босго ======================= */
M.pest = (X) => {
  const P = X.p, NXc = 24, NZc = 12, NC = NXc * NZc, CW = 0.4, X0 = -7.4, Z0 = -2.4, CHA = 100, YMAX = 40, low = isLow(), TPC = low ? 2 : 4, NT = NC * TPC;
  const FT = [{ n: "Шинэс", c: "#6f9f3c" }, { n: "Хус", c: "#9cc44f" }, { n: "Нарс", c: "#2f6b3a" }, { n: "Хээр", c: "#cdbb7a" }];
  // хортон (сургалтын параметр): host — ойн төрлийн тохирц, R0 — үржлийн цэвэр коэфф., K — даац (авгалдай/мод), Kf — бүрэн навчгүйдүүлэх, disp — нүүдэл, ta — урхины барилт
  const PS = { dend: { n: "Сибирийн хүр эрвээхэй", ln: "Dendrolimus sibiricus", host: [1, 0.1, 0.8, 0], R0: 3.2, K: 120, Kf: 45, disp: 0.18, ta: 6 },
    lym: { n: "Ойн хүр эрвээхэй", ln: "Lymantria dispar", host: [0.8, 1, 0.4, 0], R0: 3.6, K: 400, Kf: 160, disp: 0.25, ta: 3 },
    eran: { n: "Шинэсний төөлүүр", ln: "Erannis jacobsoni", host: [1, 0.2, 0.1, 0], R0: 4.0, K: 600, Kf: 250, disp: 0.12, ta: 2 } };
  const pz = () => PS[P.pest] || PS.dend;
  const ft = new Uint8Array(NC), N = new Float32Array(NC), E = new Float32Array(NC), Nn = new Float32Array(NC), df = new Float32Array(NC), df1 = new Float32Array(NC), dead = new Float32Array(NC), spr = new Uint8Array(NC), sprN = new Uint8Array(NC), catchA = new Float32Array(NC), trap = new Uint8Array(NC);
  let seed = 1, r = rng(1), wx = [], y = 0, anim = null, tot = null, firstOut = -1, firstDet = -1, decN = 0, dirty = true;
  const g10 = gate(8);

  /* ---- 3D: эсийн хавтан, мод, урхи, онгоц, шүршилт ба эрвээхэйн бөөмс, самбар ---- */
  const tiles = imesh(X, boxG(CW * 0.96, 0.06, CW * 0.96), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.95 }), NC); initCol(X, tiles, NC);
  const cx = (i) => X0 + ((i % NXc) + 0.5) * CW, cz = (i) => Z0 + (((i / NXc) | 0) + 0.5) * CW;
  for (let i = 0; i < NC; i++) put(tiles, i, cx(i), 0.04, cz(i)); imDone(tiles); X.add(X.box(NXc * CW + 0.2, 0.05, NZc * CW + 0.2, "#3f3a2c"), X0 + NXc * CW / 2, 0, Z0 + NZc * CW / 2);
  const FO = forest(X, NT), pole = imesh(X, boxG(0.015, 0.3, 0.015), new T.MeshStandardMaterial({ color: X.col("#e5e7eb") }), NC), box = imesh(X, boxG(0.09, 0.07, 0.09), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.5 }), NC);
  initCol(X, pole, NC); initCol(X, box, NC);
  const plane = new T.Group(); plane.add(X.box(0.5, 0.08, 0.1, "#f8fafc", { m: 0.4 })); const wing = X.box(0.12, 0.02, 0.7, "#f97316"); wing.position.y = 0.05; plane.add(wing); plane.visible = false; X.g.add(plane);
  const SPx = pts(X, low ? 120 : 300, 0.06, { op: 0.6 }), MO = pts(X, low ? 500 : 1200, 0.05, { op: 0.9 }); for (let i = 0; i < SPx.n; i++) { SPx.c[i * 3] = 0.75; SPx.c[i * 3 + 1] = 0.95; SPx.c[i * 3 + 2] = 1; } for (let i = 0; i < MO.n; i++) { MO.c[i * 3] = 0.85; MO.c[i * 3 + 1] = 0.78; MO.c[i * 3 + 2] = 0.6; }
  const B = board(X, 4.2, 3.4, 0.45); X.add(B.g, 4.9, 0, -0.6, -0.32); const scr = B.scr;
  const cFT = FT.map((f) => X.col(f.c)), cBrown = X.col("#9a6a2a"), cDead = X.col("#8b8680"), cTr = X.col("#5b3a24"), cOk = X.col("#22c55e"), cHi = X.col("#ef4444"), heat = pal(X, ["#1e3a8a", "#22c55e", "#facc15", "#ef4444"]), _c = X.col("#000000").clone();
  const sprList = new Int32Array(NC); let nSpr = 0;

  function sfield(rr, n, sc) { const W = []; for (let k = 0; k < n; k++) { const a = rr() * TAU, w = (0.6 + rr() * 1.4) * sc; W.push([Math.cos(a) * w, Math.sin(a) * w, rr() * TAU]); } return (x, z) => { let s = 0; for (const q of W) s += Math.sin(q[0] * x + q[1] * z + q[2]); return 0.5 + 0.5 * s / n; }; }
  function setup() {
    const rr = rng(seed ^ 0x1f1f), fa = sfield(rr, 4, 0.35), fb = sfield(rr, 3, 0.5);
    for (let i = 0; i < NC; i++) { const x = i % NXc, z = (i / NXc) | 0, a = fa(x, z), b = fb(x, z); ft[i] = a < 0.33 ? 3 : b > 0.62 ? 1 : b < 0.3 ? 2 : 0; }
    restart();
  }
  function restart() {
    r = rng(seed); y = 0; anim = null; firstOut = firstDet = -1; decN = 0; tot = { sprHa: 0, monC: 0, sprC: 0, loss: 0, deadHa: 0 }; wx = [];
    let g = 0; for (let k = 0; k <= YMAX; k++) { g = 0.5 * g + r.g(); wx.push(Math.exp(0.35 * g)); }
    const h = pz().host; for (let i = 0; i < NC; i++) { N[i] = h[ft[i]] > 0 ? 0.3 * (0.6 + 0.8 * r()) : 0; E[i] = 0.05; df[i] = df1[i] = dead[i] = 0; spr[i] = sprN[i] = 0; catchA[i] = 0; }
    for (let k = 0, t = 0; k < 2 && t < 500; t++) { const i = (r() * NC) | 0; if (ft[i] === 0) { N[i] = 4; k++; } }
    traps(); X.clearRows(); X.plotClear(); paint(); dirty = true;
  }
  function traps() { const s = clamp(+P.sp | 0, 1, 4), o = (s / 2) | 0; for (let i = 0; i < NC; i++) { const x = i % NXc, z = (i / NXc) | 0; trap[i] = ft[i] !== 3 && x % s === o && z % s === o ? 1 : 0; } }
  // нэг жил: шүршилт → авгалдай идэлт (навчгүйдэл) → урхины барилт → шийдвэр → дараагийн үе (Рикер, байгалийн дайсан, салхины тархалт)
  function year() {
    const p = pz(), eff = clamp(+P.eff || 85, 0, 99) / 100, thrC = +P.thrC || 60, thrL = +P.thrL || 20, s = clamp(+P.sp | 0, 1, 4), st = P.strat;
    y++; nSpr = 0; let sprHa = 0;
    if (st === "cal" && y % 3 === 1) for (let i = 0; i < NC; i++) if (ft[i] !== 3) spr[i] = 1;
    for (let i = 0; i < NC; i++) { if (spr[i]) { N[i] *= 1 - eff; sprHa += CHA; sprList[nSpr++] = i; } df1[i] = df[i]; df[i] = p.host[ft[i]] > 0 ? 100 * (1 - Math.exp(-N[i] / p.Kf)) : 0;
      if (df[i] > 80 && df1[i] > 80) dead[i] += 0.3 * (1 - dead[i]); }
    let sumC = 0, nTr = 0, over = 0, maxN = 0, defHa = 0; sprN.fill(0);
    for (let i = 0; i < NC; i++) { if (N[i] > maxN) maxN = N[i]; if (df[i] > 50) defHa += CHA; if (firstOut < 0 && N[i] >= thrL) firstOut = y;
      if (!trap[i]) continue; nTr++; const c = Math.min(999, r.po(p.ta * N[i] + 0.5)); catchA[i] = c; sumC += c;
      if (c >= thrC) { over++; if (firstDet < 0) firstDet = y;
        if (st === "thr") { const x0 = (i % NXc) - ((s / 2) | 0), z0 = ((i / NXc) | 0) - ((s / 2) | 0); for (let dz = 0; dz < s; dz++) for (let dx = 0; dx < s; dx++) { const x = x0 + dx, z = z0 + dz; if (x < 0 || z < 0 || x >= NXc || z >= NZc) continue; const j = z * NXc + x;
          if (p.host[ft[j]] > 0 && r.po(N[j] * 10) / 10 >= thrL) { sprN[j] = 1; } } } } }
    let dec = 0; for (let i = 0; i < NC; i++) { spr[i] = sprN[i]; if (sprN[i]) dec++; } decN += dec;
    // дараагийн үе
    for (let i = 0; i < NC; i++) { const h = p.host[ft[i]]; if (h <= 0) { Nn[i] = 0; continue; } const k = p.K * h * (1 - 0.7 * dead[i]);
      E[i] = 0.6 * E[i] + 0.4 * Math.min(2, N[i] / p.K); Nn[i] = N[i] * Math.exp(Math.log(p.R0 * h) * (1 - N[i] / Math.max(1, k))) * wx[Math.min(YMAX, y)] * Math.exp(-2.2 * E[i]) * (1 - 0.75 * 4 / (4 + N[i] * N[i])); }
    N.fill(0); const d = p.disp;
    for (let i = 0; i < NC; i++) { const v = Nn[i]; if (v <= 0) continue; N[i] += v * (1 - d); const x = i % NXc, z = (i / NXc) | 0; let ws = 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (dx || dz) ws += 1 + 0.8 * dx / Math.hypot(dx, dz);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const x2 = x + dx, z2 = z + dz; if (x2 < 0 || z2 < 0 || x2 >= NXc || z2 >= NZc) continue; const j = z2 * NXc + x2;
        if (p.host[ft[j]] > 0) N[j] += v * d * (1 + 0.8 * dx / Math.hypot(dx, dz)) / ws; } }
    for (let i = 0; i < NC; i++) N[i] = Math.max(p.host[ft[i]] > 0 ? 0.02 : 0, Math.min(N[i], p.K * 3));
    let dHa = 0; for (let i = 0; i < NC; i++) dHa += dead[i] * CHA;
    tot.sprHa += sprHa; tot.monC += nTr * 0.06; tot.sprC += sprHa * 0.04; tot.loss = tot.loss + defHa * 0.1; tot.deadHa = dHa;
    const row = { y, mc: nTr ? sumC / nTr : 0, over, nTr, maxN, defHa, sprHa, dec, dHa }; X.row([y, +nf(row.mc, 1), `${over}/${nTr}`, +nf(maxN, 1), grp(defHa), grp(sprHa), dec ? `${dec} эсэд шүршинэ` : over ? "судалгаа — босго хүрээгүй" : "—"]);
    X.plot(0, y, defHa / 1000); X.plot(1, y, sprHa / 1000); X.plot(2, y, dHa / 1000); X.step(Math.min(3, y >= 10 ? 2 : 1)); return row;
  }
  function paint() {
    const v = P.view, p = pz();
    for (let i = 0; i < NC; i++) { if (v === "dens") _c.copy(heat(Math.log10(1 + N[i]) / Math.log10(1 + p.K))); else if (v === "defol") _c.copy(heat(df[i] / 100)); else _c.copy(cFT[ft[i]]); if (spr[i] && v !== "forest") _c.lerp(cOk, 0.3); tiles.setColorAt(i, _c);
      if (trap[i]) { put(pole, i, cx(i) + 0.13, 0.06, cz(i) + 0.13); put(box, i, cx(i) + 0.13, 0.33, cz(i) + 0.13); box.setColorAt(i, catchA[i] >= (+P.thrC || 60) ? cHi : cOk); } else { hide(pole, i); hide(box, i); } }
    for (let k = 0; k < NT; k++) { const i = (k / TPC) | 0, q = k % TPC, f = ft[i]; if (f === 3) { FO.hide(k); continue; } const ox = (q % 2 - 0.5) * CW * 0.45 + ((k * 13) % 5 - 2) * 0.01, oz = (TPC > 2 ? ((q / 2) | 0) - 0.5 : 0) * CW * 0.45, h = 0.26 + ((k * 7) % 5) * 0.02;
      if (dead[i] > 0.5 && q < Math.round(dead[i] * TPC)) { FO.set(k, cx(i) + ox, 0.07, cz(i) + oz, h * 0.9, 0.02, 2, null, cDead); continue; }
      _c.copy(cFT[f]).lerp(cBrown, clamp(df[i] / 100, 0, 1)); FO.set(k, cx(i) + ox, 0.07, cz(i) + oz, h, 0.08 * (1 - 0.4 * df[i] / 100), f === 1 ? 1 : 0, _c, cTr); }
    FO.done(); imDone(tiles, pole, box);
  }
  function conclude() {
    const lag = firstDet >= 0 && firstOut >= 0 ? firstDet - firstOut : null, cost = tot.monC + tot.sprC + tot.loss, st = P.strat;
    const pts0 = (y >= 10 ? 25 : 10) + (lag != null && lag <= 0 ? 25 : lag != null && lag <= 1 ? 15 : 0) + (st === "thr" ? 25 : 0) + (tot.deadHa < 500 ? 25 : tot.deadHa < 2000 ? 10 : 0);
    X.result(`<b>${pz().n} (${pz().ln}), ${y} жил:</b> хуримтлагдсан шүршилт ${grp(tot.sprHa)} га, хатсан ой ${grp(tot.deadHa)} га.<br>` +
      `<b>Илрүүлэлт:</b> авгалдай босго (${+P.thrL}/мод) анх ${firstOut >= 0 ? firstOut + "-р жил" : "давагдаагүй"}, урхи анх ${firstDet >= 0 ? firstDet + "-р жил" : "дохио өгөөгүй"}${lag != null ? ` → хоцрогдол ${lag} жил ${lag <= 0 ? "(эрт сэрэмжлүүлэг ✓)" : "(урхины нягт, босгыг шалга)"}` : ""}.<br>` +
      `<b>Зардал (сургалтын, сая ₮):</b> мониторинг ${nf(tot.monC, 1)}, шүршилт ${nf(tot.sprC, 1)}, өсөлтийн алдагдал ${nf(tot.loss, 1)} → нийт ${nf(cost, 1)}. Стратеги: ${st === "thr" ? "босгоор (IPM)" : st === "cal" ? "хуанлийн шүршилт" : "арга хэмжээгүй"}.<br><b>Оноо: ${pts0}/100</b>`); X.step(3);
  }
  function drawP() {
    scr.set((c, W, H) => { const p = pz(); let nTr = 0, sc = 0, ov = 0, mx = 0, dh = 0; for (let i = 0; i < NC; i++) { if (N[i] > mx) mx = N[i]; if (df[i] > 50) dh += CHA; if (trap[i]) { nTr++; sc += catchA[i]; if (catchA[i] >= +P.thrC) ov++; } }
      txt(c, `${p.n} · ${y}-р жил`, 22, 34, { f: F(28, 800), mw: W - 44 }); txt(c, p.ln, 22, 72, { f: F(20, 600), c: "#94a3b8" });
      const L = [["Феромон урхи", `${nTr} ширхэг (${+P.sp} км тор)`], ["Дундаж барилт", `${nf(nTr ? sc / nTr : 0, 1)} эрвээхэй/урхи`], ["Босго давсан урхи", `${ov} (≥ ${+P.thrC})`], ["Авгалдай (хамгийн их)", `${nf(mx, 1)} /мод`],
        ["Навчгүйдсэн > 50 %", `${grp(dh)} га`], ["Дараа жил шүршинэ", `${spr.reduce((a, b) => a + b, 0) * CHA} га`], ["Хатсан ой", `${grp(tot.deadHa)} га`]];
      L.forEach(([a, b], i) => { txt(c, a, 22, 118 + i * 50, { f: F(22, 600), c: "#cbd5e1" }); txt(c, b, W - 22, 118 + i * 50, { a: "right", f: F(23, 800), mw: W - 360 }); });
      txt(c, P.view === "dens" ? "Өнгө: авгалдайн нягт (лог)" : P.view === "defol" ? "Өнгө: навчгүйдэл" : "Өнгө: ойн төрөл, навч хүрэнтэх", 22, H - 30, { f: F(20, 600), c: "#fbbf24" }); });
  }

  return {
    title: "Ойн хортон шавжийн мониторинг: дэгдэлтийн тархалт, феромон урхи, арга хэмжээний босго (IPM)",
    goal: "24 × 12 км ойн ландшафтад навч идэгч хортны (<b>Сибирийн хүр эрвээхэй</b>, ойн хүр эрвээхэй, шинэсний төөлүүр) популяцыг <b>Рикерийн өсөлт, байгалийн дайсан, салхины тархалт</b>-аар загварчлах; <b>феромон урхины</b> сүлжээний нягт ба барилтын босгоор дэгдэлтийг эрт илрүүлэх; авгалдайн судалгааны <b>арга хэмжээний босго</b>-оор Bt шүршилтийн шийдвэр гаргах; навчгүйдэл, хатсан ой, зардлыг стратегиудаар харьцуулах.",
    kit: ["Дельта / хувин хэлбэрийн феромон урхи, феромон диспенсер", "GPS, урхины бүртгэлийн маягт", "Авгалдай тоолох даавуу (модыг сэгсрэх), томруулагч", "Bt (Bacillus thuringiensis) бэлдмэл, агаарын шүршигч", "ISPM 6 (тандалт), FAO ойн фитосанитарын гарын авлага"],
    theory: "<p><b>Популяц (Рикер):</b> N<sub>t+1</sub> = N<sub>t</sub>·exp(ln(R₀h)·(1 − N<sub>t</sub>/K<sub>h</sub>))·W<sub>t</sub>·e<sup>−2.2E<sub>t</sub></sup>; W — цаг агаарын (дулаан, хуурай жил) хүчин зүйл, E — байгалийн дайсны (паразитоид) хоцорсон нягтын хамаарал E<sub>t+1</sub> = 0.6E<sub>t</sub> + 0.4N<sub>t</sub>/K → дэгдэлт ба унтралтын мөчлөг; ерөнхий махчин (шувуу) — III төрлийн хариу S = 1 − 0.75h²/(h² + N²) бага нягтад эндемик тогтвортой төлөв үүсгэнэ (Ludwig 1978). Нүүдэл: d хувь нь 8 хөрш рүү, баруун салхиар зүүн тийш давамгай.</p>" +
      "<p><b>Навчгүйдэл:</b> D = 100(1 − e<sup>−N/K<sub>f</sub></sup>) %; 2 жил дараалан &gt; 80 % бол ой хатаж эхэлнэ. <b>Урхи:</b> барилт ~ Пуассон(a·N + 0.5); барилт ≥ босго → тухайн блокт авгалдайн судалгаа (10 мод) → ≥ арга хэмжээний босго бол дараа жил Bt шүршинэ (үр нөлөө η).</p>" +
      "<p><b>Тандалт (ISPM 6):</b> урхины тор, босго, илрүүлэлтийн хоцрогдол = урхины дохионы жил − бодит босго давсан жил. Параметр, зардал (шүршилт 40 мян. ₮/га, урхи 60 мян. ₮/жил, навчгүйдлийн алдагдал 100 мян. ₮/га) — сургалтын.</p>",
    safety: "Шүршилтийн бүсэд хүн, мал, зөгийн аж ахуйг урьдчилан мэдээлж хорио тогтооно; Bt бэлдмэлтэй амны хаалт, бээлий; агаарын шүршилтийг салхи 5 м/с-ээс доош, хур тунадасгүй үед; урхины феромоныг арьсанд хүргэхгүй (бусад урхийг бохирдуулна).",
    steps: ["Хортны зүйл, урхины тор, барилт ба авгалдайн босго, стратегийг сонгоно", "Жил бүрийн барилт, навчгүйдэл, шийдвэрийг ажиглана", "10+ жил ажиллуулж дэгдэлтийн мөчлөгийг харна", "Илрүүлэлтийн хоцрогдол, хатсан ой, зардлыг стратегиудаар харьцуулж дүгнэнэ"],
    params: [
      { k: "pest", n: "Хортон шавж", opts: Object.keys(PS).map((k) => [k, `${PS[k].n} (${PS[k].ln})`]), v: "dend" },
      { k: "strat", n: "Стратеги", opts: [["thr", "Мониторинг + босгоор шүршилт (IPM)"], ["none", "Арга хэмжээгүй"], ["cal", "3 жил тутам бүгдийг шүрших"]], v: "thr" },
      { k: "sp", n: "Урхины торын алхам", u: "км", min: 1, max: 4, step: 1, v: 2 },
      { k: "thrC", n: "Урхины барилтын босго", u: "ш/урхи", min: 10, max: 300, step: 10, v: 60 },
      { k: "thrL", n: "Авгалдайн арга хэмжээний босго", u: "/мод", min: 5, max: 200, step: 5, v: 20 },
      { k: "eff", n: "Bt шүршилтийн үр нөлөө", u: "%", min: 50, max: 95, step: 5, v: 85 },
      { k: "view", n: "Газрын өнгө", opts: [["forest", "Ойн төрөл"], ["dens", "Авгалдайн нягт"], ["defol", "Навчгүйдэл"]], v: "forest" },
    ],
    actions: [{ k: "year", n: "1 жил ажиглах", icon: "play", pri: true }, { k: "y10", n: "+10 жил", icon: "zap" }, { k: "end", n: "Дүгнэх", icon: "check" }, { k: "again", n: "Ижил ландшафтыг эхнээс", icon: "reset" }, { k: "new", n: "Шинэ ландшафт", icon: "shuffle" }],
    chart: { x: "Жил", y: "Талбай, мян. га", type: "line", series: [{ n: "Навчгүйдсэн > 50 %", c: "#d97706" }, { n: "Шүршсэн", c: "#0ea5e9" }, { n: "Хатсан ой (хуримтлал)", c: "#64748b" }] },
    cols: ["Жил", "Барилт/урхи", "Босго давсан урхи", "Авгалдай/мод (их)", "Навчгүйдсэн, га", "Шүршсэн, га", "Шийдвэр"],
    view: { pos: [-0.1, 8.6, 9.2], target: [-0.6, 0.3, 0] },
    reset() { seed = newSeed(); setup(); X.result(null); X.step(0); },
    onParam(k) { if (k === "view") { paint(); dirty = true; return; } if (k === "sp") traps(); if (k === "pest" || k === "sp" || k === "strat" || y > 0) { restart(); X.result(null); X.note("Нөхцөл өөрчлөгдсөн — 0-р жилээс эхлэв"); } paint(); dirty = true; },
    onAction(k) {
      if (k === "year") { if (anim) return; if (y >= YMAX) { X.note(`Дээд тал нь ${YMAX} жил`); return; } year(); paint(); anim = { t: 0 }; plane.visible = nSpr > 0; dirty = true; }
      else if (k === "y10") { anim = null; plane.visible = false; for (let i = 0; i < 10 && y < YMAX; i++) year(); paint(); dirty = true; }
      else if (k === "end") conclude();
      else if (k === "again") { restart(); X.result(null); }
      else if (k === "new") { seed = (seed * 1664525 + 1013904223) >>> 0; setup(); X.result(null); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim) { anim.t += dt; const u = anim.t / 2.2;
        if (nSpr) { const k = Math.min(nSpr - 1, (u * nSpr) | 0), i = sprList[k]; plane.position.set(cx(i) + Math.sin(t * 6) * 0.05, 1.1, cz(i)); plane.rotation.y = Math.sin(t) * 0.3;
          for (let q = 0; q < SPx.n; q++) { let yy = SPx.a[q * 3 + 1] - dt * 1.2; if (yy < 0.1 || yy > 1.1) { yy = 1.05; SPx.a[q * 3] = plane.position.x + ((q * 0.37) % 1 - 0.5) * 0.3; SPx.a[q * 3 + 2] = plane.position.z + ((q * 0.73) % 1 - 0.5) * 0.6; } SPx.a[q * 3 + 1] = yy; } SPx.upd(); }
        let m = 0; const p = pz(); for (let i = 0; i < NC && m < MO.n; i++) { const c0 = Math.min(10, Math.round(Math.log10(1 + N[i]) / Math.log10(1 + p.K) * 10)); for (let q = 0; q < c0 && m < MO.n; q++, m++) { const ph = t * 3 + m * 1.7; MO.a[m * 3] = cx(i) + Math.sin(ph) * 0.15; MO.a[m * 3 + 1] = 0.35 + 0.1 * Math.sin(ph * 1.3); MO.a[m * 3 + 2] = cz(i) + Math.cos(ph * 0.9) * 0.15; } }
        for (; m < MO.n; m++) MO.a[m * 3 + 1] = -50; MO.upd();
        if (anim.t >= 2.2) { anim = null; plane.visible = false; for (let q = 0; q < SPx.n; q++) SPx.a[q * 3 + 1] = -50; SPx.upd(); for (let m2 = 0; m2 < MO.n; m2++) MO.a[m2 * 3 + 1] = -50; MO.upd(); } }
      if (dirty && g10(dt)) { dirty = false; drawP(); }
    },
    read() { let mx = 0, dh = 0; for (let i = 0; i < NC; i++) { if (N[i] > mx) mx = N[i]; if (df[i] > 50) dh += CHA; }
      return [["Жил", y], ["Авгалдай (хамгийн их)", nf(mx, 1), "/мод"], ["Навчгүйдсэн > 50 %", grp(dh), "га"], ["Шүршсэн (нийт)", grp(tot.sprHa), "га"], ["Хатсан ой", grp(tot.deadHa), "га"], ["Анхны урхины дохио", firstDet >= 0 ? `${firstDet}-р жил` : "—"]]; },
    busy: () => !!anim,
    snap: () => ({ seed, y }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, yy = num(s.y, 0, YMAX, 0) | 0;
      if (sd !== seed) { seed = sd; setup(); } else if (yy < y) restart();
      anim = null; plane.visible = false; while (y < yy) year(); paint(); dirty = true;
    },
    dispose() { SPx.tex.dispose(); MO.tex.dispose(); },
  };
};

/* ======================= mgmt — тогтвортой менежмент: огтлолын эргэлт, жилийн зөвшөөрөгдөх огтлол ======================= */
M.mgmt = (X) => {
  const P = X.p, NXc = 10, NZc = 6, NCm = NXc * NZc, CWx = 0.96, CWz = 0.9, X0 = -7.2, Z0 = -2.7, YMAX = 100, low = isLow(), TPC = low ? 4 : 6, NT = NCm * TPC, K = 0.018, PW = 3, CREG = 1.2e6;
  const AS = [420, 340, 270, 200, 140], HM = [30, 26, 22, 18, 14], SCN = ["I", "II", "III", "IV", "V"], MN = { area: "Талбайн хяналт (A/R)", hanz: "Ханзлик", aust: "Австри (Хейер)", mant: "Фон Мантель" };
  const V = (s, t) => t <= 0 ? 0 : AS[s] * (1 - Math.exp(-K * t)) ** PW, CAI = (s, t) => t <= 0 ? 0 : AS[s] * PW * K * Math.exp(-K * t) * (1 - Math.exp(-K * t)) ** (PW - 1), Ht = (s, t) => HM[s] * (1 - Math.exp(-0.035 * t)) ** 1.4;
  const ar = new Float32Array(NCm), sc = new Uint8Array(NCm), age = new Float32Array(NCm), cutY = new Float32Array(NCm).fill(99), ord = new Int32Array(NCm);
  let seed = 1, yr = 0, run = false, acc = 0, aac = 0, aacA = 0, cumT = 0, cumH = 0, H = [], rot = null, dirty = true, cutNow = 0;
  const g10 = gate(8);

  /* ---- 3D: тасгийн хавтан, мод, хил, самбар ---- */
  const tiles = imesh(X, boxG(CWx * 0.94, 0.05, CWz * 0.94), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.95 }), NCm); initCol(X, tiles, NCm);
  const cx = (i) => X0 + ((i % NXc) + 0.5) * CWx, cz = (i) => Z0 + (((i / NXc) | 0) + 0.5) * CWz;
  for (let i = 0; i < NCm; i++) put(tiles, i, cx(i), 0.05, cz(i)); imDone(tiles); X.add(X.box(NXc * CWx + 0.2, 0.05, NZc * CWz + 0.2, "#e2e8f0"), X0 + NXc * CWx / 2, 0, Z0 + NZc * CWz / 2);
  const FO = forest(X, NT), B = board(X, 4.2, 3.4, 0.45); X.add(B.g, 4.9, 0, -0.6, -0.32); const scr = B.scr;
  const AC = ["#d9f99d", "#86efac", "#22c55e", "#15803d", "#14532d", "#7c2d12"], cAC = AC.map((h) => X.col(h)), cCut = X.col("#a16207"), cTr = X.col("#5b3a24"), cLarch = X.col("#5f8f3a"), _c = X.col("#000000").clone();
  const R = () => clamp(+P.R | 0, 30, 250), price = () => clamp(+P.price || 35000, 1000, 2e5), rate = () => clamp(+P.rate || 3, 0.1, 15) / 100;

  function rotations() {
    const s = clamp(+P.site | 0, 0, 4); let tM = 1, mM = 0, tF = 1, lF = -Infinity;
    for (let t = 5; t <= 250; t++) { const m = V(s, t) / t; if (m > mM) { mM = m; tM = t; } const q = Math.pow(1 + rate(), t), lev = (price() * V(s, t) - CREG * q) / (q - 1); if (lev > lF) { lF = lev; tF = t; } }
    rot = { s, tM, mM, tF, lF }; return rot;
  }
  function build() { const r = rng(seed), s0 = clamp(+P.site | 0, 0, 4), init = P.init;
    for (let i = 0; i < NCm; i++) { ar[i] = 20 + Math.round(r() * 60); sc[i] = clamp(Math.round(s0 + r.g() * 0.7), 0, 4);
      age[i] = init === "young" ? Math.round(60 * Math.pow(r(), 1.5)) : init === "old" ? Math.round(80 + r() * 120) : Math.round(r() * R() * 1.1); cutY[i] = 99; } }
  const totA = () => { let a = 0; for (let i = 0; i < NCm; i++) a += ar[i]; return a; };
  function gstock() { let g = 0, ic = 0, vm = 0, iImm = 0; const r0 = R(); for (let i = 0; i < NCm; i++) { const v = V(sc[i], age[i]) * ar[i]; g += v; ic += CAI(sc[i], age[i]) * ar[i]; if (age[i] >= r0) vm += v; else iImm += ar[i] * V(sc[i], r0) / r0; } return { g, ic, vm, iImm }; }
  function normalGS() { const r0 = R(); let g = 0; for (let i = 0; i < NCm; i++) { let s = 0; for (let t = 1; t <= r0; t++) s += V(sc[i], t); g += ar[i] * s / r0; } return g; }
  function computeAAC() { const m = P.meth, r0 = R(), q = gstock();
    if (m === "area") { aacA = totA() / r0; aac = NaN; }
    else { aacA = NaN; aac = m === "hanz" ? q.vm / r0 + q.iImm : m === "aust" ? Math.max(0, q.ic + (q.g - normalGS()) / 20) : 2 * q.g / r0; } }
  function normDev() { const r0 = R(), nc = Math.ceil(r0 / 20), sh = new Float64Array(nc + 1), A = totA(); for (let i = 0; i < NCm; i++) { const k = age[i] >= r0 ? nc : Math.min(nc - 1, (age[i] / 20) | 0); sh[k] += ar[i] / A; }
    let d = 0; for (let k = 0; k <= nc; k++) { const nrm = k < nc ? Math.min(20, r0 - k * 20) / r0 : 0; d += Math.abs(sh[k] - nrm); } return { d: d / 2, sh, nc }; }
  function restart() { build(); yr = 0; run = false; acc = 0; cumT = cumH = 0; H = []; computeAAC(); X.clearRows(); setChart(); paint(); dirty = true; }
  function year1() {
    if (yr % 10 === 0) computeAAC(); const r0 = R(), minA = Math.round(r0 * 0.8); let hv = 0, ha = 0;
    for (let i = 0; i < NCm; i++) ord[i] = i; ord.sort((a, b) => age[b] - age[a]);
    cumT += P.meth === "area" ? aacA : aac;
    for (let k = 0; k < NCm; k++) { const i = ord[k]; if (age[i] < minA) break; const amount = P.meth === "area" ? ar[i] : V(sc[i], age[i]) * ar[i]; if (cumH + amount * 0.5 > cumT) break;
      cumH += amount; hv += V(sc[i], age[i]) * ar[i]; ha += ar[i]; age[i] = 0; cutY[i] = 0; }
    cumT = Math.min(cumT, cumH + 2 * (P.meth === "area" ? aacA : aac)); // боловсорсон ой дутвал хуримтлагдсан өрийг 2 жилийн хэмжээнд хязгаарлана
    const q = gstock(); for (let i = 0; i < NCm; i++) { age[i] += 1; cutY[i] = Math.min(99, cutY[i] + 1); }
    yr++; cutNow = ha; const h = { yr, hv, ha, gs: q.g, ic: q.ic, aac: P.meth === "area" ? aacA * (hv / Math.max(1, ha)) : aac }; H.push(h);
    if (P.gv !== "yield") { X.plot(0, yr, hv / 1000); X.plot(1, yr, q.ic / 1000); if (P.meth !== "area") X.plot(2, yr, aac / 1000); }
    if (yr % 10 === 0) { const dec = H.slice(-10), hm = mean(dec.map((o) => o.hv)), im = mean(dec.map((o) => o.ic)), nd = normDev(); let ma = 0; for (let i = 0; i < NCm; i++) ma += age[i] * ar[i]; ma /= totA();
      X.row([`${yr - 10}–${yr}`, P.meth === "area" ? `${nf(aacA, 1)} га/жил` : grp(aac), grp(hm), grp(im), +nf(q.g / 1000, 1), +nf(ma, 0), +nf(nd.d * 100, 1)]); }
    if (yr >= 10) X.step(2); if (yr >= YMAX) X.step(3);
  }
  function setChart() {
    if (P.gv === "yield") { const s = clamp(+P.site | 0, 0, 4), r0 = rotations(); X.chartCfg({ x: "Нас, жил", y: "Өсөлт, м³/га/жил", type: "line", series: [{ n: "MAI (дундаж)", c: "#2563eb" }, { n: "CAI (одоогийн)", c: "#ef4444" }],
        lines: [{ x: r0.tM, n: `MAI оргил ${r0.tM}`, c: "#2563eb" }, { x: r0.tF, n: `Фаустман ${r0.tF}`, c: "#a16207" }, { x: R(), n: `R = ${R()}`, c: "#16a34a" }] });
      const a = [], b = []; for (let t = 2; t <= 220; t += 2) { a.push([t, V(s, t) / t]); b.push([t, CAI(s, t)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else { X.chartCfg({ x: "Жил", y: "мян. м³/жил", type: "line", series: [{ n: "Огтлол", c: "#a16207" }, { n: "Нийт өсөлт (CAI)", c: "#16a34a" }, { n: "AAC", c: "#2563eb" }], lines: [] });
      X.plotSet(0, H.map((h) => [h.yr, h.hv / 1000])); X.plotSet(1, H.map((h) => [h.yr, h.ic / 1000])); X.plotSet(2, P.meth === "area" ? [] : H.map((h) => [h.yr, h.aac / 1000])); }
  }
  function paint() { const r0 = R();
    for (let i = 0; i < NCm; i++) { const k = age[i] >= r0 ? 5 : Math.min(4, (age[i] / Math.max(1, r0) * 5) | 0); _c.copy(cAC[k]); if (cutY[i] < 6) _c.lerp(cCut, 1 - cutY[i] / 6); tiles.setColorAt(i, _c);
      for (let q = 0; q < TPC; q++) { const j = i * TPC + q, ox = ((q % 3) - 1) * CWx * 0.28 + ((j * 13) % 5 - 2) * 0.012, oz = (((q / 3) | 0) - (TPC > 3 ? 0.5 : 0)) * CWz * 0.4, h = Ht(sc[i], age[i]) * 0.022;
        if (age[i] < 3 && cutY[i] < 99) FO.set(j, cx(i) + ox, 0.075, cz(i) + oz, 0.05, 0.03, 3, null, cTr); else if (h < 0.02) FO.hide(j); else FO.set(j, cx(i) + ox, 0.075, cz(i) + oz, h, 0.04 + h * 0.18, 0, cLarch, cTr); } }
    FO.done(); imDone(tiles); }
  function conclude() {
    if (H.length < 10) { X.note("Дор хаяж 10 жил ажиллуулна уу", true); return; } const r0 = rotations(), dec = []; for (let k = 0; k + 10 <= H.length; k += 10) dec.push(mean(H.slice(k, k + 10).map((o) => o.hv)));
    const cv = dec.length > 1 ? sdev(dec) / Math.max(1, mean(dec)) * 100 : 0, g0 = H[0].gs, g1 = H[H.length - 1].gs, sh = H.reduce((a, o) => a + o.hv, 0), si = H.reduce((a, o) => a + o.ic, 0), nd = normDev();
    const ok1 = cv <= 25, ok2 = g1 >= g0 * 0.9, ok3 = sh <= si * 1.05, pts0 = (ok1 ? 25 : 0) + (ok2 ? 25 : 0) + (ok3 ? 20 : 0) + (nd.d < 0.3 ? 15 : 0) + (Math.abs(R() - r0.tM) <= 20 || Math.abs(R() - r0.tF) <= 20 ? 15 : 0);
    X.result(`<b>Эргэлт (${SCN[r0.s]} бонитет):</b> MAI оргил ${r0.tM} жил (${nf(r0.mM, 2)} м³/га/жил), Фаустман ${r0.tF} жил (r = ${nf(rate() * 100, 1)} %, LEV ${nf(r0.lF / 1e6, 2)} сая ₮/га); сонгосон R = ${R()}.<br>` +
      `<b>${MN[P.meth]}, ${H.length} жил:</b> аравтын огтлолын CV ${nf(cv, 1)} % ${ok1 ? "✓ жигд" : "✗ хэлбэлзэлтэй"}; нөөц ${grp(g0 / 1000)} → ${grp(g1 / 1000)} мян. м³ ${ok2 ? "✓" : "✗ буурсан"}; огтлол/өсөлт ${nf(sh / Math.max(1, si) * 100, 0)} % ${ok3 ? "✓" : "✗ өсөлтөөс их"}; хэвийн ойгоос хазайлт ${nf(nd.d * 100, 0)} %.<br><b>Оноо: ${pts0}/100</b>`); X.step(4);
  }
  function drawP() {
    scr.set((c, W, Hh) => { const r0 = R(), nd = normDev(), q = gstock();
      txt(c, `${yr}-р жил · ${MN[P.meth]} · R = ${r0}`, 22, 34, { f: F(26, 800), mw: W - 44 });
      txt(c, P.meth === "area" ? `AAC: ${nf(aacA, 1)} га/жил` : `AAC: ${grp(aac)} м³/жил`, 22, 76, { f: F(24, 800), c: "#fbbf24" }); txt(c, `Нөөц ${grp(q.g / 1000)} мян. м³ · өсөлт ${grp(q.ic)} м³/жил`, 22, 114, { f: F(21, 600), c: "#cbd5e1", mw: W - 44 });
      const x0 = 40, y0 = Hh - 60, w = W - 80, hh = Hh - 250, n = nd.nc + 1, bw = w / n, mx = Math.max(0.3, ...nd.sh);
      for (let k = 0; k < n; k++) { const v = nd.sh[k], nrm = k < nd.nc ? Math.min(20, r0 - k * 20) / r0 : 0; c.fillStyle = k === nd.nc ? AC[5] : AC[Math.min(4, (k * 5 / nd.nc) | 0)]; c.fillRect(x0 + k * bw + 3, y0 - v / mx * hh, bw - 6, v / mx * hh);
        c.strokeStyle = "#f8fafc"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + k * bw + 2, y0 - nrm / mx * hh); c.lineTo(x0 + (k + 1) * bw - 2, y0 - nrm / mx * hh); c.stroke();
        if (n <= 12 || k % 2 === 0) txt(c, k === nd.nc ? `${r0}+` : String(k * 20), x0 + k * bw + bw / 2, y0 + 22, { a: "center", f: F(17, 600), c: "#94a3b8" }); }
      txt(c, "Насны анги (талбайн хувь) · цагаан зураас — хэвийн ой", 22, 150, { f: F(19, 600), c: "#93c5fd", mw: W - 44 }); });
  }

  return {
    title: "Ойн тогтвортой менежмент: огтлолын эргэлт ба жилийн зөвшөөрөгдөх огтлол (AAC), 100 жилийн хуваарь",
    goal: "Чапмен–Ричардсын ургалтын муруйгаар <b>MAI ба CAI</b>-г гаргаж <b>биологийн (MAI-ийн оргил)</b> ба <b>Фаустманы эдийн засгийн</b> эргэлтийг тооцох; 60 тасгаас бүрдсэн ойн санд <b>талбайн хяналт, Ханзлик, Австри, фон Мантелийн</b> аргаар жилийн зөвшөөрөгдөх огтлолыг тогтоож <b>100 жилийн огтлолын хуваарийг</b> симуляцлах; огтлолын жигд байдал, нөөцийн хадгалалт, насны ангийн <b>хэвийн ой</b>-д ойртолтыг үнэлэх.",
    kit: ["Ойн сангийн бүртгэл (тасаг, талбай, нас, бонитет)", "Ургалт, бүтээмжийн хүснэгт", "Ойн менежментийн 10 жилийн төлөвлөгөө", "Ойн тухай хууль, FSC-STD-01-001 (P5–P7) зарчим", "Хүснэгт тооцооны программ"],
    theory: "<p><b>Ургалт (Чапмен–Ричардс):</b> V(t) = A<sub>s</sub>(1 − e<sup>−kt</sup>)<sup>p</sup>; MAI = V/t, CAI = dV/dt; MAI хамгийн их үед CAI = MAI (биологийн эргэлт). <b>Фаустман:</b> LEV(T) = (p·V(T) − C(1 + r)<sup>T</sup>)/((1 + r)<sup>T</sup> − 1) → max; r өсөхөд эргэлт богиносно.</p>" +
      "<p><b>AAC:</b> талбайн хяналт — A/R га/жил; Ханзлик — V<sub>боловсорсон</sub>/R + I<sub>залуу</sub>; Австри (Хейер) — I<sub>c</sub> + (G<sub>a</sub> − G<sub>n</sub>)/a, a = 20 жил, G<sub>n</sub> = (A/R)ΣV(t) — хэвийн ойн нөөц; фон Мантель — 2G<sub>a</sub>/R. AAC-г 10 жил тутам (төлөвлөгөөний хугацаа) дахин тогтооно; хамгийн хөгшин тасгаас (≥ 0.8R) огтолж, нөхөн сэргээнэ.</p>" +
      "<p><b>Тогтвортой байдал:</b> аравтын огтлолын CV ≤ 25 %, эцсийн нөөц ≥ 0.9 анхны, огтлол ≤ өсөлт, насны ангийн хазайлт ½Σ|f<sub>k</sub> − f<sub>k</sub><sup>хэвийн</sup>|. Ургалтын коэффициент, үнэ, зардал (нөхөн сэргээлт 1.2 сая ₮/га) — сургалтын.</p>",
    safety: "Огтлолын талбайд хөрөөчин ба техникийн бүсийг тусгаарлах; огтлолын дараах нөхөн сэргээлтийг (тарих, байгалийн сэргэлт) хуульд заасан хугацаанд; голын эрэг, налуу ≥ 30°, хамгаалалтын бүсэд огтлохгүй; ан амьтны үржлийн үед ажлыг хязгаарлана.",
    steps: ["Бонитет, үнэ, хүүгийн түвшингээр MAI ба Фаустманы эргэлтийг тооцно", "Эргэлт, AAC-ийн аргыг сонгож эхний 10 жилийг ажиллуулна", "100 жилийн огтлолын хуваарийг симуляцлана", "Огтлолын жигд байдал, нөөц, хэвийн ойтой харьцуулна", "Аргуудыг харьцуулж тогтвортой хувилбарыг дүгнэнэ"],
    params: [
      { k: "meth", n: "AAC-ийн арга", opts: Object.keys(MN).map((k) => [k, MN[k]]), v: "area" },
      { k: "R", n: "Эргэлтийн хугацаа R", u: "жил", min: 40, max: 200, step: 10, v: 120 },
      { k: "site", n: "Давамгай бонитет", opts: [["2", "III"], ["0", "I"], ["1", "II"], ["3", "IV"], ["4", "V"]], v: "2" },
      { k: "init", n: "Эхний насны бүтэц", opts: [["old", "Хэт боловсорсон давамгай"], ["young", "Залуу давамгай"], ["even", "Жигд"]], v: "old" },
      { k: "price", n: "Модны үнэ (үндсэн дээр)", u: "₮/м³", min: 10000, max: 80000, step: 5000, v: 35000 },
      { k: "rate", n: "Хөнгөлөлтийн хүү", u: "%", min: 1, max: 8, step: 0.5, v: 3 },
      { k: "gv", n: "График", opts: [["sim", "Огтлол ба өсөлт (жилээр)"], ["yield", "MAI, CAI (настай)"]], v: "sim" },
      { k: "spd", n: "Симуляцийн хурд", u: "жил/с", min: 5, max: 40, step: 5, v: 20 },
    ],
    actions: [{ k: "sim", n: "100 жил симуляц", icon: "play", pri: true }, { k: "dec", n: "+10 жил", icon: "plus" }, { k: "rot", n: "Эргэлтийн хугацаа тооцох", icon: "timer" }, { k: "end", n: "Дүгнэх", icon: "check" }, { k: "new", n: "Шинэ ойн сан", icon: "shuffle" }],
    chart: { x: "Жил", y: "мян. м³/жил", type: "line", series: [{ n: "Огтлол", c: "#a16207" }, { n: "Нийт өсөлт (CAI)", c: "#16a34a" }, { n: "AAC", c: "#2563eb" }] },
    cols: ["Аравт", "AAC", "Огтлол, м³/жил", "Өсөлт, м³/жил", "Нөөц, мян. м³", "Дундаж нас", "Хэвийн ойгоос хазайлт, %"],
    view: { pos: [-0.2, 8.4, 9.6], target: [-0.7, 0.3, 0] },
    reset() { seed = newSeed(); restart(); X.result(null); },
    onParam(k) { if (k === "spd") return; if (k === "gv") { setChart(); return; } if (k === "price" || k === "rate") { rotations(); if (P.gv === "yield") setChart(); dirty = true; return; } restart(); X.result(null); X.note("Нөхцөл өөрчлөгдсөн — 0-р жилээс эхлэв"); },
    onAction(k) {
      if (k === "sim") { if (yr >= YMAX) restart(); run = !run; X.act("sim", { n: run ? "Зогсоох" : "100 жил симуляц", icon: run ? "pause" : "play", on: run }); X.step(1); }
      else if (k === "dec") { for (let i = 0; i < 10 && yr < YMAX; i++) year1(); paint(); dirty = true; X.step(1); }
      else if (k === "rot") { const r0 = rotations(); X.row(["Эргэлт", `${SCN[r0.s]} бонитет`, `MAI оргил ${r0.tM} ж`, `${nf(r0.mM, 2)} м³/га/ж`, `Фаустман ${r0.tF} ж`, `r ${nf(rate() * 100, 1)} %`, `LEV ${nf(r0.lF / 1e6, 2)} сая ₮/га`]); X.step(0); if (P.gv === "yield") setChart(); }
      else if (k === "end") conclude();
      else if (k === "new") { seed = (seed * 1664525 + 1013904223) >>> 0; restart(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run) { acc += dt * clamp(+P.spd || 20, 1, 60); let n = 0; while (acc >= 1 && yr < YMAX && n < 3) { acc -= 1; year1(); n++; } if (n) { paint(); dirty = true; }
        if (yr >= YMAX) { run = false; acc = 0; X.act("sim", { n: "100 жил симуляц", icon: "play", on: false }); conclude(); } }
      if (dirty && g10(dt)) { dirty = false; drawP(); }
    },
    read() { const q = gstock(), r0 = rot || rotations(); return [["Жил", yr], ["Ойн сан", grp(totA()), "га"], ["Нөөц", grp(q.g / 1000), "мян. м³"], ["Өсөлт (CAI)", grp(q.ic), "м³/жил"], [P.meth === "area" ? "AAC (талбай)" : "AAC", P.meth === "area" ? nf(aacA, 1) : grp(aac), P.meth === "area" ? "га/жил" : "м³/жил"], ["Энэ жил огтолсон", grp(cutNow), "га"], ["MAI оргил / Фаустман", `${r0.tM} / ${r0.tF}`, "жил"]]; },
    busy: () => run,
    snap: () => ({ seed, yr, run }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed, y = num(s.yr, 0, YMAX, 0) | 0;
      if (sd !== seed || y < yr) { seed = sd; restart(); } while (yr < y) year1(); run = !!s.run && yr < YMAX; X.act("sim", { n: run ? "Зогсоох" : "100 жил симуляц", icon: run ? "pause" : "play", on: run }); paint(); dirty = true;
    },
    dispose() {},
  };
};

L.sim("frst", (X, mode, sub) => (M[mode] || M.eco)(X, sub));
})();
