/* surgalt.mn — лабораторийн хөдөлгүүр «plumb»: барилгын сантехникийн инженерчлэл (их сургуулийн бакалаврын түвшин).
   cold  — 5–9 давхар орон сууцны хүйтэн усны босоо шугам (огтлол): магадлалын аргаар (СНиП 2.04.01-85*, СП 30.13330) тооцоот
           зарцуулга, хоолойн диаметр (v ≤ v_max), Дарси–Вейсбах + Свами–Жайн, орон нутгийн эсэргүүцэл, тоолуурын S·q², гудамжны
           шугамын даралт, дээд цэгийн чөлөөт даралт, өргөлтийн насос / хоёр бүс / даралт бууруулагч, давхар бүрийн даралтын өнгө;
   hot   — халуун усны эргэлтийн систем: дулааны төвийн хавтан дулаан солилцуур эсвэл бойлер, эргэлтийн насос, хоолойн тусгаарлалтын
           дулааны алдагдал (цилиндр ханын R'), 1D адвекц–хөргөлтийн загвар, цоргоны хүлээх хугацаа, Legionella (60/55 °C, 3 л дүрэм),
           термостат холигч, эрчим хүч, термал ариутгал;
   pipe  — хоолой холбох урлан: PPR гагнаас (DVS 2207-11 халаах хугацаа), PEX шахмал холбоос, зэсийн хялгасан гагнаас, ган хоолойн
           эрэг (ISO 7-1) алхам алхмаар; угсралтын гидравлик сорил (1.5×p_aж, 30 мин), дулааны тэлэлт ΔL = α·L·ΔT ба уян мөр L_B;
   mat   — хоолойн тэсрэлтийн сорил (ISO 1167 / ASTM D1599): σ = p(D − e)/(2e), SDR, PP-R урт хугацааны лавлах муруй (ISO 15874-2),
           20/60/70 °C-ийн 50 жилийн зөвшөөрөгдөх даралт, материалын харьцуулалт, p–t график;
   fix   — хавхлага, холигчийн огтлол (бөмбөлөгт, шибер, вентиль, эрвээхэй, буцахгүй (хаалттай/пүршит), даралт бууруулагч, термостат холигч),
           Q = Kv·√Δp, үндсэн ба суурилуулсан шинж (шугаман, тэнцүү хувь, авторитет), холих температур, хавхлага сонгох даалгавар;
   meter — усны тоолуурын шалгалтын стенд (ISO 4064 / OIML R49): цуваа 3 тоолуур, эзэлхүүний сав, Q1…Q4, алдаа ба MPE (±5 / ±2 %);
   fire  — спринклерийн систем (EN 12845 / NFPA 13): аюулын анги, эрчим, тооцооны талбай, q = K·√p, Хазен–Вильямс, насосны ажлын цэг,
           шилэн колбын идэвхжилт (Алперт, RTI), шүрших хөдөлгөөн, гидрантын Пито сорил (NFPA 291) → тэжээлийн муруй.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр/материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед л зурна. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, GR = 9.81, RHO = 998;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smo = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); l.show(s !== ""); } }; // хоосон шошго харагдахгүй
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
}
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, blending: o.add ? T.AdditiveBlending : T.NormalBlending }); };
// Бүлгийг хоослох: геометр, өөрийн (хуваалцаагүй) материал, текстурыг чөлөөлнө
function clearG(gr) { while (gr.children.length) { const c = gr.children[gr.children.length - 1]; gr.remove(c); c.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (mm.userData?.shared) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); } }
// Хоолойн шугам: цэгүүдийн хооронд цилиндр + тохойд бөмбөлөг
function pipeRun(X, par, pts, r, m, o = {}) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], c = X.cyl(r, r, 1, m, { seg: o.seg || 14 }); par.add(c); seg(c, a[0], a[1], a[2], b[0], b[1], b[2]); out.push(c); }
  if (o.joints !== false) for (let i = 1; i < pts.length - 1; i++) { const s = X.sphere(r * 1.12, m, { seg: 12 }); par.add(s); s.position.set(pts[i][0], pts[i][1], pts[i][2]); out.push(s); }
  return out;
}
// Хөдөлгөөнт цэгүүд (урсгалын бөөм): InstancedMesh, кадр бүр шинэ объектгүй
function dots(X, n, r, hex, o = {}) {
  const im = new T.InstancedMesh(new T.SphereGeometry(r, 7, 5), own(X, hex, { r: 0.2, e: o.e || hex, ei: o.ei ?? 0.5, op: o.op }), n);
  im.frustumCulled = false; im.renderOrder = 4; const m4 = new T.Matrix4(); m4.makeScale(0, 0, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, m4);
  return { im, n, put(i, x, y, z, s = 1) { m4.makeScale(s, s, s); m4.setPosition(x, y, z); im.setMatrixAt(i, m4); }, hide(i) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); }, done() { im.instanceMatrix.needsUpdate = true; } };
}
// Олон шугаман зам: цэгийн массив → s (0…L) байрлал
function path(pts) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const P = { pts, L, len: L[L.length - 1], at(s, out) { s = clamp(s, 0, P.len); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const a = pts[i - 1], b = pts[i], t = (s - L[i - 1]) / Math.max(1e-9, L[i] - L[i - 1]); out[0] = lerp(a[0], b[0], t); out[1] = lerp(a[1], b[1], t); out[2] = lerp(a[2], b[2], t); out[3] = i - 1; return out; } };
  return P;
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// Текстийг өргөнд багтаах (фонтыг багасгана)
function fitTxt(c, s, x, y, maxW, px, o = {}) { let f = px; c.font = F(f, o.w || 700); while (f > 9 && c.measureText(s).width > maxW) { f -= 1; c.font = F(f, o.w || 700); } txt(c, s, x, y, Object.assign({}, o, { f: o.mono ? FM(f, o.w || 700) : F(f, o.w || 700) })); }
// Даралт хэмжүүрийн нүүр (канвас): gaugeFace(ctx, S, v, max, unit, title, red)
function gaugeFace(c, S, v, max, unit, title, red) {
  const R = S / 2; c.clearRect(0, 0, S, S); c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(R, R, R - 2, 0, TAU); c.fill();
  c.lineWidth = S * 0.035; c.strokeStyle = "#334155"; c.beginPath(); c.arc(R, R, R - S * 0.03, 0, TAU); c.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, ang = (x) => a0 + (a1 - a0) * clamp(x / max, 0, 1.02);
  if (red != null && red < max) { c.strokeStyle = "rgba(220,38,38,.85)"; c.lineWidth = S * 0.05; c.beginPath(); c.arc(R, R, R * 0.78, ang(red), a1); c.stroke(); }
  const st = max / 10;
  for (let i = 0; i <= 50; i++) { const a = ang(i * max / 50), big = i % 5 === 0, r1 = R * 0.84, r2 = R * (big ? 0.7 : 0.77); c.strokeStyle = "#0f172a"; c.lineWidth = big ? S * 0.014 : S * 0.007; c.beginPath(); c.moveTo(R + Math.cos(a) * r1, R + Math.sin(a) * r1); c.lineTo(R + Math.cos(a) * r2, R + Math.sin(a) * r2); c.stroke(); if (big && i % 10 === 0) txt(c, String(+(i / 5 * st).toFixed(2)), R + Math.cos(a) * R * 0.55, R + Math.sin(a) * R * 0.55, { f: F(S * 0.085, 800), a: "center" }); }
  txt(c, unit, R, R * 1.36, { f: F(S * 0.08, 800), a: "center", c: "#334155" }); if (title) txt(c, title, R, R * 0.62, { f: F(S * 0.065, 700), a: "center", c: "#64748b" });
  const a = ang(v); c.strokeStyle = "#dc2626"; c.lineWidth = S * 0.022; c.lineCap = "round"; c.beginPath(); c.moveTo(R - Math.cos(a) * R * 0.14, R - Math.sin(a) * R * 0.14); c.lineTo(R + Math.cos(a) * R * 0.8, R + Math.sin(a) * R * 0.8); c.stroke(); c.lineCap = "butt";
  c.fillStyle = "#1f2937"; c.beginPath(); c.arc(R, R, S * 0.05, 0, TAU); c.fill();
}
// gauge(X, r, {max, unit, title, red}) → {g, set(v)} — 3D манометр (+z тийш харна)
function gauge(X, r, o) {
  const [cv, c] = canvas(256, 256), tex = ctex(cv), g = new T.Group();
  const body = X.cyl(r * 1.1, r * 1.1, r * 0.4, X.mat("#a3acb9", { m: 0.75, r: 0.3 }), { seg: 24 }); body.rotation.x = Math.PI / 2; g.add(body);
  const face = new T.Mesh(new T.CircleGeometry(r, 36), basic(X, { map: tex })); face.position.z = r * 0.4 + 0.004; g.add(face);
  const stem = X.cyl(r * 0.18, r * 0.18, r * 0.9, X.mat("#b8860b", { m: 0.7, r: 0.35 }), { seg: 10 }); stem.position.set(0, -r * 1.95, r * 0.2); g.add(stem);
  let last = null; const G = { g, max: o.max, set(v) { const k = Math.round(clamp(v, 0, G.max * 1.05) / G.max * 400); if (k === last) return; last = k; gaugeFace(c, 256, v, G.max, o.unit, o.title, o.red); tex.needsUpdate = true; }, setMax(m, red) { if (m !== G.max || red !== o.red) { G.max = m; o.red = red; last = null; } } };
  G.set(0); return G;
}
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// Хүснэгт зурах (монитор): cols [[гарчиг, өргөн, align]], rows [[...]], x, y, мөрийн өндөр
function table(c, x, y, cols, rows, rh, o = {}) {
  let xx = x; c.fillStyle = o.hbg || "#1e293b"; c.fillRect(x, y, cols.reduce((s, q) => s + q[1], 0), rh);
  for (const [h, w, a] of cols) { fitTxt(c, h, a === "left" ? xx + 6 : xx + w / 2, y + rh / 2, w - 8, rh * 0.56, { a: a === "left" ? "left" : "center", c: "#cbd5e1" }); xx += w; }
  rows.forEach((r, i) => { const yy = y + rh * (i + 1); if (i % 2) { c.fillStyle = "rgba(148,163,184,.08)"; c.fillRect(x, yy, xx - x, rh); } let x2 = x;
    r.forEach((s, j) => { const [, w, a] = cols[j], col = (o.colr && o.colr(i, j)) || "#e2e8f0"; fitTxt(c, String(s), a === "left" ? x2 + 6 : x2 + w / 2, yy + rh / 2, w - 8, rh * 0.58, { a: a === "left" ? "left" : "center", c: col, mono: a !== "left", w: 600 }); x2 += w; }); });
}

/* ======================= cold — хүйтэн усны босоо шугам ======================= */
// Хоолойн сортамент: [нэрлэсэн, дотоод диаметр мм]; ε — эквивалент барзгар, мм
const PIPES = {
  ppr: { n: "PPR PN20 (ISO 15874, SDR 6)", s: "PPR", eps: 0.007, D: [[20, 13.2], [25, 16.6], [32, 21.2], [40, 26.6], [50, 33.4], [63, 42.0], [75, 50.0], [90, 60.0], [110, 73.4]], lb: (o) => "Ø" + o },
  st: { n: "Цайрдсан ган (ГОСТ 3262, ашиглалтад)", s: "ган", eps: 0.2, D: [[15, 15.7], [20, 21.2], [25, 27.1], [32, 35.9], [40, 41.0], [50, 53.0], [65, 67.5], [80, 80.5], [100, 105.0]], lb: (o) => "DN" + o },
};
// Тоолуур: [DN, S м/(л/с)², зөвшөөрөгдөх алдагдал м] — СП 30.13330 (сэнсэн ≤ 5 м, турбин ≤ 2.5 м)
const METERS = [[15, 14.5, 5], [20, 5.18, 5], [25, 2.64, 5], [32, 1.3, 5], [40, 0.32, 5], [50, 0.265, 2.5], [65, 0.0675, 2.5], [80, 0.0265, 2.5]];
const NU10 = 1.31e-6; // 10 °C усны кинематик зуурамтгай, м²/с
function fricF(Re, rel) { if (Re < 1) return 0; if (Re < 2300) return 64 / Re; const a = Math.log10(rel / 3.7 + 5.74 / Math.pow(Re, 0.9)); return 0.25 / (a * a); }
// hl(q л/с, d мм, L м, ζ, ε мм) → {v, Re, f, hf, hm} (м)
function hl(q, dmm, L, zeta, eps, nu = NU10) { const d = dmm / 1000, A = Math.PI * d * d / 4, v = q / 1000 / A, Re = v * d / nu, f = fricF(Re, eps / dmm), hv = v * v / (2 * GR); return { v, Re, f, hf: f * L / d * hv, hm: zeta * hv }; }
function pickD(tab, q, vmax, dmin = 0) { for (const [o, di] of tab) { if (di < dmin) continue; if (q / 1000 / (Math.PI * (di / 1000) ** 2 / 4) <= vmax) return [o, di]; } return tab[tab.length - 1]; }
// СНиП 2.04.01-85* хавсралт 4-ийн α(NP) хүснэгтийн ойролцоолол
const alphaNP = (np) => np <= 0.015 ? 0.2 : 0.2 + 0.777 * Math.pow(np - 0.015, 0.686);
const BLD = { x0: -6.8, x1: -0.6, z0: -2.6, z1: 1.4, YG: 1.5, SC: 0.92 / 3 };
const yOf = (zm) => BLD.YG + zm * BLD.SC;          // тэмдэг (м, газрын түвшнээс) → загварын y
const zFl = (k) => 1.2 + (k - 1) * 3;               // k-р давхрын шалны тэмдэг, м
const Z_MAIN = -3.5, Z_B = -2.2;                    // гудамжны шугам (хөлдөлтийн гүнээс доош), подвалын магистраль
const kPa = (H) => H * RHO * GR / 1000;

// Барилгын огтлол: суурь, арын ба зүүн хана, давхрын хавтан, ариун цэврийн хэрэгсэл
function shell(X, put, N, o = {}) {
  const { x0, x1, z0, z1 } = BLD, w = x1 - x0, cx = (x0 + x1) / 2, d = z1 - z0, cz = (z0 + z1) / 2;
  const conc = X.mat("#b8bcc2", { r: 0.9 }), wallM = X.mat("#ece6dc", { r: 0.95 }), slabM = X.mat("#d3d7dc", { r: 0.85 }), edgeM = X.mat("#7c8796", { r: 0.7 }), por = X.mat("#fbfdff", { r: 0.22 }), wood = X.mat("#c8a27a", { r: 0.7 }), steelM = X.mat("#cbd5e1", { m: 0.7, r: 0.3 });
  const yB = yOf(-2.7), yTop = yOf(zFl(N) + 3);
  put(X.box(w + 0.2, yB, d + 0.2, conc), cx, 0, cz);
  put(X.box(w + 0.14, yTop - yB, 0.12, wallM), cx - 0.07, yB, z0 - 0.06);
  put(X.box(0.14, yTop - yB, d, wallM), x0 - 0.07, yB, cz);
  for (let k = 1; k <= N + 1; k++) { const y = yOf(zFl(k)); put(X.box(w, 0.09, d, slabM), cx, y - 0.09, cz); put(X.box(w, 0.09, 0.03, edgeM), cx, y - 0.09, z1 + 0.015, false); }
  if (o.fixtures === false) return;
  for (let k = 1; k <= N; k++) {
    const y = yOf(zFl(k)), zb = z0 + 0.22;
    put(X.box(0.52, 0.17, 0.23, por), -6.15, y, zb + 0.115);                                   // ванн
    put(X.box(0.05, 0.22, 0.05, por), -5.45, y, zb + 0.06, false); put(X.box(0.17, 0.05, 0.13, por), -5.45, y + 0.22, zb + 0.07); // угаалтуур
    put(X.box(0.11, 0.12, 0.16, por), -4.85, y, zb + 0.1, false); put(X.box(0.15, 0.13, 0.05, por), -4.85, y + 0.12, zb + 0.03, false); // суултуур
    put(X.box(0.11, 0.12, 0.16, por), -2.65, y, zb + 0.1, false); put(X.box(0.15, 0.13, 0.05, por), -2.65, y + 0.12, zb + 0.03, false);
    put(X.box(0.05, 0.22, 0.05, por), -2.05, y, zb + 0.06, false); put(X.box(0.17, 0.05, 0.13, por), -2.05, y + 0.22, zb + 0.07);
    put(X.box(0.62, 0.27, 0.2, wood), -1.25, y, zb + 0.1); put(X.box(0.2, 0.02, 0.13, steelM), -1.25, y + 0.27, zb + 0.1, false); // гал тогоо
  }
}

function COLD(X) {
  const p = X.p, B = BLD;
  const dyn = new T.Group(); X.add(dyn, 0, 0, 0);
  const put = (m, x, y, z, sh = true) => { dyn.add(m); m.position.set(x, y, z); if (sh && !m.material.transparent) m.castShadow = m.receiveShadow = true; return m; };
  const blueM = X.mat("#2563eb", { r: 0.45, m: 0.2 }), castM = X.mat("#1e3a5f", { m: 0.5, r: 0.45 }), brass = X.mat("#b8860b", { m: 0.75, r: 0.3 }), redM = X.mat("#dc2626", { r: 0.45 }), greyM = X.mat("#64748b", { m: 0.5, r: 0.4 });
  /* ---------- хөрс, гудамжны шугам, оролт ---------- */
  X.tag(X.add(X.box(1.1, B.YG, B.z1 - B.z0 + 0.2, own(X, "#8b6b4a", { r: 1, op: 0.55 })), -7.5, 0, (B.z0 + B.z1) / 2), "Хөрс (огтлол): УБ-ын хөлдөлтийн гүн ≈ 3.2 м — гудамжны шугамыг −3.5 м-т тавина");
  X.add(X.box(1.12, 0.04, B.z1 - B.z0 + 0.22, X.mat("#5b7d3a", { r: 1 })), -7.5, B.YG, (B.z0 + B.z1) / 2);
  const yM = yOf(Z_MAIN), yb = yOf(Z_B);
  const mainP = X.add(X.cyl(0.17, 0.17, 1, castM), 0, 0, 0); seg(mainP, -7.62, yM, B.z0 - 0.2, -7.62, yM, 2.9); X.tag(mainP, "Гудамжны ус хангамжийн шугам Ø160 мм (ширэм / PE100)");
  { const fl = X.cyl(0.24, 0.24, 0.08, castM); X.add(fl, 0, 0, 0); seg(fl, -7.62, yM, 2.82, -7.62, yM, 2.9); }
  pipeRun(X, X.g, [[-7.62, yM, -0.8], [-7.2, yM, -0.8], [-7.2, yb, -0.8], [-6.95, yb, -0.8]], 0.075, blueM);
  { const wv = X.cyl(0.05, 0.05, 0.5, greyM); X.add(wv, -7.42, yM, -0.8); X.add(X.cyl(0.11, 0.11, 0.03, redM), -7.42, yM + 0.5, -0.8); X.tag(wv, "Холболтын хаалт (гудамжны худгийн доторх)"); }
  /* ---------- монитор ---------- */
  const mon = X.monitor({ w: 6.0, h: 3.6 }); X.add(mon.g, 4.65, 0, -1.4, -0.12); X.tag(mon.g, "Гидравлик тооцооны дэлгэц — эгзэгтэй зам");
  /* ---------- манометрүүд ---------- */
  const gIn = gauge(X, 0.17, { max: 1.0, unit: "МПа", title: "оролт", red: 0.6 }); X.add(gIn.g, -6.55, yb + 0.075 + 0.33, -0.8); X.tag(gIn.g, "Оролтын манометр (тоолуурын өмнө)");
  const gOut = gauge(X, 0.17, { max: 1.0, unit: "МПа", title: "босоо ш.", red: 0.6 }); X.add(gOut.g, -4.05, yb + 0.075 + 0.33, -0.8); X.tag(gOut.g, "Босоо шугамын суурийн манометр");
  /* ---------- урсгалын бөөм ---------- */
  const NP = 90, FD = dots(X, NP, 0.04, "#7dd3fc", { ei: 0.9 }); X.add(FD.im, 0, 0, 0);
  const ps = new Float32Array(NP); for (let i = 0; i < NP; i++) ps[i] = i / NP;
  let FP = null, FV = []; const _o = [0, 0, 0, 0];
  /* ---------- шошго ---------- */
  const lbF = []; for (let k = 1; k <= 9; k++) lbF.push(X.label("", [B.x1 + 1.15, yOf(zFl(k)) + 0.42, B.z1 - 0.3]));
  const lbMain = X.label("Гудамжны шугам", [-7.62, yM + 0.3, 2.75]), lbMet = X.label("Тоолуурын зангилаа", [-5.75, yb + 0.55, -0.55]), lbPump = X.label("Өргөлтийн насос", [-4.55, yb + 0.85, -0.2]);
  /* ---------- тооцоо ---------- */
  let C = null, run = false, matF = [], prvM = [], pumpG = null;
  function calc() {
    const N = p.n | 0, na = p.na | 0, PT = PIPES[p.mat] || PIPES.ppr, vmax = +p.vmax, U = +p.U;
    const P = 5.6 * U / (0.2 * 4 * 3600), qs = (a) => a > 0 ? 5 * 0.2 * alphaNP(a * 4 * P) : 0;
    const Hm = (pa) => pa / (RHO * GR), H0 = Hm(p.pm * 1e6), Hreq = Hm(p.preq * 1e3), Hmax = Hm(0.45e6), Hprv = Hm(0.3e6);
    const S = (nm, apts, L, zeta, dmin) => { const q = qs(apts), [o, d] = pickD(PT.D, q, vmax, dmin), r = hl(q, d, L, zeta, PT.eps); return { nm, apts, np: apts * 4 * P, a: alphaNP(apts * 4 * P), q, o, d, v: r.v, hf: r.hf, hm: r.hm, h: r.hf + r.hm, L }; };
    const aT = na * N * (p.nR | 0), sv = S("Гудамж → тоолуур", aT, 20, 3.9, 26), qT = sv.q;
    const mt = METERS.find((m) => m[1] * qT * qT <= m[2] && m[0] >= 20) || METERS[METERS.length - 1], hmet = mt[1] * qT * qT;
    const bm = S("Подвалын магистраль", aT, 15, 3.2, 26);
    const Hin = H0 - (Z_B - Z_MAIN) - sv.h - hmet - bm.h;
    const br = S("Айлын салаа → холигч", 1, 10, 9.8, 13), hbr = br.h + 14.5 * br.q * br.q;
    function riser(fl, Hb) {
      const top = fl.length ? Math.max(...fl) : 0, secs = [], out = {}; let cum = 0;
      for (let j = 1; j <= top; j++) { let above = 0; for (const k of fl) if (k >= j) above++;
        const s = S(`Босоо ${j - 1}→${j} давхар`, above * na, j === 1 ? zFl(1) + 0.3 - Z_B + 1.5 : 3, j === 1 ? 2.0 : 0.5, 16); cum += s.h; secs.push(s);
        if (fl.includes(j)) out[j] = { Hin: Hb - (zFl(j) + 0.3 - Z_B) - cum, cum }; }
      return { secs, out, cum, top };
    }
    const fx = (Hi, prv) => (prv ? Math.min(Hi, Hprv - 1.0) : Hi) - hbr - 0.7;
    const need = (r, k) => (zFl(k) + 1.0 - Z_B) + r.out[k].cum + hbr + Hreq + 1.0;
    const all = Array.from({ length: N }, (_, i) => i + 1);
    let kL = N, R1 = null, R2 = null, Hset = 0, Hp = 0;
    const Hs0 = H0 - (Z_B - Z_MAIN);
    if (p.zone === "direct") R1 = riser(all, Hin);
    else if (p.zone === "boost") { const r0 = riser(all, 0); Hset = Math.ceil(need(r0, N) * 2) / 2; Hp = Math.max(0, Hset - Hin); R1 = riser(all, Math.max(Hin, Hset)); kL = Hp > 0 ? 0 : N; }
    else { kL = 0; for (let k = N; k >= 1; k--) { const r = riser(all.slice(0, k), Hin); if (fx(r.out[k].Hin, false) >= Hreq) { kL = k; break; } }
      if (kL > 0) R1 = riser(all.slice(0, kL), Hin);
      if (kL < N) { const up = all.slice(kL), r0 = riser(up, 0); Hset = Math.ceil(need(r0, N) * 2) / 2; Hp = Math.max(0, Hset - Hin); R2 = riser(up, Math.max(Hin, Hset)); } }
    const fl = [], warn = [];
    for (let k = 1; k <= N; k++) {
      const onR2 = R2 && k > kL, R = onR2 ? R2 : R1, pumped = onR2 || (p.zone === "boost" && Hp > 0);
      const Hbs = pumped ? Math.max(Hin, Hset) : Hs0, HsIn = Hbs - (zFl(k) + 0.3 - Z_B);
      const prv = !!p.prv && HsIn - 0.7 > Hmax;
      const Hi = R.out[k].Hin, Hd = fx(Hi, prv), Hs = (prv ? Math.min(HsIn, Hprv) : HsIn) - 0.7;
      fl.push({ k, z: onR2 ? 2 : 1, pumped, prv, Hd, Hs, ok: Hd >= Hreq && Hs <= Hmax, low: Hd < Hreq, high: Hs > Hmax });
    }
    const topR = R2 || R1, crit = [sv, { nm: `Усны тоолуур DN${mt[0]} (S = ${mt[1]})`, q: qT, o: mt[0], d: 0, v: NaN, h: hmet, meter: 1 }, bm];
    if (Hp > 0) crit.push({ nm: `Өргөлтийн насос (+${nf(Hp, 1)} м)`, q: (R2 || R1).secs[0].q, o: 0, d: 0, v: NaN, h: -Hp, pump: 1 });
    for (const s of topR.secs) crit.push(s); crit.push(Object.assign({}, br, { nm: `Салаа + айлын тоолуур (${N}-р давхар)`, h: hbr }));
    const low = fl.filter((f) => f.low), high = fl.filter((f) => f.high), vMax = Math.max(...crit.filter((s) => Number.isFinite(s.v)).map((s) => s.v));
    if (low.length) warn.push(`${low.map((f) => f.k).join(", ")}-р давхарт чөлөөт даралт ${nf(p.preq, 0)} кПа-аас бага`);
    if (high.length) warn.push(`${high.map((f) => f.k).join(", ")}-р давхарт статик даралт 0.45 МПа-аас их`);
    if (hmet > mt[2]) warn.push("тоолуурын алдагдал хэтэрсэн");
    const Qp = Hp > 0 ? (R2 || R1).secs[0].q : 0, Pw = Hp > 0 ? RHO * GR * Qp / 1000 * Hp / 0.55 : 0;
    C = { N, na, P, PT, qT, sv, mt, hmet, bm, br, hbr, H0, Hreq, Hmax, Hin, Hset, Hp, kL, R1, R2, fl, crit, warn, vMax, Qp, Pw, Hs0, sumH: crit.reduce((s, q) => s + (q.pump ? 0 : q.h), 0) };
  }
  const pcol = (pk) => pk < p.preq ? "#dc2626" : pk < +p.preq + 60 ? "#f59e0b" : pk < 300 ? "#16a34a" : pk <= 450 ? "#0284c7" : "#a21caf";
  /* ---------- 3D загвар ---------- */
  function build() {
    clearG(dyn); matF = []; prvM = []; const N = C.N, rv = (d) => 0.034 + d / 1000 * 1.05;
    shell(X, put, N);
    for (let k = 1; k <= N; k++) matF.push(own(X, "#2563eb", { r: 0.4, m: 0.15 }));
    const xr1 = -3.85, xr2 = -3.45, zr1 = -2.3, zr2 = -2.05, zbr = B.z0 + 0.15;
    const riserMesh = (R, xr, zr, kFrom) => { if (!R) return; let y0 = yb;
      R.secs.forEach((s, i) => { const j = i + 1, y1 = yOf(zFl(j) + 0.3), m = j >= kFrom ? matF[j - 1] : matF[Math.max(0, kFrom - 1)] || blueM; const c = X.cyl(rv(s.d), rv(s.d), 1, m, { seg: 14 }); dyn.add(c); seg(c, xr, y0, zr, xr, y1 + (j === R.top ? 0.05 : 0), zr); y0 = y1; });
      X.tag(dyn.children[dyn.children.length - 1], `Босоо шугам (${C.PT.s}), доод хэсэг ${C.PT.lb(R.secs[0].o)} → дээд ${C.PT.lb(R.secs[R.secs.length - 1].o)}`); };
    if (C.R1) riserMesh(C.R1, xr1, zr1, 1);
    if (C.R2) riserMesh(C.R2, xr2, zr2, C.kL + 1);
    // салаа, айлын тоолуур, PRV
    for (const f of C.fl) {
      const y = yOf(zFl(f.k) + 0.3), xr = f.z === 2 ? xr2 : xr1, zr = f.z === 2 ? zr2 : zr1, m = matF[f.k - 1], r = 0.032;
      pipeRun(X, dyn, [[xr, y, zr], [xr, y, zbr]], r, m, { joints: false });
      pipeRun(X, dyn, [[-6.35, y, zbr], [xr, y, zbr], [-0.95, y, zbr]], r, m, { joints: false });
      for (const s of [-1, 1]) { const mx = xr + s * 0.32; put(X.box(0.12, 0.09, 0.09, "#1d4ed8"), mx, y - 0.045, zbr, false);
        if (f.prv) { const pv = put(X.box(0.08, 0.13, 0.08, brass), xr + s * 0.5, y - 0.03, zbr, false); prvM.push(pv); X.tag(pv, `Даралт бууруулагч (PRV) 0.3 МПа — ${f.k}-р давхар`); } }
      for (const x of [-6.15, -5.45, -4.85, -2.65, -2.05, -1.25]) { const st = X.cyl(0.018, 0.018, 1, m, { seg: 8 }); dyn.add(st); seg(st, x, y, zbr, x, y + 0.09, zbr); }
    }
    // подвал: тоолуурын зангилаа, насос, хоолой
    const ym = yb, zr = -0.8;
    pipeRun(X, dyn, [[-6.95, ym, zr], [-5.15, ym, zr]], 0.075, blueM, { joints: false });
    put(X.cyl(0.1, 0.1, 0.05, redM), -6.75, ym + 0.2, zr, false); put(X.cyl(0.022, 0.022, 0.2, greyM), -6.75, ym, zr, false);
    put(X.box(0.2, 0.16, 0.14, "#64748b"), -6.3, ym - 0.08, zr, false);
    const met = put(X.box(0.34, 0.2, 0.22, "#1d4ed8"), -5.85, ym - 0.1, zr); X.tag(met, `Барилгын усны тоолуур DN${C.mt[0]}, h = S·q² = ${nf(C.hmet, 2)} м`);
    put(X.cyl(0.09, 0.09, 0.05, "#f8fafc"), -5.85, ym + 0.1, zr, false);
    put(X.box(0.16, 0.14, 0.14, "#475569"), -5.45, ym - 0.07, zr, false);
    const usePump = C.Hp > 0;
    if (usePump) {
      pumpG = new T.Group(); dyn.add(pumpG); pumpG.position.set(-4.55, yOf(-2.7), zr);
      const sk = X.box(1.05, 0.06, 0.55, greyM); pumpG.add(sk);
      for (const dx of [-0.22, 0.22]) { const b = X.cyl(0.09, 0.11, 0.24, "#0e7490", { m: 0.4, r: 0.35 }); b.position.set(dx, 0.06, 0); pumpG.add(b); const mo = X.cyl(0.085, 0.085, 0.3, "#334155", { m: 0.5, r: 0.4 }); mo.position.set(dx, 0.3, 0); pumpG.add(mo); }
      const tk = X.cyl(0.11, 0.11, 0.38, "#dc2626", { r: 0.4 }); tk.position.set(0.42, 0.06, 0.26); pumpG.add(tk);
      X.tag(pumpG, `Өргөлтийн насосны блок (2 × 100 %, давтамжийн хувиргагч): Q = ${nf(C.Qp * 3.6, 2)} м³/ц, H = ${nf(C.Hp, 1)} м`);
    }
    if (C.R1 && C.R2) { pipeRun(X, dyn, [[-5.15, ym, zr], [-5.15, ym, -1.9], [xr1, ym, -1.9], [xr1, ym, zr1]], 0.06, blueM); pipeRun(X, dyn, [[-5.15, ym, zr], [xr2, ym, zr], [xr2, ym, zr2]], 0.07, blueM); }
    else if (C.R1) pipeRun(X, dyn, [[-5.15, ym, zr], [xr1, ym, zr], [xr1, ym, zr1]], 0.07, blueM);
    else if (C.R2) pipeRun(X, dyn, [[-5.15, ym, zr], [xr2, ym, zr], [xr2, ym, zr2]], 0.07, blueM);
    lbPump.show(usePump);
    // урсгалын зам: гудамж → тоолуур → (насос) → босоо → дээд давхрын ванн
    const xr = C.R2 ? xr2 : xr1, zrr = C.R2 ? zr2 : zr1, yt = yOf(zFl(N) + 0.3);
    const pts = [[-7.62, yM, 2.6], [-7.62, yM, -0.8], [-7.2, yM, -0.8], [-7.2, yb, -0.8], [xr, yb, -0.8], [xr, yb, zrr], [xr, yt, zrr], [xr, yt, zbr], [-6.15, yt, zbr], [-6.15, yt + 0.09, zbr]];
    FP = path(pts); const topS = C.crit[C.crit.length - 2];
    FV = [0.9, C.sv.v, C.sv.v, C.sv.v, C.bm.v, C.bm.v, (C.R2 || C.R1).secs[0].v * 0.8 + topS.v * 0.2, C.br.v, C.br.v];
    for (let k = 0; k < 9; k++) lbF[k].show(k < N);
    paint();
  }
  function paint() {
    if (!C) return;
    for (const f of C.fl) { const v = run ? f.Hd : f.Hs, m = matF[f.k - 1]; if (m) m.color.copy(X.col(pcol(kPa(v))));
      setL(lbF[f.k - 1], `${f.k}: ${v > 0 ? nf(kPa(v) / 1000, 3) + " МПа" : "ус хүрэхгүй"}${f.prv ? " PRV" : ""}${f.z === 2 ? " (II)" : ""}${run && f.low ? " ✗" : ""}${!run && f.high ? " ⚠" : ""}`); }
    gIn.set(run ? (C.H0 - C.sv.h) * RHO * GR / 1e6 - (Z_B - Z_MAIN) * RHO * GR / 1e6 : C.Hs0 * RHO * GR / 1e6);
    const Hb = C.Hp > 0 ? Math.max(C.Hin, C.Hset) : (run ? C.Hin : C.Hs0); gOut.set(Hb * RHO * GR / 1e6);
    drawMon();
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    fitTxt(c, "Эгзэгтэй замын гидравлик тооцоо (СП 30)", 20, 30, W - 40, 32, { c: "#f8fafc", w: 800 });
    fitTxt(c, `P = ${nf(C.P, 4)} · ${C.PT.s} · v ≤ ${nf(+p.vmax, 1)} м/с · ${run ? "ДИНАМИК (тооцоот урсгал)" : "СТАТИК (урсгалгүй)"}`, 20, 68, W - 40, 24, { c: "#93c5fd", w: 700 });
    const R = C.R2 || C.R1, rs = R.secs, rsH = rs.reduce((a, q) => a + q.h, 0), rsV = Math.max(...rs.map((q) => q.v)), br = C.crit[C.crit.length - 1];
    const rows = [["Гудамж → тоолуур", nf(C.sv.q, 2), C.PT.lb(C.sv.o), nf(C.sv.v, 2), nf(C.sv.h, 2)], [`Тоолуур DN${C.mt[0]}`, nf(C.qT, 2), "S·q²", "—", nf(C.hmet, 2)], ["Подвалын магистраль", nf(C.bm.q, 2), C.PT.lb(C.bm.o), nf(C.bm.v, 2), nf(C.bm.h, 2)]];
    if (C.Hp > 0) rows.push(["Өргөлтийн насос", nf(C.Qp, 2), "—", "—", "+" + nf(C.Hp, 1)]);
    rows.push([`Босоо шугам (${rs.length} хэсэг)`, `${nf(rs[0].q, 2)}→${nf(rs[rs.length - 1].q, 2)}`, `${C.PT.lb(rs[0].o)}→${C.PT.lb(rs[rs.length - 1].o)}`, nf(rsV, 2), nf(rsH, 2)], [`Салаа + айлын тоолуур`, nf(br.q, 2), C.PT.lb(br.o), nf(br.v, 2), nf(br.h, 2)]);
    const rh = 46; table(c, 14, 92, [["Хэсэг", 400, "left"], ["q, л/с", 150], ["d", 170], ["v, м/с", 130], ["h, м", 140]], rows, rh, { colr: (i, j) => j === 3 && rows[i][3] !== "—" && +rows[i][3] > +p.vmax + 1e-9 ? "#fca5a5" : j === 4 && rows[i][4][0] === "+" ? "#86efac" : null });
    const y0 = 92 + rh * (rows.length + 1) + 30, top = C.fl[C.N - 1], ok1 = top.Hd >= C.Hreq, ok2 = C.fl[0].Hs <= C.Hmax;
    fitTxt(c, `H₀ = ${nf(C.H0, 1)} м · Δz = ${nf(zFl(C.N) + 1 - Z_MAIN, 1)} м · Σh = ${nf(C.sumH, 2)} м`, 20, y0, W - 40, 27, { c: "#e2e8f0" });
    fitTxt(c, `${C.N}-р давх. холигч: ${nf(Math.max(0, kPa(top.Hd)), 0)} кПа (≥ ${p.preq}) ${ok1 ? "✓" : "✗"}   1-р давх. статик: ${nf(kPa(C.fl[0].Hs), 0)} кПа (≤ 450) ${ok2 ? "✓" : "✗"}`, 20, y0 + 40, W - 40, 27, { c: ok1 && ok2 ? "#86efac" : "#fca5a5" });
    fitTxt(c, C.Hp > 0 ? `Насос: Q = ${nf(C.Qp * 3.6, 2)} м³/ц, H = ${nf(C.Hp, 1)} м, N ≈ ${nf(C.Pw / 1000, 2)} кВт${C.R2 ? ` · II бүс ${C.kL + 1}–${C.N}` : ""}` : p.zone === "direct" ? "Насосгүй — гудамжны даралтаар шууд" : "Насос шаардлагагүй — гудамжны даралт хүрэлцэнэ", 20, y0 + 80, W - 40, 27, { c: "#fde68a" });
    mon.refresh();
  }
  /* ---------- график ---------- */
  function replot() {
    if (!C) return;
    X.plotSet(0, C.fl.map((f) => [f.k, +Math.max(0, kPa(f.Hd)).toFixed(1)])); X.plotSet(1, C.fl.map((f) => [f.k, +Math.max(0, kPa(f.Hs)).toFixed(1)]));
    X.chartCfg({ xr: [1, C.N], lines: [{ y: +p.preq, n: `шаардлагатай ${p.preq} кПа`, c: "#dc2626" }, { y: 450, n: "дээд хязгаар 450 кПа", c: "#a21caf" }] });
  }
  function recalc(rebuild = true) { calc(); if (rebuild) build(); else paint(); replot(); }
  function verdict() {
    const top = C.fl[C.N - 1], prvs = C.fl.filter((f) => f.prv).map((f) => f.k);
    const ok = !C.warn.length;
    X.result(`${ok ? "✓ Систем шаардлага хангана" : "✗ Шаардлага хангахгүй: " + C.warn.join("; ")}. Тооцоот зарцуулга: барилга q = ${nf(C.qT, 2)} л/с (${C.na * C.N * (p.nR | 0)} айл, NP = ${nf(C.sv.np, 3)}, α = ${nf(C.sv.a, 3)}), босоо шугамын суурь ${nf((C.R2 || C.R1).secs[0].q, 2)} л/с. ` +
      `Эгзэгтэй зам дахь алдагдал Σh = ${nf(C.sumH, 2)} м (үүнээс орон нутгийн ${nf(C.crit.reduce((s, q) => s + (q.hm || 0), 0), 2)} м); дээд холигчийн чөлөөт даралт <b>${nf(kPa(top.Hd), 0)} кПа</b>. ` +
      (C.Hp > 0 ? `Өргөлтийн насос <b>Q = ${nf(C.Qp * 3.6, 2)} м³/ц, H = ${nf(C.Hp, 1)} м</b>${C.R2 ? ` (II бүс: ${C.kL + 1}–${C.N} давхар, I бүс гудамжны даралтаар 1–${C.kL})` : ""}. ` : "") +
      (prvs.length ? `Даралт бууруулагч: ${prvs.join(", ")}-р давхар (0.3 МПа). ` : C.fl.some((f) => f.high) ? "Доод давхруудад PRV эсвэл бүсчлэл хэрэгтэй. " : "") + `Хурд max ${nf(C.vMax, 2)} м/с.`);
  }
  const I = {
    title: "Хүйтэн усны босоо шугам: тооцоот зарцуулга, диаметр, даралтын алдагдал, бүсчлэл",
    goal: "5–9 давхар орон сууцны хүйтэн усны дотоод сүлжээг <b>магадлалын аргаар</b> тооцож, хэсэг бүрийн тооцоот зарцуулга q = 5·q₀·α, хоолойн диаметр, <b>эгзэгтэй зам</b> дахь урт ба орон нутгийн алдагдлыг олж, гудамжны шугамын даралт дээд давхрын холигчид хангалттай эсэхийг шалгана; шаардлагатай бол <b>өргөлтийн насос, хоёр бүс эсвэл даралт бууруулагч</b>-аар шийднэ.",
    kit: ["Барилгын огтлолын загвар: подвал, 5–9 давхар, давхарт 1–4 айл (ванн, угаалтуур, суултуур, гал тогооны угаалтуур)", "Гудамжны шугам Ø160 мм (−3.5 м), оролт, хаалт, шүүр, барилгын тоолуур (DN20–80), айлын тоолуур DN15", "Өргөлтийн насосны блок (2 × 100 %, VFD), мембрант сав; айлын даралт бууруулагч 0.3 МПа", "PPR PN20 эсвэл цайрдсан ган хоолой; манометр (0–1.0 МПа), гидравлик тооцооны дэлгэц"],
    theory: `<p><b>Тооцоот зарцуулга</b> (СНиП 2.04.01-85*, СП 30.13330): хэрэгсэл ажиллах магадлал P = q<sub>hr,u</sub>·U/(q₀·N·3600), q<sub>hr,u</sub> = 5.6 л/ц (хүйтэн, хүн/ц), q₀ = 0.2 л/с; хэсгийн зарцуулга <b>q = 5·q₀·α(NP)</b>, α — хүснэгт (≈ 0.2 + 0.777·(NP − 0.015)<sup>0.686</sup>). U — оршин суугч, N — хэрэгслийн тоо (айлд 4).</p>
<p><b>Диаметр</b>: хурд v = 4q/(πd²) ≤ v<sub>max</sub> (магистраль, босоо шугамд ≤ 1.5 м/с; хэт бага хурд — хоолой том, хэт их — шуугиан, гидравлик цохилт).</p>
<p><b>Алдагдал</b>: h = λ·(L/d)·v²/2g + Σζ·v²/2g, λ — Свами–Жайн: λ = 0.25/[lg(ε/3.7d + 5.74/Re<sup>0.9</sup>)]², ε(PPR) ≈ 0.007 мм, ε(ган, ашиглалтад) ≈ 0.2 мм. Тоолуур: h = S·q² (сэнсэн ≤ 5 м). Айлын салаанд тоолуур, шүүр, тохой, хаалт (Σζ ≈ 10).</p>
<p><b>Шаардлагатай напор</b>: H<sub>шаардл</sub> = Δz + Σh + H<sub>f</sub>, H<sub>f</sub> — эгзэгтэй (хамгийн өндөр, алслагдсан) холигчийн чөлөөт даралт (СП 30-д 2–3 м; орчин үеийн холигч, EN 806-д ~0.1 МПа). H<sub>гудамж</sub> < H<sub>шаардл</sub> бол насос: H<sub>н</sub> = H<sub>шаардл</sub> − H<sub>байгаа</sub>, эсвэл <b>бүсчлэл</b> — доод бүсийг шууд, дээд бүсийг насосоор. Статик даралт хэрэгсэлд ≤ 0.45 МПа (СП 30) — хэтэрвэл даралт бууруулагч (PRV).</p>`,
    safety: "Шугамыг ажлын даралтаас 1.5 дахин их даралтаар шалгаж байж ашиглалтад оруулна. Насосны блокийг газардуулж, хуурай ажиллахаас хамгаалах (оролтын даралт/түвшний мэдрэгч) хамгаалалттай суурилуулна. Подвалд гудамжны шугамын оролт хөлдөхөөс хамгаална (УБ: −39 °C, хөлдөлтийн гүн ≈ 3.2 м). Ундны усны системд зөвхөн гэрчилгээтэй материал хэрэглэнэ.",
    steps: ["Давхрын тоо, айлын тоо, оршин суугч, гудамжны даралтыг оруул", "Хэсэг бүрийн NP, α, тооцоот зарцуулгыг тодорхойл", "v ≤ v_max нөхцлөөр хоолойн диаметрийг сонго", "Эгзэгтэй замын урт ба орон нутгийн алдагдлыг нэм (хүснэгтэд бүртгэ)", "Тооцоот урсгалаар ус задалж давхар бүрийн динамик даралтыг үз", "Дээд холигчийн чөлөөт даралт ба доод давхрын статик даралтыг шалга", "Насос / бүсчлэл / PRV-ээр системийг засаж дүгнэлт гарга"],
    params: [
      { k: "n", n: "Давхрын тоо", min: 5, max: 9, step: 1, v: 9 },
      { k: "na", n: "Босоо шугамд холбогдох айл / давхар", min: 1, max: 4, step: 1, v: 2 },
      { k: "U", n: "Оршин суугч / айл", min: 2, max: 5, step: 0.1, v: 3.5 },
      { k: "nR", n: "Барилгын босоо шугамын тоо (оролтын зарцуулга)", min: 1, max: 6, step: 1, v: 4 },
      { k: "pm", n: "Гудамжны шугамын баталгаат даралт", u: "МПа", min: 0.15, max: 0.6, step: 0.01, v: 0.3 },
      { k: "preq", n: "Дээд холигчийн шаардлагатай чөлөөт даралт", u: "кПа", min: 30, max: 200, step: 5, v: 100 },
      { k: "mat", n: "Хоолойн материал", opts: Object.keys(PIPES).map((k) => [k, PIPES[k].n]), v: "ppr" },
      { k: "vmax", n: "Зөвшөөрөгдөх дээд хурд v_max", u: "м/с", min: 0.8, max: 2.0, step: 0.1, v: 1.5 },
      { k: "zone", n: "Даралтын бүсчлэл", opts: [["direct", "Шууд (гудамжны даралтаар)"], ["boost", "Өргөлтийн насос (бүх барилга)"], ["zone2", "Хоёр бүс: доод — шууд, дээд — насос"]], v: "direct" },
      { k: "prv", n: "Статик > 0.45 МПа давхарт даралт бууруулагч (0.3 МПа)", bool: true, v: false },
    ],
    actions: [{ k: "flow", n: "Тооцоот урсгалаар ус задлах", icon: "drop", pri: true }, { k: "calc", n: "Эгзэгтэй замыг хүснэгтэд бүртгэх", icon: "board" }, { k: "check", n: "Даралтыг шалгаж дүгнэх", icon: "check" }],
    chart: { x: "Давхар", y: "Холигч дахь даралт, кПа", type: "both", series: [{ n: "динамик (тооцоот урсгал)", c: "#2563eb" }, { n: "статик (урсгалгүй)", c: "#94a3b8" }] },
    cols: ["Хэсэг", "Айл", "α", "q, л/с", "d", "v, м/с", "h, м", "p_холигч, кПа"],
    view: { pos: [2.6, 7.6, 18.9], target: [-0.9, 4.75, -0.4] },
    reset() { run = false; X.act("flow", { n: "Тооцоот урсгалаар ус задлах", on: false }); X.clearRows(); X.result(null); recalc(true); },
    onParam(k) {
      if (k === "n" || k === "na" || k === "U" || k === "nR") X.step(0);
      if (k === "vmax" || k === "mat") X.step(2);
      if (k === "zone" || k === "prv") X.step(6);
      recalc(true);
      if (k === "zone" && C.Hp > 0) X.note(`Насос: Q = ${nf(C.Qp * 3.6, 2)} м³/ц, H = ${nf(C.Hp, 1)} м`);
    },
    onAction(k) {
      if (k === "flow") { run = !run; X.act("flow", { n: run ? "Усыг хаах (статик)" : "Тооцоот урсгалаар ус задлах", on: run }); if (run) X.step(4); paint(); return; }
      if (k === "calc") {
        X.step(1); X.step(2); X.step(3); const top = C.fl[C.N - 1];
        for (const s of C.crit) X.row([s.nm, s.meter || s.pump ? "—" : String(s.apts), s.meter || s.pump ? "—" : nf(s.a, 3), nf(s.q, 3), s.meter ? "DN" + s.o : s.pump ? "—" : C.PT.lb(s.o), Number.isFinite(s.v) ? nf(s.v, 2) : "—", s.pump ? "+" + nf(-s.h, 2) : nf(s.h, 3), "—"]);
        X.row([`ДҮН: ${C.N}-р давхрын холигч`, "—", "—", nf(C.br.q, 3), "—", "—", nf(C.sumH, 2), nf(kPa(top.Hd), 0)]);
        return;
      }
      if (k === "check") { X.step(5); verdict(); if (!C.warn.length) X.step(6); else X.note(C.warn[0], true); }
    },
    tick(dt) {
      if (run && FP) { const sp = 1.2; for (let i = 0; i < NP; i++) { FP.at(ps[i] * FP.len, _o); const v = FV[_o[3]] || 1; ps[i] += dt * sp * clamp(0.35 + v * 0.55, 0.3, 1.6) / FP.len; if (ps[i] > 1) ps[i] -= 1; FP.at(ps[i] * FP.len, _o); FD.put(i, _o[0], _o[1], _o[2]); } FD.done(); }
      else if (FD.im.visible) { for (let i = 0; i < NP; i++) FD.hide(i); FD.done(); }
      FD.im.visible = run;
    },
    read() {
      if (!C) return [];
      const top = C.fl[C.N - 1], bot = C.fl[0];
      return [["Ажиллах магадлал P", nf(C.P, 4)], ["Барилгын тооцоот зарцуулга q", nf(C.qT, 2), "л/с"], ["Босоо шугамын суурь q / d", `${nf((C.R2 || C.R1).secs[0].q, 2)} / ${C.PT.lb((C.R2 || C.R1).secs[0].o)}`, "л/с"],
        ["Гудамжны напор H₀", `${nf(C.H0, 1)} (${nf(+p.pm, 2)} МПа)`, "м"], ["Тоолуур DN / h", `DN${C.mt[0]} / ${nf(C.hmet, 2)}`, "м"], ["Эгзэгтэй замын алдагдал Σh", nf(C.sumH, 2), "м"],
        [`Дээд (${C.N}) холигч — динамик`, nf(Math.max(0, kPa(top.Hd)), 0), "кПа"], ["1-р давхар — статик", nf(kPa(bot.Hs), 0), "кПа"],
        ["Насос Q / H", C.Hp > 0 ? `${nf(C.Qp * 3.6, 2)} м³/ц / ${nf(C.Hp, 1)} м` : "—"], ["Бүсийн хуваалт", C.R2 ? `I: 1–${C.kL}, II: ${C.kL + 1}–${C.N}` : C.Hp > 0 ? "нэг бүс (насос)" : "нэг бүс (шууд)"],
        ["Төлөв", C.warn.length ? "✗ " + C.warn[0] : "✓ шаардлага хангана"]];
    },
    busy: () => false,
    snap: () => ({ run }),
    load(s) { if (!s) return; run = !!s.run; X.act("flow", { n: run ? "Усыг хаах (статик)" : "Тооцоот урсгалаар ус задлах", on: run }); recalc(true); },
  };
  return I;
}

