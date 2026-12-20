/* surgalt.mn — лабораторийн хөдөлгүүр «bmeq»: барилгын материалын үйлдвэрийн тоног төхөөрөмж (ангилал bmmech, 2-р хөдөлгүүр).
   cone   — конусан бутлуур (Эвертссоны санаагаар шахалтын бүсийн тоо = f(эксцентрикийн эргэлт), бүс бүрт Уайтены ангилал–бутлалтын матриц,
            бункерын түвшин ба «choke» тэжээл, гидравлик даралт ба «ring bounce», хуягны элэгдэл → CSS өсөлт, нөхөлт) ба роторт цохилтот
            бутлуур (VSI: үзүүрийн хурд → E_cs, t₁₀ = A(1 − e^(−b·E_cs)), t-гэр бүл); дайргын фракцын гарц, хавтгай ширхгийн индекс FI
            (EN 933-3) ба EN 12620-ийн ангилал, кВт·ц/т
   vrm    — босоо булт тээрэм + динамик сепаратор битүү мөчлөг: давхаргын бутлалт, хийн өргөлт ба гадаад эргэлт, сепараторын Тромпын муруй
            (d₅₀ ~ √v_r/ω), дотоод эргэлтийн ачаалал, Блейн ба R45/R90, Δp, давхаргын зузаан ба чичиргээ, хатаах дулааны баланс (T гаралт)
   screen — хоёр тавцант налуу доргиурт шигшүүр: K = A·ω²/(g·cosα), ширхгийн баллистик үсрэлтийн тоон загвар → тээвэрлэх хурд,
            давхаргын зузаан, Годений нэвтрэх магадлал ((a − d)/(a + w))², бөглөрөл, тавцангийн үр ашиг, талбайн тооцоо, масс баланс
   convey — ил тэвштэй шнекэн конвейер (Q = 47·D²·S·n·ψ·ρ·C, ISO 7119-ийн чадал), шанагат элеватор (туйлын зай l = g/ω², буулгалтын
            траектор), хос голт албадан холигч (сэлүүрийн өнцөг → тэнхлэгийн эргэлт, холих хугацаа, чадал, эрчим хүч/багц)
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (үйлдвэрийн машиныг масштабтай загвараар). Тоон коэффициентүүд — сургалтын утга
   (тодорхой үйлдвэрлэгчийн паспорт биш). Кадр бүрд геометр, материал, массив үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц;
   санамсаргүй тоо — seed-тэй mulberry32 (snap()-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, d, a, b) => clamp(fin(+v, d), a, b);
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
// хамтрагчийн snap: зөвхөн fresh()-ийн түлхүүрүүд; тоо → төгсгөлөг, bool → !!, мөр → зөвшөөрсөн жагсаалтаар; бусдыг fresh-ээс
function san(s, d, allow = {}) {
  const o = {}; const src = s && typeof s === "object" ? s : {};
  for (const k in d) { const v = src[k], t = typeof d[k];
    if (t === "number") o[k] = fin(+v, d[k]); else if (t === "boolean") o[k] = v == null ? d[k] : !!v;
    else if (t === "string") o[k] = allow[k] && allow[k].includes(v) ? v : d[k]; else o[k] = d[k]; }
  return o;
}
// [[x, y], …] массив: урт ≤ max, тоо бүр хүрээнд
const ptsArr = (a, max, xr, yr) => (Array.isArray(a) ? a.slice(-max) : []).filter((p) => Array.isArray(p)).map((p) => [num(p[0], 0, xr[0], xr[1]), num(p[1], 0, yr[0], yr[1])]);
const vecArr = (a, n, lo, hi) => (Array.isArray(a) && a.length === n ? a.map((v) => num(v, 0, lo, hi)) : null);
const LOW = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh && !m.material.isShaderMaterial) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const drawKey = (scr, k) => (scr._k === k ? false : ((scr._k = k), true));
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; if (o.mw) c.fillText(s, x, y, o.mw); else c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, xl, yl, fs, bg, xlab}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b, fg = o.fg || "#475569";
  let [xa, xb] = o.xr || [0, 1], [ya, yb] = o.yr || [0, 1]; if (!(xb > xa)) xb = xa + 1; if (!(yb > ya)) yb = ya + 1;
  const X0 = x + l, Y0 = y + t, sx = (v) => X0 + (v - xa) / (xb - xa) * pw, sy = (v) => Y0 + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph); c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of ticks(ya, yb, o.ny || 4)) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(String(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of (o.xt || ticks(xa, xb, o.nx || 5))) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(o.xlab ? o.xlab(v) : String(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph); c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); s.pts.forEach((p, i) => (i ? c.lineTo(sx(p[0]), sy(p[1])) : c.moveTo(sx(p[0]), sy(p[1])))); c.stroke(); }
    c.setLineDash([]); if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) { c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath(); if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); } c.stroke(); c.setLineDash([]); }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy };
}
function bar(c, x, y, w, h, v, col, bg = "#1e293b") { c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, w * clamp(fin(v), 0, 1), h); }

/* ---------- 3D туслах ---------- */
const V2 = (r, y) => new T.Vector2(Math.max(r, 0.0005), y);
const lathe = (pr, seg = 40, a = 0, b = TAU) => new T.LatheGeometry(pr.map(([r, y]) => V2(r, y)), seg, a, b);
function rAt(pr, y) { if (y <= pr[0][1]) return pr[0][0]; for (let i = 1; i < pr.length; i++) if (y <= pr[i][1]) { const a = pr[i - 1], b = pr[i]; return lerp(a[0], b[0], (y - a[1]) / ((b[1] - a[1]) || 1)); } return pr[pr.length - 1][0]; }
const A0 = Math.PI / 4, AL = Math.PI * 1.5;                                   // урд (+z) дөрөвний нэгийг огтолсон зүсэлт
function section(out, inn, a, l, m) {
  const s = new T.Shape(); s.moveTo(out[0][0], out[0][1]); for (let i = 1; i < out.length; i++) s.lineTo(out[i][0], out[i][1]);
  for (let i = inn.length - 1; i >= 0; i--) s.lineTo(inn[i][0], inn[i][1]); s.closePath();
  const geo = new T.ShapeGeometry(s), g = new T.Group();
  [a, a + l].forEach((ph) => { const f = new T.Mesh(geo, m); f.rotation.y = ph - Math.PI / 2; g.add(f); });
  return g;
}
// хананы зузаантай эргэлтийн биет (гадна ба дотор профайл) + огтлолын нүүр
function solid(out, inn, m, mc, a = A0, l = AL, seg = 44) {
  const g = new T.Group(), pr = out.concat(inn.slice().reverse()); pr.push(out[0]);
  g.add(new T.Mesh(lathe(pr, seg, a, l), m)); g.add(section(out, inn, a, l, mc)); return g;
}
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0, scr = X.screen(w, h, { px: o.px || 900, bg: "#0b1220" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
// налуу тэвш (ёроол + 2 хана) a → b (x тогтмол, YZ хавтгайд)
function chute(X, a, b, w, m) {
  const dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dy, dz), g = new T.Group();
  g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); g.rotation.x = Math.atan2(-dy, dz);
  g.add(new T.Mesh(new T.BoxGeometry(w, 0.05, len), m));
  [-1, 1].forEach((s) => { const sw = new T.Mesh(new T.BoxGeometry(0.05, 0.3, len), m); sw.position.set(s * w / 2, 0.13, 0); g.add(sw); });
  X.g.add(g); return g;
}
// процедур текстур: дайрга/хайрга (seed-тэй), резин тууз
function gravelTex(base = "#8d8680", seed = 7) {
  const [cv, c] = canvas(256, 256), r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const x = r() * 256, y = r() * 256, s = 2 + r() * 9, l = 30 + r() * 55; c.fillStyle = `hsl(${20 + r() * 25}, ${6 + r() * 12}%, ${l}%)`; c.beginPath(); c.ellipse(x, y, s, s * (0.55 + r() * 0.4), r() * 3, 0, TAU); c.fill(); }
  const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
function beltTex() {
  const [cv, c] = canvas(128, 64); c.fillStyle = "#1f2328"; c.fillRect(0, 0, 128, 64); c.strokeStyle = "#353b43"; c.lineWidth = 6;
  for (let x = -32; x < 160; x += 32) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x + 14, 32); c.lineTo(x, 58); c.stroke(); }
  const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

// cloud(X, n) — нэг Points-оор бөөмс (тоо тогтмол; кадр бүрд массив үүсгэхгүй)
const PV = "attribute float aSz;attribute vec4 aCol;uniform float uPx;varying vec4 vC;void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=aSz*uPx/max(0.2,-mv.z);gl_Position=projectionMatrix*mv;}";
const PF = "varying vec4 vC;void main(){vec2 d=gl_PointCoord-0.5;float r=dot(d,d)*4.0;if(r>1.0)discard;gl_FragColor=vec4(vC.rgb,vC.a*(1.0-r*0.6));}";
function cloud(X, n, parent) {
  const geo = new T.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 4), Z = new Float32Array(n);
  const aP = new T.BufferAttribute(P, 3), aC = new T.BufferAttribute(C, 4), aZ = new T.BufferAttribute(Z, 1);
  [aP, aC, aZ].forEach((a) => a.setUsage(T.DynamicDrawUsage)); geo.setAttribute("position", aP); geo.setAttribute("aCol", aC); geo.setAttribute("aSz", aZ);
  const mat = new T.ShaderMaterial({ uniforms: { uPx: { value: 500 } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false });
  const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 6; (parent || X.g).add(pts);
  let pxT = 0;
  return { pts, n,
    set(i, x, y, z, sz, c, a = 1) { const j = i * 3, k = i * 4; P[j] = x; P[j + 1] = y; P[j + 2] = z; Z[i] = sz; C[k] = c[0]; C[k + 1] = c[1]; C[k + 2] = c[2]; C[k + 3] = a; },
    hide(i) { Z[i] = 0; },
    // px(dt) — цэгийн хэмжээний uniform-ийг талбайн өндөр (resize, эргүүлэх) ба fov-оор 0.5 с тутам шинэчилнэ; атрибутад хүрэхгүй
    px(dt) { if ((pxT -= dt) <= 0) { pxT = 0.5; const s = X.size(); mat.uniforms.uPx.value = s.h * Math.min(devicePixelRatio || 1, 2) / (2 * Math.tan((X.fov || 40) * D2R / 2)); } },
    flush(dt) { this.px(dt); aP.needsUpdate = aC.needsUpdate = aZ.needsUpdate = true; },
    clear() { Z.fill(0); aZ.needsUpdate = true; } };
}
const rgb = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// screen: торны бөглөрөлтийн хурд (1/ц) — near: нүхний ойролцоох ширхэгийн хувь, b: одоогийн бөглөрөл, mo: чийг %, gk: Γ-ийн нөлөө, pu: торны материал
const blindRate = (near, b, mo, gk, pu) => (0.6 * Math.max(0, mo - 2.5) * near * gk * pu + 0.05 * near * pu) * (1 - b / 0.75);

/* ======================= ширхэглэлийн туслахууд (цэвэр загвар) ======================= */
// ISO 565 шигшүүрийн цуваа, мм; анги i = (SZ[i+1], SZ[i]], сүүлийнх нь < 0.063 мм
const SZ = [90, 63, 45, 31.5, 22.4, 16, 11.2, 8, 5.6, 4, 2.8, 2, 1, 0.5, 0.25, 0.125, 0.063], NC = SZ.length;
const XR = SZ.map((s, i) => (i < NC - 1 ? Math.sqrt(s * SZ[i + 1]) : 0.035));
const _x = new Float64Array(NC), _y = new Float64Array(NC);
function feedInto(top, m, out) { const y = (x) => Math.min(1, Math.pow(x / top, m)); for (let i = 0; i < NC; i++) out[i] = i < NC - 1 ? y(SZ[i]) - y(SZ[i + 1]) : y(SZ[NC - 1]); }
function passInto(v, out) { let a = 0; for (let j = NC - 1; j >= 0; j--) { a += v[j]; out[j] = 100 * a; } }   // out[j] = % < SZ[j]
function passAt(pp, x) {
  if (x >= SZ[0]) return pp[0]; if (x <= SZ[NC - 1]) return pp[NC - 1] * x / SZ[NC - 1];
  for (let j = 0; j < NC - 1; j++) if (x >= SZ[j + 1]) { const u = Math.log(x / SZ[j + 1]) / Math.log(SZ[j] / SZ[j + 1]); return lerp(pp[j + 1], pp[j], u); }
  return 0;
}
function sizeAt(pp, pct) {
  for (let j = 0; j < NC - 1; j++) if (pp[j + 1] <= pct && pp[j] >= pct) { const a = pp[j + 1], b = pp[j], u = b > a ? (pct - a) / (b - a) : 0; return Math.exp(lerp(Math.log(SZ[j + 1]), Math.log(SZ[j]), u)); }
  return pct > pp[0] ? SZ[0] : SZ[NC - 1];
}
const lgx = (x) => +Math.log10(x).toFixed(3);
const passPts = (pp) => { const o = []; for (let j = NC - 1; j >= 0; j--) o.push([lgx(SZ[j]), +pp[j].toFixed(2)]); return o; };

/* ---------- cone: конусан ба VSI бутлуурын загвар ---------- */
// чулуулаг: ρ, задгай нягт (т/м³), JK цохилтын A, b (A·b — зөөлөн/хатуу), элэгдлийн индекс Ai (г/т), хавтгайших хандлага, нарийн ширхгийн хувь φ — сургалтын утга
const ROCK = {
  gran: { n: "Боржин", rho: 2.65, rb: 1.6, A: 60, b: 0.7, Ai: 0.5, fl: 1.0, phi: 0.28, c: "#9b8f8b" },
  bas: { n: "Базальт", rho: 2.9, rb: 1.7, A: 55, b: 0.58, Ai: 0.32, fl: 1.12, phi: 0.24, c: "#4d535b" },
  lime: { n: "Шохойн чулуу", rho: 2.68, rb: 1.55, A: 70, b: 1.25, Ai: 0.05, fl: 0.9, phi: 0.38, c: "#cdc4b2" } };
const HC = 0.3, DM = 1.15, ENTK = 1.9, AH = 0.11, PLIM = 11, PMC = 200, PC0 = 18;   // зэрэгцээ бүсийн өндөр м, мантийн голч м, оролтын коэф., гидравлик талбай м², хязгаар МПа, мотор кВт
const DR = 0.76, PMV = 250, PV0 = 22, QROT = 320;                                   // VSI роторын голч м, мотор кВт, сул явалт кВт, роторын нүхний дээд т/ц
const FRx = [[4, 8], [8, 16], [16, 31.5], [31.5, 63]];
function coneModel(rk, css, thr, rpm, top, ip, o) {
  const R = ROCK[rk] || ROCK.gran, n = rpm / 60, tO = 0.5 / n, s = 0.5 * GW * tO * tO, Nz = clamp(Math.round(HC / s), 2, 14);
  o.vsi = false; o.Nz = Nz; o.s = s * 1000; o.cssE = css; o.thr = thr; o.ip = ip; o.n = n;
  o.Qcap = 3600 * R.rb * Math.PI * DM * ((css + thr / 2) / 1000) * s * n * 0.8;      // т/ц: нэг мөчлөгт чөлөөтэй унах давхарга × хөндлөн огтлол
  feedInto(top, 0.85, o.f); _x.set(o.f);
  const phi = clamp(R.phi + 0.12 * ip, 0.05, 0.7), e0 = 1.1 * Math.sqrt(42 / (R.A * R.b));
  let E = 0, crL = 0;
  for (let k = 1; k <= Nz; k++) {
    const gk = css + ENTK * thr * Math.pow(1 - k / Nz, 1.25), K1 = gk * (0.72 - 0.3 * ip), K2 = gk + 0.6 * thr, cr = thr / (gk + thr);
    _y.set(_x); let comp = 0;
    for (let j = 0; j < NC - 1; j++) {
      const xj = XR[j], c = xj <= K1 ? 0 : xj >= K2 ? 1 : 1 - Math.pow((K2 - xj) / (K2 - K1), 2), br = c * _x[j];
      if (br <= 0) continue; comp += br; _y[j] -= br;
      let prev = 1; for (let i = j; i < NC; i++) { const r = i < NC - 1 ? SZ[i + 1] / SZ[j] : 0, cc = r > 0 ? Math.min(1, phi * Math.pow(r, 0.7) + (1 - phi) * Math.pow(r, 3.2)) : 0; _y[i] += br * (prev - cc); prev = cc; }
    }
    E += e0 * cr * comp; if (k === Nz) crL = cr; _x.set(_y);
  }
  o.p.set(_x); o.E = E; o.crL = crL; finishCr(o, R);
}
function vsiModel(rk, rpm, mode, top, tipW, o) {
  const R = ROCK[rk] || ROCK.gran, v = Math.PI * DR * rpm / 60, eta = (mode === "roa" ? 0.9 : 0.55) * (1 - 0.25 * clamp(tipW, 0, 1));
  const Ecs = eta * v * v / 3600, Em = v * v / 3600 / 0.92;                           // кВт·ц/т: v² Ж/кг (тангенс + радиаль)
  o.vsi = true; o.v = v; o.Ecs = Ecs; o.E = Em; o.Nz = 1; o.ip = 0; o.cssE = 0; o.thr = 0; o.mode = mode;
  o.Qcap = Math.min(QROT, (PMV - PV0) / Em);
  feedInto(top, 0.85, o.f); _y.fill(0); let t20 = 0;
  for (let j = 0; j < NC; j++) {
    const m = o.f[j]; if (m <= 0) continue; if (j === NC - 1) { _y[j] += m; continue; }
    const e = Ecs * Math.pow(XR[j] / 20, 0.25), t10 = clamp(R.A * (1 - Math.exp(-R.b * e)) / 100, 0, 0.95); if (SZ[j] >= 22.4 && SZ[j + 1] < 22.4) t20 = t10;
    let prev = 1;
    for (let i = j; i < NC; i++) { let cc = 0; if (i < NC - 1) { const nn = SZ[j] / SZ[i + 1]; cc = 1 - Math.pow(1 - t10, Math.pow(9 / Math.max(1e-6, nn - 1), 0.7)); } _y[i] += m * (prev - cc); prev = cc; }
  }
  o.p.set(_y); o.t10 = t20 * 100; finishCr(o, R);
}
function finishCr(o, R) {
  passInto(o.f, o.Fp); passInto(o.p, o.Pp);
  o.F80 = sizeAt(o.Fp, 80); o.P80 = sizeAt(o.Pp, 80); o.RR = o.F80 / Math.max(0.05, o.P80);
  const pa = (x) => passAt(o.Pp, x);
  o.y04 = pa(4); o.y48 = pa(8) - pa(4); o.y816 = pa(16) - pa(8); o.y1632 = pa(31.5) - pa(16); o.y32 = 100 - pa(31.5);
  let sm = 0, sw = 0;
  for (let i = 0; i < 4; i++) {
    const [a, b] = FRx[i], m = pa(b) - pa(a), x = Math.sqrt(a * b);
    const fi = o.vsi ? R.fl * (3.5 + 12 * Math.exp(-o.Ecs / 0.55) + 1.5 * Math.abs(Math.log(x / 10))) + (o.mode === "roa" ? 0.8 : 0)
      : R.fl * (5 + 18 * (1 - o.ip) + 8 * Math.abs(Math.log(x / o.cssE)) + 30 * Math.max(0, o.crL - 0.42) - 0.8 * (o.Nz - 6));
    o.FIf[i] = clamp(fi, 2, 60); o.Mf[i] = m; if (m > 0.3) { sm += m; sw += m * o.FIf[i]; }
  }
  o.FI = sm > 0 ? sw / sm : 0;
}
const crOut = () => ({ f: new Float64Array(NC), p: new Float64Array(NC), Fp: new Float64Array(NC), Pp: new Float64Array(NC), FIf: [0, 0, 0, 0], Mf: [0, 0, 0, 0], Qcap: 0, E: 0, P80: 0, F80: 0, RR: 1, FI: 0, Nz: 1 });
const fiClass = (v) => (v <= 10 ? "FI₁₀" : v <= 15 ? "FI₁₅" : v <= 20 ? "FI₂₀" : v <= 35 ? "FI₃₅" : v <= 50 ? "FI₅₀" : "FI_Declared");

/* ---------- vrm: босоо булт тээрмийн битүү мөчлөгийн загвар ---------- */
// мкм; анги i = (FS[i+1], FS[i]], сүүлийнх < 1 мкм
const FS = [16000, 8000, 4000, 2000, 1000, 500, 250, 125, 90, 63, 45, 32, 24, 16, 11, 8, 5.6, 4, 2.8, 2, 1], NF = FS.length;
const XF = FS.map((s, i) => (i < NF - 1 ? Math.sqrt(s * FS[i + 1]) : 0.6));
// материал: ρ (г/см³), нунтаглагдах чадвар kq, тэжээлийн чийг w %, зорилт — сургалтын утга
const VMAT = {
  clk: { n: "Клинкер + 5 % гипс", rho: 3.15, kq: 0.55, w: 1.0, cm: 0.78, Bl: [3500, 3900], R45: 10, Tmax: 110, tgt: "Блейн 3500–3900 см²/г, R45 ≤ 10 %" },
  raw: { n: "Түүхий холимог", rho: 2.7, kq: 1.0, w: 6.0, cm: 0.88, R90: [10, 14], R212: 1.5, Tmax: 105, tgt: "R90 10–14 %, R212 ≤ 1.5 %" },
  slag: { n: "Домны шлак (GGBS)", rho: 2.9, kq: 0.4, w: 10.0, cm: 0.75, Bl: [4200, 4700], R45: 5, Tmax: 110, tgt: "Блейн 4200–4700 см²/г, R45 ≤ 5 %" } };
