/* surgalt.mn — сансар судлалын хөдөлгүүр «ahx»: «Сансар судлалын түүх ба ирээдүй» салбарын 9–15-р лаборатори (spacehist-9 … spacehist-15).
   Kit: lab-sim-spk.js (window.SGSpace). Техникийн загварууд S.hw-ийн эд ангиар угсрагдсан.
     m01 — «Аполло-11»: Дэлхий–Сарны бодит геометр дээрх бүтэн нислэг (TLI, LOI, буулт, хөөрөлт, TEI), Δv ба массын төсөв
     m02 — сансрын станцууд («Салют-1» → «Скайлэб» → «Мир» → ОУСС → «Тяньгун») бодит хэмжээгээр; сүүдрийн хугацаа, эрчим хүчний баланс
     m03 — Сарны өмнөд туйлын бааз: жилийн гэрэлтүүлэг, мөнхийн сүүдэр, Дэлхий ба Gateway-тэй холбогдох боломж
     m04 — Ангарагийн суурингийн концепц: нар/цөмийн эрчим хүч, шороон шуурга, Сабатьегийн түлш, хүлэмж, холбооны саатал
     m05 — сансрын аялал: суборбитал нислэгийн профиль (апогей, жингүйдэл, g ачаалал), эргэдэг зочид буудал
     m06 — астероидын судалгаа: бичил таталцалд тойрох, массыг жигнэх, нягт → сүвэрхэг чанар, TAG дээж авалт
     m07 — сансрын нөөцийн концепц: Δv-ийн зураглал, ус → түлшний нөхөн төлөлт (пуужингийн тэгшитгэл)
   Тоон өгөгдлийн эх сурвалжийг горим бүрийн өмнөх тайлбарт бичсэн; ой санамжаас авсан, баталгаажуулаагүй утгыг «ойролцоо» гэж тэмдэглэв. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const G0 = 9.80665, PI = Math.PI;
const MODES = {};

/* ======================= нийтлэг туслахууд ======================= */
const put = (par, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx, ry, rz); par.add(m); return m; };
const info = (m, n, d) => { m.userData.pick = true; m.userData.info = [n, d]; return m; };
const flag = (m) => { m.userData.noBounds = m.userData.noPick = m.userData.noShadow = true; return m; };
const row2 = (a, b) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>";
const wrap = (a) => ((a % TAU) + TAU) % TAU;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const P3 = (out, lat, lon, r = 1) => out.set(Math.cos(lat) * Math.cos(lon) * r, Math.sin(lat) * r, -Math.cos(lat) * Math.sin(lon) * r);   // өргөрөг, зүүн уртраг (рад) → биетийн координат
const hms = (s) => { s = Math.max(0, s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h + " ц " + (m < 10 ? "0" : "") + m + " мин"; };
// эд анги дээр дарахад тайлбарын карт (userData.info = [нэр, тайлбар])
function pickInfo(S, after) {
  S.V.pick((ob) => { let q = ob; while (q && !q.userData.info) q = q.parent; if (!q) return; try { S.V.highlight(q); } catch {}
    S.card("<h5>" + esc(q.userData.info[0]) + "</h5><small>" + q.userData.info[1] + "</small>"); after?.(q); });
}
const findSun = (S) => { let dl = null; S.V.scene.traverse((o) => { if (o.isDirectionalLight && !dl) dl = o; }); return dl; };
// техникийн үзэгдлийн нарны гэрлийн чиглэлийг өөрчилнө → set(x, y, z)
function hwSunDir(S) {
  const T = S.T, d = new T.Vector3().copy(S.sun.fixed), dl = findSun(S);
  const fix = () => { if (!dl) return; const len = Math.max(10, dl.position.distanceTo(dl.target.position)); dl.position.copy(dl.target.position).addScaledVector(d, len); };
  S.onRender(fix); S.anim(fix);
  return { dl, d, set(x, y, z) { d.set(x, y, z).normalize(); S.sun.fixed.copy(d); fix(); } };
}
function hwSun(S, D = 3600, k = 1) { const d = S.sun.fixed; return S.star({ k: "sun", n: "Нар", r: D * 0.00465 * k, pos: [d.x * D, d.y * D, d.z * D], light: false, nav: false, pick: false, gain: 2.0, spots: 0, corona: { size: 7, k: 0.4, rays: 0.5 } }); }
// газар + тэнгэрийн бөмбөгөр (lab-sim-sfl.js-ийн groundSky-тай ижил зарчим)
function groundSky(S, o = {}) {
  const T = S.T, R = S.V.root, RR = o.R || 4000, GL = SP.GLSL, g = new T.Group(); R.add(g);
  const sg = new T.SphereGeometry(RR, 32, 20), p = sg.attributes.position, cs = [], c1 = new T.Color(o.hor || "#b4cdea"), c2 = new T.Color(o.top || "#2c68b8"), c = new T.Color();
  for (let i = 0; i < p.count; i++) { const yy = clamp(p.getY(i) / RR, -0.15, 1); c.copy(c1).lerp(c2, Math.pow(Math.max(0, yy), 0.5)); cs.push(c.r, c.g, c.b); }
  sg.setAttribute("color", new T.Float32BufferAttribute(cs, 3));
  const dome = flag(new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, transparent: true, depthWrite: false }))); dome.renderOrder = -500; R.add(dome);
  const u = { uC1: { value: new T.Color(o.g1 || "#8a7a5c") }, uC2: { value: new T.Color(o.g2 || "#5f7340") }, uFog: { value: c1.clone() }, uL: { value: o.light ?? 1 }, uR: { value: RR * 0.98 }, uK: { value: o.k || 1 }, uF: { value: o.fog ?? RR * 0.8 } };
  const gm = new T.ShaderMaterial({ uniforms: u, defines: { OCT: S.lo ? 3 : 5 }, transparent: true,
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uFog; uniform float uL; uniform float uR; uniform float uK; uniform float uF; varying vec3 vW; varying vec3 vP;\n" + GL.NOISE +
      "void main(){ vec2 p = vW.xy; float d = length(vP); float rr = length(p) / uR; float n = fbm(vec3(p * 0.0011 * uK, 1.0)); float n2 = fbm(vec3(p * 0.021 * uK, 5.0)); float n3 = vnoise(vec3(p * 1.7, 9.0)); float n4 = fbm(vec3(p * 0.00006 * uK, 3.0));\n" +
      "  vec3 c = mix(uC1, uC2, smoothstep(0.3, 0.7, n * 0.6 + n4 * 0.5)) * (0.72 + 0.56 * n2) * (0.88 + 0.24 * n3 * smoothstep(80.0, 6.0, d)); c *= uL; float fog = max(smoothstep(uF * 0.04, uF, d), smoothstep(0.3, 0.95, rr)); c = mix(c, uFog, fog * 0.92);\n" +
      "  gl_FragColor = vec4(c, 1.0 - smoothstep(0.9, 1.0, rr));" + GL.END + "}" });
  const gd = flag(new T.Mesh(new T.CircleGeometry(RR * 0.98, 96), gm)); gd.rotation.x = -Math.PI / 2; gd.position.y = o.y ?? -0.05; gd.renderOrder = -400; g.add(gd);
  return { g, dome, ground: gd, u, hor: c1.clone(), c1, c2 };
}
// техникийн материалыг сансрын (hardware биш) үзэгдэлд тохируулна: металл чанарыг бууруулна
function spaceMat(g) { g.traverse((o) => { if (!o.material || o.material.isShaderMaterial) return; const f = (m) => { const c = m.clone(); if ("metalness" in c) { c.metalness = Math.min(c.metalness, 0.25); c.roughness = Math.max(c.roughness, 0.55); } if (c.emissive && c.color) c.emissive.copy(c.color).multiplyScalar(0.05); return c; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); o.userData.pick = false; o.userData.noPick = true; }); return g; }
function strut(S, a, b, r, mat) { const T = S.T, d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), m = S.hw.cyl(r, len, mat, { seg: 8 }); m.position.set(a[0], a[1], a[2]); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; }
function arc(S, r, hgt, mat, th0, thLen, r2) { const T = S.T, g = new T.CylinderGeometry(r2 ?? r, r, hgt, 40, 1, true, th0, thLen); g.translate(0, hgt / 2, 0); const m = new T.Mesh(g, mat.clone()); m.material.side = T.DoubleSide; return m; }
function torus(S, r, t, mat, arcLen) { return new S.T.Mesh(new S.T.TorusGeometry(r, t, 12, 64, arcLen || TAU), mat); }
// биетийн (lat, lon) цэг dir чиглэлд хамгийн ойр байх эргэлтийн өнцөг
function spinTo(S, b, lat, lon, dir) { const l = new S.T.Vector3(dir[0], dir[1], dir[2]).normalize().applyQuaternion(b.tiltG.quaternion.clone().invert()); return Math.atan2(-l.z, l.x) - lon; }
/* «Тэмдэг» загвар: жижиг зангуу биет (навигац, шошго) + камерын зайнаас хамаарч томордог техникийн загвар.
   model — метрээр, +Y тэнхлэг нь хошуу. o: {len (м), k (урт / камерын зай), min (нэгж), max: () => нэгж}. → {pv (чиглүүлэх бүлэг), s, set(len)} */
function icon(S, b, model, o) {
  const T = S.T, pv = new T.Group(); pv.add(model); b.g.add(pv); b.mesh.visible = false;
  const st = { pv, len: o.len, k: o.k ?? 0.065, min: o.min, max: o.max || null, s: 1, x: 1 };
  S.onRender(() => { if (!b.visible) return; const mx = st.max ? Math.max(st.min, st.max()) : Infinity, want = clamp(st.k * (b.dist || 1), st.min, mx); st.s = want / st.len; pv.scale.setScalar(st.s); });
  pv.scale.setScalar(o.min / o.len); return st;
}
// камераас харагдах талд байгаа гадаргын цэг эсэх
function frontOf(S) { const cw = new S.T.Vector3(), ft = new S.T.Vector3(); return (p, b) => { cw.copy(S.V.camera.position).sub(S.root.position).sub(b.pos); ft.copy(p).sub(b.pos); return ft.dot(cw) > b.r * b.r * 0.98; }; }
// утасны нарийн дэлгэцэд мэдээллийн картыг товчилно (эхний 3 мөр, жижиг тайлбаргүй) — 3D талбайг халхлахгүйн тулд
function phoneCard(S) { const c0 = S.card; S.card = (html) => { if (html && (S.V.dom.clientWidth || 900) < 560 && html.indexOf("<table>") >= 0) { let i = 0; html = html.replace(/<small>[\s\S]*?<\/small>/g, "").replace(/<tr>[\s\S]*?<\/tr>/g, (m) => (i++ < 3 ? m : "")); } return c0(html); }; }
const lsq = (pts) => { const n = pts.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (n < 2 || Math.abs(d) < 1e-12) return null; const k = (n * sxy - sx * sy) / d; return { k, b: (sy - k * sx) / n }; };

/* ======================= m01 — Аполло хөтөлбөр ======================= */
/* Эх сурвалж: NASA «Apollo by the Numbers» (SP-2000-4029), Apollo 11 Mission Report (MSC-00171), Saturn V Flight Manual (AS-506).
   Буусан цэгийн координат — NASA NSSDC / LRO LROC-ийн тодорхойлолт (селенографийн өргөрөг, зүүн уртраг).
   Масс (т): S-IC 2 160 түлш / 130 хуурай; S-II 456.1 / 40.1; S-IVB 109.5 / 13.5 (+ багажийн цагираг 2.0); SLA 1.8; LES 4.0; CSM 28.8; LM 15.1.
   Ойролцоо (ой санамжаас): S-IVB-ийн эхний асаалтын түлш 30.8 т; LM-ийн буух шатны ашиглах түлш 8.0 т; буулт, хөөрөлтийн таталцлын алдагдал (300 ба 170 м/с);
   CM-ийн буух үеийн масс 4.93 т. Загвар: Дэлхий хөдөлгөөнгүй, Сар дугуй тойрог замтай хавтгай хязгаарлагдмал гурван биеийн бодлого (RK4). */
