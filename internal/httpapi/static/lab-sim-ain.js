/* surgalt.mn — сансар судлалын хөдөлгүүр «ain»: «Одон орны багаж төхөөрөмж» салбарын эхний 9 лаборатори (astroinst-1 … astroinst-9).
   Kit: lab-sim-spk.js (window.SGSpace). Багажууд S.hw-ийн эд ангиар угсрагдсан; гэрлийн замыг толь/линзийн гадаргуугаар жинхэнэ туяа мөрдлөгөөр (Снелл, ойлт) бодно.
     m01 — оптик дуран (диафрагм → нягтрал, хос од салгах, өсгөлт)          m06 — хэт ягаан дуран (агаар мандал, толины бүрээс, FUV/NUV → температур)
     m02 — рефрактор (линзийн өнгөний гажиг: фокус – долгионы урт)           m07 — рентген дуран (Вольтерийн гулсах ойлт, критик өнцөг – энерги)
     m03 — рефлектор (толины хэлбэр → бөмбөлөг гажиг, Ньютон/Кассегрен)       m08 — гамма дуран (хос үүсэлт, мөр сэргээх, өнцгийн нягтрал – энерги)
     m04 — радио дуран (чиглэлийн диаграмм λ/D, интерферометрийн хээ λ/B)     m09 — сансрын дуран (Хаббл: тойрог зам ба газар — FWHM, илрүүлэх гүн)
     m05 — хэт улаан дуран (SOFIA: усны уурын шингээлт – өндөр)
   Тоон өгөгдлийн эх сурвалжийг горим бүрийн тайлбарт заав. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const ASEC = D2R / 3600, HC = 6.62607015e-34 * 299792458, KB = 1.380649e-23;
const MODES = {};

/* ======================= нийтлэг туслахууд (sfl/sfx-ээс хуулсан + оптик) ======================= */
const put = (par, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx, ry, rz); par.add(m); return m; };
const info = (m, n, d) => { m.userData.pick = true; m.userData.info = [n, d]; return m; };
const flag = (m) => { m.userData.noBounds = m.userData.noPick = m.userData.noShadow = true; return m; };
const row2 = (a, b) => "<tr><td>" + a + "</td><td>" + b + "</td></tr>";
function pickInfo(S, after) {
  S.V.pick((ob) => { let q = ob; while (q && !q.userData.info) q = q.parent; if (!q) return; try { S.V.highlight(q); } catch {}
    after?.(q, "<h5>" + esc(q.userData.info[0]) + "</h5><small>" + q.userData.info[1] + "</small>"); });
}
const findSun = (S) => { let dl = null; S.V.scene.traverse((o) => { if (o.isDirectionalLight && !dl) dl = o; }); return dl; };
function setHwSun(S, dir) {
  const T = S.T, d = new T.Vector3(dir[0], dir[1], dir[2]).normalize(); S.sun.fixed.copy(d); const dl = findSun(S); if (!dl) return null;
  const fix = () => { const len = Math.max(10, dl.position.distanceTo(dl.target.position)); dl.position.copy(dl.target.position).addScaledVector(d, len); };
  S.onRender(fix); S.anim(fix); fix(); return dl;
}
function hwSun(S, D = 3600, k = 1) { const d = S.sun.fixed; return S.star({ k: "sun", n: "Нар", r: D * 0.00465 * k, pos: [d.x * D, d.y * D, d.z * D], light: false, nav: false, pick: false, gain: 2.0, spots: 0, corona: { size: 7, k: 0.4, rays: 0.5 } }); }
function fillLight(S, k = 0.5, pos = [8, 10, 16], col = 0xc4d4ff) { const f = new S.T.DirectionalLight(col, k); f.position.set(pos[0], pos[1], pos[2]); S.V.scene.add(f); S.onDispose(() => S.V.scene.remove(f)); return f; }
// газар + тэнгэрийн бөмбөгөр (sfl-ийн groundSky). night: шөнийн өнгө, бөмбөгөр хагас тунгалаг → kit-ийн одод харагдана.
function groundSky(S, o = {}) {
  const T = S.T, R = S.V.root, RR = o.R || 4000, GL = SP.GLSL, g = new T.Group(); R.add(g);
  const sg = new T.SphereGeometry(RR, 32, 20), p = sg.attributes.position, cs = [], c1 = new T.Color(o.hor || "#b4cdea"), c2 = new T.Color(o.top || "#2c68b8"), c = new T.Color();
  for (let i = 0; i < p.count; i++) { const yy = clamp(p.getY(i) / RR, -0.15, 1); c.copy(c1).lerp(c2, Math.pow(Math.max(0, yy), 0.5)); cs.push(c.r, c.g, c.b); }
  sg.setAttribute("color", new T.Float32BufferAttribute(cs, 3));
  const dome = flag(new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, transparent: true, depthWrite: false, opacity: o.opacity ?? 1 }))); dome.renderOrder = -500; R.add(dome);
  const u = { uC1: { value: new T.Color(o.g1 || "#8a7a5c") }, uC2: { value: new T.Color(o.g2 || "#5f7340") }, uFog: { value: (o.fogCol ? new T.Color(o.fogCol) : c1.clone()) }, uL: { value: o.light ?? 1 }, uR: { value: RR * 0.98 }, uK: { value: o.k || 1 }, uF: { value: o.fog ?? RR * 0.8 } };
  const gm = new T.ShaderMaterial({ uniforms: u, defines: { OCT: S.lo ? 3 : 5 }, transparent: true,
    vertexShader: "varying vec3 vW; varying vec3 vP; void main(){ vW = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uFog; uniform float uL; uniform float uR; uniform float uK; uniform float uF; varying vec3 vW; varying vec3 vP;\n" + GL.NOISE +
      "void main(){ vec2 p = vW.xy; float d = length(vP); float rr = length(p) / uR; float n = fbm(vec3(p * 0.0011 * uK, 1.0)); float n2 = fbm(vec3(p * 0.021 * uK, 5.0)); float n3 = vnoise(vec3(p * 1.7, 9.0)); float n4 = fbm(vec3(p * 0.00006 * uK, 3.0));\n" +
      "  vec3 c = mix(uC1, uC2, smoothstep(0.3, 0.7, n * 0.6 + n4 * 0.5)) * (0.72 + 0.56 * n2) * (0.88 + 0.24 * n3 * smoothstep(80.0, 6.0, d)); c *= uL; float fog = max(smoothstep(uF * 0.04, uF, d), smoothstep(0.3, 0.95, rr)); c = mix(c, uFog, fog * 0.92);\n" +
      "  gl_FragColor = vec4(c, 1.0 - smoothstep(0.9, 1.0, rr));" + GL.END + "}" });
  const gd = flag(new T.Mesh(new T.CircleGeometry(RR * 0.98, 96), gm)); gd.rotation.x = -Math.PI / 2; gd.position.y = o.y ?? -0.05; gd.renderOrder = -400; g.add(gd);
  return { g, dome, ground: gd, u, hor: c1.clone() };
}
// шөнийн ажиглалтын талбай: бүрэнхий тэнгэр, сарны гэрэл шиг сулруулсан гэрэлтүүлэг
function nightSite(S, o = {}) { const env = groundSky(S, Object.assign({ top: "#0a1230", hor: "#3a4468", g1: "#4a4a44", g2: "#33402e", light: 0.5, fogCol: "#262d45", opacity: 0.62 }, o)); const dl = findSun(S); if (dl) { dl.intensity *= o.sun ?? 0.55; dl.color.set(o.sunCol || "#c3d0ff"); } return env; }
function strut(S, a, b, r, mat) { const T = S.T, d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), m = S.hw.cyl(r, len, mat, { seg: 10 }); m.position.set(a[0], a[1], a[2]); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; }
function human(S, mat) { const T = S.T, h = S.hw, g = new T.Group(), m = mat || h.paint("#e2542c", 0.6);
  put(g, h.tank(0.2, 0.75, m), 0, 0.8, 0); put(g, h.ball(0.13, h.paint("#f1c9a5", 0.7)), 0, 1.68, 0);
  put(g, h.tank(0.08, 0.85, h.M.dark), -0.1, 0, 0); put(g, h.tank(0.08, 0.85, h.M.dark), 0.1, 0, 0); put(g, h.tank(0.06, 0.65, m), -0.27, 0.85, 0, 0, 0, 0.1); put(g, h.tank(0.06, 0.65, m), 0.27, 0.85, 0, 0, 0, -0.1); return g; }
// нээлттэй нум цилиндр (зүсэлттэй хоолой, хана): суурь y = 0
function arc(S, r, hgt, mat, th0, thLen, r2) { const T = S.T, g = new T.CylinderGeometry(r2 ?? r, r, hgt, 56, 1, true, th0, thLen); g.translate(0, hgt / 2, 0); const m = new T.Mesh(g, mat.clone()); m.material.side = T.DoubleSide; return m; }
function ring(S, r1, r2, mat) { const T = S.T, m = new T.Mesh(new T.RingGeometry(r1, r2, 56), mat.clone()); m.material.side = T.DoubleSide; m.rotation.x = -Math.PI / 2; return m; }
function torus(S, r, t, mat, arcLen) { return new S.T.Mesh(new S.T.TorusGeometry(r, t, 10, 56, arcLen || TAU), mat); }
// гэрлийн туяаны сан: нэг InstancedMesh, сегмент бүр нимгэн цилиндр (parent-ийн локал координат)
function rayPool(S, parent, n, rad, add = true) {
  const T = S.T, geo = new T.CylinderGeometry(1, 1, 1, 6, 1, true); geo.translate(0, 0.5, 0);
  const mat = new T.MeshBasicMaterial({ transparent: true, opacity: add ? 0.9 : 1, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false, toneMapped: false });
  const im = flag(new T.InstancedMesh(geo, mat, n)); im.frustumCulled = false; im.renderOrder = 7; im.count = 0; parent.add(im);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), d = new T.Vector3(), s = new T.Vector3(), Y = new T.Vector3(0, 1, 0), c = new T.Color(); let k = 0;
  return { im, clear() { k = 0; }, get n() { return k; },
    seg(a, b, col, r) { if (k >= n) return; d.subVectors(b, a); const len = d.length(); if (len < 1e-9) return; q.setFromUnitVectors(Y, d.divideScalar(len)); s.set(r || rad, len, r || rad); m4.compose(a, q, s); im.setMatrixAt(k, m4); im.setColorAt(k, c.set(col)); k++; },
    done() { im.count = k; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; S.V.wake(); } };
}
// «багажаар харах» карт: S.card-ийн доор өөрийн canvas
function eyeCard(S, w = 224, hgt = 224) { const cv = document.createElement("canvas"); cv.width = w; cv.height = hgt; cv.style.cssText = "display:block;width:100%;margin:6px auto 0;border-radius:8px;background:#000"; const cx = cv.getContext("2d"); let last = "";
  return { cv, cx, w, h: hgt, show(html) { if (html !== last || !cv.isConnected) { last = html; const H = S.V.dom.clientHeight || 600; cv.style.maxWidth = H < 430 ? Math.round(Math.max(90, H * 0.4) * w / hgt) + "px" : ""; S.card(html).append(cv); } } }; }
function loadImg(S, name, cb) { S.tex(name, { onLoad: (tx) => { try { cb(tx.image); } catch {} } }); }
// Бесселийн J1 (Numerical Recipes), Эйригийн диск I(x) = [2J1(x)/x]²
function J1(x) { const ax = Math.abs(x); if (ax < 8) { const y = x * x; return x * (72362614232.0 + y * (-7895059235.0 + y * (242396853.1 + y * (-2972611.439 + y * (15704.48260 + y * -30.16036606))))) / (144725228442.0 + y * (2300535178.0 + y * (18583304.74 + y * (99447.43394 + y * (376.9991397 + y))))); }
  const z = 8 / ax, y = z * z, xx = ax - 2.356194491, a1 = 1 + y * (0.183105e-2 + y * (-0.3516396496e-4 + y * (0.2457520174e-5 + y * -0.240337019e-6))), a2 = 0.04687499995 + y * (-0.2002690873e-3 + y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
  return Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * a1 - z * Math.sin(xx) * a2) * (x < 0 ? -1 : 1); }
const airy = (x) => (Math.abs(x) < 1e-4 ? 1 : Math.pow(2 * J1(x) / x, 2));
// Гауссын салангид бүдгэрүүлэлт (Float32Array w×h, σ пикселээр)
function gblur(a, w, hgt, sig, tmp) { if (sig < 0.3) return a; const r = Math.min(Math.ceil(sig * 3), 60), k = new Float32Array(2 * r + 1); let s = 0; for (let i = -r; i <= r; i++) s += k[i + r] = Math.exp(-i * i / (2 * sig * sig)); for (let i = 0; i < k.length; i++) k[i] /= s;
  for (let y = 0; y < hgt; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) { const xx = x + i < 0 ? 0 : x + i >= w ? w - 1 : x + i; v += a[y * w + xx] * k[i + r]; } tmp[y * w + x] = v; }
  for (let y = 0; y < hgt; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -r; i <= r; i++) { const yy = y + i < 0 ? 0 : y + i >= hgt ? hgt - 1 : y + i; v += tmp[yy * w + x] * k[i + r]; } a[y * w + x] = v; }
  return a; }
/* 2 хэмжээст (меридионал) туяа мөрдлөг: тэнхлэг z, өндөр y. Гадаргуу {z, c = 1/R, K (коник тогтмол)}: sag = c·y² / (1 + √(1 − (1+K)c²y²)). */
function oHit(r, s) { let t = (s.z - r.z) / r.dz; for (let i = 0; i < 14; i++) { const y = r.y + t * r.dy, q = Math.sqrt(Math.max(1e-12, 1 - (1 + s.K) * s.c * s.c * y * y)), f = r.z + t * r.dz - s.z - s.c * y * y / (1 + q), df = r.dz - (s.c * y / q) * r.dy; t -= f / df; }
  const y = r.y + t * r.dy, q = Math.sqrt(Math.max(1e-12, 1 - (1 + s.K) * s.c * s.c * y * y)); let nz = 1, ny = -s.c * y / q; const l = Math.hypot(nz, ny); return { z: r.z + t * r.dz, y, nz: nz / l, ny: ny / l }; }
function oRefl(r, h) { const d = r.dz * h.nz + r.dy * h.ny; return { z: h.z, y: h.y, dz: r.dz - 2 * d * h.nz, dy: r.dy - 2 * d * h.ny }; }
function oRefr(r, h, mu) { let c = -(r.dz * h.nz + r.dy * h.ny), nz = h.nz, ny = h.ny; if (c < 0) { c = -c; nz = -nz; ny = -ny; } const k = Math.max(0, 1 - mu * mu * (1 - c * c)), a = mu * c - Math.sqrt(k); return { z: h.z, y: h.y, dz: mu * r.dz + a * nz, dy: mu * r.dy + a * ny }; }
const oCross = (r) => r.z - r.y * r.dz / r.dy;           // тэнхлэгийг огтлох цэг
const oAt = (r, z) => r.y + (z - r.z) * r.dy / r.dz;      // z хавтгай дээрх өндөр
const sag = (s, y) => s.c * y * y / (1 + Math.sqrt(Math.max(1e-12, 1 - (1 + s.K) * s.c * s.c * y * y)));
// Сонгодог Кассегрен: f1 (үндсэн толь), m (хоёрдогч өсгөлт), b (үндсэн толины оройн ард фокус хүртэл) → гадаргуунууд
function cass(f1, m, b, K1 = -1) { const p = (f1 + b) / (m + 1), R2 = 2 * p * m / (m - 1); return { pri: { z: 0, c: 1 / (2 * f1), K: K1 }, sec: { z: f1 - p, c: 1 / R2, K: -Math.pow((m + 1) / (m - 1), 2) }, zf: -b, F: f1 * m, rs: (yy) => yy * p / f1 * 1.06 }; }
// газрын ажиглагчийн тэнгэр: туйлыг өргөрөгт тааруулж, kit-ийн тэнгэрийг эргүүлнэ (хойд зүг = −Z, зүүн = +X)
function skyFrame(S, latDeg) { const T = S.T, P = new T.Vector3(0, Math.sin(latDeg * D2R), -Math.cos(latDeg * D2R)), pk = new T.Vector3(...SP.eq2three(0, Math.PI / 2)), q0 = new T.Quaternion().setFromUnitVectors(pk, P), qr = new T.Quaternion(), e1 = new T.Vector3(0, 1, 0).addScaledVector(P, -P.y).normalize(), e2 = new T.Vector3().crossVectors(P, e1), v = new T.Vector3(); let ang = 0;
  const apply = () => { qr.setFromAxisAngle(P, ang); S.sky.group.quaternion.copy(qr).multiply(q0); }; apply();
  return { P, dir: (ra, dec, out) => out.set(...SP.eq2three(ra, dec)).applyQuaternion(S.sky.group.quaternion),
    point(ra, dec, ha) { v.set(...SP.eq2three(ra, dec)).applyQuaternion(q0); ang = -ha - Math.atan2(v.dot(e2), v.dot(e1)); apply(); }, turn(a) { ang -= a; apply(); } }; }
const planck = (lam, Tk) => 2 * HC * 299792458 / Math.pow(lam, 5) / (Math.exp(HC / (lam * KB * Tk)) - 1);   // B_λ, Вт·м⁻³·ср⁻¹

/* ======================= m01 — Оптик дуран (диафрагм, нягтрал, өсгөлт) =======================
   Хос одод: зай ρ (″), харагдах хэмжээ — Washington Double Star каталог (WDS)-ийн утгыг 0.1″ / 0.1 зэрэг хүртэл дугуйлсан (Альбирео B: V = 5.1). Тойрог замтай хосуудын зай жилээр бага зэрэг өөрчлөгдөнө.
   Доусын хязгаар 116″/D(мм), Рэлей 1.22λ/D (λ = 550 нм → 138″/D). Хязгаарын одны хэмжээ m = 6.5 + 5·lg(D/7 мм). Одны хоногийн эргэлт 15.04″/с. */
const DBL = [
  { k: "miz", n: "Мицар (ζ UMa)", ra: 13.399, dec: 54.93, sep: 14.4, m1: 2.2, m2: 3.9, c1: [1, 1, 1], c2: [0.95, 0.97, 1] },
  { k: "alb", n: "Альбирео (β Cyg)", ra: 19.512, dec: 27.96, sep: 34.7, m1: 3.1, m2: 5.1, c1: [1, 0.82, 0.5], c2: [0.6, 0.78, 1] },
  { k: "alm", n: "Аламак (γ And)", ra: 2.065, dec: 42.33, sep: 9.6, m1: 2.3, m2: 5.0, c1: [1, 0.8, 0.5], c2: [0.62, 0.8, 1] },
  { k: "cas", n: "Кастор (α Gem)", ra: 7.577, dec: 31.89, sep: 5.5, m1: 1.9, m2: 3.0, c1: [1, 1, 1], c2: [1, 1, 1] },
  { k: "iza", n: "Изар (ε Boo)", ra: 14.750, dec: 27.07, sep: 2.9, m1: 2.6, m2: 4.8, c1: [1, 0.78, 0.45], c2: [0.7, 0.85, 1] },
  { k: "eps", n: "ε² Lyr («давхар хос»)", ra: 18.740, dec: 39.61, sep: 2.4, m1: 5.3, m2: 5.4, c1: [1, 1, 1], c2: [1, 1, 1] },
  { k: "o52", n: "52 Ori", ra: 5.800, dec: 6.45, sep: 1.0, m1: 6.0, m2: 6.0, c1: [1, 1, 1], c2: [1, 1, 1] },
];
MODES.m01 = { title: "Оптик дуран", scene: { unit: 1, hardware: true, sky: { mw: 0.9, gain: 1.3 }, fly: { max: 18 }, far: 12000, env: 0.4, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, FO = 5.0, RT = 0.29, YL = 2.9, YF = YL - FO, PX = 20;   // FO — объективийн фокусын зай (м); PX — canvas-ийн 1 px = 20″ харагдах өнцөг
  nightSite(S); fillLight(S, 0.35, [6, 8, 10]); const sky = skyFrame(S, 47.9);
  const con = h.paint("#b9b5aa", 0.9), wh = h.M.white, grn = h.paint("#2f5d50", 0.5), brass = h.M.gold;
  // барилга: хана, шал, бөмбөгөр (урд талыг нь зүссэн)
  const bld = new T.Group(); R.add(bld); put(bld, h.cyl(6.2, 0.25, con, { seg: 56 })); put(bld, arc(S, 5.6, 2.8, h.paint("#d9d4c7", 0.85), 0.9, 3.9), 0, 0.25, 0); put(bld, torus(S, 5.6, 0.14, h.M.steel, 3.9), 0, 3.05, 0).rotation.set(-Math.PI / 2, 0, 0.9 - Math.PI / 2);
  const domeG = new T.SphereGeometry(5.6, 48, 18, 1.25 + Math.PI / 2, 3.2, 0, Math.PI / 2), dome = new T.Mesh(domeG, h.paint("#eef1f4", 0.45).clone()); dome.material.side = T.DoubleSide; dome.position.y = 3.05; bld.add(dome);
  for (const a of [1.25, 4.45]) { const rib = torus(S, 5.62, 0.09, h.M.steel, Math.PI / 2); rib.rotation.y = a - Math.PI / 2; rib.position.y = 3.05; bld.add(rib); }
  put(bld, h.box(1.1, 2.1, 0.12, h.paint("#6b4a2f", 0.7)), -5.5, 0.25, 0.6, 0, Math.PI / 2 - 0.1, 0); for (let i = 0; i < 3; i++) put(bld, h.box(1.6, 0.08 + i * 0.08, 0.4, con), 6.5 + (2 - i) * 0.4, 0, 0, 0, 0, 0);
  put(bld, h.box(0.9, 1.0, 0.5, h.paint("#3b4252", 0.6)), -3.6, 0.25, -3.2, 0, 0.8, 0); put(bld, h.box(0.5, 0.35, 0.05, h.M.dark), -3.6, 1.27, -3.2, -0.3, 0.8, 0);
  info(dome, "Эргэдэг бөмбөгөр", "Дуранг салхи, тоос, гэрлээс хамгаална. Нарийн завсраар нь тэнгэрийг харж, одыг дагаад эргэдэг. Энд дотор талыг харуулахын тулд урд хэсгийг нь зүсэж үзүүлэв.");
  const man = human(S); man.position.set(-2.7, 0.25, 1.3); man.rotation.y = 0.9; R.add(man);
  // тулгуур ба экваторын суурь
  const pier = info(put(R, h.cyl(0.48, 2.65, con, { r2: 0.36, seg: 32 }), 0, 0.25, 0), "Тулгуур багана", "Барилгын шалнаас тусдаа, гүн суурьтай бетон багана — хүний алхаа, салхины чичиргээ дуранд дамжихгүй."); put(R, h.cyl(0.5, 0.12, h.M.steel), 0, 2.9, 0);
  const pol = new T.Group(); pol.position.set(0, 3.0, 0); pol.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), sky.P); R.add(pol);
  const polH = new T.Group(); pol.add(polH); put(polH, h.cyl(0.26, 1.5, grn, { seg: 28 }), 0, -0.55, 0); put(polH, h.cyl(0.4, 0.05, brass, { seg: 40 }), 0, -0.5, 0); put(polH, h.box(0.3, 0.3, 0.42, h.M.dark), 0.3, -0.35, 0); put(polH, h.cyl(0.33, 0.1, h.M.steel), 0, 0.9, 0);
  info(polH, "Туйлын тэнхлэг ба цагийн хөтлөгч", "Дэлхийн эргэлтийн тэнхлэгтэй параллель (Улаанбаатарт тэнгэрийн хаяанаас 47.9° өргөгдсөн). Мотор нь дуранг одны хоногт нэг удаа (15.04″/с) эргүүлж, Дэлхийн эргэлтийг нөхнө.");
  const raG = new T.Group(); raG.position.y = 1.0; pol.add(raG);
  const decH = new T.Group(); raG.add(decH); put(decH, h.cyl(0.21, 1.5, grn, { seg: 24 }), -0.75, 0, 0, 0, 0, -Math.PI / 2); put(decH, h.cyl(0.34, 0.05, brass, { seg: 40 }), 0.66, 0, 0, 0, 0, -Math.PI / 2); put(decH, h.cyl(0.05, 1.5, h.M.steel), -0.75, 0, 0, 0, 0, Math.PI / 2); put(decH, h.cyl(0.3, 0.2, h.M.dark, { seg: 28 }), -1.5, 0, 0, 0, 0, Math.PI / 2); put(decH, h.cyl(0.3, 0.2, h.M.dark, { seg: 28 }), -1.85, 0, 0, 0, 0, Math.PI / 2);
  info(decH, "Хазайлтын тэнхлэг ба эсрэг жин", "Туйлын тэнхлэгт перпендикуляр. Нэг үзүүрт дурангийн хоолой, нөгөөд нь тэнцвэржүүлэх жин байрлана — мотор зөвхөн үрэлтийг давахад хангалттай.");
  const decG = new T.Group(); decG.position.x = 1.05; raG.add(decG);
  // оптик хоолой (тэнхлэг = локал Y): объектив y = YL, фокус y = YF
  const tubeM = h.paint("#f4f5f7", 0.4).clone(); tubeM.transparent = true; tubeM.opacity = 0.3; tubeM.depthWrite = false; tubeM.side = T.DoubleSide;
  const tube = put(decG, new T.Mesh(new T.CylinderGeometry(RT, RT, FO - 0.25, 40, 1, true), tubeM), 0, YF + 0.25 + (FO - 0.25) / 2, 0); tube.userData.noShadow = true;
  info(tube, "Дурангийн хоолой", "Объектив ба нүдний шилийг нэг тэнхлэгт барьж, хажуугийн гэрлийг хаана. Урт нь объективийн фокусын зайтай (5 м) бараг тэнцүү. Гэрлийн замыг харуулахын тулд тунгалаг болгосон.");
  put(decG, h.cyl(RT + 0.04, 0.55, wh, { seg: 40, open: true }), 0, YL - 0.05, 0); put(decG, torus(S, RT + 0.01, 0.035, h.M.dark), 0, YL, 0, Math.PI / 2); for (const y of [-0.55, 0.55]) put(decG, torus(S, RT + 0.03, 0.05, grn), 0, y, 0, Math.PI / 2); put(decG, h.box(0.3, 1.3, 0.3, grn), -0.36, -0.65, 0);
  const lens = new T.Mesh(new T.SphereGeometry(RT - 0.015, 40, 16), h.M.glass.clone()); lens.scale.y = 0.09; lens.position.y = YL; decG.add(lens); info(lens, "Объектив (линз)", "500 мм голчтой, 5 м фокусын зайтай (f/10) гэрэл цуглуулагч. Гэрлийг фокусын хавтгайд цуглуулж одны дүрс үүсгэнэ. Голч том байх тусам бүдэг одыг харж, ойрхон хос одыг салгана.");
  let iris = null; const irisM = h.M.dark.clone(); irisM.side = T.DoubleSide;
  const foc = new T.Group(); foc.position.y = YF; decG.add(foc); put(foc, h.cyl(RT, 0.06, h.M.dark), 0, 0.22, 0); put(foc, h.cyl(0.07, 0.34, h.M.steel, { seg: 24 }), 0, -0.1, 0); put(foc, h.cyl(0.035, 0.05, brass, { seg: 16 }), 0.1, 0.1, 0, 0, 0, -Math.PI / 2); const ep = put(foc, h.cyl(0.032, 0.14, h.M.dark, { seg: 20 }), 0, -0.22, 0); put(foc, h.cyl(0.04, 0.03, h.M.dark, { seg: 20 }), 0, -0.25, 0);
  info(foc, "Фокуслагч ба нүдний шил", "Нүдний шил нь объективийн үүсгэсэн дүрсийг томруулдаг томруулагч шил. Өсгөлт M = F / f: фокусын зай f богино байх тусам өсгөлт их боловч харах талбай жижгэрнэ.");
  const fin = new T.Group(); fin.position.set(0.42, -1.0, 0); decG.add(fin); put(fin, h.cyl(0.05, 0.9, wh, { seg: 20 })); put(fin, h.cyl(0.06, 0.12, h.M.dark, { seg: 20 }), 0, 0.88, 0); put(fin, h.cyl(0.02, 0.08, h.M.dark), 0, -0.08, 0); put(fin, h.box(0.1, 0.05, 0.05, grn), -0.07, 0.2, 0); put(fin, h.box(0.1, 0.05, 0.05, grn), -0.07, 0.7, 0);
  info(fin, "Хайгч дуран", "Бага өсгөлттэй, өргөн талбайтай жижиг дуран. Эхлээд түүгээр одоо олж төвд оруулаад дараа нь гол дурангаар харна.");
  const rays = rayPool(S, decG, 40, 0.011), ec = eyeCard(S), va = new T.Vector3(), vb = new T.Vector3(), dir = new T.Vector3(), qi = new T.Quaternion();
  const N = 224, bufs = [0, 1, 2].map(() => new Float32Array(N * N)), tmp = new Float32Array(N * N), img = ec.cx.createImageData(N, N);
  let dip = 0, tS = 0, rec = 0, eyeView = false, dirty = true; const done = new Set();
  const star = () => DBL.find((d) => d.k === X.p.star) || DBL[0], D = () => +X.p.D || 100, fe = () => +X.p.fe || 25, M = () => FO * 1000 / fe(), see = () => +X.p.see || 0;
  const tgF = S.target({ k: "eye", n: "Нүдний шил (фокус)", pos: [0, 2, 0], r: 0.3 }); S.target({ k: "tel", n: "Дуран", pos: [0, 3.6, 0], r: 3 });
  function aim() { const s = star(); sky.dir(s.ra * 15 * D2R, s.dec * D2R, dir); va.copy(dir).applyQuaternion(qi.copy(pol.quaternion).invert()); raG.rotation.y = Math.atan2(va.x, va.z); decG.rotation.x = Math.acos(clamp(va.y, -1, 1)); decG.updateWorldMatrix(true, false); tgF.pos.copy(R.worldToLocal(decG.localToWorld(vb.set(0, YF - 0.2, 0)))); }
  function setIris() { if (iris) { decG.remove(iris); iris.geometry.dispose(); } iris = new T.Mesh(new T.RingGeometry(D() / 2000, RT + 0.03, 48), irisM); iris.rotation.x = -Math.PI / 2; iris.position.y = YL + 0.5; iris.userData.noShadow = true; decG.add(iris); info(iris, "Диафрагм (нүхний хаалт)", "Объективийн ажлын голчийг D хүртэл багасгана. Жижиг дурангаар юу харагдахыг нэг дурангаар туршихын тулд ашиглана."); }
  function drawRays() { rays.clear(); const rD = D() / 2000, f = fe() / 1000; for (const ph of [0, Math.PI / 2]) for (const u of [-1, -0.5, 0, 0.5, 1]) { const y = u * rD, cx = Math.cos(ph), sx = Math.sin(ph), ye = -y * f / FO; if (ph && !u) continue;
      va.set(y * cx, YL + 4.2, y * sx); vb.set(y * cx, YL, y * sx); rays.seg(va, vb, "#ffe7a0"); va.set(ye * cx, YF - f, ye * sx); rays.seg(vb, va, "#ffe7a0"); vb.set(ye * cx, YF - f - 0.3, ye * sx); rays.seg(va, vb, "#9fe8ff", 0.006); } rays.done(); }
  // нүдний шилээр харагдах дүрс: Эйригийн диск ⊗ агаарын тогтворгүйдэл ⊗ нүдний нягтрал (1.5′). 1 px = 20″ харагдах өнцөг = 20″/M тэнгэрт.
  function drawEye() { dirty = false; const s = star(), m = M(), asp = PX / m, sepPx = s.sep / asp, kA = Math.PI * (D() / 1000) / 550e-9 * asp * ASEC, sA = Math.max(0.42 * 550e-9 / (D() / 1000) / ASEC / asp, 0.55), small = 1.03 * 550e-9 / (D() / 1000) / ASEC / asp < 2.2;
    const xs = [N / 2 - Math.min(sepPx, 170) / 2, N / 2 - Math.min(sepPx, 170) / 2 + sepPx], am = [1, Math.pow(10, -0.4 * (s.m2 - s.m1))], cs = [s.c1, s.c2];
    for (let c = 0; c < 3; c++) bufs[c].fill(0);
    for (let j = 0; j < 2; j++) { const x0 = xs[j]; if (x0 > N + 30) continue; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x - x0, y - N / 2); if (r > 90) continue; const v = am[j] * (small ? Math.exp(-r * r / (2 * sA * sA)) : airy(kA * r)); if (v < 1e-5) continue; const i = y * N + x; bufs[0][i] += v * cs[j][0]; bufs[1][i] += v * cs[j][1]; bufs[2][i] += v * cs[j][2]; } }
    const sg = Math.hypot(see() / asp, 4.5) / 2.355, trail = X.p.trk ? 0 : Math.min(15.04 * Math.cos(s.dec * D2R) / asp, 400);
    let pk = 0; for (let c = 0; c < 3; c++) { gblur(bufs[c], N, N, sg, tmp); if (trail > 1) { const Lb = Math.round(trail), b = bufs[c]; for (let y = 0; y < N; y++) { let acc = 0; for (let x = 0; x < N; x++) { acc += b[y * N + x]; tmp[y * N + x] = acc; } for (let x = N - 1; x >= 0; x--) b[y * N + x] = (tmp[y * N + x] - (x - Lb >= 0 ? tmp[y * N + x - Lb] : 0)) / Math.min(Lb, 40); } } for (let i = 0; i < N * N; i++) if (bufs[c][i] > pk) pk = bufs[c][i]; }
    // төвийн шугамын дагуух хонхор (хоёр оргилын хоорондох хамгийн бага / сул оргил)
    const yc = (N / 2) | 0, prof = (x) => bufs[0][yc * N + x] + bufs[1][yc * N + x] + bufs[2][yc * N + x], xa = Math.round(xs[0]), xb = Math.min(N - 1, Math.round(xs[1])); let mn = Infinity; for (let x = xa; x <= xb; x++) mn = Math.min(mn, prof(x));
    dip = xs[1] > N - 2 || trail > 1 ? (trail > 1 ? 0 : 1) : clamp(1 - mn / Math.max(1e-9, Math.min(prof(xa), prof(xb))), 0, 1);
    const d = img.data; for (let i = 0; i < N * N; i++) { const x = i % N - N / 2, y = ((i / N) | 0) - N / 2, inF = x * x + y * y < 108 * 108; for (let c = 0; c < 3; c++) d[i * 4 + c] = inF ? Math.min(255, 255 * Math.pow(bufs[c][i] / pk, 0.6) + 6) : 0; d[i * 4 + 3] = 255; }
    ec.cx.putImageData(img, 0, 0); ec.cx.strokeStyle = "#475569"; ec.cx.lineWidth = 2; ec.cx.beginPath(); ec.cx.arc(N / 2, N / 2, 109, 0, TAU); ec.cx.stroke();
    ec.cx.fillStyle = "#cbd5e1"; ec.cx.font = "11px sans-serif"; ec.cx.fillText("талбайн төв: " + fmt.num(N * asp, 3) + "″", 8, N - 8); if (xs[1] > N - 2) ec.cx.fillText("дагуул од зургийн гадна →", 8, 16);
    card(); }
  function card() { const s = star(); ec.show("<h5>" + esc(s.n) + "</h5><table>" + row2("Хосын зай ρ", s.sep + "″") + row2("Одны хэмжээ", s.m1 + " / " + s.m2) + row2("Доусын хязгаар", fmt.num(116 / D(), 3) + "″") + row2("Хонхор", (dip * 100).toFixed(0) + " %") + "</table><small>" + (verdict() ? "<b>Хоёр од салж харагдаж байна</b>" : X.p.trk ? "Нэг толбо болж нийлсэн" : "Хөтлөгчгүй: од сунаж урсана") + " — нүдний шилээр:</small>"); }
  const verdict = () => dip >= 0.05;
  function home(sec = 0) { eyeView = false; S.frame({ center: [0, 3.9, 0], w: 12.5, h: 9.2, dir: [0.42, 0.16, 0.9] }, sec); }
  S.clock.text = () => (X.p.trk ? "Цагийн хөтлөгч ажиллаж байна" : "Хөтлөгч унтарсан — тэнгэр эргэж байна") + "<small>" + fmt.time(tS) + " (×120)</small>";
  let cardT = 0; pickInfo(S, (q, html) => { S.card(html); X.step(0); cardT = 7; });
  return {
    goal: "Ажиглалтын төвийн <b>500 мм-ийн линзэн дурангийн</b> голчийг диафрагмаар багасгаж, нүдний шилийг сольж <b>хос одыг салгах</b> туршилт хийнэ. Дурангийн <b>нягтрал голчоос</b> (Доусын хязгаар 116″/D), <b>өсгөлт фокусын зайн харьцаанаас</b> хамаардгийг хэмжиж, цагийн хөтлөгч яагаад хэрэгтэйг үзнэ.",
    kit: ["Линзэн дуран: объектив 500 мм, F = 5 м (f/10), 50–500 мм-ийн диафрагмтай", "Экваторын суурь, цагийн хөтлөгч (15.04″/с), бетон тулгуур, бөмбөгөр", "Нүдний шилнүүд: 50, 25, 12, 6 мм", "Долоон хос од (зай 1.0″ – 34.7″), харах талбайн зураг"],
    theory: "Гэрлийн долгионлог чанараас болж од цэг биш, <b>Эйригийн диск</b> болж харагдана. Өнцгийн радиус нь <b>θ = 1.22·λ/D</b> (λ = 550 нм бол 138″/D<sub>мм</sub>). Туршлагын <b>Доусын хязгаар: θ = 116″/D<sub>мм</sub></b>.<br><b>Өсгөлт M = F/f</b> (F — объективийн, f — нүдний шилийн фокусын зай). Харах талбай ≈ 50°/M, гаралтын цацрагийн голч D/M.<br>Хүний нүд ~1.5′-аас ойр хоёр цэгийг ялгахгүй тул ρ·M ≳ 3′ байх хэрэгтэй. Харин M-ийг хэт ихэсгэвэл дүрс томорно, шинэ нарийн ширийн гарахгүй («хоосон өсгөлт»).<br>Агаар мандлын тогтворгүйдэл (seeing) одыг 1–2″ болтол бүдгэрүүлдэг тул газар дээр том голч ч энэ хязгаарыг давж чадахгүй.<br>Хязгаарын одны хэмжээ: <b>m = 6.5 + 5·lg(D/7 мм)</b> — гэрэл цуглуулах талбай D²-аар өснө.",
    safety: "Хос одны зай, одны хэмжээ нь WDS каталогийн ойролцоо утга. Нүдний шилний зураг нь харах талбайн төв хэсгийг томруулж үзүүлнэ (1 px = 20″ харагдах өнцөг); объективийг өнгөний гажиггүй гэж үзэв (өнгөний гажгийг «Рефрактор дуран» лабораторид судална). Хөтлөгч унтарсан үеийн зураг — 1 секундийн өртөлт. Тэнгэрийн эргэлтийг 120 дахин хурдасгасан. Бөмбөгөрийн урд талыг зүсэж, хоолойг тунгалаг үзүүлэв.",
    steps: ["Дурангийн эргэн тойронд нисэж, эд анги дээр дарж тайлбарыг унш; гэрлийн туяа объективоос фокус хүртэл хэрхэн цугларахыг ажигла.", "Хос одоо сонгоод диафрагмын голч D-г өөрчил: нүдний шилний зурагт хоёр од салах хамгийн бага D-г ол.", "«Хэмжилт бүртгэх» товчоор салсан ба салаагүй тохиргоог бүртгэ; графикт 116″/D муруйн хоёр талд цэгүүд хэрхэн байрлахыг хар.", "Нүдний шилийг сольж өсгөлтийг өөрчил: бага өсгөлтөөр салахгүй, хэт их өсгөлтөөр илүү тод болохгүйг шалга.", "Агаарын тогтворгүйдлийг өөрчилж, дараа нь цагийн хөтлөгчийг унтрааж юу болохыг ажигла."],
    params: [
      { k: "star", n: "Хос од", opts: DBL.map((d) => [d.k, d.n + " — " + d.sep + "″"]), v: "miz" },
      { k: "D", n: "Диафрагмын голч D", u: "мм", min: 50, max: 500, step: 5, v: 100 },
      { k: "fe", n: "Нүдний шил", opts: [[25, "25 мм (200×)"], [50, "50 мм (100×)"], [12, "12 мм (417×)"], [6, "6 мм (833×)"]], v: 25 },
      { k: "see", n: "Агаарын тогтворгүйдэл", opts: [[0.8, "0.8″ — тогтуун шөнө"], [2, "2″ — жирийн шөнө"], [0, "0″ — агааргүй (идеал)"]], v: 0.8 },
      { k: "trk", n: "Цагийн хөтлөгч", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", pri: true, icon: "plus" }, { k: "eye", n: "Нүдний шил рүү / буцах", icon: "eye" }],
    chart: { x: "Диафрагм D, мм", y: "Хосын зай ρ, ″", type: "scatter", logy: true, series: [{ n: "Салсан", c: "#16a34a" }, { n: "Салаагүй", c: "#e11d48" }, { n: "116″/D", c: "#64748b" }] },
    cols: ["Хос од", "ρ, ″", "D, мм", "116/D, ″", "Өсгөлт M", "ρ·M, ′", "Хонхор, %", "Дүгнэлт"],
    reset() { tS = 0; rec = 0; done.clear(); const s = star(); sky.point(s.ra * 15 * D2R, s.dec * D2R, -0.35); setIris(); aim(); drawRays(); drawEye(); home(0); X.plotSet(2, [50, 70, 100, 150, 200, 300, 400, 500].map((d) => [d, +(116 / d).toFixed(3)])); },
    onParam(k) { if (k === "star") { const s = star(); sky.point(s.ra * 15 * D2R, s.dec * D2R, -0.35); aim(); } if (k === "D") setIris(); if (k === "D" || k === "fe") drawRays(); if (k === "see" || k === "trk") X.step(4); if (k === "fe") X.step(3); drawEye(); },
    onAction(k) {
      if (k === "eye") { eyeView = !eyeView; if (!eyeView) return home(1.2); decG.updateWorldMatrix(true, false); const f = R.worldToLocal(decG.localToWorld(va.set(0, YF, 0))).clone(), c = R.worldToLocal(decG.localToWorld(vb.set(0.9, YF - 0.9, 1.3))).clone(); S.view({ pos: [c.x, c.y, c.z], target: [f.x, f.y, f.z] }, 1.2, true); return; }
      const s = star(), id = [s.k, D(), fe(), see(), X.p.trk].join("/"); if (done.has(id)) { X.note("Энэ тохиргоо хүснэгтэд бий — D эсвэл нүдний шилийг өөрчил."); return; } done.add(id);
      const ok = verdict(); X.row([s.n, s.sep, D(), +(116 / D()).toFixed(2), Math.round(M()), +(s.sep * M() / 60).toFixed(1), Math.round(dip * 100), ok ? "салсан" : X.p.trk ? "салаагүй" : "сунасан"]); X.plot(ok ? 0 : 1, D(), s.sep); rec++; X.step(1); if (rec >= 2) X.step(2);
      if (rec >= 5) X.result("Хос од салах эсэхийг <b>диафрагмын голч</b> шийднэ: зай ρ нь ойролцоогоор <b>116″/D</b>-ээс их үед л хоёр од тусдаа харагдана (графикийн саарал муруйн дээд тал). 1″-ийн хосыг салгахад ~120 мм, 2.4″-д ~50 мм голч хэрэгтэй. Өсгөлт нь зөвхөн нүдэнд ялгагдах хэмжээнд хүртэл томруулна (ρ·M ≳ 3′) — түүнээс цааш «хоосон өсгөлт». Агаарын тогтворгүйдэл 1–2″ үед том голч давуу талаа алдана: ийм учраас дурангуудыг өндөр ууланд, эсвэл сансарт байрлуулдаг. Цагийн хөтлөгчгүй бол 200× өсгөлтөд од секундийн дотор талбайгаас гарна.");
    },
    tick(dt) { tS += dt * 120; sky.turn(dt * 120 * 7.2921e-5); if (X.p.trk) aim(); if (cardT > 0 && (cardT -= dt) <= 0) dirty = true; if (dirty) drawEye(); },
    read() { const m = M(); return [["Өсгөлт M = F/f", Math.round(m), "×"], ["Доусын хязгаар", fmt.num(116 / D(), 3), "″"], ["Харах талбай", fmt.num(50 * 60 / m, 3), "′"], ["Гаралтын цацраг D/M", fmt.num(D() / m, 2), "мм"], ["Хязгаарын хэмжээ", (6.5 + 5 * Math.log10(D() / 7)).toFixed(1), "m"], ["Талбайг туулах хугацаа", fmt.num(50 * 3600 / m / (15.04 * Math.cos(star().dec * D2R)), 3), "с"]]; },
    snap: () => ({ tS }), load(s) { if (Number.isFinite(s.tS)) tS = s.tS; },
  };
} };

