/* surgalt.mn — лабораторийн хөдөлгүүр «neng»: шинэ (сэргээгдэх) эрчим хүчний инженерчлэл — Монголын нөхцөлд (их сургуулийн түвшин).
   pv     — хүйтэн уур амьсгал дахь PV: T_min (−40 °C)-д Voc өсөлт → стрингийн N_max/N_min (IEC 62548), хоёр нүүрт хавтан ба цасны альбедо,
            цасан бүрхүүл (Марион/NREL гулсалтын загвар, цагийн алхамтай), шороон шуурга ба хөрсний бохирдол (SR — IEC 61724-1), Говь ↔ УБ жилийн гарц
   sth    — параболик тэвшин: геометрийн концентрац, ирмэгийн өнцөг ба барьцын коэффициент (оптик алдааны σ), нэг тэнхлэгт дагалтын косинусын
            алдагдал (N–S ↔ E–W тэнхлэг), хүлээн авагч хоолойн дулааны алдагдал (вакуум/алдагдсан/нүцгэн), η-муруй, улирлын PTES хуримтлуур
   wind   — Говийн салхин парк: Йенсен/Паркийн сэрэлт (хэсэгчилсэн давхцал, квадрат нийлбэр), 12 секторын сарнай + Вейбулл → AEP, паркийн
            үр ашиг ба зайн харьцааны шүүрдэлт, IEA Task 19 мөстөлт, элсний элэгдэл (LEP), сүлжээний хязгаарлалт (curtailment)
   hydro  — бичил УЦС: өдрийн урсацын цуваа → FDC, экологийн урсац, тооцооны урсац ба турбины төрлийн η(q), суурилагдах чадлын шүүрдэлт,
            өвлийн мөсжилт (мөсөн бүрхүүл, frazil), элс тунгаагуур (Рубей, Камп), угаалт, турбины элэгдэл
   geo    — газрын дулааны насос: TRT (шугаман эх үүсвэр) → λ, R_b; хөрсний улирлын температурын долгион, мөнх цэвдэг, цооногийн урт,
            GSHP ↔ агаарын эх үүсвэрт насос: сарын COP, SPF, цахилгаан, CO₂
   h2     — сэргээгдэхээс H₂: PEM/шүлтлэг электролизерийн поляризац (Нернст, Тафел, омын, масс шилжилт), кВт·ц/кг, хязгаарлагдсан илүүдлээр
            24 цагийн ажиллагаа (хамгийн бага ачаалал), 350/700 бар шахалт (бодит хийн Z), P2G2P эргэх үр ашиг
   bio    — био түлш бэлтгэл: аргал, сүрэл, үртэс → пеллет/брикет (матрицын L/D, Холмын суваг дахь даралт, нягт, DU — ISO 17831-1, ISO 17225),
            торрефакц (Аррениус, масс/энергийн гарц), EROI ба амьдралын мөчлөгийн CO₂ (нүүрсний шахмал түлштэй)
   bat    — хүйтэн дэх батарей: LFP, NMC, Na-ion, хар тугалга-хүчил; R(T) Аррениус, Тевениний загвараар ялгаралт, Пеукерт, хүйтэнд цэнэглэх
            лити хуримтлалын (plating) хязгаар, халаалтын энерги ба хүйтэнд хадгалалтын хоногийн үр ашиг
   conv   — хувиргуурын топологи: хоёр шатлалт PV (boost + гүүр), DAB (фазын шилжилт, ZVS муж), LCL шүүлтүүр (Лиссерийн арга, резонанс,
            сааруулалт, Боде), стринг / төв / бичил инвертерийн сонголт
   hybrid — сүлжээнд холбогдсон нар–салхи–батарей: 4 улирлын төлөөлөх өдрийн 24 цаг, SCR/SSR, импорт/экспорт, TOU, батарейн стратеги
   micro  — алслагдсан сумын бие даасан систем: ачааллын профайл, 0.4 кВ радиаль шугамын хүчдэлийн уналт, өвлийн 7 хоног, эрэмбэт тасалгаа, LOLH/ENS
   eff    — үйлдвэрийн эрчим хүчний аудит (ISO 50002): энергийн тэнцлийн Sankey, VFD (ойртолтын хууль), шахсан агаарын алдагдал, LED,
            хаягдал дулаан, арга хэмжээг NPV ба эргэн төлөгдөх хугацаагаар эрэмбэлэх
   Цаг уурын тоо (цацраг, салхи, температур, урсац) — «сургалтын утга» (УЦУОШГ, NASA POWER-ийн түвшний ойролцоо, бодит төсөлд хэмжилт шаардана).
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том байгууламжийг масштабтай диорамаар). Санамсаргүй тоо — seed-тэй mulberry32.
   Кадр бүрд геометр, материал үүсгэхгүй; канвасыг өгөгдөл өөрчлөгдөхөд л (≤ 10 Гц) дахин зурна. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, SBC = 5.670e-8, GR = 9.81, RG = 8.314, FA = 96485;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const mnt = (v) => !Number.isFinite(v) ? "—" : Math.abs(v) >= 1e9 ? nf(v / 1e9, 2) + " тэрбум ₮" : Math.abs(v) >= 1e6 ? nf(v / 1e6, 1) + " сая ₮" : grp(v) + " ₮";
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// load()-ийн хамгаалалт: тоо → хүрээнд, сонголт → мэдэгдэх жагсаалтаас
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const oneOf = (v, list, d) => list.includes(v) ? v : d;
function linfit(xs, ys) { const n = xs.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; sxx += xs[i] * xs[i]; sxy += xs[i] * ys[i]; } const d = n * sxx - sx * sx || 1, k = (n * sxy - sx * sy) / d; return { k, b: (sy - k * sx) / n }; }
function erf(x) { const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-a * a)); }
// Вейбуллын тархалтын функц ба ерөнхий чадлын муруй (v_in, v_r, v_out)
const wbF = (v, A, k) => 1 - Math.exp(-Math.pow(Math.max(0, v) / A, k));
const pcurve = (v, Pr, vin, vr, vout) => v < vin || v > vout ? 0 : v >= vr ? Pr : Pr * (v ** 3 - vin ** 3) / (vr ** 3 - vin ** 3);

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
// txt — max өргөнд багтаахын тулд фонтыг (≥ 16 px) багасгана
function txt(c, s, x, y, o = {}) {
  let px = o.px || 20; const w = o.w || 700; s = String(s); c.font = F(px, w);
  if (o.max) while (px > 16 && c.measureText(s).width > o.max) { px--; c.font = F(px, w); }
  c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#e2e8f0"; c.fillText(s, x, y);
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// kv — «нэр … утга» мөрүүд
function kv(c, rows, x, y, w, dy = 34, px = 20) { rows.forEach(([n, v, cc], i) => { const yy = y + i * dy; txt(c, n, x, yy, { px: px - 1, w: 600, c: "#94a3b8", max: w * 0.5 }); txt(c, v, x + w, yy, { px, w: 800, c: cc || "#f8fafc", a: "right", max: w * 0.49 }); }); }
// cplot — канвас дээрх шугаман график: sets = [{p:[[x,y],…], c, w, dash}]
function cplot(c, x0, y0, w, h, sets, o = {}) {
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of sets) for (const q of s.p) { if (!Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue; xa = Math.min(xa, q[0]); xb = Math.max(xb, q[0]); ya = Math.min(ya, q[1]); yb = Math.max(yb, q[1]); }
  if (o.xr) { xa = o.xr[0]; xb = o.xr[1]; } if (o.yr) { ya = o.yr[0]; yb = o.yr[1]; }
  if (!(xb > xa)) { xa = 0; xb = 1; } if (!(yb > ya)) yb = ya + 1;
  const PX = (x) => x0 + (x - xa) / (xb - xa) * w, PY = (y) => y0 + h - (clamp(y, ya, yb) - ya) / (yb - ya) * h;
  c.fillStyle = "rgba(15,23,42,.55)"; c.fillRect(x0, y0, w, h); c.strokeStyle = "#334155"; c.lineWidth = 1;
  for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(x0, y0 + h * k / 4); c.lineTo(x0 + w, y0 + h * k / 4); c.stroke(); }
  for (const s of sets) { c.strokeStyle = s.c; c.lineWidth = s.w || 3; c.setLineDash(s.dash || []); c.beginPath(); let f = true;
    for (const q of s.p) { if (!Number.isFinite(q[1])) { f = true; continue; } const px = PX(q[0]), py = PY(q[1]); if (f) c.moveTo(px, py); else c.lineTo(px, py); f = false; } c.stroke(); }
  c.setLineDash([]);
  txt(c, nf(yb), x0 + 6, y0 + 13, { px: 16, c: "#94a3b8" }); txt(c, nf(ya), x0 + 6, y0 + h - 13, { px: 16, c: "#94a3b8" });
  if (o.xl) txt(c, o.xl, x0 + w - 4, y0 + h - 13, { px: 16, c: "#94a3b8", a: "right" });
  return { PX, PY };
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, _c = T ? new T.Color() : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
// putE — instance-ийн байрлал, эйлерийн эргэлт (YXZ), масштаб
function putE(im, i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _e.set(rx, ry, rz, "YXZ"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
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
// тусгай (хуваалцаагүй) материал — өнгийг tick дотор өөрчилж болно
function own(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; return m;
}
const basic = (X, hex, op = 1) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: op < 1, opacity: op, depthWrite: op >= 1, toneMapped: false });
// урьдчилан хуваарилсан буфертэй шугам: set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new T.Line(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 2; (o.parent || X.g).add(ln);
  return { ln, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// хөлтэй мэдээллийн самбар (X.screen): {g, scr}
function board(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 900, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) [-w * 0.35, w * 0.35].forEach((x) => { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.set(x, 0, -0.06); g.add(leg); });
  return { g, scr };
}
// өнгөний шатлал: pal(X, [...]) → (t ∈ [0,1]) → THREE.Color (дахин ашиглагдана)
function pal(X, stops, n = 48) {
  const cs = stops.map((h) => X.col(h)), out = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1) * (cs.length - 1), k = Math.min(cs.length - 2, Math.floor(t)); out.push(cs[k].clone().lerp(cs[k + 1], t - k)); }
  return (t) => out[clamp(Math.round(fin(t) * (n - 1)), 0, n - 1)];
}
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"];
// PV модулийн материал: эсийн тор, шин, хүрээ (процедур канвас)
function pvMat(X) {
  const [cv, c] = canvas(128, 256); c.fillStyle = "#c8ccd2"; c.fillRect(0, 0, 128, 256); c.fillStyle = "#0c1a3a"; c.fillRect(4, 4, 120, 248);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) { c.fillStyle = (i + j) % 2 ? "#17306a" : "#152b60"; c.fillRect(6 + i * 19.6, 6 + j * 20.3, 18.2, 19); }
  c.fillStyle = "rgba(210,220,235,.55)"; for (let i = 0; i < 6; i++) for (const k of [0.3, 0.7]) c.fillRect(6 + i * 19.6 + 18.2 * k, 6, 1, 244);
  return own(X, "#ffffff", { r: 0.22, m: 0.35, map: ctex(cv) });
}
// салхин турбин: цамхаг H, роторын радиус R (дм); ротор +z тийш харна → {g, rot}
function turbine(X, H, R, o = {}) {
  const g = new T.Group(), wh = o.c || "#eef2f6";
  g.add(X.cyl(R * 0.035, R * 0.065, H, wh, { r: 0.45 }));
  const nac = X.rbox(R * 0.16, R * 0.14, R * 0.42, R * 0.04, wh, { r: 0.4 }); nac.position.set(0, H - R * 0.02, -R * 0.1); g.add(nac);
  const rot = new T.Group(); rot.position.set(0, H + R * 0.05, R * 0.14); g.add(rot);
  const hub = X.sphere(R * 0.07, wh); hub.scale.z = 1.4; rot.add(hub);
  for (let k = 0; k < 3; k++) { const b = X.box(R * 0.075, R * 0.96, R * 0.02, wh, { r: 0.4 }); b.geometry.translate(0, R * 0.04, 0); const p = new T.Group(); p.rotation.z = k * TAU / 3; p.add(b); rot.add(p); }
  return { g, rot };
}

/* ---------- Монголын цаг уур (сургалтын утга) ба нарны геометр ---------- */
// H — хэвтээ гадаргын нийт цацраг, кВт·ц/м²·өдөр; t — агаарын сарын дундаж, °C; v — 10 м-ийн салхи, м/с; tmin — тооцооны хамгийн бага, °C
const SITES = {
  ub: { n: "Улаанбаатар", lat: 47.9, alt: 1350, tmin: -40, H: [1.95, 2.95, 4.35, 5.45, 6.0, 5.8, 5.35, 4.85, 4.05, 2.95, 2.0, 1.55], t: [-21.6, -16.6, -7.4, 1.2, 9.1, 15.0, 17.5, 15.4, 8.6, 0.1, -11.2, -19.3], v: [1.5, 1.9, 2.8, 3.9, 3.9, 3.2, 2.6, 2.4, 2.5, 2.6, 2.3, 1.7] },
  dz: { n: "Даланзадгад (Өмнөговь)", lat: 43.6, alt: 1465, tmin: -32, H: [2.75, 3.75, 5.05, 6.25, 6.95, 7.05, 6.6, 6.0, 5.2, 4.05, 2.95, 2.35], t: [-14.4, -10.0, -1.6, 6.9, 13.9, 19.6, 21.8, 19.8, 13.6, 4.9, -5.2, -12.4], v: [3.4, 3.8, 4.6, 5.4, 5.1, 4.4, 3.9, 3.8, 3.9, 4.1, 4.0, 3.5] },
  ss: { n: "Сайншанд (Дорноговь)", lat: 44.9, alt: 940, tmin: -36, H: [2.55, 3.55, 4.95, 6.15, 6.85, 6.95, 6.5, 5.95, 5.05, 3.85, 2.75, 2.15], t: [-17.8, -13.4, -3.8, 6.2, 14.0, 20.3, 22.7, 20.4, 13.3, 3.8, -7.6, -15.8], v: [4.0, 4.4, 5.4, 6.2, 5.9, 5.2, 4.6, 4.4, 4.6, 4.9, 4.7, 4.1] },
  mr: { n: "Мөрөн (Хөвсгөл)", lat: 49.6, alt: 1283, tmin: -45, H: [1.8, 2.85, 4.3, 5.5, 6.1, 6.0, 5.5, 4.9, 4.1, 2.9, 1.9, 1.4], t: [-24.0, -19.8, -9.6, 0.4, 8.4, 14.2, 16.5, 14.4, 7.8, -1.2, -12.6, -21.4], v: [1.6, 1.9, 2.9, 4.0, 3.9, 3.1, 2.6, 2.4, 2.6, 2.6, 2.2, 1.7] },
};
const SITE_OPTS = Object.keys(SITES).map((k) => [k, SITES[k].n]);
const MON = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"], MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const NDAY = [17, 47, 75, 105, 135, 162, 198, 228, 258, 288, 318, 344]; // Клейний сарын төлөөлөх өдөр
const decl = (n) => 23.45 * D2R * Math.sin(TAU * (284 + n) / 365);
const wsun = (f, d) => Math.acos(clamp(-Math.tan(f) * Math.tan(d), -1, 1));
// гадаад агаар мандлын өдрийн цацраг H₀, кВт·ц/м²
function H0d(lat, n) { const f = lat * D2R, d = decl(n), ws = wsun(f, d); return 24 / Math.PI * 1.367 * (1 + 0.033 * Math.cos(TAU * n / 365)) * (Math.cos(f) * Math.cos(d) * Math.sin(ws) + ws * Math.sin(f) * Math.sin(d)); }
// сарын диффуз хувь Hd/H = f(K_T) (Liu–Jordan / Collares-Pereira)
const fdif = (KT) => clamp(1.391 - 3.560 * KT + 4.189 * KT * KT - 2.137 * KT ** 3, 0.12, 0.95);
// Клейн: өмнө зүг харсан β налуутай гадаргын сарын дундаж R_b
function Rb(lat, tilt, n) {
  const f = lat * D2R, b = tilt * D2R, d = decl(n), ws = wsun(f, d), ws2 = Math.min(ws, wsun(f - b, d));
  return (Math.cos(f - b) * Math.cos(d) * Math.sin(ws2) + ws2 * Math.sin(f - b) * Math.sin(d)) / Math.max(1e-6, Math.cos(f) * Math.cos(d) * Math.sin(ws) + ws * Math.sin(f) * Math.sin(d));
}
// изотроп загвар: H_T/H = (1 − f_d)·R_b + f_d·(1 + cosβ)/2 + ρ·(1 − cosβ)/2
function poa(site, m, tilt, rho) { const S = SITES[site], H = S.H[m], KT = H / H0d(S.lat, NDAY[m]), fd = fdif(KT), b = tilt * D2R; const R = (1 - fd) * Rb(S.lat, tilt, NDAY[m]) + fd * (1 + Math.cos(b)) / 2 + rho * (1 - Math.cos(b)) / 2; return { H, KT, fd, R }; }
// өдрийн цацрагийг нарны цагт хуваах r_t (Collares-Pereira–Rabl)
function rt(lat, n, h) {
  const f = lat * D2R, d = decl(n), ws = wsun(f, d), w = (h - 12) * 15 * D2R; if (Math.abs(w) >= ws) return 0;
  const a = 0.409 + 0.5016 * Math.sin(ws - Math.PI / 3), b = 0.6609 - 0.4767 * Math.sin(ws - Math.PI / 3);
  return Math.max(0, Math.PI / 24 * (a + b * Math.cos(w)) * (Math.cos(w) - Math.cos(ws)) / (Math.sin(ws) - ws * Math.cos(ws)));
}
// нарны өндөр el, азимут az (0 = өмнө, + = баруун), h — нарны цаг
function sun(lat, n, h) { const f = lat * D2R, d = decl(n), w = (h - 12) * 15 * D2R, el = Math.asin(clamp(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(w), -1, 1)); return { el, az: Math.atan2(Math.sin(w), Math.cos(w) * Math.sin(f) - Math.tan(d) * Math.cos(f)), d, w }; }
// тайзны координат дахь нарны чиглэл (x — зүүн, −z — хойд)
const sunVec = (s, out) => out.set(-Math.sin(s.az) * Math.cos(s.el), Math.sin(s.el), Math.cos(s.az) * Math.cos(s.el));
const GRID_CO2 = 1.1; // Монголын төвийн бүсийн сүлжээний ялгарлын коэффициент, кг CO₂/кВт·ц (сургалтын утга)

const M = {};

/* ======================= pv — хүйтэн уур амьсгал дахь PV станц ======================= */
// модулийн паспорт (сургалтын утга, 2024–2025 оны 144 хагас эст модуль): bV — Voc-ийн, gP — Pmax-ийн температурын коэф., %/K; bif — хоёр нүүрийн коэф.
const PVM = {
  perc: { n: "Mono PERC 550 Вт (нэг нүүрт)", P: 550, Voc: 49.6, Vmp: 41.7, bV: -0.27, gP: -0.35, bif: 0, noct: 45 },
  topcon: { n: "N-TOPCon 580 Вт (хоёр нүүрт)", P: 580, Voc: 51.9, Vmp: 43.2, bV: -0.25, gP: -0.30, bif: 0.80, noct: 43 },
  hjt: { n: "HJT 590 Вт (хоёр нүүрт)", P: 590, Voc: 52.4, Vmp: 43.9, bV: -0.24, gP: -0.26, bif: 0.90, noct: 42 },
};
const INV = { "1100": { n: "1100 В (MPPT 200–1000 В)", vmax: 1100, lo: 200, hi: 1000 }, "1500": { n: "1500 В (MPPT 500–1300 В)", vmax: 1500, lo: 500, hi: 1300 } };
// сарын: газрын цасан бүрхүүлийн хувь, цас орох тохиолдол, шороон шуургатай өдөр, бороотой өдрийн магадлал (сургалтын утга)
const SNG = { ub: [0.9, 0.85, 0.5, 0.1, 0, 0, 0, 0, 0, 0.1, 0.6, 0.85], dz: [0.35, 0.3, 0.1, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.3], ss: [0.4, 0.35, 0.1, 0, 0, 0, 0, 0, 0, 0, 0.1, 0.35], mr: [1, 1, 0.8, 0.2, 0, 0, 0, 0, 0, 0.2, 0.8, 1] };
const SNEV = { ub: [2, 2, 2, 1, 0, 0, 0, 0, 0, 1, 2, 2], dz: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1], ss: [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1], mr: [3, 2, 2, 1, 0, 0, 0, 0, 0, 1, 2, 3] };
const DUST = { ub: [0, 0, 1, 2, 2, 0, 0, 0, 0, 0, 0, 0], dz: [0, 1, 3, 5, 4, 1, 0, 0, 0, 1, 1, 0], ss: [0, 1, 3, 6, 5, 2, 1, 0, 1, 1, 1, 0], mr: [0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0] };
const SOILR = { ub: 0.0007, dz: 0.0014, ss: 0.0013, mr: 0.0005 }, RAIN = [0, 0, 0.01, 0.03, 0.06, 0.14, 0.2, 0.18, 0.08, 0.02, 0.01, 0];
const GND = { ub: "#a8a07a", dz: "#d2b48c", ss: "#c9ad85", mr: "#9aa27a" };

M.pv = (X) => {
  const P = X.p, ML = 0.62, MW = 0.31, NC = 16, ROWZ = [-1.7, 0.6], RX = -1.6, NM = 2 * 2 * NC, KS = 0.86;
  let seed = 1, days = [], an = -1, Cs = 0, SRs = 1, view = "str", dirty = true, last = null, yr = null, cmp = null, lay = "";
  const g8 = gate(8);
  /* ---- 3D: талбай, 2 эгнээ × 2P × 16 модуль, тулгуур, цаг уурын шон, стрингийн хайрцаг, инвертер, самбар ---- */
  const gmat = own(X, "#e2e8f0", { r: 0.95 }), ground = new T.Mesh(boxG(15.6, 0.05, 6.9), gmat); X.add(ground, 0, 0, 0);
  const pm = pvMat(X), mods = imesh(X, new T.BoxGeometry(MW, 0.02, ML), pm, NM), snowM = imesh(X, new T.BoxGeometry(MW * 0.97, 0.016, ML), own(X, "#f8fafc", { r: 0.85 }), NM);
  const legs = new T.Mesh(new T.BufferGeometry(), X.mat("#9ca3af", { m: 0.7, r: 0.35 })); X.g.add(legs);
  const mast = X.cyl(0.045, 0.05, 2.6, "#94a3b8", { m: 0.6 }); X.add(mast, -6.4, 0.05, -0.6);
  const arm = X.box(1.1, 0.04, 0.04, "#64748b"); X.add(arm, -6.0, 2.4, -0.6);
  const pyr = X.cyl(0.11, 0.11, 0.06, "#e5e7eb"); X.add(pyr, -5.6, 2.45, -0.6); const dome = X.sphere(0.07, X.glass(), { seg: 16 }); X.add(dome, -5.6, 2.52, -0.6);
  const alb = X.cyl(0.11, 0.11, 0.06, "#e5e7eb"); alb.rotation.x = Math.PI; X.add(alb, -6.4, 1.55, -0.6); alb.position.set(-6.0, 1.95, -0.6);
  const shield = X.cyl(0.09, 0.12, 0.28, "#f8fafc", { seg: 10 }); X.add(shield, -6.4, 1.2, -0.45);
  X.tag(pyr, "Пиранометр (налуу гадаргын POA, ISO 9060 A анги)"); X.tag(alb, "Альбедометр: доош харсан пиранометр — газрын ойлтын ρ"); X.tag(shield, "Агаарын температурын мэдрэгч (цацрагийн хамгаалалттай)");
  const comb = X.rbox(0.55, 0.65, 0.25, 0.04, "#e5e7eb"); X.add(comb, 1.85, 0.25, 0.2); X.tag(comb, "Стрингийн нэгтгэх хайрцаг: гал хамгаалагч gPV, DC таслуур, SPD (IEC 60364-7-712)");
  const inv = X.device({ w: 1.3, h: 1.5, d: 0.5, screen: { w: 1.0, h: 0.42, y: 1.15, px: 360 }, label: "ИНВЕРТЕР" }); X.add(inv.g, 3.0, 0.05, 1.4);
  X.wire([1.85, 0.5, 0.2], [2.5, 0.6, 1.4], "#1f2937", { sag: 0.25 }); X.wire([1.1, 0.35, ROWZ[1]], [1.75, 0.5, 0.2], "#dc2626", { sag: 0.15 }); X.wire([1.1, 0.35, ROWZ[0]], [1.8, 0.55, 0.2], "#111827", { sag: 0.2 });
  const B = board(X, 4.4, 2.6, 0.2); X.add(B.g, 5.15, 0.05, -2.1, -0.25); const scr = B.scr;
  X.tag(mods, "PV модуль — дарж стрингийн хүчдэлийг шалгах", () => I.onAction("str"));
  const S = () => SITES[P.site] || SITES.dz, PM = () => PVM[P.mod] || PVM.topcon, IV = () => INV[P.inv] || INV["1500"];
  function layout() {
    const key = `${P.tilt}|${P.h}`; if (key === lay) return; lay = key;
    const b = +P.tilt * D2R, h0 = 0.05 + 0.27 * +P.h, gs = [];
    let i = 0;
    for (const z0 of ROWZ) for (let k = 0; k < 2; k++) for (let c = 0; c < NC; c++, i++) { const s = ML * (k + 0.5) + 0.01 * k; putE(mods, i, RX + (c - (NC - 1) / 2) * (MW + 0.012), h0 + s * Math.sin(b), z0 - s * Math.cos(b), b); }
    mods.instanceMatrix.needsUpdate = true;
    for (const z0 of ROWZ) for (let c = 0; c <= NC; c += 4) { const x = RX + (c - NC / 2) * (MW + 0.012), top = 2 * ML * Math.sin(b); gs.push(cylG(0.025, h0, x, 0.05, z0), cylG(0.025, h0 + top * 0.92, x, 0.05, z0 - 2 * ML * Math.cos(b) * 0.92)); }
    legs.geometry.dispose(); legs.geometry = mergeG(gs); showSnow(Cs);
  }
  function showSnow(C) {
    const b = +P.tilt * D2R, h0 = 0.05 + 0.27 * +P.h; let i = 0;
    for (const z0 of ROWZ) for (let k = 0; k < 2; k++) for (let c = 0; c < NC; c++, i++) {
      // бүрхүүл модулийн доод хэсэгт үлдэнэ: хоёр модулийн налуу дахь C·2L урттай цас
      const cov = clamp(C * 2 - (1 - k), 0, 1); if (cov <= 0.01) { hide(snowM, i); continue; }
      const s = ML * k + ML * cov / 2 + 0.01 * k, o = 0.02;
      putE(snowM, i, RX + (c - (NC - 1) / 2) * (MW + 0.012), h0 + s * Math.sin(b) + o * Math.cos(b), z0 - s * Math.cos(b) + o * Math.sin(b), b, 0, 0, 1, 1, cov);
    }
    snowM.instanceMatrix.needsUpdate = true;
  }
  function look(C, SR) {
    Cs = C; SRs = SR; showSnow(C);
    pm.color.copy(X.col("#ffffff")).lerp(X.col("#b08850"), clamp((1 - SR) * 2.6, 0, 0.85));
    const m = clamp(+P.m - 1, 0, 11), sg = SNG[P.site]?.[m] ?? 0; gmat.color.copy(X.col(GND[P.site] || "#d2b48c")).lerp(X.col("#f1f5f9"), sg);
  }
  function strCheck() {
    const pm_ = PM(), iv = IV(), s = S(), tmin = +P.tmin, ns = P.ns | 0, bv = pm_.bV / 100;
    const vocC = pm_.Voc * (1 + bv * (tmin - 25)), vmpC = pm_.Vmp * (1 + 1.12 * bv * (tmin - 25)), thot = Math.max(...s.t) + 13 + 30, vmpH = pm_.Vmp * (1 + 1.12 * bv * (thot - 25));
    return { vocC, vmpC, vmpH, thot, tmin, ns, Voc: ns * vocC, VmpH: ns * vmpH, VmpC: ns * vmpC, nmax: Math.floor(iv.vmax / vocC), nmin: Math.ceil(iv.lo / vmpH), ok: ns * vocC <= iv.vmax, okLo: ns * vmpH >= iv.lo, okHi: ns * vmpC <= iv.hi, iv };
  }
  const VFR = () => (1 + Math.cos(+P.tilt * D2R)) / 2 * (1 - 0.55 * Math.exp(-P.h / 0.9)) * 0.85;
  // нэг сарын өдөр бүр, нарны цаг бүрийн тооцоо; st = {C, SR, day, ncl} үргэлжилнэ; out — өдрийн мөрүүд
  function simMonth(site, m, r, st, out) {
    const s = SITES[site], pm_ = PM(), nd = MD[m], sb = Math.sin(+P.tilt * D2R), sg = SNG[site][m], rho = sg * +P.asn + (1 - sg) * +P.ag, pz = poa(site, m, +P.tilt, rho), vfr = VFR();
    const hrs = []; let rs = 0; for (let h = 4; h <= 20; h++) { const v = rt(s.lat, NDAY[m], h); hrs.push(v); rs += v; }
    const a = { E: 0, Ec: 0, Es: 0, F: 0, Rr: 0, Fk: 0, H: 0, Ht: 0, rho, R: pz.R, ncl: 0 };
    for (let d = 0; d < nd; d++) {
      const Hd = s.H[m] * clamp(1 + 0.28 * r.g(), 0.2, 1.5), Td = s.t[m] + 3.5 * r.g(); let snowed = false; st.day++;
      if (r() < SNEV[site][m] / nd) { st.C = 1; snowed = true; }
      const u = r();
      if (u < DUST[site][m] / nd) st.SR -= 0.025 + 0.05 * r(); else if (u < DUST[site][m] / nd + RAIN[m]) st.SR += 0.6 * (1 - st.SR); else if (st.C < 0.3) st.SR -= SOILR[site];
      if (+P.cln > 0 && st.day % (P.cln | 0) === 0) { st.SR = 1; a.ncl++; }
      if (P.snow === "clean" && st.C > 0 && !snowed) { st.C = 0; a.ncl++; }
      st.SR = clamp(st.SR, 0.55, 1); const C0 = st.C;
      const Gfd = Hd * pz.R, Grd = Hd * rho * vfr; let E = 0, Ec = 0, Es = 0;
      for (let k = 0; k < hrs.length; k++) {
        const w = hrs[k] / (rs || 1); if (w <= 0) continue;
        const Gf = Gfd * w * 1000, Gr = Grd * w * 1000, Th = Td + 5 * Math.cos((4 + k - 14.5) / 24 * TAU);
        if (st.C > 0 && Th > -Gf / 80) { st.C = Math.max(0, st.C - 0.197 * sb); if (st.C === 0) st.SR += 0.4 * (1 - st.SR); }
        const Tc = Th + (pm_.noct - 20) / 800 * Gf, kt = 1 + pm_.gP / 100 * (Tc - 25), fr = Gf / 1000, re = pm_.bif * Gr / 1000;
        Ec += (fr + re) * kt; Es += (fr * st.SR + re) * kt; E += (fr * (1 - st.C) * st.SR + re) * kt; a.F += fr; a.Fk += fr * kt; a.Rr += re * kt;
      }
      E *= KS; Ec *= KS; Es *= KS; a.E += E; a.Ec += Ec; a.Es += Es; a.H += Hd; a.Ht += Gfd;
      if (out) out.push({ d: d + 1, E, Ec, C: Math.max(C0, st.C), SR: st.SR, Hd, Td });
    }
    a.snowL = (a.Es - a.E) / Math.max(1e-9, a.Ec) * 100; a.soilL = (a.Ec - a.Es) / Math.max(1e-9, a.Ec) * 100; a.bifG = a.Rr / Math.max(1e-9, a.Fk) * 100; a.tempG = (a.Fk / Math.max(1e-9, a.F) - 1) * 100;
    return a;
  }
  function year(site) { const r = rng(seed ^ 0x51ab), st = { C: 0, SR: 0.98, day: 0 }, ms = []; for (let m = 0; m < 12; m++) ms.push(simMonth(site, m, r, st)); const E = sum(ms.map((q) => q.E)), Ec = sum(ms.map((q) => q.Ec)), Ht = sum(ms.map((q) => q.Ht));
    return { site, ms, E, Ec, Ht, H: sum(ms.map((q) => q.H)), PR: E / Math.max(1e-9, Ht), snowL: sum(ms.map((q) => q.Es - q.E)) / Ec * 100, soilL: sum(ms.map((q) => q.Ec - q.Es)) / Ec * 100, bifG: sum(ms.map((q) => q.Rr)) / sum(ms.map((q) => q.Fk)) * 100, ncl: sum(ms.map((q) => q.ncl)) }; }
  function setChart() {
    X.bars(null);
    if (view === "str") {
      const c = strCheck(), a = [], b = []; for (let t = -50; t <= 70; t += 5) { a.push([t, c.ns * PM().Voc * (1 + PM().bV / 100 * (t - 25))]); b.push([t, c.ns * PM().Vmp * (1 + 1.12 * PM().bV / 100 * (t - 25))]); }
      X.chartCfg({ x: "Эсийн температур, °C", y: "Стрингийн хүчдэл, В", type: "line", series: [{ n: "Voc·Ns", c: "#dc2626" }, { n: "Vmp·Ns", c: "#2563eb" }], lines: [{ y: c.iv.vmax, n: "U_max инвертер", c: "#7f1d1d" }, { y: c.iv.lo, n: "MPPT доод", c: "#1d4ed8" }, { x: c.tmin, n: "T_min", c: "#0891b2" }], xr: [-50, 70], yr: null });
      X.plotSet(0, a); X.plotSet(1, b);
    } else if (view === "day") {
      X.chartCfg({ x: "Өдөр", y: "кВт·ц/кВтп·өдөр", type: "line", series: [{ n: "Бодит (цас, тоос)", c: "#2563eb" }, { n: "Цэвэр гадаргуу", c: "#94a3b8" }], lines: [], xr: [1, MD[clamp(P.m - 1, 0, 11)]], yr: null });
      const k = an >= 0 ? Math.floor(an) : days.length; X.plotSet(0, days.slice(0, k).map((q) => [q.d, +q.E.toFixed(3)])); X.plotSet(1, days.slice(0, k).map((q) => [q.d, +q.Ec.toFixed(3)]));
    } else {
      const ser = [{ n: S().n, c: "#ca8a04" }]; if (cmp) ser.push({ n: SITES[cmp.b.site].n, c: "#2563eb" });
      X.chartCfg({ x: "Сар", y: "кВт·ц/кВтп", type: "both", series: ser, lines: [], xr: [1, 12], yr: null });
      const A = cmp ? cmp.a : yr; if (A) X.plotSet(0, A.ms.map((q, i) => [i + 1, +q.E.toFixed(1)])); if (cmp) X.plotSet(1, cmp.b.ms.map((q, i) => [i + 1, +q.E.toFixed(1)]));
    }
  }
  function drawBoard() {
    dirty = false; const c = strCheck(), s = S(), m = clamp(P.m - 1, 0, 11), dd = an >= 0 ? days[Math.min(days.length - 1, Math.floor(an))] : days[days.length - 1];
    scr.set((x, W, H) => {
      txt(x, `PV станц · ${s.n} · ${MON[m]} сар`, 22, 32, { px: 28, w: 800, c: "#fde68a", max: W - 44 });
      txt(x, "СТРИНГ (IEC 62548)", 22, 78, { px: 20, w: 800, c: "#93c5fd" });
      kv(x, [["T_min тооцооны", `${nf(c.tmin, 0)} °C`], ["Voc(T_min)·Ns", `${nf(c.vocC, 1)}×${c.ns} = ${nf(c.Voc, 0)} В`, c.ok ? "#86efac" : "#fca5a5"], ["U_max инвертер", `${c.iv.vmax} В`], [`Vmp(${nf(c.thot, 0)} °C)·Ns`, `${nf(c.VmpH, 0)} В`, c.okLo ? "#86efac" : "#fca5a5"], ["N_min … N_max", `${c.nmin} … ${c.nmax}`, "#93c5fd"]], 22, 116, W / 2 - 50, 40, 21);
      txt(x, "ӨДРИЙН ТӨЛӨВ", W / 2 + 10, 78, { px: 20, w: 800, c: "#93c5fd" });
      kv(x, dd ? [["Өдөр", `${dd.d}`], ["H хэвтээ", `${nf(dd.Hd, 2)} кВт·ц/м²`], ["T агаар", `${nf(dd.Td, 1)} °C`], ["Цасан бүрхүүл", `${nf(dd.C * 100, 0)} %`, dd.C > 0.3 ? "#e2e8f0" : "#86efac"], ["Цэвэр байдал SR", `${nf(dd.SR * 100, 1)} %`, dd.SR < 0.93 ? "#fdba74" : "#86efac"], ["Гарц", `${nf(dd.E, 2)} кВт·ц/кВтп`, "#fde68a"]] : [["Сарын өдрүүдийг", "гүйлгэнэ үү"]], W / 2 + 10, 116, W / 2 - 34, 40, 21);
      const A = cmp ? cmp.a : yr;
      if (A) txt(x, `Жил: ${grp(A.E)} кВт·ц/кВтп · PR ${nf(A.PR * 100, 1)} % · хоёр нүүр +${nf(A.bifG, 1)} % · цас −${nf(A.snowL, 1)} % · тоос −${nf(A.soilL, 1)} %`, 22, H - 34, { px: 20, c: "#f8fafc", max: W - 44 });
    });
    inv.scr?.set([`${nf(c.Voc, 0)} V`, c.ok ? "OK" : "ХЭТ ХҮЧДЭЛ"]);
  }
  function rowMonth(a, lbl) { X.row([S().n, lbl, PM().n.split(" (")[0], P.ns | 0, Math.round(strCheck().Voc), +nf(a.H, 1), +nf(a.bifG, 1), +nf(a.snowL, 1), +nf(a.soilL, 1), +nf(a.E, 1)]); }
  function finishMonth() {
    const m = clamp(P.m - 1, 0, 11), a = last; if (!a) return; rowMonth(a, MON[m] + " сар");
    if ([11, 0, 1].includes(m)) X.step(2); if ([2, 3, 4].includes(m)) X.step(3);
    X.result(`<b>${S().n}, ${MON[m]} сар:</b> ${nf(a.E, 1)} кВт·ц/кВтп (цэвэр гадаргуутай бол ${nf(a.Ec, 1)}). Цасны алдагдал <b>${nf(a.snowL, 1)} %</b> (налуу ${P.tilt}° — Марионы гулсалт 0.197·sinβ /цаг), бохирдол <b>${nf(a.soilL, 1)} %</b>, ${PM().bif ? `хоёр нүүрийн нэмэгдэл <b>+${nf(a.bifG, 1)} %</b> (ρ ≈ ${nf(a.rho, 2)})` : "нэг нүүрт модуль — ар талын ашиг алга"}, хүйтний ашиг ${a.tempG >= 0 ? "+" : ""}${nf(a.tempG, 1)} % (γ·(T<sub>c</sub> − 25)). Цэвэрлэгээ ${a.ncl} удаа.`);
  }
  function runMonth() { const m = clamp(P.m - 1, 0, 11), r = rng((seed ^ (m * 7919)) >>> 0); days = []; last = simMonth(P.site, m, r, { C: SNG[P.site][m] > 0.5 ? 0.4 : 0, SR: 0.97, day: 0 }, days); }
  const I = {
    title: "Монголын хүйтэн уур амьсгал дахь PV станц: −40 °C-ийн стринг, хоёр нүүрт модуль ба цасны альбедо, цас ба шороон шуурганы алдагдал",
    goal: "Хүйтэн өглөөний <b>T_min</b>-д модулийн Voc өсөх тул инвертерийн U_max-ыг давахгүй <b>стрингийн дээд урт</b>-ыг тогтоох; цасан бүрхүүлийн гулсалт, <b>цасны альбедо</b>-гоор хоёр нүүрт модулийн нэмэгдэл, Говийн <b>шороон шуурга</b>-ны бохирдлын алдагдлыг өдрөөр загварчлах; <b>Даланзадгад ↔ Улаанбаатар</b>-ын жилийн хувийн гарцыг харьцуулах.",
    kit: ["PV эгнээ 2 × 2P × 16 модуль (TOPCon/HJT хоёр нүүрт, PERC)", "Цаг уурын шон: пиранометр (POA), альбедометр, агаарын температур", "Стрингийн хайрцаг (gPV, SPD), 1100/1500 В инвертер", "Сарын цаг уурын өгөгдөл (сургалтын утга): H, T, цас, шороон шуурга"],
    theory: "<p><b>Стрингийн урт (IEC 62548, NEC 690.7):</b> V<sub>oc</sub>(T) = V<sub>oc,STC</sub>·[1 + β<sub>Voc</sub>(T − 25)], T = T<sub>min</sub> (нар мандах үеийн эс ≈ агаар). N<sub>max</sub> = ⌊U<sub>max,inv</sub> / V<sub>oc</sub>(T<sub>min</sub>)⌋; халуунд N<sub>min</sub> = ⌈U<sub>MPPT,min</sub> / V<sub>mp</sub>(T<sub>c,max</sub>)⌉, T<sub>c,max</sub> ≈ T<sub>агаар,max</sub> + 30 K. −40 °C-д β = −0.25 %/K бол V<sub>oc</sub> 16 %-иар өснө.</p>" +
      "<p><b>Налуу гадаргуу (Liu–Jordan, Клейн):</b> H<sub>T</sub>/H = (1 − f<sub>d</sub>)·R̄<sub>b</sub> + f<sub>d</sub>(1 + cosβ)/2 + ρ(1 − cosβ)/2, f<sub>d</sub> = f(K̄<sub>T</sub>); цагийн хуваарилалт r<sub>t</sub> (Collares-Pereira–Rabl). <b>Хоёр нүүр:</b> G<sub>ар</sub> ≈ ρ·H·VF<sub>ар</sub>, VF<sub>ар</sub> = (1 + cosβ)/2·(1 − 0.55·e<sup>−h/0.9</sup>)·0.85 (хялбаршуулсан харах коэф.), P ∝ G<sub>өмнө</sub> + φ·G<sub>ар</sub>; шинэ цас ρ ≈ 0.75–0.85, элс 0.3, өвс 0.2.</p>" +
      "<p><b>Цас (Марион, NREL 2013):</b> өдрийн цас ≥ 1 см бол бүрхүүл C = 1; T<sub>агаар</sub> &gt; −G<sub>POA</sub>/80 үед цаг тутам C −= 0.197·sinβ. <b>Бохирдол (IEC 61724-1, SR):</b> хуурай өдөр SR −= r<sub>s</sub>, шороон шуурга −2.5…7.5 %, бороо (1 − SR)-ийн 60 %-ийг угаана, цас гулсахад цэвэрлэнэ. <b>Температур:</b> T<sub>c</sub> = T<sub>a</sub> + (NOCT − 20)/800·G, P ∝ 1 + γ(T<sub>c</sub> − 25) — хүйтэнд гарц өснө. PR = E/H<sub>T</sub>, системийн бусад алдагдал 14 %.</p>",
    safety: "−30 °C-аас хүйтэнд DC кабелийн тусгаарлага хатуурч хагардаг тул хүйтэнд тэсвэртэй (H1Z2Z2-K, −40 °C) кабель, MC4-ийн хүйтний ангиллыг шалга. Стринг Voc-ийг U<sub>max</sub>-аас давуулбал инвертерийн оролт эвдэрч, DC нуман гал гарна. Цас цэвэрлэхдээ модулийн шилийг металл хусуураар бүү мажий, дээврийн/тавиурын өндөрт уналтаас хамгаалах бүс хэрэглэ; шороон шуурганы үед ажиллахгүй.",
    steps: ["Байршил, модуль, инвертерийг сонгоод T_min-д стрингийн Voc-ийг шалгана", "N_max ба N_min-ийг тогтоож Ns-ийг зөв муж руу тохируулна", "Өвлийн сарыг (XII–II) гүйлгэж цасны алдагдал ба хоёр нүүрийн нэмэгдлийг бүртгэнэ", "Хаврын шороон шуургатай сарыг (III–V) гүйлгэж цэвэрлэгээний давтамжийг судална", "12 сарын гарц, PR, хүйтний ашгийг тооцно", "Говь ↔ Улаанбаатарын жилийн хувийн гарцыг харьцуулж дүгнэнэ"],
    params: [
      { k: "site", n: "Байршил", opts: SITE_OPTS, v: "dz" },
      { k: "mod", n: "Модуль", opts: Object.keys(PVM).map((k) => [k, PVM[k].n]), v: "topcon" },
      { k: "inv", n: "Инвертерийн DC хүчдэл", opts: Object.keys(INV).map((k) => [k, INV[k].n]), v: "1500" },
      { k: "ns", n: "Стринг дэх модулийн тоо Ns", min: 8, max: 34, step: 1, v: 26 },
      { k: "tmin", n: "Тооцооны хамгийн бага T", u: "°C", min: -50, max: -10, step: 1, v: -32 },
      { k: "tilt", n: "Налуу β", u: "°", min: 15, max: 70, step: 1, v: 40 },
      { k: "h", n: "Модулийн доод ирмэгийн өндөр", u: "м", min: 0.3, max: 2.5, step: 0.1, v: 1.0 },
      { k: "asn", n: "Цасны альбедо ρ", min: 0.4, max: 0.9, step: 0.01, v: 0.78 },
      { k: "ag", n: "Цасгүй хөрсний альбедо ρ", min: 0.12, max: 0.4, step: 0.01, v: 0.28 },
      { k: "snow", n: "Цасны менежмент", opts: [["none", "Байгалийн гулсалт"], ["clean", "Цас орсны маргааш цэвэрлэх"]], v: "none" },
      { k: "cln", n: "Тоос угаах давтамж (0 — угаахгүй)", u: "өдөр", min: 0, max: 120, step: 5, v: 60 },
      { k: "m", n: "Загварчлах сар", min: 1, max: 12, step: 1, v: 1 },
    ],
    actions: [{ k: "str", n: "Стрингийн хүчдэл шалгах", pri: true, icon: "zap" }, { k: "run", n: "Сарын өдрүүдийг гүйлгэх", icon: "play" }, { k: "year", n: "12 сарын гарц", icon: "board" }, { k: "cmp", n: "Говь ↔ Улаанбаатар", icon: "shuffle" }, { k: "new", n: "Шинэ цаг агаар (seed)", icon: "shuffle" }],
    chart: { x: "Эсийн температур, °C", y: "Стрингийн хүчдэл, В", type: "line", series: [{ n: "Voc·Ns" }, { n: "Vmp·Ns" }] },
    cols: ["Байршил", "Хугацаа", "Модуль", "Ns", "Voc(T_min)·Ns, В", "H, кВт·ц/м²", "Хоёр нүүр, %", "Цас, %", "Тоос, %", "Гарц, кВт·ц/кВтп"],
    view: { pos: [0.6, 6.6, 11.2], target: [0.4, 0.9, -0.6] },
    reset() { seed = newSeed(); an = -1; days = []; last = null; yr = null; cmp = null; view = "str"; lay = ""; layout(); look(0, 0.97); setChart(); dirty = true; X.result(null); },
    onParam(k) {
      if (k === "site") { X.setParam("tmin", S().tmin); yr = null; cmp = null; }
      if (k === "tilt" || k === "h") layout();
      if (["site", "m", "tilt", "h", "asn", "ag", "snow", "cln", "mod"].includes(k) && an >= 0) { an = -1; X.act("run", { n: "Сарын өдрүүдийг гүйлгэх", on: false }); }
      if (["ns", "tmin", "mod", "inv", "site"].includes(k)) { view = "str"; setChart(); }
      look(Cs, SRs); dirty = true;
    },
    onAction(k) {
      if (k === "str") {
        const c = strCheck(); view = "str"; setChart(); X.step(0);
        X.row([S().n, `T_min ${c.tmin} °C`, PM().n.split(" (")[0], c.ns, Math.round(c.Voc), "—", "—", "—", "—", "—"]);
        if (c.ok && c.okLo) X.step(1);
        X.result(`<b>Стринг ${c.ns} модуль:</b> V<sub>oc</sub>(${c.tmin} °C) = ${nf(c.vocC, 2)} В × ${c.ns} = <b>${nf(c.Voc, 0)} В</b> ${c.ok ? "≤" : "&gt;"} U<sub>max</sub> ${c.iv.vmax} В — ${c.ok ? "зөвшөөрөгдөнө" : "<b>ХЭТ ХҮЧДЭЛ: инвертер эвдэрнэ</b>"}. Халуунд V<sub>mp</sub>(${nf(c.thot, 0)} °C)·Ns = ${nf(c.VmpH, 0)} В ${c.okLo ? "≥" : "&lt;"} MPPT доод ${c.iv.lo} В. Хүйтэн үед V<sub>mp</sub>·Ns = ${nf(c.VmpC, 0)} В${c.okHi ? "" : " — MPPT дээд хязгаараас давж хайчлагдана"}. Зөвшөөрөгдөх муж: <b>${c.nmin} … ${c.nmax}</b> модуль (25 °C-ийн Voc-оор тооцвол ${Math.floor(c.iv.vmax / PM().Voc)} гэж алдана).`);
      } else if (k === "run") {
        if (an >= 0) { an = -1; X.act("run", { n: "Сарын өдрүүдийг гүйлгэх", on: false }); return; }
        runMonth(); an = 0; view = "day"; setChart(); X.act("run", { n: "Зогсоох", on: true });
      } else if (k === "year") {
        yr = year(P.site); cmp = null; view = "year"; setChart(); X.step(4); rowMonth(yr, "Жил (12 сар)");
        X.result(`<b>${S().n}, жил:</b> H = ${grp(yr.H)} кВт·ц/м², H<sub>T</sub> = ${grp(yr.Ht)} кВт·ц/м², хувийн гарц <b>${grp(yr.E)} кВт·ц/кВтп</b>, PR ${nf(yr.PR * 100, 1)} %. Хоёр нүүрийн нэмэгдэл +${nf(yr.bifG, 1)} %, цасны алдагдал ${nf(yr.snowL, 1)} %, бохирдол ${nf(yr.soilL, 1)} % (цэвэрлэгээ ${yr.ncl} удаа).`);
      } else if (k === "cmp") {
        const other = P.site === "ub" ? "dz" : "ub"; cmp = { a: year(P.site), b: year(other) }; yr = cmp.a; view = "year"; setChart(); X.step(5);
        rowMonth(cmp.a, "Жил"); X.row([SITES[other].n, "Жил", PM().n.split(" (")[0], P.ns | 0, "—", +nf(cmp.b.H, 0), +nf(cmp.b.bifG, 1), +nf(cmp.b.snowL, 1), +nf(cmp.b.soilL, 1), +nf(cmp.b.E, 0)]);
        const [g, u] = P.site === "ub" ? [cmp.b, cmp.a] : [cmp.a, cmp.b];
        X.result(`<b>Говь ↔ Улаанбаатар (ижил тохиргоо):</b> Даланзадгад ${grp(g.E)}, Улаанбаатар ${grp(u.E)} кВт·ц/кВтп — Говь <b>${nf((g.E / u.E - 1) * 100, 0)} %</b> илүү (цацраг их, өргөрөг бага). УБ-д цасан бүрхүүл удаан тул хоёр нүүрийн нэмэгдэл ${nf(u.bifG, 1)} % ↔ Говьд ${nf(g.bifG, 1)} %, харин Говьд шороон шуурганы бохирдол ${nf(g.soilL, 1)} % ↔ УБ ${nf(u.soilL, 1)} %. Стрингийн урт T_min-ээс хамаарч ялгаатай (УБ −40 °C, Говь −32 °C).`);
      } else if (k === "new") { seed = newSeed(); an = -1; days = []; yr = null; cmp = null; X.act("run", { n: "Сарын өдрүүдийг гүйлгэх", on: false }); look(0, 0.97); dirty = true; }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (an >= 0 && days.length) {
        const a0 = Math.floor(an); an += dt * 4;
        if (Math.floor(an) !== a0) { const d = days[Math.min(days.length - 1, a0)]; look(d.C, d.SR); X.plot(0, d.d, +d.E.toFixed(3)); X.plot(1, d.d, +d.Ec.toFixed(3)); dirty = true; }
        if (an >= days.length) { an = -1; X.act("run", { n: "Сарын өдрүүдийг гүйлгэх", on: false }); finishMonth(); }
      }
      if (dirty && g8(dt)) drawBoard();
    },
    read() { const c = strCheck(); return [["Voc(T_min)·Ns", nf(c.Voc, 0), "В"], ["N_min … N_max", `${c.nmin} … ${c.nmax}`], ["Цасан бүрхүүл", nf(Cs * 100, 0), "%"], ["Цэвэр байдал SR", nf(SRs * 100, 1), "%"], ["Жилийн гарц", yr ? grp(yr.E) : "—", "кВт·ц/кВтп"]]; },
    busy: () => an >= 0,
    snap: () => ({ seed, an, view, cmp: !!cmp, yr: !!yr }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, v = oneOf(s.view, ["str", "day", "year"], view), a = num(s.an, -1, 31, -1);
      if (ns !== seed) { seed = ns; days = []; yr = null; cmp = null; }
      if (s.yr && !yr) yr = year(P.site); if (s.cmp && !cmp) { const o = P.site === "ub" ? "dz" : "ub"; cmp = { a: yr || year(P.site), b: year(o) }; }
      if (a >= 0 && (!days.length || an < 0)) { runMonth(); an = a; X.act("run", { n: "Зогсоох", on: true }); } else if (a < 0 && an >= 0) { an = -1; X.act("run", { n: "Сарын өдрүүдийг гүйлгэх", on: false }); }
      if (v !== view) { view = v; setChart(); } dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= sth — параболик тэвшин ба улирлын дулаан хуримтлуур ======================= */
const HCE = { vac: { n: "Вакуумт хүлээн авагч (ε ≈ 0.09)", tau: 0.965, a: 0.955 }, lost: { n: "Вакуум алдагдсан (агаартай)", tau: 0.965, a: 0.955 }, bare: { n: "Нүцгэн хоолой (шилгүй, хар хром)", tau: 1, a: 0.94 } };
// хүлээн авагчийн дулааны алдагдал q', Вт/м (D мм, ΔT = T_m − T_a) — вакуумт/алдагдсан: PTR70 маягийн тохируулга (сургалтын утга), нүцгэн: конвекц + цацраг
function hceLoss(k, D, dT, Ta) {
  dT = Math.max(0, dT); const s = D / 70;
  if (k === "vac") return s * (0.2 * dT + 1.1e-8 * dT ** 4);
  if (k === "lost") return s * (0.9 * dT + 2.0e-8 * dT ** 4);
  const Tr = Ta + dT + 273.15, Tsk = Ta + 273.15 - 20; return Math.PI * D / 1000 * (12 * dT + 0.25 * SBC * (Tr ** 4 - Tsk ** 4));
}
// цэлмэг тэнгэрийн шууд цацраг (Hottel, 23 км үзэгдэх орчин), A — км
function dniClear(el, A, n) { if (el <= 0.02) return 0; const a0 = 0.4237 - 0.00821 * (6 - A) ** 2, a1 = 0.5055 + 0.00595 * (6.5 - A) ** 2, k = 0.2711 + 0.01858 * (2.5 - A) ** 2; return 1367 * (1 + 0.033 * Math.cos(TAU * n / 365)) * (a0 + a1 * Math.exp(-k / Math.sin(el))); }

M.sth = (X) => {
  const P = X.p, SC = 0.55, LZ = 6.4, LSCA = 100;
  let hh = -1, dayR = null, eta = null, ses = null, axc = null, view = "day", dirty = true, lay = "", Ts = 30;
  const g8 = gate(8), HT = pal(X, ["#1d4ed8", "#0ea5e9", "#facc15", "#f97316", "#dc2626"]);
  /* ---- 3D: тэвшин (толь, хүлээн авагч, тулгуур), туяа, PTES сав, дулааны сүлжээ, байшингууд ---- */
  const ground = new T.Mesh(boxG(15.6, 0.05, 6.9), own(X, "#cdb892", { r: 0.95 })); X.add(ground);
  const asm = new T.Group(); asm.position.set(-3.0, 0, -0.2); X.g.add(asm);
  const tr = new T.Group(); asm.add(tr);
  const mirror = new T.Mesh(new T.BufferGeometry(), own(X, "#eef4fb", { r: 0.1, m: 0.95, side: 1 })); tr.add(mirror);
  const rcv = X.cyl(1, 1, LZ + 0.2, "#111827", { m: 0.4, r: 0.3 }); rcv.rotation.x = Math.PI / 2; tr.add(rcv);
  const env = X.cyl(1, 1, LZ, X.glass(), { seg: 20 }); env.rotation.x = Math.PI / 2; tr.add(env);
  const arms = new T.Mesh(new T.BufferGeometry(), X.mat("#94a3b8", { m: 0.6 })); tr.add(arms);
  [-LZ / 2 - 0.1, 0, LZ / 2 + 0.1].forEach((z) => { const py = X.box(0.18, 1, 0.18, "#9ca3af", { m: 0.5 }); py.name = "py"; py.position.set(0, 0, z); asm.add(py); });
  const drive = X.rbox(0.5, 0.45, 0.3, 0.05, "#475569"); asm.add(drive); X.tag(drive, "Гидравлик хөтлүүр: нэг тэнхлэгт дагалт (нарны байрлалын алгоритм + нарны мэдрэгч)");
  const rays = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: X.col("#fde047"), transparent: true, opacity: 0.85, toneMapped: false })); rays.geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(9 * 4 * 3), 3)); rays.frustumCulled = false; tr.add(rays);
  X.tag(mirror, "Параболик толь: ρ_m ≈ 0.935, налуугийн алдаа σ_slope"); X.tag(rcv, "Хүлээн авагч хоолой (HCE) — шилэн бүрхүүл, сонгомол бүрхүүлтэй"); 
  const NTR = 10, tank = new T.Mesh(new T.CylinderGeometry(1.25, 1.45, 1.6, 28, NTR, false), own(X, "#ffffff", { r: 0.6, vc: true })); tank.geometry.translate(0, 0.8, 0);
  const tcol = new Float32Array(tank.geometry.attributes.position.count * 3); tank.geometry.setAttribute("color", new T.BufferAttribute(tcol, 3)); X.add(tank, 3.0, 0.05, 0.4);
  const lid = X.cyl(1.3, 1.3, 0.1, "#334155", { r: 0.8 }); X.add(lid, 3.0, 1.65, 0.4); X.tag(tank, "Улирлын дулаан хуримтлуур (PTES): давхаргажсан ус, хөвөгч дулаалгатай таг", () => I.onAction("season"));
  const hx = X.rbox(0.5, 0.7, 0.4, 0.05, "#64748b", { m: 0.4 }); X.add(hx, 4.7, 0.05, 1.5); X.tag(hx, "Ялтсан дулаан солилцуур → дүүргийн дулаан сүлжээ");
  X.g.add(X.tube([[-1.6, 0.5, 2.9], [0.5, 0.4, 2.6], [1.8, 0.5, 1.3]], 0.06, "#b91c1c")); X.g.add(X.tube([[-1.6, 0.3, 3.1], [0.6, 0.25, 2.85], [1.9, 0.3, 1.6]], 0.06, "#1d4ed8"));
  X.g.add(X.tube([[4.1, 1.0, 0.6], [4.6, 0.7, 1.3]], 0.05, "#b91c1c")); X.g.add(X.tube([[4.95, 0.4, 1.55], [6.0, 0.3, 2.2], [6.9, 0.3, 2.4]], 0.05, "#b91c1c"));
  const hs = []; for (let i = 0; i < 6; i++) { const x = 5.2 + (i % 3) * 0.9, z = 2.4 + ((i / 3) | 0) * 0.9; hs.push(boxG(0.6, 0.45, 0.5, x, 0.05, z)); const rf = new T.ConeGeometry(0.48, 0.3, 4); rf.rotateY(Math.PI / 4); rf.translate(x, 0.65, z); hs.push(rf); }
  X.g.add(new T.Mesh(mergeG(hs), X.mat("#e7d8c0", { r: 0.7 })));
  const B = board(X, 4.6, 2.5, 0.25); X.add(B.g, 4.6, 0.05, -2.3, -0.2); const scr = B.scr;
  const sunS = X.sphere(0.3, own(X, "#fde68a", { e: "#fbbf24", ei: 2.2 }), { seg: 16 }); X.g.add(sunS);
  const S = () => SITES[P.site] || SITES.dz, Hk = () => HCE[P.hce] ? P.hce : "vac";
  function optics() {
    const W = +P.W, phr = +P.phr * D2R, D = +P.D, f = W / (4 * Math.tan(phr / 2)), st = Math.sqrt(2.8 ** 2 + (2 * +P.sig) ** 2 + 1 + 1) / 1000; let g = 0;
    for (let i = 0; i < 40; i++) { const x = (i + 0.5) / 40 * W / 2, psi = 2 * Math.atan(x / (2 * f)), r = 2 * f / (1 + Math.cos(psi)); g += erf(Math.asin(Math.min(1, D / 2000 / r)) / (Math.SQRT2 * st)); }
    const h = HCE[Hk()]; g /= 40; return { W, f, phr, st, g, C: W / (Math.PI * D / 1000), Cid: Math.sin(phr) / (Math.PI * Math.sin(0.00465)), eta0: +P.rm * h.tau * h.a * g };
  }
  // нарны цаг h-ийн тооцоо: θ — тусгалын өнцөг, q — Вт/м (нэг метр урт тэвшинд)
  function hour(n, h, o, axis, Tm, cf) {
    const s = S(), sp = sun(s.lat, n, h); if (sp.el <= 0.03) return null;
    const cz = Math.sin(sp.el), cd = Math.cos(sp.d), sw = Math.sin(sp.w);
    const cth = axis === "ns" ? Math.sqrt(clamp(cz * cz + cd * cd * sw * sw, 0, 1)) : Math.sqrt(clamp(1 - cd * cd * sw * sw, 0, 1)), th = Math.acos(cth) / D2R;
    const K = clamp(1 - 0.000884 * th - 0.00005369 * th * th, 0, 1), fe = clamp(1 - o.f * Math.tan(th * D2R) / LSCA, 0, 1), dni = dniClear(sp.el, s.alt / 1000, n) * cf;
    const Ta = s.t[clamp(Math.round((n - 15) / 30.4), 0, 11)] + 5 * Math.cos((h - 14.5) / 24 * TAU), qo = dni * o.W * o.eta0 * K * cth * fe, ql = hceLoss(Hk(), +P.D, Tm - Ta, Ta);
    return { sp, th, cth, K, fe, dni, Ta, qo, ql, qu: Math.max(0, qo - ql) };
  }
  const cfM = (m) => { const s = S(), KT = s.H[m] / H0d(s.lat, NDAY[m]); return clamp(0.55 + (KT - 0.5) * 1.6, 0.45, 1); };
  // өдрийн нийлбэр (кВт·ц/м² апертур), 0.25 ц алхам
  function day(m, axis, Tm, keep) { const o = optics(), n = NDAY[m], cf = cfM(m), pts = []; let Qu = 0, Qd = 0, Qc = 0;
    for (let h = 4; h <= 20; h += 0.25) { const r = hour(n, h, o, axis, Tm, cf); if (!r) { if (keep) pts.push({ h, r: null }); continue; } Qu += r.qu / o.W * 0.25; Qd += r.dni * 0.25; Qc += r.dni * r.cth * 0.25; if (keep) pts.push({ h, r }); }
    return { Qu: Qu / 1000, Qd: Qd / 1000, Qc: Qc / 1000, pts, o, m };
  }
  function build() {
    const key = `${P.W}|${P.phr}|${P.D}|${P.axis}`; if (key === lay) return; lay = key;
    const o = optics(), w = o.W * SC / 2, fs = o.f * SC, piv = fs * 0.35, N = 28, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const x = -w + 2 * w * i / N, y = x * x / (4 * fs) - piv; pos.push(x, y, -LZ / 2, x, y, LZ / 2); if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); mirror.geometry.dispose(); mirror.geometry = g;
    const rr_ = Math.max(0.03, +P.D / 1000 * SC * 3); rcv.scale.set(rr_, 1, rr_); env.scale.set(rr_ * 1.8, 1, rr_ * 1.8); rcv.position.set(0, fs - piv, -(LZ + 0.2) / 2); env.position.set(0, fs - piv, -LZ / 2);
    const ag = []; for (const z of [-LZ / 2, 0, LZ / 2]) { ag.push(boxG(0.05, fs + 0.05, 0.05, 0, -piv, z)); ag.push(boxG(2 * w, 0.05, 0.08, 0, -piv - 0.05 + w * w / (4 * fs) * 0.15, z)); }
    arms.geometry.dispose(); arms.geometry = mergeG(ag);
    const H = 0.6 + w * 0.9; tr.position.y = H; asm.children.forEach((c) => { if (c.name === "py") c.scale.y = H; }); drive.position.set(0, H - 0.4, LZ / 2 + 0.35);
    asm.rotation.y = P.axis === "ew" ? Math.PI / 2 : 0; asm.position.set(P.axis === "ew" ? -3.0 : -3.4, 0, P.axis === "ew" ? -0.6 : -0.2);
  }
  // тэвшний эргэлт ба туяа: тэнхлэгийн хавтгайд нарыг дагана, θ — тусгалын өнцгийг туяаны налуугаар
  function pose(r) {
    const o = optics(), w = o.W * SC / 2, fs = o.f * SC, piv = fs * 0.35, a = rays.geometry.attributes.position.array; let k = 0;
    if (!r) { tr.rotation.z = 1.2; rays.visible = false; sunS.visible = false; return; }
    sunVec(r.sp, _v); sunS.visible = true; sunS.position.set(asm.position.x + _v.x * 8.5, Math.max(1.2, _v.y * 8.5), asm.position.z + _v.z * 8.5);
    const vl = P.axis === "ew" ? [-_v.z, _v.y, _v.x] : [_v.x, _v.y, _v.z]; tr.rotation.z = Math.atan2(-vl[0], vl[1]);
    const sth_ = Math.sin(r.th * D2R) * Math.sign(vl[2] || 1);
    for (let i = 0; i < 9; i++) { const x = (-0.85 + 1.7 * i / 8) * w, y = x * x / (4 * fs) - piv, L = 2.2;
      a[k++] = x; a[k++] = y + L; a[k++] = sth_ * L; a[k++] = x; a[k++] = y; a[k++] = 0;
      const d = Math.hypot(x, fs - x * x / (4 * fs)); a[k++] = x; a[k++] = y; a[k++] = 0; a[k++] = 0; a[k++] = fs - piv; a[k++] = -sth_ * d; }
    rays.geometry.attributes.position.needsUpdate = true; rays.visible = true;
  }
  function tankCol(T0) {
    Ts = T0; const p = tank.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 1.6, t = T0 + (y - 0.5) * 22; const c = HT(clamp((t - 10) / 85, 0, 1)); tcol[i * 3] = c.r; tcol[i * 3 + 1] = c.g; tcol[i * 3 + 2] = c.b; }
    tank.geometry.attributes.color.needsUpdate = true;
  }
  // 12 сарын PTES тэнцэл: коллекторын талбай A, сав V, ачаалал Q (МВт·ц/жил), градус-хоногоор хуваарилна
  function season() {
    const s = S(), A = +P.A, V = +P.V, Qy = +P.Q, cap = 1000 * 4.19 * V / 3.6e6, UA = 0.25 * 5 * Math.pow(V, 2 / 3) / 1e6, out = [];
    const hdd = s.t.map((t, m) => Math.max(0, 18 - t) * MD[m]), HS = sum(hdd), dhw = 0.15; let Tst = 25, ann = { coll: 0, del: 0, load: 0, loss: 0, dump: 0 };
    for (let yr = 0; yr < 2; yr++) for (let m = 0; m < 12; m++) {
      const Tm = clamp(Tst + 15, 40, 120), q = day(m, P.axis, Tm).Qu * MD[m] * A / 1000, load = Qy * ((1 - dhw) * hdd[m] / HS + dhw / 12);
      let E = cap * (Tst - 10) + q, loss = UA * (Tst - 8) * 24 * MD[m]; E -= loss; const avail = Math.max(0, E - cap * (45 - 10)), del = Math.min(load, avail); E -= del;
      const dump = Math.max(0, E - cap * 85); E -= dump; Tst = clamp(10 + E / cap, 8, 95);
      if (yr) { out.push({ m, q, load, del, loss, T: Tst, dump }); ann.coll += q; ann.del += del; ann.load += load; ann.loss += loss; ann.dump += dump; }
    }
    return { out, ann, SF: ann.del / Math.max(1e-9, ann.load), cap, A, V };
  }
  function setChart() {
    X.bars(null);
    if (view === "eta") { X.chartCfg({ x: "(T_m − T_a)/DNI, K·м²/Вт", y: "η (тэвшин)", type: "line", series: Object.keys(HCE).map((k, i) => ({ n: HCE[k].n.split(" (")[0], c: ["#16a34a", "#f59e0b", "#dc2626"][i] })), lines: [], xr: [0, 0.4], yr: [0, 0.85] }); if (eta) eta.forEach((s, i) => X.plotSet(i, s)); return; }
    if (view === "year") { X.chartCfg({ x: "Сар", y: "МВт·ц / °C", type: "line", series: [{ n: "Коллектор", c: "#ca8a04" }, { n: "Ачаалал", c: "#dc2626" }, { n: "Нарнаас хангасан", c: "#16a34a" }, { n: "Савны T, °C", c: "#2563eb" }], lines: [], xr: [1, 12], yr: null });
      if (ses) { X.plotSet(0, ses.out.map((q) => [q.m + 1, +q.q.toFixed(1)])); X.plotSet(1, ses.out.map((q) => [q.m + 1, +q.load.toFixed(1)])); X.plotSet(2, ses.out.map((q) => [q.m + 1, +q.del.toFixed(1)])); X.plotSet(3, ses.out.map((q) => [q.m + 1, +q.T.toFixed(1)])); } return; }
    X.chartCfg({ x: "Нарны цаг, ц", y: "Вт/м² апертур", type: "line", series: [{ n: "DNI", c: "#f59e0b" }, { n: "DNI·cosθ", c: "#a16207" }, { n: "Ашигтай дулаан q_u", c: "#dc2626" }], lines: [], xr: [4, 20], yr: null });
    if (dayR) { const lim = hh >= 0 ? hh : 99, ok = dayR.pts.filter((p) => p.r && p.h <= lim); X.plotSet(0, ok.map((p) => [p.h, Math.round(p.r.dni)])); X.plotSet(1, ok.map((p) => [p.h, Math.round(p.r.dni * p.r.cth)])); X.plotSet(2, ok.map((p) => [p.h, Math.round(p.r.qu / dayR.o.W)])); }
  }
  function drawBoard() {
    dirty = false; const o = optics(), m = clamp(P.m - 1, 0, 11), cur = dayR && hh >= 0 ? dayR.pts.find((p) => p.h >= hh) : null, r = cur && cur.r;
    scr.set((x, W, H) => {
      txt(x, `Параболик тэвшин · ${S().n} · ${MON[m]} сар · ${P.axis === "ns" ? "N–S тэнхлэг" : "E–W тэнхлэг"}`, 22, 32, { px: 26, w: 800, c: "#fde68a", max: W - 44 });
      kv(x, [["Фокус f", `${nf(o.f, 2)} м`], ["Концентрац C = W/πD", `${nf(o.C, 1)} (идеал ${nf(o.Cid, 0)})`], ["Оптик алдаа σ_нийт", `${nf(o.st * 1000, 1)} мрад`], ["Барьцын коэф. γ", nf(o.g, 3), o.g > 0.95 ? "#86efac" : "#fdba74"], ["η₀ = ρτα·γ", nf(o.eta0, 3)]], 22, 84, W / 2 - 50, 40, 21);
      kv(x, r ? [["Нарны цаг", nf(cur.h, 2)], ["DNI", `${Math.round(r.dni)} Вт/м²`], ["Тусгалын өнцөг θ", `${nf(r.th, 1)}°`], ["IAM·cosθ·f_end", nf(r.K * r.cth * r.fe, 3)], ["q_алдагдал", `${Math.round(r.ql)} Вт/м`], ["q_u", `${Math.round(r.qu / o.W)} Вт/м²`, "#fde68a"]] : dayR ? [["Өдрийн q_u", `${nf(dayR.Qu, 2)} кВт·ц/м²`, "#fde68a"], ["DNI нийт", `${nf(dayR.Qd, 2)} кВт·ц/м²`], ["Косинусын алдагдал", `${nf((1 - dayR.Qc / Math.max(1e-9, dayR.Qd)) * 100, 1)} %`]] : [["Өдрийн дагалтыг", "гүйлгэнэ үү"]], W / 2 + 10, 84, W / 2 - 34, 38, 21);
      if (ses) txt(x, `PTES ${grp(ses.V)} м³, талбай ${grp(ses.A)} м²: нарны хувь ${nf(ses.SF * 100, 0)} %, савны алдагдал ${grp(ses.ann.loss)} МВт·ц/жил, T_max ${nf(Math.max(...ses.out.map((q) => q.T)), 0)} °C`, 22, H - 34, { px: 20, c: "#f8fafc", max: W - 44 });
    });
  }
  function finishDay() {
    const d = dayR; if (!d) return; X.step(1);
    X.row([S().n, `${MON[d.m]} сар`, P.axis === "ns" ? "N–S" : "E–W", HCE[Hk()].n.split(" (")[0], +P.Tm, +nf(d.o.g, 3), +nf(d.o.eta0, 3), +nf(d.Qd, 2), +nf((1 - d.Qc / Math.max(1e-9, d.Qd)) * 100, 1), +nf(d.Qu, 2)]);
    X.result(`<b>${MON[d.m]} сарын өдөр:</b> DNI ${nf(d.Qd, 2)} кВт·ц/м², тэвшний хавтгайд DNI·cosθ ${nf(d.Qc, 2)} — косинусын алдагдал <b>${nf((1 - d.Qc / Math.max(1e-9, d.Qd)) * 100, 1)} %</b>. Ашигтай дулаан <b>${nf(d.Qu, 2)} кВт·ц/м²</b> (T<sub>m</sub> = ${P.Tm} °C, ${HCE[Hk()].n}). ${P.axis === "ns" ? "N–S тэнхлэг өвөл нар намхан үед θ их тул өвлийн гарц бага, зун их." : "E–W тэнхлэг үд дунд θ ≈ 0 боловч өглөө оройд косинусын алдагдал их; жилийн гарц жигд."}`);
  }
  const I = {
    title: "Концентрацитай нарны дулаан: параболик тэвшний оптик, дагалтын косинусын алдагдал, хүлээн авагчийн алдагдал ба улирлын хуримтлуур",
    goal: "Параболик тэвшний <b>геометрийн концентрац</b>, ирмэгийн өнцөг ба оптик алдаанаас <b>барьцын коэффициент γ</b>-г тооцох; нэг тэнхлэгт дагалтын <b>косинусын алдагдал</b>-ыг N–S ба E–W тэнхлэгээр өдөр, улирлаар харьцуулах; хүлээн авагчийн 3 төрлийн <b>дулааны алдагдал</b>-аар η-муруй байгуулах; зун цэнэглэж өвөл халаах <b>улирлын хуримтлуур (PTES)</b>-ын 12 сарын тэнцэл ба нарны хувийг тогтоох.",
    kit: ["Параболик тэвшний модуль (SCA), хүлээн авагч хоолой (HCE)", "Гидравлик дагалтын хөтлүүр, нарны байрлалын алгоритм", "Пиргелиометр (DNI) — сургалтын цэлмэг тэнгэрийн загвар", "Улирлын дулаан хуримтлуур (PTES), ялтсан дулаан солилцуур, дүүргийн дулааны сүлжээ"],
    theory: "<p><b>Оптик:</b> фокус f = W/(4·tan(φ<sub>r</sub>/2)); геометрийн концентрац C = W/(πD), цилиндр хүлээн авагчийн хязгаар C<sub>max</sub> = sinφ<sub>r</sub>/(π·sinθ<sub>s</sub>), θ<sub>s</sub> = 4.65 мрад. Ойсон туяаны алдаа σ<sup>2</sup> = σ<sub>нар</sub><sup>2</sup> + (2σ<sub>налуу</sub>)<sup>2</sup> + σ<sub>дагалт</sub><sup>2</sup> + σ<sub>байрлал</sub><sup>2</sup>; барьц γ = ⟨erf(δ<sub>a</sub>(ψ)/(√2σ))⟩, δ<sub>a</sub> = asin(D/2r), r = 2f/(1 + cosψ). η<sub>0</sub> = ρ<sub>m</sub>·τ·α·γ.</p>" +
      "<p><b>Дагалт:</b> N–S хэвтээ тэнхлэг (E–W дагалт): cosθ = √(cos<sup>2</sup>θ<sub>z</sub> + cos<sup>2</sup>δ·sin<sup>2</sup>ω); E–W тэнхлэг: cosθ = √(1 − cos<sup>2</sup>δ·sin<sup>2</sup>ω). IAM K(θ) = 1 − 8.84·10<sup>−4</sup>θ − 5.369·10<sup>−5</sup>θ<sup>2</sup> (LS-2), төгсгөлийн алдагдал 1 − f·tanθ/L. DNI — Hottel-ийн цэлмэг загвар × сарын үүлшлийн коэф. (сургалтын утга).</p>" +
      "<p><b>Энергийн тэнцэл:</b> q<sub>u</sub>′ = DNI·W·η<sub>0</sub>·K(θ)·cosθ·f<sub>end</sub> − q′<sub>алд</sub>(ΔT); вакуумт q′ ≈ 0.2ΔT + 1.1·10<sup>−8</sup>ΔT<sup>4</sup> Вт/м, нүцгэнд конвекц + ε·σ(T<sub>r</sub><sup>4</sup> − T<sub>тэнгэр</sub><sup>4</sup>). η = q<sub>u</sub>/(DNI·W) нь (T<sub>m</sub> − T<sub>a</sub>)/DNI-ийн функц. <b>PTES:</b> E = ρc<sub>p</sub>V(T − 10), алдагдал UA·(T − 8), UA ≈ 0.25 Вт/м²K × 5V<sup>2/3</sup>; ачаалал градус-хоногоор (суурь 18 °C) + 15 % халуун ус; хангалт T &gt; 45 °C үед.</p>",
    safety: "Тэвшний фокусын шугамд гар, биеэ бүү оруул — 30–80 дахин төвлөрсөн цацраг түлэгдэл, нүдний гэмтэл үүсгэнэ; засвар хийхдээ тэвшийг «хамгаалалтын» (stow) байрлалд эргүүлж түгжинэ. Халаах шингэн (термо тос, 300 °C хүртэл) — гал, түлэгдлийн аюултай; хоолойн хөлдөлтөөс сэргийлж өвөл шингэнийг эргэлдүүлж эсвэл гликоль хэрэглэнэ. Хүчтэй салхинд (&gt; 14 м/с) тэвшийг stow байрлалд оруулна.",
    steps: ["W, φ_r, D, σ_налууг өөрчилж концентрац, барьц γ, η₀-ийг тооцно", "Өдрийн дагалтыг гүйлгэж косинусын ба төгсгөлийн алдагдлыг бүртгэнэ", "N–S ба E–W тэнхлэгийн өвөл, зуны гарцыг харьцуулна", "Хүлээн авагчийн 3 төрлийн η-муруйг байгуулж харьцуулна", "Улирлын хуримтлуурын 12 сарын тэнцлээр нарны хувийг тогтооно"],
    params: [
      { k: "site", n: "Байршил", opts: SITE_OPTS, v: "dz" },
      { k: "W", n: "Апертурын өргөн W", u: "м", min: 1.5, max: 6.8, step: 0.01, v: 5.77 },
      { k: "phr", n: "Ирмэгийн өнцөг φ_r", u: "°", min: 50, max: 120, step: 1, v: 80 },
      { k: "D", n: "Хүлээн авагчийн диаметр D", u: "мм", min: 25, max: 90, step: 1, v: 70 },
      { k: "sig", n: "Толины налуугийн алдаа σ", u: "мрад", min: 1, max: 8, step: 0.1, v: 2.5 },
      { k: "rm", n: "Толины ойлт ρ_m", min: 0.8, max: 0.96, step: 0.005, v: 0.935 },
      { k: "hce", n: "Хүлээн авагч", opts: Object.keys(HCE).map((k) => [k, HCE[k].n]), v: "vac" },
      { k: "axis", n: "Дагалтын тэнхлэг", opts: [["ns", "N–S тэнхлэг (зүүн–баруун дагалт)"], ["ew", "E–W тэнхлэг (хойд–өмнө дагалт)"]], v: "ns" },
      { k: "Tm", n: "Шингэний дундаж T_m", u: "°C", min: 40, max: 350, step: 5, v: 120 },
      { k: "m", n: "Сар", min: 1, max: 12, step: 1, v: 6 },
      { k: "A", n: "Коллекторын талбай (PTES)", u: "м²", min: 1000, max: 30000, step: 500, v: 8000 },
      { k: "V", n: "Хуримтлуурын эзэлхүүн", u: "м³", min: 2000, max: 80000, step: 1000, v: 30000 },
      { k: "Q", n: "Дулааны жилийн ачаалал", u: "МВт·ц", min: 500, max: 12000, step: 100, v: 4000 },
    ],
    actions: [{ k: "run", n: "Өдрийн дагалтыг гүйлгэх", pri: true, icon: "play" }, { k: "axc", n: "N–S ↔ E–W (VI ба XII)", icon: "shuffle" }, { k: "eta", n: "η-муруй (3 хүлээн авагч)", icon: "board" }, { k: "season", n: "Улирлын хуримтлуур 12 сар", icon: "zap" }],
    chart: { x: "Нарны цаг, ц", y: "Вт/м² апертур", type: "line", series: [{ n: "DNI" }, { n: "DNI·cosθ" }, { n: "q_u" }] },
    cols: ["Байршил", "Хугацаа", "Тэнхлэг", "Хүлээн авагч", "T_m, °C", "γ", "η₀", "DNI, кВт·ц/м²", "Косинус алд., %", "q_u, кВт·ц/м²"],
    view: { pos: [0.4, 7.2, 11.4], target: [0.2, 1.0, -0.4] },
    reset() { hh = -1; dayR = null; eta = null; ses = null; axc = null; view = "day"; lay = ""; build(); pose(hour(NDAY[clamp(P.m - 1, 0, 11)], 10, optics(), P.axis, +P.Tm, 1)); tankCol(30); setChart(); dirty = true; X.result(null); },
    onParam(k) {
      if (["W", "phr", "D", "axis"].includes(k)) build();
      if (["W", "phr", "D", "sig", "rm", "hce"].includes(k)) X.step(0);
      if (hh < 0) pose(hour(NDAY[clamp(P.m - 1, 0, 11)], 10, optics(), P.axis, +P.Tm, 1));
      if (["A", "V", "Q", "site"].includes(k)) ses = null;
      dirty = true;
    },
    onAction(k) {
      const m = clamp(P.m - 1, 0, 11);
      if (k === "run") {
        if (hh >= 0) { hh = -1; X.act("run", { n: "Өдрийн дагалтыг гүйлгэх", on: false }); return; }
        dayR = day(m, P.axis, +P.Tm, true); hh = 4; view = "day"; setChart(); X.act("run", { n: "Зогсоох", on: true });
      } else if (k === "axc") {
        axc = {}; for (const ax of ["ns", "ew"]) for (const mm of [5, 11]) axc[ax + mm] = day(mm, ax, +P.Tm);
        for (const ax of ["ns", "ew"]) for (const mm of [5, 11]) { const d = axc[ax + mm]; X.row([S().n, `${MON[mm]} сар`, ax === "ns" ? "N–S" : "E–W", HCE[Hk()].n.split(" (")[0], +P.Tm, +nf(d.o.g, 3), +nf(d.o.eta0, 3), +nf(d.Qd, 2), +nf((1 - d.Qc / Math.max(1e-9, d.Qd)) * 100, 1), +nf(d.Qu, 2)]); }
        X.step(2); X.bars([["N–S VI", +nf(axc.ns5.Qu, 2), "#ca8a04"], ["E–W VI", +nf(axc.ew5.Qu, 2), "#2563eb"], ["N–S XII", +nf(axc.ns11.Qu, 2), "#a16207"], ["E–W XII", +nf(axc.ew11.Qu, 2), "#1d4ed8"]]);
        X.result(`<b>Тэнхлэгийн харьцуулалт (q<sub>u</sub>, кВт·ц/м²·өдөр):</b> VI сард N–S ${nf(axc.ns5.Qu, 2)} ↔ E–W ${nf(axc.ew5.Qu, 2)}; XII сард N–S ${nf(axc.ns11.Qu, 2)} ↔ E–W ${nf(axc.ew11.Qu, 2)}. ${S().lat > 45 ? "Өндөр өргөрөгт" : "Говьд"} өвлийн халаалтад E–W тэнхлэг (өвөл/зуны харьцаа ${nf(axc.ew11.Qu / Math.max(1e-6, axc.ew5.Qu), 2)}) N–S-ээс (${nf(axc.ns11.Qu / Math.max(1e-6, axc.ns5.Qu), 2)}) илүү жигд.`);
      } else if (k === "eta") {
        const o = optics(), s = S(); eta = Object.keys(HCE).map((hk) => { const h = HCE[hk], e0 = +P.rm * h.tau * h.a * o.g, pts = []; for (let x = 0; x <= 0.4001; x += 0.02) { const dT = x * 900; pts.push([+x.toFixed(2), +Math.max(0, e0 - hceLoss(hk, +P.D, dT, 10) / (900 * o.W)).toFixed(4)]); } return pts; });
        view = "eta"; setChart(); X.step(3);
        const x0 = (+P.Tm - 10) / 900, at = eta.map((p) => p[clamp(Math.round(x0 / 0.02), 0, p.length - 1)][1]);
        X.result(`<b>η-муруй (DNI 900 Вт/м², θ = 0):</b> T<sub>m</sub> = ${P.Tm} °C үед вакуумт η = ${nf(at[0], 3)}, вакуум алдагдсан ${nf(at[1], 3)}, нүцгэн ${nf(at[2], 3)}. Нүцгэн хоолой 100 °C-ээс дээш ашиггүй; вакуум алдагдвал алдагдал ~4 дахин өсдөг тул HCE-ийн шилийг IR камераар тогтмол шалгана (${s.n}).`);
      } else if (k === "season") {
        ses = season(); view = "year"; setChart(); tankCol(Math.max(...ses.out.map((q) => q.T))); X.step(4);
        X.row([S().n, "Жил (PTES)", P.axis === "ns" ? "N–S" : "E–W", HCE[Hk()].n.split(" (")[0], "T_s+15", "—", "—", "—", "—", +nf(ses.ann.coll * 1000 / ses.A, 0)]);
        const mx = ses.out.reduce((a, b) => (b.T > a.T ? b : a));
        X.result(`<b>Улирлын хуримтлуур:</b> коллектор ${grp(ses.ann.coll)} МВт·ц/жил (${grp(ses.ann.coll * 1000 / ses.A)} кВт·ц/м²), ачаалал ${grp(ses.ann.load)} МВт·ц, нарнаас <b>${grp(ses.ann.del)} МВт·ц — нарны хувь ${nf(ses.SF * 100, 0)} %</b>; савны алдагдал ${grp(ses.ann.loss)} МВт·ц, сав дүүрч defocus хийсэн ${grp(ses.ann.dump)} МВт·ц. Сав ${MON[mx.m]} сард ${nf(mx.T, 0)} °C хүрч, өвөл 45 °C-ээс доош буухад нэмэлт эх үүсвэр (дулааны насос/зуух) шаардлагатай.`);
      }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (hh >= 0 && dayR) {
        const h0 = hh; hh += dt * 1.6; const p = dayR.pts.find((q) => q.h >= hh);
        if (Math.floor(h0 * 4) !== Math.floor(hh * 4) && p) { pose(p.r); if (p.r) { X.plot(0, p.h, Math.round(p.r.dni)); X.plot(1, p.h, Math.round(p.r.dni * p.r.cth)); X.plot(2, p.h, Math.round(p.r.qu / dayR.o.W)); } dirty = true; }
        if (hh > 20) { hh = -1; X.act("run", { n: "Өдрийн дагалтыг гүйлгэх", on: false }); finishDay(); }
      }
      if (dirty && g8(dt)) drawBoard();
    },
    read() { const o = optics(); return [["Концентрац C", nf(o.C, 1)], ["Барьц γ", nf(o.g, 3)], ["η₀", nf(o.eta0, 3)], ["Өдрийн q_u", dayR ? nf(dayR.Qu, 2) : "—", "кВт·ц/м²"], ["Нарны хувь (PTES)", ses ? nf(ses.SF * 100, 0) : "—", "%"], ["Савны T", nf(Ts, 0), "°C"]]; },
    busy: () => hh >= 0,
    snap: () => ({ hh, view, ses: !!ses, eta: !!eta }),
    load(s) {
      if (!s) return; const h = num(s.hh, -1, 20, -1), v = oneOf(s.view, ["day", "eta", "year"], view);
      if (h >= 0 && hh < 0) { dayR = day(clamp(P.m - 1, 0, 11), P.axis, +P.Tm, true); hh = h; X.act("run", { n: "Зогсоох", on: true }); } else if (h < 0 && hh >= 0) { hh = -1; X.act("run", { n: "Өдрийн дагалтыг гүйлгэх", on: false }); }
      if (s.ses && !ses) { ses = season(); tankCol(Math.max(...ses.out.map((q) => q.T))); }
      if (s.eta && !eta) I.onAction("eta");
      if (v !== view) { view = v; setChart(); } dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= wind — Говийн салхин парк: сэрэлт, AEP, алдагдал ======================= */
// 4.2 МВт-ын ерөнхий турбин (D 136 м, тэнхлэг 112 м) — сургалтын утга; Говийн 12 секторын сарнай (0° = хойд, цагийн зүүний дагуу)
const WT = { Pr: 4.2, D: 136, H: 112, vin: 3, vr: 11.5, vout: 25 };
const ROSE_F = [0.06, 0.04, 0.04, 0.05, 0.06, 0.07, 0.07, 0.08, 0.10, 0.15, 0.18, 0.10], ROSE_A = [0.85, 0.8, 0.8, 0.85, 0.9, 0.95, 0.95, 1.0, 1.05, 1.15, 1.2, 1.05], WB_K = 2.1, G21 = 0.8857;
const ctOf = (v) => v < WT.vin || v > WT.vout ? 0 : v <= WT.vr ? 0.8 : 0.8 * Math.pow(WT.vr / v, 2.2);
// хоёр тойргийн огтлолцлын талбай (R — сэрэлт, r — ротор, d — төв хоорондын зай)
function ovl(R, r, d) {
  if (d >= R + r) return 0; if (d <= Math.abs(R - r)) return Math.PI * Math.min(R, r) ** 2;
  const a = Math.acos(clamp((d * d + r * r - R * R) / (2 * d * r), -1, 1)), b = Math.acos(clamp((d * d + R * R - r * r) / (2 * d * R), -1, 1));
  return r * r * (a - Math.sin(2 * a) / 2) + R * R * (b - Math.sin(2 * b) / 2);
}
const ICE_T = [[0, 0], [0.5, 0.5], [3, 5], [5, 12], [10, 25]]; // IEA Task 19: метеорологийн мөстөлт (% жил) → үйлдвэрлэлийн алдагдал (%) — сургалтын
const interp = (tb, x) => { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) return lerp(tb[i - 1][1], tb[i][1], (x - tb[i - 1][0]) / (tb[i][0] - tb[i - 1][0])); return tb[tb.length - 1][1]; };

M.wind = (X) => {
  const P = X.p, NMAX = 36, R0 = WT.D / 2, low = isLow();
  let pos = [], n = 0, ufx = [], sc = 1, cx = 0, cz = 0, res = null, aep = null, swp = null, spin = -1, spinPts = [], view = "turb", dirty = true, mapDirty = true, keyL = "";
  const g8 = gate(8), g4 = gate(4), heat = pal(X, ["#f2dcb0", "#fbbf24", "#f97316", "#b91c1c", "#4c0519"], 32), tpal = pal(X, ["#dc2626", "#f59e0b", "#22c55e"], 24);
  /* ---- 3D: элсэн тал (хурдны зураг), турбинууд (InstancedMesh), дэд станц, хэмжилтийн шон ---- */
  const [mcv, mc] = canvas(low ? 192 : 256, low ? 96 : 128), mtex = ctex(mcv);
  const ground = new T.Mesh(boxG(15.6, 0.05, 7.0), own(X, "#ffffff", { r: 0.95, map: mtex })); X.add(ground);
  const tw = imesh(X, cylG(0.03, 1, 0, 0, 0, 10, 0.055), X.mat("#eef2f6", { r: 0.45 }), NMAX), nc_ = imesh(X, boxG(0.09, 0.08, 0.2, 0, -0.04, -0.04), X.mat("#eef2f6", { r: 0.45 }), NMAX);
  const bl = imesh(X, boxG(0.05, 0.5, 0.012, 0, 0.03, 0), own(X, "#f8fafc", { r: 0.4 }), NMAX * 3);
  const tcol = imesh(X, new T.CylinderGeometry(0.06, 0.06, 0.02, 14), basic(X, "#ffffff"), NMAX);
  const sub = X.rbox(0.9, 0.5, 0.6, 0.04, "#94a3b8", { m: 0.3 }); X.add(sub, 6.6, 0.05, 2.7); X.tag(sub, "Дэд станц 35/220 кВ: экспортын хязгаар (curtailment) энд тогтоогдоно");
  const mast = X.cyl(0.02, 0.025, 1.3, "#ef4444"); X.add(mast, -6.8, 0.05, 2.6); X.tag(mast, "Салхины хэмжилтийн шон: 3 түвшний анемометр (зүсэлтийн α), чиглэл, мөстөлтийн мэдрэгч");
  const arrow = new T.Group(); arrow.add(X.cyl(0.05, 0.05, 1.4, X.mat("#0ea5e9", { e: "#0369a1", ei: 0.6 }))); const ah = X.cyl(0, 0.16, 0.35, X.mat("#0ea5e9", { e: "#0369a1", ei: 0.6 })); ah.position.y = 1.4; arrow.children[0].add(ah); arrow.children[0].rotation.x = Math.PI / 2; arrow.children[0].position.z = -0.7; X.add(arrow, -6.4, 1.6, -2.4);
  const lblA = X.label("Салхи", [-6.4, 2.0, -2.4]);
  const B = board(X, 4.0, 2.3, 1.2); X.add(B.g, 5.4, 0.05, -2.9, -0.15); const scr = B.scr;
  const ptr = { e: null, rc: new T.Raycaster() }, ph = (e) => { ptr.e = { clientX: e.clientX, clientY: e.clientY }; }; addEventListener("pointerdown", ph, true);
  X.tag(tw, "Салхин турбин — дарж тухайн турбины хурд, чадлыг харах", () => { const r = ptr.e && X.ray(ptr.e); if (!r) return; ptr.rc.ray.copy(r); const h = ptr.rc.intersectObject(tw, false)[0]; if (h && res && h.instanceId < n) { const i = h.instanceId; X.note(`T${i + 1}: хурд ${nf(res.u[i], 2)} м/с (−${nf(res.def[i] * 100, 1)} %), чадал ${nf(res.p[i], 2)} МВт`); } });
  const S = () => SITES[P.site] || SITES.ss;
  const rho = () => { const s = S(), Tm = sum(s.t) / 12; return 1.225 * Math.exp(-s.alt / 8435) * 288 / (273 + Tm); };
  const vEq = (v) => v * Math.cbrt(rho() / 1.225);
  const pOf = (v) => pcurve(vEq(v), WT.Pr, WT.vin, WT.vr, WT.vout);
  // байрлал (м): мөр — давамгай салхинд (300°) перпендикуляр, мөр хооронд sx·D, турбин хооронд sy·D, шатрын байрлал
  function layout() {
    const key = `${P.nr}|${P.nc}|${P.sx}|${P.sy}|${P.stag}`; if (key === keyL) return; keyL = key;
    const nr = P.nr | 0, nc = P.nc | 0, D = WT.D, th = 300 * D2R, d = [-Math.sin(th), Math.cos(th)], w = [-d[1], d[0]]; pos = []; n = Math.min(NMAX, nr * nc);
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { if (pos.length >= n) break; const a = i * +P.sx * D, b = (j - (nc - 1) / 2 + (P.stag && i % 2 ? 0.5 : 0)) * +P.sy * D; pos.push([a * d[0] + b * w[0], a * d[1] + b * w[1]]); }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of pos) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    cx = (x0 + x1) / 2; cz = (z0 + z1) / 2; sc = Math.min(11 / Math.max(1, x1 - x0 + 2 * D), 5.2 / Math.max(1, z1 - z0 + 2 * D));
    for (let i = 0; i < NMAX; i++) if (i < n) { const [x, z] = sp(i); putE(tw, i, x, 0.05, z); } else { hide(tw, i); hide(nc_, i); hide(tcol, i); for (let k = 0; k < 3; k++) hide(bl, i * 3 + k); }
    tw.instanceMatrix.needsUpdate = true; mapDirty = true;
  }
  const sp = (i) => [(pos[i][0] - cx) * sc - 0.6, (pos[i][1] - cz) * sc + 0.2];
  // нэг чиглэл θ, хурд v (тэнхлэгийн өндөрт) үеийн Йенсений сэрэлт
  function park(th, v, kw) {
    const d = [-Math.sin(th * D2R), Math.cos(th * D2R)], ord = pos.map((p, i) => [p[0] * d[0] + p[1] * d[1], i]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
    const u = new Float64Array(n), def = new Float64Array(n), p = new Float64Array(n), s2 = new Float64Array(n);
    for (const j of ord) {
      def[j] = Math.sqrt(s2[j]); u[j] = v * (1 - def[j]); p[j] = pOf(u[j]); const ct = ctOf(u[j]); if (ct <= 0) continue; const a = 1 - Math.sqrt(1 - ct);
      for (let i = 0; i < n; i++) { if (i === j) continue; const dx = pos[i][0] - pos[j][0], dz = pos[i][1] - pos[j][1], x = dx * d[0] + dz * d[1]; if (x <= 1) continue;
        const r = Math.abs(dx * d[1] - dz * d[0]), Rw = R0 + kw * x; if (r >= Rw + R0) continue; const df = a * (R0 / Rw) ** 2 * ovl(Rw, R0, r) / (Math.PI * R0 * R0); s2[i] += df * df; }
    }
    const P0 = pOf(v) * n, Pt = sum(p); return { u, def, p, Pt, P0, eff: P0 > 0 ? Pt / P0 : 1, th, v };
  }
  const hubF = () => Math.pow(WT.H / 10, +P.al);
  // жилийн эрчим: 12 сектор × 1 м/с bin; бохир (сэрэлтгүй), сэрэлттэй, хязгаарлалт
  function aepCalc(kw) {
    const s = S(), v10 = sum(s.v) / 12, hf = hubF(), lim = +P.plim; let G = 0, Wk = 0, Cu = 0;
    for (let k = 0; k < 12; k++) { const A = v10 / G21 * ROSE_A[k] * hf;
      for (let v = 1; v <= 25; v++) { const pr = wbF(v + 0.5, A, WB_K) - wbF(v - 0.5, A, WB_K); if (pr < 1e-6) continue; const r = park(k * 30, v, kw), h = 8760 * ROSE_F[k] * pr; G += r.P0 * h; Wk += r.Pt * h; Cu += Math.max(0, r.Pt - lim) * h; } }
    const ice = interp(ICE_T, +P.ice) * (P.ips ? 0.25 : 1) + (P.ips ? 0.3 * +P.ice : 0), lee = P.lep ? Math.min(1.5, 0.08 * +P.yrs) : Math.min(5, 0.35 * +P.yrs), dust = ({ dz: 60, ss: 70, ub: 15, mr: 10 }[P.site] || 40) / 8760 * 100 * 1.8;
    const net = (Wk - Cu) * (1 - ice / 100) * (1 - lee / 100) * (1 - dust / 100) * 0.97;
    return { G: G / 1000, Wk: Wk / 1000, Cu: Cu / 1000, wake: (1 - Wk / Math.max(1e-9, G)) * 100, ice, lee, dust, curt: Cu / Math.max(1e-9, Wk) * 100, net: net / 1000, cf: net / (n * WT.Pr * 8760) * 100 };
  }
  function drawMap() {
    mapDirty = false; const W = mcv.width, H = mcv.height, th = +P.dir * D2R, d = [-Math.sin(th), Math.cos(th)], kw = +P.k, v = +P.v, ct = ctOf(v), a = 1 - Math.sqrt(1 - Math.max(0, ct)), img = mc.createImageData(W, H);
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
      const xs = (px + 0.5) / W * 15.6 - 7.8, zs = (py + 0.5) / H * 7.0 - 3.5, xm = (xs + 0.6) / sc + cx, zm = (zs - 0.2) / sc + cz; let s2 = 0;
      for (let i = 0; i < n; i++) { const dx = xm - pos[i][0], dz = zm - pos[i][1], x = dx * d[0] + dz * d[1]; if (x <= 0) continue; const r = Math.abs(dx * d[1] - dz * d[0]), Rw = R0 + kw * x; if (r > Rw) continue; const df = a * (R0 / Rw) ** 2; s2 += df * df; }
      const c = heat(clamp(Math.sqrt(s2) / 0.35, 0, 1)), o = (py * W + px) * 4; img.data[o] = Math.round(Math.pow(c.r, 1 / 2.2) * 255); img.data[o + 1] = Math.round(Math.pow(c.g, 1 / 2.2) * 255); img.data[o + 2] = Math.round(Math.pow(c.b, 1 / 2.2) * 255); img.data[o + 3] = 255;
    }
    mc.putImageData(img, 0, 0); mtex.needsUpdate = true;
  }
  // гондол салхины эсрэг (ψ), ир эргэлт ∝ орон нутгийн хурд (TSR ≈ 8, дүрслэлийн хурдаар)
  function pose(dt) {
    const th = +P.dir * D2R, ps = Math.atan2(Math.sin(th), -Math.cos(th)), fx = Math.sin(ps) * 0.1, fz = Math.cos(ps) * 0.1;
    arrow.rotation.y = Math.atan2(-Math.sin(th), Math.cos(th));
    for (let i = 0; i < n; i++) {
      const [x, z] = sp(i), u = res ? res.u[i] : +P.v, on = u >= WT.vin && u <= WT.vout;
      ufx[i] = ((ufx[i] || 0) + (on ? dt * 8 * Math.min(u, WT.vr * 1.05) / R0 * 2.2 : 0)) % TAU;
      putE(nc_, i, x, 1.05, z, 0, ps); putE(tcol, i, x, 0.07, z);
      for (let k = 0; k < 3; k++) putE(bl, i * 3 + k, x + fx, 1.06, z + fz, 0, ps, ufx[i] + k * TAU / 3);
    }
    nc_.instanceMatrix.needsUpdate = true; bl.instanceMatrix.needsUpdate = true; tcol.instanceMatrix.needsUpdate = true;
  }
  function tint() { for (let i = 0; i < n; i++) tcol.setColorAt(i, tpal(res ? res.p[i] / Math.max(1e-9, pOf(+P.v)) : 1)); if (tcol.instanceColor) tcol.instanceColor.needsUpdate = true; }
  function calc() { res = park(+P.dir, +P.v, +P.k); tint(); dirty = true; }
  function setChart() {
    if (view === "sweep") { X.bars(null); X.chartCfg({ x: "Мөр хоорондын зай sx, D", y: "Паркийн үр ашиг, %", type: "both", series: [{ n: "η_парк (AEP)", c: "#2563eb" }, { n: "Газар, км²/10", c: "#a16207" }], lines: [], xr: [3, 12], yr: null }); if (swp) { X.plotSet(0, swp.map((q) => [q.sx, +q.eff.toFixed(2)])); X.plotSet(1, swp.map((q) => [q.sx, +(q.area * 10).toFixed(2)])); } return; }
    if (view === "spin") { X.bars(null); X.chartCfg({ x: "Салхины чиглэл, °", y: "Паркийн үр ашиг, %", type: "line", series: [{ n: `η (v = ${P.v} м/с)`, c: "#7c3aed" }], lines: [{ x: 300, n: "Давамгай 300°", c: "#0ea5e9" }], xr: [0, 360], yr: null }); X.plotSet(0, spinPts); return; }
    X.chartCfg({ x: "Турбин", y: "Чадал, МВт", type: "line", series: [{ n: "Чадал" }], lines: [], xr: null, yr: null });
    if (res) X.bars(Array.from(res.p).map((p, i) => [`T${i + 1}`, +p.toFixed(2), res.def[i] > 0.15 ? "#dc2626" : res.def[i] > 0.05 ? "#f59e0b" : "#16a34a"]));
  }
  function drawBoard() {
    dirty = false; const r = res;
    scr.set((x, W, H) => {
      txt(x, `Салхин парк · ${S().n} · ${n} × ${WT.Pr} МВт`, 22, 32, { px: 26, w: 800, c: "#fde68a", max: W - 44 });
      kv(x, [["Агаарын нягт ρ", `${nf(rho(), 3)} кг/м³`], ["Чиглэл / хурд", `${P.dir}° / ${P.v} м/с`], ["Паркийн чадал", r ? `${nf(r.Pt, 1)} / ${nf(r.P0, 1)} МВт` : "—", "#fde68a"], ["Паркийн η (энэ чиглэл)", r ? `${nf(r.eff * 100, 1)} %` : "—", r && r.eff < 0.85 ? "#fca5a5" : "#86efac"], ["Хамгийн их сэрэлт", r ? `${nf(Math.max(...r.def) * 100, 1)} %` : "—"]], 22, 82, W / 2 - 40, 40, 21);
      kv(x, aep ? [["AEP бохир", `${nf(aep.G, 0)} ГВт·ц`], ["Сэрэлт", `−${nf(aep.wake, 1)} %`], ["Мөс / элс / тоос", `−${nf(aep.ice, 1)} / ${nf(aep.lee, 1)} / ${nf(aep.dust, 1)} %`], ["Хязгаарлалт", `−${nf(aep.curt, 1)} %`, aep.curt > 3 ? "#fca5a5" : "#e2e8f0"], ["AEP цэвэр · CF", `${nf(aep.net, 0)} ГВт·ц · ${nf(aep.cf, 1)} %`, "#86efac"]] : [["AEP", "тооцоогүй"]], W / 2 + 10, 82, W / 2 - 34, 40, 21);
      txt(x, `sx ${P.sx}D × sy ${P.sy}D${P.stag ? " (шатар)" : ""} · k = ${P.k} · α = ${P.al} · хязгаар ${P.plim} МВт`, 22, H - 30, { px: 19, c: "#94a3b8", max: W - 44 });
    });
  }
  const rowOf = (tag) => X.row([tag, `${P.nr}×${P.nc}`, `${P.sx}×${P.sy}`, res ? `${res.th}° / ${res.v} м/с` : "—", res ? +nf(res.Pt, 1) : "—", res ? +nf(res.eff * 100, 1) : "—", aep ? +nf(aep.G, 0) : "—", aep ? +nf(aep.wake, 1) : "—", aep ? +nf(aep.ice + aep.lee + aep.dust, 1) : "—", aep ? +nf(aep.curt, 1) : "—", aep ? +nf(aep.net, 0) : "—", aep ? +nf(aep.cf, 1) : "—"]);
  const I = {
    title: "Говийн салхин цахилгаан станц: Йенсений сэрэлт, паркийн үр ашиг, мөстөлт, элсний элэгдэл ба сүлжээний хязгаарлалт",
    goal: "Турбинуудын <b>байршил ба зайн харьцаа</b>-аас хамаарах <b>сэрэлтийн алдагдал</b>-ыг Йенсен/Паркийн загвараар тооцох; салхины сарнай ба Вейбуллаар <b>AEP ба паркийн үр ашиг</b>-ийг гаргах; хүйтний <b>мөстөлт</b>, Говийн элсэн шуурганы <b>ирмэгийн элэгдэл</b>, сүлжээний <b>хязгаарлалт (curtailment)</b>-ын алдагдлыг нэмж цэвэр AEP ба CF-ийг тогтоох.",
    kit: [`Турбин ${WT.Pr} МВт, D = ${WT.D} м, тэнхлэг ${WT.H} м (сургалтын паспорт)`, "Салхины хэмжилтийн шон (3 түвшин), 12 секторын сарнай", "Паркийн байршлын төлөвлөгөө (мөр × турбин)", "Дэд станц, экспортын хязгаар"],
    theory: "<p><b>Йенсен/Парк (Katic 1986):</b> сэрэлтийн радиус R<sub>w</sub> = r<sub>0</sub> + k·x; хурдны дутагдал δ = (1 − √(1 − C<sub>T</sub>))·(r<sub>0</sub>/R<sub>w</sub>)<sup>2</sup>·A<sub>огтл</sub>/A<sub>0</sub>; олон сэрэлт квадрат нийлбэрээр δ = √Σδ<sub>i</sub><sup>2</sup>. k ≈ 0.075 (хуурай газар), 0.04–0.05 (тогтвортой давхарга, өвлийн шөнө). Паркийн үр ашиг η = ΣP<sub>i</sub>/(n·P(v<sub>∞</sub>)).</p>" +
      "<p><b>AEP:</b> тэнхлэгийн хурд v<sub>h</sub> = v<sub>10</sub>(h/10)<sup>α</sup>; сектор бүрд Вейбулл A<sub>s</sub>, k = 2.1; AEP = 8760·Σ<sub>s</sub> f<sub>s</sub>·Σ<sub>v</sub> p(v)·P<sub>парк</sub>(v, θ<sub>s</sub>). Агаарын нягт ρ = 1.225·e<sup>−z/8435</sup>·288/T, чадлын муруйд v<sub>eq</sub> = v(ρ/1.225)<sup>1/3</sup> (IEC 61400-12-1). Говьд 1000–1500 м өндөрт ρ 10–15 % бага.</p>" +
      "<p><b>Алдагдал (сургалтын утга):</b> мөстөлт — IEA Task 19 ангиллаар метеорологийн мөстөлтийн хувиас; ирэх ирмэгийн элэгдэл — хамгаалалтгүй 0.35 %/жил (≤ 5 %), LEP-тэй 0.08 %/жил; шороон шуурганы зогсолт; бэлэн байдал 97 %. <b>Хязгаарлалт:</b> E<sub>curt</sub> = Σ max(0, P<sub>парк</sub> − P<sub>лим</sub>)·h.</p>",
    safety: "Турбин руу −20 °C-аас хүйтэн, мөстөлттэй үед ойртохгүй: далбаанаас мөс шидэгдэх аюулын бүс ≈ 1.5·(H + D). Цамхагт авирахдаа уналтаас хамгаалах систем (EN 353-1), ротор түгжээ (LOTO) заавал; салхи 15 м/с-ээс их үед гадна ажил хийхгүй. Элсэн шуурганы үед харагдац ба мэдрэгчийн алдаанаас болж турбинуудыг удирдлагын төвөөс зогсооно.",
    steps: ["Салхины чиглэл, хурдыг тохируулж турбин бүрийн сэрэлтийн алдагдлыг тооцно", "Чиглэлийг 360° эргүүлж паркийн үр ашиг чиглэлээс хэрхэн хамаарахыг харна", "Салхины сарнай ба Вейбуллаар AEP, паркийн үр ашгийг тооцно", "Мөр хоорондын зайг шүүрдэж газрын талбай ↔ үр ашгийн тохироог сонгоно", "Мөстөлт, элсний элэгдэл, хязгаарлалтын алдагдлыг нэмж цэвэр AEP, CF-ийг гаргана"],
    params: [
      { k: "site", n: "Байршил", opts: SITE_OPTS, v: "ss" },
      { k: "nr", n: "Мөрийн тоо", min: 1, max: 6, step: 1, v: 4 }, { k: "nc", n: "Мөр дэх турбин", min: 2, max: 6, step: 1, v: 5 },
      { k: "sx", n: "Мөр хоорондын зай sx", u: "D", min: 3, max: 12, step: 0.5, v: 7 }, { k: "sy", n: "Турбин хоорондын зай sy", u: "D", min: 2, max: 8, step: 0.5, v: 4 },
      { k: "stag", n: "Шатрын байрлал", bool: true, v: false },
      { k: "k", n: "Сэрэлтийн тэлэлт k", min: 0.03, max: 0.1, step: 0.005, v: 0.075 },
      { k: "dir", n: "Салхины чиглэл (хаанаас)", u: "°", min: 0, max: 359, step: 1, v: 300 }, { k: "v", n: "Тэнхлэгийн хурд", u: "м/с", min: 3, max: 25, step: 0.5, v: 9 },
      { k: "al", n: "Зүсэлтийн илтгэгч α", min: 0.08, max: 0.3, step: 0.01, v: 0.14 },
      { k: "ice", n: "Метеорологийн мөстөлт", u: "% жил", min: 0, max: 10, step: 0.1, v: 1 }, { k: "ips", n: "Далбаа халаах систем (IPS)", bool: true, v: false },
      { k: "yrs", n: "Ашиглалтын хугацаа", u: "жил", min: 0, max: 20, step: 1, v: 5 }, { k: "lep", n: "Ирмэгийн хамгаалалт (LEP)", bool: true, v: false },
      { k: "plim", n: "Экспортын хязгаар", u: "МВт", min: 10, max: 160, step: 5, v: 60 },
    ],
    actions: [{ k: "calc", n: "Сэрэлтийн тооцоо", pri: true, icon: "zap" }, { k: "spin", n: "Чиглэлийг 360° эргүүлэх", icon: "play" }, { k: "aep", n: "AEP ба алдагдал", icon: "board" }, { k: "sweep", n: "Зайн харьцаа шүүрдэх", icon: "shuffle" }],
    chart: { x: "Турбин", y: "Чадал, МВт", type: "line", series: [{ n: "Чадал" }] },
    cols: ["Тооцоо", "Мөр×турбин", "sx×sy, D", "Чиглэл / хурд", "P_парк, МВт", "η_парк, %", "AEP бохир, ГВт·ц", "Сэрэлт, %", "Мөс+элс+тоос, %", "Хязгаарлалт, %", "AEP цэвэр, ГВт·ц", "CF, %"],
    view: { pos: [0.3, 8.6, 9.8], target: [0.0, 0.4, -0.2] },
    reset() { keyL = ""; layout(); spin = -1; spinPts = []; aep = null; swp = null; view = "turb"; calc(); setChart(); pose(0); X.result(null); },
    onParam(k) {
      if (["nr", "nc", "sx", "sy", "stag"].includes(k)) { layout(); aep = null; }
      if (["site", "al", "ice", "ips", "yrs", "lep", "plim", "k"].includes(k)) aep = null;
      if (spin < 0) { calc(); mapDirty = true; if (view === "turb") setChart(); }
      lblA.set(`Салхи ${P.dir}°`); dirty = true;
    },
    onAction(k) {
      if (k === "calc") { calc(); view = "turb"; setChart(); rowOf("Нэг чиглэл"); X.step(0); const w = res.def.indexOf(Math.max(...res.def));
        X.result(`<b>${res.th}°, ${res.v} м/с:</b> паркийн чадал ${nf(res.Pt, 1)} МВт (сэрэлтгүй ${nf(res.P0, 1)}) — <b>η = ${nf(res.eff * 100, 1)} %</b>. Хамгийн их сэрэлт T${w + 1}: хурд −${nf(res.def[w] * 100, 1)} % → чадал −${nf((1 - res.p[w] / Math.max(1e-9, pOf(res.v))) * 100, 0)} % (P ∝ v³). ${res.v > WT.vr + 2 ? "Нэрлэсэн хурдаас дээш сэрэлтийн нөлөө багасна." : ""}`); }
      else if (k === "spin") { if (spin >= 0) { spin = -1; X.act("spin", { n: "Чиглэлийг 360° эргүүлэх", on: false }); return; } spin = 0; spinPts = []; view = "spin"; setChart(); X.act("spin", { n: "Зогсоох", on: true }); }
      else if (k === "aep") { aep = aepCalc(+P.k); rowOf("Жил (AEP)"); X.step(2); if ((+P.ice > 0 || +P.yrs > 0) && aep.Cu >= 0) X.step(4);
        X.result(`<b>AEP:</b> бохир ${nf(aep.G, 0)} ГВт·ц → сэрэлт −${nf(aep.wake, 1)} % (паркийн η ${nf(100 - aep.wake, 1)} %), хязгаарлалт −${nf(aep.curt, 1)} % (${nf(aep.Cu, 1)} ГВт·ц, хязгаар ${P.plim} МВт ↔ суурилагдсан ${nf(n * WT.Pr, 1)} МВт), мөстөлт −${nf(aep.ice, 1)} %${P.ips ? " (IPS-тэй)" : ""}, ирмэгийн элэгдэл −${nf(aep.lee, 1)} %${P.lep ? " (LEP-тэй)" : ""}, шороон шуурга −${nf(aep.dust, 1)} %. <b>Цэвэр ${nf(aep.net, 0)} ГВт·ц, CF ${nf(aep.cf, 1)} %</b>.`); }
      else if (k === "sweep") { const s0 = +P.sx; swp = []; for (let sx = 3; sx <= 12; sx += 1) { X.p.sx = sx; keyL = ""; layout(); const a = aepCalc(+P.k), area = (((P.nr | 0) - 1) * sx + 2) * ((P.nc | 0) * +P.sy + 1) * WT.D * WT.D / 1e6; swp.push({ sx, eff: 100 - a.wake, area }); }
        X.p.sx = s0; keyL = ""; layout(); calc(); view = "sweep"; setChart(); X.step(3); const b = swp.find((q) => q.eff >= 92) || swp[swp.length - 1];
        X.result(`<b>Зайн шүүрдэлт (sy = ${P.sy}D):</b> sx = 3D үед η ${nf(swp[0].eff, 1)} %, 12D үед ${nf(swp[swp.length - 1].eff, 1)} %. η ≥ 92 % хангах хамгийн бага зай ≈ <b>${b.sx}D</b> (талбай ${nf(b.area, 1)} км²). Давамгай салхины чиглэлд (300°) мөр хоорондын зайг их, хажуу зайг бага байлгадаг.`); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (spin >= 0) { spin += dt * 60; const th = Math.floor(spin / 10) * 10;
        if (!spinPts.length || spinPts[spinPts.length - 1][0] !== th) { if (th >= 360) { spin = -1; X.act("spin", { n: "Чиглэлийг 360° эргүүлэх", on: false }); X.step(1); const mn = spinPts.reduce((a, b) => (b[1] < a[1] ? b : a)); X.result(`<b>Чиглэлээр:</b> паркийн η хамгийн бага ${nf(mn[1], 1)} % — ${mn[0]}° (турбинууд салхины дагуу нэг шугамд). Давамгай 300° чиглэлд η ${nf(spinPts.find((q) => q[0] === 300)?.[1], 1)} %.`); }
          else { X.p.dir = th; const r = park(th, +P.v, +P.k); spinPts.push([th, +(r.eff * 100).toFixed(2)]); X.plot(0, th, +(r.eff * 100).toFixed(2)); res = r; tint(); mapDirty = true; dirty = true; lblA.set(`Салхи ${th}°`); } } }
      pose(dt); if (mapDirty && g4(dt)) drawMap(); if (dirty && g8(dt)) drawBoard();
    },
    read() { return [["Паркийн чадал", res ? nf(res.Pt, 1) : "—", "МВт"], ["η (энэ чиглэл)", res ? nf(res.eff * 100, 1) : "—", "%"], ["Агаарын нягт", nf(rho(), 3), "кг/м³"], ["AEP цэвэр", aep ? nf(aep.net, 0) : "—", "ГВт·ц"], ["CF", aep ? nf(aep.cf, 1) : "—", "%"]]; },
    busy: () => spin >= 0,
    snap: () => ({ spin, view, aep: !!aep }),
    load(s) {
      if (!s) return; const sp_ = num(s.spin, -1, 360, -1), v = oneOf(s.view, ["turb", "spin", "sweep"], view);
      if (sp_ >= 0 && spin < 0) { spin = sp_; spinPts = []; X.act("spin", { n: "Зогсоох", on: true }); } else if (sp_ < 0 && spin >= 0) { spin = -1; X.act("spin", { n: "Чиглэлийг 360° эргүүлэх", on: false }); }
      if (s.aep && !aep) aep = aepCalc(+P.k); if (v !== view) { view = v; setChart(); } dirty = true;
    },
    dispose() { removeEventListener("pointerdown", ph, true); },
  };
  return I;
};

/* ======================= hydro — бичил УЦС: FDC, суурилагдах чадал, мөсжилт, элс тунгаагуур ======================= */
// голын сарын дундаж урсац, м³/с (сургалтын утга, масштаб 1) ба уур амьсгалын станц
const RIV = {
  tuul: { n: "Туул голын маягийн (Хэнтий)", Q: [0.6, 0.45, 0.7, 3.5, 8.2, 14.5, 24.0, 22.0, 12.0, 5.2, 1.8, 0.9], site: "ub" },
  orkh: { n: "Орхон голын маягийн (Хангай)", Q: [1.2, 1.0, 1.3, 4.0, 9.0, 14.0, 20.0, 18.0, 11.0, 6.0, 2.5, 1.5], site: "mr" },
  stp: { n: "Талын гол (хаврын үер, зуны бороо)", Q: [0.02, 0.01, 0.1, 2.5, 3.0, 1.2, 2.8, 2.5, 1.0, 0.5, 0.1, 0.03], site: "ss" },
};
// турбины η(q = Q/Q_d) (ESHA-ийн хэлбэр, сургалтын утга), q_min, ажиллах даралтын муж, м
const TUR = {
  pelton: { n: "Пелтон", q: [[0.1, 0.70], [0.2, 0.83], [0.4, 0.89], [0.6, 0.90], [0.8, 0.90], [1, 0.89]], qmin: 0.1, H: [50, 1000] },
  xflow: { n: "Хөндлөн урсгалт (Банки)", q: [[0.1, 0.62], [0.2, 0.74], [0.4, 0.79], [0.6, 0.81], [0.8, 0.81], [1, 0.80]], qmin: 0.1, H: [3, 200] },
  francis: { n: "Фрэнсис", q: [[0.3, 0.62], [0.4, 0.76], [0.6, 0.87], [0.8, 0.92], [1, 0.90]], qmin: 0.3, H: [10, 350] },
  kaplan: { n: "Каплан (давхар тохируулгат)", q: [[0.2, 0.70], [0.4, 0.86], [0.6, 0.90], [0.8, 0.91], [1, 0.90]], qmin: 0.2, H: [2, 30] },
};

M.hydro = (X) => {
  const P = X.p, NY = 3, ND = 365 * NY, low = isLow();
  let seed = 1, q = null, ta = null, fdc = null, maf = 0, base = null, swp = null, sd = null, t0 = 0, yr = -1, yrOut = null, view = "fdc", dirty = true, spin = 0, curP = 0, curQ = 0;
  const g8 = gate(8);
  /* ---- 3D: тэгш өндөрлөг ба гол, далан (усан сан), тэжээх суваг, даралтат хоолой, станцын байр, гаргах суваг ---- */
  const terr = [boxG(15.6, 0.05, 7.0), boxG(4.8, 0.9, 7.0, -5.4, 0, 0), boxG(9, 0.9, 1.6, 0.6, 0, -2.7)]; X.g.add(new T.Mesh(mergeG(terr), X.mat("#8aa06a", { r: 0.95 })));
  const [wcv, wc] = canvas(128, 64); wc.fillStyle = "#3b82c4"; wc.fillRect(0, 0, 128, 64); for (let i = 0; i < 60; i++) { wc.fillStyle = `rgba(255,255,255,${0.1 + (i % 5) * 0.04})`; wc.fillRect((i * 37) % 128, (i * 13) % 64, 14 + (i % 4) * 6, 1.5); }
  const wtex = ctex(wcv); wtex.wrapS = wtex.wrapT = T.RepeatWrapping; wtex.repeat.set(6, 1);
  const wmat = own(X, "#ffffff", { r: 0.15, m: 0.1, map: wtex, op: 0.92 });
  const river = new T.Mesh(new T.PlaneGeometry(9.3, 1.0), wmat); river.rotation.x = -Math.PI / 2; river.position.set(3.15, 0.07, 0.8); X.g.add(river);
  const rapids = new T.Mesh(new T.PlaneGeometry(1.6, 1.0), wmat); rapids.rotation.x = -Math.PI / 2; rapids.rotation.y = 0.48; rapids.position.set(-2.2, 0.5, 0.8); X.g.add(rapids);
  const res_ = new T.Mesh(new T.PlaneGeometry(4.6, 1.6), wmat); res_.rotation.x = -Math.PI / 2; res_.position.set(-5.4, 0.93, 0.8); X.g.add(res_); X.tag(res_, "Ус авах толгой цөөрөм — тохируулгагүй, тасралтгүй (hydropeaking-гүй) горим");
  const dam = X.box(0.35, 0.35, 2.2, "#9ca3af", { r: 0.8 }); X.add(dam, -3.0, 0.9, 0.8); X.tag(dam, "Хаалт далан ба ус авах байгууламж: хог саатуулах сараалж, угаах хаалт");
  const rack = X.box(0.05, 0.3, 0.5, "#334155", { m: 0.6 }); X.add(rack, -2.95, 0.92, -0.45); X.tag(rack, "Хог саатуулах сараалж — өвөл frazil мөсөөр бөглөрнө (цахилгаан халаалт)");
  const canal = X.box(1.8, 0.12, 0.3, "#a8a29e"); X.add(canal, 1.2, 0.9, -2.1); const cw = new T.Mesh(new T.PlaneGeometry(1.8, 0.22), wmat); cw.rotation.x = -Math.PI / 2; cw.position.set(1.2, 1.03, -2.1); X.g.add(cw);
  // элс тунгаагуур (desander): нээлттэй камер, урд хана тунгалаг — ширхэгийн замнал харагдана
  const dsn = new T.Group(); X.g.add(dsn); const cm = X.mat("#a8a29e", { r: 0.9 }); [[2.8, 0.05, 0.7, -1.1, 0.5, -2.1], [2.8, 0.55, 0.06, -1.1, 0.5, -2.45], [0.06, 0.55, 0.7, -2.5, 0.5, -2.1], [0.06, 0.42, 0.7, 0.3, 0.5, -2.1]].forEach(([w, hh, d, x, y, z]) => { const b = X.box(w, hh, d, cm); b.position.set(x, y, z); dsn.add(b); });
  const dFront = X.box(2.8, 0.55, 0.04, own(X, "#cbd5e1", { op: 0.25 })); dFront.position.set(-1.1, 0.5, -1.75); dsn.add(dFront); X.tag(dFront, "Элс тунгаагуур: v ≤ v_угаалт, L = k·h·v/w — дарахад тооцоо", () => I.onAction("sand"));
  const dW = new T.Mesh(new T.PlaneGeometry(2.74, 0.64), own(X, "#60a5fa", { op: 0.3, side: true })); dW.rotation.x = -Math.PI / 2; dW.position.set(-1.1, 1.0, -2.1); dsn.add(dW);
  const heap = X.box(2.6, 0.06, 0.6, own(X, "#a16207", { r: 0.95 })); heap.position.set(-1.15, 0.55, -2.1); dsn.add(heap); X.tag(heap, "Тунасан элс — бункер дүүрэхэд гидравлик угаалт");
  const gate_ = X.box(0.14, 0.16, 0.06, "#1f2937"); gate_.position.set(0.18, 0.56, -1.73); dsn.add(gate_); X.tag(gate_, "Угаах хаалт: камерыг ээлжлэн (2 тасалгаа) угаана");
  const NPAR = 36, grain = imesh(X, new T.SphereGeometry(0.022, 6, 4), basic(X, "#ffffff"), NPAR, dsn); let gr = null;
  X.g.add(X.tube([[-2.9, 1.0, -0.4], [-2.9, 1.0, -1.6], [-2.55, 1.0, -2.1]], 0.1, "#a8a29e"));
  const fore = X.box(0.7, 0.5, 0.7, "#a8a29e"); X.add(fore, 2.4, 0.6, -2.1); X.tag(fore, "Даралтын сав (forebay): тунгаагуур, ус хаях хаалт");
  const pen = X.tube([[2.4, 0.95, -1.8], [2.9, 0.6, -1.0], [3.5, 0.25, -0.1], [3.9, 0.3, 0.0]], 0.09, "#475569", { r: 0.4 }); X.g.add(pen); X.tag(pen, "Даралтат хоолой (ган) — H_нет = H_бохир − h_f");
  const ph = X.rbox(1.4, 0.8, 1.0, 0.04, "#e7e5e4"); X.add(ph, 4.5, 0.05, -0.2); const roof = X.box(1.5, 0.08, 1.1, "#7f1d1d"); X.add(roof, 4.5, 0.85, -0.2); X.tag(ph, "Станцын байр: турбин, генератор, удирдлага");
  const runner = new T.Group(); runner.position.set(4.5, 1.5, 0.75); X.g.add(runner); const hub = X.cyl(0.08, 0.08, 0.3, "#1f2937", { m: 0.6 }); hub.rotation.x = Math.PI / 2; hub.position.z = -0.15; runner.add(hub); X.tag(hub, "Турбины сэнс (runner) — эргэлт ∝ чадал");
  const rbl = imesh(X, boxG(0.04, 0.32, 0.22, 0, 0.06, 0), X.mat("#cbd5e1", { m: 0.85, r: 0.25 }), 14, runner); for (let i = 0; i < 14; i++) putE(rbl, i, 0, 0, 0, 0, 0, i * TAU / 14); rbl.instanceMatrix.needsUpdate = true;
  const rlbl = X.label("Турбин", [4.5, 2.05, 0.75]);
  X.g.add(X.tube([[4.6, 0.1, 0.3], [4.8, 0.08, 0.55]], 0.08, "#64748b"));
  const floes = imesh(X, new T.CylinderGeometry(0.16, 0.18, 0.025, 7), X.mat("#f1f5f9", { r: 0.5 }), low ? 24 : 40); let fl = null;
  const B = board(X, 4.0, 2.3, 1.0); X.add(B.g, -1.2, 0.95, -2.9, 0); const scr = B.scr;
  const R = () => RIV[P.riv] || RIV.tuul, TB = () => TUR[P.tur] || TUR.xflow;
  function gen() {
    const r = rng(seed), Rv = R(), s = SITES[Rv.site], k = +P.scale; q = new Float64Array(ND); ta = new Float64Array(ND); let e = 0, ef = 0;
    for (let t = 0; t < ND; t++) {
      const doy = t % 365, mf = (doy + 0.5) / 365 * 12 - 0.5, m0 = Math.floor(mf), fr = mf - m0, i0 = (m0 + 12) % 12, i1 = (m0 + 13) % 12, w = (1 - Math.cos(fr * Math.PI)) / 2;
      e = 0.92 * e + 0.3 * Math.sqrt(1 - 0.92 * 0.92) * r.g(); if (doy > 150 && doy < 250 && r() < 0.04) ef += 1 + 2 * r(); ef *= 0.82;
      q[t] = lerp(Rv.Q[i0], Rv.Q[i1], w) * k * Math.exp(e - 0.045) * (1 + ef); ta[t] = lerp(s.t[i0], s.t[i1], w) + 4 * r.g();
    }
    const so = Array.from(q).sort((a, b) => b - a); fdc = so; maf = sum(so) / ND;
    fl = []; const rf = rng(seed ^ 0x3c3c); for (let i = 0; i < floes.count; i++) fl.push([rf() * 7.6, (rf() - 0.5) * 0.8, rf() * TAU]);
  }
  const Qp = (p) => fdc[clamp(Math.round(p / 100 * (ND - 1)), 0, ND - 1)];
  const ecoQ = () => P.eco === "q95" ? Qp(95) : P.eco === "t30" ? 0.3 * maf : 0.1 * maf;
  const Pin = (Qd) => GR * Qd * +P.H * 0.95 * interp(TB().q, 1) * 0.93;
  const winterDay = (doy) => doy < 90 || doy >= 319;
  // өдрийн ажиллагаа: n нэгж (тус бүр Q_d/n), q_min-ээс бага бол нэгжийг унтраана; мөсжилт T_агаар < −10 °C
  function day(t, Qd, Pi, rI) {
    const tb = TUR[P.tur] || TUR.xflow, nu = P.units | 0, qu = Qd / nu, doy = t % 365; let Qt = Math.min(Math.max(0, q[t] - ecoQ()), Qd), k = Math.min(nu, Math.ceil(Qt / qu - 1e-9));
    while (k > 0 && Qt / k < tb.qmin * qu) k--; Qt = k ? Math.min(Qt, k * qu) : 0;
    const eta = k ? interp(tb.q, Qt / k / qu) : 0, Hn = +P.H * (1 - 0.05 * (Qt / Qd) ** 2); let Pk = GR * Qt * Hn * eta * 0.93, ice = false;
    if (P.ice === "stop" && winterDay(doy)) Pk = 0; else if (ta[t] < -10 && winterDay(doy)) { ice = true; if (P.ice === "heat") Pk = Math.max(0, Pk * 0.92 - 0.02 * Pi); else Pk *= rI < 0.5 ? 0 : 0.4; }
    return { Qt, Pk, ice, k };
  }
  function run(Qd, keep) {
    const Pi = Pin(Qd), rI = rng(seed ^ 0x1ce); let E = 0, nI = 0, nz = 0; const out = keep ? [] : null;
    for (let t = 0; t < ND; t++) { const d = day(t, Qd, Pi, rI()); E += d.Pk * 24; if (d.ice) nI++; if (d.Pk <= 0) nz++; if (out && t < 365) out.push(d); }
    const Ey = E / NY; return { Qd, Pi, E: Ey, CF: Ey / Math.max(1e-9, Pi * 8760), nI: nI / NY, nz: nz / NY, out };
  }
  const capex = (Pk) => 9.0e6 * Pk * Math.pow(Math.max(Pk, 20) / 500, -0.25);
  function npv(o) { const C = capex(o.Pi), A = o.E * +P.tar - 0.02 * C, r = 0.08, N = 30, af = (1 - Math.pow(1 + r, -N)) / r; return { C, A, npv: -C + A * af, lcoe: (C / af + 0.02 * C) / Math.max(1e-9, o.E) }; }
  // элс тунгаагуур: Рубейн тунах хурд, Кампын урт L₀ = h·v/w, бүрэн холилттой (Дуббинс–Камп) барих үр ашиг, угаалт, IEC 62364 маягийн элэгдэл
  const DC = []; for (let i = 0; i < 18; i++) DC.push(0.02 * Math.pow(60, (i + 0.5) / 18)); // 0.02…1.2 мм лог ангиуд
  const KW = { pelton: 1.0, xflow: 0.55, francis: 0.7, kaplan: 0.6 }; // харьцангуй хурд W/√(2gH)
  const nuW = (T) => 1.79e-6 / (1 + 0.0337 * T + 0.000221 * T * T);
  const wR = (dmm, T) => { const d = dmm / 1000, z = 36 * nuW(T) ** 2 / (1.65 * 9.81 * d ** 3); return (Math.sqrt(2 / 3 + z) - Math.sqrt(z)) * Math.sqrt(1.65 * 9.81 * d); };
  const wSt = (dmm, T) => 1.65 * 9.81 * (dmm / 1000) ** 2 / (18 * nuW(T));
  function psd() { const sg = Math.log(2.2), f = DC.map((d) => Math.exp(-(Math.log(d / +P.d50) ** 2) / (2 * sg * sg))), t = sum(f); return f.map((v) => v / t); }
  function sand() {
    const Qd = Qp(+P.pex), Pi = Pin(Qd), Qc = 1.1 * Qd, h = +P.hh, L = +P.Lc, vs = 0.44 * Math.sqrt(+P.dc), v = Math.min(0.3, vs), B = Qc / (v * h), fr = psd(), kh = +P.qz / 100 * 1.5;
    const eta = (d, T) => 1 - Math.exp(-wR(d, T) * L / (h * v)), wc = wR(+P.dc, +P.tw), L0 = h * v / wc, dm0 = sum(fr.map((f, i) => f * DC[i])), rI = rng(seed ^ 0x1ce);
    let Min = 0, Mtr = 0, Mps = 0, Mbig = 0, PLn = 0, PLd = 0, dmax = 0;
    for (let t = 0; t < ND; t++) { const dd = day(t, Qd, Pi, rI()); if (dd.Qt <= 0) continue;
      const C = Math.min(6000, +P.cs * Math.pow(q[t] / maf, 1.6)) * (winterDay(t % 365) && ta[t] < -5 ? 0.05 : 1), Tw = clamp(2 + 0.7 * ta[t], 0.2, 20), m = dd.Qt * C * 86.4; // кг/хоног
      let tr = 0, ps = 0, big = 0, dps = 0; fr.forEach((f, i) => { const e = eta(DC[i], Tw); tr += f * e; ps += f * (1 - e); dps += f * (1 - e) * DC[i]; if (DC[i] > 0.2) big += f * (1 - e); });
      Min += m; Mtr += m * tr; Mps += m * ps; Mbig += m * big; dmax = Math.max(dmax, m * tr / 1500); PLn += C * dm0 * kh * 24; PLd += C * dps * kh * 24; }
    const Vh = 0.25 * h * L * B, nFl = Mtr / 1500 / Vh / NY, W = (KW[P.tur] || 0.6) * Math.sqrt(2 * 9.81 * +P.H), kS = 1e-10 * W ** 3.4 / NY, Sn = kS * PLn, Sd = kS * PLd, Tn = Sn > 0 ? clamp(2 / Sn, 0.25, 99) : 99, Td = Sd > 0 ? clamp(2 / Sd, 0.25, 99) : 99; // жилд 4-өөс олон засвар — ашиглах боломжгүй
    const ohC = 0.05 * capex(Pi) + 30 * 24 * base.E / 8760 * +P.tar, pvOH = (T) => { let a = 0; for (let k = 1; k * T <= 30; k++) a += ohC / Math.pow(1.08, k * T); return a; }, af = (1 - Math.pow(1.08, -30)) / 0.08;
    const Cd = 150000 * L * B * (1.25 * h + 0.5), flE = nFl * 0.5 * Pi * 1.5, npvN = base.ec.npv - pvOH(Tn), npvD = base.ec.npv - Cd - pvOH(Td) - flE * +P.tar * af;
    return { Qd, Pi, Qc, h, L, B, v, vs, wc, w20: wR(+P.dc, 20), wst: wSt(+P.dc, +P.tw), L0, L90: 2.3 * L0, etaC: eta(+P.dc, +P.tw), etaD: DC.map((d) => eta(d, +P.tw)), fr, Min: Min / NY / 1000, Mtr: Mtr / NY / 1000, Mps: Mps / NY / 1000, Mbig: Mbig / NY / 1000,
      Vh, nFl, Tfl: dmax > 0 ? Vh / dmax * 24 : Infinity, W, Sn, Sd, Tn, Td, Cd, flE, npvN, npvD };
  }
  function sandLook() { if (!sd) { for (let i = 0; i < NPAR; i++) hide(grain, i); grain.instanceMatrix.needsUpdate = true; return; }
    const r = rng(seed ^ 0x5a5d), cdf = []; let c = 0; sd.fr.forEach((f) => cdf.push((c += f))); gr = [];
    for (let i = 0; i < NPAR; i++) { const u = r(), k = Math.max(0, cdf.findIndex((x) => x >= u)), d = DC[k], xs = -Math.log(1 - 0.999 * r()) * sd.h * sd.v / (wR(d, +P.tw) * sd.L); gr.push({ xs, ph: r(), big: d > 0.2 }); grain.setColorAt(i, X.col(d > 0.2 ? "#b45309" : "#fde68a")); }
    if (grain.instanceColor) grain.instanceColor.needsUpdate = true; }
  function calcBase() { base = run(Qp(+P.pex), true); base.ec = npv(base); }
  function setChart() {
    X.bars(null);
    if (view === "sweep") { X.chartCfg({ x: "Суурилагдах чадал, кВт", y: "МВт·ц/жил · NPV (сая ₮/10)", type: "both", series: [{ n: "Жилийн эрчим, МВт·ц", c: "#2563eb" }, { n: "NPV, сая ₮ / 10", c: "#16a34a" }], lines: [], xr: null, yr: null }); if (swp) { X.plotSet(0, swp.map((s) => [Math.round(s.Pi), +(s.E / 1000).toFixed(1)])); X.plotSet(1, swp.map((s) => [Math.round(s.Pi), +(s.ec.npv / 1e7).toFixed(1)])); } return; }
    if (view === "sand") { X.chartCfg({ x: "Ширхэгийн диаметр d, мм", y: "η, % · хуримтлагдсан тархалт, % · w, мм/с", type: "line", series: [{ n: "Барих үр ашиг η (Дуббинс–Камп), %", c: "#16a34a" }, { n: "Хуримтлагдсан тархалт (масс), %", c: "#a16207" }, { n: "Тунах хурд w (Рубей), мм/с", c: "#2563eb" }, { n: "Стокс, мм/с (d ≤ 0.15 мм)", c: "#94a3b8" }], lines: [{ x: +P.dc, n: "Тооцооны d_c", c: "#7c3aed" }, { x: 0.2, n: "Элэгдлийн босго 0.2 мм", c: "#dc2626" }], xr: [0, 1.2], yr: [0, 100] });
      if (sd) { let c = 0; X.plotSet(0, DC.map((d, i) => [+d.toFixed(3), +(sd.etaD[i] * 100).toFixed(1)])); X.plotSet(1, DC.map((d, i) => [+d.toFixed(3), +((c += sd.fr[i]) * 100).toFixed(1)])); X.plotSet(2, DC.map((d) => [+d.toFixed(3), +Math.min(100, wR(d, +P.tw) * 1000).toFixed(2)])); X.plotSet(3, DC.filter((d) => d <= 0.15).map((d) => [+d.toFixed(3), +(wSt(d, +P.tw) * 1000).toFixed(2)])); } return; }
    if (view === "year") { X.chartCfg({ x: "Өдөр (1-р жил)", y: "м³/с", type: "line", series: [{ n: "Голын урсац", c: "#2563eb" }, { n: "Турбинаар", c: "#dc2626" }], lines: [{ y: ecoQ(), n: "Экологийн", c: "#16a34a" }, { y: Qp(+P.pex), n: "Q_d", c: "#7c3aed" }], xr: [0, 365], yr: null });
      if (yrOut) { const k = yr >= 0 ? Math.floor(yr) : 365; const a = [], b = []; for (let t = 0; t < k; t += 2) { a.push([t, +q[t].toFixed(3)]); b.push([t, +yrOut[t].Qt.toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); } return; }
    X.chartCfg({ x: "Давтагдах магадлал (exceedance), %", y: "Урсац Q, м³/с", type: "line", series: [{ n: "FDC (3 жил)", c: "#2563eb" }], lines: [{ y: Qp(+P.pex), n: `Q_d = Q${P.pex}`, c: "#7c3aed" }, { y: ecoQ(), n: "Экологийн урсац", c: "#16a34a" }, { y: maf, n: "Дундаж (MAF)", c: "#94a3b8" }], xr: [0, 100], yr: null });
    const pts = []; for (let p = 0; p <= 100; p += 1) pts.push([p, +Qp(p).toFixed(3)]); X.plotSet(0, pts);
  }
  function drawBoard() {
    dirty = false; const b = base, tb = TB(), hOk = +P.H >= tb.H[0] && +P.H <= tb.H[1], d = yr >= 0 && yrOut ? yrOut[Math.min(364, Math.floor(yr))] : null;
    scr.set((x, W, H) => {
      txt(x, `Бичил УЦС · ${R().n}`, 22, 30, { px: 25, w: 800, c: "#fde68a", max: W - 44 });
      kv(x, [["MAF · Q30 · Q95", `${nf(maf, 2)} · ${nf(Qp(30), 2)} · ${nf(Qp(95), 2)} м³/с`], ["Q_d (Q" + P.pex + ") · Q_eco", `${nf(Qp(+P.pex), 2)} · ${nf(ecoQ(), 2)} м³/с`], ["Турбин", `${tb.n} × ${P.units}`, hOk ? "#e2e8f0" : "#fca5a5"], ["P_суур · CF", b ? `${grp(b.Pi)} кВт · ${nf(b.CF * 100, 1)} %` : "—", "#fde68a"], ["Жилийн эрчим", b ? `${grp(b.E / 1000)} МВт·ц` : "—"], ["NPV · LCOE", b ? `${mnt(b.ec.npv)} · ${grp(b.ec.lcoe)} ₮/кВт·ц` : "—", b && b.ec.npv > 0 ? "#86efac" : "#fca5a5"]], 22, 76, W - 44, 37, 20);
      if (d) txt(x, `Өдөр ${Math.floor(yr) + 1}: Q ${nf(q[Math.floor(yr)], 2)} м³/с, T агаар ${nf(ta[Math.floor(yr)], 0)} °C, P ${grp(d.Pk)} кВт${d.ice ? " · МӨСЖИЛТ" : ""}`, 22, H - 28, { px: 20, c: d.ice ? "#93c5fd" : "#f8fafc", max: W - 44 });
      else if (!hOk) txt(x, `${tb.n}: H ${tb.H[0]}–${tb.H[1]} м мужид тохиромжтой`, 22, H - 28, { px: 20, c: "#fca5a5", max: W - 44 });
    });
  }
  function look(t) {
    const doy = t % 365, Qr = q[t], lvl = clamp(Math.log10(1 + Qr / Math.max(0.05, maf)) * 0.5, 0.1, 1), ice = winterDay(doy) && ta[t] < -5;
    river.scale.set(1, 0.6 + 0.5 * lvl, 1); wmat.color.copy(X.col(ice ? "#cfe3f2" : "#ffffff"));
    for (let i = 0; i < floes.count; i++) { if (!ice || !fl) { hide(floes, i); continue; } const f = fl[i]; putE(floes, i, f[0], 0.09, 0.8 + f[1], 0, f[2]); }
    floes.instanceMatrix.needsUpdate = true;
  }
  const rowOf = (lbl, o, ec) => X.row([R().n.split(" (")[0], lbl, TB().n.split(" (")[0], P.units | 0, +nf(o.Qd, 2), Math.round(o.Pi), +nf(o.E / 1000, 0), +nf(o.CF * 100, 1), Math.round(o.nI), ec ? +nf(ec.npv / 1e6, 0) : "—"]);
  const I = {
    title: "Бичил усан цахилгаан станц: урсацын давтамжийн муруй (FDC), суурилагдах чадал, өвлийн мөсжилт ба элс тунгаагуур",
    goal: "Голын 3 жилийн өдрийн урсацаас <b>FDC</b> байгуулж экологийн урсац, тооцооны урсац Q<sub>d</sub>-ийг тогтоох; турбины төрөл ба нэгжийн тоогоор <b>run-of-river</b> станцын жилийн эрчим, CF-ийг тооцох; <b>суурилагдах чадлыг шүүрдэж NPV</b>-ээр оновчлох; Монголын голын <b>өвлийн мөсжилт</b>-ийн горимуудыг харьцуулах; станцыг экологийн урсацыг үлдээсэн <b>тасралтгүй (hydropeaking-гүй)</b> горимоор ажиллуулж, <b>элс тунгаагуур</b>-ын хэмжээ (Рубейн тунах хурд, Кампын урт), угаах мөчлөг ба <b>турбины элэгдлийн эрсдэл</b>-ийг үнэлэх.",
    kit: ["Гидрологийн цуваа: 3 жилийн өдрийн урсац (сургалтын, seed-тэй)", "Ус авах байгууламж, хог саатуулах сараалж, тэжээх суваг, даралтын сав", "Даралтат хоолой, турбин (Пелтон / Банки / Фрэнсис / Каплан), генератор", "Агаарын температурын цуваа (мөсжилт)", "Тунадасны дээж: ширхэгийн бүрэлдэхүүн (шигшүүр), кварцын хувь, агууламж мг/л"],
    theory: "<p><b>FDC:</b> өдрийн урсацыг буурахаар эрэмбэлж, p = i/(N+1) давтагдах магадлалтай харгалзуулна; Q<sub>30</sub> — жилийн 30 % хугацаанд давагдах урсац. <b>Экологийн урсац:</b> Теннант (MAF-ийн 10 % — хамгийн бага, 30 % — сайн) эсвэл Q<sub>95</sub>. <b>Чадал:</b> P = ρgQH<sub>нет</sub>η<sub>т</sub>(q)η<sub>г</sub>, H<sub>нет</sub> = H − h<sub>f</sub>, h<sub>f</sub> ≈ 5 %·H·(Q/Q<sub>d</sub>)<sup>2</sup>, η<sub>г</sub> = 0.93.</p>" +
      "<p><b>Турбины муж:</b> Пелтон 50–1000 м, q<sub>min</sub> ≈ 0.1; Банки 3–200 м, хавтгай η(q); Фрэнсис 10–350 м, q<sub>min</sub> ≈ 0.3; Каплан 2–30 м. Олон нэгж бага урсацад ажиллах хугацааг уртасгана. <b>Эдийн засаг (сургалтын утга):</b> CAPEX ≈ 9 сая ₮/кВт·(P/500)<sup>−0.25</sup>, O&amp;M 2 %, r = 8 %, 30 жил: NPV = −C + (E·тариф − O&amp;M)·[1 − (1 + r)<sup>−N</sup>]/r, LCOE.</p>" +
      "<p><b>Мөсжилт:</b> T<sub>агаар</sub> &lt; −10 °C үед задгай усанд frazil мөс үүсч сараалж, суваг бөглөрнө; горим: XI–III зогсоох / сараалж халаах (P-ийн 2 %) / хамгаалалтгүй (өдрийн хагаст зогсолт, бусад нь 40 %). <b>Горим:</b> run-of-river, тасралтгүй — доод урсгалд Q<sub>эко</sub> + Q<sub>т</sub> хэвээр, hydropeaking-гүй.</p>" +
      "<p><b>Элс тунгаагуур:</b> тунах хурд — Рубей w = F·√((s − 1)gd), F = √(2/3 + 36ν²/((s − 1)gd³)) − √(36ν²/((s − 1)gd³)), s = 2.65; d &lt; 0.1 мм-д Стокс w = (s − 1)gd²/(18ν). Хүйтэн усанд ν өсч (0 °C-д 1.79·10⁻⁶ м²/с) w буурна. Камерын хурд v ≤ Кампын угаалтын хурд v<sub>s</sub> = 0.44√d (м/с, d мм) ба ≤ 0.3 м/с; B = 1.1Q<sub>d</sub>/(v·h). Кампын идеал урт L<sub>0</sub> = h·v/w; бүрэн холилттой үед η(d) = 1 − exp(−wL/(hv)), 90 %-д L<sub>90</sub> = 2.3·L<sub>0</sub>. Тунадас C = C<sub>MAF</sub>·(Q/MAF)<sup>1.6</sup>, мөсөн бүрхүүлийн дор ×0.05, ≤ 6000 мг/л. Угаалт: бункер V<sub>b</sub> = 0.25·h·L·B, ρ<sub>овоо</sub> = 1500 кг/м³, 2 тасалгааг ээлжлэн 1.5 ц угаана. <b>Элэгдэл</b> (IEC 62364 маягийн): PL = ΣC·K<sub>хэмжээ</sub>·K<sub>хэлбэр</sub>·K<sub>хатуулаг</sub>·Δt, K<sub>хатуулаг</sub> — кварцын хувь; S ∝ W<sup>3.4</sup>·PL, W = k·√(2gH); 2 мм элэгдэхэд их засвар (0.05·CAPEX + 30 хоног зогсолт). Коэффициентүүд — сургалтын утга.</p>",
    safety: "Далан, ус авах байгууламж дээр аврах цамц, хашлагатай гарцаар ажиллана; үерийн үед голын сайр, сувагт орохгүй. Даралтат хоолойн хаалтыг гэнэт хаавал усны цохилт (Жуковский Δp = ρ·a·Δv) хоолойг хагалж болно — хаалтыг удаан хаа. Өвөл мөс цоолж ажиллахдаа мөсний зузааныг (≥ 15 см хүнд) шалгаж, хос хүнээр ажиллана. Генераторыг засахдаа LOTO.",
    steps: ["Өдрийн урсацын цувааг FDC болгож Q30, Q95 ба экологийн урсацыг тогтооно", "Тооцооны урсац ба турбины төрлөөр жилийн ажиллагааг гүйлгэнэ", "Өвлийн мөсжилтийн горимуудыг (зогсоох, сараалж халаах) харьцуулна", "Суурилагдах чадлыг шүүрдэж NPV-ээр оновчтойг сонгоно", "Элс тунгаагуурын хэмжээ, угаах мөчлөг ба турбины элэгдлийн эрсдэлийг тооцно"],
    params: [
      { k: "riv", n: "Голын горим", opts: Object.keys(RIV).map((k) => [k, RIV[k].n]), v: "tuul" },
      { k: "scale", n: "Урсацын масштаб (ус хурах талбай)", min: 0.05, max: 2, step: 0.05, v: 0.3 },
      { k: "H", n: "Бохир даралт H", u: "м", min: 5, max: 200, step: 1, v: 40 },
      { k: "pex", n: "Тооцооны урсац Q_d = Q_p", u: "%", min: 5, max: 80, step: 1, v: 30 },
      { k: "tur", n: "Турбин", opts: Object.keys(TUR).map((k) => [k, TUR[k].n]), v: "xflow" },
      { k: "units", n: "Нэгжийн тоо", min: 1, max: 3, step: 1, v: 2 },
      { k: "eco", n: "Экологийн урсац", opts: [["t10", "Теннант — MAF-ийн 10 %"], ["q95", "Q95"], ["t30", "Теннант — MAF-ийн 30 %"]], v: "t10" },
      { k: "ice", n: "Өвлийн горим", opts: [["heat", "Сараалж халааж ажиллах"], ["stop", "XI–III зогсоох"], ["none", "Хамгаалалтгүй"]], v: "heat" },
      { k: "tar", n: "Тариф", u: "₮/кВт·ц", min: 100, max: 400, step: 5, v: 220 },
      { k: "d50", n: "Тунадасны медиан ширхэг d50", u: "мм", min: 0.05, max: 1, step: 0.01, v: 0.12 },
      { k: "qz", n: "Кварцын хувь", u: "%", min: 10, max: 90, step: 5, v: 60 },
      { k: "cs", n: "MAF үеийн тунадасны агууламж", u: "мг/л", min: 20, max: 2000, step: 10, v: 150 },
      { k: "dc", n: "Тооцооны ширхэг d_c", u: "мм", min: 0.1, max: 0.5, step: 0.05, v: 0.2 },
      { k: "hh", n: "Тунгаагуурын гүн h", u: "м", min: 1, max: 4, step: 0.1, v: 2.5 },
      { k: "Lc", n: "Тунгаагуурын урт L", u: "м", min: 10, max: 120, step: 1, v: 45 },
      { k: "tw", n: "Тооцооны усны температур", u: "°C", min: 0, max: 20, step: 1, v: 4 },
    ],
    actions: [{ k: "fdc", n: "FDC байгуулах", pri: true, icon: "board" }, { k: "year", n: "Жилийн ажиллагааг гүйлгэх", icon: "play" }, { k: "ice", n: "Мөсжилтийн 3 горим", icon: "zap" }, { k: "sweep", n: "Чадал шүүрдэх (NPV)", icon: "shuffle" }, { k: "sand", n: "Элс тунгаагуур ба элэгдэл", icon: "board" }, { k: "new", n: "Шинэ гидрологи (seed)", icon: "shuffle" }],
    chart: { x: "Давтагдах магадлал, %", y: "Q, м³/с", type: "line", series: [{ n: "FDC" }] },
    cols: ["Гол", "Тооцоо", "Турбин", "Нэгж", "Q_d, м³/с", "P, кВт", "E, МВт·ц/жил", "CF, %", "Мөсжилт, өдөр", "NPV, сая ₮"],
    view: { pos: [0.4, 6.8, 11.0], target: [0.0, 0.8, -0.4] },
    reset() { seed = newSeed(); gen(); calcBase(); swp = null; sd = null; sandLook(); yr = -1; yrOut = null; view = "fdc"; look(180); setChart(); dirty = true; X.result(null); },
    onParam(k) {
      const sOnly = ["d50", "qz", "cs", "dc", "hh", "Lc", "tw"].includes(k);
      if (["riv", "scale"].includes(k)) { gen(); swp = null; }
      if (!sOnly) calcBase(); if (sd) { sd = sand(); sandLook(); if (view === "sand") setChart(); }
      if (yr >= 0 && !sOnly) { yr = -1; X.act("year", { n: "Жилийн ажиллагааг гүйлгэх", on: false }); }
      if (view === "fdc" || view === "year") setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "fdc") { view = "fdc"; setChart(); X.step(0); X.result(`<b>FDC (${R().n}, масштаб ${P.scale}):</b> MAF ${nf(maf, 2)} м³/с, Q<sub>10</sub> ${nf(Qp(10), 2)}, Q<sub>30</sub> ${nf(Qp(30), 2)}, Q<sub>50</sub> ${nf(Qp(50), 2)}, Q<sub>95</sub> ${nf(Qp(95), 3)} м³/с. Өвлийн урсац (Q<sub>95</sub>) MAF-ийн ${nf(Qp(95) / maf * 100, 1)} % — мөсөн бүрхүүлийн дор голын урсац бараг зогсдог. Экологийн урсац ${nf(ecoQ(), 2)} м³/с үргэлж голд үлдэнэ.`); }
      else if (k === "year") { if (yr >= 0) { yr = -1; X.act("year", { n: "Жилийн ажиллагааг гүйлгэх", on: false }); return; } yrOut = base.out; yr = 0; view = "year"; setChart(); X.act("year", { n: "Зогсоох", on: true }); }
      else if (k === "ice") { const m0 = P.ice, rs = {}; for (const m of ["heat", "stop", "none"]) { X.p.ice = m; const o = run(Qp(+P.pex)); rs[m] = o; rowOf(`Мөс: ${m === "heat" ? "халаах" : m === "stop" ? "зогсоох" : "хамгаалалтгүй"}`, o, npv(o)); } X.p.ice = m0; calcBase(); X.step(2);
        X.bars([["Халаах", +nf(rs.heat.E / 1000, 0), "#16a34a"], ["Зогсоох", +nf(rs.stop.E / 1000, 0), "#2563eb"], ["Хамгаалалтгүй", +nf(rs.none.E / 1000, 0), "#dc2626"]]);
        X.result(`<b>Өвлийн горим (МВт·ц/жил):</b> сараалж халаах ${grp(rs.heat.E / 1000)}, XI–III зогсоох ${grp(rs.stop.E / 1000)}, хамгаалалтгүй ${grp(rs.none.E / 1000)} (мөсжилтийн ${nf(rs.none.nI, 0)} өдөр/жил). ${R().site === "ss" ? "Талын гол өвөл ёроол хүртэл хөлддөг тул өвлийн ажиллагаа бараг тэг." : "Өвлийн урсац бага тул зогсоох нь эрчмийн бага хэсгийг алдах боловч тоног төхөөрөмжийг хамгаална."}`); }
      else if (k === "sweep") { swp = []; for (let p = 5; p <= 80; p += 5) { const o = run(Qp(p)); o.ec = npv(o); o.p = p; swp.push(o); } const b = swp.reduce((a, c) => (c.ec.npv > a.ec.npv ? c : a)); view = "sweep"; setChart(); rowOf(`Оновчтой Q${b.p}`, b, b.ec); X.step(3);
        X.result(`<b>Чадлын шүүрдэлт:</b> Q<sub>d</sub> = Q<sub>5</sub>…Q<sub>80</sub>. NPV хамгийн их нь <b>Q<sub>${b.p}</sub> = ${nf(b.Qd, 2)} м³/с, ${grp(b.Pi)} кВт</b> (E ${grp(b.E / 1000)} МВт·ц, CF ${nf(b.CF * 100, 1)} %, NPV ${mnt(b.ec.npv)}, LCOE ${grp(b.ec.lcoe)} ₮/кВт·ц). Том чадалд CF буурч, бага чадалд эрчим алдагдана.`); }
      else if (k === "sand") { if (yr >= 0) { yr = -1; X.act("year", { n: "Жилийн ажиллагааг гүйлгэх", on: false }); } sd = sand(); sandLook(); view = "sand"; setChart(); X.step(4); const z = sd, rn = R().n.split(" (")[0], tn = TB().n.split(" (")[0];
        X.row([rn, `Тунгаагуургүй: элэгдэл ${z.Sn > 8 ? "> 8" : nf(z.Sn, 2)} мм/жил`, tn, P.units | 0, +nf(z.Qd, 2), Math.round(z.Pi), +nf(base.E / 1000, 0), +nf(base.CF * 100, 1), Math.round(base.nI), +nf(z.npvN / 1e6, 0)]);
        X.row([rn, `Тунгаагуур ${nf(z.L, 0)}×${nf(z.B, 1)}×${nf(z.h, 1)} м, η(d_c) ${nf(z.etaC * 100, 0)} %`, tn, P.units | 0, +nf(z.Qd, 2), Math.round(z.Pi), +nf((base.E - z.flE) / 1000, 0), +nf((base.E - z.flE) / Math.max(1e-9, z.Pi * 8760) * 100, 1), Math.round(base.nI), +nf(z.npvD / 1e6, 0)]);
        X.bars([["Орсон, т/жил", +nf(z.Min, 0), "#a16207"], ["Баригдсан, т/жил", +nf(z.Mtr, 0), "#16a34a"], ["Турбинаар, т/жил", +nf(z.Mps, 0), "#f59e0b"], ["Үүнээс > 0.2 мм, т/жил", +nf(z.Mbig, 1), "#dc2626"]]);
        X.result(`<b>Тунах хурд (d<sub>c</sub> = ${P.dc} мм, ${P.tw} °C):</b> Рубей ${nf(z.wc * 1000, 1)} мм/с (20 °C-д ${nf(z.w20 * 1000, 1)}, Стокс ${nf(z.wst * 1000, 1)}). Камерын хурд v = ${nf(z.v, 2)} м/с (угаалтын хязгаар ${nf(z.vs, 2)}), өргөн B = ${nf(z.B, 1)} м; Кампын идеал урт L<sub>0</sub> = ${nf(z.L0, 1)} м, 90 %-д L<sub>90</sub> = ${nf(z.L90, 1)} м → сонгосон L = ${P.Lc} м-т <b>η(d<sub>c</sub>) = ${nf(z.etaC * 100, 1)} %</b>. ` +
          `Жилд ${grp(z.Min)} т тунадас орж ${grp(z.Mtr)} т баригдана, турбинаар ${grp(z.Mps)} т (үүнээс > 0.2 мм ${nf(z.Mbig, 1)} т) өнгөрнө. Бункер ${grp(z.Vh)} м³ → жилд ${nf(z.nFl, 0)} угаалт, үерийн оргилд ${Number.isFinite(z.Tfl) ? nf(z.Tfl, 1) + " цаг тутам" : "—"}${z.Tfl < 6 ? " — үерийн үед тасралтгүй угаалттай (Bieri маягийн) тунгаагуур эсвэл том бункер хэрэгтэй" : ""}. ` +
          `<b>Элэгдэл</b> (кварц ${P.qz} %, W = ${nf(z.W, 1)} м/с): тунгаагуургүй ${z.Sn > 8 ? "> 8" : nf(z.Sn, 2)} мм/жил → их засвар ${z.Tn <= 0.25 ? "жилд 4+ удаа (ашиглах боломжгүй)" : nf(z.Tn, 1) + " жил тутам"}; тунгаагууртай ${z.Sd > 8 ? "> 8" : nf(z.Sd, 2)} мм/жил → ${z.Td <= 0.25 ? "жилд 4+ удаа — d_c-г багасгах, L-ийг уртасгах эсвэл бүрээс (WC-CoCr) шаардлагатай" : nf(z.Td, 1) + " жил"}. Тунгаагуурын хөрөнгө ${mnt(z.Cd)}, NPV ${mnt(z.npvN)} ↔ <b>${mnt(z.npvD)}</b>. Станц тасралтгүй горимоор ажиллаж эко урсац ${nf(ecoQ(), 2)} м³/с голд үлдэнэ.`); }
      else if (k === "new") { seed = newSeed(); gen(); calcBase(); swp = null; if (sd) { sd = sand(); sandLook(); } yr = -1; X.act("year", { n: "Жилийн ажиллагааг гүйлгэх", on: false }); setChart(); }
      dirty = true;
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); wtex.offset.x = (wtex.offset.x - dt * (0.1 + 0.3 * Math.min(1, curQ / Math.max(0.05, maf)))) % 1;
      spin = (spin + dt * 30 * Math.min(1, curP / Math.max(1, base ? base.Pi : 1))) % TAU; runner.rotation.z = -spin;
      if (yr >= 0 && yrOut) { const a = Math.floor(yr); yr += dt * 30;
        if (Math.floor(yr) !== a) { const tt = Math.min(364, Math.floor(yr)), d = yrOut[tt]; curP = d.Pk; curQ = q[tt]; look(tt); if (tt % 2 === 0) { X.plot(0, tt, +q[tt].toFixed(3)); X.plot(1, tt, +d.Qt.toFixed(3)); } rlbl.set(`Турбин ${grp(d.Pk)} кВт`); dirty = true; }
        if (yr >= 365) { yr = -1; X.act("year", { n: "Жилийн ажиллагааг гүйлгэх", on: false }); rowOf(`Q${P.pex}, мөс: ${P.ice}`, base, base.ec); X.step(1);
          X.result(`<b>Жилийн ажиллагаа:</b> Q<sub>d</sub> ${nf(base.Qd, 2)} м³/с, P ${grp(base.Pi)} кВт → <b>${grp(base.E / 1000)} МВт·ц/жил, CF ${nf(base.CF * 100, 1)} %</b>; ажиллахгүй ${nf(base.nz, 0)} өдөр (урсац q<sub>min</sub>-ээс бага эсвэл мөсжилт). Зуны үерийн урсацын илүүдэл далангаар хаягдана.`); } }
      else if (!yrOut || yr < 0) { curP = base ? base.E / 8760 : 0; curQ = maf; }
      if (gr) { const u0 = t0 += dt / 4; for (let i = 0; i < NPAR; i++) { const g_ = gr[i], u = (u0 + g_.ph) % 1, us = Math.min(u, g_.xs); putE(grain, i, -2.45 + 2.7 * us, g_.xs < 1 ? 0.97 - 0.42 * us / g_.xs : 0.97 - 0.42 * u / Math.max(1, g_.xs), -2.1 + (g_.ph - 0.5) * 0.5); } grain.instanceMatrix.needsUpdate = true; heap.scale.y = 0.4 + 1.6 * ((u0 / 3) % 1); }
      if (dirty && g8(dt)) drawBoard();
    },
    read() { return [["MAF", nf(maf, 2), "м³/с"], ["Q_d", nf(Qp(+P.pex), 2), "м³/с"], ["P суурилагдах", base ? grp(base.Pi) : "—", "кВт"], ["E жил", base ? grp(base.E / 1000) : "—", "МВт·ц"], ["CF", base ? nf(base.CF * 100, 1) : "—", "%"], ["Элэгдэл (тунгаагууртай)", sd ? nf(sd.Sd, 2) : "—", "мм/жил"]]; },
    busy: () => yr >= 0,
    snap: () => ({ seed, yr, view, swp: !!swp, sd: !!sd }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, y = num(s.yr, -1, 365, -1), v = oneOf(s.view, ["fdc", "year", "sweep", "sand"], view);
      if (ns !== seed) { seed = ns; gen(); calcBase(); swp = null; sd = null; }
      if (y >= 0 && yr < 0) { yrOut = base.out; yr = y; X.act("year", { n: "Зогсоох", on: true }); } else if (y < 0 && yr >= 0) { yr = -1; X.act("year", { n: "Жилийн ажиллагааг гүйлгэх", on: false }); }
      if (s.swp && !swp) { swp = []; for (let p = 5; p <= 80; p += 5) { const o = run(Qp(p)); o.ec = npv(o); o.p = p; swp.push(o); } } if ((s.sd || v === "sand") && !sd) { sd = sand(); } sandLook();
      if (v !== view) { view = v; setChart(); } dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= geo — газрын дулааны насос: TRT, хөрсний профайл, цооногийн урт, GSHP ↔ ASHP ======================= */
// хөрс: λ — дулаан дамжуулалт Вт/(м·K), C — эзлэхүүний дулаан багтаамж МДж/(м³·K) (сургалтын утга, VDI 4640-ийн мужид)
const SOIL = { sand: { n: "Хуурай элс, хайрга", l: 1.2, C: 1.6 }, clay: { n: "Чийглэг шавар", l: 1.6, C: 2.4 }, gran: { n: "Боржин чулуу", l: 3.0, C: 2.2 }, perm: { n: "Мөнх цэвдэгтэй тоосорхог хөрс", l: 2.2, C: 1.9 } };
const GROUT = { bent: { n: "Бентонит (энгийн)", rb: 0.14 }, tg: { n: "Дулаан дамжуулагч цемент", rb: 0.085 } };
const EG = 0.5772;
// экспоненциал интеграл E₁(x)
const E1 = (x) => x < 1 ? -EG - Math.log(x) + x - x * x / 4 + x ** 3 / 18 - x ** 4 / 96 + x ** 5 / 600 : Math.exp(-x) / x * (x * x + 2.334733 * x + 0.250621) / (x * x + 3.330657 * x + 1.681534);

M.geo = (X) => {
  const P = X.p, RB = 0.075, TH = 72, low = isLow();
  let seed = 1, tr = [], th = -1, truth = null, fit = null, size = null, cmp = null, prof = null, view = "trt", dirty = true, fdirty = true;
  const g8 = gate(8), g4 = gate(4), HT = pal(X, ["#1e3a8a", "#3b82f6", "#a5f3fc", "#fde68a", "#f97316", "#b91c1c"]);
  /* ---- 3D: хөрсний огтлол (температурын талбар), цооног ба U-хоолой, TRT чиргүүл, байшин, насос, агаарын насос ---- */
  const GY = 3.4, GW = 6.4, GD = 2.2;
  const gblk = X.box(GW, GY, GD, "#7c6a55", { r: 0.95 }); X.add(gblk, -2.2, 0.0, -0.6);
  const [fcv, fc] = canvas(low ? 128 : 192, low ? 96 : 144), ftex = ctex(fcv);
  const face = new T.Mesh(new T.PlaneGeometry(GW, GY), new T.MeshBasicMaterial({ map: ftex, toneMapped: false })); face.position.set(-2.2, GY / 2, -0.6 + GD / 2 + 0.006); X.g.add(face);
  X.tag(face, "Хөрсний огтлол: температурын талбар (TRT-ийн дулааны тархалт эсвэл улирлын долгион)");
  const snowL = X.box(GW, 0.06, GD, "#f8fafc", { r: 0.9 }); X.add(snowL, -2.2, GY, -0.6);
  const bh = X.cyl(0.07, 0.07, GY - 0.2, X.glass(), { seg: 14 }); X.add(bh, -2.2, 0.2, -0.6 + GD / 2 - 0.12);
  const uR = X.cyl(0.018, 0.018, GY - 0.25, "#dc2626"); X.add(uR, -2.24, 0.25, -0.6 + GD / 2 - 0.12); const uB = X.cyl(0.018, 0.018, GY - 0.25, "#2563eb"); X.add(uB, -2.16, 0.25, -0.6 + GD / 2 - 0.12);
  X.tag(bh, "Цооног Ø150 мм: давхар U-хоолой PE100 32 мм, цементлэг дүүргэлт (R_b)");
  const trl = X.rbox(1.7, 0.9, 1.0, 0.06, "#e5e7eb"); X.add(trl, 0.3, GY, -0.6); X.tag(trl, "TRT чиргүүл: тогтмол чадлын халаагч, эргэлтийн насос, урсгал хэмжигч, T_in/T_out мэдрэгч, өгөгдөл бүртгэгч");
  [[-0.5, -1.0], [-0.5, -0.2], [1.1, -1.0], [1.1, -0.2]].forEach(([x, z]) => { const w = X.cyl(0.16, 0.16, 0.12, "#111827"); w.rotation.x = Math.PI / 2; X.add(w, x, GY + 0.16, z); });
  const lg = X.device({ w: 0.9, h: 0.55, d: 0.12, screen: { w: 0.78, h: 0.36, y: 0.3, px: 300 }, r: 0.04 }); X.add(lg.g, 0.3, GY + 0.9, -0.08);
  X.g.add(X.tube([[-2.24, GY - 0.02, 0.38], [-1.5, GY + 0.25, 0.2], [-0.6, GY + 0.4, -0.2]], 0.03, "#dc2626")); X.g.add(X.tube([[-2.16, GY - 0.02, 0.38], [-1.4, GY + 0.18, 0.1], [-0.55, GY + 0.3, -0.3]], 0.03, "#2563eb"));
  const house = X.rbox(1.6, 1.0, 1.4, 0.04, "#f5f0e6"); X.add(house, -4.5, GY, -0.6); const rf = new T.Mesh(new T.ConeGeometry(1.25, 0.6, 4), X.mat("#7f1d1d")); rf.rotation.y = Math.PI / 4; X.add(rf, -4.5, GY + 1.3, -0.6);
  X.tag(house, "Барилга: шалны (35 °C) эсвэл радиаторын (55 °C) халаалт");
  const ashp = X.rbox(0.9, 0.7, 0.4, 0.04, "#f8fafc"); X.add(ashp, 3.4, 0.05, 1.2); const fan = new T.Group(); fan.position.set(3.4, 0.4, 1.41); X.g.add(fan);
  for (let k = 0; k < 4; k++) { const b = X.box(0.06, 0.27, 0.01, "#475569"); b.rotation.z = k * TAU / 4; fan.add(b); } X.tag(ashp, "Агаарын эх үүсвэртэй дулааны насос (харьцуулалт): −25 °C-аас доош COP ≈ 1–1.5");
  const B = board(X, 4.4, 2.5, 0.2); X.add(B.g, 4.4, 0.05, -2.0, -0.2); const scr = B.scr;
  const S = () => SITES[P.site] || SITES.ub, SO = () => SOIL[P.soil] || SOIL.clay;
  const T0 = () => P.soil === "perm" ? -1.0 : sum(S().t) / 12 + 2.5;
  const As = () => 0.5 * (Math.max(...S().t) - Math.min(...S().t)) * 0.75;
  // улирлын долгион: T(z, өдөр) — хагас хязгааргүй орчин, гадаргын хэлбэлзэл (цасан бүрхүүл 25 % бууруулна)
  const Tz = (z, doy, a) => T0() - As() * Math.exp(-z * Math.sqrt(Math.PI / (365 * 86400 * a))) * Math.cos(TAU / 365 * (doy - 20 - z * Math.sqrt(Math.PI / (365 * 86400 * a)) * 365 / TAU));
  function genTRT() {
    const r = rng(seed), so = SO(); truth = { l: so.l * (1 + 0.08 * r.g()), C: so.C * 1e6, rb: GROUT[P.grout]?.rb ?? 0.14 }; truth.rb *= 1 + 0.05 * r.g(); truth.a = truth.l / truth.C;
    const q = +P.Qh * 1000 / +P.Hb; tr = [];
    for (let k = 1; k <= TH * 6; k++) { const t = k / 6 * 3600, lam = P.soil === "perm" ? truth.l * (1 + 0.6 * Math.exp(-t / 72000)) : truth.l;
      const Tf = T0() + q * truth.rb + q / (4 * Math.PI * lam) * E1(RB * RB / (4 * truth.a * t)) + 0.03 * r.g() + 0.05 * Math.sin(t / 43200 * Math.PI) ; tr.push([k / 6, Tf]); }
    truth.q = q; fit = null; size = null;
  }
  function doFit() {
    const t0 = +P.ts, xs = [], ys = []; for (const [h, Tf] of tr) if (h >= t0) { xs.push(Math.log(h * 3600)); ys.push(Tf); }
    const f = linfit(xs, ys), q = truth.q, lam = q / (4 * Math.PI * Math.max(1e-6, f.k)), a = lam / truth.C; let rb = 0, n = 0;
    for (let i = 0; i < xs.length; i++) { const t = Math.exp(xs[i]); rb += (ys[i] - T0()) / q - (Math.log(4 * a * t / (RB * RB)) - EG) / (4 * Math.PI * lam); n++; }
    const tmin = 5 * RB * RB / a / 3600; fit = { k: f.k, b: f.b, lam, rb: rb / Math.max(1, n), tmin, t0 }; return fit;
  }
  const lamU = () => fit ? fit.lam : SO().l, rbU = () => fit ? fit.rb : GROUT[P.grout]?.rb ?? 0.14;
  const hdd = () => S().t.map((t, m) => Math.max(0, 18 - t) * MD[m]);
  const copC = (Tc, Te) => clamp(0.5 * (Tc + 273.15) / Math.max(5, Tc - Te), 1, 8);
  // цооногийн урт: L = Q_газ·(R_b + R_g,10 жил)/(T₀ − T_f,min), Q_газ = Q·(1 − 1/COP)
  function doSize() {
    const lam = lamU(), a = lam / SO().C / 1e6, Rg = (Math.log(4 * a * 10 * 365 * 86400 / (RB * RB)) - EG) / (4 * Math.PI * lam) * 0.55, Tfm = +P.Tfm, cop = copC(+P.Th + 5, Tfm - 5);
    const Qe = +P.load * 1000 * (1 - 1 / cop), L = Qe * (rbU() + Rg) / Math.max(0.5, T0() - Tfm); size = { L, n: Math.ceil(L / +P.Hb), Qe, Rg, cop, q: Qe / L, rot: +P.load * 1000 * (1 - 1 / cop) / 50 }; return size;
  }
  function doCmp() {
    const s = S(), H = hdd(), HS = sum(H), Eh = +P.load * 2100 * HS / 4500, L = (size || doSize()).L, out = [];
    let Wg = 0, Wa = 0, Q = 0;
    for (let m = 0; m < 12; m++) { const Qm = Eh * H[m] / HS, Pm = Qm / (MD[m] * 24), Tf = Tz(+P.Hb / 2, NDAY[m], lamU() / SO().C / 1e6) - Pm * 1000 * 0.7 / L * (rbU() + 0.12);
      const cg = copC(+P.Th + 5, Tf - 5), ta = s.t[m], cut = 0.5 * (1 + erf((-25 - ta) / 6 / Math.SQRT2)), ca0 = copC(+P.Th + 5, ta - 8) * (ta > -7 && ta < 5 ? 0.9 : 1), ca = 1 / ((1 - cut) / ca0 + cut / 1);
      const wg = Qm / cg * 1.03, wa = Qm / ca; Wg += wg; Wa += wa; Q += Qm; out.push({ m, Qm, Tf, cg, ca, ta }); }
    return { out, Q, Wg, Wa, SPFg: Q / Wg, SPFa: Q / Wa, CO2g: Wg * GRID_CO2 / 1000, CO2a: Wa * GRID_CO2 / 1000 };
  }
  function drawFace() {
    fdirty = false; const W = fcv.width, H = fcv.height, img = fc.createImageData(W, H), m = clamp(P.m - 1, 0, 11), a = (truth ? truth.a : SO().l / SO().C / 1e6), lam = truth ? truth.l : SO().l, q = truth ? truth.q : 0, tt = th >= 0 ? th * 3600 : tr.length && view === "trt" ? TH * 3600 : 0;
    for (let py = 0; py < H; py++) { const z = (py + 0.5) / H * +P.Hb, Tb = Tz(z, NDAY[m], a);
      for (let px = 0; px < W; px++) { const r = Math.abs((px + 0.5) / W - 0.5) * 6 + RB; let T = Tb; if (tt > 0) T += q / (4 * Math.PI * lam) * E1(r * r / (4 * a * tt));
        const c = HT(clamp((T + 12) / 30, 0, 1)), o = (py * W + px) * 4; img.data[o] = Math.pow(c.r, 1 / 2.2) * 255; img.data[o + 1] = Math.pow(c.g, 1 / 2.2) * 255; img.data[o + 2] = Math.pow(c.b, 1 / 2.2) * 255; img.data[o + 3] = 255; } }
    fc.putImageData(img, 0, 0); fc.strokeStyle = "rgba(255,255,255,.6)"; fc.lineWidth = 1; for (let d = 25; d < +P.Hb; d += 25) { const y = d / +P.Hb * H; fc.beginPath(); fc.moveTo(0, y); fc.lineTo(W * 0.06, y); fc.stroke(); }
    ftex.needsUpdate = true;
  }
  function setChart() {
    X.bars(null);
    if (view === "prof") { const a = lamU() / SO().C / 1e6; X.chartCfg({ x: "Температур, °C", y: "Гүн, м (сөрөг)", type: "line", series: [{ n: "I сар", c: "#1d4ed8" }, { n: "IV сар", c: "#16a34a" }, { n: "VII сар", c: "#dc2626" }, { n: "X сар", c: "#f59e0b" }], lines: [{ x: 0, n: "0 °C", c: "#0f172a" }], xr: null, yr: [-30, 0] });
      [0, 3, 6, 9].forEach((m, i) => { const pts = []; for (let z = 0; z <= 30; z += 0.5) pts.push([+Tz(z, NDAY[m], a).toFixed(2), -z]); X.plotSet(i, pts); }); return; }
    if (view === "cmp") { X.chartCfg({ x: "Сар", y: "COP", type: "both", series: [{ n: "GSHP (газар)", c: "#16a34a" }, { n: "ASHP (агаар)", c: "#dc2626" }], lines: [{ y: 1, n: "Цахилгаан халаагуур", c: "#94a3b8" }], xr: [1, 12], yr: [0, 6] }); if (cmp) { X.plotSet(0, cmp.out.map((o) => [o.m + 1, +o.cg.toFixed(2)])); X.plotSet(1, cmp.out.map((o) => [o.m + 1, +o.ca.toFixed(2)])); } return; }
    X.chartCfg({ x: "ln t (t, с)", y: "T_f дундаж, °C", type: "scatter", series: [{ n: "Хэмжилт", c: "#2563eb" }, { n: "Шулуун тохируулга", c: "#dc2626" }], lines: fit ? [{ x: Math.log(fit.t0 * 3600), n: "t_эхлэл", c: "#f59e0b" }, { x: Math.log(Math.max(0.2, fit.tmin) * 3600), n: "5r²/α", c: "#7c3aed" }] : [], xr: [Math.log(600), Math.log(TH * 3600)], yr: null });
    const k = th >= 0 ? Math.floor(th * 6) : tr.length; const pts = []; for (let i = 0; i < k && i < tr.length; i += 3) pts.push([+Math.log(tr[i][0] * 3600).toFixed(3), +tr[i][1].toFixed(3)]); X.plotSet(0, pts);
    if (fit) X.plotSet(1, [[Math.log(fit.t0 * 3600), +(fit.k * Math.log(fit.t0 * 3600) + fit.b).toFixed(3)], [Math.log(TH * 3600), +(fit.k * Math.log(TH * 3600) + fit.b).toFixed(3)]]); else X.plotSet(1, []);
  }
  function drawBoard() {
    dirty = false; const k = th >= 0 ? Math.max(0, Math.floor(th * 6) - 1) : tr.length - 1, cur = tr[k];
    scr.set((x, W, H) => {
      txt(x, `Газрын дулаан · ${S().n} · ${SO().n}`, 22, 30, { px: 25, w: 800, c: "#fde68a", max: W - 44 });
      kv(x, [["T₀ (хөндөгдөөгүй)", `${nf(T0(), 1)} °C`], ["q = Q/H", `${nf(+P.Qh * 1000 / +P.Hb, 1)} Вт/м`], ["Хугацаа / T_f", cur && (th >= 0 || tr.length) ? `${nf(cur[0], 1)} ц / ${nf(cur[1], 2)} °C` : "—"], ["λ үнэлгээ", fit ? `${nf(fit.lam, 2)} Вт/(м·K)` : "—", "#86efac"], ["R_b үнэлгээ", fit ? `${nf(fit.rb, 3)} м·K/Вт` : "—", "#86efac"]], 22, 76, W / 2 - 40, 40, 21);
      kv(x, size ? [["COP (тооцооны)", nf(size.cop, 2)], ["Газраас авах Q", `${nf(size.Qe / 1000, 1)} кВт`], ["Цооногийн нийт урт", `${grp(size.L)} м`, "#fde68a"], ["Цооног × H", `${size.n} × ${P.Hb} м`], ["Хувийн авалт q′", `${nf(size.q, 1)} Вт/м`]] : [["Цооногийн урт", "тооцоогүй"]], W / 2 + 10, 76, W / 2 - 34, 40, 21);
      if (cmp) txt(x, `SPF: газар ${nf(cmp.SPFg, 2)} · агаар ${nf(cmp.SPFa, 2)} · цахилгаан ${grp(cmp.Wg)} ↔ ${grp(cmp.Wa)} кВт·ц · CO₂ ${nf(cmp.CO2g, 1)} ↔ ${nf(cmp.CO2a, 1)} т`, 22, H - 30, { px: 20, c: "#f8fafc", max: W - 44 });
    });
    lg.scr?.set([cur ? `${nf(cur[1], 2)} °C` : "--", th >= 0 ? `${nf(th, 1)} h` : "TRT"]);
  }
  const rowOf = (lbl) => X.row([SO().n.split(",")[0], lbl, +P.Hb, +nf(+P.Qh * 1000 / +P.Hb, 1), fit ? +nf(fit.t0, 0) : "—", fit ? +nf(fit.lam, 2) : "—", fit ? +nf(fit.rb, 3) : "—", size ? Math.round(size.L) : "—", cmp ? +nf(cmp.SPFg, 2) : "—", cmp ? +nf(cmp.SPFa, 2) : "—"]);
  const I = {
    title: "Газрын дулааны насос: дулааны хариу сорил (TRT), хөрсний улирлын профайл, мөнх цэвдэг, цооногийн урт ба агаарын насостой харьцуулалт",
    goal: "Цооногт <b>дулааны хариу сорил (TRT)</b>-ыг 72 цаг явуулж шугаман эх үүсвэрийн загвараар хөрсний <b>λ</b> ба цооногийн <b>эсэргүүцэл R<sub>b</sub></b>-г үнэлэх; хөрсний <b>улирлын температурын долгион</b>, мөнх цэвдгийн нөлөөг судлах; барилгын ачаалалд <b>цооногийн урт</b>-ыг тооцох; хүйтэн уур амьсгалд <b>газрын ба агаарын эх үүсвэртэй</b> насосны сарын COP, SPF, CO₂-ийг харьцуулах.",
    kit: ["TRT чиргүүл: 2–9 кВт халаагч, эргэлтийн насос, урсгал хэмжигч, Pt100 ×2, өгөгдөл бүртгэгч", "Цооног Ø150 мм, давхар U-хоолой PE100 32 мм, дүүргэлт (бентонит/дулаан дамжуулагч цемент)", "Хөрсний огтлол, улирлын температурын профайл", "Газрын (GSHP) ба агаарын (ASHP) дулааны насос"],
    theory: "<p><b>Шугаман эх үүсвэр (Kelvin, Mogensen 1983):</b> T<sub>f</sub>(t) = T<sub>0</sub> + q·R<sub>b</sub> + q/(4πλ)·E<sub>1</sub>(r<sub>b</sub><sup>2</sup>/4αt) ≈ T<sub>0</sub> + q·R<sub>b</sub> + q/(4πλ)·[ln(4αt/r<sub>b</sub><sup>2</sup>) − γ], t &gt; 5r<sub>b</sub><sup>2</sup>/α. T<sub>f</sub>–ln t шулууны налуу k → <b>λ = q/(4πk)</b>; R<sub>b</sub> = (T<sub>f</sub> − T<sub>0</sub>)/q − [ln(4αt/r<sub>b</sub><sup>2</sup>) − γ]/(4πλ). γ = 0.5772, α = λ/ρc. Эхний цагуудад дүүргэлтийн дулаан багтаамж нөлөөлдөг тул t<sub>эхлэл</sub> ≥ 10–15 ц (ASHRAE, ISO 17628).</p>" +
      "<p><b>Улирлын долгион:</b> T(z,t) = T<sub>m</sub> − A<sub>s</sub>·e<sup>−z/d</sup>·cos[ω(t − t<sub>0</sub>) − z/d], d = √(2α/ω); 10–15 м-ээс доош жилийн хэлбэлзэл унтарна. Монголд T<sub>0</sub> ≈ T<sub>агаар,жил</sub> + 2–3 K (цасан бүрхүүл); хойд бүсэд мөнх цэвдэг (T<sub>0</sub> &lt; 0) — гэсэлтийн далд дулаан TRT-ийн налууг бууруулж λ-г хэт өндөр үнэлүүлнэ, хөргөлтийн горимд суурь суултын аюултай.</p>" +
      "<p><b>Цооногийн урт:</b> L = Q<sub>газ</sub>·(R<sub>b</sub> + R<sub>g</sub>)/(T<sub>0</sub> − T<sub>f,min</sub>), Q<sub>газ</sub> = Q·(1 − 1/COP), R<sub>g</sub> — 10 жилийн шугаман эх үүсвэр (хөрш цооноггүй, сургалтын). <b>COP</b> = η<sub>C</sub>·T<sub>конд</sub>/(T<sub>конд</sub> − T<sub>ууршил</sub>), η<sub>C</sub> ≈ 0.5; ASHP-д T<sub>ууршил</sub> = T<sub>агаар</sub> − 8 K, гэсгээлт −10 %, −25 °C-аас доош цахилгаан халаагуур. SPF = ΣQ/ΣW, CO₂ = W × 1.1 кг/кВт·ц (сургалтын).</p>",
    safety: "Өрөмдлөгийн үед газар доорх кабель, шугамын байршлыг урьдчилан тодорхойл; цооногийг ус агуулах давхаргын хооронд бүрэн дүүргэлтээр битүүлж бохирдлоос хамгаал. TRT-ийн халаагч 230/400 В — газардуулга, RCD заавал; хоолойн даралтын сорилыг (EN 805) хийж, гликолийн уусмалыг (пропилен гликоль) хүрээлэн буй орчинд асгахгүй. Мөнх цэвдэгт хөргөлтийн горимоор дулаан шахахгүй.",
    steps: ["Дулааны хариу сорилыг 72 цаг явуулж шингэний дундаж температурыг бүртгэнэ", "T_f – ln t-ийн шулуун хэсгээс λ ба R_b-г үнэлж эхлэх цагийн нөлөөг шалгана", "Хөрсний улирлын профайл ба мөнх цэвдгийн нөлөөг судална", "Барилгын ачаалалд шаардлагатай цооногийн уртыг тооцно", "Газрын ба агаарын насосны сарын COP, SPF, CO₂-ийг харьцуулна"],
    params: [
      { k: "site", n: "Байршил", opts: SITE_OPTS, v: "ub" },
      { k: "soil", n: "Хөрс", opts: Object.keys(SOIL).map((k) => [k, SOIL[k].n]), v: "clay" },
      { k: "grout", n: "Цооногийн дүүргэлт", opts: Object.keys(GROUT).map((k) => [k, GROUT[k].n]), v: "bent" },
      { k: "Hb", n: "Цооногийн гүн H", u: "м", min: 50, max: 200, step: 5, v: 120 },
      { k: "Qh", n: "TRT халаагчийн чадал", u: "кВт", min: 2, max: 9, step: 0.5, v: 6 },
      { k: "ts", n: "Тохируулгын эхлэх хугацаа", u: "ц", min: 1, max: 40, step: 1, v: 12 },
      { k: "load", n: "Барилгын дулааны ачаалал", u: "кВт", min: 5, max: 60, step: 1, v: 14 },
      { k: "Th", n: "Халаалтын шингэний T", opts: [["35", "35 °C — шалны халаалт"], ["55", "55 °C — радиатор"]], v: "35" },
      { k: "Tfm", n: "Шингэний хамгийн бага T_f,min", u: "°C", min: -6, max: 2, step: 0.5, v: -3 },
      { k: "m", n: "Профайлын сар", min: 1, max: 12, step: 1, v: 1 },
    ],
    actions: [{ k: "trt", n: "TRT эхлүүлэх (72 ц)", pri: true, icon: "play" }, { k: "fit", n: "λ ба R_b үнэлэх", icon: "zap" }, { k: "prof", n: "Хөрсний улирлын профайл", icon: "board" }, { k: "size", n: "Цооногийн урт", icon: "board" }, { k: "cmp", n: "GSHP ↔ ASHP (12 сар)", icon: "shuffle" }, { k: "new", n: "Шинэ цооног (seed)", icon: "shuffle" }],
    chart: { x: "ln t", y: "T_f, °C", type: "scatter", series: [{ n: "Хэмжилт" }, { n: "Тохируулга" }] },
    cols: ["Хөрс", "Тооцоо", "H, м", "q, Вт/м", "t_эхлэл, ц", "λ, Вт/(м·K)", "R_b, м·K/Вт", "L нийт, м", "SPF газар", "SPF агаар"],
    view: { pos: [0.2, 6.8, 11.6], target: [-0.6, 1.8, -0.4] },
    reset() { seed = newSeed(); genTRT(); th = -1; cmp = null; view = "trt"; snowL.visible = clamp(P.m - 1, 0, 11) < 3 || P.m >= 11; setChart(); fdirty = dirty = true; X.result(null); },
    onParam(k) {
      if (["soil", "grout", "Hb", "Qh"].includes(k)) { genTRT(); th = -1; X.act("trt", { n: "TRT эхлүүлэх (72 ц)", on: false }); cmp = null; }
      if (k === "ts" && fit) doFit(); if (["load", "Th", "Tfm", "site"].includes(k)) { size = null; cmp = null; }
      if (k === "m") snowL.visible = P.m <= 3 || P.m >= 11;
      if (view === "trt" || view === "prof") setChart(); fdirty = dirty = true;
    },
    onAction(k) {
      if (k === "trt") { if (th >= 0) { th = -1; X.act("trt", { n: "TRT эхлүүлэх (72 ц)", on: false }); return; } th = 0; fit = null; view = "trt"; setChart(); X.act("trt", { n: "Зогсоох", on: true }); }
      else if (k === "fit") { if (th >= 0) { X.note("TRT дуусахыг хүлээнэ үү"); return; } const f = doFit(); view = "trt"; setChart(); X.step(1); rowOf("TRT үнэлгээ");
        const e = (f.lam / truth.l - 1) * 100;
        X.result(`<b>Шугаман эх үүсвэрийн тохируулга (t ≥ ${f.t0} ц):</b> налуу k = ${nf(f.k, 3)} K → <b>λ = ${nf(f.lam, 2)} Вт/(м·K)</b>, <b>R<sub>b</sub> = ${nf(f.rb, 3)} м·K/Вт</b>. 5r<sub>b</sub><sup>2</sup>/α ≈ ${nf(f.tmin, 1)} ц${f.t0 < f.tmin ? " — эхлэх хугацаа хэт эрт, дүүргэлтийн нөлөө орсон" : ""}. Үнэн утгаас λ-ийн зөрүү ${e >= 0 ? "+" : ""}${nf(e, 1)} %${P.soil === "perm" ? " — цэвдгийн гэсэлтийн далд дулаан λ-г өсгөж харагдуулна" : ""}.`); }
      else if (k === "prof") { view = "prof"; setChart(); X.step(2); const a = lamU() / SO().C / 1e6, d = Math.sqrt(2 * a / (TAU / (365 * 86400)));
        X.result(`<b>Улирлын профайл (${S().n}):</b> T<sub>0</sub> = ${nf(T0(), 1)} °C, гадаргын хэлбэлзэл ±${nf(As(), 1)} K, сааруулах гүн d = ${nf(d, 2)} м — ${nf(3 * d, 1)} м гүнд хэлбэлзэл 5 % хүртэл буурч, ${nf(Math.PI * d, 1)} м-т фаз эсрэг болно (өвөл дулаан, зун хүйтэн). ${T0() < 0 ? "<b>Мөнх цэвдэг:</b> бүх гүнд T &lt; 0 °C — дулаан авахад COP бага, харин хөргөлтөөр дулаан шахвал цэвдэг гэсэж суурь суулт үүснэ." : "Улирлын хөлдөлтийн гүн " + nf(Math.max(0, -d * Math.log(Math.max(1e-3, T0() / As()))), 1) + " м орчим."}`); }
      else if (k === "size") { const z = doSize(); X.step(3); rowOf("Цооногийн урт");
        X.result(`<b>Цооногийн урт:</b> COP ${nf(z.cop, 2)} үед газраас ${nf(z.Qe / 1000, 1)} кВт авна; λ = ${nf(lamU(), 2)}, R<sub>b</sub> = ${nf(rbU(), 3)}, R<sub>g</sub> = ${nf(z.Rg, 3)} м·K/Вт, T<sub>0</sub> − T<sub>f,min</sub> = ${nf(T0() - +P.Tfm, 1)} K → <b>L = ${grp(z.L)} м</b> (${z.n} цооног × ${P.Hb} м), q′ = ${nf(z.q, 1)} Вт/м. «50 Вт/м» дүрмээр ${grp(z.rot)} м гэж ${z.rot > z.L ? "хэт их" : "дутуу"} гарна${T0() < 2 ? " — хүйтэн хөрсөнд дүрэм аюултай" : ""}.`); }
      else if (k === "cmp") { cmp = doCmp(); view = "cmp"; setChart(); X.step(4); rowOf("GSHP ↔ ASHP");
        X.result(`<b>Халаалтын улирал (${S().n}, ${P.Th} °C):</b> GSHP SPF <b>${nf(cmp.SPFg, 2)}</b> ↔ ASHP <b>${nf(cmp.SPFa, 2)}</b>; цахилгаан ${grp(cmp.Wg)} ↔ ${grp(cmp.Wa)} кВт·ц/жил, CO₂ ${nf(cmp.CO2g, 1)} ↔ ${nf(cmp.CO2a, 1)} т. I сард агаарын насосны COP ${nf(cmp.out[0].ca, 2)} (T<sub>агаар</sub> ${nf(cmp.out[0].ta, 0)} °C) — хүйтэн оргилд газрын насос давуу.`); }
      else if (k === "new") { seed = newSeed(); genTRT(); th = -1; X.act("trt", { n: "TRT эхлүүлэх (72 ц)", on: false }); setChart(); }
      fdirty = dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); fan.rotation.z -= dt * 9;
      if (th >= 0) { const k0 = Math.floor(th * 6); th += dt * 5; const k1 = Math.min(tr.length, Math.floor(th * 6));
        for (let i = k0; i < k1; i++) if (i % 3 === 0) X.plot(0, +Math.log(tr[i][0] * 3600).toFixed(3), +tr[i][1].toFixed(3));
        if (k1 !== k0) { dirty = true; fdirty = true; }
        if (th >= TH) { th = -1; X.act("trt", { n: "TRT эхлүүлэх (72 ц)", on: false }); X.step(0); rowOf("TRT 72 ц"); X.result(`<b>TRT дууслаа:</b> q = ${nf(truth.q, 1)} Вт/м, T<sub>f</sub> ${nf(tr[0][1], 2)} → ${nf(tr[tr.length - 1][1], 2)} °C. Одоо «λ ба R_b үнэлэх» — ln t-ийн шулуун хэсгийг сонгоно.`); } }
      if (fdirty && g4(dt)) drawFace(); if (dirty && g8(dt)) drawBoard();
    },
    read() { return [["T₀", nf(T0(), 1), "°C"], ["q", nf(+P.Qh * 1000 / +P.Hb, 1), "Вт/м"], ["λ үнэлгээ", fit ? nf(fit.lam, 2) : "—", "Вт/(м·K)"], ["R_b", fit ? nf(fit.rb, 3) : "—", "м·K/Вт"], ["Цооног L", size ? grp(size.L) : "—", "м"], ["SPF газар/агаар", cmp ? `${nf(cmp.SPFg, 2)} / ${nf(cmp.SPFa, 2)}` : "—"]]; },
    busy: () => th >= 0,
    snap: () => ({ seed, th, view, fit: !!fit, size: !!size, cmp: !!cmp }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, h = num(s.th, -1, TH, -1), v = oneOf(s.view, ["trt", "prof", "cmp"], view);
      if (ns !== seed) { seed = ns; genTRT(); }
      if (h >= 0 && th < 0) { th = h; X.act("trt", { n: "Зогсоох", on: true }); } else if (h < 0 && th >= 0) { th = -1; X.act("trt", { n: "TRT эхлүүлэх (72 ц)", on: false }); }
      if (s.fit && !fit && th < 0) doFit(); if (s.size && !size) doSize(); if (s.cmp && !cmp) cmp = doCmp();
      if (v !== view) { view = v; setChart(); } dirty = fdirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= h2 — сэргээгдэх эрчим хүчнээс устөрөгч (P2G2P) ======================= */
// эсийн загварын параметр (сургалтын утга): α — шилжүүлгийн коэф., i0 — солилцооны гүйдэл А/см², R — омын Ом·см², il — хязгаарын гүйдэл, ic — нэвтрэлтийн гүйдэл, min — хамгийн бага ачаалал
const ELY = { pem: { n: "PEM (Ir/Pt, перфторсульфон мембран)", a: 0.7, i0: 1e-3, R: 0.12, il: 4.0, ic: 0.002, min: 0.05, A: 1000, cps: 200, Tn: 70 }, alk: { n: "Шүлтлэг (KOH 30 %, Ni электрод)", a: 0.65, i0: 2e-4, R: 0.6, il: 0.9, ic: 0.006, min: 0.2, A: 26000, cps: 300, Tn: 80 } };
const DAYT = { win: { n: "Өвлийн салхитай өдөр (−25 °C)", v: 10.5, cl: 0.75, sun: 0.45, cold: true }, spr: { n: "Хаврын салхитай, нартай өдөр", v: 11, cl: 0.8, sun: 0.85, cold: false }, sum: { n: "Зуны нартай, салхи багатай өдөр", v: 6, cl: 0.85, sun: 1, cold: false } };
function vcell(e, i, Tc, p) {
  const T = Tc + 273.15, Erev = 1.229 - 0.85e-3 * (T - 298.15) + RG * T / (2 * FA) * Math.log(Math.max(1, p) ** 1.5), i0 = e.i0 * Math.exp(0.03 * (Tc - e.Tn));
  const act = RG * T / (e.a * FA) * Math.asinh(i / (2 * i0)) + 0.05 * Math.sqrt(i / e.il), ohm = i * e.R * (1 - 0.006 * (Tc - e.Tn)), mt = -RG * T / (2 * FA) * Math.log(Math.max(0.02, 1 - i / e.il));
  return { Erev, act, ohm, mt, V: Erev + act + ohm + mt };
}
const Zh2 = (p) => 1 + 0.00062 * p, rhoH2 = (p, T = 288) => p * 1e5 * 0.002016 / (Zh2(p) * RG * T);
// олон шатлалт хөргөлттэй шахалт (шат бүрт ≤ 3.5), η_is = 0.75 → кВт·ц/кг
function compW(p1, p2) { if (p2 <= p1) return { W: 0, n: 0 }; const n = Math.ceil(Math.log(p2 / p1) / Math.log(3.5)), k = 1.41, Z = Zh2((p1 + p2) / 2), w = n * k / (k - 1) * Z * RG * 303 / 0.002016 * (Math.pow(p2 / p1, (k - 1) / (n * k)) - 1) / 0.75; return { W: w / 3.6e6 + (p2 >= 700 ? 0.5 : 0), n }; }

M.h2 = (X) => {
  const P = X.p, NV = 40, low = isLow();
  let seed = 1, prof = null, run = null, hr = -1, pol = null, sto = null, chain = null, view = "pol", dirty = true, opP = 0, cum = 0;
  const g8 = gate(8);
  /* ---- 3D: салхин турбин, PV, сүлжээний шон; электролизерийн контейнер (стек), сепаратор, шахагч, баллон, түлшний элемент ---- */
  X.add(new T.Mesh(boxG(15.6, 0.05, 6.9), X.mat("#cbbf9f", { r: 0.95 })));
  const wts = [[-6.8, -2.4], [-5.4, -2.9], [-6.2, -1.2]].map(([x, z]) => { const t = turbine(X, 2.4, 0.9); X.add(t.g, x, 0.05, z, 0.5); return t; });
  const pvI = imesh(X, new T.BoxGeometry(0.5, 0.02, 0.32), pvMat(X), 12); for (let i = 0; i < 12; i++) putE(pvI, i, -6.9 + (i % 4) * 0.52, 0.35, 0.6 + ((i / 4) | 0) * 0.55, 0.6); pvI.instanceMatrix.needsUpdate = true;
  const pole = X.cyl(0.04, 0.05, 2.0, "#78716c"); X.add(pole, -4.2, 0.05, 1.8); X.tag(pole, "Сүлжээнд гаргах шугам: экспортын хязгаараас илүүдэл = хязгаарлагдсан эрчим");
  const cont = X.rbox(3.0, 1.3, 1.3, 0.04, own(X, "#e2e8f0", { r: 0.5, op: 0.35 })); X.add(cont, -1.6, 0.05, -0.3); X.tag(cont, "Электролизерийн контейнер: стек, тэжээлийн ус бэлтгэл (RO, EDI), хөргөлт, хийн хяналт", () => I.onAction("pol"));
  const cells = imesh(X, new T.BoxGeometry(0.03, 0.62, 0.62), own(X, "#94a3b8", { m: 0.6, r: 0.35 }), NV); for (let i = 0; i < NV; i++) putE(cells, i, -2.5 + i * 0.045, 0.5, -0.3); cells.instanceMatrix.needsUpdate = true;
  [-2.6, -0.65].forEach((x) => { const ep = X.box(0.08, 0.85, 0.85, "#334155", { m: 0.6 }); X.add(ep, x, 0.38, -0.3); });
  const rect = X.rbox(0.7, 0.9, 0.6, 0.04, "#64748b"); X.add(rect, -3.7, 0.05, -0.3); X.tag(rect, "Тогтмол гүйдлийн шулуутгагч (тиристор/IGBT), трансформатор");
  const sep = X.cyl(0.22, 0.22, 1.2, X.glass(), { seg: 20 }); X.add(sep, 0.4, 0.3, -0.9); const sepL = X.cyl(0.2, 0.2, 0.7, own(X, "#9fd3ff", { op: 0.55 }), { seg: 20 }); X.add(sepL, 0.4, 0.3, -0.9);
  const bub = X.bubbles({ x: 0.4, z: -0.9, r: 0.16, y0: 0.35, y1: 1.0, size: 0.025, n: low ? 30 : 60, speed: 0.8, color: "#ffffff" }); X.tag(sep, "Хий–шингэн сепаратор (H₂ тал): чийг тусгаарлах, O₂-ийн агууламж хянах (< 2 % — LFL 4 %-ийн хагас)");
  const comp = X.rbox(1.2, 0.8, 0.9, 0.04, "#1e3a8a"); X.add(comp, 1.6, 0.05, -0.3); X.tag(comp, "Поршент шахагч (2–3 шат, завсрын хөргөлт) → 200/350/700 бар");
  const cyls = imesh(X, new T.CylinderGeometry(0.14, 0.14, 1.6, 16), X.mat("#cbd5e1", { m: 0.55, r: 0.35 }), 12); for (let i = 0; i < 12; i++) putE(cyls, i, 3.3 + (i % 3) * 0.32, 0.2 + ((i / 3) | 0) * 0.3, -0.3, 0, 0, Math.PI / 2); cyls.instanceMatrix.needsUpdate = true;
  X.tag(cyls, "IV төрлийн нийлмэл баллонууд (H₂ хадгалалт) — дүүргэлтийн хувь", () => I.onAction("store"));
  const fill = X.box(1.0, 0.06, 0.06, "#22c55e"); X.add(fill, 3.6, 1.55, 0.2);
  const fc = X.device({ w: 1.1, h: 1.3, d: 0.7, screen: { w: 0.85, h: 0.4, y: 1.0, px: 320 }, label: "ТЭ PEMFC" }); X.add(fc.g, 5.4, 0.05, -0.3); X.tag(fc.g.children[0], "Түлшний элементийн систем (PEMFC): H₂ → цахилгаан, η ≈ 50 % (LHV)");
  X.g.add(X.tube([[-0.1, 0.8, -0.6], [0.4, 1.45, -0.9]], 0.04, "#e5e7eb")); X.g.add(X.tube([[0.4, 1.5, -0.9], [1.2, 0.9, -0.4]], 0.04, "#e5e7eb")); X.g.add(X.tube([[2.2, 0.5, -0.3], [3.1, 0.6, -0.3]], 0.04, "#e5e7eb")); X.g.add(X.tube([[4.2, 0.6, -0.3], [4.85, 0.6, -0.3]], 0.04, "#e5e7eb"));
  X.wire([-4.2, 2.0, 1.8], [-3.7, 0.9, -0.3], "#111827", { sag: 0.4 });
  const B = board(X, 4.6, 2.4, 1.0); X.add(B.g, 1.0, 0.05, -2.8); const scr = B.scr;
  const E = () => ELY[P.tech] || ELY.pem, D = () => DAYT[P.day] || DAYT.win;
  const inom = () => Math.min(+P.inom, E().il * 0.85);
  function stack() { const e = E(), vn = vcell(e, inom(), +P.T, +P.p).V, pc = e.A * inom() * vn, N = Math.ceil(+P.Pel * 1e6 / pc); return { N, ns: Math.ceil(N / e.cps), vn }; }
  // P (Вт) → i (А/см²) бисекц; H₂ кг/ц, η_HHV
  function op(Pw) {
    const e = E(), st = stack(); if (Pw <= 0) return { i: 0, V: 0, kg: 0, eta: 0, sec: 0 }; let a = 0, b = e.il * 0.98;
    for (let k = 0; k < 40; k++) { const m = (a + b) / 2, pw = st.N * e.A * m * vcell(e, m, +P.T, +P.p).V; if (pw > Pw) b = m; else a = m; }
    const i = (a + b) / 2, V = vcell(e, i, +P.T, +P.p).V, etaF = Math.max(0, 1 - e.ic / Math.max(1e-6, i)), kg = st.N * e.A * i * etaF / (2 * FA) * 0.002016 * 3600, sec = kg > 0 ? Pw / 1000 * 1.08 / kg : 0;
    return { i, V, kg, etaF, sec, eta: sec > 0 ? 39.4 / sec : 0 };
  }
  // 24 цагийн илүүдэл: салхины парк (4.2 МВт турбинууд) + PV, экспортын хязгаар
  function genDay() {
    const r = rng(seed), d = D(), pv = [], wd = [], cu = []; let e = 0;
    for (let h = 0; h < 24; h++) { e = 0.8 * e + 0.6 * r.g() * 0.6; const v = Math.max(0, d.v * (1 + 0.18 * Math.cos((h - 3) / 24 * TAU)) + 1.4 * e), w = +P.wMW * pcurve(v, 1, 3, 11.5, 25);
      const s = Math.max(0, Math.sin(Math.PI * (h - 6.5 + (d.sun < 0.6 ? 1.5 : 0)) / (d.sun < 0.6 ? 9 : 13))) * d.cl * d.sun * +P.pvMW * 0.85;
      wd.push(w); pv.push(s); cu.push(Math.max(0, w + s - +P.lim)); }
    prof = { pv, wd, cu };
  }
  function simDay() {
    const e = E(), d = D(), Pr = +P.Pel, out = []; let kg = 0, Ein = 0, Ecu = 0, hrs = 0, sb = 0;
    for (let h = 0; h < 24; h++) { const c = prof.cu[h]; let Pe = Math.min(c, Pr); Ecu += c; let o;
      if (Pe < e.min * Pr) { o = op(0); Pe = 0; if (d.cold) sb += 0.015 * Pr; } else { o = op(Pe * 1e6); hrs++; }
      kg += o.kg; Ein += Pe; out.push({ h, c, Pe, ...o }); }
    run = { out, kg, Ein, Ecu, hrs, sb, sec: kg > 0 ? (Ein + sb) * 1000 / kg : 0, use: Ein / Math.max(1e-9, Ecu) };
    return run;
  }
  function polCurve() { const e = E(), pts = { V: [], E: [], A: [], O: [] }; for (let i = 0.02; i <= e.il * 0.95; i += e.il / 60) { const v = vcell(e, i, +P.T, +P.p); pts.V.push([+i.toFixed(3), +v.V.toFixed(4)]); pts.E.push([+i.toFixed(3), +v.Erev.toFixed(4)]); pts.A.push([+i.toFixed(3), +(v.Erev + v.act).toFixed(4)]); pts.O.push([+i.toFixed(3), +(v.Erev + v.act + v.ohm).toFixed(4)]); } return pts; }
  function storage() { const r = run || simDay(), p2 = +P.ps, c = compW(+P.p, p2), rho = rhoH2(p2), V = r.kg / rho, ncyl = Math.ceil(V / 0.3); return { p2, ...c, rho, V, ncyl, kg: r.kg }; }
  function doChain() { const r = run || simDay(), s = sto || storage(), Ein = r.Ein * 1000 + r.sb * 1000, Wc = s.W * r.kg, Eh = r.kg * 39.4, Efc = r.kg * 33.33 * +P.fc; return { Ein, Wc, Eh, Efc, rt: Efc / Math.max(1e-9, Ein + Wc), lhv: r.kg * 33.33 }; }
  function setChart() {
    X.bars(null);
    if (view === "day") { X.chartCfg({ x: "Цаг", y: "МВт · кг/ц ÷ 10", type: "line", series: [{ n: "Салхи + нар", c: "#0ea5e9" }, { n: "Хязгаарлагдсан илүүдэл", c: "#f59e0b" }, { n: "Электролизер", c: "#dc2626" }, { n: "H₂, кг/ц ÷ 10", c: "#16a34a" }], lines: [{ y: +P.lim, n: "Экспортын хязгаар", c: "#475569" }], xr: [0, 23], yr: null });
      if (run) { const k = hr >= 0 ? Math.floor(hr) : 24, o = run.out.slice(0, k); X.plotSet(0, o.map((q) => [q.h, +(prof.wd[q.h] + prof.pv[q.h]).toFixed(2)])); X.plotSet(1, o.map((q) => [q.h, +q.c.toFixed(2)])); X.plotSet(2, o.map((q) => [q.h, +q.Pe.toFixed(2)])); X.plotSet(3, o.map((q) => [q.h, +(q.kg / 10).toFixed(2)])); } return; }
    X.chartCfg({ x: "Гүйдлийн нягт i, А/см²", y: "Эсийн хүчдэл, В", type: "line", series: [{ n: "E_rev (Нернст)", c: "#16a34a" }, { n: "+ идэвхжлийн", c: "#f59e0b" }, { n: "+ омын", c: "#2563eb" }, { n: "V_эс (+ масс шилжилт)", c: "#dc2626" }], lines: [{ y: 1.481, n: "Термонейтрал 1.481 В", c: "#7c3aed" }, { x: inom(), n: "i_нэрлэсэн", c: "#475569" }], xr: null, yr: [1.1, 2.4] });
    pol = polCurve(); X.plotSet(0, pol.E); X.plotSet(1, pol.A); X.plotSet(2, pol.O); X.plotSet(3, pol.V);
  }
  function drawBoard() {
    dirty = false; const st = stack(), o = run && hr >= 0 ? run.out[Math.min(23, Math.floor(hr))] : null, e = E();
    scr.set((x, W, H) => {
      txt(x, `P2G2P · ${e.n.split(" (")[0]} ${P.Pel} МВт · ${D().n}`, 22, 30, { px: 24, w: 800, c: "#fde68a", max: W - 44 });
      kv(x, [["Эс × стек", `${grp(st.N)} эс · ${st.ns} стек`], ["V_эс (i_нэр)", `${nf(st.vn, 3)} В`], ["Хамгийн бага ачаалал", `${nf(e.min * 100, 0)} % = ${nf(e.min * +P.Pel, 1)} МВт`], ["Өдрийн H₂", run ? `${grp(run.kg)} кг` : "—", "#86efac"], ["Хувийн зарцуулалт", run && run.kg ? `${nf(run.sec, 1)} кВт·ц/кг` : "—"]], 22, 76, W / 2 - 40, 40, 21);
      kv(x, o ? [["Цаг", `${o.h}:00`], ["Илүүдэл / P_эл", `${nf(o.c, 1)} / ${nf(o.Pe, 1)} МВт`], ["i · V_эс", o.i ? `${nf(o.i, 2)} А/см² · ${nf(o.V, 3)} В` : "зогсолт"], ["η_HHV · η_F", o.i ? `${nf(o.eta * 100, 1)} % · ${nf(o.etaF * 100, 1)} %` : "—"], ["H₂", `${nf(o.kg, 1)} кг/ц`, "#fde68a"]] : chain ? [["H₂ (HHV)", `${grp(chain.Eh / 1000)} МВт·ц`], ["Шахалт", `${grp(chain.Wc / 1000)} МВт·ц`], ["ТЭ гаралт", `${grp(chain.Efc / 1000)} МВт·ц`], ["Эргэх η", `${nf(chain.rt * 100, 1)} %`, "#fca5a5"]] : [["24 цагийн", "ажиллагааг гүйлгэнэ"]], W / 2 + 10, 76, W / 2 - 34, 40, 21);
      if (sto) txt(x, `${sto.p2} бар: ρ = ${nf(sto.rho, 1)} кг/м³ (Z ${nf(Zh2(sto.p2), 2)}), шахалт ${nf(sto.W, 2)} кВт·ц/кг (${sto.n} шат), ${nf(sto.V, 1)} м³ = ${sto.ncyl} баллон × 300 л`, 22, H - 30, { px: 19, c: "#f8fafc", max: W - 44 });
    });
    fc.scr?.set(chain ? [`${nf(chain.Efc / 1000, 1)} MWh`, `RT ${nf(chain.rt * 100, 0)}%`] : ["PEMFC", "standby"]);
  }
  const rowOf = (lbl, r, s) => X.row([E().n.split(" (")[0], lbl, +P.Pel, +P.T, +nf(inom(), 2), r ? +nf(r.Ecu, 1) : "—", r ? +nf(r.Ein, 1) : "—", r ? r.hrs : "—", r ? Math.round(r.kg) : "—", r && r.kg ? +nf(r.sec, 1) : "—", s ? +nf(s.W, 2) : "—"]);
  const I = {
    title: "Сэргээгдэх эрчим хүчнээс устөрөгч: электролизерийн стек, хязгаарлагдсан илүүдлээр үйлдвэрлэх, 350/700 бар хадгалалт ба P2G2P эргэх үр ашиг",
    goal: "PEM ба шүлтлэг электролизерийн <b>поляризацын муруй</b>-г Нернст, идэвхжлийн, омын, масс шилжилтийн бүрэлдэхүүнээр задлах; салхи–нарны <b>хязгаарлагдсан илүүдэл</b>-ээр 24 цаг ажиллуулж H₂-ын гарц, <b>кВт·ц/кг</b>, хамгийн бага ачааллын нөлөөг тооцох; <b>350/700 бар</b> шахалтын ажил, бодит хийн нягтаар хадгалалтын эзэлхүүнийг гаргах; <b>power-to-gas-to-power</b>-ийн эргэх үр ашгийг дүгнэх.",
    kit: ["Электролизерийн стек (PEM 1000 см² / шүлтлэг 2.6 м² эс), шулуутгагч, ус бэлтгэл", "Салхины парк + PV (сургалтын 24 цагийн профайл), экспортын хязгаар", "Хий–шингэн сепаратор, хатаагч, поршент шахагч", "IV төрлийн баллонууд, түлшний элементийн систем (PEMFC)"],
    theory: "<p><b>Эсийн хүчдэл:</b> V = E<sub>rev</sub> + η<sub>act</sub> + η<sub>ohm</sub> + η<sub>mt</sub>; E<sub>rev</sub> = 1.229 − 0.85·10<sup>−3</sup>(T − 298) + (RT/2F)·ln(p<sub>H2</sub>·p<sub>O2</sub><sup>1/2</sup>); η<sub>act</sub> = (RT/αF)·asinh(i/2i<sub>0</sub>) (Батлер–Фольмер); η<sub>ohm</sub> = i·R<sub>мембран</sub>; η<sub>mt</sub> = −(RT/2F)·ln(1 − i/i<sub>L</sub>). Термонейтрал хүчдэл 1.481 В (HHV).</p>" +
      "<p><b>Үйлдвэрлэл:</b> ṁ<sub>H2</sub> = N·A·i·η<sub>F</sub>·M/(2F), η<sub>F</sub> = 1 − i<sub>cross</sub>/i (бага ачаалалд нэвтрэлт өсч, O₂ дахь H₂ LFL-д ойртоно → PEM ≥ 5 %, шүлтлэг ≥ 20 % ачаалал); хувийн зарцуулалт SEC = P·(1 + 8 % BoP)/ṁ, η<sub>HHV</sub> = 39.4/SEC. Хүйтэн өдөр зогсолтын үед контейнер халаалт ~1.5 % P.</p>" +
      "<p><b>Шахалт:</b> W = n·k/(k − 1)·Z·RT/M·[(p<sub>2</sub>/p<sub>1</sub>)<sup>(k−1)/nk</sup> − 1]/η<sub>is</sub>, k = 1.41, шатны харьцаа ≤ 3.5, 700 бар-д −40 °C урьдчилан хөргөлт +0.5 кВт·ц/кг. ρ = pM/(ZRT), Z ≈ 1 + 6.2·10<sup>−4</sup>p (288 K): 350 бар ≈ 24, 700 бар ≈ 41 кг/м³. <b>P2G2P:</b> η = E<sub>ТЭ</sub>/(E<sub>эл</sub> + W<sub>шах</sub>), E<sub>ТЭ</sub> = ṁ·33.3·η<sub>ТЭ</sub> (LHV).</p>",
    safety: "H₂ — агаарт 4–75 % шатамхай, гал нь харагдахгүй: контейнерт H₂ мэдрэгч (LFL-ийн 10/25 %-д дохио/зогсолт), ATEX бүс, агааржуулалт, статик цэнэг газардуулга. O₂-ийн тал дахь H₂ 2 %-аас хэтэрвэл стекийг зогсооно. 350–700 бар даралтын шугамыг гоожилтын шалгалтгүй ашиглахгүй; баллоны хавхлагын өмнө даралтыг бүрэн буулгана. KOH уусмал идэмхий — нүдний хамгаалалт.",
    steps: ["Поляризацын муруйг байгуулж хүчдэлийн бүрэлдэхүүнийг задлана", "Хязгаарлагдсан илүүдлээр 24 цагийн ажиллагааг гүйлгэнэ", "PEM ба шүлтлэгийн хамгийн бага ачаалал, үр ашгийг ижил өдөрт харьцуулна", "350/700 бар шахалтын ажил ба хадгалалтын эзэлхүүнийг тооцно", "Power-to-gas-to-power-ийн эргэх үр ашгийг дүгнэнэ"],
    params: [
      { k: "tech", n: "Электролизер", opts: Object.keys(ELY).map((k) => [k, ELY[k].n]), v: "pem" },
      { k: "Pel", n: "Нэрлэсэн чадал", u: "МВт", min: 1, max: 40, step: 1, v: 10 },
      { k: "inom", n: "Нэрлэсэн гүйдлийн нягт", u: "А/см²", min: 0.2, max: 3, step: 0.05, v: 2.0 },
      { k: "T", n: "Стекийн температур", u: "°C", min: 40, max: 90, step: 1, v: 70 },
      { k: "p", n: "Гаралтын даралт", u: "бар", min: 1, max: 40, step: 1, v: 30 },
      { k: "day", n: "Өдрийн төрөл", opts: Object.keys(DAYT).map((k) => [k, DAYT[k].n]), v: "win" },
      { k: "wMW", n: "Салхин парк", u: "МВт", min: 0, max: 200, step: 5, v: 100 },
      { k: "pvMW", n: "Нарны станц", u: "МВт", min: 0, max: 150, step: 5, v: 50 },
      { k: "lim", n: "Экспортын хязгаар", u: "МВт", min: 10, max: 200, step: 5, v: 60 },
      { k: "ps", n: "Хадгалалтын даралт", opts: [["200", "200 бар (тээврийн чиргүүл)"], ["350", "350 бар (ачааны машин, автобус)"], ["700", "700 бар (суудлын машин)"]], v: "350" },
      { k: "fc", n: "Түлшний элементийн η (LHV)", min: 0.35, max: 0.62, step: 0.01, v: 0.5 },
    ],
    actions: [{ k: "pol", n: "Поляризацын муруй", pri: true, icon: "board" }, { k: "run", n: "24 цаг гүйлгэх", icon: "play" }, { k: "tcmp", n: "PEM ↔ шүлтлэг", icon: "shuffle" }, { k: "store", n: "Шахалт ба хадгалалт", icon: "zap" }, { k: "chain", n: "Эргэх үр ашиг P2G2P", icon: "zap" }, { k: "new", n: "Шинэ цаг агаар (seed)", icon: "shuffle" }],
    chart: { x: "i, А/см²", y: "V, В", type: "line", series: [{ n: "E_rev" }, { n: "+act" }, { n: "+ohm" }, { n: "V" }] },
    cols: ["Технологи", "Тооцоо", "P, МВт", "T, °C", "i_нэр, А/см²", "Илүүдэл, МВт·ц", "Ашигласан, МВт·ц", "Ажилласан, ц", "H₂, кг", "SEC, кВт·ц/кг", "Шахалт, кВт·ц/кг"],
    view: { pos: [0.2, 6.4, 11.0], target: [0.0, 0.9, -0.6] },
    reset() { seed = newSeed(); genDay(); run = null; sto = null; chain = null; hr = -1; view = "pol"; setChart(); opP = 0; dirty = true; X.result(null); },
    onParam(k) {
      if (["day", "wMW", "pvMW", "lim"].includes(k)) genDay();
      if (k !== "fc" && k !== "ps") { run = null; chain = null; } if (k === "ps" || k === "p") sto = null; if (k === "fc") chain = null;
      if (hr >= 0) { hr = -1; X.act("run", { n: "24 цаг гүйлгэх", on: false }); }
      if (view === "pol" && ["tech", "T", "p", "inom"].includes(k)) setChart(); dirty = true;
    },
    onAction(k) {
      if (k === "pol") { view = "pol"; setChart(); X.step(0); const e = E(), v = vcell(e, inom(), +P.T, +P.p);
        X.result(`<b>${e.n}, i = ${nf(inom(), 2)} А/см², ${P.T} °C, ${P.p} бар:</b> E<sub>rev</sub> ${nf(v.Erev, 3)} + идэвхжил ${nf(v.act, 3)} + омын ${nf(v.ohm, 3)} + масс шилжилт ${nf(v.mt, 3)} = <b>${nf(v.V, 3)} В</b> → эсийн η<sub>HHV</sub> = 1.481/V = ${nf(148.1 / v.V, 1)} %. Даралт ${P.p} бар нь E<sub>rev</sub>-ийг ${nf(RG * (+P.T + 273.15) / (2 * FA) * Math.log(Math.max(1, +P.p) ** 1.5) * 1000, 0)} мВ өсгөх боловч шахалтын ажлыг хэмнэнэ.`); }
      else if (k === "run") { if (hr >= 0) { hr = -1; X.act("run", { n: "24 цаг гүйлгэх", on: false }); return; } simDay(); hr = 0; cum = 0; view = "day"; setChart(); X.act("run", { n: "Зогсоох", on: true }); }
      else if (k === "tcmp") { const t0 = P.tech, i0 = P.inom, rs = {}; for (const t of ["pem", "alk"]) { X.p.tech = t; X.p.inom = t === "pem" ? 2.0 : 0.4; rs[t] = simDay(); rowOf(`${t === "pem" ? "PEM" : "Шүлтлэг"} — өдөр`, rs[t]); } X.p.tech = t0; X.p.inom = i0; run = null; X.step(2);
        X.bars([["PEM H₂, кг", Math.round(rs.pem.kg), "#2563eb"], ["Шүлтлэг H₂, кг", Math.round(rs.alk.kg), "#a16207"]]);
        X.result(`<b>${D().n}:</b> PEM ${grp(rs.pem.kg)} кг (${rs.pem.hrs} ц, ${nf(rs.pem.sec, 1)} кВт·ц/кг), шүлтлэг ${grp(rs.alk.kg)} кг (${rs.alk.hrs} ц, ${nf(rs.alk.sec, 1)} кВт·ц/кг). Шүлтлэгийн хамгийн бага ачаалал 20 % тул салхи сулрах цагуудад зогсож, илүүдлийн ${nf((1 - rs.alk.use) * 100, 0)} % (PEM ${nf((1 - rs.pem.use) * 100, 0)} %) ашиглагдахгүй.`); }
      else if (k === "store") { sto = storage(); X.step(3); rowOf(`Хадгалалт ${sto.p2} бар`, run, sto); const a = compW(+P.p, 350), b = compW(+P.p, 700);
        X.bars([["350 бар, кВт·ц/кг", +nf(a.W, 2), "#2563eb"], ["700 бар, кВт·ц/кг", +nf(b.W, 2), "#dc2626"], ["ρ 350, кг/м³ ÷ 10", +nf(rhoH2(350) / 10, 2), "#60a5fa"], ["ρ 700, кг/м³ ÷ 10", +nf(rhoH2(700) / 10, 2), "#f87171"]]);
        X.result(`<b>Шахалт ${P.p} → ${sto.p2} бар:</b> ${sto.n} шат, ${nf(sto.W, 2)} кВт·ц/кг (H₂-ын HHV-ийн ${nf(sto.W / 39.4 * 100, 1)} %). Нягт ${nf(sto.rho, 1)} кг/м³ (Z = ${nf(Zh2(sto.p2), 2)} — идеал хийнээс ${nf((1 - 1 / Zh2(sto.p2)) * 100, 0)} % бага). Өдрийн ${grp(sto.kg)} кг-д ${nf(sto.V, 1)} м³ буюу <b>${sto.ncyl} баллон</b> (300 л). 700 бар нь нягтыг ${nf(rhoH2(700) / rhoH2(350), 2)} дахин өсгөх боловч ажил ${nf(b.W / Math.max(0.01, a.W), 2)} дахин.`); }
      else if (k === "chain") { if (!run) simDay(); if (!sto) sto = storage(); chain = doChain(); X.step(4); rowOf("P2G2P", run, sto);
        X.bars([["Цахилгаан оролт", +nf(chain.Ein / 1000, 1), "#0ea5e9"], ["Шахалт", +nf(chain.Wc / 1000, 2), "#7c3aed"], ["H₂ HHV", +nf(chain.Eh / 1000, 1), "#16a34a"], ["H₂ LHV", +nf(chain.lhv / 1000, 1), "#22c55e"], ["ТЭ гаралт", +nf(chain.Efc / 1000, 1), "#dc2626"]]);
        X.result(`<b>Power-to-gas-to-power:</b> ${grp(chain.Ein / 1000)} МВт·ц цахилгаан + шахалт ${nf(chain.Wc / 1000, 1)} МВт·ц → H₂ ${grp(chain.Eh / 1000)} МВт·ц (HHV) → түлшний элемент ${grp(chain.Efc / 1000)} МВт·ц. <b>Эргэх үр ашиг ${nf(chain.rt * 100, 1)} %</b> — батарейн 85–90 %-аас хамаагүй бага тул H₂ нь улирлын/урт хугацааны хадгалалт, тээвэр, аж үйлдвэрийн (ган, аммиак) хэрэглээнд утга учиртай.`); }
      else if (k === "new") { seed = newSeed(); genDay(); run = null; chain = null; hr = -1; X.act("run", { n: "24 цаг гүйлгэх", on: false }); }
      dirty = true;
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      for (const w of wts) w.rot.rotation.z -= dt * 2.4;
      if (hr >= 0 && run) { const a = Math.floor(hr); hr += dt * 1.6; const b = Math.floor(hr);
        if (b !== a && a < 24) { const o = run.out[a]; opP = o.Pe / Math.max(1e-6, +P.Pel); X.plot(0, o.h, +(prof.wd[o.h] + prof.pv[o.h]).toFixed(2)); X.plot(1, o.h, +o.c.toFixed(2)); X.plot(2, o.h, +o.Pe.toFixed(2)); X.plot(3, o.h, +(o.kg / 10).toFixed(2)); cum += o.kg; fill.scale.x = clamp(cum / Math.max(1, run.kg), 0.02, 1); dirty = true; }
        if (hr >= 24) { hr = -1; X.act("run", { n: "24 цаг гүйлгэх", on: false }); X.step(1); rowOf("24 цаг", run);
          X.result(`<b>24 цаг (${D().n}):</b> илүүдэл ${nf(run.Ecu, 1)} МВт·ц, электролизер ${nf(run.Ein, 1)} МВт·ц (${nf(run.use * 100, 0)} %) ашиглаж ${run.hrs} цаг ажилласан → <b>${grp(run.kg)} кг H₂</b>, ${nf(run.sec, 1)} кВт·ц/кг (η<sub>HHV</sub> ${nf(39.4 / Math.max(1, run.sec) * 100, 1)} %)${run.sb ? `; хүйтэн зогсолтын халаалт ${nf(run.sb, 2)} МВт·ц` : ""}. Ачаалал хэлбэлзэх тул нэрлэсэн чадлын CF ${nf(run.Ein / (24 * +P.Pel) * 100, 0)} %.`); } }
      bub.set(hr >= 0 ? opP : 0.25);
      if (dirty && g8(dt)) drawBoard();
    },
    read() { const st = stack(); return [["Эсийн тоо", grp(st.N)], ["V_эс (нэр.)", nf(st.vn, 3), "В"], ["Өдрийн H₂", run ? grp(run.kg) : "—", "кг"], ["SEC", run && run.kg ? nf(run.sec, 1) : "—", "кВт·ц/кг"], ["Эргэх η", chain ? nf(chain.rt * 100, 1) : "—", "%"]]; },
    busy: () => hr >= 0,
    snap: () => ({ seed, hr, view, sto: !!sto, chain: !!chain }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, h = num(s.hr, -1, 24, -1), v = oneOf(s.view, ["pol", "day"], view);
      if (ns !== seed) { seed = ns; genDay(); run = null; chain = null; }
      if (h >= 0 && hr < 0) { simDay(); hr = h; X.act("run", { n: "Зогсоох", on: true }); } else if (h < 0 && hr >= 0) { hr = -1; X.act("run", { n: "24 цаг гүйлгэх", on: false }); }
      if (s.sto && !sto) sto = storage(); if (s.chain && !chain) chain = doChain();
      if (v !== view) { view = v; setChart(); } dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= bio — пеллет/брикет шахалт, DU, торрефакц, EROI ба CO₂ ======================= */
// түүхий эд (сургалтын утга, хуурай суурь): A — үнс %, Q — доод илчлэг МДж/кг, w0 — анхны чийг, wo — оновчтой чийг, mu/nu — үрэлт ба Пуассон, p0 — урьдчилсан хүчдэл МПа, Ps — нягтралтын МПа, kf — DU-ийн торгууль, mill — бутлах кВт·ц/т
const FEED = {
  argal: { n: "Аргал (үхрийн)", A: 18, Q: 14.5, w0: 25, wo: 0.13, mu: 0.42, nu: 0.38, p0: 0.32, Ps: 80, kf: 2.0, mill: 18, col: "#5b4636", coll: 40 },
  straw: { n: "Улаан буудайн сүрэл", A: 6, Q: 17.2, w0: 15, wo: 0.11, mu: 0.36, nu: 0.36, p0: 0.38, Ps: 70, kf: 1.2, mill: 38, col: "#d9b44a", coll: 150 },
  saw: { n: "Нарсны үртэс", A: 0.5, Q: 18.8, w0: 45, wo: 0.095, mu: 0.45, nu: 0.375, p0: 0.40, Ps: 60, kf: 0, mill: 22, col: "#e8c99b", coll: 0 },
};
const PROD = { p6: { n: "Пеллет Ø6 мм (хавтгай матриц)", D: 6, fm: 1, std: "ISO 17225-2/-6" }, p8: { n: "Пеллет Ø8 мм", D: 8, fm: 1, std: "ISO 17225-2/-6" }, b60: { n: "Брикет Ø60 мм (поршент, конус матриц)", D: 60, fm: 0.55, std: "ISO 17225-3/-7" } };

M.bio = (X) => {
  const P = X.p, NPL = 60, low = isLow();
  let pr = null, du = null, tor = null, lca = null, msw = null, an = -1, tum = -1, view = "press", dirty = true, rotA = 0;
  const g8 = gate(8);
  /* ---- 3D: түүхий эдийн овоо, алхат бутлуур, хатаагч ба торрефакцын хүрд, хавтгай матрицтай пресс, хөргөгч, DU туршигч ---- */
  X.add(new T.Mesh(boxG(15.6, 0.05, 6.9), X.mat("#9ca3af", { r: 0.9 })));
  const piles = {}; [["argal", -6.6, 1.6], ["straw", -6.6, 0.0], ["saw", -6.6, -1.6]].forEach(([k, x, z]) => { const m = k === "straw" ? X.box(1.1, 0.6, 0.8, FEED[k].col, { r: 0.95 }) : new T.Mesh(new T.ConeGeometry(0.65, 0.7, 14).translate(0, 0.35, 0), X.mat(FEED[k].col, { r: 0.98 })); X.add(m, x, 0.05, z); piles[k] = m; X.tag(m, FEED[k].n + ` — үнс ${FEED[k].A} %, Q ${FEED[k].Q} МДж/кг (хуурай)`); });
  const sel = new T.Mesh(new T.TorusGeometry(0.8, 0.03, 8, 40), basic(X, "#f59e0b")); sel.rotation.x = Math.PI / 2; X.g.add(sel);
  const mill = X.rbox(0.9, 1.0, 0.8, 0.05, "#1d4ed8"); X.add(mill, -4.8, 0.05, 0); X.tag(mill, "Алхат бутлуур (шигшүүр 4–6 мм): хэсгийн хэмжээ ≤ матрицын нүхний 1/2");
  const drum = X.cyl(0.42, 0.42, 2.0, own(X, "#78716c", { m: 0.5, r: 0.5 })); drum.rotation.z = Math.PI / 2; X.add(drum, -2.9, 0.7, 0); X.tag(drum, "Хүрдэн хатаагч: чийгийг w_оновчтой хүртэл бууруулна");
  const trm = own(X, "#57534e", { m: 0.6, r: 0.4, e: "#ff5a1f", ei: 0 }), torr = X.cyl(0.32, 0.32, 1.4, trm); torr.rotation.z = Math.PI / 2; X.add(torr, -2.9, 0.65, 1.7); X.tag(torr, "Торрефакцын реактор (200–320 °C, хүчилтөрөгчгүй), дэгдэмхийг шатааж автотермаль ажиллана", () => I.onAction("torr"));
  [[-3.6, 0], [-2.2, 0], [-3.4, 1.7], [-2.4, 1.7]].forEach(([x, z]) => X.add(X.box(0.1, 0.4, 0.5, "#334155"), x, 0.05, z));
  const press = X.rbox(1.2, 1.1, 1.2, 0.06, "#15803d"); X.add(press, -0.6, 0.05, 0); X.tag(press, "Хавтгай матрицтай пеллет пресс: 2 галзуу дугуй матрицын нүхээр түүхий эдийг шахна", () => I.onAction("press"));
  const [dcv, dc] = canvas(256, 256); dc.fillStyle = "#6b7280"; dc.fillRect(0, 0, 256, 256); dc.fillStyle = "#111827"; for (let r = 30; r < 122; r += 10) for (let a = 0; a < TAU; a += 9 / r) { dc.beginPath(); dc.arc(128 + r * Math.cos(a), 128 + r * Math.sin(a), 3, 0, TAU); dc.fill(); }
  const die = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.06, 40), [X.mat("#6b7280", { m: 0.7 }), new T.MeshStandardMaterial({ map: ctex(dcv), metalness: 0.6, roughness: 0.4 }), X.mat("#6b7280")]); X.add(die, -0.6, 1.16, 0);
  const rolls = new T.Group(); rolls.position.set(-0.6, 1.3, 0); X.g.add(rolls); [-1, 1].forEach((s) => { const r = X.cyl(0.13, 0.13, 0.3, "#cbd5e1", { m: 0.8, r: 0.25 }); r.rotation.z = Math.PI / 2; r.position.set(s * 0.24, -0.13, 0); rolls.add(r); });
  const shaft = X.cyl(0.05, 0.05, 0.5, "#94a3b8", { m: 0.8 }); X.add(shaft, -0.6, 1.16, 0);
  const pel = imesh(X, new T.CylinderGeometry(0.025, 0.025, 0.08, 8), own(X, "#c8a165", { r: 0.7 }), NPL); const pp = new Float32Array(NPL * 4);
  const cooler = X.rbox(0.8, 1.2, 0.8, 0.05, "#0f766e"); X.add(cooler, 1.2, 0.05, 0); X.tag(cooler, "Эсрэг урсгалт хөргөгч ба шигшүүр: пеллетийг 60–90 °C-аас хөргөж, тоосыг ялгана");
  const bag = X.cyl(0.35, 0.3, 0.7, "#f8fafc"); X.add(bag, 2.4, 0.05, 0.3); X.tag(bag, "Бүтээгдэхүүн (15 кг-ийн уут) — ангилал ISO 17225");
  const bench = X.box(2.2, 0.85, 1.0, "#e5e7eb"); X.add(bench, 4.1, 0.05, 1.9);
  const tumbler = new T.Group(); tumbler.position.set(3.6, 1.3, 1.9); X.g.add(tumbler); const tb = X.box(0.6, 0.6, 0.25, own(X, "#cbd5e1", { m: 0.5, op: 0.55 })); tb.position.y = -0.3; tumbler.add(tb); X.tag(tb, "DU туршигч (ISO 17831-1): 300×300×125 мм хайрцаг, 50 эрг/мин × 10 мин, 3.15 мм шигшүүр", () => I.onAction("du"));
  const scale_ = X.device({ w: 0.6, h: 0.2, d: 0.5, screen: { w: 0.45, h: 0.13, y: 0.12, px: 220 }, r: 0.03 }); X.add(scale_.g, 4.6, 0.9, 1.9);
  const B = board(X, 4.4, 2.4, 0.25); X.add(B.g, 4.6, 0.05, -2.2, -0.2); const scr = B.scr;
  const F_ = () => FEED[P.fs] || FEED.argal, PR = () => PROD[P.prod] || PROD.p6;
  // хольц: үндсэн түүхий эд + үртэс (mix %)
  function blend() { const a = F_(), b = FEED.saw, x = P.fs === "saw" ? 0 : +P.mix / 100, L_ = (k) => lerp(a[k], b[k], x); return { n: a.n, x, A: L_("A"), Q: L_("Q"), w0: L_("w0"), wo: L_("wo"), mu: L_("mu"), nu: L_("nu"), p0: L_("p0"), Ps: L_("Ps"), kf: L_("kf"), mill: L_("mill"), coll: L_("coll") }; }
  // торрефакц: MY = 1 − V∞(1 − e^{−kt}), k = A·e^{−Ea/RT}, EY = MY^0.4
  function torref(Tc, tm) { const k = 2318 * Math.exp(-8447 / (Tc + 273.15)), MY = 1 - 0.45 * (1 - Math.exp(-k * tm * 60)), EY = Math.pow(MY, 0.4); return { k, MY, EY, Q: 0, HHVr: EY / MY }; }
  // Холм (2006): суваг дахь даралт P = p₀/(2μν′)·(e^{4μν′L/D} − 1), ν′ = ν/(1 − ν); μ чийгээр буурна
  function pressCalc(LD, w) {
    const f = blend(), pd = PR(), t = P.tor ? torref(+P.Tt, +P.tt) : null, nup = f.nu / (1 - f.nu), mu = f.mu * pd.fm * (1 - 1.6 * (w / 100 - f.wo)) * (t ? 1.15 : 1);
    const Pm = f.p0 / (2 * mu * nup) * (Math.exp(4 * mu * nup * LD) - 1), Ps = f.Ps * (t ? 1.25 : 1), dw = w / 100 - f.wo;
    const rho = 1320 * (1 - Math.exp(-Pm / Ps)) * (1 - 2.2 * Math.max(0, dw - 0.02)), block = Pm > 350;
    const DU = clamp(99.3 - 6 * Math.exp(-(rho - 1000) / 90) - 900 * dw * dw - f.kf - (t ? 1.5 : 0) + Math.min(2, +P.bind) * 0.6, 70, 99.6);
    const A = f.A * (t ? 1 / t.MY : 1), Q = (f.Q * (t ? t.HHVr : 1)) * (1 - w / 100) - 2.44 * w / 100, Ep = Pm * 1e6 / Math.max(500, rho) / 3600 * 1.35, bulk = 0.6 * rho;
    let cls = "—"; if (PR().D < 20) { if (f.A <= 0.7 && A <= 0.7 && DU >= 98 && bulk >= 600) cls = "ENplus A1"; else if (A <= 1.2 && DU >= 97.5 && bulk >= 600) cls = "A2"; else if (A <= 2 && DU >= 96.5) cls = "B (ISO 17225-2)"; else if (A <= 6 && DU >= 97.5) cls = "A (17225-6 модон бус)"; else if (A <= 10 && DU >= 96) cls = "B (17225-6)"; else cls = "Ангилалд хүрэхгүй"; }
    else { cls = A <= 6 && DU >= 90 ? "A (17225-7)" : A <= 10 && DU >= 85 ? "B (17225-7)" : "Ангилалд хүрэхгүй"; }
    return { Pm, rho, DU, A, Q, Ep, bulk, block, cls, mu, w, LD, fines: (100 - DU) };
  }
  // EROI ба CO₂: оролтын анхдагч энерги (МДж/т бүтээгдэхүүн) — цахилгаан ×2.8 (нүүрсний ДЦС), дизель, хатаагчийн түлш
  function lcaCalc() {
    const f = blend(), r = pr || pressCalc(+P.LD, +P.w), t = P.tor ? torref(+P.Tt, +P.tt) : null, wIn = f.w0 / 100, wOut = +P.w / 100;
    const water = Math.max(0, (wIn - wOut) / (1 - wIn)) * (1 - wOut) * 1000 / (t ? t.MY : 1), Qdry = water * 3.0;
    const elec = (f.mill * (t ? 0.35 : 1) + r.Ep + 15) * 3.6, diesel = f.coll + 1.2 * +P.dist * (1 / (t ? t.MY : 1)), torH = t ? (+P.Tt >= 270 ? 0 : 350) : 0;
    const fossilHeat = P.dry === "coal" ? Qdry + torH : 0, Eout = r.Q * 1000, Ein = elec * 2.8 + diesel + Qdry + torH;
    const co2 = (elec / 3.6 * GRID_CO2 * 1000 + diesel * 74 + fossilHeat * 95) / Eout; // г CO₂/МДж бүтээгдэхүүн
    return { water, Qdry, elec, diesel, torH, Eout, Ein, EROI: Eout / Math.max(1, Ein), co2, coal: 105, red: (1 - co2 / 105) * 100 };
  }
  function moistSweep() { const a = [], b = []; for (let w = 6; w <= 20; w += 0.5) { const r = pressCalc(+P.LD, w); a.push([w, +r.DU.toFixed(2)]); b.push([w, +(r.rho / 10).toFixed(1)]); } return { a, b }; }
  function setChart() {
    X.bars(null);
    if (view === "moist") { X.chartCfg({ x: "Чийг w, %", y: "DU, % · ρ/10, кг/м³", type: "line", series: [{ n: "DU (ISO 17831-1)", c: "#16a34a" }, { n: "Пеллетийн нягт / 10", c: "#a16207" }], lines: [{ y: 98, n: "A1: DU ≥ 98", c: "#dc2626" }, { x: blend().wo * 100, n: "w_оновчтой", c: "#2563eb" }], xr: [6, 20], yr: [80, 135] }); if (msw) { X.plotSet(0, msw.a); X.plotSet(1, msw.b); } return; }
    if (view === "torr") { X.chartCfg({ x: "Торрефакцын T, °C", y: "Гарц, %", type: "line", series: [{ n: "Масс MY (15 мин)", c: "#93c5fd" }, { n: "Масс MY (" + P.tt + " мин)", c: "#2563eb" }, { n: "Энерги EY (" + P.tt + " мин)", c: "#dc2626" }], lines: [], xr: [200, 320], yr: [50, 102] });
      const a = [], b = [], c = []; for (let T_ = 200; T_ <= 320; T_ += 5) { const q = torref(T_, 15), r = torref(T_, +P.tt); a.push([T_, +(q.MY * 100).toFixed(1)]); b.push([T_, +(r.MY * 100).toFixed(1)]); c.push([T_, +(r.EY * 100).toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c); return; }
    X.chartCfg({ x: "Матрицын L/D", y: "Шахалтын даралт, МПа", type: "line", series: [{ n: "P(L/D) — Холм", c: "#dc2626" }, { n: "Нягт / 10, кг/м³", c: "#a16207" }], lines: [{ y: 350, n: "Бөглөрөл (~350 МПа)", c: "#7f1d1d" }, { x: +P.LD, n: "Сонгосон", c: "#2563eb" }], xr: [2, 9], yr: [0, 400] });
    const a = [], b = []; for (let ld = 2; ld <= 9; ld += 0.1) { const r = pressCalc(ld, +P.w); a.push([+ld.toFixed(1), +Math.min(400, r.Pm).toFixed(1)]); b.push([+ld.toFixed(1), +(r.rho / 10).toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b);
  }
  function drawBoard() {
    dirty = false; const f = blend(), r = pr || pressCalc(+P.LD, +P.w);
    scr.set((x, W, H) => {
      txt(x, `${f.n}${f.x > 0 ? ` + ${nf(f.x * 100, 0)} % үртэс` : ""} → ${PR().n.split(" (")[0]}${P.tor ? " · торрефакц" : ""}`, 22, 30, { px: 24, w: 800, c: "#fde68a", max: W - 44 });
      kv(x, [["Матриц L/D · чийг", `${nf(+P.LD, 1)} · ${nf(+P.w, 1)} %`], ["Сувгийн даралт", `${nf(r.Pm, 0)} МПа`, r.block ? "#fca5a5" : "#e2e8f0"], ["Пеллетийн нягт", `${grp(r.rho)} кг/м³`], ["Овоолгын нягт", `${grp(r.bulk)} кг/м³`, r.bulk >= 600 ? "#86efac" : "#fdba74"], ["Шахалтын энерги", `${nf(r.Ep, 0)} кВт·ц/т`]], 22, 76, W / 2 - 40, 40, 21);
      kv(x, [["DU", du ? `${nf(du.DU, 1)} % (нарийн ${nf(du.fines, 1)} %)` : `≈ ${nf(r.DU, 1)} %`, (du ? du.DU : r.DU) >= 97.5 ? "#86efac" : "#fca5a5"], ["Үнс", `${nf(r.A, 1)} %`, r.A <= 2 ? "#86efac" : r.A <= 10 ? "#fdba74" : "#fca5a5"], ["Доод илчлэг (ар)", `${nf(r.Q, 1)} МДж/кг`], ["Ангилал", r.cls, "#93c5fd"], ["EROI · CO₂", lca ? `${nf(lca.EROI, 1)} · ${nf(lca.co2, 1)} г/МДж` : "—", "#fde68a"]], W / 2 + 10, 76, W / 2 - 34, 40, 21);
      if (tor) txt(x, `Торрефакц ${P.Tt} °C × ${P.tt} мин: MY ${nf(tor.MY * 100, 1)} %, EY ${nf(tor.EY * 100, 1)} %, илчлэг ×${nf(tor.HHVr, 2)}, k = ${tor.k.toExponential(2)} 1/с`, 22, H - 30, { px: 19, c: "#f8fafc", max: W - 44 });
    });
  }
  function look() { const k = P.fs in piles ? P.fs : "argal", p = piles[k].position; sel.position.set(p.x, 0.08, p.z); trm.emissiveIntensity = P.tor ? clamp((+P.Tt - 180) / 140, 0, 1) * 1.6 : 0; pel.material.color.copy(X.col(P.tor ? "#4a3426" : lerp(0, 1, 0) ? "#000" : FEED[k].col)).lerp(X.col("#8b6b47"), 0.35); }
  const rowOf = (lbl, r) => X.row([blend().n.split(" (")[0] + (blend().x > 0 ? `+${nf(blend().x * 100, 0)}%үртэс` : ""), lbl, PR().D, +nf(r.LD, 1), +nf(r.w, 1), Math.round(r.Pm), Math.round(r.rho), du ? +nf(du.DU, 1) : +nf(r.DU, 1), +nf(r.A, 1), r.cls, lca ? +nf(lca.EROI, 1) : "—", lca ? +nf(lca.co2, 1) : "—"]);
  const I = {
    title: "Био түлшний бэлтгэл: аргал, сүрэл, үртэснээс пеллет/брикет шахах, механик бат бөх (DU), торрефакц, EROI ба амьдралын мөчлөгийн CO₂",
    goal: "Матрицын <b>L/D</b> ба чийгээс хамаарах сувгийн даралтыг <b>Холмын загвар</b>-аар тооцож бөглөрөл ↔ сул пеллетийн мужийг тогтоох; <b>DU сорил (ISO 17831-1)</b>-оор механик бат бөхийг хэмжиж <b>ISO 17225</b>-ын ангилалд хамруулах (аргалын үнсийг үртсээр шингэлэх); <b>торрефакц</b>-ын масс ба энергийн гарцыг Аррениусын кинетикээр гаргах; бэлтгэлийн гинжин хэлхээний <b>EROI</b> ба <b>CO₂</b>-ийг сайжруулсан нүүрсний шахмал түлштэй харьцуулах.",
    kit: ["Түүхий эд: аргал, улаан буудайн сүрэл, нарсны үртэс", "Алхат бутлуур, хүрдэн хатаагч, торрефакцын реактор", "Хавтгай матрицтай пеллет пресс (Ø6/8 мм), поршент брикет пресс (Ø60 мм)", "DU туршигч (ISO 17831-1), 3.15 мм шигшүүр, жин, чийг тодорхойлогч (ISO 18134)"],
    theory: "<p><b>Сувгийн даралт (Holm et al. 2006):</b> P = p<sub>0</sub>/(2μν′)·(e<sup>4μν′·L/D</sup> − 1), ν′ = ν/(1 − ν); үрэлт μ чийгээр буурна (ус тосолгоо), торрефакцаар өснө. L/D-ээс экспоненциал хамааралтай тул 0.5 нэгжийн өөрчлөлт даралтыг 2–3 дахин өөрчилнө: бага L/D → сул пеллет, их → бөглөрөл (&gt; ~350 МПа). Нягт ρ = ρ<sub>max</sub>(1 − e<sup>−P/P*</sup>)·(чийгийн хэт өсөлтийн торгууль). Шахалтын энерги ≈ P/ρ·1.35.</p>" +
      "<p><b>Стандарт:</b> DU = 100·m<sub>шигшсэний дараа</sub>/m<sub>эхэн</sub> (ISO 17831-1, 500 эргэлт); ISO 17225-2 модон пеллет A1: үнс ≤ 0.7 %, DU ≥ 98 %, овоолгын нягт ≥ 600 кг/м³; ISO 17225-6 модон бус: A ≤ 6 %, B ≤ 10 %; брикет — ISO 17225-3/-7. Доод илчлэг ар суурь: Q<sub>ar</sub> = Q<sub>d</sub>(1 − w) − 2.44w.</p>" +
      "<p><b>Торрефакц:</b> MY = 1 − V<sub>∞</sub>(1 − e<sup>−kt</sup>), k = A·e<sup>−E<sub>a</sub>/RT</sup>, E<sub>a</sub> ≈ 70 кДж/моль, V<sub>∞</sub> = 0.45; EY = MY<sup>0.4</sup> (сургалтын тохируулга). Үнс ба илчлэг 1/MY-ээр баяжина, бутлах энерги ≈ 65 % буурна, ус үл шингээх болно. <b>EROI</b> = E<sub>бүтээгдэхүүн</sub>/ΣE<sub>анхдагч</sub> (цахилгаан × 2.8); <b>CO₂</b> — дизель 74 г/МДж, цахилгаан 1.1 кг/кВт·ц, нүүрсэн хатаагч 95 г/МДж; харьцуулалт — сайжруулсан шахмал түлш ≈ 105 г/МДж (сургалтын).</p>",
    safety: "Үртэс, торрефакцласан тоос — тэсрэх аюултай (ATEX, Kst): тоос сорох, оч таслагч, газардуулга. Хатаагч ба торрефакцын реакторт өөрөө шатах, CO хуримтлагдах аюул — CO мэдрэгч, азотын бүрхүүл. Пресс ба бутлуурын хамгаалалтын хаалт, LOTO; матрицыг 60–90 °C халуун үед гараар бүү хүр. Пеллетийн агуулахад CO ялгардаг тул агааржуулалтгүй силосонд орохгүй.",
    steps: ["Түүхий эд, матрицын L/D, чийгийг сонгоод шахалт хийж даралт, нягтыг бүртгэнэ", "DU сорилоор механик бат бөх, ISO 17225-ын ангиллыг тогтооно", "Чийгийг шүүрдэж оновчтой чийг ба аргал + үртсэн хольцын нөлөөг судална", "Торрефакцын T, хугацаагаар масс ба энергийн гарцыг тооцно", "Бэлтгэлийн EROI ба амьдралын мөчлөгийн CO₂-ийг нүүрсний шахмал түлштэй харьцуулна"],
    params: [
      { k: "fs", n: "Түүхий эд", opts: Object.keys(FEED).map((k) => [k, FEED[k].n]), v: "argal" },
      { k: "mix", n: "Үртэс нэмэх (хольц)", u: "%", min: 0, max: 80, step: 5, v: 0 },
      { k: "prod", n: "Бүтээгдэхүүн", opts: Object.keys(PROD).map((k) => [k, PROD[k].n]), v: "p6" },
      { k: "LD", n: "Матрицын L/D", min: 2.5, max: 8.5, step: 0.1, v: 5.0 },
      { k: "w", n: "Шахах үеийн чийг", u: "%", min: 6, max: 20, step: 0.5, v: 12 },
      { k: "bind", n: "Холбогч (цардуул)", u: "%", min: 0, max: 3, step: 0.5, v: 0 },
      { k: "tor", n: "Торрефакцласан түүхий эд", bool: true, v: false },
      { k: "Tt", n: "Торрефакцын T", u: "°C", min: 200, max: 320, step: 5, v: 270 },
      { k: "tt", n: "Торрефакцын хугацаа", u: "мин", min: 10, max: 60, step: 5, v: 30 },
      { k: "dist", n: "Тээврийн зай", u: "км", min: 5, max: 300, step: 5, v: 50 },
      { k: "dry", n: "Хатаагчийн түлш", opts: [["bio", "Биомасс (өөрийн)"], ["coal", "Нүүрс"]], v: "bio" },
    ],
    actions: [{ k: "press", n: "Шахалт хийх", pri: true, icon: "play" }, { k: "du", n: "DU сорил (ISO 17831-1)", icon: "zap" }, { k: "moist", n: "Чийгийн шүүрдэлт", icon: "board" }, { k: "torr", n: "Торрефакц", icon: "zap" }, { k: "lca", n: "EROI ба CO₂", icon: "board" }],
    chart: { x: "L/D", y: "P, МПа", type: "line", series: [{ n: "P" }, { n: "ρ/10" }] },
    cols: ["Түүхий эд", "Тооцоо", "D, мм", "L/D", "w, %", "P, МПа", "ρ, кг/м³", "DU, %", "Үнс, %", "Ангилал", "EROI", "CO₂, г/МДж"],
    view: { pos: [-0.4, 6.4, 10.6], target: [-0.8, 0.9, 0.0] },
    reset() { pr = null; du = null; tor = null; lca = null; msw = null; an = -1; tum = -1; view = "press"; for (let i = 0; i < NPL; i++) { hide(pel, i); pp[i * 4 + 1] = -1; } pel.instanceMatrix.needsUpdate = true; look(); setChart(); dirty = true; X.result(null); },
    onParam(k) { pr = null; du = null; lca = null; if (["Tt", "tt"].includes(k)) tor = null; look(); if (view === "press" || (view === "torr" && ["Tt", "tt"].includes(k)) || (view === "moist" && k !== "w")) { if (view === "moist") msw = moistSweep(); setChart(); } dirty = true; },
    onAction(k) {
      if (k === "press") { if (an >= 0) return; pr = pressCalc(+P.LD, +P.w); an = 0; view = "press"; setChart(); X.act("press", { n: "Шахаж байна…", on: true }); }
      else if (k === "du") { if (tum >= 0) return; if (!pr) pr = pressCalc(+P.LD, +P.w); if (pr.block) { X.note("Матриц бөглөрсөн — пеллет гараагүй тул DU хэмжих боломжгүй", true); return; } tum = 0; X.act("du", { n: "Эргэлдэж байна…", on: true }); }
      else if (k === "moist") { msw = moistSweep(); view = "moist"; setChart(); X.step(2); const best = msw.a.reduce((a, b) => (b[1] > a[1] ? b : a));
        X.result(`<b>Чийгийн шүүрдэлт (${blend().n}${blend().x > 0 ? ` + ${P.mix} % үртэс` : ""}, L/D ${P.LD}):</b> DU хамгийн их <b>${nf(best[1], 1)} %</b> — w ≈ ${best[0]} %. Хэт хуурай бол лигнин зөөлрөхгүй, хэсгүүд холбогдохгүй; хэт чийгтэй бол пеллет хавдаж (уурын даралт) хагарна. ${P.fs === "argal" && +P.mix < 30 ? "Аргалын үнс өндөр (18 %) тул ISO 17225-6-ийн B (≤ 10 %) ангилалд хүрэхийн тулд ≥ 45 % үртэс холих шаардлагатай." : ""}`); }
      else if (k === "torr") { tor = torref(+P.Tt, +P.tt); view = "torr"; setChart(); X.step(3); trm.emissiveIntensity = clamp((+P.Tt - 180) / 140, 0, 1) * 1.6;
        X.row([blend().n.split(" (")[0], `Торрефакц ${P.Tt} °C × ${P.tt} мин`, "—", "—", "—", "—", "—", "—", +nf(blend().A / tor.MY, 1), `MY ${nf(tor.MY * 100, 0)} %, EY ${nf(tor.EY * 100, 0)} %`, "—", "—"]);
        X.result(`<b>Торрефакц ${P.Tt} °C, ${P.tt} мин:</b> k = ${tor.k.toExponential(2)} 1/с → масс гарц <b>${nf(tor.MY * 100, 1)} %</b>, энергийн гарц <b>${nf(tor.EY * 100, 1)} %</b>, илчлэг ${nf(tor.HHVr, 2)} дахин (${nf(blend().Q * tor.HHVr, 1)} МДж/кг хуурай). ${+P.Tt >= 300 ? "300 °C-аас дээш целлюлоз задарч энергийн гарц огцом буурна." : +P.Tt < 240 ? "240 °C-аас доош гемицеллюлоз бүрэн задрахгүй — бутлагдах чанар бага сайжирна." : "Гемицеллюлоз задарсан, энергийн нягт өсч ус үл шингээх болно."}`); }
      else if (k === "lca") { if (!pr) pr = pressCalc(+P.LD, +P.w); lca = lcaCalc(); X.step(4); rowOf("EROI, CO₂", pr);
        X.bars([["Цахилгаан ×2.8", +nf(lca.elec * 2.8, 0), "#2563eb"], ["Дизель (цуглуулга+тээвэр)", +nf(lca.diesel, 0), "#a16207"], ["Хатаалт", +nf(lca.Qdry, 0), "#dc2626"], ["Торрефакц", +nf(lca.torH, 0), "#7c3aed"]]);
        X.result(`<b>Бэлтгэлийн гинж (1 т бүтээгдэхүүн, МДж):</b> ус ууршуулалт ${grp(lca.water)} кг → хатаалт ${grp(lca.Qdry)}, цахилгаан ${grp(lca.elec)} (анхдагч ${grp(lca.elec * 2.8)}), дизель ${grp(lca.diesel)}. Бүтээгдэхүүн ${grp(lca.Eout)} МДж → <b>EROI ${nf(lca.EROI, 1)}</b>. Амьдралын мөчлөгийн (биоген CO₂ саармаг) <b>${nf(lca.co2, 1)} г CO₂/МДж</b> ↔ сайжруулсан шахмал түлш ≈ 105 г/МДж: ${nf(lca.red, 0)} % бага${P.dry === "coal" ? " (нүүрсэн хатаагч ялгарлыг өсгөж байна)" : ""}.`); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); rotA += dt; const on = an >= 0;
      rolls.rotation.y += dt * (on ? 3 : 0.4); drum.rotation.x += dt * 0.8; torr.rotation.x += dt * (P.tor ? 0.6 : 0.15);
      if (on) { an += dt; let k = 0;
        for (let i = 0; i < NPL; i++) { let y = pp[i * 4 + 1]; if (y < 0 && !pr.block && an < 3.2 && k++ < 2 && ((rotA * 60) | 0) % 2 === 0) { const a = (i * 2.399) % TAU, r = 0.15 + (i % 5) * 0.06; pp[i * 4] = -0.6 + r * Math.cos(a); pp[i * 4 + 2] = r * Math.sin(a); pp[i * 4 + 1] = 1.1; pp[i * 4 + 3] = 0; y = 1.1; }
          if (y >= 0) { pp[i * 4 + 3] += 9.8 * dt * 0.5; y -= pp[i * 4 + 3] * dt; if (y < 0.12) { y = -1; hide(pel, i); } else putE(pel, i, pp[i * 4], y, pp[i * 4 + 2], 0.3, 0, (i % 7) * 0.4); pp[i * 4 + 1] = y; } }
        pel.instanceMatrix.needsUpdate = true;
        if (an > 4) { an = -1; X.act("press", { n: "Шахалт хийх", on: false }); X.step(0); rowOf("Шахалт", pr);
          X.result(pr.block ? `<b>Матриц бөглөрөв:</b> L/D ${P.LD}, чийг ${P.w} % үед сувгийн даралт ${grp(pr.Pm)} МПа &gt; ~350 МПа — дугуй түүхий эдийг түлхэж чадахгүй. L/D-г багасгах эсвэл чийгийг w<sub>оновчтой</sub> ≈ ${nf(blend().wo * 100, 1)} % руу өсгөнө.` : `<b>Шахалт:</b> μ = ${nf(pr.mu, 3)}, сувгийн даралт <b>${nf(pr.Pm, 0)} МПа</b> → пеллетийн нягт ${grp(pr.rho)} кг/м³, овоолгын ${grp(pr.bulk)} кг/м³${pr.bulk < 600 ? " (&lt; 600 — сул)" : ""}; шахалтын энерги ${nf(pr.Ep, 0)} кВт·ц/т. Одоо DU сорил хийнэ.`); } }
      if (tum >= 0) { tum += dt; tumbler.rotation.z += dt * 50 / 60 * TAU * 0.6;
        if (tum > 3) { tum = -1; X.act("du", { n: "DU сорил (ISO 17831-1)", on: false }); const r = rng(((+P.LD * 1000) ^ (+P.w * 77) ^ (+P.mix * 13)) >>> 0); du = { DU: clamp(pr.DU + 0.25 * r.g(), 60, 99.8) }; du.fines = 100 - du.DU; X.step(1); rowOf("DU сорил", pr); scale_.scr?.set([`${nf(500 * du.DU / 100, 1)} g`]);
          X.result(`<b>DU сорил:</b> 500 г дээжийг 500 эргэлт эргэлдүүлж 3.15 мм шигшүүрээр шигшихэд ${nf(500 * du.DU / 100, 1)} г үлдэв → <b>DU = ${nf(du.DU, 1)} %</b>, нарийн хэсэг ${nf(du.fines, 1)} %. Үнс ${nf(pr.A, 1)} % → ангилал: <b>${pr.cls}</b> (${PR().std}).`); } }
      if (dirty && g8(dt)) drawBoard();
    },
    read() { const r = pr || pressCalc(+P.LD, +P.w); return [["Сувгийн даралт", nf(r.Pm, 0), "МПа"], ["Нягт", grp(r.rho), "кг/м³"], ["DU", du ? nf(du.DU, 1) : "—", "%"], ["Үнс", nf(r.A, 1), "%"], ["EROI", lca ? nf(lca.EROI, 1) : "—"], ["CO₂", lca ? nf(lca.co2, 1) : "—", "г/МДж"]]; },
    busy: () => an >= 0 || tum >= 0,
    snap: () => ({ view, pr: !!pr, du: du ? +du.DU.toFixed(2) : null, tor: !!tor, lca: !!lca }),
    load(s) {
      if (!s) return; const v = oneOf(s.view, ["press", "moist", "torr"], view);
      if (s.pr && !pr) pr = pressCalc(+P.LD, +P.w); if (s.du != null && pr) { const d = num(s.du, 50, 100, pr.DU); du = { DU: d, fines: 100 - d }; } else if (s.du == null) du = null;
      if (s.tor && !tor) tor = torref(+P.Tt, +P.tt); if (s.lca && !lca) lca = lcaCalc(); if (v === "moist" && !msw) msw = moistSweep();
      if (v !== view) { view = v; setChart(); } dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= bat — хүйтэн уур амьсгал дахь батарей ======================= */
// эсийн паспорт (сургалтын утга): Q — Ач, R25 — Ом (DC), Ea — R-ийн идэвхжлийн энерги Дж/моль, aq — хүйтний багтаамжийн коэф., pk — Пеукерт, cmin — үйлдвэрлэгчийн цэнэглэх доод T, ect — цэнэг шилжилтийн Ea, phi — анодын потенциал (SOC 0.1/0.5/0.9), m — масс кг
const CHEM = {
  lfp: { n: "LFP (LiFePO₄ / графит)", Q: 100, Vmax: 3.65, Vmin: 2.5, R25: 0.0009, Ea: 28000, aq: 0.30, pk: 1.03, cmin: 0, ect: 55000, phi: [0.2, 0.09, 0.07], m: 2.0, ce: 0.995, col: "#1d4ed8", ocv: [[0, 2.8], [0.05, 3.1], [0.1, 3.2], [0.3, 3.27], [0.5, 3.29], [0.7, 3.31], [0.9, 3.33], [0.97, 3.4], [1, 3.5]] },
  nmc: { n: "NMC 811 / графит", Q: 60, Vmax: 4.2, Vmin: 3.0, R25: 0.0012, Ea: 25000, aq: 0.22, pk: 1.04, cmin: 0, ect: 55000, phi: [0.2, 0.09, 0.07], m: 0.95, ce: 0.995, col: "#94a3b8", ocv: [[0, 3.0], [0.05, 3.35], [0.1, 3.45], [0.3, 3.6], [0.5, 3.7], [0.7, 3.88], [0.9, 4.05], [1, 4.18]] },
  nai: { n: "Na-ion (давхаргат оксид / хатуу нүүрстөрөгч)", Q: 100, Vmax: 4.0, Vmin: 1.5, R25: 0.0011, Ea: 22000, aq: 0.12, pk: 1.03, cmin: -20, ect: 38000, phi: [0.25, 0.15, 0.1], m: 2.3, ce: 0.993, col: "#0f766e", ocv: [[0, 1.8], [0.05, 2.3], [0.1, 2.55], [0.3, 2.85], [0.5, 3.05], [0.7, 3.3], [0.9, 3.65], [1, 3.95]] },
  pba: { n: "Хар тугалга-хүчил AGM (2 В эс)", Q: 200, Vmax: 2.4, Vmin: 1.75, R25: 0.0006, Ea: 15000, aq: 0.25, pk: 1.2, cmin: -30, ect: 0, phi: null, m: 12.5, ce: 0.9, col: "#111827", ocv: [[0, 1.95], [0.1, 1.98], [0.3, 2.02], [0.5, 2.06], [0.7, 2.1], [0.9, 2.13], [1, 2.15]] },
};
const CHK = Object.keys(CHEM);
const rT = (c, Tc) => c.R25 * Math.exp(c.Ea / RG * (1 / (Tc + 273.15) - 1 / 298.15));

M.bat = (X) => {
  const P = X.p;
  let dis = null, ref = null, an = -1, sw = null, chg = null, day = null, pk = null, view = "dis", dirty = true, Tcell = 20;
  const g8 = gate(8), HT = pal(X, ["#1e40af", "#38bdf8", "#e2e8f0", "#fbbf24", "#dc2626"]);
  /* ---- 3D: цаг уурын камер (4 эс), циклер, дулаалгатай BESS контейнер (хэрчлэл), халаагч ---- */
  X.add(new T.Mesh(boxG(15.6, 0.05, 6.9), X.mat("#e2e8f0", { r: 0.95 })));
  const ch = X.rbox(3.4, 2.4, 1.8, 0.08, "#cbd5e1", { r: 0.5 }); X.add(ch, -3.6, 0.05, -0.6); X.tag(ch, "Цаг уурын камер −40…+60 °C: эсийг тогтмол температурт сорино (IEC 62660-1)");
  const door = X.box(2.6, 1.6, 0.03, own(X, "#e0f2fe", { op: 0.25, r: 0.05 })); X.add(door, -3.6, 0.5, 0.33); const frost = door.material;
  const shelf = X.box(3.0, 0.05, 1.4, "#64748b", { m: 0.4 }); X.add(shelf, -3.6, 0.6, -0.6);
  const cm = {}, cells = {}; const geoms = { lfp: [0.45, 0.65, 0.2], nmc: [0.5, 0.6, 0.06], nai: [0.32, 0.7, 0.32], pba: [0.55, 0.5, 0.42] };
  CHK.forEach((k, i) => { const [w, h, d] = geoms[k]; cm[k] = own(X, CHEM[k].col, { r: 0.45, m: k === "nmc" ? 0.6 : 0.2 }); const m = k === "nai" ? new T.Mesh(cylG(w / 2, h, 0, 0, 0, 20), cm[k]) : new T.Mesh(boxG(w, h, d), cm[k]); X.add(m, -4.75 + i * 0.75, 0.65, -0.6); cells[k] = m; X.tag(m, CHEM[k].n, () => { X.setParam("chem", k); I.onParam("chem"); }); });
  const ring = new T.Mesh(new T.TorusGeometry(0.36, 0.025, 8, 36), basic(X, "#f59e0b")); ring.rotation.x = Math.PI / 2; X.g.add(ring);
  const cyc = X.device({ w: 1.5, h: 1.0, d: 0.8, screen: { w: 1.2, h: 0.5, y: 0.65, px: 360 }, label: "ЦИКЛЕР" }); X.add(cyc.g, -0.9, 0.05, 0.6); X.tag(cyc.g.children[0], "Батарей циклер: CC/CV, 4 утсан хэмжилт, ±0.05 % нарийвчлал");
  X.wire([-0.9, 0.9, 0.2], [-3.4, 1.4, -0.4], "#dc2626", { sag: 0.3 }); X.wire([-0.8, 0.9, 0.2], [-3.3, 1.3, -0.5], "#111827", { sag: 0.35 });
  const ct = X.box(3.6, 1.8, 1.8, own(X, "#e5e7eb", { op: 0.35 })); X.add(ct, 2.8, 0.05, -0.4); X.tag(ct, "BESS контейнер: 50/100 мм PIR дулаалга, халаагч ба HVAC, BMS", () => I.onAction("day"));
  const insL = X.box(3.7, 1.9, 0.08, own(X, "#fde68a", { op: 0.6 })); X.add(insL, 2.8, 0.0, -1.35);
  const racks = new T.InstancedMesh(boxG(0.4, 1.4, 0.6), own(X, "#1f2937", { r: 0.5 }), 6); racks.frustumCulled = false; for (let i = 0; i < 6; i++) putE(racks, i, 1.3 + i * 0.6, 0.1, -0.5); X.g.add(racks);
  const htr = X.box(0.5, 0.3, 0.1, own(X, "#7f1d1d", { e: "#ff4d1a", ei: 0 })); X.add(htr, 4.2, 0.2, 0.35); X.tag(htr, "Халаагч (PTC): эсийн температурыг тогтоосон түвшинд барина");
  const snow = X.box(5.0, 0.06, 3.0, "#f8fafc", { r: 0.9 }); X.add(snow, 2.8, 0.02, 0.4);
  const B = board(X, 4.4, 2.4, 1.0); X.add(B.g, -0.3, 0.05, -2.8); const scr = B.scr;
  const C = () => CHEM[P.chem] || CHEM.lfp;
  const ocv = (c, s) => interp(c.ocv, clamp(s, 0, 1));
  // Тевенин (R0 + R1‖C1) загвараар тогтмол гүйдлийн ялгаралт, эсийн дулааны тэнцэл (I²R, гадагшлах UA)
  function discharge(c, Ta, cr, heated) {
    const I = cr * c.Q, tau = 60, UA = 0.6 * c.m, mc = 1000 * c.m; let s = 1, T_ = heated ? Math.max(Ta, heated) : Ta, v1 = 0, Ah = 0, t = 0, Eo = 0; const pts = [];
    const qf = (1 - c.aq * Math.max(0, 25 - T_) / 65) * Math.pow(Math.max(1, I / (c.Q / 20)), 1 - c.pk), dt = 3600 * 0.002 / Math.max(0.02, cr);
    for (let k = 0; k < 4000; k++) {
      const R = rT(c, T_), R1 = R * 0.5, V = ocv(c, s) - I * R - v1; if (V <= c.Vmin || s <= 0) break;
      if (k % 4 === 0) pts.push([+(Ah / c.Q * 100).toFixed(2), +V.toFixed(4), +T_.toFixed(2)]);
      v1 += dt * (I * R1 - v1) / tau; const dq = I * dt / 3600; Ah += dq; s -= dq / (c.Q * Math.max(0.05, qf)); Eo += V * dq; t += dt;
      const q = I * I * (R + R1); T_ = heated ? Math.max(T_ + dt * (q - UA * (T_ - Ta)) / mc, heated) : T_ + dt * (q - UA * (T_ - Ta)) / mc;
    }
    return { pts, Ah, cap: Ah / c.Q * 100, E: Eo, Vav: Eo / Math.max(1e-9, Ah), Tend: T_, R: rT(c, Ta) };
  }
  // хүйтэнд цэнэглэх хязгаар: анодын потенциал φ(SOC) − I·R_ct(T) ≥ 0 → I_max (лити хуримтлал/plating)
  function iMax(c, Tc, soc) { if (!c.phi) return 0.2 * Math.exp(-Math.max(0, 25 - Tc) / 40); const ph = interp([[0.1, c.phi[0]], [0.5, c.phi[1]], [0.9, c.phi[2]]], soc), r25 = c.phi[1] / 3; return 0.8 * ph / (r25 * Math.exp(c.ect / RG * (1 / (Tc + 273.15) - 1 / 298.15))); }
  const UAsys = () => (P.ins === "100" ? 21 : 38) * Math.pow(+P.cap / 100, 2 / 3);
  // хоногийн тэнцэл: 1 бүтэн цикл 0.25C, халаалтын стратеги, цэнэглэх боломж
  function dayCalc(k) {
    const c = CHEM[k], Ta = +P.Ta, hs = P.heat === "none" ? 0 : +P.heat, Tc = hs ? Math.max(Ta, hs) : Ta + 2, d = discharge(c, Tc, 0.25, hs || 0), r = rT(c, Tc), I = 0.25 * c.Q, Vo = d.Vav || ocv(c, 0.5);
    const etaV = clamp((Vo) / (Vo + 2 * I * r), 0.5, 1), eta = etaV * c.ce, canC = Tc >= c.cmin && iMax(c, Tc, 0.5) >= 0.05, Eu = +P.cap * d.cap / 100;
    const Ph = hs ? UAsys() * Math.max(0, hs - Ta) : 0, Eh = Ph * 24 / 1000, Eout = canC ? Eu : 0, Ein = canC ? Eu / eta : 0;
    return { k, Tc, cap: d.cap, eta, canC, Eu, Eh, Eout, Ein, net: canC ? (Eout - Eh) / Math.max(1e-9, Ein) : 0, im: iMax(c, Tc, 0.5) };
  }
  function look() {
    const k = P.chem in cells ? P.chem : "lfp", p = cells[k].position; ring.position.set(p.x, 0.66, p.z);
    for (const q of CHK) cm[q].color.copy(X.col(CHEM[q].col)).lerp(HT(clamp((Tcell + 40) / 80, 0, 1)), q === k ? 0.45 : 0.15);
    frost.opacity = clamp(0.25 + Math.max(0, -Tcell) / 60, 0.25, 0.85); frost.color.copy(X.col(Tcell < 0 ? "#f1f5f9" : "#e0f2fe"));
    htr.material.emissiveIntensity = P.heat !== "none" && +P.Ta < +P.heat ? 1.4 : 0; snow.visible = +P.Ta < 0;
  }
  function setChart() {
    X.bars(null);
    if (view === "cap") { X.chartCfg({ x: "Температур, °C", y: "Боломжит багтаамж, % (0.5C)", type: "line", series: CHK.map((k) => ({ n: CHEM[k].n.split(" (")[0], c: CHEM[k].col })), lines: [], xr: [-40, 40], yr: [0, 105] }); if (sw) CHK.forEach((k, i) => X.plotSet(i, sw[k])); return; }
    if (view === "chg") { X.chartCfg({ x: "Эсийн температур, °C", y: "Цэнэглэх дээд гүйдэл, C", type: "line", series: CHK.slice(0, 3).map((k) => ({ n: CHEM[k].n.split(" (")[0], c: CHEM[k].col })), lines: [{ y: 0.05, n: "0.05C", c: "#dc2626" }, { y: 0.5, n: "0.5C", c: "#64748b" }], xr: [-40, 40], yr: [0, 3], logy: false }); if (chg) CHK.slice(0, 3).forEach((k, i) => X.plotSet(i, chg[k])); return; }
    if (view === "peuk") { X.chartCfg({ x: "Ялгаралтын хурд, C", y: "Багтаамж, % (25 °C)", type: "both", series: [{ n: "Хар тугалга-хүчил (k = 1.2)", c: "#111827" }, { n: "LFP (k = 1.03)", c: "#1d4ed8" }], lines: [], xr: [0.05, 2], yr: [0, 105] }); if (pk) { X.plotSet(0, pk.pba); X.plotSet(1, pk.lfp); } return; }
    X.chartCfg({ x: "Ялгарсан багтаамж, % Q_нэр", y: "Эсийн хүчдэл, В", type: "line", series: [{ n: `${P.Ta} °C`, c: "#2563eb" }, { n: "25 °C (лавлах)", c: "#94a3b8" }, { n: "Эсийн T, °C ÷ 10 + Vmin", c: "#dc2626" }], lines: [{ y: C().Vmin, n: "V_min", c: "#7f1d1d" }], xr: [0, 105], yr: null, logy: false });
    if (ref) X.plotSet(1, ref.pts.map((q) => [q[0], q[1]]));
    if (dis) { const k = an >= 0 ? Math.floor(an) : dis.pts.length; X.plotSet(0, dis.pts.slice(0, k).map((q) => [q[0], q[1]])); X.plotSet(2, dis.pts.slice(0, k).map((q) => [q[0], +(C().Vmin + q[2] / 10).toFixed(3)])); }
  }
  function drawBoard() {
    dirty = false; const c = C(), cur = dis && an >= 0 ? dis.pts[Math.min(dis.pts.length - 1, Math.floor(an))] : null;
    scr.set((x, W, H) => {
      txt(x, `${c.n} · T_орчин ${P.Ta} °C · ${P.cr}C`, 22, 30, { px: 25, w: 800, c: "#fde68a", max: W - 44 });
      kv(x, [["R(T) / R(25 °C)", `${nf(rT(c, +P.Ta) * 1000, 2)} / ${nf(c.R25 * 1000, 2)} мОм`, rT(c, +P.Ta) > 4 * c.R25 ? "#fca5a5" : "#e2e8f0"], ["Боломжит багтаамж", dis ? `${nf(dis.cap, 1)} %` : "—", "#fde68a"], ["Дундаж хүчдэл", dis ? `${nf(dis.Vav, 3)} В` : "—"], ["Эсийн эцсийн T", dis ? `${nf(dis.Tend, 1)} °C` : "—"], ["Цэнэглэх I_max (SOC 50 %)", `${nf(iMax(c, +P.Ta, 0.5), 2)} C`, iMax(c, +P.Ta, 0.5) < 0.05 ? "#fca5a5" : "#86efac"]], 22, 76, W / 2 - 40, 40, 21);
      kv(x, day ? CHK.map((k) => { const d = day[k]; return [CHEM[k].n.split(" (")[0], d.canC ? `${nf(d.net * 100, 0)} % · халаалт ${nf(d.Eh, 1)} кВт·ц` : "цэнэглэх боломжгүй", d.canC ? (d.net > 0.7 ? "#86efac" : "#fdba74") : "#fca5a5"]; }) : [["Хоногийн тэнцэл", "тооцоогүй"]], W / 2 + 10, 76, W / 2 - 34, 40, 20);
      if (day) txt(x, `Систем ${P.cap} кВт·ц, UA ${nf(UAsys(), 0)} Вт/K, халаалт ${P.heat === "none" ? "байхгүй" : "+" + P.heat + " °C"}: цэвэр үр ашиг = (E_гарц − E_халаалт)/E_орох`, 22, H - 30, { px: 19, c: "#f8fafc", max: W - 44 });
    });
    cyc.scr?.set(cur ? [`${nf(cur[1], 3)} V  ${nf(+P.cr * c.Q, 0)} A`, `${nf(cur[0], 1)} %  ${nf(cur[2], 1)} C`] : ["CC " + P.cr + "C", "READY"]);
  }
  const rowOf = (lbl, cap, extra) => X.row([C().n.split(" (")[0], lbl, +P.Ta, +P.cr, +nf(rT(C(), +P.Ta) * 1000, 2), cap != null ? +nf(cap, 1) : "—", dis ? +nf(dis.Vav, 3) : "—", +nf(iMax(C(), +P.Ta, +P.soc / 100), 2), extra ?? "—"]);
  const I = {
    title: "Хүйтэн уур амьсгал дахь зай хураагуур: LFP, NMC, Na-ion, хар тугалга-хүчил — багтаамж, дотоод эсэргүүцэл, хүйтэнд цэнэглэх хязгаар ба халаалтын энерги",
    goal: "Цаг уурын камерт эсүүдийг −40…+40 °C-д сорьж <b>дотоод эсэргүүцлийн Аррениусын</b> өсөлт, <b>боломжит багтаамж</b>-ийн бууралтыг Тевениний загвараар хэмжих; хүйтэнд <b>цэнэглэх үеийн лити хуримтлал (plating)</b>-ын хязгаар гүйдлийг тогтоох; хар тугалга-хүчлийн <b>Пеукертийн</b> нөлөөг харьцуулах; дулаалгатай BESS-ийн <b>халаалтын энерги</b>-г оруулж хүйтэнд хадгалалтын хоногийн цэвэр үр ашгийг 4 химиэр харьцуулах.",
    kit: ["Цаг уурын камер −40…+60 °C", "Батарей циклер (CC/CV, 4 утсан), термопар", "Эсүүд: LFP 100 Ач призм, NMC 60 Ач уут, Na-ion 100 Ач цилиндр, AGM 200 Ач", "BESS контейнер, PIR дулаалга, PTC халаагч, BMS"],
    theory: "<p><b>Дотоод эсэргүүцэл:</b> R(T) = R<sub>25</sub>·exp[E<sub>a</sub>/R·(1/T − 1/298)] — электролитийн дамжуулалт, цэнэг шилжилт удааширна (LFP E<sub>a</sub> ≈ 28, NMC 25, Na-ion 22, хар тугалга 15 кДж/моль, сургалтын). <b>Тевенин:</b> V = OCV(SOC) − I·R<sub>0</sub> − v<sub>1</sub>, dv<sub>1</sub>/dt = (I·R<sub>1</sub> − v<sub>1</sub>)/τ; V<sub>min</sub>-д хүрэхэд ялгаралт зогсоно. Эсийн дулааны тэнцэл m·c<sub>p</sub>·dT/dt = I<sup>2</sup>R − UA(T − T<sub>a</sub>) — ялгаралтын өөрийн халаалт хүйтэнд гүйцэтгэлийг сэргээнэ.</p>" +
      "<p><b>Пеукерт:</b> C<sub>I</sub> = C<sub>20</sub>·(I<sub>20</sub>/I)<sup>k−1</sup>, хар тугалга k ≈ 1.2–1.3, Li-ion ≈ 1.03–1.05. <b>Лити хуримтлал:</b> цэнэглэхэд графит анодын потенциал φ<sub>a</sub> = φ<sub>OCV</sub>(SOC) − I·R<sub>ct</sub>(T) &lt; 0 В (Li/Li⁺) болбол металл лити тунана → багтаамж алдагдах, богино холболт. I<sub>max</sub> = 0.8·φ<sub>OCV</sub>/R<sub>ct</sub>(T), R<sub>ct</sub> ∝ exp(E<sub>ct</sub>/RT), E<sub>ct</sub> ≈ 55 кДж/моль; Na-ion хатуу нүүрстөрөгч анод −20 °C хүртэл цэнэглэгдэнэ. Хар тугалга-хүчлийн электролит SOC бага үед −10 °C-д хөлдөж болно.</p>" +
      "<p><b>Хүйтэнд хадгалалтын үр ашиг:</b> η<sub>rt</sub> ≈ V<sub>ял</sub>/(V<sub>ял</sub> + 2IR)·η<sub>кулон</sub>; халаалт P = UA·(T<sub>тог</sub> − T<sub>a</sub>), UA ≈ 38 (50 мм) / 21 (100 мм) Вт/K·(E/100 кВт·ц)<sup>2/3</sup>; хоногийн цэвэр η = (E<sub>гарц</sub> − E<sub>халаалт</sub>)/E<sub>орох</sub>. Стандарт: IEC 62660-1 (багтаамж, R), IEC 62619 (аюулгүй байдал), UN 38.3.</p>",
    safety: "Li-ion эсийг 0 °C-аас хүйтэнд цэнэглэвэл лити хуримтлагдаж дотоод богино холболт, дулааны хөөрөлт (thermal runaway) үүсч болно — BMS-ийн цэнэглэх температурын хоригийг хэзээ ч бүү тойруул. Камерт эсийг эвдэрсэн/хавдсан үед бүү сорь; хийн гадагшлуулалт, гал унтраах (aerosol) систем. Хар тугалга-хүчлийн цэнэглэлтэд H₂ ялгарна — агааржуулалт. Хүйтэн эсийг дулаан өрөөнд оруулахад конденсац үүсэх тул хуурай орчинд аажуу дулаацуул.",
    steps: ["Сонгосон химийн эсийг T_орчин-д ялгаруулж хүчдэл, багтаамжийг 25 °C-тай харьцуулна", "−40…+40 °C-ийн шүүрдэлтээр 4 химийн багтаамжийн муруйг байгуулна", "Хүйтэнд цэнэглэх дээд гүйдлийг (лити хуримтлал) тогтооно", "Халаалттай BESS-ийн хүйтэнд хадгалалтын хоногийн үр ашгийг харьцуулна", "Пеукертийн нөлөөг хар тугалга-хүчил ба LFP-д харьцуулна"],
    params: [
      { k: "chem", n: "Хими", opts: CHK.map((k) => [k, CHEM[k].n]), v: "lfp" },
      { k: "Ta", n: "Орчны (камерын) температур", u: "°C", min: -40, max: 40, step: 1, v: -20 },
      { k: "cr", n: "Ялгаралтын хурд", u: "C", min: 0.05, max: 2, step: 0.05, v: 0.5 },
      { k: "soc", n: "Цэнэглэх үеийн SOC", u: "%", min: 10, max: 90, step: 5, v: 50 },
      { k: "heat", n: "Батарейг халаах", opts: [["none", "Халаалтгүй"], ["5", "+5 °C хүртэл"], ["15", "+15 °C хүртэл"]], v: "none" },
      { k: "ins", n: "Контейнерийн дулаалга", opts: [["50", "PIR 50 мм"], ["100", "PIR 100 мм"]], v: "50" },
      { k: "cap", n: "Системийн багтаамж", u: "кВт·ц", min: 20, max: 1000, step: 10, v: 200 },
    ],
    actions: [{ k: "dis", n: "Ялгаралтын сорил", pri: true, icon: "play" }, { k: "sweep", n: "−40…+40 °C шүүрдэлт", icon: "board" }, { k: "chg", n: "Цэнэглэх хязгаар (plating)", icon: "zap" }, { k: "day", n: "Хүйтэнд хоногийн тэнцэл", icon: "board" }, { k: "peuk", n: "Пеукертийн нөлөө", icon: "shuffle" }],
    chart: { x: "Багтаамж, %", y: "V, В", type: "line", series: [{ n: "T" }, { n: "25 °C" }, { n: "T эс" }] },
    cols: ["Хими", "Тооцоо", "T_орчин, °C", "C-rate", "R, мОм", "Багтаамж, %", "V дундаж, В", "I_max цэнэг, C", "Тэмдэглэл"],
    view: { pos: [-0.4, 5.6, 10.6], target: [-0.8, 1.0, -0.6] },
    reset() { dis = null; ref = null; an = -1; sw = null; chg = null; day = null; pk = null; view = "dis"; Tcell = +P.Ta; look(); setChart(); dirty = true; X.result(null); },
    onParam(k) { if (an >= 0) { an = -1; X.act("dis", { n: "Ялгаралтын сорил", on: false }); } if (["chem", "Ta", "cr"].includes(k)) { dis = null; ref = null; Tcell = +P.Ta; } if (["Ta", "heat", "ins", "cap"].includes(k)) day = null; look(); if (view === "dis") setChart(); dirty = true; },
    onAction(k) {
      const c = C();
      if (k === "dis") { if (an >= 0) { an = -1; X.act("dis", { n: "Ялгаралтын сорил", on: false }); return; } dis = discharge(c, +P.Ta, +P.cr, 0); ref = discharge(c, 25, +P.cr, 0); an = 0; view = "dis"; setChart(); X.act("dis", { n: "Зогсоох", on: true }); }
      else if (k === "sweep") { sw = {}; for (const q of CHK) { sw[q] = []; for (let T_ = -40; T_ <= 40; T_ += 5) sw[q].push([T_, +discharge(CHEM[q], T_, 0.5, 0).cap.toFixed(1)]); } view = "cap"; setChart(); X.step(1);
        const at = (q, T_) => sw[q][(T_ + 40) / 5][1]; X.row([`4 хими`, "Шүүрдэлт 0.5C", "−20 / −30", 0.5, "—", `LFP ${at("lfp", -20)}/${at("lfp", -30)}`, "—", "—", `Na-ion ${at("nai", -20)}/${at("nai", -30)} %`]);
        X.result(`<b>Багтаамж (0.5C) −20 / −30 °C-д:</b> LFP ${at("lfp", -20)} / ${at("lfp", -30)} %, NMC ${at("nmc", -20)} / ${at("nmc", -30)} %, Na-ion ${at("nai", -20)} / ${at("nai", -30)} %, хар тугалга ${at("pba", -20)} / ${at("pba", -30)} %. LFP-ийн хавтгай OCV ба өндөр E<sub>a</sub> хүйтэнд хүчдэлийн нөөцийг хурдан шавхана; Na-ion хүйтэнд хамгийн тогтвортой.`); }
      else if (k === "chg") { chg = {}; for (const q of CHK.slice(0, 3)) { chg[q] = []; for (let T_ = -40; T_ <= 40; T_ += 2.5) chg[q].push([T_, +Math.min(3, iMax(CHEM[q], T_, +P.soc / 100)).toFixed(3)]); } view = "chg"; setChart(); X.step(2); rowOf("Цэнэглэх хязгаар", null, `I_max ${nf(iMax(c, +P.Ta, +P.soc / 100), 2)} C`);
        const t05 = (q) => { const a = chg[q].find((p) => p[1] >= 0.05); return a ? a[0] : NaN; };
        X.result(`<b>Лити хуримтлалын хязгаар (SOC ${P.soc} %):</b> 0.05C-ээс их гүйдлээр цэнэглэж болох хамгийн бага T — LFP ${nf(t05("lfp"), 1)} °C, NMC ${nf(t05("nmc"), 1)} °C, Na-ion ${nf(t05("nai"), 1)} °C. ${c.phi ? `${c.n.split(" (")[0]}: ${P.Ta} °C-д I<sub>max</sub> = ${nf(iMax(c, +P.Ta, +P.soc / 100), 2)} C${+P.Ta < c.cmin ? ` — үйлдвэрлэгчийн хориг (${c.cmin} °C-аас доош цэнэглэхгүй)` : ""}.` : "Хар тугалга-хүчилд plating үгүй, харин хүлээн авах чадвар буурч хүчдэлийн температурын нөхөлт (−3 мВ/°C/эс) шаардлагатай."} SOC өндөр үед анодын потенциал бага тул хязгаар улам чангарна.`); }
      else if (k === "day") { day = {}; for (const q of CHK) day[q] = dayCalc(q); X.step(3); const d = day[P.chem] || day.lfp; rowOf(`Хоног, халаалт ${P.heat}`, d.cap, `цэвэр η ${nf(d.net * 100, 0)} %`);
        X.bars(CHK.map((q) => [CHEM[q].n.split(" (")[0], +nf(day[q].net * 100, 1), CHEM[q].col]));
        X.result(`<b>Хоногийн тэнцэл (${P.Ta} °C, ${P.cap} кВт·ц, ${P.ins} мм, халаалт ${P.heat === "none" ? "байхгүй" : "+" + P.heat + " °C"}):</b> ${CHK.map((q) => `${CHEM[q].n.split(" (")[0]} ${day[q].canC ? nf(day[q].net * 100, 0) + " %" : "цэнэглэх боломжгүй"}`).join("; ")}. Халаалтын зарцуулалт ${nf(day.lfp.Eh, 1)} кВт·ц/өдөр (${nf(UAsys() * Math.max(0, (+P.heat || 0) - +P.Ta), 0)} Вт). ${P.heat === "none" && +P.Ta < 0 ? "Халаалтгүй үед Li-ion 0 °C-аас доош цэнэглэгдэхгүй — алслагдсан сумын станцад халаалт эсвэл Na-ion заавал." : "Дулаалгыг зузаатгах нь халаалтыг ~45 % бууруулна."}`); }
      else if (k === "peuk") { pk = { pba: [], lfp: [] }; for (const cr of [0.05, 0.1, 0.2, 0.33, 0.5, 0.75, 1, 1.5, 2]) { pk.pba.push([cr, +discharge(CHEM.pba, 25, cr, 0).cap.toFixed(1)]); pk.lfp.push([cr, +discharge(CHEM.lfp, 25, cr, 0).cap.toFixed(1)]); } view = "peuk"; setChart(); X.step(4);
        X.result(`<b>Пеукерт (25 °C):</b> хар тугалга-хүчил 0.05C → ${pk.pba[0][1]} %, 1C → ${pk.pba[6][1]} %, 2C → ${pk.pba[8][1]} %; LFP 1C → ${pk.lfp[6][1]} %. Иймд AGM-ийн C<sub>20</sub> багтаамжийг өндөр гүйдэлд ашиглах боломжгүй, хүйтэнд энэ нөлөө улам өснө.`); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (an >= 0 && dis) { const a = Math.floor(an); an += dt * Math.max(8, dis.pts.length / 5);
        if (Math.floor(an) !== a) { const b = Math.min(dis.pts.length, Math.floor(an)); for (let i = a; i < b; i++) { const q = dis.pts[i]; X.plot(0, q[0], q[1]); X.plot(2, q[0], +(C().Vmin + q[2] / 10).toFixed(3)); } const q = dis.pts[Math.max(0, b - 1)]; if (q) { Tcell = q[2]; look(); } dirty = true; }
        if (an >= dis.pts.length) { an = -1; X.act("dis", { n: "Ялгаралтын сорил", on: false }); X.step(0); rowOf("Ялгаралт", dis.cap, `25 °C: ${nf(ref.cap, 1)} %`);
          X.result(`<b>${C().n}, ${P.Ta} °C, ${P.cr}C:</b> R = ${nf(dis.R * 1000, 2)} мОм (25 °C-д ${nf(C().R25 * 1000, 2)}) → ялгарсан багтаамж <b>${nf(dis.cap, 1)} %</b> (25 °C-д ${nf(ref.cap, 1)} %), дундаж хүчдэл ${nf(dis.Vav, 3)} В. Эс ${nf(+P.Ta, 0)} → ${nf(dis.Tend, 1)} °C хүртэл I<sup>2</sup>R-ээр халсан${dis.Tend - +P.Ta > 5 ? " — өөрийн халаалт хүйтэнд гүйцэтгэлийг хэсэгчлэн сэргээнэ" : ""}.`); } }
      if (dirty && g8(dt)) drawBoard();
    },
    read() { const c = C(); return [["R(T)", nf(rT(c, +P.Ta) * 1000, 2), "мОм"], ["Багтаамж", dis ? nf(dis.cap, 1) : "—", "%"], ["I_max цэнэг", nf(iMax(c, +P.Ta, +P.soc / 100), 2), "C"], ["Эсийн T", nf(Tcell, 1), "°C"], ["Хоногийн цэвэр η", day ? nf((day[P.chem] || day.lfp).net * 100, 0) : "—", "%"]]; },
    busy: () => an >= 0,
    snap: () => ({ an, view, sw: !!sw, chg: !!chg, day: !!day, pk: !!pk }),
    load(s) {
      if (!s) return; const a = num(s.an, -1, 4000, -1), v = oneOf(s.view, ["dis", "cap", "chg", "peuk"], view);
      if (a >= 0 && an < 0) { dis = discharge(C(), +P.Ta, +P.cr, 0); ref = discharge(C(), 25, +P.cr, 0); an = Math.min(a, dis.pts.length - 1); X.act("dis", { n: "Зогсоох", on: true }); } else if (a < 0 && an >= 0) { an = -1; X.act("dis", { n: "Ялгаралтын сорил", on: false }); }
      if (s.sw && !sw) { sw = {}; for (const q of CHK) { sw[q] = []; for (let T_ = -40; T_ <= 40; T_ += 5) sw[q].push([T_, +discharge(CHEM[q], T_, 0.5, 0).cap.toFixed(1)]); } }
      if (s.chg && !chg) { chg = {}; for (const q of CHK.slice(0, 3)) { chg[q] = []; for (let T_ = -40; T_ <= 40; T_ += 2.5) chg[q].push([T_, +Math.min(3, iMax(CHEM[q], T_, +P.soc / 100)).toFixed(3)]); } }
      if (s.day && !day) { day = {}; for (const q of CHK) day[q] = dayCalc(q); }
      if (s.pk && !pk) { pk = { pba: [], lfp: [] }; for (const cr of [0.05, 0.1, 0.2, 0.33, 0.5, 0.75, 1, 1.5, 2]) { pk.pba.push([cr, +discharge(CHEM.pba, 25, cr, 0).cap.toFixed(1)]); pk.lfp.push([cr, +discharge(CHEM.lfp, 25, cr, 0).cap.toFixed(1)]); } }
      if (v !== view) { view = v; setChart(); } dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= conv — хувиргуурын топологи: хоёр шатлалт PV, DAB, LCL, инвертерийн ангилал ======================= */
// инвертерийн ангилал (сургалтын утга): η_EU, тохиромжгүй байдлын алдагдал (жигд / хэсэгчилсэн сүүдэр / олон чиглэлт дээвэр), ₮/Вт, бэлэн байдал, солих жил
const INVK = { central: { n: "Төв инвертер", eu: 98.5, mm: [1.5, 5, 8], c: 170, av: 98.5, life: 15, mppt: "1–2" }, string: { n: "Стринг инвертер", eu: 98.2, mm: [0.8, 3, 4], c: 280, av: 99.5, life: 12, mppt: "2–12" }, micro: { n: "Бичил инвертер", eu: 96.5, mm: [0.3, 0.8, 1.0], c: 860, av: 99.7, life: 25, mppt: "модуль бүр" } };
const SHD = [["uni", "Жигд талбай (Говийн станц)"], ["part", "Хэсэгчилсэн сүүдэр (барилга, мод)"], ["roof", "Олон чиглэлт дээвэр"]];

M.conv = (X) => {
  const P = X.p, NP = 28;
  let res = null, view = "pv2", dirty = true, flowT = 0;
  const g8 = gate(8);
  /* ---- 3D: нээлттэй инвертерийн шүүгээ (дроссель, IGBT, DC конденсатор, LCL, трансформатор), DAB (HF трансформатор), батарей, 3 ангиллын инвертер ---- */
  X.add(new T.Mesh(boxG(15.6, 0.05, 6.9), X.mat("#e5e7eb", { r: 0.9 })));
  const cab = X.box(7.6, 2.6, 0.12, "#cbd5e1"); X.add(cab, -1.0, 0.05, -1.3); const flr = X.box(7.6, 0.08, 1.4, "#94a3b8"); X.add(flr, -1.0, 0.05, -0.6);
  const G = { pv2: new T.Group(), dab: new T.Group(), sel: new T.Group() }; Object.values(G).forEach((g) => X.g.add(g));
  const tor = (r, c) => new T.Mesh(new T.TorusGeometry(r, r * 0.38, 12, 28), X.mat(c, { r: 0.5 }));
  const pvIn = X.rbox(0.8, 0.5, 0.5, 0.04, "#1e3a8a"); pvIn.position.set(-4.4, 0.15, -0.6); G.pv2.add(pvIn); X.tag(pvIn, "PV оролт (DC таслуур, SPD)");
  const Lb = tor(0.28, "#b45309"); Lb.position.set(-3.4, 0.6, -0.6); G.pv2.add(Lb); X.tag(Lb, "Boost дроссель L_b (феррит/аморф цөм)");
  const hs = X.box(1.0, 0.2, 0.8, "#9ca3af", { m: 0.7 }); X.add(hs, -2.2, 0.1, -0.6); const mods = imesh(X, boxG(0.3, 0.08, 0.5), X.mat("#0f172a", { r: 0.4 }), 3); for (let i = 0; i < 3; i++) putE(mods, i, -2.55 + i * 0.35, 0.3, -0.6); mods.instanceMatrix.needsUpdate = true; X.tag(hs, "IGBT/SiC модуль, радиатор — гүүр (3 хөл)");
  const caps = imesh(X, cylG(0.12, 0.45, 0, 0, 0, 16), X.mat("#1d4ed8", { r: 0.4 }), 6); for (let i = 0; i < 6; i++) putE(caps, i, -1.25 + (i % 3) * 0.28, 0.1, -0.85 + ((i / 3) | 0) * 0.3); caps.instanceMatrix.needsUpdate = true; X.tag(caps, "DC холбоосын конденсатор (фольга; −40 °C-д электролит конденсаторын ESR огцом өснө)");
  const L1 = tor(0.24, "#b45309"); L1.position.set(-0.1, 0.55, -0.6); const L2 = tor(0.18, "#b45309"); L2.position.set(1.1, 0.5, -0.6); const Cf = X.cyl(0.1, 0.1, 0.35, "#16a34a"); Cf.position.set(0.5, 0.1, -0.3);
  G.pv2.add(L1, L2, Cf); X.tag(L1, "LCL: инвертерийн талын L₁"); X.tag(L2, "LCL: сүлжээний талын L₂"); X.tag(Cf, "LCL: шүүлтүүрийн конденсатор C_f + сааруулах R_d");
  const trf = X.rbox(0.9, 1.0, 0.8, 0.05, "#475569"); trf.position.set(2.2, 0.1, -0.6); G.pv2.add(trf); X.tag(trf, "0.4/10 кВ трансформатор → сүлжээ");
  const hf = new T.Group(); hf.position.set(-0.1, 0.25, -0.6); G.dab.add(hf); const core = X.box(0.7, 0.6, 0.35, "#111827", { r: 0.6 }); hf.add(core); const w1 = X.cyl(0.18, 0.18, 0.3, "#b45309"); w1.position.set(-0.17, 0.15, 0); const w2 = X.cyl(0.18, 0.18, 0.3, "#b45309"); w2.position.set(0.17, 0.15, 0); hf.add(w1, w2); X.tag(core, "Өндөр давтамжийн трансформатор (феррит, n:1) + цуврал индукц L_k");
  const hs2 = X.box(0.9, 0.2, 0.7, "#9ca3af", { m: 0.7 }); hs2.position.set(1.2, 0.1, -0.6); G.dab.add(hs2); X.tag(hs2, "DAB-ийн хоёрдогч гүүр (батарейн тал)");
  const bat = X.rbox(1.2, 1.6, 0.8, 0.05, "#0f766e"); bat.position.set(2.6, 0.05, -0.6); G.dab.add(bat); X.tag(bat, "LFP батарейн стринг (160 эс, 400–584 В) — хүйтэнд хүчдэл буурна");
  [["central", 4.6, 1.6, 1.0], ["string", 5.9, 0.9, 0.35], ["micro", 6.9, 0.35, 0.15]].forEach(([k, x, h, d]) => { const m = X.rbox(d * 2.2 + 0.2, h, d + 0.2, 0.04, k === "central" ? "#334155" : k === "string" ? "#e2e8f0" : "#0f172a"); m.position.set(x, 0.05, 1.4); G.sel.add(m); X.tag(m, INVK[k].n + ` — η_EU ${INVK[k].eu} %, ${INVK[k].c} ₮/Вт (сургалтын)`); });
  const dots = imesh(X, new T.SphereGeometry(0.05, 8, 6), basic(X, "#fde047"), NP);
  const B = board(X, 4.4, 2.4, 0.25); X.add(B.g, 4.9, 0.05, -2.0, -0.25); const scr = B.scr;
  const path = { pv2: [[-4.4, 0.5, -0.4], [-3.4, 0.6, -0.4], [-2.2, 0.45, -0.4], [-1.0, 0.6, -0.4], [-0.1, 0.6, -0.4], [1.1, 0.6, -0.4], [2.2, 0.8, -0.4], [3.0, 1.0, -0.4]], dab: [[-4.0, 0.5, -0.4], [-2.2, 0.45, -0.4], [-1.0, 0.6, -0.4], [-0.1, 0.6, -0.4], [1.2, 0.45, -0.4], [2.6, 0.9, -0.4]] };
  const ZB = (v, p) => v * v / (p * 1000);
  // хоёр шатлалт PV: boost D, L, гүүрийн модуляц m_a, η(ачаалал) ба η_EU
  function pv2() { const Pn = +P.Pn * 1000, Vp = +P.Vpv, Vd = +P.Vdc, fs = +P.fsw * 1e3, Ip = Pn / Vp, D = Math.max(0, 1 - Vp / Vd), L = D > 0 ? Vp * D / (0.2 * Ip * fs) : 0, ma = 400 / (0.612 * Vd);
    const eta = (p) => { const loss = 0.004 + (D > 0 ? 0.006 : 0.003) * p + (D > 0 ? 0.009 : 0.007) * p * p; return p / (p + loss) * 100; };
    const W = [[0.05, 0.03], [0.1, 0.06], [0.2, 0.13], [0.3, 0.1], [0.5, 0.48], [1, 0.2]], eu = W.reduce((a, [p, w]) => a + w * eta(p), 0);
    return { t: "pv2", Pn, Vp, Vd, Ip, D, L, ma, over: ma > 1.155, eta, eu, Vmin1: 400 / (0.612 * 1.155), dIv: Vp * D / (L || 1) / fs }; }
  // DAB (нэг фазын шилжилт): индукцийн гүйдлийн хэсэгчилсэн шугаман долгион → P, I_rms, ZVS (i₀ ≤ 0 анхдагч, i₁ ≥ 0 хоёрдогч)
  function dab(phiD, V2) {
    const V1 = +P.Vdc, n = V1 / 512, Lk = +P.Lk * 1e-6, w = TAU * +P.fsw * 1e3, ph = Math.abs(phiD) * D2R, sg = Math.sign(phiD) || 1, a = V1 + n * V2, b = V1 - n * V2;
    const i0 = -(a * ph + b * (Math.PI - ph)) / (2 * w * Lk), i1 = i0 + a * ph / (w * Lk), Pw = sg * n * V1 * V2 * ph * (Math.PI - ph) / (Math.PI * w * Lk);
    const irms = Math.sqrt((ph * (i0 * i0 + i0 * i1 + i1 * i1) + (Math.PI - ph) * (i1 * i1 - i1 * i0 + i0 * i0)) / (3 * Math.PI));
    const zP = i0 <= 0, zS = i1 >= 0, loss = irms * irms * 0.03 + (zP ? 0 : 1) * 0.0015 * Math.abs(i0) * V1 * w / TAU * 1e-4 + (zS ? 0 : 1) * 0.0015 * Math.abs(i1) * V1 * w / TAU * 1e-4;
    return { V1, V2, n, d: n * V2 / V1, Pw, irms, i0, i1, zP, zS, eta: Math.abs(Pw) > 1 ? Math.abs(Pw) / (Math.abs(Pw) + loss) * 100 : 0, Pmax: n * V1 * V2 / (8 * +P.fsw * 1e3 * Lk) };
  }
  // LCL (Лиссер 2005): C_f = x·C_b, L₁ = V_dc/(6·f_sw·ΔI), L₂ = r·L₁, f_res, R_d = 1/(3·ω_res·C_f)
  function lcl() { const Pn = +P.Pn * 1e3, Zb = ZB(400, +P.Pn), Cb = 1 / (TAU * 50 * Zb), Cf = +P.xC / 100 * Cb, Ipk = Pn / (Math.sqrt(3) * 400) * Math.SQRT2, dI = 0.15 * Ipk, fs = +P.fsw * 1e3, L1 = +P.Vdc / (6 * fs * dI), L2 = +P.rL * L1;
    const wr = Math.sqrt((L1 + L2) / (L1 * L2 * Cf)), fr = wr / TAU, Rd = P.damp ? 1 / (3 * wr * Cf) : 0, ws = TAU * fs, att = 1 / Math.abs(1 - ws * ws * L2 * Cf), Ic = 400 / Math.sqrt(3) * TAU * 50 * Cf, Pd = 3 * Rd * (Ic * Ic + (dI / (2 * Math.sqrt(3))) ** 2 * 0.8);
    const okR = fr > 10 * 50 && fr < 0.5 * fs, ig = dI / (2 * Math.sqrt(3)) * att / (Ipk / Math.SQRT2) * 100;
    const G = (f, R) => { const s = TAU * f, re = -(L1 + L2) * R * Cf * s * s, im = (L1 + L2) * s - L1 * L2 * Cf * s ** 3, nr = 1, ni = s * R * Cf; return 20 * Math.log10(Math.hypot(nr, ni) / Math.max(1e-30, Math.hypot(re, im))); };
    return { t: "lcl", Zb, Cb, Cf, L1, L2, fr, Rd, att, Pd, okR, ig, G, fs }; }
  function selCalc() { const si = { uni: 0, part: 1, roof: 2 }[P.shade] ?? 0, Pk = +P.Pn, Y = 1550, out = {};
    for (const k in INVK) { const q = INVK[k], E = Pk * Y * q.eu / 100 * (1 - q.mm[si] / 100) * q.av / 100, cap = q.c * Pk * 1000 * (1 + (25 > q.life ? 0.7 : 0)), lc = cap / (E * 25 / 1.25); out[k] = { E, cap, lc, mm: q.mm[si] }; } return out; }
  function calc() { res = P.top === "dab" ? Object.assign(dab(+P.phi, +P.V2), { t: "dab" }) : P.top === "lcl" ? lcl() : P.top === "sel" ? { t: "sel", s: selCalc() } : pv2(); dirty = true; }
  function look() { G.pv2.visible = P.top === "pv2" || P.top === "lcl"; G.dab.visible = P.top === "dab"; G.sel.visible = P.top === "sel"; [L1, L2, Cf].forEach((m) => m.scale.setScalar(P.top === "lcl" ? 1.25 : 1)); }
  function setChart() {
    X.bars(null); const t = P.top;
    if (t === "dab") { X.chartCfg({ x: "Фазын шилжилт φ, °", y: "Дамжуулах чадал, кВт", type: "line", series: [{ n: "V₂ = 400 В (хүйтэн, SOC бага)", c: "#2563eb" }, { n: "V₂ = 512 В (нэрлэсэн)", c: "#16a34a" }, { n: "V₂ = 584 В (бүрэн)", c: "#dc2626" }], lines: [{ x: +P.phi, n: "Ажлын φ", c: "#475569" }, { y: 0, n: "", c: "#94a3b8" }], xr: [-90, 90], yr: null });
      [400, 512, 584].forEach((v, i) => { const pts = []; for (let f = -90; f <= 90; f += 5) pts.push([f, +(dab(f, v).Pw / 1000).toFixed(2)]); X.plotSet(i, pts); }); return; }
    if (t === "lcl") { const r = lcl(); X.chartCfg({ x: "lg f (Гц)", y: "|i_g / v_i|, дБ", type: "line", series: [{ n: "Сааруулгагүй", c: "#dc2626" }, { n: P.damp ? `R_d = ${nf(r.Rd, 2)} Ом` : "R_d (унтраасан)", c: "#2563eb" }], lines: [{ x: Math.log10(r.fr), n: "f_res", c: "#7c3aed" }, { x: Math.log10(r.fs), n: "f_sw", c: "#f59e0b" }, { x: Math.log10(500), n: "10·f_g", c: "#94a3b8" }], xr: [1, 5], yr: [-120, 40] });
      const a = [], b = []; for (let lf = 1; lf <= 5.0001; lf += 0.02) { const f = 10 ** lf; a.push([+lf.toFixed(2), +clamp(r.G(f, 1e-4), -120, 60).toFixed(2)]); b.push([+lf.toFixed(2), +clamp(r.G(f, r.Rd || 1e-4), -120, 60).toFixed(2)]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    if (t === "sel") { X.chartCfg({ x: "Ангилал", y: "LCOE-ийн инвертерийн хэсэг, ₮/кВт·ц", type: "line", series: [{ n: "LCOE" }], lines: [], xr: null, yr: null }); const s = selCalc(); X.bars(Object.keys(INVK).map((k) => [INVK[k].n, +nf(s[k].lc, 2), k === "central" ? "#334155" : k === "string" ? "#2563eb" : "#16a34a"])); return; }
    const r = pv2(); X.chartCfg({ x: "Ачаалал, % P_нэр", y: "Үр ашиг η, %", type: "line", series: [{ n: r.D > 0 ? "Хоёр шатлалт (boost идэвхтэй)" : "Boost тойруулсан (V_pv ≥ V_dc)", c: "#2563eb" }], lines: [{ y: r.eu, n: `η_EU ${nf(r.eu, 2)} %`, c: "#16a34a" }], xr: [0, 100], yr: [90, 100] });
    const pts = []; for (let p = 0.03; p <= 1.0001; p += 0.01) pts.push([+(p * 100).toFixed(0), +r.eta(p).toFixed(3)]); X.plotSet(0, pts);
  }
  function drawBoard() {
    dirty = false; const r = res;
    scr.set((x, W, H) => {
      const T_ = { pv2: "Хоёр шатлалт PV хувиргуур", dab: "DAB батарейн хувиргуур", lcl: "LCL шүүлтүүр", sel: "Инвертерийн ангилал" }[P.top] || "";
      txt(x, `${T_} · ${P.Pn} кВт · f_sw ${P.fsw} кГц`, 22, 30, { px: 25, w: 800, c: "#fde68a", max: W - 44 });
      let rows = [];
      if (!r) rows = [["Тооцоо", "—"]];
      else if (r.t === "pv2") rows = [["V_pv → V_dc", `${r.Vp} → ${r.Vd} В`], ["Boost D", r.D > 0 ? nf(r.D, 3) : "тойруулсан"], ["L_b (ΔI = 20 %)", r.D > 0 ? `${nf(r.L * 1e6, 0)} мкГн` : "—"], ["Модуляц m_a", nf(r.ma, 3), r.over ? "#fca5a5" : "#86efac"], ["η_EU", `${nf(r.eu, 2)} %`, "#fde68a"], ["Нэг шатлалтын V_pv,min", `${nf(r.Vmin1, 0)} В`]];
      else if (r.t === "dab") rows = [["n = V₁/512 · d = nV₂/V₁", `${nf(r.n, 3)} · ${nf(r.d, 3)}`], ["φ → P", `${P.phi}° → ${nf(r.Pw / 1000, 1)} кВт`, "#fde68a"], ["P_max (φ = 90°)", `${nf(r.Pmax / 1000, 1)} кВт`], ["I_rms (L_k)", `${nf(r.irms, 1)} А`], ["ZVS анхдагч / хоёрдогч", `${r.zP ? "тийм" : "ҮГҮЙ"} / ${r.zS ? "тийм" : "ҮГҮЙ"}`, r.zP && r.zS ? "#86efac" : "#fca5a5"], ["η (тооцоот)", `${nf(r.eta, 2)} %`]];
      else if (r.t === "lcl") rows = [["Z_b · C_b", `${nf(r.Zb, 3)} Ом · ${nf(r.Cb * 1e6, 0)} мкФ`], ["C_f · L₁ · L₂", `${nf(r.Cf * 1e6, 1)} мкФ · ${nf(r.L1 * 1e3, 3)} · ${nf(r.L2 * 1e3, 3)} мГн`], ["f_res", `${grp(r.fr)} Гц`, r.okR ? "#86efac" : "#fca5a5"], ["f_sw дахь сулрал", `${nf(20 * Math.log10(r.att), 1)} дБ`], ["I_g(f_sw) / I_нэр", `${nf(r.ig, 3)} %`, r.ig < 0.3 ? "#86efac" : "#fca5a5"], ["R_d · алдагдал", P.damp ? `${nf(r.Rd, 2)} Ом · ${nf(r.Pd, 0)} Вт` : "сааруулгагүй"]];
      else rows = Object.keys(INVK).map((k) => [INVK[k].n, `${nf(r.s[k].E / 1000, 1)} МВт·ц · ${nf(r.s[k].lc, 2)} ₮/кВт·ц`, k === Object.keys(INVK).reduce((a, b) => (r.s[b].lc < r.s[a].lc ? b : a)) ? "#86efac" : "#e2e8f0"]);
      kv(x, rows, 22, 78, W - 44, 40, 21);
    });
  }
  const rowOf = (lbl, a, b, c, d) => X.row([{ pv2: "PV 2 шат", dab: "DAB", lcl: "LCL", sel: "Сонголт" }[P.top], lbl, +P.Pn, +P.fsw, a, b, c, d]);
  function report() {
    const r = res; if (!r) return;
    if (r.t === "pv2") { rowOf(`V_pv ${r.Vp} В`, r.D > 0 ? +nf(r.D, 3) : 0, r.D > 0 ? Math.round(r.L * 1e6) : 0, +nf(r.ma, 3), +nf(r.eu, 2)); X.step(0);
      X.result(`<b>Хоёр шатлалт:</b> D = 1 − V<sub>pv</sub>/V<sub>dc</sub> = ${nf(r.D, 3)}, L<sub>b</sub> = V<sub>pv</sub>D/(ΔI·f<sub>sw</sub>) = ${r.D > 0 ? nf(r.L * 1e6, 0) + " мкГн" : "— (boost тойруулсан)"}; гүүр m<sub>a</sub> = ${nf(r.ma, 3)}${r.over ? " — <b>хэт модуляц</b>, V<sub>dc</sub>-г өсгө" : ""}; η<sub>EU</sub> = ${nf(r.eu, 2)} %. Нэг шатлалт инвертер V<sub>pv</sub> ≥ ${nf(r.Vmin1, 0)} В-д л ажиллана: Говийн зуны үд (T<sub>c</sub> 65 °C) V<sub>mp</sub> буурахад хоёр шатлалт MPPT-г хадгална, харин −40 °C-ийн өглөө V<sub>oc</sub> өсөхөд boost тойрогдож алдагдал буурна.`); }
    else if (r.t === "dab") { rowOf(`φ ${P.phi}°, V₂ ${P.V2} В`, +nf(r.d, 3), +nf(r.Pw / 1000, 2), +nf(r.irms, 1), r.zP && r.zS ? "ZVS" : "хатуу сэлгэлт"); X.step(1); if (+P.V2 <= 430 || +P.V2 >= 570) X.step(4);
      X.result(`<b>DAB:</b> P = nV<sub>1</sub>V<sub>2</sub>φ(π − |φ|)/(2π²f<sub>s</sub>L<sub>k</sub>) = <b>${nf(r.Pw / 1000, 1)} кВт</b> (${r.Pw >= 0 ? "DC холбоос → батарей, цэнэглэх" : "батарей → DC холбоос, ялгаруулах"}), I<sub>rms</sub> ${nf(r.irms, 1)} А. Хүчдэлийн харьцаа d = ${nf(r.d, 3)}: ${r.zP && r.zS ? "хоёр гүүр ZVS-тэй" : "<b>ZVS алдагдсан</b> — " + (r.zP ? "" : "анхдагч ") + (r.zS ? "" : "хоёрдогч ") + "гүүр хатуу сэлгэнэ"}. Хүйтэнд LFP стрингийн хүчдэл буурч d &lt; 1 болох тул бага ачаалалд ZVS алдагдана — фазын давхар шилжилт (DPS/TPS) эсвэл n-ийг тохируулна.`); }
    else if (r.t === "lcl") { rowOf(`x = ${P.xC} %, r = ${P.rL}`, Math.round(r.fr), +nf(r.L1 * 1e3, 3), +nf(r.Cf * 1e6, 1), +nf(r.ig, 3)); X.step(2);
      X.result(`<b>LCL (Лиссер):</b> C<sub>f</sub> = ${P.xC} %·C<sub>b</sub> = ${nf(r.Cf * 1e6, 1)} мкФ, L<sub>1</sub> = ${nf(r.L1 * 1e3, 3)} мГн (ΔI = 15 %), L<sub>2</sub> = ${nf(r.L2 * 1e3, 3)} мГн → f<sub>res</sub> = <b>${grp(r.fr)} Гц</b> ${r.okR ? "(10f<sub>g</sub> &lt; f<sub>res</sub> &lt; f<sub>sw</sub>/2 — тохирно)" : "— <b>муж зөрчигдсөн</b> (500 Гц … " + grp(r.fs / 2) + " Гц)"}. f<sub>sw</sub>-д ${nf(-20 * Math.log10(r.att), 1)} дБ сулрал → сүлжээний гармоник ${nf(r.ig, 3)} % ${r.ig < 0.3 ? "≤ 0.3 % (IEEE 1547)" : "&gt; 0.3 % — L₂ эсвэл C_f-г өсгө"}. ${P.damp ? `Идэвхгүй сааруулалт R<sub>d</sub> = ${nf(r.Rd, 2)} Ом, алдагдал ${nf(r.Pd, 0)} Вт (${nf(r.Pd / (+P.Pn * 10), 2)} %).` : "Сааруулгагүй резонансын оргил гүйдлийн давталтыг тогтворгүй болгоно."}`); }
    else { const s = r.s, best = Object.keys(INVK).reduce((a, b) => (s[b].lc < s[a].lc ? b : a)); Object.keys(INVK).forEach((k) => X.row(["Сонголт", INVK[k].n, +P.Pn, "—", +nf(s[k].E / 1000, 1), +nf(s[k].mm, 1), Math.round(s[k].cap / 1e6), +nf(s[k].lc, 2)])); X.step(3);
      X.result(`<b>Инвертерийн сонголт (${P.Pn} кВт, ${SHD.find((q) => q[0] === P.shade)?.[1]}):</b> ${Object.keys(INVK).map((k) => `${INVK[k].n} ${nf(s[k].E / 1000, 1)} МВт·ц/жил, ${nf(s[k].lc, 2)} ₮/кВт·ц`).join("; ")}. Хамгийн бага LCOE — <b>${INVK[best].n}</b>. Том, жигд талбайд төв инвертер, сүүдэртэй/олон чиглэлт дээвэрт стринг эсвэл бичил инвертер; −40 °C-д гадна суурилуулах бичил инвертерийн электролит конденсаторын наслалтыг шалга.`); }
  }
  const I = {
    title: "Эрчим хүчний хувиргуурын топологи: хоёр шатлалт PV, хоёр чиглэлт DAB, LCL шүүлтүүр ба инвертерийн ангиллын сонголт",
    goal: "Хоёр шатлалт PV хувиргуурын <b>boost</b>-ийн D, L ба гүүрийн модуляцыг хэмжээлэх; батарейн <b>DAB</b> хувиргуурын фазын шилжилтээр чадлын урсгал, <b>ZVS муж</b>-ийг (хүйтэнд батарейн хүчдэл буурах) шалгах; <b>LCL шүүлтүүр</b>-ийг Лиссерийн аргаар хэмжээлж резонанс, идэвхгүй сааруулалтыг Боде-гоор баталгаажуулах; <b>стринг / төв / бичил</b> инвертерийг LCOE-оор сонгох.",
    kit: ["Инвертерийн шүүгээ: boost дроссель, IGBT/SiC модуль, DC конденсатор, LCL, трансформатор", "DAB: хоёр бүрэн гүүр, ферритэн HF трансформатор, L_k", "LFP батарейн стринг 400–584 В", "Төв / стринг / бичил инвертерийн жишээ (сургалтын паспорт)"],
    theory: "<p><b>Boost:</b> V<sub>dc</sub> = V<sub>pv</sub>/(1 − D), ΔI<sub>L</sub> = V<sub>pv</sub>D/(L·f<sub>sw</sub>); 3 фазын SPWM: V<sub>ll</sub> = 0.612·m<sub>a</sub>·V<sub>dc</sub>, 3-р гармоник нэмэхэд m<sub>a</sub> ≤ 1.155. η<sub>EU</sub> = 0.03η<sub>5</sub> + 0.06η<sub>10</sub> + 0.13η<sub>20</sub> + 0.10η<sub>30</sub> + 0.48η<sub>50</sub> + 0.20η<sub>100</sub>.</p>" +
      "<p><b>DAB (De Doncker 1991):</b> P = nV<sub>1</sub>V<sub>2</sub>·φ(π − |φ|)/(2π²f<sub>s</sub>L<sub>k</sub>), P<sub>max</sub> = nV<sub>1</sub>V<sub>2</sub>/(8f<sub>s</sub>L<sub>k</sub>) (φ = 90°); φ-ийн тэмдгээр урсгалын чиглэл. L<sub>k</sub>-ийн гүйдлийн хэсэгчилсэн шугаман долгион: i<sub>0</sub> = −[(V<sub>1</sub> + nV<sub>2</sub>)φ + (V<sub>1</sub> − nV<sub>2</sub>)(π − φ)]/(2ωL<sub>k</sub>); ZVS: анхдагч i<sub>0</sub> ≤ 0, хоёрдогч i(φ) ≥ 0; d = nV<sub>2</sub>/V<sub>1</sub> ≠ 1 үед бага ачаалалд ZVS алдагдана.</p>" +
      "<p><b>LCL (Liserre, Blaabjerg, Hansen 2005):</b> Z<sub>b</sub> = V<sup>2</sup>/P, C<sub>b</sub> = 1/(ω<sub>g</sub>Z<sub>b</sub>), C<sub>f</sub> ≤ 5 % C<sub>b</sub>, L<sub>1</sub> = V<sub>dc</sub>/(6f<sub>sw</sub>ΔI), L<sub>2</sub> = rL<sub>1</sub>; ω<sub>res</sub> = √((L<sub>1</sub> + L<sub>2</sub>)/(L<sub>1</sub>L<sub>2</sub>C<sub>f</sub>)), 10f<sub>g</sub> &lt; f<sub>res</sub> &lt; f<sub>sw</sub>/2; i<sub>g</sub>/i<sub>1</sub>(f<sub>sw</sub>) = 1/|1 − ω<sub>sw</sub><sup>2</sup>L<sub>2</sub>C<sub>f</sub>|, R<sub>d</sub> = 1/(3ω<sub>res</sub>C<sub>f</sub>). G(s) = (1 + sR<sub>d</sub>C<sub>f</sub>)/[s<sup>3</sup>L<sub>1</sub>L<sub>2</sub>C<sub>f</sub> + s<sup>2</sup>(L<sub>1</sub> + L<sub>2</sub>)R<sub>d</sub>C<sub>f</sub> + s(L<sub>1</sub> + L<sub>2</sub>)]. Сүлжээний холболт: IEEE 1547, IEC 61727, гармоник ≤ 0.3 % (f &gt; 35-р).</p>",
    safety: "DC холбоосын конденсатор унтраасны дараа хэдэн минут аюултай хүчдэлтэй (&gt; 60 В) — шүүгээг нээхийн өмнө цэнэг алдах хугацааг хүлээж, хэмжиж шалга. PV талыг өдөр унтраах боломжгүй: DC таслуур, гал хамгаалагчийг тасалж, нуман галаас хамгаалах (AFCI). −40 °C-д хүйтэн эхлэл: конденсатор, вентиляторын тос, дэлгэцийг урьдчилан халаана. Батарейн DAB-ийн HF трансформатор 100 °C хүртэл халдаг.",
    steps: ["Хоёр шатлалт PV хувиргуурын boost D, L ба m_a, η_EU-г хэмжээлнэ", "DAB-ийн φ-ээр чадал ба ZVS-ийг шалгана", "LCL шүүлтүүрийг хэмжээлж резонанс ба сааруулалтыг Боде-гоор шалгана", "Стринг, төв, бичил инвертерийг LCOE-оор харьцуулж сонгоно", "Хүйтэнд батарейн хүчдэл буурах (V₂ ≤ 430 В) эсвэл бүрэн (≥ 570 В) үеийн DAB-ийг шалгана"],
    params: [
      { k: "top", n: "Топологи", opts: [["pv2", "Хоёр шатлалт PV (boost + гүүр)"], ["dab", "DAB батарейн хувиргуур"], ["lcl", "LCL шүүлтүүр"], ["sel", "Стринг / төв / бичил сонголт"]], v: "pv2" },
      { k: "Pn", n: "Нэрлэсэн чадал", u: "кВт", min: 5, max: 250, step: 5, v: 100 },
      { k: "Vpv", n: "PV MPP хүчдэл", u: "В", min: 200, max: 1000, step: 10, v: 560 },
      { k: "Vdc", n: "DC холбоосын хүчдэл", u: "В", min: 650, max: 900, step: 10, v: 750 },
      { k: "fsw", n: "Сэлгэлтийн давтамж", u: "кГц", min: 4, max: 100, step: 1, v: 16 },
      { k: "V2", n: "Батарейн хүчдэл V₂", u: "В", min: 380, max: 600, step: 2, v: 512 },
      { k: "phi", n: "DAB фазын шилжилт φ", u: "°", min: -90, max: 90, step: 1, v: 30 },
      { k: "Lk", n: "DAB цуврал индукц L_k", u: "мкГн", min: 10, max: 300, step: 5, v: 60 },
      { k: "xC", n: "C_f / C_b", u: "%", min: 1, max: 10, step: 0.5, v: 5 },
      { k: "rL", n: "L₂ / L₁", min: 0.1, max: 1, step: 0.05, v: 0.3 },
      { k: "damp", n: "Идэвхгүй сааруулалт R_d", bool: true, v: true },
      { k: "shade", n: "Талбайн нөхцөл (сонголт)", opts: SHD, v: "uni" },
    ],
    actions: [{ k: "design", n: "Хэмжээлэх / тооцох", pri: true, icon: "zap" }, { k: "sweep", n: "Шүүрдэлт / Боде", icon: "board" }, { k: "cold", n: "Хүйтний нөхцөл", icon: "shuffle" }],
    chart: { x: "Ачаалал, %", y: "η, %", type: "line", series: [{ n: "η" }] },
    cols: ["Топологи", "Нөхцөл", "P, кВт", "f_sw, кГц", "Үр дүн 1", "Үр дүн 2", "Үр дүн 3", "Үр дүн 4"],
    view: { pos: [0.6, 5.2, 9.8], target: [0.2, 0.9, -0.6] },
    reset() { view = P.top; look(); calc(); setChart(); X.result(null); },
    onParam(k) { if (k === "top") { view = P.top; look(); } calc(); setChart(); },
    onAction(k) {
      if (k === "design") { calc(); report(); }
      else if (k === "sweep") { calc(); setChart(); if (P.top === "pv2") { const pts = [], r0 = +P.Vpv; for (let v = 250; v <= 950; v += 50) { X.p.Vpv = v; const r = pv2(); pts.push([v, r.eu, v >= r.Vmin1]); } X.p.Vpv = r0; calc();
          X.bars(pts.map(([v, e, ok]) => [`${v} В`, +nf(e, 2), ok ? "#2563eb" : "#f59e0b"])); X.step(0); X.result(`<b>V<sub>pv</sub>-ийн шүүрдэлт:</b> boost идэвхтэй үед (V<sub>pv</sub> &lt; ${P.Vdc} В) η<sub>EU</sub> ${nf(pts[0][1], 2)} %, тойрсон үед ${nf(pts[pts.length - 1][1], 2)} %. Шар багана — нэг шатлалт инвертер ажиллах боломжгүй (V<sub>pv</sub> &lt; ${nf(pv2().Vmin1, 0)} В).`); }
        else report(); }
      else if (k === "cold") { if (P.top === "dab") { X.setParam("V2", 420); calc(); setChart(); report(); X.step(4); X.note("LFP стринг −20 °C, SOC 20 %: V₂ ≈ 420 В"); }
        else if (P.top === "pv2") { X.setParam("Vpv", 900); calc(); setChart(); report(); X.note("−40 °C-ийн өглөө: V_mp ≈ 900 В — boost тойрогдоно"); }
        else { calc(); report(); X.note("Хүйтний нөхцөл энэ топологид шууд хамааралгүй — DAB эсвэл PV-г сонго"); } }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); flowT += dt; const pth = P.top === "dab" ? path.dab : path.pv2, show = P.top !== "sel", dir = P.top === "dab" && +P.phi < 0 ? -1 : 1, sp = P.top === "dab" ? Math.abs(+P.phi) / 90 + 0.1 : 0.6;
      for (let i = 0; i < NP; i++) { if (!show) { hide(dots, i); continue; } let u = ((i / NP + flowT * sp * 0.15 * dir) % 1 + 1) % 1, s = u * (pth.length - 1), k = Math.min(pth.length - 2, Math.floor(s)), f = s - k, a = pth[k], b = pth[k + 1]; putE(dots, i, lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)); }
      dots.instanceMatrix.needsUpdate = true; if (dirty && g8(dt)) drawBoard();
    },
    read() { const r = res; if (!r) return []; if (r.t === "pv2") return [["D", nf(r.D, 3)], ["L_b", nf(r.L * 1e6, 0), "мкГн"], ["m_a", nf(r.ma, 3)], ["η_EU", nf(r.eu, 2), "%"]]; if (r.t === "dab") return [["P", nf(r.Pw / 1000, 1), "кВт"], ["I_rms", nf(r.irms, 1), "А"], ["ZVS", r.zP && r.zS ? "тийм" : "үгүй"]]; if (r.t === "lcl") return [["f_res", grp(r.fr), "Гц"], ["L₁", nf(r.L1 * 1e3, 3), "мГн"], ["C_f", nf(r.Cf * 1e6, 1), "мкФ"], ["I_g(f_sw)", nf(r.ig, 3), "%"]]; return [["Ангилал", "3"]]; },
    busy: () => false,
    snap: () => ({ view }),
    load(s) { if (!s) return; const v = oneOf(s.view, ["pv2", "dab", "lcl", "sel"], view); if (v !== view || !res) { view = v; look(); calc(); setChart(); } },
    dispose() {},
  };
  return I;
};

/* ======================= hybrid — сүлжээнд холбогдсон нар–салхи–батарей: 4 улирлын 24 цаг ======================= */
const SEAS = [["win", "Өвөл (I сар)", 0], ["spr", "Хавар (IV сар)", 3], ["sum", "Зун (VII сар)", 6], ["aut", "Намар (X сар)", 9]];
// цагийн тариф (сургалтын утга, ₮/кВт·ц): шөнө 22–06, өдөр 06–17, оргил 17–22; чадлын төлбөр ₮/кВт·сар
const TOU = (h) => h >= 22 || h < 6 ? 120 : h >= 17 ? 330 : 200, DEM = 25000;
const LPROF = { biz: [0.32, 0.3, 0.3, 0.3, 0.32, 0.38, 0.5, 0.72, 0.9, 0.97, 1, 0.98, 0.9, 0.95, 0.98, 0.96, 0.9, 0.82, 0.7, 0.55, 0.45, 0.4, 0.36, 0.34], res: [0.35, 0.3, 0.28, 0.28, 0.3, 0.4, 0.62, 0.8, 0.72, 0.55, 0.5, 0.52, 0.55, 0.5, 0.48, 0.52, 0.62, 0.82, 0.98, 1, 0.92, 0.78, 0.6, 0.45] };

M.hybrid = (X) => {
  const P = X.p, NP = 40;
  let seed = 1, day = null, hr = -1, yr = null, st3 = null, bsw = null, view = "day", dirty = true, flowT = 0, cur = null;
  const g8 = gate(8);
  /* ---- 3D: барилга ба дээврийн PV, жижиг салхин турбин, батарейн шүүгээ, хоёр чиглэлт тоолуур, сүлжээний шон, чадлын урсгал ---- */
  X.add(new T.Mesh(boxG(15.6, 0.05, 6.9), X.mat("#b8b08d", { r: 0.95 })));
  const bld = X.rbox(4.2, 2.0, 2.6, 0.05, "#e7e2d6"); X.add(bld, -2.4, 0.05, -0.8); X.tag(bld, "Хэрэглэгч (ААН/сургууль эсвэл орон сууц): ачааллын профайл улирлаар");
  const win = imesh(X, new T.BoxGeometry(0.4, 0.35, 0.02), own(X, "#93c5fd", { e: "#fde68a", ei: 0 }), 12); for (let i = 0; i < 12; i++) putE(win, i, -3.9 + (i % 6) * 0.6, 0.5 + ((i / 6) | 0) * 0.8, 0.52); win.instanceMatrix.needsUpdate = true;
  const pv = imesh(X, new T.BoxGeometry(0.42, 0.02, 0.68), pvMat(X), 18); for (let i = 0; i < 18; i++) putE(pv, i, -4.1 + (i % 9) * 0.43, 2.25 + 0.17 * ((i / 9) | 0), -0.4 - ((i / 9) | 0) * 0.62, 0.5); pv.instanceMatrix.needsUpdate = true; X.tag(pv, "Дээврийн PV (налуу 30°, өмнө зүг)");
  const wt = turbine(X, 3.2, 1.0); X.add(wt.g, -6.3, 0.05, -1.8, 0.3); X.tag(wt.g.children[0], "Жижиг салхин турбин (30 м тэнхлэг, IEC 61400-2)");
  const bc = X.rbox(1.2, 1.3, 0.8, 0.05, "#0f766e"); X.add(bc, 0.8, 0.05, 0.9); X.tag(bc, "Батарейн шүүгээ (LFP) + PCS, халаалттай");
  const socBar = X.box(0.12, 1.0, 0.05, own(X, "#22c55e", { e: "#16a34a", ei: 0.5 })); X.add(socBar, 1.5, 0.2, 1.33);
  const mtr = X.device({ w: 0.7, h: 0.9, d: 0.3, screen: { w: 0.55, h: 0.3, y: 0.62, px: 260 } }); X.add(mtr.g, 3.0, 0.05, 1.2); X.tag(mtr.g.children[0], "Хоёр чиглэлт ухаалаг тоолуур (импорт/экспорт, 15 мин интервал)");
  const pole = X.cyl(0.05, 0.06, 2.6, "#78716c"); X.add(pole, 5.8, 0.05, 1.4); const xarm = X.box(1.0, 0.06, 0.06, "#78716c"); X.add(xarm, 5.8, 2.5, 1.4); X.tag(pole, "0.4 кВ сүлжээ — тарифын хэмжилт, экспортын үнэ");
  const bus = [0.4, 0.4, -0.1], ends = { pv: [-2.4, 2.2, -0.6], wt: [-6.3, 0.4, -1.7], bat: [0.8, 0.8, 0.9], grid: [5.8, 2.4, 1.4], load: [-0.3, 0.8, -0.5] };
  const dots = imesh(X, new T.SphereGeometry(0.06, 8, 6), basic(X, "#ffffff"), NP * 5); const dcol = { pv: X.col("#facc15"), wt: X.col("#38bdf8"), bat: X.col("#22c55e"), grid: X.col("#f97316"), load: X.col("#e11d48") };
  Object.keys(ends).forEach((k, j) => { for (let i = 0; i < NP; i++) dots.setColorAt(j * NP + i, dcol[k]); }); dots.instanceColor.needsUpdate = true;
  const B = board(X, 4.6, 2.5, 0.25); X.add(B.g, 4.4, 0.05, -2.4, -0.3); const scr = B.scr;
  const S = () => SITES[P.site] || SITES.ub, SE = (k) => SEAS.find((q) => q[0] === k) || SEAS[0];
  // нэг улирлын 24 цаг: PV (Collares-Pereira r_t × R × температур), салхи (30 м, өдрийн хэлбэлзэл), ачаалал, батарей (стратеги), сүлжээ
  function sim(sk, strat, bk) {
    const s = S(), m = SE(sk)[2], r = rng((seed ^ (m * 977)) >>> 0), pz = poa(P.site, m, 30, m === 0 || m === 9 ? 0.5 : 0.2), hrs = []; let rs = 0;
    for (let h = 0; h < 24; h++) { const v = rt(s.lat, NDAY[m], h + 0.5); hrs.push(v); rs += v; }
    const Hd = s.H[m] * clamp(1 + 0.15 * r.g(), 0.5, 1.3), lf = [1.35, 1, 0.85, 1.05][m / 3], cap = bk ?? +P.bkwh, pw = +P.bkw, cold = s.t[m] < 0 ? 0.85 : 1, capE = cap * cold, heatW = s.t[m] < 10 && cap > 0 ? 25 * Math.pow(cap / 100, 2 / 3) * (10 - s.t[m]) / 1000 : 0;
    const v10 = s.v[m], vh = v10 * Math.pow(3, 0.16), hcap = 0.98, ev = []; let soc = 0.5 * capE, e = 0, out = [], A = null;
    for (let h = 0; h < 24; h++) { e = 0.75 * e + 0.5 * r.g(); ev.push(e); }
    // 2 удаа гүйлгэнэ: 1-р өдөр SOC-ийг тогтворжуулж (үечилсэн горим), 2-р өдрийг тооцоонд авна
    for (let k = 0; k < 48; k++) { const h = k % 24; if (h === 0) { out = []; A = { L: 0, pv: 0, wt: 0, imp: 0, exp: 0, ch: 0, dis: 0, pk: 0, cost: 0, cost0: 0, pk0: 0, heat: heatW * 24 }; }
      const G = Hd * pz.R * hrs[h] / (rs || 1) * 1000, Tc = s.t[m] + 4 * Math.cos((h - 14.5) / 24 * TAU) + 25 * G / 800, ppv = +P.pv * G / 1000 * (1 - 0.0035 * (Tc - 25)) * 0.86;
      const v = Math.max(0, vh * (1 + (m === 3 || m === 6 ? 0.25 : 0.1) * Math.sin((h - 9) / 24 * TAU)) + 1.6 * ev[h]), pwt = +P.wt * pcurve(v, 1, 3, 11, 25);
      const L = +P.Lpk * LPROF[P.lt === "res" ? "res" : "biz"][h] * lf + heatW, net = L - ppv - pwt; let pb = 0;
      if (cap > 0 && pw > 0) {
        if (strat === "self") pb = net > 0 ? Math.min(net, pw, soc * hcap) : -Math.min(-net, pw, (capE - soc) / hcap);
        else if (strat === "peak") { if (net > +P.plim) pb = Math.min(net - +P.plim, pw, soc * hcap); else if (net < 0) pb = -Math.min(-net, pw, (capE - soc) / hcap); else if (h >= 0 && h < 6) pb = -Math.min(pw * 0.5, (capE - soc) / hcap, Math.max(0, +P.plim - net)); }
        else { if (h >= 17 && h < 22) pb = Math.min(Math.max(0, net), pw, soc * hcap); else if (net < 0) pb = -Math.min(-net, pw, (capE - soc) / hcap); else if (h >= 22 || h < 6) pb = -Math.min(pw * 0.6, (capE - soc) / hcap); }
      }
      soc = clamp(soc - (pb > 0 ? pb / hcap : pb * hcap), 0, capE);
      const g = net - pb, imp = Math.max(0, g), ex = Math.max(0, -g);
      A.L += L; A.pv += ppv; A.wt += pwt; A.imp += imp; A.exp += ex; if (pb < 0) A.ch -= pb; else A.dis += pb; A.pk = Math.max(A.pk, imp); A.pk0 = Math.max(A.pk0, Math.max(0, L));
      A.cost += imp * TOU(h) - ex * +P.fit; A.cost0 += L * TOU(h);
      out.push({ h, L, ppv, pwt, pb, g, soc: capE > 0 ? soc / capE : 0, v });
    }
    const RE = A.pv + A.wt; A.SCR = RE > 0 ? (RE - A.exp) / RE : 0; A.SSR = A.L > 0 ? (A.L - A.imp) / A.L : 0; A.costD = A.cost + A.pk * DEM / 30; A.cost0D = A.cost0 + A.pk0 * DEM / 30;
    return { sk, m, out, A };
  }
  function year(strat, bk) { const ds = SEAS.map(([k]) => sim(k, strat, bk)), f = 365 / 4, Y = { L: 0, RE: 0, imp: 0, exp: 0, cost: 0, cost0: 0 }; for (const d of ds) { Y.L += d.A.L * f; Y.RE += (d.A.pv + d.A.wt) * f; Y.imp += d.A.imp * f; Y.exp += d.A.exp * f; Y.cost += d.A.costD * f; Y.cost0 += d.A.cost0D * f; }
    Y.SCR = Y.RE > 0 ? (Y.RE - Y.exp) / Y.RE : 0; Y.SSR = (Y.L - Y.imp) / Y.L; Y.save = Y.cost0 - Y.cost; Y.capex = +P.pv * 2.1e6 + +P.wt * 1.0e7 + (bk ?? +P.bkwh) * 1.0e6; Y.pb = Y.capex / Math.max(1, Y.save); return { ds, Y }; }
  function setChart() {
    X.bars(null);
    if (view === "bsw") { X.chartCfg({ x: "Батарейн багтаамж, кВт·ц", y: "%, жил", type: "both", series: [{ n: "SSR, %", c: "#16a34a" }, { n: "SCR, %", c: "#2563eb" }, { n: "Эргэн төлөгдөх, жил × 5", c: "#dc2626" }], lines: [], xr: null, yr: [0, 100] }); if (bsw) { X.plotSet(0, bsw.map((q) => [q.b, +(q.Y.SSR * 100).toFixed(1)])); X.plotSet(1, bsw.map((q) => [q.b, +(q.Y.SCR * 100).toFixed(1)])); X.plotSet(2, bsw.map((q) => [q.b, +Math.min(100, q.Y.pb * 5).toFixed(1)])); } return; }
    X.chartCfg({ x: "Цаг", y: "кВт (батарей: + ялгаралт; сүлжээ: + импорт)", type: "line", series: [{ n: "Ачаалал", c: "#e11d48" }, { n: "PV", c: "#ca8a04" }, { n: "Салхи", c: "#0284c7" }, { n: "Батарей", c: "#16a34a" }, { n: "Сүлжээ", c: "#ea580c" }, { n: "SOC, % ÷ 100 × P_оргил", c: "#7c3aed" }], lines: P.strat === "peak" ? [{ y: +P.plim, n: "Оргил тайрах босго", c: "#475569" }] : [], xr: [0, 23], yr: null });
    if (day) { const k = hr >= 0 ? Math.floor(hr) : 24, o = day.out.slice(0, k); X.plotSet(0, o.map((q) => [q.h, +q.L.toFixed(1)])); X.plotSet(1, o.map((q) => [q.h, +q.ppv.toFixed(1)])); X.plotSet(2, o.map((q) => [q.h, +q.pwt.toFixed(1)])); X.plotSet(3, o.map((q) => [q.h, +q.pb.toFixed(1)])); X.plotSet(4, o.map((q) => [q.h, +q.g.toFixed(1)])); X.plotSet(5, o.map((q) => [q.h, +(q.soc * +P.Lpk).toFixed(1)])); }
  }
  function drawBoard() {
    dirty = false; const d = day, o = cur;
    scr.set((x, W, H) => {
      txt(x, `Нар–салхи–батарей · ${S().n} · ${SE(P.season)[1]} · ${{ self: "өөрийн хэрэглээ", peak: "оргил тайрах", tou: "TOU арбитраж" }[P.strat] || ""}`, 22, 30, { px: 24, w: 800, c: "#fde68a", max: W - 44 });
      kv(x, o ? [["Цаг", `${o.h}:00 · тариф ${TOU(o.h)} ₮`], ["Ачаалал", `${nf(o.L, 1)} кВт`], ["PV / салхи", `${nf(o.ppv, 1)} / ${nf(o.pwt, 1)} кВт`], ["Батарей", `${o.pb >= 0 ? "ялгаралт" : "цэнэг"} ${nf(Math.abs(o.pb), 1)} кВт · SOC ${nf(o.soc * 100, 0)} %`], ["Сүлжээ", `${o.g >= 0 ? "импорт" : "экспорт"} ${nf(Math.abs(o.g), 1)} кВт`, o.g >= 0 ? "#fdba74" : "#86efac"]] : [["24 цагийг", "гүйлгэнэ үү"]], 22, 76, W / 2 - 40, 40, 21);
      kv(x, d ? [["Өөрийн хэрэглээ SCR", `${nf(d.A.SCR * 100, 1)} %`], ["Өөрийгөө хангах SSR", `${nf(d.A.SSR * 100, 1)} %`, "#86efac"], ["Импорт / экспорт", `${grp(d.A.imp)} / ${grp(d.A.exp)} кВт·ц`], ["Оргил импорт", `${nf(d.A.pk, 0)} кВт (систем.гүй ${nf(d.A.pk0, 0)})`], ["Өдрийн зардал", `${mnt(d.A.costD)} (${mnt(d.A.cost0D)})`, "#fde68a"]] : [["Өдөр", "тооцоогүй"]], W / 2 + 10, 76, W / 2 - 34, 40, 21);
      if (yr) txt(x, `Жил: SSR ${nf(yr.Y.SSR * 100, 0)} %, SCR ${nf(yr.Y.SCR * 100, 0)} %, хэмнэлт ${mnt(yr.Y.save)}, CAPEX ${mnt(yr.Y.capex)} → эргэн төлөгдөх ${nf(yr.Y.pb, 1)} жил`, 22, H - 30, { px: 19, c: "#f8fafc", max: W - 44 });
    });
    mtr.scr?.set(o ? [`${o.g >= 0 ? "IMP" : "EXP"} ${nf(Math.abs(o.g), 0)} kW`, `${o.h}:00`] : ["kWh", "--"]);
  }
  function look(o) {
    cur = o; socBar.scale.y = Math.max(0.02, o ? o.soc : 0.5); win.material.emissiveIntensity = o && (o.h < 8 || o.h >= 18) ? 0.8 : 0;
  }
  const rowOf = (d, lbl) => X.row([S().n, lbl, { self: "Өөрийн хэрэглээ", peak: "Оргил тайрах", tou: "TOU" }[P.strat], Math.round(d.A.L), Math.round(d.A.pv + d.A.wt), Math.round(d.A.imp), Math.round(d.A.exp), +nf(d.A.SCR * 100, 1), +nf(d.A.SSR * 100, 1), Math.round(d.A.pk), Math.round(d.A.costD / 1000)]);
  const I = {
    title: "Сүлжээнд холбогдсон нар–салхи–батарейн систем: Монголын 4 улирлын 24 цаг, өөрийн хэрэглээ, TOU тариф ба батарейн стратеги",
    goal: "Улаанбаатар/Говийн <b>4 улирлын төлөөлөх өдөр</b>-ийг 24 цагаар загварчилж PV, салхи, батарей, сүлжээний <b>чадлын тэнцэл</b>-ийг ажиглах; <b>өөрийн хэрэглээний хувь (SCR)</b>, <b>өөрийгөө хангах хувь (SSR)</b>, импорт/экспорт, оргил импортыг тооцох; батарейн <b>стратеги (өөрийн хэрэглээ ↔ оргил тайрах ↔ TOU)</b>-г шатлалт тариф ба чадлын төлбөрөөр харьцуулах; батарейн хэмжээг эргэн төлөгдөх хугацаагаар сонгох.",
    kit: ["Дээврийн PV, жижиг салхин турбин (30 м)", "LFP батарей + PCS, халаалттай шүүгээ", "Хоёр чиглэлт ухаалаг тоолуур, 0.4 кВ сүлжээ", "Цагийн шатлалт тариф (шөнө / өдөр / оргил), чадлын төлбөр (сургалтын утга)"],
    theory: "<p><b>Цагийн тэнцэл:</b> P<sub>сүлжээ</sub> = P<sub>ачаалал</sub> − P<sub>PV</sub> − P<sub>салхи</sub> − P<sub>батарей</sub> (+ импорт, − экспорт); SOC<sub>t+1</sub> = SOC<sub>t</sub> − P<sub>ял</sub>/η + P<sub>цэн</sub>·η, η = 0.98 (нэг чиглэл). PV: P = P<sub>p</sub>·G/1000·[1 + γ(T<sub>c</sub> − 25)]·0.86, G — Collares-Pereira r<sub>t</sub>, налуу 30°; салхи v<sub>30</sub> = v<sub>10</sub>·3<sup>0.16</sup> + өдрийн хэлбэлзэл.</p>" +
      "<p><b>Үзүүлэлт:</b> SCR = (E<sub>сэрг</sub> − E<sub>экспорт</sub>)/E<sub>сэрг</sub>, SSR = (E<sub>ачаалал</sub> − E<sub>импорт</sub>)/E<sub>ачаалал</sub>. <b>Зардал:</b> Σ E<sub>имп</sub>·тариф(t) − Σ E<sub>эксп</sub>·үнэ + P<sub>оргил</sub>·чадлын төлбөр. Тариф (сургалтын): шөнө 120, өдөр 200, оргил (17–22) 330 ₮/кВт·ц; экспорт 100 ₮/кВт·ц; чадлын төлбөр 25 000 ₮/кВт·сар.</p>" +
      "<p><b>Стратеги:</b> өөрийн хэрэглээ — илүүдлээр цэнэглэж дутагдалд ялгаруулна; оргил тайрах — сүлжээний импортыг босгоос дээш гаргахгүй, шөнө сүлжээнээс цэнэглэнэ; TOU — шөнө хямдаар цэнэглэж 17–22 цагийн оргилд ялгаруулна. <b>Өвөл:</b> батарейн боломжит багтаамж ×0.85 ба шүүгээний халаалт UA·(10 − T<sub>a</sub>) ачаалалд нэмэгдэнэ, PV-ийн гарц цацраг багаас буурах боловч хүйтэнд γ-ийн ашигтай.</p>",
    safety: "Сүлжээнд холбогдсон систем арлын горимоос хамгаалалттай (IEC 62116) инвертертэй байх ёстой — сүлжээ тасрахад шугамд хүчдэл буцааж өгөхгүй. Тоолуур, батарейн шүүгээнд ажиллахдаа AC ба DC талыг хоёуланг нь тасалж, хүчдэлгүйг шалга. Батарейн шүүгээнд утаа мэдрэгч, гал унтраах систем; салхин турбины цамхагт LOTO-гүйгээр бүү авир.",
    steps: ["Улирлын төлөөлөх өдрийг 24 цаг гүйлгэж чадлын тэнцлийг ажиглана", "4 улирлын SCR, SSR, импорт/экспортыг тооцож жилд нэгтгэнэ", "Батарейн 3 стратегийг жилийн зардлаар харьцуулна", "Батарейн багтаамжийг шүүрдэж SSR ба эргэн төлөгдөх хугацааг тогтооно", "Өвлийн өдрийг гүйлгэж хүйтний нөлөөг (халаалт, PV, ачаалал) дүгнэнэ"],
    params: [
      { k: "site", n: "Байршил", opts: SITE_OPTS, v: "ub" },
      { k: "lt", n: "Хэрэглэгч", opts: [["biz", "ААН / сургууль (өдрийн)"], ["res", "Орон сууц (өглөө, оройн оргил)"]], v: "biz" },
      { k: "Lpk", n: "Ачааллын оргил", u: "кВт", min: 20, max: 500, step: 5, v: 60 },
      { k: "pv", n: "PV чадал", u: "кВтп", min: 0, max: 500, step: 5, v: 200 },
      { k: "wt", n: "Салхин турбин", u: "кВт", min: 0, max: 200, step: 5, v: 30 },
      { k: "bkwh", n: "Батарейн багтаамж", u: "кВт·ц", min: 0, max: 1000, step: 10, v: 200 },
      { k: "bkw", n: "Батарейн чадал", u: "кВт", min: 0, max: 500, step: 5, v: 60 },
      { k: "strat", n: "Батарейн стратеги", opts: [["self", "Өөрийн хэрэглээ"], ["peak", "Оргил тайрах"], ["tou", "TOU арбитраж"]], v: "self" },
      { k: "plim", n: "Оргил тайрах босго", u: "кВт", min: 10, max: 500, step: 5, v: 40 },
      { k: "fit", n: "Экспортын үнэ", u: "₮/кВт·ц", min: 0, max: 300, step: 5, v: 100 },
      { k: "season", n: "Улирал", opts: SEAS.map((q) => [q[0], q[1]]), v: "win" },
    ],
    actions: [{ k: "run", n: "24 цаг гүйлгэх", pri: true, icon: "play" }, { k: "year", n: "4 улирал → жил", icon: "board" }, { k: "strat", n: "Стратеги харьцуулах", icon: "shuffle" }, { k: "bsw", n: "Батарейн хэмжээ шүүрдэх", icon: "zap" }, { k: "new", n: "Шинэ цаг агаар (seed)", icon: "shuffle" }],
    chart: { x: "Цаг", y: "кВт", type: "line", series: [{ n: "Ачаалал" }, { n: "PV" }, { n: "Салхи" }, { n: "Батарей" }, { n: "Сүлжээ" }, { n: "SOC" }] },
    cols: ["Байршил", "Хугацаа", "Стратеги", "Ачаалал, кВт·ц", "Сэргээгдэх, кВт·ц", "Импорт, кВт·ц", "Экспорт, кВт·ц", "SCR, %", "SSR, %", "Оргил, кВт", "Зардал, мянган ₮"],
    view: { pos: [0.8, 8.4, 14.6], target: [0.6, 1.0, -0.8] },
    reset() { seed = newSeed(); day = sim(P.season, P.strat); hr = -1; yr = null; st3 = null; bsw = null; view = "day"; look(null); setChart(); dirty = true; X.result(null); },
    onParam(k) { day = sim(P.season, P.strat); yr = null; if (k !== "season" && k !== "strat") bsw = null; if (hr >= 0) { hr = -1; X.act("run", { n: "24 цаг гүйлгэх", on: false }); } if (view === "day") setChart(); dirty = true; },
    onAction(k) {
      if (k === "run") { if (hr >= 0) { hr = -1; X.act("run", { n: "24 цаг гүйлгэх", on: false }); return; } day = sim(P.season, P.strat); hr = 0; view = "day"; setChart(); X.act("run", { n: "Зогсоох", on: true }); }
      else if (k === "year") { yr = year(P.strat); yr.ds.forEach((d) => rowOf(d, SE(d.sk)[1])); X.step(1); const w = yr.ds[0].A, sm = yr.ds[2].A;
        X.bars(yr.ds.map((d) => [SE(d.sk)[1].split(" (")[0] + " SSR", +nf(d.A.SSR * 100, 1), "#16a34a"]).concat(yr.ds.map((d) => [SE(d.sk)[1].split(" (")[0] + " SCR", +nf(d.A.SCR * 100, 1), "#2563eb"])));
        X.result(`<b>Жил (4 улирал × 91 өдөр):</b> ачаалал ${grp(yr.Y.L / 1000)} МВт·ц, сэргээгдэх ${grp(yr.Y.RE / 1000)} МВт·ц; <b>SSR ${nf(yr.Y.SSR * 100, 1)} %, SCR ${nf(yr.Y.SCR * 100, 1)} %</b>; импорт ${grp(yr.Y.imp / 1000)}, экспорт ${grp(yr.Y.exp / 1000)} МВт·ц. Өвөл SSR ${nf(w.SSR * 100, 0)} % ↔ зун ${nf(sm.SSR * 100, 0)} % — өвлийн ачаалал ×1.35, хэвтээ цацраг ${nf(S().H[6] / S().H[0], 1)} дахин бага (PV-ийн налуу, цасны альбедо зөрүүг багасгана). Жилийн хэмнэлт ${mnt(yr.Y.save)}, эргэн төлөгдөх ${nf(yr.Y.pb, 1)} жил.`); }
      else if (k === "strat") { const s0 = P.strat; st3 = {}; for (const s of ["self", "peak", "tou"]) { X.p.strat = s; st3[s] = year(s); } X.p.strat = s0; X.step(2);
        for (const s of ["self", "peak", "tou"]) X.row([S().n, "Жил", { self: "Өөрийн хэрэглээ", peak: "Оргил тайрах", tou: "TOU" }[s], Math.round(st3[s].Y.L), Math.round(st3[s].Y.RE), Math.round(st3[s].Y.imp), Math.round(st3[s].Y.exp), +nf(st3[s].Y.SCR * 100, 1), +nf(st3[s].Y.SSR * 100, 1), Math.round(Math.max(...st3[s].ds.map((d) => d.A.pk))), Math.round(st3[s].Y.cost / 1000)]);
        X.bars(["self", "peak", "tou"].map((s, i) => [{ self: "Өөрийн хэрэглээ", peak: "Оргил тайрах", tou: "TOU" }[s], +nf(st3[s].Y.save / 1e6, 1), ["#16a34a", "#2563eb", "#f59e0b"][i]]));
        const b = ["self", "peak", "tou"].reduce((a, c) => (st3[c].Y.save > st3[a].Y.save ? c : a)); const pkOf = (q) => Math.max(...st3[q].ds.map((d) => d.A.pk));
        X.result(`<b>Стратеги (жилийн хэмнэлт, сая ₮):</b> өөрийн хэрэглээ ${nf(st3.self.Y.save / 1e6, 1)}, оргил тайрах ${nf(st3.peak.Y.save / 1e6, 1)}, TOU ${nf(st3.tou.Y.save / 1e6, 1)}. Хамгийн ашигтай — <b>${{ self: "өөрийн хэрэглээ", peak: "оргил тайрах", tou: "TOU арбитраж" }[b]}</b>. Оргил импорт: өөрийн хэрэглээ ${nf(pkOf("self"), 0)}, оргил тайрах ${nf(pkOf("peak"), 0)}, TOU ${nf(pkOf("tou"), 0)} кВт. ${b === "peak" ? "Чадлын төлбөрийн хэмнэлт шөнийн цэнэгийн зардлаас давав." : b === "tou" ? "Шөнө/оргилын тарифын зөрүү (120 ↔ 330 ₮/кВт·ц) батарейн алдагдал ба PV экспортын алдагдлаас давав." : "Шөнө сүлжээнээс цэнэглэх стратегиуд өдрийн PV илүүдлийг экспорт руу (" + nf(+P.fit, 0) + " ₮/кВт·ц) түлхэж хэмнэлтийг бууруулав."}`); }
      else if (k === "bsw") { bsw = []; for (const b of [0, 50, 100, 200, 300, 400, 600, 800, 1000]) bsw.push({ b, Y: year(P.strat, b).Y }); view = "bsw"; setChart(); X.step(3); const best = bsw.slice(1).reduce((a, c) => (c.Y.pb < a.Y.pb ? c : a));
        X.result(`<b>Батарейн шүүрдэлт (${{ self: "өөрийн хэрэглээ", peak: "оргил тайрах", tou: "TOU" }[P.strat]}):</b> батарейгүй SSR ${nf(bsw[0].Y.SSR * 100, 1)} % → 1000 кВт·ц-д ${nf(bsw[bsw.length - 1].Y.SSR * 100, 1)} %. Эргэн төлөгдөх хугацаа хамгийн богино нь ≈ <b>${best.b} кВт·ц</b> (${nf(best.Y.pb, 1)} жил); түүнээс их батарей өвөл бүрэн цэнэглэгдэхгүй, зун ханана.`); }
      else if (k === "new") { seed = newSeed(); day = sim(P.season, P.strat); yr = null; st3 = null; bsw = null; hr = -1; X.act("run", { n: "24 цаг гүйлгэх", on: false }); setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); flowT += dt; wt.rot.rotation.z -= dt * (cur ? 0.6 + cur.v * 0.5 : 2);
      if (hr >= 0 && day) { const a = Math.floor(hr); hr += dt * 1.5; const b = Math.floor(hr);
        if (b !== a && a < 24) { const o = day.out[a]; look(o); X.plot(0, o.h, +o.L.toFixed(1)); X.plot(1, o.h, +o.ppv.toFixed(1)); X.plot(2, o.h, +o.pwt.toFixed(1)); X.plot(3, o.h, +o.pb.toFixed(1)); X.plot(4, o.h, +o.g.toFixed(1)); X.plot(5, o.h, +(o.soc * +P.Lpk).toFixed(1)); dirty = true; }
        if (hr >= 24) { hr = -1; X.act("run", { n: "24 цаг гүйлгэх", on: false }); X.step(0); if (P.season === "win") X.step(4); rowOf(day, SE(P.season)[1]);
          X.result(`<b>${SE(P.season)[1]}, ${S().n}:</b> ачаалал ${grp(day.A.L)} кВт·ц${day.A.heat > 0 ? ` (батарейн халаалт ${nf(day.A.heat, 0)} кВт·ц)` : ""}, PV ${grp(day.A.pv)} + салхи ${grp(day.A.wt)} кВт·ц; импорт ${grp(day.A.imp)}, экспорт ${grp(day.A.exp)} кВт·ц → SCR ${nf(day.A.SCR * 100, 1)} %, SSR ${nf(day.A.SSR * 100, 1)} %. Оргил импорт ${nf(day.A.pk, 0)} кВт (системгүй ${nf(day.A.pk0, 0)}), өдрийн зардал ${mnt(day.A.costD)} ↔ ${mnt(day.A.cost0D)}.`); } }
      const o = cur || (day && day.out[12]); if (o) { const fl = { pv: o.ppv, wt: o.pwt, bat: o.pb, grid: o.g, load: -o.L }; let j = 0;
        for (const kk of ["pv", "wt", "bat", "grid", "load"]) { const p = fl[kk], n = Math.min(NP, Math.round(Math.abs(p) / Math.max(1, +P.Lpk) * NP)), a = ends[kk];
          for (let i = 0; i < NP; i++) { const id = j * NP + i; if (i >= n) { hide(dots, id); continue; } let u = ((i / Math.max(1, n) + flowT * 0.35) % 1); if (p < 0) u = 1 - u; putE(dots, id, lerp(a[0], bus[0], u), lerp(a[1], bus[1], u) + Math.sin(u * Math.PI) * 0.4, lerp(a[2], bus[2], u)); } j++; }
        dots.instanceMatrix.needsUpdate = true; }
      if (dirty && g8(dt)) drawBoard();
    },
    read() { const d = day; return d ? [["SCR (өдөр)", nf(d.A.SCR * 100, 1), "%"], ["SSR (өдөр)", nf(d.A.SSR * 100, 1), "%"], ["Оргил импорт", nf(d.A.pk, 0), "кВт"], ["Жилийн хэмнэлт", yr ? mnt(yr.Y.save) : "—"], ["Эргэн төлөгдөх", yr ? nf(yr.Y.pb, 1) : "—", "жил"]] : []; },
    busy: () => hr >= 0,
    snap: () => ({ seed, hr, view, yr: !!yr }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, h = num(s.hr, -1, 24, -1), v = oneOf(s.view, ["day", "bsw"], view);
      if (ns !== seed) { seed = ns; day = sim(P.season, P.strat); yr = null; }
      if (h >= 0 && hr < 0) { day = sim(P.season, P.strat); hr = h; X.act("run", { n: "Зогсоох", on: true }); } else if (h < 0 && hr >= 0) { hr = -1; X.act("run", { n: "24 цаг гүйлгэх", on: false }); }
      if (s.yr && !yr) yr = year(P.strat); if (v !== view) { view = v; setChart(); } dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= micro — алслагдсан сумын бие даасан эрчим хүчний систем ======================= */
const SCHP = [0.4, 0.4, 0.4, 0.4, 0.4, 0.45, 0.6, 0.85, 1, 1, 0.95, 0.9, 0.85, 0.95, 0.95, 0.9, 0.75, 0.6, 0.55, 0.6, 0.6, 0.55, 0.45, 0.4];
const HOSP = [0.6, 0.58, 0.56, 0.56, 0.58, 0.62, 0.7, 0.85, 0.95, 1, 1, 0.98, 0.95, 0.97, 0.97, 0.94, 0.88, 0.8, 0.78, 0.76, 0.72, 0.68, 0.64, 0.62];
const COND = { 35: [0.868, 170], 50: [0.641, 215], 70: [0.443, 270], 95: [0.32, 330] }; // AAC: R20 Ω/км, зөвшөөрөгдөх гүйдэл А (сургалтын утга)
const GRPN = ["T1 чухал", "F2 айл", "F3 гэр, малчин", "T3 нийтийн"];
const CLS = [["Айл (байшин)", 1], ["Цахилгаан халаалт", 1], ["Гэр хороолол", 2], ["Малчин өрх", 2], ["Сургууль, дотуур байр", 0], ["Эмнэлэг", 0], ["Холбооны станц", 0], ["Засаг, худалдаа", 3], ["Гудамжны гэрэл", 3]];
const FDR = [[[-4.2, -0.9], [-3.0, -1.7], [-1.6, -2.3], [0, -2.6], [1.6, -2.8]], [[-4.0, 0.3], [-2.2, 0.35], [-0.4, 0.4], [1.4, 0.45], [3.2, 0.5]], [[-4.1, 1.4], [-2.2, 2.0], [0.2, 2.5], [2.8, 2.8], [5.4, 2.9]]];

M.micro = (X) => {
  const P = X.p;
  let seed = 1, wk = null, kind = "base", hr = -1, view = "prof", dirty = true, cur = null, prof = null, vres = null, rel = null, smT = 0;
  const g8 = gate(8), S = () => SITES[P.site] || SITES.mr, win = () => P.season !== "sum";
  /* ---- 3D: сумын төв — станц (PV, батарей, дизель), 3 радиаль фидер, айл, гэр хороолол, сургууль, эмнэлэг ---- */
  const gm = own(X, "#eef2f7", { r: 0.95 }); X.add(new T.Mesh(boxG(15.6, 0.05, 6.9), gm));
  const pvm = imesh(X, new T.BoxGeometry(0.42, 0.02, 0.62), pvMat(X), 24); for (let i = 0; i < 24; i++) putE(pvm, i, -7.55 + (i % 6) * 0.45, 0.45, -3.0 + ((i / 6) | 0) * 0.55, 0.785); pvm.instanceMatrix.needsUpdate = true; X.tag(pvm, "PV талбай: налуу 45° — өвлийн бага нар, цас гулсах (сургалтын)");
  for (let k = 0; k < 4; k++) X.add(X.box(2.75, 0.4, 0.04, "#94a3b8"), -6.43, 0.05, -3.0 + k * 0.55);
  const bc = X.rbox(1.7, 0.85, 0.75, 0.04, "#0f766e"); X.add(bc, -6.5, 0.05, -0.75); X.tag(bc, "Батарейн контейнер (LFP), халаалттай: T ≥ +5 °C");
  const socBar = X.box(0.1, 0.6, 0.03, own(X, "#22c55e", { e: "#16a34a", ei: 0.6 })); X.add(socBar, -5.9, 0.15, -0.36);
  const dgm = X.rbox(1.3, 0.75, 0.7, 0.04, "#ca8a04"); X.add(dgm, -6.8, 0.05, 0.55); X.tag(dgm, "Дизель генератор: P_min = 30 %, түлш F = 0.0815·P_н + 0.246·P (л/ц)");
  X.add(X.cyl(0.05, 0.05, 0.6, "#57534e"), -6.3, 0.8, 0.55); const tank = X.cyl(0.3, 0.3, 0.6, "#64748b"); X.add(tank, -7.5, 0.05, 1.7); X.tag(tank, "Түлшний сав — өвлийн нөөц, зам хаагдах эрсдэл");
  const swg = X.rbox(0.7, 1.0, 0.5, 0.03, "#cbd5e1"); X.add(swg, -5.25, 0.05, 0.2); X.tag(swg, "0.4 кВ хуваарилах самбар: фидерийн автомат таслуур, тэргүүлэх эрэмбийн тасалгаа");
  const tw = X.cyl(0.04, 0.08, 3.2, "#ef4444"); X.add(tw, -3.5, 0.05, -1.5); X.tag(tw, "Холбооны станц (T1)");
  const sch = X.rbox(2.0, 0.9, 1.0, 0.04, "#fcd34d"); X.add(sch, 2.7, 0.05, -2.85); X.tag(sch, "Сургууль, дотуур байр (T1: халаалтын эргэлтийн насос)");
  const hos = X.rbox(1.4, 0.7, 0.8, 0.04, "#f8fafc"); X.add(hos, -1.9, 0.05, -3.05); X.tag(hos, "Эмнэлэг (T1: хүчилтөрөгчийн аппарат, мэс засал)");
  X.add(X.box(0.32, 0.08, 0.02, "#dc2626"), -1.9, 0.5, -2.64); X.add(X.box(0.08, 0.32, 0.02, "#dc2626"), -1.9, 0.38, -2.64);
  const adm = X.rbox(1.0, 0.6, 0.6, 0.04, "#a5b4fc"); X.add(adm, 0.1, 0.05, -3.15); X.tag(adm, "Засаг даргын тамгын газар, худалдаа (T3)");
  const cone = (r, h, s, y, rot) => { const g = new T.ConeGeometry(r, h, s); if (rot) g.rotateY(rot); g.translate(0, y + h / 2, 0); return g; };
  const hp = [], gp = [];
  for (let i = 0; i < 16; i++) hp.push([-3.4 + (i >> 1) * 0.95, 0.4 + (i % 2 ? 0.72 : -0.72)]);
  const pth = (t) => { const f = FDR[2], u = clamp(t, 0, 0.999) * 3, k = Math.floor(u) + 1, a = f[k], b = f[k + 1]; return [lerp(a[0], b[0], u - k + 1), lerp(a[1], b[1], u - k + 1)]; };
  for (let i = 0; i < 18; i++) { const q = pth(i / 18 + 0.02); gp.push([q[0], q[1] + (i % 2 ? 0.48 : -0.48)]); }
  for (let i = 0; i < 4; i++) gp.push([6.3 + (i % 2) * 0.8, 2.3 + (i >> 1) * 0.75]);
  const hm = imesh(X, mergeG([boxG(0.5, 0.38, 0.42), cone(0.4, 0.22, 4, 0.38, Math.PI / 4)]), X.mat("#d6c7a1", { r: 0.8 }), 16); hp.forEach((q, i) => putE(hm, i, q[0], 0.05, q[1])); hm.instanceMatrix.needsUpdate = true; X.tag(hm, "Айл өрх (F2): гэрэлтүүлэг, хөргөгч, ТВ; зарим нь цахилгаан халаагууртай");
  const gmh = imesh(X, mergeG([cylG(0.24, 0.2, 0, 0, 0, 14), cone(0.27, 0.12, 14, 0.2)]), X.mat("#f5f5f4", { r: 0.9 }), 22); gp.forEach((q, i) => putE(gmh, i, q[0], 0.05, q[1])); gmh.instanceMatrix.needsUpdate = true; X.tag(gmh, "Гэр хороолол (F3) ба өвөлжөөнөөс ирсэн малчин өрх (фидерийн төгсгөл)");
  // гэрэл: айлын цонх, гэрийн хаалга, сургууль/эмнэлгийн цонх, гудамжны гэрэл — instance өнгөөр хангагдсан эсэхийг харуулна
  const LG = [], lit = imesh(X, new T.BoxGeometry(0.14, 0.12, 0.02), basic(X, "#ffffff"), 16 + 22 + 7 + 15);
  hp.forEach((q) => LG.push([1, "r", q[0], 0.24, q[1] + 0.22])); gp.forEach((q) => LG.push([2, "r", q[0], 0.12, q[1] + 0.25]));
  for (let i = 0; i < 4; i++) LG.push([0, "c", 2.0 + i * 0.45, 0.55, -2.34]); for (let i = 0; i < 3; i++) LG.push([0, "c", -2.4 + i * 0.5 + (i > 0 ? 0.25 : 0), 0.45, -2.64]);
  const poles = imesh(X, cylG(0.035, 1.2, 0, 0, 0, 6), X.mat("#78716c"), 15), segs = imesh(X, new T.BoxGeometry(1, 0.03, 0.03), basic(X, "#ffffff"), 15);
  FDR.forEach((f, fi) => f.forEach((q, i) => { const j = fi * 5 + i, a = i ? f[i - 1] : [-5.0, 0.2], dx = q[0] - a[0], dz = q[1] - a[1];
    putE(poles, j, q[0], 0.05, q[1]); putE(segs, j, (a[0] + q[0]) / 2, 1.15, (a[1] + q[1]) / 2, 0, -Math.atan2(dz, dx), 0, Math.hypot(dx, dz), 1, 1); LG.push([3, "s", q[0], 1.27, q[1]]); }));
  poles.instanceMatrix.needsUpdate = true; segs.instanceMatrix.needsUpdate = true; X.tag(segs, "0.4 кВ агаарын шугам (AAC): өнгө — хүчдэл (ногоон ≥ 95 %, шар 90–95 %, улаан < 90 %)");
  LG.forEach((l, i) => putE(lit, i, l[2], l[3], l[4])); lit.instanceMatrix.needsUpdate = true;
  const smoke = imesh(X, new T.SphereGeometry(0.09, 8, 6), basic(X, "#9ca3af", 0.45), 20);
  const B = board(X, 4.0, 2.3, 0.25); X.add(B.g, 5.8, 0.05, -2.3, -0.35); const scr = B.scr;
  const C = { g: X.col("#22c55e"), y: X.col("#eab308"), r: X.col("#ef4444"), off: X.col("#334155"), warm: X.col("#fde68a"), pale: X.col("#cbd5e1"), snow: X.col("#eef2f7"), steppe: X.col("#b8b08d") };
  /* ---- загвар ---- */
  const dark = (h) => win() ? h < 8 || h >= 18 : h < 5 || h >= 22;
  const admd = (n, p) => n > 0 ? n * p * (0.35 + 0.65 / Math.sqrt(n)) : 0; // давхцлын коэффициенттэй (ADMD)
  function cls(h, Ta) {
    const w = win(), r = LPROF.res[h];
    return [admd(+P.nh, w ? 1.3 : 0.8) * r, +P.nh * +P.eh / 100 * Math.min(2, 0.065 * Math.max(0, 18 - Ta)) * 0.7 * (h >= 22 || h < 7 ? 0.9 : h >= 17 ? 0.75 : 0.45),
      admd(+P.ng, w ? 0.7 : 0.45) * r, admd(Math.round(+P.nher * (w ? 1 : 0.25)), 0.35) * r, +P.sch * SCHP[h] * (w ? 1 : 0.15), +P.hos * HOSP[h] * (w ? 1 : 0.85), 3,
      18 * (h >= 9 && h < 18 ? 1 : h >= 8 && h < 20 ? 0.5 : 0.12) * (w ? 1 : 0.8), dark(h) ? 6 : 0];
  }
  const bheat = (Ta) => +P.bkwh > 0 ? 0.0008 * Math.pow(+P.bkwh, 2 / 3) * Math.max(0, 15 - Ta) : 0;
  const Tday = (h) => S().t[win() ? 0 : 6] + 5 * Math.cos((h - 15) / 24 * TAU);
  function volt(c, keep, Ta, cond) {
    const cd = COND[cond ?? P.cond] || COND[70], R = cd[0] * (1 + 0.00403 * (Ta + 10 - 20)), Xl = 0.32, tq = 0.426, s = keep[3] ? c[8] / 15 : 0;
    const f1 = [c[6] * keep[0], c[5] * keep[0], 0, c[7] * keep[3], c[4] * keep[0]].map((v) => v + s), f2 = Array(5).fill((c[0] + c[1]) / 5 * keep[1] + s), f3 = Array(5).fill(c[2] / 5 * keep[2] + s); f3[4] += c[3] * keep[2];
    const Lf = [0.6, 0.5, +P.f3], f = []; let umin = 200;
    [f1, f2, f3].forEach((nd, fi) => { const l = Lf[fi] / 5; let pd = sum(nd), u = +P.vset, loss = 0; const U = [], P0 = pd;
      for (let i = 0; i < 5; i++) { u -= 100 * pd * 1000 * (R + tq * Xl) * l / 160000; loss += pd * pd * (1 + tq * tq) * 1000 / 160000 * R * l; U.push(u); pd -= nd[i]; }
      const I = P0 / (Math.sqrt(3) * 0.4 * 0.92); f.push({ P: P0, I, U, loss, ov: I > cd[1], L: Lf[fi] }); umin = Math.min(umin, u); });
    return { f, umin };
  }
  // 7 хоногийн цагийн диспатч: PV → ачаалал → батарей → дизель (ачаалал дагах), дутвал тэргүүлэх эрэмбээр тасална
  function sim(o = {}) {
    const s = S(), w = win(), m = w ? 0 : 6, sd = o.seed ?? seed, r = rng((sd ^ 0x51f3) >>> 0), ro = o.fo ? rng((sd * 7 + 13) >>> 0) : null, prio = o.prio ?? P.prio;
    const pz = poa(P.site, m, 45, w ? 0.6 : 0.2), cap = +P.bkwh, pw = 0.5 * cap, smin = 0.2 * cap, Pr = 0.8 * +P.dg, Pmin = 0.3 * Pr, lam = o.fo ? o.fo / ((1 - o.fo) * 24) : 0, rts = [];
    for (let h = 0; h < 24; h++) rts.push(rt(s.lat, NDAY[m], h + 0.5)); const rs = sum(rts) || 1;
    let soc = 0.7 * cap, up = true, on = false, snow = 0; const H = [], A = { D: 0, Ls: 0, pv: 0, dg: 0, fuel: 0, ens: [0, 0, 0, 0], lolh: 0, curt: 0, st: 0, umin: 200, pk: 0, dn: [0, 0, 0, 0] };
    for (let d = 0; d < 7; d++) {
      const kd = clamp(1 + 0.32 * r.g(), 0.2, 1.4), ta = 3.5 * r.g(); if (w && r() < 0.15) snow = 1;
      for (let h = 0; h < 24; h++) {
        const t = d * 24 + h, Ta = s.t[m] + ta + 5 * Math.cos((h - 15) / 24 * TAU);
        if (ro) { if (up && ro() < lam) up = false; else if (!up && ro() < 1 / 24) up = true; }
        const av = (o.fault ? !(t >= 48 && t < 96) : true) && up && Pr > 0;
        const G = s.H[m] * kd * pz.R * rts[h] / rs * 1000, ppv = +P.pv * G / 1000 * (1 - 0.0035 * (Ta + 25 * G / 800 - 25)) * 0.85 * (1 - 0.85 * snow);
        if (snow && G > 300) snow = Math.max(0, snow - 0.35);
        const c = cls(h, Ta), Lg = [bheat(Ta), 0, 0, 0]; c.forEach((v, i) => (Lg[CLS[i][1]] += v));
        const L = sum(Lg), disMax = Math.max(0, Math.min(pw, (soc - smin) * 0.96)), sup = ppv + disMax + (av ? Pr : 0), keep = [1, 1, 1, 1];
        if (prio === "tier" && !av && cap > 0) { const f = soc / cap; if (f < 0.8) keep[3] = 0; if (f < 0.65) keep[2] = 0; if (f < 0.5) keep[1] = 0; } // дизельгүй үед T1-д нөөц үлдээнэ
        if (Lg.reduce((a, v, g) => a + v * keep[g], 0) > sup + 1e-9) { if (prio === "tier") { let k = 0, cut = false; for (let g = 0; g < 4; g++) { if (keep[g] && !cut && k + Lg[g] <= sup) k += Lg[g]; else { keep[g] = 0; cut = true; } } } else keep.fill(0); }
        const Ls = Lg.reduce((a, v, g) => a + v * keep[g], 0), net = Ls - ppv; let dis = 0, ch = 0, dg = 0, curt = 0;
        if (net <= 0) { ch = Math.min(-net, pw, Math.max(0, (cap - soc) / 0.96)); soc += ch * 0.96; curt = -net - ch; }
        else if (net > disMax + 1e-9 && av) { dg = clamp(net, Pmin, Pr); dis = Math.max(0, net - dg); soc -= dis / 0.96; if (dg > net) { ch = Math.min(dg - net, pw, Math.max(0, (cap - soc) / 0.96)); soc += ch * 0.96; curt = dg - net - ch; } }
        else { dis = Math.min(net, disMax); soc -= dis / 0.96; }
        if (dg > 0 && !on) A.st++; on = dg > 0; const fuel = dg > 0 ? 0.08145 * Pr + 0.246 * dg : 0, v = volt(c, keep, Ta), ens = Lg.map((x, g) => x * (1 - keep[g]));
        A.D += L; A.Ls += Ls; A.pv += Math.max(0, ppv - curt); A.dg += dg; A.fuel += fuel; A.curt += curt; A.pk = Math.max(A.pk, L); A.umin = Math.min(A.umin, v.umin); ens.forEach((x, g) => { A.ens[g] += x; if (!keep[g]) A.dn[g]++; }); if (keep.includes(0)) A.lolh++;
        H.push({ t, d, h, Ta, L, Ls, ppv, dis, ch, dg, fuel, ens, keep, c, soc: cap > 0 ? soc / cap : 0, umin: v.umin });
      }
    }
    A.RF = A.Ls > 0 ? clamp(1 - A.dg / A.Ls, 0, 1) : 0; A.ensT = sum(A.ens); return { H, A };
  }
  function profile() {
    const W = [], Sm = [], s0 = P.season, rows = CLS.map(() => [0, 0]); let pkh = 0, pk = 0;
    for (const ss of ["win", "sum"]) { X.p.season = ss; for (let h = 0; h < 24; h++) { const Ta = Tday(h), c = cls(h, Ta), L = sum(c) + bheat(Ta); (ss === "win" ? W : Sm).push({ h, L, c, Ta }); if (ss === "win") { c.forEach((v, i) => { rows[i][0] = Math.max(rows[i][0], v); rows[i][1] += v; }); if (L > pk) { pk = L; pkh = h; } } } }
    X.p.season = s0; return { W, Sm, rows, pk, pkh, pkS: Math.max(...Sm.map((q) => q.L)), sumPk: sum(rows.map((q) => q[0])) };
  }
  const grpL = (c, g) => c.reduce((a, v, i) => a + (CLS[i][1] === g ? v : 0), 0);
  // фидер бүрийн хамгийн муу цаг (F1-ийн оргил өдөр — сургууль, F2/F3 — орой): 24 цагаар шалгана
  const all1 = [1, 1, 1, 1], worst = (cd) => { const vs = prof.W.map((q) => volt(q.c, all1, q.Ta, cd)), wh = [0, 1, 2].map((fi) => vs.reduce((b, v, h) => (v.f[fi].U[4] < vs[b].f[fi].U[4] ? h : b), 0)), f = wh.map((h, fi) => vs[h].f[fi]); return { f, wh, umin: Math.min(...f.map((q) => q.U[4])) }; };
  function setChart() {
    X.bars(null);
    if (view === "prof") { X.chartCfg({ x: "Цаг", y: "кВт", type: "line", series: [{ n: "Өвөл — нийт", c: "#1d4ed8" }, { n: "Зун — нийт", c: "#f59e0b" }, { n: "Өвөл — T1 чухал", c: "#dc2626" }, { n: "Өвөл — айл + гэр", c: "#16a34a" }, { n: "Өвөл — T3 нийтийн", c: "#7c3aed" }], lines: [], xr: [0, 23], yr: null });
      if (prof) { X.plotSet(0, prof.W.map((q) => [q.h, +q.L.toFixed(1)])); X.plotSet(1, prof.Sm.map((q) => [q.h, +q.L.toFixed(1)])); [0, 1, 3].forEach((g, j) => X.plotSet(2 + j, prof.W.map((q) => [q.h, +(g === 1 ? grpL(q.c, 1) + grpL(q.c, 2) : grpL(q.c, g)).toFixed(1)]))); } return; }
    if (view === "volt") { X.chartCfg({ x: "Станцаас зай, км", y: "Хүчдэл, % U_н", type: "both", series: [{ n: "F1 төв", c: "#dc2626" }, { n: "F2 айл", c: "#16a34a" }, { n: "F3 гэр, малчин", c: "#2563eb" }], lines: [{ y: 90, n: "−10 % хязгаар", c: "#b91c1c" }, { y: 95, n: "Төлөвлөлтийн −5 %", c: "#ca8a04" }], xr: [0, Math.max(0.6, +P.f3)], yr: null });
      if (vres) vres.v.f.forEach((f, i) => X.plotSet(i, [[0, +P.vset]].concat(f.U.map((u, k) => [+((k + 1) * f.L / 5).toFixed(3), +u.toFixed(2)])))); return; }
    if (view === "rel") { X.chartCfg({ x: "Долоо хоног (санамсаргүй гэмтэл)", y: "Хангагдаагүй энерги T1, кВт·ц", type: "both", series: [{ n: "Тэргүүлэх эрэмбэ", c: "#16a34a" }, { n: "Эрэмбэгүй (бүх систем унтарна)", c: "#dc2626" }], lines: [], xr: null, yr: null });
      if (rel) { X.plotSet(0, rel.t.map((q, i) => [i + 1, +q.toFixed(1)])); X.plotSet(1, rel.n.map((q, i) => [i + 1, +q.toFixed(1)])); } return; }
    X.chartCfg({ x: "Цаг (7 хоног)", y: "кВт; SOC, %", type: "line", series: [{ n: "Эрэлт", c: "#64748b" }, { n: "Хангасан", c: "#e11d48" }, { n: "PV", c: "#ca8a04" }, { n: "Батарей (+ялгаралт)", c: "#16a34a" }, { n: "Дизель", c: "#ea580c" }, { n: "SOC, %", c: "#7c3aed" }], lines: kind === "fault" ? [{ x: 48, n: "Дизель гэмтэв", c: "#b91c1c" }, { x: 96, n: "Засварлав", c: "#15803d" }] : [], xr: [0, 167], yr: null });
    if (wk) { const k = hr >= 0 ? Math.floor(hr) : 168, o = wk.H.slice(0, k); [(q) => q.L, (q) => q.Ls, (q) => q.ppv, (q) => q.dis - q.ch, (q) => q.dg, (q) => q.soc * 100].forEach((fn, i) => X.plotSet(i, o.map((q) => [q.t, +fn(q).toFixed(1)]))); }
  }
  function look(o) {
    cur = o; const keep = o ? o.keep : [1, 1, 1, 1], dk = dark(o ? o.h : 19);
    LG.forEach((l, i) => { const on = keep[l[0]] && (l[1] !== "s" || dk); lit.setColorAt(i, !on ? C.off : l[1] === "s" || l[1] === "c" || dk ? C.warm : C.pale); }); if (lit.instanceColor) lit.instanceColor.needsUpdate = true;
    const v = o ? volt(o.c, keep, o.Ta) : vres ? vres.v : null;
    for (let fi = 0; fi < 3; fi++) for (let i = 0; i < 5; i++) { const u = v ? v.f[fi].U[i] : 100; segs.setColorAt(fi * 5 + i, o && fi > 0 && !keep[fi] ? C.off : u >= 95 ? C.g : u >= 90 ? C.y : C.r); }
    if (segs.instanceColor) segs.instanceColor.needsUpdate = true; socBar.scale.y = Math.max(0.02, o ? o.soc : 0.7); gm.color.copy(win() ? C.snow : C.steppe); dirty = true;
  }
  function drawBoard() {
    dirty = false; const o = cur, A = wk ? wk.A : null;
    scr.set((x, W) => {
      txt(x, `${S().n} · ${win() ? "өвөл (I сар)" : "зун (VII сар)"} · ${P.prio === "tier" ? "тэргүүлэх эрэмбэ" : "эрэмбэгүй"}${kind === "fault" && wk ? " · дизель гэмтэл" : ""}`, 22, 30, { px: 23, w: 800, c: "#fde68a", max: W - 44 });
      kv(x, o ? [["Өдөр, цаг", `${o.d + 1}-р өдөр ${o.h}:00 · ${nf(o.Ta, 0)} °C`], ["Эрэлт / хангасан", `${nf(o.L, 0)} / ${nf(o.Ls, 0)} кВт`], ["PV / дизель", `${nf(o.ppv, 0)} / ${nf(o.dg, 0)} кВт`], ["Батарей", `${nf(o.dis - o.ch, 0)} кВт · SOC ${nf(o.soc * 100, 0)} %`], ["Тасарсан", o.keep.every((q) => q) ? "байхгүй" : GRPN.filter((_, g) => !o.keep[g]).join(", "), o.keep.every((q) => q) ? "#86efac" : "#fca5a5"], ["U_min", `${nf(o.umin, 1)} %`, o.umin < 90 ? "#fca5a5" : "#f8fafc"]]
        : prof ? [["Өвлийн оргил", `${nf(prof.pk, 0)} кВт (${prof.pkh}:00)`], ["Зуны оргил", `${nf(prof.pkS, 0)} кВт`], ["Давхцлын коэф.", nf(prof.pk / Math.max(1, prof.sumPk), 2)]] : [["7 хоногийг", "гүйлгэнэ үү"]], 22, 74, W / 2 - 36, 36, 19);
      kv(x, A ? [["Эрэлт", `${grp(A.D)} кВт·ц`], ["Дизель / түлш", `${grp(A.dg)} кВт·ц / ${grp(A.fuel)} л`], ["Сэргээгдэх хувь", `${nf(A.RF * 100, 1)} %`, "#86efac"], ["ENS T1 / нийт", `${grp(A.ens[0])} / ${grp(A.ensT)} кВт·ц`, A.ens[0] > 0 ? "#fca5a5" : "#f8fafc"], ["LOLH", `${A.lolh} ц`], ["Асаалт", `${A.st}`]]
        : vres ? vres.v.f.map((f, i) => [["F1", "F2", "F3"][i], `${nf(f.P, 0)} кВт · ${nf(f.U[4], 1)} %${f.ov ? " · ХЭТ АЧААЛАЛ" : ""}`, f.U[4] < 90 || f.ov ? "#fca5a5" : "#86efac"]) : [], W / 2 + 10, 74, W / 2 - 32, 36, 19);
    });
  }
  const rowW = (lbl, ver, A) => X.row([lbl, ver, Math.round(A.pk), Math.round(A.D), Math.round(A.fuel), +nf(A.RF * 100, 1), Math.round(A.ens[0]), Math.round(A.ensT), A.lolh, +nf(A.umin, 1)]);
  const stopRun = () => { if (hr >= 0) { hr = -1; X.act("week", { n: "7 хоног гүйлгэх", on: false }); } };
  function doVolt() {
    const v = worst(), best = [0, 1, 2].map((fi) => [35, 50, 70, 95].find((cd) => { const f = worst(cd).f[fi]; return f.U[4] >= 90 && !f.ov; }));
    vres = { v }; view = "volt"; setChart(); look(null); X.step(1);
    v.f.forEach((f, i) => X.row(["Хүчдэл (өвлийн оргил)", `${["F1 төв", "F2 айл", "F3 гэр"][i]} · ${nf(f.L, 1)} км · AAC-${P.cond} · ${v.wh[i]}:00`, Math.round(f.P), "—", "—", "—", "—", "—", `${nf(f.I, 0)} А`, +nf(f.U[4], 1)]));
    X.bars(v.f.map((f, i) => [["F1", "F2", "F3"][i] + " ΔU, %", +nf(+P.vset - f.U[4], 1), f.U[4] < 90 ? "#dc2626" : "#16a34a"]).concat(v.f.map((f, i) => [["F1", "F2", "F3"][i] + " алдагдал, кВт", +nf(f.loss, 1), "#64748b"])));
    const ls = sum(v.f.map((f) => f.loss));
    X.result(`<b>Фидер бүрийн хамгийн муу цаг</b> (системийн оргил ${prof.pkh}:00): ${v.f.map((f, i) => `${["F1", "F2", "F3"][i]} ${v.wh[i]}:00 — ${nf(f.P, 0)} кВт, U<sub>төгс</sub> ${nf(f.U[4], 1)} %`).join("; ")}. Алдагдал ${nf(ls, 1)} кВт (${nf(ls / Math.max(1, sum(v.f.map((f) => f.P))) * 100, 1)} %). ` +
      `−10 %-ийг хангах хамгийн бага огтлол: ${best.map((b, i) => `${["F1", "F2", "F3"][i]} — ${b ? "AAC-" + b : "95 мм²-ээр ч хүрэлцэхгүй → фидерийг хуваах эсвэл 10 кВ"}`).join(", ")}. Фидерийн оргил системийн оргилтой давхцахгүй (F1 — сургуулийн өдрийн ачаалал) тул 24 цагаар шалгана; хүйтэнд R буурдаг ч өвлийн ачаалал уналтыг нэмэгдүүлнэ.`);
  }
  function finishWeek() {
    const A = wk.A;
    for (let d = 0; d < 7; d++) { const o = wk.H.slice(d * 24, d * 24 + 24), ls = sum(o.map((q) => q.Ls)), a = { pk: Math.max(...o.map((q) => q.L)), D: sum(o.map((q) => q.L)), fuel: sum(o.map((q) => q.fuel)), ens: [0, 1, 2, 3].map((g) => sum(o.map((q) => q.ens[g]))), lolh: o.filter((q) => q.keep.includes(0)).length, umin: Math.min(...o.map((q) => q.umin)) };
      a.RF = ls > 0 ? clamp(1 - sum(o.map((q) => q.dg)) / ls, 0, 1) : 0; a.ensT = sum(a.ens); rowW("7 хоног", `${d + 1}-р өдөр`, a); }
    X.step(2);
    X.result(`<b>${win() ? "Өвлийн" : "Зуны"} 7 хоног, ${S().n}:</b> эрэлт ${grp(A.D)} кВт·ц (оргил ${nf(A.pk, 0)} кВт), PV ашигласан ${grp(A.pv)} кВт·ц, хаягдсан ${grp(A.curt)} кВт·ц; дизель ${grp(A.dg)} кВт·ц, <b>түлш ${grp(A.fuel)} л</b> (${A.st} асаалт). Сэргээгдэх хувь <b>${nf(A.RF * 100, 1)} %</b>. Хангагдаагүй ${grp(A.ensT)} кВт·ц (T1 ${grp(A.ens[0])}), LOLH ${A.lolh} ц, U<sub>min</sub> ${nf(A.umin, 1)} %.`);
  }
  const I = {
    title: "Алслагдсан сумын бие даасан эрчим хүчний систем: ачааллын профайл, 0.4 кВ сүлжээний хүчдэл, өвлийн оргил ба тэргүүлэх эрэмбийн тасалгаа",
    goal: "Сумын төвийн <b>ачааллын профайл</b>-ыг (айл, гэр хороолол, малчин, сургууль, эмнэлэг, нийтийн) давхцлын коэффициенттэйгээр бүтээж <b>өвлийн оргил</b>-ыг тогтоох; <b>0.4 кВ радиаль фидер</b>-ийн хүчдэлийн уналт, алдагдлыг тооцож утсыг сонгох; PV–батарей–дизель станцын <b>7 хоногийн ажиллагаа</b>-г загварчлах; дизель гэмтэхэд <b>тэргүүлэх эрэмбийн тасалгаа</b> чухал ачааллыг хэрхэн хамгаалахыг <b>найдвартай байдлын үзүүлэлт</b>-ээр (LOLH, ENS, ASAI) үнэлэх.",
    kit: ["PV талбай (45°), LFP батарейн контейнер (халаалттай), дизель генератор, түлшний сав", "0.4 кВ хуваарилах самбар, фидерийн автомат таслуур", "AAC агаарын шугам 35–95 мм², 3 радиаль фидер", "Ачааллын ангилал: айл, гэр, малчин, сургууль, эмнэлэг, холбоо, нийтийн"],
    theory: "<p><b>Ачааллын профайл:</b> N өрхийн давхцсан оргил ADMD = N·p<sub>1</sub>·(0.35 + 0.65/√N) — өрх олшрох тусам нэг өрхөд ногдох оргил буурна. Цахилгаан халаагуур: P = min(2 кВт, UA·(18 − T<sub>a</sub>))·k<sub>д</sub>. Давхцлын коэффициент = P<sub>систем,оргил</sub> / ΣP<sub>анги,оргил</sub>.</p>" +
      "<p><b>Хүчдэлийн уналт</b> (3 фазын тэнцвэртэй): ΔU % = 100·Σ(P<sub>i</sub>·R + Q<sub>i</sub>·X)·ℓ<sub>i</sub> / U<sub>н</sub><sup>2</sup>, Q = P·tg φ (cos φ = 0.92), R(T) = R<sub>20</sub>[1 + 0.00403(T − 20)]. IEC 60038: 230/400 В ±10 %. Алдагдал ΔP = (P² + Q²)/U²·R·ℓ.</p>" +
      "<p><b>Диспатч (ачаалал дагах):</b> PV → ачаалал → батарей (SOC 20–100 %, η 0.96) → дизель (P<sub>min</sub> = 0.3·P<sub>н</sub>, F = 0.0815·P<sub>н</sub> + 0.246·P л/ц). Хангалт дутвал <b>тэргүүлэх эрэмбээр</b> T3 → F3 → F2 → T1 дарааллаар фидер таслана; дизель ажиллахгүй үед SOC-ийн босгоор урьдчилан тасалж (T3 < 80 %, F3 < 65 %, F2 < 50 %) батарейн нөөцийг чухал ачаалалд үлдээнэ; эрэмбэгүй систем хэт ачааллаар бүхэлдээ унтарна. <b>Найдвартай байдал:</b> дизелийн FOR = MTTR/(MTBF + MTTR), MTTR = 24 ц (алслагдсан сум); LOLH — тасалдалтай цаг, ENS — хангагдаагүй энерги, ASAI = 1 − тасарсан цаг/нийт цаг. Цаг уурын тоо — сургалтын утга.</p>",
    safety: "Бие даасан сүлжээнд олон эх үүсвэр (инвертер, дизель) байдаг тул шугам дээр ажиллахын өмнө бүх эх үүсвэрийг тасалж LOTO хийж, газардуулга тавина. Дизелийн яндангийн CO — битүү өрөөнд хортой. Хүйтэнд зуны дизель түлш бүү хэрэглэ — парафин талсжиж шүүлтүүр бөглөрнө (өвлийн дизель, −35 °C хүртэл). Эмнэлгийн чухал ачаалалд тусдаа UPS заавал.",
    steps: ["Ачааллын профайлыг ангиллаар бүтээж өвөл/зуны оргил, давхцлын коэффициентийг тодорхойлно", "Өвлийн оргилд фидер бүрийн хүчдэлийн уналт, алдагдлыг тооцож утсыг сонгоно", "7 хоногийн ажиллагааг цагаар гүйлгэж түлш, сэргээгдэх хувийг тодорхойлно", "Дизель 48 цаг гэмтэхэд тэргүүлэх эрэмбийг эрэмбэгүй унтралттай харьцуулна", "Дизелийн гэмтлийн магадлалаар 30 долоо хоногийн найдвартай байдлыг үнэлнэ"],
    params: [
      { k: "site", n: "Сумын цаг уур", opts: SITE_OPTS, v: "mr" },
      { k: "season", n: "Улирал", opts: [["win", "Өвөл (I сар)"], ["sum", "Зун (VII сар)"]], v: "win" },
      { k: "nh", n: "Айл (байшин)", u: "өрх", min: 0, max: 400, step: 10, v: 120 },
      { k: "eh", n: "Цахилгаан халаагууртай айл", u: "%", min: 0, max: 60, step: 5, v: 15 },
      { k: "ng", n: "Гэр хорооллын өрх", u: "өрх", min: 0, max: 400, step: 10, v: 160 },
      { k: "nher", n: "Өвөлжөөнөөс ирсэн малчин", u: "өрх", min: 0, max: 80, step: 2, v: 24 },
      { k: "sch", n: "Сургууль, дотуур байр", u: "кВт", min: 0, max: 120, step: 5, v: 40 },
      { k: "hos", n: "Эмнэлэг", u: "кВт", min: 0, max: 80, step: 5, v: 25 },
      { k: "pv", n: "PV чадал", u: "кВтп", min: 0, max: 800, step: 10, v: 250 },
      { k: "bkwh", n: "Батарей", u: "кВт·ц", min: 0, max: 2000, step: 20, v: 600 },
      { k: "dg", n: "Дизель генератор", u: "кВА", min: 0, max: 600, step: 10, v: 300 },
      { k: "cond", n: "Шугамын утас", opts: [["35", "AAC-35"], ["50", "AAC-50"], ["70", "AAC-70"], ["95", "AAC-95"]], v: "70" },
      { k: "f3", n: "F3 фидерийн урт", u: "км", min: 0.3, max: 2.5, step: 0.1, v: 0.8 },
      { k: "vset", n: "Шинийн хүчдэл", u: "% U_н", min: 100, max: 106, step: 1, v: 103 },
      { k: "prio", n: "Ачаалал тасалгаа", opts: [["tier", "Тэргүүлэх эрэмбээр (T3→F3→F2→T1)"], ["none", "Эрэмбэгүй (бүхэлдээ унтарна)"]], v: "tier" },
      { k: "fo", n: "Дизелийн гэмтлийн хувь FOR", u: "%", min: 1, max: 25, step: 1, v: 6 },
    ],
    actions: [{ k: "prof", n: "Ачааллын профайл", pri: true, icon: "board" }, { k: "volt", n: "Хүчдэлийн уналт", icon: "zap" }, { k: "week", n: "7 хоног гүйлгэх", icon: "play" }, { k: "fault", n: "Дизель гэмтэл 48 ц", icon: "flame" }, { k: "rel", n: "Найдвартай байдал (30 д.х.)", icon: "shuffle" }, { k: "new", n: "Шинэ цаг агаар (seed)", icon: "shuffle" }],
    chart: { x: "Цаг", y: "кВт", type: "line", series: [{ n: "Өвөл" }, { n: "Зун" }] },
    cols: ["Туршилт", "Хувилбар", "Оргил, кВт", "Энерги, кВт·ц", "Түлш, л", "Сэргээгдэх, %", "ENS T1, кВт·ц", "ENS нийт, кВт·ц", "LOLH, ц / I", "U_min, %"],
    view: { pos: [0.2, 9.8, 13.4], target: [0.4, 0.4, -0.4] },
    reset() { seed = newSeed(); wk = null; kind = "base"; hr = -1; rel = null; vres = null; prof = profile(); view = "prof"; setChart(); look(null); X.result(null); },
    onParam(k) {
      stopRun(); if (k !== "fo" && k !== "prio") prof = profile(); if (k !== "fo") wk = null; rel = null; cur = null;
      if (view === "volt" && vres) vres = { v: worst() }; if (view === "week" && !wk) view = "prof"; if (view === "rel") view = "prof";
      setChart(); look(null);
    },
    onAction(k) {
      if (k === "prof") { prof = profile(); view = "prof"; setChart(); look(null); X.step(0);
        prof.rows.forEach((q, i) => X.row(["Профайл (өвөл)", CLS[i][0], +nf(q[0], 1), Math.round(q[1]), "—", "—", "—", "—", "—", "—"]));
        const at = prof.W[prof.pkh].c; X.bars(CLS.map((q, i) => [q[0], +nf(at[i], 1), ["#dc2626", "#16a34a", "#2563eb", "#7c3aed"][q[1]]]));
        X.result(`<b>Ачааллын профайл:</b> өвлийн оргил <b>${nf(prof.pk, 0)} кВт</b> ${prof.pkh}:00 цагт, зуны оргил ${nf(prof.pkS, 0)} кВт (харьцаа ${nf(prof.pk / Math.max(1, prof.pkS), 2)}). Ангиллын оргилуудын нийлбэр ${nf(prof.sumPk, 0)} кВт → давхцлын коэффициент <b>${nf(prof.pk / Math.max(1, prof.sumPk), 2)}</b>. Өвөлд айл, гэрийн оройн оргил, цахилгаан халаагуур (${nf(prof.rows[1][0], 0)} кВт), дотуур байр давхцана — станцыг өвлийн оргилоор хэмжинэ.`); }
      else if (k === "volt") { stopRun(); doVolt(); }
      else if (k === "week") { if (hr >= 0) { stopRun(); return; } kind = "base"; wk = sim(); hr = 0; view = "week"; setChart(); X.act("week", { n: "Зогсоох", on: true }); }
      else if (k === "fault") { stopRun();
        const a = sim({ fault: true, prio: "tier" }), b = sim({ fault: true, prio: "none" }); kind = "fault"; wk = P.prio === "none" ? b : a; view = "week"; setChart(); look(wk.H[60]); X.step(3);
        rowW("Дизель гэмтэл 48 ц", "Тэргүүлэх эрэмбэ", a.A); rowW("Дизель гэмтэл 48 ц", "Эрэмбэгүй", b.A);
        X.bars([0, 1, 2, 3].map((g) => [GRPN[g] + " · эрэмбэ", Math.round(a.A.ens[g]), "#16a34a"]).concat([0, 1, 2, 3].map((g) => [GRPN[g] + " · эрэмбэгүй", Math.round(b.A.ens[g]), "#dc2626"])));
        X.result(`<b>Дизель 3–4-р өдөр 48 цаг гэмтэв:</b> тэргүүлэх эрэмбээр тасалбал чухал ачаалал (T1) ${grp(a.A.ens[0])} кВт·ц хангагдаагүй, нийт ${grp(a.A.ensT)} кВт·ц; эрэмбэгүй бол бүх систем ${b.A.lolh} цаг унтарч T1 ${grp(b.A.ens[0])}, нийт ${grp(b.A.ensT)} кВт·ц. Эмнэлэг, сургуулийн тасалдал: ${a.A.dn[0]} ↔ ${b.A.dn[0]} ц. ${a.A.ens[0] > 0 ? "T1-ийг бүрэн хамгаалахын тулд батарейг томсгох эсвэл N+1 дизель шаардлагатай." : "Батарей + PV чухал ачааллыг 48 цаг бүрэн даав."}`); }
      else if (k === "rel") { stopRun();
        const fo = +P.fo / 100, t = [], n = [], z = () => ({ ens: [0, 0, 0, 0], dn: [0, 0, 0, 0], lolh: 0, fuel: 0, D: 0, pk: 0, RF: 0, umin: 200 }), At = z(), An = z();
        for (let w = 0; w < 30; w++) { const sd = (seed + w * 7919) >>> 0; for (const [pr, acc, arr] of [["tier", At, t], ["none", An, n]]) { const A = sim({ seed: sd, fo, prio: pr }).A; arr.push(A.ens[0]); A.ens.forEach((v, g) => { acc.ens[g] += v / 30; acc.dn[g] += A.dn[g] / 30; }); acc.lolh += A.lolh / 30; acc.fuel += A.fuel / 30; acc.D += A.D / 30; acc.pk = Math.max(acc.pk, A.pk); acc.RF += A.RF / 30; acc.umin = Math.min(acc.umin, A.umin); } }
        At.ensT = sum(At.ens); An.ensT = sum(An.ens); rel = { t, n, At, An }; view = "rel"; setChart(); X.step(4);
        rowW(`Найдвартай байдал, FOR ${P.fo} %`, "Тэргүүлэх эрэмбэ (дундаж д.х.)", { ...At, lolh: +nf(At.lolh, 1) }); rowW(`Найдвартай байдал, FOR ${P.fo} %`, "Эрэмбэгүй (дундаж д.х.)", { ...An, lolh: +nf(An.lolh, 1) });
        const asai = (A, g) => (1 - A.dn[g] / 168) * 100;
        X.bars([0, 1, 2, 3].map((g) => [GRPN[g] + " ASAI · эрэмбэ", +nf(asai(At, g), 2), "#16a34a"]).concat([0, 1, 2, 3].map((g) => [GRPN[g] + " ASAI · эрэмбэгүй", +nf(asai(An, g), 2), "#dc2626"])));
        X.result(`<b>30 долоо хоног, дизель FOR ${P.fo} %, MTTR 24 ц:</b> тэргүүлэх эрэмбээр T1-ийн бэлэн байдал ASAI <b>${nf(asai(At, 0), 2)} %</b> (ENS ${nf(At.ens[0], 1)} кВт·ц/д.х.), айл F2 ${nf(asai(At, 1), 2)} %, гэр F3 ${nf(asai(At, 2), 2)} %; эрэмбэгүй бол бүх ангилал ${nf(asai(An, 0), 2)} % (ENS ${nf(An.ens[0], 1)}). LOLH ${nf(At.lolh, 1)} ↔ ${nf(An.lolh, 1)} ц/д.х. — хэсэгчилсэн тасалгаа нөлөөлөх цагийг олшруулж болох ч чухал ачааллын хангагдаагүй энергийг бууруулна. Хамгийн муу долоо хоногт T1 ENS ${nf(Math.max(...t), 0)} кВт·ц — эмнэлгийн UPS, нөөц генераторын хэрэгцээг үүгээр үндэслэнэ.`); }
      else if (k === "new") { seed = newSeed(); wk = null; rel = null; stopRun(); if (view === "week" || view === "rel") view = "prof"; setChart(); look(null); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); smT += dt;
      if (hr >= 0 && wk) { const a = Math.floor(hr); hr += dt * 8; const b = Math.min(168, Math.floor(hr));
        for (let i = a; i < b; i++) { const o = wk.H[i]; X.plot(0, o.t, +o.L.toFixed(1)); X.plot(1, o.t, +o.Ls.toFixed(1)); X.plot(2, o.t, +o.ppv.toFixed(1)); X.plot(3, o.t, +(o.dis - o.ch).toFixed(1)); X.plot(4, o.t, +o.dg.toFixed(1)); X.plot(5, o.t, +(o.soc * 100).toFixed(1)); }
        if (b !== a) look(wk.H[b - 1]);
        if (hr >= 168) { hr = -1; X.act("week", { n: "7 хоног гүйлгэх", on: false }); finishWeek(); } }
      const dgOn = cur ? cur.dg > 0 : false;
      for (let i = 0; i < 20; i++) { if (!dgOn) { hide(smoke, i); continue; } const u = (smT * 0.45 + i / 20) % 1, sc = 0.6 + u * 2.2; putE(smoke, i, -6.3 + u * 0.7, 1.45 + u * 1.6, 0.55 - u * 0.3, 0, 0, 0, sc, sc, sc); }
      smoke.instanceMatrix.needsUpdate = true;
      if (dirty && g8(dt)) drawBoard();
    },
    read() { const A = wk ? wk.A : null, o = cur; return [["Өвлийн оргил", prof ? nf(prof.pk, 0) : "—", "кВт"], ["U_min", o ? nf(o.umin, 1) : vres ? nf(vres.v.umin, 1) : "—", "%"], ["Түлш (7 хоног)", A ? grp(A.fuel) : "—", "л"], ["Сэргээгдэх хувь", A ? nf(A.RF * 100, 1) : "—", "%"], ["ENS T1", A ? grp(A.ens[0]) : "—", "кВт·ц"]]; },
    busy: () => hr >= 0,
    snap: () => ({ seed, view, kind: wk ? kind : null, hr }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed, v = oneOf(s.view, ["prof", "volt", "week", "rel"], view), kd = oneOf(s.kind, ["base", "fault"], null), h = num(s.hr, -1, 168, -1);
      if (ns !== seed) { seed = ns; wk = null; rel = null; } prof = profile(); stopRun();
      if (kd) { kind = kd; wk = kd === "fault" ? sim({ fault: true }) : sim(); if (h >= 0 && kd === "base") { hr = h; X.act("week", { n: "Зогсоох", on: true }); } } else wk = null;
      view = v === "week" && !wk ? "prof" : v; if (view === "volt") vres = { v: worst() }; if (view === "rel" && !rel) view = "prof";
      setChart(); look(wk && hr < 0 ? wk.H[167] : null);
    },
    dispose() {},
  };
  return I;
};

/* ======================= eff — үйлдвэрийн эрчим хүчний аудит (ISO 50002) ======================= */
const DUTY = { const: [0.8, 0.2, 0, 0, 0, 0, 0], var: [0.1, 0.15, 0.25, 0.25, 0.15, 0.1, 0], low: [0, 0.05, 0.1, 0.15, 0.3, 0.25, 0.15] }, QS = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4];
// гэрэлтүүлэгч: w — тогтворжуулагчтай чадал, lm — анхны урсгал, mf — дундаж хадгалалт, life — чийдэнгийн насжилт, rel — солих зардал; led — ижил гэрэлтүүлэгтэй LED, Вт (сургалтын үнэ)
const LAMP = { mh: { n: "Металл галоген 400 Вт", w: 440, lm: 36000, mf: 0.65, life: 10000, rel: 90000, led: 165, cost: 650000 }, hps: { n: "Натрийн 250 Вт", w: 275, lm: 28000, mf: 0.8, life: 24000, rel: 70000, led: 150, cost: 550000 }, fl: { n: "T8 4×36 Вт (соронзон)", w: 160, lm: 13400, mf: 0.85, life: 15000, rel: 40000, led: 85, cost: 280000 } };
const COAL_LHV = 4.2, COAL_CO2 = 0.36, AREA = 3600; // МВт·ц/т (хүрэн нүүрс), т CO₂/МВт·ц түлш, цехийн талбай м² — сургалтын утга

M.eff = (X) => {
  const P = X.p;
  let seed = 1, mz = null, view = "bal", after = false, anim = null, scanned = false, vis = { vfd: false, led: false, eco: false }, dirty = true, tt = 0, di = 0;
  const g8 = gate(8);
  /* ---- 3D: цех — насосны блок (VFD), компрессор + ресивер + магистраль, өндөр таазны гэрэлтүүлэг, уурын зуух + яндан, Sankey самбар ---- */
  X.add(new T.Mesh(boxG(15.6, 0.05, 6.9), X.mat("#a8a29e", { r: 0.95 }))); X.add(new T.Mesh(boxG(15.6, 3.6, 0.1, 0, 0, -3.4), X.mat("#e7e5e4", { r: 0.95 })));
  const hc = (r, len, hex, o) => { const g = new T.CylinderGeometry(r, r, len, 20); g.rotateZ(Math.PI / 2); return new T.Mesh(g, X.mat(hex, o)); };
  const LP = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) LP.push([-6.4 + c * 2.2, -2.0 + r * 2.0]);
  const fx = imesh(X, cylG(0.13, 0.22, 0, 0, 0, 12, 0.3), X.mat("#475569", { m: 0.6, r: 0.4 }), 12), dMat = basic(X, "#fbbf24"), disc = imesh(X, new T.CylinderGeometry(0.28, 0.28, 0.02, 16), dMat, 12);
  LP.forEach((q, i) => { putE(fx, i, q[0], 3.05, q[1]); putE(disc, i, q[0], 3.04, q[1]); }); fx.instanceMatrix.needsUpdate = true; disc.instanceMatrix.needsUpdate = true; X.tag(fx, "Өндөр таазны гэрэлтүүлэгч (8 м) — люксметрээр хэмжинэ");
  // насосны блок: мотор — холбогч — эргэх насос, дамжуулах хоолой + тохируулах хаалт, сав
  X.add(X.box(2.3, 0.12, 0.8, "#334155"), -5.4, 0.05, 1.6); const mot = hc(0.28, 0.8, "#1e40af", { r: 0.4 }); X.add(mot, -6.0, 0.5, 1.6); X.tag(mot, "Асинхрон мотор IE3 — гурван фазын чадлын анализатор (IEC 61000-4-30)");
  const cpl = new T.Group(); cpl.position.set(-5.45, 0.5, 1.6); X.g.add(cpl); for (let k = 0; k < 4; k++) { const b = X.box(0.08, 0.3, 0.06, "#f59e0b"); b.geometry.translate(0, -0.15, 0); const p = new T.Group(); p.rotation.x = k * Math.PI / 2; p.add(b); cpl.add(p); }
  const vol = hc(0.36, 0.28, "#b91c1c", { r: 0.5 }); X.add(vol, -5.0, 0.5, 1.6); X.tag(vol, "Төвөөс зугтах насос: H–Q муруй, η(q), ижил төстэй байдлын хууль");
  X.g.add(X.tube([[-5.0, 0.86, 1.6], [-5.0, 1.5, 1.6]], 0.08, "#64748b")); X.g.add(X.tube([[-5.0, 1.5, 1.6], [-2.35, 1.5, 1.6]], 0.08, "#64748b")); X.g.add(X.tube([[-2.4, 0.5, 1.6], [-4.86, 0.5, 1.6]], 0.08, "#64748b"));
  const vb = X.box(0.3, 0.3, 0.3, "#0f766e"); X.add(vb, -3.6, 1.35, 1.6); X.add(X.cyl(0.02, 0.02, 0.35, "#334155"), -3.6, 1.65, 1.6); const hw = X.cyl(0.18, 0.18, 0.03, "#dc2626"); X.add(hw, -3.6, 2.0, 1.6); X.tag(vb, "Тохируулах хаалт (дроссель) — VFD-гүй үед урсгалыг хааж тохируулна");
  const hwRim = X.box(0.34, 0.035, 0.04, "#7f1d1d"); hw.add(hwRim); hwRim.position.y = 0.03;
  const tank = X.cyl(0.6, 0.6, 1.4, "#cbd5e1"); X.add(tank, -1.8, 0.05, 1.6); X.tag(tank, "Процессын сав");
  const vfdD = X.device({ w: 0.6, h: 1.25, d: 0.35, screen: { w: 0.46, h: 0.3, y: 0.95, px: 240 }, label: "VFD" }); X.add(vfdD.g, -7.2, 0.05, 0.4); X.tag(vfdD.g.children[0], "Давтамж хувиргагч (VFD), η ≈ 97 %");
  // шахсан агаар: компрессор, ресивер (манометр), магистраль, хэрэглэгчид, алдагдал
  const cmp = X.rbox(1.3, 1.2, 0.9, 0.05, "#2563eb"); X.add(cmp, -1.0, 0.05, -2.6); X.tag(cmp, "Эргэлдэх шураг компрессор: ачаалал/сул горим, хувийн чадал кВт/(л/с)");
  const rcv = X.cyl(0.32, 0.32, 1.7, "#94a3b8"); X.add(rcv, 0.6, 0.05, -2.7); X.tag(rcv, "Агаарын ресивер ба манометр — ачаалал/сул туршилт (ISO 11011)");
  const gd = X.add(X.cyl(0.16, 0.16, 0.03, "#f8fafc"), 0.6, 1.2, -2.37); gd.rotation.x = Math.PI / 2; const ng = new T.Group(); ng.position.set(0.6, 1.2, -2.33); ng.add(X.box(0.02, 0.13, 0.01, "#dc2626")); X.g.add(ng);
  X.g.add(X.tube([[-0.35, 0.9, -2.6], [0.3, 0.9, -2.7]], 0.05, "#475569")); X.g.add(X.tube([[0.6, 1.75, -2.7], [0.6, 2.2, -2.95]], 0.05, "#475569")); X.g.add(X.tube([[0.6, 2.2, -2.95], [-6.9, 2.2, -2.95]], 0.05, "#475569"));
  for (const x of [-2.6, -4.6, -6.6]) { X.g.add(X.tube([[x, 2.2, -2.95], [x, 1.0, -2.95]], 0.035, "#475569")); const mc = X.rbox(0.9, 0.9, 0.7, 0.04, "#64748b"); X.add(mc, x, 0.05, -2.5); X.tag(mc, "Пневматик хэрэглэгч (6 бар(g) шаардлагатай)"); }
  const NLV = 12, lkPos = [], spray = imesh(X, new T.SphereGeometry(0.035, 6, 4), basic(X, "#e0f2fe", 0.7), NLV * 4), tags = imesh(X, new T.BoxGeometry(0.1, 0.14, 0.02), basic(X, "#ef4444"), NLV);
  const det = X.box(0.12, 0.22, 0.08, own(X, "#facc15", { e: "#facc15", ei: 0.6 })); X.add(det, 0.6, 1.6, -2.7); det.visible = false;
  // уурын зуух (галт хоолойт), утааны суваг, экономайзер, яндан
  const shell = hc(0.75, 2.4, "#78716c", { r: 0.5, m: 0.3 }); X.add(shell, 3.6, 0.85, 1.3); X.tag(shell, "Галт хоолойт уурын зуух (нүүрс): шаталтын анализатор — O₂, CO, T_утаа");
  X.add(X.box(0.4, 0.5, 0.5, "#b45309"), 2.2, 0.6, 1.3); X.add(hc(0.2, 0.7, "#57534e"), 5.1, 1.25, 1.3); const stack = X.cyl(0.2, 0.2, 3.3, "#57534e"); X.add(stack, 5.5, 0.05, 1.3); X.tag(stack, "Яндан — утааны хийн температур, хүчлийн шүүдэр цэг ≈ 130 °C");
  const ecoM = own(X, "#0e7490", { op: 0.25, m: 0.4, r: 0.4 }), eco = X.box(0.7, 0.8, 0.7, ecoM); X.add(eco, 5.5, 1.6, 1.3); X.tag(eco, "Экономайзер: утааны дулаанаар тэжээлийн усыг халаана");
  const flue = imesh(X, new T.SphereGeometry(0.1, 8, 6), own(X, "#f97316", { op: 0.4 }), 14);
  const B = board(X, 4.6, 2.4, 0.9); X.add(B.g, 4.1, 0.05, -3.2); const scr = B.scr;
  /* ---- загвар ---- */
  const H = () => +P.hrs, ann = (n) => { const r = +P.r / 100; return r > 0 ? (1 - Math.pow(1 + r, -n)) / r : n; };
  const etaM = (x) => 0.95 * (1 - 0.25 * Math.exp(-x / 0.12));
  function pcur(q) { const P0 = +P.pump * 0.85, hs = +P.hs / 100, th = q * (1.25 - 0.25 * q * q) / clamp(2 * q - q * q, 0.3, 1), n = Math.sqrt((hs + (1.25 - hs) * q * q) / 1.25), x = q / n, vf = q * (hs + (1 - hs) * q * q) / clamp(2 * x - x * x, 0.3, 1);
    return { n, pt: P0 * th / etaM(P0 * th / +P.pump), pv: P0 * vf / etaM(P0 * vf / +P.pump) / 0.97, dh: 1.25 - 0.25 * q * q - (hs + (1 - hs) * q * q) }; }
  function pump() { const ds = DUTY[P.duty] || DUTY.var; let Et = 0, Ev = 0; const pts = QS.map((q, i) => { const c = pcur(q), h = ds[i] * H(); Et += c.pt * h; Ev += c.pv * h; return { q, h, ...c }; });
    return { pts, Et: Et / 1000, Ev: Ev / 1000, save: (Et - Ev) / 1000, cap: +P.pump * 350000 * 1.2 }; }
  const spc = (p) => 0.39 * Math.log((p + 1.013) / 1.013) / Math.log(8.013 / 1.013); // кВт/(л/с)
  const qOr = (d, p) => 0.65 * Math.PI * d * d / 4e6 * (p + 1.013) * 1e5 * 4.08e-3 * 0.5787 / 1.204 * 1000; // хаалтын (choked) урсгал, л/с FAD
  function air() {
    const r = rng((seed ^ 0xa11) >>> 0), p = +P.pbar, cap = +P.comp * 2.56, ds = []; for (let i = 0; i < +P.nleak; i++) ds.push(clamp(+P.dleak * Math.exp(0.35 * r.g()), 0.3, 8));
    let Q = sum(ds.map((d) => qOr(d, p))); const sat = Q > 0.9 * cap; if (sat) Q = 0.9 * cap;
    const Ec = +P.comp * 0.75 * H() / 1000, El = Math.min(0.9 * Ec, Q * spc(p) * H() / 1000), rep = El * 0.85, dpe = clamp(+P.dp, 0, Math.max(0, p - 6));
    const fr = (E) => E * (1 - spc(p - dpe) / spc(p)) + E * 0.2 * (1 - (p - dpe + 1.013) / (p + 1.013)); // шахалтын ажил + зохицуулагдаагүй хэрэглээ/алдагдал ∝ p_abs
    const V = cap * 10 / 1000, ton = V * 0.5 / 1.013 / Math.max(1e-3, (cap - Q) / 1000), toff = Q > 0 ? V * 0.5 / 1.013 / (Q / 1000) : 1e9, meas = clamp(Q / cap + 0.012 * r.g(), 0, 1);
    return { ds, Q, cap, sat, Ec, El, rep, repCost: 2e6 + ds.length * 150000, dpe, dpS: fr(Ec), dpI: fr(Ec - rep), ton, toff, meas, p };
  }
  const boil = () => { const fl = 0.55 * 1.08 * (+P.tfg - 20) / 1000; return { fl, eta: 1 - fl - 0.14 }; };
  function led() { const L = LAMP[P.lamp] || LAMP.mh, n = +P.nlamp, h = H(), hf = P.sens ? 0.7 : 1, Eo = n * L.w * h / 1e6, En = n * L.led * h * hf / 1e6;
    return { L, Eo, En, maint: n * h / L.life * L.rel, cap: n * L.cost + (P.sens ? Math.ceil(n / 6) * 180000 : 0), luxO: n * L.lm * L.mf * 0.55 / AREA, luxN: n * L.led * 150 * 0.9 * 0.55 / AREA, pen: (Eo - En) * 0.8 * 0.58 / boil().eta }; }
  function heat() {
    const b = boil(), Qf = +P.boil * 0.6 / b.eta, Ef = Qf * 5500, Qu = +P.boil * 0.6 * 5500, mfg = 0.55 * Qf, Tout = Math.min(+P.tfg, 140), Qr = 0.9 * mfg * 1.08 * Math.max(0, +P.tfg - Tout) / 1000, eta2 = b.eta + Qr / Qf;
    const hrQ = +P.comp * 0.75 * 0.75 * H() * 0.58 / 1000; return { ...b, Qf, Ef, Qu, Qr, eta2, ecoF: Ef - Qu / eta2, ecoCap: Qr * 1000 * 900000, hrQ, hrF: hrQ / b.eta, hrCap: 15e6 + 150000 * +P.comp, Tout };
  }
  function measures() {
    const pu = pump(), ai = air(), li = led(), he = heat(), ce = +P.tar / 1000, cf = +P.coal / COAL_LHV / 1e6;
    const L = [["vfd", "Насосны VFD", pu.cap, pu.save, 0, 0, 15], ["leak", "Агаарын алдагдал засах", ai.repCost, ai.rep, 0, 0, 3], ["dp", `Даралт −${nf(ai.dpe, 2)} бар`, ai.dpe > 0 ? 3e6 : 0, ai.dpS, 0, 0, 10],
      ["led", `LED${P.sens ? " + мэдрэгч" : ""}`, li.cap, li.Eo - li.En, -li.pen, li.maint, 12], ["eco", "Экономайзер", he.ecoCap, 0, he.ecoF, 0, 15], ["chr", "Компрессорын дулаан", he.hrCap, 0, he.hrF, 0, 12]]
      .map(([k, n, cap, el, th, ex, life]) => { const S = el * ce + th * cf + ex / 1e6, c = cap / 1e6; return { k, n, cap: c, el, th, S, life, npv: -c + S * ann(life), pb: S > 0 && c > 0 ? c / S : S > 0 ? 0 : Infinity, co2: el * GRID_CO2 + th * COAL_CO2 }; });
    const kc = ai.Ec > 0 ? (ai.Ec - ai.rep - ai.dpI) / ai.Ec : 1, ecoI = he.ecoF * (1 - he.hrF * kc / Math.max(1, he.Ef));
    const I = { el: pu.save + ai.rep + ai.dpI + li.Eo - li.En, th: ecoI + he.hrF * kc - li.pen }; I.S = I.el * ce + I.th * cf + li.maint / 1e6; I.cap = sum(L.map((m) => m.cap)); I.co2 = I.el * GRID_CO2 + I.th * COAL_CO2;
    return { L, I, pu, ai, li, he, ce, cf };
  }
  function balance(a) {
    const { pu, ai, li, he, I } = mz, kc = ai.Ec > 0 ? (ai.Ec - ai.rep - ai.dpI) / ai.Ec : 1, Ec = a ? ai.Ec * kc : ai.Ec, El = a ? (ai.El - ai.rep) * (1 - ai.dpe * 0.08) : ai.El;
    const fuel = a ? he.Ef - I.th : he.Ef, fl = a ? he.fl - he.Qr / he.Qf : he.fl, ufl = fuel * (1 - fl - 0.14), proc = he.Qu * 0.6;
    const el = [["Насос", a ? pu.Ev : pu.Et, "#2563eb"], ["Шахсан агаар", Math.max(0, Ec - El), "#0891b2"], ["Агаарын алдагдал", El, "#f43f5e"], ["Гэрэлтүүлэг", a ? li.En : li.Eo, "#eab308"], ["Бусад процесс", 1500, "#64748b"], ["Агааржуулалт", 400, "#94a3b8"]];
    const th = [["Процессын уур", proc, "#ea580c"], ["Халаалт", Math.max(0, ufl - proc), "#f59e0b"], ["Утааны алдагдал", fuel * fl, "#b91c1c"], ["Зуухны бусад алдагдал", fuel * 0.14, "#7f1d1d"]];
    return { src: [["Цахилгаан", sum(el.map((q) => q[1])), "#2563eb"], ["Нүүрс", fuel, "#57534e"]], dst: el.map((q) => [...q, 0]).concat(th.map((q) => [...q, 1])) };
  }
  function sankey(c, x0, y0, w, h, src, dst) {
    const tot = sum(src.map((s) => s[1])) || 1, k = Math.min((h - 30) / tot, (h - 5 * (dst.length - 1)) / tot), xa = x0 + 150, xb = x0 + w - 260, cur = [], sy = [], lab = []; let y = y0;
    src.forEach((s, i) => { sy.push(y); cur.push(y); c.fillStyle = s[2]; c.fillRect(xa - 14, y, 14, s[1] * k); txt(c, s[0], xa - 20, y + 14, { px: 19, w: 700, c: "#f8fafc", a: "right", max: 128 }); txt(c, `${grp(s[1])} МВт·ц`, xa - 20, y + 36, { px: 16, c: "#94a3b8", a: "right", max: 128 }); y += s[1] * k + 30; });
    y = y0; dst.forEach((d) => { const hh = Math.max(1, d[1] * k), s = d[3], ya = cur[s], xm = (xa + xb) / 2; cur[s] += d[1] * k;
      c.fillStyle = d[2] + "99"; c.beginPath(); c.moveTo(xa, ya); c.bezierCurveTo(xm, ya, xm, y, xb, y); c.lineTo(xb, y + hh); c.bezierCurveTo(xm, y + hh, xm, ya + hh, xa, ya + hh); c.closePath(); c.fill();
      c.fillStyle = d[2]; c.fillRect(xb, y, 12, hh); lab.push([y + hh / 2, `${d[0]} ${grp(d[1])} (${nf(d[1] / tot * 100, 1)} %)`]); y += hh + 5; });
    let ly = -1e9; c.strokeStyle = "#64748b"; c.lineWidth = 1;
    lab.forEach(([yy, s]) => { const yl = Math.max(yy, ly + 19); ly = yl; if (yl - yy > 2) { c.beginPath(); c.moveTo(xb + 13, yy); c.lineTo(xb + 17, yl); c.stroke(); } txt(c, s, xb + 18, yl, { px: 16, c: "#e2e8f0", max: 240 }); });
  }
  function drawBoard() {
    dirty = false; if (!mz) return; const b = balance(after), tot = sum(b.src.map((s) => s[1])), I = mz.I;
    scr.set((x, W, Hh) => {
      txt(x, `Энергийн тэнцэл, МВт·ц/жил — ${after ? "арга хэмжээний дараа" : "суурь (ISO 50002)"}`, 22, 28, { px: 23, w: 800, c: "#fde68a", max: W - 44 });
      sankey(x, 22, 56, W - 44, Hh - 120, b.src, b.dst);
      const cost = (b.src[0][1] * mz.ce + b.src[1][1] * mz.cf), co2 = b.src[0][1] * GRID_CO2 + b.src[1][1] * COAL_CO2;
      txt(x, `Нийт ${grp(tot)} МВт·ц · зардал ${nf(cost, 0)} сая ₮ · CO₂ ${grp(co2)} т${after ? ` · хэмнэлт ${nf(I.S, 1)} сая ₮/жил, ${grp(I.co2)} т CO₂` : ""}`, 22, Hh - 30, { px: 19, c: "#f8fafc", max: W - 44 });
    });
    const c = vis.vfd ? mz.pu.pts[di] : null; vfdD.scr?.set(c ? [`${nf(50 * c.n, 1)} Hz`, `${nf(c.pv, 1)} kW · q ${nf(c.q * 100, 0)}%`] : ["BYPASS 50 Hz", `${nf(mz.pu.pts[3].pt, 1)} kW`]);
  }
  function placeLeaks() { const r = rng((seed ^ 0x1eaf) >>> 0); lkPos.length = 0; for (let i = 0; i < NLV; i++) { const onDrop = r() < 0.3, x = onDrop ? [-2.6, -4.6, -6.6][Math.floor(r() * 3)] : -6.7 + r() * 7.1; lkPos.push({ x, y: onDrop ? 1.1 + r() * 1.0 : 2.2, z: -2.95, a: r() * TAU, b: 0.3 + r() * 0.8 }); } }
  function look() {
    const ld = vis.led; dMat.color.copy(X.col(ld ? "#f8fafc" : P.lamp === "hps" ? "#fb923c" : P.lamp === "fl" ? "#e0f2fe" : "#fde68a"));
    ecoM.opacity = vis.eco ? 1 : 0.25; ecoM.transparent = !vis.eco; ecoM.depthWrite = vis.eco; ecoM.needsUpdate = true; dirty = true;
  }
  function setChart() {
    X.bars(null);
    if (view === "vfd") { X.chartCfg({ x: "Урсгал q, % Q_н", y: "Цахилгаан чадал, кВт", type: "line", series: [{ n: "Дроссель (n = 1)", c: "#dc2626" }, { n: "VFD", c: "#16a34a" }, { n: "Ажлын цэгүүд (VFD)", c: "#0f172a" }], lines: [], xr: [30, 100], yr: null });
      const q = []; for (let v = 0.3; v <= 1.0001; v += 0.05) q.push(v); X.plotSet(0, q.map((v) => [+(v * 100).toFixed(0), +pcur(v).pt.toFixed(1)])); X.plotSet(1, q.map((v) => [+(v * 100).toFixed(0), +pcur(v).pv.toFixed(1)])); if (mz) X.plotSet(2, mz.pu.pts.filter((p) => p.h > 0).map((p) => [Math.round(p.q * 100), +p.pv.toFixed(1)])); return; }
    if (view === "air") { const a = mz.ai, T1 = a.ton + a.toff, tm = Math.min(4 * T1, 3600), pts = []; for (let i = 0; i <= 160; i++) { const t = i / 160 * tm, u = (t % T1); pts.push([+t.toFixed(1), +(u < a.ton ? a.p - 0.5 + 0.5 * u / a.ton : a.p - 0.5 * (u - a.ton) / a.toff).toFixed(3)]); }
      X.chartCfg({ x: "Хугацаа, с (үйлдвэрлэл зогссон)", y: "Ресиверийн даралт, бар(g)", type: "line", series: [{ n: "Ачаалал/сул туршилт", c: "#0891b2" }], lines: [{ y: a.p, n: "Сул (unload)", c: "#64748b" }, { y: a.p - 0.5, n: "Ачаалал (load)", c: "#64748b" }], xr: [0, +tm.toFixed(0)], yr: null }); X.plotSet(0, pts); return; }
    if (view === "heat") { const he = mz.he, pts = []; for (let T = 100; T <= +P.tfg; T += 5) pts.push([T, +(0.9 * 0.55 * he.Qf * 1.08 * Math.max(0, +P.tfg - T)).toFixed(1)]);
      X.chartCfg({ x: "Экономайзерын гаралтын утааны температур, °C", y: "Ашигласан дулаан, кВт", type: "line", series: [{ n: "Q = ṁ·c_p·ΔT·ε", c: "#ea580c" }], lines: [{ x: 130, n: "Хүчлийн шүүдэр цэг", c: "#b91c1c" }, { x: he.Tout, n: "Сонгосон", c: "#15803d" }], xr: [100, Math.max(110, +P.tfg)], yr: null }); X.plotSet(0, pts); return; }
    if (view === "rank" || view === "led") { const ms = view === "led" ? mz.L.filter((m) => m.k === "led") : mz.L, cols = ["#2563eb", "#0891b2", "#06b6d4", "#eab308", "#ea580c", "#f59e0b"];
      X.chartCfg({ x: "Жил", y: "Хуримтлагдсан хорогдуулсан мөнгөн урсгал, сая ₮", type: "line", series: ms.map((m) => ({ n: m.n, c: cols[mz.L.indexOf(m)] })), lines: [{ y: 0, n: "Эргэн төлөгдөх", c: "#475569" }], xr: [0, 15], yr: null });
      ms.forEach((m, i) => { const pts = []; let c = -m.cap; for (let t = 0; t <= Math.min(15, m.life); t++) { if (t > 0) c += m.S / Math.pow(1 + +P.r / 100, t); pts.push([t, +c.toFixed(2)]); } X.plotSet(i, pts); }); return; }
    X.chartCfg({ x: "", y: "МВт·ц/жил", type: "line", series: [], lines: [], xr: null, yr: null });
  }
  const row = (a, b, el, th, S, cap, pb, npv, co2) => X.row([a, b, el, th, S, cap, pb, npv, co2]);
  const f1 = (v) => (Number.isFinite(v) ? +nf(v, 1) : "—");
  function finishScan() {
    const a = mz.ai, cls = [[0, 1, "< 1 мм"], [1, 2, "1–2 мм"], [2, 3, "2–3 мм"], [3, 99, "≥ 3 мм"]]; scanned = true; anim = null; det.visible = false; view = "air"; setChart(); X.step(2);
    cls.forEach(([lo, hi, n]) => { const d = a.ds.filter((q) => q >= lo && q < hi), qq = sum(d.map((q) => qOr(q, a.p))), e = qq * spc(a.p) * H() / 1000; if (d.length) row("Алдагдал (ultrasonic)", `${n}: ${d.length} ш, ${nf(qq, 1)} л/с`, f1(e), "—", f1(e * mz.ce), "—", "—", "—", f1(e * GRID_CO2)); });
    X.bars([["Компрессорын чадамж, л/с", +nf(a.cap, 0), "#2563eb"], ["Алдагдал (тооцоо), л/с", +nf(a.Q, 0), "#f43f5e"], ["Алдагдал (туршилт), л/с", +nf(a.meas * a.cap, 0), "#be123c"]]);
    X.result(`<b>Шахсан агаар:</b> ${a.ds.length} алдагдал, нийт <b>${nf(a.Q, 1)} л/с</b> (${nf(a.Q / a.cap * 100, 1)} % чадамжийн${a.sat ? " — даралт унах түвшинд!" : ""}); ачаалал/сул туршилт t<sub>ач</sub> = ${nf(a.ton, 0)} с, t<sub>сул</sub> = ${nf(a.toff, 0)} с → <b>${nf(a.meas * 100, 1)} %</b>. Алдагдлын энерги ${grp(a.El)} МВт·ц/жил (${nf(a.El / Math.max(1e-9, a.Ec) * 100, 0)} % компрессорын); 85 %-ийг засвал ${nf(a.rep * mz.ce, 1)} сая ₮/жил. Даралтыг ${nf(a.dpe, 2)} бараар бууруулбал нэмж ${grp(a.dpI)} МВт·ц (${nf(a.dpI / Math.max(1e-9, a.Ec - a.rep) * 100, 1)} %)${+P.pbar - +P.dp < 6 ? " — 6 бар(g)-аас доош буулгах боломжгүй тул хязгаарлав" : ""}.`);
  }
  const I = {
    title: "Үйлдвэрийн эрчим хүчний аудит (ISO 50002): Sankey тэнцэл, VFD, шахсан агаарын алдагдал, LED, хаягдал дулаан, NPV эрэмбэ",
    goal: "Үйлдвэрийн <b>энергийн тэнцэл</b>-ийг (цахилгаан + нүүрс) <b>Sankey</b> диаграммаар байгуулж хамгийн их хэрэглэгч ба алдагдлыг тодорхойлох; насосны <b>давтамж хувиргагч</b>-ийн хэмнэлтийг системийн муруй ба ажлын цэгийн хуваарилалтаар тооцох; <b>шахсан агаарын алдагдал</b>-ыг ultrasonic хайлт ба ачаалал/сул туршилтаар үнэлэх; <b>LED</b> ба <b>хаягдал дулаан</b>-ы боломжийг үнэлэх; арга хэмжээг <b>NPV, эргэн төлөгдөх хугацаа</b>-гаар эрэмбэлж <b>харилцан нөлөө</b>-г тооцох.",
    kit: ["Гурван фазын чадлын анализатор (IEC 61000-4-30 A анги), хавчаар гүйдэл мэдрэгч", "Хэт авианы урсгал хэмжигч, ultrasonic алдагдал илрүүлэгч", "Шаталтын хийн анализатор (O₂, CO, T), дулааны камер", "Люксметр, өгөгдөл бичигч (data logger)"],
    theory: "<p><b>ISO 50002 аудит:</b> хамрах хүрээ → өгөгдөл цуглуулах → хэмжилт → тэнцэл (оролт = ашигтай + алдагдал) → арга хэмжээ → эдийн засаг → тайлан. Sankey диаграммд урсгалын өргөн энергитэй пропорциональ.</p>" +
      "<p><b>Насос:</b> систем H<sub>с</sub>(q) = h<sub>s</sub> + (1 − h<sub>s</sub>)q², насосны муруй H = 1.25n² − 0.25q². Дроссельд n = 1, хаалт илүү напорыг шатаана; VFD-д n² = [h<sub>s</sub> + (1.25 − h<sub>s</sub>)q²]/1.25 (ижил төстэй байдлын хууль Q ∝ n, H ∝ n², P ∝ n³ — статик напоргүй үед). P = ρgQH/η(q/n).</p>" +
      "<p><b>Шахсан агаар:</b> нүхээр гарах хязгаарын (choked) урсгал ṁ = C<sub>d</sub>A·p<sub>0</sub>·√(γ/RT)·(2/(γ+1))<sup>(γ+1)/2(γ−1)</sup>, C<sub>d</sub> = 0.65. Ачаалал/сул туршилт: алдагдлын хувь = t<sub>ач</sub>/(t<sub>ач</sub> + t<sub>сул</sub>). Хувийн чадал ∝ ln(p<sub>abs</sub>/p<sub>атм</sub>) — 1 бар бууруулахад ≈ 6–8 %.</p>" +
      "<p><b>Гэрэлтүүлэг:</b> E = nΦ·MF·UF/A. <b>Экономайзер:</b> Q = ε·ṁ<sub>утаа</sub>c<sub>p</sub>(T<sub>утаа</sub> − T<sub>гарах</sub>), T<sub>гарах</sub> ≥ 140 °C (хүхрийн хүчлийн шүүдэр цэг ≈ 130 °C). <b>Эдийн засаг:</b> NPV = −I + S·[1 − (1 + r)<sup>−n</sup>]/r, эргэн төлөгдөх = I/S. Харилцан нөлөө: алдагдал засахад компрессорын дулаан багасна, LED-ийн дулаан багасахад халаалт нэмэгдэнэ. Тариф, нүүрсний үнэ, CO₂ коэффициент — сургалтын утга.</p>",
    safety: "Мотор, VFD дээр ажиллахын өмнө LOTO хийж, VFD-ийн конденсаторын цэнэг алга болохыг (≥ 5 мин) хэмжиж шалга. Шахсан агаарыг биед бүү чиглүүл — арьсаар нэвтэрч эмболи үүсгэнэ. Компрессорын өрөөнд чихэвч (> 85 дБ). Утааны хийн датчик халуун, CO хортой. Өндөр таазны гэрэлд зөвхөн өргөх тавцангаар (MEWP), хамгаалах бүстэй.",
    steps: ["Энергийн тэнцэл ба Sankey-г байгуулж томоохон хэрэглэгч, алдагдлыг тодорхойлно", "Насосны ажлын цэгүүдийг хэмжиж дроссель ↔ VFD хэмнэлтийг тооцно", "Шахсан агаарын алдагдлыг ultrasonic хайлт, ачаалал/сул туршилтаар үнэлнэ", "LED ба хаягдал дулааны (экономайзер, компрессор) боломжийг үнэлнэ", "Арга хэмжээг NPV, эргэн төлөгдөх хугацаагаар эрэмбэлж харилцан нөлөөг тооцно"],
    params: [
      { k: "hrs", n: "Ажлын цаг", u: "ц/жил", min: 2000, max: 8760, step: 100, v: 6000 },
      { k: "tar", n: "Цахилгааны тариф", u: "₮/кВт·ц", min: 100, max: 400, step: 5, v: 230 },
      { k: "coal", n: "Нүүрсний үнэ", u: "₮/т", min: 40000, max: 250000, step: 5000, v: 90000 },
      { k: "r", n: "Хорогдуулах хүү", u: "%", min: 4, max: 20, step: 1, v: 12 },
      { k: "pump", n: "Насосны мотор", u: "кВт", min: 11, max: 250, step: 1, v: 75 },
      { k: "duty", n: "Урсгалын профайл", opts: [["const", "Тогтмол (≈100 %)"], ["var", "Хувьсах (40–100 %)"], ["low", "Ихэвчлэн бага (40–70 %)"]], v: "var" },
      { k: "hs", n: "Статик напорын хувь", u: "%", min: 0, max: 80, step: 5, v: 30 },
      { k: "comp", n: "Компрессор", u: "кВт", min: 15, max: 250, step: 5, v: 90 },
      { k: "nleak", n: "Алдагдлын тоо", u: "ш", min: 0, max: 150, step: 1, v: 25 },
      { k: "dleak", n: "Нүхний дундаж диаметр", u: "мм", min: 0.5, max: 5, step: 0.1, v: 1.4 },
      { k: "pbar", n: "Сүлжээний даралт", u: "бар(g)", min: 5, max: 10, step: 0.5, v: 8 },
      { k: "dp", n: "Даралт бууруулах", u: "бар", min: 0, max: 2, step: 0.25, v: 1 },
      { k: "lamp", n: "Одоогийн гэрэлтүүлэгч", opts: Object.keys(LAMP).map((k) => [k, LAMP[k].n]), v: "mh" },
      { k: "nlamp", n: "Гэрэлтүүлэгчийн тоо", u: "ш", min: 20, max: 400, step: 10, v: 120 },
      { k: "sens", n: "Хөдөлгөөн/өдрийн гэрлийн мэдрэгч", bool: true, v: true },
      { k: "boil", n: "Уурын зуух", u: "МВт", min: 1, max: 10, step: 0.5, v: 2 },
      { k: "tfg", n: "Утааны хийн температур", u: "°C", min: 160, max: 320, step: 5, v: 240 },
    ],
    actions: [{ k: "bal", n: "Энергийн тэнцэл (Sankey)", pri: true, icon: "board" }, { k: "vfd", n: "Насос: дроссель ↔ VFD", icon: "zap" }, { k: "scan", n: "Агаарын алдагдал хайх", icon: "play" }, { k: "led", n: "LED гэрэлтүүлэг", icon: "zap" }, { k: "heat", n: "Хаягдал дулаан", icon: "flame" }, { k: "rank", n: "NPV эрэмбэ", icon: "board" }, { k: "new", n: "Шинэ цех (seed)", icon: "shuffle" }],
    chart: { x: "", y: "", type: "line", series: [] },
    cols: ["Арга хэмжээ / хэмжилт", "Үзүүлэлт", "Цахилгаан, МВт·ц/жил", "Түлш, МВт·ц/жил", "Хэмнэлт, сая ₮/жил", "Хөрөнгө, сая ₮", "Эргэн төлөгдөх, жил", "NPV, сая ₮", "CO₂, т/жил"],
    view: { pos: [0.3, 6.0, 12.5], target: [0, 1.3, -0.4] },
    reset() { seed = newSeed(); placeLeaks(); mz = measures(); view = "bal"; after = false; anim = null; scanned = false; vis = { vfd: false, led: false, eco: false }; det.visible = false; setChart(); look(); X.result(null); },
    onParam() { if (anim) { anim = null; det.visible = false; } mz = measures(); after = false; vis = { vfd: false, led: false, eco: false }; scanned = false; if (view !== "bal") { view = "bal"; } setChart(); look(); },
    onAction(k) {
      if (anim && k !== "scan") { anim = null; det.visible = false; }
      mz = measures();
      if (k === "bal") { view = "bal"; after = false; setChart(); X.step(0); const b = balance(false), tot = sum(b.src.map((s) => s[1]));
        b.dst.forEach((d) => row("Тэнцэл", `${d[0]} · ${nf(d[1] / tot * 100, 1)} %`, d[3] === 0 ? Math.round(d[1]) : "—", d[3] === 1 ? Math.round(d[1]) : "—", f1(d[1] * (d[3] ? mz.cf : mz.ce)), "—", "—", "—", Math.round(d[1] * (d[3] ? COAL_CO2 : GRID_CO2))));
        X.bars(b.dst.map((d) => [d[0], Math.round(d[1]), d[2]])); const big = b.dst.slice().sort((p, q) => q[1] - p[1]);
        X.result(`<b>Суурь тэнцэл:</b> цахилгаан ${grp(b.src[0][1])} МВт·ц, нүүрс ${grp(b.src[1][1])} МВт·ц (${grp(b.src[1][1] / COAL_LHV)} т). Хамгийн их урсгал: ${big.slice(0, 3).map((d) => `${d[0]} ${nf(d[1] / tot * 100, 0)} %`).join(", ")}. Зуухны ашигт үйлийн коэффициент <b>${nf(mz.he.eta * 100, 1)} %</b> (утааны алдагдал ${nf(mz.he.fl * 100, 1)} %), шахсан агаарын ${nf(mz.ai.El / Math.max(1e-9, mz.ai.Ec) * 100, 0)} % нь алдагдал. Хэмжилтийг эдгээр урсгал дээр төвлөрүүлнэ.`); }
      else if (k === "vfd") { view = "vfd"; vis.vfd = true; di = 0; setChart(); X.step(1); const pu = mz.pu;
        pu.pts.filter((p) => p.h > 0).forEach((p) => row("Насос", `q ${nf(p.q * 100, 0)} %, ${grp(p.h)} ц: ${nf(p.pt, 1)} → ${nf(p.pv, 1)} кВт (n ${nf(p.n, 2)})`, f1((p.pt - p.pv) * p.h / 1000), "—", f1((p.pt - p.pv) * p.h / 1000 * mz.ce), "—", "—", "—", f1((p.pt - p.pv) * p.h / 1000 * GRID_CO2)));
        const m = mz.L[0]; X.bars([["Дроссель, МВт·ц", +nf(pu.Et, 0), "#dc2626"], ["VFD, МВт·ц", +nf(pu.Ev, 0), "#16a34a"]]);
        X.result(`<b>Насос ${P.pump} кВт, ${(DUTY[P.duty] ? { const: "тогтмол", var: "хувьсах", low: "бага" }[P.duty] : "")} урсгал, статик напор ${P.hs} %:</b> дроссельтэй ${grp(pu.Et)} → VFD ${grp(pu.Ev)} МВт·ц/жил, хэмнэлт <b>${nf(pu.save / Math.max(1e-9, pu.Et) * 100, 1)} %</b> (${nf(m.S, 1)} сая ₮/жил), хөрөнгө ${nf(m.cap, 1)} сая ₮ → эргэн төлөгдөх ${Number.isFinite(m.pb) ? nf(m.pb, 1) + " жил" : "—"}, NPV ${nf(m.npv, 1)} сая ₮. ${+P.hs >= 50 ? "Статик напор их тул кубын хууль биелэхгүй — хэмнэлт хязгаарлагдмал." : "Статик напор бага үед P ≈ n³ тул бага урсгалд хэмнэлт их."}`); }
      else if (k === "scan") { if (anim) { finishScan(); return; } view = "air"; anim = { t: 0, dur: 4 }; det.visible = true; scanned = false; X.note && X.note("Ultrasonic илрүүлэгчээр магистраль дагуу хайж байна…"); }
      else if (k === "led") { view = "led"; vis.led = true; look(); setChart(); X.step(3); const li = mz.li, m = mz.L[3];
        row("Гэрэлтүүлэг", `${li.L.n} → LED: ${nf(li.luxO, 0)} → ${nf(li.luxN, 0)} лк`, f1(li.Eo - li.En), f1(-li.pen), f1(m.S), f1(m.cap), Number.isFinite(m.pb) ? f1(m.pb) : "—", f1(m.npv), f1(m.co2));
        X.bars([["Хуучин, МВт·ц", +nf(li.Eo, 0), "#f59e0b"], ["LED, МВт·ц", +nf(li.En, 0), "#16a34a"], ["Хуучин, лк", +nf(li.luxO, 0), "#fcd34d"], ["LED, лк", +nf(li.luxN, 0), "#86efac"]]);
        X.result(`<b>LED:</b> ${P.nlamp} × ${li.L.n} (${li.L.w} Вт) → LED ${li.L.led} Вт${P.sens ? ", мэдрэгчээр цаг −30 %" : ""}: ${grp(li.Eo)} → ${grp(li.En)} МВт·ц/жил, дундаж гэрэлтүүлэг ${nf(li.luxO, 0)} → ${nf(li.luxN, 0)} лк. Чийдэн солих зардал −${nf(li.maint / 1e6, 1)} сая ₮/жил. <b>Харилцан нөлөө:</b> гэрлийн дулаан багассанаар халаалтын улиралд ${grp(li.pen)} МВт·ц нүүрс нэмэгдэнэ. Эргэн төлөгдөх ${Number.isFinite(m.pb) ? nf(m.pb, 1) : "—"} жил, NPV ${nf(m.npv, 1)} сая ₮.`); }
      else if (k === "heat") { view = "heat"; vis.eco = true; look(); setChart(); X.step(3); const he = mz.he, e = mz.L[4], c = mz.L[5];
        row("Хаягдал дулаан", `Экономайзер: ${P.tfg} → ${he.Tout} °C, ${nf(he.Qr * 1000, 0)} кВт, η ${nf(he.eta * 100, 1)} → ${nf(he.eta2 * 100, 1)} %`, "—", f1(he.ecoF), f1(e.S), f1(e.cap), Number.isFinite(e.pb) ? f1(e.pb) : "—", f1(e.npv), f1(e.co2));
        row("Хаягдал дулаан", `Компрессор: ${nf(+P.comp * 0.56, 0)} кВт дулаан × халаалтын улирал`, "—", f1(he.hrF), f1(c.S), f1(c.cap), Number.isFinite(c.pb) ? f1(c.pb) : "—", f1(c.npv), f1(c.co2));
        X.bars([["Экономайзер NPV", +nf(e.npv, 1), e.npv >= 0 ? "#16a34a" : "#dc2626"], ["Компрессорын дулаан NPV", +nf(c.npv, 1), c.npv >= 0 ? "#16a34a" : "#dc2626"]]);
        X.result(`<b>Хаягдал дулаан:</b> экономайзер утааг ${P.tfg} → ${he.Tout} °C хөргөж ${nf(he.Qr * 1000, 0)} кВт ашиглана, зуухны η ${nf(he.eta * 100, 1)} → ${nf(he.eta2 * 100, 1)} %, нүүрс −${grp(he.ecoF / COAL_LHV)} т/жил; эргэн төлөгдөх ${Number.isFinite(e.pb) ? nf(e.pb, 1) : "—"} жил. Компрессорын тосны хөргөлтөөс ≈ 75 % дулааныг халаалтад ашиглавал −${grp(he.hrF / COAL_LHV)} т/жил, эргэн төлөгдөх ${Number.isFinite(c.pb) ? nf(c.pb, 1) : "—"} жил. Нүүрс хямд (${grp(+P.coal)} ₮/т) үед дулааны арга хэмжээний эргэн төлөгдөлт удаан — CO₂ (${grp(e.co2 + c.co2)} т/жил) ба агаарын бохирдлын ач холбогдлыг тусад нь үнэл.`); }
      else if (k === "rank") { view = "rank"; after = true; vis = { vfd: true, led: true, eco: true }; look(); setChart(); X.step(4); const L = mz.L.slice().sort((p, q) => q.npv - p.npv), Is = mz.I;
        L.forEach((m, i) => row(`${i + 1}. ${m.n}`, `SIR ${m.cap > 0 ? nf(m.S * ann(m.life) / m.cap, 2) : "∞"} · ${m.life} жил`, f1(m.el), f1(m.th), f1(m.S), f1(m.cap), Number.isFinite(m.pb) ? f1(m.pb) : "—", f1(m.npv), f1(m.co2)));
        const sS = sum(mz.L.map((m) => m.S)); row("Нийт (харилцан нөлөөтэй)", `Давхар тооцоо −${nf(sS - Is.S, 1)} сая ₮/жил`, f1(Is.el), f1(Is.th), f1(Is.S), f1(Is.cap), Is.S > 0 ? f1(Is.cap / Is.S) : "—", "—", f1(Is.co2));
        X.bars(L.map((m) => [m.n, +nf(m.npv, 1), m.npv >= 0 ? "#16a34a" : "#dc2626"]));
        const pos = L.filter((m) => m.npv > 0);
        X.result(`<b>Эрэмбэ (NPV, r = ${P.r} %):</b> ${L.map((m) => `${m.n} ${nf(m.npv, 1)}`).join(" › ")} сая ₮. NPV > 0: ${pos.length} арга хэмжээ. Тус тусын хэмнэлтийн нийлбэр ${nf(sS, 1)} ↔ <b>харилцан нөлөөтэй ${nf(Is.S, 1)} сая ₮/жил</b> — алдагдал засахад даралт бууруулах ба компрессорын дулааны хэмнэлт багасна, LED халаалтыг нэмнэ. Нийт CO₂ −${grp(Is.co2)} т/жил; Sankey «дараах» төлөвт шилжив.`); }
      else if (k === "new") { seed = newSeed(); placeLeaks(); mz = measures(); scanned = false; if (view === "air") { view = "bal"; } setChart(); }
      dirty = true;
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); tt += dt;
      const c = vis.vfd && mz ? mz.pu.pts[di] : null; if (vis.vfd && mz) { const nx = Math.floor(tt / 1.6) % 7; if (nx !== di) { di = nx; dirty = true; } }
      const n = c ? c.n : 1; cpl.rotation.x -= dt * 25 * n; hw.rotation.y = c ? 0 : -1.4; // VFD-д хаалт бүрэн нээлттэй
      if (anim) { anim.t += dt; const u = clamp(anim.t / anim.dur, 0, 1), x = lerp(0.6, -6.8, u); det.position.set(x, 1.85, -2.72); for (let i = 0; i < NLV; i++) { const q = lkPos[i]; if (i < +P.nleak && q.x >= x) putE(tags, i, q.x, q.y - 0.15, q.z + 0.07); else hide(tags, i); } tags.instanceMatrix.needsUpdate = true; if (u >= 1) finishScan(); }
      else { for (let i = 0; i < NLV; i++) { const q = lkPos[i]; if (scanned && i < +P.nleak) putE(tags, i, q.x, q.y - 0.15, q.z + 0.07); else hide(tags, i); } tags.instanceMatrix.needsUpdate = true; }
      for (let i = 0; i < NLV * 4; i++) { const L = (i / 4) | 0, q = lkPos[L]; if (!q || L >= +P.nleak) { hide(spray, i); continue; } const s = ((tt * 2.2 + (i % 4) * 0.25) % 1) * q.b * 0.5; putE(spray, i, q.x + Math.cos(q.a) * s, q.y + Math.sin(q.a) * s * 0.6, q.z + 0.05 + s * 0.4); }
      spray.instanceMatrix.needsUpdate = true;
      const a = mz ? mz.ai : null; if (a && scanned) { const T1 = a.ton + a.toff, u = ((tt / 3) % 1) * T1, p = u < a.ton ? a.p - 0.5 + 0.5 * u / a.ton : a.p - 0.5 * (u - a.ton) / a.toff; ng.rotation.z = -(p / 12) * 4.7 + 2.35; } else ng.rotation.z = -(+P.pbar / 12) * 4.7 + 2.35;
      const Te = vis.eco && mz ? mz.he.Tout : +P.tfg; flue.material.color.copy(X.col(Te > 200 ? "#f97316" : "#94a3b8"));
      for (let i = 0; i < 14; i++) { const u = (tt * 0.35 + i / 14) % 1, sc = 0.6 + u * 2.5; putE(flue, i, 5.5 + u * 0.5, 3.4 + u * 1.4, 1.3 - u * 0.3, 0, 0, 0, sc, sc, sc); } flue.instanceMatrix.needsUpdate = true;
      if (dirty && g8(dt)) drawBoard();
    },
    read() { if (!mz) return []; const b = balance(after); return [["Цахилгаан", grp(b.src[0][1]), "МВт·ц/жил"], ["Нүүрс", grp(b.src[1][1]), "МВт·ц/жил"], ["Зуухны η", nf((after ? mz.he.eta2 : mz.he.eta) * 100, 1), "%"], ["Агаарын алдагдал", nf(mz.ai.Q, 1), "л/с"], ["Хэмнэлт (нийт)", nf(mz.I.S, 1), "сая ₮/жил"]]; },
    busy: () => !!anim,
    snap: () => ({ seed, view, after, scanned, vis: { ...vis } }),
    load(s) {
      if (!s) return; const ns = (+s.seed >>> 0) || seed; if (ns !== seed) { seed = ns; placeLeaks(); } anim = null; det.visible = false;
      mz = measures(); view = oneOf(s.view, ["bal", "vfd", "air", "led", "heat", "rank"], "bal"); after = !!s.after; scanned = !!s.scanned; const v = s.vis || {}; vis = { vfd: !!v.vfd, led: !!v.led, eco: !!v.eco };
      if (view === "air" && !scanned) view = "bal"; setChart(); look();
    },
    dispose() {},
  };
  return I;
};

L.sim("neng", (X, mode, sub) => (M[mode] || M.pv)(X, sub));
})();