const APOLLO_SITES = [
  { k: "a11", n: "Аполло-11 · Амгалангийн тэнгис (1969.07.20)", s: "Аполло-11", lat: 0.67416, lon: 23.47314 },
  { k: "a12", n: "Аполло-12 · Шуурганы далай (1969.11.19)", s: "Аполло-12", lat: -3.0128, lon: -23.4219 },
  { k: "a13", n: "Аполло-13 · буулгүй, чөлөөт буцалт (1970.04)", s: "Аполло-13", lat: -3.64589, lon: -17.47194, free: true },
  { k: "a14", n: "Аполло-14 · Фра Мауро (1971.02.05)", s: "Аполло-14", lat: -3.64589, lon: -17.47194 },
  { k: "a15", n: "Аполло-15 · Хэдли–Апеннин (1971.07.30)", s: "Аполло-15", lat: 26.13239, lon: 3.6333 },
  { k: "a16", n: "Аполло-16 · Декартын өндөрлөг (1972.04.21)", s: "Аполло-16", lat: -8.9734, lon: 15.5011 },
  { k: "a17", n: "Аполло-17 · Таурус–Литтров (1972.12.11)", s: "Аполло-17", lat: 20.1911, lon: 30.7723 },
];
// «Аполло»-гийн удирдлага-үйлчилгээний модуль (CSM): эх нь SM-ийн суурь, +Y хошуу. Өндөр ≈ 7.6 м (хошуугүй)
function buildCSM(S) {
  const T = S.T, h = S.hw, g = new T.Group(), sm = new T.Group(), cm = new T.Group(); g.add(sm, cm);
  put(sm, h.cyl(1.95, 3.9, h.M.silver, { seg: 32 })); put(sm, h.cyl(1.97, 0.25, h.M.alu, { seg: 32 }), 0, 3.65, 0); put(sm, h.cyl(1.2, 0.5, h.M.dark, { r2: 1.9, seg: 24 }), 0, -0.5, 0);
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + 0.2; put(sm, h.box(0.9, 2.2, 0.04, h.M.white), Math.cos(a) * 1.97, 0.5, Math.sin(a) * 1.97, 0, -a + PI / 2, 0); }
  put(sm, h.nozzle(0.3, 1.25, 2.7), 0, -0.5, 0); put(sm, h.ball(0.45, h.M.steel), 0, -0.5, 0);
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8, cx = Math.cos(a), cz = Math.sin(a); put(sm, h.box(0.5, 0.5, 0.22, h.M.steel), cx * 2.02, 2.7, cz * 2.02, 0, -a + PI / 2, 0);
    for (const [dy, rz] of [[0.6, 0], [-0.05, PI]]) put(sm, h.cone(0.09, 0.26, h.M.nozzle, { seg: 10 }), cx * 2.14, 2.95 + dy - 0.3, cz * 2.14, rz, 0, 0); }
  const hg = new T.Group(); hg.position.set(1.6, -0.6, 1.6); hg.rotation.set(0.9, 0.78, 0); sm.add(hg); put(hg, h.cyl(0.05, 2.2, h.M.steel, { seg: 8 }), 0, -2.2, 0);
  for (const [x, z] of [[0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]]) put(hg, h.dish(0.4, 0.14, h.M.white), x, -2.35, z, PI, 0, 0);
  put(cm, h.lathe([[1.95, 0], [1.93, 0.25], [0.62, 2.75], [0.5, 2.85], [0.5, 3.2], [0, 3.2]], h.M.silver, 36), 0, 3.95, 0); put(cm, h.cyl(1.96, 0.12, h.M.dark, { seg: 32 }), 0, 3.9, 0);
  put(cm, h.cyl(0.28, 0.45, h.M.steel, { seg: 16 }), 0, 7.15, 0); put(cm, h.cone(0.16, 0.35, h.M.steel, { seg: 12 }), 0, 7.6, 0);
  for (const a of [-0.5, 0, 0.5, 1.4, -1.4]) put(cm, h.box(0.3, 0.26, 0.05, h.M.dark), Math.sin(a) * 1.32, 5.15, Math.cos(a) * 1.32, -0.48 * Math.cos(a), a, 0);
  const fl = h.flame(0.9, 9, { color: "#ffd9a0", core: "#ffffff" }); fl.position.y = -3.0; sm.add(fl); fl.set(0);
  return { g, sm, cm, fl, len: 11.2, base: -3.2 };
}
// Сарны модуль (LM): эх нь хөлийн ул, +Y дээш. Өндөр ≈ 7 м. desc — буух шат, asc — хөөрөх шат
function buildLM(S) {
  const T = S.T, h = S.hw, g = new T.Group(), desc = new T.Group(), asc = new T.Group(); g.add(desc, asc);
  const oct = put(desc, h.cyl(2.15, 1.7, h.M.foil, { seg: 8 }), 0, 1.5, 0); oct.rotation.y = PI / 8; put(desc, h.cyl(2.17, 0.14, h.M.dark, { seg: 8 }), 0, 3.1, 0).rotation.y = PI / 8;
  put(desc, h.nozzle(0.28, 0.78, 1.35, h.M.nozzle), 0, 1.5, 0);
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4, cx = Math.cos(a), cz = Math.sin(a), px = -cz, pz = cx;
    desc.add(strut(S, [cx * 2.0, 2.9, cz * 2.0], [cx * 4.3, 0.15, cz * 4.3], 0.09, h.M.foil)); put(desc, h.cyl(0.47, 0.12, h.M.foil, { seg: 16 }), cx * 4.3, 0, cz * 4.3);
    for (const sg of [1, -1]) desc.add(strut(S, [cx * 2.0 + px * sg * 0.85, 1.6, cz * 2.0 + pz * sg * 0.85], [cx * 3.55, 1.25, cz * 3.55], 0.05, h.M.alu));
    put(desc, h.box(0.9, 1.4, 0.04, k % 2 ? h.M.dark : h.M.silver), cx * 2.0, 1.6, cz * 2.0, 0, -a + PI / 2, 0); }
  desc.add(strut(S, [2.05, 3.05, 0.22], [4.1, 0.45, 0.22], 0.025, h.M.steel)); desc.add(strut(S, [2.05, 3.05, -0.22], [4.1, 0.45, -0.22], 0.025, h.M.steel));
  for (let i = 0; i < 8; i++) desc.add(strut(S, [2.2 + i * 0.25, 2.85 - i * 0.32, -0.22], [2.2 + i * 0.25, 2.85 - i * 0.32, 0.22], 0.02, h.M.steel));
  const A = asc; A.position.y = 3.25;
  put(A, h.cyl(1.17, 2.3, h.M.silver, { seg: 20 }), 0.2, 1.35, 0, 0, 0, PI / 2).position.set(1.35, 1.35, 0);
  put(A, h.box(1.6, 1.7, 2.9, h.paint("#6d6e64", 0.6)), -0.5, 0.35, 0); put(A, h.box(1.1, 1.45, 2.1, h.M.dark), -1.75, 0.5, 0);
  put(A, h.ball(0.62, h.M.foil), 0.1, 0.95, 1.9); put(A, h.ball(0.62, h.M.silver), 0.1, 0.95, -1.9); put(A, h.box(0.9, 0.7, 0.5, h.M.foil), 0.1, 0.25, 1.55); put(A, h.box(0.9, 0.7, 0.5, h.M.silver), 0.1, 0.25, -1.55);
  put(A, h.cyl(0.42, 0.45, h.M.steel, { seg: 16 }), -0.35, 2.05, 0); put(A, h.cyl(0.16, 0.5, h.M.steel, { seg: 12 }), 0.95, 2.4, 0); put(A, h.dish(0.33, 0.12, h.M.white), 0.95, 2.95, 0, 0, 0, -1.0);
  put(A, h.dish(0.33, 0.1, h.M.white), -0.6, 2.35, 1.5, 0.8, 0, 0); put(A, h.cyl(0.03, 1.1, h.M.steel, { seg: 6 }), -1.4, 1.95, -0.7);
  for (const sz of [1, -1]) { put(A, h.box(0.05, 0.5, 0.55, h.M.dark), 1.5, 1.55, sz * 0.62, 0, sz * 0.5, 0.35);
    for (const sx of [1, -1]) { const q = new T.Group(); q.position.set(sx > 0 ? 1.15 : -1.4, 1.75, sz * 1.75); A.add(q); put(q, h.box(0.3, 0.3, 0.3, h.M.steel)); for (const [dx, dy, rz] of [[0, 0.3, 0], [0, 0, PI], [sx * 0.2, 0.15, -sx * PI / 2]]) put(q, h.cone(0.08, 0.22, h.M.nozzle, { seg: 8 }), dx, dy, 0, 0, 0, rz); } }
  put(A, h.nozzle(0.14, 0.42, 0.6, h.M.nozzle), -0.2, 0.3, 0);
  const flD = h.flame(0.6, 6, { color: "#ffe3b0", core: "#ffffff" }); flD.position.y = 0.2; desc.add(flD); flD.set(0);
  const flA = h.flame(0.35, 3.5, { color: "#ffe3b0", core: "#ffffff" }); flA.position.y = -0.3; asc.add(flA); flA.set(0);
  return { g, desc, asc, flD, flA, len: 7 };
}
// Saturn V (110.6 м): эх нь F-1 хошууны амсар. s1, s2, s3 (S-IVB + IU + SLA), csm, les
function buildSaturnV(S) {
  const T = S.T, h = S.hw, g = new T.Group(), wh = h.M.white, dk = h.M.dark, s1 = new T.Group(), s2 = new T.Group(), s3 = new T.Group(), les = new T.Group(); g.add(s1, s2, s3, les);
  put(s1, h.cyl(5.05, 37.5, wh), 0, 4, 0); put(s1, h.cyl(5.06, 1.3, h.M.steel), 0, 3.6, 0);
  for (let k = 0; k < 4; k++) { put(s1, arc(S, 5.09, 9.5, dk, k * PI / 2, PI / 4), 0, 5, 0); put(s1, arc(S, 5.09, 3.2, dk, k * PI / 2 + PI / 4, PI / 4), 0, 21.5, 0); put(s1, arc(S, 5.09, 5.5, dk, k * PI / 2, PI / 4), 0, 41.5, 0); }
  put(s1, h.cyl(5.08, 0.5, dk), 0, 36.5, 0); put(s1, h.cyl(5.05, 5.5, wh), 0, 41.5, 0);
  for (const [x, z] of [[0, 0], [3.1, 0], [-3.1, 0], [0, 3.1], [0, -3.1]]) { put(s1, h.nozzle(0.5, 1.85, 3.9), x, 3.9, z); put(s1, h.ball(0.75, h.M.steel), x, 4.1, z); }
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8, cx = Math.cos(a), cz = Math.sin(a); put(s1, h.cone(1.9, 7.5, wh), cx * 5.3, 2.6, cz * 5.3); put(s1, h.box(2.7, 3.6, 0.2, h.M.alu), cx * 7.2, 3.0, cz * 7.2, 0, -a, 0); }
  put(s2, h.cyl(5.05, 19.4, wh), 0, 47, 0); put(s2, h.cyl(5.07, 0.6, dk), 0, 47, 0); put(s2, h.cyl(5.07, 0.35, dk), 0, 60, 0); put(s2, h.cyl(5.05, 5.5, wh, { r2: 3.3 }), 0, 66.4, 0);
  for (const [x, z] of [[0, 0], [2.7, 0], [-2.7, 0], [0, 2.7], [0, -2.7]]) put(s2, h.nozzle(0.3, 1.0, 2.8), x, 47, z);
  put(s3, h.cyl(3.3, 17.8, wh), 0, 71.9, 0); put(s3, h.cyl(3.32, 0.5, dk), 0, 76, 0); put(s3, h.cyl(3.32, 0.9, dk), 0, 89.7, 0); put(s3, h.nozzle(0.3, 1.0, 2.9), 0, 71.9, 0); put(s3, h.ball(1.2, h.M.steel), 0, 72.2, 0);
  for (const sg of [1, -1]) put(s3, h.box(1.0, 2.4, 0.9, wh), sg * 3.45, 72.6, 0);
  put(s3, h.cyl(3.3, 8.5, wh, { r2: 1.95 }), 0, 90.6, 0);
  const csm = buildCSM(S); csm.g.position.y = 99.1; g.add(csm.g);
  put(les, h.cyl(1.9, 3.3, wh, { r2: 0.55, seg: 28 }), 0, 103.0, 0); put(les, h.truss(3.0, 1.0, h.M.steel, 3), 0, 106.3, 0); put(les, h.cyl(0.33, 4.4, wh, { seg: 16 }), 0, 109.3, 0); put(les, h.cone(0.33, 1.2, wh, { seg: 16 }), 0, 113.7, 0);
  for (let k = 0; k < 4; k++) put(les, h.nozzle(0.06, 0.18, 0.5), Math.cos(k * TAU / 4) * 0.38, 109.8, Math.sin(k * TAU / 4) * 0.38);
  const f1 = h.flame(5.5, 70, { color: "#ffb04a", core: "#fff3d6" }); f1.position.y = 0.5; s1.add(f1); f1.set(0);
  const f2 = h.flame(3.4, 30, { color: "#a8c8ff", core: "#ffffff" }); f2.position.y = 44.5; s2.add(f2); f2.set(0);
  const f3 = h.flame(1.2, 16, { color: "#a8c8ff", core: "#ffffff" }); f3.position.y = 69.2; s3.add(f3); f3.set(0);
  return { g, s1, s2, s3, les, csm, f1, f2, f3 };
}
MODES.m01 = { title: "Аполло хөтөлбөр", scene: { unit: 1e6, sky: { mw: 0.55 }, ambient: 0.02, clock: { rate: 0, show: true } }, make(S, X) {
  phoneCard(S);
  const T = S.T, MUE = 398600.44, MUM = 4902.8, DM = 384400, RMk = 1737.4, REk = 6371, WM = Math.sqrt((MUE + MUM) / (DM * DM * DM)), WE = TAU / 86164.1;
  const R0 = REk + 185, V0 = Math.sqrt(MUE / R0), NL = V0 / R0, TA = 705, RC = RMk + 110, VC = Math.sqrt(MUM / RC), NC = VC / RC, AL = 2.2, AI = AL + 0.4, SUNA = AL + 60 * D2R;
  let TT0 = TA + 1.5 * TAU / NL, FT0 = AI + NL * (TT0 - TA);
  const Mt = { s1p: 2160, s1d: 130, s2p: 456.1, s2d: 40.1, s3p: 109.5, s3d: 15.5, sla: 1.8, les: 4.0, csm: 28.8, lm: 15.1, asc: 4.89, dprop: 8.0, cm: 5.56, splash: 4.93 }, ISP = { s1: 285, s2: 421, s3: 421, sps: 314, dps: 311, aps: 311 };
  const M0 = Mt.s1p + Mt.s1d + Mt.s2p + Mt.s2d + Mt.s3p + Mt.s3d + Mt.sla + Mt.les + Mt.csm + Mt.lm;
  /* ---- динамик: хавтгай (x, y) км, с. Дэлхий эх дээр, Сар th0 + WM·t өнцөгт ---- */
  const ao = [0, 0, 0, 0];
  function acc(x, y, t, th0) { const r2 = x * x + y * y, r = Math.sqrt(r2), th = th0 + WM * t, dx = x - DM * Math.cos(th), dy = y - DM * Math.sin(th), d2 = dx * dx + dy * dy, d = Math.sqrt(d2), a = -MUE / (r2 * r), b = -MUM / (d2 * d); ao[0] = a * x + b * dx; ao[1] = a * y + b * dy; ao[2] = r; ao[3] = d; }
  // mode "pl": перилун хүртэл; "pg": Дэлхийд буцаж перигейд хүртэл
  function fly(s, th0, tMax, mode) {
    const Tm = [0], Xs = [s[0]], Ys = [s[1]], VX = [s[2]], VY = [s[3]]; let x = s[0], y = s[1], vx = s[2], vy = s[3], t = 0, minD = 1e99, iPl = -1, hpl = 0, minR = 1e99, iPg = -1, near = false, n = 0, crash = false;
    while (t < tMax && n++ < 40000) {
      acc(x, y, t, th0); const r = ao[2], d = ao[3], dt = clamp(0.004 * TAU * Math.min(Math.sqrt(r * r * r / MUE), Math.sqrt(d * d * d / MUM)), 1, 900), a1x = ao[0], a1y = ao[1];
      acc(x + vx * dt / 2, y + vy * dt / 2, t + dt / 2, th0); const k2x = vx + a1x * dt / 2, k2y = vy + a1y * dt / 2, a2x = ao[0], a2y = ao[1];
      acc(x + k2x * dt / 2, y + k2y * dt / 2, t + dt / 2, th0); const k3x = vx + a2x * dt / 2, k3y = vy + a2y * dt / 2, a3x = ao[0], a3y = ao[1];
      acc(x + k3x * dt, y + k3y * dt, t + dt, th0); const k4x = vx + a3x * dt, k4y = vy + a3y * dt;
      x += dt * (vx + 2 * k2x + 2 * k3x + k4x) / 6; y += dt * (vy + 2 * k2y + 2 * k3y + k4y) / 6; vx += dt * (a1x + 2 * a2x + 2 * a3x + ao[0]) / 6; vy += dt * (a1y + 2 * a2y + 2 * a3y + ao[1]) / 6; t += dt;
      Tm.push(t); Xs.push(x); Ys.push(y); VX.push(vx); VY.push(vy);
      const th = th0 + WM * t, mx = DM * Math.cos(th), my = DM * Math.sin(th), dx = x - mx, dy = y - my, dd = Math.hypot(dx, dy), rr = Math.hypot(x, y);
      if (dd < minD) { minD = dd; iPl = Tm.length - 1; hpl = dx * (vy - DM * WM * Math.cos(th)) - dy * (vx + DM * WM * Math.sin(th)); }
      if (dd < 66000) near = true;
      if (dd < RMk) { crash = true; break; }
      if (mode === "pl" && near && dd > minD * 1.02 + 5) break;
      if (mode === "pl" && !near && t > 108000 && x * vx + y * vy < 0 && rr < 250000) break;
      if (t > 72000 || mode === "pg2") { if (rr < minR) { minR = rr; iPg = Tm.length - 1; } if (rr > minR * 1.01 + 5 && minR < 60000) break; if (rr < REk + 60) break; }
    }
    return { T: Tm, X: Xs, Y: Ys, VX, VY, iPl, rpl: minD, hpl, iPg, rpg: minR, crash, c: 0 };
  }
  function cutEntry(P) { let j = Math.min(P.T.length - 1, P.iPg > 0 ? P.iPg : P.T.length - 1); while (j > 2 && Math.hypot(P.X[j - 1], P.Y[j - 1]) < REk + 122) j--; P.T.length = P.X.length = P.Y.length = P.VX.length = P.VY.length = j + 1; }
  const tliFly = (dv, th0, mode) => fly([R0, 0, 0, V0 + dv], th0, 86400 * (mode === "pl" ? 8 : 12), mode);
  function bisect(F, a, b) { let fa = F(a); for (let i = 0; i < 40; i++) { const m = (a + b) / 2, fm = F(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } return (a + b) / 2; }
  // TLI: перилун 110 км (Сарыг цагийн зүүний дагуу тойрох — чөлөөт буцалтын төрөл) болох Сарны эхний өнцөг th0
  function tgtTLI(dv) {
    const want = -RC, N = 180, sg = (th) => { const f = tliFly(dv, th, "pl"); return f.rpl < 66000 ? (f.hpl < 0 ? -1 : 1) * f.rpl : NaN; }; let pv = NaN, pth = 0;
    for (let i = 0; i <= N; i++) { const th = i / N * TAU, v = sg(th); if (!isNaN(v) && !isNaN(pv) && (pv - want) * (v - want) < 0 && Math.abs(pv - v) < 60000) { const th0 = bisect((q) => sg(q) - want, pth, th), P = tliFly(dv, th0, "pl"); P.T.length = P.X.length = P.Y.length = P.VX.length = P.VY.length = P.iPl + 1; return { th0, P }; } pv = v; pth = th; }
    return null;
  }
  // чөлөөт буцалт: Сарыг тойроод Дэлхийн агаар мандалд (перигей 40 км) эргэн ирэх th0 (перилун хамгийн бага шийдийг авна)
  function tgtFree(dv) {
    const N = 360, F = (th) => { const g = tliFly(dv, th, "pg"); return g.rpl < 40000 && g.hpl < 0 && g.rpl > RMk + 40 && !g.crash && g.iPg > 0 ? g.rpg - (REk + 40) : NaN; }; let pv = NaN, pth = 0, best = null;
    for (let i = 0; i <= N; i++) { const th = i / N * TAU, v = F(th); if (!isNaN(v) && !isNaN(pv) && pv * v < 0) { const th0 = bisect(F, pth, th), P = tliFly(dv, th0, "pg"); if (!P.crash && Math.abs(P.rpg - REk - 40) < 30 && (!best || P.rpl < best.P.rpl)) best = { th0, P }; } pv = v; pth = th; }
    if (best) cutEntry(best.P); return best;
  }
  // TEI: Сар (өнцөг 0) орчмын дугуй замын psi цэгээс dv нэмж Дэлхийн перигей 40 км-т хүрэх
  function teiFly(dv, psi) { const v = VC + dv; return fly([DM + RC * Math.cos(psi), RC * Math.sin(psi), v * Math.sin(psi), DM * WM - v * Math.cos(psi)], 0, 86400 * 9, "pg2"); }
  function tgtTEI(dv) {
    const N = 180, F = (psi) => { const g = teiFly(dv, psi); if (g.crash || g.iPg <= 0 || g.rpg > 200000) return NaN; const i = g.iPg; return (g.X[i] * g.VY[i] - g.Y[i] * g.VX[i] > 0 ? 1 : -1) * g.rpg - (REk + 40); }; let pv = NaN, pp = 0;
    for (let i = 0; i <= N; i++) { const psi = i / N * TAU, v = F(psi); if (!isNaN(v) && !isNaN(pv) && pv * v < 0 && Math.abs(pv - v) < 150000) { const p0 = bisect(F, pp, psi), P = teiFly(dv, p0); cutEntry(P); return { psi: p0, P }; } pv = v; pp = psi; }
    return null;
  }
  const so = { x: 0, y: 0, vx: 0, vy: 0 };
  function samp(P, tt) { const A = P.T, n = A.length; let i = P.c | 0; if (i > n - 2 || A[i] > tt) i = 0; while (i < n - 2 && A[i + 1] < tt) i++; P.c = i; const u = clamp((tt - A[i]) / (A[i + 1] - A[i]), 0, 1); so.x = lerp(P.X[i], P.X[i + 1], u); so.y = lerp(P.Y[i], P.Y[i + 1], u); so.vx = lerp(P.VX[i], P.VX[i + 1], u); so.vy = lerp(P.VY[i], P.VY[i + 1], u); return so; }

  /* ---- үзэгдэл ---- */
  const cL = new T.Vector3(Math.cos(AL), 0, -Math.sin(AL)), BETA = 28.608 * D2R;
  const earth = S.planet("earth", { r: REk / 1e3, pos: [0, 0, 0], pole: [cL.x * Math.sin(BETA), Math.cos(BETA), cL.z * Math.sin(BETA)] });
  const moon = S.planet("moon", { r: RMk / 1e3, pos: [DM / 1e3, 0, 0], pole: [0, 1, 0] });
  const sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [149600 * Math.cos(SUNA), 5200, -149600 * Math.sin(SUNA)], temp: 5772 });
  const spin0 = spinTo(S, earth, BETA, -80.604 * D2R, [cL.x, 0, cL.z]);
  const ship = S.body({ k: "ship", n: "«Аполло» хөлөг", r: 0.004, proc: "flat", colors: ["#d9d9d9"], flat: true, prio: 4 }); ship.distK = 16;
  const lmB = S.body({ k: "lm", n: "Сарны модуль", r: 0.003, proc: "flat", colors: ["#d9c27a"], flat: true, prio: 3, parent: moon }); lmB.distK = 16; lmB.show(false);
  const sat = buildSaturnV(S), csm = buildCSM(S), lmD = buildLM(S), lm = buildLM(S), GA = new T.Group(), GB = new T.Group();
  GA.add(sat.g); csm.g.position.y = -5.5; GB.add(csm.g); lmD.g.rotation.x = PI; lmD.g.position.y = 9.05; GB.add(lmD.g); lm.g.position.y = -3.5;
  const MG = new T.Group(); MG.add(GA, GB); spaceMat(MG); const LG = new T.Group(); LG.add(lm.g); spaceMat(LG);
  const altU = (b) => { const de = b.pos.length() - REk / 1e3, dm = b.pos.distanceTo(moon.pos) - RMk / 1e3; return Math.max(0, Math.min(de, dm)); };
  const icS = icon(S, ship, MG, { len: 110, k: 0.075, min: 0.03, max: () => (ph === "pad" || ph === "asc" ? Math.max(0.6, altU(ship) * 2.5) : Math.max(0.2, altU(ship) * 6)) }), icL = icon(S, lmB, LG, { len: 7, k: 0.07, min: 0.02, max: () => Math.max(0.03, altU(lmB) * 4) });
  S.circle(DM / 1e3, { color: "#5b6f92", opacity: 0.35, n: 256 }); const leoRing = S.circle(R0 / 1e3, { color: "#7dd3fc", opacity: 0.5, n: 128 });
  const NP = 1400, mkLine = (c, op) => { const l = S.line(Array.from({ length: NP }, () => [0, 0, 0]), { color: c, opacity: op }); l.frustumCulled = false; l.geometry.setDrawRange(0, 0); return l; };
  const ln1 = mkLine("#fbbf24", 0.85), ln2 = mkLine("#86efac", 0.85), lloLn = S.line(Array.from({ length: 97 }, () => [0, 0, 0]), { color: "#7dd3fc", opacity: 0.8, parent: moon.g }), dscLn = S.line(Array.from({ length: 64 }, () => [0, 0, 0]), { color: "#fda4af", opacity: 0.9, parent: moon.g });
  lloLn.frustumCulled = dscLn.frustumCulled = false; lloLn.visible = dscLn.visible = false;
  function drawPath(l, P, rot) { const a = l.geometry.attributes.position, n = P.T.length, m = Math.min(NP, n), c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i < m; i++) { const j = m === n ? i : Math.round(i * (n - 1) / (m - 1)), x = P.X[j], y = P.Y[j]; a.setXYZ(i, (x * c - y * s) / 1e3, 0, -(x * s + y * c) / 1e3); } a.needsUpdate = true; l.geometry.setDrawRange(0, m); l.geometry.computeBoundingSphere(); }
  // буусан цэгүүд
  const front = frontOf(S), sv = new T.Vector3(), siteM = APOLLO_SITES.filter((s) => !s.free).map((s) => { const d = new T.Mesh(new T.SphereGeometry(0.006, 10, 8), new T.MeshBasicMaterial({ color: 0xffd166 })); P3(d.position, s.lat * D2R, s.lon * D2R, 1.002); moon.mesh.add(d);
    const w = new T.Vector3(), mk = S.mark(() => { d.getWorldPosition(w).sub(S.root.position); return moon.px > 60 && front(w, moon) ? w : null; }, s.s, { color: "#ffd166" }); return { s, d, mk }; });
  const padP = new T.Vector3(cL.x, 0, cL.z).multiplyScalar(REk / 1e3);

  /* ---- төлөв ---- */
  let ph = "pad", t = 0, ev = null, mass = M0, mLM = 0, dvSum = 0, nrow = 0, tgt = null, tgtKey = "", dirty = 0, P1 = null, rot1 = 0, tT = 0, th0N = 2.28, P2 = null, rot2 = 0, tTEI = 0, burnT = 0, burnK = "", vEntry = 0, tEnt = 0, fail = "", site = APOLLO_SITES[0], tiltK = 0, tiltTo = 0;
  let dvX = 0, dvL = 0, kep = null, circ = null, psi0 = 0, tLOI = 0, D = null, A2 = null, dvLOI = 0, lastCam = "", hov = 0, freePl = 0;
  const q0 = new T.Quaternion(), qT = new T.Quaternion(), qK = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), nose = new T.Vector3(0, 1, 0), YV = new T.Vector3(0, 1, 0), sW = new T.Vector3(), relS = new T.Vector3(), relL = new T.Vector3();
  const thM = (tt) => FT0 + WM * (tt - TT0) + th0N, fiT = (tt) => FT0 + WM * (tt - TT0), spinM = (tt) => thM(tt) + PI, psiS = (tt) => site.lon * D2R + spinM(tt);
  const NAMES = { pad: "хөөргөх талбайд", asc: "тойрог замд гарч байна", leo: "Дэлхийн тойрог замд (185 км)", tlc: "Сар руу нисэж байна", free: "чөлөөт буцалтын замаар", llo: "Сарны тойрог замд", desc: "Сарны модуль бууж байна", surf: "Саран дээр", asc2: "Сарнаас хөөрч байна", llo2: "Сарны тойрог замд (буцахад бэлэн)", tec: "Дэлхий рүү буцаж байна", entry: "агаар мандалд орж байна", done: "далайд буув", lost: "Сарны таталцалд баригдсангүй", fail: "нислэг тасалдав" };
  S.clock.text = () => "T+ " + hms(t) + "<small>" + NAMES[ph] + "</small>";
  const RATE = { pad: 0, asc: 110, leo: 700, tlc: 9000, free: 9000, llo: 800, desc: 260, surf: 1500, asc2: 300, llo2: 800, tec: 9000, entry: 110, done: 0, lost: 9000, fail: 0 };
  function row(name, eng, dv, isp, m0, m1, ser = 0) { X.row([name, eng, Math.round(dv), isp || "—", +m0.toFixed(m0 < 100 ? 2 : 1), +m1.toFixed(m1 < 100 ? 2 : 1), +(m0 - m1).toFixed(m0 < 100 ? 2 : 1)]); nrow++; if (ser < 0) return; dvSum += dv;
    if (ser === 1) { if (!dvL) { dvL = dvX; X.plot(1, +(dvL / 1e3).toFixed(3), +m0.toFixed(2)); } dvL += dv; X.plot(1, +(dvL / 1e3).toFixed(3), +m1.toFixed(2)); } else { dvX += dv; X.plot(0, +(dvX / 1e3).toFixed(3), +m1.toFixed(2)); } }
  const burnP = (name, eng, prop, isp) => { const m0 = mass; mass -= prop; row(name, eng, isp * G0 * Math.log(m0 / mass), isp, m0, mass); };
  const burnV = (name, eng, dv, isp, lmSide) => { const m0 = lmSide ? mLM : mass, m1 = m0 * Math.exp(-dv / (isp * G0)); if (lmSide) mLM = m1; else mass = m1; row(name, eng, dv, isp, m0, m1, lmSide ? 1 : 0); return m0 - m1; };
  const drop = (dm) => { mass -= dm; X.plot(0, +(dvX / 1e3).toFixed(3), +mass.toFixed(2)); };
  const flash = (k, sec = 1.4) => { burnK = k; burnT = sec; };
  function config(c) { GA.visible = c === "sat" || c === "leo"; GB.visible = !GA.visible; sat.s1.visible = sat.s2.visible = sat.les.visible = c === "sat"; sat.g.position.y = c === "sat" ? 0 : -91;
    lmD.g.visible = c === "tl" || c === "tla"; lmD.desc.visible = c === "tl"; csm.sm.visible = c !== "cm"; csm.g.position.y = c === "cm" ? -5.6 : c === "tl" || c === "tla" ? -5.5 : -2.5; icS.len = c === "sat" ? 111 : c === "leo" ? 44 : c === "tl" ? 19 : c === "tla" ? 15 : c === "cm" ? 3.6 : 11.5; }
  function target() { const dv = +X.p.dv, key = dv + "/" + (site.free ? 1 : 0); if (key === tgtKey) return tgt; tgtKey = key; tgt = site.free ? tgtFree(dv) : tgtTLI(dv); if (tgt) { th0N = tgt.th0; freePl = tgt.P.rpl - RMk; phaseSet(); } return tgt; }
  // буух үед (Сарт хүрснээс ~6 ц хойш) буух цэгт Нар мандаад ~13° өндөрт байхаар (Аполло бүр Сарны өглөө буусан) зогсоолын тойрог замын хугацааг сонгоно
  function phaseSet() { const rest = th0N + WM * (tgt.P.T[site.free ? tgt.P.iPl : tgt.P.T.length - 1] + 6 * 3600) + PI + (site.lon + 77) * D2R, park = (wrap(SUNA - AI - rest) + TAU) / NL; TT0 = TA + park; FT0 = AI + NL * park; }
  function predict() { if (ph !== "pad" && ph !== "asc" && ph !== "leo") return; const g = target(); if (g) { drawPath(ln1, g.P, fiT(tliTime())); ln1.material.opacity = 0.4; } else ln1.geometry.setDrawRange(0, 0); card(); }
  const alphaL = (tt) => AI + NL * (tt - TA), tliTime = () => { if (ph !== "leo") return TT0; return t + wrap(fiT(t) - alphaL(t)) / (NL - WM); };
  const mrel = (r, psi, out) => out.set(r * Math.cos(psi) / 1e3, 0, -r * Math.sin(psi) / 1e3).applyQuaternion(qK);
  const kepAt = (K, tt, o) => { const M = K.n * (tt - K.t0), E = SP.keplerE(wrap(M), K.e), nu = 2 * Math.atan2(Math.sqrt(1 + K.e) * Math.sin(E / 2), Math.sqrt(1 - K.e) * Math.cos(E / 2)); o.r = K.a * (1 - K.e * Math.cos(E)); o.psi = K.pp - nu; o.v = Math.sqrt(MUM * (2 / o.r - 1 / K.a)); return o; };
  const ko = { r: 0, psi: 0, v: 0 }, csmAt = (tt, o) => { if (circ) { o.r = RC; o.psi = circ.psi - NC * (tt - circ.t); o.v = VC; return o; } return kepAt(kep, tt, o); };
  function drawLLO() { const a = lloLn.geometry.attributes.position; for (let i = 0; i <= 96; i++) { const nu = i / 96 * TAU; let r = RC, psi = nu; if (!circ && kep) { r = kep.a * (1 - kep.e * kep.e) / (1 + kep.e * Math.cos(nu)); psi = kep.pp - nu; } a.setXYZ(i, r * Math.cos(psi) / 1e3, 0, -r * Math.sin(psi) / 1e3); } a.needsUpdate = true; lloLn.visible = true; }
  // буух / хөөрөх замын тооцоо (Сарны тойрог замын хавтгайд)
  const BB = 0.276, TB = 756, AD = RMk + (110 + 15) / 2, ED = (RC - RMk - 15) / (2 * AD), ND = Math.sqrt(MUM / (AD * AD * AD)), THD = PI / ND, BA = 0.17, TAs = 435, AA = RMk + (110 + 17) / 2, EA = (RC - RMk - 17) / (2 * AA), NA = Math.sqrt(MUM / (AA * AA * AA)), THA = PI / NA;
  const VPD = Math.sqrt(MUM * (2 / (RMk + 15) - 1 / AD)), DOI = VC - Math.sqrt(MUM * (2 / RC - 1 / AD)), VPA = Math.sqrt(MUM * (2 / (RMk + 17) - 1 / AA)), CIRA = VC - Math.sqrt(MUM * (2 / RC - 1 / AA));
  function lmAt(tt, o) {
    if (ph === "desc") { if (tt < D.tP) { const M = PI + ND * (tt - D.t0), E = SP.keplerE(M, ED), nu = 2 * Math.atan2(Math.sqrt(1 + ED) * Math.sin(E / 2), Math.sqrt(1 - ED) * Math.cos(E / 2)); o.r = AD * (1 - ED * Math.cos(E)); o.psi = D.psi - (wrap(nu) - PI); o.v = Math.sqrt(MUM * (2 / o.r - 1 / AD)); o.u = 0; }
      else { const u = clamp((tt - D.tP) / TB, 0, 1); o.r = RMk + 15 * Math.pow(1 - u, 1.5); o.psi = D.psiS + BB * (1 - u) * (1 - u); o.v = VPD * (1 - u) * (1 - u * 0.3); o.u = u; } }
    else if (ph === "asc2") { if (tt < A2.t0 + TAs) { const u = clamp((tt - A2.t0) / TAs, 0, 1); o.r = RMk + 17 * Math.pow(u, 0.7); o.psi = A2.psiS - BA * u * u; o.v = VPA * u; o.u = u; }
      else { const M = NA * (tt - A2.t0 - TAs), E = SP.keplerE(Math.min(M, PI), EA), nu = 2 * Math.atan2(Math.sqrt(1 + EA) * Math.sin(E / 2), Math.sqrt(1 - EA) * Math.cos(E / 2)); o.r = AA * (1 - EA * Math.cos(E)); o.psi = A2.psiS - BA - nu; o.v = Math.sqrt(MUM * (2 / o.r - 1 / AA)); o.u = 1; } }
    else { o.r = RMk; o.psi = psiS(tt); o.v = 0; o.u = 1; }
    return o; }
  const lo = { r: 0, psi: 0, v: 0, u: 0 };
  function drawDesc(a0, fn, n) { const a = dscLn.geometry.attributes.position; for (let i = 0; i < 64; i++) { const p = fn(i / 63); a.setXYZ(i, p[0] * Math.cos(p[1]) / 1e3, 0, -p[0] * Math.sin(p[1]) / 1e3); } a.needsUpdate = true; dscLn.visible = true; }

  /* ---- үйл явдлууд ---- */
  function evStage1() { burnP("1-р шат S-IC", "F-1 × 5", Mt.s1p, ISP.s1); drop(Mt.s1d + Mt.les); sat.s1.visible = sat.les.visible = false; X.step(0); ev = [549, evStage2]; }
  function evStage2() { burnP("2-р шат S-II", "J-2 × 5", Mt.s2p, ISP.s2); drop(Mt.s2d); sat.s2.visible = false; ev = [TA, evOrbit]; }
  function evOrbit() { burnP("3-р шат S-IVB (1-р асаалт)", "J-2", 30.8, ISP.s3); ph = "leo"; config("leo"); ev = null; act(); predict(); cam(); X.note("Хөлөг 185 км-ийн тойрог замд орлоо. TLI-ийн Δv-г сонгоод «Сар руу чиглүүлэх» товчийг дар."); }
  function evTLI() { const g = target(); if (!g) { ev = null; X.note("Энэ Δv-ээр Сарт хүрэх зам олдсонгүй. TLI-ийн Δv-г 3.15–3.20 км/с орчимд тавь."); act(); return; }
    const dv = +X.p.dv * 1e3, need = mass * (1 - Math.exp(-dv / (ISP.s3 * G0))); if (need > Mt.s3p - 30.8 + 0.05) { ev = null; X.note("S-IVB-д үлдсэн түлш (" + (Mt.s3p - 30.8).toFixed(1) + " т) энэ Δv-д хүрэлцэхгүй."); return; }
    tT = t; rot1 = fiT(t); P1 = g.P; P1.c = 0; drawPath(ln1, P1, rot1); ln1.material.opacity = 0.85; burnV("Сар руу чиглүүлэх TLI", "J-2 (2-р асаалт)", dv, ISP.s3); flash("f3"); ph = site.free ? "free" : "tlc"; X.step(1);
    ev = [tT + 2400, evTD]; cam(); act(); }
  function evTD() { drop(mass - (Mt.csm + Mt.lm)); config("tl"); X.note("S-IVB салж, CSM эргэн Сарны модультай залгагдлаа (нийт " + (Mt.csm + Mt.lm).toFixed(1) + " т)."); ev = site.free ? [tT + P1.T[P1.T.length - 1], evEntry] : [tT + P1.T[P1.T.length - 1], evLOI]; }
  function evLOI() { const P = P1, i = P.T.length - 1, th = th0N + WM * P.T[i], dx = P.X[i] - DM * Math.cos(th), dy = P.Y[i] - DM * Math.sin(th), vx = P.VX[i] + DM * WM * Math.sin(th), vy = P.VY[i] - DM * WM * Math.cos(th), vrel = Math.hypot(vx, vy), dv = +X.p.loi;
    psi0 = Math.atan2(dy, dx) + rot1; tLOI = t; dvLOI = vrel - VC; const v1n = vrel - dv / 1e3, r = Math.hypot(dx, dy);
    burnV("Сарны тойрог замд орох LOI", "SPS", dv, ISP.sps); flash("sps");
    if (v1n * v1n >= 2 * MUM / r) { ph = "lost"; fail = "LOI-ийн Δv бага байсан тул хөлөг Сарны таталцалд баригдсангүй (шаардлагатай ≥ " + Math.round((vrel - Math.sqrt(2 * MUM / r)) * 1e3) + " м/с)."; const k = v1n / vrel, c = Math.cos(rot1), s = Math.sin(rot1), mx = DM * Math.cos(th), my = DM * Math.sin(th), vmx = -DM * WM * Math.sin(th), vmy = DM * WM * Math.cos(th);
      P2 = fly([P.X[i], P.Y[i], vmx + vx * k, vmy + vy * k], th, 86400 * 6, "pg"); rot2 = rot1; tTEI = t; P2.c = 0; drawPath(ln2, P2, rot2); ev = [t + P2.T[P2.T.length - 1], () => { ph = "fail"; ev = null; act(); X.note(fail); }]; X.note(fail); act(); return; }
    const a = 1 / (2 / r - v1n * v1n / MUM); if (v1n >= VC) kep = { a, e: 1 - r / a, pp: psi0, t0: t, n: Math.sqrt(MUM / (a * a * a)) }; else { const e = r / a - 1, n = Math.sqrt(MUM / (a * a * a)); kep = { a, e, pp: psi0 + PI, t0: t - PI / n, n }; }
    if (kep.a * (1 - kep.e) < RMk + 12) { ph = "fail"; fail = "LOI-ийн Δv хэт их: перилун " + Math.round(kep.a * (1 - kep.e) - RMk) + " км болж хөлөг Сарны гадаргыг мөргөв."; ev = null; X.note(fail); act(); return; }
    circ = null; ph = "llo"; tiltTo = 1; drawLLO(); ev = null; X.step(2); cam(); act(); card();
    X.note("Сарны тойрог зам: " + Math.round(kep.a * (1 - kep.e) - RMk) + " × " + Math.round(kep.a * (1 + kep.e) - RMk) + " км. Буух талбайгаа сонгоод «Саран дээр буух» товчийг дар."); }
  function evCirc(then) { const o = kepAt(kep, t, ko), dv = Math.abs(o.v - VC) * 1e3; if (dv > 0.5) { burnV("Тойрог замыг дугуйруулах LOI-2", "SPS", dv, ISP.sps); flash("sps"); } circ = { psi: psi0, t }; kep = null; drawLLO(); then(); }
  function schedDOI() { const lead = THD + TB, tgtPsi = psiS(t) + WM * lead + PI + BB, o = csmAt(t, ko), wait = wrap(o.psi - tgtPsi) / (NC + WM); ev = [t + wait, evDOI]; }
  function evDOI() { const o = csmAt(t, ko); D = { t0: t, tP: t + THD, tT: t + THD + TB, psi: o.psi, psiS: o.psi - PI - BB }; mLM = Mt.lm; mass -= Mt.lm; dvL = 0; X.plot(0, +(dvX / 1e3).toFixed(3), +mass.toFixed(2)); ph = "desc"; config("csm"); lmB.show(true); lm.desc.visible = true; hov = +X.p.hover;
    burnV("LM: буух тойрог замд шилжих DOI", "DPS", DOI * 1e3, ISP.dps, true); flash("dps");
    drawDesc(0, (s) => { if (s < 0.75) { const nu = PI + s / 0.75 * PI; return [AD * (1 - ED * ED) / (1 + ED * Math.cos(nu)), D.psi - (nu - PI)]; } const u = (s - 0.75) / 0.25; return [RMk + 15 * Math.pow(1 - u, 1.5), D.psiS + BB * (1 - u) * (1 - u)]; });
    ev = [D.tT, evTouch]; cam(); act(); }
  function evTouch() { const dv = (VPD * 1e3) + 300 + 1.62 * hov, cap = ISP.dps * G0 * Math.log(mLM / (mLM - (Mt.dprop - (Mt.lm - mLM)))); dscLn.visible = false;
    if (dv > cap) { burnV("LM: тоормослон буух PDI (түлш дуусав)", "DPS", cap, ISP.dps, true); ph = "fail"; fail = "Буух шатны түлш газардахаас өмнө дуусав: шаардлагатай Δv " + Math.round(dv) + " м/с > нөөц " + Math.round(cap) + " м/с. Буух талбай хайх хугацааг богиносго."; ev = null; lmB.show(false); X.note(fail); act(); return; }
    const used = burnV("LM: тоормослон буух PDI (+ " + hov + " с талбай хайсан)", "DPS", dv, ISP.dps, true); ph = "surf"; ev = null; X.step(3); cam(); act(); card();
    X.note(site.s + ": Сарны модуль газардлаа. Буух шатанд " + Math.round((cap - dv) / 1.62) + " с эрэх түлш үлдэв."); }
  function schedLO() { const o = csmAt(t, ko), tgtPsi = psiS(t) - BA - PI + NC * (TAs + THA), wait = wrap(o.psi - tgtPsi) / (NC + WM); ev = [t + wait, evLO]; }
  function evLO() { A2 = { t0: t, psiS: psiS(t), tR: t + TAs + THA }; ph = "asc2"; lm.desc.visible = false; mLM = Mt.asc; X.plot(1, +(dvL / 1e3).toFixed(3), +mLM.toFixed(2)); burnV("LM: Сарнаас хөөрөх", "APS", VPA * 1e3 + 170, ISP.aps, true); flash("aps", 2);
    drawDesc(0, (s) => { if (s < 0.2) { const u = s / 0.2; return [RMk + 17 * Math.pow(u, 0.7), A2.psiS - BA * u * u]; } const nu = (s - 0.2) / 0.8 * PI; return [AA * (1 - EA * EA) / (1 + EA * Math.cos(nu)), A2.psiS - BA - nu]; });
    ev = [A2.tR, evDock]; cam(); act(); }
  function evDock() { burnV("LM: уулзах маневр, залгалт", "APS / RCS", CIRA * 1e3 + 15, ISP.aps, true); lmB.show(false); dscLn.visible = false; ph = "llo2"; config("csm"); ev = null; X.step(4); cam(); act(); card();
    X.note("Хөөрөх шат CSM-тэй залгаж, 2 нисгэгч 21.5 кг чулуутай шилжив; хөөрөх шат хаягдлаа. «Дэлхий рүү буцах» товчийг дар."); }
  function schedTEI() { const g = tgtTEI(+X.p.tei / 1e3); if (!g) { X.note("Энэ Δv-ээр Дэлхийд буцах зам олдсонгүй: TEI-ийн Δv-г 900–1 200 м/с болго."); return; } P2 = g.P; P2.c = 0; const o = csmAt(t, ko), wait = wrap(o.psi - (g.psi + thM(t))) / (NC + WM); tiltTo = 0; ev = [t + wait, evTEI]; }
  function evTEI() { tTEI = t; rot2 = thM(t); drawPath(ln2, P2, rot2); burnV("Дэлхий рүү буцах TEI", "SPS", +X.p.tei, ISP.sps); flash("sps"); ph = "tec"; lloLn.visible = false; ev = [t + P2.T[P2.T.length - 1], evEntry]; cam(); act(); }
  function evEntry() { const P = ph === "free" ? P1 : P2, i = P.T.length - 1; vEntry = Math.hypot(P.VX[i], P.VY[i]); tEnt = t; drop(mass - Mt.cm); config("cm"); const m0 = mass; mass = Mt.splash; row("Агаар мандлын тоормослолт", "дулааны бамбай", vEntry * 1e3, 0, m0, mass, -1); ph = "entry"; ev = [t + 840, evSplash]; cam(); act(); }
  function evSplash() { ph = "done"; ev = null; X.step(5); act(); card();
    X.result("Хөөрөх үеийн <b>" + fmt.num(M0, 4) + " т</b> пуужингаас Дэлхийд ердөө <b>" + Mt.splash + " т</b> капсул буцаж ирэв — " + fmt.num(M0 / Mt.splash, 3) + " дахин бага. Хөдөлгүүрээр өгсөн нийт Δv ≈ <b>" + fmt.num(dvSum / 1e3, 3) + " км/с</b>; буцах замын ≈ " + fmt.num(vEntry, 3) + " км/с-ийг агаар мандал «үнэгүй» тоормослов. Графикт масс нь Δv-ээс <b>экспоненциалаар</b> буурч байна (Циолковский: m₁ = m₀·e<sup>−Δv/v<sub>e</sub></sup>): Δv = v<sub>e</sub>·ln 2 ≈ 2–3 км/с бүрд масс хоёр дахин хорогдоно, шат бүр хоосон саваа хаяна. Нислэг " + hms(t) + " үргэлжилсэн (Аполло-11: 195 ц 18 мин)."); }
  function advance(ds) { let rem = ds, guard = 0; while (ev && t + rem >= ev[0] && guard++ < 30) { rem -= Math.max(0, ev[0] - t); t = Math.max(t, ev[0]); const f = ev[1]; ev = null; f(); } t += rem; }
  function act() { const n = { pad: "Хөөргөх", asc: "Хөөргөх", leo: "Сар руу чиглүүлэх (TLI)", tlc: "Сар руу чиглүүлэх (TLI)", free: "Сар руу чиглүүлэх (TLI)", llo: "Саран дээр буух", desc: "Саран дээр буух", surf: "Сарнаас хөөрөх", asc2: "Сарнаас хөөрөх", llo2: "Дэлхий рүү буцах (TEI)", tec: "Дэлхий рүү буцах (TEI)", entry: "Дэлхий рүү буцах (TEI)", done: "Нислэг дууссан", lost: "Нислэг тасалдсан", fail: "Нислэг тасалдсан" }[ph]; try { X.act("go", { n, disabled: ["asc", "tlc", "free", "desc", "asc2", "tec", "entry", "done", "lost", "fail"].includes(ph) || !!ev }); X.act("ff", { disabled: !ev }); } catch {} if (ph !== "pad" && ph !== "leo") card(); }
  function card() { let hh = "<h5>" + esc(site.s) + " — нислэгийн төлөв</h5><table>" + row2("Одоогийн масс", fmt.num(mass, 4) + " т") + row2("Нийт Δv", fmt.num(dvSum / 1e3, 4) + " км/с");
    if (ph === "pad" || ph === "leo") hh += row2("TLI-ийн дараа Сарт хүрэх", tgt ? fmt.num(tgt.P.T[site.free ? tgt.P.iPl : tgt.P.T.length - 1] / 3600, 3) + " ц" : "<b>хүрэхгүй</b>") + (site.free && tgt ? row2("Сарыг тойрох өндөр", fmt.num(freePl, 3) + " км") : "");
    if (ph === "llo" || ph === "llo2" || ph === "desc" || ph === "asc2") hh += row2("Тойрог зам", circ ? "110 × 110 км" : Math.round(kep.a * (1 - kep.e) - RMk) + " × " + Math.round(kep.a * (1 + kep.e) - RMk) + " км") + row2("Дугуй замд хэрэгтэй Δv", fmt.num(dvLOI * 1e3, 3) + " м/с");
    if (ph === "surf") hh += row2("Байрлал", Math.abs(site.lat).toFixed(3) + "° " + (site.lat >= 0 ? "х.ө." : "ө.ө.") + ", " + Math.abs(site.lon).toFixed(3) + "° " + (site.lon >= 0 ? "з.у." : "б.у.")) + row2("LM-ийн масс", fmt.num(mLM, 3) + " т") + row2("Нарны өндөр", (() => { sitePos(sW); return (Math.asin(clamp(v1.copy(sW).sub(moon.pos).normalize().dot(v2.copy(sun.pos).sub(moon.pos).normalize()), -1, 1)) * R2D).toFixed(0); })() + "° (Аполло-11: 10.8°)");
    S.card(hh + "</table><small>" + (ph === "done" ? "Номхон далайд буув" : fail ? esc(fail) : "Хөлгийн загвар харагдахын тулд томруулсан") + "</small>"); }
  function cam(force) { if (X.p.cam !== "auto" && !force) return; const k = ph === "asc" ? "pad" : ph === "free" || ph === "lost" ? "tlc" : ph === "desc" || ph === "asc2" || ph === "llo2" ? "llo" : ph; if (k === lastCam && !force) return; lastCam = k;
    if (k === "pad") S.frame({ focus: "earth", center: [padP.x * 0.99 + cL.z * 0.25, 0, padP.z * 0.99 - cL.x * 0.25], w: 3.1, h: 2.2, dir: [cL.x * 0.5 + cL.z * 0.2, 0.84, cL.z * 0.5 - cL.x * 0.2] }, 0);
    else if (k === "leo") S.frame({ focus: "earth", center: [0, 0, 0], w: 21, h: 16, dir: [cL.x * 0.4, 0.75, cL.z * 0.4] }, 0);
    else if (k === "tlc" || k === "tec" || k === "entry" || k === "done") { const a = thM(t + (k === "tlc" ? 1.3e5 : 0)), mx = DM * Math.cos(a) / 1e3, mz = -DM * Math.sin(a) / 1e3; if (k === "entry" || k === "done") S.frame({ focus: "earth", center: [0, 0, 0], w: 30, h: 24, dir: [ship.pos.x, 9, ship.pos.z] }, 0); else S.frame({ center: [mx / 2, 0, mz / 2], w: 480, h: 440, dir: [-mz * 0.12, 400, mx * 0.12 + 90] }, 0); }
    else if (k === "surf") { sitePos(sW); v1.copy(sW).sub(moon.pos); v2.copy(sun.pos).sub(moon.pos).normalize(); S.frame({ focus: "moon", center: [v1.x, v1.y, v1.z], w: 0.62, h: 0.44, dir: [v1.x / 1.7374 + 0.45 * v2.x, v1.y / 1.7374 + 0.35, v1.z / 1.7374 + 0.45 * v2.z] }, 0); }
    else if (k === "llo") { sitePos(sW); v1.copy(sW).sub(moon.pos).normalize(); v2.copy(sun.pos).sub(moon.pos).normalize(); S.frame({ focus: "moon", center: [0, 0, 0], w: 5.6, h: 4.6, dir: [v1.x + 0.6 * v2.x, v1.y + 0.4, v1.z + 0.6 * v2.z] }, 0); }
  }
  const sitePos = (out) => P3(out, site.lat * D2R, site.lon * D2R, RMk / 1e3).applyAxisAngle(YV, spinM(t)).add(moon.pos);
  function place() {
    const th = thM(t); moon.pos.set(DM * Math.cos(th) / 1e3, 0, -DM * Math.sin(th) / 1e3); moon.spin(th + PI); earth.spin(spin0 + WE * t);
    // тойрог замын хавтгайн хазайлт (буух цэг дээгүүр өнгөрөхөөр)
    const ps = psiS(t); v1.set(Math.cos(ps), 0, -Math.sin(ps)); P3(v2, site.lat * D2R, site.lon * D2R).applyAxisAngle(YV, th + PI); qT.setFromUnitVectors(v1, v2); qK.identity().slerp(qT, tiltK); lloLn.quaternion.copy(qK); dscLn.quaternion.copy(qK);
    nose.set(0, 1, 0); icS.k = ph === "pad" || ph === "asc" ? 0.14 : 0.075;
    if (ph === "pad") { ship.pos.copy(padP); nose.copy(ship.pos).normalize(); }
    else if (ph === "asc") { const u = clamp(t / TA, 0, 1), a = AL + 0.4 * Math.pow(u, 2.2), r = REk + 185 * Math.pow(Math.sin(u * PI / 2), 1.2); ship.pos.set(r * Math.cos(a) / 1e3, 0, -r * Math.sin(a) / 1e3); v1.copy(ship.pos).normalize(); v2.set(-Math.sin(a), 0, -Math.cos(a)); nose.copy(v1).lerp(v2, sstep(0.05, 0.9, u)).normalize(); }
    else if (ph === "leo") { const a = alphaL(t); ship.pos.set(R0 * Math.cos(a) / 1e3, 0, -R0 * Math.sin(a) / 1e3); nose.set(-Math.sin(a), 0, -Math.cos(a)); }
    else if (ph === "tlc" || ph === "free" || ph === "tec" || ph === "lost") { const P = ph === "tlc" || ph === "free" ? P1 : P2, r0 = ph === "tlc" || ph === "free" ? rot1 : rot2, s = samp(P, t - (ph === "tlc" || ph === "free" ? tT : tTEI)), c = Math.cos(r0), sn = Math.sin(r0); ship.pos.set((s.x * c - s.y * sn) / 1e3, 0, -(s.x * sn + s.y * c) / 1e3); nose.set(s.vx * c - s.vy * sn, 0, -(s.vx * sn + s.vy * c)).normalize();
      if (ph === "tlc" && ship.pos.distanceTo(moon.pos) < 25) nose.negate(); }
    else if (ph === "entry" || ph === "done") { const P = P2 || P1, i = P.T.length - 1, r0 = P2 ? rot2 : rot1, u = ph === "done" ? 1 : clamp((t - tEnt) / 840, 0, 1), a = Math.atan2(P.Y[i], P.X[i]) + r0 + Math.sign(P.X[i] * P.VY[i] - P.Y[i] * P.VX[i]) * 0.32 * (1 - (1 - u) * (1 - u)), r = REk + 122 * (1 - u) * (1 - u); ship.pos.set(r * Math.cos(a) / 1e3, 0, -r * Math.sin(a) / 1e3); nose.copy(ship.pos).normalize(); }
    else { const o = csmAt(t, ko); mrel(o.r, o.psi, relS); ship.pos.copy(relS).add(moon.pos); csmAt(t + 3, ko); mrel(ko.r, ko.psi, v3); nose.copy(v3).sub(relS).normalize(); }
    if (lmB.visible) { const o = lmAt(t, lo); lm.g.position.y = ph === "surf" ? 0 : -3.5; if (ph === "surf") { sitePos(lmB.pos); v4.copy(lmB.pos).sub(moon.pos).normalize(); }
      else { mrel(o.r, o.psi, relL); const u = o.u; if (ph === "desc" && u > 0.9) { sitePos(v3).sub(moon.pos); relL.lerp(v3, sstep(0.9, 1, u)); } lmB.pos.copy(relL).add(moon.pos); v1.copy(relL).normalize(); lmAt(t + 2, lo); mrel(lo.r, lo.psi, v3); v3.sub(relL); if (v3.lengthSq() < 1e-16) v3.copy(v1); v3.normalize();
        if (ph === "desc") v4.copy(v3).negate().lerp(v1, sstep(0.55, 1, u)).normalize(); else v4.copy(v1).lerp(v3, sstep(0.1, 1, u)).normalize(); }
      icL.pv.quaternion.setFromUnitVectors(YV, v4); }
    icS.pv.quaternion.setFromUnitVectors(YV, nose);
  }
  return {
    goal: "«Аполло-11»-ийн нислэгийг <b>хөөргөлтөөс далайд буух хүртэл</b> Дэлхий–Сарны бодит геометр дээр удирдаж, маневр бүрийн <b>Δv</b> ба <b>массын өөрчлөлтийг</b> хүснэгтэд бүртгэнэ. Яагаад ~3 000 тоннын пуужингаас 5 тоннын капсул л буцаж ирдгийг Циолковскийн тэгшитгэлээр тайлбарлана.",
    kit: ["Дэлхий, Сар (бодит зай 384 400 км, бодит газрын зураг), «Аполло»-гийн буусан 6 цэг бодит координатаар", "Saturn V пуужин, CSM хөлөг, Сарны модуль (LM) — харагдахын тулд томруулсан загвар", "Удирдлага: TLI, LOI, TEI-ийн Δv; буух талбай хайх хугацаа", "График: масс (логарифм тэнхлэг) – нийт Δv"],
    theory: "<b>Циолковскийн тэгшитгэл:</b> Δv = v<sub>e</sub>·ln(m₀/m₁), v<sub>e</sub> = I<sub>sp</sub>·g₀. Хөдөлгүүр: F-1 (керосин) I<sub>sp</sub> ≈ 285 с, J-2 (устөрөгч) 421 с, SPS 314 с, LM-ийн DPS/APS 311 с.<br><b>TLI:</b> 185 км-ийн тойрог замын 7.79 км/с хурдыг ≈ 3.15 км/с-ээр нэмэхэд апогей нь Сарны зайд хүрнэ. Сарыг урд талаас нь тойрох зам нь хөдөлгүүр асаагүй ч Дэлхий рүү эргэдэг <b>чөлөөт буцалтын</b> зам (Аполло-13-ыг аварсан).<br><b>LOI:</b> Сарны ард 110 км өндөрт хурд ≈ 2.5 км/с; дугуй замын хурд v = √(GM/r) = 1.63 км/с тул ≈ 0.9 км/с-ээр тоормослоно.<br><b>Буулт:</b> 15 км-ийн перилунаас 1.69 км/с-ийг унтраана + таталцлын алдагдал + талбай хайх (g<sub>Сар</sub> = 1.62 м/с² × хугацаа).<br><b>TEI:</b> ≈ 1.0 км/с нэмэхэд хөлөг Сарны таталцлаас гарч 2.5 хоногт Дэлхийд ≈ 11 км/с хурдтай ирнэ; энэ хурдыг дулааны бамбай унтраана.",
    safety: "Загвар хавтгай: Дэлхий хөдөлгөөнгүй, Сар дугуй тойрог замтай (хязгаарлагдмал гурван биеийн бодлого), маневрууд агшин зуурын. Сарны тойрог замын хазайлтыг буух цэг дээгүүр өнгөрүүлэхийн тулд зөвхөн дүрслэлд оруулсан. Хөөрөлт, буулт, хөөрөлтийн замыг бүдүүвчилсэн; таталцлын алдагдал (буулт 300 м/с, хөөрөлт 170 м/с) ойролцоо. Массын өгөгдөл Аполло-11-ийнх (15–17-р нислэгийн LM хүнд, ровертой байсан). Хөлгийн загварыг хэдэн мянга дахин томруулсан.",
    steps: ["«Хөөргөх» товчийг дарж Saturn V-ийн гурван шатны ажиллагаа, хүснэгтэд бичигдэх Δv, массыг ажигла.", "TLI-ийн Δv-г сонгож «Сар руу чиглүүлэх» товчийг дар; шар зам Сарт хүрч байгааг шалга (хүрэхгүй бол Δv-г өөрчил).", "Сарны ард LOI автоматаар асна: тойрог замд баригдсан эсэхийг шалга.", "Буух талбай, талбай хайх хугацааг сонгож «Саран дээр буух» товчийг дар; түлш хүрсэн үү?", "«Сарнаас хөөрөх», дараа нь «Дэлхий рүү буцах» товчийг дарж нислэгийг дуусга.", "Масс–Δv графикийн хэлбэрийг тайлбарла: хөөрөх массын хэдэн хувь нь буцаж ирэв?"],
    params: [
      { k: "site", n: "Нислэг / буух талбай", opts: APOLLO_SITES.map((s) => [s.k, s.n]), v: "a11" },
      { k: "dv", n: "TLI-ийн Δv", u: "км/с", min: 3.1, max: 3.25, step: 0.005, v: 3.155 },
      { k: "loi", n: "LOI-ийн Δv", u: "м/с", min: 600, max: 1100, step: 10, v: 890 },
      { k: "hover", n: "Буух талбай хайх хугацаа", u: "с", min: 0, max: 200, step: 5, v: 100 },
      { k: "tei", n: "TEI-ийн Δv", u: "м/с", min: 800, max: 1250, step: 10, v: 1000 },
      { k: "rate", n: "Цагийн хурд", opts: [["auto", "Автомат (үе шатаар)"], [60, "1 с = 1 мин"], [600, "1 с = 10 мин"], [3600, "1 с = 1 цаг"], [14400, "1 с = 4 цаг"]], v: "auto" },
      { k: "cam", n: "Камер", opts: [["auto", "Үе шатыг дагах"], ["free", "Чөлөөт"]], v: "auto" },
    ],
    actions: [{ k: "go", n: "Хөөргөх", pri: true, icon: "play" }, { k: "ff", n: "Дараагийн үйл явдал хүртэл гүйлгэх", icon: "arrow" }],
    chart: { x: "Нийт Δv, км/с", y: "Масс, т", type: "line", logy: true, series: [{ n: "Пуужин → CSM → капсул", c: "#e11d48" }, { n: "Сарны модуль", c: "#f59e0b" }] },
    cols: ["Үе шат", "Хөдөлгүүр", "Δv, м/с", "I_sp, с", "Өмнө, т", "Дараа, т", "Зарцуулсан, т"],
    reset() { ph = "pad"; t = 0; ev = null; mass = M0; mLM = 0; dvSum = dvX = dvL = 0; nrow = 0; X.plotClear(); P1 = P2 = null; kep = circ = D = A2 = null; fail = ""; burnT = 0; tiltK = tiltTo = 0; lastCam = ""; tgtKey = ""; site = APOLLO_SITES.find((s) => s.k === X.p.site) || APOLLO_SITES[0];
      config("sat"); sat.s1.visible = sat.s2.visible = sat.les.visible = true; lmB.show(false); lloLn.visible = dscLn.visible = false; ln1.geometry.setDrawRange(0, 0); ln2.geometry.setDrawRange(0, 0); leoRing.visible = true;
      X.plot(0, 0, +M0.toFixed(1)); predict(); place(); cam(true); act(); },
    onParam(k) {
      if (k === "site") { site = APOLLO_SITES.find((s) => s.k === X.p.site) || APOLLO_SITES[0]; if (ph === "pad" || ph === "asc" || ph === "leo") { if (site.free && +X.p.dv !== 3.16) { X.setParam("dv", 3.16); X.note("Чөлөөт буцалтын замд TLI-ийн Δv-г 3.160 км/с болголоо (Аполло-13 Сарыг 254 км өндөрт тойрсон)."); } tgtKey = ""; dirty = 0.01; } else if (site.free) X.note("Чөлөөт буцалтыг TLI-ээс өмнө сонгоно."); if (ph === "llo" || ph === "llo2") cam(true); card(); }
      else if (k === "dv") { dirty = 0.3; }
      else if (k === "cam") { if (X.p.cam === "auto") cam(true); }
    },
    onAction(k) {
      if (k === "ff") { if (!ev) { X.note("Одоо маневрын товчийг дарах ээлж."); return; } let g = 0; do { advance(ev[0] - t + 0.01); } while (ev && g++ < 2 && (ph === "asc")); place(); act(); return; }
      if (ev) return;
      if (ph === "pad") { ph = "asc"; ev = [162, evStage1]; cam(); act(); }
      else if (ph === "leo") { if (!target()) { X.note("Энэ Δv-ээр Сарт хүрэх зам олдсонгүй. TLI-ийн Δv-г 3.15–3.20 км/с орчимд тавь."); return; } ev = [tliTime(), evTLI]; act(); X.note("Хөлөг TLI-ийн цэгт хүрмэгц S-IVB дахин асна."); }
      else if (ph === "llo") { if (site.free) { X.note("Аполло-13 буугаагүй. Өөр буух талбай сонго."); return; } X.note("LM салж, буух цэгийн эсрэг талд DOI маневр хийнэ."); if (!circ) { const T0 = TAU / kep.n; ev = [tLOI + Math.ceil((t - tLOI) / T0 + 1e-6) * T0, () => evCirc(schedDOI)]; } else schedDOI(); act(); }
      else if (ph === "surf") { schedLO(); act(); X.note("CSM тохирох байрлалд ирмэгц хөөрөх шат асна."); }
      else if (ph === "llo2") { schedTEI(); act(); }
    },
    tick(dt) {
      if (dirty > 0) { dirty -= dt; if (dirty <= 0) predict(); }
      const r = X.p.rate === "auto" ? RATE[ph] : +X.p.rate || 0; if (r > 0 && ph !== "pad" && ph !== "done" && ph !== "fail") { const ds = dt * r, p0 = ph; advance(ds); if (ph !== p0) act(); }
      if (tiltK !== tiltTo) tiltK += clamp(tiltTo - tiltK, -dt * 0.8, dt * 0.8);
      place(); if (ph === "leo" && !ev && X.p.rate === "auto") { /* хүлээж байна */ }
      if (burnT > 0) burnT -= dt; const on = (k2) => (burnT > 0 && burnK === k2 ? 1 : 0);
      sat.f1.set(ph === "asc" && t < 162 ? 1 : 0); sat.f2.set(ph === "asc" && t >= 165 && t < 549 ? 1 : 0); sat.f3.set((ph === "asc" && t >= 552) || on("f3") ? 1 : 0); csm.fl.set(on("sps"));
      lm.flD.set(ph === "desc" && (t >= D.tP || on("dps")) ? 1 : 0); lm.flA.set(ph === "asc2" && (t < A2.t0 + TAs || on("aps")) ? 1 : 0);
      leoRing.visible = ph === "pad" || ph === "asc" || ph === "leo";
    },
    read() { const dE = ship.pos.length() * 1e3, dMn = ship.pos.distanceTo(moon.pos) * 1e3; let v = 0;
      if (ph === "leo") v = V0; else if (ph === "tlc" || ph === "free") { const s = samp(P1, t - tT); v = Math.hypot(s.vx, s.vy); } else if (ph === "tec" || ph === "lost") { const s = samp(P2, t - tTEI); v = Math.hypot(s.vx, s.vy); } else if (["llo", "desc", "surf", "asc2", "llo2"].includes(ph)) v = csmAt(t, ko).v; else if (ph === "asc") v = V0 * Math.pow(t / TA, 1.5); else if (ph === "entry") v = vEntry * Math.pow(1 - clamp((t - tEnt) / 840, 0, 1), 2);
      const a = [["Дэлхийгээс (төвөөс)", fmt.num(dE, 4), "км"], ["Сарнаас (төвөөс)", fmt.num(dMn, 4), "км"], ["Хурд" + (["llo", "desc", "surf", "asc2", "llo2"].includes(ph) ? " (Сартай харьцангуй)" : ""), fmt.num(v, 4), "км/с"], ["Масс", fmt.num(mass, 4), "т"], ["Нийт Δv", fmt.num(dvSum / 1e3, 4), "км/с"]];
      if (lmB.visible) { const o = lmAt(t, lo); a.push(["LM-ийн өндөр / хурд", fmt.num(o.r - RMk, 3) + " км / " + fmt.num(o.v * 1e3, 3), "м/с"]); } return a; },
    busy: () => !!ev,
    snap: () => ({ ph: ph === "pad" ? "pad" : "run" }), load() {},
  };
} };