/* ======================= m02 — Рефрактор дуран (линзийн өнгөний гажиг) =======================
   Шилний хугарлын илтгэгч: Schott-ийн каталогийн Зельмейерийн томьёо (N-BK7: n_d = 1.5168, V = 64.2; F2: n_d = 1.6200, V = 36.4).
   Фраунгоферын шугам: C 656.3 нм, d 587.6 нм, F 486.1 нм, g 435.8 нм. Ахромат хос: φ₁ = φ·V₁/(V₁−V₂), φ₂ = −φ·V₂/(V₁−V₂). Туяаг бөмбөлөг гадаргуу бүрээр Снеллийн хуулиар яг мөрдөнө. */
const GLASS = { bk7: [[1.03961212, 0.231792344, 1.01046945], [0.00600069867, 0.0200179144, 103.560653]], f2: [[1.34533359, 0.209073176, 0.937357162], [0.00997743871, 0.0470450767, 111.886764]] };
const nGlass = (g, um) => { const B = GLASS[g][0], Cc = GLASS[g][1], q = um * um; return Math.sqrt(1 + B[0] * q / (q - Cc[0]) + B[1] * q / (q - Cc[1]) + B[2] * q / (q - Cc[2])); };
const abbe = (g) => (nGlass(g, 0.5876) - 1) / (nGlass(g, 0.4861) - nGlass(g, 0.6563));
const FLN = [["g", 0.4358, "#8b5cf6", "нил ягаан g — 435.8 нм"], ["F", 0.4861, "#38bdf8", "хөх F — 486.1 нм"], ["d", 0.5876, "#fde047", "шар d — 587.6 нм"], ["C", 0.6563, "#ef4444", "улаан C — 656.3 нм"]];
function lensSet(type, f, D) { const d1 = nGlass("bk7", 0.5876), d2 = nGlass("f2", 0.5876), V1 = abbe("bk7"), V2 = abbe("f2");
  if (type !== "achro") { const R = 2 * (d1 - 1) * f; return { R: [R, -R], t: [2 * sag({ c: 1 / R, K: 0 }, D / 2) + 0.03 * D], g: ["bk7"] }; }
  const p1 = V1 / (V1 - V2) / f, p2 = -V2 / (V1 - V2) / f, R1 = 2 * (d1 - 1) / p1, R4 = 1 / (-1 / R1 - p2 / (d2 - 1)); return { R: [R1, -R1, R4], t: [2 * sag({ c: 1 / R1, K: 0 }, D / 2) + 0.03 * D, 0.06 * D], g: ["bk7", "f2"] }; }
function lensTrace(Ls, um, y, pts) { let r = { z: -1, y, dz: 1, dy: 0 }, n = 1, z = 0; for (let i = 0; i < Ls.R.length; i++) { const n2 = i < Ls.g.length ? nGlass(Ls.g[i], um) : 1, hh = oHit(r, { z, c: 1 / Ls.R[i], K: 0 }); if (pts) pts.push(hh.z, hh.y); r = oRefr(r, hh, n / n2); n = n2; z += Ls.t[i] || 0; } return r; }
const ZONES = [0.25, 0.45, 0.62, 0.78, 0.9, 1];
const spotR = (rs, z) => { let m = 0; for (const r of rs) m = Math.max(m, Math.abs(oAt(r, z))); return m; };
function bestFocus(Ls, um, D) { const rs = ZONES.map((u) => lensTrace(Ls, um, u * D / 2)); let a = Infinity, b = -Infinity; for (const r of rs) { const c = oCross(r); a = Math.min(a, c); b = Math.max(b, c); } a -= 1e-5; b += 1e-5; let bz = a, bv = Infinity; for (let i = 0; i <= 240; i++) { const z = a + (b - a) * i / 240, v = spotR(rs, z); if (v < bv) { bv = v; bz = z; } } return { z: bz, r: bv }; }
const kill = (g) => { if (!g) return; g.parent?.remove(g); g.traverse((o) => { o.geometry?.dispose(); }); };
MODES.m02 = { title: "Рефрактор дуран", scene: { unit: 1, hardware: true, sky: { mw: 0.9, gain: 1.3 }, fly: { max: 5 }, far: 12000, env: 0.4, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, ALT = 38 * D2R, PV = new T.Vector3(0, 1.55, 0), dirT = new T.Vector3(Math.cos(ALT), Math.sin(ALT), 0), YV = new T.Vector3(0, 1, 0), TH0 = 0.4 * Math.PI, THL = 1.2 * Math.PI;
  nightSite(S); fillLight(S, 0.4, [2, 6, 10]);
  // гурван хөлт ба альт-азимутын суурь
  const mnt = new T.Group(); R.add(mnt); put(mnt, h.cyl(0.075, 0.1, h.M.dark, { seg: 24 }), 0, 1.2, 0); put(mnt, h.cyl(0.03, 0.2, h.M.steel), 0, 1.3, 0); put(mnt, h.cyl(0.06, 0.07, h.M.alu, { seg: 24 }), 0, 1.42, -0.2); put(mnt, h.box(0.1, 0.3, 0.05, h.M.dark), 0, 1.3, -0.2); put(mnt, h.box(0.08, 0.05, 0.2, h.M.dark), 0, 1.3, -0.1);
  put(mnt, h.cyl(0.028, 0.09, h.M.steel, { seg: 16 }), 0, 1.55, -0.2, Math.PI / 2, 0, 0); put(mnt, h.cyl(0.05, 0.03, h.M.gold, { seg: 24 }), 0, 1.55, -0.235, Math.PI / 2, 0, 0); put(mnt, h.cyl(0.012, 0.4, h.M.steel), 0, 1.5, -0.2, -2.2, 0, 0);
  for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * TAU / 3, c = Math.cos(a), s = Math.sin(a); mnt.add(strut(S, [c * 0.06, 1.22, s * 0.06], [c * 0.7, 0, s * 0.7], 0.022, h.M.alu)); mnt.add(strut(S, [c * 0.36, 0.64, s * 0.36], [0, 0.6, 0], 0.008, h.M.steel)); put(mnt, h.cyl(0.03, 0.03, h.M.dark), c * 0.7, 0, s * 0.7); }
  put(mnt, h.cyl(0.17, 0.015, h.M.dark, { seg: 3 }), 0, 0.59, 0); info(mnt, "Альт-азимутын суурь, гурван хөлт", "Дуранг өндөр (дээш–доош) ба азимут (хэвтээ) гэсэн хоёр тэнхлэгээр эргүүлнэ. Зөөврийн жижиг дуранд тохиромжтой; одыг гараар дагуулна.");
  const man = human(S, h.paint("#3b6ea8", 0.6)); man.position.set(-1.7, 0, -1.9); man.rotation.y = 0.7; R.add(man); put(R, h.box(0.7, 0.72, 0.5, h.paint("#6b4a2f", 0.8)), 1.35, 0, -0.9); put(R, h.box(0.32, 0.02, 0.22, h.M.dark), 1.35, 0.72, -0.9); put(R, h.box(0.32, 0.2, 0.012, h.M.dark), 1.35, 0.74, -1.01, -0.2, 0, 0);
  let ota = null, draw = null, Ls = null, zd = 1, YL = 0.5, rays = null, viewF = false, nrow = 0, lastHome = 0, PL = {}; const done = new Set(), va = new T.Vector3(), vb = new T.Vector3(), ec = eyeCard(S);
  /* Объектив (D, f/N) бүрийн Δz(λ)-г λ-аар эрэмбэлж, линзийн төрлийн цуваанд NaN-аар тусгаарласан тусдаа муруй болгоно (зигзаггүй). */
  function plotL() { for (const s of [0, 1]) { const o = []; for (const k of Object.keys(PL)) if (PL[k].s === s) { if (o.length) o.push([NaN, NaN]); o.push(...[...PL[k].m].sort((a, b) => a[0] - b[0])); } X.plotSet(s, o); } }
  const D = () => (+X.p.D || 100) / 1000, FN = () => +X.p.fn || 10, foc = () => (+X.p.foc || 0) / 1000, line = () => FLN.find((l) => l[0] === X.p.col) || FLN[2], y2 = (z) => YL - z;
  const tgF = S.target({ k: "foc", n: "Фокусын хэсэг", pos: [0, 1, 0], r: 0.12 }); S.target({ k: "lens", n: "Объектив", pos: [0, 2, 0], r: 0.2 }); const tgL = S.targets[S.targets.length - 1];
  function build() { kill(ota); ota = new T.Group(); ota.position.copy(PV); ota.quaternion.setFromUnitVectors(YV, dirT); R.add(ota);
    const Dm = D(), f = Dm * FN(), rT = Dm / 2 + 0.012, Rr = Dm / 2 + 0.004, wh = h.M.white, dk = h.M.dark; Ls = lensSet(X.p.lens, f, Dm); zd = bestFocus(Ls, 0.5876, Dm).z; YL = zd * 0.58;
    const tb = info(put(ota, arc(S, rT, zd - 0.12, wh, TH0, THL), 0, y2(zd - 0.14), 0), "Дурангийн хоолой (зүсэлттэй)", "Линз ба фокуслагчийг нэг тэнхлэгт барина. Дотор тал нь хар будагтай, цагираг хаалтууд (диафрагм) хажуугийн сарнисан гэрлийг зогсооно. Гэрлийн замыг харуулахын тулд хажуу талыг зүсэв.");
    put(ota, arc(S, rT - 0.0015, zd - 0.125, dk, TH0, THL), 0, y2(zd - 0.138), 0).userData.noPick = true; put(ota, arc(S, rT + 0.008, Dm * 1.3, wh, TH0, THL), 0, y2(0) - 0.01, 0); put(ota, arc(S, rT + 0.0065, Dm * 1.3, dk, TH0, THL), 0, y2(0) - 0.01, 0).userData.noPick = true; put(ota, torus(S, rT, 0.007, dk), 0, y2(0), 0, Math.PI / 2); put(ota, torus(S, rT + 0.008, 0.005, dk), 0, y2(0) + Dm * 1.3, 0, Math.PI / 2);
    const prof = (zA, cA, zB, cB) => { const p = []; for (let i = 0; i <= 12; i++) { const r = Rr * i / 12; p.push([r, y2(zA + sag({ c: cA, K: 0 }, r))]); } for (let i = 12; i >= 0; i--) { const r = Rr * i / 12; p.push([r, y2(zB + sag({ c: cB, K: 0 }, r))]); } return p; };
    const g1 = h.M.glass.clone(); g1.opacity = 0.5; const l1 = h.lathe(prof(0, 1 / Ls.R[0], Ls.t[0], 1 / Ls.R[1]), g1); l1.userData.noShadow = true; ota.add(l1); info(l1, "Кроны шил (гүдгэр линз)", "Бага дисперстэй N-BK7 шил (n = 1.517, Аббегийн тоо V = 64). Гэрлийг цуглуулна, гэхдээ хөх туяаг улаанаас илүү хугалдаг тул өнгө бүр өөр цэгт фокуслагдана.");
    if (Ls.g.length > 1) { const g2 = h.M.glass.clone(); g2.opacity = 0.6; g2.color = new T.Color("#b9e8c8"); const l2 = h.lathe(prof(Ls.t[0], 1 / Ls.R[1], Ls.t[0] + Ls.t[1], 1 / Ls.R[2]), g2); l2.userData.noShadow = true; ota.add(l2); info(l2, "Флинтийн шил (хотгор линз)", "Их дисперстэй F2 шил (n = 1.620, V = 36). Сул сарниулагч линз — кроны линзийн өнгөний тархалтыг эсрэг чиглэлд нөхөж, улаан ба хөх туяаг нэг фокуст авчирна (ахромат хос, 1758 он, Ж. Доллонд)."); }
    for (const u of [0.3, 0.52, 0.72]) put(ota, ring(S, (1 - u) * Dm / 2 + 0.008, rT - 0.001, dk), 0, y2(zd * u), 0); put(ota, ring(S, 0.031, rT, dk), 0, y2(zd - 0.14), 0);
    const fb = put(ota, arc(S, 0.031, 0.11, h.M.steel, TH0, THL), 0, y2(zd - 0.03), 0); put(ota, arc(S, 0.0298, 0.11, dk, TH0, THL), 0, y2(zd - 0.03), 0).userData.noPick = true; for (const sx of [1, -1]) put(ota, h.cyl(0.013, 0.03, h.M.gold, { seg: 14 }), sx * 0.03, y2(zd - 0.08), 0, 0, 0, -sx * Math.PI / 2);
    info(fb, "Фокуслагч", "Мэдрэгч (эсвэл нүдний шил)-ийг тэнхлэгийн дагуу нарийн шилжүүлнэ. Өнгө бүрийн фокус өөр газарт байвал аль нэгийг нь л хурц болгож чадна.");
    draw = new T.Group(); ota.add(draw); put(draw, arc(S, 0.024, 0.13, h.M.alu, TH0, THL)); put(draw, arc(S, 0.0229, 0.13, dk, TH0, THL)).userData.noPick = true; const sen = flag(new T.Mesh(new T.CircleGeometry(0.014, 24), new T.MeshBasicMaterial({ color: 0x1fb6c9, side: T.DoubleSide }))); sen.rotation.x = -Math.PI / 2; draw.add(sen); put(draw, h.box(0.075, 0.05, 0.075, h.paint("#b91c1c", 0.5)), 0, -0.052, 0); put(draw, h.cyl(0.026, 0.012, dk, { seg: 20 }), 0, -0.012, 0);
    for (const y of [0.04, 0.04 + 0.22 * zd]) put(ota, torus(S, rT + 0.006, 0.009, dk), 0, y, 0, Math.PI / 2); put(ota, h.box(0.03, 0.26 * zd + 0.06, 0.05, h.M.alu), 0, 0.01, -(rT + 0.02)); put(ota, h.box(0.05, 0.1, 0.03, dk), 0, 0.02 + 0.08 * zd, -(rT + 0.045));
    const fin = new T.Group(); fin.position.set(-(rT + 0.05), y2(zd) + 0.22, 0); ota.add(fin); put(fin, h.cyl(0.016, 0.2, dk, { seg: 14 })); put(fin, h.cyl(0.02, 0.03, dk, { seg: 14 }), 0, 0.19, 0); put(fin, h.box(0.035, 0.012, 0.012, dk), 0.03, 0.05, 0); put(fin, h.box(0.035, 0.012, 0.012, dk), 0.03, 0.15, 0);
    rays = rayPool(S, ota, 160, 0.0022); ota.updateWorldMatrix(true, false); tgF.pos.copy(R.worldToLocal(ota.localToWorld(va.set(0, y2(zd), 0)))); tgL.pos.copy(R.worldToLocal(ota.localToWorld(va.set(0, y2(0), 0)))); }
  function drawRays() { draw.position.y = y2(zd + foc()); rays.clear(); const zs = zd + foc(), sel = line()[0];
    for (let i = 0; i < FLN.length; i++) for (const u of [-0.95, -0.5, 0.5, 0.95]) { const pts = [], y0 = u * D() / 2, r = lensTrace(Ls, FLN[i][1], y0, pts), col = FLN[i][2], zt = Math.min(zs, zd * 0.82), k = FLN[i][0] === sel ? 1.5 : 1;
      if (!i) { va.set(y0, y2(-0.45 - D() * 2), 0); vb.set(pts[1], y2(pts[0]), 0); rays.seg(va, vb, "#fff6d8"); }
      for (let j = 0; j + 3 < pts.length; j += 2) { va.set(pts[j + 1], y2(pts[j]), 0); vb.set(pts[j + 3], y2(pts[j + 2]), 0); rays.seg(va, vb, col); }
      va.set(r.y, y2(r.z), 0); vb.set(oAt(r, zt), y2(zt), 0); rays.seg(va, vb, col, 0.0018 * k); if (zs > zt) { va.set(oAt(r, zs), y2(zs), 0); rays.seg(vb, va, col, 0.0007 * k); } }
    rays.done(); }
  function spots() { const zs = zd + foc(); return FLN.map((l) => spotR(ZONES.map((u) => lensTrace(Ls, l[1], u * D() / 2)), zs)); }
  // мэдрэгч дээрх одны дүрс: өнгө бүрийн бүдгэрлийн дугуй (туяа мөрдлөгөөс) + Эйригийн диск
  function drawEye() { const sp = spots(), cx = ec.cx, W = ec.w, aR = 1.22 * 0.55e-6 * FN(), mx = Math.max(...sp, aR), half = Math.max(mx * 1.35, aR * 5), sc = W / 2 / half;
    cx.globalCompositeOperation = "source-over"; cx.fillStyle = "#020308"; cx.fillRect(0, 0, W, W); cx.globalCompositeOperation = "lighter";
    for (let i = 0; i < FLN.length; i++) { const r = Math.max(sp[i], 1.22 * FLN[i][1] * 1e-6 * FN()) * sc, a = clamp(Math.pow(aR * sc / r, 0.8) * 1.6, 0.2, 1), g = cx.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, Math.max(r, 1.5)); g.addColorStop(0, FLN[i][2]); g.addColorStop(0.75, FLN[i][2]); g.addColorStop(1, "rgba(0,0,0,0)"); cx.globalAlpha = a; cx.fillStyle = g; cx.beginPath(); cx.arc(W / 2, W / 2, Math.max(r, 1.5), 0, TAU); cx.fill(); }
    cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over"; cx.strokeStyle = "#e2e8f0"; cx.setLineDash([3, 3]); cx.beginPath(); cx.arc(W / 2, W / 2, Math.max(aR * sc, 1), 0, TAU); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = "#cbd5e1"; cx.font = "11px sans-serif"; cx.fillText("зургийн өргөн: " + fmt.num(half * 2e6, 3) + " мкм", 8, W - 8); cx.fillText("- - Эйригийн диск", 8, 16);
    const bf = FLN.map((l) => bestFocus(Ls, l[1], D()).z), dFC = (bf[3] - bf[1]) * 1000;
    ec.show("<h5>" + (X.p.lens === "achro" ? "Ахромат хос линз" : "Дан линз") + " — " + Math.round(D() * 1000) + " мм, f/" + FN() + "</h5><table>" + row2("Фокусын зай f", fmt.num(D() * FN() * 1000, 4) + " мм") + FLN.map((l, i) => row2("Толбо " + l[0], fmt.num(sp[i] * 2e6, 3) + " мкм")).join("") + row2("Эйригийн диск", fmt.num(aR * 2e6, 3) + " мкм") + row2("Зөрүү f(C) − f(F)", fmt.num(dFC, 3) + " мм") + "</table><small>Мэдрэгч дээрх одны дүрс:</small>"); }
  function home(sec = 0) { viewF = false; S.frame({ center: [PV.x + dirT.x * zd * 0.08 + 0.25 + zd * 0.12, PV.y + dirT.y * zd * 0.08 - 0.2, 0], w: Math.max(2.6, zd * 1.5), h: Math.max(1.9, zd * 0.95 + 0.9), dir: [0.12, 0.1, 1] }, sec); }
  function focView(sec = 1.2) { viewF = true; const p = tgF.pos, dd = 0.34 + zd * 0.05; S.view({ pos: [p.x - 0.03, p.y + 0.04, p.z + dd], target: [p.x + dirT.x * 0.02, p.y + dirT.y * 0.02, p.z] }, sec, true); }
  S.clock.text = () => "Мэдрэгчийн байрлал: " + (foc() >= 0 ? "+" : "") + (foc() * 1000).toFixed(1) + " мм<small>шар (d) туяаны фокусаас</small>";
  pickInfo(S, (q, html) => { S.card(html); X.step(0); });
  return {
    goal: "Зөөврийн <b>линзэн дуран (рефрактор)</b>-гийн объективоор өнгө бүрийн туяа хэрхэн хугарахыг мөрдөж, <b>фокусын байрлал долгионы уртаас хамаарах</b> — өнгөний гажгийг хэмжинэ. Дан линз ба <b>ахромат хос линзийг</b> харьцуулж, Ньютон яагаад толин дуран зохиосныг, Доллондын шийдэл юугаараа сайныг тодорхойлно.",
    kit: ["Рефрактор дуран: объектив 80–150 мм, f/5 – f/15, зүсэлттэй хоолой", "Объектив: N-BK7 дан линз эсвэл N-BK7 + F2 ахромат хос", "Фокуслагч дээрх камерын мэдрэгч (шилжилт ±0.1 мм алхамтай)", "Дөрвөн шүүлтүүр: g 436, F 486, d 588, C 656 нм; туяа мөрдөгч"],
    theory: "Линз гэрлийг <b>хугарлаар</b> цуглуулна: 1/f = (n − 1)(1/R₁ − 1/R₂). Шилний хугарлын илтгэгч n долгионы уртаас хамаардаг (<b>дисперс</b>): хөх туяанд n их → фокус ойр, улаанд хол.<br>Дан линзийн уртааш өнгөний гажиг: <b>Δf = f<sub>C</sub> − f<sub>F</sub> ≈ f / V</b>, V = (n<sub>d</sub> − 1)/(n<sub>F</sub> − n<sub>C</sub>) — Аббегийн тоо (N-BK7: V ≈ 64).<br><b>Ахромат хос</b>: кроны гүдгэр линз + флинтийн хотгор линз. φ₁/V₁ + φ₂/V₂ = 0 нөхцөлөөр улаан (C) ба хөх (F) фокусыг давхцуулна; үлдэгдэл («хоёрдогч спектр») ≈ f/2000.<br>Дифракцийн хязгаар — Эйригийн дискний голч <b>2.44·λ·(f/D)</b>. Өнгөний толбо түүнээс том бол одны эргэн тойронд өнгөт хүрээ харагдана.",
    safety: "Туяаг тэнхлэг дээрх одны хувьд, бөмбөлөг гадаргуутай зузаан линзээр яг (Снеллийн хуулиар) мөрдсөн тул бөмбөлөг гажиг ч бага зэрэг орсон. Ахромат хосыг нимгэн линзийн томьёогоор зохиосон (бодит объективийг бөмбөлөг гажгаар нь нэмж засдаг). Одны дүрсийн зураг геометр оптикийн толбыг үзүүлнэ; масштаб нь автоматаар өөрчлөгдөнө (доор бичсэн өргөнийг хар).",
    steps: ["Дурангийн зүсэлт рүү ойртож, цагаан гэрэл линзээр ороод өнгө болон задарч фокус руу цугларахыг ажигла.", "«Фокус руу ойртох» товчоор фокусын хэсгийг томруулж, улаан ба хөх туяа өөр цэгт огтлолцохыг хар.", "Шүүлтүүрийн өнгийг сонгоод «Фокус хэмжих» товчийг дар: мэдрэгч тэр өнгөний хамгийн хурц байрлалд очно. Дөрвөн өнгөнд давт.", "Линзийг ахромат хосоор сольж дахин хэмж: графикийн муруй хэрхэн өөрчлөгдөв?", "Гэрлийн хүч f/D-г өөрчилж, өнгөний толбыг Эйригийн дисктэй харьцуул."],
    params: [
      { k: "lens", n: "Объектив", opts: [["single", "Дан линз (N-BK7)"], ["achro", "Ахромат хос (N-BK7 + F2)"]], v: "single" },
      { k: "D", n: "Объективийн голч D", u: "мм", min: 80, max: 150, step: 10, v: 100 },
      { k: "fn", n: "Гэрлийн хүч f/D", opts: [[10, "f/10"], [5, "f/5"], [15, "f/15"]], v: 10 },
      { k: "col", n: "Шүүлтүүр (хэмжих өнгө)", opts: [["C", FLN[3][3]], ["d", FLN[2][3]], ["F", FLN[1][3]], ["g", FLN[0][3]]], v: "C" },
      { k: "foc", n: "Мэдрэгчийн байрлал", u: "мм", min: -60, max: 40, step: 0.1, v: 0 },
    ],
    actions: [{ k: "rec", n: "Фокус хэмжих", pri: true, icon: "plus" }, { k: "view", n: "Фокус руу ойртох / буцах", icon: "eye" }],
    chart: { x: "Долгионы урт λ, нм", y: "Фокусын шилжилт, мм", type: "both", series: [{ n: "Дан линз", c: "#e11d48" }, { n: "Ахромат хос", c: "#2563eb" }] },
    cols: ["Объектив", "D, мм", "f/D", "λ, нм", "Фокусын шилжилт, мм", "Толбо, мкм", "Эйри, мкм"],
    reset() { nrow = 0; PL = {}; done.clear(); build(); drawRays(); drawEye(); home(0); },
    onParam(k) { if (k === "lens" || k === "D" || k === "fn") { build(); if (X.p.foc !== 0) X.setParam("foc", 0); if (viewF) focView(0); else home(0.6); if (k !== "D") X.step(k === "lens" ? 3 : 4); } drawRays(); drawEye(); },
    onAction(k) {
      if (k === "view") { if (viewF) home(1.2); else { focView(); X.step(1); } return; }
      const l = line(), bf = bestFocus(Ls, l[1], D()), sh = clamp(Math.round((bf.z - zd) * 1e4) / 10, -60, 40), id = [X.p.lens, X.p.D, FN(), l[0]].join("/"); X.setParam("foc", sh); drawRays(); drawEye();
      if (done.has(id)) { X.note("Энэ өнгийг хэмжсэн — шүүлтүүр эсвэл объективийг соль."); return; } done.add(id);
      X.row([X.p.lens === "achro" ? "ахромат" : "дан", Math.round(D() * 1000), FN(), +(l[1] * 1000).toFixed(1), +((bf.z - zd) * 1000).toFixed(2), +(bf.r * 2e6).toFixed(1), +(2.44 * l[1] * FN()).toFixed(1)]); { const s = X.p.lens === "achro" ? 1 : 0, ck = s + "/" + Math.round(D() * 1000) + "/" + FN(); (PL[ck] = PL[ck] || { s, m: new Map() }).m.set(+(l[1] * 1000).toFixed(1), +((bf.z - zd) * 1000).toFixed(2)); plotL(); } nrow++; X.step(2);
      if (nrow >= 4) { const f = D() * FN(), s = lensSet("single", f, D()), a = lensSet("achro", f, D()), dS = (bestFocus(s, 0.6563, D()).z - bestFocus(s, 0.4861, D()).z) * 1000, dA = (bestFocus(a, 0.6563, D()).z - bestFocus(a, 0.4861, D()).z) * 1000;
        X.result("f = " + fmt.num(f * 1000, 4) + " мм-ийн <b>дан линзэд</b> улаан (C) ба хөх (F) туяаны фокус <b>" + fmt.num(dS, 3) + " мм</b>-ээр зөрнө — энэ нь f/V = " + fmt.num(f * 1000 / abbe("bk7"), 3) + " мм-тэй тохирно. Фокусын шилжилт долгионы уртаар жигд өсдөг тул аль ч байрлалд од өнгөт хүрээтэй харагдана. <b>Ахромат хос</b> линзэд C ба F-ийн зөрүү ердөө " + fmt.num(Math.abs(dA), 2) + " мм болж, муруй нугарна (хамгийн ойр фокус ногоон–шар орчимд); зөвхөн нил ягаан туяа үлдэгдэл гажигтай. Гэрлийн хүч f/D бага (урт хоолой) байх тусам толбо Эйригийн дискнээс жижгэрдэг — XVII зууны одон оронч нар иймээс хэдэн арван метр урт дуран хийдэг байв. Толь гэрлийг ойлгодог тул өнгөний гажиггүй."); }
    },
    read() { const sp = spots(), i = FLN.indexOf(line()); return [["Фокусын зай f", fmt.num(D() * FN() * 1000, 4), "мм"], ["Мэдрэгчийн байрлал", (foc() * 1000).toFixed(1), "мм"], ["Сонгосон өнгөний толбо", fmt.num(sp[i] * 2e6, 3), "мкм"], ["Хамгийн том толбо", fmt.num(Math.max(...sp) * 2e6, 3), "мкм"], ["Эйригийн диск 2.44λf/D", fmt.num(2.44 * 0.55 * FN(), 3), "мкм"], ["Аббегийн тоо V (N-BK7)", abbe("bk7").toFixed(1), ""]]; },
    snap: () => ({ viewF }),
  };
} };

