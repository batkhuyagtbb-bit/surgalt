/* surgalt.mn — лабораторийн хөдөлгүүр «wnet»: усан хангамж, ариутгах татуургын шугам сүлжээ (их сургуулийн бакалаврын түвшин).
   hammer — Гидравлик цохилт: даралтат савнаас хаах хавхлага хүртэлх ороомог хоолойн стенд; долгионы хурд (Кортевег–Жуковский),
            характеристикийн аргаар (MOC) 1D шилжилтийн тооцоо + уурын хөндийн загвар (DVCM), хаалтын хууль τ = (1 − t/t_c)^E_m,
            Жуковский / Мишо, агаарын сав (p·Vⁿ = const); гидростатик туршилт 1.5×PN — шахсан эзэлхүүн (EN 805 ΔV_max), алдагдал, агаар.
   sewer  — Өөрийн урсгалт бохирын шугам: гудамжны профиль, худгууд; тооцооны зарцуулалт (хүн ам × хэрэглээ × K_gen + нэвчилт),
            дугуй хоолойн хэсэгчилсэн дүүргэлт (Маннинг), өөрөө цэвэрлэх хурд, налуу/диаметр, хөлдөлтийн гүн; уртааш профайл.
   bdrain — Барилгын ариутгах татуурга: давхар бүрийн WC, угаалтуур, шүршүүр, гал тогооны угаалтуур; DU → Q_ww = K·√ΣDU (EN 12056-2),
            босоо шугамын чадал; их хэмжээний урсгалын «бүлүүр» ба сөрөг даралтаар сифоны хаалт (50 мм) сорогдох — U хоолойн
            динамик загвар; агааржуулах босоо шугам / агаар оруулах хавхлага (AAV).
   pump   — Насосны туршилтын стенд: H–Q, P–Q, η–Q, системийн муруй H = H_s + kQ², ажлын цэг, ижил төстэйн хууль (давтамж хувиргагч),
            цуваа/зэрэгцээ хоёр насос, NPSHa ба NPSHr — сорох өндөр их үед кавитаци.
   leak   — Алдагдлын байрлал: газар доорх шугам, хоёр мэдрэгчтэй акустик коррелятор; алдагдлын шуугианы үүсгэл, саатал, сулрал;
            FFT-ээр жинхэнэ харилцан корреляц → саатал → зай; DMA-ийн шөнийн доод урсгал, даралтын удирдлага (L ∝ P^N1).
   epanet — Сүлжээний тооцоо: цагирагт хуваарилах сүлжээ (усан сан, насос, даралтат сав), өдрийн хэрэглээний хуваарь,
            Тодини–Пилатигийн градиент арга (Хазен–Вильямс), 24 цагийн хугацааны тооцоо, галын ус, шугамын диаметр солих.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр/материал/текстур үүсгэхгүй; канвасыг өөрчлөгдсөн үед л зурна. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, G = 9.81, RHO = 998, KW = 2.19e9;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
}
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// Өөрийн нөөцийн бүртгэл: dispose()-д чөлөөлнө (X.g-ээс гадуур үлдэх магадлалтай текстур, материал)
function keeper() { const L = []; return { k(o) { L.push(o); return o; }, free() { for (const o of L) { try { o.dispose(); } catch {} } L.length = 0; } }; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, lines, fs, bg, grid, tc}) → {sx, sy}
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.2, b = o.b ?? fs * 2.4, t = o.t ?? 8, r = o.r ?? 10, pw = w - l - r, ph = h - t - b;
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.1 || Math.abs(ya) * 0.1 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#0b1220"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "rgba(148,163,184,.22)"; c.font = F(fs, 600);
  const xt = o.xt || ticks(xa, xb, o.nx || 5), yt = o.yt || ticks(ya, yb, o.ny || 3), tc = o.tc || "#94a3b8";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = tc; c.fillText(String(v), X0 - 5, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = tc; c.fillText(o.xf ? o.xf(v) : String(v), xx, Y0 + ph + 3); }
  c.strokeStyle = "rgba(148,163,184,.6)"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#f43f5e"; c.lineWidth = 2; c.setLineDash([7, 5]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? (ln.left ? X0 + 5 : X0 + pw - 5) : sx(ln.x) + 5, ln.y != null ? sy(ln.y) + (ln.below ? 3 : -3) : Y0 + 4 + (ln.row || 0) * fs * 0.95, { f: F(fs * 0.85, 700), c: ln.c || "#f43f5e", a: ln.y != null ? (ln.left ? "left" : "right") : "left", b: ln.y != null ? (ln.below ? "top" : "bottom") : "top" });
  }
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#38bdf8"; c.lineWidth = s.w || 2.5; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let st = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { st = false; continue; } const X1 = sx(p[0]), Y1 = sy(p[1]); if (st) c.lineTo(X1, Y1); else { c.moveTo(X1, Y1); st = true; } } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { if (!Number.isFinite(p[1])) continue; c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  if (o.over) o.over(sx, sy, X0, Y0, pw, ph);
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.62, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs * 0.9, 700), c: tc, a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.55, { f: F(fs * 0.9, 700), c: tc, a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// Радикс-2 FFT (байран дээр): re, im — Float64Array, урт 2^k; inv — урвуу (1/N-гүй)
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (inv ? TAU : -TAU) / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) { const ur = re[i + k], ui = im[i + k], xr = re[i + k + h] * cr - im[i + k + h] * ci, xi = re[i + k + h] * ci + im[i + k + h] * cr;
        re[i + k] = ur + xr; im[i + k] = ui + xi; re[i + k + h] = ur - xr; im[i + k + h] = ui - xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}

/* ---------- нийтлэг физик, багаж ---------- */
const PATM = 101.325 * Math.pow(1 - 2.25577e-5 * 1350, 5.25588); // кПа — Улаанбаатар (1350 м) ≈ 86.0
const HATM = PATM * 1000 / (RHO * G);                               // ≈ 8.78 м ус
const pvap = (tC) => 0.61078 * Math.exp(17.27 * tC / (tC + 237.3));  // уурын даралт, кПа (Тетенс)
const nuW = (tC) => 1.792e-6 / (1 + 0.0337 * tC + 0.000221 * tC * tC); // кинемат зуурамтгай, м²/с
// Хоолойн материал: E — уян харимхайн модуль, ν — Пуассон, ε — барзгаржилт (м), c — акустик хурдны хоолойн «нөхцлийн» тархалт
const PMAT = {
  steel: { n: "Ган", E: 207e9, nu: 0.30, eps: 0.045e-3, col: "#7b8794", e: 5, N1: 0.5 },
  di: { n: "Уян ширэм (ВЧШГ, цементэн доторлогоотой)", s: "Уян ширэм", E: 170e9, nu: 0.28, eps: 0.03e-3, col: "#3f4a5a", e: 6, N1: 0.5 },
  pvc: { n: "ПВХ (PVC-U)", s: "ПВХ", E: 3.0e9, nu: 0.45, eps: 0.0015e-3, col: "#9aa5b4", e: 7.2, N1: 1.15 },
  pe: { n: "ПЭ100 (HDPE, SDR 11)", s: "ПЭ100", E: 1.0e9, nu: 0.46, eps: 0.007e-3, col: "#22262e", e: 13.6, N1: 1.5 },
  cu: { n: "Зэс", E: 117e9, nu: 0.34, eps: 0.0015e-3, col: "#b87333", e: 2.5, N1: 0.5 },
};
const pm = (k) => PMAT[k] || PMAT.steel;
// Кортевег–Жуковский: a = √(K/ρ) / √(1 + K·D·c₁/(E·e)), c₁ = 1 − ν² (бүрэн бэхлэгдсэн)
const waveSpeed = (m, D, e) => Math.sqrt(KW / RHO / (1 + KW * D * (1 - m.nu * m.nu) / (m.E * Math.max(e, 1e-4))));
// Свами–Жайн: Дарсийн үрэлтийн коэффициент
const swamee = (eps, D, Re) => Re < 2300 ? 64 / Math.max(Re, 1) : 0.25 / Math.pow(Math.log10(eps / (3.7 * D) + 5.74 / Math.pow(Re, 0.9)), 2);
const phex = (hex) => { const c = new T.Color(hex); c.convertSRGBToLinear(); return [c.r, c.g, c.b]; };

// Заагч манометр: {g, set(v), face(min, max, unit, red)} — +z тийш харна
function dial(X, K, o) {
  const r = o.r || 0.4, g = new T.Group();
  const body = X.cyl(r * 1.1, r * 1.1, 0.14, X.mat("#1f2937", { m: 0.5, r: 0.4 }), { seg: 32 }); body.rotation.x = Math.PI / 2; g.add(body);
  const rim = X.cyl(r * 1.12, r * 1.12, 0.03, X.mat("#cbd5e1", { m: 0.9, r: 0.25 }), { seg: 32 }); rim.rotation.x = Math.PI / 2; rim.position.z = 0.13; g.add(rim);
  const [cv, c] = canvas(256, 256), tex = K.k(ctex(cv));
  const face = new T.Mesh(new T.PlaneGeometry(2 * r, 2 * r), K.k(basic(X, { map: tex, tr: true }))); face.position.z = 0.146; g.add(face);
  const nd = X.box(0.035, r * 0.84, 0.012, X.mat("#dc2626", { r: 0.4 })); nd.position.z = 0.16; g.add(nd);
  const hub = X.cyl(0.04, 0.04, 0.03, X.mat("#111827"), { seg: 12 }); hub.rotation.x = Math.PI / 2; hub.position.z = 0.16; g.add(hub);
  let mn = 0, mx = 1;
  const D = { g, set(v) { nd.rotation.z = 0.75 * Math.PI - 1.5 * Math.PI * clamp((v - mn) / (mx - mn || 1), -0.03, 1.03); },
    face(a, b, unit, red) { mn = a; mx = b; c.clearRect(0, 0, 256, 256); c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(128, 128, 124, 0, TAU); c.fill();
      if (red != null && red < b) { c.strokeStyle = "#ef4444"; c.lineWidth = 12; c.beginPath(); c.arc(128, 128, 100, (-225 + 270 * clamp((red - a) / (b - a), 0, 1)) * Math.PI / 180, 45 * Math.PI / 180); c.stroke(); }
      const tk = ticks(a, b, 6); c.strokeStyle = "#0f172a"; c.fillStyle = "#0f172a";
      for (let i = 0; i <= 50; i++) { const an = (-225 + 270 * i / 50) * Math.PI / 180, mj = i % 5 === 0; c.lineWidth = mj ? 3 : 1.4; c.beginPath(); c.moveTo(128 + Math.cos(an) * 108, 128 + Math.sin(an) * 108); c.lineTo(128 + Math.cos(an) * (mj ? 90 : 98), 128 + Math.sin(an) * (mj ? 90 : 98)); c.stroke(); }
      for (const v of tk) { const an = (-225 + 270 * (v - a) / (b - a)) * Math.PI / 180; txt(c, String(+v.toPrecision(4)), 128 + Math.cos(an) * 70, 128 + Math.sin(an) * 70, { f: F(22, 800), a: "center" }); }
      txt(c, unit, 128, 182, { f: F(24, 800), a: "center", c: "#334155" }); tex.needsUpdate = true; } };
  D.face(o.min ?? 0, o.max ?? 10, o.unit || "бар", o.red); D.set(o.min ?? 0); return D;
}
// Бөмбөлөг хавхлага (хоолой x тэнхлэгийн дагуу): {g, set(нээлт 0..1)}
function ballValve(X, r, color = "#b91c1c") {
  const g = new T.Group(), brass = X.mat("#c9a227", { m: 0.8, r: 0.3 });
  const b = X.sphere(r * 1.5, brass, { seg: 18 }); g.add(b);
  // хоёр талын зургаан талт холбоос (X.cyl-ийн суурь y=0 тул z тэнхлэгээр эргүүлсний дараа −x тийш сунана)
  for (const s of [-1, 1]) { const h = X.cyl(r * 1.35, r * 1.35, r * 1.1, brass, { seg: 6 }); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; h.position.x = s * r * 1.05; g.add(h); }
  const st = X.cyl(r * 0.3, r * 0.3, r * 1.2, X.mat("#9ca3af", { m: 0.8 }), { seg: 10 }); st.position.y = r * 1.3; g.add(st);
  const lv = new T.Group(); lv.position.y = r * 2.45; g.add(lv);
  const arm = X.box(r * 5.2, r * 0.32, r * 0.7, X.mat(color, { r: 0.5 })); arm.position.set(r * 2.2, -r * 0.16, 0); lv.add(arm);
  return { g, lever: lv, set(o) { lv.rotation.y = (1 - clamp(o, 0, 1)) * Math.PI / 2; } };
}
// Хоолойн шугам (цэгүүдээр, тойруу булантай) — X.tube-ийн өөр хувилбар: шулуун + нумтай CurvePath
function pathCurve(pts, rad = 0.3) {
  const cp = new T.CurvePath(), V = pts.map((p) => new T.Vector3(p[0], p[1], p[2]));
  let cur = V[0].clone();
  for (let i = 1; i < V.length; i++) {
    const a = V[i - 1], b = V[i], c = V[i + 1];
    if (!c) { cp.add(new T.LineCurve3(cur, b.clone())); break; }
    const d1 = b.clone().sub(a), d2 = c.clone().sub(b), l1 = d1.length(), l2 = d2.length(), rr2 = Math.min(rad, l1 / 2, l2 / 2);
    const p1 = b.clone().sub(d1.multiplyScalar(rr2 / l1)), p2 = b.clone().add(d2.multiplyScalar(rr2 / l2));
    cp.add(new T.LineCurve3(cur, p1)); cp.add(new T.QuadraticBezierCurve3(p1, b.clone(), p2)); cur = p2;
  }
  return cp;
}

