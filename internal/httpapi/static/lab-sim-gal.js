/* surgalt.mn — сансар судлалын хөдөлгүүр «gal»: «Галактикийн судалгаа» салбарын эхний 9 лаборатори (galaxies-1 … galaxies-9).
   Сансрын kit (lab-sim-spk.js → window.SGSpace) дээр: дотуур нь нисэж болох цэгэн галактик, бодит каталогийн өгөгдөл, одон орон судлаачийн хэмжих аргууд.
     m01 — Сүүн зам: бөмбөрцөг бөөгнөрлөөр төвийн зайг олох (Шеплийн арга)   m06 — төв: Sgr A*-ийн хувийн хөдөлгөөн (VLBA) → Нарны хурд, галактик жил
     m02 — бүтэц: нягтын зонд (диск, товгор, хүрээ; h_R, h_z)                 m07 — эргэлт: Hα шугамын Доплерийн шилжилтээр эргэлтийн муруй
     m03 — спираль: гар «ороогдох» бэрхшээл ба нягтын долгион                 m08 — масс: дагуул галактикуудын хурдаар M(<R), харанхуй матери
     m04 — эллипс: Хабблын En анги, де Вокулёрын r^¼ хууль                    m09 — гэрэлтэлт: m → M → L, Талли–Фишерийн хамаарал
     m05 — жигд бус (LMC): цефеидийн үе–гэрэлтэлтийн хамаарлаар зай
   Тоон өгөгдлийн эх сурвалж: Harris (2010) бөмбөрцөг бөөгнөрлийн каталог; McMillan (2017) Сүүн замын массын загвар; Reid & Brunthaler (2004) Sgr A*-ийн хувийн хөдөлгөөн, GRAVITY (2019) R₀;
   Benedict нар (2007) цефеидийн P–L; Pietrzyński нар (2019) LMC-ийн зай; Begeman (1989) NGC 3198; NED/RC3 галактикийн хэмжээ, зай. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const KPC = C.PC * 1e3, MPC = C.PC * 1e6;
const KMS = 1.0227e-3;      // 1 км/с = 1.0227×10⁻³ кпк/сая жил
const GK = 4.30091e-6;      // G, кпк·(км/с)²/M☉
const CKM = 299792.458;     // гэрлийн хурд, км/с
const nz = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + 0.37) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };   // тодорхой «багажийн шуугиан» −1…1
const SPD = (list, unit) => list.map((v) => [v, v === 0 ? "Зогсоох" : v + " " + unit]);
const rdir = (rnd, o) => { const a = rnd() * TAU, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c); o[0] = s * Math.cos(a); o[1] = c; o[2] = s * Math.sin(a); return o; };
const lin = (pts) => { const n = pts.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null; const a = (n * sxy - sx * sy) / d; return { a, b: (sy - a * sx) / n }; };
const free = (o) => { if (!o) return; o.removeFromParent?.(); o.traverse?.((m) => { if (m.isPoints) m.geometry?.dispose?.(); m.material?.dispose?.(); }); };
// cloud(S, n, seed, f(o, rnd, i) → o = [x, y, z, r, g, b, хэмжээ], opts) — өөрийн тархалттай гэрэлт цэгүүд (S.points)
function cloud(S, n, seed, f, po) {
  const rnd = SP.rng(seed), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), sz = new Float32Array(n), o = [0, 0, 0, 1, 1, 1, 1];
  for (let i = 0; i < n; i++) { f(o, rnd, i); pos[i * 3] = o[0]; pos[i * 3 + 1] = o[1]; pos[i * 3 + 2] = o[2]; pc[i * 3] = o[3]; pc[i * 3 + 1] = o[4]; pc[i * 3 + 2] = o[5]; sz[i] = o[6]; }
  return S.points(pos, pc, sz, po || {});
}
// алсын галактикуудын дэвсгэр (галактик хоорондын орон зайд одот тэнгэр байхгүй)
function deepSky(S, R, n, seed) {
  const d = [0, 0, 0]; S.V.scene.background = new S.T.Color(0x000000);   // sky: false үед канвас тунгалаг үлддэг (kit) → хар дэвсгэр
  return cloud(S, S.lo ? Math.round(n / 3) : n, seed, (o, rnd) => { rdir(rnd, d); const k = 0.12 + Math.pow(rnd(), 5) * 1.1, w = rnd() < 0.6; o[0] = d[0] * R; o[1] = d[1] * R; o[2] = d[2] * R; o[3] = k; o[4] = k * (w ? 0.82 : 0.9); o[5] = k * (w ? 0.6 : 1.15); o[6] = R * (0.0016 + Math.pow(rnd(), 6) * 0.005); }, { gain: 0.7, clamp: [1, 4.5], floor: 0.5 });
}
// жижиг, бодит хэмжээтэй «зангуу» биет: шошго, дарж сонгох, нислэгийн хурдны тулгуур (ойртоход гялбаа цэг хэвээр)
function anchor(S, k, n, pos, ext, color, prio) { const b = S.body({ k, n, r: ext * 2e-5, pos, proc: "flat", flat: true, color: color || "#ffe6b8", prio: prio || 0 }); b.rExt = ext; return b; }
const dim = (b, s, k, ext) => { const u = b.glint?.material?.uniforms; if (u) { u.uS.value *= s; u.uK.value = k; } if (ext) b.rExt = ext; return b; };   // одны гялбааг жижигрүүлэх (галактикийн масштабт хэт том)
const camPos = (S, out) => out.copy(S.V.camera.position).sub(S.root.position);   // камерын орчлонгийн координат

const MODES = {};

/* ======================= m01 — Сүүн зам галактик: Шеплийн арга ======================= */
const R0 = 8.2;   // Нар — галактикийн төвийн зай, кпк (GRAVITY 2019: 8.18; энд 8.2)
// Harris (2010): нэр, l°, b°, Нарнаас зай (кпк)
const GCL = [["M4", 350.97, 15.97, 2.2], ["M22", 9.89, -7.55, 3.2], ["47 Tuc", 305.89, -44.89, 4.5], ["ω Cen", 309.1, 14.97, 5.2], ["M13", 59.01, 40.91, 7.1], ["M5", 3.86, 46.8, 7.5],
  ["M3", 42.22, 78.71, 10.2], ["M15", 65.01, -27.31, 10.4], ["M92", 68.34, 34.86, 8.3], ["M2", 53.37, -35.77, 11.5], ["M10", 15.14, 23.08, 4.4], ["M80", 352.67, 19.46, 10],
  ["M62", 353.57, 7.32, 6.8], ["M19", 356.87, 9.38, 8.8], ["M14", 21.32, 14.81, 9.3], ["M69", 1.72, -10.27, 8.8], ["M54", 5.61, -14.09, 26.5], ["M55", 8.79, -23.27, 5.4],
  ["M30", 27.18, -46.84, 8.1], ["M53", 332.96, 79.76, 17.9], ["M68", 299.63, 36.05, 10.3], ["M72", 35.16, -32.68, 17], ["M75", 20.3, -25.75, 20.9], ["M79", 227.23, -29.35, 12.9],
  ["NGC 2808", 282.19, -11.25, 9.6], ["NGC 362", 301.53, -46.25, 8.6], ["NGC 1851", 244.51, -35.03, 12.1], ["NGC 6388", 345.56, -6.74, 9.9], ["NGC 6441", 353.53, -5.01, 11.6], ["NGC 5897", 342.95, 30.29, 12.5],
  ["NGC 6284", 358.35, 9.94, 15.3], ["NGC 6356", 6.72, 10.22, 15.1], ["NGC 6229", 73.64, 40.31, 30.5], ["NGC 5824", 332.56, 22.07, 32.1], ["NGC 6426", 28.09, 16.23, 20.6], ["NGC 6453", 355.72, -3.87, 11.6],
  ["NGC 6569", 0.48, -6.68, 10.9], ["NGC 6934", 52.1, -18.89, 15.6], ["NGC 7006", 63.77, -19.41, 41.2], ["NGC 2419", 180.37, 25.24, 82.6]];
// галактикийн координат (Нарнаас) → үзэгдэл: төв = эх, Нар = (−R0, 0, 0), Y = галактикийн хойд туйл, l = 90° нь −Z
const galXYZ = (l, b, d) => { const cb = Math.cos(b * D2R); return [-R0 + d * cb * Math.cos(l * D2R), d * Math.sin(b * D2R), -d * cb * Math.sin(l * D2R)]; };
const OMEGA = (r, v, rc) => (v * KMS) / Math.sqrt(r * r + rc * rc);   // рад/сая жил (kit-ийн хавтгай муруй)
MODES.m01 = { title: "Сүүн зам галактик", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.02, far: 3000, clock: { show: true, rate: 0 }, bloom: 0.9 }, make(S, X) {
  const T = S.T, N = GCL.length;
  const gal = S.galaxy({ type: "barred", r: 16, n: S.lo ? 16000 : 70000, arms: 4, wind: 4.4, bulge: 0.2, thick: 0.03, seed: 11, rot: { v: 225 * KMS, rc: 1 / 16 } }); gal.g.rotation.y = 0.47;
  deepSky(S, 1200, 1500, 5);
  const sgr = S.blackHole({ k: "sgra", n: "Галактикийн төв (Sgr A*)", rs: 4e-10, disk: false, prio: 5 });
  const sun = dim(S.star({ k: "sun", n: "Нар", r: 2.3e-11, pos: [-R0, 0, 0], temp: 5772, light: false, corona: false, prio: 9 }), 0.4, 1.6, 0.5);
  const lmcP = galXYZ(280.5, -32.9, 50), smcP = galXYZ(302.8, -44.3, 62);
  S.galaxy({ type: "irregular", r: 4.3, n: S.lo ? 2500 : 9000, pos: lmcP, seed: 21, tilt: [35, 10] }); S.galaxy({ type: "irregular", r: 2.2, n: S.lo ? 1200 : 4000, pos: smcP, seed: 22, tilt: [-20, 40] });
  anchor(S, "lmc", "Их Магелланы үүл", lmcP, 4.3, "#bcd0ff", 3); anchor(S, "smc", "Бага Магелланы үүл", smcP, 2.2, "#bcd0ff", 2);
  const gcs = GCL.map((g, i) => { const b = anchor(S, "gc" + i, g[0], galXYZ(g[1], g[2], g[3]), 0.05, "#ffe9c4", /^M|47|ω/.test(g[0]) ? 1 : 0); b.gi = i; return b; });
  // бөөгнөрөл бүрийн одод (Пламмерын тархалт, a = 4 пк)
  { const per = S.lo ? 40 : 110, d = [0, 0, 0];
    cloud(S, N * per, 77, (o, rnd, i) => { const p = gcs[Math.floor(i / per)].pos, rr = Math.min(0.05, 0.004 / Math.sqrt(Math.pow(Math.max(rnd(), 1e-4), -2 / 3) - 1)); rdir(rnd, d);
      const bl = rnd() < 0.12, k = 0.7 + Math.pow(rnd(), 4) * 3; o[0] = p.x + d[0] * rr; o[1] = p.y + d[1] * rr; o[2] = p.z + d[2] * rr; o[3] = k * (bl ? 0.75 : 1); o[4] = k * (bl ? 0.85 : 0.84); o[5] = k * (bl ? 1 : 0.62); o[6] = 0.0006 + rnd() * 0.0009; }, { gain: 0.9, clamp: [1.1, 7] }); }
  const sunOrb = S.circle(R0, { color: "#ffd166", opacity: 0.35, n: 200 }), grid = S.grid({ r: 20, rings: [5, 10, 15, 20], spokes: 12, color: "#3d5a8c", opacity: 0.3 });
  const cen = new T.Vector3(), cenLine = S.line([[0, 0, 0], [1, 0, 0]], { color: "#f472b6", opacity: 0.9 }); cenLine.visible = false;
  let sel = gcs[5], t = 0, done = new Map(), R0est = null, cenOn = false;
  const selMark = S.mark(() => sel.pos, "▼", { color: "#7dd3fc" }), cenMark = S.mark(() => (cenOn ? cen : null), "✕", { color: "#f472b6" });
  const ex = new T.Vector3(), v = new T.Vector3();
  const sunAt = () => { const th = Math.PI - OMEGA(R0, 225, 1) * t; sun.pos.set(R0 * Math.cos(th), 0, -R0 * Math.sin(th)); ex.copy(sun.pos).multiplyScalar(-1 / R0); };
  // Нарны хүрээн дэх галактикийн координат: X — төв рүү (l = 0°), Y — эргэлтийн чиглэл (l = 90°), Z — хойд туйл
  const helio = (b) => { v.copy(b.pos).sub(sun.pos); const X1 = v.dot(ex), Y1 = v.x * ex.z - v.z * ex.x, Z1 = v.y, d = v.length(); return { X: X1, Y: Y1, Z: Z1, d, l: ((Math.atan2(Y1, X1) * R2D) + 360) % 360, b: Math.asin(clamp(Z1 / d, -1, 1)) * R2D }; };
  const AV = (bdeg) => Math.min(2.6, 0.16 / Math.max(Math.sin(Math.abs(bdeg) * D2R), 0.05));   // тоосны шингээлт (косекансын хууль), маг
  function measure(b) {
    const h = helio(b), mRR = 0.6 + 5 * Math.log10(h.d * 1e3) - 5 + AV(h.b) + 0.07 * nz(b.gi, 1);   // RR Лирын дундаж харагдах хэмжээ
    const d = Math.pow(10, (mRR - (X.p.dust ? AV(h.b) : 0) - 0.6 + 5) / 5) / 1e3, cb = Math.cos(h.b * D2R);
    return { n: b.n, l: h.l, b: h.b, m: mRR, d, X: d * cb * Math.cos(h.l * D2R), Y: d * cb * Math.sin(h.l * D2R), Z: d * Math.sin(h.b * D2R) };
  }
  function centroid() {
    const use = [...done.values()].filter((m) => m.d <= +X.p.dmax); if (use.length < 3) return null;
    const c = { X: 0, Y: 0, Z: 0, n: use.length }; for (const m of use) { c.X += m.X / use.length; c.Y += m.Y / use.length; c.Z += m.Z / use.length; } c.R = Math.hypot(c.X, c.Y, c.Z); return c;
  }
  function replot() { X.plotSet(0, [...done.values()].map((m) => [+m.X.toFixed(2), +m.Y.toFixed(2)])); X.plotSet(1, [[0, 0]]); const c = centroid(); X.plotSet(2, c && cenOn ? [[+c.X.toFixed(2), +c.Y.toFixed(2)]] : []); }
  function showCentre() {
    const c = centroid(); if (!c) { cenOn = false; cenLine.visible = false; R0est = null; return null; }
    R0est = c.R; cenOn = true; cen.copy(sun.pos).addScaledVector(ex, c.X).add(v.set(ex.z, 0, -ex.x).multiplyScalar(c.Y)); cen.y += c.Z;
    const p = cenLine.geometry.attributes.position; p.setXYZ(0, sun.pos.x, sun.pos.y, sun.pos.z); p.setXYZ(1, cen.x, cen.y, cen.z); p.needsUpdate = true; cenLine.geometry.computeBoundingSphere(); cenLine.visible = true;
    cenMark.set("✕ Хэмжсэн төв: " + fmt.num(c.R, 3) + " кпк"); return c;
  }
  function card() { const h = helio(sel), m = done.get(sel.gi);
    S.card("<h5>" + esc(sel.n) + "</h5><table><tr><td>Галактикийн уртраг l</td><td>" + h.l.toFixed(1) + "°</td></tr><tr><td>Өргөрөг b</td><td>" + h.b.toFixed(1) + "°</td></tr><tr><td>RR Лирын ⟨m⟩</td><td>" + (m ? m.m.toFixed(2) : "хэмжээгүй") + "</td></tr><tr><td>Зай d</td><td>" + (m ? fmt.num(m.d, 3) + " кпк" : "—") + "</td></tr></table><small>Бөмбөрцөг бөөгнөрөл: 10⁵–10⁶ хөгшин од</small>"); }
  function pick(b) { if (b && b.gi != null) { sel = b; card(); X.step(0); return true; } return false; }
  function setView() {
    if (X.p.view === "sun") S.view({ focus: "sun", pos: [-ex.x * 0.05, 0.012, -ex.z * 0.05], target: [ex.x * 2, 0.1, ex.z * 2] }, 0);
    else S.frame({ center: [0, 0, 0], w: 54, h: 40, dir: [0.25, 0.62, 0.75] }, 0);
  }
  S.nav.onPick = (b) => { if (pick(b) && X.p.view === "sun") return false; };
  S.nav.onSelect = (b) => { pick(b); };
  S.clock.text = () => (t < 1 ? "Одоо" : "+" + fmt.num(t, 3) + " сая жил");
  return {
    goal: "Бид Сүүн замын <b>дотор</b> амьдардаг тул галактикаа гаднаас харж чадахгүй. Харлоу Шеплийн 1918 оны аргаар <b>бөмбөрцөг бөөгнөрлүүдийн зайг</b> RR Лирын хувьсах одоор хэмжиж, тэдгээрийн тархалтын төвөөс Нар галактикийн төвөөс хэр хол оршдогийг олно.",
    kit: ["Сүүн замын 3D загвар (хөндлөвчтэй спираль, диск 32 кпк)", "Harris каталогийн 40 бөмбөрцөг бөөгнөрөл (бодит l, b, зай)", "RR Лирын одны фотометр", "Галактикийн координатын тор", "Их, Бага Магелланы үүл"],
    theory: "RR Лирын төрлийн хувьсах оддын үнэмлэхүй хэмжээ бараг ижил: <b>M ≈ +0.6</b> («стандарт лаа»). Харагдах хэмжээ m-ийг хэмжвэл зай: <b>d = 10<sup>(m − M − A + 5)/5</sup> пк</b>, A — тоосны шингээлт.<br>Бөөгнөрлийн байрлал (Нарны хүрээнд): X = d·cos b·cos l, Y = d·cos b·sin l, Z = d·sin b.<br>Бөмбөрцөг бөөгнөрлүүд галактикийн төвийг тойрон бөмбөрцөг хэлбэрээр тархдаг тул тэдгээрийн <b>дундаж байрлал = галактикийн төв</b>. Орчин үеийн утга: R₀ = 8.2 кпк (26 700 гэрлийн жил).<br>Нар төвийг 225 км/с хурдтай, ≈ 225 сая жилд нэг тойрно.",
    safety: "Спираль гарын хэлбэр нь ерөнхий загвар (бид өөрсдийн галактикийн гарыг бүрэн зураглаж чадаагүй). Бөөгнөрлүүдийг хөдөлгөөнгүй гэж авсан. Тоосны шингээлтийг A = 0.16/sin|b| (≤ 2.6 маг) гэж хялбарчилсан — засаагүй үед Шеплийнх шиг зай хэтэрч гарна.",
    steps: ["Бөмбөрцөг бөөгнөрөл дээр дарж сонго (нэр нь шошгонд бий); «Очих газар»-аас сонговол очиж харна.", "«Зайг хэмжих» товчоор RR Лирын хэмжээнээс зайг тооцож хүснэгтэд бүртгэ.", "«Дараагийн бөөгнөрөл» товчоор шилжин дор хаяж 10 бөөгнөрөл хэмж.", "«Төвийг тооцоолох» товчоор дундаж байрлалыг олж, жинхэнэ төвтэй (Sgr A*) харьцуул.", "«Тоосны шингээлтийг засах»-ыг унтрааж дахин хэмжээд зай яагаад хэтэрдгийг тайлбарла.", "Харах байрлалыг «Нарнаас» болгож Сүүн замын зурвасыг дотроос нь ажигла."],
    params: [
      { k: "view", n: "Харах байрлал", opts: [["out", "Галактикийн гаднаас"], ["sun", "Нарнаас (тэнгэрт харагдах)"]], v: "out" },
      { k: "speed", n: "Цагийн хурд", opts: SPD([0, 2, 10, 40], "сая жил/с"), v: 2 },
      { k: "dmax", n: "Тооцоонд авах хамгийн их зай", u: "кпк", min: 15, max: 90, step: 1, v: 35 },
      { k: "dust", n: "Тоосны шингээлтийг засах", bool: true, v: true },
      { k: "grid", n: "Координатын тор (5 кпк)", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Зайг хэмжих", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн бөөгнөрөл", icon: "arrow" }, { k: "cen", n: "Төвийг тооцоолох", icon: "check" }],
    chart: { x: "X — төв рүү (l = 0°), кпк", y: "Y (l = 90°), кпк", type: "scatter", series: [{ n: "Бөөгнөрөл", c: "#2563eb" }, { n: "Нар", c: "#f59e0b" }, { n: "Дундаж төв", c: "#e11d48" }] },
    cols: ["Бөөгнөрөл", "l, °", "b, °", "⟨m⟩ RR", "d, кпк", "X, кпк", "Z, кпк"],
    reset() { t = 0; done = new Map(); R0est = null; cenOn = false; cenLine.visible = false; sel = gcs[5]; gal.setTime(0); sunAt(); grid.visible = sunOrb.visible = !!X.p.grid; setView(); replot(); S.card(null); },
    onParam(k, val) { if (k === "view") { setView(); if (val === "sun") X.step(5); } else if (k === "grid") grid.visible = sunOrb.visible = !!val; else if (k === "dmax") { if (cenOn) showCentre(); replot(); } else if (k === "dust" && !val) X.step(4); },
    onAction(k) {
      if (k === "next") { let i = sel.gi; for (let j = 1; j <= N; j++) { const q = (sel.gi + j) % N; if (!done.has(q)) { i = q; break; } } pick(gcs[i]); if (X.p.view !== "sun") S.goto(sel, { sec: 1.6 }); return; }
      if (k === "cen") { const c = showCentre(); replot(); if (!c) { X.note("Дор хаяж 3 бөөгнөрөл хэмжинэ үү (зай нь хязгаараас бага)."); return; } X.step(3);
        X.result("<b>" + c.n + " бөөгнөрлийн дундаж байрлал:</b> X = " + fmt.num(c.X, 3) + " кпк, Y = " + fmt.num(c.Y, 2) + " кпк, Z = " + fmt.num(c.Z, 2) + " кпк → Нар галактикийн төвөөс <b>≈ " + fmt.num(c.R, 3) + " кпк</b> (" + fmt.num(c.R * 3.2616, 3) + " мянган гэрлийн жил) зайд, төв нь l ≈ " + fmt.num(((Math.atan2(c.Y, c.X) * R2D) + 360) % 360, 3) + "° чиглэлд " + (Math.abs(Math.atan2(c.Y, c.X) * R2D) <= 20 ? "(Нумын орд) байна." : "байна — жинхэнэ төв Нумын ордонд (l = 0°); бөөгнөрөл цөөн тул дундаж чиглэл " + fmt.num(Math.abs(Math.atan2(c.Y, c.X) * R2D), 2) + "° зөрсөн, илүү олон бөөгнөрөл хэмж.") + " Орчин үеийн утга 8.2 кпк. " + (X.p.dust ? "Бөөгнөрөл олон байх тусам дундаж нарийсна." : "Тоосны шингээлтийг засаагүй тул зай хэтэрсэн — Шепли 1918 онд яг ийм шалтгаанаар ≈ 15 кпк гэж гаргасан."));
        return; }
      const m = measure(sel); done.set(sel.gi, m); X.clearRows(); for (const q of done.values()) X.row([q.n, +q.l.toFixed(1), +q.b.toFixed(1), +q.m.toFixed(2), +q.d.toFixed(2), +q.X.toFixed(2), +q.Z.toFixed(2)]);
      if (cenOn) showCentre(); replot(); card(); X.step(1); if (done.size >= 10) X.step(2);
    },
    tick(dt) { const r = +X.p.speed; if (r) { t += dt * r; gal.setTime(-t); sunAt(); if (cenOn) showCentre(); } },
    read() { const h = helio(sel), m = done.get(sel.gi); return [["Сонгосон", sel.n], ["l / b", h.l.toFixed(1) + "° / " + h.b.toFixed(1) + "°"], ["Зай d", m ? fmt.num(m.d, 3) : "—", "кпк"], ["Хэмжсэн", done.size + " / " + N], ["Төв хүртэл R₀", R0est ? fmt.num(R0est, 3) : "—", "кпк"], ["Нарны тойролт", fmt.num(t / 225, 3)]]; },
    snap: () => ({ t: Math.round(t), sel: sel.gi }), load(s) { if (Number.isFinite(s.t)) { t = clamp(s.t, 0, 1e6); gal.setTime(-t); sunAt(); } if (gcs[s.sel]) sel = gcs[s.sel]; },
  };
} };

