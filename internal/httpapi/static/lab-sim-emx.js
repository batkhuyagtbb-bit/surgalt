/* surgalt.mn — сансар судлалын хөдөлгүүр «emx»: «Дэлхий ба Сарны систем» салбарын 2-р хагас (earthmoon-9 … earthmoon-16). Kit: lab-sim-spk.js (SGSpace).
   m01 — Сарны тогоонууд: астероидоор цохиулж тогоо үүсгэн диаметр, гүнийг энергиэс хамааруулан хэмжинэ (π-масштабын хууль)
   m02 — Нар хиртэлт: Сарны сүүдэр Дэлхийг гатлах; ажиглагчийн гэрлийн муруй, бүтэн/цагираг/хэсэгчилсэн хиртэлт, сүүдрийн өргөн
   m03 — Сар хиртэлт: Сар Дэлхийн сүүдрийг нэвтлэх; контактын хугацаа, умбрын радиус, Сарны гэрлийн муруй
   m04 — Далайн түрлэг ба татралт: түрлэгийн эллипсоид, боомтын түвшин хэмжигч, сизиги ба квадратурын түрлэг, 12 ц 25 мин
   m05 — Дэлхий–Сар–Нарны таталцал: гурван биеийн интеграл, F☉/F⊕, Хиллийн бөмбөрцөг, тойрог замын тогтвортой байдал
   m06 — Сарны гэрэлтэлт: фотометр — фазын өнцөг, одны хэмжээ, гэрэлтүүлэг (лк), эсрэг тулалтын огцом өсөлт, үнсэн гэрэл
   m07 — Сарны синодын мөчлөг: жилийн урт ба одны үеийг өөрчилж 1/S = 1/P − 1/Y-г шалгана; зууван замд лунацийн хэлбэлзэл
   m08 — Сарны алс ба ойр тал: LRO-ийн зургаас санамсаргүй түүврээр тэнгисийн талбай, гэрэлтэлт, өндрийг хоёр талд харьцуулна
   Тогтмолууд: SGSpace.B / C. Тогооны масштаб — Collins, Melosh & Marcus (2005): D_tc = 1.161·(ρi/ρt)^⅓·L^0.78·v^0.44·g^−0.22·sin^⅓θ;
   гүн, хэрэм — Pike (1977); Сарны фазын хууль — Allen, Astrophysical Quantities: m = −12.73 + 0.026|α| + 4·10⁻⁹·α⁴; тэргэл сар 0.26 лк;
   тэнцвэрийн түрлэг — A = (M/M⊕)·R⊕⁴/d³ (Сар 0.357 м, Нар 0.164 м); Сарны өндрийн хязгаар — LRO LOLA (−9.1 … +10.8 км). */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, esc } = SP;
const PI = Math.PI, RE = 6.371, RM = 1.7374, RS = 695.7, AU6 = C.AU / 1e6, AUK = C.AU / 1e3, RSK = 695700, RMK = 1737.4, REK = 6378.14, SYN = 29.530589;
const GME = (C.G * (C.Mearth + B.moon.m)) / 1e9, GMS = (C.G * C.Msun) / 1e9, NYR = TAU / (365.256 * 86400); // км³/с², рад/с
const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const p2 = (n) => String(n).padStart(2, "0");
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const minSec = (s) => { s = Math.round(Math.abs(s)); return s >= 3600 ? Math.floor(s / 3600) + " ц " + p2(Math.floor((s % 3600) / 60)) + " мин" : Math.floor(s / 60) + " мин " + p2(s % 60) + " с"; };
const clockHM = (s) => (s < 0 ? "−" : "+") + p2(Math.floor(Math.abs(s) / 3600)) + ":" + p2(Math.floor((Math.abs(s) % 3600) / 60));
const RATE = (list, unit) => list.map((v) => [v, v === 0 ? "Зогсоох" : unit === "d" ? (v < 1 / 24 ? Math.round(v * 1440) + " мин/с" : v < 1 ? Math.round(v * 24) + " цаг/с" : v + " хоног/с") : v + " мин/с"]);
const PHN = (deg) => (deg < 6 || deg > 354 ? "Шинэ сар" : deg < 84 ? "Өсөж буй хавирган сар" : deg < 96 ? "Эхний хагас" : deg < 174 ? "Өсөж буй гүдгэр сар" : deg < 186 ? "Тэргэл сар" : deg < 264 ? "Хорогдож буй гүдгэр сар" : deg < 276 ? "Сүүлийн хагас" : "Хорогдож буй хавирган сар");
const latTxt = (d) => Math.abs(d).toFixed(1) + "° " + (d >= 0 ? "х.ө." : "ө.ө."), lonTxt = (d) => Math.abs(d).toFixed(1) + "° " + (d >= 0 ? "з.у." : "б.у.");
// Сарны орбитын харьцангуй хурд (Дэлхий–Нарны шугамтай харьцуулсан), км/с — хиртэлтийн сүүдрийн хурд
const vRel = (d) => Math.sqrt(GME * (2 / d - 1 / 384400)) - NYR * d;

// Нийтлэг хэрэгсэл: түр векторуудыг дахин ашиглана (tick дотор санах ой хуваарилахгүй)
function tools(S) {
  const T = S.T, Y = new T.Vector3(0, 1, 0), vs = new T.Vector3(), cw = new T.Vector3(), ft = new T.Vector3();
  const sunDir = (jd, out) => { const h = SP.helio("earth", jd); out.set(-h[0], -h[2], h[1]); const d = out.length(); out.divideScalar(d); return d; };
  const mpos = (jd, out, k = 1e-3) => { const g = SP.moonGeo(jd); return out.set(g[0], g[2], -g[1]).multiplyScalar(k); };
  const normal = (lat, lon, spin, body, out) => out.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)).applyAxisAngle(Y, spin).applyQuaternion(body.tiltG.quaternion);
  const seg = (line, a, b) => { const p = line.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; line.geometry.computeBoundingSphere(); };
  const dot = (r, color, parent) => { const m = new T.Mesh(new T.SphereGeometry(r, 14, 10), new T.MeshBasicMaterial({ color })); (parent || S.root).add(m); return m; };
  // гадаргын цэг камераас харагдах талд байвал p, эс бөгөөс null (S.mark шошго биетийн цаанаас нэвт харагддаг тул)
  const front = (p, b) => { cw.copy(S.V.camera.position).sub(S.root.position).sub(b.pos); ft.copy(p).sub(b.pos); return ft.dot(cw) > b.r * b.r * 0.97 ? p : null; };
  const P = (la, lo, out, r = 1) => out.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)).multiplyScalar(r);
  return { T, Y, vs, sunDir, mpos, normal, seg, dot, front, P };
}
const MODES = {};

/* ======================= m01 — Сарны тогоонууд (цохилтын туршилт) ======================= */
const GMOON = 1.62, RHO_T = 2700, DCX = 18; // Сарны g (м/с²), гадаргын нягт (кг/м³), энгийн→нийлмэл шилжилтийн диаметр (км)
function impact(Lm, v, th, rho) {
  const Dtc = (1.161 * Math.cbrt(rho / RHO_T) * Math.pow(Lm, 0.78) * Math.pow(v * 1e3, 0.44) * Math.pow(GMOON, -0.22) * Math.cbrt(Math.sin(th * D2R))) / 1e3; // түр зуурын тогоо, км
  const cx = Dtc * 1.25 > DCX, D = cx ? (1.17 * Math.pow(Dtc, 1.13)) / Math.pow(DCX, 0.13) : 1.25 * Dtc, d = cx ? 1.044 * Math.pow(D, 0.301) : 0.196 * Math.pow(D, 1.01);
  const m = (PI / 6) * rho * Lm * Lm * Lm, E = 0.5 * m * v * v * 1e6;
  return { Lm, v, th, Dtc, D, d, cx, m, E, Mt: E / 4.184e15, hr: cx ? 0.236 * Math.pow(D, 0.399) : 0.036 * Math.pow(D, 1.014), pk: cx ? Math.min(0.0006 * Math.pow(D, 1.97), 0.45 * 1.044 * Math.pow(D, 0.301)) : 0 };
}
function craterZ(c, s) { // s = r / R; → орчны гадаргаас дээших өндөр, км
  const fl = c.hr - c.d; if (s >= 1) return c.hr * Math.pow(s, -3);
  if (!c.cx) return fl + c.d * s * s;
  return (s <= 0.55 ? fl : fl + c.d * Math.pow((s - 0.55) / 0.45, 1.6)) + c.pk * Math.exp(-Math.pow(s / 0.12, 2));
}
const IMP_L = [[100, "100 м"], [300, "300 м"], [1000, "1 км"], [3000, "3 км"], [10000, "10 км"]];
const IMP_R = { rock: [3000, "чулуу"], iron: [7800, "төмөр"], ice: [1000, "мөс"] };
const mtTxt = (v) => (v >= 1e5 ? fmt.sci(v, 3) : fmt.num(v, 3));
MODES.m01 = { title: "Сарны тогоонууд", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.01, nearMax: 0.002, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, K = tools(S), SALT = 28 * D2R;
  const moon = S.planet("moon", { r: RM, pole: [0, 1, 0] }); S.planet("earth", { r: RE, pos: [384.4, 0, 0] });
  const sun = S.star({ k: "sun", n: "Нар", r: RS, pos: [0, 0, -AU6], temp: 5772 });
  const NR = 40, NA = 72, SMAX = 4.5, NV = 1 + NR * NA, SITE = [28, -22], OFF = [[0, 0], [-13, -17], [11, -30], [-20, 8], [-4, 24], [16, 14]];
  const idx = []; for (let a = 0; a < NA; a++) idx.push(0, 1 + a, 1 + ((a + 1) % NA));
  for (let j = 1; j < NR; j++) for (let a = 0; a < NA; a++) { const i0 = 1 + (j - 1) * NA + a, i1 = 1 + (j - 1) * NA + ((a + 1) % NA), o0 = i0 + NA, o1 = i1 + NA; idx.push(i0, o0, o1, i0, o1, i1); }
  const mat = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 1, metalness: 0, depthTest: false, depthWrite: false });
  const slots = OFF.map((o, i) => {
    const n = K.P((SITE[0] + o[0]) * D2R, (SITE[1] + o[1]) * D2R, new T.Vector3()), e = new T.Vector3().crossVectors(K.Y, n).normalize(), nr = new T.Vector3().crossVectors(n, e);
    const geo = new T.BufferGeometry(), pa = new T.BufferAttribute(new Float32Array(NV * 3), 3), ca = new T.BufferAttribute(new Float32Array(NV * 4), 4);
    geo.setAttribute("position", pa); geo.setAttribute("color", ca); geo.setIndex(idx);
    const mesh = new T.Mesh(geo, mat); mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 7; S.root.add(mesh);
    const sl = { i, n, e, nr, geo, pa, ca, mesh, c: null, on: false, pm: n.clone().multiplyScalar(RM * 1.003) };
    sl.tg = S.target({ k: "bay" + i, n: "Байны талбай " + (i + 1), pos: n.clone().multiplyScalar(RM), r: 0.06, dir: [n.x, n.y - 0.9, n.z] });
    sl.mark = S.mark(() => (sl.on ? K.front(sl.pm, moon) : null), "", { color: "#fde68a" });
    return sl;
  });
  const n0 = slots[0].n, e0 = slots[0].e;
  function shape(sl, g) { // тогооны торыг Сарны бөмбөрцөг дээр байрлуулна (g — үүсэлтийн явц 0…1)
    const c = sl.c, R = c.D / 2, p = pa(sl); let o = 0;
    for (let j = 0; j <= NR; j++) {
      const s = j === 0 ? 0 : SMAX * Math.pow(j / NR, 1.5), del = (s * R) / RMK, rr = RM + (craterZ(c, s) * g) / 1000, sd = Math.sin(del), cd = Math.cos(del), na = j === 0 ? 1 : NA;
      for (let a = 0; a < na; a++) { const ph = (a / NA) * TAU, cx = Math.cos(ph) * sd, sx = Math.sin(ph) * sd; p[o++] = (sl.n.x * cd + sl.e.x * cx + sl.nr.x * sx) * rr; p[o++] = (sl.n.y * cd + sl.e.y * cx + sl.nr.y * sx) * rr; p[o++] = (sl.n.z * cd + sl.e.z * cx + sl.nr.z * sx) * rr; }
    }
    sl.pa.needsUpdate = true; sl.geo.computeVertexNormals();
  }
  const pa = (sl) => sl.pa.array;
  function paint(sl, seed) { // шинэ ялгарсан чулуулаг цайвар, туяа (rays) өнцгөөр хэлбэлзэнэ; захдаа ууссан
    const q = sl.ca.array, rnd = SP.rng(seed), f1 = rnd() * TAU, f2 = rnd() * TAU, f3 = rnd() * TAU; let o = 0;
    for (let j = 0; j <= NR; j++) {
      const s = j === 0 ? 0 : SMAX * Math.pow(j / NR, 1.5), na = j === 0 ? 1 : NA;
      for (let a = 0; a < na; a++) {
        const ph = (a / NA) * TAU, ray = Math.pow(clamp(0.5 + 0.5 * (Math.sin(5 * ph + f1) * 0.5 + Math.sin(9 * ph + f2) * 0.3 + Math.sin(17 * ph + f3) * 0.2), 0, 1), 2.2);
        let v, al; if (s < 1) { v = 0.36 + 0.12 * s; al = 1; } else { const f = (s - 1) / (SMAX - 1); v = 0.27 + 0.3 * (1 - f) * (1 - f) * (0.4 + 0.6 * ray); al = s < 1.25 ? 1 : Math.pow(1 - (s - 1.25) / (SMAX - 1.25), 1.4) * (0.3 + 0.7 * ray); }
        q[o++] = v * 1.02; q[o++] = v; q[o++] = v * 0.96; q[o++] = al;
      }
    }
    sl.ca.needsUpdate = true;
  }
  // цохигч биет, мөр, гялбаа, ялгарсан чулуулаг
  const bol = K.dot(1, 0xfff1c4); bol.visible = false; const trail = S.beam([0, 0, 0], [0, 1, 0], { color: "#ffb45c", r: 0.001, k: 1.8, opacity: 0.8 }); trail.obj.visible = false; trail.obj.renderOrder = 8;
  const flash = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, depthTest: false })); flash.visible = false; flash.renderOrder = 8; S.root.add(flash);
  const NE = S.lo ? 140 : 260, ep = new Float32Array(NE * 3), ek = new Float32Array(NE * 3), eg = new T.BufferGeometry(); eg.setAttribute("position", new T.BufferAttribute(ep, 3));
  const ej = new T.Points(eg, new T.PointsMaterial({ color: 0xd9d4c8, size: 2.5, sizeAttenuation: false, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false })); ej.visible = false; ej.frustumCulled = false; ej.renderOrder = 8; S.root.add(ej);
  const din = new T.Vector3(), hit = new T.Vector3(), bp = new T.Vector3(), tv = new T.Vector3(), rnd = SP.rng(909);
  const TAPP = 1.3, TEND = 3.0;
  let imp = null, nImp = 0, last = null, cur = null;
  S.nav.distFmt = () => fmt.dist(Math.max(0, tv.copy(S.V.camera.position).sub(S.root.position).sub(moon.pos).length() - RM) * 1e6, 3); // камерын бодит өндөр
  S.clock.text = () => (imp ? (imp.t < TAPP ? "Биет ойртож байна…" : "Тогоо үүсэж байна…") : nImp ? "Цохилт №" + nImp + " · D = " + last.D.toFixed(last.D < 10 ? 2 : 1) + " км" : "Байны талбай: Борооны тэнгис");
  const pv = () => impact(+X.p.L, +X.p.v, +X.p.ang, (IMP_R[X.p.rho] || IMP_R.rock)[0]);
  function viewCr(sl, sec) { const h = Math.max(sl.c.D * 2.6, 10) / 1000; tv.copy(sl.n).multiplyScalar(RM + h * 0.85).addScaledVector(sl.nr, -h * 0.9).addScaledVector(sl.e, -h * 0.35); S.view({ focus: "moon", pos: [tv.x, tv.y, tv.z], target: [sl.n.x * RM, sl.n.y * RM, sl.n.z * RM] }, sec); }
  function overview(sec) { tv.copy(n0).multiplyScalar(RM + 1.5).addScaledVector(slots[0].nr, -1.1).addScaledVector(e0, -0.4); S.view({ focus: "moon", pos: [tv.x, tv.y, tv.z], target: [n0.x * RM, n0.y * RM, n0.z * RM] }, sec); }
  function card(c, D, d) {
    S.card("<h5>Тогоо №" + nImp + "</h5><table><tr><td>Диаметр D</td><td>" + D.toFixed(D < 10 ? 2 : 1) + " км</td></tr><tr><td>Гүн d</td><td>" + d.toFixed(2) + " км</td></tr><tr><td>d / D</td><td>" + (d / D).toFixed(3) + "</td></tr><tr><td>Хэрмийн өндөр</td><td>" + c.hr.toFixed(2) + " км</td></tr><tr><td>Хэрмийн сүүдэр</td><td>" + (c.hr / Math.tan(SALT)).toFixed(2) + " км</td></tr><tr><td>Түр зуурын тогоо</td><td>" + c.Dtc.toFixed(c.Dtc < 10 ? 2 : 1) + " км</td></tr><tr><td>Төрөл</td><td>" + (c.cx ? "нийлмэл" : "энгийн") + "</td></tr></table><small>Нарны өндөр 28° — сүүдрийн уртаар хэрмийн өндрийг шалга: H = L·tan 28°</small>");
  }
  function finish() {
    const sl = imp.sl, c = sl.c, D = c.D * (1 + (rnd() - 0.5) * 0.03), d = c.d * (1 + (rnd() - 0.5) * 0.05); shape(sl, 1); imp = null; bol.visible = trail.obj.visible = flash.visible = ej.visible = false;
    last = { D, d }; sl.mark.set("№" + nImp + " · D = " + D.toFixed(D < 10 ? 2 : 1) + " км"); card(c, D, d);
    X.row([c.Lm >= 1000 ? c.Lm / 1000 + " км" : c.Lm + " м", (IMP_R[cur.rho] || IMP_R.rock)[1], c.v, c.th, mtTxt(c.Mt), +D.toFixed(D < 10 ? 2 : 1), +d.toFixed(2), +((D * 1000) / c.Lm).toFixed(1), c.cx ? "нийлмэл" : "энгийн"]);
    X.plot(0, +Math.log10(c.Mt).toFixed(2), +D.toFixed(2)); X.step(2); X.note("Тогоо үүслээ: D = " + D.toFixed(1) + " км, гүн " + d.toFixed(2) + " км");
    if (X.rows && X.rows.length >= 3) X.step(3);
    if (X.rows && X.rows.length >= 5) { X.step(4); X.result("Тогооны диаметр цохигч биетээс <b>10–30 дахин том</b>: биет хатуу чулуулагт дуунаас хэд дахин хурдан (км/с) мөргөхөд энерги нь дэлбэрэлт мэт цацагдана. Диаметр нь энергиэс сул хамаарна — <b>D ∝ E<sup>≈0.26</sup></b>: энергийг 1000 дахин өсгөхөд тогоо ≈6 дахин томорно. D &lt; 18 км тогоо <b>аяга хэлбэртэй</b> (d ≈ 0.2·D), түүнээс том нь хана нурж <b>нийлмэл</b> (хавтгай ёроол, төв оргил) болж харьцангуй гүехэн болдог. Цохилтын өнцөг 30°-аас их бол тогоо дугуй хэвээр — Сарны бараг бүх тогоо дугуй байдгийн шалтгаан энэ."); }
  }
  return {
    goal: "Сарны тогоонууд <b>астероид, сүүлт одны цохилтоор</b> үүссэн. Биетийн хэмжээ, хурд, өнцөг, найрлагыг өөрөө сонгон Сарыг «буудаж», үүссэн тогооны <b>диаметр D</b>, <b>гүн d</b> нь цохилтын энергиэс хэрхэн хамаарахыг хэмжинэ.",
    kit: ["Бодит зураг ба рельефтэй Сар (LRO; 1 нэгж = 1000 км), байны талбай — Борооны тэнгис орчим", "Цохигч биет: чулуу, төмөр эсвэл мөс; ⌀ 100 м – 10 км, хурд 5–70 км/с", "Тойрог замын өндөр хэмжигч: диаметр ±1.5 %, гүн ±2.5 %", "Нарны өндөр 28° — сүүдэр хэмжих гэрэлтүүлэг"],
    theory: "Кинетик энерги <b>E = ½·m·v²</b>, m = (π/6)·ρ·L³. 1 Мт тротил = 4.184×10¹⁵ Ж.<br>Түр зуурын тогооны диаметр (π-масштабын хууль, Collins нар 2005): <b>D<sub>tc</sub> = 1.161·(ρ<sub>i</sub>/ρ<sub>t</sub>)<sup>1/3</sup>·L<sup>0.78</sup>·v<sup>0.44</sup>·g<sup>−0.22</sup>·sin<sup>1/3</sup>θ</b> (SI нэгжээр), Саран дээр g = 1.62 м/с², ρ<sub>t</sub> = 2700 кг/м³.<br>Эцсийн тогоо: энгийн D = 1.25·D<sub>tc</sub>; D &gt; 18 км бол нийлмэл D = 1.17·D<sub>tc</sub><sup>1.13</sup>/18<sup>0.13</sup> км.<br>Гүн (Pike, 1977): энгийн d ≈ 0.2·D; нийлмэл d = 1.044·D<sup>0.301</sup> км.<br>Сар руу биес 2.4–72 км/с хурдтай мөргөдөг; дундаж ≈ 20 км/с.",
    safety: "Тогоо үүсэх нь бодитоор хэдэн секундээс хэдэн минут, ялгарсан чулуулгийн нислэг хэдэн арван минут үргэлжилдэг — энд хурдасгасан. Цохигч биет ба түүний мөрийг харагдуулахын тулд томруулсан. Тогооны хэлбэрийг тэгш хэмтэй загвараар (Пайкийн морфометр) зурсан; маш налуу (&lt; 15°) цохилтын зууван тогоог тооцоогүй.",
    steps: ["Цохигч биетийн хэмжээ, найрлага, хурд, өнцгийг сонго; уншилтаас масс ба энергийг хар.", "«Цохих» товчийг дарж биет унахыг, гялбаа ба ялгарсан чулуулгийг ажигла.", "Үүссэн тогооны D, d, хэрмийн өндрийг картаас уншиж хүснэгттэй тулга.", "Зөвхөн нэг хэмжигдэхүүнийг (хэмжээ эсвэл хурд) өөрчилж давт — 3-аас доошгүй цохилт.", "5-аас доошгүй мөр цуглуулж D(E) графикийн налуу болон энгийн→нийлмэл шилжилтийг дүгнэ."],
    params: [{ k: "L", n: "Биетийн диаметр", opts: IMP_L, v: 1000 }, { k: "rho", n: "Найрлага", opts: [["rock", "Чулуун астероид (3000 кг/м³)"], ["iron", "Төмөр астероид (7800 кг/м³)"], ["ice", "Сүүлт одны мөсөн цөм (1000 кг/м³)"]], v: "rock" },
      { k: "v", n: "Хурд", u: "км/с", min: 5, max: 70, step: 1, v: 20 }, { k: "ang", n: "Тусах өнцөг (хэвтээгээс)", u: "°", min: 15, max: 90, step: 5, v: 45 }],
    actions: [{ k: "fire", n: "Цохих", pri: true, icon: "zap" }, { k: "go", n: "Сүүлчийн тогоо руу нисэх", icon: "arrow" }, { k: "full", n: "Талбайг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg E (E — мегатонноор)", y: "Тогооны диаметр D, км", type: "scatter", logy: true, series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Онол: чулуу, 20 км/с, 45°", c: "#94a3b8" }] },
    cols: ["Биет ⌀", "Найрлага", "v, км/с", "θ, °", "E, Мт", "D, км", "d, км", "D / L", "Төрөл"],
    reset() {
      imp = null; nImp = 0; last = null; for (const sl of slots) { sl.on = false; sl.mesh.visible = false; sl.c = null; } bol.visible = trail.obj.visible = flash.visible = ej.visible = false;
      sun.pos.copy(n0).multiplyScalar(Math.sin(SALT)).addScaledVector(e0, Math.cos(SALT)).multiplyScalar(AU6); S.card(null); overview(0);
      X.plotSet(1, Array.from({ length: 25 }, (_, i) => { const c = impact(60 * Math.pow(10, i * 0.1), 20, 45, 3000); return [+Math.log10(c.Mt).toFixed(2), +c.D.toFixed(2)]; }));
    },
    onParam() { X.step(0); },
    onAction(k) {
      if (k === "full") { overview(1.3); return; }
      if (k === "go") { const sl = slots[(Math.max(1, nImp) - 1) % slots.length]; if (sl.c) viewCr(sl, 1.3); else S.goto(sl.tg, { dist: 6 }); return; }
      if (imp) return;
      const sl = slots[nImp % slots.length]; nImp++; cur = { rho: X.p.rho }; sl.c = pv(); sl.on = false; paint(sl, 31 + nImp * 7); shape(sl, 0); sl.mesh.visible = false;
      const th = sl.c.th * D2R; din.copy(sl.n).multiplyScalar(Math.sin(th)).addScaledVector(sl.e, Math.cos(th) * 0.8).addScaledVector(sl.nr, Math.cos(th) * 0.6).normalize(); hit.copy(sl.n).multiplyScalar(RM);
      const rnd2 = SP.rng(77 + nImp); for (let i = 0; i < NE; i++) { ek[i * 3] = rnd2() * TAU; ek[i * 3 + 1] = 0.15 + 0.85 * rnd2(); ek[i * 3 + 2] = 0.3 + 0.7 * rnd2(); }
      imp = { t: 0, sl, range: Math.max(sl.c.D * 30, 400) / 1000, grown: 0 }; bol.scale.setScalar(Math.max(sl.c.Lm / 2e6, imp.range * 0.006)); bol.visible = trail.obj.visible = true; viewCr(sl, 0.9); X.step(1);
    },
    tick(dt) {
      if (!imp) return;
      imp.t += dt; const sl = imp.sl, R = sl.c.D / 2000;
      if (imp.t < TAPP) { const f = 1 - imp.t / TAPP; bp.copy(hit).addScaledVector(din, imp.range * f); bol.position.copy(bp); tv.copy(bp).addScaledVector(din, imp.range * 0.22); trail.set(bp, tv); trail.obj.scale.x = trail.obj.scale.z = bol.scale.x * 0.55; return; }
      const u = clamp((imp.t - TAPP) / (TEND - TAPP), 0, 1), g = clamp((imp.t - TAPP) / 0.7, 0, 1);
      if (bol.visible) { bol.visible = trail.obj.visible = false; sl.on = true; sl.mesh.visible = true; flash.visible = ej.visible = true; flash.position.copy(hit); }
      if (imp.grown < 1) { imp.grown = g; shape(sl, g * (2 - g)); }
      flash.scale.setScalar(R * (0.6 + 3.2 * u)); flash.material.opacity = (1 - u) * (1 - u) * 0.95;
      for (let i = 0; i < NE; i++) { const az = ek[i * 3], k = ek[i * 3 + 1], rad = R * (0.9 + 3.3 * k * u), h = R * ek[i * 3 + 2] * 6.4 * u * (1 - u) + R * 0.03, cx = Math.cos(az) * rad, sx = Math.sin(az) * rad;
        ep[i * 3] = hit.x + sl.e.x * cx + sl.nr.x * sx + sl.n.x * h; ep[i * 3 + 1] = hit.y + sl.e.y * cx + sl.nr.y * sx + sl.n.y * h; ep[i * 3 + 2] = hit.z + sl.e.z * cx + sl.nr.z * sx + sl.n.z * h; }
      eg.attributes.position.needsUpdate = true; ej.material.opacity = 0.9 * (1 - u * u);
      if (imp.t >= TEND) finish();
    },
    read() { const c = pv(); return [["Биетийн масс", fmt.mass(c.m)], ["Кинетик энерги", fmt.sci(c.E, 3), "Ж"], ["Тротилын эквивалент", mtTxt(c.Mt), "Мт"], ["Хүлээгдэх төрөл", c.cx ? "нийлмэл тогоо" : "энгийн тогоо"], ["Сүүлчийн тогоо D / d", last ? last.D.toFixed(last.D < 10 ? 2 : 1) + " / " + last.d.toFixed(2) + " км" : "—"], ["Цохилтын тоо", nImp]]; },
    busy: () => !!imp, snap: () => ({ n: nImp }), load() {},
  };
} };