/* ======================= hammer — гидравлик цохилт ба гидростатик туршилт ======================= */
const LAWS = { lin: { n: "Шугаман (E_m = 1)", Em: 1 }, gate: { n: "Хаалт хавхлага — сүүлдээ огцом (E_m = 0.5)", Em: 0.5 }, opt: { n: "Эхэндээ хурдан, сүүлдээ удаан (E_m = 3)", Em: 3 } };
const LEAKS = { "0": { n: "Алдагдалгүй", d: 0 }, "0.1": { n: "Нүх Ø0.1 мм (дусал)", d: 0.1e-3 }, "0.3": { n: "Нүх Ø0.3 мм", d: 0.3e-3 }, "1": { n: "Нүх Ø1 мм (ус гоожих)", d: 1e-3 } };
function HAMMER(X) {
  const p = X.p, K = keeper();
  const steelM = X.mat("#94a3b8", { m: 0.7, r: 0.32 }), darkM = X.mat("#334155", { m: 0.45, r: 0.45 }), blueM = X.mat("#1d4ed8", { m: 0.35, r: 0.4 });
  /* ---------- даралтат сав ---------- */
  const RX = -6.65, RZ = -1.9, RR = 0.78, RH = 3.3;
  const resG = new T.Group(); X.add(resG, RX, 0, RZ);
  resG.add(X.cyl(RR * 0.95, RR * 0.95, 0.32, darkM));
  const shell = X.cyl(RR, RR, RH, blueM, { seg: 36 }); shell.position.y = 0.3; resG.add(shell);
  const dome = X.sphere(RR, blueM, { seg: 28 }); dome.scale.y = 0.42; dome.position.y = 0.3 + RH; resG.add(dome);
  const sgM = own(X, "#e0f2fe", { op: 0.35, r: 0.05 }), swM = own(X, "#2563eb", { op: 0.85, r: 0.2 });
  const sight = X.cyl(0.07, 0.07, RH - 0.5, sgM, { seg: 12 }); sight.position.set(0, 0.55, RR + 0.1); resG.add(sight);
  const sightW = X.cyl(0.055, 0.055, 1, swM, { seg: 12 }); sightW.position.set(0, 0.56, RR + 0.1); resG.add(sightW);
  const rg = dial(X, K, { r: 0.3, min: 0, max: 10, unit: "бар" }); rg.g.position.set(0, 0.3 + RH + 0.55, 0.15); rg.g.rotation.x = -0.25; resG.add(rg.g);
  const rgStem = X.cyl(0.04, 0.04, 0.45, steelM); rgStem.position.set(0, 0.3 + RH + 0.1, 0); resG.add(rgStem);
  X.tag(resG, "Даралтат сав — хийн дэрээр тогтмол H₀ толгой үүсгэнэ (түвшний шил, манометртэй)");
  /* ---------- ороомог хоолой ---------- */
  const PY = 0.55, rows = [-1.9, -0.45, 1.0], xa = -4.9, xb = 5.0;
  const P0 = [RX + RR, PY, rows[0]];
  const ptsPath = [P0, [xb, PY, rows[0]], [xb + 0.75, PY, (rows[0] + rows[1]) / 2], [xb, PY, rows[1]], [xa, PY, rows[1]], [xa - 0.75, PY, (rows[1] + rows[2]) / 2], [xa, PY, rows[2]], [5.15, PY, rows[2]]];
  const curve = pathCurve(ptsPath, 0.72), NS = 420, NR = 10, PR = 0.1;
  const tgeo = K.k(new T.TubeGeometry(curve, NS, PR, NR, false));
  const tpos = tgeo.attributes.position, nTV = tpos.count, tcol = new Float32Array(nTV * 3); tgeo.setAttribute("color", new T.BufferAttribute(tcol, 3));
  const tBase = new Float32Array(nTV * 3), tNorm = new Float32Array(nTV * 3), tU = new Float32Array(nTV);
  { const ctr = new T.Vector3(); for (let j = 0; j <= NS; j++) { curve.getPointAt(j / NS, ctr); for (let k = 0; k <= NR; k++) { const i = j * (NR + 1) + k; tBase[i * 3] = ctr.x; tBase[i * 3 + 1] = ctr.y; tBase[i * 3 + 2] = ctr.z;
    tNorm[i * 3] = (tpos.getX(i) - ctr.x) / PR; tNorm[i * 3 + 1] = (tpos.getY(i) - ctr.y) / PR; tNorm[i * 3 + 2] = (tpos.getZ(i) - ctr.z) / PR; tU[i] = j / NS; } } }
  const tubeM = K.k(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.35 }));
  const tube = X.add(new T.Mesh(tgeo, tubeM), 0, 0, 0); tube.frustumCulled = false;
  X.tag(tube, "Туршилтын шугам (ороомог): өнгө — даралтын хэлбэлзэл (улаан — өсөлт, цэнхэр — уналт, цагаан — уурын хөндий)");
  for (const x of [-3.6, -1.2, 1.2, 3.6]) for (const z of rows) { X.add(X.box(0.16, PY - PR, 0.34, darkM), x, 0, z); }
  /* ---------- хавхлага, мэдрэгч, агаарын сав, урсгах сав ---------- */
  const VX = 5.55, VZ = rows[2];
  const valve = ballValve(X, 0.1); X.add(valve.g, VX, PY, VZ); X.tag(valve.g, "Хаах бөмбөлөг хавхлага (пневмо жолоодлоготой, хаах хугацаа t_c)");
  X.add(X.tube([[VX + 0.2, PY, VZ], [6.45, PY, VZ], [6.75, PY - 0.08, VZ], [6.85, 0.3, VZ]], 0.08, X.mat("#7b8794", { m: 0.6, r: 0.35 }), { seg: 24 }), 0, 0, 0);
  const drain = X.add(X.box(1.1, 0.5, 1.1, own(X, "#cbd5e1", { op: 0.45, r: 0.1 })), 6.85, 0, VZ); X.tag(drain, "Урсгах сав (атмосферийн даралт)");
  const drainW = X.add(X.box(1.0, 1, 1.0, own(X, "#3b82f6", { op: 0.6, r: 0.15 })), 6.85, 0.02, VZ); drainW.scale.y = 0.25;
  const TX = 4.85, tr = X.add(X.cyl(0.07, 0.07, 0.42, steelM), TX, PY, VZ); X.tag(tr, "Даралтын мэдрэгч (пьезорезистор, 0…40 бар, 2 кГц) ба манометр");
  const vg = dial(X, K, { r: 0.34, min: 0, max: 25, unit: "бар" }); vg.g.position.set(TX, PY + 0.42 + 0.4, VZ + 0.05); X.add(vg.g, TX, PY + 0.8, VZ + 0.05);
  const vesG = new T.Group(); X.add(vesG, 4.15, 0, VZ);
  const vesShell = X.cyl(0.34, 0.34, 1.5, own(X, "#e0f2fe", { op: 0.3, r: 0.05 }), { seg: 24 }); vesShell.position.y = PY + 0.55; vesG.add(vesShell);
  const vesW = X.cyl(0.31, 0.31, 1, own(X, "#2563eb", { op: 0.7, r: 0.2 }), { seg: 24 }); vesW.position.y = PY + 0.56; vesG.add(vesW);
  const vesCap = X.sphere(0.34, X.mat("#64748b", { m: 0.6, r: 0.35 }), { seg: 18 }); vesCap.scale.y = 0.4; vesCap.position.y = PY + 2.05; vesG.add(vesCap);
  const vesNeck = X.cyl(0.06, 0.06, 0.5, steelM); vesNeck.position.y = PY + 0.05; vesG.add(vesNeck);
  X.tag(vesG, "Агаарын сав (хийн дэр, p·V¹·² = const) — даралтын огцом өсөлтийг шингээнэ");
  /* ---------- гидростатик туршилтын насос ---------- */
  const hpG = new T.Group(); X.add(hpG, -4.6, 0, 2.55);
  hpG.add(X.rbox(1.4, 0.75, 0.8, 0.06, X.mat("#dc2626", { r: 0.45 })));
  const hpCyl = X.cyl(0.14, 0.14, 0.9, steelM); hpCyl.rotation.z = Math.PI / 2; hpCyl.position.set(-0.45, 0.95, 0); hpG.add(hpCyl);
  const hpMot = X.cyl(0.26, 0.26, 0.55, X.mat("#1f2937", { m: 0.3 })); hpMot.rotation.z = Math.PI / 2; hpMot.position.set(0.4, 0.98, 0); hpG.add(hpMot);
  const hpRod = X.cyl(0.04, 0.04, 0.5, steelM); hpRod.rotation.z = Math.PI / 2; hpRod.position.set(-0.45, 0.95, 0.18); hpG.add(hpRod);
  const tg = dial(X, K, { r: 0.36, min: 0, max: 40, unit: "бар", red: 24 }); tg.g.position.set(0.2, 1.65, 0.1); hpG.add(tg.g);
  const tgStem = X.cyl(0.04, 0.04, 0.5, steelM); tgStem.position.set(0.2, 0.75, 0); hpG.add(tgStem);
  X.tag(hpG, "Цахилгаан туршилтын насос (0.5 л/с, 40 бар) ба нарийвчлалын манометр (0.6 анги)");
  const hose = X.add(X.tube([[-4.0, 0.3, 2.55], [-3.6, 0.15, 2.0], [-4.3, 0.1, 1.4], [-4.75, 0.35, 1.0], [-4.9, PY - 0.12, rows[2]]], 0.05, X.mat("#111827", { r: 0.6 })), 0, 0, 0);
  const capA = X.add(X.cyl(0.14, 0.14, 0.12, X.mat("#f59e0b", { m: 0.4 }), { seg: 16 }), 0, 0, 0); capA.rotation.z = Math.PI / 2; capA.position.set(VX + 0.3, PY, VZ);
  /* ---------- дэлгэц ---------- */
  const mon = X.monitor({ w: 5.0, h: 2.5 }); X.add(mon.g, 1.6, 0, -3.05); X.tag(mon.g, "Хэмжилтийн дэлгэц: хавхлага дахь даралт p(t), шугамын дагуух даралтын бүрхүүл");
  const lbV = X.label("", [VX, PY + 1.25, VZ + 0.2], { cls: "hot" }), lbR = X.label("", [RX, 4.55, RZ]), lbVes = X.label("Агаарын сав", [4.15, PY + 2.4, VZ]), lbT = X.label("", [-4.6, 2.3, 2.55]);

  /* ======= тооцоо ======= */
  let S = null, play = false, at = 0, done = false, chartT = 0;
  // Гидростатик туршилтын төлөв
  const HT = { ph: "idle", W: 0, p: 0, t: 0, tS: null, t0: 0, pStart: 0, Wstart: 0, W0: 0, dV: 0, log: [], plog: [], queue: false, lastLog: 0 };
  const pipe = () => { const m = pm(p.mat), D = +p.D / 1000, e = +p.e / 1000; return { m, D, e, A: Math.PI * D * D / 4, L: +p.L, a: waveSpeed(m, D, e) }; };
  function solve() {
    const P = pipe(), { m, D, A, L, a } = P, H0 = +p.H0, tc = Math.max(0.02, +p.tc), Em = (LAWS[p.law] || LAWS.lin).Em;
    let v0 = +p.v0; const nu = nuW(15), f = swamee(m.eps, D, Math.max(1, v0 * D / nu));
    const vmax = Math.sqrt(2 * G * Math.max(0.5, H0 - 1.5) / (1 + f * L / D)), lim = v0 > vmax; if (lim) v0 = vmax;
    const Q0 = v0 * A, T2 = 2 * L / a, Tend = tc + Math.max(8 * T2, 4);
    const N = clamp(Math.floor(8000 * L / (a * Tend)), 8, 40), dx = L / N, dt = dx / a, B = a / (G * A), Rf = f * dx / (2 * G * D * A * A);
    const steps = Math.min(12000, Math.ceil(Tend / dt)), Hv = pvap(15) * 1000 / (RHO * G) - HATM;
    let H = new Float64Array(N + 1), Qu = new Float64Array(N + 1), Qd = new Float64Array(N + 1), Vc = new Float64Array(N + 1);
    let nH = new Float64Array(N + 1), nQu = new Float64Array(N + 1), nQd = new Float64Array(N + 1);
    for (let i = 0; i <= N; i++) { H[i] = H0 - i * Rf * Q0 * Q0 - (i ? 0 : 0); Qu[i] = Qd[i] = Q0; }
    const HN0 = H[N], Cv = Q0 / Math.sqrt(Math.max(HN0, 1e-6));
    const ves = !!p.ves, nP = 1.2; let Vg = ves ? +p.Vg / 1000 : 0; const Vtot = Vg * 2.2;
    const hist = new Float32Array((steps + 1) * (N + 1)), cav = new Uint8Array((steps + 1) * (N + 1)), pv = new Float32Array(steps + 1), vgT = new Float32Array(steps + 1);
    const env = { mx: new Float32Array(N + 1), mn: new Float32Array(N + 1) };
    for (let i = 0; i <= N; i++) { hist[i] = H[i]; env.mx[i] = env.mn[i] = H[i]; }
    pv[0] = HN0; vgT[0] = Vg; let Hmax = HN0, tMax = 0, Hmin = HN0, cavAny = false;
    const tau = (t) => t <= 0 ? 1 : t >= tc ? 0 : Math.pow(1 - t / tc, Em);
    for (let n = 1; n <= steps; n++) {
      const t = n * dt, tv = tau(t);
      // дээд сав
      { const QB = Qu[1], Cm = H[1] - B * QB + Rf * QB * Math.abs(QB); nH[0] = H0; nQu[0] = nQd[0] = (H0 - Cm) / B; }
      for (let i = 1; i < N; i++) {
        const QA = Qd[i - 1], QB = Qu[i + 1], Cp = H[i - 1] + B * QA - Rf * QA * Math.abs(QA), Cm = H[i + 1] - B * QB + Rf * QB * Math.abs(QB);
        let h = (Cp + Cm) / 2, vc = 0;
        if (Vc[i] > 0 || h < Hv) {
          const qu = (Cp - Hv) / B, qd = (Hv - Cm) / B; vc = Vc[i] + 0.5 * ((qd - qu) + (Qd[i] - Qu[i])) * dt;
          if (vc > 0) { nH[i] = Hv; nQu[i] = qu; nQd[i] = qd; Vc[i] = vc; continue; }
          vc = 0; h = (Cp + Cm) / 2;
          if (h < Hv) { Vc[i] = 0; nH[i] = Hv; nQu[i] = qu; nQd[i] = qd; continue; } // хөндий хаагдсан агшинд H ≥ H_v
        }
        Vc[i] = 0; nH[i] = h; nQu[i] = nQd[i] = (Cp - Cm) / (2 * B);
      }
      // хавхлага (+ агаарын сав)
      { const QA = Qd[N - 1], Cp = H[N - 1] + B * QA - Rf * QA * Math.abs(QA), Hold = H[N];
        const Cg = ves && Vg < Vtot - 1e-6 ? Vg / (nP * Math.max(0.5, Hold + HATM)) : 0;
        const a2 = 1 / B + Cg / dt, b2 = tv * Cv, c2 = -(Cp / B + Cg * Hold / dt);
        let h; if (c2 < 0) { const y = (-b2 + Math.sqrt(b2 * b2 - 4 * a2 * c2)) / (2 * a2); h = y * y; } else h = -c2 / a2;
        if (Vc[N] > 0 || h < Hv) { const qu = (Cp - Hv) / B, vc = Vc[N] + 0.5 * ((0 - qu) + (Qd[N] - Qu[N])) * dt;
          if (vc > 0) { Vc[N] = vc; nH[N] = Hv; nQu[N] = qu; nQd[N] = 0; } else { Vc[N] = 0; nH[N] = Math.max(h, Hv); nQu[N] = nQd[N] = (Cp - nH[N]) / B; } }
        else { nH[N] = h; nQu[N] = (Cp - h) / B; nQd[N] = tv * Cv * Math.sqrt(Math.max(h, 0)); }
        if (Cg > 0) { Vg = clamp(Vg - Cg * (nH[N] - Hold), 1e-6, Vtot); }
      }
      let tmp = H; H = nH; nH = tmp; tmp = Qu; Qu = nQu; nQu = tmp; tmp = Qd; Qd = nQd; nQd = tmp;
      const o = n * (N + 1);
      for (let i = 0; i <= N; i++) { hist[o + i] = H[i]; if (Vc[i] > 0) { cav[o + i] = 1; cavAny = true; } if (H[i] > env.mx[i]) env.mx[i] = H[i]; if (H[i] < env.mn[i]) env.mn[i] = H[i]; }
      pv[n] = H[N]; vgT[n] = Vg; if (H[N] > Hmax) { Hmax = H[N]; tMax = t; } for (let i = 0; i <= N; i++) if (H[i] < Hmin) Hmin = H[i];
    }
    const dHJ = a * v0 / G, dHM = tc > T2 ? 2 * L * v0 / (G * tc) : dHJ;
    // эхний долгионы оргил (t ≤ max(2L/a, t_c)) — Жуковский/Мишотой харьцуулна; дараагийн оргилууд уурын хөндий хаагдсанаас
    let H1 = HN0; const n1 = Math.min(steps, Math.ceil(Math.max(T2, tc) / dt) + 1); for (let n = 0; n <= n1; n++) if (pv[n] > H1) H1 = pv[n]; if (ves) H1 = Hmax; // агаарын сав: оргил нь савны массын хэлбэлзлээр хожуу үүснэ
    return { P, a, f, v0, lim, Q0, T2, Tend, N, dt, steps, hist, cav, pv, vgT, env, HN0, Hmax, tMax, H1, Hmin, cavAny, dHJ, dHM, Hv, H0, tc, Vg0: ves ? +p.Vg / 1000 : 0, Vtot, ves };
  }
  const bar = (h) => h * RHO * G / 1e5;
  /* ---------- дүрслэл ---------- */
  const cBase = [0, 0, 0], cHi = phex("#ef4444"), cLo = phex("#2563eb"), cCav = phex("#f8fafc");
  const nodeH = new Float32Array(41), nodeC = new Uint8Array(41), nodeS = new Float32Array(41);
  function paintTube(frame) {
    const st = S; let N = 0, sc = 1;
    if (p.test !== "hydro" && st) { N = st.N; sc = Math.max(st.dHJ, 1); const o = frame * (N + 1);
      for (let i = 0; i <= N; i++) { nodeH[i] = st.hist[o + i]; nodeS[i] = st.hist[i]; nodeC[i] = st.cav[o + i]; } }
    const bc = phex(pm(p.mat).col); cBase[0] = bc[0]; cBase[1] = bc[1]; cBase[2] = bc[2];
    const hyd = p.test === "hydro", hp = hyd ? clamp(HT.p / Math.max(1, 1.5 * +p.PN), 0, 1.2) : 0;
    const A = tpos.array;
    for (let i = 0; i < nTV; i++) {
      let dv = 0, cv = 0;
      if (hyd) dv = hp * 0.8;
      else if (N) { const u = tU[i] * N, k = Math.min(N - 1, Math.floor(u)), fr = u - k; dv = clamp(((nodeH[k] - nodeS[k]) * (1 - fr) + (nodeH[k + 1] - nodeS[k + 1]) * fr) / sc, -1, 1.4); cv = (nodeC[k] && fr < 0.5) || (nodeC[k + 1] && fr >= 0.5) ? 1 : 0; }
      let r, g, b; if (cv) { r = cCav[0]; g = cCav[1]; b = cCav[2]; } else if (dv >= 0) { const w = Math.min(1, dv); r = lerp(cBase[0], cHi[0], w); g = lerp(cBase[1], cHi[1], w); b = lerp(cBase[2], cHi[2], w); } else { const w = Math.min(1, -dv); r = lerp(cBase[0], cLo[0], w); g = lerp(cBase[1], cLo[1], w); b = lerp(cBase[2], cLo[2], w); }
      tcol[i * 3] = r; tcol[i * 3 + 1] = g; tcol[i * 3 + 2] = b;
      const rad = PR * (1 + 0.32 * clamp(dv, -0.6, 1.2));
      A[i * 3] = tBase[i * 3] + tNorm[i * 3] * rad; A[i * 3 + 1] = tBase[i * 3 + 1] + tNorm[i * 3 + 1] * rad; A[i * 3 + 2] = tBase[i * 3 + 2] + tNorm[i * 3 + 2] * rad;
    }
    tgeo.attributes.color.needsUpdate = true; tpos.needsUpdate = true;
  }
  const W = mon.W, Hh = mon.H;
  function drawMon(frame) {
    const c = mon.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, Hh);
    if (p.test === "hydro") {
      const q = HQ, stp = q.stp, ph = { idle: "бэлэн", pump: "даралт өгч байна…", ready: "STP — барихад бэлэн", hold: "30 мин барьж байна…", done: "дууссан" }[HT.ph] || "";
      txt(c, `Гидростатик туршилт · ${pm(p.mat).s || pm(p.mat).n} DN${p.D} · L = ${p.L} м · V = ${nf(q.V, 0)} л · STP = ${nf(stp, 1)} бар · ${ph}`, 18, 28, { f: F(22, 800), c: "#e2e8f0" });
      const wMax = Math.max(q.dV * 1.3, HT.W * 1.1, 0.01), ideal = [[0, 0], [q.dV / 1.2, stp]];
      txt(c, "Даралт өгөх: p – ΔV", 24, 66, { f: F(20, 800), c: "#93c5fd" });
      gplot(c, 8, 80, 500, Hh - 88, [{ pts: ideal, c: "#94a3b8", w: 2, dash: [7, 5] }, { pts: HT.plog, c: "#38bdf8", w: 3 }], { xr: [0, wMax], yr: [0, stp * 1.15], xl: "шахсан ус ΔV, л", yl: "p, бар", fs: 18, nx: 4,
        lines: [{ x: q.dV, n: "ΔV_max", c: "#f59e0b" }, { y: stp, n: "STP", c: "#f59e0b", left: true }] });
      txt(c, "Барих: p – t", 534, 66, { f: F(20, 800), c: "#93c5fd" });
      gplot(c, 520, 80, 496, Hh - 88, [{ pts: HT.log, c: "#7dffb2", w: 3 }], { xr: [0, 30], yr: [Math.max(0, stp - 3), stp + 0.5], xl: "t, мин", fs: 18, l: 52, nx: 6,
        lines: [{ y: stp - 0.2, n: "STP − 0.2 бар", c: "#f43f5e", below: true }] });
      mon.refresh(); return;
    }
    const st = S; if (!st) return;
    const tNow = frame * st.dt, nPts = Math.min(frame + 1, st.steps + 1), stride = Math.max(1, Math.floor(st.steps / 500)), pts = [];
    for (let n = 0; n < nPts; n += stride) pts.push([n * st.dt, bar(st.pv[n])]); pts.push([tNow, bar(st.pv[Math.min(frame, st.steps)])]);
    const pJ = bar(st.HN0 + st.dHJ), yb = Math.max(bar(st.Hmax), pJ) * 1.1 + 0.5, ya = Math.min(bar(st.Hmin), bar(st.Hv)) - 0.5;
    txt(c, `Хавхлага дээрх даралт p(t) · t = ${nf(tNow, 2)} / ${nf(st.Tend, 1)} с`, 18, 28, { f: F(23, 800), c: "#e2e8f0" });
    gplot(c, 8, 50, 610, Hh - 58, [{ pts, c: "#f43f5e", w: 3 }], { xr: [0, st.Tend], yr: [ya, yb], xl: "t, с", yl: "p, бар", fs: 19,
      lines: [{ y: pJ, n: "Жуковский", c: "#f59e0b" }, { y: bar(st.Hv), n: "уурших", c: "#94a3b8", below: true, left: true }, { y: 1.2 * +p.PN, n: "1.2·PN", c: "#a78bfa", left: true }] });
    const N = st.N, o = Math.min(frame, st.steps) * (N + 1), cur = [], mx = [], mn = [];
    for (let i = 0; i <= N; i++) { const x = i / N * st.P.L; cur.push([x, bar(st.hist[o + i])]); mx.push([x, bar(st.env.mx[i])]); mn.push([x, bar(st.env.mn[i])]); }
    txt(c, "Шугамын дагуух p (бүрхүүл)", 1010, 28, { f: F(22, 800), c: "#e2e8f0", a: "right" });
    gplot(c, 630, 50, 390, Hh - 58, [{ pts: mx, c: "#f97316", w: 2, dash: [6, 4] }, { pts: mn, c: "#60a5fa", w: 2, dash: [6, 4] }, { pts: cur, c: "#f8fafc", w: 3 }], { xr: [0, st.P.L], yr: [ya, yb], xl: "x, м", fs: 18, l: 46, nx: 3 });
    mon.refresh();
  }
  function setLabels(frame) {
    const m = pm(p.mat);
    if (p.test === "hydro") { setL(lbV, `Хаалттай · таглаа`); setL(lbT, `p = ${nf(HT.p, 2)} бар (STP ${nf(1.5 * +p.PN, 1)})`); setL(lbR, "Сав тусгаарлагдсан"); return; }
    const st = S; if (!st) return; const n = Math.min(frame, st.steps), tv = n * st.dt;
    setL(lbV, `p = ${nf(bar(st.pv[n]), 2)} бар · τ = ${nf(tv <= 0 ? 1 : tv >= st.tc ? 0 : Math.pow(1 - tv / st.tc, (LAWS[p.law] || LAWS.lin).Em), 2)}`);
    setL(lbR, `H₀ = ${nf(+p.H0, 0)} м (${nf(bar(+p.H0), 2)} бар)`); setL(lbT, "Туршилтын насос (сул)");
  }
  function place(frame) {
    const st = S, hyd = p.test === "hydro";
    const n = st ? Math.min(frame, st.steps) : 0, tv = n * (st ? st.dt : 0);
    const open = hyd ? 0 : (!st || !play && !done ? 1 : (tv <= 0 ? 1 : tv >= st.tc ? 0 : Math.pow(1 - tv / st.tc, (LAWS[p.law] || LAWS.lin).Em)));
    valve.set(open); capA.visible = hyd; hose.visible = hpG.visible = hyd; lbT.show(hyd);
    vesG.visible = !!p.ves && !hyd; lbVes.show(!!p.ves && !hyd);
    if (st && st.ves) { const fr = clamp(1 - st.vgT[n] / st.Vtot, 0.02, 0.98); vesW.scale.y = 1.46 * fr; }
    const pg = hyd ? HT.p : st ? bar(st.pv[n]) : 0; vg.set(pg); tg.set(HT.p); rg.set(bar(+p.H0));
    const lvl = clamp(+p.H0 / 90, 0.15, 0.95); sightW.scale.y = (RH - 0.55) * lvl;
    drainW.scale.y = clamp(0.12 + (st && (play || done) ? 0.25 * Math.min(1, tv / Math.max(st.tc, 0.1)) : 0), 0.05, 0.45);
    paintTube(st ? n : 0); setLabels(n);
  }
  function chartAll(full) {
    if (p.test === "hydro") { X.plotSet(0, HT.log.map((q) => [+q[0].toFixed(2), +q[1].toFixed(3)])); return; }
    const st = S; if (!st) return; const lim = full ? st.steps : Math.min(st.steps, Math.floor(at / st.dt)), stride = Math.max(1, Math.ceil(st.steps / 580)), pts = [];
    for (let n = 0; n <= lim; n += stride) pts.push([+(n * st.dt).toFixed(4), +bar(st.pv[n]).toFixed(3)]);
    X.plotSet(0, pts);
  }
  function cfgChart() {
    if (p.test === "hydro") { const stp = 1.5 * +p.PN; X.chartCfg({ x: "Хугацаа t, мин", y: "Даралт p, бар", type: "line", xr: [0, 30], yr: undefined, series: [{ n: "p (туршилтын манометр)", c: "#2563eb" }], lines: [{ y: stp, n: "STP = 1.5·PN", c: "#f59e0b" }, { y: stp - 0.2, n: "STP − 0.2 бар", c: "#e11d48" }] }); }
    else { const st = S; X.chartCfg({ x: "Хугацаа t, с", y: "Хавхлага дахь даралт p, бар", type: "line", xr: st ? [0, +st.Tend.toFixed(2)] : undefined, yr: undefined,
      series: [{ n: "p(t) MOC", c: "#e11d48" }], lines: st ? [{ y: +bar(st.HN0 + st.dHJ).toFixed(2), n: "Жуковский", c: "#f59e0b" }, { y: +bar(st.HN0).toFixed(2), n: "тогтвортой", c: "#64748b" }, { y: 1.2 * +p.PN, n: "1.2·PN", c: "#7c3aed" }] : [] }); }
  }
  function recompute() { HQ = htParams(); S = solve(); play = false; done = false; at = 0; cfgChart(); X.plotClear(); place(0); drawMon(0); }
  /* ---------- гидростатик туршилт ---------- */
  const QP = 0.5; // туршилтын насосны бүтээмж, л/с
  function htParams() {
    const P = pipe(), V = P.A * P.L * 1000, cr = p.mat === "pe" ? 0.12 : p.mat === "pvc" ? 0.04 : 0;
    const wall = P.D * (1 - P.m.nu * P.m.nu) / (P.m.E * P.e), Cw0 = V * 1e5 * (1 / KW + wall);
    const air = +p.air / 100 * V, pa0 = PATM / 100, stp = 1.5 * +p.PN;
    return { P, V, cr, Cw0, wall, air, pa0, stp, dV: 1.2 * V * stp * 1e5 * (1 / KW + wall) };
  }
  let HQ = null;
  const crT = () => (HT.ph === "ready" || HT.ph === "hold" || HT.ph === "done") && HT.tS != null ? HT.t - HT.tS : 0;
  // W — шахсан эзэлхүүн (л) → p (бар, илүүдэл): C_w·p + V_a·(1 − p_a0/(p + p_a0)) = W; мөлхөлт E_eff = E/(1 + c·ln(1 + t/300 с))
  function htPress(W, tcr) {
    const q = HQ, creep = q.cr ? 1 + q.cr * Math.log(1 + Math.max(0, tcr) / 300) : 1, Cw = q.V * 1e5 * (1 / KW + q.wall * creep);
    let pp = clamp(HT.p, 0, 80);
    for (let k = 0; k < 40; k++) { const f = Cw * pp + q.air * (1 - q.pa0 / (pp + q.pa0)) - W, df = Cw + q.air * q.pa0 / Math.pow(pp + q.pa0, 2), np = clamp(pp - f / df, 0, 90); if (Math.abs(np - pp) < 1e-8) { pp = np; break; } pp = np; }
    return pp;
  }
  function htAdvance(dts) {
    const q = HQ, lk = (LEAKS[p.leak] || LEAKS["0"]).d, Al = Math.PI * lk * lk / 4;
    let rem = dts, guard = 0;
    while (rem > 1e-9 && guard++ < 3000) {
      const Ql = HT.p > 0 ? 0.62 * Al * Math.sqrt(2 * HT.p * 1e5 / RHO) * 1000 : 0, Qp = HT.ph === "pump" ? QP : 0;
      const C = q.Cw0 + q.air * q.pa0 / Math.pow(HT.p + q.pa0, 2), h = Math.min(rem, Math.max(2e-4, 0.03 * C / Math.max(Qp + Ql, 1e-9)));
      HT.W = Math.max(0, HT.W + (Qp - Ql) * h); HT.t += h; rem -= h; HT.p = htPress(HT.W, crT());
      if (HT.ph === "pump") { const lp = HT.plog[HT.plog.length - 1]; if (!lp || HT.p - lp[1] > q.stp / 60) HT.plog.push([HT.W, HT.p]);
        if (HT.p >= q.stp) reach(); }
    }
  }
  function reach() {
    const q = HQ; HT.ph = "ready"; HT.tS = HT.t; HT.W0 = HT.W; HT.dV = q.dV; HT.plog.push([HT.W, HT.p]);
    X.note(`STP = ${nf(q.stp, 1)} бар хүрэв: шахсан ус ΔV = ${nf(HT.W, 2)} л, ΔV_max = ${nf(q.dV, 2)} л${HT.W > q.dV ? " — илүү их: шугамд агаар үлдсэн!" : " ✔"}`, HT.W > q.dV); X.step(5);
    if (HT.queue) { HT.queue = false; startHold(); }
  }
  function startHold() { HT.ph = "hold"; HT.t0 = HT.t; HT.pStart = HT.p; HT.Wstart = HT.W; HT.log = [[0, HT.p]]; HT.lastLog = 0; X.step(6); cfgChart(); chartAll(); }
  function htReset() { Object.assign(HT, { ph: "idle", W: 0, p: 0, t: 0, tS: null, t0: 0, pStart: 0, Wstart: 0, W0: 0, dV: 0, log: [], plog: [], queue: false, lastLog: 0 }); }
  function htFinish() {
    HT.ph = "done"; const q = HQ, dp = HT.pStart - HT.p, crOnly = q.cr ? HT.pStart - htPress(HT.Wstart, HT.t0 - HT.tS + 1800) : 0, net = dp - crOnly, okP = net <= 0.2, airBad = HT.W0 > HT.dV, m = pm(p.mat);
    X.row(["Гидро 1.5×PN", `${m.s || m.n} DN${p.D} · ${p.L} м`, "—", "барих 30 мин", `STP ${nf(q.stp, 1)}`, `уналт ${nf(dp, 3)}${q.cr ? ` (мөлх. ${nf(crOnly, 3)})` : ""}`, "—", `ΔV ${nf(HT.W0, 2)} / ${nf(HT.dV, 2)} л`, okP && !airBad ? "Тэнцсэн" : airBad && !okP ? "Алдагдал + агаар" : airBad ? "Агаар үлдсэн" : "Алдагдалтай"]);
    X.result(`Гидростатик туршилт (STP = 1.5·PN = <b>${nf(q.stp, 1)} бар</b>, 30 мин): даралтын уналт <b>${nf(dp, 3)} бар</b>${q.cr ? ` (үүнээс хуванцар хоолойн мөлхөлтөөр хүлээгдэх ${nf(crOnly, 3)} бар)` : ""} — ${okP ? "зөвшөөрөгдөх 0.2 бар-аас бага ✔" : "<b>0.2 бар-аас их — алдагдал байна</b> ✘"}. ` +
      `Даралт өгөхөд шахсан ус ΔV = ${nf(HT.W0, 2)} л; EN 805: ΔV_max = 1.2·V·Δp·(1/E_w + D/(e·E_R)) = ${nf(HT.dV, 2)} л — ${airBad ? "<b>их байна: шугамд агаар үлдсэн</b> (өндөр цэгүүдээс агаар гаргаад давтана)" : "агааргүй ✔"}. Дүгнэлт: <b>${okP && !airBad ? "шугам туршилтад тэнцсэн" : "тэнцээгүй — шалтгааныг арилгаад давтана"}</b>.`);
  }

  const I = {
    title: "Гидравлик цохилт: хавхлага хаах хугацаа, долгионы хурд, хамгаалалт; шугамын гидростатик туршилт",
    goal: "Даралтат савнаас хаах хавхлага хүртэлх шугамд хавхлагыг хаахад үүсэх даралтын долгионыг <b>характеристикийн аргаар (MOC)</b> тооцоолж, хавхлага дээрх даралтын оргилыг <b>Жуковскийн</b> Δp = ρ·a·Δv томьёотой харьцуулна; хоолойн материал, ханын зузаанаас долгионы хурд a хэрхэн хамаарахыг, хаах хугацаа t_c ба 2L/a-ийн харьцаа, хаалтын хууль, <b>агаарын сав</b>-ны нөлөөг судална. Мөн шугамыг <b>1.5×PN</b> даралтаар гидростатик туршиж, шахсан эзэлхүүн ба 30 минутын даралтын уналтаар алдагдал, агаарыг илрүүлнэ.",
    kit: ["Даралтат сав (хийн дэртэй, 0…10 бар, түвшний шил)", "Туршилтын ороомог шугам (ган, уян ширэм, ПВХ, ПЭ100, зэс; DN50…300)", "Пневмо жолоодлоготой бөмбөлөг хавхлага (хаах хугацаа 0.05…20 с)",
      "Даралтын мэдрэгч 0…40 бар, 2 кГц өгөгдөл цуглуулагч", "Агаарын сав (хийн дэр 10…500 л)", "Цахилгаан туршилтын насос 0.5 л/с, 40 бар", "Нарийвчлалын манометр (0.6 анги), шахсан усны тоолуур", "Хамгаалалтын нүдний шил, бээлий"],
    theory: `<p><b>Долгионы хурд</b> (Кортевег–Жуковский): a = √(K/ρ) / √(1 + K·D·c₁/(E·e)), K = 2.19 ГПа, c₁ = 1 − ν² (бүрэн бэхлэгдсэн шугам). Ган DN150 (e = 5 мм) ≈ 1300 м/с, ПВХ ≈ 400 м/с, ПЭ100 SDR11 ≈ 300 м/с.</p>
      <p><b>Жуковский</b>: Δp = ρ·a·Δv, ΔH = a·Δv/g — хаах хугацаа t_c ≤ 2L/a (огцом хаалт) үед. <b>Удаан хаалт</b> t_c &gt; 2L/a: ΔH ≈ 2·L·v₀/(g·t_c) (Мишо).</p>
      <p><b>Характеристикийн арга (MOC)</b>: C⁺: H_P = C_P − B·Q_P, C⁻: H_P = C_M + B·Q_P; B = a/(gA), R = fΔx/(2gDA²), Δt = Δx/a. Хавхлага: Q = τ·C_v·√H, τ = (1 − t/t_c)<sup>E_m</sup>. H &lt; H_v (уурших) үед <b>уурын хөндий</b> (DVCM) үүсч, хаагдахдаа нэмэлт оргил өгнө. Үрэлт — тогтвортой төлөвийн f (Свами–Жайн); тогтворгүй үрэлтийг тооцоогүй тул унтралт бодитоос бага.</p>
      <p><b>Агаарын сав</b>: хийн хэсэг p·Vⁿ = const (n = 1.2), хавхлагын өмнө холбогдож хаалтын үеийн урсгалыг шингээнэ. Хамгаалалтын бусад арга: хаах хугацааг уртасгах (t_c ≫ 2L/a), 2 шатлалт хаалт, даралт сулруулах хавхлага.</p>
      <p><b>Гидростатик туршилт</b>: STP = 1.5·PN (EN 805: min(1.5·MDP; MDP + 5 бар)). Шахсан ус ΔV ≤ ΔV_max = 1.2·V·Δp·(1/E_w + D/(e·E_R)) — их бол агаар үлдсэн. Даралтын уналт 30 мин-д ≤ 0.2 бар; хуванцар (ПЭ, ПВХ) хоолойд мөлхөлтөөр уналт гарах тул түүнийг хасаж үнэлнэ. УБ-д p_atm ≈ ${nf(PATM, 1)} кПа.</p>`,
    safety: "Туршилтын даралтын үед таглаа, холбоосын тэнхлэгийн урд зогсохгүй; уян хоолойг бэхэлнэ. Даралт өгөхийн өмнө шугамын өндөр цэгүүдээс агаарыг бүрэн гаргана (шахагдсан агаар их энерги хуримтлуулна). Задлахын өмнө даралтыг бүрэн буулгана. Хавхлагыг огцом хаах туршилтыг зөвшөөрөгдөх даралт (1.2·PN)-аас хэтрүүлэхгүй — мэдрэгч, манометрийг хамгаалалтын хавхлагатай холбоно.",
    steps: ["Хоолойн материал, DN, ханын зузаан e-г сонгож долгионы хурд a ба 2L/a-г тодорхойл", "H₀ ба анхны хурд v₀-г тохируулж, хавхлагыг хаа", "t_c < 2L/a (огцом) хаалтын оргил даралтыг Жуковскийтэй харьцуул",
      "t_c > 2L/a (удаан хаалт), хаалтын хуулиудыг харьцуулж Мишогийн томьёотой тулга", "Агаарын савыг идэвхжүүлж хийн эзэлхүүний нөлөөг тогтоо", "Гидростатик туршилт: 1.5×PN хүртэл даралт өгч ΔV-г EN 805-ийн ΔV_max-тай харьцуул", "30 мин барьж даралтын уналтаар алдагдал/агаарыг үнэл"],
    params: [
      { k: "test", n: "Туршилт", opts: [["hammer", "Гидравлик цохилт (хавхлага хаах)"], ["hydro", "Гидростатик туршилт (1.5×PN)"]], v: "hammer" },
      { k: "mat", n: "Хоолойн материал", opts: Object.entries(PMAT).map(([k, m]) => [k, m.n]), v: "steel" },
      { k: "D", n: "Дотоод диаметр D", opts: [["50", "50 мм"], ["80", "80 мм"], ["100", "100 мм"], ["150", "150 мм"], ["200", "200 мм"], ["300", "300 мм"]], v: "150" },
      { k: "e", n: "Ханын зузаан e", u: "мм", min: 1.5, max: 30, step: 0.5, v: 5 },
      { k: "L", n: "Шугамын урт L", u: "м", min: 50, max: 2000, step: 10, v: 600 },
      { k: "H0", n: "Савны толгой H₀", u: "м", min: 10, max: 80, step: 1, v: 40 },
      { k: "v0", n: "Анхны хурд v₀", u: "м/с", min: 0.3, max: 3, step: 0.1, v: 1.5 },
      { k: "tc", n: "Хаах хугацаа t_c", u: "с", min: 0.05, max: 20, step: 0.05, v: 0.3 },
      { k: "law", n: "Хаалтын хууль", opts: Object.entries(LAWS).map(([k, l]) => [k, l.n]), v: "lin" },
      { k: "ves", n: "Агаарын сав (хавхлагын өмнө)", bool: true, v: false },
      { k: "Vg", n: "Агаарын савны хийн эзэлхүүн", u: "л", min: 10, max: 500, step: 10, v: 100 },
      { k: "PN", n: "Шугамын нэрлэсэн даралт PN", opts: [["6", "PN 6"], ["10", "PN 10"], ["16", "PN 16"], ["25", "PN 25"]], v: "16" },
      { k: "leak", n: "Гидротуршилт: алдагдал", opts: Object.entries(LEAKS).map(([k, l]) => [k, l.n]), v: "0" },
      { k: "air", n: "Гидротуршилт: үлдсэн агаар", opts: [["0", "Агааргүй"], ["0.2", "0.2 % (эзэлхүүний)"], ["1", "1 %"]], v: "0" },
    ],
    actions: [{ k: "close", n: "Хавхлагыг хаах (цохилт)", icon: "play", pri: true }, { k: "open", n: "Дахин нээх / даралт буулгах", icon: "reset" }, { k: "pump", n: "Даралт өгөх (STP хүртэл)", icon: "drop" }, { k: "hold", n: "30 минут барих", icon: "play" }],
    chart: { x: "Хугацаа t, с", y: "Хавхлага дахь даралт p, бар", type: "line", series: [{ n: "p(t) MOC", c: "#e11d48" }] },
    cols: ["Туршилт", "Хоолой", "a, м/с", "t_c ; 2L/a, с", "p_max, бар", "Δp₁ MOC ; онол (Ж/М), бар", "p_min, бар", "Хамгаалалт ; ΔV", "Дүгнэлт"],
    view: { pos: [0.2, 8.4, 14.6], target: [-0.1, 1.1, 0.3] },
    reset() { htReset(); recompute(); X.result(null); gaugeFaces(); },
    onParam(k, v) {
      if (k === "mat" || k === "D") X.setParam("e", +clamp(Math.round(pm(p.mat).e * (+p.D / 150) * 2) / 2, 1.5, 30).toFixed(1));
      if (k === "test" || ["leak", "air", "PN", "mat", "D", "e", "L"].includes(k) && p.test === "hydro" && HT.ph !== "idle") {
        if (k !== "test") X.note("Гидротуршилтын нөхцөл өөрчлөгдсөн — даралтыг буулгаж дахин эхлүүлнэ"); htReset(); }
      if (k === "PN" || k === "test") gaugeFaces();
      if (play) { play = false; done = false; at = 0; }
      recompute();
      if (k === "mat" || k === "D" || k === "e") X.step(0);
    },
    onAction(k) {
      if (k === "close") {
        if (p.test === "hydro") { X.setParam("test", "hammer"); I.onParam("test", "hammer"); X.note("Гидравлик цохилтын горимд шилжлээ"); }
        if (play) { X.note("Шилжилтийн процесс явж байна — дуусахыг хүлээнэ үү"); return; }
        recompute(); play = true; at = 0; X.step(1); return;
      }
      if (k === "open") {
        if (p.test === "hydro") { htReset(); X.note("Даралтыг буулгав"); cfgChart(); X.plotClear(); place(0); drawMon(0); return; }
        if (play) { at = S.Tend; play = false; done = true; const fr = S.steps; place(fr); drawMon(fr); chartAll(true); finish(); X.note("Шилжилтийн процессыг эцэс хүртэл тооцоолж бүртгэв — дахин дарж хавхлагыг нээнэ"); return; }
        play = false; done = false; at = 0; place(0); drawMon(0); X.note("Хавхлагыг нээж тогтвортой урсгал сэргээв (график сүүлийн туршилтыг хадгална)"); return;
      }
      if (k === "pump" || k === "hold") {
        if (p.test !== "hydro") { X.setParam("test", "hydro"); I.onParam("test", "hydro"); X.note("Гидростатик туршилтын горимд шилжлээ: шугам хоёр үзүүрээрээ таглагдсан"); }
        if (HT.ph === "hold") { X.note("Барих үе явж байна — 30 минут дуусахыг хүлээнэ үү"); return; }
        if (k === "pump") { if (HT.ph === "pump") return; if (HT.ph === "ready") { X.note("STP-д хүрсэн — «30 минут барих»-ыг дарна уу"); return; }
          htReset(); HT.ph = "pump"; cfgChart(); X.plotClear(); return; }
        if (HT.ph === "ready") { startHold(); return; }
        if (HT.ph === "pump") { HT.queue = true; X.note("STP хүрмэгц барих үе автоматаар эхэлнэ"); return; }
        htReset(); HT.ph = "pump"; HT.queue = true; cfgChart(); X.plotClear(); X.note("Эхлээд STP хүртэл даралт өгнө — дараа нь 30 минутын барих үе автоматаар эхэлнэ"); return;
      }
    },
    tick(dt) {
      if (p.test === "hydro") {
        if (HT.ph === "pump") { const q = HQ, Wst = q.Cw0 * q.stp + q.air * (1 - q.pa0 / (q.stp + q.pa0)); htAdvance(dt * Math.max(10, Wst / QP / 6)); hpRod.position.x = -0.45 + 0.1 * Math.sin(HT.t * 6); }
        else if (HT.ph === "hold") { htAdvance(dt * 150); const tm = Math.min(30, (HT.t - HT.t0) / 60);
          if (tm - HT.lastLog >= 0.5 || tm >= 30) { HT.lastLog = tm; HT.log.push([tm, HT.p]); chartAll(); } if (tm >= 30) htFinish(); }
        else if (HT.ph === "ready") htAdvance(dt);
        if ((chartT += dt) > 0.2) { chartT = 0; place(0); drawMon(0); }
        return;
      }
      if (!S || !play) return;
      const rate = clamp(S.T2, S.Tend / 10, S.Tend / 5); at += dt * rate; // 1 с-д нэг 2L/a, нийт 5…10 с
      if (at >= S.Tend) { at = S.Tend; play = false; done = true; }
      const fr = Math.min(S.steps, Math.floor(at / S.dt)); place(fr);
      if ((chartT += dt) > 0.12 || done) { chartT = 0; drawMon(fr); chartAll(done); }
      if (done) finish();
    },
    read() {
      if (p.test === "hydro") { const q = HQ; return [["Туршилтын даралт STP = 1.5·PN", nf(q.stp, 1), "бар"], ["Одоогийн даралт", nf(HT.p, 2), "бар"], ["Шугамын эзэлхүүн V", nf(q.V, 0), "л"], ["Шахсан ус ΔV", nf(HT.W, 2), "л"],
        ["ΔV_max (EN 805, STP хүртэл)", nf(q.dV, 2), "л"], ["Барьсан хугацаа", HT.ph === "hold" || HT.ph === "done" ? nf(Math.min(30, (HT.t - HT.t0) / 60), 1) : "—", "мин"], ["Даралтын уналт", HT.ph === "hold" || HT.ph === "done" ? nf(HT.pStart - HT.p, 3) : "—", "бар"]]; }
      const st = S; if (!st) return [];
      const n = Math.min(st.steps, Math.floor(at / st.dt)), tc = +p.tc;
      return [["Долгионы хурд a", nf(st.a, 0), "м/с"], ["Тусгалын хугацаа 2L/a", nf(st.T2, 3), "с"], ["Хаалт", tc <= st.T2 ? "огцом (t_c ≤ 2L/a)" : "удаан (t_c > 2L/a)"], ["Анхны хурд v₀ / Q₀", `${nf(st.v0, 2)} / ${nf(st.Q0 * 1000, 1)}`, "м/с · л/с"],
        ["Үрэлтийн коэфф. f", nf(st.f, 4)], ["Δp Жуковский ρ·a·v₀", nf(bar(st.dHJ), 2), "бар"], ["Δp Мишо 2Lv₀/(g·t_c)", tc > st.T2 ? nf(bar(st.dHM), 2) : "—", "бар"],
        ["p хавхлага (одоо)", nf(bar(st.pv[n]), 2), "бар"], ["Δp₁ эхний оргил (MOC)", n * st.dt >= Math.max(st.T2, st.tc) ? nf(bar(st.H1 - st.HN0), 2) : "—", "бар"], ["p_max (MOC)", done ? nf(bar(st.Hmax), 2) : "—", "бар"], ["p_min шугамд", done ? nf(bar(st.Hmin), 2) : "—", "бар"]];
    },
    busy: () => play || HT.ph === "pump" || HT.ph === "hold",
    snap: () => ({ done, at: +at.toFixed(3), ht: Object.assign({}, HT, { log: HT.log.slice(-80), plog: HT.plog.slice(-80), queue: false }) }),
    load(s) {
      if (!s) return; recompute();
      if (s.ht && typeof s.ht === "object") { htReset(); Object.assign(HT, s.ht, { log: Array.isArray(s.ht.log) ? s.ht.log : [], plog: Array.isArray(s.ht.plog) ? s.ht.plog : [], queue: false }); }
      gaugeFaces();
      if (p.test === "hydro") { cfgChart(); chartAll(); place(0); drawMon(0); return; }
      at = clamp(+s.at || 0, 0, S.Tend); done = !!s.done; play = !done && at > 0;
      const fr = Math.min(S.steps, Math.floor(at / S.dt)); place(fr); drawMon(fr); chartAll(done);
    },
    dispose() { K.free(); },
  };
  function gaugeFaces() { const pn = +p.PN, stp = 1.5 * pn; tg.face(0, Math.ceil(stp * 1.4 / 5) * 5, "бар", stp); vg.face(0, Math.max(25, Math.ceil(pn * 2 / 5) * 5), "бар", 1.2 * pn); }
  function finish() {
    const st = S, m = st.P.m, pmax = bar(st.Hmax), pJ = bar(st.dHJ), dp1 = bar(st.H1 - st.HN0), pmin = bar(st.Hmin), PMA = 1.2 * +p.PN;
    const rapid = st.tc <= st.T2, pTh = rapid ? pJ : bar(st.dHM), pack = bar(st.H0 - st.HN0), sep = st.cavAny && st.Hmax > st.H1 + 1;
    let vmin = st.Vtot; for (let i = 0; i <= st.steps; i++) if (st.vgT[i] < vmin) vmin = st.vgT[i];
    X.row(["Цохилт", `${m.s || m.n} DN${p.D} · ${p.L} м`, nf(st.a, 0), `${nf(st.tc, 2)} ; ${nf(st.T2, 3)}`, nf(pmax, 2), `${nf(dp1, 2)} ; ${nf(pTh, 2)}${rapid ? " (Ж)" : " (М)"}`, nf(pmin, 2), p.ves ? `Агаарын сав ${p.Vg} л` : "—", (pmax > PMA ? "1.2·PN хэтэрсэн" : "≤ 1.2·PN") + (st.cavAny ? ", тасрал" : "")]);
    if (rapid) X.step(2); else X.step(3); if (p.ves) X.step(4);
    X.result(`a = <b>${nf(st.a, 0)} м/с</b>, 2L/a = ${nf(st.T2, 3)} с, t_c = ${nf(st.tc, 2)} с → <b>${rapid ? "огцом" : "удаан"} хаалт</b>. Эхний долгионы даралтын өсөлт (MOC) Δp₁ = <b>${nf(dp1, 2)} бар</b>; ` +
      `${rapid ? `Жуковский ρ·a·v₀ = ${nf(pJ, 2)} бар (зөрүү ${nfs((dp1 / Math.max(pJ, 1e-6) - 1) * 100, 0)} %${st.ves ? " — агаарын сав оргилыг бууруулав" : ` — хаалтын дараа шугам «савлах» (line packing): үрэлтийн алдагдал h_f ≈ ${nf(pack, 2)} бар хавхлага дээр нэмэгдэнэ`})` : `Мишо 2Lv₀/(g·t_c) = ${nf(bar(st.dHM), 2)} бар; огцом хаалтын Жуковский ${nf(pJ, 2)} бар-аас ${nf(pJ / Math.max(dp1, 1e-6), 1)} дахин бага`}. ` +
      `p_max = ${nf(pmax, 2)} бар${sep ? ` (t = ${nf(st.tMax, 2)} с, эхний оргилоос ${nf(pmax - bar(st.H1), 2)} бар их)` : ""} ${pmax > PMA ? `<b>&gt; 1.2·PN = ${nf(PMA, 1)} бар — хоолой, холбоос гэмтэх эрсдэлтэй</b>` : `≤ 1.2·PN = ${nf(PMA, 1)} бар ✔`}; p_min = ${nf(pmin, 2)} бар` +
      (st.cavAny ? ` — <b>уурын хөндий үүсч баганын тасрал болсон</b>${sep ? ": тасарсан баганууд дахин нийлж хөндий хаагдахад эхний оргилоос их богино импульс үүсэв — энэ нь огцом хаалтын хамгийн аюултай үр дагавар" : " (хаагдахдаа нэмэлт оргил өгнө)"}` : "") + "." +
      (st.lim ? ` <i>Анхаар: H₀ хүрэлцэхгүй тул v₀-г ${nf(st.v0, 2)} м/с болгож хязгаарлав.</i>` : "") + (st.ves ? ` Агаарын сав: хийн эзэлхүүн ${nf(st.Vg0 * 1000, 0)} → хамгийн бага ${nf(vmin * 1000, 0)} л хүртэл шахагдав.` : ""));
  }
  return I;
}

