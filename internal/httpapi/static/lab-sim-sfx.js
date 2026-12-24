/* surgalt.mn — сансар судлалын хөдөлгүүр «sfx»: «Сансрын нислэг ба инженерчлэл» салбарын сүүлийн 10 лаборатори (spaceflight-11 … spaceflight-20).
   Kit: lab-sim-spk.js (window.SGSpace). Техникийн загварууд S.hw-ийн эд ангиар угсрагдсан.
     m01 — сансрын робот (станцын манипулятор гар: кинематик, ачаа зөөх t ∝ √(m/F))   m06 — буултын физик (шүхэр, тоормосны хөдөлгүүр; Дэлхий / Ангараг / Сар)
     m02 — сарны робот (алсын удирдлага, дохионы саатал → Сар хүртэлх зай)            m07 — сансрын орчин (Ван Аллений цацрагийн бүс, тун ба хамгаалалт)
     m03 — Ангарагийн ровер (лазерын спектрометр LIBS, чулууны найрлага)              m08 — микрогравитаци (жингүйдэлд массыг хэлбэлзлээр хэмжих)
     m04 — сансрын дуран (JWST-ийн нарны хаалт, толины хөрөлт, Вины хууль)            m09 — сансрын нисэгчийн сургалт (усан сан, саармаг хөвөлт, Архимед)
     m05 — нислэгийн симулятор (станцтай гар удирдлагаар залгах, тойрог замын механик) m10 — станцын амьдрах орчин (O₂ / CO₂-ын баланс, агаар сэргээх систем)
   Тоон өгөгдөл: NASA / ESA / CSA / Роскосмосын нийтэд зарласан техникийн үзүүлэлт, NIST-ийн спектрийн шугам, IAU-гийн тогтмолууд (горим бүрийн толгойд эх сурвалж). */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const G0 = 9.80665, MU = 3.986004418e14, RE = 6371e3; // Дэлхий: μ (м³/с²), дундаж радиус (м)
const MODES = {};

/* ======================= нийтлэг туслахууд (sfl хөдөлгүүртэй ижил) ======================= */
const put = (par, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx, ry, rz); par.add(m); return m; };
const info = (m, n, d) => { m.userData.pick = true; m.userData.info = [n, d]; return m; };
const kill = (g) => { if (!g) return; g.parent?.remove(g); g.traverse((o) => { o.geometry?.dispose(); }); };
const flag = (m) => { m.userData.noBounds = m.userData.noPick = m.userData.noShadow = true; return m; };
const row2 = (a, b) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>";
// эд анги дээр дарахад тайлбарын карт (userData.info = [нэр, тайлбар])
function pickInfo(S, after) {
  S.V.pick((ob) => { let q = ob; while (q && !q.userData.info) q = q.parent; if (!q) return; try { S.V.highlight(q); } catch {}
    S.card("<h5>" + esc(q.userData.info[0]) + "</h5><small>" + q.userData.info[1] + "</small>"); after?.(q); });
}
// техникийн үзэгдэл дэх харагдах Нар (гэрлийн чиглэл S.sun.fixed)
function hwSun(S, D = 3600, k = 1) { const d = S.sun.fixed; return S.star({ k: "sun", n: "Нар", r: D * 0.00465 * k, pos: [d.x * D, d.y * D, d.z * D], light: false, nav: false, pick: false, gain: 2.0, spots: 0, corona: { size: 7, k: 0.4, rays: 0.5 } }); }
// газар + тэнгэрийн бөмбөгөр (хөөргөх талбай, газрын станц). dome.material.opacity-г өндрөөр бууруулж болно.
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
  return { g, dome, ground: gd, u, hor: c1.clone() };
}
/* ---- хүний дүрс: үе мөчтэй, пропорцтой бие; бүх хэсгийг материал бүрээр нэг геометр болгон нэгтгэнэ (S.V.merge → 5–7 draw call).
   Дүрс +Z рүү харна, хамгийн доод цэг нь y = 0. Поз: hip/knee/sh/el — [зүүн, баруун] нугалах өнцөг (рад), ab — гараа хажуу тийш өргөх өнцөг. ---- */
const FIG_POSE = {
  stand: { hip: [0.04, -0.03], knee: [0.06, 0.02], sh: [0.1, -0.06], ab: 0.13, el: [0.28, 0.2] },
  relax: { hip: [0.22, 0.12], knee: [0.38, 0.25], sh: [0.4, 0.3], ab: 0.2, el: [0.95, 0.8] },
  float: { hip: [0.6, 0.45], knee: [0.95, 0.75], sh: [0.8, 0.65], ab: 0.3, el: [1.2, 1.0] },
  squat: { hip: [2.0, 2.0], knee: [2.4, 2.4], sh: [0.5, 0.55], ab: 0.14, el: [1.05, 0.95] },
  swim: { hip: [-0.12, 0.3], knee: [0.12, 0.4], sh: [0.55, 0.35], ab: 0.25, el: [0.5, 0.7] },
  run: { hip: [0.55, -0.3], knee: [0.35, 0.75], sh: [-0.45, 0.55], ab: 0.12, el: [1.35, 1.3] },
  eva: { hip: [0.1, 0.06], knee: [0.16, 0.1], sh: [0.4, 0.34], ab: 0.36, el: [0.75, 0.65] },
};
function figParts(S) {
  const T = S.T, B = {}, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), va = new T.Vector3(), vb = new T.Vector3(), vs = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  const push = (k, geo) => { (B[k] || (B[k] = [])).push(geo); };
  const ell = (k, c, sx, sy, sz, rx = 0, geo) => { geo = geo || new T.SphereGeometry(1, 14, 10); geo.applyMatrix4(m4.compose(va.set(c[0], c[1], c[2]), q.setFromEuler(e.set(rx, 0, 0)), vs.set(sx, sy, sz))); push(k, geo); };
  const box = (k, c, w, hh, d, rx = 0) => ell(k, c, 1, 1, 1, rx, new T.BoxGeometry(w, hh, d));
  const seg = (k, a, b, ra, rb, caps = 3) => { va.set(a[0], a[1], a[2]); vb.set(b[0], b[1], b[2]); const d = vb.clone().sub(va), len = d.length(), mid = va.clone().add(vb).multiplyScalar(0.5), geo = new T.CylinderGeometry(rb, ra, len, 12, 1, true);
    geo.applyMatrix4(m4.compose(mid, q.setFromUnitVectors(Y, d.normalize()), vs.set(1, 1, 1))); push(k, geo); if (caps & 1) ell(k, a, ra, ra, ra); if (caps & 2) ell(k, b, rb, rb, rb); };
  const build = (g, M) => { let lo = 1e9; const inner = new T.Group(); for (const k in B) { const geo = S.V.merge(B[k]); for (const s of B[k]) s.dispose(); geo.computeBoundingBox(); lo = Math.min(lo, geo.boundingBox.min.y); inner.add(new T.Mesh(geo, M[k])); } inner.position.y = -lo; g.add(inner); return g; };
  return { ell, box, seg, build };
}
const l3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// хүн (1.8 м). mat — цамцны материал; o = {pose, seed, suit (усны хувцас: бүх бие нэг өнгө, маск), long (урт ханцуй), pants}
function human(S, mat, o = {}) {
  const T = S.T, h = S.hw, g = new T.Group(), sd = o.seed ?? 1, P = FIG_POSE[o.pose] || FIG_POSE.stand, F = figParts(S), pl = (hex, r) => S.V.M.plastic(hex, r);
  const shirt = mat || h.paint("#e2542c", 0.6), M = { shirt, pants: o.suit ? shirt : pl(o.pants || ["#27303f", "#3a3f36", "#2b2f3a"][sd % 3], 0.85), skin: pl(["#eec3a0", "#d9a983", "#c48e68", "#f0cfb2"][sd % 4], 0.75), hair: o.suit ? shirt : pl(["#2a1d14", "#141414", "#5a4226", "#3b2b20", "#7a5a34"][(sd * 3) % 5], 0.9), shoe: pl("#16181c", 0.7) };
  const arm = o.suit || o.long ? "shirt" : "skin";
  for (const s of [0, 1]) {
    const sx = s ? 0.092 : -0.092, a1 = P.hip[s], a2 = a1 - P.knee[s], hp = [sx, 0.93, 0], kn = [sx * 1.05, 0.93 - 0.44 * Math.cos(a1), 0.44 * Math.sin(a1)], an = [sx * 1.05, kn[1] - 0.42 * Math.cos(a2), kn[2] + 0.42 * Math.sin(a2)];
    F.seg("pants", hp, kn, 0.082, 0.06); F.seg("pants", kn, an, 0.058, 0.043, 0);
    F.ell("shoe", [an[0], an[1] - 0.035 * Math.cos(a2) + 0.06 * Math.sin(a2), an[2] + 0.035 * Math.sin(a2) + 0.06 * Math.cos(a2)], 0.05, 0.042, 0.125, -a2);
    const ax = s ? 1 : -1, s1 = P.sh[s], ab = P.ab, s2 = s1 + P.el[s], sh = [ax * 0.2, 1.43, 0], el = [sh[0] + ax * 0.29 * Math.sin(ab), sh[1] - 0.29 * Math.cos(s1) * Math.cos(ab), 0.29 * Math.sin(s1) * Math.cos(ab)], wr = [el[0] - ax * 0.05, el[1] - 0.25 * Math.cos(s2), el[2] + 0.25 * Math.sin(s2)];
    F.seg("shirt", sh, el, 0.058, 0.046); F.seg(arm, el, wr, 0.044, 0.034, 0); F.ell("skin", [wr[0], wr[1] - 0.06 * Math.cos(s2), wr[2] + 0.06 * Math.sin(s2)], 0.036, 0.062, 0.04, -s2);
    F.ell("shoe", [ax * 0.034, 1.705, 0.103], 0.011, 0.009, 0.008);
  }
  F.ell("pants", [0, 0.95, 0], 0.165, 0.115, 0.112); F.ell("shoe", [0, 1.02, 0], 0.158, 0.02, 0.108);
  F.ell("shirt", [0, 1.1, 0], 0.155, 0.16, 0.104); F.ell("shirt", [0, 1.3, 0.005], 0.185, 0.19, 0.118); F.seg("shirt", [-0.2, 1.43, 0], [0.2, 1.43, 0], 0.064, 0.064, 0);
  F.seg("skin", [0, 1.47, 0], [0, 1.6, 0.012], 0.05, 0.046, 0); F.ell("skin", [0, 1.688, 0.016], 0.09, 0.113, 0.102); F.ell("skin", [0, 1.675, 0.118], 0.013, 0.02, 0.015);
  F.ell("hair", [0, 1.692, 0.01], 0.097, 0.121, 0.109, -0.5, new T.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI * 0.52));
  if (o.suit) F.box("shoe", [0, 1.705, 0.1], 0.15, 0.06, 0.04);
  return F.build(g, M);
}
// сансрын хувцастай нисэгч (EMU маягийн, ≈ 1.95 м): дуулга + алтан халхавч, амьдрал тэтгэх үүргэвч (PLSS), цээжний удирдлага, үе мөчтэй гар хөл, бээлий, гутал
function astronaut(S, o = {}) {
  const T = S.T, h = S.hw, g = new T.Group(), P = FIG_POSE[o.pose] || FIG_POSE.eva, F = figParts(S), pl = (hex, r) => S.V.M.plastic(hex, r);
  const M = { suit: pl("#ecebe5", 0.85), pack: pl("#dbdbd4", 0.8), grey: pl("#8d929b", 0.8), gold: h.M.gold, steel: h.M.steel, red: pl("#c8102e", 0.7), dark: pl("#1d2026", 0.6) };
  for (const s of [0, 1]) {
    const sx = s ? 0.125 : -0.125, a1 = P.hip[s], a2 = a1 - P.knee[s], hp = [sx, 1.0, 0], kn = [sx * 1.08, 1.0 - 0.46 * Math.cos(a1), 0.46 * Math.sin(a1)], an = [sx * 1.08, kn[1] - 0.42 * Math.cos(a2), kn[2] + 0.42 * Math.sin(a2)];
    F.seg("suit", hp, kn, 0.125, 0.105); F.seg("suit", kn, an, 0.1, 0.09, 0); F.seg("red", l3(hp, kn, 0.45), l3(hp, kn, 0.58), 0.1215, 0.119, 0);
    const fc = [an[0], an[1] - 0.05 * Math.cos(a2) + 0.05 * Math.sin(a2), an[2] + 0.05 * Math.sin(a2) + 0.05 * Math.cos(a2)];
    F.ell("suit", fc, 0.085, 0.07, 0.15, -a2); F.box("grey", [fc[0], fc[1] - 0.062 * Math.cos(a2), fc[2] + 0.062 * Math.sin(a2)], 0.15, 0.03, 0.29, -a2);
    const ax = s ? 1 : -1, s1 = P.sh[s], ab = P.ab, s2 = s1 + P.el[s], sh = [ax * 0.3, 1.5, 0], el = [sh[0] + ax * 0.3 * Math.sin(ab), sh[1] - 0.3 * Math.cos(s1) * Math.cos(ab), 0.3 * Math.sin(s1) * Math.cos(ab)], wr = [el[0] - ax * 0.04, el[1] - 0.27 * Math.cos(s2), el[2] + 0.27 * Math.sin(s2)];
    F.seg("suit", sh, el, 0.1, 0.088); F.seg("suit", el, wr, 0.085, 0.07, 0); F.seg("steel", l3(el, wr, 0.88), wr, 0.075, 0.074, 0);
    F.ell("grey", [wr[0], wr[1] - 0.075 * Math.cos(s2), wr[2] + 0.075 * Math.sin(s2)], 0.058, 0.085, 0.062, -s2);
    F.box("grey", [ax * 0.2, 1.81, 0.03], 0.05, 0.07, 0.1); F.box("steel", [ax * 0.17, 1.8, -0.27], 0.09, 0.06, 0.12);
  }
  F.ell("suit", [0, 1.02, 0], 0.215, 0.15, 0.165); F.ell("steel", [0, 1.14, 0], 0.2, 0.022, 0.16); F.ell("suit", [0, 1.36, 0], 0.25, 0.26, 0.185); F.seg("suit", [-0.26, 1.52, 0], [0.26, 1.52, 0], 0.105, 0.105, 3);
  F.box("pack", [0, 1.36, 0.185], 0.27, 0.2, 0.09); F.box("dark", [-0.07, 1.4, 0.235], 0.05, 0.035, 0.02); F.box("red", [0.02, 1.4, 0.235], 0.03, 0.03, 0.02); F.box("steel", [0.09, 1.33, 0.235], 0.04, 0.04, 0.03); F.box("dark", [-0.03, 1.31, 0.232], 0.12, 0.03, 0.012);
  F.box("pack", [0, 1.42, -0.27], 0.5, 0.72, 0.2); F.box("grey", [0, 1.0, -0.25], 0.46, 0.16, 0.2); F.box("dark", [0, 1.45, -0.373], 0.34, 0.42, 0.01);
  F.ell("steel", [0, 1.62, 0.01], 0.165, 0.024, 0.165); F.ell("suit", [0, 1.76, 0], 0.185, 0.185, 0.185); F.ell("gold", [0, 1.76, 0.07], 0.158, 0.15, 0.14);
  return F.build(g, M);
}
function spaceMat(g) { g.traverse((o) => { if (!o.material) return; const f = (m) => { const c = m.clone(); if ("metalness" in c) { c.metalness = Math.min(c.metalness, 0.25); c.roughness = Math.max(c.roughness, 0.55); } return c; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); o.userData.pick = false; o.userData.noPick = true; }); return g; }
function strut(S, a, b, r, mat) { const T = S.T, d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), m = S.hw.cyl(r, len, mat, { seg: 10 }); m.position.set(a[0], a[1], a[2]); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; }
// ОУСС-ын загвар (sfl хөдөлгүүрийнхтэй ижил)
function buildISS(S) {
  const T = S.T, h = S.hw, g = new T.Group(), ru = h.paint("#e9e4d6", 0.5), us = h.M.alu;
  const modZ = (r, len, z0, mat, n, d) => { const G = new T.Group(); g.add(G); put(G, h.cyl(r, len, mat, { seg: 28 }), 0, 0, z0, Math.PI / 2, 0, 0); put(G, h.cyl(r * 1.03, 0.25, h.M.steel, { seg: 28 }), 0, 0, z0, Math.PI / 2, 0, 0); put(G, h.cyl(r * 1.03, 0.25, h.M.steel, { seg: 28 }), 0, 0, z0 + len - 0.25, Math.PI / 2, 0, 0); return info(G, n, d); };
  const modX = (r, len, x0, z, mat, n, d) => { const G = new T.Group(), sg = Math.sign(len); g.add(G); put(G, h.cyl(r, Math.abs(len), mat, { seg: 28 }), x0, 0, z, 0, 0, -sg * Math.PI / 2); put(G, h.cyl(r * 1.03, 0.25, h.M.steel, { seg: 28 }), x0 + len - sg * 0.25, 0, z, 0, 0, -sg * Math.PI / 2); return info(G, n, d); };
  modZ(2.15, 8.5, 0, us, "«Дестини» лаборатори (АНУ, 2001)", "АНУ-ын үндсэн шинжлэх ухааны лаборатори: 24 тавиур төхөөрөмж, 51 см-ийн оптик цонх. Жингүйдэл дэх шингэн, шаталт, биологийн туршилтууд.");
  const har = modZ(2.2, 7.2, 8.6, us, "«Гармони» зангилаа (Node 2)", "Европ, Японы лаборатори болон ачааны хөлгүүдийг холбох 6 боомттой зангилаа. Багийн 4 унтлагын тасаг энд бий.");
  modZ(2.3, 5.5, -5.7, us, "«Юнити» зангилаа (Node 1, 1998)", "АНУ ба Оросын сегментийг холбосон анхны зангилаа. Гал тогоо, хоолны ширээ энд байрлана.");
  put(g, h.cyl(1.3, 2.0, h.M.dark, { r2: 0.9 }), 0, 0, -5.7, -Math.PI / 2, 0, 0);
  const zar = modZ(2.05, 12.6, -20.4, ru, "«Заря» (ОХУ, 1998)", "Станцын анхны модуль. Одоо агуулах, түлшний сав (6 т) болж ашиглагдана."); for (const sg of [1, -1]) put(zar, h.panel(9, 3, { cols: 6, rows: 2 }), sg * 6.8, 0, -14, -0.6, 0, 0);
  const zv = modZ(2.05, 13.1, -33.6, ru, "«Звезда» үйлчилгээний модуль (ОХУ, 2000)", "Оросын сегментийн төв: амьдрал тэтгэх систем, удирдлага, 2 унтлагын тасаг, станцын тойрог замыг өргөх хөдөлгүүрүүд (2 × 3 кН)."); for (const sg of [1, -1]) { put(zv, h.panel(13, 3.4, { cols: 8, rows: 2 }), sg * 9, 0, -28, -0.6, 0, 0); put(zv, h.cyl(0.12, 3, h.M.steel), sg * 2, 0, -28, 0, 0, -sg * Math.PI / 2); } put(zv, h.ball(2.1, ru), 0, 0, -20.6);
  const soyuz = (n, d) => { const G = new T.Group(); put(G, h.cyl(1.1, 2.3, h.paint("#d9dcd2", 0.6))); put(G, h.cyl(1.15, 0.5, h.M.dark), 0, -0.1, 0); put(G, h.lathe([[1.1, 0], [1.08, 0.9], [0.75, 2.0], [0.5, 2.15]], h.paint("#5d6b5b", 0.7)), 0, 2.3, 0); put(G, h.ball(1.1, h.paint("#d9dcd2", 0.6)), 0, 5.4, 0); put(G, h.cyl(0.4, 0.5, h.M.steel), 0, 6.3, 0); for (const sg of [1, -1]) put(G, h.panel(4.2, 1.3, { cols: 4, rows: 1 }), sg * 3.2, 1.2, 0); put(G, h.nozzle(0.12, 0.35, 0.5), 0, 0, 0); g.add(G); return info(G, n, d); };
  const prog = soyuz("«Прогресс» ачааны хөлөг", "Хүнгүй ачааны хөлөг: 2.5 т хоол, ус, түлш, тоног төхөөрөмж хүргэнэ. Залгаатай үедээ хөдөлгүүрээрээ станцын тойрог замыг <b>өргөнө</b>."); prog.position.set(0, 0, -40.6); prog.rotation.x = Math.PI / 2;
  const sz = soyuz("«Союз» багийн хөлөг", "3 хүний суудалтай. Станцад залгаатай байх хугацаандаа «аврах завь» болж, ослын үед багийг 3.5 цагт Дэлхийд буулгана."); sz.position.set(0, -9.6, -14);
  modX(2.24, 6.9, 2.2, 12.2, us, "«Колумбус» лаборатори (ЕСА, 2008)", "Европын сансрын агентлагийн лаборатори: 10 тавиур — шингэний физик, материал судлал, хүний физиологи.");
  const kibo = modX(2.2, -11.2, -2.2, 12.2, h.M.silver, "«Кибо» лаборатори (Япон, 2008)", "Станцын хамгийн том модуль. Өөрийн робот гар, жижиг шлюз, задгай сансарт гаргасан туршилтын тавцантай."); put(kibo, h.cyl(2.2, 4.2, h.M.silver), -8, 2.1, 12.2); put(kibo, h.box(5.6, 0.7, 5, h.M.alu), -16.3, -0.9, 12.2); put(kibo, h.cyl(0.14, 9, h.M.white), -13, 1.6, 14.6, 0.5, 0, 1.2);
  const quest = modX(2.0, 3.0, 2.3, -3, us, "«Квест» шлюз", "Сансарт гарах хаалга: багийнхан энд хувцсаа өмсөж, даралтыг бууруулаад задгай сансарт гарна."); put(quest, h.cyl(1.4, 2.6, h.M.white), 5.3, 0, -3, 0, 0, -Math.PI / 2); for (let k = 0; k < 4; k++) put(quest, h.ball(0.55, h.M.white), 4 + (k % 2) * 1.4, k < 2 ? 2.2 : -2.2, -3);
  const tra = modX(2.24, -6.7, -2.3, -3, us, "«Транквилити» зангилаа ба «Купола»", "Агаар, ус сэргээх систем, дасгалын төхөөрөмж, бие засах газар. Доод талд нь 7 цонхтой «Купола» ажиглалтын бүхээг — Дэлхийг харах хамгийн сайхан цонх."); put(tra, h.lathe([[1.45, 0], [1.4, -0.6], [0.8, -1.4], [0, -1.5]], h.M.dark), -6.2, -2.2, -3); put(tra, h.cyl(1.5, 0.3, h.M.steel), -6.2, -2.3, -3);
  // ферм, нарны зай, радиатор
  const tr = new T.Group(); g.add(tr); put(tr, h.truss(108, 4.4, h.M.alu, 27), -54, 5.2, 4, 0, 0, -Math.PI / 2); put(tr, h.truss(2.6, 2.4, h.M.alu, 2), 0, 2.3, -3); put(tr, h.box(3, 3, 5, h.M.alu), 0, 1.6, 4); for (const x of [-22, -8, 9, 23]) put(tr, h.box(4, 1.2, 3, h.M.white), x, 7.4, 4);
  info(tr, "Үндсэн ферм (ITS)", "109 м урт хөнгөн цагаан тор бүтэц — хөлбөмбөгийн талбайн хэмжээтэй. Нарны зай, радиатор, робот гарын төмөр зам, гадна туршилтын тавцангуудыг тогтооно.");
  const sar = [];
  for (const sg of [1, -1]) { const A = new T.Group(); A.position.set(0, 5.2, 4); tr.add(A); sar.push(A);
    for (const x of [35, 50]) for (const up of [1, -1]) { put(A, h.panel(11.6, 33, { cols: 4, rows: 12 }), sg * x, up * 19.5, 0); put(A, h.cyl(0.25, 36, h.M.steel), sg * x, up > 0 ? 1.5 : -37.5, -0.3); }
    info(A, "Нарны зайн далавчнууд", "8 далавч, тус бүр 34 × 12 м; нийт ~2 500 м², 84–120 кВт. Альфа холхивчоор Нарыг дагаж эргэнэ. Том талбай нь агаарын үрэлтийг ихэсгэдэг тул заримдаа «ирмэгээр» нь тавьдаг."); }
  const rad = new T.Group(); tr.add(rad); for (const sg of [1, -1]) for (let i = 0; i < 3; i++) put(rad, h.box(3.3, 0.08, 23, h.paint("#f6f8fa", 0.3)), sg * (11.5 + i * 3.6), 4.6, -9.5, 0, 0, (i - 1) * 0.3); for (const sg of [1, -1]) put(rad, h.box(3.3, 0.08, 13, h.paint("#f6f8fa", 0.3)), sg * 42.5, 5.2, -4.5, 0, 0, 0.2);
  info(rad, "Радиаторууд", "Аммиак эргэлддэг хавтангууд станцын ~70 кВт илүүдэл дулааныг хэт улаан цацрагаар сансарт гаргана.");
  const arm = new T.Group(); g.add(arm); put(arm, h.cyl(0.18, 8, h.M.white), 3, 7.6, 6, 0, 0, -0.9); put(arm, h.cyl(0.18, 8, h.M.white), 9.3, 12.6, 6, 0, 0, -2.2); put(arm, h.ball(0.35, h.M.steel), 9.3, 12.6, 6); put(arm, h.cyl(0.3, 0.9, h.M.steel), 15.6, 7.8, 6);
  info(arm, "«Канадарм2» робот гар", "17.6 м урт, 7 үетэй гар: 116 т хүртэл ачаа зөөж, ирсэн ачааны хөлгийг «барьж» залгана. Ферм дагуу төмөр замаар явна.");
  const dr = new T.Group(); dr.position.set(0, 0, 15.9); dr.rotation.x = Math.PI / 2; g.add(dr); put(dr, h.cyl(1.85, 3.6, h.M.white), 0, 2.9, 0); put(dr, h.lathe([[1.0, 0], [1.4, 0.5], [1.85, 2.9]], h.M.white), 0, 0, 0); for (let k = 0; k < 4; k++) put(dr, h.box(0.9, 2.2, 0.05, h.M.dark), Math.cos(k * TAU / 4) * 1.9, 3.4, Math.sin(k * TAU / 4) * 1.9, 0, -k * TAU / 4 + Math.PI / 2, 0);
  info(dr, "«Драгон» хөлөг (SpaceX)", "4 хүний багийг хүргэж, буцаана. Урд боомтод автоматаар залгана.");
  put(g, h.dish(0.9, 0.3, h.M.white), 0, 8.4, -3, 0.4, 0, 0.3);
  const fl = h.flame(0.5, 7, { color: "#9fc4ff", core: "#ffffff" }); fl.rotation.x = Math.PI / 2; fl.position.set(0, 0, -40.6); g.add(fl); fl.set(0); fl.visible = false;
  return { g, sar, fl, arm, dr };
}
// техникийн үзэгдлийн нарны чиглэлийг өөрчлөх (kit-д тохиргоо байхгүй тул орон нутгийн тойрох арга): kit-ийн S.sun.fixed + SGPro-гийн DirectionalLight
function setHwSun(S, dir) {
  const T = S.T, d = new T.Vector3(dir[0], dir[1], dir[2]).normalize(); S.sun.fixed.copy(d);
  let dl = null; S.V.scene.traverse((o) => { if (o.isDirectionalLight && !dl) dl = o; }); if (!dl) return null;
  const fix = () => { const len = Math.max(10, dl.position.distanceTo(dl.target.position)); dl.position.copy(dl.target.position).addScaledVector(d, len); };
  S.onRender(fix); S.anim(fix); fix(); return dl;
}
const findSun = (S) => { let dl = null; S.V.scene.traverse((o) => { if (o.isDirectionalLight && !dl) dl = o; }); return dl; };
// газар (шейдер) сүүдэр хүлээн авдаггүй тул машины доор зөөлөн толбон сүүдэр тавина
function blob(S, r) {
  const T = S.T, cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d"), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(0,0,0,0.62)"); gr.addColorStop(0.55, "rgba(0,0,0,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
  const tx = new T.CanvasTexture(cv), m = flag(new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })));
  m.rotation.x = -Math.PI / 2; m.renderOrder = -300; S.onDispose(() => tx.dispose()); return m;
}
const ghostify = (S, g, color, op) => { const m = new S.T.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }); g.traverse((o) => { if (o.isMesh) { o.material = m; flag(o); o.renderOrder = 7; } }); return g; };
const basic = (S, hex, op = 1) => new S.T.MeshBasicMaterial({ color: hex, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
const lsq = (pts) => { const n = pts.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (n < 2 || Math.abs(d) < 1e-12) return null; const k = (n * sxy - sx * sy) / d; return { k, b: (sy - k * sx) / n }; };

/* ======================= m01 — Сансрын робот (станцын манипулятор гар) =======================
   «Канадарм2» (SSRMS; CSA/MDA): урт 17.6 м, 7 үе, масс 1 497 кг, ачаагүй үзүүрийн хурд 37 см/с, 116 т ачаатай 1.2 см/с. Загварт 3 үе (эргэлт, мөр, тохой) + бугуй.
   «Сигнус» ачааны хөлөг (Northrop Grumman): Ø 3.07 м, ~7.5 т; ОУСС-ын «Гармони» / «Юнити»-гийн доод боомтод гараар залгадаг. */
function buildArm(S, L1, L2) {
  const T = S.T, h = S.hw, w = h.M.white, base = new T.Group(), yaw = new T.Group(), sh = new T.Group(), el = new T.Group(), wr = new T.Group();
  put(base, h.cyl(0.5, 0.25, h.M.steel), 0, -1.0, 0); put(base, h.cyl(0.36, 0.42, h.M.dark), 0, -0.78, 0);
  base.add(yaw); put(yaw, h.cyl(0.3, 0.4, w, { seg: 24 }), 0, -0.38, 0); put(yaw, h.cyl(0.32, 0.06, h.M.gold, { seg: 24 }), 0, -0.4, 0); yaw.add(sh);
  const joint = (par) => { put(par, h.cyl(0.3, 0.84, w, { seg: 24 }), 0, 0, -0.42, Math.PI / 2, 0, 0); put(par, h.cyl(0.315, 0.05, h.M.dark, { seg: 24 }), 0, 0, 0.4, Math.PI / 2, 0, 0); put(par, h.cyl(0.315, 0.05, h.M.dark, { seg: 24 }), 0, 0, -0.45, Math.PI / 2, 0, 0); };
  const boom = (par, len) => { put(par, h.cyl(0.17, len - 0.5, w, { seg: 20 }), 0, 0.25, 0); for (const f of [0.2, 0.5, 0.8]) put(par, h.cyl(0.19, 0.12, h.M.alu, { seg: 20 }), 0, len * f, 0); put(par, h.box(0.18, 0.34, 0.2, h.M.dark), 0.24, len * 0.62, 0); put(par, h.cyl(0.028, len * 0.8, h.M.dark, { seg: 8 }), 0, len * 0.1, 0.2); };
  joint(sh); boom(sh, L1); el.position.y = L1; sh.add(el); joint(el); boom(el, L2); wr.position.y = L2; el.add(wr);
  put(wr, h.cyl(0.27, 0.45, w, { seg: 24 }), 0, -1.3, 0); put(wr, h.cyl(0.29, 0.4, h.M.alu, { seg: 24 }), 0, -0.85, 0); put(wr, h.cyl(0.3, 0.4, w, { seg: 24 }), 0, -0.45, 0); put(wr, h.cyl(0.34, 0.07, h.M.gold, { seg: 24 }), 0, -0.07, 0);
  put(wr, h.box(0.2, 0.24, 0.32, h.M.dark), 0.38, -0.6, 0); put(wr, new T.Mesh(new T.SphereGeometry(0.06, 12, 8), basic(S, 0xfff4c2)), 0.38, -0.3, 0.1);
  return { base, yaw, sh, el, wr };
}
function buildCargo(S) {
  const T = S.T, h = S.hw, g = new T.Group();
  put(g, h.cyl(1.5, 3.05, h.M.alu, { seg: 32 }), 0, -0.95, 0); for (const y of [-0.9, 0.1, 1.1, 2.0]) put(g, h.cyl(1.53, 0.1, h.M.steel, { seg: 32 }), 0, y, 0);
  put(g, h.lathe([[1.5, 0], [1.32, 0.14], [1.02, 0.2]], h.M.alu), 0, 2.1, 0); put(g, h.cyl(1.0, 0.15, h.M.steel, { seg: 32 }), 0, 2.3, 0); put(g, h.cyl(0.62, 0.04, h.M.dark, { seg: 24 }), 0, 2.42, 0);
  put(g, h.cyl(1.28, 1.3, h.M.foil, { seg: 32 }), 0, -2.25, 0); put(g, h.cyl(1.3, 0.08, h.M.alu, { seg: 32 }), 0, -2.29, 0); put(g, h.nozzle(0.12, 0.34, 0.5), 0, -2.27, 0);
  for (const sg of [1, -1]) { put(g, h.cyl(0.05, 1.0, h.M.steel, { seg: 10 }), 0, -1.6, sg * 1.2, sg * Math.PI / 2, 0, 0); const p = put(g, h.panel(3.3, 3.3, { cols: 5, rows: 5 }), 0, -1.6, sg * 3.85, 0, Math.PI / 2, 0); p.rotation.order = "YXZ"; p.rotation.x = 0.5; }
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.78; put(g, h.box(0.26, 0.2, 0.26, h.M.dark), Math.cos(a) * 1.36, -2.0, Math.sin(a) * 1.36); put(g, h.nozzle(0.02, 0.06, 0.14), Math.cos(a) * 1.46, -2.0, Math.sin(a) * 1.46); }
  put(g, h.cyl(0.3, 0.07, h.M.white, { seg: 20 }), 1.49, 0, 0, 0, 0, -Math.PI / 2); put(g, h.cyl(0.04, 0.2, h.M.steel, { seg: 10 }), 1.56, 0, 0, 0, 0, -Math.PI / 2);
  for (let k = 0; k < 3; k++) put(g, h.box(0.07, 0.07, 0.07, h.M.dark), 1.56, Math.cos(k * TAU / 3) * 0.2, Math.sin(k * TAU / 3) * 0.2);
  put(g, h.dish(0.3, 0.1, h.M.white), -1.1, -2.3, 0.6, Math.PI, 0, 0); put(g, h.cyl(0.012, 0.7, h.M.steel, { seg: 6 }), -0.9, 2.1, -0.9, 0.3, 0, 0.3); put(g, h.cyl(0.06, 0.16, h.M.dark, { seg: 12 }), 0.4, 2.3, 0.75);
  for (const a of [0.9, 2.3, 4.0, 5.4]) put(g, h.cyl(0.018, 1.6, h.M.gold, { seg: 6 }), Math.cos(a) * 1.56, 0.2, Math.sin(a) * 1.56);
  return g;
}
MODES.m01 = { title: "Сансрын робот", scene: { unit: 1, hardware: true, sky: { mw: 0.6 }, fly: { max: 40 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, L1 = 7.1, L2 = 7.1, MARM = 600, TOL = 0.4, FX = 1.76, BP = new T.Vector3(3.15, 0, 4), BERTH = new T.Vector3(FX, -5.2, 12.2);
  const HOLD = { a: [9, -7, 9], b: [7, -8.5, 13], c: [10, -3, 0] };
  const earth = S.planet("earth", { r: 6371, pos: [0, -6371 - 415, 0], nav: false, label: false, pole: [1, 0.25, 0] }); hwSun(S);
  const iss = buildISS(S); kill(iss.arm); kill(iss.dr); R.add(iss.g);
  const arm = buildArm(S, L1, L2); arm.base.position.copy(BP); arm.base.rotation.z = -Math.PI / 2; R.add(arm.base);
  info(arm.base, "Робот гар «Канадарм2»", "17.6 м урт, 1.5 т масстай манипулятор. Үе бүрд цахилгаан мотор, араа, тоормос бий. Үзүүрийн <b>барих төхөөрөмж</b> (LEE) нь ачааны бариулын голыг 3 утсан гогцоогоор татаж түгжинэ. Жингүйдэлд 100 т-оос хүнд ачааг ч зөөнө — гэхдээ маш удаан.");
  const cargo = buildCargo(S); R.add(cargo); info(cargo, "Ачааны хөлөг", "Станцаас ~10 м зайд ирээд хөдөлгүүрээ унтрааж «зогсоно». Өөрөө залгаж чадахгүй тул робот гар <b>барих голоос</b> нь барьж аваад боомтод аваачиж тавина.");
  const tip = new T.Vector3(), gp = new T.Vector3(), fxp = new T.Vector3(), from = new T.Vector3(), tv = new T.Vector3(), J = { psi: 0, t1: 0, t2: 0 }, mv = { t: 0, T: 1, d: 1, a: 0, m: 0, F: 0 };
  const ik = (P, out) => { const c = P.x - BP.x, dy = P.y - BP.y, dz = P.z - BP.z, s = Math.hypot(dy, dz), k = (c * c + s * s - L1 * L1 - L2 * L2) / (2 * L1 * L2); if (k > 1 || k < -1) return null; const t2 = Math.acos(k); out.psi = Math.atan2(dz, dy); out.t1 = Math.atan2(s, c) - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2)); out.t2 = t2; return out; };
  const fk = (j, out) => { const s = L1 * Math.sin(j.t1) + L2 * Math.sin(j.t1 + j.t2), c = L1 * Math.cos(j.t1) + L2 * Math.cos(j.t1 + j.t2); return out.set(BP.x + c, BP.y + s * Math.cos(j.psi), BP.z + s * Math.sin(j.psi)); };
  const pose = (j) => { arm.yaw.rotation.y = j.psi; arm.sh.rotation.z = j.t1; arm.el.rotation.z = j.t2; };
  const J0 = ik(new T.Vector3(...HOLD.a), {}), dg = (v) => Math.round(v * R2D);
  let st = 0, tS = 0, nrow = 0, cardS = "", lastM = 0; const ms = new Set(), poss = new Set();
  const hold = () => { const p = HOLD[X.p.pos] || HOLD.a; return gp.set(p[0], p[1], p[2]); };
  S.mark(() => fxp, "Барих гол", { color: "#fde68a" }); const bm = new T.Vector3(0, -2.5, 12.2); S.mark(() => bm, "Залгах боомт", { color: "#7dd3fc" });
  S.target({ k: "cargo", n: "Ачааны хөлөг", pos: cargo.position, r: 3 }); S.target({ k: "arm", n: "Робот гар", pos: BP, r: 5 });
  S.clock.text = () => "Өнгөрсөн: " + fmt.time(tS) + "<small>" + ["гар чөлөөтэй", "ачааг барьсан", "зөөж байна", "ачаа боомтод түгжигдсэн"][st] + "</small>";
  pickInfo(S, () => X.step(0));
  function card() { const d = tip.distanceTo(st === 0 ? gp : BERTH), s = "<h5>" + (st === 0 ? "Барих гол хүртэл" : "Боомт хүртэл") + "</h5><table>" + row2("Зай", d.toFixed(2) + " м") + row2("Δx", ((st === 0 ? gp.x : BERTH.x) - tip.x).toFixed(2) + " м") + row2("Δy", ((st === 0 ? gp.y : BERTH.y) - tip.y).toFixed(2) + " м") + row2("Δz", ((st === 0 ? gp.z : BERTH.z) - tip.z).toFixed(2) + " м") + "</table><small>" + (st === 0 ? (d <= TOL ? "Барьж болно: «Барих» товчийг дар" : "Үеүдийг эргүүлж зайг " + TOL + " м-ээс бага болго") : st === 1 ? "«Зөөж хэмжих» товчийг дар" : st === 2 ? "Хүч · хугацаа хоёр үе шат: хурдсах, тоормослох" : "Түгжигдсэн. «Шинэ ачаа» товчоор давт") + "</small>"; if (s !== cardS) { cardS = s; S.card(s); } }
  function finish() {
    st = 3; const tm = mv.T * (1 + 0.006 * (S.rnd() - 0.5)), vmax = mv.a * mv.T / 2; X.row([+(mv.m / 1e3).toFixed(1), mv.F, +mv.d.toFixed(2), +tm.toFixed(1), +(vmax * 100).toFixed(1), +(mv.a * 1e3).toFixed(1)]); X.plot(0, +(mv.m / 1e3).toFixed(1), +(tm * tm).toFixed(0)); nrow++; ms.add(mv.m); X.step(2); if (ms.size >= 3) X.step(3);
    if (ik(BERTH, J)) { X.setParam("psi", dg(J.psi)); X.setParam("t1", dg(J.t1)); X.setParam("t2", dg(J.t2)); }
    if (nrow >= 4) X.result("Робот гар ачааг тогтмол хүчээр замын эхний хагаст хурдасгаж, хоёр дахь хагаст тоормосолдог: <b>t = 2·√(d·m / F)</b>. Иймд t² нь масстай шууд пропорциональ — график шулуун гарна. " + fmt.num(mv.m / 1e3, 3) + " т ачааг " + mv.F + " Н хүчээр " + mv.d.toFixed(1) + " м зөөхөд " + fmt.num(tm, 3) + " с, дээд хурд ердөө " + (vmax * 100).toFixed(1) + " см/с. Жингүйдэлд ачаа <b>жингүй</b> ч <b>инерци (масс) нь хэвээр</b>: хүнд ачааг хурдан хөдөлгөвөл зогсоож чадахгүй тул гар маш удаан ажилладаг.");
  }
  return {
    goal: "ОУСС-ын <b>робот гарын</b> үеүдийг эргүүлж ойролцоо зогссон ачааны хөлгийг <b>барьж аваад</b> залгах боомтод хүргэнэ. Зөөх хугацааг ачааны масс, гарын хүчнээс хамааруулан хэмжиж, жингүйдэлд ч <b>инерци хэвээр</b> байдгийг (F = m·a) баталгаажуулна.",
    kit: ["«Канадарм2» төрлийн робот гар: суурийн эргэлт, мөр, тохойн үе, барих төхөөрөмж (2 × 7.1 м)", "7.5 т-ын ачааны хөлөг, барих голтой", "ОУСС-ын 1:1 загвар, «Гармони» зангилааны доод боомт", "Үзүүрийн байрлал хэмжигч, секундомер, хүчний хязгаарлагч"],
    theory: "Гарын үзүүрийн байрлал үений өнцгүүдээр тодорхойлогдоно (<b>шууд кинематик</b>): суурийн тэнхлэгээс хэвтээ зай s = L₁·sin θ₁ + L₂·sin(θ₁+θ₂), өндөр c = L₁·cos θ₁ + L₂·cos(θ₁+θ₂); ψ өнцөг гарын хавтгайг эргүүлнэ.<br>Жингүйдэлд ачааг өргөх хүч хэрэггүй, харин <b>хурдасгах, зогсооход</b> хүч хэрэгтэй: a = F / m. Замын хагаст хурдасч, хагаст тоормословол <b>t = 2·√(d·m / F)</b>, дээд хурд v = a·t / 2.<br>Кинетик энерги E = m·v² / 2: 12 т ачаа 10 см/с хурдтай бол 60 Ж — бага мэт боловч гарын тоормос үүнийг хэдхэн см-т шингээх ёстой.<br>Бодит «Канадарм2»: ачаагүй үед 37 см/с, 100 т-оос хүнд ачаатай үед 1.2 см/с-ээс хэтрүүлдэггүй.",
    safety: "Гар 7 биш 3 үетэй; бугуйн чиглэл, үений уян хатан байдал, хэлбэлзлийг тооцоогүй. Гарын өөрийн инерцийг 600 кг-ын нэмэлт массаар орлуулсан. Барих зөвшөөрөгдөх зай 0.4 м (бодитоор ~10 см). Дэлхий 1:1000 масштабаар ойртуулсан.",
    steps: ["Станц, гар, ачааны хөлөг дээр дарж тайлбарыг унш.", "ψ, θ₁, θ₂ гулсуураар гарын үзүүрийг «Барих гол»-д 0.4 м-ээс ойртуулж «Барих» товчийг дар.", "«Зөөж хэмжих» товчоор ачааг боомтод хүргэж, хугацааг хүснэгтээс хар.", "«Шинэ ачаа» авчирч ачааны массыг өөрчлөн 3-аас доошгүй удаа давт (хүчийг бүү өөрчил).", "Ачааг B эсвэл C байрлалд тавьж, үений өнцгийг өөрөө олж барь."],
    params: [
      { k: "psi", n: "Суурийн эргэлт ψ", u: "°", min: -180, max: 180, step: 1, v: dg(J0.psi) },
      { k: "t1", n: "Мөрний үе θ₁", u: "°", min: -30, max: 150, step: 1, v: dg(J0.t1) },
      { k: "t2", n: "Тохойн үе θ₂", u: "°", min: 0, max: 170, step: 1, v: dg(J0.t2) },
      { k: "m", n: "Ачааны масс", u: "т", min: 2, max: 20, step: 0.5, v: 7.5 },
      { k: "F", n: "Гарын үзүүрийн хүч", u: "Н", min: 100, max: 600, step: 50, v: 300 },
      { k: "pos", n: "Ачааны хүлээх байрлал", opts: [["a", "A (өнцөг бэлэн)"], ["b", "B"], ["c", "C"]], v: "a" },
      { k: "rate", n: "Цагийн хурд", opts: [[10, "10×"], [1, "1× (бодит)"], [30, "30×"]], v: 10 },
    ],
    actions: [{ k: "grab", n: "Барих", icon: "check" }, { k: "move", n: "Зөөж хэмжих", pri: true, icon: "timer" }, { k: "new", n: "Шинэ ачаа", icon: "reset" }],
    chart: { x: "Ачааны масс, т", y: "t², с²", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }] },
    cols: ["m, т", "F, Н", "Зам d, м", "t, с", "v дээд, см/с", "a, мм/с²"],
    reset() { st = 0; tS = 0; nrow = 0; ms.clear(); poss.clear(); cardS = ""; hold(); S.frame({ center: [4.5, -3, 9], w: 30, h: 19, dir: [0.82, 0.18, 0.55] }, 0); },
    onParam(k) { if (k === "pos") { if (st === 0) hold(); else X.note("Ачаа гарт байна — «Шинэ ачаа» дарсны дараа байрлал солигдоно."); } },
    onAction(k) {
      if (k === "new") { if (st === 2) { X.note("Зөөж дуустал хүлээ."); return; } st = 0; hold(); return; }
      if (k === "grab") { if (st === 2) return; if (st === 3) { X.note("Ачаа боомтод түгжигдсэн. «Шинэ ачаа» дар."); return; } if (st === 1) { X.note("Ачааг аль хэдийн барьсан."); return; }
        const d = tip.distanceTo(gp); if (d > TOL) { X.note("Барих гол хүртэл " + d.toFixed(2) + " м байна — үеүдийг эргүүлж " + TOL + " м-ээс ойртуул."); return; } st = 1; X.step(1); poss.add(X.p.pos); if (X.p.pos !== "a") X.step(4); return; }
      if (k === "move") { if (st === 2) return; if (st !== 1) { X.note(st === 3 ? "Ачаа боомтод хүрсэн. «Шинэ ачаа» дар." : "Эхлээд ачааг барь."); return; }
        from.copy(tip); mv.d = from.distanceTo(BERTH); mv.m = (+X.p.m || 7.5) * 1e3; mv.F = +X.p.F || 300; mv.a = mv.F / (mv.m + MARM); mv.T = 2 * Math.sqrt(mv.d / mv.a); mv.t = 0; st = 2; }
    },
    tick(dt) {
      const rate = +X.p.rate || 10; tS += dt * rate;
      if (st === 2) { mv.t = Math.min(mv.T, mv.t + dt * rate); const hf = mv.T / 2, s = mv.t < hf ? 0.5 * mv.a * mv.t * mv.t : mv.d - 0.5 * mv.a * (mv.T - mv.t) * (mv.T - mv.t); tv.copy(from).lerp(BERTH, clamp(s / mv.d, 0, 1)); if (ik(tv, J)) pose(J); fk(J, tip); if (mv.t >= mv.T) finish(); }
      else { J.psi = (+X.p.psi || 0) * D2R; J.t1 = (+X.p.t1 || 0) * D2R; J.t2 = (+X.p.t2 || 0) * D2R; pose(J); fk(J, tip); }
      if (st === 0) fxp.copy(gp); else if (st === 3) fxp.copy(BERTH); else fxp.copy(tip);
      cargo.position.set(fxp.x - FX, fxp.y, fxp.z); lastM += dt; if (lastM > 0.2) { lastM = 0; card(); } earth.spin(S.t * 0.02);
    },
    read() { const v = st === 2 ? mv.a * Math.min(mv.t, mv.T - mv.t) : 0, m = (+X.p.m || 7.5) * 1e3; return [["Үзүүрийн байрлал x; y; z", tip.x.toFixed(1) + "; " + tip.y.toFixed(1) + "; " + tip.z.toFixed(1), "м"], ["Зорилт хүртэл", tip.distanceTo(st === 0 ? gp : BERTH).toFixed(2), "м"], ["Ачааны хурд", (v * 100).toFixed(1), "см/с"], ["Кинетик энерги", fmt.num(0.5 * m * v * v, 3), "Ж"], ["Хурдатгал a = F/m", fmt.num((+X.p.F || 300) / (m + MARM) * 1e3, 3), "мм/с²"]]; },
    busy: () => st === 2,
    snap: () => ({ st: st === 2 ? 1 : st, tS }), load(s) { if ([0, 1, 3].includes(s.st)) st = s.st; if (Number.isFinite(s.tS)) tS = s.tS; },
  };
} };