/* ======================= m03 — Рефлектор дуран (толины хэлбэр ба бөмбөлөг гажиг) =======================
   Коник гадаргуу z = c·y² / (1 + √(1 − (1+K)c²y²)): K = 0 бөмбөлөг, −1 < K < 0 эллипсоид, K = −1 параболоид, K < −1 гиперболоид.
   3-р эрэмбийн уртааш бөмбөлөг гажиг: Δz ≈ −(1+K)·h² / (8f). Ньютоны схем (1668): хавтгай диагональ толь; Кассегрен (1672): гүдгэр гипербол хоёрдогч толь, F = m·f₁. */
const zoneCol = (u) => { const a = Math.abs(u); return a > 0.9 ? "#ff6b5a" : a > 0.65 ? "#ffb347" : a > 0.4 ? "#f5e663" : "#7ee787"; };
MODES.m03 = { title: "Рефлектор дуран", scene: { unit: 1, hardware: true, sky: { mw: 0.9, gain: 1.3 }, fly: { max: 14 }, far: 12000, env: 0.45, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, RM = 0.5, ALT = 62 * D2R, OFF = 0.9, MC = 4, BC = 0.62, PV = new T.Vector3(0, 1.95, 0), dirT = new T.Vector3(Math.cos(ALT), Math.sin(ALT), 0), YV = new T.Vector3(0, 1, 0), TH0 = 0.4 * Math.PI, THL = 1.2 * Math.PI;
  nightSite(S, { top: "#0c1638", hor: "#806455", fogCol: "#3a3340", g1: "#5a5248", g2: "#48443a", opacity: 0.78, sun: 0.7, sunCol: "#ffd9b8" }); fillLight(S, 0.45, [2, 5, 10]);
  const con = h.paint("#b9b5aa", 0.9), blue = h.paint("#1e3a5f", 0.5), wh = h.M.white;
  const mnt = new T.Group(); R.add(mnt); put(mnt, h.cyl(1.25, 0.16, con, { seg: 48 })); put(mnt, h.cyl(1.05, 0.14, h.M.steel, { seg: 48 }), 0, 0.16, 0); put(mnt, h.cyl(1.08, 0.03, h.M.gold, { seg: 48 }), 0, 0.2, 0);
  for (const sz of [1, -1]) { put(mnt, h.truss(1.8, 0.3, wh, 6), 0, 0.3, sz * 0.86); put(mnt, h.box(0.5, 0.12, 0.34, wh), 0, 2.02, sz * 0.86); put(mnt, h.cyl(0.26, 0.1, blue, { seg: 32 }), 0, PV.y, sz * 0.86 - 0.05, Math.PI / 2, 0, 0); put(mnt, h.box(0.7, 0.08, 0.34, wh), 0, 0.3, sz * 0.86); }
  put(mnt, h.box(0.34, 0.3, 0.3, h.M.dark), 0.6, 0.3, 0); info(mnt, "Альт-азимутын сэрээн суурь", "Орчин үеийн том толин дурангууд бүгд ийм суурьтай: хэвтээ (азимут) ба босоо (өндөр) хоёр тэнхлэгийг компьютер зэрэг удирдаж одыг дагана. Экваторын сууриас авсаархан, хөнгөн.");
  let ota = null, aux = null, mir = null, rays = null, sys = null, nrow = 0, viewF = false, srcImg = null; const done = new Set(), va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), nD = new T.Vector3(1, -1, 0).normalize(), P0 = new T.Vector3(), ec = eyeCard(S, 224, 168);
  const IW = 224, IH = 168, src = [0, 1, 2].map(() => new Float32Array(IW * IH)), wrk = [0, 1, 2].map(() => new Float32Array(IW * IH)), tmp = new Float32Array(IW * IH), im = ec.cx.createImageData(IW, IH);
  const K = () => +X.p.K || 0, f1 = () => (+X.p.fn || 4) * 2 * RM, isC = () => X.p.des === "cass", hRay = () => (+X.p.h || 100) / 100 * RM, yl = (z) => z - OFF;
  const tgF = S.target({ k: "foc", n: "Фокус", pos: [0, 2, 0], r: 0.3 }), tgM = S.target({ k: "mir", n: "Үндсэн толь", pos: [0, 1, 0], r: 0.6 });
  // туяаг системээр мөрдөнө: {hit: үндсэн толь, sec: хоёрдогч, r: эцсийн туяа, zc: тэнхлэг огтлох цэг}
  function trace(y) { const s = sys; let r = { z: s.f1 + 2, y, dz: -1, dy: 0 }; const a = oHit(r, s.pri); r = oRefl(r, a); let b = null; if (s.cass) { b = oHit(r, s.sec); r = oRefl(r, b); } return { a, b, r, zc: oCross(r) }; }
  function setSys() { const f = f1(), c = cass(f, MC, BC, K()); sys = isC() ? { cass: true, f1: f, pri: c.pri, sec: c.sec, F: c.F, rs: 0.5 * (f - c.sec.z) / f * 1.08 + 0.01, zd: 0 } : { cass: false, f1: f, pri: c.pri, F: f, zd: f - 0.78, rs: 0.5 * 0.78 / f * 1.1 + 0.015 }; sys.z0 = trace(0.002).zc; }
  function mirror() { if (mir) { ota.remove(mir); mir.geometry.dispose(); } const p = [], r0 = isC() ? 0.1 : 0; for (let i = 0; i <= 16; i++) { const r = r0 + (RM - r0) * i / 16; p.push([r, yl(sag(sys.pri, r))]); } p.push([RM, yl(-0.09)], [r0, yl(-0.09)]); mir = h.lathe(p, h.M.mirror); ota.add(mir);
    info(mir, "Үндсэн толь", "1 м голчтой хотгор толь — гэрлийг ойлгож фокуст цуглуулна. Ойлт долгионы уртаас хамаардаггүй тул өнгөний гажиггүй. Гадаргуугийн хэлбэр (коник тогтмол K) нь бүх туяа нэг цэгт цугларах эсэхийг шийднэ: параболоид (K = −1) л тэнхлэгийн одыг төгс фокуслана."); }
  function build() { kill(ota); kill(aux); setSys(); ota = new T.Group(); ota.position.copy(PV); ota.quaternion.setFromUnitVectors(YV, dirT); R.add(ota); aux = new T.Group(); R.add(aux); mir = null; mirror();
    const s = sys, zT = s.cass ? s.sec.z : s.zd, yC = yl(zT) - 0.3;
    put(ota, arc(S, 0.62, 0.42, blue, TH0, THL), 0, yl(-0.44), 0); put(ota, ring(S, s.cass ? 0.1 : 0.02, 0.62, blue), 0, yl(-0.44), 0); for (let k = 0; k < 3; k++) put(ota, h.cyl(0.05, 0.3, h.M.steel, { seg: 12 }), Math.cos(k * TAU / 3 + 0.5) * 0.3, yl(-0.4), Math.sin(k * TAU / 3 + 0.5) * 0.3);
    put(ota, torus(S, 0.63, 0.035, blue), 0, yl(0.02), 0, Math.PI / 2); put(ota, torus(S, 0.61, 0.03, blue), 0, 0, 0, Math.PI / 2);
    const poles = new T.Group(); ota.add(poles); for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + TAU / 16, b = a + (k % 2 ? 1 : -1) * TAU / 16; poles.add(strut(S, [Math.cos(a) * 0.61, yl(0.02), Math.sin(a) * 0.61], [Math.cos(b) * 0.58, yC, Math.sin(b) * 0.58], 0.018, h.M.dark)); }
    info(poles, "Фермэн хоолой", "Битүү хоолойн оронд нимгэн шилбэнүүд: хөнгөн, салхинд бага өртөнө, агаар чөлөөтэй солигдож толь хурдан хөрнө. Дээд ба доод цагиргийн харилцан байрлалыг дуран хазайсан ч хадгална.");
    for (const dy of [0, 0.55]) put(ota, torus(S, 0.58, 0.03, blue), 0, yC + dy, 0, Math.PI / 2); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8; ota.add(strut(S, [Math.cos(a) * 0.58, yC, Math.sin(a) * 0.58], [Math.cos(a) * 0.58, yC + 0.55, Math.sin(a) * 0.58], 0.02, blue)); }
    const ySp = yl(zT) + 0.07; for (const sx of [1, -1]) { put(ota, h.box(0.5, 0.05, 0.004, h.M.dark), sx * 0.33, ySp, 0); put(ota, h.box(0.004, 0.05, 0.5, h.M.dark), 0, ySp, sx * 0.33); } put(ota, h.cyl(0.07, 0.16, h.M.dark, { seg: 20 }), 0, ySp - 0.04, 0);
    const fin = put(ota, h.cyl(0.04, 0.5, wh, { seg: 16 }), 0, yC + 0.02, -0.66); put(ota, h.box(0.05, 0.05, 0.06, blue), 0, yC + 0.2, -0.61);
    if (s.cass) { const p = []; for (let i = 0; i <= 10; i++) { const r = s.rs * i / 10; p.push([r, yl(s.sec.z + sag(s.sec, r))]); } p.push([s.rs, yl(s.sec.z) + 0.06], [0, yl(s.sec.z) + 0.06]); const sm = h.lathe(p, h.M.mirror); ota.add(sm); info(sm, "Хоёрдогч толь (гүдгэр гиперболоид)", "Үндсэн толины цуглуулж буй туяаг фокуст хүрэхээс өмнө буцааж, төвийн нүхээр ар тал руу гаргана. Цацрагийг " + MC + " дахин удаашруулж цуглуулдаг тул фокусын зай F = m·f₁ болж уртасна — богино хоолойд урт фокус.");
      put(ota, arc(S, 0.1, 0.55, h.M.dark, TH0, THL), 0, yl(0), 0); put(ota, arc(S, 0.085, 0.3, h.M.steel, TH0, THL), 0, yl(-0.74), 0); info(put(ota, h.box(0.3, 0.26, 0.3, h.paint("#b91c1c", 0.5)), 0, yl(-BC) - 0.275, 0), "Камер (Кассегрений фокус)", "Фокус нь үндсэн толины ард байрлах тул хүнд багаж (камер, спектрограф) бэхлэхэд тохиромжтой.");
    } else { const dg = put(ota, h.cyl(s.rs, 0.014, h.M.mirror, { seg: 32 }), 0, yl(s.zd), 0, 0, 0, Math.PI / 4); dg.scale.x = 1.414; info(dg, "Диагональ толь (хавтгай)", "45° хазайсан хавтгай толь цугларч буй туяаг хоолойн хажуу руу гаргана. Гэрлийн замд байрладаг тул толины талбайн багахан хэсгийг хаадаг.");
      const fc = put(ota, arc(S, 0.065, 0.2, h.M.steel, TH0, THL), 0.58, yl(s.zd), 0, 0, 0, -Math.PI / 2); info(fc, "Фокуслагч ба нүдний шил (Ньютоны фокус)", "Ажиглагч хоолойн дээд үзүүрт хажуугаас харна. Том дуранд шат хэрэгтэй болдог."); put(ota, h.cyl(0.03, 0.1, h.M.dark, { seg: 16 }), 0.78, yl(s.zd), 0, 0, 0, -Math.PI / 2); }
    for (const sz of [1, -1]) put(ota, h.cyl(0.2, 0.2, blue, { seg: 24 }), 0, 0, sz > 0 ? 0.61 : -0.81, Math.PI / 2, 0, 0);
    rays = rayPool(S, ota, 90, 0.0045); ota.updateWorldMatrix(true, false);
    const fl = s.cass ? va.set(0, yl(s.z0), 0) : va.set(0.78, yl(s.zd), 0); tgF.pos.copy(R.worldToLocal(ota.localToWorld(fl))); tgM.pos.copy(R.worldToLocal(ota.localToWorld(vb.set(0, yl(0), 0))));
    const fp = tgF.pos; if (!s.cass) { const hT = Math.max(0.6, fp.y - 1.55); put(aux, h.truss(hT, 0.7, h.M.alu, Math.max(2, Math.round(hT / 0.6))), fp.x + 0.45, 0, -1.0); put(aux, h.box(1.1, 0.06, 1.0, h.M.steel), fp.x + 0.45, hT, -1.0); const m = human(S); m.position.set(fp.x + 0.35, hT + 0.06, -0.85); m.rotation.y = -0.5; aux.add(m); for (let i = 1; i * 0.3 < hT; i++) put(aux, h.box(0.5, 0.03, 0.04, h.M.steel), fp.x + 0.85, i * 0.3, -1.0, 0, Math.PI / 2, 0); }
    else { const m = human(S); m.position.set(fp.x - 0.9, 0, 0.5); m.rotation.y = 1.2; aux.add(m); } }
  // 3D-д зурах: меридионал хавтгай = локал XY. Ньютон: диагональ хавтгайгаар нугална.
  function p3(z, y, out) { return out.set(y, yl(z), 0); }
  function fold(v) { const d = vc.copy(v).sub(P0).dot(nD); return v.addScaledVector(nD, -2 * d); }
  function drawRays() { rays.clear(); const s = sys, hs = hRay(); P0.set(0, yl(s.zd), 0);
    const one = (y, col, rad) => { if (Math.abs(y) < s.rs) return; const t = trace(y); p3(s.f1 + (s.cass ? 0.6 : 1.3), y, va); p3(t.a.z, t.a.y, vb); rays.seg(va, vb, col, rad);
      if (s.cass) { p3(t.b.z, t.b.y, va); rays.seg(vb, va, col, rad); const ze = Math.min(t.zc, s.z0) - 0.06; p3(ze, oAt(t.r, ze), vb); rays.seg(va, vb, col, rad * 0.6); }
      else { const dz = t.r.dz, dy = t.r.dy, tt = ((s.zd - t.a.z) * nD.y + (0 - t.a.y) * nD.x) / (dz * nD.y + dy * nD.x); p3(t.a.z + dz * tt, t.a.y + dy * tt, va); rays.seg(vb, va, col, rad); const ze = Math.max(t.zc, s.z0) + 0.05; fold(p3(ze, oAt(t.r, ze), vb)); rays.seg(va, vb, col, rad * 0.6); } };
    for (const u of [-1, -0.75, -0.5, -0.25, 0.25, 0.5, 0.75, 1]) one(u * RM * 0.995, zoneCol(u)); one(hs * 0.995, "#67e8f9", 0.008); rays.done(); }
  function blur() { const rs = ZONES.concat([0.35]).filter((u) => u * RM > sys.rs).map((u) => trace(u * RM).r); let a = Infinity, b = -Infinity; for (const r of rs) { const c = oCross(r); a = Math.min(a, c); b = Math.max(b, c); } let bv = Infinity, bz = a; for (let i = 0; i <= 200; i++) { const z = a + (b - a) * i / 200, v = spotR(rs, z); if (v < bv) { bv = v; bz = z; } } return { r: bv, z: bz, ang: 2 * bv / sys.F / ASEC }; }
  function drawEye() { const b = blur(), airyA = 2.44 * 550e-9 / (2 * RM) / ASEC, tot = Math.hypot(b.ang, airyA * 0.5), sig = tot / 2.6 / (490 / IW);
    if (srcImg) { for (let c = 0; c < 3; c++) { wrk[c].set(src[c]); gblur(wrk[c], IW, IH, sig, tmp); } const d = im.data; for (let i = 0; i < IW * IH; i++) { d[i * 4] = wrk[0][i]; d[i * 4 + 1] = wrk[1][i]; d[i * 4 + 2] = wrk[2][i]; d[i * 4 + 3] = 255; } ec.cx.putImageData(im, 0, 0); }
    else { ec.cx.fillStyle = "#05070d"; ec.cx.fillRect(0, 0, IW, IH); ec.cx.fillStyle = "#fff"; ec.cx.beginPath(); ec.cx.arc(IW / 2, IH / 2, clamp(sig, 1, 80), 0, TAU); ec.cx.fill(); }
    ec.cx.fillStyle = "#e2e8f0"; ec.cx.font = "11px sans-serif"; ec.cx.fillText("M51 — талбай 8′ × 6′", 6, IH - 7);
    const k = K(), nm = Math.abs(k) < 0.01 ? "бөмбөлөг" : Math.abs(k + 1) < 0.01 ? "параболоид" : k > -1 ? "эллипсоид" : "гиперболоид";
    ec.show("<h5>" + (isC() ? "Кассегрен" : "Ньютон") + " — " + nm + "</h5><table>" + row2("Системийн фокус F", fmt.num(sys.F, 3) + " м (f/" + fmt.num(sys.F / (2 * RM), 3) + ")") + row2("Гажгийн толбо", (b.r < 5e-9 ? "≈ 0" : fmt.num(b.r * 2e6, 3)) + " мкм") + row2("Өнцгөөр", (b.ang < 0.001 ? "≈ 0" : fmt.num(b.ang, 3)) + "″") + row2("Дифракцийн хязгаар", fmt.num(airyA / 2, 2) + "″") + row2("Төвийн хаалт", fmt.num(sys.rs / RM * 100, 2) + " %") + "</table><small>Энэ толиор авсан галактикийн зураг:</small>"); }
  loadImg(S, "img_m51", (image) => { const cv = document.createElement("canvas"); cv.width = IW; cv.height = IH; const cx = cv.getContext("2d"); cx.drawImage(image, 0, 190, 760, 570, 0, 0, IW, IH); const d = cx.getImageData(0, 0, IW, IH).data; for (let i = 0; i < IW * IH; i++) { src[0][i] = d[i * 4]; src[1][i] = d[i * 4 + 1]; src[2][i] = d[i * 4 + 2]; } srcImg = true; if (sys) drawEye(); });
  function home(sec = 0) { viewF = false; const top = (sys.cass ? sys.sec.z : sys.zd) - OFF + 0.6; S.frame({ center: [dirT.x * top * 0.42, PV.y + dirT.y * top * 0.42 - 0.5, 0], w: Math.max(5.2, top * 1.15 + 2.2), h: top * 0.95 + 2.9, dir: [0.1, 0.08, 1] }, sec); }
  function focView(sec = 1.2) { viewF = true; const p = tgF.pos; S.view({ pos: [p.x, p.y + 0.1, p.z + 1.3], target: [p.x, p.y, p.z] }, sec, true); }
  const dzOf = (hh) => (trace(hh * 0.995).zc - sys.z0) * (isC() ? -1000 : 1000);   // гэрлийн явах чиглэлийн дагуу, мм (− = наана)
  S.clock.text = () => "h = " + (hRay() * 100).toFixed(0) + " см туяаны фокус: " + dzOf(hRay()).toFixed(2) + " мм<small>тэнхлэгийн ойрын туяаны фокусаас (− = наана)</small>";
  pickInfo(S, (q, html) => { S.card(html); X.step(0); });
  return {
    goal: "1 м-ийн <b>толин дуран (рефлектор)</b>-гийн үндсэн толины <b>хэлбэрийг бөмбөлгөөс параболоид хүртэл</b> өөрчилж, толины өөр өөр бүсэд туссан туяа хаана фокуслагдахыг хэмжинэ. <b>Бөмбөлөг гажиг h²-аар өсдөг</b>-ийг графикаар баталж, Ньютон ба Кассегрений схемийн гэрлийн замыг харьцуулна.",
    kit: ["Фермэн хоолойтой 1 м-ийн толин дуран, альт-азимутын сэрээн суурь", "Үндсэн толь: коник тогтмол K = 0 … −1.3, гэрлийн хүч f/2.5 – f/8", "Ньютоны диагональ толь / Кассегрений гүдгэр хоёрдогч толь (m = 4)", "Бүсийн туяа мөрдөгч, фокусын хавтгайн камер"],
    theory: "Толь гэрлийг <b>ойлтоор</b> цуглуулна: тусах өнцөг = ойх өнцөг, долгионы уртаас хамаарахгүй → <b>өнгөний гажиггүй</b>.<br><b>Бөмбөлөг толь</b> (үйлдвэрлэхэд хялбар): захын туяа тэнхлэгийн ойрын туяанаас наана фокуслагдана. Уртааш гажиг <b>Δz ≈ −(1 + K)·h²/(8f)</b>, h — туяаны өндөр, f — фокусын зай.<br><b>Параболоид</b> (K = −1): тэнхлэгтэй параллель бүх туяа яг нэг цэгт цугларна.<br><b>Ньютон</b>: 45°-ын хавтгай толь фокусыг хажуу тийш гаргана, F = f₁. <b>Кассегрен</b>: гүдгэр гиперболоид толь фокусыг ар тал руу гаргаж F = m·f₁ болгоно; үндсэн толины гажгийг мөн m² дахин өсгөнө.<br>Дифракцийн хязгаар 1.22λ/D = 0.14″ (D = 1 м, λ = 550 нм).",
    safety: "Зөвхөн тэнхлэг дээрх одны гажгийг (бөмбөлөг гажиг) тооцсон; талбайн захын кома, астигматизмыг оруулаагүй. Галактикийн зургийг гажгийн хамгийн бага толбоны хэмжээгээр бүдгэрүүлсэн (агаар мандлын нөлөөгүй). Кассегрений хоёрдогч толь параболоид үндсэн толинд тооцож хийгдсэн. Туяаны өнгө нь бүсийг заана (улаан — зах, ногоон — төв), гэрлийн өнгө биш.",
    steps: ["Дурангийн эргэн тойронд нисэж, эд анги дээр дарж унш; туяа толиноос фокус хүртэл хэрхэн явахыг ажигла.", "Толийг бөмбөлөг (K = 0) хэвээр үлдээж, туяаны өндөр h-ийг 20-иос 100 % хүртэл өөрчлөн «Туяа хэмжих» товчоор 5-аас доошгүй цэг бүртгэ.", "График (Δz – h²) шулуун гарч байгааг шалга; налуу нь −1/(8f).", "K-г −1 болгож (параболоид) дахин хэмж: бүх бүсийн фокус давхцана. Галактикийн зураг хэрхэн өөрчлөгдөв?", "Гэрлийн хүч, схемийг (Ньютон / Кассегрен) сольж толбоны хэмжээг харьцуул."],
    params: [
      { k: "des", n: "Оптик схем", opts: [["newt", "Ньютон"], ["cass", "Кассегрен (m = 4)"]], v: "newt" },
      { k: "K", n: "Толины хэлбэр K", u: "", min: -1.3, max: 0, step: 0.05, v: 0 },
      { k: "fn", n: "Үндсэн толины гэрлийн хүч", opts: [[4, "f/4"], [2.5, "f/2.5"], [6, "f/6"], [8, "f/8"]], v: 4 },
      { k: "h", n: "Туяаны өндөр h", u: "% R", min: 20, max: 100, step: 5, v: 100 },
    ],
    actions: [{ k: "rec", n: "Туяа хэмжих", pri: true, icon: "plus" }, { k: "view", n: "Фокус руу ойртох / буцах", icon: "eye" }],
    chart: { x: "h², см²", y: "Фокусын шилжилт Δz, мм", type: "scatter", fit: true, series: [{ n: "Бөмбөлөг (K = 0)", c: "#e11d48" }, { n: "Бусад K", c: "#2563eb" }] },
    cols: ["Схем", "K", "f/D (систем)", "h, см", "Δz, мм", "Хөндлөн алдаа, мкм", "−(1+K)h²/8f·m², мм"],
    reset() { nrow = 0; done.clear(); build(); drawRays(); drawEye(); home(0); },
    onParam(k) { if (k === "des" || k === "fn") { build(); X.clearRows(); X.plotClear(); nrow = 0; done.clear(); if (viewF) focView(0); else home(0.6); X.step(4); } else if (k === "K") { setSys(); mirror(); } drawRays(); if (k !== "h") drawEye(); },
    onAction(k) {
      if (k === "view") { if (viewF) home(1.2); else focView(); return; }
      const hh = hRay(), id = [X.p.des, K(), X.p.fn, X.p.h].join("/"); if (done.has(id)) { X.note("Энэ өндрийг хэмжсэн — h-ийг өөрчил."); return; } done.add(id);
      const t = trace(hh * 0.995), dz = dzOf(hh), mm = isC() ? MC * MC : 1; X.row([isC() ? "Кассегрен" : "Ньютон", K().toFixed(2), +(sys.F / (2 * RM)).toFixed(1), +(hh * 100).toFixed(0), +dz.toFixed(3), +(Math.abs(oAt(t.r, sys.z0)) * 1e6).toFixed(1), +(-(1 + K()) * hh * hh / (8 * sys.f1) * mm * 1000).toFixed(3)]); X.plot(Math.abs(K()) < 0.01 ? 0 : 1, +(hh * hh * 1e4).toFixed(0), +dz.toFixed(3)); nrow++; X.step(1); if (nrow >= 3) X.step(2); if (Math.abs(K() + 1) < 0.01) X.step(3);
      if (nrow >= 5) X.result("Фокусын шилжилт <b>h²-тай шууд пропорциональ</b>: бөмбөлөг толинд (K = 0) зах хүртэлх туяа тэнхлэгийн ойрын туяанаас h²/(8f) = " + fmt.num(RM * RM / (8 * sys.f1) * 1000, 3) + " мм наана фокуслагдана. Шулууны налуу −(1 + K)/(8f) тул <b>K = −1 (параболоид)</b> үед тэг болж, бүх бүс нэг цэгт цугларна — галактикийн зураг дифракцийн хязгаар хүртэл хурцална. Гэрлийн хүч их (f/2.5) байх тусам гажиг огцом өсдөг тул хурдан толийг заавал параболоид болгож өнгөлдөг. Толь өнгөний гажиггүй, том хэмжээтэй хийж болдог тул 1 м-ээс том бүх дуран рефлектор байдаг.");
    },
    read() { const b = blur(); return [["Үндсэн толины фокус f₁", fmt.num(sys.f1, 3), "м"], ["Системийн фокус F", fmt.num(sys.F, 3), "м"], ["Туяаны Δz", dzOf(hRay()).toFixed(3), "мм"], ["Гажгийн толбо (хамгийн бага)", b.r < 5e-9 ? "≈ 0" : fmt.num(b.r * 2e6, 3), "мкм"], ["Өнцгийн бүдгэрэл", b.ang < 0.001 ? "≈ 0" : fmt.num(b.ang, 3), "″"], ["Дифракцийн хязгаар", "0.14", "″"]]; },
    snap: () => ({ viewF }),
  };
} };