/* ======================= m02 — Нар хиртэлт ======================= */
function obsc(sep, rs, rm) { // Нарны дискний халхлагдсан талбайн хувь
  if (sep >= rs + rm) return 0; if (sep <= Math.abs(rm - rs)) return rm >= rs ? 1 : (rm * rm) / (rs * rs);
  const a = rs * rs * Math.acos(clamp((sep * sep + rs * rs - rm * rm) / (2 * sep * rs), -1, 1)), b = rm * rm * Math.acos(clamp((sep * sep + rm * rm - rs * rs) / (2 * sep * rm), -1, 1));
  return (a + b - 0.5 * Math.sqrt(Math.max(0, (-sep + rs + rm) * (sep + rs - rm) * (sep - rs + rm) * (sep + rs + rm)))) / (PI * rs * rs);
}
function skySvg(o, corona) { // ажиглагчийн дурангаар: Нарны диск ба Сар (хойд зүг дээр, зүүн зүг зүүн гар талд)
  const R = 21, f = clamp(o.f, 0, 1), sky = Math.round(22 + 70 * (1 - f)), mx = clamp(o.dx * R, -60, 60).toFixed(2), my = clamp(-o.dy * R, -60, 60).toFixed(2), rm = ((o.rm / o.rs) * R).toFixed(2);
  return '<svg viewBox="-50 -50 100 100" width="132" height="132" role="img" aria-label="Нар ба Сар"><defs><radialGradient id="emxcor"><stop offset="0.42" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="0.6" stop-color="#dbe7ff" stop-opacity="0.4"/><stop offset="1" stop-color="#dbe7ff" stop-opacity="0"/></radialGradient><clipPath id="emxclip"><rect x="-50" y="-50" width="100" height="100" rx="8"/></clipPath></defs>' +
    '<g clip-path="url(#emxclip)"><rect x="-50" y="-50" width="100" height="100" fill="rgb(' + Math.round(sky * 0.25) + "," + Math.round(sky * 0.45) + "," + sky + ')"/>' + (corona ? '<circle r="50" fill="url(#emxcor)"/>' : "") +
    '<circle r="' + R + '" fill="#ffd866"/><circle cx="' + mx + '" cy="' + my + '" r="' + rm + '" fill="#0b0f1a"/></g></svg>';
}
const ETYPE = { total: "бүтэн", annular: "цагираг", partial: "хэсэгчилсэн", none: "хиртэлт болоогүй" };
MODES.m02 = { title: "Нар хиртэлт", scene: { unit: 1e6, clock: { show: true, rate: 0 }, sky: { mw: 0.5 }, ambient: 0.012 }, make(S, X) {
  const T = S.T, K = tools(S), W = 7.2921159e-5, SL = 0.0976, L0 = 100 * D2R; // Дэлхийн өнцөг хурд; Сарны замын эклиптикт налах тангенс; t=0 үеийн Нар зенитэд байх уртраг
  const earth = S.planet("earth", { r: RE }), moon = S.planet("moon", { r: RM, parent: earth }); S.star({ k: "sun", n: "Нар", r: RS, pos: [AU6, 0, 0], temp: 5772 });
  earth.occ = [moon]; moon.occ = [earth];
  const A = new T.Vector3(0, 0, -1), pole = new T.Vector3(0, 1, 0), qi = new T.Quaternion(), Mk = new T.Vector3(), Sk = new T.Vector3(AUK, 0, 0), kx = new T.Vector3(), po = new T.Vector3(), p0 = new T.Vector3(), gp = new T.Vector3(), t1 = new T.Vector3(), t2 = new T.Vector3(), t3 = new T.Vector3(), gs = new T.Vector3(), ps = new T.Vector3(), me = new T.Vector3();
  const pinG = new T.Group(); earth.mesh.add(pinG); const pin = K.dot(0.012, 0xff3355, pinG);
  const NP = 129, path = S.line(Array.from({ length: NP }, () => [1, 0, 0]), { color: "#ff9f43", opacity: 0.95, parent: earth.mesh });
  const axl = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffd166", opacity: 0.55 });
  const o = { sep: 0, rs: 0, rm: 0, f: 0, dx: 0, dy: 0 }, res = { c1: null, c2: null, c3: null, c4: null, fmax: 0, mag: 0, ratio: 1, type: "none", ru: 0, rp: 0, hit: false, lat: 0, lon: 0 };
  let d = 363000, g = 0.35, vrel = 1, th = 0, spin0 = 0, meas = null, vmode = 0, hitNow = false, n = 0, cardKey = "", cardT = -1, kinds = new Set();
  S.mark(() => (vmode ? null : K.front(ps, earth)), "Ажиглагч", { color: "#fca5a5" }); S.mark(() => (hitNow && !vmode ? K.front(gs, earth) : null), "Сарны сүүдэр", { color: "#ffd166" });
  S.clock.text = () => "Хамгийн их фазаас " + clockHM(th) + (meas ? " · хэмжиж байна" : "");
  const mposK = (t, out) => out.set(d, g * REK + SL * vrel * t, -vrel * t);
  function axis(t, out) { // сүүдрийн тэнхлэг Дэлхийн гадаргыг огтлох цэг (км); оноогүй бол хамгийн ойр захын цэг
    mposK(t, Mk); kx.copy(Mk).sub(Sk).normalize(); const b = Mk.dot(kx), disc = b * b - (Mk.lengthSq() - 6371 * 6371);
    if (disc < 0) { out.copy(Mk).addScaledVector(kx, -b).normalize().multiplyScalar(6371); return false; }
    out.copy(Mk).addScaledVector(kx, -b - Math.sqrt(disc)); return true;
  }
  function look(t) { // ажиглагчаас харагдах Нар, Сарны өнцгөн радиус, хоорондын зай, халхлалт
    po.copy(p0).applyAxisAngle(pole, W * t); mposK(t, Mk); t1.copy(Sk).sub(po); t2.copy(Mk).sub(po); const ds = t1.length(), dm = t2.length(); t1.divideScalar(ds); t2.divideScalar(dm);
    o.rs = Math.asin(RSK / ds); o.rm = Math.asin(RMK / dm); o.sep = Math.asin(Math.min(1, t3.crossVectors(t1, t2).length())); o.f = t1.dot(t2) > 0 ? obsc(o.sep, o.rs, o.rm) : 0; t2.sub(t1); o.dx = -t2.dot(A) / o.rs; o.dy = t2.dot(K.Y) / o.rs; return o;
  }
  function calc() {
    d = X.p.d * 1000; g = +X.p.g; vrel = vRel(d); Sk.set(+X.p.ds * 1e6, 0, 0); meas = null;
    qi.copy(earth.tiltG.quaternion).invert(); pole.set(0, 1, 0).applyQuaternion(earth.tiltG.quaternion); t1.set(1, 0, 0).applyQuaternion(qi); spin0 = Math.atan2(-t1.z, t1.x) - L0;
    res.hit = axis(0, p0); const Dsm = t1.copy(Mk).sub(Sk).length(), x = t1.copy(Mk).sub(p0).length(); res.ru = RMK * (1 - (x * (RSK - RMK)) / (Dsm * RMK)); res.rp = RMK * (1 + (x * (RSK + RMK)) / (Dsm * RMK));
    t1.copy(p0).divideScalar(6371).applyQuaternion(qi).applyAxisAngle(K.Y, -spin0); res.lat = Math.asin(clamp(t1.y, -1, 1)) * R2D; res.lon = wrap(Math.atan2(-t1.z, t1.x)) * R2D; pin.position.copy(t1).multiplyScalar(1.004);
    res.c1 = res.c2 = res.c3 = res.c4 = null; res.fmax = res.mag = 0; res.ratio = 1;
    for (let t = -11520; t <= 11520; t += 2) { look(t); if (o.f <= 0) continue; if (res.c1 == null) res.c1 = t; res.c4 = t; if (o.sep <= Math.abs(o.rm - o.rs)) { if (res.c2 == null) res.c2 = t; res.c3 = t; } const mg = (o.rs + o.rm - o.sep) / (2 * o.rs); if (mg > res.mag) { res.mag = mg; res.fmax = o.f; res.ratio = o.rm / o.rs; } }
    res.type = res.c2 != null ? (res.ratio >= 1 ? "total" : "annular") : res.fmax > 0 ? "partial" : "none";
    // бүтэн/цагираг хиртэлтийн зурвасын тэнхлэг — эргэж буй Дэлхийн гадарга дээр
    const q = path.geometry.attributes.position; let first = -1, lastOk = -1;
    for (let i = 0; i < NP; i++) { const t = (i / (NP - 1) - 0.5) * 2 * 9000; if (!axis(t, gp)) { if (lastOk >= 0) q.setXYZ(i, q.getX(lastOk), q.getY(lastOk), q.getZ(lastOk)); continue; } gp.divideScalar(6371).applyQuaternion(qi).applyAxisAngle(K.Y, -(spin0 + W * t)).multiplyScalar(1.004); q.setXYZ(i, gp.x, gp.y, gp.z); if (first < 0) first = i; lastOk = i; }
    for (let i = 0; i < first; i++) q.setXYZ(i, q.getX(first), q.getY(first), q.getZ(first));
    q.needsUpdate = true; path.geometry.computeBoundingSphere(); path.visible = first >= 0;
    th = clamp(th, lo(), hi());
  }
  const lo = () => (res.c1 ?? -4500) - 1200, hi = () => (res.c4 ?? 4500) + 1200;
  function upd() {
    mposK(th, Mk); moon.pos.copy(Mk).multiplyScalar(1e-3); me.copy(moon.pos).normalize(); moon.spin(Math.atan2(me.z, -me.x)); earth.spin(spin0 + W * th);
    hitNow = axis(th, gp); gs.copy(gp).multiplyScalar(1.006e-3); if (hitNow) K.seg(axl, moon.pos, gs); else { t1.copy(moon.pos).addScaledVector(kx, (d * 1.1) / 1000); K.seg(axl, moon.pos, t1); }
    look(th); ps.copy(po).multiplyScalar(1.012e-3);
  }
  function card(force) {
    const key = Math.round(o.f * 250) + "|" + Math.round(o.dx * 12) + "|" + Math.round(o.dy * 12) + "|" + res.type; if (!force && (key === cardKey || Math.abs(S.t - cardT) < 0.1)) return; cardKey = key; cardT = S.t;
    const tot = o.f >= 0.9999 && o.rm >= o.rs;
    S.card("<h5>Ажиглагчийн дуран</h5>" + skySvg(o, tot) + "<table><tr><td>Халхлалт</td><td>" + (o.f * 100).toFixed(1) + " %</td></tr><tr><td>Үе шат</td><td>" + (o.f <= 0 ? "хиртэлтгүй" : tot ? "бүтэн хиртэлт" : o.sep <= o.rs - o.rm ? "цагираг хиртэлт" : "хэсэгчилсэн") + "</td></tr><tr><td>Байрлал</td><td>" + latTxt(res.lat) + ", " + lonTxt(res.lon) + "</td></tr></table>");
  }
  function view(sec, keep) {
    if (vmode) S.view({ focus: "moon", pos: [RM * 6.5, RM * 1.5, RM * 2.8], target: [-moon.pos.x, -moon.pos.y, -moon.pos.z] }, sec, keep);
    else S.view({ focus: "earth", pos: [30, 12 + g * 6, 17], target: [0, 0, 0] }, sec, keep);
  }
  function finish() {
    const dc = res.c2 != null ? res.c3 - res.c2 : 0; n++; kinds.add(res.type); meas = null;
    X.row([Math.round(d), g.toFixed(2), res.ratio.toFixed(4), ETYPE[res.type], +(res.fmax * 100).toFixed(1), dc > 0 ? minSec(dc) : "—", res.type === "total" || res.type === "annular" ? Math.round(2 * Math.abs(res.ru)) : "—", minSec(res.c4 - res.c1)]);
    X.step(2); X.note("Хиртэлт: " + ETYPE[res.type] + (dc > 0 ? ", гол үе " + minSec(dc) : "") + ", нийт " + minSec(res.c4 - res.c1));
    if (n >= 2) X.step(3);
    if (n >= 3 && kinds.size >= 2) { X.step(4); X.result("Нар Сарнаас 400 дахин том боловч 400 дахин хол тул тэнгэрт <b>бараг ижил хэмжээтэй</b> (≈0.5°) харагдана. Сар ойр (перигей орчим) байхад өнцгөн диаметр нь Нарныхаас их — <b>бүтэн хиртэлт</b>, титэм харагдана; хол (апогей орчим) байхад бага — Нарны ирмэг үлдэж <b>цагираг хиртэлт</b> болно. Умбрын толбо Дэлхий дээр дээд тал нь ≈270 км өргөн, ≈0.5–1 км/с хурдтай гүйдэг тул нэг цэгт бүтэн үе хэдхэн минут (дээд тал нь 7.5 мин) үргэлжилнэ; хагас сүүдэрт орсон ≈7000 км өргөн бүсэд хэсэгчилсэн хиртэлт харагдана. Сарны зам эклиптикт 5.1° хазгай тул шинэ сар бүрд сүүдэр Дэлхийг онодоггүй."); }
  }
  return {
    goal: "Шинэ сарны үед Сар Нар, Дэлхийн яг дундуур өнгөрвөл <b>сүүдэр нь Дэлхий дээр тусаж</b> нар хиртэнэ. Сарны зай ба сүүдрийн тэнхлэгийн зөрүүг өөрчилж, ажиглагчийн дурангаар Нарны <b>халхлагдах муруйг</b> хэмжин, хиртэлт хэзээ бүтэн, хэзээ цагираг, хэзээ хэсэгчилсэн болохыг тогтооно.",
    kit: ["Бодит масштабын Нар–Сар–Дэлхий (1 нэгж = 1000 км), бүтэн ба хагас сүүдэртэй", "Сүүдрийн тэнхлэг (шар шугам), гол үе харагдах зурвасын тэнхлэг (улбар шар)", "Ажиглагчийн дуран — Нар, Сарны дискийг бодит харьцаагаар харуулна", "Фотометр (халхлагдсан талбайн хувь), секунд хэмжигч"],
    theory: "Өнцгөн радиус: θ = arcsin(R / зай). Нар: 15.7′…16.3′; Сар: 14.7′ (апогей) … 16.8′ (перигей).<br>θ<sub>Сар</sub> ≥ θ<sub>Нар</sub> бол <b>бүтэн</b>, бага бол <b>цагираг</b> хиртэлт; тэнхлэгээс хол ажиглагчид <b>хэсэгчилсэн</b>.<br>Умбрын конусын урт: <b>L = D·R<sub>Сар</sub>/(R<sub>Нар</sub> − R<sub>Сар</sub>)</b> ≈ 373–379 мянган км — Сар хүртэлх зайтай бараг тэнцүү. Гадарга дээрх умбрын диаметр 2·R<sub>Сар</sub>·(1 − x/L), x — Сарнаас гадарга хүртэлх зай.<br>Сүүдрийн хурд ≈ Сарны орбитын хурд (≈1 км/с) − Дэлхийн эргэлтийн хурд (экваторт 0.46 км/с).<br>γ — сүүдрийн тэнхлэг Дэлхийн төвөөс зөрөх зай (Дэлхийн радиусаар); |γ| &gt; 1 бол зөвхөн хэсэгчилсэн, |γ| &gt; 1.55 бол хиртэлт болохгүй.",
    safety: "Нарыг дурангаар шууд харж <b>хэзээ ч болохгүй</b> — зөвхөн тусгай шүүлтүүртэй. Загварт Сарны замыг хиртэлтийн орчимд шулуун, жигд хурдтай гэж авсан; Дэлхийн эргэлт, тэнхлэгийн хазайлтыг тооцсон. Улирал (Нарны хазайлт) тогтмол. Ажиглагчийг хамгийн их фазын үед сүүдрийн тэнхлэг дээр (эсвэл хамгийн ойр цэгт) байрлуулсан.",
    steps: ["Сарны сүүдэр Дэлхийн гадаргаар баруунаас зүүн тийш гүйхийг ажигла; дурангийн картыг хар.", "«Хиртэлтийг хэмжих» товчийг дарж халхлалтын муруйг эхний контактаас сүүлчийн контакт хүртэл бич.", "Хүснэгтээс төрөл, хамгийн их халхлалт, гол үеийн үргэлжлэх хугацааг унш.", "Сарны зайг 400 мянган км-ээс их болгож давт — хиртэлт цагираг болно.", "γ-г 1-ээс их болгож хэсэгчилсэн хиртэлтийг хэмж; 3-аас доошгүй мөр, 2-оос доошгүй төрөл цуглуул."],
    params: [{ k: "d", n: "Сар хүртэлх зай", u: "мян. км", min: 356.5, max: 406.5, step: 0.5, v: 363 }, { k: "g", n: "γ — тэнхлэгийн зөрүү", u: "R⊕", min: -1.5, max: 1.5, step: 0.05, v: 0.35 },
      { k: "ds", n: "Нар хүртэлх зай", opts: [[149.6, "149.6 сая км (дундаж)"], [147.1, "147.1 сая км (перигелий, 1-р сар)"], [152.1, "152.1 сая км (афелий, 7-р сар)"]], v: 149.6 }, { k: "rate", n: "Цагийн хурд", opts: RATE([30, 10, 2, 0]), v: 30 }],
    actions: [{ k: "meas", n: "Хиртэлтийг хэмжих", pri: true, icon: "timer" }, { k: "view", n: "Сарны цаанаас харах", icon: "eye" }],
    chart: { x: "Хугацаа, мин (хамгийн их фазаас)", y: "Нарны халхлагдсан хэсэг, %", type: "line", yr: [0, 100], series: [{ n: "Халхлалт", c: "#f59e0b" }] },
    cols: ["Сарны зай, км", "γ", "θ☾ / θ☉", "Төрөл", "Их халхлалт, %", "Гол үе", "Умбра ⌀, км", "Нийт хугацаа"],
    reset() { n = 0; kinds = new Set(); vmode = 0; th = 0; calc(); th = lo(); upd(); view(0, false); card(true); X.act("view", { n: "Сарны цаанаас харах" }); },
    onParam(k) { if (k === "rate") return; calc(); upd(); card(true); X.step(0); if (!vmode && k === "g") view(0.8, false); },
    onAction(k) {
      if (k === "view") { vmode = vmode ? 0 : 1; X.act("view", { n: vmode ? "Дэлхийн дээрээс харах" : "Сарны цаанаас харах" }); view(1.3, false); return; }
      if (res.type === "none") { X.note("Энэ тохиргоонд Сарны сүүдэр Дэлхийг онохгүй — |γ|-г багасга."); return; }
      if (!(+X.p.rate > 0)) X.setParam("rate", 30);
      th = res.c1 - 600; meas = { bin: -1e9 }; X.plotClear(); X.step(1); X.note("Хэмжиж байна… эхний контактаас сүүлчийн контакт хүртэл.");
    },
    tick(dt) {
      const r = +X.p.rate || 0; if (r > 0) { th += dt * r * 60; const end = meas ? res.c4 + 600 : hi(); if (th > end) { if (meas) { th = end; upd(); finish(); } else th = lo(); } }
      upd();
      if (meas) { const bin = Math.floor(th / 120); if (bin !== meas.bin) { meas.bin = bin; X.plot(0, +(th / 60).toFixed(1), +(o.f * 100).toFixed(1)); } }
      if (vmode && r > 0) view(0, true);
      card(false);
    },
    read() { return [["Нарны өнцгөн диаметр", ((2 * o.rs * R2D) * 60).toFixed(2), "′"], ["Сарны өнцгөн диаметр", ((2 * o.rm * R2D) * 60).toFixed(2), "′"], ["Халхлалт", (o.f * 100).toFixed(1), "%"], [res.ru >= 0 ? "Умбрын диаметр" : "Антумбрын диаметр", res.hit ? fmt.num(Math.round(2 * Math.abs(res.ru)), 4) : "—", "км"], ["Хагас сүүдрийн диаметр", fmt.num(Math.round(2 * res.rp), 4), "км"], ["Сүүдрийн хурд (Дэлхийн төвтэй харьц.)", vrel.toFixed(3), "км/с"]]; },
    busy: () => !!meas, snap: () => ({ n }), load() {},
  };
} };