/* ======================= m02 — Сарны робот төхөөрөмж (алсын удирдлага, дохионы саатал) =======================
   «Луноход-1» (ЗХУ, 1970): 756 кг, 8 дугуй (Ø 51 см), урт 2.2 м, 0.8–2 км/ц; Дэлхийгээс 5 хүний баг ТВ дүрсээр удирдсан.
   Дэлхий–Сарны дундаж зай 384 400 км → нэг тийш 1.282 с. «Цюэцяо» реле (Дэлхий–Сар L2): Дэлхийгээс ~449 000 км + Сарнаас ~65 000 км. Сарны g = 1.62 м/с². */
function buildLunokhod(S) {
  const T = S.T, h = S.hw, g = new T.Group(), wheels = [];
  put(g, h.lathe([[0.5, 0], [0.92, 0.12], [1.07, 0.4], [1.1, 0.62]], h.M.silver), 0, 0.48, 0); put(g, h.cyl(1.1, 0.05, h.M.alu, { seg: 36 }), 0, 1.08, 0); put(g, h.cyl(1.12, 0.06, h.M.steel, { seg: 36 }), 0, 1.02, 0);
  const lid = new T.Group(); lid.position.set(0, 1.14, -1.05); lid.rotation.x = -2.2; g.add(lid); put(lid, h.cyl(1.05, 0.04, h.M.white, { seg: 36 }), 0, 0, 1.05); put(lid, h.panel(1.45, 1.45, { cols: 6, rows: 6 }), 0, -0.02, 1.05, Math.PI / 2, 0, 0);
  for (const sx of [1, -1]) for (const z of [-0.9, -0.3, 0.3, 0.9]) { const W = new T.Group(); W.position.set(sx * 0.95, 0.255, z); g.add(W); wheels.push(W);
    put(W, h.cyl(0.255, 0.2, h.M.steel, { seg: 20, open: true }), 0.1, 0, 0, 0, 0, Math.PI / 2); put(W, h.ball(0.07, h.M.alu), 0, 0, 0);
    for (let k = 0; k < 3; k++) { const sp = new T.Group(); sp.rotation.x = k * Math.PI / 3; W.add(sp); put(sp, h.box(0.03, 0.5, 0.03, h.M.alu), 0, -0.25, 0); put(sp, h.box(0.2, 0.02, 0.05, h.M.dark), 0, 0.245, 0); put(sp, h.box(0.2, 0.02, 0.05, h.M.dark), 0, -0.265, 0); }
    g.add(strut(S, [sx * 0.6, 0.62, z * 0.85], [sx * 0.84, 0.27, z], 0.035, h.M.steel)); }
  for (const sx of [0.22, -0.22]) put(g, h.cyl(0.065, 0.18, h.M.dark, { seg: 14 }), sx, 0.92, 1.0, Math.PI / 2, 0, 0);
  put(g, h.box(0.46, 0.2, 0.1, h.M.gold), 0, 1.14, 0.92); for (const sx of [1, -1]) put(g, h.cyl(0.05, 0.32, h.M.dark, { seg: 12 }), sx * 1.12, 0.72, 0.25);
  const hga = new T.Group(); hga.position.set(0.55, 1.12, 0.45); g.add(hga); put(hga, h.cyl(0.03, 0.5, h.M.steel, { seg: 8 })); const hc = put(hga, h.cone(0.15, 0.55, h.M.alu), 0, 0.5, 0, -0.5, 0, 0.4); put(hc, h.cyl(0.16, 0.02, h.M.steel, { seg: 16 }));
  put(g, h.cone(0.12, 0.3, h.M.white), -0.6, 1.12, 0.6); put(g, h.cyl(0.01, 1.7, h.M.steel, { seg: 6 }), -0.9, 1.0, -0.3, -0.25, 0, 0.2);
  put(g, h.box(0.34, 0.26, 0.26, h.M.dark), 0, 0.55, -1.22); put(g, h.box(0.3, 0.16, 0.2, h.M.alu), 0, 0.42, 1.08);
  const w9 = new T.Group(); w9.position.set(0, 0.11, -1.55); g.add(w9); wheels.push(w9); put(w9, h.cyl(0.11, 0.05, h.M.steel, { seg: 14 }), 0.025, 0, 0, 0, 0, Math.PI / 2); g.add(strut(S, [0, 0.6, -1.15], [0, 0.11, -1.55], 0.02, h.M.steel));
  return { g, wheels };
}
function buildLunaLander(S) {
  const T = S.T, h = S.hw, g = new T.Group();
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { put(g, h.ball(0.88, h.M.foil), x, 1.15, z); g.add(strut(S, [x * 1.5, 1.95, z * 1.5], [x * 2.7, 0.12, z * 2.7], 0.05, h.M.steel)); g.add(strut(S, [x * 0.6, 0.5, z * 0.6], [x * 2.7, 0.12, z * 2.7], 0.035, h.M.steel)); put(g, h.cyl(0.36, 0.08, h.M.alu, { seg: 16 }), x * 2.7, 0, z * 2.7); }
  put(g, h.box(3.4, 0.14, 3.4, h.M.alu), 0, 1.98, 0); put(g, h.cyl(0.5, 0.9, h.M.dark), 0, 0.75, 0); put(g, h.nozzle(0.16, 0.42, 0.55), 0, 0.75, 0);
  for (const x of [0.62, -0.62]) for (const sg of [1, -1]) put(g, h.box(0.32, 0.05, 3.5, h.M.alu), x, 1.04 + 0.0, sg * 3.05, sg * 0.6, 0, 0);
  put(g, h.cyl(0.025, 1.5, h.M.steel, { seg: 6 }), 1.4, 2.1, -1.4); put(g, h.cone(0.16, 0.4, h.M.white), 1.4, 3.6, -1.4); put(g, h.box(0.6, 0.4, 0.5, h.M.foil), -1.1, 2.12, -1.1); put(g, h.dish(0.4, 0.14, h.M.white), -1.2, 2.6, 1.2, -0.6, 0, 0.3);
  return g;
}
MODES.m02 = { title: "Сарны робот төхөөрөмж", scene: { unit: 1, hardware: true, sky: { mw: 0.2 }, fly: { max: 30 }, far: 9000, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, CC = 299792.458, GM = 1.62, ACC = 0.8, HS = 0.01, NB = 4096, ZL = 10, ZH = 16;
  const LINK = { e: 384400, r: 514000, g: 70000 }, MUS = { h: 0.5, s: 0.25 };
  const env = groundSky(S, { R: 3000, g1: "#8b8a86", g2: "#6c6b68", hor: "#7c7b77", top: "#000000", k: 3, fog: 5000 }); env.dome.visible = false; hwSun(S);
  S.planet("earth", { r: 58, pos: [-1500, 1750, 2700], nav: false, n: "Дэлхий" });
  flag(S.rocks({ n: S.lo ? 120 : 280, seed: 12, color: "#807e79", parent: R, at: (i, rnd) => { const a = rnd() * TAU, d = 5 + rnd() * rnd() * 150, s = 0.06 + rnd() * rnd() * 0.8; let x = Math.cos(a) * d, z = Math.sin(a) * d + 6; if (Math.abs(x) < 2.2) x += x < 0 ? -2.4 : 2.4; return { p: [x, s * 0.2, z], s: [s, s * 0.6, s] }; } }));
  const rimM = h.paint("#4b4a48", 1); for (const [x, z, r] of [[0, ZH + 11, 6], [-16, 2, 3.5], [-9, 21, 2.2], [-22, 14, 5]]) { const c = flag(h.lathe([[r * 0.62, 0], [r * 0.86, r * 0.05], [r, r * 0.07], [r * 1.2, r * 0.045], [r * 1.9, 0]], rimM, 40)); c.position.set(x, -0.02, z); R.add(c); const f = flag(new T.Mesh(new T.CircleGeometry(r * 0.64, 32), basic(S, 0x000000, 0.32))); f.rotation.x = -Math.PI / 2; f.position.set(x, 0.01, z); f.renderOrder = -350; R.add(f); }
  const lander = buildLunaLander(S); lander.position.set(0, 0, -7.2); R.add(lander);
  const rv = buildLunokhod(S); R.add(rv.g); const rb = blob(S, 1.9); rv.g.add(rb); rb.position.y = 0.03; const lb = blob(S, 4.2); lb.position.set(0, 0.03, -7.2); R.add(lb);
  const gh = ghostify(S, buildLunokhod(S).g, 0x5cc8ff, 0.3); R.add(gh);
  for (const sx of [1, -1]) { put(R, h.cyl(0.025, 1.3, h.M.white, { seg: 8 }), sx * 2.6, 0, ZL); put(R, h.box(0.36, 0.24, 0.02, h.paint("#facc15", 0.6)), sx * 2.6, 1.06, ZL); put(R, h.cyl(0.025, 1.3, h.M.white, { seg: 8 }), sx * 2.6, 0, ZH); put(R, h.box(0.36, 0.24, 0.02, h.paint("#ef4444", 0.6)), sx * 2.6, 1.06, ZH); }
  const ln = (z, c) => { const m = flag(new T.Mesh(new T.PlaneGeometry(5.2, 0.09), basic(S, c, 0.85))); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02, z); m.renderOrder = -340; R.add(m); }; ln(ZL, 0xfacc15); ln(ZH, 0xef4444);
  const pulse = flag(new T.Mesh(new T.SphereGeometry(0.16, 12, 8), basic(S, 0xfff3a0))); pulse.visible = false; R.add(pulse); const eDir = new T.Vector3(-1500, 1750, 2700).normalize();
  const hz = new Float32Array(NB), cmds = [], pts = [], rp = new T.Vector3(), gpv = new T.Vector3(), m1 = new T.Vector3(0, 1.9, ZL), m2 = new T.Vector3(0, 1.9, ZH), m3 = new T.Vector3();
  let z = 0, v = 0, vT = 0, vC = 1, tS = 0, n = 0, n0 = 0, pend = null, haz = false, tGo = -1, nrow = 0, wa = 0, acc = 0;
  const d1 = () => (LINK[X.p.link] || LINK.e) / CC, dec = () => (MUS[X.p.soil] || 0.5) * GM;
  const gz = () => { const i = n - Math.round(d1() / HS); return i <= n0 ? hz[n0 % NB] : hz[i % NB]; };
  S.mark(() => m1, "Зогсох шугам — 10 м", { color: "#fde68a" }); S.mark(() => m2, "Аюулын бүс", { color: "#fca5a5" }); const mg = S.mark(() => m3, "Дэлгэцэнд харагдаж буй дүрс", { color: "#7dd3fc" });
  S.target({ k: "rv", n: "Луноход", pos: rp, r: 1.6 }); S.target({ k: "ld", n: "Буух модуль", pos: [0, 1.5, -7.2], r: 3.5 });
  S.clock.text = () => "Өнгөрсөн: " + tS.toFixed(1) + " с<small>дохио нэг тийш " + d1().toFixed(2) + " с</small>";
  const home = () => { z = v = vT = 0; haz = false; pend = null; cmds.length = 0; n0 = n; hz[n % NB] = 0; tGo = -1; };
  function fin() { const over = z - pend.seen, ok = pend.steady, r = over / pend.v; X.row([pend.v, +pend.seen.toFixed(2), +z.toFixed(2), +over.toFixed(2), ok ? +r.toFixed(2) : "хурд тогтоогүй"]); nrow++; X.step(2);
    if (ok) { pts.push([pend.v, r]); X.plot(0, pend.v, +r.toFixed(2)); if (new Set(pts.map((p) => p[0])).size >= 3) X.step(3); } else X.note("Ровер жигд хурдтай явж байх үед (дүрс хөдөлж эхэлснээс хойш) зогсоовол хэмжилт зөв гарна.");
    const f = pts.length >= 4 && new Set(pts.map((p) => p[0])).size >= 3 ? lsq(pts) : null;
    if (f && f.k > 0) { X.step(4); X.result("Зогсоох товч дарснаас хойш ровер <b>Δ = v·2τ + v² / (2a)</b> зам туулав. Δ / v-ийн графикийн шулууны огтлол <b>2τ ≈ " + f.b.toFixed(2) + " с</b> — дохио очоод буцах хугацаа. Иймд удирдах төв хүртэлх зай d = c·2τ / 2 ≈ <b>" + fmt.num(CC * f.b / 2, 3) + " км</b> (бодит " + fmt.num(LINK[X.p.link] || LINK.e, 6) + " км). Налуугаас тоормосны удаашрал a = 1 / (2k) ≈ " + (1 / (2 * f.k)).toFixed(2) + " м/с² (μ·g, Сарны g = 1.62 м/с²). Саатлыг арилгах боломжгүй тул ровер удаан явж, урьдчилан зогсдог; Ангараг дээр саатал 4–24 мин тул ровер бие даан жолооддог."); }
    pend = null; }
  function step() {
    while (cmds.length && cmds[0].t <= tS) { const c = cmds.shift(); if (c.k === "go") { if (!haz) vT = c.v; } else { if (pend && !pend.arr) { pend.arr = true; if (v < pend.v * 0.999 || vT < pend.v * 0.999) pend.steady = false; } vT = 0; } }
    if (z >= ZH && vT > 0) { vT = 0; haz = true; X.note("Ровер аюулын бүсэд хүрч, өөрийн мэдрэгчээр зогслоо. Команд хоцорч ирдэг тул эрт зогсоох хэрэгтэй."); }
    if (v < vT) v = Math.min(vT, v + ACC * HS); else if (v > vT) v = Math.max(vT, v - (haz ? 3 : dec()) * HS);
    z += v * HS; tS += HS; n++; hz[n % NB] = z; if (pend && pend.arr && v === 0) fin();
  }
  return {
    goal: "Сарны роверыг <b>Дэлхийгээс зайнаас удирдаж</b>, радио дохионы саатлаас болж ровер зогсоох командыг хэчнээн хожуу биелүүлдгийг хэмжинэ. Илүү туулсан замыг хурдаас хамааруулан судалж <b>дохионы саатал</b>, түүгээр <b>Сар хүртэлх зайг</b> тодорхойлно.",
    kit: ["«Луноход» төрлийн 8 дугуйт ровер (756 кг), буух модуль, налуу зам", "Удирдах төвийн дэлгэц: цэнхэр тунгалаг дүрс — операторт одоо харагдаж буй (хоцорсон) байрлал", "Шар шугам (10 м) — зогсох зорилт, улаан шугам (16 м) — тогооны ирмэг", "Замын хэмжигч, секундомер"],
    theory: "Радио долгион гэрлийн хурдаар (c = 299 792 км/с) тархана. Сар хүртэл d = 384 400 км тул нэг тийш <b>τ = d / c ≈ 1.28 с</b>.<br>Оператор дэлгэцээс ровероо τ-ийн өмнөх байрлалд нь харна; зогсоох команд дахин τ хугацаанд очно. Энэ <b>2τ</b> хугацаанд ровер v·2τ зам туулна. Дараа нь тоормослоход v² / (2a) зам нэмэгдэнэ (a = μ·g).<br><b>Δ = v·2τ + v² / (2a)</b> буюу <b>Δ / v = 2τ + v / (2a)</b> — хурдаас шугаман хамаарна; огтлол нь 2τ.<br>«Луноход»-ын жолооч нар 3–20 с тутам нэг кадр хүлээн авч, 2 км/ц-аас хэтрэлгүй жолоодсон.",
    safety: "Саатлыг зөвхөн гэрлийн хурдаар тооцсон (төхөөрөмжийн боловсруулалт, кадр солих хугацааг оруулаагүй). Роверын дээд хурдыг бодит «Луноход»-оос (0.55 м/с) их байж болохоор авсан. Газрын тэгш бус байдал, дугуйн хальтиргааг тооцоогүй.",
    steps: ["Хурдыг сонгоод «Явуулах» дар: команд очих хүртэл ровер хөдлөхгүй, дэлгэцийн (цэнхэр) дүрс бүр хожуу хөдөлнө.", "Цэнхэр дүрс шар шугамд хүрэх мөчид «Зогсоох» дар.", "Ровер бодитоор хаана зогссоныг хүснэгтээс хар (Δ — илүү туулсан зам).", "Хурдыг өөрчилж 4-өөс доошгүй удаа давт; Δ / v-ийн графикийг ажигла.", "Холболтыг реле дагуул эсвэл сарны тойрог замын станц болгож харьцуул."],
    params: [
      { k: "v", n: "Роверын хурд", u: "м/с", min: 0.2, max: 2, step: 0.1, v: 1 },
      { k: "link", n: "Удирдах төв", opts: [["e", "Дэлхий, шууд (384 400 км)"], ["r", "Дэлхий, L2 релегээр (514 000 км)"], ["g", "Сарны тойрог замын станц (70 000 км)"]], v: "e" },
      { k: "soil", n: "Хөрс", opts: [["h", "Нягт хөрс (μ = 0.5)"], ["s", "Сул тоос (μ = 0.25)"]], v: "h" },
      { k: "gh", n: "Дэлгэцийн дүрсийг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "go", n: "Явуулах", icon: "play" }, { k: "stop", n: "Зогсоох", pri: true, icon: "stop" }, { k: "back", n: "Эхлэл рүү буцаах", icon: "reset" }],
    chart: { x: "Хурд v, м/с", y: "Δ / v, с", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }] },
    cols: ["v, м/с", "Дарах үед харагдсан, м", "Зогссон, м", "Δ, м", "Δ / v, с"],
    reset() { home(); tS = 0; nrow = 0; pts.length = 0; acc = 0; S.card(null); S.frame({ center: [0, 0.6, 5.8], w: 20, h: 8, dir: [1, 0.34, 0.22] }, 0); },
    onParam(k) { if (k === "link" || k === "soil") { home(); X.note("Нөхцөл өөрчлөгдлөө: ровер эхлэлдээ буцлаа."); if (k === "link") X.step(4); } },
    onAction(k) {
      if (k === "back") { if (pend) { X.note("Хэмжилт дуусахыг хүлээ: зогсоох команд замдаа яваа."); return; } home(); return; }
      if (k === "go") { if (pend) return; if (v > 0 || cmds.length) { X.note("Ровер явж байна — эхлээд зогсоо."); return; } if (haz || z > 0.5) home(); vC = clamp(+X.p.v || 1, 0.2, 2); cmds.push({ t: tS + d1(), k: "go", v: vC }); tGo = tS; X.step(0); return; }
      if (k === "stop") { if (pend) return; if (tGo < 0 || haz) { X.note("Эхлээд «Явуулах» дар."); return; } pend = { seen: gz(), v: vC, arr: false, steady: tS - tGo >= 2 * d1() + vC / ACC - 1e-6 }; cmds.push({ t: tS + d1(), k: "stop" }); tGo = -1; X.step(1); }
    },
    tick(dt) {
      acc += dt; while (acc >= HS) { step(); acc -= HS; }
      const g = gz(); rv.g.position.z = z; gh.position.z = g; gh.visible = !!X.p.gh && Math.abs(z - g) > 0.03; mg.show(gh.visible); m3.set(0, 2.3, g); rp.set(0, 0.8, z);
      wa = z / 0.255; for (let i = 0; i < 8; i++) rv.wheels[i].rotation.x = wa; rv.wheels[8].rotation.x = z / 0.11;
      if (cmds.length) { const f = clamp((cmds[0].t - tS) / d1(), 0, 1); pulse.visible = true; gpv.set(0.55, 1.9, z + 0.45).addScaledVector(eDir, f * 60); pulse.position.copy(gpv); } else pulse.visible = false;
    },
    read() { return [["Бодит байрлал", z.toFixed(2), "м"], ["Дэлгэц дээрх байрлал", gz().toFixed(2), "м"], ["Бодит хурд", v.toFixed(2), "м/с"], ["Саатал (нэг тийш)", d1().toFixed(3), "с"], ["Замд яваа команд", cmds.length ? (cmds[0].k === "go" ? "явах" : "зогсох") + ", " + Math.max(0, cmds[0].t - tS).toFixed(1) + " с" : "—", ""]]; },
    busy: () => v > 0 || cmds.length > 0,
    snap: () => ({ z, tS }), load(s) { if (Number.isFinite(s.z) && Number.isFinite(s.tS)) { home(); z = clamp(s.z, 0, ZH + 1); hz[n % NB] = z; tS = s.tS; } },
  };
} };