/* ======================= m04 — Радио дуран (чиглэлийн диаграмм ба интерферометр) =======================
   Бүрэн эргэдэг 100 м-ийн параболын антенн (Эффельсберг / Грин Бэнк ангилал), f/D = 0.3, анхдагч фокус. Жигд гэрэлтүүлэгтэй дугуй нүхний диаграмм:
   P(θ) = [2J₁(x)/x]², x = πD·sinθ/λ, хагас чадлын өргөн FWHM = 1.03·λ/D. Хоёр антенны интерферометр: хээний үе λ/B. Гадаргуугийн алдааны алдагдал (Рузе): η = exp[−(4πσ/λ)²], σ = 0.5 мм.
   Эх үүсвэрийн өнцгийн хэмжээ: Кассиопея A ≈ 5′, Хавчны мананцар ≈ 6′ × 4′, Хун A-гийн хоёр дэлбээний зай ≈ 2′ (ойролцоо утга). */
function buildRT(S, tag) {
  const T = S.T, h = S.hw, g = new T.Group(), az = new T.Group(), el = new T.Group(), con = h.paint("#c9c3b4", 0.9), wh = h.M.white, YV = new T.Vector3(0, 1, 0), I = (m, n, d) => (tag ? info(m, n, d) : m);
  const tr = (a, b, w, bays) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), m = h.truss(len, w, wh, bays); m.position.set(a[0], a[1], a[2]); m.quaternion.setFromUnitVectors(YV, d.normalize()); return m; };
  I(put(g, h.cyl(35, 0.5, con, { seg: 64 })), "Суурь ба дугуй зам", "64 м голчтой төмөр зам. Антенны 3 000 гаруй тонн хөдлөх хэсэг дөрвөн тэргэнцэр дээр энэ замаар эргэж азимутыг өөрчилнө."); put(g, torus(S, 32, 0.45, h.M.steel), 0, 0.7, 0, Math.PI / 2); put(g, h.cyl(3.2, 5, con, { seg: 24 }), 0, 0.5, 0);
  az.position.y = 1.1; g.add(az); const frame = new T.Group(); az.add(frame);
  for (const sx of [1, -1]) for (const sz of [1, -1]) put(frame, h.box(6, 2.4, 4, h.M.steel), sx * 22.6, 0, sz * 22.6, 0, sx * sz * Math.PI / 4, 0);
  for (const s of [1, -1]) { frame.add(tr([22.6, 3.6, s * 22.6], [-22.6, 3.6, s * 22.6], 3, 9)); frame.add(tr([s * 22.6, 3.6, -22.6], [s * 22.6, 3.6, 22.6], 3, 9)); frame.add(tr([s * 22.6, 4, 21], [s * 25, 49, 1.5], 2.6, 10)); frame.add(tr([s * 22.6, 4, -21], [s * 25, 49, -1.5], 2.6, 10)); put(frame, h.box(5, 4.4, 6, h.M.steel), s * 25, 47.4, 0); }
  frame.add(tr([-22.6, 3.6, -22.6], [22.6, 3.6, 22.6], 2.2, 10)); put(frame, h.box(9, 5, 7, h.paint("#e5e7eb", 0.6)), 0, 5, -12);
  I(frame, "Азимутын тавцан ба A хэлбэрийн цамхаг", "Хоёр цамхгийн орой дахь холхивч дээр өндрийн тэнхлэг тулна. Бүтэц нь антенныг аль ч зүгт, тэнгэрийн хаяанаас зенит хүртэл чиглүүлэх боломж олгоно (альт-азимутын суурь).");
  el.position.set(0, 49.6, 0); az.add(el);
  const dish = I(put(el, h.dish(50, 20.83, wh), 0, 4, 0), "Үндсэн толь (параболоид)", "100 м голчтой, 7 850 м² талбайтай. 2 000 гаруй хөнгөн цагаан хавтангаас бүрдэнэ; гадаргуугийн нарийвчлал ~0.5 мм. Радио долгион гэрлээс хэдэн зуун мянга дахин урт тул гөлгөр байх шаардлага оптик толиноос хавьгүй бага — харин ижил нягтралд хүрэхийн тулд хэмжээ нь асар том байх ёстой.");
  put(el, h.cyl(9, 13, h.M.alu, { r2: 41, open: true, seg: 40 }), 0, -3, 0); put(el, torus(S, 30, 0.7, h.M.alu), 0, 9.5, 0, Math.PI / 2); put(el, torus(S, 44, 0.6, h.M.alu), 0, 18.5, 0, Math.PI / 2);
  const ew = new T.Group(); ew.rotation.y = Math.PI / 2; el.add(ew); const tw = new T.Mesh(new T.TorusGeometry(27, 1.1, 8, 36, Math.PI), h.M.steel); tw.rotation.z = Math.PI; ew.add(tw); I(tw, "Өндрийн араа", "Хагас дугуй араагаар антенныг өндрөөр хазайлгана. Чиглүүлэлтийн нарийвчлал хэдхэн нуман секунд.");
  put(el, h.cyl(1.5, 48, h.M.steel), 24, 0, 0, 0, 0, Math.PI / 2); for (const sx of [1, -1]) put(el, h.box(8, 7, 7, h.M.dark), sx * 13, -16, -3);
  const quad = new T.Group(); el.add(quad); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8; quad.add(strut(S, [Math.cos(a) * 39, 4 + 20.83 * 0.608, Math.sin(a) * 39], [Math.cos(a) * 3.2, 35.5, Math.sin(a) * 3.2], 0.6, wh)); }
  put(quad, h.box(7, 5.5, 7, wh), 0, 34.6, 0); put(quad, h.cyl(2.3, 2.6, h.M.alu, { r2: 0.9, seg: 24 }), 0, 32, 0); put(quad, h.cyl(1.2, 1.2, h.M.gold, { seg: 20 }), 0, 33.4, 0);
  I(quad, "Анхдагч фокусын бүхээг ба хүлээн авагч", "Параболоид бүх туяаг фокуст (толины оройгоос 30 м) цуглуулна. Эвэр хэлбэрт антенн долгионыг барьж, 15–20 K хүртэл хөргөсөн өсгөгч рүү дамжуулна. Сансрын радио дохио маш сул: бүх радио дурангийн түүхэндээ цуглуулсан энерги цасан ширхэг унахад ялгарах энергиэс бага.");
  return { g, az, el };
}
MODES.m04 = { title: "Радио дуран", scene: { unit: 1, hardware: true, sky: { mw: 0.3 }, fly: { max: 150 }, far: 22000, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, CC = 299792458, FP = 30, AMIN = D2R / 60;
  groundSky(S, { R: 7000, g1: "#a8915f", g2: "#7c6f4a", top: "#1f4f9a", hor: "#c9d6e6" }); hwSun(S);
  const SRC = { q3c: { n: "3C 273 (квазар, цэгэн эх үүсвэр)", s: 0, az: -150, el: 50, fld: 0 }, casa: { n: "Кассиопея A (хэт шинэ одны үлдэгдэл)", s: 4, az: -105, el: 62, fld: 6.5, img: "img_casa" }, crab: { n: "Хавчны мананцар (Телец A)", s: 5, az: -175, el: 42, fld: 7.5, img: "img_crab" }, cyga: { n: "Хун A (радио галактик)", s: 2, az: -70, el: 68, fld: 5 } };
  const BAND = { 21: "21 см (1.42 ГГц, устөрөгч)", 6: "6 см (5 ГГц)", 2: "2 см (15 ГГц)", 0.7: "7 мм (43 ГГц)" };
  const ant = buildRT(S, true); R.add(ant.g); const ant2 = buildRT(S, false); R.add(ant2.g); ant2.g.visible = false;
  put(R, h.box(30, 6, 14, h.paint("#d8d2c4", 0.8)), 70, 0, 48); put(R, h.box(10, 3.5, 8, h.paint("#c4beb0", 0.8)), 92, 0, 60); put(R, h.cyl(1.2, 14, h.M.steel, { seg: 12 }), 60, 0, 60); put(R, h.dish(2.2, 0.6, h.M.white), 60, 14, 60, 0.9, 0, 0);
  const track = flag(put(R, h.box(1, 0.5, 7, h.paint("#4b4f58", 0.9)), 0, 0, 0)); const man = human(S); man.position.set(40, 0.5, 20); R.add(man);
  const mp = new T.Vector3(), dirV = new T.Vector3(), va = new T.Vector3(), vb = new T.Vector3(), p2 = new T.Vector3();
  S.mark(() => mp.set(40, 3.2, 20), "Хүн — 1.8 м", { color: "#fde68a" }); const mB = S.mark(() => vb.copy(p2).multiplyScalar(0.5).setY(4), "", { color: "#bae6fd" }), mT = S.mark(() => va.copy(dirV).multiplyScalar(260 * scl()).add(vb.set(0, 50 * scl(), 0)), "", { color: "#fef08a" });
  const tg2 = S.target({ k: "a2", n: "Хоёр дахь антенн", pos: [0, 40, 0], r: 60 }); S.target({ k: "a1", n: "Антенн", pos: [0, 45, 0], r: 60 }); S.target({ k: "foc", n: "Фокусын бүхээг", pos: [0, 80, 0], r: 8 }); const tgF = S.targets[S.targets.length - 1];
  const rays = rayPool(S, ant.el, 40, 0.22, false), ec = eyeCard(S, 224, 168), IW = 224, IH = 168, src = [0, 1, 2].map(() => new Float32Array(IW * IH)), wrk = [0, 1, 2].map(() => new Float32Array(IW * IH)), tmp = new Float32Array(IW * IH), im = ec.cx.createImageData(IW, IH), imgs = {};
  let az = 0, elv = 1, scan = null, nrow = 0, srcKey = "", offAz = 0; const done = new Set();
  const so = () => SRC[X.p.src] || SRC.q3c, Dm = () => +X.p.D || 100, scl = () => Dm() / 100, lam = () => (+X.p.lam || 21) / 100, Bm = () => +X.p.B || 0, beam = () => 1.03 * lam() / Dm() / AMIN, fr = () => (Bm() ? lam() / Bm() / AMIN : 0);
  const eta = () => Math.exp(-Math.pow(4 * Math.PI * 0.0005 / lam(), 2));
  function aim() { for (const a of [ant, ant2]) { a.az.rotation.y = az + offAz; a.el.rotation.x = -(Math.PI / 2 - elv); } dirV.set(-Math.cos(elv) * Math.sin(az), Math.sin(elv), -Math.cos(elv) * Math.cos(az)); ant.el.updateWorldMatrix(true, false); tgF.pos.copy(R.worldToLocal(ant.el.localToWorld(va.set(0, 34, 0)))); }
  function layout() { const B = Bm(); ant.g.scale.setScalar(scl()); ant2.g.scale.setScalar(scl()); ant2.g.visible = B > 0; track.visible = B > 0; p2.set(-B * 0.92, 0, -B * 0.39); ant2.g.position.copy(p2); tg2.pos.set(p2.x, 40, p2.z); if (B > 0) { track.position.set(p2.x / 2, 0, p2.z / 2); track.scale.set(B, 1, 1); track.rotation.y = Math.atan2(-p2.z, p2.x) + Math.PI; } mB.set(B > 0 ? "Суурь шугам B = " + B + " м" : ""); }
  function drawRays() { rays.clear(); const pr = { z: 0, c: 1 / (2 * FP), K: -1 }; for (const ph of [0, Math.PI / 2]) for (const u of [-0.92, -0.62, -0.32, 0.32, 0.62, 0.92]) { const t = oHit({ z: 80, y: u * 50, dz: -1, dy: 0 }, pr), cx = Math.cos(ph), sx = Math.sin(ph); va.set(u * 50 * cx, 4 + 95, u * 50 * sx); vb.set(t.y * cx, 4 + t.z, t.y * sx); rays.seg(va, vb, "#38bdf8"); const r = oRefl({ z: 80, y: u * 50, dz: -1, dy: 0 }, t), zc = oCross(r); va.set(0, 4 + zc, 0); rays.seg(vb, va, "#f59e0b"); } rays.done(); }
  // эх үүсвэрийн зураг: бодит зураг (эсвэл загвар)-ийг одоогийн нягтрал хүртэл бүдгэрүүлнэ
  function setSrc() { const s = so(); srcKey = X.p.src; for (let c = 0; c < 3; c++) src[c].fill(0);
    const blob = (x0, y0, sg, a, col) => { for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) { const v = a * Math.exp(-((x - x0) ** 2 + (y - y0) ** 2) / (2 * sg * sg)); if (v > 0.5) { const i = y * IW + x; src[0][i] += v * col[0]; src[1][i] += v * col[1]; src[2][i] += v * col[2]; } } };
    if (s.img) { const put2 = (image) => { const cv = document.createElement("canvas"); cv.width = IW; cv.height = IH; const cx = cv.getContext("2d"), a = image.width / image.height, sw = a > IW / IH ? image.height * IW / IH : image.width, sh = a > IW / IH ? image.height : image.width * IH / IW; cx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, 0, 0, IW, IH); const d = cx.getImageData(0, 0, IW, IH).data; for (let i = 0; i < IW * IH; i++) { src[0][i] = d[i * 4]; src[1][i] = d[i * 4 + 1]; src[2][i] = d[i * 4 + 2]; } };
      if (imgs[s.img]) put2(imgs[s.img]); else { blob(IW / 2, IH / 2, 30, 160, [1, 0.8, 0.5]); loadImg(S, s.img, (image) => { imgs[s.img] = image; if (srcKey === X.p.src && so().img === s.img) { put2(image); drawEye(); } }); } }
    else if (X.p.src === "cyga") { const k = IW / s.fld; blob(IW / 2 - k, IH / 2 + 4, 5, 255, [1, 0.75, 0.4]); blob(IW / 2 + k, IH / 2 - 4, 5, 255, [1, 0.75, 0.4]); blob(IW / 2 - k * 0.6, IH / 2 + 2, 12, 60, [1, 0.5, 0.25]); blob(IW / 2 + k * 0.6, IH / 2 - 2, 12, 60, [1, 0.5, 0.25]); blob(IW / 2, IH / 2, 1.5, 200, [1, 1, 1]); }
    else blob(IW / 2, IH / 2, 0.8, 2600, [1, 1, 1]); }
  function drawEye() { if (srcKey !== X.p.src) setSrc(); const s = so(), res = Bm() ? fr() : beam(), fld = s.fld || Math.max(6 * res, 0.05), sig = Math.min(res / 2.355 / (fld / IW), 45); let pk = 1;
    for (let c = 0; c < 3; c++) { wrk[c].set(src[c]); gblur(wrk[c], IW, IH, Math.max(sig, 0.5), tmp); for (let i = 0; i < IW * IH; i++) if (wrk[c][i] > pk) pk = wrk[c][i]; } const d = im.data, kk = s.img ? Math.min(2.2, 235 / pk) : 255 / pk;
    for (let i = 0; i < IW * IH; i++) { d[i * 4] = Math.min(255, wrk[0][i] * kk); d[i * 4 + 1] = Math.min(255, wrk[1][i] * kk); d[i * 4 + 2] = Math.min(255, wrk[2][i] * kk); d[i * 4 + 3] = 255; } ec.cx.putImageData(im, 0, 0);
    const bp = clamp(res / (fld / IW) / 2, 1.5, 70); ec.cx.strokeStyle = "#f8fafc"; ec.cx.lineWidth = 1; ec.cx.beginPath(); ec.cx.arc(IW - 14 - Math.min(bp, 40), IH - 14 - Math.min(bp, 40), bp, 0, TAU); ec.cx.stroke(); ec.cx.fillStyle = "#e2e8f0"; ec.cx.font = "11px sans-serif"; ec.cx.fillText("талбай " + fmt.num(fld, 2) + "′ · ○ = нягтрал", 6, 14);
    ec.show("<h5>" + esc(s.n.split(" (")[0]) + "</h5><table>" + row2("Долгионы урт λ", fmt.num(lam() * 100, 2) + " см") + row2("Антенны диаграмм λ/D", fmt.num(beam(), 3) + "′") + (Bm() ? row2("Хээний үе λ/B", fmt.num(fr() * 60, 3) + "″") : "") + row2("Гадаргуугийн үр ашиг", (eta() * 100).toFixed(0) + " %") + "</table><small>" + (Bm() ? "Интерферометрийн нягтралаар (λ/B) сэргээсэн радио зураг:" : "Нэг антенны нягтралаар (λ/D) зурсан радио зураг:") + "</small>"); mT.set(s.n.split(" (")[0] + " →"); }
  function power(th) { const s = so(), b = beam(), w = Math.hypot(b, s.s), k = b / w, x = Math.PI * Dm() * Math.sin(th * AMIN) / lam() * k; let P = airy(x) * k; if (Bm()) { const V = Math.exp(-Math.pow(Math.PI * s.s * AMIN * Bm() / lam(), 2) / (4 * Math.LN2)); P *= (1 + V * Math.cos(TAU * Bm() * th * AMIN / lam())) / 2; } return P; }
  function home(sec = 0) { const k = scl(); S.frame({ center: [0, 50 * k, 0], w: 215 * k, h: 135 * k, dir: [0.85, 0.14, 0.5] }, sec); }
  S.clock.text = () => (scan ? "Сканнердаж байна: " + (scan.th >= 0 ? "+" : "") + scan.th.toFixed(2) + "′<small>эх үүсвэрийн төвөөс</small>" : "Антенн эх үүсвэр рүү чиглэсэн<small>" + (Bm() ? "интерферометр, B = " + Bm() + " м" : "дан антенн") + "</small>");
  pickInfo(S, (q, html) => { S.card(html); X.step(0); });
  return {
    goal: "<b>100 м-ийн радио дуран</b>-гийн тэнгэрийг «харах» өнцөг — <b>чиглэлийн диаграммыг</b> эх үүсвэрийг хөндлөн сканнердаж хэмжинэ. Өргөн нь <b>λ/D</b>-ээр тодорхойлогдохыг шалгаж, хоёр антенныг <b>интерферометр</b> болгон холбоход нягтрал суурь шугамын урт B-ээр (λ/B) тодорхойлогдохыг батална.",
    kit: ["Бүрэн эргэдэг параболын антенн D = 25–100 м (f/D = 0.3), анхдагч фокусын хөргөсөн хүлээн авагч", "Хоёр дахь антенн төмөр зам дээр: суурь шугам 200 м – 3 км", "Хүлээн авагчид: 21 см, 6 см, 2 см, 7 мм", "Эх үүсвэрүүд: квазар 3C 273, Кассиопея A, Хавчны мананцар, Хун A"],
    theory: "Долгионы дифракц аливаа дурангийн нягтралыг хязгаарлана: <b>θ ≈ 1.03·λ/D</b> (хагас чадлын өргөн, рад). Радио долгион гэрлээс 10⁵–10⁶ дахин урт тул 100 м-ийн антенн 21 см-т ердөө ~7′ нягтралтай — хүний нүднээс муу!<br>Дугуй нүхний диаграмм: P(θ) = [2J₁(x)/x]², x = πD·sinθ/λ; анхны хажуугийн дэлбээ 1.7 %.<br><b>Интерферометр</b>: B зайд орших хоёр антенны дохиог нийлүүлэхэд замын зөрүү B·sinθ-ээс хамаарч чадал хэлбэлзэнэ. <b>Хээний үе Δθ = λ/B</b> — B км, мянган км болоход нягтрал оптик дурангаас давна (VLBI).<br>Өргөн эх үүсвэр (хэмжээ ≳ λ/B) хээг бүдгэрүүлнэ — үүгээр эх үүсвэрийн хэмжээг хэмждэг.<br>Гадаргуугийн алдаа σ-ийн нөлөө: η = exp[−(4πσ/λ)²].",
    safety: "Сканнердах үеийн антенны эргэлтийг 60 дахин томруулж үзүүлсэн (бодит зөрүү нуман минут). Толийг жигд гэрэлтүүлсэн гэж үзсэн (бодит эвэр антенн захыг сулруулж диаграммыг ~15 % өргөсгөнө). Эх үүсвэрийг Гауссын тархалттай гэж загварчилсан; хэмжээ, тэнгэр дэх байрлал нь ойролцоо/нөхцөлт. Радио «зураг» нь оптик/рентген зургийг тухайн нягтралд бүдгэрүүлсэн дүрслэл; хоёр антенн бодитоор зураг сэргээхэд Дэлхийн эргэлтийг ашиглан олон цаг ажигладаг.",
    steps: ["Антенны эргэн тойронд нисэж хэмжээг хүнтэй харьцуул; эд анги дээр дарж унш; туяа фокуст хэрхэн цугларахыг хар.", "3C 273 квазарыг сонгоод «Сканнердах» товчийг дар: график дээр чиглэлийн диаграмм зурагдаж, өргөн (FWHM) хэмжигдэнэ.", "Долгионы урт, антенны голчийг өөрчлөн давтаж FWHM = 1.03·λ/D болохыг шалга.", "Суурь шугам B-г 200 м, 600 м, 3 км болгож сканнерд: хээний үе λ/B-тэй тэнцэх үү?", "Кассиопея A, Хун A-г сонгож радио зураг нягтралаас хэрхэн хамаарахыг, өргөн эх үүсвэрт хээ яагаад бүдгэрэхийг ажигла."],
    params: [
      { k: "src", n: "Эх үүсвэр", opts: Object.keys(SRC).map((k) => [k, SRC[k].n]), v: "q3c" },
      { k: "lam", n: "Долгионы урт", opts: [21, 6, 2, 0.7].map((k) => [k, BAND[k]]), v: 21 },
      { k: "D", n: "Антенны голч D", u: "м", min: 25, max: 100, step: 5, v: 100 },
      { k: "B", n: "Интерферометрийн суурь шугам", opts: [[0, "Дан антенн"], [200, "B = 200 м"], [600, "B = 600 м"], [3000, "B = 3 км"]], v: 0 },
    ],
    actions: [{ k: "scan", n: "Сканнердах", pri: true, icon: "play" }, { k: "home", n: "Ерөнхий харагдац", icon: "eye" }],
    chart: { x: "Өнцгийн зөрүү, ′", y: "Харьцангуй чадал", type: "line", series: [{ n: "Хүлээн авсан чадал", c: "#2563eb" }] },
    cols: ["Эх үүсвэр", "λ, см", "D, м", "B, м", "FWHM, ′", "1.03·λ/D, ′", "Хээний үе, ″", "λ/B, ″"],
    reset() { nrow = 0; done.clear(); scan = null; offAz = 0; az = so().az * D2R; elv = so().el * D2R; layout(); aim(); drawRays(); drawEye(); home(0); },
    onParam(k) { if (scan) { scan = null; offAz = 0; X.note("Тохиргоо өөрчлөгдсөн тул сканнер цуцлагдлаа."); } if (k === "D" || k === "B") { layout(); if (k === "B") { const B = Bm(); if (B) S.frame({ center: [-B * 0.36, 30, -B * 0.16], w: Math.max(260, B * 1.5), h: Math.max(160, B * 0.6), dir: [0.45, 0.4, 0.8] }, 1); else home(1); } } drawEye(); },
    onAction(k) {
      if (k === "home") return home(1); if (scan) return;
      if (Math.abs(az - so().az * D2R) > 0.02 || Math.abs(elv - so().el * D2R) > 0.02) { X.note("Антенн чиглэж дуустал хүлээнэ үү."); return; }
      const b = beam(), Wd = Bm() ? Math.min(1.3 * b, 6 * fr()) : 2.6 * b; scan = { t: 0, i: 0, n: 241, W: Wd, th: -Wd, P: [], src: X.p.src, cfg: [X.p.src, X.p.lam, Dm(), Bm()].join("/") }; X.plotClear(); X.step(1);
    },
    tick(dt) {
      const a2 = so().az * D2R, e2 = so().el * D2R; if (az !== a2 || elv !== e2) { let da = a2 - az; da -= TAU * Math.round(da / TAU); az = Math.abs(da) < 0.001 ? a2 : az + clamp(da, -dt * 1.2, dt * 1.2); elv = Math.abs(e2 - elv) < 0.001 ? e2 : elv + clamp(e2 - elv, -dt * 0.7, dt * 0.7); aim(); }
      if (!scan) return; scan.t += dt; const upto = Math.min(scan.n, Math.floor(scan.t / 6 * scan.n) + 1);
      while (scan.i < upto) { const th = -scan.W + 2 * scan.W * scan.i / (scan.n - 1), P = Math.max(0, power(th) + 0.006 * SP.gauss(S.rnd)); scan.P.push(P); scan.th = th; if (scan.i % 2 === 0 || Bm()) X.plot(0, +th.toFixed(4), +P.toFixed(4)); scan.i++; }
      offAz = clamp(scan.th * AMIN * 60, -0.5, 0.5) * (Bm() ? 4 : 1); aim();
      if (scan.i >= scan.n) { const P = scan.P, n = scan.n, st = 2 * scan.W / (n - 1), s = SRC[scan.src]; let fw = 0, per = 0;
        if (!Bm()) { let pk = 0, ip = 0; for (let i = 0; i < n; i++) if (P[i] > pk) { pk = P[i]; ip = i; } let l = ip, r = ip; while (l > 0 && P[l] > pk / 2) l--; while (r < n - 1 && P[r] > pk / 2) r++; const xl = l + (pk / 2 - P[l]) / Math.max(1e-9, P[l + 1] - P[l]), xr = r - (pk / 2 - P[r]) / Math.max(1e-9, P[r - 1] - P[r]); fw = (xr - xl) * st; }
        else { const sm = P.map((v, i) => (P[Math.max(0, i - 1)] + v + P[Math.min(n - 1, i + 1)]) / 3), pkx = []; let mx = Math.max(...sm); for (let i = 2; i < n - 2; i++) if (sm[i] > sm[i - 1] && sm[i] >= sm[i + 1] && sm[i] > sm[i - 2] && sm[i] >= sm[i + 2] && sm[i] > mx * 0.3) { const a = sm[i - 1], b0 = sm[i], c = sm[i + 1], dx = (a - c) / (2 * (a - 2 * b0 + c) || 1); if (!pkx.length || i + dx - pkx[pkx.length - 1] > 3) pkx.push(i + dx); } if (pkx.length > 1) per = (pkx[pkx.length - 1] - pkx[0]) / (pkx.length - 1) * st; }
        const cfg = scan.cfg; scan = null; offAz = 0; aim();
        if (done.has(cfg)) { X.note("Энэ тохиргоо хүснэгтэд бий."); return; } done.add(cfg);
        X.row([s.n.split(" (")[0], +(lam() * 100).toFixed(1), Dm(), Bm() || "—", fw ? +fw.toPrecision(3) : "—", +beam().toPrecision(3), per ? +(per * 60).toPrecision(3) : Bm() ? "хээ алга" : "—", Bm() ? +(fr() * 60).toPrecision(3) : "—"]); nrow++; X.step(2); if (Bm()) X.step(3);
        if (nrow >= 4) X.result("Сканнерын муруйн өргөн <b>FWHM ≈ 1.03·λ/D</b>-тэй тохирно: долгион урт байх тусам, антенн жижиг байх тусам диаграмм өргөн. 100 м-ийн антенн 21 см-т ~7.4′, 7 мм-т ~15″ нягтралтай — оптик дурангаас хэдэн зуу дахин бүдүүн. Интерферометрт чадал <b>λ/B</b> үетэй хээ үүсгэнэ: B = 3 км, λ = 21 см бол 14″, дэлхийн хэмжээний суурь шугамаар (VLBI, B ≈ 10 000 км) нуман секундийн мянганы нэг хүртэл нягтрал гарч, хар нүхний сүүдрийг зурагласан. Өргөн эх үүсвэрт (Кассиопея A) урт суурь шугамын хээ арилна — эх үүсвэр «задарсан» гэсэн үг."); }
    },
    read() { const G = eta() * 0.6 * Math.pow(Math.PI * Dm() / lam(), 2); return [["Давтамж ν", fmt.num(CC / lam() / 1e9, 3), "ГГц"], ["Цуглуулах талбай", fmt.num(Math.PI * Dm() * Dm() / 4, 4), "м²"], ["Антенны өсгөлт", (10 * Math.log10(G)).toFixed(1), "дБ"], ["λ/D", fmt.num(lam() / Dm() / AMIN, 3), "′"], ["Гадаргуугийн үр ашиг", (eta() * 100).toFixed(0), "%"], ["Сканнерын зөрүү", scan ? scan.th.toFixed(2) : "0.00", "′"]]; },
    busy: () => !!scan,
  };
} };

/* ======================= m05 — Инфра улаан дуран (SOFIA: онгоцон дээрх дуран, агаар мандлын усны уур) =======================
   SOFIA (NASA/DLR, 2010–2022): Boeing 747SP, үндсэн толь 2.7 м (ашигтай голч 2.5 м), f/19.6 Несмитийн фокус, ажиглалтын өндөр 11.6–13.7 км,
   өндрийн өнцөг 20°–60°; энэ өндөрт агаар мандлын усны уурын 99 %-иас дээш нь доор үлдэнэ (NASA SOFIA Science Center).
   Загвар (ойролцоо): баганын усны уур PWV(h) = 20 мм · exp(−h / 1.8 км); даралт P = P₀·exp(−h / 7.6 км); зурвасын нэвтрүүлэлт T = exp(−k(λ)·(PWV / sin ε)^0.6).
   k(λ)-г газрын цонхнууд (J, H, K, L, M, N, Q) нээлттэй, 25 мкм-ээс цааш Мауна Кеад ч хаалттай, 12–14 км-т ≥ 70–90 % байхаар тохируулсан бүдүүвч муруй (ATRAN-ийн тооцооны ерөнхий хэлбэр). */