/* ======================= sewer — өөрийн урсгалт бохирын шугам ======================= */
// СНиП 2.04.03-85: ерөнхий жигд бус байдлын коэффициент (Q_дундаж, л/с → K_gen.max, K_gen.min)
const KGEN = [[5, 2.5, 0.38], [10, 2.1, 0.45], [20, 1.9, 0.5], [50, 1.7, 0.55], [100, 1.6, 0.59], [300, 1.55, 0.62], [500, 1.5, 0.66], [1000, 1.47, 0.69], [5000, 1.44, 0.71]];
function kgen(q, col) { if (q <= KGEN[0][0]) return KGEN[0][col]; for (let i = 1; i < KGEN.length; i++) if (q <= KGEN[i][0]) { const a = KGEN[i - 1], b = KGEN[i], t = Math.log(q / a[0]) / Math.log(b[0] / a[0]); return lerp(a[col], b[col], t); } return KGEN[KGEN.length - 1][col]; }
// Дугуй хоолойн хэсэгчилсэн дүүргэлт (Маннинг): y = d/D
function circ(y, D) { y = clamp(y, 1e-6, 1); const th = 2 * Math.acos(1 - 2 * y), A = D * D / 8 * (th - Math.sin(th)), P = D * th / 2; return { A, P, R: A / P, th, B: D * Math.sin(th / 2) }; }
const qMan = (y, D, S, n) => { const c = circ(y, D); return c.A * Math.pow(c.R, 2 / 3) * Math.sqrt(Math.max(S, 1e-7)) / n; };
function yFor(Q, D, S, n) { const qmax = qMan(0.938, D, S, n); if (Q >= qmax) return { y: 0.938, sur: Q > qmax * 1.0001 }; let a = 1e-5, b = 0.938; for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (qMan(m, D, S, n) < Q) a = m; else b = m; } return { y: (a + b) / 2, sur: false }; }
// СНиП 2.04.03-85: хамгийн их дүүргэлт ба хамгийн бага (өөрөө цэвэрлэх) хурд
const yMax = (Dmm) => Dmm <= 250 ? 0.6 : Dmm <= 400 ? 0.7 : Dmm <= 900 ? 0.75 : 0.8;
const vMin = (Dmm) => Dmm <= 250 ? 0.7 : Dmm <= 400 ? 0.8 : Dmm <= 500 ? 0.9 : Dmm <= 800 ? 1.0 : 1.15;
const iMin = (Dmm) => Dmm <= 150 ? 0.008 : Dmm <= 200 ? 0.007 : 1 / Dmm;
const SW_CH = [0, 70, 155, 215, 305, 380], SW_GE = [1351.6, 1350.9, 1350.6, 1350.95, 1349.6, 1348.5], SW_F = [0.55, 0.66, 0.76, 0.89, 1.0];
const SW_N = { "0.013": "Бетон, төмөр бетон (n = 0.013)", "0.012": "Керамик (n = 0.012)", "0.010": "ПВХ / ПЭ гөлгөр (n = 0.010)", "0.015": "Элэгдсэн бетон (n = 0.015)" };
const HFR = 3.0; // УБ-ын хөрс хөлдөх стандарт гүн, м (элс, хайрга)