const NR = 3, RRL = 1.0, VTR = 4.36, ACY = 0.16, AN = 2.2, DSR = 3.0, HSR = 1.8, PMOT = 4200;   // бул, булны радиус м, замын хурд м/с, цилиндр м², хошууны талбай м², сепаратор D, H м, мотор кВт
const vf = new Float64Array(NF), vr = new Float64Array(NF), ve = new Float64Array(NF), vm = new Float64Array(NF), vt = new Float64Array(NF), vs = new Float64Array(NF), vc = new Float64Array(NF);
const muAir = (Tc) => 1.72e-5 * Math.pow((Tc + 273) / 273, 0.7);
function trompT(d, d50, a, m) { return a + (1 - a) / (1 + Math.pow(d50 / d, m)); }
function vrmModel(q, o) {
  const Mt = VMAT[q.mat] || VMAT.clk, Fd = q.feed * (1 - Mt.w / 100), rp = Mt.rho * 1000, Qg = q.gas * 1000;
  { const y = (x) => Math.min(1, Math.pow(x / 25000, 0.7)); for (let i = 0; i < NF; i++) vf[i] = Fd * (i === 0 ? 1 - y(FS[1]) : i < NF - 1 ? y(FS[i]) - y(FS[i + 1]) : y(FS[NF - 1])); }
  if (!o.warm) { vr.fill(0); ve.fill(0); o.warm = true; }
  let To = fin(o.To, 95);
  const Fr = q.pr * ACY * 1000, om = TAU * q.sep / 60;
  let M = 0, h = 0, Pm = 0, Ep = 0, dust = 0, a = 0.05, d50 = 30, m = 4, f45 = 0, dl = 0, vn = 0, rg = 0.9;
  for (let it = 0; it < 140; it++) {
    M = 0; f45 = 0; for (let i = 0; i < NF; i++) { vm[i] = vf[i] + vr[i] + ve[i]; M += vm[i]; if (FS[i] <= 45) f45 += vm[i]; } f45 /= Math.max(1e-9, M);
    h = (0.45 * q.dam + 0.022 * M + 4 * q.wat) * Math.pow(1600 / Fr, 0.25);
    Pm = NR * 0.35 * Math.sqrt(2 * h / 1000 / RRL) * Fr * VTR; Ep = 0.85 * Pm / Math.max(1, M);
    vt.set(vm);
    for (let j = 0; j < NF - 1; j++) {
      const br = (1 - Math.exp(-Mt.kq * Ep * Math.pow(XF[j] / 100, 0.45))) * vm[j]; if (br <= 0) continue; vt[j] -= br;
      let prev = 1; for (let i = j; i < NF; i++) { const r = i < NF - 1 ? FS[i + 1] / FS[j] : 0, cc = r > 0 ? Math.min(1, 0.35 * Math.pow(r, 0.6) + 0.65 * Math.pow(r, 3)) : 0; vt[i] += br * (prev - cc); prev = cc; }
    }
    rg = 1.293 * 273 / (273 + To) * 0.95; vn = Qg / 3600 / AN; dl = 0.2 * vn * vn * rg / (3.03 * GW * rp) * 1e6;      // өргөгдөх дээд хэмжээ, мкм (Ньютоны v_t, сургалтын засвартай)
    let Ml = 0; for (let i = 0; i < NF; i++) { const dr = 1 / (1 + Math.pow(dl / XF[i], 3)); ve[i] = vt[i] * dr; vs[i] = vt[i] - ve[i]; Ml += vs[i]; }
    dust = Ml * 1000 / Qg; a = clamp(0.03 + 0.025 * dust, 0.03, 0.35); m = clamp(4.2 - 0.3 * dust, 2, 4.5);
    const vr2 = Qg / 3600 / (Math.PI * DSR * HSR); d50 = 0.36 * Math.sqrt(18 * muAir(To) * vr2 / (rp * om * om * DSR / 2)) * 1e6;
    for (let i = 0; i < NF; i++) { const T = trompT(XF[i], d50, a, m); vc[i] = T * vs[i]; vr[i] = vc[i]; }
  }
  let Qp = 0, Sv = 0; for (let i = 0; i < NF; i++) { const p = vs[i] - vc[i]; o.p[i] = p; o.sf[i] = vs[i]; o.sc[i] = vc[i]; o.T[i] = vs[i] > 1e-9 ? vc[i] / vs[i] : trompT(XF[i], d50, a, m); Qp += p; }
  for (let i = 0; i < NF; i++) { o.p[i] /= Math.max(1e-9, Qp); Sv += o.p[i] * 6 / (Mt.rho * XF[i] * 1e-4); }
  let pa = 0; for (let j = NF - 1; j >= 0; j--) { pa += o.p[j]; o.pp[j] = 100 * pa; }
  const pAt = (x) => { for (let j = 0; j < NF - 1; j++) if (x >= FS[j + 1]) return lerp(o.pp[j + 1], o.pp[j], Math.log(x / FS[j + 1]) / Math.log(FS[j] / FS[j + 1])); return 0; };
  // хатаах дулааны баланс → T гаралт (хоёр хуваах арга, 40 алхам)
  const Wv = q.feed * Mt.w / 100 + q.feed * q.wat / 100, Pfr = 0.85 * Pm;
  const bal = (T) => { const rgT = 1.293 * 273 / (273 + T) * 0.95, mg = Qg / 3600 * rgT; return mg * 1.06 * (q.Tin - T) + Pfr - Wv / 3.6 * (2501 + 1.88 * T - 4.19 * 20) - Fd / 3.6 * Mt.cm * (T - 20) - 650; };
  let lo2 = 20, hi2 = Math.max(21, q.Tin); for (let k = 0; k < 40; k++) { const md = (lo2 + hi2) / 2; if (bal(md) > 0) lo2 = md; else hi2 = md; } To = (lo2 + hi2) / 2;
  const dpN = 0.5 * rg * vn * vn * 1.6 / 100, dpS = 7 * dust, dp = dpN + dpS + 0.5 * rg * Math.pow(om * DSR / 2, 2) / 100;
  const Pfan = Qg / 3600 * (dp + 45) * 100 / 0.8 / 1000;
  const vib = 1.2 + 0.008 * Math.max(0, 75 - h) ** 2 + 60 * Math.max(0, f45 - 0.06) * (1 - 0.6 * Math.min(1, q.wat / 2.5)) * (Fr / 1600) + 0.06 * Math.max(0, h - 120) + (Pm > PMOT ? 2 : 0);
  Object.assign(o, { Qp, Fd, CL: (M - Fd) / Math.max(1, Fd), Mtab: M, ext: ve.reduce((s, v) => s + v, 0), h, Pm, Ep, dust, a, d50, m, kap: Math.pow(3, -2 / m), dl, vn, To, dp, Pfan, vib, f45, Fr,
    Bl: 0.75 * Sv, R45: 100 - pAt(45), R90: 100 - pAt(90), R212: 100 - pAt(212), kwh: Pm / Math.max(1, Qp), kwhS: (Pm + Pfan) / Math.max(1, Qp), Wv });
}
/* ---------- screen: доргиурт шигшүүрийн загвар ---------- */
const SB = 1.8, SL = 6.0, SMB = 6500, FN = 2.6, NL = 30;                         // тавцангийн өргөн, урт (м); хайрцгийн масс кг; пүршний хэлбэлзлийн давтамж Гц — сургалтын
// ширхгийн баллистик үсрэлт: тойрог хөдөлгөөнт (урсгалын дагуу эргэх) тавцан, наалдалтгүй контакт → дундаж тээвэрлэх хурд, цохилтын давтамж, үсрэлтийн өндөр
function kinem(f, A, inc, o) {
  const w = TAU * f, Am = A / 1000, ca = Math.cos(inc * D2R), sa = Math.sin(inc * D2R), G = Am * w * w / GW, K = G / ca;
  o.G = G; o.K = K; o.w = w;
  if (K <= 1.02) { o.v = 0; o.imp = f; o.hh = 0; o.fl = 0; o.hopL = 0; return o; }
  const N = 400, dt = 1 / f / N; let t = 0, inC = true, ox = 0, xp = 0, yp = 0, vxp = 0, vyp = 0, hops = 0, hmax = 0, x0 = 0, t0 = 0, fl = 0, tl = 0;
  for (let k = 0; k < 40 * N; k++) {                                              // тогтмол 16 000 алхам (хэрэглэгчийн оролтоос үл хамаарна)
    t += dt; const ph = w * t, s = Math.sin(ph), xd = -Am * Math.cos(ph), yd = Am * s;
    if (inC) { xp = xd + ox; yp = yd; if (s > 1 / K) { inC = false; tl = t; vxp = Am * w * s; vyp = Am * w * Math.cos(ph); } }
    else { vxp += GW * sa * dt; vyp -= GW * ca * dt; xp += vxp * dt; yp += vyp * dt; fl += dt; if (yp - yd > hmax) hmax = yp - yd; if (yp <= yd) { inC = true; ox = xp - xd; if (t - tl > 0.2 / f) hops++; } }
    if (k === 10 * N) { x0 = xp; t0 = t; hops = 0; fl = 0; hmax = 0; }
  }
  o.v = Math.max(0, (xp - x0) / (t - t0)); o.imp = Math.max(1, hops / (t - t0)); o.hh = hmax * 1000; o.fl = fl / (t - t0); o.hopL = o.v / o.imp; return o;
}
const CAPB = [[2, 7], [4, 12], [5.6, 15], [8, 19], [11.2, 24], [16, 30], [22.4, 36], [31.5, 42]];   // үндсэн бүтээмж, т/(ц·м²) — сургалтын (VSMA-ийн зарчмаар)
const tabI = (tb, x) => { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) { const a = tb[i - 1], b = tb[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return tb[tb.length - 1][1]; };
const wireOf = (a, media) => (media === "pu" ? 0.45 * a + 2 : 0.22 * a + 0.8);    // утас/гүүрийн зузаан, мм
const sf1 = new Float64Array(NC), sr = new Float64Array(NC);
// нэг тавцан: feed (т/ц анги бүрт) → under, over; буцаана {E, hF, hD, open, pp: Годений p(d) [NC]}
function deck(a, media, b, feed, under, over, kn, inc, shapeK, o) {
  const w = wireOf(a, media), ca = Math.cos(inc * D2R), aeff = a * ca, v = Math.max(0.03, kn.v * 0.8), impM = (kn.K > 1.02 ? kn.imp : 4) / v, dx = SL / NL, hs = 4 * a / 1000;
  const stK = clamp((kn.K - 1.2) / 2.3, 0.05, 1);                                  // давхаргажилт (stratification) — K бага бол сул
  sr.set(feed); under.fill(0); let hF = 0, h = 0, fu = 0, pu = 0;
  for (let i = 0; i < NC; i++) { o.pg[i] = XR[i] < aeff ? Math.pow((aeff - XR[i]) / (a + w), 2) : 0; if (XR[i] < a) fu += feed[i]; }
  for (let sg = 0; sg < NL; sg++) {
    let tot = 0; for (let i = 0; i < NC; i++) tot += sr[i]; h = tot / 3.6 / (1600 * SB * v); if (sg === 0) hF = h;
    const phi = clamp(hs / Math.max(h, hs), 0.04, 1) * stK, nt = 0.6 * impM * dx;                 // давхаргын доод үед байх магадлал; торонд тулгарах засвар 0.6 — сургалтын
    for (let i = 0; i < NC; i++) { const p = o.pg[i] * (1 - b) * shapeK; if (p <= 0 || sr[i] <= 0) continue; const ps = sr[i] * (1 - Math.pow(1 - Math.min(0.95, phi * p), nt)); sr[i] -= ps; under[i] += ps; if (XR[i] < a) pu += ps; }
  }
  over.set(sr); o.E = fu > 0 ? 100 * pu / fu : 100; o.hF = hF * 1000; o.hD = h * 1000; o.open = 100 * Math.pow(a / (a + w), 2) * (1 - b); o.w = w; o.aeff = aeff; return o;
}
const dkOut = () => ({ pg: new Float64Array(NC), E: 0, hF: 0, hD: 0, open: 0, w: 0, aeff: 0 });
const sU1 = new Float64Array(NC), sO1 = new Float64Array(NC);
function screenModel(q, kn, o) {
  feedInto(31.5, q.src === "nat" ? 0.55 : 0.7, sf1); for (let i = 0; i < NC; i++) { sf1[i] *= q.Q; o.f[i] = sf1[i]; }
  const shK = q.src === "nat" ? 1.15 : 1;
  deck(q.a1, q.media, q.b1, sf1, sU1, sO1, kn, q.inc, shK, o.d1); o.O1.set(sO1);
  deck(q.a2, q.media, q.b2, sU1, o.U, o.O2, kn, q.inc, shK, o.d2);
  const sum = (v) => { let s = 0; for (let i = 0; i < NC; i++) s += v[i]; return s; };
  o.Q1 = sum(o.O1); o.Q2 = sum(o.O2); o.Q3 = sum(o.U); o.Qf = q.Q;
  const below = (v, a) => { let s = 0, t = 0; for (let i = 0; i < NC; i++) { t += v[i]; if (XR[i] < a) s += v[i]; } return t > 0 ? 100 * s / t : 0; };
  o.m1 = below(o.O1, q.a1); o.m2 = below(o.O2, q.a2);
  // талбайн тооцоо (тавцан бүрт): A_шаард = U / (A_б·B·C·D·E·F·G)
  const area = (a, feedV, U, pos, dk) => {
    const tot = sum(feedV), over = tot > 0 ? 100 * (1 - U / tot) : 0; let half = 0; for (let i = 0; i < NC; i++) if (XR[i] < a / 2) half += feedV[i]; half = tot > 0 ? 100 * half / tot : 0;
    const fA = tabI(CAPB, a), fB = tabI([[5, 1.21], [25, 1.0], [50, 0.9], [75, 0.75], [90, 0.55], [100, 0.5]], over), fC = tabI([[0, 0.45], [10, 0.55], [30, 0.8], [50, 1.0], [70, 1.4], [90, 2.0], [100, 2.2]], half);
    const fD = pos === 1 ? 1.0 : 0.9, fE = q.moist > 3 ? 0.85 : 1, fG = clamp(dk.open / 50, 0.3, 1.4), Ar = U / Math.max(0.1, fA * fB * fC * fD * fE * fG);
    return { fA, fB, fC, fD, fE, fG, over, half, U, Ar };
  };
  o.ar1 = area(q.a1, sf1, sum(sU1), 1, o.d1); o.ar2 = area(q.a2, sU1, o.Q3, 2, o.d2);
  o.near1 = 0; o.near2 = 0; let t1 = 0, t2 = 0;
  for (let i = 0; i < NC; i++) { t1 += sf1[i]; t2 += sU1[i]; if (XR[i] > 0.75 * q.a1 && XR[i] < 1.25 * q.a1) o.near1 += sf1[i]; if (XR[i] > 0.75 * q.a2 && XR[i] < 1.25 * q.a2) o.near2 += sU1[i]; }
  o.near1 /= Math.max(1e-9, t1); o.near2 /= Math.max(1e-9, t2);
  return o;
}
const scOut = () => ({ f: new Float64Array(NC), O1: new Float64Array(NC), O2: new Float64Array(NC), U: new Float64Array(NC), d1: dkOut(), d2: dkOut() });

/* ---------- convey: шнек, шанагат элеватор, хос голт холигч ---------- */
// ψ — дүүргэлтийн коэффициент, λ — хөдөлгөөний эсэргүүцлийн коэффициент (ISO 7119 / DIN 15262-ийн зарчмаар), A_n — n_max = A_n/√D — сургалтын утга
const SMAT = {
  cem: { n: "Цемент", rho: 1.2, psi: 0.32, lam: 2.5, An: 50, c: "#9ca3af" },
  sand: { n: "Хуурай элс", rho: 1.5, psi: 0.25, lam: 4.0, An: 45, c: "#d6b98c" },
  clk: { n: "Клинкер (бутлагдсан)", rho: 1.4, psi: 0.125, lam: 4.0, An: 30, c: "#57534e" } };
const CINC = [[0, 1], [5, 0.9], [10, 0.8], [15, 0.7], [20, 0.65]], SCL = 12, EH = 20, VB = 4.0, BA = 0.3, BPR = 0.18;   // шнекийн урт м; элеваторын өндөр м; шанага л, алхам м, цухуйлт м
function screwModel(mk, D, sr, n, inc, o) {
  const m = SMAT[mk] || SMAT.cem, S = D * sr, C = tabI(CINC, inc), nmax = m.An / Math.sqrt(D);
  const Q = 47 * D * D * S * n * m.psi * m.rho * C, H = SCL * Math.sin(inc * D2R);
  o.S = S; o.C = C; o.nmax = nmax; o.Q = Q; o.vax = S * n / 60; o.PH = Q * SCL * m.lam / 367; o.PN = D * SCL / 20; o.PSt = Q * H / 367; o.P = o.PH + o.PN + o.PSt; o.H = H; o.over = n > nmax; return o;
}
// элеватор: туйлын зай l = g/ω², ангилал, буулгалтын өнцөг (нэг градусын алхмаар 0…180°), траектор (тогтмол 60 цэг)
function elevModel(v, Dh, rho, o) {
  const R = Dh / 2, rm = R + BPR / 2, ra = R + BPR, w = v / R, l = GW / (w * w);
  o.w = w; o.l = l; o.R = R; o.ra = ra; o.rm = rm; o.type = l <= R ? "cf" : l >= ra ? "gr" : "mx";
  let th = 180; for (let d = 0; d <= 180; d++) { const t = d * D2R; if (w * w * rm - GW * Math.cos(t) + GW * Math.sin(t) * 0.577 >= 0) { th = d; break; } }
  o.th = th; const t0 = th * D2R, vm = w * rm, x0 = rm * Math.sin(t0), y0 = rm * Math.cos(t0), vx = vm * Math.cos(t0), vy = -vm * Math.sin(t0);
  const yc = -0.35, xa = ra + 0.03, xb = ra + 0.75; let hit = null;
  for (let i = 0; i < 60; i++) { const t = i * 0.02, x = x0 + vx * t, y = y0 + vy * t - GW * t * t / 2; o.tx[i] = x; o.ty[i] = y; if (hit == null && y <= yc && i > 0) hit = x0 + vx * t; }
  o.xHit = hit ?? o.tx[59]; o.res = o.xHit < xa ? "back" : o.xHit > xb ? "over" : "ok";
  const fill = clamp(0.9 - 0.15 * Math.max(0, v - 1.2), 0.45, 0.9), back = o.res === "back" ? clamp((xa - o.xHit) / 0.3, 0.1, 0.6) : 0;
  o.fill = fill; o.back = back; o.Q = 3.6 * (VB / BA) * fill * rho * v * (1 - back); o.P = o.Q * EH / 367 * 1.3; return o;
}
const elOut = () => ({ tx: new Float64Array(60), ty: new Float64Array(60) });
// хос голт холигч: тэнхлэгийн эргэлтийн хурд ~ sin2β, чирэлт ~ sinβ; t_хол = N_c·2L/(v_ax + v_диф)·(дүүргэлт/0.6)^0.8
const MIXM = { dry: { n: "Хуурай зуурмаг", kc: 0.7 }, s2: { n: "Бетон S2 (хатуувтар)", kc: 1.25 }, s4: { n: "Бетон S4 (урсамтгай)", kc: 0.9 } }, MXL = 2.4, MXR = 0.55, MXV = 2.25;
function mixModel(beta, n, fill, mk, o) {
  const b = beta * D2R, kc = (MIXM[mk] || MIXM.s2).kc, vt = TAU * n * MXR / 60, vax = 0.25 * vt * Math.sin(2 * b) / (0.8 + 0.4 * kc);
  const tm = 3.5 * 2 * MXL / (vax + 0.03) * Math.pow(fill / 0.6, 0.8), P = 7 + 2 * 16 * kc * (fill / 0.6) * (0.35 + 0.65 * Math.sin(b)) * Math.pow(n / 30, 1.3);
  const Vb = MXV * fill / 0.6, cyc = 20 + tm + 15;
  o.vt = vt; o.vax = vax; o.tm = tm; o.P = P; o.Vb = Vb; o.cyc = cyc; o.Qm = Vb * 3600 / cyc; o.E = P * tm / 3600 / Vb; return o;
}

const vrmOut = () => ({ p: new Float64Array(NF), pp: new Float64Array(NF), sf: new Float64Array(NF), sc: new Float64Array(NF), T: new Float64Array(NF), warm: false, To: 95 });

const M = {};

/* ======================= cone — конусан ба роторт цохилтот бутлуур ======================= */
M.cone = (X) => {
  const P = X.p, lo = LOW(), NS = lo ? 110 : 220;
  const CX = -3.1, CY = 2.2, VX = 2.6, VY = 1.75, BY = 6.05, PZ = 2.25, HOP = 5;           // бункерын багтаамж HOP, т
  const pn = (k, d, a, b) => num(P[k], d, a, b), mach = () => (P.mach === "vsi" ? "vsi" : "cone"), rock = () => oneOf(P.rock, ["gran", "bas", "lime"], "gran");
  /* ---- 3D: материал, текстур ---- */
  const frame = X.mat("#3f4a56", { m: 0.55, r: 0.45 }), steel = X.mat("#9aa3ad", { m: 0.8, r: 0.3 }), coneM = X.mat("#5d7568", { m: 0.4, r: 0.5, side: 2 }),
    linM = X.mat("#70757c", { m: 0.75, r: 0.35, side: 2 }), cutM = X.mat("#c9b79c", { r: 0.75, side: 2 }), vsiM = X.mat("#56708a", { m: 0.4, r: 0.5, side: 2 }), dk = X.mat("#262c33", { m: 0.5, r: 0.5 });
  const gT = gravelTex("#8d8680", 7), bT = beltTex(); gT.repeat.set(3, 3); bT.repeat.set(7, 1);
  const pileM = own(X, "#ffffff", { r: 0.95, map: gT }), bedM = own(X, "#ffffff", { r: 0.95, map: gT, side: true }), beltM = own(X, "#ffffff", { r: 0.85, map: bT });
  /* ---- конусан бутлуур (зүсэлт) ---- */
  for (const [dx, dz] of [[-1.15, -0.95], [1.15, -0.95], [-1.15, 0.95], [1.15, 0.95]]) X.add(X.box(0.24, CY, 0.24, frame), CX + dx, 0, dz);
  const cg = new T.Group(); X.add(cg, CX, CY, 0);
  cg.add(solid([[1.6, 0], [1.6, 0.95]], [[1.45, 0], [1.45, 0.95]], coneM, cutM));
  const CONC = [[1.13, 0.95], [1.13, 1.25], [0.95, 2.0], [0.82, 2.75]];
  const conc = solid([[1.45, 0.95], [1.45, 2.75]], CONC, linM, cutM); cg.add(conc);
  X.tag(conc.children[0], "Конкав (гадна хуяг, манган ган): мантитай хамт бутлах хөндийг үүсгэнэ, доод зэрэгцээ бүс нь CSS-ийг тогтооно");
  const bowl = solid([[1.5, 2.75], [1.82, 3.45]], [[0.84, 2.75], [1.72, 3.45]], coneM, cutM); cg.add(bowl);
  X.tag(bowl.children[0], "Тохируулгын цагираг ба тэжээлийн юүлүүр: гидравлик цилиндрээр CSS-ийг тохируулна");
  cg.add(X.cyl(0.42, 0.5, 0.8, frame));
  [0, 1, 2].forEach((i) => { const a = X.box(2.95, 0.16, 0.2, frame); a.position.y = 0.18; a.rotation.y = i * Math.PI / 3; cg.add(a); });
  const spider = X.box(3.7, 0.16, 0.24, frame); spider.position.y = 3.24; cg.add(spider); const sc = X.cyl(0.22, 0.22, 0.24, frame); sc.position.y = 3.2; cg.add(sc);
  const piv = new T.Group(); piv.position.y = 3.3; cg.add(piv); const mOff = new T.Group(); piv.add(mOff);
  const mant = new T.Mesh(lathe([[0.001, 2.8], [0.3, 2.64], [1.0, 0.97], [1.0, 0.82], [0.001, 0.82]], 40), X.mat("#8a8f96", { m: 0.8, r: 0.3, side: 2 })); mant.position.y = -3.3; mOff.add(mant);
  const shf = X.cyl(0.09, 0.09, 0.55, steel); shf.position.y = -0.52; mOff.add(shf);
  X.tag(mant, "Манти (дотор хуяг): гол эксцентрик бутан дээр гирацийн хөдөлгөөн хийнэ — хаалттай ба нээлттэй талын завсар (CSS, CSS + явалт)");
  const bed = new T.Mesh(lathe([[0.001, 0], [1, 0]], 40, A0, AL), bedM); cg.add(bed); X.tag(bed, "Бутлах хөндий дэх материалын түвшин (choke тэжээлд бүрэн дүүрэн байх ёстой)");
  const cs = X.cyl(0.08, 0.08, 2.35, steel); cs.rotation.z = Math.PI / 2; cs.position.set(0.55, 0.45, 0); cg.add(cs);
  const cPul = X.cyl(0.42, 0.42, 0.16, dk); cPul.rotation.z = Math.PI / 2; cPul.position.set(-1.8, 0.45, 0); cg.add(cPul); X.tag(cPul, "Хөтлөх гол ба шкив: эксцентрик бутыг налуу араагаар эргүүлнэ");
  const mot = new T.Group(); X.add(mot, CX - 2.95, 0, 0); mot.add(X.rbox(1.1, 1.0, 0.85, 0.08, "#3b5b7a", { m: 0.4 }));
  const mPul = X.cyl(0.2, 0.2, 0.14, dk); mPul.rotation.z = Math.PI / 2; mPul.position.set(1.12, 0.55, 0); mot.add(mPul); X.tag(mot, `Цахилгаан хөдөлгүүр ${PMC} кВт (сургалтын)`);
  [-1, 1].forEach((s) => X.add(X.tube([[CX - 1.9, 0.55, s * 0.2], [CX - 1.9, CY + 0.45, s * 0.42]], 0.035, "#111827", { seg: 4 })));
  const acc = new T.Group(); X.add(acc, CX + 1.85, 0, 1.0); acc.add(X.cyl(0.13, 0.13, 1.6, "#9f1239", { m: 0.3 })); const acs = X.sphere(0.26, "#9f1239", { m: 0.3 }); acs.position.y = 1.75; acc.add(acs);
  X.tag(acc, "Гидравлик аккумулятор: хатуу биет (tramp) орвол CSS-ийг нээж хамгаална; даралт хэт өсвөл «ring bounce»");
  chute(X, [CX, CY - 0.1, 0.2], [CX, 0.8, 1.45], 0.9, frame);
  /* ---- VSI ---- */
  for (const [dx, dz] of [[-1.0, -0.9], [1.0, -0.9], [-1.0, 0.9], [1.0, 0.9]]) X.add(X.box(0.22, VY, 0.22, frame), VX + dx, 0, dz);
  const vg = new T.Group(); X.add(vg, VX, VY, 0);
  vg.add(solid([[1.38, 0], [1.38, 1.45]], [[1.28, 0], [1.28, 1.45]], vsiM, cutM));
  vg.add(solid([[1.38, 1.45], [0.26, 1.78]], [[1.28, 1.45], [0.26, 1.68]], vsiM, cutM));
  vg.add(solid([[0.45, -0.7], [1.38, 0]], [[0.35, -0.7], [1.28, 0]], vsiM, cutM));
  const rot = new T.Group(); rot.position.y = 0.42; vg.add(rot);
  rot.add(X.cyl(0.6, 0.6, 0.1, steel)); const rtop = X.cyl(0.6, 0.6, 0.05, steel); rtop.position.y = 0.3; rot.add(rtop);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3, w = X.box(0.5, 0.2, 0.06, "#6b7280", { m: 0.6 }); w.position.set(Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3); w.rotation.y = -a; rot.add(w);
    const tip = X.box(0.08, 0.22, 0.12, "#111827", { m: 0.7, r: 0.3 }); tip.position.set(Math.cos(a + 0.5) * 0.58, 0.09, Math.sin(a + 0.5) * 0.58); tip.rotation.y = -(a + 0.5); rot.add(tip); }
  X.tag(rot, `Ротор Ø${DR * 1000} мм: материалыг төвөөс авч үзүүрийн хурдаар (v = π·D·n) шидэнэ; үзүүр — карбид`);
  const anv = new T.InstancedMesh(new T.BoxGeometry(0.12, 0.34, 0.3), X.mat("#4b5563", { m: 0.7, r: 0.35 }), 18), dmy = new T.Object3D();
  for (let i = 0; i < 18; i++) { const a = i * TAU / 18; dmy.position.set(Math.cos(a) * 1.18, 0.62, Math.sin(a) * 1.18); dmy.rotation.set(0, -a + 0.35, 0); dmy.scale.set(1, 1, 1); dmy.updateMatrix(); anv.setMatrixAt(i, dmy.matrix); }
  vg.add(anv); X.tag(anv, "Дөш (anvil) цагираг — «чулуу–дөш» горим: цохилтын энерги их, элэгдэл их");
  const rbedP = [[1.28, 0.2], [0.98, 0.6], [1.28, 1.0], [1.28, 0.2]], rbed = new T.Mesh(lathe(rbedP, 44, A0, AL), bedM); vg.add(rbed);
  X.tag(rbed, "Чулуун давхарга (rock-on-rock): материал өөрөө хамгаалалтын давхарга болно — элэгдэл бага, энерги бага");
  const ftube = X.cyl(0.17, 0.17, 1.05, steel, { open: true }); ftube.position.y = 1.7; vg.add(ftube);
  vg.add(solid([[0.22, 2.75], [0.78, 3.15]], [[0.17, 2.75], [0.72, 3.15]], vsiM, cutM));
  const vsh = X.cyl(0.07, 0.07, 1.25, steel); vsh.position.y = -0.95; vg.add(vsh); const vPul = X.cyl(0.3, 0.3, 0.14, dk); vPul.position.y = -0.95; vg.add(vPul);
  const vmot = new T.Group(); X.add(vmot, VX + 1.85, 0, -1.25); vmot.add(X.rbox(0.9, 0.9, 0.9, 0.08, "#3b5b7a", { m: 0.4 })); X.tag(vmot, `VSI хөдөлгүүр ${PMV} кВт (сургалтын)`);
  [-1, 1].forEach((s) => X.add(X.tube([[VX + 1.85, 0.95, -1.25 + s * 0.18], [VX, VY - 0.88, s * 0.3]], 0.03, "#111827", { seg: 4 })));
  chute(X, [VX, VY - 0.75, 0.2], [VX, 0.8, 1.45], 0.8, frame);
  /* ---- шилжих тэжээлийн тууз, бүтээгдэхүүний овоолго, хэлбэрийн шаблон, HMI ---- */
  X.add(X.box(13.0, 0.14, 0.22, frame), -1.5, BY + 0.75, 0); [-7.95, 4.95].forEach((x) => X.add(X.box(0.2, BY + 0.89, 0.2, frame), x, 0, 0));
  const sh = new T.Group(); X.add(sh, CX - 2.4, BY, 0);
  sh.add(new T.Mesh(new T.BoxGeometry(4.8, 0.06, 0.62), beltM));
  [-2.4, 2.4].forEach((x) => { const pu = X.cyl(0.13, 0.13, 0.72, steel); pu.rotation.x = Math.PI / 2; pu.position.set(x, 0, -0.36); sh.add(pu); });
  [-1, 1].forEach((s) => { const rl = new T.Mesh(new T.BoxGeometry(4.9, 0.16, 0.05), frame); rl.position.set(0, -0.06, s * 0.36); sh.add(rl); });
  [-1.8, 1.8].forEach((x) => { const hg = X.cyl(0.03, 0.03, 0.72, steel); hg.position.set(x, 0.03, 0); sh.add(hg); });
  X.tag(sh, "Шилжих (shuttle) тэжээлийн тууз: толгойн бөмбөр сонгосон бутлуурын юүлүүр дээр зогсоно");
  const pileG = new T.LatheGeometry([V2(1, 0), V2(0.6, 0.25), V2(0.0005, 0.62)], 28), piles = [CX, VX].map((x) => { const m = new T.Mesh(pileG, pileM); X.add(m, x, 0, PZ); return m; });
  X.tag(piles[0], "Конусан бутлуурын бүтээгдэхүүн"); X.tag(piles[1], "VSI-ийн бүтээгдэхүүн");
  const bars = new T.Group(); X.add(bars, 5.75, 0, 2.3); bars.add(X.box(1.5, 0.08, 1.0, "#475569", { m: 0.5 }));
  for (let i = 0; i < 9; i++) { const b = X.box(0.05, 0.1, 0.92, "#cbd5e1", { m: 0.8 }); b.position.set(-0.6 + i * 0.15, 0.08, 0); bars.add(b); }
  X.tag(bars, "Хавтгай ширхгийн торон шигшүүр (EN 933-3): d/D фракц бүрийг D/2 өргөнтэй ангархайгаар шигшинэ");
  const hmi = board(X, 2.9, 2.15, { px: 900, y: 0.95 }); X.add(hmi.g, 6.3, 0, -1.55, -0.42); X.tag(hmi.g, "Бутлах байгууламжийн HMI");
  const lead = X.cyl(0.05, 0.05, 0.3, "#71717a", { m: 0.6 }); lead.rotation.z = Math.PI / 2; cg.add(lead); lead.visible = false;
  X.label("Конусан бутлуур", [CX - 1.4, CY + 3.9, 1.3]); X.label("Роторт цохилтот (VSI)", [VX + 1.2, VY + 3.4, 1.3]);
  const lblC = X.label("", [CX, 1.25, PZ + 1.0], { cls: "big" }), lblV = X.label("", [VX, 1.25, PZ + 1.0], { cls: "big" });
  /* ---- чулууны pool (InstancedMesh, хэмжээний ангиар) ---- */
  const stM = own(X, "#ffffff", { r: 0.9, flat: true }), st = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), stM, NS); st.frustumCulled = false; X.g.add(st);
  const ph = new Uint8Array(NS), sm = new Uint8Array(NS), px = new Float32Array(NS), py = new Float32Array(NS), pz = new Float32Array(NS), vx = new Float32Array(NS), vy = new Float32Array(NS),
    s0 = new Float32Array(NS), s1 = new Float32Array(NS), th = new Float32Array(NS), uu = new Float32Array(NS);
  const cc = new T.Color(), Rs = rng(31);
  function tint() { const base = ROCK[rock()].c; for (let i = 0; i < NS; i++) { cc.set(base); cc.offsetHSL(0, 0, (Rs() - 0.5) * 0.14); cc.convertSRGBToLinear(); st.setColorAt(i, cc); } st.instanceColor.needsUpdate = true; }

  /* ---- төлөв ба загвар ---- */
  const mdl = crOut();
  let S, seed = newSeed(), Rv = rng(seed), anim = null, warnK = "", spawnA = 0, shX = CX, phi = 0;
  const fresh = () => ({ run: false, h: 0, lvl: 0, kt: 0, ktV: 0, wear: 0, adj: 0, tip: 0, tC: 0, tV: 0, Q: 0, Qf: 0, Pw: 0, ph: 0, bnc: false, ovf: 0, ns: 0, fi: -1, cssM: -1, trip: false });
  let ps = null, pp = null, tr = [];
  const cssE = () => clamp(pn("css", 22, 8, 40) + S.wear + S.adj, 6, 70);
  const ipNow = () => clamp((S.lvl - 0.12) / 0.45, 0, 1);
  function compute() {
    if (mach() === "vsi") vsiModel(rock(), pn("rpmv", 1500, 1100, 2100), P.vmode === "ror" ? "ror" : "roa", pn("top", 45, 31.5, 63), S.tip, mdl);
    else coneModel(rock(), cssE() + (S.bnc ? 3 : 0), pn("thr", 32, 16, 50), pn("rpm", 330, 220, 420), pn("top", 45, 31.5, 63), ipNow(), mdl);
    mdl.lv = S.lvl; mdl.wr = S.wear + S.adj; mdl.tp = S.tip;
  }
  function power() {
    if (mdl.vsi) return PV0 + mdl.E * S.Q;
    return PC0 + mdl.E * S.Q;
  }
  function hyd() { if (mdl.vsi || S.Q <= 0) return 0; const W = (mdl.E * S.Q * 1000) / mdl.n, Fk = 1.6 * W / (mdl.thr / 1000) / 1000; return Fk / (AH * 1000); }   // МПа
  function setChart() {
    X.plotClear();
    if (P.ch === "trend") {
      const v = mach() === "vsi";
      X.chartCfg({ x: v ? "VSI-ээр бутлагдсан, мян.т" : "Конусаар бутлагдсан, мян.т", y: v ? "Үзүүрийн элэгдэл, %" : "мм", type: "line", xr: undefined, yr: undefined, lines: [],
        series: v ? [{ n: "Үзүүрийн элэгдэл, %", c: "#b45309" }] : [{ n: "CSS (бодит), мм", c: "#0f766e" }, { n: "P80, мм", c: "#2563eb" }] });
      if (v) X.plotSet(0, tr.filter((p) => p[3] === 1).map((p) => [p[0], p[1]])); else { const c = tr.filter((p) => p[3] === 0); X.plotSet(0, c.map((p) => [p[0], p[1]])); X.plotSet(1, c.map((p) => [p[0], p[2]])); }
      return;
    }
    X.chartCfg({ x: "lg d (d — мм)", y: "Нэвтэрсэн, %", type: "line", xr: [-1.2, 2.0], yr: [0, 100], series: [{ n: "Тэжээл", c: "#94a3b8" }, { n: "Бүтээгдэхүүн (сүүлийн дээж)", c: "#2563eb" }, { n: "Өмнөх дээж", c: "#f59e0b" }],
      lines: [{ x: lgx(4), n: "4 мм", c: "#16a34a" }, { x: lgx(16), n: "16 мм", c: "#16a34a" }] });
    X.plotSet(0, passPts(mdl.Fp)); if (ps) X.plotSet(1, passPts(ps)); if (pp) X.plotSet(2, passPts(pp));
  }
  /* ---- үйлдлүүд ---- */
  function runAct() {
    if (S.trip) { S.trip = false; X.note("Хамгаалалтын таслалтыг сэргээв"); }
    S.run = !S.run; X.act("run", { n: S.run ? "Тэжээл зогсоох" : "Тэжээл асаах", on: S.run }); if (S.run) X.step(1);
  }
  function sample() {
    if ((mach() === "vsi" ? S.tV : S.tC) < 1) return X.note("Эхлээд тэжээл асааж бутлах — овоолгод бүтээгдэхүүн алга", true);
    const r = rng(seed + 7919 * (++S.ns)); pp = ps; ps = new Array(NC);
    for (let j = 0; j < NC; j++) ps[j] = clamp(mdl.Pp[j] * (1 + 0.015 * r.g()) + 0.25 * r.g(), 0, 100);
    for (let j = NC - 2; j >= 0; j--) ps[j] = Math.max(ps[j], ps[j + 1]); ps[0] = Math.max(ps[0], 99.5);
    const P80 = sizeAt(ps, 80), y04 = passAt(ps, 4), y416 = passAt(ps, 16) - y04, E = mdl.E, v = mdl.vsi;
    S.fi = -1; S.smp = { P80, y04, y416, E, Q: S.Q };
    X.row([v ? `VSI ${P.vmode === "ror" ? "ч–ч" : "ч–д"}` : "Конус", v ? `${nf(mdl.v, 1)} м/с` : `${nf(mdl.cssE, 1)} мм`, +S.Q.toFixed(0), `${nf(mdl.F80, 1)}/${nf(P80, 1)}`, +(mdl.F80 / P80).toFixed(2), +y04.toFixed(1), +y416.toFixed(1), "—", +E.toFixed(2)]);
    X.note(`Дээж: P80 = ${nf(P80, 1)} мм, 0/4 = ${nf(y04, 1)} %, 4/16 = ${nf(y416, 1)} %`); X.step(2); if (P.ch !== "trend") setChart();
  }
  function shape() {
    if (!ps || !S.smp) return X.note("Эхлээд бүтээгдэхүүнээс дээж авч шигшинэ", true);
    const r = rng(seed + 104729 * S.ns), fr = mdl.FIf.map((v, i) => (mdl.Mf[i] > 0.3 ? clamp(v * (1 + 0.06 * r.g()), 1, 70) : null));
    let sw = 0, sm2 = 0; fr.forEach((v, i) => { if (v != null) { sw += v * mdl.Mf[i]; sm2 += mdl.Mf[i]; } });
    const FI = sm2 > 0 ? sw / sm2 : 0; S.fi = FI; const c = fiClass(FI), sm0 = S.smp, cub = 100 - FI;
    X.row([mdl.vsi ? "VSI · хэлбэр" : "Конус · хэлбэр", mdl.vsi ? `${nf(mdl.v, 1)} м/с` : `${nf(mdl.cssE, 1)} мм`, +sm0.Q.toFixed(0), `—/${nf(sm0.P80, 1)}`, "—", +sm0.y04.toFixed(1), +sm0.y416.toFixed(1), +FI.toFixed(1), +sm0.E.toFixed(2)]);
    const ok = FI <= 15, yl = sm0.y416, sc = Math.round(45 * clamp((20 - FI) / 10, 0, 1) + 35 * clamp((yl - 25) / 30, 0, 1) + 20 * clamp((1.6 - sm0.E) / 1.0, 0, 1));
    X.result(`<b>Хавтгай ширхгийн индекс FI = ${nf(FI, 1)} % → ${c}</b> (EN 12620; асфальтын бутлагдсан чулуунд FI ≤ 15 — сургалтын шаардлага). Шоо хэлбэрт ойр ширхэг ≈ ${nf(cub, 0)} %.<br>` +
      FRx.map(([a, b], i) => (fr[i] == null ? "" : `${a}/${b} мм: FI ${nf(fr[i], 1)} % (${nf(mdl.Mf[i], 1)} %)`)).filter(Boolean).join(" · ") +
      `<br>4/16 фракцын гарц ${nf(yl, 1)} %, 0/4 (элс, тоос) ${nf(sm0.y04, 1)} %, ${nf(sm0.E, 2)} кВт·ц/т. Оноо ≈ <b>${sc}/100</b>. ` +
      (ok ? "Хэлбэрийн шаардлага хангав." : mdl.vsi ? "VSI-ийн үзүүрийн хурдыг өсгө." : (mdl.ip < 0.6 ? "Хөндий дүүрэн биш (choke тэжээлгүй) — ширхэг хоорондын бутлалт сул: тэжээлийг ихэсгэж бункерын түвшинг өсгө. " : "") + (mdl.crL > 0.5 ? "Сүүлийн бүсийн шахалт хэт их (явалт их/CSS бага) — хавтгай ширхэг үүснэ. " : "") + "Эргэлтийг өсгөвөл шахалтын бүс нэмэгдэнэ."));
    X.step(3);
  }
  function leadAct() {
    if (mach() !== "cone") return X.note("Хар тугалгын хэмжүүр зөвхөн конусан бутлуурт", true);
    if (anim) return; anim = { k: "lead", t: 0, done: false };
  }
  function adjust() {
    if (mach() !== "cone") return X.note("CSS-ийг нөхөх нь конусан бутлуурт хамаарна", true);
    const need = -S.wear - S.adj; if (Math.abs(need) < 0.2) return X.note("CSS тохируулсан утгадаа байна");
    if (S.wear > 25) return X.note(`Гидравлик тохируулгын нөөц дууссан (элэгдэл ${nf(S.wear, 1)} мм > 25) — хуяг солих хэрэгтэй`, true);
    S.adj = -S.wear; S.bnc = false; compute(); X.note(`CSS-ийг ${nf(cssE(), 1)} мм болгож нөхөв (мантийг ${nf(-need, 1)} мм өргөв)`); X.step(4);
  }
  function liner() {
    if (S.run) return X.note("Хуяг/үзүүр солихын өмнө тэжээл ба хөдөлгүүрийг зогсооно (LOTO)", true);
    if (mach() === "vsi") { S.tip = 0; S.ktV = 0; X.note("Роторын үзүүрийг шинэчилэв"); } else { S.wear = 0; S.adj = 0; S.kt = 0; X.note("Манти ба конкавыг шинэчилэв — CSS тохируулсан утгадаа"); }
    compute();
  }
  /* ---- HMI ---- */
  function drawHMI() {
    const v = mdl.vsi, Pw = S.Pw, pm = v ? PMV : PMC;
    const L1 = v ? [[`Үзүүрийн хурд ${nf(mdl.v, 1)} м/с · E_cs ${nf(mdl.Ecs, 2)} кВт·ц/т`, "#e2e8f0"], [`t₁₀ (20 мм) ≈ ${nf(mdl.t10, 0)} % · ${P.vmode === "ror" ? "чулуу–чулуу" : "чулуу–дөш"}`, "#cbd5e1"], [`Q ${nf(S.Q, 0)} / Q_max ${nf(mdl.Qcap, 0)} т/ц`, "#7dffb2"], [`Чадал ${nf(Pw, 0)} кВт · ${nf(mdl.E, 2)} кВт·ц/т`, Pw > pm ? "#f87171" : "#fde68a"], [`Үзүүрийн элэгдэл ${nf(S.tip * 100, 0)} %`, "#fca5a5"]]
      : [[`CSS ${nf(mdl.cssE, 1)} мм · явалт ${nf(mdl.thr, 0)} мм · ${nf(pn("rpm", 330, 220, 420), 0)} эрг/мин`, "#e2e8f0"], [`Шахалтын бүс ${mdl.Nz} · унах зай ${nf(mdl.s, 0)} мм/мөчлөг`, "#cbd5e1"], [`Q ${nf(S.Q, 0)} / Q_cap ${nf(mdl.Qcap, 0)} т/ц`, "#7dffb2"],
        [`Чадал ${nf(Pw, 0)} кВт · ${nf(mdl.E, 2)} кВт·ц/т`, Pw > pm ? "#f87171" : "#fde68a"], [`Гидравлик ${nf(S.ph, 1)} МПа (хязгаар ${PLIM})${S.bnc ? " — RING BOUNCE" : ""}`, S.bnc ? "#f87171" : "#cbd5e1"]];
    const key = `${L1.map((l) => l[0]).join("|")}|${S.run}|${S.trip}|${nf(S.lvl, 2)}|${nf(S.wear, 1)}`;
    if (!drawKey(hmi.scr, key)) return;
    hmi.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, v ? "VSI — HMI" : "КОНУСАН БУТЛУУР — HMI", 22, 34, { f: F(30, 800), c: "#93c5fd" });
      txt(c, S.trip ? "ТАСАРСАН" : S.run ? "АЖИЛЛАЖ БАЙНА" : "ЗОГСОЛТ", W - 22, 34, { f: F(24, 800), c: S.trip ? "#f87171" : S.run ? "#fbbf24" : "#94a3b8", a: "right" });
      L1.forEach(([s, col], i) => txt(c, s, 24, 92 + i * 46, { f: F(27, 700), c: col, mw: W - 48 }));
      const y0 = 92 + L1.length * 46 + 6, bw = W - 300;
      [["Бункерын түвшин", S.lvl, S.lvl > 0.95 ? "#ef4444" : S.lvl > 0.45 ? "#22c55e" : "#f59e0b"], ["Моторын ачаалал", Pw / pm, Pw > pm ? "#ef4444" : "#38bdf8"],
        [v ? "Үзүүрийн нөөц" : "Хуягны нөөц", v ? 1 - S.tip : 1 - S.wear / 60, (v ? 1 - S.tip : 1 - S.wear / 60) < 0.2 ? "#ef4444" : "#a3e635"]].forEach(([n, val, col], i) => {
        txt(c, n, 24, y0 + i * 44 + 16, { f: F(24, 700), c: "#cbd5e1" }); bar(c, 270, y0 + i * 44 + 2, bw, 28, val, col); txt(c, `${nf(clamp(val, 0, 9) * 100, 0)} %`, 270 + bw / 2, y0 + i * 44 + 16, { f: F(22, 800), c: "#0b1220", a: "center" }); });
    });
  }
  /* ---- дүрслэл ---- */
  const g5 = gate(5), g2 = gate(2);
  function spawn() {
    let i = -1; for (let k = 0; k < NS; k++) if (!ph[k]) { i = k; break; } if (i < 0) return;
    const R = Rs(); ph[i] = 1; sm[i] = mach() === "vsi" ? 1 : 0; px[i] = shX - 2.3 + Rs() * 0.3; pz[i] = (Rs() - 0.5) * 0.36;
    const top = pn("top", 45, 31.5, 63), d = top * Math.pow(R, 1 / 0.85) * 0.9 + 2; s0[i] = clamp(0.03 + d * 0.0024, 0.03, 0.18);
    s1[i] = clamp(s0[i] * Math.min(1, (mdl.P80 + 1) / (mdl.F80 + 1)) * (0.6 + Rs() * 0.7), 0.025, s0[i]); py[i] = BY + 0.03 + s0[i]; th[i] = (Rs() - 0.5) * 1.6; uu[i] = 0; vx[i] = 0; vy[i] = 0;
  }
  function stones(dt) {
    const lvY = 1.25 + S.lvl * 1.9, Nz = Math.max(1, mdl.Nz);
    if (S.run) { spawnA += dt * clamp(S.Qf / 160, 0, 1.6) * (lo ? 9 : 16); while (spawnA >= 1) { spawnA -= 1; spawn(); } }
    for (let i = 0; i < NS; i++) {
      const p = ph[i]; let sc = s0[i];
      if (!p) { dmy.position.set(0, -50, 0); dmy.scale.set(1e-4, 1e-4, 1e-4); dmy.updateMatrix(); st.setMatrixAt(i, dmy.matrix); continue; }
      const mx = sm[i] ? VX : CX, my = sm[i] ? VY : CY;
      if (p === 1) { if (S.run) px[i] += 1.5 * dt; py[i] = BY + 0.03 + s0[i]; if (px[i] >= shX + 2.35) { ph[i] = 2; vx[i] = 1.2; vy[i] = 0.5; } }
      else if (p === 2) {
        vy[i] -= 9 * dt; px[i] += (vx[i] + (mx + Math.sin(th[i]) * 0.5 - px[i]) * 2) * dt; vx[i] *= 1 - 2 * dt; pz[i] += (Math.cos(th[i]) * (sm[i] ? 0.05 : 0.55) - pz[i]) * 3 * dt; py[i] += vy[i] * dt;
        const ys = sm[i] ? my + 0.55 : my + lvY; if (py[i] <= ys) { py[i] = ys; ph[i] = sm[i] ? 5 : 3; uu[i] = 0; }
      } else if (p === 3) {
        uu[i] += dt / 2.2; const yr = lerp(lvY, 0.9, uu[i]), r = rAt(CONC, Math.min(yr, 2.75)) - 0.07;
        px[i] = mx + Math.sin(th[i]) * r; pz[i] = Math.cos(th[i]) * r; py[i] = my + yr; sc = lerp(s0[i], s1[i], Math.floor(uu[i] * Nz) / Nz);
        if (uu[i] >= 1) { ph[i] = 4; vy[i] = 0; }
      } else if (p === 5) {
        uu[i] += dt * 2.4; const r = uu[i] * 1.15; px[i] = mx + Math.cos(th[i] * 4) * r; pz[i] = Math.sin(th[i] * 4) * r; py[i] = my + 0.55;
        if (uu[i] >= 1) { ph[i] = 6; uu[i] = 0; }
      } else if (p === 6) { sc = s1[i]; py[i] -= 1.6 * dt; if (py[i] < my - 0.55) { ph[i] = 4; vy[i] = 0; } }
      else if (p === 4) {
        sc = s1[i]; vy[i] -= 7 * dt; py[i] += vy[i] * dt; px[i] += (mx - px[i]) * 3 * dt; pz[i] += (PZ - 0.2 - pz[i]) * 1.6 * dt;
        if (py[i] <= 0.25 + piles[sm[i]].scale.y * 0.5) ph[i] = 0;
      }
      dmy.position.set(px[i], py[i], pz[i]); dmy.rotation.set(i * 1.3, i * 0.7, 0); dmy.scale.set(sc, sc * 0.8, sc); dmy.updateMatrix(); st.setMatrixAt(i, dmy.matrix);
    }
    st.instanceMatrix.needsUpdate = true;
  }
  function place(dt) {
    const v = mach() === "vsi", tgt = v ? VX : CX; shX += (tgt - shX) * (1 - Math.exp(-dt * 2.5)); sh.position.x = shX - 2.4;
    if (S.run) bT.offset.x -= dt * 1.5 / 4.8 * 7;
    const css = mdl.vsi ? cssE() : mdl.cssE, gv = 0.05 + css * 0.0042; mant.scale.set((1.13 - gv) / 1.0, 1, (1.13 - gv) / 1.0);
    const runC = S.run && !v, a = pn("thr", 32, 16, 50) * 0.0011;
    if (runC) { phi += dt * TAU * Math.min(3, pn("rpm", 330, 220, 420) / 110); mOff.rotation.y -= dt * 0.25; cPul.rotation.x += dt * 9; mPul.rotation.x += dt * 30; }
    piv.rotation.x = runC ? a * Math.sin(phi) : 0; piv.rotation.z = runC ? -a * Math.cos(phi) : 0;
    const lvY = 1.25 + S.lvl * 1.9; bed.visible = S.lvl > 0.02; bed.position.y = lvY; const rb = lvY > 2.75 ? lerp(0.84, 1.72, (lvY - 2.75) / 0.7) : rAt(CONC, lvY); bed.scale.set(rb, 1, rb);
    if (S.run && v) { rot.rotation.y += dt * Math.min(14, pn("rpmv", 1500, 1100, 2100) / 120); vPul.rotation.y = rot.rotation.y; }
    const roa = P.vmode !== "ror"; anv.visible = roa; rbed.visible = !roa;
    const fp = (t) => 0.22 + 0.78 * (1 - Math.exp(-t / 120)); [S.tC, S.tV].forEach((t, i) => { const f = fp(t); piles[i].scale.set(f * 1.05, f * 0.95, f * 1.05); piles[i].visible = t > 0.2; });
    lead.visible = anim?.k === "lead"; if (lead.visible) { const u = clamp(anim.t / 1.4, 0, 1); lead.position.set(0, lerp(3.2, 0.9, u), 0.98); }
  }

  const I = {
    title: "Дайрга бутлах тоног төхөөрөмж: конусан ба роторт цохилтот бутлуурын CSS, эксцентрик явалт, роторын хурд → ширхэглэл ба ширхгийн хэлбэр",
    goal: "Конусан бутлуурын <b>CSS, эксцентрик явалт, эргэлт</b>-ийг тохируулж шахалтын бүсийн тоо, бүтээмж, бүтээгдэхүүний ширхэглэлийг судлах; бункерын түвшинг барьж <b>choke тэжээл</b> (ширхэг хоорондын бутлалт)-ийн нөлөөг " +
      "<b>хавтгай ширхгийн индекс FI</b>-ээр (EN 933-3) үнэлэх; <b>VSI</b>-ийн роторын үзүүрийн хурд, «чулуу–чулуу/чулуу–дөш» горимоор шоо хэлбэрийн ширхгийг харьцуулах; хуягны элэгдэл → CSS өсөлтийг хар тугалгаар хэмжиж нөхөх. " +
      "Зорилт: 4/16 фракц FI ≤ 15, гарц их, кВт·ц/т бага.",
    kit: ["Конусан бутлуур (мантийн голч 1.15 м, мотор 200 кВт — сургалтын загвар)", "Роторт цохилтот бутлуур (ротор Ø760 мм, мотор 250 кВт)", "Шилжих тэжээлийн тууз, 5 т бункер", "ISO 565 шигшүүрийн иж бүрдэл 0.063–90 мм",
      "Хавтгай ширхгийн торон шигшүүр (EN 933-3)", "Хар тугалган хэмжүүр (CSS)", "Дүүргэгч: боржин, базальт, шохойн чулуу 0/31.5–0/63 мм"],
    theory: "<p><b>Конусан бутлуур:</b> эксцентрик нэг эргэхэд хаалттай тал (CSS) ба нээлттэй тал (OSS = CSS + явалт) ээлжилнэ. Нээгдэх хагас мөчлөгт (t = 30/n с) материал чөлөөтэй <b>s = g·t²/2</b> унана → шахалтын бүсийн тоо N ≈ H<sub>зэрэгцээ</sub>/s (эргэлт өсөхөд олон, нарийн, шоо хэлбэртэй; бүтээмж буурна). " +
      "Бүтээмж Q ≈ ρ<sub>б</sub>·π·D<sub>m</sub>·(CSS + явалт/2)·s·n (Эвертссоны хандлагын хялбарчилсан хэлбэр).</p>" +
      "<p><b>Уайтены загвар</b> (бүс бүрт): p = [B·C + (I − C)]·x; ангиллын функц C(d) = 0 (d ≤ K₁), 1 − ((K₂ − d)/(K₂ − K₁))² (K₁ &lt; d &lt; K₂), 1 (d ≥ K₂); K₁ ≈ (0.72 − 0.3·i<sub>p</sub>)·g<sub>k</sub>, K₂ = g<sub>k</sub> + 0.6·явалт; " +
      "бутлалтын функц B(y) = φ(y/x)<sup>0.7</sup> + (1 − φ)(y/x)<sup>3.2</sup>. Choke тэжээлд (i<sub>p</sub> → 1) ширхэг хоорондын бутлалт нэмэгдэж хавтгай ширхэг цөөрнө.</p>" +
      "<p><b>VSI:</b> үзүүрийн хурд v = π·D·n/60; шидэгдсэн материалын кинетик энерги ≈ v² Ж/кг (тангенс + радиаль), цохилтын хувийн энерги E<sub>cs</sub> = η·v²/3600 кВт·ц/т (дөш η ≈ 0.9, чулуун давхарга ≈ 0.55). " +
      "JK загвар: <b>t₁₀ = A·(1 − e<sup>−b·E<sub>cs</sub></sup>)</b>, t-гэр бүл t<sub>n</sub> = 1 − (1 − t₁₀)<sup>(9/(n − 1))<sup>0.7</sup></sup>. Бүтээмжийг моторын чадал хязгаарлана: Q<sub>max</sub> = (P<sub>м</sub> − P₀)·η/E.</p>" +
      "<p><b>Хэлбэр:</b> FI = M<sub>ангархайгаар нэвтэрсэн</sub>/M<sub>фракц</sub>·100 (EN 933-3, d/D фракц бүрийг D/2 ангархайгаар); EN 12620: FI₁₅, FI₂₀, FI₃₅… CSS-тэй ойролцоо хэмжээтэй фракц хамгийн шоо хэлбэртэй. " +
      "<b>Хуягны элэгдэл</b> ≈ k·Ai·Σм (мм/мян.т) → CSS аажим өсөж бүтээгдэхүүн бүдүүрнэ; гидравликаар нөхнө. Гидравлик даралт p ∝ P<sub>цэвэр</sub>/(n·явалт) хязгаар давбал «ring bounce». Бүх коэффициент — сургалтын утга.</p>",
    safety: "Бутлуур ажиллаж байхад юүлүүр рүү харах, гацсан чулууг гараар авахыг хориглоно — тэжээл, хөдөлгүүрийг зогсоож түгжиж (LOTO) шошголоно. Хуяг солихдоо өргөгч, тусгай хавчаар ашиглаж, ачааны доор зогсохгүй. " +
      "VSI-ийн хаалгыг ротор бүрэн зогсоход л нээнэ (инерци их). Тоос (кварцын SiO₂) — усан шүршилт, FFP3 маск; дуу чимээ > 85 дБ — чихэвч. Хар тугалган хэмжүүрийг зөвхөн тусгай олсоор унагана.",
    steps: ["Бутлуур, чулуулаг, тэжээлийн ширхэглэлийг сонгоно", "Тэжээл асааж бункерын түвшинг барина (choke тэжээл)", "Бүтээгдэхүүнээс дээж авч шигшинэ (P80, фракцын гарц)", "Хэлбэрийн шаблоноор FI-г тодорхойлно",
      "Элэгдлийг хар тугалгаар хэмжиж CSS-ийг нөхнө", "VSI-тэй харьцуулж дүгнэнэ"],
    params: [
      { k: "mach", n: "Бутлуур", opts: [["cone", "Конусан"], ["vsi", "Роторт цохилтот (VSI)"]], v: "cone" },
      { k: "rock", n: "Чулуулаг", opts: Object.entries(ROCK).map(([k, v]) => [k, v.n]), v: "gran" },
      { k: "top", n: "Тэжээлийн ширхэглэл", opts: [[31.5, "0/31.5 мм"], [45, "0/45 мм"], [63, "0/63 мм"]], v: 45 },
      { k: "feed", n: "Тэжээгчийн дээд хурд", u: "т/ц", min: 40, max: 300, step: 5, v: 200 },
      { k: "auto", n: "Түвшний автомат (70 %)", bool: true, v: true },
      { k: "css", n: "Конус: CSS (шинэ хуягтай)", u: "мм", min: 8, max: 40, step: 1, v: 22 },
      { k: "thr", n: "Конус: эксцентрик явалт", u: "мм", min: 16, max: 50, step: 1, v: 32 },
      { k: "rpm", n: "Конус: эксцентрикийн эргэлт", u: "эрг/мин", min: 220, max: 420, step: 10, v: 330 },
      { k: "rpmv", n: "VSI: роторын эргэлт", u: "эрг/мин", min: 1100, max: 2100, step: 50, v: 1500 },
      { k: "vmode", n: "VSI: бутлах горим", opts: [["roa", "Чулуу–дөш"], ["ror", "Чулуу–чулуу"]], v: "roa" },
      { k: "spd", n: "Хурдасгал", opts: [[0.0167, "1 с = 1 мин"], [0.25, "1 с = 15 мин"], [2, "1 с = 2 цаг"]], v: 0.25 },
      { k: "ch", n: "График", opts: [["psd", "Ширхэглэлийн муруй"], ["trend", "Элэгдлийн чиг хандлага"]], v: "psd" },
    ],
    actions: [{ k: "run", n: "Тэжээл асаах", pri: true, icon: "play" }, { k: "samp", n: "Дээж авч шигших", icon: "search" }, { k: "shape", n: "Хэлбэр хэмжих (FI)", icon: "check" },
      { k: "lead", n: "CSS хэмжих (хар тугалга)", icon: "eye" }, { k: "adj", n: "CSS нөхөх", icon: "reset" }, { k: "liner", n: "Хуяг/үзүүр солих", icon: "bolt" }],
    chart: { x: "lg d (d — мм)", y: "Нэвтэрсэн, %", type: "line", series: [{ n: "Тэжээл", c: "#94a3b8" }, { n: "Бүтээгдэхүүн", c: "#2563eb" }, { n: "Өмнөх дээж", c: "#f59e0b" }] },
    cols: ["Бутлуур", "CSS / v", "Q, т/ц", "F80/P80, мм", "R₈₀", "0/4, %", "4/16, %", "FI, %", "кВт·ц/т"],
    view: { pos: [0.4, 6.2, 17.0], target: [0.0, 2.9, 0] },
    reset() {
      S = fresh(); seed = newSeed(); Rv = rng(seed); anim = null; ps = pp = null; tr = []; ph.fill(0); spawnA = 0; warnK = ""; shX = mach() === "vsi" ? VX : CX;
      tint(); compute(); X.result(null); X.act("run", { n: "Тэжээл асаах", on: false }); setChart(); place(0.016); stones(0.016); drawHMI(); void Rv;
    },
    onParam(k) {
      if (k === "ch") return setChart();
      if (k === "rock") tint();
      if (k === "mach") { X.step(5); setChart(); }
      compute(); if (P.ch === "psd") X.plotSet(0, passPts(mdl.Fp)); drawHMI();
    },
    onAction(k) { if (k === "run") runAct(); else if (k === "samp") sample(); else if (k === "shape") shape(); else if (k === "lead") leadAct(); else if (k === "adj") adjust(); else if (k === "liner") liner(); },
    tick(dt) {
      dt = Math.min(dt, 0.05); const v = mach() === "vsi";
      if (S.run) {
        const hh = dt * num(P.spd, 0.25, 0.0167, 2), Qc = mdl.Qcap, fmax = pn("feed", 200, 40, 300);
        const Qf = P.auto ? clamp(Qc * (1 + 1.5 * (0.7 - S.lvl)), 0, fmax) : fmax, Qt = S.lvl > 0.02 ? Qc : Math.min(Qf, Qc);
        S.lvl += (Qf - Qt) * hh / HOP; if (S.lvl >= 1) { S.ovf += Math.max(0, Qf - Qt) * hh; S.lvl = 1; } if (S.lvl < 0) S.lvl = 0;
        S.Qf = Qf; S.Q = Qt; S.h += hh; const tn = Qt * hh;
        if (v) { S.tV += tn; S.ktV += tn / 1000; const life = 50 / (Math.max(0.02, ROCK[rock()].Ai) / 0.5 * Math.pow(mdl.v / 60, 2.5)) * (P.vmode === "ror" ? 3 : 1); S.tip = clamp(S.tip + tn / 1000 / life, 0, 1); }
        else { S.tC += tn; S.kt += tn / 1000; S.wear += 0.9 * ROCK[rock()].Ai * tn / 1000; }
        S.Pw = power(); S.ph = hyd();
        if (!v) { if (!S.bnc && S.ph > PLIM) { S.bnc = true; compute(); X.note("Гидравлик даралт хязгаараас давлаа — «ring bounce»: CSS түр нээгдэж бүтээгдэхүүн бүдүүрнэ. Тэжээл/CSS-ийг тохируул", true); } else if (S.bnc && S.ph < PLIM * 0.85) { S.bnc = false; compute(); } }
        if (S.Pw > 1.2 * (v ? PMV : PMC)) { S.run = false; S.trip = true; S.Q = 0; X.act("run", { n: "Тэжээл асаах", on: false }); X.note("Хөдөлгүүр хэт ачаалалтай (> 120 %) — хамгаалалт таслав", true); }
        const kt = v ? S.ktV : S.kt, last = tr.length ? tr[tr.length - 1] : null;
        if (!last || last[3] !== (v ? 1 : 0) || kt - last[0] >= 0.25) { tr.push(v ? [+kt.toFixed(2), +(S.tip * 100).toFixed(1), 0, 1] : [+kt.toFixed(2), +mdl.cssE.toFixed(2), +mdl.P80.toFixed(2), 0]); if (tr.length > 240) tr.shift(); if (P.ch === "trend") setChart(); }
        const wk = S.lvl >= 1 ? "ovf" : (!v && S.wear + S.adj > 6 ? "wear" : ""); if (wk && wk !== warnK) { X.note(wk === "ovf" ? "Бункер дүүрч халив — тэжээгчийн хурдыг бууруул эсвэл автомат удирдлага асаа" : `Хуяг ${nf(S.wear, 1)} мм элэгдэж CSS ${nf(cssE(), 1)} мм болов — хэмжиж нөхөх хэрэгтэй`, true); } warnK = wk;
      } else { S.Q = 0; S.Qf = 0; S.Pw = 0; S.ph = 0; }
      if (g2(dt) && (Math.abs(mdl.lv - S.lvl) > 0.03 || Math.abs(mdl.wr - S.wear - S.adj) > 0.15 || Math.abs(mdl.tp - S.tip) > 0.02)) compute();
      if (anim) { anim.t += dt; if (!anim.done && anim.t >= 1.4) { anim.done = true; S.cssM = cssE() + Rv.g() * 0.4; X.note(`Хар тугалган хэмжүүрийн зузаан: CSS = ${nf(S.cssM, 1)} мм (тохируулга ${nf(pn("css", 22, 8, 40), 0)} мм)`); X.step(4); } if (anim.t >= 1.8) anim = null; }
      place(dt); stones(dt); if (g5(dt)) drawHMI();
      setL(lblC, S.tC > 0 ? `${nf(S.tC, 0)} т` : "Конус"); setL(lblV, S.tV > 0 ? `${nf(S.tV, 0)} т` : "VSI");
    },
    read() {
      const v = mdl.vsi;
      return [["Бутлуур", v ? "VSI" : "Конусан"], ["Бүтээмж Q / дээд", `${nf(S.Q, 0)} / ${nf(mdl.Qcap, 0)}`, "т/ц"], ["Бункерын түвшин", nf(S.lvl * 100, 0), "%"],
        v ? ["Үзүүрийн хурд / E_cs", `${nf(mdl.v, 1)} м/с / ${nf(mdl.Ecs, 2)} кВт·ц/т`] : ["CSS бодит / хэмжсэн", `${nf(mdl.cssE, 1)} / ${S.cssM > 0 ? nf(S.cssM, 1) : "—"}`, "мм"],
        v ? ["t₁₀ (20 мм)", nf(mdl.t10, 0), "%"] : ["Шахалтын бүс / унах зай", `${mdl.Nz} / ${nf(mdl.s, 0)} мм`],
        ["F80 → P80 (загвар)", `${nf(mdl.F80, 1)} → ${nf(mdl.P80, 1)}`, "мм"], ["Бутлалтын зэрэг R₈₀", nf(mdl.RR, 2)], ["Чадал", nf(S.Pw, 0), "кВт"], ["Хувийн энерги", nf(mdl.E, 2), "кВт·ц/т"],
        v ? ["Үзүүрийн элэгдэл", nf(S.tip * 100, 0), "%"] : ["Гидравлик даралт", nf(S.ph, 1), "МПа"], v ? ["VSI-ээр бутласан", nf(S.ktV, 2), "мян.т"] : ["Хуягны элэгдэл / бутласан", `${nf(S.wear, 1)} мм / ${nf(S.kt, 2)} мян.т`],
        ["FI (сүүлийн хэмжилт)", S.fi >= 0 ? `${nf(S.fi, 1)} % (${fiClass(S.fi)})` : "—"], ["Халилт", nf(S.ovf, 1), "т"]];
    },
    busy: () => S.run || !!anim,
    snap: () => ({ s: Object.assign({}, S, { smp: S.smp || null }), ps, pp, tr: tr.slice(-200), seed }),
    load(o) {
      if (!o || typeof o !== "object" || !o.s) return;
      S = san(o.s, fresh()); S.lvl = clamp(S.lvl, 0, 1); S.kt = clamp(S.kt, 0, 1e5); S.ktV = clamp(S.ktV, 0, 1e5); S.wear = clamp(S.wear, 0, 80); S.adj = clamp(S.adj, -80, 0); S.tip = clamp(S.tip, 0, 1);
      S.tC = clamp(S.tC, 0, 1e8); S.tV = clamp(S.tV, 0, 1e8); S.ns = clamp(S.ns | 0, 0, 1e6); S.fi = clamp(S.fi, -1, 100); S.cssM = clamp(S.cssM, -1, 100); S.Q = clamp(S.Q, 0, 1000); S.Qf = clamp(S.Qf, 0, 1000); S.Pw = clamp(S.Pw, 0, 1000); S.ph = clamp(S.ph, 0, 100); S.ovf = clamp(S.ovf, 0, 1e7);
      const sp = o.s.smp; S.smp = sp && typeof sp === "object" ? { P80: num(sp.P80, 10, 0, 100), y04: num(sp.y04, 0, 0, 100), y416: num(sp.y416, 0, 0, 100), E: num(sp.E, 0, 0, 10), Q: num(sp.Q, 0, 0, 1000) } : null;
      ps = vecArr(o.ps, NC, 0, 100); pp = vecArr(o.pp, NC, 0, 100);
      tr = (Array.isArray(o.tr) ? o.tr.slice(-200) : []).filter(Array.isArray).map((p) => [num(p[0], 0, 0, 1e5), num(p[1], 0, 0, 200), num(p[2], 0, 0, 200), p[3] === 1 ? 1 : 0]);
      const sd = (o.seed >>> 0) || 1; if (sd !== seed) { seed = sd; Rv = rng(seed); anim = null; }
      X.act("run", { n: S.run ? "Тэжээл зогсоох" : "Тэжээл асаах", on: S.run }); compute(); setChart(); drawHMI();
    },
    dispose() { gT.dispose(); bT.dispose(); },
  };
  shadow(cg); shadow(vg); return I;
};