/* ======================= hot — халуун усны эргэлт ======================= */
const TSTOPS = [[8, "#2563eb"], [25, "#06b6d4"], [40, "#facc15"], [52, "#f97316"], [62, "#dc2626"], [75, "#9f1239"]];
function tcol(X, m, Tv) { let i = 0; while (i < TSTOPS.length - 2 && Tv > TSTOPS[i + 1][0]) i++; const [a, ca] = TSTOPS[i], [b, cb] = TSTOPS[i + 1]; m.color.copy(X.col(ca)).lerp(X.col(cb), clamp((Tv - a) / (b - a), 0, 1)); }
const tcss = (Tv) => { let i = 0; while (i < TSTOPS.length - 2 && Tv > TSTOPS[i + 1][0]) i++; return Tv < 40 ? (Tv < 25 ? "#60a5fa" : "#22d3ee") : Tv < 52 ? "#facc15" : Tv < 62 ? "#fb923c" : "#f87171"; };

function HOT(X) {
  const p = X.p, B = BLD, CP = 4186, TCW = 6, TAB = 14, TAS = 21, DX = 0.5, LSM = 12, QT = 0.2e-3;
  const dyn = new T.Group(); X.add(dyn, 0, 0, 0);
  const put = (m, x, y, z, sh = true) => { dyn.add(m); m.position.set(x, y, z); if (sh && !m.material.transparent) m.castShadow = m.receiveShadow = true; return m; };
  const greyM = X.mat("#64748b", { m: 0.5, r: 0.4 }), steelM = X.mat("#cbd5e1", { m: 0.7, r: 0.3 }), brass = X.mat("#b8860b", { m: 0.75, r: 0.3 }), dhS = X.mat("#9f1239", { r: 0.5 }), dhR = X.mat("#1e3a8a", { r: 0.5 }), insM = X.mat("#d6d3d1", { r: 0.9 });
  /* ---------- хөрс, дулааны сүлжээний суваг, монитор ---------- */
  X.tag(X.add(X.box(1.1, B.YG, B.z1 - B.z0 + 0.2, own(X, "#8b6b4a", { r: 1, op: 0.5 })), -7.5, 0, (B.z0 + B.z1) / 2), "Хөрс (огтлол)");
  X.add(X.box(1.12, 0.04, B.z1 - B.z0 + 0.22, X.mat("#5b7d3a", { r: 1 })), -7.5, B.YG, (B.z0 + B.z1) / 2);
  X.tag(X.add(X.box(1.0, 0.5, 0.9, own(X, "#9ca3af", { r: 0.9, op: 0.45 })), -7.5, yOf(-2.3), -1.0), "Дулааны сүлжээний бетон суваг: T1 (хангамж) / T2 (буцах)");
  const mon = X.monitor({ w: 6.0, h: 3.6 }); X.add(mon.g, 4.65, 0, -1.4, -0.12); X.tag(mon.g, "Халуун усны системийн хянах дэлгэц (SCADA)");
  /* ---------- урсгалын бөөм, шошго ---------- */
  const NP = 70, FD = dots(X, NP, 0.035, "#fff7ed", { ei: 0.7 }); X.add(FD.im, 0, 0, 0); const ps = new Float32Array(NP); for (let i = 0; i < NP; i++) ps[i] = i / NP; const _o = [0, 0, 0, 0];
  const lbH = X.label("", [-5.85, yOf(-2.7) + 1.05, -1.0]), lbP = X.label("Эргэлтийн насос", [-4.75, yOf(-2.35) + 0.42, -0.6]), lbTop = X.label("", [-3.65, 1, -2.0]), lbTap = X.label("", [-2.05, 1, -1.6]);
  /* ---------- 1D загвар ---------- */
  let G = null, Tq = null, Tn = null, Tb = null, Tbn = null, nB = 0, Rb = 1, Cb = 1, Ab = 1, tauB = 1;
  let tSim = 0, hOut = 60, tank = 60, tap = false, tTap = 0, w50 = null, wUse = null, dis = false, disT = 0, disOK = false, hist = [], histT = 0, chg = 0, paintT = 0, plotT = 0, lastW = null;
  function geom() {
    const N = p.n | 0, segs = [], add = (nm, L, od, id, Ta, kind, j = 0) => segs.push({ nm, L, od, id, Ta, kind, j });
    add("Подвалын хангамжийн магистраль Ø40", LSM, 40, 26.6, TAB, "sm");
    for (let j = 1; j <= N; j++) add(`Хангамжийн босоо ${j}`, j === 1 ? zFl(1) + 0.3 - Z_B : 3, 32, 21.2, TAS, "sr", j);
    add("Дээд холбоос", 2.4, 25, 16.6, TAS, "cr");
    for (let j = N; j >= 1; j--) add(`Эргэлтийн босоо ${j}`, j === 1 ? zFl(1) + 0.3 - Z_B : 3, 25, 16.6, TAS, "rr", j);
    add("Подвалын эргэлтийн магистраль Ø25", LSM, 25, 16.6, TAB, "rm");
    let i = 0, x = 0; for (const s of segs) { s.n = Math.max(1, Math.round(s.L / DX)); s.dx = s.L / s.n; s.i0 = i; i += s.n; s.x0 = x; x += s.L; s.A = Math.PI * (s.id / 1000) ** 2 / 4; }
    return { segs, nC: i, Ltot: x, N };
  }
  const Rper = (od, id, ins) => { od /= 1000; id /= 1000; const D2 = od + 2 * ins; return Math.log(od / id) / (TAU * 0.24) + (ins > 0 ? Math.log(D2 / od) / (TAU * 0.035) : 0) + 1 / (8 * Math.PI * D2); };
  const Cper = (od, id) => { od /= 1000; id /= 1000; return RHO * CP * Math.PI * id * id / 4 + 900 * 2000 * Math.PI / 4 * (od * od - id * id); };
  function thermal() {
    const ins = p.ins / 1000; for (const s of G.segs) { s.R = Rper(s.od, s.id, ins); s.C = Cper(s.od, s.id); s.tau = s.C * s.R; }
    Rb = Rper(25, 16.6, 0); Cb = Cper(25, 16.6); tauB = Cb * Rb; Ab = Math.PI * 0.0166 ** 2 / 4;
  }
  const kf = () => Math.min(p.fl | 0, G.N), Qc = () => p.qc / 3.6e6;
  const segQ = (s, qt) => (s.kind === "sm" || (s.kind === "sr" && s.j <= kf())) ? Qc() + qt : Qc();
  const Tset = () => dis ? 75 : +p.Ts;
  function setupB() { const n = Math.max(4, Math.round(p.Lb / 0.25)); if (n !== nB || !Tb) { const old = Tb; nB = n; Tb = new Float32Array(n); Tbn = new Float32Array(n); Tb.fill(old ? old[old.length - 1] : TAS); } }
  function step(h) {
    const qt = tap ? QT : 0, qc = Qc(), segs = G.segs, nC = G.nC;
    // халаагуур
    const Tret = Tq[nC - 1], qin = qc + qt, Tin = qin > 0 ? (qc * Tret + qt * TCW) / qin : Tret;
    if (p.heat === "tank") { const M = 300, Pmax = 30000, Pw = Pmax * clamp((Tset() - tank) / 2 + 0.5, 0, 1); tank += h * (Pw - qin * RHO * CP * (tank - Tin) - 1.5 * (tank - TAB)) / (M * CP); hOut = tank; }
    else hOut += (Tset() - hOut) * Math.min(1, h / 15);
    let up = hOut;
    for (const s of segs) { const v = segQ(s, qt) / s.A, c = v * h / s.dx, k = h / s.tau;
      for (let i = s.i0; i < s.i0 + s.n; i++) { const Ti = Tq[i]; Tn[i] = Ti - c * (Ti - up) - k * (Ti - s.Ta); up = Ti; } }
    const sj = segs.find((s) => s.kind === "sr" && s.j === kf()), Tj = Tq[sj.i0 + sj.n - 1], cb = QT * (tap ? 1 : 0) / Ab * h / (p.Lb / nB), kb = h / tauB;
    let ub = Tj; for (let i = 0; i < nB; i++) { const Ti = Tb[i]; Tbn[i] = Ti - cb * (Ti - ub) - kb * (Ti - TAS); ub = Ti; }
    let mx = 0; for (let i = 0; i < nC; i++) { mx = Math.max(mx, Math.abs(Tn[i] - Tq[i])); Tq[i] = Tn[i]; } for (let i = 0; i < nB; i++) { mx = Math.max(mx, Math.abs(Tbn[i] - Tb[i])); Tb[i] = Tbn[i]; }
    tSim += h; return mx / h;
  }
  function hmax() { const qt = tap ? QT : 0; let hm = 30; for (const s of G.segs) { const v = segQ(s, qt) / s.A; if (v > 0) hm = Math.min(hm, 0.9 * s.dx / v); hm = Math.min(hm, 0.3 * s.tau); } if (tap) hm = Math.min(hm, 0.9 * (p.Lb / nB) / (QT / Ab)); return Math.min(hm, 0.3 * tauB); }
  function adv(sec) { let left = sec, n = 0, r = 0; while (left > 1e-6 && n < 60000) { const h = Math.min(left, hmax()); r = Math.max(r, step(h)); left -= h; n++; } return r; }
  const tapT = () => Tb[nB - 1], mix = () => { const Th = tapT(), Tm = +p.Tm; return Th > Tm + 0.5 ? { T: Tm, fh: (Tm - TCW) / (Th - TCW) } : { T: Th, fh: 1 }; };
  const loopMin = () => { let m = 1e9; for (let i = 0; i < G.nC; i++) m = Math.min(m, Tq[i]); return m; };
  const lossW = () => { let w = 0; for (const s of G.segs) for (let i = s.i0; i < s.i0 + s.n; i++) w += (Tq[i] - s.Ta) / s.R * s.dx; return w; };
  function pumpH() { const nu = 0.51e-6; let H = 0; for (const s of G.segs) { const q = Qc() * 1000; if (q <= 0) return 0; const r = hl(q, s.id, s.L, 0, 0.007, nu); H += r.hf; } const v = Qc() / (Math.PI * 0.0166 ** 2 / 4); return H + 25 * v * v / (2 * GR); }
  // тогтворжсон аналитик профиль (ṁ·cp·dT/dx = −(T − Ta)/R')
  function steady() { const out = []; let Tv = +p.Ts; const m = Qc() * RHO; if (m <= 0) return out;
    for (const s of G.segs) { const k = 1 / (m * CP * s.R); for (let q = 0; q <= 4; q++) { const x = s.L * q / 4; out.push([+(s.x0 + x).toFixed(2), +(s.Ta + (Tv - s.Ta) * Math.exp(-k * x)).toFixed(2)]); } Tv = s.Ta + (Tv - s.Ta) * Math.exp(-k * s.L); } return out; }
  /* ---------- 3D загвар ---------- */
  const xr1 = -3.85, xr2 = -3.45, zr = -2.3, zbr = B.z0 + 0.15;
  let pieces = [], brM = null, stream = null, FP = null, FVs = [], heatG = null;
  function build() {
    clearG(dyn); pieces = []; const N = G.N, ySup = yOf(-1.85), yRet = yOf(-2.35), yF = yOf(-2.7);
    shell(X, put, N);
    const yj = (j) => j === 0 ? ySup : yOf(zFl(j) + 0.3), yTop = yOf(zFl(N) + 0.3) + 0.25, yjr = (j) => j === 0 ? yRet : yOf(zFl(j) + 0.3);
    const mk = (s, pts, r) => { const m = own(X, "#dc2626", { r: 0.45, m: 0.1 }); pipeRun(X, dyn, pts, r, m); pieces.push({ s, m }); return m; };
    const S = (kind, j) => G.segs.find((s) => s.kind === kind && s.j === j);
    const rI = 0.045 + p.ins / 1000 * 1.2;
    mk(S("sm", 0), [[-5.45, ySup, -1.2], [xr1, ySup, -1.2], [xr1, ySup, zr]], 0.06 + p.ins / 1000);
    for (let j = 1; j <= N; j++) mk(S("sr", j), [[xr1, yj(j - 1), zr], [xr1, j === N ? yTop : yj(j), zr]], rI + 0.01);
    mk(S("cr", 0), [[xr1, yTop, zr], [xr2, yTop, zr]], rI);
    for (let j = N; j >= 1; j--) mk(S("rr", j), [[xr2, j === N ? yTop : yjr(j), zr], [xr2, yjr(j - 1), zr]], rI - 0.008);
    mk(S("rm", 0), [[xr2, yRet, zr], [xr2, yRet, -0.6], [-5.45, yRet, -0.6]], 0.05 + p.ins / 1000);
    // давхрын салаа (тэжээлийн босоогоос): товч салаа, сонгосон давхарт цорго хүртэл
    const kk = kf(); brM = own(X, "#dc2626", { r: 0.45 });
    for (let j = 1; j <= N; j++) { const y = yj(j), m = pieces.find((q) => q.s.kind === "sr" && q.s.j === j).m;
      if (j === kk) { pipeRun(X, dyn, [[xr1, y, zr], [xr1, y, zbr], [-2.05, y, zbr], [-2.05, y + 0.2, zbr]], 0.03, brM);
        const tmv = put(X.box(0.1, 0.1, 0.07, brass), -2.05, y + 0.2, zbr + 0.05); X.tag(tmv, "Термостат холигч (TMV, EN 1111): халуун + хүйтэн → тогтмол T");
        put(X.box(0.03, 0.03, 0.14, steelM), -2.05, y + 0.28, zbr + 0.12, false);
        stream = put(X.cyl(0.014, 0.014, 0.05, own(X, "#93c5fd", { op: 0.75, r: 0.1 })), -2.05, y + 0.27, zbr + 0.18, false); stream.visible = tap; }
      else pipeRun(X, dyn, [[xr1, y, zr], [xr1, y, zbr], [xr1 - 0.45, y, zbr]], 0.028, m, { joints: false }); }
    // халаагуур
    heatG = new T.Group(); dyn.add(heatG); heatG.position.set(-5.85, yF, -1.0);
    if (p.heat === "tank") { const tk = X.cyl(0.33, 0.33, 0.95, "#f1f5f9", { r: 0.35 }); tk.position.y = 0.02; heatG.add(tk); const cap = X.sphere(0.33, "#f1f5f9", { seg: 18 }); cap.scale.y = 0.35; cap.position.y = 0.97; heatG.add(cap);
      const coil = X.box(0.08, 0.3, 0.08, dhS); coil.position.set(-0.34, 0.15, 0); heatG.add(coil); X.tag(heatG, "Халуун усны бойлер 300 л (дулааны сүлжээний ороомог / 30 кВт)"); setL(lbH, "Бойлер 300 л"); }
    else { for (const dx of [-0.36, 0.36]) { const pl = X.box(0.07, 0.62, 0.46, "#1e40af", { m: 0.3 }); pl.position.set(dx, 0.02, 0); heatG.add(pl); }
      for (let i = 0; i < 13; i++) { const pl = X.box(0.035, 0.54, 0.4, i % 2 ? "#cbd5e1" : "#94a3b8", { m: 0.6, r: 0.3 }); pl.position.set(-0.3 + i * 0.05, 0.06, 0); heatG.add(pl); }
      for (const [y, z] of [[0.6, 0.17], [0.6, -0.17]]) { const rod = X.cyl(0.014, 0.014, 0.8, steelM); rod.rotation.z = Math.PI / 2; rod.position.set(0.4, y, z); heatG.add(rod); }
      X.tag(heatG, "Хавтан дулаан солилцуур: анхдагч — дулааны сүлжээ (T1 ≈ 75–110 °C), хоёрдогч — халуун ус"); setL(lbH, "Хавтан дулаан солилцуур"); }
    for (const [y, m] of [[yOf(-2.05), dhS], [yOf(-2.45), dhR]]) pipeRun(X, dyn, [[-7.3, y, -1.0], [-6.25, y, -1.0]], 0.05, m, { joints: false });
    // эргэлтийн насос
    const pg = new T.Group(); dyn.add(pg); pg.position.set(-4.75, yRet, -0.6);
    const bd = X.cyl(0.08, 0.08, 0.2, "#b91c1c", { r: 0.4 }); bd.rotation.z = Math.PI / 2; bd.position.x = 0.1; pg.add(bd); const mo = X.cyl(0.075, 0.075, 0.2, "#1f2937", { m: 0.4 }); mo.rotation.x = Math.PI / 2; mo.position.set(0, 0, 0.02); pg.add(mo);
    X.tag(pg, "Эргэлтийн насос (EC мотор, тогтмол зарцуулга)");
    // урсгалын зам
    const pts = [[-5.45, ySup, -1.2], [xr1, ySup, -1.2], [xr1, ySup, zr], [xr1, yTop, zr], [xr2, yTop, zr], [xr2, yRet, zr], [xr2, yRet, -0.6], [-5.45, yRet, -0.6]];
    FP = path(pts); FVs = [S("sm", 0), S("sm", 0), S("sr", 1), S("cr", 0), S("rr", 1), S("rm", 0), S("rm", 0)];
    lbTop.pos = [xr1 - 1.6, yTop + 0.35, zr + 0.3]; lbTap.pos = [0.9, yj(kk) + 0.15, zbr + 0.5];
  }
  function paint() {
    for (const q of pieces) { let s = 0; for (let i = q.s.i0; i < q.s.i0 + q.s.n; i++) s += Tq[i]; tcol(X, q.m, s / q.s.n); }
    let sb = 0; for (let i = 0; i < nB; i++) sb += Tb[i]; if (brM) tcol(X, brM, sb / nB);
    if (stream) { stream.visible = tap; }
    const sT = G.segs.find((s) => s.kind === "cr"), mx = mix();
    setL(lbTop, `Дээд цэг ${nf(Tq[sT.i0], 1)} °C`); setL(lbTap, tap ? `Цорго: халуун ${nf(tapT(), 1)} °C → ${nf(mx.T, 1)} °C (${nf(tTap, 0)} с)` : `${kf()}-р давхрын цорго: ${nf(tapT(), 1)} °C`);
    lbP.show(Qc() > 0);
    drawMon();
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    fitTxt(c, `Халуун усны эргэлт · t = ${nf(tSim / 3600, 2)} ц${dis ? " · АРИУТГАЛ 75 °C" : ""}`, 18, 30, W - 36, 32, { c: dis ? "#fca5a5" : "#f8fafc", w: 800 });
    // схем
    const xs = 250, xrr = 380, yb0 = 560, yt0 = 110, xh = 80, segs = G.segs, Lr = segs.filter((s) => s.kind === "sr").reduce((a, s) => a + s.L, 0);
    const draw = (s, x0, y0, x1, y1) => { for (let i = 0; i < s.n; i++) { const a = i / s.n, b = (i + 1) / s.n; c.strokeStyle = tcss(Tq[s.i0 + i]); c.lineWidth = s.kind === "sm" || s.kind === "sr" ? 9 : 6; c.beginPath(); c.moveTo(lerp(x0, x1, a), lerp(y0, y1, a)); c.lineTo(lerp(x0, x1, b), lerp(y0, y1, b)); c.stroke(); } };
    let ycur = yb0 - 40;
    for (const s of segs) { if (s.kind === "sm") draw(s, xh + 60, yb0 - 40, xs, yb0 - 40);
      else if (s.kind === "sr") { const y1 = ycur - (yb0 - 40 - yt0) * s.L / Lr; draw(s, xs, ycur, xs, y1); ycur = y1; if (s.j === kf()) { c.strokeStyle = tcss(Tb[nB - 1]); c.lineWidth = 4; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(xs, y1); c.lineTo(xs - 90, y1); c.stroke(); c.setLineDash([]); txt(c, `${nf(tapT(), 0)}°`, xs - 95, y1 - 16, { f: F(24, 800), a: "left", c: "#e2e8f0" }); } }
      else if (s.kind === "cr") { draw(s, xs, yt0, xrr, yt0); ycur = yt0; }
      else if (s.kind === "rr") { const y1 = ycur + (yb0 - yt0) * s.L / Lr; draw(s, xrr, ycur, xrr, Math.min(yb0, y1)); ycur = y1; }
      else draw(s, xrr, yb0, xh + 60, yb0); }
    c.fillStyle = "#334155"; rr(c, xh - 50, yb0 - 75, 110, 70, 10); c.fill(); txt(c, p.heat === "tank" ? "Бойлер" : "ДС", xh + 5, yb0 - 54, { f: F(22, 800), a: "center", c: "#f8fafc" }); txt(c, `${nf(hOut, 1)}°`, xh + 5, yb0 - 26, { f: FM(24, 700), a: "center", c: tcss(hOut) });
    txt(c, `← ${nf(Tq[G.nC - 1], 1)}°`, xh + 70, yb0 + 26, { f: FM(24), c: "#fdba74" });
    txt(c, `${nf(Tq[segs.find((s) => s.kind === "cr").i0], 1)}°`, (xs + xrr) / 2, yt0 - 24, { f: FM(24), a: "center", c: "#e2e8f0" });
    txt(c, Qc() > 0 ? `${p.qc} л/ц` : "насос OFF", xrr + 10, yb0 - 20, { f: F(22, 700), c: Qc() > 0 ? "#86efac" : "#fca5a5" });
    // шалгуур
    const L = legio(), x0 = 500; let y = 88;
    fitTxt(c, "Legionella шалгуур", x0, y, W - x0 - 20, 28, { c: "#f8fafc", w: 800 }); y += 42;
    for (const [n, ok, v] of L.items) { txt(c, ok ? "✓" : "✗", x0, y, { f: F(28, 800), c: ok ? "#4ade80" : "#f87171" }); fitTxt(c, `${n.replace(" (DVGW W 551)", "")}: ${v}`, x0 + 34, y, W - x0 - 50, 24, { c: "#e2e8f0", w: 600 }); y += 38; }
    y += 10; const lw = lossW(), Hp = pumpH();
    for (const s of [`Алдагдал: ${nf(lw, 0)} Вт (${nf(lw * 24 / 1000, 1)} кВт·ц/хон)`, `Насос: H ${nf(Hp, 2)} м, ${nf(Qc() > 0 ? Math.max(4, RHO * GR * Qc() * Hp / 0.25) : 0, 0)} Вт`, `Хүлээх (≥ 50 °C): ${w50 != null ? nf(w50, 0) + " с" : tap ? "…" : lastW != null ? nf(lastW, 0) + " с" : "—"}`]) { fitTxt(c, s, x0, y, W - x0 - 20, 24, { c: "#bae6fd", w: 700 }); y += 36; }
    mon.refresh();
  }
  function legio() {
    const Tr = Tq[G.nC - 1], mn = loopMin(), vb = p.Lb * Ab * 1000, circ = Qc() > 0;
    const items = [["Халаагуурын гаралт ≥ 60 °C", hOut >= 59.95, nf(hOut, 1) + " °C"], ["Буцах ус ≥ 55 °C", circ && Tr >= 55, circ ? nf(Tr, 1) + " °C" : "эргэлтгүй"], ["Хүрдний хамгийн бага ≥ 55 °C", circ && mn >= 55, nf(mn, 1) + " °C"], ["Салаа ≤ 3 л (DVGW W 551)", vb <= 3, nf(vb, 2) + " л"], ["Холигчийн гаралт ≤ 43 °C", mix().T <= 43.05, nf(mix().T, 1) + " °C"]];
    return { items, ok: items.every((q) => q[1]) };
  }
  /* ---------- график ---------- */
  function cfgChart() {
    if (p.chart === "tap") X.chartCfg({ x: "Цорго нээснээс хойш t, с", y: "Температур, °C", type: "line", series: [{ n: "цорго дахь халуун ус", c: "#dc2626" }, { n: "холигчийн гаралт", c: "#2563eb" }], xr: null, yr: [0, 80], lines: [{ y: 50, n: "50 °C", c: "#f97316" }, { y: +p.Tm, n: "T_холигч", c: "#2563eb" }] });
    else X.chartCfg({ x: "Хүрдний дагуух зай x, м (халаагуураас)", y: "Температур, °C", type: "line", series: [{ n: "загвар (одоо)", c: "#dc2626" }, { n: "тогтворжсон (аналитик)", c: "#94a3b8" }], xr: [0, +G.Ltot.toFixed(1)], yr: [10, 80], lines: [{ y: 60, n: "60 °C — бойлер", c: "#b91c1c" }, { y: 55, n: "55 °C — буцах", c: "#ea580c" }, { y: 25, n: "25 °C — Legionella өсөлтийн доод хязгаар", c: "#0891b2" }] });
    replot();
  }
  function replot() {
    if (p.chart === "tap") { X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(1, hist.map((h) => [h[0], h[2]])); return; }
    const pr = []; for (const s of G.segs) for (let i = 0; i < s.n; i += 2) pr.push([+(s.x0 + (i + 0.5) * s.dx).toFixed(2), +Tq[s.i0 + i].toFixed(2)]);
    const ls = G.segs[G.segs.length - 1]; pr.push([+G.Ltot.toFixed(2), +Tq[G.nC - 1].toFixed(2)]);
    X.plotSet(0, pr); X.plotSet(1, steady());
  }
  // аналитик тогтворжсон төлөв (эргэлттэй) эсвэл орчны температур (эргэлтгүй)
  function steadyFill() { const m = Qc() * RHO; let Tv = +p.Ts; hOut = tank = Tv;
    for (const s of G.segs) { const k = m > 0 ? 1 / (m * CP * s.R) : 1e9; for (let i = 0; i < s.n; i++) Tq[s.i0 + i] = m > 0 ? s.Ta + (Tv - s.Ta) * Math.exp(-k * (i + 0.5) * s.dx) : s.Ta; Tv = m > 0 ? s.Ta + (Tv - s.Ta) * Math.exp(-k * s.L) : s.Ta; } }
  // насосгүй хөргөлт (аналитик): T = Ta + (T − Ta)·e^(−t/τ)
  function coolFor(sec) { for (const s of G.segs) { const f = Math.exp(-sec / s.tau); for (let i = s.i0; i < s.i0 + s.n; i++) Tq[i] = s.Ta + (Tq[i] - s.Ta) * f; } const fb = Math.exp(-sec / tauB); for (let i = 0; i < nB; i++) Tb[i] = TAS + (Tb[i] - TAS) * fb; tSim += sec; }
  /* ---------- эхлүүлэх ---------- */
  function init(ss) {
    G = geom(); thermal(); Tq = new Float32Array(G.nC); Tn = new Float32Array(G.nC); Tb = null; nB = 0; setupB();
    hOut = tank = +p.Ts; Tq.fill(Qc() > 0 ? +p.Ts - 3 : TAS); Tb.fill(TAS);
    if (ss) steadyFill();
    tSim = 0; build(); paint(); cfgChart();
  }
  function rec() {
    const L = legio();
    X.row([`${p.qc} л/ц`, `${p.ins} мм`, nf(hOut, 1), nf(Tq[G.nC - 1], 1), nf(loopMin(), 1), nf(lossW(), 0), lastW != null ? nf(lastW, 0) : "—", L.ok ? "тэнцсэн" : "✗ " + L.items.filter((q) => !q[1]).map((q) => q[0].split(" ")[0]).join(", ")]);
  }
  const I = {
    title: "Халуун усны эргэлтийн систем: дулааны алдагдал, хүлээх хугацаа, Legionella",
    goal: "Дулааны сүлжээний солилцуур эсвэл бойлертой <b>халуун усны эргэлтийн хүрд</b>-ийг загварчилж, эргэлтийн зарцуулга ба тусгаарлалтын зузаанаас хамааран хоолойн дагуух температур, <b>дулааны алдагдал</b>, цоргоны <b>хүлээх хугацаа</b>-г тодорхойлж, <b>Legionella</b>-гаас сэргийлэх шаардлага (бойлер ≥ 60 °C, буцах ≥ 55 °C, салаа ≤ 3 л) ба термостат холигчийн ажиллагааг шалгана.",
    kit: ["Барилгын огтлол 3–9 давхар: хангамжийн босоо Ø32, эргэлтийн босоо Ø25 (PPR), подвалын магистраль", "Хавтан дулаан солилцуур (дулааны сүлжээ T1 ≈ 75–110 °C) эсвэл 300 л бойлер (30 кВт)", "Эргэлтийн насос (EC, 0–800 л/ц), тэнцвэржүүлэх хавхлага", "Хоолойн тусгаарлалт λ = 0.035 Вт/(м·К), 0–40 мм", "Термостат холигч (TMV, EN 1111), цорго 0.2 л/с, термопар 8 цэг, хянах дэлгэц"],
    theory: `<p><b>Хоолойн дулааны эсэргүүцэл</b> (1 м урт): R' = ln(D<sub>o</sub>/D<sub>i</sub>)/(2πλ<sub>хоолой</sub>) + ln(D<sub>из</sub>/D<sub>o</sub>)/(2πλ<sub>из</sub>) + 1/(α·π·D<sub>из</sub>), α ≈ 8 Вт/(м²·К). Алдагдал q<sub>l</sub> = (T − T<sub>орчин</sub>)/R' (Вт/м).</p>
<p><b>Хүрдний дагуух температур</b> (тогтворжсон): ṁ·c<sub>p</sub>·dT/dx = −(T − T<sub>a</sub>)/R' ⇒ T(x) = T<sub>a</sub> + (T<sub>0</sub> − T<sub>a</sub>)·e<sup>−x/(ṁc<sub>p</sub>R')</sup>. Шаардлагатай эргэлтийн зарцуулга: Q<sub>эрг</sub> = ΣQ<sub>алдагдал</sub>/(ρ·c<sub>p</sub>·ΔT), ΔT = 60 − 55 = 5 K.</p>
<p><b>Хөдөлгөөнт загвар</b>: ∂T/∂t + v·∂T/∂x = −(T − T<sub>a</sub>)/τ, τ = C'·R' (C' — ус + хоолойн дулаан багтаамж); upwind схем, CFL ≤ 0.9. Эргэлтгүй үед хоолой τ ≈ 1–3 ц-т хөрнө — цоргыг нээхэд хүйтэн усыг шавхах хүртэл <b>хүлээх хугацаа</b> t ≈ V<sub>зам</sub>/Q + хоолой халаах хугацаа.</p>
<p><b>Legionella pneumophila</b> 25–45 °C-д үржинэ, 60 °C-д минутаар үхнэ. Шаардлага (CIBSE TM13, HSE L8, DVGW W 551): бойлер ≥ 60 °C, эргэлтийн буцах ≥ 55 °C, эргэлтгүй салааны эзэлхүүн ≤ 3 л, термал ариутгал ≥ 70 °C ≥ 3 мин. Түлэгдэлтээс сэргийлж цоргонд <b>термостат холигч</b>: Q<sub>h</sub>/Q = (T<sub>m</sub> − T<sub>c</sub>)/(T<sub>h</sub> − T<sub>c</sub>), шүршүүр ≤ 41–43 °C.</p>`,
    safety: "60 °C-аас дээш ус 5 секундэд түлэгдэл үүсгэнэ — термал ариутгалын үед хэрэглэгчдэд мэдэгдэж, цоргонуудыг хяналттайгаар урсгана. Дулааны сүлжээний анхдагч тал (≤ 1.6 МПа, 110 °C хүртэл) — зөвхөн эрх бүхий ажилтан. Насосыг хуурай ажиллуулахгүй; засварын өмнө хаалт хааж, даралтыг буулгана.",
    steps: ["Халаагуур, давхрын тоо, бойлерын температурыг сонго", "Эргэлтийн зарцуулга ба тусгаарлалтын зузааныг тохируулж хүрдний температурыг ажигла", "Буцах усны температур ≥ 55 °C болох хамгийн бага эргэлтийн зарцуулгыг ол", "Насосыг унтраан (эсвэл шөнийн хөргөлт) цоргоны хүлээх хугацааг хэмж", "Эргэлттэй үеийн хүлээх хугацаатай харьцуулж салааны 3 л дүрмийг шалга", "Дулааны алдагдал, насосны эрчим хүчийг үнэл; термал ариутгал хий", "Хэмжилтүүдийг бүртгэж дүгнэлт гарга"],
    params: [
      { k: "heat", n: "Халаагуур", opts: [["hx", "Хавтан дулаан солилцуур (дулааны сүлжээ)"], ["tank", "Бойлер 300 л, 30 кВт"]], v: "hx" },
      { k: "n", n: "Давхрын тоо", min: 3, max: 9, step: 1, v: 6 },
      { k: "Ts", n: "Халаагуурын гаралтын температур", u: "°C", min: 50, max: 70, step: 1, v: 60 },
      { k: "qc", n: "Эргэлтийн зарцуулга (0 — насос унтраалттай)", u: "л/ц", min: 0, max: 800, step: 10, v: 250 },
      { k: "ins", n: "Тусгаарлалтын зузаан", u: "мм", min: 0, max: 40, step: 5, v: 20 },
      { k: "fl", n: "Шалгах цорго — давхар", min: 1, max: 9, step: 1, v: 6 },
      { k: "Lb", n: "Эргэлтгүй салааны урт (Ø25 PPR)", u: "м", min: 2, max: 16, step: 0.5, v: 6 },
      { k: "Tm", n: "Термостат холигчийн тохиргоо", u: "°C", min: 36, max: 46, step: 1, v: 41 },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["1", "×1 (бодит)"], ["10", "×10"], ["60", "×60 (1 с = 1 мин)"]], v: "10" },
      { k: "chart", n: "График", opts: [["loop", "Хүрдний дагуух температур"], ["tap", "Цоргоны температур — хугацаа"]], v: "loop" },
    ],
    actions: [{ k: "tap", n: "Цорго нээх (0.2 л/с)", icon: "drop", pri: true }, { k: "ss", n: "Тогтворжуулах (+3 ц)", icon: "zap" }, { k: "night", n: "Шөнийн хөргөлт (8 ц, насосгүй)", icon: "timer" }, { k: "dis", n: "Термал ариутгал (75 °C)", icon: "fire" }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "board" }],
    chart: { x: "Хүрдний дагуух зай x, м", y: "Температур, °C", type: "line", series: [{ n: "загвар (одоо)", c: "#dc2626" }, { n: "тогтворжсон (аналитик)", c: "#94a3b8" }] },
    cols: ["Q_эрг", "Тусгаарлалт", "T_гар, °C", "T_буцах, °C", "T_min, °C", "Алдагдал, Вт", "Хүлээх, с", "Legionella"],
    view: { pos: [3.4, 7.4, 18.5], target: [-1.0, 3.9, -0.4] },
    reset() { tap = false; dis = false; disT = 0; disOK = false; hist = []; w50 = wUse = lastW = null; X.act("tap", { n: "Цорго нээх (0.2 л/с)", on: false }); X.act("dis", { n: "Термал ариутгал (75 °C)", on: false }); X.clearRows(); X.result(null); init(true); },
    onParam(k) {
      if (k === "chart") { cfgChart(); return; }
      if (k === "spd") return;
      if (k === "n") { if (p.fl > p.n) X.note(`Цоргыг ${p.n}-р давхарт шилжүүлэв`); init(true); X.step(0); return; }
      if (k === "heat") { tank = hOut; build(); paint(); X.step(0); return; }
      if (k === "ins") { thermal(); build(); X.step(1); }
      if (k === "fl" || k === "Lb") { if (k === "Lb") setupB(); build(); if (k === "Lb" && p.Lb * Ab * 1000 > 3) X.note(`Салааны эзэлхүүн ${nf(p.Lb * Ab * 1000, 2)} л > 3 л — эргэлтийн шугам татах шаардлагатай (DVGW W 551)`, true); X.step(4); }
      if (k === "qc") { X.step(1); if (p.qc === 0) X.note("Эргэлтийн насос унтарлаа — хоолой аажмаар хөрнө"); }
      if (k === "Ts") X.step(0);
      paint(); if (p.chart === "loop") X.plotSet(1, steady()); if (k === "Tm") cfgChart();
    },
    onAction(k) {
      if (k === "tap") { tap = !tap; X.act("tap", { n: tap ? "Цорго хаах" : "Цорго нээх (0.2 л/с)", on: tap });
        if (tap) { tTap = 0; w50 = wUse = null; hist = [[0, +tapT().toFixed(2), +mix().T.toFixed(2)]]; histT = 0; X.step(3); if (p.chart !== "tap") { X.setParam("chart", "tap"); cfgChart(); } else replot(); }
        else { if (w50 == null) X.note("Цоргыг 50 °C хүрэхээс өмнө хаалаа"); X.step(4); }
        paint(); return; }
      if (k === "ss") { if (tap) { X.note("Эхлээд цоргыг хаана уу", true); return; } steadyFill(); tSim += 3 * 3600; X.step(1); paint(); replot(); const Tr = Tq[G.nC - 1]; X.note(`3 цагийн дараа: буцах ${nf(Tr, 1)} °C, алдагдал ${nf(lossW(), 0)} Вт`); if (Qc() > 0 && Tr >= 55) X.step(2); return; }
      if (k === "night") { if (tap) { X.note("Эхлээд цоргыг хаана уу", true); return; } coolFor(8 * 3600); X.step(3); paint(); replot(); X.note(`8 ц насосгүй: босоо шугамын дээд цэг ${nf(Tq[G.segs.find((s) => s.kind === "cr").i0], 1)} °C — одоо цоргыг нээж хүлээх хугацааг хэмжинэ үү`); return; }
      if (k === "dis") { dis = !dis; disT = 0; disOK = false; X.act("dis", { n: dis ? "Ариутгал зогсоох" : "Термал ариутгал (75 °C)", on: dis }); X.step(5); if (dis) X.note("Халаагуурыг 75 °C болгов: хүрдний бүх цэг ≥ 70 °C-д ≥ 3 мин байх ёстой"); paint(); return; }
      if (k === "rec") { rec(); X.step(6); const L = legio(), lw = lossW(), need = lw / (RHO * CP * 5) * 3.6e6;
        X.result(`${L.ok ? "✓ Эрүүл ахуйн шалгуур хангагдсан" : "✗ Шаардлага зөрчсөн: " + L.items.filter((q) => !q[1]).map((q) => q[0]).join("; ")}. Хүрдний алдагдал <b>${nf(lw, 0)} Вт</b> (${nf(lw * 24 / 1000, 1)} кВт·ц/хоног, ${nf(lw * 8760 / 1e6, 2)} МВт·ц/жил); ΔT = 5 K-д шаардлагатай эргэлт <b>≈ ${nf(need, 0)} л/ц</b> (тохируулсан ${p.qc} л/ц). ` +
          `Тусгаарлалт ${p.ins} мм: R' (Ø32) = ${nf(Rper(32, 21.2, p.ins / 1000), 2)} м·К/Вт. ${lastW != null ? `Сүүлийн хэмжсэн хүлээх хугацаа ${nf(lastW, 0)} с (${lastW <= 30 ? "≤ 30 с — сайн" : lastW <= 60 ? "≤ 60 с — HSE L8-ийн хязгаарт" : "> 60 с — хэт урт, эргэлт/салааг богиносго"}).` : "Цоргыг нээж хүлээх хугацааг хэмжээгүй."}`); return; }
    },
    tick(dt) {
      const sp = +p.spd || 1, sim = Math.min(dt, 0.1) * sp;
      chg = adv(sim);
      if (tap) { tTap += sim; const Th = tapT(); if (w50 == null && Th >= 50) { w50 = tTap; lastW = w50; X.row([`${p.qc} л/ц`, `${p.ins} мм`, nf(hOut, 1), nf(Tq[G.nC - 1], 1), nf(loopMin(), 1), nf(lossW(), 0), nf(w50, 0), Qc() > 0 ? "эргэлттэй" : "эргэлтгүй"]); X.note(`Цорго ${nf(w50, 0)} с-д 50 °C хүрэв`); X.step(4); }
        histT += sim; if (histT >= Math.max(0.5, sp * 0.1)) { histT = 0; hist.push([+tTap.toFixed(1), +Th.toFixed(2), +mix().T.toFixed(2)]); if (hist.length > 500) hist.splice(1, 2); if (p.chart === "tap") replot(); } }
      if (dis) { if (loopMin() >= 70) { disT += sim; if (!disOK && disT >= 180) { disOK = true; X.note("✓ Хүрдний бүх цэг 70 °C-аас дээш 3 мин байлаа — термал ариутгал амжилттай"); X.step(5); } } else disT = 0; }
      paintT += dt; if (paintT > 0.3) { paintT = 0; paint(); }
      plotT += dt; if (p.chart === "loop" && plotT > 0.6) { plotT = 0; replot(); }
      // урсгалын бөөм
      const on = (Qc() > 0 || tap) && FP; FD.im.visible = !!on;
      if (on) { for (let i = 0; i < NP; i++) { FP.at(ps[i] * FP.len, _o); const s = FVs[_o[3]], v = s ? segQ(s, tap ? QT : 0) / s.A : 0; ps[i] += dt * clamp(v * 2.2, 0, 1.4) / FP.len; if (ps[i] > 1) ps[i] -= 1; FP.at(ps[i] * FP.len, _o); FD.put(i, _o[0], _o[1], _o[2]); } FD.done(); }
    },
    read() {
      if (!G) return [];
      const L = legio(), mx = mix();
      return [["Халаагуурын гаралт", nf(hOut, 1), "°C"], ["Дээд цэг / буцах", `${nf(Tq[G.segs.find((s) => s.kind === "cr").i0], 1)} / ${nf(Tq[G.nC - 1], 1)}`, "°C"], ["Хүрдний хамгийн бага T", nf(loopMin(), 1), "°C"],
        ["Эргэлт / хурд (босоо)", `${p.qc} л/ц / ${nf(Qc() / (Math.PI * 0.0212 ** 2 / 4), 3)} м/с`], ["Хүрдний урт / эзэлхүүн", `${nf(G.Ltot, 1)} м / ${nf(G.segs.reduce((a, s) => a + s.A * s.L, 0) * 1000, 1)} л`],
        ["Дулааны алдагдал", `${nf(lossW(), 0)} Вт (${nf(lossW() / G.Ltot, 1)} Вт/м)`], ["Цорго: халуун / гаралт", `${nf(tapT(), 1)} / ${nf(mx.T, 1)} (халуун ${nf(mx.fh * 100, 0)} %)`, "°C"],
        ["Хүлээх хугацаа (≥ 50 °C)", w50 != null ? nf(w50, 0) : tap ? `… ${nf(tTap, 0)}` : lastW != null ? nf(lastW, 0) : "—", "с"], ["Эргэлтгүй, хүйтэн хоолойн тооцоот хүлээлт", nf(1.25 * (G.segs.filter((s) => s.kind === "sm" || (s.kind === "sr" && s.j <= kf())).reduce((a, s) => a + s.A * s.L, 0) + p.Lb * Ab) / QT, 0), "с"],
        ["Legionella шалгуур", L.ok ? "✓ хангасан" : "✗ " + L.items.filter((q) => !q[1]).length + " зөрчил"], ["Загварын хугацаа", nf(tSim / 3600, 2), "ц"]];
    },
    busy: () => tap || dis || chg > 0.002,
    dispose() {},
    snap: () => ({ T: Array.from(Tq, (v) => +v.toFixed(2)), Tb: Array.from(Tb, (v) => +v.toFixed(2)), hOut, tank, tap, tTap, dis, w50, lastW, tSim, hist: hist.slice(-200) }),
    load(s) {
      if (!s || !Array.isArray(s.T)) return; init(false);
      if (s.T.length === G.nC) for (let i = 0; i < G.nC; i++) Tq[i] = fin(+s.T[i], TAS);
      if (Array.isArray(s.Tb) && s.Tb.length === nB) for (let i = 0; i < nB; i++) Tb[i] = fin(+s.Tb[i], TAS);
      hOut = fin(+s.hOut, +p.Ts); tank = fin(+s.tank, hOut); tap = !!s.tap; tTap = fin(+s.tTap); dis = !!s.dis; w50 = s.w50 ?? null; lastW = s.lastW ?? null; tSim = fin(+s.tSim); hist = Array.isArray(s.hist) ? s.hist : [];
      X.act("tap", { n: tap ? "Цорго хаах" : "Цорго нээх (0.2 л/с)", on: tap }); X.act("dis", { n: dis ? "Ариутгал зогсоох" : "Термал ариутгал (75 °C)", on: dis }); build(); paint(); cfgChart();
    },
  };
  return I;
}