/* ======================= m02 — Галактикийн бүтэц: нягтын зонд ======================= */
// McMillan (2017)-ийн Сүүн замын загвар (M☉/пк³): нимгэн, зузаан диск, товгор, одон хүрээ, харанхуй материйн NFW хүрээ
function mwRho(R, z) {
  const az = Math.abs(z), rp = Math.hypot(R, z / 0.5), r = Math.max(0.3, Math.hypot(R, z)), x = r / 19.6;
  return { thin: 1.49 * Math.exp(-R / 2.5 - az / 0.3), thick: 0.102 * Math.exp(-R / 3.02 - az / 0.9), bulge: 98.4 * Math.exp(-((rp / 2.1) ** 2)) / Math.pow(1 + rp / 0.075, 1.8), halo: 6e-5 * Math.pow(r / 8.2, -3.5), dm: 0.00854 / (x * (1 + x) * (1 + x)) };
}
const COMP = [["thin", "Нимгэн диск"], ["thick", "Зузаан диск"], ["bulge", "Товгор"], ["halo", "Одон хүрээ"]];
MODES.m02 = { title: "Галактикийн бүтэц", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.02, far: 4000, bloom: 0.9 }, make(S, X) {
  const T = S.T, lo = S.lo;
  deepSky(S, 1500, 1500, 9);
  const thin = S.galaxy({ type: "spiral", r: 16, n: lo ? 14000 : 55000, arms: 4, wind: 4.4, bulge: 0, thick: 0.02, seed: 31, rot: { v: 225 * KMS, rc: 1 / 16 } }); thin.core.visible = false;
  const G = {}; for (const k of ["thick", "bulge", "halo", "dm"]) { G[k] = new T.Group(); S.root.add(G[k]); } G.thin = thin.g;
  cloud(S, lo ? 2200 : 7000, 41, (o, rnd) => { const R = -3.0 * Math.log(Math.max(rnd() * rnd(), 1e-9)), a = rnd() * TAU, z = -0.9 * Math.log(Math.max(rnd(), 1e-9)) * (rnd() < 0.5 ? -1 : 1), k = 0.22 + rnd() * 0.25; o[0] = R * Math.cos(a); o[1] = z; o[2] = R * Math.sin(a); o[3] = k; o[4] = k * 0.72; o[5] = k * 0.5; o[6] = 0.05 + rnd() * 0.04; }, { parent: G.thick, gain: 0.8 });
  cloud(S, lo ? 2600 : 9000, 42, (o, rnd) => { const x = SP.gauss(rnd) * 1.35, y = SP.gauss(rnd) * 0.55, z = SP.gauss(rnd) * 0.75, k = 0.5 + rnd() * 0.6, c = Math.cos(0.47), s = Math.sin(0.47); o[0] = x * c + z * s; o[1] = y; o[2] = -x * s + z * c; o[3] = k; o[4] = k * 0.8; o[5] = k * 0.55; o[6] = 0.04 + rnd() * 0.04; }, { parent: G.bulge, gain: 0.42 });
  S.glow([0, 0, 0], { size: 4, color: "#ffd9a0", k: 0.3, fall: 4, parent: G.bulge });
  { const d = [0, 0, 0], nH = lo ? 1600 : 5000, nG = 150;
    cloud(S, nH + nG, 43, (o, rnd, i) => { let r = 99; while (r > 70) r = 1.5 / Math.pow(1 - rnd() * 0.98, 2); rdir(rnd, d); const gc = i >= nH, k = gc ? 1.6 + rnd() : 0.3 + rnd() * 0.3; o[0] = d[0] * r; o[1] = d[1] * r * 0.75; o[2] = d[2] * r; o[3] = k * (gc ? 1 : 0.85); o[4] = k * 0.86; o[5] = k * (gc ? 0.7 : 1); o[6] = gc ? 0.16 : 0.06 + rnd() * 0.04; }, { parent: G.halo, gain: 0.8 }); }
  S.puffs({ n: lo ? 50 : 140, parent: G.dm, seed: 44, gain: 0.5, fade: [0.2, 1.2], at: (i, r) => ({ p: [SP.gauss(r) * 34, SP.gauss(r) * 30, SP.gauss(r) * 34], s: 22 + r() * 22, c: "#5b3fd6", a: 0.035 + r() * 0.03 }) });
  const dmP = new T.Vector3(0, 40, 0), dmMark = S.mark(() => (X.p.dm ? dmP : null), "Харанхуй материйн хүрээ (≈ 200 кпк хүртэл)", { color: "#a78bfa" });
  S.blackHole({ k: "sgra", n: "Галактикийн төв", rs: 4e-10, disk: false, prio: 5 });
  dim(S.star({ k: "sun", n: "Нар (R = 8.2 кпк)", r: 2.3e-11, pos: [-R0, 0, 0], temp: 5772, light: false, corona: false, prio: 8 }), 0.4, 1.6, 0.8);
  S.target({ k: "halo", n: "Одон хүрээ (хажуугаас)", pos: [0, 0, 0], r: 22, dir: [0.1, 0.05, 1] }); S.target({ k: "top", n: "Диск (дээрээс)", pos: [0, 0, 0], r: 14, dir: [0.05, 1, 0.2] });
  // зонд: (100 пк)³ эзэлхүүн дэх оддыг тоолно (харагдахын тулд шоог томруулсан)
  const probe = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), new T.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, depthWrite: false })); probe.scale.setScalar(0.6); probe.renderOrder = 9; S.root.add(probe);
  const axR = S.line([[0, 0, 0], [-22, 0, 0]], { color: "#7dd3fc", opacity: 0.55 }), axZ = S.line([[0, -6, 0], [0, 6, 0]], { color: "#7dd3fc", opacity: 0.55 });
  const pMark = S.mark(() => probe.position, "", { color: "#7dd3fc" });
  let data = [], scan = null, cur = { R: 8.2, z: 0 }, last = null;
  const PS = [new Map(), new Map()], put = (i, x, y) => { PS[i].set(x, y); X.plotSet(i, [...PS[i]].sort((a, b) => a[0] - b[0])); };   // x-ээр эрэмбэлсэн цуваа — гар хэмжилт ба скан холилдож зигзаг үүсгэхгүй
  const vis = () => COMP.filter((c) => X.p[c[0]]).map((c) => c[0]);
  function sample(R, z) {
    const d = mwRho(R, z); let rho = 0, top = "—", tv = 0; for (const k of vis()) { rho += d[k]; if (d[k] > tv) { tv = d[k]; top = COMP.find((c) => c[0] === k)[1]; } }
    const N0 = rho * 2e6, Nn = Math.max(0, Math.round(N0 + Math.sqrt(N0) * 1.3 * nz(R * 7.13 + z * 3.31, data.length)));   // дундаж одны масс 0.5 M☉, эзэлхүүн 10⁶ пк³
    return { R, z, N: Nn, rho: Nn / 2e6, top, dm: d.dm };
  }
  function place(R, z) { cur.R = R; cur.z = z; probe.position.set(-R, z, 0); axZ.position.x = -R; const s = sample(R, z); pMark.set("R = " + fmt.num(R, 3) + ", z = " + fmt.num(z, 2) + " кпк · " + fmt.num(s.N, 3) + " од"); S.V.wake(); }
  function record(R, z) {
    const s = sample(R, z); last = s; data.push(s); X.row([+R.toFixed(2), +z.toFixed(2), s.N, s.N ? +s.rho.toPrecision(3) : 0, s.top, +s.dm.toPrecision(3)]);
    if (s.N > 0) { if (scan ? scan.ax === "z" : false) put(1, +Math.abs(z).toFixed(2), s.rho); else if (scan || Math.abs(z) < 0.15) put(0, +R.toFixed(2), s.rho); else put(1, +Math.abs(z).toFixed(2), s.rho); }
    X.step(1);
  }
  const RS = [0.5, 1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20], ZS = [0, 0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5];
  function fitAll() {
    const f = (pts) => { const q = lin(pts.filter((p) => p[1] > 0).map((p) => [p[0], Math.log(p[1])])); return q && q.a < 0 ? -1 / q.a : null; };
    return { hR: f(data.filter((d) => Math.abs(d.z) < 0.15 && d.R >= 3 && d.R <= 16).map((d) => [d.R, d.rho])), hz1: f(data.filter((d) => d.R >= 6 && d.R <= 10 && Math.abs(d.z) <= 0.5).map((d) => [Math.abs(d.z), d.rho])), hz2: f(data.filter((d) => d.R >= 6 && d.R <= 10 && Math.abs(d.z) >= 1.4 && Math.abs(d.z) <= 4.1).map((d) => [Math.abs(d.z), d.rho])) };
  }
  const show = () => { for (const k of Object.keys(G)) G[k].visible = !!X.p[k]; S.V.wake(); };
  return {
    goal: "Спираль галактик <b>ямар хэсгүүдээс</b> тогтдогийг Сүүн замын загвар дээр хэмжинэ: нимгэн ба зузаан диск, төвийн товгор (хөндлөвч), одон хүрээ, харанхуй материйн хүрээ. Зондоор оддыг тоолж, дискний <b>радиусын масштаб h<sub>R</sub></b> ба <b>зузааны масштаб h<sub>z</sub></b>-ийг графикаас гаргана.",
    kit: ["Сүүн замын бүрэлдэхүүнээр салгасан 3D загвар", "Од тоологч зонд — (100 пк)³ эзэлхүүн", "R ба z тэнхлэгийн скан", "Бүрэлдэхүүн тус бүрийн шүүлтүүр", "Хагас логарифм график"],
    theory: "<b>Диск:</b> оддын нягт төвөөс гадагш ба хавтгайгаас дээш экспоненциалаар буурна: ρ(R, z) = ρ₀·e<sup>−R/h<sub>R</sub></sup>·e<sup>−|z|/h<sub>z</sub></sup>. Сүүн зам: h<sub>R</sub> ≈ 2.5 кпк; нимгэн диск h<sub>z</sub> ≈ 0.3 кпк (залуу од, хий, тоос), зузаан диск h<sub>z</sub> ≈ 0.9 кпк (хөгшин од).<br><b>Товгор:</b> төвийн ≈ 2 кпк доторх хөгшин оддын нягт бөөгнөрөл, хөндлөвч хэлбэртэй.<br><b>Одон хүрээ:</b> бөмбөрцөг бөөгнөрөл ба сийрэг хөгшин одод, ρ ∝ r<sup>−3.5</sup>.<br><b>Харанхуй материйн хүрээ:</b> ρ = ρ₀ / [(r/r<sub>s</sub>)(1 + r/r<sub>s</sub>)²], r<sub>s</sub> ≈ 20 кпк; Нарны орчимд ≈ 0.01 M☉/пк³.<br>Хагас логарифм графикт экспоненциал хууль <b>шулуун</b> болж, налуу нь −1/h.",
    safety: "Нягтын утгууд нь McMillan (2017)-ийн загвараас; хий, тоосыг тооцоогүй. Зондын шоог харагдахуйц томруулсан (бодит тоолох эзэлхүүн 100 пк-ийн шоо, дундаж одны масс 0.5 M☉). Тооллого Пуассоны алдаатай — хүрээнд од цөөн тул хэлбэлзэл их.",
    steps: ["Бүрэлдэхүүнийг нэг нэгээр нь унтрааж/асааж галактикийн хэсгүүдийг ялган тань; хажуугаас ба дээрээс нь харж нис.", "R, z гулсуураар зондыг байрлуулж «Оддыг тоолох» товчоор хэмж.", "Скан тэнхлэгийг «R дагуу» болгоод «Скан хийх» — нягт төвөөс гадагш хэрхэн буурахыг графикаас хар.", "Скан тэнхлэгийг «z дагуу» болгож дахин скан хий.", "«Масштабыг тооцоолох» товчоор h<sub>R</sub>, h<sub>z</sub>-ийг гарга.", "Зөвхөн зузаан дискийг үлдээж z скан давтаж, h<sub>z</sub> хэрхэн өөрчлөгдөхийг хар."],
    params: [
      { k: "R", n: "Зондын радиус R", u: "кпк", min: 0, max: 20, step: 0.1, v: 8.2 }, { k: "z", n: "Хавтгайгаас дээш z", u: "кпк", min: -5, max: 5, step: 0.05, v: 0 },
      { k: "ax", n: "Скан тэнхлэг", opts: [["R", "R дагуу (z тогтмол)"], ["z", "z дагуу (R тогтмол)"]], v: "R" },
      { k: "thin", n: "Нимгэн диск", bool: true, v: true }, { k: "thick", n: "Зузаан диск", bool: true, v: true }, { k: "bulge", n: "Товгор (хөндлөвч)", bool: true, v: true }, { k: "halo", n: "Одон хүрээ, бөөгнөрөл", bool: true, v: true }, { k: "dm", n: "Харанхуй материйн хүрээ (загвар)", bool: true, v: false },
    ],
    actions: [{ k: "meas", n: "Оддыг тоолох", pri: true, icon: "plus" }, { k: "scan", n: "Скан хийх", icon: "play" }, { k: "fit", n: "Масштабыг тооцоолох", icon: "check" }],
    chart: { x: "R эсвэл |z|, кпк", y: "Оддын нягт, M☉/пк³", type: "both", logy: true, series: [{ n: "R дагуу", c: "#2563eb" }, { n: "|z| дагуу", c: "#e11d48" }] },
    cols: ["R, кпк", "z, кпк", "N од", "ρ, M☉/пк³", "Давамгай хэсэг", "ρ харанхуй"],
    reset() { data = []; scan = null; last = null; PS[0].clear(); PS[1].clear(); show(); place(+X.p.R, +X.p.z); S.frame({ center: [0, 0, 0], w: 40, h: 14, dir: [0.25, 0.13, 1] }, 0); },
    onParam(k) { if (k === "R" || k === "z") { if (!scan) place(+X.p.R, +X.p.z); } else if (k !== "ax") { show(); place(cur.R, cur.z); X.step(0); } },
    onAction(k) {
      if (scan) { X.note("Скан явагдаж байна…"); return; }
      if (k === "meas") { record(cur.R, cur.z); return; }
      if (k === "scan") { scan = { ax: X.p.ax === "z" ? "z" : "R", i: 0, w: 0, R: +X.p.R, z: +X.p.z }; PS[scan.ax === "z" ? 1 : 0].clear(); X.plotSet(scan.ax === "z" ? 1 : 0, []); X.step(scan.ax === "z" ? 3 : 2); return; }
      const f = fitAll(); if (!f.hR && !f.hz1 && !f.hz2) { X.note("Эхлээд R ба z тэнхлэгийн дагуу скан хийнэ үү."); return; } X.step(4);
      X.result("<b>Хэмжилтээс:</b> " + (f.hR ? "дискний радиусын масштаб h<sub>R</sub> ≈ <b>" + fmt.num(f.hR, 3) + " кпк</b> (3–16 кпк, z ≈ 0); " : "") + (f.hz1 ? "хавтгайн ойр (|z| ≤ 0.5 кпк) h<sub>z</sub> ≈ <b>" + fmt.num(f.hz1 * 1e3, 3) + " пк</b>; " : "") + (f.hz2 ? "өндөрт (1.5–4 кпк) h<sub>z</sub> ≈ <b>" + fmt.num(f.hz2 * 1e3, 3) + " пк</b>. " : "") + "Диск нь радиусаасаа ≈ 10 дахин нимгэн «хуушуур» бөгөөд хоёр давхаргатай: нимгэн (≈ 300 пк) ба зузаан (≈ 900 пк). Хүрээний оддын нягт Нарны орчмын дискнийхээс ≈ 1000 дахин бага, гэтэл харанхуй материйн нягт тэндээ ч бараг буурдаггүй.");
    },
    tick(dt) {
      if (!scan) return; scan.w -= dt;
      while (scan && scan.w <= 0) { const R = scan.ax === "R" ? RS[scan.i] : scan.R, z = scan.ax === "z" ? ZS[scan.i] : scan.z; place(R, z); record(R, z); scan.i++; scan.w += 0.32; if (scan.i >= RS.length) { const s = scan; scan = null; X.setParam("R", s.ax === "R" ? 20 : s.R); X.setParam("z", s.ax === "z" ? 5 : s.z); } }
    },
    read() { const s = last && last.R === cur.R && last.z === cur.z ? last : sample(cur.R, cur.z), d = mwRho(cur.R, cur.z); return [["Зонд R / z", fmt.num(cur.R, 3) + " / " + fmt.num(cur.z, 2), "кпк"], ["Тоолсон од", fmt.num(s.N, 4)], ["Оддын нягт", s.N ? fmt.num(s.rho, 3) : "0", "M☉/пк³"], ["Давамгай", s.top], ["Харанхуй матери", fmt.num(d.dm, 3), "M☉/пк³"], ["Бүртгэсэн", data.length]]; },
    busy: () => !!scan,
    snap: () => ({ n: data.length }), load() {},
  };
} };

