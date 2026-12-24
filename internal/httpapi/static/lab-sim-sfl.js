/* surgalt.mn — сансар судлалын хөдөлгүүр «sfl»: «Сансрын нислэг ба инженерчлэл» салбарын эхний 10 лаборатори (spaceflight-1 … spaceflight-10).
   Kit: lab-sim-spk.js (window.SGSpace). Техникийн загварууд S.hw-ийн эд ангиар угсрагдсан.
     m01 — пуужингийн бүтэц (шат, сав, хөдөлгүүр; Циолковскийн Δv)   m06 — геостационар тойрог зам (уртрагийн шилжилт → 35 786 км)
     m02 — пуужингийн хөдөлгөөн (хөөргөлтийн телеметр, алдагдал)       m07 — эргэдэг станц (зохиомол таталцал a = ω²R, Кориолис)
     m03 — сансрын хөлгийн бүтэц (нарны зайн чадал: cos θ, 1/d²)       m08 — ОУСС (агаарын үрэлтээр өндөр алдах, тойрог замаа өргөх)
     m04 — хиймэл дагуулын бүтэц (урвалын дугуй, өнцгийн импульс)      m09 — навигаци (гариг хоорондын Хоманы шилжилт, хөөргөх цонх)
     m05 — хиймэл дагуулын тойрог зам (Кеплерийн 3-р хууль, маневр)    m10 — сансрын холбоо (алсын холбооны антенн, 1/d², саатал)
   Тоон өгөгдөл: NASA / SpaceX / Роскосмосын нийтэд зарласан техникийн үзүүлэлт (масс, Isp, түлхэлт), IAU-гийн тогтмолууд. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const G0 = 9.80665, MU = 3.986004418e14, RE = 6371e3, WE = TAU / 86164.1; // Дэлхий: μ (м³/с²), дундаж радиус (м), эргэлтийн өнцөг хурд (рад/с)
const MODES = {};

/* ======================= нийтлэг туслахууд ======================= */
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
  const u = { uC1: { value: new T.Color(o.g1 || "#8a7a5c") }, uC2: { value: new T.Color(o.g2 || "#5f7340") }, uFog: { value: c1.clone() }, uL: { value: o.light ?? 1 }, uR: { value: RR * 0.98 }, uK: { value: o.k || 1 }, uF: { value: o.fog ?? RR * 0.8 }, uSite: { value: o.site || 0 } };
  const gm = new T.ShaderMaterial({ uniforms: u, defines: { OCT: S.lo ? 3 : 5 }, transparent: true,
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uFog; uniform float uL; uniform float uR; uniform float uK; uniform float uF; uniform float uSite; varying vec3 vW; varying vec3 vP;\n" + GL.NOISE +
      "float dseg(vec2 p, vec2 a, vec2 b, out float t){ vec2 pa = p - a, ba = b - a; t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * t); }\n" +
      "void main(){ vec2 p = vW.xy; float d = length(vP); float rr = length(p) / uR; float n = fbm(vec3(p * 0.0011 * uK, 1.0)); float n2 = fbm(vec3(p * 0.021 * uK, 5.0)); float n3 = vnoise(vec3(p * 1.7, 9.0)); float n4 = fbm(vec3(p * 0.00006 * uK, 3.0));\n" +
      "  vec3 c = mix(uC1, uC2, smoothstep(0.3, 0.7, n * 0.6 + n4 * 0.5)) * (0.72 + 0.56 * n2) * (0.88 + 0.24 * n3 * (1.0 - smoothstep(6.0, 80.0, d)));\n" +
      "  if (uSite > 0.0) { vec2 q = vec2(p.x, -p.y) / uSite; float ql = length(q), nearK = 1.0 - smoothstep(uSite * 6.0, uSite * 45.0, d), ew = 0.004 + d / uSite * 0.0025, tt;\n" +
      "    float sd = dot(q, vec2(-0.62, -0.78)) - 5.6 + 1.5 * (n - 0.5) + 0.2 * (n2 - 0.5);\n" +
      "    if (sd < 0.05 && ql > 0.85 && d < 2500.0) { float sc = smoothstep(0.48, 0.7, fbm(vec3(p * 0.07, 2.0))); c = mix(c, c * vec3(0.5, 0.66, 0.42), sc * 0.5 * (1.0 - smoothstep(200.0, 2500.0, d)));\n" +
      "      if (d < 420.0) { float bush = smoothstep(0.6, 0.82, vnoise(vec3(p * 0.42, 4.0))); c = mix(c, vec3(0.035, 0.06, 0.028), bush * (0.35 + 0.65 * sc) * 0.8 * (1.0 - smoothstep(40.0, 420.0, d))); } }\n" +
      "    vec3 sand = vec3(0.36, 0.31, 0.22) * (0.8 + 0.4 * n2); c = mix(c, sand, (1.0 - smoothstep(0.9, 1.3 + 0.3 * n2, ql)) * 0.9);\n" +
      "    float dc = dseg(q, vec2(-0.56, 0.455), vec2(-3.75, 3.03), tt); c = mix(c, vec3(0.30, 0.27, 0.21) * (0.8 + 0.4 * n2), (1.0 - smoothstep(0.15, 0.15 + ew * 2.0, dc)) * (0.3 + 0.7 * smoothstep(0.03, 0.05, dc)) * 0.95);\n" +
      "    float da = min(abs(ql - 1.13), min(dseg(q, vec2(0.6, 0.957), vec2(2.6, 9.5), tt), dseg(q, vec2(0.98, -0.56), vec2(6.2, -2.0), tt)));\n" +
      "    c = mix(c, vec3(0.045) * (0.85 + 0.3 * n3), 1.0 - smoothstep(0.042, 0.042 + ew, da)); c = mix(c, vec3(0.5), (1.0 - smoothstep(0.0012, 0.0012 + ew * 0.22, da)) * nearK * 0.6);\n" +
      "    c = mix(c, vec3(0.42, 0.37, 0.27) * (0.85 + 0.3 * n2), smoothstep(-0.8, -0.2, sd));\n" +
      "    if (sd > -0.04) { vec3 sea = mix(vec3(0.03, 0.14, 0.15), vec3(0.008, 0.04, 0.085), smoothstep(0.0, 3.0, sd)) * (0.85 + 0.3 * fbm(vec3(p * 0.02, 7.0))); c = mix(c, sea, smoothstep(-0.03, 0.04, sd));\n" +
      "      float foam = smoothstep(-0.02, 0.03, sd) * (1.0 - smoothstep(0.05, 0.22, sd)) * (0.4 + 0.6 * n2); c = mix(c, vec3(0.75), foam * 0.6 * (1.0 - smoothstep(uSite * 20.0, uSite * 90.0, d))); } }\n" +
      "  c *= uL; float fog = max(smoothstep(uF * 0.04, uF, d), smoothstep(0.3, 0.95, rr)); c = mix(c, uFog, fog * 0.92);\n" +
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

/* ---- пуужингийн өгөгдөл ба загвар ----
   Falcon 9 Block 5 (SpaceX хэрэглэгчийн гарын авлага, 2021): 1-р шат түлш 411 т, хуурай 22.2 т, Merlin 1D ×9 7 607 кН; 2-р шат 107.5 т / 4 т, Isp 348 с.
   Saturn V (NASA SP-4206, AS-506): S-IC 2 160 т / 130 т, F-1 ×5 35 100 кН; S-II 456 т / 40.1 т; S-IVB 109.5 т / 13.5 т; J-2 Isp 421 с.
   Союз-2.1б (ЦСКБ-Прогресс): хажуугийн блок 39.16 т / 3.78 т ×4; төв блок 90.1 т / 6.55 т; 3-р шат 25.4 т / 2.36 т, РД-0124 Isp 359 с.
   Isp — нислэгийн дундаж (далайн түвшин → вакуум). Союзын эхний үе шат: 4 хажуугийн блок + төв блокийн 118 с-ийн зарцуулалт (хялбаршуулсан). */
const ROCKETS = {
  f9: { n: "Falcon 9 (АНУ, 2010–)", payMax: 22800, need: 9.2, dest: "нам тойрог зам (LEO)", H: 71.5, stages: [
      { n: "1-р шат", d: 3.66, len: 41.2, il: 6.5, dry: 22200, prop: 411000, isp: 311, thrust: 7607, eng: 9, er: 0.46, el: 1.4, en: "Merlin 1D × 9", fuel: "керосин (RP-1) + шингэн хүчилтөрөгч", legs: true },
      { n: "2-р шат", d: 3.66, len: 9.5, il: 0, dry: 4000, prop: 107500, isp: 348, thrust: 981, eng: 1, er: 1.2, el: 3.0, en: "Merlin Vacuum × 1", fuel: "керосин (RP-1) + шингэн хүчилтөрөгч" }],
    top: { k: "fair", d: 5.2, len: 13.1, m: 1700 } },
  sat5: { n: "Saturn V (АНУ, 1967–1973)", payMax: 48600, need: 12.4, dest: "Сар руу чиглэх зам (LEO + TLI)", H: 111, stages: [
      { n: "1-р шат S-IC", d: 10.1, len: 38, il: 5.5, dry: 130000, prop: 2160000, isp: 285, thrust: 35100, eng: 5, er: 1.85, el: 3.2, en: "F-1 × 5", fuel: "керосин (RP-1) + шингэн хүчилтөрөгч", fins: true },
      { n: "2-р шат S-II", d: 10.1, len: 19.4, il: 5.5, d2: 6.6, dry: 40100, prop: 456100, isp: 421, thrust: 5141, eng: 5, er: 1.0, el: 3.0, en: "J-2 × 5", fuel: "шингэн устөрөгч + шингэн хүчилтөрөгч" },
      { n: "3-р шат S-IVB", d: 6.6, len: 17.8, il: 0, dry: 13500, prop: 109500, isp: 421, thrust: 1033, eng: 1, er: 1.0, el: 3.0, en: "J-2 × 1", fuel: "шингэн устөрөгч + шингэн хүчилтөрөгч" }],
    top: { k: "apollo", d: 3.9, m: 4000 } },
  soyuz: { n: "Союз-2.1б (ОХУ, 2006–)", payMax: 8200, need: 9.2, dest: "нам тойрог зам (LEO)", H: 48, stages: [
      { n: "Хажуугийн 4 блок (+ төв блок, 118 с)", boost: { n: 4, d: 2.68, len: 19.6 }, d: 2.95, len: 0, il: 0, dry: 15136, prop: 193840, isp: 300, thrust: 4146, eng: 4, er: 0.36, el: 1.1, en: "РД-107А × 4 (+ РД-108А)", fuel: "керосин + шингэн хүчилтөрөгч" },
      { n: "Төв блок (2-р шат)", d: 2.95, len: 27.8, il: 1.5, d2: 2.66, dry: 6545, prop: 52900, isp: 319, thrust: 990, eng: 4, er: 0.36, el: 1.1, en: "РД-108А (4 камер)", fuel: "керосин + шингэн хүчилтөрөгч", open: true },
      { n: "3-р шат (блок И)", d: 2.66, len: 6.7, il: 0, dry: 2355, prop: 25400, isp: 359, thrust: 294, eng: 4, er: 0.3, el: 1.2, en: "РД-0124 (4 камер)", fuel: "керосин + шингэн хүчилтөрөгч" }],
    top: { k: "fair", d: 4.11, len: 11.4, m: 1700 } },
};
const stageCalc = (sp, i, pay) => { let above = pay + (sp.top.m || 0); for (let j = i + 1; j < sp.stages.length; j++) above += sp.stages[j].dry + sp.stages[j].prop;
  const s = sp.stages[i], m0 = s.dry + s.prop + above, mf = m0 - s.prop, ve = s.isp * G0; return { m0, mf, ve, dv: ve * Math.log(m0 / mf), tw: (s.thrust * 1e3) / (m0 * G0), tb: (s.prop * ve) / (s.thrust * 1e3) }; };
function engines(S, G, n, r, er, el, y) { const h = S.hw, T = S.T, eg = new T.Group(); eg.position.y = y; G.add(eg);
  const ps = n === 1 ? [[0, 0]] : n === 4 ? [[1, 1], [1, -1], [-1, 1], [-1, -1]].map((p) => [p[0] * r * 0.36, p[1] * r * 0.36]) : n === 5 ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map((p) => [p[0] * r * 0.62, p[1] * r * 0.62]) : [[0, 0]].concat([...Array(8)].map((_, i) => [Math.cos(i * TAU / 8) * r * 0.72, Math.sin(i * TAU / 8) * r * 0.72]));
  for (const [x, z] of ps) { put(eg, h.nozzle(er * 0.28, er, el * 0.82), x, 0, z); put(eg, h.cyl(er * 0.34, el * 0.3, h.M.steel), x, 0, z); put(eg, h.ball(er * 0.4, h.M.steel), x, el * 0.3, z); }
  return eg; }
function buildRocket(S, sp) {
  const T = S.T, h = S.hw, g = new T.Group(), shellM = h.M.white.clone(), darkM = h.M.dark.clone(), LOX = h.paint("#6fa8e8", 0.4), FUEL = h.paint("#d86a32", 0.4), mov = [], stg = [];
  shellM.side = T.DoubleSide;
  const reg = (G, ex) => { G.userData.p0 = G.position.clone(); G.userData.ex = new T.Vector3(...ex); mov.push(G); return G; };
  let y = sp.stages[0].el * 0.82, vi = 0; const gap = sp.H * 0.16;
  sp.stages.forEach((s, i) => {
    const G = new T.Group(), r = s.d / 2; G.position.y = y; g.add(G); stg.push(G);
    info(G, s.n, "Хөдөлгүүр: <b>" + s.en + "</b>, түлхэлт " + fmt.num(s.thrust, 4) + " кН.<br>Түлш: " + s.fuel + " — " + fmt.num(s.prop / 1e3, 4) + " т.<br>Хуурай масс " + fmt.num(s.dry / 1e3, 3) + " т; хувийн импульс I<sub>sp</sub> = " + s.isp + " с (v<sub>e</sub> = " + fmt.num(s.isp * G0, 4) + " м/с).");
    if (s.boost) { // хажуугийн блокууд: тус бүр гадагш салдаг
      const bo = s.boost, br = bo.d / 2, R0 = sp.stages[1].d / 2;
      for (let k = 0; k < bo.n; k++) { const a = k * TAU / bo.n + TAU / 8, BG = new T.Group(), cx = Math.cos(a), cz = Math.sin(a); BG.position.set(cx * (R0 + br * 0.82), 0, cz * (R0 + br * 0.82)); G.add(BG); reg(BG, [cx * gap * 0.7, -gap * 0.15, cz * gap * 0.7]);
        const tilt = new T.Group(); tilt.rotation.set(-cz * 0.065, 0, cx * 0.065); BG.add(tilt);
        put(tilt, h.cyl(br, bo.len * 0.55, shellM, { r2: br * 0.72 })); put(tilt, h.cyl(br * 0.72, bo.len * 0.33, shellM, { r2: br * 0.3 }), 0, bo.len * 0.55, 0); put(tilt, h.cone(br * 0.3, bo.len * 0.12, h.paint("#d9dde2")), 0, bo.len * 0.88, 0);
        put(tilt, h.cyl(br * 1.01, 0.5, darkM), 0, bo.len * 0.2, 0); put(tilt, h.tank(br * 0.6, bo.len * 0.36, LOX), 0, bo.len * 0.45, 0); put(tilt, h.tank(br * 0.82, bo.len * 0.34, FUEL), 0, bo.len * 0.08, 0);
        engines(S, tilt, 4, br, s.er, s.el, 0); put(tilt, h.box(0.1, 1.6, 1.1, h.M.alu), cx * br * 1.15, 0.2, cz * br * 1.15, 0, -a, 0); }
      reg(G, [0, 0, 0]); return; // өндөр нэмэхгүй (төв блоктой зэрэгцээ)
    }
    reg(G, [0, vi * gap, 0]); vi++;
    put(G, h.cyl(r, s.len, shellM)); put(G, h.cyl(r * 1.004, s.len * 0.018, darkM), 0, s.len * 0.42, 0); put(G, h.cyl(r * 1.004, s.len * 0.012, darkM), 0, s.len * 0.97, 0);
    put(G, h.tank(r * 0.93, s.len * 0.36, FUEL), 0, s.len * 0.04, 0); put(G, h.tank(r * 0.93, s.len * 0.5, LOX), 0, s.len * 0.45, 0);
    put(G, h.cyl(r * 0.98, 0.25, h.M.steel), 0, 0, 0); engines(S, G, s.eng, r, s.er, s.el, 0);
    if (s.il) { const m = s.open ? h.truss(s.il, 1, h.M.steel, 2) : h.cyl(r, s.il, i === 0 && !s.fins ? darkM : shellM, { r2: (s.d2 || s.d) / 2, open: true }); if (s.open) m.scale.set(r * 1.7, 1, r * 1.7); put(G, m, 0, s.len, 0); }
    if (s.legs) for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8, cx = Math.cos(a), cz = Math.sin(a);
      put(G, h.box(0.5, 9.5, 0.9, darkM), cx * (r + 0.22), 0.3, cz * (r + 0.22), 0, -a, 0); put(G, h.box(1.4, 0.12, 1.2, h.M.alu), cx * (r + 0.75), s.len + s.il * 0.72, cz * (r + 0.75), 0, -a, 0); }
    if (s.fins) for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8, cx = Math.cos(a), cz = Math.sin(a); put(G, h.cone(1.9, 7.5, shellM), cx * (r + 0.3), -1.2, cz * (r + 0.3)); put(G, h.box(2.6, 3.6, 0.2, h.M.alu), cx * (r + 2.2), -0.8, cz * (r + 2.2), 0, -a, 0); }
    if (s.fins) for (let k = 0; k < 4; k++) put(G, h.box(r * 0.9, s.len * 0.2, 0.04, darkM), Math.cos(k * TAU / 4) * r * 1.002, s.len * 0.62, Math.sin(k * TAU / 4) * r * 1.002, 0, -k * TAU / 4 + Math.PI / 2, 0);
    y += s.len + s.il;
  });
  // толгой хэсэг
  const top = new T.Group(); top.position.y = y; g.add(top); reg(top, [0, vi * gap, 0]); const tp = sp.top, r0 = sp.stages[sp.stages.length - 1].d / 2; let pay = null;
  if (tp.k === "fair") {
    const fr = tp.d / 2, prof = [[r0, 0], [fr, tp.len * 0.1]]; for (let i = 0; i <= 10; i++) { const s = i / 10; prof.push([fr * Math.sqrt(Math.max(0, 1 - Math.pow(s, 2.2))) + 0.02, tp.len * (0.55 + 0.45 * s)]); }
    for (const sg of [0, 1]) { const m = new T.Mesh(new T.LatheGeometry(prof.map((q) => new T.Vector2(q[0], q[1])), 28, sg * Math.PI, Math.PI), shellM); const FG = new T.Group(); FG.add(m); top.add(FG); reg(FG, [0, gap * 0.25, (sg ? -1 : 1) * tp.d * 1.5]);
      info(FG, "Толгойн бүрхүүл (обтекатель)", "Агаарын нягт давхаргаар гарах үед ачааг аэродинамик ачаалал, халалтаас хамгаална. ~110 км өндөрт хоёр хуваагдан хаягдана. Масс ≈ " + fmt.num(tp.m / 1e3, 2) + " т."); }
    pay = new T.Group(); pay.position.y = tp.len * 0.12; top.add(pay); reg(pay, [0, gap * 0.25, 0]);
    put(pay, h.cyl(r0 * 0.75, 0.6, h.M.alu, { r2: fr * 0.32 })); put(pay, h.box(fr * 0.8, tp.len * 0.3, fr * 0.8, h.M.foil), 0, 0.6, 0); put(pay, h.panel(fr * 0.75, tp.len * 0.28), 0, 0.6 + tp.len * 0.15, fr * 0.46); put(pay, h.panel(fr * 0.75, tp.len * 0.28), 0, 0.6 + tp.len * 0.15, -fr * 0.46);
    put(pay, h.dish(fr * 0.36, fr * 0.12), 0, 0.62 + tp.len * 0.3, 0); put(pay, h.cyl(0.05, 0.5, h.M.steel), 0, 0.62 + tp.len * 0.3, 0);
    info(pay, "Ашигт ачаа (хиймэл дагуул)", "Пуужингийн зорилго — энэ ачааг тойрог замд хүргэх. Нийт хөөрөх массын ердөө 2–4 %-ийг эзэлнэ; үлдсэн нь түлш ба хаягдах шатууд.");
  } else {
    const sla = put(top, h.cyl(r0, 8.5, shellM, { r2: 1.95, open: true })); info(sla, "Сарны модулийн хайрцаг (SLA)", "Конус адаптер. Дотор нь Сарны буух модуль (LM) эвхэгдэж байрлана.");
    pay = new T.Group(); pay.position.y = 8.5; top.add(pay); reg(pay, [0, gap * 0.3, 0]);
    put(pay, h.cyl(1.95, 4.0, h.M.silver)); put(pay, h.nozzle(0.3, 1.2, 2.6), 0, 0, 0); put(pay, h.cone(1.95, 3.3, h.M.silver), 0, 4.0, 0); for (let k = 0; k < 4; k++) put(pay, h.box(0.35, 0.35, 0.25, h.M.steel), Math.cos(k * TAU / 4) * 1.98, 2.4, Math.sin(k * TAU / 4) * 1.98);
    info(pay, "«Аполло» хөлөг (удирдлагын ба үйлчилгээний модуль)", "Конус хэсэгт 3 сансрын нисэгч сууна; цилиндр үйлчилгээний модульд түлш, хөдөлгүүр, цахилгаан, хүчилтөрөгч байрлана. Масс ≈ 28.8 т.");
    const les = new T.Group(); les.position.y = 15.8; top.add(les); reg(les, [0, gap * 0.6, 0]); put(les, h.truss(3.0, 1.1, h.M.steel, 3)); put(les, h.cyl(0.33, 4.6, shellM), 0, 3.0, 0); put(les, h.cone(0.33, 1.2, shellM), 0, 7.6, 0); for (let k = 0; k < 4; k++) put(les, h.nozzle(0.06, 0.16, 0.5), Math.cos(k * TAU / 4) * 0.36, 3.5, Math.sin(k * TAU / 4) * 0.36, 0, 0, 0);
    info(les, "Аврах систем (LES)", "Хөөргөлтийн үед осол гарвал хатуу түлшит хөдөлгүүр нь бүхээгийг пуужингаас 1–2 км холдуулна. Хэвийн нислэгт ~90 км-т хаягдана.");
  }
  y += tp.k === "fair" ? tp.len : 24.6;
  return { g, stg, top, pay, mov, shellM, darkM, H: y, explode(k) { for (const G of mov) G.position.copy(G.userData.p0).addScaledVector(G.userData.ex, k); },
    xray(on) { for (const m of [shellM]) { m.transparent = !!on; m.opacity = on ? 0.2 : 1; m.depthWrite = !on; m.needsUpdate = true; } } };
}
// хөөргөх талбай: суурь, үйлчилгээний цамхаг, аянга зайлуулагч, түлшний сав
// олон эд ангийг материал бүрээр нэг mesh болгон нэгтгэх сав (draw call хэмнэнэ). box/cyl-ийн y — суурийн өндөр
function bucket(S) {
  const T = S.T, B = {}, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), Y = new T.Vector3(0, 1, 0), d = new T.Vector3();
  const add = (k, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { geo.applyMatrix4(m4.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz))); (B[k] || (B[k] = [])).push(geo); };
  return { add,
    box: (k, w, hh, dd, x, y, z, rx, ry, rz) => add(k, new T.BoxGeometry(w, hh, dd), x, y + hh / 2, z, rx, ry, rz),
    cyl: (k, r, hh, x, y, z, rx, ry, rz, r2, seg = 14) => { const g = new T.CylinderGeometry(r2 ?? r, r, hh, seg); g.translate(0, hh / 2, 0); add(k, g, x, y, z, rx, ry, rz); },
    ball: (k, r, x, y, z, sx, sy, sz) => add(k, new T.SphereGeometry(r, 28, 18), x, y, z, 0, 0, 0, sx, sy, sz),
    rod: (k, a, b, r, seg = 8) => { d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = d.length(), g = new T.CylinderGeometry(r, r, len, seg); g.applyMatrix4(m4.compose(p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q.setFromUnitVectors(Y, d.normalize()), s.set(1, 1, 1))); (B[k] || (B[k] = [])).push(g); },
    build: (g, M, fl) => { for (const k in B) { const geo = S.V.merge(B[k]); for (const x of B[k]) x.dispose(); const ms = new T.Mesh(geo, M[k]); if (fl) flag(ms); g.add(ms); } return g; } };
}
// хөөргөх талбайн бетон хучилтын материал (canvas: хавтангийн заадас, толбо, тийрэлтийн тортог, шар тэмдэглэгээ) — үзэгдэл бүрд нэг удаа
function apronMat(S) {
  if (S._apronM) return S._apronM; const T = S.T, cv = document.createElement("canvas"); cv.width = cv.height = 512; const c = cv.getContext("2d"), r = SP.rng(39);
  c.fillStyle = "#8f9196"; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const v = 128 + Math.floor(r() * 26); c.fillStyle = "rgb(" + v + "," + (v + 1) + "," + (v + 5) + ")"; c.fillRect(i * 32 + 1, j * 32 + 1, 31, 31); }
  c.strokeStyle = "rgba(38,40,46,.6)"; c.lineWidth = 1; for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(i * 32 + 0.5, 0); c.lineTo(i * 32 + 0.5, 512); c.moveTo(0, i * 32 + 0.5); c.lineTo(512, i * 32 + 0.5); c.stroke(); }
  for (let i = 0; i < 110; i++) { const x = r() * 512, y = r() * 512, rr = 4 + r() * 24, g = c.createRadialGradient(x, y, 0, x, y, rr), dk = r() < 0.6; g.addColorStop(0, "rgba(" + (dk ? "28,28,32," : "196,194,186,") + (0.05 + r() * 0.13) + ")"); g.addColorStop(1, "rgba(" + (dk ? "28,28,32" : "196,194,186") + ",0)"); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  // тийрэлтийн тортог: төвд ба галын сувгийн чиглэлд (дэлхийн +X = зургийн дээд тал)
  { const g = c.createRadialGradient(256, 256, 8, 256, 256, 95); g.addColorStop(0, "rgba(18,16,15,.7)"); g.addColorStop(0.5, "rgba(30,26,24,.4)"); g.addColorStop(1, "rgba(30,26,24,0)"); c.fillStyle = g; c.fillRect(150, 150, 212, 212);
    for (let i = 0; i < 26; i++) { const y = 250 - i * 9, w = 26 + i * 2.6, gg = c.createRadialGradient(256, y, 2, 256, y, w); gg.addColorStop(0, "rgba(20,18,17," + (0.22 * (1 - i / 28)) + ")"); gg.addColorStop(1, "rgba(20,18,17,0)"); c.fillStyle = gg; c.fillRect(256 - w, y - w, 2 * w, 2 * w); } }
  c.strokeStyle = "rgba(226,178,30,.85)"; c.lineWidth = 3; c.beginPath(); c.arc(256, 256, 118, 0, TAU); c.stroke(); c.setLineDash([10, 8]); c.lineWidth = 2; c.beginPath(); c.arc(256, 256, 236, 0, TAU); c.stroke(); c.setLineDash([]);
  c.strokeStyle = "rgba(240,240,236,.7)"; c.lineWidth = 2; c.beginPath(); c.moveTo(256, 374); c.lineTo(256, 500); c.moveTo(20, 256); c.lineTo(138, 256); c.stroke();
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; S.onDispose(() => { try { tx.dispose(); S._apronM.dispose(); } catch {} });
  return (S._apronM = new T.MeshStandardMaterial({ map: tx, roughness: 0.93, metalness: 0 }));
}
/* Хөөргөх талбай (H — пуужингийн өндөр, r — их биений радиус): бетон хучилт, хөөргөх ширээ, галын суваг + дөл эргүүлэгч + ус шүрших систем, үйлчилгээний цамхаг
   (давхрууд, лифт, кран, умбилик гарууд, багийн гүүр), аянга зайлуулагч 3 шон + татлага, түлшний ферм (шингэн хүчилтөрөгчийн бөмбөлөг сав, хэвтээ савнууд, шугам хоолой),
   усны цамхаг, прожекторын шонгууд, тоног төхөөрөмжийн байр; алсад угсралтын ангар, хөрш талбай. Зам, далайн эрэг — groundSky-ийн шэйдерт (site). */