/* ======================= pipe — хоолой холбох, даралтын сорил, тэлэлт ======================= */
// DVS 2207-11 (PP-R нүхэн гагнаас): [OD, халаах с, шилжих ≤ с, хөргөх мин, гагнах гүн мм]
const PPRW = { 20: [5, 4, 2, 14], 25: [7, 4, 2, 15], 32: [8, 6, 4, 16.5], 40: [12, 6, 4, 18], 63: [24, 8, 6, 24] };
const THR = { 15: ["R½", 14, 15.0], 20: ["R¾", 14, 16.3], 25: ["R1", 11, 19.1], 32: ["R1¼", 11, 21.4], 40: ["R1½", 11, 21.4] }; // ISO 7-1: [тэмдэг, TPI, эрэгний урт мм]
const JT = {
  ppr: { n: "PPR — нүхэн гагнаас (DVS 2207-11)", s: "PPR", sz: [20, 25, 32, 40, 63], u: "Ø", pc: "#5aa469", fc: "#4a8f57", plast: true, skip: 1, skipTxt: "гагнах гүнийг тэмдэглээгүй — хоолой фитингт дутуу орсон" },
  pex: { n: "PE-X — шахмал (пресс) холбоос", s: "PE-X", sz: [16, 20, 25, 32, 40], u: "Ø", pc: "#eef2f6", fc: "#c8a23c", plast: true, skip: 1, skipTxt: "дотор ирмэгийг калибрлаагүй — O-цагираг гэмтсэн" },
  cu: { n: "Зэс — зөөлөн хялгасан гагнаас (EN 1057, Sn97Cu3)", s: "Cu", sz: [15, 18, 22, 28, 35], u: "Ø", pc: "#b87333", fc: "#a65f2c", plast: false, skip: 2, skipTxt: "гадаргууг зүлгээгүй — гагнуур норгоогүй (хоосон зай)" },
  st: { n: "Ган — конус эрэг (ISO 7-1), маалинга/PTFE", s: "Ган", sz: [15, 20, 25, 32, 40], u: "DN", pc: "#a3aab4", fc: "#5b6470", plast: false, skip: 3, skipTxt: "эрэгний битүүмжлэл хийгээгүй" },
};
const EXPM = { ppr: ["PP-R", 0.15, 20], gf: ["PP-R/GF (шилэн утастай)", 0.035, 20], pex: ["PE-X", 0.18, 12], cu: ["Зэс", 0.017, 61], st: ["Ган", 0.012, 45] }; // [нэр, α мм/(м·К), материалын тогтмол k]