function SEWER(X) {
  const p = X.p, K = keeper();
  const XL = -7.5, WD = 10.5, EB = 1342.0, VS = 0.34, ZF = 0;
  const xOf = (ch) => XL + ch / SW_CH[5] * WD, yOf = (E) => Math.max(0.12, (E - EB) * VS);
  /* ---------- хөрсний зүсэлт ---------- */
  const [scv, sc] = canvas(256, 256); { const r = rng(9); sc.fillStyle = "#8b6a47"; sc.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2200; i++) { const v = 90 + r() * 70 | 0; sc.fillStyle = `rgba(${v + 40},${v + 10},${v - 25},.55)`; sc.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2); }
    sc.fillStyle = "rgba(60,40,20,.25)"; for (let k = 0; k < 5; k++) sc.fillRect(0, 30 + k * 50 + r() * 10, 256, 3); }
  const soilT = K.k(ctex(scv)); soilT.wrapS = soilT.wrapT = T.RepeatWrapping; soilT.repeat.set(0.35, 0.35);
  const shp = new T.Shape(); shp.moveTo(xOf(0) - 0.25, 0); shp.lineTo(xOf(0) - 0.25, yOf(SW_GE[0]));
  for (let i = 0; i < 6; i++) shp.lineTo(xOf(SW_CH[i]), yOf(SW_GE[i])); shp.lineTo(xOf(SW_CH[5]) + 0.25, yOf(SW_GE[5])); shp.lineTo(xOf(SW_CH[5]) + 0.25, 0); shp.lineTo(xOf(0) - 0.25, 0);
  const sgeo = K.k(new T.ExtrudeGeometry(shp, { depth: 1.15, bevelEnabled: false })); sgeo.translate(0, 0, -1.15 + ZF - 0.001);
  const soil = X.add(new T.Mesh(sgeo, [K.k(own(X, "#ffffff", { map: soilT, r: 0.95 })), X.mat("#3f4651", { r: 0.85 })]), 0, 0, 0);
  X.tag(soil, "Гудамжны уртааш зүсэлт (хэвтээ 1:360, босоо 1:30 — профайлыг тодруулав)");
  // замын тэмдэглэгээ ба хөлдөлтийн шугам (зүсэлтийн нүүрэн дээр)
  const frost = []; for (let i = 0; i < 6; i++) frost.push(new T.Vector3(xOf(SW_CH[i]), yOf(SW_GE[i] - HFR), ZF + 0.004));
  const fl = X.add(new T.Line(K.k(new T.BufferGeometry().setFromPoints(frost)), K.k(new T.LineDashedMaterial({ color: X.col("#38bdf8"), dashSize: 0.18, gapSize: 0.1 }))), 0, 0, 0); fl.computeLineDistances();
  X.tag(fl, "Хөрс хөлдөх гүн (УБ ≈ 3.0 м) — хоолойн ёроол хөлдөлтийн гүнээс 0.3 м-ээс илүү өндөр байж болохгүй");
  for (let i = 0; i < 5; i++) { const a = [xOf(SW_CH[i]), yOf(SW_GE[i])], b = [xOf(SW_CH[i + 1]), yOf(SW_GE[i + 1])], n = Math.floor((b[0] - a[0]) / 0.5);
    for (let k = 0; k < n; k++) { const t = (k + 0.25) / n, m = X.box(0.22, 0.012, 0.05, X.mat("#f8fafc", { r: 0.6 })); X.add(m, lerp(a[0], b[0], t), lerp(a[1], b[1], t) + 0.002, -0.55); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); } }
  // байшингууд (гудамжны ар талд)
  [[30, 0.9, 0.7, "#e2e8f0"], [118, 1.2, 0.9, "#fde68a"], [185, 0.8, 1.1, "#cbd5e1"], [262, 1.3, 0.8, "#fecaca"], [345, 1.0, 0.75, "#bfdbfe"]].forEach(([ch, h, w, c]) => {
    let j = 0; while (j < 4 && SW_CH[j + 1] < ch) j++; const t = (ch - SW_CH[j]) / (SW_CH[j + 1] - SW_CH[j]), y = yOf(lerp(SW_GE[j], SW_GE[j + 1], t));
    const hb = X.add(X.box(w, h, 0.42, X.mat(c, { r: 0.7 })), xOf(ch), y - 0.05, -0.88); X.tag(hb, "Орон сууц — гудамжны шугамд холбогдсон хэрэглэгч");
    X.add(X.box(w + 0.1, 0.08, 0.5, X.mat("#7f1d1d", { r: 0.7 })), xOf(ch), y + h - 0.05, -0.88); });
  /* ---------- худгууд ---------- */
  const concrete = X.mat("#a8a29e", { r: 0.85 }), mhs = [];
  for (let i = 0; i < 6; i++) { const g = new T.Group(); X.add(g, xOf(SW_CH[i]), 0, ZF);
    const shaft = X.cyl(0.19, 0.19, 1, concrete, { seg: 20 }); g.add(shaft);
    const cone = X.cyl(0.12, 0.19, 0.18, concrete, { seg: 20 }); g.add(cone);
    const cover = X.cyl(0.14, 0.14, 0.03, X.mat("#1f2937", { m: 0.6, r: 0.4 }), { seg: 20 }); g.add(cover);
    const base = X.cyl(0.24, 0.24, 0.08, concrete, { seg: 20 }); g.add(base);
    X.tag(g, `Худаг Х${i + 1} (Ø1.0 м төмөр бетон цагираг, ширмэн таг)`); mhs.push({ g, shaft, cone, cover, base }); }
  /* ---------- хоолой ба ус ---------- */
  const pipeM = K.k(own(X, "#e7e5e4", { op: 0.32, r: 0.15, side: true })), wM = K.k(own(X, "#6b8e4e", { op: 0.88, r: 0.25 }));
  const segs = []; for (let j = 0; j < 5; j++) { const grp = new T.Group(); X.add(grp, 0, 0, ZF);
    const tube = X.cyl(1, 1, 1, pipeM, { seg: 22, open: true }); grp.add(tube);
    const wg = new T.Group(); grp.add(wg); const water = new T.Mesh(new T.BufferGeometry(), wM); wg.add(water);
    X.tag(tube, `Хэсэг ${j + 1}: Х${j + 1} → Х${j + 2}`); segs.push({ grp, tube, wg, water, geoD: -1 }); }
  const NPt = 160, ppos = new Float32Array(NPt * 3), pgeo = K.k(new T.BufferGeometry()); pgeo.setAttribute("position", new T.BufferAttribute(ppos, 3));
  const pts = X.add(new T.Points(pgeo, K.k(new T.PointsMaterial({ color: X.col("#f8fafc"), size: 0.06, transparent: true, opacity: 0.9, depthWrite: false }))), 0, 0, 0); pts.frustumCulled = false;
  const PS = new Float32Array(NPt), PJ = new Uint8Array(NPt), PZ = new Float32Array(NPt), PH = new Float32Array(NPt); { const r = rng(4); for (let i = 0; i < NPt; i++) { PS[i] = r(); PJ[i] = i % 5; PZ[i] = r() * 2 - 1; PH[i] = r(); } }
  /* ---------- дэлгэц ---------- */
  const mon = X.monitor({ w: 4.3, h: 3.0 }); X.add(mon.g, 5.3, 0, -1.4); mon.g.rotation.y = -0.38; X.tag(mon.g, "Уртааш профайлын зураг (CAD): газар, хоолой, усны түвшин, хөлдөлтийн шугам, тооцооны хүснэгт");
  const lbs = []; for (let i = 0; i < 6; i++) lbs.push(X.label(`Х${i + 1}`, [xOf(SW_CH[i]), yOf(SW_GE[i]) + 0.45, ZF]));
  const lbHot = X.label("", [0, 0, 0], { cls: "hot" });

  /* ======= тооцоо ======= */
  let R = null, fill = 1, fillTo = 1, filling = false;
  function design() {
    const Dmm = +p.D, D = Dmm / 1000, n = +p.n, Pp = +p.P, q = +p.q, inf = +p.inf / 100, i0 = +p.i / 1000, ws = p.slope === "follow";
    const hmin = Math.max(HFR - (Dmm <= 500 ? 0.3 : 0.5), 0.7 + D), out = [];
    let inv = SW_GE[0] - Math.max(+p.h0, hmin);
    const inv0 = [inv];
    for (let j = 0; j < 5; j++) { const L = SW_CH[j + 1] - SW_CH[j]; let iN = inv - i0 * L; if (ws) iN = Math.min(iN, SW_GE[j + 1] - hmin); inv0.push(iN); inv = iN; }
    for (let j = 0; j < 5; j++) {
      const L = SW_CH[j + 1] - SW_CH[j], S = Math.max((inv0[j] - inv0[j + 1]) / L, 1e-5), P = Pp * SW_F[j], Qa = P * q / 86400, Kx = kgen(Qa, 1), Kn = kgen(Qa, 2);
      const Qd = (Kx * Qa + inf * Qa) / 1000, Qm = (Kn * Qa + inf * Qa) / 1000, Qav = Qa * (1 + inf) / 1000;
      const Qf = qMan(1, D, S, n), Vf = Qf / (Math.PI * D * D / 4), yd = yFor(Qd, D, S, n), ym = yFor(Qm, D, S, n), ya = yFor(Qav, D, S, n);
      const vd = Qd / circ(yd.y, D).A, vm = Qm / circ(ym.y, D).A, va = Qav / circ(ya.y, D).A;
      const h1 = SW_GE[j] - inv0[j], h2 = SW_GE[j + 1] - inv0[j + 1], iMn = iMin(Dmm);
      const fails = [];
      if (yd.sur) fails.push("даралттай (хүчин чадал хүрэхгүй)"); else if (yd.y > yMax(Dmm) + 1e-9) fails.push(`d/D > ${yMax(Dmm)}`);
      if (vd < vMin(Dmm)) fails.push(`v < ${vMin(Dmm)} м/с (лаг тунана)`);
      if (S < iMn - 1e-9) fails.push(`i < i_min = ${nf(iMn * 1000, 1)} ‰`);
      if (Math.min(h1, h2) < hmin - 1e-6) fails.push("гүехэн (хөлдөнө)");
      if (Math.max(h1, h2) > 6.0) fails.push("гүн > 6 м (ил ухалтаар хэцүү)");
      if (vd > 5) fails.push("v > 5 м/с");
      out.push({ j, L, S, P, Qa, Kx, Kn, Qd, Qm, Qav, Qf, Vf, yd, ym, ya, vd, vm, va, h1, h2, inv1: inv0[j], inv2: inv0[j + 1], fails, warnNight: vm < 0.5 });
    }
    return { segs: out, hmin, Dmm, D, n, inv: inv0, ok: out.every((s) => !s.fails.length) };
  }
  const flowSel = (s) => p.flow === "min" ? { y: s.ym, v: s.vm, Q: s.Qm } : p.flow === "avg" ? { y: s.ya, v: s.va, Q: s.Qav } : { y: s.yd, v: s.vd, Q: s.Qd };
  function build() {
    const D = R.D, rp = Math.max(0.11, D * VS * 1.25);
    for (let i = 0; i < 6; i++) { const m = mhs[i], gy = yOf(SW_GE[i]), by = yOf(R.inv[i]) - 0.08;
      m.base.position.y = by - 0.02; m.shaft.position.y = by; m.shaft.scale.y = Math.max(0.05, gy - 0.18 - by); m.cone.position.y = gy - 0.18; m.cover.position.y = gy - 0.005; lbs[i].pos = [xOf(SW_CH[i]), gy + 0.42, ZF]; }
    for (let j = 0; j < 5; j++) { const s = R.segs[j], sg = segs[j], x1 = xOf(SW_CH[j]) + 0.19, x2 = xOf(SW_CH[j + 1]) - 0.19;
      const y1 = yOf(s.inv1 - s.S * 0.19 / WD * SW_CH[5] * 0) + rp, y2 = yOf(s.inv2) + rp;
      seg(sg.tube, x1, y1, 0, x2, y2, 0); sg.tube.scale.x = sg.tube.scale.z = rp;
      const fy = flowSel(s).y.y, len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1);
      if (Math.abs(sg.geoD - fy) > 1e-4 || sg.len !== len) { sg.geoD = fy; sg.len = len;
        const r = rp * 0.96, th = 2 * Math.acos(1 - 2 * clamp(fy, 0.002, 0.999)), sh = new T.Shape(), a0 = -Math.PI / 2 - th / 2;
        sh.moveTo(r * Math.cos(a0), r * Math.sin(a0)); for (let k = 1; k <= 18; k++) { const a = a0 + th * k / 18; sh.lineTo(r * Math.cos(a), r * Math.sin(a)); } sh.closePath();
        sg.water.geometry.dispose(); const gg = new T.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 4 }); sg.water.geometry = gg; }
      sg.wg.position.set(x1, y1, 0); sg.wg.rotation.set(0, 0, ang); sg.water.rotation.set(0, Math.PI / 2, 0); sg.water.position.set(0, 0, 0);
      sg.s = { x1, y1, x2, y2, rp, fy };
    }
  }
  function waterVis() { for (const sg of segs) { sg.water.scale.set(1, Math.max(0.02, fill), 1); sg.water.visible = fill > 0.02; } }
  /* ---------- профайлын зураг ---------- */
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    txt(c, `Уртааш профайл · D = ${R.Dmm} мм · ${p.slope === "follow" ? "газрын налуугаар" : "тогтмол"} i ≥ ${p.i} ‰ · n = ${p.n}`, 20, 26, { f: F(24, 800) });
    const L = 112, Rr = 20, top = 52, ph = H * 0.5, Ea = Math.min(...R.inv) - 1, Eb = Math.max(...SW_GE) + 0.6;
    const sx = (ch) => L + ch / SW_CH[5] * (W - L - Rr), sy = (E) => top + ph - (E - Ea) / (Eb - Ea) * ph;
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1; c.font = F(16, 600); c.fillStyle = "#64748b"; c.textAlign = "right";
    for (let e = Math.ceil(Ea); e <= Eb; e++) { c.beginPath(); c.moveTo(L, sy(e)); c.lineTo(W - Rr, sy(e)); c.stroke(); c.fillText(String(e), L - 6, sy(e)); }
    // хөлдөлт
    c.strokeStyle = "#38bdf8"; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); SW_CH.forEach((ch, i) => (i ? c.lineTo : c.moveTo).call(c, sx(ch), sy(SW_GE[i] - HFR))); c.stroke(); c.setLineDash([]);
    // газар
    c.strokeStyle = "#92400e"; c.lineWidth = 3; c.beginPath(); SW_CH.forEach((ch, i) => (i ? c.lineTo : c.moveTo).call(c, sx(ch), sy(SW_GE[i]))); c.stroke();
    // хоолой, ус
    R.segs.forEach((s) => { const a = sx(SW_CH[s.j]), b = sx(SW_CH[s.j + 1]), bad = s.fails.length;
      c.fillStyle = "rgba(37,99,235,.35)"; const fy = flowSel(s).y.y * R.D; c.beginPath(); c.moveTo(a, sy(s.inv1)); c.lineTo(b, sy(s.inv2)); c.lineTo(b, sy(s.inv2 + fy)); c.lineTo(a, sy(s.inv1 + fy)); c.closePath(); c.fill();
      c.strokeStyle = bad ? "#dc2626" : "#0f172a"; c.lineWidth = 2.5; for (const off of [0, R.D]) { c.beginPath(); c.moveTo(a, sy(s.inv1 + off)); c.lineTo(b, sy(s.inv2 + off)); c.stroke(); }
      txt(c, `${nf(s.S * 1000, 1)}‰`, (a + b) / 2, sy((s.inv1 + s.inv2) / 2 + R.D) - 14, { f: F(17, 800), a: "center", c: bad ? "#dc2626" : "#0f172a", halo: "#fff" }); });
    SW_CH.forEach((ch, i) => { const x = sx(ch); c.fillStyle = "rgba(120,113,108,.35)"; c.fillRect(x - 6, sy(SW_GE[i]), 12, sy(R.inv[i] - 0.15) - sy(SW_GE[i])); c.strokeStyle = "#57534e"; c.lineWidth = 1.5; c.strokeRect(x - 6, sy(SW_GE[i]), 12, sy(R.inv[i] - 0.15) - sy(SW_GE[i]));
      txt(c, `Х${i + 1}`, x, sy(SW_GE[i]) - 12, { f: F(17, 800), a: "center", c: "#334155" }); });
    // хүснэгт
    const rows = [["Газрын тэмдэг, м", (i) => nf(SW_GE[i], 2), 1], ["Ёроолын тэмдэг, м", (i) => nf(R.inv[i], 2), 1], ["Гүн, м", (i) => nf(SW_GE[i] - R.inv[i], 2), 1],
      ["Зай / налуу", (j) => `${R.segs[j].L} м · ${nf(R.segs[j].S * 1000, 1)}‰`, 0], ["Q_т, л/с · d/D", (j) => `${nf(R.segs[j].Qd * 1000, 1)} · ${nf(R.segs[j].yd.y, 2)}`, 0], ["v, м/с (Q_т / Q_min)", (j) => `${nf(R.segs[j].vd, 2)} / ${nf(R.segs[j].vm, 2)}`, 0]];
    const ty = top + ph + 34, rh = (H - ty - 8) / rows.length;
    rows.forEach(([n, f, atMH], k) => { const y = ty + k * rh; c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.strokeRect(6, y, W - 12, rh); txt(c, n, 12, y + rh / 2, { f: F(14, 800), c: "#334155" });
      if (atMH) SW_CH.forEach((ch, i) => txt(c, f(i), sx(ch), y + rh / 2, { f: FM(15, 700), a: "center", c: (k === 2 && SW_GE[i] - R.inv[i] < R.hmin - 1e-6) ? "#dc2626" : "#0f172a" }));
      else for (let j = 0; j < 5; j++) txt(c, f(j), (sx(SW_CH[j]) + sx(SW_CH[j + 1])) / 2, y + rh / 2, { f: FM(14, 700), a: "center", c: R.segs[j].fails.length && k >= 4 ? "#dc2626" : "#0f172a" }); });
    mon.refresh();
  }
  function cfgChart() {
    if (p.chart === "elem") X.chartCfg({ x: "Дүүргэлт d/D", y: "Q/Q_д, V/V_д", type: "line", xr: [0, 1], yr: [0, 1.2], series: [{ n: "Q/Q_дүүрэн", c: "#2563eb" }, { n: "V/V_дүүрэн", c: "#e11d48" }],
      lines: [{ x: +R.segs[0].yd.y.toFixed(3), n: "Х1-2", c: "#16a34a" }, { x: +R.segs[4].yd.y.toFixed(3), n: "Х5-6", c: "#f59e0b" }, { x: yMax(R.Dmm), n: "d/D max", c: "#7c3aed" }] });
    else X.chartCfg({ x: "Зай (хэсгийн төв), м", y: "Хурд v, м/с", type: "both", xr: [0, 380], yr: undefined, series: [{ n: "v (Q_т)", c: "#2563eb" }, { n: "v (Q_min, шөнө)", c: "#e11d48" }],
      lines: [{ y: vMin(R.Dmm), n: `v_min = ${vMin(R.Dmm)} м/с`, c: "#16a34a" }] });
    plot();
  }
  function plot() {
    if (p.chart === "elem") { const a = [], b = []; for (let k = 1; k <= 50; k++) { const y = k / 50, cc = circ(y, 1), cf = circ(1, 1); a.push([+y.toFixed(3), +(cc.A * Math.pow(cc.R, 2 / 3) / (cf.A * Math.pow(cf.R, 2 / 3))).toFixed(4)]); b.push([+y.toFixed(3), +(Math.pow(cc.R / cf.R, 2 / 3)).toFixed(4)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else { X.plotSet(0, R.segs.map((s) => [(SW_CH[s.j] + SW_CH[s.j + 1]) / 2, +s.vd.toFixed(3)])); X.plotSet(1, R.segs.map((s) => [(SW_CH[s.j] + SW_CH[s.j + 1]) / 2, +s.vm.toFixed(3)])); }
  }
  function hotLabel() {
    const bad = R.segs.find((s) => s.fails.length), s = bad || R.segs[4], sg = segs[s.j].s;
    lbHot.pos = [(sg.x1 + sg.x2) / 2, yOf(Math.max(SW_GE[s.j], SW_GE[s.j + 1])) + 1.25, -0.2];
    setL(lbHot, bad ? `Хэсэг ${s.j + 1}: ${s.fails[0]}` : `Бүх хэсэг шаардлага хангана · Q = ${nf(s.Qd * 1000, 1)} л/с, v = ${nf(s.vd, 2)} м/с`);
    lbHot.el.style.background = bad ? "#dc2626" : ""; lbHot.el.style.color = bad ? "#fff" : "";
  }
  function recompute() { R = design(); build(); waterVis(); drawMon(); cfgChart(); hotLabel(); }
  function suggest() { // хамгийн бага D, дараа нь хамгийн бага i
    const Ds = [200, 250, 300, 400, 500, 600], keep = { D: p.D, i: p.i };
    for (const D of Ds) for (let i = Math.max(1, Math.ceil(iMin(D) * 1000 * 2) / 2); i <= 15; i += 0.5) { p.D = String(D); p.i = i; const r = design(); if (r.ok) { X.setParam("D", String(D)); X.setParam("i", i); return true; } }
    p.D = keep.D; p.i = keep.i; return false;
  }
  const I = {
    title: "Өөрийн урсгалт бохирын шугам: тооцооны зарцуулалт, дүүргэлт, өөрөө цэвэрлэх хурд, налуу ба гүн",
    goal: "Гудамжны дагуух өөрийн урсгалт бохирын цуглуулах шугамын <b>тооцооны зарцуулалтыг</b> (хүн ам × хоногийн хэрэглээ × K_gen + нэвчилт) тодорхойлж, дугуй хоолойн <b>хэсэгчилсэн дүүргэлтийн</b> Маннингийн тооцоогоор d/D ба хурдыг олно; <b>өөрөө цэвэрлэх хурд</b>, хамгийн их дүүргэлт, хамгийн бага налуу, <b>хөрс хөлдөх гүн</b> (УБ ≈ 3 м) ба хамгийн их гүний шаардлагыг хангах D, i-г сонгож <b>уртааш профайл</b> зурна.",
    kit: ["Гудамжны уртааш зүсэлтийн загвар (5 хэсэг, 6 худаг, нийт 380 м)", "Тооцооны программ — уртааш профайл, гидравлик хүснэгт", "Хүн амын тоо, хэрэглээний норм (БНбД / СНиП 2.04.03-85)", "Маннингийн n-ийн хүснэгт, хэсэгчилсэн дүүргэлтийн муруй", "Газрын зураг, геодезийн тэмдэгт (м, Балтийн систем)"],
    theory: `<p><b>Дундаж зарцуулалт</b>: Q_дунд = N·q/86400 (л/с); <b>тооцооны (оргил)</b>: Q_т = K_gen.max·Q_дунд + Q_нэвч; шөнийн <b>доод</b>: Q_min = K_gen.min·Q_дунд + Q_нэвч. K_gen — СНиП 2.04.03-85: Q_дунд = 5 л/с үед 2.5, 50 л/с — 1.7, 1000 л/с — 1.47.</p>
      <p><b>Маннинг</b>: Q = (1/n)·A·R<sup>2/3</sup>·√i. Хэсэгчилсэн дүүргэлт: θ = 2·arccos(1 − 2d/D), A = D²/8·(θ − sin θ), P = D·θ/2, R = A/P. Q хамгийн их нь d/D ≈ 0.94, хурд d/D ≈ 0.81 үед.</p>
      <p><b>Шаардлага</b> (СНиП 2.04.03-85): d/D ≤ 0.6 (D ≤ 250), 0.7 (300–400), 0.75 (450–900); өөрөө цэвэрлэх хурд v ≥ 0.7 м/с (D ≤ 250), 0.8 (300–400), 0.9 (450–500), 1.0 (600–800); i_min = 0.008 (D150), 0.007 (D200), бусад ≈ 1/D; хоолойн ёроолын гүн ≥ хөлдөх гүн − 0.3 м (D ≤ 500), ил ухалтаар ≤ 6 м; v_max ≈ 4–5 м/с.</p>
      <p><b>Налуу сонголт</b>: «газрын налуугаар» — хоолой хамгийн бага гүнээс дээш гарахгүйгээр i ≥ i_тохир налуугаар уруудна (газар өгсвөл хоолой гүнзгийрнэ). Шөнийн бага урсгалд v &lt; 0.5 м/с бол лаг тунах эрсдэлтэй — угаах, налуу ихэсгэх шаардлагатай.</p>`,
    safety: "Худагт орохын өмнө агаарыг хийн анализатороор (H₂S, CH₄, O₂) шалгаж, агааржуулна; дангаараа орохгүй — хамгаалалтын бүс, олс, дээр нь ажиглагч байна. Шуудууны хана нурахаас хамгаалж бэхэлгээ хийнэ (≥ 1.25 м гүнд заавал). Замын хөдөлгөөнийг тэмдэг, хашаагаар хаана.",
    steps: ["Хүн ам N, хэрэглээ q, нэвчилтээр хэсэг бүрийн Q_т, Q_min-г тодорхойл", "Хоолойн материал (n), D, налуу i-г сонго", "Хэсэг бүрийн d/D, v-г Маннингийн хэсэгчилсэн дүүргэлтээр шалга", "Өөрөө цэвэрлэх хурд, d/D_max, i_min, хөлдөлтийн гүнийг хангуул", "Уртааш профайл, хүснэгтийг бүртгэ", "Шөнийн бага урсгалын хурдыг шалгаж дүгнэлт гарга"],
    params: [
      { k: "P", n: "Үйлчлэх хүн ам N (гаралт дээр)", u: "хүн", min: 2000, max: 60000, step: 500, v: 20000 },
      { k: "q", n: "Хоногийн дундаж хэрэглээ q", u: "л/(хүн·хон)", min: 80, max: 300, step: 5, v: 160 },
      { k: "inf", n: "Нэвчилт (Q_дундаж-ийн)", u: "%", min: 0, max: 50, step: 5, v: 15 },
      { k: "n", n: "Хоолойн материал", opts: Object.entries(SW_N), v: "0.013" },
      { k: "D", n: "Хоолойн диаметр D", opts: [["200", "200 мм"], ["250", "250 мм"], ["300", "300 мм"], ["400", "400 мм"], ["500", "500 мм"], ["600", "600 мм"]], v: "300" },
      { k: "i", n: "Налуу i", u: "‰", min: 1, max: 15, step: 0.5, v: 4 },
      { k: "slope", n: "Налуу сонголт", opts: [["follow", "Газрын налуугаар (гүн ≥ h_min)"], ["const", "Тогтмол налуу"]], v: "follow" },
      { k: "h0", n: "Эхний худгийн гүн (Х1)", u: "м", min: 2, max: 5, step: 0.1, v: 2.8 },
      { k: "flow", n: "Харуулах урсгал", opts: [["max", "Тооцооны оргил Q_т"], ["avg", "Хоногийн дундаж"], ["min", "Шөнийн доод Q_min"]], v: "max" },
      { k: "chart", n: "График", opts: [["elem", "Гидравлик элемент (Q/Q_д, V/V_д — d/D)"], ["prof", "Хурд — уртын дагуу"]], v: "elem" },
    ],
    actions: [{ k: "run", n: "Урсгал оруулах", icon: "drop", pri: true }, { k: "rec", n: "Хэсгүүдийг бүртгэх", icon: "plus" }, { k: "auto", n: "Хамгийн бага D, i санал болгох", icon: "play" }],
    chart: { x: "Дүүргэлт d/D", y: "Q/Q_д, V/V_д", type: "line", series: [{ n: "Q/Q_дүүрэн", c: "#2563eb" }, { n: "V/V_дүүрэн", c: "#e11d48" }] },
    cols: ["Хэсэг", "L, м", "Q_т, л/с", "D, мм", "i, ‰", "d/D", "v, м/с", "v_min шөнө, м/с", "Гүн, м", "Дүгнэлт"],
    view: { pos: [-0.6, 7.2, 16.8], target: [-0.6, 1.3, -0.4] },
    reset() { fill = 1; fillTo = 1; filling = false; recompute(); X.result(null); },
    onParam(k) { recompute(); if (["P", "q", "inf"].includes(k)) X.step(0); if (["n", "D", "i", "slope", "h0"].includes(k)) X.step(1); },
    onAction(k) {
      if (k === "run") { fill = 0; fillTo = 1; filling = true; X.step(2); return; }
      if (k === "auto") { if (suggest()) { recompute(); X.note(`Санал: D = ${p.D} мм, i = ${p.i} ‰ — бүх шаардлага хангагдана`); } else { recompute(); X.note("600 мм хүртэл, 15 ‰ хүртэл налуугаар шаардлага хангах хувилбар олдсонгүй — хүн ам/гүнийг өөрчил", true); } return; }
      if (k === "rec") {
        for (const s of R.segs) X.row([`${s.j + 1} (Х${s.j + 1}–Х${s.j + 2})`, String(s.L), nf(s.Qd * 1000, 1), String(R.Dmm), nf(s.S * 1000, 1), s.yd.sur ? "> 0.94" : nf(s.yd.y, 2), nf(s.vd, 2), nf(s.vm, 2), `${nf(s.h1, 2)} / ${nf(s.h2, 2)}`, s.fails.length ? s.fails.join("; ") : (s.warnNight ? "OK (шөнө лаг)" : "OK")]);
        X.step(4); if (R.ok) { X.step(3); X.step(5); }
        const w = R.segs.reduce((a, s) => s.vm < a.vm ? s : a, R.segs[0]), last = R.segs[4];
        X.result(R.ok ? `D = <b>${R.Dmm} мм</b>, i ≥ ${p.i} ‰ — <b>бүх хэсэг шаардлага хангана</b>. Гаралтын хэсэгт Q_т = ${nf(last.Qd * 1000, 1)} л/с (K_gen = ${nf(last.Kx, 2)}), d/D = ${nf(last.yd.y, 2)} ≤ ${yMax(R.Dmm)}, v = ${nf(last.vd, 2)} м/с ≥ ${vMin(R.Dmm)} м/с. Шөнийн доод урсгалд хамгийн бага хурд ${nf(w.vm, 2)} м/с (хэсэг ${w.j + 1})${w.vm < 0.5 ? " — <b>лаг тунах эрсдэлтэй</b>, үе үе угаах" : ""}. Хоолойн гүн ${nf(Math.min(...R.segs.map((s) => Math.min(s.h1, s.h2))), 2)}…${nf(Math.max(...R.segs.map((s) => Math.max(s.h1, s.h2))), 2)} м (h_min = ${nf(R.hmin, 2)} м).`
          : `Шаардлага хангаагүй хэсэг: ${R.segs.filter((s) => s.fails.length).map((s) => `<b>${s.j + 1}</b> (${s.fails.join(", ")})`).join("; ")}. Зөвлөмж: d/D их эсвэл даралттай бол D-г ихэсгэ; хурд бага бол налууг ихэсгэ (эсвэл D-г багасга); гүехэн бол эхний гүн/«газрын налуугаар» сонголтыг хэрэглэ.`);
      }
    },
    tick(dt, t) {
      if (filling) { fill = Math.min(fillTo, fill + dt * 0.45); waterVis(); if (fill >= fillTo - 1e-3) { filling = false; X.step(3); } }
      // урсгалын бөөм: хурдыг дүрслэлийн масштабаар (v·0.8 дм/с)
      for (let i = 0; i < NPt; i++) { const j = PJ[i], sg = segs[j].s, s = R.segs[j], v = flowSel(s).v, Ls = Math.hypot(sg.x2 - sg.x1, sg.y2 - sg.y1);
        PS[i] += dt * v * 0.8 / Math.max(Ls, 0.1); if (PS[i] > 1) PS[i] -= 1;
        const f = sg.fy * fill, hy = -sg.rp + 2 * sg.rp * f * (0.2 + 0.7 * PH[i]), wz = Math.sqrt(Math.max(0, sg.rp * sg.rp - Math.pow(-sg.rp + 2 * sg.rp * f, 2) * 0)) * 0;
        ppos[i * 3] = lerp(sg.x1, sg.x2, PS[i]); ppos[i * 3 + 1] = lerp(sg.y1, sg.y2, PS[i]) + hy; ppos[i * 3 + 2] = PZ[i] * sg.rp * 0.7 * Math.sqrt(Math.max(0.05, f)) + wz; }
      pgeo.attributes.position.needsUpdate = true; pts.visible = fill > 0.05;
    },
    read() {
      const o = R.segs[4], w = R.segs.reduce((a, s) => s.vd < a.vd ? s : a, R.segs[0]);
      return [["Q_дундаж (гаралт)", nf(o.Qa, 1), "л/с"], ["K_gen.max / K_gen.min", `${nf(o.Kx, 2)} / ${nf(o.Kn, 2)}`], ["Q_т гаралтад", nf(o.Qd * 1000, 1), "л/с"], ["Q_дүүрэн (гаралт)", nf(o.Qf * 1000, 1), "л/с"],
        ["d/D гаралтад (max)", `${o.yd.sur ? "> 0.94" : nf(o.yd.y, 2)} (${yMax(R.Dmm)})`], ["v гаралтад / v_min", `${nf(o.vd, 2)} / ${vMin(R.Dmm)}`, "м/с"], ["Хамгийн бага хурд (Q_т)", `${nf(w.vd, 2)} (хэсэг ${w.j + 1})`, "м/с"],
        ["h_min (хөлдөлт)", nf(R.hmin, 2), "м"], ["Шаардлага", R.ok ? "бүгд хангана ✔" : `${R.segs.filter((s) => s.fails.length).length} хэсэг хангахгүй`]];
    },
    busy: () => filling,
    snap: () => ({ fill }),
    load(s) { recompute(); if (s && Number.isFinite(+s.fill)) { fill = clamp(+s.fill, 0, 1); filling = fill < 1; waterVis(); } },
    dispose() { for (const sg of segs) sg.water.geometry.dispose(); K.free(); },
  };
  return I;
}

/* ======================= bdrain — барилгын ариутгах татуургын босоо шугам ======================= */
// EN 12056-2 (I систем): DU, Q_ww = K·√ΣDU (орон сууц K = 0.5); босоо шугамын чадал (л/с) — анхдагч / хоёрдогч агааржуулалт
const BD_CAP = { 75: { open: 1.8, aav: 1.8, sec: 2.4 }, 100: { open: 4.0, aav: 4.0, sec: 5.6 }, 125: { open: 5.8, aav: 5.8, sec: 7.5 }, 150: { open: 9.5, aav: 9.5, sec: 12.4 } };
const BD_VENT = { none: "Агааржуулалтгүй (дээд үзүүр битүү)", open: "Анхдагч агааржуулалт — дээвэр давсан босоо шугам", aav: "Агаар оруулах хавхлага (AAV, EN 12380)", sec: "Хоёрдогч агааржуулах шугамтай" };
const BD_SC = { wc1: "Дээд давхрын 1 WC угаах", wc3: "Дээд 3 давхрын WC дараалан", peak: "Тооцооны оргил (≈ Q_ww)", over: "Хэт ачаалал: бүх давхрын WC + ванн" };
const RHOA = 1.06; // УБ-ын агаарын нягт, кг/м³
function BDRAIN(X) {
  const p = X.p, K = keeper();
  const BX0 = -7.3, BX1 = -1.85, BZ0 = -2.35, BZ1 = 0.35, SX = -2.3, SZ = -1.95, BASE = 0.5, HF = 3.0, VT = 3.5;
  const wallM = X.mat("#c7dbe8", { r: 0.8 }), slabM = X.mat("#cbd5e1", { r: 0.7 }), white = X.mat("#ffffff", { r: 0.3 }), chrome = X.mat("#d1d5db", { m: 0.85, r: 0.25 }), pvcM = X.mat("#9ca3af", { r: 0.5 });
  const glassStack = K.k(own(X, "#e2e8f0", { op: 0.28, r: 0.1, side: true })), waterM = K.k(own(X, "#3b82f6", { op: 0.85, r: 0.2 }));
  /* ---------- тогтмол хэсэг: суурь, гудамжны худаг, томруулсан сифон, дэлгэц ---------- */
  X.tag(X.add(X.box(BX1 - BX0, BASE, BZ1 - BZ0, X.mat("#94a3b8", { r: 0.85 })), (BX0 + BX1) / 2, 0, (BZ0 + BZ1) / 2), "Подвалын давхар (барилгын гадагш гарах шугам)");
  const mh = X.add(X.cyl(0.42, 0.42, 1.0, X.mat("#a8a29e", { r: 0.9 }), { seg: 24 }), 0.35, 0, SZ); X.tag(mh, "Гудамжны бохирын худаг — барилгын гаргалгаа энд холбогдоно");
  X.add(X.cyl(0.3, 0.3, 0.03, X.mat("#1f2937", { m: 0.6 }), { seg: 20 }), 0.35, 1.0, SZ);
  const outP = X.add(X.cyl(0.075, 0.075, 1, glassStack, { seg: 16, open: true }), 0, 0, 0); seg(outP, SX, 0.25, SZ, 0.0, 0.2, SZ); outP.scale.x = outP.scale.z = 1;
  const outW = X.add(X.box(1, 1, 0.1, waterM), 0, 0, 0); outW.visible = false;
  // томруулсан сифон (×4)
  const TR = new T.Group(); X.add(TR, 0.45, 0, 1.25); const TM = 4, ydip = 1.05, rB = 0.42, rt = 0.17;
  const legX = [-rB, rB], yWeir = ydip + 0.05 * 10 * TM * 0 + 2.0; // 50 мм × 4 = 2 дм (хаалтын гүнийг параметрээр шинэчилнэ)
  const tubeM = K.k(own(X, "#e0f2fe", { op: 0.22, r: 0.05, side: true }));
  const inl = X.cyl(rt, rt, 1, tubeM, { seg: 20, open: true }); TR.add(inl);
  const outl = X.cyl(rt, rt, 1, tubeM, { seg: 20, open: true }); TR.add(outl);
  const bend = new T.Mesh(K.k(new T.TorusGeometry(rB, rt, 12, 24, Math.PI)), tubeM); bend.rotation.z = Math.PI; bend.position.y = ydip - rt; TR.add(bend);
  const bendW = new T.Mesh(K.k(new T.TorusGeometry(rB, rt * 0.92, 10, 24, Math.PI)), waterM); bendW.rotation.z = Math.PI; bendW.position.y = ydip - rt; TR.add(bendW);
  const wIn = X.cyl(rt * 0.92, rt * 0.92, 1, waterM, { seg: 18 }), wOut = X.cyl(rt * 0.92, rt * 0.92, 1, waterM, { seg: 18 }); TR.add(wIn, wOut); wIn.position.set(legX[0], ydip - rt, 0); wOut.position.set(legX[1], ydip - rt, 0);
  const weirP = X.cyl(rt, rt, 1, tubeM, { seg: 18, open: true }); TR.add(weirP);
  const bowl = X.lathe([[0.05, 0], [0.55, 0.12], [0.75, 0.42], [0.8, 0.46]], white, { seg: 32 }); TR.add(bowl);
  const stub = X.cyl(0.22, 0.22, 3.4, glassStack, { seg: 18, open: true }); TR.add(stub); stub.position.set(1.55, 0.05, 0);
  X.add(X.box(2.9, 0.08, 0.7, X.mat("#475569", { m: 0.3 })), 0.45 + 0.4, 0, 1.25);
  { const post = X.box(0.12, ydip - rt - rB - rt - 0.08 + 0.02, 0.12, X.mat("#64748b", { m: 0.4 })); post.position.set(0, 0.08, 0); TR.add(post); const clampR = X.box(0.7, 0.08, 0.1, X.mat("#64748b", { m: 0.4 })); clampR.position.set(0.3, 2.2, -0.2); TR.add(clampR);
    const rod = X.box(0.08, 2.15, 0.08, X.mat("#64748b", { m: 0.4 })); rod.position.set(0.65, 0.08, -0.2); TR.add(rod); }
  const tBub = X.bubbles({ parent: TR, x: legX[0], z: 0, r: 0.08, y0: ydip - 0.4, y1: () => ydip + 1.2, size: 0.05, n: 30, speed: 1.4, color: "#f8fafc" });
  X.tag(TR, "Сифоны хаалт — 4 дахин томруулсан загвар (ажиглаж буй давхрын угаалтуурын сифон)");
  function trapGeo(s0) { // s0 — хаалтын гүн, м
    const hw = s0 * 10 * TM, yW = ydip + hw, yTop = ydip + hw + 0.9;
    inl.position.set(legX[0], ydip - rt * 0.0 - 0.0, 0); inl.position.y = ydip - rt; inl.scale.set(1, yTop - (ydip - rt), 1);
    outl.position.set(legX[1], ydip - rt, 0); outl.scale.set(1, yW + rt - (ydip - rt), 1);
    seg(weirP, legX[1], yW + rt * 0.0, 0, 1.36, yW - 0.12, 0); weirP.scale.x = weirP.scale.z = 1;
    bowl.position.set(legX[0], yTop, 0); return { yW, hw };
  }
  let TG = trapGeo(0.05);
  const mon = X.monitor({ w: 4.6, h: 2.9 }); X.add(mon.g, 4.5, 0, -2.3); X.tag(mon.g, "Босоо шугамын агаарын даралтын профайл, давхар бүрийн сифоны хаалт, ажиглах давхрын p(t)");
  const lbT = X.label("", [0.45, 3.9, 1.25], { cls: "hot" }), lbV = X.label("", [SX, 1, SZ]), lbO = X.label("", [BX0, 1, 0]);
  /* ---------- барилга (давхрын тоогоор дахин барина) ---------- */
  let BG = null, stackSeg = [], stackM = [], slugs = [], fl = [], N = 0, hf = 1, sh = 1;
  const slugM = waterM;
  function buildBuilding() {
    if (BG) { X.g.remove(BG); BG.traverse((m) => { if (!m.isMesh) return; m.geometry?.dispose(); const mm = m.material; if (mm && !mm.userData.shared && mm !== waterM && mm !== glassStack) { mm.map?.dispose(); mm.dispose(); } }); }
    BG = new T.Group(); X.add(BG, 0, 0, 0); stackSeg = []; stackM = []; slugs = []; fl = [];
    N = +p.N; hf = Math.min(0.95, 8.0 / (N + 0.7)); sh = hf / 0.95; const W = BX1 - BX0, Dd = BZ1 - BZ0, cx = (BX0 + BX1) / 2, cz = (BZ0 + BZ1) / 2, rS = 0.07 + 0.0007 * +p.D;
    const put = (m, x, y, z) => { BG.add(m); m.position.set(x, y, z); return m; };
    put(X.box(W, BASE + N * hf + 0.1, 0.08, wallM), cx, 0, BZ0 + 0.04);
    put(X.box(0.08, BASE + N * hf + 0.1, Dd, wallM), BX0 + 0.04, 0, cz);
    for (let i = 0; i <= N; i++) { const y = BASE + i * hf; put(X.box(W, 0.07, Dd, slabM), cx, y - 0.07, cz);
      if (i < N) { const t = X.text(`${i + 1}`, { w: 0.34, size: 56, color: "#0f172a", bg: "#f8fafc" }); put(t, BX0 + 0.32, y + hf * 0.55, BZ1 + 0.02); } }
    put(X.box(W + 0.2, 0.12, Dd + 0.2, X.mat("#475569", { r: 0.6 })), cx, BASE + N * hf, cz);
    for (let i = 0; i < N; i++) { const y = BASE + i * hf, fz = -1.85;
      // WC
      const wc = new T.Group(); put(wc, -6.55, y, fz); wc.scale.setScalar(sh);
      wc.add(X.box(0.32, 0.36, 0.5, white)); const tank = X.box(0.42, 0.42, 0.16, white); tank.position.set(0, 0.36, -0.2); wc.add(tank); const seat = X.cyl(0.2, 0.18, 0.06, white, { seg: 20 }); seat.position.set(0, 0.36, 0.06); wc.add(seat);
      // угаалтуур
      const bs = new T.Group(); put(bs, -5.55, y, fz); bs.scale.setScalar(sh);
      const ped = X.cyl(0.07, 0.09, 0.55, white, { seg: 14 }); bs.add(ped); const bb = X.lathe([[0.04, 0], [0.22, 0.04], [0.28, 0.15], [0.3, 0.17]], white, { seg: 24 }); bb.position.y = 0.55; bs.add(bb);
      const tap = X.cyl(0.02, 0.02, 0.14, chrome, { seg: 8 }); tap.position.set(0, 0.7, -0.22); bs.add(tap);
      // шүршүүр
      const shw = new T.Group(); put(shw, -4.5, y, fz + 0.05); shw.scale.setScalar(sh);
      shw.add(X.box(0.62, 0.06, 0.62, white)); const sp = X.cyl(0.015, 0.015, 0.75, chrome, { seg: 8 }); sp.position.set(0.24, 0.06, -0.26); shw.add(sp); const hd = X.cyl(0.06, 0.04, 0.03, chrome, { seg: 12 }); hd.position.set(0.24, 0.78, -0.2); shw.add(hd);
      // гал тогооны угаалтуур
      const kt = new T.Group(); put(kt, -3.35, y, fz + 0.05); kt.scale.setScalar(sh);
      kt.add(X.box(0.8, 0.62, 0.5, X.mat("#e7e5e4", { r: 0.6 }))); const top = X.box(0.84, 0.04, 0.54, X.mat("#57534e", { r: 0.4 })); top.position.y = 0.62; kt.add(top); const sk = X.box(0.4, 0.03, 0.32, chrome); sk.position.set(0, 0.655, 0); kt.add(sk);
      // салбар шугам (давхрын хучилтын дээгүүр, налуутай)
      const br = X.cyl(0.035, 0.035, 1, pvcM, { seg: 10 }); BG.add(br); seg(br, -6.55, y + 0.05, -2.1, SX, y + 0.02, -2.1);
      const tee = X.cyl(0.04, 0.04, 1, pvcM, { seg: 10 }); BG.add(tee); seg(tee, SX - 0.02, y + 0.02, -2.1, SX, y + 0.02, SZ);
      const mk = X.sphere(0.07, X.mat("#f59e0b", { e: "#f59e0b", ei: 0.6 }), { seg: 10 }); put(mk, -5.55, y + 0.62 * sh, fz + 0.22); mk.visible = false;
      fl.push({ y, mk }); }
    // босоо шугам: давхар бүрийн хэсэг өөрийн материалтай (даралтын өнгө)
    for (let i = 0; i <= N; i++) { const y0 = i === 0 ? 0.25 : BASE + (i - 0.0) * hf - 0.07 + 0.0, y1 = i === N ? BASE + N * hf + (p.vent === "open" || p.vent === "sec" ? 0.75 : p.vent === "aav" ? -0.05 : -0.18) : BASE + (i + 1) * hf - 0.07;
      const m = new T.MeshStandardMaterial({ color: X.col("#cbd5e1"), roughness: 0.25, transparent: true, opacity: 0.6, depthWrite: false, side: T.DoubleSide }); stackM.push(m);
      const s = X.cyl(rS, rS, 1, m, { seg: 18, open: true }); BG.add(s); seg(s, SX, i === 0 ? 0.25 : y0, SZ, SX, y1, SZ); s.scale.x = s.scale.z = 1; stackSeg.push(s);
      X.tag(s, `Босоо шугам DN${p.D} — өнгө: агаарын даралт (цэнхэр — сөрөг, улаан — эерэг)`); }
    const topY = BASE + N * hf;
    if (p.vent === "open" || p.vent === "sec") { const cap = X.cyl(rS * 1.6, rS * 1.6, 0.06, X.mat("#475569"), { seg: 16 }); put(cap, SX, topY + 0.82, SZ); for (const a of [0, 1, 2, 3]) { const l = X.cyl(0.012, 0.012, 0.08, X.mat("#475569"), { seg: 6 }); put(l, SX + Math.cos(a * Math.PI / 2) * rS * 1.3, topY + 0.75, SZ + Math.sin(a * Math.PI / 2) * rS * 1.3); } }
    if (p.vent === "aav") { const av = X.cyl(rS * 1.25, rS * 1.25, 0.22, X.mat("#16a34a", { r: 0.5 }), { seg: 18 }); put(av, SX, topY - 0.07, SZ); X.tag(av, "Агаар оруулах хавхлага (AAV): сөрөг даралтад нээгдэж агаар оруулна, эерэгт хаагдаж үнэр гаргахгүй"); }
    if (p.vent === "none") { const cp = X.cyl(rS * 1.15, rS * 1.15, 0.06, X.mat("#dc2626"), { seg: 16 }); put(cp, SX, topY - 0.24, SZ); X.tag(cp, "Битүү үзүүр — агаар зөвхөн сифонуудаар л орж чадна"); }
    if (p.vent === "sec") { const vx = SX + 0.33; const vs = X.cyl(rS * 0.75, rS * 0.75, 1, pvcM, { seg: 12 }); BG.add(vs); seg(vs, vx, BASE - 0.07, SZ, vx, topY + 0.3, SZ); vs.scale.x = vs.scale.z = 1;
      for (let i = 0; i < N; i++) { const c = X.cyl(0.025, 0.025, 1, pvcM, { seg: 8 }); BG.add(c); seg(c, SX, BASE + i * hf + 0.15, SZ, vx, BASE + i * hf + 0.45, SZ); }
      const j = X.cyl(0.025, 0.025, 1, pvcM, { seg: 8 }); BG.add(j); seg(j, vx, topY + 0.3, SZ, SX, topY + 0.55, SZ); }
    for (let k = 0; k < 16; k++) { const s = X.cyl(rS * 0.82, rS * 0.82, 1, slugM, { seg: 12 }); BG.add(s); s.visible = false; slugs.push(s); }
    shadow(BG);
    lbV.pos = [SX, topY + 1.15, SZ]; lbO.pos = [-5.55, BASE + (clamp(+p.obs, 1, N) - 1) * hf + 0.95 * sh, -1.6];
  }
  /* ======= загвар ======= */
  const DU = () => { const wc = p.wc === "9" ? 2.5 : 2.0, ex = p.bath ? 1.6 : 0; return wc + 0.5 + 0.6 + 0.8 + ex; };
  function design() { const sDU = DU() * +p.N, Qww = 0.5 * Math.sqrt(sDU), Qt = Math.max(Qww, p.wc === "9" ? 2.5 : 2.0), cap = p.vent === "none" ? 0 : (BD_CAP[p.D] || BD_CAP[100])[p.vent]; return { sDU, Qww, Qt, cap }; }
  let Dz = design();
  // урсгалын эх үүсвэрүүд: {k (давхар 1..N), t0, V (л) — WC; эсвэл q (л/с), dur — тогтмол}
  function sources() {
    const n = +p.N, Vwc = p.wc === "9" ? 9 : 6, out = [];
    if (p.sc === "wc1") out.push({ k: n, t0: 0.6, V: Vwc });
    else if (p.sc === "wc3") for (let i = 0; i < Math.min(3, n); i++) out.push({ k: n - i, t0: 0.6 + 1.3 * i, V: Vwc });
    else if (p.sc === "peak") { const qwc = Vwc / (1.1 * Math.E), rest = Math.max(0, Dz.Qt - qwc); out.push({ k: n, t0: 0.6, V: Vwc });
      const m = Math.max(1, Math.min(n - 1, Math.ceil(rest / 0.6))); for (let i = 0; i < m; i++) out.push({ k: n - 1 - (i % Math.max(1, n - 1)), t0: 0.2 + 0.15 * i, q: rest / m, dur: 5.5 }); }
    else { for (let i = 1; i <= n; i++) out.push({ k: i, t0: 0.5 + 0.21 * ((i * 7) % n), V: Vwc }); for (let i = 0; i < Math.min(3, n); i++) out.push({ k: n - i, t0: 0.3, q: 1.0, dur: 6 }); }
    return out;
  }
  const qOf = (s, t) => { const tau = t - s.t0; if (tau <= 0) return 0; if (s.V) { const tp = 1.1, qp = s.V / (tp * Math.E); return qp * (tau / tp) * Math.exp(1 - tau / tp); } const r = 0.8; return s.q * clamp(tau / r, 0, 1) * clamp((s.dur - tau) / r, 0, 1); };
  // коэффициентууд (DN100): p_min ≈ −(a_v·Q_max² + a_e·Q_z²) [Па], Q л/с; суурь: +a_b·Q_base²
  function coef() { const sc = Math.pow(100 / +p.D, 4), v = p.vent;
    return { av: (v === "none" ? 70 : v === "aav" ? 6 : v === "sec" ? 1.5 : 4) * sc, ae: (v === "sec" ? 4 : 7) * sc, ab: (v === "none" ? 12 : 5) * sc, p0: v === "aav" ? 35 : 0 }; }
  const S = { t: 0, run: false, src: [], a: [], b: [], u: [], pf: [], pmin: [], pmax: [], broken: [], blow: [], Qz: [], log: [], qmax: 0, tEnd: 14, res: null };
  function initTraps() { const n = +p.N, s0 = +p.seal / 1000; S.a = []; S.b = []; S.u = []; S.pf = []; S.pmin = []; S.pmax = []; S.broken = []; S.blow = []; S.Qz = [];
    for (let i = 0; i < n; i++) { S.a.push(s0); S.b.push(s0); S.u.push(0); S.pf.push(0); S.pmin.push(0); S.pmax.push(0); S.broken.push(false); S.blow.push(false); S.Qz.push(0); } }
  const LW = 0.25, ZETA = 0.12, OM = Math.sqrt(2 * G / LW);
  function pressures(t, out) { // давхар бүрийн (салбарын холболтын түвшин) агаарын даралт, Па
    const n = +p.N, cf = coef(); let qmax = 0; const Qb = flowAt(t, 0);
    for (let j = 1; j <= n; j++) { const q = flowAt(t, j); S.Qz[j - 1] = q; if (q > qmax) qmax = q; } if (Qb > qmax) qmax = Qb;
    const plug = Dz.cap > 0 && qmax > Dz.cap ? 1 + 3 * Math.pow(qmax / Dz.cap - 1, 2) : 1;
    const top = -(cf.av * qmax * qmax + (cf.p0 && qmax > 0.05 ? cf.p0 : 0)) * plug;
    for (let j = 1; j <= n; j++) { const q = S.Qz[j - 1], hz = (j - 1) * HF; out[j - 1] = top - cf.ae * q * q * plug + cf.ab * Qb * Qb * plug * Math.exp(-hz / 4); }
    S.qmax = Math.max(S.qmax, qmax); return qmax;
  }
  function flowAt(t, j) { // j давхрын түвшинд (дээрээс ирсэн) босоо шугамын урсгал, л/с; j = 0 — суурь
    let q = 0; for (const s of S.src) { if (s.k <= j) continue; const delay = 0.35 + ((s.k - j) * HF) / VT; q += qOf(s, t - delay); } return q; }
  const Pn = new Float64Array(16);
  function stepTraps(h) {
    S.t += h; pressures(S.t, Pn); const n = +p.N, s0 = +p.seal / 1000, c = 2 * ZETA * OM;
    for (let i = 0; i < n; i++) {
      S.pf[i] += (Pn[i] - S.pf[i]) * Math.min(1, h / 0.12); const pr = S.pf[i]; if (pr < S.pmin[i]) S.pmin[i] = pr; if (pr > S.pmax[i]) S.pmax[i] = pr;
      let a = S.a[i], b = S.b[i], u = S.u[i];
      u += h * ((G * (a - b) - pr / RHO) / LW - c * u); a -= u * h; b += u * h;
      if (b > s0) b = s0; // гадагшаа (босоо шугам руу) асгарч хаалтын ус алдагдана
      if (a > s0 + 0.12) { a = s0 + 0.12; u = Math.max(u, 0); }
      if (a < 0) { a = 0; if (u > 0) u = 0; S.broken[i] = true; }
      if (b < 0) { b = 0; if (u < 0) u = 0; S.blow[i] = true; }
      S.a[i] = a; S.b[i] = b; S.u[i] = u;
    }
  }
  const seal = (i) => (S.a[i] + S.b[i]) / 2;
  /* ---------- дүрслэл ---------- */
  const cN = phex("#cbd5e1"), cLo = phex("#2563eb"), cHi = phex("#ef4444");
  function vis() {
    const n = +p.N, s0 = +p.seal / 1000;
    for (let i = 0; i <= n; i++) { const pr = S.pf[Math.min(i, n - 1)] || 0, w = clamp(Math.abs(pr) / 400, 0, 1), cc = pr < 0 ? cLo : cHi; stackM[i]?.color.setRGB(lerp(cN[0], cc[0], w), lerp(cN[1], cc[1], w), lerp(cN[2], cc[2], w)); }
    // ус «бүлүүр»: толгой нь VT хурдаар унана, сүүл нь юүлэлт дууссаны дараа салбараас салж унана
    let k = 0; const mpu = hf / HF;
    for (const s of S.src) { if (k >= slugs.length) break; const tau = S.t - s.t0 - 0.35; if (tau <= 0) continue;
      const yk = BASE + (s.k - 1) * hf + 0.02, dur = s.V ? 3.0 : s.dur, yHead = yk - tau * VT * mpu, yTail = yk - Math.max(0, tau - dur) * VT * mpu;
      const y0 = Math.max(0.27, yHead), y1 = Math.min(yk, yTail); if (y1 > y0 + 0.01) { const sl = slugs[k++]; sl.visible = true; sl.position.set(SX, y0, SZ); sl.scale.set(1, y1 - y0, 1); } }
    for (; k < slugs.length; k++) slugs[k].visible = false;
    const qb = flowAt(S.t, 0); outW.visible = qb > 0.05; if (outW.visible) { seg(outW, SX, 0.2, SZ, 0.0, 0.16, SZ); outW.scale.set(0.09, Math.hypot(SX, 0.04), clamp(qb / 4, 0.2, 1) * 0.1); }
    // томруулсан сифон
    const o = clamp(+p.obs, 1, n) - 1, a = S.a[o] ?? s0, b = S.b[o] ?? s0;
    wIn.scale.y = Math.max(0.001, rt + a * 10 * TM); wOut.scale.y = Math.max(0.001, rt + b * 10 * TM); tBub.set(S.broken[o] && S.run ? 1 : 0);
    fl.forEach((f, i) => { f.mk.visible = i === o; });
    setL(lbT, `${o + 1}-р давхрын сифон: ${S.broken[o] ? `хаалт ТАСАРСАН (агаар нэвтэрсэн) · үлдсэн ус ${nf(seal(o) * 1000, 0)} мм` : `хаалт ${nf(seal(o) * 1000, 0)} мм`} · p = ${nfs(S.pf[o] || 0, 0)} Па`);
    lbT.el.style.background = S.broken[o] || seal(o) < 0.025 ? "#dc2626" : ""; lbT.el.style.color = S.broken[o] || seal(o) < 0.025 ? "#fff" : "";
    setL(lbV, p.vent === "none" ? "Агааржуулалтгүй" : p.vent === "aav" ? "AAV" : p.vent === "sec" ? "Хоёрдогч агааржуулалт" : "Агааржуулах үзүүр");
    setL(lbO, `Ажиглах: ${o + 1}-р давхар`);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, n = +p.N, s0 = +p.seal;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `DN${p.D} · ${n} давхар · ΣDU = ${nf(Dz.sDU, 1)} · Q_ww = ${nf(Dz.Qww, 2)} л/с · Q_max = ${Dz.cap ? nf(Dz.cap, 1) : "—"} л/с · t = ${nf(S.t, 1)} с`, 18, 26, { f: F(21, 800), c: "#e2e8f0" });
    const lim = Math.max(500, ...S.pmin.map((v) => -v), ...S.pmax) * 1.08;
    const cur = [], mn = [], mx = []; for (let i = 0; i < n; i++) { const z = i * HF; cur.push([S.pf[i] || 0, z]); mn.push([S.pmin[i], z]); mx.push([S.pmax[i], z]); }
    gplot(c, 8, 44, 470, H - 52, [{ pts: mn, c: "#60a5fa", w: 2, dash: [6, 4] }, { pts: mx, c: "#f97316", w: 2, dash: [6, 4] }, { pts: cur, c: "#f8fafc", w: 3, dots: 4 }],
      { xr: [-lim, Math.max(200, lim * 0.5)], yr: [-1, Math.max(3, (n - 1) * HF + 1)], xl: "p, Па", yl: "өндөр, м", fs: 17, nx: 4, lines: [{ x: -RHO * G * s0 / 1000, n: `−ρg·${s0} мм`, c: "#f43f5e" }, { x: 0, c: "#64748b" }] });
    txt(c, "Сифоны үлдсэн хаалт, мм", 500, 62, { f: F(19, 800), c: "#93c5fd" });
    const bx = 560, bw = W - bx - 30, rowH = Math.min(26, (H - 100) / n);
    for (let i = 0; i < n; i++) { const y = H - 30 - (i + 1) * rowH, v = seal(i) * 1000, br = S.broken[i]; txt(c, `${i + 1}`, bx - 10, y + rowH / 2, { f: F(15, 700), c: "#94a3b8", a: "right" });
      c.fillStyle = "#1e293b"; c.fillRect(bx, y + 2, bw, rowH - 4); c.fillStyle = br ? "#dc2626" : v < 25 ? "#f59e0b" : "#22c55e"; c.fillRect(bx, y + 2, bw * clamp(v / s0, 0, 1), rowH - 4);
      if (br) txt(c, `тасарсан · ${nf(v, 0)} мм`, bx + 6, y + rowH / 2, { f: F(14, 800), c: "#fff" }); }
    const x25 = bx + bw * 25 / s0; c.strokeStyle = "#f43f5e"; c.setLineDash([6, 4]); c.lineWidth = 2; c.beginPath(); c.moveTo(x25, 80); c.lineTo(x25, H - 28); c.stroke(); c.setLineDash([]);
    txt(c, "25 мм", x25, H - 14, { f: F(14, 800), c: "#f43f5e", a: "center" }); txt(c, `${s0} мм`, bx + bw, H - 14, { f: F(14, 800), c: "#94a3b8", a: "right" });
    mon.refresh();
  }
  function cfgChart() { const s0 = +p.seal; X.chartCfg({ x: "Хугацаа t, с", y: "Агаарын даралт p, Па", type: "line", xr: [0, S.tEnd], yr: undefined, series: [{ n: `${clamp(+p.obs, 1, +p.N)}-р давхар`, c: "#2563eb" }, { n: "Хамгийн доод давхар", c: "#e11d48" }],
    lines: [{ y: -RHO * G * s0 / 1000, n: `−ρg·h_s (${s0} мм)`, c: "#e11d48" }, { y: -RHO * G * 0.025, n: "−245 Па (25 мм)", c: "#f59e0b" }, { y: 0, c: "#94a3b8" }] }); }
  function rebuild() { Dz = design(); buildBuilding(); TG = trapGeo(+p.seal / 1000); initTraps(); S.t = 0; S.run = false; S.log = []; S.qmax = 0; cfgChart(); X.plotClear(); vis(); drawMon(); }
  function start() { Dz = design(); initTraps(); S.src = sources(); S.t = 0; S.run = true; S.log = []; S.qmax = 0; S.tEnd = Math.max(...S.src.map((s) => s.t0 + (s.dur || 6))) + 4; cfgChart(); X.plotClear(); }
  function finish() {
    S.run = false; const n = +p.N; let wi = 0; for (let i = 1; i < n; i++) if (seal(i) < seal(wi)) wi = i; let pi = 0; for (let i = 1; i < n; i++) if (S.pmin[i] < S.pmin[pi]) pi = i;
    const nb = S.broken.filter(Boolean).length, blow = S.blow.findIndex(Boolean), minSeal = seal(wi) * 1000, ok = !nb && minSeal >= 25 && blow < 0, capOk = Dz.cap > 0 && S.qmax <= Dz.cap + 1e-9;
    X.row([String(n), nf(Dz.sDU, 1), nf(Dz.Qww, 2), Dz.cap ? nf(Dz.cap, 1) : "—", (BD_VENT[p.vent] || "").split(" (")[0].split(" —")[0], BD_SC[p.sc].split(":")[0], nf(S.qmax, 2), `${nfs(S.pmin[pi], 0)} (${pi + 1})`, nb ? `${nf(minSeal, 0)} (${nb} давхарт тасарсан)` : nf(minSeal, 0), ok ? "Хангана" : "Хангахгүй"]);
    X.step(2); if (p.vent !== "none") X.step(3); if (p.sc === "over") X.step(4); X.step(5);
    X.result(`${BD_SC[p.sc]}: босоо шугамын оргил урсгал <b>${nf(S.qmax, 2)} л/с</b> (чадал ${Dz.cap ? nf(Dz.cap, 1) + " л/с" : "— агааржуулалтгүй"}${Dz.cap && !capOk ? " — <b>хэтэрсэн</b>" : ""}). Хамгийн их сөрөг даралт <b>${nfs(S.pmin[pi], 0)} Па</b> (${pi + 1}-р давхар) ≈ ${nf(-S.pmin[pi] / (RHO * G) * 1000, 0)} мм ус. ` +
      (nb ? `<b>${nb} давхрын сифоны хаалт бүрэн сорогдож</b> бохирын хий өрөөнд орох замтай боллоо. ` : `Хамгийн бага үлдсэн хаалт <b>${nf(minSeal, 0)} мм</b> (${wi + 1}-р давхар) ${minSeal >= 25 ? "≥ 25 мм ✔" : "&lt; 25 мм ✘"}. `) +
      (blow >= 0 ? `${blow + 1}-р давхарт эерэг даралт хаалтыг түлхэж агаар өрөөнд гарав — доод давхрыг тусад нь гаргах шаардлагатай. ` : "") +
      (p.vent === "none" ? (nb || minSeal < 25 ? "Шийдэл: босоо шугамыг дээвэр давуулан агааржуулах эсвэл AAV суурилуулна." : "Энэ ачаалалд хаалт хадгалагдсан ч олон давхрын агааржуулалтгүй босоо шугамыг норм зөвшөөрөхгүй — илүү их ачаалалд тасарна.") : ok ? "Агааржуулалт хангалттай." : "Шийдэл: D-г ихэсгэх, хоёрдогч агааржуулалт хийх, ачааллыг хуваарилах."));
  }
  const I = {
    title: "Барилгын ариутгах татуурга: DU, босоо шугамын чадал, сифоны хаалт сорогдох, агааржуулалт / AAV",
    goal: "Олон давхар орон сууцны ариутгах татуургын <b>босоо шугамд</b> сантехникийн хэрэгслийн <b>DU</b>-аар тооцооны зарцуулалт Q_ww = K·√ΣDU-г олж шугамын чадалтай харьцуулна; их хэмжээний ус юүлэлтийн үед уналтын «бүлүүр» агаарыг соруулж <b>сөрөг даралт</b> үүсгэн <b>50 мм-ийн сифоны хаалтыг</b> хэрхэн сорж тасалдгийг ажиглаж, <b>агааржуулах босоо шугам</b> ба <b>агаар оруулах хавхлага (AAV)</b> үүнээс хэрхэн сэргийлэхийг туршина.",
    kit: ["Олон давхар барилгын босоо шугамын зүсэлтийн загвар (2…12 давхар)", "Давхар бүрт: WC (6/9 л), угаалтуур, шүршүүр, гал тогооны угаалтуур", "Босоо шугам DN75…150 (ПВХ), салбар шугам DN50", "Дээвэр давсан агааржуулах үзүүр, AAV (EN 12380), хоёрдогч агааржуулах шугам",
      "Агаарын даралтын мэдрэгчүүд (±1000 Па) давхар бүрт", "4 дахин томруулсан тунгалаг сифон (хаалт 50/75 мм)"],
    theory: `<p><b>Тооцооны зарцуулалт</b> (EN 12056-2, I систем): Q_ww = K·√ΣDU, орон сууцанд K = 0.5. DU: WC 6 л — 2.0, 9 л — 2.5; угаалтуур 0.5; шүршүүр 0.6; гал тогооны угаалтуур 0.8; ванн 0.8; угаалгын машин 0.8. Q_ww нь хамгийн том DU-тай хэрэгслийн урсгалаас багагүй.</p>
      <p><b>Босоо шугамын чадал</b> (анхдагч агааржуулалт): DN75 ≈ 1.8, DN100 — 4.0, DN125 — 5.8, DN150 — 9.5 л/с; хоёрдогч агааржуулалттай DN100 — 5.6 л/с. Агааржуулалтгүй олон давхар босоо шугамыг зөвшөөрдөггүй.</p>
      <p><b>Даралт</b>: уналтын ус (цагираг урсгал) агаарыг дагуулж (агаар/ус ≈ 10…20), дээд үзүүрээр агаар орох эсэргүүцэл ба үрэлтээс <b>сөрөг даралт</b> (≈ −(a_v·Q² + a_e·Q²)), доод тохойд <b>эерэг даралт</b> үүснэ. Загварт DN-ийн нөлөө (100/D)⁴-ээр орно.</p>
      <p><b>Сифоны хаалт</b>: U хоолойн усны багана L·dU/dt = g(a − b) − p/ρ − c·U (ω = √(2g/L) ≈ 9 рад/с). Босоо шугам тал руу асгарсан ус алдагдана; оролтын түвшин хаалтын доод цэгт хүрвэл <b>хаалт тасарна</b> (|p| ≥ ρ·g·h_s ≈ 490 Па, h_s = 50 мм). Шаардлага: үйл ажиллагааны дараа ≥ 25 мм үлдэх (EN 12056-2), даралтын хэлбэлзэл ≈ ±375 Па-аас хэтрэхгүй.</p>`,
    safety: "Ариутгах татуургын хий (H₂S, CH₄) хортой, тэсрэх аюултай — сифоны хаалт тасарсан өрөөнд агааржуулна. Босоо шугамын цэвэрлэх нүхийг нээхийн өмнө дээд давхруудын хэрэглээг зогсооно. Дээвэр давсан агааржуулах үзүүрийг цонх, агааржуулалтын сорох нүхнээс ≥ 3 м зайд байрлуулна.",
    steps: ["Давхрын тоо, хэрэгслээр ΣDU ба Q_ww-г тодорхойл", "Босоо шугамын D, агааржуулалтын төрлөөр чадал Q_max-тай харьцуул", "Агааржуулалтгүй үед WC-үүдийг угааж сифоны хаалтыг ажигла", "Агааржуулах үзүүр / AAV / хоёрдогч агааржуулалттай давт", "Хэт ачаалал ба доод давхрын эерэг даралтыг шалга", "Үр дүнг бүртгэж дүгнэ"],
    params: [
      { k: "N", n: "Давхрын тоо", min: 2, max: 12, step: 1, v: 9 },
      { k: "wc", n: "WC-ийн савны эзэлхүүн", opts: [["6", "6 л (DU 2.0)"], ["9", "9 л (DU 2.5)"]], v: "6" },
      { k: "bath", n: "Ванн + угаалгын машин (давхар бүрт)", bool: true, v: false },
      { k: "D", n: "Босоо шугамын диаметр", opts: [["75", "DN75"], ["100", "DN100"], ["125", "DN125"], ["150", "DN150"]], v: "100" },
      { k: "vent", n: "Агааржуулалт", opts: Object.entries(BD_VENT), v: "none" },
      { k: "seal", n: "Сифоны хаалтын гүн h_s", opts: [["50", "50 мм"], ["75", "75 мм"]], v: "50" },
      { k: "sc", n: "Ус юүлэлт", opts: Object.entries(BD_SC), v: "wc3" },
      { k: "obs", n: "Ажиглах давхар", min: 1, max: 12, step: 1, v: 7 },
    ],
    actions: [{ k: "go", n: "Ус юүлэх", icon: "drop", pri: true }, { k: "refill", n: "Сифонуудыг дүүргэх", icon: "reset" }],
    chart: { x: "Хугацаа t, с", y: "Агаарын даралт p, Па", type: "line", series: [{ n: "ажиглах давхар", c: "#2563eb" }, { n: "доод давхар", c: "#e11d48" }] },
    cols: ["Давхар", "ΣDU", "Q_ww, л/с", "Q_max, л/с", "Агааржуулалт", "Ачаалал", "Q оргил, л/с", "p_min, Па (давхар)", "Үлдсэн хаалт, мм", "Дүгнэлт"],
    view: { pos: [-1.6, 7.0, 16.2], target: [-1.6, 3.5, -0.6] },
    reset() { rebuild(); X.result(null); },
    onParam(k) {
      if (k === "obs") { if (+p.obs > +p.N) X.setParam("obs", +p.N); vis(); cfgChart(); lbO.pos = [-5.55, BASE + (clamp(+p.obs, 1, +p.N) - 1) * hf + 0.95 * sh, -1.6]; return; }
      if (k === "N" && +p.obs > +p.N) X.setParam("obs", +p.N);
      if (k === "sc" && !S.run) { Dz = design(); return; }
      rebuild(); if (k === "N" || k === "wc" || k === "bath") X.step(0); if (k === "D" || k === "vent") X.step(1);
    },
    onAction(k) {
      if (k === "go") { if (S.run) { X.note("Ус урсаж байна — дуусахыг хүлээнэ үү"); return; } const broken = S.broken.some(Boolean); start(); if (broken) X.note("Сифонуудыг дахин дүүргээд эхлүүлэв"); return; }
      if (k === "refill") { if (S.run) { X.note("Ус урсаж байна — дууссаны дараа сифонуудыг дүүргэнэ"); return; } initTraps(); S.t = 0; S.run = false; vis(); drawMon(); X.note("Бүх сифоныг дүүргэв (h_s = " + p.seal + " мм)"); }
    },
    tick(dt) {
      if (!S.run) return;
      const h = 0.002, n = Math.round(Math.min(dt, 0.05) * 1.2 / h); for (let i = 0; i < n; i++) stepTraps(h);
      const o = clamp(+p.obs, 1, +p.N) - 1; const last = S.log[S.log.length - 1];
      if (!last || S.t - last[0] >= 0.05) { S.log.push([+S.t.toFixed(3), +S.pf[o].toFixed(1), +S.pf[0].toFixed(1)]); X.plotSet(0, S.log.map((q) => [q[0], q[1]])); X.plotSet(1, S.log.map((q) => [q[0], q[2]])); }
      vis(); if ((S.mt = (S.mt || 0) + dt) > 0.1) { S.mt = 0; drawMon(); }
      if (S.t >= S.tEnd) { finish(); vis(); drawMon(); }
    },
    read() {
      const o = clamp(+p.obs, 1, +p.N) - 1;
      return [["ΣDU (давхар бүр " + nf(DU(), 1) + ")", nf(Dz.sDU, 1)], ["Q_ww = 0.5·√ΣDU", nf(Dz.Qww, 2), "л/с"], ["Босоо шугамын чадал Q_max", Dz.cap ? nf(Dz.cap, 1) : "агааржуулалтгүй", Dz.cap ? "л/с" : ""],
        ["Ачааллын зэрэг Q_ww/Q_max", Dz.cap ? nf(Dz.Qt / Dz.cap * 100, 0) : "—", "%"], ["Босоо шугамын урсгал (одоо)", nf(flowAt(S.t, 0), 2), "л/с"], [`p (${o + 1}-р давхар)`, nfs(S.pf[o] || 0, 0), "Па"],
        [`Сифоны хаалт (${o + 1}-р давхар)`, S.broken[o] ? "тасарсан" : nf(seal(o) * 1000, 0), S.broken[o] ? "" : "мм"], ["Тасарсан сифон", String(S.broken.filter(Boolean).length)]];
    },
    busy: () => S.run,
    snap: () => ({ t: +S.t.toFixed(3), run: S.run, a: S.a.map((v) => +v.toFixed(5)), b: S.b.map((v) => +v.toFixed(5)), br: S.broken.slice(), pmin: S.pmin.map((v) => +v.toFixed(1)), log: S.log.slice(-200) }),
    load(s) {
      if (!s) return; rebuild(); const n = +p.N;
      if (Array.isArray(s.a) && s.a.length === n) { S.a = s.a.slice(); S.b = (s.b || s.a).slice(); S.broken = (s.br || []).slice(0, n); while (S.broken.length < n) S.broken.push(false); S.pmin = (s.pmin || S.pmin).slice(0, n); }
      S.log = Array.isArray(s.log) ? s.log : []; S.t = +s.t || 0; if (s.run) { S.src = sources(); S.run = true; S.tEnd = Math.max(...S.src.map((q) => q.t0 + (q.dur || 6))) + 4; }
      X.plotSet(0, S.log.map((q) => [q[0], q[1]])); X.plotSet(1, S.log.map((q) => [q[0], q[2]])); vis(); drawMon();
    },
    dispose() { stackM.forEach((m) => m.dispose()); K.free(); },
  };
  return I;
}

/* ======================= pump — насосны туршилтын стенд ======================= */
// Консол насос (жишээ 65-160, n₀ = 2900 эрг/мин, 50 Гц): H = 36 + 0.2Q − 0.11Q² (м, Q л/с); гол дээрх чадал P₂ = 2.0 + 0.19Q − 0.002Q² (кВт) —
// хаалттай үед ≈ 2 кВт (BEP-ийн ≈ 55 %), η = ρgQH/P₂ (BEP ≈ 9 л/с, η ≈ 72 %); NPSHr = 1.5 + 0.015Q² (3 %-ийн напорын уналтаар)
const PU = { H0: 36, b: 0.2, c: 0.11, P0: 2.0, P1: 0.19, P2: 0.002, n0: 2900, N0: 1.5, Nk: 0.015, em: 0.87, ev: 0.97 };
const puH = (Q) => PU.H0 + PU.b * Q - PU.c * Q * Q;
const puP = (Q) => Math.max(0.3, PU.P0 + PU.P1 * Math.max(Q, 0) - PU.P2 * Q * Q);
const puNr = (Q) => PU.N0 + PU.Nk * Q * Q;
function PUMP(X) {
  const p = X.p, K = keeper();
  const steel = X.mat("#64748b", { m: 0.55, r: 0.4 }), pipeM = X.mat("#475569", { m: 0.5, r: 0.4 }), blueM = X.mat("#1d4ed8", { m: 0.35, r: 0.4 }), motM = X.mat("#334155", { m: 0.35, r: 0.45 }), redM = X.mat("#b91c1c", { r: 0.5 });
  const ZP = [-0.75, 0.95], WL = 1.45;
  /* ---------- сав ---------- */
  const tank = X.add(X.box(2.4, 2.0, 2.7, K.k(own(X, "#dbeafe", { op: 0.22, r: 0.05 }))), -6.1, 0, 0); X.tag(tank, "Хүлээн авах сав (акрил, 12 м³ — загвар): сорох өндрийг насосны тавцангийн өндрөөр тохируулна");
  const tw = X.add(X.box(2.3, WL, 2.6, K.k(own(X, "#3b82f6", { op: 0.5, r: 0.15 }))), -6.1, 0.02, 0);
  X.add(X.box(2.5, 0.06, 2.8, steel), -6.1, 0, 0);
  const strainer = X.add(X.cyl(0.16, 0.16, 0.3, X.mat("#a3a3a3", { m: 0.7 }), { seg: 14 }), -5.6, 0.12, 0); X.tag(strainer, "Шүүртэй буцах хавхлага (foot valve)");
  const fall = X.add(X.cyl(0.07, 0.05, 1, K.k(own(X, "#60a5fa", { op: 0.7 })), { seg: 10 }), -6.6, WL, -1.0);
  /* ---------- тавцан, насос ---------- */
  const plat = new T.Group(); X.add(plat, 0, 0, 0);
  const deck = X.box(2.9, 0.1, 3.1, steel); plat.add(deck);
  const legs = []; for (const [x, z] of [[-3.3, -1.35], [-0.9, -1.35], [-3.3, 1.55], [-0.9, 1.55]]) { const l = X.box(0.12, 1, 0.12, steel); l.position.set(x, 0, z); X.g.add(l); legs.push(l); }
  const pumps = ZP.map((z, k) => { const g = new T.Group(); plat.add(g); g.position.z = z;
    const bp = X.box(2.4, 0.12, 0.8, motM); bp.position.set(-1.95, -0.55, 0); g.add(bp);
    const ped = X.box(0.4, 0.36, 0.4, blueM); ped.position.set(-2.75, -0.43, 0); g.add(ped);
    const vol = X.cyl(0.42, 0.42, 0.32, blueM, { seg: 32 }); vol.rotation.z = Math.PI / 2; vol.position.set(-2.6, 0, 0); g.add(vol);
    const lip = X.cyl(0.16, 0.42, 0.2, blueM, { seg: 24 }); lip.rotation.z = Math.PI / 2; lip.position.set(-2.92, 0, 0); g.add(lip);
    const brg = X.cyl(0.14, 0.14, 0.4, blueM, { seg: 16 }); brg.rotation.z = -Math.PI / 2; brg.position.set(-2.6, 0, 0); g.add(brg);
    const cpl = new T.Group(); cpl.position.set(-2.12, 0, 0); g.add(cpl);
    const cd = X.cyl(0.13, 0.13, 0.12, X.mat("#f59e0b", { m: 0.5 }), { seg: 6 }); cd.rotation.z = -Math.PI / 2; cpl.add(cd);
    for (let i = 0; i < 3; i++) { const sp = X.box(0.04, 0.24, 0.05, X.mat("#111827")); sp.position.set(0.06, -0.12, 0); const h = new T.Group(); h.rotation.x = i * Math.PI * 2 / 3; h.add(sp); cpl.add(h); }
    const guard = X.box(0.36, 0.34, 0.36, K.k(own(X, "#facc15", { op: 0.35 }))); guard.position.set(-2.1, -0.17, 0); g.add(guard);
    const mot = X.cyl(0.36, 0.36, 1.15, motM, { seg: 24 }); mot.rotation.z = -Math.PI / 2; mot.position.set(-1.92, 0, 0); g.add(mot);
    for (let i = 0; i < 8; i++) { const fn = X.box(1.05, 0.04, 0.06, motM); const h = new T.Group(); h.position.set(-1.25, 0, 0); h.rotation.x = i * Math.PI / 4; fn.position.set(-0.52, 0.36, -0.03); h.add(fn); g.add(h); }
    const fanc = X.cyl(0.33, 0.33, 0.22, X.mat("#1f2937"), { seg: 20 }); fanc.rotation.z = -Math.PI / 2; fanc.position.set(-0.77, 0, 0); g.add(fanc);
    const jb = X.box(0.26, 0.2, 0.26, motM); jb.position.set(-1.65, 0.34, 0); g.add(jb);
    const plate = X.text(`Насос ${k + 1} · 4 кВт · 2900 эрг/мин`, { w: 1.0, size: 40, color: "#0f172a", bg: "#e2e8f0" }); plate.position.set(-1.6, 0.02, 0.37); g.add(plate);
    X.tag(g, `Насос ${k + 1}: консол төвөөс зугтах насос 65-160, цахилгаан хөдөлгүүр 4 кВт (IE3)`); return { g, cpl, vol }; });
  /* ---------- хоолой (сорох өндрөөс хамаарч байрлалаа өөрчилнө) ---------- */
  const P = []; const pipe = (r, m = pipeM) => { const c = X.cyl(r, r, 1, m, { seg: 16 }); X.g.add(c); P.push(c); return c; };
  const sRise = pipe(0.11), sHead = pipe(0.11), sMan = pipe(0.11), sBr = [pipe(0.1), pipe(0.1)], dUp = [pipe(0.085), pipe(0.085)], dHead = pipe(0.1), dMain = pipe(0.1), dBack1 = pipe(0.1), dBack2 = pipe(0.1), dDown = pipe(0.1);
  const winM = K.k(own(X, "#e0f2fe", { op: 0.3, r: 0.05 })), win = X.add(X.cyl(0.115, 0.115, 0.45, winM, { seg: 16 }), 0, 0, 0); X.tag(win, "Тунгалаг харах хэсэг — кавитацийн бөмбөлөг ажиглана");
  const bub = X.bubbles({ parent: X.g, x: 0, z: 0, r: 0.07, y0: 0, y1: 0.45, size: 0.03, n: 40, speed: 0.9, color: "#f8fafc" });
  const crossM = X.mat("#ea580c", { m: 0.4, r: 0.4 }); let cross = null;
  const fmG = new T.Group(); X.add(fmG, 0, 0, 0);
  { const fb = X.cyl(0.17, 0.17, 0.7, X.mat("#0f766e", { m: 0.3 }), { seg: 20 }); fb.rotation.z = Math.PI / 2; fb.position.x = 0.35; fmG.add(fb); for (const x of [0, 0.7]) { const fl = X.cyl(0.22, 0.22, 0.06, steel, { seg: 20 }); fl.rotation.z = Math.PI / 2; fl.position.x = x + 0.03; fmG.add(fl); }
    const hd = X.box(0.42, 0.34, 0.3, X.mat("#134e4a")); hd.position.set(0.35, 0.15, 0); fmG.add(hd); }
  const fmS = X.screen(0.4, 0.2, { px: 200, bg: "#04120e", fg: "#7dffb2" }); fmG.add(fmS.mesh); fmS.mesh.position.set(0.35, 0.33, 0.155);
  X.tag(fmG, "Цахилгаан соронзон зарцуулга хэмжигч DN50 (±0.5 %)");
  const vG = new T.Group(); X.add(vG, 0, 0, 0);
  { const body = X.cyl(0.16, 0.16, 0.38, X.mat("#7f1d1d", { m: 0.3 }), { seg: 16 }); body.rotation.z = Math.PI / 2; body.position.x = -0.19 + 0.19; vG.add(body); body.position.x = 0.19; const bon = X.cyl(0.07, 0.07, 0.4, X.mat("#7f1d1d"), { seg: 10 }); bon.position.set(0.19, 0.12, 0); vG.add(bon); }
  const wheel = new T.Mesh(K.k(new T.TorusGeometry(0.17, 0.025, 8, 24)), redM); wheel.rotation.x = Math.PI / 2; vG.add(wheel);
  const stem = X.cyl(0.02, 0.02, 1, steel, { seg: 8 }); vG.add(stem);
  X.tag(vG, "Тохируулах (хаах) хавхлага — системийн муруйг өөрчилнө");
  const gS = dial(X, K, { r: 0.24, min: -1, max: 1.5, unit: "бар" }), gD = dial(X, K, { r: 0.24, min: 0, max: 10, unit: "бар" }); X.add(gS.g, 0, 0, 0); X.add(gD.g, 0, 0, 0);
  X.tag(gS.g, "Сорох талын вакуумметр-манометр (−1…+1.5 бар)"); const gSt = pipe(0.025, steel), gDt = pipe(0.025, steel); X.tag(gD.g, "Шахах талын манометр (0…10 бар)");
  const vfd = X.add(X.rbox(1.0, 1.7, 0.5, 0.05, X.mat("#e5e7eb", { r: 0.5 })), 0.3, 0, -2.5); X.tag(vfd, "Давтамж хувиргагч (VFD) 4 кВт — эргэлтийн хурд n = n₀·f/50");
  const vS = X.screen(0.8, 0.5, { px: 320, bg: "#06121f", fg: "#7dd3fc", align: "left" }); X.add(vS.mesh, 0.3, 1.25, -2.24);
  const mon = X.monitor({ w: 4.5, h: 2.75 }); X.add(mon.g, 4.6, 0, -2.4); X.tag(mon.g, "SCADA: H–Q, системийн муруй, ажлын цэг, NPSH");
  const lbC = X.label("", [-2.7, 3, ZP[0]], { cls: "hot" }), lbP1 = X.label("Насос 1", [0, 0, 0]), lbP2 = X.label("Насос 2", [0, 0, 0]);
  let ya = 1.5;
  function layout() {
    ya = WL + 0.3 * +p.zs; const dy = ya + 1.3, xs = -5.6, xh = -4.3, xp = -3.05, xd = -2.6;
    plat.position.y = ya; for (const l of legs) l.scale.y = Math.max(0.05, ya - 0.6);
    deck.position.set(-2.1, -0.62, 0.1);
    seg(sRise, xs, 0.27, 0, xs, ya, 0); seg(sHead, xs, ya, 0, xh, ya, 0);
    ZP.forEach((z, k) => { seg(sBr[k], xh, ya, z, xp, ya, z); seg(dUp[k], xd, ya + 0.4, z, xd, dy, z); });
    seg(sMan, xh, ya, ZP[0] - 0.1, xh, ya, ZP[1] + 0.1); // сорох коллектор
    seg(dHead, xd, dy, ZP[0] - 0.1, xd, dy, ZP[1] + 0.1); seg(dMain, xd, dy, 0.1, 3.3, dy, 0.1); seg(dBack1, 3.3, dy, 0.1, 3.3, dy, -1.9); seg(dBack2, 3.3, dy, -1.9, -6.6, dy, -1.9); seg(dDown, -6.6, dy, -1.9, -6.6, 2.3, -1.0);
    win.position.set(xp - 0.5, ya, ZP[0]); win.rotation.set(0, 0, -Math.PI / 2);
    bub.mesh.position.set(xp - 0.5, ya, ZP[0]); bub.mesh.rotation.set(0, 0, -Math.PI / 2);
    fmG.position.set(-0.8, dy, 0.1); vG.position.set(1.6, dy, 0.1); wheel.position.set(0.19, 0.45, 0); seg(stem, 0.19, 0.12, 0, 0.19, 0.45, 0);
    gS.g.position.set(-3.35, ya + 0.38, ZP[0]); gD.g.position.set(xd, dy - 0.25, ZP[0] + 0.12);
    seg(gSt, -3.35, ya + 0.05, ZP[0] + 0.07, -3.35, ya + 0.15, ZP[0] + 0.07); seg(gDt, xd, dy - 0.25, ZP[0], xd, dy - 0.25, ZP[0] + 0.13); // манометрын холбох хоолой
    lbP1.pos = [-1.9, ya + 0.65, ZP[0]]; lbP2.pos = [-1.9, ya + 0.65, ZP[1]]; lbC.pos = [-2.6, ya + 1.0, ZP[0] + 0.3];
    if (cross) { X.g.remove(cross); cross.geometry.dispose(); }
    cross = X.tube([[xd, dy - 0.3, ZP[0]], [xd + 0.55, dy - 0.3, ZP[0] + 0.4], [-3.9, ya + 0.75, ZP[1] - 0.2], [-3.9, ya, ZP[1]]], 0.075, crossM, { seg: 40 }); X.g.add(cross); X.tag(cross, "Цуваа холболтын шилжүүлэх хоолой: 1-р насосны шахалт → 2-р насосны сорох");
    cross.visible = p.cfg === "series";
    fall.position.set(-6.6, WL + 0.02, -1.0); fall.scale.y = 2.3 - WL - 0.02;
  }
  /* ======= тооцоо ======= */
  const st = { Q: 0, Qt: 0, op: null, pts: [], auto: null, ang: 0, seed: 1 };
  const r = () => +p.f / 50;
  function cavDelta(Qp, NPa) { const nr = puNr(Qp / r()) * r() * r(); return clamp(0.03 * Math.exp(2.3 * (nr - NPa)), 0, 0.95); }
  function model(Q) { // Q — системийн нийт зарцуулга, л/с
    const rr = r(), cfg = p.cfg, pat = p.site === "sea" ? 101.325 : PATM, pv = pvap(+p.tw), rhoT = 1000 - 0.0065 * Math.pow(+p.tw - 4, 2);
    const Q1 = cfg === "parallel" ? Q / 2 : Q, hfs = 0.010 * Q * Q, NPa = (pat - pv) * 1000 / (rhoT * G) - +p.zs - hfs;
    const H1 = rr * rr * puH(Q1 / rr), d1 = cavDelta(Q1, NPa), Hp1 = H1 * (1 - d1);
    const Hset = cfg === "series" ? Hp1 + rr * rr * puH(Q / rr) : Hp1;
    const ko = clamp(+p.valve / 100, 0.02, 1), kv = 0.02 * (1 / (ko * ko) - 1), kt = 0.037 + kv + 0.010, Hsys = +p.Hs + kt * Q * Q;
    const P2one = rr * rr * rr * puP(Q1 / rr) * (1 - 0.5 * d1), P2 = cfg === "single" ? P2one : P2one + rr * rr * rr * puP((cfg === "parallel" ? Q1 : Q) / rr);
    const P1 = P2 / (PU.em * PU.ev), Hu = Hset, eta = Q > 0.01 ? RHO * G * Q / 1000 * Hu / (P2 * 1000) : 0;
    return { Q, Q1, H: Hset, Hsys, kt, NPa, NPr: puNr(Q1 / rr) * rr * rr, d1, P2, P1, eta, rr, hfs, pat, pv };
  }
  function solve() { const f = (Q) => { const m = model(Q); return m.H - m.Hsys; }; let a = 0, b = 40; if (f(0) <= 0) return 0; while (f(b) > 0 && b < 80) b *= 1.5; for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; } return (a + b) / 2; }
  // хэмжилт (нийтлэг усны температур, хоолойн диаметр: сорох DN65, шахах DN50; манометрын өндрийн зөрүү Δz = 0.3 м)
  const As = Math.PI * 0.065 * 0.065 / 4, Ad = Math.PI * 0.05 * 0.05 / 4;
  function gauges(m, rn) { const vs = m.Q1 / 1000 / As, vd = m.Q1 / 1000 / Ad, n = (s) => rn ? gss(rn) * s : 0;
    const ps = -RHO * G * (+p.zs + m.hfs + vs * vs / (2 * G)) / 1000 + n(0.4), H1 = p.cfg === "series" ? m.H - m.rr * m.rr * puH(m.Q / m.rr) : m.H;
    const pd = (p.cfg === "series" ? ps + RHO * G * m.H / 1000 : ps + RHO * G * H1 / 1000) - RHO * G * 0.3 / 1000 - RHO * (vd * vd - vs * vs) / 2000 + n(0.6);
    return { ps, pd, vs, vd, Hm: (pd - ps) * 1000 / (RHO * G) + 0.3 + (vd * vd - vs * vs) / (2 * G) }; }
  /* ---------- дэлгэц, график ---------- */
  function curves() { const rr = r(), out = { pump: [], sys: [], eta: [], pw: [], npr: [], npa: [] }, qmax = p.cfg === "parallel" ? 34 : 18;
    for (let i = 0; i <= 40; i++) { const Q = qmax * rr * i / 40, m = model(Q); if (m.H > 0) out.pump.push([+Q.toFixed(3), +m.H.toFixed(3)]); out.sys.push([+Q.toFixed(3), +m.Hsys.toFixed(3)]);
      if (m.H > 0) { out.eta.push([+Q.toFixed(3), +(m.eta * 100).toFixed(2)]); out.pw.push([+Q.toFixed(3), +m.P1.toFixed(3)]); } out.npr.push([+Q.toFixed(3), +m.NPr.toFixed(3)]); out.npa.push([+Q.toFixed(3), +m.NPa.toFixed(3)]); }
    return out; }
  let CV = null;
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, m = st.op || model(0); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `${p.cfg === "single" ? "1 насос" : p.cfg === "parallel" ? "2 насос зэрэгцээ" : "2 насос цуваа"} · f = ${p.f} Гц (n = ${nf(PU.n0 * r(), 0)} эрг/мин) · хаалт ${p.valve} % · H_s = ${p.Hs} м`, 18, 26, { f: F(21, 800), c: "#e2e8f0" });
    const qx = Math.max(...CV.pump.map((q) => q[0]), 2);
    gplot(c, 6, 44, 640, H - 52, [{ pts: CV.sys, c: "#f59e0b", w: 2.5 }, { pts: CV.pump, c: "#38bdf8", w: 3 }, { pts: st.pts.map((q) => [q.Q, q.H]).sort((a, b) => a[0] - b[0]), c: "#7dffb2", w: 0, line: false, dots: 5 }],
      { xr: [0, qx * 1.02], yr: [0, Math.max(...CV.pump.map((q) => q[1]), 10) * 1.12], xl: "Q, л/с", yl: "H, м", fs: 18, over: (sx, sy) => { c.fillStyle = "#f43f5e"; c.beginPath(); c.arc(sx(st.Q), sy(m.H), 9, 0, TAU); c.fill(); txt(c, `${nf(st.Q, 2)} л/с; ${nf(m.H, 1)} м`, sx(st.Q) + 12, sy(m.H) - 14, { f: F(17, 800), c: "#fda4af" }); } });
    txt(c, "NPSH, м", 668, 62, { f: F(18, 800), c: "#93c5fd" });
    gplot(c, 650, 70, 368, H * 0.5, [{ pts: CV.npa, c: "#22c55e", w: 2.5 }, { pts: CV.npr, c: "#f43f5e", w: 2.5 }], { xr: [0, qx * 1.02], fs: 15, l: 40, nx: 3, ny: 3, over: (sx) => { c.strokeStyle = "#e2e8f0"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(sx(st.Q), 0); c.lineTo(sx(st.Q), 2000); c.stroke(); c.setLineDash([]); } });
    txt(c, "NPSHa", 1010, 84, { f: F(14, 800), c: "#22c55e", a: "right" }); txt(c, "NPSHr", 1010, 104, { f: F(14, 800), c: "#f43f5e", a: "right" });
    const L = [["η насос", nf(m.eta * 100, 1) + " %"], ["P₁", nf(m.P1, 2) + " кВт"], ["NPSHa / r", `${nf(m.NPa, 2)} / ${nf(m.NPr, 2)} м`]], y0 = 70 + H * 0.5 + 34;
    L.forEach(([a, b], i) => { txt(c, a, 662, y0 + i * 34, { f: F(17, 700), c: "#94a3b8" }); txt(c, b, 1012, y0 + i * 34, { f: FM(19, 800), c: m.d1 > 0.03 && i === 2 ? "#f43f5e" : "#7dffb2", a: "right" }); });
    if (m.d1 > 0.03) txt(c, "КАВИТАЦИ!", 835, H - 22, { f: F(26, 900), c: "#f43f5e", a: "center" });
    mon.refresh();
  }
  function cfgChart() {
    const ch = p.chart, lines = [{ x: +st.Q.toFixed(2), n: "ажлын цэг", c: "#64748b" }];
    if (ch === "eta") X.chartCfg({ x: "Q, л/с", y: "η насосны, %", type: "line", xr: undefined, yr: [0, 100], series: [{ n: "η (загвар)", c: "#16a34a" }, { n: "хэмжсэн", c: "#e11d48" }], lines });
    else if (ch === "pw") X.chartCfg({ x: "Q, л/с", y: "P₁ (сүлжээнээс), кВт", type: "line", xr: undefined, yr: undefined, series: [{ n: "P₁ (загвар)", c: "#7c3aed" }, { n: "хэмжсэн", c: "#e11d48" }], lines });
    else if (ch === "npsh") X.chartCfg({ x: "Q (нэг насосны), л/с", y: "NPSH, м", type: "line", xr: undefined, yr: undefined, series: [{ n: "NPSHa", c: "#16a34a" }, { n: "NPSHr", c: "#e11d48" }], lines: [] });
    else X.chartCfg({ x: "Q, л/с", y: "H, м", type: "line", xr: undefined, yr: undefined, series: [{ n: "насос(ууд)", c: "#2563eb" }, { n: "систем", c: "#f59e0b" }, { n: "хэмжсэн", c: "#e11d48" }], lines });
    plotAll();
  }
  function plotAll() {
    const ch = p.chart, meas = st.pts.slice().sort((a, b) => a.Q - b.Q);
    if (ch === "eta") { X.plotSet(0, CV.eta); X.plotSet(1, meas.map((q) => [q.Q, +(q.eta * 100).toFixed(2)])); }
    else if (ch === "pw") { X.plotSet(0, CV.pw); X.plotSet(1, meas.map((q) => [q.Q, +q.P1.toFixed(3)])); }
    else if (ch === "npsh") { const f = p.cfg === "parallel" ? 0.5 : 1; X.plotSet(0, CV.npa.map((q) => [+(q[0] * f).toFixed(3), q[1]])); X.plotSet(1, CV.npr.map((q) => [+(q[0] * f).toFixed(3), q[1]])); }
    else { X.plotSet(0, CV.pump); X.plotSet(1, CV.sys); X.plotSet(2, meas.map((q) => [q.Q, +q.H.toFixed(3)])); }
  }
  function recompute(keepQ) { st.Qt = solve(); if (!keepQ) st.Q = st.Qt; st.op = model(st.Q); CV = curves(); cfgChart(); drawMon(); }
  function record(tag) {
    const m = model(st.Qt), rn = rng(st.seed++ * 7919 + Math.round(st.Qt * 1000)), g = gauges(m, rn), Qm = st.Qt * (1 + gss(rn) * 0.004), P1m = m.P1 * (1 + gss(rn) * 0.008), Hm = g.Hm, eta = Qm > 0.01 ? RHO * G * Qm / 1000 * Hm / (P1m * 1000 * PU.em * PU.ev) : 0;
    st.pts.push({ Q: +Qm.toFixed(3), H: +Hm.toFixed(3), P1: P1m, eta, f: +p.f, cfg: p.cfg });
    X.row([String(p.f), String(p.valve), nf(Qm, 2), nfs(g.ps, 1), nf(g.pd, 1), nf(Hm, 2), nf(P1m, 2), nf(eta * 100, 1), `${nf(m.NPa, 2)} / ${nf(m.NPr, 2)}`, m.d1 > 0.03 ? "кавитаци" : tag || "хэвийн"]);
    plotAll(); drawMon();
  }
  function vis(dt) {
    const m = st.op; if (!m) return; const rr = r(), on2 = p.cfg !== "single";
    st.ang += dt * rr * 9; pumps[0].cpl.rotation.x = st.ang; pumps[1].cpl.rotation.x = on2 ? st.ang * 1.0 : pumps[1].cpl.rotation.x;
    const rn = m.d1 > 0.03 ? (Math.random() - 0.5) * m.d1 * 0.4 : 0, g = gauges(m);
    gS.set(g.ps / 100 + rn); gD.set(g.pd / 100 + rn);
    bub.set(clamp((m.d1 - 0.02) * 4, 0, 1));
    fall.visible = st.Q > 0.05; fall.scale.x = fall.scale.z = clamp(Math.sqrt(st.Q / 8), 0.3, 1.6);
  }
  let scrT = 0;
  function screens() { const key = nf(st.Q, 2) + "|" + p.f + "|" + nf(st.op.P1, 2) + "|" + nf(st.op.d1, 2); if (key === screens.k) return; screens.k = key; fmS.set([`Q = ${nf(st.Q, 2)} л/с`, `${nf(st.Q * 3.6, 1)} м³/ц`]); const m = st.op; vS.set([`f   ${nf(+p.f, 1)} Гц`, `n   ${nf(PU.n0 * r(), 0)} эрг/мин`, `P₁  ${nf(m.P1, 2)} кВт`, `I   ${nf(m.P1 * 1000 / (Math.sqrt(3) * 400 * 0.85), 1)} А`]);
    lbC.show(m.d1 > 0.03); setL(lbC, m.d1 > 0.03 ? `КАВИТАЦИ: NPSHa ${nf(m.NPa, 2)} < NPSHr ${nf(m.NPr, 2)} м (напор −${nf(m.d1 * 100, 0)} %)` : ""); }
  const I = {
    title: "Насосны муруй: H–Q, P–Q, η–Q, системийн муруй, ажлын цэг, давтамж хувиргагч, цуваа/зэрэгцээ, NPSH ба кавитаци",
    goal: "Төвөөс зугтах насосны туршилтын стенд дээр шахах талын хавхлагыг алхам алхмаар хааж <b>H–Q, P–Q, η–Q</b> муруйг хэмжин, <b>системийн муруй</b> H = H_s + kQ²-тэй огтлолцох <b>ажлын цэгийг</b> олно; давтамж хувиргагчаар эргэлтийн хурдыг өөрчилж <b>ижил төстэйн хуулийг</b> (Q ∝ n, H ∝ n², P ∝ n³) шалгана; хоёр насосыг <b>цуваа ба зэрэгцээ</b> холбож нийлбэр муруйг байгуулна; сорох өндрийг ихэсгэж <b>NPSHa &lt; NPSHr</b> болоход кавитаци үүсэхийг ажиглана.",
    kit: ["Консол төвөөс зугтах насос 65-160 × 2 (4 кВт, 2900 эрг/мин)", "Давтамж хувиргагч 4 кВт, ваттметр", "Цахилгаан соронзон зарцуулга хэмжигч DN50", "Вакуумметр-манометр (сорох), манометр (шахах) 0.6 анги", "Тохируулах хавхлага, шүүртэй буцах хавхлага", "Хүлээн авах сав, өргөх тавцан (сорох өндөр)", "Термометр"],
    theory: `<p><b>Насосны напор</b> (хэмжилтээр): H = (p_d − p_s)/(ρg) + Δz + (v_d² − v_s²)/(2g). <b>Ашигтай чадал</b> P_h = ρgQH; <b>ашигт үйлийн коэффициент</b> η = P_h/P₂, P₂ = P₁·η_хөд·η_VFD.</p>
      <p><b>Системийн муруй</b>: H_сис = H_s + k·Q² (H_s — статик өргөлт, k — хоолой, хавхлагын эсэргүүцэл). Ажлын цэг: H_насос(Q) = H_сис(Q).</p>
      <p><b>Ижил төстэйн хууль</b>: Q₂/Q₁ = n₂/n₁, H₂/H₁ = (n₂/n₁)², P₂/P₁ = (n₂/n₁)³, NPSHr ∝ n². Хурдаар тохируулах нь хавхлагаар боомилохоос эрчим хүч хэмнэнэ.</p>
      <p><b>Зэрэгцээ</b>: ижил H-д Q нэмэгдэнэ; <b>цуваа</b>: ижил Q-д H нэмэгдэнэ. Системийн муруй эгц бол цуваа, хавтгай бол зэрэгцээ үр ашигтай.</p>
      <p><b>NPSH</b>: NPSHa = (p_atm − p_v)/(ρg) − z_s − h_f,s; УБ-д p_atm ≈ ${nf(PATM, 1)} кПа (далайн түвшнээс 15 % бага) тул сорох өндөр бага байна. NPSHa &lt; NPSHr (напор 3 % буурах шалгуур) үед <b>кавитаци</b>: напор, η огцом буурч, дуу чимээ, чичиргээ, сэнс элэгдэнэ. Халуун ус (p_v их) NPSHa-г бууруулна.</p>
      <p><b>Барилгын даралт нэмэгдүүлэх иж бүрдэл</b> (booster set): 2–4 зэрэгцээ насос + давтамж хувиргагч, гаралтын даралтыг тогтмол барьж, нэг нь нөөц; өндөр барилга, хотын захын бүсэд ашиглана.</p>`,
    safety: "Эргэлдэх холбоос (муфт)-ыг хамгаалалтын бүрхүүлгүй ажиллуулахгүй. Насосыг хуурай (усгүй) эсвэл шахах хавхлага бүрэн хаалттай удаан ажиллуулахгүй — ус халж, битүүмжлэл гэмтэнэ. Давтамж хувиргагчийг тэжээлээс салгасны дараа ч конденсатор цэнэгтэй байдаг — 5 мин хүлээнэ. Кавитацийн горимд удаан ажиллуулахгүй.",
    steps: ["Нэг насос, 50 Гц-д хавхлагыг 100 %-аас алхмаар хааж H–Q, P₁, η-г бүртгэ", "Системийн муруй, ажлын цэгийг тодорхойл (H_s, хаалтын нээлт)", "Давтамжийг (жишээ нь 40 Гц) өөрчилж ижил төстэйн хуулийг шалга", "Хоёр насосыг зэрэгцээ, цуваа холбож нийлбэр муруйг хэмж", "Сорох өндрийг ихэсгэж (эсвэл халуун ус) NPSHa ≈ NPSHr үеийн кавитацийг ажигла", "Хэмжсэн η–Q-гаас хамгийн их ашигт үйлийн цэг (BEP)-ийг тодорхойлж дүгнэ"],
    params: [
      { k: "cfg", n: "Холболт", opts: [["single", "1 насос"], ["parallel", "2 насос зэрэгцээ"], ["series", "2 насос цуваа"]], v: "single" },
      { k: "f", n: "Давтамж f (VFD)", u: "Гц", min: 25, max: 50, step: 1, v: 50 },
      { k: "valve", n: "Шахах хавхлагын нээлт", u: "%", min: 5, max: 100, step: 1, v: 60 },
      { k: "Hs", n: "Статик өргөлт H_s", u: "м", min: 0, max: 30, step: 1, v: 10 },
      { k: "zs", n: "Сорох өндөр z_s (тэнхлэг − усны түвшин)", u: "м", min: -2, max: 8, step: 0.1, v: 0.5 },
      { k: "tw", n: "Усны температур", u: "°C", min: 5, max: 80, step: 1, v: 15 },
      { k: "site", n: "Байршил (атмосферын даралт)", opts: [["ub", `Улаанбаатар, 1350 м (${nf(PATM, 1)} кПа)`], ["sea", "Далайн түвшин (101.3 кПа)"]], v: "ub" },
      { k: "chart", n: "График", opts: [["hq", "H–Q + системийн муруй"], ["eta", "η–Q"], ["pw", "P₁–Q"], ["npsh", "NPSHa / NPSHr – Q"]], v: "hq" },
    ],
    actions: [{ k: "rec", n: "Цэг бүртгэх", icon: "plus", pri: true }, { k: "auto", n: "Муруйг автоматаар хэмжих (12 цэг)", icon: "play" }, { k: "clr", n: "Хэмжилтийг цэвэрлэх", icon: "reset" }],
    chart: { x: "Q, л/с", y: "H, м", type: "line", series: [{ n: "насос(ууд)", c: "#2563eb" }, { n: "систем", c: "#f59e0b" }, { n: "хэмжсэн", c: "#e11d48" }] },
    cols: ["f, Гц", "Нээлт, %", "Q, л/с", "p_s, кПа", "p_d, кПа", "H, м", "P₁, кВт", "η насос, %", "NPSHa / NPSHr, м", "Төлөв"],
    view: { pos: [-0.3, 7.8, 15.2], target: [-0.7, 2.0, -0.5] },
    reset() { st.pts = []; st.auto = null; st.seed = 1; layout(); recompute(); X.result(null); },
    onParam(k) {
      if (st.auto && (k === "valve" || k === "f" || k === "cfg")) { st.auto = null; X.note("Автомат хэмжилт зогсов (параметр өөрчлөгдсөн)"); }
      if (k === "zs") layout(); if (k === "cfg") { cross.visible = p.cfg === "series"; }
      recompute(true);
      if (k === "f") X.step(2); if (k === "cfg") X.step(3); if (k === "valve" || k === "Hs") X.step(1);
      const m = model(st.Qt); if ((k === "zs" || k === "tw" || k === "site") && m.d1 > 0.03) X.step(4);
    },
    onAction(k) {
      if (k === "clr") { st.pts = []; X.clearRows(); plotAll(); drawMon(); X.result(null); return; }
      if (k === "rec") { if (Math.abs(st.Q - st.Qt) > 0.05 * Math.max(st.Qt, 0.5)) { st.pend = true; X.note("Урсгал тогтворжмогц бүртгэнэ"); return; } record(); X.step(0); return; }
      if (k === "auto") { if (st.auto) return; st.auto = { i: 0, t: 0, list: [100, 80, 60, 45, 35, 27, 21, 16, 12, 9, 7, 5] }; X.setParam("valve", 100); recompute(true); return; }
    },
    tick(dt) {
      st.Q += (st.Qt - st.Q) * Math.min(1, dt / 0.5); st.op = model(st.Q); vis(dt);
      if (st.pend && Math.abs(st.Q - st.Qt) <= 0.05 * Math.max(st.Qt, 0.5)) { st.pend = false; record(); X.step(0); }
      if (st.auto) { const A = st.auto; A.t += dt; if (A.t > 0.9) { A.t = 0; if (+p.valve !== A.list[A.i]) { X.setParam("valve", A.list[A.i]); recompute(true); } else { record("авто"); A.i++; if (A.i >= A.list.length) { st.auto = null; finishAuto(); } else { X.setParam("valve", A.list[A.i]); recompute(true); } } } }
      if ((scrT += dt) > 0.25) { scrT = 0; screens(); drawMon(); }
    },
    read() {
      const m = st.op || model(0), g = gauges(m);
      return [["Ажлын цэг Q / H", `${nf(st.Q, 2)} / ${nf(m.H, 2)}`, "л/с · м"], ["Эргэлт n", nf(PU.n0 * r(), 0), "эрг/мин"], ["p_s / p_d", `${nfs(g.ps, 1)} / ${nf(g.pd, 1)}`, "кПа"], ["P₁ (сүлжээнээс)", nf(m.P1, 2), "кВт"],
        ["η насосны", nf(m.eta * 100, 1), "%"], ["Системийн k", nf(m.kt, 4), "м/(л/с)²"], ["NPSHa / NPSHr", `${nf(m.NPa, 2)} / ${nf(m.NPr, 2)}`, "м"], ["Хэвийн ажиллагаа", m.d1 > 0.03 ? `КАВИТАЦИ (H −${nf(m.d1 * 100, 0)} %)` : st.Qt <= 0.01 ? "урсгалгүй (H_s > H₀)" : "тийм"],
        ["Хэмжсэн цэг", String(st.pts.length)]];
    },
    busy: () => !!st.auto || Math.abs(st.Q - st.Qt) > 0.02,
    snap: () => ({ pts: st.pts.slice(-60) }),
    load(s) { if (s && Array.isArray(s.pts)) st.pts = s.pts; layout(); recompute(); },
    dispose() { K.free(); },
  };
  function finishAuto() {
    const pts = st.pts.filter((q) => q.f === +p.f && q.cfg === p.cfg); if (pts.length < 3) return;
    const best = pts.reduce((a, b) => b.eta > a.eta ? b : a, pts[0]), m = model(st.Qt);
    X.step(0); X.step(5);
    X.result(`H–Q муруйг ${pts.length} цэгээр хэмжив (${p.cfg === "single" ? "1 насос" : p.cfg === "parallel" ? "зэрэгцээ" : "цуваа"}, ${p.f} Гц). Хаалттай үеийн напор ≈ ${nf(Math.max(...pts.map((q) => q.H)), 1)} м, хамгийн их ашигт үйл η = <b>${nf(best.eta * 100, 1)} %</b> Q ≈ ${nf(best.Q, 2)} л/с үед (BEP). ` +
      `Ажлын цэг (хавхлага ${p.valve} %): Q = ${nf(st.Qt, 2)} л/с, H = ${nf(m.H, 1)} м. ${m.d1 > 0.03 ? "<b>Кавитаци илэрсэн</b> — сорох өндрийг бууруулах, сорох хоолойг томсгох шаардлагатай." : "NPSH-ийн нөөц " + nf(m.NPa - m.NPr, 2) + " м."} ` +
      `Ижил төстэйн хуулиар ${p.f} → 40 Гц-д Q ≈ ${nf(st.Qt * 40 / +p.f, 2)} л/с, P ≈ ${nf(m.P1 * Math.pow(40 / +p.f, 3), 2)} кВт (хоолойн эсэргүүцэл давамгай, H_s бага үед).`);
  }
  return I;
}