function buildPad(S, H, r) {
  const T = S.T, h = S.hw, g = new T.Group(), K = bucket(S), F = bucket(S), pl = (c, ro) => S.V.M.plastic(c, ro);
  const M = { conc: pl("#8e9197", 0.92), dconc: pl("#5b6068", 0.9), soot: pl("#26282c", 0.95), steel: h.M.steel, alu: h.M.alu, white: h.M.white, red: h.paint("#b4472e", 0.7), dark: h.M.dark, bld: pl("#c9ccd2", 0.85), roof: pl("#7c8189", 0.8), yel: pl("#d9a91c", 0.7), pipe: pl("#d8dadd", 0.5), rust: pl("#6b4a3a", 0.9) };
  const tr = (len, w, bays) => h.truss(len, w, M.steel, bays).geometry;
  const ap = new T.Mesh(new T.CylinderGeometry(H * 0.75, H * 0.76, 0.4, 72), apronMat(S)); ap.position.y = -0.2; g.add(ap);
  // хөөргөх ширээ
  const mw = r * 5, hr = mw / 2 - 0.15; K.box("dconc", mw, 1.6, mw, 0, 0, 0); K.box("dark", r * 2.2, 0.1, r * 2.2, 0, 1.56, 0);
  for (let k = 0; k < 4; k++) K.box("steel", 0.5, 1.8, 0.5, Math.cos(k * TAU / 4) * (r + 0.55), 1.6, Math.sin(k * TAU / 4) * (r + 0.55));
  for (const [x1, z1, x2, z2] of [[-hr, -hr, hr, -hr], [-hr, hr, hr, hr], [-hr, -hr, -hr, hr]]) { K.rod("yel", [x1, 2.7, z1], [x2, 2.7, z2], 0.04, 6); K.rod("yel", [x1, 2.15, z1], [x2, 2.15, z2], 0.03, 6); const n = Math.max(3, Math.round(mw / 2)); for (let i = 0; i <= n; i++) K.cyl("yel", 0.035, 1.1, x1 + (x2 - x1) * i / n, 1.6, z1 + (z2 - z1) * i / n, 0, 0, 0, undefined, 6); }
  for (const sz of [1, -1]) { K.box("steel", 0.9, 0.08, 4.2, -mw / 2 + 0.6, 0.76, sz * (mw / 2 + 1.7), sz * 0.39, 0, 0); K.box("dconc", 1.2, H * 0.05, 1.2, mw * 0.28, 1.6, sz * (mw / 2 - 0.9)); K.box("yel", 1.3, 0.25, 1.3, mw * 0.28, 1.6 + H * 0.05, sz * (mw / 2 - 0.9)); }
  // галын суваг (+X): хана, тортогтой шал, дөл эргүүлэгч, төгсгөлийн налуу, ус шүрших хоолой
  const tw2 = r * 1.5 + 1.2, tx0 = mw / 2, tl = H * 0.6, wh = Math.max(2.2, H * 0.035), wt = Math.max(0.6, H * 0.012);
  K.box("soot", tl, 0.07, tw2 * 2, tx0 + tl / 2, 0, 0); K.box("rust", wh * 2.4, 0.3, tw2 * 2, tx0 + wh * 0.9, wh * 0.42, 0, 0, 0, -0.55); K.box("conc", wh * 3, 0.45, tw2 * 2 + wt * 2, tx0 + tl + wh * 1.25, wh * 0.4, 0, 0, 0, 0.36);
  for (const sz of [1, -1]) { const wz = sz * (tw2 + wt / 2); K.box("conc", tl, wh, wt, tx0 + tl / 2, 0, wz); K.box("yel", tl, 0.07, wt * 0.35, tx0 + tl / 2, wh, wz); K.rod("pipe", [tx0 + 0.5, wh + 0.55, wz], [tx0 + tl * 0.72, wh + 0.55, wz], 0.2);
    for (let i = 0; i < 5; i++) { const x = tx0 + 1.5 + i * tl * 0.165; K.cyl("pipe", 0.12, 1.7, x, wh + 0.55, wz, -sz * 0.6, 0, 0, undefined, 8); K.box("steel", 0.3, 0.55, 0.3, x + 1.2, wh, wz); } }
  // үйлчилгээний цамхаг (−X)
  const tx = -(r + H * 0.11), tw = H * 0.07, th = H * 0.96, al = -tx - tw / 2 - r;
  K.add("red", h.truss(th, tw, M.red, 14).geometry, tx, 0, 0); for (let i = 1; i <= 8; i++) K.box("roof", tw * 1.45, H * 0.005, tw * 1.45, tx, th * i / 8 - H * 0.005, 0);
  K.box("dconc", tw * 0.4, th, tw * 0.4, tx - tw * 0.12, 0, -tw * 0.12); for (const dz of [-1, 1]) K.cyl("pipe", H * 0.0035, th * 0.9, tx + tw * 0.56, 0, dz * tw * 0.3, 0, 0, 0, undefined, 8);
  K.cyl("white", H * 0.006, H * 0.3, tx, th, 0, 0, 0, 0, H * 0.0012, 8); K.box("bld", tw * 0.5, tw * 0.4, tw * 0.5, tx - tw * 0.2, th, tw * 0.2);
  K.add("yel", h.truss(H * 0.3, tw * 0.34, M.yel, 8).geometry, tx - tw * 0.2, th + tw * 0.57, -H * 0.09, Math.PI / 2, 0, 0); K.rod("dark", [tx - tw * 0.2, th + tw * 0.4, H * 0.19], [tx - tw * 0.2, th - H * 0.06, H * 0.19], H * 0.0012, 5); K.box("yel", H * 0.012, H * 0.012, H * 0.012, tx - tw * 0.2, th - H * 0.072, H * 0.19);
  for (const f of [0.3, 0.55]) { K.add("alu", h.truss(al, H * 0.024, M.alu, Math.max(3, Math.round(al / (H * 0.024)))).geometry, tx + tw / 2, H * f, 0, 0, 0, -Math.PI / 2); K.box("dark", 0.5, H * 0.03, H * 0.035, -r - 0.3, H * f - H * 0.015, 0); K.rod("dark", [tx + tw / 2, H * f - H * 0.03, H * 0.01], [-r - 0.2, H * f - H * 0.012, H * 0.01], H * 0.0025, 6); }
  K.box("alu", al, H * 0.006, tw * 0.36, tx + tw / 2 + al / 2, H * 0.86, 0); for (const dz of [-1, 1]) K.box("alu", al, H * 0.014, H * 0.002, tx + tw / 2 + al / 2, H * 0.866, dz * tw * 0.18); K.box("white", H * 0.045, H * 0.04, H * 0.05, -r - H * 0.0245, H * 0.86, 0);
  // аянга зайлуулагч шонгууд + татлага
  const tops = [], wp = []; for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5, x = Math.cos(a) * H * 0.55, z = Math.sin(a) * H * 0.55; K.add("steel", tr(H * 1.15, H * 0.03, 16), x, 0, z); K.cyl("white", H * 0.004, H * 0.14, x, H * 1.15, z, 0, 0, 0, H * 0.001, 6); K.box("conc", H * 0.05, 0.6, H * 0.05, x, 0, z); tops.push([x, H * 1.29, z]); }
  for (let k = 0; k < 3; k++) { const a = tops[k], b = tops[(k + 1) % 3], sag = (f) => H * 0.085 * 4 * f * (1 - f); for (let i = 0; i < 14; i++) { const f1 = i / 14, f2 = (i + 1) / 14; wp.push(a[0] + (b[0] - a[0]) * f1, a[1] - sag(f1), a[2] + (b[2] - a[2]) * f1, a[0] + (b[0] - a[0]) * f2, a[1] - sag(f2), a[2] + (b[2] - a[2]) * f2); } }
  { const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.Float32BufferAttribute(wp, 3)); g.add(flag(new T.LineSegments(wg, S._wireM || (S._wireM = new T.LineBasicMaterial({ color: 0x3a3d44 }))))); }
  // түлшний ферм: шингэн хүчилтөрөгчийн бөмбөлөг сав, хэвтээ савнууд, шугам хоолой, уур гаргах яндан
  const sx = H * 0.5, sz0 = -H * 0.42, sr = H * 0.075; K.ball("white", sr, sx, sr * 1.3, sz0); K.cyl("steel", sr * 1.03, sr * 0.05, sx, sr * 1.27, sz0, 0, 0, 0, undefined, 32); K.cyl("conc", sr * 1.45, 0.5, sx, 0, sz0, 0, 0, 0, undefined, 32); K.cyl("pipe", sr * 0.05, sr * 0.55, sx, sr * 2.25, sz0, 0, 0, 0, undefined, 8);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; K.rod("steel", [sx + Math.cos(a) * sr * 0.98, 0.4, sz0 + Math.sin(a) * sr * 0.98], [sx + Math.cos(a) * sr * 0.86, sr * 1.0, sz0 + Math.sin(a) * sr * 0.86], sr * 0.035); }
  const hr1 = H * 0.034, hx = H * 0.52; for (const hz of [-H * 0.15, -H * 0.245]) { const cg = new T.CapsuleGeometry(hr1, H * 0.16, 8, 24); K.add("white", cg, hx, hr1 * 1.5, hz, 0, 0, Math.PI / 2); for (const dx of [-1, 1]) K.box("conc", H * 0.012, hr1 * 0.9, hr1 * 1.7, hx + dx * H * 0.055, 0, hz); K.cyl("pipe", hr1 * 0.12, hr1 * 0.7, hx, hr1 * 2.4, hz, 0, 0, 0, undefined, 8); }
  const pz = -(tw2 + wt + 1.4); K.rod("pipe", [hx - H * 0.11, 0.7, -H * 0.15], [tx0 + 1.2, 0.7, pz], 0.16); K.rod("pipe", [sx - sr, 1.0, sz0 + sr * 0.3], [tx0 + 2.4, 1.0, pz - 0.7], 0.2); K.rod("pipe", [tx0 + 1.2, 0.7, pz], [tx0 - 0.4, 1.2, -hr], 0.16);
  for (let i = 1; i < 6; i++) { const f = i / 6; K.box("steel", 0.25, 0.6, 1.4, hx - H * 0.11 + (tx0 + 1.2 - hx + H * 0.11) * f, 0, -H * 0.15 + (pz + H * 0.15) * f); }
  K.cyl("steel", H * 0.004, H * 0.42, H * 0.64, 0, -H * 0.52, 0, 0, 0, H * 0.003, 8); K.cyl("rust", H * 0.008, H * 0.02, H * 0.64, H * 0.42, -H * 0.52, 0, 0, 0, undefined, 8);
  // усны цамхаг (дуу чимээ дарах системийн)
  const wx = -H * 0.42, wz2 = -H * 0.52, wh2 = H * 0.48; K.add("steel", tr(wh2, H * 0.075, 7), wx, 0, wz2); K.add("white", new T.CapsuleGeometry(H * 0.058, H * 0.05, 8, 24), wx, wh2 + H * 0.07, wz2); K.cyl("pipe", H * 0.011, wh2, wx, 0, wz2, 0, 0, 0, undefined, 10); K.cyl("steel", H * 0.062, H * 0.006, wx, wh2 + H * 0.01, wz2, 0, 0, 0, undefined, 24);
  // тоног төхөөрөмжийн байр, үйлчилгээний машин
  const bx = -H * 0.5, bz = H * 0.45; K.box("bld", H * 0.2, H * 0.07, H * 0.12, bx, 0, bz); K.box("roof", H * 0.21, H * 0.006, H * 0.13, bx, H * 0.07, bz); K.box("dark", H * 0.028, H * 0.042, 0.12, bx + H * 0.05, 0, bz + H * 0.06); K.box("dark", H * 0.09, H * 0.013, 0.1, bx - H * 0.035, H * 0.038, bz + H * 0.06);
  for (let i = 0; i < 3; i++) K.box("steel", H * 0.022, H * 0.013, H * 0.022, bx - H * 0.06 + i * H * 0.05, H * 0.076, bz - H * 0.02);
  { const vx = H * 0.18, vz = H * 0.44; K.box("white", 6.2, 2.3, 2.4, vx, 0.9, vz); K.box("yel", 2.1, 2.1, 2.3, vx + 4.3, 0.6, vz); for (const [dx, dz] of [[-2, 1.1], [-2, -1.1], [4.2, 1.1], [4.2, -1.1]]) K.cyl("dark", 0.5, 0.35, vx + dx, 0.5, vz + dz - 0.175, Math.PI / 2, 0, 0, undefined, 12); }
  // прожекторын шонгууд
  for (const ad of [62, 152, 208, 300]) { const a = ad * D2R, x = Math.cos(a) * H * 0.7, z = Math.sin(a) * H * 0.7, fh = H * 0.42; K.add("steel", tr(fh, H * 0.018, 10), x, 0, z); K.box("roof", H * 0.044, H * 0.022, H * 0.008, x, fh, z, 0, Math.PI / 2 - a, 0); K.box("pipe", H * 0.04, H * 0.018, 0.06, x - Math.cos(a) * H * 0.0045, fh + H * 0.002, z - Math.sin(a) * H * 0.0045, 0, Math.PI / 2 - a, 0); }
  K.build(g, M);
  // алсын барилгууд (сүүдрийн хүрээнд тооцохгүй): угсралтын ангар (чиргүүл замын төгсгөлд), хөрш хөөргөх талбай
  const ax = -4.2 * H, az = 3.4 * H, ar = 0.682;
  F.box("bld", H * 1.1, H * 0.3, H * 0.5, ax, 0, az, 0, ar, 0); F.box("roof", H * 1.14, H * 0.02, H * 0.54, ax, H * 0.3, az, 0, ar, 0); F.box("dark", H * 0.02, H * 0.24, H * 0.34, ax + Math.cos(ar) * H * 0.55, 0, az - Math.sin(ar) * H * 0.55, 0, ar, 0);
  F.box("bld", H * 0.5, H * 0.12, H * 0.3, ax - H * 0.9, 0, az - H * 0.4, 0, ar, 0); F.box("white", H * 0.3, H * 0.09, H * 0.2, ax + H * 0.5, 0, az + H * 0.8, 0, 0.3, 0);
  { const nx = 6.2 * H, nz = -2.6 * H; F.add("steel", tr(H * 0.9, H * 0.07, 12), nx, 0, nz); for (let k = 0; k < 3; k++) F.add("steel", tr(H * 1.1, H * 0.03, 12), nx + Math.cos(k * 2.1 + 1) * H * 0.5, 0, nz + Math.sin(k * 2.1 + 1) * H * 0.5); F.cyl("conc", H * 0.6, 0.4, nx, -0.1, nz, 0, 0, 0, undefined, 32); F.ball("white", H * 0.07, nx + H * 0.45, H * 0.09, nz - H * 0.5); }
  F.build(g, M, true);
  return g;
}

/* ======================= m01 — Пуужингийн бүтцийн танилцуулга ======================= */
MODES.m01 = { title: "Пуужингийн бүтцийн танилцуулга", scene: { unit: 1, hardware: true, sky: { mw: 0.3 }, fly: { max: 60 }, far: 14000, env: 0.5 }, make(S, X) {
  const T = S.T, R = S.V.root; let rk = null, pad = null, man = null, done = new Set(), ex = 0, key = "";
  const env = groundSky(S, { R: 4200 }); hwSun(S);
  S.puffs({ n: S.lo ? 30 : 70, parent: R, gain: 0.5, at: (i, r) => { const a = r() * TAU, d = 1500 + r() * 8000; return { p: [Math.cos(a) * d, 1300 + r() * 4500, Math.sin(a) * d], s: 500 + r() * 1300, c: [0.9, 0.93, 1], a: 0.22 + r() * 0.3, rot: r() * 6 }; } });
  const mp = new T.Vector3(), mMan = S.mark(() => (man ? mp.set(man.position.x, 2.6, man.position.z) : null), "Хүн — 1.8 м", { color: "#fde68a" });
  const sp = () => ROCKETS[X.p.rk] || ROCKETS.f9, pay = () => sp().payMax * (+X.p.pay || 0) / 100, si = () => clamp((+X.p.st || 1) - 1, 0, sp().stages.length - 1);
  function build() {
    kill(rk?.g); kill(pad); kill(man); const s = sp(); rk = buildRocket(S, s); rk.g.position.y = 1.6; R.add(rk.g); env.u.uSite.value = rk.H;
    pad = buildPad(S, rk.H, s.stages[s.stages.length > 2 && s.stages[0].boost ? 1 : 0].d / 2 + (s.stages[0].boost ? 2.6 : 0)); R.add(pad);
    man = human(S); man.position.set(rk.H * 0.16, 0, rk.H * 0.2); R.add(man); key = X.p.rk; rk.explode(ex); rk.xray(!!X.p.cut); sel();
  }
  function home(sec = 0) { const H = rk.H * (1 + 0.5 * ex) + 2; S.frame({ center: [0, H * 0.5, 0], w: H * 0.75, h: H * 1.12, dir: [0.62, 0.12, 0.78] }, sec); }
  function sel() { try { S.V.highlight(rk.stg[si()]); } catch {} const s = sp().stages[si()], c = stageCalc(sp(), si(), pay());
    S.card("<h5>" + esc(sp().n) + " — " + esc(s.n) + "</h5><table>" + row2("Хөдөлгүүр", esc(s.en)) + row2("Түлхэлт", fmt.num(s.thrust, 4) + " кН") + row2("Түлш", fmt.num(s.prop / 1e3, 4) + " т") + row2("Хуурай масс", fmt.num(s.dry / 1e3, 3) + " т") + row2("Шатах хугацаа", fmt.num(c.tb, 3) + " с") + "</table><small>Эд анги дээр дарж тайлбарыг унш</small>"); }
  function bars() { const s = sp(), cols = ["#2563eb", "#0891b2", "#7c3aed"], bs = []; let sum = 0, all = true;
    s.stages.forEach((q, i) => { if (done.has(X.p.rk + "/" + i + "/" + X.p.pay)) { const dv = stageCalc(s, i, pay()).dv; sum += dv; bs.push([(i + 1) + "-р үе", +(dv / 1e3).toFixed(2), cols[i]]); } else all = false; });
    if (bs.length) bs.push(["Нийт", +(sum / 1e3).toFixed(2), "#e11d48"]); bs.push(["Хэрэгтэй", s.need, "#94a3b8"]); X.bars(bs); return all ? sum : 0; }
  pickInfo(S, (q) => { const i = rk.stg.indexOf(q); if (i >= 0 && i !== si()) { X.setParam("st", i + 1); } X.step(1); });
  return {
    goal: "Жинхэнэ гурван пуужингийн <b>шат, түлшний сав, хөдөлгүүр, толгойн хэсгийг</b> задалж үзээд, шат бүрийн массын өгөгдлөөс <b>Циолковскийн томьёогоор хурдны өсөлт Δv</b>-г тооцно. Пуужин яагаад олон шаттай байдгийг тоогоор батална.",
    kit: ["Falcon 9, Saturn V, Союз-2.1б пуужингийн 1:1 масштабын 3D загвар", "Хөөргөх талбай, үйлчилгээний цамхаг, харьцуулах хүний дүрс (1.8 м)", "Задаргаа ба зүсэлтийн горим: цэнхэр — исэлдүүлэгч (шингэн хүчилтөрөгч), улбар шар — түлш", "Массын тооцоолуур: m₀, m₁, I<sub>sp</sub> → Δv"],
    theory: "<b>Циолковскийн томьёо</b>: Δv = v<sub>e</sub> · ln(m₀ / m₁), энд m₀ — шат асах үеийн нийт масс (дээрх бүх шат, ачаатай), m₁ — түлш дууссаны дараах масс, v<sub>e</sub> = I<sub>sp</sub> · g₀ — хийн урсгалын хурд (g₀ = 9.807 м/с²).<br>Нам тойрог замд гарахад тойрог замын хурд 7.8 км/с дээр таталцал, агаарын алдагдал ≈ 1.4 км/с нэмэгдэж, нийт <b>≈ 9.2 км/с</b> хэрэгтэй. Сар руу явахад дахин 3.2 км/с.<br>Нэг шаттай пуужинд m₀/m₁ ≈ 20 хэрэгтэй болдог тул хоосон савыг <b>хаяж</b> дараагийн шат хөнгөн массаар үргэлжлүүлнэ.<br>Түлхэлт ба жингийн харьцаа T/W = F / (m₀·g₀) &gt; 1 байж л пуужин газраас хөөрнө.",
    safety: "Хувийн импульсийг нислэгийн дундаж утгаар авсан (далайн түвшинд бага, вакуумд их). Толгойн бүрхүүлийг эцсийн шат хүртэл авч явна гэж тооцсон. Союзын эхний үе шатыг 4 хажуугийн блок + төв блокийн 118 с-ийн зарцуулалтаар хялбаршуулсан.",
    steps: ["Пуужингаа сонгож эргэн тойронд нь нис; хүний дүрстэй харьцуулж хэмжээг мэдэр.", "«Задаргаа»-г нэмж шатуудыг салга, «Зүсэлт»-ээр түлшний савыг хар; эд анги дээр дарж тайлбарыг унш.", "«Шат»-ыг сонгоод m₀, m₁, v<sub>e</sub>, Δv-ийн заалтыг уншиж «Бүртгэх» товчийг дар.", "Бүх шатыг бүртгэж нийт Δv-г хэрэгтэй хэмжээтэй харьцуул.", "Ачааны массыг өөрчилж Δv хэрхэн өөрчлөгдөхийг шалга; өөр пуужинтай харьцуул."],
    params: [
      { k: "rk", n: "Пуужин", opts: Object.keys(ROCKETS).map((k) => [k, ROCKETS[k].n]), v: "f9" },
      { k: "st", n: "Шат (үе шат)", opts: [[1, "1-р"], [2, "2-р"], [3, "3-р"]], v: 1 },
      { k: "pay", n: "Ашигт ачаа (дээд хэмжээний)", u: "%", min: 0, max: 150, step: 5, v: 80 },
      { k: "ex", n: "Задаргаа", u: "%", min: 0, max: 100, step: 5, v: 0 },
      { k: "cut", n: "Зүсэлт (савыг харах)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Шатыг бүртгэх", pri: true, icon: "plus" }, { k: "ex", n: "Задлах / угсрах", icon: "shuffle" }, { k: "top", n: "Толгой хэсэг рүү очих", icon: "eye" }],
    chart: { x: "Үе шат", y: "Δv, км/с", type: "line", series: [{ n: "", c: "#2563eb" }] },
    cols: ["Пуужин", "Шат", "Ачаа, т", "m₀, т", "m₁, т", "vₑ, м/с", "Δv, м/с", "T/W"],
    reset() { done = new Set(); ex = (+X.p.ex || 0) / 100; build(); home(0); bars(); },
    onParam(k) {
      if (k === "rk") { if (+X.p.st > sp().stages.length) X.setParam("st", sp().stages.length); build(); home(0.8); bars(); X.step(0); }
      else if (k === "st") { if (+X.p.st > sp().stages.length) { X.setParam("st", sp().stages.length); X.note("Энэ пуужин " + sp().stages.length + " шаттай."); } sel(); }
      else if (k === "ex") { ex = +X.p.ex / 100; rk.explode(ex); home(0.5); if (ex > 0.3) X.step(1); }
      else if (k === "cut") { rk.xray(!!X.p.cut); X.step(1); }
      else if (k === "pay") { sel(); bars(); }
    },
    onAction(k) {
      if (k === "ex") { const to = ex > 0.5 ? 0 : 100; X.setParam("ex", to); ex = to / 100; rk.explode(ex); home(0.8); X.step(1); return; }
      if (k === "top") { const yy = 1.6 + rk.top.position.y + 5; S.view({ pos: [rk.H * 0.16, yy + 4, rk.H * 0.2], target: [0, yy, 0] }, 1.2); return; }
      const i = si(), id = X.p.rk + "/" + i + "/" + X.p.pay; if (done.has(id)) { X.note("Энэ шат бүртгэгдсэн — өөр шат эсвэл ачааг сонго."); return; } done.add(id);
      const s = sp(), c = stageCalc(s, i, pay()); X.row([s.n.split(" (")[0], s.stages[i].n.split(" (")[0], +(pay() / 1e3).toFixed(1), +(c.m0 / 1e3).toFixed(1), +(c.mf / 1e3).toFixed(1), Math.round(c.ve), Math.round(c.dv), +c.tw.toFixed(2)]); X.step(2);
      const sum = bars(); if (sum) { X.step(3); const ok = sum / 1e3 >= s.need;
        X.result("<b>" + esc(s.n) + "</b>, ачаа " + fmt.num(pay() / 1e3, 3) + " т: шатуудын Δv-ийн нийлбэр <b>" + fmt.num(sum / 1e3, 3) + " км/с</b>. Зорилт — " + s.dest + " — ≈ " + s.need + " км/с шаардана: " + (ok ? "<b>хүрнэ</b>." : "<b>хүрэхгүй</b> — ачаагаа хөнгөл.") + " Шат бүр хоосон саваа хаядаг тул m₀/m₁ харьцаа шат бүрд 3–4 хэвээр үлдэж, Δv нь нэмэгдсээр байна; нэг шаттай бол ийм харьцаа ердөө ганц удаа л ашиглагдана."); }
    },
    tick() {},
    read() { const s = sp(), i = si(), c = stageCalc(s, i, pay()); return [["Ачаа", fmt.num(pay() / 1e3, 3), "т"], ["m₀ (шат асахад)", fmt.num(c.m0 / 1e3, 4), "т"], ["m₁ (түлш дуусахад)", fmt.num(c.mf / 1e3, 4), "т"], ["m₀ / m₁", fmt.num(c.m0 / c.mf, 3), ""], ["vₑ = Isp·g₀", fmt.num(c.ve, 4), "м/с"], ["Δv = vₑ·ln(m₀/m₁)", fmt.num(c.dv, 4), "м/с"], ["T/W", fmt.num(c.tw, 3), ""]]; },
    snap: () => ({ d: [...done].slice(0, 40) }), load(s) { if (Array.isArray(s.d)) { done = new Set(s.d.filter((q) => typeof q === "string").slice(0, 40)); bars(); } if (key !== X.p.rk) build(); ex = (+X.p.ex || 0) / 100; rk.explode(ex); rk.xray(!!X.p.cut); },
  };
} };