/* ======================= m03 — Сар хиртэлт ======================= */
const OVS = "varying vec3 vP; varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }";
// Умбр доторх Сарны зэс улаан туяа: Дэлхийн агаар мандлаар хугарсан улаан гэрэл (сүүдрийн төв рүү бүдгэрнэ)
const OFS = "uniform sampler2D uMap; uniform vec3 uE; uniform vec3 uD; uniform float uRu; varying vec3 vP; varying vec2 vUv; varying vec3 vN;\nvoid main(){ vec3 w = vP - uE; float dd = length(w - dot(w, uD) * uD); float k = 1.0 - smoothstep(uRu * 0.78, uRu * 1.03, dd); float deep = 0.3 + 0.7 * smoothstep(0.0, uRu, dd);\n float lam = 0.5 + 0.5 * max(dot(normalize(vN), -uD), 0.0); vec3 tx = texture2D(uMap, vUv).rgb; gl_FragColor = vec4(tx * vec3(0.95, 0.24, 0.08) * k * deep * lam, 1.0);";
const LTYPE = { total: "бүтэн", partial: "хэсэгчилсэн", pen: "хагас сүүдрийн", none: "хиртэлт болоогүй" };
const DISC = (() => { const a = [[0, 0]]; for (const [r, n] of [[0.33, 6], [0.6, 12], [0.85, 18], [0.97, 24]]) for (let i = 0; i < n; i++) a.push([r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]); return a; })();
MODES.m03 = { title: "Сар хиртэлт", scene: { unit: 1e6, clock: { show: true, rate: 0 }, sky: { mw: 0.5 }, ambient: 0.003 }, make(S, X) {
  const T = S.T, K = tools(S), SL = 0.0976;
  const earth = S.planet("earth", { r: RE }), moon = S.planet("moon", { r: RM, parent: earth }); S.star({ k: "sun", n: "Нар", r: RS, pos: [-AU6, 0, 0], temp: 5772 });
  moon.occ = [earth];
  const ou = { uMap: { value: S.tex("moon") }, uE: { value: new T.Vector3() }, uD: { value: new T.Vector3(1, 0, 0) }, uRu: { value: 4.6 } };
  const ov = new T.Mesh(moon.mesh.geometry, new T.ShaderMaterial({ uniforms: ou, vertexShader: OVS, fragmentShader: OFS + SP.GLSL.END + "}", transparent: true, blending: T.AdditiveBlending, depthWrite: false })); ov.scale.setScalar(1.003); moon.mesh.add(ov);
  S.onRender((c) => { ov.renderOrder = (moon.mesh.renderOrder || 0) + 1; ou.uE.value.copy(earth.pos).add(S.root.position).applyMatrix4(c.matrixWorldInverse); ou.uD.value.set(1, 0, 0).transformDirection(c.matrixWorldInverse); });
  const umb = S.circle(1, { normal: [1, 0, 0], color: "#ef4444", opacity: 0.8, n: 160 }), pen = S.circle(1, { normal: [1, 0, 0], color: "#fbbf24", opacity: 0.6, n: 160 });
  const cone = S.line(Array.from({ length: 8 }, () => [0, 0, 0]), { color: "#ef4444", opacity: 0.35, segments: true }), pcone = S.line(Array.from({ length: 8 }, () => [0, 0, 0]), { color: "#fbbf24", opacity: 0.25, segments: true });
  const track = S.line([[0, 0, 0], [1, 0, 0]], { color: "#9fb3c8", opacity: 0.5 });
  const mu = new T.Vector3(), mp = new T.Vector3(), tc = new T.Vector3(), a1 = new T.Vector3(), a2 = new T.Vector3(), me = new T.Vector3();
  S.mark(() => mu, "Бүтэн сүүдэр (умбра)", { color: "#fca5a5" }); S.mark(() => mp, "Хагас сүүдэр (пенумбра)", { color: "#fde68a" });
  const tgU = S.target({ k: "umbra", n: "Дэлхийн сүүдэр (Сарны зайд)", pos: tc, r: 4.6 });
  const res = { p1: null, p4: null, u1: null, u2: null, u3: null, u4: null, smin: 0, mag: 0, pmag: 0, type: "none" };
  let d = 384400, b = 0, ru = 4600, rp = 8200, vrel = 1, th = 0, meas = null, side = false, n = 0, lum = 1, sep = 0, kinds = new Set();
  S.clock.text = () => "Хамгийн их фазаас " + clockHM(th) + (meas ? " · хэмжиж байна" : "");
  const sepAt = (t) => { const u = vrel * t; return Math.hypot(u, b + SL * u); };
  const light = (t) => { const u = vrel * t, cy = b + SL * u; let s = 0; for (const q of DISC) s += sm(ru, rp, Math.hypot(u + q[0] * RMK, cy + q[1] * RMK)); return s / DISC.length; };
  const chord = (Rc) => { const kk = 1 + SL * SL, disc = b * b * SL * SL - kk * (b * b - Rc * Rc); if (Rc <= 0 || disc < 0) return null; const sq = Math.sqrt(disc); return [(-b * SL - sq) / kk / vrel, (-b * SL + sq) / kk / vrel]; };
  function setSeg(line, pts) { const p = line.geometry.attributes.position; for (let i = 0; i < pts.length; i++) p.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]); p.needsUpdate = true; line.geometry.computeBoundingSphere(); }
  function calc() {
    d = X.p.d * 1000; b = X.p.g * REK; vrel = vRel(d); meas = null; ru = REK - (d * (RSK - REK)) / AUK; rp = REK + (d * (RSK + REK)) / AUK;
    const dx = d / 1000, r1 = ru / 1000, r2 = rp / 1000, ax = (REK * AUK) / (RSK - REK) / 1000, x2 = dx * 1.35, p2r = (REK + (d * 1.35 * (RSK + REK)) / AUK) / 1000;
    tc.set(dx, 0, 0); umb.position.copy(tc); umb.scale.setScalar(r1); pen.position.copy(tc); pen.scale.setScalar(r2); mu.set(dx, r1 * 1.04, 0); mp.set(dx, -r2 * 1.04, 0); ou.uRu.value = r1; tgU.r = r1;
    setSeg(cone, [[0, RE, 0], [ax, 0, 0], [0, -RE, 0], [ax, 0, 0], [0, 0, RE], [ax, 0, 0], [0, 0, -RE], [ax, 0, 0]]);
    setSeg(pcone, [[0, RE, 0], [x2, p2r, 0], [0, -RE, 0], [x2, -p2r, 0], [0, 0, RE], [x2, 0, p2r], [0, 0, -RE], [x2, 0, -p2r]]);
    const P = chord(rp + RMK), U = chord(ru + RMK), Tt = chord(ru - RMK); res.p1 = P ? P[0] : null; res.p4 = P ? P[1] : null; res.u1 = U ? U[0] : null; res.u4 = U ? U[1] : null; res.u2 = Tt ? Tt[0] : null; res.u3 = Tt ? Tt[1] : null;
    res.smin = Math.abs(b) / Math.sqrt(1 + SL * SL); res.mag = (ru + RMK - res.smin) / (2 * RMK); res.pmag = (rp + RMK - res.smin) / (2 * RMK); res.type = Tt ? "total" : U ? "partial" : P ? "pen" : "none";
    const ue = 14000; a1.set(dx, (b - SL * ue) / 1000, ue / 1000); a2.set(dx, (b + SL * ue) / 1000, -ue / 1000); K.seg(track, a1, a2);
    th = clamp(th, lo(), hi());
  }
  const lo = () => (res.p1 ?? -9000) - 1500, hi = () => (res.p4 ?? 9000) + 1500;
  function upd() { const u = vrel * th; moon.pos.set(d, b + SL * u, -u).multiplyScalar(1e-3); me.copy(moon.pos).normalize(); moon.spin(Math.atan2(me.z, -me.x)); sep = sepAt(th); lum = light(th); }
  function view(sec) {
    const dx = d / 1000; if (side) S.frame({ center: [dx * 0.5, 0, 0], w: dx * 1.12, h: 90, dir: [0.05, 0.35, 1] }, sec);
    else S.frame({ center: [dx, 0, 0], w: (rp / 1000) * 2.25, h: (rp / 1000) * 2.15, dir: [-1, 0.03, 0.05] }, sec);
  }
  const phase = () => (sep < ru - RMK ? "бүтэн хиртэлт" : sep < ru + RMK ? "хэсэгчилсэн (умбрт орж буй)" : sep < rp + RMK ? "хагас сүүдэрт" : "хиртэлтгүй");
  function finish() {
    const tp = res.u1 != null ? res.u4 - res.u1 : 0, tt = res.u2 != null ? res.u3 - res.u2 : 0; n++; kinds.add(res.type); meas = null;
    X.row([Math.round(d), (+X.p.g).toFixed(2), LTYPE[res.type], res.mag > 0 ? res.mag.toFixed(3) : "—", res.p1 != null ? minSec(res.p4 - res.p1) : "—", tp ? minSec(tp) : "—", tt ? minSec(tt) : "—", (ru / RMK).toFixed(2)]);
    X.step(2); X.note("Сар хиртэлт: " + LTYPE[res.type] + (tt ? ", бүтэн үе " + minSec(tt) : tp ? ", умбрын үе " + minSec(tp) : ""));
    if (n >= 2) X.step(3);
    if (n >= 3 && kinds.size >= 2) { X.step(4); X.result("Тэргэл сарны үед Сар Дэлхийн сүүдрээр дайрвал <b>сар хиртэнэ</b>. Сарны зайд умбрын радиус ≈ <b>4 600 км — Сарны радиусаас ≈2.65 дахин их</b>, тиймээс бүтэн үе 1 цаг 40 мин хүртэл үргэлжилж, Дэлхийн шөнийн талын бүх хүнд зэрэг харагдана (нар хиртэлтээс ялгаатай). Умбрын ирмэг дугуй нум байдаг нь Дэлхий бөмбөрцөг гэдгийн эртний нотолгоо; R<sub>Дэлхий</sub> ≈ r<sub>умбра</sub> + R<sub>Сар</sub> гэдгээс Аристарх Дэлхий Сарнаас ≈3.7 дахин том гэж тооцжээ. Бүтэн үед Сар алга болохгүй, <b>зэс улаан</b> болдог нь Дэлхийн агаар мандлаар хугарсан нар мандах, жаргахын улаан гэрэл юм."); }
  }
  return {
    goal: "Тэргэл сар <b>Дэлхийн сүүдэрт</b> орох үед сар хиртэнэ. Сарыг хагас сүүдэр (пенумбра) ба бүтэн сүүдрээр (умбра) нэвтрүүлж, контактын хугацаа ба <b>гэрлийн муруй</b>-г хэмжин, Дэлхийн сүүдрийн хэмжээ, хиртэлтийн төрөл замын зөрүүгээс хэрхэн хамаарахыг тогтооно.",
    kit: ["Бодит масштабын Дэлхий–Сар (1 нэгж = 1000 км), Нар бодит зайд", "Сарны зайд дахь умбрын (улаан) ба пенумбрын (шар) хүрээ, сүүдрийн конусын шугамууд", "Фотометр — Сарны дискний дундаж гэрэлтэлт", "Секунд хэмжигч (P1, U1, U2, U3, U4, P4 контакт)"],
    theory: "Сарны зайд умбрын радиус: <b>r<sub>u</sub> = R<sub>⊕</sub> − d·(R<sub>☉</sub> − R<sub>⊕</sub>)/D</b> ≈ 4 600 км; пенумбрын радиус r<sub>p</sub> = R<sub>⊕</sub> + d·(R<sub>☉</sub> + R<sub>⊕</sub>)/D ≈ 8 200 км (D = 149.6 сая км).<br>Сарны төв сүүдрийн тэнхлэгээс s зайд өнгөрвөл: s &lt; r<sub>u</sub> − R<sub>☾</sub> — <b>бүтэн</b>, s &lt; r<sub>u</sub> + R<sub>☾</sub> — <b>хэсэгчилсэн</b>, s &lt; r<sub>p</sub> + R<sub>☾</sub> — <b>хагас сүүдрийн</b> хиртэлт.<br>Умбрын хэмжээ (магнитуд) = (r<sub>u</sub> + R<sub>☾</sub> − s)/(2·R<sub>☾</sub>).<br>Сар сүүдрийг ≈1 км/с (цагт өөрийн диаметрээр) хурдтай нэвтэлнэ: бүтэн үе ≤ 1 ц 47 мин, умбрын үе ≤ 3 ц 50 мин.<br>Сарны зам эклиптикт 5.1° хазгай тул тэргэл сар бүрд хиртэлт болдоггүй — жилд 2–5 удаа.",
    safety: "Сүүдрийн хэмжээг геометрээр тооцсон; бодит умбра Дэлхийн агаар мандлаас болж ≈2 % том. Улаан туяаны тод байдал агаар мандлын тоос, үүлнээс хамаарч хиртэлт бүрд өөр (Данжоны шатлал 0–4) — энд дундаж өнгөөр зурсан. Сарны замыг шулуун, жигд хурдтай гэж авсан.",
    steps: ["Сар баруунаас зүүн тийш шар хүрээ (пенумбра), дараа нь улаан хүрээг (умбра) нэвтлэхийг ажигла.", "«Хиртэлтийг хэмжих» товчоор гэрлийн муруйг P1-ээс P4 хүртэл бич.", "Хүснэгтээс умбрын ба бүтэн үеийн хугацааг уншиж, r<sub>умбра</sub>/R<sub>Сар</sub> харьцааг тэмдэглэ.", "Замын зөрүүг 0.6–0.9 болгож хэсэгчилсэн, 1.1–1.5 болгож хагас сүүдрийн хиртэлтийг хэмж.", "«Сүүдрийн конусыг хажуугаас харах» — умбра нарийсаж, пенумбра өргөсөхийг хар. 3-аас доошгүй мөр цуглуул."],
    params: [{ k: "g", n: "Замын зөрүү (тэнхлэгээс)", u: "R⊕", min: 0, max: 1.7, step: 0.02, v: 0.25 }, { k: "d", n: "Сар хүртэлх зай", u: "мян. км", min: 356.5, max: 406.5, step: 0.5, v: 384.5 }, { k: "rate", n: "Цагийн хурд", opts: RATE([60, 20, 5, 0]), v: 60 }],
    actions: [{ k: "meas", n: "Хиртэлтийг хэмжих", pri: true, icon: "timer" }, { k: "side", n: "Сүүдрийн конусыг хажуугаас харах", icon: "eye" }],
    chart: { x: "Хугацаа, мин (хамгийн их фазаас)", y: "Сарны гэрэлтэлт, %", type: "line", yr: [0, 100], series: [{ n: "Гэрлийн муруй", c: "#ef4444" }] },
    cols: ["Сарны зай, км", "Зөрүү, R⊕", "Төрөл", "Умбрын хэмжээ", "Нийт (P1–P4)", "Умбрын үе (U1–U4)", "Бүтэн үе (U2–U3)", "r умбра / R☾"],
    reset() { n = 0; kinds = new Set(); side = false; th = 0; calc(); th = lo(); upd(); view(0); X.act("side", { n: "Сүүдрийн конусыг хажуугаас харах" }); },
    onParam(k) { if (k === "rate") return; calc(); upd(); X.step(0); if (k === "d") view(0.8); },
    onAction(k) {
      if (k === "side") { side = !side; X.act("side", { n: side ? "Дэлхийгээс Сар руу харах" : "Сүүдрийн конусыг хажуугаас харах" }); view(1.3); return; }
      if (res.type === "none") { X.note("Сар сүүдрийн гадуур өнгөрнө — замын зөрүүг багасга."); return; }
      if (!(+X.p.rate > 0)) X.setParam("rate", 60);
      th = res.p1 - 900; meas = { bin: -1e9 }; X.plotClear(); X.step(1); X.note("Хэмжиж байна… P1 контактаас P4 хүртэл.");
    },
    tick(dt) {
      const r = +X.p.rate || 0; if (r > 0) { th += dt * r * 60; const end = meas ? res.p4 + 900 : hi(); if (th > end) { if (meas) { th = end; upd(); finish(); } else th = lo(); } }
      upd();
      if (meas) { const bin = Math.floor(th / 240); if (bin !== meas.bin) { meas.bin = bin; X.plot(0, +(th / 60).toFixed(1), +(lum * 100).toFixed(1)); } }
    },
    read() { return [["Үе шат", phase()], ["Сарны гэрэлтэлт", (lum * 100).toFixed(1), "%"], ["Тэнхлэгээс Сарны төв хүртэл", fmt.num(Math.round(sep), 4), "км"], ["Умбрын радиус", fmt.num(Math.round(ru), 4), "км"], ["Пенумбрын радиус", fmt.num(Math.round(rp), 4), "км"], ["Сарны хурд (сүүдэртэй харьц.)", fmt.num(Math.round(vrel * 3600), 4), "км/ц"]]; },
    busy: () => !!meas, snap: () => ({ n }), load() {},
  };
} };