/* ======================= vrm — босоо булт тээрэм ба динамик сепаратор ======================= */
M.vrm = (X) => {
  const P = X.p, lo = LOW(), NP = lo ? 600 : 1400, MX = -1.6, TAU_P = 60;                      // процессын хугацааны тогтмол, с
  const pn = (k, d, a, b) => num(P[k], d, a, b), mat = () => oneOf(P.mat, ["clk", "raw", "slag"], "clk");
  const q = () => ({ mat: mat(), feed: pn("feed", 150, 60, 260), pr: pn("pr", 10, 6, 14), gas: pn("gas", 450, 300, 650), sep: pn("sep", 110, 40, 200), dam: pn("dam", 100, 60, 140), Tin: pn("tin", 130, 90, 350), wat: pn("wat", 1.5, 0, 4) });
  /* ---- 3D ---- */
  const frame = X.mat("#3f4a56", { m: 0.55, r: 0.45 }), steel = X.mat("#9aa3ad", { m: 0.8, r: 0.3 }), shell = X.mat("#7c8a7a", { m: 0.35, r: 0.55, side: 2 }), cutM = X.mat("#c9b79c", { r: 0.75, side: 2 }), dk = X.mat("#262c33", { m: 0.5, r: 0.5 });
  const gT = gravelTex("#9a948c", 11); gT.repeat.set(4, 1);
  const tabM = own(X, "#ffffff", { r: 0.9, map: gT }), ductM = own(X, "#6b7280", { m: 0.5, r: 0.5, e: "#ff5a1f", ei: 0 });
  X.tag(X.add(X.box(2.5, 0.7, 2.5, "#4b5563", { m: 0.5 }), MX, 0, 0), "Босоо планет редуктор: ширээг ≈ 26 эрг/мин эргүүлнэ, булны даралтын урвалыг даана");
  const mot = X.cyl(0.42, 0.42, 1.0, "#3b5b7a", { m: 0.4 }); mot.rotation.x = Math.PI / 2; X.add(mot, MX, 0.35, -3.3); X.tag(mot, `Тээрмийн хөдөлгүүр ${PMOT} кВт (сургалтын)`);
  const tg = new T.Group(); X.add(tg, MX, 0.7, 0);
  tg.add(X.cyl(1.6, 1.6, 0.26, dk)); const track = new T.Mesh(new T.RingGeometry(0.62, 1.45, 40, 1), tabM); track.rotation.x = -Math.PI / 2; track.position.y = 0.27; tg.add(track);
  const dam = new T.Mesh(new T.TorusGeometry(1.56, 0.05, 6, 40), steel); dam.rotation.x = Math.PI / 2; tg.add(dam);
  X.tag(tg, "Нунтаглах ширээ, хаалтын (dam) цагираг: цагирагийн өндөр нь давхаргын зузааныг тогтооно");
  const noz = new T.InstancedMesh(new T.BoxGeometry(0.3, 0.06, 0.1), steel, 28), dmy = new T.Object3D();
  for (let i = 0; i < 28; i++) { const a = i * TAU / 28; dmy.position.set(Math.sin(a) * 1.78, 1.02, Math.cos(a) * 1.78); dmy.rotation.set(0.6, a, 0); dmy.updateMatrix(); noz.setMatrixAt(i, dmy.matrix); }
  X.add(noz, MX, 0, 0); X.tag(noz, "Хошуун цагираг (louvre ring): халуун хий 40–60 м/с хурдаар материалыг сепаратор руу өргөнө; өргөгдөхгүй бүдүүн хэсэг доош унаж гадаад эргэлт үүсгэнэ");
  const hg = new T.Group(); X.add(hg, MX, 0, 0);
  hg.add(solid([[2.05, 0.7], [2.05, 4.3], [1.3, 5.3]], [[1.95, 0.7], [1.95, 4.25], [1.22, 5.2]], shell, cutM));
  hg.add(solid([[1.3, 5.3], [1.3, 6.4]], [[1.22, 5.3], [1.22, 6.35]], shell, cutM));
  hg.add(solid([[1.3, 6.4], [0.3, 6.6]], [[1.22, 6.35], [0.3, 6.52]], shell, cutM));
  X.tag(hg.children[0].children[0], "Тээрмийн их бие (зүсэлт): дотор нь хий–материалын эргэлт, Δp хэмжигдэнэ");
  const rollers = [0, 1, 2].map((i) => {
    const a = i * TAU / 3, rg = new T.Group(); rg.position.set(MX + Math.sin(a) * 0.62, 1.12, Math.cos(a) * 0.62); rg.rotation.y = a; X.g.add(rg);
    const sp = new T.Group(); sp.rotation.x = Math.PI / 2 - 0.26; rg.add(sp); const ty = X.cyl(0.5, 0.42, 0.62, "#565b63", { m: 0.7, r: 0.35 }); sp.add(ty);
    const hub = X.cyl(0.2, 0.2, 0.8, steel); hub.position.y = 0.5; sp.add(hub);
    const arm = X.box(0.14, 0.14, 1.5, frame); arm.position.set(0, 0.35, 0.95); rg.add(arm); const cyl = X.cyl(0.11, 0.11, 1.2, "#9f1239", { m: 0.3 }); cyl.position.set(0, -1.05, 1.8); rg.add(cyl);
    X.tag(ty, "Нунтаглах бул: гидравлик цилиндрээр материалын давхаргыг шахна (кН/м² — хувийн нунтаглах хүч)"); return { rg, ty, y0: 1.12 };
  });
  const cage = new T.Group(); X.add(cage, MX, 5.32, 0);
  const bl = new T.InstancedMesh(new T.BoxGeometry(0.03, 0.95, 0.2), steel, 32); for (let i = 0; i < 32; i++) { const a = i * TAU / 32; dmy.position.set(Math.sin(a) * 0.85, 0.5, Math.cos(a) * 0.85); dmy.rotation.set(0, a + 0.4, 0); dmy.updateMatrix(); bl.setMatrixAt(i, dmy.matrix); } cage.add(bl);
  const cTop = X.cyl(0.92, 0.92, 0.05, steel); cTop.position.y = 0.98; cage.add(cTop);
  X.add(X.cyl(0.07, 0.07, 1.4, steel), MX, 6.2, 0); X.add(X.rbox(0.7, 0.55, 0.7, 0.06, "#3b5b7a", { m: 0.4 }), MX, 6.6, 0);
  X.tag(bl, "Динамик сепараторын тор ротор: төвөөс зугтах хүч ↔ хийн радиаль чирэлт — d₅₀-оос бүдүүн нь буцаж ширээн дээр унана");
  // халуун хийн үүсгэгч ба суваг, гадаад эргэлтийн элеватор, тэжээл, шүүлтүүр, сэнс
  const hgg = X.add(X.rbox(1.8, 1.7, 1.6, 0.1, "#57534e", { m: 0.4 }), -6.9, 0, -0.3); X.tag(hgg, "Халуун хийн үүсгэгч (сургалтын): хатаах хийн T-г тохируулна");
  const duct = new T.Mesh(new T.BoxGeometry(2.0, 0.6, 0.8), ductM); X.add(duct, -4.95, 1.0, 0); X.tag(duct, "Халуун хийн суваг (T_оролт)");
  const elev = X.add(X.box(0.5, 5.0, 0.6, "#6b7c93", { m: 0.4 }), 1.15, 0, 1.55); X.tag(elev, "Шанагат элеватор: хошуун цагирагаар унасан бүдүүн материал (гадаад эргэлт) + шинэ тэжээлийг буцааж ширээнд өгнө");
  X.add(X.tube([[1.15, 4.95, 1.4], [0.2, 3.6, 0.9], [MX + 0.25, 1.35, 0.3]], 0.13, "#8b95a1", { seg: 24 }));
  const filt = new T.Group(); X.add(filt, 3.8, 0, -1.35); const fbx = X.rbox(1.9, 3.2, 1.5, 0.06, "#9ca3af", { m: 0.35 }); fbx.position.y = 1.7; filt.add(fbx);
  [-0.48, 0.48].forEach((x) => { const h = new T.Mesh(new T.ConeGeometry(0.62, 0.8, 4, 1, true), X.mat("#9ca3af", { m: 0.35, side: 2 })); h.rotation.set(Math.PI, Math.PI / 4, 0); h.position.set(x, 1.3, 0); filt.add(h); });
  [[-0.85, -0.65], [0.85, -0.65], [-0.85, 0.65], [0.85, 0.65]].forEach(([x, z]) => { const l = X.box(0.12, 1.7, 0.12, frame); l.position.set(x, 0, z); filt.add(l); });
  X.tag(filt, "Ширхэгт (уутан) шүүлтүүр: бүтээгдэхүүнийг хийнээс ялгана; T гаралт шүүдрийн цэгээс дээгүүр байх ёстой");
  X.add(X.tube([[MX, 6.75, 0], [MX + 1.6, 7.0, -0.6], [2.95, 4.6, -1.35]], 0.22, "#8b95a1", { seg: 30 }));
  X.add(X.cyl(0.24, 0.3, 7.2, "#94a3b8", { m: 0.5 }), 6.55, 0, -2.95); X.tag(X.add(X.cyl(0.5, 0.5, 0.5, "#3b5b7a", { m: 0.4 }), 5.7, 0.3, -2.6), "Мөчлөгийн сэнс: хийн зарцуулалтыг тохируулна");
  const hmi = board(X, 2.9, 2.15, { px: 900, y: 0.95 }); X.add(hmi.g, 6.2, 0, -0.1, -0.45); X.tag(hmi.g, "Тээрмийн HMI");
  X.label("Динамик сепаратор", [MX + 2.0, 6.5, 1.0]); X.label("Бул ба ширээ", [MX + 1.6, 1.9, 2.2]); X.label("Халуун хий", [-5.2, 2.0, 0.6]); X.label("Шүүлтүүр", [3.8, 5.4, -0.4]);
  const lbl = X.label("", [MX, 7.6, 0.5], { cls: "big" });
  /* ---- дотоод эргэлтийн бөөмс ---- */
  const cl = cloud(X, NP), kd = new Uint8Array(NP), ag = new Float32Array(NP), an = new Float32Array(NP), Rp = rng(5);
  const CF = rgb("#eeeae4"), CC = rgb("#9a8d7e"), CE = rgb("#4a443d");
  /* ---- төлөв ---- */
  const ss = vrmOut(); let S, seed = newSeed(), Rv = rng(seed), emA = 0, tr = [], tm = null, tmP = null, spin = 0;
  const fresh = () => ({ run: false, trip: false, t: 0, Bl: 0, R45: 100, R90: 100, R212: 100, dp: 0, vib: 0, To: 20, Pm: 0, CL: 0, Qp: 0, h: 0, ext: 0, hi: 0, nT: 0, nP: 0, vibA: 0, al: 0 });
  const VK = ["Bl", "R45", "R90", "R212", "dp", "vib", "To", "Pm", "CL", "Qp", "h", "ext"], VK0 = ["Pm", "Qp", "dp", "vib", "vibA", "h", "CL", "ext"]; // VK0 — зогсолтод 0 руу унтрах хэмжигдэхүүн
  function solve() { vrmModel(q(), ss); }
  function setChart() {
    X.plotClear();
    if (P.ch === "psd") { X.chartCfg({ x: "lg d (d — мкм)", y: "Нэвтэрсэн, %", type: "line", xr: [0, 3.6], yr: [0, 100], series: [{ n: "Бүтээгдэхүүн (загвар)", c: "#2563eb" }, { n: "Сепараторын тэжээл", c: "#94a3b8" }], lines: [{ x: lgx(45), n: "45 мкм", c: "#16a34a" }, { x: lgx(90), n: "90 мкм", c: "#f59e0b" }] });
      X.plotSet(0, fPts(ss.pp)); const sp = new Array(NF); let s = 0, tot = 0; for (let i = 0; i < NF; i++) tot += ss.sf[i]; for (let j = NF - 1; j >= 0; j--) { s += ss.sf[j]; sp[j] = 100 * s / Math.max(1e-9, tot); } X.plotSet(1, fPts(sp)); return; }
    if (P.ch === "trend") { X.chartCfg({ x: "t, мин (процесс)", y: "утга", type: "line", xr: undefined, yr: undefined, lines: [{ y: 6.5, n: "Чичиргээ — дохиолол", c: "#e11d48" }], series: [{ n: "Чичиргээ, мм/с", c: "#e11d48" }, { n: "Δp, ×10 мбар", c: "#2563eb" }, { n: "T гаралт, ×10 °C", c: "#f59e0b" }] });
      [1, 2, 3].forEach((k, i) => X.plotSet(i, tr.map((p) => [p[0], p[k]]))); return; }
    X.chartCfg({ x: "lg d (d — мкм)", y: "T(d) — бүдүүн рүү, %", type: "both", xr: [0, 3.6], yr: [0, 100], series: [{ n: "Тромп (загвар)", c: "#0f766e" }, { n: "Тромп (хэмжсэн)", c: "#e11d48" }, { n: "Өмнөх хэмжилт", c: "#f59e0b" }], lines: [{ y: 50, n: "50 %", c: "#94a3b8" }] });
    const mp = []; for (let i = NF - 2; i >= 0; i--) if (XF[i] < 4000) mp.push([lgx(XF[i]), +(100 * trompT(XF[i], ss.d50, ss.a, ss.m)).toFixed(1)]);
    X.plotSet(0, mp); if (tm) X.plotSet(1, tm.pts); if (tmP) X.plotSet(2, tmP.pts);
  }
  const fPts = (pp) => { const o = []; for (let j = NF - 1; j >= 0; j--) if (FS[j] <= 4000) o.push([lgx(FS[j]), +pp[j].toFixed(2)]); return o; };
  /* ---- үйлдлүүд ---- */
  function runAct() {
    if (S.trip) { S.trip = false; S.hi = 0; X.note("Чичиргээний таслалтыг сэргээв — шалтгааныг (давхаргын зузаан, ус, даралт) засаад асаа"); }
    S.run = !S.run; X.act("run", { n: S.run ? "Тээрэм зогсоох" : "Тээрэм асаах", on: S.run }); if (S.run) X.step(1);
  }
  function tromp() {
    if (!S.run || S.t < 180) return X.note("Тээрэм тогтворжсоны дараа (≥ 3 мин) сепараторын 3 урсгалаас дээж авна", true);
    const r = rng(seed + 7919 * (++S.nT)), cum = (v) => { const o = new Array(NF); let s = 0, tot = 0; for (let i = 0; i < NF; i++) tot += v[i]; for (let j = NF - 1; j >= 0; j--) { s += v[j]; o[j] = clamp(100 * s / Math.max(1e-9, tot) + 0.8 * r.g(), 0, 100); } for (let j = NF - 2; j >= 0; j--) o[j] = Math.max(o[j], o[j + 1]); return o; };
    const fC = cum(ss.sf), cC = cum(ss.sc), pC = cum(ss.p);
    let nu = 0, de = 0; for (let j = 1; j < NF; j++) { const a = fC[j] - pC[j], b = cC[j] - pC[j]; nu += a * b; de += b * b; }
    const al = clamp(nu / Math.max(1e-9, de), 0.01, 0.999), pts = [], Tv = [];
    for (let i = 0; i < NF - 1; i++) { const fi = fC[i] - fC[i + 1], ci = cC[i] - cC[i + 1]; if (fi > 0.4 && XF[i] < 4000) { const T = clamp(al * ci / fi, 0, 1.2); pts.push([lgx(XF[i]), +(T * 100).toFixed(1)]); Tv.push([XF[i], T]); } }
    pts.sort((u, v) => u[0] - v[0]); Tv.sort((u, v) => u[0] - v[0]);
    const a = Math.min(...Tv.map((t) => t[1]).concat([1])), corr = (T) => (T - a) / Math.max(0.05, 1 - a);
    const at = (lev) => { for (let i = 1; i < Tv.length; i++) { const u = corr(Tv[i - 1][1]), w = corr(Tv[i][1]); if (u <= lev && w >= lev && w > u) return Math.exp(lerp(Math.log(Tv[i - 1][0]), Math.log(Tv[i][0]), (lev - u) / (w - u))); } return NaN; };
    const d50 = at(0.5), kap = at(0.25) / at(0.75);
    tmP = tm; tm = { pts, d50, a, kap, al };
    X.row([`Тромп #${S.nT}`, pn("sep", 110, 40, 200), pn("gas", 450, 300, 650), +fin(d50, 0).toFixed(1), +(a * 100).toFixed(1), +fin(kap, 0).toFixed(2), "—", `CL ${nf(al / (1 - al), 1)}`, "—"]);
    X.note(`Тромп: d₅₀ ≈ ${nf(d50, 1)} мкм, байпас a ≈ ${nf(a * 100, 1)} %, κ = d₂₅/d₇₅ ≈ ${nf(kap, 2)}, сепараторын тэжээлийн ${nf(al * 100, 0)} % буцна`);
    X.step(3); if (P.ch === "tromp") setChart();
  }
  function prod() {
    if (!S.run || S.t < 120) return X.note("Тээрэм ажиллаж, бүтээгдэхүүн шүүлтүүрээс гарч байх үед дээж авна", true);
    const r = rng(seed + 104729 * (++S.nP)), Mt = VMAT[mat()], Bl = S.Bl * (1 + 0.012 * r.g()), R45 = Math.max(0, S.R45 + 0.4 * r.g()), R90 = Math.max(0, S.R90 + 0.3 * r.g()), R212 = Math.max(0, S.R212 + 0.1 * r.g());
    const kwh = (S.Pm + ss.Pfan) / Math.max(1, S.Qp), tq = Mt.Bl ? `Блейн ${nf(Bl, 0)} см²/г, R45 ${nf(R45, 1)} %` : `R90 ${nf(R90, 1)} %, R212 ${nf(R212, 2)} %`;
    X.row(["Бүтээгдэхүүн", pn("sep", 110, 40, 200), pn("gas", 450, 300, 650), +fin(ss.d50, 0).toFixed(1), "—", "—", Mt.Bl ? +Bl.toFixed(0) : "—", Mt.Bl ? `R45 ${nf(R45, 1)}` : `R90 ${nf(R90, 1)}`, +kwh.toFixed(1)]);
    const fq = Mt.Bl ? clamp(1 - Math.max(0, Mt.Bl[0] - Bl, Bl - Mt.Bl[1]) / 400, 0, 1) * (R45 <= Mt.R45 ? 1 : 0.5) : clamp(1 - Math.max(0, Mt.R90[0] - R90, R90 - Mt.R90[1]) / 4, 0, 1) * (R212 <= Mt.R212 ? 1 : 0.5);
    const Tok = S.To >= (mat() === "raw" ? 80 : 90) && S.To <= Mt.Tmax, vok = S.vib <= 4.5;
    const sc = Math.round(40 * fq + 20 * (Tok ? 1 : 0) + 20 * clamp((6.5 - S.vib) / 2, 0, 1) + 20 * clamp((45 - kwh) / 15, 0, 1));
    X.result(`<b>${Mt.n}: ${tq}</b> (зорилт: ${Mt.tgt}). Бүтээмж ${nf(S.Qp, 0)} т/ц, тээрэм ${nf(S.Pm, 0)} кВт + сэнс ${nf(ss.Pfan, 0)} кВт → <b>${nf(kwh, 1)} кВт·ц/т</b>. ` +
      `T гаралт ${nf(S.To, 0)} °C${Tok ? "" : mat() === "raw" ? " (≥ 80 °C байх ёстой — чийг үлдэж шүүлтүүрт конденсац)" : S.To > Mt.Tmax ? " (хэт халуун — гипс дегидратжиж «хуурамч барьцалт»)" : " (бага — чийг үлдэнэ)"}, чичиргээ ${nf(S.vib, 1)} мм/с${vok ? "" : " (≥ 4.5 — тогтворгүй давхарга)"}, Δp ${nf(S.dp, 0)} мбар, эргэлтийн ачаалал ${nf(S.CL, 1)}. ` +
      `<br>Оноо ≈ <b>${sc}/100</b>.${fq < 0.8 ? (Mt.Bl ? (Bl < Mt.Bl[0] ? " Нарийн ширхэг хүрэлцэхгүй — сепараторын эргэлтийг өсгө эсвэл хийн зарцуулалтыг бууруул." : " Хэт нарийн — эргэлтийг бууруулж бүтээмжээ өсгө.") : (R90 > Mt.R90[1] ? " R90 их — сепараторын эргэлтийг өсгө." : " R90 бага — эрчим хүч илүү зарцуулж байна.")) : ""}`);
    X.step(4); X.step(5);
  }
  /* ---- HMI ---- */
  function drawHMI() {
    const Mt = VMAT[mat()], kwh = S.Qp > 1 ? (S.Pm + ss.Pfan) / S.Qp : 0;
    const L1 = [[`Тэжээл ${S.run ? nf(pn("feed", 150, 60, 260), 0) : 0} т/ц · бүтээгдэхүүн ${nf(S.Qp, 0)} т/ц`, "#e2e8f0"], [`Бул ${nf(pn("pr", 10, 6, 14), 1)} МПа → ${nf(ss.Fr / 1.6, 0)} кН/м² · давхарга ${nf(S.h, 0)} мм`, "#cbd5e1"],
      [`Тээрэм ${nf(S.Pm, 0)} кВт · ${nf(kwh, 1)} кВт·ц/т (сэнстэй)`, S.Pm > PMOT ? "#f87171" : "#fde68a"], [`Δp ${nf(S.dp, 0)} мбар · эргэлтийн ачаалал ${nf(S.CL, 1)}`, S.dp > 75 ? "#f87171" : "#cbd5e1"],
      [`T оролт ${nf(pn("tin", 130, 90, 350), 0)} °C → гаралт ${nf(S.To, 0)} °C`, S.To > Mt.Tmax || (S.run && S.To < 80) ? "#f87171" : "#7dffb2"], [Mt.Bl ? `Блейн ≈ ${nf(S.Bl, 0)} см²/г · R45 ≈ ${nf(S.R45, 1)} %` : `R90 ≈ ${nf(S.R90, 1)} % · R212 ≈ ${nf(S.R212, 2)} %`, "#93c5fd"]];
    if (!drawKey(hmi.scr, `${L1.map((l) => l[0]).join("|")}|${S.run}|${S.trip}|${nf(S.vibA, 1)}`)) return;
    hmi.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "БОСОО БУЛТ ТЭЭРЭМ — HMI", 22, 34, { f: F(28, 800), c: "#93c5fd", mw: W * 0.6 }); txt(c, S.trip ? "ТАСАРСАН" : S.run ? "АЖИЛЛАЖ БАЙНА" : "ЗОГСОЛТ", W - 22, 34, { f: F(24, 800), c: S.trip ? "#f87171" : S.run ? "#fbbf24" : "#94a3b8", a: "right", mw: W * 0.35 });
      L1.forEach(([s, col], i) => txt(c, s, 24, 88 + i * 44, { f: F(25, 700), c: col, mw: W - 48 }));
      const y0 = 88 + L1.length * 44 + 4, v = S.vibA; txt(c, `Чичиргээ ${nf(v, 1)} мм/с`, 24, y0 + 16, { f: F(24, 700), c: "#cbd5e1", mw: 250 });
      bar(c, 290, y0, W - 314, 30, v / 10, v > 6.5 ? "#ef4444" : v > 4.5 ? "#f59e0b" : "#22c55e");
      c.fillStyle = "#f8fafc"; [4.5, 6.5].forEach((m) => c.fillRect(290 + (W - 314) * m / 10 - 1, y0 - 4, 3, 38));
    });
  }
  /* ---- дүрслэл ---- */
  const g5 = gate(5);
  function particles(dt) {
    const run = S.run, CLv = Math.max(0.5, S.CL), pFine = 1 / (1 + CLv) * 2.2, pExt = clamp(S.ext / Math.max(1, (S.CL + 1) * pn("feed", 150, 60, 260)), 0, 0.3);
    if (run) { emA += dt * (lo ? 220 : 520) * clamp(S.Qp / 140, 0.3, 1.4); }
    while (emA >= 1) { emA -= 1; let i = -1; for (let k = 0; k < NP; k++) if (!kd[k]) { i = k; break; } if (i < 0) { emA = 0; break; }
      const r = Rp(); kd[i] = r < pExt ? 3 : r < pExt + pFine ? 1 : 2; ag[i] = 0; an[i] = Rp() < 0.7 ? (Rp() - 0.5) * 1.8 : Rp() * TAU; }
    const sw = 0.6 + pn("sep", 110, 40, 200) / 120;
    for (let i = 0; i < NP; i++) {
      const k = kd[i]; if (!k) { cl.hide(i); continue; }
      ag[i] += dt; let x, y, r, sz, c;
      if (k === 1) { const u = ag[i] / 2.6; if (u >= 1) { kd[i] = 0; cl.hide(i); continue; } r = u < 0.75 ? lerp(1.8, 0.95, ease(u / 0.75)) : lerp(0.95, 0.15, (u - 0.75) / 0.25); y = 1.05 + u * 6.0; an[i] += dt * sw * (u > 0.7 ? 3 : 1); sz = 0.035; c = CF; }
      else if (k === 2) { const u = ag[i] / 3.0; if (u >= 1) { kd[i] = 0; cl.hide(i); continue; } if (u < 0.5) { r = lerp(1.8, 1.15, u / 0.5); y = 1.05 + 3.7 * ease(u / 0.5); } else { r = lerp(1.15, 0.5, (u - 0.5) / 0.5); y = 4.75 - 3.7 * ease((u - 0.5) / 0.5); } an[i] += dt * 0.8; sz = 0.06; c = CC; }
      else { const u = ag[i] / 0.9; if (u >= 1) { kd[i] = 0; cl.hide(i); continue; } r = 1.85; y = 1.05 - u * 0.9; sz = 0.08; c = CE; }
      x = MX + Math.sin(an[i]) * r; cl.set(i, x, y, Math.cos(an[i]) * r, sz, c, 0.95);
    }
    cl.flush(dt);
  }
  function place(dt, t) {
    if (S.run) { spin += dt; tg.rotation.y += dt * 1.4; cage.rotation.y += dt * Math.min(9, pn("sep", 110, 40, 200) / 18); rollers.forEach((R) => (R.ty.rotation.y -= dt * 2.4)); }
    rollers.forEach((R, i) => (R.rg.position.y = R.y0 + (S.run ? S.vibA * 0.005 * Math.sin(t * 19 + i * 2.1) : 0) + (S.h - 100) * 0.0015));
    dam.position.y = 0.2 + pn("dam", 100, 60, 140) * 0.0012; dam.scale.set(1, 1, 0.6 + pn("dam", 100, 60, 140) / 120);
    ductM.emissiveIntensity = S.run ? clamp((pn("tin", 130, 90, 350) - 90) / 260, 0, 1) * 0.9 : 0;
  }

  const I = {
    title: "Цемент нунтаглах: босоо булт тээрэм ба динамик сепараторын битүү мөчлөг — Тромпын муруй, нарийн ширхэг, чичиргээ, хатаалт",
    goal: "Босоо булт тээрмийн <b>булны даралт, хийн зарцуулалт, сепараторын эргэлт, тэжээл, хаалтын цагираг, усан шүршилт, халуун хийн T</b>-г тохируулж бүтээгдэхүүний <b>нарийн ширхэг</b> (Блейн, R45 / R90)-ийг зорилтод оруулах; " +
      "сепараторын 3 урсгалаас дээж авч <b>Тромпын муруй</b>, d₅₀, байпас, хурц байдал κ-г тооцох; давхаргын зузаан ба чичиргээг тогтвортой барих; хатаах дулааны балансаар <b>T гаралт</b>-ыг хянах; кВт·ц/т-ыг бууруулах.",
    kit: ["Босоо булт тээрэм: ширээ Ø3.2 м-ийн масштабтай загвар, 3 бул, гидравлик систем, хошуун цагираг (сургалтын)", "Динамик сепаратор (тор ротор Ø3.0 × 1.8 м)", "Халуун хийн үүсгэгч, мөчлөгийн сэнс, уутан шүүлтүүр",
      "Шанагат элеватор (гадаад эргэлт)", "Чичиргээ, Δp, T мэдрэгч", "Лазер ширхэглэл анализатор (дээж), Блейн/шигшүүрийн үр дүн"],
    theory: "<p><b>Давхаргын нунтаглалт:</b> бул ширээн дээрх материалын давхаргыг (h ≈ 50–120 мм) шахна; хувийн нунтаглах хүч F/(D·W) ≈ 700–1200 кН/м². Чадал P ≈ n<sub>бул</sub>·μ·F·v, μ ~ √(2h/D) — <b>даралт × давхаргын зузаан</b> өсөхөд өснө. " +
      "Нэг удаагийн дамжилтын энерги E<sub>p</sub> = P/M<sub>ширээ</sub>; эргэлтийн ачаалал их бол материал олон удаа (10–20) булны доогуур орно.</p>" +
      "<p><b>Сепаратор:</b> тор роторын захад төвөөс зугтах хүч ба хийн радиаль чирэлт тэнцэх хэмжээ <b>d₅₀ = k·√(18·μ·v<sub>r</sub>/(ρ<sub>p</sub>·ω²·r))</b>, v<sub>r</sub> = Q<sub>хий</sub>/(π·D·H). Эргэлт өсөхөд d₅₀ буурч, хий ихсэхэд өснө. " +
      "Тромпын муруй T(d) = a + (1 − a)/(1 + (d₅₀/d)<sup>m</sup>), a — байпас (тоосжилт кг/м³ өсөхөд ихэснэ), κ = d₂₅/d₇₅. Хэмжилтээр: α = Σ(f − p)(c − p)/Σ(c − p)², T(d<sub>i</sub>) = α·c<sub>i</sub>/f<sub>i</sub>.</p>" +
      "<p><b>Нарийн ширхэг:</b> Блейн ≈ k·Σ w<sub>i</sub>·6/(ρ·d<sub>i</sub>); R45, R90 — шигшүүрийн үлдэгдэл. <b>Δp</b> = ζ·ρv²/2 (хошуу) + k·тоосжилт — Δp өсөх нь тээрэм хэт ачаалагдаж буйн дохио. " +
      "<b>Чичиргээ</b>: давхарга нимгэн (h ↓) эсвэл хэт нарийн, хуурай давхарга (хий шингэрэлт) — усан шүршилт давхаргыг тогтворжуулна; хэт зузаан давхарга ч булыг «үсрүүлнэ».</p>" +
      "<p><b>Хатаах баланс:</b> ṁ<sub>хий</sub>·c<sub>p</sub>·(T<sub>оролт</sub> − T<sub>гаралт</sub>) + 0.85·P<sub>тээрэм</sub> = W<sub>ус</sub>·(2501 + 1.88·T − 84) + F·c<sub>м</sub>·(T − 20) + алдагдал. Цементэд T<sub>гаралт</sub> ≤ 110 °C (гипс дегидратжих), түүхий холимогт ≥ 80 °C. Бүх коэффициент — сургалтын утга.</p>",
    safety: "Тээрэм, сепаратор эргэж байхад үзлэгийн нүх нээхгүй; халуун хий (≤ 350 °C), CO — хийн шинжилгээ, зөвшөөрлийн хуудастай орно. Булыг өргөж засварлахдаа гидравликийн даралтыг бүрэн сулруулж механик түгжээ тавина. " +
      "Цемент, клинкерийн тоос шүлтлэг — FFP3 маск, нүдний шил; шүүлтүүрийн уутны гэмтэл тоос ялгаруулна. Чичиргээний таслалтыг шалтгааныг арилгалгүйгээр дахин асаахгүй.",
    steps: ["Материал ба тэжээл, даралт, хий, сепараторын эргэлтийг тохируулна", "Тээрмийг асааж Δp, чичиргээ, давхаргын зузааныг тогтворжуулна", "Хатаах хийн T-г тохируулж T гаралтыг цонхонд оруулна",
      "Сепараторын 3 урсгалаас дээж авч Тромпын муруй байгуулна", "Бүтээгдэхүүний нарийн ширхгийг шалгана", "Зорилтод хүрсэн горимыг кВт·ц/т-аар дүгнэнэ"],
    params: [
      { k: "mat", n: "Материал", opts: Object.entries(VMAT).map(([k, v]) => [k, v.n]), v: "clk" },
      { k: "feed", n: "Шинэ тэжээл", u: "т/ц", min: 60, max: 260, step: 5, v: 150 },
      { k: "pr", n: "Булны гидравлик даралт", u: "МПа", min: 6, max: 14, step: 0.5, v: 10 },
      { k: "gas", n: "Хийн зарцуулалт", u: "×10³ м³/ц", min: 300, max: 650, step: 10, v: 450 },
      { k: "sep", n: "Сепараторын эргэлт", u: "эрг/мин", min: 40, max: 200, step: 2, v: 110 },
      { k: "dam", n: "Хаалтын цагирагийн өндөр", u: "мм", min: 60, max: 140, step: 5, v: 100 },
      { k: "wat", n: "Усан шүршилт", u: "% тэжээлд", min: 0, max: 4, step: 0.1, v: 1.5 },
      { k: "tin", n: "Халуун хийн T (оролт)", u: "°C", min: 90, max: 350, step: 5, v: 130 },
      { k: "spd", n: "Хурдасгал", opts: [[5, "1 с = 5 с"], [20, "1 с = 20 с"], [60, "1 с = 1 мин"]], v: 20 },
      { k: "ch", n: "График", opts: [["tromp", "Тромпын муруй"], ["psd", "Ширхэглэл"], ["trend", "Чиг хандлага"]], v: "tromp" },
    ],
    actions: [{ k: "run", n: "Тээрэм асаах", pri: true, icon: "play" }, { k: "trom", n: "Сепараторын дээж (Тромп)", icon: "search" }, { k: "prod", n: "Бүтээгдэхүүн шинжлэх", icon: "check" }],
    chart: { x: "lg d (d — мкм)", y: "T(d), %", type: "both", series: [{ n: "Тромп (загвар)", c: "#0f766e" }, { n: "Тромп (хэмжсэн)", c: "#e11d48" }, { n: "Өмнөх", c: "#f59e0b" }] },
    cols: ["Дээж", "n, эрг/мин", "Хий, ×10³ м³/ц", "d₅₀, мкм", "Байпас, %", "κ", "Блейн, см²/г", "R45/R90 · CL", "кВт·ц/т"],
    view: { pos: [0.6, 6.4, 17.5], target: [0.0, 3.2, 0] },
    reset() { S = fresh(); seed = newSeed(); Rv = rng(seed); tr = []; tm = tmP = null; emA = 0; kd.fill(0); cl.clear(); ss.warm = false; solve(); X.result(null); X.act("run", { n: "Тээрэм асаах", on: false }); setChart(); place(0, 0); drawHMI(); },
    onParam(k) {
      if (k === "ch") return setChart(); if (k === "spd") return;
      solve(); if (k === "tin" || k === "gas") X.step(2); if (k === "mat") X.step(0);
      if (P.ch !== "trend") setChart(); drawHMI();
    },
    onAction(k) { if (k === "run") runAct(); else if (k === "trom") tromp(); else if (k === "prod") prod(); },
    tick(dt, t) {
      dt = Math.min(dt, 0.05); const dtp = dt * num(P.spd, 20, 5, 60), kf = 1 - Math.exp(-dtp / TAU_P);
      if (S.run) {
        S.t += dtp; for (let i = 0; i < VK.length; i++) { const k = VK[i]; S[k] += (fin(ss[k], 0) - S[k]) * kf; }
        S.vibA = Math.max(0, S.vib * (1 + 0.08 * Rv.g()));
        if (S.vib > 10) { S.hi += dtp; if (S.hi > 20) { S.run = false; S.trip = true; S.hi = 0; X.act("run", { n: "Тээрэм асаах", on: false }); X.note(`Чичиргээ ${nf(S.vib, 1)} мм/с > 10 — хамгаалалт тээрмийг таслав`, true); } } else S.hi = Math.max(0, S.hi - dtp);
        const al = S.vib > 6.5 ? 2 : S.dp > 75 ? 3 : S.Pm > PMOT ? 4 : 0;
        if (al && al !== S.al) X.note(al === 2 ? "Чичиргээ өндөр (> 6.5 мм/с) — давхаргын зузаан, усан шүршилт, даралтыг шалга" : al === 3 ? "Δp өндөр — тээрэм хэт ачаалагдаж байна (тэжээлийг бууруул эсвэл хий нэм)" : "Тээрмийн хөдөлгүүр хэт ачаалалтай", true);
        S.al = al;
        const last = tr.length ? tr[tr.length - 1][0] : -1, tmin = S.t / 60; if (tmin - last >= 0.25) { tr.push([+tmin.toFixed(2), +S.vibA.toFixed(2), +(S.dp / 10).toFixed(2), +(S.To / 10).toFixed(2)]); if (tr.length > 240) tr.shift(); if (P.ch === "trend") setChart(); }
      } else { const kc = 1 - Math.exp(-dtp / 30); for (let i = 0; i < VK0.length; i++) S[VK0[i]] *= 1 - kc; S.To += (20 - S.To) * (1 - Math.exp(-dtp / 600)); }
      place(dt, t); particles(dt); if (g5(dt)) drawHMI();
      setL(lbl, S.trip ? "Таслагдсан" : S.run ? `${nf(S.Qp, 0)} т/ц · ${nf(S.vibA, 1)} мм/с` : "Зогсолт");
    },
    read() {
      const Mt = VMAT[mat()];
      return [["Бүтээмж (бүтээгдэхүүн)", nf(S.Qp, 0), "т/ц"], ["Эргэлтийн ачаалал (дотоод)", nf(S.CL, 1)], ["Гадаад эргэлт (элеватор)", nf(S.ext, 0), "т/ц"], ["Давхаргын зузаан", nf(S.h, 0), "мм"],
        ["Хувийн нунтаглах хүч", nf(ss.Fr / 1.6, 0), "кН/м²"], ["Тээрмийн чадал", nf(S.Pm, 0), "кВт"], ["Сэнсний чадал", nf(ss.Pfan, 0), "кВт"], ["Хошууны хийн хурд", nf(ss.vn, 1), "м/с"],
        ["Сепаратор d₅₀ (загвар) / байпас", `${nf(ss.d50, 1)} мкм / ${nf(ss.a * 100, 1)} %`], ["Тоосжилт", nf(ss.dust, 2), "кг/м³"], ["Δp тээрэм", nf(S.dp, 0), "мбар"], ["Чичиргээ", nf(S.vibA, 1), "мм/с"],
        ["T гаралт", nf(S.To, 0), "°C"], ["Ууршуулах ус", nf(ss.Wv, 1), "т/ц"], Mt.Bl ? ["Блейн / R45", `${nf(S.Bl, 0)} см²/г / ${nf(S.R45, 1)} %`] : ["R90 / R212", `${nf(S.R90, 1)} / ${nf(S.R212, 2)}`, "%"]];
    },
    busy: () => S.run,
    snap: () => ({ s: S, tr: tr.slice(-200), tm, tmP, seed }),
    load(o) {
      if (!o || typeof o !== "object" || !o.s) return;
      S = san(o.s, fresh()); VK.concat(["vibA"]).forEach((k) => (S[k] = clamp(S[k], 0, k === "Bl" ? 2e4 : k === "Pm" ? 2e4 : 5e3))); S.t = clamp(S.t, 0, 1e8); S.hi = clamp(S.hi, 0, 100); S.nT = clamp(S.nT | 0, 0, 1e6); S.nP = clamp(S.nP | 0, 0, 1e6); S.al = clamp(S.al | 0, 0, 4); S.To = clamp(S.To, -50, 500);
      tr = (Array.isArray(o.tr) ? o.tr.slice(-200) : []).filter(Array.isArray).map((p) => [num(p[0], 0, 0, 1e7), num(p[1], 0, 0, 100), num(p[2], 0, 0, 100), num(p[3], 0, 0, 100)]);
      const tmS = (v) => (v && typeof v === "object" ? { pts: ptsArr(v.pts, NF, [-1, 5], [0, 150]), d50: num(v.d50, 0, 0, 1e4), a: num(v.a, 0, 0, 1), kap: num(v.kap, 0, 0, 5), al: num(v.al, 0, 0, 1) } : null);
      tm = tmS(o.tm); tmP = tmS(o.tmP);
      const sd = (o.seed >>> 0) || 1; if (sd !== seed) { seed = sd; Rv = rng(seed); }
      X.act("run", { n: S.run ? "Тээрэм зогсоох" : "Тээрэм асаах", on: S.run }); if (!ss.warm) solve(); setChart(); drawHMI();
    },
    dispose() { gT.dispose(); ductM.dispose(); tabM.dispose(); },
  };
  shadow(hg); shadow(tg); return I;
};