/* ======================= m03 — Ангараг гарагийн ровер (лазерын спектрометр) =======================
   «Кьюриосити» (NASA/JPL, 2012): 899 кг, 3.0 × 2.7 × 2.2 м, 6 дугуй (Ø 50 см), дээд хурд ~4 см/с, РИТЭГ 110 Вт.
   ChemCam (LANL/IRAP): 1067 нм лазер, 14 мЖ, 5 нс импульс, 7 м хүртэл; 240–850 нм спектрометр. Шугамын долгионы урт: NIST Atomic Spectra Database.
   Чулууны найрлага — Гейл тогооны бодит олдворуудын төрлөөр ойролцоолсон харьцангуй эрчим (хэмжээсгүй). */
function buildMarsRover(S) {
  const T = S.T, h = S.hw, g = new T.Group(), wheels = [], st = h.M.steel;
  put(g, h.box(1.5, 0.5, 2.1, h.M.white), 0, 0.75, 0); put(g, h.box(1.56, 0.04, 2.16, h.M.dark), 0, 1.25, 0); put(g, h.box(1.3, 0.27, 1.9, h.M.foil), 0, 0.5, 0);
  for (const sx of [1, -1]) { for (const z of [1.1, 0, -1.0]) { const W = new T.Group(); W.position.set(sx * 1.2, 0.26, z); g.add(W); wheels.push(W);
      put(W, h.cyl(0.26, 0.4, h.M.alu, { seg: 20 }), 0.2, 0, 0, 0, 0, Math.PI / 2); put(W, h.cyl(0.13, 0.43, h.M.dark, { seg: 12 }), 0.215, 0, 0, 0, 0, Math.PI / 2);
      for (let k = 0; k < 4; k++) { const sp = new T.Group(); sp.rotation.x = k * Math.PI / 4; W.add(sp); put(sp, h.box(0.4, 0.545, 0.025, h.M.dark), 0, -0.2725, 0); }
      if (z > 0.5) g.add(strut(S, [sx * 0.98, 0.26, z], [sx * 0.98, 0.5, z], 0.045, st)); g.add(strut(S, [sx * 0.96, 0.26, z], [sx * 1.04, 0.26, z], 0.05, st)); }
    g.add(strut(S, [sx * 0.8, 0.95, 0.15], [sx * 0.98, 0.5, 1.1], 0.045, st)); g.add(strut(S, [sx * 0.8, 0.95, 0.15], [sx * 0.98, 0.62, -0.5], 0.045, st)); g.add(strut(S, [sx * 0.98, 0.62, -0.5], [sx * 0.98, 0.26, 0], 0.04, st)); g.add(strut(S, [sx * 0.98, 0.62, -0.5], [sx * 0.98, 0.26, -1.0], 0.04, st));
    put(g, h.ball(0.08, st), sx * 0.8, 0.95, 0.15); put(g, h.ball(0.07, st), sx * 0.98, 0.62, -0.5); }
  put(g, h.cyl(0.055, 0.95, h.M.white, { seg: 12 }), 0.5, 1.27, 0.8); put(g, h.cyl(0.008, 0.5, st, { seg: 6 }), 0.5, 1.8, 0.8, 0, 0, 1.2); put(g, h.cyl(0.008, 0.5, st, { seg: 6 }), 0.5, 1.9, 0.8, 1.2, 0, 0);
  const head = new T.Group(); head.position.set(0.5, 2.2, 0.8); head.rotation.order = "YXZ"; g.add(head); put(head, h.box(0.44, 0.25, 0.27, h.M.white), 0, -0.125, 0);
  put(head, h.cyl(0.09, 0.05, h.M.dark, { seg: 20 }), -0.09, 0.01, 0.135, Math.PI / 2, 0, 0); put(head, h.cyl(0.07, 0.01, h.M.glass, { seg: 20 }), -0.09, 0.01, 0.18, Math.PI / 2, 0, 0);
  for (const x of [0.07, 0.15]) put(head, h.box(0.055, 0.055, 0.05, h.M.dark), x, -0.03, 0.14); for (const x of [-0.19, 0.2]) put(head, h.box(0.03, 0.03, 0.04, h.M.dark), x, -0.1, 0.14);
  const rtg = new T.Group(); rtg.position.set(0, 1.0, -1.05); rtg.rotation.x = -1.0; g.add(rtg); put(rtg, h.cyl(0.2, 0.78, h.M.white, { seg: 20 })); for (let k = 0; k < 8; k++) put(rtg, h.box(0.02, 0.7, 0.14, h.M.dark), Math.cos(k * TAU / 8) * 0.27, 0.04, Math.sin(k * TAU / 8) * 0.27, 0, -k * TAU / 8 + Math.PI / 2, 0);
  put(g, h.cyl(0.03, 0.3, st, { seg: 8 }), -0.5, 1.27, -0.55); put(g, h.cyl(0.3, 0.03, h.M.alu, { seg: 6 }), -0.5, 1.56, -0.55, 0.7, 0, 0.2); put(g, h.cyl(0.06, 0.34, h.M.dark, { seg: 12 }), 0.55, 1.27, -0.8); put(g, h.cyl(0.025, 0.28, h.M.white, { seg: 8 }), -0.6, 1.27, 0.3);
  g.add(strut(S, [-0.55, 0.98, 1.08], [0.5, 0.98, 1.36], 0.05, h.M.white)); g.add(strut(S, [0.5, 0.98, 1.36], [-0.35, 0.94, 1.62], 0.05, h.M.white)); put(g, h.cyl(0.2, 0.24, h.M.dark, { seg: 16 }), -0.35, 0.78, 1.62); put(g, h.box(0.14, 0.3, 0.14, st), -0.35, 0.6, 1.82); put(g, h.ball(0.09, st), 0.5, 0.98, 1.36);
  put(g, h.cyl(0.07, 0.03, h.M.gold, { seg: 16 }), -0.2, 1.29, -0.2); for (const x of [0.1, 0.3]) put(g, h.cyl(0.05, 0.06, st, { seg: 12 }), x, 1.29, 0.45); for (const x of [0.3, -0.3]) put(g, h.box(0.1, 0.06, 0.05, h.M.dark), x, 0.82, 1.06);
  return { g, wheels, head };
}
MODES.m03 = { title: "Ангараг гарагийн ровер", scene: { unit: 1, hardware: true, sky: { mw: 0.15 }, fly: { max: 30 }, far: 14000, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, RMAX = 7, VIS = 1.2, TL = 30, HX = 0.5, HY = 2.2, HZ = 0.8;
  const LINES = [[247.9, "C", 1], [279.6, "Mg", 1], [288.2, "Si", 1], [309.3, "Al", 1], [393.4, "Ca", 1], [396.8, "Ca", 0.55], [404.6, "Fe", 0.6], [422.7, "Ca", 0.4], [438.4, "Fe", 1], [518.4, "Mg", 0.35], [589.3, "Na", 1], [656.3, "H", 1], [766.5, "K", 1], [777.4, "O", 1]];
  const TYPES = { clay: ["Шаварлаг чулуу", { Si: 0.75, Mg: 0.42, Ca: 0.2, Fe: 0.45, Al: 0.7, Na: 0.2, H: 0.42, K: 0.4 }, "Si, Al, K их, H (ус) тод — эртний нуурын ёроолд тунасан шавар"],
    bas: ["Базальт", { Si: 0.9, Mg: 0.5, Ca: 0.5, Fe: 0.7, Al: 0.5, Na: 0.36, H: 0.03, K: 0.1 }, "Si, Fe, Mg, Ca тэнцвэртэй, H бараг үгүй — галт уулын чулуу"],
    gyp: ["Гипс", { Si: 0.1, Mg: 0.05, Ca: 1.0, Fe: 0.06, Al: 0.04, Na: 0.05, H: 0.55, K: 0.02 }, "Ca маш их, H тод, бусад нь бараг үгүй — усанд ууссан давс цууралтад тунасан судал"],
    hem: ["Гематит", { Si: 0.25, Mg: 0.1, Ca: 0.1, Fe: 1.0, Al: 0.12, Na: 0.05, H: 0.08, K: 0.03 }, "Fe давамгай — усан орчинд үүссэн төмрийн исэл"],
    oli: ["Оливинлэг чулуу", { Si: 0.7, Mg: 1.0, Ca: 0.08, Fe: 0.6, Al: 0.06, Na: 0.04, H: 0.02, K: 0.01 }, "Mg маш их, Si, Fe — гүний магмаас гаралтай, усанд амархан өгөршдөг эрдэс"] };
  const DUST = { Si: 0.55, Mg: 0.3, Ca: 0.25, Fe: 0.6, Al: 0.3, Na: 0.2, H: 0.3, K: 0.08 };
  const ROCKS = [{ id: "A", t: "clay", p: [2.5, 5.0], c: "#9a7a60", s: [0.6, 0.32, 0.5], seed: 3 }, { id: "B", t: "bas", p: [-7, 9], c: "#4c4543", s: [0.7, 0.5, 0.6], seed: 8 }, { id: "C", t: "gyp", p: [9, 12], c: "#e2d8c8", s: [0.75, 0.22, 0.4], seed: 11 }, { id: "D", t: "hem", p: [-5, -8], c: "#5a302b", s: [0.5, 0.4, 0.5], seed: 17 }, { id: "E", t: "oli", p: [10, -3], c: "#6c7146", s: [0.6, 0.45, 0.55], seed: 21 }];
  groundSky(S, { R: 4000, g1: "#a4572f", g2: "#7d4326", hor: "#d8b28c", top: "#b28c66", k: 2 }); hwSun(S, 3600, 0.66);
  flag(S.rocks({ n: S.lo ? 140 : 320, seed: 5, color: "#8a4b2e", parent: R, at: (i, rnd) => { const a = rnd() * TAU, d = 3.5 + rnd() * rnd() * 160, s = 0.05 + rnd() * rnd() * 0.7; return { p: [Math.cos(a) * d, s * 0.2, Math.sin(a) * d], s: [s, s * 0.6, s] }; } }));
  for (const [x, z, r, hh] of [[-420, 900, 320, 90], [600, 1300, 500, 150], [-1100, -300, 400, 110], [900, -900, 380, 80]]) { const m = flag(h.cone(r, hh, h.paint("#8f5334", 1), { seg: 24 })); m.position.set(x, -2, z); R.add(m); }
  const marks = {}; for (const r of ROCKS) { const m = new T.Mesh(S.rockGeo(r.seed, 3), h.paint(r.c, 0.92)); m.scale.set(r.s[0], r.s[1], r.s[2]); m.position.set(r.p[0], r.s[1] * 0.5, r.p[1]); R.add(m); r.top = new T.Vector3(r.p[0], r.s[1] * 1.05, r.p[1]); r.lab = new T.Vector3(r.p[0], r.s[1] * 1.3 + 0.35, r.p[1]); marks[r.id] = S.mark(() => r.lab, "Чулуу " + r.id, { color: "#fde68a" }); S.target({ k: "r" + r.id, n: "Чулуу " + r.id, pos: r.top, r: 0.9 }); }
  const rv = buildMarsRover(S); R.add(rv.g); const rb = blob(S, 2.2); rb.position.y = 0.03; rv.g.add(rb); const rp = new T.Vector3(0, 1, 0); S.target({ k: "rv", n: "Ровер", pos: rp, r: 2 });
  const beam = S.beam([0, 0, 0], [0, 1, 0], { color: "#ff6a4a", parent: R, r: 0.012, opacity: 0.6 }); flag(beam.obj); beam.obj.visible = false;
  const spark = flag(new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({ color: 0xdff1ff, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }))); spark.visible = false; spark.renderOrder = 7; R.add(spark);
  const hp = new T.Vector3(), an = {}, got = new Set();
  let px = 0, pz = 0, psi = 0, drive = null, odo = 0, tS = 0, fire = null, seq = 0, nrow = 0, wa = 0, lastC = "";
  const rock = () => ROCKS.find((r) => r.id === X.p.tg) || ROCKS[0];
  const head = () => hp.set(px + HX * Math.cos(psi) + HZ * Math.sin(psi), HY, pz - HX * Math.sin(psi) + HZ * Math.cos(psi));
  const range = () => head().distanceTo(rock().top);
  S.clock.text = () => "Ажлын хугацаа: " + fmt.time(tS) + "<small>" + (drive ? "ровер явж байна (4 см/с, " + TL + "× хурдассан)" : fire ? "лазер буудаж байна" : "ровер зогссон") + "</small>";
  function card() { const r = rock(), a = an[r.id], d = range(); let s = "<h5>Чулуу " + r.id + (got.has(r.id) ? " — " + esc(TYPES[r.t][0]) : "") + "</h5><table>" + row2("Лазерын зай", d.toFixed(2) + " м" + (d > RMAX ? " (хол)" : "")) + row2("Спектр", a ? a.N + " буудалт, д/ш " + a.snr.toFixed(0) : "аваагүй") + "</table><small>" + (got.has(r.id) ? TYPES[r.t][2] : d > RMAX ? "Лазер 7 м хүртэл ажиллана — «Ойртож очих» дар" : "«Лазераар буудах» товчоор спектр ав") + "</small>"; if (s !== lastC) { lastC = s; S.card(s); } }
  function analyse() {
    const r = rock(), d = range(), N = clamp(Math.round(+X.p.n || 30), 1, 60), A = clamp(9 / (d * d), 0, 1.5), wR = 1 - (1 - Math.exp(-N / 5)) * 5 / N, sig = 0.06 / Math.sqrt(N), rnd = SP.rng(1000 + (++seq) * 37), cp = TYPES[r.t][1];
    const I = (el) => (el === "C" ? 0.12 : el === "O" ? 0.3 : DUST[el] * (1 - wR) + cp[el] * wR), pts = [];
    for (let l = 240; l <= 850; l += 1.5) { let y = 0.02 * A; for (const ln of LINES) { const dx = (l - ln[0]) / 1.7; if (dx * dx < 16) y += A * ln[2] * I(ln[1]) * Math.exp(-dx * dx); } pts.push([l, +(Math.max(0, y + sig * SP.gauss(rnd)) * 100).toFixed(1)]); }
    X.plotSet(0, pts); const pk = (el) => +(Math.max(0, A * I(el) + sig * SP.gauss(rnd)) * 100).toFixed(1), mx = Math.max(...["Si", "Mg", "Ca", "Fe", "Al"].map(I)), snr = A * mx / sig;
    X.row([r.id, +d.toFixed(2), N, pk("Si"), pk("Mg"), pk("Ca"), pk("Fe"), pk("H"), pk("K"), +snr.toFixed(0)]); nrow++; X.step(0); if (N >= 30 && d <= 4) X.step(2);
    if (!an[r.id] || an[r.id].snr < snr) an[r.id] = { N, snr, wR }; lastC = "";
    if (wR < 0.5) X.note("Цөөн буудалтаар зөвхөн гадаргын тоос ууршина (чулууны хувь " + Math.round(wR * 100) + " %) — буудалтын тоог нэм.");
  }
  return {
    goal: "Ангарагийн роверыг чулуунд ойртуулж, <b>лазерын спектрометрээр</b> (LIBS) чулууг ууршуулан гэрлийн спектрийг авна. Спектрийн шугамаар <b>химийн элементүүдийг</b> таньж, таван чулууны төрлийг тодорхойлон, дохионы чанар зай, буудалтын тооноос хэрхэн хамаарахыг хэмжинэ.",
    kit: ["«Кьюриосити» төрлийн 6 дугуйт ровер (899 кг), шонгийн толгойд лазер + дуран (ChemCam)", "240–850 нм-ийн спектрометр", "Таван зорилтот чулуу (A–E), Ангарагийн улаан тоосоор хучигдсан", "Зай хэмжигч (автофокус), замын хэмжигч"],
    theory: "Лазерын богино импульс чулууны гадаргыг 10 000 K хүртэл халааж <b>плазм</b> үүсгэнэ. Плазм хөрөхдөө элемент бүр өөрийн долгионы урттай гэрэл цацруулна: Mg 280 нм, Si 288 нм, Al 309 нм, Ca 393 ба 423 нм, Fe 438 нм, Na 589 нм, H 656 нм, K 767 нм, O 777 нм; C 248 нм нь агаар мандлын CO₂-оос.<br>Шугамын эрчим тухайн элементийн агууламжийг илтгэнэ. H-ийн шугам тод бол эрдэст <b>ус</b> агуулагдаж байна.<br>Дуранд орох гэрэл зайн квадратаар буурна: <b>дохио ∝ 1 / d²</b>. N буудалтыг дундажлахад шуугиан <b>1 / √N</b>-ээр багасна.<br>Эхний ~5 буудалт гадаргын тоосыг үлээж зайлуулна; түүний дараа л чулуу өөрөө харагдана.",
    safety: "Лазер нь хэт улаан (1067 нм) тул нүдэнд үл үзэгдэнэ — улаан цацрагийг ойлгомжтой болгохоор зурсан. Шугамын өргөнийг томруулсан; эрчим харьцангуй нэгжээр. Роверын хөдөлгөөнийг 30 дахин хурдасгасан. Чулуунуудын найрлага ойролцоо, бодит олдворуудын төрлөөр загварчилсан.",
    steps: ["Зорилтот чулуу A-г «Лазераар буудах» товчоор шинжилж спектрийг хар.", "Зогсох зайг 3 м болгоод «Ойртож очих» дар; ровер очсоны дараа дахин буудаж дохиог харьцуул.", "Буудалтын тоог 1, 5, 30 болгож шуугиан, тоосны нөлөөг ажигла.", "Оргилуудын харьцаагаар чулууны төрлийг таамаглаж «Таамгийг шалгах» дар.", "Бусад чулуунд очиж 3-аас доошгүйг зөв тодорхойл."],
    params: [
      { k: "tg", n: "Зорилтот чулуу", opts: ROCKS.map((r) => [r.id, "Чулуу " + r.id]), v: "A" },
      { k: "d", n: "Зогсох зай", u: "м", min: 2, max: 9, step: 0.5, v: 3 },
      { k: "n", n: "Буудалтын тоо", u: "", min: 1, max: 60, step: 1, v: 30 },
      { k: "gs", n: "Миний таамаг", opts: [["-", "— сонгоогүй —"], ["bas", "Базальт (галт уулын)"], ["hem", "Гематит (төмрийн исэл)"], ["gyp", "Гипс (устай кальцийн сульфат)"], ["clay", "Шаварлаг чулуу"], ["oli", "Оливинлэг чулуу"]], v: "-" },
    ],
    actions: [{ k: "fire", n: "Лазераар буудах", pri: true, icon: "zap" }, { k: "go", n: "Ойртож очих", icon: "arrow" }, { k: "chk", n: "Таамгийг шалгах", icon: "check" }],
    chart: { x: "Долгионы урт, нм", y: "Эрчим (харьцангуй)", type: "line", series: [{ n: "Плазмын спектр", c: "#e11d48" }] },
    cols: ["Чулуу", "d, м", "N", "Si 288", "Mg 280", "Ca 393", "Fe 438", "H 656", "K 767", "Дохио/шуугиан"],
    reset() { px = pz = psi = odo = tS = 0; drive = fire = null; seq = nrow = 0; got.clear(); for (const k in an) delete an[k]; for (const r of ROCKS) marks[r.id].set("Чулуу " + r.id); lastC = ""; beam.obj.visible = spark.visible = false; S.frame({ center: [1, 1, 2.3], w: 13, h: 7.5, dir: [0.9, 0.3, 0.32] }, 0); },
    onParam(k) { if (k === "tg") lastC = ""; },
    onAction(k) {
      if (fire) return;
      if (k === "go") { const r = rock(), dx = r.p[0] - px, dz = r.p[1] - pz, dd = Math.hypot(dx, dz) || 1, D = (+X.p.d || 3) + 0.4; drive = { x: r.p[0] - dx / dd * D, z: r.p[1] - dz / dd * D }; X.step(1); return; }
      if (k === "fire") { if (drive) { X.note("Ровер зогстол хүлээ."); return; } const d = range(); if (d > RMAX) { X.note("Чулуу " + rock().id + " хүртэл " + d.toFixed(1) + " м — лазер 7 м хүртэл ажиллана. «Ойртож очих» дар."); return; } fire = { t: 0 }; return; }
      if (k === "chk") { const r = rock(), a = an[r.id]; if (!a || a.N < 10 || a.snr < 8) { X.note("Эхлээд энэ чулуунаас 10-аас дээш буудалттай, тод спектр ав."); return; } if (X.p.gs === "-") { X.note("«Миний таамаг» жагсаалтаас чулууны төрлийг сонго."); return; }
        if (X.p.gs !== r.t) { X.note("Буруу. Аль элементийн шугам хамгийн тод, H-ийн шугам байгаа эсэхийг дахин хар."); return; } got.add(r.id); marks[r.id].set(r.id + ": " + TYPES[r.t][0]); lastC = ""; X.step(3); X.note("Зөв! " + TYPES[r.t][0] + ": " + TYPES[r.t][2] + ".");
        if (got.size >= 3) { X.step(4); X.result("Тодорхойлсон чулуу: <b>" + ROCKS.filter((q) => got.has(q.id)).map((q) => q.id + " — " + TYPES[q.t][0]).join("; ") + "</b>. Элемент бүр өөрийн долгионы урттай шугам цацруулдаг тул ровер чулуунд хүрэлгүйгээр 7 м-ийн зайнаас найрлагыг нь тодорхойлно. Дохио 1 / d²-аар суларч, N буудалтын дундаж шуугианыг 1 / √N-ээр бууруулна; эхний буудалтууд зөвхөн тоосыг харуулна. Гипс, шавар, гематит зэрэг <b>усанд үүсдэг эрдсүүд</b> нь Ангараг дээр эрт цагт шингэн ус байсныг гэрчилнэ."); } }
    },
    tick(dt) {
      if (drive) { const dx = drive.x - px, dz = drive.z - pz, dd = Math.hypot(dx, dz); tS += dt * TL;
        if (dd < 0.04) drive = null; else { let da = Math.atan2(dx, dz) - psi; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > 0.03) psi += clamp(da, -dt * 0.9, dt * 0.9); else { const s = Math.min(dd, VIS * dt); px += Math.sin(psi) * s; pz += Math.cos(psi) * s; odo += s; wa += s / 0.26; for (const W of rv.wheels) W.rotation.x = wa; } } }
      rv.g.position.set(px, 0, pz); rv.g.rotation.y = psi; rp.set(px, 1, pz);
      const r = rock(); head(); const ax = r.top.x - hp.x, az = r.top.z - hp.z; rv.head.rotation.y = Math.atan2(ax, az) - psi; rv.head.rotation.x = Math.atan2(hp.y - r.top.y, Math.hypot(ax, az));
      if (fire) { fire.t += dt; tS += dt * 8; const on = Math.sin(fire.t * 38) > -0.2; beam.obj.visible = on; spark.visible = on; if (on) { beam.set(hp, r.top); spark.position.copy(r.top); spark.scale.setScalar(0.05 + 0.05 * Math.abs(Math.sin(fire.t * 91))); } if (fire.t >= 1.3) { fire = null; beam.obj.visible = spark.visible = false; analyse(); } }
      card();
    },
    read() { const d = range(), N = +X.p.n || 30; return [["Зорилт", "Чулуу " + rock().id, ""], ["Лазерын зай", d.toFixed(2), "м"], ["Дохионы хүч (3 м-т = 1)", (9 / (d * d)).toFixed(2), ""], ["Шуугиан ∝ 1/√N", (1 / Math.sqrt(N)).toFixed(2), ""], ["Явсан зам", odo.toFixed(1), "м"], ["Тодорхойлсон", got.size + " / 5", ""]]; },
    busy: () => !!drive || !!fire,
    snap: () => ({ px, pz, psi, odo, tS }), load(s) { if ([s.px, s.pz, s.psi, s.odo, s.tS].every(Number.isFinite)) { px = clamp(s.px, -60, 60); pz = clamp(s.pz, -60, 60); psi = s.psi; odo = s.odo; tS = s.tS; drive = null; } },
  };
} };