/* ======================= m02 — Сансрын станцын хөгжил ======================= */
/* Эх сурвалж: NASA NSSDCA (Salyut 1: 1971-032A, Skylab: 1973-027A, Mir: 1986-017A), NASA ISS Facts (2023), CMSA-гийн «Тяньгун»-ий танилцуулга.
   Масс, урт, даралтат эзлэхүүн, тойрог замын өндөр, хөөргөсөн / унасан огноо — эдгээр эх сурвалжаас.
   Ойролцоо (ой санамжаас): нарны зайн нийт талбай («Скайлэб» 165 м², «Мир» 430 м², «Тяньгун» 570 м²), системийн ашигт коэффициент η,
   ердийн цахилгаан ачаалал, агаарын үрэлтийн талбай. Агаарын нягтын загвар lab-sim-sfl.js m08-тай ижил (ρ₀ = 2.5×10⁻¹² кг/м³ @ 400 км, H = 58 км). */
const STATIONS = [
  { k: "iss", n: "ОУСС (1998 – )", s: "ОУСС", life: "1998.11.20 – одоо", m: 420, V: 916, crew: 7, h: 408, inc: 51.6, A: 2500, eta: 0.07, load: 80, drag: 1500, size: "109 × 73 м", x: 28, c: -8, R: 62 },
  { k: "salyut", n: "«Салют-1» (ЗХУ, 1971)", s: "Салют-1", life: "1971.04.19 – 1971.10.11", m: 18.4, V: 90, crew: 3, h: 222, inc: 51.6, A: 28, eta: 0.09, load: 1.2, drag: 40, size: "15.8 м × Ø4.15 м", x: -160, c: -5, R: 14 },
  { k: "skylab", n: "«Скайлэб» (АНУ, 1973)", s: "Скайлэб", life: "1973.05.14 – 1979.07.11", m: 77, V: 352, crew: 3, h: 435, inc: 50.0, A: 165, eta: 0.075, load: 6, drag: 150, size: "25.1 м × Ø6.6 м", x: -118, c: 4, R: 22 },
  { k: "mir", n: "«Мир» (ЗХУ/ОХУ, 1986)", s: "Мир", life: "1986.02.20 – 2001.03.23", m: 129.7, V: 350, crew: 3, h: 390, inc: 51.6, A: 430, eta: 0.07, load: 14, drag: 500, size: "19 × 31 × 27.5 м", x: -66, c: -3, R: 24 },
  { k: "tg", n: "«Тяньгун» (БНХАУ, 2021 – )", s: "Тяньгун", life: "2021.04.29 – одоо", m: 69, V: 340, crew: 3, h: 390, inc: 41.5, A: 570, eta: 0.1, load: 18, drag: 450, size: "37 × 55 м (3 модуль)", x: 128, c: 0, R: 34 },
];
function buildStations(S) {
  const T = S.T, h = S.hw, arrs = [], root = new T.Group(), RU = h.paint("#c8ccbc", 0.6), WH = h.M.white, AL = h.M.alu, DK = h.M.dark, ST = h.M.steel;
  const cx = (G, r, len, mat, x, y = 0, z = 0, r2) => put(G, h.cyl(r, len, mat, { r2, seg: 28 }), x, y, z, 0, 0, -PI / 2);          // +X тэнхлэгийн дагуух цилиндр (x → x + len)
  const cz = (G, r, len, mat, x, y, z, r2) => put(G, h.cyl(r, len, mat, { r2, seg: 28 }), x, y, z, PI / 2, 0, 0);                   // +Z
  const cy = (G, r, len, mat, x, y, z, r2) => put(G, h.cyl(r, len, mat, { r2, seg: 28 }), x, y, z);
  // нарны зайн далавч: dir — тулгуурын чиглэл; L урт, W өргөн, off — их биеэс зай. Тулгуураа тойрон эргэж Нарыг дагана.
  const wing = (G, pos, dir, L, W, off = 0.6, cols, rows) => { const o = new T.Group(), r = new T.Group(); o.position.set(pos[0], pos[1], pos[2]);
    if (dir === "+z") o.rotation.y = -PI / 2; else if (dir === "-z") o.rotation.y = PI / 2; else if (dir === "-x") o.rotation.y = PI; else if (dir === "+y") o.rotation.z = PI / 2; else if (dir === "-y") o.rotation.z = -PI / 2;
    o.add(r); G.add(o); put(r, h.panel(L, W, { cols: cols || Math.max(2, Math.round(L / 2.5)), rows: rows || 2 }), off + L / 2, 0, 0); put(r, h.cyl(0.07, off + L, ST, { seg: 8 }), 0, 0, -0.08, 0, 0, -PI / 2); arrs.push({ o, r, a: 0, qi: new T.Quaternion() }); return o; };
  const soyuz = (G, x, y, z, rot, prog) => { const s = new T.Group(); s.position.set(x, y, z); s.rotation.set(rot[0], rot[1], rot[2]); G.add(s); const gr = h.paint("#5d6b5b", 0.7), lt = h.paint("#d9dcd2", 0.6);
    put(s, h.ball(1.1, prog ? gr : lt), 0, 1.3, 0); put(s, h.cyl(0.4, 0.5, ST, { seg: 14 })); put(s, h.lathe([[0.75, 0], [1.08, 1.1], [1.1, 2.0]], gr, 24), 0, 2.4, 0); put(s, h.cyl(1.1, 2.3, lt, { seg: 24 }), 0, 4.4, 0); put(s, h.cyl(1.15, 0.5, DK, { seg: 24 }), 0, 6.5, 0); put(s, h.nozzle(0.12, 0.35, 0.5), 0, 7.4, 0).rotation.x = PI;
    for (const sg of [1, -1]) put(s, h.panel(3.6, 1.2, { cols: 3, rows: 1 }), sg * 3.0, 5.4, 0); return s; };

  /* ---- «Салют-1»: 15.8 м, Ø2.0 → 2.9 → 4.15 м ---- */
  { const g = new T.Group(); root.add(g); g.userData.k = "salyut";
    const a = new T.Group(); g.add(a); info(a, "Шилжих тасалгаа ба залгах зангилаа", "Урд талын Ø2 м тасалгаа: «Союз» хөлөг энд залгана. 1971 оны 6-р сард «Союз-11»-ийн 3 нисгэгч 23 хоног ажилласан — дэлхийн анхны станцын баг.");
    cx(a, 1.0, 3.0, RU, -7.9); cx(a, 0.55, 0.5, ST, -8.4); put(a, torus(S, 1.02, 0.05, ST), -6.4, 0, 0, 0, PI / 2, 0);
    const b = new T.Group(); g.add(b); info(b, "Ажлын тасалгаа", "Ø2.9 м ба Ø4.15 м хоёр хэсэг: удирдлагын самбар, «Орион-1» хэт ягаан дуран, дасгалын зам, унтлагын уут. Амьдрах эзлэхүүн 90 м³.");
    cx(b, 1.45, 3.8, RU, -4.9); cx(b, 1.45, 1.2, RU, -1.1, 0, 0, 2.075); cx(b, 2.075, 4.1, RU, 0.1); cx(b, 2.09, 0.2, DK, 0.1); cx(b, 2.09, 0.2, DK, 4.0); cy(b, 0.45, 1.1, DK, 1.6, 1.9, 0); put(b, h.box(0.8, 0.5, 0.8, AL), -3.0, 1.4, 0);
    for (let i = 0; i < 3; i++) put(b, torus(S, 1.47, 0.04, ST), -4.2 + i * 1.3, 0, 0, 0, PI / 2, 0);
    const c = new T.Group(); g.add(c); info(c, "Хөдөлгүүрийн тасалгаа", "«Союз»-ын үйлчилгээний хэсгээс гаралтай: тойрог замыг засах хөдөлгүүр, түлшний сав. Станц 175 хоног нисээд 1971.10.11-нд удирдлагатайгаар буулгагдсан.");
    cx(c, 1.1, 2.2, h.paint("#aab0a0", 0.6), 4.2); put(c, h.nozzle(0.2, 0.5, 0.8), 6.4, 0, 0, 0, 0, PI / 2); put(c, h.ball(0.5, ST), 6.3, 0, 0); cx(c, 1.15, 0.3, DK, 6.0);
    for (const sg of ["+z", "-z"]) { wing(a, [-6.4, 0, 0], sg, 3.6, 1.95, 1.0, 3, 1); wing(c, [5.2, 0, 0], sg, 3.6, 1.95, 1.1, 3, 1); }
    for (const z of [1, -1]) g.add(strut(S, [-7.5, 0.9, z * 0.4], [-9.2, 1.9, z * 1.4], 0.03, ST));
    info(soyuz(g, -8.4, 0, 0, [0, 0, PI / 2]), "«Союз-11» хөлөг", "Багийг хүргэсэн 3 суудалтай хөлөг. Буцах замд бүхээгийн даралт алдагдаж Добровольский, Волков, Пацаев нар амь үрэгдсэн — сансарт (100 км-ээс дээш) нас барсан цорын ганц тохиолдол."); }

  /* ---- «Скайлэб»: 25.1 м (CSM-тэй 36 м), Ø6.6 м ---- */
  { const g = new T.Group(); root.add(g); g.userData.k = "skylab";
    const o = new T.Group(); g.add(o); info(o, "Тойрог замын цех (OWS)", "Saturn V-ийн 3-р шатны (S-IVB) устөрөгчийн савыг амьдрах байр болгосон: Ø6.6 м, 2 давхар. Даралтат эзлэхүүн 352 м³ — нэг хүнд 117 м³. Хөөргөлтийн үед бичил солирын хаалт, нэг далавч нь тасарсан.");
    cx(o, 3.3, 14.7, WH, -14); cx(o, 3.32, 0.9, DK, 0.7); put(o, h.ball(3.0, WH), -14.0, 0, 0).scale.set(0.45, 1, 1);
    put(o, h.box(7.5, 0.06, 6.8, h.M.foil), -7.5, 3.45, 0); for (const z of [1, -1]) o.add(strut(S, [-3.6, 3.3, 0], [-11, 3.5, z * 3.3], 0.04, ST));
    wing(o, [-6, 0, 0], "+z", 9.4, 8.2, 3.6, 3, 4); put(o, h.box(1.6, 0.5, 0.5, ST), -6, 0, -3.5);
    const am = new T.Group(); g.add(am); info(am, "Агаарын шлюз ба залгах адаптер (AM / MDA)", "Сансарт гарах шлюз, цахилгаан, холбооны удирдлага; урд талын олон талт адаптерт «Аполло» хөлөг залгаж, Нарны дурангийн удирдлагын самбар байрлана.");
    cx(am, 3.3, 2.4, WH, 1.6, 0, 0, 1.6); cx(am, 1.6, 3.2, h.M.silver, 4.0); cx(am, 1.5, 5.2, WH, 7.2); cy(am, 0.75, 1.0, ST, 10.6, -2.4, 0); for (let i = 0; i < 4; i++) put(am, h.ball(0.5, h.M.gold), 4.6 + (i % 2) * 1.6, i < 2 ? 1.9 : -1.9, 0.9);
    const atm = new T.Group(); atm.position.set(8.2, 5.6, 0); g.add(atm); info(atm, "«Аполло» дурангийн суурь (ATM)", "Нарыг рентген, хэт ягаан, үзэгдэх гэрэлд ажигласан 8 багаж. Дөрвөн далавч нарны зай нь «салхин тээрэм» хэлбэртэй. 3 баг нийт 171 хоног ажиллаж 127 000 гаруй Нарны зураг авсан.");
    put(atm, h.cyl(1.55, 3.6, WH, { seg: 8 }), 0, -1.0, 0); put(atm, h.cyl(1.2, 0.15, DK, { seg: 8 }), 0, 2.6, 0); put(atm, h.truss(3.4, 2.6, AL, 3), 0, -4.3, 0);
    for (let k = 0; k < 4; k++) { const w = new T.Group(); w.position.y = 0.6; w.rotation.y = k * PI / 2 + PI / 4; atm.add(w); wing(w, [1.2, 0, 0], "+x", 12.4, 2.6, 0.4, 5, 2).rotation.x = -PI / 2; }
    const cs = buildCSM(S); cs.g.rotation.z = PI / 2; cs.g.position.set(20.0, 0, 0); g.add(cs.g); info(cs.g, "«Аполло» хөлөг (CSM)", "3 нисгэгчийг хүргэж, буцаасан хөлөг. Гурван баг 28, 59, 84 хоног ажилласан (1973–1974)."); }

  /* ---- «Мир»: суурь блок + «Квант-1, -2», «Кристалл», «Спектр», «Природа» ---- */
  { const g = new T.Group(); root.add(g); g.userData.k = "mir";
    const c = new T.Group(); g.add(c); info(c, "Суурь блок (1986)", "«Салют»-ын залгамж: амьдрах, удирдах хэсэг. Урд талын бөмбөлөг зангилаа нь 5 залгах боомттой — модулиар өргөтгөх станцын анхны жишээ. 15 жил нисэж, 12 орны 104 хүн ажилласан.");
    cx(c, 2.075, 7.7, RU, -6.5); cx(c, 1.45, 3.4, RU, 1.2, 0, 0); cx(c, 2.075, 0.8, RU, 0.6, 0, 0, 1.45); put(c, h.ball(1.15, RU), 5.6, 0, 0); cx(c, 2.09, 0.2, DK, -6.5);
    for (const sg of ["+z", "-z"]) wing(c, [2.6, 0, 0], sg, 13, 2.9, 1.6, 6, 2); wing(c, [2.6, 0, 0], "+y", 10.5, 2.6, 1.6, 5, 2);
    const k1 = new T.Group(); g.add(k1); info(k1, "«Квант-1» (1987)", "Астрофизикийн модуль: рентген дурангууд, станцын чиглэлийг барих гироскоп (гиродин). Дээр нь «Софора» ферм.");
    cx(k1, 2.075, 5.8, h.paint("#b9bda8", 0.6), -12.4); put(k1, h.truss(14, 0.8, AL, 14), -10, 2.0, 0); put(k1, h.box(1.2, 0.8, 1.2, ST), -10, 16, 0);
    const rad = (n, d, dir, col, arr) => { const m = new T.Group(); g.add(m); info(m, n, d); const s = dir[0] === "y" ? 1 : 0, sg = dir[1];
      if (s) { cy(m, 2.1, 11.4, col, 5.6, sg > 0 ? 1.1 : -12.5, 0); cy(m, 1.2, 1.2, DK, 5.6, sg > 0 ? 12.5 : -13.7, 0); } else { cz(m, 2.1, 11.4, col, 5.6, 0, sg > 0 ? 1.1 : -12.5); cz(m, 1.2, 1.2, DK, 5.6, 0, sg > 0 ? 12.5 : -13.7); }
      for (const a of arr) wing(m, s ? [5.6, sg * a[0], 0] : [5.6, 0, sg * a[0]], s ? a[1] : a[2], a[3], a[4], 2.3); return m; };
    rad("«Квант-2» (1989)", "Сансарт гарах том шлюз, шүршүүр, амьдрал тэтгэх нэмэлт систем.", ["y", 1], h.paint("#cfd2c4", 0.6), [[6, "+z", "+z", 9, 2.6], [6, "-z", "-z", 9, 2.6]]);
    rad("«Кристалл» (1990)", "Материал судлалын зуух, биотехнологи; «Шаттл» залгах боомт.", ["y", -1], h.paint("#c4c8b6", 0.6), [[9, "+z", "+z", 7, 2.4]]);
    rad("«Спектр» (1995)", "Дэлхийн агаар мандлыг судлах модуль. 1997 онд «Прогресс» хөлөг мөргөж цоорсон — багийнхан таглаж амь гарсан.", ["z", 1], h.paint("#d5d7cb", 0.6), [[8, "+y", "+y", 10, 2.6], [8, "-y", "-y", 10, 2.6], [11, "+y", "+x", 6, 2.2], [11, "-y", "-x", 6, 2.2]]);
    rad("«Природа» (1996)", "Дэлхийг алсаас тандах радар, спектрометр. Станцын сүүлчийн модуль.", ["z", -1], h.paint("#c9ccbd", 0.6), []);
    info(soyuz(g, 6.8, 0, 0, [0, 0, -PI / 2]), "«Союз-ТМ»", "Багийн хөлөг — аврах завь."); info(soyuz(g, -12.4, 0, 0, [0, 0, PI / 2], true), "«Прогресс» ачааны хөлөг", "Түлш, ус, хоол хүргэж, хөдөлгүүрээрээ станцын тойрог замыг өргөнө. 2001.03.23-нд «Мир»-ийг Номхон далайд буулгасан."); }

  /* ---- ОУСС (хялбаршуулсан; ферм Z тэнхлэгээр) ---- */
  { const g = new T.Group(); root.add(g); g.userData.k = "iss";
    const ru = new T.Group(); g.add(ru); info(ru, "Оросын сегмент: «Заря», «Звезда»", "«Заря» (1998.11.20) — станцын анхны модуль; «Звезда» (2000) — амьдрал тэтгэх, удирдлага, тойрог замыг өргөх хөдөлгүүр.");
    cx(ru, 2.05, 13.1, RU, -33); cx(ru, 2.05, 12.6, RU, -19.6); put(ru, h.ball(1.9, RU), -19.8, 0, 0); for (const sg of ["+z", "-z"]) { wing(ru, [-27, 0, 0], sg, 13, 3.4, 2.2, 6, 2); wing(ru, [-13, 0, 0], sg, 9, 3, 2.2, 4, 2); }
    info(soyuz(g, -33, 0, 0, [0, 0, PI / 2], true), "«Прогресс»", "Ачааны хөлөг; станцын тойрог замыг өргөнө."); info(soyuz(g, -27, -2.05, 0, [0, 0, PI]), "«Союз»", "Багийн хөлөг — аврах завь.");
    const us = new T.Group(); g.add(us); info(us, "АНУ, Европ, Японы модулиуд", "«Юнити», «Дестини» лаборатори, «Гармони»; «Колумбус» (ЕСА), «Кибо» (Япон), «Квест» шлюз, «Транквилити» ба «Купола». Нийт даралтат эзлэхүүн 916 м³ — 7 хүний багт нэг хүнд 131 м³.");
    cx(us, 2.3, 5.5, AL, -6.9); cx(us, 2.15, 8.5, AL, -1.2); cx(us, 2.2, 7.2, AL, 7.4); cz(us, 2.24, 6.9, AL, 11, 0, 2.2); cz(us, 2.2, 11.2, h.M.silver, 11, 0, -13.4); cy(us, 2.2, 4.2, h.M.silver, 11, 2.1, -9); put(us, h.box(5, 0.7, 5.6, AL), 11, -0.9, -16.4);
    cz(us, 2.0, 5.6, AL, -4.2, 0, 2.3); cz(us, 2.24, 6.7, AL, -4.2, 0, -9); put(us, h.lathe([[1.45, 0], [1.4, -0.6], [0.8, -1.4], [0, -1.5]], DK), -4.2, -2.2, -6.5);
    const dr = new T.Group(); dr.position.set(14.7, 0, 0); dr.rotation.z = -PI / 2; g.add(dr); put(dr, h.lathe([[1.0, 0], [1.4, 0.5], [1.85, 2.9]], WH)); put(dr, h.cyl(1.85, 3.6, WH), 0, 2.9, 0); info(dr, "«Драгон» хөлөг", "4 хүний багийн хөлөг (SpaceX).");
    const tr = new T.Group(); g.add(tr); info(tr, "Үндсэн ферм ба нарны зай", "109 м ферм, 8 далавч нарны зай (тус бүр 34 × 12 м, нийт ≈ 2 500 м²): 84–120 кВт. Далавчнууд хоёр тэнхлэгээр эргэж Нарыг дагана.");
    put(tr, h.truss(108, 4.4, AL, 27), 3, 5.4, -54, PI / 2, 0, 0); put(tr, h.box(3, 3, 5, AL), 3, 1.8, 0); for (const z of [-22, -8, 9, 23]) put(tr, h.box(3, 1.2, 4, WH), 3, 7.6, z);
    for (const z of [-51, -37, 37, 51]) for (const d of ["+y", "-y"]) wing(tr, [3, 5.4, z], d, 33, 11.6, 3, 12, 4);
    for (const sg of [1, -1]) { for (let i = 0; i < 3; i++) put(tr, h.box(23, 0.08, 3.3, h.paint("#f6f8fa", 0.3)), -10, 5.0, sg * (11.5 + i * 3.6), (i - 1) * 0.3 * sg, 0, 0); put(tr, h.box(13, 0.08, 3.3, h.paint("#f6f8fa", 0.3)), -4, 5.4, sg * 44, 0.2, 0, 0); }
    put(g, h.cyl(0.18, 8, WH), 6, 7.6, 3, 0, 0, -0.9); put(g, h.cyl(0.18, 8, WH), 6, 12.6, 9.3, -1.3, 0, 0); put(g, h.ball(0.35, ST), 6, 12.6, 9.3); }

  /* ---- «Тяньгун»: «Тяньхэ» + «Вэньтянь», «Мэнтянь» (T хэлбэр) ---- */
  { const g = new T.Group(); root.add(g); g.userData.k = "tg";
    const th = new T.Group(); g.add(th); info(th, "«Тяньхэ» суурь модуль (2021.04.29)", "16.6 м, 22.5 т: удирдлага, амьдрах байр (3 унтлагын тасаг), 5 боомттой зангилаа, 10 м робот гар.");
    put(th, h.ball(1.45, WH), 7.0, 0, 0); cx(th, 1.4, 3.3, WH, 2.6); cx(th, 1.4, 1.0, WH, 1.6, 0, 0, 1.4); cx(th, 2.1, 0.9, WH, 1.7, 0, 0, 1.4); cx(th, 2.1, 10.1, WH, -8.4); cx(th, 2.12, 0.25, DK, -8.4); cx(th, 2.12, 0.25, DK, 0.5); cx(th, 1.4, 1.0, AL, -9.4);
    for (const sg of ["+z", "-z"]) wing(th, [-5.5, 0, 0], sg, 12.6, 5.2, 2.4, 6, 2); put(th, h.cyl(0.14, 5.2, WH, { seg: 10 }), 3, 1.5, 0.8, 0, 0, -1.1); put(th, h.cyl(0.14, 5, WH, { seg: 10 }), 7.6, 3.9, 0.8, 0, 0, 0.9); put(th, h.dish(0.6, 0.2, WH), -7, 2.4, 0);
    const lab = (n, d, sg) => { const m = new T.Group(); g.add(m); info(m, n, d); cz(m, 2.1, 9.6, WH, 7.0, 0, sg > 0 ? 1.3 : -10.9); cz(m, 1.5, 5.0, AL, 7.0, 0, sg > 0 ? 10.9 : -15.9); cz(m, 2.12, 0.25, DK, 7.0, 0, sg * 6);
      put(m, h.truss(3.2, 1.6, AL, 3), 7.0, 0, sg > 0 ? 15.9 : -19.1, PI / 2, 0, 0); for (const d2 of ["+x", "-x"]) wing(m, [7.0, 0, sg * 17.6], d2, 26, 4.3, 1.4, 12, 2); return m; };
    lab("«Вэньтянь» лаборатори (2022.07.24)", "17.9 м, 23 т: амьдрал судлал, нөөц удирдлага, сансарт гарах шлюз. Уян нарны зайн далавч тус бүр ≈ 27 м урт.", 1);
    lab("«Мэнтянь» лаборатори (2022.10.31)", "17.9 м, 23 т: бичил таталцлын физик, шингэн, шаталт, хэт хүйтэн атомын туршилт; ачааны шлюз.", -1);
    info(soyuz(g, 8.45, 0, 0, [0, 0, -PI / 2]), "«Шэньжоу» хөлөг", "3 хүний багийн хөлөг; баг 6 сар тутам солигдоно."); info(soyuz(g, -9.4, 0, 0, [0, 0, PI / 2], true), "«Тяньжоу» ачааны хөлөг", "6.5 т хүртэл ачаа, түлш хүргэнэ."); }
  for (const g of root.children) { const st = STATIONS.find((s) => s.k === g.userData.k); g.position.x = st.x; }
  return { root, arrs };
}
MODES.m02 = { title: "Сансрын станцын хөгжил", scene: { unit: 1, hardware: true, sky: { mw: 0.6 }, fly: { max: 90 }, far: 260000, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  phoneCard(S);
  const T = S.T, R = S.V.root, RE = 6371, MU = 398600.4418, SC = 1.361, HS = 58, CD = 2.2;
  const earth = S.planet("earth", { r: RE, pos: [0, -RE - 408, 0], nav: false, label: false, pole: [0.25, 0.2, 1] }), sunB = hwSun(S, 150000, 1), sd = hwSunDir(S), I0 = sd.dl ? sd.dl.intensity : 1, col0 = sd.dl ? sd.dl.color.clone() : null, warm = new T.Color("#ff9a55");
  const st = buildStations(S); R.add(st.root); pickInfo(S, () => X.step(0));
  for (const s of STATIONS) s.tg = S.target({ k: s.k, n: s.s, pos: [s.x + s.c, 0, 0], r: s.R });
  st.root.updateWorldMatrix(true, true); for (const a of st.arrs) { a.o.getWorldQuaternion(a.qi).invert(); }
  let cur = STATIONS[0], g = 0.6, tS = 0, lit = 1, P = 0, cosA = 1, meas = null, last = null, nrow = 0, lastP = -1; const sv = new T.Vector3(), sl = new T.Vector3(), done = new Set();
  const hk = () => +X.p.h || cur.h, per = (h) => TAU * Math.sqrt(Math.pow(RE + h, 3) / MU), beta = () => (+X.p.beta || 0) * D2R;
  const kLim = (h) => Math.sqrt(h * h + 2 * RE * h) / (RE + h), fEcl = (h, b) => { const q = kLim(h) / Math.cos(b); return q >= 1 ? 0 : Math.acos(q) / PI; };
  const rho = (z) => 2.5e-12 * Math.pow((+X.p.f107 || 150) / 150, 2) * Math.exp(-(z - 400) / HS);
  // өргөхгүй бол 150 км хүртэл унах хугацаа (жил): dh/dt = −ρ·√(μa)·C_d·A/m
  function lifeY(s, h0) { let h = h0, d = 0; while (h > 150 && d < 36500) { const a = (RE + h) * 1e3, rate = rho(h) * Math.sqrt(3.986004418e14 * a) * CD * s.drag / (s.m * 1e3) * 86400 / 1e3, dt = Math.min(20, Math.max(0.02, 0.5 / rate)); h -= rate * dt; d += dt; } return d / 365.25; }
  const cosMode = (el, cg, cb) => (X.p.track === "two" ? 1 : X.p.track === "one" ? cb : Math.max(0, cg * cb));
  S.clock.text = () => "Тойрог замын цаг: " + fmt.num(wrap(g) / TAU * per(hk()) / 60, 3) + " мин<small>" + (lit > 0.5 ? "нарны гэрэлд" : "Дэлхийн сүүдэрт") + (meas ? " · хэмжиж байна" : "") + "</small>";
  function card() { const s = cur, h = hk(), f = fEcl(h, beta()); S.card("<h5>" + esc(s.n) + "</h5><table>" + row2("Ажилласан", s.life) + row2("Масс", fmt.num(s.m, 4) + " т") + row2("Хэмжээ", s.size) + row2("Даралтат эзлэхүүн", s.V + " м³ (" + s.crew + " хүн → " + Math.round(s.V / s.crew) + " м³/хүн)") + row2("Тойрог зам", s.h + " км, " + s.inc + "°") + row2("Нарны зай", fmt.num(s.A, 4) + " м² → оргил " + fmt.num(SC * s.A * s.eta, 3) + " кВт") + row2("Сүүдрийн хувь (онол)", (f * 100).toFixed(1) + " %") + row2("Өргөхгүй бол унах", (lifeY(s, h) > 99 ? "> 100" : fmt.num(lifeY(s, h), 2)) + " жил") + "</table><small>Модуль дээр дарж тайлбарыг унш</small>"); }
  function frame(sec) { S.frame({ center: [cur.x + cur.c, 0, 0], w: cur.R * 2.5, h: cur.R * 1.6, dir: [0.5, 0.42, 0.76] }, sec); }
  function sunAt() { const b = beta(), cg = Math.cos(g), cb = Math.cos(b); sv.set(Math.sin(g) * cb, cg * cb, Math.sin(b)); const k = kLim(hk()), el = cg * cb + k;   // el > 0: Нар Дэлхийн ирмэгээс дээш
    lit = sstep(-0.006, 0.006, el); sd.set(sv.x, sv.y, sv.z); sunB.pos.copy(sv).multiplyScalar(150000);
    if (sd.dl) { sd.dl.intensity = I0 * (0.02 + 0.98 * lit); sd.dl.color.copy(col0).lerp(warm, 1 - sstep(0, 0.12, el)); }
    cosA = cosMode(el, cg, cb); P = SC * cur.A * cur.eta * cosA * lit;
    for (const a of st.arrs) { let ang = 0; if (X.p.track !== "fix") { sl.copy(sv).applyQuaternion(a.qi); ang = Math.atan2(-sl.y, sl.z); } else { sl.set(0, 1, 0).applyQuaternion(a.qi); ang = Math.atan2(-sl.y, sl.z); } a.r.rotation.x = ang; }
    earth.pos.y = -RE - hk(); earth.spin(-g); }
  function finish() { const s = cur, h = meas.h, T0 = per(h), f = fEcl(h, meas.b), Pav = meas.E / (T0 / 3600), load = meas.load, bal = (Pav - load) * T0 / 3600, id = s.k + "/" + h + "/" + Math.round(meas.b * R2D) + "/" + X.p.track + "/" + load;
    const bd = Math.round(meas.b * R2D); last = { dark: meas.dark / 60, f, Pav, bal }; meas = null; if (done.has(id)) { X.note("Сүүдэр " + last.dark.toFixed(1) + " мин. Энэ тохиргоо хүснэгтэд бий."); return; } done.add(id);
    X.row([s.s, h, bd, +last.dark.toFixed(1), +(f * 100).toFixed(1), +Pav.toFixed(Pav < 10 ? 2 : 1), load, +bal.toFixed(bal > -10 && bal < 10 ? 2 : 1), Math.round(s.V / s.crew), +lifeY(s, h).toFixed(2)]); nrow++; X.step(2);
    if (Math.abs(+X.p.beta) > 60) X.step(3);
    if (nrow >= 3) X.result("Нам тойрог замын станц тойрог бүрийн (≈ 90 мин) <b>35–40 %-ийг Дэлхийн сүүдэрт</b> өнгөрөөнө: сүүдрийн хувь f = arccos(√(h² + 2Rh) / ((R + h)·cos β)) / π. β өнцөг ≈ 70°-аас их болоход сүүдэр алга болж станц тасралтгүй нарлана. Иймээс нарны зайн дундаж чадал оргилынхоо ≈ 60 %-иас хэтрэхгүй, сүүдрийн хугацаанд батарей ажиллана. Станцууд 50 жилд масс нь 18 т → 420 т, нэг хүнд ногдох эзлэхүүн 30 → 131 м³, чадал ≈ 2 → 100 кВт болж өссөн. Нам тойрог замд агаарын үрэлт жижиг ч тасралтгүй: «Скайлэб» (435 км) нарны идэвх таамагласнаас өндөр байснаас 1979.07.11-нд унасан."); }
  return {
    goal: "Түүхэн 5 станцыг <b>бодит хэмжээгээр нь зэрэгцүүлэн</b> судалж, тойрог замын <b>сүүдрийн хугацааг секунд хэмжигчээр хэмжин</b> нарны зайн дундаж чадал, цахилгааны балансыг тооцно. Сүүдрийн хувь тойрог замын өндөр ба β өнцгөөс хэрхэн хамаарахыг, станц бүрийн нэг хүнд ногдох эзлэхүүн, өргөхгүй бол унах хугацааг харьцуулна.",
    kit: ["«Салют-1», «Скайлэб», «Мир», ОУСС, «Тяньгун» — 1:1 масштабын загвар (нэг эгнээнд, 1 нэгж = 1 м)", "Нар (тойрог замын дагуу мандаж, жаргана), доор Дэлхий", "Гэрлийн мэдрэгч + секунд хэмжигч, чадал хэмжигч", "График: нарны зайн чадал P(t) ба ачаалал"],
    theory: "Нарны тогтмол S = 1 361 Вт/м². Нарны зайн чадал: <b>P = S·A·η·cos θ</b> (θ — гэрлийн тусгалын өнцөг; сүүдэрт P = 0).<br>Тойрох үе T = 2π√((R+h)³/GM). Станц Дэлхийн сүүдрээр өнгөрөх хугацааны хувь: <b>f = arccos(√(h²+2Rh) / ((R+h)·cos β)) / π</b>, β — Нарны чиглэл ба тойрог замын хавтгайн хоорондох өнцөг. β &gt; arcsin(R/(R+h)) ≈ 70° үед сүүдэр байхгүй.<br>Дундаж чадал ≈ P<sub>оргил</sub>·(1 − f)·⟨cos θ⟩. Баланс = (P<sub>дундаж</sub> − ачаалал)·T; сөрөг бол батарей цэнэггүй болно.<br>Агаарын үрэлт: dh/dt = −ρ·√(GM·a)·C<sub>d</sub>A/m, ρ ∝ e<sup>−h/58 км</sup>·(F10.7/150)² — нам, хөнгөн, том талбайтай станц хурдан унана.",
    safety: "Станцуудыг харьцуулахын тулд нэг тойрог замд зэрэгцүүлэн тавьсан (бодитоор өөр өөр цаг үе, өндөрт ниссэн). Дэлхийг 1:1000 масштабаар ойртуулсан тул станцаас холдоход харагдац гажна. Нарны зайн талбай, ашигт коэффициент, ердийн ачаалал, үрэлтийн талбай — ойролцоо утга; агаарын нягтын загвар хялбаршуулсан. Загваруудын жижиг эд анги бүдүүвчилсэн.",
    steps: ["Станц бүрийг сонгож эргэн тойронд нь нис; модуль дээр дарж тайлбарыг унш. «Бүгдийг харах» товчоор хэмжээг харьцуул.", "«Сүүдрийг хэмжих» товчийг дарж нэг бүтэн тойргийг хүлээ: сүүдрийн хугацаа, дундаж чадал хүснэгтэд бичигдэнэ.", "Өөр 2–3 станцад давтаж нэг хүнд ногдох эзлэхүүн, чадлыг харьцуул.", "β өнцгийг 30°, 60°, 75° болгож сүүдрийн хугацаа хэрхэн өөрчлөгдөхийг хэмж.", "Нарны зайг «тогтмол чиглэл» болгож дундаж чадал хэд дахин буурахыг хар; ачааллыг өөрчилж балансыг эерэг байлга.", "Нарны идэвх (F10.7)-ийг 70 ба 250 болгож «Скайлэб»-ийн унах хугацааг картаас харьцуул."],
    params: [
      { k: "stn", n: "Станц", opts: STATIONS.map((s) => [s.k, s.n]), v: "iss" },
      { k: "h", n: "Тойрог замын өндөр", u: "км", min: 200, max: 600, step: 1, v: 408 },
      { k: "beta", n: "β өнцөг (Нар – тойрог замын хавтгай)", u: "°", min: 0, max: 80, step: 1, v: 20 },
      { k: "track", n: "Нарны зайн чиглүүлэлт", opts: [["two", "Нарыг бүрэн дагах (2 тэнхлэг)"], ["one", "Нэг тэнхлэгээр дагах (cos β алдагдал)"], ["fix", "Тогтмол чиглэл (зенит рүү)"]], v: "two" },
      { k: "load", n: "Цахилгаан ачаалал", u: "кВт", min: 0.5, max: 150, step: 0.5, v: 80 },
      { k: "f107", n: "Нарны идэвх (F10.7)", u: "", min: 70, max: 250, step: 10, v: 150 },
      { k: "rate", n: "Цагийн хурд", opts: [[720, "1 с = 12 мин"], [120, "1 с = 2 мин"], [20, "1 с = 20 с"], [2400, "1 с = 40 мин"]], v: 720 },
    ],
    actions: [{ k: "meas", n: "Сүүдрийг хэмжих (1 тойрог)", pri: true, icon: "timer" }, { k: "all", n: "Бүгдийг харах", icon: "eye" }],
    chart: { x: "Хугацаа, мин", y: "Чадал, кВт", type: "line", series: [{ n: "Нарны зайн чадал P(t)", c: "#f59e0b" }, { n: "Ачаалал", c: "#64748b" }] },
    cols: ["Станц", "h, км", "β, °", "Сүүдэр, мин (хэмжсэн)", "Сүүдэр, % (онол)", "P дундаж, кВт", "Ачаалал, кВт", "Баланс, кВт·ц/тойрог", "V/хүн, м³", "Унах хугацаа, жил"],
    reset() { cur = STATIONS.find((s) => s.k === X.p.stn) || STATIONS[0]; g = 0.6; tS = 0; meas = null; last = null; nrow = 0; lastP = -1; done.clear(); sunAt(); card(); frame(0); },
    onParam(k) {
      if (k === "stn") { cur = STATIONS.find((s) => s.k === X.p.stn) || STATIONS[0]; X.setParam("h", cur.h); X.setParam("load", cur.load); meas = null; frame(0.9); card(); X.step(0); }
      else if (k === "h" || k === "beta" || k === "f107") { if (meas && k !== "f107") { meas = null; X.note("Тохиргоо өөрчлөгдсөн тул хэмжилт цуцлагдлаа."); } card(); }
      else if (k === "track" && meas) { meas = null; X.note("Тохиргоо өөрчлөгдсөн тул хэмжилт цуцлагдлаа."); }
    },
    onAction(k) {
      if (k === "all") { S.frame({ center: [-10, 0, 0], w: 360, h: 130, dir: [0.25, 0.5, 0.83] }, 0.9); return; }
      if (meas) { X.note("Хэмжилт явагдаж байна — бүтэн тойрог дуустал хүлээнэ үү."); return; }
      meas = { t0: tS, dark: 0, E: 0, h: hk(), b: beta(), load: +X.p.load }; X.plotClear(); lastP = -1; X.step(1);
    },
    tick(dt) {
      let rem = dt * (+X.p.rate || 720); const T0 = per(hk()), w = TAU / T0;
      while (rem > 1e-6) { const d = Math.min(rem, 12); rem -= d; g += w * d; tS += d; sunAt();
        if (meas) { if (lit < 0.5) meas.dark += d; meas.E += P * d / 3600; const el = tS - meas.t0, pi = Math.floor(el / (T0 / 90)); if (pi !== lastP) { lastP = pi; X.plot(0, +(el / 60).toFixed(2), +P.toFixed(2)); X.plot(1, +(el / 60).toFixed(2), meas.load); }
          if (el >= T0) { finish(); break; } } }
    },
    read() { const h = hk(), T0 = per(h); return [["Тойрох үе T", fmt.num(T0 / 60, 4), "мин"], ["Гэрэлтүүлэг", lit > 0.99 ? "нар" : lit < 0.01 ? "сүүдэр" : "хагас сүүдэр", ""], ["Нарны зайн чадал", fmt.num(P, 3), "кВт"], ["cos θ", cosA.toFixed(2), ""], ["Сүүдрийн хувь (онол)", (fEcl(h, beta()) * 100).toFixed(1), "%"], ["Хэмжсэн сүүдэр", last ? last.dark.toFixed(1) : meas ? "…" : "—", "мин"]]; },
    busy: () => !!meas,
    snap: () => ({ g, tS }), load(s) { if (Number.isFinite(s.g) && Number.isFinite(s.tS)) { g = s.g; tS = s.tS; sunAt(); } },
  };
} };