/* ======================= m02 — Пуужингийн хөдөлгөөний физик ======================= */
MODES.m02 = { title: "Пуужингийн хөдөлгөөний физик", scene: { unit: 1, hardware: true, sky: { mw: 0.55 }, fly: { max: 60 }, far: 900000, nearMax: 0.4, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, CD = 0.35, AREA = Math.PI * 1.83 * 1.83;
  const env = groundSky(S, { R: 300000, fog: 60000 }), world = env.g; hwSun(S, 250000, 1);
  const rk = buildRocket(S, ROCKETS.f9); rk.g.position.y = 1.6; R.add(rk.g); world.add(buildPad(S, rk.H, 1.83)); env.u.uSite.value = rk.H;
  const fl = h.flame(2.0, 42, { color: "#ffb04a", core: "#fff3d6" }); fl.position.y = 0.3; rk.g.add(fl); fl.set(0); fl.visible = false;
  const glow = new T.PointLight(0xffa040, 0, 400, 1.6); glow.position.set(0, -6, 0); rk.g.add(glow);
  const NC = S.lo ? 40 : 110, clouds = S.puffs({ n: NC, parent: world, gain: 0.5, at: (i, r) => { const a = r() * TAU, d = 500 + r() * 9000; return { p: [Math.cos(a) * d, 1200 + r() * 9000, Math.sin(a) * d], s: 500 + r() * 1400, c: [0.9, 0.93, 1], a: 0.25 + r() * 0.3, rot: r() * 6 }; } });
  let st = "pad", t = 0, hh = 0, v = 0, m = 0, vid = 0, acc = 0, Lp = null, lastP = -1, qmax = 0, bo = null, rowsN = 0;
  // хөөрөх үеийн утаа, уурын үүл (галын сувгаар +X тийш, ширээг тойрч тэлнэ) ба пуужингийн ард үлдэх утааны багана
  const NSM = S.lo ? 36 : 80, NSG = Math.floor(NSM * 0.55), sq = [], smk = S.puffs({ n: NSM, parent: world, gain: S.lo ? 0.22 : 0.2, at: () => ({ p: [0, -80, 0], s: 0.01, c: [0.93, 0.92, 0.9], a: 0 }) }); { const r = SP.rng(77); for (let i = 0; i < NSM; i++) sq.push([r(), r(), r(), r()]); }
  let smOn = false;
  function smoke() { const on = st !== "pad" && hh < 40000; if (!on && !smOn) return; smOn = on;
    for (let i = 0; i < NSM; i++) { const q = sq[i];
      if (i < NSG) { const tt = Math.max(0, t - q[3] * 3), grow = 1 - Math.exp(-tt / 9), ax = q[0] < 0.6, ang = ax ? (q[1] - 0.5) * 0.7 : q[1] * TAU, dist = (ax ? 30 + 150 * q[2] : 12 + 60 * q[2]) * grow, fade = on ? clamp(tt / 1.5, 0, 1) * Math.exp(-tt / 70) : 0;
        smk.set(i, { p: [Math.cos(ang) * dist + (ax ? 20 : 0), 4 + (10 + 45 * q[3]) * grow * (0.4 + q[2]), Math.sin(ang) * dist], s: 9 + (30 + 40 * q[2]) * grow, c: [0.86, 0.85, 0.83], a: fade * (0.22 + 0.2 * q[1]) }); }
      else { const yi = 30 + Math.pow((i - NSG) / (NSM - NSG), 1.6) * 5200, passed = hh - yi, on2 = on && passed > 0, age = on2 ? passed / Math.max(v, 30) : 0;
        smk.set(i, { p: [(q[0] - 0.5) * 14 + age * 2.5 * (q[1] - 0.3), yi, (q[2] - 0.5) * 14], s: 7 + 10 * Math.sqrt(yi / 300) + age * 3, c: [0.9, 0.89, 0.87], a: on2 ? 0.34 * clamp(passed / 40, 0, 1) * Math.exp(-age / 60) : 0 }); } }
    smk.commit(); }
  S.clock.text = () => (st === "pad" ? "Хөөргөхөд бэлэн" : "T+ " + fmt.num(t, 3) + " с") + (st !== "pad" ? "<small>" + (st === "burn" ? "хөдөлгүүр ажиллаж байна" : st === "coast" ? "инерцээр нисэж байна" : "нислэг дууссан") + "</small>" : "");
  const P = () => ({ F: +X.p.F * 1e3, ve: +X.p.ve * 1e3, md: +X.p.md * 1e3, mp: +X.p.mp * 1e3, drag: !!X.p.drag });
  const gAt = (z) => G0 * Math.pow(RE / (RE + z), 2), rho = (z) => (z < 150e3 ? 1.225 * Math.exp(-z / 8500) : 0);
  function pre() { const p = P(), m0 = p.md + p.mp; return { m0, tw: p.F / (m0 * G0), tb: (p.mp * p.ve) / p.F, dv: p.ve * Math.log(m0 / p.md) }; }
  function toPad() { st = "pad"; t = hh = v = vid = acc = qmax = 0; bo = null; m = P().md + P().mp; lastP = -1; fl.set(0); fl.visible = false; glow.intensity = 0; view(); smoke(); card(); X.plotClear(); }
  function view() { world.position.y = -hh; const k = Math.exp(-hh / 11000); env.dome.material.opacity = k; env.u.uFog.value.copy(env.hor).multiplyScalar(0.25 + 0.75 * k); env.u.uF.value = 60000 + hh * 6; clouds.mesh.visible = hh < 60000; }
  function card() { const q = pre(); S.card("<h5>Хөөргөлтийн өмнөх тооцоо</h5><table>" + row2("Хөөрөх масс m₀", fmt.num(q.m0 / 1e3, 4) + " т") + row2("T/W = F / (m₀g)", fmt.num(q.tw, 3)) + row2("Шатах хугацаа", fmt.num(q.tb, 3) + " с") + row2("Идеал Δv", fmt.num(q.dv, 4) + " м/с") + "</table><small>" + (q.tw <= 1 ? "<b>T/W ≤ 1 — пуужин хөөрөхгүй!</b>" : "Циолковский: Δv = vₑ·ln(m₀/m₁)") + "</small>"); }
  function apogee() { const r = RE + hh, e = v * v / 2 - MU / r; if (v <= 0) return hh; if (e >= 0) return Infinity; return 1 / (1 / r - v * v / (2 * MU)) - RE; }
  function row(tag) { X.row([tag, +t.toFixed(1), +(hh / 1e3).toFixed(2), Math.round(v), +(m / 1e3).toFixed(1), +(acc / G0).toFixed(2), Math.round(vid), Math.round(vid - v)]); rowsN++; }
  function step(d) {
    let thr = 0; if (st === "burn") { const dm = Math.min(m - Lp.md, (Lp.F / Lp.ve) * d); thr = dm > 0 ? (dm / d) * Lp.ve : 0; vid += Lp.ve * Math.log(m / (m - dm)); m -= dm; }
    const q = 0.5 * rho(hh) * v * v, D = Lp.drag ? q * CD * AREA * Math.sign(v) : 0; if (q > qmax) qmax = q;
    acc = (thr - D) / m - gAt(hh); if (hh <= 0 && acc < 0) { acc = 0; v = 0; }
    v += acc * d; hh = Math.max(0, hh + v * d); t += d;
    if (st === "burn" && m <= Lp.md + 1e-6) { st = "coast"; bo = { t, h: hh, v, vid }; row("Түлш дуусав"); X.step(2);
      const ap = apogee(); S.card("<h5>Хөдөлгүүр унтарсан мөч</h5><table>" + row2("t", fmt.num(t, 4) + " с") + row2("Өндөр", fmt.num(hh / 1e3, 4) + " км") + row2("Хурд v", fmt.num(v, 4) + " м/с") + row2("Идеал Δv", fmt.num(vid, 4) + " м/с") + row2("Алдагдал", fmt.num(vid - v, 4) + " м/с") + row2("Дээд цэг", Number.isFinite(ap) ? fmt.num(ap / 1e3, 4) + " км" : "∞ (зугтах хурд)") + row2("Дээд динамик даралт", fmt.num(qmax / 1e3, 3) + " кПа") + "</table><small>Алдагдал ≈ g·t (таталцал) + агаарын эсэргүүцэл</small>");
      if (rowsN >= 2) X.result("Түлш дуусах мөчид хурд <b>" + fmt.num(bo.v, 4) + " м/с</b> боловч Циолковскийн идеал утга <b>" + fmt.num(bo.vid, 4) + " м/с</b>: зөрүү " + fmt.num(bo.vid - bo.v, 4) + " м/с нь босоо нислэгийн <b>таталцлын алдагдал</b> (≈ g·t = " + fmt.num(G0 * bo.t, 4) + " м/с) ба агаарын эсэргүүцэл юм. Түлхэлт их байх тусам шатах хугацаа богино, алдагдал бага; харин vₑ ба m₀/m₁ нь идеал Δv-г тодорхойлно. Жинхэнэ пуужин аажмаар хэвтээ чиглэлд эргэж энэ алдагдлыг багасгадаг."); }
    if (st === "coast" && (t > bo.t + 45 || v <= 0)) st = "done";
  }
  return {
    goal: "Пуужинг хөөргөж <b>өндөр, хурд, масс, хурдатгалын телеметрийг</b> бүртгэн, бодит хурдыг <b>Циолковскийн идеал Δv</b>-тэй харьцуулж таталцал, агаарын эсэргүүцлийн алдагдлыг хэмжинэ. Түлхэлт, түлшний масс, хийн урсгалын хурд нислэгт хэрхэн нөлөөлөхийг судална.",
    kit: ["Нэг шаттай загвар пуужин (Falcon 9-ийн хэмжээтэй), хөөргөх талбай", "Телеметр: өндөр, хурд, масс, хурдатгал", "График: бодит v(t) ба идеал v(t)", "Агаар мандлын загвар ρ = 1.225·e<sup>−h/8.5 км</sup> кг/м³"],
    theory: "Пуужин хийг арагш v<sub>e</sub> хурдтай шидэж <b>импульс хадгалагдах хуулиар</b> урагш түлхэгдэнэ: түлхэлт F = ṁ · v<sub>e</sub>.<br>Хөдөлгөөний тэгшитгэл (босоо): m·a = F − m·g − D, энд D = ½·ρ·v²·C<sub>d</sub>·A — агаарын эсэргүүцэл. Масс m = m₀ − ṁ·t буурах тул хурдатгал өссөөр байна.<br>Хүчгүй орчинд <b>Δv = v<sub>e</sub>·ln(m₀/m₁)</b> (Циолковский). Бодит хурд үүнээс таталцлын алдагдал ≈ ∫g dt ба эсэргүүцлийн алдагдлаар бага.<br>Хөөрөх нөхцөл: T/W = F/(m₀g) &gt; 1. Дээд динамик даралт q = ½ρv² («Max-Q») ~10–15 км өндөрт тохионо.",
    safety: "Нислэг цэвэр босоо (жинхэнэ пуужин хэвтээ чиглэлд эргэдэг). Нэг шаттай, түлхэлт ба v<sub>e</sub> тогтмол, C<sub>d</sub> = 0.35, A = 10.5 м². Газрын гадарга хавтгай дүрслэгдсэн; g өндрөөр буурна. Цагийг хурдасгаж үзүүлнэ.",
    steps: ["Картаас T/W ба идеал Δv-г уншаад «Хөөргөх» товчийг дар.", "Нислэгийн үеэр «Телеметр бүртгэх» товчоор хэд хэдэн мөчийг хүснэгтэд ав.", "Түлш дуусах мөчийн мөр автоматаар бичигдэнэ: бодит v ба идеал v-г харьцуул.", "Түлхэлт F-г өөрчилж дахин хөөрга: алдагдал хэрхэн өөрчлөгдөв?", "v<sub>e</sub> ба түлшний массыг өөрчилж идеал Δv-ийн хамаарлыг шалга; агаарын эсэргүүцлийг унтрааж харьцуул."],
    params: [
      { k: "F", n: "Түлхэлт F", u: "кН", min: 3000, max: 12000, step: 100, v: 7600 },
      { k: "mp", n: "Түлшний масс", u: "т", min: 100, max: 500, step: 10, v: 400 },
      { k: "md", n: "Хуурай масс + ачаа m₁", u: "т", min: 20, max: 150, step: 5, v: 45 },
      { k: "ve", n: "Хийн урсгалын хурд vₑ", u: "км/с", min: 2, max: 4.5, step: 0.1, v: 3 },
      { k: "drag", n: "Агаарын эсэргүүцэл", bool: true, v: true },
      { k: "rate", n: "Цагийн хурд", opts: [[1, "1× (бодит)"], [5, "5×"], [10, "10×"], [20, "20×"]], v: 10 },
    ],
    actions: [{ k: "go", n: "Хөөргөх", pri: true, icon: "play" }, { k: "rec", n: "Телеметр бүртгэх", icon: "plus" }, { k: "pad", n: "Талбайд буцаах", icon: "reset" }],
    chart: { x: "Хугацаа t, с", y: "Хурд, м/с", type: "line", series: [{ n: "Бодит v", c: "#e11d48" }, { n: "Идеал (Циолковский)", c: "#94a3b8" }] },
    cols: ["Мөч", "t, с", "h, км", "v, м/с", "m, т", "a, g", "v идеал, м/с", "Алдагдал, м/с"],
    reset() { rowsN = 0; toPad(); S.frame({ center: [0, 36, 0], w: 60, h: 92, dir: [0.7, 0.1, 0.72] }, 0); },
    onParam(k) { if (st === "pad" && k !== "rate") { m = P().md + P().mp; card(); } },
    onAction(k) {
      if (k === "pad") { if (st === "pad") return; if (st === "burn") { X.note("Хөдөлгүүр ажиллаж байна — түлш дуустал хүлээнэ үү."); return; } toPad(); return; }
      if (k === "rec") { if (st === "pad") { X.note("Эхлээд пуужингаа хөөргө."); return; } row(st === "burn" ? "Нислэг" : "Инерц"); X.step(1); return; }
      if (st === "burn") return; if (st !== "pad") toPad();
      if (pre().tw <= 1) { X.note("T/W ≤ 1: түлхэлт жингээс бага — пуужин хөөрөхгүй. Түлхэлтийг нэм эсвэл массыг бууруул."); return; }
      Lp = P(); m = Lp.md + Lp.mp; st = "burn"; fl.visible = true; X.step(0);
    },
    tick(dt) {
      if (st === "burn" || st === "coast") { let rem = dt * (+X.p.rate || 10); while (rem > 1e-9 && (st === "burn" || st === "coast")) { const d = Math.min(rem, 0.05); step(d); rem -= d; }
        const pi = Math.floor(t / 2); if (pi !== lastP) { lastP = pi; X.plot(0, +t.toFixed(1), Math.round(v)); if (st === "burn") X.plot(1, +t.toFixed(1), Math.round(vid)); }
        view(); smoke(); }
      const on = st === "burn"; fl.set(on ? 1 : 0); fl.visible = on; glow.intensity = on ? 6000 * (0.85 + 0.15 * Math.sin(S.t * 31)) : 0;
    },
    read() { const q = pre(); return [["Өндөр h", fmt.num(hh / 1e3, 4), "км"], ["Хурд v", fmt.num(v, 4), "м/с"], ["Масс m", fmt.num((st === "pad" ? q.m0 : m) / 1e3, 4), "т"], ["Хурдатгал", fmt.num(acc / G0, 3), "g"], ["Идеал v (Циолковский)", fmt.num(vid, 4), "м/с"], ["Алдагдал", fmt.num(Math.max(0, vid - v), 4), "м/с"], ["T/W (хөөрөхөд)", fmt.num(q.tw, 3), ""]]; },
    busy: () => st === "burn" || st === "coast",
    snap: () => ({ st, t, hh, v, m, vid, L: Lp }),
    load(s) { if (!s || !["pad", "burn", "coast", "done"].includes(s.st)) return; if (s.st === "pad") { if (st !== "pad") toPad(); return; }
      if ([s.t, s.hh, s.v, s.m, s.vid].every(Number.isFinite) && s.L && [s.L.F, s.L.ve, s.L.md, s.L.mp].every((q) => Number.isFinite(q) && q > 0)) { Lp = { F: s.L.F, ve: s.L.ve, md: s.L.md, mp: s.L.mp, drag: !!s.L.drag }; st = s.st; t = s.t; hh = s.hh; v = s.v; m = Math.max(Lp.md, s.m); vid = s.vid; if (st !== "burn" && !bo) bo = { t, h: hh, v, vid }; view(); } },
  };
} };

/* ======================= m03 — Сансрын хөлгийн бүтэц ======================= */
/* «Орион» маягийн хөлөг: багийн модуль Ø5.02 м, Европын үйлчилгээний модуль (ESM) — 4 далавч нарны зай, 11.2 кВт (ESA-гийн ESM техникийн хуудас).
   Нарны зайн талбай 45.6 м²; системийн үр ашиг 18 % (эсийн 30 % × дүүргэлт, утас, температурын алдагдал). Нарны тогтмол 1 361 Вт/м². */