/* ======================= m04 — Сансрын дуран (JWST-ийн нарны хаалт ба толины хөрөлт) =======================
   Жеймс Уэббийн дуран (NASA/ESA/CSA, 2021): үндсэн толь 6.5 м, 18 бериллийн сегмент (тал хоорондоо 1.32 м), алтан бүрээс; нарны хаалт 21.2 × 14.2 м, 5 давхар Каптон.
   Давхаргын температур (NASA JWST Sunshield): 1-р давхарга дээд тал нь 383 K, 5-р давхарга доод тал нь 36 K. Толь ~40–50 K. Нарны өнцгийн зөвшөөрөгдөх муж −5° … +45°. Хөрөх хугацаа ~100 хоног. */
function buildJWST(S) {
  const T = S.T, h = S.hw, g = new T.Group(), layers = [], mirM = h.M.gold.clone(), F = 1.33, Rr = F / Math.sqrt(3), pm = new T.Group(); pm.position.set(0, 5.1, -0.6); g.add(pm);
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { if (Math.abs(-q - r) > 2 || (q === 0 && r === 0)) continue; const m = h.hexMirror(Rr * 0.985, mirM); m.rotation.z = Math.PI / 6; m.position.set(1.5 * Rr * q, F * (r + q / 2), 0); pm.add(m); }
  put(pm, h.cyl(3.45, 0.4, h.M.dark, { seg: 6 }), 0, 0, -0.5, Math.PI / 2, 0, 0); put(pm, h.cone(0.42, 1.5, h.M.dark), 0, 0, 0.04, Math.PI / 2, 0, 0);
  put(pm, h.cyl(0.37, 0.06, mirM, { seg: 24 }), 0, 0, 7.14, Math.PI / 2, 0, 0); put(pm, h.cyl(0.42, 0.25, h.M.dark, { seg: 24 }), 0, 0, 7.2, Math.PI / 2, 0, 0);
  for (const a of [[-2.65, -2.9, 0], [2.65, -2.9, 0], [0, 3.45, 0]]) pm.add(strut(S, a, [a[0] * 0.12, a[1] * 0.12, 7.3], 0.05, h.M.dark));
  put(pm, h.box(2.6, 2.3, 1.5, h.M.dark), 0, -1.6, -1.55); put(pm, h.box(2.3, 1.6, 0.06, h.M.white), 0, -0.9, -2.36); for (const sx of [1, -1]) put(pm, h.box(0.06, 1.8, 1.2, h.M.white), sx * 1.36, -1.3, -1.5);
  put(g, h.cyl(0.42, 2.3, h.M.dark, { seg: 20 }), 0, -0.1, -0.9); put(g, h.cyl(0.7, 0.2, h.M.alu, { seg: 20 }), 0, -0.1, -0.9);
  const sh = new T.Shape(); [[-2.6, 10.6], [2.6, 10.6], [7.1, 0], [2.6, -10.6], [-2.6, -10.6], [-7.1, 0]].forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath();
  for (let k = 0; k < 5; k++) { const col = new T.Color(k < 2 ? "#c9a3c6" : "#d2d6db"), mat = new T.MeshStandardMaterial({ color: col.clone(), metalness: 0.55, roughness: 0.38, side: T.DoubleSide }), geo = new T.ShapeGeometry(sh); geo.rotateX(-Math.PI / 2); const m = new T.Mesh(geo, mat), sc = 1 - k * 0.022; m.scale.set(sc, 1, sc); m.position.y = -1.4 + k * 0.32; g.add(m); layers.push({ m, mat, col }); }
  put(g, h.cyl(0.09, 14.2, h.M.steel, { seg: 10 }), -7.1, -0.75, 0, 0, 0, -Math.PI / 2); for (const sg of [1, -1]) { put(g, h.box(1.9, 0.3, 8.6, h.M.alu), 0, -1.85, sg * 5.9); put(g, h.cyl(0.07, 1.3, h.M.steel, { seg: 8 }), 0, -1.6, sg * 10.4); }
  put(g, h.box(3.0, 1.5, 3.0, h.M.foil), 0, -3.4, 0); put(g, h.box(3.1, 0.06, 3.1, h.M.alu), 0, -1.92, 0); for (const sx of [1, -1]) put(g, h.box(0.05, 1.2, 2.4, h.M.white), sx * 1.53, -3.25, 0);
  put(g, h.panel(6.2, 2.3, { cols: 8, rows: 2 }), 0, -3.5, -3.3, Math.PI / 2 - 0.35, 0, 0); put(g, h.cyl(0.05, 1.6, h.M.steel, { seg: 8 }), 0, -3.3, -1.5, -Math.PI / 2, 0, 0);
  put(g, h.dish(0.6, 0.2, h.M.white), 0.7, -3.75, 0.9, Math.PI, 0, 0); put(g, h.cyl(0.05, 0.4, h.M.steel, { seg: 8 }), 0.7, -3.75, 0.9); for (const sx of [1, -1]) put(g, h.cyl(0.08, 0.25, h.M.dark, { seg: 12 }), sx * 1.2, -1.9, 1.2, 0.5, 0, 0);
  for (const [x, z] of [[1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]) put(g, h.nozzle(0.02, 0.07, 0.16), x, -3.4, z); put(g, h.box(1.6, 0.03, 2.2, h.M.silver), 0, -1.3, -11.6, 0.55, 0, 0);
  return { g, layers, mirM, pm };
}
MODES.m04 = { title: "Сансрын дуран", scene: { unit: 1, hardware: true, sky: { mw: 0.7 }, fly: { max: 30 }, far: 9000, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, TAU_C = 35, T1MAX = 383, KL = 1.806, TPAR = 40;
  setHwSun(S, [-0.3, -0.86, -0.42]); const sunD = S.sun.fixed.clone().normalize(); hwSun(S);
  const fill = new T.DirectionalLight(0xc4d4ff, 0.5); fill.position.set(8, 10, 16); S.V.scene.add(fill); S.onDispose(() => S.V.scene.remove(fill));
  S.planet("earth", { r: 13, pos: [sunD.x * 3000 + 420, sunD.y * 3000 + 60, sunD.z * 3000 - 250], nav: false, n: "Дэлхий (1.5 сая км)" });
  const tel = buildJWST(S); R.add(tel.g); info(tel.pm, "Үндсэн толь ба багажийн тасаг", "6.5 м голчтой, 18 ширхэг алтадсан бериллийн сегмент — хэт улаан туяаг 98 % ойлгоно. Гэрэл 7 м урагш байрлах хоёрдогч толинд тусаад голын нүхээр арын багажууд (NIRCam, NIRSpec, MIRI, FGS/NIRISS) руу орно.");
  for (const Ly of tel.layers) info(Ly.m, "Нарны хаалт", "Теннисний талбайн хэмжээтэй 5 давхар Каптон хальс (зузаан нь үсний хэртэй). Давхарга хоорондын зайгаар дулаан хажуу тийш цацарч гардаг тул давхарга бүр өмнөхөөсөө ~1.8 дахин хүйтэн: 383 K → 36 K.");
  const q0 = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), sunD), ax = new T.Vector3(1, 0, 0).applyQuaternion(q0), qt = new T.Quaternion(), va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), vd = new T.Vector3();
  const aSun = S.arrow([0, 0, 0], [0, 1, 0], { color: "#ffd166", parent: R, width: 0.1 }); aSun.set(va.copy(sunD).multiplyScalar(11), vb.copy(sunD).multiplyScalar(17)); const sm = sunD.clone().multiplyScalar(18.5); S.mark(() => sm, "Нар руу", { color: "#ffd166" });
  const mL1 = S.mark(() => vc.set(6.2, -1.5, 3).applyQuaternion(tel.g.quaternion), "", { color: "#fca5a5" }), mM = S.mark(() => vd.set(0, 9.2, -0.6).applyQuaternion(tel.g.quaternion), "", { color: "#7dd3fc" });
  const mirC = tel.mirM.color.clone(), hc = new T.Color(), STOPS = [[30, 0x1e3a8a], [60, 0x0ea5e9], [120, 0x22c55e], [220, 0xf59e0b], [330, 0xef4444], [420, 0xfff3b0]], c1 = new T.Color(), c2 = new T.Color();
  const heat = (K) => { const x = Math.log(clamp(K, 30, 420)); for (let i = 1; i < STOPS.length; i++) if (K <= STOPS[i][0] || i === STOPS.length - 1) { const a = Math.log(STOPS[i - 1][0]), b = Math.log(STOPS[i][0]); return hc.copy(c1.setHex(STOPS[i - 1][1])).lerp(c2.setHex(STOPS[i][1]), clamp((x - a) / (b - a), 0, 1)); } return hc; };
  let Tm = 300, day = 0, lastP = -1, nrow = 0, lastL = 0; const Ns = new Set();
  const N = () => clamp(Math.round(+X.p.n || 5), 1, 5), pit = () => +X.p.p || 0;
  const T1 = () => T1MAX * Math.pow(Math.max(0.05, Math.cos(pit() * D2R)), 0.25), Tk = (k) => T1() / Math.pow(KL, k - 1);
  const leak = () => { const p = pit(); return clamp(p > 45 ? (p - 45) / 15 : p < -5 ? (-5 - p) / 15 : 0, 0, 1); };
  const Teq = () => Math.pow(0.6 * Math.pow(Tk(N()), 4) + Math.pow(TPAR, 4) + 0.5 * leak() * Math.pow(394, 4), 0.25);
  function look() { const th = !!X.p.th, n = N(); tel.layers.forEach((L, k) => { L.m.visible = k < n; if (th) { L.mat.color.setHex(0x0b0f18); L.mat.emissive.copy(heat(Tk(k + 1))); L.mat.metalness = 0; } else { L.mat.color.copy(L.col); L.mat.emissive.setHex(0); L.mat.metalness = 0.55; } });
    if (th) { tel.mirM.color.setHex(0x0b0f18); tel.mirM.emissive.copy(heat(Tm)); } else { tel.mirM.color.copy(mirC); tel.mirM.emissive.setHex(0); } }
  function orient() { qt.setFromAxisAngle(ax, -pit() * D2R); tel.g.quaternion.copy(qt).multiply(q0); }
  S.clock.text = () => "Хөрөлтийн " + Math.floor(day) + " дэх хоног<small>1 с = " + X.p.rate + " хоног</small>";
  S.target({ k: "jw", n: "Уэббийн дуран", pos: [0, 2, 0], r: 11 }); pickInfo(S, () => X.step(0));
  return {
    goal: "Жеймс Уэббийн дурангийн <b>нарны хаалтын</b> давхаргуудыг дэлгэж, толь хэрхэн хөрөхийг хоног хоногоор хэмжинэ. Давхаргын тоо, Нар руу хазайх өнцөг толины температурт яаж нөлөөлөхийг судалж, <b>хэт улаан дуран яагаад −230 °C-аас хүйтэн байх ёстойг</b> Вины хуулиар тайлбарлана.",
    kit: ["JWST-ийн 1:1 загвар: 18 сегмент бүхий 6.5 м-ийн толь, хоёрдогч толь, багажийн тасаг", "5 давхар нарны хаалт (21 × 14 м), давхарга бүрд температур мэдрэгч", "Толины температур мэдрэгч, дулааны камер (өнгөөр ялгах)", "Нар руу заасан сум, хазайлтын өнцөг хэмжигч"],
    theory: "Аливаа бие температураасаа хамаарч гэрэл цацруулна. Цацрагийн оргил <b>λ<sub>max</sub> = 2898 мкм·K / T</b> (Вины хууль): 300 K-ийн толь 9.7 мкм орчимд өөрөө «гэрэлтэж», алсын галактикийн бүдэг хэт улаан гэрлийг дарна. 45 K-т оргил 64 мкм болж, 0.6–5 мкм-ийн мужид толины цацраг бараг үгүй болно.<br>Нарны хаалтын давхарга бүр дулааныг хэсэгчлэн ойлгож, хэсгийг нь хажуу тийш сансарт цацруулна: T<sub>k+1</sub> ≈ T<sub>k</sub> / 1.8. Таван давхаргын дараа 383 K → 36 K, өөрөөр хэлбэл 200 кВт нарны дулаанаас 1 Вт-аас бага нь нэвтэрнэ.<br>Толь зөвхөн цацрагаар хөрнө (вакуумд агаар байхгүй): чадал ∝ T⁴ (Стефан–Больцман) тул хүйтрэх тусам улам удаан хөрч, ~100 хоног зарцуулна.<br>Дуран Нарнаас −5° … +45° хазайж болно; үүнээс хэтэрвэл нарны гэрэл хаалтын ирмэгээр давж оптикт тусна.",
    safety: "Дулааны загвар хялбаршуулсан: давхарга хоорондын харьцааг тогтмол (1.806), их биеэс ирэх паразит дулааныг 40 K-ийн эквивалентаар авсан. Сүүдэр талыг харагдуулахын тулд сул нэмэлт гэрэлтүүлэг тавьсан — бодитоор толины тал бүрэн харанхуй. MIRI багажийн 7 K хүртэлх нэмэлт хөргөгчийг оруулаагүй.",
    steps: ["Дурангийн эргэн тойронд нисэж толь, хаалт дээр дар; «Дулааны камер»-ыг асаа.", "5 давхаргатайгаар толь хөрөхийг ажиглаж, 20–30 хоног тутам «Хэмжилтийг бүртгэх».", "Давхаргын тоог 3, дараа нь 1 болгож толины тогтсон температурыг харьцуул.", "Хазайлтыг +45°-аас их болгож нарны гэрэл оптикт тусахад юу болохыг хэмж.", "Аль тохиргоонд λ<sub>max</sub> 50 мкм-ээс их (T < 58 K) болж байгааг дүгнэ."],
    params: [
      { k: "n", n: "Дэлгэсэн давхарга", u: "", min: 1, max: 5, step: 1, v: 5 },
      { k: "p", n: "Нарнаас хазайх өнцөг", u: "°", min: -30, max: 70, step: 1, v: 0 },
      { k: "th", n: "Дулааны камер", bool: true, v: false },
      { k: "rate", n: "Цагийн хурд", opts: [[5, "1 с = 5 хоног"], [1, "1 с = 1 хоног"], [20, "1 с = 20 хоног"]], v: 5 },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "warm", n: "Толийг 300 K-ээс эхлүүлэх", icon: "reset" }],
    chart: { x: "Хугацаа, хоног", y: "Толины температур, K", type: "line", series: [{ n: "T(t)", c: "#2563eb" }], lines: [{ y: 58, n: "λmax = 50 мкм", c: "#e11d48" }] },
    cols: ["Давхарга", "Хазайлт, °", "Хоног", "1-р давхарга, K", "Сүүлчийн давхарга, K", "Толь, K", "λmax, мкм"],
    reset() { Tm = 300; day = 0; lastP = -1; nrow = 0; Ns.clear(); orient(); look(); S.card(null); S.frame({ center: [0, 0.5, 2], w: 36, h: 25, dir: [0.5, 0.42, 0.78] }, 0); },
    onParam(k) { if (k === "p") { orient(); if (leak() > 0) { X.step(3); X.note("Анхаар: нарны гэрэл хаалтын ирмэгээр давж оптикт тусаж байна!"); } } if (k === "n" || k === "th") { look(); if (k === "th") X.step(0); } },
    onAction(k) {
      if (k === "warm") { Tm = 300; day = 0; lastP = -1; X.plotClear(); return; }
      const n = N(), lam = 2898 / Tm; X.row([n, pit(), +day.toFixed(0), Math.round(T1()), +Tk(n).toFixed(1), +Tm.toFixed(1), +lam.toFixed(1)]); nrow++; Ns.add(n); X.step(1); if (Ns.size >= 2) X.step(2); if (Tm < 58) X.step(4);
      if (nrow >= 4 && Ns.size >= 2) X.result("Таван давхаргын ард толь <b>~43 K (−230 °C)</b> хүртэл хөрнө; 3 давхаргатай бол ~103 K, 1 давхаргатай бол ~337 K-т тогтоно. Давхарга бүр температурыг ~1.8 дахин, дулааны урсгалыг ~10 дахин бууруулна. Вины хуулиар 43 K-ийн толины цацрагийн оргил 67 мкм — дурангийн ажиглах 0.6–28 мкм-ийн мужаас хол, тиймээс анхны галактикуудын бүдэг гэрлийг бүртгэж чадна. Хөрөлт T⁴-ээр удааширдаг тул ~100 хоног үргэлжилдэг; харин нарны гэрэл оптикт шууд тусвал толь хэдхэн цагт халж ажиглалт зогсоно.");
    },
    tick(dt) {
      let rem = dt * (+X.p.rate || 5); const te = Teq(), t4 = te * te * te * te;
      while (rem > 1e-9) { const d = Math.min(rem, 0.2); rem -= d; day += d; const tn = Tm - (Tm * Tm * Tm * Tm - t4) / (TAU_C * (Tm * Tm * Tm + 216000)) * d; Tm = (Tm - te) * (tn - te) < 0 ? te : tn; }
      const pi = Math.floor(day / 2); if (pi !== lastP) { lastP = pi; X.plot(0, +day.toFixed(1), +Tm.toFixed(1)); }
      lastL += dt; if (lastL > 0.25) { lastL = 0; mL1.set("1-р давхарга: " + Math.round(T1()) + " K"); mM.set("Толь: " + Tm.toFixed(0) + " K (" + (Tm - 273.15).toFixed(0) + " °C)"); if (X.p.th) look(); }
    },
    read() { const n = N(); return [["Толины температур", Tm.toFixed(1), "K"], ["Тогтох температур", Teq().toFixed(1), "K"], ["Нар талын давхарга", Math.round(T1()), "K"], ["Хүйтэн талын давхарга (" + n + ")", Tk(n).toFixed(1), "K"], ["Толины цацрагийн оргил λmax", (2898 / Tm).toFixed(1), "мкм"], ["Нарны гэрэл оптикт", leak() > 0 ? "тусаж байна" : "тусахгүй", ""]]; },
    busy: () => false,
    snap: () => ({ Tm, day }), load(s) { if (Number.isFinite(s.Tm) && Number.isFinite(s.day)) { Tm = clamp(s.Tm, 20, 420); day = Math.max(0, s.day); } },
  };
} };

/* ======================= m05 — Сансрын нислэгийн симулятор (станцтай гар удирдлагаар залгах) =======================
   «Крю Драгон» (SpaceX): Ø 4 м, урт 8.1 м, ~12.5 т; 16 «Драко» хөдөлгүүр × 400 Н, Isp ≈ 300 с. Залгах стандарт IDSS (rev. E): ойртох хурд 0.05–0.10 м/с,
   хөндлөн зөрүү ≤ 0.10 м. ОУСС: 415 км, тойрох үе 92.6 мин → n = 2π/T = 1.131×10⁻³ рад/с. Харьцангуй хөдөлгөөн — Клохесси–Уилтширийн тэгшитгэл. */
