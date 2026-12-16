/* surgalt.mn — лабораторийн хөдөлгүүр «mug» + «mplan»: далд уурхайн технологи ба уурхайн төлөвлөлт (их сургуулийн уул уурхайн хөтөлбөр).
   mug.stope    — давхар хоорондын задгай камер (sublevel stoping): Мэтьюс–Потвины тогтворжилтын график (Q′·A·B·C, HR),
                  цагираган цооногийн сүлжээ, ELOS (Кларк–Пакалнис) бохирдол, авалт, LHD-ийн бүтээмж, NSR захын агуулга;
   mug.vent     — уурхайн агааржуулалт: Аткинсон R = k·L·Per/A³, Харди Кроссын сүлжээ (ерөнхий давталт, хөвч-гогцоо),
                  сэнсний муруй ∩ уурхайн шинж чанар, байгалийн татлага (NVP), шаардлагатай агаар, халаалт, хаалга/тохируулагч;
   mug.cave     — блок нураалт: Лаубшерын нурах чадвар (MRMR–HR), IDZ, PED, гаргалтын стратеги — хоосон зайн тархалтын
                  стохастик эсийн автомат (ore/waste маркер), агаарын завсар, гадаргын суулт;
   mug.longwall — урт мөргөцгийн цогцолбор: комбайны мөчлөг, AFC, нурах өндөр → бэхэлгээний даац, үндсэн дээврийн анхны/үечилсэн
                  суулт (L₁ = h√(2σt/q), Lp = h√(σt/3q)), тулгуурын даралтын хөрөөн муруй, метаны хязгаар;
   mplan.pit    — блокийн эдийн засгийн үнэлгээ, хөвөгч конус ба Лерчс–Гроссманн (2D DP), үүрлэсэн хүрээ, best/worst NPV;
   mplan.econ   — мөнгөн урсгалын загвар (АМНАТ, ААНОАТ, элэгдэл), NPV/IRR/PI, C1, Тейлорын дүрэм, торнадо, Монте-Карло (GBM);
   mplan.twin   — дижитал ихэр: мэдрэгчийн урсгал (Δt, хоцрогдол, алдагдал), Калманы шүүлтүүр, таамаглал/MAPE, дахин тохируулга,
                  үлдэгдлийн 3σ/CUSUM гажиг, RUL, what-if.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; уурхайн байгууламжийг масштабтай макетаар (масштабыг шошгонд) үзүүлнэ.
   Хэмжилтийн шуугиан — үрт (seeded) санамсаргүй үүсгүүрээр; кадр бүрд геометр, материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед л зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GRAV = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return t === "—" ? t : (v < 0 && +t !== 0 ? "−" : "") + t; };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const interp = (tb, x) => { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) { const [a, fa] = tb[i - 1], [b, fb] = tb[i]; return fa + (fb - fa) * (x - a) / (b - a); } return tb[tb.length - 1][1]; };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv, rep) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
const lmat = (X, hex, o = {}) => new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.op == null, toneMapped: false });
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _p = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, _c = T ? new T.Color() : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй (bar/rod) мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const bar = (X, w, d, c, o) => { const g = new T.BoxGeometry(w, 1, d); g.translate(0, 0.5, 0); return new T.Mesh(g, typeof c === "string" ? X.mat(c, o || {}) : c); };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 10 }, o || {}));
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const ramp = (t) => t < 0.5 ? mix("#2563eb", "#16a34a", t * 2) : mix("#16a34a", "#dc2626", (t - 0.5) * 2);
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр, өөрийн материалыг чөлөөлнө (параметр өөрчлөгдөхөд дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { if (!m.geometry?.userData?.keep) m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
const keep = (m) => { m.userData.keep = true; return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
// prism([[z,y],…], x0, x1, mat) — (z,y) огтлолын олон өнцөгтийг x тэнхлэгийн дагуу шахна (уулын биет, малталт)
function prism(pts, x0, x1, m) {
  const sh = new T.Shape(); pts.forEach(([z, y], i) => (i ? sh.lineTo(-z, y) : sh.moveTo(-z, y)));
  const g = new T.ExtrudeGeometry(sh, { depth: Math.max(1e-3, x1 - x0), bevelEnabled: false, steps: 1 }); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);
  return new T.Mesh(g, m);
}
// чулуулгийн канвас бүтэц (толбо, ан цав) — үр (seed)-тэй, давтагдах
function rockTex(X, base, o = {}) {
  const [cv, c] = canvas(256, 256), r = rng(o.seed || 7);
  c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < (o.n || 900); i++) { const x = r() * 256, y = r() * 256, s = 1 + r() * (o.big || 3.2); c.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.05 + r() * 0.12})` : `rgba(255,255,255,${0.04 + r() * 0.1})`; c.fillRect(x, y, s, s); }
  if (o.spot) for (let i = 0; i < 70; i++) { c.fillStyle = o.spot; c.globalAlpha = 0.35 + r() * 0.5; c.beginPath(); c.arc(r() * 256, r() * 256, 1 + r() * 3.5, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
  if (o.joints) { c.strokeStyle = "rgba(20,20,25,.28)"; c.lineWidth = 1.2; for (let i = 0; i < 9; i++) { c.beginPath(); let x = r() * 256, y = r() * 256; c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.3) * 70; y += (r() - 0.5) * 40; c.lineTo(x, y); } c.stroke(); } }
  if (o.layers) { for (let y = 0; y < 256; y += 18 + r() * 20) { c.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.1})`; c.fillRect(0, y, 256, 2 + r() * 5); } }
  return ctex(cv, o.rep || 1);
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line, fill}], {xr, yr, logx, logy, xt, yt, xl, yl, lines, fs, under, over}) → {sx, sy, X0, Y0, pw, ph}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fx = o.logx ? lg : (v) => v, fy = o.logy ? lg : (v) => v;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  const xt = o.xt || (o.logx ? [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter((v) => v >= xa - 1e-9 && v <= xb + 1e-9) : ticks(xa, xb, o.nx || 5));
  const yt = o.yt || (o.logy ? [0.01, 0.1, 1, 10, 100, 1000].filter((v) => v >= ya * 0.999 && v <= yb * 1.001) : ticks(ya, yb, o.ny || 4));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = o.tc || "#475569"; c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  if (o.under) o.under(sx, sy, X0, Y0, pw, ph);
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.fill && s.pts.length > 1) { c.globalAlpha = s.fill; c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.closePath(); c.fill(); c.globalAlpha = 1; }
    else if (s.line !== false && s.pts.length > 1) { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: o.bg || "#ffffff" });
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}

/* ---------- 3D туслах ---------- */
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#ffffff" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// макетын суурь (модон тавцан + гарчгийн хавтан)
function plinth(X, w, d, o = {}) {
  const g = new T.Group();
  g.add(X.rbox(w, o.h || 0.22, d, 0.05, o.c || "#3b2f27", { r: 0.7 }));
  const rim = X.box(w + 0.06, 0.04, d + 0.06, "#1f2937", { r: 0.5 }); g.add(rim);
  if (o.title) { const t = X.text(o.title, { w: Math.min(w * 0.45, 0.085 * o.title.length + 0.4), size: 48, color: "#f8fafc", bg: "#1f2937" }); t.position.set(o.tx ?? 0, (o.h || 0.22) / 2, d / 2 + 0.012); g.add(t); }
  return g;
}
// жижиг тэмдэглэлийн хуудас (суурьтай)
function plate(X, str, o = {}) {
  const g = new T.Group(), t = X.text(str, { w: o.w || 1.6, size: o.size || 54, color: o.color || "#0f172a", bg: o.bg || "#fef3c7" });
  const h = t.geometry.parameters.height, w = t.geometry.parameters.width;
  const bk = X.box(w + 0.08, h + 0.08, 0.04, o.frame || "#475569"); bk.position.set(0, 0.25, -0.03); g.add(bk);
  t.position.set(0, 0.25 + (h + 0.08) / 2, 0.0); g.add(t);
  const st = X.box(0.06, 0.25, 0.06, "#64748b"); st.position.set(0, 0, -0.03); g.add(st);
  return g;
}
// дугуй (x тэнхлэгт перпендикуляр — z чиглэлд тэнхлэгтэй)
function wheel(X, r, w, c = "#1f2937") { const m = X.cyl(r, r, w, c, { r: 0.85, seg: 18 }); m.geometry.translate(0, -w / 2, 0); m.rotation.x = Math.PI / 2; return m; }
// LHD ачигч (метрээр барьсан — дараа нь масштабална), урагшаа +x. → {g, bucket, load, front}
function lhdModel(X, o = {}) {
  const g = new T.Group(), yel = o.c || "#e0a400", dk = "#2b2f36";
  const rear = new T.Group(); g.add(rear);
  rear.add(at(X.rbox(4.6, 1.6, 2.5, 0.2, yel, { r: 0.5 }), -2.3, 0.9, 0));
  const eng = X.rbox(2.2, 0.8, 2.3, 0.15, dk, { r: 0.6 }); eng.position.set(-3.4, 2.5, 0); rear.add(eng);
  const cab = X.rbox(1.6, 1.3, 1.0, 0.12, "#334155", { r: 0.4 }); cab.position.set(-0.9, 2.5, -0.9); rear.add(cab);
  const win = X.box(1.2, 0.6, 0.02, own(X, "#93c5fd", { op: 0.6, r: 0.1 })); win.position.set(-0.9, 3.15, -0.39); rear.add(win);
  const front = new T.Group(); front.position.set(0.1, 0, 0); g.add(front);
  front.add(at(X.rbox(3.6, 1.3, 2.3, 0.18, yel, { r: 0.5 }), 1.8, 0.95, 0));
  const arm = new T.Group(); arm.position.set(1.6, 2.0, 0); front.add(arm);
  [-0.9, 0.9].forEach((z) => { const a = X.box(3.0, 0.35, 0.25, yel, { r: 0.5 }); a.geometry.translate(1.5, -0.175, 0); a.position.z = z; a.rotation.z = -0.32; arm.add(a); });
  const bucket = new T.Group(); bucket.position.set(4.3, -1.0, 0); front.add(bucket);
  const bk = X.box(1.7, 1.25, 2.8, "#3f4650", { m: 0.4, r: 0.55 }); bk.position.set(0.2, 0, 0); bucket.add(bk);
  const lip = X.box(0.25, 0.12, 2.85, "#8b949e", { m: 0.8, r: 0.3 }); lip.position.set(1.1, 0.02, 0); bucket.add(lip);
  const load = new T.Mesh(new T.SphereGeometry(1, 12, 8), o.loadMat || X.mat("#8b7d6b", { r: 0.95, flat: true })); load.scale.set(0.8, 0.55, 1.2); load.position.set(0.25, 1.2, 0); load.visible = false; bucket.add(load);
  [[-3.2, 0], [1.7, 0]].forEach(([x]) => [-1.25, 1.25].forEach((z) => { const w = wheel(X, 0.82, 0.62); w.position.set(x, 0.82, z + (z > 0 ? 0.31 : -0.31)); g.add(w); }));
  const lamp = X.box(0.1, 0.2, 0.4, "#fff7cc", { e: "#fff3b0", ei: 1.3 }); lamp.position.set(3.65, 2.0, 0); front.add(lamp);
  return { g, bucket, load, front, arm };
}
// автосамосвал (метрээр), урагшаа +x → {g, bed, load}
function truckModel(X, o = {}) {
  const g = new T.Group(), yel = o.c || "#f2b705";
  const ch = X.box(9.5, 0.9, 3.6, "#374151", { r: 0.6 }); ch.position.set(0, 1.3, 0); g.add(ch);
  const cab = X.rbox(2.0, 1.8, 2.0, 0.15, yel, { r: 0.45 }); cab.position.set(3.6, 2.2, -0.9); g.add(cab);
  const deck = X.box(1.6, 0.25, 4.4, yel, { r: 0.5 }); deck.position.set(3.7, 4.0, 0); g.add(deck);
  const bed = new T.Group(); bed.position.set(-4.6, 2.3, 0); g.add(bed);
  const bb = X.box(7.6, 0.3, 4.6, yel, { r: 0.45 }); bb.position.set(3.8, 0, 0); bed.add(bb);
  [-1, 1].forEach((s) => { const sw = X.box(7.6, 2.0, 0.25, yel, { r: 0.45 }); sw.position.set(3.8, 0, s * 2.18); bed.add(sw); });
  const fw = X.box(0.3, 2.6, 4.6, yel, { r: 0.45 }); fw.position.set(7.5, 0, 0); bed.add(fw);
  const load = new T.Mesh(new T.SphereGeometry(1, 12, 8), o.loadMat || X.mat("#8b7d6b", { r: 0.95, flat: true })); load.scale.set(3.4, 1.1, 1.9); load.position.set(3.8, 1.6, 0); load.visible = false; bed.add(load);
  [[3.4, 1.55], [-2.6, 1.55]].forEach(([x, r]) => [-1, 1].forEach((s) => { const w = wheel(X, r, 1.1); w.position.set(x, r, s * 2.0 + s * 0.55); g.add(w); }));
  return { g, bed, load };
}
// гидравлик экскаватор/шовел (метрээр), урагшаа +x → {g, upper, boom, stick, bucket}
function shovelModel(X, o = {}) {
  const g = new T.Group(), yel = o.c || "#e8a317";
  [-1, 1].forEach((s) => { const tr = X.rbox(8.0, 1.6, 1.4, 0.5, "#2b2f36", { r: 0.85 }); tr.position.set(0, 0, s * 2.4); g.add(tr); });
  const upper = new T.Group(); upper.position.set(0, 1.8, 0); g.add(upper);
  const body = X.rbox(7.0, 3.0, 5.2, 0.25, yel, { r: 0.5 }); body.position.set(-1.0, 0, 0); upper.add(body);
  const cab = X.rbox(2.2, 2.2, 2.0, 0.15, "#334155", { r: 0.4 }); cab.position.set(1.6, 3.0, -1.6); upper.add(cab);
  const boom = new T.Group(); boom.position.set(2.2, 2.4, 0.4); upper.add(boom);
  const bm = X.box(7.5, 1.1, 1.0, yel, { r: 0.5 }); bm.geometry.translate(3.75, 0, 0); boom.add(bm); boom.rotation.z = 0.55;
  const stick = new T.Group(); stick.position.set(7.4, 0, 0); boom.add(stick);
  const sk = X.box(5.0, 0.8, 0.8, yel, { r: 0.5 }); sk.geometry.translate(2.5, 0, 0); stick.add(sk); stick.rotation.z = -1.7;
  const bucket = new T.Group(); bucket.position.set(5.0, 0, 0); stick.add(bucket);
  const bk = X.box(2.4, 2.2, 3.0, "#3f4650", { m: 0.4, r: 0.55 }); bk.position.set(0.6, -0.7, 0); bucket.add(bk);
  return { g, upper, boom, stick, bucket };
}
// урт цооногийн өрмийн машин (Simba төрөл), метрээр, урагшаа +x → {g, boom (x тэнхлэгээр эргэнэ), rod}
function rigModel(X) {
  const g = new T.Group(), yel = "#f5b400";
  const ch = X.rbox(7.0, 1.4, 2.3, 0.18, yel, { r: 0.5 }); ch.position.set(-1.0, 0.8, 0); g.add(ch);
  const cab = X.rbox(1.8, 1.4, 1.2, 0.12, "#e5e7eb", { r: 0.4 }); cab.position.set(-3.6, 2.2, 0.5); g.add(cab);
  const hp = X.rbox(2.4, 1.0, 2.0, 0.12, "#374151", { r: 0.6 }); hp.position.set(-1.6, 2.2, -0.1); g.add(hp);
  [-3.0, 1.2].forEach((x) => [-1.15, 1.15].forEach((z) => { const w = wheel(X, 0.65, 0.5); w.position.set(x, 0.65, z + (z > 0 ? 0.25 : -0.25)); g.add(w); }));
  const boom = new T.Group(); boom.position.set(2.6, 2.4, 0); g.add(boom);
  const beam = X.box(0.45, 6.0, 0.45, "#9ca3af", { m: 0.6, r: 0.35 }); beam.geometry.translate(0, -3.0, 0); boom.add(beam);
  const motor = X.box(0.7, 0.9, 0.7, "#dc2626", { r: 0.45 }); motor.position.set(0, -0.6, 0); boom.add(motor);
  const rodm = X.cyl(0.06, 0.06, 1, "#cbd5e1", { m: 0.85, r: 0.25, seg: 8 }); rodm.rotation.x = Math.PI; rodm.position.set(0, -6.0, 0); rodm.scale.y = 0.01; boom.add(rodm);
  const jack = X.box(0.3, 2.2, 0.3, "#6b7280", { m: 0.5 }); jack.position.set(2.6, 0, 0); g.add(jack);
  return { g, boom, rod: rodm };
}
// тэнхлэгт сэнс (ротор) — {g, rotor} ; цилиндр тэнхлэг нь x
function fanModel(X, r, o = {}) {
  const g = new T.Group(), n = o.n || 8;
  const hous = X.cyl(r * 1.08, r * 1.08, r * 1.3, o.c || "#64748b", { m: 0.5, r: 0.4, open: true, side: 2, seg: 32 }); hous.rotation.z = -Math.PI / 2; hous.position.x = -r * 0.65; g.add(hous);
  const rotor = new T.Group(); g.add(rotor);
  const hub = X.sphere(r * 0.3, "#334155", { seg: 16 }); hub.scale.x = 0.7; rotor.add(hub);
  for (let i = 0; i < n; i++) { const p = new T.Group(); p.rotation.x = i / n * TAU; const bl = X.box(r * 0.06, r * 0.75, r * 0.3, o.blade || "#cbd5e1", { m: 0.6, r: 0.3 }); bl.geometry.translate(0, r * 0.25, 0); bl.position.y = r * 0.12; bl.rotation.y = 0.5; p.add(bl); rotor.add(p); }
  return { g, rotor };
}
// урсгалын хэсгүүд (streaks): полилин замуудын дагуу хөдлөх InstancedMesh — {mesh, setPaths(paths), set(i, rate, color), upd(dt)}
function streaks(X, n, o = {}) {
  const geo = new T.BoxGeometry(o.len || 0.18, o.th || 0.035, o.th || 0.035);
  const mesh = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: o.op ?? 0.9 }), n);
  mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const C0 = X.col("#ffffff"); for (let i = 0; i < n; i++) mesh.setColorAt(i, C0);
  let P = [], cnt = [], spd = [], cols = [];
  const S = { mesh, paths: P,
    // paths: [{pts:[[x,y,z],…]}] — уртуудыг урьдчилан тооцно
    setPaths(paths) { P = paths.map((p) => { const L = [0]; for (let i = 1; i < p.pts.length; i++) L.push(L[i - 1] + Math.hypot(p.pts[i][0] - p.pts[i - 1][0], p.pts[i][1] - p.pts[i - 1][1], p.pts[i][2] - p.pts[i - 1][2])); return { pts: p.pts, L, len: L[L.length - 1] || 1e-6 }; });
      const per = Math.floor(n / Math.max(1, P.length)); cnt = P.map(() => per); spd = P.map(() => 0); cols = P.map(() => C0.clone());
      S.ph = Array.from({ length: n }, (_, i) => (i * 0.6180339) % 1); S.paths = P; },
    set(i, speed, hex) { if (i < spd.length) { spd[i] = speed; cols[i].copy(X.col(hex)); } },
    upd(dt) {
      let k = 0;
      for (let j = 0; j < P.length; j++) { const p = P[j], v = spd[j];
        for (let q = 0; q < cnt[j]; q++, k++) {
          if (!v) { _m4.makeScale(0, 0, 0); mesh.setMatrixAt(k, _m4); continue; }
          let u = S.ph[k] + v * dt / p.len; u -= Math.floor(u); S.ph[k] = u;
          const d = u * p.len; let i = 1; while (i < p.L.length - 1 && p.L[i] < d) i++;
          const a = p.pts[i - 1], b = p.pts[i], t = (d - p.L[i - 1]) / Math.max(1e-6, p.L[i] - p.L[i - 1]);
          _p.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)); _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
          if (v < 0) _d.negate();
          _q.setFromUnitVectors(_s.set(1, 0, 0), _d); _m4.compose(_p, _q, _s.set(1, 1, 1)); mesh.setMatrixAt(k, _m4); mesh.setColorAt(k, cols[j]);
        } }
      for (; k < n; k++) { _m4.makeScale(0, 0, 0); mesh.setMatrixAt(k, _m4); }
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    } };
  return S;
}
const SIM = {}, PL = {};

/* ======================= mug.stope — давхар хоорондын задгай камер ======================= */
const ORE = {
  cu: { n: "Зэсийн судал (Cu, %)", u: "% Cu", g: 2.0, gw: 0.1, vu: 9000 * 0.01 * 0.9 * 0.85, cp: 14, rho: 2.85, c: "#7a6a52", sp: "#e0b23a" },
  caf: { n: "Жоншны судал (CaF₂, %) — Бор-Өндөр маягийн", u: "% CaF₂", g: 45, gw: 5, vu: 0.01 * 0.85 / 0.97 * 450, cp: 18, rho: 3.0, c: "#8f7fbf", sp: "#e9e3ff" },
  au: { n: "Алтны кварцын судал (Au, г/т)", u: "г/т Au", g: 6, gw: 0.3, vu: 2300 / 31.1035 * 0.93, cp: 22, rho: 2.7, c: "#c9bf9a", sp: "#e2c044" },
};
const potvin = {
  A: (r) => clamp(0.1125 * r - 0.125, 0.1, 1),
  B: (a) => interp([[0, 0.5], [10, 0.35], [20, 0.3], [30, 0.4], [45, 0.55], [60, 0.8], [75, 0.92], [90, 1]], clamp(a, 0, 90)),
  C: (dip) => 8 - 6 * Math.cos(dip * D2R),
  HRs: (N) => 10 ** (0.573 + 0.338 * lg(N)), HRcb: (N) => 10 ** (0.75 + 0.338 * lg(N)), HRc: (N) => 10 ** (0.9 + 0.338 * lg(N)),
  Nof: (HR, k) => 10 ** ((lg(HR) - k) / 0.338),
};
SIM.stope = (X) => {
  const ore = () => ORE[X.p.ore] || ORE.cu;
  const MATS = [];
  const km = (m) => { m.userData.keep = true; MATS.push(m); return m; };
  const texFW = rockTex(X, "#6b6f74", { seed: 3, joints: true, rep: 0.7 }), texHW = rockTex(X, "#7a6f66", { seed: 5, joints: true, rep: 0.7 });
  const mFW = km(own(X, "#ffffff", { r: 0.92, map: texFW })), mHW = km(own(X, "#e7e2da", { r: 0.9, op: 0.1 })), mHWo = km(own(X, "#ffffff", { r: 0.92, map: texHW }));
  mHW.side = T.DoubleSide;
  const oreTex = () => rockTex(X, ore().c, { seed: 11, spot: ore().sp, rep: 0.8 });
  let tOre = oreTex();
  const mOre = km(own(X, "#ffffff", { r: 0.75, map: tOre })), mOre2 = km(own(X, "#e7e2d8", { r: 0.75, map: tOre }));
  const mVoid = km(own(X, "#1b1d22", { r: 0.95 })), mRoad = km(own(X, "#3a3632", { r: 0.95 })), mWaste = km(own(X, "#8a6e5c", { r: 0.95, flat: true }));
  const mBroken = km(own(X, "#ffffff", { r: 0.95, flat: true, map: tOre }));
  const mHole = km(new T.LineBasicMaterial({ color: X.col("#facc15"), toneMapped: false })), mHoleC = km(new T.LineBasicMaterial({ color: X.col("#fb923c"), toneMapped: false })), mHole0 = km(new T.LineBasicMaterial({ color: X.col("#fde68a"), transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false }));
  const mCable = km(own(X, "#94a3b8", { m: 0.8, r: 0.3 })), mEdge = km(new T.LineBasicMaterial({ color: X.col("#5b4f45"), transparent: true, opacity: 0.6, toneMapped: false }));
  const HEMI = keep(new T.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2)); HEMI.userData.keep = true;
  X.add(plinth(X, 11.2, 6.6, { title: "Давхар хоорондын задгай камер — зүсэлттэй макет", c: "#2f2925", tx: -3.2 }), -2.0, 0, 0);

  /* ---- масштаб ба хэлбэр ---- */
  let G = null, S = {};
  function geom() {
    const W = +X.p.W, dip = +X.p.dip, H = +X.p.H, Ls = +X.p.Ls, B = +X.p.B, Wh = W / Math.sin(dip * D2R), cot = 1 / Math.tan(dip * D2R);
    const s = Math.min(5.0 / (H + 20), 6.8 / (Ls + 30), 2.5 / ((H + 22) * 0.5 * cot + Wh * 0.5 + 5));
    const yb = 0.55 + Math.max(0.32, 5 * s) + 0.25, hd = Math.max(0.2, 4.5 * s), yt = yb + H * s, yTop = yt + hd + 0.55, ym = (yb + yt) / 2;
    const XC = -2.6, xs0 = XC - Ls * s / 2, xs1 = XC + Ls * s / 2, XA = -7.3, XB = 3.2;
    const zm = (y) => -(y - ym) * cot, hw = Wh * s / 2, zF = (y) => zm(y) - hw, zH = (y) => zm(y) + hw;
    const ZB = Math.max(-3.2, Math.min(-1.9, zF(yTop) - 0.7)), ZF = Math.min(3.2, Math.max(2.0, zH(0.22) + 0.7));
    const nR = Math.max(1, Math.ceil(Ls / B - 1e-6));
    return { W, dip, H, Ls, B, Wh, cot, s, yb, hd, yt, yTop, ym, XC, xs0, xs1, XA, XB, zm, hw, zF, zH, ZB, ZF, nR };
  }
  const slab = (g, ya, yb) => [[g.zF(ya), ya], [g.zH(ya), ya], [g.zH(yb), yb], [g.zF(yb), yb]];
  // цагирагийн цооногууд: коллар өрмийн штрекийн төвд, өсгий (toe) — доод хэвтээ шугам дагуу + 2 контурын цооног
  function ringDesign(g) {
    const d = +X.p.d / 1000, B = g.B, St = 1.3 * B, Wh = g.Wh, H = g.H, nsl = Math.max(1, Math.ceil(H / 35)), hs = H / nsl;
    const n = Math.max(3, Math.ceil(Wh / St) + 1), holes = [];
    const cz = 0, cy = 0, botZ0 = -Wh / 2 - hs / Math.tan(g.dip * D2R) * 0, cot = 1 / Math.tan(g.dip * D2R);
    for (let i = 0; i < n; i++) { const zt = -Wh / 2 + Wh * i / (n - 1) + hs * cot, yt = -hs; holes.push([zt, yt]); }
    holes.push([-Wh / 2 + hs * cot * 0.5 + 0.6, -hs * 0.5]); holes.push([Wh / 2 + hs * cot * 0.5 - 0.6, -hs * 0.5]);
    let drill = 0, chg = 0; const kgm = Math.PI / 4 * d * d * (X.p.blast === "poor" ? 820 : 950) * 1000 / 1000;
    for (const [z, y] of holes) { const len = Math.hypot(z - cz, y - cy); drill += len; chg += Math.max(0, len - (len > 12 ? 3.5 : 2.0)) * 0.92; }
    drill *= nsl; chg *= nsl;
    const tR = Wh * H * B * ore().rho, kg = chg * kgm;
    return { d, St, n: holes.length, nsl, hs, holes, drill, kg, kgm, tR, DF: tR / drill, PF: kg / tR, Bd: B / d };
  }
  function build() {
    kill(G); G = new T.Group(); X.g.add(G);
    const g = S.g = geom(), R = S.ring = ringDesign(g), ya = 0.22;
    // хэвтээ (FW) ба өлгөөтэй (HW) хажуугийн чулуулаг
    G.add(prism([[g.ZB, ya], [g.zF(ya), ya], [g.zF(g.yTop), g.yTop], [g.ZB, g.yTop]], g.XA, g.XB, mFW));
    const hwP = [[g.zH(ya), ya], [g.ZF, ya], [g.ZF, g.yTop], [g.zH(g.yTop), g.yTop]], xw0 = g.xs0 - 1.1, xw1 = g.xs1 + 1.5;
    G.add(prism(hwP, g.XA, xw0, mHWo)); G.add(prism(hwP, xw1, g.XB, mHWo));
    const hwM = prism(hwP, xw0, xw1, mHW); hwM.renderOrder = 5; G.add(hwM);
    const ed = new T.LineSegments(new T.EdgesGeometry(hwM.geometry), mEdge); G.add(ed); X.tag(hwM, "Өлгөөтэй хажуу (HW) — зүсэлтийн цонх (тунгалаг); ан цавын критик өнцөг " + X.p.ja + "°");
    // хүдрийн биет: давхаргуудаар
    const lay = (y0, y1, x0, x1, m) => { if (y1 - y0 > 1e-3 && x1 - x0 > 1e-3) G.add(prism(slab(g, y0, y1), x0, x1, m)); };
    lay(ya, g.yb - g.hd, g.XA, g.XB, mOre); lay(g.yt + g.hd, g.yTop, g.XA, g.XB, mOre);
    lay(g.yb, g.yt, g.XA, g.xs0, mOre); lay(g.yb, g.yt, g.xs1, g.XB, mOre);
    lay(g.yt, g.yt + g.hd, g.XA, g.xs0 - 0.45, mOre); lay(g.yt, g.yt + g.hd, g.xs1 + 0.45, g.XB, mOre);
    lay(g.yb - g.hd, g.yb, g.XA, g.XA + 0.5, mOre);
    // ачилтын ба өрмийн штрекийн шал (зам)
    const fl = (y, x0, x1) => { const m = prism([[g.zF(y) + 0.02, y - 0.03], [g.zH(y) - 0.02, y - 0.03], [g.zH(y) - 0.02, y], [g.zF(y) + 0.02, y]], x0, x1, mRoad); G.add(m); return m; };
    X.tag(fl(g.yb - g.hd, g.XA + 0.5, g.XB), "Ачилтын түвшний штрек — алсын удирдлагатай LHD хүдэр гаргах цэгүүдээс ачна");
    X.tag(fl(g.yt, g.xs0 - 0.45, g.xs0), "Өрмийн түвшний штрек — урт цооногийн машин цагираг өрөмдөнө (хандалт зүүн талаас)"); fl(g.yt, g.xs1, g.xs1 + 0.45);
    // цагирагууд
    S.rings = []; for (let i = 0; i < g.nR; i++) { const x0 = g.xs0 + i * g.B * g.s, x1 = Math.min(g.xs1, x0 + g.B * g.s); const m = prism(slab(g, g.yb, g.yt), x0, x1 - 0.004, i % 2 ? mOre2 : mOre); m.userData.x = (x0 + x1) / 2; m.userData.w = x1 - x0; G.add(m); X.tag(m, `Цагираг №${g.nR - i}: ${nf(R.tR * (x1 - x0) / (g.B * g.s), 0)} т хүдэр`); m.userData.fl = fl(g.yt, x0, x1 - 0.004); S.rings.push(m); }
    // хүдэр гаргах цэг (ачилтын түвшинд), хүдэр буулгуур
    S.dps = []; const ndp = Math.max(2, Math.round(g.Ls / 15)); for (let k = 0; k < ndp; k++) { const x = g.xs0 + (k + 0.5) * (g.xs1 - g.xs0) / ndp; S.dps.push(x);
      const sg = X.text("▼ " + (k + 1), { w: 0.28, size: 40, color: "#111827", bg: "#facc15" }); sg.position.set(x, g.yb + 0.08, g.zH(g.yb) + 0.02); G.add(sg); }
    const xop = g.xs1 + 0.9, zop = g.zH(g.yb - g.hd) + 0.32; S.op = [xop, zop];
    const opm = X.cyl(0.16, 0.16, g.yb - g.hd - ya, own(X, "#111318", { op: 0.75 }), { seg: 16 }); opm.position.set(xop, ya, zop); G.add(opm); X.tag(opm, "Хүдэр буулгуур (ore pass) — бутлах/өргөх түвшин рүү");
    const gr = X.box(0.42, 0.03, 0.42, "#4b5563", { m: 0.6 }); gr.position.set(xop, g.yb - g.hd - 0.01, zop); G.add(gr);
    for (let i = -2; i <= 2; i++) { const b = X.box(0.025, 0.035, 0.42, "#9ca3af", { m: 0.8 }); b.position.set(xop + i * 0.08, g.yb - g.hd + 0.01, zop); G.add(b); }
    G.add(prism([[g.zH(g.yb - g.hd) - 0.02, g.yb - g.hd - 0.03], [zop + 0.25, g.yb - g.hd - 0.03], [zop + 0.25, g.yb - g.hd], [g.zH(g.yb - g.hd) - 0.02, g.yb - g.hd]], xop - 0.25, xop + 0.25, mRoad));
    // хадгалсан хүдрийн овоолгууд (цагираг бүрд)
    S.piles = S.rings.map((r) => { const m = new T.Mesh(HEMI, mBroken); m.visible = false; m.position.set(r.userData.x, g.yb, g.zm(g.yb)); G.add(m); return m; });
    S.wpiles = S.rings.map((r) => { const m = new T.Mesh(HEMI, mWaste); m.visible = false; m.position.set(r.userData.x, g.yb, g.zm(g.yb) + g.hw * 0.4); G.add(m); return m; });
    // кабель анкер — HW контактаас чулуулаг руу
    S.cab = new T.Group(); G.add(S.cab); const nx = Math.max(2, Math.round(g.Ls / 4)), ny = Math.max(2, Math.round(g.H / 6)), cl = Math.min(1.2, 15 * g.s);
    const nrm = new T.Vector3(0, g.cot, 1).normalize();
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = g.xs0 + (i + 0.5) * (g.xs1 - g.xs0) / nx, y = g.yb + (j + 0.5) * (g.yt - g.yb) / ny, z = g.zH(y);
      const c = new T.Mesh(ROD, mCable); seg(c, x, y, z, x + nrm.x * cl, y + nrm.y * cl, z + nrm.z * cl); c.scale.x = c.scale.z = 0.012; S.cab.add(c); }
    S.cab.visible = !!X.p.cable;
    // цооногууд (одоогийн цагираг)
    const hp = [];
    for (let l = 0; l < R.nsl; l++) { const y0 = g.yt - l * R.hs * g.s, z0 = g.zm(y0); for (const [z, y] of R.holes) hp.push(0, y0, z0, 0, y0 + y * g.s, z0 + z * g.s); }
    const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.Float32BufferAttribute(hp, 3));
    S.holes = new T.LineSegments(hg, mHole0); S.holes.visible = false; G.add(S.holes); S.holesDone = new T.LineSegments(hg, mHole); S.holesDone.visible = false; G.add(S.holesDone); S.nHoles = hp.length / 6;
    // өрмийн машин, LHD, CMS
    S.rig = rigModel(X); S.rig.g.scale.setScalar(g.s); G.add(S.rig.g); S.rig.g.position.set(g.xs0 - 0.7, g.yt, g.zm(g.yt));
    S.lhd = lhdModel(X, { loadMat: mBroken }); S.lhd.g.scale.setScalar(g.s * 0.95); G.add(S.lhd.g); S.lhd.g.position.set(xop - 0.2, g.yb - g.hd, g.zm(g.yb - g.hd));
    S.cms = new T.Group(); G.add(S.cms); S.cms.visible = false;
    S.cms.add(X.cyl(0.03, 0.03, 0.5, "#e5e7eb", { m: 0.6 })); const head = X.sphere(0.07, "#ef4444", { seg: 12 }); head.position.y = 0.5; S.cms.add(head);
    const fanG = new T.ConeGeometry(Math.max(0.8, g.H * g.s * 0.45), Math.max(1, g.H * g.s * 0.8), 24, 1, true); fanG.translate(0, -Math.max(1, g.H * g.s * 0.8) / 2, 0);
    S.beam = new T.Mesh(fanG, basic(X, { c: "#ef4444", op: 0.16, side: true, add: true })); S.beam.position.y = 0.5; S.cms.add(S.beam);
    S.cloud = null;
    S.dust = new T.Mesh(new T.SphereGeometry(1, 16, 12), basic(X, { c: "#d6c7b0", op: 0.0 })); S.dust.visible = false; G.add(S.dust);
    S.flash = new T.Mesh(new T.SphereGeometry(1, 16, 12), basic(X, { c: "#fff1a8", op: 0.0, add: true })); S.flash.visible = false; G.add(S.flash);
    // лавлах шошго
    const lp = [[g.xs0 - 0.6, g.yt + g.hd + 0.25, g.zm(g.yt)], [g.XA + 1.1, g.yb, g.zm(g.yb) + 0.3], [g.XB - 0.6, g.ym, g.ZF], [xop + 0.2, g.yb - g.hd - 0.4, zop + 0.3]];
    LB.forEach((l, i) => { l.pos[0] = lp[i][0]; l.pos[1] = lp[i][1]; l.pos[2] = lp[i][2]; });
    shadow(G);
    // масштабын шугам
    const sc = X.text(`10 м ≈ ${nf(10 * g.s * 10, 1)} см макет (1:${Math.round(1 / (g.s * 0.1))})`, { w: 1.9, size: 34, color: "#f8fafc", bg: "#334155" }); sc.position.set(g.XB - 1.2, 0.26, 3.32); sc.rotation.x = -0.5; G.add(sc);
  }
  const LB = [X.label("Өрмийн түвшин", [0, 0, 0]), X.label("Ачилтын түвшин", [0, 0, 0]), X.label("HW", [0, 0, 0]), X.label("Хүдэр буулгуур", [0, 0, 0])];
  const ROD = keep(new T.CylinderGeometry(1, 1, 1, 6)); ROD.translate(0, 0.5, 0); ROD.userData.keep = true;
  const NSL = 140, slough = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), mWaste, NSL); slough.frustumCulled = false; slough.instanceMatrix.setUsage(T.DynamicDrawUsage); X.g.add(slough);
  const SP = Array.from({ length: NSL }, () => ({ on: 0, x: 0, y: 0, z: 0, vy: 0, y1: 0, s: 0.05, r: 0 }));
  const hideSP = () => { SP.forEach((p, i) => { p.on = 0; _m4.makeScale(0, 0, 0); slough.setMatrixAt(i, _m4); }); slough.instanceMatrix.needsUpdate = true; };

  // самбар: тогтворжилтын график + цагирагийн зүсэлт
  const bd = board(X, 4.7, 3.3, { px: 1200, y: 1.0 }); X.add(bd.g, 5.6, 0, -1.4, -0.55);
  X.tag(bd.g, "Самбар: Мэтьюс–Потвины тогтворжилтын график ба цагирагийн зүсэлт");

  /* ---- тооцоо ---- */
  let r = rng(4242), st = "idle", tq = 0, ringI = 0, holeI = 0, blasted = 0, V_hw = 0, V_fw = 0, oreM = 0, wasteM = 0, oreB = 0, oreLost = 0, elosMeas = null, trip = null, muckOn = false, mineT = 0, rec = [];
  function surf(g, Lx) {
    const z = +X.p.z, sv = 0.027 * z, sh = 1.5 * sv, sc = +X.p.sc, ja = +X.p.ja, Qp = +X.p.Qp, cable = !!X.p.cable;
    const mk = (nm, Q, s1, Ba, C, a, b) => { const A = potvin.A(sc / s1), Bf = potvin.B(Ba), N = Q * A * Bf * C, HR = (a * b) / (2 * (a + b)), HRs = potvin.HRs(N), HRl = cable && nm !== "FW" ? potvin.HRcb(N) : HRs, HRc = potvin.HRc(N);
      const cls = HR < HRl ? (HR < HRs ? "тогтвортой" : "тогтвортой (анкертай)") : HR < HRc ? "шилжилтийн (нуралт)" : "нурах бүс"; const k = HR < HRl ? 0 : HR < HRc ? 1 : 2;
      const lmax = HRl * 2 * b / Math.max(1e-6, b - 2 * HRl);
      return { nm, Q, A, B: Bf, C, N, HR, HRl, HRc, cls, k, lmax: b > 2 * HRl ? lmax : Infinity, s1 };
    };
    return [mk("HW", Qp, 0.35 * sv, ja, potvin.C(g.dip), Lx, g.H), mk("FW", Qp * 1.5, 0.45 * sv, ja + 15, potvin.C(g.dip), Lx, g.H), mk("Орой", Qp * 1.2, 1.6 * sh, Math.abs(90 - ja), potvin.C(0), Lx, g.Wh), mk("Төгсгөл", Qp * 1.2, 1.0 * sv, Math.min(90, ja + 40), potvin.C(90), g.Wh, g.H)];
  }
  function elosOf(sf, fw) {
    const rr0 = sf.HR / sf.HRl, poor = X.p.blast === "poor" || S.ring.Bd > 32;
    let e = (fw ? 0.12 : 0.2) + (fw ? 0.25 : 0.5) * rr0 * rr0; if (poor) e = e * 1.2 + (fw ? 0.1 : 0.3); if (sf.k === 2) e *= 1.6;
    return Math.min(e, fw ? 3 : 8);
  }
  function pred(Lx) {
    const g = S.g, sfs = surf(g, Lx ?? g.Ls), eH = elosOf(sfs[0]), eF = elosOf(sfs[1], true);
    const unpl = (eH + eF) / g.W * 100, pl = 100 * Math.max(0, 3 - g.W) / g.W + 0.12 * (90 - g.dip) + 2;
    const poor = X.p.blast === "poor" || S.ring.Bd > 32;
    const recv = clamp(93 - (poor ? 3 : 0) - Math.max(0, 55 - g.dip) * 0.6 - (sfs[0].k === 2 ? 10 : 0) - (S.ring.Bd > 32 ? 2 : 0), 50, 97);
    const dil = (unpl + pl) / 100, gO = +X.p.g, gw = +X.p.gw, gm = (gO + gw * dil) / (1 + dil);
    return { sfs, eH, eF, unpl, pl, dil: unpl + pl, rec: recv, gm };
  }
  function econ(gm) {
    const R = S.ring, o = ore(), d = +X.p.dist, vl = 2.8, tc = 120 + 2 * d / vl, prod = 14 * 3600 / tc * 0.72;
    const cDr = 28 * R.drill / R.tR, cEx = 1.3 * R.PF, cL = 220 / prod, cFix = 20, cm = cDr + cEx + cL + cFix, tot = cm + o.cp + 6;
    return { prod, tc, cm, tot, nsr: gm * o.vu, cut: tot / o.vu, margin: gm * o.vu - tot, cDr, cEx, cL };
  }
  function drawBoard() {
    const P = pred(), g = S.g, R = S.ring;
    bd.scr.set((c, W, H) => {
      txt(c, "Тогтворжилтын график (Потвин–Никсон)", 22, 30, { f: F(30, 800) });
      const lines = [["HRs", 0.573, "#16a34a"], ["HRcb", 0.75, "#2563eb"], ["HRc", 0.9, "#dc2626"]].map(([n, k, cc]) => ({ pts: Array.from({ length: 40 }, (_, i) => { const HR = 0.5 + i * 0.75; return [HR, potvin.Nof(HR, k)]; }), c: cc, w: 3, dash: n === "HRcb" ? [10, 7] : null }));
      const pts = P.sfs.map((s, i) => ({ pts: [[s.HR, s.N]], c: ["#e11d48", "#0ea5e9", "#a16207", "#7c3aed"][i], dots: 11, line: false }));
      gplot(c, 6, 54, 640, H - 60, lines.concat(pts), { xr: [0, 25], yr: [0.1, 1000], logy: true, xl: "Гидравлик радиус HR, м", yl: "N′", fs: 22,
        under: (sx, sy) => { txt(c, "тогтвортой", sx(2.5), sy(150), { f: F(24, 800), c: "#15803d" }); txt(c, "шилжилтийн", sx(9.5), sy(4), { f: F(22, 800), c: "#b45309" }); txt(c, "нуралт", sx(18), sy(0.4), { f: F(24, 800), c: "#b91c1c" }); },
        over: (sx, sy) => P.sfs.forEach((s, i) => txt(c, s.nm, sx(s.HR) + 14, sy(s.N) - 4, { f: F(22, 800), c: ["#e11d48", "#0ea5e9", "#a16207", "#7c3aed"][i], halo: "#fff", hw: 5 })) });
      // цагирагийн зүсэлт
      const x0 = 690, y0 = 70, w = 480, h = H - 120; txt(c, `Цагираг: ${R.n} цооног × ${R.nsl} давхар, Ø${X.p.d} мм`, x0, 30, { f: F(26, 800) });
      const sc = Math.min(w / (g.Wh + g.H / R.nsl * g.cot + 8), h / (R.hs + 6)), ox = x0 + w / 2 - (R.hs * g.cot) * sc / 2, oy = y0 + 20;
      c.fillStyle = "#e9e4d8"; c.beginPath(); c.moveTo(ox - g.Wh / 2 * sc, oy); c.lineTo(ox + g.Wh / 2 * sc, oy); c.lineTo(ox + (g.Wh / 2 + R.hs * g.cot) * sc, oy + R.hs * sc); c.lineTo(ox + (-g.Wh / 2 + R.hs * g.cot) * sc, oy + R.hs * sc); c.closePath(); c.fill();
      c.strokeStyle = "#78716c"; c.lineWidth = 2; c.stroke();
      c.strokeStyle = "#ca8a04"; c.lineWidth = 2.5; R.holes.forEach(([z, y]) => { c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + z * sc, oy - y * sc); c.stroke(); c.fillStyle = "#b91c1c"; c.beginPath(); c.arc(ox + z * sc, oy - y * sc, 4, 0, TAU); c.fill(); });
      c.fillStyle = "#1f2937"; c.fillRect(ox - 2.5 * sc, oy - 4.5 * sc, 5 * sc, 4.5 * sc);
      txt(c, `B = ${nf(g.B, 1)} м (${nf(R.Bd, 0)}·d) · S_t = ${nf(R.St, 1)} м`, x0, H - 74, { f: F(22, 700) });
      txt(c, `${nf(R.drill, 0)} м/цагираг · ${nf(R.tR, 0)} т · ${nf(R.DF, 1)} т/м · ${nf(R.PF, 2)} кг/т`, x0, H - 44, { f: F(22, 700) });
      txt(c, `HW: N′ = ${nf(P.sfs[0].N, 1)}, HR = ${nf(P.sfs[0].HR, 1)} м — ${P.sfs[0].cls}`, x0, H - 14, { f: F(22, 800), c: ["#15803d", "#b45309", "#b91c1c"][P.sfs[0].k] });
    });
  }
  function plotChart() {
    const P = pred(), g = S.g;
    if (X.p.cv === "dil") {
      X.chartCfg({ x: "Камерын урт (суналын дагуу), м", y: "Бохирдол, %", type: "line", logy: false, xr: [10, 80], yr: null, series: [{ n: "Төлөвлөсөн+төлөвлөөгүй", c: "#dc2626" }, { n: "ELOS (HW+FW)/W", c: "#f59e0b" }, { n: "Одоогийн", c: "#2563eb" }], lines: [{ y: 15, n: "15 % — хүлцэх дээд", c: "#64748b" }] });
      const a = [], b = []; for (let Lx = 10; Lx <= 80; Lx += 2.5) { const q = pred(Lx); a.push([Lx, q.dil]); b.push([Lx, q.unpl]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[g.Ls, P.dil]]);
    } else {
      X.chartCfg({ x: "Гидравлик радиус HR, м", y: "Тогтворжилтын тоо N′ (лог)", type: "line", logy: true, xr: [0, 25], yr: [0.1, 1000], lines: [], series: [{ n: "тогтвортой хязгаар", c: "#16a34a" }, { n: "анкертай", c: "#2563eb" }, { n: "нуралт", c: "#dc2626" }, { n: "HW", c: "#e11d48" }, { n: "FW", c: "#0ea5e9" }, { n: "Орой", c: "#a16207" }, { n: "Төгсгөл", c: "#7c3aed" }] });
      [0.573, 0.75, 0.9].forEach((k, i) => X.plotSet(i, Array.from({ length: 30 }, (_, j) => { const HR = 0.6 + j * 0.85; return [HR, potvin.Nof(HR, k)]; })));
      P.sfs.forEach((s, i) => X.plotSet(3 + i, [[s.HR, clamp(s.N, 0.1, 1000)]]));
    }
  }
  function upd() { drawBoard(); plotChart(); }
  const ord = (k) => S.rings.length - 1 - k; // ухралт: хүдэр буулгуурын эсрэг (баруун) захаас зүүн тийш
  function exposedL() { return Math.min(S.g.Ls, blasted * S.g.B); }
  function blastRing() {
    const g = S.g, R = S.ring, i = ord(ringI), m = S.rings[i]; if (!m) return;
    m.visible = false; m.userData.fl.visible = false; blasted++; ringI++;
    const frac = m.userData.w / (g.B * g.s), tR = R.tR * frac, P = pred(), lost = tR * (1 - P.rec / 100);
    oreB += tR; oreLost += lost;
    S.pile[i] = { ore: tR - lost, waste: tR * P.pl / 100, t0: tR };
    // HW/FW нурах эзлэхүүний зорилт (ил гарсан талбайгаар)
    const Lx = exposedL(), sf = surf(g, Lx), A = Lx * g.H;
    S.Vt_hw = elosOf(sf[0]) * A * Math.exp(gss(r) * 0.25); S.Vt_fw = elosOf(sf[1], true) * A * Math.exp(gss(r) * 0.2);
    S.flash.visible = S.dust.visible = true; S.flash.position.set(m.userData.x, (g.yb + g.yt) / 2, g.zm((g.yb + g.yt) / 2)); S.dust.position.copy(S.flash.position); S.fx = 0;
    if (sf[0].k === 2) X.note(`HW ил гарсан урт ${nf(Lx, 0)} м — HR = ${nf(sf[0].HR, 1)} м нуралтын бүсэд: HW нурж, хоосон чулуулаг хүдрийг булна`, true);
    X.step(4);
  }
  function spawnSlough(n, xA, xB) {
    const g = S.g; let k = 0;
    for (let i = 0; i < NSL && k < n; i++) { const p = SP[i]; if (p.on === 1) continue; k++;
      const x = lerp(xA, xB, r()), y = lerp(g.yb + 0.2 * (g.yt - g.yb), g.yt, r()); p.on = 1; p.x = x; p.y = y; p.z = g.zH(y) - 0.03; p.vy = 0; p.y1 = g.yb + 0.04 + r() * 0.18; p.s = (0.025 + r() * 0.05) * Math.max(0.6, g.s * 12); p.r = r() * 6; }
  }
  function startMuck() {
    const piles = S.pile.map((p, i) => [i, p ? p.ore + p.waste : 0]).filter((q) => q[1] > 1);
    if (!piles.length) { muckOn = false; X.act("muck", { on: false, n: "Ачих (LHD)" }); X.note("Ачих хүдэр алга — эхлээд цагираг тэсэлнэ", true); return; }
    const [i] = piles.sort((a, b) => b[1] - a[1])[0], g = S.g;
    const dpx = S.dps.reduce((a, x) => Math.abs(x - S.rings[i].userData.x) < Math.abs(a - S.rings[i].userData.x) ? x : a, S.dps[0]);
    trip = { i, dpx, t: 0, ph: 0, x0: S.op[0] - 0.2 };
  }
  function doRecord() {
    const P = pred(), g = S.g, e = econ(oreM + wasteM > 0 ? (oreM * +X.p.g + wasteM * +X.p.gw) / (oreM + wasteM) : P.gm);
    P.sfs.forEach((s) => X.row([s.nm, +s.Q.toFixed(2), +s.A.toFixed(2), +s.B.toFixed(2), +s.C.toFixed(2), +s.N.toFixed(2), +s.HR.toFixed(2), s.cls, s.nm === "HW" ? (elosMeas != null ? +elosMeas.toFixed(2) + " (CMS)" : +P.eH.toFixed(2)) : s.nm === "FW" ? +P.eF.toFixed(2) : "—"]));
    rec.push({ L: g.Ls, H: g.H, dil: P.dil, m: e.margin }); X.step(5);
    X.result(`Камер ${g.Ls}×${g.H} м (W = ${g.W} м, ${g.dip}°): HW N′ = <b>${nf(P.sfs[0].N, 1)}</b>, HR = <b>${nf(P.sfs[0].HR, 1)} м</b> → ${P.sfs[0].cls}; тогтвортой хамгийн их урт ≈ <b>${P.sfs[0].lmax === Infinity ? "хязгааргүй" : nf(P.sfs[0].lmax, 0) + " м"}</b>. ` +
      `ELOS<sub>HW</sub> ≈ ${nf(elosMeas ?? P.eH, 2)} м → бохирдол ${nf(P.dil, 1)} %, авалт ${nf(P.rec, 0)} %, олборлосон агуулга ${nf(P.gm, 2)} ${ore().u}; NSR захын агуулга ${nf(e.cut, 2)} ${ore().u}, ашиг ${nfs(e.margin, 1)} $/т. ` +
      (P.sfs[0].k === 2 ? "⚠️ HW нуралтын бүсэд — уртыг богиносгох эсвэл кабель анкер." : P.dil > 15 ? "⚠️ Бохирдол өндөр: нимгэн биетэд 1 м нуралт = их хоосон чулуулаг." : "Загвар хүлээн зөвшөөрөгдөхүйц."));
  }

  const I = {
    title: "Далд уурхайн технологи: давхар хоорондын задгай камер (sublevel stoping) — цагираган өрөмдлөг, тогтворжилтын график, бохирдол, авалт",
    goal: "Хүдрийн биетийн зузаан, уналтаар <b>камерын хэмжээс</b>-ийг сонгож Мэтьюс–Потвины <b>тогтворжилтын график</b> (N′, гидравлик радиус)-аар өлгөөтэй хажуугийн тогтвортой уртыг тогтоох; <b>цагираган цооногийн</b> сүлжээ, өрөмдлөгийн ба тэсрэх бодисын хувийн зарцуулалтыг тооцоолох; ELOS-оор <b>бохирдол</b>, <b>авалт</b>, олборлосон хүдрийн агуулгыг үнэлж, LHD-ийн ачилтын бүтээмж, NSR-ийн захын агуулгатай уялдуулах.",
    kit: ["Камерын 3D макет (өрөмдлөгийн, ачилтын түвшин, хүдэр буулгуур)", "Урт цооногийн өрөмдлөгийн машин (Simba, Ø76–102 мм), LHD 14 т", "Кабель анкер", "Камерын хөндий скан хийх төхөөрөмж (CMS)", "Чулуулгийн массын ангиллын өгөгдөл (Q′)"],
    theory: "<p><b>Тогтворжилтын тоо</b> (Мэтьюс, Потвин): <b>N′ = Q′·A·B·C</b>, Q′ = (RQD/J<sub>n</sub>)·(J<sub>r</sub>/J<sub>a</sub>). Хүчдэлийн коэффициент A = 0.1125·(σ<sub>c</sub>/σ<sub>1</sub>) − 0.125 (0.1…1); σ<sub>1</sub> — гадаргуу дээрх индукцлагдсан хүчдэл (σ<sub>v</sub> ≈ 0.027·z МПа, σ<sub>h</sub> ≈ 1.5σ<sub>v</sub>; HW сулралтай, оройд төвлөрөл). Ан цавын чиглэлийн B = 0.2–1 (гадаргуутай 20° — 0.3, 90° — 1.0). Таталцлын C = 8 − 6·cos(α) (хэвтээ орой 2, босоо хана 8).</p>" +
      "<p><b>Гидравлик радиус</b> HR = талбай/периметр = (L·H)/(2(L + H)). Потвин–Никсоны хязгаар: бэхэлгээгүй тогтвортой HR ≈ 10<sup>0.573 + 0.338·lg N′</sup>, кабель анкертай ≈ 10<sup>0.75 + 0.338·lg N′</sup>, нуралт ≈ 10<sup>0.9 + 0.338·lg N′</sup> (ойролцоо). HW-ийн тогтвортой хамгийн их урт: L = 2·HR·H/(H − 2·HR).</p>" +
      "<p><b>ELOS</b> (Кларк–Пакалнис; хүлээгдэх нуралтын дундаж зузаан, м): 0.5 / 1 / 2 м-ийн муж HR/HR<sub>s</sub>-ээр. Төлөвлөөгүй бохирдол = (ELOS<sub>HW</sub> + ELOS<sub>FW</sub>)/W·100 %; төлөвлөсөн бохирдол — камерын хэлбэр ба хүдрийн хүрээний зөрүү (хамгийн бага өргөн 3 м). Олборлосон агуулга g<sub>m</sub> = (g·T<sub>ore</sub> + g<sub>w</sub>·T<sub>w</sub>)/(T<sub>ore</sub> + T<sub>w</sub>); авалт 85–95 %.</p>" +
      "<p><b>Цагираг:</b> зай (burden) B ≈ 25–30·d, өсгийн зай S<sub>t</sub> ≈ (1.0–1.5)·B; өрөмдлөгийн коэффициент = т/өрөмдсөн м (89 мм-д 8–15 т/м), тэсрэх бодисын хувийн зарцуулалт 0.25–0.5 кг/т. <b>LHD</b> бүтээмж = ачаа·3600/(t<sub>тогт</sub> + 2·d/v)·η. <b>NSR захын агуулга</b> = (олборлолт + баяжуулалт + ерөнхий зардал)/NSR(нэгж агуулга); ашиг = NSR(g<sub>m</sub>) − өртөг.</p>" +
      "<p><i>Ойлголт:</i> камерын хэмжээ — бүтээмж ба бохирдлын тэнцвэр: 5 м зузаан биетэд HW-ээс 1 м нуралт = 20 % хоосон чулуулаг, түүнийг тээж, өргөж, тээрэмдэх ёстой.</p>",
    safety: "Задгай камерт хүн орохгүй — алсын удирдлагатай LHD-ээр ачих; өрөмдлөгийн түвшний ирмэгт хаалт, бүс; тэсэлгээний дараах агааржуулалт, дээврийн үзлэг-хуулалт; хөндийн нуралтаас үүсэх агаарын цохилт.",
    steps: ["Хүдрийн биетийн геометр, чулуулгийн массын үзүүлэлтийг оруулна", "Камерын өндөр, уртыг сонгож N′, HR-ийг тооцоолон график дээр байрлуулна", "Тогтворгүй бол уртыг богиносгох/кабель анкер тавих", "Цагираган цооногийн сүлжээг зохиож өрөмдлөг, тэсрэх бодисын зарцуулалтыг тооцоолно", "Тэсэлж ачаад ELOS, бохирдол, авалтыг хэмжинэ", "Олборлосон агуулга, тонны өртгийг захын агуулгатай харьцуулна"],
    params: [
      { k: "ore", n: "Хүдрийн биет", opts: Object.entries(ORE).map(([k, v]) => [k, v.n]), v: "cu" },
      { k: "W", n: "Биетийн зузаан W", u: "м", min: 4, max: 40, step: 1, v: 12 },
      { k: "dip", n: "Уналт", u: "°", min: 50, max: 90, step: 1, v: 70 },
      { k: "H", n: "Камерын өндөр H", u: "м", min: 20, max: 100, step: 5, v: 40 },
      { k: "Ls", n: "Суналын дагуух урт L", u: "м", min: 10, max: 80, step: 2.5, v: 30 },
      { k: "Qp", n: "Q′ (HW)", min: 0.5, max: 40, step: 0.5, v: 6 },
      { k: "sc", n: "σ_c (чулуулгийн бат бэх)", u: "МПа", min: 40, max: 250, step: 5, v: 120 },
      { k: "z", n: "Гүн", u: "м", min: 100, max: 1500, step: 50, v: 500 },
      { k: "ja", n: "Ан цавын HW-тэй критик өнцөг", u: "°", min: 0, max: 90, step: 5, v: 20 },
      { k: "cable", n: "HW-д кабель анкер", bool: true, v: false },
      { k: "d", n: "Цооногийн диаметр", opts: [["64", "Ø64 мм"], ["76", "Ø76 мм"], ["89", "Ø89 мм"], ["102", "Ø102 мм"]], v: "89" },
      { k: "B", n: "Цагирагийн зай (burden) B", u: "м", min: 1.5, max: 3.5, step: 0.1, v: 2.4 },
      { k: "g", n: "Хүдрийн агуулга (% эсвэл г/т)", min: 0.2, max: 60, step: 0.1, v: 2.0 },
      { k: "gw", n: "Хоосон чулуулгийн агуулга", min: 0, max: 10, step: 0.05, v: 0.1 },
      { k: "dist", n: "LHD-ийн тээвэрлэх зай", u: "м", min: 50, max: 400, step: 10, v: 150 },
      { k: "blast", n: "Тэсэлгээний чанар", opts: [["good", "Сайн (контурын цооногтой)"], ["poor", "Муу (хэт цэнэглэлт, HW гэмтэл)"]], v: "good" },
      { k: "cv", n: "График", opts: [["stab", "Тогтворжилтын график (N′–HR)"], ["dil", "Бохирдол – камерын урт"]], v: "stab" },
    ],
    actions: [{ k: "eval", n: "Тогтворжилтыг үнэлэх", pri: true, icon: "play" }, { k: "rings", n: "Цагираг зохиох", icon: "play" }, { k: "blast", n: "Өрөмдөж тэсэлэх (ухралтаар)", icon: "fire" }, { k: "muck", n: "Ачих (LHD)", icon: "play" }, { k: "scan", n: "Хөндий скан (CMS) → ELOS", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "Гидравлик радиус HR, м", y: "Тогтворжилтын тоо N′ (лог)", type: "line", logy: true, xr: [0, 25], yr: [0.1, 1000], series: [{ n: "тогтвортой хязгаар", c: "#16a34a" }, { n: "анкертай", c: "#2563eb" }, { n: "нуралт", c: "#dc2626" }, { n: "HW", c: "#e11d48" }, { n: "FW", c: "#0ea5e9" }, { n: "Орой", c: "#a16207" }, { n: "Төгсгөл", c: "#7c3aed" }] },
    cols: ["Гадаргуу", "Q′", "A", "B", "C", "N′", "HR, м", "Төлөв", "ELOS, м"],
    view: { pos: [3.2, 7.4, 14.6], target: [-0.6, 2.6, -0.3] },
    reset() {
      r = rng(4242); st = "idle"; tq = 0; ringI = 0; holeI = 0; blasted = 0; V_hw = V_fw = 0; oreM = wasteM = oreB = oreLost = 0; elosMeas = null; trip = null; muckOn = false; mineT = 0;
      build(); S.pile = S.rings.map(() => null); S.Vt_hw = S.Vt_fw = 0; S.fx = 9; hideSP();
      X.act("muck", { on: false, n: "Ачих (LHD)" }); X.result(null); upd();
    },
    onParam(k) {
      if (k === "ore") { const o = ore(); X.setParam("g", o.g); X.setParam("gw", o.gw); tOre.dispose(); tOre = oreTex(); mOre.map = mOre2.map = mBroken.map = tOre; mOre.needsUpdate = mOre2.needsUpdate = mBroken.needsUpdate = true; }
      if (["W", "dip", "H", "Ls", "B", "d"].includes(k) || k === "ore") { I.reset(); return; }
      if (k === "cable") S.cab.visible = !!X.p.cable;
      upd();
    },
    onAction(k) {
      if (k === "eval") { upd(); const P = pred(); X.step(0); X.step(1); if (P.sfs[0].k > 0) X.note(`HW: HR = ${nf(P.sfs[0].HR, 1)} м > ${nf(P.sfs[0].HRl, 1)} м — тогтворгүй; урт ≤ ${P.sfs[0].lmax === Infinity ? "∞" : nf(P.sfs[0].lmax, 0)} м эсвэл кабель анкер`, true); else { X.note(`HW тогтвортой (N′ = ${nf(P.sfs[0].N, 1)}, HR = ${nf(P.sfs[0].HR, 1)} м)`); X.step(2); } if (X.p.cable) X.step(2); }
      else if (k === "rings") { const R = S.ring; S.holes.visible = true; X.step(3); X.note(`Цагираг: ${R.n} цооног/давхар × ${R.nsl}; ${nf(R.drill, 0)} м өрөмдлөг, ${nf(R.tR, 0)} т, ${nf(R.DF, 1)} т/м, ${nf(R.PF, 2)} кг/т` + (R.Bd > 32 ? " — B/d их: бутлагдал муу" : R.Bd < 24 ? " — B/d бага: илүү өрөмдлөг" : "")); drawBoard(); }
      else if (k === "blast") { if (st !== "idle") { X.note("Өмнөх үйлдэл дуусаагүй", true); return; } if (ringI >= S.rings.length) { X.note("Камерын бүх цагираг тэсэлсэн", true); return; } st = "drill"; tq = 0; holeI = 0; S.holes.visible = true; S.holesDone.visible = true; S.holesDone.material = mHole; S.holesDone.geometry.setDrawRange(0, 0); }
      else if (k === "muck") { muckOn = !muckOn; X.act("muck", { on: muckOn, n: muckOn ? "Ачилтыг зогсоох" : "Ачих (LHD)" }); if (muckOn && !trip) startMuck(); }
      else if (k === "scan") { if (!blasted) { X.note("Хөндий алга — эхлээд тэсэлнэ", true); return; } if (st !== "idle") { X.note("Өмнөх үйлдэл дуусаагүй", true); return; } st = "scan"; tq = 0; S.cms.visible = true; const g = S.g; S.cms.position.set(g.xs1 - exposedL() * g.s * 0.5, g.yt, g.zm(g.yt)); }
      else if (k === "rec") doRecord();
    },
    tick(dt) {
      const g = S.g; if (!g || !S.pile) return;
      if (st === "drill") {
        tq += dt; const m = S.rings[ord(ringI)], x = m.userData.x, rg = S.rig;
        const xs = rg.g.position.x; if (Math.abs(xs - (x - 0.25)) > 0.01 && tq < 0.8) rg.g.position.x = lerp(xs, x - 0.25, Math.min(1, dt * 6));
        else {
          const per = 0.12, n = S.nHoles; holeI = clamp(Math.floor((tq - 0.8) / per), 0, n); const hi = clamp(holeI, 0, n - 1);
          const pa = S.holes.geometry.attributes.position.array, i6 = hi * 6, dz = pa[i6 + 5] - pa[i6 + 2], dy = pa[i6 + 4] - pa[i6 + 1];
          rg.boom.rotation.x = Math.atan2(-dz, -dy); rg.rod.scale.y = 2 + 4 * ((tq - 0.8) % per) / per; S.holes.position.x = S.holesDone.position.x = x;
          S.holesDone.geometry.setDrawRange(0, holeI * 2);
          if (holeI >= n && tq > 0.8 + n * per + 0.2) { st = "charge"; tq = 0; S.holesDone.material = mHoleC; rg.rod.scale.y = 0.01; }
        }
      } else if (st === "charge") { tq += dt; if (tq > 0.7) { st = "idle"; S.holes.visible = S.holesDone.visible = false; blastRing(); S.rig.g.position.x = Math.max(g.xs0 - 0.75, S.rig.g.position.x - 0.45); upd(); } }
      else if (st === "scan") {
        tq += dt; S.beam.rotation.y += dt * 6; S.beam.material.opacity = 0.18 + 0.08 * Math.sin(tq * 20);
        if (tq > 2.2) { st = "idle"; S.cms.visible = false; const A = exposedL() * g.H; elosMeas = A > 0 ? V_hw / A * (1 + gss(r) * 0.05) : 0; X.step(4);
          X.note(`CMS скан: HW-ийн нуралт ${nf(V_hw, 0)} м³ / ${nf(A, 0)} м² → ELOS = ${nf(elosMeas, 2)} м`); upd(); }
      }
      // тэсэлгээний гэрэл, тоос
      if (S.fx < 2) { S.fx += dt; const u = S.fx; S.flash.material.opacity = Math.max(0, 0.9 - u * 2.5); S.flash.scale.setScalar(0.2 + u * 1.6); S.dust.material.opacity = Math.max(0, 0.45 * (1 - u / 2)); S.dust.scale.setScalar(0.3 + u * 0.9); if (u >= 2) S.flash.visible = S.dust.visible = false; }
      // HW/FW-ийн аажмаар нуралт (зорилтот эзлэхүүн рүү)
      if (blasted) {
        const Lx = exposedL(), sf = surf(g, Lx); if (sf[0].k === 2 && ringI >= 0) S.Vt_hw += dt * 0.004 * Lx * g.H;
        const dvh = Math.min(Math.max(0, S.Vt_hw - V_hw), (40 + 0.02 * Lx * g.H) * dt * 4), dvf = Math.min(Math.max(0, S.Vt_fw - V_fw), 30 * dt * 4);
        if (dvh + dvf > 0) { V_hw += dvh; V_fw += dvf; const wt = (dvh + dvf) * 2.65, open = S.pile.map((p, i) => p ? i : -1).filter((i) => i >= 0); if (open.length) { const j = open[Math.floor(r() * open.length)]; S.pile[j].waste += wt; }
          const nPieces = Math.round((dvh + dvf) / Math.max(4, 0.004 * Lx * g.H)); if (nPieces > 0 || r() < (dvh + dvf) / 4) spawnSlough(Math.max(1, nPieces), g.xs1 - Lx * g.s, g.xs1); }
      }
      // нуралтын хэсгүүд
      let any = false; SP.forEach((p, i) => { if (!p.on) return; if (p.on === 1) { p.vy -= 18 * dt; p.y += p.vy * dt * 0.25; p.z = Math.max(g.zm(p.y), p.z - dt * 0.3); p.r += dt * 4; if (p.y <= p.y1) { p.y = p.y1; p.on = 2; } any = true; }
        _e.set(p.r, p.r * 0.7, 0); _q.setFromEuler(_e); _m4.compose(_p.set(p.x, p.y, p.z), _q, _s.setScalar(p.s)); slough.setMatrixAt(i, _m4); });
      if (any) slough.instanceMatrix.needsUpdate = true;
      // овоолгууд
      S.pile.forEach((p, i) => { const m = S.piles[i], w = S.wpiles[i]; if (!p) { m.visible = w.visible = false; return; }
        const f = Math.sqrt(Math.max(0, p.ore) / p.t0), fw = Math.sqrt(Math.max(0, p.waste) / p.t0); m.visible = f > 0.02; w.visible = fw > 0.02;
        m.scale.set(Math.max(0.05, S.rings[i].userData.w * 0.7), Math.max(0.02, f * Math.min(0.5, (g.yt - g.yb) * 0.28)), g.hw * 0.95);
        w.scale.set(Math.max(0.05, S.rings[i].userData.w * 0.55), Math.max(0.02, fw * Math.min(0.5, (g.yt - g.yb) * 0.28)), g.hw * 0.5); });
      // LHD ачилт
      const L = S.lhd, ly = g.yb - g.hd, lz = g.zm(ly);
      if (trip) {
        const e = econ(1), sp = 1.6; trip.t += dt;
        const xa = trip.x0, xb = trip.dpx, dur = Math.abs(xb - xa) / sp + 0.2;
        if (trip.ph === 0) { const u = ease(trip.t / dur); L.g.position.set(lerp(xa, xb, u), ly, lz); L.g.rotation.y = 0; L.arm.rotation.z = 0; if (trip.t >= dur) { trip.ph = 1; trip.t = 0; } }
        else if (trip.ph === 1) { L.arm.rotation.z = -0.1 + 0.25 * Math.sin(Math.min(1, trip.t / 0.6) * Math.PI); L.load.visible = trip.t > 0.3; if (trip.t > 0.7) { trip.ph = 2; trip.t = 0;
            const p = S.pile[trip.i], tot = p ? p.ore + p.waste : 0, take = Math.min(tot, Math.max(14 * 12, S.ring.tR / 5)); if (p && tot > 0) { const fo = p.ore / tot; p.ore -= take * fo; p.waste -= take * (1 - fo); oreM += take * fo; wasteM += take * (1 - fo); mineT += take / e.prod; if (p.ore + p.waste < 1) S.pile[trip.i] = null; } } }
        else if (trip.ph === 2) { const u = ease(trip.t / dur); L.g.position.set(lerp(xb, xa, u), ly, lz); L.g.rotation.y = Math.PI; if (trip.t >= dur) { trip.ph = 3; trip.t = 0; } }
        else { L.arm.rotation.z = 0.35 * Math.sin(Math.min(1, trip.t / 0.5) * Math.PI); if (trip.t > 0.25) L.load.visible = false; if (trip.t > 0.55) { trip = null; X.step(4); if (muckOn) startMuck(); } }
      }
      // шошго
      setL(LB[0], `Өрмийн түвшин · цагираг ${Math.min(ringI + 1, S.rings.length)}/${S.rings.length}`);
    },
    read() {
      const P = pred(), e = econ(oreM + wasteM > 0 ? (oreM * +X.p.g + wasteM * +X.p.gw) / (oreM + wasteM) : P.gm), R = S.ring, hw = P.sfs[0], o = ore();
      const dil = oreM > 0 ? wasteM / oreM * 100 : null, gm = oreM + wasteM > 0 ? (oreM * +X.p.g + wasteM * +X.p.gw) / (oreM + wasteM) : null;
      return [["N′ / HR (HW)", `${nf(hw.N, 1)} / ${nf(hw.HR, 1)}`, "м"], ["N′ / HR (орой)", `${nf(P.sfs[2].N, 1)} / ${nf(P.sfs[2].HR, 1)}`, "м"], ["HW-ийн төлөв", hw.cls], ["Тогтвортой дээд урт", hw.lmax === Infinity ? "∞" : nf(hw.lmax, 0), "м"],
        ["Өрөмдлөг / цагираг", nf(R.drill, 0), "м"], ["Тонн / цагираг", nf(R.tR, 0), "т"], ["Өрөмдлөгийн коэф.", nf(R.DF, 1), "т/м"], ["Тэсрэх бодис", nf(R.PF, 2), "кг/т"],
        ["ELOS (HW)", elosMeas != null ? nf(elosMeas, 2) + " (CMS)" : nf(P.eH, 2) + " (таамаг)", "м"], ["Бохирдол", dil != null ? nf(dil, 1) : nf(P.dil, 1) + "*", "%"], ["Авалт", oreB > 0 ? nf((oreM / oreB) * 100, 0) + " / " + nf(P.rec, 0) : nf(P.rec, 0) + "*", "%"],
        ["Олборлосон агуулга", nf(gm ?? P.gm, 2), o.u], ["Ачсан: хүдэр / хоосон", `${nf(oreM / 1000, 1)} / ${nf(wasteM / 1000, 2)}`, "мян.т"], ["LHD бүтээмж", nf(e.prod, 0), "т/ц"],
        ["Өртөг / NSR", `${nf(e.tot, 1)} / ${nf(e.nsr, 1)}`, "$/т"], ["NSR захын агуулга", nf(e.cut, 2), o.u], ["Ашиг", nfs(e.margin, 1), "$/т"]];
    },
    busy: () => st !== "idle" || !!trip,
    snap: () => ({ ringI, V_hw, V_fw, oreM, wasteM, oreB, oreLost, elosMeas, pile: S.pile, Vt: [S.Vt_hw, S.Vt_fw] }),
    load(s) {
      if (!s) return; build(); ringI = clamp(+s.ringI || 0, 0, S.rings.length); blasted = ringI; for (let i = 0; i < ringI; i++) { const m = S.rings[ord(i)]; m.visible = false; m.userData.fl.visible = false; }
      V_hw = +s.V_hw || 0; V_fw = +s.V_fw || 0; oreM = +s.oreM || 0; wasteM = +s.wasteM || 0; oreB = +s.oreB || 0; oreLost = +s.oreLost || 0; elosMeas = s.elosMeas == null ? null : +s.elosMeas;
      S.pile = S.rings.map((_, i) => { const p = s.pile?.[i]; return p ? { ore: +p.ore || 0, waste: +p.waste || 0, t0: +p.t0 || 1 } : null; }); [S.Vt_hw, S.Vt_fw] = (s.Vt || [0, 0]).map((v) => +v || 0); S.fx = 9; upd();
    },
    dispose() { kill(G); MATS.forEach((m) => { m.map?.dispose?.(); m.dispose(); }); texFW.dispose(); texHW.dispose(); tOre.dispose(); HEMI.dispose(); ROD.dispose(); },
  };
  return I;
};

/* ======================= mug.vent — уурхайн агааржуулалтын сүлжээ ======================= */
// Харди Кросс (ерөнхий): хамгийн богино модоор (BFS) бие даасан гогцоо олж, гогцооны засвар ΔQ-г давтана.
// br: [{a, b, R, fan(Q)→Па, dfan(Q), p0 (тогтмол эх үүсвэр, Па)}] · Q — салбарын урсгал (a→b чиглэл эерэг)
function hcLoops(nN, br) {
  const adj = Array.from({ length: nN }, () => []); br.forEach((b, i) => { adj[b.a].push(i); adj[b.b].push(i); });
  const par = new Array(nN).fill(-1), pbr = new Array(nN).fill(-1), dep = new Array(nN).fill(-1), tree = new Set(); dep[0] = 0; const qu = [0];
  while (qu.length) { const u = qu.shift(); for (const i of adj[u]) { const v = br[i].a === u ? br[i].b : br[i].a; if (dep[v] >= 0) continue; dep[v] = dep[u] + 1; par[v] = u; pbr[v] = i; tree.add(i); qu.push(v); } }
  const loops = [];
  br.forEach((c, ci) => {
    if (tree.has(ci) || dep[c.a] < 0 || dep[c.b] < 0) return;
    const L = [[ci, 1]]; let u = c.b, v = c.a; const up = [], dn = [];
    while (u !== v) { if (dep[u] >= dep[v]) { const t = pbr[u]; up.push([t, br[t].a === u ? 1 : -1]); u = par[u]; } else { const t = pbr[v]; dn.push([t, br[t].a === par[v] ? 1 : -1]); v = par[v]; } }
    loops.push(L.concat(up, dn.reverse()));
  });
  return loops;
}
function hcInit(br, loops, q0 = 10) { const Q = new Float64Array(br.length); loops.forEach((l) => l.forEach(([i, s]) => (Q[i] += s * q0))); return Q; }
function hcSweep(br, loops, Q) {
  let mx = 0;
  for (const l of loops) {
    let num = 0, den = 0;
    for (const [i, s] of l) { const b = br[i], q = Q[i]; num += s * (b.R * q * Math.abs(q) - (b.fan ? b.fan(q) : 0) - (b.p0 || 0)); den += 2 * b.R * Math.abs(q) - (b.dfan ? b.dfan(q) : 0); }
    const dq = -num / Math.max(den, 1e-6); for (const [i, s] of l) Q[i] += s * dq; mx = Math.max(mx, Math.abs(dq));
  }
  return mx;
}
const LINING = { shot: { n: "Торкрет (шотбетон)", k: 0.0037 }, blast: { n: "Тэсэлсэн чулуулаг (бэхэлгээгүй)", k: 0.012 }, timb: { n: "Модон бэхэлгээтэй", k: 0.03 } };
// Сэнсний шинж чанар n = хурд/нэрлэсэн; f(q) — нэрлэсэн хурдан дахь муруй (фен хууль: p(Q,n) = n²·f(Q/n))
const FANS = {
  axial: { n: "Тэнхлэгт сэнс Ø2 м (ир тохируулдаг)", f: (q) => 3000 + 2 * q - 0.14 * q * q, qs: 45, eta: 0.78, Qmax: 154 },
  cent: { n: "Төвөөс зугтах сэнс (хэвтээ ир)", f: (q) => 3600 - 0.5 * q - 0.16 * q * q, qs: 0, eta: 0.82, Qmax: 148 },
};
function fanP(F, n, Q) {
  if (n <= 0.01) return 0; const q = Math.max(0, Q) / n;
  let f = F.f(q); if (F.qs && q < F.qs) { const fs = F.f(F.qs); f = fs * (0.72 + 0.28 * q / F.qs); }
  return Math.max(0, n * n * f);
}
SIM.vent = (X) => {
  const PATM = 85000, MATS = [];
  const km = (m) => { m.userData.keep = true; MATS.push(m); return m; };
  const mTube = km(own(X, "#93c5fd", { op: 0.3, r: 0.2 })), mTubeW = km(own(X, "#fcd34d", { op: 0.34, r: 0.2 })), mGround = km(own(X, "#d9cdb8", { op: 0.07, r: 0.6 }));
  const mSnow = km(own(X, "#f8fafc", { r: 0.8 })), mSoil = km(own(X, "#c8b48a", { r: 0.9 })), mReg = km(own(X, "#ea580c", { r: 0.5, m: 0.2 })), mDoor = km(own(X, "#2563eb", { r: 0.5 }));
  X.add(plinth(X, 11.6, 6.2, { title: "Уурхайн агааржуулалтын сүлжээний макет", c: "#2f2925", tx: -3.4 }), -1.6, 0, 0);
  const SY = 5.0, gb = X.box(10.8, SY - 0.22, 5.4, mGround); gb.position.set(-1.6, 0.22, 0); gb.renderOrder = 1; X.g.add(gb); const gbe = new T.LineSegments(new T.EdgesGeometry(gb.geometry), lmat(X, "#8b7355", { op: 0.55 })); gbe.position.copy(gb.position); X.g.add(gbe);
  const surf = X.box(10.8, 0.12, 5.4, mSoil); surf.position.set(-1.6, SY - 0.06, 0); X.g.add(surf);
  X.tag(gb, "Чулуулгийн масс (тунгалаг зүсэлт) — малталтуудыг харуулахын тулд");

  /* ---- сүлжээний бүтэц ---- */
  // node: 0 = гадаргуу (атмосфер); w: ажлын байр (дизель, хүн, метан хуваарилалт)
  const NETS = {
    u: { n: "Энгийн U хэлбэр (орох–гарах ам)", nodes: 5, raise: [-4.0, -0.9], br: [
      { id: "Босоо ам (DC)", a: 0, b: 1, L: "D", A: 28, k: 0.02, sh: true, P: [[-5.6, SY, 0.9], [-5.6, 1.6, 0.9]] },
      { id: "Орох штрек", a: 1, b: 2, L: 2400, Af: 1, P: [[-5.6, 1.6, 0.9], [1.4, 1.6, 0.9]] },
      { id: "Мөргөц / камер W1", a: 2, b: 3, L: 600, Af: 0.8, w: 0, reg: "rA", P: [[1.4, 1.6, 0.9], [1.9, 1.6, 0], [1.4, 1.6, -0.9]] },
      { id: "Гарах штрек", a: 3, b: 4, L: 2400, Af: 1, P: [[1.4, 1.6, -0.9], [-4.0, 1.6, -0.9]] },
      { id: "Гарах ам (UC) + сэнс", a: 4, b: 0, L: "D", A: 12.6, k: 0.004, fan: true, P: [[-4.0, 1.6, -0.9], [-4.0, SY, -0.9]] },
      { id: "Хаалга (огтлол)", a: 1, b: 4, door: true, P: [[-5.6, 1.6, 0.9], [-5.0, 1.6, 0], [-4.0, 1.6, -0.9]] },
    ], W: [{ n: "W1", f: 1 }] },
    par: { n: "2 зэрэгцээ хэсэг (хоёр түвшин)", nodes: 5, raise: [-4.0, -0.9], br: [
      { id: "Босоо ам (DC)", a: 0, b: 1, L: "D", A: 28, k: 0.02, sh: true, P: [[-5.6, SY, 0.9], [-5.6, 1.4, 0.9]] },
      { id: "Орох штрек", a: 1, b: 2, L: 900, Af: 1, P: [[-5.6, 1.4, 0.9], [-3.0, 1.4, 0.9]] },
      { id: "Түвшин A (W1)", a: 2, b: 3, L: 2600, Af: 0.85, w: 0, reg: "rA", P: [[-3.0, 1.4, 0.9], [-2.6, 2.9, 0.9], [1.4, 2.9, 0.9], [1.9, 2.9, 0], [1.8, 1.4, -0.9]] },
      { id: "Түвшин B (W2)", a: 2, b: 3, L: 2200, Af: 0.85, w: 1, reg: "rB", boost: true, P: [[-3.0, 1.4, 0.9], [1.4, 1.4, 0.9], [1.9, 1.4, 0], [1.8, 1.4, -0.9]] },
      { id: "Гарах штрек", a: 3, b: 4, L: 1500, Af: 1, P: [[1.8, 1.4, -0.9], [-4.0, 1.4, -0.9]] },
      { id: "Гарах ам (UC) + сэнс", a: 4, b: 0, L: "D", A: 12.6, k: 0.004, fan: true, P: [[-4.0, 1.4, -0.9], [-4.0, SY, -0.9]] },
      { id: "Хаалга (огтлол)", a: 1, b: 4, door: true, P: [[-5.6, 1.4, 0.9], [-5.0, 1.4, 0], [-4.0, 1.4, -0.9]] },
    ], W: [{ n: "W1", f: 0.5 }, { n: "W2", f: 0.5 }] },
    net: { n: "5 салбарт сүлжээ (гүүр салбартай)", nodes: 5, raise: [2.6, -0.9], br: [
      { id: "Босоо ам (DC)", a: 0, b: 1, L: "D", A: 28, k: 0.02, sh: true, P: [[-5.6, SY, 0.9], [-5.6, 1.4, 0.9]] },
      { id: "e1 орох (дээд)", a: 1, b: 2, L: 1500, Af: 1, P: [[-5.6, 1.4, 0.9], [-4.6, 2.9, 0.9], [-1.4, 2.9, 0.9]] },
      { id: "e2 орох (доод)", a: 1, b: 3, L: 1200, Af: 1, P: [[-5.6, 1.4, 0.9], [-1.4, 1.4, 0.9]] },
      { id: "e3 диагональ (налуу)", a: 2, b: 3, L: 300, Af: 0.7, P: [[-1.4, 2.9, 0.9], [-1.0, 2.15, 0.2], [-1.4, 1.4, 0.9]] },
      { id: "e4 мөргөц W1 (дээд)", a: 2, b: 4, L: 1600, Af: 0.8, w: 0, reg: "rA", P: [[-1.4, 2.9, 0.9], [2.0, 2.9, 0.9], [2.6, 2.9, -0.2], [2.6, 1.4, -0.9]] },
      { id: "e5 мөргөц W2 (доод)", a: 3, b: 4, L: 1600, Af: 0.8, w: 1, reg: "rB", boost: true, P: [[-1.4, 1.4, 0.9], [1.8, 1.4, 0.9], [2.1, 1.4, -0.4], [2.6, 1.4, -0.9]] },
      { id: "Гарах ам (UC) + сэнс", a: 4, b: 0, L: "D", A: 12.6, k: 0.004, fan: true, P: [[2.6, 1.4, -0.9], [2.6, SY, -0.9]] },
      { id: "Хаалга (огтлол)", a: 1, b: 4, door: true, P: [[-5.6, 1.4, 0.9], [-5.6, 1.4, -0.9], [2.6, 1.0, -0.9], [2.6, 1.4, -0.9]] },
    ], W: [{ n: "W1", f: 0.55 }, { n: "W2", f: 0.45 }] },
  };
  const net = () => NETS[X.p.net] || NETS.u;
  let G = null, V = {}, Q = null, BR = [], loops = [], it = 0, solving = false, conv = [], fanOn = true, nAct = 1, meas = null, puff = null, r = rng(77), hist = [];
  const FLOW = streaks(X, 640, { len: 0.16, th: 0.03 }); X.g.add(FLOW.mesh);

  function air() {
    const D = +X.p.D, Ts = +X.p.Ts, heat = !!X.p.heat && Ts < 2, Tdc = (heat ? 2 : Ts) + 273.15 + 0.5 * D / 100, Tuc = 15 + 0.02 * D + 273.15;
    const rdc = PATM / (287 * Tdc), ruc = PATM / (287 * Tuc), rho = (rdc + ruc) / 2, NVP = GRAV * D * (rdc - ruc);
    return { D, Ts, heat, Tdc, Tuc, rdc, ruc, rho, NVP, rhoS: PATM / (287 * (Ts + 273.15)) };
  }
  function reqs() {
    const N = net(), kW = +X.p.kw, ch4 = +X.p.ch4 / 1000, people = 40;
    return N.W.map((w) => { const qd = 0.06 * kW * w.f, qp = people * w.f * 6 / 60, qm = ch4 * w.f / (0.01 - 0.0005); return { n: w.n, qd, qp, qm, req: Math.max(qd + qp, qm), ch4: ch4 * w.f }; });
  }
  function mkBranches() {
    const N = net(), a = air(), F = FANS[X.p.fan] || FANS.axial, n = fanOn ? +X.p.n / 100 : 0, Ad = +X.p.A, k = (LINING[X.p.lin] || LINING.blast).k, D = a.D;
    return N.br.map((b, i) => {
      const L = b.L === "D" ? D : b.L, A = b.A || Ad * (b.Af || 1), kk = b.k || k, Per = (b.sh ? 3.54 : 4.16) * Math.sqrt(A);
      let R = kk * L * Per / A ** 3 * (a.rho / 1.2) + (b.sh ? 0 : 2 * 1.0 * a.rho / (2 * A * A));
      if (b.reg) { const o = clamp(+X.p[b.reg] / 100, 0.05, 1); R += Math.max(0, 1.44 / (o * A) ** 2 - 1.44 / (A * A)); }
      if (b.door) R = X.p.door ? 0.02 : 40;
      const o = { ...b, i, L, A, R, Per, k: kk };
      if (b.fan) { o.fan = (q) => fanP(F, n, q); o.dfan = (q) => (fanP(F, n, q + 0.5) - fanP(F, n, q - 0.5)); }
      if (b.boost && X.p.boost) { o.fan = (q) => Math.max(0, 750 - 0.55 * Math.max(0, q) ** 2); o.dfan = (q) => -1.1 * Math.max(0, q); }
      if (b.sh) o.p0 = a.NVP;
      return o;
    });
  }
  function solveNow() { BR = mkBranches(); loops = hcLoops(net().nodes, BR); if (!Q || Q.length !== BR.length) Q = hcInit(BR, loops, 20); for (let k = 0; k < 200; k++) if (hcSweep(BR, loops, Q) < 1e-4) break; }
  function res() {
    const a = air(), F = FANS[X.p.fan] || FANS.axial, n = fanOn ? +X.p.n / 100 : 0, fb = BR.find((b) => b.fan && !b.boost) || BR[BR.length - 1], fi = BR.indexOf(fb);
    const Qt = Math.abs(Q[fi]), pf = fb.fan ? fb.fan(Q[fi]) : 0, Pair = pf * Qt / 1000, Psh = Pair / F.eta, cost = Psh * 8760 * 250 / 1e6;
    const heatMW = a.heat ? a.rhoS * Qt * 1.005 * (2 - a.Ts) / 1000 : 0, Req = (pf + a.NVP) / Math.max(1, Qt * Qt);
    const W = reqs().map((w, j) => { const b = BR.find((x) => x.w === j), q = b ? Math.abs(Q[b.i]) : 0; return { ...w, q, C: q > 0.01 ? (w.ch4 / q * 100 + 0.05) : 99, b }; });
    const stall = F.qs && n > 0 && Qt / n < F.qs;
    return { a, F, n, fb, fi, Qt, pf, Pair, Psh, cost, heatMW, Req, W, stall };
  }

  /* ---- 3D ---- */
  function build() {
    kill(G); G = new T.Group(); X.g.add(G); V = { tubes: [], regs: {}, haze: [], wp: [] };
    const N = net(), a = air(), cold = a.Ts < 0;
    surf.material = cold ? mSnow : mSoil;
    N.br.forEach((b, i) => {
      const A = b.A || +X.p.A * (b.Af || 1), rad = clamp(0.045 * Math.sqrt(A), 0.1, 0.26);
      const pts = b.P.map((p) => new T.Vector3(...p)), curve = pts.length > 2 ? new T.CatmullRomCurve3(pts, false, "catmullrom", 0.1) : new T.LineCurve3(pts[0], pts[1]);
      const m = new T.Mesh(new T.TubeGeometry(curve, pts.length > 2 ? 40 : 4, b.door ? rad * 0.7 : rad, 12, false), b.w != null ? mTubeW : mTube); m.renderOrder = 3; G.add(m);
      X.tag(m, `${b.id}: ${b.L === "D" ? "L = гүн" : "L = " + b.L + " м"}, A = ${nf(A, 1)} м²`); V.tubes.push({ m, curve, b });
      if (b.reg) { const p = curve.getPoint(0.85), rg = X.box(0.06, rad * 2.1, rad * 2.1, mReg); rg.position.copy(p); rg.position.y -= rad * 1.05; G.add(rg); X.tag(rg, `Тохируулагч хаалт (${b.reg === "rA" ? "A" : "B"}) — нээлт параметрээр`); V.regs[b.reg] = { rg, rad }; }
      if (b.door) { const p = curve.getPoint(0.5), dg = new T.Group(); dg.position.copy(p); dg.position.y -= rad * 0.7; G.add(dg); const dd = X.box(0.04, rad * 1.4, rad * 1.4, mDoor); dd.geometry.translate(0, 0, rad * 0.7); dg.add(dd); V.door = dg; X.tag(dd, "Агааржуулалтын хаалга — онгорхой үлдвэл агаар богино холбоогоор шууд гарах ам руу орно"); }
      if (b.w != null) { const p = curve.getPoint(0.5), L = lhdModel(X); L.g.scale.setScalar(0.035); L.g.position.set(p.x, p.y - rad + 0.01, p.z); L.g.rotation.y = 0.6; G.add(L.g); V.wp[b.w] = { p, L };
        const hz = new T.Mesh(new T.SphereGeometry(1, 18, 12), basic(X, { c: "#a78bfa", op: 0 })); hz.position.copy(p); hz.scale.set(0.55, 0.3, 0.55); G.add(hz); V.haze[b.w] = hz; }
    });
    FLOW.setPaths(V.tubes.map((t) => ({ pts: t.curve.getPoints(t.b.P.length > 2 ? 24 : 2).map((v) => [v.x, v.y, v.z]) })));
    // толгой (DC) ба сэнсний байр (UC)
    const sx = -5.6, sz = 0.9, hf = new T.Group(); hf.position.set(sx, SY, sz); G.add(hf);
    [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].forEach(([x, z]) => { const l = new T.Mesh(ROD, X.mat("#64748b", { m: 0.6 })); seg(l, x, 0, z, x * 0.3, 1.6, z * 0.3); l.scale.x = l.scale.z = 0.035; hf.add(l); });
    const wh = X.cyl(0.18, 0.18, 0.06, "#334155", { m: 0.5 }); wh.rotation.x = Math.PI / 2; wh.position.set(0, 1.62, 0); hf.add(wh); X.tag(hf, "Агаар оруулах босоо амны цамхаг (downcast)");
    const ht = X.rbox(0.9, 0.55, 0.6, 0.05, "#e5e7eb", { r: 0.5 }); ht.position.set(sx + 0.9, SY, sz + 0.6); G.add(ht); V.heater = X.box(0.6, 0.2, 0.02, own(X, "#7f1d1d", { e: "#ff4d1f", ei: 0 })); V.heater.position.set(sx + 0.9, SY + 0.2, sz + 0.91); G.add(V.heater); X.tag(ht, "Агаар халаагч (өвөл орох агаарыг +2 °C хүртэл)");
    const [rx, rz] = N.raise, fh = new T.Group(); fh.position.set(rx, SY, rz); G.add(fh);
    fh.add(X.rbox(1.1, 0.8, 0.9, 0.05, "#cbd5e1", { r: 0.5 }));
    const duct = X.cyl(0.32, 0.32, 1.3, "#94a3b8", { m: 0.5, r: 0.4, seg: 24 }); duct.rotation.z = -Math.PI / 2; duct.position.set(0.3, 0.55, 0); fh.add(duct);
    const ev = X.cyl(0.62, 0.32, 1.0, "#64748b", { m: 0.5, r: 0.4, open: true, side: 2, seg: 24 }); ev.position.set(1.6, 0.55, 0); ev.rotation.z = Math.PI / 4; fh.add(ev);
    V.fan = fanModel(X, 0.3); V.fan.g.position.set(1.0, 0.55, 0); fh.add(V.fan.g);
    X.tag(fh, "Гол сэнсний байр (сорох), эвазе диффузор — " + (FANS[X.p.fan] || FANS.axial).n);
    // анемометр + манометр (сонгосон салбар)
    V.anem = new T.Group(); G.add(V.anem); const st = X.cyl(0.015, 0.015, 0.5, "#111827"); V.anem.add(st); V.prop = new T.Group(); V.prop.position.y = 0.52; V.anem.add(V.prop);
    for (let i = 0; i < 4; i++) { const bl = X.box(0.12, 0.01, 0.04, "#f59e0b"); bl.geometry.translate(0.06, 0, 0); bl.rotation.y = i * Math.PI / 2; V.prop.add(bl); }
    const sc = X.text(`Гүн ${a.D} м (босоо масштаб схемчилсэн)`, { w: 1.6, size: 36, color: "#f8fafc", bg: "#334155" }); sc.position.set(2.6, 0.32, 3.12); G.add(sc);
    shadow(G);
  }
  const ROD = keep(new T.CylinderGeometry(1, 1, 1, 6)); ROD.translate(0, 0.5, 0);
  const LB = [X.label("Гол сэнс", [0, 0, 0]), X.label("Орох ам", [-5.6, SY + 1.9, 0.9]), X.label("", [0, 0, 0], { cls: "big" })];

  const bd = board(X, 4.4, 3.0, { px: 1100, y: 1.0 }); X.add(bd.g, 6.1, 0, -1.4, -0.5); X.tag(bd.g, "Самбар: сэнсний ба уурхайн шинж чанарын муруй, ажлын цэг");
  function drawBoard() {
    const R0 = res(), F = R0.F, n = R0.n, a = R0.a;
    bd.scr.set((c, W, H) => {
      txt(c, "Сэнс ∩ уурхайн шинж чанар", 22, 28, { f: F2(30) });
      const fc = [], fcn = [], mc = []; for (let q = 0; q <= 160; q += 2.5) { fc.push([q, fanP(F, n, q)]); fcn.push([q, fanP(F, n, q) + a.NVP]); mc.push([q, R0.Req * q * q]); }
      gplot(c, 6, 50, W - 12, H - 56, [{ pts: fc, c: "#2563eb", w: 4 }, { pts: fcn, c: "#0891b2", w: 2.5, dash: [9, 6] }, { pts: mc, c: "#dc2626", w: 4 }, { pts: [[R0.Qt, R0.pf]], c: "#111827", dots: 11, line: false }],
        { xr: [0, 160], yr: [-400, 4200], xl: "Агаарын хэмжээ Q, м³/с", yl: "Даралт, Па", fs: 22,
          over: (sx, sy) => { txt(c, `Q = ${nf(R0.Qt, 1)} м³/с, p = ${nf(R0.pf, 0)} Па`, sx(R0.Qt) + 14, sy(R0.pf) - 22, { f: F2(24), halo: "#fff", hw: 6 }); if (R0.stall) txt(c, "⚠ СТАЛЛ (тогтворгүй муж)", sx(8), sy(3600), { f: F2(26), c: "#b91c1c" });
            txt(c, "сэнс", sx(130), sy(fanP(F, n, 130)) - 18, { f: F2(20), c: "#2563eb" }); txt(c, "сэнс + NVP", sx(4), sy(fanP(F, n, 4) + a.NVP) - 20, { f: F2(20), c: "#0891b2" }); txt(c, "уурхай p = R·Q²", sx(118), sy(R0.Req * 118 * 118) + 26, { f: F2(20), c: "#dc2626" }); } });
    });
  }
  const F2 = (px) => F(px, 800);
  function plotChart() {
    const R0 = res(), F = R0.F, n = R0.n, a = R0.a;
    if (X.p.cv === "bars") {
      X.chartCfg({ x: "Ажлын байр", y: "Агаар, м³/с", type: "line", logy: false, xr: null, yr: null, lines: [], series: [{ n: "" }] });
      X.bars(R0.W.flatMap((w) => [[w.n + " шаард.", +w.req.toFixed(1), "#94a3b8"], [w.n + " бодит", +w.q.toFixed(1), w.q >= w.req ? "#16a34a" : "#dc2626"]]));
    } else if (X.p.cv === "hc") {
      X.bars(null);
      X.chartCfg({ x: "Харди Кроссын давталт", y: "max |ΔQ|, м³/с (лог)", type: "both", logy: true, xr: null, yr: null, lines: [{ y: 0.01, n: "ε = 0.01", c: "#64748b" }], series: [{ n: "засвар ΔQ", c: "#7c3aed" }] });
      X.plotSet(0, conv);
    } else {
      X.bars(null);
      X.chartCfg({ x: "Q, м³/с", y: "Даралт, Па", type: "line", logy: false, xr: [0, 160], yr: [-400, 4200], lines: [{ y: 0, c: "#94a3b8" }], series: [{ n: "Сэнс", c: "#2563eb" }, { n: "Сэнс + NVP", c: "#0891b2" }, { n: "Уурхай R·Q²", c: "#dc2626" }, { n: "Ажлын цэг", c: "#111827" }] });
      const fc = [], fcn = [], mc = []; for (let q = 0; q <= 160; q += 2.5) { fc.push([q, fanP(F, n, q)]); fcn.push([q, fanP(F, n, q) + a.NVP]); mc.push([q, R0.Req * q * q]); }
      X.plotSet(0, fc); X.plotSet(1, fcn); X.plotSet(2, mc); X.plotSet(3, [[R0.Qt, R0.pf]]);
    }
  }
  function updVis() {
    const R0 = res();
    V.tubes.forEach((t, j) => { const b = BR[j], q = Q[j], v = Math.abs(q) / b.A, colr = v < 0.25 ? "#94a3b8" : ramp(clamp(v / 9, 0, 1)); FLOW.set(j, Math.abs(q) < 0.05 ? 0 : Math.sign(q) * (0.25 + Math.min(v, 12) * 0.13), colr); });
    R0.W.forEach((w, j) => { const hz = V.haze[j]; if (!hz) return; const def = clamp(1 - w.q / Math.max(1, w.req), 0, 1), ch = clamp((w.C - 0.5) / 1.5, 0, 1); hz.material.opacity = Math.min(0.6, 0.55 * Math.max(def, ch)); hz.material.color.copy(X.col(ch > def ? "#a78bfa" : "#6b7280")); });
    Object.entries(V.regs).forEach(([k, o]) => { const f = clamp(+X.p[k] / 100, 0.05, 1); o.rg.scale.set(1, 1 - f * 0.92, 1); });
    if (V.door) V.door.rotation.y = X.p.door ? 1.4 : 0;
    V.heater.material.emissiveIntensity = R0.a.heat ? 1.6 : 0;
    const sel = clamp(+X.p.sel, 0, V.tubes.length - 1), t = V.tubes[sel]; if (t) { const p = t.curve.getPoint(0.42); V.anem.position.set(p.x, p.y - 0.25, p.z); }
    const [rx, rz] = net().raise; LB[0].pos[0] = rx + 1; LB[0].pos[1] = SY + 1.6; LB[0].pos[2] = rz;
    setL(LB[0], `Гол сэнс · ${nf(R0.Qt, 1)} м³/с · ${nf(R0.pf, 0)} Па`); LB[2].pos[0] = t ? t.curve.getPoint(0.42).x : 0; LB[2].pos[1] = t ? t.curve.getPoint(0.42).y + 0.55 : 0; LB[2].pos[2] = t ? t.curve.getPoint(0.42).z : 0;
    setL(LB[2], t ? `${BR[sel].id}: ${nf(Math.abs(Q[sel]), 1)} м³/с · ${nf(Math.abs(Q[sel]) / BR[sel].A, 2)} м/с` : "");
  }
  function refresh(full) { if (!solving) solveNow(); updVis(); if (full !== false) { drawBoard(); plotChart(); } }
  function record() {
    const R0 = res(), rq = reqs();
    BR.forEach((b, i) => { const w = b.w != null ? rq[b.w] : null; X.row([b.id, b.L, +b.A.toFixed(1), +b.R.toFixed(5), +Q[i].toFixed(2), +(b.R * Q[i] * Math.abs(Q[i])).toFixed(1), +(Math.abs(Q[i]) / b.A).toFixed(2), w ? +w.req.toFixed(1) : "—"]); });
    X.step(4);
    const bad = R0.W.filter((w) => w.q < w.req);
    X.result(`Ажлын цэг: Q = <b>${nf(R0.Qt, 1)} м³/с</b>, p<sub>сэнс</sub> = <b>${nf(R0.pf, 0)} Па</b>, NVP = ${nfs(R0.a.NVP, 0)} Па → агаарын чадал ${nf(R0.Pair, 0)} кВт, голын чадал ${nf(R0.Psh, 0)} кВт (η = ${R0.F.eta}), жилд ≈ ${nf(R0.cost, 0)} сая ₮ (250 ₮/кВт·ц — жишээ). ` +
      (bad.length ? `⚠️ Агаар дутагдаж байна: ${bad.map((w) => `${w.n} ${nf(w.q, 1)} < ${nf(w.req, 1)} м³/с`).join(", ")}. ` : "Бүх ажлын байр шаардлага хангана. ") + (X.p.door ? "⚠️ Хаалга онгорхой — агаар богино холбоогоор алдагдаж байна. " : "") + (R0.stall ? "⚠️ Сэнс сталлын мужид. " : "") +
      `Агаарын зардал Q³-тай пропорциональ: эсэргүүцлийг 2 дахин бууруулах нь том сэнснээс хамаагүй үр ашигтай.`);
  }

  const I = {
    title: "Далд уурхайн агааржуулалт: Аткинсоны тэгшитгэл, сүлжээний тооцоо, сэнсний ажлын цэг, байгалийн татлага",
    goal: "Малталтын урт, огтлол, барзгарлаар <b>аэродинамик эсэргүүцэл</b>-ийг тооцоолж цуваа/зэрэгцээ холболт, энгийн сүлжээний <b>агаарын хуваарилалт</b>-ыг Харди Кроссын аргаар бодох; уурхайн шинж чанарын муруйг <b>сэнсний муруй</b>-тай огтлолцуулж ажлын цэг, чадлыг тодорхойлох; дизель техник, метан, тоосоор <b>шаардлагатай агаарын хэмжээ</b>-г тогтоож, тохируулагч хаалт, өвлийн байгалийн татлага, агаар халаалтын хэрэгцээг үнэлэх.",
    kit: ["Агааржуулалтын сүлжээний стенд (тунгалаг сувгууд, тохируулагч хаалт, хаалга)", "Гол ба туслах сэнс (давтамж хувиргагчтай)", "Анемометр (далбаат, дулааны)", "Пито хоолой + микроманометр, барометр, психрометр", "Утааны хоолой", "Метан, CO хэмжигч"],
    theory: "<p><b>Аткинсон:</b> Δp = R·Q², R = k·L·Per/A³·(ρ/1.2) (Н·с²/м⁸); k (кг/м³): гөлгөр бетон 0.003–0.004, тэсэлсэн чулуулаг 0.010–0.016, модон бэхэлгээ 0.02–0.04, конвейертэй 0.02; цохилтын алдагдал X·ρv²/2. Цуваа R = ΣR; зэрэгцээ 1/√R<sub>eq</sub> = Σ1/√R<sub>i</sub>; хуваарилалт Q<sub>i</sub> = Q·√(R<sub>eq</sub>/R<sub>i</sub>).</p>" +
      "<p><b>Харди Кросс</b> (гогцоо бүрт): ΔQ = −Σ(R·Q·|Q| − p<sub>сэнс</sub> − NVP)/Σ(2·R·|Q| + S<sub>сэнс</sub>), S — сэнсний муруйн налалт; гогцоог хамгийн богино модны хөвч бүрээр автоматаар үүсгэнэ.</p>" +
      "<p><b>Сэнс:</b> агаарын чадал = Δp·Q; голын чадал = Δp·Q/η; P ∝ Q³ (агаарыг 2 дахин — чадал 8 дахин). Фен хууль: Q ∝ n, p ∝ n², P ∝ n³; ажлын цэг = сэнсний муруй ∩ p = R·Q²; тэнхлэгт сэнсний сталлын муж (муруйн өгсөх хэсэг) — тогтворгүй.</p>" +
      "<p><b>Байгалийн татлага</b> NVP ≈ g·H·(ρ<sub>орох</sub> − ρ<sub>гарах</sub>), ρ = p/(287·T) (Монголын өндөрлөгт p ≈ 85 кПа; өвөл −30 °C-т хэдэн зуун Па). Халаалт Q<sub>h</sub> = ρ·Q·c<sub>p</sub>·(T<sub>set</sub> − T<sub>amb</sub>) (c<sub>p</sub> 1.005 кЖ/кг·К; +2 °C хүртэл).</p>" +
      "<p><b>Шаардлага:</b> дизель 0.06 м³/с·кВт (0.04–0.08); метан Q = q<sub>CH₄</sub>/(C<sub>зөвш</sub> − C<sub>ор</sub>) (гарах ≤ 1 %, орох 0.5 %); хүн бүрт 6 м³/мин; хурд ≥ 0.25–0.5 м/с, явган замд ≤ 6–8 м/с. Тохируулагч хаалтын нээлт A<sub>r</sub> ≈ 1.2·Q/√Δp<sub>r</sub>.</p>" +
      "<p><i>Ойлголт:</i> агаарын зардал тоо хэмжээний кубтэй — эсэргүүцлийг хоёр дахин бууруулах (том/гөлгөр малталт) нь том сэнснээс хамаагүй үнэ цэнэтэй; агаар үргэлж хялбар замаар явдаг тул ганц онгорхой хаалга бүх уурхайг «агааргүй» болгоно.</p>",
    safety: "Сэнс зогсоход хүмүүсийг цэвэр агаарын урсгал руу гаргах; метан 1 %-иас дээш бол цахилгааныг таслах, 2 %-д хүмүүсийг гаргах; агааржуулалтын хаалгыг онгорхой орхихгүй; тэсэлгээний дараах хий сарнитал орохгүй.",
    steps: ["Салбар бүрийн урт, огтлол, k-г оруулж R-ийг тооцоолно", "Анемометр, Пито хоолойгоор агаарын хэмжээ, даралтын уналтыг хэмжиж R-ийг шалгана", "Сүлжээг Харди Кроссоор бодож хэмжилттэй тулгана", "Сэнсний муруйтай огтлолцуулж ажлын цэгийг тогтооно", "Ажлын мөргөцгүүдийн шаардлагатай агаарыг тооцоолж тохируулагч хаалтаар хуваарилна", "Өвлийн байгалийн татлага, халаалтын чадлыг үнэлнэ"],
    params: [
      { k: "net", n: "Сүлжээ", opts: Object.entries(NETS).map(([k, v]) => [k, v.n]), v: "u" },
      { k: "A", n: "Штрекийн огтлол A", u: "м²", min: 9, max: 30, step: 1, v: 20 },
      { k: "lin", n: "Хананы бэхэлгээ (k)", opts: Object.entries(LINING).map(([k, v]) => [k, `${v.n} — k = ${v.k}`]), v: "blast" },
      { k: "fan", n: "Гол сэнс", opts: Object.entries(FANS).map(([k, v]) => [k, v.n]), v: "axial" },
      { k: "n", n: "Сэнсний хурд", u: "%", min: 50, max: 110, step: 1, v: 100 },
      { k: "rA", n: "Тохируулагч A (W1) нээлт", u: "%", min: 5, max: 100, step: 1, v: 100 },
      { k: "rB", n: "Тохируулагч B (W2) нээлт", u: "%", min: 5, max: 100, step: 1, v: 100 },
      { k: "kw", n: "Дизель техникийн чадал", u: "кВт", min: 0, max: 3000, step: 50, v: 1200 },
      { k: "ch4", n: "Метан ялгаралт", u: "л/с", min: 0, max: 200, step: 5, v: 0 },
      { k: "D", n: "Гүн", u: "м", min: 100, max: 1300, step: 50, v: 400 },
      { k: "Ts", n: "Гадаргын агаарын T", u: "°C", min: -40, max: 30, step: 1, v: -25 },
      { k: "heat", n: "Орох агаарыг +2 °C хүртэл халаах", bool: true, v: true },
      { k: "boost", n: "Туслах (booster) сэнс W2-д", bool: true, v: false },
      { k: "door", n: "Хаалга онгорхой (богино холбоо)", bool: true, v: false },
      { k: "sel", n: "Хэмжих салбар №", min: 0, max: 7, step: 1, v: 2 },
      { k: "cv", n: "График", opts: [["fan", "Сэнс ∩ уурхай (ажлын цэг)"], ["bars", "Шаардлагатай ба бодит агаар"], ["hc", "Харди Кроссын нийлэлт"]], v: "fan" },
    ],
    actions: [{ k: "fan", n: "Сэнсийг зогсоох", icon: "stop" }, { k: "meas", n: "Хэмжих: Q (анемометр) ба Δp", pri: true, icon: "play" }, { k: "solve", n: "Сүлжээг бодох (Харди Кросс)", icon: "play" }, { k: "bal", n: "Тохируулагчаар хуваарилах", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "plus" }, { k: "stop", n: "Сэнс зогсох хувилбар", icon: "stop" }],
    chart: { x: "Q, м³/с", y: "Даралт, Па", type: "line", xr: [0, 160], yr: [-400, 4200], series: [{ n: "Сэнс", c: "#2563eb" }, { n: "Сэнс + NVP", c: "#0891b2" }, { n: "Уурхай R·Q²", c: "#dc2626" }, { n: "Ажлын цэг", c: "#111827" }] },
    cols: ["Салбар", "L, м", "A, м²", "R, Н·с²/м⁸", "Q, м³/с", "Δp, Па", "v, м/с", "Шаардлагатай Q"],
    view: { pos: [1.2, 9.4, 16.2], target: [-1.2, 2.5, 0] },
    reset() { r = rng(77); fanOn = true; nAct = +X.p.n / 100; Q = null; solving = false; conv = []; meas = null; puff && (puff.m.visible = false); build(); solveNow(); X.act("fan", { n: "Сэнсийг зогсоох", on: false }); X.result(null); refresh(); },
    onParam(k) {
      if (k === "net") { Q = null; build(); X.setParam("sel", 2); }
      else if (k === "A" || k === "Ts") { const keepQ = Q; build(); Q = keepQ; }
      if (k === "Ts" || k === "heat") X.step(5);
      if (k === "rA" || k === "rB") X.step(4);
      refresh();
    },
    onAction(k) {
      if (k === "fan" || k === "stop") {
        fanOn = k === "stop" ? false : !fanOn; X.act("fan", { n: fanOn ? "Сэнсийг зогсоох" : "Сэнсийг асаах", on: !fanOn }); refresh();
        if (!fanOn) X.note(`Сэнс зогслоо: зөвхөн байгалийн татлага (NVP = ${nfs(air().NVP, 0)} Па) — Q = ${nf(res().Qt, 1)} м³/с. Хүмүүсийг цэвэр агаар руу гаргана!`, true);
      } else if (k === "meas") {
        const sel = clamp(+X.p.sel, 0, BR.length - 1), b = BR[sel], qm = Q[sel] * (1 + gss(r) * 0.03), dp = b.R * Q[sel] * Math.abs(Q[sel]) * (1 + gss(r) * 0.03), Rm = Math.abs(dp) / Math.max(1e-6, qm * qm);
        meas = { sel, qm, dp, Rm }; X.row([b.id + " (хэмжилт)", b.L, +b.A.toFixed(1), +Rm.toFixed(5), +qm.toFixed(2), +dp.toFixed(1), +(Math.abs(qm) / b.A).toFixed(2), b.w != null ? +reqs()[b.w].req.toFixed(1) : "—"]);
        X.note(`${b.id}: Q = ${nf(qm, 2)} м³/с (анемометрийн траверс), Δp = ${nf(dp, 1)} Па → R = ${nf(Rm, 5)} Н·с²/м⁸ (тооцоо ${nf(b.R, 5)})`); X.step(0); X.step(1);
        const t = V.tubes[sel]; if (t && Math.abs(Q[sel]) > 0.05) { puff = puff || { m: (() => { const m = new T.Mesh(new T.SphereGeometry(0.12, 12, 8), basic(X, { c: "#e5e7eb", op: 0.75 })); X.g.add(m); return m; })() }; puff.t = t; puff.u = Q[sel] > 0 ? 0 : 1; puff.dir = Math.sign(Q[sel]); puff.v = Math.abs(Q[sel]) / b.A; puff.m.visible = true; }
      } else if (k === "solve") { BR = mkBranches(); loops = hcLoops(net().nodes, BR); Q = hcInit(BR, loops, 5); it = 0; conv = []; solving = true; X.setParam("cv", "hc"); plotChart(); X.step(2); }
      else if (k === "bal") {
        const N = net(); if (N.W.length < 2) { X.note("U сүлжээнд ганц ажлын байр — тохируулагчаар хувааргүй (зөвхөн сэнсний хурдаар)", true); }
        for (let s = 0; s < 40; s++) { solveNow(); const R0 = res(); let ch = false; R0.W.forEach((w) => { const b = w.b; if (!b?.reg) return; const ratio = w.q / Math.max(1, w.req), o = +X.p[b.reg]; const tot = R0.W.reduce((a, z) => a + z.q / Math.max(1, z.req), 0) / R0.W.length; if (ratio > tot * 1.04 && o > 6) { X.p[b.reg] = Math.max(5, Math.round(o * 0.9)); ch = true; } else if (ratio < tot * 0.96 && o < 100) { X.p[b.reg] = Math.min(100, Math.round(o * 1.12 + 1)); ch = true; } }); if (!ch) break; }
        X.setParam("rA", X.p.rA); X.setParam("rB", X.p.rB); refresh(); X.step(4); X.note(`Тохируулагч: A ${X.p.rA} %, B ${X.p.rB} % — агаарыг шаардлагын харьцаагаар хуваарилав`);
      } else if (k === "rec") record();
    },
    tick(dt) {
      if (solving) { it += dt; if (it > 0.12) { it = 0; const mx = hcSweep(BR, loops, Q); conv.push([conv.length + 1, Math.max(mx, 1e-5)]); if (X.p.cv === "hc") X.plotSet(0, conv); updVis(); if (mx < 0.01 || conv.length > 60) { solving = false; for (let k2 = 0; k2 < 100; k2++) if (hcSweep(BR, loops, Q) < 1e-5) break; refresh(); X.note(`Харди Кросс ${conv.length} давталтаар нийлэв (max |ΔQ| < 0.01 м³/с)`); X.step(3); } } }
      FLOW.upd(dt);
      const R0 = BR.length ? res() : null; if (V.fan && R0) { nAct = lerp(nAct, R0.n, Math.min(1, dt * 1.5)); V.fan.rotor.rotation.x += dt * nAct * 40; }
      if (V.prop && meas) V.prop.rotation.y += dt * 2 * Math.abs(Q[clamp(+X.p.sel, 0, BR.length - 1)] / BR[clamp(+X.p.sel, 0, BR.length - 1)].A) * 6;
      if (puff?.m.visible) { const L = puff.t.curve.getLength(); puff.u += puff.dir * dt * (0.25 + puff.v * 0.13) / L; if (puff.u < 0 || puff.u > 1) puff.m.visible = false; else { const p = puff.t.curve.getPoint(clamp(puff.u, 0, 1)); puff.m.position.copy(p); puff.m.scale.setScalar(1 + 0.6 * Math.abs(puff.u - (puff.dir > 0 ? 0 : 1))); } }
    },
    read() {
      if (!BR.length) return [];
      const R0 = res(), out = [["Нийт агаар Q", nf(R0.Qt, 1), "м³/с"], ["Сэнсний даралт", nf(R0.pf, 0), "Па"], ["Агаарын / голын чадал", `${nf(R0.Pair, 0)} / ${nf(R0.Psh, 0)}`, "кВт"], ["Эрчим хүчний зардал", nf(R0.cost, 0), "сая ₮/жил"], ["Байгалийн татлага NVP", nfs(R0.a.NVP, 0), "Па"], ["Халаагчийн чадал", nf(R0.heatMW, 2), "МВт"], ["R_eq (сүлжээ)", nf(R0.Req, 4), "Н·с²/м⁸"]];
      R0.W.forEach((w) => out.push([`${w.n}: Q / шаард.`, `${nf(w.q, 1)} / ${nf(w.req, 1)}`, "м³/с"], [`${w.n}: CH₄`, X.p.ch4 > 0 ? nf(Math.min(w.C, 99), 2) : "0.05", "%"]));
      const vmax = Math.max(...BR.filter((b) => !b.door && !b.sh && !b.fan).map((b) => Math.abs(Q[b.i]) / b.A)), vmin = Math.min(...BR.filter((b) => !b.door).map((b) => Math.abs(Q[b.i]) / b.A));
      out.push(["Хурд min / max (штрек)", `${nf(vmin, 2)} / ${nf(vmax, 1)}`, "м/с"], ["Шалгуур", [vmin < 0.25 ? "v < 0.25" : "", vmax > 8 ? "v > 8 м/с" : "", R0.W.some((w) => w.C > 1) ? "CH₄ > 1 %" : "", R0.W.some((w) => w.q < w.req) ? "агаар дутуу" : "", R0.stall ? "сталл" : ""].filter(Boolean).join(", ") || "✓ хангана"]);
      if (meas) out.push(["Хэмжсэн R", nf(meas.Rm, 5), "Н·с²/м⁸"]);
      return out;
    },
    busy: () => solving,
    snap: () => ({ fanOn, Q: Q ? Array.from(Q) : null, meas }),
    load(s) { if (!s) return; fanOn = s.fanOn !== false; build(); solveNow(); if (Array.isArray(s.Q) && s.Q.length === BR.length) Q = Float64Array.from(s.Q.map((v) => +v || 0)); meas = s.meas || null; X.act("fan", { n: fanOn ? "Сэнсийг зогсоох" : "Сэнсийг асаах", on: !fanOn }); refresh(); },
    dispose() { kill(G); if (puff) kill(puff.m); MATS.forEach((m) => m.dispose()); ROD.dispose(); },
  };
  return I;
};

/* ======================= mug.cave — блок нураалт (block caving) ======================= */
// Таталцлын урсгал: 2D торон дээрх стохастик эсийн автомат (хоосон зайн тархалт — void diffusion). Хүдрийн маркерын
// давхаргууд (өнгөт хайрга) гаргах цэгт хоосон зай үүсэхэд дээрээс (дээд/хажуугийн диагональ) доош шилжинэ → гаргалтын эллипсоид.
const FRAG = { fine: { n: "Нарийн бутлагдал (< 0.5 м³)", idz: 6.5, hu: 0.05 }, med: { n: "Дунд бутлагдал (0.5–2 м³)", idz: 9.5, hu: 0.2 }, coarse: { n: "Бүдүүн бутлагдал (> 2 м³)", idz: 12, hu: 0.6 } };
const DSTR = { uni: { n: "Жигд гаргалт (ээлжлэн)", C: 1.0 }, hg: { n: "Өндөр агуулгатыг түрүүлж", C: 0.6 }, side: { n: "Нэг талаас хурдан", C: 0.5 }, rand: { n: "Санамсаргүй (хяналтгүй)", C: 0.35 } };
function prismZ(pts, z0, z1, m) { // [[x,y],…] олон өнцөгтийг z тэнхлэгийн дагуу шахна
  const sh = new T.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const g = new T.ExtrudeGeometry(sh, { depth: Math.max(1e-3, z1 - z0), bevelEnabled: false, steps: 1 }); g.translate(0, 0, z0); return new T.Mesh(g, m);
}
SIM.cave = (X) => {
  const NDP = 8, CW = 5, NX = NDP * CW, NO = 72, NC = 12, NY = NO + NC, N = NX * NY, RHO = 2.7, DPS = 60; // DPS — симуляцийн хоног / сек
  const MATS = [], km = (m) => { m.userData.keep = true; MATS.push(m); return m; };
  const mat = new Uint8Array(N), gr = new Float32Array(N), bd = new Uint8Array(N), U = new Uint8Array(NX), dirty = new Uint8Array(N), DL = [];
  const ix = (x, y) => y * NX + x, mov = (i) => mat[i] === 1 || mat[i] === 2, mark = (i) => { if (!dirty[i]) { dirty[i] = 1; DL.push(i); } };
  let subN = 0, starve = 0, r = rng(9001), drawOn = false, ucOn = false, Auc = 0, hb = 2, cprog = 0, days = 0, nHang = 0, ped = null, revealed = false, lastPct = 0, alarm = 0, rowPtr = 0, rw = null, rwT = 0, bt = false;
  const credit = new Float64Array(NDP), hang = new Float64Array(NDP), wts = new Float64Array(NDP);
  const A = { t: 0, ore: 0, waste: 0, metal: 0 }, WIN = { t: 0, m: 0 }; let curves = {}, dil = [];

  /* ---- үзүүлэлтүүд ---- */
  const P = () => {
    const sp = +X.p.sp, Hc = +X.p.Hc, s = +X.p.sw, fr = FRAG[X.p.frag] || FRAG.med, Ly = 1.2 * sp, cw = sp / CW, ch = Hc / NO;
    const HRc = 0.55 * +X.p.M + 2, W = +X.p.fpW, Lf = +X.p.fpL, Afp = W * Lf, l = Math.min(Lf, Auc / W), HR = l > 0 ? l * W / (2 * (l + W)) : 0, HRf = Afp / (2 * (Lf + W));
    const zone = HR >= HRc ? 2 : HR >= 0.75 * HRc ? 1 : 0, cmax = clamp(4 - 0.071 * (+X.p.M - 25), 0.5, 4), c = cmax * [0, 0.25, 1][zone];
    const HIZ = Math.min(Hc, 50 * (sp / fr.idz) ** 2), C = (DSTR[X.p.strat] || DSTR.uni).C, PED = clamp((Hc * s - HIZ) / (Hc * s) * C * 100, 0, 100);
    const tau = cw * ch * Ly * RHO / s, nDP = Math.round(Math.min(Afp, Auc) / (sp * Ly)), tpd = +X.p.D / 1000 * sp * Ly * RHO / s;
    const pl = clamp((fr.idz / 2.5) ** 2 * ch / (2 * 50 * cw * cw), 0.01, 0.45);
    return { sp, Hc, s, fr, Ly, cw, ch, HRc, W, Lf, Afp, l, HR, HRf, zone, cmax, c, Dallow: c * (s - 1) * 1000, HIZ, C, PED, tau, nDP, tpd, pl, sc: Afp / (NX * cw * Ly), oreT0: NX * NO * cw * ch * Ly * RHO };
  };
  const ZN = ["тогтвортой (нурахгүй)", "шилжилтийн (удаан, тасалдалтай)", "нуралтын бүс"];

  /* ---- 3D: зүсэлттэй блок ---- */
  const XS0 = -6.6, WS = 5.6, cx = WS / NX, YL0 = 1.5, HS = 4.2, cy = HS / NY, ZF = 1.3, ZB = -2.1, YO = YL0 + NO * cy, YTOP = YL0 + HS, XM = XS0 + WS / 2;
  X.add(plinth(X, 8.6, 6.6, { title: "Блок нураалт — зүсэлттэй макет ба шилэн хайрган загвар", c: "#2f2925", tx: -1.6 }), -2.75, 0, 0.1);
  const texR = rockTex(X, "#6f6a64", { seed: 21, joints: true, rep: 0.8 });
  const mRock = km(own(X, "#ffffff", { r: 0.92, map: texR })), mVoid = km(own(X, "#17181c", { r: 0.95 })), mRoad = km(own(X, "#3a3632", { r: 0.95 }));
  const mOreB = km(own(X, "#b9772f", { r: 0.95, flat: true })), mGlass = km(own(X, "#dbeafe", { op: 0.1, r: 0.05 })), mFrame = km(own(X, "#94a3b8", { m: 0.7, r: 0.3 }));
  const mCave = km(own(X, "#5a3b28", { op: 0.42 })), mSolid = km(own(X, "#a1785a", { op: 0.16 })), mCap = km(own(X, "#9ca3af", { op: 0.22 })), mBack = km(own(X, "#f97316", { e: "#f97316", ei: 0.8, op: 0.7 }));
  const mGround = km(own(X, "#7d8b5a", { r: 0.95 })), mCrater = km(own(X, "#4a3a2c", { r: 1, side: true })), mFan = km(lmat(X, "#facc15")), mHole = km(lmat(X, "#ef4444"));
  const G = new T.Group(); X.g.add(G);
  // хажуугийн тулгуур (abutment), арын хана, суурь
  G.add(at(X.box(0.6, YTOP - 0.22, ZF - ZB, mRock), XS0 - 0.3, 0.22, (ZF + ZB) / 2)); G.add(at(X.box(0.6, YTOP - 0.22, ZF - ZB, mRock), XS0 + WS + 0.3, 0.22, (ZF + ZB) / 2));
  G.add(at(X.box(WS, YTOP - 0.22, 0.2, mRock), XM, 0.22, ZB - 0.1));
  G.add(at(X.box(WS + 1.2, 0.73, ZF - ZB + 0.2, mRock), XM, 0.22, (ZF + ZB) / 2 - 0.1));
  X.tag(G.children[0], "Нуралтын бүсийн хажуугийн тулгуур чулуулаг — доод зүсэлтийн фронтын урд тулгуурын (abutment) хүчдэл төвлөрнө");
  // тээврийн түвшин (haulage) — штрек, хүдэр буулгуур
  const hd = X.box(WS + 1.6, 0.02, 0.42, mRoad); hd.position.set(XM, 0.22, ZF + 0.88); G.add(hd); X.tag(hd, "Тээврийн түвшин: хүдэр буулгуураас самосвал ачна");
  const ledge = X.box(WS + 1.2, 0.7, 0.6, mRock); ledge.position.set(XM, 0.22, ZF + 0.3); G.add(ledge);
  const opX = XS0 + WS + 0.3, op = X.cyl(0.1, 0.1, 0.72, mVoid, { seg: 14 }); op.position.set(opX, 0.22, ZF + 0.62); G.add(op); X.tag(op, "Хүдэр буулгуур (ore pass) — гаргах түвшнээс тээврийн түвшин рүү");
  // гаргах түвшин: хонхнууд, гаргах цэгүүд, үйлдвэрлэлийн штрек
  const pd = X.box(WS + 1.2, 0.02, 0.5, mRoad); pd.position.set(XM, 0.92, ZF + 0.3); G.add(pd); X.tag(pd, "Гаргах (extraction) түвшний үйлдвэрлэлийн штрек — LHD-үүд гаргах цэгээс хүдэр буулгуур руу");
  G.add(at(X.box(WS, 0.55, ZF - ZB, mRock), XM, 0.95, (ZF + ZB) / 2));
  for (let k = 0; k < NDP; k++) {
    const x0 = XS0 + k * CW * cx, xc = x0 + CW * cx / 2, wt = CW * cx * 0.48, wb = 0.09;
    const bell = prismZ([[xc - wb, 1.07], [xc + wb, 1.07], [xc + wt, YL0 + 0.001], [xc - wt, YL0 + 0.001]], ZB + 0.05, ZF + 0.003, mVoid); G.add(bell);
    const muck = prismZ([[xc - wb, 1.07], [xc + wb, 1.07], [xc + wt * 0.9, YL0 - 0.02], [xc - wt * 0.9, YL0 - 0.02]], ZB + 0.06, ZF + 0.006, mOreB); G.add(muck); X.tag(muck, `Хүдэр гаргах хонх №${k + 1}: дээрх баганаас таталцлаар урсаж ирсэн хүдэр`);
    const dp = X.box(0.2, 0.12, 0.3, mVoid); dp.position.set(xc, 0.95, ZF + 0.12); G.add(dp);
    const sg = X.text("▼" + (k + 1), { w: 0.2, size: 36, color: "#111827", bg: "#facc15" }); sg.position.set(xc, 0.8, ZF + 0.61); G.add(sg);
  }
  // доод зүсэлтийн түвшин: цооногийн сэнс (фронтоос баруун тийш — хараахан зүсээгүй хэсэг)
  const fp = []; for (let x = 0; x < NX; x++) { const xx = XS0 + (x + 0.5) * cx; for (let k = -2; k <= 2; k++) fp.push(xx, YL0, ZF - 0.14, xx + k * cx * 0.45, YL0 + 0.22, ZF - 0.14); }
  const fg = new T.BufferGeometry(); fg.setAttribute("position", new T.Float32BufferAttribute(fp, 3)); const fans = new T.LineSegments(fg, mFan); G.add(fans);
  const ucf = X.box(0.025, 0.3, ZF - ZB, basic(X, { c: "#facc15", op: 0.45 })); ucf.position.set(XS0, YL0 - 0.05, (ZF + ZB) / 2); G.add(ucf); X.tag(ucf, "Доод зүсэлтийн (undercut) фронт — урагшлах тусам гидравлик радиус HR өснө");
  const ucPlate = X.box(1, 0.03, ZF - ZB - 0.2, own(X, "#facc15", { op: 0.35 })); ucPlate.geometry.translate(0.5, 0, 0); ucPlate.position.set(XS0, YL0 - 0.02, (ZF + ZB) / 2 - 0.1); G.add(ucPlate);
  // багана доторх эзэлхүүн: нурсан бүс, бүхэл хүдэр, хоосон чулуулгийн таг, нуралтын орой
  const ZI = (ZF - 0.14 + ZB + 0.05) / 2, DI = ZF - 0.14 - ZB - 0.05;
  const caveB = X.box(WS, 1, DI, mCave); caveB.position.set(XM, YL0, ZI); G.add(caveB); X.tag(caveB, "Нурсан бүс (бутарсан хүдрийн багана)");
  const solidB = X.box(WS, 1, DI, mSolid); solidB.position.set(XM, YL0, ZI); G.add(solidB); X.tag(solidB, "Хараахан нураагүй хүдрийн масс");
  const capB = X.box(WS, YTOP - YO, DI, mCap); capB.position.set(XM, YO, ZI); G.add(capB); X.tag(capB, "Хоосон чулуулгийн таг (waste cap) — бохирдлын эх үүсвэр");
  const back = X.box(WS, 0.025, DI, mBack); back.position.set(XM, YL0, ZI); G.add(back); X.tag(back, "Нуралтын орой (cave back) — нээлттэй цооног/TDR, микросейсмээр хянана");
  // гадаргуу, суултын тогоо
  const gnd = X.box(WS + 1.2, 0.08, ZF - ZB, mGround); gnd.position.set(XM, YTOP, (ZF + ZB) / 2); G.add(gnd);
  const crG = new T.CircleGeometry(1, 40); crG.rotateX(-Math.PI / 2);
  const crater = new T.Mesh(crG, mCrater); crater.position.set(XM, YTOP + 0.085, (ZF + ZB) / 2);
  const crRing = new T.Mesh(new T.RingGeometry(0.93, 1, 40), basic(X, { c: "#f59e0b", side: true })); crRing.rotation.x = -Math.PI / 2; crRing.position.y = 0.003; crater.add(crRing); crater.visible = false; G.add(crater); X.tag(crater, "Гадаргын суултын тогоо (хугарлын өнцөг 60–75°)");
  // мониторинг: нээлттэй цооног (гадаргаас нуралтын орой хүртэл)
  const hg = new T.BufferGeometry(); hg.setAttribute("position", new T.Float32BufferAttribute([XS0 + WS * 0.8, YTOP + 0.1, ZF - 0.6, XS0 + WS * 0.8, YL0, ZF - 0.6], 3)); const hole = new T.LineSegments(hg, mHole); G.add(hole);
  const hm = X.sphere(0.045, "#ef4444", { seg: 10 }); G.add(hm); X.tag(hm, "Нээлттэй цооногийн гүн хэмжилт — нуралтын оройн өндөр");
  const MS = Array.from({ length: 10 }, () => { const m = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), basic(X, { c: "#fb923c", op: 0, add: true })); m.visible = false; G.add(m); return { m, t: 9 }; });
  // шилэн загвар: торны маркерууд (InstancedMesh)
  const cellG = new T.BoxGeometry(cx * 0.84, cy * 0.84, 0.12), cellM = new T.MeshStandardMaterial({ roughness: 0.85 }); MATS.push(cellM);
  const cells = new T.InstancedMesh(cellG, cellM, N); cells.instanceMatrix.setUsage(T.DynamicDrawUsage); cells.frustumCulled = false; G.add(cells);
  X.tag(cells, "Шилэн ханатай хайрган загвар (зүсэлт): өнгөт давхарга — хүдрийн маркер (агуулгаар), саарал — хоосон чулуулгийн таг");
  const gl = X.box(WS, HS, 0.02, mGlass); gl.position.set(XM, YL0, ZF + 0.005); G.add(gl);
  [[XS0, 0.03], [XS0 + WS, 0.03]].forEach(([x]) => { const f = X.box(0.04, HS, 0.05, mFrame); f.position.set(x, YL0, ZF); G.add(f); });
  // өнгөний палитр (нэг удаа)
  const PAL = { ore: [], waste: [], solid: [], hi: X.col("#ec4899") };
  for (let k = 0; k < 16; k++) for (let b = 0; b < 2; b++) { const h = mix("#fde68a", "#9a3412", k / 15); PAL.ore.push(X.col(b ? mix(h, "#1f2937", 0.22) : h)); PAL.solid.push(X.col(mix(b ? mix(h, "#1f2937", 0.22) : h, "#475569", 0.55))); }
  PAL.waste = [X.col("#9ca3af"), X.col("#6b7280")];
  const gi = (g) => clamp(Math.round(g / Math.max(0.05, +X.p.g0) / 1.8 * 15), 0, 15);
  function paint(i) {
    const x = i % NX, y = (i / NX) | 0, m = mat[i];
    if (!m) { _m4.makeScale(0, 0, 0); cells.setMatrixAt(i, _m4); return; }
    const s = m === 3 ? 1.18 : 1; _m4.makeScale(s, s, 1); _m4.setPosition(XS0 + (x + 0.5) * cx, YL0 + (y + 0.5) * cy, ZF - 0.07); cells.setMatrixAt(i, _m4);
    const c = m === 2 ? (revealed && y < NO ? PAL.hi : PAL.waste[bd[i]]) : m === 3 ? PAL.solid[gi(gr[i]) * 2 + bd[i]] : PAL.ore[gi(gr[i]) * 2 + bd[i]];
    cells.setColorAt(i, c);
  }
  function flush(all) {
    if (all) { for (let i = 0; i < N; i++) paint(i); DL.length = 0; dirty.fill(0); }
    else { if (!DL.length) return; for (const i of DL) { paint(i); dirty[i] = 0; } DL.length = 0; }
    cells.instanceMatrix.needsUpdate = true; if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
  }
  // LHD ба самосвал
  const lhds = [0, 1].map((k) => { const L = lhdModel(X, { loadMat: mOreB }); L.g.scale.setScalar(0.042); L.g.position.set(opX - 0.4 - k * 1.5, 0.935, ZF + 0.3); G.add(L.g); X.tag(L.g, "Алсын удирдлагатай LHD — гаргах цэгээс хүдэр буулгуур руу"); return { L, ph: 0, t: 0, x0: opX - 0.25, xt: XM, k }; });
  const trk = truckModel(X, { loadMat: mOreB }); trk.g.scale.setScalar(0.03); trk.g.position.set(XS0 + 1, 0.23, ZF + 0.88); G.add(trk.g);
  shadow(G); cells.castShadow = true; cells.receiveShadow = true;
  const LB = [X.label("Нуралтын орой", [XS0 - 0.25, YL0, ZF]), X.label("Агаарын завсар", [XS0 + WS + 0.5, YL0, ZF]), X.label("Доод зүсэлт", [XS0 - 0.35, YL0 - 0.05, ZF + 0.2]), X.label("Гаргах түвшин", [XS0 - 0.35, 0.95, ZF + 0.5]), X.label("Тээврийн түвшин", [XS0 - 0.2, 0.3, ZF + 0.9]), X.label("Хоосон чулуулгийн таг", [XM, YTOP + 0.35, ZF])];
  const sc = X.text("Босоо масштаб хураангуй — торны нэг нүд: өргөн = s/5, өндөр = H/72", { w: 2.4, size: 30, color: "#f8fafc", bg: "#334155" }); sc.position.set(XM, 0.25, 3.32); sc.rotation.x = -0.5; G.add(sc);
  const bd3 = board(X, 4.4, 3.3, { px: 1150, y: 1.0 }); X.add(bd3.g, 4.55, 0, -1.2, -0.5); X.tag(bd3.g, "Самбар: Лаубшерын нурах чадварын диаграм, хяналтын үзүүлэлтүүд");

  /* ---- тор ба загвар ---- */
  function init() {
    const g0 = +X.p.g0, gw = +X.p.gw, q = rng(31337), ph = [q() * 6, q() * 6];
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = ix(x, y);
      if (y < NO) { mat[i] = 3; const pr = X.p.prof === "down" ? 1.35 - 0.7 * y / NO : 1; gr[i] = Math.max(0.02, g0 * pr * (1 + 0.12 * Math.sin(x * 0.35 + ph[0]) * Math.cos(y * 0.21 + ph[1]) + 0.05 * gss(q))); }
      else { mat[i] = 2; gr[i] = gw; }
      bd[i] = ((y / 6) | 0) % 2; }
    U.fill(0); hb = 2; bt = false; credit.fill(0); hang.fill(0);
  }
  function setU() {
    const p = P(), n = Math.round(clamp(p.l / p.Lf, 0, 1) * NX);
    for (let x = 0; x < n; x++) if (!U[x]) { U[x] = 1; for (let y = 0; y < Math.min(hb, NO); y++) { const i = ix(x, y); if (mat[i] === 3) { mat[i] = 1; mark(i); } } }
    const fx = XS0 + n * cx; ucf.position.x = fx; ucPlate.scale.x = Math.max(0.001, n * cx); fans.geometry.setDrawRange(n * 10, (NX - n) * 10);
    return n;
  }
  const nU = () => { let n = 0; for (let x = 0; x < NX; x++) n += U[x]; return n; };
  function walk(x, y, pl) {
    let i = ix(x, y), n = 0;
    while (y < NY - 1 && n++ < NY) {
      const yu = y + 1, a = x > 0 && mov(ix(x - 1, yu)) ? pl : 0, b = mov(ix(x, yu)) ? 1 - 2 * pl : 0, c = x < NX - 1 && mov(ix(x + 1, yu)) ? pl : 0, s = a + b + c;
      if (s <= 0) break;
      const u = r() * s, nx = u < a ? x - 1 : u < a + b ? x : x + 1, j = ix(nx, yu);
      mat[i] = mat[j]; gr[i] = gr[j]; bd[i] = bd[j]; mat[j] = 0; mark(i); mark(j); i = j; x = nx; y = yu;
    }
    // нэвтэрсний дараа: гадаргад хүрсэн хоосон зайг дээрх давхаргын (overburden) нуралт нөхнө → гадаргын суулт
    if (bt && y === NY - 1 && !mat[i]) { mat[i] = 2; gr[i] = +X.p.gw; bd[i] = ((subN / (6 * NX)) | 0) % 2; subN++; mark(i); }
  }
  function gapCells() { let e = 0; for (let i = 0; i < NO * NX; i++) if (!mat[i] && U[i % NX]) e++; return e; }
  function surfCells() { let e = 0; for (let i = NO * NX; i < N; i++) if (!mat[i]) e++; return e; }
  function caveRow(need) {
    const y = hb;
    for (let x = 0; x < NX; x++) if (U[x]) { const i = ix(x, y); if (mat[i] === 3) { mat[i] = 1; mark(i); } }
    for (let yy = y - 1; yy >= 0 && need > 0; yy--) for (let x = 0; x < NX && need > 0; x++) { const i = ix(x, yy); if (U[x] && !mat[i]) { const s = ix(x, y); mat[i] = 1; gr[i] = gr[s]; bd[i] = bd[s]; mark(i); need--; } }
    hb++;
    const e = MS.find((q) => q.t > 1); if (e) { e.t = 0; e.m.visible = true; e.m.position.set(XS0 + (0.1 + 0.8 * r()) * WS, YL0 + hb * cy, ZB + 0.3 + r() * (ZF - ZB - 0.6)); }
    if (hb >= NO && !bt) { bt = true; X.note("Нуралт хоосон чулуулгийн тагт хүрч гадаргуу руу нэвтэрлээ — суултын тогоо үүснэ; цаашид таг доош урсаж бохирдол нэмэгдэнэ", true); }
  }
  function drawCell(j, p) {
    const x = j * CW + 2; if (!U[x] || hang[j] > 0) return false;
    let i = ix(x, 0); if (!mov(i)) { walk(x, 0, p.pl); if (!mov(i)) return false; }
    const m = mat[i], g = m === 1 ? gr[i] : +X.p.gw, gm = g * (1 + 0.03 * gss(r)), t = p.tau;
    A.t += t; A.metal += t * gm / 100; WIN.t += t; WIN.m += t * gm / 100; if (m === 1) A.ore += t; else { A.waste += t; if (ped == null) { ped = A.t / p.oreT0 * 100; X.note(`Хоосон чулуулаг гаргах цэг №${j + 1}-д анх хүрлээ: бохирдлын эхлэл (PED) ≈ ${nf(ped, 0)} % гаргалтад (Лаубшер: ${nf(p.PED, 0)} %)`); X.step(4); } }
    mat[i] = 0; mark(i); walk(x, 0, p.pl);
    if (r() < p.fr.hu * t / 1000) { hang[j] = 2 + r() * 4; nHang++; }
    return true;
  }
  function weights(p) {
    const s = X.p.strat; let sum = 0, n = 0;
    for (let j = 0; j < NDP; j++) { const x = j * CW + 2; if (!U[x]) { wts[j] = 0; continue; } n++;
      if (s === "hg") { const i = ix(x, 0), g = mat[i] === 1 ? gr[i] : mat[i] === 2 ? +X.p.gw : 0; wts[j] = Math.max(0.03, g / Math.max(0.05, +X.p.g0)) ** 4; }
      else if (s === "side") wts[j] = 0.25 + 1.5 * j / (NDP - 1);
      else if (s === "rand") { if (!rw || rwT <= 0) { rw = Array.from({ length: NDP }, () => r() < 0.4 ? 2.5 : 0.05); rwT = 6; } wts[j] = rw[j]; }
      else wts[j] = 1;
      sum += wts[j]; }
    for (let j = 0; j < NDP; j++) wts[j] = sum > 0 ? wts[j] * n / sum : 0;
    return n;
  }
  const pct = () => A.t / P().oreT0 * 100;
  function stats() {
    const p = P(), n = nU() || 1, gap = gapCells() / n * p.ch, sub = (surfCells() + subN) / n * p.ch, crR = bt ? p.W / 2 + (p.Hc + NC * p.ch) / Math.tan(70 * D2R) : 0;
    return { p, gap, sub, crR, cb: (Math.min(hb, NO) - 2) * p.ch, rec: A.ore / p.oreT0 * 100, dil: A.t > 0 ? A.waste / A.t * 100 : 0, gm: A.t > 0 ? A.metal / A.t * 100 : 0 };
  }

  /* ---- самбар, график ---- */
  function drawBoard() {
    const S = stats(), p = S.p;
    bd3.scr.set((c, W, H) => {
      txt(c, "Лаубшерын нурах чадварын диаграм", 22, 30, { f: F(30, 800) });
      const Ms = Array.from({ length: 13 }, (_, k) => 20 + k * 5);
      gplot(c, 6, 52, 640, H - 58, [{ pts: Ms.map((M) => [0.55 * M + 2, M]), c: "#dc2626", w: 4 }, { pts: Ms.map((M) => [0.75 * (0.55 * M + 2), M]), c: "#f59e0b", w: 3, dash: [10, 7] },
        { pts: [[p.HRf, +X.p.M]], c: "#64748b", dots: 10, line: false }, { pts: [[p.HR, +X.p.M]], c: "#2563eb", dots: 13, line: false }],
      { xr: [0, 80], yr: [20, 80], xl: "Доод зүсэлтийн гидравлик радиус HR = A/P, м", yl: "MRMR", fs: 22,
        under: (sx, sy) => { txt(c, "нуралт", sx(55), sy(30), { f: F(26, 800), c: "#b91c1c" }); txt(c, "тогтвортой", sx(4), sy(72), { f: F(26, 800), c: "#15803d" }); txt(c, "шилжилт", sx(18), sy(42), { f: F(22, 800), c: "#b45309" }); },
        over: (sx, sy) => { txt(c, `HR = ${nf(p.HR, 1)} м`, sx(p.HR) + 14, sy(+X.p.M) - 14, { f: F(22, 800), c: "#1d4ed8", halo: "#fff" }); txt(c, "бүтэн талбай", sx(p.HRf) + 12, sy(+X.p.M) + 18, { f: F(20, 700), c: "#475569", halo: "#fff" }); } });
      const x0 = 680; let y = 80; const L = (s, o = {}) => { txt(c, s, x0, y, Object.assign({ f: F(24, 700) }, o)); y += o.dy || 38; };
      L("Нуралтын бүс:", { f: F(24, 800), dy: 32 }); L(ZN[p.zone], { c: ["#15803d", "#b45309", "#b91c1c"][p.zone], f: F(26, 800), dy: 44 });
      L(`HR_c = 0.55·MRMR + 2 = ${nf(p.HRc, 1)} м`); L(`IDZ ≈ ${nf(p.fr.idz, 1)} м · s = ${p.sp} м (${p.sp <= 1.5 * p.fr.idz ? "харилцан" : "тусгаар"})`);
      L(`HIZ ≈ ${nf(p.HIZ, 0)} м · PED ≈ ${nf(p.PED, 0)} %`); L(`Оройн өндөр ${nf(S.cb, 0)} / ${p.Hc} м`); L(`D_зөвш = c·(k−1) = ${nf(p.Dallow, 0)} мм/хон`);
      // агаарын завсрын хэмжүүр
      y += 6; txt(c, `Агаарын завсар ${nf(S.gap, 1)} м`, x0, y, { f: F(26, 800), c: S.gap > 15 ? "#b91c1c" : S.gap > 5 ? "#b45309" : "#15803d" }); y += 26;
      c.fillStyle = "#e5e7eb"; c.fillRect(x0, y, 440, 26); c.fillStyle = S.gap > 15 ? "#dc2626" : S.gap > 5 ? "#f59e0b" : "#22c55e"; c.fillRect(x0, y, 440 * clamp(S.gap / 25, 0, 1), 26);
      c.strokeStyle = "#7f1d1d"; c.lineWidth = 3; [5, 15].forEach((v) => { c.beginPath(); c.moveTo(x0 + 440 * v / 25, y - 4); c.lineTo(x0 + 440 * v / 25, y + 30); c.stroke(); });
      y += 60; txt(c, `Гаргасан ${nf(pct(), 0)} % · бохирдол ${nf(S.dil, 1)} % · авалт ${nf(S.rec, 0)} %`, x0, y, { f: F(22, 700) });
    });
  }
  function plotChart() {
    const p = P();
    if (X.p.cv === "lau") {
      X.chartCfg({ x: "Гидравлик радиус HR, м", y: "MRMR", type: "line", xr: [0, 80], yr: [20, 80], lines: [], series: [{ n: "нуралтын хил", c: "#dc2626" }, { n: "шилжилтийн хил", c: "#f59e0b" }, { n: "одоогийн HR", c: "#2563eb" }, { n: "бүтэн талбай", c: "#64748b" }] });
      const Ms = Array.from({ length: 13 }, (_, k) => 20 + k * 5); X.plotSet(0, Ms.map((M) => [0.55 * M + 2, M])); X.plotSet(1, Ms.map((M) => [0.75 * (0.55 * M + 2), M])); X.plotSet(2, [[p.HR, +X.p.M]]); X.plotSet(3, [[p.HRf, +X.p.M]]);
    } else {
      X.chartCfg({ x: "Гаргасан хэмжээ, % (баганын тонноос)", y: "Агуулга g/g₀, % · бохирдол, %", type: "line", xr: [0, 150], yr: [0, 140], lines: [{ x: p.PED, n: "PED (Лаубшер)", c: "#7c3aed" }],
        series: Object.keys(DSTR).map((k, i) => ({ n: "Агуулга — " + DSTR[k].n, c: ["#16a34a", "#2563eb", "#f59e0b", "#a855f7"][i] })).concat([{ n: "Бохирдол (одоо)", c: "#dc2626" }]) });
      Object.keys(DSTR).forEach((k, i) => X.plotSet(i, curves[k] || [])); X.plotSet(4, dil);
    }
  }
  const upd = () => { drawBoard(); plotChart(); };
  const gB = gate(4);
  function record() {
    const S = stats(), p = S.p;
    X.row([(DSTR[X.p.strat] || DSTR.uni).n, `${nf(p.PED, 0)} / ${ped == null ? "—" : nf(ped, 0)}`, +(A.t * p.sc / 1e6).toFixed(2), +S.gm.toFixed(3) + " % Cu", +S.dil.toFixed(1), +S.rec.toFixed(1), A.t > 0 ? +(nHang / (A.t / 1000)).toFixed(3) : 0]);
    X.step(3); if (Object.keys(curves).length > 1) X.step(4);
    X.result(`${(DSTR[X.p.strat] || DSTR.uni).n}: MRMR ${X.p.M}, HR = ${nf(p.HR, 1)} м (HR<sub>c</sub> = ${nf(p.HRc, 1)} м) → <b>${ZN[p.zone]}</b>. Гаргалтын зай ${p.sp} м, IDZ ≈ ${nf(p.fr.idz, 1)} м → HIZ ≈ ${nf(p.HIZ, 0)} м, ` +
      `PED (Лаубшер) ≈ <b>${nf(p.PED, 0)} %</b>, загварт ажигласан ${ped == null ? "—" : "<b>" + nf(ped, 0) + " %</b>"}. Гаргасан ${nf(pct(), 0)} %: агуулга ${nf(S.gm, 3)} % Cu, бохирдол ${nf(S.dil, 1)} %, авалт ${nf(S.rec, 0)} %. ` +
      (S.gap > 5 ? `⚠️ Агаарын завсар ${nf(S.gap, 0)} м — гаргалт нуралтаас хурдан.` : "Агаарын завсар хяналтад."));
  }

  const I = {
    title: "Олон улсын уул уурхайн технологи: блок нураах (block caving) — нурах чадвар, хүдэр гаргах цэгийн зай, гаргалтын хяналт, бохирдол",
    goal: "Чулуулгийн массын үнэлгээ (MRMR) ба доод зүсэлтийн <b>гидравлик радиус</b>-аар нуралт эхлэх нөхцөлийг Лаубшерын диаграммаар үнэлэх; бутлагдлаас хамаарах <b>гаргах цэгийн зай</b>, харилцан үйлчлэлийн бүсийг сонгох; жигд ба жигд бус <b>гаргалт</b>-ын үед хоосон чулуулгийн нэвтрэлт (бохирдлын эхлэл), агуулга–гаргасан хувь муруй, нуралтын тархалтын хурд ба агаарын завсрын аюулыг загварчлах.",
    kit: ["Блок нураах уурхайн 3D макет (доод зүсэлтийн, гаргах түвшин, хүдэр гаргах хонх, тээврийн түвшин)", "Хайрган физик загвар (шилэн ханатай)", "LHD, хоёрдогч бутлалтын төхөөрөмж", "Нуралтын мониторинг (микросейсм, TDR, нээлттэй цооног)", "Гаргалтын хяналтын программ"],
    theory: "<p><b>Нурах чадвар</b> (Лаубшер): MRMR (уурхайн чулуулгийн массын үнэлгээ) ба доод зүсэлтийн <b>гидравлик радиус HR = A/P</b> (талбай/периметр)-ын диаграм. Нуралт тогтвортой тархах нөхцөл ойролцоогоор HR ≥ HR<sub>c</sub> ≈ 0.55·MRMR + 2 м (жишээ тохируулга: MRMR 40 → ≈ 24 м, MRMR 60 → ≈ 35 м); доор нь шилжилтийн муж (≈ 0.75·HR<sub>c</sub>…HR<sub>c</sub>) — нуралт удаан, тасалдалтай. Доод зүсэлтийн фронтын урд тулгуурын (abutment) хүчдэл төвлөрдөг тул зүсэлтийг гаргах түвшнээс түрүүлж (advance undercut) хийнэ.</p>" +
      "<p><b>Бутлагдал ба гаргах цэгийн зай.</b> Тусгаарласан гаргалтын бүсийн диаметр IDZ ≈ 5–8 м (нарийн), 9–13 м (бүдүүн). Харилцан гаргалтад цэгийн зай ≤ 1.5·IDZ (жишээ: Эль Тениенте 15 × 18 м). Харилцан үйлчлэлийн бүсийн өндөр HIZ = f(зай, бутлагдал); энд HIZ ≈ 50·(s/IDZ)² м (жишээ).</p>" +
      "<p><b>Бохирдлын эхлэл</b> (Лаубшер): PED, % = (H<sub>c</sub>·k − HIZ)/(H<sub>c</sub>·k)·C·100, k — сийрэгжилт (swell) 1.08–1.16, C — гаргалтын хяналтын коэффициент (0.3 муу … 1.0 төгс жигд). Агуулга гаргасан хувиас хамааран тогтмол байж бохирдол эхэлсний дараа буурна.</p>" +
      "<p><b>Гаргалтын хурд ба агаарын завсар.</b> Гаргалт D (мм/хоног) нь доор хоосон зай үүсгэнэ; нурсан чулуулаг k дахин сийрэгжиж түүнийг дүүргэнэ: dh<sub>завсар</sub>/dt = D − c·(k − 1), c — нуралтын тархалтын хурд (c ≤ c<sub>max</sub>(MRMR)). Иймд D<sub>зөвш</sub> ≈ c<sub>max</sub>·(k − 1); хэтэрвэл агаарын завсар томорч, их хэмжээний нуралт <b>агаарын цохилт</b> үүсгэх аюултай. Бүтээмж = идэвхтэй гаргах цэг × (150–400 т/хоног); өлгөгдөл (hang-up)-ийн давтамж бутлагдлаас хамаарна — хоёрдогч бутлалт. Гадаргын суултын тогоо — хугарлын өнцөг 60–75°.</p>" +
      "<p><b>Загвар:</b> баганын босоо зүсэлтийг 40 × 84 нүдтэй торонд хуваав; гаргах цэгт үүссэн хоосон нүд дээш «санамсаргүй алхалт» хийж (дээд 3 хөршөөс; хажуу магадлал IDZ-ээр тохируулсан) гаргалтын эллипсоид, тусгаарласан гаргалтын «хархны нүх», жигд бус гаргалтын үеийн хоосон чулуулгийн юүлүүрийг өөрөө үүсгэнэ. Тоонууд жишээ (illustrative). Оюу Толгойн Hugo North — панель нураалт (~1300 м гүн).</p>" +
      "<p><i>Ойлголт:</i> нураалтад юуг олборлохоо сонгож чадахгүй — зөвхөн хэр жигд гаргахаа л сонгоно: хяналтгүй гаргалт тагийг эрт татаж хүдрийг булна; нуралтаас хурдан гаргавал үхлийн аюултай агаарын завсар үүснэ.</p>",
    safety: "Гаргах цэгт өлгөгдсөн хүдэр (hang-up) дор хүн орохгүй — алсын удирдлагатай техник; агаарын цохилт, шавар урсгал (mud rush)-ын эрсдэлийн хяналт; чулуулгийн цохилт (rockburst)-ын микросейсмийн мониторинг; гадаргын суултын бүсийг хаших.",
    steps: ["MRMR, блокийн хэмжээг оруулж нурах чадварыг диаграммаар шалгана", "Бутлагдлаар гаргах цэгийн зайг сонгоно", "Доод зүсэлтийг үе шаттай хийж нуралт эхлэхийг ажиглана", "Жигд гаргалтаар хүдэр гаргаж агуулга–гаргасан хувийн муруйг бүртгэнэ", "Жигд бус гаргалтаар давтаж бохирдлын эхлэлийг харьцуулна", "Гаргалтын хурдыг нуралтын тархалттай уялдуулж агаарын завсрыг хянана"],
    params: [
      { k: "M", n: "MRMR (чулуулгийн массын үнэлгээ)", min: 25, max: 70, step: 1, v: 45 },
      { k: "fpL", n: "Талбайн урт", u: "м", min: 80, max: 300, step: 10, v: 160 },
      { k: "fpW", n: "Талбайн өргөн", u: "м", min: 80, max: 300, step: 10, v: 160 },
      { k: "Hc", n: "Баганын өндөр H_c", u: "м", min: 100, max: 500, step: 10, v: 250 },
      { k: "frag", n: "Бутлагдал", opts: Object.entries(FRAG).map(([k, v]) => [k, v.n]), v: "med" },
      { k: "sp", n: "Гаргах цэгийн зай s", u: "м", min: 10, max: 22, step: 1, v: 15 },
      { k: "strat", n: "Гаргалтын стратеги", opts: Object.entries(DSTR).map(([k, v]) => [k, v.n]), v: "uni" },
      { k: "D", n: "Гаргалтын хурд D", u: "мм/хоног", min: 50, max: 500, step: 10, v: 200 },
      { k: "sw", n: "Сийрэгжилт k (swell)", min: 1.05, max: 1.2, step: 0.01, v: 1.12 },
      { k: "prof", n: "Баганын агуулгын хэлбэр", opts: [["flat", "Жигд"], ["down", "Дээшээ буурах"]], v: "flat" },
      { k: "g0", n: "Хүдрийн дундаж агуулга", u: "% Cu", min: 0.3, max: 2.5, step: 0.05, v: 1.0 },
      { k: "gw", n: "Тагийн (хоосон чулуулгийн) агуулга", u: "% Cu", min: 0, max: 0.3, step: 0.01, v: 0.05 },
      { k: "uc", n: "Доод зүсэлтийн хурд", u: "м²/сар", min: 500, max: 4000, step: 100, v: 2000 },
      { k: "cv", n: "График", opts: [["gr", "Агуулга – гаргасан хувь"], ["lau", "Лаубшерын диаграм"]], v: "gr" },
    ],
    actions: [{ k: "uc", n: "Доод зүсэлт хийх", pri: true, icon: "play" }, { k: "draw", n: "Гаргалт эхлүүлэх", icon: "play" }, { k: "pause", n: "Түр зогсоох", icon: "stop" }, { k: "strat", n: "Стратеги солих", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "plus" }, { k: "rev", n: "Бохирдлын фронтыг харуулах", icon: "play" }],
    chart: { x: "Гаргасан хэмжээ, % (баганын тонноос)", y: "Агуулга g/g₀, % · бохирдол, %", type: "line", xr: [0, 150], yr: [0, 140], series: [{ n: "Агуулга", c: "#16a34a" }] },
    cols: ["Стратеги", "PED, % (томьёо / загвар)", "Гаргасан тонн, сая т", "Дундаж агуулга", "Бохирдол, %", "Авалт, %", "Hang-up/1000 т"],
    view: { pos: [1.6, 5.6, 13.2], target: [-1.6, 2.9, 0] },
    reset() {
      r = rng(9001); drawOn = ucOn = false; Auc = 0; cprog = 0; days = 0; nHang = 0; ped = null; revealed = false; lastPct = 0; alarm = 0; rw = null; dil = []; curves = {};
      A.t = A.ore = A.waste = A.metal = 0; subN = 0; WIN.t = WIN.m = 0; init(); setU(); flush(true); crater.visible = false;
      X.act("uc", { n: "Доод зүсэлт хийх", on: false }); X.act("draw", { n: "Гаргалт эхлүүлэх", on: false }); X.act("rev", { n: "Бохирдлын фронтыг харуулах", on: false }); X.result(null); upd();
    },
    onParam(k) {
      if (["Hc", "sp", "g0", "gw", "prof"].includes(k) && A.t === 0) { init(); setU(); flush(true); }
      else if (["Hc", "sp", "prof", "g0", "gw"].includes(k)) X.note("Багана аль хэдийн гаргагдаж байна — геометр/агуулгын өөрчлөлт «Шинээр эхлэх»-ээр хэрэгжинэ", true);
      if (k === "fpL" || k === "fpW") setU(), flush();
      if (k === "M" || k === "fpL" || k === "fpW") X.step(0);
      if (k === "frag" || k === "sp") X.step(1);
      upd();
    },
    onAction(k) {
      if (k === "uc") { const p = P(); if (Auc >= p.Afp) { X.note("Талбайг бүхэлд нь доороос зүссэн", true); return; } ucOn = !ucOn; X.act("uc", { n: ucOn ? "Зүсэлтийг зогсоох" : "Доод зүсэлт хийх", on: ucOn }); X.step(2); }
      else if (k === "draw") { if (!nU()) { X.note("Доод зүсэлтгүй хэсгээс гаргах боломжгүй — эхлээд доод зүсэлт хий", true); return; } drawOn = true; X.act("draw", { n: "Гаргаж байна…", on: true }); if (!curves[X.p.strat] || A.t === 0) curves[X.p.strat] = []; }
      else if (k === "pause") { drawOn = ucOn = false; X.act("draw", { n: "Гаргалт эхлүүлэх", on: false }); X.act("uc", { n: "Доод зүсэлт хийх", on: false }); upd(); }
      else if (k === "strat") { const ks = Object.keys(DSTR), nx = ks[(ks.indexOf(X.p.strat) + 1) % ks.length]; X.setParam("strat", nx); rw = null; if (!curves[nx]) curves[nx] = []; X.note(`Гаргалтын стратеги: ${DSTR[nx].n} (C ≈ ${DSTR[nx].C})`); X.step(4); upd(); }
      else if (k === "rec") record();
      else if (k === "rev") { revealed = !revealed; X.act("rev", { n: revealed ? "Энгийн өнгө" : "Бохирдлын фронтыг харуулах", on: revealed }); flush(true); }
    },
    tick(dt) {
      const dd = dt * DPS, p = P();
      if (ucOn) { Auc = Math.min(p.Afp, Auc + +X.p.uc * dd / 30); setU(); if (Auc >= p.Afp) { ucOn = false; X.act("uc", { n: "Доод зүсэлт хийх", on: false }); upd(); X.note(`Доод зүсэлт дууслаа: HR = ${nf(P().HR, 1)} м — ${ZN[P().zone]}`); } }
      if (ucOn || drawOn) days += dd;
      // гаргалт
      if (drawOn) {
        const n = weights(p), cpd = +X.p.D / 1000 * CW / p.ch; let any = false, tried = false; rwT -= dd;
        for (let j = 0; j < NDP; j++) { if (hang[j] > 0) hang[j] -= dd; if (!wts[j]) continue; credit[j] += wts[j] * cpd * dd; let guard = 0; while (credit[j] >= 1 && guard++ < 6) { credit[j] -= 1; tried = true; if (drawCell(j, p)) any = true; else { credit[j] = 0; break; } } }
        starve = any ? 0 : tried ? starve + dd : starve;
        const pc = pct(); if (pc - lastPct >= 2 && WIN.t > 0) { lastPct = pc; const cv = curves[X.p.strat] || (curves[X.p.strat] = []); cv.push([+pc.toFixed(1), +(WIN.m / WIN.t * 100 / Math.max(0.05, +X.p.g0) * 100).toFixed(1)]); dil.push([+pc.toFixed(1), +(A.waste / A.t * 100).toFixed(1)]); WIN.t = WIN.m = 0; if (X.p.cv !== "lau") { const ks = Object.keys(DSTR); X.plotSet(ks.indexOf(X.p.strat), cv); X.plotSet(4, dil); } X.step(3); }
        if (pc >= 150 || starve > 40) { drawOn = false; starve = 0; X.act("draw", { n: "Гаргалт эхлүүлэх", on: false }); upd(); X.note(pc >= 150 ? "Баганын 150 % гаргалаа — эдийн засгийн хязгаар (дундаж агуулга < захын)" : "Идэвхтэй гаргах цэгүүдэд материал алга — агаарын завсар!", pc < 150); }
        if (!n) { drawOn = false; X.act("draw", { n: "Гаргалт эхлүүлэх", on: false }); }
      }
      // нуралтын тархалт (хоосон зай байгаа үед л)
      if ((ucOn || drawOn) && hb < NO && p.c > 0) {
        cprog = Math.min(1.5, cprog + p.c / p.ch * dd);
        if (cprog >= 1) { const nu = nU(), need = Math.ceil((p.s - 1) * nu); if (nu && gapCells() >= need) { caveRow(need); cprog -= 1; } else cprog = 1; }
      }
      // суулт (хоосон нүд доороос дээш — нурсан бүсэд давхарга бүрээр)
      if (drawOn || ucOn) for (let q = 0; q < 6; q++) { const y = rowPtr; rowPtr = (rowPtr + 1) % (NY - 1); for (let x = 0; x < NX; x++) { const i = ix(x, y); if (!mat[i] && (mov(ix(x, y + 1)) || (x > 0 && mov(ix(x - 1, y + 1))) || (x < NX - 1 && mov(ix(x + 1, y + 1))))) walk(x, y, p.pl); } }
      flush();
      // 3D төлөв
      const g4 = gB(dt), S = (drawOn || ucOn) ? stats() : null;
      if (S) {
        const yb = YL0 + Math.min(hb, NO) * cy, ns = nU() / NX;
        caveB.scale.set(Math.max(0.001, ns), Math.max(0.001, yb - YL0), 1); caveB.position.x = XS0 + WS * ns / 2; solidB.position.y = yb; solidB.scale.y = Math.max(0.001, YO - yb);
        back.visible = hb < NO && ns > 0; back.scale.x = Math.max(0.001, ns); back.position.set(XS0 + WS * ns / 2, yb, ZI); hm.position.set(XS0 + WS * 0.8, yb, ZF - 0.6);
        LB[0].pos[1] = yb + 0.05; LB[1].pos[1] = yb - S.gap / p.ch * cy * 0.5; LB[1].set(`Агаарын завсар ${nf(S.gap, 1)} м`);
        if (bt) { crater.visible = true; const R = Math.min(2.6, S.crR * cx / p.cw * 0.5 + 0.3); crater.scale.set(R, Math.max(0.02, Math.min(0.6, S.sub / p.ch * cy + 0.05)), R * 0.8); }
        if (S.gap > 15 && alarm < 2) { alarm = 2; X.note(`⚠️ Агаарын завсар ${nf(S.gap, 0)} м — агаарын цохилтын аюул! Гаргалтыг зогсоож, хүмүүсийг гаргах түвшнээс гаргана`, true); X.step(5); }
        else if (S.gap > 5 && alarm < 1) { alarm = 1; X.note(`Агаарын завсар ${nf(S.gap, 1)} м > 5 м: гаргалт (${X.p.D} мм/хон) нуралтын тархалтаас (D_зөвш ≈ ${nf(p.Dallow, 0)} мм/хон) хурдан`, true); }
        else if (S.gap < 3 && alarm) alarm = 0;
        if (g4) drawBoard();
      }
      MS.forEach((e) => { if (e.t > 1) return; e.t += dt; e.m.material.opacity = Math.max(0, 0.9 * (1 - e.t)); e.m.scale.setScalar(1 + e.t * 3); if (e.t > 1) e.m.visible = false; });
      // LHD-ийн аялал
      lhds.forEach((h) => { const L = h.L, sp = 1.1; h.t += dt;
        if (!drawOn) { L.load.visible = false; return; }
        if (h.ph === 0) { let j = 0, best = -1; for (let q = 0; q < NDP; q++) { const v = wts[q] * (0.5 + r()); if (v > best) { best = v; j = q; } } h.xt = XS0 + (j * CW + 2.5) * cx; h.ph = 1; h.t = 0; h.dur = Math.abs(h.x0 - h.xt) / sp + 0.1; }
        else if (h.ph === 1) { const u = ease(h.t / h.dur); L.g.position.x = lerp(h.x0, h.xt, u); L.g.rotation.y = Math.PI; if (h.t >= h.dur) { h.ph = 2; h.t = 0; } }
        else if (h.ph === 2) { L.arm.rotation.z = 0.25 * Math.sin(Math.min(1, h.t / 0.5) * Math.PI); L.load.visible = h.t > 0.25; if (h.t > 0.55) { h.ph = 3; h.t = 0; } }
        else if (h.ph === 3) { const u = ease(h.t / h.dur); L.g.position.x = lerp(h.xt, h.x0, u); L.g.rotation.y = 0; if (h.t >= h.dur) { h.ph = 4; h.t = 0; } }
        else { L.load.visible = h.t < 0.25; if (h.t > 0.4 + h.k * 0.3) h.ph = 0; } });
      if (drawOn) { trk.g.position.x = XS0 + 0.6 + (WS - 0.6) * (0.5 + 0.5 * Math.sin(days * 0.05)); trk.load.visible = Math.cos(days * 0.05) > 0; }
    },
    read() {
      const S = stats(), p = S.p;
      return [["Гидравлик радиус HR / HR_c", `${nf(p.HR, 1)} / ${nf(p.HRc, 1)}`, "м"], ["Нурах чадварын бүс", ZN[p.zone]], ["Нуралтын оройн өндөр", nf(S.cb, 0), "м"], ["Агаарын завсар", nf(S.gap, 1), "м"], ["Завсрын төлөв", S.gap > 15 ? "⚠ агаарын цохилтын аюул" : S.gap > 5 ? "⚠ > 5 м — гаргалтыг бууруул" : "✓ хэвийн"], ["Гадаргын суулт", bt ? nf(S.sub, 1) : "—", "м"],
        ["Нуралтын хурд c / c_max", `${nf(p.c, 2)} / ${nf(p.cmax, 2)}`, "м/хоног"], ["Зөвшөөрөгдөх гаргалт D", nf(p.Dallow, 0), "мм/хоног"], ["Идэвхтэй гаргах цэг (талбай)", p.nDP], ["Бүтээмж", drawOn ? nf(p.nDP * p.tpd, 0) : "0", "т/хоног"],
        ["Хуримтлагдсан тонн (талбай)", nf(A.t * p.sc / 1e6, 2), "сая т"], ["Гаргасан хувь", nf(pct(), 0), "%"], ["Олборлосон агуулга", A.t > 0 ? nf(S.gm, 3) : "—", "% Cu"], ["Бохирдол", nf(S.dil, 1), "%"], ["Хүдрийн авалт", nf(S.rec, 1), "%"],
        ["PED (томьёо / загвар)", `${nf(p.PED, 0)} / ${ped == null ? "—" : nf(ped, 0)}`, "%"], ["HIZ", nf(p.HIZ, 0), "м"], ["Өлгөгдөл (hang-up)", nHang], ["Суултын тогооны радиус", bt ? nf(S.crR, 0) : "—", "м"], ["Хугацаа", nf(days / 30, 1), "сар"]];
    },
    busy: () => drawOn || ucOn,
    snap() {
      let ms = "", gs = []; for (let i = 0; i < N; i++) { ms += String.fromCharCode(48 + mat[i] + 4 * bd[i]); gs.push(Math.round(gr[i] * 1000).toString(36)); }
      return { Auc, hb, bt, subN, ms, gs: gs.join(","), A: Object.assign({}, A), nHang, ped, days, curves, dil, drawOn, ucOn };
    },
    load(s) {
      if (!s || typeof s.ms !== "string" || s.ms.length !== N) return;
      const gs = String(s.gs || "").split(","); for (let i = 0; i < N; i++) { const c = s.ms.charCodeAt(i) - 48; mat[i] = clamp(c & 3, 0, 3); bd[i] = (c >> 2) & 1; gr[i] = (parseInt(gs[i], 36) || 0) / 1000; }
      Auc = +s.Auc || 0; hb = clamp(+s.hb || 2, 2, NO); bt = !!s.bt; subN = +s.subN || 0; Object.assign(A, s.A || {}); nHang = +s.nHang || 0; ped = s.ped == null ? null : +s.ped; days = +s.days || 0; curves = s.curves || {}; dil = s.dil || [];
      U.fill(0); const n = Math.round(clamp(P().l / P().Lf, 0, 1) * NX); for (let x = 0; x < n; x++) U[x] = 1; setU();
      drawOn = !!s.drawOn; ucOn = !!s.ucOn; X.act("draw", { n: drawOn ? "Гаргаж байна…" : "Гаргалт эхлүүлэх", on: drawOn }); X.act("uc", { n: ucOn ? "Зүсэлтийг зогсоох" : "Доод зүсэлт хийх", on: ucOn });
      flush(true); upd();
    },
    dispose() { kill(G); MATS.forEach((m) => { m.map?.dispose?.(); m.dispose(); }); texR.dispose(); cellG.dispose(); crG.dispose(); },
  };
  return I;
};

/* ======================= mug.longwall — урт мөргөцгийн механикжсан цогцолбор ======================= */
const ROOF = { weak: { n: "Сул занар (K = 1.5)", K: 1.5 }, med: { n: "Дунд зэргийн алевролит (K = 1.35)", K: 1.35 }, strong: { n: "Бат бөх элсэн чулуу (K = 1.25)", K: 1.25 } };
SIM.longwall = (X) => {
  const RHO = 1.4, GAM = 25, FDYN = 1.3, ACAN = 1.75 * (0.5 + 4.2), ETA = 0.85, ALEG = 2 * Math.PI * 0.16 * 0.16, AFC_CAP = 2500, TTURN = 15, KPK = 1.4, CIN = 0.05, KSH = 0.2;
  const MATS = [], km = (m) => { m.userData.keep = true; MATS.push(m); return m; };
  const MPa = (F) => F / (1000 * ALEG); // кН → МПа (2 тулгуур, Ø320 мм)
  /* ---- тооцоо ---- */
  const M = () => {
    const m = +X.p.m, Lf = +X.p.Lf, vs = +X.p.vs, w = +X.p.web, U = +X.p.ut / 100, K = (ROOF[X.p.roof] || ROOF.weak).K, h = +X.p.hmr, st = +X.p.st, Fy = +X.p.Fy;
    const T = Lf * m * w * RHO, tc = (v) => Lf / v + TTURN, day = (v) => 1440 * U / tc(v) * T, Qafc = 60 * vs * m * w * RHO, vAfc = AFC_CAP / (60 * m * w * RHO);
    const qg = +X.p.gas * (1 - +X.p.dr / 100), Qa = +X.p.Qa * 60, C = (v) => CIN + 100 * qg * day(v) / 1440 * KPK / Qa;
    const dayGas = qg > 0 ? (1 - CIN) * 1440 * Qa / (100 * qg * KPK) : Infinity;
    let vGas = 25; if (C(0.2) > 1) vGas = 0.2; else if (C(25) > 1) { let a = 0.2, b = 25; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (C(c) > 1) b = c; else a = c; } vGas = a; }
    const hc = m / (K - 1), q = GAM * (h + h) / 1000, L1 = h * Math.sqrt(2 * st / q), Lp = h * Math.sqrt(st / (3 * q)); // q, σ_t — МПа
    const pImm = hc * GAM * FDYN, Fimm = pImm * ACAN, Fmr = (L) => KSH * q * 1000 * L * 1.75, pReq = pImm + Fmr(Lp) / ACAN, Freq = pReq * ACAN / ETA, pAv = Fy * ETA / ACAN;
    const vEff = Math.min(vs, vAfc, vGas), lim = vEff >= vs - 1e-9 ? "комбайны хурд (тохируулсан)" : vEff === vAfc ? "AFC-ийн чадал" : "метан (агааржуулалт)";
    return { m, Lf, vs, w, U, K, h, st, Fy, T, tc: tc(vs), day: day(vs), dayEff: Math.min(day(Math.min(vs, vAfc)), dayGas), dayGas, Qafc, vAfc, vGas, C, Cv: C(vs), hc, q, L1, Lp, pImm, Fimm, Fmr, pReq, Freq, pAv, vEff, lim, day_: day,
      Fset: 0.65 * Fy, Py: MPa(Fy), Pset: MPa(0.65 * Fy), pillar: 0.07 * +X.p.H + 10, Smax: 0.8 * m };
  };

  /* ---- 3D ---- */
  const XL = -7.2, XR = 3.0, XF = 0.7, ZA = -2.7, ZB = 2.7, ZC = 0.1, Y0 = 0.75; // ZC — дээврийн давхаргыг энэ z-ээс урагш зүсэж авсан (секцүүд харагдана)
  X.add(plinth(X, 10.8, 6.9, { title: "Урт мөргөцгийн цогцолбор — зүсэлттэй макет", c: "#2f2925", tx: -2.2 }), -2.1, 0, 0.1);
  const texC = rockTex(X, "#1c1c20", { seed: 41, layers: true, rep: 0.6 }), texS = rockTex(X, "#7b7368", { seed: 43, layers: true, rep: 0.7 }), texSS = rockTex(X, "#a89a80", { seed: 47, joints: true, rep: 0.7 });
  const mCoal = km(own(X, "#ffffff", { r: 0.55, m: 0.1, map: texC })), mImm = km(own(X, "#ffffff", { r: 0.9, map: texS })), mMain = km(own(X, "#ffffff", { r: 0.9, map: texSS })), mUp = km(own(X, "#c9c0b2", { r: 0.92, map: texS })), mFloor = km(own(X, "#8a8073", { r: 0.92, map: texS }));
  const mRub = km(own(X, "#6f665c", { r: 0.95, flat: true })), mY = km(own(X, "#f2c200", { r: 0.45, m: 0.3 })), mDk = km(own(X, "#2b2f36", { r: 0.6, m: 0.3 })), mPan = km(own(X, "#64748b", { r: 0.45, m: 0.6 })), mSh = km(own(X, "#e2622b", { r: 0.5, m: 0.2 }));
  const mDrum = km(own(X, "#9ca3af", { r: 0.35, m: 0.8 })), mBelt = km(own(X, "#1f2937", { r: 0.8 })), mGas = km(own(X, "#a78bfa", { op: 0.0, r: 0.2 })), mCrack = km(own(X, "#111827", { r: 1 }));
  const PALP = Array.from({ length: 11 }, (_, i) => X.col(ramp(0.25 + i * 0.075)));
  const BAR = keep(new T.BoxGeometry(1, 1, 1)); BAR.translate(0, 0.5, 0); BAR.userData.keep = true;
  const DOD = keep(new T.DodecahedronGeometry(1, 0)); DOD.userData.keep = true;
  const NR = 320, rub = new T.InstancedMesh(DOD, mRub, NR); rub.frustumCulled = false; X.g.add(rub); X.tag(rub, "Гоаф — бэхэлгээний ард нурсан шууд дээвэр (сийрэгжсэн чулуулаг)");
  const RB = Array.from({ length: NR }, () => ({ x: 0, y: 0, z: 0, s: 0, a: 0, b: 0 }));
  const FLOW = streaks(X, 90, { len: 0.12, th: 0.05, op: 0.95 }); X.g.add(FLOW.mesh);
  const bd = board(X, 3.6, 2.9, { px: 1000, y: 1.0 }); X.add(bd.g, 5.7, 0, -1.3, -0.55); X.tag(bd.g, "Самбар: тулгуурын даралтын бүртгэгч (секц бүрийн манометр), сүүлийн мөчлөгүүд");
  let G = null, S = {};
  function build() {
    kill(G); G = new T.Group(); X.g.add(G);
    const p = M(), s = clamp(3.6 / (p.m + p.hc + p.h + 8), 0.06, 0.14), ys = Y0 + p.m * s, yi = ys + p.hc * s, ym = yi + p.h * s, YT = ym + 0.55, sl = 4.7 * s, tip = 0.5 * s, XG = XF - tip - sl;
    const nS = clamp(Math.floor((ZB - ZA) / (1.75 * s)), 8, 36), dz = (ZB - ZA) / nS;
    S = { s, ys, yi, ym, YT, XG, nS, dz, tip, sl };
    // давхаргууд
    const bx = (x0, x1, y0, y1, z0, z1, m) => { const b = X.box(x1 - x0, y1 - y0, z1 - z0, m); b.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2); G.add(b); return b; };
    X.tag(bx(XL, XR, 0.22, Y0, ZA, ZB + 0.7, mFloor), "Ул (хөрс) давхарга");
    S.coal = bx(XF + p.w * s, XR, Y0, ys, ZA, ZB, mCoal); X.tag(S.coal, `Нүүрсний давхарга m = ${p.m} м (ρ = 1.4 т/м³)`);
    const web = X.box(p.w * s, ys - Y0, 1, mCoal); web.position.set(XF + p.w * s / 2, Y0, 0); G.add(web); S.web = web; X.tag(web, `Дараагийн зүсэлтийн өргөн (web) w = ${p.w} м`);
    X.tag(bx(XG, XR, ys, yi, ZA, ZC, mImm), `Шууд дээвэр: нурах өндөр h_c = m/(K − 1) = ${nf(p.hc, 1)} м`);
    S.main = bx(XG, XR, yi, ym, ZA, ZC, mMain); X.tag(S.main, `Үндсэн дээвэр h = ${p.h} м, σ_t = ${X.p.st} МПа — анхны алхам L₁ ≈ ${nf(p.L1, 0)} м, үечилсэн Lp ≈ ${nf(p.Lp, 0)} м`);
    X.tag(bx(XL, XR, ym + 0.02, YT, ZA, ZC, mUp), "Дээд давхаргууд (ачаалал)");
    // үндсэн дээврийн консол (гоаф дээгүүр унжина)
    const cg = new T.BoxGeometry(1, p.h * s, ZC - ZA); cg.translate(-0.5, p.h * s / 2, 0); S.cant = new T.Mesh(cg, mMain); S.cant.position.set(XG, yi, (ZA + ZC) / 2); G.add(S.cant); X.tag(S.cant, "Үндсэн дээврийн консол — урт нь Lp хүрэхэд хугарна (үечилсэн суулт)");
    S.crack = X.box(0.02, p.h * s * 1.02, ZC - ZA + 0.02, mCrack); S.crack.position.set(XG, yi - 0.005, (ZA + ZC) / 2); S.crack.visible = false; G.add(S.crack);
    S.blocks = Array.from({ length: 6 }, () => { const b = new T.Mesh(new T.BoxGeometry(1, p.h * s, ZC - ZA), mMain); b.visible = false; G.add(b); return b; });
    // бэхэлгээний секцүүд
    S.sh = []; S.legM = [];
    for (let k = 0; k < nS; k++) {
      const g = new T.Group(), z = ZA + (k + 0.5) * dz; g.position.set(XF - tip, Y0, z); g.scale.setScalar(s); G.add(g);
      const base = X.box(3.0, 0.45, 1.4, mY); base.position.set(-2.1, 0, 0); g.add(base);
      const can = new T.Group(); can.position.y = p.m; g.add(can);
      const cp = X.box(4.7, 0.28, 1.6, mY); cp.position.set(-2.35, -0.28, 0); can.add(cp);
      const lm = own(X, "#d1d5db", { r: 0.25, m: 0.8 });
      const legs = [-1.5, -2.6].map((x) => { const l = new T.Mesh(BAR, lm); l.scale.set(0.3, p.m - 0.73, 0.3); l.position.set(x, 0.45, 0); g.add(l); return l; });
      const gob = new T.Mesh(BAR, mY); seg(gob, -4.6, p.m - 0.3, 0, -3.5, 0.45, 0); gob.scale.x = 0.25; gob.scale.z = 1.4; g.add(gob);
      const ram = X.box(0.9, 0.2, 0.25, mDk); ram.position.set(-0.4, 0.15, 0); g.add(ram);
      X.tag(g, `Бэхэлгээний секц №${k + 1}: 2 тулгуур Ø320 мм, даац ${X.p.Fy} кН`);
      S.sh.push({ g, can, legs, dx: 0, st: 0 }); S.legM.push(lm);
    }
    // AFC (хусуурт конвейер) — секц бүрд нэг хавтан
    S.pans = []; for (let k = 0; k < nS; k++) { const pn = X.box(0.95 * s, 0.75 * s, dz * 1.01, mPan); pn.position.set(XF - 0.5 * s, Y0, ZA + (k + 0.5) * dz); G.add(pn); S.pans.push(pn); }
    X.tag(S.pans[0], `Хусуурт конвейер (AFC): суурилуулсан чадал ${AFC_CAP} т/ц`);
    // комбайн (хос хүрдтэй)
    const sh = new T.Group(); sh.scale.setScalar(s); G.add(sh); S.shr = sh;
    const body = X.rbox(1.8, 1.3, 9.0, 0.12, mSh); body.position.set(-0.4, 0.75, 0); sh.add(body);
    const cab = X.box(1.2, 0.5, 2.0, mDk); cab.position.set(-0.6, 2.05, 0); sh.add(cab);
    const rd = Math.min(1.4, p.m * 0.5); S.drums = [];
    [-1, 1].forEach((d) => { const arm = X.box(0.6, 0.5, 2.6, mSh); arm.position.set(0.1, 0.9, d * 5.3); sh.add(arm);
      const dr = new T.Group(); dr.position.set(p.w / 2, (d > 0 ? p.m - rd : rd) - 0.75, d * 6.6); sh.add(dr);
      const cy = X.cyl(rd, rd, p.w, mDrum, { seg: 18 }); cy.rotation.z = -Math.PI / 2; cy.position.x = -p.w / 2; dr.add(cy);
      for (let i = 0; i < 6; i++) { const v = X.box(p.w * 0.9, 0.12, rd * 2.15, mDk); v.rotation.x = i * Math.PI / 6; v.position.y = 0; dr.add(v); }
      S.drums.push(dr); });
    sh.position.set(XF - 0.3 * s, Y0 + 0.75 * s, ZA); X.tag(sh, "Хос хүрдэт комбайн (shearer): тэргүүлэх хүрд — дээд, дагах — доод нүүрс");
    // штрек (maingate): шат дамжуулагч, туузан конвейер
    const gy = Y0; bx(XG - 0.3, XR, gy - 0.01, gy, ZB + 0.05, ZB + 0.65, mBelt);
    const stl = X.box(1.2, 0.18, 0.28, mPan); stl.position.set(XF + 0.1, gy, ZB + 0.25); G.add(stl); X.tag(stl, "Шат дамжуулагч (stage loader) — бутлууртай");
    const belt = X.box(XR - XF - 0.6, 0.08, 0.22, mBelt); belt.position.set((XF + 0.7 + XR) / 2, gy + 0.12, ZB + 0.25); G.add(belt); X.tag(belt, "Туузан конвейер (maingate)");
    // метаны манан (tailgate тал)
    S.gas = []; for (let i = 0; i < 5; i++) { const g = new T.Mesh(new T.SphereGeometry(1, 14, 10), mGas); g.position.set(XF + 0.05 + (i % 2) * 0.12, ys - 0.06, ZC + 0.3 + i * 0.45); g.scale.set(0.3, 0.08, 0.4); G.add(g); S.gas.push(g); }
    X.tag(S.gas[0], "Метаны давхраажилт дээврийн дор (буцах агаар tailgate руу) — өнгө нь CH₄ %-иар");
    // гоафын нурангийн байрлал
    const q = rng(77); RB.forEach((b) => { b.x0 = q(); b.s = (0.35 + q() * 0.9) * s; b.y = Y0 + b.s * 0.7 + (q() ** 0.7) * Math.max(0, yi - Y0 - 1.6 * b.s); b.z = ZA + q() * (ZB - ZA); b.a = q() * 6; b.b = q() * 6; });
    FLOW.setPaths([{ pts: [[XF - 0.5 * s, Y0 + 0.8 * s, ZA], [XF - 0.5 * s, Y0 + 0.8 * s, ZB + 0.25], [XF + 0.7, Y0 + 0.2, ZB + 0.25], [XR - 0.1, Y0 + 0.21, ZB + 0.25]] }]);
    LB[0].pos.splice(0, 3, XF + 0.9, (Y0 + ys) / 2, ZA - 0.1); LB[1].pos.splice(0, 3, XG - 1.5, (Y0 + yi) / 2, ZB); LB[2].pos.splice(0, 3, XG - 0.6, ym + 0.1, ZB); LB[3].pos.splice(0, 3, XR - 0.6, Y0 + 0.3, ZB + 0.4); LB[4].pos.splice(0, 3, XF + 0.1, ys + 0.05, ZC + 1.2);
    shadow(G); placeRubble(); placeBlocks(); updShields(0);
  }
  const LB = [X.label("Нүүрсний нүүр", [0, 0, 0]), X.label("Гоаф", [0, 0, 0]), X.label("Үндсэн дээвэр", [0, 0, 0]), X.label("Maingate", [0, 0, 0]), X.label("CH₄ (буцах агаар)", [0, 0, 0])];

  /* ---- төлөв ---- */
  let r = rng(515), Adv = 0, cyc = 0, tons = 0, lastBr = 0, nBr = 0, brs = [], conv = 0, convC = 0, saw = [], twar = [], pend = null, pass = null, ff = 0, overload = false, stop = 0, lastP = null, dir = 1, firstDone = false;
  function placeRubble() {
    const s = S.s, span = S.XG - XL - 0.05;
    RB.forEach((b, i) => { let x = S.XG - 0.05 - ((b.x0 * span + Adv * s) % span); _e.set(b.a, b.b, 0); _q.setFromEuler(_e); _m4.compose(_p.set(x, b.y, b.z), _q, _s.set(b.s * 1.3, b.s, b.s)); rub.setMatrixAt(i, _m4); });
    rub.instanceMatrix.needsUpdate = true;
  }
  function placeBlocks() {
    const s = S.s, p = M(); let k = 0;
    for (let i = brs.length - 1; i >= 0 && k < S.blocks.length; i--) { const b = brs[i], L = b.L, x1 = S.XG - (Adv - b.a) * s, x0 = x1 - L * s; if (x1 < XL) break; const m = S.blocks[k++];
      m.visible = true; m.scale.x = Math.max(0.01, Math.min(L * s, x1 - XL)); m.position.set(Math.max(XL, x0) + m.scale.x / 2, S.yi - 0.45 * p.m * s + p.h * s / 2, (ZA + ZC) / 2); m.rotation.z = 0.07 * (i % 2 ? 1 : -1); }
    for (; k < S.blocks.length; k++) S.blocks[k].visible = false;
    const ov = Adv - lastBr; S.cant.scale.x = Math.max(0.001, ov * s); const Lc = firstDone ? p.Lp : p.L1; S.cant.rotation.z = 0.06 * (ov / Math.max(1, Lc)) ** 2;
  }
  // нэг мөчлөг (зүсэлт + бэхэлгээ урагшлах): дээврийн тоосгон загвар
  function cycle(noise = true) {
    const p = M(); Adv += p.w; cyc++; tons += p.T;
    const Lc = (firstDone ? p.Lp : p.L1) * (pend ?? 1), ov = Adv - lastBr; let br = false, note = "";
    let Fd = p.Fimm * (1 + (noise ? 0.05 * gss(r) : 0)) + p.Fmr(Math.min(ov, Lc));
    if (ov >= Lc) { br = true; Fd += 0.25 * p.Fmr(Lc); brs.push({ a: Adv, L: ov }); if (brs.length > 40) brs.shift(); note = firstDone ? "үечилсэн суулт" : "анхны суулт"; firstDone = true; lastBr = Adv; nBr++; pend = 1 + 0.12 * gss(r); }
    if (overload) { Fd *= 1.55; overload = false; note = (note ? note + " + " : "") + "динамик ачаалал"; }
    const Fend = Math.min(p.Fy, p.Fset * 1.1 + Math.max(0, Fd - p.Fset) * 0.95), Fv = Math.min(p.Fy, Fend * (1 + (noise ? 0.025 * gss(r) : 0)));
    const yld = Fd > p.Fy, dc = 2 + (yld ? (Fd - p.Fy) / p.Fy * 120 : 0); conv += dc; convC = dc;
    const tw = p.Fset + 0.6 * (Fv - p.Fset);
    saw.push([+(Adv - p.w).toFixed(2), +p.Pset.toFixed(1)], [+(Adv - 0.02).toFixed(2), +MPa(Fv).toFixed(1)]); twar.push([+Adv.toFixed(2), +MPa(tw).toFixed(1)]);
    if (saw.length > 560) saw.splice(0, saw.length - 560); if (twar.length > 280) twar.shift();
    lastP = { F: Fv, tw, Fd, yld, br, note, adv: Adv, cyc };
    if (Fd > 1.6 * p.Fy) { stop = 1; lastP.note = (note ? note + "; " : "") + "секц гацсан — нүүр зогсов"; }
    if (br || yld || stop) X.row([+Adv.toFixed(1), cyc, Math.round(tons), +MPa(tw).toFixed(1), +MPa(Fv).toFixed(1), +Math.min(99, p.Cv).toFixed(2), lastP.note || (yld ? "ухрах хавхлага нээгдэв" : "")]);
    if (br) { S.crack.visible = true; S.crackT = 0.8; }
    return lastP;
  }
  function updShields(dt) {
    const p = M(), s = S.s; const F = lastP ? lastP.F : p.Fset;
    S.sh.forEach((h, k) => { h.g.position.x = XF - S.tip + h.dx * s; const f = clamp((MPa(F) * (1 + 0.04 * Math.sin(k * 1.7 + cyc)) - p.Pset) / Math.max(1, p.Py - p.Pset), 0, 1); S.legM[k].color.copy(PALP[Math.round(f * 10)]); h.can.position.y = p.m - (h.st === 1 ? 0.12 : 0); });
    S.pans.forEach((pn, k) => (pn.position.x = XF - 0.5 * s + (S.sh[k].dx > 0.5 * p.w ? p.w * s : 0)));
  }
  const gB = gate(4);
  function drawBoard() {
    const p = M();
    bd.scr.set((c, W, H) => {
      txt(c, "Тулгуурын даралт — сүүлийн мөчлөгүүд", 20, 28, { f: F(28, 800) });
      const pts = saw.slice(-80), lo = pts.length ? pts[0][0] : 0;
      gplot(c, 4, 48, W - 8, H * 0.6, [{ pts, c: "#2563eb", w: 3 }], { xr: [lo, Math.max(lo + 10, Adv)], yr: [0, Math.ceil(p.Py / 10) * 10 + 5], lines: [{ y: p.Py, n: `ухрах ${nf(p.Py, 0)} МПа`, c: "#dc2626" }, { y: p.Pset, n: "тавих", c: "#16a34a" }], xl: "Урагшлалт, м", yl: "МПа", fs: 20 });
      const y0 = 48 + H * 0.6 + 34, F0 = lastP ? lastP.F : p.Fset;
      txt(c, `Одоо: ${nf(MPa(F0), 1)} МПа (${nf(F0 / p.Fy * 100, 0)} % даацын) · TWAR ${lastP ? nf(MPa(lastP.tw), 1) : "—"} МПа`, 20, y0, { f: F(24, 800), c: lastP?.yld ? "#b91c1c" : "#0f172a" });
      txt(c, `Шаардлагатай ${nf(p.Freq, 0)} кН · байгаа ${X.p.Fy} кН · хумилт ${nf(conv, 0)} мм`, 20, y0 + 36, { f: F(22, 700) });
      txt(c, `CH₄ ${nf(Math.min(99, p.Cv), 2)} % · ${nf(p.dayEff / 1000, 1)} мян.т/хон · хязгаарлагч: ${p.lim}`, 20, y0 + 70, { f: F(22, 700), c: p.Cv > 1 ? "#b91c1c" : "#334155" });
    });
  }
  function plotChart() {
    const p = M();
    if (X.p.cv === "out") {
      X.chartCfg({ x: "Комбайны хурд v_s, м/мин", y: "Хоногийн олборлолт, мян.т", type: "line", xr: [3, 20], yr: null, lines: [{ x: p.vAfc, n: "AFC хязгаар", c: "#f59e0b" }].concat(p.vGas > 0 && p.vGas < 20 ? [{ x: p.vGas, n: "CH₄ 1 %", c: "#7c3aed" }] : []).concat([{ x: p.vs, n: "тохируулсан", c: "#64748b" }]),
        series: [{ n: "Зүсэлтээр (хязгааргүй)", c: "#94a3b8" }, { n: "Бодит (AFC, метан)", c: "#16a34a" }] });
      const a = [], b = []; for (let v = 3; v <= 20; v += 0.5) { a.push([v, +(p.day_(v) / 1000).toFixed(2)]); b.push([v, +(Math.min(p.day_(Math.min(v, p.vAfc)), p.dayGas) / 1000).toFixed(2)]); }
      X.plotSet(0, a); X.plotSet(1, b);
    } else {
      X.chartCfg({ x: "Лавын урагшлалт, м", y: "Тулгуурын даралт, МПа", type: "line", xr: null, yr: [0, Math.ceil(p.Py / 10) * 10 + 5], lines: [{ y: p.Py, n: "ухрах (yield)", c: "#dc2626" }, { y: p.Pset, n: "тавих (set)", c: "#16a34a" }], series: [{ n: "Тулгуурын даралт (мөчлөг)", c: "#2563eb" }, { n: "TWAR", c: "#f59e0b" }] });
      X.plotSet(0, saw); X.plotSet(1, twar);
    }
  }
  const upd = () => { drawBoard(); plotChart(); };
  function obsW() { const a = brs.map((b) => b.a); return { first: a.length ? a[0] : null, per: a.length > 1 ? (a[a.length - 1] - a[0]) / (a.length - 1) : null }; }
  function record() {
    const p = M(), o = obsW();
    X.row([+Adv.toFixed(1), cyc, Math.round(tons), lastP ? +MPa(lastP.tw).toFixed(1) : "—", saw.length ? +Math.max(...saw.map((q) => q[1])).toFixed(1) : "—", +Math.min(99, p.Cv).toFixed(2), "хураангуй: " + p.lim]);
    X.step(5);
    X.result(`Нэг зүсэлт ${nf(p.T, 0)} т, мөчлөг ${nf(p.tc, 1)} мин → <b>${nf(p.day, 0)} т/хоног</b> (${nf(p.day * 330 / 1e6, 2)} сая т/жил); AFC ачаалал ${nf(p.Qafc / AFC_CAP * 100, 0)} %. ` +
      `Нурах өндөр h<sub>c</sub> = ${nf(p.hc, 1)} м → шаардлагатай даац <b>${nf(p.Freq, 0)} кН</b> (байгаа ${X.p.Fy} кН). Анхны суулт: онол ${nf(p.L1, 0)} м / ажигласан ${o.first == null ? "—" : nf(o.first, 0) + " м"}; үечилсэн: онол ${nf(p.Lp, 0)} м / ажигласан ${o.per == null ? "—" : nf(o.per, 1) + " м"}. ` +
      `CH₄ = ${nf(Math.min(99, p.Cv), 2)} % ${p.Cv > 1 ? "⚠️ > 1 % — метанаар хязгаарлагдана (агаар нэмэх/дегазаци)" : "✓"}. Хязгаарлагч хүчин зүйл: <b>${p.lim}</b>.`);
  }

  const I = {
    title: "Олон улсын технологи: нүүрсний урт мөргөцгийн механикжсан цогцолбор — комбайн, бэхэлгээний даац, дээврийн үечилсэн даралт, метан",
    goal: "Давхаргын зузаан, лавын урт, комбайны хурдаар <b>нэг мөчлөгийн ба хоногийн олборлолт</b>-ыг тооцоолох; шууд дээврийн нурах өндрөөс <b>механикжсан бэхэлгээний шаардлагатай даац</b>-ыг тодорхойлж секцийн тулгуурын даралтын мөчлөгийг ажиглан үндсэн дээврийн <b>анхны ба үечилсэн суулт</b>-ын алхмыг тогтоох; метан ялгарлаар лавын агаарын хэмжээг шалгаж, хамгаалалтын цул, гадаргын суулттай уялдуулах.",
    kit: ["Лавын цогцолборын макет: хос хүрдэт комбайн (shearer), хусуурт конвейер (AFC), механикжсан бэхэлгээний секц (2 тулгуурт, 8000–10000 кН), шат дамжуулагч, туузан конвейер", "Тулгуурын даралтын бүртгэгч", "Метан хэмжигч", "Дээврийн загварын стенд (эквивалент материал)"],
    theory: "<p><b>Олборлолт.</b> Нэг зүсэлтийн тонн T = L<sub>f</sub>·m·w·ρ (зүсэлтийн өргөн w 0.8–1.0 м, ρ 1.3–1.45 т/м³). Мөчлөгийн хугацаа (хоёр чиглэлт) t<sub>c</sub> = L<sub>f</sub>/v<sub>s</sub> + t<sub>эргэлт</sub> (v<sub>s</sub> 5–15 м/мин). Хоногийн олборлолт = (1440/t<sub>c</sub>)·T·η<sub>ашиглалт</sub> (50–70 %). AFC-ийн шаардлагатай чадал Q ≥ 60·v<sub>s</sub>·m·w·ρ (т/ц).</p>" +
      "<p><b>Бэхэлгээний даац.</b> Шууд дээврийн нурах өндөр h<sub>c</sub> = m/(K − 1) (сийрэгжилт K 1.25–1.5 → 2–4·m). Ачааллын нягт p = h<sub>c</sub>·γ·(1–1.5 динамик коэф.) + үндсэн дээврийн блокийн ачаалал. Секцийн шаардлагатай даац F = p·(канопын талбай: өргөн 1.75 м × (нүүр хүртэлх зай + канопын урт))/η; тавих (setting) даралт ≈ ухрах (yield)-ын 60–80 %.</p>" +
      "<p><b>Үндсэн дээвэр</b> — хоёр үзүүрээрээ бэхлэгдсэн дам нуруу: анхны суултын алхам L<sub>1</sub> = h·√(2σ<sub>t</sub>/q); дараа нь консол хэлбэрээр үечилсэн суулт L<sub>p</sub> = h·√(σ<sub>t</sub>/(3q)) ≈ L<sub>1</sub>/2.45; q = γ·(h + дээрх ачаалал) (энд дээрх ачаалал ≈ h — жишээ). Тулгуурын даралтын бичлэгт 10–25 м тутам оргил (ухрах хавхлага нээгдэх) харагдана. Мөчлөг: тавих → өсөх (цаг жигнэсэн дундаж эсэргүүцэл TWAR) → ухрах.</p>" +
      "<p><b>Метан.</b> Нүүрний ялгарал q (м³/т) × олборлолтын хурд; шаардлагатай агаар Q<sub>агаар</sub> = q<sub>CH₄</sub>/(0.01 − C<sub>орох</sub>)·k<sub>оргил</sub> (k 1.3–1.6); гоафын дегазаци ялгарлыг бууруулна. Буцах агаарт C = C<sub>орох</sub> + q<sub>CH₄</sub>·k/Q. <b>Хамгаалалтын цул</b> (Вилсон) — 300–400 м гүнд 20–40 м (энд ≈ 0.07·H + 10 м). Гадаргын суулт S<sub>max</sub> ≈ (0.7–0.9)·m (msv.subs-ийг үз).</p>" +
      "<p><i>Ойлголт:</i> лав бол хяналттай нуралтын доорх үйлдвэр: бүтээмжийг комбайн, конвейер, метаны шингэрүүлэлт, дээврийн хяналтын хамгийн удаан нь тогтооно — дээвэр өөрийгөө тулгуурын даралтаар үе үе «зарлана».</p>",
    safety: "Лавын нүүрэнд бэхэлгээгүй дээврийн дор зогсохгүй; комбайн, конвейерийн хөдлөх хэсэг; метан 1 % → цахилгаан таслах, 2 % → хүмүүсийг гаргах; нүүрсний тоос — услах, инертжүүлэх; дээврийн огцом суулт, гоафын хий.",
    steps: ["Давхаргын зузаан, гүн, лавын уртыг оруулна", "Комбайны хурд, зүсэлтийн өргөнөөр мөчлөг, хоногийн олборлолтыг тооцоолно", "Нурах өндрөөр бэхэлгээний шаардлагатай даацыг тодорхойлж секцийг сонгоно", "Лавыг урагшлуулж тулгуурын даралтын бичлэгээс анхны ба үечилсэн суултын алхмыг тогтооно", "Метан ялгарлаар агаарын хэмжээг шалгана", "Бүтээмжийг хязгаарлаж буй хүчин зүйлийг тодорхойлно"],
    params: [
      { k: "m", n: "Давхаргын зузаан m", u: "м", min: 1.5, max: 5, step: 0.1, v: 3 },
      { k: "Lf", n: "Лавын урт L_f", u: "м", min: 120, max: 350, step: 10, v: 250 },
      { k: "H", n: "Гүн", u: "м", min: 150, max: 800, step: 10, v: 350 },
      { k: "vs", n: "Комбайны хурд v_s", u: "м/мин", min: 3, max: 20, step: 0.5, v: 8 },
      { k: "web", n: "Зүсэлтийн өргөн w", opts: [["0.8", "0.8 м"], ["1.0", "1.0 м"]], v: "0.8" },
      { k: "roof", n: "Шууд дээвэр", opts: Object.entries(ROOF).map(([k, v]) => [k, v.n]), v: "weak" },
      { k: "hmr", n: "Үндсэн дээврийн зузаан h", u: "м", min: 4, max: 25, step: 1, v: 10 },
      { k: "st", n: "Суналтын бат бэх σ_t", u: "МПа", min: 2, max: 10, step: 0.5, v: 5 },
      { k: "Fy", n: "Секцийн даац (yield)", u: "кН", min: 5000, max: 12000, step: 250, v: 8000 },
      { k: "gas", n: "Хийн агууламж (ялгарал)", u: "м³/т", min: 0, max: 15, step: 0.5, v: 4 },
      { k: "Qa", n: "Лавын агаарын хэмжээ", u: "м³/с", min: 15, max: 80, step: 1, v: 35 },
      { k: "dr", n: "Гоафын дегазаци", u: "%", min: 0, max: 70, step: 5, v: 0 },
      { k: "ut", n: "Ашиглалтын коэффициент", u: "%", min: 30, max: 85, step: 1, v: 60 },
      { k: "cv", n: "График", opts: [["pr", "Тулгуурын даралт – урагшлалт"], ["out", "Олборлолт – комбайны хурд"]], v: "pr" },
    ],
    actions: [{ k: "shear", n: "Зүсэлт хийх (нэг явалт)", pri: true, icon: "play" }, { k: "adv", n: "Секцүүдийг урагшлуулах", icon: "play" }, { k: "ff", n: "Хурдасгаж ухраах (80 м)", icon: "play" }, { k: "read", n: "Тулгуурын даралт унших", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "plus" }, { k: "ovl", n: "Хэт ачааллын үзэгдэл", icon: "fire" }],
    chart: { x: "Лавын урагшлалт, м", y: "Тулгуурын даралт, МПа", type: "line", series: [{ n: "Тулгуурын даралт", c: "#2563eb" }] },
    cols: ["Урагшлалт, м", "Мөчлөг", "Олборлолт, т", "Тулгуурын дундаж даралт, МПа", "Оргил, МПа", "CH₄, %", "Тайлбар"],
    view: { pos: [3.0, 4.4, 8.6], target: [-0.9, 1.3, 0.5] },
    reset() {
      r = rng(515); Adv = 0; cyc = 0; tons = 0; lastBr = 0; nBr = 0; brs = []; conv = 0; convC = 0; saw = []; twar = []; pend = null; pass = null; ff = 0; overload = false; stop = 0; lastP = null; dir = 1; firstDone = false;
      build(); S.crackT = 0; FLOW.set(0, 0, "#111827"); X.result(null); upd();
    },
    onParam(k) {
      if (["m", "roof", "hmr", "web", "Fy", "st"].includes(k)) { if (!pass) build(); else { X.note("Зүсэлт дууссаны дараа шинэчлэгдэнэ", true); } }
      if (k === "m" || k === "Lf" || k === "H") X.step(0);
      if (k === "vs" || k === "web" || k === "ut") X.step(1);
      if (k === "Fy" || k === "roof") X.step(2);
      if (k === "gas" || k === "Qa" || k === "dr") X.step(4);
      upd();
    },
    onAction(k) {
      const p = M();
      if (k === "shear") {
        if (stop) { X.note("Нүүр зогссон: гацсан секцийг суллаж, дээврийг бэхэлсний дараа (Шинээр эхлэх эсвэл даацыг нэмэх)", true); stop = 0; return; }
        if (pass || ff) return; pass = { t: 0, dir, adv: false }; dir = -dir; X.step(1); FLOW.set(0, 1.3, "#111827");
        if (p.Cv >= 2) X.note(`CH₄ = ${nf(Math.min(99, p.Cv), 1)} % ≥ 2 % — хүмүүсийг гаргана! Комбайн метаны хамгаалалтаар тасарна`, true);
        else if (p.Cv > 1) X.note(`CH₄ = ${nf(p.Cv, 2)} % > 1 % — метан хэмжигч комбайны тэжээлийг таслана: хурдыг ≤ ${nf(p.vGas, 1)} м/мин болгох эсвэл агаар/дегазаци нэмэх`, true);
      } else if (k === "adv") { if (pass) pass.fast = true; else X.note("Секцүүд комбайныг дагаж урагшилна — эхлээд зүсэлт хий", true); }
      else if (k === "ff") { if (pass) return; if (stop) { X.note("Нүүр зогссон — эхлээд сэргээ (Зүсэлт товч)", true); return; } ff = Math.round(80 / p.w); X.step(3); FLOW.set(0, 1.2, "#111827"); }
      else if (k === "read") {
        if (!lastP) { X.note("Бичлэг алга — эхлээд зүсэлт хий", true); return; }
        const F0 = lastP.F * (1 + 0.02 * gss(r)); X.row([+Adv.toFixed(1), cyc, Math.round(tons), +MPa(lastP.tw).toFixed(1), +MPa(F0).toFixed(1), +Math.min(99, p.Cv).toFixed(2), "манометрийн уншилт"]);
        X.note(`Тулгуурын даралт ${nf(MPa(F0), 1)} МПа (${nf(F0, 0)} кН, ${nf(F0 / p.Fy * 100, 0)} %), TWAR ${nf(MPa(lastP.tw), 1)} МПа`); X.step(3);
      } else if (k === "rec") record();
      else if (k === "ovl") { overload = true; X.note("Дараагийн мөчлөгт динамик ачаалал (зузаан блок огцом суух) — ×1.55"); }
    },
    tick(dt) {
      if (!S.sh) return; const p = M(), s = S.s;
      if (pass) {
        const dur = pass.fast ? 1.6 : 4.2; pass.t += dt; const u = clamp(pass.t / dur, 0, 1), z = pass.dir > 0 ? lerp(ZA - 0.5, ZB + 0.3, u) : lerp(ZB + 0.3, ZA - 0.5, u);
        S.shr.position.z = clamp(z, ZA + 0.6, ZB - 0.6); S.drums.forEach((d) => (d.rotation.x += dt * 9 * pass.dir));
        const zc = clamp(z, ZA, ZB); if (pass.dir > 0) { S.web.scale.z = Math.max(0.001, ZB - zc); S.web.position.z = (zc + ZB) / 2; } else { S.web.scale.z = Math.max(0.001, zc - ZA); S.web.position.z = (ZA + zc) / 2; }
        S.sh.forEach((h, k) => { const zk = ZA + (k + 0.5) * S.dz, behind = pass.dir > 0 ? z - zk : zk - z, lag = 3 * S.dz;
          if (behind > lag) { const f = clamp((behind - lag) / (1.5 * S.dz), 0, 1); h.dx = f * p.w; h.st = f < 1 ? 1 : 0; } });
        if (u >= 1) { pass = null; S.sh.forEach((h) => { h.dx = 0; h.st = 0; }); S.web.scale.z = ZB - ZA; S.web.position.z = 0; const c = cycle(); placeRubble(); placeBlocks(); upd(); FLOW.set(0, 0, "#111827");
          if (c.br) X.note(`${c.note === "анхны суулт" ? "Анхны" : "Үечилсэн"} суулт ${nf(Adv, 1)} м урагшлалтад: тулгуурын даралт ${nf(MPa(c.F), 1)} МПа${c.yld ? " — ухрах хавхлага нээгдэв" : ""}`, c.yld);
          if (stop) X.note("⚠️ Ачаалал > 1.6 × даац: секцүүд гацаж, дээвэр огцом суув — нүүр зогслоо. Илүү даацтай секц сонго", true);
          X.step(3); }
        updShields(dt);
      } else if (ff > 0) {
        const n = Math.min(ff, Math.max(1, Math.round(dt * 25))); for (let i = 0; i < n && !stop; i++) { cycle(); ff--; }
        if (stop) { ff = 0; X.note(`⚠️ ${nf(Adv, 1)} м-т секцүүд гацаж нүүр зогслоо (ачаалал > 1.6 × даац)`, true); }
        placeRubble(); placeBlocks(); updShields(dt); if (gB(dt)) { plotChart(); drawBoard(); }
        if (ff <= 0) { FLOW.set(0, 0, "#111827"); upd(); const o = obsW(); X.note(`Урагшлалт ${nf(Adv, 0)} м: анхны суулт ${o.first == null ? "—" : nf(o.first, 0) + " м"}, үечилсэн ≈ ${o.per == null ? "—" : nf(o.per, 1) + " м"} (онол L₁ = ${nf(p.L1, 0)}, Lp = ${nf(p.Lp, 0)} м)`); }
      }
      FLOW.upd(dt);
      if (S.crackT > 0) { S.crackT -= dt; S.crack.visible = S.crackT > 0 && Math.sin(S.crackT * 30) > -0.3; }
      const g = clamp(p.Cv / 2, 0, 1); mGas.opacity = 0.06 + 0.32 * g; mGas.color.copy(PALP[Math.round(clamp(p.Cv / 2, 0, 1) * 10)]);
    },
    read() {
      const p = M(), o = obsW();
      return [["Нэг зүсэлтийн олборлолт", nf(p.T, 0), "т"], ["Мөчлөгийн хугацаа", nf(p.tc, 1), "мин"], ["Хоногийн олборлолт", `${nf(p.day, 0)} (${nf(p.day * 330 / 1e6, 2)} сая т/жил)`, "т/хоног"], ["Бодит (AFC, CH₄ ≤ 1 %)", nf(p.dayEff, 0), "т/хоног"],
        ["AFC ачаалал", nf(p.Qafc / AFC_CAP * 100, 0), "%"], ["Нурах өндөр h_c", nf(p.hc, 1), "м"], ["Даацын нягт: шаард. / байгаа", `${nf(p.pReq, 0)} / ${nf(p.pAv, 0)}`, "кН/м²"], ["Шаардлагатай секцийн даац", nf(p.Freq, 0), "кН"],
        ["TWAR (сүүлийн мөчлөг)", lastP ? nf(MPa(lastP.tw), 1) : "—", "МПа"], ["Суултын алхам L₁ / Lp (онол)", `${nf(p.L1, 0)} / ${nf(p.Lp, 0)}`, "м"], ["Ажигласан: анхны / үечилсэн", `${o.first == null ? "—" : nf(o.first, 0)} / ${o.per == null ? "—" : nf(o.per, 1)}`, "м"],
        ["Хумилт (сүүлийн / нийт)", `${nf(convC, 0)} / ${nf(conv, 0)}`, "мм"], ["Буцах агаарын CH₄", nf(Math.min(99, p.Cv), 2) + (p.Cv > 2 ? " ⚠ гаргах" : p.Cv > 1 ? " ⚠ таслах" : ""), "%"], ["Метаны хурдны хязгаар", p.vGas >= 25 ? "—" : nf(p.vGas, 1), "м/мин"],
        ["Хязгаарлагч хүчин зүйл", stop ? "дээвэр/бэхэлгээ (нүүр зогссон)" : p.lim], ["Урагшлалт / мөчлөг", `${nf(Adv, 1)} / ${cyc}`, "м"], ["Хамгаалалтын цул (Вилсон, ойролц.)", nf(p.pillar, 0), "м"], ["Гадаргын суулт S_max", nf(p.Smax, 1), "м"]];
    },
    busy: () => !!pass || ff > 0,
    snap: () => ({ Adv, cyc, tons, lastBr, nBr, brs, conv, convC, saw, twar, pend, firstDone, lastP, stop, dir }),
    load(s) {
      if (!s) return; Adv = +s.Adv || 0; cyc = +s.cyc || 0; tons = +s.tons || 0; lastBr = +s.lastBr || 0; nBr = +s.nBr || 0; brs = Array.isArray(s.brs) ? s.brs : []; conv = +s.conv || 0; convC = +s.convC || 0;
      saw = Array.isArray(s.saw) ? s.saw : []; twar = Array.isArray(s.twar) ? s.twar : []; pend = s.pend ?? null; firstDone = !!s.firstDone; lastP = s.lastP || null; stop = +s.stop || 0; dir = s.dir === -1 ? -1 : 1; pass = null; ff = 0;
      build(); upd();
    },
    dispose() { kill(G); kill(rub); kill(FLOW.mesh); MATS.forEach((m) => { m.map?.dispose?.(); m.dispose(); }); texC.dispose(); texS.dispose(); texSS.dispose(); BAR.dispose(); DOD.dispose(); },
  };
  return I;
};

/* ======================= mplan.pit — эцсийн хүрээний оновчлол ======================= */
// 2D огтлол: NX × NY блок (өргөн 20 м, өндөр h = 20·tanθ — ±1 баганын 1:1 налуу нь θ өнцөгтэй тэнцүү), суналын дагуу 500 м сунгасан.
const PITM = {
  por: { n: "Эгц порфирын биет (Cu)", u: "% Cu" },
  vein: { n: "Налуу судал (Cu)", u: "% Cu" },
  coal: { n: "Хэвтээ нүүрсний давхарга", u: "% нүүрс", coal: true },
  two: { n: "Хоёр биет (давхцах конус)", u: "% Cu" },
};
const TWOA = 0.42, TWOX = [320, 480]; // «хоёр биет»: тус бүр нь ашиггүй, хамт нь ашигтай (давхцах конусын хөрс хуваалцана)
const PNX = 40, PNY = 20, PBW = 20, PLS = 500;
// нуугдмал үүсгүүр: координат (x, d — м) → агуулга; тогтмол үртэй гөлгөр шуугиан
const pnoise = (x, d) => 0.55 * Math.sin(x * 0.031 + d * 0.017 + 1.3) * Math.cos(x * 0.013 - d * 0.029 + 0.4) + 0.3 * Math.sin(x * 0.071 + d * 0.053 + 2.1) + 0.15 * Math.sin(x * 0.17 - d * 0.11);
function pitGrade(model, x, d) {
  const n = pnoise(x, d);
  if (model === "vein") { const xc = 230 + d / Math.tan(60 * D2R), w = 26, f = d > 240 ? Math.exp(-(d - 240) / 45) : 1; const k = Math.abs(x - xc) < w ? 1 : Math.abs(x - xc) < w + 16 ? 0.35 : 0; return Math.max(0, 0.04 + k * 1.45 * f * (1 + 0.25 * n)); }
  if (model === "coal") { const s1 = d > 85 && d < 128 ? 92 : 0, s2 = d > 205 && d < 228 && x > 120 ? 88 : 0; return Math.max(0, (s1 || s2) * (1 + 0.04 * n) * (x < 40 || x > 770 ? 0.6 : 1)); }
  if (model === "two") { const g = (cx) => Math.exp(-(((x - cx) / 45) ** 2 + ((d - 175) / 40) ** 2) / 2); return Math.max(0, 0.03 + TWOA * (g(TWOX[0]) + g(TWOX[1])) * (1 + 0.12 * n)); }
  const r = Math.exp(-(((x - 400) / 95) ** 2) / 2) * (1 + 0.18 * n), cap = d < 60 ? 0 : d < 100 ? 0.15 : d < 150 ? 1.4 : 1;
  return Math.max(0, 0.04 + 0.7 * r * cap * (d > 230 ? Math.exp(-(d - 230) / 70) : 1));
}
// эдийн засаг: BEV = T·(g·R·(P − c_s) − c_proc) − T·c_mine (хүдэр, g ≥ g_c); хоосон чулуулаг: −T·c_mine
function pitEcon(o) {
  const cs = o.coal ? 15 : 900, net = o.R * (o.P - cs), gc = o.cp / net * 100, gbe = (o.cp + o.cm) / net * 100;
  return { cs, net, gc, gbe };
}
function pitBlocks(o) { // o: {model, th, P, R, cm, cp, coal} → {g[], T[], v[], ore[]}
  const hb = PBW * Math.tan(o.th * D2R), E = pitEcon(o), N = PNX * PNY, g = new Float64Array(N), T = new Float64Array(N), v = new Float64Array(N), ore = new Uint8Array(N);
  for (let i = 0; i < PNY; i++) for (let j = 0; j < PNX; j++) {
    const k = i * PNX + j, gg = pitGrade(o.model, (j + 0.5) * PBW, (i + 0.5) * hb), rho = o.coal ? 2.6 - (gg / 100) * 1.15 : 2.7;
    g[k] = gg; T[k] = PBW * hb * PLS * rho / 1e6; // сая т
    const isOre = gg >= E.gc; ore[k] = isOre ? 1 : 0;
    v[k] = isOre ? T[k] * (gg / 100 * E.net - o.cp - o.cm) : -T[k] * o.cm; // сая $
  }
  return { g, T, v, ore, hb, E };
}
// хөвөгч конус (давталттай): эерэг блок бүрийн урвуу конусын нийлбэр ≥ 0 бол олборлоно
function floatCone(v) {
  const N = PNX * PNY, m = new Uint8Array(N), steps = []; let ch = true, it = 0;
  while (ch && it++ < 30) { ch = false;
    for (let i = 0; i < PNY; i++) for (let j = 0; j < PNX; j++) { const k = i * PNX + j; if (m[k] || v[k] <= 0 || j - i < 0 || j + i > PNX - 1) continue; // конус огтлолоос гарвал олборлох боломжгүй
      let s = 0; const cone = []; for (let a = 0; a <= i; a++) { const w = i - a; for (let b = Math.max(0, j - w); b <= Math.min(PNX - 1, j + w); b++) { const q = a * PNX + b; if (!m[q]) { s += v[q]; cone.push(q); } } }
      const ok = s >= 0; steps.push({ k, cone, s, ok }); if (ok) { cone.forEach((q) => (m[q] = 1)); ch = true; } } }
  return { m, steps };
}
// Лерчс–Гроссманн 2D (динамик программчлал): M_ij = Σ_{k≤i} v_kj; P_ij = M_ij + max(P_{i−1,j−1}, P_{i,j−1}, P_{i+1,j−1}); d — баганын гүн (блокийн тоо)
function lgPit(v) {
  const F = [], B = [], C = (j, d) => { let s = 0; for (let i = 0; i < d; i++) s += v[i * PNX + j]; return s; };
  let prev = new Float64Array(PNY + 1).fill(-Infinity); prev[0] = 0; // зүүн талын «агаар» багана: гүн 0
  for (let j = 0; j < PNX; j++) { const cur = new Float64Array(PNY + 1), bk = new Int8Array(PNY + 1);
    for (let d = 0; d <= PNY; d++) { let best = -Infinity, bb = 0; for (let e = -1; e <= 1; e++) { const dd = d + e; if (dd < 0 || dd > PNY) continue; if (prev[dd] > best) { best = prev[dd]; bb = dd; } } cur[d] = best + C(j, d); bk[d] = bb; }
    F.push(cur); B.push(bk); prev = cur; }
  let d = prev[0] >= prev[1] ? 0 : 1; const val = prev[d], depth = new Int8Array(PNX); // баруун захаас гадагш гүн 0 → сүүлийн багана ≤ 1
  for (let j = PNX - 1; j >= 0; j--) { depth[j] = d; d = B[j][d]; }
  return { depth, val, F };
}
const pitMask = (depth) => { const m = new Uint8Array(PNX * PNY); for (let j = 0; j < PNX; j++) for (let i = 0; i < depth[j]; i++) m[i * PNX + j] = 1; return m; };
function pitSum(mask, B) { let ore = 0, w = 0, val = 0, met = 0, n = 0; for (let k = 0; k < mask.length; k++) if (mask[k]) { n++; val += B.v[k]; if (B.ore[k]) { ore += B.T[k]; met += B.T[k] * B.g[k] / 100; } else w += B.T[k]; } return { ore, w, val, met, n, sr: ore > 0 ? w / ore : 0, g: ore > 0 ? met / ore * 100 : 0 }; }
// хуваарь: блокийн дараалал → хүдрийг тээрмийн хүчин чадлаар (сая т/жил) — хорогдуулсан үнэ цэнэ
function pitNPV(order, B, cap, i) { let cum = 0, npv = 0; for (const k of order) { if (B.ore[k]) cum += B.T[k]; const t = Math.max(0, cum - (B.ore[k] ? B.T[k] / 2 : 0)) / cap; npv += B.v[k] / (1 + i) ** t; } return { npv, life: cum / cap }; }
function benchOrder(mask) { const o = []; for (let i = 0; i < PNY; i++) for (let j = 0; j < PNX; j++) if (mask[i * PNX + j]) o.push(i * PNX + j); return o; }

PL.pit = (X) => {
  const N = PNX * PNY, RFS = Array.from({ length: 13 }, (_, i) => +(0.3 + i * 0.1).toFixed(1));
  const MATS = [], km = (m) => { m.userData.keep = true; MATS.push(m); return m; };
  const eco = (rf) => { const coal = X.p.model === "coal"; return { model: X.p.model, th: +X.p.th, P: (coal ? +X.p.Pc : +X.p.P) * rf, R: +X.p.R / 100, cm: +X.p.cm, cp: +X.p.cp, coal }; };
  // материалын палитр (нэг удаа): эерэг — ногоон 8 түвшин, ахиу хүдэр — улбар шар, хоосон — улаан, үнэлээгүй — агуулгаар саарал→хүрэн
  const mPos = Array.from({ length: 8 }, (_, i) => km(own(X, mix("#bbf7d0", "#15803d", i / 7), { r: 0.7 }))), mMarg = km(own(X, "#fb923c", { r: 0.7 })), mNeg = km(own(X, "#dc5b5b", { r: 0.75 }));
  const mRaw = Array.from({ length: 8 }, (_, i) => km(own(X, mix("#9ca3af", "#b45309", i / 7), { r: 0.8 }))), mGhost = km(own(X, "#e2e8f0", { op: 0.1 })), mHi = km(own(X, "#facc15", { e: "#facc15", ei: 0.5 })), mCand = km(own(X, "#7c3aed", { e: "#7c3aed", ei: 0.6 })), mFront = km(own(X, "#60a5fa", { e: "#2563eb", ei: 0.4 }));
  const mLine = km(own(X, "#111827", { r: 0.4 })), mSurf = km(own(X, "#84a45a", { r: 0.95 }));
  const BOX = keep(new T.BoxGeometry(1, 1, 1)); BOX.userData.keep = true;
  X.add(plinth(X, 9.4, 4.2, { title: "Ил уурхайн хүрээ — блок загварын огтлол (2D, суналын дагуу 500 м)", c: "#2f2925", tx: -1.2 }), -3.6, 0, 0);
  const NSEG = 2 * PNX + 2, outl = new T.InstancedMesh(BOX, mLine, NSEG); outl.frustumCulled = false; outl.count = 0; X.g.add(outl); X.tag(outl, "Хүрээний контур");
  const bd = board(X, 4.0, 3.2, { px: 1100, y: 1.0 }); X.add(bd.g, 4.4, 0, -1.0, -0.45); X.tag(bd.g, "Хувилбарын хүснэгт, захын агуулга (мониторын дэлгэц)");
  const trucks = [0, 1].map(() => { const t = truckModel(X); t.g.scale.setScalar(0.011); X.g.add(t.g); t.g.visible = false; return { t, u: Math.random(), d: 1 }; });
  let G = null, S = {}, B = null, B1 = null, valued = false, fc = null, lg = null, man = new Uint8Array(N), shells = [], fills = null, anim = null, show = null, slope = null, rows = [], path = [];
  function geom() { const th = +X.p.th, sw = Math.min(0.19, 4.4 / (PNY * Math.tan(th * D2R))), sh = sw * Math.tan(th * D2R), x0 = -3.6 - PNX * sw / 2, y0 = 0.25; return { sw, sh, x0, y0, yT: y0 + PNY * sh }; }
  const bx = (j) => S.g.x0 + (j + 0.5) * S.g.sw, by = (i) => S.g.yT - (i + 0.5) * S.g.sh;
  function build() {
    kill(G); G = new T.Group(); X.g.add(G); S = { g: geom(), m: [] }; const g = S.g;
    for (let i = 0; i < PNY; i++) for (let j = 0; j < PNX; j++) { const m = new T.Mesh(BOX, mGhost); m.scale.set(g.sw * 0.96, g.sh * 0.96, 0.55); m.position.set(bx(j), by(i), 0); m.userData.k = i * PNX + j; G.add(m); S.m.push(m);
      X.tag(m, "", (o) => pickBlock(o.userData.k)); }
    const surf = X.box(PNX * g.sw + 0.2, 0.04, 0.62, mSurf); surf.position.set(-3.6, g.yT, 0); G.add(surf);
    const base = X.box(PNX * g.sw + 0.2, 0.03, 0.62, "#475569"); base.position.set(-3.6, g.y0 - 0.03, 0); G.add(base);
    const sc = X.text(`Блок 20 × ${nf(PBW * Math.tan(+X.p.th * D2R), 1)} м (h = 20·tan ${X.p.th}°) · ${PNX} × ${PNY}`, { w: 2.6, size: 30, color: "#f8fafc", bg: "#334155" }); sc.position.set(-3.6, 0.26, 2.0); sc.rotation.x = -0.6; G.add(sc);
    shadow(G);
  }
  function valueAll() { B = pitBlocks(eco(+X.p.RF)); B1 = +X.p.RF === 1 ? B : pitBlocks(eco(1)); }
  function matFor(k) {
    if (show && show[k]) return mGhost;
    if (!valued) { const gr = B.g[k], gm = X.p.model === "coal" ? 100 : 1.2; return mRaw[clamp(Math.round(gr / gm * 7), 0, 7)]; }
    const v = B.v[k]; if (v > 0) { const vm = S.vmax || 1; return mPos[clamp(Math.ceil(v / vm * 7), 0, 7)]; } return B.ore[k] ? mMarg : mNeg;
  }
  function paint() {
    if (!B) return; S.vmax = 0; for (let k = 0; k < N; k++) S.vmax = Math.max(S.vmax, B.v[k]);
    const u = PITM[X.p.model].u; S.m.forEach((m, k) => { m.material = matFor(k); m.userData.tag = `Блок (${(k / PNX | 0) + 1}, ${k % PNX + 1}): g = ${nf(B.g[k], 2)} ${u}, T = ${nf(B.T[k], 2)} сая т` + (valued ? `, BEV = ${nfs(B.v[k], 1)} сая $ — ${B.v[k] > 0 ? "ашигтай хүдэр" : B.ore[k] ? "ахиу хүдэр (боловсруулалтыг төлнө)" : "хоосон чулуулаг"}` : ""); });
  }
  // контур: шаталсан замаар (баганын гүн)
  function outline(depth, n = PNX) {
    const g = S.g, pts = []; let pd = 0;
    for (let j = 0; j < n; j++) { const xl = g.x0 + j * g.sw, d = depth[j]; pts.push([xl, g.yT - pd * g.sh], [xl, g.yT - d * g.sh]); pd = d; }
    pts.push([g.x0 + n * g.sw, g.yT - pd * g.sh]); if (n === PNX) pts.push([g.x0 + n * g.sw, g.yT]);
    let c = 0; for (let q = 1; q < pts.length && c < NSEG; q++) { const [ax, ay] = pts[q - 1], [bx2, by2] = pts[q], L = Math.hypot(bx2 - ax, by2 - ay); if (L < 1e-6) continue;
      _p.set((ax + bx2) / 2, (ay + by2) / 2, 0.31); _q.identity(); _s.set(Math.abs(bx2 - ax) + 0.03, Math.abs(by2 - ay) + 0.03, 0.03); _m4.compose(_p, _q, _s); outl.setMatrixAt(c++, _m4); }
    outl.count = c; outl.instanceMatrix.needsUpdate = true;
    path = []; for (let j = 0; j < PNX; j++) if (depth[j] > 0 || (j > 0 && depth[j - 1] > 0)) path.push([g.x0 + (j + 0.5) * g.sw, g.yT - depth[j] * g.sh]);
    trucks.forEach((t) => (t.t.g.visible = path.length > 2));
  }
  function setShow(mask, depth) { show = mask; paint(); if (depth) outline(depth); else { outl.count = 0; path = []; trucks.forEach((t) => (t.t.g.visible = false)); } }
  const depthOf = (mask) => { const d = new Int8Array(PNX); for (let j = 0; j < PNX; j++) { let n = 0; for (let i = 0; i < PNY; i++) if (mask[i * PNX + j]) n = i + 1; d[j] = n; } return d; };
  function pickBlock(k) {
    if (!X.p.man) { X.note("Блокийг гараар сонгохын тулд «Гар горим»-ыг асаа"); return; }
    if (!valued) { valued = true; }
    const i = k / PNX | 0, j = k % PNX;
    if (!man[k]) { if (j - i < 0 || j + i > PNX - 1) { X.note("Энэ блокийн конус огтлолоос гарна — олборлох боломжгүй", true); return; } for (let a = 0; a <= i; a++) { const w = i - a; for (let b = j - w; b <= j + w; b++) man[a * PNX + b] = 1; } }
    else { for (let a = i; a < PNY; a++) { const w = a - i; for (let b = Math.max(0, j - w); b <= Math.min(PNX - 1, j + w); b++) man[a * PNX + b] = 0; } }
    setShow(man, depthOf(man)); drawBoard();
  }
  function shellCalc() {
    shells = RFS.map((rf) => { const Bp = pitBlocks(eco(rf)), r = lgPit(Bp.v); return { rf, depth: r.depth, mask: pitMask(r.depth) }; });
    const cap = +X.p.cap, i = +X.p.i / 100;
    shells.forEach((sh, k) => {
      sh.S = pitSum(sh.mask, B1); sh.worst = pitNPV(benchOrder(sh.mask), B1, cap, i).npv;
      const ord = [], seen = new Uint8Array(N); for (let q = 0; q <= k; q++) for (const b of benchOrder(shells[q].mask)) if (!seen[b]) { seen[b] = 1; ord.push(b); }
      const bc = pitNPV(ord, B1, cap, i); sh.best = bc.npv; sh.life = bc.life; });
    // давхаргууд (тунгалаг бүрхүүл) — тооцоо хийх үед л геометр үүсгэнэ
    kill(fills); fills = new T.Group(); X.g.add(fills); const g = S.g;
    shells.forEach((sh, k) => { if (!sh.S.n) return; const s2 = new T.Shape(); s2.moveTo(g.x0, g.yT); let pd = 0; for (let j = 0; j < PNX; j++) { const xl = g.x0 + j * g.sw; s2.lineTo(xl, g.yT - pd * g.sh); s2.lineTo(xl, g.yT - sh.depth[j] * g.sh); pd = sh.depth[j]; } s2.lineTo(g.x0 + PNX * g.sw, g.yT - pd * g.sh); s2.lineTo(g.x0 + PNX * g.sw, g.yT);
      const m = new T.Mesh(new T.ShapeGeometry(s2), basic(X, { c: ramp(k / 12), op: 0.07 })); m.position.z = 0.29 + k * 0.001; fills.add(m); });
  }
  const cur = () => X.p.man ? { mask: man, nm: "Гараар" } : X.p.meth === "fc" ? (fc && !anim ? { mask: fc.m, nm: "Хөвөгч конус" } : null) : (lg && !anim ? { mask: pitMask(lg.depth), nm: "LG 2D" } : null);
  function sched(mask) { const cap = +X.p.cap, i = +X.p.i / 100, w = pitNPV(benchOrder(mask), B1, cap, i); let best = null; if (shells.length) { const ord = [], seen = new Uint8Array(N); for (const sh of shells) { for (const b of benchOrder(sh.mask)) if (mask[b] && !seen[b]) { seen[b] = 1; ord.push(b); } } for (const b of benchOrder(mask)) if (!seen[b]) ord.push(b); best = pitNPV(ord, B1, cap, i).npv; } return { worst: w.npv, best, life: w.life }; }
  function slopeSens() { const f = (th) => { const o = eco(+X.p.RF); o.th = th; const Bp = pitBlocks(o); return pitSum(pitMask(lgPit(Bp.v).depth), Bp); }; const a = f(+X.p.th - 1), b = f(+X.p.th + 1); slope = (a.w - b.w) / 2; }
  function drawBoard() {
    const E = B ? B.E : pitEcon(eco(1)), u = PITM[X.p.model].u, c0 = cur(), sm = c0 && B1 ? pitSum(c0.mask, B1) : null;
    bd.scr.set((c, W, H) => {
      txt(c, "Хувилбарын хүснэгт", 22, 30, { f: F(30, 800) });
      txt(c, `Захын агуулга: ахиу g_c = ${nf(E.gc, 3)} ${u} · алдагдалгүй g_be = ${nf(E.gbe, 3)} ${u}`, 22, 72, { f: F(22, 700), c: "#1d4ed8" });
      const hd = ["Арга/RF", "Хүдэр", "Хөрс", "SR", "V, сая $", "NPV"], xs = [22, 300, 440, 580, 700, 880];
      hd.forEach((h, q) => txt(c, h, xs[q], 112, { f: F(22, 800), c: "#334155" })); c.fillStyle = "#cbd5e1"; c.fillRect(18, 126, W - 36, 2);
      rows.slice(-9).forEach((r, q) => r.forEach((v, k) => txt(c, String(v), xs[k], 150 + q * 34, { f: F(21, 600) })));
      if (sm) txt(c, `Одоо (${c0.nm}): ${nf(sm.ore, 1)} сая т хүдэр · SR ${nf(sm.sr, 2)} · ${nfs(sm.val, 0)} сая $`, 22, H - 24, { f: F(23, 800), c: "#15803d" });
    });
  }
  function plotChart() {
    X.chartCfg({ x: "Үнийн үржүүлэгч (RF)", y: "сая т · сая $", type: "line", xr: [0.3, 1.5], yr: null, lines: [{ x: +X.p.RF, n: "RF", c: "#64748b" }],
      series: [{ n: "Хүдэр, сая т", c: "#b45309" }, { n: "Хөрс, сая т", c: "#64748b" }, { n: "NPV — шилдэг (бүрхүүлээр)", c: "#16a34a" }, { n: "NPV — муу (уулаар)", c: "#dc2626" }, { n: "Хорогдуулаагүй V, сая $", c: "#2563eb" }] });
    if (!shells.length) return;
    X.plotSet(0, shells.map((s) => [s.rf, +s.S.ore.toFixed(1)])); X.plotSet(1, shells.map((s) => [s.rf, +s.S.w.toFixed(1)])); X.plotSet(2, shells.map((s) => [s.rf, +s.best.toFixed(0)])); X.plotSet(3, shells.map((s) => [s.rf, +s.worst.toFixed(0)])); X.plotSet(4, shells.map((s) => [s.rf, +s.S.val.toFixed(0)]));
  }
  function addRow(nm, mask) {
    const sm = pitSum(mask, B1), sc = sched(mask), u = PITM[X.p.model].u;
    X.row([nm, +sm.ore.toFixed(1), +sm.w.toFixed(1), +sm.sr.toFixed(2), +sm.g.toFixed(X.p.model === "coal" ? 1 : 3) + " " + u, +sm.val.toFixed(0), sc.best != null ? `${nf(sc.best, 0)} / ${nf(sc.worst, 0)}` : +sc.worst.toFixed(0), +sc.life.toFixed(1)]);
    rows.push([nm.slice(0, 16), nf(sm.ore, 0), nf(sm.w, 0), nf(sm.sr, 2), nf(sm.val, 0), nf(sc.best ?? sc.worst, 0)]); if (rows.length > 30) rows.shift(); drawBoard();
  }
  function full() { valueAll(); fc = lg = null; anim = null; setShow(null); X.result(null); drawBoard(); plotChart(); }
  function finishLG() {
    lg = lgPit(B.v); slopeSens(); setShow(pitMask(lg.depth), lg.depth); X.step(3);
    const fv = fc ? pitSum(fc.m, B).val : null; X.note(`LG 2D: оновчтой хүрээ ${nfs(lg.val, 0)} сая $` + (fv != null ? ` (хөвөгч конус ${nfs(fv, 0)} — зөрүү ${nfs(lg.val - fv, 0)})` : ""));
    drawBoard();
  }

  const I = {
    title: "Уурхайн төлөвлөлт: блокийн эдийн засгийн үнэлгээ, эцсийн хүрээ (хөвөгч конус, Лерчс–Гроссманн), хөрс хуулалтын коэффициент, үе шатууд",
    goal: "Блок загварын блок бүрийн <b>эдийн засгийн үнэлгээ</b>-г агуулга, үнэ, авалт, зардлаар тооцоолж, налуугийн хязгаарлалттай <b>эцсийн хүрээ</b>-г хөвөгч конус ба Лерчс–Гроссманны (2D динамик программчлал) аргаар тодорхойлон харьцуулах; хүдэр, хөрсний хэмжээ, <b>хөрс хуулалтын коэффициент</b>, алдагдалгүй (break-even) SR, захын агуулгыг гаргах; үнийн үржүүлэгчээр <b>үүрлэсэн хүрээ</b>, түлхэлт (pushback) үүсгэж энгийн хуваариар NPV-г үнэлэх.",
    kit: ["Уурхайн төлөвлөлтийн программ (Whittle/NPV Scheduler/MineSight төрлийн)", "Блок загвар (expl.block-оос)", "Эдийн засгийн параметр (үнэ, зардал, авалт)", "Геотехникийн налуугийн өнцөг", "Зүсэлтийн цаас, өнгийн харандаа (гар аргаар LG)"],
    theory: "<p><b>Блокийн үнэлгээ.</b> Хүдэр: BEV = T·(g·R·(P − c<sub>sell</sub>) − c<sub>proc</sub>) − T·c<sub>mine</sub>; хоосон чулуулаг: −T·c<sub>mine</sub>. Хүдэр гэж ангилах ахиу (баяжуулах) захын агуулга g<sub>c</sub> = c<sub>proc</sub>/(R·(P − c<sub>sell</sub>)); уурхайн алдагдалгүй захын агуулга g<sub>be</sub> = (c<sub>mine</sub> + c<sub>proc</sub>)/(R·(P − c<sub>sell</sub>)). Энд c<sub>sell</sub> = 900 $/т Cu (TC/RC, тээвэр), нүүрсэнд 15 $/т; блок 20 м өргөн, 500 м суналтай.</p>" +
      "<p><b>Хөвөгч конус:</b> эерэг блок бүрийн урвуу конусын (налуу θ) нийлбэр ≥ 0 бол олборлоно — хамтдаа ашигтай давхцсан конусуудыг алгасах, заримдаа илүү олборлох алдаатай. <b>Лерчс–Гроссманн 2D:</b> баганын хуримтлал M<sub>ij</sub> = Σ<sub>k≤i</sub> v<sub>kj</sub>; P<sub>ij</sub> = M<sub>ij</sub> + max(P<sub>i−1,j−1</sub>, P<sub>i,j−1</sub>, P<sub>i+1,j−1</sub>); дээд мөрийн хамгийн их утгаас буцаж мөрдөхөд оновчтой хүрээ гарна (3D: LG граф / псевдо-урсгал). Блокийн өндрийг h = b·tanθ гэж авснаар ±1 баганын дүрэм θ налууг яг өгнө.</p>" +
      "<p><b>Хөрс хуулалтын коэффициент</b> SR = хөрс т/хүдэр т; алдагдалгүй SR<sub>be</sub> = (g·R·(P − c<sub>sell</sub>) − c<sub>proc</sub>)/c<sub>mine</sub> (1 т хүдэрт); агшин зуурын ба нийт SR. <b>Үүрлэсэн хүрээ:</b> үнийн үржүүлэгч RF 0.3–1.5 → түлхэлтүүд (хамгийн бага өргөн 60–100 м). NPV = Σ CF<sub>t</sub>/(1 + i)<sup>t</sup>: шилдэг (бүрхүүл бүрхүүлээр) ба муу (уул уулаар) хуваарь; уурхайн хугацаа = хүдэр/тээрмийн хүчин чадал. Налууг ±1° өөрчлөхөд хөрсний мэдрэмж. Лавлах тоо: Cu 0.5 %, P 9000 $/т, R 87 %, c<sub>mine</sub> 2.5 $/т, c<sub>proc</sub> + G&A 9 $/т хүдэр.</p>" +
      "<p><i>Ойлголт:</i> оновчтой хүрээ нь «захын агуулгаас дээш бүгдийг ухах» биш: хүдрийн дээрх хөрсийг доорх хүдэр л төлнө; хүрээний сүүлийн нэмэгдэл бараг юу ч олохгүй — хорогдуулалт хорогдуулаагүй оновчоос жижиг хүрээг илүүд үзнэ.</p>",
    safety: "Тооцооллын ажил; хүрээний налуугийн өнцгийг геотехникийн үндэслэлгүйгээр эгцлэхгүй — тогтворжилтын шалгалттай уялдуулах.",
    steps: ["Блок загвар, эдийн засгийн параметрийг ачаална", "Блокуудын үнэлгээг тооцоолж захын агуулгыг тодорхойлно", "Хөвөгч конусаар хүрээг олно", "LG аргаар оновчтой хүрээг олж харьцуулна", "Хүдэр, хөрс, SR, нийт үнэлгээг бүртгэнэ", "Үнийн үржүүлэгчээр үүрлэсэн хүрээ, түлхэлт үүсгэж NPV-г тооцоолно"],
    params: [
      { k: "model", n: "Огтлол / загвар", opts: Object.entries(PITM).map(([k, v]) => [k, v.n]), v: "por" },
      { k: "P", n: "Металлын үнэ P (Cu)", u: "$/т", min: 5000, max: 13000, step: 100, v: 9000 },
      { k: "Pc", n: "Нүүрсний үнэ (нүүрсний загварт)", u: "$/т", min: 60, max: 250, step: 5, v: 120 },
      { k: "R", n: "Авалт R", u: "%", min: 60, max: 95, step: 1, v: 87 },
      { k: "cm", n: "Олборлолтын зардал c_mine", u: "$/т", min: 1, max: 6, step: 0.1, v: 2.5 },
      { k: "cp", n: "Боловсруулалт + G&A c_proc", u: "$/т хүдэр", min: 4, max: 25, step: 0.5, v: 9 },
      { k: "th", n: "Хүрээний налуугийн өнцөг θ", u: "°", min: 30, max: 60, step: 1, v: 45 },
      { k: "meth", n: "Арга", opts: [["lg", "Лерчс–Гроссманн 2D"], ["fc", "Хөвөгч конус"]], v: "lg" },
      { k: "RF", n: "Үнийн үржүүлэгч RF", min: 0.3, max: 1.5, step: 0.1, v: 1 },
      { k: "cap", n: "Тээрмийн хүчин чадал", u: "сая т/жил", min: 5, max: 40, step: 1, v: 20 },
      { k: "i", n: "Хорогдуулалтын хувь i", u: "%", min: 5, max: 15, step: 0.5, v: 8 },
      { k: "man", n: "Гар горим (блок дээр дарж хүрээ зурах)", bool: true, v: false },
    ],
    actions: [{ k: "val", n: "Блокуудыг үнэлэх", pri: true, icon: "play" }, { k: "fc", n: "Хөвөгч конус", icon: "play" }, { k: "lg", n: "Лерчс–Гроссманн (LG)", icon: "play" }, { k: "nest", n: "Үүрлэсэн хүрээ", icon: "play" }, { k: "sched", n: "Хуваарь (NPV)", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "Үнийн үржүүлэгч (RF)", y: "сая т · сая $", type: "line", series: [{ n: "Хүдэр, сая т", c: "#b45309" }] },
    cols: ["Арга/RF", "Хүдэр, сая т", "Хөрс, сая т", "SR", "Агуулга", "Хорогдуулаагүй үнэлгээ, сая $", "NPV, сая $ (шилдэг / муу)", "Ашиглалтын хугацаа, жил"],
    view: { pos: [-1.8, 4.6, 13.6], target: [-2.2, 2.0, 0] },
    reset() { valued = false; man = new Uint8Array(N); shells = []; kill(fills); fills = null; rows = []; slope = null; build(); full(); },
    onParam(k) {
      if (k === "man") { if (X.p.man) { valued = true; setShow(man, depthOf(man)); X.note("Гар горим: блок дээр дарахад түүний дээрх конус хамт олборлогдоно; дахин дарвал доорх блокууд хасагдана"); } else { const c0 = cur(); setShow(c0 ? c0.mask : null, c0 ? depthOf(c0.mask) : null); } drawBoard(); return; }
      if (k === "meth") { const c0 = cur(); if (c0) setShow(c0.mask, depthOf(c0.mask)); else setShow(null); drawBoard(); return; }
      if (k === "cap" || k === "i") { if (shells.length) shellCalc(); plotChart(); drawBoard(); return; }
      if (k === "th") build();
      if (k === "model" || k === "th") { man = new Uint8Array(N); shells = []; kill(fills); fills = null; }
      else if (shells.length && k !== "RF") { shells = []; kill(fills); fills = null; }
      full(); if (k === "RF") X.step(5);
    },
    onAction(k) {
      if (anim) { X.note("Тооцоо явагдаж байна…", true); return; }
      if (k === "val") { valued = true; paint(); X.step(0); X.step(1); const E = B.E, u = PITM[X.p.model].u; let n = 0, no = 0; for (let q = 0; q < N; q++) { if (B.v[q] > 0) n++; if (B.ore[q]) no++; }
        X.note(`Ахиу захын агуулга g_c = ${nf(E.gc, 3)} ${u}, алдагдалгүй g_be = ${nf(E.gbe, 3)} ${u}; ${no} хүдрийн блок, ${n} нь эерэг BEV`); drawBoard(); return; }
      if (!valued) { valued = true; paint(); }
      if (k === "fc") { X.setParam("meth", "fc"); fc = floatCone(B.v); setShow(null); anim = { type: "fc", i: 0, t: 0, prev: null, sp: Math.max(25, fc.steps.length / 8) }; }
      else if (k === "lg") { X.setParam("meth", "lg"); setShow(null); anim = { type: "lg", j: 0, t: 0, prev: -1 }; }
      else if (k === "nest") { shellCalc(); plotChart(); X.step(5); const k1 = shells.findIndex((s) => s.rf === 1), s1 = shells[k1], s0 = shells[k1 - 1];
        X.note(`${shells.length} бүрхүүл: RF 1.0 — хүдэр ${nf(s1.S.ore, 0)} сая т, NPV ${nf(s1.best, 0)}/${nf(s1.worst, 0)} сая $; сүүлийн нэмэгдэл ΔV = ${nfs(s1.S.val - s0.S.val, 0)} сая $`); }
      else if (k === "sched") { const c0 = cur(); if (!c0) { X.note("Эхлээд хүрээ ол (LG / конус / гар)", true); return; } const sc = sched(c0.mask); X.step(5);
        X.note(`${c0.nm}: NPV (уул уулаар) ${nf(sc.worst, 0)} сая $` + (sc.best != null ? `, бүрхүүлээр ${nf(sc.best, 0)} сая $` : " — шилдэг хуваарьт эхлээд үүрлэсэн хүрээ") + `; хугацаа ${nf(sc.life, 1)} жил`); }
      else if (k === "rec") { const c0 = cur(); if (!c0) { X.note("Бүртгэх хүрээ алга", true); return; } addRow(`${c0.nm} RF ${X.p.RF}`, c0.mask); X.step(4);
        const sm = pitSum(c0.mask, B1), sc = sched(c0.mask), lv = lg ? lg.val : lgPit(B.v).val, srbe = sm.ore > 0 ? (sm.g / 100 * B1.E.net - +X.p.cp) / +X.p.cm : 0;
        X.result(`${c0.nm} (RF ${X.p.RF}, θ = ${X.p.th}°): хүдэр <b>${nf(sm.ore, 1)} сая т</b> (${nf(sm.g, 3)} ${PITM[X.p.model].u}), хөрс ${nf(sm.w, 1)} сая т, SR = <b>${nf(sm.sr, 2)}</b> (алдагдалгүй SR<sub>be</sub> ≈ ${nf(srbe, 1)}). ` +
          `Хорогдуулаагүй ${nfs(sm.val, 0)} сая $ (LG оновч ${nfs(lv, 0)} → ${lv > 0 ? nf(sm.val / lv * 100, 0) : "—"} %); NPV ${sc.best != null ? nf(sc.best, 0) + " (шилдэг) / " : ""}${nf(sc.worst, 0)} (муу) сая $, ${nf(sc.life, 1)} жил.` + (slope != null ? ` Налуу ±1° → хөрс ∓${nf(Math.abs(slope), 1)} сая т.` : "")); }
    },
    tick(dt) {
      if (anim?.type === "fc") {
        anim.t += dt * anim.sp; const st = fc.steps;
        while (anim.t >= 1 && anim.i < st.length) { anim.t -= 1; const s = st[anim.i++];
          if (anim.prev) anim.prev.cone.forEach((q) => (S.m[q].material = anim.done[q] ? mGhost : matFor(q)));
          anim.done = anim.done || new Uint8Array(N); s.cone.forEach((q) => (S.m[q].material = s.ok ? mHi : mFront)); S.m[s.k].material = mCand; if (s.ok) s.cone.forEach((q) => (anim.done[q] = 1)); anim.prev = s; }
        if (anim.i >= st.length && anim.t >= 1) { const sm = pitSum(fc.m, B); anim = null; setShow(fc.m, depthOf(fc.m)); X.step(2); X.note(`Хөвөгч конус: ${st.length} конус шалгав, хүрээ ${nfs(sm.val, 0)} сая $ (${nf(sm.ore, 1)} сая т хүдэр)` + (lg ? ` — LG ${nfs(lg.val, 0)}` : ""), lg && lg.val - sm.val > 1); drawBoard(); }
      } else if (anim?.type === "lg") {
        anim.t += dt * 10; const j = Math.min(PNX, Math.floor(anim.t));
        if (j !== anim.prev && j < PNX) { if (anim.prev >= 0) for (let i = 0; i < PNY; i++) S.m[i * PNX + anim.prev].material = matFor(i * PNX + anim.prev); for (let i = 0; i < PNY; i++) S.m[i * PNX + j].material = mFront; anim.prev = j; }
        if (anim.t >= PNX) { if (!anim.tr) { for (let i = 0; i < PNY; i++) S.m[i * PNX + PNX - 1].material = matFor(i * PNX + PNX - 1); anim.tr = lgPit(B.v); }
          const n = clamp(Math.floor((anim.t - PNX) * 25), 0, PNX); outline(anim.tr.depth, n); if (anim.t - PNX > PNX / 25 + 0.3) { anim = null; finishLG(); } }
      }
      // самосвалууд хүрээний контурын дагуу
      if (path.length > 2) trucks.forEach((t, q) => { t.u += t.d * dt * 0.08 * (1 + q * 0.3); if (t.u > 1) { t.u = 1; t.d = -1; } if (t.u < 0) { t.u = 0; t.d = 1; }
        const f = t.u * (path.length - 1), a = Math.floor(Math.min(f, path.length - 2)), w = f - a, A = path[a], B2 = path[a + 1]; t.t.g.position.set(lerp(A[0], B2[0], w), lerp(A[1], B2[1], w) + 0.01, 0.36 + q * 0.06); t.t.g.rotation.y = t.d > 0 ? 0 : Math.PI; t.t.load.visible = t.d < 0; });
    },
    read() {
      if (!B) return [];
      const E = B1.E, u = PITM[X.p.model].u, c0 = cur(), sm = c0 ? pitSum(c0.mask, B1) : null, fv = fc ? pitSum(fc.m, B).val : null, lv = lg ? lg.val : null;
      let no = 0, nw = 0; if (c0) for (let k = 0; k < N; k++) if (c0.mask[k]) { if (B1.ore[k]) no++; else nw++; }
      const sc = c0 ? sched(c0.mask) : null, srbe = sm && sm.ore > 0 ? (sm.g / 100 * E.net - +X.p.cp) / +X.p.cm : null, k1 = shells.findIndex((s) => s.rf === 1);
      const out = [["Захын агуулга: ахиу / алдагдалгүй", `${nf(E.gc, 3)} / ${nf(E.gbe, 3)}`, u], ["Хүрээнд: хүдэр / хөрсний блок", c0 ? `${no} / ${nw}` : "—"], ["Үнэлгээ: конус / LG", `${fv == null ? "—" : nfs(fv, 0)} / ${lv == null ? "—" : nfs(lv, 0)}`, "сая $"], ["Зөрүү (LG − конус)", fv != null && lv != null ? nfs(lv - fv, 0) : "—", "сая $"],
        ["SR нийт / алдагдалгүй", sm ? `${nf(sm.sr, 2)} / ${nf(srbe, 1)}` : "—", "т/т"], ["Металл (нүүрс)", sm ? nf(sm.met * (X.p.model === "coal" ? 1 : 1000), X.p.model === "coal" ? 1 : 0) : "—", X.p.model === "coal" ? "сая т" : "мян.т"], ["Ашиглалтын хугацаа", sc ? nf(sc.life, 1) : "—", "жил"],
        ["NPV шилдэг / муу", sc ? `${sc.best == null ? "—" : nf(sc.best, 0)} / ${nf(sc.worst, 0)}` : "—", "сая $"], ["Сүүлийн бүрхүүлийн нэмэгдэл ΔV", k1 > 0 ? nfs(shells[k1].S.val - shells[k1 - 1].S.val, 0) : "—", "сая $"], ["Налуугийн мэдрэмж", slope == null ? "—" : nf(slope, 1), "сая т/°"]];
      if (X.p.man && lv == null) out.push(["Гар хүрээ / оновч", sm ? `${nfs(sm.val, 0)} / ${nfs(lgPit(B1.v).val, 0)}` : "—", "сая $"]);
      else if (X.p.man && sm) out.push(["Гар хүрээний оноо", lv > 0 ? nf(sm.val / lv * 100, 0) : "—", "% (LG-ээс)"]);
      return out;
    },
    busy: () => !!anim,
    snap: () => ({ valued, man: Array.from(man).join(""), shells: shells.length > 0, fc: !!fc, lg: !!lg, rows }),
    load(s) {
      if (!s) return; valued = !!s.valued; if (typeof s.man === "string" && s.man.length === N) man = Uint8Array.from(s.man, (ch) => +ch ? 1 : 0); rows = Array.isArray(s.rows) ? s.rows : [];
      valueAll(); anim = null; fc = s.fc ? floatCone(B.v) : null; lg = s.lg ? lgPit(B.v) : null; if (lg) slopeSens(); if (s.shells) shellCalc(); else { shells = []; kill(fills); fills = null; }
      const c0 = cur(); setShow(c0 ? c0.mask : null, c0 ? depthOf(c0.mask) : null); plotChart(); drawBoard();
    },
    dispose() { kill(G); kill(fills); kill(outl); trucks.forEach((t) => kill(t.t.g)); MATS.forEach((m) => m.dispose()); BOX.dispose(); },
  };
  return I;
};

/* ======================= mplan.econ — мөнгөн урсгалын загвар, NPV/IRR, мэдрэмж, Монте-Карло ======================= */
// Төслүүд (жишээ тоо): k — агуулгын нэгжээс бүтээгдэхүүний нэгж (т ↔ %, унц ↔ г/т), ded — TC/RC + тээвэр (орлогын хувь)
const PROJ = {
  cu: { n: "Зэсийн ил уурхай (300 сая т, 0.45 % Cu)", res: 300, g: 0.45, gu: "% Cu", k: 0.01, P: 9000, pu: "$/т Cu", pay: 0.965, ded: 0.09, R: 88, cm: 1.8, sr: 1.5, cp: 6, ga: 1.0, capex: 1000, mu: "т Cu", c1u: "$/фунт", c1k: 2204.62 },
  coal: { n: "Коксжих нүүрс (200 сая т, баяжуулалтын гарц 75 %)", res: 200, g: 75, gu: "% гарц", k: 0.01, P: 160, pu: "$/т", pay: 1, ded: 0.12, R: 95, cm: 2.8, sr: 8, cp: 6, ga: 2, capex: 900, mu: "т нүүрс", c1u: "$/т", c1k: 1 },
  au: { n: "Алтны уурхай (10 сая т, 2 г/т)", res: 10, g: 2, gu: "г/т Au", k: 1 / 31.1035, P: 2000, pu: "$/унц", pay: 0.995, ded: 0.01, R: 92, cm: 2.5, sr: 5, cp: 18, ga: 5, capex: 220, mu: "унц Au", c1u: "$/унц", c1k: 1 },
  caf: { n: "Жоншны уурхай (5 сая т, 35 % CaF₂)", res: 5, g: 35, gu: "% CaF₂", k: 0.01 / 0.97, P: 450, pu: "$/т баяжмал", pay: 1, ded: 0.05, R: 80, cm: 3, sr: 4, cp: 20, ga: 6, capex: 60, mu: "т баяжмал", c1u: "$/т", c1k: 1 },
};
const TUGRIK = 3400; // ₮/$ (жишээ)
// нэмэлт төлбөр (surtax): үнийн суурь үнэд харьцах харьцаагаар — ЖИШЭЭ хүснэгт (одоогийн хуулийг шалгана уу); боловсруулсан бүтээгдэхүүнд 50 %
const surtax = (pr) => clamp(Math.floor((pr - 0.8) / 0.1) + 1, 0, 10) * 0.5;
function ecoRun(o, pf) { // o — параметрүүд; pf(t) — үйлдвэрлэлийн t жилийн үнийн үржүүлэгч (Монте-Карло)
  const pj = o.pj, cap = o.cap, ore0 = pj.res * 1e6, Y = [];
  let left = ore0, t = 0, loss = 0, wc = 0, cum = 0, cumD = 0, k = 0;
  const capex = o.capex, dep = capex / 10;
  Y.push({ t: 0, ore: 0, rev: 0, opex: 0, roy: 0, tax: 0, cx: 0.4 * capex }, { t: 1, ore: 0, rev: 0, opex: 0, roy: 0, tax: 0, cx: 0.6 * capex });
  for (t = 2; left > 1 && t < 42; t++, k++) {
    const f = k < o.ramp ? (k + 1) / (o.ramp + 1) : 1, ore = Math.min(left, cap * 1e6 * f); left -= ore;
    const pr = o.pr * (pf ? pf(k) : 1), P = pj.P * pr, units = ore * o.g * pj.k * o.R, gross = units * P * pj.pay, ded = gross * pj.ded, rev = (gross - ded) / 1e6;
    const opex = (ore * (1 + o.sr) * o.cm + ore * o.cp + ore * pj.ga) / 1e6, roy = rev * (o.roy + (o.sur ? surtax(pr) : 0)) / 100, d = k < 10 ? dep : 0;
    let ti = rev - opex - roy - d; if (ti > 0 && loss > 0) { const u = Math.min(ti, loss); ti -= u; loss -= u; } else if (ti < 0) { loss -= ti; ti = 0; }
    const lim = 6e9 / TUGRIK / 1e6, tax = ti <= 0 ? 0 : 0.1 * Math.min(ti, lim) + o.tax / 100 * Math.max(0, ti - lim);
    const wcN = 0.15 * rev, dwc = wcN - wc; wc = wcN;
    Y.push({ t, ore, rev, opex, roy, tax, cx: o.sus / 100 * capex, dwc, units, ded: ded / 1e6, f });
  }
  Y.push({ t, ore: 0, rev: 0, opex: 0, roy: 0, tax: 0, cx: 0.03 * capex, dwc: -wc, clos: true });
  const disc = 1 + o.i;
  Y.forEach((y) => { y.cf = y.rev - y.opex - y.roy - y.tax - y.cx - (y.dwc || 0); y.dcf = y.cf / disc ** y.t; cum += y.cf; cumD += y.dcf; y.cum = cum; y.cumD = cumD; });
  return Y;
}
const npvOf = (Y, i) => Y.reduce((a, y) => a + y.cf / (1 + i) ** y.t, 0);
function ecoKPI(o, Y) {
  const npv = npvOf(Y, o.i), pvCap = Y.slice(0, 2).reduce((a, y) => a + y.cx / (1 + o.i) ** y.t, 0);
  let irr = null; if (npvOf(Y, -0.5) * npvOf(Y, 3) < 0) { let a = -0.5, b = 3; for (let q = 0; q < 60; q++) { const c = (a + b) / 2; if (npvOf(Y, a) * npvOf(Y, c) <= 0) b = c; else a = c; } irr = (a + b) / 2; }
  const pb = (key) => { for (let q = 1; q < Y.length; q++) if (Y[q][key] >= 0 && Y[q - 1][key] < 0) { const a = Y[q - 1][key], b = Y[q][key]; return Y[q - 1].t + (-a) / (b - a) - 1; } return null; };
  const P = Y.filter((y) => y.ore > 0), ore = P.reduce((a, y) => a + y.ore, 0), opex = P.reduce((a, y) => a + y.opex, 0), units = P.reduce((a, y) => a + y.units, 0), ded = P.reduce((a, y) => a + y.ded, 0);
  const roy = Y.reduce((a, y) => a + y.roy, 0), tax = Y.reduce((a, y) => a + y.tax, 0), sus = P.reduce((a, y) => a + y.cx, 0), pre = Y.reduce((a, y) => a + y.rev - y.opex - y.cx, 0);
  const pu = units * o.pj.pay * (o.pj.c1k || 1), c1 = pu > 0 ? (opex + ded) * 1e6 / pu : null, aisc = pu > 0 ? (opex + ded + roy + sus) * 1e6 / pu : null;
  return { npv, irr, pbS: pb("cum"), pbD: pb("cumD"), pi: pvCap > 0 ? npv / pvCap : null, life: P.length ? P[P.length - 1].t - 1 : 0, perT: ore > 0 ? opex * 1e6 / ore : null, c1, aisc, gov: pre > 0 ? (roy + tax) / pre * 100 : null, roy, tax, ore };
}
PL.econ = (X) => {
  const MATS = [], km = (m) => { m.userData.keep = true; MATS.push(m); return m; };
  const pj = () => PROJ[X.p.proj] || PROJ.cu;
  const taylor = () => { const life = 0.2 * (pj().res * 1e6) ** 0.25; return pj().res / life; }; // сая т/жил
  const opt = (over = {}) => { const p = pj(), capT = taylor(), capP = (over.capP ?? +X.p.capP) / 100, cap = capT * capP;
    return Object.assign({ pj: p, cap, capT, g: p.g * (+X.p.gP) / 100, R: +X.p.R / 100, pr: +X.p.pP / 100, cm: +X.p.cm, sr: +X.p.sr, cp: +X.p.cp, capex: p.capex * (+X.p.cxP / 100) * capP ** 0.65, sus: +X.p.sus, i: +X.p.i / 100, roy: +X.p.roy, sur: !!X.p.sur, tax: +X.p.tax, ramp: +X.p.ramp }, over); };
  let Y = null, K = null, tor = null, mc = null, mcRun = null, sweep = null, r = rng(2024), tick = { t: 0, path: [], ph: 0 }, dice = 0;
  /* ---- 3D: төлөвлөгчийн ширээ ---- */
  X.add(plinth(X, 10.4, 5.0, { title: "Төлөвлөгчийн ширээ — уурхай, үйлдвэрийн бяцхан загвар, мөнгөн урсгалын багана", c: "#3b2f27", tx: -2.0 }), -2.6, 0, 0);
  const mGold = km(own(X, "#e7b416", { m: 0.85, r: 0.3 })), mRed = km(own(X, "#dc2626", { m: 0.3, r: 0.45 })), mPit = km(own(X, "#a8957c", { r: 0.95, side: true })), mPl = km(own(X, "#cbd5e1", { r: 0.5, m: 0.3 }));
  const coinT = (() => { const [cv, c] = canvas(64, 256); for (let y = 0; y < 256; y += 8) { c.fillStyle = (y / 8) % 2 ? "#f5d061" : "#c99712"; c.fillRect(0, y, 64, 8); } return ctex(cv); })(); mGold.map = coinT;
  const NC = 44, COIN = keep(new T.CylinderGeometry(0.075, 0.075, 1, 18)); COIN.translate(0, 0.5, 0); COIN.userData.keep = true;
  const coins = Array.from({ length: NC }, (_, q) => { const m = new T.Mesh(COIN, mGold); m.position.set(-6.9 + q * 0.155, 0.23, 1.3); m.scale.y = 0.001; m.castShadow = true; X.g.add(m); X.tag(m, `Жил ${q}: мөнгөн урсгал`); return m; });
  const zl = X.box(NC * 0.155, 0.006, 0.02, "#64748b"); zl.position.set(-6.9 + NC * 0.155 / 2 - 0.08, 0.23, 1.62); X.g.add(zl);
  const back = X.box(NC * 0.155 + 0.2, 0.95, 0.03, own(X, "#f1f5f9", { r: 0.9 })); back.position.set(-6.9 + NC * 0.155 / 2 - 0.08, 0.24, 0.95); X.g.add(back); X.tag(back, "Хуримтлагдсан хорогдуулсан CF-ийн самбар (ногоон шугам)");
  const z0 = X.box(NC * 0.155 + 0.2, 0.012, 0.01, "#64748b"); z0.position.set(back.position.x, 0.715, 0.972); X.g.add(z0);
  const cumG = new T.BufferGeometry(); cumG.setAttribute("position", new T.BufferAttribute(new Float32Array(NC * 3), 3)); const cumL = new T.Line(cumG, km(lmat(X, "#16a34a"))); X.g.add(cumL);
  const cumDots = new T.InstancedMesh(new T.SphereGeometry(0.03, 8, 6), km(own(X, "#16a34a", { e: "#16a34a", ei: 0.4 })), NC); cumDots.frustumCulled = false; X.g.add(cumDots); X.tag(cumDots, "Хуримтлагдсан хорогдуулсан мөнгөн урсгал — 0-ийг огтлох цэг = эргэн төлөгдөх хугацаа");
  // уурхай + үйлдвэр (хүчин чадлаар масштаблана)
  const mine = new T.Group(); X.add(mine, -4.6, 0.23, -1.2);
  const prof = []; for (let s = 0; s <= 6; s++) prof.push([0.25 + s * 0.17, -0.06 * (6 - s)], [0.25 + s * 0.17 + 0.06, -0.06 * (6 - s) + 0.0]); const pit = X.lathe(prof.map(([a, b]) => [a, b + 0.36]), mPit, { seg: 40 }); mine.add(pit);
  const rim = X.cyl(1.45, 1.5, 0.36, mPit, { seg: 40, open: true }); mine.add(rim); X.tag(pit, "Ил уурхайн бяцхан загвар — хүчин чадалтай уялдан томорно");
  const plant = new T.Group(); X.add(plant, -1.8, 0.23, -1.4);
  plant.add(at(X.box(1.2, 0.5, 0.7, mPl), 0, 0, 0)); plant.add(at(X.box(0.5, 0.75, 0.5, "#94a3b8"), -0.7, 0, 0.1)); const mill = X.cyl(0.22, 0.22, 0.5, "#64748b", { m: 0.6, seg: 20 }); mill.rotation.z = Math.PI / 2; mill.position.set(0.95, 0.25, 0.1); plant.add(mill);
  const stack = X.cyl(0.05, 0.06, 0.9, "#9ca3af"); stack.position.set(0.4, 0.5, -0.2); plant.add(stack); X.tag(plant, "Баяжуулах үйлдвэр (тээрэм, флотаци) — хүчин чадлаар");
  const conv = X.box(1.5, 0.04, 0.08, "#374151"); conv.position.set(-3.3, 0.45, -1.3); conv.rotation.z = 0.15; X.g.add(conv);
  // шоо (Монте-Карло)
  const dTex = (() => { const [cv, c] = canvas(128, 128); c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#b91c1c"; [[32, 32], [96, 96], [64, 64], [32, 96], [96, 32]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fill(); }); return ctex(cv); })();
  const mDice = km(own(X, "#ffffff", { r: 0.4, map: dTex }));
  const dz = [0, 1].map((q) => { const d = X.rbox(0.28, 0.28, 0.28, 0.04, mDice); d.geometry.translate(0, -0.14, 0); const g = new T.Group(); g.add(d); g.position.set(0.9 + q * 0.4, 0.37, 0.4); X.g.add(g); X.tag(g, "Монте-Карло: үнийн санамсаргүй зам (GBM)"); return g; });
  const bd = board(X, 4.6, 3.3, { px: 1250, y: 1.0 }); X.add(bd.g, 4.6, 0, -1.0, -0.45); X.tag(bd.g, "Самбар: мөнгөн урсгалын хүснэгт, үзүүлэлтүүд, үнийн тикер");
  shadow(mine); shadow(plant);

  function calc() { const o = opt(); Y = ecoRun(o); K = ecoKPI(o, Y); return o; }
  function breakEven() { const f = (pr) => npvOf(ecoRun(opt({ pr })), +X.p.i / 100); let a = 0.05, b = 4; if (f(a) > 0 || f(b) < 0) return null; for (let q = 0; q < 40; q++) { const c = (a + b) / 2; if (f(c) > 0) b = c; else a = c; } return (a + b) / 2 * pj().P; }
  function cutoff() { const p = pj(), o = opt(); return (o.cm + o.cp + p.ga) / (o.R * p.k * p.P * o.pr * p.pay * (1 - p.ded)); }
  function runTor() {
    const b = opt(), base = npvOf(ecoRun(b), b.i), V = [["Үнэ", "pr"], ["Агуулга", "g"], ["Авалт", "R"], ["OPEX", "opex"], ["CAPEX", "capex"], ["Хорогдуулалт", "i"]];
    tor = V.map(([n, key]) => { const v = [0.8, 1.2].map((f) => { const o = Object.assign({}, b); if (key === "opex") { o.cm = b.cm * f; o.cp = b.cp * f; } else if (key === "R") o.R = Math.min(0.99, b.R * f); else o[key] = b[key] * f; return npvOf(ecoRun(o), o.i); }); return { n, lo: v[0], hi: v[1], sw: Math.abs(v[1] - v[0]) }; }).sort((a, c) => c.sw - a.sw);
    tor.base = base;
  }
  function mcStart() { const o = opt(), n = +X.p.nsim; mcRun = { o, n, i: 0, res: [], rr: rng(777), paths: [] }; dice = 1.5; }
  function mcStep(cnt) {
    const R0 = mcRun, sg = +X.p.sig / 100; for (let q = 0; q < cnt && R0.i < R0.n; q++, R0.i++) { let w = 0; const ps = []; for (let t = 0; t < 42; t++) { w += gss(R0.rr); ps.push(Math.exp(sg * w - sg * sg * (t + 1) / 2)); } R0.res.push(npvOf(ecoRun(R0.o, (k) => ps[k]), R0.o.i)); if (R0.paths.length < 6) R0.paths.push(ps.slice(0, 25)); }
    if (R0.i >= R0.n) { const s = R0.res.slice().sort((a, b) => a - b), q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))]; mc = { p10: q(0.1), p50: q(0.5), p90: q(0.9), mean: s.reduce((a, b) => a + b, 0) / s.length, pneg: s.filter((v) => v < 0).length / s.length * 100, s, n: s.length, paths: R0.paths }; mcRun = null; return true; }
    return false;
  }
  function hist(s) { const lo = s[0], hi = s[s.length - 1], nb = 30, w = (hi - lo) / nb || 1, h = new Array(nb).fill(0); s.forEach((v) => h[Math.min(nb - 1, Math.floor((v - lo) / w))]++); const pts = [[lo, 0]]; h.forEach((c, q) => { pts.push([lo + q * w, c], [lo + (q + 1) * w, c]); }); pts.push([hi, 0]); return pts.map(([x, y]) => [+x.toFixed(1), y]); }
  /* ---- харагдац ---- */
  function upd3D() {
    const o = opt(), sc = 0.6 + 0.4 * Math.sqrt(o.cap / o.capT); mine.scale.set(sc, sc, sc); plant.scale.setScalar(sc);
    const mx = Math.max(1, ...Y.map((y) => Math.abs(y.cf))), mxC = Math.max(1, ...Y.map((y) => Math.abs(y.cumD))), pa = cumG.attributes.position.array;
    coins.forEach((m, q) => { const y = Y[q]; if (!y) { m.visible = false; return; } m.visible = true; m.scale.y = Math.max(0.002, Math.abs(y.cf) / mx * 1.0); m.material = y.cf >= 0 ? mGold : mRed; m.position.z = 1.3; m.userData.tag = `Жил ${y.t}: CF = ${nfs(y.cf, 1)} сая $ (хорогдуулсан ${nfs(y.dcf, 1)})`; });
    for (let q = 0; q < NC; q++) { const y = Y[Math.min(q, Y.length - 1)], x = -6.9 + q * 0.155, h = 0.72 + y.cumD / mxC * 0.42; pa[q * 3] = x; pa[q * 3 + 1] = h; pa[q * 3 + 2] = 0.975; _m4.makeScale(q < Y.length ? 1 : 0, q < Y.length ? 1 : 0, q < Y.length ? 1 : 0); _m4.setPosition(x, h, 0.975); cumDots.setMatrixAt(q, _m4); }
    cumG.attributes.position.needsUpdate = true; cumG.computeBoundingSphere(); cumDots.instanceMatrix.needsUpdate = true; zl.position.y = 0.23;
  }
  function drawBoard() {
    const p = pj(), o = opt();
    bd.scr.set((c, W, H) => {
      txt(c, "Мөнгөн урсгал, сая $ (" + p.n.split(" (")[0] + ")", 20, 28, { f: F(28, 800) });
      const hd = ["Жил", "Хүдэр Мт", "Орлого", "OPEX", "АМНАТ", "Татвар", "CAPEX", "CF", "Хур.DCF"], xs = [20, 90, 220, 330, 430, 530, 630, 740, 840];
      hd.forEach((h, q) => txt(c, h, xs[q], 66, { f: F(20, 800), c: "#334155" })); c.fillStyle = "#cbd5e1"; c.fillRect(16, 80, 950, 2);
      Y.slice(0, 18).forEach((y, q) => [y.t, nf(y.ore / 1e6, 1), nf(y.rev, 0), nf(y.opex, 0), nf(y.roy, 0), nf(y.tax, 0), nf(y.cx, 0), nfs(y.cf, 0), nfs(y.cumD, 0)].forEach((v, k) => txt(c, String(v), xs[k], 100 + q * 27, { f: F(19, 600), c: k === 7 ? (y.cf < 0 ? "#b91c1c" : "#15803d") : "#0f172a" })));
      if (Y.length > 18) txt(c, `… нийт ${Y.length} жил`, 20, 100 + 18 * 27, { f: F(19, 600), c: "#64748b" });
      const x0 = 990; let yy = 70; const L = (a, b, cc) => { txt(c, a, x0, yy, { f: F(20, 700), c: "#475569" }); txt(c, b, x0, yy + 26, { f: F(26, 800), c: cc || "#0f172a" }); yy += 66; };
      L("NPV @ " + X.p.i + " %", nfs(K.npv, 0) + " сая $", K.npv < 0 ? "#b91c1c" : "#15803d"); L("IRR", K.irr == null ? "—" : nf(K.irr * 100, 1) + " %"); L("Эргэн төлөгдөх", K.pbS == null ? "—" : nf(K.pbS, 1) + " жил"); L("C1", K.c1 == null ? "—" : nf(K.c1, 2) + " " + p.c1u);
      // үнийн тикер
      const ty = H - 210; c.fillStyle = "#0f172a"; c.fillRect(x0 - 10, ty, W - x0, 200); txt(c, `Үнэ ${nf(p.P * o.pr * (tick.path[tick.path.length - 1] || 1), 0)} ${p.pu}`, x0, ty + 26, { f: F(24, 800), c: "#facc15" });
      const pth = tick.path; if (pth.length > 1) { const mn = Math.min(...pth), mxp = Math.max(...pth); c.strokeStyle = "#22c55e"; c.lineWidth = 3; c.beginPath(); pth.forEach((v, q) => { const x = x0 + q / (pth.length - 1) * (W - x0 - 20), y = ty + 185 - (v - mn) / Math.max(1e-6, mxp - mn) * 130; q ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
    });
  }
  function plotChart() {
    const cv = X.p.cv; X.bars(null);
    if (cv === "cf") { X.chartCfg({ x: "Жил", y: "Мөнгөн урсгал CF, сая $", type: "line", series: [], lines: [] }); X.bars(Y.map((y) => [String(y.t), +y.cf.toFixed(1), y.cf < 0 ? "#dc2626" : "#16a34a"])); }
    else if (cv === "cum") { X.chartCfg({ x: "Жил", y: "сая $", type: "line", xr: null, yr: null, lines: [{ y: 0, n: "", c: "#64748b" }].concat(K.pbD != null ? [{ x: K.pbD + 1, n: "хорогд. эргэн төлөгдөх", c: "#7c3aed" }] : []), series: [{ n: "Жилийн CF", c: "#94a3b8" }, { n: "Хуримтлагдсан хорогдуулсан CF", c: "#16a34a" }, { n: "Хуримтлагдсан CF", c: "#2563eb" }] });
      X.plotSet(0, Y.map((y) => [y.t, +y.cf.toFixed(1)])); X.plotSet(1, Y.map((y) => [y.t, +y.cumD.toFixed(1)])); X.plotSet(2, Y.map((y) => [y.t, +y.cum.toFixed(1)])); }
    else if (cv === "tor") { if (!tor) runTor(); X.chartCfg({ x: "NPV, сая $ (±20 %)", y: "Хувьсагч (мэдрэмжээр эрэмбэлсэн)", type: "both", xr: null, yr: [0, tor.length + 1], lines: [{ x: tor.base, n: "суурь", c: "#334155" }], series: tor.map((v, q) => ({ n: v.n, c: ["#dc2626", "#f59e0b", "#2563eb", "#16a34a", "#7c3aed", "#64748b"][q] })) });
      tor.forEach((v, q) => X.plotSet(q, [[+v.lo.toFixed(0), tor.length - q], [+v.hi.toFixed(0), tor.length - q]])); }
    else if (cv === "mc") { X.chartCfg({ x: "NPV, сая $", y: "Давтамж (симуляцийн тоо)", type: "line", xr: null, yr: null, lines: mc ? [{ x: mc.p10, n: "P10", c: "#dc2626" }, { x: mc.p50, n: "P50", c: "#334155" }, { x: mc.p90, n: "P90", c: "#16a34a" }, { x: 0, n: "0", c: "#7c3aed" }] : [], series: [{ n: "NPV-ийн тархалт (Монте-Карло)", c: "#2563eb" }] });
      if (mc) X.plotSet(0, hist(mc.s)); }
    else { X.chartCfg({ x: "Хорогдуулалтын хувь i, %", y: "NPV, сая $", type: "line", xr: [0, 30], yr: null, lines: [{ y: 0, n: "", c: "#64748b" }].concat(K.irr != null && K.irr < 0.3 ? [{ x: K.irr * 100, n: "IRR", c: "#dc2626" }] : []), series: [{ n: "NPV(i)", c: "#2563eb" }] });
      X.plotSet(0, Array.from({ length: 31 }, (_, q) => [q, +npvOf(Y, q / 100).toFixed(0)])); }
  }
  const upd = () => { calc(); upd3D(); drawBoard(); plotChart(); };
  function fillTable() {
    X.clearRows(); Y.forEach((y) => X.row([y.t, y.ore > 0 ? +(y.ore / 1e6).toFixed(2) : 0, +y.rev.toFixed(1), +y.opex.toFixed(1), +y.roy.toFixed(1), +y.tax.toFixed(1), +y.cx.toFixed(1), +y.cf.toFixed(1), +y.dcf.toFixed(1), +y.cumD.toFixed(1)]));
  }
  const gT = gate(5);

  const I = {
    title: "Уурхайн бүтээмж, эдийн засаг: мөнгөн урсгалын загвар, NPV, IRR, захын агуулга, мэдрэмж ба эрсдэлийн (Монте-Карло) шинжилгээ",
    goal: "Нөөц, жилийн хүчин чадал, агуулга, авалт, үнэ, үйл ажиллагааны ба хөрөнгийн зардал, <b>АМНАТ, татвар</b>-аар жил бүрийн мөнгөн урсгалыг байгуулж <b>NPV, IRR, эргэн төлөгдөх хугацаа</b>, нэгж өртөг (C1)-ийг тооцоолох; алдагдалгүй <b>захын агуулга</b>, хүчин чадлын сонголт (Тейлорын дүрэм)-ыг үнэлэх; үнэ, агуулга, зардлын <b>мэдрэмжийн (торнадо)</b> ба үнийн санамсаргүй замаар <b>Монте-Карло</b> эрсдэлийн шинжилгээ хийх.",
    kit: ["Санхүүгийн загварын хүснэгт (spreadsheet)", "ТЭЗҮ-ийн өгөгдөл (нөөц, хуваарь, зардал)", "Металлын үнийн түүхэн цуваа", "Монгол Улсын татварын хууль тогтоомжийн лавлах (АМНАТ, ААНОАТ)", "Тооцоолуур"],
    theory: "<p><b>Орлого</b><sub>t</sub> = T<sub>хүдэр</sub>·g·R·P·төлөгдөх хувь − TC/RC − тээвэр (эсвэл NSR/т × T). <b>OPEX</b> = T<sub>олборлосон</sub>·c<sub>mine</sub> + T<sub>хүдэр</sub>·c<sub>proc</sub> + G&A, T<sub>олборлосон</sub> = T<sub>хүдэр</sub>·(1 + SR).</p>" +
      "<p><b>АМНАТ</b> (ашигт малтмалын нөөц ашигласны төлбөр) = борлуулалтын үнийн дүнгийн 5 % (нүүрс дотоодод 2.5 %) + үнээс хамаарах <b>нэмэлт төлбөр</b> (боловсруулсан бүтээгдэхүүнд бага) — энд <i>жишээ хүснэгт</i>: үнэ суурийн 0.8-аас 0.1 тутамд +0.5 %, дээд 5 % (<b>одоогийн хуулийг шалгах</b>). <b>ААНОАТ</b> 10 % (≤ 6 тэрбум ₮ ашиг) / 25 % (давсан хэсэг); элэгдэл — шулуун шугамаар (10 жил) татварын бамбай; алдагдлыг шилжүүлнэ.</p>" +
      "<p><b>CF</b><sub>t</sub> = (Орлого − OPEX − АМНАТ − элэгдэл)·(1 − татвар) + элэгдэл − CAPEX<sub>t</sub> − тогтвортой ажиллагааны хөрөнгө − ΔЭХ (эргэлтийн хөрөнгө = орлогын 15 %). <b>NPV</b> = Σ CF<sub>t</sub>/(1 + i)<sup>t</sup>; <b>IRR</b>: NPV(IRR) = 0 (хоёр хуваах арга); эргэн төлөгдөх хугацаа (энгийн ба хорогдуулсан); PI = NPV/CAPEX. Нэгж өртөг: $/т боловсруулсан; <b>C1</b> = (OPEX + TC/RC + тээвэр − дагалдах бүтээгдэхүүн)/төлөгдөх фунт; AISC = C1 + АМНАТ + тогтвортой хөрөнгө.</p>" +
      "<p><b>Захын агуулга</b> (алдагдалгүй) g = (c<sub>mine</sub> + c<sub>proc</sub> + G&A)/(R·P<sub>цэвэр</sub>); Лэйний хязгаарлагч захын агуулга (уурхай/үйлдвэр/зах зээл) — боломжийн өртөг эхний жилүүдийн захын агуулгыг өсгөнө. <b>Тейлорын дүрэм</b>: хугацаа (жил) ≈ 0.2·T<sub>нөөц</sub><sup>0.25</sup> (T — тонн) → хүчин чадал; CAPEX ∝ (хүчин чадал)<sup>0.65</sup>.</p>" +
      "<p><b>Эрсдэл:</b> мэдрэмж ±10–30 % (торнадо); Монте-Карло — үнэ геометрийн Брауны хөдөлгөөнөөр dP = μP dt + σP dW (σ 20–30 %/жил; энд μ = 0, үрт үүсгүүр) → P(NPV < 0), P10/P50/P90. Бүтээмж: т/хүн·ээлж, т/ажилтан·жил.</p>" +
      "<p><i>Ойлголт:</i> үнэ, агуулга нь NPV-г хөрөнгийн зардлаас хэд дахин илүү хэлбэлзүүлнэ — хүлээгдэх NPV эерэг төсөл ч гурван удаагийн нэгд алдагдалтай байж болно; шийдвэрт ганц тоо биш, тархалт хэрэгтэй.</p>",
    safety: "Тооцооллын ажил; таамаглал, эх сурвалжийг ил тод бичих, хувилбарын хяналт хийх.",
    steps: ["Нөөц, хүчин чадал, агуулга, авалтыг оруулж үйлдвэрлэлийн хуваарь гаргана", "Үнэ, зардал, хөрөнгө оруулалт, татварын параметрийг оруулна", "Жилийн мөнгөн урсгалыг тооцож NPV, IRR, эргэн төлөгдөх хугацааг олно", "Захын агуулга, нэгж өртгийг тодорхойлно", "Торнадо диаграммаар гол эрсдэлийн хүчин зүйлийг ялгана", "Монте-Карлогоор NPV-ийн тархалт, алдагдлын магадлалыг үнэлнэ"],
    params: [
      { k: "proj", n: "Төсөл", opts: Object.entries(PROJ).map(([k, v]) => [k, v.n]), v: "cu" },
      { k: "capP", n: "Хүчин чадал (Тейлорын дүрмийн %)", u: "%", min: 30, max: 200, step: 5, v: 100 },
      { k: "gP", n: "Агуулга (суурь агуулгын %)", u: "%", min: 70, max: 130, step: 1, v: 100 },
      { k: "R", n: "Авалт R", u: "%", min: 50, max: 98, step: 1, v: 88 },
      { k: "pP", n: "Үнэ (суурь үнийн %)", u: "%", min: 50, max: 150, step: 1, v: 100 },
      { k: "cm", n: "Олборлолтын зардал c_mine", u: "$/т", min: 1, max: 6, step: 0.1, v: 1.8 },
      { k: "sr", n: "Хөрс хуулалтын коэффициент SR", u: "т/т", min: 0, max: 15, step: 0.1, v: 1.5 },
      { k: "cp", n: "Боловсруулалтын зардал c_proc", u: "$/т", min: 2, max: 40, step: 0.5, v: 6 },
      { k: "cxP", n: "CAPEX (суурь тооцооны %)", u: "%", min: 50, max: 200, step: 5, v: 100 },
      { k: "sus", n: "Тогтвортой ажиллагааны хөрөнгө", u: "%/жил CAPEX", min: 0, max: 5, step: 0.5, v: 2 },
      { k: "i", n: "Хорогдуулалтын хувь i", u: "%", min: 5, max: 15, step: 0.5, v: 8 },
      { k: "roy", n: "АМНАТ (суурь)", u: "%", min: 2.5, max: 15, step: 0.5, v: 5 },
      { k: "sur", n: "Нэмэлт төлбөр (surtax — жишээ хүснэгт)", bool: true, v: true },
      { k: "tax", n: "ААНОАТ (6 тэрбум ₮-өөс дээш)", u: "%", min: 10, max: 25, step: 1, v: 25 },
      { k: "ramp", n: "Хүчин чадалд хүрэх хугацаа", u: "жил", min: 1, max: 3, step: 1, v: 2 },
      { k: "sig", n: "Үнийн хэлбэлзэл σ", u: "%/жил", min: 0, max: 40, step: 1, v: 25 },
      { k: "nsim", n: "Симуляцийн тоо", min: 100, max: 5000, step: 100, v: 1000 },
      { k: "cv", n: "График", opts: [["cf", "Жилийн CF (багана)"], ["cum", "Хуримтлагдсан хорогдуулсан CF"], ["tor", "Торнадо (мэдрэмж)"], ["mc", "Монте-Карло: NPV-ийн тархалт"], ["npvi", "NPV – хорогдуулалтын хувь (IRR)"]], v: "cf" },
    ],
    actions: [{ k: "cf", n: "Мөнгөн урсгал байгуулах", pri: true, icon: "play" }, { k: "npv", n: "NPV / IRR тооцох", icon: "play" }, { k: "tor", n: "Мэдрэмж (торнадо)", icon: "play" }, { k: "mc", n: "Монте-Карло", icon: "play" }, { k: "opt", n: "Хүчин чадлыг оновчлох", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "Жил", y: "Мөнгөн урсгал CF, сая $", type: "line", series: [] },
    cols: ["Жил", "Олборлолт, сая т", "Орлого", "OPEX", "АМНАТ", "Татвар", "CAPEX", "CF", "Хорогдуулсан CF", "Хуримтлагдсан"],
    view: { pos: [-1.4, 5.4, 11.8], target: [-2.0, 0.9, 0] },
    reset() { tor = mc = mcRun = sweep = null; r = rng(2024); tick.path = [1]; tick.ph = 0; dice = 0; X.result(null); upd(); },
    onParam(k) {
      if (k === "proj") { const p = pj(); X.setParam("R", p.R); X.setParam("cm", p.cm); X.setParam("sr", p.sr); X.setParam("cp", p.cp); X.step(0); }
      if (k === "cv") { plotChart(); return; }
      if (["capP", "gP", "R"].includes(k)) X.step(0); if (["pP", "cm", "cp", "cxP", "roy", "tax", "sur", "sus"].includes(k)) X.step(1);
      if (!["sig", "nsim"].includes(k)) { tor = null; mc = null; } upd();
    },
    onAction(k) {
      if (mcRun) { X.note("Монте-Карло явагдаж байна…", true); return; }
      if (k === "cf") { upd(); fillTable(); X.step(0); X.step(1); X.note(`${Y.length} жилийн мөнгөн урсгал: хүчин чадал ${nf(opt().cap, 2)} сая т/жил (Тейлор ${nf(opt().capT, 2)}), ${K.life} жил олборлолт`); }
      else if (k === "npv") { upd(); X.step(2); X.step(3); const be = breakEven(); X.note(`NPV = ${nfs(K.npv, 0)} сая $, IRR = ${K.irr == null ? "—" : nf(K.irr * 100, 1) + " %"}, эргэн төлөгдөх ${K.pbS == null ? "—" : nf(K.pbS, 1)} жил, алдагдалгүй үнэ ${be == null ? "—" : nf(be, 0) + " " + pj().pu}`); X.setParam("cv", "npvi"); plotChart(); }
      else if (k === "tor") { runTor(); X.setParam("cv", "tor"); plotChart(); X.step(4); X.note(`Хамгийн мэдрэмтгий: ${tor[0].n} (±20 % → NPV ${nfs(tor[0].lo, 0)} … ${nfs(tor[0].hi, 0)} сая $); хамгийн бага: ${tor[tor.length - 1].n}`); }
      else if (k === "mc") { mcStart(); X.setParam("cv", "mc"); X.step(5); }
      else if (k === "opt") { sweep = []; for (let c = 30; c <= 200; c += 5) { const o = opt({ capP: c }); sweep.push([c, npvOf(ecoRun(o), o.i)]); } const best = sweep.reduce((a, b) => (b[1] > a[1] ? b : a));
        X.setParam("capP", best[0]); tor = mc = null; upd(); X.chartCfg({ x: "Хүчин чадал, Тейлорын %", y: "NPV, сая $", type: "line", xr: [30, 200], yr: null, lines: [{ x: 100, n: "Тейлор", c: "#64748b" }, { x: best[0], n: "оновч", c: "#16a34a" }], series: [{ n: "NPV(хүчин чадал)", c: "#2563eb" }] }); X.bars(null); X.plotSet(0, sweep.map(([a, b]) => [a, +b.toFixed(0)]));
        X.note(`Оновчтой хүчин чадал ≈ Тейлорын ${best[0]} % = ${nf(opt().cap, 2)} сая т/жил (NPV ${nfs(best[1], 0)} сая $)`); }
      else if (k === "rec") {
        const p = pj(), be = breakEven(), co = cutoff(), tot = (key) => Y.reduce((a, y) => a + (y[key] || 0), 0);
        X.row(["Нийт", +(K.ore / 1e6).toFixed(1), +tot("rev").toFixed(0), +tot("opex").toFixed(0), +tot("roy").toFixed(0), +tot("tax").toFixed(0), +tot("cx").toFixed(0), +tot("cf").toFixed(0), +K.npv.toFixed(0), `IRR ${K.irr == null ? "—" : nf(K.irr * 100, 1) + "%"}`]);
        X.result(`${p.n}: хүчин чадал ${nf(opt().cap, 2)} сая т/жил, ${K.life} жил. <b>NPV<sub>${X.p.i}%</sub> = ${nfs(K.npv, 0)} сая $</b>, IRR = <b>${K.irr == null ? "—" : nf(K.irr * 100, 1) + " %"}</b>, эргэн төлөгдөх ${K.pbS == null ? "—" : nf(K.pbS, 1)} жил (хорогд. ${K.pbD == null ? "—" : nf(K.pbD, 1)}), PI = ${nf(K.pi, 2)}. ` +
          `C1 = ${nf(K.c1, 2)} ${p.c1u}, AISC = ${nf(K.aisc, 2)} ${p.c1u}; алдагдалгүй үнэ ${be == null ? "—" : nf(be, 0) + " " + p.pu}, захын агуулга ${nf(co, 3)} ${p.gu}; засгийн газрын хувь ${nf(K.gov, 0)} %.` +
          (tor ? ` Гол эрсдэл: <b>${tor[0].n}</b>.` : "") + (mc ? ` Монте-Карло: P(NPV < 0) = <b>${nf(mc.pneg, 0)} %</b>, P10/P50/P90 = ${nf(mc.p10, 0)}/${nf(mc.p50, 0)}/${nf(mc.p90, 0)} сая $.` : "")); }
    },
    tick(dt) {
      if (mcRun) { const done = mcStep(Math.max(20, Math.ceil(mcRun.n / 60))); if (gT(dt) || done) { if (done) { plotChart(); X.note(`Монте-Карло (${mc.n}): P(NPV < 0) = ${nf(mc.pneg, 1)} %, P10 ${nf(mc.p10, 0)} · P50 ${nf(mc.p50, 0)} · P90 ${nf(mc.p90, 0)} сая $`, mc.pneg > 30); } else { const s = mcRun.res.slice().sort((a, b) => a - b); if (s.length > 5 && X.p.cv === "mc") X.plotSet(0, hist(s)); } } }
      if (dice > 0) { dice -= dt; dz.forEach((d, q) => { d.rotation.x += dt * (9 + q * 3); d.rotation.z += dt * (7 - q * 2); d.position.y = 0.37 + Math.abs(Math.sin(dice * 6 + q)) * 0.25; }); if (dice <= 0) dz.forEach((d) => { d.rotation.set(0, d.rotation.y, 0); d.position.y = 0.37; }); }
      // үнийн тикер: GBM зам гүйлгэх
      tick.ph += dt; if (tick.ph > 0.5) { tick.ph = 0; const sg = +X.p.sig / 100 / Math.sqrt(52); tick.path.push(tick.path[tick.path.length - 1] * Math.exp(sg * gss(r) - sg * sg / 2)); if (tick.path.length > 60) tick.path.shift(); drawBoard(); }
    },
    read() {
      if (!K) return [];
      const p = pj(), o = opt(), be = breakEven(), co = cutoff(), emp = 150 + 60 * o.cap ** 0.7;
      const out = [["Хүчин чадал (Тейлор)", `${nf(o.cap, 2)} (${nf(o.capT, 2)})`, "сая т/жил"], ["Ашиглалтын хугацаа", K.life, "жил"], ["CAPEX", nf(o.capex, 0), "сая $"], ["NPV", nfs(K.npv, 0), "сая $"], ["IRR", K.irr == null ? "—" : nf(K.irr * 100, 1), "%"],
        ["Эргэн төлөгдөх: энгийн / хорогд.", `${K.pbS == null ? "—" : nf(K.pbS, 1)} / ${K.pbD == null ? "—" : nf(K.pbD, 1)}`, "жил"], ["PI = NPV/CAPEX", nf(K.pi, 2)], ["Нэгж өртөг", nf(K.perT, 1), "$/т боловсруулсан"], ["C1 / AISC", `${nf(K.c1, 2)} / ${nf(K.aisc, 2)}`, p.c1u],
        ["Алдагдалгүй үнэ", be == null ? "—" : nf(be, 0), p.pu], ["Захын агуулга (алдагдалгүй)", nf(co, 3), p.gu], ["Засгийн газрын хувь", K.gov == null ? "—" : nf(K.gov, 0), "%"], ["Бүтээмж", nf(o.cap * (1 + o.sr) * 1e6 / emp / 1000, 1), "мян.т/ажилтан·жил"]];
      if (tor) out.push(["Хамгийн мэдрэмтгий хувьсагч", tor[0].n]);
      if (mc) out.push(["P(NPV < 0)", nf(mc.pneg, 1), "%"], ["P10 / P50 / P90", `${nf(mc.p10, 0)} / ${nf(mc.p50, 0)} / ${nf(mc.p90, 0)}`, "сая $"]);
      else if (mcRun) out.push(["Монте-Карло", `${mcRun.i}/${mcRun.n}`]);
      return out;
    },
    busy: () => !!mcRun,
    snap: () => ({ tor: !!tor, mc: mc ? { p10: mc.p10, p50: mc.p50, p90: mc.p90, mean: mc.mean, pneg: mc.pneg, n: mc.n } : null }),
    load(s) { if (!s) return; upd(); if (s.tor) runTor(); if (s.mc) { mcStart(); while (!mcStep(500)); } plotChart(); },
    dispose() { MATS.forEach((m) => m.dispose()); coinT.dispose(); dTex.dispose(); COIN.dispose(); cumG.dispose(); cumDots.geometry.dispose(); },
  };
  return I;
};

/* ======================= mplan.twin — уурхайн дижитал ихэр ======================= */
// Хоёр холбоотой загвар: нуугдмал «бодит» уурхай (самосвал → бутлуур → конвейер → овоолго → тээрэм; шилжилт, гэмтэлтэй)
// ба ихэр (ижил бүтэц, өөрийн параметр) — зөвхөн шуугиантай, хоцрогдолтой, алдагдалтай мэдрэгчийн өгөгдлөөр тэжээгдэнө.
const TFAULT = { none: "Гэмтэлгүй", brg: "Бутлуурын холхивч халах", belt: "Туузан жинлүүрийн хазайлт +8 %", eng: "Самосвалын хөдөлгүүрийн чадал буурах", pump: "Шавхуургын насосны элэгдэл" };
const TWI = { truck: "+1 самосвал", blend: "Хольцын өөрчлөлт (зөөлөн хүдэр +6 % бутлалт)", maint: "Төлөвлөгөөт засвар одоо (6 ц)" };
PL.twin = (X) => {
  const PAY = 0.22, CYC0 = 0.5, CR0 = 3.0, REC = 2.45, SPD = 1.0, LIMT = 95, LIMV = 11; // кт, ц, кт/ц; SPD — сим. цаг/сек
  const MATS = [], km = (m) => { m.userData.keep = true; MATS.push(m); return m; };
  const mHolo = km(basic(X, { c: "#38bdf8", op: 0.32, add: true })), mGhost = km(basic(X, { c: "#a78bfa", op: 0.16, add: true })), mStock = km(own(X, "#8b7d6b", { r: 0.95, flat: true })), mBelt = km(own(X, "#1f2937", { r: 0.8 }));
  const mOK = km(own(X, "#22c55e", { e: "#22c55e", ei: 1.2 })), mBad = km(own(X, "#ef4444", { e: "#ef4444", ei: 1.4 })), mOff = km(own(X, "#475569", { r: 0.6 }));
  const CONE = keep(new T.ConeGeometry(1, 1, 24)); CONE.translate(0, 0.5, 0); CONE.userData.keep = true;
  X.add(plinth(X, 13.6, 5.6, { title: "Бодит уурхай (зүүн) ↔ дижитал ихэр (баруун)", c: "#2f2925", tx: -2.4 }), -0.4, 0, 0.3);
  // бяцхан уурхай: экскаватор, самосвал (тойрог зам), бутлуур, конвейер, овоолго, тээрэм, насос
  function mineMini(cx, holo) {
    const g = new T.Group(); g.position.set(cx, 0.22, 0.3); X.g.add(g);
    const road = X.cyl(1.95, 1.95, 0.01, holo || "#6b5b4b", { seg: 48 }); road.scale.z = 0.5; g.add(road);
    const sh = shovelModel(X); sh.g.scale.setScalar(0.03); sh.g.position.set(-2.1, 0.01, 0); sh.g.rotation.y = Math.PI; g.add(sh.g);
    const trucks = Array.from({ length: 8 }, () => { const t = truckModel(X, { loadMat: holo ? null : mStock }); t.g.scale.setScalar(0.022); g.add(t.g); return t; });
    const cr = new T.Group(); cr.position.set(2.15, 0, 0); g.add(cr); cr.add(X.box(0.5, 0.45, 0.5, holo || "#64748b")); const hop = X.cyl(0.35, 0.18, 0.25, holo || "#94a3b8", { seg: 4 }); hop.position.y = 0.45; hop.rotation.y = Math.PI / 4; cr.add(hop);
    const belt = X.box(1.4, 0.04, 0.12, holo || mBelt); belt.position.set(2.85, 0.35, -0.6); belt.rotation.y = 0.9; belt.rotation.z = 0.2; g.add(belt);
    const stock = new T.Mesh(CONE, holo || mStock); stock.position.set(3.35, 0.01, -1.3); g.add(stock);
    const mill = new T.Group(); mill.position.set(1.9, 0, -1.7); g.add(mill); mill.add(X.box(0.9, 0.55, 0.6, holo || "#cbd5e1")); const ml = X.cyl(0.2, 0.2, 0.6, holo || "#64748b", { seg: 16 }); ml.rotation.z = Math.PI / 2; ml.position.set(0.75, 0.25, 0); mill.add(ml);
    const pump = X.cyl(0.12, 0.12, 0.25, holo || "#0ea5e9", { seg: 12 }); pump.position.set(-2.0, 0, 1.15); g.add(pump);
    const water = X.cyl(0.4, 0.4, 0.02, holo || own(X, "#3b82f6", { op: 0.7 }), { seg: 24 }); water.position.set(-2.5, 0.01, 1.0); g.add(water);
    if (holo) g.traverse((m) => { if (m.isMesh) m.material = holo; });
    const sensors = [[2.15, 0.62, 0.25], [2.6, 0.45, -0.4], [3.35, 0.9, -1.3], [-2.0, 0.3, 1.15], [-1.6, 0.4, 0]].map((p) => { const s = X.sphere(0.06, mOff, { seg: 10 }); s.position.set(...p); g.add(s); return s; });
    return { g, trucks, sh, cr, stock, water, sensors };
  }
  const RM = mineMini(-4.2, null), TW = mineMini(3.2, mHolo), WG = mineMini(3.2, mGhost); WG.g.position.z = -2.2; WG.g.visible = false;
  X.tag(RM.g, "Бодит уурхай: экскаватор, самосвал, бутлуур, конвейер, овоолго, тээрэм, шавхуургын насос — мэдрэгчийн зангилаа анивчина");
  X.tag(TW.g, "Дижитал ихэр (голограм): зөвхөн мэдрэгчийн өгөгдлөөр шинэчлэгдэнэ — тохируулаагүй бол бодит байдлаас холдоно");
  X.tag(RM.sensors[0], "Бутлуурын холхивчийн температур, чичиргээ"); X.tag(RM.sensors[1], "Туузан жинлүүр (тэжээлийн урсгал)"); X.tag(RM.sensors[2], "Овоолгын түвшний радар/лидар"); X.tag(RM.sensors[3], "Шавхуургын насосны чичиргээ, гүйдэл"); X.tag(RM.sensors[4], "Самосвалын GNSS, ачааны жин");
  shadow(RM.g);
  // өгөгдлийн багц (пакет) — бодит → ихэр нумын дагуу
  const NPK = 40, pk = new T.InstancedMesh(new T.SphereGeometry(0.05, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), NPK); pk.frustumCulled = false; X.g.add(pk); MATS.push(pk.material);
  const PK = Array.from({ length: NPK }, () => ({ on: 0, u: 0, s: 0, lost: false, y: 0 })), cOK = X.col("#38bdf8"), cLost = X.col("#ef4444");
  for (let i = 0; i < NPK; i++) { pk.setColorAt(i, cOK); _m4.makeScale(0, 0, 0); pk.setMatrixAt(i, _m4); } // instanceColor-ыг эхний зурахаас өмнө үүсгэнэ
  const sw = (M, i) => { const p = M.sensors[i].position; return [M.g.position.x + p.x, M.g.position.y + p.y, M.g.position.z + p.z]; };
  const bd = board(X, 5.2, 2.6, { px: 1300, y: 1.35, bg: "#0b1220" }); X.add(bd.g, -0.4, 0, -2.75); X.tag(bd.g, "KPI самбар: үлдэгдлийн график, анхааруулга, үнэлгээ");

  /* ---- төлөв ---- */
  let r, P0, TWs, q, run, conn, t, nextS, lost, sent, hist, fcs, mat, alarm, fault, fdet, ffail, decision, wi, revealed, cus, cnt, down, Pdown, lastRx, recQ;
  function init() {
    r = rng(8080); t = 0; nextS = 0; lost = 0; sent = 0; run = false; conn = false; q = []; fcs = []; mat = []; alarm = null; fault = null; fdet = null; ffail = null; decision = null; wi = null; revealed = false; cus = {}; cnt = {}; down = 0; Pdown = 0; lastRx = null; recQ = [];
    P0 = { N: 6, sf: [1, 1, 1, 1, 1, 1, 1, 1], crf: 1, m: 60, temp: 63, vib: 4, cost: 0, prod: 0 };
    TWs = { sf: 1, cr: CR0, x: 60, P: 25, ma: [], ex: 60, temp: 63, vib: 4, f: 0, zr: [] };
    hist = { tru: [], raw: [], est: [], fc: [], lo: [], hi: [], res: [], deg: [] };
  }
  const drift = () => +X.p.drift / 100 / 24; // 1/ц
  const feedTrue = () => { if (down > 0) return 0; const v = P0.sf.slice(0, P0.N).reduce((a, s) => a + s, 0) * PAY / CYC0; return Math.min(v, CR0 * P0.crf); };
  const feedTw = () => TWs.down > 0 ? 0 : Math.min(P0.N * TWs.sf * PAY / CYC0, TWs.cr);
  function physics(dh) {
    for (let k = 0; k < 8; k++) P0.sf[k] *= 1 - drift() * dh; P0.crf *= 1 - 0.5 * drift() * dh;
    if (fault?.k === "eng") P0.sf[0] = Math.min(P0.sf[0], 0.65 * (1 - drift() * (t - fault.t0)));
    const f = feedTrue(), rc = P0.m > 1 ? REC : Math.min(REC, f); P0.m = Math.max(0, P0.m + (f - rc) * dh); P0.prod += f * dh; P0.cost += (P0.N * 350 + 2000) * dh;
    const load = f / (CR0 * P0.crf); P0.temp = 55 + 10 * load + (fault?.k === "brg" ? fault.a * Math.max(0, t - fault.t0) ** 1.3 : 0); P0.vib = 4 + (fault?.k === "pump" ? fault.a * 0.39 * Math.max(0, t - fault.t0) ** 1.2 : 0);
    if (down > 0) { down -= dh; if (down <= 0) { down = 0; X.note("Засвар дуусч, бутлуур/экскаватор дахин ажиллалаа"); } }
    if (fault && !ffail && ((fault.k === "brg" && P0.temp >= LIMT) || (fault.k === "pump" && P0.vib >= LIMV))) { ffail = t; down = 24; P0.cost += 250000; X.note(`⚠️ ЭВДРЭЛ (${TFAULT[fault.k]}) ${nf(t, 1)} ц-т: 24 ц зогсолт, 250 мян.$ засвар` + (fdet != null ? ` — ихэр ${nf(t - fdet, 1)} ц өмнө илрүүлсэн` : " — ихэр илрүүлээгүй!"), true); fault = null; P0.temp = 60; P0.vib = 4; }
  }
  function sample() { // мэдрэгчийн нэг багц (үүсгэх хугацаа ts)
    const ns = +X.p.noise / 100, f = feedTrue(), bias = fault?.k === "belt" ? 1.08 : 1, m = P0.N;
    return { ts: t, feed: f * bias * (1 + ns * gss(r)), rec: REC * (1 + ns * 0.5 * gss(r)), lvl: P0.m * (1 + ns * gss(r)), temp: P0.temp + ns * 20 * gss(r), vib: P0.vib + ns * 4 * gss(r) * 0.25, cyc: CYC0 / (P0.sf.slice(0, m).reduce((a, s) => a + s, 0) / m) * (1 + ns * 0.5 * gss(r)) };
  }
  function receive(z) { // ихэр: шүүлт, үлдэгдэл, гажиг
    const ns = Math.max(0.005, +X.p.noise / 100), dh = Math.max(1e-4, z.ts - (TWs.lt ?? z.ts - +X.p.dts / 3600)); TWs.lt = z.ts; lastRx = z.ts;
    const Rv = (ns * Math.max(5, z.lvl)) ** 2, fl = X.p.filt;
    const xm = TWs.x + (z.feed - z.rec) * dh, Pm = TWs.P + Rv * 10 ** +X.p.lqr * dh / (+X.p.dts / 3600), inno = (z.lvl - xm) / Math.sqrt(Pm + Rv);
    if (fl === "kal") { const K = Pm / (Pm + Rv); TWs.x = xm + K * (z.lvl - xm); TWs.P = (1 - K) * Pm; }
    else if (fl === "ma") { TWs.ma.push(z.lvl); if (TWs.ma.length > 10) TWs.ma.shift(); TWs.x = TWs.ma.reduce((a, b) => a + b, 0) / TWs.ma.length; TWs.P = Rv / TWs.ma.length; }
    else if (fl === "exp") { TWs.ex = 0.2 * z.lvl + 0.8 * TWs.ex; TWs.x = TWs.ex; TWs.P = Rv * 0.2 / 1.8; }
    else { TWs.x = z.lvl; TWs.P = Rv; }
    const fp = feedTw(), load = Math.min(1, fp / TWs.cr), zs = { feed: (z.feed - fp) / (ns * fp + 0.02), temp: (z.temp - (55 + 10 * load)) / (ns * 20 + 0.3), vib: (z.vib - 4) / (ns + 0.05), inno: fl === "kal" ? inno : 0 };
    TWs.temp = z.temp; TWs.vib = z.vib; TWs.f = z.feed; TWs.cyc = z.cyc; TWs.zr.push(z); if (TWs.zr.length > 400) TWs.zr.shift();
    let zmax = 0, ch = ""; for (const k in zs) if (Math.abs(zs[k]) > Math.abs(zmax)) { zmax = zs[k]; ch = k; } TWs.z = zmax; TWs.zc = ch;
    // илрүүлэлт: 3σ (дараалсан 3) эсвэл CUSUM (k = 0.5, h = 5)
    let hit = null; for (const k in zs) { if (X.p.det === "cusum") { cus[k] = Math.max(0, (cus[k] || 0) + Math.abs(zs[k]) - 0.8); if (cus[k] > 5) hit = k; } else { cnt[k] = Math.abs(zs[k]) > 3 ? (cnt[k] || 0) + 1 : 0; if (cnt[k] >= 3) hit = k; } }
    if (hit && !alarm) { alarm = { t: z.ts, ch: hit }; if (fault && fdet == null) fdet = t; X.note(`🔔 Гажиг илэрлээ: ${({ feed: "тэжээлийн урсгал", temp: "холхивчийн температур", vib: "насосны чичиргээ", inno: "овоолгын массын баланс (шинэчлэлт)" })[hit]} — z = ${nf(zmax, 1)}`, true); X.step(4); }
    if (!hit && alarm && t - alarm.t > 3) alarm = null;
    // график (0.1 ц тутамд)
    if (!hist.lt || z.ts - hist.lt >= 0.1) { hist.lt = z.ts; const pt = (a, v) => { a.push([+z.ts.toFixed(2), +v.toFixed(2)]); if (a.length > 600) a.shift(); };
      pt(hist.raw, z.lvl); pt(hist.est, TWs.x); pt(hist.tru, P0.m); pt(hist.res, zmax); pt(hist.deg, ch === "vib" || fault?.k === "pump" ? z.vib : z.temp); }
  }
  function rul() { // доройтлын үзүүлэлтийн шугаман экстраполяц (сүүлийн 3 ц)
    const zr = TWs.zr.filter((z) => z.ts > t - 3); if (zr.length < 6) return null; const useV = TWs.zc === "vib" || (TWs.vib - 4) / 7 > (TWs.temp - 63) / 32, ys = zr.map((z) => useV ? z.vib : z.temp), xs = zr.map((z) => z.ts);
    const n = xs.length, mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
    const sl = sxx > 0 ? sxy / sxx : 0, now = my + sl * (t - mx), lim = useV ? LIMV : LIMT;
    if (now - (useV ? 4 : 64) < (useV ? 1 : 4)) return null; // доройтол хэвийн хэлбэлзлээс ялгарахгүй бол RUL-ийг тооцохгүй
    return { sl, now, lim, v: useV, h: sl > 0.05 ? Math.max(0, (lim - now) / sl) : null };
  }
  function recal() { const zr = TWs.zr.filter((z) => z.ts > t - 6); if (zr.length < 4) return false; const cy = zr.reduce((a, z) => a + z.cyc, 0) / zr.length; TWs.sf = CYC0 / cy; const fm = zr.reduce((a, z) => a + z.feed, 0) / zr.length; if (fm > 0.97 * TWs.cr) TWs.cr = fm; return true; }
  function forecast(H, manual) { const fp = feedTw(), pr = Math.max(0, TWs.x + (fp - REC) * H); fcs.push({ t0: t, H, m: pr, prod: fp * H, prod0: P0.prod, manual, sig: Math.sqrt(TWs.P + (0.05 * fp) ** 2 * H * H) }); }
  const mape = () => mat.length ? mat.slice(-20).reduce((a, e) => a + Math.abs(e.e), 0) / Math.min(20, mat.length) : null;
  function whatIf() {
    const opt = X.p.wi, fp = feedTw(), R = rul(), fail = R && R.h != null && R.h < 24, base = { prod: fail ? fp * R.h : fp * 24, cost: P0.N * 350 * 24 + (fail ? 250000 : 0) };
    let c = { prod: base.prod, cost: base.cost };
    if (opt === "truck") { const f2 = Math.min((P0.N + 1) * TWs.sf * PAY / CYC0, TWs.cr); c = { prod: fail ? f2 * R.h : f2 * 24, cost: base.cost + 350 * 24 }; }
    else if (opt === "blend") { const f2 = Math.min(P0.N * TWs.sf * PAY / CYC0, TWs.cr * 1.06); c = { prod: fail ? f2 * R.h : f2 * 24, cost: base.cost + 0.3 * f2 * 24 * 1000 }; }
    else { c = { prod: fp * 18, cost: P0.N * 350 * 24 + 40000 }; }
    return { opt, dP: (c.prod - base.prod) / 2, dC: (c.cost - base.cost) / 2, fail };
  }
  /* ---- самбар, график ---- */
  function drawBoard() {
    const R = rul(), mp = mape();
    bd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "Дижитал ихэр — KPI", 24, 34, { f: F(32, 800), c: "#e2e8f0" });
      const k = [["Холболт", conn ? "● синхрон" : "○ салсан", conn ? "#22c55e" : "#94a3b8"], ["Хугацаа", nf(t, 1) + " ц", "#e2e8f0"], ["Овоолго (үнэлгээ)", `${nf(TWs.x, 1)} ± ${nf(Math.sqrt(TWs.P), 1)} кт`, "#38bdf8"], ["MAPE", mp == null ? "—" : nf(mp, 1) + " %", mp > 10 ? "#f87171" : "#22c55e"], ["z (үлдэгдэл)", nf(TWs.z || 0, 1), Math.abs(TWs.z || 0) > 3 ? "#f87171" : "#e2e8f0"], ["RUL", R?.h != null ? nf(R.h, 1) + " ц" : "—", R?.h != null && R.h < 12 ? "#f87171" : "#e2e8f0"]];
      k.forEach(([a, b, cc], i) => { const x = 24 + (i % 3) * 420, y = 80 + (i / 3 | 0) * 86; txt(c, a, x, y, { f: F(22, 700), c: "#94a3b8" }); txt(c, b, x, y + 34, { f: F(32, 800), c: cc }); });
      const pts = hist.res.slice(-200); gplot(c, 10, 250, W - 20, H - 260, [{ pts, c: "#38bdf8", w: 3 }], { yr: [-6, 6], lines: [{ y: 3, n: "+3σ", c: "#ef4444" }, { y: -3, n: "−3σ", c: "#ef4444" }], xl: "ц", yl: "z", fs: 20, bg: "#111827", grid: "#1f2937", tc: "#94a3b8", lc: "#94a3b8" });
      if (alarm) { c.fillStyle = "rgba(220,38,38,.92)"; c.fillRect(W - 560, 14, 540, 50); txt(c, "⚠ ГАЖИГ: " + ({ feed: "тэжээл", temp: "холхивч", vib: "насос", inno: "массын баланс" })[alarm.ch], W - 545, 40, { f: F(28, 800), c: "#fff" }); }
    });
  }
  function plotChart() {
    const cv = X.p.cv;
    if (cv === "res") { X.chartCfg({ x: "Хугацаа, ц", y: "Үлдэгдэл z = r/σ", type: "line", xr: null, yr: [-8, 8], lines: [{ y: 3, n: "+3σ", c: "#dc2626" }, { y: -3, n: "−3σ", c: "#dc2626" }].concat(alarm ? [{ x: alarm.t, n: "дохио", c: "#7c3aed" }] : []).concat(ffail != null ? [{ x: ffail, n: "эвдрэл", c: "#111827" }] : []), series: [{ n: "z (хамгийн их суваг)", c: "#2563eb" }] }); X.plotSet(0, hist.res); }
    else if (cv === "deg") { const R = rul(); X.chartCfg({ x: "Хугацаа, ц", y: R?.v ? "Чичиргээ, мм/с" : "Холхивчийн температур, °C", type: "line", xr: null, yr: null, lines: [{ y: R?.v ? LIMV : LIMT, n: "хязгаар", c: "#dc2626" }], series: [{ n: "Доройтлын үзүүлэлт", c: "#f59e0b" }, { n: "RUL экстраполяц", c: "#7c3aed" }] });
      X.plotSet(0, hist.deg); X.plotSet(1, R && R.h != null ? [[+t.toFixed(2), +R.now.toFixed(2)], [+(t + R.h).toFixed(2), R.lim]] : []); }
    else { const fc = fcs.filter((f) => !f.done).slice(-1)[0];
      X.chartCfg({ x: "Хугацаа, ц", y: "Овоолгын масс, кт", type: "line", xr: null, yr: null, lines: [], series: [{ n: "Бодит (нуугдмал)", c: "#111827" }, { n: "Мэдрэгч (түүхий)", c: "#94a3b8" }, { n: "Шүүсэн үнэлгээ", c: "#2563eb" }, { n: "Таамаг", c: "#16a34a" }, { n: "Таамгийн 95 % зурвас", c: "#86efac" }, { n: "", c: "#86efac" }] });
      X.plotSet(0, revealed ? hist.tru : []); X.plotSet(1, hist.raw); X.plotSet(2, hist.est);
      if (fc) { const a = [+fc.t0.toFixed(2), +TWs.x.toFixed(2)], b = [+(fc.t0 + fc.H).toFixed(2), +fc.m.toFixed(2)]; X.plotSet(3, [a, b]); X.plotSet(4, [a, [b[0], b[1] + 1.96 * fc.sig]]); X.plotSet(5, [a, [b[0], b[1] - 1.96 * fc.sig]]); } }
  }
  const gB = gate(3), gC = gate(2);
  function upd() { drawBoard(); plotChart(); }
  function record() { const R = rul(), mp = mape(), last = mat[mat.length - 1];
    X.row([+t.toFixed(1), +(feedTrue() * 12).toFixed(2), +(feedTw() * 12).toFixed(2), last ? +last.e.toFixed(1) : "—", +TWs.x.toFixed(1), alarm ? "⚠ " + alarm.ch : "хэвийн", R?.h != null ? +R.h.toFixed(1) : "—"]);
    X.result(`${nf(t, 1)} ц: ихрийн овоолгын үнэлгээ ${nf(TWs.x, 1)} ± ${nf(Math.sqrt(TWs.P), 1)} кт (${({ none: "шүүлтгүй", ma: "хөдөлгөөнт дундаж", exp: "экспоненциал", kal: "Калман" })[X.p.filt]}), MAPE = <b>${mp == null ? "—" : nf(mp, 1) + " %"}</b>; ихрийн хурдны коэф. ${nf(TWs.sf, 3)} (бодит ≈ ${nf(P0.sf.slice(0, P0.N).reduce((a, s) => a + s, 0) / P0.N, 3)}). ` +
      (fdet != null ? `Гажгийг ${nf(fdet, 1)} ц-т илрүүлэв${ffail != null ? `, эвдрэл ${nf(ffail, 1)} ц-т (тэргүүлэх хугацаа ${nf(ffail - fdet, 1)} ц)` : ""}. ` : "") + (R?.h != null ? `RUL ≈ <b>${nf(R.h, 1)} ц</b>. ` : "") + (wi ? `What-if «${TWI[wi.opt]}»: ${nfs(wi.dP, 2)} кт/ээлж, ${nfs(wi.dC / 1000, 1)} мян.$/ээлж.` : "")); X.step(2); }

  const I = {
    title: "Уурхайн дижитал ихэр: мэдрэгчийн урсгал, төлөвийн үнэлгээ, таамаглал, гажиг илрүүлэх, what-if хувилбар",
    goal: "Бодит уурхайн (самосвал, экскаватор, бутлуур, тээрэм, овоолго, шавхалтын насос) <b>мэдрэгчийн өгөгдлийн урсгал</b>-ыг дижитал загвартай синхрончилж <b>төлөвийг үнэлэх</b> (шүүлт, Калманы шүүлтүүр); ихрийн загвараар ээлжийн бүтээмж, овоолгын түвшинг <b>таамаглаж</b> бодит үр дүнтэй харьцуулан (MAPE) загварын параметрийг дахин тохируулах; үлдэгдлийн хяналтаар <b>гажиг</b> (холхивчийн халалт, бүтээмжийн уналт)-ийг эрт илрүүлж үлдэх ашиглалтын хугацааг үнэлэх; шийдвэрийг эхлээд ихэр дээр турших.",
    kit: ["IoT мэдрэгчүүд (GNSS, ачааны жин, чичиргээ, температур, гүйдэл, түвшин), захын тооцооллын төхөөрөмж, MQTT брокер", "Өгөгдлийн сан (historian)", "3D ихэр загварын платформ", "KPI самбар", "Таамаглалын загвар (ML/физик)"],
    theory: "<p><b>Ихэр</b> = физик объект + өгөгдлийн холбоо + загвар + буцах холбоо. Түүвэрлэлтийн интервал Δt, хоцрогдол τ, пакетын алдагдал → төлөвийн «хуучрал». Өгөгдлийн чанар: дутуу өгөгдөл, мэдрэгчийн хазайлт, цагийн синхрон; OT/IT холбооны кибер аюулгүй байдал.</p>" +
      "<p><b>Шүүлт:</b> хөдөлгөөнт дундаж; экспоненциал x̂<sub>k</sub> = α·z<sub>k</sub> + (1 − α)·x̂<sub>k−1</sub>; нэг хэмжээст <b>Калман</b>: таамаг x̂⁻ = A·x̂ + B·u, P⁻ = A·P·Aᵀ + Q; шинэчлэл K = P⁻/(P⁻ + R), x̂ = x̂⁻ + K·(z − x̂⁻), P = (1 − K)·P⁻. Овоолгын массын баланс: m<sub>k+1</sub> = m<sub>k</sub> + (тэжээл − татан авалт)·Δt (шуугиантай туузан жинлүүр, түвшний хэмжилтээр засна).</p>" +
      "<p><b>Таамгийн нарийвчлал</b> MAPE = mean|ŷ − y|/y·100, хазайлт (bias). Загварын шилжилт (самосвалын хурд буурах, бутлуурын доторлогоо элэгдэх) → дахин тохируулга (сүүлийн цонхны өгөгдлөөр хамгийн бага квадратын үнэлгээ).</p>" +
      "<p><b>Гажиг:</b> үлдэгдэл r = z − ẑ; |r| > 3σ дараалсан n түүвэрт дохио (эсвэл CUSUM S = max(0, S + |z| − k), S > h). <b>RUL</b> — доройтлын үзүүлэлтийг босго хүртэл шугаман экстраполяц: RUL = (x<sub>lim</sub> − x<sub>now</sub>)/налуу. <b>What-if:</b> ихрийг бодит цагаас хурдан ажиллуулж (самосвал нэмэх, хольц, засварыг одоо/дараа) KPI-ийн өөрчлөлтийг харьцуулсны дараа хэрэгжүүлнэ.</p>" +
      "<p><i>Ойлголт:</i> ихэр нь сүүлийн тохируулга, хамгийн муу мэдрэгчээсээ илүү сайн байж чадахгүй: үнэ цэнэ нь 3D зурагт биш, хэмжих → үнэлэх → таамаглах → харьцуулах → засах давталтад.</p>",
    safety: "Ихрийн зөвлөмжийг автоматаар хэрэгжүүлэхээс өмнө хүний баталгаажуулалт; мэдрэгчийн алдаатай өгөгдөлд тулгуурлан аюултай шийдвэр гаргахаас сэргийлэх (өгөгдлийн чанарын шалгуур); OT сүлжээний кибер аюулгүй байдал.",
    steps: ["Бодит системийн мэдрэгчүүдийг ихэртэй холбож өгөгдлийн урсгалыг шалгана", "Шүүлтүүрийн параметрийг тохируулж овоолгын түвшин, техникийн төлөвийг үнэлнэ", "Ээлжийн таамаглалыг бодит үр дүнтэй харьцуулж MAPE-г тооцно", "Загварын зөрүү өсөхөд параметрийг дахин тохируулна", "Гажиг оруулж илрүүлэх хугацаа, RUL-ийг үнэлнэ", "What-if хувилбарыг ихэр дээр туршиж шийдвэр гаргана"],
    params: [
      { k: "dts", n: "Түүвэрлэлтийн интервал Δt", u: "с", min: 1, max: 600, step: 1, v: 30 },
      { k: "lat", n: "Хоцрогдол τ", u: "с", min: 0, max: 120, step: 1, v: 5 },
      { k: "loss", n: "Пакетын алдагдал", u: "%", min: 0, max: 40, step: 1, v: 2 },
      { k: "noise", n: "Мэдрэгчийн шуугиан", u: "%", min: 0, max: 20, step: 0.5, v: 5 },
      { k: "filt", n: "Шүүлтүүр", opts: [["none", "Шүүлтгүй"], ["ma", "Хөдөлгөөнт дундаж (10)"], ["exp", "Экспоненциал (α = 0.2)"], ["kal", "Калман"]], v: "kal" },
      { k: "lqr", n: "Калман lg(Q/R)", min: -4, max: 1, step: 0.1, v: -2 },
      { k: "H", n: "Таамгийн хугацаа", u: "ц", min: 1, max: 24, step: 1, v: 12 },
      { k: "drift", n: "Загварын шилжилт (хурд, доторлогоо)", u: "%/хоног", min: 0, max: 5, step: 0.1, v: 1 },
      { k: "recal", n: "Автомат дахин тохируулга (6 ц тутам)", bool: true, v: false },
      { k: "fault", n: "Оруулах гэмтэл", opts: Object.entries(TFAULT).map(([k, v]) => [k, v]), v: "brg" },
      { k: "det", n: "Гажиг илрүүлэх", opts: [["s3", "|z| > 3σ (дараалсан 3)"], ["cusum", "CUSUM"]], v: "s3" },
      { k: "wi", n: "What-if хувилбар", opts: Object.entries(TWI).map(([k, v]) => [k, v]), v: "maint" },
      { k: "cv", n: "График", opts: [["mass", "Овоолгын масс ба таамаг"], ["res", "Үлдэгдэл ±3σ"], ["deg", "Доройтол ба RUL"]], v: "mass" },
    ],
    actions: [{ k: "conn", n: "Холбох / синхрончлох", pri: true, icon: "play" }, { k: "run", n: "Бодит системийг ажиллуулах", icon: "play" }, { k: "fc", n: "Таамаглах", icon: "play" }, { k: "cal", n: "Дахин тохируулах", icon: "play" }, { k: "inj", n: "Гэмтэл оруулах", icon: "fire" }, { k: "wi", n: "What-if (ихэр дээр)", icon: "play" }, { k: "app", n: "Шийдвэрийг хэрэгжүүлэх", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "plus" }, { k: "rev", n: "Бодит утгыг харуулах", icon: "play" }],
    chart: { x: "Хугацаа, ц", y: "Овоолгын масс, кт", type: "line", series: [{ n: "Бодит", c: "#111827" }] },
    cols: ["Цаг", "Бодит бүтээмж, кт/ээлж", "Ихрийн таамаг, кт/ээлж", "Алдаа, %", "Овоолго (үнэлгээ), кт", "Гажгийн төлөв", "RUL, ц"],
    view: { pos: [-0.4, 8.6, 11.2], target: [-0.4, 0.5, -0.5] },
    reset() { init(); X.act("run", { n: "Бодит системийг ажиллуулах", on: false }); X.act("conn", { n: "Холбох / синхрончлох", on: false }); X.act("rev", { n: "Бодит утгыг харуулах", on: false }); PK.forEach((p) => (p.on = 0)); WG.g.visible = false; X.result(null); upd(); },
    onParam(k) {
      if (k === "filt" || k === "lqr" || k === "noise") X.step(1);
      if (k === "recal" && X.p.recal) X.step(3);
      upd();
    },
    onAction(k) {
      if (k === "conn") { conn = true; const z = sample(); TWs.x = z.lvl; TWs.P = (+X.p.noise / 100 * z.lvl) ** 2 + 1; TWs.ex = z.lvl; TWs.ma = [z.lvl]; TWs.lt = t; X.act("conn", { n: "Дахин синхрончлох", on: true }); X.step(0); X.note(`Ихэр холбогдлоо: овоолго ${nf(z.lvl, 1)} кт (Δt = ${X.p.dts} с, τ = ${X.p.lat} с, алдагдал ${X.p.loss} %)`); }
      else if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Бодит системийг ажиллуулах", on: run }); if (run && !conn) X.note("Ихэр холбогдоогүй — өгөгдөл ихэрт хүрэхгүй", true); }
      else if (k === "fc") { if (!conn) { X.note("Эхлээд ихрийг холбо", true); return; } forecast(+X.p.H, true); X.note(`Таамаг: ${X.p.H} ц дараа овоолго ${nf(fcs[fcs.length - 1].m, 1)} кт, бүтээмж ${nf(feedTw() * 12, 2)} кт/ээлж — хугацаа болоход бодиттой харьцуулна`); X.setParam("cv", "mass"); plotChart(); }
      else if (k === "cal") { if (recal()) { X.step(3); X.note(`Дахин тохируулав: хурдны коэф. ${nf(TWs.sf, 3)}, бутлуурын чадал ${nf(TWs.cr, 2)} кт/ц (сүүлийн 6 ц-ийн GNSS ба жинлүүрээр)`); } else X.note("Тохируулах өгөгдөл хангалтгүй (≥ 6 ц урсгал хэрэгтэй)", true); }
      else if (k === "inj") { const fk = X.p.fault; if (fk === "none") { X.note("Гэмтлийн төрлийг сонго", true); return; } fault = { k: fk, t0: t, a: 0.8 + 0.4 * r() }; fdet = null; ffail = null; X.note(`Гэмтэл оруулав (нуугдмал хугацаанд хөгжинө): ${TFAULT[fk]}`); X.step(4); }
      else if (k === "wi") { if (!conn) { X.note("Ихэр холбогдоогүй", true); return; } wi = whatIf(); WG.g.visible = true; WG.t = 2.5; X.step(5); X.note(`What-if «${TWI[wi.opt]}» (24 ц, ихэр дээр): Δ бүтээмж ${nfs(wi.dP, 2)} кт/ээлж, Δ зардал ${nfs(wi.dC / 1000, 1)} мян.$/ээлж` + (wi.fail ? " — үндсэн хувилбарт RUL < 24 ц: эвдрэл орно" : "")); }
      else if (k === "app") { const o = X.p.wi; if (!wi || wi.opt !== o) { X.note("Эхлээд энэ хувилбарыг ихэр дээр турш (What-if) — дараа нь хэрэгжүүл", true); return; }
        if (o === "truck") { P0.N = Math.min(8, P0.N + 1); X.note(`Самосвал нэмэв: ${P0.N} машин`); } else if (o === "blend") { P0.crf *= 1.06; TWs.cr *= 1.06; X.note("Хольцыг өөрчлөв: бутлалт +6 %"); } else { down = Math.max(down, 6); TWs.down = 6; if (fault && (fault.k === "brg" || fault.k === "pump" || fault.k === "eng")) { fault = null; X.note("Төлөвлөгөөт засвар: гэмтлийг эвдрэлээс өмнө арилгав (6 ц зогсолт)"); } else X.note("Төлөвлөгөөт засвар: 6 ц зогсолт"); P0.sf[0] = Math.max(P0.sf[0], P0.sf[1]); P0.cost += 40000; }
        decision = o; wi = null; X.step(5); }
      else if (k === "rec") record();
      else if (k === "rev") { revealed = !revealed; X.act("rev", { n: revealed ? "Бодит утгыг нуух" : "Бодит утгыг харуулах", on: revealed }); plotChart(); }
    },
    tick(dt) {
      if (run) {
        const dh = dt * SPD, dts = +X.p.dts / 3600, lat = +X.p.lat / 3600, ns = 0.0025; let k = 0;
        for (let h = 0; h < dh - 1e-9; h += ns) { const st = Math.min(ns, dh - h); physics(st); t += st;
          while (nextS <= t && k++ < 400) { const z = sample(); z.ts = nextS; nextS += dts; sent++; if (r() < +X.p.loss / 100) { lost++; spawnPk(true); } else { q.push({ at: z.ts + lat, z }); spawnPk(false); } } }
        TWs.down = Math.max(0, (TWs.down || 0) - dh);
        if (conn) { q.sort((a, b) => a.at - b.at); while (q.length && q[0].at <= t) receive(q.shift().z); } else q.length = 0;
        // таамгийн хугацаа болсон эсэх (1 ц тутам автомат гулсах таамаг)
        if (conn && (!fcs.length || t - fcs[fcs.length - 1].t0 >= 1)) forecast(+X.p.H, false);
        fcs.forEach((f) => { if (f.done || t < f.t0 + f.H) return; f.done = true; const act = P0.prod - f.prod0, e = act > 0 ? (f.prod - act) / act * 100 : 0; mat.push({ t, e }); if (mat.length > 200) mat.shift();
          if (f.manual) { X.row([+t.toFixed(1), +(act / f.H * 12).toFixed(2), +(f.prod / f.H * 12).toFixed(2), +e.toFixed(1), +TWs.x.toFixed(1), alarm ? "⚠ " + alarm.ch : "хэвийн", rul()?.h != null ? +rul().h.toFixed(1) : "—"]); X.step(2); X.note(`Таамаг боловсорлоо: бодит ${nf(act / f.H * 12, 2)} / ихэр ${nf(f.prod / f.H * 12, 2)} кт/ээлж → алдаа ${nfs(e, 1)} %`, Math.abs(e) > 10); } });
        if (fcs.length > 80) fcs = fcs.filter((f) => !f.done || f.manual).slice(-60);
        if (X.p.recal && conn && t - (TWs.lcal || 0) >= 6) { TWs.lcal = t; recal(); }
        if (gC(dt)) plotChart(); if (gB(dt)) drawBoard();
      }
      // пакетууд
      PK.forEach((p, i) => { if (!p.on) { _m4.makeScale(0, 0, 0); pk.setMatrixAt(i, _m4); return; } p.u += dt * 0.9; const a = sw(RM, p.s), b = sw(TW, p.s);
        if (p.lost && p.u > 0.45) { p.y -= dt * 2.5; } const u = p.lost ? Math.min(p.u, 0.45) : p.u; _p.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * 1.4 + (p.lost ? p.y : 0), lerp(a[2], b[2], u));
        _m4.makeScale(1, 1, 1); _m4.setPosition(_p); pk.setMatrixAt(i, _m4); pk.setColorAt(i, p.lost ? cLost : cOK); if (p.u >= 1 || p.y < -2) p.on = 0; });
      pk.instanceMatrix.needsUpdate = true; if (pk.instanceColor) pk.instanceColor.needsUpdate = true;
      // самосвалууд: бодит (жинхэнэ хурд), ихэр (өөрийн параметрээр, мэдээлэл ирэхэд), what-if сүнс (хурдан)
      const ph = (I.ph = (I.ph || 0) + dt * (run ? 0.35 : 0)), tw = (I.pt = (I.pt || 0) + dt * (run && conn ? 0.35 : 0));
      const place = (M, n, base, sf, fast) => M.trucks.forEach((tr, k) => { tr.g.visible = k < n; if (k >= n) return; const a = (base * (sf[k] ?? sf) * (fast || 1) + k / n) * TAU, x = 1.95 * Math.cos(a), z = 0.95 * Math.sin(a); tr.g.position.set(x, 0.02, z); tr.g.rotation.y = -a - Math.PI / 2 * (1); tr.load.visible = Math.sin(a) > 0; });
      place(RM, P0.N, ph, P0.sf); place(TW, P0.N, tw, TWs.sf);
      RM.stock.scale.set(0.35 * (P0.m / 60) ** 0.34 + 0.05, 0.45 * (P0.m / 60) ** 0.34 + 0.03, 0.35 * (P0.m / 60) ** 0.34 + 0.05); const e = Math.max(0, TWs.x); TW.stock.scale.set(0.35 * (e / 60) ** 0.34 + 0.05, 0.45 * (e / 60) ** 0.34 + 0.03, 0.35 * (e / 60) ** 0.34 + 0.05);
      RM.water.scale.set(1 + (P0.vib - 4) * 0.12, 1, 1 + (P0.vib - 4) * 0.12); RM.cr.rotation.y = down > 0 ? 0 : Math.sin(ph * 40) * 0.01;
      const blink = Math.sin(performance.now() / 120) > 0; RM.sensors.forEach((s, i) => (s.material = !run ? mOff : (i === 0 && P0.temp > 80) || (i === 3 && P0.vib > 8) ? (blink ? mBad : mOff) : blink ? mOK : mOff));
      TW.sensors.forEach((s, i) => (s.material = alarm && ((alarm.ch === "temp" && i === 0) || (alarm.ch === "vib" && i === 3) || (alarm.ch === "feed" && i === 4) || (alarm.ch === "inno" && i === 1)) ? mBad : mHolo));
      if (WG.g.visible) { WG.t -= dt; place(WG, Math.min(8, P0.N + (X.p.wi === "truck" ? 1 : 0)), ph, TWs.sf, 6); if (WG.t <= 0) WG.g.visible = false; }
    },
    read() {
      const R = rul(), mp = mape(), age = lastRx == null ? null : (t - lastRx) * 3600 + (conn ? 0 : 0), bias = mat.length ? mat.slice(-20).reduce((a, e) => a + e.e, 0) / Math.min(20, mat.length) : null;
      return [["Холболт", conn ? "синхрон" : "салсан"], ["Хугацаа", nf(t, 1), "ц"], ["Өгөгдлийн шинэлэг (нас)", age == null ? "—" : nf(age, 0), "с"], ["Алдагдсан пакет", `${lost} / ${sent} (${sent ? nf(lost / sent * 100, 1) : "0"} %)`],
        ["Овоолго: үнэлгээ ± σ", `${nf(TWs.x, 1)} ± ${nf(Math.sqrt(TWs.P), 2)}`, "кт"], ["Таамгийн MAPE / хазайлт", `${mp == null ? "—" : nf(mp, 1)} / ${bias == null ? "—" : nfs(bias, 1)}`, "%"],
        ["Ихрийн параметр: хурдны коэф.", nf(TWs.sf, 3)], ["Ихрийн бутлуурын чадал", nf(TWs.cr, 2), "кт/ц"], ["Ихрийн бүтээмж (таамаг)", nf(feedTw() * 12, 2), "кт/ээлж"],
        ["Үлдэгдлийн z (суваг)", `${nf(TWs.z || 0, 2)} (${TWs.zc || "—"})`], ["Илэрсэн гажиг", alarm ? ({ feed: "тэжээлийн уналт", temp: "холхивчийн халалт", vib: "насосны чичиргээ", inno: "массын балансын зөрүү" })[alarm.ch] : "—"],
        ["Тэргүүлэх хугацаа (эвдрэлээс өмнө)", fdet != null && ffail != null ? nf(ffail - fdet, 1) + " ц" : fdet != null ? "илэрсэн, эвдрэл гараагүй" : "—"], ["RUL", R?.h != null ? nf(R.h, 1) : "—", "ц"],
        ["What-if Δ бүтээмж / Δ зардал", wi ? `${nfs(wi.dP, 2)} кт / ${nfs(wi.dC / 1000, 1)} мян.$` : "—", "ээлжид"]];
    },
    busy: () => run,
    snap: () => ({ t, P0, TWs: Object.assign({}, TWs, { zr: [] }), conn, fault, fdet, ffail, lost, sent, mat: mat.slice(-40), hist: { raw: hist.raw.slice(-200), est: hist.est.slice(-200), tru: hist.tru.slice(-200), res: hist.res.slice(-200), deg: hist.deg.slice(-200) }, down, run }),
    load(s) {
      if (!s) return; init(); t = +s.t || 0; nextS = t; Object.assign(P0, s.P0 || {}); Object.assign(TWs, s.TWs || {}); TWs.zr = []; TWs.ma = []; conn = !!s.conn; fault = s.fault || null; fdet = s.fdet ?? null; ffail = s.ffail ?? null; lost = +s.lost || 0; sent = +s.sent || 0; mat = s.mat || []; down = +s.down || 0;
      if (s.hist) Object.assign(hist, s.hist); run = !!s.run; X.act("run", { n: run ? "Зогсоох" : "Бодит системийг ажиллуулах", on: run }); X.act("conn", { n: conn ? "Дахин синхрончлох" : "Холбох / синхрончлох", on: conn }); upd();
    },
    dispose() { kill(RM.g); kill(TW.g); kill(WG.g); kill(pk); MATS.forEach((m) => m.dispose?.()); CONE.dispose(); },
  };
  function spawnPk(lostP) { const p = PK.find((x) => !x.on); if (!p) return; p.on = 1; p.u = 0; p.s = (r() * 5) | 0; p.lost = lostP; p.y = 0; }
  init();
  return I;
};

/* ======================= бүртгэл ======================= */
L.sim("mug", (X, mode, sub) => (SIM[mode] || SIM.stope)(X, sub));
L.sim("mplan", (X, mode, sub) => (PL[mode] || PL.pit || SIM.stope)(X, sub));
})();