/* ======================= leak — акустик корреляцаар алдагдлын байрлал, DMA шөнийн урсгал ======================= */
// Сулрал α(f) = β·(f/1 кГц)^1.5 дБ/м; алдагдлын шуугианы давамгай давтамж f_c; хоолойн «бодит» хурдны тохиолдлын хазайлт
const LK_AT = { steel: { b: 0.15, fc: 800 }, di: { b: 0.18, fc: 700 }, pvc: { b: 1.0, fc: 260 }, pe: { b: 2.0, fc: 170 }, cu: { b: 0.15, fc: 900 } };
const LK_CASE = [{ f: 0.37, dc: -0.045 }, { f: 0.71, dc: 0.03 }, { f: 0.18, dc: -0.06 }, { f: 0.55, dc: 0.015 }, { f: 0.86, dc: -0.03 }];
const LK_BAND = { auto: "Автомат (материалаар)", hi: "Өндөр 300–1500 Гц", mid: "Дунд 100–600 Гц", lo: "Нам 15–250 Гц" };
// Орон сууцны хэрэглээний хоногийн хуваарь (дундаж = 1)
const PAT24 = (() => { const a = [0.25, 0.15, 0.11, 0.11, 0.13, 0.35, 0.95, 1.55, 1.6, 1.3, 1.15, 1.1, 1.15, 1.1, 1.05, 1.05, 1.1, 1.3, 1.6, 1.7, 1.5, 1.2, 0.85, 0.5], m = a.reduce((s, v) => s + v, 0) / 24; return a.map((v) => v / m); })();
const DMA = { props: 2400, Nc: 1500, Lm: 21, Lp: 3, Qavg: 10.4, legitN: 1.13 + 0.3, B0: 2.0, LK0: 1.6, dz: 5, hl: 12 };
function LEAK(X) {
  const p = X.p, K = keeper();
  const XA = -4.6, XB = 3.4, PYc = 0.62, PZ = -0.45, GY = 1.55, XL0 = -7.3, XL1 = 4.7;
  /* ---------- хөрс, зам ---------- */
  const [scv, sc] = canvas(256, 256); { const r = rng(12); sc.fillStyle = "#94704c"; sc.fillRect(0, 0, 256, 256); for (let i = 0; i < 2400; i++) { const v = 100 + r() * 70 | 0; sc.fillStyle = `rgba(${v + 30},${v},${v - 30},.5)`; sc.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2); } }
  const soilT = K.k(ctex(scv)); soilT.wrapS = soilT.wrapT = T.RepeatWrapping; soilT.repeat.set(3, 0.6);
  const soilM = K.k(own(X, "#ffffff", { map: soilT, r: 0.95 }));
  X.tag(X.add(X.box(XL1 - XL0, GY - 0.12, 1.7, soilM), (XL0 + XL1) / 2, 0, PZ - 0.85), "Хөрсний зүсэлт (элс, хайрга) — хоолой ≈ 2.5 м гүнд");
  X.add(X.box(XL1 - XL0, 0.12, 1.7, X.mat("#374151", { r: 0.9 })), (XL0 + XL1) / 2, GY - 0.12, PZ - 0.85);
  for (let x = XL0 + 0.6; x < XL1 - 0.4; x += 0.9) X.add(X.box(0.45, 0.006, 0.06, X.mat("#f8fafc")), x, GY, PZ - 0.95);
  X.add(X.box(XL1 - XL0, 0.18, 0.2, X.mat("#9ca3af", { r: 0.8 })), (XL0 + XL1) / 2, GY - 0.12, PZ - 1.6);
  const pipeM = X.mat(pm("di").col, { m: 0.4, r: 0.45 }); const pipe = X.add(X.cyl(0.17, 0.17, 1, pipeM, { seg: 20 }), 0, 0, 0); seg(pipe, XL0, PYc, PZ, XL1, PYc, PZ);
  X.tag(pipe, "Газар доорх ус дамжуулах шугам (хуваарилах магистраль)");
  /* ---------- худаг, мэдрэгч ---------- */
  const senOn = X.mat("#fde047", { e: "#fde047", ei: 0.8 }), senOff = X.mat("#facc15", { r: 0.4 });
  const sensors = [XA, XB].map((x, k) => { const g = new T.Group(); X.add(g, x, 0, PZ);
    const ch = X.box(0.8, GY - PYc + 0.05, 0.6, K.k(own(X, "#a8a29e", { op: 0.4, r: 0.8 }))); ch.position.set(0, PYc - 0.1, -0.28); g.add(ch);
    const vb = X.cyl(0.22, 0.22, 0.32, X.mat("#1e3a8a", { m: 0.4 }), { seg: 16 }); vb.position.y = PYc - 0.05; g.add(vb);
    const sp = X.cyl(0.035, 0.035, GY - PYc - 0.25, X.mat("#9ca3af", { m: 0.8 }), { seg: 8 }); sp.position.y = PYc + 0.27; g.add(sp);
    const sn = X.cyl(0.11, 0.11, 0.18, X.mat("#facc15", { r: 0.4 }), { seg: 16 }); sn.position.y = GY - 0.02; g.add(sn);
    const ant = X.cyl(0.012, 0.012, 0.42, X.mat("#111827"), { seg: 6 }); ant.position.y = GY + 0.16; g.add(ant);
    const lid = X.cyl(0.3, 0.3, 0.04, X.mat("#1f2937", { m: 0.6 }), { seg: 20 }); lid.position.set(0.0, GY - 0.02, -0.55); g.add(lid);
    X.tag(g, `Мэдрэгч ${k ? "B" : "A"}: соронзон суурьтай акселерометр хаалтын хавхлагын иш дээр (радио дамжуулагчтай)`); return g; });
  const dmaG = new T.Group(); X.add(dmaG, -6.55, GY, PZ - 0.7);
  { dmaG.add(X.rbox(0.95, 1.25, 0.7, 0.05, X.mat("#e5e7eb", { r: 0.5 }))); const scr = X.box(0.5, 0.26, 0.02, X.mat("#0f172a")); scr.position.set(0, 0.8, 0.36); dmaG.add(scr);
    const prv = X.sphere(0.13, X.mat("#dc2626", { m: 0.3 }), { seg: 12 }); prv.position.set(-0.22, 0.32, 0.36); dmaG.add(prv); }
  X.tag(dmaG, "DMA-ийн орох цэг: зарцуулга хэмжигч + даралт бууруулах хавхлага (PRV), өгөгдөл 15 мин тутам");
  const mon = X.monitor({ w: 3.4, h: 2.5 }); X.add(mon.g, 5.8, 0, -2.3); mon.g.rotation.y = -0.45; X.tag(mon.g, "Корреляторын дэлгэц: A, B сигнал ба харилцан корреляцийн функц");
  // таамаг туг, малтлага, цацрал
  const flag = new T.Group(); X.add(flag, 0, GY, PZ - 0.35); { const pole = X.cyl(0.02, 0.02, 0.9, X.mat("#e5e7eb"), { seg: 6 }); flag.add(pole); const cl = X.box(0.32, 0.2, 0.01, X.mat("#ef4444", { r: 0.5 })); cl.position.set(0.16, 0.68, 0); flag.add(cl); } flag.visible = false;
  X.tag(flag, "Корреляцаар тооцоолсон алдагдлын байрлал (газар дээр тэмдэглэв)");
  const pit = new T.Group(); X.add(pit, 0, GY, PZ - 0.5); { pit.add(X.box(1.0, 0.03, 0.9, X.mat("#1c1917", { r: 1 }))); for (const s of [-1, 1]) { const m = X.box(0.5, 0.22, 0.9, X.mat("#7c5a3a", { r: 1, flat: true })); m.position.set(s * 0.8, 0, 0); pit.add(m); } } pit.visible = false;
  X.tag(pit, "Малтлага (≈ 1.5 м урт) — таамагласан байрлалд");
  const NS = 60, spos = new Float32Array(NS * 3), sgeo = K.k(new T.BufferGeometry()); sgeo.setAttribute("position", new T.BufferAttribute(spos, 3));
  const spray = X.add(new T.Points(sgeo, K.k(new T.PointsMaterial({ color: X.col("#93c5fd"), size: 0.07, transparent: true, opacity: 0.85, depthWrite: false }))), 0, 0, 0); spray.visible = false; spray.frustumCulled = false;
  const SV = new Float32Array(NS * 4); { const r = rng(5); for (let i = 0; i < NS; i++) { SV[i * 4] = r(); SV[i * 4 + 1] = (r() - 0.5) * 0.8; SV[i * 4 + 2] = 0.8 + r() * 0.8; SV[i * 4 + 3] = (r() - 0.5) * 0.5; } }
  const pud = X.add(X.cyl(0.5, 0.5, 0.01, K.k(own(X, "#60a5fa", { op: 0.55, r: 0.1 })), { seg: 24 }), 0, GY + 0.005, PZ - 0.5); pud.visible = false;
  const lbA = X.label("A", [XA, GY + 0.75, PZ]), lbB = X.label("B", [XB, GY + 0.75, PZ]), lbF = X.label("", [0, GY + 1.2, PZ - 0.35], { cls: "hot" }), lbL = X.label("", [0, 0.2, PZ + 0.3]);
  /* ======= төлөв ======= */
  const S = { rec: null, recT: -1, cUsed: null, calib: false, dug: false, found: false, repaired: false, nRec: 0, pend: false };
  const P = () => { const m = pm(p.mat), D = +p.D / 1000, e = m.e * (D / 0.15) / 1000, c0 = waveSpeed(m, D, e), cs = LK_CASE[+p.cs] || LK_CASE[0]; return { m, D, e, c0, ct: c0 * (1 + cs.dc), dA: cs.f * +p.L, L: +p.L, cs }; };
  const cUse = () => S.cUsed ?? P().c0;
  const leakPos = () => XA + (LK_CASE[+p.cs] || LK_CASE[0]).f * (XB - XA);
  function band() { const b = p.band === "auto" ? (["pvc", "pe"].includes(p.mat) ? "lo" : "hi") : p.band; return b === "hi" ? [300, 1500] : b === "mid" ? [100, 600] : [15, 250]; }
  /* ---------- сигнал, корреляц ---------- */
  const NF = 16384, FS = 4096;
  const ra = new Float64Array(NF), ia = new Float64Array(NF), rb = new Float64Array(NF), ib = new Float64Array(NF), rc = new Float64Array(NF), ic = new Float64Array(NF);
  function measure() {
    const q = P(), at = LK_AT[p.mat] || LK_AT.steel, [f1, f2] = band(), r = rng(1000 + +p.cs * 97 + S.nRec * 13 + Math.round(+p.L) * 7 + (p.noise === "day" ? 5 : 0) + Object.keys(PMAT).indexOf(p.mat) * 31 + +p.D);
    const Pz = prvP(), amp = S.repaired ? 0 : Math.sqrt(Pz / 50), nl = p.noise === "day" ? 1.6 : 0.25, tA = q.dA / q.ct, tB = (q.L - q.dA) / q.ct, df = FS / NF;
    ra.fill(0); ia.fill(0); rb.fill(0); ib.fill(0); rc.fill(0); ic.fill(0);
    for (let k = 1; k < NF / 2; k++) {
      const f = k * df, x = f / at.fc, sh = amp * x / Math.sqrt(1 + x * x * x * x), sr = gss(r) * sh, si = gss(r) * sh;
      const aA = Math.pow(10, -at.b * Math.pow(f / 1000, 1.5) * q.dA / 20), aB = Math.pow(10, -at.b * Math.pow(f / 1000, 1.5) * (q.L - q.dA) / 20);
      const pA = -TAU * f * tA, pB = -TAU * f * tB, cA = Math.cos(pA), sA = Math.sin(pA), cB = Math.cos(pB), sB = Math.sin(pB);
      const ns = nl * (p.noise === "day" ? 1 / Math.sqrt(1 + f / 150) : 0.6) * 0.5;
      ra[k] = aA * (sr * cA - si * sA) + gss(r) * ns; ia[k] = aA * (sr * sA + si * cA) + gss(r) * ns;
      rb[k] = aB * (sr * cB - si * sB) + gss(r) * ns; ib[k] = aB * (sr * sB + si * cB) + gss(r) * ns;
      const w = f >= f1 && f <= f2 ? 1 : 0;
      rc[k] = w * (ra[k] * rb[k] + ia[k] * ib[k]); ic[k] = w * (ia[k] * rb[k] - ra[k] * ib[k]);
      ra[NF - k] = ra[k]; ia[NF - k] = -ia[k]; rb[NF - k] = rb[k]; ib[NF - k] = -ib[k]; rc[NF - k] = rc[k]; ic[NF - k] = -ic[k];
    }
    fft(rc, ic, true); fft(ra, ia, true); fft(rb, ib, true);
    const c = cUse(), win = Math.min(NF / 2 - 2, Math.ceil(q.L / c * 1.12 * FS));
    let best = 0, bi = 0, s2 = 0, n2 = 0; for (let n = -win; n <= win; n++) { const v = rc[(n + NF) % NF]; s2 += v * v; n2++; if (v > best) { best = v; bi = n; } }
    const y0 = rc[(bi - 1 + NF) % NF], y2 = rc[(bi + 1 + NF) % NF], den = y0 - 2 * best + y2, frac = den < 0 ? clamp(0.5 * (y0 - y2) / den, -0.5, 0.5) : 0;
    const tau = (bi + frac) / FS, dEst = clamp((q.L + c * tau) / 2, 0, q.L), rms = Math.sqrt(s2 / n2), qual = best / Math.max(rms, 1e-12);
    const curve = []; const step = Math.max(1, Math.floor(2 * win / 320)); for (let n = -win; n <= win; n += step) { let mx = -Infinity; for (let j = 0; j < step && n + j <= win; j++) mx = Math.max(mx, rc[(n + j + NF) % NF]); curve.push([+((q.L + c * n / FS) / 2).toFixed(2), +(mx / best).toFixed(4)]); }
    const trA = [], trB = []; let mxs = 1e-12; for (let i = 0; i < 400; i++) mxs = Math.max(mxs, Math.abs(ra[i]), Math.abs(rb[i])); for (let i = 0; i < 400; i++) { trA.push(ra[i] / mxs); trB.push(rb[i] / mxs); }
    return { tau, dEst, dTrue: q.dA, c, ct: q.ct, qual, curve: curve.filter((v) => v[0] >= -0.05 * q.L && v[0] <= 1.05 * q.L), trA, trB, band: [f1, f2], L: q.L, err: dEst - q.dA };
  }
  /* ---------- DMA ---------- */
  function prvP() { return +p.prv + DMA.dz; }
  function dma(prv, leakOn) {
    const N1 = pm(p.mat).N1, pmn = Math.min(...PAT24), Qpk = DMA.Qavg * Math.max(...PAT24), out = [];
    for (let h = 0; h < 24; h++) for (let k = 0; k < 4; k++) { const t = h + k / 4, i0 = Math.floor(t) % 24, i1 = (i0 + 1) % 24, w = t - Math.floor(t), pat = lerp(PAT24[i0], PAT24[i1], w);
      const dem = DMA.legitN + (DMA.Qavg - DMA.legitN) * (pat - pmn) / (1 - pmn), P0 = prv + DMA.dz, Ph = P0 - DMA.hl * Math.pow(dem / Qpk, 2), f = Math.pow(Math.max(Ph, 1) / 50, N1);
      const leak = DMA.B0 * f + (leakOn ? DMA.LK0 * f : 0); out.push({ t, dem, P: Ph, leak, Q: dem + leak }); }
    const night = out.filter((o) => o.t >= 3 && o.t < 4), MNF = night.reduce((s, o) => s + o.Q, 0) / night.length, Pn = night.reduce((s, o) => s + o.P, 0) / night.length;
    const NDF = out.reduce((s, o) => s + Math.pow(Math.max(o.P, 1) / Pn, N1), 0) / 4, nightLeak = MNF - DMA.legitN, daily = nightLeak * NDF * 3.6, AZP = out.reduce((s, o) => s + o.P, 0) / out.length;
    const UARL = (18 * DMA.Lm + 0.8 * DMA.Nc + 25 * DMA.Lp) * AZP / 1000, ILI = daily / UARL;
    return { out, MNF, Pn, NDF, nightLeak, daily, AZP, UARL, ILI, N1, inflow: out.reduce((s, o) => s + o.Q, 0) / out.length * 86.4 };
  }
  /* ---------- дүрслэл ---------- */
  let M = null, D0 = null, D1 = null, prog = 0;
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const q = P();
    txt(c, `Коррелятор · ${pm(p.mat).s || pm(p.mat).n} DN${p.D} · L = ${p.L} м · c = ${nf(cUse(), 0)} м/с${S.calib ? " (хэмжсэн)" : " (хүснэгт)"}`, 16, 26, { f: F(22, 800), c: "#e2e8f0" });
    if (S.recT >= 0) { txt(c, `Бичлэг… ${nf(prog * 100, 0)} %`, W / 2, H / 2, { f: F(40, 800), c: "#7dffb2", a: "center" }); c.fillStyle = "#1e293b"; c.fillRect(200, H / 2 + 40, W - 400, 22); c.fillStyle = "#22c55e"; c.fillRect(200, H / 2 + 40, (W - 400) * prog, 22); mon.refresh(); return; }
    if (!M) { txt(c, "«Корреляц бичих» дарж хэмжилт эхлүүлнэ", W / 2, H / 2, { f: F(28, 700), c: "#94a3b8", a: "center" }); mon.refresh(); return; }
    const ta = M.trA.map((v, i) => [i / FS * 1000, v * 0.9 + 1.1]), tb = M.trB.map((v, i) => [i / FS * 1000, v * 0.9 - 1.1]);
    gplot(c, 8, 40, W - 16, H * 0.36, [{ pts: ta, c: "#38bdf8", w: 1.6 }, { pts: tb, c: "#f472b6", w: 1.6 }], { xr: [0, 400 / FS * 1000], yr: [-2.2, 2.2], xl: "t, мс", fs: 16, yt: [], nx: 6 });
    txt(c, "A", 64, 64, { f: F(18, 800), c: "#38bdf8" }); txt(c, "B", 64, 40 + H * 0.36 - 50, { f: F(18, 800), c: "#f472b6" });
    const y0 = 52 + H * 0.36;
    gplot(c, 8, y0, W - 16, H - y0 - 6, [{ pts: M.curve, c: "#7dffb2", w: 2.4 }], { xr: [0, M.L], yr: [-0.6, 1.1], xl: `A-аас зай, м  ·  шүүлтүүр ${M.band[0]}–${M.band[1]} Гц`, fs: 16, nx: 6,
      lines: [{ x: M.dEst, n: `${nf(M.dEst, 1)} м`, c: "#f59e0b" }].concat(S.dug ? [{ x: M.dTrue, n: `бодит ${nf(M.dTrue, 1)} м`, c: "#f43f5e", row: 1 }] : []) });
    txt(c, `Δt = ${nfs(M.tau * 1000, 2)} мс · итгэлцэл ${nf(M.qual, 1)}`, W - 20, y0 + 22, { f: F(18, 800), c: M.qual > 6 ? "#7dffb2" : "#f59e0b", a: "right" });
    mon.refresh();
  }
  function cfgChart() {
    if (p.chart === "dma") { X.chartCfg({ x: "Цаг, ц", y: "DMA-ийн орох урсгал Q, л/с", type: "line", xr: [0, 24], yr: undefined, series: [{ n: "одоогийн байдал", c: "#2563eb" }, { n: "суурь (PRV 60 м, алдагдалтай)", c: "#94a3b8" }],
      lines: [{ y: +DMA.legitN.toFixed(2), n: "хууль ёсны шөнийн хэрэглээ", c: "#16a34a" }, { x: 3, c: "#e11d48" }, { x: 4, c: "#e11d48" }] }); }
    else X.chartCfg({ x: "Мэдрэгч A-аас зай, м", y: "Корреляцийн коэфф. (норм.)", type: "line", xr: [0, +p.L], yr: [-0.6, 1.1], series: [{ n: "R(τ) → зай", c: "#2563eb" }, { n: "", c: "#94a3b8" }],
      lines: M ? [{ x: +M.dEst.toFixed(2), n: "тооцоо", c: "#f59e0b" }].concat(S.dug ? [{ x: +M.dTrue.toFixed(2), n: "бодит", c: "#e11d48" }] : []) : [] });
    plot();
  }
  function plot() {
    if (p.chart === "dma") { D1 = dma(+p.prv, !S.repaired); D0 = dma(60, true); X.plotSet(0, D1.out.map((o) => [o.t, +o.Q.toFixed(3)])); X.plotSet(1, D0.out.map((o) => [o.t, +o.Q.toFixed(3)])); }
    else { X.plotSet(0, M ? M.curve : []); X.plotSet(1, []); }
  }
  function place() {
    const xl = leakPos(); lbL.pos = [xl, PYc + 0.55, PZ + 0.3]; pud.position.x = xl;
    if (M) { const xe = XA + M.dEst / M.L * (XB - XA); flag.position.x = xe; pit.position.x = xe; lbF.pos = [xe, GY + 1.25, PZ - 0.35]; }
    flag.visible = !!M && !S.dug; lbF.show(!!M); setL(lbF, M ? (S.dug ? (S.found ? `Алдагдал олдлоо (алдаа ${nfs(M.err, 2)} м)` : "Хуурай нүх — алдагдал энд алга") : `Тооцоо: A-аас ${nf(M.dEst, 1)} м`) : "");
    pit.visible = S.dug; spray.visible = S.dug && S.found && !S.repaired; pud.visible = spray.visible; lbL.show(S.dug && S.found); setL(lbL, S.repaired ? "Засварласан" : "Алдагдал (цууралт)");
    const pm_ = pm(p.mat); pipe.material = X.mat(pm_.col, { m: ["pvc", "pe"].includes(p.mat) ? 0 : 0.4, r: 0.45 });
  }
  function recompute() { D1 = dma(+p.prv, !S.repaired); cfgChart(); place(); drawMon(); }
  function finishRec() {
    M = measure(); S.recT = -1; S.nRec++; X.step(1); if (S.calib) X.step(2);
    X.row([`#${+p.cs + 1}`, `${pm(p.mat).s || pm(p.mat).n} DN${p.D}`, String(p.L), nf(M.c, 0) + (S.calib ? " (хэмж.)" : ""), `${M.band[0]}–${M.band[1]} Гц`, nfs(M.tau * 1000, 2), nf(M.dEst, 1), S.dug ? nf(M.dTrue, 1) : "?", S.dug ? nfs(M.err, 2) : "?", nf(M.qual, 1) + (M.qual < 5 ? " (сул)" : "")]);
    X.result(`Харилцан корреляцийн оргил Δt = t_A − t_B = <b>${nfs(M.tau * 1000, 2)} мс</b> (итгэлцэл ${nf(M.qual, 1)}${M.qual < 5 ? " — <b>сул</b>: шүүлтүүр, шуугианыг шалга" : ""}). d_A = (L + c·Δt)/2 = (${p.L} + ${nf(M.c, 0)}·${nfs(M.tau, 5)})/2 = <b>${nf(M.dEst, 1)} м</b> мэдрэгч A-аас. ` +
      (S.calib ? "Хурдыг талбай дээр хэмжсэн тул байрлалын алдаа бага байх ёстой." : `Хурд c = ${nf(M.c, 0)} м/с-ийг хүснэгтээс авсан — бодит хурд ${nf(Math.abs(M.ct / M.c - 1) * 100, 1)} %-иар зөрвөл байрлал ≈ ${nf(Math.abs(M.ct - M.c) * Math.abs(M.tau) / 2, 2)} м шилжинэ.`) + " Таамагласан цэгт малтаж шалгана.");
    recompute();
  }
  const I = {
    title: "Алдагдлын байрлал: акустик коррелятор, дууны хурд, DMA шөнийн доод урсгал, даралтын удирдлага",
    goal: "Газар доорх шугамын хоёр хавхлага дээр байрлуулсан мэдрэгчээр алдагдлын <b>шуугианыг</b> бичиж, <b>харилцан корреляцийн</b> оргилоос ирэх хугацааны зөрүү Δt-г олж алдагдлын байрлалыг d_A = (L + c·Δt)/2-оор тооцоолно; дууны хурдыг талбай дээр <b>хэмжих</b>, шүүлтүүрийн зурвас, хоолойн материал (металл / хуванцар), шуугианы нөлөөг судална. Мөн DMA бүсийн <b>шөнийн доод урсгалын</b> (MNF) шинжилгээгээр алдагдлыг үнэлж, <b>даралтын удирдлагын</b> (L ∝ P^N1) үр нөлөөг тооцоолно.",
    kit: ["Акустик коррелятор (2 радио дамжуулагчтай акселерометр, 4096 Гц)", "Соронзон суурьтай мэдрэгч, хавхлагын түлхүүр", "Газрын сонсгол (геофон) — нягтруулах", "DMA-ийн орох цэгийн цахилгаан соронзон тоолуур, PRV, өгөгдөл бүртгэгч", "Хэмжих дугуй, тэмдэглэгээний будаг"],
    theory: `<p><b>Корреляц</b>: R_AB(τ) = ∫ x_A(t)·x_B(t + τ) dt; FFT-ээр R = IFFT(X_A·X_B*·W(f)). Оргил τ = t_A − t_B → <b>d_A = (L + c·τ)/2</b>.</p>
      <p><b>Дууны хурд</b> (Кортевег–Жуковский, ус дүүргэсэн хоолой): c = √(K/ρ)/√(1 + K·D/(E·e)); ширэм ≈ 1100–1300, ПВХ ≈ 400, ПЭ ≈ 300 м/с. Хүснэгтийн хурдаас Δc зөрвөл байрлал δd = Δc·τ/2 шилжинэ — тиймээс мэдэгдэх эх үүсвэрээр (тап тест) хурдыг хэмжинэ.</p>
      <p><b>Сулрал</b>: хуванцар хоолойд өндөр давтамж хурдан унтардаг (α ∝ f^1.5) тул нам зурвас (15–250 Гц), богино зай, шөнийн чимээгүй цагийг ашиглана.</p>
      <p><b>DMA шинжилгээ</b>: MNF (03:00–04:00) − хууль ёсны шөнийн хэрэглээ (≈ 1.7 л/(өрх·ц)) = шөнийн алдагдал; хоногийн алдагдал = шөнийн алдагдал × NDF, NDF = Σ(P_h/P_шөнө)^N1. <b>FAVAD</b>: L₁/L₀ = (P₁/P₀)^N1 — хатуу металл хоолой N1 ≈ 0.5, холимог 1.15, хуванцар (цууралт) 1.5. UARL = (18·L_m + 0.8·N_c + 25·L_p)·P (л/хон), ILI = CARL/UARL.</p>`,
    safety: "Замын хөдөлгөөнтэй газар тэмдэг, хашлага, гэрэл цацруулагч хувцас хэрэглэнэ. Худагт орохын өмнө хий шалгана. Малтлагын өмнө газар доорх кабель, хийн шугамын зургийг шалгана (кабель илрүүлэгч). Даралт бууруулахдаа галын гидрантын шаардлагатай даралтыг хангана.",
    steps: ["Мэдрэгчүүдийг хавхлагууд дээр байрлуулж, зай L, материал, диаметрийг оруул", "Корреляц бичиж Δt ба байрлалыг тооцоол", "Мэдэгдэх эх үүсвэрээр дууны хурдыг хэмжиж корреляцаа давт", "Таамагласан цэгт малтаж алдааг үнэл", "DMA-ийн шөнийн доод урсгалаас алдагдлыг тооцоол", "PRV-ээр даралтыг бууруулж ба алдагдлыг засварлаж үр дүнг харьцуул"],
    params: [
      { k: "cs", n: "Алдагдлын тохиолдол", opts: LK_CASE.map((_, i) => [String(i), `Тохиолдол ${i + 1}`]), v: "0" },
      { k: "mat", n: "Хоолойн материал", opts: Object.entries(PMAT).map(([k, m]) => [k, m.n]), v: "di" },
      { k: "D", n: "Диаметр D", opts: [["100", "100 мм"], ["150", "150 мм"], ["200", "200 мм"], ["300", "300 мм"]], v: "150" },
      { k: "L", n: "Мэдрэгч хоорондын зай L", u: "м", min: 40, max: 400, step: 5, v: 160 },
      { k: "band", n: "Шүүлтүүр", opts: Object.entries(LK_BAND), v: "auto" },
      { k: "noise", n: "Хэмжилтийн цаг", opts: [["night", "Шөнө 02:00 (чимээгүй)"], ["day", "Өдөр (замын хөдөлгөөн)"]], v: "night" },
      { k: "prv", n: "PRV-ийн гаралтын даралт", u: "м", min: 25, max: 70, step: 1, v: 60 },
      { k: "chart", n: "График", opts: [["corr", "Корреляцийн функц"], ["dma", "DMA: 24 цагийн орох урсгал"]], v: "corr" },
    ],
    actions: [{ k: "rec", n: "Корреляц бичих", icon: "play", pri: true }, { k: "cal", n: "Дууны хурд хэмжих (тап тест)", icon: "plus" }, { k: "dig", n: "Малтаж шалгах", icon: "drop" }, { k: "fix", n: "Алдагдлыг засварлах", icon: "reset" }],
    chart: { x: "Мэдрэгч A-аас зай, м", y: "Корреляцийн коэфф. (норм.)", type: "line", series: [{ n: "R(τ) → зай", c: "#2563eb" }, { n: "", c: "#94a3b8" }] },
    cols: ["Тохиолдол", "Хоолой", "L, м", "c, м/с", "Шүүлтүүр", "Δt, мс", "d_A тооцоо, м", "d_A бодит, м", "Алдаа, м", "Итгэлцэл"],
    view: { pos: [0.1, 7.6, 13.2], target: [-0.3, 1.0, -1.0] },
    reset() { Object.assign(S, { rec: null, recT: -1, cUsed: null, calib: false, dug: false, found: false, repaired: false, nRec: 0, pend: false }); M = null; recompute(); X.result(null); },
    onParam(k) {
      if (["cs", "mat", "D", "L"].includes(k)) { M = null; S.dug = false; S.found = false; S.repaired = false; S.cUsed = null; S.calib = false; S.recT = -1; if (k === "cs") X.note("Шинэ тохиолдол: алдагдал өөр байрлалд"); }
      if (k === "band" || k === "noise") { if (M && S.recT < 0) { M = null; X.note("Тохиргоо өөрчлөгдсөн — корреляцаа дахин бичнэ үү"); } }
      if (k === "prv") X.step(5); if (k === "mat" || k === "L") X.step(0);
      recompute();
    },
    onAction(k) {
      if (k === "rec") { if (S.recT >= 0) return; S.recT = 0; prog = 0; drawMon(); return; }
      if (k === "cal") { const q = P(), r = rng(77 + S.nRec + +p.cs * 5), dt = q.L / q.ct * (1 + gss(r) * 0.004); S.cUsed = q.L / dt; S.calib = true; X.step(2);
        X.note(`Тап тест: мэдэгдэх эх үүсвэр A-ийн гадна — Δt = ${nf(dt * 1000, 1)} мс → c = ${nf(S.cUsed, 0)} м/с (хүснэгт ${nf(q.c0, 0)})`); if (M) { M = null; X.note("Шинэ хурдаар корреляцаа дахин бичнэ үү"); } recompute(); return; }
      if (k === "dig") { if (!M) { X.note("Эхлээд корреляц бичиж байрлалыг тооцоолно", true); if (S.recT < 0) { S.recT = 0; prog = 0; S.pend = true; } return; }
        S.dug = true; S.found = Math.abs(M.err) <= 0.9; X.step(3);
        X.row([`#${+p.cs + 1}`, "малтлага", String(p.L), nf(M.c, 0), "—", "—", nf(M.dEst, 1), nf(M.dTrue, 1), nfs(M.err, 2), S.found ? "олдсон" : "хуурай нүх"]);
        X.result(S.found ? `Малтлагаар алдагдал <b>олдлоо</b>: бодит байрлал A-аас ${nf(M.dTrue, 2)} м, тооцоо ${nf(M.dEst, 2)} м — алдаа <b>${nfs(M.err, 2)} м</b>. «Алдагдлыг засварлах» дарж DMA-ийн шөнийн урсгалын бууралтыг шалгана.`
          : `<b>Хуурай нүх</b>: алдагдал энд алга (бодит ${nf(M.dTrue, 1)} м, тооцоо ${nf(M.dEst, 1)} м, алдаа ${nfs(M.err, 2)} м). Шалтгаан: ${S.calib ? "шүүлтүүр/шуугиан" : "хүснэгтийн дууны хурд бодитоос зөрсөн"} — ${S.calib ? "зурвасыг өөрчилж" : "хурдыг тап тестээр хэмжээд"} дахин корреляц хий.`);
        if (!S.found) { S.dug = false; pit.visible = true; } recompute(); if (!S.found) { pit.visible = true; flag.visible = false; } return; }
      if (k === "fix") { if (!S.dug || !S.found) { X.note("Алдагдлыг эхлээд олох (малтах) хэрэгтэй", true); return; } if (S.repaired) return;
        const b = dma(+p.prv, true); S.repaired = true; const a = dma(+p.prv, false); X.step(4); X.step(5); X.setParam("chart", "dma"); recompute();
        X.result(`Засварын дараа шөнийн доод урсгал MNF ${nf(b.MNF, 2)} → <b>${nf(a.MNF, 2)} л/с</b>; хоногийн алдагдал ${nf(b.daily, 0)} → <b>${nf(a.daily, 0)} м³/хон</b> (NDF = ${nf(a.NDF, 1)} ц). ILI = ${nf(a.ILI, 2)}. Даралтыг PRV-ээр бууруулбал үлдсэн далд алдагдал (P^${nf(a.N1, 2)}) цааш буурна.`); }
    },
    tick(dt, t) {
      if (S.recT >= 0) { S.recT += dt; prog = clamp(S.recT / 2.5, 0, 1); if ((S.mt = (S.mt || 0) + dt) > 0.15) { S.mt = 0; drawMon(); } if (S.recT >= 2.5) { finishRec(); if (S.pend) { S.pend = false; X.note("Корреляц бэлэн — одоо «Малтаж шалгах»"); } } }
      sensors.forEach((g, i) => { g.children[3].material = S.recT >= 0 && Math.sin(t * 12 + i) > 0 ? senOn : senOff; });
      if (spray.visible) { const xl = leakPos(); for (let i = 0; i < NS; i++) { let ph = (SV[i * 4] + t * 0.9) % 1; const tt = ph * 0.7; spos[i * 3] = xl + SV[i * 4 + 1] * tt * 0.6; spos[i * 3 + 1] = PYc + 0.12 + SV[i * 4 + 2] * tt - 1.6 * tt * tt; spos[i * 3 + 2] = PZ + 0.2 + Math.abs(SV[i * 4 + 3]) * tt; } sgeo.attributes.position.needsUpdate = true; }
    },
    read() {
      const q = P(), d = D1 || dma(+p.prv, !S.repaired);
      return [["Дууны хурд (хүснэгт / ашиглаж буй)", `${nf(q.c0, 0)} / ${nf(cUse(), 0)}`, "м/с"], ["Хамгийн их саатал L/c", nf(q.L / cUse() * 1000, 0), "мс"], ["Δt (оргил)", M ? nfs(M.tau * 1000, 2) : "—", "мс"], ["Тооцоолсон d_A", M ? nf(M.dEst, 1) : "—", "м"],
        ["Итгэлцэл (оргил/RMS)", M ? nf(M.qual, 1) : "—"], ["AZNP шөнийн даралт", nf(d.Pn, 1), "м"], ["MNF (03–04 ц)", nf(d.MNF, 2), "л/с"], ["Шөнийн алдагдал / NDF", `${nf(d.nightLeak, 2)} л/с / ${nf(d.NDF, 1)} ц`],
        ["Хоногийн алдагдал", nf(d.daily, 0), "м³/хон"], ["ILI (CARL/UARL)", nf(d.ILI, 2)]];
    },
    busy: () => S.recT >= 0,
    snap: () => ({ cUsed: S.cUsed, calib: S.calib, dug: S.dug, found: S.found, repaired: S.repaired, nRec: S.nRec, has: !!M }),
    load(s) { if (!s) return; Object.assign(S, { cUsed: s.cUsed ?? null, calib: !!s.calib, dug: !!s.dug, found: !!s.found, repaired: !!s.repaired, nRec: Math.max(0, (+s.nRec || 0) - (s.has ? 1 : 0)), recT: -1 }); M = s.has ? measure() : null; if (s.has) S.nRec++; recompute(); },
    dispose() { K.free(); },
  };
  return I;
}