MODES.m03 = { title: "Сансрын хөлгийн бүтэц", scene: { unit: 1, hardware: true, sky: { mw: 0.6 }, fly: { max: 14 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, AREA = 45.6, EFF = 0.18, S0 = 1361, BATT = 14.4;
  const earth = S.planet("earth", { r: 6371, pos: [0, -6371 - 420, 0], nav: false, label: false, pole: [0.35, 0.25, 1] }); hwSun(S);
  const craft = new T.Group(), sm = new T.Group(), ad = new T.Group(), cm = new T.Group(); R.add(craft); craft.add(sm, ad, cm);
  // үйлчилгээний модуль
  const smb = put(sm, h.cyl(2.0, 2.5, h.M.white), 0, -2.0, 0); put(sm, h.cyl(2.02, 0.8, h.M.silver), 0, -1.95, 0); put(sm, h.cyl(2.03, 0.06, h.M.dark), 0, 0.3, 0);
  info(smb, "Үйлчилгээний модуль", "Хөлгийн «хөдөлгүүрийн тасаг»: 8.6 т түлш, гол хөдөлгүүр, ус, хүчилтөрөгч, азотын нөөц, дулаан зохицуулалт, цахилгаан хангамж. Дэлхийд буцахын өмнө салж агаар мандалд шатна.");
  for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.26; put(sm, h.box(1.5, 1.25, 0.04, h.paint("#f6f8fa", 0.35)), Math.cos(a) * 2.03, -1.0, Math.sin(a) * 2.03, 0, -a + Math.PI / 2, 0); }
  const eng = new T.Group(); sm.add(eng); put(eng, h.nozzle(0.22, 0.62, 1.25), 0, -2.0, 0); put(eng, h.ball(0.3, h.M.steel), 0, -1.95, 0); put(eng, h.cyl(1.2, 0.12, h.M.foil), 0, -2.1, 0);
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8; put(eng, h.nozzle(0.05, 0.14, 0.38), Math.cos(a) * 1.5, -2.02, Math.sin(a) * 1.5); }
  info(eng, "Гол хөдөлгүүр ба 8 туслах хөдөлгүүр", "Гол хөдөлгүүр 26.7 кН (тойрог зам өөрчлөх, Сарнаас буцах). 8 туслах хөдөлгүүр тус бүр 490 Н. Түлш: MMH + азотын тетроксид (хадгалагддаг, өөрөө асдаг).");
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4, pod = new T.Group(); pod.position.set(Math.cos(a) * 2.12, -0.2, Math.sin(a) * 2.12); pod.rotation.y = -a; sm.add(pod);
    put(pod, h.box(0.3, 0.42, 0.36, h.M.dark), 0, -0.2, 0); for (const [py, rz] of [[0.16, -0.5], [-0.16, -2.6]]) put(pod, h.nozzle(0.02, 0.06, 0.16), 0.12, py, 0, 0, 0, rz); put(pod, h.nozzle(0.02, 0.06, 0.16), 0, 0, 0.2, Math.PI / 2 + 0.6, 0, 0); put(pod, h.nozzle(0.02, 0.06, 0.16), 0, 0, -0.2, -Math.PI / 2 - 0.6, 0, 0);
    info(pod, "Чиглэл удирдах хөдөлгүүр (RCS)", "24 жижиг хөдөлгүүр (тус бүр 220 Н) хөлгийг гурван тэнхлэгээр эргүүлж, залгалтын үед нарийн хөдөлгөнө."); }
  const wings = [];
  for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8, W = new T.Group(); W.position.set(Math.cos(a) * 1.95, -1.55, Math.sin(a) * 1.95); W.rotation.y = -a; sm.add(W); wings.push(W);
    put(W, h.cyl(0.045, 1.0, h.M.steel), 0, 0, 0, 0, 0, -Math.PI / 2); for (let i = 0; i < 3; i++) { put(W, h.panel(2.0, 1.9, { cols: 4, rows: 4 }), 2.0 + i * 2.06, 0, 0, Math.PI / 2, 0, 0); put(W, h.box(0.06, 0.05, 1.9, h.M.alu), 0.97 + i * 2.06, -0.025, 0); }
    info(W, "Нарны зайн далавч", "4 далавч, тус бүр 3 хавтан (7 м урт). Нийт 45.6 м², ~15 000 галлий-арсенидын эс; Дэлхийн орчимд 11.2 кВт өгнө. Далавч тэнхлэгээ тойрон эргэж Нарыг дагана."); }
  // адаптер, дулааны бамбай, багийн модуль
  info(put(ad, h.cyl(2.03, 0.5, h.paint("#d8dce0", 0.5), { r2: 2.5 }), 0, 0.5, 0), "Багийн модулийн адаптер", "Багийн ба үйлчилгээний модулийг холбоно: цахилгаан, ус, хий дамжуулах шугамууд энд дайрна. Буухын өмнө пироболтоор салгана.");
  info(put(cm, h.lathe([[0, 0], [1.4, 0.07], [2.3, 0.28], [2.51, 0.44]], h.paint("#3b2c22", 0.9)), 0, 1.0, 0), "Дулааны бамбай", "Ø5.02 м, Avcoat абляцийн материал. Сарнаас буцахдаа 11 км/с хурдтай агаар мандалд орж ~2 800 °C хүртэл халахад гадна давхарга нь шатаж дулааныг авч одно.");
  const bs = put(cm, h.lathe([[2.51, 0.44], [2.46, 0.62], [0.78, 3.0], [0.6, 3.3]], h.M.silver), 0, 1.0, 0); info(bs, "Багийн модуль", "4 сансрын нисэгч, 9 м³ амьдрах эзэлхүүн, 21 хоног бие даан ажиллана. Удирдлагын самбар, суудал, амьдрал тэтгэх систем, шүхрүүд энд байрлана. Дэлхийд буцаж ирдэг цорын ганц хэсэг.");
  for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 0.42 + Math.PI / 2, rr = 1.84; put(cm, h.box(0.36, 0.3, 0.05, h.M.dark), Math.cos(a) * rr, 2.55, Math.sin(a) * rr, -0.6, -a + Math.PI / 2, 0, 0); }
  const dock = new T.Group(); cm.add(dock); put(dock, h.cyl(0.6, 0.35, h.M.alu), 0, 4.3, 0); put(dock, h.cyl(0.68, 0.08, h.M.steel), 0, 4.65, 0); for (let k = 0; k < 3; k++) put(dock, h.box(0.1, 0.25, 0.3, h.M.steel), Math.cos(k * TAU / 3) * 0.5, 4.7, Math.sin(k * TAU / 3) * 0.5, 0, -k * TAU / 3, 0);
  info(dock, "Залгах төхөөрөмж", "Олон улсын стандартын (IDSS) залгах цагираг: станц эсвэл Сарны буух модультай холбогдож, 80 см-ийн хонгилоор баг шилжинэ.");
  for (const sg of [1, -1]) { const an = put(sm, h.dish(0.28, 0.09, h.M.white), sg * 1.2, -2.12, 1.3, Math.PI, 0, 0); info(an, "Холбооны антенн", "S ба Ka зурвасын антеннууд: дуу, телеметр, өндөр нягтралтай видеог Дэлхий рүү дамжуулна."); }
  // чиглэл: сүүл (нарны зайн нормаль) Нар руу; θ — хазайлт
  const sunD = S.sun.fixed.clone().normalize(), q0 = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), sunD), ax = new T.Vector3().crossVectors(sunD, new T.Vector3(0, 1, 0)).normalize(), qt = new T.Quaternion(), va = new T.Vector3(), vb = new T.Vector3();
  const aSun = S.arrow([0, 0, 0], [0, 1, 0], { color: "#ffd166", parent: R, width: 0.07 }), aN = S.arrow([0, 0, 0], [0, 1, 0], { color: "#38bdf8", parent: R, width: 0.07 });
  S.mark(() => va.copy(sunD).multiplyScalar(12.6), "Нар руу", { color: "#ffd166" }); const mN = S.mark(() => vb.set(0, -1, 0).applyQuaternion(craft.quaternion).multiplyScalar(10.4), "", { color: "#7dd3fc" });
  let dl = null, dl0 = 3; S.V.scene.traverse((o) => { if (o.isDirectionalLight && !dl) dl = o; }); if (dl) dl0 = dl.intensity;
  let th = 0, exk = 0, exT = 0, batt = BATT, done = new Set(), nrow = 0, sunGo = false, PZ = {};
  /* P(θ) — зай бүрийн цэгийг θ-ээр эрэмбэлнэ; 1 а.н. = цуваа 0, бусад зай тус бүр цуваа 1-д NaN-аар тусгаарласан тусдаа муруй (зигзаггүй). */
  function plotP() { const srt = (m) => [...m].sort((a, b) => a[0] - b[0]), o = []; for (const d of Object.keys(PZ).map(Number).sort((a, b) => a - b)) if (d !== 1) { if (o.length) o.push([NaN, NaN]); o.push(...srt(PZ[d])); } X.plotSet(0, PZ[1] ? srt(PZ[1]) : []); X.plotSet(1, o); }
  const dAU = () => +X.p.d || 1, flux = () => S0 / (dAU() * dAU()), Pgen = () => (AREA * EFF * flux() * Math.max(0, Math.cos(th * D2R))) / 1e3, need = () => 3.5 + 0.95 * (+X.p.crew || 4);
  function orient() { qt.setFromAxisAngle(ax, th * D2R); craft.quaternion.copy(qt).multiply(q0); aSun.set(va.copy(sunD).multiplyScalar(8.5), vb.copy(sunD).multiplyScalar(12)); vb.set(0, -1, 0).applyQuaternion(craft.quaternion); aN.set(va.copy(vb).multiplyScalar(4.2), vb.multiplyScalar(9.8)); mN.set("нормаль, θ = " + th.toFixed(0) + "°"); }
  function lines() { X.chartCfg({ lines: [{ y: +need().toFixed(2), n: "Хэрэглээ", c: "#e11d48" }] }); if (dl) dl.intensity = clamp(dl0 / (dAU() * dAU()), 0.12, dl0 * 2.2); }
  S.clock.text = () => "Батарей " + fmt.num((batt / BATT) * 100, 3) + " %<small>" + (Pgen() >= need() ? "цэнэглэж байна" : "цэнэг алдаж байна") + " · 1 с = 5 мин</small>";
  pickInfo(S, () => X.step(0));
  return {
    goal: "«Орион» маягийн багтай хөлгийн <b>модуль, систем бүрийг</b> задалж танилцаад, нарны зайн <b>чадал Нарны чиглэл (cos θ) ба зайнаас (1/d²)</b> хэрхэн хамаарахыг хэмжиж, хөлгийн цахилгааны тэнцлийг гаргана.",
    kit: ["Багийн модуль, үйлчилгээний модуль, 4 далавч нарны зай (45.6 м²), гол ба туслах хөдөлгүүрүүд", "Чадал хэмжигч (ваттметр), батарей 14.4 кВт·ц", "Нарны чиглэл (шар сум) ба нарны зайн нормаль (цэнхэр сум)", "Доор — 420 км өндрөөс харагдах Дэлхий"],
    theory: "Нарны зайн чадал: <b>P = η · A · S · cos θ</b>, энд A = 45.6 м², η = 0.18 (системийн үр ашиг), θ — хавтангийн нормаль ба Нарны цацрагийн хоорондох өнцөг.<br>Нарны цацрагийн урсгал зайн квадратаар буурна: <b>S = 1 361 Вт/м² / d²</b> (d — а.н.). Бархасбадийн орчимд (5.2 а.н.) 27 дахин бага.<br>Хэрэглээ: суурь систем 3.5 кВт + хүн бүрд 0.95 кВт (агаар цэвэршүүлэх, дулаан, ус). P &lt; хэрэглээ бол зөрүүг <b>батарей</b> нөхнө: 14.4 кВт·ц.<br>Иймээс хөлөг «сүүлээ Нар руу» харуулж нисдэг бөгөөд далавчнууд Нарыг дагаж эргэдэг.",
    safety: "Бүх далавчийг нэг хавтгайд (хөлгийн тэнхлэгт перпендикуляр) гэж үзсэн; бодит далавч хоёр тэнхлэгээр эргэдэг. Дэлхийн сүүдэрт орохыг тооцоогүй. Дэлхий 1:1000 масштабаар ойртуулж дүрслэгдсэн. Эд ангийн тоо, хэмжээ ойролцоо.",
    steps: ["Хөлгийн эргэн тойронд нисэж, эд анги дээр дарж үүргийг нь унш; «Задлах» товчоор модулиудыг салга.", "θ = 0° үед чадлыг бүртгэ. Дараа нь θ-г 15°-аар нэмж тус бүрийг бүртгэ.", "Графикаас P(θ) муруйг ажигла: аль өнцөгт чадал хэрэглээнээс доош ордог вэ?", "Нарнаас зайг өөрчилж (Сугар, Ангараг, Бархасбадь) θ = 0° дээр дахин хэмж.", "Багийн тоог өөрчилж батарейн цэнэг хэрхэн өөрчлөгдөхийг ажигла."],
    params: [
      { k: "th", n: "Хөлгийн хазайлт θ (Нарнаас)", u: "°", min: 0, max: 90, step: 5, v: 0 },
      { k: "d", n: "Нарнаас зай", opts: [[1, "Дэлхий — 1 а.н."], [0.72, "Сугар — 0.72 а.н."], [1.52, "Ангараг — 1.52 а.н."], [2.77, "Церера — 2.77 а.н."], [5.2, "Бархасбадь — 5.2 а.н."]], v: 1 },
      { k: "crew", n: "Багийн тоо", u: "хүн", min: 1, max: 6, step: 1, v: 4 },
    ],
    actions: [{ k: "rec", n: "Чадлыг бүртгэх", pri: true, icon: "plus" }, { k: "sun", n: "Нар руу чиглүүлэх", icon: "zap" }, { k: "ex", n: "Задлах / угсрах", icon: "shuffle" }],
    chart: { x: "Хазайлт θ, °", y: "Чадал P, кВт", type: "both", series: [{ n: "Хэмжилт (1 а.н.)", c: "#2563eb" }, { n: "Өөр зайд", c: "#f59e0b" }] },
    cols: ["d, а.н.", "S, Вт/м²", "θ, °", "cos θ", "P, кВт", "Хэрэглээ, кВт", "Тэнцэл, кВт"],
    reset() { done = new Set(); PZ = {}; nrow = 0; th = +X.p.th || 0; exk = exT = 0; batt = BATT; sunGo = false; orient(); lines(); cm.position.y = ad.position.y = 0; S.card(null); S.frame({ center: [0, 0.3, 0], w: 20, h: 14, dir: [0.9, 0.3, -0.3] }, 0); },
    onParam(k) { if (k === "d" || k === "crew") lines(); if (k === "th") sunGo = false; },
    onAction(k) {
      if (k === "ex") { exT = exT > 0.5 ? 0 : 1; X.step(0); return; }
      if (k === "sun") { sunGo = true; X.setParam("th", 0); return; }
      const tt = Math.round(th), id = dAU() + "/" + tt; if (Math.abs(th - (+X.p.th || 0)) > 0.6) { X.note("Хөлөг эргэж дуустал хүлээнэ үү."); return; } if (done.has(id)) { X.note("Энэ өнцөг, зайд хэмжсэн — өөр утга сонго."); return; } done.add(id);
      const P = Pgen() * (1 + 0.012 * (S.rnd() - 0.5)), nd = need(); X.row([dAU(), Math.round(flux()), tt, +Math.cos(tt * D2R).toFixed(3), +P.toFixed(2), +nd.toFixed(2), +(P - nd).toFixed(2)]); (PZ[dAU()] = PZ[dAU()] || new Map()).set(tt, +P.toFixed(2)); plotP(); nrow++; X.step(1);
      if (dAU() !== 1) X.step(3); if (nrow >= 5) { X.step(2); const P0 = (AREA * EFF * S0) / 1e3, tc = Math.acos(clamp(nd / P0, 0, 1)) * R2D;
        X.result("Чадал өнцгөөс <b>P = P₀·cos θ</b> хуулиар хамаарна: 1 а.н.-д P₀ = η·A·S = " + P0.toFixed(1) + " кВт, 60°-т яг хагас нь. " + (+X.p.crew) + " хүний хэрэглээ " + nd.toFixed(1) + " кВт тул хөлөг Нарнаас <b>" + tc.toFixed(0) + "°</b>-аас их хазайвал батарейгаа идэж эхэлнэ. Зайнаас <b>1/d²</b>-аар буурна: Ангарагийн орчимд " + (P0 / 1.52 / 1.52).toFixed(1) + " кВт, Бархасбадийн орчимд ердөө " + (P0 / 27.04).toFixed(2) + " кВт — тиймээс алсын хөлгүүд асар том нарны зай эсвэл цөмийн үүсгүүр (RTG) ашигладаг."); }
    },
    tick(dt) {
      const to = +X.p.th || 0; if (Math.abs(to - th) > 0.01) { th += clamp(to - th, -dt * 28, dt * 28); orient(); } else if (th !== to) { th = to; orient(); }
      if (Math.abs(exT - exk) > 0.001) { exk += clamp(exT - exk, -dt * 1.2, dt * 1.2); cm.position.y = exk * 2.6; ad.position.y = exk * 1.2; wings.forEach((W, i) => { W.position.y = -1.55 - exk * 0.0; }); }
      batt = clamp(batt + (Pgen() - need()) * dt * (300 / 3600), 0, BATT); earth.spin(S.t * 0.004);
    },
    read() { const P = Pgen(), nd = need(); return [["Нарны урсгал S", fmt.num(flux(), 4), "Вт/м²"], ["Хазайлт θ", th.toFixed(0), "°"], ["Үйлдвэрлэл P", fmt.num(P, 3), "кВт"], ["Хэрэглээ", fmt.num(nd, 3), "кВт"], ["Тэнцэл", (P - nd >= 0 ? "+" : "") + fmt.num(P - nd, 3), "кВт"], ["Батарей", fmt.num(batt, 3), "кВт·ц"]]; },
    snap: () => ({ b: batt, e: exT }), load(s) { if (Number.isFinite(s.b)) batt = clamp(s.b, 0, BATT); if (s.e === 0 || s.e === 1) exT = s.e; },
  };
} };

/* ======================= m04 — Хиймэл дагуулын бүтэц ======================= */
/* 300 кг-ын ажиглалтын жижиг дагуул. Урвалын дугуй: I = 0.01–0.05 кг·м², ±6 000 эрг/мин (жижиг дагуулын үйлдвэрийн дугуйн ердийн үзүүлэлт),
   моторын момент 0.5 Н·м (бодитоор 0.02–0.2 Н·м — хурдан харуулахын тулд их авсан). Дагуулын инерцийн момент: далавч дэлгэсэн 62, эвхсэн 24 кг·м². */
function buildSat(S) {
  const T = S.T, h = S.hw, g = new T.Group(), busM = h.M.foil.clone(), ins = new T.Group(); g.add(ins);
  const bus = info(put(g, h.box(1.0, 1.2, 1.0, busM), 0, -0.6, 0), "Их бие (платформ)", "Хөнгөн цагаан зөгийн үүрэн хавтангаар хийсэн хайрцаг. Алтлаг олон давхар тусгаарлагч (MLI) нь −150 … +120 °C-ийн хэлбэлзлээс дотор талыг хамгаална.");
  put(g, h.box(1.05, 0.04, 1.05, h.M.alu), 0, 0.6, 0); put(g, h.box(1.05, 0.04, 1.05, h.M.alu), 0, -0.64, 0);
  const wings = [];
  for (const sg of [1, -1]) { const W = new T.Group(); W.position.set(sg * 0.5, 0.1, 0); W.rotation.x = -0.9; g.add(W); wings.push(W);
    put(W, h.cyl(0.022, 0.5, h.M.steel), 0, 0, 0, 0, 0, -sg * Math.PI / 2); for (let i = 0; i < 3; i++) { put(W, h.panel(1.0, 0.9, { cols: 4, rows: 3 }), sg * (1.0 + i * 1.03), 0, 0); put(W, h.box(0.03, 0.9, 0.03, h.M.alu), sg * (0.49 + i * 1.03), -0.45, -0.02); }
    info(W, "Нарны зайн далавч", "3 хавтан, 2.7 м². Гурвалсан шилжилттэй галлий-арсенидын эс (үр ашиг ~30 %), ~1 кВт. Хөөргөхөд эвхээтэй, тойрог замд дэлгэгдэнэ."); }
  const dish = new T.Group(); dish.position.set(0.12, -0.66, 0.1); g.add(dish); put(dish, h.dish(0.42, 0.15, h.M.white), 0, -0.16, 0, Math.PI, 0, 0).position.y = -0.02; put(dish, h.cyl(0.03, 0.26, h.M.steel), 0, -0.28, 0); for (let k = 0; k < 3; k++) put(dish, h.cyl(0.008, 0.36, h.M.steel), Math.cos(k * TAU / 3) * 0.3, -0.36, Math.sin(k * TAU / 3) * 0.3, Math.sin(k * TAU / 3) * 0.75, 0, -Math.cos(k * TAU / 3) * 0.75);
  info(dish, "Өндөр өсгөлттэй антенн", "X зурвасын параболын антенн: ажиглалтын өгөгдлийг газрын станц руу секундэд хэдэн зуун мегабитээр дамжуулна. Үргэлж Дэлхий рүү харна.");
  const cam = info(put(g, h.cyl(0.15, 0.42, h.M.dark, { open: true }), -0.28, -1.06, -0.22), "Дуран-камер", "Дэлхийг ажиглах оптик дуран: 30 см-ийн толь, 600 км өндрөөс газрын 1–2 м-ийн нарийвчлалтай зураг авна. Хаалт нь гэрлийн хаягдлаас хамгаална."); put(cam, h.cyl(0.13, 0.02, h.M.glass), 0, 0.3, 0);
  for (const [x, z, rz] of [[0.3, 0.3, 0.5], [-0.3, 0.32, -0.5]]) info(put(g, h.cyl(0.055, 0.2, h.M.dark), x, 0.62, z, 0.3, 0, rz), "Одны мөрдөгч", "Жижиг камер оддын зургийг каталогтой тулгаж дагуулын чиглэлийг өнцгийн хэдхэн секундын нарийвчлалтай тодорхойлно.");
  const om = info(put(g, h.cyl(0.008, 0.55, h.M.steel), -0.38, 0.62, -0.38), "Бүх чиглэлийн антенн", "S зурвасын антенн: дагуул ямар ч чиглэлтэй байсан газраас команд хүлээн авч, телеметр дамжуулна."); put(om, h.ball(0.025, h.M.gold), 0, 0.55, 0);
  info(put(g, h.cyl(0.09, 0.03, h.M.white), 0.05, 0.62, -0.3), "GPS хүлээн авагч", "Навигацийн дагуулуудын дохиогоор өөрийн байрлал, хурдыг метрийн нарийвчлалтай тодорхойлно.");
  for (const [x, z] of [[0.46, 0.46], [-0.46, 0.46], [0.46, -0.46], [-0.46, -0.46]]) info(put(g, h.nozzle(0.012, 0.04, 0.1), x, -0.66, z, 0, 0, x > 0 ? 0.5 : -0.5), "Тойрог замын хөдөлгүүр", "1 Н-ийн гидразин хөдөлгүүр: тойрог замын өндрийг барих, урвалын дугуйн хуримтлагдсан импульсийг «буулгах»-д хэрэглэнэ.");
  info(put(g, h.box(0.9, 1.0, 0.025, h.paint("#f6f8fa", 0.3)), 0, -0.5, -0.515), "Радиатор", "Цагаан гадаргуу нь электроникийн дулааныг хэт улаан цацрагаар сансарт ялгаруулна — вакуумд дулаан зайлуулах цорын ганц арга.");
  const boom = new T.Group(); boom.position.set(0, 0.2, -0.52); boom.rotation.x = -Math.PI / 2; g.add(boom); put(boom, h.truss(1.7, 0.07, h.M.alu, 9)); put(boom, h.box(0.12, 0.12, 0.12, h.M.dark), 0, 1.7, 0);
  info(boom, "Соронзон хэмжигчийн дам нуруу", "Мэдрэгчийг их биеийн электроникийн соронзон орноос холдуулна. Дэлхийн соронзон орны чиглэлээр байрлал тодорхойлоход тусална.");
  // дотор тал: урвалын дугуйнууд, батарей, компьютер, түлшний сав
  const mkWheel = (ax) => { const w = new T.Group(), rot = new T.Group(); w.add(rot); put(rot, h.cyl(0.17, 0.06, h.M.steel), 0, -0.03, 0); put(rot, h.box(0.32, 0.066, 0.05, h.M.gold), 0, -0.033, 0); put(rot, h.box(0.05, 0.066, 0.32, h.M.gold), 0, -0.033, 0); put(w, h.cyl(0.19, 0.02, h.M.dark), 0, -0.06, 0);
    if (ax === "x") w.rotation.z = Math.PI / 2; if (ax === "z") w.rotation.x = Math.PI / 2; w.userData.rot = rot; ins.add(w); return w; };
  const wy = mkWheel("y"); wy.position.set(0, 0.25, 0); info(wy, "Урвалын дугуй (Y тэнхлэг)", "Цахилгаан мотортой хүнд дугуй. Дугуйг нэг тийш хурдасгахад дагуул <b>эсрэг тийш</b> эргэнэ — өнцгийн импульс хадгалагдана. Түлш зарцуулахгүйгээр чиглэлээ өөрчилнө.");
  const wx = mkWheel("x"); wx.position.set(0.3, -0.15, 0.2); info(wx, "Урвалын дугуй (X тэнхлэг)", "Гурван тэнхлэгт тус бүр нэг дугуй (ихэвчлэн нөөц 4 дэх нь ташуу) байрлана."); const wz = mkWheel("z"); wz.position.set(-0.2, -0.15, 0.3); info(wz, "Урвалын дугуй (Z тэнхлэг)", "Гурван тэнхлэгт тус бүр нэг дугуй байрлана.");
  info(put(ins, h.box(0.5, 0.22, 0.3, h.paint("#1d4ed8", 0.5)), -0.15, -0.55, -0.25), "Лити-ион батарей", "Дэлхийн сүүдэрт (тойрог бүрийн ~35 минут) дагуулыг тэжээнэ. Жилд ~5 500 удаа цэнэглэгдэж, цэнэг алдана.");
  info(put(ins, h.box(0.34, 0.2, 0.26, h.paint("#15803d", 0.6)), 0.25, -0.5, -0.2), "Удирдлагын компьютер", "Цацрагт тэсвэртэй процессор: чиглэл удирдах, өгөгдөл хадгалах, командыг биелүүлэх, эвдрэл гарвал аюулгүй горимд шилжих.");
  info(put(ins, h.ball(0.17, h.M.silver), 0.22, 0.05, -0.22), "Түлшний сав", "Титан бөмбөлөг сав: ~30 кг гидразин — 5–7 жилийн тойрог замын залруулгад хүрнэ.");
  const ptr = put(g, h.box(0.05, 0.03, 0.9, h.paint("#e11d48", 0.4)), 0, 0.64, 0.75);
  return { g, busM, wings, wy, wx, wz, ptr, xray(on) { g.traverse((o) => { for (const m of [].concat(o.material || [])) if (m === busM || m.userData?.bus) { m.transparent = !!on; m.opacity = on ? 0.16 : 1; m.depthWrite = !on; m.needsUpdate = true; } }); } };
}
MODES.m04 = { title: "Хиймэл дагуулын бүтэц", scene: { unit: 1, hardware: true, sky: { mw: 0.6 }, fly: { max: 6 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, TQ = 0.5, WMAX = 6000 * TAU / 60;
  const earth = S.planet("earth", { r: 6371, pos: [0, -6371 - 600, 0], nav: false, label: false, pole: [1, 0.3, 0.2] }); hwSun(S);
  const sat = buildSat(S); sat.busM.userData.bus = true; R.add(sat.g);
  // тогтмол өнцгийн хүрээ (оддын хүрээнд хөдөлгөөнгүй)
  const ring = new T.Group(); R.add(ring); for (let k = 0; k < 36; k++) { const a = k * TAU / 36, big = k % 9 === 0, m = h.box(0.02, 0.02, big ? 0.34 : 0.14, big ? h.paint("#fde68a") : h.M.white); m.userData.noShadow = true; put(ring, m, Math.sin(a) * 4.3, 0.64, Math.cos(a) * 4.3, 0, a, 0); }
  const mp = new T.Vector3(); S.mark(() => mp.set(0, 0.95, 4.3), "0°", { color: "#fde68a" }); S.mark(() => mp.set(4.3, 0.95, 0), "90°", { color: "#fde68a" }); S.mark(() => mp.set(0, 0.95, -4.3), "180°", { color: "#fde68a" }); S.mark(() => mp.set(-4.3, 0.95, 0), "270°", { color: "#fde68a" });
  let phi = 0, ww = 0, wsp = 0, tS = 0, slew = null, fold = 1, nrow = 0, wang = 0; const done = new Set();
  const Iw = () => +X.p.iw || 0.03, Is = () => 24 + 38 * fold, ws = () => -(Iw() * ww) / Is();
  S.clock.text = () => "Өнгөрсөн: " + fmt.time(tS) + "<small>цаг " + X.p.rate + "× хурдассан</small>";
  pickInfo(S, () => X.step(0));
  function step(d) {
    if (slew) { const err = slew.to - phi, w = ws(), tq = clamp(Is() * (0.3 * err - 1.1 * w), -TQ, TQ); ww = clamp(ww - (tq / Iw()) * d, -WMAX, WMAX);
      if (Math.abs(err) < 0.002 && Math.abs(w) < 2e-4) { slew = null; X.setParam("rpm", Math.round((ww * 60 / TAU) / 100) * 100); X.note("Эргэлт дууслаа: дагуул 90° эргэж зогслоо, дугуй ч зогссон."); X.step(3); } }
    else { const wt = (+X.p.rpm || 0) * TAU / 60, mx = (TQ / Iw()) * d; ww += clamp(wt - ww, -mx, mx); }
    phi += ws() * d; tS += d; }
  return {
    goal: "Ажиглалтын хиймэл дагуулын <b>гадна, дотор эд ангитай</b> танилцаж, <b>урвалын дугуй</b>-гаар дагуулыг түлшгүйгээр эргүүлнэ. Дугуй ба дагуулын өнцөг хурдыг хэмжиж <b>өнцгийн импульс хадгалагдах хуулийг</b> шалган, дагуулын инерцийн моментыг олно.",
    kit: ["300 кг-ын ажиглалтын дагуул: их бие, нарны зай, антенн, дуран, одны мөрдөгч, хөдөлгүүр", "Дотор: 3 урвалын дугуй, батарей, компьютер, түлшний сав («Тунгалаг их бие» горим)", "Гироскоп (өнцөг хурд хэмжигч), өнцгийн хуваарьт цагираг", "Улаан заагч — дагуулын «хамар»"],
    theory: "Гадны хүчний моментгүй үед <b>өнцгийн импульс хадгалагдана</b>: I<sub>д</sub>·ω<sub>д</sub> + I<sub>дуг</sub>·ω<sub>дуг</sub> = 0, иймд <b>ω<sub>д</sub> = −(I<sub>дуг</sub> / I<sub>д</sub>)·ω<sub>дуг</sub></b>. Дугуй нэг тийш эргэхэд дагуул эсрэг тийш, инерцийн моментын харьцаагаар удаан эргэнэ.<br>Дугуйн өнцгийн импульс H = I<sub>дуг</sub>·ω<sub>дуг</sub> (Н·м·с). Моторын момент M бол хурдатгал ε = M / I.<br>Нарны зайг эвхэхэд I<sub>д</sub> багасаж, ижил H-д дагуул хурдан эргэнэ (гараа хумьсан тэшүүрчин шиг).<br>Дагуулыг зогсоохдоо дугуйг буцааж зогсооно: дагуул шинэ чиглэлдээ үлдэнэ. Ингэж дуран, антеннаа онилдог.",
    safety: "Моторын моментыг бодитоос 5–10 дахин их авч, цагийг хурдасгасан. Ганц Y тэнхлэгийг авч үзсэн; гадны момент (агаарын үлдэгдэл, соронзон орон, нарны даралт)-ыг тооцоогүй. Дугуйн эргэлтийг нүдэнд харагдахаар удаашруулж дүрсэлсэн.",
    steps: ["Дагуулын эргэн тойронд нисэж эд анги дээр дар; «Тунгалаг их бие»-г асааж дотор талыг хар.", "Дугуйн хурдыг 2 000 эрг/мин болгож, дагуул аль тийш, ямар хурдтай эргэхийг ажигла.", "«Хэмжилтийг бүртгэх» товчоор ω-уудыг бичиж ав; дугуйн хурдыг өөрчилж 4-өөс доошгүй удаа давт.", "Дугуйг 0 болгож дагуулыг зогсоо, эсвэл «90° эргүүлэх» автомат маневрыг ажигла.", "Нарны зайг эвхэж, эсвэл өөр дугуй сонгож харьцааг дахин хэмж."],
    params: [
      { k: "rpm", n: "Дугуйн зорилтот хурд", u: "эрг/мин", min: -6000, max: 6000, step: 100, v: 2000 },
      { k: "iw", n: "Дугуйн инерцийн момент", opts: [[0.03, "0.03 кг·м² (дунд)"], [0.01, "0.01 кг·м² (жижиг)"], [0.05, "0.05 кг·м² (том)"]], v: 0.03 },
      { k: "wing", n: "Нарны зай дэлгэсэн", bool: true, v: true },
      { k: "xr", n: "Тунгалаг их бие", bool: true, v: true },
      { k: "rate", n: "Цагийн хурд", opts: [[5, "5×"], [1, "1× (бодит)"], [10, "10×"]], v: 5 },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "slew", n: "90° эргүүлэх", icon: "arrow" }, { k: "stop", n: "Дугуйг зогсоох", icon: "stop" }],
    chart: { x: "Дугуйн хурд, эрг/мин", y: "Дагуулын өнцөг хурд, °/с", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }] },
    cols: ["I дугуй, кг·м²", "ω дугуй, эрг/мин", "H дугуй, Н·м·с", "ω дагуул, °/с", "I дагуул = H/ω, кг·м²"],
    reset() { phi = ww = tS = wang = 0; slew = null; nrow = 0; done.clear(); fold = X.p.wing ? 1 : 0; sat.xray(!!X.p.xr); S.card(null); S.frame({ center: [0, 0, 0], w: 9.5, h: 6.2, dir: [0.35, 0.5, 0.8] }, 0); },
    onParam(k) { if (k === "xr") { sat.xray(!!X.p.xr); X.step(0); } else if (k === "iw") { ww = 0; slew = null; X.note("Дугуй солигдлоо: хурд 0-ээс эхэлнэ."); } else if (k === "rpm") { slew = null; X.step(1); } else if (k === "wing") X.step(4); },
    onAction(k) {
      if (k === "stop") { slew = null; X.setParam("rpm", 0); return; }
      if (k === "slew") { if (slew) return; slew = { to: phi + ws() * 0 + Math.PI / 2 }; return; }
      const rpm = ww * 60 / TAU; if (Math.abs(rpm) < 150) { X.note("Дугуй бараг зогссон байна — эхлээд хурдыг нь нэм."); return; }
      const id = Iw() + "/" + Math.round(rpm / 20) + "/" + (fold > 0.5 ? 1 : 0); if (done.has(id)) { X.note("Энэ хурдад хэмжсэн — дугуйн хурдыг өөрчил."); return; } done.add(id);
      const wm = ws() * R2D * (1 + 0.01 * (S.rnd() - 0.5)), H = Iw() * ww; X.row([Iw(), Math.round(rpm), +H.toFixed(2), +wm.toFixed(2), +Math.abs(H / (wm * D2R)).toFixed(1)]); X.plot(0, Math.round(rpm), +wm.toFixed(2)); nrow++; X.step(2);
      if (nrow >= 4) X.result("Дагуулын өнцөг хурд дугуйн хурдтай <b>шууд пропорциональ, эсрэг чиглэлтэй</b>: ω<sub>д</sub> = −(I<sub>дуг</sub>/I<sub>д</sub>)·ω<sub>дуг</sub>. Хэмжилтээс I<sub>д</sub> ≈ <b>" + fmt.num(Is(), 3) + " кг·м²</b> (нарны зай " + (fold > 0.5 ? "дэлгэсэн" : "эвхсэн") + "). Нийт өнцгийн импульс тэг хэвээр: дугуйг зогсооход дагуул мөн зогсоно. Иймд дагуул ганц грамм түлш зарцуулалгүй дуран, антеннаа онилж чаддаг; харин гадны жижиг моментууд дугуйг аажмаар «ханаадаг» тул үе үе хөдөлгүүрээр импульсийг буулгана.");
    },
    tick(dt) {
      const ft = X.p.wing ? 1 : 0; if (fold !== ft) { fold += clamp(ft - fold, -dt * 0.8, dt * 0.8); for (const W of sat.wings) W.scale.x = 0.16 + 0.84 * fold; }
      let rem = dt * (+X.p.rate || 5); while (rem > 1e-9) { const d = Math.min(rem, 0.02); step(d); rem -= d; }
      sat.g.rotation.y = phi; wang += clamp(ww, -14, 14) * dt; sat.wy.userData.rot.rotation.y = wang; earth.spin(S.t * 0.003);
    },
    read() { const a = ((phi * R2D) % 360 + 360) % 360; return [["Дугуйн хурд", fmt.num(ww * 60 / TAU, 4), "эрг/мин"], ["Дугуйн импульс H", fmt.num(Iw() * ww, 3), "Н·м·с"], ["Дагуулын өнцөг хурд", fmt.num(ws() * R2D, 3), "°/с"], ["Дагуулын чиглэл", a.toFixed(1), "°"], ["I дагуул", "?", "кг·м²"]]; },
    busy: () => !!slew || Math.abs(ww) > 1,
    snap: () => ({ phi, ww, tS }), load(s) { if ([s.phi, s.ww, s.tS].every(Number.isFinite)) { phi = s.phi; ww = clamp(s.ww, -WMAX, WMAX); tS = s.tS; } },
  };
} };