function buildDragon(S) {
  const T = S.T, h = S.hw, g = new T.Group(), w = h.M.white;
  put(g, h.lathe([[0.62, 0], [1.0, 0.06], [1.42, 0.55], [1.86, 2.9]], w), 0, 0, 0); put(g, h.cyl(0.62, 0.14, h.M.steel, { seg: 28 }), 0, -0.14, 0); put(g, h.cyl(0.42, 0.04, h.M.dark, { seg: 24 }), 0, -0.15, 0);
  for (let k = 0; k < 3; k++) put(g, h.box(0.16, 0.2, 0.05, h.M.alu), Math.cos(k * TAU / 3) * 0.5, -0.3, Math.sin(k * TAU / 3) * 0.5, 0, -k * TAU / 3 + Math.PI / 2, 0);
  const cap = put(g, h.lathe([[0, 0.55], [0.5, 0.45], [0.85, 0.2], [1.0, 0]], w), 1.55, 0.1, 0, 0, 0, -1.9); cap.userData.noShadow = true;
  put(g, h.cyl(1.88, 0.12, h.M.dark, { seg: 40 }), 0, 2.9, 0);
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.78, c = Math.cos(a), s = Math.sin(a); const b = put(g, h.ball(0.42, w), c * 1.52, 2.05, s * 1.52); b.scale.set(0.7, 1.6, 1); b.rotation.y = -a; put(g, h.box(0.3, 0.42, 0.12, h.M.dark), c * 1.78, 1.6, s * 1.78, 0, -a + Math.PI / 2, 0.0); put(g, h.nozzle(0.03, 0.07, 0.12), c * 1.45, 0.9, s * 1.45); put(g, h.cyl(0.16, 0.03, h.M.dark, { seg: 16 }), c * 1.18 * Math.cos(0.5) - s * 1.18 * Math.sin(0.5), 1.0, s * 1.18 * Math.cos(0.5) + c * 1.18 * Math.sin(0.5), 0, 0, 0); }
  put(g, h.cyl(1.84, 3.6, w, { seg: 40 }), 0, 3.02, 0); const pg = new T.CylinderGeometry(1.86, 1.86, 3.4, 24, 1, true, 0, Math.PI); pg.translate(0, 4.82, 0); const pm = h.M.panel.clone(); pm.side = T.DoubleSide; g.add(new T.Mesh(pg, pm));
  for (let k = 0; k < 4; k++) put(g, h.box(0.06, 1.5, 0.7, w), Math.cos(k * TAU / 4) * 2.1, 5.1, Math.sin(k * TAU / 4) * 2.1, 0, -k * TAU / 4, 0); put(g, h.cyl(1.7, 0.05, h.M.dark, { seg: 32 }), 0, 6.6, 0);
  return g;
}
MODES.m05 = { title: "Сансрын нислэгийн симулятор", scene: { unit: 1, hardware: true, sky: { mw: 0.6 }, fly: { max: 60 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, MASS = 12500, ISP = 300, NN = TAU / (92.6 * 60), PZ = 15.9, VMAX = 0.10, YMAX = 0.10;
  const earth = S.planet("earth", { r: 6371, pos: [0, -6371 - 415, 0], nav: false, label: false, pole: [1, 0.25, 0] }); hwSun(S);
  const iss = buildISS(S); kill(iss.dr); R.add(iss.g); put(R, h.cyl(0.8, 0.5, h.M.dark, { seg: 28 }), 0, 0, PZ - 0.5, Math.PI / 2, 0, 0); put(R, h.cyl(0.64, 0.1, h.M.steel, { seg: 28 }), 0, 0, PZ - 0.1, Math.PI / 2, 0, 0);
  const dg = new T.Group(); R.add(dg); const craft = buildDragon(S); craft.rotation.x = Math.PI / 2; dg.add(craft);
  const pl = {}; for (const [k, y, z, rx] of [["f", 0, 5.2, -Math.PI / 2], ["b", 0, 0.6, Math.PI / 2], ["u", -1.7, 2.2, 0], ["d", 1.7, 2.2, Math.PI]]) { pl[k] = []; for (const sx of [1, -1]) { const f = h.flame(0.09, 1.3, { color: "#cfe3ff", core: "#ffffff" }); f.position.set(k === "u" || k === "d" ? sx * 0.9 : sx * 1.75, y, z); f.rotation.x = rx; f.set(0); dg.add(f); pl[k].push(f); } }
  flag(S.line([[0, 0, PZ], [0, 0, PZ + 160]], { color: "#4ade80", opacity: 0.5, parent: R })); for (const d of [10, 20, 40, 80]) flag(S.circle(d < 30 ? 1 : 2, { normal: [0, 0, 1], center: [0, 0, PZ + d], color: "#4ade80", opacity: 0.6, parent: R, n: 48 }));
  const cp = new T.Vector3(), pm = new T.Vector3(0, 1.6, PZ - 0.3), th = { f: false, b: false, u: false, d: false }, burn = { t: 0, dv: 0, on: false };
  let y = 0, z = 40, vy = 0, vz = 0, tS = 0, fuel = 0, st = 0, lastZ = -1, nrow = 0, cardS = "", lastC = 0, tries = 0, okN = 0;
  const acc = () => (+X.p.F || 800) / MASS;
  S.mark(() => pm, "Залгах боомт", { color: "#7dd3fc" }); S.target({ k: "dr", n: "Драгон хөлөг", pos: cp, r: 4.5 }); S.target({ k: "port", n: "Залгах боомт", pos: pm, r: 3 });
  S.clock.text = () => "Нислэгийн хугацаа: " + fmt.time(tS) + "<small>" + (st === 1 ? "залгагдсан" : "1 с = " + X.p.rate + " с") + "</small>";
  const start = () => { y = +X.p.y0 || 0; z = +X.p.d0 || 40; vy = vz = 0; tS = fuel = 0; st = 0; lastZ = -1; burn.t = burn.dv = 0; X.plotClear(); };
  function card() { const cv = -vz * 100, ok = Math.abs(y) <= YMAX, px = clamp(y / 3, -1, 1) * 46, s = "<h5>Залгах самбар</h5><svg width=\"120\" height=\"120\" viewBox=\"-60 -60 120 120\"><rect x=\"-60\" y=\"-60\" width=\"120\" height=\"120\" fill=\"#0b1220\" rx=\"8\"/><circle r=\"46\" fill=\"none\" stroke=\"#334155\"/><circle r=\"23\" fill=\"none\" stroke=\"#334155\"/><line x1=\"-52\" x2=\"52\" stroke=\"#475569\"/><line y1=\"-52\" y2=\"52\" stroke=\"#475569\"/><circle r=\"5\" fill=\"none\" stroke=\"#4ade80\" stroke-width=\"2\"/><circle cx=\"0\" cy=\"" + (-px).toFixed(0) + "\" r=\"6\" fill=\"" + (ok ? "#4ade80" : "#facc15") + "\"/></svg><table>" + row2("Зай", z.toFixed(1) + " м") + row2("Ойртох хурд", cv.toFixed(1) + " см/с") + row2("Босоо зөрүү", (y * 100).toFixed(0) + " см") + "</table>"; if (s !== cardS) { cardS = s; S.card(s); } }
  function rowOf(txt) { X.row([+tS.toFixed(0), +Math.max(0, z).toFixed(2), +(-vz * 100).toFixed(1), +(y * 100).toFixed(0), +fuel.toFixed(2), txt]); nrow++; }
  function contact() { const cv = -vz; tries++;
    if (Math.abs(y) <= YMAX && cv <= VMAX + 1e-9 && Math.abs(vy) <= 0.04) { z = 0; rowOf("залгагдлаа"); y = 0; vy = vz = 0; st = 1; okN++; X.step(4);
      X.result("Амжилттай залгалаа: ойртох хурд <b>" + (cv * 100).toFixed(1) + " см/с</b>, зөрүү хязгаарт, түлш <b>" + fuel.toFixed(2) + " кг</b>, хугацаа " + fmt.time(tS) + ". Түлхэлт бүр хурдыг Δv = F·τ / m хэмжээгээр өөрчилнө: 12.5 т хөлгийг 800 Н хүч 1 с-д ердөө 6.4 см/с-ээр хурдасгана, зогсооход мөн тийм түлхэлт хэрэгтэй. Тойрог замд урагш түлхэхэд хөлөг <b>дээш</b>, тоормослоход <b>доош</b> хазайдаг (Кориолисын гишүүн 2n·v) тул нисгэгч байнга засвар хийдэг. Иймээс станцад 10 см/с-ээс удаан — хүний алхахаас 10 дахин удаан хурдаар ойртдог."); }
    else { rowOf(Math.abs(y) > YMAX ? "зөрсөн (" + (y * 100).toFixed(0) + " см)" : cv > VMAX ? "хэт хурдан цохилт" : "хажуу тийш гулссан"); X.note(Math.abs(y) > YMAX ? "Боомтын голоос " + (Math.abs(y) * 100).toFixed(0) + " см зөрсөн — түгжээ барьсангүй, хөлөг ойж буцлаа." : cv > VMAX ? "Хэт хурдан (" + (cv * 100).toFixed(0) + " см/с > 10 см/с) — хөлөг цохиж ойлоо. Бодит нислэгт энэ нь осол!" : "Хөндлөн хурд их байна — хөлөг ойж буцлаа."); z = 0.02; vz = Math.min(0.25, Math.max(0.03, cv * 0.4)); vy *= 0.3; } }
  function step(d) {
    const a = acc(); let ay = 0, az = 0; if (th.f) az -= a; if (th.b) az += a; if (th.u) ay += a; if (th.d) ay -= a; const nb = (th.f ? 1 : 0) + (th.b ? 1 : 0) + (th.u ? 1 : 0) + (th.d ? 1 : 0);
    if (nb) { fuel += nb * (+X.p.F || 800) / (ISP * G0) * d; burn.t += d; burn.dv += a * d * nb; }
    if (X.p.cw) { ay += 3 * NN * NN * y + 2 * NN * vz; az += -2 * NN * vy; }
    vy += ay * d; vz += az * d; y += vy * d; z += vz * d; tS += d; if (z <= 0 && vz < 0) contact(); if (z > 400) { z = 400; vz = Math.min(vz, 0); }
  }
  return {
    goal: "«Драгон» хөлгийг ОУСС-ын урд боомтод <b>гар удирдлагаар залгана</b>. Хөдөлгүүрийн богино түлхэлтээр хурдаа өөрчилж <b>Δv = F·τ / m</b>-ийг хэмжин, ойртох хурдыг 10 см/с-ээс, зөрүүг 10 см-ээс бага байлгаж, тойрог замд хөлөг шулуунаар явдаггүйг ажиглана.",
    kit: ["«Драгон» хөлөг (12.5 т), чиглэл бүрд хос «Драко» хөдөлгүүр", "ОУСС-ын 1:1 загвар, «Гармони»-гийн урд боомт", "Залгах самбар: зай, ойртох хурд, босоо зөрүү (шар цэг — боомтын голоос хазайлт)", "Ойртох тэнхлэг (ногоон шугам), 10 / 20 / 40 / 80 м-ийн цагираг"],
    theory: "Сансарт тоормосны үрэлт байхгүй: түлхэлт өгсний дараа хөлөг <b>тогтмол хурдаар</b> хөвнө (Ньютоны 1-р хууль). τ хугацааны түлхэлт хурдыг <b>Δv = F·τ / m</b>-ээр өөрчилнө; зогсохын тулд эсрэг чиглэлд ижил түлхэлт хэрэгтэй.<br>Түлшний зарцуулалт: Δm = F·τ / (I<sub>sp</sub>·g₀) — 800 Н-ийн хөдөлгүүр секундэд 0.27 кг.<br>Хөлөг, станц хоёулаа Дэлхийг тойрч буй тул харьцангуй хөдөлгөөн шулуун биш (Клохесси–Уилтшир): ÿ = 3n²·y + 2n·ż, z̈ = −2n·ẏ, n = 2π / T = 1.13×10⁻³ рад/с. Урагш түлхэхэд хөлөг намхан, хурдан тойрог замд шилжиж станцаас <b>дээш, урагш</b> зөрнө.<br>Залгах нөхцөл (IDSS стандарт): ойртох хурд ≤ 10 см/с, хөндлөн зөрүү ≤ 10 см.",
    safety: "Зөвхөн хоёр тэнхлэгийг (ойртох ба босоо) удирдана; хөлгийн эргэлт, хажуугийн зөрүүг автомат систем барьж байгаа гэж үзсэн. Хөдөлгүүрийн утаа станцад үзүүлэх нөлөөг тооцоогүй. Дэлхий 1:1000 масштабаар ойртуулсан.",
    steps: ["«Урагш» товчийг 1–2 с дарж тавь: хөлөг тогтмол хурдаар хөвөхийг, «Сүүлийн түлхэлт»-ийн Δv-г ажигла.", "«Дээш» / «Доош» товчоор шар цэгийг самбарын голд авчир.", "Ойртох замдаа «Хэмжилтийг бүртгэх» товчоор зай, хурдаа 3-аас доошгүй удаа бич.", "10 м-ээс дотогш «Тоормос»-оор хурдаа 10 см/с-ээс бага болго.", "Боомтод зөөлөн хүрч залга. Бүтэлгүйтвэл «Эхлэл рүү буцах» дарж дахин оролд."],
    params: [
      { k: "d0", n: "Эхлэх зай", u: "м", min: 20, max: 150, step: 5, v: 40 },
      { k: "y0", n: "Эхний босоо зөрүү", u: "м", min: -5, max: 5, step: 0.5, v: 2 },
      { k: "F", n: "Түлхэлтийн хүч", opts: [[800, "800 Н (2 хөдөлгүүр)"], [400, "400 Н (нарийн)"], [1600, "1 600 Н (4 хөдөлгүүр)"]], v: 800 },
      { k: "cw", n: "Тойрог замын механик", bool: true, v: true },
      { k: "rate", n: "Цагийн хурд", opts: [[3, "3×"], [1, "1× (бодит)"], [10, "10×"]], v: 3 },
    ],
    actions: [{ k: "f", n: "Урагш", hold: true, icon: "arrow" }, { k: "b", n: "Тоормос", hold: true, icon: "stop" }, { k: "u", n: "Дээш", hold: true, icon: "arrow" }, { k: "d", n: "Доош", hold: true, icon: "drop" }, { k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "rs", n: "Эхлэл рүү буцах", icon: "reset" }],
    chart: { x: "Боомт хүртэлх зай, м", y: "Ойртох хурд, см/с", type: "line", series: [{ n: "Ойртолтын зураглал", c: "#2563eb" }], lines: [{ y: 10, n: "хязгаар 10 см/с", c: "#e11d48" }] },
    cols: ["t, с", "Зай, м", "Хурд, см/с", "Зөрүү, см", "Түлш, кг", "Төлөв"],
    reset() { start(); nrow = tries = okN = 0; cardS = ""; th.f = th.b = th.u = th.d = false; S.frame({ center: [0, 1, 40], w: 62, h: 30, dir: [0.85, 0.3, 0.42] }, 0); },
    onParam(k) { if (k === "d0" || k === "y0") { if (st === 1 || tS < 1 || Math.abs(vz) + Math.abs(vy) < 1e-4) start(); } },
    onAction(k, on) {
      if (k in th) { if (st === 1) { if (on) X.note("Хөлөг залгагдсан. «Эхлэл рүү буцах» дарж дахин эхэл."); return; } const was = th.f || th.b || th.u || th.d; th[k] = !!on; if (on && !was) { burn.t = 0; burn.dv = 0; } if (on) X.step(k === "f" ? 0 : k === "b" ? 3 : 1); return; }
      if (k === "rs") { start(); return; }
      if (k === "rec") { rowOf(st === 1 ? "залгагдсан" : -vz > 0.002 ? "ойртож байна" : vz > 0.002 ? "холдож байна" : "зогсож байна"); X.step(2); }
    },
    tick(dt) {
      if (st === 0) { let rem = dt * (+X.p.rate || 3); while (rem > 1e-9 && st === 0) { const d = Math.min(rem, 0.02); rem -= d; step(d); }
        const zi = Math.round(z * 2); if (zi !== lastZ && z < 200) { lastZ = zi; X.plot(0, +z.toFixed(1), +(-vz * 100).toFixed(1)); } }
      dg.position.set(0, y, PZ + Math.max(0, z)); cp.set(0, y, PZ + z + 3); for (const k in pl) for (const f of pl[k]) f.set(th[k] && st === 0 ? 1 : 0);
      lastC += dt; if (lastC > 0.15) { lastC = 0; card(); } earth.spin(S.t * 0.02);
    },
    read() { return [["Зай", Math.max(0, z).toFixed(2), "м"], ["Ойртох хурд", (-vz * 100).toFixed(1), "см/с"], ["Босоо зөрүү / хурд", (y * 100).toFixed(0) + " см / " + (vy * 100).toFixed(1), "см/с"], ["Сүүлийн түлхэлт τ → Δv", burn.t.toFixed(1) + " с → " + (burn.dv * 100).toFixed(1), "см/с"], ["Зарцуулсан түлш", fuel.toFixed(2), "кг"], ["Оролдлого / амжилт", tries + " / " + okN, ""]]; },
    busy: () => st === 0 && (Math.abs(vz) > 1e-3 || th.f || th.b || th.u || th.d),
    snap: () => ({ y, z, vy, vz, tS, fuel, st }), load(s) { if ([s.y, s.z, s.vy, s.vz, s.tS, s.fuel].every(Number.isFinite)) { y = clamp(s.y, -50, 50); z = clamp(s.z, 0, 400); vy = clamp(s.vy, -5, 5); vz = clamp(s.vz, -5, 5); tS = s.tS; fuel = s.fuel; st = s.st === 1 ? 1 : 0; } },
    dispose() { th.f = th.b = th.u = th.d = false; },
  };
} };

/* ======================= m06 — Сансрын хөлгийн буултын физик =======================
   «Союз»-ын буух аппарат: 2 900 кг, үндсэн шүхэр 1 000 м² → ~7 м/с; газраас 0.75 м-т зөөлөн буултын 6 хөдөлгүүр асаж 1.5–2 м/с болгоно (РКК «Энергия»).
   «Феникс» (NASA, 2008): буух масс ~600 кг (шүхэр дээрх үе шат), шүхэр Ø 11.8 м (109 м²), Ангарагийн агаарын нягт ~0.020 кг/м³, g = 3.71 м/с²; 12 импульсийн хөдөлгүүрээр буусан.
   Сарны буух аппарат («Чанъэ-3» төрөл): ~1 200 кг, g = 1.62 м/с², агаар мандалгүй. C_d (шүхэр) = 0.8. */
function buildCapsule(S) {
  const T = S.T, h = S.hw, g = new T.Group(), sc = h.paint("#77716a", 0.85);
  put(g, h.lathe([[1.02, 0], [1.1, 0.22], [1.0, 1.1], [0.68, 1.85], [0.5, 2.05], [0, 2.1]], sc), 0, 0.12, 0); put(g, h.cyl(1.0, 0.12, h.M.dark, { seg: 36 }), 0, 0, 0);
  for (let k = 0; k < 6; k++) put(g, h.nozzle(0.035, 0.09, 0.1), Math.cos(k * TAU / 6) * 0.7, 0.02, Math.sin(k * TAU / 6) * 0.7);
  for (const a of [0.6, 2.6]) { const w = put(g, h.cyl(0.14, 0.05, h.M.glass, { seg: 16 }), Math.cos(a) * 0.98, 1.15, Math.sin(a) * 0.98, 0, -a, -Math.PI / 2 + 0.12); w.userData.noShadow = true; put(g, h.cyl(0.17, 0.03, h.M.steel, { seg: 16 }), Math.cos(a) * 0.97, 1.15, Math.sin(a) * 0.97, 0, -a, -Math.PI / 2 + 0.12); }
  put(g, h.cyl(0.33, 0.05, h.M.steel, { seg: 20 }), 0, 2.2, 0); put(g, h.box(0.1, 0.5, 0.1, h.M.dark), 0.75, 1.5, -0.3, 0, 0, -0.35); put(g, h.cyl(0.008, 1.1, h.M.steel, { seg: 6 }), -0.4, 2.0, 0.3, 0.3, 0, 0.5); put(g, h.cyl(0.008, 1.1, h.M.steel, { seg: 6 }), 0.3, 2.0, -0.4, -0.4, 0, -0.4);
  put(g, h.box(0.5, 0.36, 0.06, h.M.dark), -0.55, 1.75, -0.48, 0.35, 0.85, 0); put(g, h.cyl(0.07, 0.07, h.M.gold, { seg: 12 }), 0.3, 2.2, 0.2);
  return g;
}
function buildLegLander(S) {
  const T = S.T, h = S.hw, g = new T.Group();
  put(g, h.cyl(1.2, 0.75, h.M.foil, { seg: 8 }), 0, 0.85, 0); put(g, h.cyl(1.26, 0.06, h.M.alu, { seg: 8 }), 0, 1.6, 0); put(g, h.nozzle(0.14, 0.38, 0.5), 0, 0.85, 0);
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.78, c = Math.cos(a), s = Math.sin(a); g.add(strut(S, [c * 1.1, 1.5, s * 1.1], [c * 2.2, 0.1, s * 2.2], 0.05, h.M.steel)); g.add(strut(S, [c * 1.0, 0.9, s * 1.0], [c * 2.2, 0.1, s * 2.2], 0.035, h.M.steel)); put(g, h.cyl(0.3, 0.07, h.M.alu, { seg: 16 }), c * 2.2, 0, s * 2.2); put(g, h.ball(0.36, h.M.silver), Math.cos(a + 0.78) * 0.75, 1.25, Math.sin(a + 0.78) * 0.75); put(g, h.nozzle(0.03, 0.08, 0.16), Math.cos(a + 0.78) * 1.1, 0.85, Math.sin(a + 0.78) * 1.1); }
  for (const sx of [1, -1]) { put(g, h.panel(1.7, 1.7, { cols: 4, rows: 4 }), sx * 2.15, 1.66, 0, Math.PI / 2, 0, 0); put(g, h.cyl(0.03, 0.5, h.M.steel, { seg: 6 }), sx * 1.2, 1.64, 0, 0, 0, -sx * Math.PI / 2); }
  put(g, h.cyl(0.03, 0.9, h.M.steel, { seg: 8 }), 0.4, 1.66, 0.5); put(g, h.box(0.2, 0.14, 0.16, h.M.dark), 0.4, 2.56, 0.5); put(g, h.dish(0.32, 0.1, h.M.white), -0.5, 1.9, -0.4, 0.4, 0, 0.3); put(g, h.cyl(0.02, 0.26, h.M.steel, { seg: 6 }), -0.5, 1.66, -0.4); put(g, h.box(0.5, 0.25, 0.4, h.M.white), 0, 1.66, -0.7); put(g, h.cyl(0.012, 0.8, h.M.steel, { seg: 6 }), -0.7, 1.66, 0.6);
  return g;
}
MODES.m06 = { title: "Сансрын хөлгийн буултын физик", scene: { unit: 1, hardware: true, sky: { mw: 0.3 }, fly: { max: 60 }, far: 16000, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, H0 = 400, CD = 0.8, HS = 1 / 200, VT = 1.0;
  const BODY = { earth: { n: "Дэлхий", g: 9.81, rho: 1.2, m: 2900, cda: 3.8, vcap: 60, bud: 12, sky: { g1: "#a39462", g2: "#6f7a45", hor: "#b9d0ea", top: "#2f6cbb" }, rock: "#8b8168" },
    mars: { n: "Ангараг", g: 3.71, rho: 0.020, m: 600, cda: 8, vcap: 95, bud: 150, sky: { g1: "#a4572f", g2: "#7d4326", hor: "#d8b28c", top: "#b28c66", k: 2 }, rock: "#8a4b2e" },
    moon: { n: "Сар", g: 1.62, rho: 0, m: 1200, cda: 0, vcap: 40, bud: 120, sky: { g1: "#8b8a86", g2: "#6c6b68", hor: "#7c7b77", top: "#000000", k: 3, fog: 9000 }, rock: "#807e79" } };
  hwSun(S); const W = new T.Group(); R.add(W); let env = null, rocks = null, key = "";
  const ringM = basic(S, 0xffffff, 0.55), pad = flag(new T.Mesh(new T.RingGeometry(7.6, 8, 48), ringM)); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.03; pad.renderOrder = -340; W.add(pad);
  const dust = flag(new T.Mesh(new T.RingGeometry(0.75, 1, 40), basic(S, 0xd9c7a8, 0.5))); dust.rotation.x = -Math.PI / 2; dust.position.y = 0.06; dust.visible = false; W.add(dust);
  for (const [x, z, c] of [[16, -9, "#d14b3a"], [-19, 6, "#e8e4d8"]]) { const v = new T.Group(); put(v, h.box(2.2, 1.5, 5.2, h.paint(c, 0.6)), 0, 0.5, 0); put(v, h.box(2.0, 0.9, 1.6, h.M.dark), 0, 2.0, 1.4); for (const sx of [1, -1]) for (const zz of [-1.7, 1.7]) put(v, h.cyl(0.5, 0.4, h.M.dark, { seg: 14 }), sx * 1.3 + 0.2, 0.5, zz, 0, 0, Math.PI / 2); v.position.set(x, 0, z); v.rotation.y = x * 0.2; v.userData.veh = true; W.add(v); }
  const cap = buildCapsule(S), lnd = buildLegLander(S); R.add(cap, lnd);
  const cv = document.createElement("canvas"); cv.width = 64; cv.height = 4; { const c = cv.getContext("2d"); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#f4f1e8" : "#e8662c"; c.fillRect(i * 8, 0, 8, 4); } } const ctex = new T.CanvasTexture(cv); ctex.colorSpace = T.SRGBColorSpace; S.onDispose(() => ctex.dispose());
  const chute = new T.Group(); R.add(chute); const can = flag(new T.Mesh(new T.SphereGeometry(1, 32, 10, 0, TAU, 0, Math.PI / 2.3), new T.MeshStandardMaterial({ map: ctex, side: T.DoubleSide, roughness: 0.8, metalness: 0 }))); chute.add(can);
  const lpos = new Float32Array(16 * 6), lgeo = new T.BufferGeometry(); lgeo.setAttribute("position", new T.BufferAttribute(lpos, 3)); const lines = flag(new T.LineSegments(lgeo, new T.LineBasicMaterial({ color: 0xe8e4d8, transparent: true, opacity: 0.7 }))); lines.frustumCulled = false; chute.add(lines);
  const fl = h.flame(0.55, 5, { color: "#ffc27a", core: "#ffffff" }); fl.set(0); R.add(fl);
  let hh = H0, v = 0, tS = 0, run = 0, eng = false, dvU = 0, gmax = 0, vch = 0, vland = 0, lastP = -1, nrow = 0, dT = 0, tilt = 0; const seen = new Set();
  const bd = () => BODY[X.p.body] || BODY.earth, area = () => +X.p.S || 0, cdA = () => bd().cda + (bd().rho > 0 ? CD * area() : 0);
  const vterm = () => (bd().rho > 0 ? Math.sqrt(2 * bd().m * bd().g / (bd().rho * Math.max(0.5, cdA()))) : Infinity), v0 = () => Math.min(vterm(), bd().vcap);
  const ath = () => (+X.p.k || 0) * G0, autoRate = () => (eng ? 1.5 : clamp(hh / (Math.max(v, 1) * 1.5), 1.5, 15)), rate = () => +X.p.rate || autoRate();
  function world() { const b = bd(), k = X.p.body in BODY ? X.p.body : "earth"; if (k !== key) { key = k; if (env) { kill(env.g); kill(env.dome); } env = groundSky(S, { R: 6000, ...b.sky }); W.add(env.g); env.dome.visible = k !== "moon"; if (rocks) kill(rocks);
      rocks = flag(S.rocks({ n: S.lo ? 110 : 260, seed: 31, color: b.rock, parent: W, at: (i, rnd) => { const a = rnd() * TAU, d = 9 + rnd() * rnd() * 240, s = (0.15 + rnd() * rnd() * 2.2) * (k === "earth" ? 0.4 : 1); return { p: [Math.cos(a) * d, s * 0.2, Math.sin(a) * d], s: [s, s * 0.6, s] }; } }));
      W.traverse((o) => { if (o.userData.veh) o.visible = k === "earth"; }); cap.visible = k === "earth"; lnd.visible = k !== "earth"; }
    const r = Math.sqrt(Math.max(area(), 0.01) / Math.PI), top = k === "earth" ? 2.3 : 2.7, air = b.rho > 0, has = area() >= 1; chute.visible = has; if (!has) return;
    const cy = top + 0.85 * r + 1.5; can.scale.set(air ? r : r * 0.16, air ? r * 0.62 : r * 1.3, air ? r : r * 0.16); can.position.y = air ? cy - r * 0.62 * 0.2 : top + r * 0.5; const ry = air ? cy - r * 0.62 * 0.2 + r * 0.62 * Math.cos(Math.PI / 2.3) : top + r * 0.5, rr = (air ? r : r * 0.16) * Math.sin(Math.PI / 2.3);
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16; lpos.set([Math.cos(a) * rr, ry, Math.sin(a) * rr, 0, top, 0], i * 6); } lgeo.attributes.position.needsUpdate = true; }
  const top0 = () => { hh = H0; v = v0(); tS = 0; run = 0; eng = false; dvU = gmax = vch = vland = 0; lastP = -1; dT = 0; tilt = 0; dust.visible = false; };
  S.clock.text = () => "t = " + tS.toFixed(1) + " с<small>" + (run === 0 ? "буултад бэлэн" : run === 2 ? "газарт хүрсэн" : "цаг " + rate().toFixed(1) + "× хурдассан") + "</small>";
  S.target({ k: "cr", n: "Буух аппарат", pos: [0, 1.2, 0], r: 3 });
  function land() { run = 2; vland = v; hh = 0; eng = false; const b = bd(), ok = vland <= 2 ? "зөөлөн буулт" : vland <= 4 ? "хатуу буулт" : vland <= 8 ? "гэмтэлтэй" : "сүйрсэн"; tilt = vland > 8 ? 0.5 : vland > 4 ? 0.12 : 0; dT = 0.001; dust.visible = true;
    X.row([b.n, area(), +vch.toFixed(1), +X.p.hi, +(+X.p.k).toFixed(1), +vland.toFixed(2), +dvU.toFixed(1), +gmax.toFixed(2), ok]); nrow++; seen.add(key); X.step(1); if (vland <= 2) X.step(3); if (seen.size >= 2) X.step(4);
    if (nrow >= 3 && seen.size >= 2) X.result("Шүхэртэй уналтын тогтсон хурд <b>v = √(2·m·g / (ρ·C<sub>d</sub>·S))</b>: Дэлхийн өтгөн агаарт 1 000 м² шүхэр 2.9 т аппаратыг ~7.7 м/с болгоно, харин Ангарагийн 60 дахин сийрэг агаарт шүхэр дангаараа ~50 м/с-ээс доош оруулж чадахгүй, Саран дээр огт ажиллахгүй. Үлдсэн хурдыг <b>хөдөлгүүрээр</b> унтраана: асаах өндөр h = v² / (2·(a<sub>т</sub> − g)). Хэт эрт асаавал түлш дуусаж дахин унана, хэт оройтвол амжихгүй. Сүүлийн хэмжилт: " + b.n + ", буултын хурд <b>" + vland.toFixed(1) + " м/с</b> — " + ok + "."); }
  function step() {
    const b = bd(), drag = b.rho > 0 ? 0.5 * b.rho * cdA() * v * v / b.m : 0, want = hh <= (+X.p.hi || 0) && v > VT && dvU < b.bud && ath() > 0; if (want && !eng) vch = v; eng = want; if (hh > (+X.p.hi || 0)) vch = v;
    const a = b.g - drag * Math.sign(v) - (eng ? ath() : 0); if (eng) dvU += ath() * HS; gmax = Math.max(gmax, (drag + (eng ? ath() : 0)) / G0);
    v += a * HS; hh -= v * HS; tS += HS; if (hh <= 0) land();
  }
  return {
    goal: "Буух аппаратыг <b>Дэлхий, Ангараг, Сар</b> дээр буулгаж, шүхрийн талбай тогтсон хурдыг хэрхэн тодорхойлдгийг хэмжинэ. Тоормосны хөдөлгүүрийг ямар өндөрт асаавал <b>2 м/с-ээс бага хурдтай</b> зөөлөн буухыг туршилтаар олж, агаар мандал буултын аргыг хэрхэн өөрчилдгийг харьцуулна.",
    kit: ["Дэлхий: «Союз»-ын буух аппарат (2.9 т), 1 000 м² хүртэл шүхэр, зөөлөн буултын хөдөлгүүр", "Ангараг: хөлтэй буух аппарат (600 кг), шүхэр, импульсийн хөдөлгүүрүүд", "Сар: хөлтэй буух аппарат (1.2 т), тохируулгатай хөдөлгүүр", "Радио өндөр хэмжигч, хурд хэмжигч, хэт ачаалал хэмжигч"],
    theory: "Унаж буй биед хүндийн хүч m·g ба агаарын эсэргүүцэл ½·ρ·C<sub>d</sub>·S·v² үйлчилнэ. Хоёр хүч тэнцэхэд хурд тогтоно: <b>v<sub>т</sub> = √(2·m·g / (ρ·C<sub>d</sub>·S))</b>.<br>Агаарын нягт: Дэлхий 1.2 кг/м³, Ангараг 0.020 кг/м³ (60 дахин сийрэг), Сар 0. Чөлөөт уналтын хурдатгал: 9.81 / 3.71 / 1.62 м/с².<br>Хөдөлгүүр a<sub>т</sub> = F / m хурдатгал өгвөл цэвэр удаашрал a<sub>т</sub> − g. v хурдыг унтраахад шаардагдах өндөр: <b>h = v² / (2·(a<sub>т</sub> − g))</b>, зарцуулах Δv = a<sub>т</sub>·t ≈ v + g·t («таталцлын алдагдал»).<br>Хөдөлгүүр зорилтот хурд (1 м/с)-д хүрмэгц унтарч, хурд дахин өсвөл асна; түлшний нөөц (Δv) хязгаартай.",
    safety: "Зөвхөн босоо хөдөлгөөн; агаарын нягтыг 400 м-ийн дотор тогтмол гэж үзсэн. Шүхэр аль хэдийн дэлгэгдэж, хурд тогтсон үеэс эхэлнэ. Хөдөлгүүрийн түлхэлт тогтмол (асах / унтрах). Газарт хүрэх үеийн цохилтын хэт ачааллыг тооцоогүй. Хугацааг өндөрт автоматаар хурдасгасан.",
    steps: ["Дэлхий дээр шүхрээр «Буулгах» дарж тогтсон хурд, буултын хурдыг хэмж.", "Шүхрийн талбайг 2–3 янзаар өөрчилж v<sub>т</sub> ∝ 1 / √S болохыг шалга.", "Хөдөлгүүр асаах өндрийг тохируулж 2 м/с-ээс бага хурдтай буулга.", "Ангараг дээр ижил шүхрээр буулгаж үз; хөдөлгүүрийн түлхэлт, асаах өндрийг ол.", "Саран дээр шүхэргүйгээр, зөвхөн хөдөлгүүрээр зөөлөн буулга."],
    params: [
      { k: "body", n: "Гариг", opts: [["earth", "Дэлхий — «Союз» капсул"], ["mars", "Ангараг — буух аппарат"], ["moon", "Сар — буух аппарат"]], v: "earth" },
      { k: "S", n: "Шүхрийн талбай", u: "м²", min: 0, max: 1200, step: 10, v: 1000 },
      { k: "hi", n: "Хөдөлгүүр асаах өндөр", u: "м", min: 0, max: 400, step: 0.5, v: 1 },
      { k: "k", n: "Түлхэлт (F / m·g₀)", u: "g₀", min: 0, max: 5, step: 0.1, v: 2 },
      { k: "rate", n: "Цагийн хурд", opts: [[0, "Авто (өндөрт хурдан)"], [1, "1× (бодит)"], [4, "4×"]], v: 0 },
    ],
    actions: [{ k: "top", n: "Эхлэл рүү буцаах", icon: "reset" }, { k: "go", n: "Буулгах", pri: true, icon: "play" }],
    chart: { x: "Хугацаа, с", y: "Уналтын хурд, м/с", type: "line", series: [{ n: "v(t)", c: "#2563eb" }], lines: [{ y: 2, n: "зөөлөн буулт ≤ 2 м/с", c: "#16a34a" }] },
    cols: ["Гариг", "S, м²", "v асаахын өмнө, м/с", "h асаах, м", "F/mg₀", "v буулт, м/с", "Δv, м/с", "Хэт ачаалал, g", "Үнэлгээ"],
    reset() { key = ""; world(); top0(); nrow = 0; seen.clear(); S.card(null); S.frame({ center: [0, 9.5, 0], w: 36, h: 27, dir: [0.8, 0.08, 0.6] }, 0); },
    onParam(k) { if (k === "body" || k === "S") { world(); if (run !== 1) top0(); if (k === "S") X.step(2); } },
    onAction(k) { if (k === "top") { top0(); return; } if (run === 1) return; top0(); run = 1; X.plotClear(); X.step(0); },
    tick(dt) {
      if (run === 1) { let rem = dt; while (rem > 1e-9 && run === 1) { const sl = Math.min(rem, 0.02); rem -= sl; let n = Math.max(1, Math.round(sl * rate() / HS)); while (n-- > 0 && run === 1) step(); }
        const pi = Math.floor(tS * 2); if (pi !== lastP) { lastP = pi; X.plot(0, +tS.toFixed(1), +v.toFixed(2)); } if (run === 2) X.plot(0, +tS.toFixed(1), +v.toFixed(2)); }
      W.position.y = -hh; fl.set(eng ? 1 : 0); const c = key === "earth" ? cap : lnd; c.rotation.z += (tilt - c.rotation.z) * Math.min(1, dt * 6); chute.rotation.z = run === 2 ? Math.min(1.2, chute.rotation.z + dt * 0.5) : 0;
      if (dT > 0) { dT += dt; const s = 1 + dT * (6 + vland); dust.scale.setScalar(s * 1.6); dust.material.opacity = Math.max(0, 0.5 - dT * 0.35); if (dT > 1.6) { dT = 0; dust.visible = false; } }
    },
    read() { const b = bd(); return [["Өндөр", hh.toFixed(1), "м"], ["Уналтын хурд", v.toFixed(2), "м/с"], ["Тогтсон хурд (онол)", Number.isFinite(vterm()) ? vterm().toFixed(1) : "∞", "м/с"], ["Хөдөлгүүр", eng ? "асаалттай" : "унтраалттай", ""], ["Зарцуулсан Δv / нөөц", dvU.toFixed(1) + " / " + b.bud, "м/с"], ["Агаарын нягт ρ; g", b.rho + " кг/м³; " + b.g, "м/с²"]]; },
    busy: () => run === 1,
    snap: () => ({ run: run === 2 ? 2 : 0 }), load() {},
  };
} };