function PIPE(X) {
  const p = X.p, Y0 = 1.0;
  const JS = () => JT[p.jt] || JT.ppr, OD = () => JS().sz[clamp(p.sz | 0, 0, 4)];
  const steps = () => { const j = p.jt, od = OD();
    if (j === "ppr") { const w = PPRW[od]; return [["Хоолойг тэгш өнцгөөр хайчаар огтлох", 1.4, "cut"], [`Үзүүрийг цэвэрлэж гагнах гүн l = ${w[3]} мм-ийг тэмдэглэх`, 1.2, "mark"], [`Халаагч 260 °C: хоолой + фитингийг зэрэг ${p.th} с халаах (зөвлөмж ${w[0]} с)`, 2.6, "iron"], [`≤ ${w[1]} с-д авч эргүүлэлгүй шахаж нийлүүлэх`, 1.6, "join"], [`Ачаалалгүй хөргөх ${w[2]} мин`, 1.8, "cool"]]; }
    if (j === "pex") return [["Хоолойг тэгш өнцгөөр огтлох", 1.4, "cut"], ["Калибр/зорогчоор дотор ирмэгийг засах", 1.4, "ream"], ["Фитингийг бүрэн оруулах (харах цонхоор шалгах)", 1.5, "join"], ["Пресс багажаар шахах (TH профиль, ≈ 32 кН)", 1.8, "press"], ["Шахалтын тэмдэг, ханцуйг шалгах", 1.0, "check"]];
    if (j === "cu") return [["Дугуй хутгаар огтлох", 1.4, "cut"], ["Дотор ба гадна ирмэгийг зорох", 1.2, "ream"], ["Хоолой, фитингийн гадаргууг зүлгэх (исэл арилгах)", 1.4, "rub"], ["Флюс түрхэж угсрах (завсар 0.02–0.3 мм)", 1.4, "join"], ["Шатаагчаар ≈ 250 °C халааж гагнуурыг хялгасаар сорох", 2.6, "torch"], ["Хөргөж флюсийн үлдэгдлийг арчих", 1.4, "cool"]];
    const t = THR[od]; return [["Хоолойг хавчаарт бэхэлж огтлох", 1.4, "cut"], ["Дотор ирмэгийг зорох (гэмтэлгүй урсгал)", 1.2, "ream"], [`Тос түрхэж клуппаар ${t[0]} эрэг огтлох (${t[1]} TPI, ≈ ${nf(t[2] / (25.4 / t[1]), 0)} эргэлт)`, 2.6, "die"], ["Битүүмжлэл: маалинга + паст эсвэл PTFE тууз", 1.4, "tape"], ["Фитингийг гараар + түлхүүрээр 2–3 эргэлт чангалах", 1.8, "screw"]]; };
  /* ---------- ширээ, тавиур ---------- */
  const steelM = X.mat("#9ca3af", { m: 0.7, r: 0.3 }), darkM = X.mat("#1f2937", { m: 0.4, r: 0.5 }), redM = X.mat("#dc2626", { r: 0.45 }), yel = X.mat("#facc15", { r: 0.45 }), wood = X.mat("#b7895a", { r: 0.75 });
  const supG = new T.Group(); X.add(supG, 0, 0, 0);
  X.tag(X.add(X.box(1.3, 0.12, 0.9, wood), -4.9, 0, 1.7), "Ажлын хэрэгслийн тавцан");
  /* ---------- дээж: зүүн хоолой (хөдөлгөөнт), фитинг + баруун хоолой ---------- */
  const LP = new T.Group(), RG = new T.Group(); X.add(LP, -0.9, Y0, 0); X.add(RG, 0, Y0, 0);
  const pipeM = own(X, "#5aa469", { r: 0.4 }), fitM = own(X, "#4a8f57", { r: 0.4 }); pipeM.userData.shared = fitM.userData.shared = true; const sleeveM = X.mat("#d1d5db", { m: 0.8, r: 0.25 });
  let lpMesh = null, rpMesh = null, fitMesh = null, sleeve = null, mark = null, tapeM = null, capR = null, capL = null, R = 0.12;
  function buildSpec() {
    clearG(LP); clearG(RG); clearG(supG); const j = JS(); R = 0.1 + OD() / 1000 * 3.0; const kb = R / 0.17; for (const b of tools.iron.userData.bush) b.scale.set(kb, 1, kb); tools.die.userData.ring.scale.set(R / 0.2, R / 0.2, 1);
    for (const x of [-2.4, 2.2]) { const b = X.box(0.5, Y0 - R - 0.1, 0.6, darkM); supG.add(b); b.position.set(x, 0, 0); const v = X.box(0.5, 0.1, 0.6, steelM); supG.add(v); v.position.set(x, Y0 - R - 0.1, 0); }
    pipeM.color.copy(X.col(j.pc)); fitM.color.copy(X.col(j.fc)); pipeM.metalness = fitM.metalness = j.plast ? 0 : 0.75; pipeM.roughness = fitM.roughness = j.plast ? 0.45 : 0.3; fitM.emissive.setRGB(0, 0, 0);
    lpMesh = X.cyl(R, R, 3.0, pipeM, { seg: 24 }); lpMesh.rotation.z = Math.PI / 2; lpMesh.position.x = 0; LP.add(lpMesh); // −x чиглэлд 3.0
    capL = X.cyl(R * 1.25, R * 1.25, 0.12, j.plast ? fitM : darkM, { seg: 20 }); capL.rotation.z = Math.PI / 2; capL.position.x = -2.98; LP.add(capL);
    mark = X.cyl(R * 1.01, R * 1.01, 0.02, X.mat("#111827"), { seg: 20 }); mark.rotation.z = Math.PI / 2; mark.position.x = -0.26; mark.visible = false; LP.add(mark);
    tapeM = X.cyl(R * 1.06, R * 1.06, 0.22, X.mat("#f8fafc", { r: 0.8 }), { seg: 20 }); tapeM.rotation.z = Math.PI / 2; tapeM.position.x = 0; tapeM.visible = false; LP.add(tapeM);
    const fl = p.jt === "pex" ? 0.62 : 0.56; fitMesh = X.cyl(R * 1.38, R * 1.38, fl, fitM, { seg: 24 }); fitMesh.rotation.z = Math.PI / 2; fitMesh.position.x = fl; RG.add(fitMesh);
    if (p.jt === "st") for (const s of [0.03, fl - 0.03]) { const bd = X.cyl(R * 1.5, R * 1.5, 0.06, fitM, { seg: 8 }); bd.rotation.z = Math.PI / 2; bd.position.x = s + 0.03; RG.add(bd); }
    sleeve = null; if (p.jt === "pex") { sleeve = X.cyl(R * 1.5, R * 1.5, 0.26, sleeveM, { seg: 24 }); sleeve.rotation.z = Math.PI / 2; sleeve.position.x = 0.27; RG.add(sleeve); }
    rpMesh = X.cyl(R, R, 2.9, pipeM, { seg: 24 }); rpMesh.rotation.z = Math.PI / 2; rpMesh.position.x = fl + 2.85; RG.add(rpMesh);
    capR = X.cyl(R * 1.25, R * 1.25, 0.12, j.plast ? fitM : darkM, { seg: 20 }); capR.rotation.z = Math.PI / 2; capR.position.x = fl + 2.95; RG.add(capR);
    X.tag(lpMesh, `${j.s} хоолой ${j.u}${OD()}`); X.tag(fitMesh, `Холбох хэрэгсэл (муфт) — ${j.n}`);
    for (const m of [lpMesh, rpMesh, fitMesh, capL, capR]) m.castShadow = true;
    placeHose();
  }
  /* ---------- багажууд ---------- */
  const tools = {};
  { const g = new T.Group(); X.add(g, 0, 0, 0); const fr = X.box(0.12, 0.5, 0.32, "#f97316"); fr.position.set(0, 0.2, 0); g.add(fr); const bl = X.cyl(0.14, 0.14, 0.04, steelM, { seg: 20 }); bl.rotation.z = Math.PI / 2; bl.position.set(0.04, 0.14, 0); g.add(bl); tools.cut = g; X.tag(g, "Хоолойн хайч / огтлогч"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); const c = X.cyl(0.02, 0.16, 0.3, steelM, { seg: 16 }); c.rotation.z = Math.PI / 2; g.add(c); const h = X.cyl(0.07, 0.07, 0.45, "#2563eb"); h.rotation.z = Math.PI / 2; h.position.x = 0.45; g.add(h); tools.ream = g; X.tag(g, "Калибр / зорогч"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); const pl = X.cyl(0.5, 0.5, 0.08, steelM, { seg: 28 }); pl.rotation.z = Math.PI / 2; pl.position.x = 0.04; g.add(pl);
    const ironHot = own(X, "#9ca3af", { m: 0.6, r: 0.3, e: "#ff3b1f", ei: 0 }); g.userData.hot = ironHot; g.userData.bush = []; for (const s of [-1, 1]) { const b = X.cyl(0.2, 0.2, 0.22, ironHot, { seg: 20 }); b.rotation.z = Math.PI / 2; b.position.x = s > 0 ? 0.26 : -0.04; g.add(b); g.userData.bush.push(b); }
    const hd = X.box(0.14, 1.2, 0.14, "#111827"); hd.position.set(0, 0.35, 0); g.add(hd); const kn = X.box(0.32, 0.22, 0.24, "#dc2626"); kn.position.set(0, 1.5, 0); g.add(kn); tools.iron = g; X.tag(g, "PPR гагнуурын төхөөрөмж (халаагч 260 ± 10 °C, тефлон бүрээстэй хошуу)"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); const bd = X.cyl(0.12, 0.12, 1.1, yel, { seg: 18 }); bd.rotation.x = Math.PI / 2; g.add(bd); const j1 = X.box(0.32, 0.16, 0.5, darkM), j2 = X.box(0.32, 0.16, 0.5, darkM), fr = X.box(0.32, 1, 0.05, darkM); g.add(j1, j2, fr); Object.assign(g.userData, { bd, j1, j2, fr }); tools.press = g; X.tag(g, "Цахилгаан пресс багаж (TH профиль)"); }
  const flameM = basic(X, { c: "#60a5fa", op: 0.75, add: true }), flame2 = basic(X, { c: "#fb923c", op: 0.5, add: true });
  { const g = new T.Group(); X.add(g, 0, 0, 0); const cn = X.cyl(0.2, 0.2, 0.9, "#dc2626", { seg: 18 }); g.add(cn); const nz = X.cyl(0.035, 0.035, 1, steelM); g.add(nz); seg(nz, 0, 0.9, 0, 0, Y0 + 0.02, -0.42);
    const fl = new T.Mesh(new T.ConeGeometry(0.07, 0.4, 14, 1, true), flameM); fl.rotation.x = -Math.PI / 2; fl.position.set(0, Y0 + 0.02, -0.62); g.add(fl); const fo = new T.Mesh(new T.ConeGeometry(0.13, 0.62, 14, 1, true), flame2); fo.rotation.x = -Math.PI / 2; fo.position.set(0, Y0 + 0.02, -0.73); g.add(fo); g.userData.fl = [fl, fo]; tools.torch = g; X.tag(g, "Пропан шатаагч (зөөлөн гагнаас ≈ 250 °C)"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); const rg = new T.Mesh(new T.TorusGeometry(0.34, 0.08, 10, 28), X.mat("#475569", { m: 0.7, r: 0.3 })); rg.rotation.y = Math.PI / 2; g.add(rg); g.userData.ring = rg; for (const s of [-1, 1]) { const h = X.cyl(0.05, 0.05, 0.5, darkM); h.position.y = s > 0 ? 0.36 : -0.86; g.add(h); } tools.die = g; X.tag(g, "Клупп (эрэг огтлогч)"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); const b = X.box(0.4, 0.06, 0.3, "#a16207"); g.add(b); tools.rub = g; X.tag(g, "Зүлгүүр даавуу / фитингийн сойз"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); const b = X.cyl(0.12, 0.12, 0.2, "#f8fafc", { seg: 16 }); b.rotation.x = Math.PI / 2; g.add(b); tools.tape = g; X.tag(g, "PTFE тууз / маалинга"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); const b = X.cyl(0.03, 0.03, 0.6, "#111827"); b.rotation.z = 0.4; g.add(b); const t2 = X.cyl(0.05, 0.05, 0.12, "#fde047"); t2.position.set(0.12, -0.05, 0); g.add(t2); tools.mark = g; X.tag(g, "Маркер (гагнах гүний тэмдэг)"); }
  { const g = new T.Group(); X.add(g, 0, 0, 0); const b = X.box(0.12, 1.4, 0.12, "#b91c1c", { m: 0.4 }); b.position.y = -0.2; g.add(b); const jw = X.box(0.2, 0.18, 0.5, darkM); jw.position.y = 1.15; g.add(jw); tools.wrench = g; X.tag(g, "Хоолойн түлхүүр"); }
  const hideTools = () => { for (const k in tools) tools[k].visible = false; };
  /* ---------- даралтын сорилын насос, манометр, хоолой ---------- */
  const pumpG = new T.Group(); X.add(pumpG, 5.25, 0, 1.0);
  pumpG.add(X.box(1.5, 0.55, 0.8, redM)); { const c = X.cyl(0.1, 0.1, 0.5, steelM); c.position.set(-0.4, 0.55, -0.2); pumpG.add(c); }
  const lever = new T.Group(); lever.position.set(-0.4, 1.05, -0.2); pumpG.add(lever); { const lv = X.cyl(0.04, 0.04, 1.4, darkM); lv.rotation.z = -Math.PI / 2; lv.position.x = 0; lever.add(lv); const gr = X.cyl(0.07, 0.07, 0.3, "#111827"); gr.rotation.z = -Math.PI / 2; gr.position.x = 1.4; lever.add(gr); }
  X.tag(pumpG, "Гар гидравлик сорилын насос (≤ 6 МПа), савтай");
  const gP = gauge(X, 0.42, { max: 2.5, unit: "МПа", title: "сорилын", red: 2.0 }); X.add(gP.g, 5.6, 0.55 + 0.82 + 0.06, 1.2); X.tag(gP.g, "Сорилын манометр 0–2.5 МПа, 1.0 анги");
  X.add(X.cyl(0.07, 0.07, 0.06, steelM), 5.6, 0.55, 1.28);
  const tmr = X.device({ w: 1.3, h: 0.8, d: 0.35, color: "#e2e8f0", screen: { w: 1.1, h: 0.46, y: 0.5, px: 300, bg: "#0d1f18" } }); X.add(tmr.g, 3.3, 0, 1.55); X.tag(tmr.g, "Сорилын таймер / бүртгэгч");
  let hose = null; function placeHose() { if (hose) { X.g.remove(hose); hose.geometry.dispose(); } const fl = p.jt === "pex" ? 0.62 : 0.56; const xe = fl + 3.0; hose = X.tube([[4.5, 0.4, 0.8], [4.2, 0.25, 0.7], [xe + 0.6, 0.3, 0.4], [xe - 0.04, Y0, 0]], 0.04, "#111827"); X.add(hose, 0, 0, 0); }
  /* ---------- дусал (дахин ашиглах) ---------- */
  const DR = []; for (let i = 0; i < 6; i++) { const d = X.sphere(0.035, own(X, "#60a5fa", { r: 0.1, op: 0.85 }), { seg: 8 }); d.visible = false; X.add(d, 0, 0, 0); DR.push({ m: d, v: 0, on: false }); }
  let dropT = 0;
  /* ---------- тэлэлтийн шугам (арын тал) ---------- */
  const EY = 0.42, EZ = -2.55, EX0 = -5.6, EX1 = 3.6;
  for (const x of [-5.6, -2.6, 0.4, 3.2]) { X.add(X.box(0.12, EY - 0.08, 0.3, steelM), x, 0, EZ); }
  X.tag(X.add(X.box(0.34, 0.3, 0.4, redM), EX0, EY - 0.15, EZ), "Тогтмол тулгуур (FP)");
  const expM = own(X, "#5aa469", { r: 0.4 }); const eRun = X.add(X.cyl(0.09, 0.09, 1, expM), 0, 0, 0), eLeg = X.add(X.cyl(0.09, 0.09, 1, expM), 0, 0, 0), eEl = X.add(X.sphere(0.1, expM, { seg: 12 }), 0, 0, 0);
  X.tag(eRun, "Тэлэлтийн шугам (L) — тогтмол тулгуураас чөлөөт тохой хүртэл"); X.tag(eLeg, "Уян мөр L_B (тэлэлтийг нугаралтаар шингээнэ)");
  X.add(X.box(0.3, EY + 0.12, 0.3, steelM), EX1, 0, EZ + 1.5); const lbE = X.label("", [EX0 + 1.6, EY + 0.5, EZ]);
  let eDisp = 0, eTgt = 0;
  function placeExp() { const x1 = EX1 + eDisp; seg(eRun, EX0, EY, EZ, x1, EY, EZ); eEl.position.set(x1, EY, EZ); seg(eLeg, x1, EY, EZ, EX1, EY, EZ + 1.5); }
  /* ---------- төлөв ---------- */
  let cur = 0, anim = null, defect = false, overheat = false, joined = false, ph = "idle", pT = 0, pv = 0, tMin = 0, p0 = 0, ramp = 0, lvT = 0, log = [], plotT = 0, scrT = 0, seed = 1, lastScr = "";
  const lbStep = X.label("", [0, Y0 + 1.25, 0.3]);
  const pTest = () => +(1.5 * p.pw).toFixed(2), allowDrop = () => JS().plast ? 0.06 : 0.02;
  function resetJoint() { cur = 0; anim = null; defect = false; overheat = false; joined = false; ph = "idle"; pv = 0; tMin = 0; log = []; hideTools(); LP.position.x = -0.9; LP.rotation.x = 0; buildSpec(); mark.visible = false; tapeM.visible = false; tools.iron.userData.hot.emissiveIntensity = 0; X.plotSet(0, []); stepLbl(); scr(); gP.set(0); }
  function stepLbl() { const S = steps(); setL(lbStep, cur < S.length ? `Алхам ${cur + 1}/${S.length}: ${S[cur][0]}` : joined ? `Холболт бэлэн${defect ? " (алдаатай!)" : ""} — даралтын сорил хий` : ""); }
  function scr() { const s = ph === "idle" ? ["СОРИЛ", `p_с = ${nf(pTest(), 2)} МПа`, "30 мин"] : [ph === "ramp" ? "ДАРАЛТ ӨГЧ БАЙНА" : ph === "hold" ? "БАРИЛТ" : "ДУУССАН", `p = ${nf(pv, 3)} МПа`, `t = ${nf(tMin, 1)} мин`]; const k = s.join("|"); if (k !== lastScr) { lastScr = k; tmr.scr.set(s); } }
  function doStep() {
    const S = steps(); if (cur >= S.length) { X.note("Холболт дууссан — «Даралтын сорил» эсвэл «Шинэ холболт»"); return; }
    const [, dur, kind] = S[cur]; anim = { k: kind, t: 0, dur, i: cur };
    if (cur === JS().skip && p.err) { defect = true; anim.skip = true; X.note("⚠ Алхмыг алгаслаа: " + JS().skipTxt, true); }
    if (kind === "iron") { const w = PPRW[OD()]; if (p.th < 0.7 * w[0]) { defect = true; X.note(`Халаах хугацаа ${p.th} с < ${nf(0.7 * w[0], 1)} с — хүйтэн гагнаас (хайлмал дутуу)`, true); } else if (p.th > 2 * w[0]) { overheat = true; X.note(`Хэт удаан халаасан (${p.th} с) — дотор хүрээ хэт том, хоолойн нүх нарийсна`, true); } }
    X.step(Math.min(2, cur));
  }
  function animStep(dt) {
    const a = anim; a.t += dt / a.dur; const t = clamp(a.t, 0, 1), xe = LP.position.x, j = p.jt; hideTools();
    const at = (g, x, y, z) => { g.visible = true; g.position.set(x, y, z); return g; };
    const dip = Math.sin(Math.PI * t);
    if (a.k === "cut") { const g = at(tools.cut, xe + 0.02, Y0 + R + 0.25 - dip * 0.25, 0); g.rotation.x = 0; }
    else if (a.k === "mark") { if (!a.skip) { at(tools.mark, xe - 0.26, Y0 + R + 0.32 - dip * 0.12, 0.05); if (t > 0.5) mark.visible = true; } }
    else if (a.k === "ream") { if (!a.skip) { const g = at(tools.ream, xe + 0.35 - dip * 0.22, Y0, 0); g.rotation.x = t * 12; } }
    else if (a.k === "rub") { if (!a.skip) at(tools.rub, xe - 0.3 + Math.sin(t * 30) * 0.15, Y0 + R + 0.03, 0); }
    else if (a.k === "iron") { const ins = smo(t / 0.25) - smo((t - 0.8) / 0.2); at(tools.iron, -0.35, Y0, 0); tools.iron.position.y = Y0 + (1 - smo(t / 0.2)) * 1.6; LP.position.x = -0.9 + 0.33 * ins; tools.iron.userData.hot.emissiveIntensity = 0.6 + 0.3 * Math.sin(t * 20); fitM.emissive.setRGB(0.25 * ins, 0.05 * ins, 0); }
    else if (a.k === "join") { const tgt = j === "ppr" ? 0.02 + 0.26 : 0.3; if (j === "ppr") { at(tools.iron, -0.35, Y0 + smo(t / 0.3) * 1.6, 0); tools.iron.userData.hot.emissiveIntensity = 0.5 * (1 - t); fitM.emissive.setRGB(0.25 * (1 - t), 0.05 * (1 - t), 0); }
      LP.position.x = lerp(-0.9, tgt - (a.skip && j === "ppr" ? 0.14 : 0), smo((t - (j === "ppr" ? 0.3 : 0)) / 0.6)); if (t >= 1) joined = j !== "st" ? true : joined; }
    else if (a.k === "press") { const g = at(tools.press, 0.14, Y0, 0), u = g.userData, cl = smo(t / 0.5) - smo((t - 0.75) / 0.25), A = 1.5 * R, gp = 0.14 * (1 - cl); u.j1.position.y = A + gp; u.j2.position.y = -A - 0.16 - gp; u.fr.scale.y = 2 * A + 0.62; u.fr.position.set(0, -A - 0.31, -0.28); u.bd.position.set(0, -A - 0.31 - 0.12, -0.25); }
    else if (a.k === "check") { /* харах */ }
    else if (a.k === "torch") { if (true) { const g = at(tools.torch, 0.3, 0, 1.0 + R * 0.5); for (const f of g.userData.fl) f.scale.set(1, 0.85 + 0.15 * Math.sin(t * 40), 1); fitM.emissive.setRGB(0.3 * dip, 0.08 * dip, 0); } }
    else if (a.k === "die") { const g = at(tools.die, xe - 0.1 - t * 0.25, Y0, 0); g.rotation.x = t * TAU * 2; }
    else if (a.k === "tape") { if (!a.skip) { at(tools.tape, xe - 0.1, Y0 + R + 0.16, 0.0); tools.tape.rotation.x = t * 10; if (t > 0.6) tapeM.visible = true; } }
    else if (a.k === "screw") { LP.position.x = lerp(-0.9, 0.3, smo(t)); LP.rotation.x = t * TAU * 3; if (t > 0.5) { const g = at(tools.wrench, LP.position.x - 0.3, Y0, R * 1.3 + 0.08); g.rotation.x = Math.sin(t * 9) * 0.5; } if (t >= 1) joined = true; }
    else if (a.k === "cool") { fitM.emissive.multiplyScalar(0.92); }
    if (a.t >= 1) { hideTools(); if (a.k === "cool" || a.k === "torch") fitM.emissive.setRGB(0, 0, 0); tools.iron.userData.hot.emissiveIntensity = 0; anim = null; cur++; if (cur >= steps().length) { joined = true; X.step(2); X.note(`Холболт хийгдлээ${defect ? " — гэхдээ алдаатай алхамтай!" : ""}. Одоо даралтын сорил хийнэ үү.`, defect); } stepLbl(); }
  }
  function startTest() {
    if (anim) { X.note("Алхам дуусаагүй байна — түр хүлээнэ үү", true); return; }
    if (!joined) { X.note(`Холболт дуусаагүй (${cur}/${steps().length} алхам) — эхлээд «Дараагийн алхам»-аар бүх алхмыг гүйцэтгэ`, true); return; }
    if (ph === "ramp" || ph === "hold") { X.note("Сорил явагдаж байна"); return; }
    ph = "ramp"; pv = 0; tMin = 0; log = [[0, 0]]; ramp = 0; X.plotSet(0, log); X.chartCfg({ lines: [{ y: pTest(), n: `p_сорил = 1.5·p = ${nf(pTest(), 2)} МПа`, c: "#2563eb" }, { y: +(pTest() - allowDrop()).toFixed(3), n: `зөвшөөрөгдөх уналт −${allowDrop()} МПа`, c: "#dc2626" }] }); X.step(3);
    const r = rng(seed++ * 7919 + (p.sz | 0) * 31); p0 = pTest() + 0.01 + r() * 0.015; ramp = r();
  }
  function pAt(t) { // t — мин, барилтын эхнээс
    const j = JS(), cr = j.plast ? p0 * (p.jt === "pex" ? 0.045 : 0.035) * (1 - Math.exp(-t / 7)) : 0.004 * (1 - Math.exp(-t / 10));
    const lk = defect ? p0 * (1 - Math.exp(-t * (0.03 + 0.03 * ramp))) : 0; return Math.max(0, p0 - cr - lk);
  }
  function finishTest() {
    ph = "done"; const drop = p0 - pv, ok = drop <= allowDrop() && !defect, j = JS();
    X.row([j.n.split(" — ")[0], `${j.u}${OD()}`, p.jt === "ppr" ? `t_h = ${p.th} с` : steps().length + " алхам", nf(pTest(), 2), nf(drop, 3), ok ? "✓ битүү" : "✗ ус алдсан"]);
    X.step(4); X.result(`${ok ? "✓" : "✗"} ${j.n}, ${j.u}${OD()}: сорилын даралт ${nf(pTest(), 2)} МПа (1.5 × ${nf(+p.pw, 2)}), 30 мин-д уналт <b>${nf(drop, 3)} МПа</b> (зөвшөөрөгдөх ≤ ${allowDrop()} МПа${j.plast ? ", полимер хоолой суналтаар бага зэрэг уналттай" : ""}). ${ok ? "Холболт битүү — ашиглалтад тэнцэнэ." : defect ? "Алдаатай холболтоос ус гоожиж даралт огцом унав: " + (anim ? "" : (p.err ? JS().skipTxt : "халаах горим буруу")) + ". Холболтыг тасдаж дахин хийнэ." : "Уналт хэтэрсэн."}${overheat ? " Анхааруулга: хэт халаалтаас дотор хүрээ томорч урсгалыг багасгана." : ""}`);
  }
  function expCalc() { const m = EXPM[p.em] || EXPM.ppr, dL = m[1] * p.L * p.dT, D = p.em === "cu" ? 22 : p.em === "st" ? 26.9 : 32, LB = m[2] * Math.sqrt(D * dL), A = 2 * dL + 150; return { m, dL, D, LB, A }; }
  const I = {
    title: "Хоолой холбох технологи, даралтын сорил, дулааны тэлэлт",
    goal: "Сантехникийн урланд <b>PPR гагнаас, PE-X пресс, зэсийн хялгасан гагнаас, ган хоолойн эрэг</b>-ийн технологийн алхмуудыг дарааллаар гүйцэтгэж, угсралтыг <b>1.5 × ажлын даралтаар 30 минут</b> гидравлик сорилд оруулан битүү эсэхийг шалгана; хоолойн <b>дулааны тэлэлт</b> ΔL = α·L·ΔT ба уян мөр/компенсаторын хэмжээг тооцно.",
    kit: ["PPR гагнуурын төхөөрөмж (260 °C), хоолойн хайч, маркер", "PE-X пресс багаж (TH профиль), калибр, пресс фитинг (гууль + зэвэрдэггүй ханцуй)", "Зэс хоолой EN 1057, капилляр фитинг EN 1254-1, флюс, Sn97Cu3 гагнуур, пропан шатаагч, зүлгүүр", "Ган хоолой ГОСТ 3262, хавчаар, клупп (ISO 7-1, R½–R1½), эрэг огтлох тос, маалинга/PTFE, хоолойн түлхүүр", "Гар гидравлик сорилын насос (≤ 6 МПа), манометр 0–2.5 МПа 1.0 анги, таймер"],
    theory: `<p><b>PPR нүхэн гагнаас</b> (DVS 2207-11): хоолой ба фитингийг 260 ± 10 °C тефлон хошуунд зэрэг халаана; халаах хугацаа диаметрээс хамаарна: Ø20 — 5 с, Ø25 — 7 с, Ø32 — 8 с, Ø40 — 12 с, Ø63 — 24 с (агаар < +5 °C бол +50 %); шилжих хугацаа ≤ 4–8 с, хөргөлт 2–6 мин. Гагнах гүн l (Ø20 — 14 мм … Ø63 — 24 мм)-ийг тэмдэглэнэ. Дутуу халаалт — хүйтэн гагнаас, хэт халаалт — нүх нарийсна.</p>
<p><b>PE-X пресс</b>: огтлох → калибрлах (O-цагираг гэмтэхгүй) → бүрэн оруулах (харах цонх) → пресс. <b>Зэс</b>: хялгасан завсар 0.02–0.3 мм, зөөлөн гагнаас ≤ 450 °C (Sn97Cu3, ≈ 230–250 °C), исэлгүй гадаргуу ба флюс шаардлагатай. <b>Ган эрэг</b> ISO 7-1: конус 1:16, R½–R¾ 14 TPI, R1–R1½ 11 TPI; битүүмжлэлгүй эрэг гоожно.</p>
<p><b>Гидравлик сорил</b> (СП 73.13330, EN 806-4): p<sub>с</sub> = 1.5·p<sub>аж</sub>, 30 мин барина; зөвшөөрөгдөх уналт: металл ≤ 0.02 МПа, полимер ≤ 0.06 МПа (хоолойн суналт/мөлхөлт), харагдах гоожилтгүй.</p>
<p><b>Дулааны тэлэлт</b>: ΔL = α·L·ΔT; α: PP-R 0.15, PP-R/GF 0.035, PE-X 0.18, зэс 0.017, ган 0.012 мм/(м·К). Уян мөр L<sub>B</sub> = k·√(D·ΔL) (мм), k — материалын тогтмол (PP-R ≈ 20, PE-X ≈ 12, зэс ≈ 61, ган ≈ 45, үйлдвэрлэгчийн өгөгдөл); П-компенсаторын өргөн A ≥ 2ΔL + 150 мм.</p>`,
    safety: "Гагнуурын халаагч 260 °C, шатаагчийн дөл > 1000 °C — хамгаалалтын бээлий, нүдний шил; шатамхай материалаас ≥ 0.5 м зай, гал унтраагуур бэлэн байлгана. Пресс багажны эрүүнд хуруу хийхгүй. Сорилыг зөвхөн усаар (агаараар бус!) хийнэ — шахагдсан агаар тэсрэлтэд аюултай; сорилын үед холболтын дэргэд зогсохгүй. Клуппын тос арьсанд хүрвэл угаана.",
    steps: ["Холболтын төрөл, хоолойн хэмжээ, ажлын даралтыг сонго", "Технологийн алхмуудыг дарааллаар гүйцэтгэ («Дараагийн алхам»)", "Холболтыг дуусгаж хөргө / чангал", "Гар насосоор 1.5 × p_аж хүртэл даралт өгч 30 мин бари", "Даралтын уналтыг зөвшөөрөгдөхтэй харьцуулж дүгнэ", "Дулааны тэлэлт ΔL ба уян мөр L_B-г тооцоол"],
    params: [
      { k: "jt", n: "Холболтын төрөл", opts: Object.keys(JT).map((k) => [k, JT[k].n]), v: "ppr" },
      { k: "sz", n: "Хоолойн хэмжээ", min: 0, max: 4, step: 1, v: 1, fmt: (v) => { const j = JT[X.p.jt] || JT.ppr; return j.u + j.sz[clamp(v | 0, 0, 4)]; } },
      { k: "pw", n: "Ажлын даралт p_аж", u: "МПа", min: 0.4, max: 1.0, step: 0.05, v: 0.6 },
      { k: "th", n: "PPR халаах хугацаа t_h", u: "с", min: 2, max: 40, step: 1, v: 7 },
      { k: "err", n: "Нэг алхмыг алгасах (алдаатай холболт)", bool: true, v: false },
      { k: "em", n: "Тэлэлт: хоолойн материал", opts: Object.keys(EXPM).map((k) => [k, EXPM[k][0]]), v: "ppr" },
      { k: "L", n: "Тэлэлт: шулуун хэсгийн урт L", u: "м", min: 2, max: 30, step: 1, v: 12 },
      { k: "dT", n: "Тэлэлт: температурын өөрчлөлт ΔT", u: "K", min: 10, max: 70, step: 5, v: 50 },
    ],
    actions: [{ k: "next", n: "Дараагийн алхам", icon: "play", pri: true }, { k: "test", n: "Даралтын сорил (1.5·p, 30 мин)", icon: "timer" }, { k: "exp", n: "Тэлэлт тооцох, харуулах", icon: "zap" }, { k: "new", n: "Шинэ холболт", icon: "reset" }],
    chart: { x: "Хугацаа t, мин", y: "Даралт p, МПа", type: "line", series: [{ n: "манометр", c: "#2563eb" }] },
    cols: ["Ажил", "Хоолой", "Үзүүлэлт", "p_с / ΔL", "Δp, МПа / L_B", "Дүгнэлт"],
    view: { pos: [0.8, 7.6, 12.4], target: [0.6, 0.5, -0.2] },
    reset() { X.clearRows(); X.result(null); seed = 1; eDisp = eTgt = 0; placeExp(); setL(lbE, "Тэлэлтийн шугам"); X.chartCfg({ xr: [0, 32], yr: [0, 2.0] }); resetJoint(); },
    onParam(k) {
      if (k === "jt" || k === "sz") { X.setParam("sz", p.sz); if (k === "jt") X.setParam("em", p.jt === "ppr" ? "ppr" : p.jt === "pex" ? "pex" : p.jt === "cu" ? "cu" : "st"); if (p.jt === "ppr" && k !== "th") { X.setParam("th", PPRW[OD()][0]); } if (cur > 0 || ph !== "idle") X.note("Шинэ хоолой — холболтыг эхнээс нь хийнэ"); resetJoint(); X.step(0); if (k === "jt") { eTgt = 0; } return; }
      if (k === "th" && p.jt !== "ppr") X.note("Халаах хугацаа зөвхөн PPR гагнаасанд хамаарна");
      if (k === "pw") { if (ph === "idle" || ph === "done") scr(); X.step(0); }
      if (k === "err" && cur > JS().skip) X.note("Алгасах алхам аль хэдийн хийгдсэн — «Шинэ холболт»-оос эхэлнэ");
      if (k === "em" || k === "L" || k === "dT") { const e = expCalc(); setL(lbE, `ΔL = ${nf(e.dL, 1)} мм`); }
    },
    onAction(k) {
      if (k === "next") { if (anim) { X.note("Өмнөх алхам дуусаагүй байна"); return; } if (ph === "ramp" || ph === "hold") { X.note("Сорил явагдаж байна", true); return; } doStep(); X.step(1); return; }
      if (k === "test") { startTest(); return; }
      if (k === "new") { if (ph === "ramp" || ph === "hold") X.note("Сорилыг зогсоож даралтыг буулгав"); resetJoint(); return; }
      if (k === "exp") { const e = expCalc(); eTgt = clamp(e.dL / 1000 / p.L * (EX1 - EX0) * 25, 0, 1.2); X.step(5);
        X.row(["Тэлэлт", e.m[0], `L = ${p.L} м, ΔT = ${p.dT} K`, `ΔL = ${nf(e.dL, 1)} мм`, `L_B = ${nf(e.LB, 0)} мм`, `П: A ≥ ${nf(e.A, 0)} мм`]);
        X.result(`${e.m[0]}: ΔL = α·L·ΔT = ${e.m[1]} × ${p.L} × ${p.dT} = <b>${nf(e.dL, 1)} мм</b>. Уян мөр (D = ${e.D} мм) L<sub>B</sub> = ${e.m[2]}·√(${e.D}·${nf(e.dL, 1)}) ≈ <b>${nf(e.LB, 0)} мм</b>; П-компенсатор A ≥ 2ΔL + 150 = ${nf(e.A, 0)} мм. ${e.dL > 30 ? "Тэлэлт их — шулуун хэсгийг тогтмол тулгуураар хувааж, компенсатор нэм." : "Тэлэлтийг тохойн уян мөрөөр шингээх боломжтой."} (Зурагт шилжилтийг ×25 өсгөж харуулав.)`);
        return; }
    },
    tick(dt) {
      if (anim) animStep(dt);
      if (ph === "ramp") { lvT += dt * 4.5; lever.rotation.z = -0.5 + 0.5 * Math.abs(Math.sin(lvT)); pv = Math.min(p0, pv + dt * 0.28 * (1.1 - pv / 3)); if (log.length && pv - log[log.length - 1][1] > 0.05) { log.push([0, +pv.toFixed(3)]); }
        if (pv >= p0 - 1e-4) { ph = "hold"; tMin = 0; log = [[0, +pv.toFixed(3)]]; X.plotSet(0, log); } }
      else if (ph === "hold") { tMin += dt * 60 / 60 * 1.0 * 1; tMin = Math.min(30, tMin); pv = pAt(tMin) + X.noise(0.0008); plotT += dt; if (plotT > 0.4) { plotT = 0; log.push([+tMin.toFixed(2), +pv.toFixed(4)]); X.plotSet(0, log); }
        if (defect) { dropT += dt; if (dropT > 0.45) { dropT = 0; const d = DR.find((q) => !q.on); if (d) { d.on = true; d.v = 0; d.m.visible = true; d.m.position.set(LP.position.x + 0.02, Y0 - R, 0.05); } } }
        if (tMin >= 30) { pv = pAt(30); log.push([30, +pv.toFixed(4)]); X.plotSet(0, log); finishTest(); } }
      for (const d of DR) if (d.on) { d.v += 9.8 * dt; d.m.position.y -= d.v * dt; if (d.m.position.y < 0.04) { d.on = false; d.m.visible = false; } }
      if (ph !== "idle") gP.set(pv);
      scrT += dt; if (scrT > 0.2) { scrT = 0; scr(); }
      if (Math.abs(eDisp - eTgt) > 1e-4) { eDisp += (eTgt - eDisp) * Math.min(1, dt * 2.5); placeExp(); }
    },
    read() {
      const j = JS(), od = OD(), e = expCalc(), S = steps();
      const r = [["Холболт", `${j.s} ${j.u}${od}`], ["Гүйцэтгэсэн алхам", `${Math.min(cur, S.length)} / ${S.length}${defect ? " (алдаатай)" : ""}`]];
      if (p.jt === "ppr") { const w = PPRW[od]; r.push(["DVS: халаах / шилжих / хөргөх", `${w[0]} с / ≤ ${w[1]} с / ${w[2]} мин`], ["Гагнах гүн", w[3], "мм"]); }
      if (p.jt === "st") { const t = THR[od]; r.push(["Эрэг", `${t[0]}, ${t[1]} TPI, l ≈ ${t[2]} мм`]); }
      r.push(["Сорилын даралт 1.5·p_аж", nf(pTest(), 2), "МПа"], ["Манометр", ph === "idle" ? "—" : nf(pv, 3), "МПа"], ["Барилтын хугацаа", ph === "hold" || ph === "done" ? nf(tMin, 1) : "—", "мин"], ["Уналт / зөвшөөрөгдөх", ph === "hold" || ph === "done" ? `${nf(p0 - pv, 3)} / ${allowDrop()}` : `— / ${allowDrop()}`, "МПа"],
        ["Тэлэлт ΔL (" + e.m[0] + ")", nf(e.dL, 1), "мм"], ["Уян мөр L_B / П-компенсатор A", `${nf(e.LB, 0)} / ${nf(e.A, 0)}`, "мм"]);
      return r;
    },
    busy: () => !!anim || ph === "ramp" || ph === "hold" || Math.abs(eDisp - eTgt) > 1e-3,
    dispose() { pipeM.dispose(); fitM.dispose(); },
    snap: () => ({ cur, defect, overheat, joined, ph, pv, tMin, p0, log: log.slice(-120), eTgt, seed }),
    load(s) { if (!s) return; resetJoint(); cur = clamp(s.cur | 0, 0, 6); defect = !!s.defect; overheat = !!s.overheat; joined = !!s.joined; ph = ["idle", "ramp", "hold", "done"].includes(s.ph) ? s.ph : "idle"; pv = fin(+s.pv); tMin = fin(+s.tMin); p0 = fin(+s.p0, pTest()); log = Array.isArray(s.log) ? s.log : []; eTgt = fin(+s.eTgt); seed = s.seed | 0 || 1;
      if (joined) { LP.position.x = p.jt === "ppr" ? 0.28 : 0.3; if (p.jt === "st") tapeM.visible = true; } if (cur > 1 && p.jt === "ppr") mark.visible = true; X.plotSet(0, log); if (ph !== "idle") X.chartCfg({ lines: [{ y: pTest(), n: `p_сорил = ${nf(pTest(), 2)} МПа`, c: "#2563eb" }, { y: +(pTest() - allowDrop()).toFixed(3), n: `зөвшөөрөгдөх уналт −${allowDrop()} МПа`, c: "#dc2626" }] }); gP.set(pv); stepLbl(); scr(); },
  };
  return I;
}

/* ======================= mat — хоолойн тэсрэлтийн сорил, урт хугацааны бат бэх ======================= */
// Полимер: lg t_f (ц) = a + b/T − k·lg σ (ISO 9080-ийн хялбаршуулсан нэг салаат хэлбэр), стандартын гидростатик сорилын шалгах цэгүүдийг хангахаар тохируулсан:
//   PE100 (ISO 4427-2): 20 °C 12.0 МПа ≥ 100 ц, 80 °C 5.4 МПа ≥ 165 ц, 80 °C 5.0 МПа ≥ 1000 ц; σ_LPL(20 °C, 50 ж) ≈ 10.5 МПа (MRS 10)
//   PE-X (ISO 15875-2): 20 °C 12.0 МПа ≥ 1 ц, 95 °C 4.8 / 4.7 / 4.6 / 4.4 МПа ≥ 1 / 22 / 165 / 1000 ц
//   PVC-U (ISO 1452-2): 20 °C 42 МПа ≥ 1 ц, 20 °C 35 МПа ≥ 100 ц, 60 °C 12.5 МПа ≥ 1000 ц; σ(20 °C, 50 ж) ≈ 25 МПа (MRS 25)
// PP-R — ISO 15874-2 лавлах муруй (2 салаа, яг томьёо)
const BMAT = {
  ppr: { n: "PP-R (ISO 15874)", s: "PP-R", D: 32, E: 800, c: "#5aa469", plast: 1, C: 1.5 },
  pe: { n: "PE100 (ISO 4427)", s: "PE100", D: 32, E: 1100, c: "#1f2937", plast: 1, a: -44.566, b: 28190, k: 45, C: 1.25 },
  pex: { n: "PE-X (ISO 15875)", s: "PE-X", D: 32, E: 600, c: "#e5e7eb", plast: 1, a: -81.41, b: 53979, k: 95, C: 1.5 },
  pvc: { n: "PVC-U (ISO 1452)", s: "PVC-U", D: 32, E: 3000, c: "#94a3b8", plast: 1, brit: 1, a: -43.86, b: 24811, k: 25, Tmax: 45, C: 2.5 },
  cu: { n: "Зэс R250 (EN 1057), 22×1.0", s: "Cu", D: 22, e: 1.0, su: 250, sy: 200, E: 110000, c: "#b87333" },
  st: { n: "Ган L235 (ГОСТ 3262), 26.8×2.8", s: "Ган", D: 26.8, e: 2.8, su: 360, sy: 235, E: 206000, c: "#8b949e" },
};
function lgTf(m, s, T) { const K = T + 273.15, ls = Math.log10(Math.max(0.01, s)), M = BMAT[m];
  if (m === "ppr") return Math.min(-55.725 - 9484.1 * ls / K + 25502.2 / K + 6.39 * ls, -19.98 + 9507 / K - 4.11 * ls);
  if (M.plast) return M.a + M.b / K - M.k * ls; return s >= M.su * (1 - 0.0006 * (T - 20)) ? -9 : 9; }
function sigAt(m, lgt, T) { let lo = -1, hi = 3; for (let i = 0; i < 46; i++) { const mid = (lo + hi) / 2; if (lgTf(m, 10 ** mid, T) > lgt) lo = mid; else hi = mid; } return 10 ** ((lo + hi) / 2); }
const LG50 = Math.log10(50 * 8760);