// сансрын (hardware биш) үзэгдэлд техникийн загвар: орчны тусгалгүй тул металлыг бүдэг болгож нарны гэрэлд харагдуулна
function spaceMat(g) { g.traverse((o) => { if (!o.material) return; const f = (m) => { const c = m.clone(); if ("metalness" in c) { c.metalness = Math.min(c.metalness, 0.25); c.roughness = Math.max(c.roughness, 0.55); } return c; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); o.userData.pick = false; o.userData.noPick = true; }); return g; }
function miniSat(S, body, scale) { const m = buildSat(S); m.ptr.visible = false; spaceMat(m.g); m.g.scale.setScalar(scale); body.g.add(m.g); return m; }

/* ======================= m05 — Хиймэл дагуулын тойрог зам ======================= */
MODES.m05 = { title: "Хиймэл дагуулын тойрог зам", scene: { unit: 1e6, sky: { mw: 0.55 }, ambient: 0.02, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, MUk = 398600.4418, Rk = 6371;
  S.star({ k: "sun", n: "Нар", r: 695.7, pos: [-137000, 52000, 30000], temp: 5772 });
  const earth = S.planet("earth", { r: 6.371, pos: [0, 0, 0], pole: [0, 1, 0] });
  const sb = S.body({ k: "sat", n: "Хиймэл дагуул", r: 0.03, proc: "flat", colors: ["#d9c27a"], flat: true, parent: earth, prio: 3 }), model = miniSat(S, sb, 0.075);
  const PRE = { iss: [400, 400, 51.6, 0, "ОУСС"], sso: [700, 700, 98, 0, "Нар синхрон"], gps: [20200, 20200, 55, 0, "GPS"], mol: [500, 39850, 63.4, 270, "Молния"], geo: [35786, 35786, 0, 0, "Геостационар"] };
  let a = Rk + 400, e = 0, w = 0, inc = 51.6 * D2R, M = 0, Mtot = 0, tS = 0, E = 0, timing = null, Tm = 0, nrow = 0; const done = new Set();
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), YN = new T.Vector3(0, -1, 0);
  const posE = (EE, out) => { const xp = a * (Math.cos(EE) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(EE), cw = Math.cos(w), sw = Math.sin(w), x = (xp * cw - yp * sw) / 1e3, y = (xp * sw + yp * cw) / 1e3; return out.set(x, y * Math.sin(inc), -y * Math.cos(inc)); };
  const nMot = () => Math.sqrt(MUk / (a * a * a)), rNow = () => a * (1 - e * Math.cos(E)), vNow = () => Math.sqrt(MUk * (2 / rNow() - 1 / a));
  const orb = S.orbit({ at: (u) => posE(u * TAU, v5), anchor: () => E / TAU, color: "#7dd3fc", opacity: 0.8, trail: 0.7, n: 256 });
  const arrow = S.arrow([0, 0, 0], [1, 0, 0], { color: "#fbbf24", width: 0.05 });
  const mPe = S.mark(() => posE(0, v3), "", { color: "#86efac" }), mAp = S.mark(() => posE(Math.PI, v4), "", { color: "#fda4af" });
  S.clock.text = () => "Өнгөрсөн: " + fmt.time(tS) + (timing ? "<small>секунд хэмжигч: " + fmt.time(tS - timing.t0) + "</small>" : "");
  function place() { E = SP.keplerE(M, e); posE(E, sb.pos); posE(E + 0.002, v1).sub(sb.pos).normalize(); const sp = vNow(); arrow.set(sb.pos, v2.copy(sb.pos).addScaledVector(v1, 0.35 + sp * 0.22)); v1.copy(sb.pos).normalize().negate(); model.g.quaternion.setFromUnitVectors(YN, v1); earth.spin(2.2 + WE * tS); }
  function labels() { const hp = a * (1 - e) - Rk, ha = a * (1 + e) - Rk; mPe.set("Перигей " + fmt.num(hp, 4) + " км"); mAp.set(e > 0.002 ? "Апогей " + fmt.num(ha, 4) + " км" : ""); orb.update(true); }
  function fromSliders() { const h1 = +X.p.hp, h2 = +X.p.ha, hp = Math.min(h1, h2), ha = Math.max(h1, h2); a = Rk + (hp + ha) / 2; e = (ha - hp) / (ha + hp + 2 * Rk); inc = (+X.p.inc || 0) * D2R; cancel(); Tm = 0; labels(); place(); }
  function cancel() { if (timing) { timing = null; X.note("Тойрог зам өөрчлөгдсөн тул хугацаа хэмжилт цуцлагдлаа."); } }
  function home(sec) { const ra = (a * (1 + e)) / 1e3; S.frame({ focus: "earth", center: [0, 0, 0], w: ra * 2.5, h: ra * 2.2, dir: [-0.45, 0.6, 0.66] }, sec); }
  function burn(sg) {
    const dv = (sg * (+X.p.dv || 100)) / 1e3, r = rNow(), xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E), k = Math.sqrt(MUk * a) / r; let vx = -k * Math.sin(E), vy = k * Math.sqrt(1 - e * e) * Math.cos(E); const sp = Math.hypot(vx, vy);
    vx += (dv * vx) / sp; vy += (dv * vy) / sp; const v2s = vx * vx + vy * vy, eps = v2s / 2 - MUk / r; if (eps >= -0.5) { X.note("Хурд зугтах хурданд хүрлээ — дагуул Дэлхийг орхино. Маневр цуцлагдлаа."); return; }
    const a2 = -MUk / (2 * eps), hz = xp * vy - yp * vx, ex = (vy * hz) / MUk - xp / r, ey = (-vx * hz) / MUk - yp / r, e2 = Math.hypot(ex, ey), rp = a2 * (1 - e2) - Rk, ra = a2 * (1 + e2) - Rk;
    if (rp < 150) { X.note("Перигей " + Math.round(rp) + " км болж агаар мандалд орно — дагуул шатна. Маневр цуцлагдлаа."); return; } if (ra > 120000) { X.note("Апогей 120 000 км-ээс хэтэрлээ. Маневр цуцлагдлаа."); return; }
    const dw = e2 > 1e-6 ? Math.atan2(ey, ex) : Math.atan2(yp, xp), nu = Math.atan2(yp, xp) - dw, E2 = 2 * Math.atan2(Math.sqrt(1 - e2) * Math.sin(nu / 2), Math.sqrt(1 + e2) * Math.cos(nu / 2));
    a = a2; e = e2; w += dw; M = E2 - e2 * Math.sin(E2); cancel(); Tm = 0; X.setParam("hp", Math.round(rp)); X.setParam("ha", Math.round(ra)); X.setParam("pre", "own"); labels(); place(); home(0.8); X.step(3);
    S.card("<h5>Маневр " + (sg > 0 ? "+" : "−") + X.p.dv + " м/с</h5><table>" + row2("Перигей", fmt.num(rp, 4) + " км") + row2("Апогей", fmt.num(ra, 4) + " км") + row2("Их хагас тэнхлэг a", fmt.num(a, 5) + " км") + row2("Хазгай төв e", e.toFixed(4)) + "</table><small>Хурдаа нэмсэн цэгийн <b>эсрэг талын</b> өндөр өөрчлөгддөг</small>");
  }
  return {
    goal: "Дагуулыг янз бүрийн өндөрт тавьж <b>нэг тойрох хугацааг секунд хэмжигчээр хэмжин</b> Кеплерийн 3-р хуулийг (T² ∝ a³) шалгаж, Дэлхийн массыг тооцно. Хөдөлгүүр асааж хурдаа өөрчлөхөд тойрог зам хэрхэн өөрчлөгдөхийг туршина.",
    kit: ["Дэлхий (бодит масштаб, 1 нэгж = 1 000 км), хиймэл дагуул (харагдахын тулд томруулсан)", "Секунд хэмжигч, хурдны вектор (шар сум)", "Жишээ тойрог замууд: ОУСС, нар синхрон, GPS, Молния, геостационар", "Хөдөлгүүр: хөдөлгөөний чиглэлд / эсрэг Δv"],
    theory: "Тойрог замын хурд (vis-viva): <b>v = √(GM·(2/r − 1/a))</b>; дугуй замд v = √(GM/r). GM = 3.986×10¹⁴ м³/с².<br>Тойрох үе: <b>T = 2π·√(a³ / GM)</b> — зөвхөн их хагас тэнхлэг a-аас хамаарна (Кеплерийн 3-р хууль). Эндээс GM = 4π²a³/T².<br>Эллипс замд перигейд хамгийн хурдан, апогейд хамгийн удаан (2-р хууль).<br>Хөдөлгөөний чиглэлд Δv өгөхөд <b>эсрэг талын</b> өндөр нэмэгдэнэ; эсрэг чиглэлд өгөхөд буурна. 150 км-ээс доош перигейтэй дагуул агаар мандалд шатна.",
    safety: "Дэлхийг төгс бөмбөрцөг гэж үзсэн (хавтгайралтын нөлөө, агаарын үрэлт, Сар-Нарны татах хүчийг тооцоогүй). Маневрыг агшин зуурын гэж үзнэ. Дагуулын загвар ~20 000 дахин томруулсан.",
    steps: ["Жишээ тойрог замыг сонгож дагуулын хөдөлгөөн, хурдны сумыг ажигла.", "«Тойрох хугацааг хэмжих» товчийг дарж нэг бүтэн эргэлтийг хүлээ — мөр хүснэгтэд нэмэгдэнэ.", "Өөр өөр өндөрт (4-өөс доошгүй) давтаж lg T – lg a графикийн налууг ол.", "Перигей дээр «Хурд нэмэх» товчийг дар: апогей хэрхэн өөрчлөгдөв? Апогей дээр давтаж тойрог замаа дугуйруул.", "Хүснэгтийн GM баганаас Дэлхийн массыг M = GM / G томьёогоор тооцоол."],
    params: [
      { k: "pre", n: "Жишээ тойрог зам", opts: [["iss", "ОУСС — 400 км, 51.6°"], ["sso", "Нар синхрон — 700 км, 98°"], ["gps", "GPS — 20 200 км, 55°"], ["mol", "Молния — 500 × 39 850 км, 63.4°"], ["geo", "Геостационар — 35 786 км, 0°"], ["own", "Өөрийн тохиргоо"]], v: "iss" },
      { k: "hp", n: "Перигейн өндөр", u: "км", min: 200, max: 40000, step: 50, v: 400 },
      { k: "ha", n: "Апогейн өндөр", u: "км", min: 200, max: 40000, step: 50, v: 400 },
      { k: "inc", n: "Хазайлт i", u: "°", min: 0, max: 98, step: 1, v: 51.6 },
      { k: "dv", n: "Маневрын Δv", u: "м/с", min: 10, max: 1000, step: 10, v: 100 },
      { k: "rate", n: "Цагийн хурд", opts: [[900, "1 с = 15 мин"], [60, "1 с = 1 мин"], [300, "1 с = 5 мин"], [3600, "1 с = 1 цаг"], [10800, "1 с = 3 цаг"]], v: 900 },
    ],
    actions: [{ k: "pro", n: "Хурд нэмэх (+Δv)", icon: "arrow" }, { k: "retro", n: "Хурд хасах (−Δv)", icon: "arrow" }, { k: "meas", n: "Тойрох хугацааг хэмжих", pri: true, icon: "timer" }],
    chart: { x: "lg a (км)", y: "lg T (мин)", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }] },
    cols: ["Перигей, км", "Апогей, км", "a, км", "e", "T, мин", "v перигей, км/с", "v апогей, км/с", "GM = 4π²a³/T², ×10¹⁴ м³/с²"],
    reset() { M = 2.3; Mtot = tS = 0; w = 0; timing = null; Tm = 0; nrow = 0; done.clear(); fromSliders(); home(0); S.card(null); },
    onParam(k) {
      if (k === "pre") { const p = PRE[X.p.pre]; if (!p) return; X.setParam("hp", p[0]); X.setParam("ha", p[1]); X.setParam("inc", p[2]); w = p[3] * D2R; fromSliders(); const T0 = TAU / nMot(); X.setParam("rate", T0 < 15000 ? 900 : T0 < 50000 ? 3600 : 10800); home(0.8); X.step(0); }
      else if (k === "hp" || k === "ha" || k === "inc") { if (k !== "inc") w = 0; X.setParam("pre", "own"); fromSliders(); if (k !== "inc") home(0.5); }
    },
    onAction(k) {
      if (k === "pro") return burn(1); if (k === "retro") return burn(-1);
      if (timing) { X.note("Хэмжилт явагдаж байна — бүтэн тойрог дуустал хүлээнэ үү."); return; } timing = { M0: Mtot, t0: tS }; X.step(1);
    },
    tick(dt) {
      const ds = dt * (+X.p.rate || 900), n = nMot(); tS += ds; M += n * ds; Mtot += n * ds; if (M > TAU) M -= TAU; place();
      if (timing && Mtot - timing.M0 >= TAU) { const Tx = tS - (Mtot - timing.M0 - TAU) / n - timing.t0; Tm = Math.round(Tx * (1 + 0.0006 * (S.rnd() - 0.5))); timing = null;
        const hp = a * (1 - e) - Rk, ha = a * (1 + e) - Rk, id = Math.round(a / 5) + "/" + e.toFixed(3); if (done.has(id)) { X.note("T = " + fmt.num(Tm / 60, 5) + " мин. Энэ тойрог зам хүснэгтэд бий."); return; } done.add(id);
        const gm = (4 * Math.PI * Math.PI * Math.pow(a * 1e3, 3)) / (Tm * Tm); X.row([Math.round(hp), Math.round(ha), Math.round(a), +e.toFixed(4), +(Tm / 60).toFixed(2), +Math.sqrt(MUk * (1 + e) / (a * (1 - e))).toFixed(3), +Math.sqrt(MUk * (1 - e) / (a * (1 + e))).toFixed(3), +(gm / 1e14).toFixed(3)]);
        X.plot(0, +Math.log10(a).toFixed(4), +Math.log10(Tm / 60).toFixed(4)); nrow++; X.step(2);
        if (nrow >= 4) { X.step(4); X.result("lg T – lg a графикийн налуу <b>1.5</b>: T² ∝ a³ (Кеплерийн 3-р хууль). 400 км-ийн ОУСС 92 минутад, 20 200 км-ийн GPS 12 цагт, 35 786 км-ийн дагуул яг 23 ц 56 мин-д (Дэлхийн нэг эргэлт) тойрно. Хэмжилтээс GM ≈ " + (gm / 1e14).toFixed(3) + "×10¹⁴ м³/с² → Дэлхийн масс M = GM/G ≈ <b>" + fmt.sci(gm / C.G, 3) + " кг</b>. Үе нь зөвхөн a-аас хамаарах тул ижил a-тай дугуй ба сунасан зам ижил хугацаанд тойрно."); } }
    },
    read() { const r = rNow(); return [["Өндөр", fmt.num(r - Rk, 4), "км"], ["Хурд v", fmt.num(vNow(), 4), "км/с"], ["Их хагас тэнхлэг a", fmt.num(a, 5), "км"], ["Хазгай төв e", e.toFixed(4), ""], ["Хэмжсэн үе T", Tm ? fmt.num(Tm / 60, 5) : timing ? "…" : "—", "мин"]]; },
    busy: () => !!timing,
    snap: () => ({ a, e, w, M, tS }), load(s) { if ([s.a, s.e, s.w, s.M, s.tS].every(Number.isFinite) && s.a > Rk + 100 && s.a < 2e5 && s.e >= 0 && s.e < 0.95) { a = s.a; e = s.e; w = s.w; M = s.M; tS = s.tS; inc = (+X.p.inc || 0) * D2R; labels(); place(); } },
  };
} };