/* ======================= m03 — Спираль галактик: гар ороогдох бэрхшээл ба нягтын долгион ======================= */
MODES.m03 = { title: "Спираль галактик", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.02, far: 4000, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, RG = 15, V0 = 220, RC = 1, RM = 8, om = (r) => OMEGA(r, V0, RC);
  deepSky(S, 1500, 1500, 13);
  S.blackHole({ k: "c", n: "Галактикийн төв", rs: 4e-10, disk: false, prio: 4 });
  const st = dim(S.star({ k: "st", n: "Од (R = 8 кпк)", r: 2.3e-11, pos: [RM, 0, 0], temp: 5772, light: false, corona: false, prio: 9 }), 0.45, 1.8, 1);
  // «туяа» — нэг шулуун дээр эгнүүлсэн 400 од: дифференциал эргэлт шулууныг хэрхэн спираль болгохыг харуулна
  const spoke = cloud(S, S.lo ? 220 : 420, 3, (o, rnd, i) => { const r = 1.5 + 13.5 * rnd(); o[0] = r; o[1] = SP.gauss(rnd) * 0.05; o[2] = SP.gauss(rnd) * 0.12; o[3] = 2.2; o[4] = 1.7; o[5] = 0.5; o[6] = 0.07; }, { gain: 1, clamp: [1.6, 8] }); spoke.u.uRot.value.set(V0 * KMS, RC, 0, 0);
  const mCirc = S.circle(RM, { color: "#7dd3fc", opacity: 0.4, n: 160 }), coro = S.circle(1, { color: "#f472b6", opacity: 0.6, n: 160 }), coP = new T.Vector3();
  const coMark = S.mark(() => (X.p.model === "wave" ? coP : null), "Хамт эргэлтийн тойрог", { color: "#f472b6" });
  const NR = 90, ridge = S.line(Array.from({ length: NR }, () => [0, 0, 0]), { color: "#ffd166", opacity: 0.9 }); ridge.renderOrder = 9;
  let gal = null, t = 0, run = true, wind = 3.4, lastK = -1, sig = "";
  const omp = () => +X.p.omp * KMS;
  const th0 = (r) => wind * Math.log(1 + r / (0.12 * RG));
  // гарын оройн шугамын өнцөг ба налалт: материаллаг гар θ = θ₀(r) − Ω(r)t; долгион θ = θ₀(r) − Ω_p t
  const thArm = (r) => th0(r) - (X.p.model === "wave" ? omp() : om(r)) * t;
  const dth = (r) => wind / (r + 0.12 * RG) + (X.p.model === "wave" ? 0 : (t * V0 * KMS * r) / Math.pow(r * r + RC * RC, 1.5));
  const pitch = () => Math.atan(1 / (RM * dth(RM))) * R2D, wraps = () => (thArm(RG) - thArm(3)) / TAU;
  const cls = (i) => (i >= 18 ? "Sc (сул ороолт)" : i >= 10 ? "Sb" : i >= 4 ? "Sa (нягт ороолт)" : "гар арилсан");
  function build() {
    wind = (1 + 0.12 * RG / RM) / Math.tan(+X.p.i0 * D2R); const s = X.p.arms + "|" + X.p.i0; if (s === sig) return; sig = s; free(gal?.g);
    gal = S.galaxy({ type: "spiral", r: RG, n: S.lo ? 16000 : 60000, arms: +X.p.arms, wind, bulge: 0.14, seed: 51, rot: { v: V0 * KMS, rc: RC / RG } });
  }
  function apply() {
    const wave = X.p.model === "wave"; gal.setTime(wave ? 0 : -t); gal.g.rotation.y = wave ? -omp() * t : 0; spoke.setTime(-t);
    const a = -om(RM) * t; st.pos.set(RM * Math.cos(a), 0, -RM * Math.sin(a));
    const p = ridge.geometry.attributes.position; for (let i = 0; i < NR; i++) { const r = 2 + (RG - 2) * i / (NR - 1), th = thArm(r); p.setXYZ(i, r * Math.cos(th), 0.05, -r * Math.sin(th)); } p.needsUpdate = true; ridge.geometry.computeBoundingSphere();
    const rc = (V0 * KMS) / omp(); coro.scale.setScalar(rc); coro.visible = wave; coP.set(0, 0, -rc);
  }
  const restart = () => { t = 0; lastK = -1; run = true; X.act("run", { n: "Зогсоох" }); apply(); };
  S.clock.text = () => fmt.num(t, 4) + " сая жил";
  return {
    goal: "Спираль гар нь <b>оддын тогтмол бүлэг биш</b> гэдгийг туршина. Галактик дифференциал эргэдэг (дотор тал нь хурдан) тул гар «материаллаг» байсан бол хэдхэн зуун сая жилд ороогдож алга болно. Гарын <b>налалтын өнцөг i</b>-г цаг хугацаагаар хэмжиж, нягтын долгионы загвартай харьцуулна.",
    kit: ["Спираль галактикийн 3D загвар (v = 220 км/с хавтгай эргэлт)", "Радиусын дагуу эгнүүлсэн «туяа» одод (шар)", "Гарын оройн шугам ба налалтын өнцөг хэмжигч (R = 8 кпк)", "Хамт эргэлтийн тойрог", "Цаг — сая жилээр"],
    theory: "Логарифм спираль: r = r₀·e<sup>θ·tan i</sup>; <b>налалтын өнцөг i</b> — гар ба тойргийн шүргэгчийн хоорондох өнцөг: tan i = 1 / (r·|dθ/dr|). Хабблын анги: Sa — i ≈ 5–10°, Sb — 10–18°, Sc — 18–30°.<br><b>Ороогдох бэрхшээл:</b> хавтгай эргэлтийн муруйд Ω(r) = v/r тул гарын оройн шугам θ = θ₀ − Ω(r)·t болж, tan i ≈ 1 / (r·t·|dΩ/dr|) = r / (v·t) — цаг өнгөрөх тусам i → 0. R = 8 кпк-д 1 тэрбум жилд i ≈ 2°.<br><b>Нягтын долгион</b> (Лин, Шу 1964): гар бол тогтмол Ω<sub>p</sub> өнцөг хурдтай эргэх <b>нягтралын хээ</b>; одод түүгээр «замын түгжрэл» шиг дайрч өнгөрнө. Хамт эргэлтийн радиус: R<sub>c</sub> = v / Ω<sub>p</sub>.<br>Галактикийн нас ≈ 10 тэрбум жил = Нарны ≈ 45 тойролт.",
    safety: "Нягтын долгионы горимд хээг бүхэлд нь хатуу биеийн адил эргүүлж үзүүлсэн; бодит галактикт одод гараар дайрахдаа шинээр төрж, гарыг гэрэлтүүлнэ. Оддын хэмжээг томруулсан. Хавтгай эргэлтийн муруйг v = 220·r/√(r² + 1) км/с гэж авав.",
    steps: ["Загварыг «Материаллаг гар» болгож цагийг явуул: шар «туяа» ба гарууд хэрхэн ороогдохыг ажигла.", "0, 100, 250, 500, 1000 сая жил орчимд «Бүртгэх» товчоор налалтын өнцгийг бүртгэ.", "Загварыг «Нягтын долгион» болгож ижил хугацаанд давтан бүртгэ.", "R = 8 кпк дэх од (шошготой) ягаан хамт эргэлтийн тойргийн дотор гарыг гүйцэж түрүүлэхийг ажигла.", "Ω<sub>p</sub>-г өөрчилж хамт эргэлтийн радиус хэрхэн шилжихийг хар.", "Графикийн хоёр муруйг харьцуулж дүгнэлт хий."],
    params: [
      { k: "model", n: "Гарын загвар", opts: [["mat", "Материаллаг гар (оддын тогтмол бүлэг)"], ["wave", "Нягтын долгион (хээ)"]], v: "mat" },
      { k: "i0", n: "Анхны налалтын өнцөг i₀", u: "°", min: 8, max: 35, step: 1, v: 20 },
      { k: "arms", n: "Гарын тоо", opts: [[2, "2"], [3, "3"], [4, "4"]], v: 2 },
      { k: "omp", n: "Хээний өнцөг хурд Ωp", u: "км/с/кпк", min: 15, max: 40, step: 1, v: 25 },
      { k: "speed", n: "Цагийн хурд", opts: SPD([20, 5, 50, 150], "сая жил/с"), v: 20 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "run", n: "Зогсоох", icon: "stop" }, { k: "zero", n: "Цагийг тэглэх (t = 0)", icon: "reset" }],
    chart: { x: "Хугацаа, сая жил", y: "Налалтын өнцөг i, °", type: "line", series: [{ n: "Материаллаг гар", c: "#e11d48" }, { n: "Нягтын долгион", c: "#2563eb" }] },
    cols: ["Загвар", "t, сая жил", "Одны тойролт", "i, °", "Гарын ороолт", "Харагдах анги"],
    reset() { sig = ""; build(); restart(); S.frame({ center: [0, 0, 0], w: 36, h: 30, dir: [0.15, 0.8, 0.6] }, 0); },
    onParam(k) { if (k === "speed") return; if (k === "arms" || k === "i0") { build(); restart(); X.plotClear(); } else if (k === "model") { restart(); X.plotSet(X.p.model === "wave" ? 1 : 0, []); } else if (k === "omp") { X.step(4); } apply(); },
    onAction(k) {
      if (k === "zero") { restart(); X.plotSet(X.p.model === "wave" ? 1 : 0, []); return; }
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Үргэлжлүүлэх" }); return; }
      const i = pitch(), wave = X.p.model === "wave"; X.row([wave ? "Долгион" : "Материаллаг", Math.round(t), +(om(RM) * t / TAU).toFixed(2), +i.toFixed(2), +wraps().toFixed(2), cls(i)]); X.step(wave ? 2 : 1);
      const rs = X.rows || []; if (rs.length >= 4 && rs.some((r) => r[0] === "Долгион") && rs.some((r) => r[0] === "Материаллаг")) { X.step(5);
        X.result("<b>Материаллаг гар</b> дифференциал эргэлтээр хурдан ороогдоно: i₀ = " + X.p.i0 + "°-аас 500 сая жилд ≈ 3–4°, 1 тэрбум жилд ≈ 2° — галактикийн 10 тэрбум жилийн насанд гар 40 гаруй ороож, бүрэн арилах байсан. Гэтэл бодит галактикуудын гар 10–25°-ийн налалттай хэвээр байгаа нь гар бол <b>нягтын долгион</b> — налалт нь цаг хугацаанд өөрчлөгддөггүй хээ гэдгийг харуулна. Одод хамт эргэлтийн радиусын (R<sub>c</sub> = v/Ω<sub>p</sub> ≈ " + fmt.num(V0 / +X.p.omp, 3) + " кпк) дотор хээг гүйцэж, гадна нь хоцорно."); }
    },
    tick(dt) {
      if (!run) return; t += dt * +X.p.speed; if (t >= 3000) { t = 3000; run = false; X.act("run", { n: "Үргэлжлүүлэх" }); X.note("3 тэрбум жил өнгөрлөө — цагийг тэглэж дахин эхлүүлнэ үү."); }
      apply(); const kk = Math.floor(t / 25); if (kk !== lastK) { lastK = kk; X.plot(X.p.model === "wave" ? 1 : 0, Math.round(t), +pitch().toFixed(2)); }
    },
    read() { const i = pitch(); return [["Хугацаа", fmt.num(t, 4), "сая жил"], ["Одны тойролт (R = 8)", fmt.num(om(RM) * t / TAU, 3)], ["Налалтын өнцөг i", fmt.num(i, 3), "°"], ["Гарын ороолт", fmt.num(wraps(), 3)], ["Харагдах анги", cls(i)], ["Хамт эргэлтийн R", X.p.model === "wave" ? fmt.num(V0 / +X.p.omp, 3) : "—", "кпк"]]; },
    snap: () => ({ t: Math.round(t), run }), load(s) { if (Number.isFinite(s.t)) { t = clamp(s.t, 0, 3000); apply(); } if (typeof s.run === "boolean" && s.run !== run) { run = s.run; X.act("run", { n: run ? "Зогсоох" : "Үргэлжлүүлэх" }); } },
  };
} };