/* ======================= m04 — Далайн түрлэг ба татралт ======================= */
const PORTS = [["br", "Брест, Франц", 48.4, -4.5], ["eq", "Галапагосын арлууд (экватор)", -0.9, -89.6], ["hi", "Хило, Хавайн арлууд", 19.7, -155.1], ["mu", "Мурманск", 69.0, 33.1]];
const AM0 = 0.3568, AS0 = 0.1638, P2f = (c) => 1.5 * c * c - 0.5; // тэнцвэрийн түрлэгийн далайц, м (дундаж зайд)
MODES.m04 = { title: "Далайн түрлэг ба татралт", scene: { unit: 0, clock: { jd: SP.jdOf(2026, 5, 10), rate: 1 / 12, show: true }, sky: { mw: 0.5 }, ambient: 0.02, fly: { base: 20 } }, make(S, X) {
  const T = S.T, K = tools(S), JD0 = SP.jdOf(2026, 5, 10), KD = 36 / 384.4, KX = 0.33, R0 = 1.1, STEP = 1 / 144, LDAY = 1.03505;
  const earth = S.planet("earth", { r: RE }), moon = S.planet("moon", { r: RM, parent: earth }), sun = S.star({ k: "sun", n: "Нар", r: RS, pos: [AU6, 0, 0], temp: 5772 });
  const shell = new T.Mesh(new T.SphereGeometry(RE, 64, 40), new T.MeshStandardMaterial({ color: 0x3b93ee, emissive: 0x123f7d, transparent: true, opacity: 0.4, roughness: 0.3, metalness: 0, depthWrite: false })); shell.renderOrder = 7; S.root.add(shell); S.circle(RE * 1.002, { normal: [0, 0, 1], color: "#7dd3fc", opacity: 0.85, n: 160, parent: shell }); S.circle(RE * 1.002, { color: "#7dd3fc", opacity: 0.5, n: 160, parent: shell });
  const tmp = new T.Vector3(); S.orbit({ n: 160, color: "#9fb3c8", opacity: 0.6, trail: 0.6, anchor: () => (S.clock.jd - C.J2000) / B.moon.per, at: (u) => K.mpos(C.J2000 + u * B.moon.per, tmp, 1e-3 * KD) });
  const toM = S.arrow([0, 0, 0], [1, 0, 0], { color: "#e2e8f0", width: 0.09 }), toS = S.arrow([0, 0, 0], [1, 0, 0], { color: "#ffd166", width: 0.09 });
  const pg = new T.Group(); earth.mesh.add(pg); const pin = K.dot(0.022, 0xff3355, pg);
  const dm = new T.Vector3(1, 0, 0), sv = new T.Vector3(1, 0, 0), tm = new T.Vector3(), ts = new T.Vector3(), tn = new T.Vector3(), e2 = new T.Vector3(), e3 = new T.Vector3(), a1 = new T.Vector3(), a2 = new T.Vector3(), cr = new T.Vector3(), bm = new T.Matrix4();
  const pw = new T.Vector3(), hi1 = new T.Vector3(), hi2 = new T.Vector3(), lm = new T.Vector3(), ls = new T.Vector3(), hz = new T.Vector3(), sd = new T.Vector3(), q1 = new T.Vector3(), q2 = new T.Vector3();
  const pmark = S.mark(() => K.front(pw, earth), "", { color: "#fca5a5" }); S.mark(() => hi1, "Өндөр түрлэг", { color: "#7dd3fc" }); S.mark(() => hi2, "Өндөр түрлэг", { color: "#7dd3fc" }); S.mark(() => lm, "Сар руу", { color: "#e2e8f0" }); S.mark(() => ls, "Нар руу", { color: "#ffd166" });
  let lat = 0, lon = 0, port = PORTS[0], hNow = 0, dkm = 384400, dsAU = 1, el = 0, aM = AM0, aS = AS0, mon = null, hw = null, lastS = JD0, lastJd = JD0, hwInt = 0, vmode = "follow", spring = 0, neap = 0;
  S.clock.text = () => fmt.dateTime(S.clock.jd) + " UTC · " + PHN(el * R2D);
  const sunOn = () => X.p.sun !== false;
  function tide(jd) { K.mpos(jd, tm, 1); const dk = tm.length(); tm.divideScalar(dk); const ds = K.sunDir(jd, ts); K.normal(lat, lon, SP.gmst(jd), earth, tn); return AM0 * Math.pow(384400 / dk, 3) * P2f(tn.dot(tm)) + (sunOn() ? (AS0 / (ds * ds * ds)) * P2f(tn.dot(ts)) : 0); }
  function elAt(jd) { K.mpos(jd, q1, 1).normalize(); K.sunDir(jd, q2); cr.crossVectors(q2, q1); let e = Math.atan2(cr.y, q2.dot(q1)); if (e < 0) e += TAU; return e; }
  function apply() { port = PORTS.find((p) => p[0] === X.p.port) || PORTS[0]; lat = port[2] * D2R; lon = port[3] * D2R; pg.rotation.y = lon; pin.position.set(Math.cos(lat) * 1.004, Math.sin(lat) * 1.004, 0); pmark.set(port[1]); }
  function upd() {
    const jd = S.clock.jd; K.mpos(jd, tm, 1); dkm = tm.length(); dm.copy(tm).divideScalar(dkm); moon.pos.copy(dm).multiplyScalar(dkm * 1e-3 * KD); moon.spin(Math.atan2(dm.z, -dm.x)); earth.spin(SP.gmst(jd));
    dsAU = K.sunDir(jd, sv); sun.pos.copy(sv).multiplyScalar(dsAU * AU6); cr.crossVectors(sv, dm); el = Math.atan2(cr.y, sv.dot(dm)); if (el < 0) el += TAU;
    // түрлэгийн эллипсоид: h(n) = Σ A·P₂(n·b̂) нь квадрат хэлбэр тул гол тэнхлэгүүдийг нь шууд олно
    aM = AM0 * Math.pow(384400 / dkm, 3); aS = sunOn() ? AS0 / (dsAU * dsAU * dsAU) : 0;
    const c = clamp(dm.dot(sv), -1, 1), gm = Math.acos(c); e2.copy(sv).addScaledVector(dm, -c); if (e2.lengthSq() < 1e-10) e2.set(-dm.z, 0, dm.x); e2.normalize(); e3.crossVectors(dm, e2);
    const tha = 0.5 * Math.atan2(aS * Math.sin(2 * gm), aM + aS * Math.cos(2 * gm)), rt = Math.sqrt(aM * aM + aS * aS + 2 * aM * aS * Math.cos(2 * gm)), mean = (aM + aS) / 2;
    const l1 = 1.5 * (mean + rt / 2) - mean, l2 = 1.5 * (mean - rt / 2) - mean, l3 = -mean;
    a1.copy(dm).multiplyScalar(Math.cos(tha)).addScaledVector(e2, Math.sin(tha)); a2.copy(e2).multiplyScalar(Math.cos(tha)).addScaledVector(dm, -Math.sin(tha)); bm.makeBasis(a1, a2, e3); shell.quaternion.setFromRotationMatrix(bm); shell.scale.set(R0 + KX * l1, R0 + KX * l2, R0 + KX * l3);
    const tip = RE * (R0 + KX * l1) * 1.05; hi1.copy(a1).multiplyScalar(tip); hi2.copy(a1).multiplyScalar(-tip);
    toM.set(q1.copy(dm).multiplyScalar(RE * 1.7), lm.copy(dm).multiplyScalar(RE * 2.7)); toS.set(q1.copy(sv).multiplyScalar(RE * 1.7), ls.copy(sv).multiplyScalar(RE * 2.5)); toS.obj.visible = sunOn();
    K.normal(lat, lon, SP.gmst(jd), earth, pw); pw.multiplyScalar(RE * 1.012); hNow = tide(jd);
  }
  function view(sec, keep) {
    if (vmode === "top") { S.frame({ center: [0, 0, 0], w: 84, h: 84, dir: [0, 1, 0.04] }, sec); return; }
    hz.set(dm.x, 0, dm.z).normalize(); sd.crossVectors(K.Y, hz); S.view({ focus: "earth", pos: [-hz.x * 25 + sd.x * 15, 16, -hz.z * 25 + sd.z * 15], target: [hz.x * 9, 0, hz.z * 9] }, sec, keep);
  }
  function monEnd() {
    spring = Math.max(...mon.ranges); neap = Math.min(...mon.ranges); mon = null; X.act("mon", { n: "Сарын турш хэмжих" }); X.step(3);
    X.result("Түрлэгийг <b>таталцлын зөрүү</b> үүсгэнэ: Сар Дэлхийн ойрын талыг төвөөс нь хүчтэй, алсын талыг сул татдаг тул далай хоёр тийш сунаж <b>хоёр товгор</b> үүснэ. Дэлхий доогуур нь эргэхэд боомт хоногт хоёр удаа товгор дайрч, Сар өөрөө урагшилдаг тул мөчлөг 12 ц 25 мин болно. Шинэ ба тэргэл сарын үед (сизиги) Сар, Нарны түрлэг <b>нэмэгдэж</b> далайц " + (spring * 100).toFixed(0) + " см, хагас сарны үед (квадратур) <b>хасагдаж</b> " + (neap * 100).toFixed(0) + " см — харьцаа ≈ " + (spring / Math.max(neap, 1e-3)).toFixed(1) + ". Нар Сарнаас 27 сая дахин хүнд ч 389 дахин хол тул түрлэг үүсгэх хүч нь (∝ M/d³) Сарныхаас 2.2 дахин сул.");
  }
  function sample(ts2) {
    const h = tide(ts2);
    if (hw) {
      if (hw.h1 != null && hw.h2 != null && hw.h1 > hw.h2 && hw.h1 >= h) { const den = hw.h2 - 2 * hw.h1 + h; hw.t.push(ts2 - STEP + (den ? (0.5 * (hw.h2 - h)) / den : 0) * STEP); if (hw.t.length >= 3) { hwInt = ((hw.t[2] - hw.t[0]) / 2) * 24; hw = null; X.step(1); X.note("Дараалсан өндөр түрлэгийн завсар ≈ " + minSec(hwInt * 3600)); X.act("hw", { n: "Өндөр түрлэгийн завсрыг хэмжих" }); return; } }
      if (hw) { hw.h2 = hw.h1; hw.h1 = h; }
    }
    if (mon) {
      const rel = ts2 - mon.jd0; mon.max = Math.max(mon.max, h); mon.min = Math.min(mon.min, h);
      const bin = Math.floor(rel * 16); if (bin !== mon.bin) { mon.bin = bin; X.plot(0, +rel.toFixed(3), +(h * 100).toFixed(1)); }
      if (ts2 - mon.w0 >= LDAY) {
        const rg = mon.max - mon.min; mon.ranges.push(rg);
        if (mon.idx % 3 === 0) { K.mpos(ts2 - LDAY / 2, q1, 1); const deg = elAt(ts2 - LDAY / 2) * R2D, m = Math.min(deg % 180, 180 - (deg % 180)); X.row([fmt.date(ts2 - LDAY / 2), PHN(deg), Math.round(deg), (K.mpos(ts2 - LDAY / 2, q1, 1).length() / 1000).toFixed(1), +(rg * 100).toFixed(1), m < 25 ? "их түрлэг (сизиги)" : m > 65 ? "бага түрлэг (квадратур)" : "завсрын"]); X.step(2); }
        mon.idx++; mon.w0 = ts2; mon.max = -9; mon.min = 9;
        if (rel >= 29.5) monEnd();
      }
    }
  }
  return {
    goal: "Далайн түвшин хоногт хоёр удаа өсөж буурдаг нь Сар, Нарны <b>таталцлын зөрүүгээс</b> (түрлэг үүсгэгч хүч) болдог. Боомтын түвшин хэмжигчээр усны түвшнийг сарын турш бичиж, өндөр түрлэгийн <b>завсар</b>, <b>их</b> ба <b>бага</b> түрлэг Сарны фазаас хэрхэн хамаарахыг тогтооно.",
    kit: ["Дэлхий, Сар, Нар — бодит чиглэл, огноотой (JPL-ийн элемент)", "Далайн гадаргын түрлэгийн эллипсоид (цэнхэр бүрхүүл, өндрийг ≈10⁶ дахин томруулсан)", "Сар, Нар руу заасан сум", "Боомтын түвшин хэмжигч (10 мин тутам), секунд хэмжигч"],
    theory: "Түрлэг үүсгэгч хурдатгал: <b>a ≈ 2·G·M·R<sub>⊕</sub>/d³</b> — зайн кубт урвуу хамааралтай.<br>Тэнцвэрийн түрлэгийн өндөр: <b>h = A·(3·cos²ψ − 1)/2</b>, A = (M/M<sub>⊕</sub>)·R<sub>⊕</sub>⁴/d³; ψ — боомтын зенитээс бие хүртэлх өнцөг. Сар: A = 0.357 м, Нар: A = 0.164 м (харьцаа 2.18).<br>Сарны хоног (Сар голдолд дахин ирэх) = 24 ц 50 мин → өндөр түрлэгийн завсар <b>12 ц 25 мин</b>.<br>Сизиги (шинэ, тэргэл сар): далайц ∝ A<sub>Сар</sub> + A<sub>Нар</sub>; квадратур (хагас сар): ∝ A<sub>Сар</sub> − A<sub>Нар</sub>.<br>Сар перигейд байхад түрлэг ≈ 20 % хүчтэй ((1/0.945)³).<br>Түрлэгийн үрэлт Дэлхийн эргэлтийг зуунд ≈ 2 мс-ээр удаашруулж, Сарыг жилд 3.8 см-ээр холдуулдаг.",
    safety: "Энэ бол <b>тэнцвэрийн онол</b> (Ньютон): далай бүх Дэлхийг жигд бүрхсэн, ус агшин зуур тэнцвэрт ордог гэж үзнэ. Бодит далайд эх газар, гүн, резонансаас болж түрлэг хэдэн цагаар хоцорч, далайц нь эрэгт олон дахин өсдөг (Фанди булан 16 м). Бүрхүүлийн товгорыг сая дахин томруулж, Сарны зайг 10.7 дахин ойртуулж зурсан; чиглэл, хугацаа бодит.",
    steps: ["Цэнхэр бүрхүүлийн товгор Сарыг дагаж, улаан тэмдэгтэй боомт түүний доогуур эргэхийг ажигла.", "«Өндөр түрлэгийн завсрыг хэмжих» — дараалсан хоёр өндөр түрлэгийн хоорондох хугацааг хэмж.", "«Сарын турш хэмжих» — түвшний муруй ба 3 хоног тутмын далайцыг хүснэгтэд бич.", "Далайц хамгийн их, хамгийн бага үеийн Сарны фазыг хүснэгтээс ол.", "«Нарны түрлэг»-ийг унтрааж давтан хэмжиж, их/бага түрлэгийн ялгаа алга болохыг шалга."],
    params: [{ k: "port", n: "Боомт", opts: PORTS.map((p) => [p[0], p[1] + " (" + latTxt(p[2]) + ")"]), v: "br" }, { k: "sun", n: "Нарны түрлэгийг тооцох", bool: true, v: true },
      { k: "view", n: "Харах цэг", opts: [["follow", "Сарыг дагах"], ["top", "Хойд туйлын дээрээс"], ["free", "Чөлөөт"]], v: "follow" }, { k: "rate", n: "Цагийн хурд", opts: RATE([1 / 12, 0.25, 1, 3, 1 / 72, 0], "d"), v: 1 / 12 }],
    actions: [{ k: "mon", n: "Сарын турш хэмжих", pri: true, icon: "timer" }, { k: "hw", n: "Өндөр түрлэгийн завсрыг хэмжих", icon: "timer" }],
    chart: { x: "Хугацаа, хоног", y: "Усны түвшин, см", type: "line", series: [{ n: "Түвшин хэмжигч", c: "#0ea5e9" }], lines: [{ y: 0, n: "Дундаж түвшин", c: "#64748b" }] },
    cols: ["Огноо", "Сарны фаз", "Элонгаци, °", "Сарны зай, мян. км", "Хоногийн далайц, см", "Түрлэгийн төрөл"],
    reset() { mon = null; hw = null; hwInt = 0; spring = neap = 0; S.clock.jd = JD0; lastS = lastJd = JD0; vmode = X.p.view || "follow"; apply(); upd(); view(0, false); X.act("mon", { n: "Сарын турш хэмжих" }); X.act("hw", { n: "Өндөр түрлэгийн завсрыг хэмжих" }); },
    onParam(k, v) { if (k === "port") { apply(); mon = null; hw = null; upd(); X.step(0); } else if (k === "rate") S.clock.rate = +v; else if (k === "view") { vmode = v; if (v !== "free") view(1.2, false); } else upd(); },
    onAction(k) {
      if (k === "hw") { if (S.clock.rate < 0.25) { S.clock.rate = 0.25; X.setParam("rate", 0.25); } hw = { h1: null, h2: null, t: [] }; lastS = S.clock.jd; X.act("hw", { n: "Хэмжиж байна…" }); return; }
      if (mon) { mon = null; X.act("mon", { n: "Сарын турш хэмжих" }); return; }
      if (S.clock.rate < 3) { S.clock.rate = 3; X.setParam("rate", 3); }
      lastS = S.clock.jd; mon = { jd0: lastS, w0: lastS, max: -9, min: 9, idx: 0, bin: -1, ranges: [] }; X.plotClear(); X.act("mon", { n: "Хэмжилтийг зогсоох" }); X.note("Түвшин хэмжигч 29.5 хоног бичнэ…");
    },
    tick() {
      const jd = S.clock.jd;
      if (!mon && !hw) lastS = jd; else { if (jd < lastS || jd - lastS > 3) lastS = jd; while (lastS + STEP <= jd && (mon || hw)) { lastS += STEP; sample(lastS); } }
      upd(); if (vmode === "follow" && jd !== lastJd) view(0, true); lastJd = jd;
    },
    read() { return [["Усны түвшин (боомтод)", (hNow * 100).toFixed(1), "см"], ["Сарны фаз", PHN(el * R2D)], ["Сарны зай", fmt.num(Math.round(dkm), 6), "км"], ["Сарны түрлэгийн далайц A", (aM * 100).toFixed(1), "см"], ["Нарны түрлэгийн далайц A", sunOn() ? (aS * 100).toFixed(1) : "—", "см"], ["Өндөр түрлэгийн завсар", hwInt ? minSec(hwInt * 3600) : hw ? "хэмжиж байна…" : "—"]]; },
    busy: () => !!mon || !!hw, snap: () => ({ s: spring, n: neap }), load(s) { if (Number.isFinite(s.s)) spring = s.s; if (Number.isFinite(s.n)) neap = s.n; },
  };
} };