/* ======================= m06 — Геостационар тойрог зам ======================= */
MODES.m06 = { title: "Геостационар тойрог зам", scene: { unit: 1e6, sky: { mw: 0.55 }, ambient: 0.03, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, MUk = 398600.4418, Rk = 6371, LAT = 47.92 * D2R, LON = 106.92 * D2R, TH0 = 2.75 - LON, SUN0 = [-140000, 40000, 20000], NT = 700;
  const sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: SUN0, temp: 5772 });
  const earth = S.planet("earth", { r: 6.371, pos: [0, 0, 0], pole: [0, 1, 0] });
  const sb = S.body({ k: "sat", n: "Холбооны дагуул", r: 0.035, proc: "flat", colors: ["#d9c27a"], flat: true, parent: earth, prio: 3 }), model = miniSat(S, sb, 0.09);
  const ubm = new T.Mesh(new T.SphereGeometry(0.012, 12, 8), new T.MeshBasicMaterial({ color: 0xff3355 })); ubm.position.set(Math.cos(LAT) * Math.cos(LON), Math.sin(LAT), -Math.cos(LAT) * Math.sin(LON)).multiplyScalar(1.002); earth.mesh.add(ubm);
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), v4 = new T.Vector3(), ub = new T.Vector3(), si = new T.Vector3(), YN = new T.Vector3(0, -1, 0);
  let tS = 0, uS = 0, lamAcc = 0, lamPrev = null, meas = null, nrow = 0, el = 0, rng = 0, lamSub = 0, latSub = 0, tn = 0, lastS = -1e9, found = false; const done = new Set();
  const hKm = () => (+X.p.hb || 0) + (+X.p.hf || 0), rK = () => Rk + hKm(), nMot = () => Math.sqrt(MUk / Math.pow(rK(), 3)), thE = () => TH0 + WE * tS, thV = () => (X.p.frame ? WE * tS : 0);
  const rot = (v, th) => { const c = Math.cos(th), s = Math.sin(th), x = v.x * c - v.z * s, z = v.z * c + v.x * s; v.x = x; v.z = z; return v; }; // азимутыг −th-ээр эргүүлнэ (эргэдэг хүрээ рүү)
  const satI = (uu, out) => { const Om = LON + TH0, r = rK() / 1e3, inc = (+X.p.inc || 0) * D2R, cu = Math.cos(uu), su = Math.sin(uu), ci = Math.cos(inc); return out.set(r * (cu * Math.cos(Om) - su * ci * Math.sin(Om)), r * su * Math.sin(inc), r * (-cu * Math.sin(Om) - su * ci * Math.cos(Om))); };
  const orb = S.orbit({ at: (u) => rot(satI(u * TAU, v4), thV()), color: "#7dd3fc", opacity: 0.45, n: 200 });
  const link = S.line([[0, 0, 0], [1, 1, 1]], { color: "#4ade80", opacity: 0.9 }), lp = link.geometry.attributes.position;
  const tpos = []; for (let i = 0; i < NT; i++) tpos.push([0, 0, 0]); const trail = S.line(tpos, { color: "#fbbf24", opacity: 0.85 }), tp = trail.geometry.attributes.position; trail.geometry.setDrawRange(0, 0); trail.frustumCulled = link.frustumCulled = false;
  S.mark(() => v3.copy(ub).multiplyScalar(1.03), "Улаанбаатар", { color: "#fda4af" });
  S.clock.text = () => "Өнгөрсөн: " + fmt.time(tS) + (meas ? "<small>хэмжиж байна: " + fmt.num((tS - meas.t0) / 3600, 2) + " / 6 ц</small>" : "<small>" + (X.p.frame ? "Дэлхийтэй хамт эргэх хүрээ" : "оддын хүрээ") + "</small>");
  function clearTrail() { tn = 0; trail.geometry.setDrawRange(0, 0); lastS = -1e9; }
  function place() {
    const tv = thV(); satI(uS, si); const lam = Math.atan2(-si.z, si.x) - thE(); latSub = Math.asin(clamp(si.y / (rK() / 1e3), -1, 1));
    if (lamPrev != null) { let d = lam - lamPrev; d -= TAU * Math.round(d / TAU); lamAcc += d; } lamPrev = lam; lamSub = lam;
    const a = LON + thE(); ub.set(Math.cos(LAT) * Math.cos(a), Math.sin(LAT), -Math.cos(LAT) * Math.sin(a)).multiplyScalar(6.371);
    v1.copy(si).sub(ub); rng = v1.length() * 1e3; el = Math.asin(clamp(v1.dot(v2.copy(ub).normalize()) / v1.length(), -1, 1));
    rot(ub, tv); sb.pos.copy(si); rot(sb.pos, tv); sun.pos.set(SUN0[0], SUN0[1], SUN0[2]); rot(sun.pos, tv); earth.spin(thE() - tv); if (S.sky?.group) S.sky.group.rotation.y = -tv;
    v1.copy(sb.pos).normalize().negate(); model.g.quaternion.setFromUnitVectors(YN, v1);
    link.visible = el > 5 * D2R; if (link.visible) { lp.setXYZ(0, ub.x, ub.y, ub.z); lp.setXYZ(1, sb.pos.x, sb.pos.y, sb.pos.z); lp.needsUpdate = true; }
    if (tS - lastS > 600 || tn === 0) { lastS = tS; if (tn >= NT) { tp.array.copyWithin(0, 3); tn = NT - 1; } tp.setXYZ(tn, sb.pos.x, sb.pos.y, sb.pos.z); tn++; tp.needsUpdate = true; trail.geometry.setDrawRange(0, tn); }
    if (X.p.frame && +X.p.inc > 0) orb.update(true);
  }
  function home(sec) { const r = Math.max(rK() / 1e3, 14); S.frame({ focus: "earth", center: [0, 0, 0], w: r * 2.5, h: r * 2.0, dir: [-0.62, 0.5, 0.6] }, sec); }
  function changed() { if (meas) { meas = null; X.note("Тойрог зам өөрчлөгдсөн тул хэмжилт цуцлагдлаа."); } clearTrail(); orb.update(true); place(); }
  return {
    goal: "Дагуулын өндрийг тохируулж, <b>газрын нэг цэгийн дээр хөдөлгөөнгүй «зогсох»</b> тойрог замыг туршилтаар ол. Дагуулын доорх цэгийн уртрагийн шилжилтийг хэмжиж, шилжилт тэг болох өндөр — <b>геостационар тойрог зам</b>-ыг тодорхойлно.",
    kit: ["Дэлхий (бодит масштаб, тэнхлэгээ 23 ц 56 мин-д эргэнэ), Улаанбаатар дахь газрын станц (улаан цэг)", "Холбооны дагуул (томруулсан), тойрог замын ул мөр (шар)", "Уртрагийн шилжилт хэмжигч (6 цагийн ажиглалт)", "Хоёр харагдац: оддын хүрээ / Дэлхийтэй хамт эргэх хүрээ"],
    theory: "Дагуулын өнцөг хурд ω = √(GM / r³) өндөр нэмэгдэхэд буурна. Дэлхий ω<sub>Д</sub> = 360° / 23.934 ц = 15.04 °/ц хурдтай эргэнэ.<br>Дагуулын доорх цэгийн уртраг <b>λ′ = ω − ω<sub>Д</sub></b> хурдаар шилжинэ: нам замд зүүн тийш түрүүлж, өндөр замд баруун тийш хоцорно.<br>ω = ω<sub>Д</sub> байх нөхцөл: <b>r = ∛(GM·T² / 4π²) = 42 164 км</b>, өөрөөр хэлбэл экватороос дээш <b>35 786 км</b>. Хазайлт i = 0 байж л тэнгэрт хөдөлгөөнгүй харагдана; i &gt; 0 бол «8»-ын тоо зурна.<br>Улаанбаатараас (47.9° ө.) өмнө зүгт ~35° өндөрт харагдана; дохио нэг тийшээ ~0.13 с явна.",
    safety: "Дэлхийн хавтгайралт, Сар-Нарны татах хүч, нарны даралтыг тооцоогүй (бодит дагуул эдгээрийн улмаас байрлалаа үе үе залруулдаг). Дагуул ~20 000 дахин томруулсан. Шилжилтийг 6 цагийн дунджаар хэмжинэ.",
    steps: ["Өндөр 20 000 км үед «Шилжилтийг хэмжих» товчийг дарж 6 цаг ажигла: дагуул Улаанбаатараас аль тийш холдов?", "Өндрийг өөрчилж дахин хэмж; графикт шилжилт тэг шугамыг огтлох өндрийг ойролцоол.", "«Нарийн тохируулга»-аар шилжилтийг ±0.02 °/ц дотор оруул.", "«Дэлхийтэй хамт эргэх харагдац»-ыг асааж дагуул хөдөлгөөнгүй байгааг шалга.", "Хазайлтыг 30° болгож ул мөрийн «8»-ын тоог ажигла."],
    params: [
      { k: "hb", n: "Өндөр (бүдүүн)", u: "км", min: 1000, max: 60000, step: 500, v: 20000 },
      { k: "hf", n: "Нарийн тохируулга", u: "км", min: -500, max: 500, step: 2, v: 0 },
      { k: "inc", n: "Хазайлт i", u: "°", min: 0, max: 60, step: 5, v: 0 },
      { k: "frame", n: "Дэлхийтэй хамт эргэх харагдац", bool: true, v: false },
      { k: "rate", n: "Цагийн хурд", opts: [[3600, "1 с = 1 цаг"], [600, "1 с = 10 мин"], [10800, "1 с = 3 цаг"]], v: 3600 },
    ],
    actions: [{ k: "meas", n: "Шилжилтийг хэмжих (6 ц)", pri: true, icon: "timer" }, { k: "ub", n: "Улаанбаатарын дээрээс харах", icon: "eye" }],
    chart: { x: "Өндөр, мянган км", y: "Уртрагийн шилжилт, °/ц", type: "scatter", series: [{ n: "Хэмжилт", c: "#2563eb" }], lines: [{ y: 0, n: "Хөдөлгөөнгүй", c: "#16a34a" }] },
    cols: ["Өндөр h, км", "r / R Дэлхий", "Δλ (6 ц), °", "Шилжилт, °/ц", "Тойрох үе T, ц", "Чиглэл"],
    reset() { tS = 0; uS = 0; lamAcc = 0; lamPrev = null; meas = null; nrow = 0; found = false; done.clear(); clearTrail(); orb.update(true); place(); home(0); S.card(null); },
    onParam(k) { if (k === "hb" || k === "hf" || k === "inc") changed(); else if (k === "frame") { clearTrail(); orb.update(true); place(); X.step(3); } },
    onAction(k) {
      if (k === "ub") { v1.copy(ub).normalize(); const d = Math.max(22, (rK() / 1e3) * 1.9); S.view({ focus: "earth", pos: [v1.x * d - 3, v1.y * d * 0.55 + 4, v1.z * d + 2], target: [0, 0, 0] }, 1.2); return; }
      if (meas) { X.note("Хэмжилт явагдаж байна (6 цаг)."); return; } meas = { t0: tS, l0: lamAcc }; X.step(0);
    },
    tick(dt) {
      let rem = dt * (+X.p.rate || 3600); while (rem > 1e-9) { const d = Math.min(rem, 300); tS += d; uS += nMot() * d; rem -= d; if (rem > 1e-9) { satI(uS, si); const lam = Math.atan2(-si.z, si.x) - thE(); if (lamPrev != null) { let q = lam - lamPrev; q -= TAU * Math.round(q / TAU); lamAcc += q; } lamPrev = lam; } }
      place();
      if (meas && tS - meas.t0 >= 6 * 3600) { const hrs = (tS - meas.t0) / 3600, dl = (lamAcc - meas.l0) * R2D, dr = dl / hrs + 0.004 * (S.rnd() - 0.5), h = hKm(); meas = null;
        const id = h + "/" + X.p.inc; if (done.has(id)) { X.note("Шилжилт " + dr.toFixed(3) + " °/ц. Энэ өндөр хүснэгтэд бий."); return; } done.add(id);
        X.row([h, +(rK() / Rk).toFixed(3), +(dr * 6).toFixed(2), +dr.toFixed(3), +(360 / (360 / 23.9345 + dr)).toFixed(3), Math.abs(dr) < 0.02 ? "тогтсон" : dr > 0 ? "зүүн тийш" : "баруун тийш"]); X.plot(0, +(h / 1e3).toFixed(3), +dr.toFixed(3)); nrow++; X.step(1);
        if (Math.abs(dr) < 0.02 && +X.p.inc === 0) { found = true; X.step(2); X.result("<b>Олдлоо!</b> h = " + fmt.num(h, 5) + " км өндөрт шилжилт ≈ 0: дагуул Дэлхийтэй ижил өнцөг хурдаар (T = 23 ц 56 мин) эргэж, газраас харахад тэнгэрт <b>хөдөлгөөнгүй</b> байна. Онолын утга r = ∛(GM·T²/4π²) = 42 164 км, h = <b>35 786 км</b>. Улаанбаатараас " + (el * R2D).toFixed(1) + "° өндөрт, " + fmt.num(rng, 5) + " км зайд харагдах тул антеннаа нэг удаа чиглүүлээд орхиж болно; дохио " + (rng / 299792.458).toFixed(3) + " с-д хүрнэ. Телевиз, цаг уурын дагуулууд энэ «бүс»-д байрладаг.");
        } else if (nrow >= 3 && !found) X.result("Нам тойрог замд дагуул Дэлхийг гүйцэж <b>зүүн тийш</b>, хэт өндөрт хоцорч <b>баруун тийш</b> шилжиж байна. Графикийн цэгүүд тэг шугамыг огтлох өндрийг олж, «Нарийн тохируулга»-аар шилжилтийг ±0.02 °/ц дотор оруул" + (+X.p.inc ? " (хазайлтыг 0° болго)" : "") + "."); }
    },
    read() { const n = nMot(); return [["Өндөр h", fmt.num(hKm(), 5), "км"], ["Дагуулын өнцөг хурд", fmt.num(n * R2D * 3600, 4), "°/ц"], ["Дэлхийн өнцөг хурд", "15.04", "°/ц"], ["Доорх цэг", fmt.num(((lamSub * R2D) % 360 + 540) % 360 - 180, 4) + "°, " + (latSub * R2D).toFixed(1) + "°", "уртраг, өргөрөг"], ["УБ-аас өндрийн өнцөг", el > 0 ? (el * R2D).toFixed(1) : "хаяаны доор", el > 0 ? "°" : ""], ["УБ хүртэлх зай", fmt.num(rng, 5), "км"]]; },
    busy: () => !!meas,
    snap: () => ({ tS, uS }), load(s) { if (Number.isFinite(s.tS) && s.tS >= 0 && Number.isFinite(s.uS)) { tS = s.tS; uS = s.uS; lamPrev = null; place(); } },
  };
} };

/* ======================= m07 — Сансрын станц (эргэдэг дугуй, зохиомол таталцал) ======================= */
MODES.m07 = { title: "Сансрын станц", scene: { unit: 1, hardware: true, sky: { mw: 0.6 }, fly: { max: 150 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, NS = 6, SEG = TAU / NS, AST = -TAU / 48, EP = [0, -6371 - 2600, -900];
  const earth = S.planet("earth", { r: 6371, pos: EP, nav: false, label: false, pole: [0.2, 0.3, 1] }), sunB = hwSun(S), SP0 = sunB.pos.clone();
  const fix = new T.Group(); R.add(fix);
  // эргэдэггүй тэнхлэгийн хэсэг: ферм, нарны зай, антенн
  const mast = new T.Group(); fix.add(mast); put(mast, h.truss(34, 2.4, h.M.alu, 14), 0, 0, -8, -Math.PI / 2, 0, 0);
  for (const sg of [1, -1]) { put(mast, h.panel(24, 8, { cols: 8, rows: 3 }), sg * 14.5, 0, -30, -0.5, 0, 0); put(mast, h.panel(24, 8, { cols: 8, rows: 3 }), sg * 14.5, 0, -19, -0.5, 0, 0); put(mast, h.box(26, 0.3, 0.3, h.M.steel), sg * 13.5, -0.15, -24.5); }
  put(mast, h.dish(3.2, 1.0, h.M.white), 0, 3.4, -40, -0.9, 0, 0); put(mast, h.cyl(0.25, 3.4, h.M.steel), 0, 0, -40); put(mast, h.box(1.2, 9, 5, h.paint("#f6f8fa", 0.3)), 0, -10.5, -14);
  info(mast, "Эргэдэггүй тэнхлэгийн хэсэг", "Нарны зай, радиатор, антенн нь Нар, Дэлхий рүү тогтмол харах ёстой тул холхивчоор тусгаарлагдан эргэхгүй. Тэнхлэг дээр таталцал бараг тэг — хөлөг залгах, ачаа зөөхөд тохиромжтой.");
  const ball = h.ball(0.12, h.paint("#e11d48", 0.35)); fix.add(ball);
  let wheel = null, cab = null, refL = null, Rf = 0, th = 0, tS = 0, idx = 0, meas = null, last = null, drop = null, land = null, nrow = 0, key = ""; const dres = {}, done = new Set();
  const va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), tpos = new T.Vector3(), tgt = S.target({ k: "astro", n: "Сансрын нисэгч (ободны дотор)", pos: tpos, r: 4 });
  S.target({ k: "hub", n: "Төв зангилаа (тэнхлэг)", pos: [0, 0, 12], r: 10 });
  S.mark(() => (Rf ? va.set(0, Rf + 15, 0).applyAxisAngle(vc.set(0, 0, 1), fix.rotation.z) : null), "Жишиг шугам", { color: "#86efac" });
  const om = () => (+X.p.rpm || 0) * TAU / 60, thV = () => (X.p.frame ? th : 0);
  S.clock.text = () => "Өнгөрсөн: " + fmt.time(tS) + "<small>" + (meas ? (meas.t0 == null ? "хигээс жишиг шугамыг огтлохыг хүлээж байна" : "секунд хэмжигч: " + (tS - meas.t0).toFixed(1) + " с") : X.p.frame ? "ободтой хамт эргэх хүрээ" : "гаднаас ажиглах (инерциал) хүрээ") + "</small>";
  function build() {
    kill(wheel); if (refL) { refL.parent?.remove(refL); refL.geometry.dispose(); refL.material.dispose(); }
    Rf = +X.p.R || 100; key = String(Rf); const Rc = Rf - 1.2, rt = 2.6, hubR = clamp(Rf * 0.13, 4, 9); wheel = new T.Group(); R.add(wheel);
    const rim = new T.Mesh(new T.TorusGeometry(Rc, rt, 14, S.lo ? 72 : 132, TAU * 23 / 24), h.M.white); wheel.add(rim); info(rim, "Амьдрах обод", "Багийн амьдрах, ажиллах тасгууд. Эргэлтийн улмаас «шал» нь гадна тал руу харж, хүн толгойгоо тэнхлэг рүү чиглүүлэн зогсоно. Шалны радиус R = " + Rf + " м.");
    const gl = new T.Mesh(new T.TorusGeometry(Rc, rt, 14, 10, TAU / 24), S.V.M.glass({ tint: "#bfe3ff", opacity: 0.18 })); gl.rotation.z = -TAU / 24; gl.userData.noShadow = true; wheel.add(gl);
    cab = new T.Group(); cab.position.set(Math.cos(AST) * Rf, Math.sin(AST) * Rf, 0); cab.rotation.z = AST + Math.PI / 2; wheel.add(cab);
    put(cab, h.box(Math.min(10, Rf * TAU / 24 * 0.9), 0.08, 3.6, h.M.alu), 0, -0.08, 0); put(cab, astronaut(S), 0, 0, 0, 0, Math.PI / 2, 0); put(cab, h.box(0.5, 0.9, 0.5, h.paint("#2563eb", 0.5)), -1.6, 0, -0.9); put(cab, h.box(1.6, 0.05, 0.05, h.paint("#fde68a")), 0, 0.01, 0.5);
    info(cab, "Туршилтын тасаг (шилэн хэсэг)", "Сансрын нисэгч ободны шалан дээр зогсож байна. Гарын түвшнээс (1.5 м) бөмбөг унагаж Кориолисын хазайлтыг хэмжинэ. Шар шугам — бөмбөг «босоо» унавал тусах цэг.");
    for (let k = 0; k < NS; k++) { const a = k * SEG, sp = put(wheel, h.cyl(1.1, Rc - hubR - rt + 0.6, h.M.alu, { seg: 16 }), Math.cos(a) * hubR, Math.sin(a) * hubR, 0, 0, 0, a - Math.PI / 2); if (!k) info(sp, "Хигээс (цахилгаан шат)", "Ободыг төв зангилаатай холбох 6 хоолой. Дотуур нь цахилгаан шатаар зорчино: тэнхлэг рүү ойртох тусам «жин» шугаман буурна (a = ω²·r).");
      const a2 = a + SEG / 2; put(wheel, h.box(4.2, 3.2, 4.4, k ? h.M.silver : h.paint("#e11d48", 0.4)), Math.cos(a2) * (Rf + 2.6), Math.sin(a2) * (Rf + 2.6), 0, 0, 0, a2); }
    for (let k = 0; k < 24; k++) { const a = (k + 0.5) * TAU / 24; if (k === 23) continue; put(wheel, h.box(0.5, 1.6, 0.06, S.V.M.emissive("#ffe9b0", 1.6)), Math.cos(a) * (Rc - 0.6), Math.sin(a) * (Rc - 0.6), rt * 0.985, 0, 0, a); }
    wheel.add(new T.Mesh(new T.TorusGeometry(Rc * 0.5, 0.35, 8, 72), h.M.alu));
    const hub = new T.Group(); wheel.add(hub); put(hub, h.cyl(hubR, 16, h.M.white, { seg: 32 }), 0, 0, -8, Math.PI / 2, 0, 0); put(hub, h.cyl(hubR * 1.03, 1.2, h.M.dark, { seg: 32 }), 0, 0, -1.2, Math.PI / 2, 0, 0); put(hub, h.cone(hubR, 5, h.M.silver), 0, 0, 8, Math.PI / 2, 0, 0);
    put(hub, h.cyl(1.5, 2.2, h.M.steel), 0, 0, 12.2, Math.PI / 2, 0, 0); put(hub, h.cyl(1.9, 3.6, h.M.white), 0, 0, 14.4, Math.PI / 2, 0, 0); put(hub, h.cone(1.9, 2.6, h.M.silver), 0, 0, 18, Math.PI / 2, 0, 0); for (const sg of [1, -1]) put(hub, h.panel(5, 1.6), sg * 4.4, 0, 16, 0, 0, 0);
    info(hub, "Төв зангилаа ба залгах боомт", "Эргэлтийн тэнхлэг дээрх жингүйдлийн хэсэг: залгасан хөлөг, агуулах, лаборатори. Эндээс хигээсээр обод руу «бууна».");
    refL = S.line([[0, 0, 3.2], [0, Rf + 14, 3.2]], { color: "#4ade80", opacity: 0.9, parent: fix }); idx = Math.floor((th - Math.PI / 2) / SEG); meas = null; drop = land = null;
  }
  function home(sec) { S.frame({ center: [0, 0, 0], w: Rf * 2.5, h: Rf * 2.4, dir: [0.42, 0.22, 0.88] }, sec); }
  function show() {
    const tv = thV(); wheel.rotation.z = th - tv; fix.rotation.z = -tv; vc.set(0, 0, 1); earth.pos.set(EP[0], EP[1], EP[2]).applyAxisAngle(vc, -tv); sunB.pos.copy(SP0).applyAxisAngle(vc, -tv); if (S.sky?.group) S.sky.group.rotation.z = -tv;
    const a = th + AST - tv; tpos.set(Math.cos(a) * (Rf - 1), Math.sin(a) * (Rf - 1), 0);
    if (drop) ball.position.set(drop.x, drop.y, 0.5); else if (land != null) ball.position.set(Math.cos(th + land) * (Rf - 0.12), Math.sin(th + land) * (Rf - 0.12), 0.5); else { const b = th + AST + 0.45 / Rf; ball.position.set(Math.cos(b) * (Rf - 1.5), Math.sin(b) * (Rf - 1.5), 0.5); }
  }
  pickInfo(S);
  return {
    goal: "Эргэдэг дугуй хэлбэрийн станцын <b>эргэлтийн үеийг хэмжиж</b>, ободны шалан дээрх <b>зохиомол таталцал a = ω²R</b>-ийг тодорхойлно. Радиус ба эргэлтийн хурдыг сонгож Дэлхийн g-тэй тэнцүүлэх нөхцөлийг олж, бөмбөг унагаж <b>Кориолисын хазайлтыг</b> хэмжинэ.",
    kit: ["Эргэдэг обод (радиус 20–250 м), 6 хигээс, төв зангилаа, эргэдэггүй нарны зайн ферм", "Жишиг шугам (ногоон) ба секунд хэмжигч: хоёр дараалсан хигээс (60°) өнгөрөх хугацаа", "Шилэн тасаг дахь сансрын нисэгч, улаан бөмбөг (1.5 м өндрөөс)", "Хоёр харагдац: гаднаас / ободтой хамт эргэх"],
    theory: "Тойргоор жигд эргэх биед төв рүү тэмүүлэх хурдатгал үйлчилнэ: <b>a = ω²·R = 4π²R / T² = v² / R</b>. Ободны шал хүнийг төв рүү түлхэх нь жинтэй адил мэдрэгдэнэ.<br>1 g авахын тулд: R = 100 м бол T = 20 с (3 эрг/мин); R = 224 м бол 2 эрг/мин.<br>Хүн 2 эрг/мин-аас хурдан эргэлтэд толгой эргэдэг тул станц <b>том</b> байх ёстой. Мөн толгой ба хөлийн «жин» h/R хувиар ялгаатай.<br><b>Кориолис</b>: суллагдсан бөмбөг гаднаас харахад шулуунаар нисэх боловч шал түрүүлж эргэдэг тул эргэлтийн эсрэг тийш s ≈ R·(arctg x − x), x = √(R²/(R−h)² − 1) хазайж унана.",
    safety: "Эргэдэг хүрээний харагдацад гэрлийн чиглэл станцтай хамт эргэхгүй (зөвхөн тэнгэр, Дэлхий, Нарны дүрс эргэнэ). Станц нь онолын загвар (фон Брауны дугуй, 1952) — ийм станц одоогоор баригдаагүй. Дэлхий 1:1000 масштабаар ойртуулсан.",
    steps: ["Станцын эргэн тойронд нис; эд анги дээр дарж тайлбарыг унш.", "«Эргэлтийг хэмжих» товчийг дар: хоёр хигээс жишиг шугамыг огтлох хоорондох хугацаа Δt → T = 6·Δt.", "Эргэлтийн хурд, радиусыг өөрчилж 4-өөс доошгүй хэмжилт хий; a/g = 1 болох нөхцөлийг ол.", "«Ободтой хамт эргэх харагдац»-ыг асааж «Нисэгч рүү очих», дараа нь «Бөмбөг унагах»: бөмбөг аль тийш хазайв?", "Жижиг радиуст (20–40 м) давтаж хазайлт, толгой–хөлийн зөрүүг харьцуул."],
    params: [
      { k: "R", n: "Шалны радиус R", u: "м", min: 20, max: 250, step: 10, v: 100 },
      { k: "rpm", n: "Эргэлтийн хурд", u: "эрг/мин", min: 0.5, max: 6, step: 0.1, v: 3 },
      { k: "frame", n: "Ободтой хамт эргэх харагдац", bool: true, v: false },
    ],
    actions: [{ k: "meas", n: "Эргэлтийг хэмжих", pri: true, icon: "timer" }, { k: "drop", n: "Бөмбөг унагах", icon: "drop" }, { k: "go", n: "Нисэгч рүү очих", icon: "eye" }],
    chart: { x: "Эргэлтийн хурд, эрг/мин", y: "Зохиомол таталцал, g", type: "scatter", series: [{ n: "Хэмжилт", c: "#2563eb" }], lines: [{ y: 1, n: "Дэлхийн g", c: "#16a34a" }] },
    cols: ["R, м", "Δt (60°), с", "T = 6Δt, с", "эрг/мин", "v обод, м/с", "a = 4π²R/T², м/с²", "a / g", "Толгой–хөл, %", "Бөмбөгийн хазайлт, см"],
    reset() { th = 0.4; tS = 0; nrow = 0; last = null; done.clear(); for (const k in dres) delete dres[k]; build(); show(); home(0); S.card(null); },
    onParam(k) { if (k === "R") { build(); show(); home(0.6); } else if (k === "rpm") { if (meas) { meas = null; X.note("Хурд өөрчлөгдсөн тул хэмжилт цуцлагдлаа."); } drop = null; land = null; } else show(); },
    onAction(k) {
      if (k === "go") { if (!X.p.frame) { X.setParam("frame", true); show(); X.note("«Ободтой хамт эргэх харагдац» аслаа: нисэгчийг дагаж харна."); } const a = th + AST - thV(), c = Math.cos(a), s = Math.sin(a); S.view({ pos: [c * (Rf - 2.2) + s * 1.5, s * (Rf - 2.2) - c * 1.5, 9], target: [c * (Rf - 0.9), s * (Rf - 0.9), 0] }, 1.2); return; }
      if (k === "drop") { if (drop) return; const b = th + AST + 0.45 / Rf, r0 = Rf - 1.5, w = om(); land = null; drop = { x: Math.cos(b) * r0, y: Math.sin(b) * r0, vx: -Math.sin(b) * r0 * w, vy: Math.cos(b) * r0 * w, t: 0, b0: AST + 0.45 / Rf }; return; }
      if (meas) { X.note("Хэмжилт явагдаж байна."); return; } meas = { t0: null }; X.step(1);
    },
    tick(dt) {
      const w = om(); let rem = Math.min(dt, 0.5);
      while (rem > 1e-9) { const d = Math.min(rem, 1 / 120); rem -= d; th += w * d; tS += d;
        if (drop) { drop.x += drop.vx * d; drop.y += drop.vy * d; drop.t += d; if (Math.hypot(drop.x, drop.y) >= Rf - 0.12) { const off = Math.atan2(drop.y, drop.x) - th; let dd = off - drop.b0; dd -= TAU * Math.round(dd / TAU); const s = dd * Rf * 100; land = off; dres[Rf + "/" + X.p.rpm] = s; X.step(3);
            S.card("<h5>Бөмбөгийн уналт (h = 1.5 м)</h5><table>" + row2("Унах хугацаа", drop.t.toFixed(2) + " с") + row2("Дэлхий дээр", "0.55 с") + row2("Хазайлт", Math.abs(s).toFixed(1) + " см") + row2("Чиглэл", s < 0 ? "эргэлтийн эсрэг" : "эргэлтийн дагуу") + "</table><small>Гаднаас харахад бөмбөг шулуунаар нисэж, шал доогуур нь түрүүлж эргэнэ</small>"); drop = null; } }
        const ni = Math.floor((th - Math.PI / 2) / SEG); if (ni !== idx) { idx = ni; const tc = tS - (th - (Math.PI / 2 + ni * SEG)) / w;
          if (meas) { if (meas.t0 == null) meas.t0 = tc; else { const D = +((tc - meas.t0) * (1 + 0.004 * (S.rnd() - 0.5))).toFixed(2), Tm = 6 * D, a = 4 * Math.PI * Math.PI * Rf / (Tm * Tm); meas = null; last = { T: Tm, a, R: Rf }; const id = Rf + "/" + X.p.rpm;
              if (done.has(id)) X.note("T = " + Tm.toFixed(2) + " с. Энэ тохиргоо хүснэгтэд бий."); else { done.add(id); const s = dres[id]; X.row([Rf, D, +Tm.toFixed(2), +(60 / Tm).toFixed(2), +(TAU * Rf / Tm).toFixed(1), +a.toFixed(2), +(a / G0).toFixed(3), +(180 / Rf).toFixed(1), s != null ? +s.toFixed(1) : "—"]); X.plot(0, +(60 / Tm).toFixed(2), +(a / G0).toFixed(3)); nrow++; X.step(2);
                if (nrow >= 4) X.result("Зохиомол таталцал <b>a = ω²R = 4π²R/T²</b>: эргэлтийн хурдны квадрат ба радиуст пропорциональ. R = " + Rf + " м-т 1 g авахын тулд " + (Math.sqrt(G0 / Rf) * 60 / TAU).toFixed(2) + " эрг/мин хэрэгтэй. Хүнд тохиромжтой ≤ 2 эрг/мин-д 1 g авахын тулд R ≥ <b>224 м</b> байх ёстой — ийм учраас эргэдэг станц асар том. Жижиг радиуст бөмбөг мэдэгдэхүйц хазайж (Кориолис), толгой–хөлийн «жин» хэдэн хувиар зөрнө."); } } } } }
      show();
    },
    read() { const w = om(); return [["Өнцөг хурд ω", fmt.num(w, 3), "рад/с"], ["Ободны хурд v = ωR", fmt.num(w * Rf, 3), "м/с"], ["Хэмжсэн үе T", last && last.R === Rf ? last.T.toFixed(2) : "—", "с"], ["a (хэмжилтээс)", last && last.R === Rf ? fmt.num(last.a, 3) : "—", "м/с²"], ["a / g", last && last.R === Rf ? fmt.num(last.a / G0, 3) : "—", ""], ["Толгой–хөлийн зөрүү", fmt.num(180 / Rf, 2), "%"]]; },
    busy: () => !!meas || !!drop,
    snap: () => ({ th, tS }), load(s) { if (Number.isFinite(s.th) && Number.isFinite(s.tS)) { if (key !== String(+X.p.R)) build(); th = s.th; tS = s.tS; idx = Math.floor((th - Math.PI / 2) / SEG); show(); } },
  };
} };