const IRK = [[1, 0.02], [1.25, 0.02], [1.38, 3], [1.5, 0.05], [1.65, 0.02], [1.9, 3], [2.2, 0.017], [2.7, 8], [3.5, 0.05], [4.3, 6], [4.8, 0.12], [6.3, 9], [8, 0.5], [10, 0.06], [13, 0.25], [15, 5], [20, 0.7], [28, 3], [40, 6], [63, 4], [100, 5], [158, 3.2], [200, 4], [300, 3]];
const irK = (um) => { if (um <= IRK[0][0]) return IRK[0][1]; for (let i = 1; i < IRK.length; i++) if (um <= IRK[i][0]) { const a = IRK[i - 1], b = IRK[i], u = Math.log(um / a[0]) / Math.log(b[0] / a[0]), s = u * u * (3 - 2 * u); return Math.exp(lerp(Math.log(a[1]), Math.log(b[1]), s)); } return IRK[IRK.length - 1][1]; };
const pwvAt = (hkm) => 20 * Math.exp(-hkm / 1.8), irT = (um, hkm, el) => Math.exp(-irK(um) * Math.pow(pwvAt(hkm) / Math.sin(el), 0.6));
function slab(S, pts, th, mat) { const T = S.T, sh = new T.Shape(); pts.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath(); const m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }), mat.clone()); m.material.side = T.DoubleSide; return m; }
MODES.m05 = { title: "Инфра улаан дуран", scene: { unit: 1, hardware: true, sky: { mw: 0.9, gain: 1.3 }, fly: { max: 80 }, far: 420000, env: 0.45, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, ZT = -11, F1 = 3.45, MS = 15.3, ZTT = 0.9, LN = 5.6;   // дурангийн төв z; үндсэн толины фокус; хоёрдогч өсгөлт; гуравдагч толь оройгоос; Несмитийн гар
  const env = nightSite(S, { R: 150000, k: 0.03, fog: 90000, top: "#070d26", hor: "#2c3a66", fogCol: "#1c2440", g1: "#3d4438", g2: "#2a3a44", light: 0.6, opacity: 0.6, sun: 0.75, y: -12500 }); fillLight(S, 0.55, [10, 6, -8]); fillLight(S, 0.25, [-6, 4, 10]);
  const GL = SP.GLSL, cu = { uA: { value: 0.75 } }, clouds = flag(new T.Mesh(new T.CircleGeometry(140000, 64), new T.ShaderMaterial({ uniforms: cu, defines: { OCT: S.lo ? 3 : 4 }, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: "varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uA; varying vec3 vW;\n" + GL.NOISE + "void main(){ vec2 p = vW.xy; float n = fbm(vec3(p * 0.00012, 2.0)) * 0.65 + fbm(vec3(p * 0.0009, 7.0)) * 0.35; float a = smoothstep(0.46, 0.7, n) * (1.0 - smoothstep(0.55, 1.0, length(p) / 140000.0)); gl_FragColor = vec4(vec3(0.34, 0.38, 0.5) * (0.6 + 0.6 * n), a * uA);" + GL.END + "}" }))); clouds.rotation.x = -Math.PI / 2; clouds.renderOrder = -390; R.add(clouds);
  const wh = h.M.white, dk = h.M.dark, blue = h.paint("#1d4f91", 0.45), RX = Math.PI / 2, pl = new T.Group(); R.add(pl);
  // их бие (хамар +Z, зүүн тал +X)
  const fus = new T.Group(); pl.add(fus); const nose = h.lathe([[3.25, 0], [3.25, 12], [3.1, 15], [2.6, 18], [1.6, 20.2], [0.5, 21.3], [0, 21.5]], wh); nose.rotation.x = RX; nose.position.z = -1; fus.add(nose);
  const hump = h.ball(1, wh); hump.scale.set(2.3, 1.7, 7.5); hump.position.set(0, 2.3, 15.5); fus.add(hump); put(fus, h.box(2.1, 0.07, 0.7, dk), 0, 3.0, 21.45, 0.42, 0, 0);
  put(fus, arc(S, 3.25, 7, wh, 150 * D2R, 290 * D2R), 0, 0, -8, RX, 0, 0); put(fus, arc(S, 3.25, 6, wh, 168 * D2R, 290 * D2R), 0, 0, -14, RX, 0, 0);
  const aft = h.lathe([[3.25, 0], [3.05, 4], [2.3, 9], [1.1, 13], [0.3, 14.6], [0, 14.7]], wh); aft.rotation.x = -RX; aft.position.z = -14; fus.add(aft);
  for (const z of [-8, -14]) put(fus, h.cyl(3.2, 0.14, h.paint("#9aa3ad", 0.6), { seg: 40 }), 0, 0, z, RX, 0, 0); put(fus, h.box(5.7, 0.14, 26.5, h.paint("#566070", 0.8)), 0, -1.5, 5.3);
  put(fus, torus(S, 3.27, 0.06, blue), 0, 0, -8, 0, 0, 0); put(fus, torus(S, 3.27, 0.06, blue), 0, 0, -14, 0, 0, 0); for (const sx of [1, -1]) put(fus, h.box(0.05, 0.42, 18, dk), sx * 3.2, 0.5, 9.5); put(fus, h.box(0.06, 0.7, 30, blue), -3.19, -0.6, 4);
  info(fus, "Boeing 747SP их бие", "Богиносгосон 747: алсын зайд, 13.7 км хүртэл өндөрт нисэх чадвартай. Арын хэсэгт 4 × 6 м-ийн нээлхий гаргаж, даралтат хаалтаар (бүхээгээс тусгаарласан) дурангийн тасалгаа хийсэн. Энд дотор талыг харуулахаар их биеийн хажууг зүсэв.");
  const wingP = [[3, 9], [29.8, -12], [29.8, -15.5], [3, -3]], tailP = [[1.2, -21], [11, -26.5], [11, -28.6], [1.2, -26]];
  for (const sx of [1, -1]) { put(pl, slab(S, wingP.map((p) => [p[0] * sx, p[1]]), 0.55, wh), 0, -1.0, 0, RX, 0, 0); put(pl, slab(S, tailP.map((p) => [p[0] * sx, p[1]]), 0.3, wh), 0, 1.3, 0, RX, 0, 0);
    const nl = flag(new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshBasicMaterial({ color: sx > 0 ? 0xff3030 : 0x30ff60 }))); nl.position.set(sx * 29.8, -1.2, -13.5); pl.add(nl);
    for (const x of [11.5, 20.5]) { const zl = 9 - (x - 3) * 21 / 26.8, e = new T.Group(); e.position.set(sx * x, -3.0, zl + 0.3); pl.add(e); put(e, h.cyl(1.25, 4.6, wh, { r2: 1.12, seg: 28 }), 0, 0, 0, RX, 0, 0); put(e, torus(S, 1.14, 0.1, h.M.alu), 0, 0, 4.6); put(e, h.cyl(1.05, 0.1, dk, { seg: 24 }), 0, 0, 4.3, RX, 0, 0); put(e, h.cone(0.85, 1.7, h.M.steel), 0, 0, 0, -RX, 0, 0); put(e, h.box(0.3, 1.5, 3.4, wh), 0, 0.9, -1.2); } }
  put(pl, slab(S, [[-17, 2.5], [-26.5, 2.5], [-28.6, 13.5], [-25.6, 13.5]], 0.4, wh), 0.2, 0, 0, 0, -RX, 0); put(pl, slab(S, [[-22, 6], [-26.6, 6], [-28.2, 12.5], [-25.4, 12.5]], 0.44, blue), 0.22, 0, 0, 0, -RX, 0);
  // дуран: өндрийн тэнхлэг = их биеийн тэнхлэг (Z); OTA-гийн оптик тэнхлэг = локал Y
  const telG = new T.Group(); telG.position.set(0, 0.2, ZT); pl.add(telG); const cs = cass(F1, MS, LN - ZTT), yl = (z) => z - ZTT, mirM = h.M.mirror;
  const pp = []; for (let i = 0; i <= 14; i++) { const r = 1.35 * i / 14; pp.push([r, yl(sag(cs.pri, r))]); } pp.push([1.35, yl(-0.18)], [0, yl(-0.18)]); const pm = h.lathe(pp, mirM); telG.add(pm);
  info(pm, "Үндсэн толь", "2.7 м голчтой, Зеродур шилэн керамик; жинг багасгахын тулд ар талыг нь зөгийн үүр шиг ухсан (≈ 880 кг). Нислэгийн үед −35 °C орчим хүйтэн агаарт ил байдаг нь толины өөрийн дулааны цацрагийг багасгана.");
  put(telG, h.cyl(1.5, 0.35, h.paint("#27364a", 0.5), { seg: 36 }), 0, yl(-0.55), 0); put(telG, torus(S, 1.45, 0.07, h.M.steel), 0, yl(0.05), 0, RX);
  const tri = new T.Group(); telG.add(tri); for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5; tri.add(strut(S, [Math.cos(a) * 1.42, yl(0.05), Math.sin(a) * 1.42], [Math.cos(a) * 0.25, yl(cs.sec.z) + 0.1, Math.sin(a) * 0.25], 0.04, dk)); }
  const sp2 = []; for (let i = 0; i <= 8; i++) { const r = 0.2 * i / 8; sp2.push([r, yl(cs.sec.z + sag(cs.sec, r))]); } sp2.push([0.2, yl(cs.sec.z) + 0.08], [0, yl(cs.sec.z) + 0.08]); tri.add(h.lathe(sp2, mirM)); put(tri, h.cyl(0.26, 0.22, dk, { seg: 20 }), 0, yl(cs.sec.z) + 0.08, 0);
  info(tri, "Хоёрдогч толь ба гурван хөлт тулгуур", "0.35 м-ийн гүдгэр толь. Секундэд хэдэн удаа бага зэрэг хазайж («чоппинг») тэнгэрийн дэвсгэр цацрагийг эх үүсвэрээс ялгаж хасдаг — хэт улаан одон орны гол арга.");
  const ter = put(telG, h.cyl(0.32, 0.03, mirM, { seg: 28 }), 0, 0, 0, Math.PI / 4, 0, 0); ter.scale.x = 1; put(telG, h.cyl(0.06, ZTT - 0.1, dk, { seg: 12 }), 0, yl(0.02), -0.12);
  info(ter, "Гуравдагч толь (хавтгай, 45°)", "Цацрагийг өндрийн тэнхлэгийн дагуу урагш, даралтат хаалтыг нэвтлэн бүхээг рүү гаргана (Несмитийн фокус). Дуран хэрхэн хазайсан ч фокус нэг байрандаа үлдэнэ.");
  const nt = put(telG, arc(S, 0.5, 2.6, h.paint("#27364a", 0.5), 210 * D2R, 280 * D2R), 0, 0, 0.5, RX, 0, 0); const bear = put(telG, h.ball(0.85, h.M.steel), 0, 0, 3.0); bear.scale.z = 0.5;
  info(nt, "Несмитийн хоолой ба бөмбөлөг холхивч", "17 тонн дуран 1.2 м-ийн нэг бөмбөлөг холхивч дээр, нимгэн тосон хальсан дээр хөвнө. Гироскоп, идэвхтэй чичиргээ дарагчид онгоцны сэгсрэлтийн үед дуранг 1″ хүртэл нарийвчлалтай тогтворжуулна.");
  const ins = new T.Group(); telG.add(ins); put(ins, h.cyl(1.3, 0.25, h.paint("#27364a", 0.5), { seg: 36 }), 0, 0, 3.9, RX, 0, 0); put(ins, arc(S, 0.45, 1.3, h.M.steel, 210 * D2R, 280 * D2R), 0, 0, 4.15, RX, 0, 0); put(ins, h.cyl(0.55, 1.1, h.M.gold, { seg: 28 }), 0, 0.25, LN - 0.45); put(ins, h.box(0.9, 0.5, 0.9, h.M.alu), 0, -0.35, LN - 0.45); put(ins, h.cyl(0.12, 0.6, h.M.steel), 0.4, 1.3, LN - 0.2);
  info(ins, "Шинжлэх ухааны багаж (криостат)", "Камер, спектрометрийн мэдрэгчийг шингэн гелиэр 4 K хүртэл хөргөнө — эс бөгөөс мэдрэгч өөрийн дулааныг «харна». Онгоц газардах бүрт багажийг сольж, засаж болдог нь сансрын дурангаас давуу тал.");
  const man = human(S, h.paint("#2f5d90", 0.6)); man.position.set(-1.6, -1.43, -4.2); man.rotation.y = 2.2; pl.add(man); put(pl, h.box(1.6, 1.3, 0.7, h.paint("#3b4252", 0.6)), -1.7, -1.43, -2.6); put(pl, h.box(1.4, 0.5, 0.05, dk), -1.7, -0.05, -2.45, -0.2, 0, 0);
  const rays = rayPool(S, telG, 60, 0.028), ec = eyeCard(S, 224, 150), va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), nT = new T.Vector3(0, -1, -1).normalize(), P0 = new T.Vector3(0, 0, 0);
  const BD = [[2.2, "K — 2.2 мкм (ойрын хэт улаан)", "#60a5fa"], [10, "N — 10 мкм (дундын хэт улаан)", "#34d399"], [20, "Q — 20 мкм", "#facc15"], [6.3, "6.3 мкм (усны зурвас)", "#a78bfa"], [63, "63 мкм ([O I] шугам, алсын хэт улаан)", "#fb923c"], [158, "158 мкм ([C II] шугам)", "#f87171"]];
  let climb = null, nrow = 0, lastKm = -1; const done = new Set();
  const hk = () => +X.p.h || 0, el = () => (+X.p.el || 40) * D2R, bd = () => BD.find((b) => b[0] === +X.p.band) || BD[0], bi = () => BD.indexOf(bd());
  S.target({ k: "tel", n: "Дурангийн тасалгаа", pos: [1.5, 1, ZT], r: 4 }); S.target({ k: "ins", n: "Багаж (Несмитийн фокус)", pos: [0, 0.2, ZT + LN], r: 2.5 }); S.target({ k: "pl", n: "Онгоц бүтнээр", pos: [0, 0, 0], r: 30 });
  function fold(v) { const d = vc.copy(v).sub(P0).dot(nT); return v.addScaledVector(nT, -2 * d); }
  function drawRays() { rays.clear(); const p3 = (z, y, ph, o) => o.set(y * Math.cos(ph), yl(z), y * Math.sin(ph));
    for (const ph of [0, Math.PI / 2]) for (const u of [-0.92, -0.55, 0.55, 0.92]) { const y = u * 1.3; let r = { z: 9, y, dz: -1, dy: 0 }; const a = oHit(r, cs.pri); r = oRefl(r, a); const b = oHit(r, cs.sec); r = oRefl(r, b); const zc = oCross(r);
      p3(7.5, y, ph, va); p3(a.z, a.y, ph, vb); rays.seg(va, vb, "#ff9d6b"); p3(b.z, b.y, ph, va); rays.seg(vb, va, "#ff9d6b"); p3(zc, 0, ph, vb); const d = vc.copy(vb).sub(va), t = (0 - va.dot(nT)) / d.dot(nT), H = d.multiplyScalar(t).add(va); rays.seg(va, vb.copy(H), "#ff9d6b", 0.02); p3(zc, 0, ph, va); fold(va); rays.seg(vb, va, "#ffc24a", 0.02); } rays.done(); }
  function setEl() { telG.rotation.z = el() - Math.PI / 2; }
  function setAlt() { const hm = hk() * 1000; env.ground.position.y = -hm - 0.05; clouds.position.y = 3000 - hm; env.dome.material.opacity = 0.14 + 0.6 * Math.exp(-hk() / 7); cu.uA.value = hk() < 3 ? 0.5 : 0.8; }
  function drawEye() { const cx = ec.cx, Wc = ec.w, Hc = ec.h, x0 = 26, x1 = Wc - 6, y0 = 10, y1 = Hc - 22, lx = (um) => x0 + (x1 - x0) * Math.log(um) / Math.log(300), b = bd();
    cx.fillStyle = "#050914"; cx.fillRect(0, 0, Wc, Hc); cx.strokeStyle = "#334155"; cx.lineWidth = 1; cx.strokeRect(x0, y0, x1 - x0, y1 - y0); cx.fillStyle = "#94a3b8"; cx.font = "10px sans-serif"; for (const um of [1, 3, 10, 30, 100, 300]) { cx.fillText(um, lx(um) - (um > 50 ? 12 : 3), Hc - 10); cx.beginPath(); cx.moveTo(lx(um), y1); cx.lineTo(lx(um), y1 + 3); cx.stroke(); } cx.fillText("мкм", x1 - 22, Hc - 1); cx.fillText("1", 14, y0 + 8); cx.fillText("0", 14, y1);
    cx.beginPath(); cx.moveTo(x0, y1); for (let i = 0; i <= 190; i++) { const um = Math.pow(300, i / 190); cx.lineTo(lx(um), y1 - (y1 - y0) * irT(um, hk(), el())); } cx.lineTo(x1, y1); cx.closePath(); cx.fillStyle = "rgba(251,146,60,.55)"; cx.fill(); cx.strokeStyle = "#fdba74"; cx.stroke();
    cx.strokeStyle = b[2]; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(lx(b[0]), y0); cx.lineTo(lx(b[0]), y1); cx.stroke();
    const Tn = irT(b[0], hk(), el()); ec.show("<h5>Өндөр " + hk().toFixed(1) + " км</h5><table>" + row2("Усны уур (PWV)", fmt.num(pwvAt(hk()), 2) + " мм") + row2("Доор үлдсэн усны уур", (100 - 100 * Math.exp(-hk() / 1.8)).toFixed(hk() > 8 ? 2 : 1) + " %") + row2("Даралт", (100 * Math.exp(-hk() / 7.6)).toFixed(0) + " %") + row2("Нэвтрүүлэлт " + fmt.num(b[0], 3) + " мкм", (Tn * 100).toFixed(Tn < 0.1 ? 2 : 1) + " %") + "</table><small>Агаар мандлын нэвтрүүлэлтийн спектр (1–300 мкм):</small>"); }
  function rec(auto) { const b = bd(), Tn = irT(b[0], hk(), el()), id = [hk().toFixed(1), X.p.el, b[0]].join("/"); X.plot(bi(), +hk().toFixed(2), +(Tn * 100).toFixed(2)); if (done.has(id)) { if (!auto) X.note("Энэ өндөр, зурвасыг бүртгэсэн."); return; } done.add(id);
    X.row([+hk().toFixed(1), +(100 * Math.exp(-hk() / 7.6)).toFixed(0), +pwvAt(hk()).toPrecision(3), Math.round(X.p.el), b[0], +(Tn * 100).toFixed(Tn < 0.1 ? 3 : 1)]); nrow++; X.step(2);
    if (nrow >= 6) X.result("Далайн түвшинд 20 мм орчим байдаг усны уурын багана өндөрт <b>экспоненциалаар</b> (1.8 км тутамд e дахин) буурдаг. Ойрын хэт улаан цонхнууд (K, N) газраас ч нээлттэй, 20 мкм-ийн цонх зөвхөн өндөр уулнаас нээгдэнэ. Харин <b>25 мкм-ээс урт алсын хэт улаан</b> долгионд Мауна Кеагийн оргилд (4.2 км) ч тэнгэр тас харанхуй; 12–14 км-т усны уурын 99.9 %-ийг доор үлдээхэд л нэвтрүүлэлт 70–90 % болно. Иймээс алсын хэт улаан ажиглалтыг онгоц (SOFIA), бөмбөлөг, эсвэл сансрын дурангаар (Гершель, Спитцер, JWST) хийдэг. Дуранг тэнгэрийн хаяа руу хазайлгахад агаарын зузаан 1/sin ε дахин өсөж нэвтрүүлэлт буурна."); }
  S.clock.text = () => (climb ? "Авирч байна: " : "Нислэгийн өндөр: ") + hk().toFixed(1) + " км<small>шөнийн нислэг · усны уур " + fmt.num(pwvAt(hk()), 2) + " мм</small>";
  let cardT = 0; pickInfo(S, (q, html) => { S.card(html); X.step(0); cardT = 7; });
  return {
    goal: "Онгоцонд суурилуулсан <b>2.7 м-ийн хэт улаан дуран SOFIA</b>-гийн гэрлийн замыг судалж, нислэгийн өндрийг өөрчлөн <b>агаар мандлын нэвтрүүлэлтийг</b> хэт улаан зурвас бүрд хэмжинэ. Усны уур хэт улаан туяаг хэрхэн шингээдгийг, алсын хэт улаан ажиглалтад яагаад 12–14 км өндөр (эсвэл сансар) шаардлагатайг тодорхойлно.",
    kit: ["Boeing 747SP онгоц, арын тасалгаанд 2.7 м-ийн Кассегрен–Несмитийн дуран (f/19.6)", "Өндөр: 0 – 13.7 км, дурангийн өндрийн өнцөг 20°–60°", "Зурвасууд: 2.2, 6.3, 10, 20, 63, 158 мкм; 4 K хүртэл хөргөсөн мэдрэгч", "Усны уур, даралт хэмжигч; нэвтрүүлэлтийн спектрийн дэлгэц"],
    theory: "Хэт улаан туяа (0.8–350 мкм) хүйтэн биет — тоосон үүл, төрж буй од, гаригуудын цацраг. Гэвч агаар мандлын <b>усны уур</b> (мөн CO₂) ихэнхийг нь шингээнэ; газраас цөөн «цонх» л нээлттэй: J, H, K (1–2.4 мкм), L, M (3.5–5), N (8–13), Q (~20 мкм).<br>Усны уурын багана өндөрт буурна: <b>PWV(h) ≈ PWV₀·e<sup>−h/H</sup></b>, H ≈ 1.8 км (агаарын даралтын H ≈ 7.6 км-ээс хамаагүй бага — уур доод давхаргад хөлдөж унадаг).<br>Нэвтрүүлэлт: <b>T = e<sup>−τ</sup></b>, τ нь усны уурын хэмжээ ба агаарын зузаан 1/sin ε-ээс хамаарна.<br>Хэт улаан дуран өөрөө ч цацарна (Вины хууль: 250 K биеийн цацрагийн оргил ≈ 12 мкм), тиймээс толийг хүйтэн байлгаж, мэдрэгчийг 4 K хүртэл хөргөнө.",
    safety: "Нэвтрүүлэлтийн муруй нь бүдүүвч загвар (зурвасын дундаж; нарийн шугамуудыг гөлгөршүүлсэн), тоонууд ойролцоо. CO₂, озоны шингээлтийг (4.3, 15 мкм) усны ууртай хамт бууруулсан нь хялбарчлал. Усны уурын хэмжээ цаг агаар, улирал, өргөргөөс их хамаарна. Онгоцны их биеийн хажууг дотор талыг харуулахаар зүссэн; SOFIA 2022 онд ажиллагаагаа дуусгасан.",
    steps: ["Онгоцны арын тасалгаа руу нисэж дуранг ойроос үз; эд анги дээр дарж унш; туяа гурван толиор дамжин бүхээг дэх багажид хүрэхийг ажигла.", "Зурвасаа сонгоод өндрийг 0 км болгож «Бүртгэх» дар; дараа нь 4 км (Мауна Кеа), 8, 12, 13.7 км-т давт.", "Эсвэл «Авирч хэмжих» товчоор онгоцыг 13.7 км хүртэл авируулж муруйг автоматаар зур.", "Алсын хэт улаан (63, 158 мкм) зурвасыг сонгож давт: аль өндрөөс тэнгэр «нээгдэж» байна вэ?", "Дурангийн өндрийн өнцгийг 20° болгож нэвтрүүлэлт хэрхэн буурахыг шалга."],
    params: [
      { k: "band", n: "Ажиглах зурвас", opts: BD.map((b) => [b[0], b[1]]), v: 2.2 },
      { k: "h", n: "Нислэгийн өндөр", u: "км", min: 0, max: 13.7, step: 0.1, v: 12.5 },
      { k: "el", n: "Дурангийн өндрийн өнцөг ε", u: "°", min: 20, max: 60, step: 1, v: 40 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "climb", n: "Авирч хэмжих", icon: "play" }],
    chart: { x: "Өндөр h, км", y: "Нэвтрүүлэлт, %", type: "scatter", yr: [0, 100], series: BD.map((b) => ({ n: fmt.num(b[0], 3) + " мкм", c: b[2] })) },
    cols: ["h, км", "Даралт, %", "PWV, мм", "ε, °", "λ, мкм", "Нэвтрүүлэлт, %"],
    reset() { nrow = 0; done.clear(); climb = null; lastKm = -1; setEl(); setAlt(); drawRays(); drawEye(); S.frame({ center: [2.5, 0.6, -8.5], w: 27, h: 15, dir: [0.78, 0.3, -0.42] }, 0); },
    onParam(k) { if (k === "el") { setEl(); X.step(4); } if (k === "h") { setAlt(); if (climb && Math.abs(hk() - climb.h) > 0.06) climb = null; } if (k === "band" && +X.p.band > 25) X.step(3); drawEye(); },
    onAction(k) { if (k === "rec") { rec(false); X.step(1); return; } if (climb) return; if (hk() > 13.6) { X.setParam("h", 0); setAlt(); } climb = { h: hk() }; lastKm = -1; rec(true); },
    tick(dt) { if (cardT > 0 && (cardT -= dt) <= 0) drawEye(); if (!climb) return; climb.h = Math.min(13.7, climb.h + dt * 1.1); X.setParam("h", +climb.h.toFixed(1)); setAlt(); const km = Math.floor(climb.h / 0.5); if (km !== lastKm) { lastKm = km; if (km % 4 === 0) rec(true); else X.plot(bi(), +hk().toFixed(2), +(irT(bd()[0], hk(), el()) * 100).toFixed(2)); drawEye(); } if (climb.h >= 13.7) { climb = null; rec(true); drawEye(); } },
    read() { const b = bd(), Tn = irT(b[0], hk(), el()); return [["Өндөр", hk().toFixed(1), "км"], ["Агаарын даралт", (100 * Math.exp(-hk() / 7.6)).toFixed(0), "%"], ["Усны уурын багана", fmt.num(pwvAt(hk()), 3), "мм"], ["Агаарын зузаан 1/sin ε", (1 / Math.sin(el())).toFixed(2), ""], ["Нэвтрүүлэлт", (Tn * 100).toFixed(Tn < 0.1 ? 2 : 1), "%"], ["Дифракцийн хязгаар", fmt.num(1.22 * b[0] * 1e-6 / 2.5 / ASEC, 3), "″"]]; },
    busy: () => !!climb,
  };
} };

/* ======================= m06 — Хэт ягаан дуран (тойрог замын UV дуран, фотон тоолох мэдрэгч) =======================
   Загвар нь GALEX (NASA, 2003–2013) хиймэл дагуулын бүдүүвч: 50 см-ийн Ричи–Кретьен дуран, дихрой толиор хоёр зурваст хуваана —
   FUV λ = 152.8 нм (өргөн 26.9 нм, оргил ашигтай талбай 36.8 см²), NUV λ = 227.1 нм (61.6 нм, 61.7 см²) — Morrissey et al. 2007, ApJS 173, 682.
   Толины бүрээсийн ойлт (ойролцоо, ердийн муруйнаас): Al+MgF₂ 0.80 / 0.85; исэлдсэн Al 0.20 / 0.85; мөнгө 0.05 / 0.25; алт 0.15 / 0.30 (FUV / NUV).
   Агаар мандал: O₂ (< 200 нм), озон (200–300 нм) → газарт 0; 40 км-ийн бөмбөлөгт FUV 0, NUV ≈ 0.3 (ойролцоо). Одны цацрагийг хар биеийнх гэж үзэв. */