/* ======================= m03 — Сарны судалгааны ирээдүй (өмнөд туйлын бааз) ======================= */
/* Нарны геометр: Сарны тэнхлэгийн эклиптикт хазайлт 1.54° (IAU), синодын сар 29.5306 хоног, туйлын «улирлын» жил (драконы жил) 346.62 хоног.
   Дэлхийн либраци: өргөрөгөөр ±6.68° (27.212 хоног), уртрагаар ±7.9° (27.555 хоног). Gateway-н NRHO: перилун ≈ 3 366 км, аполун ≈ 70 000 км, үе 6.56 хоног
   (NASA «NRHO white paper», 2019) — энд Кеплерийн эллипсээр ойролцоолсон.
   Газрын гадарга: LOLA-гийн өндрийн өгөгдөл биш — тогоонуудыг ой санамжийн ойролцоо координат, диаметрээр (IAU Gazetteer), гүнийг Пайкийн (1977) хамаарлаар
   үүсгэсэн синтетик загвар. Цэгүүд: Шеклтоны ирмэг 89.78°ө.ө. 204.27°з.у., холбох хяр 89.45°ө.ө. 222.69°з.у. (Mazarico нар, Icarus 211, 2011 — тэнд гэрэлтүүлэг 86–89 %).
   LCROSS (2009, Кабеус): реголитын 5.6 ± 2.9 % нь ус (Colaprete нар, Science 330, 2010). Ирээдүйн хөтөлбөрүүд төлөвлөгөө / концепцийн шатанд. */