function MAT(X) {
  const p = X.p, YP = 1.3, LS = 5.0;
  const M = () => BMAT[p.mat] || BMAT.ppr, geo = () => { const m = M(); if (!m.plast) return { D: m.D, e: m.e, sdr: m.D / m.e }; const sdr = +p.sdr, e = +(m.D / sdr).toFixed(1); return { D: m.D, e, sdr }; };
  const hoop = (pp, g) => pp * (g.D - g.e) / (2 * g.e);
  const pBurstEst = (T, tsec = 65) => { const g = geo(), m = M(); const s = m.plast ? sigAt(p.mat, Math.log10(tsec / 3600), T) : m.su * (1 - 0.0006 * (T - 20)); return s * 2 * g.e / (g.D - g.e); };
  // Тогтмол налуутай (rate, МПа/с) сорилын Майнерын тэсрэх хугацаа, с (tick-тэй ижил загвар)
  const burstT = (rate, T) => { const g = geo(), m = M(), S = (g.D - g.e) / (2 * g.e);
    if (!m.plast) return m.su * (1 - 0.0006 * (T - 20)) / S / Math.max(1e-6, rate);
    let t = 0, D = 0; const h = 0.5; while (D < 1 && t < 900) { t += h; D += h / 3600 / 10 ** lgTf(p.mat, rate * t * S, T); } return t; };
  let predK = "", predV = 0; // read()/график кадр бүрд дахин тооцохгүй
  const pPred = () => { const k = `${p.mat}|${p.sdr}|${p.T}|${p.rate}`; if (k !== predK) { predK = k; predV = +p.rate * burstT(+p.rate, +p.T); } return predV; };
  const predT = () => pPred() / Math.max(1e-6, +p.rate);
  /* ---------- ванн, тавиур ---------- */
  const steelM = X.mat("#64748b", { m: 0.6, r: 0.4 }), darkM = X.mat("#1f2937", { m: 0.4, r: 0.5 });
  X.add(X.box(7.6, 0.3, 2.9, steelM), -0.3, 0, 0);
  const glassM = own(X, "#e0f2fe", { op: 0.16, r: 0.05 }); glassM.side = T.DoubleSide;
  const tank = X.add(X.box(7.2, 2.4, 2.6, glassM), -0.3, 0.3, 0); X.tag(tank, "Термостатлагдсан усан ванн (ISO 1167: «ус дотор ус»), поликарбонат хамгаалалт");
  for (const x of [-3.9, 3.3]) for (const z of [-1.3, 1.3]) X.add(X.box(0.08, 2.4, 0.08, steelM), x, 0.3, z);
  for (const z of [-1.3, 1.3]) X.add(X.box(7.28, 0.08, 0.08, steelM), -0.3, 2.66, z);
  const waterM = own(X, "#60a5fa", { op: 0.22, r: 0.1 }); const water = X.add(X.box(7.1, 2.05, 2.5, waterM), -0.3, 0.34, 0); X.tag(water, "Ванны ус — дээжийн температурыг ±1 °C-д барина");
  const coil = new T.Mesh(new T.TorusGeometry(0.28, 0.04, 8, 24), own(X, "#7f1d1d", { m: 0.5, r: 0.4, e: "#ff3b1f", ei: 0 })); X.add(coil, -3.4, 0.6, 0.6); coil.rotation.x = Math.PI / 2; X.tag(coil, "Цахилгаан халаагч (ванн)");
  { const th = X.cyl(0.03, 0.03, 1.9, "#e5e7eb", { m: 0.6 }); X.add(th, -3.45, 0.55, -0.8); X.tag(th, "Pt100 мэдрэгч"); }
  for (const x of [-1.8, 1.4]) { X.add(X.box(0.5, YP - 0.3 - 0.25, 0.6, steelM), x, 0.3, 0); }
  /* ---------- дээж (хэв гажих цилиндр) ---------- */
  const spM = own(X, "#5aa469", { r: 0.45 });
  let spGeo = null, sp = null, base = null, R0 = 0.25;
  const capM = X.mat("#475569", { m: 0.7, r: 0.3 });
  const capL = X.add(X.cyl(0.4, 0.4, 0.3, capM), 0, 0, 0), capR = X.add(X.cyl(0.4, 0.4, 0.3, capM), 0, 0, 0);
  capL.rotation.z = capR.rotation.z = Math.PI / 2; X.tag(capL, "Битүү таглаа (ISO 1167 A төрөл — тэнхлэгийн хүчийг хоолой даана)"); X.tag(capR, "Таглаа + даралтын шугамын холбоос");
  const crack = X.add(X.box(1, 0.02, 0.05, X.mat("#0b0f14")), 0, 0, 0); crack.visible = false;
  function buildSpec() {
    if (sp) { X.g.remove(sp); spGeo.dispose(); }
    const g = geo(); R0 = 0.16 + g.D / 1000 * 5.5; spGeo = new T.CylinderGeometry(R0, R0, LS, 36, 48, true); base = Float32Array.from(spGeo.attributes.position.array);
    sp = new T.Mesh(spGeo, spM); sp.rotation.z = Math.PI / 2; sp.castShadow = true; X.add(sp, -0.2, YP, 0); sp.rotation.z = Math.PI / 2; X.tag(sp, "Сорилын дээж (L ≥ 3D + 250 мм)");
    spM.color.copy(X.col(M().c)); spM.metalness = M().plast ? 0 : 0.75; spM.roughness = M().plast ? 0.45 : 0.3; spM.side = T.DoubleSide;
    capL.position.set(-0.2 - LS / 2 + 0.05, YP, 0); capR.position.set(-0.2 + LS / 2 + 0.25, YP, 0); capL.scale.set(R0 / 0.3, 1, R0 / 0.3); capR.scale.set(R0 / 0.3, 1, R0 / 0.3);
    for (const x of [-1.8, 1.4]) { /* тулгуурын өндөр R0-оос хамаарна */ }
    cradle.forEach((c, i) => { c.scale.y = (YP - R0 - 0.3) / (YP - 0.3 - 0.25); });
    crack.visible = false; lastE = -1; deform(0, 0);
  }
  const cradle = X.g.children.filter((o) => o.isMesh && Math.abs(o.position.y - 0.3) < 1e-6 && o.geometry.parameters && Math.abs(o.geometry.parameters.width - 0.5) < 1e-6);
  let lastE = -1;
  function deform(eu, eb) { // eu — жигд тойргийн суналт, eb — тэсрэх цэг дэх нэмэлт товойлт
    if (Math.abs(eu + eb - lastE) < 0.0015) return; lastE = eu + eb; const P = spGeo.attributes.position.array, xb = 0.35;
    for (let i = 0; i < P.length; i += 3) { const y = base[i + 1], k = 1 + eu + eb * Math.exp(-(((y - xb) / 0.55) ** 2)); P[i] = base[i] * k; P[i + 2] = base[i + 2] * k; }
    spGeo.attributes.position.needsUpdate = true; spGeo.computeVertexNormals();
  }
  pipeRun(X, X.g, [[-0.2 + LS / 2 + 0.25, YP, 0], [3.0, YP, 0], [3.0, 2.95, 0], [4.2, 2.95, 0], [4.2, 1.1, 0.35], [4.5, 1.1, 0.35]], 0.05, darkM);
  /* ---------- гидравлик блок ---------- */
  const unit = new T.Group(); X.add(unit, 5.55, 0, 0.1);
  unit.add(X.rbox(2.1, 1.4, 1.5, 0.08, "#1e3a8a", { m: 0.3 })); { const mo = X.cyl(0.3, 0.3, 0.9, "#334155", { m: 0.5 }); mo.rotation.z = Math.PI / 2; mo.position.set(0.45, 1.72, -0.3); unit.add(mo); const ac = X.cyl(0.18, 0.18, 1.0, "#111827", { m: 0.4 }); ac.position.set(-0.7, 1.4, -0.4); unit.add(ac); }
  X.tag(unit, "Гидравлик даралтын блок ≤ 100 МПа (сервохавхлага, даралтын мэдрэгч 0.1 %)");
  const gU = gauge(X, 0.36, { max: 16, unit: "МПа", title: "дээж", red: 14 }); X.add(gU.g, 6.05, 0.76, 0.86); X.tag(gU.g, "Даралтын манометр");
  const ctl = X.device({ w: 1.9, h: 1.05, d: 0.3, color: "#e2e8f0", screen: { w: 1.7, h: 0.72, y: 0.58, px: 360, bg: "#07131f" } }); X.add(ctl.g, 5.35, 1.4, 0.62); X.tag(ctl.g, "Сорилын удирдлага: даралтын налуу, хугацаа, σ");
  /* ---------- цацрах ус ---------- */
  const NS = 80, SD = dots(X, NS, 0.035, "#93c5fd", { ei: 0.3, op: 0.85 }); X.add(SD.im, 0, 0, 0); const SV = new Float32Array(NS * 6); let spT = -1;
  /* ---------- шошго ---------- */
  const lbS = X.label("", [-0.2, YP + 0.85, 0.4]), lbB = X.label("", [-3.2, 2.9, 0]);
  /* ---------- төлөв ---------- */
  let uiT = 0, run = false, burst = false, t = 0, pv = 0, Dm = 0, eps = 0, log = [[0, 0]], ltPts = [], seed = 1, scrK = "", plotT = 0, pb = 0, sb = 0, tb = 0, coilT = 0;
  const strain = (s) => { const m = M(), T0 = +p.T; if (m.plast) { const E = m.E * Math.max(0.25, 1 - 0.0085 * (T0 - 20)); return s / E + (m.brit ? 0.004 : 0.14) * Dm ** 4; } return s / m.E + (s > m.sy ? 0.18 * (s - m.sy) / (m.su - m.sy) : 0); };
  function newSpec() { run = false; burst = false; t = 0; pv = 0; Dm = 0; eps = 0; spT = -1; log = [[0, 0]]; X.act("run", { n: "Даралт өгөх (тэсрэх хүртэл)", on: false }); buildSpec(); for (let i = 0; i < NS; i++) SD.hide(i); SD.done(); gU.setMax(M().plast ? 16 : M().s === "Cu" ? 40 : 100, M().plast ? 14 : M().s === "Cu" ? 35 : 90); gU.set(0); replot(); labels(); }
  function autoRate() { let lo = Math.log(0.001), hi = Math.log(3); for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (burstT(Math.exp(m), +p.T) > 65) lo = m; else hi = m; } X.setParam("rate", clamp(+Math.exp((lo + hi) / 2).toFixed(3), 0.005, 2)); }
  function labels() { const g = geo(); setL(lbS, burst ? `ТЭСЭРСЭН: p = ${nf(pb, 2)} МПа, σ = ${nf(sb, 1)} МПа` : `${M().s} ${g.D}×${nf(g.e, 1)} (SDR ${nf(g.sdr, 1)}) · σ = ${nf(hoop(pv, g), 1)} МПа`); setL(lbB, `Ванн ${p.T} °C`); }
  function scr() { const g = geo(), L = [`p = ${nf(pv, 2)} МПа`, `σ = ${nf(hoop(pv, g), 1)} МПа`, `t = ${nf(t, 0)} с  ${burst ? "ТЭСЭРСЭН" : run ? "▲" : "■"}`, `T = ${p.T} °C`], k = L.join("|"); if (k !== scrK) { scrK = k; ctl.scr.set(L); } }
  function cfgChart() {
    if (p.chart === "lt") { const m = p.mat, Ts = [20, 60, 70, 95], cols = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626"];
      X.chartCfg({ x: "lg t, ц (t — эвдрэх хугацаа)", y: "Тойргийн хүчдэл σ, МПа", type: "line", logy: true, xr: [-1, 6], yr: null, series: Ts.map((T0, i) => ({ n: `${T0} °C`, c: cols[i] })).concat([{ n: "таны сорил", c: "#7c3aed" }]), lines: [{ x: +LG50.toFixed(3), n: "50 жил", c: "#64748b" }, { x: 0, n: "1 ц", c: "#94a3b8", row: 1 }] });
      Ts.forEach((T0, i) => { const pts = []; for (let lg = -1; lg <= 6.001; lg += 0.25) pts.push([+lg.toFixed(2), +sigAt(m, lg, T0).toFixed(3)]); X.plotSet(i, pts); }); X.plotSet(4, ltPts.filter((q) => q[3] === m).map((q) => [q[0], q[1]])); return; }
    const g = geo(), pe = pPred(), lines = [{ y: +pe.toFixed(2), n: `тооцоот тэсрэлт ≈ ${nf(pe, 2)} МПа (${nf(predT(), 0)} с)`, c: "#dc2626" }];
    if (M().plast) { const pn = 2 * sigAt(p.mat, LG50, 20) / M().C / (g.sdr - 1); lines.push({ y: +pn.toFixed(2), n: `PN (20 °C, 50 ж, C = ${M().C}) ${nf(pn, 2)} МПа`, c: "#16a34a" }); }
    X.chartCfg({ x: "Хугацаа t, с", y: "Даралт p, МПа", type: "line", logy: false, xr: null, yr: [0, +(pe * 1.25).toFixed(1)], series: [{ n: "даралт", c: "#2563eb" }], lines }); X.plotSet(0, log);
  }
  function replot() { cfgChart(); }
  function doBurst() { burst = true; run = false; const g = geo(); pb = pv; sb = hoop(pv, g); tb = t; X.act("run", { n: "Даралт өгөх (тэсрэх хүртэл)", on: false });
    crack.visible = true; const r1 = R0 * (1 + 2.2 * eps + 0.25); crack.scale.set(M().brit ? 1.6 : 0.9, 1, 1); crack.position.set(-0.2 - 0.35, YP + r1 * 0.98, 0); spT = 0; const r = rng(seed * 97 + 5);
    for (let i = 0; i < NS; i++) { const k = i * 6; SV[k] = -0.55 + (r() - 0.5) * (M().brit ? 1.4 : 0.7); SV[k + 1] = YP + r1; SV[k + 2] = (r() - 0.5) * 0.1; SV[k + 3] = (r() - 0.5) * 1.2; SV[k + 4] = 2 + r() * 3.2; SV[k + 5] = (r() - 0.5) * 0.9; }
    const mode = M().plast ? (M().brit ? "хэврэг (хагарал)" : "уян (товойж урагдсан)") : "уян (загасны ам хэлбэрийн урагдал)";
    X.row([M().s, `${g.D}×${nf(g.e, 1)}`, nf(g.sdr, 1), String(p.T), nf(pb, 2), nf(sb, 1), `${nf(tb, 0)} с, ${mode}`]); X.step(3); X.step(4);
    const pe = pPred();
    X.result(`Дээж <b>p = ${nf(pb, 2)} МПа</b>-д ${nf(tb, 0)} с-д тэсэрлээ (${mode}). Тойргийн хүчдэл σ = p(D − e)/(2e) = ${nf(pb, 2)}·(${g.D} − ${nf(g.e, 1)})/(2·${nf(g.e, 1)}) = <b>${nf(sb, 1)} МПа</b> (Барлоу pD/2e: ${nf(pb * g.D / (2 * g.e), 1)} МПа). Майнерын дүрмээр (налуу ${nf(+p.rate, 3)} МПа/с) урьдчилсан тооцоо ≈ ${nf(pe, 2)} МПа. ${tb < 60 ? "ASTM D1599: тэсрэлт 60–70 с-д болох ёстой — налууг бууруул." : tb > 70 ? "ASTM D1599: 60–70 с-ээс удаан — налууг нэмэгдүүл." : "Хугацаа 60–70 с (ASTM D1599) ✓."}${M().Tmax && p.T > M().Tmax ? " PVC-U-г 45 °C-аас дээш хэрэглэдэггүй!" : ""}`);
    if (p.chart !== "pt") { X.setParam("chart", "pt"); cfgChart(); }
  }
  const ft = (h) => h < 1 / 60 ? nf(h * 3600, 0) + " с" : h < 1 ? nf(h * 60, 1) + " мин" : nf(h, h < 10 ? 1 : 0) + " ц";
  function ltTest() {
    const g = geo(), s = +p.sig, T0 = +p.T, r = rng(seed++ * 131 + Math.round(s * 10) + T0); const lg = lgTf(p.mat, s, T0) + 0.22 * gss(r), ro = lg > 5.0, lgS = Math.min(lg, 5.0);
    ltPts.push([+lgS.toFixed(3), s, T0, p.mat, ro]); if (ltPts.length > 40) ltPts.shift();
    X.row([M().s, `${g.D}×${nf(g.e, 1)}`, nf(g.sdr, 1), String(T0), nf(s * 2 * g.e / (g.D - g.e), 2), nf(s, 1), ro ? "> 100 000 ц (зогсоосон)" : `эвдэрсэн ${ft(10 ** lg)}`]); X.step(5);
    if (p.chart !== "lt") X.setParam("chart", "lt"); cfgChart();
    X.note(ro ? `${s} МПа, ${T0} °C: 100 000 ц-т эвдрээгүй` : `${s} МПа, ${T0} °C: ${ft(10 ** lg)}-т эвдэрлээ (лавлах муруй ${ft(10 ** lgTf(p.mat, s, T0))})`);
  }
  function pnTable() {
    const g = geo(); if (!M().plast) { X.note("Зөвшөөрөгдөх даралтын хүснэгт — полимер хоолойд (ISO 9080 муруй). Металлд σ_зөвш = σ_y/1.5 ашиглана."); const sa = M().sy / 1.5, pa = 2 * g.e * sa / g.D; X.row([M().s, `${g.D}×${nf(g.e, 1)}`, nf(g.sdr, 1), "20", "—", nf(sa, 0), `p_зөвш = ${nf(pa, 1)} МПа (σ_y/1.5)`]); return; }
    const out = [20, 60, 70].map((T0) => { const s = sigAt(p.mat, LG50, T0), ss = s / M().C, pa = 2 * ss / (g.sdr - 1); X.row([M().s, `${g.D}×${nf(g.e, 1)}`, nf(g.sdr, 1), String(T0), "—", nf(s, 2), `50 жил: σ_s = ${nf(ss, 2)} → p_зөвш = ${nf(pa, 2)} МПа (${nf(pa * 10, 1)} бар)`]); return [T0, s, pa]; });
    X.step(6); X.result(`${M().s} ${g.D}×${nf(g.e, 1)} (SDR ${nf(g.sdr, 1)}, S = ${nf((g.sdr - 1) / 2, 2)}), 50 жилийн ашиглалт, C = ${M().C}: ` + out.map(([T0, s, pa]) => `<b>${T0} °C — ${nf(pa * 10, 1)} бар</b> (σ<sub>LT</sub> = ${nf(s, 2)} МПа)`).join(", ") + `. Температур өсөхөд урт хугацааны бат бэх огцом буурдаг тул халуун усанд SDR 6 (PN20) эсвэл PP-RCT/шилэн утастай хоолой сонгоно. p = 2σ<sub>s</sub>/(SDR − 1).`);
  }
  function compare() {
    const T0 = +p.T, keep = p.mat, ks = Object.keys(BMAT);
    for (const k of ks) { p.mat = k; const m = M(), g = geo(), pb2 = pBurstEst(T0), pa = m.plast ? 2 * sigAt(k, LG50, T0) / m.C / (g.sdr - 1) : 2 * g.e * (m.sy / 1.5) / g.D;
      X.row([m.s, `${g.D}×${nf(g.e, 1)}`, nf(g.sdr, 1), String(T0), nf(pb2, 1), nf(pb2 * (g.D - g.e) / (2 * g.e), 1), `p_зөвш ≈ ${nf(pa, 2)} МПа${m.Tmax && T0 > m.Tmax ? " · T хэтэрсэн!" : ""}`]); }
    p.mat = keep; X.step(6); X.note(`${T0} °C-д 6 материалын тэсрэх ба зөвшөөрөгдөх даралтыг хүснэгтэд нэмэв`);
  }
  const I = {
    title: "Хоолойн бат бэх: тэсрэлтийн сорил, тойргийн хүчдэл, урт хугацааны бат бэх",
    goal: "Хоолойн дээжийг термостатлагдсан усан ваннд тогтмол налуугаар <b>тэсрэх хүртэл</b> даралтжуулж, тойргийн хүчдэл <b>σ = p(D − e)/(2e)</b>, SDR-ийн нөлөөг судална; PP-R-ийн <b>урт хугацааны лавлах муруй</b>-гаар 20/60/70 °C-д 50 жилийн зөвшөөрөгдөх даралтыг тооцож, материалуудыг харьцуулна.",
    kit: ["Гидравлик даралтын блок ≤ 100 МПа, даралтын мэдрэгч (0.1 %), удирдлага, манометр", "Термостатлагдсан усан ванн 20–95 °C ±1 °C (ISO 1167), Pt100", "Дээж: PP-R, PE100, PE-X, PVC-U Ø32 (SDR 6–17); зэс 22×1.0; ган 26.8×2.8; битүү таглаа (A төрөл)", "Микрометр, хананы зузаан хэмжигч; хамгаалалтын поликарбонат таг"],
    theory: `<p><b>Тойргийн хүчдэл</b> (нимгэн хана, ISO): σ = p·(D − e)/(2e); Барлоу (гадна диаметрээр): σ = pD/(2e). <b>SDR</b> = D/e, S = (SDR − 1)/2 ⇒ σ = p·S, эсвэл p = 2σ/(SDR − 1). Тэнхлэгийн хүчдэл (битүү таглаа) нь тойргийнхоос 2 дахин бага.</p>
<p><b>Богино хугацааны тэсрэлт</b> (ASTM D1599): тогтмол налуугаар 60–70 с-д тэсрэх ёстой. Полимер нь <b>вязкоуян</b> — бат бэх нь ачааллын хугацаа ба температураас хамаарна; загварт Майнерын дүрэм: Σ dt/t<sub>f</sub>(σ, T) = 1.</p>
<p><b>Урт хугацааны лавлах муруй</b> (ISO 9080, ISO 15874-2, PP-R): lg t = −55.725 − 9484.1·lg σ/T + 25502.2/T + 6.39·lg σ (уян салаа) ба lg t = −19.98 + 9507/T − 4.11·lg σ (хэврэг салаа); t — ц, T — К, σ — МПа. 20 °C-д 50 жилийн бат бэх ≈ 9.7 МПа (MRS 8), 70 °C-д ≈ 3.2 МПа. PE100, PE-X, PVC-U-д lg t = a + b/T − k·lg σ хялбаршуулсан муруйг стандартын гидростатик сорилын шалгах цэгүүдээр (ISO 4427-2, 15875-2, 1452-2) тохируулав.</p>
<p><b>Зөвшөөрөгдөх даралт</b>: σ<sub>s</sub> = σ<sub>LT</sub>/C (C — үйлчилгээний коэффициент: PP-R 1.5 (DIN 8077), PE100 1.25 (ISO 12162), PE-X 1.5, PVC-U 2.5 (ISO 1452, d ≤ 90 мм)), p = 2σ<sub>s</sub>/(SDR − 1). Жишээ: PP-R SDR 6 — 20 °C: ≈ 25.9 бар, 60 °C: ≈ 13 бар, 70 °C: ≈ 8.6 бар. Металлд σ<sub>зөвш</sub> ≈ σ<sub>y</sub>/1.5, температурын нөлөө бага.</p>`,
    safety: "Тэсрэлтийн сорилыг зөвхөн ус дүүргэсэн (агааргүй) дээжээр, хаалттай хамгаалалтын тагтай ванн дотор хийнэ — шахагдсан агаар тэсрэх энергийг олон зуу дахин нэмэгдүүлнэ. Даралттай үед таглаа, холбоосыг чангалахгүй. Халуун ванн (95 °C) — түлэгдэх аюул, хамгаалалтын бээлий. Ган дээжийн сорил 80+ МПа — тусгай хамгаалалт.",
    steps: ["Материал, SDR, ваннын температурыг сонгож дээжийг суулга", "Тэсрэх даралтыг тооцоолж налууг 60–70 с-д тохируул", "Даралт өгч p–t муруйг бүртгэ (товойлт ажигла)", "Тэсрэх даралт, σ-г тооцож эвдрэлийн хэлбэрийг тодорхойл", "Өөр SDR, температураар давтаж харьцуул", "Урт хугацааны сорилын цэгүүдийг лавлах муруйтай харьцуул", "20/60/70 °C-ийн зөвшөөрөгдөх даралт, материалын харьцуулалт хий"],
    params: [
      { k: "mat", n: "Хоолойн материал", opts: Object.keys(BMAT).map((k) => [k, BMAT[k].n]), v: "ppr" },
      { k: "sdr", n: "SDR (полимер хоолой, D = 32 мм)", opts: [["6", "SDR 6 (S 2.5)"], ["7.4", "SDR 7.4 (S 3.2)"], ["11", "SDR 11 (S 5)"], ["17", "SDR 17 (S 8)"]], v: "6" },
      { k: "T", n: "Ваннын температур", u: "°C", min: 20, max: 95, step: 5, v: 20 },
      { k: "rate", n: "Даралт өсгөх налуу", u: "МПа/с", min: 0.005, max: 2, step: 0.001, v: 0.12 },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["1", "×1"], ["4", "×4"], ["10", "×10"]], v: "4" },
      { k: "sig", n: "Урт хугацааны сорилын хүчдэл σ", u: "МПа", min: 2, max: 16, step: 0.1, v: 5 },
      { k: "chart", n: "График", opts: [["pt", "Даралт — хугацаа (тэсрэлт)"], ["lt", "σ — эвдрэх хугацаа (лавлах муруй)"]], v: "pt" },
    ],
    actions: [{ k: "run", n: "Даралт өгөх (тэсрэх хүртэл)", icon: "play", pri: true }, { k: "new", n: "Шинэ дээж суулгах", icon: "reset" }, { k: "lt", n: "Урт хугацааны сорил (ISO 1167)", icon: "timer" }, { k: "pn", n: "Зөвшөөрөгдөх даралт 20/60/70 °C", icon: "board" }, { k: "cmp", n: "Материал харьцуулах", icon: "shuffle" }],
    chart: { x: "Хугацаа t, с", y: "Даралт p, МПа", type: "line", series: [{ n: "даралт", c: "#2563eb" }] },
    cols: ["Материал", "D×e, мм", "SDR", "T, °C", "p, МПа", "σ, МПа", "Үр дүн"],
    view: { pos: [0.8, 6.6, 12.6], target: [0.4, 1.3, -0.2] },
    reset() { X.clearRows(); X.result(null); ltPts = []; seed = 1; autoRate(); newSpec(); scr(); },
    onParam(k) {
      if (k === "chart") { cfgChart(); return; }
      if (k === "spd") return;
      if (k === "sig") { X.step(5); return; }
      if (k === "rate") { X.step(1); if (!run) cfgChart(); return; }
      if (k === "mat" && M().Tmax && p.T > M().Tmax) X.note(`${M().s} нь ${M().Tmax} °C-аас дээш хэрэглэгдэхгүй`, true);
      if (k === "sdr" && !M().plast) X.note("Металл хоолойн хана тогтмол — SDR зөвхөн полимерт хамаарна");
      if (run || burst || pv > 0) X.note("Шинэ нөхцөл — шинэ дээж суулгав");
      autoRate(); newSpec(); X.step(0); scr();
    },
    onAction(k) {
      if (k === "run") { if (burst) { X.note("Дээж тэсэрсэн — «Шинэ дээж суулгах»", true); return; } run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Даралт өгөх (үргэлжлүүлэх)", on: run }); if (run) { X.step(2); if (p.chart !== "pt") { X.setParam("chart", "pt"); cfgChart(); } } return; }
      if (k === "new") { newSpec(); scr(); return; }
      if (k === "lt") { ltTest(); return; }
      if (k === "pn") { pnTable(); return; }
      if (k === "cmp") { compare(); return; }
    },
    tick(dt, tt) {
      const sp = +p.spd || 1, h = Math.min(dt, 0.1) * sp;
      if (run && !burst) { t += h; pv += +p.rate * h; const g = geo(), s = hoop(pv, g); if (M().plast) Dm += h / 3600 / 10 ** lgTf(p.mat, s, +p.T); else if (s >= M().su * (1 - 0.0006 * (p.T - 20))) Dm = 1;
        eps = strain(s); plotT += h; if (plotT > Math.max(0.5, t / 120)) { plotT = 0; log.push([+t.toFixed(1), +pv.toFixed(3)]); if (p.chart === "pt") X.plotSet(0, log); }
        if (Dm >= 1) { log.push([+t.toFixed(1), +pv.toFixed(3)]); doBurst(); log.push([+(t + 0.4).toFixed(1), 0]); if (p.chart === "pt") X.plotSet(0, log); } }
      if (burst && pv > 0) { pv = Math.max(0, pv - dt * 30); }
      deform(eps * 2.2, burst ? 0.25 + (M().plast && !M().brit ? 0.1 : 0) : M().plast && !M().brit ? 1.6 * eps * Dm ** 3 : 0);
      if (spT >= 0) { spT += dt; const on = spT < 2.2; for (let i = 0; i < NS; i++) { const k = i * 6; if (!on) { SD.hide(i); continue; } SV[k + 4] -= 9.8 * dt; SV[k] += SV[k + 3] * dt; SV[k + 1] += SV[k + 4] * dt; SV[k + 2] += SV[k + 5] * dt; if (SV[k + 1] < 0.4) { SV[k + 1] = 0.4; SV[k + 4] = 0; SV[k + 3] = SV[k + 5] = 0; } SD.put(i, SV[k], SV[k + 1], SV[k + 2]); } SD.done(); if (!on) spT = -1; }
      const hot = (+p.T - 20) / 75; coilT += dt; coil.material.emissiveIntensity = hot > 0 ? 0.4 + 0.5 * hot + 0.15 * Math.sin(coilT * 3) : 0; waterM.color.copy(X.col(hot > 0.5 ? "#7dd3fc" : "#60a5fa"));
      gU.set(pv); uiT += dt; if (uiT > 0.15) { uiT = 0; scr(); labels(); }
    },
    read() {
      const g = geo(), s = hoop(pv, g), m = M();
      const r = [["Дээж", `${m.s} ${g.D}×${nf(g.e, 1)} мм, SDR ${nf(g.sdr, 1)}, S = ${nf((g.sdr - 1) / 2, 2)}`], ["Даралт p", nf(pv, 2), "МПа"], ["Тойргийн хүчдэл σ = p(D−e)/2e", nf(s, 2), "МПа"], ["Барлоу σ = pD/2e", nf(pv * g.D / (2 * g.e), 2), "МПа"],
        ["Тойргийн суналт ε", nf(eps * 100, 2), "%"], ["Хугацаа t", nf(t, 0), "с"], ["Гэмтлийн хуримтлал (Майнер) D", m.plast ? nf(Dm, 3) : s >= m.sy ? "урсалтын бүс" : "уян бүс"], ["Тооцоот тэсрэх даралт (энэ налуугаар)", `${nf(pPred(), 2)} (${nf(predT(), 0)} с)`, "МПа"], ["Богино хугацааны бат бэх (1 мин)", nf(pBurstEst(+p.T, 60), 2), "МПа"]];
      if (m.plast) r.push(["50 жилийн бат бэх σ_LT (" + p.T + " °C)", nf(sigAt(p.mat, LG50, +p.T), 2), "МПа"], ["Зөвшөөрөгдөх даралт (C = " + m.C + ")", nf(2 * sigAt(p.mat, LG50, +p.T) / m.C / (g.sdr - 1) * 10, 1), "бар"]);
      if (burst) r.push(["Тэсэрсэн", `p = ${nf(pb, 2)} МПа, σ = ${nf(sb, 1)} МПа, t = ${nf(tb, 0)} с`]);
      return r;
    },
    busy: () => run || spT >= 0 || (burst && pv > 0),
    dispose() { spGeo?.dispose(); },
    snap: () => ({ run, burst, t, pv, Dm, eps, log: log.slice(-200), lt: ltPts, pb, sb, tb, seed }),
    load(s) { if (!s) return; newSpec(); run = !!s.run; burst = !!s.burst; t = fin(+s.t); pv = fin(+s.pv); Dm = fin(+s.Dm); eps = fin(+s.eps); log = Array.isArray(s.log) ? s.log : [[0, 0]]; ltPts = Array.isArray(s.lt) ? s.lt : []; pb = fin(+s.pb); sb = fin(+s.sb); tb = fin(+s.tb); seed = s.seed | 0 || 1;
      if (burst) { crack.visible = true; const r1 = R0 * (1 + 2.2 * eps + 0.25); crack.position.set(-0.55, YP + r1 * 0.98, 0); } X.act("run", { n: run ? "Түр зогсоох" : "Даралт өгөх (тэсрэх хүртэл)", on: run }); cfgChart(); scr(); labels(); },
  };
  return I;
}

/* ======================= fix — хавхлага, холигч ======================= */
const VT = {
  ball: { n: "Бөмбөлөгт хавхлага (бүрэн нүхтэй)", s: "бөмбөлөгт", kv: 32, ch: "ball", man: 1, c: "#c9a227" },
  gate: { n: "Шибер (шаантаг хаалт)", s: "шибер", kv: 30, ch: "quick", man: 1, c: "#475569" },
  globe: { n: "Вентиль (тохируулагч, суудалтай)", s: "вентиль", kv: 6.3, ch: "plug", man: 1, c: "#c9a227" },
  bfly: { n: "Эрвээхэй хавхлага (wafer)", s: "эрвээхэй", kv: 18, ch: "bfly", man: 1, c: "#334155" },
  swing: { n: "Буцахгүй хавхлага — хаалттай (swing)", s: "swing check", kv: 14, chk: 1, dpc: 0.5, dpf: 8, c: "#475569" },
  spring: { n: "Буцахгүй хавхлага — пүршит", s: "пүршит check", kv: 8, chk: 1, dpc: 2.5, dpf: 20, c: "#c9a227" },
  prv: { n: "Даралт бууруулагч (PRV, шууд үйлчлэлт)", s: "PRV", kv: 4, prv: 1, c: "#c9a227" },
  tmv: { n: "Термостат холигч (TMV)", s: "TMV", kv: 2.5, tmv: 1, c: "#cbd5e1" },
};
const VTASK = [
  ["Насосны сорох талд засварын үед DN50 шугамыг бүрэн, хурдан хаах (эсэргүүцэл бага)", ["ball", "bfly"]],
  ["Радиаторын хэлхээний урсгалыг нарийн тохируулах (DN15)", ["globe"]],
  ["Өргөлтийн насос зогсоход буцах урсгал ба гидравлик цохилтоос хамгаалах (босоо шугам)", ["spring"]],
  ["Хотын шугамын 0.8 МПа даралтаас айлын сүлжээг 0.3 МПа-д хамгаалах", ["prv"]],
  ["Шүршүүрийн усыг 41 °C-д барьж, хүйтэн ус тасрахад түлэгдэхээс хамгаалах", ["tmv"]],
  ["DN200 галын магистралыг хэсэглэн хаах (суурилуулах зай бага, хөнгөн)", ["bfly"]],
  ["Хэвтээ DN100 оролтын шугамд урсгал буцахаас сэргийлэх (бага эсэргүүцэл)", ["swing", "spring"]],
  ["Ховор ашиглагдах подвалын DN80 магистралыг бүрэн нээлттэй, тохируулахгүй хаалт", ["gate", "ball"]],
];
function springGeo(r, turns, tr) { const pts = [], n = turns * 14; for (let i = 0; i <= n; i++) { const a = i / n * turns * TAU; pts.push(new T.Vector3(Math.cos(a) * r, i / n, Math.sin(a) * r)); } return new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, tr, 6, false); }