const UVB = [{ k: "FUV", lam: 152.8e-9, dl: 26.9e-9, A: 36.8e-4, c: "#c084fc" }, { k: "NUV", lam: 227.1e-9, dl: 61.6e-9, A: 61.7e-4, c: "#67e8f9" }];
const UVC = { almg: ["Al + MgF₂ (хэт ягааны стандарт)", 0.80, 0.85], al: ["Нүцгэн хөнгөн цагаан (исэлдсэн)", 0.20, 0.85], ag: ["Мөнгө (харагдах гэрлийн шилдэг)", 0.05, 0.25], au: ["Алт (хэт улааны шилдэг)", 0.15, 0.30] };
const UVL = { orb: ["Тойрог зам, 700 км", 1, 1], bal: ["Стратосферын бөмбөлөг, 40 км", 0, 0.3], gnd: ["Уулын ажиглалтын төв, 4 км", 0, 0] };
MODES.m06 = { title: "Хэт ягаан дуран", scene: { unit: 1, hardware: true, sky: { mw: 0.7 }, fly: { max: 8 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, TH0 = 0.4 * Math.PI, THL = 1.2 * Math.PI, RP = 0.25, OFF = 0.55;
  S.planet("earth", { r: 6371, pos: [0, -6371 - 700, 0], nav: false, label: false, pole: [0.3, 0.4, 1] }); hwSun(S); fillLight(S, 0.5, [3, 4, 10]);
  const SK = ["spica", "regulus", "sirius", "vega", "procyon", "acen", "arcturus"], stars = SK.map((k) => SP.STARS.find((s) => s.k === k)).filter(Boolean);
  const sc = new T.Group(); sc.rotation.z = -0.5; R.add(sc); const cs = cass(1.0, 3, 0.36), yl = (z) => z + OFF, dk = h.M.dark, mirM = h.M.mirror;
  // дурангийн хоолой (зүсэлт +Z тал руу)
  const tube = info(put(sc, arc(S, 0.36, 1.55, h.M.silver, TH0, THL), 0, yl(-0.05), 0), "Дурангийн хоолой, гэрлийн хаалт", "Нар, Дэлхийгээс ойсон гэрлийг оруулахгүй. Гадна талыг олон давхар дулаан тусгаарлагчаар ороосон. Дотор талыг харуулахаар хажууг нь зүсэв."); put(sc, arc(S, 0.355, 1.55, dk, TH0, THL), 0, yl(-0.05), 0).userData.noPick = true;
  for (const z of [0.75, 1.05, 1.35]) put(sc, ring(S, 0.27, 0.355, dk), 0, yl(z), 0); put(sc, torus(S, 0.365, 0.02, h.M.alu), 0, yl(1.5), 0, Math.PI / 2);
  const door = put(sc, h.cyl(0.37, 0.03, h.M.silver, { seg: 36 }), -0.4, yl(1.52), 0, 0, 0, 1.9); door.position.set(-0.52, yl(1.86), 0); put(sc, h.box(0.08, 0.06, 0.12, h.M.steel), -0.38, yl(1.5), 0);
  info(door, "Нээгддэг таг", "Хөөргөлтийн үед оптикийг бохирдлоос хамгаална. Хэт ягаан толинд нэг молекулын зузаан тос, усны хальс ч ойлтыг огцом бууруулдаг тул цэвэр байдал хамгаас чухал.");
  const pp = []; for (let i = 0; i <= 12; i++) { const r = 0.05 + (RP - 0.05) * i / 12; pp.push([r, yl(sag(cs.pri, r))]); } pp.push([RP, yl(-0.045)], [0.05, yl(-0.045)]); const pm = h.lathe(pp, mirM); sc.add(pm); put(sc, ring(S, 0.05, 0.355, dk), 0, yl(-0.05), 0);
  info(pm, "Үндсэн толь (50 см)", "Хайлуулсан цахиурын шил, дээр нь хөнгөн цагаан ба магнийн фторидын (MgF₂) нимгэн хамгаалалтын бүрээс. Хэт ягаан туяа ихэнх материалд шингэдэг тул линз хэрэглэх бараг боломжгүй, тольны бүрээс ч онцгой байх ёстой.");
  const sp2 = []; for (let i = 0; i <= 8; i++) { const r = 0.085 * i / 8; sp2.push([r, yl(cs.sec.z + sag(cs.sec, r))]); } sp2.push([0.085, yl(cs.sec.z) + 0.03], [0, yl(cs.sec.z) + 0.03]); const sm = h.lathe(sp2, mirM); sc.add(sm); put(sc, h.cyl(0.095, 0.1, dk, { seg: 20 }), 0, yl(cs.sec.z) + 0.03, 0);
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + Math.PI; put(sc, h.box(0.27, 0.04, 0.004, dk), Math.cos(a) * 0.22, yl(cs.sec.z) + 0.05, Math.sin(a) * 0.22, 0, -a, 0); }
  info(sm, "Хоёрдогч толь", "Гүдгэр гиперболоид. Ричи–Кретьений схемд хоёр толь хоёулаа гиперболоид тул өргөн талбайд (1.2°) дүрс хурц байна.");
  // багажийн тасалгаа: дихрой толь, хоёр мэдрэгч
  put(sc, arc(S, 0.36, 0.5, h.M.foil, TH0, THL), 0, yl(-0.55), 0); put(sc, h.cyl(0.36, 0.03, h.M.alu, { seg: 36 }), 0, yl(-0.58), 0);
  const ZD = -0.14, dich = put(sc, h.cyl(0.07, 0.006, h.M.glass, { seg: 24 }), 0, yl(ZD), 0, 0, 0, -Math.PI / 4); dich.scale.x = 1.35; info(dich, "Дихрой цацраг хуваагч", "Олон давхар нимгэн бүрээстэй ялтас: 135–175 нм-ийн FUV туяаг ойлгож, 175–280 нм-ийн NUV туяаг нэвтрүүлнэ. Ингэснээр нэг дуран хоёр зурвасаар зэрэг зураг авна.");
  const dF = put(sc, h.cyl(0.05, 0.07, h.M.gold, { seg: 20 }), 0.22, yl(ZD), 0, 0, 0, -Math.PI / 2), dN = put(sc, h.cyl(0.05, 0.07, h.M.gold, { seg: 20 }), 0, yl(-0.36) - 0.07, 0);
  info(dF, "FUV мэдрэгч (CsI фотокатод)", "Бичил сувагт ялтас (MCP): фотон бүр фотокатодоос электрон цохиж гаргаж, сувагт ~10⁷ дахин үржин анодод бүртгэгдэнэ. Фотоныг нэг нэгээр нь тоолдог тул уншилтын шуугиангүй. Харагдах гэрэлд «сохор» — зөвхөн хэт ягааныг мэдэрнэ."); info(dN, "NUV мэдрэгч (Cs₂Te фотокатод)", "FUV мэдрэгчтэй ижил бүтэцтэй, ойрын хэт ягаанд (175–280 нм) мэдрэг. Хэт тод од мэдрэгчийг гэмтээж болох тул ажиглалтын өмнө талбайг шалгадаг.");
  put(sc, h.box(0.16, 0.1, 0.12, h.M.alu), 0.2, yl(-0.5), -0.12); put(sc, h.box(0.14, 0.12, 0.12, h.M.alu), -0.2, yl(-0.5), -0.1);
  // хөлгийн их бие
  const bus = info(put(sc, h.box(0.95, 0.7, 0.95, h.M.foil), 0, yl(-1.3), 0), "Хөлгийн их бие", "Чиглэл барих урвалын дугуй, одны мөрдөгч, компьютер, батарей, холбооны төхөөрөмж. Дуранг 1″-ийн нарийвчлалтай тогтоон барина."); put(sc, h.cyl(0.3, 0.05, h.M.alu, { seg: 24 }), 0, yl(-1.35), 0);
  for (const sx of [1, -1]) { put(sc, h.cyl(0.02, 0.35, h.M.alu), sx * 0.47, yl(-0.95), 0, 0, 0, -sx * Math.PI / 2); const pn = h.panel(1.5, 0.8, { cols: 5, rows: 3 }); pn.position.set(sx * 1.57, yl(-0.95), 0); pn.rotation.x = -0.35; sc.add(pn); }
  put(sc, h.cyl(0.05, 0.2, dk, { seg: 14 }), -0.3, yl(-0.62), -0.38, -0.6, 0, 0.3); put(sc, h.cyl(0.05, 0.2, dk, { seg: 14 }), 0.3, yl(-0.62), -0.38, -0.6, 0, -0.3); put(sc, h.dish(0.16, 0.05, h.M.white), 0, yl(-1.3) - 0.12, 0.3, Math.PI, 0, 0); put(sc, h.cyl(0.008, 0.3, h.M.steel), 0.4, yl(-1.3) - 0.3, -0.4);
  for (const sx of [1, -1]) for (const sz of [1, -1]) put(sc, h.cone(0.03, 0.06, h.M.nozzle), sx * 0.44, yl(-1.3) - 0.06, sz * 0.44);
  const rays = rayPool(S, sc, 60, 0.006, false), ec = eyeCard(S, 224, 118), va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), nD = new T.Vector3(1, 1, 0).normalize(), P0 = new T.Vector3(0, yl(ZD), 0);
  let exp = null, nrow = 0, last = null, vd = false; const done = new Set();
  const st = () => stars.find((s) => s.k === X.p.star) || stars[0], coat = () => UVC[X.p.coat] || UVC.almg, loc = () => UVL[X.p.loc] || UVL.orb;
  const fluxN = (b, Tk, Rs, dly) => Math.PI * Math.pow(Rs * C.Rsun / (dly * C.LY), 2) * planck(b.lam, Tk) * b.dl * b.lam / HC * b.A;                 // фотон/с, стандарт бүрээс, агааргүй
  const rate = (i) => { const s = st(), c = coat(); return fluxN(UVB[i], s.T, s.R, s.d) * Math.pow(c[1 + i] / UVC.almg[1 + i], 2) * loc()[1 + i]; };
  const ratioT = (Tk) => planck(UVB[0].lam, Tk) * UVB[0].dl * UVB[0].lam * UVB[0].A / (planck(UVB[1].lam, Tk) * UVB[1].dl * UVB[1].lam * UVB[1].A);
  const invT = (q) => { let a = 2500, b = 80000; for (let i = 0; i < 50; i++) { const m = Math.sqrt(a * b); if (ratioT(m) < q) a = m; else b = m; } return Math.sqrt(a * b); };
  S.target({ k: "sat", n: "Хэт ягаан дуран", pos: [0.2, 0.6, 0], r: 1.6 }); S.target({ k: "det", n: "Мэдрэгчийн тасалгаа", pos: [0.2, 0.35, 0], r: 0.35 });
  function drawRays() { rays.clear(); const p3 = (z, y, o) => o.set(y, yl(z), 0), kF = rate(0) > 0.5, kN = rate(1) > 0.5, atm = loc()[2];
    for (const u of [-0.92, -0.6, 0.6, 0.92]) { const y = u * RP; let r = { z: 5, y, dz: -1, dy: 0 }; const a = oHit(r, cs.pri); r = oRefl(r, a); const b = oHit(r, cs.sec); r = oRefl(r, b); const zc = oCross(r);
      p3(2.9, y, va); p3(a.z, a.y, vb); rays.seg(va, vb, atm ? "#a78bfa" : "#4b4570"); if (!atm) continue; p3(b.z, b.y, va); rays.seg(vb, va, "#a78bfa"); p3(ZD, oAt(r, ZD), vb); rays.seg(va, vb, "#a78bfa", 0.004);
      if (kN) { p3(zc, 0, va); rays.seg(vb, va, UVB[1].c, 0.003); } if (kF) { p3(zc, 0, va); const d = vc.copy(va).sub(P0).dot(nD); va.addScaledVector(nD, -2 * d); rays.seg(vb, va, UVB[0].c, 0.003); } } rays.done(); }
  // мэдрэгчийн хоёр зураг: фотон бүр нэг цэг (тоо нь lg масштабаар)
  function drawEye(u = 1) { const cx = ec.cx, Wc = 224, Hc = 118; cx.fillStyle = "#04050b"; cx.fillRect(0, 0, Wc, Hc); const seed = SK.indexOf(st().k) * 97 + Object.keys(UVC).indexOf(X.p.coat) * 13 + Object.keys(UVL).indexOf(X.p.loc) * 5 + 3;
    for (let i = 0; i < 2; i++) { const N = (last ? last.N[i] : rate(i)), n = N < 1 ? 0 : Math.round((N < 300 ? N : 300 + 520 * Math.log10(N / 300)) * u), rn = SP.rng(seed + i * 1000), x0 = 56 + i * 112, y0 = 62; cx.fillStyle = UVB[i].c; cx.globalAlpha = 0.8;
      for (let j = 0; j < n; j++) { const g1 = SP.gauss(rn), g2 = SP.gauss(rn), sg = j % 9 === 0 ? 16 : 4.2; cx.fillRect(x0 + g1 * sg, y0 + g2 * sg, 1.3, 1.3); } cx.globalAlpha = 0.6; for (let j = 0; j < 14 * u; j++) cx.fillRect(x0 - 52 + rn() * 104, 14 + rn() * 98, 1, 1);
      cx.globalAlpha = 1; cx.strokeStyle = "#334155"; cx.strokeRect(x0 - 54, 12, 108, 102); cx.fillStyle = "#e2e8f0"; cx.font = "11px sans-serif"; cx.fillText(UVB[i].k + " " + Math.round(UVB[i].lam * 1e9) + " нм", x0 - 50, 24); if (N < 1) { cx.fillStyle = "#94a3b8"; cx.fillText("фотон ирсэнгүй", x0 - 42, 66); } }
    const s = st(); ec.show("<h5>" + esc(s.n) + "</h5><table>" + row2("Спектрийн анги", esc(s.sp)) + row2("Зай", fmt.num(s.d, 3) + " г.ж.") + row2("Цацрагийн оргил (Вин)", fmt.num(2.898e6 / s.T, 3) + " нм") + row2("FUV тоолуур", fmt.sci(rate(0), 3) + " с⁻¹") + row2("NUV тоолуур", fmt.sci(rate(1), 3) + " с⁻¹") + "</table><small>Фотон тоолох мэдрэгчийн зураг (1 с):</small>"); }
  S.clock.text = () => (exp ? "Өртөлт: " + Math.min(1, exp.t / 2.5).toFixed(2) + " с" : loc()[0]) + "<small>" + coat()[0].split(" (")[0] + " бүрээс</small>";
  pickInfo(S, (q, html) => { S.card(html); X.step(0); cardT = 7; }); let cardT = 0;
  return {
    goal: "Тойрог замын <b>50 см-ийн хэт ягаан дуран</b>-гийн гэрлийн зам, дихрой хуваагч, фотон тоолох мэдрэгчийг судална. Оддын <b>FUV ба NUV зурвасын фотоны тоог хэмжиж харьцаагаар нь температурыг тодорхойлно</b>; агаар мандал болон толины бүрээс хэт ягаан ажиглалтад хэрхэн нөлөөлөхийг шалгана.",
    kit: ["Ричи–Кретьений дуран D = 50 см, зүсэлттэй хоолой", "Дихрой цацраг хуваагч, FUV (153 нм) ба NUV (227 нм) бичил сувагт мэдрэгч", "Толины дөрвөн бүрээс: Al+MgF₂, нүцгэн Al, мөнгө, алт", "Долоон од: Спика (25 300 K) – Арктур (4 290 K)"],
    theory: "Хэт ягаан туяа (10–320 нм) халуун биетийн цацраг: Вины хуулиар <b>λ<sub>max</sub> = 2.898×10⁶ нм·K / T</b> — 10 000 K-ээс халуун одны цацрагийн оргил хэт ягаанд байна.<br>Агаар мандлын <b>озон</b> (200–300 нм) ба <b>хүчилтөрөгч</b> (< 200 нм) үүнийг бүрэн шингээдэг тул ажиглалтыг зөвхөн сансраас хийнэ.<br>Планкийн хууль: B<sub>λ</sub>(T) = 2hc²/λ⁵ · 1/(e<sup>hc/λkT</sup> − 1). Хоёр зурвасын фотоны тооны харьцаа <b>N<sub>FUV</sub>/N<sub>NUV</sub></b> зөвхөн температураас хамаарна (зай, одны хэмжээ хураагдана) → өнгөний температур.<br>Хоёр толины систем: дамжуулалт ∝ R². Фотон тоолох мэдрэгчийн алдаа √N (Пуассон).",
    safety: "Одны цацрагийг хар биеийнх гэж үзсэн: бодит оддын хэт ягаан спектр металлын шингээлтийн шугамаас болж (ялангуяа A–K ангид) үүнээс хэд дахин бага, од хоорондын тоос ч шингээнэ. Бүрээсийн ойлт, бөмбөлгийн өндрийн нэвтрүүлэлт нь ойролцоо утга. Бодит GALEX ийм тод одыг ажиглаж чаддаггүй (мэдрэгчийн хязгаар ~10⁴–10⁵ с⁻¹) — энд зарчмыг харуулах үүднээс хязгааргүй гэж авав. Дэлхийг 1:1000 масштабаар үзүүлсэн.",
    steps: ["Дурангийн зүсэлт рүү ойртож гэрлийн замыг мөрд: үндсэн толь → хоёрдогч толь → дихрой хуваагч → хоёр мэдрэгч. Эд анги дээр дарж унш.", "Одоо сонгоод «Өртөлт хийх» товчийг дар: FUV, NUV фотоны тоо, харьцаанаас тооцсон температур хүснэгтэд бичигдэнэ.", "Халуунаас хүйтэн хүртэл 4-өөс доошгүй одыг хэмжиж lg(FUV/NUV) – T графикийг гарга.", "Байршлыг бөмбөлөг, уул болгож юу болохыг хар.", "Толины бүрээсийг мөнгө, алт болгож фотоны тоо ба «хэмжсэн» температур хэрхэн гажихыг шалга."],
    params: [
      { k: "star", n: "Од", opts: stars.map((s) => [s.k, s.n + " — " + fmt.num(s.T, 3) + " K"]), v: "spica" },
      { k: "loc", n: "Дурангийн байршил", opts: Object.keys(UVL).map((k) => [k, UVL[k][0]]), v: "orb" },
      { k: "coat", n: "Толины бүрээс", opts: Object.keys(UVC).map((k) => [k, UVC[k][0]]), v: "almg" },
    ],
    actions: [{ k: "exp", n: "Өртөлт хийх (1 с)", pri: true, icon: "plus" }, { k: "view", n: "Мэдрэгч рүү ойртох / буцах", icon: "eye" }],
    chart: { x: "Одны температур (каталог), мянган K", y: "lg (N_FUV / N_NUV)", type: "scatter", series: [{ n: "Стандарт тохиргоо", c: "#7c3aed" }, { n: "Өөр бүрээс / байршил", c: "#e11d48" }] },
    cols: ["Од", "Байршил", "Бүрээс", "N FUV, с⁻¹", "N NUV, с⁻¹", "lg(FUV/NUV)", "T хэмжсэн, K", "T каталог, K"],
    reset() { nrow = 0; done.clear(); exp = null; last = null; drawRays(); drawEye(); S.frame({ center: [0.25, 0.45, 0], w: 4.6, h: 3.3, dir: [0.08, 0.12, 1] }, 0); },
    onParam(k) { exp = null; last = null; drawRays(); drawEye(); if (k === "loc") X.step(3); if (k === "coat") X.step(4); },
    onAction(k) {
      if (k === "view") { vd = !vd; if (vd) S.view({ pos: [0.32, 0.42, 1.25], target: [0.2, 0.3, 0] }, 1.2, true); else S.frame({ center: [0.25, 0.45, 0], w: 4.6, h: 3.3, dir: [0.08, 0.12, 1] }, 1.2); return; }
      if (exp) return; const N = [0, 1].map((i) => { const r = rate(i); return Math.max(0, Math.round(r + Math.sqrt(r) * SP.gauss(S.rnd))); }); exp = { t: 0, N }; last = { N }; X.step(1);
    },
    tick(dt) { if (cardT > 0 && (cardT -= dt) <= 0) drawEye(); if (!exp) return; exp.t += dt; drawEye(Math.min(1, exp.t / 2.5));
      if (exp.t >= 2.5) { const N = exp.N, s = st(); exp = null; const id = [s.k, X.p.loc, X.p.coat].join("/"); if (done.has(id)) { X.note("Энэ тохиргоо хүснэгтэд бий."); return; } done.add(id);
        const ok = N[0] > 0 && N[1] > 0, lg = ok ? Math.log10(N[0] / N[1]) : null, Tm = ok ? invT(N[0] / N[1]) : null, std = X.p.loc === "orb" && X.p.coat === "almg";
        X.row([s.n.split(" (")[0], loc()[0].split(",")[0], coat()[0].split(" (")[0], fmt.sci(N[0], 3), fmt.sci(N[1], 3), ok ? +lg.toFixed(3) : "—", ok ? Math.round(Tm / 10) * 10 : "—", s.T]); if (ok) X.plot(std ? 0 : 1, +(s.T / 1000).toFixed(2), +lg.toFixed(3)); nrow++; if (nrow >= 3) X.step(2);
        if (nrow >= 4) X.result("<b>FUV/NUV харьцаа</b> температураас огцом хамаарна: 25 300 K-ийн Спикад харьцаа ≈ 0.35, 4 300 K-ийн Арктурт ≈ 0.001 — хэдэн зуу дахин бага. Харьцаанаас сэргээсэн температур каталогийн утгатай тохирно — гэхдээ зөвхөн багажийн шалгалт тохируулга зөв үед: толийг мөнгөөр бүрвэл FUV фотон (ойлт ~5 % × 2 толь) бараг ирэхгүй, харьцаа гажиж од «хүйтэн» мэт харагдана. Газраас, тэр ч байтугай 40 км-ийн бөмбөлгөөс FUV огт харагдахгүй (O₂, озон шингээнэ) — хэт ягаан одон орон <b>зөвхөн сансраас</b> боломжтой. Халуун залуу од, цагаан одой, галактикийн од төрөх мужийг ингэж зураглана."); } },
    read() { const s = st(), r0 = rate(0), r1 = rate(1); return [["Одны температур", fmt.num(s.T, 3), "K"], ["Цацрагийн оргил", fmt.num(2.898e6 / s.T, 3), "нм"], ["FUV тоолуур", fmt.sci(r0, 3), "с⁻¹"], ["NUV тоолуур", fmt.sci(r1, 3), "с⁻¹"], ["Дамжуулалт FUV (R²·агаар)", (Math.pow(coat()[1], 2) * loc()[1] * 100).toFixed(1), "%"], ["Алдаа √N / N (NUV)", r1 > 0 ? (100 / Math.sqrt(r1)).toFixed(3) : "—", "%"]]; },
    busy: () => !!exp,
  };
} };

/* ======================= m07 — Рентген дуран (Вольтер-I гулсах тусгалын оптик, «Чандра») =======================
   Chandra X-ray Observatory (NASA, 1999): HRMA — 4 хос үүрлэсэн параболоид + гиперболоид толь, голч 1.23 / 0.99 / 0.87 / 0.65 м, тус бүр 0.84 м урт, иридийн бүрээс,
   фокусын зай 10.07 м; гулсах өнцөг ≈ 52′, 42′, 37′, 27′ (Chandra Proposers' Observatory Guide, HRMA бүлэг).
   Бүрэн гадаад ойлтын критик өнцөг: θc = √(2δ) ≈ 69.4′·√(ρ·2Z/A) / E[кэВ] (ρ г/см³) → Ir 4.92°, Au 4.55°, Ni 3.37°, шил 1.84° (1 кэВ-д).
   Ойлт: Френелийн томьёо, n = 1 − δ + iβ, β/δ = 0.1 гэж авсан (шингээлтийн ирмэгүүдийг тооцоогүй хялбарчлал). */
const XCOAT = { ir: ["Ирид (Чандра)", 4.92], au: ["Алт (XMM-Newton)", 4.55], ni: ["Никель", 3.37], gl: ["Бүрээсгүй шил", 1.84] };
function xrayR(th, E, kc) { const tc = kc * D2R / E, x = th * th - tc * tc, y = 0.1 * tc * tc, m = Math.hypot(x, y), a = Math.sqrt((m + x) / 2), b = Math.sqrt(Math.max(0, (m - x) / 2)); return ((th - a) * (th - a) + b * b) / ((th + a) * (th + a) + b * b); }
MODES.m07 = { title: "Рентген дуран", scene: { unit: 1, hardware: true, sky: { mw: 0.8 }, fly: { max: 30 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, F = 10.07, LM = 0.84, TH0 = 0.4 * Math.PI, THL = 1.2 * Math.PI, RS = [0.615, 0.495, 0.435, 0.325], AL = RS.map((r) => Math.atan(r / F) / 4), NPH = 200;
  S.planet("earth", { r: 6371, pos: [-52000, -30000, -64000], nav: false, n: "Дэлхий" }); hwSun(S); fillLight(S, 0.55, [2, 4, 10]);
  const sc = new T.Group(); sc.rotation.z = -Math.PI / 2 + 0.22; sc.position.set(-4.6, -1.2, 0); R.add(sc); const dk = h.M.dark, mirM = h.M.mirror;
  const shells = new T.Group(); sc.add(shells); RS.forEach((r, i) => { const a = AL[i], mp = arc(S, r, LM, mirM, TH0, THL, r + LM * Math.tan(a)), mh = arc(S, r - LM * Math.tan(3 * a), LM, mirM, TH0, THL, r); mp.position.y = F; mh.position.y = F - LM; shells.add(mp, mh); });
  info(shells, "Толины блок (HRMA)", "Дөрвөн хос үүрлэсэн цилиндр маягийн толь: урд нь параболоид, ард нь гиперболоид (Вольтер-I схем). Рентген фотон гадаргууг 0.5–0.9°-ын өнцгөөр «шүргэж» хоёр удаа ойгоод 10 м-ийн цаана фокуслагдана. Толийг хэдхэн атомын түвшинд (0.3 нм) өнгөлж, иридээр бүрсэн — түүхэн дэх хамгийн гөлгөр том толь.");
  put(sc, arc(S, 0.8, 2.0, h.M.foil, TH0, THL), 0, F - 1.0, 0); put(sc, torus(S, 0.8, 0.04, h.M.alu), 0, F + 1.0, 0, Math.PI / 2); put(sc, h.cyl(0.26, 0.03, dk, { seg: 28 }), 0, F + 0.95, 0); for (let i = 0; i < 3; i++) put(sc, ring(S, RS[i + 1] + LM * Math.tan(AL[i + 1]) + 0.008, RS[i] - 0.008, dk), 0, F + 0.96, 0); put(sc, ring(S, RS[0] + LM * Math.tan(AL[0]) + 0.01, 0.8, dk), 0, F + 0.96, 0);
  const door = put(sc, h.cyl(0.82, 0.04, h.M.silver, { seg: 36 }), -1.14, F + 1.75, 0, 0, 0, -1.15); info(door, "Нарны хаалт (таг)", "Тойрог замд нээгдээд байнгын сүүдрэвч болно: Нарны гэрэл толь руу шууд тусахаас хамгаална. Дуран Нарнаас 45°-аас дотогш хэзээ ч харахгүй.");
  const bus = info(put(sc, arc(S, 1.35, 1.7, h.M.foil, TH0, THL), 0, F - 1.05, 0), "Хөлгийн их бие", "Толины блокийг тойрсон цагираг хэлбэртэй: урвалын дугуй, түлшний сав, компьютер, холбооны төхөөрөмж. Чандра 16 000 – 133 000 км-ийн сунасан тойрог замаар 64 цагт нэг эргэж, цацрагийн бүсээс гадуур урт хугацаанд тасралтгүй ажиглана."); put(sc, ring(S, 0.8, 1.35, h.M.alu), 0, F - 1.05, 0); put(sc, ring(S, 0.8, 1.35, h.M.alu), 0, F + 0.65, 0);
  for (const y of [F - 1.2, F - 1.38]) put(sc, torus(S, 0.56, 0.035, h.M.gold), 0.3, y, 0, Math.PI / 2); put(sc, h.cyl(0.03, 0.3, h.M.steel), 0.86, F - 1.42, 0);
  const bench = info(put(sc, arc(S, 0.5, F - 2.3, dk, TH0, THL, 0.78), 0, 1.25, 0), "Оптик суурь (хоолой)", "Толь ба мэдрэгчийн хоорондох 10 м зайг микроны нарийвчлалтай барих нүүрстөрөгчийн нийлмэл хоолой. Гулсах тусгалд туяа маш бага өнцгөөр хазайдаг тул фокусын зай урт байх нь зайлшгүй."); put(sc, arc(S, 0.505, F - 2.3, h.M.silver, TH0, THL, 0.785), 0, 1.25, 0).userData.noPick = true;
  const isim = info(put(sc, arc(S, 0.95, 1.3, h.M.foil, TH0, THL), 0, -0.05, 0), "Багажийн модуль", "Фокусын хавтгайд хоёр камер байрлана: ACIS (рентген CCD — фотон бүрийн байрлал, энергийг хэмжинэ) ба HRC (бичил сувагт ялтас). Шилжих ширээ хэрэгтэй камерыг фокуст авчирна."); put(sc, h.cyl(0.95, 0.05, h.M.alu, { seg: 36 }), 0, -0.1, 0);
  const acis = put(sc, h.box(0.22, 0.03, 0.22, h.M.gold), 0, -0.03, 0); put(sc, h.box(0.9, 0.05, 0.5, h.M.steel), 0.2, -0.09, 0); put(sc, h.box(0.2, 0.03, 0.2, h.paint("#7c3aed", 0.4)), 0.5, -0.03, 0); put(sc, h.box(0.5, 0.4, 0.4, h.M.alu), -0.3, 0.02, -0.5);
  const wings = new T.Group(); wings.rotation.y = -1.0; sc.add(wings); for (const sx of [1, -1]) { put(wings, h.cyl(0.05, 0.9, h.M.alu), sx * 1.35, F - 0.2, 0, 0, 0, -sx * Math.PI / 2); for (let k = 0; k < 3; k++) { const pn = h.panel(2.25, 2.6, { cols: 4, rows: 5 }); pn.position.set(sx * (3.45 + k * 2.32), F - 0.2, 0); wings.add(pn); } }
  info(wings, "Нарны зайн хавтан", "Хоёр далавч нийт ~2 кВт чадал өгнө. Хавтангууд дурангийн тэнхлэгт перпендикуляр тул Нар үргэлж хажуу талаас тусна.");
  put(sc, h.cyl(0.1, 0.5, dk, { seg: 16 }), -0.95, F + 0.7, -0.6); put(sc, h.cone(0.12, 0.3, h.M.white), 1.0, F + 0.65, -0.7); put(sc, h.cone(0.12, 0.3, h.M.white), -0.6, F - 1.35, -1.0, Math.PI, 0, 0); for (const sx of [1, -1]) for (const sz of [1, -1]) put(sc, h.cone(0.06, 0.14, h.M.nozzle), sx * 1.0, F - 1.2, sz * 0.9, Math.PI, 0, 0);
  const rays = rayPool(S, sc, 140, 0.012, false), ec = eyeCard(S, 224, 164), IW = 224, IH = 164, cnt = new Float32Array(IW * IH), cdf = new Float32Array(IW * IH), im = ec.cx.createImageData(IW, IH), va = new T.Vector3(), vb = new T.Vector3();
  let cdfOK = false, shots = [], idle = false, sweep = null, nrow = 0, viewM = false, total = 0, cardT = 0; const done = new Set();
  const mkCdf = (lum) => { let s = 0; for (let i = 0; i < IW * IH; i++) { s += lum(i); cdf[i] = s; } for (let i = 0; i < IW * IH; i++) cdf[i] /= s; cdfOK = true; };
  mkCdf((i) => { const x = i % IW - IW / 2, y = ((i / IW) | 0) - IH / 2, r = Math.hypot(x, y); return Math.exp(-Math.pow((r - 48) / 9, 2)) + 0.05 * Math.exp(-r * r / 200); });
  loadImg(S, "img_casa", (image) => { const cv = document.createElement("canvas"); cv.width = IW; cv.height = IH; const cx = cv.getContext("2d"); cx.drawImage(image, 0, 0, IW, IH); const d = cx.getImageData(0, 0, IW, IH).data; mkCdf((i) => Math.pow(Math.max(0, d[i * 4 + 1] * 0.5 + d[i * 4 + 2] * 0.5 - 18) / 255, 1.6) + 1e-4); });
  const E = () => +X.p.E || 1, kc = () => (XCOAT[X.p.coat] || XCOAT.ir)[1], shs = () => (X.p.sh === "all" ? [0, 1, 2, 3] : [clamp(+X.p.sh || 0, 0, 3)]);
  const areaOf = (i) => Math.PI * (Math.pow(RS[i] + LM * Math.tan(AL[i]), 2) - RS[i] * RS[i]);
  const thr = () => { const s = shs(); let a = 0, b = 0; for (const i of s) { const A = areaOf(i); a += A * Math.pow(xrayR(AL[i], E(), kc()), 2); b += A; } return a / b; };
  // нэг фотоны зам: [эхлэл, параболоид, гиперболоид, фокус]; st = 0 фокуслагдсан, 1 параболоидод шингэсэн, 2 гиперболоидод шингэсэн
  function photon(rn) { const s = shs(); let i = s[0], q = rn(), tot = 0; for (const j of s) tot += areaOf(j); for (const j of s) { q -= areaOf(j) / tot; if (q <= 0) { i = j; break; } i = j; }
    const a = AL[i], u = rn() * 2, ph = -0.3 + rn() * (Math.PI + 0.6) + Math.PI, rho = RS[i] + u * 0.42 * Math.tan(a), y1 = F + u * 0.42, y2 = F - u * 0.42 * (Math.tan(2 * a) - Math.tan(a)) / (Math.tan(3 * a) - Math.tan(2 * a)), r2 = RS[i] - (F - y2) * Math.tan(3 * a), R1 = xrayR(a, E(), kc());
    const st = rn() > R1 ? 1 : rn() > R1 ? 2 : 0; return { c: Math.cos(ph), s: Math.sin(ph), rho, y1, y2, r2, st, t: -rn() * 1.2 }; }
  function drawPh(dt) { rays.clear(); const sp = 9;
    for (const i of shs()) for (const sg of [1, -1]) { const a = AL[i], rho = RS[i] + 0.42 * Math.tan(a), y2 = F - 0.42 * (Math.tan(2 * a) - Math.tan(a)) / (Math.tan(3 * a) - Math.tan(2 * a)), r2 = RS[i] - (F - y2) * Math.tan(3 * a); va.set(sg * rho, F + 3.2, 0); vb.set(sg * rho, F + 0.42, 0); rays.seg(va, vb, "#5b76c8", 0.004); va.set(sg * r2, y2, 0); rays.seg(vb, va, "#5b76c8", 0.004); vb.set(0, 0, 0); rays.seg(va, vb, "#5b76c8", 0.004); }
    let live = 0;
    for (let i = 0; i < shots.length; i++) { const p = shots[i]; p.t += dt; if (p.t < 0) { shots[live++] = p; continue; } const d = p.t * sp, L1 = F + 3.2 - p.y1, L2 = Math.hypot(p.rho - p.r2, p.y1 - p.y2), L3 = Math.hypot(p.r2, p.y2);
      const lim = p.st === 1 ? L1 : p.st === 2 ? L1 + L2 : L1 + L2 + L3; if (d > lim + (p.st ? 6 : 0.3)) continue; shots[live++] = p;
      if (d >= lim && p.st) { phAt(p, lim, L1, L2, L3, va); va.set(va.x * p.c, va.y, va.x * p.s); vb.copy(va); vb.y += 0.05; rays.seg(va, vb, "#ff2d2d", 0.03); continue; }
      phAt(p, Math.max(0, d - 0.55), L1, L2, L3, va); phAt(p, Math.min(d, lim), L1, L2, L3, vb); va.set(va.x * p.c, va.y, va.x * p.s); vb.set(vb.x * p.c, vb.y, vb.x * p.s); rays.seg(va, vb, "#7df9ff", 0.014); }
    shots.length = live; rays.done(); }
  function phAt(p, dd, L1, L2, L3, o) { if (dd < L1) return o.set(p.rho, F + 3.2 - dd, 0); if (dd < L1 + L2) { const k = (dd - L1) / L2; return o.set(lerp(p.rho, p.r2, k), lerp(p.y1, p.y2, k), 0); } const k = Math.min(1, (dd - L1 - L2) / L3); return o.set(p.r2 * (1 - k), p.y2 * (1 - k), 0); }
  function addImg(n, rn) { if (!cdfOK) return; for (let k = 0; k < n; k++) { const q = rn(); let lo = 0, hi = IW * IH - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < q) lo = m + 1; else hi = m; } cnt[lo]++; } total += n; }
  function drawEye() { const d = im.data; let mx = 1; for (let i = 0; i < IW * IH; i++) if (cnt[i] > mx) mx = cnt[i]; const g = 1 / Math.sqrt(Math.min(mx, 12)); for (let i = 0; i < IW * IH; i++) { const v = Math.min(1, Math.sqrt(cnt[i]) * g), on = cnt[i] > 0; d[i * 4] = on ? 70 + 185 * v : 5; d[i * 4 + 1] = on ? 50 + 205 * v * v : 7; d[i * 4 + 2] = on ? 190 + 65 * v : 16; d[i * 4 + 3] = 255; }
    ec.cx.putImageData(im, 0, 0); ec.cx.fillStyle = "#e2e8f0"; ec.cx.font = "11px sans-serif"; ec.cx.fillText("Кассиопея A · " + fmt.num(total, 4) + " фотон", 6, IH - 7);
    const s = shs(), a = AL[s[0]]; ec.show("<h5>" + E().toFixed(1) + " кэВ · " + esc((XCOAT[X.p.coat] || XCOAT.ir)[0].split(" (")[0]) + "</h5><table>" + row2("Долгионы урт", fmt.num(1.2398 / E(), 3) + " нм") + row2("Критик өнцөг θc", fmt.num(kc() / E() * 60, 3) + "′") + (s.length === 1 ? row2("Гулсах өнцөг α", fmt.num(a * R2D * 60, 3) + "′") : row2("Гулсах өнцөг α", "27′ – 52′")) + row2("Хоёр ойлтын дамжуулалт", (thr() * 100).toFixed(1) + " %") + "</table><small>Мэдрэгч дээр хуримтлагдаж буй рентген зураг:</small>"); }
  function fire() { const rn = S.rnd; let nf = 0; const batch = []; for (let k = 0; k < NPH; k++) { const p = photon(rn); if (!p.st) nf++; if (k < 46) batch.push(p); } shots = shots.concat(batch).slice(-90); addImg(nf * 12, rn); return nf; }
  function row(nf, auto) { const s = shs(), id = [E().toFixed(1), X.p.sh, X.p.coat].join("/"), si = X.p.sh === "all" ? 4 : s[0]; X.plot(si, +E().toFixed(2), +(nf / NPH * 100).toFixed(1)); if (done.has(id)) return; done.add(id);
    X.row([E().toFixed(1), X.p.sh === "all" ? "бүгд" : "№" + [1, 3, 4, 6][s[0]], s.length === 1 ? +(AL[s[0]] * R2D * 60).toFixed(1) : "27–52", (XCOAT[X.p.coat] || XCOAT.ir)[0].split(" (")[0], +(kc() / E() * 60).toFixed(1), nf + " / " + NPH, +(thr() * 100).toFixed(1)]); nrow++; X.step(1); if (nrow >= 5) X.step(2);
    if (nrow >= 6 && !auto) result(); }
  function result() { X.result("Рентген фотон толинд бараг перпендикуляр тусвал шингэнэ (ойлт ~10⁻⁶). Харин <b>критик өнцөг θc ∝ 1/E</b>-ээс бага өнцгөөр «шүргэвэл» бүрэн гадаад ойлтоор ойно: иридэд 1 кэВ-д θc ≈ 4.9°, 6 кэВ-д 49′. Иймээс <b>гадна бүрхүүл (α ≈ 52′) ~6 кэВ-ээс</b>, <b>дотор бүрхүүл (α ≈ 27′) ~10 кэВ-ээс</b> дээш энергид «сохорно» — графикийн уналтын байрлал E ≈ θc·E/α-тай тохирно. Нягт металл (Ir, Au) критик өнцгийг √ρ-аар ихэсгэдэг тул бүрээсэнд ашиглана. Толь гэрлийг багахан өнцгөөр хазайлгадаг учир фокусын зай 10 м, цуглуулах талбай жижиг (нарийн цагираг) — тиймээс олон бүрхүүлийг үүрлүүлдэг."); }
  function home(sec = 0) { viewM = false; S.frame({ center: [2.2, 0.4, 0], w: 21, h: 13, dir: [0.05, 0.1, 1] }, sec); }
  function mirView(sec = 1.2) { viewM = true; sc.updateWorldMatrix(true, false); const c = R.worldToLocal(sc.localToWorld(va.set(0, F + 0.1, 0))).clone(); S.view({ pos: [c.x + 0.5, c.y + 0.6, c.z + 4.2], target: [c.x, c.y, c.z] }, sec, true); }
  S.target({ k: "hrma", n: "Толины блок (HRMA)", pos: [5.2, 1.1, 0], r: 1.5 }); S.target({ k: "det", n: "Фокусын хавтгай (ACIS)", pos: [-4.6, -1.2, 0], r: 1.2 }); S.target({ k: "sc", n: "Чандра бүтнээр", pos: [0.6, 0.6, 0], r: 9 });
  S.clock.text = () => (sweep ? "Энергиэр сканнердаж байна: " + E().toFixed(1) + " кэВ" : "Фотоны энерги " + E().toFixed(1) + " кэВ") + "<small>критик өнцөг " + fmt.num(kc() / E() * 60, 3) + "′</small>";
  pickInfo(S, (q, html) => { S.card(html); X.step(0); cardT = 7; });
  return {
    goal: "<b>«Чандра» рентген дуран</b>-гийн үүрлэсэн толинд фотон илгээж, <b>гулсах тусгалаар</b> хэрхэн фокуслагдахыг ажиглана. Фокуст хүрсэн фотоны хувийг энерги, бүрхүүл (гулсах өнцөг), бүрээсийн материалаар хэмжиж, <b>критик өнцөг θc ∝ 1/E</b> хуулийг батална.",
    kit: ["Вольтер-I толины блок: 4 хос параболоид + гиперболоид (голч 0.65–1.23 м), фокусын зай 10.07 м", "Бүрээс: ирид, алт, никель, бүрээсгүй шил", "Рентген эх үүсвэр 0.2–12 кэВ (Кассиопея A), багц тус бүрд 200 фотон", "Фокусын хавтгайн CCD камер (ACIS), фотон тоологч"],
    theory: "Рентген туяаны хувьд бодисын хугарлын илтгэгч 1-ээс арай <b>бага</b>: n = 1 − δ, δ ~ 10⁻³–10⁻⁵ ∝ ρ/E². Тиймээс вакуумаас металл руу маш бага өнцгөөр тусахад <b>бүрэн гадаад ойлт</b> болно: <b>θ < θc = √(2δ) ∝ √ρ / E</b>.<br>Ирид: θc ≈ 4.9° / E[кэВ]. Эгц тусвал ойлт ~10⁻⁶ — ердийн толин дуран ажиллахгүй.<br><b>Вольтер-I</b> (1952): параболоид + гиперболоид гадаргууд хоёр удаа гулсан ойлгож, нэг ойлтод 2α, нийт <b>4α</b> хазайлгана: r = F·tan 4α.<br>Фотоны энерги E = hc/λ: 1 кэВ ↔ 1.24 нм. Дамжуулалт = R(α, E)² — хоёр ойлтын үржвэр.",
    safety: "Ойлтыг Френелийн томьёогоор, шингээлтийг β/δ = 0.1 гэж тогтмол авч тооцсон; иридийн M-ирмэг (2 кэВ орчим)-ийн нарийн бүтэц, гадаргуугийн барзгарын сарнилыг оруулаагүй. Толийг конус гэж зурсан (бодитоор бага зэрэг муруй), фотоны хөдөлгөөнийг асар удаашруулсан. Рентген зураг нь Кассиопея A-гийн зургийн тодролоор фотоныг санамсаргүй байрлуулсан дүрслэл. Дэлхийг 1:1000 масштабаар, ойр үзүүлэв.",
    steps: ["Дурангийн эргэн тойронд нисэж бүтцийг үз; «Толь руу ойртох» товчоор үүрлэсэн бүрхүүлүүдийг ойроос хар; эд анги дээр дарж унш.", "E = 1 кэВ-д «Фотон илгээх» товчийг дар: цэнхэр фотонууд хоёр ойгоод фокуст хүрнэ, улаан цэг — шингэсэн фотон.", "Энергийг 2, 4, 6, 8, 10 кэВ болгож давт: фокуслагдах хувь хаанаас огцом унаж байна?", "Бүрхүүлийг №1 (гадна) ба №6 (дотор) болгож харьцуул; «Энергиэр сканнердах» товчоор муруйг бүтнээр зур.", "Бүрээсийг никель, шил болгож критик өнцөг материалын нягтаас хэрхэн хамаарахыг шалга."],
    params: [
      { k: "E", n: "Фотоны энерги E", u: "кэВ", min: 0.2, max: 12, step: 0.1, v: 1 },
      { k: "sh", n: "Толины бүрхүүл", opts: [["all", "Бүх дөрвөн бүрхүүл"], [0, "№1 — гадна, α ≈ 52′"], [1, "№3 — α ≈ 42′"], [2, "№4 — α ≈ 37′"], [3, "№6 — дотор, α ≈ 28′"]], v: "all" },
      { k: "coat", n: "Толины бүрээс", opts: Object.keys(XCOAT).map((k) => [k, XCOAT[k][0]]), v: "ir" },
    ],
    actions: [{ k: "fire", n: "Фотон илгээх (200)", pri: true, icon: "zap" }, { k: "sweep", n: "Энергиэр сканнердах", icon: "play" }, { k: "view", n: "Толь руу ойртох / буцах", icon: "eye" }],
    chart: { x: "Фотоны энерги, кэВ", y: "Фокуслагдсан фотон, %", type: "scatter", yr: [0, 100], series: [{ n: "№1", c: "#2563eb" }, { n: "№3", c: "#0891b2" }, { n: "№4", c: "#16a34a" }, { n: "№6", c: "#d97706" }, { n: "Бүгд", c: "#7c3aed" }] },
    cols: ["E, кэВ", "Бүрхүүл", "α, ′", "Бүрээс", "θc, ′", "Фокуслагдсан", "R² (онол), %"],
    reset() { nrow = 0; done.clear(); shots = []; sweep = null; idle = false; cnt.fill(0); total = 0; drawPh(0); drawEye(); home(0); },
    onParam(k) { idle = false; if (k !== "E") { cnt.fill(0); total = 0; X.step(k === "sh" ? 3 : 4); } if (k !== "E" || !sweep) drawEye(); },
    onAction(k) {
      if (k === "view") { if (viewM) home(1.2); else mirView(); return; } if (sweep) return;
      if (k === "sweep") { sweep = { E: 0.5, t: 0 }; X.setParam("E", 0.5); return; }
      const nf = fire(); row(nf, false); drawEye();
    },
    tick(dt) { if (cardT > 0 && (cardT -= dt) <= 0) drawEye(); if (sweep) { sweep.t += dt; if (sweep.t >= 0.45) { sweep.t = 0; const nf = fire(); row(nf, true); drawEye(); if (sweep.E >= 11.9) { sweep = null; if (nrow >= 6) result(); } else { sweep.E = Math.min(12, sweep.E + 0.5); X.setParam("E", +sweep.E.toFixed(1)); } } } if (shots.length) { idle = false; drawPh(Math.min(dt, 0.05)); } else if (!idle) { idle = true; drawPh(0); } },
    read() { const s = shs(); let A = 0; for (const i of s) A += areaOf(i); return [["Долгионы урт λ", fmt.num(1.2398 / E(), 3), "нм"], ["Критик өнцөг θc", fmt.num(kc() / E() * 60, 3), "′"], ["Нэг ойлтын ойлт R", (xrayR(AL[s[0]], E(), kc()) * 100).toFixed(1), "%"], ["Дамжуулалт R²", (thr() * 100).toFixed(1), "%"], ["Ашигтай талбай", fmt.num(A * thr() * 1e4, 3), "см²"], ["Эгц тусгалын ойлт", fmt.sci(Math.pow(kc() * D2R / E() / (Math.PI / 2), 4) / 16, 2), ""]]; },
    busy: () => !!sweep || shots.length > 0,
  };
} };

