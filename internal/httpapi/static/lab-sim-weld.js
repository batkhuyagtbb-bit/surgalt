/* surgalt.mn — лабораторийн хөдөлгүүр «weld»: гагнуурын процесс бүрийг гараар гүйцэтгэх дадлага (мэргэжлийн болон их сургуулийн гагнуурын технологи).
   mma    — гар нуман гагнуур (SMAW): V ирмэгтэй хавтанд үндэс → дүүргэлт → нүүрний дамжлага; электродыг хайлах хурдаар нь өгч нумын урт, налуу, хурд,
            хэлбэлзлийг гараар барина (гарын чичирхийлэл — Орнштейн–Уленбек); U = U₀ + β·I + k·l, Q = η·U·I/v, хайлах/хуримтлах коэффициент,
            хайлмалын талбай → оёдлын өргөн, нэвтрэлт; шаар, сүв, ирмэг идэгдэл, дутуу хайлалт, нэвт шатах дүрэм; авто харанхуйлах маск (EN 169)
   mig    — MIG/MAG (GMAW): CV эх үүсвэр + утас хайлах тэгшитгэл (WFS = a·I + b·L·I²), RL хэлхээний 25 мкс алхамтай динамик, дусал ургах/салах,
            богино залгааны I²t хумилт → богино залгаа, том дусал, шүршилт, импульс горим; U/I осциллограмм, ×100 удаашруулсан өндөр хурдны камер,
            үсрэлтийн индекс, хайлуулах бүтээмж кг/ц, U–I ажлын цэг, булангийн оёдлын катет
   tig    — TIG (GTAW): DC−/DC+/AC баланс → дулааны хуваарилалт ба оксид цэвэрлэлт, вольфрамын гүйдлийн даац ба үзүүрийн өнцөг, дөрөөгөөр гүйдэл,
            нэмэлт саваа дүрэх хэмнэл (хайрсны алхам), импульс, хуудасны дулаан хуримтлал, нэвт шатах босго, аргоны хамгаалалт → өнгө, тогоон хагарал
   oxy    — хийн гагнуур ба хүчилтөрөгчийн зүсэлт: баллон–редуктор–буцах цохилтын хаалт–хоолой угсрах дараалал (буруу алхмын аюул), савантай усаар
            алдагдал хайх, асаах/унтраах дараалал, O₂/C₂H₂ харьцаа → дөлийн төрөл ба бүсийн T, хошууны дугаар (V = k·s), зүүн/баруун арга, зүсэлт
   plasma — CNC плазм зүсэлт ба keyhole гагнуур: v_max(I, s, хий), керфийн өргөн, ирмэгийн налуу u ба Rz5 (ISO 9013 анги), дроссын цонх, HAZ,
            нумын хүчдэлээр өндөр тохируулах (THC), хуудасны муруйлт, хурдны шатлалт сорил; керф — динамик тууз (drawRange), зүсэлт дуусахад
            эд ангийг ExtrudeGeometry-гээр нэг удаа үүсгэнэ; keyhole индекс K = I / I_k, I_k ≈ 55·t^0.78 (сургалтын утга)
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; гагнаасын хэмжээг мм-ээр тооцож 0.01-ээр үржүүлж байрлуулна.
   Кадр бүрд геометр/материал үүсгэхгүй (оёдлын хайрс, оч, утаа — урьдчилан нөөцөлсөн буфер); канвасыг ≤ 10 Гц-ээр зөвхөн өөрчлөгдөхөд зурна;
   санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална). Нормын тоонуудын зарим нь «сургалтын утга» гэж тэмдэглэгдсэн. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, MM = 0.01; // 1 мм = 0.01 дм
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); l.show(!!s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const mkSeed = () => ((Math.imul(Date.now() >>> 0, 2654435761) ^ Math.floor(performance.now() * 1013)) >>> 0) || 7;
// Орнштейн–Уленбекийн процесс (гарын чичирхийлэл): τ — хамаарлын хугацаа, σ — тогтвортой хазайлт
const ou = (x, R, tau, sig, dt) => x - x / tau * dt + sig * Math.sqrt(2 * dt / tau) * R.g();
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts | buf/n/k, c, w}], {xr, yr, xl, yl, fs, bg, fg, grid}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 18, l = o.l ?? fs * 3.2, b = o.b ?? fs * 2.4, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const [xa, xb] = o.xr, [ya, yb] = o.yr, X0 = x + l, Y0 = y + t;
  const sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600); c.fillStyle = o.fg || "#475569";
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of ticks(xa, xb, o.nx || 5)) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillText(String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#64748b"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    c.strokeStyle = s.c || "#2563eb"; c.lineWidth = s.w || 2.5; c.lineJoin = "round"; c.beginPath();
    if (s.buf) { for (let i = 0; i < s.n; i++) { const xx = sx(s.buf[i * s.st + s.kx]), yy = sy(s.buf[i * s.st + s.ky]); i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } }
    else s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1]))));
    c.stroke();
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.7, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.6, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
// хэвтээ туузан заагч: утга, зөвшөөрөгдөх бүс (ногоон), тэмдэг
function hbar(c, x, y, w, lab, v, a, b, lo, hi, unit) {
  txt(c, lab, x, y, { f: F(20, 700), c: "#cbd5e1" });
  const ok = v >= lo && v <= hi; txt(c, `${nf(v, 1)} ${unit}`, x + w, y, { f: F(22, 800), c: ok ? "#86efac" : "#fca5a5", a: "right" });
  const by = y + 16, bh = 18, sx = (q) => x + clamp((q - a) / (b - a), 0, 1) * w;
  c.fillStyle = "#1e293b"; c.fillRect(x, by, w, bh); c.fillStyle = "rgba(34,197,94,.55)"; c.fillRect(sx(lo), by, Math.max(2, sx(hi) - sx(lo)), bh);
  c.fillStyle = ok ? "#f8fafc" : "#f87171"; c.fillRect(sx(v) - 3, by - 5, 6, bh + 10);
}

/* ---------- GLSL (ES 1.0) ---------- */
const GL_NOISE = "float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y); }\n";
// нум, плазм, дөлийн гэрэлтэх багана: facing-ratio цөм + урсгалын судал + анивчилт; local +y = эх үүсвэрээс холдох тэнхлэг (uv.y 0 → 1)
function glowMat(X, o = {}) {
  return new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uInt: { value: o.int ?? 1 }, uCore: { value: X.col(o.core || "#ffffff") }, uEdge: { value: X.col(o.edge || "#6b8cff") }, uSharp: { value: o.sharp ?? 2.0 }, uJet: { value: o.jet ?? 6.0 }, uFade: { value: o.fade ?? 0.0 }, uFlick: { value: o.flick ?? 0.25 } },
    vertexShader: "varying vec3 vN; varying vec3 vV; varying vec2 vUv;\nvoid main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float uTime, uInt, uSharp, uJet, uFade, uFlick; uniform vec3 uCore, uEdge; varying vec3 vN; varying vec3 vV; varying vec2 vUv;\n" + GL_NOISE +
      "void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float c = pow(f, uSharp);\n" +
      " float n = vn(vec2(vUv.x * 9.0, vUv.y * 7.0 - uTime * uJet)); float fl = 1.0 - uFlick + uFlick * n;\n" +
      " float fade = mix(1.0, pow(clamp(1.0 - vUv.y, 0.0, 1.0), 0.7), uFade);\n" +
      " float a = clamp((0.16 + 0.84 * c) * fl * fade * uInt, 0.0, 1.0);\n" +
      " gl_FragColor = linearToOutputTexel(vec4(mix(uEdge, uCore, c * c), a)); }",
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false });
}
// хайлмал ванн: төвөөс ирмэг рүү цагаан-шар → улбар шар → улаан, эргэлдэх урсгал ба гадаргын долгион; uClean — AC оксид цэвэрлэсэн цайвар хүрээ
function poolMat(X, o = {}) {
  return new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uHeat: { value: 1 }, uClean: { value: 0 }, uHot: { value: X.col(o.hot || "#fff4c8") }, uMid: { value: X.col(o.mid || "#ffad33") }, uRim: { value: X.col(o.rim || "#b4320c") } },
    vertexShader: "varying vec3 vP;\nvoid main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uTime, uHeat, uClean; uniform vec3 uHot, uMid, uRim; varying vec3 vP;\n" + GL_NOISE +
      "void main(){ float r = length(vP.xz); float n = vn(vP.xz * 5.0 + vec2(uTime * 1.9, -uTime * 1.4)) - 0.5;\n" +
      " vec3 c = mix(uHot, uMid, smoothstep(0.05, 0.7, r + 0.3 * n)); c = mix(c, uRim, smoothstep(0.72, 1.0, r));\n" +
      " c *= 0.86 + 0.14 * sin(r * 24.0 - uTime * 11.0); c = mix(c, vec3(0.9, 0.92, 0.95), uClean * smoothstep(0.86, 1.0, r));\n" +
      " gl_FragColor = linearToOutputTexel(vec4(c * uHeat, 1.0)); }",
    toneMapped: false });
}
// оёдлын хайрсны халуун гэрэлтэлт: instance бүрийн aHeat (0…1) → emissive (бараан улаан → улбар шар → цайвар шар)
const HEAT_OBC = (sh) => {
  sh.vertexShader = "attribute float aHeat;\nvarying float vHeat;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvHeat = aHeat;");
  sh.fragmentShader = "varying float vHeat;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n\t{ float hq = clamp(vHeat, 0.0, 1.0); vec3 hc = mix(vec3(0.32, 0.01, 0.0), vec3(1.0, 0.3, 0.02), smoothstep(0.12, 0.6, hq)); hc = mix(hc, vec3(1.0, 0.86, 0.5), smoothstep(0.66, 1.0, hq)); totalEmissiveRadiance += hc * hq * hq * 3.5; diffuseColor.rgb *= 1.0 - 0.65 * hq; }");
};
// гэрлийн цацрагийн (halo) процедур текстур
function haloTex() { const [cv, c] = canvas(128, 128); const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,.75)"); gr.addColorStop(0.45, "rgba(255,255,255,.18)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); return ctex(cv); }
function halo(X, tex, hex) { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, color: X.col(hex), blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.renderOrder = 9; s.raycast = () => {}; X.g.add(s); return s; }

/* ---------- урьдчилан нөөцөлсөн 3D системүүд ---------- */
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _p = T ? new T.Vector3() : null, _s = T ? new T.Vector3() : null;
const _a = T ? new T.Vector3() : null, _b = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, UP = T ? new T.Vector3(0, 1, 0) : null;
// seg(mesh, a, b) — y∈[0,1] геометртэй мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _a.set(bx - ax, by - ay, bz - az); const len = _a.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _a.divideScalar(len)); return m; }
// beads(X, n, o) — оёдлын хайрс (ripple) n ширхэг, мм-ээр (g-ийн координатад) байрлана, шаарын давхаргатай байж болно
function beads(X, n, o = {}) {
  const g = new T.Group(); X.add(g);
  const geo = new T.SphereGeometry(1, 16, 6, 0, TAU, 0, Math.PI / 2);
  const heat = new Float32Array(n), hA = new T.InstancedBufferAttribute(heat, 1); hA.setUsage(T.DynamicDrawUsage); geo.setAttribute("aHeat", hA);
  const m = new T.MeshStandardMaterial({ color: X.col("#ffffff"), metalness: o.m ?? 0.6, roughness: o.r ?? 0.36 }); m.onBeforeCompile = HEAT_OBC;
  const im = new T.InstancedMesh(geo, m, n); im.frustumCulled = false; g.add(im);
  const base = X.col(o.c || "#a3aab2"); for (let i = 0; i < n; i++) im.setColorAt(i, base);
  let slag = null, slagM = null;
  if (o.slag) { slagM = new T.MeshStandardMaterial({ color: X.col(o.slag), roughness: 0.26, metalness: 0.05 }); slag = new T.InstancedMesh(new T.SphereGeometry(1, 12, 5, 0, TAU, 0, Math.PI / 2), slagM, n); slag.frustumCulled = false; g.add(slag); slag.count = 0; }
  im.count = 0;
  const D = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), l: new Float32Array(n), h: new Float32Array(n), w: new Float32Array(n), rx: new Float32Array(n) };
  let cnt = 0, hot0 = 0;
  const put = (mesh, i, kl, dh, kw) => { _e.set(D.rx[i], 0, 0); _q.setFromEuler(_e); _p.set(D.x[i] * MM, D.y[i] * MM, D.z[i] * MM); _s.set(Math.max(1e-4, D.l[i] * kl * MM), Math.max(1e-4, (D.h[i] + dh) * MM), Math.max(1e-4, D.w[i] * kw * MM)); _m4.compose(_p, _q, _s); mesh.setMatrixAt(i, _m4); };
  const B = {
    g, im, slag, slagM, base, get n() { return cnt; }, cap: n,
    // add(x, y, z, хагас урт, өндөр, хагас өргөн, rx, халуун 0…1, өнгө|null, шаартай эсэх) — бүгд мм
    add(x, y, z, hl, hh, hw, rx, h, col, sl) {
      if (cnt >= n) return -1; const i = cnt++;
      D.x[i] = x; D.y[i] = y; D.z[i] = z; D.l[i] = hl; D.h[i] = hh; D.w[i] = hw; D.rx[i] = rx || 0; heat[i] = h;
      put(im, i, 1, 0, 1); im.setColorAt(i, col || base); im.count = cnt; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; hA.needsUpdate = true;
      if (slag) { if (sl) put(slag, i, 1.03, 0.9, 1.05); else { _m4.makeScale(0, 0, 0); slag.setMatrixAt(i, _m4); } slag.count = cnt; slag.instanceMatrix.needsUpdate = true; }
      if (h > 0 && i < hot0) hot0 = i;
      return i;
    },
    tint(i, col) { if (i < 0 || i >= cnt) return; im.setColorAt(i, col); im.instanceColor.needsUpdate = true; },
    slagOff(i) { if (!slag || i < 0 || i >= cnt) return; _m4.makeScale(0, 0, 0); slag.setMatrixAt(i, _m4); slag.instanceMatrix.needsUpdate = true; },
    cool(dt, tau) { let any = false; const k = Math.exp(-dt / tau); for (let i = hot0; i < cnt; i++) { if (heat[i] > 0.003) { heat[i] *= k; any = true; } else { heat[i] = 0; if (i === hot0) hot0++; } } if (any) hA.needsUpdate = true; },
    clear() { cnt = 0; hot0 = 0; im.count = 0; if (slag) slag.count = 0; },
    dispose() { geo.dispose(); m.dispose(); if (slag) { slag.geometry.dispose(); slagM.dispose(); } },
  };
  return B;
}
// particles(X, n, o) — оч (additive) эсвэл утаа (smoke: true) — нэг Points, шейдерээр хэмжээ ба өнгө амьдралаар
function particles(X, n, o = {}) {
  const smoke = !!o.smoke, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), life = new Float32Array(n), ttl = new Float32Array(n).fill(1), size = new Float32Array(n);
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -40;
  const geo = new T.BufferGeometry(), pA = new T.BufferAttribute(pos, 3), lA = new T.BufferAttribute(life, 1), sA = new T.BufferAttribute(size, 1);
  pA.setUsage(T.DynamicDrawUsage); lA.setUsage(T.DynamicDrawUsage); sA.setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", pA); geo.setAttribute("aLife", lA); geo.setAttribute("aSize", sA);
  const mat = new T.ShaderMaterial({
    uniforms: { uPx: { value: 900 }, uMax: { value: smoke ? 96 : 8 }, uHot: { value: X.col(o.hot || "#fff6d5") }, uCold: { value: X.col(o.cold || "#ff4d0d") }, uOp: { value: o.op ?? 1 } },
    vertexShader: "attribute float aLife; attribute float aSize; uniform float uPx, uMax; varying float vL;\nvoid main(){ vL = aLife; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(aSize * uPx / max(0.05, -mv.z) * " + (smoke ? "(1.7 - aLife)" : "(0.35 + 0.65 * aLife)") + ", 0.0, uMax); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uHot, uCold; uniform float uOp; varying float vL;\nvoid main(){ if (vL <= 0.0) discard; vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; float a = 1.0 - r; " +
      (smoke ? "a = a * a * min(1.0, vL * 2.0) * uOp; gl_FragColor = linearToOutputTexel(vec4(mix(uCold, uHot, vL), a)); }" : "a = a * a; gl_FragColor = linearToOutputTexel(vec4(mix(uCold, uHot, vL * vL) * (0.6 + 0.9 * vL), a * smoothstep(0.0, 0.12, vL))); }"),
    transparent: true, depthWrite: false, blending: smoke ? T.NormalBlending : T.AdditiveBlending, toneMapped: false });
  const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = smoke ? 6 : 7; pts.raycast = () => {}; X.g.add(pts);
  let head = 0, act = false;
  return {
    pts, mat,
    emit(x, y, z, vx, vy, vz, t, s) { const i = head; head = (head + 1) % n; const k = i * 3; pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; vel[k] = vx; vel[k + 1] = vy; vel[k + 2] = vz; life[i] = 1; ttl[i] = Math.max(0.05, t); size[i] = s; act = true; },
    // step(dt, floorY(x,z) | число, g (дм/с²), drag (1/с), bounce, attract {x,y,z,k})
    step(dt, floor, g, drag, bounce, at) {
      if (!act) return; let alive = 0; const fd = typeof floor === "function", dk = Math.exp(-drag * dt);
      for (let i = 0; i < n; i++) {
        if (life[i] <= 0) continue; const k = i * 3;
        if (at) { vel[k] += (at.x - pos[k]) * at.k * dt; vel[k + 1] += (at.y - pos[k + 1]) * at.k * dt; vel[k + 2] += (at.z - pos[k + 2]) * at.k * dt; }
        vel[k + 1] -= g * dt; vel[k] *= dk; vel[k + 1] *= dk; vel[k + 2] *= dk;
        pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
        const fy = fd ? floor(pos[k], pos[k + 2]) : floor;
        if (pos[k + 1] < fy && vel[k + 1] < 0) { pos[k + 1] = fy; vel[k + 1] = -vel[k + 1] * bounce; vel[k] *= 0.55; vel[k + 2] *= 0.55; }
        life[i] -= dt / ttl[i]; if (life[i] <= 0) { life[i] = 0; pos[k + 1] = -40; } else alive++;
      }
      act = alive > 0; pA.needsUpdate = true; lA.needsUpdate = true; sA.needsUpdate = true;
    },
    clear() { life.fill(0); for (let i = 0; i < n; i++) pos[i * 3 + 1] = -40; act = false; pA.needsUpdate = true; lA.needsUpdate = true; },
    px(X) { const lowR = isLow(), dpr = Math.min(devicePixelRatio || 1, lowR ? 1.5 : 2); mat.uniforms.uPx.value = X.size().h * dpr / (2 * Math.tan((X.fov || 40) * D2R / 2)); mat.uniforms.uMax.value = (smoke ? 64 : 5) * dpr; },
  };
}
// cable(X, n, r, c) — хоёр цэгийн хооронд унжсан кабель/хоолой (InstancedMesh n сегмент); set(a, b, унжилт) — кадр бүрд матриц л шинэчилнэ
function cable(X, n, r, c, o = {}) {
  const geo = new T.CylinderGeometry(r, r, 1, 8, 1, true); geo.translate(0, 0.5, 0);
  const im = new T.InstancedMesh(geo, X.mat(c, { r: 0.65 }), n); im.frustumCulled = false; X.g.add(im);
  const px = new Float32Array((n + 1) * 3);
  return { mesh: im, set(ax, ay, az, bx, by, bz, sag, dz = 0) {
    for (let i = 0; i <= n; i++) { const s = i / n, q = 4 * s * (1 - s); px[i * 3] = lerp(ax, bx, s); px[i * 3 + 1] = lerp(ay, by, s) - sag * q; px[i * 3 + 2] = lerp(az, bz, s) + dz * q; }
    for (let i = 0; i < n; i++) { const k = i * 3; _a.set(px[k + 3] - px[k], px[k + 4] - px[k + 1], px[k + 5] - px[k + 2]); const len = _a.length() || 1e-6; _q.setFromUnitVectors(UP, _a.divideScalar(len)); _p.set(px[k], px[k + 1], px[k + 2]); _s.set(1, len * 1.02, 1); _m4.compose(_p, _q, _s); im.setMatrixAt(i, _m4); }
    im.instanceMatrix.needsUpdate = true; } };
}
// гагнуурын ширээний ган хавтан (ховилтой)
function table(X, w, d) {
  const g = new T.Group(); const [cv, c] = canvas(512, 256); c.fillStyle = "#4b515a"; c.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(${i % 3 ? 255 : 0},${i % 3 ? 255 : 0},${i % 3 ? 255 : 0},${0.03 + ((i * 37) % 7) * 0.007})`; c.fillRect((i * 97) % 512, (i * 53 + (i >> 4)) % 256, 2 + (i % 3), 2); }
  for (let i = 0; i < 9; i++) { c.fillStyle = "#24282e"; c.fillRect(28 + i * 56, 24, 12, 208); }
  const m = own(X, "#ffffff", { m: 0.55, r: 0.55, map: ctex(cv) });
  const top = new T.Mesh(new T.BoxGeometry(w, 0.12, d), m); top.position.y = 0.06; g.add(top);
  X.tag(top, "Гагнуурын ширээний ган хавтан (ховилтой, газардуулсан)");
  return { g, top: 0.12 };
}
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 0.4;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.2, h + 0.2, 0.08, 0.04, "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.1, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.04, 0.04, y0 + h * 0.5, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.3), 0, -0.14); g.add(leg); const ft = X.box(0.14, 0.04, 0.7, "#475569"); ft.position.set(s * (w / 2 - 0.3), 0, -0.14); g.add(ft); });
  return { g, scr };
}
// хийн баллон (шалан дээр, y = −9): {g, top, wheel}
function bottle(X, hex, label, o = {}) {
  const g = new T.Group(), h = o.h || 13, r = o.r || 0.95, bm = own(X, hex, { m: 0.3, r: 0.42 });
  g.add(X.cyl(r, r, h - r, bm, { seg: 24 }));
  const sh = X.lathe([[r, 0], [r * 0.92, r * 0.42], [r * 0.6, r * 0.82], [r * 0.28, r * 1.0]], bm, { seg: 24 }); sh.position.y = h - r; g.add(sh);
  const nk = X.cyl(0.2, 0.22, 0.55, "#b8862e", { m: 0.8, r: 0.3 }); nk.position.y = h; g.add(nk);
  const wheel = X.cyl(0.34, 0.34, 0.1, "#111827", { r: 0.5, seg: 14 }); wheel.position.y = h + 0.58; g.add(wheel);
  if (label) { const t = X.text(label, { w: 1.3, size: 64, color: o.fg || "#ffffff", bg: o.bg || "rgba(0,0,0,.35)" }); t.position.set(0, h * 0.62, r + 0.015); g.add(t); }
  return { g, top: h + 0.6, wheel };
}

const M = {};

/* ======================= mma — Гар нуман гагнуур (SMAW) ======================= */
// электрод: d — голч, len — урт (мм), I — зөвлөх гүйдлийн муж, ap — хайлах коэфф. (г/(А·ц), саваа), ad — хуримтлах коэфф., lh — бага устөрөгчтэй,
// lmax — порогүй нумын урт / d (сургалтын утга)
const EL = {
  r25: { n: "E6013 рутил Ø2.5", d: 2.5, len: 300, I: [60, 95], ap: 8.5, ad: 7.8, lh: false, coat: "#cdbb8e", slag: "#5b3d24", lmax: 1.6 },
  r32: { n: "E6013 рутил Ø3.2", d: 3.2, len: 350, I: [90, 135], ap: 8.5, ad: 7.8, lh: false, coat: "#cdbb8e", slag: "#5b3d24", lmax: 1.6 },
  r40: { n: "E6013 рутил Ø4.0", d: 4.0, len: 350, I: [120, 180], ap: 8.5, ad: 7.8, lh: false, coat: "#cdbb8e", slag: "#5b3d24", lmax: 1.6 },
  b32: { n: "E7018 суурь (бага устөрөгч) Ø3.2", d: 3.2, len: 350, I: [100, 145], ap: 9.0, ad: 10.2, lh: true, coat: "#8f969c", slag: "#3a332c", lmax: 1.15 },
  b40: { n: "E7018 суурь Ø4.0", d: 4.0, len: 350, I: [140, 200], ap: 9.0, ad: 10.2, lh: true, coat: "#8f969c", slag: "#3a332c", lmax: 1.15 },
};
// EN 169 / ISO 4850: гар нуман гагнуурын шилний зэрэг (сургалтын утга)
const shadeRec = (I) => I < 60 ? 9 : I < 100 ? 10 : I < 160 ? 11 : I < 250 ? 12 : 13;
const SKILL = { nov: { l: 0.55, a: 5, v: 0.14, n: "Анхан шат" }, mid: { l: 0.3, a: 3, v: 0.07, n: "Дунд" }, pro: { l: 0.14, a: 1.5, v: 0.03, n: "Туршлагатай" } };

M.mma = (X) => {
  const P = X.p, LOW = isLow(), EE = () => EL[P.el] || EL.r32;
  const C = 1.5, GAP = 2.0, TB = Math.tan(30 * D2R), LEN = 300, NB = 60, BIN = LEN / NB, STUB = 40, MAXP = 8, SW = 9, SPP = 160;
  const NRIP = LOW ? 900 : 1500, RIP = LOW ? 2.4 : 1.6, XS = -1.5, Y0 = 0.32;
  const SB = new Float32Array(MAXP * SPP * SW), fillA = new Float32Array(NB), passA = new Float32Array(NB);
  const DEF = [[1, "дутуу хайлалт"], [2, "үндэс нэвтрээгүй"], [4, "шаар"], [8, "сүв"], [16, "ирмэг идэгдэл"], [32, "нэвт шатсан"], [128, "холболтын цэг"]];
  const PT = { root: "Үндэс", fill: "Дүүргэлт", cap: "Нүүр" };
  const tP = () => +P.t || 8;
  const Ag = (y) => GAP * y + (y > C ? (y - C) ** 2 * TB : 0);                // y өндөр хүртэлх ховлын талбай, мм²
  const gw = (y) => y <= C ? GAP : GAP + 2 * (y - C) * TB;                       // y өндөр дэх ховлын өргөн, мм
  const yOf = (A) => { const t = tP(); if (A <= Ag(t)) { let a = 0, b = t; for (let k = 0; k < 28; k++) { const m = (a + b) / 2; if (Ag(m) < A) a = m; else b = m; } return (a + b) / 2; } return t + (A - Ag(t)) * 1.5 / (gw(t) + 3); };
  // ---- загвар: нумын шинж, хайлалт, оёдлын хэмжээ ----
  function arc(I0, l, v, ang, weave) {
    const e = EE(), d = e.d, vv = Math.max(0.2, v), ll = Math.max(0.3, l);
    const I = I0 * clamp(1 - 0.012 * (ll - d), 0.88, 1.04);                    // уналттай шинж: нум уртсахад I бага зэрэг буурна
    const U = 12 + 0.04 * I + 2.0 * ll;                                          // U = U₀ + β·I + k·l (сургалтын коэфф.)
    const vm = e.ap * I / 3600 / (7.85e-3 * Math.PI * d * d / 4);              // электрод хайлах хурд, мм/с
    const Pn = 0.8 * U * I, Q = Pn / vv / 1000;                                  // η = 0.8 (EN 1011-1), кЖ/мм
    const Ad = e.ad * I / 3600 / (7.85e-3 * vv);                                // хуримтлагдсан металлын огтлол, мм²
    const Ab = Math.max(0.4, 0.21 * Pn / (vv * 10.5) - 0.35 * Ad);              // хайлсан үндсэн металл, мм² (E_m ≈ 10.5 Ж/мм³)
    const fa = Math.pow(Math.cos(clamp(Math.abs(ang) - 5, 0, 70) * D2R), 1.5);
    const asp = clamp(0.62 * Math.sqrt(I / 120) * Math.pow(3 / ll, 0.3) * fa, 0.2, 1.05);
    const Wm = Math.sqrt(8 * Ab / (Math.PI * asp)), p = asp * Wm / 2;
    const W = Math.max(Wm, d + 1.1 * ll) + weave * 0.85;
    return { I, U, vm, Q, Ad, Ab, Wm, W, p, asp, l: ll, v: vv, ang: 0, wa: 0 };
  }
  const vWin = () => { const e = EE(), k = e.ad * +P.I / 3600 / 7.85e-3, hiA = +P.weave > 0 ? 24 : 18; return [k / hiA, k / 8]; }; // дамжлагын огтлол 8…18(24) мм²

  /* ---- 3D ---- */
  const tab = table(X, 4.4, 2.9); X.add(tab.g, 0, 0, 0);
  [-0.72, 0.72].forEach((z) => X.add(X.box(3.2, 0.2, 0.2, "#475569", { m: 0.6, r: 0.45 }), 0, tab.top, z));
  const plM = own(X, "#6d7682", { m: 0.55, r: 0.48 }), bvM = own(X, "#aab2bc", { m: 0.75, r: 0.3 }); plM.userData.shared = bvM.userData.shared = true;
  let plates = null;
  function buildPlates() {
    if (plates) kill(plates);
    plates = new T.Group(); const t = tP(); X.add(plates, 0, Y0, 0);
    [1, -1].forEach((s) => {
      const S = new T.Shape(); S.moveTo(s * GAP / 2, 0); S.lineTo(s * (GAP / 2 + 100), 0); S.lineTo(s * (GAP / 2 + 100), t); S.lineTo(s * (GAP / 2 + (t - C) * TB), t); S.lineTo(s * GAP / 2, C); S.closePath();
      const geo = new T.ExtrudeGeometry(S, { depth: LEN, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(LEN / 2, 0, 0); geo.scale(MM, MM, MM);
      const m = new T.Mesh(geo, [bvM, plM]); m.castShadow = m.receiveShadow = true; plates.add(m);
      X.tag(m, `Сорилын хавтан S235, ${t} мм — V ирмэг 60°, мохоо ${C} мм, завсар ${GAP} мм`);
    });
  }
  buildPlates();
  const BD = beads(X, NRIP, { c: "#a7aeb6", slag: EE().slag }); BD.g.position.set(XS, Y0, 0);
  const cBase = BD.base, cPor = X.col("#59606a"), cSlag = X.col("#7a6450"), cBT = X.col("#16191d"), cCrat = X.col("#7f868f");
  // газардуулгын хавчаар
  const gc = new T.Group(); X.add(gc, 1.42, Y0 + 0.13, 0.86); gc.add(X.box(0.32, 0.08, 0.16, "#b45309", { m: 0.6, r: 0.4 })); const gj = X.box(0.12, 0.2, 0.18, "#9a3412", { m: 0.5 }); gj.position.set(0.1, -0.1, 0); gc.add(gj);
  X.tag(gc, "Газардуулгын (буцах гүйдлийн) хавчаар — хавтанд ойр, цэвэр гадаргуунд");
  // тэжээл үүсгүүр (инвертор)
  const src = X.device({ w: 1.3, h: 1.05, d: 1.7, color: "#1d4ed8", screen: { w: 0.86, h: 0.36, y: 0.74, px: 300, bg: "#06140c", fg: "#7dffb2" }, knobs: [[-0.32, 0.3], [0.32, 0.3]], label: "MMA 200" });
  X.add(src.g, 3.25, 0, -0.55, -0.45); X.tag(src.g, "Инвертор тэжээл үүсгүүр (уналттай шинж, CC) — гүйдлийг тохируулна, «−» туйл хавтанд");
  const elC = cable(X, 14, 0.035, "#111827");
  X.add(X.tube([[1.5, Y0 + 0.17, 0.86], [2.0, 0.1, 1.3], [2.8, 0.1, 0.9], [3.05, 0.3, 0.2]], 0.035, "#111827"));
  // электрод баригч, электрод
  const eg = new T.Group(); X.add(eg);
  const coatM = own(X, EE().coat, { r: 0.85, e: "#ff3d12", ei: 0 }), coreM = X.mat("#9ca3af", { m: 0.85, r: 0.3 });
  const coat = X.cyl(1, 1, 1, coatM, { seg: 12 }), core = X.cyl(1, 1, 1, coreM, { seg: 10 }); eg.add(coat, core);
  const hold = new T.Group(); eg.add(hold);
  hold.add(X.rbox(0.17, 0.2, 0.15, 0.03, "#111827", { r: 0.5 }));
  const hnd = X.cyl(0.075, 0.095, 1.0, "#7f1d1d", { r: 0.55, seg: 14 }); hnd.rotation.x = 1.15; hnd.position.y = 0.12; hold.add(hnd);
  const hEnd = new T.Object3D(); hEnd.position.set(0, 0.12 + Math.cos(1.15) * 1.0, Math.sin(1.15) * 1.0); hold.add(hEnd);
  X.tag(coat, "Бүрээстэй электрод — бүрээс нь хамгаалах хий ба шаар үүсгэнэ");
  // нум, гэрэл, ванн, оч, утаа
  const hTex = haloTex();
  const arcM = glowMat(X, { core: "#f7f9ff", edge: "#7d8cff", sharp: 1.5, jet: 9, flick: 0.35 }); const arcG = new T.CylinderGeometry(0.55, 1, 1, 20, 4, true); arcG.translate(0, 0.5, 0);
  const arcMesh = new T.Mesh(arcG, arcM); arcMesh.renderOrder = 8; arcMesh.visible = false; X.g.add(arcMesh);
  const hal = halo(X, hTex, "#e3ebff"); hal.visible = false;
  const light = new T.PointLight(X.col("#dbe6ff"), 0, 7, 2); X.g.add(light);
  const poolM = poolMat(X), pool = new T.Mesh(new T.SphereGeometry(1, 24, 8, 0, TAU, 0, Math.PI / 2), poolM); pool.visible = false; pool.renderOrder = 2; X.g.add(pool);
  const SP = particles(X, LOW ? 500 : 1400, {}), SM = particles(X, LOW ? 120 : 220, { smoke: true, hot: "#e7e5e4", cold: "#a8a29e", op: 0.42 });
  // маск, утаа соруулагч, шаар цохигч алх, сойз, термопенал, хяналтын самбар
  const mask = new T.Group(); X.add(mask, -2.95, 0, 1.15, 0.6);
  const shell = X.sphere(0.5, "#1f2937", { seg: 20, r: 0.45 }); shell.scale.set(0.82, 1.0, 0.7); shell.position.y = 0.42; mask.add(shell);
  const lens = X.box(0.4, 0.2, 0.05, own(X, "#14532d", { r: 0.1, m: 0.3, e: "#052e16", ei: 0.4 })); lens.position.set(0, 0.5, 0.33); mask.add(lens);
  X.tag(mask, "Авто харанхуйлах маск (EN 379) — дарж маскаар харах/харахгүй", () => { X.setParam("mask", !P.mask); hudSync(); });
  const ext = X.tube([[-2.2, 0, -2.95], [-2.2, 2.6, -2.8], [-1.7, 2.75, -2.0], [-1.25, 2.05, -1.35]], 0.09, "#f59e0b", { seg: 40 }); X.g.add(ext);
  const noz = X.cyl(0.34, 0.12, 0.42, "#f59e0b", { side: 2 }); noz.position.set(-1.2, 2.0, -1.3); noz.rotation.set(Math.PI - 0.6, 0, 0.5); X.g.add(noz);
  X.tag(noz, "Орон нутгийн утаа соруулагч — дарж асаах/унтраах", () => X.setParam("fume", !P.fume));
  const ham = new T.Group(); X.add(ham, 0.9, tab.top, 1.15, 0.3); const hh1 = X.cyl(0.03, 0.03, 0.55, "#92400e"); hh1.rotation.z = Math.PI / 2; hh1.position.y = 0.04; ham.add(hh1);
  const hh2 = X.box(0.05, 0.05, 0.3, "#4b5563", { m: 0.8 }); hh2.position.set(0.27, 0.015, 0); ham.add(hh2); X.tag(ham, "Шаар цохигч алх");
  const brush = new T.Group(); X.add(brush, 1.55, tab.top, 1.0, -0.2); brush.add(X.box(0.5, 0.05, 0.1, "#b45309")); const bri = X.box(0.32, 0.06, 0.1, "#9ca3af", { m: 0.6 }); bri.position.set(0.05, -0.04, 0); brush.add(bri); X.tag(brush, "Ган сойз");
  const pen = X.add(X.cyl(0.3, 0.3, 1.4, "#374151", { m: 0.4, r: 0.5 }), -3.3, 0, -0.5); X.tag(pen, "Электродын термопенал: E7018-ыг 350 °C-д 2 ц хатааж, 100–150 °C-д хадгална");
  const brd = board(X, 2.5, 1.56, { px: 1024, y: 0.3 }); X.add(brd.g, -2.75, 0, -1.75, 0.38); X.tag(brd.g, "Гагнуурчны хяналтын дэлгэц: нумын урт, хурд, налуу, гүйдэл, холбоосын огтлол");
  X.label("Тэжээл үүсгүүр", [3.25, 1.35, -0.55]); X.label("Хяналтын дэлгэц", [-2.75, 2.15, -1.75]); X.label("Утаа соруулагч", [-1.2, 2.45, -1.3]);
  const lblS = X.label("", [0.2, 1.05, 0.5], { cls: "big" }); lblS.show(false);
  // маскийн харагдац (HUD): нум асахад шил харанхуйлж, зөвхөн нум ба ванны орчим ногоон «цонх»-оор харагдана
  const hud = X.hud(""); hud.style.display = "none";
  const hudT = document.createElement("div"); hudT.style.cssText = "position:absolute;left:50%;bottom:10px;transform:translateX(-50%);padding:4px 10px;border-radius:8px;background:rgba(0,0,0,.6);color:#bbf7d0;font:600 13px Manrope,system-ui,sans-serif;white-space:normal;max-width:90%;width:max-content;text-align:center;box-sizing:border-box"; hud.append(hudT);
  const BF = typeof CSS !== "undefined" && CSS.supports && (CSS.supports("backdrop-filter", "brightness(1)") || CSS.supports("-webkit-backdrop-filter", "brightness(1)"));
  const follow = (d) => { if (P.follow) X.look([ax, ay + 0.05, az], d); };

  /* ---- төлөв ---- */
  let st = "idle", x = 0, Le = EE().len, lb = 0, l = 0, feed = 0, tStr = 0, tStk = 0, acc = 0, seed = mkSeed(), R = rng(seed), RV = rng(seed ^ 0x5bd1e995);
  let nl = 0, na = 0, nv = 0, nw = 0, wph = 0, lastRip = -9, lastSmp = -9, pass = null, passes = [], slagLeft = false, chip = null, done = false, cur = arc(+P.I || 110, 3.2, 2.5, 15, 0), glowT = 0, safe = { mask: 0, fume: 0, shade: 0 };
  const g8 = gate(8), g2 = gate(2), g10 = gate(10), g15 = gate(15), g4 = gate(3);
  const floorF = (px, pz) => Math.abs(pz) < 1.03 && Math.abs(px) < 1.52 ? Y0 + tP() * MM : Math.abs(pz) < 1.45 && Math.abs(px) < 2.2 ? tab.top : 0;
  const curPassType = () => { const k = passes.length; if (k === 0) return "root"; let mn = Infinity; for (let i = 0; i < NB; i++) mn = Math.min(mn, fillA[i]); return mn + 0.7 * EE().ad * +P.I / 3600 / (7.85e-3 * Math.max(0.5, +P.v)) >= Ag(tP()) ? "cap" : "fill"; };
  const surfY = (xx) => { const bi = clamp(Math.floor(xx / BIN), 0, NB - 1); return yOf(Math.max(fillA[bi], passA[bi])); };
  function newPass() {
    if (passes.length >= MAXP) { X.note("Дамжлагын дээд тоо хүрсэн — «Шинэ хавтан»", true); return false; }
    pass = { k: passes.length, type: curPassType(), n: 0, rst: 0, sI: 0, sU: 0, sV: 0, sL: 0, sQ: 0, sW: 0, sW2: 0, sP: 0, f: 0, fc: new Uint16Array(8), yA: 0, yB: 0, el: P.el, slag0: slagLeft };
    let s = 0; for (let i = 0; i < NB; i++) s += yOf(fillA[i]); pass.yA = pass.k === 0 ? 0 : s / NB;
    passA.fill(0); x = 0; lastRip = -9; lastSmp = -9; X.plotClear();
    if (slagLeft) X.note("Өмнөх дамжлагын шаарыг цэвэрлээгүй — шинэ дамжлагад шаар орно!", true);
    return true;
  }
  function sample(r) {
    const e = EE(), t = tP(), bi = clamp(Math.floor(x / BIN), 0, NB - 1), k = pass.k, type = pass.type;
    passA[bi] = Math.max(passA[bi], fillA[bi] + r.Ad);
    const y0 = k === 0 ? 0 : yOf(fillA[bi]), y1 = yOf(fillA[bi] + r.Ad);
    let f = 0; const gww = gw(Math.min(y1, t)), wav = +P.weave;
    if (k === 0) { const rp = r.p / (C + 0.25 * GAP); if (rp < 1) f |= 2; if (rp > 1.6 + 0.05 * (t - 6) || (t <= 6 && r.Q > 1.25)) f |= 32; }
    else { if (r.p * 0.6 < 0.5 || r.Wm + wav < 0.8 * gww) f |= 1; }
    if (Math.abs(r.wa) > 12 && k > 0) f |= 1;
    if (r.I < e.I[0] - 8 && r.p < 1.0) f |= 1;
    if (pass.slag0 || (r.ang < -3 && r.v < 2.2) || (k > 0 && r.I < e.I[0] - 5)) f |= 4;
    if (r.l > e.lmax * e.d || (e.lh && !P.dry)) f |= 8;
    if (type === "cap" || y1 > t) { const u = 0.06 * (r.I - e.I[1]) + 0.22 * (r.l - 1.3 * e.d) + 0.18 * (r.v - 4.5) + (wav > 0 ? 0.04 * wav * (r.v - 2) : 0); if (u > 0.5) f |= 16; }
    if (pass.rstAt != null && x - pass.rstAt < 6) { f |= 128; if (e.lh) f |= 8; }
    const o = (k * SPP + Math.min(pass.n, SPP - 1)) * SW;
    SB[o] = x; SB[o + 1] = r.l; SB[o + 2] = r.W; SB[o + 3] = r.p; SB[o + 4] = r.Q; SB[o + 5] = f; SB[o + 6] = y0; SB[o + 7] = y1; SB[o + 8] = Math.max(r.W, gww + 0.8) / 2;
    if (pass.n < SPP) pass.n++;
    pass.sI += r.I; pass.sU += r.U; pass.sV += r.v; pass.sL += r.l; pass.sQ += r.Q; pass.sW += r.W; pass.sW2 += r.W * r.W; pass.sP += r.p; pass.f |= f;
    for (let b = 0; b < 8; b++) if (f & (1 << b)) pass.fc[b]++;
    X.plot(0, x, r.l); X.plot(1, x, r.W); X.plot(2, x, r.p);
  }
  // ripple(o, heat, slag, x, k) — o: дээжийн офсет (SB), k — дамжлагын дугаар (0 — үндэс: доод талын нэвтрэлтийн овгортой)
  function ripple(o, h, sl, xx, k) {
    const t = tP(), y0 = SB[o + 6], y1 = SB[o + 7], hw = SB[o + 8], f = SB[o + 5], cap = y1 > t;
    const col = f & 32 ? cBT : f & 8 ? cPor : f & 4 ? cSlag : cBase;
    const base = Math.max(0, y0 - 0.2), hgt = Math.max(0.3, y1 - base + (cap ? 0.15 : 0.35));
    BD.add(xx, base, 0, RIP * 2.3, hgt, cap ? hw : Math.min(hw, (gw(y1) + 0.9) / 2), 0, h, col, sl);
    if (k === 0 && !(f & 2)) { const rp = SB[o + 3] / (C + 0.25 * GAP); if (rp >= 1) BD.add(xx, 0, 0, RIP * 2.3, clamp((rp - 1) * 2.2 + 0.4, 0.3, 3), (GAP + 1.4) / 2, Math.PI, h * 0.7, f & 32 ? cBT : cBase, false); }
  }
  function strike() {
    if (done) { X.note("Холбоос бүрэн гагнагдсан — «Шинэ хавтан» товчоор дахин эхлүүлнэ"); return; }
    if (chip) return;
    if (Le <= STUB + 5) { X.note("Электрод дууссан — «Электрод солих»", true); return; }
    if (!pass && !newPass()) return;
    else if (pass.n > 0) { pass.rst++; pass.rstAt = x; }
    st = "strike"; tStr = 0; lb = EE().d * 1.5; X.step(0);
    if (!P.mask) { safe.mask++; X.note("Маскгүйгээр нум руу харахыг хориглоно — нүдний цахилгаан түлэгдэл (фотокератит)!", true); }
    else if (+P.shade < shadeRec(+P.I) - 1) { safe.shade++; X.note(`Шил хэт цайвар: DIN ${P.shade} < зөвлөмж ${shadeRec(+P.I)} — нүдэнд хортой`, true); }
    if (!P.fume) safe.fume++;
    if (P.mask && P.fume) X.step(1);
    X.act("weld", { n: "Зогсоох (нум таслах)", icon: "stop" });
    ax = XS + x * MM; ay = Y0 + surfY(x) * MM; az = 0; follow(2.7);
    for (let i = 0; i < 40; i++) burst();
  }
  function stopArc(msg, bad) {
    if (st === "weld" && pass) { const o = (pass.k * SPP + Math.max(0, pass.n - 1)) * SW; if (pass.n) BD.add(x, Math.max(0, SB[o + 7] - 0.4), 0, 2.4, 0.5, SB[o + 8] * 0.8, 0, 0.9, cCrat, true); }
    st = "idle"; glowT = 1; X.act("weld", { n: pass && pass.n ? "Нум асааж үргэлжлүүлэх" : "Нум асааж гагнах", icon: "play" }); if (msg) X.note(msg, bad);
  }
  function finishPass() {
    const p = pass, n = Math.max(1, p.n), t = tP();
    for (let i = 0; i < NB; i++) fillA[i] = Math.max(fillA[i], passA[i]);
    let s = 0; for (let i = 0; i < NB; i++) s += yOf(fillA[i]); p.yB = s / NB;
    const W = p.sW / n, cv = Math.sqrt(Math.max(0, p.sW2 / n - W * W)) / Math.max(0.1, W), fr = (b) => p.fc[b] / n;
    p.score = Math.round(clamp(100 - 60 * fr(5) - 45 * fr(1) - 40 * fr(0) - 35 * fr(2) - 30 * fr(3) - 20 * fr(4) - 6 * p.rst - 120 * Math.max(0, cv - 0.06), 0, 100));
    const defs = DEF.filter(([b]) => p.f & b).map(([b, nm]) => `${nm} ${Math.round(p.fc[Math.log2(b)] / n * 100)}%`);
    X.row([String(p.k + 1), PT[p.type], EL[p.el].n, nf(p.sI / n, 0), nf(p.sU / n, 1), nf(p.sV / n, 2), nf(p.sL / n, 1), nf(p.sQ / n, 2), nf(W, 1), nf(p.sP / n, 2), defs.join(", ") || "—", String(p.score)]);
    passes.push(p); pass = null; slagLeft = true; st = "idle";
    X.act("weld", { n: "Нум асааж гагнах", icon: "play" }); X.step(p.k === 0 ? 3 : 5); X.step(6);
    let mn = Infinity; for (let i = 0; i < NB; i++) mn = Math.min(mn, yOf(fillA[i]));
    if (mn >= t + 0.3) { done = true; summary(); }
    else X.result(`<b>${p.k + 1}-р дамжлага (${PT[p.type]}) дууслаа — оноо ${p.score}/100.</b> Q = ${nf(p.sQ / n, 2)} кЖ/мм, W = ${nf(W, 1)} мм (жигд бус байдал ${nf(cv * 100, 0)} %), p = ${nf(p.sP / n, 1)} мм. ${defs.length ? "Согог: " + defs.join(", ") + "." : "Согоггүй."} Ховил ${nf(clamp(mn / t, 0, 1) * 100, 0)} % дүүрсэн. <b>Дараагийн дамжлагын өмнө шаарыг цэвэрлэ.</b>`);
  }
  function summary() {
    const sc = passes.reduce((a, p) => a + p.score, 0) / passes.length, Qt = passes.reduce((a, p) => a + p.sQ / Math.max(1, p.n), 0);
    let mx = 0; for (let i = 0; i < NB; i++) mx = Math.max(mx, yOf(fillA[i]) - tP());
    const sf = Math.max(0, 100 - 25 * safe.mask - 10 * safe.shade - 10 * safe.fume);
    X.result(`<b>Холбоос бүрэн гагнагдлаа: ${passes.length} дамжлага, дундаж оноо ${nf(sc, 0)}/100, аюулгүй ажиллагаа ${sf}/100.</b> Дулааны оруулгын нийлбэр ${nf(Qt, 2)} кЖ/мм; нүүрний овгор ${nf(mx, 1)} мм${mx > 3 ? " (хэт өндөр)" : ""}. ` +
      passes.map((p) => `${p.k + 1}. ${PT[p.type]} — ${p.score}`).join(" · ") + `. ${sc >= 80 ? "Шалгалтын хавтанд тэнцэх түвшин (визуал үзлэгээр)." : "Согогтой дамжлагуудын нумын урт, хурд, налууг дахин барьж давтана уу."}`);
    X.step(6);
  }
  function burst() { const s = 12 + RV() * 26, a = RV() * TAU, el = 0.25 + RV() * 1.1; SP.emit(ax, ay + 0.01, az, Math.cos(a) * Math.cos(el) * s, Math.sin(el) * s, Math.sin(a) * Math.cos(el) * s, 0.4 + RV() * 0.8, 0.022 + RV() * 0.022); }
  let ax = XS, ay = Y0, az = 0;   // нумын цэг (дм)
  function stick() { st = "stuck"; tStk = 0; X.act("weld", { n: "Электродыг мушгиж салгах", icon: "zap" }); X.note("Электрод наалдлаа (нумын урт → 0): гүйдэл богино залгаагаар гүйж электрод улайна — мушгиж салга", true); }
  function step(h) {
    const e = EE(), sk = SKILL[P.skill] || SKILL.mid, dk = P.mask && +P.shade > shadeRec(+P.I) + 1 ? 1.6 : 1;
    nl = ou(nl, R, 0.45, sk.l * dk, h); na = ou(na, R, 0.8, sk.a * dk, h); nv = ou(nv, R, 0.9, sk.v * dk, h); nw = ou(nw, R, 0.8, sk.a * dk, h);
    if (st === "strike") { tStr += h; if (tStr >= 0.35) { st = "weld"; X.step(2); } return; }
    if (st === "stuck") { tStk += h; return; }
    if (st !== "weld") return;
    const ang = +P.ang + na, wa = +P.wa + nw, v = Math.max(0.2, +P.v * (1 + nv));
    l = lb + nl;
    const r = arc(+P.I, l, v, ang, +P.weave); r.ang = ang; r.wa = wa; cur = r;
    feed = P.ctl === "assist" ? Math.max(0, r.vm + 2.5 * (lb - +P.l)) : +P.feed;
    lb += (r.vm - feed) * h; Le -= r.vm * h;
    if (l < 0.35) { stick(); return; }
    if (l > 2.4 * e.d + 2) { stopArc(`Нум тасарлаа — нумын урт ${nf(l, 1)} мм > ${nf(2.4 * e.d + 2, 1)} мм. Электродыг хайлах хурдаар нь (${nf(r.vm, 1)} мм/с) доош өгөх ёстой.`, true); return; }
    if (Le <= STUB) { stopArc("Электрод дууслаа (үлдэгдэл 40 мм) — «Электрод солих»", true); return; }
    x += v * h; wph += h * 1.4 * TAU;
    if (x - lastSmp >= 2) { lastSmp = x; sample(r); }
    if (x - lastRip >= RIP && pass.n) { lastRip = x; ripple((pass.k * SPP + pass.n - 1) * SW, 1, true, x, pass.k); }
    if (x >= LEN) finishPass();
  }
  function hudSync() {
    hud.style.display = P.mask ? "" : "none"; if (!P.mask) return;
    const on = st === "weld" || st === "strike", dn = +P.shade, rec = shadeRec(+P.I);
    const f = on ? `brightness(${clamp(1.05 - (dn - 9) * 0.1, 0.55, 1.1)}) contrast(1.5) sepia(1) hue-rotate(58deg) saturate(2.6)` : "sepia(.7) hue-rotate(58deg) saturate(1.4) brightness(.82)";
    if (BF) { hud.style.backdropFilter = f; hud.style.webkitBackdropFilter = f; }
    const pr = on ? X.project(_p.set(ax, ay, az)) : null;
    if (on && !pr) return; // рендерер бэлэн биш / үзэгдэл хаагдсан
    if (on) { const r0 = clamp(95 - (dn - rec) * 24, 22, 170) * (0.75 + cur.I / 420);
      hud.style.background = `radial-gradient(circle at ${nf(pr.x, 0)}px ${nf(pr.y, 0)}px, rgba(0,0,0,0) 0px, rgba(0,0,0,0) ${nf(r0 * 0.4, 0)}px, rgba(2,16,6,.86) ${nf(r0, 0)}px, rgba(0,4,1,.97) ${nf(r0 * 2.3, 0)}px)`; }
    else hud.style.background = BF ? "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,.85) 100%)" : "radial-gradient(ellipse at center, rgba(6,40,16,.3) 55%, rgba(0,0,0,.85) 100%)";
    hudT.textContent = on ? `Шил DIN ${dn} (зөвлөмж ${rec})${dn < rec - 1 ? " — хэт цайвар!" : dn > rec + 1 ? " — хэт бараан, ванн бүдэг" : ""} · I = ${nf(cur.I, 0)} А` : "Авто харанхуйлах шил: цайвар төлөв (DIN 4)";
  }
  function drawBoard() {
    brd.scr.set((c, W, H) => {
      const e = EE(), t = tP(); c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "ГАГНУУРЧНЫ ХЯНАЛТ · MMA", 26, 36, { f: F(30, 800), c: "#93c5fd" });
      const sTx = st === "weld" ? "НУМ АСААЛТТАЙ" : st === "strike" ? "НУМ АСААЖ БАЙНА" : st === "stuck" ? "ЭЛЕКТРОД НААЛДСАН" : chip ? "ШААР ЦЭВЭРЛЭЖ БАЙНА" : done ? "ХОЛБООС ДУУССАН" : "ЗОГСОЛТ";
      txt(c, sTx, W - 26, 36, { f: F(24, 800), c: st === "stuck" ? "#f87171" : st === "weld" ? "#fde68a" : "#cbd5e1", a: "right" });
      const bw = W * 0.5, vw = vWin(), on = st === "weld";
      hbar(c, 26, 92, bw, "Нумын урт l, мм", on ? l : lb, 0, 12, 0.6 * e.d, e.lmax * e.d, "мм");
      hbar(c, 26, 160, bw, "Явах хурд v, мм/с", on ? cur.v : +P.v, 0, 9, vw[0], vw[1], "мм/с");
      hbar(c, 26, 228, bw, "Налуу (ар тийш +), °", on ? cur.ang : +P.ang, -30, 45, 8, 25, "°");
      hbar(c, 26, 296, bw, `Гүйдэл I, А (${e.n})`, on ? cur.I : +P.I, 0, 220, e.I[0], e.I[1], "А");
      hbar(c, 26, 364, bw, "Электрод: хайлах ↔ өгөх хурд, мм/с", on ? feed : +P.feed, 0, 12, cur.vm - 0.4, cur.vm + 0.4, "мм/с");
      txt(c, `Q = ${nf(on ? cur.Q : arc(+P.I, +P.l, +P.v, +P.ang, +P.weave).Q, 2)} кЖ/мм · электрод ${nf(Le, 0)} мм · дамжлага ${passes.length + (pass ? 1 : 0)} (${PT[pass ? pass.type : curPassType()]})`, 26, 432, { f: F(21, 700), c: "#e2e8f0" });
      // холбоосын хөндлөн огтлол
      const ox = W * 0.58, oy = 80, ow = W * 0.39, oh = H - 150, sc = Math.min(ow / (t * 3.4 + 12), oh / (t + 8)), cx = ox + ow / 2, by = oy + 30 + (t + 3) * sc;
      const X2 = (z) => cx + z * sc, Y2 = (y) => by - y * sc;
      txt(c, `Огтлол (тооцоо) · ${t} мм, V 60°`, ox, oy, { f: F(20, 700), c: "#cbd5e1" });
      [1, -1].forEach((s) => { c.fillStyle = "#64748b"; c.beginPath(); c.moveTo(X2(s * GAP / 2), Y2(0)); c.lineTo(X2(s * (GAP / 2 + t * 1.6 + 3)), Y2(0)); c.lineTo(X2(s * (GAP / 2 + t * 1.6 + 3)), Y2(t)); c.lineTo(X2(s * (GAP / 2 + (t - C) * TB)), Y2(t)); c.lineTo(X2(s * GAP / 2), Y2(C)); c.closePath(); c.fill(); });
      const PC = ["#f59e0b", "#38bdf8", "#a78bfa", "#34d399", "#f472b6", "#fbbf24", "#60a5fa", "#4ade80"];
      const all = pass ? passes.concat([pass]) : passes;
      all.forEach((p, i) => {
        const ya = i === 0 ? 0 : all[i - 1].yB || p.yA, yb = p === pass ? (() => { let s = 0, n = 0; for (let q = 0; q < NB; q++) if (passA[q] > 0) { s += yOf(passA[q]); n++; } return n ? s / n : ya; })() : p.yB;
        if (yb <= ya) return; c.fillStyle = PC[i % 8]; c.globalAlpha = p === pass ? 0.65 : 0.9; c.beginPath();
        const steps = 10; for (let k = 0; k <= steps; k++) { const y = ya + (Math.min(yb, t) - ya) * k / steps; c.lineTo(X2(-gw(y) / 2 - 0.3), Y2(y)); }
        if (yb > t) { const wt = gw(t) / 2 + 1.2; c.lineTo(X2(-wt), Y2(t)); c.quadraticCurveTo(X2(0), Y2(t + 2 * (yb - t)), X2(wt), Y2(t)); }
        for (let k = steps; k >= 0; k--) { const y = ya + (Math.min(yb, t) - ya) * k / steps; c.lineTo(X2(gw(y) / 2 + 0.3), Y2(y)); }
        c.closePath(); c.fill(); c.globalAlpha = 1;
        if (i === 0 && p.n) { const pr = p.sP / Math.max(1, p.n) / (C + 0.25 * GAP); if (pr >= 1) { c.fillStyle = PC[0]; c.beginPath(); c.ellipse(X2(0), Y2(0), (GAP / 2 + 0.7) * sc, Math.min(3, (pr - 1) * 2.2 + 0.4) * sc, 0, 0, Math.PI); c.fill(); } }
      });
      txt(c, all.length ? all.map((p, i) => `${i + 1}:${PT[p.type][0]}${p.score != null ? " " + p.score : ""}`).join("  ") : "Дамжлага хийгдээгүй", ox, H - 40, { f: F(20, 700), c: "#e2e8f0" });
    });
  }
  function rebuild() {
    BD.clear(); BD.slagM.color.copy(X.col(EE().slag));
    const all = pass ? passes.concat([pass]) : passes;
    all.forEach((p) => { for (let i = 0; i < p.n; i++) { const o = (p.k * SPP + i) * SW; ripple(o, 0, p === pass || (p === passes[passes.length - 1] && slagLeft), SB[o], p.k); } });
  }
  function resetJoint() {
    st = "idle"; x = 0; Le = EE().len; lb = 0; l = 0; passes = []; pass = null; slagLeft = false; chip = null; done = false; fillA.fill(0); passA.fill(0); glowT = 0;
    safe = { mask: 0, fume: 0, shade: 0 }; BD.clear(); SP.clear(); SM.clear(); X.plotClear(); X.result(null);
    X.act("weld", { n: "Нум асааж гагнах", icon: "play" });
  }

  const I = {
    title: "Гар нуман гагнуур (MMA/SMAW): V ирмэгтэй хавтанг олон дамжлагаар гагнах дадлага",
    goal: "Бүрээстэй электродоор 6–12 мм-ийн V ирмэгтэй хавтанг <b>үндэс → дүүргэлт → нүүрний</b> дамжлагаар гагнана. Электрод хайлах хурдтай тэнцүү хурдаар доош өгч <b>нумын уртыг ≈ d</b>, <b>налууг 10–20° ар тийш</b>, <b>явах хурдыг</b> тогтмол барьж, гүйдэл, хурдаас <b>дулааны оруулга Q = η·U·I/v</b>, оёдлын өргөн, нэвтрэлт хэрхэн өөрчлөгдөж, ямар согог (шаар, сүв, ирмэг идэгдэл, дутуу хайлалт, нэвт шатах) үүсэхийг судална.",
    kit: ["Инвертор тэжээл үүсгүүр (CC, 10–200 А), электрод баригч, газардуулгын хавчаар", "Электрод E6013 (рутил) Ø2.5/3.2/4.0, E7018 (суурь) Ø3.2/4.0, термопенал", "S235 хавтан 2 ш (300×100 мм), V ирмэг 60°, мохоо 1.5 мм, завсар 2 мм", "Авто харанхуйлах маск (DIN 9–13), арьсан бээлий, хормогч", "Шаар цохигч алх, ган сойз, орон нутгийн утаа соруулагч"],
    theory: "<p><b>Нумын хүчдэл:</b> U = U₀ + β·I + k·l (энд U₀ ≈ 12 В, β ≈ 0.04 В/А, k ≈ 2 В/мм — сургалтын утга; IEC 60974-1-ийн уламжлалт ачааллын хүчдэл U₂ = 20 + 0.04·I). Уналттай (CC) эх үүсвэр нумын урт өөрчлөгдөхөд гүйдлийг бараг тогтмол барина.</p>" +
      "<p><b>Электрод хайлах хурд:</b> v<sub>э</sub> = α<sub>х</sub>·I/(3600·ρ·πd²/4), α<sub>х</sub> ≈ 8.5–9 г/(А·ц). Гагнуурчин электродыг яг энэ хурдаар доош өгөхгүй бол нум уртсаж тасрах, эсвэл богиносож электрод наалдана. <b>Хуримтлал:</b> A<sub>д</sub> = α<sub>н</sub>·I/(3600·ρ·v) мм² (E7018-ийн бүрээсний төмрийн нунтгаар α<sub>н</sub> ≈ 10 г/(А·ц)).</p>" +
      "<p><b>Дулааны оруулга</b> (EN 1011-1): Q = k·U·I/(1000·v) кЖ/мм, гар нуман гагнуурт k = 0.8. Хайлсан үндсэн металлын огтлол A<sub>х</sub> ≈ η<sub>х</sub>·Q/E<sub>х</sub> (E<sub>х</sub> ≈ 10.5 Ж/мм³, η<sub>х</sub> ≈ 0.2), хагас эллипс хэлбэрийн нэвтрэлт: A = π·W·p/4; урт нум хайлмалыг өргөсгөж, нэвтрэлтийг багасгана.</p>" +
      "<p><b>Ховил:</b> 60° V, мохоо c = 1.5 мм, завсар b = 2 мм: A(y) = b·y + (y − c)²·tg30°. Дамжлагын тоо ≈ A(s)/A<sub>д</sub>. Үндсэнд p ≥ c + b/4 бол бүрэн нэвтэрнэ.</p>" +
      "<p><b>Согогийн дүрэм:</b> l > 1.6d (E7018-д 1.15d) — хамгаалалт алдагдаж <b>сүв</b>; урагш түлхэх налуу ба удаан хурд, шаар цэвэрлээгүй — <b>шаар орох</b>; хэт их гүйдэл, урт нум, хурдан хурд — нүүрний <b>ирмэг идэгдэл</b>; бага гүйдэл, хурдан — <b>дутуу хайлалт</b>; үндсэнд хэт их Q — <b>нэвт шатах</b>; хатаагаагүй E7018 — устөрөгчийн сүв ба хүйтэн хагарал.</p>" +
      "<p><b>Шилний зэрэг</b> (EN 169, MMA): ≤ 60 А — DIN 9, 60–100 А — 10, 100–160 А — 11, 160–250 А — 12, > 250 А — 13.</p>",
    safety: "Нум хэт ягаан цацраг ялгаруулна: заавал авто харанхуйлах маск (EN 379), хамгаалалтын хөшиг ашиглана. Хуурай, бүтэн арьсан бээлий; нойтон гараар электрод солихгүй (U<sub>сул</sub> ≤ 80 В ч цахилгаанд цохиулна). Утааг орон нутгийн соруулагчаар зайлуулна (Mn, Cr-ын утаа). Шаар цохихдоо тунгалаг нүдний шил зүүнэ. Гагнасны дараа хавтан, электродын үлдэгдэл удаан халуун байна — хавчаараар барина. Шатамхай зүйлсийг 10 м-ээс хол байлгаж, гал унтраагуур бэлэн байлгана.",
    steps: ["Электрод ба гүйдлийг хавтангийн зузаан, дамжлагад тохируулан сонгох (I ≈ 30–40·d)", "Маск (шил DIN 10–12), бээлий өмсөж, утаа соруулагчийг асаах", "Нум асааж, нумын уртыг ≈ d барьж электродыг хайлах хурдаар нь доош өгөх", "Үндэс дамжлагыг 10–20° ар тийш налуулан тогтмол хурдаар татах", "Шаарыг цохиж, сойздож цэвэрлэх", "Дүүргэлт ба нүүрний дамжлагыг (шаардлагатай бол хэлбэлзэлтэй) хийх", "Оёдлын өргөн, нэвтрэлт, согогийг үнэлж хүснэгтэд бүртгэх"],
    params: [
      { k: "el", n: "Электрод", opts: Object.entries(EL).map(([k, e]) => [k, `${e.n} (${e.I[0]}–${e.I[1]} А)`]), v: "r32" },
      { k: "I", n: "Гүйдэл I", u: "А", min: 40, max: 220, step: 5, v: 105 },
      { k: "t", n: "Хавтангийн зузаан s", opts: [[6, "6 мм"], [8, "8 мм"], [10, "10 мм"], [12, "12 мм"]], v: 8 },
      { k: "v", n: "Явах хурд v", u: "мм/с", min: 0.6, max: 8, step: 0.1, v: 2.2 },
      { k: "ang", n: "Электродын налуу (ар тийш +, урагш −)", u: "°", min: -30, max: 45, step: 1, v: 15 },
      { k: "wa", n: "Хажуугийн хазайлт (тэнхлэгээс)", u: "°", min: -20, max: 20, step: 1, v: 0 },
      { k: "ctl", n: "Электрод өгөх", opts: [["assist", "Туслахтай — нумын уртыг автоматаар барина"], ["manual", "Гараар — өгөх хурдыг өөрөө тааруулна"]], v: "assist" },
      { k: "l", n: "Зорилтот нумын урт l", u: "мм", min: 1, max: 8, step: 0.1, v: 3.2 },
      { k: "feed", n: "Гараар доош өгөх хурд", u: "мм/с", min: 0, max: 12, step: 0.1, v: 3.6 },
      { k: "weave", n: "Хэлбэлзлийн өргөн", u: "мм", min: 0, max: 12, step: 1, v: 0 },
      { k: "dry", n: "E7018-ыг хатаасан (350 °C, 2 ц)", bool: true, v: true },
      { k: "shade", n: "Маскийн шил", opts: [[9, "DIN 9"], [10, "DIN 10"], [11, "DIN 11"], [12, "DIN 12"], [13, "DIN 13"]], v: 11 },
      { k: "mask", n: "Маскаар харах", bool: true, v: false },
      { k: "fume", n: "Утаа соруулагч", bool: true, v: true },
      { k: "skill", n: "Гарын тогтвортой байдал", opts: [["nov", "Анхан шат (их чичирнэ)"], ["mid", "Дунд"], ["pro", "Туршлагатай"]], v: "mid" },
      { k: "follow", n: "Камер нумыг дагах", bool: true, v: true },
    ],
    actions: [{ k: "weld", n: "Нум асааж гагнах", pri: true, icon: "play" }, { k: "dn", n: "Ойртуулах −0.5 мм", icon: "minus" }, { k: "up", n: "Холдуулах +0.5 мм", icon: "plus" }, { k: "chip", n: "Шаар цохиж цэвэрлэх", icon: "check" }, { k: "elc", n: "Электрод солих", icon: "reset" }, { k: "new", n: "Шинэ хавтан", icon: "shuffle" }],
    chart: { x: "Оёдлын байрлал x, мм", y: "мм", type: "line", series: [{ n: "Нумын урт l", c: "#7c3aed" }, { n: "Оёдлын өргөн W", c: "#2563eb" }, { n: "Нэвтрэлт p", c: "#e11d48" }], xr: [0, 300], yr: [0, 16] },
    cols: ["Дамжлага", "Төрөл", "Электрод", "I, А", "U, В", "v, мм/с", "l, мм", "Q, кЖ/мм", "W, мм", "p, мм", "Согог", "Оноо"],
    view: { pos: [0.9, 2.1, 3.2], target: [-0.6, 0.38, 0] },
    reset() { seed = mkSeed(); R = rng(seed); RV = rng(seed ^ 0x5bd1e995); resetJoint(); buildPlates(); hudSync(); drawBoard(); },
    onParam(k) {
      if (k === "t") { resetJoint(); buildPlates(); X.note(`Шинэ хавтан ${tP()} мм: ховлын талбай ${nf(Ag(tP()), 0)} мм²`); }
      if (k === "el") { if (st === "weld" || st === "strike") stopArc(); st = "idle"; Le = EE().len; coatM.color.copy(X.col(EE().coat)); BD.slagM.color.copy(X.col(EE().slag)); X.note(`${EE().n}: зөвлөх гүйдэл ${EE().I[0]}–${EE().I[1]} А`); }
      if (k === "mask" || k === "shade" || k === "I") hudSync();
      if (k === "mask" && P.mask && P.fume) X.step(1);
      if (k === "el" || k === "I") X.step(0);
      if (k === "ctl" && P.ctl === "manual") { X.setParam("feed", +nf(cur.vm, 1)); X.note(`Гар горим: электрод ${nf(cur.vm, 1)} мм/с хурдаар хайлж байна — «Гараар доош өгөх хурд»-аар тэнцүүл`); }
      drawBoard();
    },
    onAction(k) {
      if (k === "weld") { if (st === "idle") strike(); else if (st === "stuck") { st = "idle"; Le -= 4; lb = 0; coatM.emissiveIntensity = 0; if (pass) pass.rst++; X.act("weld", { n: "Нум асааж үргэлжлүүлэх", icon: "play" }); X.note("Электродыг салгалаа — дахин асаана"); } else stopArc(); }
      else if (k === "dn" || k === "up") { if (st === "weld") lb = Math.max(0.2, lb + (k === "up" ? 0.5 : -0.5)); else X.setParam("l", clamp(+P.l + (k === "up" ? 0.5 : -0.5), 1, 8)); }
      else if (k === "chip") {
        if (st === "weld" || st === "strike") { X.note("Эхлээд нумаа зогсоо", true); return; }
        if (!slagLeft) { X.note(passes.length ? "Шаар аль хэдийн цэвэрлэгдсэн" : "Цэвэрлэх шаар алга — эхлээд дамжлага хий"); return; }
        chip = { t: 0, n: BD.n }; X.note("Шаар цохиж, ган сойзоор цэвэрлэж байна…");
      }
      else if (k === "elc") { if (st === "weld" || st === "strike") stopArc(); st = "idle"; Le = EE().len; coatM.emissiveIntensity = 0; X.note(`Шинэ электрод ${EE().n}, ${EE().len} мм`); }
      else if (k === "new") { resetJoint(); buildPlates(); X.note("Шинэ сорилын хавтан тавьлаа"); }
      hudSync(); drawBoard();
    },
    tick(dt, t) {
      const h = 0.01; acc += dt; let ns = 0; while (acc >= h && ns < 6) { acc -= h; ns++; step(h); } if (ns >= 6) acc = 0;
      // нумын цэг, электродын байрлал
      const e = EE(), wv = +P.weave > 0 && st === "weld" ? Math.sin(wph) * +P.weave / 2 : 0, ys = Y0 + surfY(x) * MM;
      const on = st === "weld" || st === "strike", lv = st === "strike" ? 0.3 + Math.abs(Math.sin(tStr * 40)) * 2.5 : st === "stuck" ? 0 : st === "weld" ? l : 25 + 5 * Math.sin(t * 0.8);
      ax = XS + x * MM; ay = ys; az = wv * MM;
      const ang = (on ? cur.ang : +P.ang) * D2R, wa = (on ? cur.wa : +P.wa) * D2R;
      _b.set(Math.sin(ang), Math.cos(ang) * Math.cos(wa), Math.cos(ang) * Math.sin(wa)).normalize();
      eg.position.set(ax + _b.x * lv * MM, ys + _b.y * lv * MM, az + _b.z * lv * MM); eg.quaternion.setFromUnitVectors(UP, _b);
      const r = e.d / 2 * MM, lc = Math.max(0.01, (Le - 25) * MM); coat.scale.set(r * 1.55, lc, r * 1.55); core.scale.set(r, 25 * MM, r); core.position.y = lc; hold.position.y = Le * MM - 0.1;
      if (st === "stuck") coatM.emissiveIntensity = Math.min(1.5, tStk * 0.6);
      hEnd.getWorldPosition(_a); elC.set(_a.x, _a.y, _a.z, 2.85, 0.32, -0.25, 0.55 + 0.1 * Math.sin(t * 0.7));
      // нум, гэрэл, ванн
      const fl = 0.75 + 0.25 * RV(), w = on ? cur.W : 6;
      arcMesh.visible = hal.visible = on;
      if (on) { const al = Math.max(0.3, lv); arcMesh.position.set(ax, ys, az); arcMesh.quaternion.setFromUnitVectors(UP, _b); const ar = (e.d / 2 + 0.35 * al) * MM; arcMesh.scale.set(ar, al * MM, ar); arcM.uniforms.uTime.value = t; arcM.uniforms.uInt.value = 0.8 + 0.4 * fl;
        hal.position.set(ax + _b.x * al * 0.5 * MM, ys + _b.y * al * 0.5 * MM + 0.01, az); const hs = (0.22 + cur.I / 600) * (0.85 + 0.3 * fl); hal.scale.set(hs, hs, 1); }
      light.position.set(ax, ys + 0.12, az + 0.05); light.intensity = on ? (1.6 + cur.I / 70) * fl : st === "stuck" ? 0.3 : 0;
      glowT = on ? 1 : Math.max(0, glowT - dt * 0.9);
      pool.visible = glowT > 0.02; if (pool.visible) { pool.position.set(ax - 0.6 * w * MM, ys - 0.2 * MM, az * 0.5); pool.scale.set(1.25 * w * MM, 0.45 * MM, 0.5 * w * MM); poolM.uniforms.uTime.value = t; poolM.uniforms.uHeat.value = 0.25 + 0.95 * glowT * glowT; }
      // оч ба утаа
      if (st === "weld") { const e2 = EE(), sp = 0.6 + 2.2 * clamp((cur.I - e2.I[1]) / 40, 0, 1.5) + 1.6 * clamp((cur.l - e2.lmax * e2.d) / 3, 0, 1.5) + (e2.lh ? 0.2 : 0.5); const nE = Math.min(14, Math.floor(dt * 70 * sp + RV())); for (let i = 0; i < nE; i++) burst();
        if (RV() < dt * 25) SM.emit(ax + (RV() - 0.5) * 0.05, ys + 0.04, az + (RV() - 0.5) * 0.05, (RV() - 0.5) * 0.4, 1.6 + RV() * 1.2, (RV() - 0.5) * 0.4, 2.2 + RV(), 0.14 + RV() * 0.12); }
      SP.step(dt, floorF, 98, 0.35, 0.32);
      SM.step(dt, -5, -0.6, 0.5, 0, P.fume ? { x: -1.2, y: 1.95, z: -1.3, k: 2.2 } : null);
      if (g2(dt)) { SP.px(X); SM.px(X); }
      arcM.uniforms.uTime.value = t;
      BD.cool(dt, 2.4);
      // шаар цэвэрлэх
      if (chip) { chip.t += dt; const fr = clamp(chip.t / 2.4, 0, 1), upto = Math.floor(fr * chip.n); for (let i = chip.i || 0; i < upto; i++) BD.slagOff(i); chip.i = upto;
        const xi = fr * LEN; ham.position.set(XS + xi * MM, tab.top + 0.25 + Math.abs(Math.sin(chip.t * 16)) * 0.18, 0.15); ham.rotation.z = -0.4 + Math.abs(Math.sin(chip.t * 16)) * 0.6; brush.position.set(XS + Math.max(0, xi - 40) * MM, Y0 + tP() * MM + 0.06, 0.05 + Math.sin(chip.t * 20) * 0.05);
        if (fr >= 1) { chip = null; slagLeft = false; ham.position.set(0.9, tab.top, 1.15); ham.rotation.z = 0; brush.position.set(1.55, tab.top, 1.0); X.step(4); X.note("Шаар цэвэрлэгдлээ — дараагийн дамжлагад бэлэн"); drawBoard(); } }
      if (g10(dt)) setS(src.scr, [`${nf(on ? cur.I : +P.I, 0)} A`, on ? `${nf(cur.U, 1)} V` : "U₀ 68 V"]);
      if (g15(dt)) hudSync();
      if (on && g4(dt)) follow();
      if (g8(dt)) drawBoard();
      setL(lblS, st === "weld" ? `l ${nf(l, 1)} мм · v ${nf(cur.v, 1)} мм/с · ${nf(cur.ang, 0)}°` : st === "stuck" ? "Наалдсан!" : done ? "Холбоос дууссан" : slagLeft ? "Шаараа цэвэрлэ" : "");
    },
    read() {
      const e = EE(), on = st === "weld", r = on ? cur : arc(+P.I, +P.l, +P.v, +P.ang, +P.weave), vw = vWin();
      let mn = Infinity; for (let i = 0; i < NB; i++) mn = Math.min(mn, yOf(fillA[i]));
      return [["Гүйдэл I", nf(r.I, 0), "А"], ["Нумын хүчдэл U", nf(r.U, 1), "В"], ["Нумын урт l", nf(on ? l : +P.l, 1), "мм"], ["Явах хурд v", nf(on ? cur.v : +P.v, 2), "мм/с"], ["Хурдны зөвлөх муж", `${nf(vw[0], 1)}–${nf(vw[1], 1)}`, "мм/с"],
        ["Дулааны оруулга Q", nf(r.Q, 2), "кЖ/мм"], ["Электрод хайлах хурд", nf(r.vm, 2), "мм/с"], ["Доош өгөх хурд", nf(on ? feed : P.ctl === "assist" ? r.vm : +P.feed, 2), "мм/с"], ["Электродын үлдэгдэл", nf(Le, 0), "мм"],
        ["Оёдлын өргөн W", nf(r.W, 1), "мм"], ["Нэвтрэлт p", nf(r.p, 2), "мм"], ["Хуримтлал A_д", nf(r.Ad, 1), "мм²"], ["Дамжлага", `${passes.length + (pass ? 1 : 0)} · ${PT[pass ? pass.type : curPassType()]}`],
        ["Ховил дүүргэлт", nf(clamp(mn / tP(), 0, 1.2) * 100, 0), "%"], ["Шил (зөвлөмж)", `DIN ${P.shade} (${shadeRec(+P.I)})`], ["Байрлал x", nf(x, 0), "мм"]];
    },
    busy: () => st !== "idle" || !!chip,
    snap() {
      const pk = (p) => { const s = []; for (let i = 0; i < p.n; i += 2) { const o = (p.k * SPP + i) * SW; for (let q = 0; q < SW; q++) s.push(+SB[o + q].toFixed(2)); } return { k: p.k, type: p.type, n: p.n, rst: p.rst, sI: p.sI, sU: p.sU, sV: p.sV, sL: p.sL, sQ: p.sQ, sW: p.sW, sW2: p.sW2, sP: p.sP, f: p.f, fc: Array.from(p.fc), yA: p.yA, yB: p.yB, el: p.el, slag0: p.slag0, score: p.score, s }; };
      return { seed, st: st === "stuck" ? "idle" : st === "strike" ? "weld" : st, x, Le, lb, slagLeft, done, safe, fillA: Array.from(fillA, (v) => +v.toFixed(2)), passA: Array.from(passA, (v) => +v.toFixed(2)), passes: passes.map(pk), pass: pass ? pk(pass) : null };
    },
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; R = rng(seed); RV = rng(seed ^ 0x5bd1e995);
      // хамтрагчийн snap: электрод/дамжлагын төрөл мэдэгдэх жагсаалтад байх ёстой (EL[p.el].n, PT[p.type]), k — SB-ийн мужид
      const up = (q) => { if (!q || typeof q !== "object" || !Object.prototype.hasOwnProperty.call(EL, q.el) || !Object.prototype.hasOwnProperty.call(PT, q.type)) return null;
        const p = Object.assign({}, q, { k: clamp(q.k | 0, 0, MAXP - 1), fc: Uint16Array.from({ length: 8 }, (_, i) => (Array.isArray(q.fc) && +q.fc[i]) || 0), n: 0, score: +q.score || 0, rst: +q.rst || 0, f: +q.f || 0 }); const ss = Array.isArray(q.s) ? q.s : []; let j = 0;
        for (let i = 0; i < ss.length / SW && j < SPP; i++) { const src2 = i * SW; for (let r2 = 0; r2 < 2 && j < Math.min(+q.n || 0, SPP); r2++, j++) { const o = (p.k * SPP + j) * SW; for (let k2 = 0; k2 < SW; k2++) SB[o + k2] = +ss[src2 + k2] || 0; if (r2) SB[o] += 2; } } p.n = j; delete p.s; return p; };
      passes = (Array.isArray(s.passes) ? s.passes : []).slice(0, MAXP).map(up).filter(Boolean); pass = up(s.pass);
      (s.fillA || []).forEach((v, i) => { if (i < NB) fillA[i] = +v || 0; }); (s.passA || []).forEach((v, i) => { if (i < NB) passA[i] = +v || 0; });
      st = s.st === "weld" && pass ? "weld" : "idle"; x = clamp(+s.x || 0, 0, LEN); Le = clamp(+s.Le || EE().len, 0, 400); lb = +s.lb || 3; slagLeft = !!s.slagLeft; done = !!s.done; if (s.safe && typeof s.safe === "object") safe = { mask: +s.safe.mask || 0, fume: +s.safe.fume || 0, shade: +s.safe.shade || 0 }; lastSmp = x; lastRip = x;
      rebuild(); X.act("weld", st === "weld" ? { n: "Зогсоох (нум таслах)", icon: "stop" } : { n: pass ? "Нум асааж үргэлжлүүлэх" : "Нум асааж гагнах", icon: "play" }); hudSync(); drawBoard();
    },
    dispose() { BD.dispose(); hTex.dispose(); if (plates) kill(plates); plM.dispose(); bvM.dispose(); },
  };
  return I;
};

/* ======================= mig — MIG/MAG (GMAW): дусал шилжилт ======================= */
// утас ER70S-6: WFS [мм/с] = a·I + b·L·I² (Лесневичийн хэлбэр, сургалтын тохируулга; L — утасны гаргалт, мм)
const WIRE = { 0.8: { d: 0.8, a: 0.547, b: 3.52e-4 }, 1: { d: 1.0, a: 0.35, b: 1.443e-4 }, 1.2: { d: 1.2, a: 0.243, b: 6.96e-5 } };
// хамгаалах хий (ISO 14175): U₀ — электродын уналтууд, E — нумын баганын градиент (В/мм), ktr — I_шилж ≈ ktr·d (А), kp — нэвтрэлтийн коэфф. (сургалтын утга)
const GAS = {
  m21: { n: "Ar + 18 % CO₂ (M21)", s: "M21", U0: 15.5, E: 1.3, ktr: 200, kp: 1.3, bc: "#6b7280" },
  m20: { n: "Ar + 8 % CO₂ (M20)", s: "M20", U0: 15.0, E: 1.2, ktr: 180, kp: 1.2, bc: "#78716c" },
  co2: { n: "CO₂ 100 % (C1)", s: "CO₂", U0: 18.0, E: 2.0, ktr: 0, kp: 1.55, bc: "#1f2937" },
  ar: { n: "Ar 100 % (I1) — ганд тохиромжгүй", s: "Ar", U0: 14.0, E: 1.0, ktr: 165, kp: 1.05, bc: "#475569" },
};
const MIGN = { sc: "Богино залгаа", mix: "Холимог (шилжилтийн)", glob: "Том дусал", spray: "Шүршилт", pulse: "Импульс (импульс бүрт нэг дусал)", stub: "Утас хавтанд тулж байна" };

M.mig = (X) => {
  const P = X.p, LOW = isLow(), WW = () => WIRE[+P.wd] || WIRE[1], GG = () => GAS[P.gas] || GAS.m21;
  const LEN = 300, XS = -1.5, YT = 0.12, SPP = 160, SW = 8, NR = 1200, PBN = 600, HS = 25e-6, DTR = 2 * HS, RS = 0.018, RSH = 0.006, RHO = 1e-3, KP = 60, KD = 0.25;
  const NRIP = LOW ? 260 : 420, RIP = LOW ? 1.6 : 1.0;
  const SB = new Float32Array(SPP * SW), tP = () => +P.t || 6;
  const DEF = [[1, "дутуу хайлалт"], [2, "катет бага"], [8, "сүв"], [16, "ирмэг идэгдэл"], [32, "нэвт шатсан"], [64, "их үсрэлт"]];
  const SKM = { nov: { c: 2.0, a: 5, v: 0.12 }, mid: { c: 1.2, a: 3, v: 0.07 }, pro: { c: 0.5, a: 1.5, v: 0.03 } };

  /* ---- динамик загвар: CV эх үүсвэр + индукц + утасны гаргалтын эсэргүүцэл + нум / богино залгаа, 25 мкс алхам ---- */
  const S = { I: 60, Ls: 12, Vd: 0, sh: false, i2t: 0, tsh: 0, la: 2, pT: 0, f: 120, det: false };
  const W8 = { n: 0, nSh: 0, nDr: 0, sp: 0, melt: 0, sI: 0, sU: 0, sLa: 0, shT: 0, outs: 0, stub: 0, sD: 0, t: 0 };
  const stat = { I: 0, U: 0, la: 0, fsc: 0, fdr: 0, shp: 0, SI: 0, kgh: 0, outs: 0, stub: 0, D: 0, mk: "sc", ok: false };
  const REC = new Float32Array(NR * 6), PB = new Float32Array(PBN * 6);
  let rh = 0, rc = 0, ks = 0, pendDet = 0, spAcc = 0, pbN = 0, pbT = 0, lastS = -1;
  function simInit(ctwd) {
    const w = WW(); S.I = 60; S.Ls = Math.max(2, ctwd - 2); S.Vd = 0; S.sh = false; S.i2t = 0; S.tsh = 0; S.la = 2; S.pT = 0; S.det = false;
    S.f = clamp(+P.wfs * 1000 / 60 * Math.PI * w.d * w.d / 4 / (Math.PI / 6 * w.d ** 3 * 0.9), 30, 450); for (const k in W8) W8[k] = 0;
  }
  function simRun(dt, ctwd) {
    const w = WW(), g = GG(), d = w.d, Aw = Math.PI * d * d / 4, WFS = +P.wfs * 1000 / 60, Us = +P.U, Lh = (40 + 4 * +P.ind) * 1e-6;
    const Itr = g.ktr ? g.ktr * d : 1e9, V0 = Math.PI / 6 * d ** 3, pulse = !!P.pulse && g.ktr > 0, Ip = Math.max(Itr * 1.35, 300), tp = 0.0018, Ib = 35;
    const n = Math.min(6000, Math.round(dt / HS));
    for (let k = 0; k < n; k++) {
      const L = Math.max(0.5, S.Ls), Rso = RHO * L / Aw, D = S.Vd > 0 ? Math.cbrt(6 * S.Vd / Math.PI) : 0;
      let vm, U;
      if (pulse) { S.pT += HS; const per = 1 / S.f; if (S.pT > per) { S.pT -= per; S.det = false; } S.I += ((S.pT < tp ? Ip : Ib) - S.I) * Math.min(1, HS / 0.00015); }
      if (S.sh) {
        vm = 0.2 * w.a * S.I + w.b * L * S.I * S.I; U = (RSH + Rso) * S.I;
        if (!pulse) S.I += HS * (Us - (RS + RSH + Rso) * S.I) / Lh;
        S.i2t += S.I * S.I * HS; S.tsh += HS; W8.shT += HS;
        if (S.tsh > 0.0004 && S.i2t > KP * Math.cbrt(S.Vd * S.Vd + 1e-6)) {   // хүзүү хумигдаж гүүр тасарна (pinch)
          S.sh = false; W8.nSh++; const m = S.Vd * 0.06 * Math.max(0, (S.I - 100) / 150) ** 2; W8.sp += m; spAcc += m; S.Vd *= 0.15;
          const Dr = Math.cbrt(6 * S.Vd / Math.PI); if (ctwd - S.Ls - 0.5 * Dr < 0.2) S.Ls = ctwd - 0.2 - 0.5 * Dr;
        }
      } else {
        vm = w.a * S.I + w.b * L * S.I * S.I; S.la = ctwd - S.Ls - 0.5 * D;
        U = g.U0 + g.E * Math.max(0, S.la) + Rso * S.I + 0.01 * S.I;
        if (!pulse) S.I += HS * (Us - RS * S.I - U) / Lh;
        if (S.I < 10) { S.I = 10; W8.outs++; }
        let det = 0;
        if (pulse) { if (!S.det && S.pT >= tp * 0.9 && S.pT < tp * 1.2 && D >= 0.6 * d) { det = D; S.det = true; W8.sp += S.Vd * 0.003; S.Vd = 0.05 * V0; } }
        else {
          const Dc = g.ktr ? d * (0.75 + 2.2 / (1 + Math.exp((S.I - Itr) / 10))) : d * (2.6 - 0.6 * Math.min(1, S.I / 400));   // дусал салах критик голч
          if (D >= Dc) { det = D; const m = S.Vd * (g.ktr ? (S.I > Itr ? 0.004 : 0.02) : 0.07); W8.sp += m; spAcc += m; S.Vd = 0.05 * V0; }
        }
        if (det) { W8.nDr++; W8.sD += det; pendDet = det; }
        if (ctwd - S.Ls - 0.5 * Math.cbrt(6 * S.Vd / Math.PI) <= 0) { S.sh = true; S.i2t = 0; S.tsh = 0; }
        W8.sLa += Math.max(0, S.la);
      }
      S.Ls += (WFS - vm) * HS; if (S.Ls > ctwd - 0.05) { S.Ls = ctwd - 0.05; W8.stub++; } if (S.Ls < 1) S.Ls = 1;
      S.Vd += vm * Aw * HS; W8.melt += vm * Aw * HS; W8.sI += S.I; W8.sU += U; W8.n++;
      if (pulse && ks % 200 === 0) { const lt = clamp((Us - g.U0 - 4) / g.E, 1.5, 6); S.f = clamp(S.f * (1 + 0.01 * (lt - (S.sh ? 0 : S.la))), 30, 450); }
      if ((ks++ & 1) === 0) { const o = rh * 6; REC[o] = S.I; REC[o + 1] = U; REC[o + 2] = S.sh ? 0 : Math.max(0, S.la); REC[o + 3] = Math.cbrt(6 * S.Vd / Math.PI); REC[o + 4] = S.sh ? clamp(S.i2t / (KP * Math.cbrt(S.Vd * S.Vd + 1e-6)), 0, 1) : -1; REC[o + 5] = pendDet; pendDet = 0; rh = (rh + 1) % NR; if (rc < NR) rc++; }
    }
    W8.t += n * HS; if (W8.t >= 0.3) closeWin();
  }
  function closeWin() {
    if (W8.n < 200) return; const n = W8.n, T0 = W8.t, g = GG(), d = WW().d;
    stat.I = W8.sI / n; stat.U = W8.sU / n; stat.la = W8.sLa / n; stat.fsc = W8.nSh / T0; stat.fdr = W8.nDr / T0; stat.shp = W8.shT / T0 * 100; stat.SI = W8.melt > 0 ? W8.sp / W8.melt * 100 : 0;
    stat.kgh = W8.melt / T0 * 7.85e-3 * 3.6 * (1 - stat.SI / 100); stat.outs = W8.outs; stat.stub = W8.stub; stat.D = W8.nDr ? W8.sD / W8.nDr : 0; stat.ok = true;
    stat.mk = W8.stub > 40 ? "stub" : P.pulse && g.ktr ? "pulse" : stat.fsc > 15 && stat.fdr < stat.fsc * 0.6 ? "sc" : stat.fsc > 3 ? "mix" : stat.fdr > 120 && stat.D < 1.3 * d ? "spray" : "glob";
    for (const k in W8) W8[k] = 0;
  }
  function grab() { if (rc < PBN) return; const s0 = (rh - PBN + NR) % NR; for (let i = 0; i < PBN; i++) { const a = ((s0 + i) % NR) * 6, b = i * 6; for (let q = 0; q < 6; q++) PB[b + q] = REC[a + q]; } pbN = PBN; pbT = 0; lastS = -1; }
  function preview() { simInit(+P.ctwd); simRun(0.03, +P.ctwd); for (const k in W8) W8[k] = 0; simRun(0.12, +P.ctwd); closeWin(); grab(); spAcc = 0; }
  // тогтвортой тэнцвэр: WFS = a·I + b·L·I², U_т − R·I = U₀ + E·l + R_г·I → (I, l), таамаг горим
  function eqm() {
    const w = WW(), g = GG(), d = w.d, WFS = +P.wfs * 1000 / 60; let la = 2, I = 150;
    for (let k = 0; k < 24; k++) { const L = Math.max(1, +P.ctwd - Math.max(0, la)); I = (-w.a + Math.sqrt(w.a * w.a + 4 * w.b * L * WFS)) / (2 * w.b * L); la = (+P.U - g.U0 - (RS + RHO * L / (Math.PI * d * d / 4) + 0.01) * I) / g.E; }
    const Itr = g.ktr ? g.ktr * d : Infinity, mk = P.pulse && g.ktr ? "pulse" : la <= 0.6 ? "sc" : la <= 1.6 ? "mix" : I >= Itr ? "spray" : "glob";
    return { I, la, Itr, mk };
  }
  function synU() { const w = WW(), g = GG(), d = w.d, WFS = +P.wfs * 1000 / 60, L = +P.ctwd - 1.5, I = (-w.a + Math.sqrt(w.a * w.a + 4 * w.b * L * WFS)) / (2 * w.b * L), Itr = g.ktr ? g.ktr * d : Infinity, lt = I > 1.05 * Itr ? 3 : g.ktr ? -2 : -1.5; return clamp(g.U0 + g.E * lt + (RS + RHO * L / (Math.PI * d * d / 4) + 0.01) * I, 14, 34); }
  // булангийн оёдол: катет z, нэвтрэлт p, Q
  function bead(v, ang) {
    const w = WW(), g = GG(), Aw = Math.PI * w.d * w.d / 4, WFS = +P.wfs * 1000 / 60, vv = Math.max(0.5, v);
    const Ad = WFS * Aw * (1 - stat.SI / 100) / vv, conv = stat.mk === "sc" ? 1.25 : stat.mk === "glob" || stat.mk === "stub" ? 1.15 : stat.mk === "mix" ? 1.1 : 1.0;
    const z = Math.sqrt(2 * Ad / (1 + 0.25 * (conv - 1)));
    const mf = { sc: 0.6, mix: 0.75, glob: 0.85, spray: 1.0, pulse: 0.9, stub: 0.5 }[stat.mk] || 0.8;
    const p = g.kp * Math.pow(Math.max(20, stat.I) / 100, 1.4) * Math.pow(5 / vv, 0.3) * mf * (1 - 0.006 * (ang || 0));
    return { Ad, z, p, conv, Q: 0.8 * stat.U * stat.I / vv / 1000 };
  }

  /* ---- 3D ---- */
  const tab = table(X, 4.4, 2.9); X.add(tab.g);
  const jg = new T.Group(); X.add(jg, XS, YT, 0);
  const stM = own(X, "#6d7682", { m: 0.55, r: 0.48 }); stM.userData.shared = true;
  let base = null, web = null;
  function buildJoint() {
    [base, web].forEach((m) => { if (m) { jg.remove(m); m.geometry.dispose(); } });
    const t = tP();
    base = new T.Mesh(new T.BoxGeometry(LEN * MM, t * MM, 1.5), stM); base.position.set(LEN / 2 * MM, t / 2 * MM, 0);
    web = new T.Mesh(new T.BoxGeometry(LEN * MM, 1.0, t * MM), stM); web.position.set(LEN / 2 * MM, t * MM + 0.5, 0);
    [base, web].forEach((m) => { m.castShadow = m.receiveShadow = true; jg.add(m); X.tag(m, `Тавр холбоос: S235, ${t} мм — булангийн оёдол (PB байрлал)`); });
  }
  buildJoint();
  const BD = beads(X, NRIP, { c: "#9ea6ae" }); BD.g.position.set(XS, YT, 0);
  const cBase = BD.base, cPor = X.col("#59606a"), cBT = X.col("#16191d");
  // горелк: local +y — нумын цэгээс горелк руу
  const tg = new T.Group(); X.add(tg);
  const wireM = X.mat("#c08a4a", { m: 0.8, r: 0.3 }), wire = X.cyl(1, 1, 1, wireM, { seg: 8 }); tg.add(wire);
  const upG = new T.Group(); tg.add(upG);
  upG.add(X.cyl(0.035, 0.03, 0.2, "#b87333", { m: 0.85, r: 0.3 }));
  const nozz = X.cyl(0.085, 0.1, 0.6, "#c2843e", { m: 0.85, r: 0.3 }); nozz.position.y = -0.02; upG.add(nozz);
  upG.add(X.tube([[0, 0.55, 0], [0, 0.95, 0.04], [0, 1.25, 0.3], [0, 1.38, 0.7]], 0.065, "#1f2937", { seg: 24 }));
  const hnd = X.cyl(0.12, 0.14, 1.1, "#111827", { r: 0.6 }); hnd.position.set(0, 1.38, 0.7); hnd.rotation.x = 1.3; upG.add(hnd);
  const hEnd = new T.Object3D(); hEnd.position.set(0, 1.38 + Math.cos(1.3) * 1.1, 0.7 + Math.sin(1.3) * 1.1); upG.add(hEnd);
  X.tag(nozz, "MIG/MAG горелк: хийн хошуу, контакт хошуу (гүйдэл утас руу), утас — CTWD нь контакт хошуунаас хавтан хүртэлх зай");
  const tCab = cable(X, 14, 0.045, "#111827");
  // аппарат (CV) + утас өгөгч ороомог, хийн баллон + урсгал хэмжигч
  const src = X.device({ w: 1.5, h: 1.45, d: 2.1, color: "#0f766e", screen: { w: 1.0, h: 0.42, y: 1.08, px: 320, bg: "#06140c", fg: "#7dffb2" }, knobs: [[-0.42, 0.42], [0, 0.42], [0.42, 0.42]], label: "MIG/MAG 300" });
  X.add(src.g, 3.35, 0, -0.45, -0.45); X.tag(src.g, "Хагас автомат: тогтмол хүчдэлийн (CV) инвертор, утас өгөгч, индукцийн тохируулга");
  const spG = new T.Group(); X.add(spG, 3.35, 1.45, -0.45, -0.45); const spin = new T.Group(); spin.position.y = 0.58; spG.add(spin);
  const spool = X.cyl(0.55, 0.55, 0.32, "#b45309", { seg: 28, m: 0.5 }); spool.rotation.z = Math.PI / 2; spool.position.x = -0.16; spin.add(spool);
  const spMark = X.box(0.34, 0.1, 0.1, "#fde68a"); spMark.position.set(0, 0.5, 0); spin.add(spMark);
  X.tag(spool, "Утасны ороомог (15 кг) — эргэлт нь утас өгөх хурдтай пропорциональ");
  const bt = bottle(X, GG().bc, null, { h: 10.5, r: 0.85 }); X.add(bt.g, 4.5, -9, -4.4);
  const gLab = X.screen(1.25, 0.46, { px: 256, bg: "#111827", fg: "#f8fafc" }); gLab.mesh.position.set(0, 9.45, 0.82); bt.g.add(gLab.mesh);
  const fmT = X.cyl(0.09, 0.09, 0.75, X.glass()); fmT.position.set(0.45, 11.15, 0); bt.g.add(fmT);
  const fmB = X.sphere(0.07, "#dc2626"); fmB.position.set(0.45, 11.2, 0); bt.g.add(fmB);
  const reg = X.box(0.42, 0.42, 0.3, "#9ca3af", { m: 0.7 }); reg.position.set(0, 11.1, 0); bt.g.add(reg);
  X.tag(bt.g, "Хамгаалах хийн баллон, редуктор ба бөмбөлөгт урсгал хэмжигч (л/мин)");
  X.add(X.tube([[4.5, 2.25, -4.4], [4.2, 2.0, -3.2], [3.9, 1.2, -1.6]], 0.03, "#1d4ed8"));
  // осциллограф ба өндөр хурдны камерын диорама
  const brd = board(X, 2.5, 1.56, { px: 1024, y: 0.3 }); X.add(brd.g, -2.75, 0, -1.75, 0.38); X.tag(brd.g, "Осциллограф: нумын хүчдэл U(t) ба гүйдэл I(t), 30 мс цонх, курсор — камерын бичлэгтэй синхрон");
  const hs = board(X, 2.2, 2.2, { px: 512, y: 0.3, bg: "#04060b" }); X.add(hs.g, 1.55, 0, -2.05, -0.28);
  hs.scr.set((c, W, H) => { c.fillStyle = "#04060b"; c.fillRect(0, 0, W, H); const px = KD * W / 2.2; c.strokeStyle = "rgba(148,163,184,.22)"; c.lineWidth = 1; for (let x = W / 2 % px; x < W; x += px) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = H - 0.48 * W / 2.2; y > 0; y -= px) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } txt(c, "ӨНДӨР ХУРДНЫ КАМЕР · ×100 удаан", 14, 24, { f: F(22, 800), c: "#93c5fd" }); txt(c, "1 нүд = 1 мм", 14, 52, { f: F(18, 600), c: "#94a3b8" }); });
  X.tag(hs.g, "Нумын бүсийн томруулсан харагдац (×25), 30 мс бичлэгийг 100 дахин удаашруулж давтана");
  const hm = new T.Group(); hm.position.set(0, 0, 0.14); hs.g.add(hm);
  const Y0d = 0.3 + 0.48;
  const dPl = X.box(2.0, 0.42, 0.22, "#4b5563", { m: 0.6, r: 0.4 }); dPl.position.y = Y0d - 0.42; hm.add(dPl);
  const dPoolM = poolMat(X), dPool = new T.Mesh(new T.SphereGeometry(1, 20, 6, 0, TAU, 0, Math.PI / 2), dPoolM); dPool.scale.set(0.9, 0.1, 0.16); dPool.position.y = Y0d - 0.06; hm.add(dPool);
  const dWire = X.cyl(1, 1, 1, wireM, { seg: 14 }); hm.add(dWire);
  const dropM = own(X, "#ffb347", { e: "#ff7a1a", ei: 1.7, r: 0.3, m: 0.2 });
  const sphG = new T.SphereGeometry(1, 18, 12), dDrop = new T.Mesh(sphG, dropM); hm.add(dDrop);
  const dBr = X.cyl(1, 1, 1, dropM, { seg: 12 }); hm.add(dBr);
  const dFly = [0, 1, 2].map(() => { const m = new T.Mesh(sphG, dropM); m.visible = false; hm.add(m); return m; });
  const arcG = new T.CylinderGeometry(0.5, 1, 1, 20, 4, true); arcG.translate(0, 0.5, 0);
  const dArcM = glowMat(X, { core: "#f4f7ff", edge: "#8b7cff", sharp: 1.3, jet: 4, flick: 0.2 }), dArc = new T.Mesh(arcG, dArcM); dArc.renderOrder = 8; hm.add(dArc);
  // үндсэн харагдацын нум, гэрэл, ванн, оч, утаа
  const hTex = haloTex(), arcM = glowMat(X, { core: "#f7f9ff", edge: "#8c96ff", sharp: 1.5, jet: 9, flick: 0.35 }), arcMesh = new T.Mesh(arcG, arcM); arcMesh.renderOrder = 8; arcMesh.visible = false; X.g.add(arcMesh);
  const hal = halo(X, hTex, "#e3ebff"); hal.visible = false;
  const light = new T.PointLight(X.col("#dbe6ff"), 0, 7, 2); X.g.add(light);
  const poolM = poolMat(X), pool = new T.Mesh(new T.SphereGeometry(1, 24, 8, 0, TAU, 0, Math.PI / 2), poolM); pool.visible = false; X.g.add(pool);
  const SP = particles(X, LOW ? 500 : 1400, {}), SM = particles(X, LOW ? 90 : 160, { smoke: true, hot: "#e7e5e4", cold: "#a8a29e", op: 0.35 });
  X.label("Осциллограф", [-2.75, 2.15, -1.75]); X.label("Өндөр хурдны камер ×100", [1.55, 2.85, -2.05]); X.label("MIG/MAG аппарат", [3.35, 2.75, -0.45]);
  const lblS = X.label("", [0.1, 1.55, 0.55], { cls: "big" }); lblS.show(false);

  /* ---- төлөв ---- */
  let st = "idle", x = 0, tPre = 0, done = false, np = 0, lastSmp = -9, lastRip = -9, seed = mkSeed(), R = rng(seed), RV = rng(seed ^ 0x27d4eb2d), trA = 0, nc = 0, na = 0, nv = 0, curV = 0, glowT = 0;
  let pf = 0, pfc = new Uint16Array(8), sQ = 0, sZ = 0, sZ2 = 0, sP = 0, recPts = [], ax = XS, ay = YT, az = 0;
  const g6 = gate(6), g5 = gate(5), g2 = gate(2), g3 = gate(3);
  const floorF = (px, pz) => Math.abs(pz) < 0.76 && Math.abs(px) < 1.52 ? YT + tP() * MM : Math.abs(pz) < 1.45 && Math.abs(px) < 2.2 ? tab.top : 0;
  const ctwdE = () => clamp(+P.ctwd + nc, 4, 40);
  const follow = (d) => { if (P.follow) X.look([ax, ay + 0.05, az], d); };
  function sample(v, ang, ce) {
    const b = bead(v, ang), t = tP(), g = GG(), d = WW().d; let f = 0;
    if (b.p < 0.5 + 0.08 * t || Math.abs(ang) > 22) f |= 1;
    if (b.z < Math.max(3, 0.5 * t)) f |= 2;
    if (+P.flow < (d < 1 ? 7 : 8) || +P.flow > 24 || ce > 22) f |= 8;
    if ((stat.la > 4.5 && v > 6) || P.gas === "ar") f |= 16;
    if (t <= 3 && b.p > 0.85 * t) f |= 32;
    if (stat.SI > 5) f |= 64;
    const o = Math.min(np, SPP - 1) * SW; SB[o] = x; SB[o + 1] = b.z; SB[o + 2] = b.p; SB[o + 3] = b.Q; SB[o + 4] = stat.I; SB[o + 5] = stat.U; SB[o + 6] = f; SB[o + 7] = b.conv;
    if (np < SPP) np++; pf |= f; for (let k = 0; k < 8; k++) if (f & (1 << k)) pfc[k]++; sQ += b.Q; sZ += b.z; sZ2 += b.z * b.z; sP += b.p;
  }
  function ripple(i, h, xx) {
    const o = i * SW, z = SB[o + 1], conv = SB[o + 7], f = SB[o + 6], t = tP();
    BD.add(xx ?? SB[o], t, t / 2, Math.max(RIP * 2.4, 2.4), z * 0.7071 * conv * 0.95, z * 0.7071 * 1.1, Math.PI / 4, h, f & 32 ? cBT : f & 8 ? cPor : cBase, false);
  }
  function rowOf(b, defs) { const g = GG(); return [nf(+P.wfs, 1), nf(+P.U, 1), `${g.s}, Ø${WW().d}`, nf(stat.I, 0), nf(stat.U, 1), MIGN[stat.mk], nf(stat.fsc, 0), nf(stat.SI, 1), nf(stat.kgh, 2), nf(curV || +P.v, 1), nf(b.z, 1), nf(b.p, 1), defs]; }
  function finishPass() {
    st = "idle"; done = true; const n = Math.max(1, np), zA = sZ / n, cv = Math.sqrt(Math.max(0, sZ2 / n - zA * zA)) / Math.max(0.1, zA), fr = (k) => pfc[k] / n;
    const score = Math.round(clamp(100 - 40 * fr(0) - 25 * fr(1) - 30 * fr(3) - 20 * fr(4) - 60 * fr(5) - 10 * fr(6) - 120 * Math.max(0, cv - 0.06), 0, 100));
    const defs = DEF.filter(([b]) => pf & b).map(([b, nm]) => `${nm} ${Math.round(pfc[Math.log2(b)] / n * 100)}%`);
    X.row(rowOf({ z: zA, p: sP / n }, (defs.join(", ") || "согоггүй") + ` · оноо ${score}`));
    X.act("weld", { n: "Гох дарж гагнах", icon: "play" }); X.step(2); X.step(6);
    const t = tP(), zr = Math.max(3, 0.7 * t);
    X.result(`<b>Булангийн оёдол дууслаа — оноо ${score}/100.</b> Горим: ${MIGN[stat.mk]}, I ≈ ${nf(stat.I, 0)} А, U ≈ ${nf(stat.U, 1)} В, Q = ${nf(sQ / n, 2)} кЖ/мм. Катет z = ${nf(zA, 1)} мм (зөвлөмж ≈ 0.7·s = ${nf(zr, 1)} мм; хоолой a = 0.7·z = ${nf(0.7 * zA, 1)} мм), жигд бус байдал ${nf(cv * 100, 0)} %, нэвтрэлт p ≈ ${nf(sP / n, 1)} мм. ` +
      `Үсрэлт ${nf(stat.SI, 1)} %, бүтээмж ${nf(stat.kgh, 2)} кг/ц. ${defs.length ? "Согог: " + defs.join(", ") + "." : "Согоггүй."}${stat.mk === "sc" && t >= 8 ? " Зузаан хавтанд богино залгааны «хүйтэн» горим дутуу хайлалтад хүргэдэг — шүршилт эсвэл импульс ашигла." : ""}`);
  }
  function resetPart() { st = "idle"; x = 0; done = false; np = 0; lastSmp = -9; lastRip = -9; pf = 0; pfc.fill(0); sQ = sZ = sZ2 = sP = 0; glowT = 0; BD.clear(); SP.clear(); SM.clear(); X.act("weld", { n: "Гох дарж гагнах", icon: "play" }); }
  function chartUI() {
    const g = GG(), d = WW().d, Itr = g.ktr ? g.ktr * d : 0, pts = []; for (let I = 0; I <= 400; I += 20) pts.push([I, +(+P.U - RS * I).toFixed(2)]);
    X.chartCfg({ lines: Itr ? [{ x: Itr, n: `I_шилж ≈ ${nf(Itr, 0)} А`, c: "#f59e0b" }] : [] }); X.plotSet(0, pts);
  }
  function drawScope() {
    brd.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "ОСЦИЛЛОГРАФ · U (шар), I (цэнхэр) · 30 мс", 26, 34, { f: F(28, 800), c: "#93c5fd" });
      txt(c, stat.ok ? MIGN[stat.mk] : "—", W - 26, 34, { f: F(26, 800), c: "#fde68a", a: "right" });
      const x0 = 90, y0 = 70, pw = W - 180, ph = H - 210, sx = (i) => x0 + i / (PBN - 1) * pw, sU = (u) => y0 + ph - clamp(u / 45, 0, 1) * ph, sI = (I) => y0 + ph - clamp(I / 450, 0, 1) * ph;
      c.fillStyle = "#020617"; c.fillRect(x0, y0, pw, ph); c.strokeStyle = "rgba(148,163,184,.2)"; c.lineWidth = 1;
      for (let k = 0; k <= 6; k++) { const xx = x0 + pw * k / 6; c.beginPath(); c.moveTo(xx, y0); c.lineTo(xx, y0 + ph); c.stroke(); txt(c, `${k * 5}`, xx, y0 + ph + 18, { f: F(18, 600), c: "#94a3b8", a: "center" }); }
      for (let k = 0; k <= 3; k++) { const yy = y0 + ph * k / 3; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + pw, yy); c.stroke(); txt(c, `${45 - k * 15}`, x0 - 10, yy, { f: F(18, 700), c: "#facc15", a: "right" }); txt(c, `${450 - k * 150}`, x0 + pw + 10, yy, { f: F(18, 700), c: "#38bdf8" }); }
      txt(c, "В", x0 - 10, y0 - 14, { f: F(18, 800), c: "#facc15", a: "right" }); txt(c, "А", x0 + pw + 10, y0 - 14, { f: F(18, 800), c: "#38bdf8" }); txt(c, "t, мс", x0 + pw / 2, y0 + ph + 44, { f: F(18, 700), c: "#94a3b8", a: "center" });
      if (pbN) { [[1, "#facc15", sU], [0, "#38bdf8", sI]].forEach(([ch, col, sy]) => { c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); for (let i = 0; i < pbN; i++) { const yy = sy(PB[i * 6 + ch]); i ? c.lineTo(sx(i), yy) : c.moveTo(sx(i), yy); } c.stroke(); });
        const ci = Math.min(pbN - 1, Math.floor(pbT / DTR)); c.strokeStyle = "#f472b6"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(ci), y0); c.lineTo(sx(ci), y0 + ph); c.stroke(); }
      else txt(c, "Бичлэг алга", x0 + pw / 2, y0 + ph / 2, { f: F(24, 700), c: "#64748b", a: "center" });
      const e = eqm();
      txt(c, `I = ${nf(stat.I, 0)} А · U = ${nf(stat.U, 1)} В · богино залгаа ${nf(stat.fsc, 0)} Гц (${nf(stat.shp, 0)} %) · дусал ${nf(stat.fdr, 0)} Гц`, 26, H - 70, { f: F(22, 700), c: "#e2e8f0" });
      txt(c, `Үсрэлт ${nf(stat.SI, 1)} % · ${nf(stat.kgh, 2)} кг/ц · I_шилж ${Number.isFinite(e.Itr) ? nf(e.Itr, 0) + " А" : "байхгүй (CO₂)"} · L = ${40 + 4 * +P.ind} мкГн${st === "weld" ? "" : " · урьдчилсан тооцоо"}`, 26, H - 32, { f: F(21, 700), c: "#cbd5e1" });
    });
  }
  function playback(dt) {
    if (!pbN) { [dWire, dDrop, dBr, dArc].forEach((m) => (m.visible = false)); return; }
    pbT += dt * 0.01; if (pbT >= pbN * DTR) { if (st === "weld") grab(); pbT = 0; lastS = -1; }
    const i = Math.min(pbN - 1, Math.floor(pbT / DTR)), o = i * 6, d = WW().d, la = PB[o + 2], D = Math.max(PB[o + 3], 0.35 * d), s = PB[o + 4];
    const yEnd = Y0d + (s >= 0 ? 0.5 * D * (1 - 0.5 * s) : la + 0.5 * D) * KD, yTop = 0.3 + 2.15;
    dWire.visible = dDrop.visible = true; dWire.position.y = yEnd; dWire.scale.set(d / 2 * KD, Math.max(0.01, yTop - yEnd), d / 2 * KD);
    dDrop.position.y = yEnd; dDrop.scale.set(D / 2 * KD, D / 2 * KD * (s >= 0 ? 1 + 0.25 * s : 1.05), D / 2 * KD);
    dBr.visible = s >= 0; if (s >= 0) { const rb = Math.max(0.12, 1 - 0.85 * s) * D / 2 * KD * 0.8; dBr.position.y = Y0d - 0.02; dBr.scale.set(rb, Math.max(0.01, yEnd - Y0d + 0.02), rb); }
    dArc.visible = s < 0 && la > 0.05; if (dArc.visible) { const lb = la * KD; dArc.position.y = Y0d; dArc.scale.set((D / 2 + 1.1 * la) * KD, lb, (D / 2 + 1.1 * la) * KD * 0.6); dArcM.uniforms.uInt.value = 0.5 + PB[o] / 300; dArcM.uniforms.uTime.value += dt; }
    let fk = 0; for (let j = i; j >= Math.max(0, i - 90) && fk < 3; j--) { const dd = PB[j * 6 + 5]; if (dd > 0) { const tau = (i - j) * DTR * 1000, laj = PB[j * 6 + 2], y = laj + 0.5 * dd - tau * (dd < 1.3 * d ? 1.6 : 0.7); if (y > 0) { const m = dFly[fk++]; m.visible = true; m.position.y = Y0d + y * KD; m.scale.setScalar(dd / 2 * KD); } } }
    for (; fk < 3; fk++) dFly[fk].visible = false;
    if (lastS >= 0 && s < 0) { hm.localToWorld(_a.set(0, Y0d + 0.1, 0.1)); const k = 4 + Math.floor(PB[o] / 40); for (let q = 0; q < k; q++) { const a = RV() * TAU, sp = 3 + RV() * 6; SP.emit(_a.x, _a.y, _a.z, Math.cos(a) * sp, 2 + RV() * 5, Math.sin(a) * sp * 0.4 + 1, 0.4 + RV() * 0.4, 0.03 + RV() * 0.03); } }
    lastS = s; dPoolM.uniforms.uTime.value += dt * 0.2;
  }

  const I = {
    title: "MIG/MAG гагнуур: утас өгөх хурд, хүчдэл, хийнээс дусал шилжих горим, U–I ажлын цэг",
    goal: "Хагас автомат аппаратаар тавр холбоосны <b>булангийн оёдол</b> татна. Утас өгөх хурд (WFS), хүчдэл, хамгаалах хий, утасны гаргалт (CTWD), индукцийг өөрчилж <b>богино залгаа, том дусал, шүршилт, импульс</b> горимыг осциллограмм ба өндөр хурдны камерын бичлэгээр таньж, <b>шилжилтийн гүйдэл</b>, үсрэлтийн индекс, хайлуулах бүтээмж (кг/ц), катет ба нэвтрэлтийг харьцуулна; U–I хавтгайд ажлын цэгийг бүртгэнэ.",
    kit: ["Хагас автомат CV инвертор (≤ 300 А), 4 өнхрүүшт утас өгөгч, индукцийн тохируулга", "ER70S-6 (G3Si1) утас Ø0.8/1.0/1.2, 15 кг ороомог", "Хий: M21, M20, CO₂, Ar; редуктор, бөмбөлөгт урсгал хэмжигч", "Тавр холбоос S235, 3/6/10 мм", "Осциллограф (хүчдэлийн датчик, гүйдлийн Холлын мэдрэгч), өндөр хурдны камер", "Маск, бээлий, хайч, утас таслагч бахь"],
    theory: "<p><b>Утас хайлах тэгшитгэл:</b> WFS = a·I + b·L·I² — эхний гишүүн нь анодын/катодын дулаан, хоёр дахь нь утасны гаргалт L дахь Жоулийн халаалт. Тиймээс WFS-ийг тохируулахад гүйдэл <b>өөрөө тогтоно</b>; CTWD ихсэхэд ижил WFS-д гүйдэл буурна.</p>" +
      "<p><b>Нумын өөрийгөө тохируулах чанар (CV):</b> U<sub>т</sub> − R·I = U₀ + E·l + R<sub>г</sub>·I. Нум богиносоход гүйдэл өсч утас хурдан хайлна → урт сэргэнэ. Хэлхээ: L·dI/dt = U<sub>т</sub> − R·I − U<sub>ачаа</sub>; индукц L нь богино залгааны үеийн dI/dt-г хязгаарлаж үсрэлтийг бууруулна.</p>" +
      "<p><b>Шилжилтийн горим:</b> бага хүчдэл/гүйдэлд дусал ванн руу хүрч <b>богино залгаа</b> үүснэ (50–200 Гц); гүүр ∫I²dt-ээр хумигдаж тасарна. Дунд хүчдэлд дусал утаснаас том болж хүндийн хүчээр унана — <b>том дусал</b> (CO₂-д түлхэгдэж их үсрэлттэй). Ar-баян хольцод I > I<sub>шилж</sub> (≈ 180–200·d А) үед жижиг дуслын урсгал — <b>шүршилт</b>. <b>Импульс</b>: оргил гүйдэл I<sub>p</sub> > I<sub>шилж</sub> үед импульс бүрт нэг дусал, суурь гүйдэл бага → дундаж гүйдэл I<sub>шилж</sub>-ээс доогуур байж шүршилтийн давуу талыг өгнө.</p>" +
      "<p><b>Бүтээмж:</b> G = ρ·(πd²/4)·WFS·(1 − SI) кг/ц; <b>үсрэлтийн индекс</b> SI = m<sub>үсрэлт</sub>/m<sub>утас</sub>. <b>Q</b> = 0.8·U·I/v (EN 1011-1). Булангийн оёдол: A = WFS·πd²/4·(1 − SI)/v ≈ z²/2 → катет z, хоолой a ≈ 0.7·z.</p>" +
      "<p><b>Хий:</b> 12–18 л/мин (≈ 10–15 × d<sub>хошуу</sub>/10); < 8 л/мин эсвэл > 24 л/мин (турбулент), CTWD > 22 мм — сүв. Цэвэр Ar ганд нум тогтворгүй, ирмэг идэгдэнэ. Энд ашигласан коэффициентүүд сургалтын утга.</p>",
    safety: "Нумын хэт ягаан цацраг MMA-аас хүчтэй (Ar хольц): маск DIN 11–13, арьсаа бүрэн хаана. Хийн баллоныг гинжээр бэхэлнэ. Контакт хошуу ба утас гүйдэлтэй — гох дарсан үед утсанд гар хүргэхгүй, утсыг горелкоос гаргахдаа нүүр рүүгээ чиглүүлэхгүй. Хаалттай өрөөнд CO₂/Ar хуримтлагдаж амьсгал боогдуулна — агааржуулалт заавал. Утааг соруулж, цайрдсан ганг гагнахдаа амьсгалын хамгаалалт хэрэглэнэ.",
    steps: ["Утас, хий, хавтангийн зузааныг сонгож хийн зарцуулалтыг 12–18 л/мин тохируулах", "WFS ба хүчдэлийг тохируулж (synergic) осциллограммаар шилжилтийн горимыг тодорхойлох", "CTWD ≈ 10–15d, налууг 5–15° түлхэх, ажлын өнцөг 45° барьж оёдол татах", "Индукцийг өөрчилж богино залгааны давтамж, үсрэлтийн өөрчлөлтийг ажиглах", "Хүчдэл/WFS-ийг өсгөж том дусал → шүршилт рүү шилжүүлж шилжилтийн гүйдлийг олох", "Импульс горимыг туршиж дундаж гүйдэл, үсрэлтийг харьцуулах", "Ажлын цэгүүдийг U–I графикт бүртгэж катет, нэвтрэлт, кг/ц-ийг үнэлэх"],
    params: [
      { k: "wd", n: "Утасны голч", opts: [[0.8, "Ø0.8 мм"], [1, "Ø1.0 мм"], [1.2, "Ø1.2 мм"]], v: 1 },
      { k: "gas", n: "Хамгаалах хий", opts: Object.entries(GAS).map(([k, g]) => [k, g.n]), v: "m21" },
      { k: "wfs", n: "Утас өгөх хурд WFS", u: "м/мин", min: 2, max: 16, step: 0.1, v: 5 },
      { k: "U", n: "Хүчдэл U (тохируулга)", u: "В", min: 14, max: 34, step: 0.2, v: 19 },
      { k: "ctwd", n: "Контакт хошуу–хавтан зай CTWD", u: "мм", min: 8, max: 30, step: 1, v: 15 },
      { k: "ind", n: "Индукц", u: "%", min: 0, max: 100, step: 5, v: 40 },
      { k: "pulse", n: "Импульс горим (synergic)", bool: true, v: false },
      { k: "flow", n: "Хийн зарцуулалт", u: "л/мин", min: 4, max: 30, step: 1, v: 14 },
      { k: "v", n: "Явах хурд v", u: "мм/с", min: 2, max: 12, step: 0.1, v: 5 },
      { k: "ang", n: "Горелкийн налуу (түлхэх +, татах −)", u: "°", min: -25, max: 25, step: 1, v: 10 },
      { k: "t", n: "Хавтангийн зузаан s", opts: [[3, "3 мм"], [6, "6 мм"], [10, "10 мм"]], v: 6 },
      { k: "skill", n: "Гарын тогтвортой байдал", opts: [["nov", "Анхан шат"], ["mid", "Дунд"], ["pro", "Туршлагатай"]], v: "mid" },
      { k: "follow", n: "Камер нумыг дагах", bool: true, v: true },
    ],
    actions: [{ k: "weld", n: "Гох дарж гагнах", pri: true, icon: "play" }, { k: "syn", n: "Synergic: хүчдэлийг WFS-д тааруулах", icon: "zap" }, { k: "rec", n: "Ажлын цэг бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ эд анги", icon: "shuffle" }],
    chart: { x: "Гүйдэл I, А", y: "Хүчдэл U, В", type: "both", series: [{ n: "CV эх үүсвэр: U = U_т − R·I", c: "#2563eb" }, { n: "Бүртгэсэн ажлын цэг", c: "#e11d48" }, { n: "Одоогийн цэг", c: "#16a34a" }], xr: [0, 400], yr: [5, 40] },
    cols: ["WFS, м/мин", "U_т, В", "Хий, утас", "I, А", "U, В", "Горим", "f богино, Гц", "Үсрэлт, %", "кг/ц", "v, мм/с", "Катет z, мм", "p, мм", "Согог · оноо"],
    view: { pos: [0.7, 2.5, 3.9], target: [-0.3, 0.75, -0.7] },
    reset() { seed = mkSeed(); R = rng(seed); RV = rng(seed ^ 0x27d4eb2d); resetPart(); buildJoint(); recPts = []; X.plotClear(); chartUI(); preview(); drawScope(); setS(gLab, [GG().s]); bt.g.children[0].material.color.copy(X.col(GG().bc)); X.result(null); },
    onParam(k) {
      if (k === "t") { resetPart(); buildJoint(); }
      if (k === "gas") { setS(gLab, [GG().s]); bt.g.children[0].material.color.copy(X.col(GG().bc)); if (P.gas === "co2" && P.pulse) X.note("CO₂-д шүршилт/импульс горим үүсэхгүй (шилжилтийн гүйдэл байхгүй)", true); if (P.gas === "ar") X.note("Цэвэр Ar-д ган гагнахад нум тогтворгүй, оёдол ирмэг идэгдэнэ — 2–18 % CO₂ эсвэл O₂ нэмнэ", true); }
      if (k === "pulse" && P.pulse) X.step(5);
      if (k === "ind") X.step(3);
      if (k === "U" || k === "wfs") X.step(1);
      if (k === "gas" || k === "wd" || k === "flow" || k === "t") X.step(0);
      if (k === "U" || k === "wfs" || k === "gas" || k === "wd" || k === "pulse") { const e = eqm(); if (e.mk === "spray" || e.mk === "glob") X.step(4); }
      if (k !== "follow" && k !== "skill" && k !== "v" && k !== "ang" && k !== "flow" && st !== "weld") preview();
      chartUI(); drawScope();
    },
    onAction(k) {
      if (k === "weld") {
        if (st === "idle") { if (done) { X.note("Оёдол дууссан — «Шинэ эд анги» товчоор шинийг тавина"); return; } st = "pre"; tPre = 0; X.act("weld", { n: "Гох суллах", icon: "stop" }); follow(3.6); X.step(2); }
        else { st = "idle"; glowT = 1; X.act("weld", { n: x > 0 ? "Гох дарж үргэлжлүүлэх" : "Гох дарж гагнах", icon: "play" }); }
      } else if (k === "syn") { const u = +synU().toFixed(1); X.setParam("U", u); I.onParam("U"); X.note(`Synergic муруй: WFS ${nf(+P.wfs, 1)} м/мин → U ≈ ${nf(u, 1)} В (${MIGN[eqm().mk]})`); }
      else if (k === "rec") {
        if (st !== "weld") { simInit(+P.ctwd); simRun(0.03, +P.ctwd); for (const q in W8) W8[q] = 0; simRun(0.15, +P.ctwd); simRun(0.15, +P.ctwd); closeWin(); grab(); spAcc = 0; }
        X.row(rowOf(bead(+P.v, +P.ang), "ажлын цэг")); recPts.push([+stat.I.toFixed(1), +stat.U.toFixed(2)]); X.plotSet(1, recPts.slice(-60)); X.step(6); drawScope();
      } else if (k === "new") { resetPart(); X.result(null); X.note("Шинэ тавр холбоос тавьлаа"); }
    },
    tick(dt, t) {
      const sk = SKM[P.skill] || SKM.mid; trA += dt; while (trA >= 0.01) { trA -= 0.01; nc = ou(nc, R, 0.5, sk.c, 0.01); na = ou(na, R, 0.8, sk.a, 0.01); nv = ou(nv, R, 0.9, sk.v, 0.01); }
      if (st === "pre") { tPre += dt; if (tPre >= 0.25) { st = "weld"; simInit(ctwdE()); } }
      const ce = ctwdE(), ang = +P.ang + na, tt = tP();
      if (st === "weld") {
        simRun(dt, ce); const v = Math.max(0.5, +P.v * (1 + nv)); curV = v; x += v * dt;
        if (x - lastSmp >= 2) { lastSmp = x; sample(v, ang, ce); }
        if (x - lastRip >= RIP && np) { lastRip = x; ripple(np - 1, 1, x); }
        if (x >= LEN) { x = LEN; finishPass(); }
        if (g2(dt)) X.plotSet(2, [[+stat.I.toFixed(1), +stat.U.toFixed(2)]]);
      }
      // нумын цэг ба горелк
      const on = st === "weld", zb = np ? SB[(np - 1) * SW + 1] : 4, a = ang * D2R;
      ax = XS + x * MM; ay = YT + (tt + 0.33 * zb) * MM; az = (tt / 2 + 0.33 * zb) * MM;
      _b.set(-Math.sin(a), Math.cos(a) * 0.7071, Math.cos(a) * 0.7071).normalize();
      tg.position.set(ax, ay, az); tg.quaternion.setFromUnitVectors(UP, _b);
      const laV = on ? (S.sh ? 0 : clamp(S.la, 0, 12)) : 12, wr = WW().d / 2 * MM * 1.6;
      wire.position.y = laV * MM; wire.scale.set(wr, Math.max(0.001, (ce - laV) * MM), wr); upG.position.y = ce * MM;
      hEnd.getWorldPosition(_a); tCab.set(_a.x, _a.y, _a.z, 2.95, 0.45, 0.1, 0.5 + 0.08 * Math.sin(t * 0.6));
      const fl = 0.75 + 0.25 * RV(), arcOn = on && !S.sh && S.la > 0.05;
      arcMesh.visible = hal.visible = arcOn;
      if (arcOn) { arcMesh.position.set(ax, ay, az); arcMesh.quaternion.copy(tg.quaternion); const ar = (WW().d / 2 + 0.5 * S.la + 0.8) * MM; arcMesh.scale.set(ar, S.la * MM, ar); arcM.uniforms.uTime.value = t; arcM.uniforms.uInt.value = 0.6 + S.I / 300;
        hal.position.set(ax + _b.x * 0.01, ay + _b.y * 0.01 + 0.01, az + _b.z * 0.01); const hs2 = (0.2 + S.I / 650) * (0.85 + 0.3 * fl); hal.scale.set(hs2, hs2, 1); }
      light.position.set(ax, ay + 0.1, az + 0.1); light.intensity = on ? (S.sh ? 0.6 : 1.4 + S.I / 80) * fl : 0;
      glowT = on ? 1 : Math.max(0, glowT - dt * 0.9);
      pool.visible = glowT > 0.02; if (pool.visible) { const wP = zb * 1.2; pool.position.set(ax - 0.5 * wP * MM, ay - 0.3 * MM, az); pool.quaternion.setFromAxisAngle(_a.set(1, 0, 0), Math.PI / 4); pool.scale.set(1.2 * wP * MM, 0.4 * MM, 0.5 * wP * MM); poolM.uniforms.uTime.value = t; poolM.uniforms.uHeat.value = 0.25 + 0.95 * glowT * glowT; }
      if (on) { const nE = Math.min(22, Math.floor(spAcc * 140 + RV() * 1.2)); spAcc = 0; for (let i = 0; i < nE; i++) { const s = 10 + RV() * 26, aa = RV() * TAU, el = 0.2 + RV() * 1.1; SP.emit(ax, ay + 0.01, az, Math.cos(aa) * Math.cos(el) * s, Math.sin(el) * s, Math.sin(aa) * Math.cos(el) * s + 4, 0.35 + RV() * 0.7, 0.02 + RV() * 0.02); }
        if (RV() < dt * 18) SM.emit(ax, ay + 0.04, az + 0.03, (RV() - 0.5) * 0.4, 1.4 + RV(), (RV() - 0.5) * 0.4, 2 + RV(), 0.13 + RV() * 0.1); }
      SP.step(dt, floorF, 98, 0.35, 0.3);
      SM.step(dt, -5, -0.6, 0.5, 0, null); if (g2(dt)) { SP.px(X); SM.px(X); }
      BD.cool(dt, 2.0); playback(dt);
      spin.rotation.x -= (on ? +P.wfs * 1000 / 60 : 0) / 120 * dt; fmB.position.y = 10.85 + clamp(+P.flow / 30, 0, 1) * 0.65;
      if (g5(dt)) setS(src.scr, [`${nf(+P.wfs, 1)} м/мин`, on ? `${nf(stat.U, 1)} В ${nf(stat.I, 0)} А` : `${nf(+P.U, 1)} В`]);
      if (g6(dt)) drawScope();
      if (on && g3(dt)) follow();
      setL(lblS, on ? `${MIGN[stat.mk]} · CTWD ${nf(ce, 0)} мм · ${nf(stat.I, 0)} А` : done ? "Оёдол дууссан" : "");
    },
    read() {
      const e = eqm(), w = WW(), on = st === "weld", b = bead(+P.v, +P.ang);
      return [["Утас / хий", `Ø${w.d} · ${GG().s}`], ["Дундаж гүйдэл I", nf(stat.I, 0), "А"], ["Дундаж хүчдэл U", nf(stat.U, 1), "В"], ["Таамаг I (тэнцвэр)", nf(e.I, 0), "А"], ["Нумын урт (дундаж)", nf(stat.la, 1), "мм"],
        ["Шилжилтийн горим", stat.ok ? MIGN[stat.mk] : MIGN[e.mk]], ["Богино залгаа", `${nf(stat.fsc, 0)} Гц · ${nf(stat.shp, 0)} %`], ["Дусал салах давтамж", nf(stat.fdr, 0), "Гц"], ["Үсрэлтийн индекс SI", nf(stat.SI, 1), "%"],
        ["Хайлуулах бүтээмж", nf(stat.kgh, 2), "кг/ц"], ["CTWD / утасны гаргалт", `${nf(on ? ctwdE() : +P.ctwd, 1)} / ${nf(S.Ls, 1)}`, "мм"], ["Индукц L", String(40 + 4 * +P.ind), "мкГн"],
        ["Шилжилтийн гүйдэл I_шилж", Number.isFinite(e.Itr) ? nf(e.Itr, 0) : "байхгүй", "А"], ["Дулааны оруулга Q", nf(b.Q, 2), "кЖ/мм"], ["Катет z / нэвтрэлт p", `${nf(b.z, 1)} / ${nf(b.p, 1)}`, "мм"], ["Байрлал x", nf(x, 0), "мм"]];
    },
    busy: () => st !== "idle",
    snap() { const s = []; for (let i = 0; i < np; i++) for (let q = 0; q < SW; q++) s.push(+SB[i * SW + q].toFixed(2)); return { seed, st: st === "pre" ? "weld" : st, x, done, np, s, pf, pfc: Array.from(pfc), sQ, sZ, sZ2, sP, recPts: recPts.slice(-60), stat: Object.assign({}, stat) }; },
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; R = rng(seed); RV = rng(seed ^ 0x27d4eb2d);
      BD.clear(); np = Math.min(SPP, s.np | 0); const ss = s.s || []; for (let i = 0; i < np * SW; i++) SB[i] = +ss[i] || 0;
      for (let i = 0; i < np; i++) ripple(i, 0);
      x = clamp(+s.x || 0, 0, LEN); done = !!s.done; pf = s.pf | 0; (s.pfc || []).forEach((v, i) => { if (i < 8) pfc[i] = v | 0; }); sQ = +s.sQ || 0; sZ = +s.sZ || 0; sZ2 = +s.sZ2 || 0; sP = +s.sP || 0; lastSmp = lastRip = x;
      if (s.stat && typeof s.stat === "object") for (const k in stat) { if (!(k in s.stat)) continue; const v = s.stat[k];
        stat[k] = k === "mk" ? (Object.prototype.hasOwnProperty.call(MIGN, v) ? v : "sc") : k === "ok" ? !!v : (Number.isFinite(+v) ? +v : 0); }
      recPts = Array.isArray(s.recPts) ? s.recPts.map((p) => [+p[0] || 0, +p[1] || 0]) : []; X.plotSet(1, recPts);
      st = s.st === "weld" && !done ? "weld" : "idle"; if (st === "weld") simInit(+P.ctwd);
      X.act("weld", st === "weld" ? { n: "Гох суллах", icon: "stop" } : { n: x > 0 && !done ? "Гох дарж үргэлжлүүлэх" : "Гох дарж гагнах", icon: "play" }); chartUI(); drawScope();
    },
    dispose() { BD.dispose(); hTex.dispose(); arcG.dispose(); sphG.dispose(); [base, web].forEach((m) => m?.geometry.dispose()); stM.dispose(); },
  };
  return I;
};

/* ======================= tig — TIG (GTAW): нимгэн хуудасны тулгаа оёдол ======================= */
// Em — хайлуулах эрчим хүч (Ж/мм³), C — хайлуулах АҮК-ийн хэмжүүр (Вт·мм/с), rc — ρc (Ж/(мм³·К)), Tm — хайлах T (°C), asp — нэвтрэлтийн хэлбэрийн
// засвар, bt — нэвт шатах босго W_ар > bt₀·s + bt₁ (мм), tp — ванн бүрэлдэх хугацааны тогтмол (с), ts — хуудас хөрөх τ (с) — бүгд сургалтын утга
const TM = {
  cs: { n: "Нүүрстөрөгчит ган S235", s: "S235", c: "#717a85", bead: "#9aa3ad", Em: 10, C: 2000, rc: 3.6e-3, Tm: 1500, asp: 1, bt: [2.2, 2.0], tp: 0.45, ts: 45 },
  ss: { n: "Зэвэрдэггүй ган AISI 304", s: "AISI 304", c: "#b7bfc8", bead: "#c9ced4", Em: 9.6, C: 1500, rc: 3.9e-3, Tm: 1420, asp: 1.05, bt: [2.0, 1.8], tp: 0.5, ts: 60 },
  al: { n: "Хөнгөн цагаан AlMg3 (EN AW-5754)", s: "AlMg3", c: "#ced4da", bead: "#e3e7eb", Em: 2.5, C: 5000, rc: 2.4e-3, Tm: 610, asp: 0.95, bt: [2.6, 2.4], tp: 1.0, ts: 30 },
};
const TWC = { 1.6: [150, 10], 2.4: [250, 20], 3.2: [400, 30] };              // WL20, DC−: дээд/доод гүйдэл, А (ISO 6848-ын үйлдвэрлэгчийн хүснэгтээс)
const TINT = ["#c9ced4", "#d6c07f", "#c48a35", "#8a5590", "#3f62a8", "#4b5058"], TINTN = ["мөнгөлөг", "сүрлэн шар", "алтлаг", "нил ягаан", "цэнхэр", "саарал"];
const POLN = { dcen: "DC−", dcep: "DC+", ac: "AC" };

M.tig = (X) => {
  const P = X.p, LOW = isLow(), MT = () => TM[P.mat] || TM.ss, tP = () => +P.t || 1.5;
  const LEN = 300, XS = -1.5, Y0 = 0.32, SW = 10, SPP = 160, NRIP = LOW ? 700 : 1200, STK = 4;
  const SB = new Float32Array(SPP * SW), WN = new Float32Array(4), MO = {}, MQ = {};
  const DEF = [[1, "нэвтрээгүй"], [2, "хүйтэн давхарлалт"], [4, "вольфрам орсон"], [8, "сүв/исэлдэлт"], [16, "дутуу дүүргэлт"], [32, "нэвт шатсан"], [64, "хэт өнгө"], [128, "тогоон хагарал"]];
  const SKT = { nov: { l: 0.42, v: 0.1, a: 4, c: 1 }, mid: { l: 0.2, v: 0.05, a: 2.5, c: 0.45 }, pro: { l: 0.09, v: 0.025, a: 1.2, c: 0.15 } };
  const curI = () => 5 + (clamp(+P.Imax || 100, 5, 300) - 5) * clamp(+P.ped || 0, 0, 100) / 100;
  const balF = () => clamp(+P.bal || 70, 50, 90) / 100;
  const epF = () => P.pol === "dcen" ? 0 : P.pol === "dcep" ? 1 : 1 - balF();                       // электрод «+» байх хугацааны хувь
  const fW = () => P.pol === "dcen" ? 0.7 : P.pol === "dcep" ? 0.3 : 0.3 + 0.4 * balF();             // ажлын хэсэгт очих дулааны хувь
  const tipA = () => clamp(+P.tip || 30, 15, 90);
  const capW = () => (TWC[P.wd] || TWC[1.6])[0] * Math.exp(-1.7 * epF()) * (0.75 + 0.25 * Math.min(1.4, tipA() / 30));
  const shield = (l, a) => { const f = +P.flow || 0; return clamp(sm(2.5, 6, f) * (1 - 0.6 * sm(14, 22, f)) * (1 - 0.7 * sm(25, 45, Math.abs(a))) * (1 - 0.5 * sm(4, 6.5, l)), 0, 1); };
  const postReq = (I) => Math.max(3, I / 10);
  const alBad = () => P.mat === "al" && (P.pol === "dcen" || (P.pol === "ac" && balF() > 0.85));
  // ---- загвар: нумын хүчдэл, ажилд очих чадал, хайлсан талбай, ванны өргөн/нэвтрэлт ----
  function mdl(o, I, l, v, tq, Ts) {
    const m = MT(), t = tP(), ll = Math.max(0.2, l), vv = Math.max(0.3, v);
    const U = 9.5 + 0.8 * ll + 0.012 * I + (P.pol === "ac" ? 1.5 : 0);
    const Ie = P.pulse ? 0.65 * I : I, Pw = 0.6 * fW() / 0.7 * U * Ie;                       // импульс: I_дундаж = I_p(0.5 + 0.5·0.3)
    const em = Math.max(0.3, 1 - 0.85 * Ts / m.Tm) * m.Em, etam = 0.48 * (1 - Math.exp(-Pw * (vv + 1.2 / Math.sqrt(t)) / m.C)); // + нимгэн хуудасны 2D дулаан (бага хурдад хуримтлагдана)
    const A = etam * Pw / (vv * em);
    const pf = P.pol === "dcen" ? 1 : P.pol === "dcep" ? 0.45 : 0.6 + 0.4 * balF();
    const asp = clamp(0.26 * Math.pow(Math.max(5, I) / 70, 0.4) * Math.pow(tipA() / 30, 0.3) * Math.pow(2.5 / ll, 0.35) * pf * (0.6 + 0.4 * tq) * m.asp, 0.1, 0.9);
    const W = Math.sqrt(4 * A / (Math.PI * asp)), p = asp * W;
    o.U = U; o.Ie = Ie; o.Pw = Pw; o.etam = etam; o.A = A; o.W = W; o.p = p; o.Wr = p > t ? W * Math.sqrt(1 - (t / p) ** 2) : 0;
    o.Q = 0.6 * U * Ie / vv / 1000; o.bt = m.bt[0] * t + m.bt[1]; return o;
  }
  // зөвлөх цонх: WN = [v_доод (нэвт шатахгүй), v_дээд (бүрэн нэвтрэлт), I_доод, I_дээд]
  function wins(l, tq, Ts) {
    const t = tP(), I0 = curI(), v0 = +P.v || 2.5; WN.fill(0); let a = -1, b = -1, c2 = -1, d = -1;
    for (let v = 0.3; v <= 8.001; v += 0.1) { mdl(MQ, I0, l, v, tq, Ts); if (a < 0 && MQ.Wr <= MQ.bt) a = v; if (MQ.p >= 0.92 * t) b = v; }
    for (let i = 5; i <= 300; i += 2) { mdl(MQ, i, l, v0, tq, Ts); if (c2 < 0 && MQ.p >= 0.92 * t) c2 = i; if (MQ.Wr <= MQ.bt) d = i; }
    WN[0] = Math.max(0, a); WN[1] = Math.max(0, b); WN[2] = Math.max(0, c2); WN[3] = Math.max(0, d);
  }

  /* ---- 3D ---- */
  const tab = table(X, 4.4, 2.9); X.add(tab.g, 0, 0, 0);
  [-0.72, 0.72].forEach((z) => X.add(X.box(3.2, 0.2, 0.2, "#475569", { m: 0.6, r: 0.45 }), 0, tab.top, z));
  const shM = own(X, MT().c, { m: 0.7, r: 0.36 });
  const sheets = [1, -1].map((s) => { const b = X.box(3, 1, 0.75, shM); X.add(b, 0, Y0, s * 0.375); X.tag(b, "Сорилын хуудас 300×75 мм — тулгаа холбоос, завсаргүй (I ирмэг)"); return b; });
  const BD = beads(X, NRIP, { c: "#c9ced4", m: 0.75, r: 0.28 }); BD.g.position.set(XS, Y0, 0);
  const cT = TINT.map((h) => X.col(h)), cBT = X.col("#14171b"), cDk = X.col("#6c7077"), cMat = { cs: X.col(TM.cs.bead), ss: X.col(TM.ss.bead), al: X.col(TM.al.bead) }, cTmp = new T.Color();
  // горелк: local +y — нумын цэгээс горелк руу
  const tg = new T.Group(); X.add(tg);
  const tungM = own(X, "#b9c1c9", { m: 0.85, r: 0.3, e: "#ffb46b", ei: 0 }), tipG = new T.CylinderGeometry(1, 0.05, 1, 14, 1); tipG.translate(0, 0.5, 0);
  const tTip = new T.Mesh(tipG, tungM), tBody = X.cyl(1, 1, 1, tungM, { seg: 12 }), tBall = X.sphere(1, tungM, { seg: 14 }); tg.add(tTip, tBody, tBall);
  const cup = X.cyl(0.072, 0.05, 0.24, "#e9b8a8", { r: 0.75 }); tg.add(cup); X.tag(cup, "Керамик хошуу №6 (Ø9.5 мм) — аргоны урсгалыг чиглүүлнэ; вольфрам 3–5 мм цухуйна");
  const head = new T.Group(); tg.add(head);
  head.add(X.cyl(0.085, 0.085, 0.3, "#111827", { r: 0.5 })); const cap2 = X.cyl(0.05, 0.05, 0.42, "#1f2937", { r: 0.45 }); cap2.position.y = 0.3; head.add(cap2);
  const hnd = X.cyl(0.1, 0.11, 0.95, "#1f2937", { r: 0.6 }); hnd.position.set(0, 0.16, 0); hnd.rotation.z = 1.2; head.add(hnd);
  const hEnd = new T.Object3D(); hEnd.position.set(-Math.sin(1.2) * 0.95, 0.16 + Math.cos(1.2) * 0.95, 0); head.add(hEnd);
  X.tag(head, "TIG горелк: цангийн бариул, вольфрам электрод, арын таг, хийн хошуу — дөрөөгөөр гүйдлийг удирдана");
  const tCab = cable(X, 14, 0.04, "#111827");
  const shG = new T.CylinderGeometry(1, 0.62, 1, 20, 1, true); shG.translate(0, 0.5, 0);
  const shdM = glowMat(X, { core: "#dbeafe", edge: "#60a5fa", sharp: 0.6, jet: 2.5, flick: 0.2, int: 0.14 }), shroud = new T.Mesh(shG, shdM); shroud.renderOrder = 5; shroud.visible = false; X.g.add(shroud);
  // нэмэлт саваа
  const rodM = own(X, "#c3c9cf", { m: 0.8, r: 0.32 }), rod = X.cyl(1, 1, 1, rodM, { seg: 8 }); X.g.add(rod); X.tag(rod, "Нэмэлт саваа (ER308L / ER70S-2 / ER5356) — ванны урд ирмэгт дүрнэ");
  const RD = new T.Vector3(0.45, 0.32, -0.83).normalize();
  // дөрөө (шалан дээр), тэжээл үүсгүүр, аргон, хяналтын самбар
  const pedG = new T.Group(); X.add(pedG, 0.9, -9, 4.3, -0.3); pedG.add(X.rbox(0.9, 0.14, 1.25, 0.05, "#1f2937", { r: 0.6 }));
  const pedP = new T.Group(); pedP.position.set(0, 0.16, -0.5); pedG.add(pedP); const pp = X.rbox(0.8, 0.08, 1.15, 0.04, "#374151", { r: 0.5 }); pp.position.z = 0.55; pedP.add(pp);
  X.tag(pedG, "Хөлийн дөрөө — дарах тусам гүйдэл I = I_мин + (I_дээд − I_мин)·дөрөө", () => X.setParam("ped", +P.ped >= 90 ? 30 : clamp(+P.ped + 10, 0, 100)));
  const src = X.device({ w: 1.4, h: 1.1, d: 1.9, color: "#334155", screen: { w: 0.95, h: 0.38, y: 0.76, px: 320, bg: "#06140c", fg: "#7dffb2" }, knobs: [[-0.38, 0.3], [0, 0.3], [0.38, 0.3]], label: "TIG 250 AC/DC" });
  X.add(src.g, -3.15, 0, -0.35, 0.5); X.tag(src.g, "TIG инвертор AC/DC (CC): HF асаалт, AC баланс, импульс, дараах хий");
  const bt = bottle(X, "#2f6b45", null, { h: 10.5, r: 0.85 }); X.add(bt.g, -4.4, -9, -4.4);
  const gLab = X.screen(1.25, 0.46, { px: 256, bg: "#111827", fg: "#f8fafc" }); gLab.mesh.position.set(0, 9.45, 0.82); bt.g.add(gLab.mesh); setS(gLab, ["Ar 4.6 (I1)"]);
  const fmT = X.cyl(0.09, 0.09, 0.75, X.glass()); fmT.position.set(0.45, 11.15, 0); bt.g.add(fmT);
  const fmB = X.sphere(0.07, "#dc2626"); fmB.position.set(0.45, 11.2, 0); bt.g.add(fmB);
  X.tag(bt.g, "Аргоны баллон (ISO 14175 I1, 99.996 %), редуктор, урсгал хэмжигч");
  X.add(X.tube([[-4.4, 2.25, -4.4], [-4.1, 2.0, -3.2], [-3.6, 1.0, -1.3]], 0.028, "#1d4ed8"));
  const brd = board(X, 2.5, 1.56, { px: 1024, y: 0.3 }); X.add(brd.g, 2.65, 0, -1.75, -0.38); X.tag(brd.g, "Хяналтын дэлгэц: гүйдэл, нумын урт, хурд, ванны огтлол, вольфрамын төлөв");
  const gc = new T.Group(); X.add(gc, 1.35, Y0, 0.62); gc.add(X.box(0.3, 0.08, 0.16, "#b45309", { m: 0.6, r: 0.4 })); X.tag(gc, "Газардуулгын хавчаар");
  const hTex = haloTex(), arcG = new T.CylinderGeometry(0.4, 1, 1, 20, 4, true); arcG.translate(0, 0.5, 0);
  const arcM = glowMat(X, { core: "#f5f8ff", edge: "#7c8cff", sharp: 1.3, jet: 6, flick: 0.18 }), arcMesh = new T.Mesh(arcG, arcM); arcMesh.renderOrder = 8; arcMesh.visible = false; X.g.add(arcMesh);
  const hal = halo(X, hTex, "#dfe8ff"); hal.visible = false;
  const light = new T.PointLight(X.col("#dbe6ff"), 0, 6, 2); X.g.add(light);
  const poolM = poolMat(X), poolG = new T.SphereGeometry(1, 24, 8, 0, TAU, 0, Math.PI / 2), pool = new T.Mesh(poolG, poolM); pool.visible = false; pool.renderOrder = 2; X.g.add(pool);
  const SP = particles(X, LOW ? 240 : 500, {});
  X.label("TIG эх үүсвэр", [-3.15, 1.4, -0.35]); X.label("Хяналтын дэлгэц", [2.65, 2.15, -1.75]);
  const lblS = X.label("", [0.1, 0.95, 0.45], { cls: "big" }); lblS.show(false);

  /* ---- төлөв ---- */
  let st = "idle", x = 0, tS = 0, Wd = 0, rW = 0, moving = false, Ts = 0, tq = 1, contam = false, ball = false, tungL = 150, rodL = 450, bank = 0, AfS = 0, dabT = -1, dabAcc = 0;
  let pulPh = 0, lastHi = true, Iinst = 0, l = 2, vNow = 0, nl = 0, nv = 0, na = 0, dipT = 0, cBad = 0, coldN = 0, sh = 1, np = 0, lastSmp = -9, lastRip = -9, ripEv = false, lastI = 0, crack = false, done = false, glowT = 0;
  let pf = 0, pfc = new Uint16Array(8), sI = 0, sV = 0, sQ = 0, sW = 0, sW2 = 0, sWr = 0, pitS = 0, pitN = 0, tiM = 0, dabs = 0, acc = 0, seed = mkSeed(), R = rng(seed), RV = rng(seed ^ 0x2c1b3c6d), ax = XS, ay = Y0, az = 0, warned = 0;
  const g8 = gate(8), g10 = gate(10), g2 = gate(2), g3 = gate(3);
  const floorF = (px, pz) => Math.abs(pz) < 0.75 && Math.abs(px) < 1.5 ? Y0 + tP() * MM : Math.abs(pz) < 1.45 && Math.abs(px) < 2.2 ? tab.top : 0;
  const follow = (d) => { if (P.follow) X.look([ax, ay + 0.04, az], d); };
  function beadCol(ti, f) {
    if (f & 32) return cBT; const m = P.mat;
    if (m === "ss") return cT[clamp(Math.round(ti), 0, 5)];
    if (m === "al") return f & 8 ? cDk : cMat.al;
    return cTmp.copy(cMat.cs).lerp(cT[5], clamp(ti / 5, 0, 0.9));
  }
  function ripple(o, h, hl, xx = SB[o]) {
    const t = tP(), W = SB[o + 1], Wr = SB[o + 2], hc = SB[o + 4], f = SB[o + 6], ti = SB[o + 7];
    BD.add(xx, t - 0.06 + Math.min(0, hc), 0, hl, Math.max(0.14, hc + 0.14), Math.max(0.4, W / 2), 0, h, beadCol(ti, f), false);
    if (Wr > 0.2) BD.add(xx, 0.03, 0, hl, f & 32 ? 0.5 : clamp(0.15 + 0.1 * Wr, 0.15, 0.8), Wr / 2, Math.PI, h * 0.8, f & 32 ? cBT : beadCol(ti * 0.5, f & ~64), false);
  }
  function sample(v) {
    const t = tP(), o = Math.min(np, SPP - 1) * SW, pd = MO.p * rW, Wr = pd > t ? Wd * Math.sqrt(1 - (t / pd) ** 2) : 0;
    const hc = 4 * AfS / (Math.PI * Math.max(0.5, Wd)) - (Wr > 0 ? 0.18 * t * Wr / Math.max(0.5, Wd) + 0.05 : 0);
    let f = 0;
    if (pd < 0.85 * t || (P.mat === "al" && P.pol === "dcen")) f |= 1;
    if (coldN > 0) { f |= 2; coldN--; }
    if (cBad > 0) { f |= 4; cBad--; }
    if (sh < 0.6 || alBad()) f |= 8;
    if (Wr > 0 && hc < -0.1) f |= 16;
    if (Wr > MO.bt) f |= 32;
    const ti = clamp(MO.Q / (0.1 + 0.05 * t) - 0.6 + 3 * (1 - sh) + Ts / 300, 0, 5);
    if (P.mat !== "al" && ti >= 2.5) f |= 64;
    SB[o] = x; SB[o + 1] = Wd; SB[o + 2] = Wr; SB[o + 3] = pd; SB[o + 4] = hc; SB[o + 5] = MO.Q; SB[o + 6] = f; SB[o + 7] = ti; SB[o + 8] = MO.Ie; SB[o + 9] = v;
    if (np < SPP) np++; pf |= f; for (let k = 0; k < 8; k++) if (f & (1 << k)) pfc[k]++;
    sI += MO.Ie; sV += v; sQ += MO.Q; sW += Wd; sW2 += Wd * Wd; sWr += Wr; tiM = Math.max(tiM, ti);
    X.plot(0, x, +Wd.toFixed(2)); X.plot(1, x, +Wr.toFixed(2));
    if ((f & 32) && !(warned & 1)) { warned |= 1; X.note(`Нэвт шатлаа: ар талын өргөн ${nf(Wr, 1)} мм > ${nf(MO.bt, 1)} мм — дөрөөг сулал эсвэл хурдаа нэм`, true); }
    if ((f & 1) && moving && np > 6 && !(warned & 2)) { warned |= 2; X.note(P.mat === "al" && P.pol === "dcen" ? "Хөнгөн цагааны оксидын хальс (Al₂O₃, 2050 °C) DC−-д цэвэрлэгдэхгүй — AC сонго" : `Нэвтрээгүй: p ≈ ${nf(pd, 1)} мм < ${t} мм — гүйдэл нэм эсвэл удаашир`, true); }
  }
  function contaminate(msg) {
    contam = true; tq = Math.min(tq, 0.35); cBad = 5; tungM.color.set("#6b5a49");
    for (let i = 0; i < 26; i++) { const s = 6 + RV() * 16, a = RV() * TAU, el = 0.3 + RV() * 1.0; SP.emit(ax, ay + 0.005, az, Math.cos(a) * Math.cos(el) * s, Math.sin(el) * s, Math.sin(a) * Math.cos(el) * s, 0.3 + RV() * 0.5, 0.02 + RV() * 0.015); }
    X.note(`${msg} — вольфрам бохирдлоо: нум тархаж, оёдолд вольфрам орно. Зогсоож «Вольфрам ирлэх»`, true);
  }
  function doDab() {
    if (st !== "weld") return; const r = +P.rod || 1.6;
    if (rodL < 60) { rodL = 450; X.note("Саваа дууссан — шинэ саваа авлаа"); }
    const Ld = clamp(0.35 * Wd, 1.2, 4), Vd = Math.PI * r * r / 4 * Ld; bank += Vd; rodL -= Ld; dabT = 0; dabs++; ripEv = true; X.step(4);
    if (Wd < 1.7 * r || !moving) { coldN = 2; if (!(warned & 4)) { warned |= 4; X.note(`Ванн жижиг (W ≈ ${nf(Wd, 1)} мм) — Ø${r} саваа хайлахгүй наалдана: хүйтэн давхарлалт`, true); } }
    const sk = SKT[P.skill] || SKT.mid, pc = sk.c * clamp((1.0 + 0.25 * r - l) / 1.0, 0, 1) + 0.004 * sk.c;
    if (R() < pc) contaminate("Саваа вольфрамд хүрлээ");
  }
  function stopArc() {
    if (st !== "weld" && st !== "hf") return;
    const ped = +P.ped, crit = P.mat === "cs" ? 55 : 30;
    if (st === "weld" && np && ped > crit) { const o = (np - 1) * SW; SB[o + 6] = (SB[o + 6] | 128); pf |= 128; pfc[7]++; crack = true; BD.add(x, tP() - 0.25, 0, 1.6, 0.16, Math.max(0.5, Wd * 0.3), 0, 0.8, cBT, false);
      X.note(`Тогоон хагарал: нумыг дөрөө ${ped} %-тай гэнэт тасаллаа — дөрөөг аажмаар сулалж тогоог дүүргэ`, true); }
    else if (st === "weld" && np) X.step(5);
    lastI = curI(); st = "post"; tS = 0; glowT = 1; X.act("arc", { n: "Дараах хий…", icon: "stop" });
    if (x >= LEN - 0.01) finish();
  }
  function endPost() {
    st = "idle"; const need = postReq(lastI);
    if (+P.post < 0.6 * need) { tq = Math.max(0.2, tq - 0.25); tungM.color.set("#5b6b8c"); X.note(`Дараах хий богино (${P.post} с < ${nf(need, 0)} с) — улайсан вольфрам ба тогоо исэлдэж хөхөрлөө`, true); }
    X.act("arc", { n: done ? "Оёдол дууссан" : x > 0 ? "Дөрөө дарж үргэлжлүүлэх" : "Дөрөө дарж нум асаах", icon: "play" });
  }
  function finish() {
    done = true; const n = Math.max(1, np), Wm = sW / n, cv = Math.sqrt(Math.max(0, sW2 / n - Wm * Wm)) / Math.max(0.1, Wm), fr = (k) => pfc[k] / n;
    const score = Math.round(clamp(100 - 45 * fr(0) - 25 * fr(1) - 40 * fr(2) - 30 * fr(3) - 20 * fr(4) - 60 * fr(5) - 15 * fr(6) - (crack ? 15 : 0) - 100 * Math.max(0, cv - 0.07), 0, 100));
    const defs = DEF.filter(([b]) => pf & b).map(([b, nm]) => b === 128 ? nm : `${nm} ${Math.round(pfc[Math.log2(b)] / n * 100)}%`);
    const pit = pitN ? pitS / pitN : NaN, tiN = P.mat === "al" ? (pf & 8 ? "бараан (оксид)" : "цайвар") : TINTN[clamp(Math.round(tiM), 0, 5)];
    X.row([`${MT().s}, ${tP()} мм`, POLN[P.pol] + (P.pol === "ac" ? ` ${Math.round(balF() * 100)}%` : "") + (P.pulse ? " имп." : ""), nf(sI / n, 0), nf(sV / n, 2), nf(sQ / n, 3), nf(Wm, 1), nf(sWr / n, 1), nf(pit, 1), tiN, (defs.join(", ") || "согоггүй") + ` · оноо ${score}`]);
    X.step(6);
    X.result(`<b>Тулгаа оёдол дууслаа — оноо ${score}/100.</b> ${MT().n}, ${tP()} мм, ${POLN[P.pol]}: дундаж I ≈ ${nf(sI / n, 0)} А, Q = ${nf(sQ / n, 3)} кЖ/мм (k = 0.6). Нүүрний өргөн W = ${nf(Wm, 1)} мм (жигд бус ${nf(cv * 100, 0)} %), ар талын өргөн ${nf(sWr / n, 1)} мм, хайрсны алхам ${nf(pit, 1)} мм (${dabs} дүрэлт). ` +
      `Өнгө: ${tiN}. ${defs.length ? "Согог: " + defs.join(", ") + "." : "Согоггүй."} Хуудасны дулаан хуримтлал +${nf(Ts, 0)} °C — оёдлын төгсгөлд дөрөөг бага зэрэг сулалж ванныг тогтмол барина.`);
  }
  function resetPart() {
    st = "idle"; x = 0; tS = 0; Wd = 0; rW = 0; moving = false; Ts = 0; bank = 0; AfS = 0; dabT = -1; dabAcc = 0; np = 0; lastSmp = -9; lastRip = -9; crack = false; done = false; glowT = 0; warned = 0;
    pf = 0; pfc.fill(0); sI = sV = sQ = sW = sW2 = sWr = pitS = 0; pitN = 0; tiM = 0; dabs = 0; cBad = 0; coldN = 0; BD.clear(); SP.clear(); X.plotClear(); chartBT(); X.result(null);
    X.act("arc", { n: "Дөрөө дарж нум асаах", icon: "play" });
  }
  function chartBT() { const m = MT(), b = m.bt[0] * tP() + m.bt[1]; X.plotSet(2, [[0, +b.toFixed(2)], [LEN, +b.toFixed(2)]]); }
  function fitSheets() { const t = tP(); sheets.forEach((b) => (b.scale.y = t * MM)); shM.color.copy(X.col(MT().c)); }
  function step(h) {
    const sk = SKT[P.skill] || SKT.mid, m = MT(), t = tP(), I0 = curI();
    nl = ou(nl, R, 0.5, sk.l * (contam ? 2 : 1) * (I0 < 0.12 * (TWC[P.wd] || TWC[1.6])[0] ? 1.5 : 1), h); nv = ou(nv, R, 0.9, sk.v, h); na = ou(na, R, 0.8, sk.a, h);
    Ts -= Ts / m.ts * h;
    if (st === "hf") { tS += h; if (tS >= 0.4) { st = "weld"; tS = 0; } return; }
    if (st === "post") { tS += h; if (tS >= (+P.post || 0)) endPost(); return; }
    if (st !== "weld") return;
    pulPh = (pulPh + h * (+P.pf || 1.5)) % 1; const hi = !P.pulse || pulPh < 0.5; Iinst = P.pulse ? (hi ? I0 : 0.3 * I0) : I0;
    if (P.pulse && hi && !lastHi) ripEv = true; lastHi = hi;
    l = Math.max(0, (+P.l || 2) + nl); dipT -= h;
    if (l < 0.25 && dipT <= 0) { dipT = 0.8; contaminate("Вольфрам ваннд дүрэгдлээ"); }
    const ang = (+P.ang || 0) + na, vt = Math.max(0.2, (+P.v || 2.5) * (1 + nv));
    sh = shield(l, ang); mdl(MO, I0, l, vt, tq, Ts);
    const tp = m.tp * (1 - 0.5 * clamp(Ts / 200, 0, 1)); Wd += (MO.W - Wd) * Math.min(1, h / tp); rW = MO.W > 0 ? Wd / MO.W : 0;
    if (!moving && Wd >= 0.85 * MO.W && Wd > 1.2) { moving = true; X.step(3); }
    Ts += (MO.Pw * (1 - MO.etam) * 0.5 / (m.rc * t * 150 * 80)) * h;
    const cap = capW(), over = I0 / cap;
    if (over > 1) { tq = Math.max(0.15, tq - (over - 1) * 0.5 * h); if (!ball && over > 1.1) { ball = true; buildTung(); if (P.pol !== "ac") X.note(`Вольфрам хэт ачаалалтай: I ≈ ${nf(I0, 0)} А > даац ≈ ${nf(cap, 0)} А — үзүүр хайлж бөөрөнхийлөгдлөө`, true); } if (over > 1.3 && R() < h * 1.5) cBad = Math.max(cBad, 2); }
    if (P.pol === "ac" && !ball && R() < h * 0.3) { ball = true; buildTung(); }
    if (+P.dab > 0) { dabAcc += h * +P.dab; if (dabAcc >= 1) { dabAcc -= 1; doDab(); } }
    const dr = bank * Math.min(1, h / 0.35); bank -= dr; vNow = moving ? vt : 0;
    AfS += (dr / h / Math.max(0.3, vt) - AfS) * Math.min(1, h / 0.25);
    if (coldN <= 0 && AfS > 0.6 * Math.PI / 4 * Wd * Math.max(0.2, MO.p * rW)) coldN = 1;
    if (!moving) { ripEv = false; return; }
    x += vt * h;
    if (x - lastSmp >= 2) { lastSmp = x; sample(vt); }
    const evOn = P.pulse || +P.dab > 0;
    if (np && ((ripEv && x - lastRip >= 0.4) || x - lastRip >= (evOn ? 4 : 1.4))) { if (ripEv && lastRip > 0) { pitS += x - lastRip; pitN++; } const hl = clamp((x - lastRip) * 0.75, 0.9, 2.4); lastRip = x; ripEv = false; ripple((np - 1) * SW, 1, hl, x); }
    if (x >= LEN) { x = LEN; stopArc(); }
  }
  function buildTung() {
    const r = (+P.wd || 1.6) / 2, tl = ball ? r : r / Math.tan(tipA() * D2R / 2), so = Math.max(STK, tl + 1);
    tTip.visible = !ball; tBall.visible = ball; tTip.scale.set(r * MM, tl * MM, r * MM);
    tBall.scale.setScalar(r * 1.12 * MM); tBody.scale.set(r * MM, (so - tl + 28) * MM, r * MM);
    tg.userData.tl = tl; tg.userData.so = so;
  }
  function paintB(c, W, H) {
    const m = MT(), t = tP(), on = st === "weld", I0 = curI(), cap = capW(), dw = +P.wd || 1.6;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    txt(c, `TIG ХЯНАЛТ · ${m.s} ${t} мм · ${POLN[P.pol]}${P.pol === "ac" ? " · баланс " + Math.round(balF() * 100) + " % EN" : ""}${P.pulse ? " · импульс" : ""}`, 26, 36, { f: F(26, 800), c: "#93c5fd" });
    const sT = st === "weld" ? (moving ? "ГАГНАЖ БАЙНА" : "ВАНН БҮРЭЛДЭЖ БАЙНА") : st === "hf" ? "HF АСААЛТ" : st === "post" ? `ДАРААХ ХИЙ ${nf(Math.max(0, +P.post - tS), 0)} с` : done ? "ОЁДОЛ ДУУССАН" : "ЗОГСОЛТ";
    txt(c, sT, W - 26, 36, { f: F(24, 800), c: on ? "#fde68a" : "#cbd5e1", a: "right" });
    const bw = W * 0.5;
    hbar(c, 26, 92, bw, `Гүйдэл, А (дөрөө ${Math.round(+P.ped)} %)`, on ? Iinst : I0, 0, Math.max(80, +P.Imax * 1.1), WN[2], WN[3], "А");
    hbar(c, 26, 160, bw, "Нумын урт l, мм", on ? l : +P.l, 0, 7, 0.8, Math.max(2.5, 1.5 * dw), "мм");
    hbar(c, 26, 228, bw, "Явах хурд v, мм/с", on ? vNow : +P.v, 0, 8, WN[0], WN[1], "мм/с");
    hbar(c, 26, 296, bw, "Горелкийн налуу, °", +P.ang + (on ? na : 0), 0, 45, 5, 25, "°");
    hbar(c, 26, 364, bw, "Аргон, л/мин (хошуу №6)", +P.flow, 0, 25, 6, 14, "л/мин");
    txt(c, `Q = ${nf(MO.Q, 3)} кЖ/мм · хуудас +${nf(Ts, 0)} °C · саваа ${nf(rodL, 0)} мм · дараах хий ≥ ${nf(postReq(on ? I0 : lastI || I0), 0)} с`, 26, 432, { f: F(21, 700), c: "#e2e8f0" });
    // ванны огтлол
    const ox = W * 0.58, oy = 74, ow = W * 0.39, oh = 230, sc = Math.min(ow / 24, oh / (t + 5)), cx = ox + ow / 2, by = oy + 34 + (t + 2.2) * sc;
    const X2 = (z) => cx + z * sc, Y2 = (y) => by - y * sc, Wv = on ? Wd : MO.W, pv = on ? MO.p * rW : MO.p, hc = on ? 4 * AfS / (Math.PI * Math.max(0.5, Wv)) : 0;
    txt(c, "Ванны огтлол (тооцоо)", ox, oy, { f: F(20, 700), c: "#cbd5e1" });
    c.fillStyle = "#64748b"; c.fillRect(X2(-11), Y2(t), 22 * sc, t * sc);
    c.save(); c.beginPath(); c.rect(X2(-12), Y2(t + 3), 24 * sc, (t + 3.8) * sc); c.clip();
    c.fillStyle = on ? "#f59e0b" : "rgba(56,189,248,.75)"; c.beginPath(); c.ellipse(X2(0), Y2(t), Math.max(0.1, Wv / 2) * sc, Math.max(0.1, pv) * sc, 0, 0, Math.PI); c.fill();
    if (hc > 0.02) { c.beginPath(); c.ellipse(X2(0), Y2(t), Math.max(0.1, Wv / 2) * sc, hc * sc, 0, Math.PI, TAU); c.fill(); }
    c.restore();
    c.strokeStyle = "#f87171"; c.setLineDash([6, 5]); c.lineWidth = 2; const bth = MO.bt || 1; c.beginPath(); c.moveTo(X2(-bth / 2), Y2(-0.6)); c.lineTo(X2(bth / 2), Y2(-0.6)); c.stroke(); c.setLineDash([]);
    txt(c, `W ${nf(Wv, 1)} · p ${nf(pv, 1)} · W_ар ${nf(pv > t ? Wv * Math.sqrt(1 - (t / pv) ** 2) : 0, 1)} мм`, ox, Y2(-1.2) + 18, { f: F(19, 700), c: "#e2e8f0" });
    txt(c, `нэвт шатах босго W_ар > ${nf(bth, 1)} мм`, ox, Y2(-1.2) + 44, { f: F(17, 600), c: "#fca5a5" });
    // вольфрам, дулааны хуваарилалт, AC долгион
    const tiNow = clamp(MO.Q / (0.1 + 0.05 * t) - 0.6 + 3 * (1 - shield(+P.l, +P.ang)) + Ts / 300, 0, 5), ly = Y2(-1.2) + 80, sw = ow / 6;
    txt(c, P.mat === "al" ? "Al: AC-ийн EP хагас үе оксидыг цэвэрлэнэ" : "Өнгө (AWS D18.2, хялбаршуулсан)", ox, ly, { f: F(19, 700), c: "#cbd5e1" });
    if (P.mat !== "al") { for (let k = 0; k < 6; k++) { c.fillStyle = TINT[k]; c.fillRect(ox + k * sw, ly + 18, sw - 6, 30); } const mx = ox + clamp(tiNow, 0, 5) * sw + sw / 2 - 3; c.fillStyle = "#f8fafc"; c.beginPath(); c.moveTo(mx, ly + 52); c.lineTo(mx - 9, ly + 66); c.lineTo(mx + 9, ly + 66); c.fill();
      txt(c, `Таамаг: ${TINTN[Math.round(tiNow)]}${tiNow >= 2.5 ? " — исэлдэлт их" : ""}`, ox, ly + 88, { f: F(18, 700), c: tiNow >= 2.5 ? "#fca5a5" : "#86efac" }); }
    else txt(c, `Баланс ${Math.round(balF() * 100)} % EN: ${P.pol !== "ac" ? "цэвэрлэлтгүй — хальс хайлахгүй" : balF() > 0.85 ? "цэвэрлэлт дутуу" : balF() < 0.6 ? "вольфрам халж байна" : "хэвийн"}`, ox, ly + 34, { f: F(18, 700), c: alBad() || P.pol !== "ac" ? "#fca5a5" : "#86efac" });
    txt(c, +P.dab > 0 ? `Хайрсны алхам v/f = ${nf(+P.v / +P.dab, 1)} мм (≈ 0.3–0.5·W)` : "Саваа: гараар дүрнэ («Саваа дүрэх»)", ox, ly + 120, { f: F(18, 700), c: "#e2e8f0" });
    const tx = 70, ty = H - 44, rr2 = 13, tl = ball ? rr2 : rr2 / Math.tan(tipA() * D2R / 2);
    c.fillStyle = contam ? "#7c5c3b" : tq < 0.6 ? "#7f8fb0" : "#cbd5e1"; c.beginPath(); c.moveTo(tx - rr2, ty - 120); c.lineTo(tx + rr2, ty - 120); c.lineTo(tx + rr2, ty - tl);
    if (ball) { c.arc(tx, ty - tl, rr2 * 1.12, 0, Math.PI); } else c.lineTo(tx, ty); c.lineTo(tx - rr2, ty - tl); c.closePath(); c.fill();
    txt(c, `Вольфрам Ø${dw}, ${ball ? "бөмбөлөг" : tipA() + "°"}`, tx + 30, ty - 104, { f: F(18, 700), c: "#e2e8f0" });
    txt(c, `даац ≈ ${nf(cap, 0)} А${I0 > cap ? " — ХЭТ АЧААЛАЛ" : ""}`, tx + 30, ty - 78, { f: F(18, 700), c: I0 > cap ? "#fca5a5" : "#86efac" });
    txt(c, `чанар ${nf(tq * 100, 0)} %${contam ? " · бохир" : ""}`, tx + 30, ty - 52, { f: F(18, 700), c: contam || tq < 0.6 ? "#fca5a5" : "#cbd5e1" });
    const fw = fW(); txt(c, `Дулаан: ажил ${Math.round(fw * 100)} % · электрод ${Math.round((1 - fw) * 100)} %`, tx + 30, ty - 26, { f: F(18, 700), c: "#fde68a" });
    if (P.pol === "ac") { const wx = tx + 30, wy = ty + 8, ww = 300, B = balF(); c.strokeStyle = "#38bdf8"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(wx, wy);
      for (let k = 0; k < 3; k++) { const x0 = wx + k * ww / 3, x1 = x0 + B * ww / 3; c.lineTo(x0, wy + 14); c.lineTo(x1, wy + 14); c.lineTo(x1, wy - 14); c.lineTo(x0 + ww / 3, wy - 14); } c.stroke();
      txt(c, "EN ↓ нэвтрэлт · EP ↑ цэвэрлэлт", wx + ww + 16, wy, { f: F(17, 600), c: "#94a3b8" }); }
  }
  function drawBoard() { wins(st === "weld" ? l : +P.l, tq, Ts); if (st !== "weld") mdl(MO, curI(), +P.l || 2, +P.v || 2.5, tq, Ts); brd.scr.set(paintB); }
  buildTung();

  const I = {
    title: "TIG гагнуур: нимгэн хуудсыг дөрөө, нэмэлт саваагаар тулгаа гагнах дадлага",
    goal: "1–4 мм-ийн ган, зэвэрдэггүй ган, хөнгөн цагаан хуудсыг TIG-ээр <b>тулгаа гагнана</b>. Туйлшрал ба AC балансаас <b>дулаан хэрхэн хуваарилагдаж</b>, вольфрамын даац ба үзүүрийн өнцөг нумыг хэрхэн өөрчлөхийг, <b>дөрөөгөөр гүйдлийг</b>, нумын урт, хурдыг барьж ванны өргөн ба <b>ар талын нэвтрэлтийг</b> нэвт шатаахгүй хянах, нэмэлт саваа дүрэх хэмнэлээр <b>хайрсны алхмыг</b> тогтоох, аргоны хамгаалалт ба дараах хийгээр оёдлын <b>өнгийг</b> (исэлдэлт) удирдах аргыг эзэмшинэ.",
    kit: ["TIG инвертор AC/DC 250 А (HF асаалт, AC баланс, импульс, дараах хий), хөлийн дөрөө", "Вольфрам WL20 Ø1.6/2.4/3.2, ирлэгч, керамик хошуу №6", "Нэмэлт саваа ER70S-2 / ER308L / ER5356 Ø1.6–3.2", "Аргон 4.6 (ISO 14175 I1), редуктор, урсгал хэмжигч", "Хуудас S235 / AISI 304 / AlMg3, 1–4 мм; зэвэрдэггүй сойз (Al, нэр. ган тусдаа)", "Маск DIN 10–12, нимгэн арьсан TIG бээлий"],
    theory: "<p><b>Туйлшрал ба дулаан:</b> DC−-д электрон ажлын хэсгийг бөмбөгдөж дулааны ≈ 70 % нь ажилд очно — гүн нарийн ванн, вольфрам хүйтэн. DC+-д ≈ 70 % нь вольфрамд очиж хэт халаана (даац ≈ 1/10). <b>AC</b>: EN хагас үе нэвтрэлт өгч, EP хагас үе нь катодын цэгээр Al₂O₃ хальсыг <b>цэвэрлэнэ</b>; баланс B = t<sub>EN</sub>/T: f<sub>ажил</sub> ≈ 0.3 + 0.4·B. B > 85 % — цэвэрлэлт дутуу (хар толбо), B < 60 % — вольфрам халж, ванн өргөн гүехэн.</p>" +
      "<p><b>Вольфрамын даац</b> (WL20, DC−): Ø1.6 — 150 А, Ø2.4 — 250 А, Ø3.2 — 400 А; энд I<sub>даац</sub> = I<sub>DC−</sub>·e<sup>−1.7·(1−B)</sup>·(0.75 + 0.25·α/30°). Хэтэрвэл үзүүр хайлж бөөрөнхийлөгдөнө. Хурц үзүүр (15–20°) — өргөн нум, гүехэн ванн; мохоо (60–90°) — нарийн нум, гүн нэвтрэлт.</p>" +
      "<p><b>Ванн:</b> U = 9.5 + 0.8·l + 0.012·I (AC +1.5 В), Q = 0.6·U·I/v (EN 1011-1, TIG k = 0.6). Хайлуулах АҮК η<sub>х</sub> = 0.48·(1 − e<sup>−P·(v + 1.2/√s)/C</sup>) (нэмэгдэл нь нимгэн хуудасны 2D дулаан дамжуулалт — удаан явахад ванн томорч нэвт шатна), хайлсан талбай A = η<sub>х</sub>·P/(v·E<sub>х</sub>), E<sub>х</sub>: ган ≈ 10, Al ≈ 2.5 Ж/мм³; хагас эллипс A = π·W·p/4, p/W = 0.26·(I/70)<sup>0.4</sup>·(α/30°)<sup>0.3</sup>·(2.5/l)<sup>0.35</sup>·k<sub>туйл</sub> — гүйдэл (нумын даралт), үзүүрийн өнцөг, нумын уртаас хамаарна. p > s бол ар талын өргөн W<sub>ар</sub> = W·√(1 − (s/p)²); W<sub>ар</sub> > ≈ 2·s + 2 мм — <b>нэвт шатна</b>. Нимгэн хуудас халж (ΔT), E<sub>х</sub>·(1 − 0.85·ΔT/T<sub>х</sub>) буурдаг тул оёдлын төгсгөлд дөрөөг сулална. Коэффициентүүд сургалтын утга.</p>" +
      "<p><b>Импульс:</b> I<sub>суурь</sub> = 0.3·I<sub>p</sub>, 50 % → I<sub>дундаж</sub> = 0.65·I<sub>p</sub>: нэвтрэлтийг оргил гүйдэл өгч, дундаж дулааныг бууруулна. <b>Хайрсны алхам</b> = v/f<sub>дүрэх</sub> ≈ (0.3–0.5)·W. Нэмэлт саваа дүрэлт бүр ≈ π·d²/4·(0.35·W) мм³ металл өгнө; саваагүй (автоген) бүрэн нэвтэрсэн оёдол хонхойно — <b>дутуу дүүргэлт</b> (ISO 5817, 511).</p>" +
      "<p><b>Хамгаалалт ба өнгө:</b> хошуу №6-д 6–12 л/мин; бага — исэлдэлт, сүв; > 16 л/мин — турбулент агаар сорно. Дараах хий ≈ 1 с/10 А (≥ 3 с). Зэвэрдэггүй гангийн өнгө (AWS D18.2): мөнгөлөг → сүрлэн → алтлаг (зөвшөөрнө) → нил ягаан → цэнхэр → саарал (Cr-ээр ядуурсан, зэвэрнэ). Дөрөөг гэнэт тасалбал тогоонд <b>хагарал</b> (Al, нэр. ган) үүснэ.</p>",
    safety: "TIG нум хэт ягаан цацраг маш хүчтэй, бага гүйдэлд ч маск DIN 10–12 (EN 169) заавал. HF асаалт зүрхний аппараттай хүнд аюултай. Торийтой вольфрам (WT20, улаан) ирлэх тоос цацраг идэвхт — WL20/WC20 хэрэглэж, тоос соруулагчтай ирлэгээр уртааш нь ирлэнэ. Хөнгөн цагааныг гагнахад озон их ялгардаг — агааржуулалт. Аргон хүнд хий, хаалттай орон зайд хуримтлагдаж амьсгал боогдуулна. Гагнасан хуудас удаан халуун — хавчаараар барина.",
    steps: ["Материал, зузаанд тохируулан туйл (ган — DC−, Al — AC), вольфрамын голч, үзүүрийн өнцөг, дээд гүйдлийг сонгох", "Аргоны зарцуулалт 6–12 л/мин, дараах хийг ≈ 1 с / 10 А тохируулах", "Дөрөө дарж нумыг HF-ээр асааж, ванн бүрэлдэхийг хүлээх", "Нумын урт ≈ 1–2 мм, налуу 10–20°-аар тогтмол хурдаар урагшлах", "Нэмэлт саваа ванны урд ирмэгт хэмнэлтэй дүрэх (вольфрамд хүргэхгүй)", "Дуусахад дөрөөг аажмаар сулалж тогоог дүүргэх, хийг үргэлжлүүлэх", "Нүүр ба ар талын өргөн, хайрсны алхам, өнгө, согогийг үнэлж бүртгэх"],
    params: [
      { k: "mat", n: "Материал", opts: Object.entries(TM).map(([k, m]) => [k, m.n]), v: "ss" },
      { k: "t", n: "Хуудасны зузаан s", opts: [[1, "1.0 мм"], [1.5, "1.5 мм"], [2, "2.0 мм"], [3, "3.0 мм"], [4, "4.0 мм"]], v: 1.5 },
      { k: "pol", n: "Туйлшрал", opts: [["dcen", "DC− (электрод «−»)"], ["dcep", "DC+ (электрод «+»)"], ["ac", "AC (хувьсах)"]], v: "dcen" },
      { k: "bal", n: "AC баланс (EN хэсэг)", u: "%", min: 50, max: 90, step: 1, v: 70 },
      { k: "Imax", n: "Аппаратын дээд гүйдэл", u: "А", min: 20, max: 250, step: 5, v: 100 },
      { k: "ped", n: "Хөлийн дөрөө", u: "%", min: 0, max: 100, step: 1, v: 75 },
      { k: "wd", n: "Вольфрам WL20", opts: [[1.6, "Ø1.6 мм"], [2.4, "Ø2.4 мм"], [3.2, "Ø3.2 мм"]], v: 1.6 },
      { k: "tip", n: "Үзүүрийн өнцөг", u: "°", min: 15, max: 90, step: 5, v: 30 },
      { k: "l", n: "Нумын урт l", u: "мм", min: 0.5, max: 6, step: 0.1, v: 1.8 },
      { k: "v", n: "Явах хурд v", u: "мм/с", min: 0.5, max: 8, step: 0.1, v: 2.5 },
      { k: "ang", n: "Горелкийн налуу (босоо тэнхлэгээс)", u: "°", min: 0, max: 45, step: 1, v: 15 },
      { k: "flow", n: "Аргоны зарцуулалт", u: "л/мин", min: 2, max: 25, step: 1, v: 8 },
      { k: "post", n: "Дараах хий (post-flow)", u: "с", min: 0, max: 15, step: 1, v: 7 },
      { k: "pulse", n: "Импульс (I_суурь 30 %, 50 %)", bool: true, v: false },
      { k: "pf", n: "Импульсийн давтамж", u: "Гц", min: 0.5, max: 5, step: 0.1, v: 1.5 },
      { k: "dab", n: "Саваа дүрэх хэмнэл (0 — гараар)", u: "Гц", min: 0, max: 3, step: 0.1, v: 1 },
      { k: "rod", n: "Нэмэлт саваа", opts: [[1.6, "Ø1.6 мм"], [2.4, "Ø2.4 мм"], [3.2, "Ø3.2 мм"]], v: 1.6 },
      { k: "skill", n: "Гарын тогтвортой байдал", opts: [["nov", "Анхан шат"], ["mid", "Дунд"], ["pro", "Туршлагатай"]], v: "mid" },
      { k: "follow", n: "Камер нумыг дагах", bool: true, v: true },
    ],
    actions: [{ k: "arc", n: "Дөрөө дарж нум асаах", pri: true, icon: "play" }, { k: "dab", n: "Саваа дүрэх", icon: "plus" }, { k: "pu", n: "Дөрөө +10 %", icon: "plus" }, { k: "pdn", n: "Дөрөө −10 %", icon: "minus" }, { k: "grind", n: "Вольфрам ирлэх", icon: "reset" }, { k: "new", n: "Шинэ хуудас", icon: "shuffle" }],
    chart: { x: "Оёдлын байрлал x, мм", y: "мм", type: "line", series: [{ n: "Нүүрний өргөн W", c: "#2563eb" }, { n: "Ар талын өргөн W_ар", c: "#e11d48" }, { n: "Нэвт шатах босго", c: "#f59e0b" }], xr: [0, 300], yr: [0, 14] },
    cols: ["Материал, s", "Туйл", "I_дундаж, А", "v, мм/с", "Q, кЖ/мм", "W, мм", "W_ар, мм", "Хайрсны алхам, мм", "Өнгө", "Согог · оноо"],
    view: { pos: [0.5, 1.75, 2.7], target: [-0.5, 0.38, -0.2] },
    reset() { seed = mkSeed(); R = rng(seed); RV = rng(seed ^ 0x2c1b3c6d); tq = 1; contam = false; ball = false; tungL = 150; rodL = 450; tungM.color.set("#b9c1c9"); fitSheets(); resetPart(); buildTung(); drawBoard(); },
    onParam(k) {
      if (k === "t" || k === "mat") { fitSheets(); if (st === "idle" || done) resetPart(); else chartBT(); }
      if (k === "mat" || k === "pol") { if (P.mat === "al" && P.pol !== "ac") X.note("Хөнгөн цагаанд AC хэрэгтэй — EP хагас үе оксидын хальсыг цэвэрлэнэ", true); else if (P.mat !== "al" && P.pol === "ac") X.note("Ган, зэвэрдэггүй ганг DC−-ээр гагнана (AC — цэвэрлэлт хэрэггүй, вольфрам халдаг)"); }
      if (k === "pol" && P.pol === "dcep") X.note(`DC+: дулааны ≈ 70 % вольфрамд — Ø${P.wd} вольфрамын даац ≈ ${nf(capW(), 0)} А`, true);
      if (k === "wd" || k === "tip") { buildTung(); if (k === "tip" && tipA() < 20) X.note("Хурц үзүүр: нум өргөн, ванн гүехэн; бага гүйдэлд тохиромжтой"); }
      if (k === "mat" || k === "t" || k === "pol" || k === "wd" || k === "Imax") X.step(0);
      if (k === "flow" || k === "post") X.step(1);
      drawBoard();
    },
    onAction(k) {
      if (k === "arc") {
        if (st === "idle" || st === "post") { if (done) { X.note("Оёдол дууссан — «Шинэ хуудас»"); return; } if (+P.ped < 5) X.setParam("ped", 40); st = "hf"; tS = 0; ripEv = false; Wd = 0; moving = false; X.act("arc", { n: "Дөрөө суллах (нум зогсоох)", icon: "stop" }); X.step(2); ax = XS + x * MM; ay = Y0 + tP() * MM; follow(2.6);
          if (contam) X.note("Вольфрам бохир хэвээр — нум тогтворгүй байна", true); }
        else stopArc();
      } else if (k === "dab") { if (st !== "weld") { X.note("Эхлээд нум асааж ванн бүрэлдүүл", true); return; } if (+P.dab > 0) X.note("Автомат хэмнэл идэвхтэй — гараар дүрэхийн тулд хэмнэлийг 0 болго"); doDab(); }
      else if (k === "pu" || k === "pdn") X.setParam("ped", clamp(+P.ped + (k === "pu" ? 10 : -10), 0, 100));
      else if (k === "grind") { if (st === "weld" || st === "hf") { X.note("Эхлээд нумаа зогсоо", true); return; } tq = 1; contam = false; ball = false; tungL -= 3; tungM.color.set("#b9c1c9"); if (tungL < 60) { tungL = 150; X.note("Вольфрам богиносож шинээр солив"); } buildTung(); X.note(`Вольфрамыг уртааш ${tipA()}°-аар ирлэлээ (үлдэгдэл ${tungL} мм)`); }
      else if (k === "new") { resetPart(); X.note("Шинэ хуудас тавилаа"); }
      drawBoard();
    },
    tick(dt, t) {
      const h = 0.01; acc += dt; let ns = 0; while (acc >= h && ns < 6) { acc -= h; ns++; step(h); } if (ns >= 6) acc = 0;
      const tt = tP(), on = st === "weld", gas = on || st === "hf" || st === "post", ang = ((+P.ang || 0) + (on ? na : 0)) * D2R;
      ax = XS + x * MM; ay = Y0 + tt * MM; az = 0;
      _b.set(-Math.sin(ang), Math.cos(ang), 0.06).normalize();
      const lv = on ? l : st === "hf" ? +P.l : 18 + 3 * Math.sin(t * 0.7), so = tg.userData.so || STK;
      tg.position.set(ax, ay, az); tg.quaternion.setFromUnitVectors(UP, _b);
      tTip.position.y = lv * MM; tBall.position.y = (lv + (+P.wd || 1.6) / 2) * MM; tBody.position.y = (lv + (tg.userData.tl || 2)) * MM;
      cup.position.y = (lv + so) * MM; head.position.y = (lv + so + 24) * MM;
      hEnd.getWorldPosition(_a); tCab.set(_a.x, _a.y, _a.z, -2.65, 0.55, -0.1, 0.22 + 0.03 * Math.sin(t * 0.6));
      tungM.emissiveIntensity = on ? clamp((Iinst / capW() - 0.6) * 2.2, 0, 1.6) : st === "post" ? Math.max(0, 0.8 - tS * 0.3) : 0;
      // аргоны бүрхүүл
      shroud.visible = gas; if (gas) { const f = +P.flow || 0, len = (lv + so) * MM * clamp(f / 5, 0.25, 1), rb = (4.75 + 3.2 * Math.min(2, f / 8)) * MM; shroud.position.set(ax + _b.x * (lv + so) * MM, ay + _b.y * (lv + so) * MM, az + _b.z * (lv + so) * MM); _a.copy(_b).negate(); shroud.quaternion.setFromUnitVectors(UP, _a); shroud.scale.set(rb, len, rb);
        shdM.uniforms.uTime.value = t; shdM.uniforms.uInt.value = 0.1 + 0.08 * sm(14, 22, f); shdM.uniforms.uFlick.value = 0.15 + 0.7 * sm(14, 22, f); }
      // нум, гэрэл, ванн
      const fl = 0.8 + 0.2 * RV(), arcOn = on || (st === "hf" && tS > 0.1);
      arcMesh.visible = hal.visible = arcOn;
      if (arcOn) { const al = Math.max(0.3, lv), ar = (Math.max(1.5, Wd) * 0.45 + 0.5) * MM; arcMesh.position.set(ax, ay, az); arcMesh.quaternion.copy(tg.quaternion); arcMesh.scale.set(ar, al * MM, ar);
        arcM.uniforms.uTime.value = t; arcM.uniforms.uInt.value = (0.45 + Iinst / 170) * (st === "hf" ? 0.6 + 0.4 * RV() : 1); arcM.uniforms.uFlick.value = P.pol === "ac" ? 0.35 : contam ? 0.6 : 0.15;
        hal.position.set(ax + _b.x * 0.01, ay + 0.012, az); const hs = (0.12 + Iinst / 700) * fl; hal.scale.set(hs, hs, 1); }
      light.position.set(ax, ay + 0.1, az + 0.08); light.intensity = arcOn ? (0.9 + Iinst / 70) * fl : 0;
      glowT = on ? 1 : Math.max(0, glowT - dt * (P.mat === "al" ? 1.6 : 0.9));
      pool.visible = glowT > 0.02 && Wd > 0.3; if (pool.visible) { pool.position.set(ax - 0.2 * Wd * MM, ay + 0.02 * MM, az); pool.scale.set(0.7 * Wd * MM, 0.22 * MM, 0.5 * Wd * MM); poolM.uniforms.uTime.value = t; poolM.uniforms.uHeat.value = 0.3 + 0.9 * glowT * glowT; poolM.uniforms.uClean.value = P.mat === "al" && P.pol === "ac" ? (1 - balF()) * 2.2 : 0; }
      // нэмэлт саваа: амрах байрлал ванны урд, дүрэхэд ванн руу
      if (dabT >= 0) { dabT += dt; if (dabT > 0.32) dabT = -1; }
      const s = dabT >= 0 ? Math.sin(Math.PI * dabT / 0.32) : 0, Wv = Math.max(2, Wd);
      _p.set(ax + lerp(Wv / 2 + 2.2, 0.25 * Wv, s) * MM, ay + lerp(1.4, 0.2, s) * MM, az + lerp(0.8, 0, s) * MM);
      seg(rod, _p.x, _p.y, _p.z, _p.x + RD.x * rodL * MM, _p.y + RD.y * rodL * MM, _p.z + RD.z * rodL * MM); const rr3 = (+P.rod || 1.6) / 2 * MM; rod.scale.x = rod.scale.z = rr3;
      if (on && (SB[Math.max(0, np - 1) * SW + 6] & 32) && RV() < dt * 12) SP.emit(ax, Y0, az, (RV() - 0.5) * 0.3, -0.5, (RV() - 0.5) * 0.3, 1.2, 0.035);
      SP.step(dt, floorF, 98, 0.4, 0.3);
      if (g2(dt)) SP.px(X);
      BD.cool(dt, P.mat === "al" ? 1.2 : 2.2);
      pedP.rotation.x = -0.3 * clamp(+P.ped, 0, 100) / 100; fmB.position.y = 10.85 + clamp(+P.flow / 25, 0, 1) * 0.65;
      if (g10(dt)) setS(src.scr, [`${nf(on ? Iinst : curI(), 0)} A ${POLN[P.pol]}`, on ? `${nf(MO.U, 1)} V` : gas ? "Ar ▸" : `${nf(+P.Imax, 0)} A max`]);
      if (g8(dt)) drawBoard();
      if (on && g3(dt)) follow();
      setL(lblS, on ? (moving ? `I ${nf(Iinst, 0)} А · l ${nf(l, 1)} мм · W ${nf(Wd, 1)} мм` : "Ванн бүрэлдэж байна…") : st === "post" ? "Дараах хий — горелкийг тогоон дээр барь" : done ? "Оёдол дууссан" : "");
    },
    read() {
      const on = st === "weld", I0 = curI(), cap = capW(); if (!on) mdl(MO, I0, +P.l || 2, +P.v || 2.5, tq, Ts); wins(on ? l : +P.l, tq, Ts);
      const Wr = on ? (MO.p * rW > tP() ? Wd * Math.sqrt(1 - (tP() / (MO.p * rW)) ** 2) : 0) : MO.Wr;
      return [["Гүйдэл I (дөрөө)", `${nf(on ? Iinst : I0, 0)} (${Math.round(+P.ped)} %)`, "А"], ["Нумын хүчдэл U", nf(MO.U, 1), "В"], ["Дулаан ажилд / электродод", `${Math.round(fW() * 100)} / ${Math.round((1 - fW()) * 100)}`, "%"],
        ["Вольфрамын даац", nf(cap, 0), "А"], ["Вольфрамын төлөв", contam ? "бохирдсон" : ball ? (P.pol === "ac" ? "бөмбөлөг (AC-д хэвийн)" : "хайлж бөөрөнхийлсөн") : `хурц ${tipA()}° · ${nf(tq * 100, 0)} %`],
        ["Дулааны оруулга Q", nf(MO.Q, 3), "кЖ/мм"], ["Ванны өргөн W", nf(on ? Wd : MO.W, 1), "мм"], ["Нэвтрэлт p", nf(on ? MO.p * rW : MO.p, 2), "мм"], ["Ар талын өргөн W_ар", nf(Wr, 1), "мм"], ["Нэвт шатах босго", nf(MO.bt, 1), "мм"],
        ["Зөвлөх хурд (энэ гүйдэлд)", WN[1] > 0 ? `${nf(WN[0], 1)}–${nf(WN[1], 1)}` : "бүрэн нэвтрэхгүй", "мм/с"], ["Зөвлөх гүйдэл (энэ хурдад)", WN[2] > 0 ? `${nf(WN[2], 0)}–${nf(WN[3], 0)}` : "—", "А"],
        ["Аргоны хамгаалалт", nf(shield(+P.l, +P.ang) * 100, 0), "%"], ["Хуудасны халалт ΔT", nf(Ts, 0), "°C"], ["Хайрсны алхам (зорилт)", +P.dab > 0 ? `${nf(+P.v / +P.dab, 1)} (≈ ${nf(0.3 * (MO.W || 1), 1)}–${nf(0.5 * (MO.W || 1), 1)})` : "гараар", "мм"], ["Байрлал x", nf(x, 0), "мм"]];
    },
    busy: () => st !== "idle",
    snap() { const s = []; for (let i = 0; i < np * SW; i++) s.push(+SB[i].toFixed(3)); return { seed, st: st === "hf" || st === "weld" ? "weld" : "idle", x, np, s, pf, pfc: Array.from(pfc), sI, sV, sQ, sW, sW2, sWr, pitS, pitN, tiM, dabs, tq, contam, ball, Ts, rodL, tungL, crack, done, Wd, moving }; },
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; R = rng(seed); RV = rng(seed ^ 0x2c1b3c6d);
      BD.clear(); X.plotClear(); chartBT(); np = Math.min(SPP, s.np | 0); const ss = s.s || []; for (let i = 0; i < np * SW; i++) SB[i] = +ss[i] || 0;
      for (let i = 0; i < np; i++) { ripple(i * SW, 0, 1.4); X.plot(0, SB[i * SW], SB[i * SW + 1]); X.plot(1, SB[i * SW], SB[i * SW + 2]); }
      x = clamp(+s.x || 0, 0, LEN); pf = s.pf | 0; (s.pfc || []).forEach((v, i) => { if (i < 8) pfc[i] = v | 0; });
      sI = +s.sI || 0; sV = +s.sV || 0; sQ = +s.sQ || 0; sW = +s.sW || 0; sW2 = +s.sW2 || 0; sWr = +s.sWr || 0; pitS = +s.pitS || 0; pitN = s.pitN | 0; tiM = +s.tiM || 0; dabs = s.dabs | 0;
      tq = clamp(+s.tq || 1, 0.1, 1); contam = !!s.contam; ball = !!s.ball; Ts = +s.Ts || 0; rodL = +s.rodL || 450; tungL = +s.tungL || 150; crack = !!s.crack; done = !!s.done; Wd = +s.Wd || 0; moving = !!s.moving; lastSmp = lastRip = x;
      tungM.color.set(contam ? "#6b5a49" : "#b9c1c9"); buildTung();
      st = s.st === "weld" && !done ? "weld" : "idle"; X.act("arc", st === "weld" ? { n: "Дөрөө суллах (нум зогсоох)", icon: "stop" } : { n: done ? "Оёдол дууссан" : x > 0 ? "Дөрөө дарж үргэлжлүүлэх" : "Дөрөө дарж нум асаах", icon: "play" }); drawBoard();
    },
    dispose() { BD.dispose(); hTex.dispose(); arcG.dispose(); shG.dispose(); tipG.dispose(); poolG.dispose(); },
  };
  return I;
};

/* ======================= oxy — хийн гагнуур ба хүчилтөрөгчийн зүсэлт ======================= */
// хошуу №1–7: C₂H₂-ийн нэрлэсэн зарцуулалт (л/ц), нүхний Ø (мм), гагнах зузаан (мм) — ГОСТ 1077 (сургалтын утга)
const OTIP = [[90, 0.9, "0.5–1.5"], [175, 1.15, "1–3"], [310, 1.5, "2.5–4"], [550, 1.9, "4–7"], [880, 2.3, "7–11"], [1400, 2.75, "10–18"], [2200, 3.25, "17–30"]];
// ISO 9013: перпендикуляр байдлын u ба Rz5-ийн ангийн дээд хязгаар (a — зузаан, мм): u ≤ c₀ + c₁·a (мм), Rz5 ≤ c₀ + c₁·a (мкм)
const ISO_U = [[0.05, 0.003], [0.15, 0.007], [0.4, 0.01], [0.8, 0.02], [1.2, 0.035]], ISO_RZ = [[10, 0.6], [40, 0.8], [70, 1.2], [110, 1.8]];
const isoCls = (tab, v, a) => { for (let i = 0; i < tab.length; i++) if (v <= tab[i][0] + tab[i][1] * a) return i + 1; return tab.length + 1; };
const OPN = { chain: "Баллоныг гинжээр бэхлэх", crack: "Баллоны вентилийг агшин нээж тоос үлээх", reg: "Редуктор угсрах (O₂ — баруун, C₂H₂ — зүүн эрэг)", fa: "Буцах цохилтын хаалт суурилуулах",
  hose: "Хоолой холбох (O₂ — цэнхэр, C₂H₂ — улаан)", open: "Баллоны вентилийг аажим нээх", setp: "Ажлын даралт тохируулах", leak: "Савантай усаар алдагдал шалгах", tighten: "Алдагдсан холболтыг чангалах",
  purge: "Хоолой тус бүрийг үлээж цэвэрлэх", light: "C₂H₂ бага нээж очлуураар асаах", offC: "C₂H₂ вентил хааж дөл унтраах", offO: "O₂ вентил хаах", close: "Баллон хааж, даралт гаргаж, редуктор сулруулах",
  oil: "Редукторын эрэгийг тосоор тослох", flame: "Алдагдлыг асаагуурын дөлөөр шалгах" };
const OPORD = ["chain", "crack", "reg", "fa", "hose", "open", "setp", "leak", "tighten", "purge", "light", "offC", "offO", "close"];
const OPSEL = ["hose", "setp", "oil", "chain", "light", "fa", "offO", "leak", "crack", "flame", "purge", "reg", "offC", "open", "tighten", "close"];
const OPRE = { crack: "chain", reg: "crack", fa: "reg", hose: "fa", open: "hose", setp: "open", leak: "setp", tighten: "leak", purge: "setp", light: "purge", offO: "offC", close: "offO" };
const OWHY = { crack: "бэхлээгүй баллон унавал вентил тасарч баллон пуужин шиг нисдэг", reg: "вентилийн тоос, чийг редукторт орж хавхлагыг гэмтээж, O₂-д гал авалцуулж болно", fa: "редуктор угсраагүй байна",
  hose: "буцах цохилтын хаалтгүй бол дөл хоолой, редуктор руу буцаж дэлбэрнэ (EN ISO 5175-1)", open: "хоолой холбоогүй — хий шууд гадагш алдагдана", setp: "баллон хаалттай байна", leak: "систем даралтгүй — алдагдал илрэхгүй",
  tighten: "алдагдсан холболт тодорхойгүй — эхлээд савантай усаар шалга", purge: "ажлын даралт тохируулаагүй", light: "хоолойд агаар-хийн холимог үлдсэн байж болно — эхлээд үлээж цэвэрлэ",
  offO: "сургалтын журмаар эхлээд C₂H₂-ийг хааж дөлийг унтраана", close: "горелкийн вентилүүдийг эхлээд хаа" };
const FLN = { soot: "ацетилений (хөөтэй)", carb: "нүүрстөрөгчжүүлэх", neut: "нейтрал", oxid: "исэлдүүлэх" };

M.oxy = (X) => {
  const P = X.p, LOW = isLow(), YT = 0.32, XW = -1.0, LW = 200, XC = -1.25, LC = 250, SW = 6, SPP = 130;
  const SB = new Float32Array(SPP * SW), FL = {}, WM = {}, CM = {};
  const sW = () => +P.sw || 3, sC = () => +P.sc || 10, isCut = () => P.task === "cut";
  const tipD = () => OTIP[clamp((+P.tip || 3) - 1, 0, 6)];
  const angRec = (s) => s <= 1 ? 10 : s <= 3 ? 20 : s <= 5 ? 30 : s <= 7 ? 40 : 50;
  const rodRec = (s) => clamp(P.meth === "right" ? s / 2 : s / 2 + 1, 1.5, 6);
  const tipRec = (s) => { const k = P.meth === "right" ? 135 : 115, V = k * s; let b = 0; OTIP.forEach((q, i) => { if (Math.abs(Math.log(q[0] / V)) < Math.abs(Math.log(OTIP[b][0] / V))) b = i; }); return b + 1; };
  const SKO = { nov: { d: 1.0, a: 5, v: 0.1 }, mid: { d: 0.55, a: 3, v: 0.05 }, pro: { d: 0.25, a: 1.5, v: 0.025 } };
  // ---- дөл: Q_C₂H₂ = Qн·вентил/70, Q_O₂ = 1.15·Qн·вентил/70·√(p/3), r = Q_O₂/Q_C₂H₂, гарах хурд, конусын урт ----
  function flame() {
    const q = tipD(), Qn = q[0], dB = q[1], vc = clamp(+P.vc || 0, 0, 100), vo = clamp(+P.vo || 0, 0, 100);
    const Qc = Qn * vc / 70, Qo = Qn * 1.15 * vo / 70 * Math.sqrt(clamp(+P.pO || 3, 0.5, 10) / 3), r = Qc > 1 ? Qo / Qc : 0;
    FL.Qn = Qn; FL.dB = dB; FL.Qc = Qc; FL.Qo = Qo; FL.r = r; FL.vex = (Qc + Qo) / 3.6e6 / (Math.PI * dB * dB / 4 * 1e-6);
    FL.type = r < 0.3 ? "soot" : r < 0.95 ? "carb" : r <= 1.25 ? "neut" : "oxid";
    FL.Lc = clamp(0.06 * FL.vex * dB * Math.pow(1.15 / Math.max(0.5, r), 1.2), 0.5, 40);
    FL.Lf = r < 1.05 ? FL.Lc * (1 + 3 * clamp((1.05 - r) / 0.5, 0, 1.5)) : 0;
    FL.Le = FL.Lc * 8 * Math.pow(Math.max(0.2, Qc / Qn), 0.3);
    FL.T = FL.type === "soot" ? 2100 : FL.type === "carb" ? 3150 - 400 * clamp((1.05 - r) / 0.5, 0, 1) : FL.type === "neut" ? 3150 : 3150 + 150 * clamp((r - 1.2) / 0.3, 0, 1);
    return FL;
  }
  // ---- гагнуур: H — дулааны хүрэлцээ, v_опт = 4.2/s^0.7·H, p = s·(v_опт/v)^0.8, W = (1.6s + 1.5)·(v_опт/v)^0.4 (сургалтын) ----
  function wmod(v, dist, ang) {
    const s = sW(), f = FL, k = P.meth === "right" ? 135 : 115;
    const fd = dist <= 5 ? 1 : Math.pow(5 / dist, 0.7), fa = clamp(Math.sqrt(Math.max(0.05, Math.sin(ang * D2R)) / Math.sin(angRec(s) * D2R)), 0.5, 1.5);
    const ff = f.type === "carb" ? 0.92 : f.type === "oxid" ? 1.05 : f.type === "soot" ? 0.4 : 1;
    const H = Math.pow(Math.max(1, f.Qc) / (k * s), 0.7) * fd * fa * ff, vopt = 4.2 / Math.pow(s, 0.7) * H * (P.meth === "right" ? 1.15 : 1), q = vopt / Math.max(0.2, v);
    WM.H = H; WM.vopt = vopt; WM.p = s * Math.min(1.6, Math.pow(q, 0.8)); WM.W = (1.6 * s + 1.5) * Math.pow(q, 0.4); return WM;
  }
  // ---- зүсэлт: v_max = 28.3·t^−0.45 мм/с, керф 1.2 + 0.06t, O₂ 2.5 + 0.08t бар, хоцрогдол n, Rz5, u (сургалтын) ----
  function cmod(v) {
    const t = sC(), f = FL, pr = (+P.pO || 3) / (2.5 + 0.08 * t), Qref = 200 + 10 * t;
    const ff = f.type === "neut" || f.type === "oxid" ? 1 : f.type === "carb" ? 0.85 : 0.3;
    const vmax = 28.3 * Math.pow(t, -0.45) * Math.pow(Math.min(1, pr), 0.6) * ff * (f.Qc < 0.6 * Qref ? 0.8 : 1) * (pr > 1.4 ? 0.9 : 1), vopt = 0.85 * vmax, sr = v / Math.max(0.1, vopt);
    CM.pr = pr; CM.Qref = Qref; CM.vmax = vmax; CM.vopt = vopt; CM.sr = sr; CM.tph = (3 + 0.35 * t) * Math.pow(Qref / Math.max(20, f.Qc), 0.8) / ff;
    CM.kerf = (1.2 + 0.06 * t) * (1 + 0.3 * Math.max(0, 0.8 - sr) / 0.8 + 0.2 * Math.max(0, pr - 1.3));
    CM.n = 0.04 * t * sr * sr / Math.sqrt(clamp(pr, 0.3, 1.5));
    CM.rz = (25 + 1.1 * t) * (1 + 1.5 * Math.max(0, sr - 1) + 0.8 * Math.max(0, 0.8 - sr) + 0.6 * Math.abs(pr - 1));
    CM.u = (0.1 + 0.012 * t) * (1 + 2 * Math.abs(pr - 1) + 2 * Math.max(0, sr - 1));
    CM.dross = sr < 0.7 || pr < 0.8 ? 2 : sr < 0.85 ? 1 : 0; return CM;
  }

  /* ---- 3D ---- */
  const tab = table(X, 4.4, 2.9); X.add(tab.g, 0, 0, 0);
  [-0.45, 0.45].forEach((z) => X.add(X.box(3.2, 0.2, 0.16, "#475569", { m: 0.6, r: 0.45 }), 0, tab.top, z));
  const plM = own(X, "#6d7682", { m: 0.6, r: 0.45 });
  const wPl = [1, -1].map((s) => { const b = X.box(2, 1, 0.6, plM); X.add(b, 0, YT, s * 0.3); X.tag(b, "Гагнах хавтан (S235) — тулгаа холбоос"); return b; });
  const BD = beads(X, LOW ? 450 : 800, { c: "#8d969f" }); BD.g.position.set(XW, YT, 0);
  const cBack = X.box(2.5, 1, 0.9, plM), cPiece = X.box(2.5, 1, 0.6, plM); X.add(cBack, 0, YT, -0.45); X.add(cPiece, 0, YT, 0.3);
  X.tag(cBack, "Зүсэх хавтан (S235)"); X.tag(cPiece, "Зүсэж салгах хэсэг");
  const kerfM = own(X, "#0b0d10", { r: 0.95 }), kerf = X.box(1, 1, 1, kerfM); X.add(kerf, XC, YT, 0); kerf.visible = false;
  // баллонууд (вандангийн ард, шалан дээр), гинж, вентил
  const cyO = bottle(X, "#1d4ed8", "O₂", { h: 13, r: 0.95 }); X.add(cyO.g, -2.3, -9, -4.5);
  const cyC = bottle(X, "#e5e7eb", "C₂H₂", { h: 13, r: 1.05, fg: "#b91c1c", bg: "rgba(255,255,255,.7)" }); X.add(cyC.g, -0.2, -9, -4.5);
  const chn = X.box(3.3, 0.07, 0.07, "#9ca3af", { m: 0.8, r: 0.35 }); X.add(chn, -1.25, 0.9, -3.42);
  X.tag(chn, "Баллоны гинж — хананд бэхэлнэ", () => exec("chain"));
  X.tag(cyO.wheel, "O₂ баллоны вентил", () => exec(has("crack") ? "open" : "crack")); X.tag(cyC.wheel, "C₂H₂ баллоны вентил (≤ 1.5 эргэлт нээнэ, түлхүүр дээр нь үлдээнэ)", () => exec(has("crack") ? "open" : "crack"));
  X.tag(cyO.g, "Хүчилтөрөгчийн баллон 40 л, 150 бар (цэнхэр, ГОСТ 949; EN 1089-3 — цагаан мөр)"); X.tag(cyC.g, "Ацетилений баллон 40 л, ≈ 15 бар (ацетонд уусгасан, сүвэрхэг дүүргэгчтэй)");
  function mkReg(cy, col, side) {
    const g = new T.Group(); g.position.set(side * 0.42, 13.25, 0.25); cy.g.add(g);
    const body = X.cyl(0.2, 0.2, 0.42, col, { m: 0.75, r: 0.3 }); body.rotation.x = Math.PI / 2; body.position.z = -0.2; g.add(body);
    const scr = X.screen(0.7, 0.42, { px: 256, bg: "#f8fafc", fg: "#0f172a" }); scr.mesh.position.set(0, 0.5, 0.05); g.add(scr.mesh);
    const fa = X.cyl(0.075, 0.075, 0.32, "#b8862e", { m: 0.85, r: 0.3 }); fa.position.set(0, -0.5, 0.1); g.add(fa);
    const out = new T.Object3D(); out.position.set(0, -0.52, 0.1); g.add(out); const jin = new T.Object3D(); jin.position.set(-side * 0.25, 0, -0.1); g.add(jin);
    g.visible = false; fa.visible = false; return { g, scr, fa, out, jin };
  }
  const rgO = mkReg(cyO, "#d4d4d8", 1), rgC = mkReg(cyC, "#d4d4d8", -1);
  X.tag(rgO.g, "O₂ редуктор: баллоны 150 бар → ажлын 2–8 бар (баруун эрэг)"); X.tag(rgC.g, "C₂H₂ редуктор: ≤ 1.5 бар (зүүн эрэг, зүсэгдсэн самар)");
  X.tag(rgO.fa, "Буцах цохилтын хаалт (EN ISO 5175-1): дөл зогсоогч + буцах хавхлага"); X.tag(rgC.fa, "Буцах цохилтын хаалт (EN ISO 5175-1)");
  const hO = cable(X, 18, 0.032, "#1d4ed8"), hC = cable(X, 18, 0.032, "#b91c1c"); hO.mesh.visible = hC.mesh.visible = false;
  // горелк: local −y — дөлийн чиглэл, хошуу y = 0
  const tg = new T.Group(); X.add(tg);
  tg.add(X.cyl(0.022, 0.03, 0.16, "#b45309", { m: 0.85, r: 0.3 }));
  const nk = X.cyl(0.035, 0.035, 1.1, "#a16207", { m: 0.8, r: 0.3 }); nk.position.y = 0.15; tg.add(nk);
  const hb = new T.Group(); hb.position.y = 1.2; tg.add(hb);
  hb.add(X.cyl(0.07, 0.07, 0.25, "#a16207", { m: 0.8, r: 0.3 })); const hdl = X.cyl(0.1, 0.1, 1.1, "#334155", { r: 0.5 }); hdl.position.y = 0.25; hb.add(hdl);
  const kO = X.cyl(0.07, 0.07, 0.09, "#2563eb"), kC = X.cyl(0.07, 0.07, 0.09, "#dc2626"); kO.rotation.z = kC.rotation.z = Math.PI / 2; kO.position.set(0.12, 0.1, 0.06); kC.position.set(0.12, 0.1, -0.06); hb.add(kO, kC);
  const lev = X.box(0.05, 0.04, 0.9, "#9ca3af", { m: 0.7 }); lev.position.set(0, 0.45, 0.12); lev.rotation.x = -Math.PI / 2; hb.add(lev);
  const tEnd = new T.Object3D(); tEnd.position.y = 1.4; hb.add(tEnd);
  X.tag(hb, "Инжекторт горелк: цэнхэр — O₂, улаан — C₂H₂ вентил; зүсэх горелкт зүсэх O₂-ийн хөшүүрэг");
  // дөл: гадна бүрхүүл, «өд» (C₂H₂ илүүдэл), дотор конус; зүсэх O₂-ийн цацраг
  const coneG = new T.CylinderGeometry(0.03, 1, 1, 18, 3, true); coneG.translate(0, 0.5, 0);
  const envG = new T.LatheGeometry([[0.3, 0], [0.8, 0.1], [1, 0.32], [0.78, 0.66], [0.32, 0.9], [0.02, 1]].map(([a, b]) => new T.Vector2(a, b)), 20);
  const jetG = new T.CylinderGeometry(1, 1.3, 1, 10, 1, true); jetG.translate(0, 0.5, 0);
  const inM = glowMat(X, { core: "#f4f9ff", edge: "#6d8dff", sharp: 0.8, jet: 5, flick: 0.08 }), feM = glowMat(X, { core: "#ffffff", edge: "#d8b4fe", sharp: 0.6, jet: 4, flick: 0.2, fade: 1 }), enM = glowMat(X, { core: "#93c5fd", edge: "#fb923c", sharp: 0.45, jet: 7, flick: 0.3, fade: 1 });
  const jtM = glowMat(X, { core: "#fff7ed", edge: "#fb923c", sharp: 0.7, jet: 14, flick: 0.4, fade: 1 });
  const fG = new T.Group(); X.g.add(fG); const inC = new T.Mesh(coneG, inM), feC = new T.Mesh(envG, feM), enC = new T.Mesh(envG, enM), jet = new T.Mesh(jetG, jtM); fG.add(enC, feC, inC, jet);
  enC.renderOrder = 8; feC.renderOrder = 9; inC.renderOrder = 10; jet.renderOrder = 11; [inC, feC, enC, jet].forEach((m) => (m.raycast = () => {})); fG.visible = false;
  const cEnN = [X.col("#93c5fd"), X.col("#fb923c")], cEnS = [X.col("#fde047"), X.col("#ea580c")];
  const light = new T.PointLight(X.col("#ffd7a8"), 0, 6, 2); X.g.add(light);
  const poolM = poolMat(X), poolG = new T.SphereGeometry(1, 20, 6, 0, TAU, 0, Math.PI / 2), pool = new T.Mesh(poolG, poolM); pool.visible = false; X.g.add(pool);
  const rod = X.cyl(1, 1, 1, own(X, "#b8bec5", { m: 0.75, r: 0.35 }), { seg: 8 }); X.g.add(rod); X.tag(rod, "Нэмэлт утас (Св-08) — гагнуурын ваннд дүрнэ");
  const RD = new T.Vector3(0.6, 0.45, -0.66).normalize();
  const SP = particles(X, LOW ? 600 : 1500, {}), SM = particles(X, LOW ? 80 : 160, { smoke: true, hot: "#57534e", cold: "#1c1917", op: 0.5 });
  // савантай ус, очлуур, тосны сав (аюул), түлхүүр; алдагдлын бөмбөлөг
  const soap = X.cyl(0.13, 0.13, 0.42, X.glass()); X.add(soap, 1.75, tab.top, 1.1); X.tag(soap, "Савантай ус + сойз — алдагдал шалгах", () => exec("leak"));
  const str = X.box(0.12, 0.05, 0.4, "#78350f", { m: 0.4 }); X.add(str, 2.15, tab.top, 1.1); X.tag(str, "Очлуур (цахиуртай) — шүдэнз, асаагуур биш", () => exec("light"));
  const oilc = X.cyl(0.12, 0.15, 0.3, "#ca8a04", { m: 0.5 }); X.add(oilc, 2.55, tab.top, 1.1); X.tag(oilc, "Машины тос — хүчилтөрөгчийн тоноглолд ХОРИОТОЙ", () => exec("oil"));
  const wr = X.box(0.5, 0.04, 0.09, "#6b7280", { m: 0.8, r: 0.35 }); X.add(wr, 1.35, tab.top, 1.15, 0.4); X.tag(wr, "Түлхүүр — угсрах, чангалах", () => wrench());
  const bubM = own(X, "#f1f5f9", { op: 0.55, r: 0.1, m: 0.1 }), bub = new T.Group(); X.g.add(bub); bub.visible = false;
  for (let i = 0; i < 7; i++) { const b = X.sphere(1, bubM, { seg: 10 }); b.raycast = () => {}; bub.add(b); }
  const brd = board(X, 2.6, 1.6, { px: 1024, y: 0.3 }); X.add(brd.g, 2.6, 0, -1.75, -0.38); X.tag(brd.g, "Хяналтын самбар: угсралтын дараалал, дөлийн параметр, гагнуур/зүсэлт");
  X.label("O₂", [-2.3, 5.2, -4.5]); X.label("C₂H₂", [-0.2, 5.2, -4.5]); X.label("Хяналтын самбар", [2.6, 2.2, -1.75]);
  const lblS = X.label("", [0.1, 1.0, 0.5], { cls: "big" }); lblS.show(false);

  /* ---- төлөв ---- */
  let dn = 0, lit = false, leakAt = 0, leakFixed = false, errs = 0, haz = 0, gasC = 0, gasO = 0, acc = 0, seed = mkSeed(), R = rng(seed), RV = rng(seed ^ 0x6a09e667), log = [];
  let wst = "idle", cst = "idle", x = 0, wph = 0, Tsp = 20, lostT = 0, rst = 0, np = 0, lastSmp = -9, lastRip = -9, nd = 0, na = 0, nv = 0, vNow = 0, dist = 3, ang = 20, cutDown = false, drop = 0, fin = false, warned = 0;
  let pf = 0, pfc = new Uint16Array(8), sA = 0, sB = 0, sV = 0, sR = 0, pops = 0, ax = XW, ay = YT, az = 0;
  const g8 = gate(8), g4 = gate(4), g2 = gate(2), g3 = gate(3);
  const floorF = (px, pz) => Math.abs(px) < 2.2 && Math.abs(pz) < 1.45 ? (!isCut() && Math.abs(px) < 1 && Math.abs(pz) < 0.6 ? YT + sW() * MM : tab.top) : -9;
  const bit = (op) => 1 << OPORD.indexOf(op), has = (op) => (dn & bit(op)) !== 0;
  const follow = (d) => { if (P.follow) X.look([ax, ay + 0.05, az], d); };
  function err(msg) { errs++; log.push("✗ " + msg); X.note(msg, true); drawBoard(); }
  function hazard(msg, at) { haz++; log.push("⚠ " + msg); X.note("АЮУЛ: " + msg, true); (at || tg).getWorldPosition(_a); for (let i = 0; i < 60; i++) { const s = 4 + RV() * 18, a = RV() * TAU, el = RV() * 1.4 - 0.2; SP.emit(_a.x, _a.y, _a.z, Math.cos(a) * Math.cos(el) * s, Math.sin(el) * s, Math.sin(a) * Math.cos(el) * s, 0.4 + RV() * 0.8, 0.03 + RV() * 0.03); } light.position.copy(_a); light.intensity = 9; drawBoard(); }
  function mark(op) { dn |= bit(op); log.push("✓ " + OPN[op]); const k = OPORD.indexOf(op); X.step(k <= 1 ? 0 : k <= 4 ? 1 : k <= 6 ? 2 : k <= 9 ? 3 : k === 10 ? 4 : 6); drawBoard(); }
  function pop(msg) { lit = false; pops++; if (wst !== "idle") { wst = "idle"; if (np) { const o = (np - 1) * SW; SB[o + 3] = SB[o + 3] | 16; pf |= 16; pfc[4]++; } } if (cst === "cut") cst = "pre"; for (let i = 0; i < 40; i++) { const s = 6 + RV() * 14, a = RV() * TAU; SP.emit(ax, ay + 0.02, az, Math.cos(a) * s, 2 + RV() * 8, Math.sin(a) * s, 0.3 + RV() * 0.4, 0.025); } X.note(msg, true); acts(); }
  function wrench() { if (has("leak") && !leakFixed) return exec("tighten"); for (const op of ["reg", "fa", "hose"]) if (!has(op)) return exec(op); X.note("Холболтууд угсрагдсан"); }
  const JN = ["O₂ редукторын оролт", "C₂H₂ редукторын оролт", "O₂ хоолой — горелк", "C₂H₂ хаалт — хоолой"];
  function exec(op) {
    if (op === "oil") return hazard("тос, өөх хүчилтөрөгчтэй шүргэлцвэл өөрөө гал авалцаж дэлбэрнэ — O₂-ийн тоноглолыг хэзээ ч тосолдоггүй!", rgO.g.visible ? rgO.g : cyO.wheel);
    if (op === "flame") return hazard("алдагдлыг дөлөөр шалгахыг хатуу хориглоно — гоожиж буй C₂H₂ дэлбэрнэ. Зөвхөн савантай ус!", rgC.g.visible ? rgC.g : cyC.wheel);
    const pre = OPRE[op];
    if (op === "offC") { if (!lit) return X.note("Дөл асаагүй байна"); lit = false; X.setParam("vc", 0); mark("offC"); X.note("C₂H₂ хаагдаж дөл унтарлаа — одоо O₂ вентилийг хаа"); wst = "idle"; if (cst === "cut") cst = "pre"; acts(); return; }
    if (op === "offO") { if (lit) { err("O₂-ийг эхэлж хаавал хөө ялгарсан шар дөл үлдэнэ — " + OWHY.offO); X.setParam("vo", 0); return; } X.setParam("vo", 0); mark("offO"); return; }
    if (pre && !has(pre)) return err(`«${OPN[op]}» — ${OWHY[op]}. Өмнө нь: «${OPN[pre]}».`);
    if (op === "close") { if (+P.vc > 2 || +P.vo > 2) return err("Горелкийн вентилүүд нээлттэй — эхлээд хаа"); mark("close"); summary(); return; }
    if (op === "light") {
      if (lit) return X.note("Дөл асаалттай байна");
      if (has("close")) return X.note("Систем хаагдсан");
      if (!has("leak")) err("Алдагдал шалгаагүй байна — асаахаас өмнө савантай усаар шалгана");
      else if (!leakFixed) return hazard(`${JN[leakAt]} алдагдалтай байна — гоожиж буй хий гал авалцлаа. Эхлээд чангал!`, leakAt === 2 ? tEnd : leakAt === 1 ? rgC.g : rgO.g);
      if (+P.vc < 5) return X.note("C₂H₂ вентилийг (≈ 20–50 %) нээгээд асаа", true);
      if (+P.vo > 20) { haz++; log.push("⚠ хоёр вентил зэрэг нээж асаасан"); pop("АЮУЛ: O₂-ийг их нээж асаалаа — хага цохилт (буцах цохилтын эрсдэл). Эхлээд зөвхөн C₂H₂-ээр асаана."); return; }
      lit = true; if (!has("light")) mark("light"); X.note("Асав: ацетилений хөөтэй шар дөл → O₂ вентилийг аажим нээж нейтрал дөл (r ≈ 1.1–1.2) тохируул"); X.step(4); acts(); return;
    }
    if (has(op)) return X.note(`«${OPN[op]}» аль хэдийн хийгдсэн`);
    if (op === "chain") { chn.position.set(-1.25, 0.9, -3.42); chn.rotation.z = 0; }
    if (op === "crack") { [cyO, cyC].forEach((c) => { c.wheel.getWorldPosition(_a); for (let i = 0; i < 14; i++) SM.emit(_a.x + 0.2, _a.y, _a.z + 0.3, 1.5 + RV(), 0.3 + RV() * 0.4, 0.6 + RV() * 0.6, 1.2, 0.15); }); X.note("Вентилийг агшин нээж тоос үлээлээ (хүнгүй, дөлгүй тал руу)"); }
    if (op === "reg") { rgO.g.visible = rgC.g.visible = true; }
    if (op === "fa") { rgO.fa.visible = rgC.fa.visible = true; }
    if (op === "hose") { hO.mesh.visible = hC.mesh.visible = true; }
    if (op === "setp") { if (+P.pC > 1.5) { mark("setp"); return hazard(`C₂H₂-ийн ажлын даралт ${nf(+P.pC, 1)} бар > 1.5 бар — ацетилен задарч дэлбэрэх аюултай (EN ISO 14114)`, rgC.g); } if (+P.pO < 1.5 || +P.pO > 8) X.note(`O₂ ${nf(+P.pO, 1)} бар — гагнуурт 2–4, зүсэлтэд 2.5 + 0.08·t бар`, true); }
    if (op === "leak") { bub.visible = !leakFixed; X.note(`Савантай ус түрхлээ: «${JN[leakAt]}» дээр бөмбөлөг гарч байна — түлхүүрээр чангал`, true); }
    if (op === "tighten") { leakFixed = true; bub.visible = false; X.note(`«${JN[leakAt]}» чангалагдлаа — дахин шалгахад бөмбөлөггүй`); }
    if (op === "purge") X.note("O₂, C₂H₂ хоолой тус бүрийг 2–3 с үлээж агаар-хийн холимгийг гаргалаа");
    mark(op);
  }
  function acts() { X.act("go", isCut() ? { n: "Халааж эхлэх / зогсоох", icon: wst === "idle" ? "play" : "stop" } : { n: wst === "idle" ? "Гагнаж эхлэх" : "Зогсоох", icon: wst === "idle" ? "play" : "stop" }); }
  function sampleW(v) {
    const s = sW(), o = Math.min(np, SPP - 1) * SW; let f = 0;
    if (WM.p < 0.9 * s) f |= 1; if (WM.p > 1.35 * s) f |= 2; if (FL.type === "oxid" && FL.r > 1.3) f |= 4; if (FL.type === "carb" || FL.type === "soot") f |= 8;
    if (Math.abs(ang - angRec(s)) > 15 || dist > 8) f |= 32; if (Math.abs(+P.rod - rodRec(s)) > 1.3) f |= 64;
    SB[o] = x; SB[o + 1] = WM.W; SB[o + 2] = WM.p; SB[o + 3] = f; SB[o + 4] = v; SB[o + 5] = WM.H;
    if (np < SPP) np++; pf |= f; for (let k = 0; k < 8; k++) if (f & (1 << k)) pfc[k]++; sA += WM.W; sB += WM.p / s; sV += v; sR += FL.r;
    X.plot(0, x, +WM.W.toFixed(2)); X.plot(1, x, +WM.p.toFixed(2));
  }
  function rippleW(o, h, xx = SB[o]) {
    const s = sW(), W = SB[o + 1], p = SB[o + 2], f = SB[o + 3], col = f & 2 ? cBT : f & 4 ? cOx : f & 8 ? cCa : BD.base;
    BD.add(xx, s - 0.1, 0, 1.6, clamp(0.12 * W, 0.3, 1.2), W / 2, 0, h, col, false);
    if (p > s) BD.add(xx, 0.02, 0, 1.6, f & 2 ? 0.8 : 0.35, 0.5 * W * Math.sqrt(1 - (s / p) ** 2) + 0.2, Math.PI, h * 0.7, f & 2 ? cBT : BD.base, false);
  }
  const cBT = X.col("#14171b"), cOx = X.col("#5b4b3f"), cCa = X.col("#3f4650");
  const sampleC = () => { const t = sC(), o = Math.min(np, SPP - 1) * SW; SB[o] = x; SB[o + 1] = CM.kerf; SB[o + 2] = CM.n; SB[o + 3] = CM.rz; SB[o + 4] = CM.u; SB[o + 5] = CM.dross; if (np < SPP) np++; sA += CM.kerf; sB += CM.n; sV += vNow; sR += CM.rz; pfc[0] += CM.dross === 2 ? 1 : 0; pfc[1] = Math.max(pfc[1], CM.u * 1000 | 0); X.plot(0, x, +CM.kerf.toFixed(2)); X.plot(1, x, +CM.n.toFixed(2)); return t; };
  function finishW() {
    wst = "idle"; fin = true; const n = Math.max(1, np), fr = (k) => pfc[k] / n, s = sW();
    const score = Math.round(clamp(100 - 45 * fr(0) - 60 * fr(1) - 25 * fr(2) - 25 * fr(3) - 15 * pfc[4] - 15 * fr(5) - 10 * fr(6), 0, 100));
    const DEFW = [[1, "нэвтрээгүй"], [2, "нэвт шатсан"], [4, "исэлдсэн"], [8, "нүүрстөрөгчжсөн"], [16, "хага цохилт"], [32, "налуу/зай буруу"], [64, "утасны Ø тохироогүй"]];
    const defs = DEFW.filter(([b]) => pf & b).map(([b, nm]) => b === 16 ? `${nm} ×${pfc[4]}` : `${nm} ${Math.round(pfc[Math.log2(b)] / n * 100)}%`);
    X.row(["Гагнуур", String(s), `№${P.tip} · ${nf(FL.Qc, 0)} л/ц`, `${nf(sR / n, 2)} ${FLN[FL.type]}`, `${nf(sV / n, 2)} (${nf(WM.vopt, 2)})`, `W ${nf(sA / n, 1)} мм`, `p/s ${nf(sB / n, 2)}`, `${P.meth === "right" ? "баруун" : "зүүн"} арга, ${nf(+P.ang, 0)}°`, defs.join(", ") || "согоггүй", String(score)]);
    X.result(`<b>Хийн гагнуур дууслаа — оноо ${score}/100.</b> s = ${s} мм, хошуу №${P.tip} (Q = ${nf(FL.Qc, 0)} л/ц; зөвлөмж V = ${P.meth === "right" ? "120–150" : "100–130"}·s ≈ №${tipRec(s)}), дөл ${FLN[FL.type]} (r = ${nf(FL.r, 2)}). Оёдлын өргөн ${nf(sA / n, 1)} мм, нэвтрэлт p/s = ${nf(sB / n, 2)}. Утас Ø${P.rod} (зөвлөмж ${nf(rodRec(s), 1)} мм), налуу ${P.ang}° (зөвлөмж ${angRec(s)}°). ${defs.length ? "Согог: " + defs.join(", ") + "." : "Согоггүй."} Хий: C₂H₂ ${nf(gasC, 1)} л, O₂ ${nf(gasO, 1)} л. <b>Одоо C₂H₂ → O₂ дарааллаар унтраа.</b>`);
    X.step(5); acts();
  }
  function finishC() {
    cst = "done"; fin = true; drop = 0.001; kerf.visible = true; const n = Math.max(1, np), t = sC(), kf = sA / n, nn = sB / n, rz = sR / n, u = pfc[1] / 1000, uc = isoCls(ISO_U, u, t), rc = isoCls(ISO_RZ, rz, t);
    const dr = pfc[0] / n > 0.3 ? "их" : CM.dross ? "бага" : "үгүй", score = Math.round(clamp(100 - 12 * rst - 12 * Math.max(0, uc - 3) - 12 * Math.max(0, rc - 2) - (dr === "их" ? 25 : dr === "бага" ? 8 : 0), 0, 100));
    X.row(["Зүсэлт", String(t), `${nf(FL.Qc, 0)} л/ц · O₂ ${nf(+P.pO, 1)} бар`, `${nf(FL.r, 2)} ${FLN[FL.type]}`, `${nf(sV / n, 2)} (${nf(CM.vopt, 2)})`, `керф ${nf(kf, 1)} мм`, `n ${nf(nn, 1)} мм · Rz5 ${nf(rz, 0)} мкм`, `ISO 9013: u ${uc > 5 ? "ангид орохгүй" : uc}, Rz5 ${rc > 4 ? "ангид орохгүй" : rc}`, `дросс ${dr}${rst ? `, тасалдал ×${rst}` : ""}`, String(score)]);
    X.result(`<b>Зүсэлт дууслаа — оноо ${score}/100.</b> t = ${t} мм: v_max = 28.3·t^−0.45 ≈ ${nf(CM.vmax, 1)} мм/с (O₂ ${nf(+P.pO, 1)} бар, зөвлөмж ${nf(2.5 + 0.08 * t, 1)} бар). Керф ${nf(kf, 1)} мм (≈ 1.2 + 0.06t = ${nf(1.2 + 0.06 * t, 1)}), хоцрогдлын шугам n ≈ ${nf(nn, 1)} мм, Rz5 ≈ ${nf(rz, 0)} мкм, u ≈ ${nf(u, 2)} мм → ISO 9013 перпендикуляр ${uc > 5 ? "ангиас гадуур" : uc + "-р анги"}, барзгар ${rc > 4 ? "ангиас гадуур" : rc + "-р анги"} (хүчилтөрөгчийн зүсэлтэд ердийн түвшин u 3–4, Rz5 2–3). Дросс: ${dr}. ${rst ? `Зүсэлт ${rst} удаа тасарсан (хурд хэт их эсвэл O₂ дутуу) — ирмэгт ховил үлдэнэ. ` : ""}<b>Одоо C₂H₂ → O₂ дарааллаар унтраа.</b>`);
    X.step(5); acts();
  }
  function summary() {
    const sc = Math.max(0, 100 - 8 * errs - 25 * haz);
    X.result(`<b>Ажлын байр хаагдлаа — журмын оноо ${sc}/100</b> (алдаа ${errs}, аюултай үйлдэл ${haz}, хага цохилт ${pops}). Хий: C₂H₂ ${nf(gasC, 1)} л, O₂ ${nf(gasO, 1)} л. ${haz ? "Аюултай үйлдлүүд: " + log.filter((s) => s[0] === "⚠").map((s) => esc(s.slice(2))).join("; ") + "." : "Аюултай үйлдэлгүй — сайн!"}`);
    X.step(6);
  }
  function resetWork() {
    wst = "idle"; cst = "idle"; x = 0; wph = 0; Tsp = 20; lostT = 0; rst = 0; np = 0; lastSmp = lastRip = -9; cutDown = false; drop = 0; fin = false; warned = 0; pf = 0; pfc.fill(0); sA = sB = sV = sR = 0; pops = 0;
    BD.clear(); SP.clear(); X.plotClear(); kerf.visible = false; cPiece.position.set(0, YT, 0.3); cPiece.rotation.x = 0; layout(); acts();
  }
  function layout() {
    const c = isCut(), s = sW(), t = sC(); wPl.forEach((b) => { b.visible = !c; b.scale.y = s * MM; }); BD.g.visible = !c; cBack.visible = cPiece.visible = c; cBack.scale.y = cPiece.scale.y = t * MM; rod.visible = !c; lev.visible = c;
  }
  function paintB(c, W, H) {
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const f = FL;
    txt(c, "ХИЙН ГАГНУУР · ЗҮСЭЛТ — ЖУРАМ", 24, 32, { f: F(26, 800), c: "#93c5fd" }); txt(c, `алдаа ${errs} · аюул ${haz}`, W - 24, 32, { f: F(22, 800), c: haz ? "#f87171" : errs ? "#fbbf24" : "#86efac", a: "right" });
    let nx = -1; for (let i = 0; i < OPORD.length; i++) { const op = OPORD[i], d = has(op); if (!d && nx < 0 && !(op === "tighten" && !has("leak"))) nx = i;
      txt(c, `${d ? "✓" : nx === i ? "▶" : "·"} ${i + 1}. ${OPN[op]}`, 24, 72 + i * 31, { f: F(18, d ? 600 : 700), c: d ? "#86efac" : nx === i ? "#fde68a" : "#94a3b8" }); }
    const ox = W * 0.56, bw = W * 0.4;
    txt(c, lit ? `Дөл: ${FLN[f.type]} · T ≈ ${nf(f.T, 0)} °C` : "Дөл: унтраастай", ox, 76, { f: F(21, 800), c: lit ? "#fde68a" : "#94a3b8" });
    hbar(c, ox, 104, bw, "r = Q_O₂ / Q_C₂H₂", f.r, 0, 2, 1.05, 1.25, "");
    hbar(c, ox, 168, bw, "Гарах хурд, м/с", f.vex, 0, 260, 30, 200, "м/с");
    txt(c, `C₂H₂ ${nf(f.Qc, 0)} л/ц · O₂ ${nf(f.Qo, 0)} л/ц · хошуу №${P.tip} (Ø${f.dB} мм)`, ox, 230, { f: F(18, 700), c: "#e2e8f0" });
    txt(c, `Конус ${nf(f.Lc, 1)} мм${f.Lf ? ` · өд ${nf(f.Lf, 1)} мм` : ""} · бүрхүүл ${nf(f.Le, 0)} мм`, ox, 258, { f: F(18, 700), c: "#cbd5e1" });
    // дөлийн тэнхлэгийн дагуух T(x)
    const gx = ox, gy = 282, gw = bw, gh = 110, Lm = Math.max(10, f.Le);
    c.fillStyle = "#020617"; c.fillRect(gx, gy, gw, gh); c.strokeStyle = "#f97316"; c.lineWidth = 2.5; c.beginPath();
    for (let i = 0; i <= 60; i++) { const xx = i / 60 * Lm, T0 = xx < f.Lc ? 600 + 2300 * (xx / f.Lc) ** 2 : f.T * Math.exp(-0.9 * ((xx - f.Lc - 3) / (0.5 * Lm)) ** 2) * (xx < f.Lc + 3 ? 0.97 + 0.03 * (xx - f.Lc) / 3 : 1); const yy = gy + gh - clamp(T0 / 3400, 0, 1) * gh; i ? c.lineTo(gx + i / 60 * gw, yy) : c.moveTo(gx, yy); } if (lit) c.stroke();
    txt(c, "T(x) дөлийн тэнхлэгт · max конусын оройгоос 2–4 мм", gx + 6, gy + 14, { f: F(16, 600), c: "#94a3b8" });
    const wy = 420;
    if (isCut()) { cmod(+P.v || 4); txt(c, `ЗҮСЭЛТ t = ${sC()} мм · ${cst === "cut" ? "ЗҮСЭЖ БАЙНА" : cst === "pre" ? "ХАЛААЖ БАЙНА" : cst === "done" ? "ДУУССАН" : "БЭЛЭН"}`, ox, wy, { f: F(20, 800), c: "#93c5fd" });
      hbar(c, ox, wy + 26, bw, "Цэгийн T, °C (гал авалцах 1150–1250)", Tsp, 0, 1500, 1150, 1450, "°C");
      hbar(c, ox, wy + 90, bw, "Хурд v, мм/с", cst === "cut" ? vNow : +P.v, 0, Math.max(12, CM.vmax * 1.3), 0.7 * CM.vopt, CM.vmax, "мм/с");
      txt(c, `O₂ ${nf(+P.pO, 1)} бар (зөвлөмж ${nf(2.5 + 0.08 * sC(), 1)} бар)`, ox, wy + 160, { f: F(18, 700), c: "#e2e8f0" }); txt(c, `Керф ${nf(CM.kerf, 1)} мм · ${nf(x, 0)}/${LC} мм`, ox, wy + 186, { f: F(18, 700), c: "#e2e8f0" }); }
    else { wmod(+P.v || 2, +P.dist || 3, +P.ang || 20); txt(c, `ГАГНУУР s = ${sW()} мм · ${wst === "heat" ? `ВАНН ${nf(wph * 100, 0)} %` : wst === "run" ? "ГАГНАЖ БАЙНА" : fin ? "ДУУССАН" : "БЭЛЭН"}`, ox, wy, { f: F(20, 800), c: "#93c5fd" });
      hbar(c, ox, wy + 26, bw, "Хурд v, мм/с", wst === "run" ? vNow : +P.v, 0, Math.max(6, WM.vopt * 2), 0.7 * WM.vopt, 1.14 * WM.vopt, "мм/с");
      hbar(c, ox, wy + 90, bw, "Конус — ванн зай, мм", wst === "run" ? dist : +P.dist, 0, 12, 2, 5, "мм");
      txt(c, `Хошуу №${P.tip} (зөвлөмж №${tipRec(sW())})`, ox, wy + 160, { f: F(18, 700), c: "#e2e8f0" }); txt(c, `Налуу ${nf(+P.ang, 0)}° (${angRec(sW())}°) · утас Ø${P.rod} (${nf(rodRec(sW()), 1)} мм)`, ox, wy + 186, { f: F(18, 700), c: "#e2e8f0" }); }
    txt(c, log.length ? log[log.length - 1].slice(0, 46) : "Сонгосон үйлдлийг «Гүйцэтгэх» эсвэл 3D дээрх багажийг дарж гүйцэтгэнэ", 24, H - 28, { f: F(18, 700), c: log.length && log[log.length - 1][0] !== "✓" ? "#fca5a5" : "#cbd5e1" });
  }
  function drawBoard() { flame(); brd.scr.set(paintB); }
  function stepW(h) {
    const s = sW();
    if (wst === "idle" || !lit) return;
    dist = Math.max(0, (+P.dist || 3) + nd); ang = clamp((+P.ang || 20) + na, 3, 85);
    const v = Math.max(0.1, (+P.v || 2) * (1 + nv)); wmod(v, dist, ang);
    if (dist < 1.2 && R() < h * 4) { pop("Хага цохилт: дотор конус ваннд хүрлээ (зай < 1.5 мм) — дөл унтарлаа, дахин асаа"); return; }
    if (wst === "heat") { wph += h / ((1.5 + 0.9 * s) / Math.max(0.15, WM.H)); if (wph >= 1) { wst = "run"; X.step(5); } return; }
    vNow = v; x += v * h; if (x - lastSmp >= 2) { lastSmp = x; sampleW(v); } if (x - lastRip >= 1.3 && np) { lastRip = x; rippleW((np - 1) * SW, 1, x); }
    if (x >= LW) { x = LW; finishW(); }
  }
  function stepC(h) {
    cmod(+P.v || 4);
    if (!lit) { Tsp += (20 - Tsp) * h / 8; return; }
    if (cst === "idle" || cst === "done") { Tsp += (20 - Tsp) * h / 8; return; }
    if (cst === "pre") { const g = clamp(Math.pow(FL.Qc / CM.Qref, 0.5) * (FL.type === "soot" ? 0.3 : 1), 0, 1.2), cap = Math.min(1480, 1450 * Math.pow(g, 0.6)); Tsp = Tsp < cap ? Math.min(cap, Tsp + 1250 / CM.tph * h) : Tsp - (Tsp - cap) * h / 3;
      if (cutDown && Tsp < 1150) { Tsp -= 300 * h; if (!(warned & 2)) { warned |= 2; X.note("Металл гал авалцах T-д (≈ 1150–1250 °C) хүрээгүй — зүсэх O₂ зөвхөн хөргөнө. Хөшүүргийг суллаж халаа", true); } } else if (cutDown) { cst = "cut"; X.step(5); X.note("Шаталт эхэллээ — тогтмол хурдаар зүс"); } return; }
    if (cst === "cut") {
      if (!cutDown) { cst = "pre"; rst++; Tsp = 1300; X.note("Зүсэх O₂ хаагдлаа — дахин дарж үргэлжлүүл (тасалдал ирмэгт мөр үлдээнэ)"); return; }
      const v = Math.max(0.2, (+P.v || 4) * (1 + nv)); vNow = v; cmod(v); Tsp = 1350;
      if (v > CM.vmax) { lostT += h; if (lostT > 0.3) { cst = "pre"; rst++; Tsp = 850; lostT = 0; X.note(`Зүсэлт тасарлаа: v ≈ ${nf(v, 1)} > v_max ≈ ${nf(CM.vmax, 1)} мм/с — хөшүүргийг суллаж дахин халаа`, true); return; } } else lostT = Math.max(0, lostT - h);
      x += v * h; if (x - lastSmp >= 2) { lastSmp = x; sampleC(); } if (x >= LC) { x = LC; finishC(); }
    }
  }
  const I = {
    title: "Хийн гагнуур ба хүчилтөрөгчийн зүсэлт: угсралт, дөл тохируулга, гагнах, зүсэх",
    goal: "Хүчилтөрөгч–ацетилений тоноглолыг <b>зөв дарааллаар</b> угсарч (гинж → тоос үлээх → редуктор → буцах цохилтын хаалт → хоолой → даралт → савантай усны шалгалт → үлээх), <b>асааж</b>, O₂/C₂H₂ харьцаагаар <b>нүүрстөрөгчжүүлэх, нейтрал, исэлдүүлэх</b> дөлийг таньж тохируулна. Хошууны дугаар (V = k·s), налуу, конусын зай, <b>зүүн/баруун аргаар</b> хавтан гагнаж, эсвэл <b>гал авалцах температурт халааж</b> хүчилтөрөгчөөр зүсэж хурд–керф–хоцрогдол–ISO 9013 ангийг үнэлнэ. Эцэст нь <b>C₂H₂ → O₂</b> дарааллаар унтрааж, баллоныг хаана. Буруу алхам, аюултай үйлдэл бүр бүртгэгдэнэ.",
    kit: ["O₂ баллон 40 л/150 бар, C₂H₂ баллон 40 л (уусгасан), гинж", "Редуктор O₂ (0–10 бар), C₂H₂ (0–1.5 бар), буцах цохилтын хаалт (EN ISO 5175-1)", "Хоолой: O₂ цэнхэр, C₂H₂ улаан (EN ISO 3821)", "Инжекторт гагнах горелк, хошуу №1–7; зүсэх горелк", "Хавтан S235 1–6 мм (гагнуур), 5–50 мм (зүсэлт); нэмэлт утас Св-08 Ø1.6–4", "Савантай ус, очлуур, түлхүүр; хийн гагнуурын нүдний шил (EN 169: 4–6), бээлий"],
    theory: "<p><b>Дөлийн харьцаа</b> r = Q<sub>O₂</sub>/Q<sub>C₂H₂</sub>: r < 0.95 — <b>нүүрстөрөгчжүүлэх</b> (дотор конусын ард цагаан «өд»), r = 1.05–1.25 — <b>нейтрал</b> (тод конус, T<sub>max</sub> ≈ 3150 °C конусын оройгоос 2–4 мм-т), r > 1.25 — <b>исэлдүүлэх</b> (богино хурц конус, исгэрэх). Анхдагч шаталт: C₂H₂ + O₂ → 2CO + H₂ (конус), хоёрдогч: агаарын O₂-оор бүрхүүлд.</p>" +
      "<p><b>Хошууны сонголт:</b> V = k·s (л/ц), зүүн аргад k = 100–130, баруун аргад 120–150; №1–7: 90, 175, 310, 550, 880, 1400, 2200 л/ц. <b>Гарах хурд</b> v = (Q<sub>C₂H₂</sub>+Q<sub>O₂</sub>)/A<sub>нүх</sub>: < 30 м/с — дөл хошуу руу орж <b>хага/буцах цохилт</b>, > 200 м/с — дөл тасарна. Налуу: s ≤ 1 — 10°, 1–3 — 20°, 3–5 — 30°, 5–7 — 40°, > 7 — 50°+. Утас: зүүн арга d = s/2 + 1, баруун d = s/2. Зүүн арга s ≤ 5 мм, баруун арга зузаан хавтанд (дулаан ашиглалт сайн).</p>" +
      "<p><b>Хүчилтөрөгчийн зүсэлт:</b> металлыг гал авалцах T (ган ≈ 1150–1250 °C) хүртэл халааж, цэвэр O₂-ийн цацрагаар шатаана (Fe + O₂ → FeO, Fe₃O₄ + дулаан). Нөхцөл: T<sub>гал</sub> < T<sub>хайлах</sub>, исэл шингэн — нүүрстөрөгч бага ган л зүсэгдэнэ. v<sub>max</sub> ≈ 28.3·t<sup>−0.45</sup> мм/с, керф ≈ 1.2 + 0.06·t мм, O₂ ≈ 2.5 + 0.08·t бар (сургалтын утга). Хурдан бол хоцрогдлын шугам n ихэсч зүсэлт тасарна, удаан бол керф өргөсөж дросс наалдана.</p>" +
      "<p><b>ISO 9013</b> (дулааны зүсэлтийн чанар): перпендикуляр байдал u — 1-р анги ≤ 0.05 + 0.003a, 2: 0.15 + 0.007a, 3: 0.4 + 0.01a, 4: 0.8 + 0.02a, 5: 1.2 + 0.035a мм; Rz5 — 1: 10 + 0.6a, 2: 40 + 0.8a, 3: 70 + 1.2a, 4: 110 + 1.8a мкм.</p>" +
      "<p><b>Аюулгүй дараалал:</b> C₂H₂ > 1.5 бар (≈ 1 бар илүүдэл) даралтад задарч дэлбэрнэ (EN ISO 14114); баллоноос цагт ≤ 1/7 агуулга (≈ 1000 л/ц) авна. Тос + O₂ — өөрөө гал авалцана. Асаах: C₂H₂-ээр → O₂ нэмэх; унтраах: C₂H₂ → O₂ (сургалтын журам). Баллоны өнгө: ГОСТ 949 (O₂ цэнхэр, C₂H₂ цагаан), EN 1089-3 (мөрний өнгө).</p>",
    safety: "Хүчилтөрөгчийн тоноглолд тос, өөх, тостой бээлий хүргэхгүй. Баллоныг босоо, гинжээр бэхэлж, халуун эх үүсвэрээс ≥ 5 м зайд байрлуулна; C₂H₂ баллоныг хэвтээ байрлалаас шууд хэрэглэхгүй. Алдагдлыг зөвхөн савантай усаар шалгана. Буцах цохилт (исгэрэх чимээ, хоолой халах) гарвал НЭН ДАРУЙ O₂, C₂H₂ вентилийг хааж, баллон хүртэл шалгана. Нүдний шил EN 169-ийн 4–6 зэрэг, хөвөн даавуун хувцас. Зүсэлтийн оч 10 м хүртэл ойно — шатамхай зүйлийг зайлуул, гал унтраагуур бэлэн.",
    steps: ["Баллоныг бэхэлж, вентилийг агшин нээж тоос үлээх", "Редуктор, буцах цохилтын хаалт, хоолой угсрах", "Баллон нээж ажлын даралт тохируулах (C₂H₂ ≤ 1.5 бар)", "Савантай усаар алдагдал шалгаж засах, хоолойг үлээх", "C₂H₂-ээр асааж, O₂ нэмж нейтрал дөл тохируулах", "Гагнах (зүүн/баруун арга) эсвэл халааж, хүчилтөрөгчөөр зүсэх", "C₂H₂ → O₂ дарааллаар унтрааж, баллоныг хааж, даралт гаргах"],
    params: [
      { k: "op", n: "Үйлдэл (дарааллаа өөрөө сонго)", opts: OPSEL.map((k) => [k, OPN[k]]), v: "chain" },
      { k: "task", n: "Ажил", opts: [["weld", "Хийн гагнуур (тулгаа)"], ["cut", "Хүчилтөрөгчийн зүсэлт"]], v: "weld" },
      { k: "sw", n: "Гагнах хавтан s", opts: [[1, "1 мм"], [2, "2 мм"], [3, "3 мм"], [4, "4 мм"], [6, "6 мм"]], v: 3 },
      { k: "sc", n: "Зүсэх хавтан t", opts: [[5, "5 мм"], [10, "10 мм"], [20, "20 мм"], [30, "30 мм"], [50, "50 мм"]], v: 10 },
      { k: "tip", n: "Хошууны дугаар", opts: OTIP.map((q, i) => [i + 1, `№${i + 1} — ${q[0]} л/ц (${q[2]} мм)`]), v: 3 },
      { k: "vc", n: "C₂H₂ вентил (горелк)", u: "%", min: 0, max: 100, step: 1, v: 70 },
      { k: "vo", n: "O₂ вентил (горелк)", u: "%", min: 0, max: 100, step: 1, v: 10 },
      { k: "pO", n: "O₂ ажлын даралт", u: "бар", min: 0.5, max: 10, step: 0.1, v: 3 },
      { k: "pC", n: "C₂H₂ ажлын даралт", u: "бар", min: 0.1, max: 2, step: 0.05, v: 0.5 },
      { k: "meth", n: "Гагнах арга", opts: [["left", "Зүүн (дөл урагшаа)"], ["right", "Баруун (дөл оёдол руу)"]], v: "left" },
      { k: "ang", n: "Горелкийн налуу (хавтангаас)", u: "°", min: 5, max: 80, step: 1, v: 20 },
      { k: "dist", n: "Конусын орой — ванн зай", u: "мм", min: 0.5, max: 12, step: 0.5, v: 3 },
      { k: "v", n: "Явах хурд v", u: "мм/с", min: 0.3, max: 12, step: 0.1, v: 1.8 },
      { k: "rod", n: "Нэмэлт утас", opts: [[1.6, "Ø1.6 мм"], [2, "Ø2 мм"], [3, "Ø3 мм"], [4, "Ø4 мм"]], v: 2 },
      { k: "skill", n: "Гарын тогтвортой байдал", opts: [["nov", "Анхан шат"], ["mid", "Дунд"], ["pro", "Туршлагатай"]], v: "mid" },
      { k: "follow", n: "Камер горелкийг дагах", bool: true, v: true },
    ],
    actions: [{ k: "do", n: "Гүйцэтгэх", pri: true, icon: "check" }, { k: "go", n: "Гагнаж эхлэх", icon: "play" }, { k: "cut", n: "Зүсэх O₂ хөшүүрэг (дарж барих)", icon: "zap", hold: true }, { k: "neut", n: "Нейтрал дөл болгох", icon: "zap" }, { k: "new", n: "Шинэ хавтан", icon: "shuffle" }],
    chart: { x: "Байрлал x, мм", y: "мм", type: "line", series: [{ n: "Оёдлын өргөн W / керф", c: "#2563eb" }, { n: "Нэвтрэлт p / хоцрогдол n", c: "#e11d48" }], xr: [0, 250], yr: [0, 12] },
    cols: ["Ажил", "s, мм", "Хошуу · Q_C₂H₂", "Дөл (r)", "v, мм/с (опт.)", "Хэмжилт 1", "Хэмжилт 2", "Хэмжилт 3", "Согог", "Оноо"],
    view: { pos: [1.6, 5.0, 7.2], target: [-0.6, 1.6, -1.6] },
    reset() { seed = mkSeed(); R = rng(seed); RV = rng(seed ^ 0x6a09e667); leakAt = Math.floor(R() * 4); dn = 0; lit = false; leakFixed = false; errs = haz = 0; gasC = gasO = 0; log = [];
      rgO.g.visible = rgC.g.visible = rgO.fa.visible = rgC.fa.visible = false; hO.mesh.visible = hC.mesh.visible = false; bub.visible = false; chn.position.set(-1.25, -8.95, -3.3); chn.rotation.z = 0; resetWork(); X.result(null); drawBoard(); },
    onParam(k) {
      flame();
      if (k === "op") X.note(`«${OPN[P.op]}» — «Гүйцэтгэх» дарна`);
      if (k === "task" || k === "sc") X.setParam("v", isCut() ? +cmod(1).vopt.toFixed(1) : 1.8);
      if (k === "task" || k === "sw" || k === "sc") { resetWork(); if (k === "task") X.note(isCut() ? "Зүсэлт: халааж (≈ 1250 °C) → зүсэх O₂ хөшүүргийг дарж барина" : "Гагнуур: ванн бүрэлдэхэд горелк автоматаар урагшилна"); }
      if (k === "tip" && FL.Qc > 1000 && !(warned & 1)) { warned |= 1; X.note("C₂H₂-ийг нэг баллоноос цагт ≈ 1000 л-ээс их авбал ацетон гарна — баллонуудыг нийлүүлж хэрэглэ", true); }
      if (k === "pC" && has("setp") && +P.pC > 1.5) hazard(`C₂H₂ ${nf(+P.pC, 2)} бар > 1.5 бар — задралын аюул!`, rgC.g);
      if (k === "vc" && lit && +P.vc < 3) { lit = false; wst = "idle"; if (cst === "cut") cst = "pre"; X.note("C₂H₂ хаагдаж дөл унтарлаа"); acts(); }
      if (k === "vo" || k === "vc" || k === "tip" || k === "pO") { flame(); if (lit && FL.type === "neut") X.step(4); }
      drawBoard();
    },
    onAction(k, down) {
      if (k === "do") exec(P.op);
      else if (k === "neut") { if (!lit) { X.note("Эхлээд асаа", true); return; } const vo = clamp(Math.round(+P.vc * 1.15 / 1.15 / Math.sqrt(clamp(+P.pO, 0.5, 10) / 3)), 0, 100); X.setParam("vo", vo); flame(); X.note(`O₂ вентил ${vo} % → r ≈ ${nf(FL.r, 2)} (${FLN[FL.type]})`); X.step(4); }
      else if (k === "go") {
        if (!lit) { X.note("Дөл асаагүй — журмын дагуу угсарч асаа", true); return; }
        if (isCut()) { if (cst === "idle" || cst === "done") { if (cst === "done") resetWork(); cst = "pre"; X.note("Хавтангийн ирмэгийг халааж байна — T ≥ 1150 °C болоход зүсэх O₂-ийг дарж барь"); } else { cst = "idle"; } }
        else { if (fin) { X.note("Оёдол дууссан — «Шинэ хавтан»"); return; } if (wst === "idle") { wst = x > 0 ? "run" : "heat"; if (FL.type !== "neut") X.note(`Дөл ${FLN[FL.type]} — гагнахад нейтрал дөл хэрэгтэй`, true); } else wst = "idle"; }
        ax = (isCut() ? XC : XW) + x * MM; ay = YT + (isCut() ? sC() : sW()) * MM; follow(2.6); acts();
      } else if (k === "cut") {
        cutDown = !!down; if (down && !isCut()) { X.note("Зүсэх O₂ — зөвхөн зүсэлтийн ажилд", true); cutDown = false; return; }
        if (down && !lit) { X.note("Дөлгүйгээр зүсэх O₂ нээвэл зөвхөн хий үрэгдэнэ", true); cutDown = false; return; }
        if (down && cst === "idle") { cst = "pre"; }
      } else if (k === "new") { resetWork(); X.result(null); X.note("Шинэ хавтан тавилаа"); }
      drawBoard();
    },
    tick(dt, t) {
      const sk = SKO[P.skill] || SKO.mid, h = 0.01; acc += dt; let ns = 0;
      while (acc >= h && ns < 6) { acc -= h; ns++; nd = ou(nd, R, 0.6, sk.d, h); na = ou(na, R, 0.8, sk.a, h); nv = ou(nv, R, 0.9, sk.v, h); if (isCut()) stepC(h); else stepW(h); }
      if (ns >= 6) acc = 0;
      flame(); const f = FL, cut = isCut(), th = (cut ? sC() : sW()) * MM, wk = cut ? cst !== "idle" : wst !== "idle";
      if (lit) { if (f.vex < 30 && f.r >= 0.3) pop(`Хага цохилт: гарах хурд ${nf(f.vex, 0)} м/с < 30 м/с — дөл хошуу руу орлоо. Хийн урсгалыг нэмж дахин асаа`); else if (f.vex > 200) { lit = false; wst = "idle"; if (cst === "cut") cst = "pre"; X.note(`Дөл хошуунаас тасарлаа: ${nf(f.vex, 0)} м/с > 200 м/с — вентилүүдийг багасгаж дахин асаа`, true); acts(); }
        gasC += f.Qc * dt / 3600; gasO += (f.Qo + (cutDown && cst === "cut" ? 2500 + 60 * sC() : 0)) * dt / 3600; }
      // горелкийн байрлал
      ax = (cut ? XC : XW) + x * MM; ay = YT + th; az = 0;
      const dd = (lit && wk ? (cut ? 3 + 0.5 * (f.Lc || 0) : dist + (f.Lc || 0)) : 40) * MM, a = cut ? 88 * D2R : (lit && wk ? ang : +P.ang || 20) * D2R, sg = P.meth === "right" && !cut ? 1 : -1;
      _b.set(sg * Math.cos(a), Math.sin(a), cut ? 0.05 : 0.12).normalize(); tg.position.set(ax + _b.x * dd, ay + _b.y * dd, az + _b.z * dd); tg.quaternion.setFromUnitVectors(UP, _b);
      tEnd.getWorldPosition(_p);
      if (hO.mesh.visible) { rgO.out.getWorldPosition(_a); hO.set(_a.x, _a.y, _a.z, _p.x, _p.y, _p.z + 0.03, 0.9, 0.6); rgC.out.getWorldPosition(_a); hC.set(_a.x, _a.y, _a.z, _p.x, _p.y, _p.z - 0.03, 0.95, 0.5); }
      kO.rotation.x = +P.vo * 0.05; kC.rotation.x = +P.vc * 0.05; lev.rotation.x = -Math.PI / 2 + (cutDown ? 0.25 : 0);
      // дөл
      fG.visible = lit; if (lit) {
        tg.getWorldPosition(_a); fG.position.copy(_a); _a.copy(_b).negate(); fG.quaternion.setFromUnitVectors(UP, _a); const rb = f.dB / 2 * MM;
        inC.scale.set(rb * 1.25, Math.max(0.3, f.Lc) * MM, rb * 1.25); inC.visible = f.type !== "soot";
        feC.visible = f.Lf > 0 && f.type !== "soot"; if (feC.visible) feC.scale.set(rb * 2.2, f.Lf * MM, rb * 2.2);
        const sootQ = f.type === "soot", le = (sootQ ? 6 * Math.max(4, f.Lc) * 2.2 : f.Le) * MM; enC.scale.set(le * (sootQ ? 0.2 : 0.16), le, le * (sootQ ? 0.2 : 0.16));
        enM.uniforms.uCore.value.copy(sootQ ? cEnS[0] : cEnN[0]); enM.uniforms.uEdge.value.copy(sootQ ? cEnS[1] : cEnN[1]); enM.uniforms.uInt.value = sootQ ? 0.8 : 0.55 + 0.25 * clamp(f.Qc / f.Qn, 0, 1.5);
        inM.uniforms.uInt.value = f.type === "oxid" ? 1.3 : 1.0; inM.uniforms.uEdge.value.setRGB(f.type === "oxid" ? 0.55 : 0.43, f.type === "oxid" ? 0.35 : 0.55, 1);
        inM.uniforms.uTime.value = feM.uniforms.uTime.value = enM.uniforms.uTime.value = jtM.uniforms.uTime.value = t;
        jet.visible = cut && cutDown && cst === "cut"; if (jet.visible) { const kr = CM.kerf / 2 * MM; jet.scale.set(kr, dd + th + 0.15, kr); }
        if (sootQ && RV() < dt * 30) SM.emit(fG.position.x - _b.x * le, fG.position.y - _b.y * le + 0.05, fG.position.z - _b.z * le, (RV() - 0.5) * 0.3, 1.2 + RV(), (RV() - 0.5) * 0.3, 2.5, 0.2 + RV() * 0.15);
      }
      light.position.set(ax, ay + 0.15, az + 0.1); light.intensity = lit ? 0.6 + clamp(f.Qc / 400, 0, 3) * (f.type === "soot" ? 1.4 : 1) : Math.max(0, light.intensity - dt * 20);
      // ванн / халсан цэг
      const hot = cut ? clamp((Tsp - 500) / 900, 0, 1.2) : wst !== "idle" && lit ? (wst === "heat" ? wph : 1) : 0;
      pool.visible = hot > 0.03; if (pool.visible) { const w = cut ? 3 + 0.2 * sC() : (WM.W || 5) * clamp(hot, 0.3, 1); pool.position.set(ax, ay + 0.02 * MM, az); pool.scale.set(w * 0.6 * MM, 0.3 * MM, w * 0.5 * MM); poolM.uniforms.uTime.value = t; poolM.uniforms.uHeat.value = 0.25 + 0.85 * Math.min(1, hot); }
      // нэмэлт утас (гагнуур)
      if (!cut) { const sv = wst === "run" ? 0.5 + 0.5 * Math.sin(t * 7) : 0, W2 = Math.max(3, WM.W || 5), fwd = P.meth === "right" ? -1 : 1;
        _p.set(ax + fwd * lerp(W2 * 0.55 + 2, W2 * 0.2, sv) * MM, ay + lerp(2.5, 0.3, sv) * MM, az - lerp(2, 0.5, sv) * MM); seg(rod, _p.x, _p.y, _p.z, _p.x + RD.x * fwd * 2.6, _p.y + RD.y * 2.6, _p.z + RD.z * 2.6); rod.scale.x = rod.scale.z = (+P.rod || 2) / 2 * MM; }
      // зүсэлтийн оч (хавтангийн доор, хурдаар хойш налсан), керф, унах хэсэг
      if (cut && cst === "cut" && cutDown) { const nE = Math.min(LOW ? 10 : 24, Math.floor(dt * (LOW ? 350 : 800) + RV())), lag = clamp(CM.sr, 0.3, 1.6);
        for (let i = 0; i < nE; i++) { const sp = 8 + RV() * 14; SP.emit(ax - CM.n * MM, YT - 0.01, (RV() - 0.5) * 0.02, -lag * sp * 0.45 + (RV() - 0.5) * 3, -sp, (RV() - 0.5) * 4, 0.5 + RV() * 0.6, 0.022 + RV() * 0.02); }
        if (RV() < dt * 20) SP.emit(ax, ay + 0.01, az, (RV() - 0.5) * 6, 4 + RV() * 5, (RV() - 0.5) * 6, 0.3, 0.02); }
      if (cut && (cst === "cut" || x > 0)) { kerf.visible = true; kerf.position.set(XC + x * MM / 2, YT + th * 0.02, 0); kerf.scale.set(Math.max(1e-4, x * MM), th * 1.0 + 0.003, Math.max(1e-4, (CM.kerf || 2) * MM)); }
      if (drop > 0 && drop < 1) { drop = Math.min(1, drop + dt * 1.6); cPiece.rotation.x = 0.16 * drop; cPiece.position.y = YT - 0.05 * drop; }
      SP.step(dt, floorF, 98, 0.3, 0.25);
      SM.step(dt, -5, -0.5, 0.4, 0, null); if (g2(dt)) { SP.px(X); SM.px(X); }
      BD.cool(dt, 2.6);
      // алдагдлын бөмбөлөг
      if (bub.visible) { const j = leakAt === 0 ? rgO.jin : leakAt === 1 ? rgC.jin : leakAt === 2 ? tEnd : rgC.out; j.getWorldPosition(_a); bub.position.copy(_a);
        for (let i = 0; i < bub.children.length; i++) { const b = bub.children[i], ph = (t * 0.7 + i / 7) % 1, r = (0.015 + 0.03 * ph) * (1 + 0.3 * Math.sin(i * 7.1)); b.scale.setScalar(r); b.position.set(Math.cos(i * 2.4) * 0.05, ph * 0.06, Math.sin(i * 2.4) * 0.05 + 0.04); } }
      if (g4(dt)) { setS(rgO.scr, [has("open") ? `${nf(150 - gasO / 40, 0)} бар` : "0 бар", has("setp") ? `→ ${nf(+P.pO, 1)} бар` : "→ 0"]); setS(rgC.scr, [has("open") ? `${nf(15 - gasC / 400, 1)} бар` : "0 бар", has("setp") ? `→ ${nf(+P.pC, 2)} бар` : "→ 0"]); }
      if (g8(dt)) drawBoard();
      if (wk && lit && g3(dt)) follow();
      setL(lblS, lit ? (cut ? (cst === "cut" ? `Зүсэж байна · ${nf(vNow, 1)} мм/с` : cst === "pre" ? `Халааж байна · ${nf(Tsp, 0)} °C` : `Дөл: ${FLN[f.type]}`) : wst === "heat" ? `Ванн бүрэлдэж байна ${nf(wph * 100, 0)} %` : wst === "run" ? `зай ${nf(dist, 1)} мм · ${nf(ang, 0)}° · ${nf(vNow, 1)} мм/с` : `Дөл: ${FLN[f.type]} · r ${nf(f.r, 2)}`) : "");
    },
    read() {
      const f = flame(), cut = isCut(); if (cut) cmod(+P.v || 4); else wmod(+P.v || 2, +P.dist || 3, +P.ang || 20);
      const nDone = OPORD.filter(has).length;
      return [["Журам", `${nDone}/${OPORD.length} алхам · алдаа ${errs} · аюул ${haz}`], ["Дөл", lit ? `${FLN[f.type]}` : "унтраастай"], ["r = Q_O₂/Q_C₂H₂", nf(f.r, 2)], ["Q_C₂H₂ / Q_O₂", `${nf(f.Qc, 0)} / ${nf(f.Qo, 0)}`, "л/ц"], ["Гарах хурд", nf(f.vex, 0), "м/с"],
        ["Дотор конус / өд", `${nf(f.Lc, 1)} / ${nf(f.Lf, 1)}`, "мм"], ["Дөлийн max T", nf(f.T, 0), "°C"],
        cut ? ["v_max / v_опт", `${nf(CM.vmax, 1)} / ${nf(CM.vopt, 1)}`, "мм/с"] : ["v_опт (H)", `${nf(WM.vopt, 2)} (${nf(WM.H, 2)})`, "мм/с"],
        cut ? ["Цэгийн T", nf(Tsp, 0), "°C"] : ["Оёдлын өргөн W / p", `${nf(WM.W, 1)} / ${nf(WM.p, 1)}`, "мм"],
        cut ? ["Керф / хоцрогдол n", `${nf(CM.kerf, 1)} / ${nf(CM.n, 1)}`, "мм"] : ["Зөвлөх хошуу (V = k·s)", `№${tipRec(sW())}`],
        cut ? ["O₂ даралт (зөвлөмж)", `${nf(+P.pO, 1)} (${nf(2.5 + 0.08 * sC(), 1)})`, "бар"] : ["Зөвлөх налуу / утас", `${angRec(sW())}° / Ø${nf(rodRec(sW()), 1)}`],
        cut ? ["Халаах хугацаа", nf(CM.tph, 0), "с"] : ["Ванн бүрэлдэх", nf((1.5 + 0.9 * sW()) / Math.max(0.15, WM.H), 1), "с"],
        ["Хийн зарцуулалт C₂H₂ / O₂", `${nf(gasC, 1)} / ${nf(gasO, 1)}`, "л"], ["Байрлал x", nf(x, 0), "мм"]];
    },
    busy: () => wst !== "idle" || cst === "cut" || cst === "pre",
    snap() { const s = []; for (let i = 0; i < np * SW; i++) s.push(+SB[i].toFixed(3)); return { seed, dn, lit, leakAt, leakFixed, errs, haz, gasC, gasO, log: log.slice(-30), x, np, s, pf, pfc: Array.from(pfc), sA, sB, sV, sR, rst, pops, fin, wst: wst === "idle" ? "idle" : "run", cst: cst === "cut" ? "pre" : cst, Tsp }; },
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; R = rng(seed); RV = rng(seed ^ 0x6a09e667);
      dn = s.dn | 0; lit = !!s.lit; leakAt = clamp(s.leakAt | 0, 0, 3); leakFixed = !!s.leakFixed; errs = s.errs | 0; haz = s.haz | 0; gasC = +s.gasC || 0; gasO = +s.gasO || 0; log = Array.isArray(s.log) ? s.log.slice(-30).map((v) => String(v).slice(0, 200)) : [];
      rgO.g.visible = rgC.g.visible = has("reg"); rgO.fa.visible = rgC.fa.visible = has("fa"); hO.mesh.visible = hC.mesh.visible = has("hose"); bub.visible = has("leak") && !leakFixed;
      if (has("chain")) { chn.position.set(-1.25, 0.9, -3.42); chn.rotation.z = 0; }
      BD.clear(); X.plotClear(); layout(); np = Math.min(SPP, s.np | 0); const ss = s.s || []; for (let i = 0; i < np * SW; i++) SB[i] = +ss[i] || 0;
      if (!isCut()) for (let i = 0; i < np; i++) rippleW(i * SW, 0);
      x = clamp(+s.x || 0, 0, LC); pf = s.pf | 0; (s.pfc || []).forEach((v, i) => { if (i < 8) pfc[i] = v | 0; }); sA = +s.sA || 0; sB = +s.sB || 0; sV = +s.sV || 0; sR = +s.sR || 0; rst = s.rst | 0; pops = s.pops | 0; fin = !!s.fin; lastSmp = lastRip = x;
      wst = s.wst === "run" && lit && !fin ? "run" : "idle"; cst = ["idle", "pre", "done"].includes(s.cst) ? s.cst : "idle"; Tsp = +s.Tsp || 20; if (cst === "done") { drop = 1; cPiece.rotation.x = 0.16; cPiece.position.y = YT - 0.05; }
      acts(); drawBoard();
    },
    dispose() { BD.dispose(); coneG.dispose(); envG.dispose(); jetG.dispose(); poolG.dispose(); },
  };
  return I;
};

/* ======================= plasma — CNC плазм зүсэлт ба keyhole гагнуур ======================= */
// k — хурдны коэфф. (v_max-д), q — ирмэгийн чанарын коэфф. (налуу, Rz5; бага нь сайн), u — нумын хүчдэлийн нэмэгдэл (В) — сургалтын утга
const PGAS = {
  air: { n: "Агаар / агаар", u: 0, k: { ms: 1, ss: 0.85, al: 1 }, q: { ms: 1, ss: 1.3, al: 1.25 } },
  o2: { n: "O₂ / агаар (хар ганд)", u: 0, k: { ms: 1.15, ss: 0.7, al: 0.7 }, q: { ms: 0.75, ss: 1.6, al: 1.6 } },
  n2: { n: "N₂ / N₂", u: 10, k: { ms: 0.85, ss: 0.9, al: 0.9 }, q: { ms: 1.2, ss: 1.0, al: 1.1 } },
  h35: { n: "Ar-H₂ 35 % / N₂ (H35)", u: 22, k: { ms: 0.8, ss: 1.0, al: 1.05 }, q: { ms: 1.2, ss: 0.75, al: 0.75 } },
  f5: { n: "N₂-H₂ 5 % / N₂ (F5)", u: 12, k: { ms: 0.75, ss: 0.95, al: 0.9 }, q: { ms: 1.2, ss: 0.7, al: 0.9 } },
  ar: { n: "Ar / Ar (keyhole гагнуур)", u: -12, k: { ms: 0.55, ss: 0.55, al: 0.55 }, q: { ms: 1.4, ss: 1.4, al: 1.4 } },
};
const PMAT = { ms: { n: "S235 хар ган", c: "#6b7280", k: 1, dl: 0.62, dh: 1.0 }, ss: { n: "AISI 304", c: "#aeb6bf", k: 0.85, dl: 0.7, dh: 0.95 }, al: { n: "AlMg4.5Mn (5083)", c: "#c8ced4", k: 1.2, dl: 0.68, dh: 0.95 } };

M.plasma = (X) => {
  const P = X.p, LOW = isLow(), TOPY = 0.42, NP = 900, SW = 8, SPP = 400, NRIP = LOW ? 500 : 800;
  const PXA = new Float32Array(NP), PZA = new Float32Array(NP), PRC = new Uint8Array(NP), SB = new Float32Array(SPP * SW), PM = {};
  const tP = () => +P.t || 6, key = () => P.mode === "key", GS = () => PGAS[P.gas] || PGAS.air, MT = () => PMAT[P.mat] || PMAT.ms;
  const hOpt = () => 1.6 + 0.015 * (+P.I || 65), pdReq = () => 0.1 + 0.035 * tP(), pCap = () => 12 * Math.pow((+P.I || 65) / 65, 1.1);
  let ph1 = 0, ph2 = 0;
  const warp = (x, z) => { if (key()) return 0; const A = +P.warp || 0; if (!A || Math.abs(x) > 150 || Math.abs(z) > 100) return 0; return A * Math.sin(Math.PI * (x + 150) / 300) * Math.sin(Math.PI * (z + 100) / 200) * (0.75 + 0.25 * Math.cos(TAU * x / 120 + ph1) * Math.cos(TAU * z / 90 + ph2)); };
  // ---- зүсэлтийн загвар: v_max = 182·I^1.3/t^1.49·k_мат·k_хий (мм/мин), керф, налуу → u, Rz5, дросс, HAZ ----
  function cm(v, h, wear) {
    const t = tP(), I = +P.I || 65, g = GS(), m = MT(), mk = P.mat in PMAT ? P.mat : "ms";
    const vmax = 182 * Math.pow(I, 1.3) / Math.pow(t, 1.49) * m.k * g.k[mk], vopt = 0.8 * vmax, sr = v / Math.max(1, vopt);
    PM.vmax = vmax; PM.vopt = vopt; PM.sr = sr;
    PM.kerf = 0.2 * Math.pow(I, 0.55) * (1 + 0.04 * (h - 3)) * Math.pow(1 / Math.max(0.3, sr), 0.15) * (1 + wear / 200);
    PM.bev = Math.min(15, (0.8 + 0.9 * (h - hOpt()) + 3.5 * Math.max(0, sr - 1) + 2.0 * Math.max(0, 0.7 - sr)) * g.q[mk] * 0.9 + wear / 40);
    PM.u = 0.02 * t + t * Math.tan(Math.min(30, Math.abs(PM.bev)) * D2R) * 0.5;
    PM.rz = (12 + 1.6 * t) * (1 + 1.8 * Math.max(0, sr - 1) + 1.0 * Math.max(0, 0.7 - sr)) * g.q[mk];
    PM.dross = Math.max(0, (m.dl - sr) / 0.3, (sr - m.dh) / 0.15); PM.dk = sr < m.dl ? 1 : sr > m.dh ? 2 : 0;
    PM.haz = 0.15 + 0.3 * Math.sqrt(I / 100) / Math.sqrt(Math.max(0.3, v / 1000)); PM.U = 95 + 3.5 * h + g.u + 0.03 * I;
    PM.lag = Math.atan(clamp(0.25 * sr * sr, 0, 2.5)) * R2D; PM.thru = sr <= 1.2;
    // keyhole: I_k = 55·t^0.78, K = I/I_k·(300/v)^0.4 — тогтвортой цонх 0.9…1.3
    PM.Ik = 55 * Math.pow(t, 0.78); PM.K = I / PM.Ik * Math.pow(300 / Math.max(20, v), 0.4);
    PM.W = (2 + 0.6 * t) * Math.sqrt(Math.max(0.2, PM.K)); PM.Wr = PM.K > 0.85 ? Math.min(1 + 0.3 * t, (1 + 0.3 * t) * (PM.K - 0.85) / 0.45) : 0;
    return PM;
  }
  const vmaxNow = () => cm(+P.v || 2000, +P.h || 2.5, wear).vmax;

  /* ---- 3D: CNC ширээ, гүүр, горелк, хуудас ---- */
  const frM = own(X, "#334155", { m: 0.5, r: 0.5 });
  [[0, -1.4], [0, 1.4]].forEach(([x, z]) => X.add(X.box(3.9, 0.36, 0.12, frM), x, 0, z)); [[-1.9, 0], [1.9, 0]].forEach(([x, z]) => X.add(X.box(0.12, 0.36, 2.9, frM), x, 0, z));
  const wat = X.box(3.7, 0.02, 2.7, own(X, "#1e3a5f", { r: 0.15, m: 0.2 })); X.add(wat, 0, 0.12, 0); X.tag(wat, "Усан ванн — оч, утаа, дулааныг шингээнэ (утааг 90 %-иар бууруулна)");
  const slG = new T.BoxGeometry(0.025, 0.3, 2.6); slG.translate(0, 0.27, 0); const slat = new T.InstancedMesh(slG, own(X, "#57534e", { m: 0.6, r: 0.6 }), 15); X.g.add(slat);
  for (let i = 0; i < 15; i++) { _m4.makeTranslation(-1.75 + i * 0.25, 0, 0); slat.setMatrixAt(i, _m4); } X.tag(slat, "Тулгуур ламель (элэгдэх, сольдог)");
  [-1.4, 1.4].forEach((z) => X.add(X.box(4.2, 0.12, 0.14, "#94a3b8", { m: 0.7, r: 0.3 }), 0, 0.36, z));
  const gan = new T.Group(); X.add(gan); const beam = X.box(0.22, 0.22, 3.2, "#f59e0b", { m: 0.4, r: 0.45 }); beam.position.y = 1.55; gan.add(beam);
  [-1.45, 1.45].forEach((z) => { const leg = X.box(0.2, 1.2, 0.16, "#d97706", { m: 0.4 }); leg.position.set(0, 0.45, z); gan.add(leg); });
  X.tag(beam, "CNC гүүр (X тэнхлэг) ба тэрэг (Y тэнхлэг), өндрийн удирдлагатай өргөгч (Z, THC)");
  const car = new T.Group(); gan.add(car); const cbx = X.box(0.3, 0.34, 0.3, "#475569", { m: 0.5 }); cbx.position.y = 1.4; car.add(cbx);
  const tor = new T.Group(); car.add(tor);
  const tBody = X.cyl(0.07, 0.07, 0.9, "#1f2937", { r: 0.45 }); tBody.position.y = 0.18; tor.add(tBody);
  const shield = X.cyl(0.06, 0.04, 0.16, "#b87333", { m: 0.85, r: 0.3 }); shield.position.y = 0.02; tor.add(shield);
  X.tag(shield, "Плазм горелк: электрод (гафни), хошуу (нарийн нүх), эргүүлэгч, хамгаалах малгай — элэгддэг хэсэг");
  const colG = new T.CylinderGeometry(0.75, 1, 1, 14, 6, true); colG.translate(0, 0.5, 0);
  const colM = glowMat(X, { core: "#ffffff", edge: "#a78bfa", sharp: 1.1, jet: 16, flick: 0.25 }), col = new T.Mesh(colG, colM); col.renderOrder = 8; col.visible = false; col.raycast = () => {}; X.g.add(col);
  const hTex = haloTex(), hal = halo(X, hTex, "#e9d5ff"); hal.visible = false;
  const light = new T.PointLight(X.col("#e9e3ff"), 0, 7, 2); X.g.add(light);
  const SP = particles(X, LOW ? 900 : 2400, { hot: "#fff1c2", cold: "#ff5a1f" }), SM = particles(X, LOW ? 60 : 120, { smoke: true, hot: "#e7e5e4", cold: "#a8a29e", op: 0.3 });
  // хуудас (seed-тэй муруйлттай), хажуу, керфийн тууз
  const shM = own(X, MT().c, { m: 0.65, r: 0.42 }); shM.userData.shared = true;
  const shG = new T.PlaneGeometry(3, 2, 48, 32); shG.rotateX(-Math.PI / 2); const shP = shG.attributes.position, shY0 = new Float32Array(shP.count);
  const sheet = new T.Mesh(shG, shM); sheet.receiveShadow = true; X.add(sheet, 0, TOPY, 0); X.tag(sheet, "Зүсэх хуудас 300×200 мм — муруйлттай байж болно (THC нөхнө)");
  const sides = [[0, -1, 3, 0.02], [0, 1, 3, 0.02], [-1.5, 0, 0.02, 2], [1.5, 0, 0.02, 2]].map(([x, z, w, d]) => { const b = X.box(w, 1, d, shM); X.add(b, x, TOPY, z); return b; });
  const kp = [1, -1].map((s) => { const b = X.box(3, 1, 0.75, shM); X.add(b, 0, TOPY, s * 0.375); X.tag(b, "Keyhole гагнуурын хавтан (I ирмэг, завсаргүй)"); return b; });
  const BD = beads(X, NRIP, { c: "#c3c9cf", m: 0.7, r: 0.3 });
  const rbG = new T.BufferGeometry(), rbPos = new Float32Array(NP * 2 * 3), rbA = new T.BufferAttribute(rbPos, 3); rbA.setUsage(T.DynamicDrawUsage); rbG.setAttribute("position", rbA);
  const rbIdx = new Uint16Array((NP - 1) * 6); rbG.setIndex(new T.BufferAttribute(rbIdx, 1)); rbG.setDrawRange(0, 0);
  const rbM = new T.MeshBasicMaterial({ color: X.col("#08090b"), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), rib = new T.Mesh(rbG, rbM); rib.frustumCulled = false; rib.raycast = () => {}; X.g.add(rib);
  const glowRbM = own(X, "#ff8a3d", { e: "#ff5a1f", ei: 2.2 }), ember = X.sphere(1, glowRbM, { seg: 12 }); ember.visible = false; X.g.add(ember);
  let part = null, hole = null; const bvM = own(X, "#3b4048", { m: 0.6, r: 0.55 }); bvM.userData.shared = true;
  const holeM = new T.MeshBasicMaterial({ color: X.col("#0a0c10"), side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); holeM.userData.shared = true;
  const brd = board(X, 2.5, 1.56, { px: 1024, y: 0.3 }); X.add(brd.g, -2.95, 0, -1.6, 0.4); X.tag(brd.g, "CNC дэлгэц: зам, нумын хүчдэл/өндөр, хурдны цонх, ирмэгийн огтлол");
  const cnc = X.device({ w: 1.3, h: 1.2, d: 1.5, color: "#0f172a", screen: { w: 0.9, h: 0.42, y: 0.78, px: 320, bg: "#06140c", fg: "#7dffb2" }, knobs: [[-0.3, 0.3], [0.3, 0.3]], label: "PLASMA 260" });
  X.add(cnc.g, 2.9, 0, -2.1, -0.6); X.tag(cnc.g, "Плазмын эх үүсвэр (CC, 30–260 А) ба CNC удирдлага");
  X.label("CNC дэлгэц", [-2.95, 2.15, -1.6]); X.label("Плазмын эх үүсвэр", [2.9, 1.5, -2.1]);
  const lblS = X.label("", [0.2, 2.2, 0.4], { cls: "big" }); lblS.show(false);

  /* ---- зам ---- */
  let pN = 0, ramp = false;
  function mkPath() {
    pN = 0; const add = (x, z, pr) => { if (pN < NP) { PXA[pN] = x; PZA[pN] = z; PRC[pN] = pr || 0; pN++; } };
    const ln = (x0, z0, x1, z1, pr) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0))); for (let i = pr ? 0 : 1; i <= n; i++) add(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, i === 0 ? pr : 0); };
    const ac = (cx, cz, r, a0, a1) => { const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * r)); for (let i = 1; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; add(cx + r * Math.cos(a), cz + r * Math.sin(a), false); } };
    if (key()) ln(-145, 0, 145, 0, 2);
    else if (ramp) ln(-160, -65, 160, -65, 2);
    else if (P.path === "circle") { ln(48, 0, 40, 0, 1); ac(0, 0, 40, 0, TAU + 0.05); }
    else if (P.path === "flange") { ln(8, 0, 20, 0, 1); ac(0, 0, 20, 0, TAU + 0.05); ln(-72, -30, -60, -30, 1); ln(-60, -30, -60, -40); ln(-60, -40, 60, -40); ln(60, -40, 60, 40); ln(60, 40, -60, 40); ln(-60, 40, -60, -32); }
    else ln(-160, 50, 160, 50, 2);
    let k = 0; for (let i = 0; i < pN - 1; i++) { if (PRC[i + 1]) continue; const a = i * 2, b = a + 2; rbIdx[k++] = a; rbIdx[k++] = b; rbIdx[k++] = a + 1; rbIdx[k++] = a + 1; rbIdx[k++] = b; rbIdx[k++] = b + 1; }
    for (; k < rbIdx.length; k++) rbIdx[k] = 0; rbG.index.needsUpdate = true; rbG.setDrawRange(0, 0); ribN = 0;
  }
  let ribN = 0;
  function ribTo(n, kerf) {
    const t = tP();
    for (let i = ribN; i < Math.min(n, pN); i++) { const j = Math.min(pN - 1, i + 1), j0 = Math.max(0, i - 1); let dx = PXA[j] - PXA[j0], dz = PZA[j] - PZA[j0]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const y = TOPY + (t + warp(PXA[i], PZA[i])) * MM + 0.0006, o = i * 6, hw = kerf / 2;
      rbPos[o] = (PXA[i] - dz * hw) * MM; rbPos[o + 1] = y; rbPos[o + 2] = (PZA[i] + dx * hw) * MM; rbPos[o + 3] = (PXA[i] + dz * hw) * MM; rbPos[o + 4] = y; rbPos[o + 5] = (PZA[i] - dx * hw) * MM; }
    if (n > ribN) { ribN = Math.min(n, pN); rbA.needsUpdate = true; let c = 0; for (let i = 0; i < ribN - 1; i++) if (!PRC[i + 1]) c++; rbG.setDrawRange(0, c * 6); }
  }
  function buildSheet() {
    const t = tP(), kh = key(); shM.color.copy(X.col(MT().c));
    for (let i = 0; i < shP.count; i++) { const x = shP.getX(i) * 100, z = shP.getZ(i) * 100, w = warp(x, z); shP.setY(i, (t + w) * MM); }
    shP.needsUpdate = true; shG.computeVertexNormals(); sheet.visible = rib.visible = !kh; sides.forEach((b) => { b.visible = !kh; b.scale.y = t * MM; }); kp.forEach((b) => { b.visible = kh; b.scale.y = t * MM; });
    BD.g.position.set(0, TOPY, 0); BD.clear();
  }
  function clearPart() { if (part) { part.geometry.dispose(); part.parent?.remove(part); part = null; } if (hole) { hole.geometry.dispose(); hole.parent?.remove(hole); hole = null; } }
  function mkPart() {
    clearPart(); if (key() || ramp) return; const t = tP(), S = new T.Shape(), k2 = (kerfAvg || 2) / 2;
    if (P.path === "circle") S.absarc(0, 0, 40 - k2, 0, TAU, false);
    else if (P.path === "flange") { S.moveTo(-60 + k2, -40 + k2); S.lineTo(60 - k2, -40 + k2); S.lineTo(60 - k2, 40 - k2); S.lineTo(-60 + k2, 40 - k2); S.closePath(); const hp = new T.Path(); hp.absarc(0, 0, 20 + k2, 0, TAU, true); S.holes.push(hp); }
    else { S.moveTo(-150, 50 + k2); S.lineTo(150, 50 + k2); S.lineTo(150, 100); S.lineTo(-150, 100); S.closePath(); }
    const g = new T.ExtrudeGeometry(S, { depth: t, bevelEnabled: false, curveSegments: 36 }); g.rotateX(Math.PI / 2); g.translate(0, t, 0); g.scale(MM, MM, MM);
    part = new T.Mesh(g, [shM, bvM]); part.castShadow = true; X.add(part, 0, TOPY, 0); X.tag(part, "Зүсэгдсэн эд анги — ирмэгийг «Ирмэг хэмжих»-ээр шалгана");
    const H = new T.Shape(); if (P.path === "circle") H.absarc(0, 0, 40 + k2, 0, TAU, false); else if (P.path === "flange") { H.moveTo(-60 - k2, -40 - k2); H.lineTo(60 + k2, -40 - k2); H.lineTo(60 + k2, 40 + k2); H.lineTo(-60 - k2, 40 + k2); H.closePath(); } else { H.moveTo(-150, 50 - k2); H.lineTo(150, 50 - k2); H.lineTo(150, 100); H.lineTo(-150, 100); H.closePath(); }
    let mw = 0; for (let i = 0; i < pN; i++) mw = Math.max(mw, warp(PXA[i], PZA[i]));
    const hg = new T.ShapeGeometry(H, 36); hg.rotateX(Math.PI / 2); hg.scale(MM, MM, MM); hole = new T.Mesh(hg, holeM); hole.raycast = () => {}; X.add(hole, 0, TOPY + (tP() + mw * 0.6) * MM + 0.001, 0); hole.visible = false;
  }

  /* ---- төлөв ---- */
  let st = "idle", sp = 0, tPr = 0, wear = 0, np = 0, lastSmp = -9, lastRip = -9, nh = 0, nv = 0, acc = 0, hAct = 2.5, vNow = 0, partT = 0, kerfAvg = 2, losses = 0, crashes = 0, badP = 0, pierces = 0, seed = mkSeed(), R = rng(seed), RV = rng(seed ^ 0x3c6ef372), meas = null, ax = 0, ay = TOPY, az = 0;
  let pf = 0, sK = 0, sB = 0, sU = 0, sRz = 0, sD = 0, sH = 0, mxU = 0, nthru = 0, sKey = 0;
  const g8 = gate(8), g5 = gate(5), g2 = gate(2), g3 = gate(3);
  const floorF = (px, pz) => Math.abs(px) < 1.85 && Math.abs(pz) < 1.35 ? 0.13 : 0;
  const follow = (d) => { if (P.follow) X.look([ax, ay, az], d); };
  function chartRun() { X.chartCfg({ x: "Замын урт s, мм", y: "мм / °", xr: [0, Math.max(50, Math.ceil(pN / 50) * 50)], yr: [0, 10], series: [{ n: "Горелкийн өндөр h", c: "#2563eb" }, { n: "Ирмэгийн налуу, °", c: "#e11d48" }, { n: key() ? "Keyhole индекс K×5" : "Керф, мм", c: "#16a34a" }] }); }
  function chartRamp() { const vo = cm(1000, +P.h, wear).vopt; X.chartCfg({ x: "Хурд v, мм/мин", y: "° · мкм/10 · индекс", xr: [Math.round(vo * 0.4), Math.round(vo * 1.45)], yr: [0, 12], series: [{ n: "Ирмэгийн налуу, °", c: "#e11d48" }, { n: "Rz5 / 10, мкм", c: "#7c3aed" }, { n: "Дросс индекс ×5", c: "#f59e0b" }] }); }
  function resetRun(keepPath) {
    st = "idle"; sp = 0; tPr = 0; np = 0; lastSmp = lastRip = -9; partT = 0; losses = crashes = badP = pierces = 0; pf = 0; sK = sB = sU = sRz = sD = sH = mxU = 0; nthru = 0; sKey = 0; meas = null;
    clearPart(); if (!keepPath) ramp = false; mkPath(); buildSheet(); SP.clear(); SM.clear(); X.plotClear(); ramp ? chartRamp() : chartRun(); acts();
  }
  function acts() { X.act("run", st === "pierce" || st === "cut" ? { n: "Зогсоох", icon: "stop" } : { n: st === "lost" ? "Үргэлжлүүлэх (дахин нэвтлэх)" : key() ? "Гагнаж эхлэх" : "Программ эхлүүлэх", icon: "play" }); }
  function stop(msg, bad, fl) { st = "lost"; if (fl && np) { const o = (np - 1) * SW; SB[o + 7] = SB[o + 7] | fl; } pf |= fl || 0; X.note(msg, bad); acts(); }
  function sample(v) {
    const o = Math.min(np, SPP - 1) * SW; let f = 0;
    if (!key()) { if (PM.dk === 1 && PM.dross > 0.2) f |= 1; if (PM.dk === 2 && PM.dross > 0.2) f |= 2; if (Math.abs(PM.bev) > 3) f |= 4; if (!PM.thru) f |= 8; }
    else { if (PM.K < 0.9) f |= 8; if (PM.K > 1.3) f |= 32; if (P.gas !== "ar" && P.gas !== "h35") f |= 64; }
    SB[o] = sp; SB[o + 1] = hAct; SB[o + 2] = key() ? PM.K : PM.kerf; SB[o + 3] = PM.bev; SB[o + 4] = PM.rz; SB[o + 5] = PM.dross; SB[o + 6] = v; SB[o + 7] = f;
    if (np < SPP) np++; pf |= f; sK += PM.kerf; sB += PM.bev; sU += PM.u; sRz += PM.rz; sD += PM.dross; sH += PM.haz; mxU = Math.max(mxU, PM.u); if (PM.thru) nthru++; sKey += PM.K;
    if (ramp) { X.plot(0, +v.toFixed(0), +PM.bev.toFixed(2)); X.plot(1, +v.toFixed(0), +(PM.rz / 10).toFixed(2)); X.plot(2, +v.toFixed(0), +(Math.min(2.4, PM.dross) * 5).toFixed(2)); }
    else { X.plot(0, +sp.toFixed(0), +hAct.toFixed(2)); X.plot(1, +sp.toFixed(0), +PM.bev.toFixed(2)); X.plot(2, +sp.toFixed(0), +(key() ? PM.K * 5 : PM.kerf).toFixed(2)); }
  }
  function done() {
    st = "done"; const n = Math.max(1, np), t = tP(); kerfAvg = sK / n; X.step(4);
    if (key()) { const K = sKey / n, ok = K >= 0.9 && K <= 1.3; X.result(`<b>Keyhole гагнуур дууслаа.</b> t = ${t} мм, I = ${P.I} А, v = ${P.v} мм/мин: I_k = 55·t^0.78 ≈ ${nf(PM.Ik, 0)} А, K = I/I_k·(300/v)^0.4 ≈ ${nf(K, 2)} — ${ok ? "тогтвортой keyhole, бүрэн нэвтэрч ар талын жигд оёдол үүслээ" : K < 0.9 ? "keyhole нээгдээгүй: хагас нэвтрэлт (melt-in)" : "keyhole нурж нэвт шатсан/зүсэгдсэн"}. Нүүрний өргөн ≈ ${nf(PM.W, 1)} мм, ар тал ≈ ${nf(PM.Wr, 1)} мм.${P.gas !== "ar" && P.gas !== "h35" ? " Анхаар: keyhole-д Ar / Ar-H₂ хэрэглэнэ — идэвхтэй хий оёдлыг исэлдүүлнэ." : ""}`);
      X.row(["Keyhole", `${MT().n}, ${t}`, GS().n, String(P.I), String(P.v), `${nf(+P.h, 1)} / ${P.thc ? "THC" : "—"}`, `W ${nf(PM.W, 1)}`, `K ${nf(K, 2)}`, "—", "—", ok ? "бүрэн нэвтэрсэн" : K < 0.9 ? "нэвтрээгүй" : "нэвт шатсан", "—"]); acts(); return; }
    if (ramp) { let lo = NaN, hi = NaN; for (let i = 0; i < np; i++) { const o = i * SW; if (SB[o + 5] < 0.2 && Math.abs(SB[o + 3]) <= 3) { if (Number.isNaN(lo)) lo = SB[o + 6]; hi = SB[o + 6]; } }
      X.result(`<b>Хурдны шатлалт сорил:</b> v = ${nf(0.4 * PM.vopt, 0)} → ${nf(1.4 * PM.vopt, 0)} мм/мин. Дроссгүй, налуу ≤ 3° цонх ≈ <b>${Number.isNaN(lo) ? "олдсонгүй" : `${nf(lo, 0)}–${nf(hi, 0)} мм/мин`}</b> (тооцоот v_опт ≈ ${nf(PM.vopt, 0)}, v_max ≈ ${nf(PM.vmax, 0)}). Бага хурдад бөөн дросс, их хурдад жижиг хатуу дросс ба оч дээш цацагдана. Графикаас ирмэгийн налуу ба Rz5-ийн хурдаас хамаарлыг уншина уу.`);
      X.row(["Шатлал", `${MT().n}, ${t}`, GS().n, String(P.I), `${nf(0.4 * PM.vopt, 0)}→${nf(1.4 * PM.vopt, 0)}`, `${nf(+P.h, 1)} / ${P.thc ? "THC" : "—"}`, nf(kerfAvg, 2), "—", "—", "—", Number.isNaN(lo) ? "цонхгүй" : `цэвэр ${nf(lo, 0)}–${nf(hi, 0)}`, "—"]); acts(); return; }
    mkPart(); if (nthru >= np * 0.95) partT = 0.001; X.note(nthru < np * 0.95 ? "Зарим хэсэг нэвт зүсэгдээгүй — эд анги салахгүй байна" : "Эд анги салгагдлаа — «Ирмэг хэмжих»", nthru < np * 0.95); acts();
  }
  function measure() {
    if (!np) { X.note("Хэмжих зүсэлт алга — эхлээд программ ажиллуул", true); return; }
    const n = np, t = tP(), kf = sK / n, bv = sB / n, rz = sRz / n, dr = sD / n, hz = sH / n, uc = isoCls(ISO_U, mxU, t), rc = isoCls(ISO_RZ, rz, t);
    meas = { kf, bv, rz, dr, hz, uc, rc, u: mxU, lag: PM.lag, t };
    if (nthru < n * 0.95) X.note(`Зүсэлтийн ${nf((1 - nthru / n) * 100, 0)} % нь нэвт зүсэгдээгүй (v > 1.2·v_опт) — ирмэгийн утгууд бодит бус`, true);
    const drs = dr < 0.2 ? "үгүй" : (pf & 1) && !(pf & 2) ? "бага хурдны (бөөн)" : (pf & 2) && !(pf & 1) ? "их хурдны (хатуу)" : "холимог";
    const score = Math.round(clamp(100 - 10 * Math.max(0, uc - 2) - 10 * Math.max(0, rc - 2) - 25 * Math.min(1.5, dr) - 20 * losses - 20 * crashes - 10 * badP - (nthru < n * 0.95 ? 30 : 0), 0, 100));
    X.row([P.path === "circle" ? "Дугуй Ø80" : P.path === "flange" ? "Фланц" : "Шулуун", `${MT().n}, ${t}`, GS().n, String(P.I), String(P.v), `${nf(+P.h, 1)} / ${P.thc ? "THC" : "—"}`, nf(kf, 2), nf(bv, 1), `${nf(mxU, 2)} · ${uc > 5 ? "—" : uc}`, `${nf(rz, 0)} · ${rc > 4 ? "—" : rc}`, drs, `${nf(hz, 2)} · ${score}`]);
    X.result(`<b>Ирмэгийн хэмжилт (ISO 9013) — оноо ${score}/100.</b> Керф ${nf(kf, 2)} мм, налуу ${nf(bv, 1)}° → перпендикуляр байдал u = ${nf(mxU, 2)} мм (${uc > 5 ? "ангиас гадуур" : uc + "-р анги"}), Rz5 ≈ ${nf(rz, 0)} мкм (${rc > 4 ? "ангиас гадуур" : rc + "-р анги"}), дросс: ${drs}, HAZ ≈ ${nf(hz, 2)} мм (сургалтын). ` +
      `Хоцрогдлын шугамын налуу ≈ ${nf(PM.lag, 0)}°. ${losses ? `Нум ${losses} удаа тасарсан. ` : ""}${crashes ? `Горелк ${crashes} удаа хуудас мөргөсөн. ` : ""}${badP ? `Дутуу нэвтлэлт ${badP}. ` : ""}Хошууны элэгдэл ${nf(wear, 0)} %.`);
    X.step(5); drawBoard();
  }
  function step(h) {
    nh = ou(nh, R, 0.4, 0.12, h); nv = ou(nv, R, 0.8, 0.015, h);
    if (st === "pierce") { tPr += h; if (tPr >= +P.pd) {
      if (PRC[Math.floor(sp)] === 1) { pierces++; wear = Math.min(100, wear + 0.6);
        if (tP() > pCap()) { stop(`Нэвтлэх чадвар хүрэлцэхгүй: t = ${tP()} мм > ≈ ${nf(pCap(), 0)} мм (I = ${P.I} А) — ирмэгээс эхэл эсвэл гүйдэл нэм`, true, 8); return; }
        if (+P.pd < 0.8 * pdReq()) { badP++; wear = Math.min(100, wear + 5); X.note(`Нэвтлэлтийн саатал ${P.pd} с < ${nf(pdReq(), 2)} с — хайлмал дээш үлээгдэж хошуу гэмтлээ`, true); } }
      st = "cut"; X.step(2); } return; }
    if (st !== "cut") return;
    const t = tP(), base = (+P.v || 2000) * (ramp ? (0.4 + 1.0 * clamp(sp / Math.max(1, pN - 1), 0, 1)) * cm(1000, +P.h, wear).vopt / Math.max(1, +P.v) : 1), v = base * (1 + nv);
    const i0 = Math.min(pN - 1, Math.floor(sp)), fr = sp - i0, i1 = Math.min(pN - 1, i0 + 1), px = lerp(PXA[i0], PXA[i1], fr), pz = lerp(PZA[i0], PZA[i1], fr), w = warp(px, pz);
    hAct = P.thc ? +P.h + nh * 0.12 : +P.h - w + nh * 0.04;
    if (!P.thc && hAct <= 0.3) { crashes++; wear = Math.min(100, wear + 15); stop("Горелк муруйсан хуудсыг мөргөлөө (THC унтраалттай)! Хошуу эвдэрлээ — THC асаа эсвэл өндрийг нэм", true, 16); return; }
    if (hAct > Math.max(+P.h + 4.5, 9)) { losses++; stop(`Нум тасарлаа: горелкийн өндөр ${nf(hAct, 1)} мм хэт их — THC асаа`, true, 8); return; }
    cm(v, hAct, wear); if (key() && PM.K > 1.3 && !(pf & 32)) X.note("Keyhole хэт их (K > 1.3) — ванн нурж нэвт шатаж байна", true);
    vNow = v; sp += v / 60 * h;
    if (sp - lastSmp >= 2) { lastSmp = sp; sample(v); }
    if (key() && sp - lastRip >= 1.2) { lastRip = sp; const ok = PM.K >= 0.9, burn = PM.K > 1.3, cB = burn ? cBT : P.gas === "ar" || P.gas === "h35" ? null : cOx;
      BD.add(px, t - 0.05, pz, 1.6, burn ? 0.15 : 0.45, PM.W / 2, 0, 1, cB, false); if (ok) BD.add(px, 0.02, pz, 1.6, burn ? 1.0 : 0.4, Math.max(0.6, PM.Wr / 2), Math.PI, 0.8, cB, false); }
    const ni = Math.floor(sp); if (ni + 1 < pN && PRC[ni + 1] === 1) { sp = ni + 1; st = "pierce"; tPr = 0; }
    else if (sp >= pN - 1) { sp = pN - 1; done(); }
  }
  const cBT = X.col("#14171b"), cOx = X.col("#5b4b3f");
  function paintB(c, W, H) {
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); const t = tP();
    txt(c, `CNC ПЛАЗМ · ${key() ? "KEYHOLE ГАГНУУР" : ramp ? "ХУРДНЫ ШАТЛАЛ" : "ЗҮСЭЛТ"} · ${MT().n} ${t} мм`, 24, 32, { f: F(26, 800), c: "#93c5fd" });
    txt(c, st === "cut" ? "АЖИЛЛАЖ БАЙНА" : st === "pierce" ? "НЭВТЛЭЖ БАЙНА" : st === "lost" ? "ЗОГССОН" : st === "done" ? "ДУУССАН" : "БЭЛЭН", W - 24, 32, { f: F(22, 800), c: st === "lost" ? "#f87171" : st === "cut" ? "#fde68a" : "#cbd5e1", a: "right" });
    // замын харагдац
    const ox = 24, oy = 56, ow = 440, oh = 293, s = Math.min(ow / 300, oh / 200), X2 = (x) => ox + ow / 2 + x * s, Y2 = (z) => oy + oh / 2 + z * s;
    c.fillStyle = "#1e293b"; c.fillRect(X2(-150), Y2(-100), 300 * s, 200 * s);
    c.lineWidth = 2; c.strokeStyle = "#475569"; c.beginPath(); for (let i = 0; i < pN; i++) { PRC[i] ? c.moveTo(X2(PXA[i]), Y2(PZA[i])) : c.lineTo(X2(PXA[i]), Y2(PZA[i])); } c.stroke();
    c.strokeStyle = "#f59e0b"; c.lineWidth = 4; c.beginPath(); const nn = Math.min(pN, Math.floor(sp) + 1); for (let i = 0; i < nn; i++) { PRC[i] ? c.moveTo(X2(PXA[i]), Y2(PZA[i])) : c.lineTo(X2(PXA[i]), Y2(PZA[i])); } c.stroke();
    for (let i = 0; i < pN; i++) if (PRC[i] === 1) { c.fillStyle = "#f87171"; c.beginPath(); c.arc(X2(PXA[i]), Y2(PZA[i]), 6, 0, TAU); c.fill(); }
    const ci = Math.min(pN - 1, Math.floor(sp)); c.fillStyle = "#38bdf8"; c.beginPath(); c.arc(X2(PXA[ci]), Y2(PZA[ci]), 8, 0, TAU); c.fill();
    txt(c, `Зам ${nf(sp, 0)}/${pN} мм · нэвтлэлт ${pierces} · элэгдэл ${nf(wear, 0)} %`, ox, oy + oh + 22, { f: F(19, 700), c: "#e2e8f0" });
    cm(st === "cut" ? vNow : +P.v, st === "cut" ? hAct : +P.h, wear);
    const rx = 500, bw = W - rx - 24;
    hbar(c, rx, 74, bw, `Нумын хүчдэл U (= 95 + 3.5·h), В`, PM.U, 80, 160, 95 + 3.5 * (hOpt() - 0.5) + GS().u + 0.03 * +P.I, 95 + 3.5 * (hOpt() + 0.8) + GS().u + 0.03 * +P.I, "В");
    hbar(c, rx, 140, bw, `Горелкийн өндөр h${P.thc ? " (THC)" : ""}, мм`, st === "cut" ? hAct : +P.h, 0, 10, hOpt() - 0.6, hOpt() + 0.8, "мм");
    if (key()) hbar(c, rx, 206, bw, "Keyhole индекс K", PM.K, 0, 2, 0.9, 1.3, "");
    else hbar(c, rx, 206, bw, "Хурд v, мм/мин (цэвэр цонх)", st === "cut" ? vNow : +P.v, 0, Math.max(1000, PM.vmax * 1.3), MT().dl * PM.vopt, MT().dh * PM.vopt, "");
    txt(c, key() ? `I_k = 55·t^0.78 ≈ ${nf(PM.Ik, 0)} А · W ≈ ${nf(PM.W, 1)} мм` : `v_max ≈ ${nf(PM.vmax, 0)} · v_опт ≈ ${nf(PM.vopt, 0)} мм/мин · керф ${nf(PM.kerf, 2)} мм`, rx, 272, { f: F(19, 700), c: "#e2e8f0" });
    txt(c, key() ? "Ar / Ar-H₂ · тогтвортой K = 0.9…1.3" : `Нэвтлэх: саатал ≥ ${nf(pdReq(), 2)} с, чадвар ≈ ${nf(pCap(), 0)} мм`, rx, 300, { f: F(18, 700), c: "#cbd5e1" });
    // ирмэгийн огтлол (хэмжилтийн дараа) эсвэл хурдны цонхны диаграм
    const ex = 24, ey = 400, eh = H - ey - 20;
    if (meas && !key()) {
      const sc = Math.min(eh / (meas.t + 6), 18), cx = ex + 150, top = ey + 20, bt2 = top + meas.t * sc, kh = meas.kf / 2 * sc, du = Math.tan(meas.bv * D2R) * meas.t * sc;
      txt(c, "Ирмэгийн огтлол (хэмжилт)", ex, ey, { f: F(20, 800), c: "#93c5fd" });
      c.fillStyle = "#64748b"; c.beginPath(); c.moveTo(cx - 130, top); c.lineTo(cx - kh, top); c.lineTo(cx - kh + du, bt2); c.lineTo(cx - 130, bt2); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(cx + 130, top); c.lineTo(cx + kh, top); c.lineTo(cx + kh - du * 0.35, bt2); c.lineTo(cx + 130, bt2); c.closePath(); c.fill();
      if (meas.dr > 0.15) { c.fillStyle = "#a16207"; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(cx + kh - du * 0.35 + 6 + k * 3, bt2 + 4 + k * 2, 4 + meas.dr * 6, 0, TAU); c.fill(); } }
      const fx = ex + 330, fw = W - fx - 24; c.fillStyle = "#475569"; c.fillRect(fx, top, fw, meas.t * sc); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1.2;
      for (let q = 0; q < fw; q += 9) { c.beginPath(); c.moveTo(fx + q, top); c.lineTo(fx + q - Math.tan(meas.lag * D2R) * meas.t * sc * 0.6, bt2); c.stroke(); }
      txt(c, `Зүсэлтийн гадаргуу: хоцрогдлын шугам ${nf(meas.lag, 0)}° · u ${nf(meas.u, 2)} мм (анги ${meas.uc > 5 ? "—" : meas.uc}) · Rz5 ${nf(meas.rz, 0)} мкм (анги ${meas.rc > 4 ? "—" : meas.rc})`, ex, H - 22, { f: F(18, 700), c: "#e2e8f0" });
    } else if (!key()) {
      txt(c, "Хурдны цонх (дросс) — одоогийн гүйдэлд", ex, ey, { f: F(20, 800), c: "#93c5fd" });
      const bx = ex, by = ey + 30, bww = W - 48, bh = 46, vm = PM.vmax * 1.3, sx = (v) => bx + clamp(v / vm, 0, 1) * bww, m = MT();
      c.fillStyle = "#92400e"; c.fillRect(bx, by, sx(m.dl * PM.vopt) - bx, bh); c.fillStyle = "#15803d"; c.fillRect(sx(m.dl * PM.vopt), by, sx(m.dh * PM.vopt) - sx(m.dl * PM.vopt), bh);
      c.fillStyle = "#a16207"; c.fillRect(sx(m.dh * PM.vopt), by, sx(PM.vmax) - sx(m.dh * PM.vopt), bh); c.fillStyle = "#7f1d1d"; c.fillRect(sx(PM.vmax), by, bx + bww - sx(PM.vmax), bh);
      c.fillStyle = "#f8fafc"; c.fillRect(sx(st === "cut" ? vNow : +P.v) - 3, by - 8, 6, bh + 16);
      txt(c, "бөөн дросс", bx + 8, by + bh / 2, { f: F(17, 700), c: "#fde68a" }); txt(c, "цэвэр", sx(m.dl * PM.vopt) + 8, by + bh / 2, { f: F(17, 700), c: "#dcfce7" }); txt(c, "хатуу дросс", sx(m.dh * PM.vopt) + 8, by + bh / 2, { f: F(17, 700), c: "#fef3c7" }); txt(c, "нэвтрэхгүй", sx(PM.vmax) + 8, by + bh / 2, { f: F(17, 700), c: "#fecaca" });
      txt(c, `Налуу ≈ ${nf(PM.bev, 1)}° · u ≈ ${nf(PM.u, 2)} мм · Rz5 ≈ ${nf(PM.rz, 0)} мкм · HAZ ≈ ${nf(PM.haz, 2)} мм`, ex, by + bh + 40, { f: F(19, 700), c: "#e2e8f0" });
      txt(c, "Хэмжихийн тулд зүсэлт дууссаны дараа «Ирмэг хэмжих»", ex, by + bh + 72, { f: F(18, 600), c: "#94a3b8" });
    } else txt(c, `Keyhole: ванн хавтанг нэвт нүхлэж, нүх ард нь хаагдана — нүүр ${nf(PM.W, 1)} мм, ар ${nf(PM.Wr, 1)} мм`, ex, ey, { f: F(19, 700), c: "#e2e8f0" });
  }
  function drawBoard() { brd.scr.set(paintB); }

  const I = {
    title: "CNC плазм зүсэлт: хурд, гүйдэл, өндөр, хий → керф, налуу, Rz5 (ISO 9013), дросс; keyhole гагнуур",
    goal: "CNC плазм ширээн дээр хуудаснаас <b>шулуун зүсэлт, дугуй, фланц</b> зүсэж эд анги гаргана. Гүйдэл, хурд, горелкийн өндөр, плазм/хамгаалах хий, нэвтлэлтийн саатал, <b>THC</b> (нумын хүчдэлээр өндөр барих) ба хуудасны муруйлт нь <b>керфийн өргөн, ирмэгийн налуу (u), барзгар Rz5</b>, <b>дросс</b>, HAZ-д хэрхэн нөлөөлөхийг хэмжиж ISO 9013-ын ангиар үнэлнэ; <b>хурдны шатлалт сорилоор</b> дроссгүй хурдны цонхыг олно. Keyhole горимд ижил горелкоор хавтан нэвт гагнаж тогтвортой keyhole-ийн нөхцөлийг тогтооно.",
    kit: ["CNC плазм ширээ (усан ванн, ламель), гүүр X/Y, өргөгч Z (THC)", "Плазмын эх үүсвэр 30–260 А, горелк (электрод, хошуу, эргүүлэгч, малгай)", "Хий: агаар, O₂, N₂, Ar-H₂ (H35), N₂-H₂ (F5), Ar", "Хуудас S235, AISI 304, AlMg4.5Mn — 3–25 мм", "Штанген, налуу хэмжигч, барзгар хэмжигч (Rz5), шаблон", "Хамгаалалт: DIN 9–12 шил, чихэвч, утаа соруулагч"],
    theory: "<p><b>Хурд:</b> v<sub>max</sub> ≈ 182·I<sup>1.3</sup>/t<sup>1.49</sup>·k<sub>мат</sub>·k<sub>хий</sub> мм/мин (сургалтын эмпирик); чанарын оновчтой хурд ≈ 0.8·v<sub>max</sub>. Керф ≈ 0.2·I<sup>0.55</sup> мм, өндөр ихсэх тусам өргөснө. Нумын хүчдэл U ≈ 95 + 3.5·h (+ хийн нэмэгдэл) — <b>THC</b> үүнийг тогтмол барьж муруй хуудсан дээр өндрийг хадгална; THC-гүй үед хуудас өндийвөл горелк мөргөж, доошилбол нум тасарна.</p>" +
      "<p><b>Дросс:</b> бага хурдад (v < ≈ 0.6·v<sub>опт</sub>) бөөн, амархан авагдах дросс; их хурдад (v > v<sub>опт</sub>) жижиг хатуу дросс, хоцрогдлын шугам налж, оч дээш цацагдана — нэвт зүсэгдэхгүй. Хурдны шатлалт сорилоор (v-г шугам дагуу 0.4→1.4·v<sub>опт</sub>) цэвэр цонхыг олно. Зэвэрдэггүй ган, Al-д цонх нарийн; H35/F5 хий тэдгээрт гөлгөр ирмэг өгнө, O₂ — хар ганд.</p>" +
      "<p><b>ISO 9013:</b> перпендикуляр байдал u — 1-р анги ≤ 0.05 + 0.003a, 2: 0.15 + 0.007a, 3: 0.4 + 0.01a, 4: 0.8 + 0.02a, 5: 1.2 + 0.035a мм; Rz5 — 1: 10 + 0.6a, 2: 40 + 0.8a, 3: 70 + 1.2a, 4: 110 + 1.8a мкм. Плазм ихэвчлэн u 2–4, Rz5 1–3-р анги. Энд налуу ≈ (0.8 + 0.9·(h − h<sub>опт</sub>) + 3.5·(v/v<sub>опт</sub> − 1)<sup>+</sup> + 2·(0.7 − v/v<sub>опт</sub>)<sup>+</sup>)·q<sub>хий</sub>, h<sub>опт</sub> ≈ 1.6 + 0.015·I мм.</p>" +
      "<p><b>Нэвтлэлт:</b> саатал ≥ 0.1 + 0.035·t с, нэвтлэх чадвар ≈ 12·(I/65)<sup>1.1</sup> мм — түүнээс зузаанд ирмэгээс эхэлнэ. Богино саатал — хайлмал дээш үлээгдэж хошуу гэмтэнэ. <b>Keyhole (PAW):</b> I<sub>k</sub> ≈ 55·t<sup>0.78</sup> А, K = I/I<sub>k</sub>·(300/v)<sup>0.4</sup>; 0.9 ≤ K ≤ 1.3 үед нүх тогтвортой, ар тал жигд; бага — хагас нэвтрэлт, их — нурж зүсэгдэнэ. Бүх коэффициент сургалтын утга.</p>",
    safety: "Плазмын нум хүчтэй хэт ягаан, гэрэл, 100 дБ+ чимээ ялгаруулна: DIN 9–12 шил, чихэвч заавал. Сул гүйдлийн хүчдэл 250–300 В — хэрэглэгдэхүүн солихын өмнө эх үүсвэрийг унтрааж, хийг гаргана. Усан ванн ба соруулалтгүйгээр Cr/Ni/Al-ийн утаа, NOx, озон хортой. Al зүсэхэд ванны доор устөрөгч хуримтлагдаж дэлбэрч болзошгүй — усыг эргэлдүүлнэ. Зүсэгдсэн эд анги, дросс удаан халуун — хавчаараар авна.",
    steps: ["Материал, зузаанд тохирсон гүйдэл, хий, хурдыг сонгох (v ≈ 0.8·v_max)", "Горелкийн өндөр h ≈ h_опт, THC, нэвтлэлтийн саатлыг тохируулах", "Программ ажиллуулж нэвтлэх, зүсэх (оч ≈ 15–20° хойш налах ёстой)", "Хурдны шатлалт сорилоор дроссгүй цонхыг олох", "Эд анги салгаж керф, налуу, Rz5, дроссыг хэмжих", "ISO 9013 ангиар үнэлж, параметрийг сайжруулж давтах"],
    params: [
      { k: "mode", n: "Горим", opts: [["cut", "Зүсэлт"], ["key", "Keyhole гагнуур (PAW)"]], v: "cut" },
      { k: "path", n: "Зүсэх зам", opts: [["line", "Шулуун (ирмэгээс)"], ["circle", "Дугуй Ø80 (нэвтлэх)"], ["flange", "Фланц 120×80, нүх Ø40"]], v: "circle" },
      { k: "mat", n: "Материал", opts: Object.entries(PMAT).map(([k, m]) => [k, m.n]), v: "ms" },
      { k: "t", n: "Зузаан t", opts: [[3, "3 мм"], [6, "6 мм"], [10, "10 мм"], [15, "15 мм"], [20, "20 мм"], [25, "25 мм"]], v: 6 },
      { k: "gas", n: "Плазм / хамгаалах хий", opts: Object.entries(PGAS).map(([k, g]) => [k, g.n]), v: "air" },
      { k: "I", n: "Гүйдэл I", u: "А", min: 30, max: 260, step: 5, v: 65 },
      { k: "v", n: "Зүсэх хурд v", u: "мм/мин", min: 100, max: 8000, step: 50, v: 2300 },
      { k: "h", n: "Горелкийн өндөр h", u: "мм", min: 0.5, max: 10, step: 0.1, v: 2.6 },
      { k: "thc", n: "THC (нумын хүчдэлээр өндөр барих)", bool: true, v: true },
      { k: "warp", n: "Хуудасны муруйлт", u: "мм", min: 0, max: 8, step: 0.5, v: 3 },
      { k: "pd", n: "Нэвтлэлтийн саатал", u: "с", min: 0, max: 2, step: 0.05, v: 0.35 },
      { k: "follow", n: "Камер горелкийг дагах", bool: true, v: true },
    ],
    actions: [{ k: "run", n: "Программ эхлүүлэх", pri: true, icon: "play" }, { k: "meas", n: "Ирмэг хэмжих", icon: "check" }, { k: "ramp", n: "Хурдны шатлалт сорил", icon: "zap" }, { k: "opt", n: "Хүснэгтийн хурд (0.8·v_max)", icon: "rec" }, { k: "new", n: "Шинэ хуудас", icon: "shuffle" }],
    chart: { x: "Замын урт s, мм", y: "мм / °", type: "line", series: [{ n: "Горелкийн өндөр h", c: "#2563eb" }, { n: "Ирмэгийн налуу, °", c: "#e11d48" }, { n: "Керф, мм", c: "#16a34a" }], xr: [0, 300], yr: [0, 10] },
    cols: ["Зам", "Материал, t", "Хий", "I, А", "v, мм/мин", "h, мм / THC", "Керф, мм", "Налуу, °", "u, мм · анги", "Rz5, мкм · анги", "Дросс", "HAZ, мм · оноо"],
    view: { pos: [3.0, 3.3, 3.0], target: [0, 0.45, 0] },
    reset() { seed = mkSeed(); R = rng(seed); RV = rng(seed ^ 0x3c6ef372); ph1 = R() * TAU; ph2 = R() * TAU; wear = 0; resetRun(); X.result(null); drawBoard(); },
    onParam(k) {
      if (k === "mode") { if (key()) { X.setParam("gas", "ar"); X.setParam("t", 6); X.setParam("I", 220); X.setParam("v", 300); X.note("Keyhole: Ar/Ar-H₂ хий, I ≈ 55·t^0.78, v ≈ 200–400 мм/мин"); } else { X.setParam("gas", "air"); X.setParam("I", 65); X.setParam("v", 2300); } }
      if (k === "mode" || k === "path" || k === "t" || k === "mat" || k === "warp") { if (st === "cut" || st === "pierce") { st = "idle"; } resetRun(); }
      if (k === "thc" && !P.thc && +P.warp > +P.h - 0.5) X.note(`THC-гүй: муруйлт ${P.warp} мм ≥ өндөр ${P.h} мм — горелк мөргөх эрсдэлтэй`, true);
      if (k === "gas" && key() && P.gas !== "ar" && P.gas !== "h35") X.note("Keyhole гагнуурт Ar эсвэл Ar-H₂ хэрэглэнэ", true);
      if (k === "I" || k === "v" || k === "gas" || k === "t" || k === "mat") X.step(0); if (k === "h" || k === "thc" || k === "pd") X.step(1);
      drawBoard();
    },
    onAction(k) {
      if (k === "run") {
        if (st === "cut" || st === "pierce") { st = "lost"; X.note("Программ зогслоо"); acts(); return; }
        if (st === "done") { X.note("Дууссан — «Шинэ хуудас» эсвэл «Ирмэг хэмжих»"); return; }
        const i0 = Math.floor(sp), resume = st === "lost" && sp > 0.5; tPr = 0;
        if (PRC[i0] === 1 || resume) { st = "pierce"; if (resume) { pierces++; wear = Math.min(100, wear + 0.6); } } else { st = "cut"; if (PRC[i0] === 2) X.note("Ирмэгээс эхэлж байна (нэвтлэлтгүй)"); }
        X.step(2);
        ax = PXA[i0] * MM; az = PZA[i0] * MM; ay = TOPY + tP() * MM; follow(3.0); acts();
      } else if (k === "meas") { if (key()) { X.note("Keyhole: хүснэгт, үр дүнгээс оёдлын хэмжээг харна"); return; } measure(); }
      else if (k === "ramp") { if (key()) { X.note("Хурдны шатлал — зүсэлтийн горимд", true); return; } ramp = true; resetRun(true); st = "cut"; X.step(3); X.note("Шулуун туршилтын зүсэлт: хурд 0.4→1.4·v_опт хүртэл өснө"); acts(); }
      else if (k === "opt") { const v = Math.round(cm(1000, +P.h, wear).vopt / 50) * 50; X.setParam("v", clamp(v, 100, 8000)); X.note(`v_опт ≈ 0.8·v_max = ${v} мм/мин (I = ${P.I} А, ${tP()} мм)`); }
      else if (k === "new") { ramp = false; resetRun(); X.result(null); X.note("Шинэ хуудас тавилаа"); }
      drawBoard();
    },
    tick(dt, t) {
      const h = 0.01; acc += dt; let ns = 0; while (acc >= h && ns < 6) { acc -= h; ns++; step(h); } if (ns >= 6) acc = 0;
      const on = st === "cut" || st === "pierce", tt = tP(), i0 = Math.min(Math.max(0, pN - 1), Math.floor(sp)), i1 = Math.min(Math.max(0, pN - 1), i0 + 1), fr = sp - i0;
      const pxm = lerp(PXA[i0], PXA[i1], fr), pzm = lerp(PZA[i0], PZA[i1], fr), w = warp(pxm, pzm), sy = TOPY + (tt + w) * MM, hh = st === "pierce" ? 2 * +P.h : on ? hAct : 25;
      ax = pxm * MM; az = pzm * MM; ay = sy;
      gan.position.x = ax; car.position.z = az; tor.position.y = sy + hh * MM - 0.02;
      ribTo(on || st === "done" || st === "lost" ? Math.floor(sp) + 1 : ribN, (PM.kerf || 2) * (key() ? 0 : 1) || 0.01);
      col.visible = hal.visible = on; ember.visible = on && !key();
      if (on) { const lag = st === "cut" ? PM.lag : 0, dxl = Math.cos(Math.atan2(PZA[i1] - PZA[i0], PXA[i1] - PXA[i0])), dzl = Math.sin(Math.atan2(PZA[i1] - PZA[i0], PXA[i1] - PXA[i0])), back = Math.tan(lag * D2R) * tt * MM;
        const thr = st === "pierce" ? Math.min(1, tPr / Math.max(0.05, +P.pd)) : 1, by = key() ? sy - tt * MM * 0.9 : sy - (tt * MM + 0.03) * thr;
        seg(col, ax - dxl * back * thr, by, az - dzl * back * thr, ax, sy + hh * MM, az); const cr = (PM.kerf || 2) / 2 * MM * 1.1; col.scale.x = col.scale.z = cr;
        colM.uniforms.uTime.value = t; colM.uniforms.uInt.value = 0.7 + +P.I / 200; hal.position.set(ax, sy + 0.01, az); const hs = (0.25 + +P.I / 400) * (0.9 + 0.2 * RV()); hal.scale.set(hs, hs, 1);
        ember.position.set(ax, sy + 0.0005, az); ember.scale.set((PM.kerf || 2) * 0.9 * MM, 0.3 * MM, (PM.kerf || 2) * 0.9 * MM);
        // оч: зөв хурдад доошоо хойш налж, хэт хурдан бол дээш цацагдана
        const nE = Math.min(LOW ? 14 : 34, Math.floor(dt * (LOW ? 450 : 1100) * (0.5 + +P.I / 130) + RV())), up = st === "cut" && !PM.thru && !key();
        for (let q = 0; q < nE; q++) { const s = 7 + RV() * 16, sd = (RV() - 0.5) * 4;
          if (up || st === "pierce" && thr < 0.95) SP.emit(ax, sy + 0.005, az, (RV() - 0.5) * 8, 4 + RV() * 9, (RV() - 0.5) * 8, 0.4 + RV() * 0.5, 0.02 + RV() * 0.015);
          else if (!key()) SP.emit(ax - dxl * back, sy - tt * MM - 0.01, az - dzl * back, -dxl * s * Math.sin(lag * D2R + 0.15) + sd * dzl, -s, -dzl * s * Math.sin(lag * D2R + 0.15) - sd * dxl, 0.35 + RV() * 0.4, 0.02 + RV() * 0.015); }
        if (RV() < dt * 14) SM.emit(ax, sy + 0.05, az, (RV() - 0.5) * 0.3, 1.0 + RV(), (RV() - 0.5) * 0.3, 2.2, 0.12 + RV() * 0.1); }
      light.position.set(ax, sy + 0.25, az + 0.1); light.intensity = on ? 1.6 + +P.I / 60 : 0;
      SP.step(dt, floorF, 98, 0.25, 0.15); SM.step(dt, -5, -0.6, 0.4, 0, null); if (g2(dt)) { SP.px(X); SM.px(X); }
      BD.cool(dt, 2.0);
      // эд анги дээш өргөгдөж хажууд тавигдана
      if (part && partT > 0 && partT < 1) { partT = Math.min(1, partT + dt * 0.8); const e = sm(0, 1, partT); part.position.set(lerp(0, 0.4, e), TOPY + Math.sin(Math.PI * Math.min(1, partT * 1.4)) * 0.35 + e * 0.02, lerp(0, 0.95, e)); part.rotation.x = -0.5 * e; if (hole) hole.visible = partT > 0.15; }
      if (g5(dt)) setS(cnc.scr, [`${P.I} A · ${on ? nf(PM.U, 0) : "—"} V`, on ? `${nf(vNow, 0)} мм/мин` : st === "done" ? "ДУУССАН" : "БЭЛЭН"]);
      if (g8(dt)) drawBoard();
      if (on && g3(dt)) follow();
      setL(lblS, on ? (st === "pierce" ? "Нэвтэлж байна…" : key() ? `K ${nf(PM.K, 2)} · ${nf(vNow, 0)} мм/мин` : `${nf(vNow, 0)} мм/мин · h ${nf(hAct, 1)} мм · ${PM.thru ? `налуу ${nf(PM.bev, 1)}°` : "НЭВТРЭХГҮЙ!"}`) : st === "lost" ? "Зогссон" : "");
    },
    read() {
      cm(st === "cut" ? vNow : +P.v, st === "cut" ? hAct : +P.h, wear); const k2 = key();
      return [["v_max / v_опт", `${nf(PM.vmax, 0)} / ${nf(PM.vopt, 0)}`, "мм/мин"], ["Хурдны харьцаа v/v_опт", nf(PM.sr, 2)], ["Керфийн өргөн", nf(PM.kerf, 2), "мм"], ["Ирмэгийн налуу", nf(PM.bev, 1), "°"], ["Перпендикуляр u (анги)", `${nf(PM.u, 2)} (${isoCls(ISO_U, PM.u, tP())})`, "мм"],
        ["Rz5 (анги)", `${nf(PM.rz, 0)} (${isoCls(ISO_RZ, PM.rz, tP())})`, "мкм"], ["Дросс", PM.dross < 0.2 ? "үгүй" : PM.dk === 1 ? "бага хурдны" : "их хурдны"], ["HAZ", nf(PM.haz, 2), "мм"], ["Нумын хүчдэл U", nf(PM.U, 0), "В"], ["Горелкийн өндөр (h_опт)", `${nf(st === "cut" ? hAct : +P.h, 1)} (${nf(hOpt(), 1)})`, "мм"],
        ["Нэвтлэлт: саатал / чадвар", `${nf(pdReq(), 2)} с / ${nf(pCap(), 0)} мм`], k2 ? ["Keyhole индекс K (I_k)", `${nf(PM.K, 2)} (${nf(PM.Ik, 0)} А)`] : ["Хоцрогдлын шугам", nf(PM.lag, 0), "°"], ["Хошууны элэгдэл", nf(wear, 0), "%"], ["Зам", `${nf(sp, 0)} / ${pN}`, "мм"]];
    },
    busy: () => st === "cut" || st === "pierce",
    snap() { const s = []; for (let i = 0; i < np * SW; i++) s.push(+SB[i].toFixed(3)); return { seed, ph1, ph2, wear, st: st === "cut" || st === "pierce" ? "lost" : st, sp, ramp, np, s, pf, sK, sB, sU, sRz, sD, sH, mxU, nthru, sKey, losses, crashes, badP, pierces, kerfAvg, meas }; },
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; R = rng(seed); RV = rng(seed ^ 0x3c6ef372); ph1 = +s.ph1 || 0; ph2 = +s.ph2 || 0; wear = +s.wear || 0; ramp = !!s.ramp;
      resetRun(true); np = Math.min(SPP, s.np | 0); const ss = s.s || []; for (let i = 0; i < np * SW; i++) SB[i] = +ss[i] || 0;
      sp = clamp(+s.sp || 0, 0, Math.max(0, pN - 1)); pf = s.pf | 0; sK = +s.sK || 0; sB = +s.sB || 0; sU = +s.sU || 0; sRz = +s.sRz || 0; sD = +s.sD || 0; sH = +s.sH || 0; mxU = +s.mxU || 0; nthru = s.nthru | 0; sKey = +s.sKey || 0;
      losses = s.losses | 0; crashes = s.crashes | 0; badP = s.badP | 0; pierces = s.pierces | 0; kerfAvg = +s.kerfAvg || 2; meas = s.meas && typeof s.meas === "object" ? s.meas : null; lastSmp = lastRip = sp;
      st = ["idle", "lost", "done"].includes(s.st) ? s.st : "idle"; cm(+P.v, +P.h, wear); ribTo(Math.floor(sp) + 1, PM.kerf);
      for (let i = 0; i < np; i++) { const o = i * SW; X.plot(0, +SB[o].toFixed(0), SB[o + 1]); X.plot(1, +SB[o].toFixed(0), SB[o + 3]); X.plot(2, +SB[o].toFixed(0), key() ? SB[o + 2] * 5 : SB[o + 2]); }
      if (st === "done" && !key() && !ramp) { mkPart(); partT = 1; part.position.set(0.4, TOPY + 0.02, 0.95); part.rotation.x = -0.5; hole.visible = true; }
      acts(); drawBoard();
    },
    dispose() { clearPart(); BD.dispose(); hTex.dispose(); colG.dispose(); slG.dispose(); shG.dispose(); rbG.dispose(); shM.dispose(); bvM.dispose(); holeM.dispose(); },
  };
  return I;
};

L.sim("weld", (X, mode, sub) => (M[mode] || M.mma)(X, sub));
})();