function FIX(X) {
  const p = X.p, YV = 1.7, RP = 0.3;
  const V = () => VT[p.vt] || VT.ball, Kvs = () => V().kv * (p.dn / 20) ** 2;
  /* ---------- стенд ---------- */
  const steelM = X.mat("#94a3b8", { m: 0.7, r: 0.3 }), darkM = X.mat("#1f2937", { m: 0.4, r: 0.5 }), chrome = X.mat("#e2e8f0", { m: 0.9, r: 0.18 }), rubber = X.mat("#111827", { r: 0.8 }), redM = X.mat("#dc2626", { r: 0.4 }), blueM2 = X.mat("#2563eb", { r: 0.4 }), ptfe = X.mat("#f8fafc", { r: 0.6 });
  const pipeM = X.mat("#9aa5b1", { m: 0.6, r: 0.35 });
  for (const x of [-4.6, 4.6]) { X.add(X.box(0.5, YV - RP, 0.5, darkM), x, 0, 0); }
  const pin = X.add(X.cyl(RP, RP, 1, pipeM), 0, 0, 0), pout = X.add(X.cyl(RP, RP, 1, pipeM), 0, 0, 0); seg(pin, -6.4, YV, 0, -1.15, YV, 0); seg(pout, 1.15, YV, 0, 6.4, YV, 0);
  X.tag(pin, "Оролтын хоолой (тогтмол даралтын сав → хавхлага)"); X.tag(pout, "Гаралтын хоолой (цахилгаан соронзон зарцуулга хэмжигч)");
  const gp1 = gauge(X, 0.3, { max: 1.0, unit: "МПа", title: "p₁", red: 0.9 }); X.add(gp1.g, -2.4, YV + RP + 0.6, 0.0); X.tag(gp1.g, "p₁ — хавхлагын өмнөх даралт");
  const gp2 = gauge(X, 0.3, { max: 1.0, unit: "МПа", title: "p₂", red: 0.9 }); X.add(gp2.g, 2.4, YV + RP + 0.6, 0.0); X.tag(gp2.g, "p₂ — хавхлагын дараах даралт");
  const fm = X.add(X.cyl(RP * 1.3, RP * 1.3, 0.9, "#0f766e", { m: 0.3 }), 0, 0, 0); seg(fm, 3.6, YV, 0, 4.5, YV, 0); X.tag(fm, "Цахилгаан соронзон зарцуулга хэмжигч (±0.5 %)");
  const fmd = X.device({ w: 1.1, h: 0.75, d: 0.3, color: "#e2e8f0", screen: { w: 0.95, h: 0.5, y: 0.45, px: 260 } }); X.add(fmd.g, 4.05, YV + RP * 1.3, 0); X.tag(fmd.g, "Зарцуулгын дэлгэц");
  const hotIn = new T.Group(); X.add(hotIn, 0, 0, 0); { const hp = X.cyl(0.2, 0.2, 1, redM); hotIn.add(hp); seg(hp, -0.25, 0, 0.0, -0.25, YV - 0.45, 0); X.tag(hp, "Халуун усны оролт (T_h)"); }
  const mon = X.monitor({ w: 4.0, h: 2.4 }); X.add(mon.g, -3.7, 0, -2.5, 0.2); X.tag(mon.g, "Хавхлагын шинжийн дэлгэц");
  /* ---------- хавхлага (огтлол) ---------- */
  const vg = new T.Group(); X.add(vg, 0, YV, 0);
  const bodyM = own(X, "#c9a227", { m: 0.7, r: 0.32 }); bodyM.side = T.DoubleSide; bodyM.userData.shared = true;
  const cutM = own(X, "#f59e0b", { r: 0.6 }); cutM.side = T.DoubleSide; cutM.userData.shared = true;
  const parts = {};
  const half = (geo) => new T.Mesh(geo, bodyM);
  const hcx = (r, x0, x1) => { const m = half(new T.CylinderGeometry(r, r, x1 - x0, 28, 1, true, Math.PI / 2, Math.PI)); m.rotation.z = Math.PI / 2; m.position.x = (x0 + x1) / 2; vg.add(m); return m; };
  const hcy = (r, y0, y1, x = 0) => { const m = half(new T.CylinderGeometry(r, r, y1 - y0, 28, 1, true, Math.PI / 2, Math.PI)); m.position.set(x, (y0 + y1) / 2, 0); vg.add(m); return m; };
  const hsph = (r) => { const m = half(new T.SphereGeometry(r, 28, 18, Math.PI, Math.PI)); vg.add(m); return m; };
  const ring = (r, tr, x, y, axis, m) => { const t = new T.Mesh(new T.TorusGeometry(r, tr, 8, 28), m); if (axis === "x") t.rotation.y = Math.PI / 2; else if (axis === "y") t.rotation.x = Math.PI / 2; t.position.set(x, y, 0); vg.add(t); return t; };
  const add = (m, x, y, z) => { vg.add(m); m.position.set(x, y, z); return m; };
  function build() {
    clearG(vg); for (const k in parts) delete parts[k]; const t = p.vt; bodyM.color.copy(X.col(V().c)); bodyM.metalness = V().c === "#334155" || V().c === "#475569" ? 0.4 : 0.75;
    hotIn.visible = t === "tmv";
    if (t === "ball") { hsph(0.78); hcx(0.42, -1.15, -0.55); hcx(0.42, 0.55, 1.15); ring(0.36, 0.05, -0.5, 0, "x", ptfe); ring(0.36, 0.05, 0.5, 0, "x", ptfe);
      const bg = new T.Group(); vg.add(bg); bg.add(X.sphere(0.55, chrome, { seg: 28 })); for (const s of [-1, 1]) { const d = new T.Mesh(new T.CircleGeometry(0.29, 24), rubber); d.position.x = s * 0.552; d.rotation.y = s * Math.PI / 2; bg.add(d); }
      const st = X.cyl(0.07, 0.07, 0.75, steelM); st.position.y = 0.5; bg.add(st); const lv = X.box(1.3, 0.08, 0.16, "#dc2626"); lv.position.set(0.55, 1.25, 0); bg.add(lv); parts.rot = bg; X.tag(bg, "Бөмбөлөг (хромжуулсан гууль), PTFE суудал; 90° эргүүлэхэд бүрэн хаагдана"); }
    else if (t === "gate") { hcx(0.5, -1.15, 1.15); hcy(0.46, 0.2, 1.8); hcy(0.3, 1.8, 2.05);
      const w = new T.Group(); vg.add(w); const wd = X.box(0.18, 0.95, 0.7, steelM); wd.position.y = -0.47; w.add(wd); const st = X.cyl(0.05, 0.05, 1.9, chrome); st.position.y = 0.45; w.add(st); const hw = new T.Mesh(new T.TorusGeometry(0.42, 0.05, 8, 28), redM); hw.rotation.x = Math.PI / 2; hw.position.y = 2.3; w.add(hw); parts.lin = w; parts.hw = hw; X.tag(w, "Шаантаг хаалт + өргөгдөх иш, гар дугуй"); }
    else if (t === "globe") { hcx(0.55, -1.15, 1.15); hcy(0.44, 0.3, 1.5); const pl = new T.Mesh(new T.RingGeometry(0.27, 0.54, 28, 1, 0, Math.PI), cutM); pl.rotation.x = -Math.PI / 2; add(pl, 0, 0, 0); ring(0.27, 0.035, 0, 0, "y", chrome);
      const wb = new T.Mesh(new T.PlaneGeometry(0.06, 0.55), cutM); add(wb, -0.27, -0.27, -0.01); const wt = new T.Mesh(new T.PlaneGeometry(0.06, 0.5), cutM); add(wt, 0.27, 0.25, -0.01);
      const w = new T.Group(); vg.add(w); const pg = X.cyl(p.plug === "eq" ? 0.12 : 0.26, 0.26, 0.2, steelM); pg.position.y = -0.02; w.add(pg); const st = X.cyl(0.045, 0.045, 1.8, chrome); st.position.y = 0.15; w.add(st); const hw = new T.Mesh(new T.TorusGeometry(0.36, 0.05, 8, 28), redM); hw.rotation.x = Math.PI / 2; hw.position.y = 1.95; w.add(hw);
      parts.lin = w; parts.hw = hw; X.tag(w, `Тохируулагч таваг (${p.plug === "eq" ? "тэнцүү хувийн профиль" : "шугаман профиль"}) — суудлын дээгүүр өргөгдөнө`); }
    else if (t === "bfly") { hcx(0.62, -0.25, 0.25); hcx(0.82, -0.34, -0.25); hcx(0.82, 0.25, 0.34); hcy(0.16, 0.62, 1.1);
      const dg = new T.Group(); vg.add(dg); const d = X.cyl(0.44, 0.44, 0.06, steelM, { seg: 28 }); d.rotation.z = Math.PI / 2; d.position.x = 0.03; dg.add(d); const sh = X.cyl(0.04, 0.04, 2.0, chrome); sh.position.y = -0.62; dg.add(sh); const lv = X.box(0.9, 0.07, 0.14, "#2563eb"); lv.position.set(0.4, 1.3, 0); dg.add(lv); parts.rot = dg; X.tag(dg, "Эрвээхэй таваг (0–90°), EPDM доторлогоо"); ring(0.44, 0.03, 0, 0, "x", rubber); }
    else if (t === "swing") { hcx(0.55, -1.15, 1.15); hcy(0.4, 0.45, 0.95); ring(0.34, 0.04, -0.28, 0, "x", chrome);
      const fg = new T.Group(); fg.position.set(-0.24, 0.42, 0); vg.add(fg); const d = X.cyl(0.36, 0.36, 0.07, steelM, { seg: 26 }); d.rotation.z = Math.PI / 2; d.position.set(0.05, -0.42, 0); fg.add(d); const arm = X.box(0.05, 0.42, 0.08, darkM); arm.position.set(0.02, -0.42, 0); fg.add(arm); parts.flap = fg; X.tag(fg, "Хаалт (flap) — урсгалын хүчээр нээгдэж, урвуу урсгалд суудалдаа дарагдана"); }
    else if (t === "spring") { hcx(0.46, -1.15, 1.15); ring(0.3, 0.035, -0.32, 0, "x", chrome); const gd = X.box(0.05, 0.8, 0.05, darkM); add(gd, 0.55, -0.4, 0);
      const pp = X.cyl(0.32, 0.32, 0.06, steelM, { seg: 26 }); pp.rotation.z = Math.PI / 2; add(pp, -0.24, 0, 0); const sp = new T.Mesh(springGeo(0.13, 6, 0.018), chrome); sp.rotation.z = -Math.PI / 2; add(sp, -0.24, 0, 0); parts.pop = pp; parts.spr = sp; X.tag(pp, "Пүршит таваг (poppet) — нээх даралт Δp ≈ 2.5 кПа"); }
    else if (t === "prv") { hcx(0.5, -1.15, 1.15); hcy(0.62, 0.42, 0.55); hcy(0.36, 0.55, 1.75); hcy(0.12, 1.75, 2.0); const pl = new T.Mesh(new T.RingGeometry(0.2, 0.48, 28, 1, 0, Math.PI), cutM); pl.rotation.x = -Math.PI / 2; add(pl, 0, -0.05, 0); ring(0.2, 0.03, 0, -0.05, "y", chrome);
      const w = new T.Group(); vg.add(w); const dph = X.cyl(0.58, 0.58, 0.03, rubber, { seg: 28 }); dph.position.y = 0.47; w.add(dph); const st = X.cyl(0.035, 0.035, 0.6, chrome); st.position.y = -0.13; w.add(st); const pg = X.cyl(0.2, 0.17, 0.1, steelM); pg.position.y = -0.22; w.add(pg);
      const sp = new T.Mesh(springGeo(0.22, 7, 0.025), X.mat("#0f766e", { m: 0.5, r: 0.4 })); sp.position.y = 0.5; vg.add(sp); const scw = X.cyl(0.06, 0.06, 0.4, chrome); add(scw, 0, 1.85, 0);
      parts.lin = w; parts.spr = sp; X.tag(w, "Мембран + таваг: p₂ ихсэхэд мембран дээш түлхэгдэж таваг хаагдана"); X.tag(sp, "Тохируулах пүрш (p₂-ийг тохируулна)"); }
    else { hcx(0.48, -1.15, 1.15); hcy(0.3, -0.45, -0.25, -0.25); hcy(0.34, 0.45, 0.85); ring(0.26, 0.03, -0.45, 0, "x", X.mat("#3b82f6")); ring(0.26, 0.03, 0.05, 0, "x", X.mat("#ef4444"));
      const w = new T.Group(); vg.add(w); const sh = X.cyl(0.3, 0.3, 0.18, chrome, { seg: 24 }); sh.rotation.z = Math.PI / 2; sh.position.x = 0.09; w.add(sh); const wx = X.cyl(0.11, 0.11, 0.7, X.mat("#b45309", { m: 0.3 })); wx.rotation.z = Math.PI / 2; wx.position.x = 0.62; w.add(wx);
      const kn = X.cyl(0.3, 0.3, 0.25, "#f8fafc"); add(kn, 0, 0.85, 0); const kr = X.cyl(0.31, 0.31, 0.05, "#dc2626"); add(kr, 0, 0.97, 0); parts.lin = w; X.tag(w, "Холих бүлүүр + лав (парафин) мэдрэмтгий элемент: T өсөхөд тэлж халуун талыг хаана"); X.tag(kn, "Температур тохируулах бариул (хязгаарлагчтай)"); }
    vg.traverse((m) => { if (m.isMesh && !m.material.transparent) m.castShadow = true; });
  }
  /* ---------- урсгалын бөөм ---------- */
  const NC = 40, DC = dots(X, NC, 0.05, "#60a5fa", { ei: 0.5 }), DH = dots(X, 24, 0.05, "#f87171", { ei: 0.6 }), DM = dots(X, NC, 0.05, "#c084fc", { ei: 0.5 }); X.add(DC.im, 0, 0, 0); X.add(DH.im, 0, 0, 0); X.add(DM.im, 0, 0, 0);
  const sC = new Float32Array(NC), sH = new Float32Array(24), sM = new Float32Array(NC), zO = new Float32Array(NC); { const r = rng(11); for (let i = 0; i < NC; i++) { sC[i] = r(); sM[i] = r(); zO[i] = (r() - 0.5) * 0.36; } for (let i = 0; i < 24; i++) sH[i] = r(); }
  /* ---------- шошго ---------- */
  const lbV = X.label("", [0, YV + 2.55, 0]), lbQ = X.label("", [4.05, YV + 1.5, 0.1]);
  /* ---------- физик ---------- */
  let ho = 0, Tout = 40, fh = 0.5, qf = 1, log = [], logT = 0, tt0 = 0, sweep = -1, swT = 0, task = -1, taskN = 0, scrK = "", monK = "", pts = [];
  const phiH = (h, ch) => { if (h <= 0.002) return 0; const R = 30; if (ch === "lin") return 1 / R + (1 - 1 / R) * h; if (ch === "eq") return Math.pow(R, h - 1); if (ch === "quick") return Math.min(1, Math.sqrt(h) * 1.05); if (ch === "ball") return (Math.exp(2.6 * h) - 1) / (Math.exp(2.6) - 1); if (ch === "bfly") return Math.pow(1 - Math.cos(h * Math.PI / 2), 1.25); return h; };
  const chOf = () => V().ch === "plug" ? (p.plug === "eq" ? "eq" : "lin") : V().ch;
  function state() {
    const v = V(), kvs = Kvs(), A = Math.PI * (p.dn / 1000) ** 2 / 4;
    if (v.man) { const ph = phiH(ho, chOf()), a = +p.auth, dpt = +p.dp, q100 = kvs * Math.sqrt(a * dpt / 100), q = ph > 0 ? q100 / Math.sqrt(a / (ph * ph) + 1 - a) : 0, dpv = ph > 0 ? (q / (ph * kvs)) ** 2 * 100 : dpt;
      return { phi: ph, kv: ph * kvs, Q: q, dpv, p1: 0.5, p2: 0.5 - dpv / 1000, v: q / 3600 / A, T: null }; }
    if (v.chk) { if (p.rev) return { phi: 0, kv: 0, Q: 0, dpv: +p.dp, p1: 0.5 - p.dp / 1000, p2: 0.5, v: 0, rev: 1 }; const dp = +p.dp, o = clamp((dp - v.dpc) / (v.dpf - v.dpc), 0, 1) ** 0.5, q = kvs * o * Math.sqrt(dp / 100);
      return { phi: o, kv: kvs * o, Q: q, dpv: dp, p1: 0.5, p2: 0.5 - dp / 1000, v: q / 3600 / A }; }
    if (v.prv) { const qn = 0.6 * kvs, q = +p.q, pset = +p.pset, p1 = +p.p1; let p2 = q < 0.01 ? pset + 0.012 : pset * (1 - 0.12 * q / qn); const pmax = p1 - (q / kvs) ** 2 * 0.1; const sat = pmax < p2; p2 = Math.min(p2, pmax); const o = q > 0 ? clamp(q / (kvs * Math.sqrt(Math.max(1e-4, (p1 - p2) * 10))), 0, 1) : 0;
      return { phi: o, kv: o * kvs, Q: q, dpv: (p1 - p2) * 1000, p1, p2: Math.max(0, p2), v: q / 3600 / A, sat, qn }; }
    const Th = +p.Th, Tc = +p.Tc, Tm = +p.Tm; let f = Th > Tc + 0.5 ? clamp((Tm - Tc) / (Th - Tc), 0, 1) : 1; if (p.cfail) f = 0;
    return { phi: f, kv: kvs, Q: +p.q * qf, dpv: 30, p1: 0.4, p2: 0.37, v: +p.q * qf / 3600 / A, fset: f };
  }
  let S = null;
  function cfgChart() {
    const v = V();
    if (v.man) { const ch = chOf(), a = +p.auth, c1 = [], c2 = []; for (let i = 0; i <= 40; i++) { const h = i / 40, ph = phiH(h, ch); c1.push([h * 100, +ph.toFixed(4)]); c2.push([h * 100, +(ph > 0 ? 1 / Math.sqrt(a / (ph * ph) + 1 - a) : 0).toFixed(4)]); }
      X.chartCfg({ x: "Нээлт h, %", y: "Kv/Kvs, Q/Q₁₀₀", type: "both", xr: [0, 100], yr: [0, 1.05], series: [{ n: `үндсэн шинж (${{ lin: "шугаман", eq: "тэнцүү хувь", quick: "хурдан нээгдэх", ball: "өөрчилсөн тэнцүү %", bfly: "эрвээхэй" }[ch]})`, c: "#94a3b8" }, { n: `суурилуулсан, a = ${nf(a, 2)}`, c: "#2563eb" }, { n: "хэмжсэн Kv/Kvs", c: "#dc2626" }], lines: [] });
      X.plotSet(0, c1); X.plotSet(1, a < 0.999 ? c2 : []); X.plotSet(2, pts); return; }
    if (v.chk) { const c = []; for (let i = 0; i <= 40; i++) { const dp = i * 0.5 * v.dpf / 8 * 2; const o = clamp((dp - v.dpc) / (v.dpf - v.dpc), 0, 1) ** 0.5; c.push([+dp.toFixed(2), +(Kvs() * o * Math.sqrt(dp / 100)).toFixed(3)]); }
      X.chartCfg({ x: "Даралтын зөрүү Δp, кПа", y: "Зарцуулга Q, м³/ц", type: "both", xr: null, yr: null, series: [{ n: "шинж (нээх даралт " + v.dpc + " кПа)", c: "#94a3b8" }, { n: "хэмжсэн", c: "#dc2626" }], lines: [{ x: v.dpc, n: "нээх Δp", c: "#f59e0b" }] }); X.plotSet(0, c); X.plotSet(1, pts); return; }
    if (v.prv) { const kvs = Kvs(), qn = 0.6 * kvs, c = []; for (let i = 0; i <= 30; i++) { const q = i / 30 * 1.6 * qn; let p2 = q < 0.01 ? +p.pset + 0.012 : p.pset * (1 - 0.12 * q / qn); p2 = Math.min(p2, p.p1 - (q / kvs) ** 2 * 0.1); c.push([+q.toFixed(3), +Math.max(0, p2).toFixed(4)]); }
      X.chartCfg({ x: "Зарцуулга Q, м³/ц", y: "Гаралтын даралт p₂, МПа", type: "both", xr: null, yr: [0, Math.max(0.6, +p.p1 + 0.05)], series: [{ n: "p₂(Q) шинж", c: "#94a3b8" }, { n: "хэмжсэн", c: "#dc2626" }], lines: [{ y: +p.pset, n: "тохируулга p₂", c: "#16a34a" }, { y: +p.p1, n: "p₁", c: "#2563eb" }] }); X.plotSet(0, c); X.plotSet(1, pts); return; }
    X.chartCfg({ x: "Хугацаа t, с", y: "Температур, °C", type: "line", xr: null, yr: [0, 80], series: [{ n: "холигчийн гаралт T_m", c: "#7c3aed" }, { n: "халуун усны хувь ×100", c: "#dc2626" }], lines: [{ y: +p.Tm, n: "тохируулга", c: "#16a34a" }, { y: 43, n: "43 °C — түлэгдэх хязгаар", c: "#b91c1c" }] }); X.plotSet(0, log.map((q) => [q[0], q[1]])); X.plotSet(1, log.map((q) => [q[0], q[2]]));
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, v = V(), s = S; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    fitTxt(c, v.n, 20, 34, W - 40, 36, { c: "#f8fafc", w: 800 });
    const L = [];
    if (v.man) L.push(`Q = Kv·√(Δp/1 бар)`, `h = ${nf(ho * 100, 0)} %   Kv = ${nf(s.kv, 2)} м³/ц`, `Kvs = ${nf(Kvs(), 1)}   Δp_хавх = ${nf(s.dpv, 1)} кПа`, `Q = ${nf(s.Q, 2)} м³/ц   v = ${nf(s.v, 2)} м/с`);
    else if (v.chk) L.push(p.rev ? "Урвуу Δp — хаалт суудалдаа дарагдсан" : `нээлт ${nf(s.phi * 100, 0)} %  (нээх ${v.dpc} кПа)`, `Δp = ${nf(+p.dp, 1)} кПа`, `Q = ${nf(s.Q, 2)} м³/ц`, `v = ${nf(s.v, 2)} м/с`);
    else if (v.prv) L.push(`p₁ = ${nf(s.p1, 2)} → p₂ = ${nf(s.p2, 3)} МПа`, `тохируулга ${nf(+p.pset, 2)} МПа, Q = ${nf(s.Q, 2)} м³/ц`, `уналт ${nf((p.pset - s.p2) / p.pset * 100, 1)} %   нээлт ${nf(s.phi * 100, 0)} %`, s.sat ? "⚠ p₁ хангалтгүй — хангамжийн горим" : "тогтворжсон");
    else L.push(`T = (Q_h·T_h + Q_c·T_c)/(Q_h + Q_c)`, `T_h ${p.Th}° · T_c ${p.Tc}° → ${nf(Tout, 1)} °C`, `халуун хувь ${nf(fh * 100, 0)} %   Q ${nf(s.Q * 1000 / 60, 1)} л/мин`, p.cfail ? "ХҮЙТЭН УС ТАСАРСАН — халуун хаагдав" : `тохируулга ${p.Tm} °C`);
    L.forEach((s2, i) => fitTxt(c, s2, 24, 100 + i * 66, W - 48, 34, { c: i === 0 ? "#93c5fd" : "#e2e8f0", w: 700, mono: false }));
    mon.refresh();
  }
  function ui() {
    const s = S, v = V(), k = `${p.vt}|${nf(s.Q, 2)}|${nf(ho, 2)}|${nf(Tout, 1)}|${nf(s.p2, 3)}|${p.cfail}|${p.rev}`; if (k === monK) return; monK = k;
    drawMon(); const L = v.tmv ? [`${nf(s.Q * 1000 / 60, 1)} л/мин`, `${nf(Tout, 1)} °C`] : [`${nf(s.Q, 2)} м³/ц`, `${nf(s.Q / 3.6, 3)} л/с`]; fmd.scr.set(L);
    setL(lbV, `${v.s}, DN${p.dn}${v.man ? ` · h = ${nf(ho * 100, 0)} %` : ""}`); setL(lbQ, v.tmv ? `Q = ${nf(s.Q * 1000 / 60, 1)} л/мин, ${nf(Tout, 1)} °C` : `Q = ${nf(s.Q, 2)} м³/ц`);
    gp1.set(s.p1); gp2.set(s.p2);
  }
  function measure(silent) {
    const s = S, v = V(), nz = 1 + X.noise(0.004), Qm = s.Q * nz;
    if (v.man) { const kvm = s.dpv > 0 ? Qm / Math.sqrt(s.dpv / 100) : 0; pts = pts.filter((q) => Math.abs(q[0] - ho * 100) > 0.5); pts.push([+(ho * 100).toFixed(1), +(kvm / Kvs()).toFixed(4)]); pts.sort((a, b) => a[0] - b[0]);
      X.row([v.s, `DN${p.dn}`, `h ${nf(ho * 100, 0)} %`, nf(s.dpv, 1), nf(Qm, 3), nf(kvm, 2), nf(kvm / Kvs(), 3)]); }
    else if (v.chk) { pts.push([+(+p.dp).toFixed(2), +Qm.toFixed(3)]); X.row([v.s, `DN${p.dn}`, p.rev ? "урвуу" : "шулуун", nf(+p.dp, 1), nf(Qm, 3), nf(s.kv, 2), p.rev ? "хаалттай ✓" : nf(s.phi, 2)]); }
    else if (v.prv) { const p2m = s.p2 + X.noise(0.002); pts.push([+(+p.q).toFixed(3), +p2m.toFixed(4)]); X.row([v.s, `DN${p.dn}`, `p₁ ${nf(+p.p1, 2)}`, nf((s.p1 - p2m) * 1000, 0), nf(+p.q, 2), `p₂ ${nf(p2m, 3)}`, `уналт ${nf((p.pset - p2m) / p.pset * 100, 1)} %`]); }
    else X.row([v.s, `DN${p.dn}`, `${p.Th}/${p.Tc} °C`, "—", nf(s.Q, 3), `T ${nf(Tout, 1)}`, `халуун ${nf(fh * 100, 0)} %`]);
    if (!silent) { cfgChart(); X.step(2); }
  }
  const I = {
    title: "Хавхлага, холигч: бүтэц, Kv шинж, даралт бууруулагч, термостат холигч",
    goal: "Ус хангамжийн арматурын <b>огтлол</b>-оор бөмбөлөгт хавхлага, шибер, вентиль, эрвээхэй, буцахгүй хавхлага, даралт бууруулагч, термостат холигчийн ажиллах зарчмыг судалж, стенд дээр <b>Q = Kv·√Δp</b>-ээр Kv-г хэмжин үндсэн (шугаман, тэнцүү хувь) ба суурилуулсан шинжийг байгуулна; холих температур T = (Q<sub>h</sub>T<sub>h</sub> + Q<sub>c</sub>T<sub>c</sub>)/(Q<sub>h</sub> + Q<sub>c</sub>)-г шалгаж, нөхцөлд тохирох хавхлагыг сонгоно.",
    kit: ["Огтолсон хавхлагууд DN15–50: бөмбөлөгт, шибер, вентиль, эрвээхэй, swing ба пүршит check, PRV, TMV", "Шингэний стенд: тогтмол даралтын сав, p₁/p₂ манометр, ялгавар даралтын мэдрэгч", "Цахилгаан соронзон зарцуулга хэмжигч (±0.5 %), халуун/хүйтэн усны оролт, термопар", "Хавхлагын шинжийн дэлгэц (Kv, Q, h)"],
    theory: `<p><b>Урсгалын коэффициент</b> (IEC 60534, EN 1267): <b>Q = Kv·√(Δp/Δp₀)</b>, Q — м³/ц, Δp — бар (Δp₀ = 1 бар), ус ρ ≈ 1000 кг/м³. Kv — Δp = 1 бар үеийн зарцуулга, Kvs — бүрэн нээлттэй үеийн Kv. Орон нутгийн эсэргүүцэлтэй холбоо: ζ = 2·Δp/(ρv²).</p>
<p><b>Үндсэн шинж</b> (Δp тогтмол): шугаман Kv/Kvs = 1/R + (1 − 1/R)·h; <b>тэнцүү хувь</b> Kv/Kvs = R<sup>h−1</sup> (R ≈ 30 — тохируулах хүрээ); шибер — «хурдан нээгдэх», эрвээхэй ≈ (1 − cos θ)<sup>1.25</sup>.</p>
<p><b>Суурилуулсан шинж</b>: авторитет a = Δp<sub>хавх,100</sub>/Δp<sub>нийт</sub>; Q/Q<sub>100</sub> = 1/√(a/φ² + 1 − a). a бага (хавхлага том) бол шинж гажиж, тохируулга муудна — тохируулагч хавхлагад a ≥ 0.5 сонгоно.</p>
<p><b>Буцахгүй хавхлага</b> нээх Δp (swing ≈ 0.5, пүршит ≈ 2–3 кПа)-аас дээш нээгдэнэ. <b>PRV</b>: пүршний хүч = p₂·A<sub>мембран</sub>; зарцуулга өсөхөд p₂ бага зэрэг буурна (fall-off ≈ 10 %). <b>TMV</b>: Q<sub>h</sub>/Q = (T<sub>m</sub> − T<sub>c</sub>)/(T<sub>h</sub> − T<sub>c</sub>); хүйтэн ус тасрахад халуун урсгалыг хэдхэн секундэд хаах (EN 1111/1287).</p>`,
    safety: "Огтолсон хавхлагын хурц ирмэгт болгоомжтой хандана. Стендийн даралтыг 1.0 МПа-аас хэтрүүлэхгүй; хавхлагыг солихын өмнө оролтын хаалтыг хааж, даралтыг буулгана. Халуун ус 80 °C хүртэл — түлэгдэх аюул. Хэт хурдан хаах (бөмбөлөгт, эрвээхэй) нь гидравлик цохилт үүсгэнэ — 90°-ыг ≥ 2 с-д эргүүлнэ.",
    steps: ["Хавхлагын төрөл ба DN-г сонгож огтлолоор бүтцийг танилц", "Нээлт h-ийг өөрчилж урсгал ба хөдөлгөөнт эд ангийг ажигла", "Kv-г хэмжиж хүснэгтэд бүртгэ («Хэмжих» эсвэл «Нээлтийн муруй»)", "Үндсэн ба суурилуулсан (авторитет a) шинжийг харьцуул", "PRV-ийн p₂(Q) ба TMV-ийн холих температурыг шалга", "Даалгаврын нөхцөлд тохирох хавхлагыг сонгож хариултаа шалга"],
    params: [
      { k: "vt", n: "Хавхлагын төрөл", opts: Object.keys(VT).map((k) => [k, VT[k].n]), v: "ball" },
      { k: "dn", n: "Нэрлэсэн диаметр DN", opts: [["20", "DN20"], ["15", "DN15"], ["25", "DN25"], ["32", "DN32"], ["50", "DN50"]], v: "20" },
      { k: "h", n: "Гар хавхлага: нээлт h", u: "%", min: 0, max: 100, step: 1, v: 100 },
      { k: "plug", n: "Вентилийн тавагны профиль", opts: [["lin", "Шугаман"], ["eq", "Тэнцүү хувь"]], v: "eq" },
      { k: "dp", n: "Даралтын зөрүү Δp (стенд / check)", u: "кПа", min: 1, max: 200, step: 1, v: 10 },
      { k: "auth", n: "Авторитет a (1 — стенд)", min: 0.1, max: 1, step: 0.05, v: 1 },
      { k: "rev", n: "Check: урсгалыг урвуулах", bool: true, v: false },
      { k: "p1", n: "PRV: оролтын даралт p₁", u: "МПа", min: 0.3, max: 1.0, step: 0.05, v: 0.8 },
      { k: "pset", n: "PRV: тохируулга p₂", u: "МПа", min: 0.15, max: 0.5, step: 0.01, v: 0.3 },
      { k: "q", n: "PRV/TMV: зарцуулга Q", u: "м³/ц", min: 0, max: 3, step: 0.05, v: 0.9 },
      { k: "Th", n: "TMV: халуун ус T_h", u: "°C", min: 45, max: 80, step: 1, v: 65 },
      { k: "Tc", n: "TMV: хүйтэн ус T_c", u: "°C", min: 4, max: 20, step: 1, v: 8 },
      { k: "Tm", n: "TMV: тохируулга T_m", u: "°C", min: 35, max: 46, step: 1, v: 41 },
      { k: "cfail", n: "TMV: хүйтэн ус тасрах", bool: true, v: false },
    ],
    actions: [{ k: "meas", n: "Хэмжих (Kv бүртгэх)", icon: "board", pri: true }, { k: "sweep", n: "Нээлтийн муруй 0–100 %", icon: "zap" }, { k: "task", n: "Даалгавар: хавхлага сонгох", icon: "search" }, { k: "ans", n: "Хариулт шалгах", icon: "check" }],
    chart: { x: "Нээлт h, %", y: "Kv/Kvs", type: "both", series: [{ n: "үндсэн", c: "#94a3b8" }, { n: "суурилуулсан", c: "#2563eb" }, { n: "хэмжсэн", c: "#dc2626" }] },
    cols: ["Хавхлага", "DN", "Нөхцөл", "Δp, кПа", "Q, м³/ц", "Kv / үр дүн", "Kv/Kvs / тайлбар"],
    view: { pos: [0.3, 5.9, 12.8], target: [0, 1.9, -0.6] },
    reset() { X.clearRows(); X.result(null); pts = []; log = []; tt0 = 0; sweep = -1; task = -1; taskN = 0; ho = p.h / 100; qf = 1; fh = 0.5; Tout = +p.Tm; build(); S = state(); Tout = S.fset != null ? +p.Tc + S.fset * (p.Th - p.Tc) : Tout; fh = S.fset ?? 0.5; cfgChart(); monK = ""; ui(); },
    onParam(k) {
      if (k === "vt") { pts = []; log = []; tt0 = 0; build(); X.step(0); if (V().man) ho = p.h / 100; if (p.vt === "bfly" && p.dn < 50) X.note("Эрвээхэй хавхлагыг ихэвчлэн DN ≥ 50-д хэрэглэдэг"); }
      if (k === "dn") { pts = []; X.step(0); }
      if (k === "plug") { if (p.vt === "globe") { pts = []; build(); } else X.note("Тавагны профиль зөвхөн вентильд хамаарна"); X.step(3); }
      if (k === "h") { if (!V().man) X.note("Нээлт h — зөвхөн гар хавхлагад; check/PRV/TMV өөрөө тохируулагдана"); X.step(1); }
      if (k === "auth") { X.step(3); pts = []; }
      if (k === "rev" && V().chk && p.rev) X.note("Урвуу урсгал — хаалт суудалдаа дарагдаж хаагдав");
      if (["p1", "pset", "q", "Th", "Tc", "Tm", "cfail"].includes(k)) { X.step(4); if (k === "cfail" && p.cfail) X.note("Хүйтэн ус тасарлаа — TMV халуун усыг хаана"); if (k === "pset" || k === "p1") pts = []; }
      monK = ""; cfgChart();
    },
    onAction(k) {
      if (k === "meas") { measure(false); return; }
      if (k === "sweep") { if (!V().man) { X.note("Нээлтийн муруй — гар хавхлагад (бөмбөлөгт, шибер, вентиль, эрвээхэй)", true); return; } if (sweep >= 0) { X.note("Муруй байгуулж байна…"); return; } pts = []; sweep = 0; swT = 0; X.setParam("h", 0); ho = 0; X.step(2); return; }
      if (k === "task") { task = taskN % VTASK.length; taskN++; X.result(`<b>Даалгавар ${taskN}:</b> ${VTASK[task][0]}. Хавхлагын төрлийг сонгоод «Хариулт шалгах»-ыг дарна уу.`); X.step(5); return; }
      if (k === "ans") { if (task < 0) { X.note("Эхлээд «Даалгавар» товчоор нөхцөл авна уу", true); return; } const ok = VTASK[task][1].includes(p.vt);
        X.row(["Даалгавар " + taskN, `DN${p.dn}`, V().s, "—", "—", ok ? "✓ зөв" : "✗ буруу", "зөв: " + VTASK[task][1].map((q) => VT[q].s).join(" / ")]);
        X.result(`${ok ? "✓ Зөв" : "✗ Буруу"}: «${VTASK[task][0]}» → ${VTASK[task][1].map((q) => "<b>" + VT[q].n + "</b>").join(" эсвэл ")}. ${{ ball: "Бөмбөлөгт: бүрэн нүх, ζ ≈ 0.05, 90° эргүүлэлтээр хурдан хаана; тохируулгад тохиромжгүй.", gate: "Шибер: нээлттэй үед эсэргүүцэл хамгийн бага, гэхдээ удаан хаагдана, тохируулгад хэрэглэхгүй.", globe: "Вентиль: тохируулгад зориулсан, эсэргүүцэл их (ζ ≈ 4–10).", bfly: "Эрвээхэй: том DN-д хөнгөн, богино; дунд зэргийн тохируулга.", swing: "Swing check: хэвтээ шугам, бага эсэргүүцэл; насосны дараа цохилт өгч болно.", spring: "Пүршит check: дурын байрлал, хурдан хаагдаж цохилтоос хамгаална.", prv: "PRV: гаралтын даралтыг тогтмол барина.", tmv: "TMV: гаралтын температурыг барьж, түлэгдэлтээс хамгаална." }[p.vt]}`);
        if (ok) X.step(5); return; }
    },
    tick(dt, tt) {
      const v = V();
      if (sweep >= 0) { swT += dt; if (swT > 0.35) { swT = 0; if (Math.abs(ho - sweep / 100) < 0.01) { measure(true); sweep += 10; if (sweep > 100) { sweep = -1; cfgChart(); X.note("Нээлтийн муруй бэлэн"); X.step(3); } else X.setParam("h", sweep); } } }
      const tgt = v.man ? (sweep >= 0 ? sweep / 100 : p.h / 100) : 0; if (v.man) ho += clamp(tgt - ho, -dt * 0.8, dt * 0.8);
      S = state();
      if (v.tmv) { const ft = S.fset; fh += (ft - fh) * Math.min(1, dt / (p.cfail ? 0.6 : 1.2)); qf += ((p.cfail ? 0.02 : 1) - qf) * Math.min(1, dt / 0.8); const Tt = +p.Tc + fh * (p.Th - p.Tc); Tout += ((p.cfail ? Math.min(Tout, +p.Tc + fh * (p.Th - p.Tc)) : Tt) - Tout) * Math.min(1, dt / 0.9);
        tt0 += dt; logT += dt; if (logT > 0.25) { logT = 0; log.push([+tt0.toFixed(2), +Tout.toFixed(2), +(fh * 100).toFixed(1)]); if (log.length > 240) log.shift(); X.plotSet(0, log.map((q) => [q[0], q[1]])); X.plotSet(1, log.map((q) => [q[0], q[2]])); } }
      // хөдөлгөөнт эд анги
      if (parts.rot) parts.rot.rotation.y = (p.vt === "ball" ? 1 - ho : 1 - ho) * Math.PI / 2 * (p.vt === "ball" ? 1 : -1) + (p.vt === "bfly" ? 0 : 0);
      if (parts.lin && p.vt === "gate") { parts.lin.position.y = ho * 0.85; parts.hw.rotation.z = ho * 18; }
      if (parts.lin && p.vt === "globe") { parts.lin.position.y = ho * 0.32 + 0.02; parts.hw.rotation.z = ho * 12; }
      if (parts.flap) parts.flap.rotation.z = (p.rev ? 0 : S.phi) * 1.15;
      if (parts.pop) { const d = (p.rev ? 0 : S.phi) * 0.32; parts.pop.position.x = -0.24 + d; parts.spr.position.x = -0.24 + d + 0.03; parts.spr.scale.y = Math.max(0.2, 0.76 - d); }
      if (parts.lin && p.vt === "prv") { parts.lin.position.y = -S.phi * 0.16; parts.spr.scale.y = 1.2 - p.pset * 0.8 - S.phi * 0.16; parts.spr.position.y = 0.5 - S.phi * 0.16; }
      if (parts.lin && p.vt === "tmv") parts.lin.position.x = -0.16 + (1 - fh) * 0.34;
      // урсгалын бөөм
      const Qn = S.Q / Math.max(0.05, Kvs() * 1.0), on = S.Q > 1e-3, sp = clamp(0.6 + S.v * 0.9, 0.5, 3), nvis = Math.round(NC * clamp(0.25 + Qn, 0, 1));
      for (let i = 0; i < NC; i++) { if (!on || i >= nvis) { DC.hide(i); DM.hide(i); continue; } sC[i] = (sC[i] + dt * sp / 5.3) % 1; sM[i] = (sM[i] + dt * sp / 5.3) % 1; const tmx = p.vt === "tmv";
        DC.put(i, -6.3 + sC[i] * 5.1, YV + zO[i] * 0.7, zO[i]); if (tmx) DM.put(i, 1.15 + sM[i] * 5.1, YV + zO[i] * 0.7, -zO[i]); else { DM.hide(i); DC.put(i, -6.3 + sC[i] * 12.6, YV + zO[i] * 0.7, zO[i]); } }
      for (let i = 0; i < 24; i++) { if (!(on && v.tmv && fh > 0.02) || i > 24 * fh + 2) { DH.hide(i); continue; } sH[i] = (sH[i] + dt * 0.6) % 1; DH.put(i, -0.25 + zO[i] * 0.3, sH[i] * (YV - 0.45), zO[i] * 0.4); }
      DC.done(); DH.done(); DM.done();
      ui();
    },
    read() {
      const s = S || state(), v = V(); if (!s) return [];
      const r = [["Хавхлага", `${v.s}, DN${p.dn}, Kvs = ${nf(Kvs(), 1)} м³/ц`]];
      if (v.man) r.push(["Нээлт h", nf(ho * 100, 0), "%"], ["Kv (одоо)", nf(s.kv, 2), "м³/ц"], ["Хавхлага дээрх Δp", nf(s.dpv, 1), "кПа"], ["Зарцуулга Q", `${nf(s.Q, 3)} (${nf(s.Q / 3.6, 3)} л/с)`, "м³/ц"], ["Хурд v", nf(s.v, 2) + (s.v > 3 ? " ⚠ > 3 м/с: шуугиан, элэгдэл" : ""), "м/с"], ["ζ = 2Δp/(ρv²)", s.v > 0.01 ? nf(2 * s.dpv * 1000 / (1000 * s.v * s.v), 2) : "∞"]);
      else if (v.chk) r.push(["Чиглэл", p.rev ? "урвуу — хаалттай" : "шулуун"], ["Нээлт", nf(s.phi * 100, 0), "%"], ["Δp / нээх Δp", `${p.dp} / ${v.dpc}`, "кПа"], ["Зарцуулга Q", nf(s.Q, 3), "м³/ц"]);
      else if (v.prv) r.push(["p₁ → p₂", `${nf(s.p1, 2)} → ${nf(s.p2, 3)}`, "МПа"], ["Тохируулга / уналт", `${nf(+p.pset, 2)} / ${nf((p.pset - s.p2) / p.pset * 100, 1)} %`], ["Зарцуулга Q / нэрлэсэн", `${nf(+p.q, 2)} / ${nf(s.qn, 2)}`, "м³/ц"], ["Тавагны нээлт", nf(s.phi * 100, 0), "%"]);
      else r.push(["T_h / T_c / тохируулга", `${p.Th} / ${p.Tc} / ${p.Tm}`, "°C"], ["Халуун усны хувь Q_h/Q", nf(fh * 100, 1), "%"], ["Гаралтын T_m", nf(Tout, 1), "°C"], ["Онолын T = (Q_hT_h + Q_cT_c)/Q", nf(+p.Tc + fh * (p.Th - p.Tc), 1), "°C"], ["Зарцуулга", nf(s.Q * 1000 / 60, 2), "л/мин"]);
      if (task >= 0) r.push(["Даалгавар", VTASK[task][0]]);
      return r;
    },
    busy: () => sweep >= 0 || (V().man && Math.abs(ho - p.h / 100) > 0.005) || (V().tmv && (Math.abs(Tout - (+p.Tc + fh * (p.Th - p.Tc))) > 0.05 || Math.abs((S?.fset ?? fh) - fh) > 0.005)),
    dispose() { bodyM.dispose(); cutM.dispose(); },
    snap: () => ({ pts, log: log.slice(-120), task, taskN, ho, fh, Tout, qf }),
    load(s) { if (!s) return; pts = Array.isArray(s.pts) ? s.pts : []; log = Array.isArray(s.log) ? s.log : []; task = s.task ?? -1; taskN = s.taskN | 0; ho = fin(+s.ho, p.h / 100); fh = fin(+s.fh, 0.5); Tout = fin(+s.Tout, +p.Tm); qf = fin(+s.qf, 1); build(); S = state(); cfgChart(); monK = ""; ui(); },
  };
  return I;
}

/* ======================= meter — усны тоолуурын шалгалт ======================= */
const MT = {
  sj: { n: "Нэг тийрэлтэт (single-jet), механик", s: "нэг тийрэлт", R: 80, e0: [0.3, 0.4], h: [1.2, 0.4], c: [2.4, 0.6], mech: 1, col: "#b8860b" },
  mj: { n: "Олон тийрэлтэт (multi-jet), механик", s: "олон тийрэлт", R: 100, e0: [0.2, 0.3], h: [0.8, 0.3], c: [1.7, 0.5], mech: 1, col: "#a16207" },
  vol: { n: "Эзэлхүүний (эргэх бүлүүрт)", s: "эзэлхүүний", R: 200, e0: [0.0, 0.2], h: [0.3, 0.15], c: [0.6, 0.2], mech: 1, col: "#64748b" },
  us: { n: "Хэт авианы (статик, электрон)", s: "хэт авиа", R: 500, e0: [0.0, 0.15], h: [0.0, 0.05], c: [0.25, 0.1], mech: 0, col: "#1d4ed8" },
};
const QPTS = ["Q1", "Q2", "Q3", "Q4"];