/* ======================= epanet — цагирагт сүлжээний гидравлик тооцоо (Тодини–Пилати) ======================= */
// 16 зангилаа (4×4), R — цэвэр усны сан (насосны станц), T — даралтат цамхаг. Нэгж: м, м³/с.
const NETW = (() => {
  const elevC = [1312, 1315, 1318, 1322], elevR = [0, 2, -1, 3], base = [2.5, 3.5, 4, 3, 3.5, 5, 4.5, 3.5, 3, 4.5, 5.5, 4, 2.5, 3.5, 4, 3.5];
  const nodes = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) nodes.push({ id: "J" + (r * 4 + c + 1), x: c * 320, z: r * 260, e: elevC[c] + elevR[r], d: base[r * 4 + c] / 1000 });
  const R = 16, TK = 17; nodes.push({ id: "R", x: -420, z: 260, e: 1300 }); nodes.push({ id: "T", x: 1290, z: 520, e: 1356 });
  const links = [], hD = [[250, 200, 150], [300, 250, 200], [250, 200, 150], [200, 100, 100]], vD = [[250, 250, 200], [150, 200, 150], [150, 100, 100], [200, 200, 150]];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) links.push({ a: r * 4 + c, b: r * 4 + c + 1, L: 320, D: hD[r][c] });
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) links.push({ a: r * 4 + c, b: (r + 1) * 4 + c, L: 260, D: vD[c][r] });
  links.push({ a: TK, b: 11, L: 330, D: 300 }); // цамхгийн шугам
  links.push({ a: R, b: 4, L: 0, D: 0, pump: true }); // насос
  links.forEach((l, i) => { l.id = l.pump ? "Насос" : "P" + (i + 1); });
  return { nodes, links, R, TK, nJ: 16, hyd: 14, tankA: Math.PI * 9 * 9, tMax: 8, tMin: 0.3, resL: 4 };
})();
const PUMP_H0 = 86, PUMP_R = 2200; // H = 86 − 2200·Q² (м, м³/с)
// Хазен–Вильямс: h = 10.67·L·Q^1.852/(C^1.852·D^4.87)
function netSolve(net, dem, Hfix, D, C, open, Q0) {
  const n = net.nJ, m = net.links.length, Q = Q0 ? Q0.slice() : net.links.map((l) => l.pump ? 0.06 : 0.01), A = new Float64Array(n * n), F = new Float64Array(n), H = new Float64Array(n), p = new Float64Array(m), y = new Float64Array(m);
  const r = net.links.map((l, i) => l.pump ? 0 : 10.67 * l.L / (Math.pow(C, 1.852) * Math.pow(D[i] / 1000, 4.87)));
  let it = 0, err = 1;
  for (; it < 60 && err > 1e-6; it++) {
    A.fill(0); F.fill(0);
    for (let k = 0; k < m; k++) {
      const l = net.links[k];
      if (!open[k]) { p[k] = 1e-9; y[k] = 0; Q[k] = 0; }
      else if (l.pump) { const q = Math.max(Q[k], 1e-4), g = 2 * PUMP_R * q; p[k] = 1 / g; y[k] = p[k] * -(PUMP_H0 - PUMP_R * q * q); }
      else { const q = Math.abs(Q[k]), g = 1.852 * r[k] * Math.pow(Math.max(q, 1e-5), 0.852); p[k] = 1 / g; y[k] = p[k] * r[k] * Math.pow(q, 1.852) * Math.sign(Q[k]); }
      const a = l.a, b = l.b, ca = Q[k] - y[k];
      if (a < n) { A[a * n + a] += p[k]; F[a] -= ca; if (b >= n) F[a] += p[k] * Hfix[b]; else A[a * n + b] -= p[k]; }
      if (b < n) { A[b * n + b] += p[k]; F[b] += ca; if (a >= n) F[b] += p[k] * Hfix[a]; else A[b * n + a] -= p[k]; }
    }
    for (let i = 0; i < n; i++) F[i] -= dem[i];
    // Гауссын арга (тэгш хэмт эерэг тодорхой)
    for (let c = 0; c < n; c++) { const pv = A[c * n + c] || 1e-12; for (let r2 = c + 1; r2 < n; r2++) { const f = A[r2 * n + c] / pv; if (!f) continue; for (let k = c; k < n; k++) A[r2 * n + k] -= f * A[c * n + k]; F[r2] -= f * F[c]; } }
    for (let i = n - 1; i >= 0; i--) { let s = F[i]; for (let k = i + 1; k < n; k++) s -= A[i * n + k] * H[k]; H[i] = s / (A[i * n + i] || 1e-12); }
    let dq = 0, sq = 0;
    for (let k = 0; k < m; k++) { if (!open[k]) continue; const l = net.links[k], ha = l.a < n ? H[l.a] : Hfix[l.a], hb = l.b < n ? H[l.b] : Hfix[l.b];
      let qn = Q[k] - y[k] + p[k] * (ha - hb); if (l.pump && qn < 0) qn = 0; dq += Math.abs(qn - Q[k]); sq += Math.abs(qn); Q[k] = qn; }
    err = dq / Math.max(sq, 1e-9);
  }
  return { H: Array.from(H), Q, it, err };
}
// 24 цагийн хугацааны тооцоо (Δt = 15 мин): {D, C, mult, fire: Qf (м³/с) | 0, ctl: "tank"|"always", L0}
function netEPS(net, o) {
  const steps = 96, dt = 900, n = net.nJ, m = net.links.length, pk = net.links.length - 1, tk = net.links.length - 2, out = [];
  let L = o.L0 ?? 4, on = true, Q = null, over = 0, E = 0;
  for (let s = 0; s <= steps; s++) {
    const t = s / 4, i0 = Math.floor(t) % 24, w = t - Math.floor(t), pat = lerp(PAT24[i0], PAT24[(i0 + 1) % 24], w), fire = o.fire && t >= 18 && t < 21;
    const dem = net.nodes.slice(0, n).map((nd, i) => nd.d * pat * o.mult + (fire && i === net.hyd ? o.fire : 0));
    if (o.ctl === "tank") { if (L < 2.5) on = true; else if (L > 6.5) on = false; } else on = true;
    const Hfix = []; Hfix[net.R] = net.nodes[net.R].e + net.resL; Hfix[net.TK] = net.nodes[net.TK].e + L;
    const open = net.links.map(() => true); open[pk] = on;
    let sol = netSolve(net, dem, Hfix, o.D, o.C, open, Q);
    // цамхаг хоосорсон: гадагшлах урсгалыг хаана (насосыг асаана)
    if (L <= net.tMin && sol.Q[tk] > 0) { open[tk] = false; if (!on) { on = true; open[pk] = true; } sol = netSolve(net, dem, Hfix, o.D, o.C, open, Q); }
    Q = sol.Q; const qT = -Q[tk]; // цамхаг руу орох (+)
    const Hp = Q[pk] > 0 ? PUMP_H0 - PUMP_R * Q[pk] * Q[pk] : 0;
    out.push({ t, H: sol.H, Q: Q.slice(), L, on: open[pk] && Q[pk] > 1e-5, Hp, qT, dem: dem.reduce((a, b) => a + b, 0), fire, it: sol.it });
    if (s < steps) { E += RHO * G * Q[pk] * Hp / 0.75 * dt / 3.6e6; L += qT * dt / net.tankA; if (L > net.tMax) { over += (L - net.tMax) * net.tankA; L = net.tMax; } if (L < net.tMin) L = net.tMin; }
  }
  return { out, over, E };
}