const POLE_CR = [["Шеклтон", 89.67, 129.78, 21], ["де Жерлаш", 88.5, -87.1, 32.4], ["Шумейкер", 88.1, 44.9, 51.8], ["Хауорт", 87.45, -5.0, 51.4], ["Фаустини", 87.3, 77.0, 39], ["Свердруп", 88.5, -152.0, 35], ["Слейтер", 88.08, 111.3, 25], ["Нобиле", 85.2, 53.5, 73], ["Кабеус", 85.3, -42.1, 100], ["Амундсен", 84.5, 82.8, 103], ["Малаперт", 84.9, 12.9, 69]];
const POLE_MT = [["Малапертын уул", 86.0, 0.0, 5.5, 16], ["Мутон уул", 84.6, 31.0, 6.5, 28], ["холбох хяр", 89.45, 222.69, 1.6, 7], ["хяр", 89.1, 240, 1.2, 9], ["Шеклтоны ирмэг", 89.78, 204.27, 0.6, 3]];
const POLE_SITES = [
  { k: "ridge", n: "Шеклтон – де Жерлашийн холбох хяр", sl: "Холбох хяр", lat: 89.45, lon: 222.69, pk: 2 },
  { k: "rim", n: "Шеклтон тогооны ирмэг", sl: "Ирмэг", lat: 89.78, lon: 204.27, pk: 2 },
  { k: "mal", n: "Малапертын уулын оргил", sl: "Малапертын уул", lat: 86.0, lon: 0, pk: 3 },
  { k: "mou", n: "Мутон уул (Лейбниц β)", sl: "Мутон уул", lat: 84.6, lon: 31, pk: 3 },
  { k: "plain", n: "Тэгш тал (87° ө.ө., 160° з.у.)", sl: "Тэгш тал", lat: 87, lon: 160, pk: 0 },
  { k: "floor", n: "Шеклтоны ёроол (мөнхийн сүүдэр)", sl: "Шеклтон (ёроол)", lat: 89.67, lon: 129.78, pk: 0 },
];
function buildMoonBase(S) {
  const T = S.T, h = S.hw, g = new T.Group(), reg = h.paint("#77736c", 0.95), wh = h.M.white;
  
  for (const z of [-9, 9]) { put(g, h.tank(4, 22, wh), -18, 4, z, 0, 0, PI / 2).position.set(-7, 4, z); put(g, h.box(24, 5, 6.5, reg), -18, -0.2, z + (z > 0 ? 5 : -5)); }
  put(g, h.cyl(2.2, 12, h.M.alu, { seg: 20 }), -18, 4, -6, PI / 2, 0, 0); put(g, h.ball(7.5, h.paint("#d9d4c6", 0.7)), 6, 0.5, 0).scale.set(1, 0.72, 1); put(g, h.cyl(7.8, 1.2, reg, { seg: 28 }), 6, 0, 0);
  put(g, h.cyl(1.4, 5, h.M.alu, { seg: 16 }), -2, 3.2, 0, 0, 0, PI / 2);
  // буух хөлөг (өндөр, 4 хөлтэй)
  const ld = new T.Group(); ld.position.set(38, 0, -22); g.add(ld); put(ld, h.cyl(4.5, 26, wh, { seg: 28 }), 0, 6, 0); put(ld, h.cone(4.5, 8, wh, { seg: 28 }), 0, 32, 0); put(ld, h.cyl(4.6, 1.2, h.M.dark, { seg: 28 }), 0, 14, 0); put(ld, h.nozzle(0.6, 1.5, 2.2), 0, 6, 0);
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.6, c = Math.cos(a), s = Math.sin(a); ld.add(strut(S, [c * 4.4, 9, s * 4.4], [c * 9, 0.2, s * 9], 0.35, h.M.alu)); put(ld, h.cyl(1.3, 0.3, h.M.alu, { seg: 14 }), c * 9, 0, s * 9); }
  for (const sg of [1, -1]) put(ld, h.panel(3, 9, { cols: 1, rows: 3 }), sg * 4.7, 20, 0, 0, PI / 2, 0);
  // босоо нарны зайн мачт (өндөр нь параметр): mast — Y тэнхлэгээр эргэж Нарыг дагана
  const mast = new T.Group(), mk = new T.Group(); mast.position.set(-4, 0, 30); g.add(mast); mast.add(mk); put(mk, h.truss(50, 1.6, h.M.alu, 16)); put(mk, h.panel(14, 30, { cols: 4, rows: 8 }), 0, 33, 0.9); put(mk, h.box(3, 1.2, 3, h.M.steel));
  const mast2 = new T.Group(), mk2 = new T.Group(); mast2.position.set(-34, 0, 26); g.add(mast2); mast2.add(mk2); put(mk2, h.truss(50, 1.6, h.M.alu, 16)); put(mk2, h.panel(14, 30, { cols: 4, rows: 8 }), 0, 33, 0.9);
  // ISRU: мөс хайлуулах, электролиз, савнууд
  const is = new T.Group(); is.position.set(30, 0, 24); g.add(is); put(is, h.box(9, 5, 6, h.M.alu)); put(is, h.cyl(1.2, 9, h.M.steel, { seg: 14 }), -3, 5, 0); for (let i = 0; i < 3; i++) put(is, h.ball(3.2, i === 1 ? h.M.silver : wh), 9 + i * 7, 3.4, 0); for (let i = 0; i < 3; i++) put(is, h.cyl(0.9, 1.2, h.M.steel, { seg: 10 }), 9 + i * 7, 0, 0);
  put(is, h.box(1.2, 0.3, 16, h.M.steel), 0, 0.2, 11, 0.12, 0, 0); for (const z of [-5, 5]) put(is, h.box(10, 5, 0.15, h.paint("#f6f8fa", 0.3)), 0, 5, z, 0, 0, 0);
  // ровер, антенн, гэрэл
  const rv = new T.Group(); rv.position.set(16, 0, -30); rv.rotation.y = 0.5; g.add(rv); put(rv, h.box(7, 2.6, 3.4, wh), 0, 1.5, 0); put(rv, h.box(2.2, 1.6, 3.0, h.M.glass), 3.2, 2.4, 0); for (const x of [-2.6, 0, 2.6]) for (const z of [-2, 2]) put(rv, h.cyl(0.9, 0.7, h.M.dark, { seg: 14 }), x, 0.9, z - 0.35, PI / 2, 0, 0);
  const dish = new T.Group(); dish.position.set(-30, 0, -24); g.add(dish); put(dish, h.truss(9, 1.2, h.M.steel, 4)); const dh = put(dish, h.dish(4.5, 1.3, wh), 0, 9.6, 0, PI / 2 - 0.15, 0, 0); put(dish, h.cyl(0.08, 3, h.M.steel, { seg: 6 }), 0, 9.6, 0, PI / 2 - 0.15, 0, 0);
  for (const [x, z] of [[20, 6], [-24, 2], [8, -14]]) { put(g, h.cyl(0.12, 7, h.M.steel, { seg: 6 }), x, 0, z); put(g, h.box(0.8, 0.3, 0.8, S.V.M.emissive ? S.V.M.emissive("#fff2c4", 2) : wh), x, 7, z); }
  return { g, mk, mk2, mast, mast2, dish };
}
function buildGateway(S) {
  const T = S.T, h = S.hw, g = new T.Group();
  put(g, h.cyl(2.0, 6.5, h.M.silver, { seg: 24 }), 0, -3.2, 0); put(g, h.cyl(2.2, 7, h.M.white, { seg: 24 }), 0, 3.4, 0); put(g, h.cyl(1.2, 0.8, h.M.steel, { seg: 16 }), 0, 10.4, 0); put(g, h.cyl(1.6, 5, h.M.alu, { seg: 20 }), 0, -8.4, 0);
  for (const sg of [1, -1]) { put(g, h.panel(18, 5.5, { cols: 8, rows: 2 }), sg * 12, -6, 0); put(g, h.cyl(0.12, 4, h.M.steel, { seg: 6 }), sg * 1.6, -6, 0, 0, 0, -sg * PI / 2); put(g, h.box(0.1, 4.5, 2.6, h.paint("#f6f8fa", 0.3)), sg * 2.4, 4, 0); }
  put(g, h.nozzle(0.3, 0.9, 1.4), 0, -8.4, 0); put(g, h.dish(1.3, 0.4, h.M.white), 2.6, 1, 1.8, 0.5, 0, -1.1);
  const or = new T.Group(); or.position.set(0, 11.2, 0); g.add(or); put(or, h.lathe([[0.5, 0], [2.5, 2.6], [2.5, 3.0]], h.M.silver, 24)); put(or, h.cyl(2.5, 4.2, h.M.white, { seg: 24 }), 0, 3.0, 0); for (let k = 0; k < 4; k++) put(or, h.panel(6.5, 1.9, { cols: 3, rows: 1 }), Math.cos(k * PI / 2 + 0.78) * 5.6, 5.6, Math.sin(k * PI / 2 + 0.78) * 5.6, 0, -(k * PI / 2 + 0.78), 0);
  const ln = new T.Group(); ln.position.set(-2.2, 5.6, 0); ln.rotation.z = PI / 2; g.add(ln); put(ln, h.cyl(1.9, 7, h.M.foil, { seg: 20 }), 0, 0.6, 0); put(ln, h.cone(1.9, 2.4, h.M.white, { seg: 20 }), 0, 7.6, 0); for (let k = 0; k < 4; k++) ln.add(strut(S, [Math.cos(k * PI / 2) * 1.8, 6.5, Math.sin(k * PI / 2) * 1.8], [Math.cos(k * PI / 2) * 3.6, 10.5, Math.sin(k * PI / 2) * 3.6], 0.12, h.M.alu));
  return g;
}
MODES.m03 = { title: "Сарны судалгааны ирээдүй", scene: { unit: 1e3, sky: { mw: 0.5 }, ambient: 0.006, clock: { rate: 0, show: true } }, make(S, X) {
  phoneCard(S);
  const T = S.T, RM = 1737.4, SR = 0.266 * D2R, YEAR = 346.62, SYN = 29.5306, DSUN = 420000, SRV = 0.9 * D2R, LIFT = 6, Lk = 235, N = S.lo ? 176 : 240, NAZ = S.lo ? 24 : 32, NS = 96;
  const moon = S.planet("moon", { r: RM, pos: [0, 0, 0], pole: [0, 1, 0] }); moon.tiltG.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), PI);   // өмнөд туйлыг дээш (+Y) харуулна
  // Сартай холбоотой чиглэл (өргөрөг, зүүн уртраг) — эргүүлсэн Сарны координатад
  const Pm = (out, lat, lon) => out.set(Math.cos(lat) * Math.cos(lon), -Math.sin(lat), Math.cos(lat) * Math.sin(lon));
  const sun = S.star({ k: "sun", n: "Нар", r: DSUN * 0.00465, pos: [DSUN, 0, 0], temp: 5772, gain: 1.6, spots: 0, corona: { size: 5, k: 0.3, rays: 0.4 } });
  const earth = S.planet("earth", { r: 6371, pos: [384400, 0, 0] }), gwB = S.body({ k: "gw", n: "Gateway (NRHO, концепц)", r: 0.6, proc: "flat", colors: ["#cfd3d8"], flat: true, prio: 2, parent: moon }); gwB.distK = 60;
  const gw = buildGateway(S); spaceMat(gw); gw.position.y = -3; const icG = icon(S, gwB, gw, { len: 40, k: 0.05, min: 8, max: null });
  /* ---- синтетик газрын гадарга (туйлын хавтгай X, Z км: X = R·c·cos λ, Z = R·c·sin λ; c — туйлаас өнцгөн зай) ---- */
  const nz = S.noise3(31), XZ = (latS, lonE) => { const c = (90 - latS) * D2R * RM, l = lonE * D2R; return [c * Math.cos(l), c * Math.sin(l)]; };
  const CR = POLE_CR.map((c) => { const [x, z] = XZ(c[1], c[2]), D = c[3]; return { n: c[0], x, z, R: D / 2, dep: D < 22 ? 0.196 * Math.pow(D, 1.01) : 1.2 * Math.pow(D, 0.301), rim: 0.036 * Math.pow(D, 1.014), cx: D >= 22 }; });
  const MT = POLE_MT.map((m) => { const [x, z] = XZ(m[1], m[2]); return { x, z, h: m[3], s: m[4] }; });
  function H(x, z) { let hh = (nz(x * 0.012 + 5, 1.7, z * 0.012 + 9, 4) - 0.5) * 1.6 + (nz(x * 0.09, 7.3, z * 0.09, 3) - 0.5) * 0.12;
    for (const c of CR) { const r = Math.hypot(x - c.x, z - c.z) / c.R; if (r > 2.6) continue; if (r <= 1) hh += -c.dep + (c.dep + c.rim) * (c.cx ? Math.pow(Math.max(0, (r - 0.45) / 0.55), 2) : Math.pow(r, 2.4)); else { const q = Math.min(1, (r - 1) / 1.6); hh += c.rim * Math.pow(r, -3.2) * (1 - q * q); } }
    for (const m of MT) hh += m.h * Math.exp(-Math.sqrt((x - m.x) * (x - m.x) + (z - m.z) * (z - m.z) + 0.04) / m.s);
    return hh; }
  const unit = (x, z, out) => { const c = Math.hypot(x, z) / RM, l = Math.atan2(z, x), sc = Math.sin(c); return out.set(sc * Math.cos(l), Math.cos(c), sc * Math.sin(l)); };
  // тор: өндөр, нормаль, тэнгэрийн хаяаны профайл
  const NV = N * N, hh = new Float32Array(NV), U = new Float32Array(NV * 3), GX = new Float32Array(NV), GZ = new Float32Array(NV), HZ = new Float32Array(NV * NAZ), ALB = new Float32Array(NV), ann = new Float32Array(NV), cell = 2 * Lk / (N - 1), tv = new T.Vector3(); let annOK = false;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -Lk + i * cell, z = -Lk + j * cell, k = j * N + i; hh[k] = H(x, z); ALB[k] = 0.5 + 0.3 * nz(x * 0.05 + 3, 2.2, z * 0.05, 3); }
  const gH = (x, z) => { const fx = (x + Lk) / cell, fz = (z + Lk) / cell; if (fx < 0 || fz < 0 || fx > N - 1 || fz > N - 1) return 0; const i = Math.min(N - 2, fx | 0), j = Math.min(N - 2, fz | 0), u = fx - i, v = fz - j, k = j * N + i; return (hh[k] * (1 - u) + hh[k + 1] * u) * (1 - v) + (hh[k + N] * (1 - u) + hh[k + N + 1] * u) * v; };
  { const dirs = []; for (let a = 0; a < NAZ; a++) dirs.push([Math.cos(a / NAZ * TAU), Math.sin(a / NAZ * TAU)]); const ds = []; for (let d = cell * 1.1; d < 260; d *= 1.2) ds.push(d);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -Lk + i * cell, z = -Lk + j * cell, k = j * N + i, h0 = hh[k]; unit(x, z, tv); U[k * 3] = tv.x; U[k * 3 + 1] = tv.y; U[k * 3 + 2] = tv.z;
      GX[k] = (hh[j * N + Math.min(N - 1, i + 1)] - hh[j * N + Math.max(0, i - 1)]) / (2 * cell); GZ[k] = (hh[Math.min(N - 1, j + 1) * N + i] - hh[Math.max(0, j - 1) * N + i]) / (2 * cell);
      for (let a = 0; a < NAZ; a++) { let mx = -1; const cx = dirs[a][0], cz = dirs[a][1]; for (let q = 0; q < ds.length; q++) { const d = ds[q], e = (gH(x + cx * d, z + cz * d) - h0) / d - d / (2 * RM); if (e > mx) mx = e; } HZ[k * NAZ + a] = mx; } } }
  const geo = new T.BufferGeometry(), pa = new Float32Array(NV * 3), ca = new Float32Array(NV * 4), idx = [];
  for (let k = 0; k < NV; k++) { const r = RM + LIFT + hh[k]; pa[k * 3] = U[k * 3] * r; pa[k * 3 + 1] = U[k * 3 + 1] * r; pa[k * 3 + 2] = U[k * 3 + 2] * r; const i = k % N, j = (k / N) | 0, d = Math.hypot(-Lk + i * cell, -Lk + j * cell) / Lk; ca[k * 4 + 3] = 1 - sstep(0.86, 0.99, d); }
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; idx.push(a, a + 1, a + N, a + 1, a + N + 1, a + N); }
  geo.setAttribute("position", new T.BufferAttribute(pa, 3)); geo.setAttribute("aCol", new T.BufferAttribute(ca, 4)); geo.setIndex(idx);
  const tmat = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, vertexShader: "attribute vec4 aCol; varying vec4 vC; void main(){ vC = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec4 vC; void main(){ gl_FragColor = vC;" + SP.GLSL.END + "}" });
  const terr = new T.Mesh(geo, tmat); terr.frustumCulled = false; terr.renderOrder = 7; S.root.add(terr);
  // гэрэлтүүлгийн хувь (0…1): нарны s вектор, k оройд
  const litAt = (k, sx, sy, sz, w) => { const ux = U[k * 3], uy = U[k * 3 + 1], uz = U[k * 3 + 2], up = ux * sx + uy * sy + uz * sz, ex = sx - ux * up, ez = sz - uz * up; let az = Math.atan2(ez, ex); if (az < 0) az += TAU; const f = az / TAU * NAZ, a0 = (f | 0) % NAZ, a1 = (a0 + 1) % NAZ, hz = HZ[k * NAZ + a0] + (HZ[k * NAZ + a1] - HZ[k * NAZ + a0]) * (f - (f | 0)); return clamp((up + w - hz) / (2 * w), 0, 1); };
  function annual() { if (annOK) return; annOK = true; const M = 520; ann.fill(0); for (let m = 0; m < M; m++) { const t = (m + 0.5) / M * YEAR; sunDir(t, tv); const sx = tv.x, sy = tv.y, sz = tv.z; for (let k = 0; k < NV; k++) ann[k] += litAt(k, sx, sy, sz, SR); } for (let k = 0; k < NV; k++) ann[k] /= M; }
  const sunDir = (t, out) => { const dl = -1.54 * D2R * Math.sin(TAU * t / YEAR), L = 2.4 - TAU * t / SYN; return Pm(out, dl, L); };
  const ramp = (f, o) => { if (f < 0.002) { o[0] = 0.02; o[1] = 0.07; o[2] = 0.3; } else if (f < 0.5) { const u = f / 0.5; o[0] = 0.1 + 0.3 * u; o[1] = 0.1 + 0.3 * u; o[2] = 0.3 + 0.12 * u; } else if (f < 0.8) { const u = (f - 0.5) / 0.3; o[0] = 0.4 + 0.5 * u; o[1] = 0.4 + 0.2 * u; o[2] = 0.42 - 0.3 * u; } else { const u = (f - 0.8) / 0.2; o[0] = 0.9 + 0.1 * u; o[1] = 0.6 + 0.4 * u; o[2] = 0.12 + 0.5 * u; } };
  const rc = [0, 0, 0];
  function recolor(s) { const map = !!X.p.map, sx = s.x, sy = s.y, sz = s.z; if (map) annual();
    for (let k = 0; k < NV; k++) { const f = litAt(k, sx, sy, sz, SRV); if (map) { ramp(ann[k], rc); const q = 0.55 + 0.45 * f; ca[k * 4] = rc[0] * q; ca[k * 4 + 1] = rc[1] * q; ca[k * 4 + 2] = rc[2] * q; continue; }
      const ux = U[k * 3], uy = U[k * 3 + 1], uz = U[k * 3 + 2], up = ux * sx + uy * sy + uz * sz, ex = sx - ux * up, ez = sz - uz * up, gx = GX[k], gz = GZ[k], ndl = Math.max(0, (up - gx * ex - gz * ez) / Math.sqrt(1 + gx * gx + gz * gz)), c = ALB[k] * (0.012 + Math.min(1.15, 2.8 * ndl) * f); ca[k * 4] = c; ca[k * 4 + 1] = c * 0.985; ca[k * 4 + 2] = c * 0.96; }
    geo.attributes.aCol.needsUpdate = true; }
  /* ---- цэг, бааз ---- */
  const base = buildMoonBase(S); spaceMat(base.g); base.g.traverse((q) => { const m = q.material; if (m && !Array.isArray(m) && m.emissive && m.color) m.emissive.copy(m.color).multiplyScalar(0.16); }); const baseB = S.body({ k: "base", n: "Бааз (концепц)", r: 0.25, proc: "flat", colors: ["#d9d4c6"], flat: true, prio: 3, parent: moon }); baseB.distK = 30;
  const icB = icon(S, baseB, base.g, { len: 130, k: 0.085, min: 4, max: null });
  const front = frontOf(S);
  function peak(x, z, rad) { let b = [x, z], bh = H(x, z); if (!rad) return b; for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) { const px = x + i * rad / 12, pz = z + j * rad / 12, q = H(px, pz); if (q > bh) { bh = q; b = [px, pz]; } } return b; }
  for (const s of POLE_SITES) { const p = XZ(s.lat, s.lon), b = peak(p[0], p[1], s.pk); s.x = b[0]; s.z = b[1]; s.h = H(b[0], b[1]); s.u = unit(b[0], b[1], new T.Vector3()); s.p = s.u.clone().multiplyScalar(RM + LIFT + s.h); const pp = s.p; s.mk = S.mark(() => (moon.px > 120 && site !== s && front(pp, moon) ? pp : null), s.sl, { color: s.k === "floor" ? "#7dd3fc" : "#ffd166" }); }
  for (const c of CR) { if (["Шеклтон", "де Жерлаш"].includes(c.n)) continue; const p = unit(c.x, c.z, new T.Vector3()).multiplyScalar(RM + LIFT + H(c.x, c.z)); S.mark(() => (moon.px > 200 && front(p, moon) ? p : null), c.n, { color: "#93a4c4" }); }
  { const lc = XZ(84.68, -48.7), p = unit(lc[0], lc[1], new T.Vector3()).multiplyScalar(RM + LIFT + H(lc[0], lc[1])); S.mark(() => (moon.px > 200 && front(p, moon) ? p : null), "LCROSS 2009: ус 5.6 %", { color: "#7dd3fc" }); }
  const poleP = new T.Vector3(0, RM + LIFT + H(0, 0), 0); S.mark(() => (moon.px > 150 && front(poleP, moon) ? poleP : null), "Өмнөд туйл", { color: "#fda4af" });
  // NRHO
  const NR = { rp: 3366, ra: 70000, T: 6.562 }, NA_ = (NR.rp + NR.ra) / 2, NE = (NR.ra - NR.rp) / (NR.ra + NR.rp);
  const gwPos = (t, out) => { const M = wrap(TAU * t / NR.T + 1.0), E = SP.keplerE(M, NE), nu = 2 * Math.atan2(Math.sqrt(1 + NE) * Math.sin(E / 2), Math.sqrt(1 - NE) * Math.cos(E / 2)), r = NA_ * (1 - NE * Math.cos(E)); return out.set(-1400, -r * Math.cos(nu), r * Math.sin(nu)); };
  S.line(Array.from({ length: 241 }, (_, i) => { const nu = i / 240 * TAU, r = NA_ * (1 - NE * NE) / (1 + NE * Math.cos(nu)); return [-1400, -r * Math.cos(nu), r * Math.sin(nu)]; }), { color: "#7dd3fc", opacity: 0.55 }).frustumCulled = false;
  const earthDir = (t, out) => Pm(out, -6.68 * D2R * Math.sin(TAU * t / 27.212), 7.9 * D2R * Math.sin(TAU * t / 27.555));
  /* ---- төлөв ---- */
  let site = POLE_SITES[0], t = 46, hzS = new Float32Array(NS), run = null, lastS = new T.Vector3(9, 9, 9), nrow = 0, now = { el: 0, lit: 0, ee: 0, ge: 0 }, lastRes = null; const sv = new T.Vector3(), ev = new T.Vector3(), gv = new T.Vector3(), tX = new T.Vector3(), tZ = new T.Vector3(), q0 = new T.Quaternion(), YV = new T.Vector3(0, 1, 0), done = new Set();
  function siteSet() { const s = site, mast = (+X.p.mast || 10) / 1000, h0 = s.h + mast; for (let a = 0; a < NS; a++) { const ang = a / NS * TAU, cx = Math.cos(ang), cz = Math.sin(ang); let mx = -1; for (let d = 0.05; d < 260; d *= 1.07) { const e = (H(s.x + cx * d, s.z + cz * d) - h0) / d - d / (2 * RM); if (e > mx) mx = e; } hzS[a] = mx; }
    baseB.pos.copy(s.p); icB.pv.quaternion.setFromUnitVectors(YV, s.u); const k = (+X.p.mast || 10) / 50; base.mk.scale.y = base.mk2.scale.y = k;
    tX.set(1, 0, 0).addScaledVector(s.u, -s.u.x).normalize(); tZ.set(0, 0, 1).addScaledVector(s.u, -s.u.z).normalize(); }
  const hzAt = (az) => { az = wrap(az); const f = az / TAU * NS, a0 = (f | 0) % NS, a1 = (a0 + 1) % NS; return hzS[a0] + (hzS[a1] - hzS[a0]) * (f - (f | 0)); };
  // тухайн агшны Нар, Дэлхий, Gateway-н харагдах байдал (цэгээс)
  function obs(tt, o) { sunDir(tt, sv); const up = site.u.dot(sv), az = Math.atan2(sv.dot(tZ), sv.dot(tX)); o.el = Math.asin(clamp(up, -1, 1)) - hzAt(az); o.lit = clamp((o.el + SR) / (2 * SR), 0, 1);
    earthDir(tt, ev); o.ee = Math.asin(clamp(site.u.dot(ev), -1, 1)) - hzAt(Math.atan2(ev.dot(tZ), ev.dot(tX)));
    gwPos(tt, gv).sub(site.p).normalize(); o.ge = Math.asin(clamp(site.u.dot(gv), -1, 1)) - hzAt(Math.atan2(gv.dot(tZ), gv.dot(tX))); return o; }
  function psrDist() { annual(); let best = 1e9; for (let k = 0; k < NV; k++) if (ann[k] < 0.002) { const i = k % N, j = (k / N) | 0, d = Math.hypot(-Lk + i * cell - site.x, -Lk + j * cell - site.z); if (d < best) best = d; } return best; }
  function place() { sunDir(t, sv); sun.pos.copy(sv).multiplyScalar(DSUN); earthDir(t, ev); earth.pos.copy(ev).multiplyScalar(384400); earth.spin(t * TAU); gwPos(t, gwB.pos); obs(t, now);
    if (sv.distanceToSquared(lastS) > 2.5e-5) { lastS.copy(sv); recolor(sv); }
    q0.copy(icB.pv.quaternion).invert(); gv.copy(sv).applyQuaternion(q0); const a = Math.atan2(gv.x, gv.z); base.mast.rotation.y = base.mast2.rotation.y = a; gv.copy(ev).applyQuaternion(q0); base.dish.rotation.y = Math.atan2(gv.x, gv.z); }
  S.clock.text = () => "Туйлын жил: " + fmt.num(((t % YEAR) + YEAR) % YEAR, 4) + " дэх хоног<small>" + (run ? "жилийн хэмжилт явагдаж байна" : "Нар тэнгэрийн хаяаг 29.5 хоногт тойрно") + "</small>";
  const cp = new T.Vector3(); S.nav.distFmt = (d, b) => (b === moon ? fmt.dist(Math.max(0, cp.copy(S.V.camera.position).sub(S.root.position).length() - RM - LIFT) * 1e3, 3) : fmt.dist(d * 1e3, 3));
  function card() { const s = site; S.card("<h5>" + esc(s.n) + "</h5><table>" + row2("Байрлал", s.lat.toFixed(2) + "° ө.ө., " + ((s.lon + 360) % 360).toFixed(1) + "° з.у.") + row2("Өндөр (дундаж түвшнээс)", fmt.num(s.h, 3) + " км") + row2("Туйлаас", fmt.num(Math.hypot(s.x, s.z), 3) + " км") + (lastRes ? row2("Жилийн гэрэлтүүлэг", lastRes.lit.toFixed(1) + " %") + row2("Хамгийн урт харанхуй", fmt.num(lastRes.dark, 3) + " ц") : "") + "</table><small>Синтетик газрын загвар · бааз, Gateway — концепц, томруулсан</small>"); }
  function view(sec) { const s = site, u = s.u; S.frame({ focus: "moon", center: [s.p.x * 0.6, s.p.y, s.p.z * 0.6], w: 150, h: 105, dir: [u.x * 0.2 - sv.z * 0.55 + sv.x * 0.15, 0.62, u.z * 0.2 + sv.x * 0.55 + sv.z * 0.15] }, sec); }
  function finish() { const r = run; run = null; const lit = 100 * r.lit / r.n, e = 100 * r.ev / r.n, g = 100 * r.gv / r.n, pd = psrDist(), id = site.k + "/" + X.p.mast; lastRes = { lit, dark: r.maxDark }; card();
    if (done.has(id)) { X.note("Гэрэлтүүлэг " + lit.toFixed(1) + " %. Энэ цэг, мачтын өндөр хүснэгтэд бий."); return; } done.add(id);
    X.row([site.n.split(" (")[0], site.lat.toFixed(2) + "° ө.ө.", +site.h.toFixed(2), +X.p.mast, +lit.toFixed(1), Math.round(r.maxDark), +e.toFixed(0), +g.toFixed(0), +pd.toFixed(1), Math.round(10 * r.maxDark)]); nrow++; X.step(2); if (site.k === "floor") X.step(3);
    if (nrow >= 3) X.result("Сарны тэнхлэг ердөө <b>1.54°</b> хазгай тул туйлд Нар тэнгэрийн хаяаг дагаж эргэлдэнэ: өндөр хяр, тогооны ирмэг жилийн <b>80–90 %</b>-д гэрэлтэй («мөнхийн гэрлийн оргил»), харин гүн тогооны ёроолд Нар хэзээ ч тусдаггүй — <b>мөнхийн сүүдэр</b> (≈ 40 K), тэнд усны мөс хуримтлагдсан (LCROSS: реголитын 5.6 %). Тэгш газар бол ≈ 50 % (14 хоногийн шөнө). Мачтыг өндөрсгөхөд тэнгэрийн хаяа доошилж гэрэлтүүлэг нэмэгдэнэ; хамгийн урт харанхуйг батарей эсвэл цөмийн үүсгүүрээр давна. Туйлаас Дэлхий ≈ хагас хугацаанд л харагдах тул холбоог өндөр уул (Малаперт) эсвэл тойрог замын станцаар (Gateway, NRHO) дамжуулна. Баазын хамгийн тохиромжтой цэг нь гэрэл, холбоо, мөсний ойр гурвын тэнцвэр юм."); }
  return {
    goal: "Сарны өмнөд туйлд баазын байршлыг сонгоно: Нарны бодит геометрээр (тэнхлэгийн хазайлт 1.54°) нэг «туйлын жил»-ийн турш <b>гэрэлтүүлгийн хувь, хамгийн урт харанхуй</b>-г хэмжиж, Дэлхий болон Gateway станцтай <b>холбогдох боломж</b>, мөнхийн сүүдэр дэх <b>мөс хүртэлх зай</b>-тай харьцуулна.",
    kit: ["Сар (бодит масштаб) + өмнөд туйлын 470 × 470 км газрын загвар (Шеклтон, де Жерлаш, Шумейкер, Хауорт… тогоонууд)", "Нар (тэнгэрийн хаяаг дагаж эргэнэ), Дэлхий (либрацитай), Gateway станц NRHO тойрог замд", "Баазын концепц загвар: амьдрах модуль, босоо нарны зайн мачт, ISRU үйлдвэр, буух хөлөг", "Гэрэлтүүлгийн мэдрэгч, жилийн гэрэлтүүлгийн зураг"],
    theory: "Туйлд Нарны өндөр ердөө <b>±1.54°</b>-ын дотор хэлбэлзэнэ (үе 346.6 хоног), Нар 29.53 хоногт тэнгэрийн хаяаг бүтэн тойрно. Туйлаас c өнцгөн зайтай цэгт өндөр нь ±(c + 1.54°) болно.<br>h өндөр цэгээс тэнгэрийн хаяа <b>√(2h/R)</b> радианаар доошилно (R = 1 737 км): 1 км → 1.9°, 5 км → 4.3°. Иймээс өндөр хяр дээр Нар бараг жаргахгүй.<br>Тогооны ёроолоос ирмэг нь Нарыг үргэлж халхална → <b>мөнхийн сүүдэр</b>; T ≈ 40 K-д усны мөс тэрбум жил хадгалагдана. 1 т ус = ≈ 18 т реголит (5.6 %).<br>Дэлхий Сарны тэнгэрт бараг хөдөлдөггүй: туйлаас тэнгэрийн хаяан дээр ±6.7° (либраци) савлана. NRHO тойрог зам (3 366 × 70 000 км, 6.56 хоног) өмнөд туйлын дээр удаан «өлгөгдөнө».",
    safety: "Газрын гадарга бол LOLA-гийн бодит өндрийн өгөгдөл биш — тогоонуудыг ойролцоо координат, диаметрээр үүсгэсэн синтетик загвар; тиймээс гэрэлтүүлгийн хувь бодит судалгааныхаас (86–89 %) зөрнө. Өндрийг 1:1 харуулсан. NRHO-г Кеплерийн эллипсээр ойролцоолсон. Бааз, Gateway-н загвар концепц бөгөөд харагдахын тулд томруулсан; хөтөлбөрүүд төлөвлөлтийн шатанд, хугацаа өөрчлөгдөж болно.",
    steps: ["Туйлын эргэн тойронд нисэж урт сүүдэр, гэрэлтэй хяр, харанхуй тогоонуудыг ажигла; Нар тэнгэрийн хаяаг дагаж эргэхийг хар.", "Цэг сонгоод «Жилийн гэрэлтүүлгийг хэмжих» товчийг дар — 346.6 хоногийн турш Нарны өндрийг бүртгэнэ.", "3-аас доошгүй цэгийг (хяр, тэгш тал, тогооны ёроол) хэмжиж харьцуул.", "Мачтын өндрийг 2 м → 50 м → 100 м болгож гэрэлтүүлэг хэрхэн өсөхийг хэмж.", "«Жилийн гэрэлтүүлгийн зураг»-ийг асааж мөнхийн сүүдрийг (хөх) ол; баазаас хамгийн ойр мөс хэдэн км вэ?", "Гэрэл, холбоо (Дэлхий / Gateway), мөсний зай гурвыг жинлэж хамгийн сайн цэгээ сонго."],
    params: [
      { k: "site", n: "Баазын цэг", opts: POLE_SITES.map((s) => [s.k, s.n]), v: "ridge" },
      { k: "mast", n: "Нарны зайн мачтын өндөр", u: "м", min: 2, max: 100, step: 2, v: 10 },
      { k: "map", n: "Жилийн гэрэлтүүлгийн зураг", bool: true, v: false },
      { k: "rate", n: "Цагийн хурд", opts: [[2, "1 с = 2 хоног"], [0.25, "1 с = 6 цаг"], [10, "1 с = 10 хоног"], [0, "Зогсоох"]], v: 2 },
    ],
    actions: [{ k: "meas", n: "Жилийн гэрэлтүүлгийг хэмжих", pri: true, icon: "timer" }, { k: "view", n: "Цэг рүү очих", icon: "eye" }],
    chart: { x: "Хоног", y: "Нарны өндөр (тэнгэрийн хаяанаас), °", type: "line", series: [{ n: "Нарны төв", c: "#f59e0b" }], lines: [{ y: 0, n: "тэнгэрийн хаяа", c: "#64748b" }] },
    cols: ["Цэг", "Өргөрөг", "Өндөр, км", "Мачт, м", "Гэрэлтүүлэг, %", "Хамгийн урт харанхуй, ц", "Дэлхий харагдах, %", "Gateway харагдах, %", "Мөнхийн сүүдэр хүртэл, км", "Батарей (10 кВт), кВт·ц"],
    reset() { site = POLE_SITES.find((s) => s.k === X.p.site) || POLE_SITES[0]; t = 46; run = null; nrow = 0; lastRes = null; done.clear(); lastS.set(9, 9, 9); siteSet(); place(); card(); view(0); },
    onParam(k) { if (k === "site") { site = POLE_SITES.find((s) => s.k === X.p.site) || POLE_SITES[0]; run = null; lastRes = null; siteSet(); place(); card(); view(0.9); X.step(1); } else if (k === "mast") { run = null; siteSet(); } else if (k === "map") { lastS.set(9, 9, 9); if (X.p.map) X.step(4); } },
    onAction(k) { if (k === "view") { S.goto(baseB, { dist: 64, dir: [site.u.x * 0.5 + sv.x * 0.6 - sv.z * 0.6, 0.42, site.u.z * 0.5 + sv.z * 0.6 + sv.x * 0.6] }); return; }
      if (run) { X.note("Хэмжилт явагдаж байна — жил дуустал хүлээнэ үү."); return; } run = { t0: t, n: 0, lit: 0, dark: 0, maxDark: 0, ev: 0, gv: 0, lp: -1 }; X.plotClear(); X.step(1); },
    tick(dt) {
      if (run) { let rem = dt * 52 * 24; const o = now; while (rem > 1e-6 && run) { const d = Math.min(rem, 1); rem -= d; t += d / 24; obs(t, o); run.n += d; run.lit += o.lit * d; if (o.lit < 0.02) { run.dark += d; if (run.dark > run.maxDark) run.maxDark = run.dark; } else run.dark = 0; if (o.ee > 0) run.ev += d; if (o.ge > 0) run.gv += d;
          const el = t - run.t0, pi = Math.floor(el * 24 / 14); if (pi !== run.lp) { run.lp = pi; X.plot(0, +el.toFixed(1), +(o.el * R2D).toFixed(2)); } if (el >= YEAR) finish(); } }
      else t += dt * (+X.p.rate || 0);
      place();
    },
    read() { const dl = -1.54 * Math.sin(TAU * t / YEAR); return [["Нарны өндөр (тэнгэрийн хаяанаас)", (now.el * R2D).toFixed(2), "°"], ["Нарны диск харагдах", (now.lit * 100).toFixed(0), "%"], ["Нарны доорх цэгийн өргөрөг", dl.toFixed(2), "°"], ["Дэлхий", now.ee > 0 ? "харагдана (" + (now.ee * R2D).toFixed(1) + "°)" : "тэнгэрийн хаяаны доор", ""], ["Gateway", now.ge > 0 ? "харагдана (" + (now.ge * R2D).toFixed(0) + "°)" : "харагдахгүй", ""], ["Жилийн гэрэлтүүлэг", lastRes ? lastRes.lit.toFixed(1) : run ? "…" : "—", "%"]]; },
    busy: () => !!run,
    snap: () => ({ t }), load(s) { if (Number.isFinite(s.t)) { t = s.t; place(); } },
  };
} };

/* ======================= m04 — Ангараг гарагийн колоничлолын концепц ======================= */
/* Бүгд КОНЦЕПЦ — баригдсан суурин биш. Тоон үндэслэл:
   Нарны урсгал 1 361 Вт/м² / r² (r — kit-ийн Ангарагийн тойрог замаас); хазайлт 25.19°; сол 24.66 ц; L_s = гелиоцентр уртраг − 85.06°.
   Тоосны оптик зузаан τ: цэлмэг 0.3–1, дэлхийг хамарсан шуурга 5–10+ (Opportunity 2018: τ ≈ 10.8, чадал ~3 %). Хэвтээ гадаргын нийт гэрэл G ≈ S·μ·e^(−0.3τ/μ) — ойролцоо тохируулга (Appelbaum & Flood 1990-ийн хүснэгтэд ойр).
   Цацраг: аялалд 1.84 мЗв/хоног (MSL RAD, Zeitlin нар, Science 340, 2013), гадарга дээр 0.64 мЗв/хоног (Hassler нар, Science 343, 2014).
   Сабатье: CO₂ + 4H₂ → CH₄ + 2H₂O; электролиз 2H₂O → 2H₂ + O₂ (ΔH = 286 кЖ/моль). Kilopower / KRUSTY (NASA, 2018): 1–10 кВт цахилгаан.
   Ойролцоо (таамаг утга): амьдрал тэтгэх 3 кВт/хүн, хүлэмж 50 м²/хүн (BIOS-3, NASA BVAD-ийн мужид), LED гэрэлтүүлэг 0.15 кВт/м², электролизын АҮК 70 %, шингэрүүлэлт +30 %, нарны зайн η 27 %. */