/* ======================= m07 — Сансрын орчны нөлөөлөл (Ван Аллений цацрагийн бүс) =======================
   Дотоод бүс (протон, L ≈ 1.2–2), гадаад бүс (электрон, L ≈ 3–7, оргил L ≈ 4.5), завсрын «цоорхой» L ≈ 2–3 (NASA Van Allen Probes, 2012–2019).
   Тунгийн загвар — AP8/AE8 загварын дарааллыг дуурайсан ойролцоо томьёо (4 мм хөнгөн цагааны ард: GEO ~10 крад/жил, гадаад бүсийн оргил ~40 крад/жил,
   дотоод бүсийн оргил ~18 крад/жил, ОУСС-ын өндөрт ~1 мГр/хоног). Соронзон орон — Дэлхийн эргэлтийн тэнхлэгтэй давхацсан төвийн диполь (L = r / cos²λ). */
function buildProbe(S) {
  const T = S.T, h = S.hw, g = new T.Group();
  put(g, h.cyl(0.9, 0.9, h.M.foil, { seg: 8 }), 0, -0.45, 0); put(g, h.cyl(0.93, 0.04, h.M.alu, { seg: 8 }), 0, 0.45, 0); put(g, h.cyl(0.93, 0.04, h.M.alu, { seg: 8 }), 0, -0.49, 0);
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4, c = Math.cos(a), s = Math.sin(a); put(g, h.panel(1.25, 1.25, { cols: 4, rows: 4 }), c * 1.55, 0.42, s * 1.55, Math.PI / 2, 0, 0); put(g, h.box(0.3, 0.3, 0.24, h.M.dark), Math.cos(a + 0.78) * 0.95, -0.2, Math.sin(a + 0.78) * 0.95, 0, -a - 0.78, 0); put(g, h.nozzle(0.02, 0.05, 0.1), Math.cos(a + 0.4) * 0.8, -0.49, Math.sin(a + 0.4) * 0.8);
    g.add(strut(S, [c * 2.17, 0.42, s * 2.17], [c * 5.2, 0.42, s * 5.2], k % 2 ? 0.012 : 0.03, h.M.steel)); if (k % 2 === 0) put(g, h.box(0.16, 0.16, 0.16, h.M.dark), c * 5.2, 0.34, s * 5.2); }
  put(g, h.cyl(0.03, 2.4, h.M.steel, { seg: 8 }), 0, 0.45, 0); put(g, h.cyl(0.03, 2.4, h.M.steel, { seg: 8 }), 0, -2.85, 0); put(g, h.ball(0.09, h.M.gold), 0, 2.85, 0); put(g, h.ball(0.09, h.M.gold), 0, -2.85, 0);
  put(g, h.dish(0.42, 0.14, h.M.white), 0.35, 0.5, 0.3); put(g, h.cyl(0.06, 0.2, h.M.dark, { seg: 12 }), -0.4, 0.47, -0.3, 0.4, 0, 0.3); put(g, h.box(0.26, 0.12, 0.2, h.M.gold), -0.3, 0.47, 0.4);
  return g;
}
MODES.m07 = { title: "Сансрын орчны нөлөөлөл", scene: { unit: 1e6, sky: { mw: 0.55 }, ambient: 0.03, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, MUk = 398600.4418, Rk = 6371, RU = 6.371;
  const ORB = { gto: [250, 35786, 7, "Шилжилтийн зууван (GTO)"], iss: [415, 415, 51.6, "ОУСС-ын тойрог зам"], leo: [800, 800, 98, "Туйлын, 800 км"], gps: [20200, 20200, 55, "GPS (дунд тойрог зам)"], geo: [35786, 35786, 0, "Геостационар"], vap: [600, 30600, 10, "«Ван Аллен» зондын зам"] };
  S.star({ k: "sun", n: "Нар", r: 695.7, pos: [120000, 45000, 78000], temp: 5772 });
  const earth = S.planet("earth", { r: RU, pos: [0, 0, 0], pole: [0, 1, 0] });
  const sb = S.body({ k: "sat", n: "Хэмжигч дагуул", r: 0.25, proc: "flat", colors: ["#d9c27a"], flat: true, parent: earth, prio: 3 }), model = spaceMat(buildProbe(S)); model.scale.setScalar(0.9); sb.g.add(model);
  S.dipole({ r: RU, L: [1.5, 2.5, 4.6, 6.6], lon: 8, color: "#6fd0ff", opacity: 0.22 });
  // бүсийн бөөмсийн үүл
  const mk = (n, Lf, col) => { const rnd = SP.rng(n + 7), pos = new Float32Array(n * 3), cc = new Float32Array(n * 3), c = new T.Color(col); for (let i = 0; i < n; i++) { const Lv = Lf(rnd), lm = Math.min(0.75, Math.acos(Math.sqrt(Math.min(1, 1.08 / Lv)))), la = (rnd() - 0.5) * 2 * lm * Math.sqrt(rnd()), ph = rnd() * TAU, r = Lv * Math.cos(la) ** 2 * RU, k = 0.5 + 0.5 * rnd(); pos[i * 3] = r * Math.cos(la) * Math.cos(ph); pos[i * 3 + 1] = r * Math.sin(la); pos[i * 3 + 2] = r * Math.cos(la) * Math.sin(ph); cc[i * 3] = c.r * k; cc[i * 3 + 1] = c.g * k; cc[i * 3 + 2] = c.b * k; } return S.points(pos, cc, 0.3, { gain: 0.75, clamp: [1.3, 5] }); };
  const inner = mk(S.lo ? 1500 : 5000, (r) => 1.2 + Math.abs(SP.gauss(r)) * 0.32 + r() * 0.25, "#ff9a3d"), outer = mk(S.lo ? 4000 : 14000, (r) => clamp(4.6 + SP.gauss(r) * 1.1, 3.0, 7.5), "#7f9dff");
  const lcut = (r, w) => { const k = clamp((r - 1.03) / w, 0, 1); return k * k; };
  const dose = (r, lat, x) => { const cl = Math.cos(lat), Lv = r / Math.max(0.02, cl * cl), c4 = cl * cl * cl * cl, dp = (Lv - 1.5) / 0.28, de = (Lv - 4.6) / (Lv < 4.6 ? 0.8 : 1.6);
    return 600 * Math.exp(-dp * dp) * Math.exp(-x / 22) * lcut(r, 0.3) * c4 * cl * cl + 30000 * Math.exp(-de * de) * (0.97 * Math.exp(-x / 0.9) + 0.03 * Math.exp(-x / 25)) * c4 * clamp((r - 1) / 0.3, 0, 1) + 0.25 * clamp(Lv / 4, 0.2, 1); };
  let a = Rk + 18000, e = 0.7, inc = 0, M = 0, E = 0, Mtot = 0, tD = 0, Dacc = 0, peak = 0, rNow = 1, latNow = 0, rateNow = 0, lastP = -1, nrow = 0, lastL = 0; const done = new Set(), v1 = new T.Vector3(), v5 = new T.Vector3();
  const posE = (EE, out) => { const xp = a * (Math.cos(EE) - e) / 1e3, yp = a * Math.sqrt(1 - e * e) * Math.sin(EE) / 1e3; return out.set(xp, yp * Math.sin(inc), -yp * Math.cos(inc)); };
  const per = () => TAU * Math.sqrt(a * a * a / MUk), shield = () => +X.p.x || 4;
  const orb = S.orbit({ at: (u) => posE(u * TAU, v5), anchor: () => E / TAU, color: "#fde68a", opacity: 0.85, trail: 0.6, n: 256 });
  const mS = S.mark(() => sb.pos, "", { color: "#fde68a" });
  function setOrb() { const o = ORB[X.p.orb] || ORB.gto; a = Rk + (o[0] + o[1]) / 2; e = (o[1] - o[0]) / (2 * a); inc = o[2] * D2R; M = E = 0; zero(); orb.update(true); place(); }
  /* Тойрог зам/хамгаалалт солиход өмнөх заалтууд саарал цуваанд үлдэнэ (r-ийн 0.02 R⊕ алхмаар сийрэгжүүлсэн) — хүснэгттэй адил хуримтлагдана. */
  let cur = [], old = [];
  function zero() { Mtot = tD = Dacc = peak = 0; lastP = -1; cur = []; X.plotSet(0, []); }
  function park() { const seen = new Set(); for (const p of cur) { const q = Math.round(p[0] * 50); if (!seen.has(q)) { seen.add(q); old.push(p); } } old = old.slice(-600); X.plotSet(1, old); }
  function place() { posE(E, v1); sb.pos.copy(v1); rNow = v1.length() / RU; latNow = Math.asin(clamp(v1.y / (rNow * RU), -1, 1)); rateNow = dose(rNow, latNow, shield()); }
  S.clock.text = () => "Хэмжсэн хугацаа: " + fmt.time(tD * 86400) + "<small>" + (Mtot / TAU).toFixed(2) + " тойрог · нэг тойрог " + fmt.time(per()) + "</small>";
  return {
    goal: "Хэмжигч дагуулыг янз бүрийн тойрог замаар явуулж, Дэлхийн соронзон оронд баригдсан цэнэгт бөөмсийн <b>цацрагийн бүсүүдийг</b> тунгийн хэмжүүрээр «тэмтэрнэ». Тойрог зам, <b>хамгаалалтын зузаан</b> жилийн тунд хэрхэн нөлөөлөхийг хэмжиж, хүн болон электроникт аль зам аюултайг тогтооно.",
    kit: ["Хэмжигч дагуул (хэмжээг ~1000 дахин томруулж харуулсан), хөнгөн цагаан хамгаалалтын ард байрлах тунгийн хэмжүүр", "Дотоод бүс (улбар шар — протон), гадаад бүс (цэнхэр — электрон), соронзон орны хүчний шугам (L = 1.5; 2.5; 4.6; 6.6)", "6 төрлийн тойрог зам", "Тунгийн чадал – зайн график (логарифм тэнхлэг)"],
    theory: "Дэлхийн соронзон орон Нарны салхи, сансрын туяаны цэнэгт бөөмсийг барьж, хоёр «гурилан боов» хэлбэрийн бүс үүсгэнэ: <b>дотоод</b> (1 000–6 000 км, өндөр энергийн протон), <b>гадаад</b> (13 000–40 000 км, электрон). Бөөмс хүчний шугамыг ороон туйл хооронд хэлбэлзэнэ; шугамыг экватор дээрх зайгаар нь дугаарлана: <b>L = r / cos²λ</b>.<br>Шингэсэн тунг Грей (1 Гр = 1 Ж/кг)-ээр хэмжинэ. Электроник ихэвчлэн ~100 Гр хүртэл тэснэ; хүний жилийн зөвшөөрөгдөх тун (сансрын нисэгч) ~0.5 Зв.<br>Хамгаалалт электроныг сайн зогсооно (эхний 1–2 мм тунг хэд дахин бууруулна), харин протон, тоормосны рентген туяаг муу сулруулна — зузааныг нэмэх тусам ашиг багасна.<br>Бүсээс гадна галактикийн сансрын туяа (~0.25 мГр/хоног) үлдэнэ; түүнийг хамгаалалтаар бараг зогсоож болдоггүй.",
    safety: "Тунгийн загвар ойролцоо (бодит AP8/AE8 загвараас хэд дахин зөрж болно); Нарны идэвх, соронзон шуурга, Өмнөд Атлантын гажгийг (диполийн төвийн шилжилт, тэнхлэгийн 11° хазайлт) оруулаагүй. Дагуулын хэмжээг томруулсан. Тойрог замын перигейн чиглэл тогтмол.",
    steps: ["Шилжилтийн зууван замаар (GTO) дагуул хоёр бүсийг нэвтлэхэд графикт хоёр оргил, завсарт нь «цоорхой» гарахыг ажигла.", "Нэг бүтэн тойргийн дараа «Хэмжилтийг бүртгэх» дар.", "ОУСС, GPS, геостационар замуудыг сонгож жилийн тунг харьцуул.", "Хамгаалалтыг 1, 4, 10, 20 мм болгож нэг зам дээр тун хэрхэн буурахыг хэмж.", "Аль замд электроник 100 Гр-д хамгийн хурдан хүрэхийг дүгнэ."],
    params: [
      { k: "orb", n: "Тойрог зам", opts: Object.keys(ORB).map((k) => [k, ORB[k][3] + (ORB[k][0] === ORB[k][1] ? " — " + fmt.num(ORB[k][0], 5) + " км" : " — " + ORB[k][0] + " × " + fmt.num(ORB[k][1], 5) + " км")]), v: "gto" },
      { k: "x", n: "Хамгаалалтын зузаан (Al)", u: "мм", min: 0.5, max: 30, step: 0.5, v: 4 },
      { k: "belt", n: "Бүсийг харуулах", bool: true, v: true },
      { k: "rate", n: "Цагийн хурд", opts: [[9, "Нэг тойрог ≈ 9 с"], [3, "Нэг тойрог ≈ 3 с"], [30, "Нэг тойрог ≈ 30 с"]], v: 9 },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "zero", n: "Тунг тэглэх", icon: "reset" }],
    chart: { x: "Дэлхийн төвөөс зай, R⊕", y: "Тунгийн чадал, мГр/хоног", type: "scatter", logy: true, series: [{ n: "Хэмжүүрийн заалт", c: "#e11d48" }, { n: "Өмнөх тойрог зам / хамгаалалт", c: "#94a3b8" }] },
    cols: ["Тойрог зам", "Al, мм", "Тойрог", "Дундаж, мГр/хоног", "Оргил, мГр/хоног", "Жилд, Гр", "100 Гр хүртэл, жил"],
    reset() { nrow = 0; done.clear(); cur = []; old = []; setOrb(); inner.points.visible = outer.points.visible = X.p.belt !== false; S.card(null); S.frame({ center: [-6, 0, 0], w: 90, h: 52, dir: [0.3, 0.42, 1] }, 0); },
    onParam(k) { if (k === "orb") { park(); setOrb(); X.step(2); } else if (k === "x") { park(); zero(); X.step(3); } else if (k === "belt") inner.points.visible = outer.points.visible = !!X.p.belt; },
    onAction(k) {
      if (k === "zero") { zero(); return; } if (tD <= 0) { X.note("Хэмжилт эхлээгүй байна."); return; }
      const o = ORB[X.p.orb] || ORB.gto, nt = Mtot / TAU, avg = Dacc / tD, yr = avg * 365.25 / 1e3; X.row([o[3], shield(), +nt.toFixed(2), +avg.toPrecision(3), +peak.toPrecision(3), +yr.toPrecision(3), +(100 / yr).toPrecision(3)]); nrow++;
      if (nt < 1) { X.note("Бүтэн тойрог дуусаагүй (" + nt.toFixed(2) + ") — дундаж тун бүрэн биш. Нэг тойрог хүлээгээд дахин бүртгэ."); return; } X.step(1); done.add(X.p.orb + "/" + shield());
      if (done.size >= 4) { X.step(4); X.result("Тунгийн чадал тойрог замаас <b>хэдэн мянга дахин</b> хамаарна: ОУСС-ын өндөрт ~1 мГр/хоног, харин бүсүүдийн голд хэдэн зуугаас мянга гаруй мГр/хоног. Зууван зам (GTO) тойрог бүрдээ дотоод, гадаад хоёр бүсийг нэвтэлж, завсарт нь (L ≈ 2–3) «цоорхой» ажиглагдана. Хамгаалалтын эхний миллиметрүүд электроны тунг эрс бууруулах боловч цааш нэмэхэд ашиг багасна — протон, тоормосны туяа нэвтэрсээр байна. Сүүлийн хэмжилт: " + o[3] + ", " + shield() + " мм — жилд <b>" + fmt.num(yr, 3) + " Гр</b>, электроник 100 Гр-д " + fmt.num(100 / yr, 3) + " жилд хүрнэ. Иймээс багтай хөлгүүд бүсийг хурдан нэвтэлж, навигацийн дагуулуудад цацрагт тэсвэртэй электроник тавьдаг."); }
    },
    tick(dt) {
      let rem = TAU * dt / (+X.p.rate || 9); const nm = TAU / per(), x = shield();
      while (rem > 1e-9) { const dM = Math.min(rem, 0.008); rem -= dM; M += dM; Mtot += dM; E = SP.keplerE(M % TAU, e); posE(E, v1); const r = v1.length() / RU, la = Math.asin(clamp(v1.y / (r * RU), -1, 1)), dr = dose(r, la, x), dd = dM / nm / 86400; Dacc += dr * dd; tD += dd; if (dr > peak) peak = dr; }
      place(); orb.update(); earth.spin(tD * TAU * 1.0027);
      const pi = Math.floor(Mtot / TAU * 140); if (pi !== lastP) { lastP = pi; const p = [+rNow.toFixed(3), +Math.max(0.01, rateNow).toPrecision(3)]; cur.push(p); if (cur.length > 600) cur.shift(); X.plot(0, p[0], p[1]); }
      lastL += dt; if (lastL > 0.25) { lastL = 0; mS.set(fmt.num(rateNow, 3) + " мГр/хоног"); }
    },
    read() { const cl = Math.cos(latNow); return [["Өндөр", fmt.num((rNow - 1) * Rk, 4), "км"], ["L бүрхүүл", (rNow / Math.max(0.02, cl * cl)).toFixed(2), ""], ["Тунгийн чадал", fmt.num(rateNow, 3), "мГр/хоног"], ["Хуримтлагдсан тун", fmt.num(Dacc, 3), "мГр"], ["Дундаж (жилд)", tD > 0 ? fmt.num(Dacc / tD * 365.25 / 1e3, 3) : "—", "Гр"], ["Тойрсон", (Mtot / TAU).toFixed(2), "тойрог"]]; },
    busy: () => false,
    snap: () => ({ M, Mtot, tD, Dacc, peak }), load(s) { if ([s.M, s.Mtot, s.tD, s.Dacc, s.peak].every(Number.isFinite)) { M = s.M; Mtot = s.Mtot; tD = s.tD; Dacc = s.Dacc; peak = s.peak; } },
  };
} };

/* ======================= m08 — Микрогравитацийн орчин (жингүйдэлд массыг хэмжих) =======================
   ОУСС дээр биеийн массыг пүршит хэлбэлзүүрээр хэмждэг: Оросын «Массметр» (БМ-01) ба NASA-гийн SLAMMD (Space Linear Acceleration Mass Measurement Device).
   Зарчим: T = 2π·√((m + m₀) / k). Станцын үлдэгдэл хурдатгал ~10⁻⁶ g («микрогравитаци»). «Дестини» модуль: Ø 4.3 м, урт 8.5 м. */