function EPANET(X) {
  const p = X.p, K = keeper(), net = NETW, n = net.nJ, m = net.links.length;
  const BX = (x) => -4.0 + x * 0.0068, BZ = (z) => -2.0 + z * (3.6 / 780), BY = 0.22;
  const bx = (i) => BX(net.nodes[i].x), bz = (i) => BZ(net.nodes[i].z);
  /* ---------- суурь самбар, гудамж, барилга ---------- */
  X.tag(X.add(X.box(13.5, 0.14, 5.6, X.mat("#a7c08a", { r: 0.9 })), -1.15, 0, -0.2), "Хорооллын бүдүүвч загвар — шугамууд гудамжны дагуу");
  for (let r = 0; r < 4; r++) X.add(X.box(960 * 0.0068 + 0.9, 0.012, 0.32, X.mat("#d6d3d1", { r: 0.9 })), BX(480), 0.14, BZ(r * 260));
  for (let c = 0; c < 4; c++) X.add(X.box(0.32, 0.012, 3.9, X.mat("#d6d3d1", { r: 0.9 })), BX(c * 320), 0.14, BZ(390));
  { const r = rng(21); for (let r0 = 0; r0 < 3; r0++) for (let c0 = 0; c0 < 3; c0++) for (let k = 0; k < 2; k++) { const x = BX(c0 * 320 + 90 + k * 140), z = BZ(r0 * 260 + 130) + (r() - 0.5) * 0.3, h = 0.25 + r() * 0.55;
    X.add(X.box(0.46, h, 0.42, X.mat(["#e2e8f0", "#fde68a", "#fecaca", "#cbd5e1"][(r0 + c0 + k) % 4], { r: 0.7 })), x, 0.14, z); } }
  /* ---------- шугамууд (хурдаар өнгөтэй, сонгож болно) ---------- */
  const pickM = K.k(new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })), pipes = [];
  let sel = 19; // анхдагч: J7–J11 (D100) — нарийсал
  net.links.forEach((l, k) => { if (l.pump) { pipes.push(null); return; }
    const mm = K.k(new T.MeshStandardMaterial({ color: X.col("#64748b"), roughness: 0.45, metalness: 0.2 })), c = X.cyl(1, 1, 1, mm, { seg: 12 }); X.g.add(c);
    const hit = X.cyl(0.16, 0.16, 1, pickM, { seg: 6 }); X.g.add(hit);
    const a = [bx(l.a), BY, bz(l.a)], b = [bx(l.b), BY, bz(l.b)]; seg(c, ...a, ...b); seg(hit, ...a, ...b);
    X.tag(hit, `Шугам ${l.id} (${net.nodes[l.a].id}–${net.nodes[l.b].id}) — дарж сонгоод диаметрийг өөрчил`, () => { sel = k; X.setParam("pd", String(curD()[k])); refresh(); X.note(`Сонгосон: ${l.id}, D = ${curD()[k]} мм, L = ${l.L} м`); });
    pipes.push({ c, mm, a, b }); });
  const nodeM = [], nodeMesh = [];
  for (let i = 0; i < n; i++) { const mm = K.k(new T.MeshStandardMaterial({ color: X.col("#22c55e"), roughness: 0.4 })); nodeM.push(mm);
    const c = X.add(X.cyl(0.13, 0.13, 0.32, mm, { seg: 16 }), bx(i), 0.14, bz(i)); X.tag(c, `Зангилаа ${net.nodes[i].id}: газрын тэмдэг ${net.nodes[i].e} м`); nodeMesh.push(c); }
  // урсгалын бөөм
  const NPP = 3, npt = m * NPP, ppos = new Float32Array(npt * 3), pgeo = K.k(new T.BufferGeometry()); pgeo.setAttribute("position", new T.BufferAttribute(ppos, 3)); const PSs = new Float32Array(npt); for (let i = 0; i < npt; i++) PSs[i] = (i % NPP) / NPP;
  const parts = X.add(new T.Points(pgeo, K.k(new T.PointsMaterial({ color: X.col("#ffffff"), size: 0.09, transparent: true, opacity: 0.95, depthWrite: false }))), 0, 0, 0); parts.frustumCulled = false;
  /* ---------- усан сан, насосны станц, цамхаг, гидрант ---------- */
  const rx = bx(net.R), rz = bz(net.R);
  X.tag(X.add(X.box(1.0, 0.7, 1.4, X.mat("#94a3b8", { r: 0.7 })), rx - 0.4, 0.14, rz), "Цэвэр усны сан (R, түвшин 1304 м) — цэвэршүүлэх байгууламжаас");
  const ph = X.add(X.box(0.8, 0.6, 0.8, X.mat("#f1f5f9", { r: 0.6 })), rx + 0.55, 0.14, rz); X.tag(ph, "Насосны станц: H = 86 − 2200·Q² (м), η ≈ 75 %");
  X.add(X.box(0.9, 0.08, 0.9, X.mat("#b91c1c", { r: 0.6 })), rx + 0.55, 0.74, rz);
  const pumpPipe = X.add(X.cyl(0.07, 0.07, 1, X.mat("#1d4ed8", { m: 0.3 }), { seg: 10 }), 0, 0, 0); seg(pumpPipe, rx + 0.55, BY, rz, bx(4), BY, bz(4));
  const tx = bx(net.TK), tz = bz(net.TK), TH = 1.7;
  X.add(X.cyl(0.55, 0.7, 0.35, X.mat("#86a565", { r: 1, flat: true }), { seg: 16 }), tx, 0.14, tz);
  X.add(X.cyl(0.1, 0.14, TH, X.mat("#cbd5e1", { r: 0.6 }), { seg: 14 }), tx, 0.45, tz);
  const shell = X.add(X.cyl(0.4, 0.4, 0.8, K.k(own(X, "#e0f2fe", { op: 0.3, r: 0.1 })), { seg: 24 }), tx, 0.45 + TH, tz);
  const twat = X.add(X.cyl(0.38, 0.38, 1, K.k(own(X, "#2563eb", { op: 0.75, r: 0.2 })), { seg: 24 }), tx, 0.47 + TH, tz);
  X.add(X.cyl(0.44, 0.1, 0.22, X.mat("#64748b", { m: 0.4 }), { seg: 24 }), tx, 0.45 + TH + 0.8, tz);
  X.tag(shell, "Даралтат цамхаг (T): Ø18 м, ашигтай гүн 8 м, ёроол 1356 м");
  const hy = X.add(X.cyl(0.07, 0.08, 0.36, X.mat("#dc2626", { r: 0.4 }), { seg: 12 }), bx(net.hyd) + 0.25, 0.14, bz(net.hyd) + 0.25); X.tag(hy, "Галын гидрант (J15) — шаардлагатай үлдэгдэл даралт ≥ 10 м");
  const fireS = X.bubbles({ parent: X.g, x: bx(net.hyd) + 0.25, z: bz(net.hyd) + 0.25, r: 0.05, y0: 0.5, y1: 1.4, size: 0.04, n: 30, speed: 1.6, color: "#93c5fd" });
  const mon = X.monitor({ w: 3.0, h: 2.3 }); X.add(mon.g, 6.6, 0, -2.6); mon.g.rotation.y = -0.45; X.tag(mon.g, "SCADA: цаг, цамхгийн түвшин, насос, хамгийн бага даралттай зангилаанууд");
  const lbC = X.label("", [0, 1, 0], { cls: "hot" }), lbT = X.label("", [tx, 0.45 + TH + 1.35, tz]), lbP = X.label("", [rx + 0.4, 1.3, rz]), lbS = X.label("", [0, 0.9, 0]), lbH = X.label("", [bx(net.hyd) + 0.3, 1.0, bz(net.hyd) + 0.3]);
  /* ======= тооцоо ======= */
  let dmap = {}, R = null, hr = 0, play = false;
  const curD = () => net.links.map((l, i) => l.pump ? 0 : (dmap[i] ?? l.D));
  const Preq = () => 10 + 4 * (+p.fl - 1);
  function run() {
    R = netEPS(net, { D: curD(), C: +p.C, mult: +p.mult, fire: p.fire ? +p.qf / 1000 : 0, ctl: p.ctl, L0: 4 });
    let pmin = { v: 1e9 }, pmax = -1e9, vmax = 0, hydMin = 1e9, Lmin = 99, Lmax = 0;
    R.out.forEach((o, s) => { for (let i = 0; i < n; i++) { const P = o.H[i] - net.nodes[i].e; if (P < pmin.v) pmin = { v: P, i, t: o.t }; if (P > pmax) pmax = P; }
      if (o.fire) hydMin = Math.min(hydMin, o.H[net.hyd] - net.nodes[net.hyd].e); Lmin = Math.min(Lmin, o.L); Lmax = Math.max(Lmax, o.L);
      const D = curD(); net.links.forEach((l, k) => { if (!l.pump) vmax = Math.max(vmax, Math.abs(o.Q[k]) / (Math.PI * Math.pow(D[k] / 1000, 2) / 4)); }); });
    const Vd = R.out.slice(0, 96).reduce((a, o) => a + o.dem, 0) * 900;
    R.sum = { pmin, pmax, vmax, hydMin, Lmin, Lmax, Vd, spE: R.E / Vd, maxIt: Math.max(...R.out.map((o) => o.it)) };
  }
  const frame = () => { const s = clamp(Math.round(hr * 4), 0, 96); return R.out[s]; };
  const cP = [phex("#dc2626"), phex("#f59e0b"), phex("#22c55e"), phex("#7c3aed")], cV = [phex("#3b82f6"), phex("#22c55e"), phex("#facc15"), phex("#ef4444")];
  function mix(cs, t) { t = clamp(t, 0, 0.999) * (cs.length - 1); const i = Math.floor(t), f = t - i, a = cs[i], b = cs[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; }
  function refresh() {
    const o = frame(), D = curD(), pr = Preq();
    let ci = 0, cp = 1e9; for (let i = 0; i < n; i++) { const P = o.H[i] - net.nodes[i].e; if (P < cp) { cp = P; ci = i; }
      const t = P < pr ? clamp((P - (pr - 10)) / 10, 0, 1) * 0.33 : P <= 60 ? 0.34 + 0.32 * clamp((P - pr) / Math.max(1, 60 - pr), 0, 1) + 0.0 : 0.99; const c = mix(cP, P < pr ? t : P > 60 ? 0.99 : 0.67); nodeM[i].color.setRGB(c[0], c[1], c[2]); }
    net.links.forEach((l, k) => { const pp = pipes[k]; if (!pp) return; const v = Math.abs(o.Q[k]) / (Math.PI * Math.pow(D[k] / 1000, 2) / 4), c = mix(cV, v / 2.0);
      pp.mm.color.setRGB(c[0], c[1], c[2]); const rr = 0.025 + D[k] / 1000 * 0.22; pp.c.scale.x = pp.c.scale.z = rr; pp.mm.emissive?.setRGB(k === sel ? 0.25 : 0, k === sel ? 0.25 : 0, k === sel ? 0.25 : 0); });
    const lvl = clamp(o.L / net.tMax, 0.01, 1); twat.scale.y = 0.76 * lvl;
    lbC.pos = [bx(ci), 1.05, bz(ci)]; setL(lbC, `${net.nodes[ci].id}: P = ${nf(cp, 1)} м${cp < pr ? ` < ${pr} м!` : ""}`); lbC.el.style.background = cp < pr ? "#dc2626" : ""; lbC.el.style.color = cp < pr ? "#fff" : "";
    setL(lbT, `Цамхаг: ${nf(o.L, 2)} м ${o.qT > 0.0005 ? "▲ дүүрч байна" : o.qT < -0.0005 ? "▼ шавхагдаж байна" : ""}`);
    setL(lbP, o.on ? `Насос: ${nf(o.Q[m - 1] * 1000, 1)} л/с, H = ${nf(o.Hp, 1)} м` : "Насос: зогссон");
    const sl = net.links[sel], sp = pipes[sel]; lbS.pos = [(sp.a[0] + sp.b[0]) / 2, 0.75, (sp.a[2] + sp.b[2]) / 2]; const vs = Math.abs(o.Q[sel]) / (Math.PI * Math.pow(D[sel] / 1000, 2) / 4);
    setL(lbS, `${sl.id} D${D[sel]}: ${nf(Math.abs(o.Q[sel]) * 1000, 1)} л/с, v = ${nf(vs, 2)} м/с`);
    lbH.show(!!p.fire); setL(lbH, `Гидрант: ${o.fire ? `${p.qf} л/с, P = ${nf(o.H[net.hyd] - net.nodes[net.hyd].e, 1)} м` : "18–21 цагт галын ус"}`);
    fireS.set(o.fire ? 1 : 0); drawMon(o, ci, cp);
  }
  function drawMon(o, ci, cp) {
    const c = mon.ctx, W = mon.W, H = mon.H, pr = Preq(); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const hh = Math.floor(o.t) % 24, mm = Math.round((o.t - Math.floor(o.t)) * 60);
    txt(c, `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`, 24, 44, { f: FM(52, 800), c: "#7dffb2" });
    txt(c, `Хэрэглээ ${nf(o.dem * 1000, 1)} л/с${o.fire ? " + гал" : ""}`, 260, 32, { f: F(26, 700), c: "#e2e8f0" }); txt(c, `Насос ${o.on ? nf(o.Q[m - 1] * 1000, 1) + " л/с" : "зогссон"} · цамхаг ${nf(o.L, 2)} м`, 260, 66, { f: F(26, 700), c: "#93c5fd" });
    const rows = []; for (let i = 0; i < n; i++) rows.push([i, o.H[i] - net.nodes[i].e]); rows.sort((a, b) => a[1] - b[1]);
    txt(c, "Хамгийн бага даралт:", 24, 112, { f: F(24, 800), c: "#94a3b8" });
    rows.slice(0, 6).forEach(([i, P], k) => { const y = 150 + k * 40; txt(c, net.nodes[i].id, 40, y, { f: FM(26, 800), c: "#e2e8f0" }); c.fillStyle = "#1e293b"; c.fillRect(140, y - 13, 560, 26); c.fillStyle = P < pr ? "#dc2626" : P > 60 ? "#7c3aed" : "#22c55e"; c.fillRect(140, y - 13, 560 * clamp(P / 70, 0, 1), 26); txt(c, `${nf(P, 1)} м`, 720, y, { f: FM(26, 800), c: "#e2e8f0" }); });
    const xr = 140 + 560 * pr / 70; c.strokeStyle = "#f43f5e"; c.setLineDash([6, 4]); c.lineWidth = 2; c.beginPath(); c.moveTo(xr, 130); c.lineTo(xr, 150 + 6 * 40 - 14); c.stroke(); c.setLineDash([]);
    txt(c, `P_min ${pr} м`, xr, 400, { f: F(20, 800), c: "#f43f5e", a: "center" });
    const S = R.sum; txt(c, `Хоногт: P_min ${nf(S.pmin.v, 1)} м (${net.nodes[S.pmin.i].id}, ${nf(S.pmin.t, 2)} ц) · v_max ${nf(S.vmax, 2)} м/с · ${nf(R.E, 0)} кВт·ц`, 24, H - 26, { f: F(22, 700), c: "#cbd5e1" });
    mon.refresh();
  }
  function cfgChart() {
    const S = R.sum, ci = S.pmin.i;
    X.chartCfg({ x: "Цаг, ц", y: "Даралт / түвшин, м", type: "line", xr: [0, 24], yr: undefined,
      series: [{ n: `P ${net.nodes[ci].id} (хамгийн бага)`, c: "#e11d48" }, { n: "P J15 (гидрант)", c: "#f59e0b" }, { n: "P J1 (станцын ойр)", c: "#7c3aed" }, { n: "цамхгийн түвшин ×5", c: "#2563eb" }],
      lines: [{ y: Preq(), n: `P_min = ${Preq()} м`, c: "#16a34a" }, { y: 60, n: "P_max 60 м", c: "#7c3aed" }, { x: +hr.toFixed(2), c: "#64748b" }].concat(p.fire ? [{ y: 10, n: "гал: 10 м", c: "#dc2626" }] : []) });
    const s0 = [], s1 = [], s2 = [], s3 = []; R.out.forEach((o) => { s0.push([o.t, +(o.H[ci] - net.nodes[ci].e).toFixed(2)]); s1.push([o.t, +(o.H[net.hyd] - net.nodes[net.hyd].e).toFixed(2)]); s2.push([o.t, +(o.H[0] - net.nodes[0].e).toFixed(2)]); s3.push([o.t, +(o.L * 5).toFixed(2)]); });
    X.plotSet(0, s0); X.plotSet(1, s1); X.plotSet(2, s2); X.plotSet(3, s3);
  }
  function all() { run(); cfgChart(); refresh(); }
  const I = {
    title: "Сүлжээний тооцоо: цагирагт сүлжээ, насос, даралтат цамхаг, 24 цагийн горим, галын ус, шугамын диаметр",
    goal: "Хорооллын <b>цагирагт хуваарилах сүлжээг</b> (16 зангилаа, 25 шугам, цэвэр усны сан + насосны станц, даралтат цамхаг) <b>градиент аргаар</b> (Тодини–Пилати, Хазен–Вильямс) тооцоолж, өдрийн <b>хэрэглээний хуваарийн</b> дагуу 24 цагийн <b>хугацааны тооцоогоор</b> зангилааны даралт, шугамын хурд, цамхгийн түвшин, насосны ажиллагааг тодорхойлно; <b>галын усны</b> үеийн гидрантын үлдэгдэл даралтыг шалгаж, нарийсал үүсгэж буй шугамыг <b>томсгож</b> шийдэл гаргана.",
    kit: ["Сүлжээний бүдүүвч загвар, зангилааны газрын тэмдэг", "Гидравлик тооцооны программ (EPANET-ийн аргачлал)", "Хэрэглээний хоногийн хуваарь (орон сууц)", "Насосны H–Q муруй, цамхгийн өгөгдөл", "БНбД / СНиП 2.04.02-84: даралт, галын усны норм"],
    theory: `<p><b>Тэгшитгэл</b>: зангилаа бүрт Σ Q_орох − Σ Q_гарах = q_i; шугам бүрт H_i − H_j = h(Q). Хазен–Вильямс: h = 10.67·L·Q<sup>1.852</sup>/(C<sup>1.852</sup>·D<sup>4.87</sup>); насос: ΔH = 86 − 2200·Q².</p>
      <p><b>Градиент арга</b> (Тодини–Пилати 1987, EPANET): Q-ийн хувьд шугаман болгож A·H = F системийг (A_ii = Σp, A_ij = −p, p = 1/(dh/dQ)) бодоод Q = Q₀ − y + p·(H_i − H_j)-ээр шинэчилнэ, ΣΔQ/ΣQ &lt; 10⁻⁶ хүртэл давтана.</p>
      <p><b>Хугацааны тооцоо</b>: Δt = 15 мин; цамхгийн түвшин L ← L + Q_цамхаг·Δt/A; насосны удирдлага — цамхгийн түвшин 2.5 м-ээс доош асна, 6.5 м-ээс дээш зогсоно.</p>
      <p><b>Шаардлага</b> (СНиП 2.04.02-84): хамгийн бага чөлөөт даралт 10 м + 4 м × (давхар − 1) — 5 давхарт 26 м, 9 давхарт 42 м; сүлжээнд ≤ 60 м; галын үед гидрант дээр ≥ 10 м, үргэлжлэх хугацаа 3 ц; хурд 0.5–1.5 м/с (≤ 2–3 м/с галын үед). Хуучирсан хоолойд C буурч (130 → 80) алдагдал өснө.</p>`,
    safety: "Сүлжээнд даралт бууруулах/нэмэх өөрчлөлтийг хэрэглэгчдэд мэдэгдэж, үе шаттай хийнэ — гэнэтийн даралтын өөрчлөлт гидравлик цохилт, хуучин хоолойн гэмтэл үүсгэнэ. Галын гидрантыг нээхдээ удаан нээж, удаан хаана.",
    steps: ["Хэвийн хэрэглээгээр 24 цагийн тооцоо хийж даралт, хурд, цамхгийн түвшинг шинжил", "Хамгийн бага даралттай зангилаа, цагийг тодорхойл (оргил хэрэглээ)", "Галын ус (18–21 ц) нэмж гидрантын үлдэгдэл даралтыг шалга", "Нарийсал үүсгэж буй шугамыг сонгож диаметрийг томсгоод давт", "Хоолойн хуучралт (C) ба хэрэглээний өсөлтийн нөлөөг шалга", "Хувилбаруудыг бүртгэж дүгнэлт гарга"],
    params: [
      { k: "hr", n: "Харах цаг", u: "ц", min: 0, max: 24, step: 0.25, v: 8 },
      { k: "mult", n: "Хэрэглээний коэффициент (суурь 60 л/с)", min: 0.6, max: 1.6, step: 0.05, v: 1 },
      { k: "C", n: "Хазен–Вильямсын C (хоолойн төлөв)", opts: [["130", "130 — шинэ"], ["110", "110 — 20 жил"], ["90", "90 — хуучирсан"]], v: "130" },
      { k: "fl", n: "Барилгын давхар (P_min)", opts: [["5", "5 давхар — 26 м"], ["9", "9 давхар — 42 м"], ["2", "2 давхар — 14 м"]], v: "5" },
      { k: "fire", n: "Галын ус J15 гидрантаас (18–21 ц)", bool: true, v: false },
      { k: "qf", n: "Галын усны зарцуулга", u: "л/с", min: 10, max: 40, step: 5, v: 25 },
      { k: "ctl", n: "Насосны удирдлага", opts: [["tank", "Цамхгийн түвшнээр (2.5 / 6.5 м)"], ["always", "Байнга ажиллана"]], v: "tank" },
      { k: "pd", n: "Сонгосон шугамын диаметр", opts: [["100", "100 мм"], ["150", "150 мм"], ["200", "200 мм"], ["250", "250 мм"], ["300", "300 мм"], ["400", "400 мм"]], v: "100" },
    ],
    actions: [{ k: "play", n: "24 цаг тоглуулах", icon: "play", pri: true }, { k: "rec", n: "Хувилбар бүртгэх", icon: "plus" }, { k: "crit", n: "Нарийсал шугамыг олох", icon: "drop" }, { k: "orig", n: "Анхны диаметрүүд", icon: "reset" }],
    chart: { x: "Цаг, ц", y: "Даралт / түвшин, м", type: "line", series: [{ n: "P (хамгийн бага)", c: "#e11d48" }, { n: "P гидрант", c: "#f59e0b" }, { n: "P J1", c: "#7c3aed" }, { n: "цамхаг ×5", c: "#2563eb" }] },
    cols: ["Хэрэглээ ×", "C", "Гал, л/с", "Өөрчилсөн шугам", "P_min, м (зангилаа, ц)", "P_max, м", "Гидрант P (гал), м", "Цамхаг min–max, м", "v_max, м/с", "кВт·ц/м³", "Дүгнэлт"],
    view: { pos: [-1.0, 12.6, 14.6], target: [-1.1, 0.4, -0.5] },
    reset() { dmap = {}; sel = 19; hr = +p.hr; play = false; X.setParam("pd", String(curD()[sel])); all(); X.result(null); },
    onParam(k, v) {
      if (k === "hr") { hr = +v; play = false; refresh(); cfgChartLines(); return; }
      if (k === "pd") { const l = net.links[sel]; if (+v === l.D) delete dmap[sel]; else dmap[sel] = +v; X.step(3); }
      if (k === "fire" || k === "qf") X.step(2); if (k === "C" || k === "mult") X.step(4);
      all();
    },
    onAction(k) {
      if (k === "play") { if (play) return; play = true; hr = 0; X.step(0); return; }
      if (k === "orig") { dmap = {}; X.setParam("pd", String(curD()[sel])); all(); X.note("Бүх шугамын диаметрийг анхны утгад буцаав"); return; }
      if (k === "crit") { // оргил үеийн хамгийн их нэгж алдагдалтай шугам (м/км)
        const S = R.sum, o = R.out[Math.round(S.pmin.t * 4)], D = curD(); let best = -1, bj = 0;
        net.links.forEach((l, j) => { if (l.pump || !l.L) return; const q = Math.abs(o.Q[j]), hf = 10.67 * Math.pow(q, 1.852) / (Math.pow(+p.C, 1.852) * Math.pow(D[j] / 1000, 4.87)) * 1000; if (hf > best) { best = hf; bj = j; } });
        sel = bj; X.setParam("pd", String(D[bj])); refresh(); X.step(1); X.note(`${S.pmin.t} цагт хамгийн их нэгж алдагдал: ${net.links[bj].id} (D${D[bj]}) — ${nf(best, 1)} м/км`); return; }
      if (k === "rec") {
        const S = R.sum, pr = Preq(), ok = S.pmin.v >= pr && S.pmax <= 60 && (!p.fire || S.hydMin >= 10), ch = Object.keys(dmap).map((j) => `${net.links[j].id}→${dmap[j]}`).join(", ") || "—";
        X.row([nf(+p.mult, 2), String(p.C), p.fire ? String(p.qf) : "—", ch, `${nf(S.pmin.v, 1)} (${net.nodes[S.pmin.i].id}, ${nf(S.pmin.t, 2)})`, nf(S.pmax, 1), p.fire ? nf(S.hydMin, 1) : "—", `${nf(S.Lmin, 2)}–${nf(S.Lmax, 2)}`, nf(S.vmax, 2), nf(S.spE, 3), ok ? "Хангана" : "Хангахгүй"]);
        X.step(5);
        X.result(`24 цагийн тооцоо (градиент арга, ≤ ${S.maxIt} давталт/алхам): хамгийн бага даралт <b>${nf(S.pmin.v, 1)} м</b> — ${net.nodes[S.pmin.i].id}, ${nf(S.pmin.t, 2)} цагт (шаардлага ${pr} м ${S.pmin.v >= pr ? "✔" : "✘"}); хамгийн их ${nf(S.pmax, 1)} м ${S.pmax <= 60 ? "≤ 60 ✔" : "&gt; 60 м — даралт бууруулах бүс шаардлагатай"}. ` +
          (p.fire ? `Галын үед (${p.qf} л/с, 18–21 ц) гидрант J15-ийн үлдэгдэл даралт <b>${nf(S.hydMin, 1)} м</b> ${S.hydMin >= 10 ? "≥ 10 м ✔" : "&lt; 10 м ✘ — магистралийг томсгох"}. ` : "") +
          `Цамхгийн түвшин ${nf(S.Lmin, 2)}–${nf(S.Lmax, 2)} м${R.over > 1 ? `, халилт ${nf(R.over, 0)} м³` : ""}; хамгийн их хурд ${nf(S.vmax, 2)} м/с; насосны эрчим хүч ${nf(R.E, 0)} кВт·ц/хон (${nf(S.spE, 3)} кВт·ц/м³). ${ok ? "<b>Бүх шаардлага хангагдана.</b>" : "<b>Шаардлага хангахгүй</b> — «Нарийсал шугамыг олох», диаметр томсгох, эсвэл даралтын бүсчлэл/насос нэмэх."}`);
      }
    },
    tick(dt) {
      if (play) { hr = Math.min(24, hr + dt * 2); X.setParam("hr", +(Math.round(hr * 4) / 4).toFixed(2)); refresh(); if (Math.round(hr * 8) % 2 === 0) cfgChartLines(); if (hr >= 24) { play = false; X.step(1); } }
      const o = frame(), D = curD();
      for (let k = 0; k < m; k++) { const pp = pipes[k]; for (let j = 0; j < NPP; j++) { const i = k * NPP + j; if (!pp) { ppos[i * 3 + 1] = -5; continue; }
        const v = o.Q[k] / (Math.PI * Math.pow(D[k] / 1000, 2) / 4), Ls = Math.hypot(pp.b[0] - pp.a[0], pp.b[2] - pp.a[2]);
        PSs[i] = ((PSs[i] + dt * v * 0.35 / Math.max(Ls, 0.1)) % 1 + 1) % 1; ppos[i * 3] = lerp(pp.a[0], pp.b[0], PSs[i]); ppos[i * 3 + 1] = BY + 0.02; ppos[i * 3 + 2] = lerp(pp.a[2], pp.b[2], PSs[i]); } }
      pgeo.attributes.position.needsUpdate = true;
    },
    read() {
      const o = frame(), S = R.sum; let ci = 0, cp = 1e9; for (let i = 0; i < n; i++) { const P = o.H[i] - net.nodes[i].e; if (P < cp) { cp = P; ci = i; } }
      return [["Цаг", `${nf(o.t, 2)}`, "ц"], ["Нийт хэрэглээ", nf(o.dem * 1000, 1), "л/с"], ["Насос Q / H", o.on ? `${nf(o.Q[m - 1] * 1000, 1)} / ${nf(o.Hp, 1)}` : "зогссон", o.on ? "л/с · м" : ""], ["Цамхгийн түвшин", nf(o.L, 2), "м"],
        ["Хамгийн бага даралт (одоо)", `${nf(cp, 1)} (${net.nodes[ci].id})`, "м"], ["Хоногийн P_min", `${nf(S.pmin.v, 1)} (${net.nodes[S.pmin.i].id}, ${nf(S.pmin.t, 2)} ц)`, "м"], ["Хоногийн P_max", nf(S.pmax, 1), "м"],
        ["Гидрант P (гал)", p.fire ? nf(S.hydMin, 1) : "—", "м"], ["v_max", nf(S.vmax, 2), "м/с"], ["Эрчим хүч", `${nf(R.E, 0)} кВт·ц (${nf(S.spE, 3)} /м³)`]];
    },
    busy: () => play,
    snap: () => ({ dmap, sel, hr: +hr.toFixed(2), play }),
    load(s) { if (!s) return; dmap = s.dmap && typeof s.dmap === "object" ? s.dmap : {}; sel = Number.isInteger(s.sel) && pipes[s.sel] ? s.sel : 19; hr = clamp(+s.hr || 0, 0, 24); play = !!s.play; all(); },
    dispose() { K.free(); },
  };
  function cfgChartLines() { const pr = Preq(); X.chartCfg({ lines: [{ y: pr, n: `P_min = ${pr} м`, c: "#16a34a" }, { y: 60, n: "P_max 60 м", c: "#7c3aed" }, { x: +hr.toFixed(2), c: "#64748b" }].concat(p.fire ? [{ y: 10, n: "гал: 10 м", c: "#dc2626" }] : []) }); }
  return I;
}

/* ======================= бүртгэл ======================= */
const MODES = { hammer: HAMMER, sewer: SEWER, bdrain: BDRAIN, pump: PUMP, leak: LEAK, epanet: EPANET };
SG.sim("wnet", (X, mode) => (MODES[mode] || HAMMER)(X));
})();