/* ======================= m05 — Дэлхий–Сар–Нарны таталцлын харилцан үйлчлэл ======================= */
MODES.m05 = { title: "Дэлхий-Сар-Нарны таталцлын харилцан үйлчлэл", scene: { unit: 1e6, clock: { show: true, rate: 0 }, sky: { mw: 0.5 }, ambient: 0.03 }, make(S, X) {
  const T = S.T, K = tools(S), H = 600, NT = 1400, MM = B.moon.m, ME = C.Mearth + B.moon.m, LIM = 180 * 86400;
  const earth = S.planet("earth", { r: RE }), moon = S.planet("moon", { r: RM, parent: earth }), sun = S.star({ k: "sun", n: "Нар", r: RS, pos: [AU6, 0, 0], temp: 5772 });
  const hill = S.circle(1, { color: "#f472b6", opacity: 0.6, n: 200 }), trail = S.line(Array.from({ length: NT }, () => [0, 0, 0]), { color: "#9fd3ff", opacity: 0.85 }); trail.frustumCulled = false; trail.geometry.setDrawRange(0, 0);
  const aE = S.arrow([0, 0, 0], [1, 0, 0], { color: "#60a5fa" }), aS = S.arrow([0, 0, 0], [1, 0, 0], { color: "#ffd166" }), aSun = S.arrow([0, 0, 0], [1, 0, 0], { color: "#ffe08a", opacity: 0.6 });
  const sdv = new T.Vector3(1, 0, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), hp = new T.Vector3(), l1 = new T.Vector3(), l2 = new T.Vector3(), sp = new T.Vector3(), fe = new T.Vector3(), fs = new T.Vector3();
  const mH = S.mark(() => (ms > 0 ? hp : null), "Хиллийн бөмбөрцгийн хил", { color: "#f9a8d4" }), mL1 = S.mark(() => (ms > 0 ? l1 : null), "L1", { color: "#f9a8d4" }), mL2 = S.mark(() => (ms > 0 ? l2 : null), "L2", { color: "#f9a8d4" });
  S.mark(() => (ms > 0 ? sp : null), "Нар руу", { color: "#ffe08a" }); S.mark(() => fe, "F Дэлхий", { color: "#93c5fd" }); S.mark(() => (ms > 0 ? fs : null), "F Нар", { color: "#ffd166" });
  let x = 0, y = 0, vx = 0, vy = 0, t = 0, ax = 0, ay = 0, ms = 1, r0 = 384400, dirS = 1, run = null, alive = true, rmin = 0, rmax = 0, acc = 0, lastAng = 0, T1 = 0, tn = 0, lastTr = 0, trEvery = 3600, kArr = 1, rH = 1.5e6, out = "", rem = 0, er = RE, n = 0, r = 384400, aEm = 0, aSm = 0, fr0 = 0;
  S.nav.distFmt = () => ""; // биесийг томруулсан тул «гадаргаас» зай утгагүй
  const OUT = { esc: "Дэлхийгээс алдагдсан", hit: "Дэлхийд унасан" };
  S.clock.text = () => "t = " + (t / 86400).toFixed(1) + " хоног" + (out ? " · " + OUT[out] : run ? " · хэмжиж байна" : "");
  function accel(px, py, tt) {
    const l = NYR * tt, sx = AUK * Math.cos(l), sy = AUK * Math.sin(l), r2 = px * px + py * py, r3 = r2 * Math.sqrt(r2), dx = sx - px, dy = sy - py, q2 = dx * dx + dy * dy, q3 = q2 * Math.sqrt(q2), g = GMS * ms, a3 = AUK * AUK * AUK;
    ax = (-GME * px) / r3 + g * (dx / q3 - sx / a3); ay = (-GME * py) / r3 + g * (dy / q3 - sy / a3);
  }
  function frame(sec, wide) { const ru = r0 / 1000, hu = rH / 1000, w = wide ? Math.max(hu * 2.5, ru * 3.4) : Math.max(ru * 3.4, ms > 0 && ru > 0.35 * hu ? hu * 2.4 : 0); S.frame({ center: [0, 0, 0], w, h: w * 0.8, dir: [0, 1, 0.42] }, sec); }
  function launch(measure) {
    r0 = X.p.r0 * 1000; dirS = +X.p.dir < 0 ? -1 : 1; ms = +X.p.ms; t = 0; rem = 0; x = -r0; y = 0; vx = 0; vy = -Math.sqrt(GME / r0) * dirS; rmin = rmax = r = r0; acc = 0; lastAng = PI; T1 = 0; out = ""; alive = true; tn = 0; lastTr = -1e9;
    trEvery = clamp((TAU * Math.sqrt((r0 * r0 * r0) / GME)) / 170, H, 43200); trail.geometry.setDrawRange(0, 0);
    rH = ms > 0 ? AUK * Math.cbrt(ME / (3 * C.Msun * ms)) : 1e12; hill.visible = ms > 0; hill.scale.setScalar(rH / 1000);
    const ru = r0 / 1000; er = clamp(ru * 0.07, RE, 70); earth.setR(er); moon.setR(er * 0.45);
    const a0 = GME / (r0 * r0), s0 = (GMS * ms) / ((AUK + r0) * (AUK + r0)); fr0 = s0 / a0; kArr = (0.5 * ru) / Math.max(a0, s0);
    run = measure ? { bin: -1 } : null; if (measure) X.plotClear();
    X.chartCfg({ lines: ms > 0 ? [{ y: Math.round(rH / 1000), n: "Хиллийн радиус", c: "#f472b6" }] : [] }); frame(measure ? 0.8 : 0, false); upd();
  }
  function finish(res) {
    const Tk = (TAU * Math.sqrt((r0 * r0 * r0) / GME)) / 86400, txt = res === "ok" ? (ms > 0 && rmax > 0.9 * rH ? "тогтворгүй (Хиллийн хилд хүрсэн)" : "тогтвортой (180 хоног)") : res === "esc" ? "алдагдсан — " + Math.round(t / 86400) + " хоногт" : "Дэлхийд унасан — " + Math.round(t / 86400) + " хоногт";
    run = null; n++;
    X.row([Math.round(r0 / 1000), dirS > 0 ? "шууд" : "урвуу", ms === 1 ? "1 M☉" : ms === 0 ? "байхгүй" : ms + " M☉", fr0.toFixed(2), T1 ? (T1 / 86400).toFixed(2) : "—", Tk.toFixed(2), Math.round(rmin / 1000) + "–" + Math.round(rmax / 1000), txt]);
    X.step(2); X.note("r₀ = " + Math.round(r0 / 1000) + " мян. км: " + txt);
    if (n >= 2) X.step(3);
    if (n >= 4) { X.step(4); X.result("Гайхалтай нь: Нар Сарыг Дэлхийгээс <b>≈2.2 дахин хүчтэй</b> татдаг (4.3×10²⁰ Н ба 2.0×10²⁰ Н). Гэвч Нар Дэлхийг ч бараг адилхан хурдатгалаар татдаг тул хоёулаа хамт Нарыг тойрон «унаж», Сарны Дэлхийг тойрох хөдөлгөөнд зөвхөн <b>зөрүү</b> (түрлэгийн хурдатгал, Дэлхийн таталтын ≈1 %) л нөлөөлнө. Энэ зөрүү зайгаар өсдөг тул Дэлхий дагуулаа зөвхөн <b>Хиллийн бөмбөрцөг</b> (r<sub>H</sub> ≈ 1.5 сая км) дотор барьж чадна: шууд чиглэлтэй тойрог зам ≈ r<sub>H</sub>/2-оос цааш тогтворгүй болж, дагуул Нарыг тойрох бие болон алдагдана. Урвуу чиглэлтэй зам илүү хол хүртэл тогтвортой. Жинхэнэ Сар (384 мян. км ≈ r<sub>H</sub>/4) найдвартай бүсэд оршдог."); }
  }
  function upd() {
    const l = NYR * t; sdv.set(Math.cos(l), 0, -Math.sin(l)); sun.pos.copy(sdv).multiplyScalar(AU6); moon.pos.set(x / 1000, 0, -y / 1000); r = Math.hypot(x, y);
    v1.copy(moon.pos).normalize(); moon.spin(Math.atan2(v1.z, -v1.x)); earth.spin(t * (TAU / (86400 * 25)));
    aEm = GME / (r * r); v2.copy(sun.pos).sub(moon.pos); const q = v2.length() * 1000; aSm = (GMS * ms) / (q * q); v2.normalize();
    const ru = r0 / 1000, cap = ru * 2.2; fe.copy(moon.pos).addScaledVector(v1, -Math.min(cap, kArr * aEm)); aE.set(moon.pos, fe); fs.copy(moon.pos).addScaledVector(v2, Math.min(cap, kArr * aSm)); aS.set(moon.pos, fs); aS.obj.visible = aSun.obj.visible = ms > 0;
    aSun.set(v2.copy(sdv).multiplyScalar(er * 1.6), sp.copy(sdv).multiplyScalar(er * 1.6 + ru * 0.5));
    const hu = rH / 1000; hp.set(0, 0, -hu); l1.copy(sdv).multiplyScalar(hu); l2.copy(sdv).multiplyScalar(-hu);
  }
  function push() { const p = trail.geometry.attributes.position; if (tn >= NT) { p.array.copyWithin(0, (NT / 2) * 3); tn = NT / 2; } p.setXYZ(tn++, x / 1000, 0, -y / 1000); p.needsUpdate = true; trail.geometry.setDrawRange(0, tn); lastTr = t; }
  return {
    goal: "Сарыг Дэлхий, Нар хоёр зэрэг татна. <b>Гурван биеийн</b> хөдөлгөөнийг тоон аргаар бодож, Сарыг янз бүрийн зайд хөөргөн: аль бие нь хүчтэй татдаг, тойрог зам хаана хүртэл <b>тогтвортой</b> байдаг (Хиллийн бөмбөрцөг), Кеплерийн үеэс хэр зөрдгийг хэмжинэ.",
    kit: ["Дэлхий төвтэй тооллын систем: Нар 149.6 сая км зайд жилд нэг тойрно", "Тоон интегратор (leapfrog, алхам 10 мин): Дэлхийн таталт + Нарны түрлэгийн хурдатгал", "Хүчний сум: Дэлхийн (цэнхэр), Нарны (шар) таталт — урт нь хүчинд пропорциональ", "Хиллийн бөмбөрцгийн хил (ягаан тойрог), L1 ба L2 цэг, Сарны замын ул мөр"],
    theory: "Таталцлын хүч: <b>F = G·M·m / r²</b>. Сар дээр: F<sub>Дэлхий</sub> = 1.98×10²⁰ Н, F<sub>Нар</sub> = 4.34×10²⁰ Н → харьцаа ≈ 2.2.<br>Дэлхий төвтэй системд Сарны хурдатгал: <b>a = −GM<sub>⊕</sub>·r/r³ + GM<sub>☉</sub>·[(R − r)/|R − r|³ − R/R³]</b>; хоёр дахь гишүүн нь Нарны <b>түрлэгийн</b> (зөрүү) хурдатгал ≈ 2·GM<sub>☉</sub>·r/R³.<br>Хиллийн радиус: <b>r<sub>H</sub> = a·(M<sub>⊕</sub>/3M<sub>☉</sub>)<sup>1/3</sup></b> ≈ 1.50 сая км — энд түрлэгийн хурдатгал Дэлхийн таталттай тэнцэнэ; L1, L2 цэг энэ зайд оршино.<br>Кеплерийн 3-р хууль: T = 2π·√(r³/G(M<sub>⊕</sub>+m)); r = 384 400 км-т 27.3 хоног.<br>Дэлхий–Сарны массын төв Дэлхийн төвөөс 4 670 км-т, Дэлхийн дотор оршдог.",
    safety: "Хөдөлгөөнийг нэг хавтгайд (эклиптик), Дэлхийн тойрог замыг дугуй гэж авсан. Биесийн хэмжээг харагдуулахын тулд томруулсан (зай бодит), хүчний сумын урт харьцангуй. «Тогтвортой» гэдэг нь зөвхөн 180 хоногийн ажиглалтын дүн — урт хугацаанд хилийн ойролцоох зам алдагдаж болно.",
    steps: ["Жинхэнэ Сарны зайд (384 мян. км) хоёр сумыг харьцуул: шар (Нар) нь цэнхэрээс (Дэлхий) урт.", "«Хөөргөж хэмжих» товчоор 180 хоног ажиглаж, эргэлтийн үеийг Кеплерийн утгатай тулга.", "Зайг 800, 1 200, 1 600 мян. км болгож давт — зам хэзээ задарч Сар алдагдахыг ол.", "Чиглэлийг «урвуу» болгож ижил зайд давт; мөн Нарыг «байхгүй» болгож харьцуул.", "4-өөс доошгүй мөр цуглуулж тогтвортой байдлын хил ба Хиллийн радиусыг дүгнэ."],
    params: [{ k: "r0", n: "Эхний зай", u: "мян. км", min: 100, max: 2500, step: 4, v: 384 }, { k: "dir", n: "Тойрох чиглэл", opts: [[1, "Шууд (Дэлхийн эргэлтийн дагуу)"], [-1, "Урвуу"]], v: 1 },
      { k: "ms", n: "Нарны масс", opts: [[1, "Бодит Нар (1 M☉)"], [0, "Наргүй (зөвхөн Дэлхий)"], [5, "5 дахин хүнд Нар"]], v: 1 }, { k: "rate", n: "Цагийн хурд", opts: RATE([10, 30, 3, 0], "d"), v: 10 }],
    actions: [{ k: "fire", n: "Хөөргөж хэмжих", pri: true, icon: "play" }, { k: "wide", n: "Хиллийн бөмбөрцгийг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Хугацаа, хоног", y: "Дэлхий хүртэлх зай, мян. км", type: "line", series: [{ n: "r(t)", c: "#38bdf8" }], lines: [{ y: 1496, n: "Хиллийн радиус", c: "#f472b6" }] },
    cols: ["r₀, мян. км", "Чиглэл", "Нар", "F☉ / F⊕", "T хэмжсэн, хоног", "T Кеплер, хоног", "r бага–их, мян. км", "Үр дүн"],
    reset() { n = 0; launch(false); },
    onParam(k) { if (k === "rate") return; launch(false); X.step(0); },
    onAction(k) {
      if (k === "wide") { frame(1.2, true); return; }
      if (!(+X.p.rate >= 30)) X.setParam("rate", 30);
      launch(true); X.step(1); X.note("Сарыг дугуй тойрог замын хурдтайгаар хөөргөлөө — 180 хоног ажиглана.");
    },
    tick(dt) {
      const rate = +X.p.rate || 0;
      if (alive && rate > 0) {
        rem += dt * rate * 86400; let k = 0;
        while (rem >= H && alive && k++ < 4000) {
          rem -= H; accel(x, y, t); vx += (ax * H) / 2; vy += (ay * H) / 2; x += vx * H; y += vy * H; t += H; accel(x, y, t); vx += (ax * H) / 2; vy += (ay * H) / 2;
          const rr = Math.hypot(x, y), ang = Math.atan2(y, x), dA = wrap(ang - lastAng) * dirS; lastAng = ang; acc += dA; if (!T1 && acc >= TAU) T1 = t - (dA > 0 ? ((acc - TAU) / dA) * H : 0);
          if (rr < rmin) rmin = rr; if (rr > rmax) rmax = rr; if (t - lastTr >= trEvery) push();
          if (run) { const bin = Math.floor(t / 172800); if (bin !== run.bin) { run.bin = bin; X.plot(0, +(t / 86400).toFixed(1), +(rr / 1000).toFixed(1)); } }
          if (rr > 3.2e6) { out = "esc"; alive = false; } else if (rr < REK + RMK) { out = "hit"; alive = false; }
          if (run && (!alive || t >= LIM)) finish(alive ? "ok" : out);
        }
        if (k >= 4000) rem = 0;
      }
      upd();
    },
    read() { const v = Math.hypot(vx, vy); return [["Дэлхий хүртэлх зай", fmt.num(Math.round(r), 6), "км"], ["Сарны хурд", v.toFixed(3), "км/с"], ["Дэлхийн татах хүч", fmt.sci(aEm * 1e3 * MM, 3), "Н"], ["Нарны татах хүч", ms > 0 ? fmt.sci(aSm * 1e3 * MM, 3) : "—", "Н"], ["F☉ / F⊕", ms > 0 ? (aSm / aEm).toFixed(2) : "—"], ["Хиллийн радиус", ms > 0 ? fmt.num(Math.round(rH / 1000), 4) : "∞", "мян. км"]]; },
    busy: () => !!run, snap: () => ({ n }), load() {},
  };
} };

/* ======================= m06 — Сарны гэрэлтэлт (фотометр) ======================= */
const M_FULL = -12.73, LUX0 = Math.pow(10, -0.4 * (M_FULL + 14.18)), SUN_LUX = 133000, EARTH_P = 0.434; // тэргэл сарын хэмжээ; 0.263 лк; Нарны гэрэлтүүлэг (агаар мандлын гадна), лк; Дэлхийн геометр альбедо
const lambert = (a) => (Math.sin(a) + (PI - a) * Math.cos(a)) / PI;
MODES.m06 = { title: "Сарны гэрэлтэлт", scene: { unit: 1e6, clock: { jd: SP.jdOf(2026, 4, 20, 12), rate: 1, show: true }, sky: { mw: 0.55 }, ambient: 0.004 }, make(S, X) {
  const T = S.T, K = tools(S), JD0 = SP.jdOf(2026, 4, 20, 12);
  const earth = S.planet("earth", { r: RE }), moon = S.planet("moon", { r: RM, parent: earth }), sun = S.star({ k: "sun", n: "Нар", r: RS, pos: [AU6, 0, 0], temp: 5772 });
  earth.occ = [moon]; moon.occ = [earth];
  const tmp = new T.Vector3(); S.orbit({ n: 160, color: "#9fb3c8", opacity: 0.6, trail: 0.7, anchor: () => (S.clock.jd - C.J2000) / B.moon.per, at: (u) => K.mpos(C.J2000 + u * B.moon.per, tmp) });
  const dm = new T.Vector3(1, 0, 0), sv = new T.Vector3(1, 0, 0), tS = new T.Vector3(), cr = new T.Vector3(), q1 = new T.Vector3(), q2 = new T.Vector3(), v1 = new T.Vector3();
  const g0 = moon.u && moon.u.uGain ? moon.u.uGain.value : 1, rnd = SP.rng(1406);
  let alpha = 0, el = 0, dkm = 384400, dsAU = 1, mag = 0, lux = 0, es = 0, vmode = "earth", auto = null, n = 0, lastJd = JD0, cardKey = "";
  S.clock.text = () => fmt.date(S.clock.jd) + " · " + PHN(el * R2D);
  function elAt(jd) { K.mpos(jd, q1).normalize(); K.sunDir(jd, q2); cr.crossVectors(q2, q1); let e = Math.atan2(cr.y, q2.dot(q1)); if (e < 0) e += TAU; return e; }
  function upd() {
    const jd = S.clock.jd; K.mpos(jd, moon.pos); dkm = moon.pos.length() * 1e3; dm.copy(moon.pos).normalize(); moon.spin(Math.atan2(dm.z, -dm.x)); earth.spin(SP.gmst(jd)); dsAU = K.sunDir(jd, sv); sun.pos.copy(sv).multiplyScalar(dsAU * AU6);
    cr.crossVectors(sv, dm); el = Math.atan2(cr.y, sv.dot(dm)); if (el < 0) el += TAU;
    tS.copy(sun.pos).sub(moon.pos).normalize(); alpha = Math.acos(clamp(-tS.dot(dm), -1, 1)); const a = alpha * R2D;
    mag = M_FULL + 0.026 * a + 4e-9 * a * a * a * a + 5 * Math.log10(dkm / 384400) + 5 * Math.log10(dsAU); lux = Math.pow(10, -0.4 * (mag + 14.18));
    const kE = EARTH_P * Math.pow(6371 / dkm, 2) * lambert(PI - alpha); es = SUN_LUX * kE / (dsAU * dsAU); // Дэлхийн гэрэл Саран дээр, лк
    if (moon.u && moon.u.uGain && moon.u.uAmb) { const ex = +X.p.expo || 1, lc = moon.u.uLight ? moon.u.uLight.value : null, ll = lc ? (lc.r + lc.g + lc.b) / 3 : 1; moon.u.uGain.value = ex > 1 ? g0 * 8 : g0; moon.u.uAmb.value = ex > 1 ? (ll * kE * ex) / 8 : 0.003; }
  }
  function view(sec, keep) {
    if (vmode === "earth") S.view({ focus: "moon", pos: [-dm.x * RM * 4.6, -dm.y * RM * 4.6 + RM * 0.25, -dm.z * RM * 4.6], target: [0, 0, 0] }, sec, keep);
    else if (vmode === "moon") S.view({ focus: "earth", pos: [dm.x * RE * 4.4, dm.y * RE * 4.4 + RE * 0.3, dm.z * RE * 4.4], target: [0, 0, 0] }, sec, keep);
    else S.frame({ center: [0, 0, 0], w: 880, h: 840, dir: [0.1, 0.8, 0.59] }, sec);
  }
  const luxTxt = (v) => (v < 0.01 ? v.toFixed(4) : v.toFixed(3));
  function card() {
    const key = mag.toFixed(2) + "|" + es.toFixed(1); if (key === cardKey) return; cardKey = key;
    S.card("<h5>Фотометр</h5><table><tr><td>Одны хэмжээ m</td><td>" + mag.toFixed(2) + "</td></tr><tr><td>Гэрэлтүүлэг E</td><td>" + luxTxt(lux) + " лк</td></tr><tr><td>Тэргэл сарын</td><td>" + ((lux / LUX0) * 100).toFixed(1) + " %</td></tr><tr><td>Гэрэлтсэн хэсэг k</td><td>" + (((1 + Math.cos(alpha)) / 2) * 100).toFixed(1) + " %</td></tr><tr><td>Дэлхийн гэрэл Саран дээр</td><td>" + es.toFixed(1) + " лк</td></tr></table><small>Тэргэл сар 0.26 лк · Нар 100 000 лк</small>");
  }
  function record() {
    const a = alpha * R2D, mm = mag + (rnd() - 0.5) * 0.04, E = Math.pow(10, -0.4 * (mm + 14.18)), rel = (E / LUX0) * 100; n++;
    X.row([fmt.date(S.clock.jd), PHN(el * R2D), +a.toFixed(1), +(((1 + Math.cos(alpha)) / 2) * 100).toFixed(1), mm.toFixed(2), luxTxt(E), +rel.toFixed(1)]); X.plot(0, +a.toFixed(1), +rel.toFixed(1)); X.step(1);
    if (n >= 4) X.step(2);
    if (n >= 8) { X.step(4); X.result("Сарны гэрэл нь <b>ойсон нарны гэрэл</b>: гадарга нь нүүрс шиг бараан (альбедо ≈ 0.12) боловч тэргэл үедээ 0.26 лк гэрэлтүүлнэ (m = −12.7). Гэрэлтэлт гэрэлтсэн талбайтай <b>пропорциональ биш</b>: хагас сар (k = 50 %) тэргэл сарын хагас биш, ердөө <b>≈ 9 %</b>-ийг өгнө. Шалтгаан нь барзгар гадаргын сүүдэр: налуу гэрэлд тогоо, чулуу, тоосны ширхэг бүр сүүдэр тусгана, харин тэргэл үед (α → 0°) сүүдэр алга болж гэрэлтэлт огцом өснө (<b>эсрэг тулалтын эффект</b>). Перигейн тэргэл сар апогейнхээс ≈ 30 % тод. Хавирган сарны харанхуй хэсэг бүдэг харагддаг нь <b>үнсэн гэрэл</b> — «тэргэл Дэлхий»-гээс ойсон гэрэл Сарыг ≈ 15 лк-ээр гэрэлтүүлдэг."); }
  }
  return {
    goal: "Сар өөрөө гэрэлтдэггүй, Нарны гэрлийг <b>ойлгодог</b>. Фотометрээр Сарны гэрэлтэлтийг (одны хэмжээ m, гэрэлтүүлэг E, лк) сарын турш хэмжиж, <b>фазын өнцгөөс</b> хэрхэн хамаарахыг — гэрэлтсэн талбайтай пропорциональ эсэхийг шалгана. Урт өртөлтөөр <b>үнсэн гэрэл</b>-ийг ажиглана.",
    kit: ["Бодит масштабын Дэлхий–Сар–Нар, бодит огноо (1 нэгж = 1000 км)", "Фотометр: одны хэмжээ ±0.02, гэрэлтүүлэг люксээр", "Камер: энгийн ба урт өртөлт (×2000) — Сарны харанхуй талыг гэрэлтүүлэх Дэлхийн гэрлийг илрүүлнэ", "Фазын өнцөг хэмжигч"],
    theory: "Фазын өнцөг α — Сарнаас харахад Нар ба Дэлхийн хоорондох өнцөг (тэргэл сар 0°, хагас сар 90°, шинэ сар 180°). Гэрэлтсэн хэсэг <b>k = (1 + cos α)/2</b>.<br>Сарны харагдах одны хэмжээ (Allen): <b>m = −12.73 + 0.026·|α| + 4×10⁻⁹·α⁴ + 5·lg(d/384 400)</b>.<br>Гэрэлтүүлэг: <b>E = 10<sup>−0.4·(m + 14.18)</sup> лк</b>; m 1-ээр багасахад гэрэл 2.512 дахин өснө.<br>Гөлгөр (Ламбертын) бөмбөрцөг хагас фазад 1/π ≈ 32 % өгөх байсан; Сар ≈ 9 % л өгдөг.<br>Үнсэн гэрэл: Сарнаас харахад Дэлхий 3.7 дахин том, 3–4 дахин сайн ойлгогч тул «тэргэл Дэлхий» тэргэл сарнаас ≈ 50 дахин тод; Дэлхийн фаз Сарныхтай эсрэг.",
    safety: "Гэрэлтүүлгийг агаар мандлын гадна, Сар зенитэд байх нөхцөлөөр тооцсон (газар дээр агаар 15–30 %-ийг шингээнэ). «Урт өртөлт» горимд нарны гэрэлтэй хэсэг хэт цайрч харагдах нь зориудын — жинхэнэ гэрэл зураг дээр ч ийм. Фазын хууль нь дундаж (Сарны «тэнгис»-ийн байрлалаас өсөх, хорогдох үеийн ялгаа ≈ 10 %).",
    steps: ["Дэлхийгээс харахад Сарны фаз өдөр бүр хэрхэн өөрчлөгдөхийг ажигла; фотометрийн картыг унш.", "«Бүртгэх» товчоор хэд хэдэн фазад хэмжилт хий, эсвэл «Сарын турш хэмжих»-ийг ажиллуул.", "Графикт хэмжсэн цэгүүд гэрэлтсэн талбайн k муруйгаас хэр доогуур байгааг хар.", "Хавирган сарны үед өртөлтийг «урт» болгож харанхуй талын үнсэн гэрлийг ажигла.", "«Харах цэг»-ийг «Сарны зүгээс Дэлхий рүү» болгож Дэлхийн фаз Сарныхтай эсрэг байгааг шалга."],
    params: [{ k: "view", n: "Харах цэг", opts: [["earth", "Дэлхийгээс Сар руу (дагана)"], ["moon", "Сарны зүгээс Дэлхий рүү (дагана)"], ["space", "Тойрог замыг бүхэлд нь (чөлөөт)"]], v: "earth" },
      { k: "expo", n: "Камерын өртөлт", opts: [[1, "Энгийн"], [2000, "Урт ×2000 (үнсэн гэрэл)"]], v: 1 }, { k: "rate", n: "Цагийн хурд", opts: RATE([1, 3, 0.25, 0], "d"), v: 1 }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "auto", n: "Сарын турш хэмжих", icon: "play" }, { k: "next", n: "Дараагийн гол фаз руу", icon: "arrow" }],
    chart: { x: "Фазын өнцөг α, °", y: "Тэргэл сарын гэрэлтэлтийн %", type: "scatter", xr: [0, 180], yr: [0, 110], series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Гэрэлтсэн хэсэг k", c: "#94a3b8" }, { n: "Гөлгөр бөмбөрцөг (Ламберт)", c: "#60a5fa" }] },
    cols: ["Огноо", "Фаз", "α, °", "k, %", "m", "E, лк", "E / E тэргэл, %"],
    reset() {
      n = 0; auto = null; S.clock.jd = JD0; lastJd = JD0; vmode = X.p.view || "earth"; cardKey = ""; upd(); view(0, false); card(); X.act("auto", { n: "Сарын турш хэмжих" });
      X.plotSet(1, Array.from({ length: 37 }, (_, i) => [i * 5, +(((1 + Math.cos(i * 5 * D2R)) / 2) * 100).toFixed(1)])); X.plotSet(2, Array.from({ length: 37 }, (_, i) => [i * 5, +(lambert(i * 5 * D2R) * 100).toFixed(1)]));
    },
    onParam(k, v) { if (k === "view") { vmode = v; view(1.2, false); X.step(4); } else if (k === "rate") S.clock.rate = +v; else { upd(); if (+v > 1) X.step(3); } },
    onAction(k) {
      if (k === "rec") { record(); return; }
      if (k === "next") { let jd = S.clock.jd, q0 = Math.floor((elAt(jd) * R2D + 0.5) / 90), i = 0; while (i++ < 600) { jd += 0.02; if (Math.floor((elAt(jd) * R2D + 0.5) / 90) !== q0) break; } S.clock.jd = jd; upd(); view(0, true); card(); return; }
      if (auto) { auto = null; X.act("auto", { n: "Сарын турш хэмжих" }); return; }
      if (S.clock.rate < 3) { S.clock.rate = 3; X.setParam("rate", 3); }
      auto = { next: S.clock.jd, left: 20 }; X.act("auto", { n: "Автомат хэмжилтийг зогсоох" });
    },
    tick() {
      const jd = S.clock.jd; upd();
      if (auto && jd >= auto.next) { auto.next += 1.5; record(); if (--auto.left <= 0) { auto = null; X.act("auto", { n: "Сарын турш хэмжих" }); } }
      if (vmode !== "space" && jd !== lastJd) view(0, true);
      lastJd = jd; card();
    },
    read() { return [["Фаз", PHN(el * R2D)], ["Фазын өнцөг α", (alpha * R2D).toFixed(1), "°"], ["Гэрэлтсэн хэсэг k", (((1 + Math.cos(alpha)) / 2) * 100).toFixed(1), "%"], ["Одны хэмжээ m", mag.toFixed(2)], ["Гэрэлтүүлэг E", luxTxt(lux), "лк"], ["Сар хүртэлх зай", fmt.num(Math.round(dkm), 6), "км"]]; },
    busy: () => !!auto, snap: () => ({ n }), load() {},
  };
} };

/* ======================= m07 — Сарны синодын мөчлөг ======================= */
MODES.m07 = { title: "Сарны синодын мөчлөг", scene: { unit: 0, clock: { show: true, rate: 0 }, sky: { mw: 0.5 }, ambient: 0.03, fly: { base: 40 } }, make(S, X) {
  const T = S.T, K = tools(S), AE = 110, AM = 26, EE = 0.0167, EM = 0.0549, WE = 103 * D2R, NO = 180, NM = 120;
  S.star({ k: "sun", n: "Нар", r: 9, pos: [0, 0, 0], temp: 5772 }); const earth = S.planet("earth", { r: 4.6 }), moon = S.planet("moon", { r: 2.2, parent: earth });
  const eo = S.line(Array.from({ length: NO }, () => [0, 0, 0]), { color: "#7f9cc4", opacity: 0.7, closed: true }), mo = S.line(Array.from({ length: NM }, () => [0, 0, 0]), { color: "#9fb3c8", opacity: 0.7, closed: true });
  const sunL = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffd166", opacity: 0.85 }), starL = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7dd3fc", opacity: 0.9 }), ghost = S.line([[0, 0, 0], [1, 0, 0], [2, 0, 0]], { color: "#94a3b8", opacity: 0.7 });
  const e0 = new T.Vector3(), sEnd = new T.Vector3(), stEnd = new T.Vector3(), m0 = new T.Vector3(), dir0 = new T.Vector3(1, 0, 0), dm = new T.Vector3(1, 0, 0), z0 = new T.Vector3();
  S.mark(() => (starL.visible ? stEnd : null), "Алсын од руу", { color: "#7dd3fc" }); S.mark(() => (ghost.visible ? e0 : null), "Эхлэл: шинэ сар", { color: "#cbd5e1" }); S.mark(() => sEnd, "Нар–Дэлхийн шугам", { color: "#ffd166" });
  let t = 0, Mea = 0, Mmo = 0, LE = 0, lonM = 0, el = 0, rE = 1, rM = 1, Y = 365.256, P = 27.32, ecc = false, meas = null, Ssyn = 0, Ssid = 0, follow = false, n = 0, started = 0;
  const kep = (M, e) => { if (!e) return M; const E = SP.keplerE(M, e); rr = 1 - e * Math.cos(E); return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)); }; let rr = 1;
  const synF = () => (Y ? 1 / (1 / P - 1 / Y) : P);
  S.clock.text = () => "t = " + t.toFixed(1) + " хоног · " + PHN(el * R2D);
  function angles() { rr = 1; LE = WE + kep(Mea, ecc ? EE : 0); rE = rr; rr = 1; lonM = kep(Mmo, ecc ? EM : 0); rM = rr; el = (((lonM - LE - PI) % TAU) + TAU) % TAU; }
  function place() {
    earth.pos.set(Math.cos(LE) * AE * rE, 0, -Math.sin(LE) * AE * rE); dm.set(Math.cos(lonM), 0, -Math.sin(lonM)); moon.pos.copy(earth.pos).addScaledVector(dm, AM * rM); moon.spin(Math.atan2(dm.z, -dm.x)); earth.spin(t * 0.35);
    mo.position.copy(earth.pos); sEnd.copy(earth.pos).multiplyScalar(1 + (AM * 1.55) / earth.pos.length()); K.seg(sunL, z0, sEnd);
    if (starL.visible) { stEnd.copy(earth.pos).addScaledVector(dir0, AM * 1.75); K.seg(starL, earth.pos, stEnd); }
  }
  function orbits() { // тойрог замын шугамыг (дугуй эсвэл зууван) дахин байгуулна — зөвхөн параметр солигдоход
    const p = eo.geometry.attributes.position, e1 = ecc ? EE : 0; for (let i = 0; i < NO; i++) { const nu = (i / NO) * TAU, r = (AE * (1 - e1 * e1)) / (1 + e1 * Math.cos(nu)), l = WE + nu; p.setXYZ(i, Math.cos(l) * r, 0, -Math.sin(l) * r); } p.needsUpdate = true; eo.geometry.computeBoundingSphere();
    const q = mo.geometry.attributes.position, e2 = ecc ? EM : 0; for (let i = 0; i < NM; i++) { const nu = (i / NM) * TAU, r = (AM * (1 - e2 * e2)) / (1 + e2 * Math.cos(nu)); q.setXYZ(i, Math.cos(nu) * r, 0, -Math.sin(nu) * r); } q.needsUpdate = true; mo.geometry.computeBoundingSphere();
  }
  function curve() { const pts = []; for (let y = Math.max(70, P * 1.25); y <= 800; y += 10) pts.push([Math.round(y), +(1 / (1 / P - 1 / y)).toFixed(2)]); X.plotSet(1, pts); }
  function begin(t0) { meas.st = 1; meas.t0 = t0; meas.a1 = 0; meas.a2 = 0; meas.sid = 0; meas.le0 = LE; dir0.copy(dm); e0.copy(earth.pos); m0.copy(moon.pos); const g = ghost.geometry.attributes.position; g.setXYZ(0, 0, 0, 0); g.setXYZ(1, m0.x, m0.y, m0.z); g.setXYZ(2, e0.x, e0.y, e0.z); g.needsUpdate = true; ghost.geometry.computeBoundingSphere(); ghost.visible = starL.visible = true; started = t0; }
  function finish(syn) {
    Ssyn = syn; Ssid = meas.sid || P; meas = null; n++;
    X.row([Y ? Y : "∞", P.toFixed(2), ecc ? "зууван" : "дугуй", syn.toFixed(2), synF().toFixed(2), Y ? ((360 * syn) / Y).toFixed(1) : "0.0", (syn - Ssid).toFixed(2)]); if (Y) X.plot(0, Math.round(Y), +syn.toFixed(2));
    X.step(2); X.note("Синод сар " + syn.toFixed(2) + " хоног · одны сар " + Ssid.toFixed(2) + " хоног");
    if (n >= 2) X.step(3);
    if (n >= 3) { X.step(4); X.result("Сар оддын хувьд <b>P = 27.32 хоногт</b> нэг тойрно (одны сар). Гэвч энэ хооронд Дэлхий Нарыг тойрон ≈ 27° урагшилсан тул Нар–Дэлхийн шугам эргэчихсэн байна: Сар дахин Нартай нэг шугамд орохын тулд тэр өнцгийг нөхөж <b>2.2 хоног илүү</b> явна — <b>синод сар S = 29.53 хоног</b>. Хууль нь <b>1/S = 1/P − 1/Y</b>: жил богино байх тусам (Дэлхий хурдан тойрох тусам) синод сар уртасна; Дэлхий зогсвол S = P. Бодит зууван тойрог замд Дэлхий, Сар хоёулаа жигд бус хурдтай явдаг тул лунаци бүрийн урт 29.27–29.83 хоногийн хооронд хэлбэлзэнэ. Сарны фаз, билгийн тоолол, Цагаан сарын өдөр нь синод сараар тодорхойлогдоно."); }
  }
  function adv(h) {
    const pe = el, pl = lonM; t += h; if (Y) Mea += (TAU * h) / Y; Mmo += (TAU * h) / P; angles();
    if (!meas) return; const de = wrap(el - pe), dl = wrap(lonM - pl);
    if (meas.st === 0) { if (pe > 5 && el < 1.2 && de > 0) { place(); begin(t - (el / de) * h); meas.a1 = el; meas.a2 = (el / de) * dl; } return; }
    meas.a1 += de; meas.a2 += dl;
    if (!meas.sid && meas.a2 >= TAU) { meas.sid = t - (dl > 0 ? ((meas.a2 - TAU) / dl) * h : 0) - meas.t0; X.note("Сар оддын хувьд бүтэн тойрлоо (" + meas.sid.toFixed(2) + " хоног) — гэвч Нартай нэг шугамд хараахан ороогүй."); }
    if (meas.a1 >= TAU) finish(t - (de > 0 ? ((meas.a1 - TAU) / de) * h : 0) - meas.t0);
  }
  function view(sec, keep) { if (follow) S.view({ focus: "earth", pos: [0, 92, 34], target: [0, 0, 0] }, sec, keep); else S.frame({ center: [0, 0, 0], w: 300, h: 290, dir: [0, 0.9, 0.44] }, sec); }
  return {
    goal: "Сарны фаз яагаад <b>29.53 хоногт</b> (синод сар) давтагддаг атал Сар Дэлхийг <b>27.32 хоногт</b> (одны сар) тойрдог вэ? Жилийн урт ба Сарны одны үеийг өөрчилж, шинэ сараас шинэ сар хүртэлх хугацааг хэмжин <b>1/S = 1/P − 1/Y</b> хуулийг шалгана.",
    kit: ["Нар, Дэлхий, Сарны бүдүүвч загвар (дээрээс харсан; зай, хэмжээг багасгасан)", "Нар–Дэлхийн шугам (шар), алсын одны чиглэл (цэнхэр), хэмжилтийн эхлэлийн байрлал (саарал)", "Тохируулж болох жилийн урт Y ба Сарны одны үе P", "Секунд хэмжигч: шинэ сар → шинэ сар, од → од"],
    theory: "<b>Одны сар</b> P — Сар оддын хувьд 360° тойрох хугацаа: 27.3217 хоног.<br><b>Синод сар</b> S — ижил фаз (жишээ нь шинэ сар) давтагдах хугацаа: дунджаар 29.5306 хоног.<br>Сарны өнцөг хурд 360°/P, Нар–Дэлхийн шугамынх 360°/Y. Харьцангуй өнцөг хурд: 360°/S = 360°/P − 360°/Y → <b>S = P·Y/(Y − P)</b>.<br>Нэг синод сарын дотор Сар 360° + 360°·S/Y ≈ 389° эргэнэ.<br>Жилд 365.256/29.5306 = 12.37 синод сар багтана — билгийн тооллын жил (12 сар = 354 хоног) нарны жилээс 11 хоногоор богино тул илүү сар нэмдэг.",
    safety: "Бүдүүвч загвар: Сарны тойрог замыг Дэлхийн тойрог замтай харьцуулахад ≈ 90 дахин томруулж, биесийг томоор зурсан; өнцөг, хугацаа бодит. Дэлхийн өөрийн эргэлтийг удаашруулсан. «Зууван тойрог зам» горимд перигейн шилжилт, Нарны түлхэлтийг тооцоогүй.",
    steps: ["Шар шугам (Нар–Дэлхий) ба Сарны байрлалыг ажигла: Сар шар шугам дээр Нарны талд ирэхэд шинэ сар болно.", "«Синод сарыг хэмжих» дар: саарал шугам эхлэлийг, цэнхэр шугам тухайн үеийн одны чиглэлийг тэмдэглэнэ.", "Сар цэнхэр шугамд эргэж ирэх (одны сар), дараа нь шар шугамд хүрэх (синод сар) хугацааг хар.", "Жилийн уртыг өөрчилж (88, 225, 687 хоног, зогссон Дэлхий) давт — графикийг томьёоны муруйтай тулга.", "«Зууван тойрог зам»-ыг асааж хэд хэдэн дараалсан лунацийг хэмжиж урт нь хэлбэлзэхийг ажигла."],
    params: [{ k: "Y", n: "Жилийн урт Y", opts: [[365.256, "365.26 хоног (Дэлхий)"], [687, "687 хоног (Ангарагийн жил шиг)"], [225, "225 хоног (Сугарын жил шиг)"], [88, "88 хоног (Будын жил шиг)"], [0, "Дэлхий зогссон (Y → ∞)"]], v: 365.256 },
      { k: "P", n: "Сарны одны үе P", u: "хоног", min: 10, max: 60, step: 0.02, v: 27.32 }, { k: "ecc", n: "Зууван тойрог зам (бодит)", bool: true, v: false }, { k: "rate", n: "Цагийн хурд", opts: RATE([3, 6, 1, 0.25, 0], "d"), v: 3 }],
    actions: [{ k: "meas", n: "Синод сарыг хэмжих", pri: true, icon: "timer" }, { k: "follow", n: "Дэлхийг дагаж харах", icon: "eye" }],
    chart: { x: "Жилийн урт Y, хоног", y: "Синод сар S, хоног", type: "scatter", xr: [0, 800], series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "S = P·Y/(Y − P)", c: "#94a3b8" }] },
    cols: ["Y, хоног", "P, хоног", "Тойрог зам", "S хэмжсэн", "S томьёогоор", "Нэмэлт өнцөг, °", "S − P, хоног"],
    reset() { t = 0; Mea = 0.6; Mmo = 2.4; n = 0; meas = null; Ssyn = Ssid = 0; follow = false; ghost.visible = starL.visible = false; Y = +X.p.Y; P = +X.p.P; ecc = !!X.p.ecc; orbits(); angles(); place(); curve(); view(0, false); X.act("follow", { n: "Дэлхийг дагаж харах" }); },
    onParam(k, v) { if (k === "rate") return; meas = null; ghost.visible = starL.visible = false; Y = +X.p.Y; P = +X.p.P; ecc = !!X.p.ecc; if (k === "ecc") orbits(); if (k === "P") curve(); angles(); place(); X.step(0); },
    onAction(k) {
      if (k === "follow") { follow = !follow; X.act("follow", { n: follow ? "Бүх системийг харах" : "Дэлхийг дагаж харах" }); view(1.2, false); return; }
      if (!(+X.p.rate >= 6)) X.setParam("rate", 6);
      meas = { st: 0, t0: 0, a1: 0, a2: 0, sid: 0 }; ghost.visible = starL.visible = false;
      if (!ecc) { Mmo = LE + PI; angles(); place(); begin(t); X.note("Шинэ сараас эхэллээ — дараагийн шинэ сар хүртэл хэмжинэ."); } else X.note("Дараагийн шинэ сарыг хүлээж байна…");
      X.step(1);
    },
    tick(dt) {
      const r = +X.p.rate || 0; if (r > 0) { const dd = dt * r, k = clamp(Math.ceil(dd / 0.05), 1, 60); for (let i = 0; i < k; i++) adv(dd / k); }
      place(); if (follow && r > 0) view(0, true);
    },
    read() { const turn = meas && meas.st ? meas : null; return [["Фаз", PHN(el * R2D)], ["Элонгаци", (el * R2D).toFixed(1), "°"], ["Сар оддын хувьд эргэсэн", turn ? (turn.a2 * R2D).toFixed(0) : "—", "°"], ["Нар–Дэлхийн шугам эргэсэн", turn ? ((turn.a2 - turn.a1) * R2D).toFixed(1) : "—", "°"], ["Синод сар S", Ssyn ? Ssyn.toFixed(2) + " хоног" : meas ? (meas.st ? "хэмжиж байна… " + Math.round(clamp(meas.a1 / TAU, 0, 1) * 100) + " %" : "шинэ сарыг хүлээж байна") : "—"], ["Одны сар P", Ssid ? Ssid.toFixed(2) + " хоног" : "—"]]; },
    busy: () => !!meas, snap: () => ({ n }), load() {},
  };
} };