/* ======================= m04 — Эллипс галактик: Хабблын анги, де Вокулёрын хууль ======================= */
const RE = 7.0, MUE = 21.6;   // үр дүнтэй радиус (кпк) ба түүн дээрх гадаргын гэрэлтэлт (V маг/″²) — M87-той төстэй аварга эллипс
MODES.m04 = { title: "Эллипс галактик", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.02, far: 6000, clock: { show: false, rate: 0 }, bloom: 1.1 }, make(S, X) {
  const T = S.T, lo = S.lo, G = new T.Group(); S.root.add(G);
  deepSky(S, 2500, 1800, 17);
  const bh = S.blackHole({ k: "bh", n: "Төвийн хар нүх", rs: 6.2e-7, disk: { in: 3, out: 14 }, prio: 5 });
  // оддын гурван «сүрэг» өөр өөр хавтгайд, эсрэг чиглэлд эргэнэ → нийт эргэлтгүй, эмх замбараагүй тойрог замууд (Хернквистийн тархалт → проекцод r^¼ хууль)
  const sets = [], aH = RE / 1.8153, d = [0, 0, 0];
  for (let s = 0; s < 3; s++) {
    const g = new T.Group(); g.rotation.set(s * 1.1, s * 0.7, s === 1 ? 1.4 : s * 2.3); G.add(g);
    const p = cloud(S, lo ? 6000 : 22000, 61 + s, (o, rnd) => { let r = 999; while (r > 90) { const q = Math.sqrt(rnd() * 0.97); r = aH * q / (1 - q); } rdir(rnd, d); const k = (0.45 + Math.pow(rnd(), 5) * 2.2) * (r < 1 ? 1.2 : 1); o[0] = d[0] * r; o[1] = d[1] * r; o[2] = d[2] * r; o[3] = k; o[4] = k * (0.78 + rnd() * 0.08); o[5] = k * (0.5 + rnd() * 0.12); o[6] = 0.05 + Math.pow(rnd(), 3) * 0.1; }, { parent: g, gain: lo ? 0.6 : 0.42, clamp: [1.1, 9] });
    p.u.uRot.value.set((s === 1 ? -1 : 1) * 300 * KMS, 2.5, 0, 0); sets.push(p);
  }
  S.glow([0, 0, 0], { size: 9, color: "#ffd9a0", k: 0.9, fall: 3.4, parent: G }); S.glow([0, 0, 0], { size: 40, color: "#ffcf9a", k: 0.05, fall: 2.6, parent: G });
  cloud(S, lo ? 500 : 1500, 66, (o, rnd) => { let r = 999; while (r > 60) r = 3 / Math.pow(1 - rnd() * 0.96, 1.2) - 2; rdir(rnd, d); const k = 1.2 + rnd() * 1.4; o[0] = d[0] * r; o[1] = d[1] * r; o[2] = d[2] * r; o[3] = k * 0.85; o[4] = k * 0.9; o[5] = k; o[6] = 0.12; }, { parent: G, gain: 0.7, clamp: [1.3, 6] });
  // релятив тийрэлтэт урсгал (M87-ийн жет ≈ 1.5 кпк)
  const jd = new T.Vector3(0.82, 0.5, 0.28).normalize();
  cloud(S, lo ? 300 : 900, 67, (o, rnd) => { const s = Math.pow(rnd(), 0.8) * 1.6, w = 0.006 + 0.022 * s, kn = 1 + 2.5 * Math.exp(-(((s * 7) % 1 - 0.5) ** 2) * 30), k = kn * (1.4 - s * 0.5); o[0] = jd.x * s + SP.gauss(rnd) * w; o[1] = jd.y * s + SP.gauss(rnd) * w; o[2] = jd.z * s + SP.gauss(rnd) * w; o[3] = k * 0.7; o[4] = k * 0.85; o[5] = k * 1.2; o[6] = 0.012 + rnd() * 0.012; }, { gain: 1, clamp: [1.2, 6] });
  S.target({ k: "jet", n: "Тийрэлтэт урсгал (жет)", pos: [jd.x * 0.8, jd.y * 0.8, jd.z * 0.8], r: 0.9 });
  const tg = S.target({ k: "gal", n: "Галактик бүхэлдээ", pos: [0, 0, 0], r: 22 });
  const ring = S.circle(1, { color: "#7dd3fc", opacity: 0.85, n: 160 }), rP = new T.Vector3(), rMark = S.mark(() => rP, "", { color: "#7dd3fc" }), reRing = S.circle(RE, { color: "#f59e0b", opacity: 0.45, n: 160 });
  const v = new T.Vector3(); let t = 0, data = [];
  const incl = () => { camPos(S, v); return Math.acos(clamp(Math.abs(v.y) / Math.max(v.length(), 1e-9), 0, 1)) * R2D; };   // 90° = хажуугаас (экватор), 0° = туйлаас
  const qApp = (i) => Math.sqrt((+X.p.q) ** 2 * Math.sin(i * D2R) ** 2 + Math.cos(i * D2R) ** 2);
  const mu = (r) => MUE + 8.3268 * (Math.pow(r / RE, 0.25) - 1);
  const setR = () => { const r = +X.p.r; ring.scale.setScalar(r); rP.set(r, 0, 0); rMark.set("r = " + fmt.num(r, 3) + " кпк · μ = " + mu(r).toFixed(2)); S.V.wake(); };
  return {
    goal: "Эллипс галактик нь диск, спираль гаргүй, хөгшин улаан оддын <b>бөмбөрцөг маягийн сүрэг</b>. Түүнийг тойрон нисэж <b>Хабблын En анги</b> харах өнцгөөс хэрхэн хамаарахыг хэмжих ба фотометрээр гадаргын гэрэлтэлтийн <b>де Вокулёрын r<sup>¼</sup> хуулийг</b> шалгаж үр дүнтэй радиус R<sub>e</sub>-г олно.",
    kit: ["Аварга эллипс галактикийн 3D загвар (M87-той төстэй, 60 000 од)", "Бөмбөрцөг бөөгнөрлийн сүрэг, төвийн хар нүх (6.5 тэрбум M☉) ба жет", "Апертурын фотометр (цэнхэр цагираг)", "Харах өнцөг ба тэнхлэгийн харьцаа хэмжигч", "μ – r^¼ график"],
    theory: "<b>Хабблын анги:</b> En, n = 10·(1 − b/a), b/a — <b>харагдах</b> тэнхлэгийн харьцаа (E0 — дугуй, E7 — хамгийн сунасан).<br>Жинхэнэ хавтгайрал q-тэй бөөрөнхий биеийг i өнцгөөс харахад: (b/a)² = q²·sin²i + cos²i. Тиймээс анги нь галактикийн жинхэнэ хэлбэрийг биш, <b>бидний харах чиглэлийг</b> ч илэрхийлнэ.<br><b>Де Вокулёрын хууль:</b> μ(r) = μ<sub>e</sub> + 8.327·[(r/R<sub>e</sub>)<sup>¼</sup> − 1] (маг/″²); R<sub>e</sub> — нийт гэрлийн талыг агуулах радиус. μ-г r<sup>¼</sup>-ээс хамааруулан зурвал шулуун гарна: налуу k = 8.327 / R<sub>e</sub><sup>¼</sup> → R<sub>e</sub> = (8.327 / k)⁴.<br>Одод эмх замбараагүй чиглэлд хөдөлдөг (хурдны тархалт σ ≈ 300 км/с), нийт эргэлт бараг байхгүй; хий, тоос бага тул шинэ од төрөхгүй.",
    safety: "Гадаргын гэрэлтэлтийн хэмжээ (маг/″²) их байх тусам бүдэг. Загварт одод гурван хавтгайд тойрог замаар эргэж эмх замбараагүй хөдөлгөөнийг дуурайсан. Фотометрийн алдаа ±0.04 маг; тэнгэрийн дэвсгэр гэрлийг (≈ 22 маг/″²) хассан гэж үзэв.",
    steps: ["Галактикийг чирж эргүүлэн хажуугаас ба туйлаас нь хар — заалт дахь «Харагдах анги» хэрхэн өөрчлөгдөхийг ажигла.", "«Жинхэнэ хавтгайрал q»-г өөрчилж E0-ээс E7 хүртэлх хэлбэрийг гарга.", "Апертурын радиусыг 0.5 кпк-ээс 40 кпк хүртэл 6–8 утгаар сольж тус бүрд «Хэмжиж бүртгэх».", "Графикийн шулууны налуугаас R<sub>e</sub>-г тооцоол (үр дүнд гарна).", "Төв рүү нисэж хар нүх, жетийг, гадагш нисэж бөмбөрцөг бөөгнөрлүүдийг ажигла."],
    params: [
      { k: "q", n: "Жинхэнэ хавтгайрал q = c/a", min: 0.3, max: 1, step: 0.01, v: 0.6 },
      { k: "r", n: "Апертурын радиус r", u: "кпк", min: 0.5, max: 40, step: 0.5, v: 2 },
      { k: "speed", n: "Оддын хөдөлгөөн", opts: SPD([5, 0, 20], "сая жил/с"), v: 5 },
      { k: "rings", n: "Апертур ба Rₑ цагираг", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжиж бүртгэх", pri: true, icon: "plus" }, { k: "edge", n: "Хажуугаас харах", icon: "eye" }, { k: "pole", n: "Туйлаас харах", icon: "eye" }],
    chart: { x: "r^¼ (r — кпк)", y: "μ, маг/″² (их = бүдэг)", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["r, кпк", "r^¼", "μ, маг/″²", "Харах өнцөг i, °", "b/a", "Анги"],
    reset() { t = 0; data = []; G.scale.y = +X.p.q; setR(); ring.visible = reRing.visible = !!X.p.rings; rMark.show(!!X.p.rings); S.frame({ center: [0, 0, 0], w: 42, h: 30, dir: [0.25, 0.3, 1] }, 0); },
    onParam(k, val) { if (k === "q") { G.scale.y = +val; S.V.wake(); X.step(1); } else if (k === "r") setR(); else if (k === "rings") { ring.visible = reRing.visible = !!val; rMark.show(!!val); } },
    onAction(k) {
      if (k === "edge") { S.goto(tg, { dist: 1.6, dir: [0.2, 0.02, 1], sec: 1.6 }); X.step(0); return; }
      if (k === "pole") { S.goto(tg, { dist: 1.6, dir: [0.03, 1, 0.03], sec: 1.6 }); X.step(0); return; }
      const r = +X.p.r, i = incl(), q = qApp(i), m = mu(r) + 0.04 * nz(r * 3.7, data.length); data.push([Math.pow(r, 0.25), m]);
      X.row([r, +Math.pow(r, 0.25).toFixed(3), +m.toFixed(2), Math.round(i), +q.toFixed(2), "E" + Math.round(10 * (1 - q))]); X.plot(0, +Math.pow(r, 0.25).toFixed(3), +m.toFixed(2)); X.step(2);
      if (data.length >= 5) { const f = lin(data); if (f && f.a > 0) { const re = Math.pow(8.3268 / f.a, 4); X.step(3);
        X.result("<b>μ – r<sup>¼</sup> хамаарал шулуун</b> (де Вокулёрын хууль): налуу k = " + fmt.num(f.a, 3) + " маг/″² → <b>R<sub>e</sub> = (8.327/k)⁴ ≈ " + fmt.num(re, 3) + " кпк</b> (загварын утга " + RE + " кпк). Гэрэлтэлт төвдөө маш огцом, гадагшаа аажим буурдаг тул эллипс галактик тодорхой «ирмэг»-гүй. Ижил галактик хажуугаас E" + Math.round(10 * (1 - +X.p.q)) + ", туйлаас E0 харагдана — Хабблын анги харах чиглэлээс хамаарна."); } }
    },
    tick(dt) { const r = +X.p.speed; if (r) { t += dt * r; for (const p of sets) p.setTime(t); } },
    read() { const i = incl(), q = qApp(i), r = +X.p.r; return [["Харах өнцөг i", fmt.num(i, 3), "°"], ["Харагдах b/a", fmt.num(q, 3)], ["Харагдах анги", "E" + Math.round(10 * (1 - q))], ["Апертур r", fmt.num(r, 3), "кпк"], ["μ(r)", mu(r).toFixed(2), "маг/″²"], ["r / Rₑ", fmt.num(r / RE, 3)]]; },
    snap: () => ({ t: Math.round(t) }), load(s) { if (Number.isFinite(s.t)) t = s.t; },
  };
} };

/* ======================= m05 — Жигд бус галактик (Их Магелланы үүл): цефеидийн үе–гэрэлтэлтийн хамаарал ======================= */
// Харвардын хувьсах одод (HV) — LMC-ийн сонгодог цефеидүүд; үе нь каталогийн ойролцоо утга (хоног)
const CEPH = [["HV 12198", 3.52], ["HV 6093", 4.78], ["HV 2405", 6.92], ["HV 2854", 8.63], ["HV 2864", 10.99], ["HV 5655", 14.2], ["HV 1005", 18.7], ["HV 1023", 26.6], ["HV 2257", 39.4], ["HV 900", 47.5]];
const MU_LMC = 18.48;   // LMC-ийн зайн модуль (Pietrzyński нар 2019: 49.6 кпк)
const cShape = (ph) => -(Math.cos(TAU * ph) + 0.32 * Math.cos(2 * TAU * ph - 1.15)) / 1.19;   // гэрлийн муруйн хэлбэр (хурдан тодорч, аажим бүдгэрнэ); −1 = хамгийн тод
const PH_MAX = (() => { let b = 0, bv = 9; for (let i = 0; i < 2000; i++) { const s = cShape(i / 2000); if (s < bv) { bv = s; b = i / 2000; } } return b; })();
MODES.m05 = { title: "Жигд бус галактик", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.004, far: 4000, clock: { show: true, rate: 0 }, bloom: 1.1 }, make(S, X) {
  const T = S.T, lo = S.lo;
  deepSky(S, 1500, 1500, 23);
  S.galaxy({ type: "irregular", r: 4.5, n: lo ? 12000 : 46000, seed: 71 });
  cloud(S, lo ? 2500 : 8000, 72, (o, rnd) => { const x = SP.gauss(rnd) * 1.25, z = SP.gauss(rnd) * 0.36, k = 0.5 + rnd() * 0.6, c = Math.cos(0.5), s = Math.sin(0.5); o[0] = x * c + z * s - 0.3; o[1] = SP.gauss(rnd) * 0.18; o[2] = -x * s + z * c + 0.2; o[3] = k; o[4] = k * 0.84; o[5] = k * 0.62; o[6] = 0.012 + rnd() * 0.014; }, { gain: 0.7 });
  const NEB = [["Тарантул мананцар (30 Doradus)", [1.75, 0.12, -0.85], 0.3, 81], ["N11 мананцар", [-1.9, 0.05, -1.3], 0.2, 82], ["N44 мананцар", [-0.4, -0.08, -1.5], 0.16, 83]];
  for (const n of NEB) { S.nebula({ type: "emission", r: n[2], pos: n[1], n: lo ? 110 : 320, seed: n[3], stars: lo ? 20 : 50, gain: 1.1 }); S.target({ k: "n" + n[3], n: n[0], pos: n[1], r: n[2] * 1.2 }); }
  const mwP = [-36, 20, -29]; S.galaxy({ type: "barred", r: 16, n: lo ? 6000 : 26000, arms: 4, wind: 4.4, pos: mwP, tilt: [58, 24], seed: 11 }); anchor(S, "mw", "Сүүн зам (50 кпк)", mwP, 16, "#ffe0b0", 6);
  const smP = [13, -7, 17]; S.galaxy({ type: "irregular", r: 2.2, n: lo ? 1500 : 5000, pos: smP, seed: 22 }); anchor(S, "smc", "Бага Магелланы үүл", smP, 2.2, "#bcd0ff", 3);
  const rnd = SP.rng(905);
  const stars = CEPH.map((c, i) => { const a = rnd() * TAU, r = 0.5 + rnd() * 2.6, P = c[1], lp = Math.log10(P);
    const st = S.star({ k: "c" + i, n: c[0], r: 0.0016, pos: [r * Math.cos(a), SP.gauss(rnd) * 0.12, r * Math.sin(a)], temp: 5900, light: false, spots: 0.1, corona: { size: 5, k: 0.35 }, prio: 6 });
    dim(st, 0.7, 1.8); st.ci = i; st.P = P; st.ph0 = rnd(); st.r0 = 0.0012 + 0.0006 * lp; st.amp = 0.22 + 0.2 * lp; st.m0 = -2.43 * (lp - 1) - 4.05 + MU_LMC + 0.09 * nz(i, 5); return st; });
  let sel = stars[4], t = 0, tSel = 0, lastPlot = -1e9, meas = null, done = new Map(), pulsed = false;
  const phase = (st) => { const p = (t / st.P + st.ph0) % 1; return p < 0 ? p + 1 : p; };
  const mag = (st) => st.m0 + st.amp * cShape(phase(st));
  const cyc = (st) => Math.floor(t / st.P + st.ph0 - PH_MAX);
  const RATES = [0.5, 2, 5, 10, 20], autoRate = (P) => RATES.find((q) => q >= P / 4) || 20;
  function graph() {
    if (X.p.graph === "pl") { X.chartCfg({ x: "lg P (P — хоног)", y: "Дундаж харагдах хэмжээ ⟨m⟩", type: "scatter", fit: true, series: [{ n: "Цефеид", c: "#e11d48" }] }); X.plotSet(0, [...done.values()].map((d) => [+Math.log10(d.P).toFixed(3), +d.m.toFixed(2)])); }
    else { X.chartCfg({ x: "Хугацаа, хоног", y: "Харагдах хэмжээ m (бага = тод)", type: "line", fit: false, series: [{ n: sel.n, c: "#2563eb" }] }); lastPlot = -1e9; tSel = t; }
  }
  function pick(b) { if (!b || b.ci == null || b === sel) return; if (meas) { X.note("Хэмжилт дуустал хүлээнэ үү."); return; } sel = b; tSel = t; lastPlot = -1e9; if (X.p.graph !== "pl") X.plotSet(0, []); card(); X.step(0); }
  function card() { const d = done.get(sel.ci); S.card("<h5>" + esc(sel.n) + " — цефеид</h5><table><tr><td>Үе P</td><td>" + (d ? fmt.num(d.P, 4) + " хоног" : "хэмжээгүй") + "</td></tr><tr><td>⟨m⟩</td><td>" + (d ? d.m.toFixed(2) : "—") + "</td></tr><tr><td>M (P–L)</td><td>" + (d ? d.M.toFixed(2) : "—") + "</td></tr><tr><td>Зай</td><td>" + (d ? fmt.num(d.d, 3) + " кпк" : "—") + "</td></tr></table><small>Шар аварга од: лугшихдаа хэмжээ, температур нь өөрчлөгдөнө</small>"); }
  S.nav.onPick = (b) => { pick(b); }; S.nav.onSelect = (b) => { pick(b); };
  S.clock.text = () => fmt.num(t, 4) + " хоног";
  return {
    goal: "Их Магелланы үүл (LMC) — Сүүн замын дагуул, <b>жигд бус галактик</b>: тэгш хэмгүй, хий ихтэй, од идэвхтэй төрж буй. Яг энд Хенриетта Ливитт 1912 онд цефеидийн <b>үе–гэрэлтэлтийн хамаарлыг</b> нээсэн. Та цефеидүүдийн лугшилтын үеийг хэмжиж, P–L хамаарлыг байгуулан <b>LMC хүртэлх зайг</b> тооцоолно.",
    kit: ["Их Магелланы үүлний 3D загвар (хөндлөвч, HII мананцарууд)", "10 сонгодог цефеид (Харвардын HV каталог)", "Фотометр ба секунд хэмжигч", "Гэрлийн муруй / P–L график", "Алсад: Сүүн зам, Бага Магелланы үүл"],
    theory: "<b>Цефеид</b> — тогтмол үеэр лугшдаг шар аварга од. Үе P урт байх тусам од жинхэнэдээ тод: <b>M<sub>V</sub> = −2.43·(lg P − 1) − 4.05</b> (Benedict нар 2007).<br>LMC-ийн бүх цефеид биднээс бараг ижил зайд тул харагдах хэмжээ ⟨m⟩ ба lg P шулуун хамааралтай — Ливиттийн нээлт.<br>Зайн модуль: m − M = 5·lg d − 5 → <b>d = 10<sup>(m − M + 5)/5</sup> пк</b>.<br><b>Жигд бус галактик</b> (Irr): спираль гар, товгоргүй; масс 10⁸–10¹⁰ M☉; хий, залуу цэнхэр од, ягаан HII мананцар ихтэй. Тарантул мананцар — Орон нутгийн бүлгийн хамгийн идэвхтэй од төрөх бүс.",
    safety: "Оддын хэмжээг ≈ 10⁷ дахин томруулсан (жинхэнэ цефеидийн радиус 30–150 R☉). Тоосны шингээлтийг тооцоогүй; од бүр P–L шулуунаас ±0.1 маг хазайна (галактикийн гүн, найрлага). Үеийн утгууд каталогийн ойролцоо.",
    steps: ["Цефеид дээр дарж (эсвэл жагсаалтаас) сонгон очиж, лугшихыг нь ажигла.", "«Үеийг хэмжих» товчийг дар: багаж дараалсан хоёр хамгийн тод агшны хоорондох хугацааг хэмжинэ.", "«Дараагийн од» товчоор шилжиж дор хаяж 5 цефеидийг хэмж (богино ба урт үетэй).", "Графикийг «P–L хамаарал» болгож шулууны налууг хар.", "Хүснэгтийн зайн дунджийг LMC-ийн орчин үеийн утга 49.6 кпк-тэй харьцуул.", "Тарантул мананцар руу нисэж од төрөх бүсийг ажигла."],
    params: [
      { k: "star", n: "Цефеид", opts: CEPH.map((c, i) => [i, c[0]]), v: 4 },
      { k: "speed", n: "Цагийн хурд", opts: SPD([2, 0.5, 5, 10, 20, 0], "хоног/с"), v: 2 },
      { k: "graph", n: "График", opts: [["lc", "Гэрлийн муруй (сонгосон од)"], ["pl", "P–L хамаарал (бүх хэмжилт)"]], v: "lc" },
    ],
    actions: [{ k: "meas", n: "Үеийг хэмжих", pri: true, icon: "timer" }, { k: "next", n: "Дараагийн од", icon: "arrow" }, { k: "go", n: "Од руу нисэх", icon: "eye" }],
    chart: { x: "Хугацаа, хоног", y: "Харагдах хэмжээ m (бага = тод)", type: "line", series: [{ n: "Гэрлийн муруй", c: "#2563eb" }] },
    cols: ["Од", "P, хоног", "lg P", "⟨m⟩", "M (P–L)", "d, кпк"],
    reset() { t = 0; meas = null; done = new Map(); sel = stars[+X.p.star] || stars[4]; X.act("next", { disabled: false }); graph(); S.frame({ center: [0, 0, 0], w: 11, h: 8, dir: [0.2, 0.62, 0.76] }, 0); S.card(null); },
    onParam(k, val) { if (k === "star") { const b = stars[+val]; if (b && b !== sel) { if (meas) { X.setParam("star", sel.ci); X.note("Хэмжилт дуустал хүлээнэ үү."); } else pick(b); } } else if (k === "graph") { graph(); if (val === "pl") X.step(3); } },
    onAction(k) {
      if (k === "go") { S.goto(sel, { dist: 9, sec: 2 }); return; }
      if (k === "next") { if (meas) return; let i = sel.ci; for (let j = 1; j <= stars.length; j++) { const q = (sel.ci + j) % stars.length; if (!done.has(q)) { i = q; break; } } pick(stars[i]); X.setParam("star", sel.ci); return; }
      if (meas) { X.note("Хэмжилт явагдаж байна…"); return; }
      const r = autoRate(sel.P); X.setParam("speed", r); meas = { st: sel, c0: cyc(sel), t1: null }; X.act("next", { disabled: true }); X.note("Хамгийн тод агшныг хүлээж байна (цагийн хурд " + r + " хоног/с)."); X.step(1);
    },
    tick(dt) {
      const r = +X.p.speed; if (r) t += dt * r;
      if (r || !pulsed) { pulsed = true; for (const st of stars) { const ph = phase(st), s = cShape(ph); st.setR(st.r0 * (1 + 0.07 * Math.sin(TAU * (ph - PH_MAX - 0.25)))); const Tk = Math.round((5850 - 520 * s) / 20) * 20; if (Tk !== st.temp) st.setTemp(Tk); } }
      if (r && X.p.graph !== "pl" && t - lastPlot >= sel.P / 36) { lastPlot = t; X.plot(0, +(t - tSel).toFixed(2), +(mag(sel) + 0.012 * nz(t, 3)).toFixed(3)); }
      if (meas) { const st = meas.st, c = cyc(st);
        if (c > meas.c0) { const tm = (c + PH_MAX - st.ph0) * st.P + 0.006 * st.P * nz(st.ci, meas.t1 == null ? 7 : 9);   // максимумын яг агшин + цаг тэмдэглэлийн алдаа
          if (meas.t1 == null) { meas.t1 = tm; meas.c0 = c; }
          else { const P = (tm - meas.t1) / Math.max(1, c - meas.c0), m = st.m0 + 0.02 * nz(st.ci, 11), M = -2.43 * (Math.log10(P) - 1) - 4.05, d = Math.pow(10, (m - M + 5) / 5) / 1e3;
            done.set(st.ci, { n: st.n, P, m, M, d }); meas = null; X.act("next", { disabled: false });
            X.clearRows(); let sum = 0; for (const q of done.values()) { X.row([q.n, +q.P.toFixed(2), +Math.log10(q.P).toFixed(3), +q.m.toFixed(2), +q.M.toFixed(2), +q.d.toFixed(1)]); sum += q.d; }
            if (X.p.graph === "pl") graph(); card(); X.step(1); if (done.size >= 5) { X.step(2); X.step(4);
              X.result("<b>" + done.size + " цефеидийн дундаж зай: " + fmt.num(sum / done.size, 3) + " кпк</b> (" + fmt.num(sum / done.size * 3.2616, 3) + " мянган гэрлийн жил); орчин үеийн утга 49.6 кпк. Үе урт цефеид илүү тод: lg P нэгжээр өсөхөд ⟨m⟩ ≈ 2.4 маг-аар багасна (≈ 9 дахин тод). Энэ хамаарлаар Хаббл 1924 онд Андромедагийн зайг хэмжиж, галактикууд Сүүн замаас гадна оршдогийг баталсан."); } } } }
    },
    read() { const d = done.get(sel.ci); return [["Хугацаа", fmt.num(t, 4), "хоног"], ["Сонгосон од", sel.n], ["Харагдах хэмжээ m", mag(sel).toFixed(2)], ["Хэмжилт", meas ? (meas.t1 == null ? "1-р максимумыг хүлээж байна" : "2-р максимумыг хүлээж байна") : d ? "P = " + fmt.num(d.P, 4) + " хоног" : "—"], ["Зай", d ? fmt.num(d.d, 3) : "—", "кпк"], ["Хэмжсэн од", done.size + " / " + stars.length]]; },
    busy: () => !!meas,
    snap: () => ({ t: +t.toFixed(2), sel: sel.ci }), load(s) { if (Number.isFinite(s.t)) t = s.t; if (stars[s.sel] && !meas) sel = stars[s.sel]; },
  };
} };

/* ======================= m06 — Галактикийн төв: Sgr A*-ийн хувийн хөдөлгөөн → Нарны тойрог замын хурд, галактик жил ======================= */
// (S-оддын тойрог замаар Sgr A*-г «жинлэх» туршилт — lab-sim-bhn.js m07. Энд төв өөрөө хөдөлдөг эсэхийг радио интерферометрээр хэмжинэ.)
// Reid & Brunthaler (2004, ApJ 616, 872): VLBA, 43 ГГц (λ = 7 мм), 1995–2003 он; Sgr A*-ийн квазар J1745−283 ба J1748−291-тэй харьцуулсан хувийн хөдөлгөөн
//   μ_l = −6.379 ± 0.026 мас/жил (галактикийн хавтгайн дагуу), μ_b = −0.202 ± 0.019 мас/жил. R₀ = 8.178 кпк (GRAVITY 2019, A&A 625, L10).
// Нарны өвөрмөц хурд (V, W)⊙ = (12.24, 7.25) км/с (Schönrich, Binney & Dehnen 2010, MNRAS 403, 1829).
// Нэг ажиглалтын байрлалын алдаа ≈ 0.6·λ/B (B — интерферометрийн суурь), сарнилын хязгаар 0.07 мас — загварын үнэлгээ (ойролцоо). Квазаруудын чиглэл, зайг үзэгдэлд шахаж зурсан.
const PM_L = -6.379, PM_B = -0.202, PM_T0 = 1995, K474 = 4.74047, VSUN = 12.24, WSUN = 7.25, PM_CAMP = [1995.2, 1996.3, 1997.2, 1998.4, 1999.5, 2000.9, 2002.2, 2003.4];
const pmSig = (Bkm) => Math.hypot(0.6 * 7e-3 / (Bkm * 1e3) * 206264806, 0.07);   // мас
MODES.m06 = { title: "Галактикийн төв", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.02, far: 3000, clock: { show: true, rate: 0 }, bloom: 0.9 }, make(S, X) {
  const T = S.T, gal = S.galaxy({ type: "barred", r: 16, n: S.lo ? 16000 : 70000, arms: 4, wind: 4.4, bulge: 0.2, thick: 0.03, seed: 11, rot: { v: 225 * KMS, rc: 1 / 16 } }); gal.g.rotation.y = 0.47;
  deepSky(S, 1200, 1500, 5); if (S.lo && gal.core?.material?.uniforms?.uK) gal.core.material.uniforms.uK.value *= 0.5;   // lo горимд цөмийн гэрэлтэлт цайрдаг
  const sgr = S.blackHole({ k: "sgra", n: "Sgr A* (галактикийн төв)", rs: 4e-10, disk: false, prio: 9 });
  const sun = dim(S.star({ k: "sun", n: "Нар", r: 2.3e-11, pos: [-8.18, 0, 0], temp: 5772, light: false, corona: false, prio: 9 }), 0.4, 1.6, 0.5);
  const QS = [["q1", "Квазар J1745−283", galXYZ(-2, 8, 24)], ["q2", "Квазар J1748−291", galXYZ(-9, -5, 24)]].map(([k, n, p]) => anchor(S, k, n, p, 1.5, "#c4b5fd", 4));
  const orb = S.circle(1, { color: "#ffd166", opacity: 0.4, n: 220 }), grid = S.grid({ r: 20, rings: [5, 10, 15, 20], spokes: 12, color: "#3d5a8c", opacity: 0.25 });
  const NSEG = 28, mkLos = (c, o) => { const l = S.line(Array.from({ length: NSEG }, () => [0, 0, 0]), { color: c, opacity: o }); l.frustumCulled = false; return l; }, los = [mkLos("#f472b6", 0.95), mkLos("#a78bfa", 0.6), mkLos("#a78bfa", 0.6)];
  const setLos = (l, a, b) => { const p = l.geometry.attributes.position; for (let i = 0; i < NSEG; i++) { const f = i / (NSEG - 1); p.setXYZ(i, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f); } p.needsUpdate = true; };
  const ex = new T.Vector3(1, 0, 0), ey = new T.Vector3(0, 0, -1), far = new T.Vector3(), vTo = new T.Vector3(), vLb = new T.Vector3(), arr = S.arrow([0, 0, 0], [1, 0, 0], { color: "#ffd166", width: 0.13, head: 3.5 }), vmk = S.mark(() => vLb, "", { color: "#ffd166" });
  let obs = [], tO = 0, orbit = null, camp = null, fitL = null, fitB = null, lastV = "", nDone = 0;
  const R0p = () => +X.p.R0 || 8.18, sig = () => pmSig(+X.p.B || 8611);
  const vTot = () => (fitL ? K474 * Math.abs(fitL.a) * R0p() : K474 * Math.abs(PM_L) * 8.178), theta0 = () => vTot() - VSUN, Tgal = () => TAU * R0p() / (theta0() * KMS);   // сая жил
  function place() {
    const r = R0p(), th = Math.PI - (theta0() * KMS / r) * tO; sun.pos.set(r * Math.cos(th), 0, -r * Math.sin(th)); ex.copy(sun.pos).multiplyScalar(-1 / r); ey.set(Math.sin(th), 0, Math.cos(th));   // ey — Нарны хөдөлгөөний чиглэл (l = 90°)
    orb.scale.setScalar(r); far.copy(sun.pos).addScaledVector(ex, 24); setLos(los[0], sun.pos, far); setLos(los[1], sun.pos, QS[0].pos); setLos(los[2], sun.pos, QS[1].pos);
    vTo.copy(sun.pos).addScaledVector(ey, 4.2); arr.set(sun.pos, vTo); vLb.copy(sun.pos).addScaledVector(ey, 4.6); const tx = "v☉ ≈ " + Math.round(vTot()) + " км/с (l = 90° чиглэлд)"; if (tx !== lastV) { lastV = tx; vmk.set(tx); }
    gal.setTime(-tO);
  }
  function setView(sec) {
    const lv = X.p.view === "los"; arr.obj.visible = !lv; vmk.show(!lv);   // камер руу чиглэсэн сум бүдүүн зурвас болдог тул энэ харагдацад нууна
    if (lv) S.view({ pos: [sun.pos.x - ex.x * 4.5 + ey.x * 0.6, 1.5, sun.pos.z - ex.z * 4.5 + ey.z * 0.6], target: [0, 0, 0] }, sec, !!orbit);
    else S.frame({ center: [8, 0, -1.5], w: 54, h: 33, dir: [0.18, 0.66, 0.73] }, sec);
  }
  function refit() { const pl = obs.map((o) => [o.t - PM_T0, o.dl]), pb = obs.map((o) => [o.t - PM_T0, o.db]); fitL = obs.length >= 2 ? lin(pl) : null; fitB = obs.length >= 2 ? lin(pb) : null;
    if (fitL) { const tm = obs.reduce((s, o) => s + o.t, 0) / obs.length, sxx = obs.reduce((s, o) => s + (o.t - tm) ** 2, 0), sm = Math.sqrt(obs.reduce((s, o) => s + o.s * o.s, 0) / obs.length); fitL.err = sxx > 1e-6 ? sm * 0.7 / Math.sqrt(sxx) : 9; fitL.span = Math.max(...obs.map((o) => o.t)) - Math.min(...obs.map((o) => o.t)); } }
  function panel() {
    const W = 236, H = 104, el = S.card("<h5>VLBA-ийн астрометр: Sgr A*</h5><table><tr><td>Ажиглалт</td><td>" + obs.length + (fitL ? " (" + fitL.span.toFixed(1) + " жил)" : "") + "</td></tr><tr><td>μ<sub>l</sub> (хавтгайн дагуу)</td><td><b>" + (fitL && fitL.span >= 1 ? fitL.a.toFixed(2) + " ± " + Math.min(fitL.err, 9).toFixed(2) + " мас/жил" : "—") + "</b></td></tr><tr><td>μ<sub>b</sub> (перпендикуляр)</td><td>" + (fitB && fitL.span >= 1 ? fitB.a.toFixed(2) + " мас/жил" : "—") + "</td></tr><tr><td>1 ажиглалтын алдаа</td><td>± " + sig().toFixed(2) + " мас</td></tr></table><small>Квазаруудтай харьцуулсан байрлал (мас). Тасархай шугам — галактикийн хавтгай; l зүүн тийш өснө.</small>");
    const cv = document.createElement("canvas"); cv.width = W * 2; cv.height = H * 2; cv.style.width = "100%"; cv.style.display = "block"; cv.style.marginTop = "6px"; cv.style.borderRadius = "6px"; el.append(cv); const c = cv.getContext("2d"); c.scale(2, 2);
    c.fillStyle = "#070d1a"; c.fillRect(0, 0, W, H); const lo = Math.min(-12, ...obs.map((o) => o.dl - 4)), hi = Math.max(4, ...obs.map((o) => o.dl + 4)), k = (W - 20) / (hi - lo), px = (dl) => 10 + (hi - dl) * k, py = (db) => H / 2 - db * k;
    c.strokeStyle = "rgba(148,163,184,.55)"; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(4, py(0)); c.lineTo(W - 4, py(0)); c.stroke(); c.setLineDash([]);
    c.font = "9px Manrope, system-ui, sans-serif"; c.fillStyle = "#94a3b8"; const st = hi - lo > 120 ? 50 : hi - lo > 50 ? 20 : hi - lo > 20 ? 10 : 5; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) { c.fillRect(px(v), H - 12, 1, 4); c.textAlign = "center"; c.fillText(String(v), px(v), H - 2); }
    c.textAlign = "left"; c.fillText("Δl, мас", 6, 11); c.strokeStyle = "#c4b5fd"; c.beginPath(); c.moveTo(px(0) - 5, py(0)); c.lineTo(px(0) + 5, py(0)); c.moveTo(px(0), py(0) - 5); c.lineTo(px(0), py(0) + 5); c.stroke(); c.fillStyle = "#c4b5fd"; c.fillText(String(PM_T0), px(0) + 4, py(0) - 7);
    if (fitL && fitB) { c.strokeStyle = "rgba(244,114,182,.7)"; c.beginPath(); c.moveTo(px(fitL.b), py(fitB.b)); const te = Math.max(...obs.map((o) => o.t)) - PM_T0; c.lineTo(px(fitL.b + fitL.a * te), py(fitB.b + fitB.a * te)); c.stroke(); }
    for (const o of obs) { const x = px(o.dl), y = py(o.db), e = Math.max(o.s * k, 1.5); c.strokeStyle = "rgba(244,114,182,.6)"; c.beginPath(); c.moveTo(x - e, y); c.lineTo(x + e, y); c.moveTo(x, y - e); c.lineTo(x, y + e); c.stroke(); c.fillStyle = "#f9a8d4"; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); }
    if (obs.length) { const o = obs[obs.length - 1]; c.fillStyle = "#fbcfe8"; c.textAlign = px(o.dl) > W - 50 ? "right" : "left"; c.fillText(o.t.toFixed(1), px(o.dl) + (px(o.dl) > W - 50 ? -5 : 5), py(o.db) - 6); }
  }
  function observe(yr) {
    const key = Math.round(yr * 4); if (obs.some((o) => o.key === key)) { X.note(yr.toFixed(2) + " онд аль хэдийн ажигласан — оноо өөрчил."); return false; }
    const s = sig(), dt = yr - PM_T0, o = { key, t: yr, s, dl: PM_L * dt + s * 1.2 * nz(key, 1 + s), db: PM_B * dt + s * 1.2 * nz(key, 2 + s) }; obs.push(o); obs.sort((a, b) => a.t - b.t); refit();
    X.clearRows(); for (const q of obs) X.row([q.t.toFixed(2), q.dl.toFixed(2), q.db.toFixed(2), "± " + q.s.toFixed(2), "", ""]);
    X.plotSet(0, obs.map((q) => [+q.t.toFixed(2), +q.dl.toFixed(2)])); X.plotSet(1, obs.map((q) => [+q.t.toFixed(2), +q.db.toFixed(2)])); X.step(1); panel(); place(); conclude(); return true;
  }
  function conclude() {
    if (!fitL || obs.length < 5 || fitL.span < 3) return; X.step(2); const mu = fitL.a, v = vTot(), th0 = theta0(), Tg = Tgal(), vz = K474 * Math.abs(fitB.a) * R0p(), M = th0 * th0 * R0p() / GK;
    X.clearRows(); obs.forEach((q, i) => X.row([q.t.toFixed(2), q.dl.toFixed(2), q.db.toFixed(2), "± " + q.s.toFixed(2), i === obs.length - 1 ? mu.toFixed(3) + " ± " + fitL.err.toFixed(3) : "", i === obs.length - 1 ? Math.round(v) : ""]));
    X.result("Sgr A* алсын квазаруудтай харьцуулахад галактикийн хавтгайн дагуу жилд <b>μ<sub>l</sub> = " + mu.toFixed(2) + " ± " + fitL.err.toFixed(2) + " мас</b> шилжиж байна (Reid & Brunthaler 2004: −6.379 ± 0.026). Энэ нь Sgr A* хөдөлж буй хэрэг биш — <b>Нар галактикийн төвийг тойрон эргэж буйн тусгал</b>. R₀ = " + R0p().toFixed(2) + " кпк зайд v = 4.74·|μ|·R₀ = <b>" + Math.round(v) + " км/с</b>; Нарны өвөрмөц хурд 12 км/с-ийг хасвал галактикийн эргэлтийн хурд Θ₀ ≈ " + Math.round(th0) + " км/с, <b>галактик жил T = 2πR₀/Θ₀ ≈ " + Math.round(Tg) + " сая жил</b> — Нар үүссэнээсээ хойш (4.57 тэрбум жил) ≈ " + Math.round(4570 / Tg) + " удаа тойрчээ. Тойрог зам доторх масс M = Θ₀²R₀/G ≈ " + fmt.sci(M, 2) + " M☉. Хавтгайд перпендикуляр шилжилт μ<sub>b</sub> = " + fitB.a.toFixed(2) + " мас/жил → " + vz.toFixed(1) + " км/с нь Нарны «дээш» чиглэсэн хөдөлгөөн (7.25 км/с)-тэй алдааны хүрээнд тэнцэнэ: <b>Sgr A* өөрөө ≈ 1 км/с-ээс бага хурдтай, бараг хөдөлгөөнгүй</b>. Эргэн тойрны одод нь мянга мянган км/с хурдтай эргэлдэж байхад ийм тайван байгаа нь түүнийг асар хүнд (≥ 4×10⁵ M☉), галактикийн жинхэнэ динамик төв гэдгийг харуулна.");
  }
  S.clock.text = () => (orbit ? "Нар тойрч байна: " + fmt.num(tO, 3) + " сая жил" : "Ажиглалтын он: " + (+X.p.yr).toFixed(2));
  return {
    goal: "Сүүн замын төвд орших радио эх үүсвэр <b>Sgr A*</b> үнэхээр галактикийн хөдөлгөөнгүй төв мөн үү? Дэлхийн хэмжээний радио интерферометрээр түүний байрлалыг алсын квазаруудтай харьцуулан олон жил хэмжиж <b>хувийн хөдөлгөөн μ</b>-г олно. Үүнээс Нарны тойрог замын хурд, <b>галактик жил</b>-ийн урт, Sgr A* өөрөө хөдөлдөггүйг гаргана.",
    kit: ["Сүүн замын 3D загвар: Sgr A* (төв), Нар ба түүний тойрог зам (1 нэгж = 1 кпк)", "VLBA радио интерферометр: λ = 7 мм, суурь 8 611 км хүртэл — нарийвчлал ≈ 0.1 мас (Сар дээрх зоосны хэмжээ)", "Тулгуур квазарууд J1745−283, J1748−291 (тэрбум гэрлийн жилийн цаана — хөдөлгөөнгүй)", "Байрлалын зураг (карт), шилжилт–хугацааны график"],
    theory: "Ажиглагч хөдөлбөл ойрын биет алсын дэвсгэртэй харьцуулахад эсрэг зүгт шилжиж харагдана. Нар галактикийн төвийг v хурдтай тойрдог тул R₀ зайд орших төв тэнгэрт <b>μ = v / (4.74·R₀)</b> хурдтай шилжинэ (μ — мас/жил, v — км/с, R₀ — кпк; 4.74 км/с = 1 а.н./жил).<br>Интерферометрийн өнцгийн ялгах чадвар <b>θ ≈ λ/B</b>: λ = 7 мм, B = 8 611 км үед 0.17 мас. Суурь богиносоход байрлалын алдаа өснө.<br>v-ээс Нарны өвөрмөц хурдыг (12 км/с) хасвал галактикийн эргэлтийн хурд Θ₀; <b>галактик жил T = 2πR₀ / Θ₀</b>; тойрог зам доторх масс M = Θ₀²·R₀ / G.<br>Хэрэв Sgr A* өөрөө хөнгөн биет байсан бол эргэн тойрны оддын таталцалд түлхэгдэн хэдэн арван км/с хурдтай «броуны хөдөлгөөн» хийх байв.",
    safety: "Sgr A*-ийн бодит шилжилтийг Reid & Brunthaler (2004)-ийн хэмжсэн утгаар (μ<sub>l</sub> = −6.379, μ<sub>b</sub> = −0.202 мас/жил) өгсөн; нэг ажиглалтын алдааг 0.6·λ/B гэж үнэлсэн (ойролцоо), жилийн параллаксыг (0.12 мас) тооцоогүй. 3D үзэгдэлд квазаруудын зай (тэрбум гэрлийн жил) ба өнцгийн зайг шахаж, Нар болон шугамуудыг томруулж үзүүлсэн. Нарны тойрог замыг дугуй гэж авсан.",
    steps: ["«Он» гулсуураар ажиглалтын оноо сонгож «Байрлалыг хэмжих» дар. Картын зурагт Sgr A*-ийн байрлал тэмдэглэгдэнэ.", "Хэдэн жилийн зайтай 5-аас доошгүй удаа хэмж (эсвэл «1995–2003 оны хөтөлбөр»). Шилжилт–хугацааны шулууны налуу нь μ.", "Үр дүнгээс Нарны хурд v, галактик жилийн уртыг унш. R₀-г өөрчилбөл v хэрхэн өөрчлөгдөх вэ?", "Суурийн уртыг 500 км болгож дахин хэмж: алдаа хэрхэн өсөв? Яагаад тив дамнасан интерферометр хэрэгтэй вэ?", "«Галактик жилийг гүйлгэх» дарж Нарыг бүтэн тойруулан, төв рүү харах шугам квазаруудын дэвсгэр дээр хэрхэн шилжихийг ажигла."],
    params: [
      { k: "yr", n: "Ажиглалтын он", min: 1995, max: 2025, step: 0.25, v: 1995 },
      { k: "B", n: "Интерферометрийн суурь B", u: "км", min: 300, max: 8600, step: 100, v: 8600 },
      { k: "R0", n: "Төв хүртэлх зай R₀", u: "кпк", min: 7.6, max: 8.8, step: 0.02, v: 8.18 },
      { k: "view", n: "Харагдац", opts: [["gal", "Галактикийг дээрээс"], ["los", "Нарны ардаас төв рүү"]], v: "gal" },
    ],
    actions: [{ k: "obs", n: "Байрлалыг хэмжих", pri: true, icon: "plus" }, { k: "camp", n: "1995–2003 оны хөтөлбөр", icon: "play" }, { k: "orbit", n: "Галактик жилийг гүйлгэх", icon: "timer" }, { k: "home", n: "Харагдацыг сэргээх", icon: "eye" }],
    chart: { x: "Он", y: "Байрлалын шилжилт, мас", type: "scatter", fit: true, series: [{ n: "Δl (хавтгайн дагуу)", c: "#e11d48" }, { n: "Δb (перпендикуляр)", c: "#2563eb" }] },
    cols: ["Он", "Δl, мас", "Δb, мас", "σ, мас", "μ_l, мас/жил", "v = 4.74·|μ_l|·R₀, км/с"],
    reset() { obs = []; tO = 0; orbit = null; camp = null; fitL = fitB = null; lastV = ""; nDone = 0; place(); setView(0); panel(); },
    onParam(k, v) { if (k === "view") { setView(1); } else if (k === "R0") { place(); if (X.p.view === "los") setView(0); conclude(); X.step(2); } else if (k === "B") { panel(); if (+v < 2000) X.step(3); } },
    onAction(k) {
      if (k === "home") { setView(0.8); return; }
      if (k === "orbit") { if (!orbit) { orbit = { t0: tO, T: Tgal() }; X.note("Нар " + Math.round(vTot()) + " км/с хурдтайгаар төвийг тойрч эхэллээ…"); } return; }
      if (camp) return; if (k === "obs") { observe(+X.p.yr); return; }
      camp = { i: 0, acc: 0.4 }; X.note("VLBA-ийн 8 удаагийн ажиглалтын хөтөлбөр (1995–2003)…");
    },
    tick(dt) {
      const d = Math.min(dt, 0.1);
      if (camp) { camp.acc += d; if (camp.acc >= 0.45) { camp.acc = 0; const y = PM_CAMP[camp.i++]; X.setParam("yr", Math.round(y * 4) / 4); observe(Math.round(y * 4) / 4); if (camp.i >= PM_CAMP.length) camp = null; } }
      if (orbit) { tO += d * orbit.T / 6.5; if (tO - orbit.t0 >= orbit.T) { tO = orbit.t0 + orbit.T; const Tg = orbit.T; orbit = null; nDone++; X.step(4); X.note("Нар нэг бүтэн тойрлоо: галактик жил ≈ " + Math.round(Tg) + " сая жил"); } place(); if (X.p.view === "los" && !S.nav.moved && S.nav.mode !== "fly") setView(0); }
    },
    read() { const s = sig(); return [["Ялгах чадвар λ/B", (7e-3 / ((+X.p.B || 8611) * 1e3) * 206264806).toFixed(2), "мас"], ["Байрлалын алдаа", "± " + s.toFixed(2) + " мас"], ["Ажиглалтын тоо", obs.length], ["μ_l", fitL && fitL.span >= 1 ? fitL.a.toFixed(3) : "—", "мас/жил"], ["Нарны хурд v", fitL && fitL.span >= 1 ? Math.round(vTot()) : "—", "км/с"], ["Галактик жил", fitL && fitL.span >= 1 ? Math.round(Tgal()) + " сая жил" : "—"], ["Нар тойрсон", (tO / Tgal() * 360 % 360).toFixed(0) + "°"]]; },
    busy: () => !!camp || !!orbit,
    snap: () => ({}), load() {},
  };
} };

