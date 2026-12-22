/* surgalt.mn — лабораторийн хөдөлгүүр «oilp»: газрын тосны боловсруулалтын технологи (их сургуулийн бакалавр, үйлдвэрийн дадлагын түвшин).
   Сургалтын тохиргоо: Алтанширээ маягийн 1.5 сая т/жил НБҮ, Тамсагийн сав газрын парафинлаг тос ба импортын тос.
   phys    — зуурамтгай чанар–температур (ASTM D445 капилляр, D341 Уолтер), Refutas холимог, SARA ба CII, WAT (DSC / CPM)
   vdu     — вакуум нэрлэг: зуух → flash бүс, эжекторын систем (хөргөх ус, хөдөлгөх уур, хийн ачаалал), уураар h.c. хэсгийн даралт,
             угаах бүсийн норголт ба коксжилт, VGO-ийн таслах цэг ↔ Ni+V, CCR (FCC-ийн тэжээлийн шаардлага)
   preheat — түүхий тос халаах сүлжээ: пинчийн асуудлын хүснэгт, композит ба их композит муруй, ΔTmin ↔ TAC (Бат томьёо),
             6 солилцуурын ε-NTU сүлжээ, Эберт–Панчалын бохирдол, CIT ба зуухны ачаалал, цэвэрлэгээний хуваарь
   fcc     — каталитик крекинг: 4 бүлгийн райзерийн кинетик, райзер–регенераторын дулааны тэнцэл (C/O, T_reg), коксын бүрэлдэхүүн,
             бүрэн/хагас шаталт, катализаторын хөргөгч, тэнцвэрт катализаторын нас, метал, MAT идэвх, нөхөлт
   treat   — Мерокс (шүлтээр меркаптан ялгах, CoPc исэлдүүлэх, докторын сорил D4952, RSH D3227), Клаусын SRU (дулааны шат +
             2–3 конвертер, адиабат тэнцвэр, H₂S/SO₂ = 2, хүхрийн шүүдэр цэг, авалт, шатаагчийн SO₂)
   fuel    — АИ-92/95 ба дизелийн холих шугаман програмчлал (октаны холих утга, Chevron RVP индекс, Ху–Бернс CFPP),
             тосолгооны тос: зуурамтгайн индекс ASTM D2270, VI сайжруулагч, SAE J300 зэрэглэл (CCS, KV100)
   ctrl    — нэрэх баганын LV/DV бүтэц (тавагт загвар → K, RGA, нөхцөлийн тоо, PI харилцан нөлөө), агаарын конденсаторт
             даралтын удирдлага (−35…+35 °C), √ΔP урсгал ба радар түвшний алдаа, дохиоллын менежмент (ISA 18.2, EEMUA 191)
   petchem — уурын пиролизийн ороомог (Аррениус, COT, уур/НС, хатуулаг P/E, кокс → TMT, ажлын хугацаа), хийн фазын
             Циглер–Натта полиэтилен (Майо — H₂/C₂ → Mw, MFI; комономер → нягт; бүтээмж, наалдах температур, MWD)
   env     — API 421 тос ялгагч (Стокс, F хүчин зүйл), халаах зуухны SO₂/NOx (3 % O₂-д шилжүүлэх), бамбарын цацраг (API 521),
             эрчим хүчний эрчмийн индекс (EII)
   twin    — НБҮ-ийн дижитал ихэр: 2 тос → CDU → VDU → цэвэршүүлэлт → FCC → холих → савны парк; бүтээгдэхүүний тэнцэл,
             crack spread, GRM, LP төлөвлөлт (сүүдрийн үнэ), 30 хоногийн савны үлдэгдэл (галт тэрэг, эрэлт — seed)
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; үйлдвэрийн тоног төхөөрөмжийг масштабтай диорамаар, тооцоог SI ба
   үйлдвэрийн нэгжээр. Санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална); кадр бүрд геометр, материал үүсгэхгүй. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RG = 8.314;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)).replace("-", "−"); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ").replace("-", "−") : "—";
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const gate = (hz = 8) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// f(a), f(b) эсрэг тэмдэгтэй үед язгуур (хуваах арга)
function bisect(f, a, b, n = 60) { let fa = f(a); for (let i = 0; i < n; i++) { const m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
const pick1 = (v, list, d) => list.includes(v) ? v : d;
// шугаман программчлал: max c·x, мөр {a, op: "<=" | ">=" | "=", b}, x ≥ 0 — Big-M симплекс (жижиг нягт бодлого).
// Буцаана {ok, x, z, dual[мөр] (≤ мөрийн сүүдрийн үнэ)}
function lp(c, rows, BM = 1e6) {
  const n = c.length, R = rows.map((r) => r.b < 0 ? { a: r.a.map((v) => -v), op: r.op === "<=" ? ">=" : r.op === ">=" ? "<=" : "=", b: -r.b } : r), m = R.length;
  let ns = 0, na = 0; R.forEach((r) => { if (r.op !== "=") ns++; if (r.op !== "<=") na++; });
  const W = n + ns + na + 1, tab = Array.from({ length: m + 1 }, () => new Float64Array(W)), basis = new Int32Array(m), sc = new Int32Array(m).fill(-1), art = new Set();
  let si = n, ai = n + ns;
  R.forEach((r, i) => { for (let j = 0; j < n; j++) tab[i][j] = r.a[j] || 0; tab[i][W - 1] = r.b;
    if (r.op === "<=") { sc[i] = si; tab[i][si] = 1; basis[i] = si++; } else { if (r.op === ">=") { sc[i] = si; tab[i][si++] = -1; } tab[i][ai] = 1; art.add(ai); basis[i] = ai++; } });
  const z = tab[m]; for (let j = 0; j < n; j++) z[j] = -c[j]; for (const a of art) z[a] = BM;
  for (let i = 0; i < m; i++) if (art.has(basis[i])) for (let j = 0; j < W; j++) z[j] -= BM * tab[i][j];
  for (let it = 0; it < 300; it++) {
    let pc = -1, mn = -1e-9; for (let j = 0; j < W - 1; j++) if (z[j] < mn) { mn = z[j]; pc = j; }
    if (pc < 0) break;
    let pr = -1, best = Infinity; for (let i = 0; i < m; i++) { const v = tab[i][pc]; if (v > 1e-11) { const q = tab[i][W - 1] / v; if (q < best - 1e-12) { best = q; pr = i; } } }
    if (pr < 0) return { ok: false, x: new Float64Array(n), z: NaN, dual: [] };
    const pv = tab[pr][pc]; for (let j = 0; j < W; j++) tab[pr][j] /= pv;
    for (let i = 0; i <= m; i++) if (i !== pr) { const f = tab[i][pc]; if (f) for (let j = 0; j < W; j++) tab[i][j] -= f * tab[pr][j]; }
    basis[pr] = pc;
  }
  const x = new Float64Array(n); let bad = false;
  for (let i = 0; i < m; i++) { if (basis[i] < n) x[basis[i]] = tab[i][W - 1]; else if (art.has(basis[i]) && tab[i][W - 1] > 1e-6) bad = true; }
  const dual = R.map((r, i) => r.op === "<=" && sc[i] >= 0 ? z[sc[i]] : 0);
  return { ok: !bad, x, z: c.reduce((s, v, j) => s + v * x[j], 0), dual };
}

/* ---------- 2D канвас (HMI, самбар) ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
// txt — өргөнд багтаана (≥ 16 px; багтахгүй бол «…»-аар таслана)
function txt(c, s, x, y, o = {}) {
  s = String(s); let px = o.px || 20; c.font = F(px, o.w); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle";
  if (o.max) { while (px > 16 && c.measureText(s).width > o.max) { px--; c.font = F(px, o.w); } while (s.length > 2 && c.measureText(s).width > o.max) s = s.slice(0, -2) + "…"; }
  c.fillStyle = o.c || "#e2e8f0"; c.fillText(s, x, y);
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function hbar(c, x, y, w, h, f, col, bg = "#1e293b") { c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, w * clamp(fin(f), 0, 1), h); }
// trend — HMI жижиг тренд: arr = [[x, y], …]
function trend(c, x, y, w, h, arr, xlo, xhi, ylo, yhi, col, lw = 3) {
  if (!arr || arr.length < 2) return; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  arr.forEach(([a, b], i) => { const px = x + (a - xlo) / ((xhi - xlo) || 1) * w, py = y + h - (b - ylo) / ((yhi - ylo) || 1) * h; i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); c.restore();
}
function panelBg(c, W, H, title, sub) {
  c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = "#1e3a5f"; c.fillRect(0, 0, W, 52);
  txt(c, title, 18, 27, { px: 26, c: "#f8fafc", max: W - 36 - (sub ? 300 : 0) }); if (sub) txt(c, sub, W - 18, 27, { px: 20, a: "right", c: "#93c5fd", max: 290 });
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _v2 = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3(1, 1, 1) : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
// own — тусдаа (хуваалцаагүй) материал: өнгө/гэрлийг өөрчилж болно
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0.1 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
}
function addTo(X, o, x = 0, y = 0, z = 0, parent) { o.position.set(x, y, z); (parent || X.g).add(o); return o; }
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
// segG — a→b цилиндр геометр
function segG(a, b, r, seg = 10) {
  _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _v.length() || 1e-3; const g = new T.CylinderGeometry(r, r, len, seg, 1, true);
  _q.setFromUnitVectors(UPV, _v.normalize()); _m4.compose(_v2.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q, _s.set(1, 1, 1)); g.applyMatrix4(_m4); return g;
}
// pipeRun — шулуун хэсэг + тохой бүхий хоолой (нэг draw call)
function pipeRun(X, pts, r = 0.06, c = "#8b95a1", parent) {
  const gs = []; for (let i = 1; i < pts.length; i++) gs.push(segG(pts[i - 1], pts[i], r));
  for (let i = 1; i < pts.length - 1; i++) { const s = new T.SphereGeometry(r * 1.12, 10, 6); s.translate(...pts[i]); gs.push(s); }
  const m = new T.Mesh(mergeG(gs), typeof c === "string" ? X.mat(c, { m: 0.55, r: 0.4 }) : c); (parent || X.g).add(m); return m;
}
// tower — баганын бүрхүүл: prof [[r, y], …] (доороос дээш), тавцан ба шат
function tower(X, prof, c = "#cfd5dc", o = {}) {
  const g = new T.Group(), sh = X.lathe(prof, c, { r: 0.45, m: 0.35, seg: 32 }); g.add(sh);
  const top = prof[prof.length - 1][1], gs = [], ladder = [];
  for (let y = o.pl0 || 1.4; y < top - 0.4; y += o.pls || 1.6) { let r = 0; for (const [pr, py] of prof) if (py <= y + 0.05) r = pr; const t = new T.TorusGeometry(r + 0.18, 0.05, 4, 24); t.rotateX(Math.PI / 2); t.translate(0, y, 0); gs.push(t); }
  if (gs.length) g.add(new T.Mesh(mergeG(gs), X.mat("#facc15", { r: 0.6 })));
  let rmax = 0; for (const [pr] of prof) rmax = Math.max(rmax, pr);
  ladder.push(segG([rmax + 0.12, 0.2, 0.18], [rmax + 0.12, top - 0.3, 0.18], 0.02, 5), segG([rmax + 0.12, 0.2, -0.18], [rmax + 0.12, top - 0.3, -0.18], 0.02, 5));
  g.add(new T.Mesh(mergeG(ladder), X.mat("#facc15", { r: 0.6 })));
  return { g, shell: sh, top };
}
// hdrum — хэвтээ сав (эллипс таглаатай), x тэнхлэгийн дагуу, суурийн төв (0, r, 0)
function hdrum(X, r, len, c = "#d1d5db", o = {}) {
  const pts = [[0, -len / 2 - r * 0.5]]; for (let k = 1; k <= 6; k++) { const a = k / 6 * Math.PI / 2; pts.push([r * Math.sin(a), -len / 2 - r * 0.5 * Math.cos(a)]); }
  pts.push([r, len / 2]); for (let k = 1; k <= 6; k++) { const a = k / 6 * Math.PI / 2; pts.push([r * Math.cos(a), len / 2 + r * 0.5 * Math.sin(a)]); }
  const m = X.lathe(pts, o.mat || c, { r: 0.45, m: 0.3, seg: 28 }); m.rotation.z = Math.PI / 2; const g = new T.Group(); m.position.y = r; g.add(m);
  if (o.saddles !== false) [-len * 0.32, len * 0.32].forEach((x) => { const s = X.box(0.18, r * 0.75, r * 1.5, "#6b7280"); s.position.x = x; g.add(s); });
  return { g, mesh: m };
}
// tank — тасалсан хананы (cutaway) босоо сав, дотор шингэн: set(0..1)
function tank(X, r, h, c = "#e5e7eb", liq = "#3b2f1e", o = {}) {
  const g = new T.Group(), ph = o.cut ? 0.9 : 0, pl = o.cut ? TAU - 1.8 : TAU;
  const shell = new T.Mesh(new T.LatheGeometry([[r, 0], [r, h], [r * 0.15, h + r * 0.22], [0.001, h + r * 0.24]].map(([a, b]) => new T.Vector2(a, b)), 28, ph, pl), X.mat(c, { r: 0.5, m: 0.25, side: 2 })); g.add(shell);
  const lm = own(X, liq, { r: 0.25, m: 0.05 }), lq = new T.Mesh(new T.CylinderGeometry(r * 0.97, r * 0.97, 1, 24), lm); lq.geometry.translate(0, 0.5, 0); lq.scale.y = 0.01; g.add(lq);
  const ring = X.cyl(r + 0.04, r + 0.04, 0.05, "#64748b"); g.add(ring);
  return { g, liq: lq, lmat: lm, h, set(f) { lq.scale.y = Math.max(0.01, clamp(fin(f), 0, 1) * h * 0.98); } };
}
// hx — хоолой-бүрхүүлт дулаан солилцуур (TEMA AES маягийн), x тэнхлэгийн дагуу; shell материал нь тусдаа (өнгө өөрчилнө)
function hx(X, len = 2.2, r = 0.32) {
  const g = new T.Group(), sm = own(X, "#9ca3af", { m: 0.5, r: 0.4 });
  const sh = new T.Mesh(new T.CylinderGeometry(r, r, len, 22), sm); sh.rotation.z = Math.PI / 2; sh.position.y = r + 0.25; g.add(sh);
  const ch = X.cyl(r * 1.12, r * 1.12, 0.38, "#64748b", { m: 0.5 }); ch.rotation.z = Math.PI / 2; ch.position.set(-len / 2 - 0.19, r + 0.25, 0); g.add(ch);
  const cv = X.cyl(r * 1.05, r * 1.05, 0.12, "#475569", { m: 0.5 }); cv.rotation.z = Math.PI / 2; cv.position.set(len / 2 + 0.06, r + 0.25, 0); g.add(cv);
  [-len * 0.3, len * 0.3].forEach((x) => { const s = X.box(0.16, 0.3, r * 1.6, "#4b5563"); s.position.x = x; g.add(s); const nz = X.cyl(0.07, 0.07, 0.25, "#6b7280"); nz.position.set(x * 0.8, 2 * r + 0.2, 0); g.add(nz); });
  return { g, shell: sh, smat: sm };
}
// flowPts — замын (polyline) дагуу урсах бөөмс: paths [[[x,y,z],…],…]; v[k] — замын хурд (дм/с), on[k]
function flowPts(X, paths, n, hex, size = 0.09, parent) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  const mt = new T.PointsMaterial({ color: X.col(hex), size, transparent: true, opacity: 0.95, depthWrite: false });
  const pts = new T.Points(geo, mt); pts.frustumCulled = false; pts.renderOrder = 4; (parent || X.g).add(pts);
  const P = paths.map((p) => { const Ls = [0]; for (let i = 1; i < p.length; i++) Ls.push(Ls[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2])); return { p, Ls, len: Ls[Ls.length - 1] || 1 }; });
  const s = new Float32Array(n), pi = new Uint8Array(n); for (let i = 0; i < n; i++) { pi[i] = i % P.length; s[i] = ((i * 0.6180339) % 1); }
  const F = { pts, mt, v: P.map(() => 1), on: P.map(() => true), update(dt) {
    for (let i = 0; i < n; i++) {
      const k = pi[i], q = P[k]; if (!F.on[k]) { pos[i * 3 + 1] = -50; continue; }
      s[i] = (s[i] + dt * F.v[k] / q.len) % 1; const d = s[i] * q.len; let j = 1; while (j < q.Ls.length - 1 && q.Ls[j] < d) j++;
      const a = q.p[j - 1], b = q.p[j], t = (d - q.Ls[j - 1]) / ((q.Ls[j] - q.Ls[j - 1]) || 1);
      pos[i * 3] = lerp(a[0], b[0], t); pos[i * 3 + 1] = lerp(a[1], b[1], t); pos[i * 3 + 2] = lerp(a[2], b[2], t);
    }
    geo.attributes.position.needsUpdate = true; } };
  return F;
}
// puffs — утаа/уур (Points): update(dt, хүч 0..1, салхи дм/с)
function puffs(X, x0, y0, z0, n, hex = "#9ca3af", size = 0.5) {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3), age = new Float32Array(n); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  const mt = new T.PointsMaterial({ color: X.col(hex), size, transparent: true, opacity: 0.35, depthWrite: false });
  const pts = new T.Points(geo, mt); pts.frustumCulled = false; X.g.add(pts); for (let i = 0; i < n; i++) { age[i] = i / n * 4; pos[i * 3 + 1] = -50; }
  return { pts, mt, x0, y0, z0, update(dt, k = 1, wind = 0.4) {
    for (let i = 0; i < n; i++) { age[i] += dt; if (age[i] > 4) { age[i] -= 4; } const a = age[i], on = (i / n) < k;
      pos[i * 3] = this.x0 + a * wind + Math.sin(i * 7.1 + a) * 0.08 * a; pos[i * 3 + 1] = on ? this.y0 + a * 0.55 : -50; pos[i * 3 + 2] = this.z0 + Math.cos(i * 3.3 + a) * 0.08 * a; }
    geo.attributes.position.needsUpdate = true; } };
}
// flame — дөл (нэмэлт холилттой конусууд): set(0..1), update(t)
function flame(X, r = 0.25, h = 1.2, parent) {
  const g = new T.Group(), mo = new T.MeshBasicMaterial({ color: X.col("#ff8a2a"), transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const mi = new T.MeshBasicMaterial({ color: X.col("#ffe08a"), transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const o = new T.Mesh(new T.ConeGeometry(r, h, 16, 1, true), mo), i = new T.Mesh(new T.ConeGeometry(r * 0.5, h * 0.55, 14, 1, true), mi);
  o.position.y = h / 2; i.position.y = h * 0.27; g.add(o, i); (parent || X.g).add(g); let lv = 1;
  return { g, set(v) { lv = clamp(fin(v), 0, 1.6); g.visible = lv > 0.02; }, update(t) { const f = lv * (0.9 + 0.07 * Math.sin(t * 21) + 0.05 * Math.sin(t * 33)); g.scale.set(Math.max(0.01, lv * 0.9 + 0.1), Math.max(0.01, f), Math.max(0.01, lv * 0.9 + 0.1)); } };
}
// hmi — тавцан дээрх удирдлагын дэлгэц (X.screen, 1024 px): {g, scr, draw(fn)}
function hmi(X, w, h, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 1024, bg: "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.1, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, (o.y0 ?? 0.5) - 0.08, -0.06); g.add(back);
  scr.mesh.position.set(0, (o.y0 ?? 0.5) + h / 2, 0); g.add(scr.mesh);
  const leg = X.box(0.12, (o.y0 ?? 0.5), 0.12, "#334155"); leg.position.z = -0.08; g.add(leg); const ft = X.box(Math.min(1.4, w * 0.4), 0.05, 0.6, "#334155"); ft.position.z = -0.08; g.add(ft);
  return { g, scr, draw(fn) { scr.set(fn); } };
}
// slab — бетон суурь ба шар хашлагын зураас
function slab(X, w, d, x = 0, z = 0, c = "#a3a8ae") { const s = X.box(w, 0.05, d, c, { r: 0.9 }); s.position.set(x, 0, z); X.g.add(s); return s; }
// өнгөний шатлал: pal(X, ["#..",…]) → t ∈ [0,1] → THREE.Color (дахин ашиглагдана — хуулахгүй бол бүү өөрчил)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];
const okb = (b) => b ? "✔" : "✘";

const M = {};

/* ======================= phys — зуурамтгай чанар (D445/D341), Refutas, SARA/CII, WAT ======================= */
M.phys = (X) => {
  const P = X.p;
  // сургалтын дээжүүд: ν50, ν100 (мм²/с, Ньютоны муж), парафины масс хувь w, парафины хайлах T_m (K), SARA (S, Ar, R, As), ρ15
  const SMP = {
    tams: { n: "Тамсаг — парафинлаг хөнгөн тос", v50: 6.2, v100: 2.7, w: 0.24, Tm: 340, sara: [63, 19, 15, 3], rho: 838 },
    zuun: { n: "Зүүнбаян — парафин-нафтений тос", v50: 14.5, v100: 5.2, w: 0.16, Tm: 336, sara: [55, 25, 16, 4], rho: 862 },
    arom: { n: "Импортын дунд тос (сургалтын)", v50: 9.0, v100: 3.6, w: 0.05, Tm: 330, sara: [38, 36, 21, 5], rho: 871 },
    heavy: { n: "Хүнд асфальтлаг тос", v50: 180, v100: 32, w: 0.03, Tm: 335, sara: [24, 38, 28, 10], rho: 948 },
  };
  const VIS = { "0C": 0.003, "1": 0.01, "1C": 0.03, "2": 0.1, "2C": 0.3, "3": 1.0 }, DHR = 7370, TSPEC = 30, NUSPEC = 40;
  const W = (v) => Math.log10(Math.log10(v + 0.7)), lT = (t) => Math.log10(t + 273.15);
  const VBN = (v) => 14.534 * Math.log(Math.log(v + 0.8)) + 10.975, iVBN = (b) => Math.exp(Math.exp((b - 10.975) / 14.534)) - 0.8;
  const xsat = (t, s) => Math.exp(-DHR * (1 / (t + 273.15) - 1 / s.Tm));
  const watOf = (w, s) => 1 / (1 / s.Tm - Math.log(Math.max(w, 1e-6)) / DHR) - 273.15;
  const wal = (s) => { const B = (W(s.v50) - W(s.v100)) / (lT(100) - lT(50)); return { A: W(s.v50) + B * lT(50), B }; };
  const nuN = (s, t) => { const k = wal(s); return Math.pow(10, Math.pow(10, k.A - k.B * lT(t))) - 0.7; };
  const phiS = (s, t, w = s.w) => Math.max(0, w - xsat(t, s));
  const nuApp = (s, t, w = s.w) => nuN(s, t) * Math.pow(1 + 40 * phiS(s, t, w), 2);
  const nuDil = (t) => 0.95 * Math.exp(-0.012 * (t - 20));
  const smp = () => SMP[P.smp] || SMP.tams;

  /* ---- 3D: лабораторийн ширээ ---- */
  slab(X, 15.6, 6.6, 0, 0, "#cbd5e1");
  const bath = X.vessel("beaker", { r: 1.0, h: 3.6, level: 0.88, color: "#bfe3ff", op: 0.2 }); X.add(bath.g, -5.6, 0.06, -0.2); X.tag(bath.g, "Тогтмол температурын ванн (±0.02 °C), D445");
  const ub = new T.Group(); X.add(ub, -5.6, 0.3, -0.2); const gl = X.glass();
  [[[0, 0.5, 0], [0, 3.9, 0]], [[0.28, 0.2, 0], [0.28, 3.9, 0]], [[-0.26, 1.0, 0], [-0.26, 3.9, 0]], [[0, 0.5, 0], [0.12, 0.25, 0], [0.28, 0.2, 0]]].forEach((p) => ub.add(X.tube(p, p.length > 2 ? 0.05 : 0.035, gl)));
  [[0, 3.05, 0.12], [0, 2.55, 0.14], [0.28, 0.42, 0.26]].forEach(([x, y, r]) => { const b = X.sphere(r, gl); b.position.set(x, y, 0); ub.add(b); });
  const mk = new T.Mesh(mergeG([2.78, 2.32].map((y) => { const t = new T.TorusGeometry(0.075, 0.012, 4, 16); t.rotateX(Math.PI / 2); t.translate(0, y, 0); return t; })), X.mat("#111827")); ub.add(mk);
  const oilM = own(X, "#3b2a14", { r: 0.3 }), col = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 1, 10), oilM); col.geometry.translate(0, 0.5, 0); col.position.y = 0.5; ub.add(col);
  const res = new T.Mesh(new T.SphereGeometry(0.22, 14, 10), oilM); res.position.set(0.28, 0.4, 0); res.scale.y = 0.6; ub.add(res);
  X.tag(ub, "Уббелоде вискозиметр: E ба F тэмдгийн хооронд урсах хугацаа t, ν = C·t");
  const stir = X.cyl(0.04, 0.04, 1.2, "#9ca3af"); X.add(stir, -6.25, 2.9, 0.35);
  const th = X.device({ w: 1.9, h: 1.2, d: 1.1, screen: { w: 1.5, h: 0.62, y: 0.78, px: 512 }, label: "Термостат / секундомер" }); X.add(th.g, -3.5, 0.05, 1.9, -0.25);
  // SARA багана
  const st = X.stand(5.8); X.add(st.g, -1.2, 0.05, -0.8); const ca = st.clamp(4.2, 1.15);
  const colG = X.cyl(0.16, 0.16, 3.0, gl, { open: true }); colG.position.y = -3.0; ca.add(colG);
  const bandC = ["#f5f0d8", "#f59e0b", "#5b3412"], bandM = bandC.map((c) => own(X, c, { r: 0.35 })), bands = bandM.map((m) => { const b = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 1, 14), m); b.geometry.translate(0, 0.5, 0); b.visible = false; ca.add(b); return b; });
  const silica = X.cyl(0.14, 0.14, 1.6, "#e7e5e4"); silica.position.y = -2.95; ca.add(silica);
  const recv = bandC.map((c, i) => { const v = X.vessel("beaker", { r: 0.27, h: 0.6, level: 0, color: c, op: 0.85 }); X.add(v.g, -0.6 + (i - 1) * 0.72, 0.06, 0.55); return v; });
  const asp = X.vessel("flask", { r: 0.48, h: 1.15, level: 0.55, color: "#e7e5e4", op: 0.55 }); X.add(asp.g, 0.7, 0.06, 0.9);
  const aspM = own(X, "#111111", { r: 0.8 }), aspP = new T.Mesh(new T.CylinderGeometry(0.3, 0.36, 1, 18), aspM); aspP.geometry.translate(0, 0.5, 0); aspP.position.set(0.7, 0.1, 0.9); aspP.scale.y = 0.01; X.g.add(aspP);
  X.tag(colG, "SARA: силикагель/шавар багана — н-гептан (S), толуол (Ar), толуол/метанол (R)"); X.tag(asp.g, "Асфальтен: н-гептанд уусахгүй хэсэг (IP 143)");
  // DSC ба микроскоп
  const dsc = X.device({ w: 2.0, h: 1.1, d: 1.6, screen: { w: 1.4, h: 0.5, y: 0.75, px: 512 }, label: "DSC" }); X.add(dsc.g, 2.4, 0.05, -0.4);
  const lidM = own(X, "#94a3b8", { m: 0.6, r: 0.3, e: "#38bdf8", ei: 0 }), lid = new T.Mesh(new T.CylinderGeometry(0.34, 0.38, 0.3, 24), lidM); lid.position.set(2.4, 1.3, -0.6); X.g.add(lid);
  X.tag(dsc.g, "Дифференциал сканнердах калориметр: хөргөлтийн экзотерм эхлэл = WAT");
  const mic = X.microscope(); X.add(mic.g, 4.6, 0.05, -0.6, -0.3); X.tag(mic.g, "Хөндлөн туйлшруулсан микроскоп (CPM), хөргөх тавцантай");
  const mon = hmi(X, 3.2, 2.0, { y0: 0.55 }); X.add(mon.g, 6.2, 0.05, 1.3, -0.5);
  const cpm = X.overlay({ title: "CPM: хөндлөн туйлшрал", round: true, w: 240, h: 240, hidden: true });

  /* ---- төлөв ---- */
  let seed = 1, r = rng(1), pts = [], fit = null, sara = null, wat = null, dscC = null, blend = null, job = null, lastNu = NaN, lastT = NaN, dirty = true, scrT = 0;
  const g8 = gate(8);
  function meas() {
    const s = smp(), t = +P.T, C = VIS[P.vis] || 0.1, below = t < watOf(s.w, s) - 0.2, nu = nuApp(s, t) * (1 + (below ? 0.03 : 0.001) * r.g()), tf = nu / C;
    const ok = tf >= 200 && tf <= 1000 && !below; lastNu = nu; lastT = tf;
    const prev = pts.filter((p) => p[0] === t && p[3] === P.smp);
    let rep = ""; if (prev.length) { const d = Math.abs(nu - prev[prev.length - 1][1]) / nu * 100; rep = d <= 0.35 ? `давталт ${nf(d, 2)} % ✔` : `давталт ${nf(d, 2)} % > 0.35 % ✘`; }
    if (pts.length < 14) pts.push([t, nu, ok ? 1 : 0, P.smp]); else { pts.shift(); pts.push([t, nu, ok ? 1 : 0, P.smp]); }
    X.row(["ν (D445)", `${t} °C, №${P.vis}, t = ${nf(tf, 1)} с`, +nf(nu, 3), "мм²/с", below ? "WAT-аас доош — Ньютоны бус, хүчингүй" : tf < 200 ? "t < 200 с — жижиг C-тэй вискозиметр" : tf > 1000 ? "t > 1000 с — том C-тэй вискозиметр" : rep || "хүчинтэй"]);
    X.step(0); if (pts.filter((p) => p[2] && p[3] === P.smp).length >= 3) X.step(1);
    if (!ok) X.note(below ? "Ванны T нь WAT-аас доош: парафин тунаж капилляр бөглөрнө" : "Урсах хугацаа 200–1000 с мужаас гарсан (ASTM D446)", true);
    setChart();
  }
  function doFit() {
    const s = smp(), q = pts.filter((p) => p[3] === P.smp), use = q.filter((p) => p[2]);
    if (use.length < 2) { X.note("Хүчинтэй дор хаяж 2 температурын цэг хэрэгтэй", true); return; }
    let sx = 0, sy = 0, sxx = 0, sxy = 0; use.forEach(([t, v]) => { const x = lT(t), y = W(v); sx += x; sy += y; sxx += x * x; sxy += x * y; });
    const n = use.length, b = (n * sxy - sx * sy) / ((n * sxx - sx * sx) || 1e-12), a = (sy - b * sx) / n;
    const p100 = Math.pow(10, Math.pow(10, a + b * lT(100))) - 0.7, tr = nuN(s, 100), e = (p100 - tr) / tr * 100, tmin = Math.min(...use.map((p) => p[0])), tmax = Math.max(...use.map((p) => p[0]));
    fit = { A: a, B: -b, p100, e, n }; X.step(2);
    X.row(["Уолтер (D341)", `${n} цэг, A = ${nf(a, 4)}, B = ${nf(-b, 4)}`, +nf(p100, 3), "мм²/с @100 °C", Math.abs(e) <= 2 ? `алдаа ${nf(e, 1)} % ✔` : `алдаа ${nf(e, 1)} % ✘`]);
    X.result(`<b>Уолтерын шугам:</b> log log(ν + 0.7) = ${nf(a, 4)} − ${nf(-b, 4)}·log T. 100 °C-ийн таамаг ${nf(p100, 2)} мм²/с (лавлах ${nf(tr, 2)}, алдаа ${nf(e, 1)} %). ${tmax - tmin < 25 ? "Температурын муж нарийн — экстраполяцийн алдаа өснө. " : ""}${q.some((p) => !p[2] && p[0] < watOf(s.w, s)) ? "WAT-аас доорх цэгүүдийг хассан нь зөв: D341 нь зөвхөн Ньютоны шингэнд хүчинтэй." : ""}`);
    setChart();
  }
  function doSara() {
    const s = smp(), rec = 97.5 + r() * 1.5, v = s.sara.map((x) => Math.max(0.2, x + 0.4 * r.g())), sm = v.reduce((a, b) => a + b, 0), f = v.map((x) => x / sm * rec);
    const cii = (f[0] + f[3]) / (f[1] + f[2]), cl = cii < 0.7 ? "тогтвортой" : cii <= 0.9 ? "метастабил" : "тогтворгүй (асфальтен тунах эрсдэл)";
    sara = { f, rec, cii, cl }; X.step(3);
    X.row(["SARA + CII", `S ${nf(f[0], 1)} / Ar ${nf(f[1], 1)} / R ${nf(f[2], 1)} / As ${nf(f[3], 1)} %, авалт ${nf(rec, 1)} %`, +nf(cii, 3), "CII", cl]);
    X.result(`<b>Колоидын тогтворжилтын индекс:</b> CII = (S + As)/(Ar + R) = ${nf(cii, 2)} → <b>${cl}</b>. Асфальтенийг резин ба ароматик «уусгадаг»; ${cii > 0.9 ? `парафинлаг тос (S өндөр) хүнд тостой холиход асфальтен тунах тул <b>солилцуур бохирдох</b> эрсдэл өснө${f[3] < 4 ? ` (As ${nf(f[3], 1)} % бага — тунадасны хэмжээ хязгаарлагдмал)` : ""}.` : "энэ тос асфальтенээ тогтвортой барина."}`);
  }
  function dscCurve(s, rate) {
    const rr2 = rng(seed ^ 0x5151), wt = watOf(s.w, s), lag = 0.45 * rate, out = [], sig = 0.003;
    for (let T0 = wt + 15; T0 >= wt - 25; T0 -= 0.25) { const Ts = T0 + lag, ph = Ts < wt ? xsat(Ts, s) * DHR / Math.pow(Ts + 273.15, 2) : 0; out.push([T0, 0.02 + 0.0004 * (T0 - wt) + 0.010 * 200 * ph * rate / 60 * 1000 + sig * rr2.g()]); }
    let n0 = 0, sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of out.slice(0, 24)) { n0++; sx += x; sy += y; sxx += x * x; sxy += x * y; }
    const b = (n0 * sxy - sx * sy) / (n0 * sxx - sx * sx), a = (sy - b * sx) / n0; let on = NaN;
    for (let i = 24; i < out.length - 3; i++) if ([0, 1, 2].every((k) => out[i + k][1] - (a + b * out[i + k][0]) > 5 * sig)) { on = out[i][0]; break; }
    return { pts: out, on };
  }
  function doWat() {
    const s = smp(), wt = watOf(s.w, s);
    if (P.wm === "cpm") { const w2 = Math.round((watOf(s.w - 0.0004, s) - 0.1 + 0.1 * r.g()) * 2) / 2; wat = { m: w2, how: "CPM (1 K/мин)" }; dscC = null; }
    else { dscC = dscCurve(s, +P.rate); wat = { m: dscC.on, how: `DSC (${+P.rate} K/мин)` }; }
    if (!Number.isFinite(wat.m)) { X.note("Экзотермын эхлэл илэрсэнгүй — хөргөлтийн хурдыг өөрчил", true); wat = null; setChart(); return; }
    const e = wat.m - wt; X.step(4);
    X.row(["WAT", wat.how, +nf(wat.m, 1), "°C", Math.abs(e) <= 1.5 ? "нарийвчлал ✔ (±1.5 K)" : `хоцрогдол ${nf(e, 1)} K ✘`]);
    X.result(`<b>Парафин кристаллжих температур:</b> ${wat.how} → ${nf(wat.m, 1)} °C (лавлах ${nf(wt, 1)} °C). ${P.wm === "cpm" ? "CPM нь цөөн кристаллыг ч харуулдаг тул хамгийн мэдрэг." : `DSC-ийн дулааны хоцрогдол ≈ τ·β = ${nf(0.45 * +P.rate, 1)} K ба мэдрэгжүүлэх босго WAT-ыг бууруулж харуулна — хөргөлтийн хурдыг багасга.`} WAT-аас доош тос Ньютоны бус (гель) болж D445/D341 хүчингүй; дамжуулах хоолойн ханан дээр парафин хуримтлагдана.`);
    setChart();
  }
  function doBlend() {
    const s = smp(), f = +P.dil / 100, nc = nuN(s, TSPEC), nb = iVBN((1 - f) * VBN(nc) + f * VBN(nuDil(TSPEC))), wb = s.w * (1 - f), wtb = watOf(wb, s);
    const app = nb * Math.pow(1 + 40 * phiS(s, TSPEC, wb), 2), ok = app <= NUSPEC;
    let fmin = NaN; for (let k = 0; k <= 60; k++) { const ff = k / 100, n2 = iVBN((1 - ff) * VBN(nc) + ff * VBN(nuDil(TSPEC))) * Math.pow(1 + 40 * phiS(s, TSPEC, s.w * (1 - ff)), 2); if (n2 <= NUSPEC) { fmin = ff * 100; break; } }
    blend = { f, nb, app, wtb, ok, fmin }; X.step(5);
    X.row(["Refutas холимог", `конденсат ${nf(f * 100, 0)} %, ${TSPEC} °C`, +nf(app, 2), "мм²/с", `${ok ? "✔" : "✘"} ≤ ${NUSPEC}; WAT ${nf(wtb, 1)} °C`]);
    X.result(`<b>Шингэлэлт (Refutas):</b> VBN = 14.534·ln ln(ν + 0.8) + 10.975 масс хувиар нэмэгдэнэ → ${TSPEC} °C-д ν = ${nf(nb, 2)} мм²/с${app > nb * 1.01 ? `, харин WAT ${nf(wtb, 1)} °C > ${TSPEC} °C тул парафин тунаж бодит зуурамтгай ${nf(app, 1)} мм²/с` : ""}. Шаардлага ν ≤ ${NUSPEC} мм²/с: <b>${ok ? "хангав" : "хангахгүй"}</b>. ${Number.isFinite(fmin) ? `Хамгийн бага конденсат ≈ ${nf(fmin, 0)} %.` : "60 % хүртэл шингэлсэн ч хангахгүй — халаалттай хоолой эсвэл депрессант (PPD) хэрэгтэй."}`);
  }
  function setChart() {
    const s = smp(), v = P.view;
    if (v === "dsc") { X.chartCfg({ x: "T (програм), °C", y: "Дулааны урсгал (экзо +), мВт", type: "line", series: [{ n: "DSC хөргөлт", c: "#e11d48" }], logy: false, lines: wat && Number.isFinite(wat.m) ? [{ x: wat.m, n: "WAT", c: "#2563eb" }] : [] }); if (dscC) X.plotSet(0, dscC.pts.slice().reverse()); return; }
    if (v === "sara") { X.chartCfg({ x: "Бүлэг", y: "масс %", type: "line", series: [{ n: "" }], logy: false, lines: [] }); X.bars(sara ? [["Ханасан", sara.f[0], "#a3a3a3"], ["Ароматик", sara.f[1], "#f59e0b"], ["Резин", sara.f[2], "#7c4a1e"], ["Асфальтен", sara.f[3], "#111827"]] : []); return; }
    X.chartCfg({ x: "T, °C", y: "ν, мм²/с (лог)", type: "both", logy: true, series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Уолтер (D341)", c: "#2563eb" }], lines: [{ x: watOf(s.w, s), n: "WAT", c: "#7c3aed" }] });
    X.plotSet(0, pts.filter((p) => p[3] === P.smp).map((p) => [p[0], p[1]]).sort((a, b) => a[0] - b[0]));
    if (fit) { const out = []; for (let t = 10; t <= 100; t += 5) out.push([t, Math.pow(10, Math.pow(10, fit.A - fit.B * lT(t))) - 0.7]); X.plotSet(1, out); }
  }
  function drawCPM(Tst) {
    const s = smp(), c = cpm.ctx, Wd = cpm.W, ph = phiS(s, Tst), rr2 = rng(seed ^ 0x77); c.fillStyle = "#05060a"; c.fillRect(0, 0, Wd, Wd);
    const n = Math.min(160, Math.round(ph * 900)); c.strokeStyle = "#f8fafc"; c.lineWidth = 2;
    for (let i = 0; i < n; i++) { const x = rr2() * Wd, y = rr2() * Wd, a = rr2() * Math.PI, l = 6 + rr2() * 18; c.beginPath(); c.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); c.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); c.stroke(); }
    c.fillStyle = "#93c5fd"; c.font = F(16); c.fillText(`${nf(Tst, 1)} °C`, 12, 22);
    const sc = mic.slide.ctx; sc.fillStyle = n ? "#d6d3d1" : "#f8fafc"; sc.fillRect(0, 0, 256, 256); mic.slide.refresh();
  }
  function drawScr() {
    const s = smp(), tb = +P.T;
    th.scr.set([`${nf(tb, 2)} °C`, job && job.k === "meas" ? `t = ${nf(job.t / job.dur * lastT, 1)} с` : Number.isFinite(lastT) ? `t = ${nf(lastT, 1)} с` : "t = —"]);
    dsc.scr.set(job && job.k === "wat" ? [`${nf(job.T, 1)} °C`, "хөргөж байна"] : [wat ? `WAT ${nf(wat.m, 1)} °C` : "WAT —", P.wm === "cpm" ? "CPM горим" : `β = ${+P.rate} K/мин`]);
    mon.draw((c, Wd, H) => {
      panelBg(c, Wd, H, "LIMS — газрын тосны шинж", s.n.split(" — ")[0]);
      const rows = [["Дээж", s.n], ["ρ15", `${s.rho} кг/м³`], ["ν (ванн)", Number.isFinite(lastNu) ? `${nf(lastNu, 3)} мм²/с @ ${tb} °C` : "—"],
        ["Уолтер A / B", fit ? `${nf(fit.A, 3)} / ${nf(fit.B, 3)}` : "—"], ["ν100 (таамаг)", fit ? `${nf(fit.p100, 2)} мм²/с` : "—"],
        ["SARA", sara ? sara.f.map((x) => nf(x, 1)).join(" / ") + " %" : "—"], ["CII", sara ? `${nf(sara.cii, 2)} — ${sara.cl.split(" (")[0]}` : "—"],
        ["WAT", wat ? `${nf(wat.m, 1)} °C (${wat.how})` : "—"], [`ν${TSPEC} холимог`, blend ? `${nf(blend.app, 1)} мм²/с ${okb(blend.ok)}` : "—"]];
      rows.forEach(([a, b], i) => { const y = 84 + i * ((H - 100) / rows.length); txt(c, a, 24, y, { px: 22, c: "#93c5fd", max: 260 }); txt(c, b, 300, y, { px: 22, c: "#f8fafc", max: Wd - 320 }); });
    });
  }
  function setScene() {
    const s = smp(); oilM.color.copy(X.col(s.rho > 900 ? "#1c1410" : s.w > 0.15 ? "#6b4a1f" : "#3b2a14"));
    aspP.scale.y = sara ? Math.max(0.01, sara.f[3] * 0.03) : 0.01;
    recv.forEach((v, i) => v.setLevel(sara ? clamp(sara.f[i] / 80, 0.02, 0.95) : 0));
    dirty = true;
  }

  const I = {
    title: "Газрын тосны физик-химийн шинж: зуурамтгай–температур (D445, D341), Refutas холимог, SARA ба CII, парафины WAT",
    goal: "Капилляр вискозиметрээр (ASTM D445) хэд хэдэн температурт <b>кинематик зуурамтгай</b>г хэмжиж <b>Уолтерын (ASTM D341)</b> шугамыг байгуулах; SARA бүлгийн найрлагаас <b>колоидын тогтворжилтын индекс (CII)</b>-ийг тооцож асфальтен тунах эрсдэлийг үнэлэх; <b>WAT</b>-ыг DSC ба CPM-ээр тодорхойлж хэмжилтийн хүчинтэй мужийг тогтоох; конденсатаар шингэлэх хувийг <b>Refutas</b> аргаар сонгох.",
    kit: ["Тогтмол температурын ванн ±0.02 °C, ASTM D446 Уббелоде вискозиметрүүд (C = 0.003…1.0 мм²/с²)", "Секундомер 0.1 с, ASTM D445 журам", "Силикагель/шавар багана, н-гептан, толуол, метанол (ASTM D2007 маягийн SARA), IP 143 асфальтен", "DSC (хөргөлт 0.5–10 K/мин), хөндлөн туйлшруулсан микроскоп хөргөх тавцантай", "Хийн конденсат (шингэлэгч)"],
    theory: "<p><b>Кинематик зуурамтгай (D445):</b> ν = C·t, t — E ба F тэмдгийн хоорондох урсах хугацаа; D446-аар t ≥ 200 с (кинетик энергийн засваргүй), давталт ≈ 0.35 %. <b>Уолтер (D341):</b> log log(ν + 0.7) = A − B·log T (T, K) — шулуун шугам; хоёр цэгээс A, B-г олж интерполяц/экстраполяц хийнэ, зөвхөн Ньютоны шингэнд (WAT-аас дээш).</p>" +
      "<p><b>Refutas:</b> VBN = 14.534·ln ln(ν + 0.8) + 10.975; холимогт VBN<sub>х</sub> = Σ w<sub>i</sub>·VBN<sub>i</sub> (масс хувь, нэг температурт), ν = exp(exp((VBN − 10.975)/14.534)) − 0.8.</p>" +
      "<p><b>SARA ба CII:</b> CII = (ханасан + асфальтен)/(ароматик + резин); &lt; 0.7 тогтвортой, 0.7–0.9 метастабил, &gt; 0.9 тогтворгүй (Ясин нар). <b>WAT:</b> парафины идеал уусах чадвар ln x = −(ΔH<sub>f</sub>/R)(1/T − 1/T<sub>m</sub>), WAT нь x<sub>ханасан</sub> = w болох T (ΔH<sub>f</sub>/R = 7370 K — сургалтын утга). DSC: q ∝ m·ΔH·(dφ/dT)·β, хэмжсэн эхлэл ≈ WAT − τ·β; CPM нь 0.04 %-ийн кристаллыг ч илрүүлнэ. WAT-аас доош тунасан парафин φ-ийн нөлөөгөөр ν<sub>илэрхий</sub> ≈ ν·(1 + 40φ)² (сургалтын).</p>",
    safety: "Тос, н-гептан, толуол — шатамхай, уур нь хортой: татах шүүгээнд, нитрил бээлий, нүдний шил. Ванны температурыг 100 °C-аас дээш бүү өсгө (усан ванн). Вискозиметрийг хромын хүчлээр биш, уусгагчаар угааж агаараар хатаана. DSC-ийн хөргөлтөд шингэн азот хэрэглэвэл криоген бээлий.",
    steps: ["Ваннын T-г тогтоож тохирох C-тэй вискозиметр сонгоно (t ≥ 200 с)", "≥ 3 температурт урсах хугацааг хэмжиж ν = C·t-ийг бүртгэнэ (давталт ≤ 0.35 %)", "Уолтерын (D341) шугамыг тааруулж 100 °C-ийн ν-г таамаглана", "SARA-аар бүлгийн найрлага, CII-ийг тодорхойлно", "WAT-ыг DSC/CPM-ээр хэмжиж хүчинтэй мужийг тогтооно", "Конденсатын хувийг Refutas-аар тооцож ν(30 °C) ≤ 40 мм²/с шаардлагыг шалгана"],
    params: [
      { k: "smp", n: "Дээж", opts: Object.keys(SMP).map((k) => [k, SMP[k].n]), v: "tams" },
      { k: "T", n: "Ванны температур", u: "°C", min: 10, max: 100, step: 1, v: 60 },
      { k: "vis", n: "Вискозиметр (C, мм²/с²)", opts: Object.keys(VIS).map((k) => [k, `№${k} — C = ${VIS[k]}`]), v: "1" },
      { k: "wm", n: "WAT-ын арга", opts: [["dsc", "DSC (IP 389 маягийн)"], ["cpm", "CPM — туйлшруулсан микроскоп"]], v: "dsc" },
      { k: "rate", n: "DSC хөргөлтийн хурд β", u: "K/мин", min: 0.5, max: 10, step: 0.5, v: 5 },
      { k: "dil", n: "Конденсат (шингэлэгч)", u: "масс %", min: 0, max: 50, step: 1, v: 0 },
      { k: "view", n: "График", opts: [["wal", "ν–T (Уолтер)"], ["dsc", "DSC термограмм"], ["sara", "SARA бүлэг"]], v: "wal" },
    ],
    actions: [{ k: "meas", n: "Урсах хугацааг хэмжих (D445)", pri: true, icon: "timer" }, { k: "fit", n: "Уолтерын шугам (D341)", icon: "zap" }, { k: "sara", n: "SARA ялгах", icon: "flask" }, { k: "wat", n: "WAT тодорхойлох", icon: "search" }, { k: "blend", n: "Шингэлэлт (Refutas)", icon: "drop" }, { k: "new", n: "Шинэ дээжийн хэсэг", icon: "shuffle" }],
    chart: { x: "T, °C", y: "ν, мм²/с (лог)", type: "both", logy: true, series: [{ n: "Хэмжсэн" }, { n: "Уолтер (D341)" }] },
    cols: ["Сорил", "Нөхцөл", "Утга", "Нэгж", "Дүгнэлт"],
    view: { pos: [0.5, 8.2, 13.2], target: [0, 1.8, 0] },
    reset() { seed = newSeed(); r = rng(seed); pts = []; fit = sara = wat = dscC = blend = job = null; lastNu = lastT = NaN; cpm.show(false); X.result(null); setScene(); setChart(); },
    onParam(k) {
      if (k === "smp") { fit = sara = wat = dscC = blend = null; X.clearRows(); }
      if (k === "smp" || k === "view") setChart(); setScene();
    },
    onAction(k) {
      if (job) { X.note("Өмнөх хэмжилт дуусаагүй байна"); return; }
      if (k === "meas") { const s = smp(), nu = nuApp(s, +P.T), tf = nu / (VIS[P.vis] || 0.1); job = { k, t: 0, dur: clamp(tf / 150, 1.2, 4) }; }
      else if (k === "fit") doFit();
      else if (k === "sara") job = { k, t: 0, dur: 3.5 };
      else if (k === "wat") { const s = smp(), wt = watOf(s.w, s); job = { k, t: 0, dur: 4, T: wt + 15, T0: wt + 15, T1: wt - 25 }; lidM.emissiveIntensity = 0.35; if (P.wm === "cpm") cpm.show(true); }
      else if (k === "blend") doBlend();
      else if (k === "new") { seed = newSeed(); r = rng(seed); X.note("Шинэ дээжийн хэсэг — хэмжилтийн санамсаргүй алдаа шинэчлэгдэв"); }
      setScene();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); stir.rotation.y += dt * 9;
      if (job) {
        job.t += dt; const f = clamp(job.t / job.dur, 0, 1);
        if (job.k === "meas") { col.scale.y = lerp(2.28, 1.82, f); }
        else if (job.k === "sara") { const s = smp(); bands.forEach((b, i) => { b.visible = true; const y = -1.3 - f * (1.2 + i * 0.5) + i * 0.25; b.position.y = Math.max(-3.0, y); b.scale.y = Math.max(0.02, 0.06 + s.sara[i] / 100 * 0.6 * (1 - f * 0.4)); }); recv.forEach((v, i) => v.setLevel(f * s.sara[i] / 80)); aspP.scale.y = Math.max(0.01, f * s.sara[3] * 0.03); }
        else if (job.k === "wat") { job.T = lerp(job.T0, job.T1, f); if (P.wm === "cpm" && g8(dt)) drawCPM(job.T); }
        if (f >= 1) { const k = job.k; job = null; lidM.emissiveIntensity = 0; bands.forEach((b) => (b.visible = false)); col.scale.y = 1.82;
          if (k === "meas") meas(); else if (k === "sara") doSara(); else if (k === "wat") doWat(); setScene(); }
        dirty = true;
      }
      scrT += dt; if (dirty && scrT > 0.15) { scrT = 0; dirty = false; drawScr(); }
    },
    read() {
      const s = smp(); return [["Дээж", s.n], ["Ванны T", nf(+P.T, 1), "°C"], ["Сүүлийн ν", nf(lastNu, 3), "мм²/с"], ["Урсах хугацаа", nf(lastT, 1), "с"],
        ["CII", sara ? nf(sara.cii, 2) : "—"], ["WAT (хэмжсэн)", wat ? nf(wat.m, 1) : "—", "°C"], [`ν${TSPEC} холимог`, blend ? nf(blend.app, 1) : "—", "мм²/с"]];
    },
    busy: () => !!job,
    snap: () => ({ seed, pts: pts.slice(-14), fit: fit ? [fit.A, fit.B, fit.p100, fit.e, fit.n] : null, sara: sara ? [...sara.f, sara.rec] : null, wat: wat ? [wat.m, P.wm] : null }),
    load(s) {
      if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; r = rng(seed); }
      if (Array.isArray(s.pts)) pts = s.pts.slice(-14).filter((p) => Array.isArray(p) && p.length >= 4 && Object.hasOwn(SMP, p[3])).map((p) => [num(p[0], 10, 100, 40), num(p[1], 0.1, 1e6, 1), p[2] ? 1 : 0, p[3]]);
      if (Array.isArray(s.fit) && s.fit.length === 5) fit = { A: num(s.fit[0], -20, 20, 0), B: num(s.fit[1], -20, 20, 0), p100: num(s.fit[2], 0, 1e5, 0), e: num(s.fit[3], -1e3, 1e3, 0), n: num(s.fit[4], 0, 20, 0) | 0 };
      if (Array.isArray(s.sara) && s.sara.length === 5) { const f = s.sara.slice(0, 4).map((v) => num(v, 0, 100, 0)), cii = (f[0] + f[3]) / Math.max(1e-6, f[1] + f[2]); sara = { f, rec: num(s.sara[4], 0, 100, 98), cii, cl: cii < 0.7 ? "тогтвортой" : cii <= 0.9 ? "метастабил" : "тогтворгүй (асфальтен тунах эрсдэл)" }; }
      if (Array.isArray(s.wat)) { const s0 = smp(); wat = { m: num(s.wat[0], -50, 150, 0), how: s.wat[1] === "cpm" ? "CPM (1 K/мин)" : "DSC" }; if (s.wat[1] !== "cpm") dscC = dscCurve(s0, +P.rate); }
      setScene(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= vdu — вакуум нэрлэг: эжектор, flash бүс, угаах бүс, VGO-ийн чанар ======================= */
M.vdu = (X) => {
  const P = X.p;
  // атмосферийн үлдэгдэл (AR): TBP (масс хэсэг → AET, °C), Ni+V (ppm), CCR (масс %) — сургалтын утга
  const FEED = {
    tams: { n: "Тамсагийн AR (парафинлаг)", x: [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1], t: [345, 392, 452, 512, 578, 684, 770], met: 8, ccr: 4.2 },
    imp: { n: "Импортын AR (хүхэрлэг)", x: [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1], t: [345, 386, 441, 500, 566, 672, 770], met: 45, ccr: 9.5 },
  };
  const tbp = (fd, x) => { x = clamp(x, 0, 1); let i = 1; while (i < fd.x.length - 1 && fd.x[i] < x) i++; return lerp(fd.t[i - 1], fd.t[i], (x - fd.x[i - 1]) / (fd.x[i] - fd.x[i - 1])); };
  const itbp = (fd, T) => { if (T <= fd.t[0]) return 0; if (T >= fd.t[fd.t.length - 1]) return 1; let i = 1; while (fd.t[i] < T) i++; return lerp(fd.x[i - 1], fd.x[i], (T - fd.t[i - 1]) / (fd.t[i] - fd.t[i - 1])); };
  const AREA = 28, WMIN = 0.3, MSPEC = 1.0, CSPEC = 0.5, DSR = 12.5;
  const fd = () => FEED[P.feed] || FEED.tams;

  /* ---- 3D ---- */
  slab(X, 15.8, 6.8);
  const tw = tower(X, [[0, 0], [0.55, 0.02], [0.55, 1.6], [1.15, 2.2], [1.15, 5.2], [0.8, 5.8], [0.8, 7.0], [0.5, 7.3], [0.001, 7.38]], "#c9ced6", { pl0: 1.2, pls: 1.5 });
  X.add(tw.g, 0.2, 0.05, -0.6); X.tag(tw.shell, "Вакуум багана: flash бүс, угаах бүс, HVGO/LVGO насадкууд, уураар үлээх ёроол");
  const bedM = own(X, "#a8a29e", { r: 0.7 }), bed = new T.Mesh(new T.CylinderGeometry(1.18, 1.18, 0.55, 30, 1, true), bedM); bed.position.set(0.2, 3.65, -0.6); X.g.add(bed); X.tag(bed, "Угаах бүсийн насадка (wash bed): норголт хангалтгүй бол кокс суна");
  // зуух
  const fz = new T.Group(); X.add(fz, -5.0, 0.05, -0.4);
  [[2.4, 2.6, 0.12, 0, -0.9], [0.12, 2.6, 1.9, -1.14, 0], [0.12, 2.6, 1.9, 1.14, 0]].forEach(([w, h, d, x, z]) => { const b = X.box(w, h, d, "#7c2d12", { r: 0.9 }); b.position.set(x, 0, z); fz.add(b); });
  const roof = X.box(2.4, 0.25, 1.9, "#57534e"); roof.position.y = 2.6; fz.add(roof); const stk = X.cyl(0.22, 0.26, 3.4, "#6b7280", { m: 0.4 }); stk.position.y = 2.85; fz.add(stk);
  const coil = pipeRun(X, [[-0.9, 0.4, -0.6], [-0.9, 2.3, -0.6], [-0.3, 2.3, -0.6], [-0.3, 0.4, -0.6], [0.3, 0.4, -0.6], [0.3, 2.3, -0.6], [0.9, 2.3, -0.6], [0.9, 0.4, -0.6]], 0.07, own(X, "#57534e", { e: "#ff5a1f", ei: 0.2 }), fz);
  const fls = [-0.6, 0, 0.6].map((x) => { const f = flame(X, 0.16, 1.0, fz); f.g.position.set(x, 0.12, 0.1); return f; });
  X.tag(fz, "Вакуум зуух: ороомгийн гаралтын T (COT) — 410 °C-аас дээш термо крекинг");
  pipeRun(X, [[-3.9, 1.0, -0.4], [-2.6, 1.0, -0.4], [-1.8, 2.6, -0.6], [-0.95, 2.6, -0.6]], 0.13, "#78716c");
  // эжекторын систем
  const ejx = [2.2, 3.4, 4.6], ej = new T.Group(); X.add(ej, 0, 0, -0.6);
  pipeRun(X, [[0.2, 7.38, -0.6], [0.2, 7.8, -0.6], [1.6, 7.8, -0.6], [1.6, 6.6, -0.6]], 0.12, "#94a3b8");
  ejx.forEach((x, i) => { const c = X.lathe([[0.16, 0], [0.07, 0.35], [0.07, 0.55], [0.2, 1.1]], "#cbd5e1", { m: 0.6, r: 0.3 }); c.rotation.z = -Math.PI / 2; c.position.set(x - 0.55, 6.6 - i * 1.35, 0); ej.add(c);
    if (i < 2) { const d = hdrum(X, 0.32, 1.1, "#e5e7eb", { saddles: false }); d.g.position.set(x + 0.9, 5.65 - i * 1.35, 0); ej.add(d.g); } });
  pipeRun(X, [[3.5, 6.6, -0.6], [3.5, 6.0, -0.6]], 0.08); pipeRun(X, [[4.7, 5.25, -0.6], [4.7, 4.65, -0.6]], 0.08); pipeRun(X, [[5.15, 3.3, -0.6], [5.6, 3.3, -0.6], [5.6, 0.9, -0.6]], 0.07);
  const hw = hdrum(X, 0.42, 1.6, "#d1d5db"); X.add(hw.g, 5.6, 0.05, -0.6); X.tag(hw.g, "Халуун худаг (hotwell): конденсат, тос, хийн хэсэг → зуухны шатаагч");
  X.tag(ej, "3 шатлалт уурын эжектор + урьдчилсан/завсрын конденсатор (хөргөх ус)");
  const vent = puffs(X, 5.6, 1.9, -0.6, isLow() ? 40 : 90, "#e5e7eb", 0.45);
  // бүтээгдэхүүн
  const tks = [["LVGO", "#d97706", -2.0], ["HVGO", "#92400e", 0.1], ["VR (гудрон)", "#1c1917", 2.2]].map(([n, c, x]) => { const t = tank(X, 0.55, 1.2, "#e5e7eb", c, { cut: true }); X.add(t.g, x, 0.05, 2.3); X.tag(t.g, n); return t; });
  pipeRun(X, [[1.0, 5.6, -0.6], [1.8, 5.6, -0.2], [1.8, 1.6, 1.4], [-2.0, 1.6, 2.3], [-2.0, 1.3, 2.3]], 0.05, "#b45309");
  pipeRun(X, [[1.3, 4.3, -0.6], [2.4, 4.3, 0.0], [2.4, 1.45, 1.6], [0.1, 1.45, 2.3], [0.1, 1.3, 2.3]], 0.05, "#7c2d12");
  pipeRun(X, [[0.2, 0.4, 0.0], [0.2, 0.4, 1.3], [2.2, 0.4, 1.3], [2.2, 1.3, 2.3]], 0.06, "#292524");
  const fl = flowPts(X, [[[-3.9, 1.0, -0.4], [-2.6, 1.0, -0.4], [-1.8, 2.6, -0.6], [-0.95, 2.6, -0.6]], [[0.2, 7.38, -0.6], [0.2, 7.8, -0.6], [1.6, 7.8, -0.6], [1.6, 6.6, -0.6]]], isLow() ? 60 : 140, "#fbbf24", 0.1);
  const mon = hmi(X, 3.4, 2.1, { y0: 0.6 }); X.add(mon.g, -5.4, 0.05, 2.3, 0.35);

  /* ---- загвар ---- */
  const cB0 = X.col("#a8a29e"), cB1 = X.col("#1c1917");
  let seed = 1, coke = 0, S = null, Pd = 0, run = null, hist = [], dirty = true, scrT = 0;
  function solve() {
    const f = fd(), F = +P.F, cot = +P.cot, St = +P.stm, Wr = +P.wash, Tcw = +P.cw, Pm = +P.pm, Tfz = cot - 9;
    const NC = 30 + 40 * Math.exp((cot - 405) / 7), brk = Tcw > 32 || Pm < 8.5 || NC > 320;
    let Ptop = 1.6 * (1 + 0.035 * (Tcw - 20)) * (0.6 + 0.4 * NC / 150) * Math.pow(10 / Pm, 1.5) * (1 + 0.004 * (St - 8)) * (1 + 0.1 * (F / 90 - 1)); if (brk) Ptop *= 2.2;
    let Pfz = Ptop + 1, xv = 0.6, LR = 1, aet = 500, pHC = 1;
    for (let it = 0; it < 40; it++) {
      const nHC = F * xv * 1000 / 380, nS = F * St / 18; pHC = Pfz * nHC / (nHC + nS);
      aet = (Tfz + 273.15) * (1 + Math.log(101.325 / pHC) / DSR) - 273.15; xv = 0.5 * xv + 0.5 * itbp(f, aet);
      LR = ((nHC + nS) / Pfz) / 65.7; Pfz = Ptop + 0.9 * LR * LR * (1 + 1.5 * coke);
    }
    const OF = Wr * AREA * 0.9 * 0.3 / F, vgo = clamp(xv - OF, 0, 1), lv = Math.min(vgo, itbp(f, 430)), hv = vgo - lv, vr = 1 - vgo, cut = tbp(f, vgo);
    const eta = (1 - Math.exp(-Wr / 0.2)) * (1 - 0.6 * coke), E = 0.003 * Math.exp(3.5 * (LR - 1)), mVR = f.met / Math.max(vr, 0.05);
    const met = 0.15 * Math.exp((cut - 540) / 28) * f.met / 20 + E * (1 - eta) * mVR, ccr = 0.05 * Math.exp((cut - 540) / 40) * f.ccr / 5 + E * (1 - eta) * f.ccr / Math.max(vr, 0.05);
    const ck = Math.max(0, (WMIN - Wr) / WMIN) * Math.exp((Tfz - 390) / 15) * 0.03 + 0.0012 * Math.exp((Tfz - 395) / 12), flood = LR > 1.35;
    const val = F * 24 * (vgo * 120 - St / 1000 * 25) - (met > MSPEC ? F * 24 * vgo * 15 : 0);
    S = { Tfz, NC, brk, Ptop, Pfz, pHC, aet, cut, vgo, lv, hv, vr, OF, LR, eta, E, met, ccr, ck, flood, val, cot, Wr, F };
    dirty = true; return S;
  }
  function verdict(s) {
    const m = []; if (s.cot > 415) m.push("COT > 415 °C — термо крекинг"); if (s.brk) m.push("эжектор «тасарсан»"); if (s.flood) m.push("угаах бүс үерлэх эрсдэл (C-хүчин зүйл)");
    if (s.Wr < WMIN) m.push(`норголт < ${WMIN} м³/(м²·ц) — кокс`); if (s.met > MSPEC) m.push(`Ni+V ${nf(s.met, 2)} > ${MSPEC} ppm`); if (s.ccr > CSPEC) m.push(`CCR ${nf(s.ccr, 2)} > ${CSPEC} %`);
    return m;
  }
  function record() {
    const s = solve(), m = verdict(s);
    X.row([s.cot, `${nf(s.Ptop, 2)} / ${nf(s.Pfz, 2)}`, +nf(s.pHC, 2), +nf(s.cut, 0), +nf(s.vgo * 100, 1), +nf(s.met, 2), +nf(s.ccr, 2), m.length ? m[0] : "FCC тэжээлд тэнцэнэ ✔"]);
    X.step(0); if (X.rows.length >= 3) X.step(1); if (+P.stm >= 5) X.step(2); if (!m.length) X.step(4);
    X.result(`<b>Горим:</b> P<sub>дээд</sub> ${nf(s.Ptop, 2)} кПа (${nf(s.Ptop * 7.5, 0)} мм м.у.б.), flash бүс ${nf(s.Pfz, 2)} кПа, h.c. хэсгийн даралт ${nf(s.pHC, 2)} кПа → AET ${nf(s.aet, 0)} °C; таслах цэг ${nf(s.cut, 0)} °C. VGO ${nf(s.vgo * 100, 1)} % (LVGO ${nf(s.lv * 100, 1)}, HVGO ${nf(s.hv * 100, 1)}), гудрон ${nf(s.vr * 100, 1)} %. HVGO Ni+V ${nf(s.met, 2)} ppm, CCR ${nf(s.ccr, 2)} %. ` +
      (m.length ? `<b>Анхаар:</b> ${m.join("; ")}.` : `<b>FCC-ийн тэжээлд тэнцэнэ.</b> Эдийн засгийн үнэлгээ ≈ ${grp(s.val)} $/хоног (VGO−гудрон зөрүү 120 $/т, уур 25 $/т).`));
  }
  function setChart() {
    const f = fd(), s = S || solve();
    if (P.view === "run") { X.chartCfg({ x: "Хоног", y: "%", type: "line", series: [{ n: "Угаах бүсийн коксжилт", c: "#78350f" }, { n: "Дусал барих η", c: "#2563eb" }, { n: "HVGO Ni+V ×100, ppm", c: "#e11d48" }], lines: [{ y: MSPEC * 100, n: "Ni+V хязгаар", c: "#e11d48" }] });
      X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(1, hist.map((h) => [h[0], h[2]])); X.plotSet(2, hist.map((h) => [h[0], h[3]])); return; }
    X.chartCfg({ x: "AR-ийн отгонсон хэсэг, масс %", y: "AET (TBP), °C", type: "line", series: [{ n: f.n, c: "#92400e" }], lines: [{ y: s.cut, n: `таслах цэг ${nf(s.cut, 0)} °C`, c: "#e11d48" }, { y: 430, n: "LVGO/HVGO", c: "#2563eb" }] });
    const out = []; for (let x = 0; x <= 1.0001; x += 0.05) out.push([x * 100, tbp(f, x)]); X.plotSet(0, out);
  }
  function scene() {
    const s = S || solve(), h = clamp((+P.cot - 360) / 70, 0.1, 1);
    fls.forEach((f) => f.set(0.5 + h * 0.8)); coil.material.emissiveIntensity = 0.15 + h * 0.9;
    bedM.color.copy(cB0).lerp(cB1, clamp(coke, 0, 1));
    tks[0].set(s.lv * 2.2); tks[1].set(s.hv * 1.6); tks[2].set(s.vr * 1.4);
  }
  function drawScr() {
    const s = S; if (!s) return; const m = verdict(s);
    mon.draw((c, Wd, H) => {
      panelBg(c, Wd, H, "DCS — вакуум нэрлэгийн хэсэг", s.brk ? "ЭЖЕКТОР ТАСАРСАН" : "хэвийн");
      const L1 = [["COT / flash", `${nf(s.cot, 0)} / ${nf(s.Tfz, 0)} °C`], ["P дээд / flash", `${nf(Pd, 2)} / ${nf(s.Pfz, 2)} кПа`], ["h.c. даралт", `${nf(s.pHC, 2)} кПа`], ["Хийн ачаалал", `${nf(s.NC, 0)} кг/ц`], ["Уурын C-хүчин зүйл", `${nf(s.LR * 100, 0)} % (зураг төсөл)`], ["Угаах норголт", `${nf(+P.wash, 2)} м³/(м²·ц)`]];
      const L2 = [["AET таслах", `${nf(s.cut, 0)} °C`], ["VGO", `${nf(s.vgo * 100, 1)} %`], ["HVGO Ni+V", `${nf(s.met, 2)} ppm`], ["HVGO CCR", `${nf(s.ccr, 2)} %`], ["Коксжилт", `${nf(coke * 100, 0)} %`], ["Дүгнэлт", m.length ? m[0] : "хэвийн ✔"]];
      const rh = (H - 90) / 6; L1.forEach(([a, b], i) => { txt(c, a, 20, 80 + i * rh, { px: 20, c: "#93c5fd", max: 220 }); txt(c, b, 240, 80 + i * rh, { px: 22, c: "#f8fafc", max: 260 }); });
      L2.forEach(([a, b], i) => { txt(c, a, 520, 80 + i * rh, { px: 20, c: "#93c5fd", max: 200 }); txt(c, b, 730, 80 + i * rh, { px: 22, c: i === 5 && m.length ? "#fca5a5" : "#f8fafc", max: Wd - 745 }); });
    });
  }

  const I = {
    title: "Вакуум нэрлэг (VDU): эжекторын систем, flash бүсийн даралт ба уур, угаах бүсийн коксжилт, VGO-ийн таслах цэг ба металл",
    goal: "Атмосферийн үлдэгдлийг вакуум багананд <b>VGO</b> (FCC-ийн тэжээл) ба гудрон болгон хуваах горимыг тохируулах: <b>эжекторын</b> гаралт (хөргөх усны T, хөдөлгөх уур, хийн ачаалал) → дээд даралт; <b>уураар</b> нүүрсустөрөгчийн хэсэгчилсэн даралтыг бууруулах; COT-ийн крекингийн хязгаар; <b>угаах бүсийн норголт</b> ба дуслын тээвэрлэлтийн нөлөөгөөр HVGO-ийн <b>Ni+V ≤ 1 ppm, CCR ≤ 0.5 %</b>-ийг хангаж VGO-ийн гарцыг дээд хэмжээнд хүргэх.",
    kit: ["Вакуум зуух (4 урсгалт ороомог), дамжуулах шугам", "Вакуум багана: flash бүс, угаах бүс (структурт насадка), HVGO/LVGO эргэлтийн хөргөлт", "3 шатлалт уурын эжектор, урьдчилсан ба завсрын конденсатор, халуун худаг", "Лаборатори: ASTM D1160 (AET), ICP-OES Ni+V (ASTM D5708), CCR (ASTM D4530)", "DCS-ийн тойм дэлгэц"],
    theory: "<p><b>Хэсэгчилсэн даралт:</b> p<sub>НС</sub> = P<sub>flash</sub>·n<sub>НС</sub>/(n<sub>НС</sub> + n<sub>уур</sub>); уурын 1 кг ≈ 21 кг VGO-тэй (M ≈ 380) мольоор тэнцэнэ. <b>Атмосферийн эквивалент T</b> (Клаузиус–Клапейрон + Траутон): AET = T·[1 + ln(101.3/p<sub>НС</sub>)/(ΔS/R)], ΔS/R ≈ 12.5 — хүнд нүүрсустөрөгчид (сургалтын). Ууршсан хэсэг = TBP(AET), VGO = ууршсан − overflash (угаах тосны ≈ 30 %).</p>" +
      "<p><b>Эжектор:</b> соролтын даралт хөргөх усны T-ээс (конденсатор), хөдөлгөх уурын даралтаас ба конденсацгүй хийн ачааллаас (агаар нэвчилт + термо крекингийн хий ∝ exp((COT − 405)/7)) хамаарна; хөргөх ус &gt; 32 °C, уур &lt; 8.5 бар эсвэл хий &gt; 320 кг/ц үед эжектор «тасарч» даралт ≈ 2 дахин өснө. <b>Насадкын ΔP</b> ∝ (уурын эзлэхүүний ачаалал)².</p>" +
      "<p><b>Угаах бүс:</b> flash бүсээс гудронын дусал (тээвэрлэлт E ∝ exp(3.5·(C/C<sub>зт</sub> − 1))) HVGO-д орно; угаах тос дуслыг η = 1 − exp(−w/0.2)-аар барина. Норголт w &lt; 0.3 м³/(м²·ц) бол насадка хуурайшиж <b>коксжино</b> (η буурч, ΔP өснө). Металлын ихэнх нь гудронд (Ni+V<sub>VR</sub> = Ni+V<sub>AR</sub>/VR); таслах цэгийг гүнзгийрүүлэхэд порфирин агуулсан хүнд молекул VGO-д орж Ni+V экспоненциалаар өснө.</p>",
    safety: "Вакуум системд агаар нэвтэрвэл халуун тос (≈ 400 °C, өөрөө асах T-ээс дээш) шатна — фланц, дээж авах цэгийн нягтыг шалга. Эжекторын уурын шугам 10 бар, 180 °C — түлэгдэл. Халуун худгийн хий H₂S агуулна: H₂S мэдрэгч, амьсгалын хамгаалалт. Гудрон 300 °C-д шахагдана.",
    steps: ["Анхны горимын P, AET, гарц, чанарыг бүртгэнэ", "Хөргөх ус, хөдөлгөх уур ба хийн ачааллын P<sub>дээд</sub>-д үзүүлэх нөлөөг харьцуулна", "Үлээх уураар p<sub>НС</sub>-ийг бууруулж AET ба VGO-ийн өөрчлөлтийг тэмдэглэнэ", "Угаах тосыг багасгаж 30 хоног ажиллуулан коксжилт ба Ni+V-ийн өсөлтийг ажиглана", "Ni+V ≤ 1 ppm, CCR ≤ 0.5 %, COT ≤ 415 °C, норголт ≥ 0.3 нөхцөлд VGO-г дээд хэмжээнд хүргэнэ"],
    params: [
      { k: "feed", n: "Тэжээл (AR)", opts: Object.keys(FEED).map((k) => [k, FEED[k].n]), v: "tams" },
      { k: "F", n: "AR-ийн зарцуулалт", u: "т/ц", min: 60, max: 110, step: 1, v: 90 },
      { k: "cot", n: "Зуухны гаралтын T (COT)", u: "°C", min: 380, max: 430, step: 1, v: 398 },
      { k: "stm", n: "Үлээх уур", u: "кг/т AR", min: 0, max: 25, step: 1, v: 6 },
      { k: "wash", n: "Угаах тосны норголт", u: "м³/(м²·ц)", min: 0.05, max: 1.0, step: 0.05, v: 0.4 },
      { k: "cw", n: "Хөргөх усны T", u: "°C", min: 10, max: 34, step: 1, v: 22 },
      { k: "pm", n: "Эжекторын хөдөлгөх уур", u: "бар(и)", min: 7, max: 12, step: 0.1, v: 10 },
      { k: "view", n: "График", opts: [["tbp", "AR-ийн TBP ба таслах цэг"], ["run", "30 хоногийн коксжилт"]], v: "tbp" },
    ],
    actions: [{ k: "rec", n: "Горим + лабын шинжилгээ бүртгэх", pri: true, icon: "rec" }, { k: "run", n: "30 хоног ажиллуулах", icon: "play" }, { k: "clean", n: "Угаах насадкыг солих (TA)", icon: "reset" }],
    chart: { x: "AR-ийн отгонсон хэсэг, масс %", y: "AET (TBP), °C", type: "line", series: [{ n: "AR TBP" }] },
    cols: ["COT, °C", "P дээд / flash, кПа", "p НС, кПа", "Таслах AET, °C", "VGO, %", "HVGO Ni+V, ppm", "CCR, %", "Дүгнэлт"],
    view: { pos: [1.2, 8.6, 14.2], target: [0.2, 3.0, 0] },
    reset() { seed = newSeed(); coke = 0; run = null; hist = []; solve(); Pd = S.Ptop; scene(); setChart(); X.result(null); },
    onParam(k) { if (k === "view") { setChart(); return; } solve(); scene(); setChart(); if (k === "cw" || k === "pm") X.step(1); if (S.brk && (k === "cw" || k === "pm" || k === "cot")) X.note("Эжектор тасарлаа: дээд даралт огцом өслөө", true); },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "run") { if (run) return; run = { d: 0, acc: 0 }; hist = [[0, coke * 100, S.eta * 100, S.met * 100]]; X.setParam("view", "run"); setChart(); X.act("run", { n: "Ажиллаж байна…", on: true }); }
      else if (k === "clean") { coke = 0; hist = []; solve(); scene(); setChart(); X.note("Угаах насадкыг сольсон — коксжилт 0 %"); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); if (!S) return;
      Pd += (S.Ptop - Pd) * Math.min(1, dt * 1.5); fls.forEach((f) => f.update(t)); fl.v[0] = 2 + S.vgo * 3; fl.v[1] = 1 + S.LR * 2; fl.update(dt); vent.update(dt, clamp(S.NC / 300, 0.2, 1), 0.3);
      if (run) {
        run.acc += dt; let adv = false; while (run.acc >= 0.1 && run.d < 30) { run.acc -= 0.1; run.d++; adv = true; coke = clamp(coke + S.ck, 0, 1); solve(); hist.push([run.d, coke * 100, S.eta * 100, S.met * 100]); }
        if (adv) { setChart(); scene(); }
        if (run.d >= 30) { run = null; X.act("run", { n: "30 хоног ажиллуулах", on: false }); X.step(3); const life = S.ck > 0 ? (1 - coke) / S.ck : Infinity;
          X.row([+P.cot, `${nf(S.Ptop, 2)} / ${nf(S.Pfz, 2)}`, +nf(S.pHC, 2), +nf(S.cut, 0), +nf(S.vgo * 100, 1), +nf(S.met, 2), +nf(S.ccr, 2), `30 хоног: кокс ${nf(coke * 100, 0)} %`]);
          X.result(`<b>30 хоногийн дараа:</b> угаах бүсийн коксжилт ${nf(coke * 100, 0)} %, дусал барих η ${nf(S.eta * 100, 0)} %, HVGO Ni+V ${nf(S.met, 2)} ppm. ${Number.isFinite(life) && life < 400 ? `Энэ горимд насадка ≈ ${nf(life, 0)} хоногийн дараа бүрэн коксжино — норголтыг ≥ ${WMIN} м³/(м²·ц) байлга.` : "Коксжилт удаан — норголт хангалттай."}`); }
      }
      scrT += dt; if (scrT > 0.2 && (dirty || Math.abs(Pd - S.Ptop) > 0.005)) { scrT = 0; dirty = false; drawScr(); }
    },
    read() { const s = S || solve(); return [["P дээд", nf(Pd, 2), "кПа"], ["P flash", nf(s.Pfz, 2), "кПа"], ["h.c. даралт", nf(s.pHC, 2), "кПа"], ["AET таслах", nf(s.cut, 0), "°C"], ["VGO гарц", nf(s.vgo * 100, 1), "%"], ["HVGO Ni+V", nf(s.met, 2), "ppm"], ["CCR", nf(s.ccr, 2), "%"], ["Коксжилт", nf(coke * 100, 0), "%"]]; },
    busy: () => !!run || (S && Math.abs(Pd - S.Ptop) > 0.01),
    snap: () => ({ seed, coke, run: run ? run.d : -1, hist: hist.slice(-31) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (+s.seed >>> 0) || seed; coke = num(s.coke, 0, 1, coke);
      if (Array.isArray(s.hist)) hist = s.hist.slice(-31).filter((h) => Array.isArray(h) && h.length === 4).map((h) => h.map((v, i) => num(v, 0, i ? 1e4 : 30, 0)));
      const d = num(s.run, -1, 30, -1) | 0; if (d >= 0 && d < 30) { if (!run) X.act("run", { n: "Ажиллаж байна…", on: true }); run = { d, acc: 0 }; } else if (run) { run = null; X.act("run", { n: "30 хоног ажиллуулах", on: false }); }
      solve(); scene(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= preheat — түүхий тос халаах дулааны сүлжээ: пинч, TAC, бохирдол ======================= */
M.preheat = (X) => {
  const P = X.p;
  // урсгалын өгөгдөл (сургалтын, CDU 1.5 сая т/жил): [T эх, T зорилт, CP кВт/K, нэр]
  const HOT = [[350, 160, 45, "AR (атм. үлдэгдэл)"], [300, 220, 55, "Дизелийн доод эргэлт (BPA)"], [280, 60, 25, "Дизель бүтээгдэхүүн"], [230, 160, 55, "Керосины эргэлт (MPA)"], [200, 50, 18, "Керосин бүтээгдэхүүн"], [330, 80, 10, "AGO"], [160, 100, 50, "Дээд эргэлт (TPA)"], [115, 45, 110, "Дээд уур (конденсац)"]];
  const COLD = [[25, 130, 105, "Түүхий тос (давсгүйжүүлэгч хүртэл)"], [130, 230, 125, "Түүхий тос (давсгүйжүүлэгчээс)"], [230, 365, 145, "Түүхий тос (зуух, ууршилт)"]];
  // одоогийн сүлжээ: 6 солилцуур дараалан (түүхий тос хүйтэн талд), [нэр, халуун T_in, CP, UA цэвэр кВт/K]
  const NET = [["E-101 × дээд уур", 115, 110, 152], ["E-102 × TPA", 160, 50, 71], ["E-103 × AR (буцах)", 220, 45, 59], ["E-104 × MPA", 230, 55, 82], ["E-105 × BPA", 300, 55, 82], ["E-106 × AR", 350, 45, 60]];
  const CRUDE = { tams: { n: "Тамсаг (парафинлаг)", a: 0.0012 }, imp: { n: "Импорт (асфальтентэй)", a: 0.0024 }, mix: { n: "Холимог 50/50 (CII ↑ — тохиромжгүй)", a: 0.004 } };
  const U0 = 0.35, COT = 365, QMAX = 20500, ER = 48000 / RG, TREF = 523, GRM = 0.0005, DESAL = [120, 145];
  const cpC = (t) => t < 130 ? 105 : t < 230 ? 125 : 145;

  /* ---- пинч ---- */
  function pta(dt) {
    const s = []; HOT.forEach(([a, b, cp]) => s.push({ a: a - dt / 2, b: b - dt / 2, cp, h: 1 })); COLD.forEach(([a, b, cp]) => s.push({ a: a + dt / 2, b: b + dt / 2, cp, h: 0 }));
    const Ts = [...new Set(s.flatMap((x) => [x.a, x.b]))].sort((x, y) => y - x), cas = [0]; let c = 0;
    for (let i = 1; i < Ts.length; i++) { const hi = Ts[i - 1], lo = Ts[i]; let net = 0; s.forEach((x) => { const top = Math.max(x.a, x.b), bot = Math.min(x.a, x.b); if (top >= hi && bot <= lo) net += (x.h ? 1 : -1) * x.cp * (hi - lo); }); c += net; cas.push(c); }
    const mn = Math.min(...cas), Qh = -mn, pi = cas.indexOf(mn); return { Qh, Qc: cas[cas.length - 1] + Qh, Tp: Ts[pi], gcc: Ts.map((t, i) => [cas[i] + Qh, t]) };
  }
  function comp(st) { const Ts = [...new Set(st.flatMap((x) => [x[0], x[1]]))].sort((a, b) => a - b), pts = [[0, Ts[0]]]; let H = 0; for (let i = 1; i < Ts.length; i++) { let cp = 0; st.forEach(([a, b, c]) => { if (Math.min(a, b) <= Ts[i - 1] && Math.max(a, b) >= Ts[i]) cp += c; }); H += cp * (Ts[i] - Ts[i - 1]); pts.push([H, Ts[i]]); } return pts; }
  const at = (pts, H) => { if (H <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (pts[i][0] >= H) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (H - pts[i - 1][0]) / ((pts[i][0] - pts[i - 1][0]) || 1); return pts[pts.length - 1][1]; };
  const hotC = comp(HOT), coldC0 = comp(COLD);
  function tac(dt) {
    const r = pta(dt), cp = coldC0.map(([h, t]) => [h + r.Qc, t]), Hh = hotC[hotC.length - 1][0], cE = +P.fuel * 30.24, cC = 20, cA = 600;
    const Hs = [...new Set([...hotC.map((p) => p[0]), ...cp.map((p) => p[0])])].filter((h) => h >= r.Qc - 1e-9 && h <= Hh + 1e-9).sort((a, b) => a - b); let A = 0;
    for (let i = 1; i < Hs.length; i++) { const d1 = Math.max(0.5, at(hotC, Hs[i - 1]) - at(cp, Hs[i - 1])), d2 = Math.max(0.5, at(hotC, Hs[i]) - at(cp, Hs[i])), lm = Math.abs(d1 - d2) < 1e-6 ? d1 : (d1 - d2) / Math.log(d1 / d2); A += (Hs[i] - Hs[i - 1]) / (0.3 * lm); }
    return { dt, Qh: r.Qh, Qc: r.Qc, Tp: r.Tp, A, E: r.Qh * cE + r.Qc * cC, C: A * cA, tac: r.Qh * cE + r.Qc * cC + A * cA, cp };
  }
  /* ---- сүлжээ: ε-NTU, бохирдол ---- */
  let Rf = new Float64Array(6), off = new Int16Array(6), N = null;
  function net() {
    const v = +P.v / 100; let tc = 25; const out = [];
    for (let i = 0; i < 6; i++) {
      const [nm, th, cph, ua0] = NET[i], Cc = cpC(tc) * v, Ch = cph * v, UA = off[i] > 0 ? 0 : ua0 / U0 / (1 / U0 + Rf[i]) * Math.pow(v, 0.5);
      const Cmin = Math.min(Cc, Ch), Cr = Cmin / Math.max(Cc, Ch), NTU = UA / Cmin, e = Math.abs(1 - Cr) < 1e-6 ? NTU / (1 + NTU) : (1 - Math.exp(-NTU * (1 - Cr))) / (1 - Cr * Math.exp(-NTU * (1 - Cr)));
      const Q = e * Cmin * (th - tc), tco = tc + Q / Cc, tho = th - Q / Ch, tf = (tc + tco) / 2 + 0.55 * ((th + tho) / 2 - (tc + tco) / 2);
      out.push({ nm, tci: tc, tco, thi: th, tho, Q, tf, U: UA / (ua0 / U0) || 0 }); tc = tco; if (i === 2) out.desal = tc;
    }
    const cit = tc, Qf = cpC(300) * v * (COT - cit), cut = Qf > QMAX ? QMAX / Qf : 1;
    N = { ex: out, cit, Qf: Math.min(Qf, QMAX), cut, desal: out.desal, fuel: Math.min(Qf, QMAX) * 0.0864 * +P.fuel, co2: Math.min(Qf, QMAX) * 0.0864 * 0.065 };
    return N;
  }
  function foulDay() {
    const v = +P.v / 100, a = (CRUDE[P.crude] || CRUDE.tams).a;
    for (let i = 0; i < 6; i++) { if (off[i] > 0) { off[i]--; continue; } const tf = N.ex[i].tf + 273.15, dep = a * Math.pow(v, -0.66) * Math.exp(-ER * (1 / tf - 1 / TREF)), rem = GRM * Math.pow(v, 1.8); Rf[i] = Math.max(0, Rf[i] + dep - rem); }
  }

  /* ---- 3D ---- */
  slab(X, 15.8, 6.8);
  const pos = [[-5.8, -1.6], [-3.3, -1.6], [-0.8, -1.6], [4.6, -1.6], [4.4, 1.2], [1.8, 1.2]], heat = pal(X, ["#9ca3af", "#facc15", "#f97316", "#7c2d12"]);
  const exs = pos.map(([x, z], i) => { const h = hx(X, 2.0, 0.3); X.add(h.g, x, 0.05, z); X.tag(h.shell, NET[i][0] + " — дарж сонгоно", () => { X.setParam("ex", String(i)); scene(); }); h.shell.userData.i = i; return h; });
  const ds = hdrum(X, 0.55, 2.0, "#e2e8f0"); X.add(ds.g, 1.7, 0.05, -1.6); X.tag(ds.g, "Давсгүйжүүлэгч (цахилгаан талбарт): 120–145 °C-д үр ашигтай");
  const fz = new T.Group(); X.add(fz, -3.2, 0.05, 1.5);
  [[2.6, 2.4, 0.12, 0, -0.75], [0.12, 2.4, 1.6, -1.24, 0], [0.12, 2.4, 1.6, 1.24, 0]].forEach(([w, h, d, x, z]) => { const b = X.box(w, h, d, "#7c2d12", { r: 0.9 }); b.position.set(x, 0, z); fz.add(b); });
  const rf = X.box(2.6, 0.25, 1.6, "#57534e"); rf.position.y = 2.4; fz.add(rf); const sk = X.cyl(0.22, 0.26, 2.6, "#6b7280", { m: 0.4 }); sk.position.y = 2.65; fz.add(sk);
  const fls = [-0.7, 0, 0.7].map((x) => { const f = flame(X, 0.17, 1.1, fz); f.g.position.set(x, 0.12, 0); return f; }); X.tag(fz, "Атмосферийн зуух: Q = ṁ·c_p·(COT − CIT)");
  const cpath = [[-7.4, 0.55, -1.6], [6.0, 0.55, -1.6], [6.0, 0.55, 1.2], [-1.6, 0.55, 1.2], [-1.9, 0.55, 1.5]];
  pipeRun(X, cpath, 0.06, "#78716c"); const fl = flowPts(X, [cpath], isLow() ? 50 : 110, "#a16207", 0.1);
  const mon = hmi(X, 3.6, 2.2, { y0: 0.5 }); X.add(mon.g, 6.0, 0.05, 2.6, -0.6);
  const lbl = pos.map(([x, z], i) => X.label("", [x, 1.45, z]));

  /* ---- төлөв ---- */
  const cSel = X.col("#22d3ee"), cOff = X.col("#334155");
  let seed = 1, day = 0, run = null, hist = [], tacC = null, best = null, cleans = 0, cost = 0, dirty = true, scrT = 0;
  function scene() {
    const n = N || net(); exs.forEach((h, i) => { h.smat.color.copy(off[i] > 0 ? cOff : heat(clamp(Rf[i] / 1.5, 0, 1))); h.smat.emissive.copy(cSel); h.smat.emissiveIntensity = String(i) === P.ex ? 0.25 : 0; });
    lbl.forEach((l, i) => l.set(`${NET[i][0].split(" ")[0]}: ${nf(n.ex[i].tci, 0)}→${nf(n.ex[i].tco, 0)} °C`));
    fls.forEach((f) => f.set(0.4 + n.Qf / QMAX)); dirty = true;
  }
  function setChart() {
    const v = P.view, dt = +P.dt;
    if (v === "run") { X.chartCfg({ x: "Хоног", y: "°C / МВт×10", type: "line", series: [{ n: "CIT, °C", c: "#e11d48" }, { n: "Зуухны ачаалал ×10, МВт", c: "#f59e0b" }, { n: "Давсгүйжүүлэгч, °C", c: "#2563eb" }], lines: [{ y: DESAL[0], n: "давсгүйжүүлэгч min", c: "#2563eb" }] });
      X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(1, hist.map((h) => [h[0], h[2] / 100])); X.plotSet(2, hist.map((h) => [h[0], h[3]])); return; }
    if (v === "tac") { X.chartCfg({ x: "ΔT_min, K", y: "Жилийн зардал, сая $", type: "both", series: [{ n: "TAC", c: "#111827" }, { n: "Эрчим хүч", c: "#e11d48" }, { n: "Талбай (капитал)", c: "#2563eb" }], lines: best ? [{ x: best.dt, n: "оновчтой", c: "#16a34a" }] : [] });
      if (tacC) { X.plotSet(0, tacC.map((q) => [q.dt, q.tac / 1e6])); X.plotSet(1, tacC.map((q) => [q.dt, q.E / 1e6])); X.plotSet(2, tacC.map((q) => [q.dt, q.C / 1e6])); } return; }
    const r = tac(dt);
    if (v === "gcc") { X.chartCfg({ x: "Цэвэр дулааны урсгал, кВт", y: "Шилжүүлсэн T*, °C", type: "line", series: [{ n: "Их композит муруй (GCC)", c: "#7c3aed" }], lines: [{ y: r.Tp, n: "пинч", c: "#e11d48" }] }); X.plotSet(0, pta(dt).gcc); return; }
    X.chartCfg({ x: "Энтальпи H, кВт", y: "T, °C", type: "line", series: [{ n: "Халуун композит", c: "#e11d48" }, { n: "Хүйтэн композит", c: "#2563eb" }], lines: [{ y: r.Tp + dt / 2, n: "пинч (халуун)", c: "#7c3aed" }] });
    X.plotSet(0, hotC.map((p) => [p[0], p[1]])); X.plotSet(1, r.cp);
  }
  function doPta() {
    const r = tac(+P.dt), n = net(); X.step(0); X.step(1);
    X.row(["Пинч", `ΔT_min ${+P.dt} K`, `${nf(r.Tp + +P.dt / 2, 0)} / ${nf(r.Tp - +P.dt / 2, 0)} °C`, +nf(r.Qh / 1000, 2), +nf(r.Qc / 1000, 2), +nf(r.A, 0), +nf(r.tac / 1e6, 3), `зуух одоо ${nf(n.Qf / 1000, 1)} МВт`]);
    X.result(`<b>Пинчийн асуудлын хүснэгт (ΔT<sub>min</sub> = ${+P.dt} K):</b> пинч халуун ${nf(r.Tp + +P.dt / 2, 0)} °C / хүйтэн ${nf(r.Tp - +P.dt / 2, 0)} °C; хамгийн бага халаалт Q<sub>H,min</sub> = ${nf(r.Qh / 1000, 2)} МВт, хөргөлт Q<sub>C,min</sub> = ${nf(r.Qc / 1000, 2)} МВт. Бат томьёогоор талбай ≈ ${grp(r.A)} м². Одоогийн сүлжээний зуухны ачаалал ${nf(n.Qf / 1000, 2)} МВт → эрчим хүчний зөрүү ${nf((n.Qf - r.Qh) / 1000, 2)} МВт. Пинчийн гурван дүрэм: пинч дээгүүр дулааныг бүү дамжуул, пинчээс дээш хөргөлт, доош халаалт бүү хэрэглэ.`);
  }
  function doOpt() {
    tacC = []; for (let dt = 4; dt <= 60; dt += 2) tacC.push(tac(dt)); best = tacC.reduce((a, b) => (b.tac < a.tac ? b : a)); X.setParam("dt", best.dt); X.setParam("view", "tac"); setChart(); X.step(2);
    X.row(["TAC оновчлол", `түлш ${+P.fuel} $/ГЖ`, `ΔT_min* = ${best.dt} K`, +nf(best.Qh / 1000, 2), +nf(best.Qc / 1000, 2), +nf(best.A, 0), +nf(best.tac / 1e6, 3), "жилийн нийт зардал хамгийн бага"]);
    X.result(`<b>ΔT<sub>min</sub>-ийн оновчлол:</b> TAC = Q<sub>H</sub>·c<sub>түлш</sub> + Q<sub>C</sub>·c<sub>хөрг</sub> + A·c<sub>A</sub> хамгийн бага нь ΔT<sub>min</sub> ≈ <b>${best.dt} K</b> (TAC ${nf(best.tac / 1e6, 2)} сая $/жил). Түлшний үнэ өсөхөд оновчтой ΔT<sub>min</sub> багасна (илүү их талбай, бага түлш).`);
  }
  function rowRun() {
    const n = net(); X.row(["24 сар", `${(CRUDE[P.crude] || CRUDE.tams).n.split(" (")[0]}, цэвэрлэгээ ${cleans}`, `CIT ${nf(n.cit, 0)} °C`, +nf(n.Qf / 1000, 2), "—", "—", +nf(cost / 1e6, 3), n.cut < 1 ? `ачаалал ${nf(n.cut * 100, 0)} % хүртэл бууруулсан` : "зуух хязгаарт ороогүй"]);
    X.step(3); if (cleans) X.step(4);
    const worst = Rf.reduce((a, b, i) => (b > Rf[a] ? i : a), 0);
    X.result(`<b>24 сарын үр дүн:</b> CIT ${nf(hist[0]?.[1], 0)} → ${nf(n.cit, 0)} °C, зуухны ачаалал ${nf(n.Qf / 1000, 1)} МВт; нийт түлш + цэвэрлэгээний зардал ${nf(cost / 1e6, 2)} сая $. Хамгийн их бохирдол: <b>${NET[worst][0]}</b> (R<sub>f</sub> = ${nf(Rf[worst], 2)} м²K/кВт) — халуун төгсгөлийн хальсны T өндөр тул Эберт–Панчалын хуримтлал зайлуулалтаас давна. ${n.desal < DESAL[0] ? `Давсгүйжүүлэгч ${nf(n.desal, 0)} °C < ${DESAL[0]} °C — давсгүйжүүлэлтийн үр ашиг буурна.` : ""}`);
  }
  function drawScr() {
    const n = N || net(), r = tac(+P.dt);
    mon.draw((c, Wd, H) => {
      panelBg(c, Wd, H, "Халаах сүлжээ — хяналт", `${day} дэх хоног`);
      n.ex.forEach((e, i) => { const y = 78 + i * 46; txt(c, NET[i][0], 18, y, { px: 20, c: String(i) === P.ex ? "#67e8f9" : "#cbd5e1", max: 250 }); txt(c, `${nf(e.tci, 0)}→${nf(e.tco, 0)} °C`, 280, y, { px: 20, max: 200 }); hbar(c, 500, y - 10, 260, 20, Rf[i] / 1.5, off[i] > 0 ? "#64748b" : Rf[i] > 0.8 ? "#ef4444" : "#f59e0b"); txt(c, off[i] > 0 ? "цэвэрлэж байна" : `Rf ${nf(Rf[i], 2)}`, 780, y, { px: 20, max: Wd - 790 }); });
      const y0 = 78 + 6 * 46 + 10; txt(c, `CIT ${nf(n.cit, 0)} °C · зуух ${nf(n.Qf / 1000, 1)} МВт · Q_H,min ${nf(r.Qh / 1000, 1)} МВт`, 18, y0, { px: 22, c: "#fde68a", max: Wd - 36 });
      txt(c, `Давсгүйжүүлэгч ${nf(n.desal, 0)} °C · түлш ${grp(n.fuel)} $/хоног · CO₂ ${nf(n.co2, 0)} т/хоног`, 18, y0 + 40, { px: 20, c: n.desal < DESAL[0] ? "#fca5a5" : "#cbd5e1", max: Wd - 36 });
    });
  }

  const I = {
    title: "Түүхий тос халаах дулааны сүлжээ: пинч шинжилгээ, ΔT_min ба TAC, солилцуурын бохирдол ба зуухны ачаалал",
    goal: "CDU-ийн халаах сүлжээнд <b>пинчийн асуудлын хүснэгт</b>ээр хамгийн бага халаалт/хөргөлт, пинчийн температурыг олж <b>композит ба их композит муруй</b> байгуулах; <b>ΔT<sub>min</sub></b>-ийг жилийн нийт зардлаар (Бат томьёо) оновчлох; одоогийн 6 солилцуурын сүлжээг ε-NTU-аар загварчилж <b>Эберт–Панчалын бохирдол</b>ын нөлөөгөөр CIT буурах, зуухны ачаалал өсөх, давсгүйжүүлэгчийн T буурахыг 24 сараар ажиглан <b>цэвэрлэгээний хуваарь</b> гаргах.",
    kit: ["Урсгалын өгөгдөл: 8 халуун, 3 хүйтэн урсгал (T, CP)", "Хоолой-бүрхүүлт солилцуур E-101…E-106 (TEMA AES), давсгүйжүүлэгч, атмосферийн зуух", "Дулааны тэнцлийн мэдээлэл (DCS түүх), бохирдлын эсэргүүцлийн хяналт", "Эдийн засгийн өгөгдөл: түлшний үнэ, талбайн өртөг 600 $/(м²·жил) — сургалтын"],
    theory: "<p><b>Асуудлын хүснэгт:</b> халуун урсгалыг −ΔT<sub>min</sub>/2, хүйтнийг +ΔT<sub>min</sub>/2-оор шилжүүлж, интервал бүрийн цэвэр дулааныг (ΣCP<sub>х</sub> − ΣCP<sub>хүйт</sub>)·ΔT дээрээс доош каскадлана; хамгийн сөрөг каскадын утга = Q<sub>H,min</sub>, тэр цэг — <b>пинч</b>. Их композит муруй (GCC) — шилжүүлсэн T-ийн цэвэр дулааны урсгал.</p>" +
      "<p><b>Бат томьёо:</b> A<sub>min</sub> ≈ Σ<sub>k</sub> ΔH<sub>k</sub>/(U·ΔT<sub>LM,k</sub>), композит муруйн босоо интервалаар (U = 0.3 кВт/(м²·K) — бохирдлын нөөцтэй). TAC = Q<sub>H</sub>·c<sub>түлш</sub>·8400 ц + Q<sub>C</sub>·c<sub>хөрг</sub> + A·c<sub>A</sub>.</p>" +
      "<p><b>ε-NTU (эсрэг урсгал):</b> ε = (1 − e<sup>−NTU(1−C<sub>r</sub>)</sup>)/(1 − C<sub>r</sub>e<sup>−NTU(1−C<sub>r</sub>)</sup>), NTU = UA/C<sub>min</sub>, 1/U = 1/U<sub>0</sub> + R<sub>f</sub>. <b>Эберт–Панчал:</b> dR<sub>f</sub>/dt = α·v<sup>−0.66</sup>·exp(−E/(R·T<sub>хальс</sub>)) − γ·τ<sub>w</sub> (τ<sub>w</sub> ∝ v<sup>1.8</sup>), E = 48 кДж/моль; хальсны T босгоос доош бохирдол өсөхгүй («босго загвар»). Тохиромжгүй тос холиход (CII өндөр) асфальтен тунаж α өснө. Зуухны ачаалал Q = ṁc<sub>p</sub>(COT − CIT), хязгаар 20.5 МВт.</p>",
    safety: "Солилцуурыг цэвэрлэхийн өмнө тусгаарлах (хос хаалт + сохор фланц), хоослох, уураар үлээх, хийн шинжилгээ хий (H₂S, LEL). Пирофор төмрийн сульфид агаарт өөрөө асна — норгосон байлга. Усан цацлагаар (≈ 700 бар) цэвэрлэхэд хамгаалалтын хувцас, бүс тусгаарлалт.",
    steps: ["Урсгалын өгөгдлөөр пинчийн асуудлын хүснэгтийг тооцно", "Композит ба их композит муруйгаар пинч, Q<sub>H,min</sub>, Q<sub>C,min</sub>-ийг уншина", "ΔT<sub>min</sub>-ийг TAC-аар оновчилж түлшний үнийн нөлөөг шалгана", "Одоогийн сүлжээг 24 сар ажиллуулж CIT, зуухны ачаалал, давсгүйжүүлэгчийн T-г ажиглана", "Цэвэрлэгээний хуваарь (гар/автомат) гаргаж зардлыг харьцуулна"],
    params: [
      { k: "dt", n: "ΔT_min", u: "K", min: 4, max: 60, step: 1, v: 20 },
      { k: "fuel", n: "Түлшний үнэ", u: "$/ГЖ", min: 3, max: 20, step: 0.5, v: 8 },
      { k: "crude", n: "Түүхий тос", opts: Object.keys(CRUDE).map((k) => [k, CRUDE[k].n]), v: "tams" },
      { k: "v", n: "Ачаалал (урсгал)", u: "%", min: 70, max: 110, step: 1, v: 100 },
      { k: "ex", n: "Сонгосон солилцуур", opts: NET.map((e, i) => [String(i), e[0]]), v: "5" },
      { k: "auto", n: "Rf > 0.8 бол автоматаар цэвэрлэх", bool: true, v: false },
      { k: "view", n: "График", opts: [["comp", "Композит муруй"], ["gcc", "Их композит муруй"], ["tac", "TAC ↔ ΔT_min"], ["run", "24 сарын CIT"]], v: "comp" },
    ],
    actions: [{ k: "pta", n: "Пинчийн тооцоо", pri: true, icon: "zap" }, { k: "opt", n: "ΔT_min оновчлох (TAC)", icon: "search" }, { k: "run", n: "24 сар ажиллуулах", icon: "play" }, { k: "clean", n: "Сонгосныг цэвэрлэх", icon: "drop" }, { k: "fresh", n: "Бүх сүлжээ цэвэр", icon: "reset" }],
    chart: { x: "Энтальпи H, кВт", y: "T, °C", type: "line", series: [{ n: "Халуун композит" }, { n: "Хүйтэн композит" }] },
    cols: ["Тооцоо", "Нөхцөл", "Пинч / CIT", "Q_H, МВт", "Q_C, МВт", "A, м²", "Зардал, сая $", "Тайлбар"],
    view: { pos: [0.2, 9.6, 12.6], target: [0.2, 0.8, 0] },
    reset() { seed = newSeed(); Rf = new Float64Array(6); off = new Int16Array(6); day = 0; run = null; hist = []; tacC = null; best = null; cleans = 0; cost = 0; net(); scene(); setChart(); X.result(null); },
    onParam(k) { if (k === "view") { setChart(); return; } if (k === "fuel") tacC = null; net(); scene(); setChart(); },
    onAction(k) {
      if (k === "pta") { doPta(); setChart(); }
      else if (k === "opt") doOpt();
      else if (k === "run") { if (run) return; day = 0; cost = 0; cleans = 0; Rf.fill(0); off.fill(0); net(); hist = [[0, N.cit, N.Qf, N.desal]]; run = { acc: 0 }; X.setParam("view", "run"); setChart(); X.act("run", { n: "Ажиллаж байна…", on: true }); }
      else if (k === "clean") { const i = clamp(+P.ex | 0, 0, 5); if (off[i] > 0) return; Rf[i] = 0; off[i] = 4; cleans++; cost += 25000; net(); scene(); X.step(4); X.note(`${NET[i][0]} — 4 хоног тойруулж цэвэрлэнэ (25 000 $)`); }
      else if (k === "fresh") { Rf.fill(0); off.fill(0); net(); scene(); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); if (!N) return; fls.forEach((f) => f.update(t)); fl.v[0] = 3 * +P.v / 100; fl.update(dt);
      if (run) {
        run.acc += dt; let adv = false;
        while (run.acc >= 1 / 90 && day < 730) { run.acc -= 1 / 90; day++; adv = true; foulDay();
          if (P.auto) for (let i = 0; i < 6; i++) if (Rf[i] > 0.8 && off[i] === 0) { Rf[i] = 0; off[i] = 4; cleans++; cost += 25000; }
          net(); cost += N.fuel + (1 - N.cut) * 4300 * 8; if (day % 5 === 0) hist.push([day, N.cit, N.Qf, N.desal]); }
        if (adv) { scene(); if (day % 15 === 0) setChart(); }
        if (day >= 730) { run = null; X.act("run", { n: "24 сар ажиллуулах", on: false }); setChart(); rowRun(); }
      }
      scrT += dt; if (dirty && scrT > 0.2) { scrT = 0; dirty = false; drawScr(); }
    },
    read() { const n = N || net(); return [["CIT", nf(n.cit, 1), "°C"], ["Зуухны ачаалал", nf(n.Qf / 1000, 2), "МВт"], ["Давсгүйжүүлэгч", nf(n.desal, 0), "°C"], ["Түлш", grp(n.fuel), "$/хоног"], ["CO₂", nf(n.co2, 0), "т/хоног"], ["Хоног", day], ["Сонгосон Rf", nf(Rf[clamp(+P.ex | 0, 0, 5)], 3), "м²K/кВт"]]; },
    busy: () => !!run,
    snap: () => ({ seed, day, run: !!run, rf: Array.from(Rf, (v) => +v.toFixed(4)), off: Array.from(off), cleans, cost: Math.round(cost), hist: hist.slice(-150).map((h) => h.map((v) => +(+v).toFixed(1))) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (+s.seed >>> 0) || seed; day = num(s.day, 0, 730, 0) | 0; cleans = num(s.cleans, 0, 999, 0) | 0; cost = num(s.cost, 0, 1e10, 0);
      if (Array.isArray(s.rf) && s.rf.length === 6) s.rf.forEach((v, i) => (Rf[i] = num(v, 0, 10, 0))); if (Array.isArray(s.off) && s.off.length === 6) s.off.forEach((v, i) => (off[i] = num(v, 0, 4, 0) | 0));
      if (Array.isArray(s.hist)) hist = s.hist.slice(-150).filter((h) => Array.isArray(h) && h.length === 4).map((h) => h.map((v) => num(v, -1e3, 1e6, 0)));
      if (s.run && day < 730) { if (!run) { run = { acc: 0 }; X.act("run", { n: "Ажиллаж байна…", on: true }); } } else if (run) { run = null; X.act("run", { n: "24 сар ажиллуулах", on: false }); }
      net(); scene(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= fcc — каталитик крекинг: райзер–регенераторын дулааны тэнцэл ======================= */
M.fcc = (X) => {
  const P = X.p;
  const F = 100, INV = 200, TRMAX = 760, COMAX = 9, AIRMAX = 85, WGCMAX = 26, TREF = 793.15, ER = 8.314e-3;
  // 4 бүлгийн кинетик (VGO → бензин, хий, кокс; бензин → хий): k (C/O·с⁻¹-ээр, 520 °C), E (кДж/моль) — сургалтын утга
  const KIN = [[0.135, 60], [0.040, 75], [0.0122, 45], [0.0062, 125]], ALPHA = 0.15, TAU_R = 2.5;
  function riser(CO, T, act) {
    const Tk = T + 273.15, k = KIN.map(([k0, E]) => k0 * Math.exp(-E / ER * (1 / Tk - 1 / TREF)) * act);
    let y1 = 1, y2 = 0, y3 = 0, y4 = 0; const n = 50, h = TAU_R / n;
    for (let i = 0; i < n; i++) { const ph = Math.exp(-ALPHA * (i + 0.5) * h) * CO, r = y1 * y1 * ph, d1 = -(k[0] + k[1] + k[2]) * r, d2 = k[0] * r - k[3] * y2 * ph; y3 += (k[1] * r + k[3] * y2 * ph) * h; y4 += k[2] * r * h; y1 += d1 * h; y2 += d2 * h; }
    return { y1, gso: y2, gas: y3, ck: y4 };
  }
  // e-cat: нас (хоног), Ni, V (ppm) → идэвх (MAT-ийн k-д үржвэр)
  const actOf = (age, V) => clamp((1 / (1 + 0.008 * age)) / 0.652 * Math.exp(-(V - 3000) / 15000), 0.05, 2);
  const matOf = (a) => 100 * 2.6 * a / (1 + 2.6 * a);
  function solve(o) {
    const act = actOf(o.age, o.V), full = o.burn === "full", dHc = full ? 33000 : 24000, ac = full ? 13.5 : 10.2, cool = o.cool ? 0.15 : 0, Tv = 360;
    const qf = 2.7 * Math.max(0, Tv - o.tf) + 260 + 2.95 * (o.rot - Tv) + 0.03 * 2.1 * (o.rot - 200); let sol = null;
    const g = (Treg) => {
      let CO = 6; for (let k = 0; k < 14; k++) { const r = riser(CO, o.rot + 12, act); CO = (qf + 450 * (1 - r.y1)) / (1.15 * (Treg - o.rot)); CO = clamp(CO, 0.5, 40); }
      const r = riser(CO, o.rot + 12, act), extra = 0.006 * o.ccr + 0.0007 * CO + o.Ni * 1.5e-6, coke = r.ck + extra, Q = qf + 450 * (1 - r.y1);
      sol = { CO, r, coke, extra, Q, Treg, act }; return coke * (dHc * 0.97 * (1 - cool) - ac * 1.08 * (Treg - 200)) - Q;
    };
    const Tr = bisect(g, o.rot + 40, 900, 44); g(Tr);
    const s = sol, conv = 1 - s.r.y1, lco = Math.max(0, 0.7 * s.r.y1 - s.extra * 0.6), slurry = Math.max(0, 0.3 * s.r.y1 - s.extra * 0.4);
    const h2 = o.Ni * 4e-7, lpg = 0.72 * s.r.gas, dry = 0.28 * s.r.gas + h2, air = s.coke * F * ac, wgc = (lpg + dry) * F;
    const lim = []; if (s.Treg > TRMAX) lim.push(`T_reg ${nf(s.Treg, 0)} > ${TRMAX} °C`); if (s.CO > COMAX) lim.push(`C/O ${nf(s.CO, 1)} > ${COMAX} (гулсах хавхлагын ΔP)`);
    if (air > AIRMAX) lim.push(`агаар ${nf(air, 0)} > ${AIRMAX} т/ц`); if (wgc > WGCMAX) lim.push(`нойтон хийн компрессор ${nf(wgc, 1)} > ${WGCMAX} т/ц`);
    return { ...s, conv, gso: s.r.gso, lpg, dry, lco, slurry, air, wgc, lim, mat: matOf(act), Treg: s.Treg };
  }
  const opts = () => ({ rot: +P.rot, tf: +P.tf, ccr: +P.ccr, burn: P.burn, cool: !!P.cool, age: ec.age, Ni: ec.Ni, V: ec.V });

  /* ---- 3D ---- */
  slab(X, 15.8, 6.8);
  const rg = tower(X, [[0, 0], [1.25, 0.02], [1.25, 3.0], [0.95, 3.5], [0.95, 4.2], [0.5, 4.5], [0.001, 4.55]], "#cbd0d6", { pl0: 1.8, pls: 1.9 }); X.add(rg.g, -2.8, 0.05, -0.5);
  X.tag(rg.shell, "Регенератор: коксыг агаараар шатаана (бүрэн/хагас), циклонууд, хийн ус хөргөгч");
  const glowM = own(X, "#7c2d12", { e: "#ff6a1a", ei: 0.4 }), glow = new T.Mesh(new T.CylinderGeometry(1.27, 1.27, 0.8, 30, 1, true), glowM); glow.position.set(-2.8, 1.2, -0.5); X.g.add(glow);
  const rx = tower(X, [[0, 2.3], [0.42, 2.32], [0.42, 4.9], [0.9, 5.3], [0.9, 6.6], [0.5, 7.0], [0.001, 7.05]], "#d6d9de", { pl0: 3.4, pls: 1.6 }); X.add(rx.g, 2.2, 0.05, -0.5);
  X.tag(rx.shell, "Реактор (сепаратор) ба уураар үлээгч (stripper)");
  const RP = [[-2.8, 0.5, 0.75], [-1.2, 0.5, 0.75], [0.6, 0.5, 0.75], [0.6, 6.0, 0.75], [1.5, 6.3, -0.2]], SP = [[2.2, 2.35, -0.5], [2.2, 1.6, -0.5], [0.0, 1.6, -0.5], [-1.5, 2.1, -0.5]];
  pipeRun(X, [[-2.8, 0.5, -0.5], ...RP], 0.13, "#9ca3af"); pipeRun(X, SP, 0.12, "#9ca3af");
  const svA = X.box(0.3, 0.34, 0.34, "#1d4ed8"); X.add(svA, -1.0, 0.33, 0.75); X.tag(svA, "Регенерацлагдсан катализаторын гулсах хавхлага (ROT-ийн удирдлага)");
  const svB = X.box(0.3, 0.34, 0.34, "#1d4ed8"); X.add(svB, 1.0, 1.43, -0.5); X.tag(svB, "Ажилласан катализаторын гулсах хавхлага (түвшин)");
  const fn = X.cyl(0.08, 0.08, 0.7, "#f59e0b"); fn.rotation.z = Math.PI / 2; X.add(fn, 0.25, 1.1, 0.75); X.tag(fn, "Тэжээлийн шүршүүр (VGO + уур)");
  const cat = flowPts(X, [[[-2.8, 0.5, -0.5], ...RP, [2.2, 6.0, -0.5], [2.2, 2.6, -0.5], ...SP, [-2.8, 1.8, -0.5]]], isLow() ? 120 : 260, "#fdba74", 0.09);
  const stk = X.cyl(0.3, 0.36, 7.5, "#6b7280", { m: 0.4 }); X.add(stk, -6.4, 0.05, -1.4); pipeRun(X, [[-2.8, 4.55, -0.5], [-2.8, 5.2, -0.5], [-6.4, 5.2, -1.4]], 0.16, "#78716c");
  const smoke = puffs(X, -6.4, 7.6, -1.4, isLow() ? 50 : 110, "#9ca3af", 0.7);
  const ab = X.rbox(1.2, 0.8, 0.9, 0.08, "#2563eb"); X.add(ab, -5.2, 0.05, 1.6); pipeRun(X, [[-4.6, 0.45, 1.6], [-2.8, 0.45, 1.6], [-2.8, 0.45, 0.6]], 0.1, "#60a5fa"); X.tag(ab, "Агаарын үлээгч (хязгаар 85 т/ц)");
  const mf = tower(X, [[0, 0], [0.7, 0.02], [0.7, 5.6], [0.4, 6.0], [0.001, 6.05]], "#cfd5dc"); X.add(mf.g, 5.6, 0.05, -0.9); X.tag(mf.shell, "Үндсэн фракцлагч: бензин, LCO, лаг тос, хий → нойтон хийн компрессор");
  pipeRun(X, [[2.2, 7.05, -0.5], [2.2, 7.4, -0.5], [5.0, 7.4, -0.9], [5.0, 4.0, -0.9]], 0.15, "#a8a29e");
  const mon = hmi(X, 3.6, 2.2, { y0: 0.5 }); X.add(mon.g, 3.8, 0.05, 2.6, -0.2);

  /* ---- төлөв ---- */
  const cHot = X.col("#fb7185"), cNorm = X.col("#fdba74");
  let seed = 1, ec = { age: 66.7, Ni: 1600, V: 3000 }, S = null, sweep = null, hist = [], run = null, dirty = true, scrT = 0;
  const ssEcat = () => { const mk = +P.mk, kk = mk / INV, met = +P.met; ec = { age: 1 / kk, Ni: F * 24 * met / 3 / INV / kk, V: F * 24 * met * 2 / 3 / INV / kk }; };
  function calc() { S = solve(opts()); dirty = true; scene(); return S; }
  function scene() {
    const s = S; if (!s) return; glowM.emissiveIntensity = clamp((s.Treg - 600) / 180, 0.1, 1.4); cat.v[0] = clamp(s.CO, 1, 12) * 0.9;
    cat.mt.color.copy(s.Treg > TRMAX ? cHot : cNorm); svA.material = X.mat(s.CO > COMAX ? "#dc2626" : "#1d4ed8");
  }
  function setChart() {
    if (P.view === "days") { X.chartCfg({ x: "Хоног", y: "MAT, % / метал ×100 ppm", type: "line", series: [{ n: "MAT идэвх", c: "#16a34a" }, { n: "Ni ×100 ppm", c: "#64748b" }, { n: "V ×100 ppm", c: "#7c3aed" }, { n: "Бензин, %", c: "#f59e0b" }], lines: [] });
      [1, 2, 3, 4].forEach((k, i) => X.plotSet(i, hist.map((h) => [h[0], h[k]]))); return; }
    X.chartCfg({ x: "ROT, °C", y: "Гарц, масс %", type: "both", series: [{ n: "Бензин", c: "#f59e0b" }, { n: "LPG", c: "#2563eb" }, { n: "Хуурай хий", c: "#64748b" }, { n: "Кокс", c: "#111827" }, { n: "Хувирал", c: "#16a34a" }], lines: S ? [{ x: +P.rot, n: "ROT", c: "#e11d48" }] : [] });
    if (sweep) { const k = ["gso", "lpg", "dry", "coke", "conv"]; k.forEach((f, i) => X.plotSet(i, sweep.map((q) => [q.rot, q[f] * 100]))); }
  }
  function record(tag) {
    const s = S; X.row([+P.rot, +nf(s.Treg, 0), +nf(s.CO, 2), +nf(s.conv * 100, 1), +nf(s.gso * 100, 1), +nf(s.lpg * 100, 1), +nf(s.dry * 100, 2), +nf(s.coke * 100, 2), tag || (s.lim.length ? s.lim[0] : "хязгаарт ороогүй ✔")]);
  }
  function doHB() {
    calc(); record(); X.step(0); if (P.burn === "partial" || P.cool) X.step(3);
    const s = S; X.result(`<b>Дулааны тэнцэл:</b> райзерт хэрэгтэй дулаан ${nf(s.Q, 0)} кДж/кг тэжээл = кокс ${nf(s.coke * 100, 2)} % × цэвэр шаталтын дулаан → <b>T<sub>reg</sub> = ${nf(s.Treg, 0)} °C</b>, <b>C/O = ${nf(s.CO, 2)}</b> (ROT-ийг гулсах хавхлага барина). Кокс: катализын ${nf(s.r.ck * 100, 2)} + CCR ${nf(0.6 * +P.ccr, 2)} + үлээгчийн ${nf(0.07 * s.CO, 2)} + металлын ${nf(ec.Ni * 1.5e-4, 2)} %. Хувирал ${nf(s.conv * 100, 1)} %, бензин ${nf(s.gso * 100, 1)} %, MAT ${nf(s.mat, 1)}. ${s.lim.length ? "<b>Хязгаар:</b> " + s.lim.join("; ") + "." : "Бүх хязгаарт багтаж байна."} Кокс «өөрөө тохируулагддаг»: T<sub>reg</sub> өсвөл C/O буурч, кокс багасна.`);
  }
  function doSweep() {
    sweep = []; for (let rot = 490; rot <= 560; rot += 5) { const s = solve({ ...opts(), rot }); sweep.push({ rot, gso: s.gso, lpg: s.lpg, dry: s.dry, coke: s.coke, conv: s.conv, Treg: s.Treg, ok: !s.lim.length }); }
    const ok = sweep.filter((q) => q.ok), best = (ok.length ? ok : sweep).reduce((a, b) => (b.gso > a.gso ? b : a)); X.setParam("view", "rot"); setChart(); X.step(1);
    X.row([best.rot, +nf(best.Treg, 0), "—", +nf(best.conv * 100, 1), +nf(best.gso * 100, 1), +nf(best.lpg * 100, 1), +nf(best.dry * 100, 2), +nf(best.coke * 100, 2), "ROT шүүрдэлт: бензины оргил"]);
    X.result(`<b>ROT-ийн шүүрдэлт:</b> бензины гарц ROT ≈ <b>${best.rot} °C</b>-д дээд (${nf(best.gso * 100, 1)} %) — түүнээс дээш хувирал өссөөр ч бензин <b>хэт крекинг</b>ээр (E ≈ 125 кДж/моль, бусдаасаа өндөр) LPG, хуурай хий болж буурна. ${ok.length < sweep.length ? "Зарим ROT-д хязгаар (T_reg, агаар, компрессор) зөрчигдсөн — улаан шугамаас хэтрүүлэлгүй сонго." : ""}`);
  }
  function doMat() {
    const r = rng(seed ^ (hist.length * 977)), m = matOf(actOf(ec.age, ec.V)) + 0.6 * r.g();
    X.row([+P.rot, "—", "—", "—", "—", "—", "—", "—", `e-cat: MAT ${nf(m, 1)}, Ni ${grp(ec.Ni)}, V ${grp(ec.V)} ppm, нас ${nf(ec.age, 0)} х`]); X.step(2);
    X.result(`<b>Тэнцвэрт катализатор (ASTM D3907 MAT):</b> ${nf(m, 1)} масс % хувирал. Нас ≈ ${nf(ec.age, 0)} хоног (INV/нөхөлт = ${INV}/${+P.mk}), Ni ${grp(ec.Ni)} ppm (дегидрогенжүүлэлт → H₂, кокс), V ${grp(ec.V)} ppm (цеолитын бүтцийг эвдэнэ → идэвх буурна). Нөхөлтийг нэмэхэд нас ба метал буурна, катализаторын зардал өснө.`);
  }
  function drawScr() {
    const s = S; if (!s) return;
    mon.draw((c, Wd, H) => {
      panelBg(c, Wd, H, "FCC — дулааны тэнцэл", P.burn === "full" ? "бүрэн шаталт" : "хагас шаталт (CO)");
      const L1 = [["ROT", `${+P.rot} °C`], ["T_reg", `${nf(s.Treg, 0)} °C`], ["C/O", nf(s.CO, 2)], ["Агаар", `${nf(s.air, 0)} т/ц`], ["Нойтон хий", `${nf(s.wgc, 1)} т/ц`], ["MAT", nf(s.mat, 1)]];
      const L2 = [["Хувирал", `${nf(s.conv * 100, 1)} %`], ["Бензин", `${nf(s.gso * 100, 1)} %`], ["LPG", `${nf(s.lpg * 100, 1)} %`], ["Хуурай хий", `${nf(s.dry * 100, 2)} %`], ["LCO / лаг", `${nf(s.lco * 100, 1)} / ${nf(s.slurry * 100, 1)} %`], ["Кокс", `${nf(s.coke * 100, 2)} %`]];
      const rh = (H - 140) / 6; L1.forEach(([a, b], i) => { txt(c, a, 20, 80 + i * rh, { px: 22, c: "#93c5fd", max: 170 }); txt(c, b, 200, 80 + i * rh, { px: 24, c: "#f8fafc", max: 290 }); });
      L2.forEach(([a, b], i) => { txt(c, a, 520, 80 + i * rh, { px: 22, c: "#93c5fd", max: 170 }); txt(c, b, 700, 80 + i * rh, { px: 24, c: "#f8fafc", max: Wd - 715 }); });
      txt(c, s.lim.length ? "⚠ " + s.lim[0] : "Бүх хязгаарт багтаж байна", 20, H - 34, { px: 22, c: s.lim.length ? "#fca5a5" : "#86efac", max: Wd - 40 });
    });
  }

  const I = {
    title: "Каталитик крекинг (FCC): райзер–регенераторын дулааны тэнцэл, коксын баланс, C/O, бензины хэт крекинг, катализаторын идэвх",
    goal: "VGO-г цеолит катализатор дээр крекинглэх <b>райзерийн 4 бүлгийн кинетик</b>ийг <b>регенераторын дулааны тэнцэл</b>тэй холбож T<sub>reg</sub>, <b>C/O</b>, хувирал, гарцыг тодорхойлох; ROT-ийн шүүрдэлтээр <b>бензины хэт крекинг</b>ийн оргилыг олох; тэжээлийн CCR, металл, бүрэн/хагас шаталт, катализаторын хөргөгчийн нөлөөг шинжлэх; <b>тэнцвэрт катализатор</b>ын нас, Ni/V, MAT идэвхийг нөхөлтөөр удирдах — T<sub>reg</sub> ≤ 760 °C, агаарын үлээгч, нойтон хийн компрессор, гулсах хавхлагын хязгаарт багтах.",
    kit: ["Райзер (τ ≈ 2.5 с), реактор-сепаратор, уураар үлээгч, регенератор (каталазаторын нөөц 200 т)", "Регенерацлагдсан ба ажилласан катализаторын гулсах хавхлага, тэжээлийн шүршүүр", "Агаарын үлээгч, яндангийн хий, үндсэн фракцлагч, нойтон хийн компрессор", "Лаборатори: MAT (ASTM D3907), e-cat Ni/V (XRF), тэжээлийн CCR (D4530)"],
    theory: "<p><b>Райзерийн кинетик (4 бүлэг):</b> dy₁/dt = −(k₁ + k₂ + k₃)·y₁²·φ, dy₂/dt = (k₁y₁² − k₄y₂)·φ, φ = (C/O)·e<sup>−αt</sup> (коксоор идэвх буурах), k<sub>i</sub> = k<sub>i0</sub>·exp(−E<sub>i</sub>/R·(1/T − 1/793)); E: бензин 60, хий 75, кокс 45, бензин→хий 125 кДж/моль (сургалтын). Хувирал = 1 − y₁.</p>" +
      "<p><b>Дулааны тэнцэл:</b> райзер — C·c<sub>p,кат</sub>·(T<sub>reg</sub> − ROT) = ṁ<sub>т</sub>[c<sub>p</sub>(ΔT) + ΔH<sub>уур</sub>] + ΔH<sub>крекинг</sub>·X; регенератор — кокс·(ΔH<sub>шат</sub>·0.97 − a·c<sub>p,агаар</sub>·(T<sub>reg</sub> − 200)) = райзерын дулаан (бүрэн шаталт ΔH ≈ 33 МЖ/кг, хагас ≈ 24; хөргөгч 15 %). Кокс = катализын + 0.6·CCR + үлээгчийн 0.07·C/O + металлын → T<sub>reg</sub>-ийг хуваах аргаар олно.</p>" +
      "<p><b>Тэнцвэрт катализатор:</b> нас = INV/нөхөлт; Ni, V = (тэжээлийн метал × тэжээл)/(нөхөлт) — хуримтлал; идэвх ∝ 1/(1 + 0.008·нас)·exp(−(V − 3000)/15000); MAT = 100·K/(1 + K), K = 2.6·идэвх.</p>",
    safety: "Регенератор 700 °C+, катализаторын тоос: хамгаалалтын хувцас, амьсгалын маск. Гулсах хавхлагын ΔP урвуу болбол (урвуу урсгал) агаар реакторт орж тэсрэлт болно — ΔP-ийн хамгаалалтын түгжээ. Хагас шаталтын яндангийн хийд CO их — CO-ийн зуух/шатаагчаар шатаана; дараа шаталт (afterburn) циклоныг гэмтээнэ.",
    steps: ["Анхны горимд дулааны тэнцлийг шийдэж T<sub>reg</sub>, C/O, гарцыг бүртгэнэ", "ROT-ийг шүүрдэж бензины оргил ба хэт крекингийг тогтооно", "Тэнцвэрт катализаторын MAT, Ni, V, насыг шинжилнэ", "Хүнд тэжээл (CCR ↑)-д хагас шаталт эсвэл хөргөгчөөр T<sub>reg</sub>-ийг бууруулна", "60 хоног нөхөлтийг өөрчилж идэвхийн чиг хандлагыг харна"],
    params: [
      { k: "rot", n: "Райзерийн гаралтын T (ROT)", u: "°C", min: 490, max: 560, step: 1, v: 520 },
      { k: "tf", n: "Тэжээлийн урьдчилсан халаалт", u: "°C", min: 160, max: 360, step: 5, v: 250 },
      { k: "ccr", n: "Тэжээлийн CCR", u: "масс %", min: 0.2, max: 6, step: 0.1, v: 1.0 },
      { k: "met", n: "Тэжээлийн Ni+V", u: "ppm", min: 0.5, max: 30, step: 0.5, v: 4 },
      { k: "mk", n: "Шинэ катализаторын нөхөлт", u: "т/хоног", min: 0.5, max: 8, step: 0.1, v: 3 },
      { k: "burn", n: "Регенераторын горим", opts: [["full", "Бүрэн шаталт (CO₂)"], ["partial", "Хагас шаталт (CO/CO₂)"]], v: "full" },
      { k: "cool", n: "Катализаторын хөргөгч", bool: true, v: false },
      { k: "view", n: "График", opts: [["rot", "Гарц ↔ ROT"], ["days", "e-cat-ийн чиг хандлага"]], v: "rot" },
    ],
    actions: [{ k: "hb", n: "Дулааны тэнцлийг шийдэх", pri: true, icon: "fire" }, { k: "sweep", n: "ROT шүүрдэх", icon: "search" }, { k: "mat", n: "e-cat дээж (MAT)", icon: "flask" }, { k: "days", n: "60 хоног ажиллуулах", icon: "play" }],
    chart: { x: "ROT, °C", y: "Гарц, масс %", type: "both", series: [{ n: "Бензин" }, { n: "LPG" }, { n: "Хуурай хий" }, { n: "Кокс" }, { n: "Хувирал" }] },
    cols: ["ROT, °C", "T_reg, °C", "C/O", "Хувирал, %", "Бензин, %", "LPG, %", "Хуурай хий, %", "Кокс, %", "Дүгнэлт"],
    view: { pos: [0.4, 8.8, 13.8], target: [0, 3.0, 0] },
    reset() { seed = newSeed(); ssEcat(); sweep = null; hist = []; run = null; calc(); setChart(); X.result(null); },
    onParam(k) { if (k === "view") { setChart(); return; } calc(); if (k !== "rot") sweep = null; setChart(); },
    onAction(k) {
      if (k === "hb") doHB(); else if (k === "sweep") doSweep(); else if (k === "mat") doMat();
      else if (k === "days") { if (run) return; run = { d: 0, acc: 0 }; hist = [[0, S.mat, ec.Ni / 100, ec.V / 100, S.gso * 100]]; X.setParam("view", "days"); setChart(); X.act("days", { n: "Ажиллаж байна…", on: true }); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); if (!S) return; cat.update(dt); smoke.update(dt, clamp((S.air || 60) / 90, 0.3, 1), 0.5);
      if (run) {
        run.acc += dt; let adv = false;
        while (run.acc >= 0.05 && run.d < 60) { run.acc -= 0.05; run.d++; adv = true; const met = +P.met, kk = +P.mk / INV;
          ec.age += 1 - kk * ec.age; ec.Ni += F * 24 * met / 3 / INV - kk * ec.Ni; ec.V += F * 24 * met * 2 / 3 / INV - kk * ec.V; S = solve(opts()); hist.push([run.d, S.mat, ec.Ni / 100, ec.V / 100, S.gso * 100]); }
        if (adv) { dirty = true; scene(); if (run.d % 5 === 0) setChart(); }
        if (run.d >= 60) { run = null; X.act("days", { n: "60 хоног ажиллуулах", on: false }); setChart(); record(`60 хоног: MAT ${nf(S.mat, 1)}, нас ${nf(ec.age, 0)} х`); X.step(4);
          X.result(`<b>60 хоногийн e-cat:</b> MAT ${nf(hist[0][1], 1)} → ${nf(S.mat, 1)}, Ni ${grp(hist[0][2] * 100)} → ${grp(ec.Ni)} ppm, V ${grp(hist[0][3] * 100)} → ${grp(ec.V)} ppm; бензин ${nf(hist[0][4], 1)} → ${nf(S.gso * 100, 1)} %. Тогтворжих хугацааны тогтмол τ = INV/нөхөлт = ${nf(INV / +P.mk, 0)} хоног — нөхөлтийн өөрчлөлт хэдэн сарын дараа бүрэн илэрнэ.`); }
      }
      scrT += dt; if (dirty && scrT > 0.2) { scrT = 0; dirty = false; drawScr(); }
    },
    read() { const s = S; if (!s) return []; return [["T_reg", nf(s.Treg, 0), "°C"], ["C/O", nf(s.CO, 2)], ["Хувирал", nf(s.conv * 100, 1), "%"], ["Бензин", nf(s.gso * 100, 1), "%"], ["Кокс", nf(s.coke * 100, 2), "%"], ["Агаар", nf(s.air, 0), "т/ц"], ["MAT", nf(s.mat, 1)], ["e-cat Ni / V", `${grp(ec.Ni)} / ${grp(ec.V)}`, "ppm"]]; },
    busy: () => !!run,
    snap: () => ({ seed, ec: [ec.age, ec.Ni, ec.V].map((v) => +v.toFixed(2)), run: run ? run.d : -1, hist: hist.slice(-61).map((h) => h.map((v) => +(+v).toFixed(2))) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (+s.seed >>> 0) || seed;
      if (Array.isArray(s.ec) && s.ec.length === 3) ec = { age: num(s.ec[0], 1, 2000, 66.7), Ni: num(s.ec[1], 0, 1e5, 1600), V: num(s.ec[2], 0, 1e5, 3000) };
      if (Array.isArray(s.hist)) hist = s.hist.slice(-61).filter((h) => Array.isArray(h) && h.length === 5).map((h) => h.map((v) => num(v, 0, 1e4, 0)));
      const d = num(s.run, -1, 60, -1) | 0; if (d >= 0 && d < 60) { if (!run) X.act("days", { n: "Ажиллаж байна…", on: true }); run = { d, acc: 0 }; } else if (run) { run = null; X.act("days", { n: "60 хоног ажиллуулах", on: false }); }
      calc(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= treat — Мерокс (меркаптан), Клаусын хүхэр гаргах байгууламж ======================= */
M.treat = (X) => {
  const P = X.p;
  // Мерокс: меркаптаны найрлага (мол хэсэг C1…C6+), шүлтэнд тархах коэффициент K (10 % NaOH, 40 °C) — сургалтын утга
  const RSH = { lpg: { n: "LPG (шингэрүүлсэн хий) — ялгах", mix: [0.55, 0.35, 0.09, 0.01, 0, 0], spec: 10 }, ker: { n: "Керосин (Jet A-1) — исэлдүүлэх", mix: [0, 0, 0.05, 0.15, 0.3, 0.5], spec: 5 } };
  const KP = [160, 40, 10, 2.4, 0.6, 0.12];
  /* ---- Клаус: адиабат тэнцвэр (2H₂S + SO₂ ⇌ 2H₂O + 3/x Sₓ, хүхрийг конденсацлагдсан гэж үзнэ) ---- */
  const PT = 1.5, CPG = 33, DHR = 108000, lnK = (T) => -12.0 + 11800 / T;
  function conv(n, Tin) {
    const N0 = n.h + n.s + n.w + n.i, xm = Math.min(n.h / 2, n.s) * 0.9999;
    const f = (x) => { const Nn = N0 - 3 * x, T = Tin + 273.15 + x * DHR / (N0 * CPG); return Math.log((n.w + 2 * x) ** 2 * Nn / ((n.h - 2 * x) ** 2 * (n.s - x) * PT)) - lnK(T); };
    let a = 0, b = xm; if (xm <= 0) b = 0; else if (f(b) < 0) a = b; else for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; }
    const x = a, Nn = N0 - 3 * x; return { x, Tout: Tin + x * DHR / (N0 * CPG), h: n.h - 2 * x, s: n.s - x, w: n.w + 2 * x, i: n.i, N: Nn };
  }
  const tdew = (x, Nn) => { const pS = Math.max(1e-9, (3 * x / 8) / Nn * PT); return 1 / (1 / 717.8 - Math.log(pS) / 8342) - 273.15; };
  function claus(o) {
    const H = 100 * o.h2s / 100, C = 100 - H, O2 = 0.5 * H * o.air, b = Math.min(H, O2 / 1.5); let n = { h: H - b, s: b, w: b, i: C + O2 * 79 / 21 };
    const xt = 0.66 * Math.min(n.h / 2, n.s); n = { h: n.h - 2 * xt, s: n.s - xt, w: n.w + 2 * xt, i: n.i }; let Sx = 3 * xt; const st = [];
    for (let k = 0; k < o.nc; k++) { const Tin = k === 0 ? o.t1 : o.t2 - (k - 1) * 10, r = conv(n, Tin); Sx += 3 * r.x; st.push({ Tin, Tout: r.Tout, Td: tdew(r.x, r.N) }); n = { h: r.h, s: r.s, w: r.w, i: r.i }; }
    const hyd = clamp((st[0].Tout - 260) / 50, 0, 1), cosL = 0.012 * C / 10 * (1 - hyd), rec = clamp(Sx / H - cosL, 0, 1);
    return { rec, st, ratio: n.s > 1e-9 ? n.h / n.s : 99, tailH: n.h, tailS: n.s, hyd, Sth: 3 * xt / H };
  }
  const air0 = () => clamp(+P.air / 100, 0.8, 1.2);
  function merox(o) {
    const f = RSH[o.feed], Kc = Math.sqrt(o.naoh / 10) * Math.exp(-0.025 * (o.T - 40)), act = o.act / 100, af = o.af;
    const pre = o.pre ? 0.02 : 1, causLoad = o.h2s * pre;
    if (o.feed === "lpg") {
      const lean = 1 - Math.min(1, af) * 0.98 * act, N = 4, Sf = 0.2; let rem = 0;
      f.mix.forEach((y, i) => { if (!y) return; const E = KP[i] * Kc * Sf * (1 - 0.6 * lean); const fr = Math.abs(E - 1) < 1e-6 ? 1 / (N + 1) : (E - 1) / (Math.pow(E, N + 1) - 1); rem += y * fr; });
      const out = o.rsh * rem * (1 + 2 * lean) * (causLoad > 50 ? 1 + (causLoad - 50) / 100 : 1);
      return { out, X: 1 - out / o.rsh, lean, naohUse: causLoad * 0.8 + o.rsh * 0.02, o2ex: af > 2.5 };
    }
    const k = 3.5 * act * Math.exp(-40000 / RG * (1 / (o.T + 273.15) - 1 / 313.15)) * Math.sqrt(o.naoh / 10), Xr = Math.min(af, 1) * (1 - Math.exp(-k)) * (causLoad > 20 ? 0.85 : 1);
    const out = o.rsh * (1 - Xr); return { out, X: Xr, lean: 0, naohUse: causLoad * 0.8, o2ex: af > 2.5 };
  }

  /* ---- 3D ---- */
  slab(X, 15.8, 6.8);
  const MX = -4.4;
  const pw = hdrum(X, 0.38, 1.3, "#e2e8f0"); X.add(pw.g, MX - 2.6, 0.05, -1.4); X.tag(pw.g, "Шүлтээр урьдчилан угаах (H₂S ялгах)");
  const ext = tower(X, [[0, 0], [0.34, 0.02], [0.34, 3.6], [0.001, 3.75]], "#d6d9de", { pl0: 1.2, pls: 1.4 }); X.add(ext.g, MX - 1.0, 0.05, -1.4); X.tag(ext.shell, "Экстрактор (шүлт ↔ LPG, 4 онолын шат)");
  const oxd = tower(X, [[0, 0], [0.24, 0.02], [0.24, 3.0], [0.001, 3.1]], "#cbd5e1", { pl0: 1.0, pls: 1.2 }); X.add(oxd.g, MX + 0.4, 0.05, -1.4); X.tag(oxd.shell, "Исэлдүүлэгч: RSNa + O₂ → RSSR + NaOH (CoPc)");
  const rx = tower(X, [[0, 0], [0.5, 0.02], [0.5, 2.4], [0.25, 2.65], [0.001, 2.7]], "#e5e7eb"); X.add(rx.g, MX + 1.4, 0.05, 0.6); X.tag(rx.shell, "Мерокс реактор (керосин): идэвхжүүлсэн нүүрс + CoPc суурин үе");
  const bedM = own(X, "#1f2937", { r: 0.9 }), bed = new T.Mesh(new T.CylinderGeometry(0.52, 0.52, 1.2, 24, 1, true), bedM); bed.position.set(MX + 1.4, 1.0, 0.6); X.g.add(bed);
  const ptk = tank(X, 0.55, 1.1, "#e5e7eb", "#facc15", { cut: true }); X.add(ptk.g, MX - 2.4, 0.05, 1.3); X.tag(ptk.g, "Бүтээгдэхүүн (сорил: доктор, RSH-S)");
  pipeRun(X, [[MX - 2.6, 0.5, -1.4], [MX - 1.0, 0.5, -1.4]], 0.05); pipeRun(X, [[MX - 1.0, 3.4, -1.4], [MX + 0.4, 3.4, -1.4], [MX + 0.4, 2.9, -1.4]], 0.04, "#a3e635");
  pipeRun(X, [[MX + 0.4, 0.4, -1.4], [MX + 1.4, 0.4, -0.6], [MX + 1.4, 0.4, 0.1]], 0.05); pipeRun(X, [[MX + 1.4, 2.7, 0.6], [MX + 1.4, 3.0, 0.6], [MX - 2.4, 3.0, 1.3], [MX - 2.4, 1.3, 1.3]], 0.05);
  const airB = puffs(X, MX + 0.4, 0.3, -1.4, isLow() ? 20 : 40, "#e0f2fe", 0.12);
  // Клаус
  const CX = 1.0;
  const fur = hdrum(X, 0.62, 2.4, "#cbd5e1"); X.add(fur.g, CX + 0.2, 0.05, -1.6); X.tag(fur.g, "Урвалын зуух: H₂S-ийн 1/3-ийг SO₂ болгоно, 1000–1300 °C");
  const fl = flame(X, 0.32, 1.3); fl.g.rotation.z = -Math.PI / 2; fl.g.position.set(CX - 1.6, 0.67, -1.6);
  const whb = hdrum(X, 0.45, 1.8, "#e2e8f0"); X.add(whb.g, CX + 3.0, 0.05, -1.6); X.tag(whb.g, "Хаягдал дулааны бойлер + 1-р конденсатор");
  const convs = [0, 1, 2].map((i) => { const c = tower(X, [[0, 0], [0.42, 0.02], [0.42, 1.5], [0.2, 1.75], [0.001, 1.8]], "#d1d5db"); X.add(c.g, CX + 0.4 + i * 1.9, 0.05, 1.2); X.tag(c.shell, `${i + 1}-р конвертер (Al₂O₃ / TiO₂), урьдчилсан халаагчтай`); const cd = hdrum(X, 0.22, 0.8, "#94a3b8", { saddles: false }); X.add(cd.g, CX + 1.3 + i * 1.9, 0.2, 1.2); return { c, cd }; });
  const pit = X.box(5.4, 0.18, 0.9, "#57534e"); X.add(pit, CX + 2.3, 0.05, 2.75); const sM = own(X, "#facc15", { r: 0.3, e: "#a16207", ei: 0.25 }), sLiq = X.box(5.2, 1, 0.75, sM); sLiq.material = sM; X.add(sLiq, CX + 2.3, 0.1, 2.75); sLiq.scale.y = 0.05; X.tag(pit, "Шингэн хүхрийн нүх (≈ 140 °C), H₂S-гүйжүүлэлт");
  const drops = flowPts(X, [0, 1, 2].map((i) => [[CX + 1.3 + i * 1.9, 0.2, 1.2], [CX + 1.3 + i * 1.9, 0.2, 2.3], [CX + 1.3 + i * 1.9, 0.15, 2.7]]), isLow() ? 30 : 60, "#fde047", 0.08);
  const inc = X.cyl(0.25, 0.32, 6.0, "#6b7280", { m: 0.4 }); X.add(inc, CX + 6.6, 0.05, -1.0); X.tag(inc, "Шатаагч (incinerator) ба яндан: үлдсэн хүхэр → SO₂");
  const smoke = puffs(X, CX + 6.6, 6.1, -1.0, isLow() ? 40 : 90, "#a8a29e", 0.6);
  const an = X.rbox(0.5, 0.7, 0.4, 0.05, "#0ea5e9"); X.add(an, CX + 6.0, 0.05, 0.6); X.tag(an, "Үлдэгдэл хийн анализатор (H₂S/SO₂, UV) → агаарын засварын контур (ACC)");
  pipeRun(X, [[CX + 1.6, 0.67, -1.6], [CX + 2.1, 0.5, -1.6]], 0.1); pipeRun(X, [[CX + 3.9, 0.5, -1.6], [CX + 4.6, 0.5, -1.6], [CX + 4.6, 0.5, 0.2], [CX + 0.4, 0.5, 0.2], [CX + 0.4, 1.8, 1.2]], 0.07);
  pipeRun(X, [[CX + 4.2, 1.85, 1.2], [CX + 6.6, 1.85, 1.2], [CX + 6.6, 1.0, -1.0]], 0.07);
  const mon = hmi(X, 3.4, 2.1, { y0: 0.45 }); X.add(mon.g, -0.9, 0.05, 2.6, 0.25);

  /* ---- төлөв ---- */
  let seed = 1, Mx = null, Cl = null, acc = null, curve = null, dirty = true, scrT = 0, sTot = 0;
  const mo = () => ({ feed: P.feed, rsh: +P.rsh, h2s: +P.fh2s, pre: !!P.pre, naoh: +P.naoh, af: +P.af, T: +P.T, act: +P.act });
  const co = (air) => ({ h2s: +P.h2s, air: air ?? air0(), nc: +P.nc, t1: +P.t1, t2: +P.t2 });
  function calc() { Mx = merox(mo()); Cl = claus(co()); dirty = true; scene(); }
  function scene() {
    const r = clamp(Mx.out / Math.max(1, RSH[P.feed].spec * 4), 0, 1); ptk.lmat.color.setRGB(0.95, lerp(0.85, 0.45, r), lerp(0.25, 0.05, r)); ptk.set(0.6);
    bedM.color.setRGB(0.12, 0.12 + 0.2 * (+P.act / 100), 0.15); rx.g.visible = bed.visible = P.feed === "ker";
    fl.set(clamp(+P.air / 100, 0.6, 1.2)); drops.on = [true, +P.nc >= 2, +P.nc >= 3]; convs[2].c.g.visible = convs[2].cd.g.visible = +P.nc >= 3; drops.on[2] = +P.nc >= 3;
  }
  function setChart() {
    if (P.sec === "merox") { X.chartCfg({ x: "Агаарын илүүдэл (stoich-ийн хувиар)", y: "Бүтээгдэхүүний RSH-S, ppm", type: "line", series: [{ n: "RSH-S ↔ агаар", c: "#e11d48" }, { n: "Одоогийн цэг", c: "#2563eb" }], lines: [{ y: RSH[P.feed].spec, n: P.feed === "lpg" ? "шаардлага" : "доктор сөрөг", c: "#16a34a" }] });
      const pts = []; for (let a = 0.2; a <= 3.01; a += 0.1) pts.push([a * 100, merox({ ...mo(), af: a }).out]); X.plotSet(0, pts); X.plotSet(1, [[+P.af * 100, Mx.out]]); return; }
    X.chartCfg({ x: "Агаар / stoich, %", y: "Хүхрийн авалт, %", type: "line", series: [{ n: "2 конвертер", c: "#f59e0b" }, { n: "3 конвертер", c: "#16a34a" }, { n: "Одоогийн", c: "#e11d48" }], lines: [{ x: 100, n: "H₂S/SO₂ = 2", c: "#64748b" }] });
    if (!curve) { curve = [[], []]; for (let a = 0.9; a <= 1.101; a += 0.01) { curve[0].push([a * 100, claus({ ...co(a), nc: 2 }).rec * 100]); curve[1].push([a * 100, claus({ ...co(a), nc: 3 }).rec * 100]); } }
    X.plotSet(0, curve[0]); X.plotSet(1, curve[1]); X.plotSet(2, [[+P.air, Cl.rec * 100]]);
  }
  function doctor() {
    const r = rng(seed ^ Math.round(Mx.out * 10)), v = Math.max(0, Mx.out * (1 + 0.04 * r.g())), spec = RSH[P.feed].spec, neg = v < spec;
    X.row(["Мерокс", P.feed === "lpg" ? "LPG" : "Керосин", `RSH-S ${nf(v, 1)} ppm (D3227)`, P.feed === "ker" ? (neg ? "доктор: сөрөг ✔" : "доктор: эерэг ✘") : (neg ? "✔" : "✘"), `${nf(Mx.X * 100, 1)} %`, `NaOH ${nf(Mx.naohUse, 0)} кг/хоног`, Mx.o2ex ? "агаар хэт их — хийн фаз!" : P.pre ? "урьдчилсан угаалттай" : "H₂S шүлтийг зарцуулна"]);
    X.step(0); if (+P.af >= 1) X.step(1);
    X.result(`<b>${RSH[P.feed].n}:</b> RSH-S ${nf(+P.rsh, 0)} → ${nf(v, 1)} ppm (хувирал ${nf(Mx.X * 100, 1)} %). ${P.feed === "ker" ? `Докторын сорил (ASTM D4952, Na-плюмбит + S): <b>${neg ? "сөрөг — «sweet»" : "эерэг — «sour»"}</b>. Урвал 4RSH + O₂ → 2RSSR + 2H₂O: O₂-ийн stoich = 0.25 моль/моль RSH; агаар дутвал хувирал агаарын хэмжээгээр хязгаарлагдана, хэт илүүдэл нь бүтээгдэхүүнд O₂ уусгаж, хий-тосны шатамхай холимог үүсгэнэ.` : `Экстракцын хүчин зүйл E = K·S/F, Кремсер (4 шат): C1–C2 меркаптан бараг бүрэн, C4+ муу ялгарна. Исэлдүүлэгчид агаар дутвал «ядуу» шүлтэнд RSNa үлдэж ялгалт буурна.`} ${P.pre ? "" : "H₂S-ийг урьдчилан угаагаагүй тул NaOH Na₂S болж хурдан зарцуулагдана."}`);
  }
  function clausRow() {
    const c = Cl, m = c.st.map((s) => s.Tout - s.Td), bad = m.some((v) => v < 10), S_td = +P.ag * (+P.h2s / 100) * 32 * 24 / 1000 * c.rec;
    const so2 = +P.ag * (+P.h2s / 100) * (1 - c.rec) * 64; sTot = S_td;
    X.row(["Клаус", `${+P.nc} конв., агаар ${+P.air} %`, `H₂S/SO₂ = ${nf(c.ratio, 2)}`, c.rec >= (+P.nc === 3 ? 0.965 : 0.945) ? "✔" : "✘", `${nf(c.rec * 100, 2)} %`, `S ${nf(S_td, 1)} т/хоног`, bad ? "хүхрийн шүүдэр цэгт ойр ✘" : `SO₂ ${nf(so2, 0)} кг/ц`]);
    X.step(2); if (Math.abs(c.ratio - 2) < 0.2) X.step(3); if (!bad) X.step(4);
    X.result(`<b>Клаусын шугам:</b> дулааны шатанд ${nf(c.Sth * 100, 1)} %, ${+P.nc} конвертерийн дараа нийт авалт <b>${nf(c.rec * 100, 2)} %</b> (${nf(S_td, 1)} т S/хоног). Конвертерийн гаралт: ${c.st.map((s, i) => `${i + 1}-р ${nf(s.Tout, 0)} °C (шүүдэр ${nf(s.Td, 0)} °C)`).join("; ")}. ${bad ? "<b>Гаралтын T шүүдэр цэгээс ≥ 10 K дээш байх ёстой</b> — шингэн хүхэр катализаторын нүхийг бөглөнө. " : ""}${c.hyd < 0.9 ? `1-р конвертерийн гаралт ${nf(c.st[0].Tout, 0)} °C < 310 °C тул COS/CS₂ бүрэн гидролизлэгдэхгүй (алдагдал). ` : ""}Үлдэгдэл хийн H₂S/SO₂ = ${nf(c.ratio, 2)}: 2-оос хазайхад авалт огцом буурна — ACC контуураар агаарыг нарийн тохируулна. Шатаагчийн дараах SO₂ ≈ ${nf(so2, 0)} кг/ц.`);
  }
  function drawScr() {
    mon.draw((c, Wd, H) => {
      panelBg(c, Wd, H, P.sec === "merox" ? "Мерокс — хяналт" : "Клаусын SRU — хяналт", acc ? "ACC тохируулж байна…" : "");
      if (P.sec === "merox") {
        const L = [["Тэжээл", RSH[P.feed].n.split(" — ")[0]], ["RSH-S оролт", `${+P.rsh} ppm`], ["RSH-S гаралт", `${nf(Mx.out, 1)} ppm`], ["Хувирал", `${nf(Mx.X * 100, 1)} %`], ["Агаар / stoich", `${nf(+P.af * 100, 0)} %`], ["NaOH", `${+P.naoh} масс %, ${nf(Mx.naohUse, 0)} кг/хоног`], ["Катализатор", `${+P.act} %`]];
        L.forEach(([a, b], i) => { const y = 82 + i * (H - 110) / L.length; txt(c, a, 24, y, { px: 22, c: "#93c5fd", max: 300 }); txt(c, b, 340, y, { px: 22, c: "#f8fafc", max: Wd - 360 }); });
      } else {
        const L = [["Хүчиллэг хий", `${+P.ag} кмоль/ц, H₂S ${+P.h2s} %`], ["Агаар / stoich", `${nf(+P.air, 1)} %`], ["H₂S/SO₂ (үлдэгдэл)", nf(Cl.ratio, 2)], ["Авалт", `${nf(Cl.rec * 100, 2)} %`], ...Cl.st.map((s, i) => [`${i + 1}-р конвертер`, `${nf(s.Tin, 0)} → ${nf(s.Tout, 0)} °C (шүүдэр ${nf(s.Td, 0)})`])];
        L.forEach(([a, b], i) => { const y = 82 + i * (H - 110) / L.length; txt(c, a, 24, y, { px: 22, c: "#93c5fd", max: 300 }); txt(c, b, 340, y, { px: 22, c: i === 2 && Math.abs(Cl.ratio - 2) > 0.2 ? "#fca5a5" : "#f8fafc", max: Wd - 360 }); });
      }
    });
  }

  const I = {
    title: "Бүтээгдэхүүний цэвэршүүлэлт: Мерокс (меркаптан ялгах, исэлдүүлэх, докторын сорил) ба Клаусын хүхэр гаргах байгууламж",
    goal: "LPG-ээс меркаптаныг шүлтээр <b>ялгах</b> (Кремсер) ба керосины меркаптаныг CoPc катализатор дээр агаараар <b>дисульфид болгох</b> горимыг агаар, NaOH, T, катализаторын идэвхээр тохируулж <b>докторын сорил сөрөг</b>, RSH-S шаардлагад хүргэх; хүчиллэг хийн H₂S-ээс <b>Клаусын процессоор</b> хүхэр гаргах: дулааны шат + 2–3 конвертерийн адиабат тэнцвэр, <b>H₂S/SO₂ = 2</b> харьцааг ACC-ээр барих, конвертерийн T-г хүхрийн шүүдэр цэгээс дээш, COS/CS₂ гидролизийг хангах, авалтыг ≥ 96.5 % болгох.",
    kit: ["Мерокс: шүлтэн урьдчилсан угаагч, экстрактор (4 шат), исэлдүүлэгч, дисульфид ялгагч, суурин үет реактор", "Шинжилгээ: ASTM D3227 (RSH-S, потенциометр), ASTM D4952 докторын сорил, D1838 зэсийн ялтас", "Клаус: урвалын зуух, хаягдал дулааны бойлер, 3 конвертер + конденсатор, хүхрийн нүх, шатаагч", "Үлдэгдэл хийн UV анализатор (H₂S, SO₂), агаарын засварын контур (ACC)"],
    theory: "<p><b>Мерокс:</b> ялгалт RSH + NaOH ⇌ RSNa + H₂O, хэсэг бүрийн тархалтын коэффициент K (C1 ≈ 160 … C6+ ≈ 0.1); Кремсер: үлдэх хэсэг = (E − 1)/(E<sup>N+1</sup> − 1), E = K·S/F. Исэлдүүлэлт 4RSH + O₂ → 2RSSR + 2H₂O (CoPc), хувирал X = min(1, a)·(1 − e<sup>−k</sup>), k ∝ exp(−E/RT), E ≈ 40 кДж/моль; a — агаар/stoich. H₂S + 2NaOH → Na₂S + 2H₂O — урьдчилан угаана.</p>" +
      "<p><b>Клаус:</b> дулааны шат H₂S + 1.5O₂ → SO₂ + H₂O (H₂S-ийн 1/3), дараа нь 2H₂S + SO₂ ⇌ 2H₂O + (3/x)S<sub>x</sub>, ΔH ≈ −108 кДж — экзотерм тул бага T-д тэнцвэр баруун тийш. Конвертер бүрд адиабат тэнцвэр: K<sub>p</sub>(T<sub>гар</sub>) = y²<sub>H₂O</sub>/(y²<sub>H₂S</sub>·y<sub>SO₂</sub>·P), T<sub>гар</sub> = T<sub>ор</sub> + ξ·ΔH/(N·c<sub>p</sub>) — хуваах аргаар ξ-г олно (ln K<sub>p</sub> = −12 + 11 800/T — сургалтын утга). Хүхрийг конвертер бүрийн дараа конденсацлана. Шүүдэр цэг: p<sub>S</sub> = p<sub>ханасан</sub>(T), ln(p/1 атм) = −8342·(1/T − 1/717.8).</p>",
    safety: "H₂S — үхэлд хүргэх хий (IDLH 50 ppm): биеийн H₂S мэдрэгч, амьсгалын аппарат, хосоор ажиллах. NaOH 10–20 % — түлэгдэл: нүүрний хамгаалалт, усан шүршүүр. Шингэн хүхэр 140 °C, нүхэнд H₂S хуримтлагдана — агааржуулалт. Мерокс реакторын дээд хэсэгт агаар-керосины уурын холимог үүсэхээс сэргийл.",
    steps: ["Мерокс: агаар, NaOH, T-г тохируулж RSH-S ба докторын сорилыг шалгана", "Агаарын хэмжээ stoich-оос (0.25 моль O₂/моль RSH) доош/дээш үед хувирлыг харьцуулна", "Клаус: дулааны ба каталитын шатны авалтыг тооцно", "ACC-ээр H₂S/SO₂ = 2 болгож авалтын оргилд хүргэнэ", "Конвертерийн оролтын T-г шүүдэр цэг ба COS гидролизоор оновчилно"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["merox", "Мерокс"], ["claus", "Клаус (SRU)"]], v: "merox" },
      { k: "feed", n: "Мерокс: тэжээл", opts: Object.keys(RSH).map((k) => [k, RSH[k].n]), v: "ker" },
      { k: "rsh", n: "Мерокс: оролтын RSH-S", u: "ppm", min: 20, max: 800, step: 10, v: 150 },
      { k: "fh2s", n: "Мерокс: оролтын H₂S", u: "ppm", min: 0, max: 200, step: 5, v: 30 },
      { k: "pre", n: "Мерокс: шүлтээр урьдчилан угаах", bool: true, v: true },
      { k: "naoh", n: "Мерокс: NaOH", u: "масс %", min: 2, max: 20, step: 0.5, v: 10 },
      { k: "af", n: "Мерокс: агаар / stoich", min: 0.2, max: 3, step: 0.05, v: 0.8 },
      { k: "T", n: "Мерокс: температур", u: "°C", min: 20, max: 60, step: 1, v: 40 },
      { k: "act", n: "Мерокс: катализаторын идэвх", u: "%", min: 20, max: 100, step: 5, v: 70 },
      { k: "ag", n: "Клаус: хүчиллэг хий", u: "кмоль/ц", min: 20, max: 120, step: 1, v: 60 },
      { k: "h2s", n: "Клаус: хүчиллэг хийн H₂S", u: "мол %", min: 50, max: 95, step: 1, v: 88 },
      { k: "air", n: "Клаус: агаар / stoich", u: "%", min: 90, max: 110, step: 0.5, v: 96 },
      { k: "nc", n: "Клаус: конвертерийн тоо", opts: [["2", "2"], ["3", "3"]], v: "3" },
      { k: "t1", n: "Клаус: 1-р конвертерийн оролт", u: "°C", min: 190, max: 290, step: 1, v: 232 },
      { k: "t2", n: "Клаус: 2-р конвертерийн оролт", u: "°C", min: 180, max: 250, step: 1, v: 200 },
    ],
    actions: [{ k: "doc", n: "Мерокс: доктор + RSH-S сорил", pri: true, icon: "flask" }, { k: "cl", n: "Клаус: шугамыг тооцох", icon: "fire" }, { k: "acc", n: "ACC: H₂S/SO₂ = 2 болгох", icon: "zap" }],
    chart: { x: "Агаарын илүүдэл, %", y: "RSH-S, ppm", type: "line", series: [{ n: "RSH-S" }, { n: "Одоогийн" }] },
    cols: ["Хэсэг", "Нөхцөл", "Хэмжилт", "Шаардлага", "Хувирал / авалт", "Бүтээгдэхүүн", "Тайлбар"],
    view: { pos: [-0.4, 7.6, 13.4], target: [-0.4, 1.6, 0] },
    reset() { seed = newSeed(); acc = null; curve = null; calc(); setChart(); X.result(null); },
    onParam(k) {
      if (["h2s", "nc", "t1", "t2"].includes(k)) curve = null;
      if (k === "sec") { X.look(P.sec === "merox" ? [-4.4, 1.6, 0] : [3.4, 1.6, 0]); }
      if (k === "feed") X.setParam("rsh", P.feed === "lpg" ? 400 : 150);
      calc(); setChart();
    },
    onAction(k) {
      if (k === "doc") { if (P.sec !== "merox") { X.setParam("sec", "merox"); I.onParam("sec"); } doctor(); }
      else if (k === "cl") { if (P.sec !== "claus") { X.setParam("sec", "claus"); I.onParam("sec"); } clausRow(); }
      else if (k === "acc") { if (P.sec !== "claus") { X.setParam("sec", "claus"); I.onParam("sec"); } const tgt = bisect((a) => claus(co(a)).ratio - 2, 0.85, 1.15, 50); acc = { from: +P.air, to: clamp(tgt * 100, 90, 110), t: 0 }; }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); if (!Cl) return; fl.update(t); drops.update(dt); smoke.update(dt, clamp(1 - Cl.rec, 0.02, 0.2) * 5, 0.4); airB.update(dt, clamp(+P.af / 3, 0.1, 1), 0);
      sLiq.scale.y = Math.max(0.05, Math.min(1.3, sLiq.scale.y + dt * 0.01 * Cl.rec)); if (sLiq.scale.y >= 1.3) sLiq.scale.y = 0.4;
      if (acc) { acc.t += dt; const f = clamp(acc.t / 2.5, 0, 1), v = Math.round(lerp(acc.from, acc.to, f) * 2) / 2; if (v !== +P.air) { X.setParam("air", v); Cl = claus(co()); dirty = true; }
        if (f >= 1) { acc = null; calc(); setChart(); clausRow(); X.note(`ACC: агаар ${nf(+P.air, 1)} % stoich — H₂S/SO₂ = ${nf(Cl.ratio, 2)}`); } }
      scrT += dt; if (dirty && scrT > 0.2) { scrT = 0; dirty = false; drawScr(); }
    },
    read() { return [["RSH-S гаралт", nf(Mx.out, 1), "ppm"], ["Мерокс хувирал", nf(Mx.X * 100, 1), "%"], ["H₂S/SO₂", nf(Cl.ratio, 2)], ["Хүхрийн авалт", nf(Cl.rec * 100, 2), "%"], ["1-р конв. гаралт", nf(Cl.st[0].Tout, 0), "°C"], ["Хүхэр", nf(+P.ag * (+P.h2s / 100) * 32 * 24 / 1000 * Cl.rec, 1), "т/хоног"]]; },
    busy: () => !!acc,
    snap: () => ({ seed, acc: acc ? [acc.from, acc.to, acc.t] : null }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (+s.seed >>> 0) || seed;
      if (Array.isArray(s.acc) && s.acc.length === 3) { const a = [num(s.acc[0], 90, 110, 100), num(s.acc[1], 90, 110, 100), num(s.acc[2], 0, 3, 0)]; if (!acc) acc = { from: a[0], to: a[1], t: a[2] }; else acc.to = a[1]; } else acc = null;
      calc(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= fuel — бензин/дизель холих LP, тосолгооны тос (VI D2270, SAE J300) ======================= */
M.fuel = (X) => {
  const P = X.p;
  // бензины компонент: [нэр, RON, MON, RVP кПа, бензол %, ароматик %, олефин %, S ppm, ρ, үнэ ₮/л, дээд хувь %, өнгө] — холих утга, сургалтын
  const GC = [["Шууд нэрлэгийн хөнгөн бензин", 68, 66, 75, 1.5, 3, 0, 8, 0.660, 1650, 40, "#fde68a"], ["Изомерат", 88, 86, 90, 0, 0, 0, 1, 0.650, 2050, 40, "#bae6fd"], ["Риформат (бензол бууруулсан)", 100, 89, 30, 2.0, 66, 1, 1, 0.800, 2250, 60, "#fca5a5"],
    ["FCC бензин (HDS)", 92, 80, 55, 0.9, 25, 32, 20, 0.740, 2000, 50, "#fdba74"], ["Бутан", 94, 90, 360, 0, 0, 0, 5, 0.580, 1100, 10, "#d9f99d"], ["MTBE", 118, 101, 55, 0, 0, 0, 5, 0.745, 2900, 15, "#c4b5fd"]];
  // дизелийн компонент: [нэр, цетаны тоо, CFPP °C, S ppm, ρ, үнэ ₮/л, дээд хувь %, өнгө]
  const DC = [["Шууд нэрлэгийн дизель (HDS)", 52, -6, 8, 0.845, 2150, 100, "#fbbf24"], ["Керосин (HDS)", 44, -48, 5, 0.800, 2300, 40, "#fef3c7"], ["LCO (гидроцэвэршүүлсэн)", 30, -14, 9, 0.905, 1850, 25, "#b45309"],
    ["Хүнд атм. газойл", 55, 4, 9, 0.865, 1950, 30, "#92400e"], ["Каталитик депарафинжуулсан дизель", 48, -40, 5, 0.835, 2400, 50, "#fde047"]];
  const GS = { ai92: { n: "АИ-92", ron: 92, mon: 83 }, ai95: { n: "АИ-95", ron: 95, mon: 85 } }, RVPS = { sum: [45, 60], win: [60, 90] };
  const DS = { dsS: { n: "Дизель зуны", cn: 49, cfpp: -5, rho: [0.820, 0.845] }, dsW: { n: "Дизель өвлийн (Монгол)", cn: 45, cfpp: -32, rho: [0.800, 0.845] } };
  const ix = (t) => Math.pow((t + 273.15) / 273.15, 12.5), iix = (v) => 273.15 * Math.pow(Math.max(v, 1e-9), 1 / 12.5) - 273.15;
  // тосолгооны тос: суурь тосны систем [хөнгөн, хүнд]: [нэр, KV40, KV100, ρ, $/т], парафин/бүтцийн хүчин зүйл (CCS)
  const BASE = { g1: { n: "Group I: SN150 + SN500", L: ["SN150", 30.0, 5.2, 0.870, 900], H: ["SN500", 95, 10.8, 0.885, 950], wf: 1.0 }, g3: { n: "Group III: 4 + 8 сСт", L: ["GIII-4", 19.0, 4.25, 0.835, 1300], H: ["GIII-8", 48, 8.0, 0.845, 1400], wf: 0.8 }, pao: { n: "PAO 4 + PAO 40", L: ["PAO 4", 16.8, 3.9, 0.820, 2600], H: ["PAO 40", 396, 39, 0.850, 3200], wf: 0.65 } };
  const WG = [["0W", 6200, -35, 3.8], ["5W", 6600, -30, 3.8], ["10W", 7000, -25, 4.1], ["15W", 7000, -20, 5.6], ["20W", 9500, -15, 5.6], ["25W", 13000, -10, 9.3]];
  const HG = [["20", 5.6, 9.3], ["30", 9.3, 12.5], ["40", 12.5, 16.3], ["50", 16.3, 21.9], ["60", 21.9, 26.1]];
  const TGT = { "15W-40": ["15W", "40"], "10W-40": ["10W", "40"], "5W-30": ["5W", "30"], "40": [null, "40"] };
  const isG = () => P.prod === "ai92" || P.prod === "ai95", isD = () => P.prod === "dsS" || P.prod === "dsW", comps = () => (isG() ? GC : isD() ? DC : []);
  const W = (v) => Math.log10(Math.log10(v + 0.7)), lT = (t) => Math.log10(t + 273.15);
  function viLH(Y) { const a = [[2, 7.994, 6.394], [8.86, 119.94, 69.48], [70, 4905, 1558]], ly = Math.log(Y), k = Y < 8.86 ? 0 : 1, t = (ly - Math.log(a[k][0])) / (Math.log(a[k + 1][0]) - Math.log(a[k][0]));
    return [Math.exp(lerp(Math.log(a[k][1]), Math.log(a[k + 1][1]), t)), Math.exp(lerp(Math.log(a[k][2]), Math.log(a[k + 1][2]), t))]; }
  function vi(U, Y) { const [Lv, Hv] = viLH(Y); if (U >= Hv) return (Lv - U) / (Lv - Hv) * 100; const N = (Math.log10(Hv) - Math.log10(U)) / Math.log10(Y); return (Math.pow(10, N) - 1) / 0.00715 + 100; }
  function lube(sys, xh, c) {
    const B = BASE[sys], k40b = Math.exp((1 - xh) * Math.log(B.L[1]) + xh * Math.log(B.H[1])), k100b = Math.exp((1 - xh) * Math.log(B.L[2]) + xh * Math.log(B.H[2])), rho = lerp(B.L[3], B.H[3], xh);
    const k40 = k40b * (1 + 0.17 * c), k100 = k100b * (1 + 0.30 * c), kSh = k100b * (1 + 0.30 * c * 0.85), v = vi(k40, k100);
    const Bw = (W(k40b) - W(k100b)) / (lT(100) - lT(40)), Aw = W(k40b) + Bw * lT(40), nuT = (t) => Math.pow(10, Math.pow(10, Aw - Bw * lT(t))) - 0.7, ccs = (t) => 0.85 * rho * nuT(t) * B.wf * (1 + 0.04 * c);
    let wg = null; for (const g of WG) if (ccs(g[2]) <= g[1] && kSh >= g[3]) { wg = g[0]; break; }
    let hg = null; for (const g of HG) if (kSh >= g[1] && kSh < g[2]) hg = g[0];
    const cost = (1 - xh) * B.L[4] + xh * B.H[4] + 40 * c;
    const Bf = (W(k40) - W(k100)) / (lT(100) - lT(40)), Af = W(k40) + Bf * lT(40), nuF = (t) => Math.pow(10, Math.pow(10, Af - Bf * lT(t))) - 0.7;
    return { k40, k100, kSh, vi: v, wg, hg, grade: hg ? (wg ? `${wg}-${hg}` : `SAE ${hg}`) : "зэрэглэлгүй", cost, ccs, nuF, rho };
  }
  const meetsT = (r, t) => { const [w, h] = TGT[t]; if (r.hg !== h) return false; if (!w) return true; if (!r.wg) return false; return WG.findIndex((g) => g[0] === r.wg) <= WG.findIndex((g) => g[0] === w); };
  /* ---- холимгийн шинж, LP ---- */
  function evalG(x) {
    const sx = x.reduce((a, b) => a + b, 0) || 1, f = x.map((v) => v / sx), lin = (k) => f.reduce((a, v, i) => a + v * GC[i][k], 0), rm = f.reduce((a, v, i) => a + v * GC[i][8], 0);
    const rvp = Math.pow(f.reduce((a, v, i) => a + v * Math.pow(GC[i][3], 1.25), 0), 0.8), s = f.reduce((a, v, i) => a + v * GC[i][8] * GC[i][7], 0) / rm;
    const g = GS[P.prod] || GS.ai92, rv = RVPS[P.season] || RVPS.sum, o = { ron: lin(1), mon: lin(2), rvp, benz: lin(4), arom: lin(5), olef: lin(6), s, cost: lin(9), mtbe: f[5] * 100 };
    const fail = []; if (o.ron < g.ron) fail.push(`RON ${nf(o.ron, 1)} < ${g.ron}`); if (o.mon < g.mon) fail.push(`MON ${nf(o.mon, 1)} < ${g.mon}`); if (o.rvp < rv[0] || o.rvp > rv[1]) fail.push(`RVP ${nf(o.rvp, 1)} ∉ ${rv[0]}–${rv[1]} кПа`);
    if (o.benz > 1.0) fail.push(`бензол ${nf(o.benz, 2)} > 1 %`); if (o.arom > 35) fail.push(`ароматик ${nf(o.arom, 1)} > 35 %`); if (o.olef > 18) fail.push(`олефин ${nf(o.olef, 1)} > 18 %`); if (o.s > 10) fail.push(`S ${nf(o.s, 1)} > 10 ppm`); if (o.mtbe > 15.01) fail.push("MTBE > 15 %");
    f.forEach((v, i) => { if (v * 100 > GC[i][10] + 0.01) fail.push(`${GC[i][0]} > ${GC[i][10]} %`); }); o.fail = fail; return o;
  }
  function evalD(x) {
    const sx = x.reduce((a, b) => a + b, 0) || 1, f = x.map((v) => v / sx), rm = f.reduce((a, v, i) => a + v * DC[i][4], 0), d = DS[P.prod] || DS.dsS;
    const o = { cn: f.reduce((a, v, i) => a + v * DC[i][1], 0), cfpp: iix(f.reduce((a, v, i) => a + v * ix(DC[i][2]), 0)), s: f.reduce((a, v, i) => a + v * DC[i][4] * DC[i][3], 0) / rm, rho: rm, cost: f.reduce((a, v, i) => a + v * DC[i][5], 0) };
    const fail = []; if (o.cn < d.cn) fail.push(`цетан ${nf(o.cn, 1)} < ${d.cn}`); if (o.cfpp > d.cfpp) fail.push(`CFPP ${nf(o.cfpp, 1)} > ${d.cfpp} °C`); if (o.s > 10) fail.push(`S ${nf(o.s, 1)} > 10 ppm`); if (o.rho < d.rho[0] || o.rho > d.rho[1]) fail.push(`ρ ${nf(o.rho, 3)} ∉ ${d.rho.join("–")}`);
    f.forEach((v, i) => { if (v * 100 > DC[i][6] + 0.01) fail.push(`${DC[i][0]} > ${DC[i][6]} %`); }); o.fail = fail; return o;
  }
  function solveLP() {
    if (isG()) {
      const g = GS[P.prod], rv = RVPS[P.season], m = +P.mrg, I = GC.map((c) => Math.pow(c[3], 1.25)), n = GC.length;
      const rows = [{ a: GC.map(() => 1), op: "=", b: 1 }, { a: GC.map((c) => g.ron + m - c[1]), op: "<=", b: 0 }, { a: GC.map((c) => g.mon - c[2]), op: "<=", b: 0 }, { a: I.map((v) => v - Math.pow(rv[1], 1.25)), op: "<=", b: 0 }, { a: I.map((v) => Math.pow(rv[0], 1.25) - v), op: "<=", b: 0 },
        { a: GC.map((c) => c[4] - 1.0), op: "<=", b: 0 }, { a: GC.map((c) => c[5] - 35), op: "<=", b: 0 }, { a: GC.map((c) => c[6] - 18), op: "<=", b: 0 }, { a: GC.map((c) => c[8] * (c[7] - 10)), op: "<=", b: 0 },
        ...GC.map((c, i) => ({ a: GC.map((_, j) => (j === i ? 1 : 0)), op: "<=", b: c[10] / 100 }))];
      const r = lp(GC.map((c) => -c[9] / 1000), rows); return { r, n, shadowRon: r.dual[1] * 1000, names: ["Σ", "RON", "MON", "RVP max", "RVP min", "бензол", "ароматик", "олефин", "S"] };
    }
    const d = DS[P.prod], rows = [{ a: DC.map(() => 1), op: "=", b: 1 }, { a: DC.map((c) => d.cn - c[1]), op: "<=", b: 0 }, { a: DC.map((c) => ix(c[2]) - ix(d.cfpp)), op: "<=", b: 0 }, { a: DC.map((c) => c[4] * (c[3] - 10)), op: "<=", b: 0 },
      { a: DC.map((c) => c[4] - d.rho[1]), op: "<=", b: 0 }, { a: DC.map((c) => d.rho[0] - c[4]), op: "<=", b: 0 }, ...DC.map((c, i) => ({ a: DC.map((_, j) => (j === i ? 1 : 0)), op: "<=", b: c[6] / 100 }))];
    const r = lp(DC.map((c) => -c[5] / 1000), rows); return { r, n: DC.length, shadowRon: r.dual[1] * 1000 };
  }

  /* ---- 3D ---- */
  slab(X, 15.8, 6.8);
  const TX = [-6.4, -4.6, -2.8, -1.0, 0.8, 2.6], tks = TX.map((x) => { const t = tank(X, 0.62, 1.7, "#e5e7eb", "#fde68a", { cut: true }); X.add(t.g, x, 0.05, -2.0); return t; }), tl = TX.map((x) => X.label("", [x, 2.45, -2.0]));
  const hdr = [[-6.8, 0.35, -0.6], [3.4, 0.35, -0.6]]; pipeRun(X, hdr, 0.09, "#64748b"); TX.forEach((x) => pipeRun(X, [[x, 0.3, -1.4], [x, 0.35, -0.6]], 0.05));
  const vlv = TX.map((x) => { const v = X.cyl(0.1, 0.1, 0.05, "#dc2626"); v.rotation.x = Math.PI / 2; X.add(v, x, 0.62, -1.05); return v; });
  const anz = X.rbox(1.2, 1.5, 1.0, 0.06, "#e2e8f0"); X.add(anz, 3.5, 0.05, 0.6); X.tag(anz, "Онлайн анализатор: RON/MON (FTIR/NIR), RVP, S (XRF), CFPP");
  const prd = tank(X, 1.0, 2.2, "#e5e7eb", "#facc15", { cut: true }); X.add(prd.g, 5.6, 0.05, -1.4); X.tag(prd.g, "Бүтээгдэхүүний сав");
  pipeRun(X, [[3.4, 0.35, -0.6], [5.6, 0.35, -0.6], [5.6, 0.35, -1.0]], 0.09, "#64748b");
  const ket = tower(X, [[0, 0], [0.75, 0.02], [0.75, 1.6], [0.4, 2.0], [0.001, 2.05]], "#d4d4d8"); X.add(ket.g, -3.8, 0.05, 1.9); X.tag(ket.shell, "Тосолгооны тос холих тогоо (50 °C, хутгуур)");
  const mot = X.cyl(0.2, 0.2, 0.55, "#1d4ed8"); X.add(mot, -3.8, 2.05, 1.9); const shaft = X.box(0.9, 0.06, 0.06, "#94a3b8"); X.add(shaft, -3.8, 1.0, 1.9);
  const drums = [0, 1, 2].map((i) => { const d = X.cyl(0.28, 0.28, 0.85, "#1e40af", { m: 0.3 }); X.add(d, -1.9 + i * 0.7, 0.05, 2.3); return d; });
  const fl = flowPts(X, TX.map((x) => [[x, 0.3, -1.4], [x, 0.35, -0.6], [3.4, 0.35, -0.6], [5.6, 0.35, -0.6], [5.6, 0.35, -1.0]]), isLow() ? 90 : 180, "#facc15", 0.08);
  const mon = hmi(X, 3.4, 2.1, { y0: 0.5 }); X.add(mon.g, 1.4, 0.05, 2.5, -0.2);

  /* ---- төлөв ---- */
  let seed = 1, rec = { g: [10, 25, 30, 30, 0, 5], d: [60, 30, 10, 0, 0] }, lub = null, last = null, lpRes = null, dirty = true, scrT = 0;
  const cur = () => (isG() ? rec.g : rec.d);
  function evalCur() { if (isG()) return evalG(rec.g.map((v) => v / 100)); if (isD()) return evalD(rec.d.map((v) => v / 100)); return lube(P.base, +P.xh / 100, +P.vii); }
  function scene() {
    const cs = comps(), x = cur(); tks.forEach((t, i) => { const on = i < cs.length || (!isG() && !isD() && i < 3); t.g.visible = on; tl[i].show(on); vlv[i].visible = on;
      if (isG() || isD()) { if (i < cs.length) { t.lmat.color.copy(X.col(cs[i][isG() ? 11 : 7])); t.set(0.3 + x[i] / 100 * 1.2); tl[i].set(`${cs[i][0].split(" (")[0]} ${nf(x[i], 0)} %`); fl.on[i] = x[i] > 0.5; fl.v[i] = 0.6 + x[i] / 30; vlv[i].rotation.z = x[i] / 20; } else fl.on[i] = false; }
      else { const B = BASE[P.base], lab = [B.L[0], B.H[0], "VII"], sh = [100 - +P.xh, +P.xh, +P.vii * 5]; t.lmat.color.copy(X.col(["#fde68a", "#d97706", "#a5b4fc"][i] || "#ccc")); t.set(0.3 + clamp(sh[i] || 0, 0, 100) / 100); if (i < 3) tl[i].set(`${lab[i]} ${i < 2 ? nf(sh[i], 0) + " %" : nf(+P.vii, 2) + " %"}`); fl.on[i] = false; } });
    for (let i = tks.length; i < fl.on.length; i++) fl.on[i] = false; if (!isG() && !isD()) fl.on.fill(false);
    ket.g.visible = mot.visible = shaft.visible = !isG() && !isD(); drums.forEach((d) => (d.visible = !isG() && !isD())); prd.lmat.color.copy(X.col(isG() ? "#fde68a" : isD() ? "#f59e0b" : "#b45309")); prd.set(0.6); dirty = true;
  }
  function setChart() {
    if (isG() || isD()) { X.chartCfg({ x: "Компонент", y: "эзлэхүүн %", type: "line", series: [{ n: "" }], logy: false, lines: [] }); const cs = comps(); X.bars(cs.map((c, i) => [c[0].split(" (")[0].split(" ").slice(0, 2).join(" "), cur()[i], c[isG() ? 11 : 7]])); return; }
    const r = lube(P.base, +P.xh / 100, +P.vii), [, h] = TGT[P.grade] || [null, "40"], hb = HG.find((g) => g[0] === h);
    X.chartCfg({ x: "T, °C", y: "ν, мм²/с (лог)", type: "line", logy: true, series: [{ n: `Бэлэн тос (${r.grade})`, c: "#b45309" }], lines: hb ? [{ y: hb[1], n: `SAE ${h} min`, c: "#16a34a" }, { y: hb[2], n: `SAE ${h} max`, c: "#e11d48" }] : [] });
    const pts = []; for (let t = -20; t <= 120; t += 5) pts.push([t, r.nuF(t)]); X.plotSet(0, pts);
  }
  function rowG(o, tag) { X.row([GS[P.prod].n + (P.season === "win" ? " (өвөл)" : " (зун)"), rec.g.map((v) => nf(v, 0)).join("/"), +nf(o.ron, 1), +nf(o.mon, 1), `RVP ${nf(o.rvp, 1)}, S ${nf(o.s, 1)}`, +nf(o.cost, 0), tag || (o.fail.length ? o.fail[0] : "шаардлага хангав ✔")]); }
  function rowD(o, tag) { X.row([DS[P.prod].n, rec.d.map((v) => nf(v, 0)).join("/"), +nf(o.cn, 1), +nf(o.cfpp, 1), `S ${nf(o.s, 1)}, ρ ${nf(o.rho, 3)}`, +nf(o.cost, 0), tag || (o.fail.length ? o.fail[0] : "шаардлага хангав ✔")]); }
  function test() {
    const r = rng(seed ^ Math.round(cur().reduce((a, b) => a * 31 + b, 7))); X.step(0);
    if (isG()) { const o = evalG(rec.g.map((v) => v / 100)), lab = o.ron - 0.0004 * o.arom * o.olef + 0.25 * r.g(); last = o; rowG(o, `лаб RON (D2699) ${nf(lab, 1)} ${lab >= GS[P.prod].ron ? "✔" : "✘"}`);
      X.result(`<b>${GS[P.prod].n}, жор ${rec.g.map((v) => nf(v, 0)).join("/")} %:</b> RON ${nf(o.ron, 1)} (холих утгаар) / лабораторийн ${nf(lab, 1)}, MON ${nf(o.mon, 1)}, RVP ${nf(o.rvp, 1)} кПа, бензол ${nf(o.benz, 2)} %, ароматик ${nf(o.arom, 1)} %, олефин ${nf(o.olef, 1)} %, S ${nf(o.s, 1)} ppm, өртөг ${grp(o.cost)} ₮/л. ${o.fail.length ? "<b>Зөрчил:</b> " + o.fail.join("; ") + "." : "Бүх шаардлага хангагдсан."} Ароматик × олефины харилцан нөлөөгөөр бодит RON шугаман тооцооноос бага гарах тул LP-д <b>октаны нөөц</b> тавина.`); }
    else if (isD()) { const o = evalD(rec.d.map((v) => v / 100)); last = o; rowD(o); X.result(`<b>${DS[P.prod].n}:</b> цетан ${nf(o.cn, 1)}, CFPP ${nf(o.cfpp, 1)} °C (Ху–Бернсийн индекс (T/273.15)^12.5), S ${nf(o.s, 1)} ppm, ρ ${nf(o.rho, 3)}. ${o.fail.length ? "<b>Зөрчил:</b> " + o.fail.join("; ") + "." : "Шаардлага хангав."} Монголын өвөлд (−32 °C CFPP) керосин ба депарафинжуулсан дизель зайлшгүй; хүнд газойл CFPP-г огцом өсгөнө.`); }
    else { const o = lube(P.base, +P.xh / 100, +P.vii); lub = o; X.step(3); if (TGT[P.grade] && meetsT(o, P.grade)) X.step(4);
      X.row([`Тос (${P.grade})`, `${BASE[P.base].n}, хүнд ${+P.xh} %, VII ${+P.vii} %`, +nf(o.k100, 2), +nf(o.vi, 0), `${o.grade}; KV100 огтлолтын дараа ${nf(o.kSh, 2)}`, +nf(o.cost, 0), meetsT(o, P.grade) ? "зорилтот зэрэг ✔" : "зорилтот зэрэгт хүрээгүй ✘"]);
      X.result(`<b>Тосолгооны тос:</b> KV40 ${nf(o.k40, 1)}, KV100 ${nf(o.k100, 2)} мм²/с → <b>VI = ${nf(o.vi, 0)}</b> (ASTM D2270: VI = (L − U)/(L − H)·100${o.vi > 100 ? ", VI > 100 үед N = (log H − log U)/log Y" : ""}). Огтлолтын дараах KV100 ${nf(o.kSh, 2)} (D6278 маягийн, полимерын хувь нэмрийн 15 % алдагдана). CCS ${WG.map((g) => `${g[0]} (${g[2]} °C): ${grp(o.ccs(g[2]))}`).slice(1, 4).join(", ")} мПа·с. SAE J300 зэрэг: <b>${o.grade}</b>, өртөг ${grp(o.cost)} $/т.`); }
    dirty = true; setChart();
  }
  function optimize() {
    if (isG() || isD()) {
      const s = solveLP(); lpRes = s; if (!s.r.ok) { X.note("LP: шийдгүй — шаардлагыг хангах компонент хүрэлцэхгүй", true); X.result("<b>LP шийдгүй:</b> өгсөн компонентын дээд хувь ба шаардлагаар боломжит жор алга. Улирлын RVP/CFPP, октаны нөөцийг шалга."); return; }
      const x = Array.from(s.r.x, (v) => Math.round(v * 1000) / 10); if (isG()) rec.g = x; else rec.d = x; const o = isG() ? evalG(x.map((v) => v / 100)) : evalD(x.map((v) => v / 100)); last = o; X.step(1); X.step(2);
      if (isG()) rowG(o, `LP оновчтой, 1 октан ≈ ${nf(s.shadowRon, 1)} ₮/л`); else rowD(o, "LP оновчтой");
      X.result(`<b>Шугаман программчлал (симплекс):</b> өртөг min = Σ c<sub>i</sub>x<sub>i</sub>, Σx<sub>i</sub> = 1, чанарын хязгаар шугаман (октан — холих утга, RVP — Chevron индекс RVP<sup>1.25</sup>, S — массаар, CFPP — Ху–Бернс). Оновчтой жор: ${x.map((v, i) => `${comps()[i][0].split(" (")[0]} ${nf(v, 1)} %`).filter((s2, i) => x[i] > 0.05).join(", ")}; өртөг ${grp(o.cost)} ₮/л.${isG() ? ` <b>Сүүдрийн үнэ:</b> RON-ийн шаардлагыг 1-ээр өсгөхөд ≈ ${nf(s.shadowRon, 1)} ₮/л нэмэгдэнэ.` : ""}`);
      scene(); setChart(); return;
    }
    let best = null; for (const sys of Object.keys(BASE)) for (let xh = 0; xh <= 1.0001; xh += 0.02) for (let c = 0; c <= 12.0001; c += 0.25) { const r = lube(sys, xh, c); if (meetsT(r, P.grade) && (!best || r.cost < best.r.cost)) best = { sys, xh, c, r }; }
    if (!best) { X.note("Зорилтот зэрэгт хүрэх хослол олдсонгүй", true); return; }
    X.setParam("base", best.sys); X.setParam("xh", Math.round(best.xh * 100)); X.setParam("vii", best.c); X.step(2); scene(); test();
    X.note(`Хамгийн хямд: ${BASE[best.sys].n}, хүнд ${nf(best.xh * 100, 0)} %, VII ${nf(best.c, 2)} % — ${grp(best.r.cost)} $/т`);
  }
  function drawScr() {
    const o = evalCur();
    mon.draw((c, Wd, H) => {
      panelBg(c, Wd, H, "Холих станц — онлайн анализатор", isG() ? GS[P.prod].n : isD() ? DS[P.prod].n : `Тос ${P.grade}`);
      let L; if (isG()) L = [["RON / MON", `${nf(o.ron, 1)} / ${nf(o.mon, 1)}`], ["RVP", `${nf(o.rvp, 1)} кПа`], ["Бензол / ароматик", `${nf(o.benz, 2)} / ${nf(o.arom, 1)} %`], ["Олефин", `${nf(o.olef, 1)} %`], ["S", `${nf(o.s, 1)} ppm`], ["Өртөг", `${grp(o.cost)} ₮/л`]];
      else if (isD()) L = [["Цетаны тоо", nf(o.cn, 1)], ["CFPP", `${nf(o.cfpp, 1)} °C`], ["S", `${nf(o.s, 1)} ppm`], ["ρ15", nf(o.rho, 3)], ["Өртөг", `${grp(o.cost)} ₮/л`]];
      else L = [["KV40 / KV100", `${nf(o.k40, 1)} / ${nf(o.k100, 2)} мм²/с`], ["VI (D2270)", nf(o.vi, 0)], ["KV100 огтлолтын дараа", nf(o.kSh, 2)], ["SAE J300", o.grade], ["Өртөг", `${grp(o.cost)} $/т`]];
      L.forEach(([a, b], i) => { const y = 82 + i * 52; txt(c, a, 24, y, { px: 22, c: "#93c5fd", max: 320 }); txt(c, b, 360, y, { px: 24, c: "#f8fafc", max: Wd - 380 }); });
      const f = o.fail || (TGT[P.grade] && !meetsT(o, P.grade) ? ["зорилтот зэрэгт хүрээгүй"] : []); txt(c, f.length ? "✘ " + f[0] : "✔ шаардлага хангав", 24, H - 34, { px: 22, c: f.length ? "#fca5a5" : "#86efac", max: Wd - 48 });
    });
  }

  const I = {
    title: "Шатах тослох материал: бензин ба дизелийн холих оновчлол (LP), тосолгооны тосны зуурамтгайн индекс (D2270) ба SAE J300 зэрэглэл",
    goal: "Боловсруулалтын компонентуудаас <b>АИ-92/95 бензин</b> ба <b>зуны/өвлийн дизель</b>ийг хамгийн бага өртгөөр холих <b>шугаман программ</b> (октаны холих утга, RVP-ийн Chevron индекс, CFPP-ийн Ху–Бернс индекс, S, бензол, ароматик, олефин) байгуулж шийдэх, сүүдрийн үнээр октаны өртгийг тайлбарлах; суурь тос ба VI сайжруулагчаар <b>тосолгооны тос</b> холиж ASTM D2270-аар VI, огтлолтын тогтвортой байдал, CCS-ээр <b>SAE J300</b> зэргийг тогтоох.",
    kit: ["Компонентын савнууд (6), урсгал хэмжигч ба тохируулах хавхлагатай шугам дахь холигч", "Онлайн анализатор: NIR/FTIR (RON, MON), RVP (D5191), XRF S (D7039), CFPP (EN 116)", "Лаборатори: CFR хөдөлгүүр D2699/D2700 (батлах сорил), D445 (KV40/KV100), D5293 (CCS)", "Тос холих тогоо, VI сайжруулагч (OCP концентрат), савлах торх"],
    theory: "<p><b>Холих:</b> октан ≈ Σx<sub>i</sub>·BON<sub>i</sub> (эзлэхүүнээр, холих утга), RVP<sup>1.25</sup> = Σx<sub>i</sub>·RVP<sub>i</sub><sup>1.25</sup> (Chevron), S — массаар (Σx·ρ·S/Σx·ρ), CFPP: ((T<sub>K</sub>/273.15)<sup>12.5</sup>)<sub>х</sub> = Σx<sub>i</sub>·(…)<sub>i</sub> (Ху–Бернс, сургалтын). <b>LP:</b> min Σc<sub>i</sub>x<sub>i</sub>, Σx<sub>i</sub> = 1, A·x ≤ b, 0 ≤ x<sub>i</sub> ≤ x<sub>max</sub> — Big-M симплекс; хязгаарын <b>сүүдрийн үнэ</b> = зорилгын функцийн өөрчлөлт / хязгаарын 1 нэгж.</p>" +
      "<p><b>VI (ASTM D2270):</b> VI = (L − U)/(L − H)·100, U — KV40, L ба H — VI = 0 ба 100 цуврал тосны KV40 (тухайн KV100-д; хүснэгтийг лог-логоор интерполяцласан); VI &gt; 100 үед N = (log H − log U)/log Y, VI = (10<sup>N</sup> − 1)/0.00715 + 100. <b>SAE J300:</b> KV100 муж (20: 5.6–9.3, 30: 9.3–12.5, 40: 12.5–16.3, 50: 16.3–21.9), W зэрэг — CCS (0W ≤ 6200 мПа·с @ −35 °C, 5W 6600 @ −30, 10W 7000 @ −25, 15W 7000 @ −20) ба KV100-ийн доод хязгаар. Суурь тос холих: ln ν = Σx<sub>i</sub>ln ν<sub>i</sub>; CCS-ийг Уолтерын экстраполяциар ойролцоолсон (сургалтын).</p>",
    safety: "Бензин, бутан — маш шатамхай (I ангилал): савны газардуулга, статик цахилгаанаас сэргийлэх (урсгалын хурд ≤ 1 м/с эхэнд), ATEX тоног төхөөрөмж. MTBE гүний усыг бохирдуулна — асгаралтын хамгаалалт. Тос холих 50–60 °C, VII концентрат зуурамтгай — насосны даралт.",
    steps: ["Анхны жорыг онлайн анализатороор шалгаж зөрчлийг тодорхойлно", "LP-ээр хамгийн бага өртөгтэй жорыг олно", "Сүүдрийн үнээр октан/RVP-ийн өртгийг тайлбарлана; өвлийн дизелийг CFPP −32 °C-д холино", "Тосолгооны тосны VI, огтлолтын дараах KV100, CCS-ийг тооцно", "Зорилтот SAE J300 зэргийг хамгийн бага өртгөөр хангана"],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн", opts: [["ai92", "Бензин АИ-92"], ["ai95", "Бензин АИ-95"], ["dsS", "Дизель зуны"], ["dsW", "Дизель өвлийн (CFPP −32 °C)"], ["lube", "Тосолгооны тос"]], v: "ai92" },
      { k: "season", n: "Бензин: улирал (RVP)", opts: [["sum", "Зун 45–60 кПа"], ["win", "Өвөл 60–90 кПа"]], v: "sum" },
      { k: "mrg", n: "LP: октаны нөөц", u: "RON", min: 0, max: 1.5, step: 0.1, v: 0.3 },
      { k: "cmp", n: "Гар жор: компонент (бензин / дизель)", opts: [0, 1, 2, 3, 4, 5].map((i) => [String(i), `№${i + 1}: ${GC[i][0].split(" (")[0]}${DC[i] ? " / " + DC[i][0].split(" (")[0] : ""}`]), v: "0" },
      { k: "pct", n: "Гар жор: компонентын хувь", u: "%", min: 0, max: 100, step: 1, v: 10 },
      { k: "base", n: "Тос: суурь тосны систем", opts: Object.keys(BASE).map((k) => [k, BASE[k].n]), v: "g1" },
      { k: "xh", n: "Тос: хүнд суурь тосны хувь", u: "%", min: 0, max: 100, step: 1, v: 60 },
      { k: "vii", n: "Тос: VI сайжруулагч", u: "масс %", min: 0, max: 12, step: 0.25, v: 1.0 },
      { k: "grade", n: "Тос: зорилтот зэрэг", opts: Object.keys(TGT).map((k) => [k, k === "40" ? "SAE 40 (нэг зэрэгт)" : k]), v: "15W-40" },
    ],
    actions: [{ k: "test", n: "Шалгах (анализатор + лаб)", pri: true, icon: "flask" }, { k: "opt", n: "Оновчлох (LP / хайлт)", icon: "zap" }, { k: "mkt", n: "Зах зээлийн үнэ шинэчлэх", icon: "shuffle" }],
    chart: { x: "Компонент", y: "эзлэхүүн %", type: "line", series: [{ n: "" }] },
    cols: ["Бүтээгдэхүүн", "Жор, %", "RON / цетан / KV100", "MON / CFPP / VI", "RVP, S / зэрэг", "Өртөг (₮/л, $/т)", "Дүгнэлт"],
    view: { pos: [-0.6, 7.6, 12.8], target: [-0.6, 1.2, 0] },
    reset() { seed = newSeed(); rec = { g: [10, 25, 30, 30, 0, 5], d: [60, 30, 10, 0, 0] }; GC.forEach((c, i) => (c[9] = [1650, 2050, 2250, 2000, 1100, 2900][i])); DC.forEach((c, i) => (c[5] = [2150, 2300, 1850, 1950, 2400][i])); lub = last = lpRes = null; X.setParam("pct", cur()[+P.cmp] ?? 0); scene(); setChart(); X.result(null); },
    onParam(k) {
      if (k === "prod" || k === "cmp") { const i = +P.cmp | 0; X.setParam("pct", i < cur().length ? cur()[i] : 0); }
      if (k === "pct") { const x = cur(), i = +P.cmp | 0; if (i < x.length && (isG() || isD())) { const v = clamp(+P.pct, 0, 100), rest = x.reduce((a, b, j) => a + (j === i ? 0 : b), 0); x.forEach((b, j) => { x[j] = j === i ? v : rest > 0 ? b / rest * (100 - v) : (100 - v) / (x.length - 1); }); for (let j = 0; j < x.length; j++) x[j] = Math.round(x[j] * 10) / 10; } }
      scene(); setChart();
    },
    onAction(k) {
      if (k === "test") test(); else if (k === "opt") optimize();
      else if (k === "mkt") { seed = newSeed(); const r = rng(seed); GC.forEach((c, i) => (c[9] = Math.round([1650, 2050, 2250, 2000, 1100, 2900][i] * (1 + 0.12 * r.g()))));
        DC.forEach((c, i) => (c[5] = Math.round([2150, 2300, 1850, 1950, 2400][i] * (1 + 0.1 * r.g())))); X.note("Компонентын үнэ шинэчлэгдэв — LP-г дахин шийд"); dirty = true; }
    },
    tick(dt, t) { dt = clamp(fin(dt), 0, 0.05); fl.update(dt); if (ket.g.visible) shaft.rotation.y += dt * 4; scrT += dt; if (dirty && scrT > 0.2) { scrT = 0; dirty = false; drawScr(); } },
    read() {
      const o = evalCur(); if (isG()) return [["RON / MON", `${nf(o.ron, 1)} / ${nf(o.mon, 1)}`], ["RVP", nf(o.rvp, 1), "кПа"], ["S", nf(o.s, 1), "ppm"], ["Өртөг", grp(o.cost), "₮/л"]];
      if (isD()) return [["Цетан", nf(o.cn, 1)], ["CFPP", nf(o.cfpp, 1), "°C"], ["S", nf(o.s, 1), "ppm"], ["Өртөг", grp(o.cost), "₮/л"]];
      return [["KV100", nf(o.k100, 2), "мм²/с"], ["VI", nf(o.vi, 0)], ["SAE", o.grade], ["Өртөг", grp(o.cost), "$/т"]];
    },
    busy: () => false,
    snap: () => ({ seed, g: rec.g, d: rec.d, pg: GC.map((c) => c[9]), pd: DC.map((c) => c[5]) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (+s.seed >>> 0) || seed;
      if (Array.isArray(s.g) && s.g.length === GC.length) rec.g = s.g.map((v) => num(v, 0, 100, 0)); if (Array.isArray(s.d) && s.d.length === DC.length) rec.d = s.d.map((v) => num(v, 0, 100, 0));
      if (Array.isArray(s.pg) && s.pg.length === GC.length) s.pg.forEach((v, i) => (GC[i][9] = num(v, 100, 1e5, GC[i][9]))); if (Array.isArray(s.pd) && s.pd.length === DC.length) s.pd.forEach((v, i) => (DC[i][5] = num(v, 100, 1e5, DC[i][5])));
      scene(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= ctrl — баганын удирдлагын бүтэц (RGA), даралт, хэмжилт, дохиоллын менежмент ======================= */
M.ctrl = (X) => {
  const P = X.p;
  /* ---- тавагт бинар багана (CMO, α тогтмол, 41 шат, тэжээл 21-р, q = 1): L, V → xD, xB (xB-ээр хуваах арга) ---- */
  function col(L, V, a, z = 0.5) {
    const N = 41, NF = 21, F = 1, D = V - L, B = F - D; if (D <= 1e-4 || B <= 1e-4) return null; const Ls = L + F, eq = (x) => a * x / (1 + (a - 1) * x);
    const g = (xB) => { const xD = (F * z - B * xB) / D; let x = xB, y = eq(x); for (let i = 2; i <= N; i++) { x = i <= NF ? (V * y + B * xB) / Ls : (V * y - D * xD) / L; x = clamp(x, 0, 1); y = eq(x); } return y - xD; };
    let lo = 1e-9, hi = Math.min(z * F / B, 1) - 1e-9; for (let k = 0; k < 72; k++) { const m = Math.sqrt(lo * hi); if (g(m) > 0) hi = m; else lo = m; }
    const xB = Math.sqrt(lo * hi); return { xB, xD: (F * z - B * xB) / D, D, B };
  }
  function design(p, a) { const Lr = bisect((L) => (col(L, L + 0.5, a)?.xD ?? 0) - p, 0.55, 40, 50), c = col(Lr, Lr + 0.5, a); return { L: Lr, V: Lr + 0.5, xD: c.xD, xB: c.xB }; }
  function gains(d, a, cfg) {
    const h = 1e-3 * d.L, f = cfg === "DV" ? (u1, u2) => col(u2 - u1, u2, a) : (u1, u2) => col(u1, u2, a), u1 = cfg === "DV" ? d.V - d.L : d.L, u2 = d.V;
    const p1 = f(u1 + h, u2), m1 = f(u1 - h, u2), p2 = f(u1, u2 + h), m2 = f(u1, u2 - h), pz = cfg === "DV" ? col(d.L, d.V, a, 0.5 + h) : col(d.L, d.V, a, 0.5 + h), mz = col(d.L, d.V, a, 0.5 - h);
    const K = [[(p1.xD - m1.xD) / (2 * h), (p2.xD - m2.xD) / (2 * h)], [(p1.xB - m1.xB) / (2 * h), (p2.xB - m2.xB) / (2 * h)]], Kz = [(pz.xD - mz.xD) / (2 * h), (pz.xB - mz.xB) / (2 * h)];
    const det = K[0][0] * K[1][1] - K[0][1] * K[1][0], lam = K[0][0] * K[1][1] / det, t = K.flat().reduce((s, v) => s + v * v, 0), dd = Math.abs(det), s1 = Math.sqrt((t + Math.sqrt(Math.max(0, t * t - 4 * dd * dd))) / 2), s2 = dd / s1;
    return { K, Kz, lam, gam: s1 / s2 };
  }
  function cloop(G, kind) {
    const tau = 60, lamT = 30, dt = 0.5, Kc = [tau / (G.K[0][0] * lamT), tau / (G.K[1][1] * lamT)], y = [0, 0], I2 = [0, 0], out = [], sp = kind === "sp" ? [0.002, 0] : [0, 0], dz = kind === "feed" ? 0.05 : 0; let u = [0, 0], iae = 0, mx = 0;
    for (let t = 0; t <= 400; t += dt) {
      const e = [sp[0] - y[0], sp[1] - y[1]]; for (let i = 0; i < 2; i++) { I2[i] += e[i] * dt / tau; u[i] = clamp(Kc[i] * (e[i] + I2[i]), -0.5, 0.5); }
      for (let i = 0; i < 2; i++) y[i] += dt / tau * (G.K[i][0] * u[0] + G.K[i][1] * u[1] + G.Kz[i] * dz - y[i]);
      iae += (Math.abs(sp[0] - y[0]) + Math.abs(sp[1] - y[1])) * dt; mx = Math.max(mx, Math.abs(y[1] - sp[1])); if (t % 4 === 0) out.push([t, y[0] * 1000, y[1] * 1000]);
    }
    return { out, iae, mx };
  }
  /* ---- агаарын конденсатор ба даралт ---- */
  const LAT = 330, P0 = 2.0, T0 = 85, BK = 3969, UA = 75, HOLD = 134, VD = 10;
  const tcond = (Pb) => 1 / (1 / (T0 + 273.15) - Math.log(Math.max(Pb, 0.05) / P0) / BK) - 273.15;
  function press() {
    const Ta = +P.amb, m = P.pm, out = [], Kc = 1.2, Ti = 40, dt = 0.25; let Pb = P0, I = 0.5, u = 0.5, mn = 9, mxP = 0, sat = 0;
    const dutyOf = (Pb2, uu, load) => { const dT = Math.max(0, tcond(Pb2) - Ta); const phi = m === "fan" ? 0.4 + 0.6 * uu : m === "louv" ? 0.05 + 0.95 * uu : 1 - 0.9 * (1 - uu); return UA * dT * phi; };
    const fu = (uu) => dutyOf(P0, uu, 1) - VD * LAT; u = fu(0) >= 0 ? 0 : fu(1) <= 0 ? 1 : bisect(fu, 0, 1, 30); I = u;
    for (let t = 0; t <= 600; t += dt) {
      const load = t >= 60 ? +P.load / 100 : 1, e = Pb - P0; I = clamp(I + Kc * e * dt / Ti, 0, 1); u = clamp(I + Kc * e, 0, 1); if (u <= 0.001 || u >= 0.999) sat += dt;
      Pb = clamp(Pb + (VD * load - dutyOf(Pb, u, load) / LAT) / HOLD * dt, 0.3, 6); mn = Math.min(mn, Pb); mxP = Math.max(mxP, Pb); if (t % 5 === 0) out.push([t, Pb, u]);
    }
    return { out, Pend: Pb, mn, mx: mxP, sat, uEnd: u };
  }
  /* ---- хэмжилт ---- */
  const dpErr = (q, mode) => { const dp = Math.max(1e-4, (q / 100) ** 2), e = 0.075 / 100 / dp * 0.5 * 100; return mode === "both" ? Math.abs(Math.sqrt(q / 100) * 100 - q) / q * 100 : e; };
  const EPS = { c3: ["Пропан", 0.0035], c4: ["Бутан", 0.0045], nap: ["Бензин (нафта)", 0.001] };
  function radar() { const Pb = +P.pr, [nm, k] = EPS[P.prod] || EPS.c3, ev = 1 + k * Pb, H = 3.0, lvl = 1.5, d = H - lvl, dm = d * Math.sqrt(ev), lm = P.comp ? lvl : H - dm; return { nm, ev, err: (lm - lvl) * 1000, lm }; }
  /* ---- дохиолол (ISA 18.2 / EEMUA 191) ---- */
  const NT = 40;
  function alarms() {
    const r = rng(seed ^ 0xa1a), db = +P.db / 100, dly = +P.dly, sup = !!P.sup, tags = [];
    for (let i = 0; i < NT; i++) tags.push({ g: (r() < 0.5 ? -1 : 1) * (0.3 + r() * 1.5), tc: 20 + r() * 400, sd: 0.01 + r() * (i < 6 ? 0.06 : 0.02), lim: 0.03 + r() * 0.18, cons: i >= 3 && r() < 0.75 });
    const act = new Array(NT).fill(false), cnt = new Array(NT).fill(0), on = new Array(NT).fill(0), ev = new Array(6).fill(0), hist = tags.map(() => []); let tot = 0, pre = 0;
    const st = tags.map(() => 0);
    for (let t = 0; t < 3600; t++) {
      const trip = t >= 300;
      for (let i = 0; i < NT; i++) {
        const tg = tags[i]; st[i] = 0.92 * st[i] + tg.sd * r.g() * 0.4; const v = st[i] + (trip ? tg.g * (1 - Math.exp(-(t - 300) / tg.tc)) * 0.3 * Math.exp(-Math.max(0, t - 1500) / 600) : 0), hi = Math.abs(v) > tg.lim;
        if (!act[i]) { on[i] = hi ? on[i] + 1 : 0; if (on[i] > dly) { act[i] = true; if (!(sup && trip && tg.cons && t < 1500)) { tot++; ev[(t / 600) | 0]++; cnt[i]++; hist[i].push(t); if (!trip) pre++; } } }
        else if (Math.abs(v) < tg.lim * (1 - db) - 1e-9) act[i] = false;
      }
    }
    const chat = hist.filter((h) => h.some((t, k) => k >= 2 && t - h[k - 2] <= 60)).length, peak = Math.max(...ev), flood = ev.filter((v) => v > 10).length;
    return { ev, tot, peak, flood, chat, pre, top: cnt.map((c, i) => [i, c]).sort((a, b) => b[1] - a[1]).slice(0, 5) };
  }

  /* ---- 3D ---- */
  slab(X, 15.8, 6.8);
  const tw = tower(X, [[0, 0], [0.6, 0.02], [0.6, 6.0], [0.35, 6.4], [0.001, 6.45]], "#cfd5dc"); X.add(tw.g, -4.6, 0.05, -1.0); X.tag(tw.shell, "Нэрэх багана (41 онолын шат, тэжээл 21-р шат)");
  const reb = hx(X, 1.6, 0.3); X.add(reb.g, -3.0, 0.05, 0.6); X.tag(reb.shell, "Буцалгагч (уураар): V-ийг удирдана");
  const rack = new T.Group(); X.add(rack, -1.0, 0, -1.0); [[-1.4, -0.6], [1.4, -0.6], [-1.4, 0.6], [1.4, 0.6]].forEach(([x, z]) => { const l = X.box(0.12, 4.4, 0.12, "#64748b"); l.position.set(x, 0, z); rack.add(l); });
  const acc = X.box(3.2, 0.35, 1.5, "#94a3b8", { m: 0.4 }); acc.position.y = 4.4; rack.add(acc); X.tag(acc, "Агаарын конденсатор (3 сэнс, VFD), жалюз");
  const fans = [-1.0, 0, 1.0].map((x) => { const f = new T.Group(); f.position.set(x, 4.8, 0); rack.add(f); for (let k = 0; k < 4; k++) { const b = X.box(0.9, 0.03, 0.14, "#334155"); b.rotation.y = k * Math.PI / 4; b.position.y = 0; f.add(b); } return f; });
  const lv = X.box(3.2, 0.05, 1.5, "#475569"); lv.position.y = 4.95; rack.add(lv);
  const drum = hdrum(X, 0.45, 1.6, "#e2e8f0"); X.add(drum.g, 2.2, 0.05, -1.0); X.tag(drum.g, "Рефлюксийн сав (LPG/бензин) — радар түвшний хэмжүүр");
  const rad = X.lathe([[0.0, 0], [0.16, 0], [0.06, 0.3], [0.06, 0.5]], "#f59e0b", { m: 0.4 }); rad.rotation.x = Math.PI; X.add(rad, 2.2, 1.55, -1.0); X.tag(rad, "Радар (FMCW) түвшин хэмжүүр — уурын диэлектрик нөхөлттэй");
  pipeRun(X, [[-4.6, 6.45, -1.0], [-4.6, 6.8, -1.0], [-1.0, 6.8, -1.0], [-1.0, 4.75, -1.0]], 0.1, "#94a3b8"); pipeRun(X, [[-1.0, 4.4, -1.0], [-1.0, 3.6, -1.0], [2.2, 3.6, -1.0], [2.2, 1.0, -1.0]], 0.08, "#94a3b8");
  pipeRun(X, [[2.2, 0.3, -0.4], [2.2, 0.3, 0.7], [-3.8, 0.3, 0.7], [-3.8, 5.6, -0.4]], 0.06, "#b45309");
  const orf = X.cyl(0.13, 0.13, 0.05, "#0f172a"); orf.rotation.z = Math.PI / 2; X.add(orf, 0.0, 0.3, 0.7); const dpt = X.rbox(0.28, 0.36, 0.22, 0.04, "#1d4ed8"); X.add(dpt, 0.0, 0.55, 0.95);
  X.tag(dpt, "Диафрагм + ΔP дамжуулагч (ISO 5167): Q = k·√ΔP");
  const desk = X.rbox(4.2, 0.9, 1.2, 0.05, "#334155"); X.add(desk, 4.6, 0.05, 2.2); const mon = hmi(X, 3.6, 2.2, { y0: 0.9 }); X.add(mon.g, 4.6, 0.05, 2.0, -0.15); X.tag(desk, "Операторын пульт (DCS): дохиоллын жагсаалт, трендүүд");
  const vapor = flowPts(X, [[[-4.6, 6.45, -1.0], [-4.6, 6.8, -1.0], [-1.0, 6.8, -1.0], [-1.0, 4.75, -1.0]]], isLow() ? 30 : 60, "#e0f2fe", 0.1);

  /* ---- төлөв ---- */
  let seed = 1, D0 = null, G = null, CL = null, PR = null, AL = null, job = null, dirty = true, scrT = 0, fanW = 1;
  function setChart() {
    const s = P.sec;
    if (s === "press") { X.chartCfg({ x: "t, с", y: "P, бар(а) / u", type: "line", series: [{ n: "Даралт", c: "#e11d48" }, { n: "Удирдлагын гаралт u", c: "#2563eb" }], lines: [{ y: P0, n: "SP", c: "#16a34a" }] }); if (PR) { X.plotSet(0, PR.out.map((p) => [p[0], p[1]])); X.plotSet(1, PR.out.map((p) => [p[0], p[2] * 2])); } return; }
    if (s === "meas") { X.chartCfg({ x: "Урсгал, % (max)", y: "Хэмжилтийн алдаа, % уншилтаас", type: "line", series: [{ n: "√ дамжуулагчид", c: "#2563eb" }, { n: "√ хоёр дахин (DCS + дамжуулагч)", c: "#e11d48" }], lines: [{ x: +P.cut, n: "бага урсгалын таслалт", c: "#64748b" }] });
      const a = [], b = []; for (let q = 5; q <= 100; q += 5) { a.push([q, Math.min(20, dpErr(q, "tx"))]); b.push([q, Math.min(60, dpErr(q, "both"))]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    if (s === "alarm") { X.chartCfg({ x: "10 минутын цонх", y: "Дохиолол / 10 мин", type: "line", series: [{ n: "" }], lines: [{ y: 10, n: "үер (EEMUA 191)", c: "#e11d48" }] }); X.bars(AL ? AL.ev.map((v, i) => [`${i * 10}–${i * 10 + 10}`, v, v > 10 ? "#e11d48" : "#2563eb"]) : []); return; }
    X.chartCfg({ x: "t, мин", y: "Δx ×1000 (мольн хэсэг)", type: "line", series: [{ n: "Δx_D", c: "#e11d48" }, { n: "Δx_B", c: "#2563eb" }], lines: [] }); if (CL) { X.plotSet(0, CL.out.map((p) => [p[0], p[1]])); X.plotSet(1, CL.out.map((p) => [p[0], p[2]])); }
  }
  function calcRGA() { D0 = design(+P.pur, +P.alpha); G = gains(D0, +P.alpha, P.cfg); }
  function doRGA() {
    calcRGA(); const g2 = gains(D0, +P.alpha, P.cfg === "LV" ? "DV" : "LV"); X.step(0);
    if (D0.xD < +P.pur - 0.0005) X.note(`α = ${+P.alpha}, 41 шаттай баганад x_D = ${+P.pur} хүрэхгүй (L/F = 40 хүртэл) — α-г өсгө эсвэл цэвэршилтийг бууруул`, true);
    X.row(["Бүтэц", `${P.cfg}, x_D = ${nf(D0.xD, 4)}, α = ${+P.alpha}`, `λ₁₁ = ${nf(G.lam, 2)}`, `γ = ${nf(G.gam, 1)}`, `K = [${G.K.flat().map((v) => nf(v, 3)).join("; ")}]`, Math.abs(G.lam) > 5 ? "хүчтэй харилцан нөлөө ✘" : G.lam < 0 ? "сөрөг λ — хос буруу ✘" : "хосолж болно ✔"]);
    X.result(`<b>Харьцангуй өсгөлтийн матриц (RGA):</b> λ₁₁ = K₁₁K₂₂/(K₁₁K₂₂ − K₁₂K₂₁) = <b>${nf(G.lam, 2)}</b> (${P.cfg}); харьцуулахад ${P.cfg === "LV" ? "DV" : "LV"}: ${nf(g2.lam, 2)}. Нөхцөлийн тоо γ = σ<sub>max</sub>/σ<sub>min</sub> = ${nf(G.gam, 1)}. Цэвэршилт өндөр (x<sub>D</sub> = ${nf(D0.xD, 4)}) багананд LV бүтцэд L ба V хоёул x<sub>D</sub>, x<sub>B</sub>-д бараг ижил нөлөөлдөг (матриц бараг ганц) тул λ ≫ 1 — нэг контурыг хаахад нөгөөгийн өсгөлт ${nf(G.lam, 0)} дахин өөрчлөгдөнө. DV бүтэц (D-ээр x<sub>D</sub>) материалын тэнцлээр хүчийг салгадаг.`);
  }
  function drawScr() {
    mon.draw((c, Wd, H) => {
      const s = P.sec; panelBg(c, Wd, H, { rga: "Багана: x_D / x_B контур", press: "Даралтын контур PIC-101", meas: "Хэмжилтийн шалгалт", alarm: "Дохиоллын KPI (EEMUA 191)" }[s] || "DCS", job ? "тооцоолж байна…" : "");
      let L = [];
      if (s === "rga" && G) L = [["Бүтэц", P.cfg], ["x_D / x_B", `${nf(D0.xD, 4)} / ${nf(D0.xB, 4)}`], ["L / V (F = 1)", `${nf(D0.L, 2)} / ${nf(D0.V, 2)}`], ["λ₁₁ (RGA)", nf(G.lam, 2)], ["γ (нөхцөлийн тоо)", nf(G.gam, 1)], ["Сүүлийн IAE", CL ? nf(CL.iae, 3) : "—"]];
      if (s === "press") L = [["Орчны T", `${+P.amb} °C`], ["Арга", { fan: "Сэнсний VFD", louv: "Жалюз + сэнс", hvb: "Халуун уурын тойрог" }[P.pm]], ["Ачааллын алхам", `${+P.load} %`], ["P эцсийн", PR ? `${nf(PR.Pend, 3)} бар` : "—"], ["P min / max", PR ? `${nf(PR.mn, 2)} / ${nf(PR.mx, 2)}` : "—"], ["Ханасан хугацаа", PR ? `${nf(PR.sat, 0)} с` : "—"]];
      if (s === "meas") { const rd = radar(); L = [["ΔP урсгал", `${+P.q} %`], ["Алдаа (√ дамжуулагчид)", `±${nf(dpErr(+P.q, "tx"), 2)} %`], ["√ хоёр дахин бол", `${nf(Math.sqrt(+P.q / 100) * 100, 1)} % уншина`], ["Радар: бүтээгдэхүүн", `${rd.nm}, ${+P.pr} бар`], ["ε (уур)", nf(rd.ev, 4)], ["Түвшний алдаа", `${nf(rd.err, 1)} мм${P.comp ? " (нөхсөн)" : ""}`]]; }
      if (s === "alarm") L = AL ? [["Нийт дохиолол / ц", AL.tot], ["Хэвийн үеийн / 5 мин", AL.pre], ["Оргил / 10 мин", AL.peak], ["Үерийн цонх", `${AL.flood} / 6`], ["Chattering таг", AL.chat], ["Тохиргоо", `DB ${+P.db} %, саатал ${+P.dly} с${P.sup ? ", төлөвт дарах" : ""}`]] : [["Сценари", "буцалгагчийн уур тасрах (t = 5 мин)"]];
      L.forEach(([a, b], i) => { const y = 84 + i * (H - 110) / Math.max(5, L.length); txt(c, a, 24, y, { px: 22, c: "#93c5fd", max: 380 }); txt(c, String(b), 420, y, { px: 24, c: "#f8fafc", max: Wd - 440 }); });
    });
  }

  const I = {
    title: "Процессын автомат удирдлага: нэрэх баганын LV/DV бүтэц ба RGA, даралтын удирдлага, √ΔP ба радар хэмжилт, дохиоллын менежмент",
    goal: "Тавагт загвараас (41 шат, α) баганын <b>тогтвортой төлөвийн өсгөлтийн матриц</b>ийг тооцож LV ба DV бүтцийн <b>RGA</b>, нөхцөлийн тоог харьцуулах, PI контуруудын <b>харилцан нөлөө</b>г алхмын хариугаар харах; агаарын конденсатортой баганын <b>даралтын удирдлага</b>ыг Монголын −35…+35 °C-д (сэнс, жалюз, халуун уурын тойрог) шалгах; диафрагмын <b>√ΔP</b> урсгалын алдаа, давхар язгуур, радар түвшний <b>уурын диэлектрик</b> алдааг тооцох; дохиоллын <b>үер, chattering</b>-ийг ISA 18.2 / EEMUA 191-ээр үнэлж deadband, саатал, төлөвт дарах аргаар бууруулах.",
    kit: ["Нэрэх багана, буцалгагч, агаарын конденсатор (VFD сэнс, жалюз), рефлюксийн сав", "Диафрагм ISO 5167 + ΔP дамжуулагч (±0.075 % span), FMCW радар түвшин хэмжүүр", "DCS: PI контур, тренд, дохиоллын журнал", "ISA-18.2 / IEC 62682, EEMUA 191 гарын авлага"],
    theory: "<p><b>RGA:</b> Λ = K ∘ (K<sup>−1</sup>)<sup>T</sup>, 2×2-т λ₁₁ = K₁₁K₂₂/(K₁₁K₂₂ − K₁₂K₂₁). λ ≈ 1 — харилцан нөлөө бага; λ ≫ 1 — матриц бараг ганц, хоёр контур бие биенээ эсэргүүцнэ; λ &lt; 0 — хос буруу. K-г тавагт загвараас төвийн ялгавраар (±0.1 %) олно. Нөхцөлийн тоо γ = σ<sub>max</sub>/σ<sub>min</sub>.</p>" +
      "<p><b>Даралт:</b> dP/dt = (ṁ<sub>уур</sub> − Q<sub>конд</sub>/λ)/C, Q<sub>конд</sub> = UA·(T<sub>конд</sub>(P) − T<sub>агаар</sub>)·φ(u); T<sub>конд</sub>(P) — Клаузиус–Клапейрон. Өвөл байгалийн татлагаар ч хэт хөрнө (сэнс 0 % хангалтгүй) → жалюз эсвэл халуун уурын тойрог; зун сэнс 100 %-д ханаж P өснө.</p>" +
      "<p><b>√ΔP урсгал:</b> Q = k√ΔP → δQ/Q = ½·δΔP/ΔP; 10 % урсгалд ΔP = 1 % span тул ±0.075 % span алдаа уншилтын ±3.75 % болно (хэмжих муж ≈ 4:1). Язгуурыг хоёр газар авбал уншилт √Q болно. <b>Радар:</b> уурын фазад долгионы хурд c/√ε<sub>v</sub> тул зай √ε<sub>v</sub> дахин урт харагдаж түвшин бага уншина (өндөр даралтын LPG). <b>Дохиолол (EEMUA 191):</b> хэвийн үед ≤ 1 / 10 мин, үер &gt; 10 / 10 мин, chattering — 60 с-д ≥ 3 удаа.</p>",
    safety: "Удирдлагын бүтцийг өөрчлөхдөө MOC (өөрчлөлтийн менежмент) хийж, түр хугацаанд гар горимд шилжүүлнэ. Даралт хэт өсвөл хамгаалалтын хавхлага (PSV) бамбар руу нээгдэнэ — PIC нь хамгаалалт биш. Дохиоллыг дарах, тайлбарлах (shelving) нь баримтжуулсан журмаар; хамгаалалтын давхарга (SIS)-ын дохиог бүү дар.",
    steps: ["LV ба DV бүтцийн K, RGA, нөхцөлийн тоог тооцно", "x_D-ийн SP алхам ба тэжээлийн найрлагын үймээгээр харилцан нөлөөг харьцуулна", "Даралтын контурыг өвөл/зун, сэнс/жалюз/тойрогтой туршина", "√ΔP урсгал ба радар түвшний алдааг тооцож нөхөлтийг шалгана", "Дохиоллын үер, chattering-ийг тохиргоогоор EEMUA-ийн зорилтод хүргэнэ"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["rga", "Баганын бүтэц (RGA)"], ["press", "Даралтын удирдлага"], ["meas", "√ΔP ба радар"], ["alarm", "Дохиоллын менежмент"]], v: "rga" },
      { k: "cfg", n: "Бүтэц", opts: [["LV", "LV (L → x_D, V → x_B)"], ["DV", "DV (D → x_D, V → x_B)"]], v: "LV" },
      { k: "pur", n: "Дээд бүтээгдэхүүний цэвэршилт x_D", min: 0.95, max: 0.995, step: 0.001, v: 0.99 },
      { k: "alpha", n: "Харьцангуй ууршимтгай α", min: 1.3, max: 2.5, step: 0.05, v: 1.5 },
      { k: "dist", n: "Үймээ", opts: [["sp", "x_D SP +0.002"], ["feed", "Тэжээлийн z +0.05"]], v: "sp" },
      { k: "amb", n: "Орчны агаарын T", u: "°C", min: -35, max: 35, step: 1, v: -20 },
      { k: "pm", n: "Даралтын удирдлага", opts: [["fan", "Сэнсний хурд (VFD)"], ["louv", "Жалюз + сэнс"], ["hvb", "Халуун уурын тойрог"]], v: "fan" },
      { k: "load", n: "Ачааллын алхам (t = 60 с)", u: "%", min: 70, max: 130, step: 1, v: 115 },
      { k: "q", n: "Урсгал (ΔP хэмжүүр)", u: "% max", min: 5, max: 100, step: 1, v: 20 },
      { k: "cut", n: "Бага урсгалын таслалт", u: "%", min: 0, max: 15, step: 1, v: 6 },
      { k: "prod", n: "Радар: бүтээгдэхүүн", opts: Object.keys(EPS).map((k) => [k, EPS[k][0]]), v: "c3" },
      { k: "pr", n: "Радар: савны даралт", u: "бар", min: 1, max: 25, step: 0.5, v: 16 },
      { k: "comp", n: "Радар: уурын нөхөлт (лавлах ойлгогч)", bool: true, v: false },
      { k: "db", n: "Дохиолол: deadband", u: "%", min: 0, max: 10, step: 0.5, v: 0 },
      { k: "dly", n: "Дохиолол: асах саатал", u: "с", min: 0, max: 30, step: 1, v: 0 },
      { k: "sup", n: "Дохиолол: төлөвт дарах (first-out)", bool: true, v: false },
    ],
    actions: [{ k: "rga", n: "K ба RGA тооцох", pri: true, icon: "zap" }, { k: "step", n: "Хаалттай контурын хариу", icon: "play" }, { k: "press", n: "Даралтын туршилт (10 мин)", icon: "timer" }, { k: "meas", n: "Хэмжилтийг шалгах", icon: "search" }, { k: "alarm", n: "Дохиоллын сценари (1 цаг)", icon: "bolt" }],
    chart: { x: "t, мин", y: "Δx ×1000", type: "line", series: [{ n: "Δx_D" }, { n: "Δx_B" }] },
    cols: ["Хэсэг", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Үр дүн 3", "Дүгнэлт"],
    view: { pos: [0.2, 7.8, 13.6], target: [0, 2.6, 0] },
    reset() { seed = newSeed(); CL = PR = AL = null; job = null; calcRGA(); setChart(); dirty = true; X.result(null); },
    onParam(k) {
      if (k === "sec") { X.look(P.sec === "press" ? [-1, 3.5, -1] : P.sec === "meas" ? [1.2, 0.8, 0] : P.sec === "alarm" ? [4.6, 1.6, 2] : [-3, 3, -0.5]); }
      if (["cfg", "pur", "alpha"].includes(k)) { calcRGA(); CL = null; } if (["amb", "pm", "load"].includes(k)) PR = null; if (["db", "dly", "sup"].includes(k)) AL = null; setChart(); dirty = true;
    },
    onAction(k) {
      const go = (s) => { if (P.sec !== s) { X.setParam("sec", s); I.onParam("sec"); } };
      if (k === "rga") { go("rga"); doRGA(); setChart(); }
      else if (k === "step") { go("rga"); calcRGA(); job = { k, t: 0 }; }
      else if (k === "press") { go("press"); job = { k, t: 0 }; }
      else if (k === "meas") { go("meas"); const rd = radar(), q = +P.q, rdq = q < +P.cut ? 0 : q; X.step(3);
        X.row(["Хэмжилт", `Q ${q} %, ${rd.nm} ${+P.pr} бар`, `±${nf(dpErr(q, "tx"), 2)} % уншилтаас`, `давхар √: ${nf(Math.sqrt(q / 100) * 100, 1)} %`, `радар ${nf(rd.err, 1)} мм`, `DCS уншилт ${nf(rdq, 0)} %${q < +P.cut ? " (таслалт)" : ""}`]);
        X.result(`<b>ΔP урсгал:</b> ${q} %-д ΔP = ${nf((q / 100) ** 2 * 100, 2)} % span → алдаа ±${nf(dpErr(q, "tx"), 2)} % уншилтаас; хэрэв √-г дамжуулагч ба DCS хоёуланд нь авбал ${nf(Math.sqrt(q / 100) * 100, 1)} % уншина (системт алдаа). Бага урсгалын таслалт ${+P.cut} %-аас доош тэг харуулна. <b>Радар:</b> ${rd.nm}-ы уур ${+P.pr} бар-д ε<sub>v</sub> = ${nf(rd.ev, 4)} → түвшин ${nf(Math.abs(rd.err), 1)} мм ${rd.err < 0 ? "бага" : "их"} уншина${P.comp ? " — лавлах ойлгогчоор нөхсөн" : " — лавлах ойлгогчоор (dynamic vapour compensation) нөхөх хэрэгтэй"}.`); setChart(); dirty = true; }
      else if (k === "alarm") { go("alarm"); job = { k, t: 0 }; }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); fanW = lerp(fanW, PR ? clamp(PR.uEnd, 0.05, 1) : 0.6, dt); fans.forEach((f) => (f.rotation.y += dt * 14 * fanW)); vapor.update(dt);
      if (job) { job.t += dt; if (job.t > 0.6) { const k = job.k; job = null;
        if (k === "step") { CL = cloop(G, P.dist); X.step(1); X.row(["Хаалттай контур", `${P.cfg}, ${P.dist === "sp" ? "x_D SP алхам" : "z алхам"}`, `IAE ${nf(CL.iae, 3)}`, `max |Δx_B| ${nf(CL.mx * 1000, 2)}‰`, `λ₁₁ ${nf(G.lam, 1)}`, CL.mx * 1000 > 1 ? "харилцан нөлөө их" : "харилцан нөлөө бага"]);
          X.result(`<b>Хоёр PI контур (λ-тохируулга, τ = 60 мин):</b> IAE = ${nf(CL.iae, 3)}, нөгөө гаралтын хамгийн их хазайлт ${nf(CL.mx * 1000, 2)}‰. ${P.cfg === "LV" ? "LV-д x_D-г засахаар L өөрчлөгдөхөд x_B мөн хазайж, V контур түүнийг засах гэж L контурыг дахин үймүүлнэ." : "DV-д D өөрчлөгдөхөд материалын тэнцэл шууд өөрчлөгдөж хоёр гаралт бие даасан болно."}`); }
        else if (k === "press") { PR = press(); X.step(2); const ok = Math.abs(PR.Pend - P0) < 0.03 && PR.mn > P0 - 0.25 && PR.mx < P0 + 0.25;
          X.row(["Даралт", `${+P.amb} °C, ${{ fan: "VFD", louv: "жалюз", hvb: "HVB" }[P.pm]}, ачаалал ${+P.load} %`, `P_эцс ${nf(PR.Pend, 3)} бар`, `min/max ${nf(PR.mn, 2)}/${nf(PR.mx, 2)}`, `ханалт ${nf(PR.sat, 0)} с`, ok ? "контур барьж чадав ✔" : "контур ханасан ✘"]);
          X.result(`<b>Даралтын контур:</b> ${ok ? "SP-г барьж чадлаа." : PR.uEnd >= 0.99 ? "Конденсаторын хүчин чадал хүрэлцэхгүй (u = 100 %) — даралт өсөж PSV-д ойртоно: зуны оргил ачааллыг бууруулах эсвэл усан шүршилт." : PR.uEnd <= 0.01 ? "Хэт хөргөлт: u = 0 байхад ч даралт SP-ээс доош — өвөл жалюз эсвэл халуун уурын тойргоор удирдана; хэт хөрсөн рефлюкс дотоод урсгалыг өсгөж эрчим хүч зарцуулна." : "Даралт удаан тогтворжиж байна — PI-г тохируул."}`); }
        else if (k === "alarm") { AL = alarms(); X.step(4); const ok = AL.peak <= 10 && AL.chat === 0;
          X.row(["Дохиолол", `DB ${+P.db} %, ${+P.dly} с${P.sup ? ", дарах" : ""}`, `нийт ${AL.tot}`, `оргил ${AL.peak}/10 мин`, `chattering ${AL.chat}`, ok ? "EEMUA зорилтод ✔" : `үер ${AL.flood} цонх ✘`]);
          X.result(`<b>Дохиоллын шинжилгээ (1 цаг, 40 таг, 5-р минутад буцалгагчийн уур тасарна):</b> нийт ${AL.tot}, оргил ${AL.peak} / 10 мин (${AL.peak > 10 ? "<b>үер</b>" : "үергүй"}), chattering ${AL.chat} таг. Хамгийн их давтагдсан таг: ${AL.top.map(([i, c]) => `TI-${100 + i} (${c})`).join(", ")}. Deadband нь шуугианы ойролцоох chattering-ийг, асах саатал нь түр зуурын хэлбэлзлийг, төлөвт дарах нь (first-out) нэг шалтгаанаас үүдсэн дараагийн дохиолуудыг багасгана.`); }
        setChart(); dirty = true; } }
      scrT += dt; if (dirty && scrT > 0.2) { scrT = 0; dirty = false; drawScr(); }
    },
    read() { return [["x_D / x_B", D0 ? `${nf(D0.xD, 4)} / ${nf(D0.xB, 4)}` : "—"], ["λ₁₁", G ? nf(G.lam, 2) : "—"], ["P эцсийн", PR ? nf(PR.Pend, 3) : "—", "бар"], ["ΔP алдаа", nf(dpErr(+P.q, "tx"), 2), "%"], ["Радарын алдаа", nf(radar().err, 1), "мм"], ["Дохиолол (оргил)", AL ? AL.peak : "—", "/10 мин"]]; },
    busy: () => !!job,
    snap: () => ({ seed }),
    load(s) { if (!s || typeof s !== "object") return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; AL = null; } calcRGA(); setChart(); dirty = true; },
    dispose() {},
  };
  return I;
};

/* ======================= petchem — уурын пиролиз ба хийн фазын полиэтилен ======================= */
M.petchem = (X) => {
  const P = X.p;
  // пиролизийн тэжээл: [A с⁻¹, E Дж/моль, M, хатуулгийн коэфф (кокс), үнэ $/т, нэр] — сургалтын утга (Froment-ийн хэлбэр)
  const FD = { eth: [4.65e13, 273020, 30, 1.0, 300, "Этан"], pro: [1.0e11, 211710, 44, 1.3, 480, "Пропан"], nap: [3.0e11, 221000, 95, 1.8, 620, "Хөнгөн нафта"] };
  const PR = { C2H4: 950, C3H6: 900, H2: 1500, CH4: 300, C4: 600, pyg: 650, fo: 350 }, TMTMAX = 1100;
  const GR = { lldpe: { n: "LLDPE хальс", mfi: [1.0, 0.2], rho: [0.918, 0.002] }, hdinj: { n: "HDPE шахаж цутгах", mfi: [8, 1.5], rho: [0.954, 0.003] }, hdfilm: { n: "HDPE хальс", mfi: [0.35, 0.08], rho: [0.950, 0.003] } };
  function pyro(o) {
    const f = FD[o.feed], n = 60, h = o.tau / n; let Xc = 0;
    for (let i = 0; i < n; i++) { const x = (i + 0.5) / n, T = 680 + (o.cot - 680) * Math.pow(x, 0.4) + 273.15; Xc += f[0] * Math.exp(-f[1] / (RG * T)) * (1 - Xc) * h; } Xc = Math.min(Xc, 0.995);
    const yH = (1 / f[2]) / (1 / f[2] + o.s / 18), pHC = o.cop * yH, sel = 1 - 0.06 * (pHC - 0.8); let y;
    if (o.feed === "eth") y = { C2H4: Xc * (83 - 12 * Xc) * 0.97 * sel, H2: 4.2 * Xc, CH4: Xc * (3 + 12 * Xc), C3H6: 1.5 * Xc, C4: 2 * Xc * Xc, pyg: 4 * Xc * Xc, fo: 0.3 * Xc, rec: 100 * (1 - Xc) };
    else if (o.feed === "pro") y = { C2H4: Xc * (44 - 6 * Xc) * sel, C3H6: Xc * (32 - 18 * Xc) * sel, CH4: Xc * (16 + 10 * Xc), H2: 1.3 * Xc, C4: Xc * 4, pyg: Xc * 6 * Xc, fo: 0.8 * Xc, rec: 100 * (1 - Xc) };
    else y = { C2H4: (34 * Xc - 4 * Xc * Xc) * sel, C3H6: (30 * Xc - 17 * Xc * Xc) * sel, CH4: 4 + 12 * Xc * Xc, H2: 0.4 + 0.7 * Xc, C4: 12 - 5 * Xc, fo: 1.5 + 4 * Xc * Xc, rec: 0 };
    const sum = Object.values(y).reduce((a, b) => a + b, 0); if (o.feed === "nap") y.pyg = Math.max(0, 100 - sum); else { const k = 100 / sum; for (const q in y) y[q] *= k; }
    const tmt0 = o.cot + 120, rate = 1.6 * Math.exp((o.cot - 840) / 25) * Math.pow(Math.max(pHC, 0.1) / 0.8, 0.7) * f[3], run = Math.max(1, (TMTMAX - tmt0) / rate), av = run / (run + 2);
    const val = Object.entries(y).reduce((a, [q, v]) => a + v / 100 * (q === "rec" ? f[4] : PR[q] || 0), 0) - f[4] - 25 * o.s, yr = val * 40 * 8760 * av;
    return { X: Xc, y, pe: y.C3H6 / Math.max(y.C2H4, 1e-6), pHC, tmt0, rate, run, av, val, yr };
  }
  function pe(o) {
    const Tk = o.T + 273.15, Ar = (E) => Math.exp(-E / RG * (1 / Tk - 1 / 358.15)), kp = 2.2 * Ar(42000) * (1 - 0.3 * o.h2) * (1 + 0.4 * o.c4), kd = 0.25 * Ar(80000);
    const Y = kp * o.pc2 * (1 - Math.exp(-kd * o.tau)) / kd, Mn = 1 / (1 / 400 + 0.125 * Math.exp(0.02 * (o.T - 85)) * Math.sqrt(o.h2) + 0.02 * o.c4), w = [0.3, 0.4, 0.3], fs = [0.45, 1.5, 4.5];
    const Mw = w.reduce((a, wi, i) => a + wi * 2 * fs[i] * Mn, 0), mfi = Math.pow(Mw / 115, -3.4), scb = 55 * o.c4 * Math.exp(-0.01 * (o.T - 85)), rho = 0.966 - 0.0047 * Math.pow(scb, 0.8), tst = 128 - 900 * (0.962 - rho);
    const mwd = []; for (let lg = 3; lg <= 7.01; lg += 0.05) { const M2 = Math.pow(10, lg) / 1000; mwd.push([lg, w.reduce((a, wi, i) => { const m = M2 / (fs[i] * Mn); return a + wi * Math.LN10 * m * m * Math.exp(-m); }, 0)]); }
    return { Y, Mn, Mw, pdi: Mw / Mn, mfi, scb, rho, tst, mwd, ti: 20 / Math.max(Y, 0.1), rate: 60 / o.tau };
  }
  const po = () => ({ feed: P.feed, cot: +P.cot, tau: +P.tau, s: +P.s, cop: +P.cop }), eo = () => ({ T: +P.T, h2: +P.h2, c4: +P.c4, pc2: +P.pc2, tau: +P.rt });

  /* ---- 3D ---- */
  slab(X, 15.8, 6.8); const heat = pal(X, ["#7f1d1d", "#dc2626", "#f97316", "#fde68a"]);
  const fz = new T.Group(); X.add(fz, -4.4, 0.05, -0.8);
  [[3.0, 4.4, 0.14, 0, -0.75], [0.14, 4.4, 1.5, -1.5, 0], [0.14, 4.4, 1.5, 1.5, 0]].forEach(([w, h, d, x, z]) => { const b = X.box(w, h, d, "#78350f", { r: 0.9 }); b.position.set(x, 0, z); fz.add(b); });
  const cv = X.box(2.0, 1.2, 1.3, "#57534e"); cv.position.y = 4.4; fz.add(cv); const sk = X.cyl(0.25, 0.3, 2.4, "#6b7280", { m: 0.4 }); sk.position.y = 5.6; fz.add(sk);
  const coilM = own(X, "#7f1d1d", { e: "#ff4d1a", ei: 0.8, m: 0.4 });
  const coilPath = []; for (let k = 0; k < 6; k++) { const x = -1.1 + k * 0.44; if (k % 2 === 0) coilPath.push([x, 0.5, -0.2], [x, 4.0, -0.2]); else coilPath.push([x, 4.0, -0.2], [x, 0.5, -0.2]); }
  const coil = pipeRun(X, coilPath, 0.07, coilM, fz); X.tag(coil, "Радиац хэсгийн ороомог (25Cr-35Ni): TMT ≤ 1100 °C");
  const fls = [-0.9, -0.3, 0.3, 0.9].map((x) => { const f = flame(X, 0.14, 1.2, fz); f.g.position.set(x, 0.1, 0.35); return f; });
  const tle = X.cyl(0.25, 0.25, 1.6, "#cbd5e1", { m: 0.4 }); X.add(tle, -2.5, 3.6, -1.2); X.tag(tle, "Дамжуулах шугамын солилцуур (TLE): 0.02–0.05 с-д хөргөж нэмэлт урвалыг зогсооно");
  pipeRun(X, [[-3.3, 4.0, -1.0], [-2.5, 4.4, -1.2], [-2.5, 5.2, -1.2]], 0.08, "#94a3b8");
  // хийн фазын PE реактор
  const RX = 3.0, rxM = own(X, "#cbd5e1", { op: 0.3, side: true, m: 0.3, r: 0.2 }), rxs = new T.Mesh(new T.LatheGeometry([[0.001, 0], [0.75, 0.02], [0.75, 3.8], [1.25, 4.8], [1.25, 5.5], [0.6, 5.9], [0.001, 5.95]].map(([a, b]) => new T.Vector2(a, b)), 32), rxM);
  rxs.position.set(RX, 0.05, -0.4); rxs.renderOrder = 2; X.g.add(rxs); X.tag(rxs, "Псевдо-буцалгах үет хийн фазын реактор (Циглер–Натта), 20–25 бар, 80–110 °C");
  const NB = isLow() ? 500 : 1100, bg = new T.BufferGeometry(), bp = new Float32Array(NB * 3), seedP = rng(77), ph = new Float32Array(NB); for (let i = 0; i < NB; i++) { const a = seedP() * TAU, r0 = Math.sqrt(seedP()) * 0.68; bp[i * 3] = RX + Math.cos(a) * r0; bp[i * 3 + 1] = 0.2 + seedP() * 3.2; bp[i * 3 + 2] = -0.4 + Math.sin(a) * r0; ph[i] = seedP() * 10; }
  bg.setAttribute("position", new T.BufferAttribute(bp, 3)); const bM = new T.PointsMaterial({ color: X.col("#f8fafc"), size: 0.07, transparent: true, opacity: 0.95, depthWrite: false }), bed = new T.Points(bg, bM); bed.frustumCulled = false; X.g.add(bed);
  const cool = hdrum(X, 0.35, 1.4, "#e2e8f0"); X.add(cool.g, 5.4, 0.05, 1.2); const comp = X.rbox(0.9, 0.7, 0.7, 0.06, "#2563eb"); X.add(comp, 4.2, 0.05, 1.5); X.tag(comp, "Эргэлтийн хийн компрессор ба хөргөгч (урвалын дулаан ≈ 3.6 ГЖ/т)");
  pipeRun(X, [[RX, 5.95, -0.4], [RX, 6.3, -0.4], [5.9, 6.3, -0.4], [5.9, 0.4, 1.2]], 0.1, "#94a3b8"); pipeRun(X, [[4.6, 0.4, 1.5], [RX, 0.3, 0.9], [RX, 0.3, -0.4]], 0.1, "#94a3b8");
  const silo = tower(X, [[0, 0.8], [0.6, 0.82], [0.6, 3.6], [0.001, 3.9]], "#e5e7eb"); X.add(silo.g, 6.6, 0.05, -1.4); X.tag(silo.shell, "Ялгаруулах сав → гранулын силос");
  const mon = hmi(X, 3.4, 2.1, { y0: 0.5 }); X.add(mon.g, -0.6, 0.05, 2.5, 0.15);

  /* ---- төлөв ---- */
  let seed = 1, Py = null, Pe = null, sweep = null, dirty = true, scrT = 0, run = null;
  function calc() { Py = pyro(po()); Pe = pe(eo()); dirty = true; scene(); }
  function scene() {
    coilM.color.copy(heat(clamp((Py.tmt0 - 900) / 220, 0, 1))); coilM.emissiveIntensity = clamp((+P.cot - 760) / 120, 0.2, 1.3); fls.forEach((f) => f.set(0.6 + (+P.cot - 780) / 200));
    bM.color.copy(X.col(Pe.tst - 3 < +P.T ? "#fca5a5" : "#f8fafc"));
  }
  function setChart() {
    if (P.sec === "pe") { X.chartCfg({ x: "log M (г/моль)", y: "w(log M)", type: "line", logy: false, series: [{ n: `MWD (загвар), Mw ${nf(Pe.Mw, 0)} кг/моль, PDI ${nf(Pe.pdi, 1)}`, c: "#7c3aed" }], lines: [] }); X.plotSet(0, Pe.mwd); return; }
    X.chartCfg({ x: "COT, °C", y: "Гарц, масс % / хоног ×0.5", type: "both", logy: false, series: [{ n: "Этилен", c: "#2563eb" }, { n: "Пропилен", c: "#16a34a" }, { n: "Метан", c: "#64748b" }, { n: "Ажлын хугацаа ×0.5, хоног", c: "#e11d48" }], lines: [{ x: +P.cot, n: "COT", c: "#f59e0b" }] });
    if (sweep) { X.plotSet(0, sweep.map((q) => [q.cot, q.y.C2H4])); X.plotSet(1, sweep.map((q) => [q.cot, q.y.C3H6])); X.plotSet(2, sweep.map((q) => [q.cot, q.y.CH4])); X.plotSet(3, sweep.map((q) => [q.cot, Math.min(q.run, 200) * 0.5])); }
  }
  function rowPy(tag) { const p = Py; X.row(["Пиролиз", `${FD[P.feed][5]}, COT ${+P.cot}, τ ${+P.tau} с, уур ${+P.s}`, `C₂H₄ ${nf(p.y.C2H4, 1)} %`, `C₃H₆ ${nf(p.y.C3H6, 1)} %, P/E ${nf(p.pe, 2)}`, `хувирал ${nf(p.X * 100, 1)} %`, `${nf(p.run, 0)} хоног`, tag || `${nf(p.yr / 1e6, 1)} сая $/жил`]); }
  function doPyro() {
    calc(); rowPy(); X.step(0); if (+P.s >= 0.5 || +P.cop <= 1.8) X.step(1);
    X.result(`<b>Пиролизийн ороомог:</b> 1-р эрэмбийн кинетик k = A·exp(−E/RT), T(x) = 680 + (COT − 680)·x<sup>0.4</sup> → хувирал ${nf(Py.X * 100, 1)} %. Этилен ${nf(Py.y.C2H4, 1)} %, пропилен ${nf(Py.y.C3H6, 1)} % (P/E = ${nf(Py.pe, 2)} — хатуулгийн үзүүлэлт), метан ${nf(Py.y.CH4, 1)} %. НС-ийн хэсэгчилсэн даралт ${nf(Py.pHC, 2)} бар (уур/НС ${+P.s}). Цэвэр ороомгийн TMT ${nf(Py.tmt0, 0)} °C, кокс ${nf(Py.rate, 1)} K/хоног → <b>${nf(Py.run, 0)} хоногийн</b> дараа 1100 °C хүрч кокс шатаах; бэлэн байдал ${nf(Py.av * 100, 1)} %. Ахиу ${nf(Py.val, 0)} $/т тэжээл ≈ ${nf(Py.yr / 1e6, 1)} сая $/жил (40 т/ц).`);
  }
  function doSweep() {
    sweep = []; for (let c = 790; c <= 880; c += 5) sweep.push({ cot: c, ...pyro({ ...po(), cot: c }) }); const best = sweep.reduce((a, b) => (b.yr > a.yr ? b : a));
    X.setParam("sec", "pyro"); setChart(); X.step(2); rowPy(`шүүрдэлт: оновчтой COT ${best.cot} °C`);
    X.result(`<b>COT-ийн шүүрдэлт (${FD[P.feed][5]}):</b> COT өсөхөд хувирал ба этилен өсөж P/E буурна, харин кокс экспоненциалаар хурдасч ажлын хугацаа богиносно. Жилийн ахиу (бэлэн байдлыг тооцсон) хамгийн их нь COT ≈ <b>${best.cot} °C</b> (${nf(best.yr / 1e6, 1)} сая $/жил, ${nf(best.run, 0)} хоног). Пропиленийн эрэлт өндөр бол бага хатуулаг (P/E ↑) сонгоно.`);
  }
  function doPE() {
    calc(); const g = GR[P.grade], okM = Math.abs(Pe.mfi - g.mfi[0]) <= g.mfi[1], okR = Math.abs(Pe.rho - g.rho[0]) <= g.rho[1], stick = +P.T > Pe.tst - 3;
    X.row(["Полиэтилен", `H₂/C₂ ${+P.h2}, C₄/C₂ ${+P.c4}, ${+P.T} °C`, `MFI ${nf(Pe.mfi, 2)} г/10 мин`, `ρ ${nf(Pe.rho, 4)} г/см³`, `Mw ${nf(Pe.Mw, 0)} кг/моль, PDI ${nf(Pe.pdi, 1)}`, `${nf(Pe.Y, 1)} кг/г кат`, stick ? "наалдах эрсдэл ✘" : okM && okR ? `${g.n} ✔` : `${g.n}-д хүрээгүй ✘`]);
    X.step(3); if (okM && okR && !stick) X.step(4);
    X.result(`<b>Хийн фазын Циглер–Натта:</b> Майогийн тэгшитгэл 1/M<sub>n</sub> = 1/M<sub>n0</sub> + C<sub>H</sub>·√([H₂]/[C₂]) + C<sub>M</sub>·[C₄]/[C₂] → M<sub>n</sub> = ${nf(Pe.Mn, 1)}, M<sub>w</sub> = ${nf(Pe.Mw, 0)} кг/моль (3 төрлийн идэвхтэй төв — PDI ${nf(Pe.pdi, 1)}); MFI (190 °C/2.16 кг, ASTM D1238) ∝ M<sub>w</sub><sup>−3.4</sup> = ${nf(Pe.mfi, 2)}. Комономер ${nf(Pe.scb, 1)} SCB/1000 C → ρ = ${nf(Pe.rho, 4)} г/см³ (D1505). Бүтээмж ${nf(Pe.Y, 1)} кг PE/г кат (Ti ${nf(Pe.ti, 2)} ppm). ${stick ? `<b>T = ${+P.T} °C нь наалдах T ≈ ${nf(Pe.tst, 0)} °C-д ойр</b> — ширхэг хайлж агломерац, хананд ялтас үүснэ.` : ""} Зорилт: ${g.n} — MFI ${g.mfi[0]} ± ${g.mfi[1]}, ρ ${g.rho[0]} ± ${g.rho[1]}: ${okM && okR ? "<b>хүрсэн</b>" : "хүрээгүй — H₂/C₂ (MFI), C₄/C₂ (ρ)-г тохируул"}.`);
  }
  function drawScr() {
    mon.draw((c, Wd, H) => {
      const pyS = P.sec !== "pe"; panelBg(c, Wd, H, pyS ? `Пиролизийн зуух — ${FD[P.feed][5]}` : "PE реактор — зэрэг", pyS ? `COT ${+P.cot} °C` : GR[P.grade].n);
      const L = pyS ? [["Хувирал", `${nf(Py.X * 100, 1)} %`], ["Этилен / пропилен", `${nf(Py.y.C2H4, 1)} / ${nf(Py.y.C3H6, 1)} %`], ["P/E", nf(Py.pe, 2)], ["НС-ийн даралт", `${nf(Py.pHC, 2)} бар`], ["TMT (цэвэр)", `${nf(Py.tmt0, 0)} °C`], ["Ажлын хугацаа", `${nf(Py.run, 0)} хоног`]]
        : [["MFI", `${nf(Pe.mfi, 2)} г/10 мин`], ["Нягт", `${nf(Pe.rho, 4)} г/см³`], ["Mw / PDI", `${nf(Pe.Mw, 0)} кг/моль / ${nf(Pe.pdi, 1)}`], ["Бүтээмж", `${nf(Pe.Y, 1)} кг/г`], ["Үйлдвэрлэл", `${nf(Pe.rate, 0)} т/ц`], ["Наалдах T", `${nf(Pe.tst, 0)} °C`]];
      L.forEach(([a, b], i) => { const y = 84 + i * (H - 110) / L.length; txt(c, a, 24, y, { px: 22, c: "#93c5fd", max: 330 }); txt(c, b, 370, y, { px: 24, c: "#f8fafc", max: Wd - 390 }); });
    });
  }

  const I = {
    title: "Нефть-химийн бүтээгдэхүүн: уурын пиролизийн зуух (COT, хатуулаг, кокс) ба хийн фазын полиэтилен (MFI, нягт, MWD)",
    goal: "Этан, пропан, нафтагийн <b>уурын пиролиз</b>ийн ороомогт ороомгийн гаралтын T (COT), байх хугацаа, уур/НС, даралтын нөлөөгөөр хувирал, <b>этилен/пропилен</b>ийн гарц, хатуулаг (P/E)-ийг тооцож, коксжилтоор TMT-ийн өсөлт ба <b>ажлын хугацаа</b>г харгалзан жилийн ахиугаар COT-ийг оновчлох; <b>хийн фазын Циглер–Натта</b> реакторт H₂/C₂ ба комономерын харьцаагаар <b>MFI, нягт</b>ыг зорилтот зэрэгт хүргэх, бүтээмж, наалдах температурын хязгаарыг сахих.",
    kit: ["Уурын пиролизийн зуух: радиац ороомог (25Cr-35Ni), конвекц хэсэг, TLE, кокс шатаах систем", "Ороомгийн гаралтын хийн шинжилгээ (GC), TMT-ийн пирометр", "Псевдо-буцалгах үет PE реактор, эргэлтийн хийн компрессор/хөргөгч, катализатор шүршигч, гранулын силос", "MFI (ASTM D1238), нягт (D1505 градиент багана)"],
    theory: "<p><b>Пиролиз:</b> dX/dt = k(T)·(1 − X), k = A·exp(−E/RT) (этан A = 4.65·10¹³ с⁻¹, E = 273 кДж/моль; пропан, нафта — сургалтын тохируулга), ороомгийн T(x) профайл. Сонгомол чанар нь НС-ийн хэсэгчилсэн даралтаас хамаарна (2-р эрэмбийн хоёрдогч урвал) — уураар шингэлнэ. Хатуулгийн индекс P/E = C₃H₆/C₂H₄. Кокс: dTMT/dt ∝ exp((COT − 840)/25)·p<sub>НС</sub><sup>0.7</sup>; ажлын хугацаа = (1100 − TMT₀)/хурд, кокс шатаах 2 хоног.</p>" +
      "<p><b>Полиэтилен (Майо):</b> 1/M<sub>n</sub> = 1/M<sub>n0</sub> + C<sub>H</sub>√([H₂]/[C₂]) + C<sub>M</sub>[C₄]/[C₂]; Z–N катализатор нь хэд хэдэн идэвхтэй төвтэй тул MWD = Σ w<sub>i</sub>·Флорийн тархалт, PDI ≈ 4. MFI ∝ M<sub>w</sub><sup>−3.4</sup>; нягт ρ = 0.966 − 0.0047·SCB<sup>0.8</sup>; бүтээмж Y = k<sub>p</sub>·p<sub>C₂</sub>·(1 − e<sup>−k<sub>d</sub>τ</sup>)/k<sub>d</sub>. Наалдах T ≈ 128 − 900·(0.962 − ρ) °C (сургалтын).</p>",
    safety: "Пиролизийн зуух 1100 °C TMT: ороомгийн карбюризаци ба цуурал — пирометрээр өдөр бүр хянана. Этилен, устөрөгч — маш шатамхай, өндөр даралт: хийн илрүүлэгч, ATEX. Кокс шатаахад уур-агаарын харьцаагаар T-г хязгаарла. PE реакторт статик цахилгаан ба ялтас (sheeting) — антистатик нэмэлт, ханын T-ийн хяналт.",
    steps: ["Сонгосон тэжээлд COT, τ, уураар хувирал ба гарцыг тооцно", "Уур/НС ба даралтаар этиленийн сонгомол чанар, коксыг харьцуулна", "COT-ийг шүүрдэж ажлын хугацаатай нь жилийн ахиугаар оновчилно", "PE: H₂/C₂, C₄/C₂, T-ээр MFI ба нягтыг тооцож MWD-г харна", "Зорилтот зэрэгт (MFI, ρ) наалдах хязгаарыг зөрчилгүй хүрнэ"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["pyro", "Уурын пиролиз"], ["pe", "Полиэтилен"]], v: "pyro" },
      { k: "feed", n: "Пиролиз: тэжээл", opts: Object.keys(FD).map((k) => [k, FD[k][5]]), v: "nap" },
      { k: "cot", n: "Пиролиз: COT", u: "°C", min: 780, max: 880, step: 1, v: 840 },
      { k: "tau", n: "Пиролиз: байх хугацаа", u: "с", min: 0.1, max: 0.5, step: 0.01, v: 0.3 },
      { k: "s", n: "Пиролиз: уур / НС", u: "кг/кг", min: 0.25, max: 0.8, step: 0.05, v: 0.5 },
      { k: "cop", n: "Пиролиз: ороомгийн гаралтын даралт", u: "бар(а)", min: 1.6, max: 2.4, step: 0.05, v: 2.0 },
      { k: "grade", n: "PE: зорилтот зэрэг", opts: Object.keys(GR).map((k) => [k, GR[k].n]), v: "lldpe" },
      { k: "T", n: "PE: реакторын T", u: "°C", min: 75, max: 110, step: 0.5, v: 86 },
      { k: "h2", n: "PE: H₂/C₂ (моль)", min: 0.01, max: 0.6, step: 0.005, v: 0.12 },
      { k: "c4", n: "PE: C₄/C₂ (моль)", min: 0, max: 0.5, step: 0.005, v: 0.3 },
      { k: "pc2", n: "PE: этиленийн хэсэгчилсэн даралт", u: "бар", min: 6, max: 16, step: 0.5, v: 10 },
      { k: "rt", n: "PE: байх хугацаа", u: "ц", min: 1, max: 4, step: 0.1, v: 2 },
    ],
    actions: [{ k: "py", n: "Пиролиз: ороомгийг тооцох", pri: true, icon: "fire" }, { k: "sw", n: "COT шүүрдэх", icon: "search" }, { k: "pe", n: "PE: зэргийг шалгах", icon: "flask" }, { k: "run", n: "Кокс: ажлын мөчлөг", icon: "play" }],
    chart: { x: "COT, °C", y: "Гарц, масс %", type: "both", series: [{ n: "Этилен" }, { n: "Пропилен" }, { n: "Метан" }, { n: "Ажлын хугацаа" }] },
    cols: ["Хэсэг", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Үр дүн 3", "Үр дүн 4", "Дүгнэлт"],
    view: { pos: [-0.4, 8.0, 13.6], target: [-0.6, 2.6, 0] },
    reset() { seed = newSeed(); sweep = null; run = null; calc(); setChart(); X.result(null); },
    onParam(k) { if (k === "sec") X.look(P.sec === "pe" ? [3.6, 2.6, 0] : [-3.6, 2.6, 0]); if (["feed", "tau", "s", "cop"].includes(k)) sweep = null; calc(); setChart(); },
    onAction(k) {
      const go = (s) => { if (P.sec !== s) { X.setParam("sec", s); I.onParam("sec"); } };
      if (k === "py") { go("pyro"); doPyro(); } else if (k === "sw") { go("pyro"); doSweep(); } else if (k === "pe") { go("pe"); doPE(); setChart(); }
      else if (k === "run") { go("pyro"); run = { d: 0, tmt: Py.tmt0 }; X.act("run", { n: "Коксжиж байна…", on: true }); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); fls.forEach((f) => f.update(t));
      const amp = 0.04 + 0.02 * (+P.rt < 2 ? 1 : 0); for (let i = 0; i < NB; i++) { ph[i] += dt * (2 + (i % 7)); bp[i * 3 + 1] += Math.sin(ph[i]) * amp * dt * 8; if (bp[i * 3 + 1] > 3.5) bp[i * 3 + 1] = 0.25; if (bp[i * 3 + 1] < 0.15) bp[i * 3 + 1] = 3.3; } bg.attributes.position.needsUpdate = true;
      if (run && Py) { run.d += dt * 25; run.tmt = Py.tmt0 + Py.rate * run.d; coilM.color.copy(heat(clamp((run.tmt - 900) / 220, 0, 1))); dirty = true;
        if (run.tmt >= TMTMAX) { const d = run.d; run = null; X.act("run", { n: "Кокс: ажлын мөчлөг", on: false }); rowPy(`TMT 1100 °C хүрэв: ${nf(d, 0)} хоног → кокс шатаах`); X.note(`${nf(d, 0)} хоногийн дараа TMT = 1100 °C — кокс шатаах (уур + агаар), 2 хоног`); scene(); } }
      scrT += dt; if (dirty && scrT > 0.2) { scrT = 0; dirty = false; drawScr(); }
    },
    read() { return [["Хувирал", nf(Py.X * 100, 1), "%"], ["Этилен", nf(Py.y.C2H4, 1), "%"], ["P/E", nf(Py.pe, 2)], ["TMT", nf(run ? run.tmt : Py.tmt0, 0), "°C"], ["MFI", nf(Pe.mfi, 2), "г/10 мин"], ["ρ PE", nf(Pe.rho, 4), "г/см³"]]; },
    busy: () => !!run,
    snap: () => ({ seed, run: run ? +run.d.toFixed(2) : -1 }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = (+s.seed >>> 0) || seed; calc();
      const d = num(s.run, -1, 400, -1); if (d >= 0) { if (!run) X.act("run", { n: "Коксжиж байна…", on: true }); run = { d, tmt: Py.tmt0 + Py.rate * d }; } else if (run) { run = null; X.act("run", { n: "Кокс: ажлын мөчлөг", on: false }); }
      setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= env — API тос ялгагч, утааны SO₂/NOx, бамбарын цацраг (API 521), EII ======================= */
M.env = (X) => {
  const P = X.p;
  const FT = [[3, 1.07], [6, 1.14], [10, 1.27], [15, 1.37], [20, 1.45]], KLIM = [[1.58, "1.58 — тасралтгүй (хамгаалалтгүй)"], [4.73, "4.73 — хэдэн минут (хамгаалалттай)"], [6.31, "6.31 — 30 с хүртэл (зугтах)"], [9.46, "9.46 — хэдхэн секунд"]];
  const SC = 25, CIN = 1000, CEM = 30, DAF = 150, SO2L = 400, NOXL = 200;
  const muW = (t) => 2.414e-5 * Math.pow(10, 247.8 / (t + 133.15)), rhoW = (t) => 1000 - 0.0178 * Math.pow(Math.abs(t - 4), 1.7);
  const ftOf = (r) => { if (r <= FT[0][0]) return FT[0][1]; for (let i = 1; i < FT.length; i++) if (r <= FT[i][0]) return lerp(FT[i - 1][1], FT[i][1], (r - FT[i - 1][0]) / (FT[i][0] - FT[i - 1][0])); return FT[FT.length - 1][1]; };
  function api() {
    const t = +P.wt, mu = muW(t), dr = rhoW(t) - +P.ro, vt = (d) => 9.81 * dr * Math.pow(d * 1e-6, 2) / (18 * mu), Vt = vt(+P.dd), n = +P.nch, q = +P.Q / 3600 / n, B = +P.B, D = +P.D, La = +P.L;
    const VH = q / (B * D), r = VH / Math.max(Vt, 1e-9), F = 1.2 * ftOf(r), Lreq = F * r * D, Vo = q / (B * La), okV = VH <= Math.min(15 * Vt, 0.015), okDW = D / B >= 0.3 && D / B <= 0.5;
    let rem = 0, tot = 0; const eff = []; for (let lg = Math.log(10); lg <= Math.log(1000); lg += 0.05) { const d = Math.exp(lg), z = (lg - Math.log(250)) / Math.log(2), w = Math.exp(-z * z / 2), e = Math.min(1, vt(d) / (Vo * F)); rem += w * e; tot += w; eff.push([d, e * 100, w]); }
    const R = rem / tot, cout = CIN * (1 - R) + CEM; return { mu, Vt, VH, r, F, Lreq, La, okV, okDW, R, cout, eff, okL: La >= Lreq, Ah: F * q / Math.max(Vt, 1e-9) };
  }
  function flue() {
    const Q = +P.mw, fuel = P.fuel, og = fuel === "gas" ? 1 : fuel === "mix" ? 0.5 : 0, O2 = +P.o2, lam = 21 / (21 - O2), aph = !!P.aph, Tst = aph ? 170 : 330, loss = (Tst - 20) * 0.000403 * lam + 0.015, eta = 1 - loss;
    const Qf = Q / eta, mg = Qf * og * 3600 / 46, mo = Qf * (1 - og) * 3600 / 40.5, so2 = (mg * (+P.h2s * 34 / 20 * 1e-6) * 64 / 34 + mo * 0.015 * 2) ; // кг/ц
    const Vd = (Qf * og * 0.2435 + Qf * (1 - og) * 0.257) * 3600 * 20.9 / (20.9 - O2), Vref = Vd * (20.9 - O2) / (20.9 - 3);
    const so2c = so2 * 1e6 / Vref, nb = { conv: [250, 400], low: [120, 250], ulnb: [50, 150] }[P.brn] || [250, 400], nox = (nb[0] * og + (nb[1] + 80) * (1 - og)) * Math.sqrt(Math.max(O2, 0.5) / 3) * (aph ? 1.4 : 1), co2 = (mg * 2.75 + mo * 3.15) / 1000;
    return { eta, Qf, mg, mo, so2, so2c, nox, noxkg: nox * Vref / 1e6, co2, Vref, Tst, lam, ok: so2c <= SO2L && nox <= NOXL, co: O2 < 1.5 };
  }
  function flare(Hm) {
    const W = +P.W, M2 = +P.mwg, Fr = +P.fr, H = Hm ?? +P.H, U = +P.U, dt = +P.dtip, Q = W * 46e3, rho = 101325 * M2 / 1000 / (RG * 300), Uj = W / (rho * Math.PI * dt * dt / 4), c = Math.sqrt(1.2 * RG * 300 / (M2 / 1000));
    const Lf = 0.00326 * Math.pow(Q * 1000, 0.478), th = Math.min(80, Math.atan(8 * U / Math.max(Uj, 1)) * 180 / Math.PI) * Math.PI / 180, xc = Lf / 2 * Math.sin(th), yc = H + Lf / 2 * Math.cos(th);
    const K = (x, z = 0) => Fr * Q / (4 * Math.PI * ((x - xc) ** 2 + z * z + yc * yc));
    return { Q, Uj, mach: Uj / c, Lf, th, xc, yc, K, H };
  }
  function eii() {
    const f = flue(), absd = 5000, fired = absd / f.eta + 145 * +P.cit * 0.0864 / f.eta, steam = 1200 * (1 + +P.trap / 100), el = 8 * 86.4 * 2.4, AE = fired + steam + el, SE = 9000;
    return { fired, steam, el, AE, SE, eii: AE / SE * 100 };
  }

  /* ---- 3D ---- */
  slab(X, 15.8, 6.8);
  const AX = -4.2, bw = 1.4, bl = 4.2;
  [[bl + 0.2, 0.7, 0.1, 0, -bw / 2 - 0.05], [bl + 0.2, 0.7, 0.1, 0, bw / 2 + 0.05], [0.1, 0.7, bw, -bl / 2 - 0.05, 0], [0.1, 0.7, bw, bl / 2 + 0.05, 0]].forEach(([w, h, d, x, z]) => { const b = X.box(w, h, d, "#9ca3af", { r: 0.95 }); b.position.set(AX + x, 0.05, -1.4 + z); X.g.add(b); });
  const wM = own(X, "#2b6f8f", { op: 0.75, r: 0.15 }), wat = new T.Mesh(new T.PlaneGeometry(bl, bw), wM); wat.rotation.x = -Math.PI / 2; wat.position.set(AX, 0.6, -1.4); X.g.add(wat); X.tag(wat, "API тос ялгагч (API 421): тосны дусал Стоксын хурдаар хөвнө");
  const oM = own(X, "#1c1917", { op: 0.9, r: 0.2 }), oil = new T.Mesh(new T.PlaneGeometry(1, bw * 0.98), oM); oil.rotation.x = -Math.PI / 2; oil.position.set(AX + bl / 2 - 0.5, 0.61, -1.4); X.g.add(oil);
  const skim = X.cyl(0.07, 0.07, bw, "#f59e0b"); skim.rotation.x = Math.PI / 2; X.add(skim, AX + bl / 2 - 0.25, 0.62, -1.4); X.tag(skim, "Тос хусагч (slotted skimmer pipe)");
  const fl1 = X.box(0.06, 0.06, bw * 0.95, "#334155"); X.add(fl1, AX, 0.58, -1.4);
  const ND = isLow() ? 120 : 260, dg = new T.BufferGeometry(), dpz = new Float32Array(ND * 3), dsz = new Float32Array(ND), r0 = rng(5); for (let i = 0; i < ND; i++) { dpz[i * 3] = AX - bl / 2 + r0() * bl; dpz[i * 3 + 1] = 0.1 + r0() * 0.45; dpz[i * 3 + 2] = -1.4 + (r0() - 0.5) * bw * 0.9; dsz[i] = Math.exp(Math.log(100) + Math.log(2.2) * r0.g()); }
  dg.setAttribute("position", new T.BufferAttribute(dpz, 3)); const drp = new T.Points(dg, new T.PointsMaterial({ color: X.col("#facc15"), size: 0.06, transparent: true, depthWrite: false })); drp.frustumCulled = false; X.g.add(drp);
  // халаах зуух, яндан
  const hz = X.box(1.6, 2.2, 1.2, "#7c2d12", { r: 0.9 }); X.add(hz, -0.6, 0.05, -1.6); const st = X.cyl(0.22, 0.28, 5.2, "#6b7280", { m: 0.4 }); X.add(st, -0.6, 2.25, -1.6); X.tag(st, "Халаах зуухны яндан + CEMS (SO₂, NOx, O₂, CO)");
  const cems = X.rbox(0.35, 0.3, 0.3, 0.04, "#0ea5e9"); X.add(cems, -0.35, 5.0, -1.6); const plume = puffs(X, -0.6, 7.5, -1.6, isLow() ? 50 : 110, "#a8a29e", 0.7);
  // бамбар
  const FX = 4.2, FZ = 0.6, fst = X.cyl(0.12, 0.16, 1, "#9ca3af", { m: 0.5 }); X.add(fst, FX, 0.05, FZ); X.tag(fst, "Бамбарын яндан (API 521 / API 537), молекулын битүүмж, пилот");
  const fpar = new T.Group(); X.g.add(fpar); const ffl = flame(X, 0.35, 1, fpar); const kp = new T.Mesh(new T.PlaneGeometry(5, 5, 40, 40), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
  kp.rotation.x = -Math.PI / 2; kp.position.set(FX + 1.0, 0.07, FZ); kp.geometry.setAttribute("color", new T.BufferAttribute(new Float32Array(kp.geometry.attributes.position.count * 3), 3)); X.g.add(kp); X.tag(kp, "Газрын түвшний дулааны цацраг (кВт/м²)");
  const man = new T.Group(); man.add(X.cyl(0.08, 0.08, 0.32, "#1d4ed8")); const hd = X.sphere(0.08, "#fcd34d"); hd.position.y = 0.42; man.add(hd); X.add(man, FX + 2, 0.05, FZ); X.tag(man, "Ажилтны байрлал");
  const mon = hmi(X, 3.4, 2.1, { y0: 0.5 }); X.add(mon.g, 1.9, 0.05, -2.9);
  const cK = [X.col("#16a34a"), X.col("#facc15"), X.col("#f97316"), X.col("#dc2626"), X.col("#7f1d1d")];

  /* ---- төлөв ---- */
  let seed = 1, A = null, Fl = null, Fr = null, E = null, dirty = true, scrT = 0;
  function calc() { A = api(); Fl = flue(); Fr = flare(); E = eii(); scene(); dirty = true; }
  function scene() {
    oil.scale.x = clamp(0.4 + A.R * 0.8, 0.2, 1.4); wM.color.setRGB(0.17, lerp(0.44, 0.3, clamp(A.cout / 300, 0, 1)), lerp(0.56, 0.35, clamp(A.cout / 300, 0, 1)));
    const h = Fr.H / SC, L = Fr.Lf / SC; fst.scale.y = h; fpar.position.set(FX, 0.05 + h, FZ); fpar.rotation.z = -Fr.th; ffl.set(1); fpar.scale.set(Math.max(0.4, L * 0.3), L, Math.max(0.4, L * 0.3)); A.kv = 9.81 * (rhoW(+P.wt) - +P.ro) / (18 * A.mu) * 1e-12 * A.La / Math.max(A.VH * +P.D, 1e-9) * 0.48 / 12;
    const pa = kp.geometry.attributes.position, ca = kp.geometry.attributes.color, lim = [1.58, 4.73, 6.31, 9.46];
    for (let i = 0; i < pa.count; i++) { const x = (pa.getX(i) + 1.0) * SC, z = -pa.getY(i) * SC, k = Fr.K(x, z) + 0.8, b = k < lim[0] ? 0 : k < lim[1] ? 1 : k < lim[2] ? 2 : k < lim[3] ? 3 : 4; ca.setXYZ(i, cK[b].r, cK[b].g, cK[b].b); } ca.needsUpdate = true;
    man.position.x = FX + Math.min(+P.xd / SC, 3.4); const km = Fr.K(+P.xd) + 0.8; hd.material = X.mat(km > +P.kl ? "#dc2626" : "#fcd34d");
  }
  function setChart() {
    const s = P.sec;
    if (s === "flue") { X.chartCfg({ x: "Бохирдуулагч", y: "мг/Нм³ (3 % O₂)", type: "line", series: [{ n: "" }], lines: [] }); X.bars([["SO₂", Fl.so2c, Fl.so2c > SO2L ? "#dc2626" : "#16a34a"], ["SO₂ хязгаар", SO2L, "#94a3b8"], ["NOx", Fl.nox, Fl.nox > NOXL ? "#dc2626" : "#2563eb"], ["NOx хязгаар", NOXL, "#94a3b8"]]); return; }
    if (s === "flare") { X.chartCfg({ x: "Яндангаас салхины доод талын зай, м", y: "K, кВт/м² (нар 0.8 оруулсан)", type: "line", series: [{ n: "Цацраг", c: "#dc2626" }], lines: KLIM.map(([v], i) => ({ y: v, n: `${v}`, c: ["#16a34a", "#f59e0b", "#f97316", "#7f1d1d"][i] })).concat([{ x: +P.xd, n: "ажилтан", c: "#2563eb" }]) });
      const pts = []; for (let x = 0; x <= 250; x += 5) pts.push([x, Fr.K(x) + 0.8]); X.bars(null); X.plotSet(0, pts); return; }
    if (s === "eii") { X.chartCfg({ x: "Эрчим хүч", y: "ГЖ/хоног", type: "line", series: [{ n: "" }], lines: [] }); X.bars([["Зуухны түлш", E.fired, "#f97316"], ["Уур", E.steam, "#64748b"], ["Цахилгаан (×2.4)", E.el, "#2563eb"], ["Нийт", E.AE, "#111827"], ["Стандарт", E.SE, "#16a34a"]]); return; }
    X.chartCfg({ x: "Дуслын диаметр, мкм", y: "%", type: "line", series: [{ n: "Ялгах үр ашиг η(d)", c: "#2563eb" }, { n: "Оролтын тархалт (харьц.)", c: "#f59e0b" }], lines: [{ x: +P.dd, n: "зураг төслийн d", c: "#e11d48" }] });
    X.bars(null); X.plotSet(0, A.eff.map((e) => [e[0], e[1]])); const mx = Math.max(...A.eff.map((e) => e[2])); X.plotSet(1, A.eff.map((e) => [e[0], e[2] / mx * 100]));
  }
  function record() {
    const s = P.sec;
    if (s === "api") { X.step(0); X.row(["API ялгагч", `Q ${+P.Q} м³/ц, ${+P.wt} °C, ${+P.nch}×${+P.B}×${+P.D} м`, `V_t ${nf(A.Vt * 1000, 2)} мм/с`, `V_H ${nf(A.VH * 1000, 1)} мм/с, F ${nf(A.F, 2)}`, `L_шаард ${nf(A.Lreq, 1)} м / ${A.La} м`, `${nf(A.cout, 0)} мг/л`, A.okL && A.okV && A.cout <= DAF ? "хангана ✔" : !A.okV ? "V_H хэт их ✘" : !A.okL ? "урт хүрэлцэхгүй ✘" : `> ${DAF} мг/л ✘`]);
      X.result(`<b>API 421:</b> μ(${+P.wt} °C) = ${nf(A.mu * 1000, 2)} мПа·с → Стоксын хурд V<sub>t</sub> = g·Δρ·d²/(18μ) = ${nf(A.Vt * 1000, 2)} мм/с (${+P.dd} мкм). Хэвтээ хурд V<sub>H</sub> = ${nf(A.VH * 1000, 1)} мм/с (≤ 15·V<sub>t</sub> ба ≤ 15 мм/с: ${okb(A.okV)}), V<sub>H</sub>/V<sub>t</sub> = ${nf(A.r, 1)} → F = 1.2·F<sub>t</sub> = ${nf(A.F, 2)}; шаардлагатай урт L = F·(V<sub>H</sub>/V<sub>t</sub>)·d = ${nf(A.Lreq, 1)} м (одоо ${A.La} м). D/B = ${nf(+P.D / +P.B, 2)} (0.3–0.5: ${okb(A.okDW)}). Дуслын тархалтаар нийт ялгалт ${nf(A.R * 100, 1)} % → гаралт ≈ ${nf(A.cout, 0)} мг/л (эмульс ${CEM} мг/л ялгарахгүй). ${+P.wt < 10 ? "Өвлийн хүйтэн усанд зуурамтгай өсөж V<sub>t</sub> буурдаг тул хэмжээг өвлийн T-ээр тооцно." : ""}`); }
    else if (s === "flue") { X.step(1); X.row(["Утааны хий", `${+P.mw} МВт, ${P.fuel}, O₂ ${+P.o2} %`, `SO₂ ${nf(Fl.so2c, 0)} мг/Нм³`, `NOx ${nf(Fl.nox, 0)} мг/Нм³`, `η ${nf(Fl.eta * 100, 1)} %`, `CO₂ ${nf(Fl.co2, 1)} т/ц`, Fl.ok ? (Fl.co ? "O₂ бага — CO эрсдэл" : "хязгаарт ✔") : "хязгаар хэтэрсэн ✘"]);
      X.result(`<b>Утааны хий (3 % O₂-д шилжүүлсэн):</b> C<sub>3%</sub> = C<sub>хэмж</sub>·(20.9 − 3)/(20.9 − O₂). SO₂ = ${nf(Fl.so2, 1)} кг/ц → ${nf(Fl.so2c, 0)} мг/Нм³ (хязгаар ${SO2L}); NOx ${nf(Fl.nox, 0)} мг/Нм³ (${NOXL}) — дулааны NOx нь O₂-ийн илүүдэл ба агаарын урьдчилсан халаалтаар өснө, бага NOx шатаагч шатлалтай шаталтаар бууруулна. Агаарын илүүдэл λ = ${nf(Fl.lam, 2)}, ашигт үйл ${nf(Fl.eta * 100, 1)} % (яндан ${Fl.Tst} °C). ${Fl.co ? "O₂ < 1.5 % — бүрэн бус шаталт, CO өснө." : ""}`); }
    else if (s === "flare") { X.step(2); const lim = +P.kl, fh = (h) => flare(h).K(+P.xd) + 0.8 - lim, Hreq = fh(15) <= 0 ? 15 : fh(400) > 0 ? Infinity : bisect(fh, 15, 400, 50), kx = Fr.K(+P.xd) + 0.8;
      X.row(["Бамбар", `${+P.W} кг/с, M ${+P.mwg}, U∞ ${+P.U} м/с`, `L_flame ${nf(Fr.Lf, 0)} м`, `θ ${nf(Fr.th * 180 / Math.PI, 0)}°, Ma ${nf(Fr.mach, 2)}`, `K(${+P.xd} м) ${nf(kx, 2)} кВт/м²`, Number.isFinite(Hreq) ? `H_min ${nf(Hreq, 0)} м` : "H > 400 м", kx <= lim ? "аюулгүй ✔" : "хэтэрсэн ✘"]);
      X.result(`<b>API 521 энгийн арга:</b> Q = ṁ·LHV = ${nf(Fr.Q / 1000, 0)} МВт, дөлийн урт L ≈ ${nf(Fr.Lf, 0)} м, хошууны хурд ${nf(Fr.Uj, 0)} м/с (Ma ${nf(Fr.mach, 2)}${Fr.mach > 0.5 ? " > 0.5 — дуу чимээ, хошуу томруул" : ""}), салхинд хазайлт ${nf(Fr.th * 180 / Math.PI, 0)}°. Цацраг K = τ·F·Q/(4πD²), D — дөлийн төвөөс зай; ${+P.xd} м-т ${nf(kx, 2)} кВт/м² (нарны 0.8 оруулсан). Сонгосон хязгаар ${lim} кВт/м²-д хүрэх яндангийн өндөр ≥ <b>${Number.isFinite(Hreq) ? nf(Hreq, 0) + " м" : "400 м-ээс их — зайг нэмэх эсвэл ачааллыг хуваах (шатлалт бамбар)"}</b>.`); }
    else { X.step(3); X.row(["EII", `CIT −${+P.cit} K, уурын алдагдал ${+P.trap} %, ${P.aph ? "APH" : "APH-гүй"}`, `бодит ${grp(E.AE)} ГЖ/хоног`, `стандарт ${grp(E.SE)}`, `EII ${nf(E.eii, 1)}`, `зуух η ${nf(Fl.eta * 100, 1)} %`, E.eii < 90 ? "сайн (сургалтын)" : E.eii < 105 ? "дундаж" : "муу"]);
      X.result(`<b>Эрчим хүчний эрчмийн индекс:</b> EII = 100·(бодит эрчим хүч)/(стандарт эрчим хүч) = ${nf(E.eii, 1)}; стандарт = Σ (хүчин чадал × нэгжийн стандарт коэффициент) — сургалтын утга. Бууруулах арга: агаар урьдчилан халаагч (зуухны яндан 330 → 170 °C), O₂-ийг 2–3 % хүртэл бууруулах, солилцуурыг цэвэрлэж CIT-ийг сэргээх (${+P.cit} K алдагдал ≈ ${nf(145 * +P.cit * 0.0864 / Fl.eta, 0)} ГЖ/хоног), уурын хавхыг засах.`); if (E.eii < 95) X.step(4); }
  }
  function drawScr() {
    mon.draw((c, Wd, H) => {
      const s = P.sec; panelBg(c, Wd, H, { api: "API тос ялгагч", flue: "CEMS — яндангийн хий", flare: "Бамбарын цацраг", eii: "Эрчим хүчний менежмент" }[s] || "", "");
      const L = s === "api" ? [["V_t / V_H", `${nf(A.Vt * 1000, 2)} / ${nf(A.VH * 1000, 1)} мм/с`], ["F", nf(A.F, 2)], ["L шаард / бодит", `${nf(A.Lreq, 1)} / ${A.La} м`], ["Ялгалт", `${nf(A.R * 100, 1)} %`], ["Гаралтын тос", `${nf(A.cout, 0)} мг/л`]]
        : s === "flue" ? [["SO₂ (3 % O₂)", `${nf(Fl.so2c, 0)} мг/Нм³`], ["NOx (3 % O₂)", `${nf(Fl.nox, 0)} мг/Нм³`], ["O₂ / λ", `${+P.o2} % / ${nf(Fl.lam, 2)}`], ["Ашигт үйл", `${nf(Fl.eta * 100, 1)} %`], ["CO₂", `${nf(Fl.co2, 1)} т/ц`]]
        : s === "flare" ? [["Дулаан Q", `${nf(Fr.Q / 1000, 0)} МВт`], ["Дөлийн урт", `${nf(Fr.Lf, 0)} м`], ["Хазайлт", `${nf(Fr.th * 180 / Math.PI, 0)}°`], [`K @ ${+P.xd} м`, `${nf(Fr.K(+P.xd) + 0.8, 2)} кВт/м²`], ["Хошууны Ma", nf(Fr.mach, 2)]]
        : [["Бодит", `${grp(E.AE)} ГЖ/хоног`], ["Стандарт", `${grp(E.SE)} ГЖ/хоног`], ["EII", nf(E.eii, 1)], ["Зуухны η", `${nf(Fl.eta * 100, 1)} %`]];
      L.forEach(([a, b], i) => { const y = 84 + i * (H - 110) / 5; txt(c, a, 24, y, { px: 22, c: "#93c5fd", max: 330 }); txt(c, b, 370, y, { px: 24, c: "#f8fafc", max: Wd - 390 }); });
    });
  }

  const I = {
    title: "НБҮ-ийн байгаль орчны хяналт: API тос ялгагч, утааны SO₂/NOx, бамбарын дулааны цацрагийн зай (API 521), эрчим хүчний эрчмийн индекс",
    goal: "Бохир усны <b>API тос ялгагч</b>ийг API 421-ээр хэмжээлэх (Стоксын хурд, V<sub>H</sub>, F хүчин зүйл, урт) ба өвлийн хүйтэн усны нөлөөг үнэлэх; халаах зуухны түлш, O₂, шатаагчаас <b>SO₂, NOx</b>-ийг 3 % O₂-д шилжүүлж хязгаартай харьцуулах; яаралтай хаялтын <b>бамбарын цацраг</b>ийг API 521-ийн энгийн аргаар тооцож ажилтны аюулгүй зай, яндангийн өндрийг сонгох; <b>EII</b>-ийг тооцож эрчим хүч хэмнэх арга хэмжээг эрэмбэлэх.",
    kit: ["API тос ялгагч (2 суваг, гинжит хусуур, тос хусах хоолой)", "CEMS: SO₂ (UV), NOx (хемилюминесценц), O₂ (цирконы), CO (NDIR)", "Бамбарын систем: хаялтын толгой шугам, тусгаарлагч сав, усан битүүмж, яндан, пилот", "Эрчим хүчний тоолуур: түлшний хий, уур, цахилгаан"],
    theory: "<p><b>API 421:</b> V<sub>t</sub> = g(ρ<sub>w</sub> − ρ<sub>o</sub>)d²/(18μ), d = 150 мкм; V<sub>H</sub> ≤ 15·V<sub>t</sub> ба ≤ 0.9 м/мин; F = 1.2·F<sub>t</sub>(V<sub>H</sub>/V<sub>t</sub>) (F<sub>t</sub> = 1.07…1.45); L = F·(V<sub>H</sub>/V<sub>t</sub>)·d, A<sub>H</sub> = F·Q<sub>m</sub>/V<sub>t</sub>; гүн/өргөн 0.3–0.5. Дусал тус бүрийн ялгалт η = min(1, V<sub>t</sub>(d)/(F·Q/A)) — лог-хэвийн тархалтаар (d₅₀ = 250 мкм, σ<sub>g</sub> = 2.0) нэгтгэнэ. Усны μ(T) = 2.414·10⁻⁵·10<sup>247.8/(T+133)</sup>.</p>" +
      "<p><b>Утаа:</b> SO₂ = ṁ<sub>түлш</sub>·S·64/32; хуурай утааны эзлэхүүн F-хүчин зүйлээр (хий 0.2435, мазут 0.257 Нм³/МЖ) × 20.9/(20.9 − O₂); 3 % O₂-д: C·(20.9 − 3)/(20.9 − O₂). <b>Бамбар (API 521):</b> Q = ṁ·LHV, L ≈ 0.00326·Q<sup>0.478</sup> (Q, Вт), салхинд хазайлт, K = τFQ/(4πD²) (τ = 1 — консерватив), нарны 0.8 кВт/м² нэмнэ; зөвшөөрөх K: 1.58 (тасралтгүй), 4.73 (хэдэн минут), 6.31 (30 с), 9.46 кВт/м². <b>EII</b> = 100·бодит/стандарт эрчим хүч.</p>",
    safety: "API ялгагчийн дээр бензин, H₂S-ийн уур хуримтлагдана — хучилт, уурын нөхөн сэргээлт, хийн мэдрэгч. Бамбарын бүсэд хаялтын үед хүн байхыг хориглоно; яндангийн ёроолын засварт бамбарыг тусгаарлаж азотоор үлээнэ. CEMS-ийг өдөр бүр тэг/span калибрлана.",
    steps: ["API ялгагчийг зун ба өвлийн усны T-д хэмжээлж гаралтын тосыг тооцно", "Түлш, O₂, шатаагчаар SO₂/NOx-ийг 3 % O₂-д шилжүүлж хязгаартай харьцуулна", "Бамбарын цацрагийг тооцож ажилтны зай, яндангийн өндрийг сонгоно", "EII-г тооцож эрчим хүчний алдагдлыг задална", "Арга хэмжээгээр EII-г 95-аас доош оруулна"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["api", "API тос ялгагч"], ["flue", "Утааны SO₂/NOx"], ["flare", "Бамбарын цацраг"], ["eii", "Эрчим хүчний индекс"]], v: "api" },
      { k: "Q", n: "API: бохир усны урсгал", u: "м³/ц", min: 50, max: 600, step: 10, v: 250 },
      { k: "wt", n: "API: усны T", u: "°C", min: 2, max: 35, step: 1, v: 8 },
      { k: "ro", n: "API: тосны нягт", u: "кг/м³", min: 800, max: 950, step: 5, v: 870 },
      { k: "dd", n: "API: зураг төслийн дусал", u: "мкм", min: 60, max: 250, step: 5, v: 150 },
      { k: "nch", n: "API: сувгийн тоо", min: 1, max: 4, step: 1, v: 2 },
      { k: "B", n: "API: сувгийн өргөн", u: "м", min: 2, max: 6, step: 0.1, v: 3.6 },
      { k: "D", n: "API: гүн", u: "м", min: 0.9, max: 2.4, step: 0.05, v: 1.5 },
      { k: "L", n: "API: бодит урт", u: "м", min: 8, max: 60, step: 1, v: 20 },
      { k: "mw", n: "Зуух: ачаалал", u: "МВт", min: 10, max: 60, step: 1, v: 30 },
      { k: "fuel", n: "Зуух: түлш", opts: [["gas", "НБҮ-ийн түлшний хий"], ["mix", "Хий 50 % + мазут 1.5 % S"], ["oil", "Мазут 1.5 % S"]], v: "gas" },
      { k: "h2s", n: "Зуух: түлшний хийн H₂S", u: "ppm(v)", min: 0, max: 2000, step: 10, v: 150 },
      { k: "o2", n: "Зуух: яндангийн O₂", u: "%", min: 1, max: 8, step: 0.1, v: 4.5 },
      { k: "brn", n: "Зуух: шатаагч", opts: [["conv", "Энгийн"], ["low", "Бага NOx (шатлалтай агаар)"], ["ulnb", "Хэт бага NOx (утаа эргүүлэх)"]], v: "conv" },
      { k: "aph", n: "Зуух: агаар урьдчилан халаагч (APH)", bool: true, v: false },
      { k: "W", n: "Бамбар: хаялтын ачаалал", u: "кг/с", min: 5, max: 120, step: 1, v: 45 },
      { k: "mwg", n: "Бамбар: хийн молекул жин", u: "г/моль", min: 16, max: 60, step: 1, v: 32 },
      { k: "fr", n: "Бамбар: цацрах хэсэг F", min: 0.1, max: 0.35, step: 0.01, v: 0.25 },
      { k: "H", n: "Бамбар: яндангийн өндөр", u: "м", min: 15, max: 120, step: 1, v: 45 },
      { k: "U", n: "Бамбар: салхины хурд", u: "м/с", min: 0, max: 20, step: 0.5, v: 8 },
      { k: "dtip", n: "Бамбар: хошууны диаметр", u: "м", min: 0.3, max: 1.2, step: 0.05, v: 0.6 },
      { k: "xd", n: "Бамбар: ажилтны зай", u: "м", min: 20, max: 200, step: 5, v: 60 },
      { k: "kl", n: "Бамбар: зөвшөөрөх K", opts: KLIM.map(([v, n]) => [String(v), n]), v: "4.73" },
      { k: "cit", n: "EII: CIT-ийн алдагдал (бохирдол)", u: "K", min: 0, max: 30, step: 1, v: 15 },
      { k: "trap", n: "EII: уурын хавхны алдагдал", u: "%", min: 0, max: 20, step: 1, v: 8 },
    ],
    actions: [{ k: "rec", n: "Тооцоо бүртгэх", pri: true, icon: "rec" }, { k: "all", n: "Бүх хэсгийг тооцох", icon: "board" }],
    chart: { x: "Дуслын диаметр, мкм", y: "%", type: "line", series: [{ n: "η(d)" }, { n: "Тархалт" }] },
    cols: ["Хэсэг", "Нөхцөл", "Үр дүн 1", "Үр дүн 2", "Үр дүн 3", "Үр дүн 4", "Дүгнэлт"],
    view: { pos: [0.2, 8.2, 13.6], target: [0, 1.8, 0] },
    reset() { seed = newSeed(); scrT = 1; calc(); setChart(); X.result(null); },
    onParam(k) { if (k === "sec") X.look(P.sec === "api" ? [-4.2, 0.8, -1] : P.sec === "flare" ? [4.6, 2.0, 0.5] : P.sec === "flue" ? [-0.6, 3, -1.4] : [0, 1.8, 0]); calc(); setChart(); },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "all") { const s0 = P.sec; for (const s of ["api", "flue", "flare", "eii"]) { X.setParam("sec", s); record(); } X.setParam("sec", s0); setChart(); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); if (!A) return; ffl.update(t); plume.update(dt, clamp(Fl.so2c / 600 + 0.3, 0.3, 1), 0.5);
      const kv = A.kv, vx = bl / 12; for (let i = 0; i < ND; i++) { dpz[i * 3] += dt * vx; dpz[i * 3 + 1] += dt * kv * dsz[i] * dsz[i];
        if (dpz[i * 3 + 1] > 0.58) dpz[i * 3 + 1] = 0.58; if (dpz[i * 3] > AX + bl / 2) { dpz[i * 3] = AX - bl / 2; dpz[i * 3 + 1] = 0.1 + ((i * 0.37) % 0.45); } } dg.attributes.position.needsUpdate = true; fl1.position.x = AX - bl / 2 + ((t * 0.2) % bl);
      scrT += dt; if (dirty && scrT > 0.2) { scrT = 0; dirty = false; drawScr(); }
    },
    read() { return [["API гаралт", nf(A.cout, 0), "мг/л"], ["SO₂", nf(Fl.so2c, 0), "мг/Нм³"], ["NOx", nf(Fl.nox, 0), "мг/Нм³"], [`K @ ${+P.xd} м`, nf(Fr.K(+P.xd) + 0.8, 2), "кВт/м²"], ["EII", nf(E.eii, 1)]]; },
    busy: () => false,
    snap: () => ({ seed }),
    load(s) { if (!s || typeof s !== "object") return; seed = (+s.seed >>> 0) || seed; calc(); setChart(); },
    dispose() {},
  };
  return I;
};

/* ======================= twin — НБҮ-ийн дижитал ихэр: LP төлөвлөлт, сүүдрийн үнэ, GRM, 30 хоногийн савны парк ======================= */
M.twin = (X) => {
  const P = X.p;
  const CR = [{ n: "Тамсаг", s: 0.15, y: [0.01, 0.10, 0.07, 0.22, 0.36, 0.24] }, { n: "Импорт", s: 1.4, y: [0.015, 0.165, 0.10, 0.25, 0.27, 0.20] }];
  const SEA = { sum: { G: 48, D: 62, J: 5, B: 12, L: 8 }, win: { G: 36, D: 72, J: 4, B: 0, L: 10 } }, NV = 9, BBL = 7.33;
  const GEN = ["Тамсагийн", "Импортын", "Бензиний", "Дизелийн", "Онгоцны түлшний", "Мазутын"], TK = [["Тамсаг", 24, "#3b2f1e"], ["Импорт", 18, "#1f1a14"], ["Бензин", 10, "#fbbf24"], ["Дизель", 14, "#d97706"], ["Онгоцны түлш", 2, "#a3e635"], ["Мазут", 10, "#111827"]];
  const E = (...kv) => { const a = new Array(NV).fill(0); for (let i = 0; i < kv.length; i += 2) a[kv[i]] += kv[i + 1]; return a; };
  const ad = (...es) => es.reduce((s, [k, e]) => s.map((v, i) => v + k * e[i]), new Array(NV).fill(0));
  // хувьсагч: 0 x1 Тамсаг, 1 x2 импорт, 2 VGO→FCC, 3 нафта→риформинг, 4 керосин→онгоцны түлш, 5 SR дизель→DHT, 6 LCO→DHT, 7 VR→битум, 8 ШХ→түлшний хий (кт/сар)
  function plan() {
    const d = SEA[P.season] || SEA.sum, Y = (j) => E(0, CR[0].y[j], 1, CR[1].y[j]), LPG = ad([1, Y(0)], [1, E(2, 0.18)]), N = Y(1), K = Y(2), SD = Y(3), VGO = Y(4), VR = Y(5), LCO = E(2, 0.18), GAS = E(2, 0.5, 3, 0.86);
    const DHT = ad([1, K], [1, E(4, -1, 5, 1, 6, 1)]), FO = ad([1, VGO], [1, VR], [1, LCO], [1, SD], [1, E(2, -0.92, 7, -1, 6, -1, 5, -1)]), pr = { L: 560, FG: 300, NX: 600, G: +P.pg, J: 900, D: +P.pd, B: 420, FO: 380 };
    const c = ad([pr.L, LPG], [pr.FG - pr.L, E(8, 1)], [pr.NX, N], [-pr.NX, E(3, 1)], [pr.G, GAS], [pr.J, E(4, 1)], [pr.D * 0.97, DHT], [pr.B * 0.98, E(7, 1)], [pr.FO, FO], [-+P.pt - 14, E(0, 1)], [-+P.pimp - 14, E(1, 1)], [-28, E(2, 1)], [-35, E(3, 1)], [-20, DHT]);
    const R = [["Тамсагийн нийлүүлэлт", E(0, 1), +P.ta], ["", E(1, 1), 200], ["CDU хүчин чадал", E(0, 1, 1, 1), +P.cdu], [`Хүхэр ≤ ${nf(+P.smax, 2)} %`, E(0, CR[0].s - +P.smax, 1, CR[1].s - +P.smax), 0], ["FCC хүчин чадал", E(2, 1), P.fcc ? 32 : 0], ["", ad([1, E(2, 1)], [-1, VGO]), 0], ["Риформинг", E(3, 1), 14], ["", ad([1, E(3, 1)], [-1, N]), 0], ["", ad([1, E(4, 1)], [-1, K]), 0], ["", ad([1, E(5, 1)], [-1, SD]), 0], ["", ad([1, E(6, 1)], [-1, LCO]), 0],
      ["DHT хүчин чадал", DHT, 60], ["DHT-д LCO ≤ 20 %", ad([1, E(6, 1)], [-0.2, DHT]), 0], ["Дизелийн эрэлт", DHT.map((v) => v * 0.97), d.D], ["Бензиний эрэлт", GAS, d.G], ["Бензиний RON ≥ 93.5", E(2, 0.75, 3, -3.01), 0], ["Онгоцны түлшний эрэлт", E(4, 1), d.J], ["Битум (зөвхөн импортын VR)", ad([1, E(7, 1)], [-1, E(1, CR[1].y[5])]), 0], ["Битумын эрэлт", E(7, 0.98), d.B], ["", ad([1, E(8, 1)], [-1, LPG]), 0], ["ШХ-ийн эрэлт", ad([1, LPG], [-1, E(8, 1)]), d.L]];
    const r = lp(c, R.map(([, a, b]) => ({ a, op: "<=", b }))), dot = (e) => e.reduce((s, v, i) => s + v * r.x[i], 0), crude = r.x[0] + r.x[1];
    const sl = { gas: dot(GAS), dsl: dot(DHT) * 0.97, jet: r.x[4], lpg: dot(LPG) - r.x[8], bit: r.x[7] * 0.98, fo: dot(FO), nx: dot(N) - r.x[3] };
    const sh = R.map(([n], i) => [n, r.dual[i] || 0]).filter(([n, v]) => n && Math.abs(v) > 0.5).sort((a, b) => b[1] - a[1]);
    const cavg = crude > 0 ? (r.x[0] * +P.pt + r.x[1] * +P.pimp) / crude : +P.pt, sAvg = crude > 0 ? (r.x[0] * CR[0].s + r.x[1] * CR[1].s) / crude : 0;
    return { ok: r.ok, x: r.x, z: r.z, crude, sl, sh, cavg, sAvg, grm: crude > 0 ? r.z / crude : 0, d, ff: r.x[2], fn: r.x[3], dht: dot(DHT) };
  }
  function simAll() {
    const r = rng(seed ^ 0x5bd1), p = PL, cap = TK.map((t) => t[1] * +P.tk), use = [p.x[0] / 30, p.x[1] / 30], prod = [0, 0, p.sl.gas / 30, p.sl.dsl / 30, p.sl.jet / 30, p.sl.fo / 30], rel = +P.rel / 100;
    const inv = cap.map((c, i) => i < 2 ? Math.min(c, +P.d0 * use[i]) : 0.5 * c), trains = [], days = [], ev = []; let lost = 0, dem = 0, top = 0, run = 0, fsum = 0, arr = 0;
    const sched = (k, size, rate) => { if (rate <= 1e-6) return; for (let j = 0; ; j++) { const d0 = (j + 0.5) * size / rate; if (d0 >= 30) break; const dl = r() > rel ? 1 + Math.floor(r() * 4) : 0; trains.push({ k, size, day: Math.floor(d0) + dl, done: false }); } };
    sched(0, 3.0, use[0] * 1.02); sched(1, 3.5, use[1] * 1.02); sched(5, 3.0, prod[5]);
    for (let d = 0; d < 30; d++) {
      let a = 0;
      for (const t of trains) { if (t.done || t.day > d) continue;
        if (t.k < 2) { if (inv[t.k] + t.size <= cap[t.k]) { inv[t.k] += t.size; t.done = true; a++; arr++; } else dem++; }
        else { inv[5] -= Math.min(t.size, inv[5]); t.done = true; } }
      const wk = d % 7 >= 5 ? 0.85 : 1.06; for (let i = 2; i < 5; i++) { const q = Math.max(0, prod[i] * wk * (1 + 0.12 * r.g())), s = Math.min(q, inv[i]); inv[i] -= s; lost += q - s; }
      let f = 1, why = ""; for (let i = 0; i < 2; i++) if (use[i] > 1e-6 && inv[i] / use[i] < f) { f = inv[i] / use[i]; why = `${GEN[i]} тос дууссан`; }
      for (let i = 2; i < 6; i++) if (prod[i] > 1e-6 && (cap[i] - inv[i]) / prod[i] < f) { f = Math.max(0, (cap[i] - inv[i]) / prod[i]); why = `${GEN[i]} сав дүүрсэн`; }
      f = clamp(f, 0, 1); if (f < 0.995) { ev.push(`${d + 1}-р хоног: ${why} — CDU ${nf(f * 100, 0)} %`); if (why.includes("дүүрсэн")) top++; else run++; }
      for (let i = 0; i < 2; i++) inv[i] = Math.max(0, inv[i] - use[i] * f); for (let i = 2; i < 6; i++) inv[i] = Math.min(cap[i], inv[i] + prod[i] * f); fsum += f;
      days.push({ inv: inv.slice(), f, a });
    }
    const thr = fsum / 30; return { days, ev, cap, lost, dem, top, run, thr, margin: p.z * thr - 15 * dem - 120 * lost, arr };
  }

  /* ---- 3D: савны парк, үйлдвэрийн төхөөрөмжүүд, төмөр зам ---- */
  slab(X, 16, 7.4);
  const rails = []; [-0.3, 0.3].forEach((z) => rails.push(segG([-8, 0.08, 3.1 + z], [8, 0.08, 3.1 + z], 0.03, 6))); for (let x = -7.8; x <= 7.8; x += 0.5) { const s = new T.BoxGeometry(0.12, 0.04, 0.85); s.translate(x, 0.05, 3.1); rails.push(s); }
  X.g.add(new T.Mesh(mergeG(rails), X.mat("#57534e", { m: 0.6, r: 0.5 })));
  const train = new T.Group(), loco = X.box(0.9, 0.5, 0.5, "#b91c1c"); loco.position.x = 2.7; train.add(loco); const wg = []; for (let i = 0; i < 5; i++) { const g = new T.CylinderGeometry(0.2, 0.2, 0.75, 12); g.rotateZ(Math.PI / 2); g.translate(i * 0.85 - 1.6, 0.32, 0); wg.push(g); }
  train.add(new T.Mesh(mergeG(wg), X.mat("#1f2937", { m: 0.5, r: 0.5 }))); X.add(train, -11, 0.05, 3.1); X.tag(loco, "Түүхий тосны галт тэрэг (цистерн ~60 т, нэг состав 3–3.5 кт)");
  const TP = [[-6.2, 1.2], [-4.5, 1.2], [4.2, -1.8], [5.9, -1.8], [4.2, 0.4], [5.9, 0.4]], tks = TK.map(([n, c, col], i) => { const t = tank(X, i === 4 ? 0.45 : 0.7, i === 4 ? 0.9 : 1.2, "#e5e7eb", col, { cut: true }); X.add(t.g, TP[i][0], 0.05, TP[i][1]); X.tag(t.g, `Сав: ${n}`); return t; });
  const cdu = tower(X, [[0.32, 0], [0.32, 2.4], [0.24, 2.4], [0.24, 3.6]], "#cfd5dc", { pl0: 1, pls: 1.2 }); X.add(cdu.g, -2.8, 0.05, -1.2); X.tag(cdu.shell, "CDU — атмосферын нэрлэг");
  const vdu = tower(X, [[0.28, 0], [0.28, 0.8], [0.5, 1.2], [0.5, 2.2], [0.3, 2.6]], "#d6d3d1", { pl0: 1, pls: 1.2 }); X.add(vdu.g, -1.6, 0.05, -1.2); X.tag(vdu.shell, "VDU — вакуум нэрлэг");
  const rx = X.cyl(0.18, 0.18, 2.8, "#cbd5e1", { m: 0.4 }); X.add(rx, 0.4, 0.05, -1.5); const rg = X.cyl(0.46, 0.46, 1.7, "#94a3b8", { m: 0.4 }); X.add(rg, 1.3, 0.05, -1.5); X.tag(rx, "FCC райзер/реактор"); X.tag(rg, "FCC регенератор");
  const fur = X.box(0.9, 0.8, 0.6, "#7c2d12", { r: 0.9 }); X.add(fur, 0.6, 0.05, 0.9); const rfm = []; for (let i = 0; i < 3; i++) { const s = new T.SphereGeometry(0.22, 14, 10); s.translate(1.45 + i * 0.5, 0.35, 0.9); rfm.push(s); } const rfr = new T.Mesh(mergeG(rfm), X.mat("#d1d5db", { m: 0.4 })); X.g.add(rfr); X.tag(rfr, "Нафтагийн риформинг (3 реактор)");
  const dht = X.cyl(0.26, 0.26, 1.6, "#9ca3af", { m: 0.45 }); X.add(dht, 2.6, 0.05, -0.2); X.tag(dht, "Дизелийн гидроцэвэршүүлэлт (DHT, ≤ 10 ppm S)");
  const pth = [[[-6.2, 0.3, 1.2], [-6.2, 0.3, -0.2], [-2.8, 0.3, -0.2], [-2.8, 0.3, -1.2]], [[-4.5, 0.3, 1.2], [-4.5, 0.3, -0.2]], [[-1.6, 0.3, -1.2], [-1.6, 0.3, -2.4], [0.4, 0.3, -2.4], [0.4, 0.3, -1.5]], [[-2.8, 0.5, -1.2], [-2.8, 0.5, 0.9], [0.6, 0.5, 0.9]], [[1.3, 0.3, -1.5], [3.2, 0.3, -1.5], [3.2, 0.3, -1.8], [4.2, 0.3, -1.8]], [[-2.8, 0.7, -1.2], [-2.8, 0.7, -0.2], [2.6, 0.7, -0.2]], [[2.6, 0.4, -0.2], [3.4, 0.4, -0.2], [3.4, 0.4, -1.2], [5.9, 0.4, -1.2], [5.9, 0.4, -1.8]], [[-1.6, 0.4, -1.2], [-1.6, 0.4, 1.9], [5.9, 0.4, 1.9], [5.9, 0.4, 0.4]], [[-2.8, 0.9, -1.2], [-2.8, 0.9, -0.4], [4.2, 0.9, -0.4], [4.2, 0.9, 0.4]], [[2.5, 0.35, 0.9], [3.6, 0.35, 0.9], [3.6, 0.35, -1.6], [4.2, 0.35, -1.6]]];
  pth.forEach((p) => pipeRun(X, p, 0.045, "#94a3b8"));
  const FCOL = ["#78350f", "#57534e", "#a16207", "#d4d4d8", "#f59e0b", "#e7e5e4", "#ea580c", "#111827", "#a3e635", "#facc15"], fls = FCOL.map((c, i) => flowPts(X, [pth[i]], isLow() ? 10 : 18, c, 0.1));
  const mon = hmi(X, 3.4, 2.1, { y0: 0.5 }); X.add(mon.g, -5.3, 0.05, -2.4, 0.35);

  /* ---- төлөв ---- */
  let seed = 1, PL = null, S = null, day = 0, running = false, acc = 0, trainT = 9, dirty = true, scrT = 0, lastKey = "";
  function calc() { PL = plan(); S = null; day = 0; running = false; X.act("run", { n: "30 хоног загварчлах", on: false }); scene(); dirty = true; }
  function scene() {
    const lv = S && day > 0 ? S.days[day - 1].inv : null, cap = TK.map((t) => t[1] * +P.tk);
    tks.forEach((t, i) => t.set(lv ? lv[i] / cap[i] : i < 2 ? Math.min(1, +P.d0 * (PL.x[i] / 30) / cap[i]) : 0.5));
    const f = S && day > 0 ? S.days[day - 1].f : 1, q = [PL.x[0], PL.x[1], PL.ff, PL.fn, PL.ff * 0.5, PL.dht, PL.sl.dsl, PL.sl.fo, PL.sl.jet, PL.fn * 0.86];
    fls.forEach((F, i) => { F.on[0] = q[i] * f > 0.05; F.v[0] = 0.4 + q[i] * f / 40; }); rg.material = X.mat(P.fcc ? "#94a3b8" : "#64748b", { m: 0.4 });
  }
  function setChart() {
    if (P.sec === "inv") { X.chartCfg({ x: "Хоног", y: "Савны үлдэгдэл, кт", type: "line", xr: [0, 30], series: [{ n: "Түүхий тос (нийт)", c: "#78350f" }, { n: "Бензин", c: "#f59e0b" }, { n: "Дизель", c: "#2563eb" }, { n: "Мазут", c: "#111827" }], lines: [] }); X.bars(null);
      if (S) for (let d = 0; d < day; d++) { const v = S.days[d].inv; X.plot(0, d + 1, v[0] + v[1]); X.plot(1, d + 1, v[2]); X.plot(2, d + 1, v[3]); X.plot(3, d + 1, v[5]); } return; }
    X.chartCfg({ x: "Бүтээгдэхүүн", y: "кт/сар", type: "line", series: [{ n: "" }], lines: [] });
    const s = PL.sl; X.bars([["Бензин", s.gas, "#f59e0b"], ["Дизель", s.dsl, "#2563eb"], ["Онгоцны", s.jet, "#65a30d"], ["ШХ", s.lpg, "#0ea5e9"], ["Битум", s.bit, "#44403c"], ["Мазут", s.fo, "#111827"], ["Нафта экспорт", s.nx, "#a855f7"]]);
  }
  const key = () => [P.season, P.cdu, P.ta, P.pt, P.pimp, P.smax, P.pg, P.pd, P.fcc].join("|");
  function record() {
    const p = PL, s = p.sl; X.step(0); if (p.sh.length) X.step(1); const k = key(); if (lastKey && k !== lastKey) X.step(2); lastKey = k;
    X.row(["LP төлөвлөгөө", `${P.season === "win" ? "өвөл" : "зун"}, CDU ${+P.cdu} кт, S ≤ ${nf(+P.smax, 2)} %${P.fcc ? "" : ", FCC зогссон"}`, `Тамсаг ${nf(p.x[0], 1)} / импорт ${nf(p.x[1], 1)} кт`, `бензин ${nf(s.gas, 1)}, дизель ${nf(s.dsl, 1)} кт`, `GRM ${nf(p.grm, 0)} $/т (${nf(p.grm / BBL, 1)} $/bbl)`, p.sh.slice(0, 2).map(([n, v]) => `${n}: ${nf(v, 0)} $/т`).join("; ") || "—", p.ok ? "шийдэгдсэн ✔" : "боломжгүй ✘"]);
    X.result(`<b>Сарын төлөвлөгөө (LP):</b> түүхий тос ${nf(p.crude, 1)} кт (дундаж S ${nf(p.sAvg, 2)} %, үнэ ${nf(p.cavg, 0)} $/т), ашиг ${grp(p.z)} мян.$/сар, <b>GRM ${nf(p.grm, 0)} $/т</b>. Crack spread: бензин ${nf(+P.pg - p.cavg, 0)}, дизель ${nf(+P.pd - p.cavg, 0)}, мазут ${nf(380 - p.cavg, 0)} $/т${380 < p.cavg ? " — мазут сөрөг тул FCC-ээр VGO-г хувиргах нь ашгийн гол эх үүсвэр" : ""}. ` +
      `<b>Сүүдрийн үнэ</b> (хязгаарыг 1 кт-оор сулруулахад нэмэгдэх ашиг, $/т): ${p.sh.map(([n, v]) => `${n} — ${nf(v, 0)}`).join("; ") || "идэвхтэй хязгаар алга"}. Хамгийн өндөр сүүдрийн үнэтэй хязгаар нь хөрөнгө оруулалт, засварын хуваарийн тэргүүлэх чиглэл.`);
  }
  function finish() {
    running = false; X.act("run", { n: "30 хоног загварчлах", on: false }); X.step(3); if (S.thr >= 0.98 && S.lost < 1) X.step(4);
    X.row(["30 хоног", `найдвартай ${+P.rel} %, нөөц ${+P.d0} хоног, сав ×${nf(+P.tk, 1)}`, `ачаалал ${nf(S.thr * 100, 1)} %`, `алдсан борлуулалт ${nf(S.lost, 1)} кт`, `сав дүүрэлт ${S.top}, тос дуусалт ${S.run} хоног`, `сул зогсолт ${S.dem} состав·хоног`, `${grp(S.margin)} мян.$`]);
    X.result(`<b>Савны паркийн загварчлал (seed ${seed}):</b> төлөвлөгөөт ачааллын ${nf(S.thr * 100, 1)} % биелэв, ашиг ${grp(S.margin)} мян.$ (төлөвлөгөө ${grp(PL.z)}). ${S.ev.length ? "Үйл явдлууд: " + S.ev.slice(0, 6).join("; ") + (S.ev.length > 6 ? ` … (+${S.ev.length - 6})` : "") + "." : "Тасалдалгүй ажиллав."} Төмөр замын саатал нь түүхий тосны савыг хоослох (run-out), мазутын экспортын состав хоцорвол бүтээгдэхүүний сав дүүрч (top-out) CDU-г бууруулна — нөөцийн хоног ба савны багтаамжийн тэнцвэр.`);
  }
  function drawScr() {
    mon.draw((c, W, H) => {
      panelBg(c, W, H, P.sec === "inv" ? "Савны парк — 30 хоног" : "Сарын төлөвлөгөө (LP)", P.sec === "inv" ? `${day}/30 хоног` : `GRM ${nf(PL.grm, 0)} $/т`);
      if (P.sec === "inv") { const cap = TK.map((t) => t[1] * +P.tk), lv = S && day > 0 ? S.days[day - 1].inv : null;
        TK.forEach(([n], i) => { const y = 70 + i * 62, v = lv ? lv[i] : 0, f = lv ? v / cap[i] : 0; txt(c, n, 24, y + 20, { px: 22, c: "#cbd5e1", max: 220 }); hbar(c, 260, y + 4, W - 470, 32, f, f > 0.92 || (i < 2 && f < 0.08) ? "#ef4444" : "#22c55e"); txt(c, lv ? `${nf(v, 1)} / ${nf(cap[i], 0)} кт` : "—", W - 24, y + 20, { px: 20, a: "right", c: "#f8fafc", max: 190 }); });
        txt(c, S && day > 0 ? `CDU ачаалал ${nf(S.days[day - 1].f * 100, 0)} %` : "«30 хоног загварчлах» дарна уу", 24, H - 40, { px: 24, c: "#fde68a", max: W - 48 }); return; }
      const L = [["Түүхий тос", `${nf(PL.crude, 1)} кт (S ${nf(PL.sAvg, 2)} %)`], ["Ашиг", `${grp(PL.z)} мян.$/сар`]].concat(PL.sh.slice(0, 5).map(([n, v]) => [n, `${nf(v, 0)} $/т`]));
      L.forEach(([a, b], i) => { const y = 84 + i * 56; txt(c, a, 24, y, { px: 22, c: i < 2 ? "#93c5fd" : "#fca5a5", max: 520 }); txt(c, b, W - 24, y, { px: 24, a: "right", c: "#f8fafc", max: W - 570 }); });
    });
  }

  const I = {
    title: "НБҮ-ийн дижитал ихэр: түүхий тосны сонголт, төхөөрөмжийн ачааллын LP төлөвлөлт, сүүдрийн үнэ, GRM ба 30 хоногийн савны парк",
    goal: "Тамсаг ба импортын тос, CDU/VDU, FCC, риформинг, DHT-ийн хүчин чадал, бүтээгдэхүүний эрэлт ба хүхрийн хязгаартай <b>сарын төлөвлөгөөг шугаман програмчлалаар</b> оновчлох; <b>сүүдрийн үнэ</b>ээр саад болж буй хязгаарыг тодорхойлох; <b>crack spread, GRM</b>-ийг тооцох; төмөр замын нийлүүлэлтийн саатал, эрэлтийн хэлбэлзэлтэй <b>30 хоногийн савны үлдэгдлийг</b> загварчилж top-out / run-out-ийг бууруулах.",
    kit: ["НБҮ-ийн төлөвлөлтийн загвар (LP, 9 хувьсагч, 21 хязгаар)", "Түүхий тосны assay: Тамсаг (парафинлаг, 0.15 % S), импорт (1.4 % S)", "Савны парк: 2 түүхий тос, 4 бүтээгдэхүүн", "Төмөр замын нийлүүлэлтийн хуваарь, эрэлтийн таамаглал"],
    theory: "<p><b>LP төлөвлөлт:</b> max Σ(бүтээгдэхүүний үнэ × гарц) − Σ(тосны үнэ × тос) − ашиглалтын зардал; хязгаар: нийлүүлэлт, CDU/FCC/риформинг/DHT хүчин чадал, бүтээгдэхүүний эрэлт, хольцын хүхэр Σs<sub>i</sub>x<sub>i</sub> ≤ s<sub>max</sub>Σx<sub>i</sub>, бензиний RON, DHT-д LCO ≤ 20 %. Гарц: шулуун нэрлэгийн assay (ШХ, нафта, керосин, дизель, VGO, VR), FCC (бензин 50 %, ШХ 18 %, LCO 18 %, slurry 8 %), риформинг (86 %).</p>" +
      "<p><b>Сүүдрийн үнэ</b> λ = ∂(ашиг)/∂b — хязгаарыг нэгжээр сулруулахад нэмэгдэх ашиг. <b>GRM</b> = (орлого − тосны өртөг − ашиглалт)/тос, $/т (÷ 7.33 → $/bbl). <b>Crack spread</b> = бүтээгдэхүүний үнэ − тосны үнэ. Савны загвар: үлдэгдэл<sub>t+1</sub> = үлдэгдэл<sub>t</sub> + ирэлт − хэрэглээ; сав дүүрэх эсвэл тос дуусахад CDU-ийн ачааллыг бууруулна.</p>",
    safety: "Дижитал ихрийн төлөвлөгөөг үйлдвэрийн аюулгүй ажиллагааны хязгаар (зуухны TMT, бамбарын ачаалал, SRU-ийн хүчин чадал) хангаж байгааг үйл ажиллагааны инженер шалгана. Савыг 90 %-иас дээш дүүргэхгүй (хэт дүүргэлтийн хамгаалалт API 2350); галт тэрэгнээс буулгахад газардуулга, уурын нөхөн сэргээлт.",
    steps: ["LP-ээр түүхий тосны хольц, төхөөрөмжийн ачааллыг оновчилно", "Сүүдрийн үнээр саад болж буй хязгаарыг тодорхойлно", "Улирал, үнэ, хүхэр, FCC-ийн зогсолтын хувилбарыг харьцуулна", "30 хоногийн савны үлдэгдлийг загварчилна", "Нөөцийн хоног, савны багтаамжаар алдагдлыг (≥ 98 % ачаалал) арилгана"],
    params: [
      { k: "sec", n: "Хэсэг", opts: [["plan", "Сарын төлөвлөгөө (LP)"], ["inv", "30 хоногийн савны парк"]], v: "plan" },
      { k: "season", n: "Улирал", opts: [["sum", "Зун (замын ажил, битум)"], ["win", "Өвөл (дизелийн эрэлт өндөр)"]], v: "sum" },
      { k: "cdu", n: "CDU хүчин чадал", u: "кт/сар", min: 60, max: 150, step: 5, v: 125 },
      { k: "ta", n: "Тамсагийн тосны нийлүүлэлт", u: "кт/сар", min: 0, max: 125, step: 5, v: 80 },
      { k: "pt", n: "Тамсагийн тосны үнэ", u: "$/т", min: 380, max: 560, step: 5, v: 470 },
      { k: "pimp", n: "Импортын тосны үнэ", u: "$/т", min: 420, max: 640, step: 5, v: 540 },
      { k: "smax", n: "Хольцын хүхрийн хязгаар", u: "%", min: 0.3, max: 1.5, step: 0.05, v: 0.9 },
      { k: "pg", n: "Бензиний үнэ", u: "$/т", min: 650, max: 1050, step: 10, v: 820 },
      { k: "pd", n: "Дизелийн үнэ", u: "$/т", min: 650, max: 1050, step: 10, v: 800 },
      { k: "fcc", n: "FCC ажиллаж байна", bool: true, v: true },
      { k: "rel", n: "Төмөр замын найдвартай байдал", u: "%", min: 50, max: 100, step: 5, v: 85 },
      { k: "d0", n: "Түүхий тосны эхний нөөц", u: "хоног", min: 1, max: 10, step: 1, v: 4 },
      { k: "tk", n: "Савны багтаамжийн коэффициент", min: 0.5, max: 1.5, step: 0.1, v: 1 },
    ],
    actions: [{ k: "solve", n: "Төлөвлөгөө бүртгэх", pri: true, icon: "check" }, { k: "run", n: "30 хоног загварчлах", icon: "play" }, { k: "seed", n: "Шинэ сар (санамсаргүй)", icon: "shuffle" }],
    chart: { x: "Бүтээгдэхүүн", y: "кт/сар", type: "line", series: [{ n: "" }] },
    cols: ["Хувилбар", "Нөхцөл", "Тос / ачаалал", "Бүтээгдэхүүн / алдагдал", "GRM / үйл явдал", "Сүүдрийн үнэ / тээвэр", "Дүгнэлт"],
    view: { pos: [0.5, 9.5, 12.5], target: [0, 0.8, 0] },
    reset() { seed = newSeed(); lastKey = ""; trainT = 9; scrT = 1; calc(); setChart(); X.result(null); },
    onParam(k) { if (k === "sec") { if (P.sec === "plan") { S = null; day = 0; running = false; X.act("run", { n: "30 хоног загварчлах", on: false }); scene(); } X.look(P.sec === "inv" ? [3, 0.8, 0.5] : [-1, 0.8, -0.5]); dirty = true; setChart(); return; } calc(); setChart(); },
    onAction(k) {
      if (k === "solve") { if (P.sec !== "plan") { X.setParam("sec", "plan"); S = null; day = 0; running = false; X.act("run", { n: "30 хоног загварчлах", on: false }); scene(); setChart(); } record(); dirty = true; }
      else if (k === "run") { if (running) { running = false; X.act("run", { n: "30 хоног загварчлах", on: false }); return; }
        if (P.sec !== "inv") X.setParam("sec", "inv"); if (!S || day >= 30) { S = simAll(); day = 0; } running = true; acc = 0; setChart(); X.act("run", { n: "Зогсоох", on: true }); dirty = true; }
      else if (k === "seed") { seed = newSeed(); const was = P.sec === "inv"; calc(); if (was) S = null; setChart(); X.note(`Шинэ санамсаргүй сар (seed ${seed})`); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); if (!PL) return; for (let i = 0; i < fls.length; i++) fls[i].update(dt);
      trainT += dt; train.position.x = trainT < 1.4 ? lerp(-11, -4.6, trainT / 1.4) : trainT < 2.4 ? -4.6 : lerp(-4.6, 11, Math.min(1, (trainT - 2.4) / 1.6));
      if (running && S) { acc += dt * 2; if (acc >= 1) { acc = 0; const v = S.days[day].inv; day++; X.plot(0, day, v[0] + v[1]); X.plot(1, day, v[2]); X.plot(2, day, v[3]); X.plot(3, day, v[5]); if (S.days[day - 1].a > 0 && trainT > 4) trainT = 0; scene(); dirty = true; if (day >= 30) finish(); } }
      scrT += dt; if (dirty && scrT > 0.25) { scrT = 0; dirty = false; drawScr(); }
    },
    read() { return [["GRM", nf(PL.grm, 0), "$/т"], ["Түүхий тос", nf(PL.crude, 1), "кт/сар"], ["Хольцын S", nf(PL.sAvg, 2), "%"], ...(S ? [["Хоног", String(day)], ["Ачаалал", nf(S.days[Math.max(0, day - 1)].f * 100, 0), "%"]] : [])]; },
    busy: () => running,
    snap: () => ({ seed, day: S ? day : 0, sim: !!S }),
    load(s) { if (!s || typeof s !== "object") return; seed = (num(s.seed, 0, 2 ** 32 - 1, seed) >>> 0) || seed; calc(); if (s.sim === true && P.sec === "inv") { S = simAll(); day = num(s.day, 0, 30, 0) | 0; scene(); } setChart(); },
    dispose() { running = false; },
  };
  return I;
};

SG.sim("oilp", (X, mode, sub) => (M[mode] || M.phys)(X, sub));
})();