MODES.m08 = { title: "Микрогравитацийн орчин", scene: { unit: 1, hardware: true, sky: { mw: 0.5 }, fly: { max: 8 }, nearMax: 0.05, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, M0 = 12, TD = 90, X0 = 0.25, FLOOR = -1.12;
  const OBJ = { e: ["Хоосон тэргэнцэр", 0, true], c10: ["Жишиг ачаа 10 кг", 10, true], c20: ["Жишиг ачаа 20 кг", 20, true], c40: ["Жишиг ачаа 40 кг", 40, true], c60: ["Жишиг ачаа 60 кг", 60, true], a: ["Нисэгч А", 68.4, false], b: ["Нисэгч Б", 83.7, false], s: ["Дээжийн сав", 27.5, false] };
  const earth = S.planet("earth", { r: 6371, pos: [0, -6371 - 415, 0], nav: false, label: false, pole: [1, 0.25, 0] }); hwSun(S);
  const mod = new T.Group(); R.add(mod); const hull = (r, mat) => { const g = new T.CylinderGeometry(r, r, 8.4, 48, 1, true, 110 * D2R, 230 * D2R), m = new T.Mesh(g, mat); m.rotation.z = Math.PI / 2; mod.add(m); return m; };
  const hm = h.M.alu.clone(); hm.side = T.DoubleSide; hull(2.15, hm); const wm = h.paint("#e9edf0", 0.7).clone(); wm.side = T.DoubleSide; hull(2.08, wm);
  for (const sx of [1, -1]) { const c = new T.Mesh(new T.RingGeometry(0.62, 2.15, 48), wm); c.rotation.y = Math.PI / 2; c.position.x = sx * 4.2; mod.add(c); put(mod, h.cyl(0.7, 0.14, h.M.steel, { seg: 28, open: true }), sx * 4.2 + (sx > 0 ? 0.07 : -0.07), 0, 0, 0, 0, Math.PI / 2); }
  const rackC = ["#eef1f4", "#dfe5ea", "#eef1f4", "#d7dee5", "#eef1f4", "#dfe5ea", "#eef1f4"], scr = basic(S, 0x7fd4ff), scr2 = basic(S, 0xa7f3d0);
  for (let i = 0; i < 7; i++) { const x = -3.6 + i * 1.2, rk = put(mod, h.box(1.14, 2.1, 0.5, h.paint(rackC[i], 0.6)), x, -1.05, -1.5); if (i !== 3) { put(mod, h.box(0.9, 0.5, 0.04, h.M.dark), x, 0.2 - (i % 3) * 0.55, -1.24); put(mod, new T.Mesh(new T.PlaneGeometry(0.36, 0.24), i % 2 ? scr : scr2), x - 0.15, 0.48 - (i % 3) * 0.55, -1.215); put(mod, h.cyl(0.018, 0.9, h.paint("#2563eb", 0.5), { seg: 8 }), x - 0.52, -0.8, -1.22); for (let j = 0; j < 3; j++) put(mod, h.box(0.16, 0.1, 0.05, h.paint(j % 2 ? "#f59e0b" : "#94a3b8", 0.5)), x + 0.3, -0.7 + j * 0.2 - (i % 2) * 0.1, -1.23); } rk.userData.noPick = true;
    put(mod, h.box(1.14, 0.5, 2.3, h.paint(i % 2 ? "#d9dfe5" : "#e6eaee", 0.7)), x, -1.62, -0.1); put(mod, h.box(1.0, 0.012, 0.5, h.paint("#9aa7b4", 0.6)), x, FLOOR, 0.3 - (i % 2) * 0.7); }
  for (const z of [-1.22, 0.95]) put(mod, h.cyl(0.02, 7.6, h.paint("#facc15", 0.5), { seg: 8 }), -3.8, FLOOR + 0.12, z, 0, 0, -Math.PI / 2);
  const win = put(mod, h.cyl(0.28, 0.05, h.M.glass, { seg: 24 }), 1.2, FLOOR - 0.02, 0.2); win.userData.noShadow = true; put(mod, h.cyl(0.33, 0.04, h.M.steel, { seg: 24, open: true }), 1.2, FLOOR, 0.2);
  // хэмжих төхөөрөмж
  const dev = new T.Group(); dev.position.set(-0.4, -0.25, -0.75); mod.add(dev); put(dev, h.box(2.6, 0.06, 0.34, h.M.steel), 0.35, -0.06, 0); put(dev, h.box(0.36, 0.5, 0.42, h.paint("#1f2937", 0.5)), -0.95, 0, 0); put(dev, new T.Mesh(new T.PlaneGeometry(0.22, 0.12), scr2), -0.95, 0.36, 0.215);
  for (const z of [-0.12, 0.12]) put(dev, h.cyl(0.018, 2.4, h.M.alu, { seg: 8 }), -0.77, 0.08, z, 0, 0, -Math.PI / 2); put(dev, h.box(0.08, 0.3, 0.4, h.M.steel), 1.62, 0, 0); for (const x of [-0.6, 1.5]) put(dev, h.box(0.1, 0.1, 0.5, h.M.steel), x, -0.14, -0.33);
  const pts = []; for (let i = 0; i <= 160; i++) { const u = i / 160, a = u * TAU * 11; pts.push(new T.Vector3(u, 0.08 + Math.cos(a) * 0.07, Math.sin(a) * 0.07)); } const spring = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 320, 0.011, 6), h.M.gold); spring.position.set(-0.77, 0, 0); dev.add(spring);
  const car = new T.Group(); dev.add(car); put(car, h.box(0.5, 0.1, 0.44, h.M.alu), 0, 0.03, 0); put(car, h.box(0.42, 0.04, 0.36, h.paint("#334155", 0.8)), 0, 0.13, 0); put(car, h.cyl(0.015, 0.32, h.paint("#2563eb", 0.5), { seg: 8 }), 0.2, 0.17, 0.14); put(car, h.cyl(0.015, 0.32, h.paint("#2563eb", 0.5), { seg: 8 }), 0.2, 0.17, -0.14); put(car, h.cyl(0.015, 0.3, h.paint("#2563eb", 0.5), { seg: 8 }), 0.2, 0.49, -0.15, Math.PI / 2, 0, 0);
  const load = {}; for (const k of ["c10", "c20", "c40", "c60"]) { const m = OBJ[k][1], r = 0.085 * Math.cbrt(m / 10), g = new T.Group(); put(g, h.cyl(r, r * 2.1, h.M.steel, { seg: 24 }), -0.04, 0.17, 0); put(g, h.cyl(r * 0.3, 0.05, h.M.dark, { seg: 12 }), -0.04, 0.17 + r * 2.1, 0); load[k] = g; }
  const crew = (col, sc) => { const g = new T.Group(), p = human(S, h.paint(col, 0.7), { pose: "squat", seed: sc > 1 ? 2 : 5 }); p.scale.setScalar(sc); p.rotation.y = Math.PI / 2; p.rotation.z = 0; p.position.set(-0.08, 0.15, 0); g.add(p); return g; }; load.a = crew("#1d4ed8", 0.94); load.b = crew("#b91c1c", 1.04);
  { const g = new T.Group(); put(g, h.box(0.36, 0.3, 0.3, h.M.silver), -0.04, 0.17, 0); put(g, h.box(0.3, 0.03, 0.08, h.paint("#f59e0b", 0.5)), -0.04, 0.47, 0); load.s = g; } for (const k in load) { car.add(load[k]); load[k].visible = false; }
  const op = human(S, h.paint("#0f766e", 0.7), { pose: "float", seed: 3 }); op.position.set(2.7, -0.95, -0.45); op.rotation.set(0.15, -1.1, 0.08); mod.add(op);
  // хөвөгч биетүүд
  const fl = [], fm = (m, p) => { m.position.set(p[0], p[1], p[2]); mod.add(m); fl.push({ m, v: new T.Vector3((S.rnd() - 0.5) * 0.05, (S.rnd() - 0.5) * 0.04, (S.rnd() - 0.5) * 0.04), w: (S.rnd() - 0.5) * 0.8, p0: p }); return m; };
  const wat = fm(new T.Mesh(new T.SphereGeometry(0.09, 24, 16), new T.MeshStandardMaterial({ color: 0x7fc8ff, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.1 })), [-1.8, 0.1, 0.1]); fm(h.box(0.26, 0.03, 0.06, h.M.steel), [-2.6, -0.3, 0.4]); fm(h.cyl(0.008, 0.15, h.paint("#111827", 0.4), { seg: 8 }), [0.9, 0.35, 0.3]); fm(h.box(0.2, 0.02, 0.28, h.paint("#fef3c7", 0.8)), [2.9, 0.0, 0.2]); fm(h.ball(0.045, h.paint("#dc2626", 0.5)), [-0.9, 0.55, 0.45]); fm(h.ball(0.035, h.paint("#f59e0b", 0.5)), [2.3, 0.5, -0.4]);
  const KS = [1600, 800, 400], known = { 1600: [], 800: [], 400: [] }, unk = { 1600: [], 800: [], 400: [] }, cm = new T.Vector3();
  let tp = -1, A = 0, w = 1, xi = 0, meas = null, tS = 0, nrow = 0, cur = "", grav = false;
  const ob = () => OBJ[X.p.obj] || OBJ.e, kk = () => (KS.includes(+X.p.k) ? +X.p.k : 1600), per = () => TAU * Math.sqrt((M0 + ob()[1]) / kk());
  const amp = () => (tp < 0 ? 0 : A * Math.exp(-tp / TD));
  function setObj() { cur = X.p.obj in OBJ ? X.p.obj : "e"; for (const k in load) load[k].visible = k === cur; tp = -1; xi = 0; meas = null; }
  S.mark(() => cm, "Масс хэмжигч", { color: "#fde68a" }); S.target({ k: "dev", n: "Масс хэмжигч төхөөрөмж", pos: [-0.1, -0.1, -0.75], r: 1.2 }); S.target({ k: "mod", n: "Лабораторийн модуль", pos: [0, 0, 0], r: 4.5 });
  S.clock.text = () => "t = " + tS.toFixed(1) + " с<small>" + (grav ? "Дэлхий дээр: g = 9.81 м/с²" : "тойрог замд: ~10⁻⁶ g") + "</small>";
  function result() { const k = kk(), f = known[k].length >= 3 ? lsq(known[k]) : null; if (!f || f.k <= 0 || !unk[k].length) return; const ke = 4 * Math.PI * Math.PI / f.k, m0 = f.b / f.k; X.step(4);
    X.result("Жишиг ачаануудын хэмжилтээр <b>T² = (4π² / k)·(m + m₀)</b> шулуун гарав: налуугаас k ≈ <b>" + fmt.num(ke, 3) + " Н/м</b>, огтлолоос тэргэнцрийн масс m₀ ≈ <b>" + m0.toFixed(1) + " кг</b>. Үл мэдэгдэх биетүүд: " + unk[k].map((u) => u[0] + " — <b>" + (u[1] / f.k - m0).toFixed(1) + " кг</b>").join("; ") + ". Жингүйдэлд жинлүүр 0 заадаг ч <b>инерцийн масс</b> хэвээр тул хэлбэлзлийн үе өөрчлөгдөхгүй — сансрын нисэгчид биеийн массаа яг ингэж хянадаг. Үе далайцаас үл хамаарна."); }
  return {
    goal: "Жингүйдэлд жинлүүр ажиллахгүй үед <b>массыг хэрхэн хэмжихийг</b> туршина. Пүршит тэргэнцэр дээр жишиг ачаа, сансрын нисэгчийг хэлбэлзүүлж үеийг хэмжин <b>T² ∝ m</b> хамаарлыг гаргаж, үл мэдэгдэх массыг тодорхойлно. Мөн Дэлхий дээрх ижил туршилттай харьцуулна.",
    kit: ["ОУСС-ын лабораторийн модулийн зүсэлт (тавиурууд, бариул, цонх)", "Пүршит масс хэмжигч: чиглүүлэгч төмөр, пүрш, тэргэнцэр (масс нь үл мэдэгдэнэ)", "Жишиг ачаа 10, 20, 40, 60 кг; хоёр нисэгч, дээжийн сав", "Секундомер (10 хэлбэлзэл), пүршин жинлүүр", "Хөвж яваа усны дусал, багаж, жимс"],
    theory: "Тойрог замд станц, хүн, эд зүйлс бүгд хамт <b>чөлөөт уналтад</b> байдаг тул тулгуурт дарах хүч (жин) тэг болно — <b>жингүйдэл</b>. Таталцал алга болоогүй: 400 км өндөрт g ≈ 8.7 м/с².<br>Гэвч <b>масс</b> (инерци) хэвээр: биеийг хурдасгахад F = m·a хүч хэрэгтэй. Пүршинд бэхэлсэн бие <b>T = 2π·√((m + m₀) / k)</b> үетэй хэлбэлзэнэ; эндээс <b>T² = (4π² / k)·m + (4π² / k)·m₀</b> — m-ээс шугаман хамаарна.<br>Жишиг ачаагаар шулууныг байгуулж (k ба m₀-ийг олж), үл мэдэгдэх биеийн T²-аар массыг нь уншина.<br>Хэвтээ пүршит хэлбэлзүүрийн үе g-ээс хамаарахгүй тул Дэлхий дээр ч адил гарна; харин пүршин жинлүүрийн заалт m·g нь тойрог замд тэг болно.",
    safety: "Хүний бие хатуу биш тул бодит хэмжилтэд нисэгч биеэ чангалж суудаг; энд хатуу бие гэж үзсэн. Сулралтыг бага (τ = 90 с) авсан. Модулийн тал хэсгийг дотор талыг харуулахын тулд зүссэн. Секундомерын алдаа ±0.02 с.",
    steps: ["Модулийн дотор нисэж хөвж буй усны дусал, багажийг ажигла; орчныг «Дэлхий» болгож юу өөрчлөгдөхийг хар.", "Хоосон тэргэнцрийг «Татаж тавих», дараа нь «10 хэлбэлзэл хэмжих» дар.", "10, 20, 40, 60 кг-ын жишиг ачаагаар давтаж T² – m графикийг байгуул.", "Нисэгч А, Б, дээжийн савыг хэмж — дүгнэлтэд масс нь гарна.", "Далайц, орчныг (жингүйдэл / Дэлхий) өөрчилж үе өөрчлөгдөх эсэхийг шалга."],
    params: [
      { k: "obj", n: "Тэргэнцэр дээрх биет", opts: Object.keys(OBJ).map((k) => [k, OBJ[k][0]]), v: "e" },
      { k: "k", n: "Пүршний хат", opts: [[1600, "1 600 Н/м"], [800, "800 Н/м"], [400, "400 Н/м"]], v: 1600 },
      { k: "A", n: "Татах далайц", u: "см", min: 5, max: 25, step: 1, v: 15 },
      { k: "env", n: "Орчин", opts: [["iss", "ОУСС — жингүйдэл"], ["earth", "Дэлхий дээрх хуулбар (1 g)"]], v: "iss" },
    ],
    actions: [{ k: "pull", n: "Татаж тавих", icon: "play" }, { k: "meas", n: "10 хэлбэлзэл хэмжих", pri: true, icon: "timer" }],
    chart: { x: "Мэдэгдэж буй масс m, кг", y: "T², с²", type: "scatter", fit: true, series: [{ n: "k = 1 600 Н/м", c: "#2563eb" }, { n: "k = 800 Н/м", c: "#16a34a" }, { n: "k = 400 Н/м", c: "#d97706" }] },
    cols: ["Биет", "m, кг", "k, Н/м", "A, см", "10 хэлбэлзэл, с", "T, с", "T², с²", "Жинлүүр, Н"],
    reset() { tS = 0; nrow = 0; for (const k of KS) { known[k].length = 0; unk[k].length = 0; } setObj(); grav = X.p.env === "earth"; earth.show(!grav); for (const f of fl) { f.m.position.set(f.p0[0], f.p0[1], f.p0[2]); f.v.set((S.rnd() - 0.5) * 0.05, (S.rnd() - 0.5) * 0.04, (S.rnd() - 0.5) * 0.04); } S.card(null); S.frame({ center: [0.1, -0.35, -0.3], w: 6.4, h: 3.5, dir: [0.12, 0.42, 1] }, 0); },
    onParam(k) { if (k === "obj" || k === "k") setObj(); else if (k === "env") { grav = X.p.env === "earth"; earth.show(!grav); X.step(0); if (!grav) for (const f of fl) f.v.set((S.rnd() - 0.5) * 0.06, 0.03 + S.rnd() * 0.05, (S.rnd() - 0.5) * 0.04); } },
    onAction(k) {
      if (k === "pull") { A = clamp(+X.p.A || 15, 5, 25) / 100; w = TAU / per(); tp = 0; meas = null; X.step(1); return; }
      if (meas) return; if (tp < 0 || amp() < 0.02) { X.note("Эхлээд «Татаж тавих» товчоор хэлбэлзүүл."); return; } meas = { n0: Math.ceil(w * tp / TAU + 1e-6) };
    },
    tick(dt) {
      tS += dt; if (tp >= 0) { tp += dt; xi = amp() * Math.cos(w * tp); if (amp() < 0.004) { tp = -1; xi = 0; }
        if (meas && tp >= 0 && w * tp / TAU >= meas.n0 + 10) { const o = ob(), k = kk(), t10 = 10 * TAU / w + 0.02 * SP.gauss(S.rnd), Tm = t10 / 10, T2 = Tm * Tm, ki = KS.indexOf(k); meas = null;
          X.row([o[0], o[2] ? o[1] : "?", k, Math.round(A * 100), +t10.toFixed(2), +Tm.toFixed(3), +T2.toFixed(3), grav ? +(o[1] * 9.81).toFixed(0) : 0]); nrow++; if (o[2]) { known[k].push([o[1], T2]); X.plot(ki, o[1], +T2.toFixed(3)); if (known[k].length >= 3) X.step(2); } else { unk[k] = unk[k].filter((u) => u[0] !== o[0]); unk[k].push([o[0], T2]); X.step(3); } result(); } }
      car.position.x = X0 + xi; spring.scale.x = Math.max(0.1, 0.77 + X0 + xi - 0.25); cm.set(-0.4 + X0 + xi, 0.75, -0.75);
      for (const f of fl) { const p = f.m.position; if (grav) { if (p.y > FLOOR + 0.06) { f.v.y -= 9.81 * dt; p.y += f.v.y * dt; if (p.y <= FLOOR + 0.06) { p.y = FLOOR + 0.06; f.v.set(0, 0, 0); } } }
        else { p.addScaledVector(f.v, dt); f.m.rotation.x += f.w * dt; f.m.rotation.z += f.w * 0.6 * dt; if (p.x < -3.7 || p.x > 3.7) f.v.x = -f.v.x; if (p.y < -0.85 || p.y > 0.9) { f.v.y = -f.v.y; p.y = clamp(p.y, -0.85, 0.9); } if (p.z < -0.5 || p.z > 0.9) f.v.z = -f.v.z; } }
      const wb = grav ? 0 : 0.06 * Math.sin(tS * 2.3); wat.scale.set(1 + wb, grav && wat.position.y <= FLOOR + 0.07 ? 0.35 : 1 - wb, 1 + wb * 0.5); earth.spin(S.t * 0.02);
    },
    read() { const o = ob(); return [["Биет", o[0], ""], ["Шилжилт", (xi * 100).toFixed(1), "см"], ["Далайц", (amp() * 100).toFixed(1), "см"], ["Хэлбэлзлийн тоо", tp < 0 ? "—" : Math.floor(w * tp / TAU), ""], ["Пүршин жинлүүрийн заалт", grav ? fmt.num((o[1] + 0) * 9.81, 3) : "0", "Н"], ["Хэмжилт", meas ? "явагдаж байна…" : "бэлэн", ""]]; },
    busy: () => !!meas,
    snap: () => ({ tS }), load(s) { if (Number.isFinite(s.tS)) tS = s.tS; },
  };
} };

/* ======================= m09 — Сансрын нисэгчийн сургалтын симулятор (усан сан, саармаг хөвөлт) =======================
   Гагарины нэрэмжит СНБТ-ийн гидролаборатори: Ø 23 м, гүн 12 м, усны температур ~30 °C (ρ ≈ 996 кг/м³). NASA-гийн NBL: 62 × 31 × 12 м.
   «Орлан-МК» скафандр ~120 кг. Хар тугалга ρ = 11 340 кг/м³, титан 4 500 кг/м³. Скафандртай хүний эзлэхүүн — загварын утга (0.21–0.27 м³). */
MODES.m09 = { title: "Сансрын нисэгчийн сургалтын симулятор", scene: { unit: 1, hardware: true, sky: { mw: 0.2 }, fly: { max: 30 }, far: 14000, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, RT = 11.5, SURF = 11.4, RHO = 996, RPB = 11340, CDA = 0.6, Y0 = 4.7, G1 = 1.5, G2 = 3.5, HS = 1 / 120;
  const WHO = { m: ["75 кг, дунд скафандр", 75, 1050, 0.16], s: ["60 кг, жижиг скафандр", 60, 1050, 0.15], l: ["90 кг, том скафандр", 90, 1045, 0.185] }, SUIT = 120;
  groundSky(S, { R: 4000, g1: "#9a9c8c", g2: "#6f7d55", hor: "#bcd2ea", top: "#2f6cbb" }); hwSun(S);
  const A0 = 55 * D2R, AL = 250 * D2R, wall = (r, mat) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, 12, 72, 1, true, A0, AL), mat); m.position.y = 6; R.add(m); return m; };
  const wo = h.paint("#e8ecef", 0.7).clone(); wo.side = T.DoubleSide; wall(RT + 0.45, wo); const wi = h.paint("#6fb4d6", 0.5).clone(); wi.side = T.DoubleSide; wall(RT, wi);
  const fl0 = new T.Mesh(new T.CircleGeometry(RT + 0.45, 72), h.paint("#5a9cc0", 0.6)); fl0.rotation.x = -Math.PI / 2; fl0.position.y = 0.03; R.add(fl0);
  const dk = h.paint("#b9c0c7", 0.8).clone(); dk.side = T.DoubleSide; const deck = new T.Mesh(new T.RingGeometry(RT, RT + 3.2, 72, 1, -35 * D2R, AL), dk); deck.rotation.x = -Math.PI / 2; deck.position.y = 12; R.add(deck);
  const rim = new T.Mesh(new T.CylinderGeometry(RT + 3.2, RT + 3.2, 0.3, 72, 1, true, A0, AL), dk); rim.position.y = 11.85; R.add(rim);
  let prev = null; for (let i = 0; i <= 20; i++) { const a = A0 + AL * i / 20, x = Math.sin(a) * (RT + 3.05), z = Math.cos(a) * (RT + 3.05); put(R, h.cyl(0.035, 1.1, h.paint("#f59e0b", 0.5), { seg: 6 }), x, 12, z); if (prev) R.add(strut(S, [prev[0], 13.1, prev[1]], [x, 13.1, z], 0.03, h.paint("#f59e0b", 0.5))); prev = [x, z]; }
  for (let i = 0; i < 10; i++) { const a = A0 + AL * (i + 0.5) / 10; R.add(strut(S, [Math.sin(a) * (RT + 2.6), 0, Math.cos(a) * (RT + 2.6)], [Math.sin(a) * (RT + 2.6), 11.8, Math.cos(a) * (RT + 2.6)], 0.14, h.M.steel)); const pw = put(R, h.cyl(0.42, 0.1, h.M.glass, { seg: 20 }), Math.sin(a) * (RT + 0.46), 4 + (i % 2) * 3, Math.cos(a) * (RT + 0.46), Math.PI / 2, a, 0); pw.rotation.order = "YXZ"; pw.userData.noShadow = true; }
  const wmat = new T.MeshStandardMaterial({ color: 0x2f8fd0, transparent: true, opacity: 0.2, roughness: 0.12, metalness: 0, depthWrite: false }), water = flag(new T.Mesh(new T.CylinderGeometry(RT - 0.04, RT - 0.04, SURF, 72, 1, true), wmat)); water.position.y = SURF / 2; water.renderOrder = 8; R.add(water);
  const surf = flag(new T.Mesh(new T.CircleGeometry(RT - 0.04, 72), new T.MeshStandardMaterial({ color: 0x4aa8e0, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.1, depthWrite: false, side: T.DoubleSide }))); surf.rotation.x = -Math.PI / 2; surf.position.y = SURF; surf.renderOrder = 9; R.add(surf);
  // кран, удирдлагын байр, хүмүүс
  for (const sx of [1, -1]) put(R, h.truss(18.5, 1.2, h.M.steel, 12), sx * 15.6, 0, -2); put(R, h.box(33, 0.9, 1.3, h.paint("#f59e0b", 0.6)), 0, 18.4, -2); put(R, h.box(1.6, 0.9, 1.6, h.M.dark), 2, 17.5, -2); put(R, h.cyl(0.03, 4.2, h.M.steel, { seg: 6 }), 2, 13.3, -2); put(R, h.box(2.4, 0.12, 1.6, h.M.alu), 2, 13.2, -2);
  put(R, h.box(9, 4.5, 6, h.paint("#d9dde2", 0.8)), -21, 0, -6); put(R, h.box(7, 1.2, 0.1, h.M.glass), -21, 2.4, -2.95); for (let i = 0; i < 12; i++) put(R, h.box(0.5, 0.12, 1.6, h.M.alu), 17.5 - i * 0.45, (i + 1) * 1.0 - 0.12, -6); for (const z of [-6.8, -5.2]) R.add(strut(S, [17.9, 0.3, z], [12.5, 11.9, z], 0.07, h.M.steel));
  for (const [x, z, c] of [[3, -13.2, "#2563eb"], [4.2, -13.0, "#dc2626"], [-12.6, 3, "#16a34a"]]) { const p = human(S, h.paint(c, 0.7), { seed: Math.round(Math.abs(x)) + 2, long: z > 0 }); p.position.set(x, 12, z); p.rotation.y = x; R.add(p); }
  // усан доорх станцын макет
  const mock = new T.Group(); mock.position.set(0, 3.2, -3); R.add(mock); put(mock, h.cyl(2.1, 9, h.M.alu, { seg: 28 }), 4.5, 0, 0, 0, 0, Math.PI / 2); for (const x of [-4.5, -1.5, 1.5, 4.5]) put(mock, h.cyl(2.16, 0.2, h.M.steel, { seg: 28 }), x + 0.1, 0, 0, 0, 0, Math.PI / 2);
  put(mock, h.cyl(1.0, 0.5, h.M.dark, { seg: 24 }), 5.0, 0, 0, 0, 0, Math.PI / 2); put(mock, h.cyl(1.3, 1.6, h.M.white, { seg: 24 }), -4.5, 0, 0, 0, 0, Math.PI / 2); put(mock, h.cyl(0.6, 0.1, h.M.dark, { seg: 20 }), -6.1, 0, 0, 0, 0, Math.PI / 2);
  for (const [y, z] of [[1.6, 1.5], [0, 2.2], [-1.6, 1.5], [2.2, 0]]) for (const x of [-3.2, 0, 3.2]) { put(mock, h.cyl(0.03, 1.6, h.paint("#facc15", 0.5), { seg: 6 }), x - 0.8, y * 1.03, z * 1.03, 0, 0, -Math.PI / 2); }
  for (const x of [-3, 3]) { put(mock, h.box(0.5, 1.2, 3.2, h.M.steel), x, -3.2, 0); } put(mock, h.truss(5, 0.9, h.M.alu, 6), 1.5, 2.1, -0.5); put(mock, h.box(0.08, 3.4, 2.2, h.paint("#1e3a8a", 0.4)), 1.5, 5.0, -0.5); put(mock, h.box(1.2, 0.8, 0.8, h.M.foil), -1.5, 2.1, 0.6);
  for (let i = 0; i <= 11; i++) put(R, h.cyl(0.07, 0.5, h.paint(i % 2 ? "#ef4444" : "#f8fafc", 0.5), { seg: 10 }), -5, i, 6.5).scale.y = i === 11 ? 0.8 : 2;
  // нисэгч, шумбагчид
  const ag = new T.Group(); R.add(ag); const an = astronaut(S); an.scale.setScalar(1.08); an.rotation.y = 0.35; ag.add(an); const wts = []; for (let i = 0; i < 8; i++) { const a = i * TAU / 8, w = put(an, h.box(0.13, 0.17, 0.07, h.paint("#374151", 0.6)), Math.sin(a) * 0.3, 0.72 + (i % 2) * 0.2, Math.cos(a) * 0.3, 0, a, 0); wts.push(w); } const bag = put(an, h.box(0.3, 0.26, 0.16, h.paint("#d97706", 0.6)), 0.42, 0.75, 0.12);
  const divers = []; for (const [x, z, ry] of [[-2.2, 4.6, 0.9], [2.4, 4.9, -0.9]]) { const d = human(S, h.paint("#111827", 0.6), { pose: "swim", suit: true, seed: ry > 0 ? 1 : 2 }); put(d, h.cyl(0.09, 0.55, h.paint("#facc15", 0.4), { seg: 12 }), 0, 0.95, -0.24); put(d, h.box(0.3, 0.1, 0.5, h.paint("#111827", 0.6)), 0, -0.08, 0.2); d.rotation.set(0.9, ry, 0); d.position.set(x, Y0, z); R.add(d); divers.push(d); }
  const umb = S.line([[0, 0, 0], [0, 1, 0]], { color: "#f8fafc", opacity: 0.8, parent: R }); flag(umb); umb.frustumCulled = false;
  const bub = []; { const bm = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), bg = new T.SphereGeometry(0.05, 8, 6); for (let i = 0; i < 16; i++) { const m = flag(new T.Mesh(bg, bm)); m.userData.ph = S.rnd(); m.userData.d = i % 2; R.add(m); bub.push(m); } }
  for (const [dy, c] of [[G1, "#fde68a"], [G2, "#fca5a5"], [-G1, "#fde68a"], [-G2, "#fca5a5"]]) flag(S.circle(1.3, { center: [0, Y0 + 1 + dy, 3], color: c, opacity: 0.8, parent: R, n: 48 }));
  const mA = new T.Vector3(), g1v = new T.Vector3(2.7, Y0 + 0.6 + G1, 3), g2v = new T.Vector3(2.7, Y0 + 0.6 + G2, 3), sv = new T.Vector3(-5, SURF + 0.6, 6.5); S.mark(() => g1v, "1-р хаалга", { color: "#fde68a" }); S.mark(() => g2v, "2-р хаалга (+2 м)", { color: "#fca5a5" }); S.mark(() => sv, "Гадарга: гүн 0 м", { color: "#bae6fd" }); const mk = S.mark(() => mA, "", { color: "#ffffff" });
  S.target({ k: "as", n: "Сансрын нисэгч", pos: mA, r: 1.6 }); S.target({ k: "mock", n: "Станцын макет", pos: [0, 3.2, -3], r: 5 }); S.target({ k: "deck", n: "Усан сангийн тавцан", pos: [0, 12.5, -12], r: 4 });
  let y = Y0, v = 0, run = 0, tS = 0, tRun = 0, t1 = -1, nrow = 0, acc = 0, lastL = 0; const pts = [];
  const who = () => WHO[X.p.who] || WHO.m, lead = () => clamp(+X.p.pb || 0, 0, 80), bagM = () => (X.p.bag ? 12 : 0);
  const mass = () => who()[1] + SUIT + lead() + bagM(), vol = () => who()[1] / who()[2] + who()[3] + lead() / RPB + bagM() / 4500, Fnet = () => (RHO * vol() - mass()) * G0;
  const cfg = () => X.p.who + "/" + (X.p.bag ? 1 : 0);
  let cfg0 = "";
  const home = () => { y = Y0; v = 0; run = 0; tRun = 0; t1 = -1; };
  S.clock.text = () => "t = " + tS.toFixed(1) + " с<small>" + (run === 1 ? "нисэгчийг сулласан" : run === 2 ? "шумбагчид барьж авсан" : "шумбагчид барьж байна") + "</small>";
  function fin(dtg, near) { run = 2; const dir = y > Y0 ? 1 : -1, vm = near ? (y - Y0) / tRun : dir * (G2 - G1) / dtg * (1 + 0.012 * (S.rnd() - 0.5)), q = vm * Math.abs(vm);
    X.row([lead(), +mass().toFixed(0), Math.abs(vm) < 0.02 ? "бараг хөдөлгөөнгүй" : dir > 0 ? "дээш хөвсөн" : "доош живсэн", near ? "—" : +dtg.toFixed(2), +vm.toFixed(3), +q.toFixed(4)]); nrow++; X.step(1); if (cfg() !== cfg0) { cfg0 = cfg(); pts.length = 0; } pts.push([lead(), q]); X.plot(0, lead(), +q.toFixed(4)); if (pts.length >= 3) X.step(2); if (Math.abs(vm) < 0.05) X.step(3);
    const f = pts.length >= 3 && pts.some((p) => p[1] > 0) && pts.some((p) => p[1] < 0) ? lsq(pts) : null;
    if (f && f.k < 0) { const m0 = -f.b / f.k, base = who()[1] + SUIT + bagM(), Vx = (base + m0 * (1 - RHO / RPB)) / RHO; X.step(4);
      X.result("v·|v| нь цэвэр хүчтэй пропорциональ тул тугалганы массаас шугаман хамаарна. Шулуун тэгийг <b>m ≈ " + m0.toFixed(1) + " кг</b>-д огтолж байна — энэ бол <b>саармаг хөвөлтийн</b> тэнцвэржүүлэгч. Архимедийн хуулиар ρ·V = m<sub>нийт</sub>, иймд скафандртай нисэгчийн эзлэхүүн V ≈ <b>" + (Vx * 1000).toFixed(0) + " л</b> (нийт масс " + (base + m0).toFixed(0) + " кг). Саармаг хөвөлтөд нисэгч живэхгүй, хөвөхгүй тул 6 цаг хүртэл үргэлжлэх сансарт гарах ажлыг усан дор давтдаг. Гэхдээ энэ жинхэнэ жингүйдэл биш: скафандр дотор хүн жингээ мэдэрсэн хэвээр, усны эсэргүүцэл хөдөлгөөнийг саатуулна."); } }
  function step() { const m = mass(), V = vol(), F = (RHO * V - m) * G0 - 0.5 * RHO * CDA * v * Math.abs(v); v += F / (m + 0.5 * RHO * V) * HS; y += v * HS; tRun += HS; tS += HS;
    const d = Math.abs(y - Y0); if (t1 < 0 && d >= G1) t1 = tRun; if (d >= G2) fin(tRun - t1, false); else if (tRun >= 40) fin(0, true); }
  return {
    goal: "Сансарт гарах ажлыг давтдаг <b>гидролабораторийн усан санд</b> скафандртай нисэгчийг хар тугалган жингээр тэнцвэржүүлж <b>саармаг хөвөлтөд</b> оруулна. Хөвөх, живэх хурдыг жингийн массаас хамааруулан хэмжиж, Архимедийн хуулиар нисэгчийн эзлэхүүнийг тодорхойлно.",
    kit: ["Гидролабораторийн усан сан: Ø 23 м, гүн 12 м (урд талыг нь зүсэж харуулсан), гүүрэн кран", "Усан доорх станцын модулийн макет, бариулууд", "Скафандртай нисэгч, 10 кг-ын хар тугалган жингүүд (80 кг хүртэл), титан багажийн цүнх", "Хоёр аврагч шумбагч, 2 м зайтай хос хаалга (хурд хэмжигч), секундомер"],
    theory: "Шингэнд дүрсэн биед түлхэн гаргах хүч үйлчилнэ (Архимед): <b>F<sub>A</sub> = ρ·g·V</b>. Цэвэр хүч F = (ρ·V − m)·g: эерэг бол хөвнө, сөрөг бол живнэ, тэг бол <b>саармаг хөвөлт</b>.<br>Скафандр хий агуулдаг тул нисэгч усанд хөвнө; хар тугалга (ρ = 11 340 кг/м³) нэмэхэд масс их, эзлэхүүн бараг нэмэгдэхгүй.<br>Тогтсон хурданд цэвэр хүч усны эсэргүүцэлтэй тэнцэнэ: |F| = ½·ρ·C<sub>d</sub>·A·v², иймд <b>v·|v| ∝ F</b> — тугалганы массаас шугаман хамаарна.<br>Саармаг цэгт ρ·(V + m<sub>т</sub>/ρ<sub>т</sub>) = m₀ + m<sub>т</sub>, эндээс V = (m₀ + m<sub>т</sub>·(1 − ρ/ρ<sub>т</sub>)) / ρ.",
    safety: "Скафандрын эзлэхүүн гүнээс хамаарахгүй (даралт тохируулагчтай) гэж үзсэн; биеийн эргэлт (жингийн байрлалын тэнцвэр)-ийг тооцоогүй. C<sub>d</sub>·A = 0.6 м² тогтмол. Усан санг дотор талыг харуулахын тулд барилгагүй, урд ханыг зүсэж дүрсэлсэн.",
    steps: ["Усан сан, макет, тавцангийн эргэн тойронд нисэж танилц.", "Хар тугалганы массыг сонгоод «Суллах» дар: нисэгч хоёр хаалганы хооронд 2 м замыг туулах хугацааг хэмжинэ.", "Тугалгыг 10 кг-аар өөрчилж, хөвөх ба живэх тохиолдлыг хоёуланг нь оруулан 4-өөс доошгүй хэмж.", "График тэгийг огтлох массыг олж, тэр утганд нисэгч бараг хөдлөхгүйг шалга.", "Өөр биетэй нисэгч эсвэл багажийн цүнхтэйгээр давтаж саармаг масс хэрхэн өөрчлөгдөхийг харьцуул."],
    params: [
      { k: "pb", n: "Хар тугалган жин", u: "кг", min: 0, max: 80, step: 1, v: 20 },
      { k: "who", n: "Нисэгч", opts: Object.keys(WHO).map((k) => [k, WHO[k][0]]), v: "m" },
      { k: "bag", n: "Титан багажийн цүнх (12 кг)", bool: true, v: false },
      { k: "rate", n: "Цагийн хурд", opts: [[1, "1× (бодит)"], [3, "3×"]], v: 1 },
    ],
    actions: [{ k: "back", n: "Эхлэл рүү буцаах", icon: "reset" }, { k: "rel", n: "Суллах", pri: true, icon: "timer" }],
    chart: { x: "Хар тугалганы масс, кг", y: "v·|v|, м²/с²", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }], lines: [{ y: 0, n: "саармаг", c: "#16a34a" }] },
    cols: ["Тугалга, кг", "Нийт масс, кг", "Чиглэл", "2 м-ийн хугацаа, с", "v, м/с", "v·|v|, м²/с²"],
    reset() { home(); tS = 0; nrow = 0; pts.length = 0; cfg0 = cfg(); acc = 0; S.card(null); S.frame({ center: [0, 6.4, 0], w: 31, h: 17, dir: [0.2, 0.16, 1] }, 0); },
    onParam(k) { if (k === "who" || k === "bag") { if (run !== 1) home(); if (pts.length) { pts.length = 0; X.plotClear(); X.note("Нөхцөл өөрчлөгдлөө: график шинээр эхэлнэ."); } cfg0 = cfg(); } },
    onAction(k) { if (k === "back") { home(); return; } if (run === 1) return; home(); run = 1; X.step(0); },
    tick(dt) {
      if (run === 1) { acc += dt * (+X.p.rate || 1); let n = 0; while (acc >= HS && run === 1 && n++ < 4000) { step(); acc -= HS; } if (run !== 1) acc = 0; } else tS += dt;
      ag.position.set(0, y, 3); mA.set(0, y + 2.5, 3); const nw = Math.ceil(lead() / 10); for (let i = 0; i < 8; i++) wts[i].visible = i < nw; bag.visible = !!X.p.bag;
      for (let i = 0; i < 2; i++) { const d = divers[i]; d.position.y += (y + 0.4 - d.position.y) * Math.min(1, dt * 1.5); }
      const up = umb.geometry.attributes.position; up.setXYZ(0, 0.1, y + 1.3, 2.75); up.setXYZ(1, 2.0, 13.25, -1.2); up.needsUpdate = true;
      for (const b of bub) { const d = divers[b.userData.d], u = (b.userData.ph + tS * 0.11) % 1; b.position.set(d.position.x + Math.sin(u * 30 + b.userData.ph * 9) * 0.15, d.position.y + 1 + u * (SURF - d.position.y - 1), d.position.z + Math.cos(u * 23) * 0.15); }
      lastL += dt; if (lastL > 0.2) { lastL = 0; mk.set("Гүн " + Math.max(0, SURF - y - 1).toFixed(1) + " м · v = " + v.toFixed(2) + " м/с"); }
    },
    read() { const dep = Math.max(0, SURF - y - 1); return [["Нисэгчийн гүн", dep.toFixed(2), "м"], ["Босоо хурд (дээш +)", v.toFixed(3), "м/с"], ["Нийт масс", mass().toFixed(0), "кг"], ["Усны даралт", (101.3 + RHO * G0 * dep / 1e3).toFixed(0), "кПа"], ["Хаалга хоорондын хугацаа", t1 >= 0 && run === 1 ? (tRun - t1).toFixed(1) : "—", "с"], ["Хэмжилтийн тоо", nrow, ""]]; },
    busy: () => run === 1,
    snap: () => ({ tS }), load(s) { if (Number.isFinite(s.tS)) tS = s.tS; },
  };
} };