/* ======================= m08 — Гамма дуран («Ферми» LAT: хос үүсгэгч мөр мөрдөгч) =======================
   Fermi Large Area Telescope (NASA, 2008; Atwood et al. 2009, ApJ 697, 1071): 4 × 4 цамхаг, цамхаг бүрд 18 хос цахиурын зурвасан хавтгай (зурвасын алхам 228 мкм, хавтгайн зай ≈ 3.2 см),
   16 вольфрамын хувиргагч ялтас (урд 12 нь 0.03 X₀, дараагийн 4 нь 0.18 X₀), доор нь CsI(Tl) калориметр (8.6 X₀), гадуур нь цэнэгт бөөмийн эсрэг хамгаалалт (ACD). Харах талбай ≈ 2.4 ср, 20 МэВ – 300 ГэВ.
   Хос үүсэх магадлал: P = 1 − exp(−7/9 · t), t — зузаан (X₀). Олон дахин сарнил (Хайленд): θ₀ = 13.6 МэВ/(βcp) · √t · (1 + 0.038·ln t). Нээгдэх өнцөг ~ mₑc²/E.
   Энд 16 ялтсыг бүгдийг ижил зузаантай гэж авсан хялбар загвар; бодит LAT-ийн нягтрал (68 %): 100 МэВ-д ≈ 5°, 1 ГэВ-д ≈ 0.8°, > 10 ГэВ-д ≈ 0.15° (ойролцоо). */
MODES.m08 = { title: "Гамма дуран", scene: { unit: 1, hardware: true, sky: { mw: 0.8 }, fly: { max: 14 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, NPL = 18, NCV = 16, SPC = 0.032, YC = 2.9, YB = 3.14, YT = YB + (NPL - 1) * SPC, HW = 0.75, KX = 6, PIT = 228e-6 / Math.sqrt(12), ME = 0.511;
  S.planet("earth", { r: 6371, pos: [0, -6371 - 565, 0], nav: false, label: false, pole: [0.2, 0.5, 1] }); hwSun(S); fillLight(S, 0.5, [3, 5, 10]);
  const sc = new T.Group(); R.add(sc); const dk = h.M.dark, si = h.paint("#27407a", 0.35), wf = h.paint("#b9a27a", 0.4);
  const bus = info(put(sc, h.cyl(1.25, 2.5, h.M.foil, { seg: 8 }), 0, 0.35, 0), "Хөлгийн их бие", "Тэжээл, чиглүүлэлт, холбооны систем. «Ферми» 565 км-ийн тойрог замд 96 минутад нэг эргэж, LAT-ийн өргөн харах талбайгаар 3 цаг тутам бүх тэнгэрийг хамарна."); put(sc, h.cyl(1.0, 0.35, h.M.alu, { seg: 8 }), 0, 0, 0); put(sc, h.box(1.9, 0.06, 1.9, h.M.alu), 0, 2.84, 0);
  for (const sx of [1, -1]) { put(sc, h.cyl(0.06, 1.1, h.M.alu), sx * 1.2, 1.5, 0, 0, 0, -sx * Math.PI / 2); for (let k = 0; k < 2; k++) { const pn = h.panel(2.9, 1.6, { cols: 6, rows: 3 }); pn.position.set(sx * (3.8 + k * 3.0), 1.5, 0); pn.rotation.x = -0.25; sc.add(pn); } }
  const gbm = new T.Group(), nai = S.V.M.plastic("#6b7280", 0.8); sc.add(gbm); for (let k = 0; k < 12; k++) { const a = (k % 6) * TAU / 6 + (k < 6 ? 0.75 : 0.25), yy = k < 6 ? 2.2 : 1.2, d = h.cyl(0.13, 0.05, nai, { seg: 20 }); d.position.set(Math.cos(a) * 1.27, yy, Math.sin(a) * 1.27); d.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(a), k < 6 ? 0.5 : 0, Math.sin(a)).normalize()); gbm.add(d); }
  for (const sx of [1, -1]) put(gbm, h.cyl(0.07, 0.14, h.M.gold, { seg: 16 }), sx * 1.2, 0.7, 0.3, 0, 0, -sx * Math.PI / 2);
  info(gbm, "Гамма тэсрэлтийн хяналтын төхөөрөмж (GBM)", "12 ширхэг NaI ба 2 ширхэг BGO сцинтиллятор бүх зүг рүү харж, 8 кэВ – 40 МэВ-ийн гамма тэсрэлтийг илрүүлнэ. Аль мэдрэгч хэр хүчтэй гэрэлтсэнээр тэсрэлтийн зүгийг ойролцоолон тогтооно.");
  put(sc, h.cyl(0.03, 1.4, h.M.alu), -0.7, 0.3, -0.9, 0, 0, 2.6); put(sc, h.dish(0.35, 0.1, h.M.white), -1.45, -0.9, -0.9, Math.PI, 0, 0.4); for (const sx of [1, -1]) { put(sc, h.box(0.9, 1.6, 0.04, h.M.silver), sx * 0.2, 0.7, -1.2); put(sc, h.cyl(0.07, 0.22, dk, { seg: 14 }), sx * 0.8, 2.3, -0.95, -0.7, 0, 0); }
  // LAT: арын хагасыг зурна (урд тал зүсэгдсэн) — мөр z ≈ 0 хавтгайд харагдана
  const lat = new T.Group(); sc.add(lat); const calG = new T.Group(); lat.add(calG); for (let k = 0; k < 8; k++) put(calG, h.box(1.56, 0.022, 0.78, h.paint(k % 2 ? "#7fb5c9" : "#9fd0df", 0.3)), 0, YC + k * 0.024, -0.39); put(calG, h.box(1.6, 0.03, 0.8, h.M.alu), 0, YC - 0.035, -0.4);
  info(calG, "Калориметр (CsI талст)", "1 536 ширхэг цезийн иодидын талст 8 давхарт, давхарга бүр өмнөхдөө хөндлөн. Электрон–позитрон хос энд цахилгаан соронзон нөөлөг үүсгэн бүх энергиэ гэрэл болгон алдана — гэрлийн хэмжээгээр гамма фотоны энергийг хэмжинэ.");
  const trk = new T.Group(); lat.add(trk); for (let k = 0; k < NPL; k++) { put(trk, h.box(1.5, 0.004, 0.75, si), 0, YB + k * SPC, -0.375); if (k >= NPL - NCV) put(trk, h.box(1.5, 0.006, 0.75, wf), 0, YB + k * SPC + 0.008, -0.375); } for (const x of [-0.375, 0, 0.375]) put(trk, h.box(0.006, YT - YB + 0.03, 0.75, h.M.alu), x, YB - 0.01, -0.375);
  info(trk, "Мөр мөрдөгч (вольфрам + цахиур)", "Гамма фотоныг толиор фокуслах боломжгүй. Оронд нь нимгэн вольфрамын ялтсанд фотон электрон–позитрон хос болж хувирна; доорх цахиурын зурвасан мэдрэгчүүд хоёр бөөмийн мөрийг давхарга бүрд 0.07 мм нарийвчлалтай тэмдэглэнэ. Мөрийг буцааж сунгахад фотон ирсэн зүг гарна.");
  const acd = new T.Group(); lat.add(acd); put(acd, h.box(1.72, 0.012, 0.86, h.M.white), 0, YT + 0.04, -0.43); put(acd, h.box(1.72, YT - YC + 0.1, 0.012, h.M.white), 0, YC - 0.04, -0.86); for (const sx of [1, -1]) put(acd, h.box(0.012, YT - YC + 0.1, 0.86, h.M.white), sx * 0.86, YC - 0.04, -0.43);
  info(acd, "Эсрэг давхцлын хамгаалалт (ACD)", "89 хуванцар сцинтиллятор хавтан. Сансрын цэнэгт бөөм (гамма фотоноос 10⁵ дахин олон) хавтанг гэрэлтүүлдэг бол цэнэггүй гамма фотон чимээгүй нэвтэрнэ — ингэж дэвсгэр шуугианыг шүүнэ.");
  const rays = rayPool(S, sc, 150, 0.004, false), ec = eyeCard(S, 224, 190), va = new T.Vector3(), vb = new T.Vector3(), rnd = S.rnd;
  let ev = null, evT = 0, run = null, nrow = 0, pts = [], scale = 2, cardT = 0, view = false; const done = new Set();
  const EM = () => +X.p.E || 1000, th = () => (+X.p.th || 0) * D2R, tf = () => +X.p.tf || 0.03;
  const th0 = (Ep, t) => 13.6 / Ep * Math.sqrt(t) * Math.max(0.5, 1 + 0.038 * Math.log(t));
  // нэг фотоны Монте-Карло: хувиралт, хоёр мөр (сарнилтай), цахиурын цохилт, шулуунаар сэргээх
  function sim() { const E = EM(), sx = Math.tan(th()), tt = tf() / Math.cos(th()), p = 1 - Math.exp(-7 / 9 * tt), x0 = (rnd() - 0.5) * 0.7 - sx * (YT - YB) * 0.5; let k = -1; for (let j = 0; j < NCV; j++) if (rnd() < p) { k = j; break; }
    const e = { E, x0, sx, k, tr: [] }; if (k < 0) return e; const f = 0.15 + 0.7 * rnd(), ph = rnd() * TAU, nfit = E < 300 ? 2 : E < 3000 ? 4 : 8; let rx = 0, rz = 0;
    for (let i = 0; i < 2; i++) { const Ei = E * (i ? 1 - f : f), sg = i ? -1 : 1, op = ME / Ei; let ax = sx + sg * op * Math.cos(ph) + th0(Ei, tt / 2) * SP.gauss(rnd), az = sg * op * Math.sin(ph) + th0(Ei, tt / 2) * SP.gauss(rnd), x = x0 + sx * k * SPC, z = 0; const hx = [], hz = [], tx = [];
      for (let j = k; j < NPL; j++) { tx.push(x); hx.push(x + PIT * SP.gauss(rnd)); hz.push(z + PIT * SP.gauss(rnd)); x += ax * SPC; z += az * SPC; if (j + 1 < NCV) { ax += th0(Ei, tt) * SP.gauss(rnd); az += th0(Ei, tt) * SP.gauss(rnd); } }
      const n = Math.min(nfit, hx.length), fit = (a) => { let sy = 0, sv = 0, syy = 0, syv = 0; for (let j = 0; j < n; j++) { sy += j; sv += a[j]; syy += j * j; syv += j * a[j]; } return (n * syv - sy * sv) / (n * syy - sy * sy) / SPC; };
      const mx = fit(hx), mz = fit(hz); rx += Ei / E * mx; rz += Ei / E * mz; e.tr.push({ Ei, tx, xe: x }); }
    e.rx = rx; e.px = (Math.atan(rx) - th()) * R2D; e.pz = Math.atan(rz * Math.cos(th())) * R2D; e.psi = Math.hypot(e.px, e.pz); return e; }
  const lineX = (e, y) => e.x0 + e.sx * (YT - y), exg = (e, x, y) => lineX(e, y) + KX * (x - lineX(e, y));
  function drawEv() { rays.clear(); if (!ev) { rays.done(); return; } const e = ev, u = evT, yk = e.k >= 0 ? YT - e.k * SPC : YC - 0.02, Z = 0.012;
    const yTop = YT + 4.5, yh = lerp(yTop, yk, clamp(u / 0.7, 0, 1)); va.set(lineX(e, Math.min(yTop, yh + 1.1)), Math.min(yTop, yh + 1.1), Z); vb.set(lineX(e, yh), yh, Z); rays.seg(va, vb, "#facc15", 0.009);
    if (u < 0.7) { rays.done(); return; } if (e.k < 0) { rays.done(); return; }
    const w = clamp((u - 0.7) / 0.6, 0, 1); va.set(lineX(e, yk) - 0.03, yk, Z); vb.set(lineX(e, yk) + 0.03, yk, Z); rays.seg(va, vb, "#ffffff", 0.012);
    e.tr.forEach((t, i) => { const col = i ? "#ef4444" : "#2563eb", nseg = Math.floor(t.tx.length * w); for (let j = 0; j < nseg; j++) { const y1 = YT - (e.k + j) * SPC, y2 = j + 1 < t.tx.length ? y1 - SPC : YC + 0.19, x2 = j + 1 < t.tx.length ? t.tx[j + 1] : t.xe; va.set(exg(e, t.tx[j], y1), y1, Z); vb.set(exg(e, x2, y2), y2, Z); rays.seg(va, vb, col, 0.0045); vb.set(va.x + 0.012, y1, Z + 0.002); va.x -= 0.012; va.z += 0.002; rays.seg(va, vb, "#22c55e", 0.006); }
      if (w >= 1) { const xb = exg(e, t.xe, YC + 0.19), rn = SP.rng(7 + i * 5 + (e.k + 1) * 31), n = 5 + Math.round(Math.log10(t.Ei) * 3); for (let j = 0; j < n; j++) { va.set(xb, YC + 0.19, Z); vb.set(xb + (rn() - 0.5) * 0.16, YC + 0.19 - (0.04 + rn() * 0.15) * Math.min(1, 0.4 + Math.log10(t.Ei) / 4), Z); rays.seg(va, vb, "#fb923c", 0.006); } } });
    if (w >= 1) { const s = Math.tan(th() + KX * e.px * D2R), xk = lineX(e, yk); va.set(xk, yk, Z); vb.set(xk - s * 3.4, yk + 3.4, Z); rays.seg(va, vb, "#f8fafc", 0.003); }
    rays.done(); }
  function drawEye(n = pts.length) { const cx = ec.cx, Wc = 224, Hc = 190, c0 = Wc / 2, c1 = Hc / 2 + 4, k = 84 / scale; cx.fillStyle = "#05060e"; cx.fillRect(0, 0, Wc, Hc); cx.strokeStyle = "#1e293b"; cx.lineWidth = 1; for (const f of [0.5, 1]) { cx.beginPath(); cx.arc(c0, c1, 84 * f, 0, TAU); cx.stroke(); } cx.beginPath(); cx.moveTo(c0 - 90, c1); cx.lineTo(c0 + 90, c1); cx.moveTo(c0, c1 - 90); cx.lineTo(c0, c1 + 90); cx.stroke();
    cx.fillStyle = "#fde047"; for (let i = 0; i < n; i++) { const p = pts[i], x = c0 + p[0] * k, y = c1 - p[1] * k; if (x > 2 && x < Wc - 2 && y > 14 && y < Hc - 2) cx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4); }
    let q = 0; if (n > 4) { const s = pts.slice(0, n).map((p) => Math.hypot(p[0], p[1])).sort((a, b) => a - b); q = s[Math.min(s.length - 1, Math.floor(s.length * 0.68))]; cx.strokeStyle = "#f472b6"; cx.setLineDash([4, 3]); cx.beginPath(); cx.arc(c0, c1, q * k, 0, TAU); cx.stroke(); cx.setLineDash([]); }
    cx.fillStyle = "#cbd5e1"; cx.font = "11px sans-serif"; cx.fillText("тойрог: " + fmt.num(scale / 2, 2) + "° ба " + fmt.num(scale, 2) + "°", 6, 12); if (q) { cx.fillStyle = "#f9a8d4"; cx.fillText("68 %: " + fmt.num(q, 3) + "°", Wc - 78, 12); }
    const e = ev; ec.show("<h5>" + (EM() >= 1000 ? EM() / 1000 + " ГэВ" : EM() + " МэВ") + " гамма фотон</h5><table>" + row2("Хувирах магадлал (ялтас бүрд)", ((1 - Math.exp(-7 / 9 * tf() / Math.cos(th()))) * 100).toFixed(1) + " %") + (e ? e.k < 0 ? row2("Сүүлийн фотон", "хувираагүй") : row2("Хувирсан ялтас", "№" + (e.k + 1)) + row2("e⁻ / e⁺ энерги", fmt.num(e.tr[0].Ei, 3) + " / " + fmt.num(e.tr[1].Ei, 3) + " МэВ") + row2("Чиглэлийн алдаа", fmt.num(e.psi, 3) + "°") : "") + "</table><small>Сэргээсэн чиглэлүүд (эх үүсвэр төвд):</small>"); return q; }
  function setScale() { scale = clamp(+(2.5 * th0(EM() / 2, tf()) * R2D + 0.05).toPrecision(1), 0.1, 40); }
  function home(sec = 0) { view = false; S.frame({ center: [0.35, 3.0, 0], w: 5.0, h: 3.5, dir: [0.1, 0.2, 1] }, sec); }
  S.target({ k: "lat", n: "LAT (мөр мөрдөгч)", pos: [0, 3.3, 0], r: 1.0 }); S.target({ k: "sc", n: "«Ферми» бүтнээр", pos: [0, 1.6, 0], r: 6 });
  S.clock.text = () => (run ? "Хэмжиж байна: " + Math.min(run.n, Math.floor(run.t / 3 * run.n)) + " / " + run.n + " фотон" : ev ? (ev.k < 0 ? "Фотон хувиралгүй өнгөрлөө" : "Хос үүслээ: ялтас №" + (ev.k + 1)) : "Фотон хүлээж байна") + "<small>мөрийн хазайлтыг " + KX + " дахин томруулж зурсан</small>";
  pickInfo(S, (q, html) => { S.card(html); X.step(0); cardT = 7; });
  return {
    goal: "<b>«Ферми» гамма дуран</b>-гийн мөр мөрдөгчид гамма фотон илгээж, <b>электрон–позитрон хос</b> болон хувирахыг, хоёр бөөмийн мөрөөс фотон ирсэн зүгийг хэрхэн сэргээхийг ажиглана. <b>Өнцгийн нягтрал энергиэс</b> (θ₆₈ ∝ 1/E) болон вольфрамын ялтасны зузаанаас хэрхэн хамаарахыг хэмжинэ.",
    kit: ["Мөр мөрдөгч: 18 хос цахиурын зурвасан хавтгай (алхам 228 мкм, зай 3.2 см), 16 вольфрамын ялтас", "CsI калориметр (8 давхар), эсрэг давхцлын сцинтиллятор хамгаалалт", "Гамма эх үүсвэр: 50 МэВ – 30 ГэВ (Вела пульсар)", "Ялтасны зузаан: 0.01 / 0.03 / 0.18 X₀; тусах өнцөг 0–50°"],
    theory: "1 МэВ-ээс дээш энергитэй гамма фотон ямар ч толинд ойхгүй, линзэнд хугарахгүй. Харин хүнд цөмийн оронд <b>хос үүсгэнэ</b>: γ → e⁻ + e⁺ (E > 2mₑc² = 1.022 МэВ).<br>t зузаантай (цацрагийн урт X₀-оор) ялтсанд хувирах магадлал <b>P = 1 − e<sup>−(7/9)·t</sup></b>.<br>Хосын нээгдэх өнцөг ~ mₑc²/E, ялтас бүрд бөөм <b>олон дахин сарнина</b>: <b>θ₀ ≈ 13.6 МэВ / E<sub>e</sub> · √t</b>. Тиймээс чиглэлийн алдаа <b>∝ 1/E</b>: бага энергид муу, их энергид цахиурын зурвасын алхмаар хязгаарлагдана.<br>Зузаан ялтас → олон фотон хувирна (мэдрэмж ↑), гэвч сарнил их (нягтрал ↓) — LAT урд 12 ялтсыг нимгэн, арын 4-ийг зузаан хийсэн нь энэ зөрчлийн шийдэл.<br>Калориметрт үүссэн нөөлгийн гэрлээр энергийг хэмжинэ.",
    safety: "16 ялтсыг бүгдийг ижил зузаантай гэж авсан; чиглэлийг эхний хэдэн цохилтоор шулуун татаж сэргээсэн (бодит багаж Калманы шүүлтүүр хэрэглэнэ), тормозын цацраг, нөөлгийн задралыг оруулаагүй тул тоон утга ойролцоо — бодит LAT: 100 МэВ-д ≈ 5°, 1 ГэВ-д ≈ 0.8°, 10 ГэВ-ээс дээш ≈ 0.15°. Зурагт мөрийн хазайлтыг 6 дахин томруулсан, LAT-ийн урд хагасыг зүссэн. Дэлхийг 1:1000 масштабаар үзүүлэв.",
    steps: ["«Ферми»-гийн эргэн тойронд нисэж, дээд талын LAT-ийн давхаргуудыг ойроос үз; эд анги дээр дарж унш.", "«Нэг фотон илгээх» товчийг хэд дарж ажигла: шар — гамма фотон, цагаан — хувирсан цэг, цэнхэр/улаан — e⁻/e⁺ мөр, ногоон — цахиурын цохилт, улбар шар — калориметрийн нөөлөг.", "«100 фотон хэмжих» товчоор сэргээсэн чиглэлүүдийн тархалтыг гаргаж 68 %-ийн радиус θ₆₈-ыг бүртгэ.", "Энергийг 50 МэВ-ээс 30 ГэВ хүртэл өөрчлөн давтаж lg θ₆₈ – lg E графикийн налууг ол.", "Ялтасны зузааныг 0.18 X₀ болгож хувирсан фотоны хувь ба нягтрал хэрхэн өөрчлөгдөхийг харьцуул."],
    params: [
      { k: "E", n: "Фотоны энерги", opts: [[1000, "1 ГэВ"], [50, "50 МэВ"], [100, "100 МэВ"], [300, "300 МэВ"], [3000, "3 ГэВ"], [10000, "10 ГэВ"], [30000, "30 ГэВ"]], v: 1000 },
      { k: "tf", n: "Вольфрамын ялтасны зузаан", opts: [[0.03, "0.03 X₀ (LAT-ийн урд хэсэг)"], [0.18, "0.18 X₀ (LAT-ийн арын хэсэг)"], [0.01, "0.01 X₀ (маш нимгэн)"]], v: 0.03 },
      { k: "th", n: "Тусах өнцөг", u: "°", min: 0, max: 50, step: 5, v: 15 },
    ],
    actions: [{ k: "one", n: "Нэг фотон илгээх", icon: "zap" }, { k: "run", n: "100 фотон хэмжих", pri: true, icon: "plus" }, { k: "view", n: "LAT руу ойртох / буцах", icon: "eye" }],
    chart: { x: "lg E (МэВ)", y: "lg θ₆₈ (°)", type: "scatter", fit: true, series: [{ n: "0.03 X₀", c: "#2563eb" }, { n: "0.18 X₀", c: "#e11d48" }, { n: "0.01 X₀", c: "#16a34a" }] },
    cols: ["E, МэВ", "Ялтас, X₀", "Тусах өнцөг, °", "Хувирсан, %", "θ₆₈, °", "0.511 МэВ / E, °"],
    reset() { nrow = 0; done.clear(); ev = null; run = null; pts = []; setScale(); drawEv(); drawEye(); home(0); },
    onParam() { run = null; ev = null; pts = []; setScale(); drawEv(); drawEye(); },
    onAction(k) {
      if (k === "view") { view = !view; if (view) S.view({ pos: [0.25, 3.75, 2.5], target: [0, 3.25, 0] }, 1.2, true); else home(1.2); return; } if (run) return;
      if (k === "one") { let e = sim(); for (let i = 0; i < 6 && e.k < 0; i++) if (rnd() < 0.8) e = sim(); ev = e; evT = 0; if (e.k >= 0) pts.push([e.px, e.pz]); X.step(1); return; }
      const n = 100, all = []; let conv = 0, lastE = null; for (let i = 0; i < n; i++) { const e = sim(); if (e.k >= 0) { conv++; all.push([e.px, e.pz]); lastE = e; } } pts = all; if (lastE) { ev = lastE; evT = 0; } run = { t: 0, n, conv };
    },
    tick(dt) { if (cardT > 0 && (cardT -= dt) <= 0) drawEye(); if (ev && evT < 1.6) { evT += dt; drawEv(); if (!run && evT >= 1.3 && evT - dt < 1.3) drawEye(); }
      if (run) { run.t += dt; const sh = Math.min(pts.length, Math.floor(run.t / 3 * pts.length)); drawEye(sh);
        if (run.t >= 3) { const q = drawEye(), cv = run.conv, n = run.n; run = null; const id = [EM(), tf(), X.p.th].join("/"); if (done.has(id)) { X.note("Энэ тохиргоо хүснэгтэд бий."); return; } done.add(id);
          X.row([EM(), tf(), X.p.th, Math.round(cv / n * 100), q ? +q.toPrecision(3) : "—", +(ME / EM() * R2D).toPrecision(2)]); if (q) X.plot(tf() === 0.03 ? 0 : tf() === 0.18 ? 1 : 2, +Math.log10(EM()).toFixed(2), +Math.log10(q).toFixed(3)); nrow++; X.step(2); if (nrow >= 3) X.step(3); if (tf() !== 0.03) X.step(4);
          if (nrow >= 4) X.result("Гамма дуран бол бөөмийн физикийн мэдрэгч: фотон бүрийг тусад нь бүртгэж, хоёр мөрөөс ирсэн зүгийг сэргээнэ. <b>θ₆₈ энергид урвуу пропорциональ</b> буурна (lg–lg графикийн налуу ≈ −1): 100 МэВ-д хэдэн градус, 10 ГэВ-д градусын аравны нэг. Шалтгаан нь вольфрам дахь олон дахин сарнил θ₀ ∝ 1/E; маш их энергид цахиурын зурвасын алхам (228 мкм) хязгаарлана. Зузаан ялтас (0.18 X₀) фотоны " + Math.round((1 - Math.pow(Math.exp(-7 / 9 * 0.18), 16)) * 100) + " %-ийг хувиргах боловч нягтралыг ~2.5 дахин муутгана. Оптик дуран 0.05″ хардаг бол гамма дуран 0.1°-ыг арай гэж ялгана — гэсэн ч пульсар, идэвхтэй галактик, гамма тэсрэлтийг ингэж л зураглаж чаддаг."); } } },
    read() { const p = 1 - Math.exp(-7 / 9 * tf() / Math.cos(th())); return [["Ялтас бүрд хувирах магадлал", (p * 100).toFixed(1), "%"], ["16 ялтсанд нийт", ((1 - Math.pow(1 - p, NCV)) * 100).toFixed(0), "%"], ["Сарнилын өнцөг θ₀ (E/2, 1 ялтас)", fmt.num(th0(EM() / 2, tf()) * R2D, 3), "°"], ["Нээгдэх өнцөг mₑc²/E", fmt.num(ME / EM() * R2D, 2), "°"], ["Цахиурын нарийвчлал / зай", fmt.num(PIT / SPC * R2D, 2), "°"], ["Сүүлийн фотоны алдаа", ev && ev.k >= 0 ? fmt.num(ev.psi, 3) : "—", "°"]]; },
    busy: () => !!run || !!(ev && evT < 1.6),
  };
} };