function METER(X) {
  const p = X.p, YL = 1.7, MX = [-4.1, -2.3, -0.5];
  const steelM = X.mat("#94a3b8", { m: 0.7, r: 0.3 }), darkM = X.mat("#1f2937", { m: 0.4, r: 0.5 }), pipeM = X.mat("#2563eb", { m: 0.3, r: 0.4 }), redM = X.mat("#dc2626", { r: 0.4 }), brass = X.mat("#b8860b", { m: 0.75, r: 0.3 });
  const Q3 = () => +p.q3 * 1000, R = () => +p.R, QF = () => { const q3 = Q3(), q1 = q3 / R(); return { Q1: q1, Q2: 1.6 * q1, Q3: q3, Q4: 1.25 * q3 }; };
  const hotW = () => +p.Tw > 30, mpe = (pt) => (pt === "Q1" ? 5 : hotW() ? 3 : 2); // бүс — сорилын цэгээр (Q1…1.1Q1 доод, бусад дээд)
  /* ---------- даралтын сав, шугам ---------- */
  const tkG = new T.Group(); X.add(tkG, -6.9, 0, -0.6);
  for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) { const l = X.box(0.1, 2.5, 0.1, steelM); l.position.set(dx, 0, dz); tkG.add(l); }
  { const t = X.cyl(0.75, 0.75, 1.6, "#e2e8f0", { m: 0.4, r: 0.35 }); t.position.y = 2.5; tkG.add(t); const ov = X.cyl(0.06, 0.06, 3.9, steelM); ov.position.set(0.8, 0, 0); tkG.add(ov); }
  X.tag(tkG, "Тогтмол түвшний даралтын сав (H ≈ 3 м, хэт урсгалтай) — сорилын үед даралт тогтвортой");
  pipeRun(X, X.g, [[-6.9, 2.5, -0.6], [-6.9, YL, -0.6], [-6.9, YL, 0], [-5.4, YL, 0]], 0.11, pipeM);
  const vIn = new T.Group(); X.add(vIn, -5.9, YL, 0); { const b = X.box(0.32, 0.32, 0.3, "#334155", { m: 0.4 }); b.position.y = -0.16; vIn.add(b); const st = X.cyl(0.03, 0.03, 0.35, steelM); st.position.y = 0.16; vIn.add(st); const hw = new T.Mesh(new T.TorusGeometry(0.17, 0.03, 8, 20), redM); hw.rotation.x = Math.PI / 2; hw.position.y = 0.5; vIn.add(hw); } X.tag(vIn, "Оролтын хаалт");
  X.tag(X.add(X.box(0.34, 0.3, 0.28, "#475569", { m: 0.4 }), -5.25, YL - 0.15, 0), "Шүүр (strainer)");
  const lineR = 0.09; { const pts = [-5.1, MX[0] - 0.55, MX[0] + 0.55, MX[1] - 0.55, MX[1] + 0.55, MX[2] - 0.55, MX[2] + 0.55, 0.9]; for (let i = 0; i < pts.length; i += 2) pipeRun(X, X.g, [[pts[i], YL, 0], [pts[i + 1], YL, 0]], lineR, pipeM, { joints: false }); }
  for (const x of [-4.6, 0.35]) X.add(X.box(0.35, YL - lineR, 0.4, darkM), x, 0, 0);
  // зарцуулга тохируулах хавхлага
  const vC = new T.Group(); X.add(vC, 1.2, YL, 0); { const b = X.sphere(0.26, brass, { seg: 18 }); vC.add(b); const st = X.cyl(0.03, 0.03, 0.4, steelM); st.position.y = 0.2; vC.add(st); const hw = new T.Mesh(new T.TorusGeometry(0.2, 0.035, 8, 22), redM); hw.rotation.x = Math.PI / 2; hw.position.y = 0.62; vC.add(hw); vC.userData.hw = hw; } X.tag(vC, "Зарцуулга тохируулах вентиль (нарийн тохируулга)");
  pipeRun(X, X.g, [[1.45, YL, 0], [2.05, YL, 0]], lineR, pipeM, { joints: false });
  // ротаметр (эталон зарцуулга)
  const rotG = new T.Group(); X.add(rotG, 2.3, YL - 0.5, 0);
  { const gl = X.cyl(0.12, 0.12, 2.0, own(X, "#bae6fd", { op: 0.55, r: 0.05 })); rotG.add(gl); for (const s of [-1, 1]) { const rd = X.cyl(0.025, 0.025, 2.0, steelM); rd.position.set(s * 0.19, 0, 0.0); rotG.add(rd); } const sc = X.box(0.05, 1.8, 0.02, "#fde68a"); sc.position.set(0, 0.1, 0.14); rotG.add(sc); const ft = X.box(0.5, YL - 0.5, 0.4, darkM); ft.position.set(0, -(YL - 0.5) - 0.0, 0); rotG.add(ft); for (const y of [-0.05, 2.0]) { const c = X.cyl(0.17, 0.17, 0.1, steelM); c.position.y = y; rotG.add(c); } }
  const fl = X.cyl(0.02, 0.1, 0.12, redM); rotG.add(fl); X.tag(rotG, "Ротаметр — эталон зарцуулгын шууд заалт");
  pipeRun(X, X.g, [[2.05, YL, 0], [2.3, YL - 0.55, 0]], 0.07, pipeM);
  pipeRun(X, X.g, [[2.3, YL + 1.6, 0], [2.3, 4.6, 0], [5.0, 4.6, 0], [5.0, 4.15, 0]], 0.08, pipeM);
  // эзэлхүүний эталон сав
  const TK = { x: 5.0, y0: 0.35, h: 3.6, r: 1.0, cap: 220 };
  X.add(X.cyl(1.1, 1.1, 0.35, darkM), TK.x, 0, 0);
  const tankM = own(X, "#e2e8f0", { op: 0.28, r: 0.1, m: 0.2 }); tankM.side = T.DoubleSide; const tank = X.add(X.cyl(TK.r, TK.r, TK.h, tankM, { open: true }), TK.x, TK.y0, 0); X.tag(tank, "Эзэлхүүний эталон сав 220 л (±0.1 %), харах шил ба хуваарь");
  X.add(X.cyl(TK.r * 1.03, TK.r * 1.03, 0.08, steelM), TK.x, TK.y0 + TK.h, 0);
  const wM = own(X, "#3b82f6", { op: 0.55, r: 0.1 }); const water = X.add(X.cyl(TK.r * 0.97, TK.r * 0.97, 1, wM), TK.x, TK.y0, 0); water.scale.y = 0.001;
  const sgl = X.add(X.cyl(0.06, 0.06, TK.h, own(X, "#e0f2fe", { op: 0.4 })), TK.x - 0.35, TK.y0, TK.r + 0.12); const sgw = X.add(X.cyl(0.045, 0.045, 1, own(X, "#2563eb", { op: 0.8 })), TK.x - 0.35, TK.y0, TK.r + 0.12); sgw.scale.y = 0.001;
  { const [cv, c] = canvas(128, 1024); c.fillStyle = "#fffbeb"; c.fillRect(0, 0, 128, 1024); for (let l = 0; l <= 220; l += 5) { const y = 1024 - l / 220 * 1024; c.fillStyle = "#111827"; c.fillRect(0, y - (l % 50 ? 1 : 2), l % 50 ? 40 : 70, l % 50 ? 2 : 4); if (l % 50 === 0 && l > 0) txt(c, String(l), 124, y + 18, { f: F(30, 800), a: "right" }); }
    const sc = new T.Mesh(new T.PlaneGeometry(0.28, TK.h), basic(X, { map: ctex(cv) })); X.add(sc, TK.x - 0.12, TK.y0 + TK.h / 2, TK.r + 0.13); X.tag(sc, "Хуваарь, л (5 л-ийн хуваарь, нарийн хүзүүнд 0.05 л)"); }
  const dv = new T.Group(); X.add(dv, TK.x + 1.0, 0.18, 0); { const b = X.box(0.3, 0.3, 0.3, "#334155"); dv.add(b); const h = X.box(0.5, 0.05, 0.08, redM); h.position.y = 0.32; dv.add(h); } X.tag(dv, "Юүлэх хавхлага");
  /* ---------- тоолуурууд ---------- */
  const regs = [], mG = [];
  function buildMeters() {
    for (const g of mG) { X.g.remove(g); clearG(g); } mG.length = 0; regs.length = 0; const t = p.mt, m = MT[t];
    MX.forEach((x, i) => { const g = new T.Group(); X.add(g, x, YL, 0); mG.push(g);
      for (const s of [-1, 1]) { const u = X.cyl(0.14, 0.14, 0.14, brass); u.rotation.z = Math.PI / 2; u.position.x = s * 0.55 + (s > 0 ? 0.07 : 0.07); g.add(u); }
      const [cv, c] = canvas(256, 256), tex = ctex(cv);
      if (t === "us") { const b = X.cyl(0.2, 0.2, 1.0, m.col, { m: 0.3 }); b.rotation.z = Math.PI / 2; b.position.x = 0.5; g.add(b); const bx = X.rbox(0.62, 0.42, 0.42, 0.06, "#e2e8f0"); bx.position.set(0, 0.18, 0); g.add(bx);
        const sc = new T.Mesh(new T.PlaneGeometry(0.5, 0.3), basic(X, { map: tex })); sc.position.set(0, 0.42, 0.215); g.add(sc); }
      else { const rb = t === "mj" ? 0.3 : 0.25, body = X.cyl(rb, rb, 0.9, m.col, { m: 0.7, r: 0.3 }); body.rotation.z = Math.PI / 2; body.position.x = 0.45; g.add(body);
        const hs = X.cyl(0.34, 0.36, 0.28, t === "vol" ? "#475569" : "#1e3a8a", { m: 0.3 }); hs.position.y = rb * 0.6; g.add(hs);
        const face = new T.Mesh(new T.CircleGeometry(0.31, 32), basic(X, { map: tex })); face.rotation.x = -Math.PI / 2; face.position.y = rb * 0.6 + 0.285; g.add(face);
        const lid = X.cyl(0.35, 0.35, 0.03, "#1e293b"); lid.position.set(0, rb * 0.6 + 0.29, -0.36); lid.rotation.x = -1.2; g.add(lid); }
      X.tag(g, `Тоолуур №${i + 1}: ${m.n}, Q3 = ${p.q3} м³/ц, R${p.R}`); regs.push({ cv, c, tex, v: 0, last: -1 }); });
    drawRegs(true);
  }
  function drawRegs(force) {
    regs.forEach((r, i) => { const k = Math.round(r.v * 50); if (!force && k === r.last) return; r.last = k; const c = r.c, us = p.mt === "us", m3 = r.v / 1000;
      if (us) { c.fillStyle = "#0b1f17"; c.fillRect(0, 0, 256, 256); txt(c, m3.toFixed(5), 128, 110, { f: FM(46, 700), a: "center", c: "#7dffb2" }); txt(c, "м³", 128, 170, { f: F(30, 700), a: "center", c: "#7dffb2" }); txt(c, `№${i + 1}`, 20, 30, { f: F(26, 800), c: "#7dffb2" }); }
      else { c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); txt(c, `№${i + 1}  м³`, 128, 44, { f: F(24, 800), a: "center", c: "#334155" });
        const s = m3.toFixed(4).padStart(10, "0"); c.font = FM(30, 700); for (let j = 0; j < s.length; j++) { const ch = s[j]; if (ch === ".") continue; const x = 28 + j * 21; c.fillStyle = j > 5 ? "#dc2626" : "#111827"; c.fillRect(x - 9, 76, 19, 32); txt(c, ch, x + 0.5, 93, { f: FM(26, 700), a: "center", c: "#f8fafc" }); }
        const a = (r.v % 1) * TAU - Math.PI / 2; c.strokeStyle = "#334155"; c.lineWidth = 2; c.beginPath(); c.arc(128, 175, 46, 0, TAU); c.stroke(); for (let q = 0; q < 10; q++) { const b = q / 10 * TAU - Math.PI / 2; c.beginPath(); c.moveTo(128 + Math.cos(b) * 38, 175 + Math.sin(b) * 38); c.lineTo(128 + Math.cos(b) * 46, 175 + Math.sin(b) * 46); c.stroke(); }
        c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.beginPath(); c.moveTo(128, 175); c.lineTo(128 + Math.cos(a) * 40, 175 + Math.sin(a) * 40); c.stroke(); txt(c, "×1 л", 128, 236, { f: F(18, 700), a: "center", c: "#64748b" }); }
      r.tex.needsUpdate = true; });
  }
  /* ---------- удирдлагын дэлгэц, шошго, урсгал ---------- */
  const ctl = X.device({ w: 2.2, h: 1.2, d: 0.4, color: "#e2e8f0", screen: { w: 2.0, h: 0.85, y: 0.66, px: 420, bg: "#07131f" } }); X.add(ctl.g, -1.6, 0, 1.75); X.tag(ctl.g, "Сорилын удирдлага: зорилтот ба бодит зарцуулга, эзэлхүүн, хугацаа");
  const lbM = MX.map((x, i) => X.label("", [x, YL + 0.95, 0])), lbT = X.label("", [TK.x, TK.y0 + TK.h + 0.55, 0]);
  const NP = 50, FD = dots(X, NP, 0.04, "#bfdbfe", { ei: 0.6 }); X.add(FD.im, 0, 0, 0); const ps = new Float32Array(NP); for (let i = 0; i < NP; i++) ps[i] = i / NP; const _o = [0, 0, 0, 0];
  const FP = path([[-6.9, 2.5, -0.6], [-6.9, YL, -0.6], [-6.9, YL, 0], [2.05, YL, 0], [2.3, YL - 0.55, 0], [2.3, YL + 1.6, 0], [2.3, 4.6, 0], [5.0, 4.6, 0], [5.0, 4.0, 0]]);
  const stream = X.add(X.cyl(0.05, 0.05, 1, own(X, "#93c5fd", { op: 0.7 })), TK.x, 0, 0); stream.visible = false;
  /* ---------- төлөв ---------- */
  let ER = [], lev = 0, ph = "idle", Qa = 0, Qtgt = 0, Vt = 0, Va = 0, tRun = 0, reg0 = [0, 0, 0], drainT = 0, queue = [], res = {}, batch = 1, scrK = "", uiT = 0, valve = 0;
  function makeErr() { const m = MT[p.mt], yrs = +p.age, r = rng(batch * 7717 + Object.keys(MT).indexOf(p.mt) * 131 + 17);
    ER = [0, 1, 2].map(() => { const e0 = m.e0[0] + m.e0[1] * gss(r) - (m.mech ? 0.25 * yrs / 5 : 0.03 * yrs / 5), h = Math.max(0, m.h[0] + m.h[1] * gss(r)), c = Math.max(0.05, m.c[0] + m.c[1] * gss(r)) + (m.mech ? (p.mt === "vol" ? 0.8 : 2.0) * yrs / 5 : 0); return { e0, h, c, Rcap: m.R }; }); }
  function errAt(i, q) { const E = ER[i], m = MT[p.mt], q3 = Q3(), x = Math.log10(q / q3), q1c = q3 / E.Rcap, xh = Math.log10(1.6 / 80) + 0.25;
    let e = E.e0 + E.h * Math.exp(-(((x - xh) / 0.5) ** 2)) - E.c * Math.pow(q1c / q, 1.5) + (hotW() && m.mech ? 0.3 : 0); if (m.mech) e -= 0.35 * (q / q3) ** 2; if (q < 0.5 * q1c) e = -100 + (100 + e) * Math.max(0, (q - 0.15 * q1c) / (0.35 * q1c)); return e; }
  const level = () => lev;
  function setLevel(L) { lev = clamp(L, 0, TK.cap); const f = lev / TK.cap; water.scale.y = Math.max(0.001, f * TK.h); sgw.scale.y = Math.max(0.001, f * TK.h); }
  function volFor(pt) { if (p.V !== "auto") return +p.V; return { Q1: 10, Q2: 20, Q3: 100, Q4: 100 }[pt]; }
  function start(pt) {
    if (ph !== "idle") { if (!queue.includes(pt)) queue.push(pt); X.note(`${pt} цэг дараалалд орлоо`); return; }
    const Qs = QF(), r = rng(batch * 31 + QPTS.indexOf(pt) * 7 + Math.round(level())); Vt = volFor(pt);
    Qtgt = Qs[pt] * (pt === "Q1" || pt === "Q2" ? 1 + 0.05 * r() : 1 - 0.05 * r());
    if (level() + Vt > TK.cap - 2) { ph = "drain"; drainT = 0; queue.unshift(pt); X.note("Эталон савыг юүлж байна…"); return; }
    ph = "open"; tRun = 0; Va = 0; reg0 = regs.map((q) => q.v); cur = pt; lev0 = level(); X.step(1);
  }
  let cur = "Q3", lev0 = 0;
  function finish() {
    ph = "idle"; const Qm = tRun > 0 ? Va / tRun * 3600 : Qtgt, Vref = Va + X.noise(0.015), Vm = regs.map((q, i) => q.v - reg0[i]), E = Vm.map((v) => (v - Vref) / Vref * 100), M = mpe(cur), ok = E.map((e) => Math.abs(e) <= M);
    res[cur] = { Q: Qm, E, M }; X.row([cur, nf(Qm, 1), nf(Vref, 2), ...E.map((e) => nfs(e, 2)), "±" + M, ok.every((q) => q) ? "тэнцсэн" : "✗ " + ok.map((q, i) => q ? "" : "№" + (i + 1)).filter(Boolean).join(",")]);
    lbM.forEach((l, i) => setL(l, `№${i + 1}: ${nfs(E[i], 2)} % ${ok[i] ? "✓" : "✗"}`)); X.step(2); X.step(3); replot();
    if (Object.keys(res).length === 4) X.step(4);
    if (queue.length) start(queue.shift());
  }
  function cfgChart() {
    const Qs = QF(), l1 = Math.log10(Qs.Q1), l2 = Math.log10(Qs.Q2), l4 = Math.log10(Qs.Q4), U = hotW() ? 3 : 2;
    X.chartCfg({ xr: [+(l1 - 0.25).toFixed(2), +(l4 + 0.1).toFixed(2)], yr: [-8, 8], lines: [{ x: +l1.toFixed(3), n: "Q1", c: "#64748b" }, { x: +l2.toFixed(3), n: "Q2", c: "#64748b", row: 1 }, { x: +Math.log10(Qs.Q3).toFixed(3), n: "Q3", c: "#64748b" }, { x: +l4.toFixed(3), n: "Q4", c: "#64748b", row: 1 }] });
    const env = [[l1, 5], [l2, 5], [l2, U], [l4, U]].map(([a, b]) => [+a.toFixed(3), b]); X.plotSet(3, env); X.plotSet(4, env.map(([a, b]) => [a, -b]));
    replot();
  }
  function replot() { for (let i = 0; i < 3; i++) X.plotSet(i, QPTS.filter((k) => res[k]).map((k) => [+Math.log10(res[k].Q).toFixed(3), +res[k].E[i].toFixed(3)])); }
  function verdict() {
    const done = QPTS.filter((k) => res[k]); if (done.length < 4) { X.note(`Дүгнэхэд 4 цэг хэрэгтэй (хийсэн: ${done.join(", ") || "—"})`, true); return; }
    const pass = [0, 1, 2].map((i) => done.every((k) => Math.abs(res[k].E[i]) <= res[k].M)); X.step(5);
    X.result(`${MT[p.mt].n}, Q3 = ${p.q3} м³/ц, R${p.R} (Q1 = ${nf(QF().Q1, 1)} л/ц, Q2 = ${nf(QF().Q2, 1)} л/ц), ${p.Tw} °C, ${p.age === "0" ? "шинэ" : p.age + " жил ашигласан"}: ` + pass.map((q, i) => `№${i + 1} <b>${q ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ"}</b>`).join(", ") + `. MPE: Q1 ≤ Q < Q2 — ±5 %, Q2 ≤ Q ≤ Q4 — ±${hotW() ? 3 : 2} %. ${pass.every((q) => q) ? "Бүх тоолуур баталгаажуулалтад тэнцэв." : `Доод зарцуулгад механик тоолуур «гулсалт»-аас болж дутуу бүртгэдэг (сөрөг алдаа); ${MT[p.mt].mech ? "R-ийг багасгах эсвэл илүү нарийвчлалтай төрөл (эзэлхүүний / хэт авиа) сонгоно." : "электрон тоолуурын тохируулгыг шалгана."}`}`);
  }
  function scr() { const L = [`${ph === "idle" ? "БЭЛЭН" : ph === "drain" ? "ЮҮЛЖ БАЙНА" : cur + " СОРИЛ"}`, `Q = ${nf(Qa, 1)} л/ц (зор. ${nf(Qtgt, 1)})`, `V = ${nf(Va, 2)} / ${Vt} л`, `t = ${nf(tRun, 0)} с`], k = L.join("|"); if (k !== scrK) { scrK = k; ctl.scr.set(L); } }
  const I = {
    title: "Усны тоолуурын шалгалт: Q1…Q4 зарцуулга дахь алдаа ба MPE (ISO 4064 / OIML R49)",
    goal: "Шалгалтын стенд дээр цувааар холбосон гурван усны тоолуурыг <b>Q1, Q2, Q3, Q4</b> зарцуулгаар эзэлхүүний эталон савтай харьцуулж, харьцангуй алдаа <b>E = (V<sub>т</sub> − V<sub>эт</sub>)/V<sub>эт</sub>·100 %</b>-ийг тодорхойлон хамгийн их зөвшөөрөгдөх алдаа (<b>MPE ±5 % / ±2 %</b>)-тай харьцуулж, нарийвчлалын муруй байгуулан баталгаажуулалтын дүгнэлт гаргана; механик ба электрон тоолуурыг харьцуулна.",
    kit: ["Тогтмол түвшний даралтын сав (H ≈ 3 м), оролтын хаалт, шүүр", "Сорилын 3 тоолуур (нэг/олон тийрэлт, эзэлхүүний, хэт авианы), Q3 = 1.6–4 м³/ц", "Зарцуулга тохируулах вентиль, ротаметр", "Эзэлхүүний эталон сав 220 л (±0.1 %), харах шил, юүлэх хавхлага, секундомер, термометр"],
    theory: `<p><b>Метрологийн шинж</b> (ISO 4064-1, OIML R49): Q3 — байнгын (нэрлэсэн) зарцуулга, Q4 = 1.25·Q3 — хэт ачааллын, Q1 = Q3/R — хамгийн бага, Q2 = 1.6·Q1 — шилжилтийн зарцуулга. R = Q3/Q1 (40…1000) — хэмжих хүрээ; механик тоолуур ихэвчлэн R80–R160, эзэлхүүний R160–R315, хэт авианы R400–R800.</p>
<p><b>Алдаа</b>: E = (V<sub>т</sub> − V<sub>эт</sub>)/V<sub>эт</sub>·100 %. <b>MPE</b> (2-р анги): доод бүс Q1 ≤ Q < Q2 — ±5 %; дээд бүс Q2 ≤ Q ≤ Q4 — ±2 % (ус ≤ 30 °C), ±3 % (> 30 °C).</p>
<p>Сорилын зарцуулга: Q1…1.1Q1, Q2…1.1Q2, 0.9Q3…Q3, 0.95Q4…Q4. Эталон эзэлхүүн нь уншилтын нарийвчлалаас ≥ 5 дахин бага тодорхойгүй байдал өгөхүйц (Q1 — 10 л, Q3 — 100 л) байна. Механик тоолуурт бага зарцуулгад үрэлт, «гулсалт»-аас дутуу бүртгэл (сөрөг алдаа), дунд хэсэгт бага зэргийн эерэг «бөгтөр» гарна; элэгдэх тусам доод бүсийн алдаа сөрөг тал руу шилжинэ.</p>`,
    safety: "Стендийн шугамыг асаахын өмнө бүх холболт, тоолуурын холбох самарыг шалгана. Эталон сав дүүрэхэд хэт урсгалаас сэргийлж оролтын вентилийг хааж, савыг юүлнэ. Шалан дээр ус асгарвал гулгах аюултай — шууд арчина. Цахилгаан тоног төхөөрөмжийг (хэт авианы тоолуур, удирдлага) усанд хүргэхгүй, газардуулна.",
    steps: ["Тоолуурын төрөл, Q3, R, усны температурыг тохируулж Q1…Q4-ийг тооцоол", "Сорилын цэгийг сонгож зарцуулгыг тохируул («Сорил эхлүүлэх»)", "Эталон савыг V хүртэл дүүргэж, тоолуурын заалтыг унш", "Алдаа E-г тооцож MPE-тэй харьцуул", "Q1, Q2, Q3, Q4 бүх цэгийг гүйцэтгэж нарийвчлалын муруй байгуул", "Баталгаажуулалтын дүгнэлт гарга; хуучирсан болон өөр төрлийн тоолууртай харьцуул"],
    params: [
      { k: "mt", n: "Тоолуурын төрөл", opts: Object.keys(MT).map((k) => [k, MT[k].n]), v: "sj" },
      { k: "q3", n: "Нэрлэсэн зарцуулга Q3", opts: [["1.6", "Q3 = 1.6 м³/ц (DN15)"], ["2.5", "Q3 = 2.5 м³/ц (DN15/20)"], ["4", "Q3 = 4.0 м³/ц (DN20)"]], v: "2.5" },
      { k: "R", n: "Хэмжих хүрээ R = Q3/Q1", opts: [["80", "R80"], ["100", "R100"], ["160", "R160"], ["400", "R400"]], v: "80" },
      { k: "pt", n: "Сорилын цэг", opts: QPTS.map((k) => [k, k]), v: "Q3" },
      { k: "V", n: "Эталон эзэлхүүн", opts: [["auto", "Авто (Q1 10 л, Q2 20 л, Q3/Q4 100 л)"], ["10", "10 л"], ["50", "50 л"], ["100", "100 л"], ["200", "200 л"]], v: "auto" },
      { k: "Tw", n: "Усны температур", opts: [["20", "20 °C (хүйтэн ус)"], ["50", "50 °C (халуун ус)"]], v: "20" },
      { k: "age", n: "Тоолуурын нас", opts: [["0", "Шинэ"], ["5", "5 жил ашигласан"], ["10", "10 жил ашигласан"]], v: "0" },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["10", "×10"], ["60", "×60"], ["300", "×300"]], v: "60" },
    ],
    actions: [{ k: "run", n: "Сорил эхлүүлэх (сонгосон цэг)", icon: "play", pri: true }, { k: "all", n: "Q1→Q4 бүгдийг дараалан", icon: "zap" }, { k: "drain", n: "Савыг юүлэх", icon: "drop" }, { k: "new", n: "Шинэ багц тоолуур", icon: "shuffle" }, { k: "ver", n: "Баталгаажуулалтын дүгнэлт", icon: "check" }],
    chart: { x: "lg Q (Q — л/ц)", y: "Алдаа E, %", type: "both", series: [{ n: "№1", c: "#2563eb" }, { n: "№2", c: "#16a34a" }, { n: "№3", c: "#f59e0b" }, { n: "MPE +", c: "#dc2626" }, { n: "MPE −", c: "#dc2626" }] },
    cols: ["Цэг", "Q, л/ц", "V_эт, л", "E₁, %", "E₂, %", "E₃, %", "MPE, %", "Дүгнэлт"],
    view: { pos: [-0.8, 7.0, 15.4], target: [-0.8, 2.4, -0.4] },
    reset() { X.clearRows(); X.result(null); res = {}; queue = []; ph = "idle"; Qa = 0; batch = 1; setLevel(0); makeErr(); buildMeters(); cfgChart(); lbM.forEach((l) => setL(l, "")); scr(); },
    onParam(k) {
      if (k === "spd" || k === "V") return;
      if (k === "pt") { X.step(1); return; }
      if (k === "mt") { X.setParam("R", MT[p.mt].R >= 400 ? "400" : String(MT[p.mt].R > 160 ? 160 : MT[p.mt].R)); }
      if (ph !== "idle") { ph = "idle"; queue = []; X.note("Сорилыг цуцалж шинэ тохиргоог авлаа"); }
      res = {}; makeErr(); if (k === "mt") buildMeters(); cfgChart(); lbM.forEach((l) => setL(l, "")); X.step(0);
    },
    onAction(k) {
      if (k === "run") { start(p.pt); return; }
      if (k === "all") { const todo = QPTS.filter((q) => !res[q]); if (!todo.length) { X.note("Бүх цэг хийгдсэн — «Шинэ багц» эсвэл тохиргоо солино уу"); return; } for (const q of todo) start(q); return; }
      if (k === "drain") { if (ph === "open" || ph === "fill") { X.note("Сорил явагдаж байна — дуустал хүлээнэ үү", true); return; } if (ph !== "drain") { ph = "drain"; drainT = 0; } return; }
      if (k === "new") { batch++; res = {}; queue = []; ph = "idle"; makeErr(); regs.forEach((r) => (r.v = 0)); drawRegs(true); cfgChart(); lbM.forEach((l) => setL(l, "")); X.note(`Шинэ багц №${batch} суулгав`); return; }
      if (k === "ver") { verdict(); return; }
    },
    tick(dt) {
      const sp = +p.spd || 60, h = Math.min(dt, 0.1) * sp;
      if (ph === "drain") { drainT += dt; setLevel(level() - dt * 60); dv.rotation.y = -0.6; if (level() <= 0.01) { setLevel(0); ph = "idle"; dv.rotation.y = 0; if (queue.length) start(queue.shift()); } }
      else if (ph === "open" || ph === "fill") { if (ph === "open") { valve = Math.min(1, valve + h / 4); if (valve >= 1) ph = "fill"; } // вентиль ≈ 4 с (загварын хугацаагаар) нээгдэнэ
        Qa = Qtgt * valve * (1 + 0.004 * Math.sin(tRun * 0.7)); const dV = Qa / 3600 * h, rem = Vt - Va, add = Math.min(dV, rem);
        Va += add; tRun += h * (add / Math.max(1e-9, dV)); setLevel(lev0 + Va); regs.forEach((r, i) => (r.v += add * (1 + errAt(i, Math.max(1e-6, Qa)) / 100)));
        if (Va >= Vt - 1e-9) { valve = 0; Qa = 0; finish(); } }
      else { Qa = 0; valve = Math.max(0, valve - dt * 2); }
      vC.userData.hw.rotation.z = valve * 3 * (Qtgt / Math.max(1, QF().Q4));
      fl.position.y = 0.06 + clamp(Qa / (QF().Q4 * 1.05), 0, 1) * 1.8;
      const on = Qa > 0; FD.im.visible = on; stream.visible = on; if (on) { const sp2 = clamp(0.4 + Qa / QF().Q3 * 1.6, 0.4, 2.4); for (let i = 0; i < NP; i++) { ps[i] = (ps[i] + dt * sp2 / FP.len * 2) % 1; FP.at(ps[i] * FP.len, _o); FD.put(i, _o[0], _o[1], _o[2]); } FD.done(); const top = 4.0, bot = TK.y0 + lev / TK.cap * TK.h; seg(stream, TK.x, top, 0, TK.x, bot, 0); }
      uiT += dt; if (uiT > 0.15) { uiT = 0; drawRegs(false); scr(); setL(lbT, `Эталон сав: ${nf(level(), 2)} л`); }
    },
    read() {
      const Qs = QF(), r = [["Q1 / Q2 / Q3 / Q4", `${nf(Qs.Q1, 1)} / ${nf(Qs.Q2, 1)} / ${nf(Qs.Q3, 0)} / ${nf(Qs.Q4, 0)}`, "л/ц"], ["MPE доод / дээд бүс", `±5 / ±${hotW() ? 3 : 2}`, "%"], ["Төлөв", ph === "idle" ? "бэлэн" : ph === "drain" ? "юүлж байна" : `${cur} сорил`],
        ["Бодит зарцуулга Q", nf(Qa, 1), "л/ц"], ["Эталон эзэлхүүн V_эт", `${nf(Va, 2)} / ${Vt || "—"}`, "л"], ["Сорилын хугацаа", nf(tRun, 0), "с"], ["Тоолуурын заалт №1/№2/№3", regs.map((q) => nf(q.v, 2)).join(" / "), "л"]];
      for (const k of QPTS) if (res[k]) r.push([`${k}: E₁ / E₂ / E₃`, res[k].E.map((e) => nfs(e, 2)).join(" / "), "%"]);
      return r;
    },
    busy: () => ph !== "idle",
    snap: () => ({ res, lev, batch, reg: regs.map((q) => q.v) }),
    load(s) { if (!s) return; batch = s.batch | 0 || 1; makeErr(); res = s.res && typeof s.res === "object" ? s.res : {}; setLevel(fin(+s.lev)); if (Array.isArray(s.reg)) regs.forEach((r, i) => (r.v = fin(+s.reg[i]))); ph = "idle"; queue = []; drawRegs(true); cfgChart(); },
  };
  return I;
}

/* ======================= fire — спринклерийн систем ======================= */
// EN 12845: аюулын анги — эрчим D (мм/мин), тооцооны талбай A (м²), нэг хошууны max талбай, хамгийн бага даралт (бар), галын өсөлт α (кВт/с²)
const HZ = {
  LH: { n: "LH — бага аюул (оффис, сургууль)", D: 2.25, A: 84, As: 21, pmin: 0.7, K: 57, a: 0.0117, cont: "desk" },
  OH1: { n: "OH1 — дунд аюул 1 (эмнэлэг, зочид буудал)", D: 5.0, A: 72, As: 12, pmin: 0.35, K: 80, a: 0.0117, cont: "desk" },
  OH2: { n: "OH2 — дунд аюул 2 (жижиг дэлгүүр, зогсоол)", D: 5.0, A: 144, As: 12, pmin: 0.35, K: 80, a: 0.0469, cont: "rack" },
  OH3: { n: "OH3 — дунд аюул 3 (их дэлгүүр, үйлдвэр)", D: 5.0, A: 216, As: 12, pmin: 0.35, K: 80, a: 0.0469, cont: "rack" },
  HH: { n: "HHS — өндөр аюул, агуулах (10 мм/мин, 260 м²)", D: 10.0, A: 260, As: 9, pmin: 0.5, K: 115, a: 0.1876, cont: "rack" },
};
const DNID = { 25: 27.3, 32: 36.0, 40: 41.9, 50: 53.1, 65: 68.9, 80: 80.8, 100: 105.3, 150: 159.3 }, TEQ = { 25: 1.5, 32: 1.8, 40: 2.4, 50: 3.0, 65: 3.7, 80: 4.6, 100: 6.1, 150: 9.1 }, EEQ = { 25: 0.76, 32: 1.0, 40: 1.2, 50: 1.5, 65: 1.9, 80: 2.4, 100: 3.0, 150: 4.3 };
const hwP = (Q, d, L, C) => Q > 0 ? 6.05e5 * L * Math.pow(Q, 1.85) / (Math.pow(C, 1.85) * Math.pow(d, 4.87)) : 0; // бар (Q — л/мин, d — мм)
const dnBr = (n) => n <= 2 ? 25 : n <= 3 ? 32 : n <= 5 ? 40 : n <= 8 ? 50 : 65, dnMain = (Q) => Q <= 450 ? 50 : Q <= 800 ? 65 : Q <= 1300 ? 80 : Q <= 2600 ? 100 : 150;
const MAINS = { s: { n: "Хүчтэй (Ø300, гогцоо)", ps: 4.5, Qr: 2500, pr: 3.2 }, m: { n: "Дунд (Ø200)", ps: 3.6, Qr: 1500, pr: 2.2 }, w: { n: "Сул (Ø150, захын хороолол)", ps: 2.6, Qr: 900, pr: 1.2 } };

