/* surgalt.mn — лабораторийн хөдөлгүүр «weldq»: гагнуурын чанар, горимын баримт бичиг, үл эвдэх сорил, металл судлал, автоматжуулалт
   (их сургуулийн «Гагнуурын технологи» хөтөлбөр, IWE/IWT түвшний дадлага; гараар гагнах дадлага нь «weld» хөдөлгүүрт).
   wps   — WPS/PQR: Q = k·U·I/v (EN 1011-1), CE (IIW), CET ба урьдчилсан халаалт (EN 1011-2 B арга), t₈/₅ (EN 1011-2 D хавсралт, 2D/3D,
           хэлбэрийн коэфф.), Юриокагийн хэлбэрийн HV_max, EN 60974-1 ачааллын шугам (ажлын цэг), ховлыг «ус дүүргэх» аргаар дамжлагаар
           төлөвлөх (огтлол — ExtrudeGeometry), хавтангийн дулааны баланс → давхарга хоорондын T, ISO 15614-1 батлагдах муж, AWS D1.1-тэй харьцуулалт
   ndt   — үл эвдэх сорил: налуу хувиргагчийн UT (ISO 17640) — s, d = s·cosβ, a = s·sinβ, үсрэлт, A-скан, V1 калибровк, DAC (Ø3 SDH),
           −6 дБ урт, ISO 11666 AL2; рентген (ISO 17636-1) — kV, SFD, нягт, U_g, утсан IQI (ISO 19232-1); MT (ISO 17638) ярмын чиглэл, PT;
           seed-тэй нуугдмал согог (сүв, шаар, хажуугийн дутуу хайлалт, үндэс нэвтрээгүй, хагарал), илрүүлэлт ба хэмжээний оноо
   qc    — хэмжилтийн хяналт: УШС-3 ба навчин шаблоноор катет, a, овгор, ирмэг идэгдэл, зөрөө; ISO 5817 B/C/D (хязгаар — сургалтын),
           макрошлиф, ISO 5173 нугалах сорил (ε = t/(D + t), morph), ISO 9017 хугалах сорил, ISO 9606-1 тэнцэх эсэх
   haz   — дулааны нөлөөллийн бүс: Розенталийн зузаан (3D) ба нимгэн (2D, K₀) хавтангийн шийд фрагмент шейдерт, оргил T → FZ/CGHAZ/FGHAZ/
           ICHAZ/SCHAZ (Ac1, Ac3 — Эндрюс), термопарын мөчлөг, t₈/₅, хатуулгийн мөр (ISO 9015-1), өнцгийн хэв гажилт
   robot — гагнуурын робот: 6 тэнхлэгт аналитик урвуу кинематик (бөмбөрцөг бугуй, XZX), 2 тэнхлэгт позиционерын координац (PA/PB,
           хоолойд θ = φ − φ*), цэг заах, ажлын ба явах өнцөг, CTWD, нэхээс, олон дамжлага, хүрэлтээр хайх, нумаар оёдол мөрдөх (TAST),
           хүрэх муж, тэнхлэгийн хязгаар/сингуляр/J6 ороолт, нум асаалттай хугацааны хувь, заах пульт
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; гагнаасын хэмжээг мм-ээр тооцож 0.01-ээр (MM) байрлуулна.
   Кадр бүрд геометр/материал үүсгэхгүй; канвасыг ≤ 10 Гц-ээр зөвхөн өөрчлөгдөхөд зурна; санамсаргүй тоо — зөвхөн seed-тэй mulberry32.
   Нормын тоонуудын заримыг «сургалтын утга» гэж тэмдэглэсэн. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, MM = 0.01;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.emap) m.emissiveMap = o.emap; return m;
};
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); l.show(!!s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const opts = (o) => Object.entries(o).map(([k, v]) => [k, v.n]);
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.r = (a, b) => a + (b - a) * f();
  return f;
}
const mkSeed = () => ((Math.imul(Date.now() >>> 0, 2654435761) ^ Math.floor(performance.now() * 1013)) >>> 0) || 7;
function kill(g) { if (!g) return; g.traverse((m) => { if (!m.geometry?.userData?.shared) m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared) continue; mm.map?.dispose?.(); mm.emissiveMap?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w}], {xr, yr, xl, yl, fs, bg, fg, grid}) — канвас дээрх жижиг график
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
    c.strokeStyle = s.c || "#2563eb"; c.lineWidth = s.w || 2.5; c.lineJoin = "round"; if (s.dash) c.setLineDash(s.dash); c.beginPath();
    s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); c.setLineDash([]);
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.7, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.6, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

/* ---------- GLSL (ES 1.0) ба 3D туслахууд ---------- */
const GL_NOISE = "float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y); }\n";
// нумын гэрэлтэх багана: facing-ratio цөм + урсгалын судал + анивчилт; local +y = эх үүсвэрээс холдох тэнхлэг
function glowMat(X, o = {}) {
  return new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uInt: { value: o.int ?? 1 }, uCore: { value: X.col(o.core || "#ffffff") }, uEdge: { value: X.col(o.edge || "#6b8cff") }, uSharp: { value: o.sharp ?? 2.0 }, uJet: { value: o.jet ?? 6.0 }, uFlick: { value: o.flick ?? 0.25 } },
    vertexShader: "varying vec3 vN; varying vec3 vV; varying vec2 vUv;\nvoid main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float uTime, uInt, uSharp, uJet, uFlick; uniform vec3 uCore, uEdge; varying vec3 vN; varying vec3 vV; varying vec2 vUv;\n" + GL_NOISE +
      "void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float c = pow(f, uSharp);\n" +
      " float n = vn(vec2(vUv.x * 9.0, vUv.y * 7.0 - uTime * uJet)); float fl = 1.0 - uFlick + uFlick * n;\n" +
      " float a = clamp((0.16 + 0.84 * c) * fl * uInt, 0.0, 1.0);\n" +
      " gl_FragColor = linearToOutputTexel(vec4(mix(uEdge, uCore, c * c), a)); }",
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false });
}
function haloTex() { const [cv, c] = canvas(128, 128); const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,.75)"); gr.addColorStop(0.45, "rgba(255,255,255,.18)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); return ctex(cv); }
function halo(X, tex, hex, parent) { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, color: X.col(hex), blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.renderOrder = 9; s.raycast = () => {}; (parent || X.g).add(s); return s; }
// particles(X, n, o) — оч (additive) — нэг Points, шейдерээр хэмжээ ба өнгө амьдралаар
function particles(X, n, o = {}) {
  const pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), life = new Float32Array(n), ttl = new Float32Array(n).fill(1), size = new Float32Array(n);
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -40;
  const geo = new T.BufferGeometry(), pA = new T.BufferAttribute(pos, 3), lA = new T.BufferAttribute(life, 1), sA = new T.BufferAttribute(size, 1);
  pA.setUsage(T.DynamicDrawUsage); lA.setUsage(T.DynamicDrawUsage); sA.setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", pA); geo.setAttribute("aLife", lA); geo.setAttribute("aSize", sA);
  const mat = new T.ShaderMaterial({
    uniforms: { uPx: { value: 900 }, uMax: { value: 8 }, uHot: { value: X.col(o.hot || "#fff6d5") }, uCold: { value: X.col(o.cold || "#ff4d0d") } },
    vertexShader: "attribute float aLife; attribute float aSize; uniform float uPx, uMax; varying float vL;\nvoid main(){ vL = aLife; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(aSize * uPx / max(0.05, -mv.z) * (0.35 + 0.65 * aLife), 0.0, uMax); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 uHot, uCold; varying float vL;\nvoid main(){ if (vL <= 0.0) discard; vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; float a = 1.0 - r; a = a * a; gl_FragColor = linearToOutputTexel(vec4(mix(uCold, uHot, vL * vL) * (0.6 + 0.9 * vL), a * smoothstep(0.0, 0.12, vL))); }",
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 7; pts.raycast = () => {}; X.g.add(pts);
  let head = 0, act = false;
  return {
    pts, mat, geo,
    emit(x, y, z, vx, vy, vz, t, s) { const i = head; head = (head + 1) % n; const k = i * 3; pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; vel[k] = vx; vel[k + 1] = vy; vel[k + 2] = vz; life[i] = 1; ttl[i] = Math.max(0.05, t); size[i] = s; act = true; },
    step(dt, floor, g, drag, bounce) {
      if (!act) return; let alive = 0; const dk = Math.exp(-drag * dt);
      for (let i = 0; i < n; i++) {
        if (life[i] <= 0) continue; const k = i * 3;
        vel[k + 1] -= g * dt; vel[k] *= dk; vel[k + 1] *= dk; vel[k + 2] *= dk;
        pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
        if (pos[k + 1] < floor && vel[k + 1] < 0) { pos[k + 1] = floor; vel[k + 1] = -vel[k + 1] * bounce; vel[k] *= 0.55; vel[k + 2] *= 0.55; }
        life[i] -= dt / ttl[i]; if (life[i] <= 0) { life[i] = 0; pos[k + 1] = -40; } else alive++;
      }
      act = alive > 0; pA.needsUpdate = true; lA.needsUpdate = true; sA.needsUpdate = true;
    },
    clear() { life.fill(0); for (let i = 0; i < n; i++) pos[i * 3 + 1] = -40; act = false; pA.needsUpdate = true; lA.needsUpdate = true; },
    px(X) { const dpr = Math.min(devicePixelRatio || 1, isLow() ? 1.5 : 2); mat.uniforms.uPx.value = X.size().h * dpr / (2 * Math.tan((X.fov || 40) * D2R / 2)); mat.uniforms.uMax.value = 5 * dpr; },
  };
}
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _p = T ? new T.Vector3() : null, _s = T ? new T.Vector3() : null;
const _a = T ? new T.Vector3() : null, _b = T ? new T.Vector3() : null, _c = T ? new T.Vector3() : null, UP = T ? new T.Vector3(0, 1, 0) : null;
// гагнуурын ширээний ган хавтан (ховилтой)
function table(X, w, d) {
  const g = new T.Group(); const [cv, c] = canvas(512, 256); c.fillStyle = "#4b515a"; c.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(${i % 3 ? 255 : 0},${i % 3 ? 255 : 0},${i % 3 ? 255 : 0},${0.03 + ((i * 37) % 7) * 0.007})`; c.fillRect((i * 97) % 512, (i * 53 + (i >> 4)) % 256, 2 + (i % 3), 2); }
  for (let i = 0; i < 9; i++) { c.fillStyle = "#24282e"; c.fillRect(28 + i * 56, 24, 12, 208); }
  const m = own(X, "#ffffff", { m: 0.55, r: 0.55, map: ctex(cv) });
  const top = new T.Mesh(new T.BoxGeometry(w, 0.12, d), m); top.position.y = 0.06; top.receiveShadow = true; g.add(top);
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
// seg(mesh, a, b) — y∈[0,1] геометртэй мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _a.set(bx - ax, by - ay, bz - az); const len = _a.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _a.divideScalar(len)); return m; }

/* ======================= гангийн металл судлал (бүх горимд) ======================= */
// найрлага, масс %; hv — үндсэн металлын HV10; hvL — ISO 15614-1-ийн HV10 хязгаар (дулаан боловсруулалтгүй, сургалтын);
// tmax — цохилтын тэсвэрт зориулсан t₈/₅-ийн дээд хязгаар (сургалтын); Ti — давхарга хоорондын T-ийн зөвлөх дээд хэмжээ; qt — сайжруулсан ган
const STEEL = {
  s235: { n: "S235JR (бүлэг 1.1)", g: "1.1", C: 0.15, Si: 0.2, Mn: 0.85, Cr: 0.05, Mo: 0.01, V: 0, Ni: 0.05, Cu: 0.1, Nb: 0, hv: 140, hvL: 380, tmax: 35, Ti: 250, aws: "B" },
  p265: { n: "P265GH уурын зуух (1.1)", g: "1.1", C: 0.16, Si: 0.25, Mn: 1.0, Cr: 0.1, Mo: 0.03, V: 0, Ni: 0.1, Cu: 0.1, Nb: 0, hv: 150, hvL: 380, tmax: 30, Ti: 250, aws: "B" },
  s355: { n: "S355J2 (бүлэг 1.2)", g: "1.2", C: 0.18, Si: 0.35, Mn: 1.45, Cr: 0.08, Mo: 0.02, V: 0.03, Ni: 0.08, Cu: 0.15, Nb: 0.02, hv: 170, hvL: 380, tmax: 25, Ti: 250, aws: "B" },
  s460: { n: "S460M термомех. (2.1)", g: "2.1", C: 0.1, Si: 0.3, Mn: 1.55, Cr: 0.1, Mo: 0.03, V: 0.06, Ni: 0.2, Cu: 0.15, Nb: 0.03, hv: 190, hvL: 380, tmax: 20, Ti: 250, aws: "C" },
  s690: { n: "S690QL сайжруулсан (3.1)", g: "3.1", C: 0.16, Si: 0.3, Mn: 1.2, Cr: 0.4, Mo: 0.4, V: 0.05, Ni: 0.8, Cu: 0.1, Nb: 0, hv: 260, hvL: 450, tmax: 15, Ti: 200, qt: true, aws: "D" },
  c42: { n: "42CrMo4 сайжруулсан (11.2)", g: "11.2", C: 0.42, Si: 0.25, Mn: 0.75, Cr: 1.05, Mo: 0.22, V: 0, Ni: 0.1, Cu: 0.1, Nb: 0, hv: 300, hvL: 450, tmax: 40, Ti: 300, qt: true, aws: "D" },
};
const WM = { C: 0.08, Si: 0.6, Mn: 1.4, Cr: 0.03, Mo: 0.01, V: 0, Ni: 0.02, Cu: 0.1, Nb: 0, hv: 200 };   // G3Si1 / E7018 хэлбэрийн нэмэлт металл
const ceIIW = (s) => s.C + s.Mn / 6 + (s.Cr + s.Mo + s.V) / 5 + (s.Ni + s.Cu) / 15;
const ceCET = (s) => s.C + (s.Mn + s.Mo) / 10 + (s.Cr + s.Cu) / 20 + s.Ni / 40;
const ac1Of = (s) => 723 - 10.7 * s.Mn - 16.9 * s.Ni + 29.1 * s.Si + 16.9 * s.Cr;                                  // Эндрюс
const ac3Of = (s) => 910 - 203 * Math.sqrt(s.C) - 15.2 * s.Ni + 44.7 * s.Si + 104 * s.V + 31.5 * s.Mo;            // Эндрюс
// HAZ-ын хатуулаг (Юриокагийн хэлбэр, сургалтын): HV = (HV_M + HV_B)/2 − (HV_M − HV_B)/π·atan(x), x = 4·lg(t/t_M)/lg(t_B/t_M) − 2
// gf < 1 — нарийн ширхэгт аустенит (хатуурах чадвар бага), Cx — орон нутгийн C (хэсэгчлэн хувирсан бүсийн аустенит)
function hvHaz(s, t85, gf = 1, Cx) {
  const C = Cx ?? s.C, Cp = C <= 0.3 ? C : C / 6 + 0.25;
  const hvM = 884 * C * (1 - 0.3 * C * C) + 294;
  const ce2 = C + s.Si / 24 + s.Mn / 5 + s.Cu / 10 + s.Ni / 18 + s.Cr / 5 + s.Mo / 2.5 + s.V / 5 + s.Nb / 3;
  const hvB = 145 + 130 * Math.tanh(2.65 * ce2 - 0.69);
  const ce1 = Cp + s.Si / 24 + s.Mn / 6 + s.Cu / 15 + s.Ni / 12 + s.Cr * (1 - 0.16 * Math.sqrt(s.Cr)) / 8 + s.Mo / 4;
  const ce3 = Cp + s.Mn / 3.6 + s.Cu / 20 + s.Ni / 9 + s.Cr / 5 + s.Mo / 4;
  const tM = Math.pow(10, 10.6 * ce1 - 4.8) * gf, tB = Math.max(tM * 3, Math.pow(10, 2.69 * ce3 + 0.321) * gf);
  const x = 4 * Math.log10(Math.max(0.1, t85) / tM) / Math.log10(tB / tM) - 2;
  return { hv: (hvM + hvB) / 2 - (hvM - hvB) / Math.PI * Math.atan(x), hvM, hvB, tM, tB };
}
// t₈/₅ (EN 1011-2, D хавсралт): Q — кЖ/мм, d — мм, T0 — °C; F2, F3 — холбоосын хэлбэрийн коэффициент
function t85(Q, d, T0, F2 = 1, F3 = 1) {
  const T = Math.min(T0, 400), a5 = 1 / (500 - T), a8 = 1 / (800 - T);
  const t3 = (6700 - 5 * T) * Q * (a5 - a8) * F3, t2 = (4300 - 4.3 * T) * 1e5 * Q * Q / (d * d) * (a5 * a5 - a8 * a8) * F2;
  const dt = Math.sqrt((4300 - 4.3 * T) * 1e5 * Q * (a5 * a5 - a8 * a8) / ((6700 - 5 * T) * (a5 - a8)));
  return d >= dt ? { t: t3, reg: "3D", t2, t3, dt } : { t: t2, reg: "2D", t2, t3, dt };
}
// EN 1011-2, C хавсралт (B арга): T_p = 697·CET + 160·tanh(d/35) + 62·HD^0.35 + (53·CET − 32)·Q − 328
const HDV = { A: 20, B: 15, C: 10, D: 5, E: 3 };
const tpEN = (cet, d, hd, Q) => 697 * cet + 160 * Math.tanh(d / 35) + 62 * Math.pow(hd, 0.35) + (53 * cet - 32) * Q - 328;
// ISO 4063 процесс: k — дулааны үр ашиг (EN 1011-1), u0 + ku·I — EN 60974-1 ердийн ачааллын хүчдэл, dep — хуримтлал кг/(ц·А),
// wmax — нэг дамжлагын хамгийн их өргөн, hmax — дамжлагын хамгийн их зузаан, мм (сургалтын)
const PROC = {
  p111: { n: "111 Гар нуман (E7018)", k: 0.8, u0: 20, ku: 0.04, du: 3, dep: 0.0095, wmax: 12, hmax: 5, I: [70, 230], hd: "D" },
  p135: { n: "135 MAG цул утас Ø1.2", k: 0.8, u0: 14, ku: 0.05, du: 3, dep: 0.016, wmax: 14, hmax: 6, I: [90, 350], hd: "D" },
  p136: { n: "136 MAG гуурсан утас (FCAW)", k: 0.8, u0: 14, ku: 0.05, du: 3, dep: 0.019, wmax: 14, hmax: 6, I: [120, 320], hd: "C" },
  p121: { n: "121 Флюсын доорх (SAW) Ø4", k: 1.0, u0: 20, ku: 0.02, du: 4, dep: 0.015, wmax: 20, hmax: 10, I: [350, 800], hd: "D" },
  p141: { n: "141 TIG нэмэлт утастай", k: 0.6, u0: 10, ku: 0.04, du: 2, dep: 0.0045, wmax: 9, hmax: 3.5, I: [70, 250], hd: "E" },
};
const PALP = ["#c9a46c", "#8fa9c6", "#bf8e8e", "#93b78b", "#b6a3d3", "#cdb978", "#84b6b4", "#c79c7b", "#a3a8d6", "#b2c48a"];

const M = {};

/* ======================= wps — WPS/PQR: дулааны оруулга, урьдчилсан халаалт, дамжлагын төлөвлөлт ======================= */
M.wps = (X) => {
  const P = X.p;
  const ST = () => STEEL[P.steel] || STEEL.s355, PR = () => PROC[P.proc] || PROC.p135, tP = () => +P.t || 20, FIL = () => P.joint === "fil", aF = () => +P.a || 5;
  const LEN = 300, GAP = 2, RF = 1.5, TA = Math.tan(30 * D2R), NU = 181, S2 = Math.SQRT2, TOPY = 0.12, TAMB = 20;
  const cur = new Float32Array(NU), flo = new Float32Array(NU), tgt = new Float32Array(NU), nw = new Float32Array(NU);
  let u0 = -20, du = 0.25, capB = 14, hr = 2;
  const uAt = (i) => u0 + i * du, mapP = (u, v) => FIL() ? [(u + v) / S2, (v - u) / S2] : [u, v];
  // ховлын профайл (u — хөндлөн, v — ёроолоос дээш): flo — ёроол ба хана, tgt — зорилтот гадаргуу (нүүрний овгортой)
  function prof() {
    const t = tP();
    if (FIL()) { const h = aF(); capB = h * 2; hr = 0.5 + 0.06 * capB; const U = h * 1.35; u0 = -U; du = 2 * U / (NU - 1);
      for (let i = 0; i < NU; i++) { const u = uAt(i); flo[i] = Math.abs(u); tgt[i] = Math.abs(u) < h ? Math.max(flo[i], h + hr * (1 - (u / h) ** 2)) : flo[i]; } }
    else { const top = GAP / 2 + (t - RF) * TA, Wc = 2 * top + 3; capB = Wc; hr = 0.8 + 0.06 * Wc; const U = Wc / 2 + 4; u0 = -U; du = 2 * U / (NU - 1);
      for (let i = 0; i < NU; i++) { const u = uAt(i), a = Math.abs(u); flo[i] = a < GAP / 2 ? -1.4 : a < top ? RF + (a - GAP / 2) / TA : t; tgt[i] = a < Wc / 2 ? Math.max(flo[i], t + hr * (1 - (2 * u / Wc) ** 2)) : flo[i]; } }
    cur.set(flo);
  }
  const reqA = () => { let s = 0; for (let i = 0; i < NU; i++) s += Math.max(0, tgt[i] - flo[i]) * du; return s; };
  const fillPct = () => { let s = 0; for (let i = 0; i < NU; i++) s += Math.max(0, Math.min(cur[i], tgt[i]) - flo[i]) * du; return 100 * s / Math.max(1, reqA()); };
  const maxDef = () => { let m = 0; for (let i = 0; i < NU; i++) m = Math.max(m, tgt[i] - cur[i]); return m; };
  // дараагийн дамжлагын байрлал: хамгийн их дутагдалтай цэгийн эргэн тойрон дахь «хөндий»
  function nextBead() {
    const wmax = PR().wmax; let im = -1, dm = 0.3;
    for (let i = 0; i < NU; i++) { const d = tgt[i] - cur[i]; if (d > dm) { dm = d; im = i; } }
    if (im < 0) return null;
    const lv = cur[im] + 1.2; let a = im, b = im;
    while (a > 0 && cur[a - 1] < lv && tgt[a - 1] - cur[a - 1] > 0.05) a--;
    while (b < NU - 1 && cur[b + 1] < lv && tgt[b + 1] - cur[b + 1] > 0.05) b++;
    const ul = uAt(a), ur = uAt(b), wo = ur - ul;
    return wo <= wmax ? { c: (ul + ur) / 2, w: wo + 1.6 } : { c: ul + wmax / 2 - 0.4, w: wmax };
  }
  // «ус дүүргэх»: L түвшинг хоёр хуваах аргаар олж, A талбайтай дамжлагыг байрлуулна → огтлолын олон өнцөгт (x, y мм)
  function deposit(c, w, A) {
    const hb = 0.12 * w, i0 = Math.max(0, Math.floor((c - w / 2 - u0) / du)), i1 = Math.min(NU - 1, Math.ceil((c + w / 2 - u0) / du));
    const ar = (Lv) => { let s = 0; for (let i = i0; i <= i1; i++) { const q = (uAt(i) - c) / (w / 2); if (Math.abs(q) > 1) continue; const y = Lv + hb * (1 - q * q); if (y > cur[i]) s += (y - cur[i]) * du; } return s; };
    let lo = -10, hi = 140; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (ar(m) < A) lo = m; else hi = m; }
    const Lv = (lo + hi) / 2; nw.set(cur); let th = 0;
    for (let i = i0; i <= i1; i++) { const q = (uAt(i) - c) / (w / 2); if (Math.abs(q) > 1) continue; nw[i] = Math.max(cur[i], Lv + hb * (1 - q * q)); th = Math.max(th, nw[i] - cur[i]); }
    let a = -1, b = -1; for (let i = 0; i < NU; i++) if (nw[i] > cur[i] + 1e-3) { if (a < 0) a = i; b = i; }
    if (a < 0) return null;
    a = Math.max(0, a - 1); b = Math.min(NU - 1, b + 1);
    const pts = []; for (let i = a; i <= b; i += 2) pts.push(mapP(uAt(i), nw[i])); if ((b - a) % 2) pts.push(mapP(uAt(b), nw[b]));
    for (let i = b; i >= a; i -= 2) pts.push(mapP(uAt(i), cur[i])); if ((b - a) % 2) pts.push(mapP(uAt(a), cur[a]));
    cur.set(nw); return { pts, th };
  }
  // ---- загвар ----
  const Uconv = (I, pr) => (pr || PR()).u0 + (pr || PR()).ku * I;
  const qOf = (U, I, v, pr) => (pr || PR()).k * U * I / (1000 * Math.max(0.1, v));       // кЖ/мм
  const adOf = (I, v, pr) => (pr || PR()).dep * I / (3600 * 7.85e-6 * Math.max(0.1, v));  // хуримтлагдсан огтлол, мм²
  const FF = () => FIL() ? [0.56, 0.67] : [0.9, 0.9];
  const Cth = () => (FIL() ? 84000 : 72000) * tP() * 7.85e-6 * 480;                        // хавтангийн дулаан багтаамж, Ж/К
  const area = () => FIL() ? 0.2 : 0.16;                                                    // дулаан алдах гадаргуу, м²
  const hdV = () => HDV[P.hd] || 5;
  const tpReq = (Q) => tpEN(ceCET(ST()), tP(), hdV(), clamp(Q, 0.5, 4));
  // AWS D1.1 (2020, хүснэгт 5.11) хамгийн бага урьдчилсан халаалт — B/C/D ангилал, °C (t ≤ 20 / ≤ 38 / ≤ 65 / > 65 мм), сургалтын хялбарчлал.
  // B ангилал t ≤ 20 мм: 0 °C — халаалт шаардлагагүй, гэхдээ суурь металл 0 °C-ээс хүйтэн бол ≥ 20 °C хүртэл халаана (хүснэгтийн тэмдэглэл)
  const awsMin = () => { const t = tP(), c = ST().aws;
    if (c === "B") return t <= 20 ? 0 : t <= 38 ? 10 : t <= 65 ? 65 : 110;
    if (c === "C") return t <= 20 ? 10 : t <= 38 ? 65 : t <= 65 ? 110 : 150;
    return t <= 20 ? 10 : t <= 38 ? 50 : t <= 65 ? 80 : 110; };
  const awsTxt = () => { const a = awsMin(); return a > 0 ? `≥ ${a} °C` : "0 °C — халаалт шаардлагагүй (суурь металл < 0 °C бол ≥ 20 °C)"; };
  const qRange = (t) => t <= 3 ? [0.7 * t, 1.3 * t] : t <= 12 ? [3, 2 * t] : [0.5 * t, 2 * t];

  /* ---- 3D ---- */
  const tab = table(X, 4.4, 2.9); X.add(tab.g, 0, 0, 0);
  const plM = own(X, "#7b838d", { m: 0.55, r: 0.45 }), bvM = own(X, "#b9c0c8", { m: 0.55, r: 0.35 }); plM.userData.shared = bvM.userData.shared = true;
  let spec = null, mats = null;
  const passes = [];   // {pr, U, I, v, Q, A, c, w, Ts, t, reg, hv, f, pts, th, mesh, prev}
  function plates() {
    if (spec) kill(spec); passes.forEach((p) => (p.mesh = null));
    spec = new T.Group(); X.add(spec, 0, TOPY, 0); const t = tP();
    const mk = (S, tag) => { const g = new T.ExtrudeGeometry(S, { depth: LEN, bevelEnabled: false }); g.translate(0, 0, -LEN / 2); g.scale(MM, MM, MM); const m = new T.Mesh(g, [bvM, plM]); m.castShadow = m.receiveShadow = true; spec.add(m); X.tag(m, tag); return m; };
    if (FIL()) {
      const fS = new T.Shape(); fS.moveTo(-60, -t); fS.lineTo(110, -t); fS.lineTo(110, 0); fS.lineTo(-60, 0); fS.closePath(); mk(fS, `Суурь хавтан (фланц) ${ST().n}, ${t} мм`);
      const wS = new T.Shape(); wS.moveTo(-t, 0); wS.lineTo(0, 0); wS.lineTo(0, 110); wS.lineTo(-t, 110); wS.closePath(); mk(wS, `Босоо хавтан (хана) ${t} мм — булангийн оёдол a${aF()}`);
      spec.position.y = TOPY + t * MM;
    } else {
      const top = GAP / 2 + (t - RF) * TA;
      [-1, 1].forEach((s) => { const S = new T.Shape(); S.moveTo(s * 120, 0); S.lineTo(s * GAP / 2, 0); S.lineTo(s * GAP / 2, RF); S.lineTo(s * top, t); S.lineTo(s * 120, t); S.closePath(); mk(S, `Сорилын хавтан ${ST().n}, ${t} мм — V 60°, мохоо ${RF} мм, завсар ${GAP} мм (ISO 9692-1)`); });
      [-1, 1].forEach((s) => { const b = X.box(0.4, 0.06, 3.2, "#475569", { m: 0.5 }); b.position.set(s * 0.9, -0.06, 0); spec.add(b); });
      spec.position.y = TOPY + 0.06;
    }
    // халаах дэвсгэр (керамик, 2 ш) — гагнаасаас ≥ 75 мм зайд; температур хэмжих цэг (ISO 13916: A = 4t, ≤ 50 мм)
    const yt = spec.position.y + (FIL() ? 0.002 : t * MM + 0.002);
    if (FIL()) { pads[0].position.set(0.75, yt, -0.75); pads[1].position.set(0.75, yt, 0.75); pads.forEach((m) => (m.scale.z = 0.62)); }
    else { pads[0].position.set(-0.85, yt, 0); pads[1].position.set(0.85, yt, 0); pads.forEach((m) => (m.scale.z = 1)); }
    const A = Math.min(50, 4 * t), xm = FIL() ? A + 6 : GAP / 2 + (t - RF) * TA + A;
    probe.position.set(xm * MM, yt, 1.0);
  }
  const [pcv, pc] = canvas(256, 128); pc.fillStyle = "#3b2f2a"; pc.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { pc.fillStyle = "#d9cbb3"; rr(pc, i * 16 + 2, j * 16 + 2, 12, 12, 3); pc.fill(); }
  const padTex = ctex(pcv), padM = own(X, "#ffffff", { r: 0.8, map: padTex, e: "#ff5a1a", ei: 0 }), padG = new T.BoxGeometry(0.5, 0.025, 2.2); padG.translate(0, 0.0125, 0);
  const pads = [0, 1].map(() => { const m = new T.Mesh(padG, padM); X.g.add(m); X.tag(m, "Керамик халаах дэвсгэр 2.7 кВт (60 В) — урьдчилсан ба давхарга хоорондын халаалт; термопараар хянана"); return m; });
  const probe = new T.Group(); X.g.add(probe); { const tip = X.cyl(0.02, 0.02, 0.35, "#e5e7eb", { m: 0.8 }); probe.add(tip); const hd = X.cyl(0.05, 0.05, 0.25, "#f59e0b"); hd.position.y = 0.35; probe.add(hd); }
  X.tag(probe, "Контакт термометрийн мэдрэгч: ISO 13916 — гагнаасын ирмэгээс A = 4t (≤ 50 мм) зайд хэмжинэ");
  const ctrl = X.device({ w: 1.1, h: 0.9, d: 1.0, color: "#1f2937", screen: { w: 0.8, h: 0.34, y: 0.62, px: 300, bg: "#140c06", fg: "#ffb86b" }, knobs: [[-0.25, 0.22], [0.25, 0.22]], label: "PREHEAT 6" });
  X.add(ctrl.g, -2.9, 0, 0.6, 0.5); X.tag(ctrl.g, "Халаалтын удирдлага: дэвсгэрийн чадал, термопарын хяналт (тохируулсан T₀ ± 3 °C)");
  X.add(X.tube([[-2.5, 0.3, 0.6], [-1.9, 0.1, 0.8], [-1.2, 0.15, 0.6], [-0.85, 0.3, 0.2]], 0.025, "#7f1d1d"));
  const src = X.device({ w: 1.3, h: 1.05, d: 1.6, color: "#0f4c81", screen: { w: 0.9, h: 0.38, y: 0.74, px: 320, bg: "#06140c", fg: "#7dffb2" }, knobs: [[-0.32, 0.3], [0.32, 0.3]], label: "MULTI 500" });
  X.add(src.g, 3.0, 0, -0.7, -0.5); X.tag(src.g, "Олон процессын тэжээл үүсгүүр (CC/CV) — U, I-ийн бодит утгыг бүртгэнэ (ISO 17662 калибровк)");
  X.add(X.tube([[2.6, 0.5, -0.2], [2.0, 0.1, 0.6], [1.0, 0.12, 1.2], [0.3, 0.6, 1.6]], 0.035, "#111827"));
  const wpsB = board(X, 2.7, 1.98, { px: 1024, y: 0.3, bg: "#fbfaf5" }); X.add(wpsB.g, -1.45, 0, -1.85, 0.12); X.tag(wpsB.g, "WPS хуудас (ISO 15609-1): холбоос, дамжлагын хүснэгт, урьдчилсан халаалт, батлагдах муж");
  const thB = board(X, 2.5, 1.66, { px: 1024, y: 0.3 }); X.add(thB.g, 1.55, 0, -1.85, -0.12); X.tag(thB.g, "Дулааны тооцоо: t₈/₅–Q (EN 1011-2), HV–t₈/₅ (Юриока), хавтангийн температур");
  X.label("WPS хуудас", [-1.45, 2.55, -1.85]); X.label("Дулааны тооцоо", [1.55, 2.2, -1.85]); X.label("Халаалтын удирдлага", [-2.9, 1.25, 0.6]);
  const lblS = X.label("", [0, 1.0, 1.4], { cls: "big" }); lblS.show(false);
  // горелк ба нум
  const torch = new T.Group(); X.g.add(torch);
  const tb = X.cyl(0.07, 0.05, 0.9, "#1f2937", { r: 0.4 }); tb.position.y = 0.12; torch.add(tb); const nz = X.cyl(0.05, 0.035, 0.14, "#b87333", { m: 0.85, r: 0.3 }); torch.add(nz);
  torch.rotation.x = -0.25; torch.visible = false;
  const hTex = haloTex(), hal = halo(X, hTex, "#dbe6ff"); hal.visible = false;
  const light = new T.PointLight(X.col("#dbe6ff"), 0, 5, 2); X.g.add(light);
  const SP = particles(X, isLow() ? 300 : 900, {});

  /* ---- төлөв ---- */
  let st = "idle", prog = 0, cp = null, Tpl = TAMB, heat = false, hOn = false, acc = 0, tArc = 0, tAll = 0, waitT = 0, evalR = null, seed = mkSeed(), RV = rng(seed);
  const g8 = gate(6), g4 = gate(4), g2 = gate(2); let keyT = "", keyW = "";
  function drawAll() { wpsB.scr.set(paintW); thB.scr.set(paintT); keyT = keyW = ""; }
  function rebuild() {
    prof(); const keep = passes.splice(0); plates(); for (const p of keep) { const r = placePass(p); if (!r) break; }
    chartPasses(); drawAll();
  }
  // дамжлагыг геометрт байрлуулна (дахин тоглуулахад ч)
  function placePass(p) {
    p.prev = cur.slice(); const d = deposit(p.c, p.w, p.A); if (!d) { cur.set(p.prev); return null; }
    p.pts = d.pts; p.th = d.th; passes.push(p);
    let sx = 0, sy = 0; d.pts.forEach(([x, y]) => { sx += x; sy += y; }); p.cx = sx / d.pts.length; p.cy = sy / d.pts.length;
    const S = new T.Shape(); d.pts.forEach(([x, y], i) => (i ? S.lineTo(x, y) : S.moveTo(x, y))); S.closePath();
    const g = new T.ExtrudeGeometry(S, { depth: LEN, bevelEnabled: false }); g.scale(MM, MM, MM);
    const cm = own(X, PALP[(passes.length - 1) % PALP.length], { r: 0.5, m: 0.35 }), sm2 = own(X, "#9aa2ab", { r: 0.4, m: 0.65, e: "#ff6a1a", ei: 0 });
    const m = new T.Mesh(g, [cm, sm2]); m.position.z = -LEN / 2 * MM; m.castShadow = true; spec.add(m); p.mesh = m; p.heat = 0;
    X.tag(m, `Дамжлага ${passes.length}: ${PROC[p.pr]?.n || ""}, ${nf(p.U, 1)} В, ${p.I} А, ${nf(p.v, 1)} мм/с → Q = ${nf(p.Q, 2)} кЖ/мм, A = ${nf(p.A, 0)} мм²`);
    return p;
  }
  function popPass() { const p = passes.pop(); if (!p) return null; if (p.prev) cur.set(p.prev); if (p.mesh) { p.mesh.geometry.dispose(); [].concat(p.mesh.material).forEach((mm) => mm.dispose()); spec.remove(p.mesh); } return p; }
  function evalPass(p) {
    const s = ST(), [F2, F3] = FF(), r = t85(p.Q, tP(), p.Ts, F2, F3), h = hvHaz(s, r.t).hv, pr = PROC[p.pr] || PR();
    p.t = r.t; p.reg = r.reg; p.hv = h; p.tp = tpReq(p.Q); let f = 0;
    if (p.Ts < p.tp - 5) f |= 1; if (p.Ts < +P.T0 - 5) f |= 2; if (p.Ts > +P.Ti + 5) f |= 4; if (Math.abs(p.U - Uconv(p.I, pr)) > pr.du) f |= 8;
    if (p.I < pr.I[0] || p.I > pr.I[1]) f |= 16; if (p.Q < 0.5 || p.Q > 4) f |= 32; if (h > s.hvL) f |= 64; if (r.t > s.tmax) f |= 128; if ((p.th || 0) > pr.hmax) f |= 256;
    p.f = f; return p;
  }
  const FN = [[1, "T_эхл < T_p (EN 1011-2)"], [2, "T_эхл < WPS-ийн T₀"], [4, "давхарга хоорондын T хэтэрсэн"], [8, "U ажлын цэгээс гадуур"], [16, "I процессын мужаас гадуур"], [32, "Q 0.5–4 кЖ/мм-ээс гадуур"], [64, "HV_max хэтэрсэн"], [128, "t₈/₅ хэт урт (цохилтын тэсвэр)"], [256, "дамжлага хэт зузаан"]];
  const fTxt = (f) => FN.filter(([b]) => f & b).map(([, s]) => s).join("; ") || "OK";
  function chartPasses() {
    X.plotClear();
    passes.forEach((p, i) => { X.plot(0, i + 1, +(p.Q * 10).toFixed(2)); X.plot(1, i + 1, +p.t.toFixed(2)); X.plot(2, i + 1, +(p.hv / 10).toFixed(1)); X.plot(3, i + 1, +(p.Ts / 10).toFixed(1)); });
  }
  function startPass() {
    if (st === "weld") { X.note("Дамжлага гагнагдаж байна — дуусахыг хүлээ", true); return; }
    const b = nextBead(); if (!b) { X.note("Холбоос бүрэн дүүрсэн — «WPS/PQR үнэлэх»", false); return; }
    const pr = PR(), U = +P.U, I = +P.I, v = +P.v, Q = qOf(U, I, v), A = adOf(I, v);
    cp = evalPass({ pr: P.proc, U, I, v, Q, A, c: b.c, w: b.w, Ts: Tpl });
    if (!placePass(cp)) { cp = null; X.note("Дамжлага байрлуулж чадсангүй", true); return; }
    evalPass(cp); st = "weld"; prog = 0; evalR = null; X.result(null);
    if (cp.f & 3) X.note(`Анхаар: хавтангийн T = ${nf(Tpl, 0)} °C < шаардлагатай ${nf(Math.max(cp.tp, +P.T0), 0)} °C — урьдчилсан халаалт хангалтгүй (устөрөгчийн хүйтэн хагарал)`, true);
    if (cp.f & 4) X.note(`Давхарга хоорондын T = ${nf(Tpl, 0)} °C > ${P.Ti} °C — хөргөж хүлээ (цохилтын тэсвэр буурна)`, true);
    if (cp.f & 8) X.note(`U = ${nf(U, 1)} В — ажлын цэгээс хол (EN 60974-1: ≈ ${nf(Uconv(I), 1)} В)`, true);
    X.step(passes.length === 1 ? 3 : 4); acts();
  }
  function endPass() {
    st = "idle"; const p = cp; cp = null; if (!p) return; p.mesh.scale.z = 1; p.heat = 1;
    X.row([String(passes.length), PROC[p.pr]?.n.split(" ")[0] || "", nf(p.U, 1), String(p.I), nf(p.v, 1), nf(p.Q, 2), nf(p.A, 0), nf(p.Ts, 0), `${nf(p.t, 1)} (${p.reg})`, nf(p.hv, 0), fTxt(p.f)]);
    chartPasses(); acts(); drawAll();
    if (!nextBead()) X.note("Холбоос дүүрлээ — «WPS/PQR үнэлэх»");
  }
  function thermStep(h) {
    const hA = (12 + 0.08 * Math.max(0, Tpl - TAMB)) * area(); let Pw = -hA * (Tpl - TAMB);
    if (heat) { if (Tpl < +P.T0 - 3) hOn = true; else if (Tpl > +P.T0 + 3) hOn = false; if (hOn) Pw += 5400; } else hOn = false;
    if (st === "weld" && cp) Pw += (PROC[cp.pr] || PR()).k * cp.U * cp.I;
    Tpl = fin(Tpl + Pw * h / Cth(), TAMB);
  }
  function waitCool() {
    if (st === "weld") { X.note("Дамжлага дуусаагүй байна", true); return; }
    const tgtT = Math.max(TAMB + 3, heat ? Math.min(+P.Ti - 10, +P.T0 + 4) : +P.Ti - 10);
    if (Tpl <= tgtT + 0.5) { X.note(`T = ${nf(Tpl, 0)} °C ≤ ${nf(tgtT, 0)} °C — хүлээх шаардлагагүй`); return; }
    let s = 0; while (Tpl > tgtT && s < 7200) { thermStep(1); s++; }
    waitT += s; tAll += s; X.note(`Хөргөлт: ${nf(s / 60, 1)} мин хүлээж T = ${nf(Tpl, 0)} °C боллоо${heat && +P.Ti < +P.T0 ? " (анхаар: T_давх.max < T₀ — зөрчилтэй WPS)" : ""}`); X.step(4); drawAll();
  }
  function evaluate() {
    if (!passes.length) { X.note("Дамжлага алга — эхлээд гагна", true); return; }
    if (st === "weld") { X.note("Дамжлага дуусаагүй байна", true); return; }
    const s = ST(), t = tP(), md = maxDef(), filled = md <= 0.35; let over = 0; for (let i = 0; i < NU; i++) over = Math.max(over, cur[i] - Math.max(flo[i], FIL() ? aF() : t));
    const lim502 = FIL() ? Math.min(3, 1 + 0.1 * capB) : Math.min(5, 1 + 0.1 * capB);
    const hvMax = Math.max(...passes.map((p) => p.hv)), tMax = Math.max(...passes.map((p) => p.t)), tMin = Math.min(...passes.map((p) => p.t));
    const qMax = Math.max(...passes.map((p) => p.Q)), qMin = Math.min(...passes.map((p) => p.Q)), tsMin = Math.min(...passes.map((p) => p.Ts)), tsMax = Math.max(...passes.map((p) => p.Ts));
    const tpMax = Math.max(...passes.map((p) => p.tp)), allF = passes.reduce((a, p) => a | p.f, 0);
    const pen = [];
    if (!filled) pen.push([25, `холбоос дүүрээгүй (${nf(fillPct(), 0)} %)`]);
    if (over > lim502 + 0.2) pen.push([10, `нүүрний овгор ${nf(over, 1)} мм > ${nf(lim502, 1)} мм (ISO 5817 B)`]);
    if (allF & 1) pen.push([20, `урьдчилсан халаалт EN 1011-2-ийн ${nf(tpMax, 0)} °C-аас бага`]);
    if (allF & 2) pen.push([5, "WPS-ийн T₀ мөрдөгдөөгүй"]);
    if (allF & 4) pen.push([10, `давхарга хоорондын T ${nf(tsMax, 0)} °C > ${P.Ti} °C`]);
    if (+P.Ti > s.Ti) pen.push([10, `T_давх.max = ${P.Ti} °C > ${s.Ti} °C (${s.n}-д зөвлөх)`]);
    if (allF & 64) pen.push([20, `HV_max ≈ ${nf(hvMax, 0)} > ${s.hvL} HV10 (ISO 15614-1)`]);
    if (allF & 128) pen.push([10, `t₈/₅ ≈ ${nf(tMax, 1)} с > ${s.tmax} с`]);
    if (allF & 8) pen.push([5, "ажлын цэгээс гадуурх U"]); if (allF & 16) pen.push([5, "процессын гүйдлийн мужаас гадуур"]); if (allF & 256) pen.push([10, "хэт зузаан дамжлага"]);
    if (P.proc === "p141" && P.hd !== "E") pen.push([3, "TIG-д HD E (≤ 3 мл/100 г) хүлээн зөвшөөрөгдөнө"]);
    const score = Math.round(clamp(100 - pen.reduce((a, [p]) => a + p, 0), 0, 100)), rg = qRange(t);
    evalR = { score, hvMax, tMax, tMin, qMin, qMax, tsMin, tsMax, rg, filled };
    X.result(`<b>WPS/PQR үнэлгээ — ${score}/100.</b> ${passes.length} дамжлага, Q = ${nf(qMin, 2)}–${nf(qMax, 2)} кЖ/мм, t₈/₅ = ${nf(tMin, 1)}–${nf(tMax, 1)} с, HV_max ≈ ${nf(hvMax, 0)} (хязгаар ${s.hvL}), T_эхл = ${nf(tsMin, 0)}–${nf(tsMax, 0)} °C (EN 1011-2: T_p ≥ ${nf(Math.max(0, tpMax), 0)} °C; AWS D1.1: ${awsTxt()}). ` +
      (pen.length ? `Зөрчил: ${pen.map(([, m]) => m).join("; ")}. ` : "Зөрчилгүй — PQR сорил (ISO 15614-1: VT, RT/UT, суналт, нугалалт, цохилт, макро, HV10) хийхэд бэлэн. ") +
      `<br><b>Батлагдах муж (ISO 15614-1):</b> зузаан ${nf(rg[0], 0)}–${nf(rg[1], 0)} мм; Q ${nf(qMin * 0.75, 2)}–${nf(qMax * 1.25, 2)} кЖ/мм (±25 %); урьдчилсан халаалт ≥ ${nf(tsMin, 0)} °C; T_давх ≤ ${nf(tsMax, 0)} °C; бүлэг ${s.g} (ISO/TR 15608).`);
    X.step(5); drawAll(); acts();
  }
  function acts() { X.act("heat", { n: heat ? "Халаалт: унтраах" : "Урьдчилсан халаалт асаах", on: heat }); X.act("pass", { n: st === "weld" ? "Гагнаж байна…" : `Дамжлага ${passes.length + 1} гагнах`, disabled: false }); }
  function newJoint() { st = "idle"; cp = null; Tpl = TAMB; heat = false; hOn = false; tArc = tAll = waitT = 0; evalR = null; passes.length = 0; X.clearRows(); X.result(null); rebuild(); acts(); }

  /* ---- канвас: WPS хуудас ---- */
  function sketch(c, x0, y0, w, h) {
    const t = tP(), fil = FIL(), xs = fil ? [-t - 6, aF() * 2 + 10] : [-(GAP / 2 + (t - RF) * TA) - 10, GAP / 2 + (t - RF) * TA + 10], ys = fil ? [-t, aF() * 2 + 10] : [-3, t + hr + 3];
    const sc = Math.min(w / (xs[1] - xs[0]), h / (ys[1] - ys[0])), ox = x0 + (w - (xs[1] - xs[0]) * sc) / 2 - xs[0] * sc, oy = y0 + h - (h - (ys[1] - ys[0]) * sc) / 2 + ys[0] * sc;
    const PX = (x) => ox + x * sc, PY = (y) => oy - y * sc;
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.fillStyle = "#cbd5e1"; c.strokeStyle = "#334155"; c.lineWidth = 2;
    const poly = (pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(PX(x), PY(y)) : c.moveTo(PX(x), PY(y)))); c.closePath(); c.fill(); c.stroke(); };
    if (fil) { poly([[-80, -t], [200, -t], [200, 0], [-80, 0]]); poly([[-t, 0], [0, 0], [0, 200], [-t, 200]]); }
    else { const top = GAP / 2 + (t - RF) * TA; [-1, 1].forEach((s) => poly([[s * 200, 0], [s * GAP / 2, 0], [s * GAP / 2, RF], [s * top, t], [s * 200, t]])); }
    c.lineWidth = 1.2;
    passes.forEach((p, i) => { c.fillStyle = PALP[i % PALP.length]; c.strokeStyle = "#1e293b"; poly(p.pts); });
    passes.forEach((p, i) => { let sx = 0, sy = 0; p.pts.forEach(([x, y]) => { sx += x; sy += y; }); const n = p.pts.length || 1; txt(c, String(i + 1), PX(sx / n), PY(sy / n), { f: F(Math.max(16, Math.min(22, sc * 2.2)), 800), a: "center", c: "#0f172a" }); });
    c.restore(); c.strokeStyle = "#94a3b8"; c.strokeRect(x0, y0, w, h);
    txt(c, fil ? `T холбоос, булангийн a${aF()} (z ≈ ${nf(aF() * S2, 1)} мм)` : `BW, V 60°, c ${RF}, g ${GAP} мм`, x0 + 8, y0 + h - 16, { f: F(17, 700), c: "#334155" });
  }
  function paintW(c, W, H) {
    const s = ST(), pr = PR(), t = tP();
    c.fillStyle = "#fbfaf5"; c.fillRect(0, 0, W, H); c.strokeStyle = "#1e293b"; c.lineWidth = 2; c.strokeRect(8, 8, W - 16, H - 16);
    txt(c, "ГАГНУУРЫН ТЕХНОЛОГИЙН ЗААВАР (pWPS) · ISO 15609-1", 22, 34, { f: F(26, 800) });
    txt(c, evalR ? `PQR оноо ${evalR.score}/100` : st === "weld" ? "ГАГНАЖ БАЙНА" : "НООРОГ", W - 22, 34, { f: F(20, 800), a: "right", c: evalR ? (evalR.score >= 80 ? "#15803d" : "#b91c1c") : "#64748b" });
    c.fillStyle = "#1e293b"; c.fillRect(22, 54, W - 44, 2);
    txt(c, `Үндсэн металл: ${s.n} · t = ${t} мм · CE(IIW) = ${nf(ceIIW(s), 2)} · CET = ${nf(ceCET(s), 2)}`, 22, 76, { f: F(19, 700) });
    txt(c, `Процесс: ${pr.n} · ${FIL() ? `FW, T холбоос a${aF()}` : "BW, нэг талын V 60°"} · байрлал PA · HD ${P.hd} (${hdV()} мл/100 г)`, 22, 104, { f: F(19, 700) });
    const q = qOf(+P.U, +P.I, +P.v), tp = tpReq(q);
    txt(c, `Урьдчилсан халаалт ≥ ${P.T0} °C (EN 1011-2: ${nf(Math.max(0, tp), 0)} °C; AWS D1.1: ${awsMin() > 0 ? `${awsMin()} °C` : "шаардлагагүй"}) · T_давх ≤ ${P.Ti} °C`, 22, 132, { f: F(19, 700), c: +P.T0 + 5 < tp ? "#b91c1c" : "#0f172a" });
    sketch(c, 22, 150, 400, 330);
    // дамжлагын хүснэгт
    const cx = [440, 486, 600, 668, 740, 820, 892, 964], hd = ["№", "Процесс", "I, А", "U, В", "v, мм/с", "Q", "T_эхл", "HV"];
    c.fillStyle = "#e2e8f0"; c.fillRect(436, 150, W - 458, 30); hd.forEach((s2, i) => txt(c, s2, cx[i], 165, { f: F(17, 800), c: "#1e293b" }));
    const nmax = 11, off = Math.max(0, passes.length - nmax);
    passes.slice(off).forEach((p, k) => { const y = 196 + k * 27, i = k + off; c.fillStyle = i % 2 ? "#f8fafc" : "#ffffff"; c.fillRect(436, y - 13, W - 458, 27);
      const bad = p.f & (1 | 4 | 64 | 128 | 256);
      [String(i + 1), (PROC[p.pr]?.n || "").split(" ")[0], String(p.I), nf(p.U, 1), nf(p.v, 1), nf(p.Q, 2), nf(p.Ts, 0), nf(p.hv, 0)].forEach((v, j) => txt(c, v, cx[j], y, { f: F(17, 600), c: j === 7 && p.f & 64 ? "#b91c1c" : j === 6 && p.f & 5 ? "#b91c1c" : bad && j === 0 ? "#b91c1c" : "#0f172a" })); });
    if (!passes.length) txt(c, "Дамжлага төлөвлөөгүй — «Дамжлага гагнах»", 446, 214, { f: F(18, 600), c: "#64748b" });
    const rg = qRange(t), by = H - 96; c.fillStyle = "#1e293b"; c.fillRect(22, by - 14, W - 44, 2);
    const nb = nextBead();
    txt(c, `Дүүргэлт ${nf(fillPct(), 0)} % · дамжлага ${passes.length}${nb ? ` · дараагийнх: x ≈ ${nf(nb.c, 1)} мм, өргөн ${nf(nb.w, 1)} мм` : " · бүрэн"} · A_d = ${nf(adOf(+P.I, +P.v), 1)} мм²`, 22, by + 8, { f: F(18, 700) });
    txt(c, `Батлагдах муж (ISO 15614-1): t ${nf(rg[0], 0)}–${nf(rg[1], 0)} мм · Q ±25 % · бүлэг ${s.g} · HV10 ≤ ${s.hvL}`, 22, by + 38, { f: F(18, 700), c: "#334155" });
    txt(c, `Гагнуурын хугацаа ${nf(tArc / 60, 1)} мин · нийт ${nf(tAll / 60, 1)} мин (хүлээлт ${nf(waitT / 60, 1)})`, 22, by + 66, { f: F(17, 600), c: "#475569" });
  }
  function paintT(c, W, H) {
    const s = ST(), [F2, F3] = FF(), T0 = Math.max(TAMB, Math.min(Tpl, 350)), d = tP();
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    txt(c, `ДУЛААНЫ ТООЦОО · d = ${d} мм · T₀ = ${nf(T0, 0)} °C (хавтан)`, 20, 28, { f: F(24, 800), c: "#93c5fd" });
    const c3 = [], c2 = []; for (let q = 0.3; q <= 4.01; q += 0.1) { const r = t85(q, d, T0, F2, F3); c3.push([q, Math.min(80, r.t3)]); c2.push([q, Math.min(80, r.t2)]); }
    const ymax = Math.max(20, Math.min(80, Math.ceil(Math.max(...c3.map((p) => p[1]), ...passes.map((p) => p.t)) / 10) * 10));
    const g1 = gplot(c, 10, 50, 500, 400, [{ pts: c3, c: "#38bdf8" }, { pts: c2, c: "#f472b6", dash: [8, 6] }], { xr: [0, 4], yr: [0, ymax], xl: "Q, кЖ/мм", yl: "t₈/₅, с", bg: "#111827", fg: "#cbd5e1", grid: "#1f2937", lc: "#e2e8f0" });
    passes.forEach((p) => dot(c, g1.sx(clamp(p.Q, 0, 4)), g1.sy(Math.min(ymax, p.t)), 7, p.f & 64 ? "#f87171" : "#fde68a"));
    const qn = qOf(+P.U, +P.I, +P.v); c.strokeStyle = "#a3e635"; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(g1.sx(clamp(qn, 0, 4)), g1.Y0); c.lineTo(g1.sx(clamp(qn, 0, 4)), g1.Y0 + g1.ph); c.stroke(); c.setLineDash([]);
    txt(c, "— 3D (зузаан)  - - 2D (нимгэн)", 80, 72, { f: F(17, 700), c: "#e2e8f0" });
    const hp = []; for (let tt = 1; tt <= 60; tt += 1) hp.push([tt, hvHaz(s, tt).hv]);
    const g2b = gplot(c, 515, 50, 500, 400, [{ pts: hp, c: "#fb923c" }, { pts: [[0, s.hvL], [60, s.hvL]], c: "#ef4444", w: 2, dash: [6, 5] }, { pts: [[0, 350], [60, 350]], c: "#facc15", w: 1.5, dash: [3, 5] }], { xr: [0, 60], yr: [100, 650], xl: "t₈/₅, с", yl: "HV10 (HAZ)", bg: "#111827", fg: "#cbd5e1", grid: "#1f2937", lc: "#e2e8f0" });
    passes.forEach((p) => dot(c, g2b.sx(Math.min(60, p.t)), g2b.sy(clamp(p.hv, 100, 650)), 7, p.f & 64 ? "#f87171" : "#fde68a"));
    txt(c, `хязгаар ${s.hvL} · 350 (H₂ эрсдэл)`, 600, 72, { f: F(17, 700), c: "#fca5a5" });
    // хавтангийн температур
    const bx = 30, bw = W - 60, by = H - 110, sx = (v) => bx + clamp(v / 400, 0, 1) * bw;
    txt(c, `Хавтан: ${nf(Tpl, 0)} °C · халаалт ${heat ? (hOn ? "АСААЛТТАЙ" : "барьж байна") : "унтраасан"} · T₀ ${P.T0} · T_давх ≤ ${P.Ti} °C`, bx, by - 18, { f: F(19, 700), c: "#e2e8f0" });
    const gr = c.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, "#1d4ed8"); gr.addColorStop(0.35, "#16a34a"); gr.addColorStop(0.7, "#f59e0b"); gr.addColorStop(1, "#dc2626");
    c.fillStyle = "#1e293b"; c.fillRect(bx, by, bw, 30); c.fillStyle = gr; c.fillRect(bx, by, sx(Tpl) - bx, 30);
    c.fillStyle = "#a3e635"; c.fillRect(sx(+P.T0) - 2, by - 6, 4, 42); c.fillStyle = "#f87171"; c.fillRect(sx(+P.Ti) - 2, by - 6, 4, 42);
    const tpn = tpReq(qn); if (tpn > 0) { c.fillStyle = "#38bdf8"; c.fillRect(sx(tpn) - 2, by - 6, 4, 42); }
    for (const v of [0, 100, 200, 300, 400]) txt(c, String(v), sx(v), by + 48, { f: F(16, 600), c: "#94a3b8", a: "center" });
    txt(c, "ногоон — T₀ · цэнхэр — EN 1011-2 T_p · улаан — T_давх.max", bx, H - 18, { f: F(16, 600), c: "#94a3b8" });
  }

  prof();
  const I = {
    title: "WPS боловсруулах: Q = k·U·I/v, CE/CET → урьдчилсан халаалт (EN 1011-2), t₈/₅, HV_max, дамжлагын төлөвлөлт",
    goal: "Өгөгдсөн ган ба зузаанд <b>гагнуурын технологийн заавар (pWPS)</b> боловсруулна: процесс, гүйдэл, хүчдэл, хурдыг ажлын цэгтэй нь тааруулж <b>дулааны оруулга Q</b>-г тооцох, <b>CET</b> ба устөрөгчийн түвшнээс <b>урьдчилсан халаалтыг</b> EN 1011-2-оор тогтоох, дамжлага бүрийн <b>t₈/₅</b> ба HAZ-ын <b>хатуулгийг</b> таамаглах, ховлыг дамжлагаар дүүргэж давхарга хоорондын температурыг хянах. Эцэст нь ISO 15614-1-ийн PQR шаардлага (HV10 хязгаар) ба батлагдах мужаар үнэлнэ.",
    kit: ["Сорилын хавтан 2×120×300 мм (V 60°) эсвэл T холбоос", "Олон процессын тэжээл үүсгүүр (111, 135, 136, 121, 141), калибровктой U/I хэмжигч", "Керамик халаах дэвсгэр 2×2.7 кВт, удирдлага, K төрлийн термопар", "Контакт термометр / температурын харандаа (ISO 13916)", "Электрод хатаах зуух (HD D — E7018 350 °C 2 ц)", "WPS/PQR маягт (ISO 15609-1, ISO 15614-1), EN 1011-2, AWS D1.1"],
    theory: "<p><b>Дулааны оруулга</b> (EN 1011-1): Q = k·U·I/(1000·v) кЖ/мм; k — 111, 135, 136: 0.8; 121: 1.0; 141: 0.6. <b>Хуримтлал:</b> A<sub>d</sub> = D/(3600·ρ·v) мм², D ≈ c·I кг/ц. <b>Ажлын цэг</b> (EN 60974-1 ердийн ачаалал): MMA U = 20 + 0.04I, MIG/MAG U = 14 + 0.05I, TIG U = 10 + 0.04I.</p>" +
      "<p><b>Нүүрстөрөгчийн эквивалент:</b> CE(IIW) = C + Mn/6 + (Cr + Mo + V)/5 + (Ni + Cu)/15; CET = C + (Mn + Mo)/10 + (Cr + Cu)/20 + Ni/40. <b>EN 1011-2, C хавсралт B арга:</b> T<sub>p</sub> = 697·CET + 160·tanh(d/35) + 62·HD<sup>0.35</sup> + (53·CET − 32)·Q − 328 °C (CET 0.2–0.5, d 10–90 мм, HD 1–20, Q 0.5–4). Устөрөгчийн анги: A > 15, B 10–15, C 5–10, D 3–5, E ≤ 3 мл/100 г.</p>" +
      "<p><b>Хөргөлтийн хугацаа</b> (EN 1011-2, D хавсралт): 3D — t₈/₅ = (6700 − 5T₀)·Q·[1/(500 − T₀) − 1/(800 − T₀)]·F₃; 2D — t₈/₅ = (4300 − 4.3T₀)·10⁵·(Q²/d²)·[1/(500 − T₀)² − 1/(800 − T₀)²]·F₂; шилжилтийн зузаанаас (d<sub>t</sub>) их бол 3D. F: тулгааны завсрын дамжлага 0.9/0.9, T холбоосын булан F₂ ≈ 0.45–0.67, F₃ = 0.67.</p>" +
      "<p><b>HAZ хатуулаг</b> (Юриокагийн хэлбэр, сургалтын): HV<sub>M</sub> = 884C(1 − 0.3C²) + 294, HV<sub>B</sub> = 145 + 130·tanh(2.65·CE₂ − 0.69), lg t<sub>M</sub> = 10.6·CE₁ − 4.8; t₈/₅ богино → мартенсит, хатуу. ISO 15614-1: бүлэг 1, 2 — HV10 ≤ 380, бүлэг 3 — ≤ 450 (дулаан боловсруулалтгүй); устөрөгчийн хагарлын практик хил ≈ 350 HV. <b>Батлагдах муж</b>: t > 12 мм бол 0.5t–2t, Q ±25 %, урьдчилсан халаалт — хамгийн бага, давхарга хоорондын T — хамгийн их бүртгэгдсэн утга.</p>",
    safety: "Халаах дэвсгэр 60 В, 300–700 °C хүртэл халдаг: тусгаарласан бээлий, түлэгдэлтээс сэргийлэх хашлага, кабелийг гагнуурын гүйдлийн замаас тусгаарла. Урьдчилан халаасан хавтан дээр шалны тусгаарлагч ба халуун ажлын тэмдэг тавина. Гагнуурын утаанд Mn, Cr⁶⁺ (сайжруулсан ганд) — орон нутгийн соруулалт. Электродыг хатаах зуухнаас шууд хэрэглэ (устөрөгч).",
    steps: ["Ган, зузаан, холбоос, процессыг сонгож CE, CET-ийг унших", "U, I, v-г ажлын цэгтэй нь тааруулж Q, A_d-г тооцох", "EN 1011-2-оор урьдчилсан халаалтыг тооцож дэвсгэрийг асаах", "Үндсэн дамжлагыг гагнах (T_эхл ≥ T_p)", "Дүүргэлт ба нүүрийн дамжлагууд — давхарга хоорондын T-г хянах, хөргөх", "WPS/PQR үнэлж батлагдах мужийг бичих"],
    params: [
      { k: "steel", n: "Үндсэн металл", opts: opts(STEEL), v: "s355" },
      { k: "joint", n: "Холбоос", opts: [["v60", "Тулгаа BW, V 60°"], ["fil", "T холбоос, булангийн FW"]], v: "v60" },
      { k: "t", n: "Хавтангийн зузаан t", opts: [[8, "8 мм"], [12, "12 мм"], [20, "20 мм"], [30, "30 мм"], [40, "40 мм"]], v: 20 },
      { k: "a", n: "Булангийн хоолой a (FW)", opts: [[4, "a4"], [5, "a5"], [6, "a6"], [8, "a8"], [10, "a10"]], v: 6 },
      { k: "proc", n: "Процесс (ISO 4063)", opts: opts(PROC), v: "p135" },
      { k: "hd", n: "Устөрөгчийн түвшин HD", opts: [["A", "A > 15 мл/100 г"], ["B", "B 10–15"], ["C", "C 5–10"], ["D", "D 3–5"], ["E", "E ≤ 3"]], v: "D" },
      { k: "I", n: "Гүйдэл I", u: "А", min: 60, max: 800, step: 5, v: 240 },
      { k: "U", n: "Хүчдэл U", u: "В", min: 10, max: 40, step: 0.5, v: 26 },
      { k: "v", n: "Гагнах хурд v", u: "мм/с", min: 1, max: 15, step: 0.1, v: 4.5 },
      { k: "T0", n: "Урьдчилсан халаалт T₀", u: "°C", min: 20, max: 250, step: 5, v: 20 },
      { k: "Ti", n: "Давхарга хоорондын T_max", u: "°C", min: 100, max: 300, step: 10, v: 250 },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [[1, "×1 (бодит)"], [10, "×10"], [30, "×30"]], v: 10 },
      { k: "cam", n: "Харагдац", opts: [["all", "Ерөнхий"], ["sec", "Холбоосын огтлол (ойроос)"], ["doc", "WPS хуудас"]], v: "all" },
    ],
    actions: [{ k: "pass", n: "Дамжлага 1 гагнах", pri: true, icon: "play" }, { k: "heat", n: "Урьдчилсан халаалт асаах", icon: "fire" }, { k: "calc", n: "EN 1011-2: T_p тооцоолох", icon: "zap" }, { k: "conv", n: "Ажлын цэг: U = f(I)", icon: "bolt" }, { k: "wait", n: "Хөргөх (T_давх хүртэл)", icon: "timer" }, { k: "undo", n: "Сүүлийн дамжлагыг хасах", icon: "minus" }, { k: "eval", n: "WPS/PQR үнэлэх", icon: "check" }, { k: "new", n: "Шинэ холбоос", icon: "shuffle" }],
    chart: { x: "Дамжлага №", y: "Q×10 · t₈/₅, с · HV/10 · T/10", type: "both", series: [{ n: "Q×10, кЖ/мм", c: "#2563eb" }, { n: "t₈/₅, с", c: "#16a34a" }, { n: "HV/10", c: "#e11d48" }, { n: "T_эхл/10, °C", c: "#f59e0b" }] },
    cols: ["№", "Процесс", "U, В", "I, А", "v, мм/с", "Q, кЖ/мм", "A_d, мм²", "T_эхл, °C", "t₈/₅, с", "HV_max", "Тэмдэглэл"],
    view: { pos: [1.2, 2.6, 4.4], target: [0, 1.0, -0.6] },
    reset() { newJoint(); },
    onParam(k) {
      if (k === "joint" || k === "t" || k === "a") { if (st === "weld") { popPass(); st = "idle"; cp = null; } newJoint(); }
      if (k === "proc") { const pr = PR(), Im = Math.round((pr.I[0] + pr.I[1]) / 2 / 5) * 5; X.setParam("I", Im); X.setParam("U", Math.round(Uconv(Im) * 2) / 2); X.setParam("hd", pr.hd); X.setParam("v", P.proc === "p121" ? 8 : P.proc === "p141" ? 1.8 : P.proc === "p111" ? 3 : 4.5); X.note(`${pr.n}: k = ${pr.k}, ажлын цэг U ≈ ${pr.u0} + ${pr.ku}·I`); }
      if (k === "cam") { if (P.cam === "sec") X.view([0.45, 0.75, 2.6], [0, 0.25, 1.4]); else if (P.cam === "doc") X.view([-1.2, 1.6, 0.6], [-1.45, 1.3, -1.85]); else X.view([1.2, 2.6, 4.4], [0, 1.0, -0.6]); }
      if (k === "steel" || k === "hd" || k === "t") X.step(0); if (k === "U" || k === "I" || k === "v" || k === "proc") X.step(1);
      drawAll();
    },
    onAction(k) {
      if (k === "pass") startPass();
      else if (k === "heat") { heat = !heat; X.note(heat ? `Дэвсгэр асав — тохируулга T₀ = ${P.T0} °C` : "Халаалт унтарлаа"); if (heat) X.step(2); acts(); }
      else if (k === "calc") { const q = qOf(+P.U, +P.I, +P.v), tp = tpReq(q), v = clamp(Math.ceil(Math.max(20, tp) / 5) * 5, 20, 250), cet = ceCET(ST());
        X.setParam("T0", v); X.note(`CET = ${nf(cet, 2)}, d = ${tP()}, HD = ${hdV()}, Q = ${nf(q, 2)} → T_p ≈ ${nf(tp, 0)} °C${cet > 0.5 || cet < 0.2 ? " (CET мужаас гадуур — болгоомжтой)" : ""}; T₀ = ${v} °C тохирууллаа`); X.step(2); }
      else if (k === "conv") { const u = Math.round(Uconv(+P.I) * 2) / 2; X.setParam("U", clamp(u, 10, 40)); X.note(`EN 60974-1 ердийн ачааллын шугам: U = ${PR().u0} + ${PR().ku}·${P.I} ≈ ${u} В`); X.step(1); }
      else if (k === "wait") waitCool();
      else if (k === "undo") { if (st === "weld") { st = "idle"; cp = null; } const p = popPass(); if (p) { X.note(`Дамжлага ${passes.length + 1}-ийг хаслаа`); if (X.rows.length > passes.length) { const rows = X.rows.slice(0, passes.length); X.clearRows(); rows.forEach((r) => X.row(r)); } chartPasses(); } else X.note("Хасах дамжлага алга", true); evalR = null; acts(); }
      else if (k === "eval") evaluate();
      else if (k === "new") { newJoint(); X.note("Шинэ холбоос бэлтгэлээ"); }
      drawAll();
    },
    tick(dt, t) {
      const f = +P.spd || 10, hs = 0.25; acc += dt * f; let n = 0;
      while (acc >= hs && n < 400) { acc -= hs; n++; thermStep(hs); tAll += hs;
        if (st === "weld" && cp) { prog += cp.v * hs / LEN; tArc += hs; if (prog >= 1) { prog = 1; endPass(); } } }
      if (n >= 400) acc = 0;
      padM.emissiveIntensity = lerp(padM.emissiveIntensity, hOn ? 0.9 : 0, Math.min(1, dt * 2));
      for (const p of passes) if (p.heat > 0.002 && p.mesh) { p.heat *= Math.exp(-dt * f / 40); p.mesh.material[1].emissiveIntensity = 2.2 * p.heat * p.heat; }
      const on = st === "weld" && cp;
      torch.visible = hal.visible = !!on;
      if (on) { cp.mesh.scale.z = Math.max(1e-3, prog); cp.heat = 1; cp.mesh.material[1].emissiveIntensity = 2.2;
        const fl2 = FIL(), nx = fl2 ? 0.7071 : 0, ny = fl2 ? 0.7071 : 1, z = (-LEN / 2 + prog * LEN) * MM, y0 = spec.position.y;
        const tx = (cp.cx + nx * 3) * MM, ty = y0 + (cp.cy + ny * 3) * MM; torch.position.set(tx + nx * 0.02, ty + ny * 0.02, z + 0.02); torch.rotation.set(-0.25, 0, fl2 ? -Math.PI / 4 : 0);
        hal.position.set(tx, ty, z); const hs2 = 0.22 + cp.I / 900; hal.scale.set(hs2 * (0.9 + 0.2 * RV()), hs2, 1);
        light.position.set(tx, ty + 0.2, z + 0.1); light.intensity = 1.2 + cp.I / 200;
        const ne = Math.min(12, Math.floor(dt * 260 + RV())); for (let q = 0; q < ne; q++) SP.emit(tx, ty, z, (RV() - 0.5) * 6, 2 + RV() * 5, (RV() - 0.5) * 6, 0.3 + RV() * 0.4, 0.015 + RV() * 0.01);
      } else light.intensity = 0;
      SP.step(dt, TOPY + 0.01, 60, 0.4, 0.2); if (g2(dt)) SP.px(X);
      if (g8(dt)) { const kT = `${Math.round(Tpl)}|${hOn}|${heat}|${passes.length}|${P.U}|${P.I}|${P.v}|${P.T0}|${P.Ti}|${P.steel}|${P.t}|${P.hd}|${P.proc}`; if (kT !== keyT) { keyT = kT; thB.scr.set(paintT); }
        const kW = on ? `${passes.length}|${Math.round(tArc / 6)}` : ""; if (on && kW !== keyW) { keyW = kW; wpsB.scr.set(paintW); } }
      if (g4(dt)) { setS(ctrl.scr, [`T ${nf(Tpl, 0)} °C`, heat ? `SET ${P.T0} ${hOn ? "▲" : "="}` : "OFF"]); setS(src.scr, on ? [`${nf(cp.U, 1)} V  ${cp.I} A`, `Q ${nf(cp.Q, 2)} кЖ/мм`] : [`${nf(+P.U, 1)} V  ${P.I} A`, PR().n.split(" ")[0] + " БЭЛЭН"]); }
      setL(lblS, on ? `Дамжлага ${passes.length}: ${nf(prog * 100, 0)} % · T ${nf(Tpl, 0)} °C` : "");
    },
    read() {
      const s = ST(), q = qOf(+P.U, +P.I, +P.v), [F2, F3] = FF(), r = t85(q, tP(), Math.max(+P.T0, TAMB), F2, F3), hv = hvHaz(s, r.t).hv, tp = tpReq(q);
      return [["CE(IIW) / CET", `${nf(ceIIW(s), 2)} / ${nf(ceCET(s), 2)}`], ["Дулааны оруулга Q", nf(q, 2), "кЖ/мм"], ["Хуримтлал A_d", nf(adOf(+P.I, +P.v), 1), "мм²"],
        ["Ажлын цэг U (EN 60974-1)", nf(Uconv(+P.I), 1), "В"], ["T_p (EN 1011-2)", tp > 0 ? nf(tp, 0) : "шаардлагагүй", tp > 0 ? "°C" : ""], ["AWS D1.1 хамгийн бага", awsMin() > 0 ? String(awsMin()) : "шаардлагагүй (T < 0 °C бол 20)", awsMin() > 0 ? "°C" : ""],
        ["t₈/₅ (T₀-д)", `${nf(r.t, 1)} (${r.reg}, d_t ${nf(r.dt, 0)} мм)`, "с"], ["HV_max (HAZ)", `${nf(hv, 0)} / ${s.hvL}`], ["Хавтангийн T", nf(Tpl, 0), "°C"], ["Дүүргэлт", `${nf(fillPct(), 0)} % · ${passes.length} дамжлага`]];
    },
    busy: () => st === "weld",
    snap() { return { seed, Tpl, heat, tArc, tAll, waitT, ps: passes.filter((p) => p !== cp).map((p) => ({ pr: p.pr, U: p.U, I: p.I, v: p.v, Q: p.Q, A: p.A, c: p.c, w: p.w, Ts: p.Ts })) }; },
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; RV = rng(seed); st = "idle"; cp = null; passes.length = 0; prof(); plates(); X.clearRows();
      for (const q of (Array.isArray(s.ps) ? s.ps : []).slice(0, 60)) { const p = { pr: PROC[q.pr] ? q.pr : "p135", U: +q.U || 26, I: +q.I || 240, v: +q.v || 4, Q: +q.Q || 1, A: +q.A || 20, c: +q.c || 0, w: +q.w || 4, Ts: +q.Ts || 20 }; if (!placePass(p)) break; evalPass(p); p.mesh.scale.z = 1;
        X.row([String(passes.length), PROC[p.pr].n.split(" ")[0], nf(p.U, 1), String(p.I), nf(p.v, 1), nf(p.Q, 2), nf(p.A, 0), nf(p.Ts, 0), `${nf(p.t, 1)} (${p.reg})`, nf(p.hv, 0), fTxt(p.f)]); }
      Tpl = clamp(+s.Tpl || TAMB, -40, 600); heat = !!s.heat; tArc = +s.tArc || 0; tAll = +s.tAll || 0; waitT = +s.waitT || 0; chartPasses(); acts(); drawAll();
    },
    dispose() { kill(spec); spec = null; padG.dispose(); padM.dispose(); padTex.dispose(); hTex.dispose(); plM.dispose(); bvM.dispose(); SP.geo.dispose(); SP.mat.dispose(); },
  };
  return I;
};

/* ======================= ndt — UT (ISO 17640), RT (ISO 17636-1), MT/PT — нуугдмал согог илрүүлэх ======================= */
const FTY = { por: "Сүвшилт (2011)", slag: "Шаарын орц (301)", lof: "Хажуугийн дутуу хайлалт (4011)", lrp: "Үндэс нэвтрээгүй (402)", crk: "Үндэсний хагарал (1011)", toe: "Ирмэгийн гадаргын хагарал (1014)", geo: "Геометрийн цуурай (согог биш)" };
const PLANAR = { lof: 1, lrp: 1, crk: 1, toe: 1 };
const WIRE = [3.2, 2.5, 2.0, 1.6, 1.25, 1.0, 0.8, 0.63, 0.5, 0.4, 0.32, 0.25, 0.2, 0.16, 0.125, 0.1, 0.08, 0.063, 0.05]; // W1…W19 (ISO 19232-1)
// ISO 17636-1 (B хавсралт, эх үүсвэрийн тал, нэг ханаар) — шаардлагатай утасны дугаар: [w_max, W] (сургалтын товчлол)
const IQA = [[1.2, 18], [2, 17], [3.5, 16], [5, 15], [7, 14], [10, 13], [15, 12], [25, 11], [32, 10], [40, 9], [55, 8], [85, 7]];
const IQB = [[1.5, 19], [2.5, 18], [4, 17], [6, 16], [8, 15], [12, 14], [20, 13], [30, 12], [35, 11], [45, 10], [65, 9], [120, 8]];
const iqReq = (tb, w) => (tb.find(([m]) => w <= m) || tb[tb.length - 1])[1];

M.ndt = (X) => {
  const P = X.p, LOW = isLow();
  const GAP = 2, RF = 1.5, TA = Math.tan(30 * D2R), LEN = 300, HW = 150, Y0 = 0.32, tP = () => +P.t || 20;
  const topW = () => GAP / 2 + (tP() - RF) * TA, capW = () => 2 * topW() + 3, rootW = 4.5, capH = 2.0, rootH = 1.2;
  const f4 = () => P.frq !== "2", lam = () => 3.24 / (f4() ? 4 : 2), alpha = () => f4() ? 0.0035 : 0.0018, G0 = () => f4() ? 46 : 44;
  const wOf = (s) => (f4() ? 2.0 : 4.2) + s * Math.tan((f4() ? 3.2 : 2.6) * D2R);
  let seed = mkSeed(), R = rng(seed), RV = rng(seed ^ 0x9e3779b9), flaws = [], e0 = 4, dB = 0, cal = false, dac = null, recs = [], marks = [], film = null, mtDone = 0, surfI = [], rep = null, reveal = [];
  const bTrue = () => +P.ang + dB, bUse = () => cal ? bTrue() : +P.ang;
  const range = () => Math.ceil(2 * tP() / Math.cos(+P.ang * D2R) * 1.3 / 25) * 25;
  const ln2 = Math.LN2;
  // ---- seed-тэй согогууд (мм; x — оёдлын дагуу, z — тэнхлэгээс хөндлөн, y — ёроолоос дээш) ----
  function genFlaws() {
    R = rng(seed); const t = tP(), out = []; const pool = ["por", "slag", "lof", "lrp", "crk", "toe", "por", "lof", "slag"];
    const n = 3 + Math.floor(R() * 3), kinds = []; kinds.push(["lof", "lrp", "crk"][Math.floor(R() * 3)], ["por", "slag"][Math.floor(R() * 2)]);
    while (kinds.length < n) kinds.push(pool[Math.floor(R() * pool.length)]);
    let x = 15 + R() * 20;
    for (const k of kinds) {
      const s = R() < 0.5 ? -1 : 1, f = { k, s, nz: 0, ny: 0, corner: false, surf: false, op: 0.15 };
      if (k === "por") { f.h = 1 + R() * 2; f.np = 1 + Math.floor(R() * 4); f.l = f.h * (1 + 1.6 * (f.np - 1)); f.y = RF + 2 + R() * Math.max(1, t - RF - 4); f.z = (R() - 0.5) * (GAP + 2 * (f.y - RF) * TA) * 0.5; }
      else if (k === "slag") { f.h = 1 + R() * 0.8; f.l = 6 + R() * 22; f.y = RF + 2 + R() * Math.max(1, t - RF - 5); f.z = s * (GAP / 2 + (f.y - RF) * TA) * 0.75; }
      else if (k === "lof") { f.h = 2 + R() * 2.5; f.l = 10 + R() * 28; f.y = RF + 2 + R() * Math.max(1, t - RF - 5); f.z = s * (GAP / 2 + (f.y - RF) * TA); f.nz = -s * Math.cos(30 * D2R); f.ny = Math.sin(30 * D2R); f.psi = 30; }
      else if (k === "lrp") { f.h = RF + 0.6; f.l = 15 + R() * 35; f.y = f.h / 2; f.z = 0; f.nz = 1; f.corner = true; f.psi = 0; f.op = 0.3 + R() * 0.4; }
      else if (k === "crk") { f.h = 2 + R() * 3; f.l = 8 + R() * 22; f.y = f.h / 2; f.z = s * (GAP / 2 + 1.2); f.nz = 1; f.corner = true; f.psi = 0; f.op = 0.08; }
      else { f.h = 1 + R() * 1.5; f.l = 5 + R() * 15; f.y = t + capH * 0.2 - f.h / 2; f.z = s * capW() / 2; f.nz = 1; f.surf = true; f.psi = 0; f.op = 0.05; }
      f.x0 = x; f.x1 = Math.min(LEN - 8, x + f.l); f.l = f.x1 - f.x0; out.push(f); x = f.x1 + 18 + R() * 30; if (x > LEN - 25) break;
    }
    e0 = 3 + R() * 3; dB = (R() - 0.5) * 3.5; return out;
  }
  // ---- UT загвар: цуурайнууд (s — жинхэнэ дууны зам, E — Ø3 SDH-тэй харьцуулсан даралт) ----
  const EC = Array.from({ length: 24 }, () => ({ s: 0, E: 0, fi: -1 })); let nE = 0;
  const tri = (h, t) => { const m = ((h % (2 * t)) + 2 * t) % (2 * t); return m < t ? m : 2 * t - m; };
  function echoes(px, py, side) {
    const t = tP(), b = bTrue() * D2R, sb = Math.sin(b), cb = Math.cos(b), dz = side === "B" ? -1 : 1, zp = -dz * py, legL = t / cb; nE = 0;
    const push = (s, E, fi) => { if (nE >= EC.length || !(E > 1e-4)) return; const e = EC[nE++]; e.s = s; e.E = E; e.fi = fi; };
    const att = (s) => Math.pow(25 / Math.max(4, s), 1.5) * Math.exp(-2 * alpha() * (s - 25));
    for (let i = 0; i < flaws.length; i++) {
      const f = flaws[i]; if (f.surf) continue;
      const dx = px < f.x0 ? f.x0 - px : px > f.x1 ? px - f.x1 : 0;
      for (let k = 0; k < 3; k++) {
        const zk = zp + dz * k * legL * sb, yk = k % 2 ? 0 : t, dirz = dz * sb, diry = k % 2 ? cb : -cb;
        const Dz = f.z - zk, Dy = f.y - yk, along = Dz * dirz + Dy * diry; if (along < -2 || along > legL + 2) continue;
        const s = k * legL + clamp(along, 0, legL), w = wOf(s), del = Math.abs(Dz * diry - Dy * dirz);
        let rf = f.h / 2, Rf = 0;
        if (f.k === "por") Rf = 0.22 * f.h * Math.sqrt(f.np);
        else if (f.k === "slag") Rf = 0.45 * Math.sqrt(f.h / 1.2) * Math.min(1, Math.sqrt(f.l / (2 * w)));
        else { const tz = -f.ny, ty = f.nz; rf = f.h / 2 * Math.abs(tz * diry - ty * dirz); const cph = Math.abs(dirz * f.nz + diry * f.ny), ph = Math.acos(clamp(cph, 0, 1)), pw = clamp(0.6 * lam() / f.h, 0.1, 0.35);
          Rf = 1.6 * Math.sqrt(f.h / 2) * Math.min(1, Math.sqrt(f.l / (2 * w))) * (Math.exp(-((ph / pw) ** 2)) + 0.06); }
        const B = Math.exp(-ln2 * (Math.max(0, del - rf) / w) ** 2), Bx = Math.exp(-ln2 * (dx / w) ** 2);
        push(s, Rf * B * Bx * att(s), i);
      }
      if (f.corner) { // булангийн (corner trap) ойлт: 1-р хөлийн төгсгөл ёроолын согог дээр
        const zE = zp + dz * legL * sb, w = wOf(legL), del = Math.abs(zE - f.z) * cb, Cb = clamp(1 - Math.abs(bTrue() - 45) / 32, 0.15, 1);
        push(legL, 1.3 * Math.sqrt(f.h / 1.5) * Cb * Math.min(1, Math.sqrt(f.l / (2 * w))) * Math.exp(-ln2 * (del / w) ** 2) * Math.exp(-ln2 * (dx / w) ** 2) * att(legL), i);
      }
    }
    // геометрийн цуурай: үндэсний овгор (1-р хөлийн төгсгөл), нүүрний ирмэг (2-р хөлийн төгсгөл)
    const zE1 = zp + dz * legL * sb, zE2 = zp + dz * 2 * legL * sb, w1 = wOf(legL), w2 = wOf(2 * legL);
    push(legL, 0.42 * Math.exp(-ln2 * (Math.max(0, Math.abs(zE1) - rootW / 2) / w1) ** 2) * att(legL), -1);
    push(2 * legL, 0.3 * Math.exp(-ln2 * (Math.max(0, Math.abs(Math.abs(zE2) - capW() / 2)) / w2) ** 2) * att(2 * legL), -2);
    return nE;
  }
  const pct = (E) => 80 * Math.pow(10, (+P.G - G0()) / 20) * E;
  const sDisp = (s) => s + (cal ? 0 : e0);
  function top(minS = 3) { let bi = -1, ba = 0; for (let i = 0; i < nE; i++) { const a = pct(EC[i].E), s = sDisp(EC[i].s); if (s > minS && s < range() && a > ba) { ba = a; bi = i; } } return bi; }
  const dacAt = (s) => { if (!dac) return NaN; const p = dac.pts, g = Math.pow(10, (+P.G - dac.G) / 20); if (s <= p[0][0]) return p[0][1] * g * Math.pow(p[0][0] / Math.max(3, s), 1.2);
    for (let i = 1; i < p.length; i++) if (s <= p[i][0]) { const u = (s - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return Math.exp(lerp(Math.log(p[i - 1][1]), Math.log(p[i][1]), u)) * g; }
    const a = p[p.length - 2], b = p[p.length - 1], k = Math.log(b[1] / a[1]) / (b[0] - a[0]); return b[1] * Math.exp(k * (s - b[0])) * g; };
  // ISO 11666 AL2 (сургалтын): t 8–15: l ≤ t → H₀ − 4, l > t → H₀ − 10 дБ; t ≥ 15: l ≤ 0.5t → H₀, ≤ t → H₀ − 6, > t → H₀ − 10
  const al2 = (l, t) => t < 15 ? (l <= t ? -4 : -10) : (l <= 0.5 * t ? 0 : l <= t ? -6 : -10);
  function geom(sd) { const t = tP(), b = bUse() * D2R, h = sd * Math.cos(b), d = tri(h, t), a = sd * Math.sin(b), dz = P.side === "B" ? -1 : 1; return { d, a, z: -dz * +P.py + dz * a, leg: Math.floor(h / t) + 1 }; }

  /* ---- 3D ---- */
  const tab = table(X, 4.6, 3.0); X.add(tab.g, 0, 0, 0);
  [-1.2, 1.2].forEach((x) => X.add(X.box(0.25, Y0 - 0.12, 3.0, "#475569", { m: 0.5 }), x, 0.12, 0));
  const plM = own(X, "#848c96", { m: 0.6, r: 0.4 }), wdM = own(X, "#a7aeb6", { m: 0.65, r: 0.32 }); plM.userData.shared = wdM.userData.shared = true;
  let spec = null;
  function buildSpec() {
    if (spec) kill(spec); spec = new T.Group(); X.add(spec, 0, Y0, 0); const t = tP(), tw = topW();
    [-1, 1].forEach((s) => { const S = new T.Shape(); S.moveTo(s * GAP / 2, 0); S.lineTo(s * HW, 0); S.lineTo(s * HW, t); S.lineTo(s * tw, t); S.lineTo(s * GAP / 2, RF); S.closePath();
      const g = new T.ExtrudeGeometry(S, { depth: LEN, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-LEN / 2, 0, 0); g.scale(MM, MM, MM); const m = new T.Mesh(g, plM); m.castShadow = m.receiveShadow = true; spec.add(m);
      X.tag(m, `Сорилын хавтан S355, ${t} мм — тал ${s < 0 ? "A" : "B"}; хувиргагчийг оёдол руу чиглүүлж гүйлгэнэ`); });
    const W = new T.Shape(), cw = capW() / 2; W.moveTo(-GAP / 2, -rootH); W.quadraticCurveTo(0, -rootH * 1.9, GAP / 2, -rootH); W.lineTo(GAP / 2 + 0.4, 0); W.lineTo(GAP / 2, RF); W.lineTo(tw, t); W.lineTo(cw, t); W.quadraticCurveTo(0, t + capH * 2, -cw, t); W.lineTo(-tw, t); W.lineTo(-GAP / 2, RF); W.lineTo(-GAP / 2 - 0.4, 0); W.closePath();
    const wg = new T.ExtrudeGeometry(W, { depth: LEN, bevelEnabled: false }); wg.rotateY(Math.PI / 2); wg.translate(-LEN / 2, 0, 0); wg.scale(MM, MM, MM); const wm = new T.Mesh(wg, wdM); spec.add(wm);
    X.tag(wm, "Гагнаас: нүүр (cap) ба үндэсний овгор — дотор нь нуугдмал согог байж болно");
    const cas = X.box(3.1, 0.02, 0.9, "#1e293b"); cas.position.y = -0.025 - rootH * MM; spec.add(cas); X.tag(cas, "Хальсны кассет (хар цаас, Pb экран 0.1 мм) — гагнаасын доор");
    revealOff();
  }
  // хувиргагч: шаантаг + цацрагийн шугам
  const prb = new T.Group(); X.g.add(prb);
  { const S = new T.Shape(); S.moveTo(-0.11, 0); S.lineTo(0.11, 0); S.lineTo(0.11, 0.06); S.lineTo(-0.11, 0.16); S.closePath(); const g = new T.ExtrudeGeometry(S, { depth: 0.18, bevelEnabled: false }); g.translate(0, 0, -0.09); g.rotateY(Math.PI / 2);
    const m = new T.Mesh(g, own(X, "#c2410c", { r: 0.5 })); prb.add(m); const hd = X.box(0.16, 0.12, 0.12, "#111827"); hd.position.set(0, 0.1, -0.04); prb.add(hd); X.tag(m, "Налуу хувиргагч (шаантагтай) — индексийн цэгээс цацраг β өнцгөөр гарна"); prb.userData.g = g; }
  const bG = new T.BufferGeometry(), bPos = new Float32Array(15), bA = new T.BufferAttribute(bPos, 3); bA.setUsage(T.DynamicDrawUsage); bG.setAttribute("position", bA);
  const beam = new T.Line(bG, new T.LineBasicMaterial({ color: X.col("#67e8f9"), transparent: true, opacity: 0.95, depthTest: false, toneMapped: false })); beam.renderOrder = 10; beam.frustumCulled = false; X.g.add(beam);
  const ut = X.device({ w: 1.7, h: 1.25, d: 0.5, color: "#1f2937", screen: { w: 1.4, h: 0.86, y: 0.72, px: 640, bg: "#041208", fg: "#7dffb2" }, label: "UT 1000" });
  X.add(ut.g, -3.25, 0, -0.9, 0.55); X.tag(ut.g, "Хэт авианы дефектоскоп: A-скан, хаалга, DAC, s/d/a тооцоолол");
  const v1 = X.box(0.6, 0.25, 0.3, "#9ca3af", { m: 0.7 }); X.add(v1, -1.9, 0.12, 1.1); X.tag(v1, "V1 калибровкийн блок (ISO 2400): R100 муруй, Ø1.5 нүх — тэг цэг ба өнцгийг шалгана");
  const db = X.box(0.9, 0.5, 0.3, "#94a3b8", { m: 0.7 }); X.add(db, -1.9, 0.12, 1.55); X.tag(db, "Ø3 мм хажуугийн өрөмдсөн нүхтэй (SDH) харьцуулах блок — DAC");
  // рентген
  const xr = new T.Group(); X.g.add(xr); { const hdx = X.cyl(0.32, 0.32, 0.9, "#e5e7eb", { m: 0.4 }); hdx.rotation.z = Math.PI / 2; xr.add(hdx); const w = X.box(0.2, 0.15, 0.2, "#facc15"); w.position.y = -0.38; xr.add(w); X.tag(hdx, "Рентген аппарат (чиглэсэн цацраг, фокус 2.5 мм) — SFD ба kV-г тохируулна"); }
  const cone = new T.Mesh(new T.ConeGeometry(1, 1, 24, 1, true), new T.MeshBasicMaterial({ color: X.col("#a78bfa"), transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide })); cone.visible = false; X.g.add(cone);
  const [fcv, fc] = canvas(1024, 300), ftex = ctex(fcv); fc.fillStyle = "#0b0b0b"; fc.fillRect(0, 0, 1024, 300);
  const vw = new T.Group(); X.add(vw, 2.9, 0, -1.3, -0.45); vw.add(X.rbox(2.3, 0.95, 0.18, 0.04, "#334155")); vw.children[0].position.y = 1.0;
  const fpl = new T.Mesh(new T.PlaneGeometry(2.1, 0.62), new T.MeshBasicMaterial({ map: ftex, toneMapped: false })); fpl.position.set(0, 1.47, 0.1); vw.add(fpl);
  [-0.8, 0.8].forEach((x) => { const l = X.cyl(0.04, 0.04, 1.0, "#64748b"); l.position.set(x, 0, -0.05); vw.add(l); }); X.tag(fpl, "Негатоскоп дээрх рентген зураг — согогийг тэмдэглэнэ (≥ 2.0 нягт, ISO 5579)");
  // MT ярм, PT лааз, гадаргын индикацын наалт
  const yoke = new T.Group(); X.g.add(yoke); { const a = X.box(0.08, 0.5, 0.12, "#dc2626"); a.position.x = -0.55; const b = a.clone(); b.position.x = 0.55; const c = X.box(1.18, 0.1, 0.12, "#dc2626"); c.position.y = 0.45; yoke.add(a, b, c); X.tag(c, "AC соронзон ярм (ISO 17638, ≥ 4.5 кг өргөх хүч) — хоёр чиглэлд 90°-аар"); }
  yoke.visible = false;
  ["#dc2626", "#f8fafc", "#2563eb"].forEach((c, i) => { const can = X.cyl(0.13, 0.13, 0.55, c, { r: 0.35 }); X.add(can, 1.65 + i * 0.33, 0.12, 1.35); X.tag(can, ["PT нэвчүүлэгч (улаан, II төрөл)", "PT илрүүлэгч (цагаан нунтаг суспенз)", "Цэвэрлэгч (уусгагч)"][i]); });
  const [scv, scx] = canvas(1024, 256), stex = ctex(scv);
  const decal = new T.Mesh(new T.PlaneGeometry(LEN * MM, 0.8), new T.MeshBasicMaterial({ map: stex, transparent: true, depthWrite: false, toneMapped: false })); decal.rotation.x = -Math.PI / 2; decal.renderOrder = 5; decal.visible = false; decal.raycast = () => {}; X.g.add(decal);
  let revM = null; const revG = [];
  function revealOff() { revG.forEach((m) => { m.geometry.dispose(); m.parent?.remove(m); }); revG.length = 0; plM.transparent = false; plM.opacity = 1; plM.depthWrite = true; wdM.transparent = false; wdM.opacity = 1; wdM.depthWrite = true; plM.needsUpdate = wdM.needsUpdate = true; }
  function revealOn() {
    revealOff(); if (!revM) revM = own(X, "#ef4444", { e: "#ef4444", ei: 0.8 });
    plM.transparent = wdM.transparent = true; plM.opacity = 0.28; wdM.opacity = 0.35; plM.depthWrite = wdM.depthWrite = false; plM.needsUpdate = wdM.needsUpdate = true;
    flaws.forEach((f) => { const g = f.k === "por" ? new T.SphereGeometry(f.h / 2, 12, 8) : new T.BoxGeometry(1, f.h, f.k === "slag" ? f.h : 0.4); if (f.k !== "por") g.scale(f.l, 1, 1);
      const m = new T.Mesh(g, revM); m.position.set((f.x0 + f.l / 2 - HW) * MM, f.y * MM, f.z * MM); m.scale.setScalar(MM); if (f.psi) m.rotation.x = -Math.sign(f.z || 1) * f.psi * D2R; m.renderOrder = 4; spec.add(m); revG.push(m);
      X.tag(m, `${FTY[f.k]}: x ${nf(f.x0, 0)}–${nf(f.x1, 0)} мм, гүн ${nf(tP() - f.y, 1)} мм`); });
  }
  const lblS = X.label("", [0, 1.1, 1.2], { cls: "big" }); lblS.show(false);
  X.label("Дефектоскоп", [-3.25, 1.6, -0.9]); X.label("Негатоскоп", [2.9, 2.05, -1.3]);
  // томруулсан цонх: A-скан эсвэл рентген зураг (хальсан дээр дарж тэмдэглэгээний байрлалыг сонгоно)
  const ov = X.overlay({ title: "A-скан", w: 360, h: 230, hidden: !P.zoom, onClose: () => X.setParam("zoom", false) });
  const ovDown = (e) => { if (P.meth !== "RT" || !film) return; const r = ov.cv.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width || 1) * ov.W; const mm = clamp(Math.round((x - 12) / (ov.W - 24) * LEN), 0, LEN); X.setParam("mx", mm); drawFilm(); paintOv(); };
  ov.cv.addEventListener("pointerdown", ovDown);

  /* ---- төлөв ---- */
  let st = "idle", scanX = 0, xr0 = 0, acc = 0; const scanP = new Float32Array(LEN + 1); let scanN = 0;
  const g10 = gate(10), g4 = gate(4); let key = "";
  function placeProbe() {
    const t = tP(), b = bTrue() * D2R, sb = Math.sin(b), cb = Math.cos(b), dz = P.side === "B" ? -1 : 1, zp = -dz * +P.py, px = st === "scan" ? scanX : +P.px, xw = (px - HW) * MM;
    prb.position.set(xw, Y0 + t * MM, zp * MM); prb.rotation.y = dz > 0 ? 0 : Math.PI; prb.visible = P.meth === "UT";
    const legL = t / cb; let z = zp, y = t, n = 0; bPos[0] = xw; bPos[1] = Y0 + y * MM; bPos[2] = z * MM; n = 1;
    for (let k = 0; k < 4 && n < 5; k++) { let zn = z + dz * legL * sb, yn = k % 2 ? t : 0; if (Math.abs(zn) > HW) { const f = (HW - Math.abs(z)) / Math.abs(zn - z); zn = z + (zn - z) * f; yn = y + (yn - y) * f; }
      bPos[n * 3] = xw; bPos[n * 3 + 1] = Y0 + yn * MM; bPos[n * 3 + 2] = zn * MM; n++; z = zn; y = yn; if (Math.abs(z) >= HW - 1e-6) break; }
    bG.setDrawRange(0, n); bA.needsUpdate = true; beam.visible = P.meth === "UT";
  }
  function newSpec(keepSeed) {
    if (!keepSeed) seed = mkSeed(); RV = rng(seed ^ 0x9e3779b9); flaws = genFlaws(); cal = false; dac = null; recs = []; marks = []; film = null; mtDone = 0; surfI = []; rep = null; st = "idle";
    buildSpec(); X.clearRows(); X.result(null); X.plotClear(); scanN = 0; scanP.fill(0); drawFilm(); drawSurf(); placeProbe(); key = ""; acts();
  }
  function acts() { X.act("scan", { n: st === "scan" ? "Скан зогсоох" : "Оёдлын дагуу скан (x)", on: st === "scan" }); }
  function calibrate() { cal = true; X.step(0); X.note(`V1 блок: R100 цуурайгаар тэг цэг (шаантагны саатал ${nf(e0, 1)} мм) засагдлаа, бодит өнцөг β = ${nf(bTrue(), 1)}° (нэрлэсэн ${P.ang}°)`); key = ""; }
  function buildDac() {
    const b = bTrue() * D2R, pts = []; let sat = false, low = false;
    for (const d of [5, 15, 25, 35, 45]) { const s = d / Math.cos(b), E = Math.pow(25 / s, 1.5) * Math.exp(-2 * alpha() * (s - 25)) * (1 + 0.04 * RV.g()), a = pct(E); if (a > 100) sat = true; if (a < 8) low = true; pts.push([sDisp(s), Math.max(1, a)]); }
    if (sat) { X.note("DAC: SDH цуурай дэлгэцээс хэтэрлээ (> 100 %) — өсгөлтийг бууруулж давт", true); return; }
    if (low) { X.note("DAC: хамгийн гүн SDH < 8 % — өсгөлтийг нэмж давт", true); return; }
    dac = { G: +P.G, ang: +P.ang, frq: P.frq, pts }; X.step(1); key = "";
    X.note(`DAC байгууллаа (Ø3 SDH, гүн 5–45 мм, G = ${P.G} дБ)${cal ? "" : " — калибровкгүй! зай алдаатай"}`, !cal);
  }
  function lenScan(fi, py, side) { // −6 дБ уналтын аргаар урт
    let mx = 0; const amp = new Float32Array(LEN + 1);
    for (let x = 0; x <= LEN; x++) { const n = echoes(x, py, side); let a = 0; for (let i = 0; i < n; i++) if (EC[i].fi === fi) a = Math.max(a, EC[i].E); amp[x] = a; mx = Math.max(mx, a); }
    let lo = -1, hi = -1; for (let x = 0; x <= LEN; x++) if (amp[x] >= mx / 2) { if (lo < 0) lo = x; hi = x; }
    echoes(+P.px, +P.py, P.side); return lo < 0 ? { l: 0, xc: +P.px } : { l: hi - lo, xc: (hi + lo) / 2 };
  }
  function record() {
    if (P.meth !== "UT") { X.note("Индикац бүртгэх — UT аргаар", true); return; }
    echoes(+P.px, +P.py, P.side); const bi = top(); const t = tP();
    if (bi < 0) { X.note("Дэлгэцэнд цуурай алга", true); return; }
    const e = EC[bi], a = pct(e.E), sd = sDisp(e.s), gm = geom(sd), H = dac ? 20 * Math.log10(a / dacAt(sd)) : NaN;
    if (dac && H < -14) { X.note(`H = ${nf(H, 1)} дБ (DAC) < бүртгэх түвшин (−14 дБ) — бүртгэхгүй`, true); return; }
    if (a > 100) X.note("Цуурай дэлгэцээс хэтэрсэн — өсгөлтийг бууруулж хэмж", true);
    const ls = e.fi >= 0 ? lenScan(e.fi, +P.py, P.side) : { l: LEN, xc: LEN / 2 }, lim = al2(ls.l, t), ok = !Number.isFinite(H) ? null : H <= lim && !PLANAR[P.ft];
    recs.push({ x: ls.xc, s: sd, d: gm.d, z: gm.z, H, l: ls.l, a, ty: P.ft, fi: e.fi, side: P.side, ang: +P.ang });
    X.row(["UT", nf(ls.xc, 0), `${P.side}/${P.ang}°`, nf(sd, 1), nf(gm.d, 1), nf(gm.z, 1), Number.isFinite(H) ? nf(H, 1) : "DAC алга", nf(ls.l, 0), FTY[P.ft], ok == null ? "—" : ok ? "тэнцэнэ (AL2)" : "тэнцэхгүй"]);
    X.step(2); X.note(`Бүртгэв: s = ${nf(sd, 1)} мм → d = ${nf(gm.d, 1)} мм, a = ${nf(gm.a, 1)} мм (${gm.leg}-р хөл), тэнхлэгээс ${nf(gm.z, 1)} мм, урт ${nf(ls.l, 0)} мм`);
  }
  // ---- рентген ----
  function rtCalc() {
    const t = tP(), w = t + capH, kV = +P.kV, sfd = +P.sfd, f = 2.5, b = w + 3, ug = f * b / Math.max(50, sfd - b), ui = 0.05 + 0.0006 * kV, U = Math.cbrt(ug ** 3 + ui ** 3);
    const fk = P.film === "C3" ? 1.7 : 0.8, Ereq = 6 * (sfd / 700) ** 2 * Math.exp(0.065 * w * Math.pow(200 / kV, 1.6) - 1.3) * fk, D = clamp(2.5 + 4 * Math.log10(+P.mas / Ereq), 0.2, 5);
    const kvm = 120 + 5 * w, S = 1.15 * Math.pow(kV / kvm, 1.1) * Math.pow(1 + U / 0.25, 0.6) * Math.sqrt(2.6 / clamp(D, 0.5, 5)) * (P.film === "C3" ? 0.8 : 1.15) * (D > 4.2 ? 1.3 : 1);
    const dv = S / 100 * w; let wv = 0; for (let k = 0; k < WIRE.length; k++) if (WIRE[k] >= dv) wv = k + 1;
    const fA = (sfd - b) / f >= 7.5 * Math.pow(b, 2 / 3), fB = (sfd - b) / f >= 15 * Math.pow(b, 2 / 3);
    return { w, ug, U, D, Ereq, S, dv, wv, kvm, fA, fB, rqA: iqReq(IQA, w), rqB: iqReq(IQB, w), mu: 0.06 * Math.pow(200 / kV, 1.3) };
  }
  function rtVis(f, r) { // согогийн харагдах байдал (IQI-тэй харьцуулсан тодрол)
    const ref = r.dv * (r.dv / (r.dv + r.U)); let p, wi;
    if (f.k === "por") { p = f.h; wi = f.h; } else if (f.k === "slag") { p = f.h; wi = f.h; }
    else { const ps = (f.psi || 0) * D2R; p = Math.min(f.h / Math.max(Math.cos(ps), 0.05), f.op / Math.max(Math.sin(ps), 1e-3)); wi = Math.max(f.op, f.h * Math.sin(ps)); }
    return p * (wi / (wi + r.U)) / Math.max(1e-4, ref);
  }
  function expose() {
    if (P.meth !== "RT") X.setParam("meth", "RT");
    const r = rtCalc(); film = { r, kV: +P.kV, sfd: +P.sfd, film: P.film, mas: +P.mas }; xr0 = 1.6; X.step(3); drawFilm(); paintOv(); key = "";
    const ok = r.D >= 2.0 && r.D <= 4.0 && r.wv >= r.rqA && r.fA;
    X.note(`Ил гаргалт: нягт D = ${nf(r.D, 2)}, U_g = ${nf(r.ug, 2)} мм, харагдах утас W${r.wv} (A анги W${r.rqA}, B анги W${r.rqB}) — ${ok ? "зураг хүчинтэй" : "зураг хүчингүй (нягт/IQI/SFD)"}`, !ok);
    X.row(["RT", "—", `${P.kV} кВ`, `SFD ${P.sfd}`, `D ${nf(r.D, 2)}`, `U ${nf(r.U, 2)}`, `W${r.wv}`, `A:W${r.rqA} B:W${r.rqB}`, `${P.film}, ${P.mas} мА·мин`, ok ? "хүчинтэй" : "хүчингүй"]);
  }
  function drawFilm() {
    const c = fc, W = 1024, H = 300, sx = (x) => 12 + x / LEN * (W - 24), sz = (z) => H / 2 + z * 3.2;
    if (!film) { c.fillStyle = "#0a0a0a"; c.fillRect(0, 0, W, H); txt(c, "Хальс ил гаргаагүй — «Рентген ил гаргах»", W / 2, H / 2, { f: F(26, 700), c: "#64748b", a: "center" }); ftex.needsUpdate = true; return; }
    const r = film.r, gC = (D) => { const v = Math.round(255 * Math.pow(clamp(1 - D / 4.6, 0.02, 1), 1.25)); return `rgb(${v},${v},${Math.min(255, v + 6)})`; };
    const RG = rng(seed ^ 0x51ed27);
    for (let y = 0; y < H; y += 2) { const z = (y - H / 2) / 3.2, az = Math.abs(z), cw = capW() / 2; let dw = 0; if (az < cw) dw += capH * (1 - (az / cw) ** 2); if (az < rootW / 2) dw += rootH * (1 - (2 * az / rootW) ** 2); c.fillStyle = gC(r.D - 4 * 0.4343 * r.mu * dw); c.fillRect(0, y, W, 2); }
    c.globalAlpha = 0.18; for (let i = 0; i < (LOW ? 2500 : 6000); i++) { c.fillStyle = RG() < 0.5 ? "#000" : "#fff"; c.fillRect(RG() * W, RG() * H, 1.5, 1.5); } c.globalAlpha = 1;
    for (let i = 0; i < 90; i++) { const x = sx(i * LEN / 90 + RG() * 2); c.strokeStyle = "rgba(0,0,0,.08)"; c.lineWidth = 2; c.beginPath(); c.arc(x - 10, H / 2, capW() * 1.6, -0.6, 0.6); c.stroke(); }
    for (const f of flaws) { const v = rtVis(f, r); if (v < 1) continue; const a = clamp((v - 0.8) / 2.5, 0.15, 0.85); c.fillStyle = c.strokeStyle = `rgba(0,0,0,${a})`;
      if (f.k === "por") { for (let j = 0; j < f.np; j++) { c.beginPath(); c.arc(sx(f.x0 + f.h / 2 + j * f.h * 1.6), sz(f.z + (RG() - 0.5) * 2), Math.max(2.5, f.h * 1.6), 0, TAU); c.fill(); } }
      else if (f.k === "slag") { c.beginPath(); c.moveTo(sx(f.x0), sz(f.z)); for (let x = f.x0; x <= f.x1; x += 2) c.lineTo(sx(x), sz(f.z + Math.sin(x * 0.7) * 0.6 + (RG() - 0.5))); c.lineWidth = Math.max(3, f.h * 3); c.stroke(); }
      else { c.lineWidth = f.k === "lof" ? Math.max(2, f.h * 1.2) : 2; c.beginPath(); c.moveTo(sx(f.x0), sz(f.z)); for (let x = f.x0; x <= f.x1; x += 3) c.lineTo(sx(x), sz(f.z + (f.k === "crk" ? (RG() - 0.5) * 1.6 : 0))); c.stroke(); } }
    // утсан IQI (W10–W16) — эх үүсвэрийн тал, оёдлыг хөндлөн
    for (let k = 10; k <= 16; k++) { const x = sx(8 + (k - 10) * 3.2), vis = WIRE[k - 1] >= r.dv, a = vis ? clamp(0.25 + (WIRE[k - 1] / r.dv - 1) * 0.5, 0.25, 0.7) : 0.04; c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = Math.max(1, WIRE[k - 1] * 3.2); c.beginPath(); c.moveTo(x, sz(-25)); c.lineTo(x, sz(25)); c.stroke(); }
    c.fillStyle = "rgba(255,255,255,.85)"; c.font = F(20, 800); c.textAlign = "center"; c.textBaseline = "middle"; [0, 100, 200, 300].forEach((x) => c.fillText(String(x), sx(x), 22)); c.fillText("10FE", sx(18), H - 22); c.fillText(`WQ-${(seed % 9000) + 1000}`, sx(250), H - 22);
    marks.forEach((m, i) => { c.strokeStyle = "#facc15"; c.lineWidth = 3; c.strokeRect(sx(m.x) - 10, 44, 20, H - 88); txt(c, String(i + 1), sx(m.x), 56, { f: F(18, 800), c: "#facc15", a: "center" }); });
    if (P.meth === "RT") { c.strokeStyle = "#38bdf8"; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(sx(+P.mx), 36); c.lineTo(sx(+P.mx), H - 36); c.stroke(); c.setLineDash([]); }
    ftex.needsUpdate = true;
  }
  function mark() {
    if (!film) { X.note("Эхлээд рентген зураг ав", true); return; }
    marks.push({ x: +P.mx, ty: P.ft }); X.step(4); drawFilm(); paintOv();
    X.row(["RT", nf(+P.mx, 0), "—", "—", "—", "—", "—", "—", FTY[P.ft], "тэмдэглэв"]); X.note(`Хальсан дээр x = ${P.mx} мм-д «${FTY[P.ft]}» тэмдэглэв`);
  }
  // ---- MT / PT ----
  function surface() {
    const mt = P.meth !== "PT", t = tP(); if (P.meth === "UT" || P.meth === "RT") X.setParam("meth", "MT");
    const dir = P.yoke === "across" ? 1 : 2; if (mt) mtDone |= dir; surfI = [];
    for (let i = 0; i < flaws.length; i++) { const f = flaws[i], near = f.surf || (f.k === "por" && f.y + f.h / 2 > t - 1.2);
      if (!near) continue; if (mt && !(f.surf ? P.yoke === "across" : true)) continue; surfI.push(i); }
    drawSurf(); X.step(4); yoke.visible = mt; X.note(mt ? `MT (${P.yoke === "across" ? "ярм оёдлыг хөндлөн — уртааш хагарал" : "ярм оёдлын дагуу — хөндлөн хагарал"}): ${surfI.length ? surfI.length + " индикац" : "индикацгүй"}${mtDone !== 3 ? " — 90° эргүүлж давт (ISO 17638)" : ""}` : `PT: ${surfI.length ? surfI.length + " индикац" : "индикацгүй"} (зөвхөн гадаргуу руу нээлттэй)`);
    X.row([mt ? "MT" : "PT", "—", mt ? (P.yoke === "across" ? "хөндлөн" : "дагуу") : "—", "—", "—", "—", "—", "—", surfI.map((i) => FTY[flaws[i].k]).join(", ") || "индикацгүй", surfI.some((i) => PLANAR[flaws[i].k]) ? "тэнцэхгүй" : "тэнцэнэ"]);
  }
  function drawSurf() {
    const c = scx, W = 1024, H = 256, mt = P.meth !== "PT"; c.clearRect(0, 0, W, H);
    if (!surfI.length && !mtDone && P.meth !== "PT") { stex.needsUpdate = true; decal.visible = false; return; }
    c.fillStyle = mt ? "rgba(10,10,30,.35)" : "rgba(250,250,250,.75)"; c.fillRect(0, 0, W, H);
    for (const i of surfI) { const f = flaws[i], sx = (x) => x / LEN * W, sz = (z) => H / 2 + z / 40 * (H / 2); c.strokeStyle = mt ? "#bef264" : "#dc2626"; c.lineWidth = f.k === "por" ? 0 : 5; c.shadowColor = c.strokeStyle; c.shadowBlur = mt ? 14 : 4;
      if (f.k === "por") { c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(sx(f.x0 + 2), sz(f.z), 7, 0, TAU); c.fill(); } else { c.beginPath(); c.moveTo(sx(f.x0), sz(f.z)); c.lineTo(sx(f.x1), sz(f.z)); c.stroke(); } c.shadowBlur = 0; }
    stex.needsUpdate = true; decal.visible = true;
  }
  // ---- тайлан ----
  function report() {
    const t = tP(), n = flaws.length, hit = new Array(n).fill(0), how = flaws.map(() => []); let fc = 0, tyOk = 0, tyN = 0, dErr = 0, lErr = 0, nS = 0;
    for (const r of recs) { if (r.fi >= 0) { if (!hit[r.fi]) { hit[r.fi] = 1; how[r.fi].push("UT"); } tyN++; if (r.ty === flaws[r.fi].k) tyOk++; const f = flaws[r.fi]; dErr += Math.abs(r.d - (t - f.y)); lErr += Math.abs(r.l - f.l); nS++; } else if (r.ty !== "geo") fc++; }
    for (const m of marks) { let j = -1; flaws.forEach((f, i) => { if (m.x >= f.x0 - 8 && m.x <= f.x1 + 8) j = i; }); if (j < 0) fc++; else { if (!how[j].includes("RT")) how[j].push("RT"); hit[j] = 1; tyN++; if (m.ty === flaws[j].k) tyOk++; } }
    for (const i of surfI) { hit[i] = 1; if (!how[i].includes(P.meth === "PT" ? "PT" : "MT")) how[i].push(P.meth === "PT" ? "PT" : "MT"); }
    const det = hit.reduce((a, b) => a + b, 0), truthBad = flaws.some((f) => PLANAR[f.k] || (f.k === "slag" && f.l > t) || (f.k === "por" && f.h > Math.min(0.3 * t, 4)));
    const userBad = recs.some((r) => r.fi !== -1 && r.fi !== -2 && (PLANAR[r.ty] || (Number.isFinite(r.H) && r.H > al2(r.l, t)))) || marks.some((m) => PLANAR[m.ty]) || surfI.some((i) => PLANAR[flaws[i].k]);
    const score = Math.round(clamp(60 * det / Math.max(1, n) + 15 * (tyN ? tyOk / tyN : 0) + 10 * (nS ? clamp(1 - dErr / nS / 4, 0, 1) * 0.5 + clamp(1 - lErr / nS / 15, 0, 1) * 0.5 : 0) + (cal ? 5 : 0) + (dac ? 5 : 0) + (userBad === truthBad ? 5 : 0) - 8 * fc, 0, 100));
    rep = { score, det, n, fc }; revealOn(); X.step(5);
    X.result(`<b>Шалгалтын тайлан — ${score}/100.</b> Нуугдмал ${n} согогоос ${det}-ийг илрүүлсэн, худал дохио ${fc}. ` + flaws.map((f, i) => `${i + 1}) ${FTY[f.k]} x ${nf(f.x0, 0)}–${nf(f.x1, 0)} мм, гүн ${nf(t - f.y, 1)} мм → ${how[i].length ? how[i].join("+") : "<b>илрээгүй</b>"}`).join("; ") +
      `. Таны дүгнэлт: <b>${userBad ? "тэнцэхгүй" : "тэнцэнэ"}</b>, бодит: <b>${truthBad ? "тэнцэхгүй (засвар)" : "тэнцэнэ"}</b>. ${!cal ? "V1 калибровк хийгээгүй — гүн/байрлал алдаатай. " : ""}${!dac ? "DAC-гүй үед ISO 11666-аар үнэлэх боломжгүй. " : ""}Хавтгай согог (хагарал, дутуу хайлалт) UT-д тохирох өнцгөөр, эзэлхүүнт (сүв, шаар) RT-д сайн илэрнэ.`);
  }
  // ---- зураг ----
  function paintA(c, W, H, big) {
    const rg = range(), ml = big ? 46 : 30, mr = 10, mt = 10, mb = big ? 64 : 34, pw = W - ml - mr, ph = H - mt - mb, sx = (s) => ml + s / rg * pw, sy = (a) => mt + ph - clamp(a, 0, 110) / 100 * ph;
    c.fillStyle = "#03140a"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(125,255,178,.14)"; c.lineWidth = 1;
    for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(sx(rg * i / 10), mt); c.lineTo(sx(rg * i / 10), mt + ph); c.stroke(); c.beginPath(); c.moveTo(ml, sy(i * 10)); c.lineTo(ml + pw, sy(i * 10)); c.stroke(); }
    if (P.meth !== "UT") { txt(c, "UT идэвхгүй", W / 2, H / 2, { f: F(big ? 26 : 18, 700), c: "#4ade80", a: "center" }); return; }
    if (dac && dac.ang === +P.ang && dac.frq === P.frq) [[0, "#f472b6", []], [-6, "#fb923c", [6, 5]], [-10, "#facc15", [3, 5]], [-14, "#94a3b8", [2, 6]]].forEach(([d, col, ds]) => { c.strokeStyle = col; c.lineWidth = 2; c.setLineDash(ds); c.beginPath(); for (let i = 0; i <= 60; i++) { const s = 3 + (rg - 3) * i / 60, y = sy(dacAt(s) * Math.pow(10, d / 20)); i ? c.lineTo(sx(s), y) : c.moveTo(sx(s), y); } c.stroke(); c.setLineDash([]); });
    const N = Math.round(pw), sig = f4() ? 0.9 : 1.8, gl = Math.pow(10, (+P.G - G0()) / 20); c.strokeStyle = "#7dffb2"; c.lineWidth = big ? 2 : 1.5; c.beginPath();
    for (let i = 0; i <= N; i++) { const s = rg * i / N; let a = (grass[i % grass.length] * (0.5 + 0.5 * RV()) * (0.012 + 0.00025 * s) * 80 * gl) + (s < 3 ? 95 * (1 - s / 3) : 0);
      for (let k = 0; k < nE; k++) { const d = (s - sDisp(EC[k].s)) / sig; if (d > -4 && d < 4) a += pct(EC[k].E) * Math.exp(-d * d) * (0.62 + 0.38 * Math.abs(Math.cos(d * 3.4))); }
      i ? c.lineTo(ml + i, sy(a)) : c.moveTo(ml, sy(a)); }
    c.stroke(); c.fillStyle = "#86efac"; c.font = F(big ? 18 : 16, 600); c.textAlign = "center"; c.textBaseline = "top"; for (let i = 0; i <= 5; i++) c.fillText(String(Math.round(rg * i / 5)), sx(rg * i / 5), mt + ph + 4);
    const bi = top(); if (bi >= 0) { const e = EC[bi], sd = sDisp(e.s), gm = geom(sd), a = pct(e.E), H6 = dac ? 20 * Math.log10(a / dacAt(sd)) : NaN; dot(c, sx(sd), sy(a), 5, "#fde047");
      txt(c, `s ${nf(sd, 1)}  d ${nf(gm.d, 1)}  a ${nf(gm.a, 1)} мм  ${nf(Math.min(a, 110), 0)} %${Number.isFinite(H6) ? `  ${H6 >= 0 ? "+" : ""}${nf(H6, 1)} дБ` : ""}`, ml, H - (big ? 20 : 10), { f: F(big ? 19 : 16, 700), c: "#fde047" }); }
    txt(c, `${P.ang}° ${f4() ? "4" : "2"} МГц · ${nf(+P.G, 1)} дБ${cal ? "" : " · КАЛИБРОВКГҮЙ"}`, W - 8, 20, { f: F(big ? 18 : 16, 700), c: cal ? "#86efac" : "#fca5a5", a: "right" });
    if (big && scanN) { c.strokeStyle = "#38bdf8"; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= LEN; x += 2) { const y = H - mb + 8 + 22 - clamp(scanP[x], 0, 100) / 100 * 22; x ? c.lineTo(ml + x / LEN * pw, y) : c.moveTo(ml, y); } c.stroke(); }
  }
  const grass = new Float32Array(257); { const RG = rng(seed ^ 77); for (let i = 0; i < grass.length; i++) grass[i] = RG(); }
  function paintOv() {
    if (!P.zoom) return; const c = ov.ctx, W = ov.W, H = ov.H;
    if (P.meth === "RT") { ov.title("Рентген зураг — дарж байрлал сонгоно"); c.drawImage(fcv, 0, 0, W, H); }
    else if (P.meth === "UT") { ov.title("A-скан"); paintA(c, W, H, false); }
    else { ov.title(P.meth === "MT" ? "MT индикац (хэт ягаан гэрэл)" : "PT индикац"); c.fillStyle = "#334155"; c.fillRect(0, 0, W, H); c.drawImage(scv, 0, 0, W, H); }
  }

  const I = {
    title: "UT (ISO 17640), RT (ISO 17636-1), MT/PT: гагнаасын нуугдмал согогийг илрүүлж, байрлал ба хэмжээг тогтоох",
    goal: "S355 тулгаа гагнаасанд seed-ээр нуугдсан <b>сүв, шаар, хажуугийн дутуу хайлалт, үндэс нэвтрээгүй, хагарал</b> байна. Налуу хувиргагчийг <b>V1 блокоор калибровк</b> хийж, Ø3 SDH-аар <b>DAC</b> байгуулаад, хоёр талаас гүйлгэж A-скан дээрх цуурайн <b>s</b>-ээс гүн d = s·cosβ, зай a = s·sinβ-г олж, −6 дБ аргаар уртыг хэмжиж ISO 11666 (AL2)-оор үнэлнэ. <b>Рентген</b> зургийг kV, SFD, ил гаргалтаар тохируулж IQI мэдрэг чанарыг хангаад согогийг тэмдэглэнэ; <b>MT/PT</b>-ээр гадаргын хагарлыг хайна. Тайлангийн дараа бодит согогууд харагдана.",
    kit: ["Хэт авианы дефектоскоп, налуу хувиргагч 45°/60°/70° (4 МГц 8×9, 2 МГц 20×22)", "V1 (ISO 2400) ба Ø3 SDH харьцуулах блок, контакт гель", "Рентген аппарат 300 кВ, хальс C3/C5, Pb экран, утсан IQI 10FE (ISO 19232-1), негатоскоп", "AC соронзон ярм, флуоресцент нунтаг, хэт ягаан гэрэл; PT иж бүрдэл", "Цацрагийн дозиметр, хамгаалалтын бүс"],
    theory: "<p><b>Налуу хувиргагч:</b> индексийн цэгээс дууны зам s дагуу; гүн d = s·cosβ (1-р хөл), 2-р хөлд d = 2t − s·cosβ; гадаргын зай a = s·sinβ; хагас үсрэлт p/2 = t·tanβ, бүтэн үсрэлт 2t·tanβ. Хавтгай согог нь цацраг перпендикуляр тусахад хамгийн хүчтэй ойлгоно: V 60° ирмэгийн хананд 60° хувиргагч; үндэсний босоо согог ба ёроол «булангийн ойлт» үүсгэж 45°-д хүчтэй. Цацрагийн −6 дБ хагас өнцөг ≈ asin(0.51·λ/D).</p>" +
      "<p><b>DAC:</b> Ø3 мм SDH-ийн цуурайн өндрийг зайн дагуу холбосон муруй (H₀); бүртгэх түвшин H₀ − 14 дБ, үнэлэх түвшин H₀ − 10 дБ. <b>ISO 11666 AL2</b> (сургалтын): 8 ≤ t < 15 — l ≤ t: H₀ − 4 дБ, l > t: H₀ − 10 дБ; t ≥ 15 — l ≤ 0.5t: H₀, l ≤ t: H₀ − 6, l > t: H₀ − 10 дБ. Хавтгай гэж ангилагдсан индикацыг зөвшөөрөхгүй. Урт — −6 дБ уналтын арга.</p>" +
      "<p><b>Рентген (ISO 17636-1):</b> геометрийн бүдгэрэл U<sub>g</sub> = f·b/(SFD − b); A анги (SFD − b)/f ≥ 7.5·b<sup>2/3</sup>, B анги ≥ 15·b<sup>2/3</sup>; нягт A ≥ 2.0, B ≥ 2.3. kV бага байх тусам тодрол сайн (дээд хязгаар ≈ 120 + 5w кВ — сургалтын), ил гаргалт урт. Харагдах хамгийн нимгэн утас (W10…W16) нь шаардлагыг хангах ёстой. Хагарал зөвхөн цацрагтай зэрэгцээ үед тод; налуу дутуу хайлалт бүдэг.</p>" +
      "<p><b>MT (ISO 17638):</b> соронзон орон согогт перпендикуляр үед л нунтаг хуримтлагдана — ярмыг ~90°-аар хоёр байрлалд. <b>PT (ISO 3452-1):</b> зөвхөн гадаргуу руу нээлттэй согог, чиглэлээс үл хамаарна.</p>",
    safety: "Рентгенийг зөвхөн хамгаалалтын бүс тогтоож, дозиметртэй, гэрэл/дуут дохиотой ажиллуулна (ALARA; цацрагийн хяналтын бүсэд хүн байхгүй). MT-ийн флуоресцент нунтагт хэт ягаан гэрлийн нүдний хамгаалалт; PT-ийн аэрозоль шатамхай — агааржуулалт, гал гаргахгүй. Хэт авианы гель гулгамтгай — шалыг цэвэр байлга.",
    steps: ["V1 блокоор тэг цэг ба өнцгийг калибровк хийх", "Ø3 SDH блокоор DAC байгуулах (өсгөлтийг тааруулж)", "Хоёр талаас, 2 өнцгөөр гүйлгэж хамгийн их цуурайг бүртгэх (s → d, a, −6 дБ урт)", "Рентгенийг тохируулж ил гаргах (нягт, IQI, SFD)", "Хальсан дээр ба MT/PT-ээр индикацыг тэмдэглэх", "Тайлан гаргаж бодит согогтой харьцуулах"],
    params: [
      { k: "meth", n: "Арга", opts: [["UT", "Хэт авиа (UT)"], ["RT", "Рентген (RT)"], ["MT", "Соронзон нунтаг (MT)"], ["PT", "Нэвчүүлэх (PT)"]], v: "UT" },
      { k: "t", n: "Хавтангийн зузаан t", opts: [[10, "10 мм"], [15, "15 мм"], [20, "20 мм"], [25, "25 мм"], [30, "30 мм"]], v: 20 },
      { k: "ang", n: "Хувиргагчийн өнцөг β", opts: [[45, "45°"], [60, "60°"], [70, "70°"]], v: 60 },
      { k: "frq", n: "Хувиргагч", opts: [["4", "4 МГц, 8×9 мм"], ["2", "2 МГц, 20×22 мм"]], v: "4" },
      { k: "G", n: "Өсгөлт G", u: "дБ", min: 20, max: 80, step: 0.5, v: 46 },
      { k: "side", n: "Хувиргагчийн тал", opts: [["A", "A тал (−z)"], ["B", "B тал (+z)"]], v: "A" },
      { k: "py", n: "Тэнхлэгээс зай (индекс)", u: "мм", min: 5, max: 120, step: 0.5, v: 30 },
      { k: "px", n: "Оёдлын дагуух байрлал x", u: "мм", min: 0, max: 300, step: 1, v: 60 },
      { k: "kV", n: "Рентгений хүчдэл", u: "кВ", min: 100, max: 300, step: 5, v: 200 },
      { k: "sfd", n: "Эх үүсвэр–хальсны зай SFD", u: "мм", min: 300, max: 1000, step: 10, v: 700 },
      { k: "film", n: "Хальсны анги (ISO 11699-1)", opts: [["C5", "C5 (хурдан)"], ["C3", "C3 (нарийн ширхэг)"]], v: "C5" },
      { k: "mas", n: "Ил гаргалт", u: "мА·мин", min: 1, max: 40, step: 0.5, v: 8 },
      { k: "ft", n: "Индикацын төрөл (бүртгэл/тэмдэглэгээ)", opts: opts(Object.fromEntries(Object.entries(FTY).map(([k, n]) => [k, { n }]))), v: "por" },
      { k: "mx", n: "Хальсан дээрх тэмдэглэгээ x", u: "мм", min: 0, max: 300, step: 1, v: 150 },
      { k: "yoke", n: "MT ярмын байрлал", opts: [["across", "Оёдлыг хөндлөн (уртааш согог)"], ["along", "Оёдлын дагуу (хөндлөн согог)"]], v: "across" },
      { k: "zoom", n: "Томруулсан цонх (A-скан / хальс)", bool: true, v: true },
    ],
    actions: [{ k: "cal", n: "V1 блокоор калибровк", icon: "check" }, { k: "dac", n: "DAC байгуулах (Ø3 SDH)", icon: "rec" }, { k: "rec", n: "Индикац бүртгэх (UT)", pri: true, icon: "plus" }, { k: "scan", n: "Оёдлын дагуу скан (x)", icon: "play" },
      { k: "exp", n: "Рентген ил гаргах", icon: "zap" }, { k: "mark", n: "Хальсан дээр тэмдэглэх", icon: "tag" }, { k: "surf", n: "MT/PT шалгалт хийх", icon: "eye" }, { k: "rep", n: "Тайлан, бодит согог", icon: "info" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Оёдлын дагуу x, мм", y: "Цуурайн өндөр, % FSH", type: "line", series: [{ n: "Скан (хамгийн их цуурай)", c: "#0891b2" }, { n: "DAC − 10 дБ", c: "#f59e0b" }], xr: [0, 300], yr: [0, 110] },
    cols: ["Арга", "x, мм", "Тал/β · kV", "s, мм · SFD", "d, мм · D", "z, мм · U", "H, дБ · IQI", "l, мм · шаард.", "Төрөл", "Дүгнэлт"],
    view: { pos: [2.0, 3.3, 4.7], target: [0, 0.7, -0.3] },
    reset() { newSpec(false); ov.show(!!P.zoom); paintOv(); },
    onParam(k) {
      if (k === "t") newSpec(true);
      if (k === "ang" || k === "frq") { if (dac && (dac.ang !== +P.ang || dac.frq !== P.frq)) X.note("Хувиргагч солигдсон — DAC-г дахин байгуулна", true); cal = cal && k !== "frq" ? cal : false; if (k === "frq") X.note("Шинэ хувиргагч — V1 калибровкийг давт", true); }
      if (k === "meth") { yoke.visible = P.meth === "MT"; drawSurf(); if (P.meth === "RT") drawFilm(); }
      if (k === "yoke") yoke.rotation.y = P.yoke === "across" ? Math.PI / 2 : 0;
      if (k === "mx" || k === "meth") drawFilm();
      if (k === "zoom") ov.show(!!P.zoom);
      key = ""; placeProbe(); paintOv();
    },
    onAction(k) {
      if (k === "cal") calibrate();
      else if (k === "dac") buildDac();
      else if (k === "rec") record();
      else if (k === "scan") { if (st === "scan") { st = "idle"; X.setParam("px", Math.round(scanX)); } else { if (P.meth !== "UT") X.setParam("meth", "UT"); st = "scan"; scanX = 0; scanP.fill(0); scanN = 0; X.plotClear(); } acts(); }
      else if (k === "exp") expose();
      else if (k === "mark") mark();
      else if (k === "surf") surface();
      else if (k === "rep") report();
      else if (k === "new") { newSpec(false); X.note("Шинэ дээж — согогууд дахин нуугдлаа"); }
      key = ""; placeProbe(); paintOv();
    },
    tick(dt, t) {
      if (st === "scan") { acc += dt; const x0 = scanX; scanX = Math.min(LEN, scanX + 60 * dt);
        for (let x = Math.ceil(x0); x <= Math.floor(scanX); x++) { const n = echoes(x, +P.py, P.side); let mx = 0; for (let i = 0; i < n; i++) { const s = sDisp(EC[i].s); if (s > 3 && s < range()) mx = Math.max(mx, pct(EC[i].E)); } scanP[x] = Math.min(110, mx); scanN = x; if (x % 3 === 0) { X.plot(0, x, +scanP[x].toFixed(1)); if (dac) { const e = EC[top()] || null; if (e) X.plot(1, x, +(dacAt(sDisp(e.s)) * 0.316).toFixed(1)); } } }
        if (scanX >= LEN) { st = "idle"; X.setParam("px", LEN); acts(); X.note("Скан дууслаа — графикаас цуурайн оргилуудыг олж x-ийг тохируул"); X.step(2); } placeProbe(); key = ""; }
      if (xr0 > 0) { xr0 = Math.max(0, xr0 - dt); cone.visible = xr0 > 0.3; }
      const sfdW = clamp(+P.sfd, 300, 1000) * MM, t2 = tP(); xr.position.set(0, Y0 + t2 * MM + sfdW * 0.55, 0); xr.visible = P.meth === "RT";
      cone.position.set(0, Y0 + t2 * MM, 0); cone.scale.set(0.9, sfdW * 0.55, 0.9); cone.position.y += sfdW * 0.275; cone.rotation.x = Math.PI;
      yoke.position.set(0, Y0 + (t2 + capH) * MM, 0); decal.position.set(0, Y0 + (t2 + capH + 0.3) * MM, 0); decal.visible = decal.visible && (P.meth === "MT" || P.meth === "PT");
      if (g10(dt)) { const k2 = `${P.px}|${P.py}|${P.side}|${P.G}|${P.ang}|${P.frq}|${P.meth}|${cal}|${!!dac}|${Math.round(scanX)}|${t2}`; echoes(st === "scan" ? scanX : +P.px, +P.py, P.side);
        if (k2 !== key || P.meth === "UT") { key = k2; ut.scr.set((c, W, H) => paintA(c, W, H, true)); if (P.meth !== "RT") paintOv(); } }
      if (g4(dt)) { const bi = top(); setL(lblS, P.meth === "UT" && bi >= 0 ? `${nf(Math.min(110, pct(EC[bi].E)), 0)} % · s ${nf(sDisp(EC[bi].s), 1)} мм` : st === "scan" ? `x ${nf(scanX, 0)} мм` : ""); }
    },
    read() {
      const t = tP(), b = bUse() * D2R, r = rtCalc(); echoes(st === "scan" ? scanX : +P.px, +P.py, P.side); const bi = top(), e = bi >= 0 ? EC[bi] : null, sd = e ? sDisp(e.s) : NaN, gm = e ? geom(sd) : null;
      return [["Хагас / бүтэн үсрэлт", `${nf(t * Math.tan(b), 1)} / ${nf(2 * t * Math.tan(b), 1)}`, "мм"], ["Дэлгэцийн муж", String(range()), "мм"], ["Хамгийн их цуурай", e ? `${nf(Math.min(110, pct(e.E)), 0)} % · s ${nf(sd, 1)}` : "—"],
        ["Гүн d / зай a", gm ? `${nf(gm.d, 1)} / ${nf(gm.a, 1)} (${gm.leg}-р хөл)` : "—", "мм"], ["DAC-тэй харьцуулбал", e && dac ? nf(20 * Math.log10(pct(e.E) / dacAt(sd)), 1) : "—", "дБ"],
        ["Калибровк", cal ? `тийм (β ${nf(bTrue(), 1)}°)` : "үгүй"], ["Хальсны нягт D", nf(r.D, 2)], ["U_g / U", `${nf(r.ug, 2)} / ${nf(r.U, 2)}`, "мм"], ["IQI: харагдах / шаардах A", `W${r.wv} / W${r.rqA}`], ["SFD шалгуур A / B", `${r.fA ? "OK" : "✗"} / ${r.fB ? "OK" : "✗"}`], ["Бүртгэл / тэмдэглэгээ", `${recs.length} / ${marks.length}`]];
    },
    busy: () => st === "scan",
    snap() { return { seed, cal, dac, recs, marks, film: film ? { kV: film.kV, sfd: film.sfd, film: film.film, mas: film.mas } : null, mtDone, surfI, rep: !!rep }; },
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; newSpec(true); cal = !!s.cal; dac = s.dac && Array.isArray(s.dac.pts) ? s.dac : null;
      if (dac) { const pts = dac.pts.filter((p) => Array.isArray(p) && Number.isFinite(+p[0]) && Number.isFinite(+p[1])).map((p) => [+p[0], +p[1]]); dac = pts.length >= 2 ? { G: +dac.G || 0, ang: +dac.ang || 0, frq: dac.frq, pts } : null; }
      // хамтрагчийн бүртгэл: fi — согогийн индекс (−1 худал дохио, −2 геометр) эсвэл 0…flaws.length−1; мужаас гарсныг хаяна (flaws[r.fi].k-д унахаас сэргийлнэ)
      recs = Array.isArray(s.recs) ? s.recs.filter((r) => r && typeof r === "object" && Number.isInteger(r.fi) && r.fi >= -2 && r.fi < flaws.length).slice(0, 60) : []; marks = Array.isArray(s.marks) ? s.marks.slice(0, 60) : []; mtDone = s.mtDone | 0; surfI = Array.isArray(s.surfI) ? s.surfI.filter((i) => i >= 0 && i < flaws.length) : [];
      if (s.film) { const keep = [P.kV, P.sfd, P.film, P.mas]; P.kV = s.film.kV; P.sfd = s.film.sfd; P.film = s.film.film; P.mas = s.film.mas; film = { r: rtCalc(), ...s.film }; [P.kV, P.sfd, P.film, P.mas] = keep; }
      recs.forEach((r) => X.row(["UT", nf(r.x, 0), `${r.side}/${r.ang}°`, nf(r.s, 1), nf(r.d, 1), nf(r.z, 1), Number.isFinite(r.H) ? nf(r.H, 1) : "DAC алга", nf(r.l, 0), FTY[r.ty] || "", "—"]));
      drawFilm(); drawSurf(); if (s.rep) report(); placeProbe(); key = ""; paintOv();
    },
    dispose() { ov.cv.removeEventListener("pointerdown", ovDown); kill(spec); spec = null; revealOff(); revM?.dispose(); ftex.dispose(); stex.dispose(); bG.dispose(); beam.material.dispose(); prb.userData.g.dispose(); cone.geometry.dispose(); cone.material.dispose(); decal.geometry.dispose(); decal.material.dispose(); fpl.geometry.dispose(); fpl.material.dispose(); plM.dispose(); wdM.dispose(); },
  };
  return I;
};

/* ======================= qc — шаблоноор хэмжих, ISO 5817, макро, нугалах сорил (ISO 5173), ISO 9606-1 ======================= */
// ISO 5817:2014 хязгаар [B, C, D] (сургалтын параметр): t — зузаан, b — нүүр/үндэсний өргөн, a — нэрлэсэн хоолой
const LIM = {
  uc: { n: "5011 ирмэг идэгдэл h", f: (t) => [Math.min(0.5, 0.05 * t), Math.min(0.5, 0.1 * t), Math.min(1, 0.2 * t)] },
  he: { n: "502 нүүрний илүүдэл h", f: (t, b) => [Math.min(5, 1 + 0.1 * b), Math.min(7, 1 + 0.15 * b), Math.min(10, 1 + 0.25 * b)], c: true },
  cv: { n: "503 булангийн гүдгэр h", f: (t, b) => [Math.min(3, 1 + 0.1 * b), Math.min(4, 1 + 0.15 * b), Math.min(5, 1 + 0.25 * b)], c: true },
  rp: { n: "504 үндэсний илүүдэл h", f: (t, b) => [Math.min(3, 1 + 0.2 * b), Math.min(4, 1 + 0.6 * b), Math.min(5, 1 + b)], c: true },
  mis: { n: "507 ирмэгийн зөрөө h", f: (t) => [Math.min(3, 0.1 * t), Math.min(4, 0.15 * t), Math.min(5, 0.25 * t)] },
  asy: { n: "512 катетийн тэгш бус h", f: (t, b, a) => [1.5 + 0.15 * a, 2 + 0.15 * a, 2 + 0.2 * a] },
  ath: { n: "5213 хоолой дутуу h", f: (t, b, a) => [0.05, Math.min(1, 0.3 + 0.1 * a), Math.min(2, 0.3 + 0.1 * a)] },
  atk: { n: "5214 хоолой илүүдэл h", f: (t, b, a) => [Math.min(3, 1 + 0.15 * a), Math.min(4, 1 + 0.2 * a), 99], c: true },
};
const LV = ["B", "C", "D", "X"], LVN = { B: "B", C: "C", D: "D", X: "тэнцэхгүй" };
const lvOf = (v, lim) => v <= lim[0] + 1e-9 ? 0 : v <= lim[1] + 1e-9 ? 1 : v <= lim[2] + 1e-9 ? 2 : 3;
const QTY = { z1: "Катет z₁ (хэвтээ)", z2: "Катет z₂ (босоо)", a: "Хоолойн зузаан a", cv: "Овгор / гүдгэр h", rp: "Үндэсний илүүдэл h", uc: "Ирмэг идэгдэл h", mis: "Ирмэгийн зөрөө h" };

M.qc = (X) => {
  const P = X.p, TOPY = 0.12, TS = 10, AN = 5, XS = [50, 150, 250], LEN = 300;
  const fil = () => P.spec !== "but";
  let seed = mkSeed(), S = null, meas = {}, macro = null, bends = [], sub = null;
  // ---- seed-тэй дээж ----
  function gen() {
    const R = rng(seed), sev = [0.35, 0.9, 1.5][Math.floor(R() * 3)], st = [];
    const mis0 = Math.abs(0.3 + 0.6 * R.g()) * sev;
    for (let k = 0; k < 3; k++) {
      if (fil()) { const z1 = 7.1 + (0.3 + 0.55 * R.g()) * sev, z2 = 7.1 + (-0.35 + 0.55 * R.g()) * sev; st.push({ z1: clamp(z1, 4, 11), z2: clamp(z2, 4, 11), cv: clamp(0.8 + (0.5 + 0.8 * R.g()) * sev, 0.1, 4.5), uc: Math.max(0, (0.12 + 0.28 * R.g()) * sev) }); }
      else st.push({ he: clamp(1.6 + (0.5 + 0.7 * R.g()) * sev, 0.3, 6), bw: 14.8 + 0.8 * R.g(), rp: clamp(1.0 + (0.5 + 0.6 * R.g()) * sev, 0, 5), brw: 4.5 + 0.5 * R.g(), uc: Math.max(0, (0.1 + 0.28 * R.g()) * sev), mis: clamp(mis0 + 0.15 * R.g(), 0, 4) });
    }
    st.forEach((s) => { if (fil()) s.a = Math.min(s.z1, s.z2) / Math.SQRT2; });
    S = { sev, st, pen: 0.3 + R() * 1.8 / sev, lorf: R() < 0.25 * sev, lof: R() < 0.22 * sev, por: Math.floor(R() * 3 * sev), hard: R() < 0.12, lorfL: 2 + R() * 4, lofL: 2 + R() * 5, R };
  }
  const truthAt = (k, q) => { const s = S.st[k]; return q === "z1" ? s.z1 : q === "z2" ? s.z2 : q === "a" ? s.a : q === "cv" ? (fil() ? s.cv : s.he) : q === "rp" ? s.rp : q === "uc" ? s.uc : q === "mis" ? s.mis : NaN; };
  const okQ = (q) => fil() ? ["z1", "z2", "a", "cv", "uc"].includes(q) : ["cv", "rp", "uc", "mis"].includes(q);
  // ---- 3D ----
  const tab = table(X, 4.6, 3.0); X.add(tab.g, 0, 0, 0);
  const plM = own(X, "#7d858f", { m: 0.6, r: 0.42 }), bdM = own(X, "#a3aab3", { m: 0.7, r: 0.3, side: true }), ucM = own(X, "#111827", { r: 0.6, side: true }); [plM, bdM, ucM].forEach((m) => (m.userData.shared = true));
  let spec = null, web = null;
  // станцуудын хооронд шугаман интерполяц
  const at = (x, key) => { const st = S.st; if (x <= XS[0]) return st[0][key]; if (x >= XS[2]) return st[2][key]; const i = x < XS[1] ? 0 : 1, u = (x - XS[i]) / (XS[i + 1] - XS[i]); return lerp(st[i][key], st[i + 1][key], u); };
  function loft(fn, NX, NP) { // fn(x мм, s 0…1) → [z, y] мм; гадаргууг x-ийн дагуу NX огтлол, NP цэгээр
    const pos = new Float32Array(NX * NP * 3), idx = [];
    for (let i = 0; i < NX; i++) { const x = i / (NX - 1) * LEN; for (let j = 0; j < NP; j++) { const [z, y] = fn(x, j / (NP - 1)), o = (i * NP + j) * 3; pos[o] = (x - LEN / 2) * MM; pos[o + 1] = y * MM; pos[o + 2] = z * MM; } }
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NP - 1; j++) { const a = i * NP + j, b = a + NP; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function build() {
    if (spec) kill(spec); spec = new T.Group(); X.add(spec, 0, TOPY, 0); web = null;
    const box = (w, h, d, x, y, z, tag) => { const m = new T.Mesh(new T.BoxGeometry(w * MM, h * MM, d * MM), plM); m.position.set(x * MM, y * MM, z * MM); m.castShadow = m.receiveShadow = true; spec.add(m); if (tag) X.tag(m, tag); return m; };
    if (fil()) {
      box(LEN, TS, 130, 0, TS / 2, 45, `Суурь хавтан S355, ${TS} мм (ISO 9606-1 FW сорил)`);
      web = new T.Group(); web.position.set(0, TS * MM, -10 * MM); spec.add(web); const wm = new T.Mesh(new T.BoxGeometry(LEN * MM, 100 * MM, TS * MM), plM); wm.position.set(0, 50 * MM, 5 * MM); wm.castShadow = true; web.add(wm); X.tag(wm, `Босоо хавтан ${TS} мм — булангийн оёдол a${AN} (z ≈ 7.1 мм)`);
      const g = loft((x, s) => { const z1 = at(x, "z1"), z2 = at(x, "z2"), cv = at(x, "cv"), L = Math.hypot(z1, z2), nz = z2 / L, ny = z1 / L, b = 4 * s * (1 - s) * cv; return [z1 * (1 - s) + nz * b, TS + z2 * s + ny * b]; }, 61, 15);
      const bd = new T.Mesh(g, bdM); bd.castShadow = true; spec.add(bd); X.tag(bd, "Булангийн оёдол: катет z₁, z₂, гүдгэр, ирмэг идэгдэл — шаблоноор хэмжинэ");
      const ug = loft((x, s) => { const u = at(x, "uc"); return [-0.05 - u * 0.9 * (1 - Math.abs(2 * s - 1)), TS + at(x, "z2") + (s - 0.5) * 1.4]; }, 61, 5); const um = new T.Mesh(ug, ucM); spec.add(um); X.tag(um, "Босоо хавтангийн ирмэг дэх идэгдэл (5011)");
    } else {
      const mis0 = S.st[1].mis;
      box(LEN, TS, 120, 0, TS / 2, -61, `Сорилын хавтан S355, ${TS} мм (ISO 9606-1 BW, V 60°)`); box(LEN, TS, 120, 0, TS / 2 + mis0, 61, "Хоёр дахь хавтан — ирмэгийн зөрөө (507) байж болно");
      const g = loft((x, s) => { const bw = at(x, "bw"), he = at(x, "he"), m = at(x, "mis"), z = (s - 0.5) * bw; return [z, TS + m * s + he * (1 - (2 * z / bw) ** 2)]; }, 61, 17);
      const bd = new T.Mesh(g, bdM); bd.castShadow = true; spec.add(bd); X.tag(bd, "Нүүрний давхарга (cap): өргөн b, илүүдэл h (502)");
      const rg = loft((x, s) => { const bw = at(x, "brw"), rp = at(x, "rp"), z = (s - 0.5) * bw; return [z, -rp * (1 - (2 * z / bw) ** 2)]; }, 61, 11); rg.index.array.reverse(); rg.computeVertexNormals();
      const rm = new T.Mesh(rg, bdM); spec.add(rm); X.tag(rm, "Үндэсний овгор (504) — доороос");
      const ug = loft((x, s) => { const bw = at(x, "bw"), u = at(x, "uc"); return [bw / 2 + 0.4 * (s - 0.5) * 2, TS + at(x, "mis") - u * (1 - Math.abs(2 * s - 1)) + 0.03]; }, 61, 5); const um = new T.Mesh(ug, ucM); spec.add(um); X.tag(um, "Нүүрний ирмэг дэх идэгдэл (5011)");
      spec.position.y = TOPY + 0.06; [-1, 1].forEach((s) => { const b = X.box(3.2, 0.06, 0.3, "#475569"); b.position.set(0, -0.06, s * 0.8); spec.add(b); });
    }
    XS.forEach((x, k) => { const tx = X.text(String(k + 1), { w: 0.12, size: 64, color: "#ffffff", bg: "#b91c1c" }); tx.rotation.x = -Math.PI / 2; tx.position.set((x - LEN / 2) * MM, (fil() ? TS : TS + 0.1) * MM + 0.003, (fil() ? 70 : 30) * MM); spec.add(tx); });
  }
  // шаблонууд
  const [gcv, gcx] = canvas(256, 64); gcx.fillStyle = "#d1d5db"; gcx.fillRect(0, 0, 256, 64); gcx.fillStyle = "#111827"; for (let i = 0; i <= 40; i++) gcx.fillRect(8 + i * 6, 0, 1.5, i % 5 ? 14 : 26); gcx.font = F(16, 700); for (let i = 0; i <= 40; i += 10) gcx.fillText(String(i), 4 + i * 6, 44);
  const gTex = ctex(gcv), gM = own(X, "#ffffff", { m: 0.6, r: 0.35, map: gTex });
  const ushs = new T.Group(); X.g.add(ushs); { const b = new T.Mesh(new T.BoxGeometry(0.62, 0.22, 0.012), [gM, gM, gM, gM, gM, gM]); ushs.add(b); const sl = X.box(0.18, 0.3, 0.016, "#9ca3af", { m: 0.8, r: 0.3 }); sl.position.set(0.12, -0.15, 0.008); ushs.add(sl); X.tag(b, "Универсал шаблон УШС-3: катет, хоолой, овгор, идэгдэл, зөрөө, ирмэгийн өнцөг — 0.1 мм нарийвчлал"); }
  const leaf = new T.Group(); X.g.add(leaf); { const S2 = new T.Shape(); S2.moveTo(0, 0); S2.lineTo(0.5, 0); S2.lineTo(0.5, 0.12); S2.lineTo(0.12, 0.12); S2.lineTo(0, 0.25); S2.closePath(); const g = new T.ExtrudeGeometry(S2, { depth: 0.008, bevelEnabled: false }); const m = new T.Mesh(g, own(X, "#cbd5e1", { m: 0.85, r: 0.25 })); leaf.add(m); leaf.userData.g = g; leaf.userData.m = m.material; X.tag(m, "Навчин катетийн шаблон (3…12 мм, 0.5 мм алхам) — «тохирох/тохирохгүй»"); }
  const rest = { ushs: [1.55, TOPY + 0.012, 1.15], leaf: [1.0, TOPY + 0.008, 1.2] };
  let gA = null, gT = 0;
  // макро блок
  const [mcv, mcx] = canvas(512, 512), mTex = ctex(mcv), mFace = own(X, "#ffffff", { r: 0.5, map: mTex });
  const mBlk = new T.Mesh(new T.BoxGeometry(0.45, 0.45, 0.12), [plM, plM, plM, plM, mFace, plM]); mBlk.position.set(-1.7, TOPY + 0.225, 1.05); mBlk.rotation.y = 0.3; mBlk.visible = false; X.g.add(mBlk); X.tag(mBlk, "Макрошлиф: зүсэж, өнгөлж, 10 % HNO₃-аар сийлсэн хөндлөн огтлол (ISO 17639)");
  // нугалах төхөөрөмж (ISO 5173): хос булны дунд голыг түлхэнэ — сунах гадна тал камер руу харна
  const JX = 2.75, JZ = -0.6, BL = 200, BW = 30;
  const jig = new T.Group(); X.add(jig, JX, TOPY, JZ); jig.add(X.box(1.6, 0.08, 1.4, "#334155", { m: 0.5 }));
  const rolls = [-1, 1].map(() => { const r = X.cyl(0.12, 0.12, 0.5, "#9ca3af", { m: 0.85, r: 0.25 }); r.position.y = 0.08; jig.add(r); return r; });
  const former = X.cyl(0.2, 0.2, 0.5, "#e5e7eb", { m: 0.85, r: 0.2 }); former.position.y = 0.08; jig.add(former); X.tag(former, "Нугалах гол (D = k·t), хоёр булны хооронд түлхэнэ");
  const ram = X.box(0.12, 0.12, 0.6, "#1d4ed8", { m: 0.4 }); ram.position.y = 0.3; jig.add(ram); X.tag(ram, "Гидравлик бүлүүр");
  const [ccv, ccx] = canvas(512, 96), cTex = ctex(ccv), cMat = own(X, "#ffffff", { m: 0.5, r: 0.4, map: cTex }), sMat = own(X, "#8f969e", { m: 0.6, r: 0.4 });
  const sG = new T.BoxGeometry(BL * MM, BW * MM, TS * MM, 64, 1, 2), sP = sG.attributes.position, s0 = Float32Array.from(sP.array);
  const strip = new T.Mesh(sG, [sMat, sMat, sMat, sMat, cMat, sMat]); strip.position.y = 0.08 + BW / 2 * MM; strip.visible = false; jig.add(strip); X.tag(strip, "Хөндлөн нугалах дээж b = 30 мм, t = 10 мм — гагнаас голд нь");
  let bendT = -1, bendS = null; const gC = gate(10);
  function morph(th) {
    const R = (+P.Dk || 4) * TS / 2, ts = TS, rr = 12, xr = R + 1.5 * ts + rr, zr = ts + rr, pm = th / 2, Ro = R + ts;
    const zf = th < 1e-4 ? 0 : Math.min(ts + 2 * R + 80, zr + R - (rr + Ro - xr * Math.sin(pm)) / Math.max(0.12, Math.cos(pm)));
    for (let i = 0; i < sP.count; i++) { const s = s0[i * 3] / MM, n = s0[i * 3 + 2] / MM + ts / 2, y = s0[i * 3 + 1]; let x, z;
      if (Math.abs(s) <= R * pm || th < 1e-4) { const ph = th < 1e-4 ? 0 : s / R; x = th < 1e-4 ? s : Math.sin(ph) * (R + n); z = th < 1e-4 ? n : zf - R + Math.cos(ph) * (R + n); }
      else { const sg = Math.sign(s), pe = sg * pm, bx = Math.sin(pe) * (R + n), bz = zf - R + Math.cos(pe) * (R + n), d = s - sg * R * pm; x = bx + d * Math.cos(pe); z = bz - d * Math.sin(pe); }
      sP.setXYZ(i, x * MM, y, z * MM); }
    sP.needsUpdate = true; sG.computeVertexNormals();
    former.position.set(0, 0.08, (zf - R) * MM); ram.position.set(0, 0.3, (zf - R - R - 40) * MM); rolls[0].position.set(-xr * MM, 0.08, zr * MM); rolls[1].position.set(xr * MM, 0.08, zr * MM);
    former.scale.set(R / 20, 1, R / 20);
  }
  function crackTex(eps) {
    const c = ccx, W = 512, H = 96; c.fillStyle = "#8f969e"; c.fillRect(0, 0, W, H); const wz = 15 / BL * W; c.fillStyle = "#a8aeb6"; c.fillRect(W / 2 - wz, 0, wz * 2, H); c.fillStyle = "rgba(60,50,40,.25)"; c.fillRect(W / 2 - wz - 14, 0, 14, H); c.fillRect(W / 2 + wz, 0, 14, H);
    let mx = 0; const Rr = rng(seed ^ 0x1234);
    for (const d of bendS.defs) { const L = d.a * (eps > d.ec ? 1 + 6 * (eps - d.ec) : 0); if (L <= 0) continue; mx = Math.max(mx, L); const x = W / 2 + d.x / BL * W, y = d.y / BW * H, l = L / BL * W;
      c.strokeStyle = "#0b0b0b"; c.lineWidth = 2 + Math.min(4, L / 2); c.beginPath(); c.moveTo(x - l / 2, y); for (let k = 1; k <= 6; k++) c.lineTo(x - l / 2 + l * k / 6, y + (Rr() - 0.5) * 4); c.stroke(); }
    cTex.needsUpdate = true; return mx;
  }
  function startBend() {
    if (bendT >= 0) { X.note("Нугалалт явагдаж байна", true); return; }
    const ty = fil() ? "FRC" : P.bend, k = +P.Dk || 4, R = S.R;
    if (fil()) { fracture(); return; }
    // дээж дэх согогууд → сунах гадаргуугаас гүн (мм), хэмжээ
    const defs = [], ts = TS, tens = ty === "FBB" ? "cap" : ty === "RBB" ? "root" : "side";
    if (S.lof) defs.push({ a: S.lofL, dep: tens === "cap" ? 1.5 : tens === "root" ? ts - 2 : 0.5, x: (R() - 0.5) * 6, y: BW * (0.2 + 0.6 * R()) });
    if (S.lorf) defs.push({ a: S.lorfL, dep: tens === "root" ? 0.3 : tens === "cap" ? ts - 0.5 : 0.5, x: (R() - 0.5) * 3, y: BW * (0.2 + 0.6 * R()) });
    for (let i = 0; i < S.por; i++) defs.push({ a: 0.8 + R() * 1.2, dep: R() * ts, x: (R() - 0.5) * 10, y: BW * R() });
    if (S.hard) defs.push({ a: 3.5, dep: 0, x: 9, y: BW * 0.5, hard: true });
    if (tens !== "side") { const ucm = Math.max(...S.st.map((s) => s.uc)); if (tens === "cap" && ucm > 0.3) defs.push({ a: 1 + ucm * 3, dep: 0, x: 7.5, y: BW * 0.4 }); }
    defs.forEach((d) => (d.ec = d.hard ? 0.12 : 0.03 + 0.25 * d.dep / ts));
    bendS = { ty, k, defs, mx: 0 }; bendT = 0; strip.visible = true; X.plotClear(); X.chartCfg({ x: "Нугалах өнцөг, °", y: "Нээлттэй согог, мм", type: "line", series: [{ n: "Хамгийн их нээлттэй согог", c: "#e11d48" }], xr: [0, 180], yr: [0, 8], lines: [{ y: 3, n: "3 мм хязгаар", c: "#dc2626" }] });
    X.step(4); X.note(`${ty === "FBB" ? "Нүүрний" : ty === "RBB" ? "Үндэсний" : "Хажуугийн"} нугалалт: D = ${k}t = ${k * TS} мм, гадна эслэгийн суналт ε = t/(D + t) = ${nf(100 / (k + 1), 1)} %`);
  }
  function endBend() {
    const eps = 1 / (bendS.k + 1), mx = crackTex(eps), ok = mx <= 3, valid = bendS.k === 4 || (bendS.k < 4); bendT = -1;
    bends.push({ ty: bendS.ty, k: bendS.k, mx, ok, valid });
    X.row([bendS.ty, `D = ${bendS.k}t`, `${nf(100 * eps, 1)} %`, nf(mx, 1), ok ? "тэнцэнэ" : "тэнцэхгүй", bendS.k > 4 ? "D хэт их — сорил хүчингүй" : bendS.k < 4 ? "шаардлагаас хүнд" : "ISO 5173"]);
    X.note(`Нугалалт 180°: хамгийн их нээлттэй согог ${nf(mx, 1)} мм — ${ok ? "тэнцэнэ (≤ 3 мм)" : "тэнцэхгүй (> 3 мм)"}${bendS.k > 4 ? "; D = 4t-ээс их — ISO 15614-1-д хүчингүй" : ""}`, !ok);
  }
  function fracture() { // ISO 9017: босоо хавтанг хугалж хугарлын гадаргууг үзэх
    if (!web) return; bendT = 0; bendS = { ty: "FRC", k: 0, defs: [], mx: 0 }; X.step(4); X.note("Хугалах сорил (ISO 9017): босоо хавтанг үндэс рүү нь түлхэж хугална");
  }
  function endFracture() {
    bendT = -1; const ok = !S.lorf && S.por <= 1, mx = S.lorf ? S.lorfL : S.por ? 1.2 : 0; bends.push({ ty: "FRC", k: 0, mx, ok, valid: true });
    paintMacro(true); mBlk.visible = true; ovM.show(!!P.zoom); paintOv();
    X.row(["FRC (ISO 9017)", "—", "—", nf(mx, 1), ok ? "тэнцэнэ" : "тэнцэхгүй", S.lorf ? "үндэс хайлаагүй" : S.por ? `${S.por} сүв` : "цэвэр"]);
    X.note(`Хугарлын гадаргуу: ${S.lorf ? `үндэсний хайлаагүй хэсэг ≈ ${nf(S.lorfL, 1)} мм` : "үндэс бүрэн хайлсан"}${S.por ? `, ${S.por} сүв` : ""} — ${ok ? "тэнцэнэ" : "тэнцэхгүй"}`, !ok);
  }
  // ---- макро (процедур зураг) ----
  function paintMacro(frac) {
    const c = mcx, W = 512, H = 512, Rr = rng(seed ^ 0x77), sc = 18, s1 = S.st[1];
    c.fillStyle = "#9aa1a8"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 3) { c.fillStyle = `rgba(${Rr() < 0.5 ? 0 : 255},${Rr() < 0.5 ? 0 : 255},255,${0.03 + Rr() * 0.05})`; c.fillRect(0, y, W, 2); }
    const ox = fil() ? 150 : W / 2, oy = fil() ? 330 : 230, PX = (z) => ox + z * sc, PY = (y) => oy - y * sc;
    const poly = (pts, fill, stroke) => { c.beginPath(); pts.forEach(([z, y], i) => (i ? c.lineTo(PX(z), PY(y)) : c.moveTo(PX(z), PY(y)))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); } };
    if (fil()) {
      c.fillStyle = "#5b6168"; c.fillRect(0, PY(0), W, H); c.fillRect(PX(-TS), 0, TS * sc, PY(0)); // хавтангууд (бараан — сийлсэн)
      const p = S.pen, z1 = s1.z1, z2 = s1.z2, cv = s1.cv, face = []; for (let i = 0; i <= 16; i++) { const s = i / 16, L = Math.hypot(z1, z2), b = 4 * s * (1 - s) * cv; face.push([z1 * (1 - s) + z2 / L * b, z2 * s + z1 / L * b]); }
      poly([[-1.2 - p * 0.4, -p * 0.6], ...face, [-1.4, z2 + 0.5]], "rgba(70,60,50,.55)"); // HAZ
      poly([[-p * 0.5, -p * 0.7], ...face, [-0.2, z2]], "#c8bfae", "#3f3a33");
      for (let i = 0; i < 26; i++) { const s = (i + 0.5) / 26, f = face[Math.round(s * 16)]; c.strokeStyle = "rgba(90,80,65,.5)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(PX(f[0] * 0.15), PY(f[1] * 0.15)); c.lineTo(PX(f[0] * 0.92), PY(f[1] * 0.92)); c.stroke(); }
      if (S.lorf) { c.strokeStyle = "#000"; c.lineWidth = 4; c.beginPath(); c.moveTo(PX(0), PY(0)); c.lineTo(PX(1.6), PY(0)); c.stroke(); }
      txt(c, `p ≈ ${nf(p, 1)} мм`, PX(1.5), PY(-1.6), { f: F(20, 800), c: "#0f172a" });
    } else {
      const t = TS, gw = (y) => 1 + Math.max(0, y - 1.5) * Math.tan(30 * D2R), m = s1.mis;
      c.fillStyle = "#5b6168"; c.fillRect(0, PY(t), W / 2, t * sc); c.fillRect(W / 2, PY(t + m), W / 2, t * sc);
      const L = [[-1, 0], [-1, 1.5], [-gw(t), t], [-s1.bw / 2, t]], Rt = [[s1.bw / 2, t + m], [gw(t), t + m], [1, 1.5 + m], [1, m]], top = [], bot = [];
      for (let i = 0; i <= 12; i++) { const z = (i / 12 - 0.5) * s1.bw; top.push([z, t + m * (i / 12) + s1.he * (1 - (2 * z / s1.bw) ** 2)]); }
      for (let i = 12; i >= 0; i--) { const z = (i / 12 - 0.5) * s1.brw; bot.push([z, m * (i / 12) - s1.rp * (1 - (2 * z / s1.brw) ** 2)]); }
      poly([...L.map(([z, y]) => [z - 1.5, y]), ...top, ...Rt.map(([z, y]) => [z + 1.5, y]), ...bot], "rgba(70,60,50,.55)");
      poly([...L, ...top, ...Rt, ...bot], "#c8bfae", "#3f3a33");
      [0.35, 0.7].forEach((f) => { c.strokeStyle = "rgba(63,58,51,.7)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(PX(-gw(t * f) - 0.3), PY(t * f)); c.quadraticCurveTo(PX(0), PY(t * f + 1.6), PX(gw(t * f) + 0.3), PY(t * f + m * f)); c.stroke(); });
      if (S.lof) { c.strokeStyle = "#000"; c.lineWidth = 4; c.beginPath(); c.moveTo(PX(-gw(t * 0.55)), PY(t * 0.55)); c.lineTo(PX(-gw(t * 0.55 + S.lofL * 0.6)), PY(t * 0.55 + S.lofL * 0.6)); c.stroke(); }
      if (S.lorf) { c.strokeStyle = "#000"; c.lineWidth = 4; c.beginPath(); c.moveTo(PX(1), PY(0)); c.lineTo(PX(1), PY(1.5)); c.stroke(); }
    }
    for (let i = 0; i < S.por; i++) dot(c, PX(fil() ? 1 + Rr() * 3 : (Rr() - 0.5) * 6), PY(fil() ? 1 + Rr() * 3 : 2 + Rr() * 6), 4 + Rr() * 3, "#050505");
    c.fillStyle = "#0f172a"; c.fillRect(20, H - 40, 5 * sc, 8); txt(c, "5 мм", 20, H - 56, { f: F(20, 800), c: "#0f172a" });
    txt(c, frac ? "Хугарлын гадаргуу (ISO 9017)" : "Макро · 10 % HNO₃ · ст. 2", 20, 26, { f: F(22, 800), c: "#0f172a" });
    if (frac && fil()) { c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(0, 60, W, 30); }
    mTex.needsUpdate = true;
  }
  const ovM = X.overlay({ title: "Макрошлиф", w: 300, h: 300, hidden: true, onClose: () => X.setParam("zoom", false) });
  const paintOv = () => { if (!P.zoom || !mBlk.visible) { ovM.show(false); return; } ovM.show(true); ovM.ctx.drawImage(mcv, 0, 0, ovM.W, ovM.H); };
  // ---- хэмжилт, дүгнэлт ----
  function measure(k) {
    const q = P.qty, gz = P.gauge;
    if (!okQ(q)) { X.note(`«${QTY[q]}» нь ${fil() ? "булангийн" : "тулгаа"} оёдолд хамаарахгүй`, true); return false; }
    if (gz === "leaf" && !["z1", "z2", "a"].includes(q)) { X.note("Навчин шаблон зөвхөн катет ба хоолойг хэмжинэ — УШС-3 ашигла", true); return false; }
    const R = rng(seed ^ (k * 131 + q.length * 17 + (gz === "leaf" ? 5 : 0))), tv = truthAt(k, q);
    const v = gz === "leaf" ? Math.floor(tv / 0.5) * 0.5 : Math.max(0, Math.round((tv + 0.07 * R.g()) * 10) / 10);
    (meas[q] ||= [null, null, null])[k] = v; X.row([`Ст. ${k + 1}`, QTY[q], gz === "leaf" ? "навчин" : "УШС-3", nf(v, 1), "—", "хэмжилт"]);
    gA = { g: gz === "leaf" ? leaf : ushs, k }; gT = 0; return true;
  }
  function imperf() { // хэмжилт (байхгүй бол — хэмжээгүй) → ISO 5817 түвшин
    const out = [], g = (q, k) => meas[q]?.[k];
    for (let k = 0; k < 3; k++) {
      if (fil()) { const z1 = g("z1", k), z2 = g("z2", k), a = g("a", k), cv = g("cv", k), uc = g("uc", k);
        if (z1 != null && z2 != null) out.push(["asy", Math.abs(z1 - z2), k]); if (a != null) { out.push(["ath", Math.max(0, AN - a), k]); out.push(["atk", Math.max(0, a - AN), k]); }
        if (cv != null) out.push(["cv", cv, k]); if (uc != null) out.push(["uc", uc, k]); }
      else { const he = g("cv", k), rp = g("rp", k), uc = g("uc", k), mis = g("mis", k), s = S.st[k];
        if (he != null) out.push(["he", he, k, s.bw]); if (rp != null) out.push(["rp", rp, k, s.brw]); if (uc != null) out.push(["uc", uc, k]); if (mis != null) out.push(["mis", mis, k]); }
    }
    return out.map(([id, v, k, b]) => { const lim = LIM[id].f(TS, b ?? (fil() ? 2 * AN : 15), AN); return { id, v, k, lim, lv: lvOf(v, lim) }; });
  }
  function truthLv() { const saved = meas; meas = {}; const qs = fil() ? ["z1", "z2", "a", "cv", "uc"] : ["cv", "rp", "uc", "mis"]; for (const q of qs) meas[q] = [0, 1, 2].map((k) => truthAt(k, q)); const r = imperf(); meas = saved; return r; }
  function chartBars() { const im = imperf(); if (!im.length) return; const best = {}; im.forEach((r) => { const ra = r.v / Math.max(1e-3, r.lim[0]); if (!(r.id in best) || ra > best[r.id]) best[r.id] = ra; });
    X.chartCfg({ x: "Төрөл (ISO 6520-1)", y: "хэмжсэн / B хязгаар", xr: undefined, yr: undefined, lines: [{ y: 1, n: "B", c: "#16a34a" }] }); X.bars(Object.entries(best).map(([id, ra]) => [id === "he" ? "502" : id === "cv" ? "503" : id === "rp" ? "504" : id === "uc" ? "5011" : id === "mis" ? "507" : id === "asy" ? "512" : id === "ath" ? "5213" : "5214", +Math.min(6, ra).toFixed(2), ra <= 1 ? "#16a34a" : "#e11d48"])); }
  function submit() {
    const tr = truthLv(), tl = tr.reduce((m, r) => Math.max(m, r.lv), 0), ul = LV.indexOf(P.lvl);
    const vis96 = tr.every((r) => r.lv <= (LIM[r.id].c ? 1 : 0)), bendOk = fil() ? bends.some((b) => b.ty === "FRC" && b.ok) : ["FBB", "RBB"].every((ty) => bends.some((b) => b.ty === ty && b.ok && b.k === 4));
    const bendDone = fil() ? bends.some((b) => b.ty === "FRC") : ["FBB", "RBB"].every((ty) => bends.some((b) => b.ty === ty && b.k === 4)), qOk = vis96 && (bendDone ? bendOk : !S.lorf && !S.lof && !S.hard);
    const need = fil() ? 5 : 4, cov = Object.keys(meas).filter((q) => okQ(q) && meas[q].filter((v) => v != null).length >= 2).length;
    const score = Math.round(clamp(30 * cov / need + (ul === tl ? 30 : Math.abs(ul - tl) === 1 ? 12 : 0) + (((P.q96 === "pass") === qOk) ? 25 : 0) + (macro ? 5 : 0) + (bendDone ? 10 : 0), 0, 100));
    sub = { score, tl, qOk };
    const worst = tr.filter((r) => r.lv === tl).map((r) => `${LIM[r.id].n} = ${nf(r.v, 1)} мм (ст. ${r.k + 1}; B ≤ ${nf(r.lim[0], 1)}, C ≤ ${nf(r.lim[1], 1)}, D ≤ ${r.lim[2] > 50 ? "—" : nf(r.lim[2], 1)})`);
    X.result(`<b>Дүгнэлт — ${score}/100.</b> Бодит түвшин: <b>${LVN[LV[tl]]}</b> (таных: ${LVN[P.lvl]}); шийдвэрлэх: ${worst.slice(0, 3).join("; ")}. ISO 9606-1: <b>${qOk ? "тэнцсэн" : "тэнцээгүй"}</b> (таных: ${P.q96 === "pass" ? "тэнцсэн" : "тэнцээгүй"}) — нүдэн үзлэг B түвшин (502, 503, 504, 5214-т C), ${fil() ? "хугалах сорил" : "FBB + RBB, D = 4t"}${bendDone ? "" : " — сорил хийгээгүй!"}. Хэмжилтийн хамрах хүрээ ${cov}/${need}.${S.hard ? " HAZ хатуу (мартенсит) — нугалахад хагарна." : ""}`);
    X.step(5);
  }
  function newSpec(keep) { if (!keep) seed = mkSeed(); gen(); meas = {}; macro = null; bends = []; sub = null; bendT = -1; bendS = null; build(); mBlk.visible = false; strip.visible = false; morph(0); ovM.show(false); X.clearRows(); X.result(null); X.plotClear(); gA = null; ushs.position.set(...rest.ushs); ushs.rotation.set(-Math.PI / 2, 0, 0); leaf.position.set(...rest.leaf); leaf.rotation.set(-Math.PI / 2, 0, 0.3); }

  const I = {
    title: "Гагнаасын хэмжилтийн хяналт: шаблон, ISO 5817 түвшин, макрошлиф, нугалах сорил (ISO 5173), ISO 9606-1",
    goal: "Гагнуурчны мэргэшлийн сорилын дээжийг (ISO 9606-1: булангийн FW эсвэл тулгаа BW) <b>шаблоноор</b> 3 цэгт хэмжиж — катет z, хоолой a = 0.7z, гүдгэр/овгор, ирмэг идэгдэл, ирмэгийн зөрөө — <b>ISO 5817</b>-ийн B, C, D түвшинтэй тулгана. <b>Макрошлифээр</b> нэвтрэлт ба дотоод согогийг харж, <b>нугалах</b> (FBB, RBB; D = 4t) эсвэл <b>хугалах</b> (ISO 9017) сорилоор нээлттэй согогийг (≤ 3 мм) шалгаад гагнуурчин тэнцсэн эсэхийг шийднэ.",
    kit: ["Универсал шаблон УШС-3 (0.1 мм), навчин катетийн шаблон 3–12 мм", "Хөндлөн дээж зүсэх хөрөө, өнгөлгөөний цаас P80–P1200, 10 % HNO₃ (Ниталь)", "Нугалах төхөөрөмж: хос бул, D = 2t…5t гол, гидравлик бүлүүр", "Сорилын дээж S355, t = 10 мм (FW a5 / BW V60°)", "ISO 5817, ISO 6520-1, ISO 5173, ISO 9017, ISO 9606-1"],
    theory: "<p><b>Булангийн оёдол:</b> катет z, нэрлэсэн хоолой a = z/√2 ≈ 0.7z (тэгш хажуут гурвалжны өндөр). Тэгш бус катетэд a = min(z₁, z₂)/√2.</p>" +
      "<p><b>ISO 5817 хязгаар (B / C / D, сургалтын):</b> 5011 ирмэг идэгдэл: 0.05t / 0.1t (≤ 0.5) / 0.2t (≤ 1 мм); 502 нүүрний илүүдэл: 1 + 0.1b (≤ 5) / 1 + 0.15b (≤ 7) / 1 + 0.25b (≤ 10); 503 гүдгэр: 1 + 0.1b (≤ 3) / 1 + 0.15b (≤ 4) / 1 + 0.25b (≤ 5); 504 үндэсний илүүдэл: 1 + 0.2b (≤ 3) / 1 + 0.6b (≤ 4) / 1 + b (≤ 5); 507 зөрөө: 0.1t (≤ 3) / 0.15t (≤ 4) / 0.25t (≤ 5); 512 тэгш бус: 1.5 + 0.15a / 2 + 0.15a / 2 + 0.2a; 5213 хоолой дутуу: B — зөвшөөрөхгүй, C ≤ 0.3 + 0.1a (≤ 1), D ≤ 0.3 + 0.1a (≤ 2); 5214 хоолой илүүдэл: 1 + 0.15a (≤ 3) / 1 + 0.2a (≤ 4) / хязгааргүй. Оёдлын түвшин = хамгийн муу согогийн түвшин.</p>" +
      "<p><b>Нугалах сорил (ISO 5173):</b> гадна эслэгийн суналт ε = t/(D + t); A ≥ 20 % гангийн хувьд D = 4t (ε = 20 %), булны зай D + 3t. Хүлээн авах (ISO 15614-1, ISO 9606-1): аль ч чиглэлд 3 мм-ээс их нээлттэй согоггүй. <b>ISO 9606-1</b>: нүдэн үзлэг — B түвшин (502, 503, 504, 5214 — C), дээр нь BW-д нугалах/RT, FW-д хугалах эсвэл макро.</p>",
    safety: "Нугалах төхөөрөмжийн хамгаалалтын хаалгыг хаа — хагарсан дээж үсэрч болно. Ниталь (HNO₃ + спирт) идэмхий ба шатамхай: бээлий, нүдний шил, соруулгатай шүүгээнд. Хөрөөдөхөд дээжийг хавчаарт бэхэл.",
    steps: ["Дээжийг нүдээр үзэж станцуудыг тэмдэглэх", "Шаблоноор бүх хэмжигдэхүүнийг 3 цэгт хэмжих", "ISO 5817-ийн хүснэгтээр согог бүрийн түвшинг тогтоох", "Макрошлиф хийж нэвтрэлт, дотоод согогийг харах", "Нугалах (FBB, RBB) эсвэл хугалах сорил", "ISO 5817 түвшин ба ISO 9606-1 дүгнэлтээ илгээх"],
    params: [
      { k: "spec", n: "Сорилын дээж", opts: [["fil", "FW: булангийн a5, t = 10 мм"], ["but", "BW: тулгаа V60°, t = 10 мм"]], v: "fil" },
      { k: "gauge", n: "Хэмжих багаж", opts: [["ushs", "УШС-3 универсал (0.1 мм)"], ["leaf", "Навчин катетийн (0.5 мм)"]], v: "ushs" },
      { k: "qty", n: "Хэмжигдэхүүн", opts: Object.entries(QTY), v: "z1" },
      { k: "stn", n: "Хэмжих цэг", opts: [[0, "Станц 1 (x = 50)"], [1, "Станц 2 (x = 150)"], [2, "Станц 3 (x = 250)"]], v: 0 },
      { k: "bend", n: "Нугалах төрөл (BW)", opts: [["FBB", "Нүүрний (FBB)"], ["RBB", "Үндэсний (RBB)"], ["SBB", "Хажуугийн (SBB, t ≥ 12)"]], v: "FBB" },
      { k: "Dk", n: "Голын диаметр D", opts: [[2, "D = 2t"], [3, "D = 3t"], [4, "D = 4t (A ≥ 20 %)"], [5, "D = 5t"]], v: 4 },
      { k: "lvl", n: "Таны үнэлгээ (ISO 5817)", opts: [["B", "B түвшин"], ["C", "C түвшин"], ["D", "D түвшин"], ["X", "Тэнцэхгүй (< D)"]], v: "B" },
      { k: "q96", n: "ISO 9606-1 дүгнэлт", opts: [["pass", "Тэнцсэн"], ["fail", "Тэнцээгүй"]], v: "pass" },
      { k: "zoom", n: "Макро/хугарлыг томоор харах", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Шаблоноор хэмжих", pri: true, icon: "check" }, { k: "all", n: "3 цэгт хэмжих", icon: "rec" }, { k: "macro", n: "Макрошлиф хийх", icon: "eye" }, { k: "bend", n: "Нугалах / хугалах сорил", icon: "zap" }, { k: "sub", n: "Дүгнэлт илгээх", icon: "info" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Төрөл (ISO 6520-1)", y: "хэмжсэн / B хязгаар", type: "line", series: [{ n: "" }] },
    cols: ["Цэг / сорил", "Хэмжигдэхүүн / D", "Багаж / ε", "Утга, мм", "Үнэлгээ", "Тэмдэглэл"],
    view: { pos: [1.5, 3.1, 4.9], target: [0.7, 0.4, -0.1] },
    reset() { newSpec(false); },
    onParam(k) {
      if (k === "spec") { newSpec(true); X.setParam("qty", fil() ? "z1" : "cv"); }
      if (k === "zoom") paintOv();
      if (k === "qty" || k === "gauge") X.step(1);
    },
    onAction(k) {
      if (k === "meas") { if (measure(+P.stn || 0)) { X.step(1); chartBars(); } }
      else if (k === "all") { let ok = false; for (let i = 0; i < 3; i++) ok = measure(i) || ok; if (ok) { X.step(1); X.step(2); chartBars(); } }
      else if (k === "macro") { macro = { p: S.pen }; paintMacro(false); mBlk.visible = true; paintOv(); X.step(3);
        X.row(["Макро ст. 2", fil() ? "нэвтрэлт p" : "огтлол", "Ниталь", fil() ? nf(S.pen, 1) : "—", S.lorf || S.lof || S.por > 1 ? "согогтой" : "цэвэр", [S.lorf ? "үндэс хайлаагүй" : "", S.lof ? "хажуугийн дутуу хайлалт" : "", S.por ? `${S.por} сүв` : ""].filter(Boolean).join(", ") || "—"]); }
      else if (k === "bend") startBend();
      else if (k === "sub") submit();
      else if (k === "new") { newSpec(false); X.note("Шинэ дээж"); }
    },
    tick(dt) {
      if (gA) { gT = Math.min(1, gT + dt * 1.6); const e = sm(0, 1, gT), g = gA.g, x = (XS[gA.k] - LEN / 2) * MM, tgt = fil() ? [x, TOPY + (TS + 6) * MM, 0.06] : [x, TOPY + 0.06 + (TS + 8) * MM, 0], r0 = g === ushs ? rest.ushs : rest.leaf;
        g.position.set(lerp(r0[0], tgt[0], e), lerp(r0[1], tgt[1], e) + Math.sin(Math.PI * e) * 0.25, lerp(r0[2], tgt[2], e)); g.rotation.set(lerp(-Math.PI / 2, 0, e), lerp(0, Math.PI / 2, e), fil() ? lerp(0, -Math.PI / 4, e) : 0); }
      if (bendT >= 0 && bendS) {
        bendT = Math.min(1, bendT + dt / (bendS.ty === "FRC" ? 2.0 : 4.5)); const e = sm(0, 1, bendT);
        if (bendS.ty === "FRC") { if (web) web.rotation.x = -e * 1.1; if (bendT >= 1) endFracture(); }
        else { const th = e * Math.PI; morph(th); if (gC(dt) || bendT >= 1) { const eps = (1 / (bendS.k + 1)) * Math.min(1, th / (Math.PI * 0.6)), mx = crackTex(eps); X.plot(0, +(th * R2D).toFixed(0), +mx.toFixed(2)); } if (bendT >= 1) endBend(); }
      }
    },
    read() {
      const tl = imperf(), worst = tl.reduce((m, r) => Math.max(m, r.lv), -1), last = bends[bends.length - 1];
      return [["Дээж", fil() ? "FW a5, t 10 (PB)" : "BW V60°, t 10 (PA)"], ["Хэмжилт", `${Object.values(meas).reduce((a, v) => a + v.filter((x) => x != null).length, 0)} утга`], ["Хамгийн муу (хэмжсэнээр)", worst < 0 ? "—" : LVN[LV[worst]]],
        ["Нэрлэсэн a / z", fil() ? `${AN} / ${nf(AN * Math.SQRT2, 1)}` : "—", "мм"], ["Нугалах ε (D = " + P.Dk + "t)", nf(100 / ((+P.Dk || 4) + 1), 1), "%"], ["Булны зай D + 3t", nf((+P.Dk || 4) * TS + 3 * TS, 0), "мм"],
        ["Сүүлийн сорил", last ? `${last.ty}: ${nf(last.mx, 1)} мм — ${last.ok ? "OK" : "✗"}` : "—"], ["Макро", macro ? "хийсэн" : "—"]];
    },
    busy: () => bendT >= 0,
    snap() { return { seed, meas, macro: !!macro, bends, sub: !!sub }; },
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; newSpec(true); meas = {};
      if (s.meas && typeof s.meas === "object") for (const q of Object.keys(QTY)) { const a = s.meas[q]; if (Array.isArray(a)) meas[q] = [0, 1, 2].map((k) => Number.isFinite(+a[k]) && a[k] != null ? +a[k] : null); }
      bends = Array.isArray(s.bends) ? s.bends.slice(0, 20).map((b) => ({ ty: String(b.ty), k: +b.k || 0, mx: +b.mx || 0, ok: !!b.ok, valid: !!b.valid })) : [];
      if (s.macro) { macro = { p: S.pen }; paintMacro(false); mBlk.visible = true; paintOv(); } chartBars(); if (s.sub) submit();
    },
    dispose() { kill(spec); spec = null; gTex.dispose(); gM.dispose(); mTex.dispose(); mFace.dispose(); mBlk.geometry.dispose(); cTex.dispose(); cMat.dispose(); sMat.dispose(); sG.dispose(); leaf.userData.g.dispose(); leaf.userData.m.dispose(); plM.dispose(); bdM.dispose(); ucM.dispose(); },
  };
  return I;
};

/* ======================= haz — Розенталийн дулааны талбар, HAZ-ын бүс, дулааны мөчлөг, хатуулаг ======================= */
const KS = 0.030, RHOC = 0.0047, AS = KS / RHOC, TM = 1495, TCG = 1100;   // W/(мм·К), Ж/(мм³·К), мм²/с, солидус, том ширхэгийн босго
// K₀(x)·eˣ (Абрамовиц–Стеган 9.8.5–9.8.6) — нимгэн хавтангийн шийдэд
function K0e(x) {
  if (x <= 2) { const t = x / 3.75, t2 = t * t, I0 = 1 + t2 * (3.5156229 + t2 * (3.0899424 + t2 * (1.2067492 + t2 * (0.2659732 + t2 * (0.0360768 + t2 * 0.0045813))))), y = x * x / 4;
    return (-Math.log(x / 2) * I0 - 0.57721566 + y * (0.4227842 + y * (0.23069756 + y * (0.0348859 + y * (0.00262698 + y * (0.0001075 + y * 0.0000074)))))) * Math.exp(x); }
  const y = 2 / x; return (1.25331414 + y * (-0.07832358 + y * (0.02189568 + y * (-0.01062446 + y * (0.00587872 + y * (-0.0025154 + y * 0.00053208)))))) / Math.sqrt(x);
}
const GL_K0 = "float K0e(float x){ if (x <= 2.0) { float t = x / 3.75; float t2 = t * t; float I0 = 1.0 + t2 * (3.5156229 + t2 * (3.0899424 + t2 * (1.2067492 + t2 * (0.2659732 + t2 * (0.0360768 + t2 * 0.0045813))))); float y = x * x / 4.0;\n" +
  " return (-log(x / 2.0) * I0 - 0.57721566 + y * (0.4227842 + y * (0.23069756 + y * (0.0348859 + y * (0.00262698 + y * (0.0001075 + y * 0.0000074)))))) * exp(x); }\n" +
  " float y = 2.0 / x; return (1.25331414 + y * (-0.07832358 + y * (0.02189568 + y * (-0.01062446 + y * (0.00587872 + y * (-0.0025154 + y * 0.00053208)))))) / sqrt(x); }\n";
// термограммын өнгө (JS ба GLSL ижил)
function heatRGB(T, T0, out) {
  const u = clamp((T - T0) / (1600 - T0), 0, 1), st = [[0, 0.05, 0.08, 0.35], [0.2, 0, 0.55, 0.95], [0.42, 0.1, 0.85, 0.35], [0.62, 1, 0.9, 0.1], [0.85, 1, 0.35, 0.05], [1, 1, 1, 0.92]];
  for (let i = 1; i < st.length; i++) if (u <= st[i][0]) { const a = st[i - 1], b = st[i], f = sm(a[0], b[0], u); out[0] = lerp(a[1], b[1], f); out[1] = lerp(a[2], b[2], f); out[2] = lerp(a[3], b[3], f); return out; }
  out[0] = 1; out[1] = 1; out[2] = 0.92; return out;
}

M.haz = (X) => {
  const P = X.p, LOW = isLow(), Y0 = 0.42, HX = 150, HZ = 100;
  const ST = () => STEEL[P.steel] || STEEL.s355, PRk = () => (PROC[P.proc] || PROC.p135).k, tP = () => +P.t || 10;
  const qW = () => PRk() * +P.U * +P.I, vv = () => Math.max(0.5, +P.v), qv = () => qW() / vv();
  const tau = () => tP() * Math.sqrt(RHOC * (550 - +P.T0) / qv());                 // Адамсын харьцангуй зузаан
  const is3 = () => P.model === "3d" ? true : P.model === "2d" ? false : tau() > 0.75;
  const K = { m3: true, q: 5000, lam: 0.4, T0: 20, d: 10 };   // Tr-ийн тогтмолууд — kc() параметр/кадр бүрт шинэчилнэ
  const kc = () => { K.m3 = is3(); K.q = qW(); K.lam = vv() / (2 * AS); K.T0 = +P.T0 || 20; K.d = tP(); };
  const Tr = (xi, z, dep) => {
    if (K.m3) { const R = Math.max(0.5, Math.sqrt(xi * xi + z * z + dep * dep)); return K.T0 + K.q / (TAU * KS * R) * Math.exp(-K.lam * (xi + R)); }
    const r = Math.max(0.5, Math.sqrt(xi * xi + z * z)); return K.T0 + K.q / (TAU * KS * K.d) * Math.exp(-K.lam * (xi + r)) * K0e(K.lam * r); };
  // оргил T: ξ-ийн дагуу бүдүүн хайлт (эх үүсвэрийн ойролцоо нягт) → алтан огтлолоор нарийсгах (T(ξ) нэг оргилтой)
  const NPK = 36, XIP = Float32Array.from({ length: NPK + 1 }, (_, j) => 4 - 700 * (j / NPK) ** 2), GR = 0.381966;
  function tPeak(z, dep, ximin = -1e9) {
    let m = -1e9, jb = -1; for (let j = 0; j <= NPK; j++) { const xi = XIP[j]; if (xi < ximin) break; const T = Tr(xi, z, dep); if (T > m) { m = T; jb = j; } }
    if (jb < 0) return +P.T0;
    let a = Math.max(ximin, jb < NPK ? XIP[jb + 1] : XIP[jb]), b = jb > 0 ? XIP[jb - 1] : XIP[0];
    for (let k = 0; k < 14; k++) { const c1 = b - (b - a) * (1 - GR), c2 = a + (b - a) * (1 - GR); if (Tr(c1, z, dep) > Tr(c2, z, dep)) b = c2; else a = c1; }
    return Math.min(Math.max(m, Tr((a + b) / 2, z, dep)), 3000);
  }
  function t85At(z, dep) { // цэгийн t₈/₅ — эх үүсвэрийн араас ξ-ээр алхаж 800, 500 °C-ийг огтлох
    let xi = 0, st = 0.25, x8 = NaN, x5 = NaN, Tp = -1, n = 0; while (n++ < 3000) { const T = Tr(xi, z, dep); if (T > Tp) Tp = T; else if (T < Tp) { if (Number.isNaN(x8) && T <= 800) x8 = xi; if (T <= 500) { x5 = xi; break; } } xi -= st; st *= 1.012; }
    return Tp < 800 || Number.isNaN(x5) ? NaN : (x8 - x5) / vv();
  }
  const t85cl = () => { const T0 = +P.T0, a = 1 / (500 - T0), b = 1 / (800 - T0); return is3() ? qv() / (TAU * KS) * (a - b) : qv() * qv() / (4 * Math.PI * KS * RHOC * tP() * tP()) * (a * a - b * b); };
  function zoneOf(Tp) { const s = ST(); return Tp >= TM ? 0 : Tp >= TCG ? 1 : Tp >= ac3Of(s) ? 2 : Tp >= ac1Of(s) ? 3 : Tp >= 600 ? 4 : 5; }
  const ZN = ["FZ хайлсан бүс", "CGHAZ том ширхэгт", "FGHAZ нормчлогдсон", "ICHAZ хэсэгчлэн хувирсан", "SCHAZ хувираагүй (зөөлрөл)", "Үндсэн металл"];
  const ZC = [[0.95, 0.91, 0.82], [0.49, 0.18, 0.07], [0.76, 0.25, 0.05], [0.96, 0.62, 0.04], [0.99, 0.9, 0.54], [0.58, 0.64, 0.72]];
  function hvOf(Tp, t8) { const s = ST(), a1 = ac1Of(s), a3 = ac3Of(s), t = Number.isFinite(t8) ? t8 : t85cl();
    if (Tp >= TM) return hvHaz(WM, t).hv; if (Tp >= TCG) return hvHaz(s, t, 1).hv; if (Tp >= a3) return Math.max(s.hv * 0.95, hvHaz(s, t, 0.3).hv);
    if (Tp >= a1) { const f = clamp((Tp - a1) / (a3 - a1), 0, 1), Cg = Math.min(0.8, s.C / Math.max(0.12, f)); return (1 - f) * s.hv + f * hvHaz(s, t, 0.3, Cg).hv; }
    return s.hv - (s.qt ? (s.hv - 200) * 0.35 * sm(500, a1, Tp) : 0); }
  const fzW = () => { let a = 0, b = 60; if (tPeak(0, 0) < TM) return 0; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (tPeak(m, 0) >= TM) a = m; else b = m; } return a; };
  const zAt = (Tc) => { let a = 0, b = 90; if (tPeak(0, 0) < Tc) return 0; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (tPeak(m, 0) >= Tc) a = m; else b = m; } return a; };
  const penD = () => { if (!is3()) return tPeak(0, 0) >= TM ? tP() : 0; let a = 0, b = tP(); if (tPeak(0, 0) < TM) return 0; for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (tPeak(0, m) >= TM) a = m; else b = m; } return a; };
  const betaD = () => { const Pi = qv() / (tP() * tP()); return 0.12 * Pi * Math.exp(-Pi / 30); };   // өнцгийн хэв гажилт, ° (Окерблом хэлбэрийн, сургалтын)

  /* ---- 3D ---- */
  const tab = table(X, 4.6, 3.0); X.add(tab.g, 0, 0, 0);
  [-1.25, 1.25].forEach((x) => X.add(X.box(0.3, Y0 - 0.12, 2.3, "#475569", { m: 0.5 }), x, 0.12, 0));
  const topM = new T.ShaderMaterial({
    uniforms: { uX: { value: -1e4 }, uQ: { value: 5000 }, uV: { value: 5 }, uK: { value: KS }, uA: { value: AS }, uD: { value: 10 }, uT0: { value: 20 }, uM: { value: 0 }, uAc1: { value: 720 }, uAc3: { value: 850 }, uOn: { value: 0 }, uReal: { value: 0 }, uTime: { value: 0 } },
    vertexShader: "varying vec3 vP;\nvoid main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uX, uQ, uV, uK, uA, uD, uT0, uM, uAc1, uAc3, uOn, uReal, uTime; varying vec3 vP;\n" + GL_K0 +
      "float Tr(float xi, float z){ float lam = uV / (2.0 * uA); if (uM < 0.5) { float R = max(0.5, sqrt(xi * xi + z * z)); return uT0 + uQ / (6.2831853 * uK * R) * exp(-lam * (xi + R)); }\n" +
      " float r = max(0.5, sqrt(xi * xi + z * z)); return uT0 + uQ / (6.2831853 * uK * uD) * exp(-lam * (xi + r)) * K0e(lam * r); }\n" +
      "vec3 heat(float T){ float u = clamp((T - uT0) / (1600.0 - uT0), 0.0, 1.0); vec3 c = mix(vec3(0.05, 0.08, 0.35), vec3(0.0, 0.55, 0.95), smoothstep(0.0, 0.2, u)); c = mix(c, vec3(0.1, 0.85, 0.35), smoothstep(0.2, 0.42, u));\n" +
      " c = mix(c, vec3(1.0, 0.9, 0.1), smoothstep(0.42, 0.62, u)); c = mix(c, vec3(1.0, 0.35, 0.05), smoothstep(0.62, 0.85, u)); return mix(c, vec3(1.0, 1.0, 0.92), smoothstep(0.88, 1.0, u)); }\n" +
      "float iso(float T, float L){ float w = max(fwidth(T), 1e-3); return 1.0 - smoothstep(0.0, 1.6, abs(T - L) / w); }\n" +
      "void main(){ float xi = vP.x - uX; float z = vP.z; float T = uOn > 0.5 ? Tr(xi, z) : uT0;\n" +
      " float pk = uT0; if (uOn > 0.5 && xi < 0.0) { for (int i = 0; i <= 24; i++) { float s = -0.17 * float(i * i); if (s < xi) break; pk = max(pk, Tr(s, z)); } }\n" +
      " vec3 steel = vec3(0.42, 0.45, 0.49) * (0.92 + 0.08 * fract(sin(dot(floor(vP.xz * 2.0), vec2(12.9, 78.2))) * 43758.5));\n" +
      " float bead = step(1495.0, pk); float rip = 0.85 + 0.15 * sin(vP.x * 2.2 - abs(z) * 0.6); vec3 c;\n" +
      " if (uReal < 0.5) { c = mix(steel, heat(T), smoothstep(uT0 + 10.0, uT0 + 60.0, T)); c = mix(c, vec3(0.75, 0.76, 0.78) * rip, bead * (1.0 - smoothstep(500.0, 900.0, T)));\n" +
      "  float l = max(max(iso(T, 1495.0), iso(T, 1100.0)), max(max(iso(T, uAc3), iso(T, uAc1)), max(iso(T, 800.0), iso(T, 500.0)))); c = mix(c, vec3(1.0), 0.85 * l * step(uT0 + 30.0, T)); }\n" +
      " else { vec3 ox = steel; ox = mix(ox, vec3(0.82, 0.68, 0.35), smoothstep(200.0, 250.0, pk)); ox = mix(ox, vec3(0.55, 0.35, 0.2), smoothstep(260.0, 290.0, pk)); ox = mix(ox, vec3(0.32, 0.22, 0.48), smoothstep(290.0, 320.0, pk)); ox = mix(ox, vec3(0.2, 0.3, 0.55), smoothstep(320.0, 360.0, pk)); ox = mix(ox, vec3(0.3, 0.31, 0.33), smoothstep(420.0, 600.0, pk));\n" +
      "  c = mix(ox, vec3(0.72, 0.73, 0.75) * rip, bead); vec3 glow = mix(vec3(0.5, 0.02, 0.0), vec3(1.0, 0.45, 0.05), smoothstep(650.0, 1000.0, T)); glow = mix(glow, vec3(1.0, 0.95, 0.75), smoothstep(1100.0, 1495.0, T)); c = mix(c, glow * 1.6, smoothstep(520.0, 800.0, T)); }\n" +
      " gl_FragColor = linearToOutputTexel(vec4(c, 1.0)); }",
    extensions: { derivatives: true }, toneMapped: false });
  topM.userData.shared = true;
  const sideM = own(X, "#5f6670", { m: 0.55, r: 0.45 }); sideM.userData.shared = true;
  const secM = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }); secM.userData.shared = true;
  const halves = [-1, 1].map((sg) => { const g = new T.Group(); g.scale.setScalar(MM); X.g.add(g); return { sg, g, back: null, front: null, sec: null }; });
  let NYs = 8; const NZs = 44;
  function buildPlate() {
    const t = tP(); NYs = clamp(Math.round(t / 0.7), 6, 26);
    for (const h of halves) {
      for (const m of [h.back, h.front, h.sec]) if (m) { m.geometry.dispose(); h.g.remove(m); }
      h.g.position.set(0, Y0 + t * MM, 0); h.g.rotation.x = 0;
      const mk = (cx) => { const geo = new T.BoxGeometry(HX, t, HZ); geo.translate(cx, -t / 2, h.sg * HZ / 2); const m = new T.Mesh(geo, [sideM, sideM, topM, sideM, sideM, sideM]); m.castShadow = m.receiveShadow = true; h.g.add(m); X.tag(m, `Хавтан ${ST().n}, ${t} мм — дээд гадаргуу дээр T талбар (Розенталь)`); return m; };
      h.back = mk(-HX / 2); h.front = mk(HX / 2);
      const nv = (NZs + 1) * (NYs + 1), pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = [];
      for (let j = 0; j <= NYs; j++) for (let i = 0; i <= NZs; i++) { const o = (j * (NZs + 1) + i) * 3; pos[o] = 0.4; pos[o + 1] = -t * j / NYs; pos[o + 2] = h.sg * HZ * Math.pow(i / NZs, 1.8); col[o] = ZC[5][0]; col[o + 1] = ZC[5][1]; col[o + 2] = ZC[5][2]; }
      for (let j = 0; j < NYs; j++) for (let i = 0; i < NZs; i++) { const a = j * (NZs + 1) + i, b = a + 1, c = a + NZs + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
      const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(pos, 3)); const cA = new T.BufferAttribute(col, 3); cA.setUsage(T.DynamicDrawUsage); sg.setAttribute("color", cA); sg.setIndex(idx);
      h.sec = new T.Mesh(sg, secM); h.g.add(h.sec); X.tag(h.sec, "Хөндлөн огтлол x = 0: одоогийн T / оргил T-ийн бүс / хатуулаг");
    }
    cutVis();
  }
  // огтлолыг зөвхөн нум унтарсны дараа ил гаргана (бодит лабораторид ч гагнасны дараа зүсдэг)
  const cutVis = () => halves.forEach((h) => { if (h.front) h.front.visible = !(P.cut && st !== "run"); });
  // горелк, нум
  const torch = new T.Group(); X.g.add(torch); { const b = X.cyl(0.08, 0.06, 1.0, "#1f2937", { r: 0.4 }); b.position.y = 0.12; torch.add(b); const n = X.cyl(0.06, 0.04, 0.14, "#b87333", { m: 0.85, r: 0.3 }); torch.add(n); } torch.rotation.z = -0.2;
  const arcG = new T.CylinderGeometry(0.5, 1, 1, 16, 2, true); arcG.translate(0, 0.5, 0); const arcM = glowMat(X, { core: "#f5f7ff", edge: "#7b8cff", sharp: 1.4, jet: 9, flick: 0.3 }), arc = new T.Mesh(arcG, arcM); arc.renderOrder = 8; arc.raycast = () => {}; X.g.add(arc);
  const hTex = haloTex(), hal = halo(X, hTex, "#e0e8ff"), light = new T.PointLight(X.col("#dbe6ff"), 0, 6, 2); X.g.add(light);
  const SP = particles(X, LOW ? 250 : 700, {});
  // термопарууд, бүртгэгч
  const tcs = [0, 1, 2, 3].map((i) => { const g = new T.Group(); X.g.add(g); const r = X.cyl(0.012, 0.012, 0.32, ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6"][i], { r: 0.4 }); g.add(r); const h = X.sphere(0.03, "#e5e7eb", { seg: 10 }); h.position.y = 0.32; g.add(h);
    X.tag(r, `Термопар ${i + 1} (K төрөл, 0.5 мм, гадаргууд гагнасан)`, () => { const d = cyc[i]; X.note(`ТП${i + 1}: z = ${nf(zTC(i), 1)} мм, T_max = ${nf(d.pk, 0)} °C, t₈/₅ = ${Number.isFinite(d.t85) ? nf(d.t85, 1) + " с" : "—"} → ${ZN[zoneOf(d.pk)]}`); }); return g; });
  const logr = X.device({ w: 1.2, h: 0.8, d: 0.9, color: "#111827", screen: { w: 0.95, h: 0.46, y: 0.52, px: 360, bg: "#04120a", fg: "#7dffb2" }, label: "DAQ 4×K" });
  X.add(logr.g, -2.9, 0, 0.9, 0.6); X.tag(logr.g, "Өгөгдөл бүртгэгч: 4 сувгийн K термопар, 50 Гц");
  const wires = [null, null, null, null];
  const hvIM = new T.InstancedMesh(new T.OctahedronGeometry(0.5, 0), new T.MeshBasicMaterial({ color: X.col("#111827") }), 101); hvIM.count = 0; hvIM.frustumCulled = false; halves[1].g.add(hvIM);
  const lblS = X.label("", [0, 1.4, 0.6], { cls: "big" }); lblS.show(false); X.label("Бүртгэгч", [-2.9, 1.15, 0.9]);
  /* ---- төлөв ---- */
  let st = "idle", tw = 0, xs = -1e4, acc = 0, beta = 0, betaT = 0, seed = mkSeed(), RV = rng(seed), trav = null, done = false, rdK = "", rdC = [0, 0, 0];
  const zTC = (i) => +P.y1 + i * +P.dy, cyc = [0, 1, 2, 3].map(() => ({ pk: 20, t8: NaN, t5: NaN, t85: NaN, last: 20 }));
  const g8 = gate(8), g3 = gate(3), g4 = gate(4), gp = gate(4); const rgb = [0, 0, 0], LGL = ["", "", "", ""];
  function uni() { kc(); const u = topM.uniforms, s = ST(); u.uQ.value = qW(); u.uV.value = vv(); u.uD.value = tP(); u.uT0.value = +P.T0; u.uM.value = is3() ? 0 : 1; u.uAc1.value = ac1Of(s); u.uAc3.value = ac3Of(s); u.uX.value = xs; u.uOn.value = st !== "idle" || done ? 1 : 0; u.uReal.value = P.surf === "real" ? 1 : 0; }
  function colorSec() {   // хоёр хагас тэгш хэмтэй — нэгийг тооцоод нөгөөд хуулна
    const ximin = -xs, mode = P.sec, t8 = t85cl(), on = st !== "idle" || done, h0 = halves[0], h1 = halves[1];
    if (!h0.sec || !h1.sec) return; const pA = h0.sec.geometry.attributes.position, cA = h0.sec.geometry.attributes.color, cB = h1.sec.geometry.attributes.color;
    for (let i = 0; i < pA.count; i++) { const z = Math.abs(pA.getZ(i)), dep = -pA.getY(i);
      if (!on) { rgb[0] = ZC[5][0]; rgb[1] = ZC[5][1]; rgb[2] = ZC[5][2]; }
      else if (mode === "cur") { const T = Tr(0 - xs, z, dep); if (T < +P.T0 + 10) { rgb[0] = ZC[5][0]; rgb[1] = ZC[5][1]; rgb[2] = ZC[5][2]; } else heatRGB(T, +P.T0, rgb); }
      else { const Tp = tPeak(z, dep, ximin); if (mode === "zone") { const c = ZC[zoneOf(Tp)]; rgb[0] = c[0]; rgb[1] = c[1]; rgb[2] = c[2]; } else { const hv = hvOf(Tp, t8), u = clamp((hv - 150) / 350, 0, 1); heatRGB(+P.T0 + u * (1600 - +P.T0), +P.T0, rgb); } }
      cA.setXYZ(i, rgb[0], rgb[1], rgb[2]); cB.setXYZ(i, rgb[0], rgb[1], rgb[2]); }
    cA.needsUpdate = cB.needsUpdate = true;
  }
  function resetRun() {
    st = "idle"; tw = 0; xs = -1e4; done = false; beta = betaT = 0; trav = null; hvIM.count = 0; cyc.forEach((c) => { c.pk = +P.T0; c.t8 = c.t5 = c.t85 = NaN; c.last = +P.T0; });
    halves.forEach((h) => (h.g.rotation.x = 0)); X.plotClear(); X.chartCfg({ x: "t, с", y: "T, °C", type: "line", series: [0, 1, 2, 3].map((i) => ({ n: `ТП${i + 1} z=${nf(zTC(i), 1)}`, c: ["#ef4444", "#f59e0b", "#16a34a", "#2563eb"][i] })), xr: undefined, yr: [0, 1500], lines: [{ y: 800, n: "800 °C", c: "#f97316" }, { y: 500, n: "500 °C", c: "#0ea5e9" }] });
    macZ = null; uni(); colorSec(); placeTC(); acts(); paintMac();
  }
  function placeTC() {   // термопар ба утсыг (бүртгэгч → толгой) шинэчилнэ — зөвхөн параметр өөрчлөгдөхөд
    for (let i = 0; i < 4; i++) { const y = Y0 + tP() * MM, z = zTC(i) * MM; tcs[i].position.set(-3 * MM, y, z);
      if (wires[i]) { wires[i].geometry.dispose(); X.g.remove(wires[i]); }
      wires[i] = X.add(X.tube([[-2.45, 0.62, 0.85 + i * 0.04], [-1.7, 0.16, 1.25 + i * 0.05], [-0.7, 0.55, 0.9], [-0.03, y + 0.33, z]], 0.008, ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6"][i], { seg: 24 })); }
  }
  function acts() { X.act("run", st === "run" || st === "cool" ? { n: "Зогсоох", icon: "stop" } : { n: done ? "Дахин гагнах (шинэ хавтан)" : "Гагнаж эхлэх", icon: "play" }); X.act("cam", { n: camC ? "Ерөнхий харагдац" : "Огтлол руу ойртох" }); cutVis(); }
  // огтлолын макро (2D цонх): оргил T-ийн бүсийн тор — гагнасны дараа / хатуулгийн мөр хэмжихэд л тооцно
  const ovS = X.overlay({ title: "Хөндлөн огтлол x = 0 (макро)", w: 360, h: 290, hidden: true, onClose: () => X.setParam("mac", false) });
  const ZCS = ZC.map((k) => `rgb(${k[0] * 255 | 0},${k[1] * 255 | 0},${k[2] * 255 | 0})`), ZSH = ["FZ", "CGHAZ", "FGHAZ", "ICHAZ", "SCHAZ", "ҮМ"];
  let macZ = null, camC = false;
  function calcMac() {
    kc(); const t = tP(), Wz = clamp(zAt(600) * 1.35 + 2, 8, 40), NZ = 48, NY = clamp(Math.round(t / 0.5), 8, 40), zb = new Uint8Array(NZ * NY), ximin = -xs;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NZ; i++) zb[j * NZ + i] = zoneOf(tPeak((i + 0.5) / NZ * Wz, (j + 0.5) / NY * t, ximin));
    macZ = { Wz, NZ, NY, zb, t };
  }
  function paintMac() {
    if (!P.mac) { ovS.show(false); return; } ovS.show(true);
    const c = ovS.ctx, W = ovS.W, H = ovS.H; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H); c.font = "16px system-ui, sans-serif"; c.textBaseline = "middle";
    if (!macZ) { c.fillStyle = "#e2e8f0"; c.textAlign = "center"; c.fillText("Гагнаж дууссаны дараа", W / 2, H / 2 - 12); c.fillText("огтлолын бүсүүд энд гарна", W / 2, H / 2 + 12); return; }
    const { Wz, NZ, NY, zb, t } = macZ, s = Math.min((W - 24) / (2 * Wz), (H - 104) / t), x0 = W / 2, y0 = 12, cw = Wz / NZ * s, ch = t / NY * s;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NZ; i++) { c.fillStyle = ZCS[zb[j * NZ + i]]; c.fillRect(x0 + i * cw - 0.4, y0 + j * ch - 0.4, cw + 0.8, ch + 0.8); c.fillRect(x0 - (i + 1) * cw - 0.4, y0 + j * ch - 0.4, cw + 0.8, ch + 0.8); }
    c.strokeStyle = "#94a3b8"; c.lineWidth = 1; c.strokeRect(x0 - Wz * s, y0, 2 * Wz * s, t * s);
    if (trav) { c.fillStyle = "#0b0f19"; for (const [z] of trav.pts) { if (Math.abs(z) > Wz) continue; const px = x0 + z * s, py = y0 + trav.dep * s; c.beginPath(); c.moveTo(px, py - 3); c.lineTo(px + 3, py); c.lineTo(px, py + 3); c.lineTo(px - 3, py); c.fill(); } }
    const yb = y0 + t * s + 22; c.textAlign = "left";
    ZSH.forEach((n, i) => { const x = 12 + (i % 3) * 114, y = yb + (i / 3 | 0) * 24; c.fillStyle = ZCS[i]; c.fillRect(x, y - 7, 14, 14); c.fillStyle = "#e2e8f0"; c.fillText(n, x + 20, y); });
    const bar = 5 * s, by = yb + 52; c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.beginPath(); c.moveTo(12, by); c.lineTo(12 + bar, by); c.stroke(); c.fillStyle = "#e2e8f0"; c.fillText(`5 мм · d = ${t} мм`, 20 + bar, by);
  }
  function stepSim(h) {
    tw += h; xs = -HX + vv() * tw;
    if (st === "run" && xs >= HX) { st = "cool"; X.note("Нум унтарлаа — хөргөлт (виртуал эх үүсвэр цааш хөдөлнө)"); acts(); }
    let all = true;
    for (let i = 0; i < 4; i++) { const c = cyc[i], T = Tr(-3 - xs, zTC(i), 0); if (T > c.pk) c.pk = T; if (T < c.pk - 1) { if (Number.isNaN(c.t8) && c.last > 800 && T <= 800) c.t8 = tw - h * (800 - T) / Math.max(1e-6, c.last - T); if (Number.isNaN(c.t5) && c.last > 500 && T <= 500) { c.t5 = tw - h * (500 - T) / Math.max(1e-6, c.last - T); if (!Number.isNaN(c.t8)) c.t85 = c.t5 - c.t8; } }
      c.last = T; if (T > 200 || xs < 30) all = false; }
    if (st === "cool" && (all || tw > 600)) finish();
  }
  function finish() {
    st = "idle"; done = true; betaT = betaD(); X.step(2); X.step(3); acts(); colorSec(); calcMac(); paintMac();
    cyc.forEach((c, i) => X.row([`ТП${i + 1}`, nf(zTC(i), 1), nf(c.pk, 0), Number.isFinite(c.t85) ? nf(c.t85, 1) : "—", ZN[zoneOf(c.pk)], nf(hvOf(c.pk, c.t85), 0)]));
    X.note(`Мөчлөг бүртгэгдлээ. t₈/₅ (тэнхлэг) ≈ ${nf(t85cl(), 1)} с, хэв гажилт β ≈ ${nf(betaT, 2)}°`);
  }
  function traverse() {
    if (!done && !(st !== "idle" && xs > 40)) { X.note("Эхлээд гагнаж, огтлолыг гаргана уу", true); return; }
    kc(); const t = tP(), dep = t >= 6 ? 2 : t / 2, pts = [], t8c = t85cl(); let mx = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    hvIM.count = 0;
    for (let k = 0; k <= 100; k++) { const z = -25 + k * 0.5, Tp = tPeak(Math.abs(z), dep, -xs), t8 = Tp > 800 ? t85At(Math.abs(z), dep) : NaN, hv = hvOf(Tp, t8), zo = zoneOf(Tp); pts.push([z, +hv.toFixed(0)]); mx[zo] = Math.max(mx[zo], hv);
      if (z >= 0) { _m4.makeTranslation(0.6, -dep, z); hvIM.setMatrixAt(hvIM.count++, _m4); } }
    hvIM.instanceMatrix.needsUpdate = true; trav = { pts, dep }; calcMac(); paintMac(); const s = ST();
    X.plotClear(); X.chartCfg({ x: "z (тэнхлэгээс), мм", y: "HV10", type: "both", series: [{ n: `HV10, гүн ${dep} мм`, c: "#e11d48" }], xr: [-25, 25], yr: [100, Math.max(450, Math.ceil(Math.max(...pts.map((p) => p[1])) / 50) * 50 + 50)], lines: [{ y: s.hvL, n: `ISO 15614-1: ${s.hvL}`, c: "#dc2626" }, { y: 350, n: "350 (H₂)", c: "#f59e0b" }] });
    X.plotSet(0, pts); X.step(4); if (!P.cut) X.setParam("cut", true); cutVis();
    X.row(["HV мөр", `гүн ${dep}`, `FZ ${nf(mx[0], 0)}`, `CG ${nf(mx[1], 0)}`, `FG ${nf(mx[2], 0)} · IC ${nf(mx[3], 0)}`, `ҮМ ${nf(s.hv, 0)}${s.qt ? ` · SC ${nf(mx[4], 0)}` : ""}`]);
    const hmax = Math.max(mx[1], mx[2], mx[3]); X.result(`<b>Хатуулгийн мөр (ISO 9015-1, HV10):</b> HAZ-ын хамгийн их ≈ <b>${nf(hmax, 0)} HV</b> (CGHAZ ${nf(mx[1], 0)}), хайлсан металл ${nf(mx[0], 0)}, үндсэн металл ${s.hv}. t₈/₅ ≈ ${nf(t8c, 1)} с (${is3() ? "3D" : "2D"}). ${hmax > s.hvL ? `ISO 15614-1-ийн ${s.hvL} HV10 хязгаараас <b>хэтэрсэн</b> — урьдчилсан халаалт эсвэл Q-г нэм.` : `${s.hvL} HV10 хязгаарт багтсан.`}${s.qt ? ` ${s.n}: Ac1-ээс доош халсан бүсэд <b>зөөлрөл</b> (${nf(mx[4], 0)} HV) — сайжруулсан гангийн онцлог.` : ""}`);
  }

  const I = {
    title: "Дулааны нөлөөллийн бүс: Розенталийн шийд, оргил T → HAZ-ын бүсүүд, t₈/₅, хатуулгийн мөр, хэв гажилт",
    goal: "Хавтан дээгүүр хөдлөх гагнуурын дулааны эх үүсвэрийн <b>температурын талбарыг</b> Розенталийн <b>зузаан (3D)</b> ба <b>нимгэн (2D)</b> хавтангийн шийдээр тооцож, изотермийг харна. Огтлолын цэг бүрийн <b>оргил температураар</b> HAZ-ыг хуваах (FZ, том ширхэгт, нормчлогдсон, хэсэгчлэн хувирсан, зөөлрөлийн бүс), <b>термопараар</b> дулааны мөчлөг ба t₈/₅-г бүртгэх, <b>хатуулгийн мөр</b> (HV10) хэмжиж Q, v, зузаан, урьдчилсан халаалтын нөлөөг дүгнэнэ; <b>өнцгийн хэв гажилтыг</b> тооцно.",
    kit: ["Сорилын хавтан 300×200 мм, t = 4–30 мм (S235…42CrMo4)", "Автомат гагнуурын трактор (тогтмол v), тэжээл үүсгүүр", "K төрлийн термопар Ø0.5 мм ×4, 4 сувгийн бүртгэгч (≥ 50 Гц)", "Хөндлөн зүсэх хөрөө, Ниталь, Викерсийн хатуулаг хэмжигч HV10", "Хэв гажилт хэмжих индикатор"],
    theory: "<p><b>Розенталийн шийд</b> (хөдөлгөөнт координат ξ = x − vt, λ = v/2a): зузаан хавтан — T − T₀ = q/(2πkR)·e<sup>−λ(ξ + R)</sup>, R = √(ξ² + y² + z²); нимгэн хавтан — T − T₀ = q/(2πkd)·e<sup>−λξ</sup>·K₀(λr), r = √(ξ² + y²). q = η·U·I (Вт), k ≈ 30 Вт/(м·К), a = k/ρc ≈ 6.4 мм²/с. Адамсын харьцангуй зузаан τ = d·√(ρc(T<sub>c</sub> − T₀)/(q/v)): τ < 0.6 — 2D, τ > 0.9 — 3D (энд 0.75-аар автомат).</p>" +
      "<p><b>Тэнхлэгийн хөргөлтийн хугацаа:</b> 3D — t₈/₅ = (q/v)/(2πk)·[1/(500 − T₀) − 1/(800 − T₀)]; 2D — t₈/₅ = (q/v)²/(4πkρc·d²)·[1/(500 − T₀)² − 1/(800 − T₀)²]. HAZ-д t₈/₅ байрлалаас бараг хамаарахгүй.</p>" +
      "<p><b>Оргил температур → бүс:</b> T<sub>p</sub> ≥ 1495 °C — хайлсан бүс; ≥ 1100 — том ширхэгт (CGHAZ, хатуурах чадвар их); Ac3…1100 — нормчлогдсон (нарийн ширхэг); Ac1…Ac3 — хэсэгчлэн хувирсан (C-ээр баяжсан аустенит → МА хэсэг); < Ac1 — сайжруулсан гангийн зөөлрөл. Ac1 = 723 − 10.7Mn − 16.9Ni + 29.1Si + 16.9Cr, Ac3 = 910 − 203√C − 15.2Ni + 44.7Si + 104V + 31.5Mo (Эндрюс). Хатуулаг — Юриокагийн хэлбэрийн загвар (сургалтын).</p>" +
      "<p><b>Өнцгийн хэв гажилт</b> (Окерблом хэлбэрийн эмпирик, сургалтын): Π = (q/v)/d² Ж/мм³, β ≈ 0.12·Π·e<sup>−Π/30</sup> °; нэвтрэлт зузааны ~2/3 үед хамгийн их.</p>",
    safety: "Хавтан гагнуурын дараа удаан халуун (200–400 °C) — термопарыг хавчаараар салга. Автомат тракторын замын дагуу хашлага тавьж, нумын гэрлээс DIN 11–12 шилээр хамгаал. Ниталь ба хөрөөний хөргөх шингэнд бээлий.",
    steps: ["Ган, процесс, U, I, v, зузааныг сонгож q, Q, τ-г унших", "Термопаруудыг тэнхлэгээс зайд байрлуулах", "Гагнаж T талбар, изотермийг ажиглах (3D ↔ 2D)", "Термопарын мөчлөгөөс T_max, t₈/₅-г бүртгэх", "Огтлолыг гаргаж хатуулгийн мөр хэмжих", "Q, v, T₀-г өөрчилж HAZ-ын өргөн ба хатуулгийг харьцуулах"],
    params: [
      { k: "steel", n: "Үндсэн металл", opts: opts(STEEL), v: "s355" },
      { k: "proc", n: "Процесс (η)", opts: opts(PROC), v: "p135" },
      { k: "U", n: "Хүчдэл U", u: "В", min: 10, max: 40, step: 0.5, v: 26 },
      { k: "I", n: "Гүйдэл I", u: "А", min: 60, max: 800, step: 5, v: 240 },
      { k: "v", n: "Гагнах хурд v", u: "мм/с", min: 1, max: 15, step: 0.1, v: 5 },
      { k: "t", n: "Хавтангийн зузаан d", opts: [[4, "4 мм"], [6, "6 мм"], [10, "10 мм"], [15, "15 мм"], [20, "20 мм"], [30, "30 мм"]], v: 15 },
      { k: "T0", n: "Урьдчилсан халаалт T₀", u: "°C", min: 20, max: 250, step: 5, v: 20 },
      { k: "model", n: "Загвар", opts: [["auto", "Автомат (τ-аар)"], ["3d", "Зузаан хавтан (3D)"], ["2d", "Нимгэн хавтан (2D)"]], v: "auto" },
      { k: "y1", n: "ТП1-ийн зай тэнхлэгээс", u: "мм", min: 2, max: 20, step: 0.5, v: 6 },
      { k: "dy", n: "Термопарын алхам", u: "мм", min: 1, max: 8, step: 0.5, v: 2 },
      { k: "sec", n: "Огтлолын өнгө", opts: [["cur", "Одоогийн T"], ["zone", "Оргил T → бүс"], ["hv", "Хатуулаг HV"]], v: "zone" },
      { k: "surf", n: "Гадаргуу", opts: [["thermo", "Термограмм + изотерм"], ["real", "Бодит (улайлт, исэлдэлтийн өнгө)"]], v: "thermo" },
      { k: "cut", n: "Огтлолыг ил гаргах (нум унтарсны дараа)", bool: true, v: false },
      { k: "mac", n: "Огтлолын макро цонх", bool: true, v: false },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [[1, "×1"], [2, "×2"], [5, "×5"], [10, "×10"]], v: 5 },
    ],
    actions: [{ k: "run", n: "Гагнаж эхлэх", pri: true, icon: "play" }, { k: "hv", n: "Хатуулгийн мөр (HV10)", icon: "check" }, { k: "cyc", n: "Мөчлөгийг бүртгэх", icon: "rec" }, { k: "cam", n: "Огтлол руу ойртох", icon: "search" }, { k: "new", n: "Шинэ хавтан", icon: "shuffle" }],
    chart: { x: "t, с", y: "T, °C", type: "line", series: [{ n: "ТП1", c: "#ef4444" }, { n: "ТП2", c: "#f59e0b" }, { n: "ТП3", c: "#16a34a" }, { n: "ТП4", c: "#2563eb" }], yr: [0, 1500] },
    cols: ["Цэг", "z, мм", "T_max, °C", "t₈/₅, с", "Бүс", "HV10"],
    view: { pos: [2.7, 3.4, 4.3], target: [-0.4, 0.3, 0.1] },
    reset() { camC = false; buildPlate(); resetRun(); },
    onParam(k) {
      if (k === "t") { buildPlate(); resetRun(); }
      else if (k === "y1" || k === "dy") { placeTC(); if (st === "idle" && !done) resetRun(); }
      else if (k === "cut") cutVis();
      else if (k === "mac") { if (P.mac && !macZ && done) calcMac(); paintMac(); }
      else if (["steel", "proc", "U", "I", "v", "T0", "model"].includes(k) && st === "idle" && done) { done = false; resetRun(); X.note("Параметр өөрчлөгдлөө — дахин гагнана уу"); }
      if (k === "model" || k === "t") X.note(`τ = ${nf(tau(), 2)} → ${is3() ? "зузаан (3D)" : "нимгэн (2D)"} хавтангийн шийд`);
      if (["U", "I", "v", "proc", "t", "T0", "steel"].includes(k)) X.step(0); if (k === "y1" || k === "dy") X.step(1);
      uni(); colorSec();
    },
    onAction(k) {
      if (k === "run") { if (st === "run" || st === "cool") { st = "idle"; X.note("Зогслоо"); acts(); return; } if (done) { done = false; } resetRun(); st = "run"; X.step(2); acts(); }
      else if (k === "hv") traverse();
      else if (k === "cam") { camC = !camC; if (camC) { if (!P.cut) X.setParam("cut", true); X.view([0.95, Y0 + 0.5, 0.8], [0, Y0 + 0.04, 0.12]); } else X.view(I.view.pos, I.view.target); acts(); }
      else if (k === "cyc") { if (!done && st === "idle") { X.note("Эхлээд гагнана уу", true); return; } cyc.forEach((c, i) => X.row([`ТП${i + 1}*`, nf(zTC(i), 1), nf(c.pk, 0), Number.isFinite(c.t85) ? nf(c.t85, 1) : "—", ZN[zoneOf(c.pk)], nf(hvOf(c.pk, c.t85), 0)])); X.step(3); }
      else if (k === "new") { seed = mkSeed(); RV = rng(seed); resetRun(); X.result(null); X.note("Шинэ хавтан"); }
    },
    tick(dt, t) {
      const on = st === "run" || st === "cool";
      if (on) { const f = +P.spd || 5, hs = 0.05; acc += dt * f; let n = 0; while (acc >= hs && n < 400) { acc -= hs; n++; stepSim(hs); if (!on || st === "idle") break; } if (n >= 400) acc = 0;
        if (gp(dt)) for (let i = 0; i < 4; i++) X.plot(i, +tw.toFixed(1), +cyc[i].last.toFixed(0)); }
      if (done && Math.abs(beta - betaT) > 1e-4) { beta = lerp(beta, betaT, Math.min(1, dt * 1.5)); halves[0].g.rotation.x = beta / 2 * D2R; halves[1].g.rotation.x = -beta / 2 * D2R; }
      uni(); arcM.uniforms.uTime.value = t; topM.uniforms.uTime.value = t;
      const arcOn = st === "run", ty = Y0 + tP() * MM, xw = clamp(xs, -HX, HX) * MM;
      torch.visible = arcOn; arc.visible = hal.visible = arcOn;
      if (arcOn) { torch.position.set(xw + 0.03, ty + 0.06, 0); seg(arc, xw, ty, 0, xw + 0.012, ty + 0.06, 0); arc.scale.x = arc.scale.z = 0.02; hal.position.set(xw, ty + 0.01, 0); const hs2 = 0.25 + +P.I / 900; hal.scale.set(hs2 * (0.9 + 0.2 * RV()), hs2, 1);
        light.position.set(xw, ty + 0.25, 0.1); light.intensity = 1.2 + +P.I / 220; const ne = Math.min(10, Math.floor(dt * 200 + RV())); for (let q = 0; q < ne; q++) SP.emit(xw, ty + 0.01, 0, (RV() - 0.5) * 5, 2 + RV() * 4, (RV() - 0.5) * 5, 0.3 + RV() * 0.3, 0.012 + RV() * 0.01); }
      else light.intensity = 0;
      SP.step(dt, 0.13, 60, 0.4, 0.2); if (g3(dt)) SP.px(X);
      if (on && (P.sec === "cur" ? g8(dt) : g4(dt))) colorSec();
      if (g4(dt)) { for (let i = 0; i < 4; i++) LGL[i] = `ТП${i + 1} ${nf(cyc[i].last, 0)}°C`; setS(logr.scr, LGL); }
      setL(lblS, on ? `x ${nf(xs, 0)} мм · ${nf(tw, 1)} с · ТП1 ${nf(cyc[0].last, 0)} °C` : "");
    },
    read() {
      const s = ST(), key = [P.steel, P.proc, P.U, P.I, P.v, P.t, P.T0, P.model].join("|");
      if (rdK !== key) { kc(); rdK = key; rdC = [fzW(), zAt(ac1Of(s)), penD()]; }
      const [fw, hz, pd] = rdC;
      return [["q = η·U·I / Q", `${nf(qW(), 0)} Вт / ${nf(qv() / 1000, 2)} кЖ/мм`], ["τ (Адамс) → загвар", `${nf(tau(), 2)} → ${is3() ? "3D" : "2D"}`], ["t₈/₅ тэнхлэг (Розенталь)", nf(t85cl(), 1), "с"],
        ["t₈/₅ (EN 1011-2)", nf(t85(qv() / 1000, tP(), +P.T0).t, 1), "с"], ["Хайлсан бүсийн өргөн", nf(2 * fw, 1), "мм"], ["Нэвтрэлт", nf(pd, 1), "мм"], ["HAZ-ын өргөн (Ac1 хүртэл)", nf(Math.max(0, hz - fw), 1), "мм"],
        ["Ac1 / Ac3", `${nf(ac1Of(s), 0)} / ${nf(ac3Of(s), 0)}`, "°C"], ["CGHAZ HV (тооцоо)", nf(hvOf(1300, t85cl()), 0)], ["Хэв гажилт β", nf(done ? beta : betaD(), 2), "°"]];
    },
    busy: () => st === "run" || st === "cool",
    snap() { return { seed, done, tw: done ? tw : 0, beta: betaT, cyc: cyc.map((c) => ({ pk: c.pk, t85: c.t85 })), trav: !!trav }; },
    load(s) {
      if (!s) return; seed = s.seed >>> 0 || seed; RV = rng(seed); resetRun();
      if (s.done) { done = true; tw = clamp(+s.tw || 0, 0, 1e4); xs = -HX + vv() * tw; betaT = +s.beta || 0; (s.cyc || []).slice(0, 4).forEach((c, i) => { cyc[i].pk = fin(+c?.pk) ? +c.pk : +P.T0; cyc[i].t85 = c?.t85 == null || !fin(+c.t85) ? NaN : +c.t85; cyc[i].last = +P.T0; }); uni(); colorSec(); acts(); calcMac(); paintMac(); if (s.trav) traverse(); }
    },
    dispose() { halves.forEach((h) => kill(h.g)); topM.dispose(); sideM.dispose(); secM.dispose(); arcG.dispose(); arcM.dispose(); hTex.dispose(); SP.geo.dispose(); SP.mat.dispose(); hvIM.geometry.dispose(); hvIM.material.dispose(); },
  };
  return I;
};

/* ======================= robot — нуман гагнуурын роботын эс: 6 тэнхлэгт робот + 2 тэнхлэгт позиционер ======================= */
// нэгж = 0.1 м; ~1.4 м хүрэлттэй гагнуурын роботын хэлбэр (сургалтын хэмжээ): мөр d1, a1, дээд гар a2, тохойн офсет a3, шуу d4, фланц d6, бамбар L1 + 45° хүзүү L2
const RB6 = { hR: 3.0, d1: 4.5, a1: 1.5, a2: 6.0, a3: 1.2, d4: 6.2, d6: 0.9, L1: 2.6, L2: 1.25, nu: 45 * D2R };
RB6.L3 = Math.hypot(RB6.a3, RB6.d4); RB6.ph = Math.atan2(RB6.a3, RB6.d4);
const JLIM = [[-170, 170], [-65, 140], [-85, 170], [-190, 190], [-135, 135], [-360, 360]].map(([a, b]) => [a * D2R, b * D2R]);   // сургалтын
const JVEL = [150, 150, 160, 300, 300, 450].map((v) => v * D2R);
const wrapNear = (a, ref) => a + TAU * Math.round((ref - a) / TAU);
// ik6 — аналитик урвуу кинематик: тохой дээш, бөмбөрцөг бугуй (X–Z–X задаргаа). p — TCP (J1-ийн суурь, нэгж); xt — бамбарын тэнхлэг; yt — бамбарын хавтгай.
// prev — өмнөх q (бугуйн 2 шийдээс ойрыг сонгож, J4/J6-г тасралтгүй задална). Буцаах: 0 OK, 20 — сингулярт ойр (OK), 1 — хүрэхгүй, 10+i — Ji хязгаар
function ik6(px, py, pz, xt, yt, prev, out) {
  const R = RB6, c = Math.cos(R.nu), s = Math.sin(R.nu);
  const z0 = xt[1] * yt[2] - xt[2] * yt[1], z1 = xt[2] * yt[0] - xt[0] * yt[2], z2 = xt[0] * yt[1] - xt[1] * yt[0];
  const f0 = c * xt[0] + s * yt[0], f1 = c * xt[1] + s * yt[1], f2 = c * xt[2] + s * yt[2], g0 = -s * xt[0] + c * yt[0], g1 = -s * xt[1] + c * yt[1], g2 = -s * xt[2] + c * yt[2];
  const k1 = R.L1 + R.L2 * c + R.d6, k2 = R.L2 * s, Wx = px - k1 * f0 + k2 * g0, Wy = py - k1 * f1 + k2 * g1, Wz = pz - k1 * f2 + k2 * g2;
  const q1 = Math.atan2(-Wz, Wx), r = Math.hypot(Wx, Wz) - R.a1, sv = Wy - R.d1, rho = Math.hypot(r, sv);
  if (!(rho < R.a2 + R.L3 - 1e-3) || rho < Math.abs(R.a2 - R.L3) + 1e-3) return 1;
  const el = Math.atan2(sv, r) + Math.acos(clamp((R.a2 * R.a2 + rho * rho - R.L3 * R.L3) / (2 * R.a2 * rho), -1, 1));
  const q2 = Math.PI / 2 - el, th = Math.atan2(sv - R.a2 * Math.sin(el), r - R.a2 * Math.cos(el)) - R.ph, q3 = -th - q2;
  const c1 = Math.cos(q1), s1 = Math.sin(q1), ct = Math.cos(th), st = Math.sin(th);
  const m00 = c1 * ct * f0 + st * f1 - s1 * ct * f2, m10 = -c1 * st * f0 + ct * f1 + s1 * st * f2, m20 = s1 * f0 + c1 * f2;
  const m01 = c1 * ct * g0 + st * g1 - s1 * ct * g2, m11 = -c1 * st * g0 + ct * g1 + s1 * st * g2, m21 = s1 * g0 + c1 * g2, m02 = c1 * ct * z0 + st * z1 - s1 * ct * z2;
  const b = Math.acos(clamp(m00, -1, 1)), sb = Math.sin(b); let q4, q5, q6, code = 0;
  if (sb > 2e-3) {
    const a = Math.atan2(m20, m10), cc = Math.atan2(m02, -m01), a1 = wrapNear(a, prev[3]), c1_ = wrapNear(cc, prev[5]), a2 = wrapNear(a + Math.PI, prev[3]), c2 = wrapNear(cc + Math.PI, prev[5]);
    if (Math.abs(a1 - prev[3]) + Math.abs(c1_ - prev[5]) <= Math.abs(a2 - prev[3]) + Math.abs(c2 - prev[5])) { q4 = a1; q5 = -b; q6 = c1_; } else { q4 = a2; q5 = b; q6 = c2; }
    if (sb < 0.06) code = 20;
  } else { q4 = prev[3]; if (m00 > 0) { q5 = 0; q6 = wrapNear(Math.atan2(m21, m11) - q4, prev[5]); } else { q5 = Math.PI; q6 = wrapNear(q4 - Math.atan2(-m21, -m11), prev[5]); } code = 20; }
  const qq = [q1, q2, q3, q4, q5, q6];
  for (let i = 0; i < 6; i++) if (!Number.isFinite(qq[i])) return 1; else if (qq[i] < JLIM[i][0] || qq[i] > JLIM[i][1]) return 10 + i;
  for (let i = 0; i < 6; i++) out[i] = qq[i];
  return code;
}

M.robot = (X) => {
  const P = X.p, LOW = isLow(), RBX = -7.6, PPX = 2.0, HP = 6.0, TOL = 1.0;
  const TEE = { L: 280, x0: -140 }, PR = 57.15, PIPE_L = TAU * PR + 10, F0 = Math.PI;
  // олон давхар: [хажуу l (мм, + — хана/хоолой тал), биссектрисээр b (мм), ажлын өнцгийн өөрчлөлт (°)]
  const PASS = { 1: [[0, 0, 0]], 3: [[0, 0, 0], [-2.2, 1.6, 5], [2.2, 1.6, -5]], 6: [[0, 0, 0], [-2.2, 1.6, 5], [2.2, 1.6, -5], [-3.8, 3.6, 8], [0, 4.4, 0], [3.8, 3.6, -8]] };
  const isTee = () => P.part !== "pipe", nSeam = () => (isTee() ? 2 : 1), Ls = () => (isTee() ? TEE.L : PIPE_L), passes = () => PASS[P.np] || PASS[1];
  const sP = new T.Vector3(), sT = new T.Vector3(), sN1 = new T.Vector3(), sN2 = new T.Vector3(), vB = new T.Vector3(), vL = new T.Vector3(), vA = new T.Vector3(), vW = new T.Vector3(), eA = new T.Vector3(), cV = new T.Vector3(), tV = new T.Vector3();
  // оёдол N (бэхэлгээ) хүрээнд, мм: sT — явах чиглэл, sN1 — суурь/фланцын нормаль, sN2 — хана/хоолойн нормаль; vB — биссектрис, vL = (n1 − n2)/√2
  function seamAt(k, s) {
    if (isTee()) { const sg = k ? -1 : 1; sP.set(TEE.x0 + s, 10, sg * 5); sT.set(1, 0, 0); sN1.set(0, 1, 0); sN2.set(0, 0, sg); }
    else { const f = F0 + s / PR, c = Math.cos(f), sn = Math.sin(f); sP.set(PR * c, 20, PR * sn); sT.set(-sn, 0, c); sN1.set(0, 1, 0); sN2.set(c, 0, sn); }
    vB.copy(sN1).add(sN2).multiplyScalar(Math.SQRT1_2); vL.copy(sN1).sub(sN2).multiplyScalar(Math.SQRT1_2);
  }
  // позиционер: α — хазайлт (дэлхийн Z тэнхлэг), θ — тавцангийн эргэлт. Т холбоосыг θ = 90°-аар тавьж оёдлыг Z-ийн дагуу болгоно;
  // PA: Rz(α)·Ry(θ)·b = босоо → Т: α = σ·45°; хоолой: α = −45° (роботоос холдуулж хазайлгана), гагнах цэг тавцангийн −X талд (φ* = 180°), θ = φ − φ*
  const posA = (k) => (P.pos === "pa" ? (isTee() ? (k ? -45 : 45) : -45) * D2R : 0);
  const coord = () => !isTee() && P.pos !== "rob";
  const posT = (s, p) => (isTee() ? Math.PI / 2 : coord() ? F0 + s / PR - Math.PI + TAU * p : 0);
  const mPart = new T.Matrix4(), mTmp = new T.Matrix4();
  function partMat(a, t) { mPart.makeRotationY(t); mTmp.makeRotationZ(a); mPart.premultiply(mTmp); mPart.setPosition(PPX, HP, 0); return mPart; }
  // бэхэлгээний алдаа E (мм, seed-ээр) + дулааны хэв гажилт: Т — ханын нугаралт, хоолой — зууван/хазгай
  let seed = mkSeed(), RV = rng(seed), E = [0, 0, 0], ovl = 0.6;
  function genErr() { const r = rng((seed ^ 0x5bd1e995) >>> 0), lv = +P.err || 0; E = [0.6, 0.35, 0.6].map((f) => clamp(r.g() * lv * f, -lv, lv)); ovl = r.r(0.4, 1); RV = rng(seed); }
  function eAct(k, s) { eA.set(E[0], E[1], E[2]); const D = +P.dist || 0;   // seamAt(k, s)-ийн дараа
    if (isTee()) { const u = s / TEE.L; eA.addScaledVector(sN2, D * 4 * u * (1 - u) * (k ? 1.2 : 1)); } else eA.addScaledVector(sN2, D * 0.5 * ovl * Math.cos(2 * (F0 + s / PR)));
    return eA; }
  /* ---- поз ба IK ---- */
  const mkPose = () => ({ p: new T.Vector3(), q: new T.Quaternion() }), PA_ = mkPose(), PB_ = mkPose(), PC = mkPose(), PT = mkPose();
  const ax = new T.Vector3(), ay = new T.Vector3(), az = new T.Vector3(), mB = new T.Matrix4(), XT = [1, 0, 0], YT = [0, 1, 0];
  let al = 0, th = 0;
  function pose(k, s, p, out, app = 0, wv = 0, useC = false, ex = null) {
    seamAt(k, s); const pp = passes()[p] || passes()[0], w = clamp(+P.wa + pp[2], 5, 85) * D2R, ta = +P.ta * D2R;
    vA.copy(sN1).multiplyScalar(-Math.sin(w)).addScaledVector(sN2, -Math.cos(w)).multiplyScalar(Math.cos(ta)).addScaledVector(sT, Math.sin(ta)).normalize();
    vW.copy(sP).addScaledVector(vL, pp[0] + wv).addScaledVector(vB, pp[1] + app).addScaledVector(vA, -(+P.ct - 15)); if (useC) vW.add(cV); if (ex) vW.add(ex);
    partMat(al, th); vW.multiplyScalar(MM).applyMatrix4(mPart); out.p.set(vW.x - RBX, vW.y - RB6.hR, vW.z);
    ax.copy(vA).transformDirection(mPart); ay.set(out.p.x, 0, out.p.z); ay.addScaledVector(ax, -ay.dot(ax));
    if (ay.lengthSq() < 1e-8) ay.set(0, 1, 0).addScaledVector(ax, -ax.y); ay.normalize(); az.crossVectors(ax, ay);
    mB.makeBasis(ax, ay, az); out.q.setFromRotationMatrix(mB); return out;
  }
  const q = new Float64Array(6), qT = new Float64Array(6), qA = new Float64Array(6), qB = new Float64Array(6), HOME = Float64Array.from([0, 0, 10, 0, 55, 0], (v) => v * D2R);
  function solve(pz, into, from) { ax.set(1, 0, 0).applyQuaternion(pz.q); ay.set(0, 1, 0).applyQuaternion(pz.q); XT[0] = ax.x; XT[1] = ax.y; XT[2] = ax.z; YT[0] = ay.x; YT[1] = ay.y; YT[2] = ay.z; return ik6(pz.p.x, pz.p.y, pz.p.z, XT, YT, from, into); }

  /* ---- 3D: эс, робот, позиционер ---- */
  const ORG = "#f97316", DK = "#1f2937";
  X.add(X.box(19, 0.2, 12.5, "#3a414b", { m: 0.4, r: 0.7 }), -2.2, -0.2, 0);
  X.add(X.box(19, 3.2, 0.05, "#facc15", { op: 0.18 }), -2.2, 0, -6.2); [-11.6, -5.4, 0.8, 7.1].forEach((x) => X.add(X.box(0.14, 3.3, 0.14, "#eab308", { m: 0.3 }), x, 0, -6.2));
  const psu = X.device({ w: 1.5, h: 1.7, d: 2.0, color: "#0f4c81", screen: { w: 1.0, h: 0.45, y: 1.25, px: 300, bg: "#06140c", fg: "#7dffb2" }, label: "MAG 400" }); X.add(psu.g, -10.6, 0, 2.6, 0.5); X.tag(psu.g, "Синергетик MAG эх үүсвэр 400 А (ISO 4063: 135), робот интерфэйс");
  X.add(X.cyl(0.95, 0.95, 1.0, "#64748b", { m: 0.5 }), -10.4, 0, -2.6); X.add(X.cyl(0.32, 0.32, 4.4, "#15803d", { r: 0.4 }), -11.6, 0, -0.6);
  X.tag(X.add(X.box(0.9, 2.4, 0.9, "#475569"), -4.6, 0, 3.6), "Бамбар цэвэрлэх станц (хошуу цэвэрлэх, утас тайрах)");
  const rob = new T.Group(); rob.position.set(RBX, 0, 0); X.g.add(rob); rob.add(X.cyl(1.1, 1.25, RB6.hR, "#334155", { m: 0.4, r: 0.5 }));
  const J = [0, 1, 2, 3, 4, 5].map(() => new T.Group()), tool = new T.Group(), neck = new T.Group(), tcpO = new T.Object3D();
  J[0].position.y = RB6.hR; rob.add(J[0]); J[1].position.set(RB6.a1, RB6.d1, 0); J[0].add(J[1]); J[2].position.y = RB6.a2; J[1].add(J[2]);
  J[3].position.y = RB6.a3; J[2].add(J[3]); J[4].position.x = RB6.d4; J[3].add(J[4]); J[4].add(J[5]); tool.position.x = RB6.d6; J[5].add(tool);
  const zc = (m, z) => { m.rotation.x = Math.PI / 2; m.position.z = z; return m; }, xc = (m, x = 0) => { m.rotation.z = -Math.PI / 2; m.position.x = x; return m; };
  J[0].add(X.cyl(1.0, 1.1, 1.5, ORG, { r: 0.45 })); { const c = X.box(1.4, RB6.d1 - 1.0, 0.6, ORG, { r: 0.45 }); c.position.set(RB6.a1 * 0.75, 1.2, -0.95); J[0].add(c); }
  J[1].add(zc(X.cyl(0.62, 0.62, 1.3, DK, { r: 0.4 }), -1.3)); J[1].add(X.box(0.85, RB6.a2, 0.7, ORG, { r: 0.45 })); { const m3 = zc(X.cyl(0.5, 0.5, 1.1, DK), -1.25); m3.position.y = RB6.a2; J[1].add(m3); }
  { const e = X.box(1.0, RB6.a3 + 0.6, 0.9, ORG, { r: 0.45 }); e.position.y = -0.3; J[2].add(e); const m = X.box(1.2, 0.8, 0.8, DK); m.position.set(-1.0, RB6.a3 - 0.5, 0); J[2].add(m); }
  J[3].add(xc(X.cyl(0.42, 0.5, RB6.d4 - 0.55, ORG, { r: 0.45 }))); { const f = X.box(1.2, 0.7, 0.8, "#0f4c81", { r: 0.5 }); f.position.set(1.0, 0.45, 0); J[3].add(f); X.tag(f, "Утас тэжээгч (робот гар дээр), утас G3Si1 Ø1.2 (ISO 14341)"); }
  J[4].add(zc(X.cyl(0.4, 0.4, 0.9, DK, { r: 0.4 }), -0.45)); J[5].add(xc(X.cyl(0.26, 0.26, RB6.d6, "#9ca3af", { m: 0.7, r: 0.3 })));
  tool.add(xc(X.box(0.5, 0.5, 0.5, "#374151"), 0.0)); tool.add(xc(X.cyl(0.19, 0.19, RB6.L1, "#111827", { r: 0.5 }))); neck.position.x = RB6.L1; neck.rotation.z = -RB6.nu; tool.add(neck);
  neck.add(xc(X.cyl(0.17, 0.14, RB6.L2 - 0.5, "#1f2937", { r: 0.4 }))); neck.add(xc(X.cyl(0.14, 0.1, 0.3, "#b87333", { m: 0.85, r: 0.3 }), RB6.L2 - 0.48)); neck.add(xc(X.cyl(0.012, 0.012, 0.2, "#d4a373", { m: 0.8 }), RB6.L2 - 0.2));
  tcpO.position.x = RB6.L2; neck.add(tcpO);
  X.tag(J[1].children[1], "6 тэнхлэгт нуман гагнуурын робот: J1 эргэлт, J2 мөр, J3 тохой, J4–J6 бөмбөрцөг бугуй (давталт ±0.05 мм, ISO 9283)");
  X.tag(tool.children[1], "Гагнуурын бамбар 45° хүзүүтэй, мөргөлдөөний хамгаалалттай; TCP — утасны үзүүр (stick-out 15 мм)");
  // хүрэх муж (бугуйн төв): мөрний цэгийг тойрсон R = a2 + √(a3² + d4²) тойргийг J1-ээр эргүүлсэн
  const RW = RB6.a2 + RB6.L3, env = [];
  for (let i = 0; i <= 24; i++) { const t = (-75 + i * 172 / 24) * D2R; env.push(new T.Vector2(Math.max(0.01, RB6.a1 + RW * Math.cos(t)), RB6.d1 + RW * Math.sin(t))); }
  env.push(new T.Vector2(0.01, RB6.d1 + RW * Math.sin(97 * D2R)));
  const envM = new T.Mesh(new T.LatheGeometry(env, 48), new T.MeshBasicMaterial({ color: X.col("#22d3ee"), transparent: true, opacity: 0.09, depthWrite: false, side: T.DoubleSide }));
  envM.position.y = RB6.hR; envM.raycast = () => {}; rob.add(envM);
  // позиционер (L хэлбэр): хазайлтын тэнхлэг Z (тулгуур ард талд), тавцан ⌀480 мм
  const posG = new T.Group(); posG.position.set(PPX, 0, 0); X.g.add(posG);
  { const pd = X.box(2.2, HP + 0.8, 1.6, "#1e3a8a", { m: 0.3, r: 0.5 }); pd.position.z = -3.7; posG.add(pd); X.tag(pd, "2 тэнхлэгт позиционер: хазайлт ±90°, эргэлт n×360° (роботтой координацлагдсан гадаад тэнхлэг)"); }
  const tiltG = new T.Group(), rotG = new T.Group(), partG = new T.Group(); tiltG.position.y = HP; posG.add(tiltG); tiltG.add(rotG); rotG.add(partG);
  tiltG.add(zc(X.cyl(0.45, 0.45, 0.95, DK), -2.95)); { const a = X.box(1.2, 1.7, 0.5, "#2563eb", { r: 0.5 }); a.position.set(0, -1.45, -2.0); tiltG.add(a); const h = X.box(1.2, 0.4, 2.3, "#2563eb", { r: 0.5 }); h.position.set(0, -1.45, -0.9); tiltG.add(h); }
  { const gb = X.cyl(0.7, 0.8, 0.75, DK); gb.position.y = -1.05; tiltG.add(gb); }
  { const tb = X.cyl(2.4, 2.4, 0.3, "#64748b", { m: 0.6, r: 0.4 }); tb.position.y = -0.3; rotG.add(tb); [-1.2, 0, 1.2].forEach((z) => { const sl = X.box(4.2 * Math.sqrt(1 - (z / 2.4) ** 2), 0.012, 0.16, "#1f2937"); sl.position.set(0, 0, z); rotG.add(sl); }); }
  const partW = new T.Group(); partG.add(partW); let partMesh = null;
  const steelM = own(X, "#a6adb6", { m: 0.75, r: 0.38, side: true }); steelM.userData.shared = true;
  function buildPart() {
    if (partMesh) kill(partMesh); partMesh = new T.Group(); partW.add(partMesh);
    const mk = (geo, y = 0) => { const m = new T.Mesh(geo, steelM); m.position.y = y; m.castShadow = m.receiveShadow = true; partMesh.add(m); return m; };
    if (isTee()) { const g1 = new T.BoxGeometry(3.0, 0.1, 2.0); g1.translate(0, 0.05, 0); X.tag(mk(g1), "Т холбоосын суурь хавтан 300×200×10 мм (S355J2)"); const g2 = new T.BoxGeometry(3.0, 1.0, 0.1); g2.translate(0, 0.5, 0); X.tag(mk(g2, 0.1), "Хана 300×100×10 мм — хоёр талаас булангийн оёдол (FW)");
      [[-1.25, 0.65], [1.25, -0.65]].forEach(([x, z]) => { const c = X.box(0.3, 0.25, 0.3, "#b91c1c"); c.position.set(x, 0.1, z); partMesh.add(c); }); }
    else { const g1 = new T.CylinderGeometry(1.25, 1.25, 0.2, 48); g1.translate(0, 0.1, 0); X.tag(mk(g1), "Фланц ⌀250×20 мм"); const g2 = new T.CylinderGeometry(PR * MM, PR * MM, 2.0, 40, 1, true); g2.translate(0, 1.0, 0); X.tag(mk(g2, 0.2), "Хоолой ⌀114.3×6 мм — тойрог булангийн оёдол (FW, PA/PB)");
      for (let i = 0; i < 8; i++) { const b = X.cyl(0.07, 0.07, 0.03, "#111827"); const f = i * TAU / 8; b.position.set(Math.cos(f) * 1.0, 0.2, Math.sin(f) * 1.0); partMesh.add(b); } }
    partW.position.set(E[0] * MM, E[1] * MM, E[2] * MM);
  }
  // оёдлын ирмэг (InstancedMesh, N хүрээнд), программын зам (Tube), эхлэл/төгсгөлийн цэг
  const NB = 900, beadM = new T.InstancedMesh(new T.SphereGeometry(1, 10, 6), own(X, "#ffffff", { m: 0.3, r: 0.45 }), NB); beadM.setColorAt(0, X.col("#c7ccd3")); beadM.count = 0; beadM.frustumCulled = false; partG.add(beadM);
  X.tag(beadM, "Гагнуурын ирмэг: улаавтар хэсэг — оёдлоос 1 мм-ээс их хазайсан (хайлалт дутуу эрсдэл)");
  let pathG = null; const mkG = new T.SphereGeometry(0.05, 10, 8), mkMs = [own(X, "#22c55e", { e: "#22c55e", ei: 0.6 }), own(X, "#ef4444", { e: "#ef4444", ei: 0.6 })];
  mkG.userData.shared = true; mkMs.forEach((m) => (m.userData.shared = true)); // kill(pathG) дахин ашиглах тэмдэгтийг чөлөөлөхгүй — dispose()-д чөлөөлнө
  // нум, оч, гэрэл
  const arcG = new T.CylinderGeometry(0.5, 1, 1, 14, 1, true); arcG.translate(0, 0.5, 0); const arcMt = glowMat(X, { core: "#f5f7ff", edge: "#7b8cff", sharp: 1.4, jet: 9, flick: 0.35 }), arc = new T.Mesh(arcG, arcMt); arc.renderOrder = 8; arc.raycast = () => {}; X.g.add(arc);
  const hTex = haloTex(), hal = halo(X, hTex, "#dfe7ff"), light = new T.PointLight(X.col("#dbe6ff"), 0, 9, 2); X.g.add(light);
  const SP = particles(X, LOW ? 300 : 900, {}), arcP = new T.Vector3(), arcD = new T.Vector3();
  // заах пульт
  const pend = board(X, 3.4, 2.4, { px: 720, bg: "#0b1220", y: 0.4 }); X.add(pend.g, -2.6, 0, 5.4, 0.35); X.tag(pend.g, "Заах пульт (teach pendant): программ, мөрдөлт, циклийн хугацаа");
  X.label("Робот", [RBX, 13.2, 0]); X.label("Позиционер", [PPX, HP + 1.4, -3.7]);
  const lblS = X.label("", tcpO, { cls: "big" }); lblS.show(false);

  /* ---- программ ---- */
  let prog = [], lines = [], pc = -1, run = false, done = false, tCyc = 0, tArc = 0, sC = 0, wph = 0, arcOn = false, flash = 0, acc = 0, curLine = 0, flags = new Set(), res = null, minQ5 = 9, maxQ6 = 0, limJ = -1;
  let corr = [], meas = [], bead = 0, rows = [];
  const add = (o, ln) => { o.ln = lines.length; lines.push(ln); prog.push(o); };
  const tastOn = () => !!P.tast && +P.wA >= 1.5;
  const I0 = () => 37 * Math.pow(Math.max(1, +P.wfs), 0.92) * Math.pow(15 / Math.max(5, +P.ct), 0.4);   // Ø1.2 G3Si1, M21 (сургалтын синергетик)
  const Uv = () => 14 + 0.05 * I0(), Sp = () => (Math.PI / 4 * 1.44) * (+P.wfs * 1000 / 60) * 0.95 / Math.max(1, +P.v), zLeg = () => Math.sqrt(2 * Sp());
  function teach(quiet) {
    prog = []; lines = []; pc = -1; run = false; done = false; res = null; arcOn = false; flags.clear(); limJ = -1;
    al = 0; th = 0; q.set(HOME); tCyc = tArc = sC = 0; bead = 0; beadM.count = 0; beadM.instanceMatrix.needsUpdate = true; rows = [];
    corr = [0, 1].map(() => new Float32Array((Math.ceil(PIPE_L) + 3) * 3)); meas = [[0, 0], [0, 0]];
    const ps = passes(), tg = isTee() ? "T" : "P";
    add({ k: "j", home: 1 }, "MOVJ HOME VJ=60%");
    for (let k = 0; k < nSeam(); k++) for (let p = 0; p < ps.length; p++) {
      if (p === 0 || coord()) add({ k: "pos", a: posA(k), th: posT(0, p) }, `POS B1 T=${nf(posA(k) * R2D, 0)}° R=${nf((posT(0, p) * R2D) % 360, 0)}°`);
      add({ k: "j", seam: k, s: 0, p, app: 25 }, `MOVJ ${tg}${k + 1}.${p + 1}-ойртох`);
      if (p === 0 && P.ts) { add({ k: "ts", seam: k, n: 1 }, "SEARCH n1 суурь V=15"); add({ k: "ts", seam: k, n: 2 }, `SEARCH n2 ${isTee() ? "хана" : "хоолой"} V=15`); }
      add({ k: "l", seam: k, s: 0, p, app: 0, v: 2.0 }, "MOVL эхлэл V=200мм/с");
      add({ k: "on" }, `ARCON WFS=${P.wfs} I≈${nf(I0(), 0)}А`);
      add({ k: "w", seam: k, p }, `WELD V=${P.v} W=${P.wA}мм/${P.wf}Гц${p ? " ДАВХАР" : tastOn() ? " TAST" : ""}`);
      add({ k: "off" }, "ARCOF кратер 0.5с");
      add({ k: "l", seam: k, s: Ls(), p, app: 30, v: 2.0 }, "MOVL ухрах");
    }
    add({ k: "j", home: 1 }, "MOVJ HOME"); add({ k: "pos", a: 0, keep: 1 }, "POS  B1 T=0° (ачих/буулгах)"); add({ k: "end" }, "END");
    // зам ба шалгалт (хүрэх муж, хязгаар, сингуляр) — дээжийн цэгүүдээр
    if (pathG) kill(pathG); pathG = new T.Group(); partG.add(pathG); const msg = [];
    for (let k = 0; k < nSeam(); k++) {
      const pts = [], n = isTee() ? 2 : 41; for (let i = 0; i < n; i++) { seamAt(k, Ls() * i / (n - 1)); pts.push([sP.x * MM, sP.y * MM + 0.004, sP.z * MM]); }
      pathG.add(X.tube(pts, 0.012, "#22d3ee", { seg: isTee() ? 4 : 80 })); [0, 1].forEach((e) => { seamAt(k, e * Ls()); const m = new T.Mesh(mkG, mkMs[e]); m.position.copy(sP).multiplyScalar(MM); pathG.add(m); });
      qT.set(HOME); al = posA(k); let bad = 0, mn = 9, mx = 0;
      const ns = isTee() ? 12 : 36;   // хоолойд бугуйн ороолтыг барихын тулд нягт дээж
      for (let i = 0; i <= ns && !bad; i++) { const s = Ls() * i / ns; th = posT(s, 0); pose(k, s, 0, PT); const r = solve(PT, qT, qT); if (r === 1 || r >= 10 && r < 20) bad = r; else { mn = Math.min(mn, Math.abs(qT[4])); mx = Math.max(mx, Math.abs(qT[5])); } }
      msg.push(bad ? `оёдол ${k + 1}: ${bad === 1 ? "хүрэх мужаас гадуур" : `J${bad - 9} хязгаараас гарна`}` : `оёдол ${k + 1}: OK (|J5|≥${nf(mn * R2D, 0)}°, |J6|≤${nf(mx * R2D, 0)}°)`);
    }
    al = 0; th = 0; applyQ(); X.plotClear();
    X.chartCfg({ x: "s, мм (оёдлын дагуу)", y: "хазайлт, мм", type: "line", xr: undefined, yr: [-4, 4], series: [{ n: "Оёдлын бодит шилжилт e_l", c: "#94a3b8" }, { n: "Залруулга c_l", c: "#2563eb" }, { n: "Үлдэгдэл (хажуу)", c: "#e11d48" }, { n: "Үлдэгдэл (босоо)", c: "#16a34a" }], lines: [{ y: TOL, n: "+1 мм", c: "#f59e0b" }, { y: -TOL, n: "−1 мм", c: "#f59e0b" }] });
    if (!quiet) { X.note(`Программ заалаа: ${lines.length} мөр. ${msg.join("; ")}`); X.step(1); }
    curLine = 0; paintPend(); acts();
  }
  function applyQ() { J[0].rotation.y = q[0]; J[1].rotation.z = -q[1]; J[2].rotation.z = -q[2]; J[3].rotation.x = q[3]; J[4].rotation.z = -q[4]; J[5].rotation.x = q[5]; tiltG.rotation.z = al; rotG.rotation.y = th; }
  function readCorr(k, s) { const i = clamp(Math.round(s), 0, Math.ceil(PIPE_L) + 1) * 3, a = corr[k]; cV.set(a[i], a[i + 1], a[i + 2]); }
  function fail(code, g) {
    run = false; arcOn = false; limJ = code >= 10 && code < 20 ? code - 10 : -1; flags.add(code === 1 ? "reach" : "lim");
    if (g.k === "w" && g.n > 0) endWeld(g, `тасарсан s = ${nf(g.s, 0)} мм`);
    X.note(code === 1 ? `Мөр ${g.ln}: цэг хүрэх мужаас гадуур — программ зогслоо` : `Мөр ${g.ln}: J${limJ + 1} тэнхлэгийн хязгаар — программ зогслоо`, true); finishRun(true);
  }
  function segInit() {
    const g = prog[pc]; g.t = 0; curLine = g.ln; paintPend();
    if (g.k === "j") { qA.set(q); if (g.home) qB.set(HOME); else { if (g.p === 0) cV.set(0, 0, 0); else readCorr(g.seam, 0); pose(g.seam, g.s, g.p, PB_, g.app, 0, true); const r = solve(PB_, qB, q); if (r === 1 || r >= 10 && r < 20) return fail(r, g); }
      let d = 0; for (let i = 0; i < 6; i++) d = Math.max(d, Math.abs(qB[i] - qA[i]) / JVEL[i]); g.dur = d / 0.6 + 0.3; }
    else if (g.k === "l") { PA_.p.copy(PC.p); PA_.q.copy(PC.q); if (g.p > 0 || g.s > 0) readCorr(g.seam, g.s); pose(g.seam, g.s, g.p, PB_, g.app, 0, true); g.dur = PA_.p.distanceTo(PB_.p) / g.v + 0.2; }
    else if (g.k === "pos") { g.a0 = al; g.t0 = th; if (g.keep) g.th = th; g.dur = Math.max(Math.abs(g.a - al), Math.abs(g.th - th)) / (60 * D2R) + 0.3; }
    else if (g.k === "ts") {   // хайлт: ойртох цэгээс бодит гадаргуу (n·E шилжсэн) дээрх, үндэснээс 7 мм зайтай цэг рүү
      PA_.p.copy(PC.p); PA_.q.copy(PC.q); seamAt(g.seam, 0); eAct(g.seam, 0); const n = g.n === 1 ? sN1 : sN2, o = g.n === 1 ? sN2 : sN1;
      g.m = eA.dot(n) + RV.g() * 0.12; tV.copy(o).multiplyScalar(7).addScaledVector(n, eA.dot(n)); pose(g.seam, 0, 0, PB_, 0, 0, false, tV); g.dur = 1.9; g.hit = false; }
    else if (g.k === "on") g.dur = 0.4; else if (g.k === "off") g.dur = 0.5;
    else if (g.k === "w") { g.s = 0; g.n = 0; g.sI = 0; g.mx = 0; g.ss = 0; g.iL = g.iR = NaN; g.nC = 0; g.ref = NaN; g.lastJ = -1; g.nb = 0; wph = 0; if (g.p > 0) readCorr(g.seam, 0); }
    else if (g.k === "end") finishRun(false);
  }
  // setPose → 0 (OK) эсвэл IK-ийн алдааны код
  function setPose(pz) { const r = solve(pz, qT, q); if (r === 1 || r >= 10 && r < 20) return r; if (r === 20) flags.add("sing"); q.set(qT); minQ5 = Math.min(minQ5, Math.abs(q[4])); maxQ6 = Math.max(maxQ6, Math.abs(q[5])); if (Math.abs(q[5]) > 300 * D2R) flags.add("wind"); return 0; }
  function weldStep(g, h) {
    const root = g.p === 0, A = +P.wA, ph0 = wph; g.s = Math.min(Ls(), g.s + Math.max(1, +P.v) * h); if (coord()) th = posT(g.s, g.p);
    wph += Math.max(0.2, +P.wf) * h; const w = A > 0 ? A * (1 - 4 * Math.abs(((wph + 0.25) % 1) - 0.5)) : 0;
    seamAt(g.seam, g.s); if (!root) readCorr(g.seam, g.s); eAct(g.seam, g.s);
    const pp = passes()[g.p], el = eA.dot(vL) - cV.dot(vL), eb = eA.dot(vB) - cV.dot(vB), u = w + pp[0] - el;
    const ct = +P.ct - eb + pp[1] - Math.abs(u), Ia = 37 * Math.pow(Math.max(1, +P.wfs), 0.92) * Math.pow(15 / Math.max(1, ct), 0.4) + RV.g() * 3;
    if (ct < 3) flags.add("col");
    if (root && tastOn()) {   // нумаар оёдол мөрдөх: нэхэлтийн туйлуудад гүйдэл, мөчлөг бүрт залруулга
      const k0 = Math.floor(ph0 * 4), k1 = Math.floor(wph * 4);
      if (k1 > k0) { const qd = ((k1 % 4) + 4) % 4;
        if (qd === 1) g.iR = Ia; else if (qd === 3) g.iL = Ia;
        else if (qd === 0 && Number.isFinite(g.iL) && Number.isFinite(g.iR)) { g.nC++; const dIdu = 0.4 * I0() / Math.max(5, +P.ct), im = (g.iL + g.iR) / 2;
          if (g.nC <= 2) g.ref = g.nC === 1 ? im : (g.ref + im) / 2;
          else { cV.addScaledVector(vL, clamp(0.35 * (g.iL - g.iR) / (2 * dIdu), -0.8, 0.8)).addScaledVector(vB, clamp(0.25 * (im - g.ref) / dIdu, -0.8, 0.8)); }
          g.iL = g.iR = NaN; } } }
    if (root) { const j1 = Math.round(g.s); for (let j = g.lastJ + 1; j <= j1; j++) { const i = j * 3; corr[g.seam][i] = cV.x; corr[g.seam][i + 1] = cV.y; corr[g.seam][i + 2] = cV.z; } g.lastJ = Math.max(g.lastJ, j1); }
    g.n++; g.sI += Ia; g.mx = Math.max(g.mx, Math.abs(el), Math.abs(eb)); g.ss += el * el + eb * eb; g.I = Ia; g.el = el;
    pose(g.seam, g.s, g.p, PT, 0, w, true); const rc = setPose(PT); if (rc) { fail(rc, g); return false; }
    arcP.copy(PT.p).add(tV.set(RBX, RB6.hR, 0)); arcD.set(1, 0, 0).applyQuaternion(PT.q);
    if (g.s >= g.nb) { g.nb += 4; addBead(g, el); if (root) { const x = g.seam * (Ls() + 20) + g.s; X.plot(0, +x.toFixed(1), +(eA.dot(vL)).toFixed(2)); X.plot(1, +x.toFixed(1), +(cV.dot(vL)).toFixed(2)); X.plot(2, +x.toFixed(1), +el.toFixed(2)); X.plot(3, +x.toFixed(1), +eb.toFixed(2)); } }
    return g.s >= Ls();
  }
  const bc = new T.Color(), bOk = X.col("#c7ccd3"), bBad = X.col("#dc2626");
  function addBead(g, el) {
    if (bead >= NB) return; const pp = passes()[g.p], z = zLeg();
    tV.copy(sP).addScaledVector(vL, pp[0]).addScaledVector(vB, pp[1] + z / 3).add(cV).multiplyScalar(MM);
    az.crossVectors(sT, vL); mB.makeBasis(sT, vL, az); mB.scale(ay.set(3.2 * MM, z * 0.55 * MM, z * 0.42 * MM)); mB.setPosition(tV);
    beadM.setMatrixAt(bead, mB); bc.copy(bOk).lerp(bBad, clamp((Math.abs(el) - 0.6) / 0.8, 0, 1)); beadM.setColorAt(bead, bc); bead++;
    beadM.count = bead; beadM.instanceMatrix.needsUpdate = true; if (beadM.instanceColor) beadM.instanceColor.needsUpdate = true;
  }
  function segStep(h) {
    const g = prog[pc]; if (!g) return true; g.t += h; tCyc += h; const e = g.dur ? sm(0, 1, g.t / g.dur) : 1;
    if (g.k === "j") { for (let i = 0; i < 6; i++) q[i] = qA[i] + (qB[i] - qA[i]) * e; if (g.t >= g.dur) { if (!g.home) { PC.p.copy(PB_.p); PC.q.copy(PB_.q); } return true; } return false; }
    if (g.k === "l") { PT.p.lerpVectors(PA_.p, PB_.p, e); PT.q.copy(PA_.q).slerp(PB_.q, e); const rc = setPose(PT); if (rc) { fail(rc, g); return false; } if (g.t >= g.dur) { PC.p.copy(PB_.p); PC.q.copy(PB_.q); return true; } return false; }
    if (g.k === "pos") { al = lerp(g.a0, g.a, e); th = lerp(g.t0, g.th, e); return g.t >= g.dur; }
    if (g.k === "ts") { const f = g.t < 1.3 ? sm(0, 1, g.t / 1.3) : 1 - sm(0, 1, (g.t - 1.3) / 0.6); PT.p.lerpVectors(PA_.p, PB_.p, f); PT.q.copy(PA_.q).slerp(PB_.q, f); const rc = setPose(PT); if (rc) { fail(rc, g); return false; }
      if (!g.hit && g.t >= 1.3) { g.hit = true; flash = 0.3; arcP.copy(PB_.p).add(tV.set(RBX, RB6.hR, 0)); const m = meas[g.seam]; m[g.n - 1] = g.m;
        if (g.n === 2) { seamAt(g.seam, 0); cV.copy(sN1).multiplyScalar(m[0]).addScaledVector(sN2, m[1]); X.note(`Хүрэлтээр хайлт: n1 ${nf(m[0], 2)} мм, n2 ${nf(m[1], 2)} мм — замыг шилжүүллээ`); } }
      return g.t >= g.dur; }
    if (g.k === "on") { arcOn = g.t > 0.2; if (arcOn) tArc += h; return g.t >= g.dur; }
    if (g.k === "off") { arcOn = true; tArc += h; if (g.t >= g.dur) { arcOn = false; return true; } return false; }
    if (g.k === "w") { arcOn = true; tArc += h; const fin_ = weldStep(g, h); if (!run) return false; if (fin_) endWeld(g); return fin_; }
    return true;
  }
  function endWeld(g, ab) {
    const rms = Math.sqrt(g.ss / Math.max(1, g.n)), Iav = g.sI / Math.max(1, g.n), z = zLeg();
    if (g.mx > TOL) flags.add("trk");
    const note = ab || (g.mx > TOL ? "хазайлт > 1 мм" : g.p ? "давхар (тэмдэглэсэн замаар)" : tastOn() ? "TAST" : P.ts ? "хүрэлтээр шилжүүлсэн" : "заасан замаар");
    const r = [`${g.seam + 1}/${g.p + 1}`, nf(ab ? g.s : Ls(), 0), nf(Iav, 0), nf(g.mx, 2), nf(rms, 2), nf(0.707 * z, 1), note]; rows.push(r); X.row(r); X.step(3);
  }
  const FL = { reach: ["Цэг хүрэх мужаас гадуур — программ зогссон", 50], lim: ["Тэнхлэгийн хязгаар — программ зогссон", 50], col: ["CTWD < 3 мм — бамбар бэлдэцтэй мөргөлдөх эрсдэл", 20],
    trk: ["Оёдлын хазайлт > 1 мм — ирмэгийн хайлалт дутуу, хөл тэгш бус (ISO 5817: 401, 512)", 25], big: ["PB/робот байрлалд нэг дамжлагаар z > 8 мм — унжилт, хөл тэгш бус (ISO 5817: 512, 506)", 15],
    wa: ["Ажлын өнцөг 35–55°-аас гадуур — нэг талын хайлалт", 10], ta: ["Явалтын өнцөг |α| > 20° — хамгаалалтын хийн бүрхэвч муудна (сүвшилт 2011)", 10], ct: ["CTWD 10–22 мм-ээс гадуур — нум тогтворгүй/хайлалт дутуу", 10],
    wind: ["|J6| > 300° — кабель/хоолой ороох эрсдэл", 10], sing: ["Бугуйн сингулярт ойр (|J5| < 3.5°) — J4/J6 огцом эргэлт", 5], aon: ["Нум асаалттай хугацаа < 35 % — эсийн бүтээмж бага", 5], tastx: ["TAST асаалттай ч нэхэлт < 1.5 мм — мөрдөлт ажиллаагүй", 5] };
  function finishRun(aborted) {
    run = false; arcOn = false; done = !aborted; acts(); paintPend();
    if (+P.wa < 35 || +P.wa > 55) flags.add("wa"); if (Math.abs(+P.ta) > 20) flags.add("ta"); if (+P.ct < 10 || +P.ct > 22) flags.add("ct");
    if (P.pos !== "pa" && +P.np === 1 && zLeg() > 8) flags.add("big"); if (P.tast && +P.wA < 1.5) flags.add("tastx"); if (!aborted && tArc / Math.max(1e-6, tCyc) < 0.35) flags.add("aon");
    res = { ct: tCyc, arc: tArc, mx: rows.reduce((m, r) => Math.max(m, +r[3] || 0), 0), a: 0.707 * Math.sqrt(2 * Sp() * passes().length), ab: !!aborted, fl: [...flags].filter((k) => FL[k]) };
    showRes(); if (!aborted) X.step(4);
  }
  function showRes() {
    if (!res) { X.result(null); return; } const aon = 100 * res.arc / Math.max(1e-6, res.ct); let sc = 100; res.fl.forEach((k) => (sc -= FL[k][1])); sc = clamp(sc, 0, 100);
    X.result(`<b>${res.ab ? "Программ тасарсан" : "Цикл дууслаа"}:</b> циклийн хугацаа <b>${nf(res.ct, 1)} с</b>, нум асаалттай <b>${nf(res.arc, 1)} с (${nf(aon, 0)} %)</b>, оёдлын хамгийн их хазайлт ${nf(res.mx, 2)} мм, нийт тооцоот зузаан a ≈ ${nf(res.a, 1)} мм.<br>` +
      (res.fl.length ? res.fl.map((k) => `• ${FL[k][0]}`).join("<br>") : "• Бүх шалгуур хангагдсан — хазайлт ±1 мм дотор, байрлал, өнцгүүд зөв.") + `<br><b>Үнэлгээ: ${sc}/100</b>`);
  }
  function acts() { X.act("run", run ? { n: "Зогсоох (HOLD)", icon: "stop" } : { n: done ? "Дахин ажиллуулах" : "Программ ажиллуулах", icon: "play" }); }
  const gP = gate(4), gL = gate(6), gS = gate(3);
  function paintPend() {
    pend.scr.set((c, W, H) => {
      c.font = "700 22px ui-monospace, Consolas, monospace"; c.textBaseline = "middle"; c.textAlign = "left";
      c.fillStyle = "#1e293b"; c.fillRect(0, 0, W, 42); c.fillStyle = run ? "#22c55e" : done ? "#38bdf8" : "#f59e0b"; c.fillText(run ? "▶ RUN" : done ? "■ END" : "■ HOLD", 12, 21);
      c.fillStyle = "#e2e8f0"; c.fillText(`JOB ${isTee() ? "TEE" : "FLANGE"} ${String(P.pos || "").toUpperCase()} ${arcOn ? "· ARC ON" : ""}`, 150, 21);
      const n = 11, top = clamp(curLine - 4, 0, Math.max(0, lines.length - n));
      for (let i = 0; i < n && top + i < lines.length; i++) { const li = top + i, y = 60 + i * 31; if (li === curLine) { c.fillStyle = "#1d4ed8"; c.fillRect(0, y - 15, W, 30); } c.fillStyle = li === curLine ? "#ffffff" : "#93c5fd"; c.fillText(`${String(li).padStart(3, "0")} ${lines[li]}`, 10, y); }
      c.fillStyle = "#0f172a"; c.fillRect(0, H - 44, W, 44); c.fillStyle = "#facc15"; c.fillText(`t ${nf(tCyc, 1)} с · нум ${nf(tArc, 1)} с · ${nf(100 * tArc / Math.max(1e-6, tCyc), 0)} %`, 12, H - 22);
    });
  }

  const I = {
    title: "Гагнуурын робот: позиционертой координац, хүрэлтээр хайх, нумаар оёдол мөрдөх (TAST), олон давхар",
    goal: "6 тэнхлэгт роботод Т холбоос эсвэл хоолой–фланцын булангийн оёдлыг <b>заах</b>, урвуу кинематикаар <b>хүрэх муж, тэнхлэгийн хязгаар, бугуйн сингулярыг</b> шалгах; 2 тэнхлэгт позиционерыг роботтой <b>координацлан</b> оёдлыг хавтгай (PA) байрлалд оруулах; бэхэлгээний алдааг <b>хүрэлтээр хайж</b>, дулааны хэв гажилтыг <b>нумаар мөрдөж (TAST)</b> залруулах; нэхэлт, ажлын/явалтын өнцөг, олон давхарын шилжилтийг тохируулж <b>мөрдөлтийн алдаа, нум асаалттай хугацаа (%)</b>-г үнэлнэ.",
    kit: ["6 тэнхлэгт нуман гагнуурын робот (хүрэлт ≈ 1.4 м, давталт ±0.05 мм — ISO 9283)", "2 тэнхлэгт позиционер (хазайлт ±90°, эргэлт n×360°), гадаад тэнхлэгээр координацлагдсан", "Синергетик MAG эх үүсвэр 400 А, утас G3Si1 Ø1.2 (ISO 14341), хий M21 (ISO 14175)", "Утсан дээрх хүрэлтийн мэдрэгч, нумаар мөрдөх (TAST) модуль", "Т холбоос 300×200×10 мм / хоолой ⌀114.3×6 мм + фланц ⌀250", "Заах пульт, бамбар цэвэрлэх станц, хашлага ба гэрлийн хөшиг"],
    theory: "<p><b>Кинематик:</b> TCP-ийн байрлал ба бамбарын тэнхлэгээс фланц, бугуйн төв W = p − (L₁ + L₂cosν + d₆)·x_f + L₂sinν·y_f-г олно. J1 = atan2(−W_z, W_x); мөр–тохойн гурвалжнаас (a₂ ба √(a₃² + d₄²)) J2, J3 (тохой дээш). Бугуй: R₃₆ = R₀₃ᵀ·R_f = R_x(J4)·R_z(−J5)·R_x(J6) — cos J5 = m₀₀; хоёр шийдээс өмнөх байрлалд ойрыг сонгоно. |J5| → 0 үед <b>бугуйн сингуляр</b>: J4, J6 огцом эргэнэ.</p>" +
      "<p><b>Позиционерын координац:</b> PA (ISO 6947) байрлалд булангийн оёдлын биссектрисийг босоо болгоно: Т холбоосыг ±45° хазайлгана; хоолойг 45° хазайлгаж θ = φ − φ* (ω = v/R) эргүүлэхэд гагнах цэг огторгуйд хөдлөхгүй, робот зөвхөн нэхэлт ба залруулга хийнэ. Гагнах хурд TCP-ийн <i>бэлдэцтэй харьцангуй</i> хурд.</p>" +
      "<p><b>Хүрэлтээр хайх:</b> утсанд бага хүчдэл өгч, гадаргууд хүрэх агшинд байрлалыг бүртгэнэ: n₁ ба n₂ чиглэлийн хоёр хайлт → замыг ⊥ хавтгайд шилжүүлнэ (оёдлын дагуух бүрэлдэхүүн, хоолойн төвийн хазгайг бүрэн олохгүй). <b>TAST:</b> CTWD багасахад гүйдэл өснө (I ≈ 37·WFS^0.92·(15/CTWD)^0.4 — сургалтын синергетик); нэхэлтийн зүүн/баруун туйлын гүйдлийн зөрүү I_L − I_R → хажуугийн залруулга, дундаж − лавлах гүйдэл → босоо залруулга. Нэхэлт A ≥ 1.5 мм шаардлагатай.</p>" +
      "<p><b>Олон давхар:</b> үндсэн дамжлагын мөрдсөн замыг хадгалж, дараагийн дамжлагууд (l, b) шилжилт ба өнцгийн өөрчлөлттэйгээр давтана. Хуримтлал: S = (π/4)d²·WFS·0.95/v, хөл z = √(2S), a ≈ 0.707z. <b>Нум асаалттай хугацаа</b> = нумтай хугацаа / цикл — эсийн бүтээмжийн гол үзүүлэлт. Гагнуурын операторын мэргэшил — ISO 14732.</p>",
    safety: "Роботын эс ISO 10218-2: хашлага, хаалганы түгжээ, гэрлийн хөшиг. Заах горимд (T1) TCP-ийн хурд ≤ 250 мм/с, 3 байрлалт идэвхжүүлэх товч, ослын товчийг гартаа барина. Эс дотор хүн байхад автомат горимд шилжүүлэхгүй. Нумын гэрлийн хаалт, утаа сорох төхөөрөмж, бамбар цэвэрлэх станцын сэлүүрээс хол бай.",
    steps: ["Бэлдэц, гагнах байрлал (PA/PB/зөвхөн робот)-ыг сонгох", "Цэгүүдийг заах — хүрэх муж, хязгаар, сингулярыг шалгах", "Бамбарын өнцөг, хурд, утасны хурд, CTWD, нэхэлтийг тохируулах", "Хүрэлтээр хайх ба TAST-тай программыг ажиллуулах", "Мөрдөлтийн алдаа, нум асаалттай хугацааг үнэлэх", "Байрлал, олон давхар, бэхэлгээний алдааны нөлөөг харьцуулах"],
    params: [
      { k: "part", n: "Бэлдэц", opts: [["tee", "Т холбоос, 2 булангийн оёдол"], ["pipe", "Хоолой ⌀114.3 + фланц (тойрог)"]], v: "tee" },
      { k: "pos", n: "Гагнах байрлал", opts: [["pa", "PA — позиционер хазайлгаж (хавтгай)"], ["pb", "PB — тавцан хэвтээ (хоолойд эргэлттэй)"], ["rob", "Зөвхөн робот (позиционер хөдлөхгүй)"]], v: "pa" },
      { k: "np", n: "Дамжлагын тоо", opts: [[1, "1 дамжлага"], [3, "3 дамжлага (2 давхар)"], [6, "6 дамжлага (3 давхар)"]], v: 1 },
      { k: "wa", n: "Ажлын өнцөг (суурь хавтгайгаас)", u: "°", min: 25, max: 65, step: 1, v: 45 },
      { k: "ta", n: "Явалтын өнцөг (+ түлхэх)", u: "°", min: -25, max: 25, step: 1, v: 10 },
      { k: "v", n: "Гагнах хурд", u: "мм/с", min: 3, max: 15, step: 0.5, v: 7 },
      { k: "wfs", n: "Утасны хурд WFS", u: "м/мин", min: 3, max: 14, step: 0.5, v: 8 },
      { k: "ct", n: "CTWD (хошуунаас ажлын зай)", u: "мм", min: 8, max: 25, step: 1, v: 15 },
      { k: "wA", n: "Нэхэлтийн далайц A", u: "мм", min: 0, max: 4, step: 0.5, v: 2 },
      { k: "wf", n: "Нэхэлтийн давтамж", u: "Гц", min: 0.5, max: 5, step: 0.5, v: 2.5 },
      { k: "ts", n: "Хүрэлтээр хайх (touch sensing)", bool: true, v: true },
      { k: "tast", n: "Нумаар оёдол мөрдөх (TAST)", bool: true, v: true },
      { k: "err", n: "Бэхэлгээний алдаа (σ-ийн дээд)", u: "мм", min: 0, max: 4, step: 0.5, v: 2 },
      { k: "dist", n: "Дулааны хэв гажилт", u: "мм", min: 0, max: 3, step: 0.5, v: 1.5 },
      { k: "reach", n: "Хүрэх мужийг харуулах", bool: true, v: false },
      { k: "spd", n: "Хугацааны хурдасгал", opts: [[1, "×1"], [2, "×2"], [4, "×4"], [8, "×8"]], v: 2 },
    ],
    actions: [{ k: "teach", n: "Цэгүүдийг заах", icon: "tag" }, { k: "run", n: "Программ ажиллуулах", pri: true, icon: "play" }, { k: "home", n: "Эх байрлал", icon: "reset" }, { k: "new", n: "Шинэ бэлдэц (алдаа)", icon: "shuffle" }],
    chart: { x: "s, мм", y: "хазайлт, мм", type: "line", series: [{ n: "e_l", c: "#94a3b8" }, { n: "c_l", c: "#2563eb" }, { n: "үлдэгдэл", c: "#e11d48" }, { n: "босоо", c: "#16a34a" }], yr: [-4, 4] },
    cols: ["Оёдол/давхар", "L, мм", "I дунд, А", "max|e|, мм", "RMS e, мм", "a, мм", "Тайлбар"],
    view: { pos: [4.8, 15.2, 22.5], target: [-2.6, 6.6, -0.4] },
    reset() { seed = seed || mkSeed(); genErr(); buildPart(); envM.visible = !!P.reach; teach(true); X.result(null); },
    onParam(k) {
      if (k === "reach") { envM.visible = !!P.reach; return; }
      if (k === "spd") return;
      if (["part", "pos", "np", "ts", "err", "dist", "wa", "ta", "ct"].includes(k)) { if (k === "part" || k === "err") { genErr(); buildPart(); } X.result(null); teach(true); X.note(run ? "Параметр өөрчлөгдлөө — программыг дахин заалаа" : "Программыг шинэ тохиргоогоор дахин заалаа"); if (k === "part" || k === "pos") X.step(0); else X.step(2); return; }
      X.step(2); if (!run) teach(true);
    },
    onAction(k) {
      if (k === "teach") { teach(false); X.result(null); }
      else if (k === "run") { if (run) { run = false; arcOn = false; X.note("HOLD — программ зогслоо"); finishRun(true); return; } if (done || pc >= 0) teach(true); X.result(null); run = true; pc = 0; minQ5 = 9; maxQ6 = 0; segInit(); acts(); X.step(3); }
      else if (k === "home") { if (run) return; q.set(HOME); al = th = 0; applyQ(); X.note("Робот ба позиционер эх байрлалд"); }
      else if (k === "new") { seed = mkSeed(); genErr(); buildPart(); X.result(null); teach(true); X.note(`Шинэ бэлдэц: бэхэлгээний алдаа (${E.map((v) => nf(v, 1)).join(", ")}) мм — хэмжихгүйгээр үл мэдэгдэнэ`); }
    },
    tick(dt, t) {
      if (run) { const f = +P.spd || 2, h = 0.02; acc += Math.min(dt, 0.1) * f; let n = 0;
        while (acc >= h && n < 120 && run) { acc -= h; n++; if (segStep(h)) { pc++; if (pc >= prog.length) { run = false; break; } segInit(); } }
        if (n >= 120) acc = 0; }
      applyQ(); arcMt.uniforms.uTime.value = t; flash = Math.max(0, flash - dt);
      const on = run && arcOn; arc.visible = hal.visible = on || flash > 0; light.intensity = on ? 2.2 + +P.wfs * 0.12 : flash > 0 ? 1.2 : 0;
      if (arc.visible) { tcpO.getWorldPosition(arcP); tV.copy(arcD).multiplyScalar(-(+P.ct) * MM); seg(arc, arcP.x + tV.x, arcP.y + tV.y, arcP.z + tV.z, arcP.x, arcP.y, arcP.z); arc.scale.x = arc.scale.z = on ? 0.03 : 0.015; arcD.set(1, 0, 0).applyQuaternion(PT.q);
        hal.position.copy(arcP); const hs = on ? 0.6 + +P.wfs * 0.03 : 0.3; hal.scale.set(hs * (0.9 + 0.2 * RV()), hs, 1); light.position.copy(arcP).addScaledVector(arcD, -0.6);
        if (on) { const ne = Math.min(8, Math.floor(dt * 160 + RV())); for (let i = 0; i < ne; i++) SP.emit(arcP.x, arcP.y, arcP.z, (RV() - 0.5) * 3, 1.5 + RV() * 3, (RV() - 0.5) * 3, 0.3 + RV() * 0.3, 0.02 + RV() * 0.015); } }
      SP.step(dt, 0.05, 20, 0.5, 0.25); if (gS(dt)) SP.px(X);
      if (run && gP(dt)) paintPend();
      if (gL(dt)) { const g = prog[pc]; setL(lblS, run && g && g.k === "w" ? `I ${nf(g.I, 0)} А · U ${nf(Uv(), 1)} В · s ${nf(g.s, 0)} мм · e ${nf(g.el, 2)} мм` : run && g ? lines[g.ln] : ""); }
      if (g0dt(dt)) { PSL[0] = `${nf(run && arcOn ? prog[pc]?.I ?? I0() : I0(), 0)} A`; PSL[1] = `${nf(Uv(), 1)} V`; setS(psu.scr, PSL); }
    },
    read() {
      const z = zLeg(), Q = 0.8 * Uv() * I0() / Math.max(1, +P.v) / 1000;
      return [["WFS → I (синергетик)", `${P.wfs} м/мин → ${nf(I0(), 0)} А`], ["U / Q = 0.8·U·I/v", `${nf(Uv(), 1)} В / ${nf(Q, 2)} кЖ/мм`], ["Хөл z (1 дамжлага) / a нийт", `${nf(z, 1)} / ${nf(0.707 * Math.sqrt(2 * Sp() * passes().length), 1)}`, "мм"],
        ["J1…J6", Array.from(q, (v) => nf(v * R2D, 0)).join(" / "), "°"], ["Позиционер α / θ", `${nf(al * R2D, 0)} / ${nf(((th * R2D) % 360 + 360) % 360, 0)}`, "°"], ["min|J5| / max|J6|", `${nf(Math.min(minQ5, 9) * R2D > 500 ? NaN : minQ5 * R2D, 0)} / ${nf(maxQ6 * R2D, 0)}`, "°"],
        ["Цикл / нум", `${nf(tCyc, 1)} / ${nf(tArc, 1)} с`], ["Нум асаалттай", nf(100 * tArc / Math.max(1e-6, tCyc), 0), "%"], ["Бэхэлгээний алдаа", P.ts ? "хүрэлтээр хэмжинэ" : "үл мэдэгдэх"]];
    },
    busy: () => run,
    snap() { return { seed, res }; },
    load(s) {
      if (!s) return; seed = (s.seed >>> 0) || seed; genErr(); buildPart(); teach(true);
      const r = s.res; if (r && typeof r === "object") { res = { ct: clamp(fin(+r.ct), 0, 1e5), arc: clamp(fin(+r.arc), 0, 1e5), mx: clamp(fin(+r.mx), 0, 100), a: clamp(fin(+r.a), 0, 100), ab: !!r.ab, fl: (Array.isArray(r.fl) ? r.fl : []).filter((k) => typeof k === "string" && FL[k]) }; done = !res.ab; showRes(); acts(); }
    },
    dispose() { if (partMesh) kill(partMesh); if (pathG) kill(pathG); steelM.dispose(); mkG.dispose(); mkMs.forEach((m) => m.dispose()); arcG.dispose(); arcMt.dispose(); hTex.dispose(); SP.geo.dispose(); SP.mat.dispose(); },
  };
  const g0dt = gate(3), PSL = ["", ""];
  return I;
};

L.sim("weldq", (X, mode, sub) => (M[mode] || M.wps)(X, sub));
})();