/* ======================= m09 — Сансрын дуран («Хаббл»: тойрог зам ба газрын харьцуулалт) =======================
   Hubble Space Telescope (NASA/ESA, 1990): Ричи–Кретьен, үндсэн толь 2.4 м (f/2.3, муруйлтын радиус 11.04 м), хоёрдогч толь 0.3 м, толь хоорондын зай 4.9 м, систем f/24 (F = 57.6 м),
   урт 13.2 м, голч 4.2 м, тойрог зам ≈ 540 км, 95 мин (NASA HST fact sheet). Дифракцийн хязгаар 1.03·λ/D. Газрын агаарын тогтворгүйдэл: Мауна Кеа ≈ 0.6″, далайн түвшин ≈ 1.5″ (550 нм-т), ∝ λ^−0.2.
   Тэнгэрийн дэвсгэрийн тод байдлын харьцаа газар/сансар (ойролцоо): V ≈ 4, I ≈ 13, H ≈ 1000 (OH-ийн шөнийн гэрэлтэлт); 300 нм-ээс богино долгионыг озон бүрэн шингээнэ.
   Зураг: Хабблын хэт гүн талбай (HUDF 2014) — 1024 px ≈ 2.4′ гэж авч 0.14″/px масштабаар тайрсан хэсэг. */
const HFL = [{ k: 0.55, n: "V — 550 нм (харагдах гэрэл)", ch: 1, sky: 4, T: 0.85, c: "#d9f99d" }, { k: 0.275, n: "275 нм (хэт ягаан)", ch: 2, sky: 1, T: 0, c: "#c4b5fd" }, { k: 0.814, n: "I — 814 нм", ch: 0, sky: 13, T: 0.9, c: "#fca5a5" }, { k: 1.6, n: "H — 1.6 мкм (ойрын хэт улаан)", ch: 0, sky: 1000, T: 0.9, c: "#f87171" }];
const HLOC = { orb: ["Тойрог зам, 540 км", 0], mk: ["Мауна Кеа уул, 4.2 км", 0.6], sea: ["Далайн түвшин", 1.5] };
MODES.m09 = { title: "Сансрын дуран", scene: { unit: 1, hardware: true, sky: { mw: 0.8 }, fly: { max: 30 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, TH0 = 0.4 * Math.PI, THL = 1.2 * Math.PI, YP = 4.3, DM = 2.4, cs = cass(5.52, 10.43, 1.5), yl = (z) => z + YP, PXS = 0.14;
  S.planet("earth", { r: 6371, pos: [0, -6371 - 540, 0], nav: false, label: false, pole: [0.5, 0.3, 1] }); hwSun(S); fillLight(S, 0.5, [3, 5, 10]);
  const sc = new T.Group(); sc.rotation.z = -0.95; sc.position.set(-4.2, -2.6, 0); R.add(sc); const dk = h.M.dark, sil = h.M.silver, mirM = h.M.mirror, yel = h.paint("#e8b923", 0.5);
  // их бие (зүсэлт +Z тал руу)
  const aft = info(put(sc, arc(S, 2.14, 3.6, sil, TH0, THL), 0, 0, 0), "Арын бүрхүүл (багажийн тасаг)", "Фокусын хавтгайн ард 4 тэнхлэгийн ба 1 радиал багаж, 3 нарийн чиглүүлэгч мэдрэгч байрлана. Сансрын нисгэгчид хаалгыг нээж багажийг сольж болохоор зохион бүтээсэн — таван удаагийн засварын нислэгээр дуран шинэчлэгдсэн."); put(sc, h.cyl(2.14, 0.08, sil, { seg: 48 }), 0, -0.08, 0); put(sc, h.cone(0.25, 0.4, h.M.white), 0.8, -0.08, -0.8, Math.PI, 0, 0);
  put(sc, arc(S, 2.14, 1.4, h.M.alu, TH0, THL), 0, 3.6, 0); put(sc, ring(S, 1.55, 2.14, h.M.alu), 0, 5.0, 0); put(sc, ring(S, 1.22, 2.14, dk), 0, YP - 0.3, 0);
  const fwd = info(put(sc, arc(S, 1.55, 6.6, sil, TH0, THL), 0, 5.0, 0), "Урд бүрхүүл (гэрлийн хаалт)", "Дотор талдаа хар будагтай, цагираг хаалтуудтай хоолой — Нар, Дэлхий, Сарнаас сарнисан гэрлийг толинд хүргэхгүй. Хаббл Нарнаас 50°-аас дотогш хэзээ ч харахгүй."); put(sc, arc(S, 1.53, 6.6, dk, TH0, THL), 0, 5.0, 0).userData.noPick = true;
  for (const y of [5.9, 6.9, 7.9, 8.9, 9.9, 10.9]) put(sc, ring(S, 1.3, 1.53, dk), 0, y, 0);
  const door = info(put(sc, h.cyl(1.6, 0.06, sil, { seg: 40 }), -2.03, 13.1, 0, 0, 0, -1.3), "Нүхний таг", "Нар руу санамсаргүй харвал автоматаар хаагдаж оптикийг хамгаална."); put(sc, h.box(0.3, 0.2, 0.5, h.M.steel), -1.6, 11.55, 0);
  for (const y of [0.9, 2.7]) put(sc, torus(S, 2.19, 0.035, yel, 2.6), 0, y, 0).rotation.set(Math.PI / 2, 0, 2.2); for (const y of [6.2, 9.6]) put(sc, torus(S, 1.6, 0.03, yel, 2.2), 0, y, 0).rotation.set(Math.PI / 2, 0, 2.4);
  // оптик
  const pp = []; for (let i = 0; i <= 14; i++) { const r = 0.3 + 0.9 * i / 14; pp.push([r, yl(sag(cs.pri, r))]); } pp.push([1.2, yl(-0.3)], [0.3, yl(-0.3)]); const pm = h.lathe(pp, mirM); sc.add(pm);
  info(pm, "Үндсэн толь (2.4 м)", "Хэт бага тэлэлттэй шил, 828 кг; гадаргуу нь Al + MgF₂ бүрээстэй, идеал хэлбэрээс 10 нм-ээс бага зөрүүтэй. 1990 онд толины зах 2.2 мкм-ээр хэт хавтгай өнгөлөгдсөн (бөмбөлөг гажиг) нь илэрч, 1993 онд залруулах оптик суурилуулснаар засагдсан.");
  const sp2 = []; for (let i = 0; i <= 8; i++) { const r = 0.15 * i / 8; sp2.push([r, yl(cs.sec.z + sag(cs.sec, r))]); } sp2.push([0.15, yl(cs.sec.z) + 0.1], [0, yl(cs.sec.z) + 0.1]); const sm = h.lathe(sp2, mirM); sc.add(sm); put(sc, h.cyl(0.2, 0.5, dk, { seg: 20 }), 0, yl(cs.sec.z) + 0.1, 0); put(sc, arc(S, 0.2, 0.55, dk, TH0, THL), 0, yl(cs.sec.z) - 0.55, 0);
  info(sm, "Хоёрдогч толь (0.3 м)", "Гүдгэр гиперболоид: үндсэн толины f/2.3 цацрагийг f/24 болгон удаашруулж, төвийн нүхээр фокусын хавтгай руу илгээнэ. Фокусын зай 57.6 м атал хоолой ердөө 6 м.");
  for (const sx of [1, -1]) { put(sc, h.box(1.36, 0.1, 0.006, dk), sx * 0.87, yl(cs.sec.z) + 0.2, 0); put(sc, h.box(0.006, 0.1, 1.36, dk), 0, yl(cs.sec.z) + 0.2, sx * 0.87); }
  const cb = put(sc, arc(S, 0.3, 2.2, dk, TH0, THL, 0.22), 0, yl(0), 0); const mt = new T.Group(); sc.add(mt); for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + 0.2, b = a + (k % 2 ? 0.4 : -0.4); mt.add(strut(S, [Math.cos(a) * 1.36, yl(0.1), Math.sin(a) * 1.36], [Math.cos(b) * 1.36, yl(cs.sec.z) + 0.2, Math.sin(b) * 1.36], 0.025, dk)); }
  info(mt, "Хэмжилтийн ферм", "Графит-эпоксийн шилбэнүүд хоёр толины хоорондох 4.9 м зайг температур ±15 °C хэлбэлзэхэд ч микроны нарийвчлалтай барина.");
  // фокусын хавтгай, багажууд
  const ins = new T.Group(); sc.add(ins); for (const [x, z, c] of [[-0.55, -0.55, "#e5e7eb"], [0.55, -0.55, "#d1d5db"], [-0.55, 0.55, "#cbd5e1"]]) put(ins, h.box(0.9, 2.2, 0.9, h.paint(c, 0.5)), x, 0.25, z); put(ins, h.box(1.5, 0.7, 0.8, h.paint("#f3f4f6", 0.5)), 1.25, 2.9, -0.9, 0, 0.5, 0); put(ins, h.cyl(0.1, 0.012, mirM, { seg: 20 }), 0.18, yl(-1.2), -0.12, 0.5, 0, -0.6);
  for (const a of [2.2, 3.4, 4.6]) put(ins, h.box(0.5, 0.6, 1.3, h.M.gold), Math.cos(a) * 1.45, 2.7, Math.sin(a) * 1.45, 0, -a + Math.PI / 2, 0); const fp = flag(new T.Mesh(new T.CircleGeometry(0.22, 28), new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5, side: T.DoubleSide }))); fp.rotation.x = -Math.PI / 2; fp.position.y = yl(cs.zf); ins.add(fp);
  info(ins, "Шинжлэх ухааны багажууд", "Өргөн талбайн камер (WFC3), судалгааны камер (ACS), спектрографууд (COS, STIS) фокусын хавтгайг хуваан ашиглана. Гурван нарийн чиглүүлэгч мэдрэгч (FGS) чиглүүлэгч одыг барьж дуранг 0.007″-ийн нарийвчлалтай тогтооно — 1 км-ийн цаадах үсний өргөнтэй тэнцэх өнцөг.");
  for (const sx of [1, -1]) { put(sc, h.cyl(0.06, 1.3, h.M.alu), sx * 1.55, 6.9, 0, 0, 0, -sx * Math.PI / 2); const pn = h.panel(2.45, 7.1, { cols: 4, rows: 12 }); pn.position.set(sx * 4.1, 6.9, 0); pn.rotation.y = sx * 0.25; sc.add(pn); put(sc, h.cyl(0.04, 2.6, h.M.alu), sx * 0.9, 7.6, -1.5, -1.1, 0, 0); put(sc, h.dish(0.65, 0.2, h.M.white), sx * 0.9, 8.75, -3.85, -1.2, 0, 0); }
  put(sc, h.box(0.25, 0.25, 0.4, h.M.alu), 0.6, 11.3, -1.5); put(sc, h.box(0.25, 0.25, 0.4, h.M.alu), -0.6, 11.3, -1.5); put(sc, h.box(0.5, 0.3, 0.2, h.M.steel), -1.2, 1.6, -1.85);
  const rays = rayPool(S, sc, 60, 0.02), va = new T.Vector3(), vb = new T.Vector3(), ec = eyeCard(S, 224, 168), IW = 224, IH = 168, NP = IW * IH;
  const raw = [0, 1, 2].map(() => new Float32Array(NP)), base = new Float32Array(NP), wrk = new Float32Array(NP), tmp = new Float32Array(NP), nz = new Float32Array(NP), im = ec.cx.createImageData(IW, IH); { const rn = SP.rng(4242); for (let i = 0; i < NP; i++) nz[i] = SP.gauss(rn); }
  let haveImg = false, exp = null, nrow = 0, lastN = null, view = false, cardT = 0, baseKey = "", psfKey = "-", PF = [new Map(), new Map(), new Map()];   // FWHM(λ) — байршил бүрийн цуваа λ-аар эрэмбэлсэн, давхардалгүй
  const done = new Set(), psfIm = ec.cx.createImageData(52, 52);
  // зураг ачаалагдаагүй үед: санамсаргүй «галактикууд»
  { const rn = SP.rng(99); for (let k = 0; k < 150; k++) { const x0 = rn() * IW, y0 = rn() * IH, a = 20 + 220 * Math.pow(rn(), 4), s = 0.7 + rn() * 2.2; for (let y = Math.max(0, y0 - 9 | 0); y < Math.min(IH, y0 + 9); y++) for (let x = Math.max(0, x0 - 9 | 0); x < Math.min(IW, x0 + 9); x++) { const v = a * Math.exp(-((x - x0) ** 2 + (y - y0) ** 2) / (2 * s * s)); for (let c = 0; c < 3; c++) raw[c][y * IW + x] += v; } } }
  loadImg(S, "img_deepfield", (image) => { const cv = document.createElement("canvas"); cv.width = IW; cv.height = IH; const cx = cv.getContext("2d"); cx.drawImage(image, 400, 380, IW, IH, 0, 0, IW, IH); const d = cx.getImageData(0, 0, IW, IH).data; for (let i = 0; i < NP; i++) for (let c = 0; c < 3; c++) raw[c][i] = d[i * 4 + c]; haveImg = true; baseKey = ""; if (!exp) drawEye(1); });
  const fl = () => HFL.find((f) => f.k === +X.p.fl) || HFL[0], lc = () => HLOC[X.p.loc] || HLOC.orb, th_ = () => +X.p.t || 1, gnd = () => X.p.loc !== "orb";
  const dif = () => 1.03 * fl().k * 1e-6 / DM / ASEC, seeing = () => lc()[1] * Math.pow(fl().k / 0.55, -0.2), fwhm = () => Math.hypot(dif(), gnd() ? seeing() : 0), trn = () => (gnd() ? fl().T : 1), skyK = () => (gnd() ? fl().sky : 1);
  const sigma = (u = 1) => 6 * Math.sqrt(skyK() / (th_() * u));
  function mkBase() { const key = X.p.fl + "/" + X.p.loc + "/" + haveImg; if (key === baseKey) return; baseKey = key; base.set(raw[fl().ch]); const k = trn(); if (k !== 1) for (let i = 0; i < NP; i++) base[i] *= k; gblur(base, IW, IH, fwhm() / 2.355 / PXS, tmp); }
  // илрүүлэлт: тохирсон шүүлтүүрээр гөлгөрүүлээд 5σ-аас дээш орон нутгийн оргилуудыг тоолно
  function detect() { const sg = sigma(), sm = Math.max(0.9, fwhm() / 2.355 / PXS); for (let i = 0; i < NP; i++) wrk[i] = base[i] + sg * nz[i]; gblur(wrk, IW, IH, sm, tmp); const s = Array.from(wrk).sort((a, b) => a - b), bg = s[NP >> 1], sf = Math.max(sg / (2 * Math.sqrt(Math.PI) * sm), 0.35), thr = bg + 5 * sf; let n = 0;
    for (let y = 3; y < IH - 3; y++) for (let x = 3; x < IW - 3; x++) { const v = wrk[y * IW + x]; if (v < thr) continue; let mx = true; for (let dy = -2; dy <= 2 && mx; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && wrk[(y + dy) * IW + x + dx] > v) { mx = false; break; } if (mx) n++; } return n; }
  function drawEye(u = 1) { mkBase(); const sg = sigma(u), d = im.data; for (let i = 0; i < NP; i++) { const v = clamp((base[i] * 1.5 + sg * nz[i] * 1.5 + 14), 0, 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; } ec.cx.putImageData(im, 0, 0);
    // одны дүрсийн томруулсан зураг (0.01″/px) ба FWHM
    const cx = ec.cx, PS = 52, f = fwhm(), a = dif(), zs = Math.max(0.01, f / 14), sgs = (gnd() ? seeing() : 0) / 2.355, kA = Math.PI * DM / (fl().k * 1e-6) * ASEC;
    if (psfKey !== baseKey) { psfKey = baseKey; const pd = psfIm.data; for (let y = 0; y < PS; y++) for (let x = 0; x < PS; x++) { const r = Math.hypot(x - PS / 2 + 0.5, y - PS / 2 + 0.5) * zs, v = sgs > a * 0.4 ? Math.exp(-r * r / (2 * (sgs * sgs + a * a * 0.18))) : airy(kA * r), q = (y * PS + x) * 4; pd[q] = pd[q + 1] = pd[q + 2] = 255 * Math.pow(v, 0.55); pd[q + 3] = 255; } }
    cx.putImageData(psfIm, IW - PS - 3, 3); cx.strokeStyle = "#64748b"; cx.strokeRect(IW - PS - 3.5, 2.5, PS + 1, PS + 1);
    cx.fillStyle = "#e2e8f0"; cx.font = "11px sans-serif"; cx.fillText("од ×" + Math.round(PXS / zs), IW - PS, PS + 16); cx.fillText("талбай 31″ × 24″" + (u < 1 ? " · өртөлт " + Math.round(u * 100) + " %" : ""), 6, IH - 7); if (!trn()) cx.fillText("агаар мандал энэ туяаг нэвтрүүлэхгүй", 6, 16);
    ec.show("<h5>" + esc(lc()[0].split(",")[0]) + " · " + fmt.num(fl().k * 1000, 3) + " нм</h5><table>" + row2("Дифракцийн хязгаар", fmt.num(dif(), 2) + "″") + row2("Агаарын тогтворгүйдэл", gnd() ? fmt.num(seeing(), 2) + "″" : "байхгүй") + row2("Одны дүрсийн FWHM", fmt.num(f, 2) + "″") + row2("Тэнгэрийн дэвсгэр", "×" + skyK()) + (lastN != null && !exp ? row2("Илэрсэн биет", lastN) : "") + "</table><small>Хэт гүн талбайн зураг (" + th_() + " ц өртөлт):</small>"); }
  function drawRays() { rays.clear(); const col = fl().c, on = trn() > 0; for (const ph of [0, Math.PI / 2]) for (const u of [-0.95, -0.6, 0.6, 0.95]) { const y = u * 1.2, c = Math.cos(ph), s = Math.sin(ph); let r = { z: 12, y, dz: -1, dy: 0 }; const a = oHit(r, cs.pri); r = oRefl(r, a); const b = oHit(r, cs.sec); r = oRefl(r, b);
      va.set(y * c, yl(10.5), y * s); vb.set(a.y * c, yl(a.z), a.y * s); rays.seg(va, vb, on ? col : "#475569"); if (!on && gnd()) continue; va.set(b.y * c, yl(b.z), b.y * s); rays.seg(vb, va, col); vb.set(0, yl(cs.zf), 0); rays.seg(va, vb, col, 0.012); } rays.done(); }
  function home(sec = 0) { view = false; S.frame({ center: [1.2, 1.4, 0], w: 21, h: 14.5, dir: [0.06, 0.1, 1] }, sec); }
  S.target({ k: "hst", n: "«Хаббл» бүтнээр", pos: [1.2, 1.4, 0], r: 8 }); S.target({ k: "pm", n: "Үндсэн толь", pos: [-0.7, -0.1, 0], r: 2 }); S.target({ k: "fp", n: "Фокусын хавтгай", pos: [-1.9, -1.0, 0], r: 1.5 });
  S.clock.text = () => (exp ? "Өртөлт авч байна… " + Math.round(Math.min(1, exp.t / 2.6) * th_() * 10) / 10 + " ц" : lc()[0]) + "<small>" + (gnd() ? "ижил 2.4 м дуран газар дээр байсан бол" : "агаар мандлын гадна") + "</small>";
  pickInfo(S, (q, html) => { S.card(html); X.step(0); cardT = 7; });
  return {
    goal: "<b>«Хаббл» сансрын дуран</b>-гийн бүтэц, гэрлийн замыг судалж, <b>ижил 2.4 м-ийн дуранг тойрог замд ба газар дээр</b> байрлуулсан үеийн зургийг харьцуулна. Одны дүрсийн өргөн (FWHM) долгионы уртаас хэрхэн хамаарах, илрүүлэх бүдэг галактикийн тоо байршил, өртөлтөөс хэрхэн хамаарахыг хэмжинэ.",
    kit: ["Хаббл: Ричи–Кретьений дуран D = 2.4 м, f/24, зүсэлттэй их бие", "Шүүлтүүрүүд: 275 нм, 550 нм, 814 нм, 1.6 мкм", "Байршил: тойрог зам 540 км / Мауна Кеа 4.2 км / далайн түвшин", "Хэт гүн талбайн зураг (HUDF), биет илрүүлэх программ (5σ)"],
    theory: "Сансарт дурангийн нягтралыг зөвхөн <b>дифракц</b> хязгаарлана: <b>θ = 1.03·λ/D</b> — 2.4 м, 550 нм-т 0.05″. Долгион урт байх тусам дүрс өргөн.<br>Газар дээр агаарын давхаргын хугарлын илтгэгчийн хэлбэлзэл одыг 0.5–2″ хүртэл бүдгэрүүлнэ (<b>seeing</b>, ∝ λ<sup>−0.2</sup>) — 10 м-ийн дуран ч 10 см-ийн дурангаас илүү хурц харахгүй.<br>Бүдэг цэгэн биетийг илрүүлэх: <b>S/N ∝ F·√t / (θ·√B)</b> — дүрс жижиг (θ), тэнгэрийн дэвсгэр B бага байх тусам сайн. Сансарт θ 10–20 дахин жижиг, B 4–1000 дахин бага.<br>Мөн агаар мандал 300 нм-ээс богино хэт ягаан туяаг огт нэвтрүүлэхгүй; хэт улаанд өөрөө гэрэлтэнэ.",
    safety: "Газрын дуранд дасан зохицох оптик хэрэглээгүй гэж үзсэн (орчин үеийн 8–10 м-ийн дуран хэт улаанд түүгээр дифракцийн хязгаарт ойртдог). Тэнгэрийн дэвсгэрийн харьцаа, seeing нь ойролцоо утга. Зураг нь бодит HUDF-ийн хэсэг (0.14″/px) — түүнийг тухайн нөхцлийн одны дүрсээр бүдгэрүүлж, шуугиан нэмсэн; шүүлтүүр бүрд зургийн өөр өнгөний сувгийг ашигласан. Хабблын бодит хэт ягаан дүрс толины нарийн алдаанаас болж онолын хязгаараас арай өргөн. Дэлхийг 1:1000 масштабаар үзүүлэв.",
    steps: ["Хабблын эргэн тойронд нисэж, зүсэлтээр дотор талыг үз: гэрэл үндсэн толь → хоёрдогч толь → төвийн нүх → фокусын хавтгай. Эд анги дээр дарж унш.", "Тойрог замд V шүүлтүүрээр «Зураг авах» товчийг дар: одны FWHM ба илэрсэн галактикийн тоо бүртгэгдэнэ.", "Шүүлтүүрийг сольж 4 долгионы уртад давт: FWHM ∝ λ шулуун гарах уу?", "Байршлыг Мауна Кеа, далайн түвшин болгож ижил хэмжилтийг хий: зураг, FWHM, илэрсэн тоо хэрхэн өөрчлөгдөв?", "Өртөлтийг 1, 10, 100 цаг болгож шуугиан √t-ээр буурахыг ажигла."],
    params: [
      { k: "loc", n: "Дурангийн байршил", opts: Object.keys(HLOC).map((k) => [k, HLOC[k][0]]), v: "orb" },
      { k: "fl", n: "Шүүлтүүр", opts: HFL.map((f) => [f.k, f.n]), v: 0.55 },
      { k: "t", n: "Өртөлт", opts: [[10, "10 цаг"], [1, "1 цаг"], [100, "100 цаг"]], v: 10 },
    ],
    actions: [{ k: "exp", n: "Зураг авах", pri: true, icon: "plus" }, { k: "view", n: "Толь руу ойртох / буцах", icon: "eye" }],
    chart: { x: "Долгионы урт λ, мкм", y: "Одны дүрсийн FWHM, ″", type: "both", logy: true, series: [{ n: "Тойрог зам", c: "#2563eb" }, { n: "Мауна Кеа", c: "#d97706" }, { n: "Далайн түвшин", c: "#e11d48" }] },
    cols: ["Байршил", "λ, нм", "Өртөлт, ц", "FWHM, ″", "1.03·λ/D, ″", "Дэвсгэр", "Илэрсэн биет"],
    reset() { nrow = 0; done.clear(); PF = [new Map(), new Map(), new Map()]; exp = null; lastN = null; baseKey = ""; drawRays(); drawEye(1); home(0); },
    onParam(k) { exp = null; lastN = null; drawRays(); drawEye(1); if (k === "loc") X.step(3); if (k === "t") X.step(4); },
    onAction(k) { if (k === "view") { view = !view; if (view) S.view({ pos: [-0.4, 1.6, 7.5], target: [-0.9, 0.2, 0] }, 1.2, true); else home(1.2); return; } if (!exp) { exp = { t: 0 }; lastN = null; X.step(1); } },
    tick(dt) { if (cardT > 0 && (cardT -= dt) <= 0) drawEye(1); if (!exp) return; exp.t += dt; const u = Math.min(1, exp.t / 2.6); if (u < 1) { if (((exp.t * 8) | 0) !== (((exp.t - dt) * 8) | 0)) drawEye(Math.max(0.02, u * u)); return; }
      exp = null; lastN = trn() ? detect() : 0; drawEye(1); const id = [X.p.loc, X.p.fl, X.p.t].join("/"); if (done.has(id)) { X.note("Энэ тохиргоо хүснэгтэд бий."); return; } done.add(id);
      const f = fwhm() * (1 + 0.02 * SP.gauss(S.rnd)); X.row([lc()[0].split(",")[0], Math.round(fl().k * 1000), th_(), trn() ? +f.toPrecision(3) : "—", +dif().toPrecision(2), "×" + skyK(), lastN]); if (trn()) { const s = X.p.loc === "orb" ? 0 : X.p.loc === "mk" ? 1 : 2; PF[s].set(fl().k, +f.toPrecision(3)); X.plotSet(s, [...PF[s]].sort((a, b) => a[0] - b[0])); } nrow++; if (nrow >= 3) X.step(2);
      if (nrow >= 5) X.result("Тойрог замд одны дүрсийн өргөн <b>λ-тай шууд пропорциональ</b> (1.03·λ/D): 275 нм-т 0.02″, 1.6 мкм-т 0.14″. Газар дээр ижил толь агаарын тогтворгүйдлээс болж 0.5–1.5″ болтол бүдгэрч, долгионы уртаас бараг хамаарахгүй — <b>нягтрал 10–30 дахин муудна</b>. Бүдэг галактикийн гэрэл том толбонд тарж, дээр нь тэнгэрийн дэвсгэр (ялангуяа хэт улаанд) дарах тул илрэх биетийн тоо эрс цөөрнө; хэт ягаанд газраас юу ч харагдахгүй. Өртөлтийг 100 дахин уртасгахад шуугиан ердөө 10 дахин буурна. Иймээс 2.4 м-ийн «жижиг» Хаббл газрын 10 м-ийн дурангуудаас ч гүн, хурц зураг авч чадсан юм."); },
    read() { return [["Дифракцийн хязгаар 1.03λ/D", fmt.num(dif(), 2), "″"], ["Агаарын тогтворгүйдэл", gnd() ? fmt.num(seeing(), 2) : "0", "″"], ["Одны дүрсийн FWHM", fmt.num(fwhm(), 2), "″"], ["Агаарын нэвтрүүлэлт", (trn() * 100).toFixed(0), "%"], ["Шуугиан (харьцангуй)", fmt.num(sigma() / 6, 3), ""], ["Илэрсэн биет", lastN == null ? "—" : lastN, ""]]; },
    busy: () => !!exp,
  };
} };

/* ======================= бүртгэл ======================= */
L.sim("ain", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