/* ======================= m08 — Сарны алс болон ойр талын ялгаа ======================= */
// [нэр, өргөрөг°, уртраг° (зүүн +)] — IAU Gazetteer of Planetary Nomenclature
const FEAT = [["Борооны тэнгис", 33, -16], ["Амгалангийн тэнгис", 8.5, 31.4], ["Шуурганы далай", 18, -57], ["Тихо", -43.3, -11.4], ["Коперник", 9.6, -20.1], ["Хямралын тэнгис", 17, 59.1],
  ["Москвагийн тэнгис", 27.3, 147.9], ["Циолковский", -20.4, 129.1], ["Королёв", -4, -157.4], ["Өмнөд туйл — Эйткений сав", -53, -169], ["Герцшпрунг", 1.4, -128.7], ["Аполлон", -36.1, -151.8]];
const HEMI = { near: ["Ойр тал", 0, "#38bdf8"], far: ["Алс тал", 180, "#f59e0b"], east: ["Зүүн хагас", 90, "#a78bfa"], west: ["Баруун хагас", -90, "#34d399"] };
MODES.m08 = { title: "Сарны алс болон ойр талын ялгаа", scene: { unit: 1e6, clock: { jd: SP.jdOf(2026, 1, 1), rate: 1, show: true }, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, K = tools(S), JD0 = SP.jdOf(2026, 1, 1), IW = 720, IH = 360, CAP = 400, HK = Object.keys(HEMI), LMAX = 70 * D2R;
  const moon = S.planet("moon", { r: RM, pole: [0, 1, 0] }), earth = S.planet("earth", { r: RE, pos: [384.4, 0, 0] }), sun = S.star({ k: "sun", n: "Нар", r: RS, pos: [AU6, 0, 0], temp: 5772 });
  let lumA = null, topoA = null, meanL = 1, meanH = 0;
  function grab(tx) { try { const cv = document.createElement("canvas"); cv.width = IW; cv.height = IH; const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(tx.image, 0, 0, IW, IH); return cx.getImageData(0, 0, IW, IH).data; } catch { return null; } }
  const wmean = (a) => { let s = 0, w = 0; for (let y = 0; y < IH; y++) { const la = (0.5 - (y + 0.5) / IH) * PI; if (Math.abs(la) > LMAX) continue; const cw = Math.cos(la); for (let x = 0; x < IW; x++) { s += a[y * IW + x] * cw; w += cw; } } return s / w; };
  S.tex("moon", { onLoad: (tx) => { const d = grab(tx); if (!d) return; const a = new Float32Array(IW * IH); for (let i = 0; i < a.length; i++) a[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255; meanL = wmean(a); lumA = a; } });
  S.tex("moon_topo", { srgb: false, onLoad: (tx) => { const d = grab(tx); if (!d) return; const a = new Float32Array(IW * IH); for (let i = 0; i < a.length; i++) a[i] = (d[i * 4] / 255) * 19.87 - 9.12; meanH = wmean(a); topoA = a; } }); // LOLA: −9.12 … +10.75 км
  const pos = new Float32Array(CAP * 4 * 3), colr = new Float32Array(CAP * 4 * 3), pgeo = new T.BufferGeometry(); pgeo.setAttribute("position", new T.BufferAttribute(pos, 3)); pgeo.setAttribute("color", new T.BufferAttribute(colr, 3));
  const pts = new T.Points(pgeo, new T.PointsMaterial({ size: S.lo ? 4 : 5, sizeAttenuation: false, vertexColors: true })); pts.frustumCulled = false; moon.mesh.add(pts);
  S.circle(RM * 1.004, { normal: [1, 0, 0], color: "#f472b6", opacity: 0.6, n: 160 }); S.line([[RM * 1.02, 0, 0], [RM * 2.3, 0, 0]], { color: "#7dd3fc", opacity: 0.7 });
  const pE = new T.Vector3(RM * 2.35, RM * 0.4, 0), pB = new T.Vector3(0, RM * 1.03, 0), tv = new T.Vector3(); S.mark(() => K.front(pE, moon), "Дэлхий рүү", { color: "#7dd3fc" }); S.mark(() => pB, "Ойр ба алс талын зааг", { color: "#f9a8d4" });
  const marks = FEAT.map((f) => { const p = K.P(f[1] * D2R, f[2] * D2R, new T.Vector3(), RM * 1.004); S.target({ k: "f" + f[1] + "_" + f[2], n: f[0], pos: K.P(f[1] * D2R, f[2] * D2R, new T.Vector3(), RM), r: 0.25 }); return S.mark(() => K.front(p, moon), f[0], { color: "#fde68a" }); });
  const stat = {}, rnd = SP.rng(1608); let sa = 0, lastRow = null;
  S.nav.distFmt = () => fmt.dist(Math.max(0, tv.copy(S.V.camera.position).sub(S.root.position).sub(moon.pos).length() - RM) * 1e6, 3);
  const day = () => (((S.clock.jd - JD0 + 12) % SYN) + SYN) % SYN;
  S.clock.text = () => "Сарны хоногийн " + day().toFixed(1) + "-р өдөр (29.5-аас) · ойр тал " + Math.round(((1 + Math.cos(sa)) / 2) * 100) + " % гэрэлтэй";
  function upd() { sa = (day() / SYN) * TAU + PI; sun.pos.set(Math.cos(sa), 0.027, -Math.sin(sa)).multiplyScalar(AU6); earth.spin((S.clock.jd - JD0) * 0.6); }
  function view(h, sec) { const lo = HEMI[h][1] * D2R; tv.set(Math.cos(lo), 0.16, -Math.sin(lo)).multiplyScalar(RM * 3.8); S.view({ focus: "moon", pos: [tv.x, tv.y, tv.z], target: [0, 0, 0] }, sec); }
  function bars() { const b = []; for (const h of HK) if (stat[h] && stat[h].n) b.push([HEMI[h][0], +((stat[h].mare / stat[h].n) * 100).toFixed(1), HEMI[h][2]]); X.bars(b); }
  function sampleHemi() {
    if (!lumA) { X.note("Сарны зураг ачаалагдаж байна — түр хүлээгээд дахин дар."); return; }
    const h = HEMI[X.p.hemi] ? X.p.hemi : "near", lo0 = HEMI[h][1] * D2R, N = clamp(Math.round(+X.p.N) || 100, 10, CAP), thr = (+X.p.thr / 100) * meanL, off = HK.indexOf(h) * CAP;
    let i = 0, mare = 0, sL = 0, sH = 0, guard = 0;
    for (let j = 0; j < CAP; j++) { pos[(off + j) * 3] = pos[(off + j) * 3 + 1] = pos[(off + j) * 3 + 2] = 0; }
    while (i < N && guard++ < 20000) {
      const la = Math.asin(2 * rnd() - 1), lo = rnd() * TAU - PI; if (Math.abs(la) > LMAX || Math.cos(lo - lo0) < 0) continue;
      const px = Math.min(IW - 1, Math.floor((lo / TAU + 0.5) * IW)), py = Math.min(IH - 1, Math.floor((0.5 - la / PI) * IH)), lu = lumA[py * IW + px], isM = lu < thr, o = (off + i) * 3;
      if (isM) mare++; sL += lu; sH += topoA ? topoA[py * IW + px] : 0;
      pos[o] = Math.cos(la) * Math.cos(lo) * 1.006; pos[o + 1] = Math.sin(la) * 1.006; pos[o + 2] = -Math.cos(la) * Math.sin(lo) * 1.006;
      if (isM) { colr[o] = 0.15; colr[o + 1] = 0.85; colr[o + 2] = 1; } else { colr[o] = 1; colr[o + 1] = 0.62; colr[o + 2] = 0.12; }
      i++;
    }
    pgeo.attributes.position.needsUpdate = true; pgeo.attributes.color.needsUpdate = true;
    const p = mare / N, st = stat[h] || (stat[h] = { n: 0, mare: 0, sL: 0, sH: 0 }); st.n += N; st.mare += mare; st.sL += sL; st.sH += sH;
    lastRow = { h, p, alb: sL / N / meanL, hgt: topoA ? sH / N - meanH : null };
    X.row([HEMI[h][0], N, +(p * 100).toFixed(1), "±" + (Math.sqrt((p * (1 - p)) / N) * 100).toFixed(1), lastRow.alb.toFixed(2), lastRow.hgt == null ? "—" : (lastRow.hgt >= 0 ? "+" : "") + lastRow.hgt.toFixed(2)]); bars(); X.step(1);
    if (stat.near && stat.far) X.step(2);
    if (stat.near && stat.far && stat.near.n >= 100 && stat.far.n >= 100) {
      const pn = (stat.near.mare / stat.near.n) * 100, pf = (stat.far.mare / stat.far.n) * 100, dh = topoA ? stat.far.sH / stat.far.n - stat.near.sH / stat.near.n : null; X.step(4);
      X.result("Түүврийн хэмжилтээр харанхуй базальтан <b>«тэнгис» ойр талын ≈ " + pn.toFixed(0) + " %</b>-ийг эзэлж байхад <b>алс талд ердөө ≈ " + pf.toFixed(0) + " %</b> (лавлах утга: 31 % ба 2 %)" + (dh != null ? "; алс тал дунджаар " + Math.abs(dh).toFixed(1) + " км " + (dh >= 0 ? "өндөр" : "нам") : "") + ". Шалтгаан нь царцдасын зузаан: ойр талд ≈ 30–40 км, алс талд ≈ 50–60 км тул 3–4 тэрбум жилийн өмнө том цохилтын савыг лаав зөвхөн ойр талд дүүргэж чадсан. Сар <b>түрлэгээр түгжигдсэн</b> (эргэх үе = тойрох үе) учраас Дэлхий рүү үргэлж нэг талаараа харна; алс талыг анх 1959 онд «Луна-3» зурагласан. Алс тал нь «харанхуй тал» биш — шинэ сарны үед тэр тал бүтэн гэрэлтэй байдаг.");
    }
  }
  return {
    goal: "Сар Дэлхий рүү үргэлж <b>нэг талаараа</b> хардаг. Хоёр тал нь гайхалтай ялгаатай: LRO хөлгийн бодит зураг, өндрийн зураг дээр <b>санамсаргүй түүвэр</b> авч, харанхуй «тэнгис»-ийн эзлэх талбай, дундаж гэрэлтэлт, дундаж өндрийг ойр ба алс талд харьцуулна.",
    kit: ["Сарны бодит зураг (LRO LROC WAC) ба өндрийн зураг (LOLA), 1 нэгж = 1000 км", "Санамсаргүй цэгийн түүвэрлэгч: цэг бүрд гэрэлтэлт ба өндрийг уншина", "Ангилагч: гэрэлтэлт босгоос доош бол «тэнгис» (цэнхэр цэг), эс бөгөөс «өндөрлөг» (улбар шар цэг)", "Ойр/алс талын зааг (ягаан тойрог), Дэлхийн чиглэл, гол тогтцын нэрс"],
    theory: "<b>Түрлэгийн түгжээ</b>: Сарны тэнхлэгээ эргэх үе = Дэлхийг тойрох үе = 27.32 хоног. Либрацийн ачаар Дэлхийгээс гадаргын 59 % харагдана.<br><b>Тэнгис</b> (mare) — 3.1–3.9 тэрбум жилийн настай базальт лаавын тал, альбедо ≈ 0.07; <b>өндөрлөг</b> — анортозит царцдас, альбедо ≈ 0.11–0.18.<br>Түүврийн арга: N санамсаргүй цэгийн m нь тэнгист оногдвол талбайн хувь p = m/N, стандарт алдаа <b>σ = √(p·(1 − p)/N)</b> — N-ийг 4 дахин өсгөвөл алдаа 2 дахин буурна.<br>Царцдасын зузаан (GRAIL): ойр тал ≈ 30–40 км, алс тал ≈ 50–60 км; массын төв дүрсийн төвөөс Дэлхий рүү ≈ 2 км шилжсэн.<br>Алс талд Нарны аймгийн хамгийн том савуудын нэг — Өмнөд туйл–Эйткен (⌀ 2 500 км, гүн 8 км) оршино.",
    safety: "Түүврийг өргөрөг ±70° дотор авна (туйлын зураг сүүдэртэй тул гэрэлтэлтээр ангилах боломжгүй). Ангилал зөвхөн гэрэлтэлтээр хийгдэх тул харанхуй тогооны ёроол, сүүдэр «тэнгис» гэж андуурагдаж болно — босгыг өөрчилж нөлөөг нь шалга. Өндрийг 8 битийн зургаас сэргээсэн тул ±0.1 км нарийвчлалтай, дундаж түвшнээс тооцсон.",
    steps: ["Ойр ба алс талыг ээлжлэн харж нүдээр харьцуул; цаг явахад хоёр тал хоёулаа өдөр, шөнөтэй болохыг ажигла.", "Хагас бөмбөрцгөө сонгоод «Түүвэр авах» дар: цэнхэр цэг — тэнгис, улбар шар — өндөрлөг.", "Ойр, алс тал хоёуланд түүвэр авч тэнгисийн хувь, дундаж өндрийг харьцуул.", "Түүврийн хэмжээг 400 болгож давт — «±» алдаа хэрхэн багасахыг хар; босгыг өөрчилж үр дүн хэр мэдрэг болохыг шалга.", "Зүүн, баруун хагасыг хяналтын түүвэр болгон хэмжиж дүгнэлтээ бич."],
    params: [{ k: "hemi", n: "Хагас бөмбөрцөг", opts: HK.map((h) => [h, HEMI[h][0] + (h === "near" ? " (Дэлхий рүү харсан)" : h === "far" ? " (Дэлхийгээс харагдахгүй)" : "")]), v: "near" }, { k: "N", n: "Түүврийн хэмжээ", opts: [[100, "100 цэг"], [200, "200 цэг"], [400, "400 цэг"], [50, "50 цэг"]], v: 100 },
      { k: "thr", n: "«Тэнгис»-ийн босго (дундаж гэрэлтэлтийн %)", u: "%", min: 50, max: 95, step: 1, v: 75 }, { k: "rate", n: "Цагийн хурд", opts: RATE([1, 3, 0.25, 0], "d"), v: 1 }, { k: "lbl", n: "Нэрс", bool: true, v: true }],
    actions: [{ k: "samp", n: "Түүвэр авах", pri: true, icon: "plus" }, { k: "near", n: "Ойр талыг харах", icon: "eye" }, { k: "far", n: "Алс талыг харах", icon: "eye" }],
    chart: { x: "Хагас бөмбөрцөг", y: "Тэнгисийн эзлэх талбай, %", type: "bar", series: [] },
    cols: ["Хагас", "N", "Тэнгис, %", "Алдаа σ, %", "Гэрэлтэлт (дундажтай харьц.)", "Өндөр, км"],
    reset() { for (const h of HK) delete stat[h]; lastRow = null; pos.fill(0); pgeo.attributes.position.needsUpdate = true; S.clock.jd = JD0; upd(); view("near", 0); X.bars([]); },
    onParam(k, v) { if (k === "hemi") { if (HEMI[v]) view(v, 1.2); X.step(0); } else if (k === "rate") S.clock.rate = +v; else if (k === "lbl") for (const m of marks) m.show(!!v); else if (k === "N") X.step(3); },
    onAction(k) { if (k === "samp") sampleHemi(); else view(k === "far" ? "far" : "near", 1.3); },
    tick() { upd(); },
    read() { const f = (1 + Math.cos(sa)) / 2; return [["Ойр талын гэрэлтсэн хэсэг", (f * 100).toFixed(0), "%"], ["Алс талын гэрэлтсэн хэсэг", ((1 - f) * 100).toFixed(0), "%"], ["Дэлхийгээс харагдах фаз", PHN((((sa - PI) * R2D) % 360 + 360) % 360)], ["Сүүлчийн түүвэр: тэнгис", lastRow ? (lastRow.p * 100).toFixed(1) : "—", "%"], ["Сүүлчийн түүвэр: гэрэлтэлт", lastRow ? lastRow.alb.toFixed(2) : "—"], ["Сүүлчийн түүвэр: өндөр", lastRow && lastRow.hgt != null ? lastRow.hgt.toFixed(2) : "—", "км"]]; },
    busy: () => false, snap: () => ({ n: X.rows ? X.rows.length : 0 }), load() {},
  };
} };

L.sim("emx", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