function buildMarsBase(S) {
  const T = S.T, h = S.hw, g = new T.Group(), reg = h.paint("#8c4f33", 0.95), wh = h.M.white, im = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; }, dm = new T.Object3D();
  const setI = (m, i, x, y, z, rx = 0, ry = 0, rz = 0) => { dm.position.set(x, y, z); dm.rotation.set(rx, ry, rz); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); };
  // амьдрах модулиуд (хөрсөөр хучсан), төв бөмбөгөр
  const habs = []; for (let i = 0; i < 12; i++) { const G = new T.Group(), r = i % 2 ? 1 : -1, z = (Math.floor(i / 2) - 2.5) * 13; G.position.set(r * 17, 0, z); g.add(G); put(G, h.tank(3.6, 17, wh), -8.5, 3.0, 0, 0, 0, -PI / 2); put(G, arc(S, 4.6, 13, reg, PI, PI), -6.5, 2.2, 0, 0, 0, -PI / 2); put(G, h.box(2.2, 3.0, 2.6, h.M.alu), -r * 9.2, 0, 0); put(G, h.cyl(1.3, 6, h.M.alu, { seg: 14 }), -r * 16, 2.0, 0, 0, 0, r * PI / 2).position.x = -r * 10; habs.push(G); }
  const dome = new T.Group(); g.add(dome); put(dome, h.ball(8.5, h.paint("#e6dfd0", 0.6)), 0, 1.5, -50).scale.set(1, 0.75, 1); put(dome, h.cyl(9.2, 1.6, reg, { seg: 32 }), 0, 0, -50); put(dome, h.cyl(1.5, 16, h.M.alu, { seg: 14 }), 0, 2.0, -42, PI / 2, 0, 0); put(dome, h.box(3, 3.4, 3, h.M.alu), 9.5, 0, -50);
  info(dome, "Амьдрах хэсэг (концепц)", "Хийлдэг модулиудыг 2–3 м хөрсөөр хучиж сансрын цацраг, бичил солироос хамгаална. Дотоод даралт ≈ 70 кПа. 4 хүн тутамд нэг модуль гэж тооцов.");
  // хүлэмж: шилэн хагас цилиндр + ногоон мөр
  const ghG = im(new T.CylinderGeometry(3.4, 3.4, 20, 20, 1, false, PI, PI), new T.MeshStandardMaterial({ color: 0xbfe6d8, transparent: true, opacity: 0.38, roughness: 0.15, metalness: 0, side: T.DoubleSide, depthWrite: false }), 24), ghP = im(new T.BoxGeometry(18.5, 1.1, 5.2), h.paint("#2f7d3a", 0.9), 24); ghG.castShadow = false;
  // нарны зайн талбай
  const pv = im(new T.BoxGeometry(4, 0.12, 10), h.M.panel, 600), pvL = im(new T.CylinderGeometry(0.12, 0.12, 2.2, 6), h.M.steel, 600);
  // цөмийн үүсгүүр (Kilopower маягийн): цөм + тулгуур + шүхэр хэлбэрийн радиатор
  const rkC = im(new T.CylinderGeometry(0.9, 1.1, 2.2, 14), h.M.steel, 40), rkM = im(new T.CylinderGeometry(0.16, 0.16, 6, 8), h.M.alu, 40), rkR = im(new T.CylinderGeometry(3.2, 0.5, 0.9, 16, 1, true), h.paint("#eef2f5", 0.35), 40); rkR.material = rkR.material.clone(); rkR.material.side = T.DoubleSide;
  // ISRU үйлдвэр
  const is = new T.Group(); is.position.set(-78, 0, -8); g.add(is); put(is, h.box(14, 6, 9, h.M.alu)); put(is, h.cyl(1.6, 13, h.M.steel, { seg: 16 }), -4, 6, 1); put(is, h.cyl(1.0, 9, h.M.silver, { seg: 14 }), 0, 6, -2); put(is, h.cyl(2.4, 4, h.M.dark, { seg: 16 }), 5, 6, 0); put(is, h.box(16, 7, 0.2, h.paint("#f6f8fa", 0.3)), 0, 6.5, -6); put(is, h.box(1, 0.5, 26, h.M.steel), 8, 0.6, 12);
  const tk = new T.Group(); tk.position.set(-18, 0, 4); is.add(tk); put(tk, h.ball(4.2, wh), 0, 4.6, -9); put(tk, h.ball(4.2, wh), -10, 4.6, -9); put(tk, h.ball(3.2, h.M.silver), -5, 3.6, 0); for (const [x, z, r] of [[0, -9, 4.2], [-10, -9, 4.2], [-5, 0, 3.2]]) put(tk, h.cyl(r * 0.4, 1.2, h.M.steel, { seg: 10 }), x, 0, z);
  info(is, "Түлшний үйлдвэр — ISRU (концепц)", "Агаараас CO₂ шахаж, мөснөөс гаргасан усыг электролизоор H₂ + O₂ болгон, Сабатьегийн реактороор <b>CO₂ + 4H₂ → CH₄ + 2H₂O</b> урвал явуулна. 1 кг метанд 2.75 кг CO₂, 2.25 кг ус орж, 4 кг O₂ гарна.");
  // хөөрөх хөлөг ба талбай
  const mav = new T.Group(); mav.position.set(-170, 0, 70); g.add(mav); put(mav, h.cyl(26, 0.4, h.paint("#6f6a64", 0.9), { seg: 40 }), 0, -0.3, 0); put(mav, h.cyl(4.5, 30, h.M.silver, { seg: 28 }), 0, 3, 0); put(mav, h.lathe([[4.5, 0], [4.2, 4], [2.6, 9], [0.4, 12], [0, 12.2]], h.M.silver, 28), 0, 33, 0); put(mav, h.cyl(4.55, 0.6, h.M.dark, { seg: 28 }), 0, 16, 0);
  for (let k = 0; k < 3; k++) put(mav, h.nozzle(0.5, 1.2, 2.2), Math.cos(k * TAU / 3) * 2, 3, Math.sin(k * TAU / 3) * 2); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.78; mav.add(strut(S, [Math.cos(a) * 4.4, 6, Math.sin(a) * 4.4], [Math.cos(a) * 8, 0.1, Math.sin(a) * 8], 0.3, h.M.steel)); put(mav, h.box(0.3, 6, 3.4, h.M.dark), Math.cos(a) * 4.8, 26, Math.sin(a) * 4.8, 0, -a, 0); }
  info(mav, "Хөөрөх хөлөг (концепц)", "Дэлхий рүү буцах хөлгийн түлшийг (метан + шингэн хүчилтөрөгч, O/F ≈ 3.6) Ангараг дээр үйлдвэрлэх нь Дэлхийгээс авчрах массыг эрс бууруулна. Жижиг хөөрөх хөлөгт ≈ 30 т, том хөлөгт 1 000 т-оос дээш түлш хэрэгтэй.");
  // холбооны антенн (Дэлхий рүү), ровер, гэрлийн шон
  const dish = new T.Group(); dish.position.set(44, 0, -34); g.add(dish); put(dish, h.truss(10, 1.4, h.M.steel, 4)); const dh = new T.Group(); dh.position.y = 11; dish.add(dh); put(dh, h.dish(5.5, 1.6, wh), 0, 0, 0); put(dh, h.cyl(0.1, 3.4, h.M.steel, { seg: 6 })); put(dh, h.ball(0.4, h.M.steel), 0, 3.4, 0);
  info(dish, "Холбооны антенн", "Дэлхий хүртэл 55–400 сая км: радио дохио нэг чиглэлд 3–22 минут явна. Шууд яриа боломжгүй — суурин бие даан шийдвэр гаргах ёстой.");
  for (const [x, z, ry] of [[30, 20, 0.4], [-40, 34, 2.2]]) { const rv = new T.Group(); rv.position.set(x, 0, z); rv.rotation.y = ry; g.add(rv); put(rv, h.box(6.5, 2.6, 3.2, wh), 0, 1.4, 0); put(rv, h.box(2, 1.5, 2.9, h.M.glass), 3, 2.4, 0); for (const wx of [-2.4, 0, 2.4]) for (const wz of [-1.9, 1.9]) put(rv, h.cyl(0.85, 0.7, h.M.dark, { seg: 12 }), wx, 0.85, wz - 0.35, PI / 2, 0, 0); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 30 + (i * 37) % 90; put(g, h.ball(0.5 + (i % 4) * 0.25, reg), Math.cos(a) * d * 1.6, 0.1, Math.sin(a) * d + 10).scale.set(1.3, 0.7, 1); }
  function layout(c) {
    const nh = clamp(Math.ceil(c.crew / 4), 1, 12); habs.forEach((G, i) => { G.visible = i < nh; });
    const ng = clamp(Math.ceil(c.gh / 120), 0, 24); for (let i = 0; i < ng; i++) { const x = 62 + Math.floor(i / 6) * 24, z = (i % 6 - 2.5) * 9; setI(ghG, i, x, 0.2, z + 30, 0, 0, -PI / 2); setI(ghP, i, x, 0.1, z + 30); } ghG.count = ghP.count = ng; ghG.instanceMatrix.needsUpdate = ghP.instanceMatrix.needsUpdate = true;
    const np = clamp(Math.round(c.solar / 40), 0, 600); for (let i = 0; i < np; i++) { const x = -70 + (i % 30) * 5.2, z = -80 - Math.floor(i / 30) * 13; setI(pv, i, x, 2.6, z, 0.35, 0); setI(pvL, i, x, 1.1, z - 1); } pv.count = pvL.count = np; pv.instanceMatrix.needsUpdate = pvL.instanceMatrix.needsUpdate = true;
    const nr = clamp(c.nuc | 0, 0, 40); for (let i = 0; i < nr; i++) { const x = 150 + (i % 8) * 16, z = -70 + Math.floor(i / 8) * 18; setI(rkC, i, x, 1.1, z); setI(rkM, i, x, 5, z); setI(rkR, i, x, 8.2, z); } rkC.count = rkM.count = rkR.count = nr; for (const m of [rkC, rkM, rkR]) m.instanceMatrix.needsUpdate = true;
    tk.scale.setScalar(clamp(Math.cbrt(c.prop / 30) * 0.8, 0.6, 3.2)); S.V.wake?.();
  }
  return { g, layout, dh, dishPos: new T.Vector3(44, 11, -34) };
}
MODES.m04 = { title: "Ангараг гарагийн колоничлолын концепц", scene: { unit: 1, hardware: true, sky: { mw: 0.15 }, fly: { max: 80 }, far: 30000, env: 0.45, clock: { jd: SP.jdOf(2027, 1, 1, 0), rate: 0, show: true } }, make(S, X) {
  phoneCard(S);
  const T = S.T, R = S.V.root, SOL = 24.66, LAT = 20 * D2R, OBL = 25.19 * D2R, JD0 = SP.jdOf(2027, 1, 1, 0), CMIN = 149597870.7 / 299792.458 / 60;   // 1 а.н.-ийг гэрэл туулах хугацаа, мин
  const env = groundSky(S, { R: 9000, fog: 5200, top: "#9c7450", hor: "#e0b88c", g1: "#a85a36", g2: "#7c4128", k: 0.6 }), sunB = hwSun(S, 20000, 1.5), sd = hwSunDir(S), I0 = sd.dl ? sd.dl.intensity : 1;
  const base = buildMarsBase(S); R.add(base.g); pickInfo(S, () => X.step(0));
  const eDir = new T.Vector3(-0.55, 0.52, 0.65).normalize(), ePos = eDir.clone().multiplyScalar(7000), earthPt = flag(new T.Mesh(new T.SphereGeometry(22, 12, 8), new T.MeshBasicMaterial({ color: 0x9fd0ff }))); earthPt.position.copy(ePos); R.add(earthPt); S.mark(ePos, "Дэлхий", { color: "#9fd0ff" });
  base.dh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), eDir);
  const pulse = flag(new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({ color: 0xfff2a0, toneMapped: false }))); pulse.visible = false; R.add(pulse);
  const beam = flag(new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 1, 6, 1, true), new T.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.35, depthWrite: false }))); beam.geometry.translate(0, 0.5, 0); beam.position.copy(base.dishPos); beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), eDir); beam.scale.set(1, 7000, 1); beam.visible = false; R.add(beam);
  let hr = 9, jd = JD0, geo = { d: 1, r: 1.5, ls: 0, dec: 0, ph: 0 }, mu = 0, Ps = 0, run = null, last = null, pl = null, delayM = null, nrow = 0, lastP = -1; const sv = new T.Vector3();
  const P = () => { const crew = +X.p.crew, gh = crew * 50 * (+X.p.food) / 100, prop = +X.p.prop, pLife = 3 * crew, pGh = 0.15 * gh, pIsru = prop * 1000 * 3.7 / (780 * 24), nuc = (+X.p.nuc) * 10; return { crew, gh, prop, solar: +X.p.solar, nuc: +X.p.nuc, pLife, pGh, pIsru, dem: pLife + pGh + pIsru, pNuc: nuc, tau: +X.p.tau }; };
  function geom() { jd = JD0 + (+X.p.month || 0) * 30.44; S.clock.jd = jd; const e = SP.helio("earth", jd), m = SP.helio("mars", jd), dx = m[0] - e[0], dy = m[1] - e[1], dz = m[2] - e[2]; geo.d = Math.hypot(dx, dy, dz); geo.r = Math.hypot(m[0], m[1], m[2]);
    const lm = Math.atan2(m[1], m[0]), le = Math.atan2(e[1], e[0]); geo.ls = wrap(lm - 85.06 * D2R); geo.dec = Math.asin(Math.sin(OBL) * Math.sin(geo.ls)); geo.ph = wrap(lm - le + PI) - PI; }
  const flux = () => 1361 / (geo.r * geo.r), glob = (m, tau) => (m > 0.02 ? flux() * m * Math.exp(-0.3 * tau / Math.max(m, 0.08)) : 0);
  function sunAt() { const H = (hr / SOL - 0.5) * TAU, sd0 = Math.sin(geo.dec), cd = Math.cos(geo.dec); mu = Math.sin(LAT) * sd0 + Math.cos(LAT) * cd * Math.cos(H); const east = -cd * Math.sin(H), north = Math.cos(LAT) * sd0 - Math.sin(LAT) * cd * Math.cos(H); sv.set(east, mu, -north).normalize();
    const p = P(), day = sstep(-0.05, 0.08, mu), dim = Math.exp(-0.12 * p.tau); sd.set(sv.x, Math.max(sv.y, 0.02), sv.z); sunB.pos.copy(sv).multiplyScalar(20000); sunB.show(mu > -0.02);
    if (sd.dl) sd.dl.intensity = I0 * day * Math.max(0.06, Math.exp(-0.3 * p.tau / Math.max(mu, 0.15))) * 0.9;
    const k = (0.08 + 0.92 * day) * (0.35 + 0.65 * dim); env.dome.material.color.setRGB(k, k * (0.82 + 0.18 * dim), k * (0.62 + 0.38 * dim)); env.u.uL.value = 0.1 + 0.9 * day * (0.4 + 0.6 * dim); env.u.uF.value = 5200 / (1 + 0.7 * p.tau); env.u.uFog.value.copy(env.hor).multiplyScalar(k * (0.9));
    Ps = glob(mu, p.tau) * p.solar * 0.27 / 1000; }
  S.clock.text = () => fmt.date(jd) + "<small>орон нутгийн цаг " + Math.floor(hr / SOL * 24) + ":" + ("0" + Math.floor((hr / SOL * 24 % 1) * 60)).slice(-2) + " · L<sub>s</sub> = " + (geo.ls * R2D).toFixed(0) + "°" + (run ? " · хэмжиж байна" : "") + "</small>";
  function card() { const p = P(), hoh = 0.5 * Math.pow((1 + 1.5237) / 2, 1.5) * 365.25, syn = 1 / (1 / B.earth.per - 1 / B.mars.per), dose = 2 * hoh * 1.84 + 455 * 0.64, ch4 = p.prop / 4.6;
    S.card("<h5>Суурингийн төсөв (концепц)</h5><table>" + row2("Амьдрал тэтгэх", fmt.num(p.pLife, 3) + " кВт") + row2("Хүлэмж " + fmt.num(p.gh, 3) + " м²", fmt.num(p.pGh, 3) + " кВт") + row2("Түлшний үйлдвэр", fmt.num(p.pIsru, 3) + " кВт") + row2("<b>Нийт хэрэгцээ</b>", "<b>" + fmt.num(p.dem, 3) + " кВт</b>") +
      row2("CH₄ + O₂", fmt.num(ch4, 3) + " + " + fmt.num(p.prop - ch4, 3) + " т") + row2("Ус + CO₂", fmt.num(ch4 * 2.25, 3) + " + " + fmt.num(ch4 * 2.75, 3) + " т") + row2("Нислэг / цонх", Math.round(hoh) + " / " + Math.round(syn) + " хоног") + row2("Цацрагийн тун", "≈ " + fmt.num(dose, 3) + " мЗв") + "</table><small>Тун: 2 × аялал + 455 хоног гадарга дээр; NASA-гийн хязгаар 600 мЗв</small>"); }
  function finish() { const p = run.p, Eavg = run.E / SOL, sup = Eavg + p.pNuc, bal = sup - p.dem, night = Math.max(0, p.dem - p.pNuc) * run.dark; last = { Eavg, sup, bal }; run = null;
    X.row([p.crew, p.solar, p.nuc * 10, p.tau, +Eavg.toFixed(1), +sup.toFixed(1), +p.dem.toFixed(1), +bal.toFixed(1), Math.round(night), delayM ? +delayM.toFixed(1) : "—"]); nrow++; X.step(2); if (p.tau >= 4) X.step(3);
    if (nrow >= 3) X.result("Ангараг дээр Нарны урсгал Дэлхийнхээс <b>2.3 дахин бага</b> (≈ " + Math.round(flux()) + " Вт/м²), шөнө ба тоосны шуурга нэмэгдэхэд нарны зайн солын дундаж чадал оргилынхоо ≈ 1/5 орчим болно; τ = 5-аас дээш шуурганд дахин 5–10 дахин унана. Иймээс шуурга хэдэн сар үргэлжилж болох сууринд <b>цөмийн үүсгүүр</b> (өдөр шөнө, шуурганд тогтмол) суурь хэрэгцээг даах ёстой. Хамгийн их эрчим хүч «идэгч» нь түлшний үйлдвэр ба хүлэмжийн гэрэл. Сабатьегийн урвалаар 1 т метанд 2.25 т ус, 2.75 т CO₂ хэрэгтэй. Холбооны саатал 3–22 мин тул суурин бие даасан байх шаардлагатай. Эдгээр нь концепцийн түвшний үнэлгээ."); }
  return {
    goal: "Ангараг дээрх суурингийн <b>концепцийг</b> инженерийн төсвөөр шалгана: багийн тоо, хүнсний хангамж, түлшний үйлдвэрлэлээс <b>эрчим хүчний хэрэгцээг</b> гаргаж, нарны зай ба цөмийн үүсгүүрийн <b>нийлүүлэлтийг нэг солын турш хэмжин</b> тоосны шуурганд тэсэх эсэхийг үнэлнэ. Гэрлийн дохиогоор холбооны саатлыг хэмжинэ.",
    kit: ["Суурингийн концепц загвар (1 нэгж = 1 м): хөрсөөр хучсан амьдрах модуль, хүлэмж, нарны зайн талбай, цөмийн үүсгүүр, түлшний үйлдвэр, хөөрөх хөлөг", "Нар (солын турш мандаж жаргана), тоосны шуурганы оптик зузаан τ", "Чадал хэмжигч, эрчим хүчний тоолуур", "Холбооны антенн, гэрлийн дохио + секунд хэмжигч"],
    theory: "Нарны урсгал зайн квадратаар буурна: <b>S = 1 361 / r² Вт/м²</b> (r а.н.; Ангараг 1.38–1.67 а.н. → 715–490 Вт/м²). Тоостой агаараар нэвтрэх нийт гэрэл ≈ S·μ·e<sup>−0.3τ/μ</sup>, μ = sin(Нарны өндөр).<br>Нарны зайн чадал P = G·A·η; солын дундаж нь шөнө, налуу тусгалаас болж оргилын ≈ 1/4–1/5.<br><b>Сабатье:</b> CO₂ + 4H₂ → CH₄ + 2H₂O, электролиз 2H₂O → 2H₂ + O₂. Нийлбэр: CO₂ + 2H₂O → CH₄ + 2O₂ — 1 кг CH₄-д 2.25 кг ус, 2.75 кг CO₂; электролизод ≈ 16 МЖ/кг ус (онол).<br><b>Хоманы шилжилт:</b> t = ½·((1 + 1.524)/2)<sup>1.5</sup> жил ≈ 259 хоног; хөөргөх цонх синодын үе 1/(1/365.25 − 1/687) ≈ 780 хоног (26 сар) тутам.<br><b>Саатал:</b> t = d / c; d = 0.37–2.67 а.н. → 3–22 мин.",
    safety: "Энэ бол концепцийн тооцоо — ийм суурин одоогоор байхгүй. Нэгж хэрэгцээнүүд (3 кВт/хүн, 50 м²/хүн, 0.15 кВт/м², 3.7 кВт·ц/кг түлш) ойролцоо таамаг. Тоосны загвар хялбаршуулсан; нарны зайг хэвтээ гэж тооцсон; өргөрөг 20° х.ө. Загварт зөвхөн барилга, төхөөрөмжийг харуулсан. Дэлхийн тэнгэр дэх байрлал бүдүүвч.",
    steps: ["Суурингийн дээгүүр нисэж барилга, төхөөрөмж дээр дарж тайлбарыг унш; картаас эрчим хүчний хэрэгцээг хар.", "«Нэг солыг хэмжих» товчоор нарны зайн солын дундаж чадлыг хэмжиж балансыг бүртгэ.", "Тоосны шуурга τ-г 5, дараа нь 10 болгож дахин хэмж: нарны зай хэд дахин унав?", "Балансыг шуурганд ч эерэг байлгахаар цөмийн үүсгүүрийн тоог сонго.", "«Дохио илгээх» товчоор Дэлхий хүртэлх саатлыг хэмжиж, огноог өөрчлөн хамгийн бага, их утгыг ол.", "Багийн тоо, хүнсний хангамж, түлшний хэмжээг өөрчилж аль нь эрчим хүчийг хамгийн их шаардахыг тодорхойл."],
    params: [
      { k: "crew", n: "Багийн тоо", u: "хүн", min: 4, max: 48, step: 2, v: 12 },
      { k: "food", n: "Хүнсээ өөрөө тариалах хувь", u: "%", min: 0, max: 100, step: 10, v: 50 },
      { k: "prop", n: "26 сард үйлдвэрлэх түлш", u: "т", min: 0, max: 1200, step: 10, v: 30 },
      { k: "solar", n: "Нарны зайн талбай", u: "м²", min: 0, max: 24000, step: 200, v: 4000 },
      { k: "nuc", n: "Цөмийн үүсгүүр (10 кВт)", u: "ш", min: 0, max: 40, step: 1, v: 4 },
      { k: "tau", n: "Тоосны оптик зузаан τ", u: "", min: 0.3, max: 10, step: 0.1, v: 0.5 },
      { k: "month", n: "Огноо (2027.01-ээс хойш)", u: "сар", min: 0, max: 52, step: 1, v: 0 },
      { k: "rate", n: "Цагийн хурд", opts: [[1, "1 с = 1 цаг"], [0.1, "1 с = 6 мин"], [4, "1 с = 4 цаг"], [0, "Зогсоох"]], v: 1 },
    ],
    actions: [{ k: "meas", n: "Нэг солыг хэмжих", pri: true, icon: "timer" }, { k: "ping", n: "Дохио илгээх", icon: "zap" }],
    chart: { x: "Хэмжилт эхэлснээс хойш, ц (сол = 24 ц)", y: "Чадал, кВт", type: "line", series: [{ n: "Нарны зай", c: "#f59e0b" }, { n: "Нарны зай + цөмийн", c: "#16a34a" }, { n: "Хэрэгцээ", c: "#64748b" }] },
    cols: ["Баг", "Нарны зай, м²", "Цөмийн, кВт", "τ", "Нарны зай (солын дундаж), кВт", "Нийлүүлэлт, кВт", "Хэрэгцээ, кВт", "Баланс, кВт", "Шөнийн нөөц, кВт·ц", "Саатал, мин"],
    reset() { hr = 9; run = null; last = null; pl = null; delayM = null; nrow = 0; pulse.visible = beam.visible = false; geom(); base.layout(P()); sunAt(); card(); S.frame({ center: [-6, 6, -6], w: 215, h: 92, dir: [0.46, 0.32, 0.83] }, 0); },
    onParam(k) { if (k === "month") { geom(); if (pl) { pl = null; pulse.visible = beam.visible = false; } } if (k !== "rate" && k !== "tau" && k !== "month") { base.layout(P()); if (run) { run = null; X.note("Тохиргоо өөрчлөгдсөн тул хэмжилт цуцлагдлаа."); } } if (k === "tau" && run) { run = null; X.note("Тохиргоо өөрчлөгдсөн тул хэмжилт цуцлагдлаа."); } sunAt(); card(); },
    onAction(k) {
      if (k === "ping") { if (pl) return; pl = { t: 0, d: geo.d * CMIN, got: false }; pulse.visible = beam.visible = true; X.step(4); return; }
      if (run) { X.note("Хэмжилт явагдаж байна — сол дуустал хүлээнэ үү."); return; } run = { h: 0, E: 0, dark: 0, p: P() }; X.plotClear(); lastP = -1; X.step(1);
    },
    tick(dt) {
      if (run) { let rem = dt * 3.6; while (rem > 1e-6 && run) { const d = Math.min(rem, 0.1); rem -= d; hr += d; run.h += d; sunAt(); run.E += Ps * d; if (mu <= 0.02) run.dark += d; const pi = Math.floor(run.h / 0.5); if (pi !== lastP) { lastP = pi; const x = +(run.h * 24 / SOL).toFixed(2); X.plot(0, x, +Ps.toFixed(2)); X.plot(1, x, +(Ps + run.p.pNuc).toFixed(2)); X.plot(2, x, +run.p.dem.toFixed(2)); } if (run.h >= SOL) { hr = hr % SOL; finish(); } } }
      else { hr = (hr + dt * (+X.p.rate || 0)) % SOL; sunAt(); }
      if (pl) { pl.t += dt * 4; const one = pl.d, u = pl.t < one ? pl.t / one : 2 - pl.t / one; if (pl.t >= one && !pl.got) { pl.got = true; X.note("Дохио Дэлхийд хүрлээ: " + one.toFixed(1) + " мин. Хариу буцаж байна…"); }
        pulse.position.copy(base.dishPos).addScaledVector(eDir, 7000 * Math.pow(clamp(u, 0, 1), 1.6)); pulse.scale.setScalar(3 + 40 * clamp(u, 0, 1));
        if (pl.t >= 2 * one) { delayM = one * (1 + 0.004 * (S.rnd() - 0.5)); pl = null; pulse.visible = beam.visible = false; card(); X.note("Хариу ирлээ: нийт " + (2 * delayM).toFixed(1) + " мин → нэг чиглэлд " + delayM.toFixed(1) + " мин, зай d = c·t ≈ " + fmt.num(delayM * 60 * 299792.458 / 1e6, 4) + " сая км."); } }
    },
    read() { const p = P(); return [["Дэлхий хүртэл", fmt.num(geo.d * 149.5979, 4), "сая км"], [pl ? "Секунд хэмжигч (явж буй дохио)" : "Хэмжсэн саатал (нэг чиглэлд)", pl ? pl.t.toFixed(1) : delayM ? delayM.toFixed(1) : "—", "мин"], ["Нарны урсгал (агаарын дээр)", fmt.num(flux(), 3), "Вт/м²"], ["Нарны өндөр", (Math.asin(clamp(mu, -1, 1)) * R2D).toFixed(0), "°"], ["Нарны зайн чадал", fmt.num(Ps, 3), "кВт"], ["Нийлүүлэлт / хэрэгцээ", fmt.num(Ps + p.pNuc, 3) + " / " + fmt.num(p.dem, 3), "кВт"], ["Хөөргөх цонх", Math.abs(geo.ph * R2D - 44) < 6 ? "нээлттэй (Ангараг 44° түрүүлсэн)" : "фазын өнцөг " + (geo.ph * R2D).toFixed(0) + "°", ""]]; },
    busy: () => !!run || !!pl,
    snap: () => ({ hr }), load(s) { if (Number.isFinite(s.hr)) { hr = clamp(s.hr, 0, SOL); sunAt(); } },
  };
} };

/* ======================= m05 — Сансрын аялал жуулчлал ======================= */
/* Суборбитал пуужин — New Shepard ангиллын ерөнхий загвар. Нийтэд зарласан: BE-3 хөдөлгүүрийн түлхэлт ≈ 490 кН, шаталт ≈ 140 с, апогей ≈ 100–107 км,
   нислэг ≈ 10–11 мин, жингүйдэл ≈ 3–4 мин, 6 суудал, капсул Ø ≈ 3.7 м (Blue Origin-ы хэвлэлийн мэдээлэл). Карманы шугам 100 км (FAI); АНУ-ын нисэх хүчин 80 км (50 миль).
   Ойролцоо (нийтэд зарлагдаагүй, таамаг): хөөрөх масс 36 т, капсул 3.4 т + зорчигч 100 кг/хүн, I_sp 290 с, C_d (пуужин 0.4, капсул 1.1), шүхрийн C_d·A.
   Агаар мандал: ρ = 1.225·e^(−h/7.2 км). Нислэг цэвэр босоо. Зочид буудал: a = ω²R; тав тухын хязгаар ≈ 2 эрг/мин (дасаагүй хүн), 4–6 эрг/мин (дассан) — Graybiel (1977), Hall (1999)-ийн тойм. */
function buildSuborbital(S) {
  const T = S.T, h = S.hw, bo = new T.Group(), cap = new T.Group(), wh = h.M.white, dk = h.M.dark;
  put(bo, h.cyl(1.85, 13.5, wh, { seg: 32 }), 0, 1.2, 0); put(bo, h.cyl(1.87, 0.9, dk, { seg: 32 }), 0, 1.2, 0); put(bo, h.cyl(1.87, 0.5, h.paint("#1f4fa3", 0.5), { seg: 32 }), 0, 9, 0); put(bo, h.cyl(1.85, 1.2, wh, { r2: 1.5, seg: 32 }), 0, 14.7, 0);
  put(bo, arc(S, 2.25, 1.3, wh, 0, TAU), 0, 14.4, 0); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, c = Math.cos(a), s = Math.sin(a); put(bo, h.box(0.5, 1.1, 0.12, h.M.alu), c * 2.05, 14.5, s * 2.05, 0, -a, 0); put(bo, h.box(1.5, 2.4, 0.12, wh), c * 2.5, 12.2, s * 2.5, 0, -a, 0); put(bo, h.box(1.3, 2.0, 0.14, dk), c * 2.45, 0.2, s * 2.45, 0, -a, 0);
    bo.add(strut(S, [c * 1.8, 2.6, s * 1.8], [c * 3.0, 0, s * 3.0], 0.11, h.M.alu)); put(bo, h.cyl(0.35, 0.1, h.M.alu, { seg: 10 }), c * 3.0, 0, s * 3.0); }
  put(bo, h.nozzle(0.35, 0.95, 1.5), 0, 1.2, 0); put(bo, h.cyl(1.2, 0.5, h.M.steel, { seg: 20 }), 0, 0.9, 0);
  const fl = h.flame(1.1, 22, { color: "#9fc4ff", core: "#ffffff" }); fl.position.y = -0.3; bo.add(fl); fl.set(0);
  info(bo, "Хөөргөх шат (дахин ашиглагддаг)", "Шингэн устөрөгч + шингэн хүчилтөрөгчөөр ажиллах нэг хөдөлгүүр (≈ 490 кН). Капсулыг салгасны дараа цагираг далавч, тоормосны хавтсаар тогтворжиж, хөдөлгүүрээ дахин асаан босоогоор буудаг.");
  put(cap, h.lathe([[1.85, 0], [1.85, 0.5], [1.7, 1.5], [1.25, 2.6], [0.6, 3.25], [0, 3.4]], wh, 36), 0, 0.25, 0); put(cap, h.cyl(1.86, 0.3, dk, { seg: 32 })); put(cap, h.nozzle(0.2, 0.5, 0.5), 0, 0, 0);
  for (let k = 0; k < 6; k++) { const a = k * TAU / 6, c = Math.cos(a), s = Math.sin(a); put(cap, h.box(0.78, 1.05, 0.08, h.M.glass), c * 1.74, 1.0, s * 1.74, 0, -a + PI / 2, 0); put(cap, h.box(0.94, 1.22, 0.05, dk), c * 1.7, 0.92, s * 1.7, 0, -a + PI / 2, 0); }
  put(cap, h.cyl(0.5, 0.25, h.M.steel, { seg: 16 }), 0, 3.6, 0);
  info(cap, "Зорчигчийн капсул", "6 суудал, том цонхнууд. Хөөргөх шатнаас салсны дараа инерцээр дээшилж 3–4 минут жингүйдэлд байна. Агаар мандалд буцаж орохдоо өргөн ёроолоороо тоормослож (≈ 5 g), 3 шүхрээр бууна.");
  const ch = new T.Group(); ch.position.y = 3.7; cap.add(ch); for (let k = 0; k < 3; k++) { const a = k * TAU / 3, c = Math.cos(a), s = Math.sin(a), cn = put(ch, h.lathe([[0, 3.2], [2.8, 2.7], [4.6, 1.4], [5.2, 0]], h.paint(k % 2 ? "#e2542c" : "#f3f4f6", 0.8), 20), c * 5.6, 17, s * 5.6); cn.rotation.set(s * 0.28, 0, -c * 0.28);
    for (let q = 0; q < 5; q++) { const b = q * TAU / 5; ch.add(strut(S, [0, 0, 0], [c * 5.6 + Math.cos(b) * 4.8, 17.2, s * 5.6 + Math.sin(b) * 4.8], 0.025, h.M.steel)); } } ch.visible = false;
  return { bo, cap, fl, ch };
}
function buildHotel(S) {
  const T = S.T, h = S.hw, g = new T.Group(), spin = new T.Group(); g.add(spin);
  put(spin, torus(S, 60, 5, h.M.white), 0, 0, 0); put(spin, torus(S, 54.9, 0.5, h.M.alu), 0, 0, 0);
  for (let k = 0; k < 4; k++) { const a = k * PI / 2; put(spin, h.cyl(1.8, 50, h.M.alu, { seg: 16 }), Math.cos(a) * 6, Math.sin(a) * 6, 0, 0, 0, a - PI / 2); }
  const win = new T.InstancedMesh(new T.BoxGeometry(2.6, 1.6, 0.3), S.V.M.emissive ? S.V.M.emissive("#ffe9b0", 1.6) : h.M.glass, 96), dm = new T.Object3D(); for (let i = 0; i < 96; i++) { const a = i / 48 * TAU, sg = i < 48 ? 1 : -1; dm.position.set(Math.cos(a) * 60, Math.sin(a) * 60, sg * 4.95); dm.rotation.set(0, 0, a + PI / 2); dm.updateMatrix(); win.setMatrixAt(i, dm.matrix); } spin.add(win);
  put(g, h.cyl(7, 22, h.M.silver, { seg: 28 }), 0, 0, -11, PI / 2, 0, 0); put(g, h.cyl(3, 8, h.M.alu, { seg: 20 }), 0, 0, 11, PI / 2, 0, 0); put(g, h.cyl(3.4, 1, h.M.steel, { seg: 20 }), 0, 0, 19, PI / 2, 0, 0); put(g, h.truss(26, 3, h.M.alu, 8), 0, 0, -37, PI / 2, 0, 0);
  for (const sg of [1, -1]) { put(g, h.panel(40, 12, { cols: 12, rows: 3 }), sg * 26, 0, -30, 0, 0, 0); put(g, h.box(14, 0.15, 9, h.paint("#f6f8fa", 0.3)), 0, sg * 14, -24); }
  const cp = new T.Group(); cp.position.set(0, 0, 20); cp.rotation.x = PI / 2; g.add(cp); put(cp, h.lathe([[0.8, 0], [1.85, 2.6], [1.85, 3.0]], h.M.white, 24)); put(cp, h.cyl(1.85, 3.5, h.M.white, { seg: 24 }), 0, 3, 0);
  return { g, spin };
}
MODES.m05 = { title: "Сансрын аялал жуулчлал", scene: { unit: 1, hardware: true, sky: { mw: 0.5 }, fly: { max: 60 }, far: 500000, nearMax: 0.4, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  phoneCard(S);
  const T = S.T, R = S.V.root, RE = 6371e3, MDRY0 = 36000, MCAP0 = 3400, MPAX = 100, ISP = 290, AREA = 10.8, CDA = 0.4, CDC = 1.1;
  const env = groundSky(S, { R: 240000, fog: 55000, g1: "#b79a6a", g2: "#8f7b52", hor: "#c9d6e6", top: "#3b74c4" }), world = env.g; hwSun(S, 300000, 1);
  const LAT = 31.42 * D2R, earth = S.planet("earth", { r: 6371, pos: [0, -6471, 0], nav: false, label: false, pole: [Math.cos(LAT), Math.sin(LAT), 0], atm: ["#5b9bff", 0.9, 0.0035] }); const spin0 = spinTo(S, earth, LAT, -104.76 * D2R, [0, 1, 0]); earth.spin(spin0); earth.show(false);
  const v = buildSuborbital(S), stack = new T.Group(); R.add(stack); stack.add(v.bo, v.cap); v.cap.position.y = 15.9; pickInfo(S);
  const h = S.hw; { const pad = new T.Group(); world.add(pad); put(pad, h.cyl(26, 0.5, h.paint("#8d9096", 0.9), { seg: 48 }), 0, -0.5, 0); put(pad, h.truss(24, 2.6, h.paint("#b4472e", 0.7), 8), -7.5, 0, 0); put(pad, h.box(5.6, 0.5, 2.2, h.M.alu), -4.2, 17.5, 0); put(pad, h.box(4, 3.2, 4, h.M.alu), -7.5, 24, 0);
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.9; put(pad, h.truss(34, 1.1, h.M.steel, 12), Math.cos(a) * 21, 0, Math.sin(a) * 21); } put(pad, h.ball(4.5, h.M.white), 30, 4.5, -22); put(pad, h.tank(2.4, 12, h.M.white), 36, 2.4, 10, 0, 0, PI / 2); put(pad, h.box(12, 5, 8, h.paint("#c9ccd2", 0.8)), -40, 0, 30);
    put(pad, h.cyl(30, 0.3, h.paint("#70747c", 0.9), { seg: 48 }), 420, -0.3, -260); put(pad, h.box(470, 0.08, 7, h.paint("#3c4048", 0.9)), 222, -0.02, -138, 0, 0.555, 0); }
  const karman = S.circle(60, { color: "#fbbf24", opacity: 0.9, n: 96 }); R.add(karman); const kPos = new T.Vector3(60, 0, 0), kMk = S.mark(() => (karman.visible ? kPos : null), "Карманы шугам — 100 км", { color: "#fbbf24" });
  const hotel = buildHotel(S); hotel.g.visible = false; R.add(hotel.g);
  let st = "pad", t = 0, hh = 0, vv = 0, m = 0, used = 0, felt = 1, apo = 0, tW = 0, gUp = 0, gDn = 0, meco = null, Lp = null, lastP = -1, nrow = 0, sepT = 0, cdaCh = 0, tCh = 0, x100 = false, ang = 0, last = null;
  const rho = (z) => (z < 150e3 ? 1.225 * Math.exp(-z / 7200) : 0), gAt = (z) => G0 * Math.pow(RE / (RE + z), 2), mm = (s) => Math.floor(s / 60) + ":" + ("0" + Math.floor(s % 60)).slice(-2);
  const PP = () => ({ F: +X.p.F * 1e3, tb: +X.p.tb, pax: +X.p.pax | 0, mc: MCAP0 + MPAX * (+X.p.pax | 0) });
  S.clock.text = () => (X.p.type === "orb" ? "Тойрог замын зочид буудал (концепц)<small>400 км өндөр · v = 7.67 км/с</small>" : st === "pad" ? "Хөөргөхөд бэлэн" : "T+ " + mm(t) + "<small>" + ({ burn: "хөдөлгүүр ажиллаж байна", coast: felt < 0.05 ? "жингүйдэл" : vv > 0 ? "инерцээр дээшилж байна" : "агаар мандалд тоормослож байна", chute: "шүхрээр бууж байна", done: "газардлаа" }[st] || "") + "</small>");
  function toPad() { st = "pad"; t = hh = vv = used = apo = tW = gUp = gDn = sepT = cdaCh = tCh = 0; felt = 1; meco = null; x100 = false; lastP = -1; const p = PP(); m = MDRY0 - (6 - p.pax) * MPAX; v.fl.set(0); v.ch.visible = false; v.bo.position.set(0, 0, 0); v.bo.rotation.set(0, 0, 0); if (v.bo.parent !== stack) stack.add(v.bo); view(); X.plotClear(); }
  function view() { const orb = X.p.type === "orb"; world.position.y = -hh; world.position.x = st === "pad" || st === "burn" ? 0 : -170 * sstep(0, 200, t - sepT); world.position.z = st === "pad" || st === "burn" ? 0 : 60 * sstep(0, 200, t - sepT); const k = Math.exp(-hh / 11000); env.dome.material.opacity = orb ? 0 : k; env.u.uFog.value.copy(env.hor).multiplyScalar(0.25 + 0.75 * k); env.u.uF.value = 55000 + hh * 5; world.visible = !orb && hh < 30000; earth.show(orb || hh >= 30000); earth.pos.y = -6371 - (orb ? 400 : hh / 1000);
    const dk = 100000 - hh; if (!orb) earth.spin(spin0); karman.visible = !orb && Math.abs(dk) < 14000; karman.position.y = dk; kPos.set(60, dk, 0); stack.visible = !orb; hotel.g.visible = orb; }
  function step(d) {
    let thr = 0; if (st === "burn") { if (t >= Lp.tb || used >= 30000) { st = "coast"; meco = { t, h: hh, v: vv }; sepT = t; m = Lp.mc; X.step(1); } else { const dm = (Lp.F / (ISP * G0)) * d; thr = Lp.F; used += dm; m -= dm; } }
    if (st === "coast" && vv < 0 && hh < 3000) { st = "chute"; tCh = t; v.ch.visible = true; }
    let cda = st === "burn" ? CDA * AREA : CDC * AREA; if (st === "chute") { const a = t - tCh; cda += 30 * clamp(a / 4, 0, 1) + (hh < 1600 ? 1250 * Math.pow(clamp((a - cdaCh) / 8, 0, 1), 3) : 0); if (hh >= 1600) cdaCh = a; }
    const q = 0.5 * rho(hh) * vv * vv, D = q * cda * Math.sign(vv), a = (thr - D) / m - gAt(hh); felt = Math.abs((thr - D) / m) / G0;
    if (st === "burn") gUp = Math.max(gUp, felt); else gDn = Math.max(gDn, felt); if (st !== "burn" && felt < 0.05) tW += d;
    vv += a * d; hh += vv * d; t += d; if (hh > apo) apo = hh; if (hh >= 100000) x100 = true;
    if (hh <= 0 && t > 3) { hh = 0; vv = 0; felt = 1; st = "done"; finish(); } }
  function finish() { const p = Lp, e = G0 * RE * apo / (RE + apo) / 1e6, id = p.tb + "/" + p.F + "/" + p.pax; last = { apo, tW }; X.step(2);
    X.row(["Суборбитал нислэг", "шаталт " + p.tb + " с, " + p.F / 1e3 + " кН, " + p.pax + " зорчигч", +(apo / 1e3).toFixed(1), Math.round(tW), gUp.toFixed(1) + " / " + gDn.toFixed(1), mm(t) + " мин", +e.toFixed(2), (x100 ? "Карманы шугамыг давсан" : apo >= 80000 ? "80 км давсан, 100 км хүрээгүй" : "сансарт хүрээгүй") + "; түлш " + (used / 1e3 / Math.max(1, p.pax)).toFixed(1) + " т/зорчигч"]); nrow++;
    if (nrow >= 2) X.result("Суборбитал нислэг ердөө <b>≈ 10 минут</b> үргэлжилж, хөдөлгүүр унтарснаас агаар мандалд буцаж орох хүртэл <b>жингүйдэл</b> (чөлөөт уналт) " + Math.round(tW) + " с орчим байна. Апогей нь хөдөлгүүр унтрах үеийн хурдаас h ≈ h₀ + v²/2g гэж тодорхойлогдоно. Хамгийн их ачаалал хөөрөхөд биш, <b>буцаж орохдоо</b> (≈ " + gDn.toFixed(1) + " g) тохионо. 100 км хүрэх энерги ≈ <b>1 МЖ/кг</b>, харин тойрог замд (7.67 км/с) гарахад ≈ <b>33 МЖ/кг</b>, Сарыг тойроход ≈ 60 МЖ/кг — иймээс тойрог замын аялал хэдэн арав дахин их түлш шаардана. Эргэдэг зочид буудалд зохиомол таталцал a = ω²R; тав тухтай байлгахын тулд эргэлтийг ≈ 2 эрг/мин-ээс бага, радиусыг том авна."); }
  const hot = () => { const Rr = +X.p.R, rpm = +X.p.rpm, w = rpm * TAU / 60; return { Rr, rpm, w, g: w * w * Rr / G0, T: 60 / rpm, cor: 2 * 1 / (w * Rr), grad: 1.8 / Rr, vrim: w * Rr }; };
  function card() { if (X.p.type === "orb") { const q = hot(); S.card("<h5>Эргэдэг зочид буудал (концепц)</h5><table>" + row2("Зохиомол таталцал ω²R", q.g.toFixed(2) + " g") + row2("Нэг эргэлт", q.T.toFixed(1) + " с") + row2("Ирмэгийн хурд", fmt.num(q.vrim, 3) + " м/с") + row2("Кориолис (1 м/с алхахад)", (q.cor * 100).toFixed(0) + " % жингийн") + row2("Толгой–хөлийн ялгаа", (q.grad * 100).toFixed(1) + " %") + row2("Тав тух", q.rpm <= 2 ? "тав тухтай" : q.rpm <= 4 ? "дасах шаардлагатай" : "толгой эргэнэ") + "</table><small>Тойрог замд хүрэх энерги ≈ 33 МЖ/кг</small>"); return; }
    const p = PP(), m0 = MDRY0 - (6 - p.pax) * MPAX; S.card("<h5>Нислэгийн өмнөх тооцоо</h5><table>" + row2("Хөөрөх масс", fmt.num(m0 / 1e3, 3) + " т") + row2("T/W", (p.F / (m0 * G0)).toFixed(2)) + row2("Шатах түлш", fmt.num(p.F / (ISP * G0) * p.tb / 1e3, 3) + " т") + row2("Капсул + зорчигч", fmt.num(p.mc / 1e3, 3) + " т") + (last ? row2("Сүүлийн нислэг", (last.apo / 1e3).toFixed(1) + " км, жингүйдэл " + Math.round(last.tW) + " с") : "") + "</table><small>Зорилт: 100 км-ийг давж, буцах ачааллыг 6 g-ээс бага байлгах</small>"); }
  return {
    goal: "Суборбитал аяллын пуужинг хөөргөж <b>апогей, жингүйдлийн хугацаа, хөөрөх ба буцаж орох үеийн g ачаалал</b>-ыг хэмжинэ. Шаталтын хугацаа, түлхэлт нислэгийн профайлд хэрхэн нөлөөлөхийг судалж, 100 км-т хүрэх энергийг тойрог замынхтай харьцуулна. Эргэдэг зочид буудлын зохиомол таталцал, тав тухын хязгаарыг тооцно.",
    kit: ["Суборбитал пуужин: дахин ашиглагдах хөөргөх шат + 6 суудалтай капсул (1 нэгж = 1 м)", "Хурдатгал хэмжигч (мэдрэгдэх ачаалал, g), өндөр, хурд хэмжигч", "Карманы шугамын тэмдэг (100 км)", "Тойрог замын эргэдэг зочид буудлын концепц загвар"],
    theory: "Босоо нислэг: m·a = F − m·g − D, D = ½ρv²·C<sub>d</sub>A. Хөдөлгүүр унтарсны (MECO) дараа капсул зөвхөн таталцлын нөлөөнд — <b>чөлөөт уналтад</b> байх тул дотор нь жингүйдэл мэдрэгдэнэ (дээшилж байгаа ч гэсэн!).<br>Апогей: <b>h ≈ h₀ + v₀²/2g</b>; жингүйдлийн хугацаа ≈ 2v₀/g + …<br>Буцаж орох ачаалал: a<sub>max</sub> ≈ v²/(2e·H), H ≈ 7.2 км — хурд их байх тусам огцом өснө.<br>Хувийн энерги: 100 км-т g·h ≈ 1 МЖ/кг; тойрог замд ½v² + g·h ≈ 33 МЖ/кг (v = 7.67 км/с).<br>Зочид буудал: <b>a = ω²R</b>; Кориолисын хурдатгал 2ωv — алхах, толгой эргүүлэхэд мэдрэгдэнэ, ω бага (R том) байх тусам сул.",
    safety: "Пуужин New Shepard ангиллын ерөнхий загвар: масс, I<sub>sp</sub>, C<sub>d</sub>, шүхрийн үзүүлэлт нь нийтэд зарлагдаагүй тул ойролцоо таамаг. Нислэг цэвэр босоо, салхигүй. 30 км-ээс дээш Дэлхийг 1:1000 масштабаар харуулсан (капсул харьцангуй том харагдана). Хөөргөх шатны буултыг бүдүүвчилсэн. Зочид буудал — концепц; хүний дүрсийг оруулаагүй.",
    steps: ["«Хөөргөх» товчийг дарж нислэгийг ажигла: хөдөлгүүр унтрах, Карманы шугам, апогей, буцаж орох, шүхэр.", "g ачааллын графикаас жингүйдлийн хэсэг (≈ 0 g) ба буцаж орох оргилыг ол.", "Шаталтын хугацааг өөрчилж 100 км-ийг яг давах хамгийн бага утгыг ол.", "Шаталтыг уртасгахад жингүйдэл уртсах боловч буцах ачаалал хэрхэн өсөхийг хэмж.", "«Тойрог замын зочид буудал»-ыг сонгож 1 g авахын тулд радиус, эргэлтийг тохируулан «Бүртгэх».", "Суборбитал ба тойрог замын аяллын энергийг (МЖ/кг) харьцуул."],
    params: [
      { k: "type", n: "Аяллын төрөл", opts: [["sub", "Суборбитал нислэг"], ["orb", "Тойрог замын зочид буудал (концепц)"]], v: "sub" },
      { k: "tb", n: "Шаталтын хугацаа", u: "с", min: 90, max: 150, step: 1, v: 122 },
      { k: "F", n: "Түлхэлт", u: "кН", min: 400, max: 490, step: 10, v: 490 },
      { k: "pax", n: "Зорчигчийн тоо", u: "", min: 1, max: 6, step: 1, v: 6 },
      { k: "R", n: "Зочид буудлын радиус", u: "м", min: 20, max: 250, step: 5, v: 60 },
      { k: "rpm", n: "Эргэлт", u: "эрг/мин", min: 0.5, max: 6, step: 0.1, v: 3 },
      { k: "rate", n: "Цагийн хурд", opts: [[20, "20×"], [1, "1× (бодит)"], [5, "5×"], [60, "60×"]], v: 20 },
    ],
    actions: [{ k: "go", n: "Хөөргөх", pri: true, icon: "play" }, { k: "ff", n: "Газардах хүртэл гүйлгэх", icon: "arrow" }, { k: "rec", n: "Зочид буудлыг бүртгэх", icon: "plus" }],
    chart: { x: "Хугацаа, с", y: "Мэдрэгдэх ачаалал, g", type: "line", series: [{ n: "g(t)", c: "#e11d48" }, { n: "Өндөр ÷ 25 км", c: "#2563eb" }], lines: [{ y: 1, n: "1 g", c: "#94a3b8" }, { y: 4, n: "100 км", c: "#fbbf24" }] },
    cols: ["Төрөл", "Тохиргоо", "Апогей / өндөр, км", "Жингүйдэл, с", "Оргил g (хөөрөлт / буулт)", "Хугацаа", "Энерги, МЖ/кг", "Үр дүн"],
    reset() { nrow = 0; last = null; ang = 0; toPad(); card(); S.frame({ center: [0, 12, 0], w: 52, h: 36, dir: [0.72, 0.12, 0.68] }, 0); },
    onParam(k) { if (k === "type") { if (st !== "pad") toPad(); view(); card(); if (X.p.type === "orb") { S.frame({ center: [0, 0, 0], w: 2.9 * (+X.p.R), h: 2.5 * (+X.p.R), dir: [0.45, 0.25, 0.85] }, 0); X.step(4); } else S.frame({ center: [0, 12, 0], w: 52, h: 36, dir: [0.72, 0.12, 0.68] }, 0); }
      else if (k === "R" || k === "rpm") { hotel.g.scale.setScalar(+X.p.R / 60); card(); if (k === "R" && X.p.type === "orb") S.frame({ center: [0, 0, 0], w: 2.9 * (+X.p.R), h: 2.5 * (+X.p.R), dir: [0.45, 0.25, 0.85] }, 0); } else if (k !== "rate") { if (st === "pad") { toPad(); } card(); } },
    onAction(k) {
      if (k === "rec") { if (X.p.type !== "orb") { X.note("Эхлээд «Тойрог замын зочид буудал» төрлийг сонго."); return; } const q = hot(); X.row(["Зочид буудал (концепц)", "R = " + q.Rr + " м, " + q.rpm.toFixed(1) + " эрг/мин", 400, "—", q.g.toFixed(2) + " (зохиомол)", "T = " + q.T.toFixed(1) + " с", 33.1, "Кориолис " + (q.cor * 100).toFixed(0) + " % — " + (q.rpm <= 2 ? "тав тухтай" : q.rpm <= 4 ? "дасах шаардлагатай" : "толгой эргэнэ")]); nrow++; X.step(4); return; }
      if (X.p.type === "orb") { X.note("Суборбитал нислэгийг сонгож хөөргөнө."); return; }
      if (k === "ff") { if (st === "pad" || st === "done") { X.note("Эхлээд пуужингаа хөөрга."); return; } let n = 0; while (st !== "done" && n++ < 120000) { step(0.02); plot(); } view(); pose(); return; }
      if (st === "burn" || st === "coast" || st === "chute") return; toPad(); Lp = PP(); const m0 = MDRY0 - (6 - Lp.pax) * MPAX; if (Lp.F / (m0 * G0) <= 1.02) { X.note("T/W ≤ 1: пуужин хөөрөхгүй."); return; } m = m0; st = "burn"; X.step(0);
    },
    tick(dt) {
      if (X.p.type === "orb") { ang += hot().w * dt; hotel.spin.rotation.z = ang; hotel.g.scale.setScalar(+X.p.R / 60); earth.spin(S.t * 0.01); return; }
      if (st === "burn" || st === "coast" || st === "chute") { let rem = dt * (+X.p.rate || 20); while (rem > 1e-9 && st !== "done") { const d = Math.min(rem, 0.02); step(d); rem -= d; plot(); } view(); }
      pose();
    },
    read() { if (X.p.type === "orb") { const q = hot(); return [["Зохиомол таталцал", q.g.toFixed(2), "g"], ["Эргэх үе", q.T.toFixed(1), "с"], ["Ирмэгийн хурд", fmt.num(q.vrim, 3), "м/с"], ["Кориолис / жин (1 м/с)", (q.cor * 100).toFixed(0), "%"], ["Толгой–хөлийн ялгаа", (q.grad * 100).toFixed(1), "%"]]; }
      return [["Өндөр", fmt.num(hh / 1e3, 4), "км"], ["Хурд", fmt.num(vv, 4), "м/с"], ["Мэдрэгдэх ачаалал", felt.toFixed(2), "g"], ["Жингүйдлийн хугацаа", Math.round(tW), "с"], ["Апогей", fmt.num(apo / 1e3, 4), "км"], ["Оргил g (хөөрөлт / буулт)", gUp.toFixed(1) + " / " + gDn.toFixed(1), ""]]; },
    busy: () => st === "burn" || st === "coast" || st === "chute",
    snap: () => ({ st: st === "pad" ? "pad" : "run" }), load() {},
  };
  function plot() { const pi = Math.floor(t / 2.5); if (pi !== lastP) { lastP = pi; X.plot(0, +t.toFixed(1), +Math.min(felt, 12).toFixed(2)); X.plot(1, +t.toFixed(1), +(hh / 25000).toFixed(2)); } }
  function pose() { const on = st === "burn"; v.fl.set(on ? 1 : 0); v.cap.position.y = st === "pad" || st === "burn" ? 15.9 : 15.9 * (1 - sstep(0, 90, t - sepT)); if (st === "coast" || st === "chute" || st === "done") { const a = t - sepT; if (st === "done" || a > 150) { if (v.bo.parent !== world) { world.add(v.bo); v.bo.position.set(420, 0, -260); v.bo.rotation.set(0, 0, 0); } } else { v.bo.position.set(0.5 * a, -1.2 * a - 0.02 * a * a - 15.9 * sstep(0, 90, a), 0.3 * a); v.bo.rotation.z = Math.min(0.25, a * 0.004); } } v.ch.visible = st === "chute" || st === "done"; }
} };