/* ======================= screen — хоёр тавцант доргиурт шигшүүр ======================= */
M.screen = (X) => {
  const P = X.p, lo = LOW(), NPt = lo ? 160 : 320, CXs = -0.4, CYs = 2.75, LV = 7.0, WV = 2.2, KV = LV / SL;   // дэлгэцийн масштаб: 6 м → 7 дм
  const pn = (k, d, a, b) => num(P[k], d, a, b), A1S = [22.4, 16, 11.2, 8], A2S = [8, 5.6, 4, 2.8, 2];
  const a1 = () => { const v = +P.a1; return A1S.includes(v) ? v : 16; }, a2 = () => { const v = +P.a2; return A2S.includes(v) && v < a1() ? v : Math.min(4, a1() / 2); };
  const q = (b1, b2) => ({ f: pn("f", 16, 12, 25), A: pn("A", 4, 2, 6), inc: pn("inc", 18, 10, 25), a1: a1(), a2: a2(), media: P.media === "pu" ? "pu" : "wire", Q: pn("Q", 200, 50, 350), moist: pn("moist", 2, 0, 8), src: P.src === "nat" ? "nat" : "crushed", b1, b2 });
  /* ---- 3D ---- */
  const frame = X.mat("#3f4a56", { m: 0.55, r: 0.45 }), steel = X.mat("#9aa3ad", { m: 0.8, r: 0.3 }), boxM = X.mat("#4f6d8a", { m: 0.4, r: 0.5 }), dk = X.mat("#262c33", { m: 0.5, r: 0.5 });
  const glassSide = own(X, "#7aa2c7", { op: 0.16, side: true });
  const meshTex = (rw) => { const [cv, c] = canvas(64, 64); c.clearRect(0, 0, 64, 64); c.fillStyle = "#cfd5dc"; const t = Math.max(3, Math.round(64 * rw)); c.fillRect(0, 0, 64, t); c.fillRect(0, 0, t, 64); const tx = ctex(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; return tx; };
  let mt1 = meshTex(0.2), mt2 = meshTex(0.2);
  const dm1 = new T.MeshStandardMaterial({ map: mt1, transparent: true, alphaTest: 0.4, side: T.DoubleSide, metalness: 0.6, roughness: 0.4 }), dm2 = dm1.clone(); dm2.map = mt2;
  const sg = new T.Group(); X.add(sg, CXs, CYs, 0); const box = new T.Group(); sg.add(box);
  const d1 = new T.Mesh(new T.PlaneGeometry(LV, WV), dm1); d1.rotation.x = -Math.PI / 2; d1.position.y = 0.55; box.add(d1);
  const d2 = new T.Mesh(new T.PlaneGeometry(LV, WV), dm2); d2.rotation.x = -Math.PI / 2; box.add(d2);
  X.tag(d1, "Дээд тавцан (a₁): бүдүүн фракцыг тусгаарлана"); X.tag(d2, "Доод тавцан (a₂): дунд ба нарийн фракцыг ялгана");
  const back = new T.Mesh(new T.BoxGeometry(LV + 0.2, 1.3, 0.06), boxM); back.position.set(0, 0.35, -WV / 2 - 0.03); box.add(back);
  const front = new T.Mesh(new T.BoxGeometry(LV + 0.2, 1.3, 0.06), glassSide); front.position.set(0, 0.35, WV / 2 + 0.03); box.add(front);
  [[0, 1.0], [-LV / 2, 0.35], [LV / 2 - 0.4, 1.0]].forEach(([x, y]) => { const b = X.cyl(0.07, 0.07, WV + 0.3, frame); b.rotation.x = Math.PI / 2; b.position.set(x, y, -(WV + 0.3) / 2); box.add(b); });
  [-1, 1].forEach((s) => { const fr = new T.Mesh(new T.BoxGeometry(LV + 0.2, 0.12, 0.08), frame); fr.position.set(0, -0.3, s * (WV / 2 + 0.04)); box.add(fr); });
  const exc = new T.Group(); exc.position.set(-0.2, 1.05, 0); box.add(exc); const es = X.cyl(0.09, 0.09, WV + 0.9, steel); es.rotation.x = Math.PI / 2; es.position.z = -(WV + 0.9) / 2; exc.add(es);
  [-1, 1].forEach((s) => { const half = new T.Mesh(new T.CylinderGeometry(0.38, 0.38, 0.12, 20, 1, false, 0, Math.PI), X.mat("#b45309", { m: 0.5 })); half.rotation.x = Math.PI / 2; half.position.z = s * (WV / 2 + 0.35); exc.add(half); });
  X.tag(exc, "Эксцентрик (дисбаланс) гол: m·e = M·A — тойрог хөдөлгөөн үүсгэнэ");
  const motS = X.add(X.rbox(0.9, 0.75, 0.8, 0.08, "#3b5b7a", { m: 0.4 }), CXs - 0.2, 0, -2.6); X.tag(motS, "Хөтлөгч хөдөлгүүр + карданы гол");
  const feedCh = new T.Mesh(new T.BoxGeometry(0.9, 0.06, WV), steel); feedCh.position.set(-LV / 2 - 0.2, 1.05, 0); feedCh.rotation.z = 0.5; box.add(feedCh);
  // пүрш (нэг удаа үүсгэсэн мушгиа), тулгуур
  const hel = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU * 5; hel.push(new T.Vector3(Math.cos(a) * 0.16, i / 64 * 0.55, Math.sin(a) * 0.16)); }
  const springG = new T.TubeGeometry(new T.CatmullRomCurve3(hel), 128, 0.03, 6, false), sprM = X.mat("#16a34a", { m: 0.6, r: 0.35 });
  const SPX = [-LV / 2 + 0.6, LV / 2 - 0.6], springs = [], posts = [];
  SPX.forEach((x) => [-1, 1].forEach((s) => { const sp = new T.Mesh(springG, sprM); X.g.add(sp); springs.push({ m: sp, x, z: s * (WV / 2 + 0.25) }); const po = X.box(0.3, 1, 0.3, frame); X.g.add(po); posts.push(po); }));
  X.tag(springs[0].m, `Тусгаарлах пүрш: хэлбэлзлийн өөрийн давтамж ≈ ${FN} Гц — ажлын давтамжаас хол (суурьт дамжих хүч бага)`);
  // тэжээлийн тууз, 3 бүтээгдэхүүний тууз, доод юүлүүр
  const bT = beltTex(); bT.repeat.set(1, 5); bT.rotation = Math.PI / 2; const beltM = own(X, "#ffffff", { r: 0.85, map: bT });
  const fbelt = new T.Mesh(new T.BoxGeometry(3.8, 0.06, 0.8), beltM); X.g.add(fbelt);
  const PB = [{ x: 4.35, y: 0.75 }, { x: 3.25, y: 0.55 }, { x: CXs, y: 0.35 }];
  const pbelts = PB.map((b) => { const m = new T.Mesh(new T.BoxGeometry(0.75, 0.06, 4.2), beltM); X.add(m, b.x, b.y, 1.0); const fr = X.box(0.85, b.y, 0.15, frame); X.add(fr, b.x, 0, 2.9); X.add(X.box(0.85, b.y, 0.15, frame), b.x, 0, -0.9); return m; });
  const hop = new T.Mesh(new T.CylinderGeometry(2.6, 0.5, 1.0, 4, 1, true), X.mat("#64748b", { m: 0.4, side: 2 })); hop.rotation.y = Math.PI / 4; hop.scale.set(1.3, 1, 0.55); X.add(hop, CXs, 1.0, 0.05);
  X.tag(hop, "Доод тавцангийн нэвтэрсэн (0/a₂) юүлүүр");
  const lbls = PB.map((b) => X.label("", [b.x, b.y + 0.35, 3.0]));
  const hmi = board(X, 2.7, 2.05, { px: 900, y: 0.95 }); X.add(hmi.g, 6.55, 0, -1.7, -0.5); X.tag(hmi.g, "Шигшүүрийн удирдлага: давтамж хувиргагч, хэлбэлзлийн мэдрэгч");
  const lblS = X.label("", [CXs - 2.6, CYs + 2.6, 1.2], { cls: "big" });
  X.label("Тэжээл", [-6.2, 4.9, 0.4]);
  /* ---- ширхэг (InstancedMesh, хэмжээний ангиар) ---- */
  const pM = own(X, "#ffffff", { r: 0.9, flat: true }), pm = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), pM, NPt); pm.frustumCulled = false; X.g.add(pm);
  const pS = new Uint8Array(NPt), pC = new Uint8Array(NPt), pX = new Float32Array(NPt), pY = new Float32Array(NPt), pZ = new Float32Array(NPt), pV = new Float32Array(NPt), pPh = new Float32Array(NPt), pB = new Uint8Array(NPt);
  const Rp = rng(17), cc = new T.Color(), dmy = new T.Object3D();
  for (let i = 0; i < NPt; i++) { cc.set("#8f8780"); cc.offsetHSL(0, 0, (Rp() - 0.5) * 0.18); cc.convertSRGBToLinear(); pm.setColorAt(i, cc); }
  const lam1 = new Float64Array(NC), lam2 = new Float64Array(NC), cumF = new Float64Array(NC);
  /* ---- төлөв ---- */
  const kn = {}, sm = scOut();
  let S, seed = newSeed(), spA = 0, effPts = [[], []], phs = 0, kq = "";
  const fresh = () => ({ run: false, h: 0, b1: 0, b2: 0, tons: [0, 0, 0], ns: 0, clean: 0, al: 0 });
  function solve() {
    const k = `${pn("f", 16, 12, 25)}|${pn("A", 4, 2, 6)}|${pn("inc", 18, 10, 25)}`; if (k !== kq) { kinem(pn("f", 16, 12, 25), pn("A", 4, 2, 6), pn("inc", 18, 10, 25), kn); kq = k; }
    screenModel(q(S.b1, S.b2), kn, sm);
    const v = Math.max(0.03, kn.v * 0.8), im = 0.6 * (kn.K > 1.02 ? kn.imp : 4) / v, stK = clamp((kn.K - 1.2) / 2.3, 0.05, 1);
    for (let i = 0; i < NC; i++) { lam1[i] = im * stK * 0.7 * sm.d1.pg[i] * (1 - S.b1); lam2[i] = im * stK * 0.7 * sm.d2.pg[i] * (1 - S.b2); }
    let c = 0; const tot = sm.Qf || 1; for (let i = 0; i < NC; i++) { c += sm.f[i] / tot; cumF[i] = c; }
  }
  function setGeo() {
    const inc = pn("inc", 18, 10, 25) * D2R; sg.rotation.z = -inc;
    const ca = Math.cos(inc), sa = Math.sin(inc);
    springs.forEach((s, i) => { const lx = s.x, ly = -0.35, wx = CXs + lx * ca + ly * sa, wy = CYs - lx * sa + ly * ca; s.m.position.set(wx, wy - 0.6, s.z); posts[i].position.set(wx, 0, s.z); posts[i].scale.y = Math.max(0.2, wy - 0.6); });
    const hx = CXs - (LV / 2 + 0.4) * ca, hy = CYs + (LV / 2 + 0.4) * sa + 1.0; fbelt.position.set(hx - 1.85, hy + 0.35, 0); fbelt.rotation.z = -0.12;
    const m1 = a1(), m2 = a2(), w1 = wireOf(m1, P.media), w2 = wireOf(m2, P.media);
    mt1.dispose(); mt2.dispose(); mt1 = meshTex(w1 / (m1 + w1)); mt2 = meshTex(w2 / (m2 + w2)); dm1.map = mt1; dm2.map = mt2; dm1.needsUpdate = dm2.needsUpdate = true;
    const c1 = (m1 + w1) * 0.012 * 2.2, c2 = (m2 + w2) * 0.012 * 3.2; mt1.repeat.set(LV / c1, WV / c1); mt2.repeat.set(LV / c2, WV / c2);
    const lab = [`${m1}/31.5`, `${m2}/${m1}`, `0/${m2}`]; lbls.forEach((l, i) => setL(l, lab[i]));
  }
  function deckCol() { const pu = P.media === "pu"; [[dm1, S.b1], [dm2, S.b2]].forEach(([m, b]) => m.color.copy(X.col(pu ? "#c96f2b" : "#e5e7eb")).lerp(X.col("#6b4f35"), clamp(b * 1.2, 0, 0.9))); }
  function setChart() {
    X.plotClear();
    if (P.ch === "psd") {
      X.chartCfg({ x: "lg d (d — мм)", y: "Нэвтэрсэн, %", type: "line", xr: [-1.2, 1.6], yr: [0, 100], series: [{ n: "Тэжээл", c: "#94a3b8" }, { n: "Дээд бүтээгдэхүүн", c: "#7c2d12" }, { n: "Дунд", c: "#2563eb" }, { n: "Доод (нэвтэрсэн)", c: "#16a34a" }], lines: [{ x: lgx(a1()), n: "a₁", c: "#7c2d12" }, { x: lgx(a2()), n: "a₂", c: "#2563eb" }] });
      [sm.f, sm.O1, sm.O2, sm.U].forEach((v, k) => { let s = 0; for (let i = 0; i < NC; i++) s += v[i]; const pp = new Array(NC); let a = 0; for (let j = NC - 1; j >= 0; j--) { a += v[j]; pp[j] = 100 * a / Math.max(1e-9, s); } X.plotSet(k, passPts(pp).filter((p) => p[0] <= 1.6)); });
      return;
    }
    if (P.ch === "gaud") {
      X.chartCfg({ x: "d/a", y: "p — нэг оролдлогод нэвтрэх, %", type: "line", xr: [0, 1], yr: [0, 70], lines: [], series: [{ n: `Дээд тавцан (a = ${a1()} мм)`, c: "#7c2d12" }, { n: `Доод тавцан (a = ${a2()} мм)`, c: "#2563eb" }] });
      [[a1(), sm.d1], [a2(), sm.d2]].forEach(([a, d], k) => { const pts = []; for (let r = 0; r <= 1.0001; r += 0.05) { const dd = r * a, p = dd < d.aeff ? Math.pow((d.aeff - dd) / (a + d.w), 2) : 0; pts.push([+r.toFixed(2), +(p * 100).toFixed(2)]); } X.plotSet(k, pts); });
      return;
    }
    X.chartCfg({ x: "Тэжээл Q, т/ц", y: "Доод ангийн авалт E, %", type: "both", xr: [40, 360], yr: [50, 100], lines: [{ y: 90, n: "90 %", c: "#94a3b8" }], series: [{ n: "E дээд тавцан (загвар)", c: "#7c2d12" }, { n: "E доод тавцан (загвар)", c: "#2563eb" }, { n: "Хэмжсэн (доод)", c: "#e11d48" }] });
    const o2 = scOut(), c1 = [], c2 = []; for (let Qv = 50; Qv <= 350; Qv += 50) { const qq = q(S.b1, S.b2); qq.Q = Qv; screenModel(qq, kn, o2); c1.push([Qv, +o2.d1.E.toFixed(1)]); c2.push([Qv, +o2.d2.E.toFixed(1)]); }
    screenModel(q(S.b1, S.b2), kn, sm); X.plotSet(0, c1); X.plotSet(1, c2); X.plotSet(2, effPts[1]);
  }
  /* ---- үйлдлүүд ---- */
  function runAct() { S.run = !S.run; X.act("run", { n: S.run ? "Тэжээл зогсоох" : "Шигшүүр + тэжээл асаах", on: S.run }); if (S.run) X.step(1); }
  function sample() {
    if (!S.run || S.tons[0] + S.tons[1] + S.tons[2] < 5) return X.note("Шигшүүр ажиллаж бүтээгдэхүүн гарсны дараа 3 туузнаас дээж авна", true);
    const r = rng(seed + 7919 * (++S.ns)), Qs = [sm.Q1, sm.Q2, sm.Q3].map((v) => v * (1 + 0.012 * r.g())), Qt = Qs[0] + Qs[1] + Qs[2];
    const mis = [sm.m1, sm.m2, 0].map((v) => Math.max(0, v * (1 + 0.05 * r.g()) + 0.2 * r.g()));
    const nm = [`${a1()}/31.5 (дээд)`, `${a2()}/${a1()} (дунд)`, `0/${a2()} (доод)`];
    for (let k = 0; k < 3; k++) X.row([nm[k], +Qs[k].toFixed(1), +(100 * Qs[k] / Qt).toFixed(1), k < 2 ? +mis[k].toFixed(1) : "—", k === 0 ? +sm.d1.E.toFixed(1) : k === 1 ? +sm.d2.E.toFixed(1) : "—", k === 0 ? `${nf(sm.d1.hF, 0)}/${nf(sm.d1.hD, 0)}` : k === 1 ? `${nf(sm.d2.hF, 0)}/${nf(sm.d2.hD, 0)}` : "—", +kn.K.toFixed(2)]);
    X.row(["Баланс (жинлүүр)", +Qt.toFixed(1), +(100 * Qt / sm.Qf).toFixed(1), "—", "—", "—", `тэжээл ${nf(sm.Qf, 0)}`]);
    effPts[0].push([+sm.Qf.toFixed(0), +sm.d1.E.toFixed(1)]); effPts[1].push([+sm.Qf.toFixed(0), +(sm.d2.E * (1 + 0.01 * r.g())).toFixed(1)]); effPts.forEach((a) => { if (a.length > 40) a.shift(); });
    X.note(`Дээж: гарц ${Qs.map((v) => nf(100 * v / Qt, 1)).join(" / ")} %, тавцан бүрийн E = ${nf(sm.d1.E, 1)} / ${nf(sm.d2.E, 1)} %`); X.step(3); X.step(4); if (P.ch === "eff") setChart();
  }
  function areaAct() {
    const r1 = sm.ar1, r2 = sm.ar2, AI = SB * SL, row = (n, r) => `<b>${n}</b>: U = ${nf(r.U, 1)} т/ц; A<sub>б</sub> = ${nf(r.fA, 1)} т/(ц·м²), B(дээд анги ${nf(r.over, 0)} %) = ${nf(r.fB, 2)}, C(хагас хэмжээ ${nf(r.half, 0)} %) = ${nf(r.fC, 2)}, D = ${r.fD}, E(чийг) = ${r.fE}, G(нээлттэй талбай) = ${nf(r.fG, 2)} → <b>A = ${nf(r.Ar, 1)} м²</b> (${nf(100 * r.Ar / AI, 0)} % ашиглалт)`;
    const worst = Math.max(r1.Ar, r2.Ar), ok = worst <= AI;
    X.result(`Талбайн тооцоо (A = U/(A<sub>б</sub>·B·C·D·E·G), коэффициент — сургалтын VSMA-ийн зарчмаар), суурилагдсан тавцан ${SB} × ${SL} = ${nf(AI, 1)} м²:<br>${row("Дээд тавцан", r1)}<br>${row("Доод тавцан", r2)}<br>` +
      (ok ? "Талбай хүрэлцэнэ." : `Шаардлагатай ${nf(worst, 1)} м² > ${nf(AI, 1)} м² — тэжээлийг бууруул, илүү том шигшүүр эсвэл нээлттэй талбай ихтэй тор хэрэглэ.`) +
      ` Давхаргын зузаан (гаралтын үзүүр): ${nf(sm.d1.hD, 0)} / ${nf(sm.d2.hD, 0)} мм — дүрэм: ≤ 4·a (${4 * a1()} / ${4 * a2()} мм).`);
    X.step(5);
  }
  function cleanAct() {
    if (S.run) return X.note("Торыг цэвэрлэхийн өмнө шигшүүрийг зогсоож түгжинэ (LOTO)", true);
    if (S.b1 + S.b2 < 0.02) return X.note("Тор цэвэр байна");
    S.b1 = 0; S.b2 = 0; S.clean++; solve(); deckCol(); X.note("Торыг цэвэрлэв (бөглөрсөн нүхийг цохиж, угаав)"); X.step(2);
  }
  /* ---- HMI ---- */
  function drawHMI() {
    const ok = kn.K >= 3 && kn.K <= 5, Fb = SMB * pn("A", 4, 2, 6) / 1000 * kn.w * kn.w / 1000, r = pn("f", 16, 12, 25) / FN, TR = 1 / Math.abs(r * r - 1);
    const L1 = [[`f ${nf(pn("f", 16, 12, 25), 1)} Гц · A ${nf(pn("A", 4, 2, 6), 1)} мм · α ${nf(pn("inc", 18, 10, 25), 0)}°`, "#e2e8f0"], [`K = ${nf(kn.K, 2)} (Γ = ${nf(kn.G, 2)})${ok ? "" : " — 3…5 хүрээнээс гадуур"}`, ok ? "#7dffb2" : "#fbbf24"],
      [`Тээвэрлэх хурд ${nf(kn.v * 0.8, 2)} м/с · үсрэлт ${nf(kn.hh, 1)} мм`, "#cbd5e1"], [`Давхарга (эхлэл) ${nf(sm.d1.hF, 0)} / ${nf(sm.d2.hF, 0)} мм`, sm.d1.hD > 4 * a1() || sm.d2.hD > 4 * a2() ? "#f87171" : "#cbd5e1"],
      [`E = ${nf(sm.d1.E, 1)} / ${nf(sm.d2.E, 1)} % · бөглөрөл ${nf(S.b1 * 100, 0)} / ${nf(S.b2 * 100, 0)} %`, S.b2 > 0.3 ? "#f87171" : "#93c5fd"], [`Холхивчийн хүч ${nf(Fb, 0)} кН · суурьт ${nf(Fb * TR, 1)} кН`, "#cbd5e1"]];
    if (!drawKey(hmi.scr, `${L1.map((l) => l[0]).join("|")}|${S.run}`)) return;
    hmi.scr.set((c, W) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, 9999);
      txt(c, "ДОРГИУРТ ШИГШҮҮР — HMI", 22, 34, { f: F(28, 800), c: "#93c5fd", mw: W * 0.62 }); txt(c, S.run ? "АЖИЛЛАЖ БАЙНА" : "ЗОГСОЛТ", W - 22, 34, { f: F(24, 800), c: S.run ? "#fbbf24" : "#94a3b8", a: "right", mw: W * 0.34 });
      L1.forEach(([s, col], i) => txt(c, s, 24, 92 + i * 48, { f: F(27, 700), c: col, mw: W - 48 }));
      const y0 = 92 + L1.length * 48; txt(c, "Тээвэрлэх хурд", 24, y0 + 14, { f: F(23, 700), c: "#cbd5e1", mw: 250 }); bar(c, 290, y0, W - 314, 28, kn.v / 0.6, "#38bdf8");
    });
  }
  /* ---- дүрслэл ---- */
  const g5 = gate(5), _c = Math.cos, _s = Math.sin, oxy = [0, 0];
  function spawn() {
    let i = -1; for (let k = 0; k < NPt; k++) if (!pS[k]) { i = k; break; } if (i < 0) return;
    const u = Rp(); let c = NC - 1; for (let k = 0; k < NC; k++) if (u <= cumF[k]) { c = k; break; }
    pC[i] = c; pS[i] = 1; pX[i] = 0; pZ[i] = (Rp() - 0.5) * (WV - 0.4); pPh[i] = Rp() * TAU; pV[i] = 0.85 + Rp() * 0.3; pY[i] = 0;
  }
  function parts(dt, ox, oy) {
    const inc = pn("inc", 18, 10, 25) * D2R, ca = _c(inc), sa = _s(inc), vv = Math.max(0.05, kn.v * 0.8) * KV * 1.4, hv = Math.min(0.25, kn.hh * 0.012 + 0.01), fr = Math.min(4, pn("f", 16, 12, 25) / 4);
    if (S.run) { spA += dt * (lo ? 14 : 26) * clamp(pn("Q", 200, 50, 350) / 200, 0.3, 1.6); while (spA >= 1) { spA -= 1; spawn(); } }
    for (let i = 0; i < NPt; i++) {
      const st = pS[i]; if (!st) { dmy.position.set(0, -50, 0); dmy.scale.setScalar(1e-4); dmy.updateMatrix(); pm.setMatrixAt(i, dmy.matrix); continue; }
      const d = XR[pC[i]], sz = clamp(0.02 + d * 0.006, 0.02, 0.17); let wx, wy, wz = pZ[i];
      if (st === 1 || st === 2) {
        if (S.run) { pX[i] += vv * pV[i] * dt; pPh[i] += dt * fr * TAU; const lam = (st === 1 ? lam1 : lam2)[pC[i]] / KV; if (Rp() < 1 - Math.exp(-lam * vv * pV[i] * dt)) { pS[i] = st === 1 ? 3 : 4; pY[i] = 0; } }
        const lx = -LV / 2 + 0.1 + pX[i], ly = (st === 1 ? 0.55 : 0) + sz * 0.6 + Math.abs(_s(pPh[i])) * hv;
        wx = CXs + lx * ca + ly * sa + ox; wy = CYs - lx * sa + ly * ca + oy;
        if (pX[i] >= LV - 0.15) { pS[i] = st === 1 ? 5 : 6; pY[i] = wy; pX[i] = wx; }
        else if (pS[i] === 3 || pS[i] === 4) { pY[i] = wy; pX[i] = wx; }
      } else if (st === 3) { pY[i] -= dt * 2.2; wx = pX[i]; wy = pY[i]; const lx = (wx - CXs) * ca - (wy - CYs) * sa, ly = (wx - CXs) * sa + (wy - CYs) * ca; if (ly <= sz * 0.6) { pS[i] = 2; pX[i] = lx + LV / 2 - 0.1; } }
      else if (st === 4) { pY[i] -= dt * 2.5; wx = pX[i]; wy = pY[i]; if (wy <= PB[2].y + 0.1) { pS[i] = 9; pX[i] = PB[2].x + (wx - CXs) * 0.15; pY[i] = 0; } }
      else if (st === 5 || st === 6) { const b = PB[st === 5 ? 0 : 1]; pY[i] -= dt * 2.6; pX[i] += (b.x - pX[i]) * 3 * dt; wx = pX[i]; wy = pY[i]; if (wy <= b.y + 0.1) { pS[i] = st === 5 ? 7 : 8; pY[i] = 0; pX[i] = b.x; } }
      if (st >= 7) { const b = PB[st - 7]; pY[i] += dt * 1.2; wx = b.x + (pX[i] - b.x) * 0.3; wy = b.y + 0.06 + sz * 0.6; wz = pZ[i] * 0.3 + pY[i]; if (pY[i] > 3.0) pS[i] = 0; }
      dmy.position.set(wx, wy, wz); dmy.rotation.set(i, i * 0.7, 0); dmy.scale.set(sz, sz * 0.8, sz); dmy.updateMatrix(); pm.setMatrixAt(i, dmy.matrix);
    }
    pm.instanceMatrix.needsUpdate = true;
  }
  function place(dt) {
    let ox = 0, oy = 0;
    if (S.run) { phs += dt * TAU * Math.min(5, pn("f", 16, 12, 25) / 3.2); const av = pn("A", 4, 2, 6) * 0.006, inc = pn("inc", 18, 10, 25) * D2R; const lx = -av * _c(phs), ly = av * _s(phs); ox = lx * _c(inc) + ly * _s(inc); oy = -lx * _s(inc) + ly * _c(inc);
      exc.rotation.z = -phs; bT.offset.y -= dt * 0.4; }
    sg.position.set(CXs + ox, CYs + oy, 0); oxy[0] = ox; oxy[1] = oy;
  }

  const I = {
    title: "Дайрга ангилах: хоёр тавцант налуу доргиурт шигшүүрийн динамик, Годений нэвтрэх магадлал, үр ашиг, талбайн тооцоо",
    goal: "Доргиурт шигшүүрийн <b>давтамж, далайц, налуу</b>-аас шидэлтийн коэффициент <b>K = A·ω²/(g·cosα)</b>, тээвэрлэх хурд, давхаргын зузааныг тодорхойлж; торны нүх ба материалаас <b>Годений нэвтрэх магадлал</b>-ыг тооцох; " +
      "тэжээлийн хурдаас хамаарах <b>тавцан тус бүрийн үр ашиг E</b>-г хэмжиж гурван бүтээгдэхүүний <b>масс баланс</b>-ыг шалгах; чийглэг материалын бөглөрлийг ажиглаж цэвэрлэх; шаардлагатай <b>шигших талбай</b>-г засварын коэффициентүүдээр тооцох.",
    kit: [`Хоёр тавцант налуу доргиурт шигшүүр ${SB} × ${SL} м (тойрог хөдөлгөөн, дисбаланс гол — сургалтын загвар)`, "Тор: сүлжмэл ган утас / полиуретан хавтан (22.4–2 мм)", "Давтамж хувиргагч, хэлбэлзлийн мэдрэгч",
      "Тэжээлийн ба 3 бүтээгдэхүүний тууз, туузан жинлүүр", "Дээж авагч, шигшүүрийн иж бүрдэл"],
    theory: "<p><b>Шидэлтийн коэффициент:</b> K = A·ω²/(g·cosα), Γ = A·ω²/g (ω = 2πf). K &gt; 1 бол ширхэг тавцангаас салж баллистик үсрэлт хийнэ; тойрог хөдөлгөөнт шигшүүрт K ≈ 3–5. Загвар нь ширхгийн хөдөлгөөнийг тоогоор (16 000 алхам) бодож " +
      "дундаж тээвэрлэх хурд v, цохилтын давтамж, үсрэлтийн өндрийг гаргана. K бага — давхарга сул давхаргажина (stratification), K их — үсрэлт урт, торонд тулгарах нь цөөрнө.</p>" +
      "<p><b>Давхаргын зузаан:</b> h = Q/(3.6·ρ<sub>б</sub>·B·v) — гаралтын үзүүрт ≲ 4·a (дүрэм). <b>Годен:</b> нэг оролдлогод нэвтрэх магадлал <b>p = ((a·cosα − d)/(a + w))²</b>; n удаа: P = 1 − (1 − φ·p)<sup>n</sup>, φ — ширхэг доод үед байх магадлал. " +
      "Ойролцоо хэмжээтэй (0.75a &lt; d &lt; a) ширхэг удаан нэвтэрч, чийгтэй үед нүхийг бөглөнө (blinding/pegging).</p>" +
      "<p><b>Үр ашиг</b> E = (нэвтэрсэн доод анги)/(тэжээл дэх доод анги)·100. <b>Масс баланс:</b> F = O₁ + O₂ + U. <b>Талбайн тооцоо:</b> A = U/(A<sub>б</sub>·B·C·D·E·G) — A<sub>б</sub> үндсэн бүтээмж (нүхний хэмжээгээр), B — дээд анги, C — хагас хэмжээ, D — тавцангийн байрлал, E — чийг, G — нээлттэй талбай. " +
      "Хөтлөгч: m·e = M·A, холхивчийн хүч F = M·A·ω², суурьт дамжих хүч F·TR, TR = 1/|r² − 1|, r = f/f<sub>n</sub>. Коэффициентүүд — сургалтын утга.</p>",
    safety: "Шигшүүр ажиллаж байхад хамгаалалтын хашлага дотор орохгүй; торыг солих, цэвэрлэхдээ хөдөлгүүрийг түгжиж (LOTO), эксцентрик гол бүрэн зогссоныг шалгана. Асаах/зогсоох үед резонансын бүсээр (≈ 2–3 Гц) дайрах үед далайц өснө — ойртохгүй. " +
      "Тоос (кварц) — FFP3 маск, усан шүршилт; дуу чимээ — чихэвч. Пүрш хугарсан бол шууд зогсооно.",
    steps: ["Давтамж, далайц, налуу, тор сонгоод K-г шалгана", "Шигшүүр ба тэжээлийг асааж давхаргын зузааныг ажиглана", "Бөглөрлийг ажиглаж торыг цэвэрлэнэ", "Гурван туузнаас дээж авч гарц, үр ашгийг тодорхойлно",
      "Тэжээлийн хурдыг өөрчилж E(Q) муруй байгуулна", "Шаардлагатай шигших талбайг тооцно"],
    params: [
      { k: "f", n: "Давтамж", u: "Гц", min: 12, max: 25, step: 0.5, v: 16 },
      { k: "A", n: "Далайц (хагас явалт)", u: "мм", min: 2, max: 6, step: 0.25, v: 4 },
      { k: "inc", n: "Налуу α", u: "°", min: 10, max: 25, step: 1, v: 18 },
      { k: "a1", n: "Дээд тавцангийн нүх", opts: A1S.map((v) => [v, `${v} мм`]), v: 16 },
      { k: "a2", n: "Доод тавцангийн нүх", opts: A2S.map((v) => [v, `${v} мм`]), v: 4 },
      { k: "media", n: "Торны төрөл", opts: [["wire", "Ган утас"], ["pu", "Полиуретан"]], v: "wire" },
      { k: "Q", n: "Тэжээл", u: "т/ц", min: 50, max: 350, step: 10, v: 200 },
      { k: "moist", n: "Тэжээлийн чийг", u: "%", min: 0, max: 8, step: 0.5, v: 2 },
      { k: "src", n: "Тэжээл (0/31.5)", opts: [["crushed", "Бутлагдсан чулуу"], ["nat", "Байгалийн хайрга"]], v: "crushed" },
      { k: "spd", n: "Хурдасгал", opts: [[0.0167, "1 с = 1 мин"], [0.1, "1 с = 6 мин"], [0.5, "1 с = 30 мин"]], v: 0.1 },
      { k: "ch", n: "График", opts: [["eff", "E(Q) — үр ашиг"], ["psd", "Бүтээгдэхүүний ширхэглэл"], ["gaud", "Годений p(d/a)"]], v: "eff" },
    ],
    actions: [{ k: "run", n: "Шигшүүр + тэжээл асаах", pri: true, icon: "play" }, { k: "samp", n: "Дээж авах (3 тууз)", icon: "search" }, { k: "clean", n: "Тор цэвэрлэх", icon: "reset" }, { k: "area", n: "Талбайн тооцоо", icon: "check" }],
    chart: { x: "Тэжээл Q, т/ц", y: "E, %", type: "both", series: [{ n: "E дээд", c: "#7c2d12" }, { n: "E доод", c: "#2563eb" }, { n: "Хэмжсэн", c: "#e11d48" }] },
    cols: ["Урсгал", "Q, т/ц", "Гарц, %", "Доод ангиас бага, %", "E, %", "h эхлэл/төгсгөл, мм", "K"],
    view: { pos: [0.6, 6.0, 16.5], target: [0.2, 2.4, 0] },
    reset() { S = fresh(); seed = newSeed(); spA = 0; effPts = [[], []]; pS.fill(0); kq = ""; solve(); setGeo(); deckCol(); X.result(null); X.act("run", { n: "Шигшүүр + тэжээл асаах", on: false }); setChart(); drawHMI(); },
    onParam(k) {
      if (k === "ch") return setChart(); if (k === "spd") return;
      if (k === "a1" && a2() >= a1()) X.note("Доод тавцангийн нүх дээд тавцангийнхаас бага байх ёстой", true);
      solve(); if (["inc", "a1", "a2", "media"].includes(k)) { setGeo(); deckCol(); } if (["f", "A", "inc"].includes(k)) X.step(0);
      setChart(); drawHMI();
    },
    onAction(k) { if (k === "run") runAct(); else if (k === "samp") sample(); else if (k === "clean") cleanAct(); else if (k === "area") areaAct(); },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (S.run) {
        const hh = dt * num(P.spd, 0.1, 0.0167, 0.5), mo = pn("moist", 2, 0, 8), pu = P.media === "pu" ? 0.35 : 1, gk = clamp(4 / Math.max(1, kn.G), 0.5, 2);
        S.b1 = clamp(S.b1 + blindRate(sm.near1, S.b1, mo, gk, pu) * hh, 0, 0.75); S.b2 = clamp(S.b2 + blindRate(sm.near2 * 1.6, S.b2, mo, gk, pu) * hh, 0, 0.75); S.h += hh;
        S.tons[0] += sm.Q1 * hh; S.tons[1] += sm.Q2 * hh; S.tons[2] += sm.Q3 * hh;
        if (Math.abs(S.b1 - (sm._b1 ?? -1)) > 0.01 || Math.abs(S.b2 - (sm._b2 ?? -1)) > 0.01) { solve(); deckCol(); sm._b1 = S.b1; sm._b2 = S.b2; }
        const al = S.b2 > 0.35 || S.b1 > 0.35 ? 1 : kn.K < 1.5 ? 2 : 0; if (al && al !== S.al) X.note(al === 1 ? "Тор бөглөрч үр ашиг буурч байна — зогсоож цэвэрлэ, эсвэл далайц/давтамжийг өсгө, полиуретан тор хэрэглэ" : "K бага — материал тээвэрлэгдэхгүй", true); S.al = al;
      }
      place(dt); parts(dt, oxy[0], oxy[1]); if (g5(dt)) drawHMI();
      setL(lblS, S.run ? `K = ${nf(kn.K, 2)} · E = ${nf(sm.d2.E, 0)} %` : `K = ${nf(kn.K, 2)}`);
    },
    read() {
      const Fb = SMB * pn("A", 4, 2, 6) / 1000 * kn.w * kn.w / 1000, r = pn("f", 16, 12, 25) / FN;
      return [["K / Γ", `${nf(kn.K, 2)} / ${nf(kn.G, 2)}`], ["Тээвэрлэх хурд", nf(kn.v * 0.8, 2), "м/с"], ["Цохилт / үсрэлтийн өндөр", `${nf(kn.imp, 0)} 1/с / ${nf(kn.hh, 1)} мм`], ["Давхарга: дээд эхлэл/төгсгөл", `${nf(sm.d1.hF, 0)} / ${nf(sm.d1.hD, 0)}`, "мм"],
        ["Давхарга: доод эхлэл/төгсгөл", `${nf(sm.d2.hF, 0)} / ${nf(sm.d2.hD, 0)}`, "мм"], ["Нээлттэй талбай (бөглөрөлтэй)", `${nf(sm.d1.open, 0)} / ${nf(sm.d2.open, 0)}`, "%"], ["E дээд / доод", `${nf(sm.d1.E, 1)} / ${nf(sm.d2.E, 1)}`, "%"],
        ["Бүтээгдэхүүн", `${nf(sm.Q1, 0)} + ${nf(sm.Q2, 0)} + ${nf(sm.Q3, 0)} = ${nf(sm.Q1 + sm.Q2 + sm.Q3, 0)}`, "т/ц"], ["Бөглөрөл дээд/доод", `${nf(S.b1 * 100, 0)} / ${nf(S.b2 * 100, 0)}`, "%"],
        ["Дисбаланс m·e", nf(SMB * pn("A", 4, 2, 6) / 1000, 1), "кг·м"], ["Холхивчийн хүч", nf(Fb, 0), "кН"], ["Суурьт дамжих хүч (TR)", `${nf(Fb / Math.abs(r * r - 1), 1)} кН (TR ${nf(1 / Math.abs(r * r - 1), 3)})`]];
    },
    busy: () => S.run,
    snap: () => ({ s: S, e: effPts, seed }),
    load(o) {
      if (!o || typeof o !== "object" || !o.s) return;
      const n = san(o.s, fresh()); n.b1 = clamp(n.b1, 0, 0.75); n.b2 = clamp(n.b2, 0, 0.75); n.h = clamp(n.h, 0, 1e7); n.ns = clamp(n.ns | 0, 0, 1e6); n.clean = clamp(n.clean | 0, 0, 1e6); n.al = clamp(n.al | 0, 0, 2);
      n.tons = Array.isArray(o.s.tons) && o.s.tons.length === 3 ? o.s.tons.map((v) => num(v, 0, 0, 1e9)) : [0, 0, 0]; S = n;
      effPts = Array.isArray(o.e) && o.e.length === 2 ? o.e.map((a) => ptsArr(a, 40, [0, 1000], [0, 100])) : [[], []];
      const sd = (o.seed >>> 0) || 1; if (sd !== seed) seed = sd;
      X.act("run", { n: S.run ? "Тэжээл зогсоох" : "Шигшүүр + тэжээл асаах", on: S.run }); solve(); deckCol(); if (P.ch === "eff") X.plotSet(2, effPts[1]); drawHMI();
    },
    dispose() { mt1.dispose(); mt2.dispose(); dm1.dispose(); dm2.dispose(); glassSide.dispose(); bT.dispose(); beltM.dispose(); pM.dispose(); springG.dispose(); },
  };
  shadow(box); return I;
};