/* ======================= m08 — Олон улсын сансрын станц ======================= */
/* ОУСС: масс ≈ 420 т, ферм 109 м, урт 73 м, өндөр 400–420 км, i = 51.6° (NASA ISS Facts). Баллистик коэффициент C_d·A/m: C_d = 2.2, A ≈ 1 000–2 000 м².
   Агаарын нягт 400 км-т: нарны идэвх бага үед ~6×10⁻¹³, дунд ~2.5×10⁻¹², их үед ~7×10⁻¹² кг/м³ (NRLMSISE-00 загварын ойролцоолол), нягтын өндөр H ≈ 58 км.
   Өргөлт: «Прогресс»/«Звезда»-гийн хөдөлгүүр I_sp ≈ 302 с. */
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
  return { g, sar, fl };
}
MODES.m08 = { title: "Олон улсын сансрын станц", scene: { unit: 1, hardware: true, sky: { mw: 0.6 }, fly: { max: 60 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const MASS = 420000, CD = 2.2, ISP = 302, HS = 58, T = S.T, R = S.V.root;
  const earth = S.planet("earth", { r: 6371, pos: [0, -6371 - 415, 0], nav: false, label: false, pole: [1, 0.25, 0] }); hwSun(S);
  const iss = buildISS(S); R.add(iss.g);
  let day = 0, hk = 415, dvSum = 0, fuel = 0, boosts = 0, burn = 0, lastP = -1, lost = false, nrow = 0, hTo = 415, alpha = -0.44;
  const area = () => (X.p.att === "edge" ? 1000 : 2000), rho = (z) => 2.5e-12 * Math.pow((+X.p.f107 || 150) / 150, 2) * Math.exp(-(z - 400) / HS), aM = (z) => RE + z * 1e3;
  const vOrb = (z) => Math.sqrt(MU / aM(z)), per = (z) => TAU * Math.sqrt(Math.pow(aM(z), 3) / MU), rateD = (z) => rho(z) * Math.sqrt(MU * aM(z)) * (CD * area() / MASS) * 86400; // м/хоног
  S.clock.text = () => fmt.num(day, 4) + " дэх хоног<small>" + (lost ? "станц агаар мандалд орсон" : "1 с = " + X.p.rate + " хоног") + "</small>";
  pickInfo(S, () => X.step(0));
  function card() { S.card("<h5>ОУСС</h5><table>" + row2("Масс", "≈ 420 т") + row2("Хэмжээ", "109 × 73 м") + row2("Хазайлт", "51.6°") + row2("Нэг тойрох", fmt.num(per(hk) / 60, 4) + " мин") + row2("Өдөрт", fmt.num(86400 / per(hk), 4) + " тойрог") + row2("Өргөлт", boosts + " удаа") + "</table><small>Модуль дээр дарж тайлбарыг унш</small>"); }
  return {
    goal: "ОУСС-ын <b>модуль, ферм, нарны зайг</b> ойроос судалж, станц агаар мандлын үлдэгдэл үрэлтээс болж <b>өндрөө алддагийг</b> хэмжинэ. Нарны идэвх, станцын байрлал уналтын хурдад хэрхэн нөлөөлөхийг судалж, <b>тойрог замыг өргөх маневрын</b> Δv, түлшний зарцуулалтыг тооцно.",
    kit: ["ОУСС-ын 1:1 масштабын загвар: 12 модуль, 109 м ферм, 8 нарны зайн далавч, радиатор, робот гар, 3 залгасан хөлөг", "Өндөр хэмжигч, уналтын хурд хэмжигч", "«Прогресс»-ийн хөдөлгүүр (өргөлт)", "Доор — 400 км өндрөөс харагдах Дэлхий"],
    theory: "400 км өндөрт агаар маш сийрэг (ρ ~ 10⁻¹² кг/м³) ч 7.67 км/с хурдтай станцад үрэлт үзүүлнэ. Өндөр алдах хурд: <b>da/dt = −ρ·√(GM·a)·C<sub>d</sub>·A / m</b>.<br>Нягт өндрөөр экспоненциалаар өснө: ρ(h) = ρ₀·e<sup>−(h−400)/58 км</sup>, мөн Нарны идэвх (F10.7 индекс) ихсэхэд агаар мандал «хөөж» хэд дахин нягтарна.<br>Өргөх маневр: Δa ≈ 2a·Δv / v — 1 м/с тутамд ≈ 1.77 км. Түлш: m = M·(1 − e<sup>−Δv/(I<sub>sp</sub>·g₀)</sup>) — 1 м/с тутамд ≈ 142 кг.<br>Тойрох үе T = 2π√(a³/GM) ≈ 92.6 мин; өдөрт ~15.5 удаа тойрно.",
    safety: "Агаарын нягтын загвар хялбаршуулсан (өдөр–шөнө, геосоронзон шуургыг тооцоогүй). Дэлхий 1:1000 масштабаар ойртуулсан тул станцаас холдоход харагдац гажна. Станцын модулиудын байрлал, хэмжээ ойролцоо. 150 км-ээс доош станц задарна.",
    steps: ["Станцын эргэн тойронд нисэж модуль, ферм, нарны зай дээр дар.", "Хугацааг гүйлгэж өндрийн графикийг ажигла; 30 хоног тутам «Хэмжилтийг бүртгэх».", "Нарны идэвхийг 70 ба 250 болгож уналтын хурдыг харьцуул.", "Нарны зайг «ирмэгээр» тавьж үрэлт хэрхэн буурахыг хэмж.", "Өндөр 380 км-ээс доош ороход «Тойрог замыг өргөх» товчийг дарж, жилийн түлшний хэрэгцээг тооцоол."],
    params: [
      { k: "f107", n: "Нарны идэвх (F10.7)", u: "", min: 70, max: 250, step: 10, v: 150 },
      { k: "att", n: "Нарны зайн байрлал", opts: [["sun", "Нар дагах (A ≈ 2 000 м²)"], ["edge", "Ирмэгээр (A ≈ 1 000 м²)"]], v: "sun" },
      { k: "dv", n: "Өргөлтийн Δv", u: "м/с", min: 0.5, max: 10, step: 0.5, v: 3 },
      { k: "rate", n: "Цагийн хурд", opts: [[10, "1 с = 10 хоног"], [1, "1 с = 1 хоног"], [30, "1 с = 30 хоног"], [0, "Зогсоох"]], v: 10 },
    ],
    actions: [{ k: "rec", n: "Хэмжилтийг бүртгэх", pri: true, icon: "plus" }, { k: "boost", n: "Тойрог замыг өргөх", icon: "zap" }],
    chart: { x: "Хугацаа, хоног", y: "Өндөр, км", type: "line", series: [{ n: "h(t)", c: "#2563eb" }], lines: [{ y: 400, n: "400 км", c: "#94a3b8" }] },
    cols: ["Хоног", "Өндөр, км", "Уналт, м/хоног", "ρ, ×10⁻¹² кг/м³", "F10.7", "A, м²", "Нийт Δv, м/с", "Түлш, кг"],
    reset() { day = 0; hk = hTo = 415; dvSum = fuel = boosts = burn = nrow = 0; lastP = -1; lost = false; iss.fl.visible = false; card(); S.frame({ center: [0, 2, -8], w: 150, h: 100, dir: [0.55, 0.5, 0.67] }, 0); },
    onParam(k) { if (k === "att") X.step(3); if (k === "f107") X.step(2); },
    onAction(k) {
      if (lost) { X.note("Станц алдагдсан — «Эхнээс» товчоор дахин эхэл."); return; }
      if (k === "boost") { if (burn > 0) return; const dv = +X.p.dv || 3, dh = (2 * aM(hk) * dv) / vOrb(hk) / 1e3; if (hk + dh > 460) { X.note("460 км-ээс дээш өргөхгүй: ачааны хөлгүүд хүрэхэд хэцүү болж, сансрын хог хаягдлын эрсдэл өснө."); return; }
        hTo = hk + dh; dvSum += dv; fuel += MASS * (1 - Math.exp(-dv / (ISP * G0))); boosts++; burn = 2.2; iss.fl.visible = true; X.step(4); card(); return; }
      X.row([+day.toFixed(0), +hk.toFixed(2), +rateD(hk).toFixed(1), +(rho(hk) * 1e12).toFixed(2), +X.p.f107, area(), +dvSum.toFixed(1), Math.round(fuel)]); nrow++; X.step(1);
      if (nrow >= 4 && boosts >= 1 && day > 60) X.result(fmt.num(day, 3) + " хоногт станцыг " + boosts + " удаа өргөж, нийт Δv = <b>" + dvSum.toFixed(1) + " м/с</b>, түлш ≈ <b>" + fmt.num(fuel, 3) + " кг</b> зарцуулав — жилд ≈ " + fmt.num(fuel / day * 365, 2) + " кг. Уналтын хурд агаарын нягттай шууд пропорциональ: Нарны идэвх 70 → 250 болоход ~13 дахин, өндөр 58 км буурах бүрд e ≈ 2.7 дахин өснө. Өргөхгүй бол станц 1–2 жилд агаар мандалд орж шатна; ийм учраас «Прогресс» хөлгүүд тогтмол түлш хүргэдэг.");
    },
    tick(dt) {
      if (burn > 0) { burn -= dt; const k = clamp(dt / Math.max(burn + dt, 1e-3), 0, 1); hk += (hTo - hk) * k; iss.fl.set(1); if (burn <= 0) { hk = hTo; iss.fl.set(0); iss.fl.visible = false; } }
      if (!lost) { let rem = dt * (+X.p.rate || 0); while (rem > 1e-9) { const d = Math.min(rem, 0.1); rem -= d; const dh = rateD(hk) * d / 1e3; hk -= dh; hTo -= dh; day += d; if (hk < 150) { lost = true; hk = 150; X.note("Станц 150 км-ээс доош орж агаар мандалд задарлаа."); break; } }
        const pi = Math.floor(day / 2); if (pi !== lastP) { lastP = pi; X.plot(0, +day.toFixed(1), +hk.toFixed(2)); } }
      const at = X.p.att === "edge" ? -Math.PI / 2 : -0.44; if (alpha !== at) { alpha += clamp(at - alpha, -dt * 0.6, dt * 0.6); } for (const A of iss.sar) A.rotation.x = alpha;
      earth.pos.y = -6371 - hk; earth.spin(S.t * 0.02);
    },
    read() { return [["Өндөр", fmt.num(hk, 5), "км"], ["Хурд", fmt.num(vOrb(hk) / 1e3, 4), "км/с"], ["Тойрох үе", fmt.num(per(hk) / 60, 4), "мин"], ["Уналтын хурд", fmt.num(rateD(hk), 3), "м/хоног"], ["Агаарын нягт", fmt.sci(rho(hk), 2), "кг/м³"], ["Нийт Δv / түлш", dvSum.toFixed(1) + " м/с / " + fmt.num(fuel, 3), "кг"]]; },
    busy: () => burn > 0,
    snap: () => ({ day, hk, dvSum, fuel, boosts, lost }), load(s) { if ([s.day, s.hk, s.dvSum, s.fuel, s.boosts].every(Number.isFinite)) { day = s.day; hk = hTo = clamp(s.hk, 150, 470); dvSum = s.dvSum; fuel = s.fuel; boosts = s.boosts | 0; lost = !!s.lost; } },
  };
} };

/* ======================= m09 — Сансрын хөлгийн навигаци (гариг хоорондын шилжилт) ======================= */
/* Нарны таталцлын тогтмол: Гауссын k = 0.01720209895 (а.н.^1.5 / хоног). Гаригууд — дугуй, нэг хавтгайд (a: IAU). Нөлөөллийн бүсийн радиус (сая км): Сугар 0.616, Ангараг 0.577, Бархасбадь 48.2. */
MODES.m09 = { title: "Сансрын хөлгийн навигаци", scene: { unit: 1e9, sky: { mw: 0.5 }, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, AU = 149.5979, K2 = 0.01720209895 * 0.01720209895, KMS = 86400 / 149597870.7, vE = Math.sqrt(K2), NP = 480;
  const TG = { mars: { a: 1.5237, soi: 0.577 }, venus: { a: 0.7233, soi: 0.616 }, jupiter: { a: 5.2034, soi: 48.2 } };
  S.star({ k: "sun", n: "Нар", r: 0.6957, temp: 5772 });
  const earth = S.planet("earth", { r: 0.006371, pos: [AU, 0, 0] }); S.circle(AU, { color: "#60a5fa", opacity: 0.55, n: 256 });
  const craft = S.body({ k: "craft", n: "Хөлөг", r: 0.003, proc: "flat", colors: ["#f8fafc"], flat: true, prio: 6 }); miniSat(S, craft, 0.007);
  const pts = []; for (let i = 0; i < NP; i++) pts.push([AU, 0, 0]); const path = S.line(pts, { color: "#fbbf24", opacity: 0.9 }), pp = path.geometry.attributes.position; path.frustumCulled = false;
  const rays = S.line([[0, 0, 0], [AU, 0, 0], [0, 0, 0], [AU, 0, 0]], { color: "#cbd5e1", opacity: 0.45, segments: true }), rp = rays.geometry.attributes.position; rays.frustumCulled = false;
  const vm = new T.Vector3(), mPh = S.mark(() => vm, "", { color: "#e2e8f0" });
  let tb = null, tOrb = null, tk = "", ph = "plan", t = 0, s = { x: 1, y: 0, vx: 0, vy: 0 }, Lc = null, dmin = Infinity, tmin = 0, dnow = 0, nrow = 0, hit = false; const done = new Set();
  const tg = () => TG[X.p.tg] || TG.mars, tH = (a) => Math.PI * Math.sqrt(Math.pow((1 + a) / 2, 3) / K2), nT = (a) => Math.sqrt(K2 / (a * a * a));
  const hoh = () => { const a = tg().a, at = (1 + a) / 2, vd = Math.sqrt(K2 * (2 - 1 / at)), th = tH(a); let phi = 180 - nT(a) * th * R2D; phi -= 360 * Math.round(phi / 360); return { vinf: Math.abs(vd - vE) / KMS, th, phi }; };
  function adv(q, d) { let r3 = Math.pow(q.x * q.x + q.y * q.y, 1.5); q.vx -= (K2 * q.x / r3) * d / 2; q.vy -= (K2 * q.y / r3) * d / 2; q.x += q.vx * d; q.y += q.vy * d; r3 = Math.pow(q.x * q.x + q.y * q.y, 1.5); q.vx -= (K2 * q.x / r3) * d / 2; q.vy -= (K2 * q.y / r3) * d / 2; }
  const init = (q, vinf) => { q.x = 1; q.y = 0; q.vx = 0; q.vy = vE + (tg().a > 1 ? 1 : -1) * vinf * KMS; return q; };
  function preview() { const q = init({}, +X.p.vinf), tm = tH(tg().a) * 1.25, dt = tm / (NP - 1); for (let i = 0; i < NP; i++) { pp.setXYZ(i, q.x * AU, 0, -q.y * AU); let rem = dt; while (rem > 1e-9) { const d = Math.min(rem, 0.5); if (q.x * q.x + q.y * q.y > 0.0004) adv(q, d); rem -= d; } } pp.needsUpdate = true; }
  function place() { const a = tg().a, thE = vE * t, thT = (ph === "plan" ? +X.p.phi : Lc.phi) * D2R + nT(a) * t; earth.pos.set(Math.cos(thE) * AU, 0, -Math.sin(thE) * AU); tb.pos.set(Math.cos(thT) * a * AU, 0, -Math.sin(thT) * a * AU);
    if (ph === "plan") craft.pos.copy(earth.pos); else craft.pos.set(s.x * AU, 0, -s.y * AU); dnow = craft.pos.distanceTo(tb.pos);
    rp.setXYZ(1, earth.pos.x, 0, earth.pos.z); rp.setXYZ(3, tb.pos.x, 0, tb.pos.z); rp.needsUpdate = true; rays.visible = ph === "plan"; vm.copy(earth.pos).add(tb.pos).multiplyScalar(0.22); mPh.set(ph === "plan" ? "φ = " + (+X.p.phi).toFixed(1) + "°" : ""); }
  function target() { tb?.remove(); if (tOrb) { tOrb.parent?.remove(tOrb); tOrb.geometry.dispose(); tOrb.material.dispose(); } tk = X.p.tg in TG ? X.p.tg : "mars"; tb = S.planet(tk, { r: B[tk].r / 1e6 }); tOrb = S.circle(tg().a * AU, { color: tk === "mars" ? "#f87171" : tk === "venus" ? "#fcd34d" : "#fdba74", opacity: 0.55, n: 256 }); }
  function plan() { ph = "plan"; t = 0; dmin = Infinity; tmin = 0; hit = false; preview(); place(); }
  function home(sec) { const r = Math.max(1.15, tg().a) * AU; S.frame({ center: [0, 0, 0], w: r * 2.35, h: r * 2.35, dir: [0, 1, 0.42] }, sec); }
  function finish() { ph = "done"; const g = tg(), dm = dmin * AU, verdict = dm < g.soi ? "Гаригт хүрсэн" : dm < g.soi * 6 ? "Ойрхон (залруулгаар хүрнэ)" : "Алдсан", id = tk + "/" + Lc.phi + "/" + Lc.vinf;
    S.card("<h5>Нислэгийн дүн — " + esc(B[tk].n) + "</h5><table>" + row2("Хамгийн ойртсон", fmt.num(dm, 3) + " сая км") + row2("Тэр мөч", fmt.num(tmin, 3) + " дэх хоног") + row2("Нөлөөллийн бүс", g.soi + " сая км") + row2("Дүн", "<b>" + verdict + "</b>") + "</table><small>Параметрээ өөрчлөхөд шинэ төлөвлөгөө гарна</small>");
    if (done.has(id)) return; done.add(id); X.row([B[tk].n, Lc.phi, Lc.vinf, +tmin.toFixed(0), +dm.toFixed(2), verdict]); X.plot(0, Lc.phi, +dm.toFixed(2)); nrow++; X.step(2);
    if (dm < g.soi * 6) { hit = true; const q = hoh(); X.step(4); X.result("<b>" + esc(B[tk].n) + "</b> руу " + fmt.num(tmin, 3) + " хоног нисэж " + fmt.num(dm, 3) + " сая км-т ойртлоо. Хоманы шилжилтийн онолын утга: v∞ = " + q.vinf.toFixed(2) + " км/с, нислэг " + fmt.num(q.th, 3) + " хоног, хөөргөх мөчид гариг Дэлхийгээс <b>" + q.phi.toFixed(1) + "°</b> " + (q.phi >= 0 ? "түрүүлж" : "хоцорч") + " байх ёстой. Хөлөг гариг <b>одоо байгаа</b> газар руу биш, ирэх мөчид <b>очсон байх</b> газар руу нисдэг; ийм байрлал " + (tk === "mars" ? "26" : tk === "venus" ? "19" : "13") + " сар тутамд нэг давтагддаг тул «хөөргөх цонх» ховор. Үлдсэн алдааг замын дундах жижиг залруулгын маневраар засна."); }
    else if (nrow >= 3) X.result("Графикаас хамгийн ойртох зай фазын өнцгөөс хэрхэн хамаарч байгааг хар: цэгүүд минимум руу буух чиглэлд φ-г өөрчил. Шар муруй хөлгийн замыг, улбар тойрог гаригийн замыг үзүүлнэ — муруй гаригийн тойрог замд хүрч байх ёстой (v∞-г тохируул), мөн гариг тэр цэгт яг тэр мөчид очсон байх ёстой (φ-г тохируул).");
  }
  return {
    goal: "Дэлхийгээс өөр гариг руу хөлөг илгээнэ: <b>хөөргөх хурд v∞</b> ба <b>гаригийн фазын өнцөг φ</b>-г сонгож, хөлөг гаригтай уулзах эсэхийг туршина. Хамгийн ойртсон зайг хэмжиж <b>хөөргөх цонх</b>, Хоманы шилжилтийн тойрог замыг олно.",
    kit: ["Нар, Дэлхий, зорилтот гариг (бодит зай; гаригууд цэг болж харагдана)", "Хөлөг (томруулсан загвар), төлөвлөсөн зам (шар муруй)", "Зай хэмжигч: хөлөг–гаригийн хамгийн бага зай", "Хоманы шилжилтийн тооцоолуур"],
    theory: "Хамгийн хэмнэлттэй зам — <b>Хоманы шилжилт</b>: Дэлхийн тойрог замд шүргэж, гаригийн тойрог замд шүргэх хагас эллипс. a<sub>ш</sub> = (r₁ + r₂)/2.<br>Хөөрөх хурд (vis-viva): v = √(GM<sub>☉</sub>·(2/r₁ − 1/a<sub>ш</sub>)); Дэлхийн 29.78 км/с-ээс зөрөх хэсэг нь <b>v∞</b> (гадна гаригт нэмж, дотор гаригт хасна).<br>Нислэгийн хугацаа: t = π·√(a<sub>ш</sub>³ / GM<sub>☉</sub>) — Ангараг руу ~259 хоног.<br>Энэ хугацаанд гариг n·t өнцөг туулна. Иймд хөөргөх мөчид <b>φ = 180° − n·t</b> өнцгөөр түрүүлж байх ёстой (Ангараг: ≈ 44°).",
    safety: "Гаригуудын тойрог замыг дугуй, нэг хавтгайд гэж үзсэн. Хөлөгт зөвхөн Нарны таталцал үйлчилнэ (Дэлхий, зорилтот гаригийн таталцлыг тооцоогүй); v∞ нь Дэлхийн таталцлаас гарсны дараах илүүдэл хурд. Гаригийн «нөлөөллийн бүс»-ээс 6 дахин дотор ирвэл залруулгаар хүрэх боломжтой гэж үзнэ.",
    steps: ["Зорилтот гаригаа сонго. Шар муруй (хөлгийн зам) гаригийн тойрог замд шүргэтэл v∞-г тохируул.", "Фазын өнцөг φ-г таамаглаж «Хөөргөх» товчийг дар; хөлөг ба гаригийн уулзалтыг ажигла.", "Нислэг дуусахад хамгийн ойртсон зай хүснэгтэд бичигдэнэ. φ-г өөрчилж 3–4 удаа давт.", "Графикийн минимумыг олж гаригт «хүр». «Хоманы тооцоо» товчоор онолын утгатай харьцуул.", "Өөр гариг (Сугар — дотогш, Бархасбадь — хол) дээр давт."],
    params: [
      { k: "tg", n: "Зорилтот гариг", opts: [["mars", "Ангараг (1.52 а.н.)"], ["venus", "Сугар (0.72 а.н.)"], ["jupiter", "Бархасбадь (5.20 а.н.)"]], v: "mars" },
      { k: "vinf", n: "Хөөргөх илүүдэл хурд v∞", u: "км/с", min: 1, max: 12, step: 0.05, v: 2.6 },
      { k: "phi", n: "Гаригийн фазын өнцөг φ", u: "°", min: -180, max: 180, step: 0.5, v: 30 },
      { k: "sp", n: "Цагийн хурд", opts: [[1, "Хэвийн"], [0.3, "Удаан"], [3, "Хурдан"]], v: 1 },
    ],
    actions: [{ k: "go", n: "Хөөргөх", pri: true, icon: "play" }, { k: "hoh", n: "Хоманы тооцоо", icon: "info" }, { k: "plan", n: "Төлөвлөлт рүү буцах", icon: "reset" }],
    chart: { x: "Фазын өнцөг φ, °", y: "Хамгийн ойртсон зай, сая км", type: "scatter", series: [{ n: "Нислэг", c: "#2563eb" }] },
    cols: ["Гариг", "φ, °", "v∞, км/с", "Нислэг, хоног", "Ойртсон зай, сая км", "Дүн"],
    reset() { nrow = 0; done.clear(); target(); plan(); home(0); S.card(null); S.clock.text = () => (ph === "plan" ? "Хөөргөхөд бэлэн" : fmt.num(t, 3) + " дэх хоног") + "<small>" + (ph === "fly" ? "зорилт хүртэл " + fmt.num(dnow, 3) + " сая км" : ph === "done" ? "нислэг дууссан" : "φ ба v∞-г тохируул") + "</small>"; },
    onParam(k) { if (k === "sp") return; if (k === "tg") { target(); plan(); home(0.8); X.plotClear(); return; } if (ph === "fly") return; plan(); if (k === "vinf") X.step(0); },
    onAction(k) {
      if (k === "hoh") { const q = hoh(); S.card("<h5>Хоманы шилжилт: Дэлхий → " + esc(B[tk].n) + "</h5><table>" + row2("a шилжилт", ((1 + tg().a) / 2).toFixed(3) + " а.н.") + row2("v∞", q.vinf.toFixed(2) + " км/с") + row2("Нислэг", fmt.num(q.th, 3) + " хоног") + row2("Фазын өнцөг φ", q.phi.toFixed(1) + "°") + "</table><small>φ = 180° − n·t; " + (q.phi < 0 ? "сөрөг — гариг Дэлхийн ард" : "эерэг — гариг Дэлхийн өмнө") + "</small>"); X.step(3); return; }
      if (k === "plan") { if (ph === "fly") { X.note("Нислэг дуустал хүлээнэ үү (цагийн хурдыг «Хурдан» болгож болно)."); return; } if (ph !== "plan") plan(); return; }
      if (ph === "fly") return; plan(); Lc = { phi: +X.p.phi, vinf: +X.p.vinf }; init(s, Lc.vinf); ph = "fly"; X.step(1);
    },
    tick(dt) {
      if (ph === "fly") { const g = tg(), th = tH(g.a); let rem = dt * (th / 7) * (+X.p.sp || 1);
        while (rem > 1e-9 && ph === "fly") { const d = Math.min(rem, 0.25); rem -= d; adv(s, d); t += d; const aT = (Lc.phi * D2R) + nT(g.a) * t, dx = s.x - g.a * Math.cos(aT), dy = s.y - g.a * Math.sin(aT), dd = Math.hypot(dx, dy); if (dd < dmin) { dmin = dd; tmin = t; }
          if (t > th * 1.25 || s.x * s.x + s.y * s.y < 0.0025 || (t > tmin + 6 && dd > dmin * 1.6 + 0.03 && t > th * 0.35)) { place(); finish(); } }
      }
      place();
    },
    read() { const r = ph === "plan" ? 1 : Math.hypot(s.x, s.y), v = ph === "plan" ? vE / KMS : Math.hypot(s.vx, s.vy) / KMS; return [["Нислэгийн хугацаа", fmt.num(t, 3), "хоног"], ["Нарнаас зай", r.toFixed(3), "а.н."], ["Нарыг тойрох хурд", fmt.num(v, 4), "км/с"], ["Зорилт хүртэл", fmt.num(dnow, 4), "сая км"], ["Хамгийн ойртсон", Number.isFinite(dmin) ? fmt.num(dmin * AU, 3) : "—", "сая км"]]; },
    busy: () => ph === "fly",
    snap: () => ({ ph, t, s, L: Lc, dmin, tmin }),
    load(q) { if (!q || q.ph !== "fly" || !q.L || !q.s) return; if (tk !== X.p.tg) target(); if ([q.t, q.s.x, q.s.y, q.s.vx, q.s.vy, q.L.phi, q.L.vinf, q.dmin, q.tmin].every(Number.isFinite)) { Lc = { phi: q.L.phi, vinf: q.L.vinf }; s = { x: q.s.x, y: q.s.y, vx: q.s.vx, vy: q.s.vy }; t = q.t; dmin = q.dmin; tmin = q.tmin; ph = "fly"; place(); } },
  };
} };

/* ======================= m10 — Сансрын холбоо ======================= */
/* Алсын сансрын холбооны сүлжээ (NASA DSN): 70 м ба 34 м антенн. Радио шугамын тэгшитгэл (Фриис). Антенны өсгөлт G = η(πD/λ)², η = 0.6.
   Системийн шуугианы температур: S 20 K, X 25 K, Ka 40 K (DSN 810-005 гарын авлагын ойролцоо утга). Шаардлагатай E_b/N₀ = 2 (3 дБ, кодчилол + нөөц). */
function strut(S, a, b, r, mat) { const T = S.T, d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), m = S.hw.cyl(r, len, mat, { seg: 10 }); m.position.set(a[0], a[1], a[2]); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; }
function buildDSN(S, tag) {
  const T = S.T, h = S.hw, g = new T.Group(), az = new T.Group(), el = new T.Group(), con = h.paint("#c9c3b4", 0.9), wh = h.M.white, I = (m, n, d) => (tag ? info(m, n, d) : m);
  I(put(g, h.cyl(15, 11, con, { seg: 48 })), "Суурь (пьедестал)", "Төмөр бетон цилиндр. Дотор нь хүлээн авагчийн хөргүүр (15 K хүртэл хөргөсөн өсгөгч), дамжуулагч (20 кВт хүртэл) байрлана. Нийт хөдлөх хэсэг ~2 700 т.");
  put(g, h.cyl(16, 0.6, h.M.steel, { seg: 48 }), 0, 11, 0); put(g, h.box(3, 4, 0.5, h.M.dark), 0, 0, 14.9); for (let k = 0; k < 8; k++) put(g, h.box(1.4, 9.5, 0.8, con), Math.cos(k * TAU / 8 + 0.4) * 15.2, 0, Math.sin(k * TAU / 8 + 0.4) * 15.2, 0, -(k * TAU / 8 + 0.4), 0);
  az.position.y = 11.6; g.add(az);
  const ali = new T.Group(); az.add(ali); put(ali, h.box(31, 1.2, 17, wh)); put(ali, h.box(9, 5, 6, h.paint("#e5e7eb", 0.6)), 0, 1.2, -4.5);
  for (const sg of [1, -1]) { put(ali, h.truss(21, 3.2, wh, 6), sg * 14, 1.2, 0); put(ali, h.truss(22.5, 1.6, wh, 7), sg * 14, 1.2, 7.6, -0.34, 0, 0); put(ali, h.truss(22.5, 1.6, wh, 7), sg * 14, 1.2, -7.6, 0.34, 0, 0); put(ali, h.box(4.4, 3.2, 4.4, h.M.steel), sg * 14, 21.6, 0); }
  I(ali, "Азимутын тавцан (алидад)", "Антенныг босоо тэнхлэгээр 360° эргүүлнэ. Тосон хальсан холхивч дээр хөвж, өнцгийн мянганы нэг градусын нарийвчлалтай чиглүүлнэ.");
  el.position.set(0, 23.4, 0); az.add(el);
  const dish = I(put(el, h.dish(35, 11.5, wh), 0, 3, 0), "Үндсэн толь (параболоид)", "70 м диаметртэй, 3 850 м² талбайтай тусгагч гадаргуу. Хэлбэрийн нарийвчлал ~0.3 мм. Радио долгионыг цуглуулж хоёрдогч толь руу тусгана. Өсгөлт X зурваст 74 дБ (25 сая дахин).");
  put(el, h.cyl(9, 12, h.M.alu, { r2: 31, open: true, seg: 36 }), 0, -1, 0); const ew = new T.Group(); ew.rotation.y = Math.PI / 2; el.add(ew); const tw = new T.Mesh(new T.TorusGeometry(13, 0.9, 8, 28, Math.PI), h.M.steel); tw.rotation.z = Math.PI; ew.add(tw);
  put(el, h.cyl(1.2, 30, h.M.steel), 15, 0, 0, 0, 0, Math.PI / 2); for (const sg of [1, -1]) put(el, h.box(6, 4.5, 5, h.M.dark), sg * 8.5, -8.5, 0);
  const quad = new T.Group(); el.add(quad); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8; quad.add(strut(S, [Math.cos(a) * 28, 10.4, Math.sin(a) * 28], [Math.cos(a) * 3.2, 36.5, Math.sin(a) * 3.2], 0.45, wh)); }
  put(quad, h.lathe([[0, -1.3], [2.0, -0.95], [3.5, -0.1], [3.9, 0.7]], h.M.alu), 0, 36, 0); put(quad, h.cyl(3.9, 0.5, wh), 0, 36.7, 0);
  I(quad, "Хоёрдогч толь ба тулгуур", "Кассегренийн схем: үндсэн толины цуглуулсан долгионыг 7.7 м-ийн гипербол толь буцааж төв дэх хүлээн авагчийн эвэр рүү чиглүүлнэ.");
  const feed = new T.Group(); el.add(feed); for (let k = 0; k < 3; k++) put(feed, h.cyl(1.5, 6.5, wh, { r2: 0.7 }), Math.cos(k * TAU / 3) * 2.1, 3, Math.sin(k * TAU / 3) * 2.1); put(feed, h.cyl(4.2, 1.2, h.M.steel), 0, 2.6, 0);
  I(feed, "Хүлээн авагчийн эвэр (фидерүүд)", "S, X, Ka зурвасын гурван эвэр. Доор нь шингэн гелиэр 15 K хүртэл хөргөсөн өсгөгч (мазер / HEMT) байрлана — шуугиан бага байх тусам сул дохиог ялгана.");
  return { g, az, el };
}
MODES.m10 = { title: "Сансрын холбоо", scene: { unit: 1, hardware: true, sky: { mw: 0.4 }, fly: { max: 120 }, far: 16000, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, CC = 299792458, AUm = 149597870700, KB = 1.380649e-23, ETA = 0.6;
  groundSky(S, { R: 5000, g1: "#b79d6c", g2: "#8c7650", top: "#1f4f9a", hor: "#c9d6e6" }); hwSun(S);
  const TGT = { moon: ["Сар — «Артемис» хөлөг", 384400e3, 20, 52], mars: ["Ангараг — тойрог замын хөлөг", 1.5 * AUm, -40, 38], jup: ["Бархасбадь — «Жуно»", 5.2 * AUm, 75, 60], sat: ["Санчир — тойрог замын хөлөг", 9.5 * AUm, -85, 28], nh: ["Койперийн бүс — «New Horizons»", 62 * AUm, 125, 44], v1: ["Од хоорондын орчин — «Вояжер-1»", 170 * AUm, -150, 66] };
  const BAND = { S: [2.3e9, 20, 2e6], X: [8.4e9, 25, 2e7], Ka: [32e9, 40, 5e8] }; // давтамж, шуугианы температур, зурвасын өргөнөөр хязгаарлагдах дээд хурд (бит/с)
  const ant = buildDSN(S, true); R.add(ant.g); const ant2 = buildDSN(S, false); ant2.g.scale.setScalar(34 / 70); ant2.g.position.set(-150, 0, -170); ant2.az.rotation.y = 0.9; ant2.el.rotation.x = -0.7; R.add(ant2.g);
  put(R, h.box(34, 7, 18, h.paint("#d8d2c4", 0.8)), 95, 0, 30); put(R, h.box(12, 4, 10, h.paint("#c4beb0", 0.8)), 80, 0, 62); put(R, h.box(260, 0.05, 7, h.paint("#4b4f58", 0.9)), -20, 0.01, 48); put(R, h.cyl(3, 9, h.M.white), 120, 0, 52); put(R, h.truss(26, 1.6, h.M.steel, 10), 118, 0, 12);
  const man = human(S); man.position.set(21, 0, 14); R.add(man); const mp = new T.Vector3(), dirV = new T.Vector3(), va = new T.Vector3(), vb = new T.Vector3();
  S.mark(() => mp.set(21, 2.8, 14), "Хүн — 1.8 м", { color: "#fde68a" }); const mT = S.mark(() => va.copy(dirV).multiplyScalar(2600).add(vb.set(0, 35, 0)), "", { color: "#bae6fd" });
  const beam = S.beam([0, 35, 0], [0, 100, 0], { color: "#7dd3fc", parent: R, r: 1.2, opacity: 0.28 }); beam.obj.visible = false; beam.obj.userData.noShadow = beam.obj.userData.noPick = beam.obj.userData.noBounds = true;
  const pulse = flag(new T.Mesh(new T.SphereGeometry(1, 16, 10), new T.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.9 }))); pulse.visible = false; R.add(pulse);
  let az = 0, elv = 1.2, ping = null, nrow = 0, lastRtt = 0; const done = new Set();
  const tgt = () => TGT[X.p.tg] || TGT.mars, Dg = () => +X.p.D || 70, scl = () => Dg() / 70;
  const bps = (r) => (r >= 1e6 ? fmt.num(r / 1e6, 3) + " Мбит/с" : r >= 1e3 ? fmt.num(r / 1e3, 3) + " кбит/с" : fmt.num(r, 3) + " бит/с");
  function link() { const b = BAND[X.p.band] || BAND.X, lam = CC / b[0], d = tgt()[1], Gt = ETA * Math.pow(Math.PI * (+X.p.Dt || 3) / lam, 2), Gr = ETA * Math.pow(Math.PI * Dg() / lam, 2), Pr = (+X.p.Pt || 20) * Gt * Gr * Math.pow(lam / (4 * Math.PI * d), 2), cn0 = Pr / (KB * b[1]);
    return { d, lam, Gr, Gt, Pr, dBm: 10 * Math.log10(Pr * 1e3), cn0, rate: Math.min(cn0 / 2, b[2]), lim: cn0 / 2 > b[2], rtt: 2 * d / CC }; }
  function aim() { ant.az.rotation.y = az; ant.el.rotation.x = -(Math.PI / 2 - elv); dirV.set(-Math.cos(elv) * Math.sin(az), Math.sin(elv), -Math.cos(elv) * Math.cos(az)); }
  function card() { const q = link(); S.card("<h5>" + esc(tgt()[0]) + "</h5><table>" + row2("Долгионы урт λ", fmt.num(q.lam * 100, 3) + " см") + row2("Газрын антенны өсгөлт", (10 * Math.log10(q.Gr)).toFixed(1) + " дБ") + row2("Хөлгийн антенны өсгөлт", (10 * Math.log10(q.Gt)).toFixed(1) + " дБ") + row2("Замын сулрал", (20 * Math.log10(4 * Math.PI * q.d / q.lam)).toFixed(1) + " дБ") + row2("Хүлээн авах чадал", fmt.sci(q.Pr, 2) + " Вт") + "</table><small>«Дохио илгээх» товчоор зайг хэмжинэ</small>"); mT.set(tgt()[0].split(" — ")[0] + " →"); }
  S.clock.text = () => (ping ? "Дохио замдаа: " + fmt.time(lastRtt * clamp(ping.t / 3.2, 0, 1)) + "<small>" + (ping.t < 1.6 ? "хөлөг рүү явж байна" : "хариу буцаж байна") + "</small>" : lastRtt ? "Сүүлийн саатал: " + fmt.time(lastRtt) : "Холбоонд бэлэн");
  pickInfo(S, () => X.step(0));
  return {
    goal: "Алсын сансрын холбооны <b>70 м-ийн антенныг</b> хөлөг рүү чиглүүлж дохио илгээн, <b>хариу ирэх саатлаар зайг хэмжинэ</b>. Хүлээн авах чадал зайн квадратаар буурахыг (1/d²) шалгаж, антенны хэмжээ, давтамж, дамжуулагчийн чадал өгөгдөл дамжуулах хурдад хэрхэн нөлөөлөхийг тодорхойлно.",
    kit: ["70 м / 34 м параболын антенн (азимут–өндрийн суурьтай), хоёрдогч толь, хөргөсөн хүлээн авагч", "Хөлгүүд: Сараас «Вояжер-1» хүртэл (0.0026 – 170 а.н.)", "Саатал хэмжигч (атомын цаг), чадал хэмжигч", "Харьцуулах хүний дүрс (1.8 м), хоёр дахь 34 м антенн"],
    theory: "Радио дохио гэрлийн хурдаар тарна: саатал <b>t = 2d / c</b>, эндээс d = c·t/2 (c = 299 792 км/с).<br>Радио шугамын тэгшитгэл: <b>P<sub>х</sub> = P<sub>д</sub>·G<sub>д</sub>·G<sub>х</sub>·(λ / 4πd)²</b> — чадал <b>1/d²</b>-аар буурна. Антенны өсгөлт G = η·(πD/λ)²: том толь, богино долгион давуу.<br>Шуугианы чадлын нягт N₀ = k·T<sub>с</sub> (k = 1.38×10⁻²³ Ж/К). Дамжуулах хурд R ≈ (P<sub>х</sub>/N₀) / (E<sub>b</sub>/N₀), E<sub>b</sub>/N₀ ≈ 2.<br>Децибел: 10·lg(P). Зай 10 дахин өсөхөд чадал 20 дБ (100 дахин) буурна.",
    safety: "Агаар мандлын сулрал, антенны чиглүүлэлтийн алдаа, кодчиллын бодит схемийг тооцоогүй тул хурд нь дээд хязгаарын үнэлгээ (бодит «Вояжер-1»: 160 бит/с). Ойрын хөлөгт хурдыг зурвасын өргөн хязгаарлана (S 2, X 20, Ka 500 Мбит/с гэж авсан). Гаригуудын зайг дунджаар авсан. Антенны эргэх хурд, дохионы хөдөлгөөнийг хурдасгаж дүрсэлсэн; тэнгэр дэх хөлгийн байрлал нөхцөлт.",
    steps: ["Антенны эргэн тойронд нисэж хэмжээг хүнтэй харьцуул; эд анги дээр дарж тайлбарыг унш.", "Хөлгөө сонгоод «Дохио илгээх» товчийг дар: хариу ирэх хүртэлх саатал → зай d = c·t/2.", "Сараас «Вояжер-1» хүртэл бүх хөлөгт давтаж, чадал (дБм) – lg d графикийн налууг ол.", "Антенныг 34 м болгож, эсвэл давтамжийн зурвасыг сольж хурд хэрхэн өөрчлөгдөхийг хэмж.", "«Зураг татах» товчоор 1 МБ зураг хэр удаан ирэхийг харьцуул."],
    params: [
      { k: "tg", n: "Хөлөг", opts: Object.keys(TGT).map((k) => [k, TGT[k][0]]), v: "mars" },
      { k: "D", n: "Газрын антенн", opts: [[70, "70 м"], [34, "34 м"]], v: 70 },
      { k: "band", n: "Давтамжийн зурвас", opts: [["X", "X — 8.4 ГГц"], ["S", "S — 2.3 ГГц"], ["Ka", "Ka — 32 ГГц"]], v: "X" },
      { k: "Pt", n: "Хөлгийн дамжуулагчийн чадал", u: "Вт", min: 5, max: 100, step: 5, v: 20 },
      { k: "Dt", n: "Хөлгийн антенны диаметр", u: "м", min: 0.5, max: 4, step: 0.1, v: 3 },
    ],
    actions: [{ k: "ping", n: "Дохио илгээх", pri: true, icon: "zap" }, { k: "img", n: "Зураг татах (1 МБ)", icon: "arrow" }],
    chart: { x: "lg d (а.н.)", y: "Хүлээн авах чадал, дБм", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#2563eb" }] },
    cols: ["Хөлөг", "Саатал 2d/c", "d = c·t/2, а.н.", "Антенн, м", "Зурвас", "Чадал, дБм", "Хурд"],
    reset() { nrow = 0; done.clear(); ping = null; lastRtt = 0; az = tgt()[2] * D2R; elv = tgt()[3] * D2R; ant.g.scale.setScalar(scl()); aim(); card(); beam.obj.visible = pulse.visible = false; S.frame({ center: [0, 38, 0], w: 150, h: 96, dir: [0.9, 0.12, 0.3] }, 0); },
    onParam(k) { if (k === "D") ant.g.scale.setScalar(scl()); if (k === "tg") { ping = null; beam.obj.visible = pulse.visible = false; } card(); if (k === "D" || k === "band") X.step(3); },
    onAction(k) {
      const q = link();
      if (k === "img") { const sec = 8e6 / q.rate; S.card("<h5>1 МБ зураг татах</h5><table>" + row2("Хөлөг", esc(tgt()[0].split(" — ")[0])) + row2("Хурд", bps(q.rate) + (q.lim ? " (зурвасын хязгаар)" : "")) + row2("Хугацаа", fmt.time(sec)) + row2("Дохионы саатал", fmt.time(q.rtt / 2)) + "</table><small>" + (sec > 3600 ? "Алсын хөлгүүд зургаа шахаж, олон цагаар дамжуулдаг" : "Ойрын хөлгөөс шууд видео ч дамжуулж болно") + "</small>"); X.step(4); return; }
      if (ping) return; if (Math.abs(az - tgt()[2] * D2R) > 0.02 || Math.abs(elv - tgt()[3] * D2R) > 0.02) { X.note("Антенн чиглэж дуустал хүлээнэ үү."); return; } ping = { t: 0, q, k: X.p.tg }; lastRtt = q.rtt; beam.obj.visible = pulse.visible = true; X.step(1);
    },
    tick(dt) {
      const a2 = tgt()[2] * D2R, e2 = tgt()[3] * D2R; if (az !== a2 || elv !== e2) { let da = a2 - az; da -= TAU * Math.round(da / TAU); az = Math.abs(da) < 0.001 ? a2 : az + clamp(da, -dt * 1.5, dt * 1.5); elv = Math.abs(e2 - elv) < 0.001 ? e2 : elv + clamp(e2 - elv, -dt * 0.8, dt * 0.8); aim(); }
      if (ping) { ping.t += dt; const u = ping.t < 1.6 ? ping.t / 1.6 : 1 - (ping.t - 1.6) / 1.6, s0 = 36 * scl(), dist = s0 + (Math.exp(clamp(u, 0, 1) * 4) - 1) / (Math.exp(4) - 1) * 3600;
        va.set(0, 23.4 + 11.6, 0).multiplyScalar(scl()); pulse.position.copy(va).addScaledVector(dirV, dist); pulse.scale.setScalar(2 + dist * 0.012); beam.set(vb.copy(va).addScaledVector(dirV, s0), mp.copy(va).addScaledVector(dirV, 3800));
        if (ping.t >= 3.2) { const q = ping.q, tm = q.rtt * (1 + 2e-5 * (S.rnd() - 0.5)), dAU = (CC * tm / 2) / AUm, id = [ping.k, Dg(), X.p.band, X.p.Pt, X.p.Dt].join("/"); ping = null; beam.obj.visible = pulse.visible = false;
          if (done.has(id)) { X.note("Саатал " + fmt.time(tm) + ". Энэ тохиргоо хүснэгтэд бий."); return; } done.add(id);
          X.row([tgt()[0].split(" — ")[0], fmt.time(tm), +dAU.toPrecision(4), Dg(), X.p.band, +q.dBm.toFixed(1), bps(q.rate)]); X.plot(0, +Math.log10(dAU).toFixed(3), +q.dBm.toFixed(1)); nrow++; X.step(2);
          if (nrow >= 4) X.result("Чадал (дБм) – lg d графикийн налуу <b>−20 дБ / аравт</b>: зай 10 дахин өсөхөд чадал 100 дахин буурна (<b>P ∝ 1/d²</b>). Сараас 2.6 секундэд буцаж ирдэг дохио Ангарагаас ~25 минут, «Вояжер-1»-ээс ~47 цаг болно — ийм хөлгийг шууд удирдах боломжгүй тул бие даан ажилладаг. «Вояжер»-ийн 20 Вт-ын дохио газарт ирэхдээ ~10⁻¹⁸ Вт болдог; үүнийг 70 м-ийн толь, 15 K хүртэл хөргөсөн хүлээн авагч л ялгаж чадна. Антенны диаметрийг 2 дахин ихэсгэхэд хурд 4 дахин өснө."); } }
    },
    read() { const q = link(); return [["Зай d", q.d < 1e10 ? fmt.num(q.d / 1e3, 4) + " км" : fmt.num(q.d / AUm, 4) + " а.н.", ""], ["Нэг чиглэлийн саатал", fmt.time(q.rtt / 2), ""], ["Хүлээн авах чадал", q.dBm.toFixed(1), "дБм"], ["P / N₀", (10 * Math.log10(q.cn0)).toFixed(1), "дБ·Гц"], ["Дамжуулах хурд", bps(q.rate), ""]]; },
    busy: () => !!ping,
  };
} };

/*__MORE__*/

/* ======================= бүртгэл ======================= */
L.sim("sfl", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