/* ======================= m06 — Астероидын судалгаа ======================= */
/* Эх сурвалж: Бенну — Lauretta нар (Nature 568, 2019), Scheeres нар (Nat. Astron. 3, 2019): D = 490 м, M = 7.329×10¹⁰ кг, ρ = 1.19 г/см³, P = 4.296 ц;
   Ярковскийн шилжилт −284 м/жил (Chesley нар 2014; Farnocchia нар 2021). Рюгү — Watanabe нар (Science 364, 2019): D = 896 м, M = 4.50×10¹¹ кг, ρ = 1.19, P = 7.633 ц.
   Итокава — Fujiwara нар (Science 312, 2006): 535 × 294 × 209 м, M = 3.51×10¹⁰ кг, ρ = 1.9, P = 12.132 ц. Эрос — Yeomans нар (Science 289, 2000): 34.4 × 11.2 × 11.2 км,
   M = 6.687×10¹⁵ кг, ρ = 2.67, P = 5.270 ц. Психея — Shepard нар (PSJ 2, 2021), Elkins-Tanton нар (2020): 278 × 238 × 171 км, M ≈ 2.29×10¹⁹ кг, ρ ≈ 4.0, P = 4.196 ц.
   Нислэгийн огноо — NASA / JAXA-гийн албан мэдээ. Ойролцоо: солирын үрлийн нягт (CM 2.9, LL / энгийн хондрит 3.5, төмөр-никель 7.8 г/см³ — Britt & Consolmagno-гийн тойм),
   хэлбэрүүд нь бодит хэлбэрийн загвар биш, гол онцлогийг (эргэдэг ээрүүл, «халиу», гонзгой) дуурайсан процедур хэлбэр. */
const ASTEROIDS = [
  { k: "bennu", n: "Бенну (101955)", R: 0.245, M: 7.329e10, rho: 1.19, P: 4.296, dir: -1, grain: 2.9, gn: "CM хондрит", type: "B — нүүрстөрөгчлөг, овоолсон нуранги", col: "#6a635a", shape: "top", bs: [0.02, 0.07], mis: "OSIRIS-REx (NASA): 2018.12.03 хүрсэн · 2020.10.20 дээж авсан (TAG) · 2023.09.24 121.6 г буцаасан", ex: "Ярковскийн шилжилт: a жилд −284 м" },
  { k: "ryugu", n: "Рюгү (162173)", R: 0.448, M: 4.50e11, rho: 1.19, P: 7.633, dir: -1, grain: 2.9, gn: "CM / CI хондрит", type: "C — нүүрстөрөгчлөг, овоолсон нуранги", col: "#5d5852", shape: "top", bs: [0.02, 0.08], mis: "«Хаябуса-2» (JAXA): 2018.06.27 хүрсэн · 2019.02.22 ба 07.11 дээж авсан · 2020.12.06 5.4 г буцаасан", ex: "Жижиг сумаар хиймэл тогоо үүсгэсэн (2019.04.05)" },
  { k: "itokawa", n: "Итокава (25143)", R: 0.165, M: 3.51e10, rho: 1.9, P: 12.132, dir: -1, grain: 3.5, gn: "LL хондрит", type: "S — чулуулаг, хоёр хэсэг наалдсан нуранги", col: "#8f877a", shape: "ito", bs: [0.02, 0.09], mis: "«Хаябуса» (JAXA): 2005.09 хүрсэн · 2010.06.13 ~1 500 ширхэг тоос буцаасан — астероидын анхны дээж", ex: "535 × 294 × 209 м" },
  { k: "eros", n: "Эрос (433)", R: 8.42, M: 6.687e15, rho: 2.67, P: 5.27, dir: 1, grain: 3.5, gn: "энгийн хондрит", type: "S — чулуулаг, цул боловч ан цавтай", col: "#9a8b74", shape: "eros", bs: [0.004, 0.014], mis: "NEAR Shoemaker (NASA): 2000.02.14 тойрог замд орсон · 2001.02.12 гадаргад буусан анхны хөлөг", ex: "34.4 × 11.2 × 11.2 км" },
  { k: "psyche", n: "Психея (16)", R: 111, M: 2.29e19, rho: 3.98, P: 4.196, dir: 1, grain: 7.8, gn: "төмөр-никель", type: "M — металлаг (төмөр-никель + чулуулаг)", col: "#8b8d92", shape: "psy", bs: [0.003, 0.009], mis: "Psyche (NASA): 2023.10.13 хөөрсөн · 2029 онд хүрэхээр төлөвлөсөн", ex: "278 × 238 × 171 км" },
];
// дээж авах хөлөг (OSIRIS-REx маягийн ерөнхий загвар): +Y — астероидоос гадагш, дээж авах гар −Y рүү
function buildSampler(S) {
  const T = S.T, h = S.hw, g = new T.Group();
  put(g, h.box(2.4, 2.0, 2.4, h.M.foil), 0, -1, 0); put(g, h.cyl(1.3, 0.3, h.M.alu, { seg: 20 }), 0, 1.0, 0); put(g, h.dish(1.05, 0.35, h.M.white), 0, 1.3, 0); put(g, h.cyl(0.04, 0.8, h.M.steel, { seg: 6 }), 0, 1.3, 0);
  for (const sg of [1, -1]) { put(g, h.panel(2.6, 3.2, { cols: 3, rows: 4 }), sg * 2.75, 0, 0, -(PI / 2 - 0.35), 0, 0); put(g, h.cyl(0.06, 0.6, h.M.steel, { seg: 6 }), sg * 1.2, 0, 0, 0, 0, -sg * PI / 2); }
  g.add(strut(S, [0.3, -1, 0.6], [0.3, -2.6, 0.9], 0.05, h.M.alu)); g.add(strut(S, [0.3, -2.6, 0.9], [0.3, -4.0, 0.2], 0.05, h.M.alu)); put(g, h.cyl(0.32, 0.12, h.M.silver, { seg: 18 }), 0.3, -4.15, 0.2); put(g, h.ball(0.09, h.M.steel), 0.3, -2.6, 0.9);
  put(g, h.cone(0.42, 0.5, h.M.white, { seg: 18 }), -0.6, 1.0, 0.7); put(g, h.cyl(0.42, 0.12, h.M.dark, { seg: 18 }), -0.6, 0.9, 0.7); put(g, h.box(0.4, 0.3, 0.4, h.M.dark), 0.8, 1.0, -0.7); put(g, h.box(0.3, 0.5, 0.3, h.M.silver), -0.9, -1.4, -1.2);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { put(g, h.nozzle(0.05, 0.14, 0.25), x * 1.0, -1.0, z * 1.0); put(g, h.box(0.16, 0.16, 0.16, h.M.steel), x * 1.22, 0.7, z * 1.22); }
  put(g, h.nozzle(0.1, 0.3, 0.45), 0, -1.0, -0.5); put(g, h.ball(0.5, h.M.silver), 0, -0.2, 0);
  return g;
}
MODES.m06 = { title: "Астероидын судалгаа", scene: { unit: 1e3, sky: { mw: 0.6 }, ambient: 0.02, clock: { rate: 0, show: true } }, make(S, X) {
  phoneCard(S);
  const T = S.T, GK = 6.6743e-20, DS = 120000;   // G (км³/кг·с²)
  S.star({ k: "sun", n: "Нар", r: DS * 0.0042, pos: [DS, DS * 0.12, DS * 0.25], temp: 5772, gain: 1.5, spots: 0, corona: { size: 5, k: 0.3, rays: 0.4 } });
  // тойрог замын хавтгай: нормаль нь Нарны чиглэлээс 60° (хавтгай Нар руу 30° налуу); e1, e2 — хавтгайн суурь; PHS — хамгийн нарлаг цэгийн өнцөг
  const SUN = new T.Vector3(1, 0.12, 0.25).normalize(), ON = SUN.clone().multiplyScalar(0.5).addScaledVector(new T.Vector3().crossVectors(SUN, new T.Vector3(0, 1, 0)).normalize(), Math.sin(PI / 3)).normalize(), E1 = new T.Vector3(0, 1, 0).addScaledVector(ON, -ON.y).normalize(), E2 = new T.Vector3().crossVectors(ON, E1), DSN = SUN.clone().addScaledVector(ON, -SUN.dot(ON)).normalize(), PHS = Math.atan2(DSN.dot(E2), DSN.dot(E1));
  const orb = (r, ph, out) => out.copy(E1).multiplyScalar(r * Math.cos(ph)).addScaledVector(E2, r * Math.sin(ph));
  const sc = S.body({ k: "sc", n: "Судалгааны хөлөг", r: 0.002, proc: "flat", colors: ["#d9c27a"], flat: true, prio: 4 }); sc.distK = 14;
  const model = buildSampler(S); spaceMat(model);
  let waitTag = false, A = ASTEROIDS[0], ast = null, grp = null, rocks = null, radial = null, sK = 1, spin = 0, phi = 0.6, tS = 0, timing = null, Tm = 0, st = "orbit", tg = null, nrow = 0, dens = {}, ring = null; const done = new Set();
  const alt = () => Math.max(0, sc.pos.length() - A.R), ic = icon(S, sc, model, { len: 7, k: 0.085, min: 0.012, max: () => Math.max(0.012, alt() * 0.5) });
  const dust = S.puffs({ n: 40, gain: S.q === "hi" ? 0.035 : 0.08, at: () => ({ p: [0, 0, 0], s: 0.001, a: 0, c: [0.55, 0.5, 0.44] }) }), dv = [];
  for (let i = 0; i < 40; i++) dv.push(new T.Vector3());
  const nz = S.noise3(77), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), YV = new T.Vector3(0, 1, 0), dL = new T.Vector3();
  const ell = (d, c, s) => { const a = d.x * d.x / (s[0] * s[0]) + d.y * d.y / (s[1] * s[1]) + d.z * d.z / (s[2] * s[2]), b = -2 * (d.x * c[0] / (s[0] * s[0]) + d.y * c[1] / (s[1] * s[1]) + d.z * c[2] / (s[2] * s[2])), cc = c[0] * c[0] / (s[0] * s[0]) + c[1] * c[1] / (s[1] * s[1]) + c[2] * c[2] / (s[2] * s[2]) - 1, D = b * b - 4 * a * cc; return D < 0 ? 0 : (-b + Math.sqrt(D)) / (2 * a); };
  const pit = (d, cx, cy, cz, w, f) => { const dot = clamp((d.x * cx + d.y * cy + d.z * cz) / Math.hypot(cx, cy, cz), -1, 1), a = Math.acos(dot); return 1 - f * Math.exp(-(a * a) / (w * w)) + f * 0.25 * Math.exp(-Math.pow((a - w * 1.5) / (w * 0.4), 2)); };
  const SHAPES = {
    top: (d, sd) => (1 - 0.2 * Math.pow(Math.abs(d.y), 1.4) + 0.075 * Math.exp(-Math.pow(d.y / 0.17, 2))) * (0.93 + 0.14 * nz(d.x * 2.1 + sd, d.y * 2.1, d.z * 2.1, 4)) * (0.975 + 0.05 * nz(d.x * 9 + sd, d.y * 9, d.z * 9, 3)) * pit(d, 0.9, 0.1, 0.4, 0.22, 0.07) * pit(d, -0.3, -0.2, 0.9, 0.16, 0.05),
    ito: (d, sd) => Math.max(ell(d, [-0.28, 0, 0], [0.82, 0.48, 0.42]), ell(d, [0.72, 0.12, 0], [0.46, 0.36, 0.33])) * (0.9 + 0.2 * nz(d.x * 2.6 + sd, d.y * 2.6, d.z * 2.6, 4)) * (0.97 + 0.06 * nz(d.x * 10, d.y * 10 + sd, d.z * 10, 3)),
    eros: (d, sd) => ell(d, [0, 0.06 * (1 - 3 * d.x * d.x), 0], [2.05, 0.68, 0.66]) * (0.9 + 0.2 * nz(d.x * 2.2 + sd, d.y * 2.2, d.z * 2.2, 4)) * (0.975 + 0.05 * nz(d.x * 12, d.y * 12, d.z * 12 + sd, 3)) * pit(d, 0.1, 1, 0.15, 0.5, 0.2) * pit(d, -0.5, -0.3, 0.8, 0.3, 0.14) * pit(d, 0.85, 0.2, -0.5, 0.2, 0.1),
    psy: (d, sd) => ell(d, [0, 0, 0], [1.25, 0.77, 1.07]) * (0.94 + 0.12 * nz(d.x * 1.8 + sd, d.y * 1.8, d.z * 1.8, 4)) * (0.985 + 0.03 * nz(d.x * 14, d.y * 14 + sd, d.z * 14, 3)) * pit(d, 0.5, -0.7, 0.5, 0.3, 0.09) * pit(d, -0.8, 0.2, 0.55, 0.25, 0.07) * pit(d, 0.2, 0.6, -0.8, 0.2, 0.06) * pit(d, -0.2, -0.3, -0.9, 0.16, 0.05),
  };
  function build() {
    if (ast) { if (rocks) { grp.remove(rocks); rocks.geometry.dispose(); rocks.material.dispose(); } grp.traverse((o) => { if (o.isMesh && o !== rocks) { o.geometry.dispose(); o.material.dispose(); } }); ast.remove(); }
    const sd = ASTEROIDS.indexOf(A) * 13.7, f = SHAPES[A.shape], hi = !S.lo, geo = new T.SphereGeometry(1, hi ? 144 : 80, hi ? 96 : 52), p = geo.attributes.position, cs = new Float32Array(p.count * 3), base = S.col(A.col); let s3 = 0;
    const rr = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { v1.fromBufferAttribute(p, i).normalize(); rr[i] = f(v1, sd); s3 += rr[i] * rr[i] * rr[i]; }
    sK = A.R / Math.cbrt(s3 / p.count); radial = (d) => f(d, sd) * sK; let rmax = 0;
    for (let i = 0; i < p.count; i++) { v1.fromBufferAttribute(p, i).normalize(); const r = rr[i] * sK; if (r > rmax) rmax = r; p.setXYZ(i, v1.x * r, v1.y * r, v1.z * r); const c = 0.72 + 0.5 * nz(v1.x * 5 + 3, v1.y * 5, v1.z * 5 + sd, 3) + 0.25 * (nz(v1.x * 22, v1.y * 22 + 7, v1.z * 22, 2) - 0.5); cs[i * 3] = base.r * c; cs[i * 3 + 1] = base.g * c; cs[i * 3 + 2] = base.b * c; }
    geo.setAttribute("color", new T.BufferAttribute(cs, 3)); geo.computeVertexNormals();
    ast = S.body({ k: "ast", n: A.n, r: rmax, proc: "rocky", color: A.col, prio: 5 }); ast.mesh.visible = false; A.rmax = rmax;
    grp = new T.Group(); ast.g.add(grp); grp.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: A.k === "psyche" ? 0.7 : 0.96, metalness: A.k === "psyche" ? 0.35 : 0.02 })));
    rocks = S.rocks({ n: S.lo ? 110 : 260, seed: 40 + ASTEROIDS.indexOf(A), color: A.col, parent: grp, at: (i, r) => { const u = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - u * u); v2.set(q * Math.cos(a), u, q * Math.sin(a)); const rs = radial(v2), s = A.R * (A.bs[0] + (A.bs[1] - A.bs[0]) * Math.pow(r(), 3)); return { p: [v2.x * (rs - s * 0.3), v2.y * (rs - s * 0.3), v2.z * (rs - s * 0.3)], s }; } });
  }
  const GM = () => GK * A.M, ro = () => (+X.p.rk || 4) * A.R, nMot = (r) => Math.sqrt(GM() / (r * r * r)), vEsc = () => Math.sqrt(2 * GM() / A.R) * 1e5, spinAt = (t) => A.dir * TAU * t / (A.P * 3600);
  const surfAt = (dirW, t) => { dL.copy(dirW).applyAxisAngle(YV, -spinAt(t)); return radial(dL); };
  const autoRate = () => TAU / nMot(ro()) / 9;
  S.clock.text = () => "Өнгөрсөн: " + fmt.time(tS) + "<small>" + (st === "orbit" ? (timing ? "секунд хэмжигч: " + fmt.time(tS - timing.t0) : waitTag ? "буух цэгийн эсрэг тал руу явж байна" : "тойрог замд") : { xfer: "гадарга руу шилжиж байна", desc: "босоо бууж байна", contact: "гадаргад хүрлээ — дээж авч байна", away: "гадаргаас холдож байна" }[st]) + "</small>";
  function card() { const V = A.M / (A.rho * 1e12), g = GM() / (A.R * A.R) * 1e3; S.card("<h5>" + esc(A.n) + "</h5><table>" + row2("Диаметр", fmt.num(2 * A.R * (A.R < 1 ? 1000 : 1), 3) + (A.R < 1 ? " м" : " км")) + row2("Эзлэхүүн V", (V < 100 ? fmt.num(V, 3) : fmt.sci(V, 3)) + " км³") + row2("Эргэх үе", A.P + " ц") + row2("Гадаргын g", fmt.sci(g, 2) + " м/с²") + row2("Үрлийн нягт", A.grain + " г/см³") + "</table><small>" + esc(A.type) + " · үрэл: " + esc(A.gn) + " · " + esc(A.ex) + "<br>" + esc(A.mis) + "</small>"); }
  function home(sec) { const r = Math.max(ro(), A.R * 2); S.frame({ focus: "ast", center: [0, 0, 0], w: r * 2.5, h: r * 2.25, dir: [1, 0.2, 0.72] }, sec); }
  function orbitSet() { if (!ring) { ring = S.circle(1, { normal: [ON.x, ON.y, ON.z], color: "#7dd3fc", opacity: 0.75, n: 180 }); ring.frustumCulled = false; } ring.scale.setScalar(ro()); ring.visible = true; }
  function place() { if (st === "orbit") orb(ro(), phi, sc.pos); v1.copy(sc.pos).normalize(); ic.pv.quaternion.setFromUnitVectors(YV, v1); grp.rotation.y = spinAt(tS); }
  // TAG-ийн дараалал
  function tagStart() { const r0 = ro(), d2 = orb(1, phi + PI, v2).clone(), vc = (+X.p.vc || 10) / 1e5, mk = 0.25 * A.R;
    const a0 = (r0 + A.R * 1.3) / 2, Tx0 = PI * Math.sqrt(a0 * a0 * a0 / GM()), rs0 = surfAt(d2, tS + Tx0), rm = rs0 + mk, a = (r0 + rm) / 2, e = (r0 - rm) / (r0 + rm), nx = Math.sqrt(GM() / (a * a * a)), vb = (+X.p.vb || 200) / 100 * Math.sqrt(2 * GM() / rs0);
    // буцах нислэгийг урьдчилан бодно (радиал): дээд өндөр эсвэл зугтах
    let r = rs0, v = vb, tt = 0, rmx = r, n = 0; const dt0 = Math.max(1e-3, Math.min(rs0 / vb / 400, vb / (GM() / (rs0 * rs0)) / 60)), lim = Math.max(r0 * 1.4, rs0 * 3); while (n++ < 200000) { v -= GM() / (r * r) * dt0; r += v * dt0; tt += dt0; if (r > rmx) rmx = r; if (r <= rs0 || r >= lim) break; }
    tg = { r0, phi0: phi, t0: tS, a, e, nx, Tx: PI / nx, rm, dir: d2, vc, vb, mk, rs: rs0, esc: vb * vb / 2 - GM() / rs0 >= 0, awayDur: tt, rmx, lim, r: r0, v: 0, tc: 0, vp: Math.sqrt(GM() * (2 / rm - 1 / a)) };
    st = "xfer"; timing = null; ring.visible = true; X.step(3); }
  function tagEnd() { const ve = Math.sqrt(2 * GM() / tg.rs) * 1e5, vb = tg.vb * 1e5; let res;
    if (tg.esc) res = "астероидыг орхив (v∞ = " + Math.sqrt(Math.max(0, vb * vb - ve * ve)).toFixed(1) + " см/с)"; else if (tg.rmx >= tg.lim) res = "зугтаагүй ч " + fmt.num((tg.rmx - tg.rs) * 1e3, 3) + " м-ээс дээш холдов"; else res = "буцаж унав: дээд өндөр " + fmt.num((tg.rmx - tg.rs) * 1e3, 3) + " м";
    X.row([A.n.split(" (")[0], "TAG: хүрэх " + (tg.vc * 1e5).toFixed(0) + " см/с, буцах " + X.p.vb + " %", "—", "—", +vb.toPrecision(3), "—", "—", "—", +ve.toPrecision(3), res]); nrow++; X.step(4); phi = Math.atan2(tg.dir.dot(E2), tg.dir.dot(E1)); st = "orbit"; tg = null; for (let i = 0; i < 40; i++) dust.set(i, { a: 0 }); dust.commit(); X.note("TAG дууслаа: " + res + ". Хөлөг тойрог замдаа буцав."); home(0); result(); }
  function tagStep(ds) { const g = tg;
    if (st === "xfer") { const el = Math.min(tS - g.t0, g.Tx), M = PI + g.nx * el, E = SP.keplerE(M, g.e), nu = wrap(2 * Math.atan2(Math.sqrt(1 + g.e) * Math.sin(E / 2), Math.sqrt(1 - g.e) * Math.cos(E / 2))), r = g.a * (1 - g.e * Math.cos(E)), ph = g.phi0 + (nu - PI); orb(r, ph, sc.pos); if (tS - g.t0 >= g.Tx) { st = "desc"; g.r = g.rm; sc.pos.copy(g.dir).multiplyScalar(g.r); const c = g.rs + g.mk * 0.4; S.frame({ focus: "ast", center: [g.dir.x * c, g.dir.y * c, g.dir.z * c], w: A.R * 0.85, h: A.R * 0.62, dir: [g.dir.x + SUN.x * 0.45, g.dir.y + SUN.y * 0.45 + 0.3, g.dir.z + SUN.z * 0.45] }, 0); } }
    else if (st === "desc") { g.r -= g.vc * ds; const rs = surfAt(g.dir, tS); sc.pos.copy(g.dir).multiplyScalar(Math.max(g.r, rs)); if (g.r <= rs) { st = "contact"; g.tc = tS; g.rs = rs; g.r = rs; const rnd = SP.rng(9 + nrow); v1.copy(g.dir); v2.set(1, 0, 0); v3.crossVectors(v1, v2).normalize();
        for (let i = 0; i < 40; i++) { const a = rnd() * TAU, k = 0.3 + rnd() * 1.2; dv[i].copy(v2).multiplyScalar(Math.cos(a) * k).addScaledVector(v3, Math.sin(a) * k).addScaledVector(v1, 0.4 + rnd() * 1.4).multiplyScalar(g.vc * (0.4 + rnd())); } } }
    else if (st === "contact") { sc.pos.copy(g.dir).multiplyScalar(surfAt(g.dir, tS)); if (tS - g.tc > 16) { st = "away"; g.v = g.vb; g.r = surfAt(g.dir, tS); } }
    else if (st === "away") { g.v -= GM() / (g.r * g.r) * ds; g.r += g.v * ds; const rs = surfAt(g.dir, tS); sc.pos.copy(g.dir).multiplyScalar(Math.max(g.r, rs)); if ((g.v < 0 && g.r <= rs) || g.r >= g.lim) { tagEnd(); return; } }
    if (st === "contact" || st === "away") { const el = tS - g.tc, c0 = v1.copy(g.dir).multiplyScalar(g.rs); for (let i = 0; i < 40; i++) { v2.copy(c0).addScaledVector(dv[i], el); dust.set(i, { p: [v2.x, v2.y, v2.z], s: A.R * 0.014 + dv[i].length() * el * 0.22, a: Math.min(el / 12, 1) * clamp(0.3 - el * g.vc / (A.R * 2), 0, 0.3) }); } dust.commit(); } }
  function result() { const ks = Object.keys(dens); if (ks.length >= 2 && nrow >= 3) X.result("Жижиг астероидын эргэн тойронд хөлөг <b>алхаж буй хүнээс ч удаан</b> (Бенну: ≈ 7 см/с) тойрдог — таталцал нь Дэлхийнхээс зуун мянга дахин сул. Тойрох үе ба радиусаас <b>M = 4π²r³/(GT²)</b>-аар массыг «жигнэж», эзлэхүүнд хуваахад Бенну, Рюгүгийн нягт ердөө <b>≈ 1.2 г/см³</b> гарна: тэдгээрийг бүрдүүлэгч чулуулгийн үрлийн нягт ≈ 2.9 тул эзлэхүүний <b>талаас илүү нь хоосон зай</b> — «овоолсон нуранги». Эрос (2.67) бараг цул, Психея (≈ 4) цэвэр төмөр (7.8) биш, металл–чулуулгийн холимог байх магадлалтай. Зугтах хурд ердөө хэдэн арван см/с тул дээж авахдаа буулгүй «хүрээд холдох» (TAG) аргыг хэрэглэдэг; буцах түлхэлт зугтах хурдаас бага бол хөлөг буцаж унана."); }
  return {
    goal: "Дээж авах нислэгийн бай болсон астероидуудыг (Бенну, Рюгү, Итокава, Эрос, Психея) ойроос судална: хөлгийн <b>тойрох үеийг хэмжиж астероидын массыг жигнэн</b>, эзлэхүүнээс <b>дундаж нягт, сүвэрхэг чанарыг</b> тодорхойлно. Бичил таталцалд <b>«хүрээд холдох» (TAG)</b> дээж авалтыг гүйцэтгэж, буцах хурдыг зугтах хурдтай харьцуулна.",
    kit: ["5 астероид бодит хэмжээ, масс, эргэх үетэй (1 нэгж = 1 км); хэлбэр нь процедур загвар", "Дээж авах хөлөг (нарны зай, антенн, дээжийн гар, буцах капсул) — томруулсан", "Секунд хэмжигч, зай хэмжигч (лидар)", "Буцах түлхэлтийн хөдөлгүүр"],
    theory: "Дугуй тойрог замд <b>v = √(GM/r)</b>, <b>T = 2π√(r³/GM)</b> → астероидын масс <b>M = 4π²r³ / (G·T²)</b>, G = 6.674×10⁻¹¹ Н·м²/кг².<br>Дундаж нягт ρ = M / V. <b>Сүвэрхэг чанар</b> = 1 − ρ / ρ<sub>үрэл</sub> (ρ<sub>үрэл</sub> — ижил найрлагатай солирын нягт).<br>Зугтах хурд <b>v<sub>зугтах</sub> = √(2GM/R)</b>: Бенну ≈ 20 см/с, Эрос ≈ 10 м/с, Психея ≈ 170 м/с.<br>v₀ &lt; v<sub>зугтах</sub> хурдтай дээш түлхэгдсэн бие h<sub>max</sub> = 1/(1/R − v₀²/2GM) − R өндөрт хүрээд буцаж унана.<br><b>Ярковскийн нөлөө:</b> эргэдэг астероид үдээс хойших талаасаа илүү дулаан цацруулж, энэ нь жижиг түлхэлт болж тойрог замыг аажмаар шилжүүлнэ (Бенну: жилд −284 м).",
    safety: "Астероидыг төвлөрсөн масстай (бөмбөрцөг орон) гэж үзсэн — жинхэнэ жигд бус хэлбэрийн таталцал, Нарны гэрлийн даралт (Бенну дээр чухал) тооцоогүй. Хэлбэр нь бодит хэлбэрийн загвар биш; чулуу, тогооны байрлал санамсаргүй. Хөлгийг томруулсан, өнгийг тодруулсан (Бенну бодитоор нүүрс шиг хар, альбедо 0.044). TAG-ийн шилжилт, буултыг хялбаршуулсан.",
    steps: ["Астероидыг сонгож эргэн тойронд нь нис: хэлбэр, чулуу, эргэлтийг ажигла; картаас эзлэхүүнийг тэмдэглэ.", "«Тойрох хугацааг хэмжих» товчийг дарж нэг бүтэн тойргийг хүлээ: T, масс, нягт хүснэгтэд бичигдэнэ.", "Тойрог замын радиусыг өөрчилж дахин хэмж — масс ижил гарах ёстой.", "3-аас доошгүй астероидыг хэмжиж нягтын диаграммыг харьцуул: аль нь «овоолсон нуранги» вэ?", "«Дээж авах (TAG)» товчийг дар; буцах хурдыг зугтах хурдаас бага, их болгож үр дүнг харьцуул."],
    params: [
      { k: "ast", n: "Астероид", opts: ASTEROIDS.map((a) => [a.k, a.n]), v: "bennu" },
      { k: "rk", n: "Тойрог замын радиус", u: "× R", min: 1.6, max: 8, step: 0.1, v: 4 },
      { k: "vc", n: "Гадаргад хүрэх хурд", u: "см/с", min: 2, max: 50, step: 1, v: 10 },
      { k: "vb", n: "Буцах түлхэлт (зугтах хурдын хувиар)", u: "%", min: 20, max: 300, step: 5, v: 200 },
      { k: "rate", n: "Цагийн хурд", opts: [["auto", "Автомат (≈ 9 с-д нэг тойрог)"], [60, "1 с = 1 мин"], [600, "1 с = 10 мин"], [3600, "1 с = 1 цаг"]], v: "auto" },
    ],
    actions: [{ k: "meas", n: "Тойрох хугацааг хэмжих", pri: true, icon: "timer" }, { k: "tag", n: "Дээж авах (TAG)", icon: "zap" }],
    chart: { x: "Астероид", y: "Хэмжсэн дундаж нягт, г/см³", type: "line", series: [{ n: "", c: "#2563eb" }], lines: [{ y: 1, n: "ус", c: "#0891b2" }, { y: 2.9, n: "нүүрстөрөгчлөг хондрит", c: "#64748b" }, { y: 7.8, n: "төмөр-никель", c: "#b45309" }] },
    cols: ["Астероид", "Туршилт", "r, км", "T, ц", "v, см/с", "M, кг", "ρ, г/см³", "Сүвэрхэг чанар, %", "v зугтах, см/с", "Үр дүн"],
    reset() { A = ASTEROIDS.find((a) => a.k === X.p.ast) || ASTEROIDS[0]; build(); waitTag = false; phi = 0.6; tS = 0; timing = null; Tm = 0; st = "orbit"; tg = null; nrow = 0; dens = {}; done.clear(); orbitSet(); place(); card(); home(0); X.bars([]); },
    onParam(k) { if (k === "ast") { A = ASTEROIDS.find((a) => a.k === X.p.ast) || ASTEROIDS[0]; st = "orbit"; waitTag = false; tg = null; timing = null; Tm = 0; build(); orbitSet(); place(); card(); home(0); X.step(0); }
      else if (k === "rk") { if (st !== "orbit") return; if (timing) { timing = null; X.note("Тойрог зам өөрчлөгдсөн тул хэмжилт цуцлагдлаа."); } orbitSet(); place(); home(0.5); } },
    onAction(k) {
      if (st !== "orbit") { X.note("Дээж авах ажиллагаа явагдаж байна — дуустал хүлээнэ үү."); return; }
      if (k === "tag") { if (timing) { X.note("Тойрох хугацааны хэмжилт дуустал хүлээнэ үү."); return; } if (waitTag) return; waitTag = true; X.note("Хөлөг буух цэгийн (нарлаг тал) эсрэг талд хүрмэгц буулт эхэлнэ."); return; }
      if (timing) { X.note("Хэмжилт явагдаж байна — бүтэн тойрог дуустал хүлээнэ үү."); return; } timing = { a0: 0, t0: tS }; X.step(1);
    },
    tick(dt) {
      let rate = X.p.rate === "auto" ? autoRate() : +X.p.rate || 60;
      if (st === "orbit") { const n = nMot(ro()); let ds = dt * rate; if (waitTag) { const need = wrap(PHS - PI - phi); if (need <= n * ds) { ds = need / n; tS += ds; phi += need; waitTag = false; tagStart(); place(); return; } } tS += ds; phi += n * ds; if (timing) { timing.a0 += n * ds; if (timing.a0 >= TAU) { const r = ro(), Tx = (tS - (timing.a0 - TAU) / n - timing.t0) * (1 + 0.004 * (S.rnd() - 0.5)); timing = null; Tm = Tx; const Mm = 4 * PI * PI * r * r * r / (GK * Tx * Tx), V = A.M / (A.rho * 1e12), rho = Mm / V / 1e12, por = (1 - rho / A.grain) * 100, id = A.k + "/" + X.p.rk;
            if (done.has(id)) X.note("T = " + fmt.num(Tx / 3600, 4) + " ц. Энэ тойрог зам хүснэгтэд бий."); else { done.add(id); X.row([A.n.split(" (")[0], "тойрог зам", +r.toPrecision(4), +(Tx / 3600).toPrecision(4), +(TAU * r / Tx * 1e5).toPrecision(3), fmt.sci(Mm, 3), +rho.toFixed(2), Math.round(por), +(Math.sqrt(2 * GK * Mm / A.R) * 1e5).toPrecision(3), "ρ / ρүрэл = " + (rho / A.grain).toFixed(2)]); nrow++; dens[A.k] = rho; X.bars(ASTEROIDS.filter((a) => dens[a.k]).map((a) => [a.n.split(" (")[0], +dens[a.k].toFixed(2), a.k === "psyche" ? "#94a3b8" : a.shape === "top" ? "#57534e" : "#a8a29e"])); X.step(2); result(); } } } }
      else { if (st === "desc") rate = (tg.mk / tg.vc) / 4; else if (st === "contact") rate = 4; else if (st === "away") rate = Math.max(1, tg.awayDur / 5); let rem = dt * rate, n = 0; while (rem > 1e-9 && st !== "orbit" && n++ < 400) { const d = Math.min(rem, rate / 200); tS += d; rem -= d; tagStep(d); } }
      place();
    },
    read() { const r = sc.pos.length(), v = st === "orbit" ? Math.sqrt(GM() / r) * 1e5 : st === "xfer" ? Math.sqrt(Math.max(0, GM() * (2 / r - 1 / tg.a))) * 1e5 : st === "desc" ? tg.vc * 1e5 : st === "away" ? Math.abs(tg.v) * 1e5 : 0;
      return [["Төвөөс зай r", r < 10 ? fmt.num(r * 1e3, 4) + " м" : fmt.num(r, 4) + " км", ""], ["Хөлгийн хурд", v < 1000 ? fmt.num(v, 3) + " см/с" : fmt.num(v / 100, 3) + " м/с", ""], ["Хэмжсэн үе T", Tm ? fmt.num(Tm / 3600, 4) : timing ? "…" : "—", "ц"], ["Астероидын эргэлт", (wrap(Math.abs(spinAt(tS))) * R2D).toFixed(0), "°"], ["Гадаргаас өндөр", st === "orbit" ? fmt.num((r - A.R) * (A.R < 1 ? 1e3 : 1), 3) + (A.R < 1 ? " м" : " км") : fmt.num(Math.max(0, r - (tg ? tg.rs : A.R)) * 1e3, 3) + " м", ""]]; },
    busy: () => !!timing || waitTag || st !== "orbit",
    snap: () => ({ phi, tS }), load(s) { if (Number.isFinite(s.phi) && Number.isFinite(s.tS) && st === "orbit") { phi = s.phi; tS = s.tS; place(); } },
  };
} };