/* ======================= m07 — Галактикийн эргэлт: Доплерийн шилжилтээр эргэлтийн муруй ======================= */
// нэр, зай (Мпк), системийн хурд (км/с), хавтгай хэсгийн хурд (км/с), өсөлтийн масштаб (кпк), хазайлт i°, оддын дискний радиус, HI дискний радиус (кпк)
const RGAL = { n3198: ["NGC 3198", 13.8, 663, 150, 2.6, 72, 11, 30], n2403: ["NGC 2403", 3.2, 133, 134, 2.8, 63, 8, 20], m33: ["M33 (Гурвалжны галактик)", 0.86, -179, 130, 4.0, 54, 8, 17], m31: ["M31 (Андромеда)", 0.78, -300, 235, 2.2, 77, 21, 35], n6503: ["NGC 6503", 6.3, 25, 116, 1.4, 74, 5, 20] };
const HA = 656.281;   // Hα шугамын тайван долгионы урт, нм
MODES.m07 = { title: "Галактикийн эргэлт", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.02, far: 6000, clock: { show: false, rate: 0 } }, make(S, X) {
  const T = S.T, lo = S.lo, tilt = new T.Group(); S.root.add(tilt);
  deepSky(S, 2500, 1800, 29);
  S.blackHole({ k: "c", n: "Галактикийн цөм", rs: 1e-9, disk: false, prio: 5 });
  const slit = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), new T.LineBasicMaterial({ color: 0xfde047, transparent: true, depthWrite: false })); slit.renderOrder = 9; S.root.add(slit);
  const axis = S.line([[-1, 0, 0], [1, 0, 0]], { color: "#fde047", opacity: 0.45 }), sP = new T.Vector3(), sMark = S.mark(() => sP, "", { color: "#fde047" });
  const gRed = S.glow([1, 0, 0], { size: 1, color: "#ff4030", k: 0.06, fall: 2.6 }), gBlue = S.glow([-1, 0, 0], { size: 1, color: "#3a78ff", k: 0.075, fall: 2.6 });
  const tHI = S.target({ k: "hi", n: "HI хийн дискний зах", pos: [0, 0, 0], r: 4 }), tSt = S.target({ k: "st", n: "Оддын диск (дээрээс)", pos: [0, 0, 0], r: 8, dir: [0.1, 0.5, 1] });
  const mR = new T.Vector3(), mB = new T.Vector3(), markR = S.mark(() => (X.p.tint ? mR : null), "холдож буй тал (улаан шилжилт)", { color: "#fca5a5" }), markB = S.mark(() => (X.p.tint ? mB : null), "ойртож буй тал (хөх шилжилт)", { color: "#93c5fd" });
  let gal = null, hi = null, far = null, key = "", d = RGAL.n3198, t = 0, vsys = null, scan = null, n = 0, ptsR = [], ptsB = [];
  const vrot = (R) => d[3] * (1 - Math.exp(-R / d[4])) * (1 + 0.025 * Math.sin(R * 1.3 + d[4]));
  const inc = () => +X.p.inc * D2R;
  // ажиглагч +Z тэнхлэгийн алсад; их тэнхлэг = X; +X тал холдоно
  const vlos = (x) => d[2] + Math.sign(x) * vrot(Math.abs(x)) * Math.sin(inc());
  function build() {
    const k = X.p.gal in RGAL ? X.p.gal : "n3198"; if (k === key) return; key = k; d = RGAL[k]; free(gal?.g); free(hi?.points);
    gal = S.galaxy({ type: "spiral", r: d[6], n: lo ? 16000 : 50000, gain: lo ? 1 : 0.6, arms: k === "m33" || k === "n2403" ? 3 : 2, wind: 3.2, bulge: k === "m31" ? 0.22 : 0.1, seed: 100 + k.length * 7 + k.charCodeAt(1), parent: tilt, rot: { v: d[3] * KMS, rc: d[4] / d[6] } });
    hi = S.belt({ n: lo ? 2500 : 8000, rIn: d[6] * 0.5, rOut: d[7], thick: 0.012, color: "#3f6fe0", size: d[7] * 0.0035, parent: gal.g, gain: 0.38 }); tHI.pos.set(-d[7] * 0.85, 0, 0); tHI.r = d[7] * 0.12; tSt.r = d[6];
    // алсаас харагдах оддын диск (экспоненциал, том цэгүүд): kit-ийн галактикийн цэгүүд HI дискний масштабт 1 px-ээс жижиг болж бүдгэрдэг
    far = cloud(S, lo ? 2500 : 7000, 131, (o, rnd) => { const R = Math.min(-(d[6] / 3.4) * Math.log(Math.max(rnd() * rnd(), 1e-9)), d[6] * 1.3), a = rnd() * TAU, kk = 0.3 + rnd() * 0.45, w = rnd() < 0.6; o[0] = R * Math.cos(a); o[1] = SP.gauss(rnd) * 0.02 * d[6]; o[2] = R * Math.sin(a); o[3] = kk; o[4] = kk * (w ? 0.85 : 0.9); o[5] = kk * (w ? 0.62 : 1.1); o[6] = d[7] * 0.003; }, { parent: gal.g, gain: 0.6 }); far.u.uRot.value.set(d[3] * KMS, d[4], 0, 0); hi.u.uRot.value.set(d[3] * KMS, d[4], 0, 0);
    axis.scale.setScalar(d[7]); gRed.position.set(d[7] * 0.5, 0, 0); gBlue.position.set(-d[7] * 0.5, 0, 0); gRed.material.uniforms.uSize.value = gBlue.material.uniforms.uSize.value = d[7] * 1.1; mR.set(d[7] * 0.8, 0, 0); mB.set(-d[7] * 0.8, 0, 0);
  }
  const xNow = () => (+X.p.x / 100) * d[7];
  function spec(x) { const v = vlos(x) + 4 * nz(x * 5.3, n), lam = HA * (1 + v / CKM); return { x, v, lam }; }
  function specSVG(s) {
    const W = 236, H = 92, l0 = HA * (1 + d[2] / CKM), half = 0.9, px = (l) => 10 + ((l - (l0 - half)) / (2 * half)) * (W - 20); let p = "";
    for (let i = 0; i <= 60; i++) { const l = l0 - half + (2 * half * i) / 60, y = 62 - 46 * Math.exp(-(((l - s.lam) / 0.045) ** 2)) - 3 * (0.5 + 0.5 * nz(i, s.x)); p += (i ? "L" : "M") + px(l).toFixed(1) + " " + y.toFixed(1); }
    let tk = ""; for (let q = -2; q <= 2; q++) { const l = l0 + q * 0.4; tk += '<line x1="' + px(l) + '" y1="66" x2="' + px(l) + '" y2="70" stroke="#94a3b8"/><text x="' + px(l) + '" y="82" font-size="9" fill="#cbd5e1" text-anchor="middle">' + l.toFixed(2) + "</text>"; }
    return '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '"><rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#0b1220" rx="6"/><line x1="10" y1="66" x2="' + (W - 10) + '" y2="66" stroke="#94a3b8"/>' + tk + '<line x1="' + px(l0) + '" y1="10" x2="' + px(l0) + '" y2="66" stroke="#94a3b8" stroke-dasharray="3 3"/><path d="' + p + '" fill="none" stroke="' + (s.lam > l0 + 0.01 ? "#f87171" : s.lam < l0 - 0.01 ? "#60a5fa" : "#e2e8f0") + '" stroke-width="1.8"/><text x="' + (W - 12) + '" y="18" font-size="9" fill="#cbd5e1" text-anchor="end">Hα, нм</text></svg>';
  }
  function place() {
    const x = xNow(); slit.position.set(x, 0, 0); slit.scale.set(d[7] * 0.035, d[7] * 0.2, d[7] * 0.035); sP.set(x, d[7] * 0.11, 0); const s = spec(x);
    sMark.set("Ан цав: x = " + fmt.num(x, 3) + " кпк"); tilt.rotation.x = Math.PI / 2 - inc(); gRed.visible = gBlue.visible = !!X.p.tint;
    S.card("<h5>" + esc(d[0]) + " — спектр</h5>" + specSVG(s) + "<table><tr><td>λ ажигласан</td><td>" + s.lam.toFixed(3) + " нм</td></tr><tr><td>Δλ = λ − λ₀</td><td>" + (s.lam - HA).toFixed(3) + " нм</td></tr><tr><td>v<sub>r</sub> = c·Δλ/λ₀</td><td>" + fmt.num(s.v, 4) + " км/с</td></tr></table><small>Тасархай шугам — галактикийн төвийн λ; зай " + d[1] + " Мпк</small>"); S.V.wake(); return s;
  }
  function record() {
    const s = place(); n++; const x = s.x, cen = Math.abs(x) <= d[7] * 0.021;
    if (cen) vsys = s.v; if (vsys == null) { X.note("Эхлээд төвд (x = 0) хэмжиж галактикийн системийн хурдыг олно уу."); return false; }
    const vr = cen ? 0 : Math.abs(s.v - vsys) / Math.sin(inc());
    X.row([+x.toFixed(1), +s.lam.toFixed(3), +(s.lam - HA).toFixed(3), +s.v.toFixed(0), cen ? "v систем" : +vr.toFixed(0)]);
    if (!cen) { (x > 0 ? ptsR : ptsB).push([+Math.abs(x).toFixed(1), +vr.toFixed(0)]); ptsR.sort((a, b) => a[0] - b[0]); ptsB.sort((a, b) => a[0] - b[0]); X.plotSet(0, ptsR); X.plotSet(1, ptsB); }
    X.step(cen ? 1 : 2); return true;
  }
  function kepler() { const Ro = d[6], v0 = vrot(Ro), p = []; for (let R = Ro; R <= d[7] + 0.01; R += (d[7] - Ro) / 14) p.push([+R.toFixed(1), +(v0 * Math.sqrt(Ro / R)).toFixed(0)]); X.plotSet(2, X.p.kep ? p : []); }
  const SC = [0, 6, 12, 20, 30, 42, 55, 70, 85, 100];
  const home = () => S.frame({ center: [0, 0, 0], w: d[7] * 2.5, h: d[7] * 1.5, dir: [0, 0.05, 1] }, 0);
  return {
    goal: "Вера Рубиний 1970-аад оны хэмжилтийг давтана: хажуу тийш хазайсан спираль галактикийн их тэнхлэгийн дагуу спектрографын ан цавыг шилжүүлж, <b>Hα шугамын Доплерийн шилжилтээс</b> эргэлтийн хурдыг радиус бүрд олж <b>эргэлтийн муруй v(R)</b>-ийг байгуулна. Муруй гадагшаа буурах уу, хавтгай хэвээр үү?",
    kit: ["5 бодит галактикийн загвар (оддын диск + HI хийн диск)", "Урт ан цавт спектрограф (шар хүрээ)", "Hα 656.281 нм шугамын спектр", "Доплерийн өнгөт тэмдэглэгээ", "v(R) график, Кеплерийн таамаг муруй"],
    theory: "<b>Доплерийн шилжилт:</b> Δλ/λ₀ = v<sub>r</sub>/c → v<sub>r</sub> = c·(λ − λ₀)/λ₀; λ₀(Hα) = 656.281 нм. 0.1 нм-ийн шилжилт ≈ 46 км/с.<br>Галактикийн төвийн шилжилт <b>системийн хурд</b> v<sub>сист</sub>-ийг (галактик бүхэлдээ холдох/ойртох) өгнө. Нэг тал нь бидэн рүү, нөгөө нь биднээс эргэх тул шугам хоёр тийш шилжинэ.<br>Бид дискийг i өнцгөөр хазгай харна (i = 90° — хажуугаас): <b>v<sub>эрг</sub> = |v<sub>r</sub> − v<sub>сист</sub>| / sin i</b>.<br><b>Кеплерийн таамаг:</b> хэрэв масс зөвхөн харагдах оддын дискэнд байсан бол гадна талд v ∝ 1/√R буурах ёстой (Нарны аймгийн гаригууд шиг). Бодит галактикт муруй <b>хавтгай</b> хэвээр үлддэг.",
    safety: "Эргэлтийн муруй нь хэвлэгдсэн HI/Hα хэмжилтийн гөлгөр ойролцоолол (Begeman 1989 г.м.). Оддын дискнээс гадна талд бодитоор устөрөгчийн 21 см-ийн радио шугамыг ашигладаг — энд бүх радиуст Hα гэж хялбарчилсан. Хэмжилтийн алдаа ±4 км/с. i < 30° үед sin i бага тул алдаа ихэсдэг.",
    steps: ["Ан цавыг төвд (x = 0) тавьж «Спектр хэмжих» — системийн хурд v<sub>сист</sub>-ийг ол.", "Ан цавыг баруун, зүүн тийш шилжүүлж шугам улаан/хөх тийш шилжихийг спектрээс ажигла.", "«Их тэнхлэгээр скан хийх» товчоор хоёр талын 18 цэгт хэмж.", "«Кеплерийн таамаг муруй»-г асааж хэмжсэн муруйтай харьцуул.", "Өөр галактик сонгож давт; хавтгай хэсгийн хурдыг харьцуул.", "Галактикийг тойрон нисэж, HI хийн диск (цэнхэр) оддын дискнээс хэр хол үргэлжилдгийг хар."],
    params: [
      { k: "gal", n: "Галактик", opts: Object.keys(RGAL).map((k) => [k, RGAL[k][0]]), v: "n3198" },
      { k: "x", n: "Ан цавын байрлал (их тэнхлэгээр)", u: "% R", min: -100, max: 100, step: 1, v: 0 },
      { k: "inc", n: "Хазайлт i", u: "°", min: 20, max: 88, step: 1, v: 72 },
      { k: "speed", n: "Эргэлтийн хурд (үзүүлэн)", opts: SPD([5, 0, 20], "сая жил/с"), v: 5 },
      { k: "tint", n: "Доплерийн өнгөт тэмдэглэгээ", bool: true, v: true }, { k: "kep", n: "Кеплерийн таамаг муруй", bool: true, v: false },
    ],
    actions: [{ k: "meas", n: "Спектр хэмжих", pri: true, icon: "plus" }, { k: "scan", n: "Их тэнхлэгээр скан хийх", icon: "play" }, { k: "home", n: "Ажиглагчийн талаас харах", icon: "eye" }],
    chart: { x: "Төвөөс зай R, кпк", y: "Эргэлтийн хурд, км/с", type: "both", series: [{ n: "Холдож буй тал", c: "#e11d48" }, { n: "Ойртож буй тал", c: "#2563eb" }, { n: "Кеплерийн таамаг", c: "#64748b" }] },
    cols: ["x, кпк", "λ, нм", "Δλ, нм", "v_r, км/с", "v эрг., км/с"],
    reset() { key = ""; build(); t = 0; vsys = null; scan = null; n = 0; ptsR = []; ptsB = []; place(); kepler(); home(); },
    onParam(k, val) {
      if (k === "gal") { build(); X.setParam("inc", d[5]); X.setParam("x", 0); vsys = null; ptsR = []; ptsB = []; X.clearRows(); X.plotClear(); place(); kepler(); home(); X.step(4); }
      else if (k === "kep") { kepler(); if (val) X.step(3); } else if (k !== "speed") { if (!scan) place(); }
    },
    onAction(k) {
      if (k === "home") { home(); return; } if (scan) { X.note("Скан явагдаж байна…"); return; }
      if (k === "scan") { scan = { i: 0, w: 0, list: [0].concat(SC.slice(1).flatMap((p) => [p, -p])) }; return; }
      record();
    },
    tick(dt) {
      const r = +X.p.speed; if (r && gal) { t += dt * r; gal.setTime(t); hi.setTime(t); far.setTime(t); }
      if (!scan) return; scan.w -= dt;
      while (scan && scan.w <= 0) { X.setParam("x", scan.list[scan.i]); record(); scan.i++; scan.w += 0.3;
        if (scan.i >= scan.list.length) { scan = null; const fl = ptsR.concat(ptsB).filter((p) => p[0] > d[6]); const vf = fl.reduce((a, p) => a + p[1], 0) / Math.max(1, fl.length), M = vf * vf * d[7] / GK;
          X.result("<b>" + esc(d[0]) + ":</b> системийн хурд ≈ " + fmt.num(vsys, 3) + " км/с; оддын дискний ирмэгээс (R = " + d[6] + " кпк) гадагш " + d[7] + " кпк хүртэл эргэлтийн хурд <b>≈ " + fmt.num(vf, 3) + " км/с орчим хавтгай</b> хэвээр. Кеплерийн таамгаар тэнд " + fmt.num(vrot(d[6]) * Math.sqrt(d[6] / d[7]), 3) + " км/с хүртэл буурах ёстой байв. Хавтгай муруй нь M(&lt;R) = v²R/G ≈ " + fmt.sci(M, 2) + " M☉ масс радиустай хамт шугаман өсөж байгааг — харагдах оддоос гадна <b>харанхуй материйн хүрээ</b> байгааг заана."); } }
    },
    read() { const x = xNow(), v = vlos(x); return [["Ан цав x", fmt.num(x, 3), "кпк"], ["λ (Hα)", (HA * (1 + v / CKM)).toFixed(3), "нм"], ["Харах шугамын хурд", fmt.num(v, 4), "км/с"], ["Системийн хурд", vsys == null ? "хэмжээгүй" : fmt.num(vsys, 4), "км/с"], ["v эрг. (тооцсон)", vsys == null ? "—" : fmt.num(Math.abs(v - vsys) / Math.sin(inc()), 3), "км/с"], ["Нэг тойролт (энд)", Math.abs(x) > 0.3 ? fmt.num(TAU * Math.abs(x) / (vrot(Math.abs(x)) * KMS), 3) : "—", "сая жил"]]; },
    busy: () => !!scan,
    snap: () => ({ t: Math.round(t) }), load(s) { if (Number.isFinite(s.t)) t = s.t; },
  };
} };