/* ======================= m10 — Сансрын станцын амьдрах орчин (агаарын баланс) =======================
   NASA BVAD (Baseline Values and Assumptions Document, 2018): хүн хоногт O₂ 0.82–0.84 кг хэрэглэж, CO₂ 1.04 кг ялгаруулна.
   ОУСС-ын даралтат эзлэхүүн 916 м³; CO₂-ын хэсгийн даралтын хязгаар 5.3 мм МУБ (0.7 кПа); CDRA шүүлтүүр, OGA электролизёр (дээд тал нь ~9 кг O₂/хоног), ус эргүүлэх 93 %.
   «Аполлон-13» (1970): сарны модульд 3 хүн, LiOH шүүлтүүр дутсан. Ургамлын бүтээмж — ойролцоо (1 м² ≈ 0.04 кг O₂/хоног). */
MODES.m10 = { title: "Сансрын станцын амьдрах орчин", scene: { unit: 1, hardware: true, sky: { mw: 0.5 }, fly: { max: 12 }, nearMax: 0.05, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, RG = 8.314, TK = 295, MMHG = 133.32, MC = 0.04401, MO = 0.032, VOL = { iss: 916, hab: 100, cap: 10 }, LEN = 11, FLOOR = -1.2;
  const earth = S.planet("earth", { r: 6371, pos: [0, -6371 - 415, 0], nav: false, label: false, pole: [1, 0.25, 0] }); hwSun(S);
  const mod = new T.Group(); R.add(mod); const hull = (r, mat) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, LEN, 48, 1, true, 110 * D2R, 230 * D2R), mat); m.rotation.z = Math.PI / 2; mod.add(m); return m; };
  const hm = h.M.alu.clone(); hm.side = T.DoubleSide; hull(2.3, hm); const wm = h.paint("#eceff2", 0.7).clone(); wm.side = T.DoubleSide; hull(2.22, wm);
  for (const sx of [1, -1]) { const c = new T.Mesh(new T.RingGeometry(0.62, 2.3, 48), wm); c.rotation.y = Math.PI / 2; c.position.x = sx * LEN / 2; mod.add(c); put(mod, h.cyl(0.9, 0.6, h.M.steel, { seg: 28, open: true }), sx * LEN / 2 + (sx > 0 ? 0.6 : 0), 0, 0, 0, 0, Math.PI / 2); }
  for (let i = 0; i < 9; i++) put(mod, h.box(1.18, 0.5, 2.4, h.paint(i % 2 ? "#d9dfe5" : "#e6eaee", 0.7)), -4.8 + i * 1.2, FLOOR - 0.5, -0.1);
  const dz = buildDragon(S); dz.rotation.z = -Math.PI / 2; dz.position.set(LEN / 2 + 0.75, 0, 0); mod.add(dz); put(mod, h.truss(7, 0.8, h.M.alu, 8), -1, 2.3, -1.2, -0.5, 0, 0); for (const sx of [1, -1]) put(mod, h.panel(9, 3, { cols: 9, rows: 3 }), -1 + sx * 5.2, 8.2, -4.6, -0.5, 0, 0);
  put(mod, h.lathe([[1.3, 0], [1.25, -0.5], [0.75, -1.1], [0, -1.2]], h.M.dark), -3.2, -2.2, 0.2); put(mod, h.cyl(1.36, 0.14, h.M.steel, { seg: 28 }), -3.2, -2.3, 0.2);
  // систем, тавилга (арын хана z = −1.3)
  const lab = (x, y, col) => put(mod, new T.Mesh(new T.PlaneGeometry(0.5, 0.2), basic(S, col)), x, y, -1.115);
  const rack = (x, col, n, d) => { const g = new T.Group(); put(g, h.box(1.12, 2.2, 0.55, h.paint(col, 0.6)), x, FLOOR, -1.4); put(g, h.box(0.95, 0.6, 0.03, h.M.dark), x, 0.25, -1.12); mod.add(g); return info(g, n, d); };
  const oga = rack(0.6, "#dbeafe", "Хүчилтөрөгч үүсгэгч (OGA)", "Усыг цахилгаанаар задалж (электролиз) хүчилтөрөгч гаргана: 2H₂O → 2H₂ + O₂. 1 кг O₂-д 1.125 кг ус, ~5.5 кВт·ц цахилгаан зарцуулна. Дээд бүтээмж ~9 кг/хоног."); lab(0.6, 0.95, 0x60a5fa); put(oga, h.cyl(0.16, 0.8, h.M.silver, { seg: 16 }), 0.35, -0.9, -1.05); put(oga, h.cyl(0.16, 0.8, h.M.silver, { seg: 16 }), 0.85, -0.9, -1.05);
  const cdra = []; for (let i = 0; i < 2; i++) { const g = rack(1.8 + i * 1.2, "#fee2e2", "CO₂ шүүлтүүр (CDRA) №" + (i + 1), "Цеолит эрдэс бүхий хоёр ор ээлжлэн CO₂-ыг шингээж, халаан вакуумд гаргана. Шингээх хурд нь агаар дахь CO₂-ын хэмжээтэй пропорциональ: 4 мм МУБ-д ~4.2 кг/хоног."); const l = lab(1.8 + i * 1.2, 0.95, 0xf87171); const fan = put(g, h.cyl(0.26, 0.06, h.M.steel, { seg: 6 }), 1.8 + i * 1.2, -0.5, -1.1, Math.PI / 2, 0, 0); cdra.push({ g, l, fan }); }
  const wrs = rack(4.2, "#e0f2fe", "Ус сэргээх систем (WRS)", "Шээс, хөлс, амьсгалын чийгийг нэрж, шүүж ундны ус болгоно — 93 % (2023 оноос 98 %) эргэлт. Усгүйгээр хүчилтөрөгч үүсгэгч ч ажиллахгүй."); lab(4.2, 0.95, 0x38bdf8); for (const dx of [-0.25, 0.25]) put(wrs, h.ball(0.22, h.M.silver), 4.2 + dx, -0.7, -1.0);
  const plantG = new T.Group(); mod.add(plantG); info(plantG, "Ургамлын тасалгаа", "Улаан, цэнхэр LED гэрэлд ногоо ургуулна. Фотосинтез: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂. Нэг хүний хүчилтөрөгчийг бүрэн хангахад ~20 м² талбай хэрэгтэй."); put(plantG, h.box(1.9, 1.5, 0.6, h.paint("#f1f5f9", 0.6)), -1.2, -0.6, -1.4); put(plantG, new T.Mesh(new T.PlaneGeometry(1.7, 0.1), basic(S, 0xff5cf0)), -1.2, 0.74, -1.09);
  const plants = []; for (let i = 0; i < 12; i++) { const p = put(plantG, h.cone(0.09, 0.32, h.paint(i % 3 ? "#22a04a" : "#57c26b", 0.8), { seg: 8 }), -2.0 + (i % 6) * 0.32, -0.5 + Math.floor(i / 6) * 0.55, -1.02); plants.push(p); } for (const y of [-0.52, 0.03]) put(plantG, h.box(1.8, 0.04, 0.3, h.M.alu), -1.2, y, -1.05);
  for (let i = 0; i < 2; i++) { const g = rack(-3.0 - i * 1.2, "#f3e8d8", "Унтлагын тасаг", "Утасны бүхээгийн хэмжээтэй хувийн өрөө: унтлагын уут, компьютер, агааржуулалтын сэнс. Жингүйдэлд агаар өөрөө холилдохгүй тул сэнсгүй бол унтаж буй хүний толгойн орчимд CO₂ «бөмбөлөг» үүснэ."); put(g, h.tank(0.24, 1.5, h.paint(i ? "#15803d" : "#1d4ed8", 0.8)), -3.0 - i * 1.2, -0.95, -1.0); }
  put(mod, h.box(1.3, 0.06, 0.7, h.paint("#cbd5e1", 0.5)), -1.2, FLOOR + 0.85, 0.5); put(mod, h.cyl(0.05, 0.85, h.M.steel, { seg: 8 }), -1.2, FLOOR, 0.5); put(mod, h.box(1.3, 0.1, 0.55, h.M.dark), 3.4, FLOOR + 0.02, 0.4); put(mod, h.box(0.06, 1.0, 0.5, h.M.steel), 4.0, FLOOR, 0.4);
  for (const z of [-1.1, 1.0]) put(mod, h.cyl(0.02, LEN - 1, h.paint("#facc15", 0.5), { seg: 8 }), -LEN / 2 + 0.5, FLOOR + 0.1, z, 0, 0, -Math.PI / 2);
  const CREW = [[-1.7, FLOOR, 0.9, 2.6, "#1d4ed8"], [-0.7, FLOOR, 0.95, -2.6, "#b91c1c"], [3.4, FLOOR + 0.12, 0.4, 1.57, "#0f766e"], [1.2, -0.9, 0.1, 3.14, "#7c3aed"], [2.4, -0.7, 0.5, 2.5, "#c2410c"], [-3.6, -0.8, 0.3, 2.9, "#0369a1"], [0.0, -0.2, 0.9, -0.5, "#a16207"]], crew = [];
  for (const [x, y, z, ry, c] of CREW) { const i = crew.length, p = human(S, h.paint(c, 0.7), { pose: ["relax", "relax", "run", "float", "float", "relax", "float"][i], seed: i + 1 }); p.position.set(x, y, z); p.rotation.y = ry; p.userData.y0 = y; mod.add(p); crew.push(p); }
  const alarm = put(mod, new T.Mesh(new T.SphereGeometry(0.1, 14, 10), basic(S, 0x22c55e)), 0, 1.3, -1.25);
  const NPT = S.lo ? 50 : 110, ppos = new Float32Array(NPT * 3), pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(ppos, 3)); const pmat = new T.PointsMaterial({ color: 0x9fd8ff, size: 0.085, transparent: true, opacity: 0.9, depthWrite: false }), air = flag(new T.Points(pg, pmat)); air.frustumCulled = false; air.renderOrder = 7; mod.add(air);
  const pu = new Float32Array(NPT), pj = new Float32Array(NPT * 2); for (let i = 0; i < NPT; i++) { pu[i] = S.rnd(); pj[i * 2] = (S.rnd() - 0.5) * 0.5; pj[i * 2 + 1] = S.rnd() * 1.6 - 0.7; }
  const cA = new T.Color(0x9fd8ff), cB = new T.Color(0xff7a2f), am = new T.Vector3(0, 1.75, -1.25), mAl = S.mark(() => am, "", { color: "#86efac" });
  let pc = 3 * MMHG, po = 21300, tH = 0, lioh = 0, water = 400, pPrev = pc, tPrev = 0, rateM = 0, lastP = -1, nrow = 0, dead = false, noScr = null, lastL = 0;
  const Vm = () => VOL[X.p.vol] || 916, nc = () => clamp(Math.round(+X.p.crew || 6), 1, 7), ns = () => clamp(+X.p.scr || 0, 0, 2), kc = () => RG * TK / (MC * Vm()), ko = () => RG * TK / (MO * Vm());
  const state = () => { const m = pc / MMHG, o = po / 1e3; return dead ? "баг ухаан алдсан" : m > 30 || o < 13 ? "амь насанд аюултай" : m > 15 || o < 16 ? "амьсгаадах, сэтгэх чадвар буурах" : m > 7.6 ? "толгой өвдөх, ядрах" : m > 5.3 || o < 19.5 ? "хязгаараас хэтэрсэн" : o > 23.5 ? "галын аюул (O₂ их)" : "хэвийн"; };
  const fresh = () => { pc = 3 * MMHG; po = 21300; lioh = 0; dead = false; pPrev = pc; tPrev = tH; rateM = 0; };
  S.clock.text = () => "Өнгөрсөн: " + fmt.num(tH, 4) + " ц<small>" + state() + "</small>";
  S.target({ k: "hab", n: "Амьдрах модуль", pos: [0, 0, 0], r: 5.5 }); pickInfo(S, () => X.step(0));
  function sim(dh) { // dh — цаг
    const d = dh / 24, m = pc / MMHG, pl = +X.p.pl || 0, prod = nc() * 1.04, scr = ns() * 4.2 * (m / 4), plc = pl * 0.055 * clamp(m, 0, 1); let li = 0; if (lioh > 0) { li = Math.min(lioh / d, 8 * (m / 4)); lioh = Math.max(0, lioh - li * d); }
    pc = Math.max(0, pc + (prod - scr - plc - li) * d * kc()); const og = (+X.p.oga || 0) / 100 * 9.2; po = Math.max(0, po + (og + pl * 0.04 - nc() * 0.84) * d * ko()); water = Math.max(0, water - (og * 1.125 + nc() * 3.8 * 0.07) * d); tH += dh;
    if (tH - tPrev >= 1) { rateM = (pc - pPrev) / MMHG / (tH - tPrev); pPrev = pc; tPrev = tH; if (ns() === 0 && lioh <= 0 && pl === 0 && rateM > 0) noScr = { r: rateM, n: nc(), V: Vm() }; }
    if (pc / MMHG > 60 || po < 10000) { if (!dead) X.note("Агаар амьсгалахад тохиромжгүй боллоо — баг ухаан алдав. «Агаарыг сэргээх» дарж дахин эхэл."); dead = true; } }
  return {
    goal: "Битүү станцад багийн амьсгалах <b>агаарын балансыг</b> удирдана. CO₂ шүүлтүүрийг унтрааж нүүрсхүчлийн хийн хэсгийн даралт хэрхэн өсөхийг хэмжин <b>нэг хүний ялгаруулах CO₂-ыг</b> тооцож, баг, эзлэхүүн, шүүлтүүр, хүчилтөрөгч үүсгэгч, ургамал агаарын найрлагад хэрхэн нөлөөлөхийг судална.",
    kit: ["Амьдрах модулийн зүсэлт: хүчилтөрөгч үүсгэгч (OGA), CO₂ шүүлтүүр ×2 (CDRA), ус сэргээх систем, ургамлын тасалгаа, унтлагын тасаг", "1–7 хүний баг, залгаатай хөлөг", "Хийн шинжлүүр: CO₂ (мм МУБ), O₂ (кПа); дохиоллын гэрэл", "Нөөцийн LiOH шүүлтүүрийн сав, усны сав (400 л)"],
    theory: "Хүн хоногт ~<b>0.84 кг O₂</b> хэрэглэж, ~<b>1.04 кг CO₂</b> ялгаруулна. Битүү эзлэхүүнд хийн хэсгийн даралт идеал хийн хуулиар: <b>p = (m / M)·R·T / V</b>. 916 м³-т 1 кг CO₂ даралтыг 0.46 мм МУБ-аар өсгөнө; 10 м³-ийн капсулд 42 мм МУБ-аар!<br>CO₂-ын хязгаар 5.3 мм МУБ (агаарын 0.7 %); 7.6-аас дээш толгой өвдөж, 30-аас дээш амь насанд аюултай. O₂ дутахаас хамаагүй өмнө CO₂ хордуулна.<br>Шүүлтүүрийн шингээх хурд CO₂-ын хэмжээтэй пропорциональ тул тэнцвэрийн түвшин тогтоно: <b>p<sub>тэнцвэр</sub> ∝ багийн тоо / шүүлтүүрийн тоо</b>.<br>O₂-г усны электролизоор нөхнө (2H₂O → 2H₂ + O₂). Ургамал CO₂-ыг шингээж O₂ гаргах боловч нэг хүнд ~20 м² талбай хэрэгтэй.",
    safety: "Агаарыг төгс холилдсон гэж үзсэн (бодитоор сэнсгүй бол CO₂ орон нутагт хуримтлагдана). Шүүлтүүр, ургамлын бүтээмж ойролцоо; даралт, чийг, температурын зохицуулалтыг оруулаагүй. Хүний биеийн хариу урвалын босгууд ерөнхий утга.",
    steps: ["Модулийн дотор нисэж систем бүр дээр дарж үүргийг нь унш.", "CO₂ шүүлтүүрийг «унтраалттай» болгож pCO₂-ын өсөлтийг ажигла; 3–4 цаг тутам «Хэмжилтийг бүртгэх».", "Багийн тоог өөрчилж өсөлтийн хурдыг харьцуул (хурд ∝ багийн тоо).", "Шүүлтүүрийг 1, 2 болгож тэнцвэрийн түвшнийг ол; LiOH сав тавьж үз.", "Эзлэхүүнийг 10 м³ капсул болгож «Аполло-13»-ын нөхцөлийг туршаад, хүчилтөрөгч үүсгэгчийн чадлыг багт тааруул."],
    params: [
      { k: "crew", n: "Багийн тоо", u: "хүн", min: 1, max: 7, step: 1, v: 6 },
      { k: "scr", n: "CO₂ шүүлтүүр (CDRA)", opts: [[2, "2 ажиллаж байна"], [1, "1 ажиллаж байна"], [0, "Унтраалттай"]], v: 2 },
      { k: "oga", n: "Хүчилтөрөгч үүсгэгчийн чадал", u: "%", min: 0, max: 100, step: 5, v: 55 },
      { k: "pl", n: "Ургамлын талбай", u: "м²", min: 0, max: 60, step: 5, v: 0 },
      { k: "vol", n: "Агаарын эзлэхүүн", opts: [["iss", "ОУСС — 916 м³"], ["hab", "Сарны баазын модуль — 100 м³"], ["cap", "Капсул — 10 м³"]], v: "iss" },
      { k: "rate", n: "Цагийн хурд", opts: [[1, "1 с = 1 цаг"], [0.1667, "1 с = 10 мин"], [6, "1 с = 6 цаг"]], v: 1 },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "lioh", n: "LiOH сав тавих", icon: "flask" }, { k: "fresh", n: "Агаарыг сэргээх", icon: "reset" }],
    chart: { x: "Хугацаа, цаг", y: "pCO₂, мм МУБ", type: "line", series: [{ n: "pCO₂(t)", c: "#e11d48" }], lines: [{ y: 5.3, n: "хязгаар 5.3", c: "#f59e0b" }] },
    cols: ["t, ц", "Баг", "V, м³", "Шүүлтүүр", "pCO₂, мм МУБ", "Өсөлт, мм МУБ/ц", "pO₂, кПа", "Төлөв"],
    reset() { fresh(); tH = 0; tPrev = 0; water = 400; lastP = -1; nrow = 0; noScr = null; S.card(null); S.frame({ center: [0.3, -0.2, 0], w: 12.5, h: 5.6, dir: [0.12, 0.45, 1] }, 0); },
    onParam(k) { if (k === "scr") X.step(1); else if (k === "crew") X.step(2); else if (k === "vol") { X.step(4); pPrev = pc; tPrev = tH; } },
    onAction(k) {
      if (k === "fresh") { fresh(); return; } if (k === "lioh") { lioh += 0.9; X.step(3); X.note("LiOH сав тавигдлаа: 0.9 кг CO₂ шингээх чадалтай (2LiOH + CO₂ → Li₂CO₃ + H₂O)."); return; }
      X.row([+tH.toFixed(1), nc(), Vm(), ns() + (lioh > 0 ? " + LiOH" : ""), +(pc / MMHG).toFixed(2), +rateM.toFixed(3), +(po / 1e3).toFixed(2), state()]); nrow++;
      if (nrow >= 4 && noScr) { const per = noScr.r * MMHG * 24 / (RG * TK / (MC * noScr.V)) / noScr.n; X.result("Шүүлтүүргүй үед pCO₂ <b>" + noScr.r.toFixed(3) + " мм МУБ/ц</b> хурдаар өсөв (" + noScr.n + " хүн, " + noScr.V + " м³). Идеал хийн хуулиар энэ нь нэг хүнд хоногт <b>" + per.toFixed(2) + " кг CO₂</b> — лавлах утга 1.04 кг. Өсөлтийн хурд багийн тоонд шууд, эзлэхүүнд урвуу пропорциональ: 10 м³-ийн капсулд 3 хүн хязгаарт цаг хүрэхгүй хугацаанд хүрнэ («Аполло-13»). Шүүлтүүр ажиллахад түвшин p ∝ баг / шүүлтүүр гэсэн тэнцвэрт тогтоно. O₂ өдөрт ердөө ~0.4 кПа-аар буурдаг тул битүү орчинд хамгийн түрүүнд <b>CO₂</b> аюул учруулна."); }
    },
    tick(dt) {
      if (!dead) { let rem = dt * (+X.p.rate || 1); while (rem > 1e-9) { const d = Math.min(rem, 0.05); rem -= d; sim(d); if (dead) break; } }
      const m = pc / MMHG, step = Vm() < 50 ? 0.1 : 0.5, pi = Math.floor(tH / step); if (pi !== lastP) { lastP = pi; X.plot(0, +tH.toFixed(2), +m.toFixed(2)); }
      const n = nc(), k = clamp((m - 2) / 10, 0, 1); for (let i = 0; i < crew.length; i++) { const c = crew[i]; c.visible = i < n; if (i > 2) c.position.y = c.userData.y0 + 0.05 * Math.sin(S.t * 0.6 + i); c.rotation.z = dead ? 1.2 : m > 15 ? 0.25 * Math.sin(S.t * 0.8 + i) : 0; }
      const np = Math.min(12, Math.ceil((+X.p.pl || 0) / 5)); for (let i = 0; i < 12; i++) plants[i].visible = i < np; plantG.visible = true;
      for (let i = 0; i < 2; i++) { const on = i < ns(); cdra[i].l.material.color.setHex(on ? 0x4ade80 : 0x475569); if (on) cdra[i].fan.rotation.y += dt * 6; }
      pmat.color.copy(cA).lerp(cB, k); for (let i = 0; i < NPT; i++) { const u = (pu[i] + S.t * 0.035) % 1, a = u * TAU; ppos[i * 3] = Math.cos(a) * 4.6 + pj[i * 2] * 0.6; ppos[i * 3 + 1] = Math.sin(a) * 0.75 + 0.05 + pj[i * 2] * 0.5; ppos[i * 3 + 2] = pj[i * 2 + 1] * 0.9 - 0.2; } pg.attributes.position.needsUpdate = true;
      const bad = m > 5.3 || po < 19500 || po > 23500; alarm.material.color.setHex(bad ? (Math.sin(S.t * 8) > 0 ? 0xef4444 : 0x450a0a) : 0x22c55e);
      lastL += dt; if (lastL > 0.25) { lastL = 0; mAl.set("CO₂ " + m.toFixed(1) + " мм МУБ · O₂ " + (po / 1e3).toFixed(1) + " кПа"); } earth.spin(S.t * 0.02);
    },
    read() { const og = (+X.p.oga || 0) / 100 * 9.2, m = pc / MMHG; return [["pCO₂", m.toFixed(2), "мм МУБ"], ["pCO₂-ын өсөлт (сүүлийн цаг)", rateM.toFixed(3), "мм МУБ/ц"], ["pO₂", (po / 1e3).toFixed(2), "кПа"], ["O₂: үүсгэх / хэрэглэх", og.toFixed(1) + " / " + (nc() * 0.84).toFixed(1), "кг/хоног"], ["Усны нөөц", fmt.num(water, 3), "л"], ["Цахилгаан (OGA + CDRA)", (og * 5.5 / 24 + ns() * 0.9).toFixed(1), "кВт"]]; },
    busy: () => false,
    snap: () => ({ pc, po, tH, lioh, water, dead }), load(s) { if ([s.pc, s.po, s.tH, s.lioh, s.water].every(Number.isFinite)) { pc = clamp(s.pc, 0, 2e4); po = clamp(s.po, 0, 4e4); tH = Math.max(0, s.tH); lioh = Math.max(0, s.lioh); water = clamp(s.water, 0, 400); dead = !!s.dead; pPrev = pc; tPrev = tH; } },
  };
} };

L.sim("sfx", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