/* ======================= convey — шнек, шанагат элеватор, хос голт холигч ======================= */
M.convey = (X) => {
  const P = X.p, lo = LOW(), NL2 = lo ? 40 : 70, NB = 30, NTP = lo ? 50 : 90;
  const pn = (k, d, a, b) => num(P[k], d, a, b), mach = () => (P.mach === "elev" || P.mach === "mix" ? P.mach : "screw"), smat = () => (typeof P.mat === "string" && Object.hasOwn(SMAT, P.mat) ? P.mat : "cem");
  const DS = [0.2, 0.25, 0.315, 0.4], SRS = [0.5, 0.8, 1.0], DHS = [0.4, 0.5, 0.63, 0.8];
  const Dv = () => (DS.includes(+P.D) ? +P.D : 0.315), SRv = () => (SRS.includes(+P.sr) ? +P.sr : 1), DHv = () => (DHS.includes(+P.Dh) ? +P.Dh : 0.5);
  /* ---- 3D: материалууд ---- */
  const frame = X.mat("#3f4a56", { m: 0.55, r: 0.45 }), steel = X.mat("#9aa3ad", { m: 0.8, r: 0.3 }), shellM = X.mat("#7c8a7a", { m: 0.4, r: 0.5, side: 2 }), dk = X.mat("#262c33", { m: 0.5, r: 0.5 });
  const matM = own(X, SMAT.cem.c, { r: 0.95 }), glassM = own(X, "#9cc3e6", { op: 0.14, side: true }), mixA = own(X, "#8b8f94", { r: 0.9 }), mixB = own(X, "#c9a878", { r: 0.9 });
  /* ---- шнекэн конвейер ---- */
  const SX = -7.0, SY = 1.05, SZ0 = 1.75, LT = 6.0, KS = 2.2;
  const scg = new T.Group(); X.add(scg, SX, SY, SZ0);
  const trG = new T.CylinderGeometry(1, 1, LT, 24, 1, true, Math.PI, Math.PI); trG.rotateZ(Math.PI / 2);
  const trough = new T.Mesh(trG, shellM); trough.position.x = LT / 2; scg.add(trough); X.tag(trough, "Ил U тэвш (шнекэн конвейер, ISO 7119): дүүргэлт ψ-ээс их ачаалбал материал голыг давж буцна");
  const sShaft = X.cyl(0.05, 0.05, LT + 0.6, steel); sShaft.rotation.z = -Math.PI / 2; sShaft.position.x = -0.3; scg.add(sShaft);
  const helG = new T.Group(); scg.add(helG); let helM = null;
  const bedM = new T.Mesh(new T.BoxGeometry(LT - 0.2, 1, 1), matM); bedM.position.x = LT / 2; scg.add(bedM);
  const inH = new T.Mesh(new T.CylinderGeometry(0.75, 0.3, 0.8, 4, 1, true), X.mat("#64748b", { m: 0.4, side: 2 })); inH.rotation.y = Math.PI / 4; inH.position.set(0.35, 0.75, 0); scg.add(inH);
  const spout = X.box(0.4, 0.6, 0.4, "#64748b", { m: 0.4 }); spout.position.set(LT - 0.15, -0.95, 0); scg.add(spout);
  const sMot = X.rbox(0.6, 0.5, 0.5, 0.06, "#3b5b7a", { m: 0.4 }); sMot.position.set(-0.65, -0.25, 0); scg.add(sMot);
  const legs = [0.4, LT - 0.4].map((x) => { const l = X.box(0.14, 1, 0.14, frame); X.g.add(l); return { l, x }; });
  const lumps = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), matM, NL2); lumps.frustumCulled = false; scg.add(lumps);
  const lu = new Float32Array(NL2), lz = new Float32Array(NL2), ly = new Float32Array(NL2), Rl = rng(23); for (let i = 0; i < NL2; i++) { lu[i] = Rl(); lz[i] = Rl() - 0.5; ly[i] = Rl(); }
  const scale = X.device({ w: 1.2, h: 0.75, d: 1.2, color: "#e5e7eb", screen: { w: 0.9, h: 0.3, y: 0.52, px: 260, init: "0.0 кг" } }); X.add(scale.g, -0.95, 0, SZ0); X.tag(scale.g, "Жинлүүртэй хүлээн авах сав: бүтээмжийг хугацаагаар жинлэж хэмжинэ");
  const binM = X.box(1.0, 0.7, 1.0, "#94a3b8", { m: 0.5 }); binM.position.y = 0.75; scale.g.add(binM);
  /* ---- шанагат элеватор ---- */
  const EX = 0.6, EY = 5.6, EY0 = 0.75, EZ = -1.9, KE = 1.6;
  const casing = new T.Mesh(new T.BoxGeometry(1, 1, 0.75), glassM); X.g.add(casing); X.tag(casing, "Тунгалаг хайрцагтай шанагат элеватор (сургалтын загвар, масштаб 1 м = 1.6 дм)");
  const headP = X.cyl(1, 1, 0.5, steel); headP.rotation.x = Math.PI / 2; X.g.add(headP); const bootP = X.cyl(1, 1, 0.5, steel); bootP.rotation.x = Math.PI / 2; X.g.add(bootP);
  const beltG = new T.BufferGeometry(), beltA = new Float32Array(121 * 3); beltG.setAttribute("position", new T.BufferAttribute(beltA, 3));
  const beltL = new T.LineLoop(beltG, new T.LineBasicMaterial({ color: X.col("#1f2937") })); X.g.add(beltL);
  const bkG = new T.BoxGeometry(BPR * KE, 0.16, 0.5); bkG.translate(-BPR * KE / 2, 0, 0);
  const buckets = new T.InstancedMesh(bkG, X.mat("#b45309", { m: 0.4, r: 0.5 }), NB); buckets.frustumCulled = false; X.g.add(buckets); X.tag(buckets, `Шанага ${VB} л, алхам ${BA} м`);
  const chuteE = new T.Mesh(new T.BoxGeometry(0.72 * KE, 0.05, 0.7), steel); X.g.add(chuteE); X.tag(chuteE, "Буулгах цорго: траектор цоргонд орох ёстой (буцаж унах, хэт шидэх — алдагдал, элэгдэл)");
  let fCol = rgb(SMAT.cem.c); const trajC = cloud(X, 60), flyC = cloud(X, NTP), fT = new Float32Array(NTP), fOn = new Uint8Array(NTP), CTR = rgb("#ef4444"), CGR = rgb("#22c55e");
  /* ---- хос голт холигч ---- */
  const MXX = 4.4, MXY = 0.95, MXZ = 1.55, MRV = 0.62, ML = 4.0;
  const mxg = new T.Group(); X.add(mxg, MXX, MXY, MXZ);
  [-1, 1].forEach((s) => { const t = new T.Mesh(new T.CylinderGeometry(MRV, MRV, ML, 24, 1, true, Math.PI, Math.PI), shellM); t.geometry.rotateZ(Math.PI / 2); t.position.z = s * 0.45; mxg.add(t); });
  const endW = [-1, 1].map((s) => { const e = X.box(0.06, 1.0, 2.1, "#7c8a7a", { m: 0.4 }); e.position.set(s * ML / 2, -0.65, 0); mxg.add(e); return e; });
  const backW = X.box(ML, 0.9, 0.06, "#7c8a7a", { m: 0.4 }); backW.position.set(0, -0.1, -1.05); mxg.add(backW); void endW;
  [[-1.8, -0.9], [1.8, -0.9], [-1.8, 0.9], [1.8, 0.9]].forEach(([x, z]) => X.add(X.box(0.16, MXY - MRV, 0.16, frame), MXX + x, 0, MXZ + z));
  const shafts = [-1, 1].map((s) => { const g = new T.Group(); g.position.set(0, 0, s * 0.45); mxg.add(g); const c = X.cyl(0.06, 0.06, ML + 0.4, steel); c.rotation.z = -Math.PI / 2; c.position.x = -(ML + 0.4) / 2; g.add(c); return g; });
  const armG = new T.BoxGeometry(0.06, 0.46, 0.06); armG.translate(0, 0.23, 0); const padG = new T.BoxGeometry(0.035, 0.16, 0.34); padG.translate(0, 0.5, 0);
  const arms = new T.InstancedMesh(armG, steel, 16), pads = new T.InstancedMesh(padG, X.mat("#374151", { m: 0.6, r: 0.4 }), 16); arms.frustumCulled = pads.frustumCulled = false; mxg.add(arms); mxg.add(pads);
  X.tag(pads, "Сэлүүр (β — эргэлтийн хавтгайтай үүсгэх өнцөг): тэнхлэгийн дагуу түлхэх ~ sin2β, эсэргүүцэл ~ sinβ");
  const fillA = new T.Mesh(new T.BoxGeometry(ML / 2 - 0.05, 1, 1.5), mixA), fillB = new T.Mesh(new T.BoxGeometry(ML / 2 - 0.05, 1, 1.5), mixB); fillA.position.x = -ML / 4; fillB.position.x = ML / 4; mxg.add(fillA); mxg.add(fillB);
  [-1, 1].forEach((s) => X.add(X.rbox(0.7, 0.6, 0.6, 0.06, "#3b5b7a", { m: 0.4 }), MXX + ML / 2 + 0.55, MXY - 0.3, MXZ + s * 0.45)); X.add(X.box(0.8, MXY - 0.3, 1.6, frame), MXX + ML / 2 + 0.55, 0, MXZ);
  const hmi = board(X, 2.7, 2.05, { px: 900, y: 0.95 }); X.add(hmi.g, 6.3, 0, -2.0, -0.45); X.tag(hmi.g, "Тээвэрлэлт, холилтын HMI");
  X.label("Шнекэн конвейер", [-4.6, 2.6, 2.4]); X.label("Шанагат элеватор", [EX + 1.6, 7.2, -1.6]); X.label("Хос голт холигч", [MXX, 2.4, MXZ + 1.3]);
  const lbl = X.label("", [-1.0, 1.9, SZ0 + 0.7], { cls: "big" });
  /* ---- төлөв ---- */
  const so = {}, eo = elOut(), mo = {};
  let S, seed = newSeed(), Rv = rng(seed), spin = 0, run2 = 0, flyA = 0, meas = null, measP = [], helKey = "", geoKey = "";
  const fresh = () => ({ run: false, t: 0, m: 0, mt: 0, bt: -1, nB: 0, nM: 0, al: 0 });
  function solve() {
    screwModel(smat(), Dv(), SRv(), pn("n", 60, 20, 140), pn("inc", 0, 0, 20), so);
    elevModel(pn("v", 1.6, 0.8, 3.0), DHv(), SMAT[smat()].rho, eo);
    mixModel(pn("beta", 40, 0, 90), pn("nm", 30, 20, 45), pn("fill", 0.6, 0.4, 0.9), oneOf(P.mm, ["dry", "s2", "s4"], "s2"), mo);
  }
  function buildScrew() {
    const D = Dv(), sr = SRv(), k = `${D}|${sr}`; if (k === helKey) return; helKey = k;
    const r = D / 2 * KS, pitch = D * sr * KS, turns = Math.min(40, LT / pitch), N = Math.ceil(turns * 16), pts = [];
    for (let i = 0; i <= N; i++) { const a = i / 16 * TAU; pts.push(new T.Vector3(0.1 + i / 16 * pitch, Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92)); }
    if (helM) { helG.remove(helM); helM.geometry.dispose(); }
    helM = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), N * 2, 0.025 + r * 0.06, 6, false), steel); helG.add(helM); X.tag(helM, `Шнекийн мушгиа: D = ${D * 1000} мм, алхам S = ${nf(D * sr * 1000, 0)} мм`);
    trough.scale.set(1, r * 1.02, r * 1.02); inH.position.y = r + 0.35; spout.position.y = -r - 0.55;
  }
  function placeGeo() {
    const inc = pn("inc", 0, 0, 20) * D2R, r = Dv() / 2 * KS; scg.rotation.z = inc;
    legs.forEach((L) => { const wx = SX + L.x * Math.cos(inc) + r * Math.sin(inc), wy = SY + L.x * Math.sin(inc) - r * Math.cos(inc); L.l.position.set(wx, 0, SZ0); L.l.scale.y = Math.max(0.1, wy); });
    const ox = SX + (LT - 0.15) * Math.cos(inc); scale.g.position.x = clamp(ox + 0.25, -1.4, -0.6);
    const k = `${DHv()}`; if (k === geoKey) return; geoKey = k;
    const R = DHv() / 2 * KE, W = 2 * (R + BPR * KE) + 0.35, H = EY - EY0 + 2 * R + 0.5;
    casing.scale.set(W, H, 1); casing.position.set(EX, (EY + EY0) / 2, EZ); headP.scale.set(R, 1, R); headP.position.set(EX, EY, EZ - 0.25); bootP.scale.set(R, 1, R); bootP.position.set(EX, EY0, EZ - 0.25);
    for (let i = 0; i <= 120; i++) { const [x, y] = bPos(i / 120 * perim(), R); beltA[i * 3] = x; beltA[i * 3 + 1] = y; beltA[i * 3 + 2] = EZ; } beltG.attributes.position.needsUpdate = true;
    chuteE.position.set(EX + (DHv() / 2 + BPR + 0.39) * KE, EY - 0.35 * KE - 0.03, EZ); chuteE.rotation.z = -0.12;
  }
  const perim = () => 2 * (EY - EY0) + TAU * DHv() / 2 * KE;
  const _bp = [0, 0, 0];
  function bPos(s, R) {
    const H = EY - EY0, L = 2 * H + TAU * R; s = ((s % L) + L) % L;
    if (s < H) { _bp[0] = EX - R; _bp[1] = EY0 + s; _bp[2] = Math.PI; }
    else if (s < H + Math.PI * R) { const a = Math.PI - (s - H) / R; _bp[0] = EX + R * Math.cos(a); _bp[1] = EY + R * Math.sin(a); _bp[2] = a; }
    else if (s < 2 * H + Math.PI * R) { _bp[0] = EX + R; _bp[1] = EY - (s - H - Math.PI * R); _bp[2] = 0; }
    else { const a = -(s - 2 * H - Math.PI * R) / R; _bp[0] = EX + R * Math.cos(a); _bp[1] = EY0 + R * Math.sin(a); _bp[2] = a; }
    return _bp;
  }
  function drawTraj() { for (let i = 0; i < 60; i++) if (eo.ty[i] < (eo.res === "ok" ? -0.38 : -1.3)) trajC.hide(i); else trajC.set(i, EX + eo.tx[i] * KE, EY + eo.ty[i] * KE, EZ, 0.035, eo.res === "ok" ? CGR : CTR, 0.9); trajC.flush(1); }
  function setChart() {
    X.plotClear(); const m = mach();
    if (m === "screw") {
      X.chartCfg({ x: "n, эрг/мин", y: "Q, т/ц", type: "both", xr: [20, 140], yr: undefined, lines: [{ x: +so.nmax.toFixed(0), n: "n_max", c: "#e11d48" }], series: [{ n: "Q = 47·D²·S·n·ψ·ρ·C", c: "#2563eb" }, { n: "Хэмжсэн", c: "#e11d48" }] });
      const o = {}, pts = []; for (let n = 20; n <= 140; n += 10) { screwModel(smat(), Dv(), SRv(), n, pn("inc", 0, 0, 20), o); pts.push([n, +o.Q.toFixed(2)]); } X.plotSet(0, pts); X.plotSet(1, measP.filter((p) => p[2] === 0).map((p) => [p[0], p[1]])); return;
    }
    if (m === "elev") {
      X.chartCfg({ x: "x, м (толгойн бөмбөрийн төвөөс)", y: "y, м", type: "line", xr: [-0.6, 2.0], yr: [-1.2, 1.0], lines: [{ y: -0.35, n: "цоргоны түвшин", c: "#94a3b8" }, { x: +(eo.ra + 0.03).toFixed(2), n: "цоргоны ирмэг", c: "#16a34a" }],
        series: [{ n: "Буулгалтын траектор", c: eo.res === "ok" ? "#16a34a" : "#e11d48" }, { n: "Бөмбөр (R)", c: "#475569" }, { n: "Шанагын ирмэг (r_a)", c: "#b45309" }] });
      const tp = []; for (let i = 0; i < 60; i++) tp.push([+eo.tx[i].toFixed(3), +eo.ty[i].toFixed(3)]); X.plotSet(0, tp);
      const c1 = [], c2 = []; for (let a = 0; a <= 36; a++) { const t = a / 36 * TAU; c1.push([+(eo.R * Math.cos(t)).toFixed(3), +(eo.R * Math.sin(t)).toFixed(3)]); c2.push([+(eo.ra * Math.cos(t)).toFixed(3), +(eo.ra * Math.sin(t)).toFixed(3)]); } X.plotSet(1, c1); X.plotSet(2, c2); return;
    }
    X.chartCfg({ x: "Сэлүүрийн өнцөг β, °", y: "t_хол, с · P, кВт", type: "both", xr: [0, 90], yr: [0, 200], lines: [{ x: pn("beta", 40, 0, 90), n: "одоогийн β", c: "#94a3b8" }], series: [{ n: "Холих хугацаа t, с", c: "#2563eb" }, { n: "Чадал P, кВт", c: "#b45309" }, { n: "Эрчим хүч, Вт·ц/м³ ÷ 2", c: "#16a34a" }] });
    const o = {}, a = [], b = [], c = []; for (let be = 5; be <= 85; be += 5) { mixModel(be, pn("nm", 30, 20, 45), pn("fill", 0.6, 0.4, 0.9), oneOf(P.mm, ["dry", "s2", "s4"], "s2"), o); a.push([be, +Math.min(200, o.tm).toFixed(1)]); b.push([be, +o.P.toFixed(1)]); c.push([be, +Math.min(200, o.E * 500).toFixed(1)]); }
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c);
  }
  /* ---- үйлдлүүд ---- */
  function runAct() { S.run = !S.run; X.act("run", { n: S.run ? "Бүгдийг зогсоох" : "Бүгдийг асаах", on: S.run }); if (S.run) X.step(1); }
  function measure() {
    const m = mach(); if (!S.run) return X.note("Эхлээд машинуудыг асаана", true);
    if (m === "mix") { if (S.bt >= 0) return X.note("Багц холигдож байна — дуустал хүлээ", true); S.bt = 0; S.nB++; X.note(`Багц ${nf(mo.Vb, 2)} м³: тооцоолсон холих хугацаа ${nf(mo.tm, 0)} с`); return; }
    if (meas) return X.note("Хэмжилт явагдаж байна", true);
    meas = { k: m, t: 0, dur: 30, m: 0 }; S.m = 0; X.note(m === "screw" ? "Шнекийн гаралтыг 30 с жинлэнэ" : "Элеваторын гаралтыг 30 с жинлэнэ");
  }
  function finishMeas() {
    const k = meas.k, r = rng(seed + 7919 * (++S.nM)), Qm = (meas.m / 1000) * 3600 / meas.dur * (1 + 0.015 * r.g()); meas = null;
    if (k === "screw") {
      measP.push([pn("n", 60, 20, 140), +Qm.toFixed(2), 0]); if (measP.length > 60) measP.shift();
      X.row(["Шнек", `D${Dv() * 1000}/S${nf(Dv() * SRv() * 1000, 0)} · ${pn("n", 60, 20, 140)} эрг/мин · ${pn("inc", 0, 0, 20)}°`, +so.Q.toFixed(2), +Qm.toFixed(2), +so.P.toFixed(2), so.over ? "n > n_max!" : `ψ ${SMAT[smat()].psi}, C ${nf(so.C, 2)}`]);
      X.result(`<b>Шнек:</b> Q = 47·D²·S·n·ψ·ρ·C = 47·${Dv()}²·${nf(so.S, 3)}·${pn("n", 60, 20, 140)}·${SMAT[smat()].psi}·${SMAT[smat()].rho}·${nf(so.C, 2)} = <b>${nf(so.Q, 2)} т/ц</b>; хэмжсэн ${nf(Qm, 2)} т/ц (${nf((Qm / so.Q - 1) * 100, 1)} %). ` +
        `Чадал (ISO 7119, L = ${SCL} м): P<sub>H</sub> = Q·L·λ/367 = ${nf(so.PH, 2)} + P<sub>N</sub> = D·L/20 = ${nf(so.PN, 2)} + P<sub>St</sub> = Q·H/367 = ${nf(so.PSt, 2)} → <b>${nf(so.P, 2)} кВт</b>.${so.over ? ` <br>n = ${pn("n", 60, 20, 140)} &gt; n<sub>max</sub> = ${nf(so.nmax, 0)} эрг/мин — материал шидэгдэж элэгдэл, тоос ихэснэ.` : ""}`);
      X.step(2);
    } else {
      measP.push([pn("v", 1.6, 0.8, 3), +Qm.toFixed(2), 1]); if (measP.length > 60) measP.shift();
      const ty = { cf: "төвөөс зугтах", gr: "таталцлын", mx: "холимог" }[eo.type], rs = { ok: "цоргонд орно", back: "буцаж доош унана (backlegging)", over: "цоргыг давж шидэгдэнэ" }[eo.res];
      X.row(["Элеватор", `v ${pn("v", 1.6, 0.8, 3)} м/с · D ${DHv() * 1000} мм`, +eo.Q.toFixed(1), +Qm.toFixed(1), +eo.P.toFixed(1), `${ty}; ${rs}`]);
      X.result(`<b>Элеватор:</b> ω = 2v/D = ${nf(eo.w, 2)} рад/с; <b>туйлын зай l = g/ω² = ${nf(eo.l * 1000, 0)} мм</b>; R = ${nf(eo.R * 1000, 0)} мм, r<sub>a</sub> = ${nf(eo.ra * 1000, 0)} мм → <b>${ty} буулгалт</b> (l ${eo.type === "cf" ? "&lt; R" : eo.type === "gr" ? "&gt; r_a" : "R…r_a хооронд"}). ` +
        `Материал ${eo.th}°-д (оройгоос) салж ${rs}. Дүүргэлт φ = ${nf(eo.fill, 2)}, Q = 3.6·(V/a)·φ·ρ·v = ${nf(eo.Q, 1)} т/ц, P ≈ Q·H/367·1.3 = ${nf(eo.P, 1)} кВт (H = ${EH} м).`);
      X.step(3);
    }
    setChart();
  }
  function finishBatch() {
    const r = rng(seed + 104729 * S.nB), tmM = mo.tm * (1 + 0.04 * r.g()); S.bt = -1; S.mt = 0;
    X.row(["Холигч", `β ${pn("beta", 40, 0, 90)}° · ${pn("nm", 30, 20, 45)} эрг/мин · ${nf(pn("fill", 0.6, 0.4, 0.9) * 100, 0)} %`, +mo.Qm.toFixed(1), +(mo.Vb * 3600 / (35 + tmM)).toFixed(1), +mo.P.toFixed(1), `t_хол ${nf(tmM, 0)} с, ${nf(mo.E, 3)} кВт·ц/м³`]);
    X.result(`<b>Хос голт холигч:</b> сэлүүрийн үзүүрийн хурд ${nf(mo.vt, 2)} м/с, тэнхлэгийн эргэлтийн хурд v<sub>ax</sub> = ${nf(mo.vax, 2)} м/с → эргэлтийн хугацаа 2L/v = ${nf(2 * MXL / (mo.vax + 0.03), 1)} с, <b>жигд холих хугацаа ≈ ${nf(tmM, 0)} с</b> (≈ 3.5 эргэлт). ` +
      `Чадал ${nf(mo.P, 1)} кВт, эрчим хүч ${nf(mo.E * 1000, 0)} Вт·ц/м³; мөчлөг ${nf(20 + tmM + 15, 0)} с → ${nf(mo.Vb * 3600 / (35 + tmM), 1)} м³/ц. β ≈ 35–45° үед хугацаа × чадал хамгийн бага.`);
    X.step(4); X.step(5);
  }
  /* ---- HMI ---- */
  function drawHMI() {
    const m = mach(), L1 = [[`Шнек: Q ${nf(so.Q, 1)} т/ц · ${nf(so.P, 2)} кВт · n_max ${nf(so.nmax, 0)}`, so.over ? "#f87171" : "#e2e8f0"], [`Элеватор: l = ${nf(eo.l * 1000, 0)} мм (R ${nf(eo.R * 1000, 0)}) · ${{ cf: "төвөөс зугтах", gr: "таталцлын", mx: "холимог" }[eo.type]}`, eo.res === "ok" ? "#7dffb2" : "#fbbf24"],
      [`Элеватор: Q ${nf(eo.Q, 1)} т/ц · ${nf(eo.P, 1)} кВт`, "#cbd5e1"], [`Холигч: t_хол ${nf(mo.tm, 0)} с · ${nf(mo.P, 1)} кВт`, "#93c5fd"], [S.bt >= 0 ? `Багц холигдож: ${nf(S.bt, 0)} / ${nf(mo.tm, 0)} с` : meas ? `Жинлэж: ${nf(meas.t, 0)} / 30 с · ${nf(meas.m, 0)} кг` : "Хэмжилт хүлээгдэж байна", "#fde68a"]];
    if (!drawKey(hmi.scr, `${m}|${L1.map((l) => l[0]).join("|")}|${S.run}`)) return;
    hmi.scr.set((c, W) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, 9999);
      txt(c, "ТЭЭВЭРЛЭЛТ, ХОЛИЛТ — HMI", 22, 34, { f: F(28, 800), c: "#93c5fd", mw: W * 0.62 }); txt(c, S.run ? "АЖИЛЛАЖ БАЙНА" : "ЗОГСОЛТ", W - 22, 34, { f: F(24, 800), c: S.run ? "#fbbf24" : "#94a3b8", a: "right", mw: W * 0.34 });
      L1.forEach(([s, col], i) => txt(c, s, 24, 96 + i * 52, { f: F(27, 700), c: col, mw: W - 48 }));
      const sel = { screw: 0, elev: 1, mix: 3 }[m]; c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.strokeRect(12, 96 + sel * 52 - 24, W - 24, m === "elev" ? 100 : 48);
    });
  }
  /* ---- дүрслэл ---- */
  const g5 = gate(5), dmy = new T.Object3D(), mixC = new T.Color(), cA = X.col("#8b8f94"), cB = X.col("#c9a878");
  function anim(dt) {
    const run = S.run, inc = pn("inc", 0, 0, 20) * D2R, r = Dv() / 2 * KS;
    if (run) { helG.rotation.x -= dt * pn("n", 60, 20, 140) / 60 * TAU * 0.5; run2 += dt; }
    const fill = SMAT[smat()].psi; bedM.scale.set(1, Math.max(0.02, r * 2 * fill * 0.8), r * 1.2); bedM.position.y = -r + r * fill * 0.8;
    const vv = so.vax * KS / Dv() * 0.25;
    for (let i = 0; i < NL2; i++) { if (run) lu[i] = (lu[i] + dt * vv / LT) % 1; const s = 0.03 + Dv() * 0.05; dmy.position.set(0.2 + lu[i] * (LT - 0.4), -r + r * fill * 1.6 * ly[i] + 0.02, lz[i] * r * 1.2); dmy.rotation.set(i, i, 0); dmy.scale.setScalar(s); dmy.updateMatrix(); lumps.setMatrixAt(i, dmy.matrix); }
    lumps.instanceMatrix.needsUpdate = true;
    // элеватор
    const R = DHv() / 2 * KE, L = perim(), vb = pn("v", 1.6, 0.8, 3) * KE * 0.5; if (run) spin += dt * vb;
    for (let i = 0; i < NB; i++) { const p = bPos(spin + i * L / NB, R); dmy.position.set(p[0], p[1], EZ); dmy.rotation.set(0, 0, p[2] - Math.PI); dmy.scale.setScalar(1); dmy.updateMatrix(); buckets.setMatrixAt(i, dmy.matrix); }
    buckets.instanceMatrix.needsUpdate = true;
    if (run) { flyA += dt * (lo ? 30 : 55); while (flyA >= 1) { flyA -= 1; for (let k = 0; k < NTP; k++) if (!fOn[k]) { fOn[k] = 1; fT[k] = Rv() * 0.06; break; } } }
    for (let k = 0; k < NTP; k++) {
      if (!fOn[k]) { flyC.hide(k); continue; } fT[k] += dt * 0.6; const j = Math.min(59, Math.floor(fT[k] / 0.02));
      if (j >= 59 || eo.ty[j] < -1.3 || (eo.res === "ok" && eo.ty[j] < -0.36)) { fOn[k] = 0; flyC.hide(k); continue; }
      flyC.set(k, EX + eo.tx[j] * KE, EY + eo.ty[j] * KE, EZ + ((k % 5) - 2) * 0.06, 0.06, fCol, 1);
    }
    flyC.flush(dt); trajC.px(dt); // траекторын цэгүүд статик — зөвхөн хэмжээг (resize/fov) дагуулна
    // холигч
    const be = pn("beta", 40, 0, 90) * D2R, ph = run ? run2 * pn("nm", 30, 20, 45) / 60 * TAU * 0.6 : 0;
    for (let s = 0; s < 2; s++) for (let i = 0; i < 8; i++) {
      const k = s * 8 + i, x = -ML / 2 + 0.25 + i * (ML - 0.5) / 7, a = (s ? -ph : ph) + i * Math.PI / 2;
      dmy.position.set(x, 0, s ? 0.45 : -0.45); dmy.rotation.set(a, 0, 0); dmy.scale.setScalar(1); dmy.updateMatrix(); arms.setMatrixAt(k, dmy.matrix);
      dmy.rotateY((s ? -1 : 1) * be); dmy.updateMatrix(); pads.setMatrixAt(k, dmy.matrix);
    }
    arms.instanceMatrix.needsUpdate = pads.instanceMatrix.needsUpdate = true;
    const fl = pn("fill", 0.6, 0.4, 0.9), hgt = 0.15 + 0.6 * fl; fillA.scale.y = fillB.scale.y = hgt; fillA.position.y = fillB.position.y = -0.45 + hgt / 2; fillA.visible = fillB.visible = S.bt >= 0 || S.mt > 0;
    const u = S.bt >= 0 ? 1 - Math.exp(-3 * S.bt / Math.max(1, mo.tm)) : 1; mixC.copy(cA).lerp(cB, 0.5);
    mixA.color.copy(cA).lerp(mixC, u); mixB.color.copy(cB).lerp(mixC, u);
  }

  const I = {
    title: "Үйлдвэрийн тээвэрлэлт ба холилт: шнекэн конвейерийн бүтээмж ба чадал, шанагат элеваторын буулгалт (туйлын зай), хос голт холигчийн сэлүүрийн өнцөг",
    goal: "<b>Шнекэн конвейер</b>-ийн диаметр, алхам, эргэлт, налуугаар Q = 47·D²·S·n·ψ·ρ·C бүтээмж ба ISO 7119-ийн чадлыг тооцож жинлэлтээр шалгах; <b>шанагат элеватор</b>-ын туузны хурд, толгойн бөмбөрийн диаметрээс туйлын зай l = g/ω²-ийг олж " +
      "буулгалтын төрөл ба траекторыг цоргонд оруулах; <b>хос голт албадан холигч</b>-ийн сэлүүрийн өнцөг, эргэлт, дүүргэлтээр жигд холих хугацаа, чадал, нэг м³-ийн эрчим хүчийг хамгийн бага болгох.",
    kit: ["Ил U тэвштэй шнекэн конвейер (D 200–400 мм, L = 12 м-ийн тооцоо)", "Тунгалаг хайрцагтай шанагат элеватор (шанага 4 л, алхам 0.3 м; H = 20 м-ийн тооцоо)", "Хос голт албадан холигч 2.25 м³ (сургалтын)", "Жинлүүртэй сав, секундомер", "Цемент, элс, клинкер; бетон зуурмаг"],
    theory: "<p><b>Шнек:</b> Q = 60·(π/4)·D²·S·n·ψ·ρ·C ≈ <b>47·D²·S·n·ψ·ρ·C</b> т/ц (D, S — м, n — эрг/мин, ρ — т/м³). ψ — дүүргэлт (хөнгөн, элэгдүүлэхгүй 0.4; бага зэрэг 0.32; хүнд, элэгдүүлэх 0.125–0.25), C — налуугийн засвар (0° 1.0; 10° 0.8; 20° 0.65). " +
      "n<sub>max</sub> = A/√D. Чадал (ISO 7119): P = P<sub>H</sub> + P<sub>N</sub> + P<sub>St</sub> = Q·L·λ/367 + D·L/20 + Q·H/367 кВт, λ — хөдөлгөөний эсэргүүцлийн коэффициент.</p>" +
      "<p><b>Элеватор:</b> бөмбөр дээр шанага ω = 2v/D өнцөг хурдтай эргэнэ; таталцал ба төвөөс зугтах хүчний тэнцүүлэгч нь босоо тэнхлэг дээрх <b>туйл</b>-оор дайрна: <b>l = g/ω²</b>. l &lt; R — төвөөс зугтах (хурдан, зайтай шанага), l &gt; r<sub>a</sub> — таталцлын (удаан, тасралтгүй шанага), завсарт — холимог. " +
      "Материал ω²r − g·cosθ + g·sinθ·tanφ ≥ 0 үед салж параболоор нисэнэ. Q = 3.6·(V/a)·φ·ρ·v т/ц.</p>" +
      "<p><b>Хос голт холигч:</b> хоёр гол эсрэг эргэж сэлүүрүүд материалыг нэг тэвшинд урагш, нөгөөд нь буцааж түлхэн эргэлт үүсгэнэ: v<sub>ax</sub> ~ v<sub>үзүүр</sub>·sin2β, эсэргүүцэл ~ sinβ. Жигд холих хугацаа t ≈ N<sub>c</sub>·2L/v<sub>ax</sub> (N<sub>c</sub> ≈ 3.5), " +
      "эрчим хүч E = P·t/V. β ≈ 35–45° оновчтой. Бүх коэффициент — сургалтын утга.</p>",
    safety: "Шнекийн тэвшийн тагийг нээх, гараа хийхийг ажиллаж байхад хатуу хориглоно (мушгиа гар, хувцсыг татна) — LOTO. Элеваторын хайрцгийн үзлэгийн хаалгыг зогсоосон үед л нээнэ; цементийн тоос тэсрэх аюулгүй ч амьсгалын замд хортой — FFP3. " +
      "Холигчийн тагийг нээхэд аюулгүйн унтраалга хөдөлгүүрийг таслах ёстой; дотор орж цэвэрлэхдээ түгжиж, хамгаалагч ажилтантай.",
    steps: ["Материал, машин, тохиргоог сонгоно", "Машинуудыг асаана", "Шнекийн бүтээмжийг жинлэж томьёотой харьцуулна (n-ийн хэд хэдэн утгаар)", "Элеваторын хурд, бөмбөрийн диаметрээр буулгалтын төрөл, траекторыг шалгана",
      "Холигчид багц хийж холих хугацааг хэмжинэ", "Сэлүүрийн өнцгийг өөрчилж хугацаа × чадлын оновчийг олно"],
    params: [
      { k: "mach", n: "Хэмжих машин", opts: [["screw", "Шнекэн конвейер"], ["elev", "Шанагат элеватор"], ["mix", "Хос голт холигч"]], v: "screw" },
      { k: "mat", n: "Задгай материал", opts: Object.entries(SMAT).map(([k, v]) => [k, v.n]), v: "cem" },
      { k: "D", n: "Шнек: диаметр D", opts: DS.map((v) => [v, `${v * 1000} мм`]), v: 0.315 },
      { k: "sr", n: "Шнек: алхам S/D", opts: SRS.map((v) => [v, String(v)]), v: 1 },
      { k: "n", n: "Шнек: эргэлт", u: "эрг/мин", min: 20, max: 140, step: 5, v: 60 },
      { k: "inc", n: "Шнек: налуу", u: "°", min: 0, max: 20, step: 1, v: 0 },
      { k: "v", n: "Элеватор: туузны хурд", u: "м/с", min: 0.8, max: 3.0, step: 0.1, v: 1.6 },
      { k: "Dh", n: "Элеватор: толгойн бөмбөр", opts: DHS.map((v) => [v, `${v * 1000} мм`]), v: 0.5 },
      { k: "beta", n: "Холигч: сэлүүрийн өнцөг β", u: "°", min: 0, max: 90, step: 5, v: 40 },
      { k: "nm", n: "Холигч: голын эргэлт", u: "эрг/мин", min: 20, max: 45, step: 1, v: 30 },
      { k: "fill", n: "Холигч: дүүргэлт", min: 0.4, max: 0.9, step: 0.05, v: 0.6 },
      { k: "mm", n: "Холигч: хольц", opts: Object.entries(MIXM).map(([k, v]) => [k, v.n]), v: "s2" },
    ],
    actions: [{ k: "run", n: "Бүгдийг асаах", pri: true, icon: "play" }, { k: "meas", n: "Бүтээмж хэмжих / багц", icon: "timer" }],
    chart: { x: "n, эрг/мин", y: "Q, т/ц", type: "both", series: [{ n: "Загвар", c: "#2563eb" }, { n: "Хэмжсэн", c: "#e11d48" }] },
    cols: ["Машин", "Тохиргоо", "Q загвар", "Q хэмжсэн", "P, кВт", "Тайлбар"],
    view: { pos: [0.0, 6.4, 16.8], target: [-0.3, 2.7, 0] },
    reset() { S = fresh(); seed = newSeed(); Rv = rng(seed); meas = null; measP = []; spin = 0; run2 = 0; flyA = 0; fOn.fill(0); flyC.clear(); helKey = ""; geoKey = "";
      solve(); buildScrew(); placeGeo(); drawTraj(); matM.color.copy(X.col(SMAT[smat()].c)); fCol = rgb(SMAT[smat()].c); X.result(null); X.act("run", { n: "Бүгдийг асаах", on: false }); setChart(); drawHMI(); },
    onParam(k) {
      solve(); if (k === "D" || k === "sr") buildScrew(); if (["inc", "Dh", "D", "sr"].includes(k)) placeGeo(); if (k === "mat") { matM.color.copy(X.col(SMAT[smat()].c)); fCol = rgb(SMAT[smat()].c); }
      if (k === "v" || k === "Dh" || k === "mat") drawTraj(); if (k === "mach") X.step(0); setChart(); drawHMI();
    },
    onAction(k) { if (k === "run") runAct(); else if (k === "meas") measure(); },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (S.run) {
        S.t += dt;
        if (meas) { meas.t += dt; meas.m += (meas.k === "screw" ? so.Q : eo.Q) / 3.6 * dt; S.m = meas.m; if (meas.t >= meas.dur) finishMeas(); }
        if (S.bt >= 0) { S.bt += dt * 4; S.mt = 1; if (S.bt >= mo.tm) finishBatch(); }
        const al = so.over && mach() === "screw" ? 1 : eo.res !== "ok" && mach() === "elev" ? 2 : 0;
        if (al && al !== S.al) X.note(al === 1 ? `Шнекийн эргэлт n_max (${nf(so.nmax, 0)})-аас их — материал шидэгдэнэ` : eo.res === "back" ? "Материал цоргонд хүрэхгүй буцаж унана — хурд эсвэл бөмбөрийн диаметрийг өөрчил" : "Материал цоргыг давж шидэгдэж байна — хурдыг бууруул", true);
        S.al = al;
      }
      anim(dt); if (!g5(dt)) return; drawHMI(); const ws = `${nf(meas ? meas.m : S.m, 1)} кг`; if (ws !== scale.scr._k) { scale.scr._k = ws; scale.scr.set(ws); }
      setL(lbl, meas ? `${nf(meas.t, 0)} с · ${nf(meas.m, 0)} кг` : S.bt >= 0 ? `Холилт ${nf(S.bt, 0)}/${nf(mo.tm, 0)} с` : mach() === "screw" ? `Q ≈ ${nf(so.Q, 1)} т/ц` : mach() === "elev" ? `l = ${nf(eo.l * 1000, 0)} мм` : `t ≈ ${nf(mo.tm, 0)} с`);
    },
    read() {
      return [["Шнек Q / n_max", `${nf(so.Q, 2)} т/ц / ${nf(so.nmax, 0)} эрг/мин`], ["Шнек тэнхлэгийн хурд", nf(so.vax, 2), "м/с"], ["Шнек P = P_H + P_N + P_St", `${nf(so.PH, 2)} + ${nf(so.PN, 2)} + ${nf(so.PSt, 2)} = ${nf(so.P, 2)}`, "кВт"],
        ["Элеватор ω / туйлын зай l", `${nf(eo.w, 2)} рад/с / ${nf(eo.l * 1000, 0)} мм`], ["Буулгалт", `${{ cf: "төвөөс зугтах", gr: "таталцлын", mx: "холимог" }[eo.type]}, салах өнцөг ${eo.th}°`], ["Элеватор Q / P", `${nf(eo.Q, 1)} т/ц / ${nf(eo.P, 1)} кВт`],
        ["Холигч v_үзүүр / v_ax", `${nf(mo.vt, 2)} / ${nf(mo.vax, 2)}`, "м/с"], ["Холих хугацаа", nf(mo.tm, 0), "с"], ["Холигчийн чадал", nf(mo.P, 1), "кВт"], ["Эрчим хүч", nf(mo.E * 1000, 0), "Вт·ц/м³"], ["Холигчийн бүтээмж", nf(mo.Qm, 1), "м³/ц"]];
    },
    busy: () => S.run,
    snap: () => ({ s: S, mp: measP.slice(-60), seed }),
    load(o) {
      if (!o || typeof o !== "object" || !o.s) return;
      const n = san(o.s, fresh()); n.t = clamp(n.t, 0, 1e8); n.m = clamp(n.m, 0, 1e7); n.bt = clamp(n.bt, -1, 2000); n.mt = clamp(n.mt, 0, 1); n.nB = clamp(n.nB | 0, 0, 1e6); n.nM = clamp(n.nM | 0, 0, 1e6); n.al = clamp(n.al | 0, 0, 2); S = n;
      measP = (Array.isArray(o.mp) ? o.mp.slice(-60) : []).filter(Array.isArray).map((p) => [num(p[0], 0, 0, 200), num(p[1], 0, 0, 1000), p[2] === 1 ? 1 : 0]);
      const sd = (o.seed >>> 0) || 1; if (sd !== seed) { seed = sd; Rv = rng(seed); meas = null; }
      X.act("run", { n: S.run ? "Бүгдийг зогсоох" : "Бүгдийг асаах", on: S.run }); drawHMI();
    },
    dispose() { if (helM) helM.geometry.dispose(); matM.dispose(); glassM.dispose(); mixA.dispose(); mixB.dispose(); beltG.dispose(); beltL.material.dispose(); trG.dispose(); armG.dispose(); padG.dispose(); bkG.dispose(); },
  };
  shadow(scg); shadow(mxg); return I;
};

L.sim("bmeq", (X, mode, sub) => (M[mode] || M.cone)(X, sub));
})();