/* ======================= m08 — Галактикийн масс: дагуулуудын хурдаар M(<R) ======================= */
// Сүүн замын массын загвар (McMillan 2017-той нийцэх): гэрэлтэх (од + хий) ба NFW харанхуй хүрээ; M☉
const fExp = (x) => 1 - (1 + x) * Math.exp(-x);
const mLum = (R) => 6.0e10 * fExp(R / 2.6) + 1.1e10 * fExp(R / 7);
const mDark = (R) => { const x = R / 19.6; return 8.08e11 * (Math.log(1 + x) - x / (1 + x)); };
const vCirc = (R) => Math.sqrt(GK * (mLum(R) + mDark(R)) / R);
// нэр, төрөл, l°, b°, Нарнаас зай (кпк), үзэгдлийн хэмжээ (кпк), галактикийн төрөл
const TRC = [["Диск: R = 4 кпк-ийн одод", "disc", 4], ["Нарны орчим (R = 8.2 кпк)", "disc", 8.2], ["Диск: R = 12 кпк-ийн одод", "disc", 12], ["HI хий, R = 18 кпк", "disc", 18], ["HI хий, R = 25 кпк", "disc", 25],
  ["Нумын одой галактик", "sat", 5.6, -14.2, 26, 1.5, "elliptical"], ["Их Магелланы үүл", "sat", 280.5, -32.9, 50, 4.3, "irregular"], ["Луугийн одой", "sat", 86.4, 34.7, 76, 0.6, "elliptical"], ["Бага баавгайн одой", "sat", 105.0, 44.8, 76, 0.6, "elliptical"],
  ["Уран барималчийн одой", "sat", 287.5, -83.2, 86, 0.8, "elliptical"], ["NGC 2419 бөөгнөрөл", "sat", 180.4, 25.2, 83, 0.15, null], ["Хөлөг онгоцны одой (Carina)", "sat", 260.1, -22.2, 106, 0.7, "elliptical"], ["Зуухны одой (Fornax)", "sat", 237.1, -65.7, 147, 1.6, "elliptical"],
  ["Арслан II одой", "sat", 220.2, 67.2, 233, 0.5, "elliptical"], ["Арслан I одой", "sat", 226.0, 49.1, 254, 0.7, "elliptical"]];