function FIRE(X) {
  const p = X.p, U = 1 / 1.7, WM = 20.4, DMm = 10.2, HC = 4.5, X0 = -7.6, Z0 = -3.0, YC = HC * U, YB = YC - 0.12;
  const xo = (m) => X0 + m * U, zo = (m) => Z0 + m * U;
  const steelM = X.mat("#94a3b8", { m: 0.6, r: 0.35 }), redP = X.mat("#b91c1c", { m: 0.3, r: 0.45 }), darkM = X.mat("#1f2937", { m: 0.4, r: 0.5 }), brass = X.mat("#c9a227", { m: 0.8, r: 0.3 });
  /* ---------- өрөө, насосны өрөө ---------- */
  X.add(X.box(WM * U, 0.04, DMm * U, X.mat("#d6d3d1", { r: 0.9 })), X0 + WM * U / 2, 0, Z0 + DMm * U / 2);
  X.add(X.box(WM * U + 0.12, YC + 0.1, 0.12, X.mat("#eef0f2", { r: 0.95 })), X0 + WM * U / 2 - 0.06, 0, Z0 - 0.06);
  X.add(X.box(0.12, YC + 0.1, DMm * U, X.mat("#eef0f2", { r: 0.95 })), X0 - 0.06, 0, Z0 + DMm * U / 2);
  X.tag(X.add(X.box(WM * U, 0.03, 0.06, X.mat("#64748b")), X0 + WM * U / 2, YC, Z0 + 0.03), "Таазны түвшин H = 4.5 м (таазыг харуулаагүй)");
  const cont = new T.Group(); X.add(cont, 0, 0, 0);
  const pr = new T.Group(); X.add(pr, 0, 0, 0);
  { const tk = X.cyl(0.8, 0.8, 2.4, "#cbd5e1", { m: 0.4, r: 0.4 }); X.add(tk, 7.2, 0, -2.2); X.tag(tk, "Галын усны нөөцийн сав (EN 12845: 60 мин × Q)");
    const sk = X.box(1.4, 0.1, 0.8, darkM); X.add(sk, 5.6, 0, -1.6); const vol = X.cyl(0.3, 0.3, 0.32, redP); vol.rotation.x = Math.PI / 2; X.add(vol, 5.25, 0.42, -1.75); vol.rotation.x = Math.PI / 2; const mo = X.cyl(0.24, 0.24, 0.7, redP); mo.rotation.z = Math.PI / 2; X.add(mo, 6.2, 0.42, -1.6); mo.rotation.z = Math.PI / 2;
    const jk = X.cyl(0.1, 0.1, 0.45, "#991b1b"); X.add(jk, 5.9, 0.1, -1.15); X.tag(vol, "Галын насос (EN 12845, цахилгаан/дизель) + жокей насос"); X.tag(sk, "Насосны суурь"); }
  const cab = X.device({ w: 1.0, h: 1.6, d: 0.4, color: "#dc2626", screen: { w: 0.85, h: 0.6, y: 1.2, px: 300, bg: "#1a0606", fg: "#fca5a5" } }); X.add(cab.g, 6.3, 0, -3.0); X.tag(cab.g, "Насосны удирдлага / галын дохиоллын самбар");
  const hyd = new T.Group(); X.add(hyd, 7.3, 0, 2.3); { hyd.add(X.cyl(0.18, 0.22, 0.9, "#dc2626", { r: 0.4 })); const cp = X.sphere(0.2, "#dc2626", { seg: 14 }); cp.position.y = 0.9; hyd.add(cp); const ou = X.cyl(0.08, 0.08, 0.25, "#dc2626"); ou.rotation.x = Math.PI / 2; ou.position.set(0, 0.6, 0.05); hyd.add(ou); } X.tag(hyd, "Урсгалын гидрант №1 (2½″ = 63.5 мм гаралт, Пито хэмжүүр)");
  const hyd2 = new T.Group(); X.add(hyd2, 5.3, 0, 2.6); { hyd2.add(X.cyl(0.15, 0.18, 0.8, "#dc2626", { r: 0.4 })); } X.tag(hyd2, "Даралтын гидрант №2 (статик / үлдэгдэл даралт)");
  const gH = gauge(X, 0.2, { max: 6, unit: "бар", title: "№2", red: 5 }); X.add(gH.g, 5.3, 0.8 + 0.39 + 0.02, 2.6);
  // тэжээлийн хоолой: насос → өрөөний ард → босоо шугам
  const RX = X0 + 0.3, RZ = Z0 + 0.3;
  pipeRun(X, X.g, [[5.25, 0.42, -1.6], [5.25, 0.25, -1.6], [5.25, 0.25, Z0 - 0.35], [RX, 0.25, Z0 - 0.35], [RX, 0.25, RZ]], 0.09, redP);
  const riser = X.add(X.cyl(0.09, 0.09, 1, redP), 0, 0, 0); seg(riser, RX, 0.25, RZ, RX, YB, RZ); X.tag(riser, "Босоо шугам DN100");
  const av = new T.Group(); X.add(av, RX, 0.7, RZ); { const b = X.box(0.32, 0.5, 0.3, "#dc2626", { m: 0.3 }); av.add(b); const gg = X.cyl(0.08, 0.08, 0.05, "#f8fafc"); gg.rotation.x = Math.PI / 2; gg.position.set(0, 0.35, 0.16); av.add(gg); const bell = X.sphere(0.12, brass, { seg: 12 }); bell.position.set(0.35, 0.6, 0); av.add(bell); } X.tag(av, "Хяналт-дохиоллын хавхлага (alarm valve), урсгалын мэдрэгч, усан хонх");
  const lbAV = X.label("Дохиоллын хавхлага", [RX + 0.1, 1.45, RZ + 0.3]), lbF = X.label("", [0, 1, 0]), lbHy = X.label("Гидрант №1", [6.5, 1.5, 2.3]);
  /* ---------- сүлжээ (аюулын ангиас хамаарна) ---------- */
  lbF.show(false);
  const net = new T.Group(); X.add(net, 0, 0, 0); let SPR = [], G = null;
  const bulbM = own(X, "#ef4444", { op: 0.8, r: 0.1, e: "#ef4444", ei: 0.4 }); bulbM.userData.shared = true;
  function layout() { const H = HZ[p.hz], S = Math.sqrt(H.As), ns = Math.ceil(WM / S - 1e-9), nb = Math.ceil(DMm / S - 1e-9); return { ns, nb, Sx: WM / ns, Sz: DMm / nb }; }
  function buildNet() {
    clearG(net); clearG(cont); G = layout(); SPR = [];
    const { ns, nb, Sx, Sz } = G, zLast = Sz * (nb - 0.5), cm = X.cyl(0.07, 0.07, 1, redP); net.add(cm); seg(cm, RX, YB, RZ, RX, YB, zo(zLast)); X.tag(cm, "Хөндлөн магистраль (cross main)");
    for (let b = 0; b < nb; b++) { const z = zo(Sz * (b + 0.5)), br = X.cyl(0.045, 0.045, 1, redP); net.add(br); seg(br, RX, YB, z, xo(Sx * (ns - 0.5)), YB, z); X.tag(br, `Салбар шугам ${b + 1} (range pipe)`);
      for (let j = 0; j < ns; j++) { const x = xo(Sx * (j + 0.5)), hd = X.cyl(0.035, 0.03, 0.08, brass); net.add(hd); hd.position.set(x, YB - 0.12, z); const df = X.cyl(0.07, 0.07, 0.012, brass); net.add(df); df.position.set(x, YB - 0.17, z); const bl = X.cyl(0.012, 0.012, 0.06, bulbM); net.add(bl); bl.position.set(x, YB - 0.16, z);
        X.tag(hd, `Спринклер K${p.K}, 68 °C колбо (RTI ${p.rti}) — салбар ${b + 1}, №${j + 1}`); SPR.push({ x, z, xm: Sx * (j + 0.5), zm: Sz * (b + 0.5), bl, Tb: 20, act: false, ta: 0 }); } }
    const H = HZ[p.hz];
    if (H.cont === "desk") { for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const x = -6 + i * 2.6, z = -1.4 + k * 2.4; const d = X.box(1.2, 0.05, 0.7, "#b7895a"); cont.add(d); d.position.set(x, 0.42, z); const l = X.box(1.1, 0.42, 0.6, "#94a3b8"); cont.add(l); l.position.set(x, 0, z); } }
    else for (let i = 0; i < 4; i++) { const x = -5.6 + i * 2.6; for (let lv = 0; lv < 3; lv++) { const sh = X.box(1.8, 0.04, 0.9, steelM); cont.add(sh); sh.position.set(x, 0.05 + lv * 0.55, -0.2); const bx = X.box(1.6, 0.4, 0.8, lv % 2 ? "#c08a4a" : "#d9a066"); cont.add(bx); bx.position.set(x, 0.09 + lv * 0.55, -0.2); } for (const dx of [-0.88, 0.88]) for (const dz of [-0.62, 0.22]) { const po = X.box(0.05, 1.7, 0.05, "#1d4ed8"); cont.add(po); po.position.set(x + dx, 0, dz); } }
    cont.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  }
  /* ---------- гидравлик тооцоо ---------- */
  let D = null, hydT = null, pump = null;
  function calc() {
    const H = HZ[p.hz], K = +p.K, C = +p.C, { ns, nb, Sx, Sz } = G, As = Sx * Sz, rows = [];
    const nTot = ns * nb, n = Math.min(nTot, Math.ceil(H.A / As)), nps = Math.min(ns, Math.ceil(1.2 * Math.sqrt(H.A) / Sx)), nbr = Math.min(nb, Math.ceil(n / nps));
    let p1 = Math.max(H.pmin, (H.D * As / K) ** 2), pp = p1, Q = K * Math.sqrt(p1); const q1 = Q; rows.push(["Хамгийн алслагдсан хошуу", Q, p1, "—", `q = K√p = ${K}·√${nf(p1, 2)}; D = ${nf(Q / As, 2)} мм/мин ≥ ${H.D}`]);
    for (let j = 2; j <= nps; j++) { const dn = dnBr(j - 1); pp += hwP(Q, DNID[dn], Sx, C); const qj = K * Math.sqrt(pp); Q += qj; }
    let dn = dnBr(nps); pp += hwP(Q, DNID[dn], (ns - nps) * Sx + Sx / 2 + TEQ[dn], C); rows.push([`Салбар ${nb} → магистраль (${nps} хошуу)`, Q, pp, dn, "салбар"]);
    const Kb = Q / Math.sqrt(pp); let Qt = Q, pj = pp;
    for (let b = 2; b <= nbr; b++) { const dm = dnMain(Qt); pj += hwP(Qt, DNID[dm], Sz, C); const share = b === nbr ? clamp((n - (nbr - 1) * nps) / nps, 0.2, 1) : 1, qb = Kb * share * Math.sqrt(pj); Qt += qb; rows.push([`Салбар ${nb - b + 1} уулзвар`, Qt, pj, dm, `+${nf(qb, 0)} л/мин`]); }
    let dm = dnMain(Qt); pj += hwP(Qt, DNID[dm], (nb - nbr) * Sz + Sz / 2 + EEQ[dm], C); rows.push(["Магистраль → босоо шугамын орой", Qt, pj, dm, ""]);
    const dr = Math.max(100, dnMain(Qt)), dz = YB / U - 0.25 / U; pj += hwP(Qt, DNID[dr], dz + 2 * EEQ[dr], C) + 0.0979 * dz; const pAV = pj; pj += 0.15 * (Qt / 1500) ** 1.85; rows.push(["Дохиоллын хавхлага (босоо шугамын суурь)", Qt, pj, dr, `статик ${nf(0.0979 * dz, 2)} бар + хавхлага`]);
    const ds = Math.max(100, dnMain(Qt)); pj += hwP(Qt, DNID[ds], 28 + 3 * EEQ[ds], C); rows.push(["Насосны гаралт (тооцооны цэг)", Qt, pj, ds, "28 м + 3 тохой"]);
    const vmax = Math.max(...[[Qt, ds], [Qt, dr], [q1, 25]].map(([q, d]) => q / 60000 / (Math.PI * (DNID[d] / 1000) ** 2 / 4)));
    D = { H, K, C, As, n, nps, nbr, ns, nb, Sx, Sz, p1, q1, Qd: Qt, pd: pj, pst: 0.0979 * dz, rows, vmax, flowing: Math.min(n, nps * nbr), dens: q1 / As };
    sizePump();
  }
  const mainTrue = (Q) => { const m = MAINS[p.ms]; return m.ps - (m.ps - m.pr) * Math.pow(Math.max(0, Q) / m.Qr, 1.85); };
  const base = (Q) => p.src === "tank" ? 0.2 : mainTrue(Q);
  const pumpP = (Q) => pump ? pump.p0 * (1 - 0.1304 * (Q / pump.Qn) ** 2) : 0;
  const avail = (Q) => base(Q) + (p.src === "town" ? 0 : pumpP(Q));
  function sizePump() { if (p.src === "town") { pump = null; return; } const Qn = Math.ceil(D.Qd / 50) * 50, pn = Math.max(1, Math.ceil((D.pd - base(D.Qd) + 0.3) * 2) / 2); pump = { Qn, pn, p0: 1.15 * pn, P: pn * 1e5 * Qn / 60000 / 0.65 / 1000 }; }
  const sysP = (Q, nAct) => D.pst + (D.pd - D.pst - D.p1) * Math.pow(Q / D.Qd, 1.85) + (Q / (nAct * D.K)) ** 2;
  function opPoint(nAct) { let lo = 0, hi = 20000; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (avail(m) - sysP(m, nAct) > 0) lo = m; else hi = m; } return lo; }
  /* ---------- график ---------- */
  function cfgChart() {
    const Qm = Math.max(D.Qd * 1.7, hydT ? hydT.QF * 1.1 : 0, 600), N = 30, sup = [], sp2 = [], sys = [];
    for (let i = 0; i <= N; i++) { const Q = Qm * i / N; if (p.src === "tank") sup.push([+Q.toFixed(0), 0.2]); else if (hydT) { const pq = hydT.ps - (hydT.ps - hydT.pr) * Math.pow(Q / hydT.QF, 1.85); sup.push([+Q.toFixed(0), +pq.toFixed(3)]); }
      if (p.src !== "town" && pump) sp2.push([+Q.toFixed(0), +((p.src === "tank" ? 0.2 : hydT ? hydT.ps - (hydT.ps - hydT.pr) * Math.pow(Q / hydT.QF, 1.85) : mainTrue(Q)) + pumpP(Q)).toFixed(3)]);
      sys.push([+Q.toFixed(0), +(D.pst + (D.pd - D.pst) * Math.pow(Q / D.Qd, 1.85)).toFixed(3)]); }
    X.chartCfg({ xr: [0, +Qm.toFixed(0)], yr: [0, +Math.max(D.pd * 1.4, hydT ? hydT.ps + 0.5 : 0, pump ? pump.p0 * 1.2 + (p.src === "tank" ? 0 : MAINS[p.ms].ps) : 0, 4).toFixed(1)] });
    X.plotSet(0, sup.filter((q) => q[1] > -1)); X.plotSet(1, sp2); X.plotSet(2, sys); X.plotSet(3, [[+D.Qd.toFixed(0), +D.pd.toFixed(3)]]);
  }
  /* ---------- гал, шүршилт ---------- */
  const flG = new T.Group(); X.add(flG, 0, 0, 0); const fM1 = basic(X, { c: "#fb923c", op: 0.7, add: true }), fM2 = basic(X, { c: "#fde047", op: 0.75, add: true });
  const fo = new T.Mesh(new T.ConeGeometry(0.4, 1, 16, 1, true), fM1), fi = new T.Mesh(new T.ConeGeometry(0.22, 0.7, 16, 1, true), fM2); fo.position.y = 0.5; fi.position.y = 0.35; flG.add(fo, fi); flG.visible = false;
  const fuel = X.add(X.box(0.7, 0.2, 0.6, "#6b4423"), 0, 0, 0); fuel.visible = false;
  const smoke = X.add(new T.Mesh(new T.CylinderGeometry(1, 1, 0.25, 24, 1, true), basic(X, { c: "#475569", op: 0.25 })), 0, 0, 0); smoke.visible = false;
  const NSP = 8, PPS = 22, SPD = dots(X, NSP * PPS, 0.045, "#0ea5e9", { ei: 0.5, op: 0.9 }); X.add(SPD.im, 0, 0, 0); const sDir = new Float32Array(NSP * PPS * 3), sPh = new Float32Array(NSP * PPS);
  { const r = rng(42); for (let i = 0; i < NSP * PPS; i++) { const a = r() * TAU, s = 0.3 + r() * 1.1; sDir[i * 3] = Math.cos(a) * s; sDir[i * 3 + 1] = -0.4 - r() * 0.8; sDir[i * 3 + 2] = Math.sin(a) * s; sPh[i] = r(); } }
  const HS = dots(X, 40, 0.045, "#bfdbfe", { ei: 0.4 }); X.add(HS.im, 0, 0, 0); const hPh = new Float32Array(40); for (let i = 0; i < 40; i++) hPh[i] = i / 40;
  let fire = false, tF = 0, Qh = 0, Qact = 0, tA = -1, nAct = 0, Qw = 0, pw = 0, hydAnim = -1, scrK = "", fpos = [0, 0], firstAct = null, uiT = 0;
  function firePos() { const { ns, nb, Sx, Sz } = G; if (p.fl === "remote") return [Sx * (ns - 1.0), Sz * (nb - 0.7)]; if (p.fl === "near") return [Sx * 1.0, Sz * 0.8]; return [WM / 2 + 0.6, DMm / 2 + 0.4]; }
  function startFire() { if (fire) { stopFire(); return; } SPR.forEach((s) => { s.Tb = 20; s.act = false; s.bl.visible = true; }); fpos = firePos(); fire = true; tF = 0; tA = -1; nAct = 0; Qact = 0; Qw = 0; firstAct = null;
    flG.position.set(xo(fpos[0]), 0.2, zo(fpos[1])); fuel.position.set(xo(fpos[0]), 0.0, zo(fpos[1])); fuel.visible = flG.visible = true; X.act("fire", { n: "Галыг унтраах / зогсоох", on: true }); X.step(4); }
  function stopFire() { fire = false; flG.visible = fuel.visible = smoke.visible = false; for (let i = 0; i < NSP * PPS; i++) SPD.hide(i); SPD.done(); X.act("fire", { n: "Гал тавих (t² гал)", on: false }); }
  function fireStep(h) {
    const H = D.H, Hc = HC - 0.5, rti = +p.rti, w = Qw > 0 ? Qw / Math.max(1, nAct) / D.As / 60 : 0;
    tF += h; Qh = tA < 0 ? H.a * tF * tF : Qact * Math.exp(-(tF - tA) / (3.0 * Math.pow(Math.max(w, 0.02), -1.85))); Qh = Math.min(Qh, H.cont === "rack" ? 8000 : 3000);
    for (const s of SPR) { if (s.act) continue; const r = Math.hypot(s.xm - fpos[0], s.zm - fpos[1]); const dT = r / Hc <= 0.18 ? 16.9 * Math.pow(Qh, 2 / 3) / Math.pow(Hc, 5 / 3) : 5.38 * Math.pow(Qh / r, 2 / 3) / Hc, u = r / Hc <= 0.15 ? 0.96 * Math.pow(Qh / Hc, 1 / 3) : 0.195 * Math.pow(Qh, 1 / 3) * Math.sqrt(Hc) / Math.pow(r, 5 / 6), Tg = 20 + dT;
      s.Tb = Tg + (s.Tb - Tg) * Math.exp(-h * Math.sqrt(Math.max(u, 1e-3)) / rti);
      if (s.Tb >= 68) { s.act = true; s.ta = tF; s.bl.visible = false; nAct++; if (tA < 0) { tA = tF; Qact = Qh; firstAct = { t: tF, Q: Qh, r }; X.note(`Анхны спринклер ${nf(tF, 0)} с-д идэвхжлээ (HRR ≈ ${nf(Qh, 0)} кВт)`); X.step(4); } } }
    if (nAct > 0) { Qw = opPoint(nAct); pw = (Qw / (nAct * D.K)) ** 2; }
    if (tA >= 0 && Qh < 30) { X.result(`Гал унтарлаа: анхны хошуу <b>${nf(firstAct.t, 0)} с</b>-д (r = ${nf(firstAct.r, 1)} м, HRR ${nf(firstAct.Q, 0)} кВт), нийт ${nAct} хошуу идэвхжиж Q = ${nf(Qw, 0)} л/мин, хошуу дахь p ≈ ${nf(pw, 2)} бар. ${nAct <= D.flowing ? "Идэвхжсэн хошууны тоо тооцооны талбайн хүрээнд ✓" : "Тооцооны талбайгаас олон хошуу нээгдсэн — тэжээл хүрэлцэх эсэхийг шалга!"}`); X.row(["Галын туршилт", nf(Qw, 0), nf(pw, 2), "—", "—", `${nAct} хошуу, t₁ = ${nf(firstAct.t, 0)} с, ${p.fl}`]); stopFire(); X.step(5); }
  }
  function hydrantTest() {
    const m = MAINS[p.ms]; let Q = 1000; for (let i = 0; i < 40; i++) { const pm = mainTrue(Q), ppit = Math.max(0.01, pm * 0.88) * 100; Q = lerp(Q, 241.7 * Math.sqrt(ppit), 0.5); }
    const r = rng(77 + Object.keys(MAINS).indexOf(p.ms)), ps = m.ps + 0.03 * gss(r), prr = mainTrue(Q) + 0.03 * gss(r), ppit = mainTrue(Q) * 0.88;
    hydT = { ps, pr: prr, QF: Q, ppit }; hydAnim = 0;
    X.row(["Гидрант: статик p_s", "0", nf(ps, 2), "—", "—", "№2 гидрант, урсгалгүй"]); X.row(["Гидрант: урсгал Q_F", nf(Q, 0), nf(prr, 2), "63.5 мм", "—", `Пито p = ${nf(ppit * 100, 0)} кПа → Q = 0.0666·c·d²·√p`]);
    const Q14 = Q * Math.pow((ps - 1.4) / Math.max(0.05, ps - prr), 0.54); X.step(1);
    X.note(`Тэжээлийн муруй: p_s = ${nf(ps, 2)} бар, ${nf(Q, 0)} л/мин-д p_r = ${nf(prr, 2)} бар (1.4 бар-д ≈ ${nf(Q14, 0)} л/мин)`); cfgChart();
  }
  function verdict() { const ok = avail(D.Qd) >= D.pd - 1e-6, v = D.vmax;
    X.result(`${D.H.n}: эрчим ${D.H.D} мм/мин, тооцооны талбай ${D.H.A} м² → ${D.n} хошуу (A_s = ${nf(D.As, 1)} м², ${D.nps} хошуу × ${D.nbr} салбар). Алслагдсан хошуу q = ${nf(D.q1, 0)} л/мин, p = ${nf(D.p1, 2)} бар; <b>шаардлага: Q = ${nf(D.Qd, 0)} л/мин, p = ${nf(D.pd, 2)} бар</b> (насосны гаралт). ` +
      (p.src === "town" ? (hydT ? `Хотын шугам ${nf(D.Qd, 0)} л/мин-д ${nf(hydT.ps - (hydT.ps - hydT.pr) * Math.pow(D.Qd / hydT.QF, 1.85), 2)} бар өгнө → ` : "Гидрантын сорил хийгээгүй — тэжээлийн муруй тодорхойгүй. ") : `Насос: <b>Q_n = ${pump.Qn} л/мин, p_n = ${nf(pump.pn, 1)} бар</b>, N ≈ ${nf(pump.P, 1)} кВт (η = 0.65); 140 % зарцуулгад ${nf(pumpP(1.4 * pump.Qn) / pump.pn * 100, 0)} % ≥ 70 % ✓. `) +
      `<b>${ok ? "Тэжээл шаардлагыг хангана ✓" : "Тэжээл ХҮРЭЛЦЭХГҮЙ ✗ — насос нэмэх / хоолойг томруулах"}</b>. Хурд max ${nf(v, 1)} м/с ${v <= 6 ? "✓" : "(> 6 м/с — хавхлагын орчимд хэт их)"}.`);
    return ok; }
  function scr() { const L = fire ? [tA < 0 ? "ГАЛ — ДОХИО" : "СПРИНКЛЕР АЖИЛЛАЖ БАЙНА", `t = ${nf(tF, 0)} с  HRR ${nf(Qh, 0)} кВт`, `хошуу ${nAct} · Q ${nf(Qw, 0)} л/мин`] : ["ХЭВИЙН", `p_систем ${nf(avail(0), 1)} бар`, pump ? `насос ${pump.Qn} л/мин / ${nf(pump.pn, 1)} бар` : "насосгүй"], k = L.join("|"); if (k !== scrK) { scrK = k; cab.scr.set(L); } }
  function rebuild() { stopFire(); buildNet(); calc(); cfgChart(); }
  const I = {
    title: "Спринклерийн систем: гидравлик тооцоо, насосны ажлын цэг, идэвхжилт, тэжээлийн сорил",
    goal: "Оффис/агуулахын <b>спринклерийн сүлжээ</b>-г EN 12845-ын аюулын ангиар (эрчим, тооцооны талбай) тооцож, хамгийн алслагдсан хошуунаас эхлэн <b>q = K·√p</b> ба <b>Хазен–Вильямс</b>-аар зарцуулга, даралтыг нэмж насосны гаралт дахь шаардлагыг (Q, p) тодорхойлно; <b>гидрантын Пито сорил</b>-оор хотын шугамын тэжээлийн муруйг гаргаж шаардлага–тэжээлийг харьцуулан насос сонгоно; t² галд <b>шилэн колбо (68 °C)</b>-ны идэвхжилтийг загварчилна.",
    kit: ["Өрөөний загвар 20.4 × 10.2 м, тааз 4.5 м; салбар/хөндлөн магистраль (ган, C = 120)", "Спринклер K57/K80/K115, 68 °C шилэн колбо (RTI 50 / 110)", "Дохиоллын хавхлага, урсгалын мэдрэгч, усан хонх; галын насос + жокей насос, нөөцийн сав", "Галын гидрант 2 ш, Пито хэмжүүр, манометр (NFPA 291)"],
    theory: `<p><b>Тооцооны үндэс</b> (EN 12845 / NFPA 13): аюулын анги → эрчим D (мм/мин = л/(мин·м²)) ба тооцооны талбай A. LH: 2.25/84, OH1: 5.0/72, OH2: 5.0/144, OH3: 5.0/216, HHS: 10/260. Нэг хошууны талбай A<sub>s</sub> ≤ 21 (LH), 12 (OH), 9 м² (HH). Тооцооны талбайн урт тал салбарын дагуу ≥ 1.2√A.</p>
<p><b>Хошуу</b>: q = K·√p (л/мин, бар); q ≥ D·A<sub>s</sub>, p ≥ p<sub>min</sub> (LH 0.7, OH 0.35, HH 0.5 бар). <b>Хазен–Вильямс</b> (EN 12845): Δp = 6.05·10⁵·L·Q<sup>1.85</sup>/(C<sup>1.85</sup>·d<sup>4.87</sup>) бар, C = 120 (ган), L-д холбох хэрэгслийн эквивалент урт нэмнэ. Салбар бүрийн эквивалент K<sub>b</sub> = Q<sub>b</sub>/√p<sub>b</sub> — дараагийн ижил салбарын урсгал K<sub>b</sub>√p. Өндрийн зөрүү 0.098 бар/м.</p>
<p><b>Тэжээлийн муруй</b> (NFPA 291): гидрант №2 дээр статик p<sub>s</sub>, №1-ийг нээж Пито даралтаар Q = 0.0666·c·d²·√p (л/мин, мм, кПа; c ≈ 0.9), тэр үеийн үлдэгдэл p<sub>r</sub>; Q<sub>R</sub> = Q<sub>F</sub>·((p<sub>s</sub> − p<sub>R</sub>)/(p<sub>s</sub> − p<sub>r</sub>))<sup>0.54</sup>. Насос: нэрлэсэн цэг (Q<sub>n</sub>, p<sub>n</sub>), 140 % зарцуулгад ≥ 70 % даралт.</p>
<p><b>Идэвхжилт</b>: t² гал Q̇ = α·t²; таазны урсгал (Алперт): ΔT = 16.9·Q̇<sup>2/3</sup>/H<sup>5/3</sup> (r/H ≤ 0.18), 5.38·(Q̇/r)<sup>2/3</sup>/H; колбо dT<sub>b</sub>/dt = √u·(T<sub>g</sub> − T<sub>b</sub>)/RTI, T<sub>b</sub> = 68 °C үед хагарна. Унтраалт (Эванс): Q̇ = Q̇<sub>act</sub>·exp(−t/(3.0·w″<sup>−1.85</sup>)).</p>`,
    safety: "Спринклерийн системийг засварлах үед хэсгийн хаалтыг хааж, галын албанд мэдэгдэн, хамгаалалтгүй үеийн нэмэлт хяналт тавина. Гидрантын сорилын үед урсгалын тийрэлт хүчтэй — хүн, машиныг зайлуулж, шугамыг аажмаар нээж хаана (гидравлик цохилт). Насосны өрөөнд эргэлдэх эд ангид хүрэхгүй; дизель насосны яндангийн хийнээс сэрэмжил.",
    steps: ["Аюулын анги, хошууны K, хоолойн C-г сонгож сүлжээний бүдүүвчийг тогтоо", "Гидрантын урсгалын сорилоор хотын шугамын тэжээлийн муруйг гарга", "Алслагдсан хошуунаас эхлэн гидравлик тооцоо хий (хүснэгт)", "Шаардлага–тэжээлийг графикаар харьцуулж насос сонго", "Гал тавьж колбоны идэвхжилт, шүршилтийг ажигла", "Дүгнэлт: идэвхжсэн хошуу, ус, даралт хангалттай эсэх"],
    params: [
      { k: "hz", n: "Аюулын анги (EN 12845)", opts: Object.keys(HZ).map((k) => [k, HZ[k].n]), v: "OH1" },
      { k: "K", n: "Хошууны K-фактор", opts: [["57", "K57 (15 мм)"], ["80", "K80 (20 мм)"], ["115", "K115 (½″ том)"]], v: "80" },
      { k: "C", n: "Хазен–Вильямсын C", opts: [["120", "C = 120 (ган, шинэ)"], ["100", "C = 100 (хуучирсан ган)"], ["140", "C = 140 (CPVC / зэс)"]], v: "120" },
      { k: "src", n: "Усны эх үүсвэр", opts: [["town", "Хотын шугам (шууд)"], ["townpump", "Хотын шугам + галын насос"], ["tank", "Нөөцийн сав + галын насос"]], v: "townpump" },
      { k: "ms", n: "Хотын шугамын чадал", opts: Object.keys(MAINS).map((k) => [k, MAINS[k].n]), v: "m" },
      { k: "fl", n: "Галын байршил", opts: [["remote", "Хамгийн алслагдсан хэсэг"], ["center", "Өрөөний төв"], ["near", "Босоо шугамын ойр"]], v: "center" },
      { k: "rti", n: "Колбоны мэдрэмж RTI", opts: [["50", "Хурдан (RTI 50 м½с½)"], ["110", "Стандарт (RTI 110)"]], v: "50" },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [["1", "×1"], ["5", "×5"], ["20", "×20"]], v: "5" },
    ],
    actions: [{ k: "hyd", n: "Гидрантын урсгалын сорил", icon: "drop" }, { k: "calc", n: "Гидравлик тооцоо (хүснэгт)", icon: "board", pri: true }, { k: "ver", n: "Шаардлага–тэжээл: дүгнэх", icon: "check" }, { k: "fire", n: "Гал тавих (t² гал)", icon: "fire" }],
    chart: { x: "Зарцуулга Q, л/мин", y: "Даралт p, бар", type: "both", series: [{ n: "тэжээл (хот / сав)", c: "#16a34a" }, { n: "тэжээл + насос", c: "#2563eb" }, { n: "системийн шаардлага", c: "#dc2626" }, { n: "тооцооны цэг", c: "#7c3aed" }] },
    cols: ["Цэг", "Q, л/мин", "p, бар", "DN", "v, м/с", "Тайлбар"],
    view: { pos: [0.0, 8.8, 15.2], target: [-0.2, 1.0, -0.4] },
    reset() { X.clearRows(); X.result(null); hydT = null; hydAnim = -1; rebuild(); scr(); },
    onParam(k) {
      if (k === "spd") return;
      if (k === "hz") { X.setParam("K", String(HZ[p.hz].K)); X.step(0); }
      if (k === "ms") { hydT = null; X.note("Шинэ шугам — гидрантын сорилыг дахин хийнэ үү"); }
      if (k === "fl" || k === "rti") { if (fire) stopFire(); X.step(4); return; }
      if (k === "hz") rebuild(); else { stopFire(); calc(); cfgChart(); }
      if (k === "K" || k === "C") X.step(0);
    },
    onAction(k) {
      if (k === "hyd") { if (p.src === "tank") X.note("Эх үүсвэр — сав; гидрантын сорил хотын шугамыг үнэлэхэд хэрэглэгдэнэ"); hydrantTest(); return; }
      if (k === "calc") { calc(); for (const r of D.rows) { const d = r[3] === "—" ? 0 : DNID[r[3]]; X.row([r[0], nf(r[1], 0), nf(r[2], 2), r[3] === "—" ? "—" : "DN" + r[3], d ? nf(r[1] / 60000 / (Math.PI * (d / 1000) ** 2 / 4), 2) : "—", r[4]]); }
        if (pump) X.row(["Галын насос (сонгосон)", String(pump.Qn), nf(pump.pn, 1), "—", "—", `N ≈ ${nf(pump.P, 1)} кВт, хаалттай даралт ${nf(pump.p0, 2)} бар`]); X.step(2); cfgChart(); return; }
      if (k === "ver") { const ok = verdict(); X.step(3); if (!hydT && p.src !== "tank") X.note("Хотын шугамын тэжээлийн муруйг гидрантын сорилоор тодорхойлоогүй байна", true); return; }
      if (k === "fire") { startFire(); return; }
    },
    tick(dt, tt) {
      const sp = +p.spd || 1, h = Math.min(dt, 0.1) * sp;
      if (fire) fireStep(h);
      if (flG.visible) { const s = Math.pow(Math.max(Qh, 5), 0.4) * 0.235 - 0.6, Lf = clamp(s * U, 0.12, YC * 0.85); flG.scale.set(clamp(Lf * 0.9, 0.3, 1.4), Lf * (0.9 + 0.1 * Math.sin(tt * 17)), clamp(Lf * 0.9, 0.3, 1.4)); smoke.visible = Qh > 80; if (smoke.visible) { const R = clamp(Math.sqrt(Qh) / 40, 0.4, 3.5); smoke.scale.set(R, 1, R); smoke.position.set(flG.position.x, YC - 0.25, flG.position.z); } }
      // шүршилт
      const act = SPR.filter((s) => s.act).slice(0, NSP), flow = fire && act.length > 0;
      for (let k = 0; k < NSP; k++) { const s = act[k]; for (let j = 0; j < PPS; j++) { const i = k * PPS + j; if (!flow || !s) { SPD.hide(i); continue; } sPh[i] = (sPh[i] + dt * 1.4) % 1; const t = sPh[i], vx = sDir[i * 3], vy = sDir[i * 3 + 1], vz = sDir[i * 3 + 2], y = YB - 0.17 + vy * t * 1.2 - 2.5 * t * t; SPD.put(i, s.x + vx * t, Math.max(0.05, y), s.z + vz * t); } }
      SPD.done();
      if (hydAnim >= 0) { hydAnim += dt; const on = hydAnim < 4; for (let i = 0; i < 40; i++) { if (!on) { HS.hide(i); continue; } hPh[i] = (hPh[i] + dt * 1.6) % 1; const t = hPh[i]; HS.put(i, 7.3, Math.max(0.03, 0.6 + 1.2 * t - 1.6 * t * t), 2.45 + t * 1.1); } HS.done(); if (!on) hydAnim = -1; gH.set(on && hydT ? hydT.pr : hydT ? hydT.ps : MAINS[p.ms].ps); }
      uiT += dt; if (uiT > 0.2) { uiT = 0; scr(); if (hydAnim < 0) gH.set(hydT ? hydT.ps : MAINS[p.ms].ps); setL(lbF, fire ? `HRR ${nf(Qh, 0)} кВт · хошуу ${nAct}` : ""); lbF.show(fire); if (fire) lbF.pos = [flG.position.x, 1.6, flG.position.z + 0.4]; }
    },
    read() {
      if (!D) return [];
      const r = [["Эрчим D / талбай A", `${D.H.D} мм/мин / ${D.H.A} м²`], ["Хошууны тор", `${D.ns} × ${D.nb}, ${nf(D.Sx, 2)} × ${nf(D.Sz, 2)} м (A_s ${nf(D.As, 1)} м²)`], ["Тооцооны хошуу", `${D.n} (${D.nps} × ${D.nbr} салбар)`],
        ["Алслагдсан хошуу q / p", `${nf(D.q1, 0)} л/мин / ${nf(D.p1, 2)} бар`], ["Шаардлага (насосны гаралт)", `${nf(D.Qd, 0)} л/мин, ${nf(D.pd, 2)} бар`], ["Тэжээл тухайн Q-д", `${nf(avail(D.Qd), 2)} бар ${avail(D.Qd) >= D.pd ? "✓" : "✗"}`],
        ["Насос", pump ? `${pump.Qn} л/мин × ${nf(pump.pn, 1)} бар, ${nf(pump.P, 1)} кВт` : "—"], ["Гидрантын сорил", hydT ? `p_s ${nf(hydT.ps, 2)}, Q_F ${nf(hydT.QF, 0)} л/мин @ ${nf(hydT.pr, 2)} бар` : "хийгээгүй"]];
      if (fire || tA >= 0) r.push(["Галын хугацаа / HRR", `${nf(tF, 0)} с / ${nf(Qh, 0)} кВт`], ["Идэвхжсэн хошуу", `${nAct}${firstAct ? `, эхнийх ${nf(firstAct.t, 0)} с` : ""}`], ["Ус Q / хошуунд p", nAct ? `${nf(Qw, 0)} л/мин / ${nf(pw, 2)} бар` : "—"]);
      const hot = SPR.reduce((m, s) => Math.max(m, s.Tb), 20); if (fire) r.push(["Хамгийн халуун колбо", nf(hot, 1), "°C"]);
      return r;
    },
    busy: () => fire || hydAnim >= 0,
    dispose() { bulbM.dispose(); },
    snap: () => ({ hyd: hydT }),
    load(s) { if (!s) return; hydT = s.hyd && Number.isFinite(+s.hyd.QF) ? s.hyd : null; stopFire(); calc(); cfgChart(); },
  };
  return I;
}

/* ======================= бүртгэл ======================= */
const MODES = { cold: COLD, hot: HOT, pipe: PIPE, mat: MAT, fix: FIX, meter: METER, fire: FIRE };
SG.sim("plumb", (X, mode) => (MODES[mode] || COLD)(X));
})();