/* ======================= m07 — Сансрын нөөц ашиглалтын концепц ======================= */
/* Бүгд КОНЦЕПЦ; үнэ, ашгийн таамаг оруулаагүй — зөвхөн масс, Δv, энергийн физик.
   Астероидод хүрэх Δv: Шумейкер–Хелиний (1978) аргын хялбаршуулсан хувилбар — нам тойрог замаас (7.73 км/с) гарч афелид уулзах хоёр импульс, хавтгайн
   өөрчлөлтийг хоёр импульст тэнцүү хуваасан. (Бодит хүснэгтийн утгаас ±0.4 км/с орчим зөрнө: Рюгү 4.65, Бенну 5.09 км/с.)
   Сар: TLI 3.15 + LOI 0.9 + буулт 1.9 км/с; буцах: хөөрөлт 1.9 + TEI 0.9 км/с (m01-ийн тооцоотой нийцнэ). Дэлхийн гадаргаас нам тойрог зам ≈ 9.4 км/с.
   Тойрог замын элементүүд (JPL SBDB, ойролцоо, ой санамжаас): Рюгү a 1.1896, e 0.1902, i 5.88°; Бенну a 1.1264, e 0.2037, i 6.03°; Нерей a 1.4887, e 0.360, i 1.43°.
   Тойрог зам дээрх байрлал (дундаж аномали) — бүдүүвч. Усны агуулга: Сарны туйл 5.6 % (LCROSS), Рюгүгийн дээж ≈ 6.8 % (Yokoyama нар, Science 379, 2023);
   Бенну ≈ 8 %, Нерей ≈ 5 %, Церера ≈ 25 % — ойролцоо таамаг. Электролиз 15.9 МЖ/кг ус (ΔH = 286 кЖ/моль), АҮК 70 %. Тоног төхөөрөмжийн чадал 50 кВт/т (1 а.н.-д) — таамаг.
   M төрлийн астероид: Психеягийн масс 2.3×10¹⁹ кг; дэлхийн гангийн үйлдвэрлэл ≈ 1.9×10⁹ т/жил (worldsteel, 2023). */
const RES_SRC = [
  { k: "moon", n: "Сарны туйлын мөс", w: 5.6, ex: 5 },
  { k: "ryugu", n: "Рюгү астероид (C төрөл)", w: 6.8, ex: 12, el: { a: 1.1896, e: 0.1902, i: 5.884, node: 251.6, w: 211.4, M0: 30 } },
  { k: "bennu", n: "Бенну астероид (B төрөл)", w: 8, ex: 12, el: { a: 1.1264, e: 0.2037, i: 6.035, node: 2.06, w: 66.22, M0: 200 } },
  { k: "nereus", n: "Нерей астероид (4660)", w: 5, ex: 12, el: { a: 1.4887, e: 0.36, i: 1.432, node: 314.4, w: 158.1, M0: 110 } },
  { k: "ceres", n: "Церера (гол бүс)", w: 25, ex: 6, land: 0.4 },
];
function buildTug(S) {
  const T = S.T, h = S.hw, g = new T.Group();
  put(g, h.truss(26, 2.2, h.M.alu, 10), 0, -13, 0); put(g, h.ball(4.2, h.M.silver), 0, 6, 0); put(g, h.ball(3.4, h.M.white), 0, -1.5, 0); put(g, h.tank(2.6, 9, h.M.foil), 0, -12.5, 0);
  put(g, h.cyl(2.4, 1.4, h.M.steel, { seg: 20 }), 0, -14.2, 0); put(g, h.nozzle(0.6, 1.9, 3.2), 0, -14.2, 0); for (let k = 0; k < 4; k++) put(g, h.nozzle(0.12, 0.35, 0.6), Math.cos(k * PI / 2) * 2.2, -13.6, Math.sin(k * PI / 2) * 2.2);
  for (const sg of [1, -1]) { put(g, h.panel(22, 6.5, { cols: 8, rows: 2 }), sg * 14.5, -4, 0); put(g, h.cyl(0.14, 3.4, h.M.steel, { seg: 6 }), sg * 1.2, -4, 0, 0, 0, -sg * PI / 2); put(g, h.box(0.12, 7, 4.2, h.paint("#f6f8fa", 0.3)), 0, -10, sg * 3.6); }
  const dsh = put(g, h.dish(5.5, 1.5, h.M.mirror), 0, 2, 7.5, PI / 2, 0, 0); put(g, h.cyl(0.1, 4, h.M.steel, { seg: 6 }), 0, 2, 3.5, PI / 2, 0, 0); put(g, h.dish(1.4, 0.4, h.M.white), 3.2, 9.5, 0, 0, 0, -0.6);
  const ice = new T.Mesh(new T.IcosahedronGeometry(6.5, 2), new T.MeshStandardMaterial({ color: 0xbfe3ff, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.82, emissive: 0x16324a })); ice.position.set(0, 16.5, 0); g.add(ice);
  const net = put(g, h.cyl(6.6, 0.5, h.M.steel, { seg: 24, open: true }), 0, 13.5, 0);
  const fl = h.flame(1.6, 16, { color: "#a8c8ff", core: "#ffffff" }); fl.position.y = -17.2; g.add(fl); fl.set(0);
  return { g, ice, net, fl };
}
MODES.m07 = { title: "Сансрын нөөц ашиглалтын концепц", scene: { unit: 1e9, sky: { mw: 0.5 }, clock: { jd: SP.jdOf(2031, 1, 1, 0), rate: 0, show: true } }, make(S, X) {
  phoneCard(S);
  const T = S.T, VE = 29.785, VLEO = 7.73, VESC = VLEO * Math.SQRT2, JD0 = SP.jdOf(2031, 1, 1, 0);
  const sys = S.system({ scale: "true", bodies: ["venus", "earth", "mars", "ceres"], moons: { earth: ["moon"] } }), SX = 7, AU = sys.AU, E = sys.b.earth, MN = sys.b.moon;
  const toEl = (q) => ({ a: q.a, e: q.e, i: q.i * D2R, node: q.node * D2R, w: q.w * D2R });
  for (const s of RES_SRC) if (s.el) { s.E = toEl(s.el); s.b = S.body({ k: s.k, n: s.n.split(" астероид")[0], r: 6e-7, proc: "rocky", color: "#8a8378", prio: 2 }); S.ellipse(s.E, { scale: AU, color: "#b98a4e", opacity: 0.5 }); }
  const helioSrc = (s, jd, out) => { let p; if (s.k === "ceres") p = SP.helio("ceres", jd); else { const n = TAU / (365.25 * Math.pow(s.E.a, 1.5)); p = SP.orbitPoint(s.E, SP.keplerE(s.el.M0 * D2R + n * (jd - JD0), s.E.e)); } return out.set(p[0] * AU, p[2] * AU, -p[1] * AU); };
  const earthAt = (jd, out) => { const p = SP.helio("earth", jd); return out.set(p[0] * AU, p[2] * AU, -p[1] * AU); }, moonRel = (jd, out) => { const p = SP.moonGeo(jd); return out.set(p[0] / 1e6, p[2] / 1e6, -p[1] / 1e6); };
  // Δv-ийн үнэлгээ (км/с): [явах (LEO → эх үүсвэр), буцах (эх үүсвэр → Дэлхий рүү чиглэх), нислэгийн хугацаа (хоног), явах хөөргөлтийн v∞]
  function dvOf(s) { if (s.k === "moon") return { out: 5.95, ret: 2.8, cap: 3.15, tr: 4.5, r: 1 };
    const el = s.k === "ceres" ? SP.elementsAt("ceres", JD0) : s.E, a = el.a, e = el.e, hI = el.i / 2, Q = a * (1 + e), vt1 = VE * Math.sqrt(2 * Q / (1 + Q)), vinf = Math.sqrt(vt1 * vt1 + VE * VE - 2 * vt1 * VE * Math.cos(hI)), d1 = Math.sqrt(vinf * vinf + VESC * VESC) - VLEO, vt2 = VE * Math.sqrt(2 / (Q * (1 + Q))), va = VE * Math.sqrt(2 / Q - 1 / a), d2 = Math.sqrt(vt2 * vt2 + va * va - 2 * vt2 * va * Math.cos(hI)) + (s.land || 0);
    return { out: d1 + d2, ret: d2, cap: d1, tr: 0.5 * Math.pow((1 + Q) / 2, 1.5) * 365.25, r: a }; }
  const tugB = S.body({ k: "tug", n: "Чирэгч хөлөг (концепц)", r: 4e-7, proc: "flat", colors: ["#d9d9d9"], flat: true, prio: 4 }); tugB.distK = 60;
  const tug = buildTug(S); spaceMat(tug.g); const ic = icon(S, tugB, tug.g, { len: 46, k: 0.075, min: 2.4e-5, max: null });
  const legLn = S.line(Array.from({ length: 121 }, () => [0, 0, 0]), { color: "#fbbf24", opacity: 0.9 }), legLnE = S.line(Array.from({ length: 121 }, () => [0, 0, 0]), { color: "#fbbf24", opacity: 0.9, parent: E.g }); legLn.frustumCulled = legLnE.frustumCulled = false; legLn.visible = legLnE.visible = false;
  let src = RES_SRC[0], fl = null, lastPay = null, nrow = 0, bars = [], tD = 0, burnT = 0; const A = new T.Vector3(), Bv = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3(), prev = new T.Vector3(), YV = new T.Vector3(0, 1, 0);
  // бүдүүвч нум: A → B (төвөө тойрон урагш эргэх), s = 0…1
  function arcPt(a, b, s, out, minTurn) { const la = Math.atan2(-a.z, a.x), lb = Math.atan2(-b.z, b.x); let d = wrap(lb - la); if (d < minTurn) d += TAU; const k = s * s * (3 - 2 * s), ra = Math.hypot(a.x, a.z), rb = Math.hypot(b.x, b.z), r = ra + (rb - ra) * (0.5 - 0.5 * Math.cos(PI * s)), l = la + d * (0.35 * s + 0.65 * k); return out.set(r * Math.cos(l), a.y + (b.y - a.y) * k, -r * Math.sin(l)); }
  const D = () => { const d = dvOf(src), isp = +X.p.isp, ve = isp * G0 / 1e3, ve0 = 450 * G0 / 1e3, kw = isp === 450 ? 9 / 7 : 1, dry = +X.p.dry, eq = +X.p.eq, P = +X.p.pay, aero = !!X.p.aero, ms = aero ? 0.15 * (dry + P) : 0, ret = d.ret + (aero ? 0.1 : d.cap);
    const mp1 = (dry + eq + ms) * (Math.exp(d.out / ve0) - 1), ML = dry + eq + ms + mp1, mp2 = (dry + ms + P) * (Math.exp(ret / ve) - 1), W = P + mp2 * kw, mp1b = (dry + ms) * (Math.exp(d.out / ve) - 1) * kw, n = +X.p.trips | 0, net = P + (n - 1) * Math.max(0, P - mp1b);
    const Emj = W * 1e3 * src.ex + (isp === 450 ? mp2 * kw * 1e3 * 15.9 / 0.7 * 1.3 : 0), Pkw = eq * 50 / (d.r * d.r), mine = Emj / (Pkw * 86.4), synod = src.k === "moon" ? 0 : 365.25 / Math.abs(1 - 1 / Math.pow(d.r, 1.5)), trip = 2 * d.tr + Math.max(mine, 20), cyc = Math.max(trip, synod);
    return { synod, d, isp, ve, kw, dry, eq, P, aero, ms, ret, mp1, ML, mp2, W, mp1b, n, net, pay: net / ML, Emj, Pkw, mine, trip, cyc, rate: net / ((trip + (n - 1) * cyc) / 365.25) }; };
  function card() { let h = "<h5>Δv, км/с: LEO-оос очих / буцах</h5><table>" + row2("Газраас LEO", "9.4"); for (const s of RES_SRC) { const d = dvOf(s), nm = esc(s.n.split(" ")[0] === "Сарны" ? "Сарны гадарга" : s.n.split(" ")[0]); h += row2(s === src ? "<b>" + nm + "</b>" : nm, d.out.toFixed(2) + " / " + d.ret.toFixed(2)); }
    const q = D(); S.card(h + row2("Олборлох ус", fmt.num(q.W, 3) + " т") + row2("Чулуулаг", fmt.num(q.W / (src.w / 100), 3) + " т") + row2("Хугацаа", fmt.num(q.mine, 3) + " хоног") + "</table><small>Концепц · чадал " + fmt.num(q.Pkw, 3) + " кВт · буцах Δv бага бол усны ихэнх нь ачаа болно</small>"); }
  S.clock.text = () => fmt.date(S.clock.jd) + "<small>" + (fl ? { out: "эх үүсвэр рүү нисэж байна", mine: "ус олборлож, түлш үйлдвэрлэж байна", back: "ачаатай буцаж байна" }[fl.st] + " · " + Math.round(tD) + " дэх хоног" : "нислэгийн төлөвлөлт") + "</small>";
  function view(sec) { sys.setScale({ mode: "true", sizeX: src.k === "moon" ? SX : 1 }); if (src.k === "moon") { const el = Math.hypot(E.pos.x, E.pos.z) || 1; S.frame({ focus: "earth", center: [0, 0, 0], w: 1.05, h: 0.8, dir: [-E.pos.x / el * 0.6, 0.8, -E.pos.z / el * 0.6] }, sec); } else { const r = dvOf(src).r * (src.k === "ceres" ? 1.1 : 1.45) * AU; S.frame({ focus: "sun", center: [0, 0, 0], w: r * 2.3, h: r * 2.0, dir: [0.1, 0.85, 0.5] }, sec); } }
  function windowJd(kind, jd0, Ttr, span) { let best = jd0, bd = 9; for (let d = 0; d <= span; d += 3) { const jd = jd0 + d; if (kind === "out") { earthAt(jd, A); helioSrc(src, jd + Ttr, Bv); } else { helioSrc(src, jd, A); earthAt(jd + Ttr, Bv); } const df = Math.abs(wrap(Math.atan2(-Bv.z, Bv.x) - Math.atan2(-A.z, A.x)) - PI); if (df < bd) { bd = df; best = jd; if (df < 0.04) break; } } return best; }
  function legSet(kind) { const f = fl, moon = src.k === "moon", jd = S.clock.jd, ln = moon ? legLnE : legLn, a = ln.geometry.attributes.position; f.t0 = jd; f.T = f.q.d.tr;
    if (moon) { if (kind === "out") { moonRel(jd + f.T, Bv); A.copy(Bv).normalize().multiplyScalar(-0.062); } else { moonRel(jd, A); moonRel(jd + f.T, Bv); Bv.normalize().multiplyScalar(-0.062); } f.turn = 2.6; }
    else { if (kind === "out") { earthAt(jd, A); helioSrc(src, jd + f.T, Bv); } else { helioSrc(src, jd, A); earthAt(jd + f.T, Bv); } f.turn = 1.6; }
    f.A = A.clone(); f.B = Bv.clone(); for (let i = 0; i <= 120; i++) { arcPt(f.A, f.B, i / 120, v1, f.turn); a.setXYZ(i, v1.x, v1.y, v1.z); } a.needsUpdate = true; legLn.visible = !moon; legLnE.visible = moon; }
  function place() { for (const s of RES_SRC) if (s.b) helioSrc(s, S.clock.jd, s.b.pos);
    if (!fl) { tugB.pos.copy(E.pos); tugB.pos.x += src.k === "moon" ? 0.075 : 0.0068; tugB.pos.z += src.k === "moon" ? 0.03 : 0; nose(v1.set(0, 0, -1)); return; } const f = fl, moon = src.k === "moon";
    if (f.st === "mine") { if (moon) { tugB.pos.copy(MN.pos); tugB.pos.y += 0.02; } else helioSrc(src, S.clock.jd, tugB.pos); return; }
    const s = clamp((S.clock.jd - f.t0) / f.T, 0, 1); arcPt(f.A, f.B, s, v1, f.turn); arcPt(f.A, f.B, Math.min(1, s + 0.01), v2, f.turn); v2.sub(v1); if (moon) v1.add(E.pos); tugB.pos.copy(v1); if (v2.lengthSq() > 0) nose(v2.normalize()); }
  const nose = (d) => ic.pv.quaternion.setFromUnitVectors(YV, d);
  function finish() { const q = fl.q, yrs = (S.clock.jd - fl.jd0 + (q.n - 1) * Math.max(q.cyc, S.clock.jd - fl.jd0)) / 365.25, lab = src.n.split(" ")[0] + " " + (q.isp === 450 ? "H₂/O₂" : "уур"); fl = null; legLn.visible = legLnE.visible = false; S.clock.rate = 0; tug.ice.visible = tug.net.visible = false; X.step(2);
    X.row([src.n.split(" (")[0], +q.d.out.toFixed(2), +q.ret.toFixed(2), q.isp, +q.ML.toFixed(1), +q.W.toFixed(1), +q.P.toFixed(0), q.n, +q.net.toFixed(1), +q.pay.toFixed(2), +yrs.toFixed(2), +(q.net / yrs).toFixed(1)]); nrow++; lastPay = q.pay;
    bars.push([lab, +q.pay.toFixed(2), q.pay >= 1 ? "#16a34a" : "#e11d48"]); if (bars.length > 8) bars.shift(); X.bars(bars); card();
    if (nrow >= 3) X.result("Нөөцийн үнэ цэн нь зайгаар биш <b>Δv</b>-ээр хэмжигдэнэ: Дэлхийн гадаргаас 1 кг-ыг нам тойрог замд гаргахад 9.4 км/с хэрэгтэй бол зарим ойрын астероидоос буцаахад ≈ 0.5–1.5 км/с л шаардана (агаар мандлын тоормос ашиглавал). Пуужингийн тэгшитгэлээр түлшний хувь e<sup>Δv/v<sub>e</sub></sup> − 1 тул буцах Δv бага байх тусам олборлосон усны ихэнх нь ачаа болж үлдэнэ. <b>Нөхөн төлөлтийн харьцаа</b> (хүргэсэн ус / Дэлхийгээс хөөргөсөн масс) 1-ээс их бол сансрын ус Дэлхийгээс авчирснаас «хямд» масс юм. Сар ойрхон (4–5 хоног) боловч гүн таталцлын худагтай; астероид Δv-ээр хямд ч нислэг нь хэдэн жил, хөөргөх цонх ховор. Эдгээр нь концепцийн түвшний физик үнэлгээ — эдийн засгийн таамаг биш."); }
  return {
    goal: "Сансрын нөөцийг <b>Δv ба пуужингийн тэгшитгэлээр</b> үнэлнэ: Сарны туйлын мөс эсвэл ойрын астероидоос ус олборлож нам тойрог замд хүргэх нислэгийг төлөвлөн, <b>түлшний нөхөн төлөлтийн харьцааг</b> (хүргэсэн ус / Дэлхийгээс хөөргөсөн масс) тодорхойлно. Яагаад зарим астероид Сарны гадаргаас «ойр» байдгийг тайлбарлана.",
    kit: ["Нарны аймгийн дотоод хэсэг (бодит масштаб): Дэлхий, Сар, Сугар, Ангараг, Церера, Рюгү, Бенну, Нерей астероидын тойрог зам", "Чирэгч хөлгийн концепц загвар: усны сав, нарны зай, нарны дулааны толь, хөдөлгүүр, мөсний ачаа (томруулсан)", "Δv-ийн зураглал (карт), массын төсөв", "Диаграмм: нөхөн төлөлтийн харьцаа"],
    theory: "<b>Циолковский:</b> m<sub>түлш</sub> = m<sub>эцсийн</sub>·(e<sup>Δv/v<sub>e</sub></sup> − 1), v<sub>e</sub> = I<sub>sp</sub>·g₀. H₂/O₂: I<sub>sp</sub> ≈ 450 с (усыг электролизоор задлана: 15.9 МЖ/кг); усны уурын нарны дулааны хөдөлгүүр: I<sub>sp</sub> ≈ 190 с (электролиз хэрэггүй).<br><b>Астероидод хүрэх Δv</b> (Шумейкер–Хелиний арга): LEO-оос гарах Δv₁ = √(v<sub>∞</sub>² + v<sub>зугтах</sub>²) − v<sub>LEO</sub>, афелид уулзах Δv₂ = |v<sub>шилжилт</sub> − v<sub>астероид</sub>|. Буцахдаа зөвхөн Δv₂ + агаар мандлын тоормос.<br><b>Сар:</b> LEO → гадарга ≈ 5.95 км/с; буцах ≈ 2.8 км/с (+ тоормос).<br><b>Нөхөн төлөлт</b> = хүргэсэн ус / Дэлхийгээс хөөргөсөн масс. Олборлох энерги: чулуулгийг халаах + электролиз; чадал нь Нарнаас 1/r²-аар буурна.<br><b>Бусад нөөц:</b> M төрлийн Психея (2.3×10¹⁹ кг) дэлхийн гангийн жилийн үйлдвэрлэлээс (1.9×10⁹ т) 10⁷ дахин их металл агуулна; реголитоос хүчилтөрөгч ялгах (FeTiO₃ + H₂ → Fe + TiO₂ + H₂O, ≈ 900 °C); тойрог замын нарны цахилгаан станц (1 361 Вт/м², шөнөгүй).",
    safety: "Концепцийн үнэлгээ: ийм олборлолт одоогоор хийгдээгүй. Δv-г хялбаршуулсан хоёр импульсийн аргаар бодсон; хөөргөх цонхыг хүлээсэн гэж үзэж нислэгийн замыг бүдүүвч нумаар зурсан; астероидын тойрог зам дээрх байрлал бодит биш. Тоног төхөөрөмжийн чадал (50 кВт/т), усны агуулга (Рюгү, Сарнаас бусад нь), дулааны бамбайн масс (15 %) — таамаг. Үнэ, ашгийн тооцоо хийгээгүй. Хөлгийн загварыг томруулсан.",
    steps: ["Картаас Δv-ийн зураглалыг уншиж эх үүсвэрүүдийг харьцуул: аль нь Сарны гадаргаас «ойр» вэ?", "Эх үүсвэр, хөлгийн хуурай масс, тоног төхөөрөмж, хүргэх усны хэмжээг сонгоод «Нислэгийг эхлүүлэх» товчийг дар.", "Нислэг дуусахад хүснэгтээс нөхөн төлөлтийн харьцааг унш (1-ээс их үү?).", "Хөдөлгүүрийг H₂/O₂-оос уурын хөдөлгүүр болгож, агаар мандлын тоормосыг унтрааж харьцуул.", "Нислэгийн тоог 3–5 болгож дахин ашиглалтын үр дүнг үз; Сар ба астероидын жилд хүргэх хэмжээг харьцуул."],
    params: [
      { k: "src", n: "Эх үүсвэр", opts: RES_SRC.map((s) => [s.k, s.n]), v: "moon" },
      { k: "isp", n: "Буцах хөдөлгүүр", opts: [[450, "H₂/O₂ (усыг электролизоор), I_sp 450 с"], [190, "Усны уурын нарны дулааны, I_sp 190 с"]], v: 450 },
      { k: "dry", n: "Хөлгийн хуурай масс", u: "т", min: 2, max: 30, step: 1, v: 8 },
      { k: "eq", n: "Олборлох, эрчим хүчний тоног төхөөрөмж", u: "т", min: 1, max: 30, step: 1, v: 6 },
      { k: "pay", n: "Нэг удаад хүргэх ус", u: "т", min: 10, max: 500, step: 10, v: 100 },
      { k: "trips", n: "Нислэгийн тоо (дахин ашиглах)", u: "", min: 1, max: 6, step: 1, v: 1 },
      { k: "aero", n: "Агаар мандлын тоормос (дулааны бамбай)", bool: true, v: true },
    ],
    actions: [{ k: "go", n: "Нислэгийг эхлүүлэх", pri: true, icon: "play" }, { k: "view", n: "Тойм харагдац", icon: "eye" }],
    chart: { x: "Нислэг", y: "Нөхөн төлөлтийн харьцаа", type: "line", series: [{ n: "", c: "#16a34a" }], lines: [{ y: 1, n: "тэнцэх цэг", c: "#64748b" }] },
    cols: ["Эх үүсвэр", "Δv явах, км/с", "Δv буцах, км/с", "I_sp, с", "Дэлхийгээс хөөргөсөн, т", "Олборлосон ус, т", "Нэг удаад хүргэсэн, т", "Нислэг", "Цэвэр хүргэсэн, т", "Нөхөн төлөлт", "Нийт хугацаа, жил", "т/жил"],
    reset() { src = RES_SRC.find((s) => s.k === X.p.src) || RES_SRC[0]; fl = null; lastPay = null; nrow = 0; bars = []; tD = 0; S.clock.jd = JD0; S.clock.rate = 0; sys.update(JD0); legLn.visible = legLnE.visible = false; tug.ice.visible = tug.net.visible = false; place(); card(); view(0); X.bars([]); },
    onParam(k) { if (k === "src") { if (fl) { fl = null; S.clock.rate = 0; legLn.visible = legLnE.visible = false; tug.ice.visible = tug.net.visible = false; } src = RES_SRC.find((s) => s.k === X.p.src) || RES_SRC[0]; view(0.9); X.step(0); } card(); },
    onAction(k) {
      if (k === "view") { view(0.8); return; } if (fl) { X.note("Нислэг явагдаж байна."); return; }
      const q = D(); if (!(q.Pkw > 0) || q.mine > 3650) { X.note("Олборлолт 10 жилээс удаан үргэлжилнэ — тоног төхөөрөмжийг нэм эсвэл хүргэх усыг бууруул."); return; }
      fl = { st: "out", q, t0: 0, T: 1, tm: 0, tb: 0, jd0: S.clock.jd }; tD = 0;
      if (src.k !== "moon") { const w = windowJd("out", S.clock.jd, q.d.tr, Math.min(q.synod || 800, 1700)); if (w > S.clock.jd + 1) X.note("Хөөргөх цонхыг " + Math.round(w - S.clock.jd) + " хоног хүлээв."); S.clock.jd = w; sys.update(w); }
      legSet("out"); S.clock.rate = q.d.tr / 2.4; burnT = 0.9; X.step(1); view(0.8);
    },
    tick(dt) {
      if (fl) { const f = fl, jd = S.clock.jd; tD = jd - f.jd0;
        if (f.st === "out" && jd >= f.t0 + f.T) { f.st = "mine"; f.tm = jd; const m0 = jd + Math.max(q0(f.q.mine), 20); f.tb = src.k === "moon" ? m0 : windowJd("back", m0, f.q.d.tr, Math.min(f.q.synod || 800, 1700)); S.clock.rate = (f.tb - jd) / 2.2; legLn.visible = legLnE.visible = false; }
        else if (f.st === "mine" && jd >= f.tb) { f.st = "back"; tug.ice.visible = tug.net.visible = true; legSet("back"); S.clock.rate = f.q.d.tr / 2.4; burnT = 0.9; }
        else if (f.st === "back" && jd >= f.t0 + f.T) { finish(); } }
      if (burnT > 0) burnT -= dt; tug.fl.set(burnT > 0 ? 1 : 0); place();
    },
    read() { const q = D(), dE = tugB.pos.distanceTo(E.pos) * 1e6; return [["Δv явах / буцах", q.d.out.toFixed(2) + " / " + q.ret.toFixed(2), "км/с"], ["Дэлхийгээс хөөргөх масс", fmt.num(q.ML, 3), "т"], ["Буцах түлш (олборлосон)", fmt.num(q.mp2, 3), "т"], ["Хөлөг Дэлхийгээс", dE > 5e5 ? fmt.num(dE / 149597.87, 3) + " а.н." : fmt.num(dE, 4) + " км", ""], ["Нэг нислэг", fmt.num(q.trip / 365.25, 3), "жил"], ["Нөхөн төлөлт (сүүлийн нислэг)", lastPay != null ? lastPay.toFixed(2) : "нислэгийн дараа", ""]]; },
    busy: () => !!fl,
    snap: () => ({ run: !!fl }), load() {},
  };
  function q0(x) { return Number.isFinite(x) ? x : 20; }
} };

L.sim("ahx", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