MODES.m08 = { title: "Галактикийн масс", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.02, far: 9000, clock: { show: true, rate: 0 }, bloom: 0.9 }, make(S, X) {
  const T = S.T, lo = S.lo;
  deepSky(S, 3500, 1800, 37);
  const gal = S.galaxy({ type: "barred", r: 16, n: lo ? 14000 : 60000, arms: 4, wind: 4.4, bulge: 0.2, thick: 0.03, seed: 11, rot: { v: 225 * KMS, rc: 1 / 16 } });
  const hiGas = S.belt({ n: lo ? 2000 : 6000, rIn: 12, rOut: 27, thick: 0.012, color: "#3f6fe0", size: 0.14, gain: 0.5 }); hiGas.u.uRot.value.set(225 * KMS, 1, 0, 0);
  S.blackHole({ k: "c", n: "Сүүн замын төв", rs: 4e-10, disk: false, prio: 6 });
  const dm = S.puffs({ n: lo ? 60 : 160, seed: 45, gain: 0.5, fade: [0.2, 1.2], at: (i, r) => ({ p: [SP.gauss(r) * 90, SP.gauss(r) * 80, SP.gauss(r) * 90], s: 50 + r() * 60, c: "#5b3fd6", a: 0.03 + r() * 0.03 }) });
  const Y = new T.Vector3(0, 1, 0), tr = TRC.map((c, i) => {
    const o = { i, n: c[0], disc: c[1] === "disc" };
    if (o.disc) { o.R = c[2]; o.a0 = Math.PI + i * 1.9; o.body = dim(S.star({ k: "t" + i, n: c[0], r: 3e-11, temp: i >= 3 ? 9000 : 5772, light: false, corona: false, prio: 4 }), 0.4, 1.6, 1.5); o.ring = S.circle(o.R, { color: i >= 3 ? "#4f7dff" : "#ffd166", opacity: 0.4, n: 160 }); }
    else { const p = galXYZ(c[2], c[3], c[4]); o.u = new T.Vector3(p[0], p[1], p[2]); o.R = o.u.length(); o.u.normalize(); o.w = new T.Vector3().crossVectors(o.u, Y).applyAxisAngle(o.u, i * 1.3).normalize();
      o.body = anchor(S, "t" + i, c[0], p, c[5], c[6] === "irregular" ? "#bcd0ff" : "#ffe0b0", c[4] < 60 ? 3 : 2);
      if (c[6]) o.gal = S.galaxy({ type: c[6], r: c[5], n: Math.round((lo ? 900 : 3200) * (c[6] === "irregular" ? 2.5 : 1)), pos: p, seed: 200 + i, gain: 0.9 });
      else o.gal = { g: cloud(S, lo ? 150 : 500, 240, (q, rnd) => { q[0] = SP.gauss(rnd) * 0.04; q[1] = SP.gauss(rnd) * 0.04; q[2] = SP.gauss(rnd) * 0.04; q[3] = 1.4; q[4] = 1.2; q[5] = 0.9; q[6] = 0.006; }, { gain: 1 }).points }; }
    o.body.ti = i; o.vc = vCirc(o.R); return o; });
  const rv = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7dd3fc", opacity: 0.7 }), orb = S.circle(1, { color: "#7dd3fc", opacity: 0.5, n: 200 }), q1 = new T.Quaternion(), nrm = new T.Vector3();
  let sel = tr[1], t = 0, done = new Map();
  function place() {
    for (const o of tr) { const a = (o.vc * KMS / o.R) * t;
      if (o.disc) { const th = o.a0 - a; o.body.pos.set(o.R * Math.cos(th), 0, -o.R * Math.sin(th)); }
      else { o.body.pos.copy(o.u).multiplyScalar(o.R * Math.cos(a)).addScaledVector(o.w, o.R * Math.sin(a)); o.gal.g.position.copy(o.body.pos); } }
    const p = rv.geometry.attributes.position; p.setXYZ(1, sel.body.pos.x, sel.body.pos.y, sel.body.pos.z); p.needsUpdate = true; rv.geometry.computeBoundingSphere();
  }
  function selOrbit() { orb.scale.setScalar(sel.R); if (sel.disc) orb.quaternion.identity(); else { nrm.crossVectors(sel.u, sel.w).normalize(); orb.quaternion.copy(q1.setFromUnitVectors(Y, nrm)); } orb.visible = !!X.p.orb; for (const o of tr) if (o.ring) o.ring.visible = !!X.p.orb; }
  const vMeas = (o) => o.vc * (1 + 0.03 * nz(o.i, 13));
  function card() { const d = done.get(sel.i); S.card("<h5>" + esc(sel.n) + "</h5><table><tr><td>Төвөөс зай R</td><td>" + fmt.num(sel.R, 3) + " кпк</td></tr><tr><td>Тойрог замын хурд</td><td>" + (d ? fmt.num(d.v, 3) + " км/с" : "хэмжээгүй") + "</td></tr><tr><td>Тойрох үе</td><td>" + fmt.num(TAU * sel.R / (sel.vc * KMS) / 1e3, 3) + " тэрбум жил</td></tr><tr><td>M(&lt;R)</td><td>" + (d ? fmt.sci(d.M, 3) + " M☉" : "—") + "</td></tr></table><small>" + (sel.disc ? "Дискний од/хий — Доплерийн шилжилтээр" : "Дагуул — харах шугамын хурд ба хувийн хөдөлгөөнөөр (Gaia, HST)") + "</small>"); }
  function pick(b) { if (!b || b.ti == null) return; sel = tr[b.ti]; X.setParam("tr", sel.i); selOrbit(); card(); X.step(0); }
  S.nav.onPick = (b) => { pick(b); }; S.nav.onSelect = (b) => { pick(b); };
  S.clock.text = () => "+" + fmt.num(t, 4) + " сая жил";
  function replot() { const a = [...done.values()].sort((p, q) => p.R - q.R); X.plotSet(0, a.map((d) => [+d.R.toFixed(1), +(d.M / 1e10).toFixed(2)])); X.plotSet(1, a.map((d) => [+d.R.toFixed(1), +(mLum(d.R) / 1e10).toFixed(2)])); }
  return {
    goal: "Галактикийг жинлүүрт тавих боломжгүй — түүнийг <b>тойрон эргэх биетүүдийн хурдаар</b> жинлэнэ. Сүүн замын дискний одод, хий, 250 кпк хүртэлх дагуул галактикуудын тойрог замын хурдыг хэмжиж, радиус бүрийн доторх массыг M(&lt;R) = v²R/G-ээр олж, <b>гэрэлтэх масстай</b> харьцуулна.",
    kit: ["Сүүн зам ба 10 дагуул (бодит чиглэл, зай)", "Дискний одод, HI хийн үүл (5 радиус)", "Хурд хэмжигч (Доплер + хувийн хөдөлгөөн)", "Гэрэлтэх массын тооцоо (оддын тоо, хийн масс)", "M(&lt;R) график"],
    theory: "Тойрог замаар эргэх биетэд таталцал = төвд тэмүүлэх хүч: G·M(&lt;R)·m/R² = m·v²/R → <b>M(&lt;R) = v²·R / G</b>.<br>Нэгжээр: M = 2.325×10⁵ · v² · R (M☉; v — км/с, R — кпк). Нарны орчим: 225² × 8.2 × 2.325×10⁵ ≈ 9.6×10¹⁰ M☉.<br><b>Гэрэлтэх масс</b> (одод ≈ 6×10¹⁰ + хий ≈ 1.1×10¹⁰ M☉) 20 кпк-ээс цааш бараг өсөхгүй. Хэрэв өөр масс байхгүй бол тэндээс v ∝ 1/√R буурч, M(&lt;R) тогтмол болох ёстой.<br>Хэмжилт: M(&lt;R) 250 кпк хүртэл өссөөр ≈ 1.3×10¹² M☉ хүрнэ — галактикийн массын <b>≈ 95% нь харанхуй матери</b> (NFW хүрээ).",
    safety: "Дагуулуудын тойрог замыг тойрог гэж хялбарчилсан (бодит замууд сунасан; жинхэнэ судалгаанд олон дагуулын хурдны статистик ашигладаг). Хурдны «хэмжилт» нь McMillan (2017) загварын тойрог хурд ± 3%. Харанхуй материйн үүл (нил ягаан) зөвхөн дүрслэл.",
    steps: ["«Нарны орчим»-ыг сонгож «Хурдыг хэмжиж бүртгэх» — Нарны тойрог замын доторх массыг ол.", "Дискний бусад радиус, HI хийг хэмж: M(&lt;R) радиустай хамт өсөж байна уу?", "Дагуул галактик дээр дарж очоод хэмж (Магелланы үүл, Луу, Зуух, Арслан I…).", "Графикт динамик масс ба гэрэлтэх массын зөрүүг ажигла.", "Цагийг хурдасгаж дотор талын одод хэд тойрох хооронд дагуулууд бараг хөдлөхгүйг хар.", "Гадагш 250 кпк хүртэл нисэж галактикийн жинхэнэ хэмжээг мэдэр."],
    params: [
      { k: "tr", n: "Хэмжих биет", opts: TRC.map((c, i) => [i, c[0]]), v: 1 },
      { k: "speed", n: "Цагийн хурд", opts: SPD([10, 0, 50, 200], "сая жил/с"), v: 10 },
      { k: "orb", n: "Тойрог замын шугам", bool: true, v: true }, { k: "dm", n: "Харанхуй материйн хүрээ (дүрслэл)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Хурдыг хэмжиж бүртгэх", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн биет", icon: "arrow" }, { k: "go", n: "Биет рүү нисэх", icon: "eye" }],
    chart: { x: "Төвөөс зай R, кпк", y: "M(<R), ×10¹⁰ M☉", type: "both", series: [{ n: "Динамик масс v²R/G", c: "#e11d48" }, { n: "Гэрэлтэх масс", c: "#f59e0b" }] },
    cols: ["Биет", "R, кпк", "v, км/с", "M(<R), 10¹⁰ M☉", "Гэрэлтэх, 10¹⁰ M☉", "Харанхуй, %"],
    reset() { t = 0; done = new Map(); sel = tr[+X.p.tr] || tr[1]; dm.mesh.visible = !!X.p.dm; gal.setTime(0); hiGas.setTime(0); place(); selOrbit(); replot(); S.frame({ center: [10, -6, 0], w: 150, h: 100, dir: [0.3, 0.35, 1] }, 0); S.card(null); },
    onParam(k, val) { if (k === "tr") { const o = tr[+val]; if (o) { sel = o; selOrbit(); place(); card(); } } else if (k === "orb") selOrbit(); else if (k === "dm") { dm.mesh.visible = !!val; S.V.wake(); } else if (k === "speed" && +val >= 50) X.step(4); },
    onAction(k) {
      if (k === "go") { S.goto(sel.body, { sec: 2.4 }); return; }
      if (k === "next") { let i = sel.i; for (let j = 1; j <= tr.length; j++) { const q = (sel.i + j) % tr.length; if (!done.has(q)) { i = q; break; } } sel = tr[i]; X.setParam("tr", i); selOrbit(); place(); card(); return; }
      const v = vMeas(sel), M = v * v * sel.R / GK; done.set(sel.i, { n: sel.n, R: sel.R, v, M });
      X.clearRows(); for (const d of [...done.values()].sort((p, q) => p.R - q.R)) X.row([d.n, +d.R.toFixed(1), Math.round(d.v), +(d.M / 1e10).toFixed(2), +(mLum(d.R) / 1e10).toFixed(2), Math.round(clamp(1 - mLum(d.R) / d.M, 0, 1) * 100)]);
      replot(); card(); X.step(sel.disc ? (sel.i === 1 ? 0 : 1) : 2);
      const far = [...done.values()].filter((d) => d.R > 40); if (done.size >= 5 && far.length) { X.step(3); const mx = far.reduce((a, d) => (d.R > a.R ? d : a));
        X.result("<b>M(&lt;R) радиустай хамт өссөөр байна:</b> R = " + fmt.num(mx.R, 3) + " кпк дотор ≈ " + fmt.sci(mx.M, 2) + " M☉, гэтэл гэрэлтэх масс (од + хий) ердөө " + fmt.sci(mLum(mx.R), 2) + " M☉ — <b>" + Math.round((1 - mLum(mx.R) / mx.M) * 100) + "% нь харагдахгүй</b>. Оддын диск 15–20 кпк-д дуусдаг ч галактикийн таталцал 250 кпк-ийн цаана ч дагуулуудыг барьж байна: Сүүн замын нийт масс ≈ 1.3×10¹² M☉, түүний ихэнх нь харанхуй материйн хүрээ."); }
    },
    tick(dt) { const r = +X.p.speed; if (r) { t += dt * r; gal.setTime(-t); hiGas.setTime(-t); place(); } },
    read() { const d = done.get(sel.i); return [["Сонгосон", sel.n], ["Төвөөс зай R", fmt.num(sel.R, 3), "кпк"], ["Хурд v", d ? fmt.num(d.v, 3) : "хэмжээгүй", "км/с"], ["M(<R)", d ? fmt.sci(d.M, 3) : "—", "M☉"], ["Гэрэлтэх масс (<R)", fmt.sci(mLum(sel.R), 3), "M☉"], ["Хэмжсэн", done.size + " / " + tr.length]]; },
    snap: () => ({ t: Math.round(t), sel: sel.i }), load(s) { if (Number.isFinite(s.t)) { t = clamp(s.t, 0, 1e6); gal.setTime(-t); hiGas.setTime(-t); } if (tr[s.sel]) { sel = tr[s.sel]; selOrbit(); } place(); },
  };
} };

/* ======================= m09 — Галактикийн гэрэлтэлт: m → M → L, Талли–Фишер ======================= */
// түлхүүр, нэр, төрөл, RA°, Dec°, зай (Мпк), нийт харагдах хэмжээ V, радиус (кпк), хамгийн их эргэлтийн хурд (км/с; 0 — хамаарахгүй), хазайлт i°, гар, товгор
const LG = [["m31", "M31 Андромеда", "spiral", 10.685, 41.269, 0.765, 3.44, 21, 250, 77, 2, 0.24], ["m33", "M33 Гурвалжин", "spiral", 23.462, 30.660, 0.86, 5.72, 9, 120, 54, 3, 0.06], ["lmc", "Их Магелланы үүл", "irregular", 80.894, -69.756, 0.0496, 0.40, 4.5, 0, 35, 0, 0],
  ["n2403", "NGC 2403", "spiral", 114.214, 65.603, 3.2, 8.46, 9, 134, 63, 3, 0.06], ["m81", "M81 Бодегийн галактик", "spiral", 148.888, 69.065, 3.63, 6.94, 14, 230, 59, 2, 0.26], ["m101", "M101 Салхин сэнс", "spiral", 210.802, 54.349, 6.4, 7.86, 26, 195, 18, 4, 0.08],
  ["m51", "M51 Эргүүлэг", "spiral", 202.470, 47.195, 8.58, 8.36, 13, 200, 22, 2, 0.14], ["m104", "M104 Сомбреро", "spiral", 189.998, -11.623, 9.55, 8.0, 13, 360, 84, 2, 0.6], ["n3198", "NGC 3198", "spiral", 154.979, 45.550, 13.8, 10.3, 15, 150, 72, 2, 0.08], ["m87", "M87 (эллипс)", "elliptical", 187.706, 12.391, 16.5, 8.63, 19, 0, 0, 0, 0]];
const MSUN_V = 4.83;   // Нарны үнэмлэхүй хэмжээ (V)
MODES.m09 = { title: "Галактикийн гэрэлтэлт", scene: { unit: MPC, sky: false, sun: false, nearMax: 2e-5, far: 3000, clock: { show: false, rate: 0 }, bloom: 1 }, make(S, X) {
  const T = S.T, lo = S.lo, Y = new T.Vector3(0, 1, 0), v = new T.Vector3(), ax = new T.Vector3();
  deepSky(S, 900, 2400, 43);
  S.galaxy({ type: "barred", r: 0.016, n: lo ? 2200 : 10000, arms: 4, wind: 4.4, seed: 11, tilt: [20, 10] });
  const mw = S.blackHole({ k: "mw", n: "Сүүн зам (Дэлхий)", rs: 4e-13, disk: false, prio: 9 }); mw.rExt = 0.016;
  const gs = LG.map((g, i) => {
    const dir = SP.eq2three(g[3] * D2R, g[4] * D2R), u = new T.Vector3(dir[0], dir[1], dir[2]); u.normalize(); const p = u.clone().multiplyScalar(g[5]), R = g[7] / 1e3;
    const o = { i, k: g[0], n: g[1], type: g[2], D: g[5], m: g[6], R, v: g[8], M: g[6] - 5 * Math.log10(g[5] * 1e5), pos: p };
    o.L = Math.pow(10, 0.4 * (MSUN_V - o.M));
    const gal = S.galaxy({ type: g[2], r: R, n: lo ? 2200 : 10000, arms: g[10] || 2, wind: 3.2, bulge: g[11] || 0.14, pos: [p.x, p.y, p.z], seed: 300 + i * 7, gain: (lo ? 0.75 : 0.5) * clamp(0.75 + 0.25 * Math.log10(o.L / 1e10), 0.5, 1.2) });
    // дискний хэвийг харах шугамтай i өнцөг үүсгэхээр эргүүлнэ (i = 0° — нүүрээрээ)
    ax.crossVectors(u, Y).normalize(); v.copy(u).applyAxisAngle(ax, g[9] * D2R); gal.g.quaternion.setFromUnitVectors(Y, v);
    o.body = S.blackHole({ k: g[0], n: g[1], rs: R * 2e-8, pos: [p.x, p.y, p.z], disk: false, prio: 8 - i * 0.3 }); o.body.rExt = R; o.body.gi = i; return o; });
  const beam = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7dd3fc", opacity: 0.35 });
  let sel = gs[0], tf = [], inv = [], n = 0;
  const dCam = () => camPos(S, v).distanceTo(sel.pos);
  const dObs = () => (X.p.obs === "cam" ? Math.max(dCam(), 1e-6) : sel.D), mApp = (d) => sel.M + 5 * Math.log10(d * 1e5);
  function selLine() { const p = beam.geometry.attributes.position; p.setXYZ(1, sel.pos.x, sel.pos.y, sel.pos.z); p.needsUpdate = true; beam.geometry.computeBoundingSphere(); S.V.wake(); }
  function card() { S.card("<h5>" + esc(sel.n) + "</h5><table><tr><td>Төрөл</td><td>" + (sel.type === "spiral" ? "спираль" : sel.type === "elliptical" ? "эллипс" : "жигд бус") + "</td></tr><tr><td>Зай (Дэлхийгээс)</td><td>" + fmt.num(sel.D, 3) + " Мпк</td></tr><tr><td>Харагдах хэмжээ m</td><td>" + sel.m.toFixed(2) + "</td></tr><tr><td>Диаметр</td><td>" + fmt.num(sel.R * 2e3, 3) + " кпк</td></tr><tr><td>Өнцгийн хэмжээ</td><td>" + fmt.num(2 * sel.R / sel.D * R2D * 60, 3) + "′</td></tr><tr><td>Эргэлтийн хурд</td><td>" + (sel.v ? sel.v + " км/с" : "—") + "</td></tr></table>"); }
  function pick(b) { if (!b || b.gi == null) return; sel = gs[b.gi]; X.setParam("gal", sel.k); selLine(); card(); X.step(0); }
  S.nav.onPick = (b) => { pick(b); }; S.nav.onSelect = (b) => { pick(b); };
  function graph() {
    if (X.p.graph === "inv") { X.chartCfg({ x: "lg d (d — Мпк)", y: "Харагдах хэмжээ m", type: "scatter", fit: true, series: [{ n: "Нэг галактик, өөр зай", c: "#2563eb" }] }); X.plotSet(0, inv); }
    else { X.chartCfg({ x: "lg v (v — км/с)", y: "Үнэмлэхүй хэмжээ M", type: "scatter", fit: true, series: [{ n: "Спираль галактик", c: "#e11d48" }] }); X.plotSet(0, tf); }
  }
  return {
    goal: "Галактик хэр их гэрэл цацруулдаг вэ? Телескопын фотометрээр <b>харагдах хэмжээ m</b>-ийг хэмжиж, мэдэгдэж буй зайгаар <b>үнэмлэхүй хэмжээ M</b> ба <b>гэрэлтэлт L</b>-ийг (Нарны гэрэлтэлтээр) олно. Галактик руу нисэхэд гэрэл урвуу квадратын хуулиар өсөхийг шалгаж, спираль галактикийн гэрэлтэлт эргэлтийн хурдтай холбоотойг (<b>Талли–Фишерийн хамаарал</b>) нээнэ.",
    kit: ["Ойрын 10 галактик бодит чиглэл, зай, хэмжээгээр (0.05–16.5 Мпк)", "Фотометр — Дэлхийгээс эсвэл камерын байрлалаас", "Зай хэмжигч (Мпк)", "M – lg v ба m – lg d график"],
    theory: "<b>Урвуу квадратын хууль:</b> F = L / (4πd²). Хэмжээгээр: <b>m − M = 5·lg(d / 10 пк)</b>; зай 10 дахин өсөхөд m нь 5-аар ихэснэ (100 дахин бүдгэрнэ).<br><b>Гэрэлтэлт:</b> L / L☉ = 10<sup>0.4·(4.83 − M)</sup> (Нарны M<sub>V</sub> = 4.83). Андромеда: M ≈ −21 → L ≈ 2×10¹⁰ L☉.<br><b>Талли–Фишер (1977):</b> спираль галактикийн L ∝ v<sup>α</sup>, α ≈ 3–4 → M = −2.5α·lg v + тогтмол. Хурдан эргэдэг галактик илүү масстай, илүү тод. Эргэлтийн хурдыг (спектрийн шугамын өргөнөөр) хэмжээд L-ийг, L ба m-ээс <b>зайг</b> олж болно — сансрын зайн шатны нэг гишгүүр.<br>Масс–гэрэлтэлтийн харьцаа: M/L ≈ 2–10 M☉/L☉ (одод), харанхуй материтай бол 50-иас их.",
    safety: "Галактик хоорондын зай, хэмжээ бодит харьцаатай тул алсаас галактикууд цэг шиг харагдана — шошго дээр дарж очно. Харагдах хэмжээг тоосны шингээлтээр засаагүй V зурвасын каталогийн утгаар авсан тул Талли–Фишерийн шулуунаас ±0.5 маг тарна. Дэвсгэрийн алсын галактикууд дүрслэл төдий.",
    steps: ["Галактик сонгож (шошго дээр дарах эсвэл жагсаалт) очиж хар.", "Ажиглагчийг «Дэлхийгээс» болгож «Гэрэлтэлтийг хэмжих» — m, M, L-ийг бүртгэ.", "Дор хаяж 6 спираль галактикийг хэмжиж «M – lg v» графикийн налууг хар.", "Ажиглагчийг «Камерын байрлалаас» болгож нэг галактик руу ойртон/холдон 4–5 зайд хэмж.", "Графикийг «m – lg d» болгож налуу 5 гарч буйг (урвуу квадратын хууль) шалга.", "M87 (эллипс) ба Магелланы үүл (жигд бус)-ийг хэмжиж гэрэлтэлтийг нь спиральуудынхтай харьцуул (эргэлтийн хурдгүй тул графикт орохгүй)."],
    params: [
      { k: "gal", n: "Галактик", opts: LG.map((g) => [g[0], g[1]]), v: "m31" },
      { k: "obs", n: "Ажиглагч (фотометр)", opts: [["earth", "Дэлхийгээс (Сүүн зам)"], ["cam", "Камерын байрлалаас"]], v: "earth" },
      { k: "graph", n: "График", opts: [["tf", "M – lg v (Талли–Фишер)"], ["inv", "m – lg d (урвуу квадрат)"]], v: "tf" },
      { k: "beam", n: "Дэлхий–галактикийн шугам", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Гэрэлтэлтийг хэмжих", pri: true, icon: "plus" }, { k: "go", n: "Галактик руу нисэх", icon: "eye" }, { k: "earth", n: "Сүүн зам руу буцах", icon: "reset" }],
    chart: { x: "lg v (v — км/с)", y: "Үнэмлэхүй хэмжээ M", type: "scatter", fit: true, series: [{ n: "Спираль галактик", c: "#e11d48" }] },
    cols: ["Галактик", "Ажиглагч", "d, Мпк", "m", "M", "L, 10⁹ L☉", "v эрг., км/с"],
    reset() { sel = gs.find((g) => g.k === X.p.gal) || gs[0]; tf = []; inv = []; n = 0; beam.visible = !!X.p.beam; selLine(); graph(); S.view({ focus: sel.k, pos: [sel.R * 1.4, sel.R * 0.9, sel.R * 1.9], target: [0, 0, 0] }, 0); card(); },
    onParam(k, val) { if (k === "gal") { const g = gs.find((q) => q.k === val); if (g) { sel = g; selLine(); card(); } } else if (k === "graph") { graph(); if (val === "inv") X.step(4); } else if (k === "beam") { beam.visible = !!val; S.V.wake(); } },
    onAction(k) {
      if (k === "go") { S.goto(sel.body, { sec: 3 }); return; } if (k === "earth") { S.goto(mw, { sec: 3 }); return; }
      const cam = X.p.obs === "cam", d = dObs(), m = mApp(d) + 0.03 * nz(sel.i, ++n), M = m - 5 * Math.log10(d * 1e5), Lr = Math.pow(10, 0.4 * (MSUN_V - M));
      X.row([sel.n, cam ? "Камер" : "Дэлхий", +d.toPrecision(4), +m.toFixed(2), +M.toFixed(2), +(Lr / 1e9).toPrecision(3), sel.v || "—"]);
      if (cam) { inv.push([+Math.log10(d).toFixed(3), +m.toFixed(2)]); X.step(3); } else { if (sel.v) { const j = tf.findIndex((p) => p.g === sel.i), pt = [+Math.log10(sel.v).toFixed(3), +M.toFixed(2)]; pt.g = sel.i; if (j >= 0) tf[j] = pt; else tf.push(pt); } else X.step(5); X.step(1); }
      graph();
      if (tf.length >= 5) { X.step(2); const f = lin(tf); if (f) X.result("<b>Талли–Фишерийн хамаарал:</b> " + tf.length + " спираль галактикт M = " + fmt.num(f.a, 3) + "·lg v " + (f.b < 0 ? "− " : "+ ") + fmt.num(Math.abs(f.b), 3) + " → L ∝ v<sup>" + fmt.num(-f.a / 2.5, 2) + "</sup>. Эргэлтийн хурд 2 дахин их галактик ≈ " + fmt.num(Math.pow(2, -f.a / 2.5), 2) + " дахин тод. Хамгийн тод нь аварга эллипс M87 ба Сомбреро (≈ 5–8×10¹⁰ L☉), хамгийн бүдэг нь Магелланы үүл (≈ 1.5×10⁹ L☉) — галактикуудын гэрэлтэлт 50 дахин ялгаатай." + (inv.length >= 3 ? " Урвуу квадратын шалгалт: m – lg d графикийн налуу ≈ 5." : "")); }
      else if (inv.length >= 4) { const f = lin(inv); if (f) X.result("<b>Урвуу квадратын хууль:</b> m – lg d графикийн налуу = " + fmt.num(f.a, 3) + " (онолоор 5): зай 10 дахин өсөхөд галактик 5 хэмжээгээр, өөрөөр хэлбэл 100 дахин бүдгэрнэ. Үнэмлэхүй хэмжээ M (10 пк-ээс харагдах хэмжээ) зайнаас хамаарахгүй — галактикийн өөрийн шинж."); }
    },
    tick() {},
    read() { const d = dObs(), m = mApp(d); return [["Сонгосон", sel.n], ["Ажиглагчаас зай", fmt.num(d, 4), "Мпк"], ["Харагдах хэмжээ m", m.toFixed(2)], ["Үнэмлэхүй хэмжээ M", sel.M.toFixed(2)], ["Гэрэлтэлт L", fmt.sci(sel.L, 3), "L☉"], ["Өнцгийн диаметр", fmt.num(2 * Math.atan(sel.R / d) * R2D * (sel.R / d > 0.02 ? 1 : 60), 3), sel.R / d > 0.02 ? "°" : "′"]]; },
    snap: () => ({ sel: sel.k }), load(s) { const g = gs.find((q) => q.k === s.sel); if (g && g !== sel) { sel = g; selLine(); } },
  };
} };

L.sim("gal", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
